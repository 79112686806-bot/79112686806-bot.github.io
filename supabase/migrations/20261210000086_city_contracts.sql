-- 86: экономика города — бюджет, потребности и контракты.
-- 1) city_budget(uid) — из чего складывается доход: постройки, группы клеток, обычная работа, промзона,
--    итог с пределом 60 ⚙ и флаг «сегодня уже собрано». city_ready теперь берёт ready из бюджета.
-- 2) city_contracts — три заказа дня: «Колёсная мастерская: 2 колеса ★3+ за 44 ⚙».
--    Заказ проверяет склад (деталь нужного вида и качества), при сдаче списывает детали и начисляет шестерёнки.
-- 3) city_part_sell — продать лишние детали со склада: 2 + 3·★ за штуку.
-- 4) city_budget_state() и city_contracts_state() — для клиента (свой uid), city_contract_claim(id) — сдать заказ.
-- Идемпотентно; не меняет существующие постройки, районы и производство.

create table if not exists public.city_contracts (
  id         bigserial primary key,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  day        date not null,
  slot       int not null,
  kind       text not null check (kind in ('wheels', 'axle', 'engine', 'body')),
  quality    int not null check (quality between 1 and 5),
  qty        int not null check (qty between 1 and 3),
  reward     int not null check (reward > 0),
  title      text not null,
  status     text not null default 'open' check (status in ('open', 'claimed')),
  claimed_at timestamptz,
  unique (user_id, day, slot)
);
alter table public.city_contracts enable row level security;
drop policy if exists city_contracts_read on public.city_contracts;
create policy city_contracts_read on public.city_contracts for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- ---------- бюджет: одна формула для дохода и для панели ----------
create or replace function public.city_budget(p_user uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'buildings', coalesce(b.v, 0),
    'groups', coalesce(g.v, 0),
    'jobs', coalesce(j.v, 0),
    'industry', coalesce(i.v, 0),
    'raw', coalesce(b.v, 0) + coalesce(g.v, 0) + coalesce(j.v, 0) + coalesce(i.v, 0),
    'total', least(60, coalesce(b.v, 0) + coalesce(g.v, 0) + coalesce(j.v, 0) + coalesce(i.v, 0)),
    'cap', 60,
    'collected', coalesce(c.collected_on = public.hero_today(), false),
    'ready', case when c.collected_on = public.hero_today() then 0
                  else least(60, coalesce(b.v, 0) + coalesce(g.v, 0) + coalesce(j.v, 0) + coalesce(i.v, 0)) end)
  from public.city c
  left join lateral (
    select sum(it.income + case when it.merge > 0 and exists (
             select 1 from jsonb_array_elements(coalesce(c.tiles, '[]'::jsonb)) n
              where n->>'c' = t->>'c' and abs((n->>'x')::int - (t->>'x')::int) + abs((n->>'y')::int - (t->>'y')::int) = 1)
           then it.merge else 0 end) as v
      from jsonb_array_elements(coalesce(c.tiles, '[]'::jsonb)) t
      join public.city_items it on it.code = t->>'c') b on true
  left join lateral (
    select sum(public.city_bonus(q.n)) as v
      from (select distinct q.gid, q.n, q.c from public.city_groups(coalesce(c.tiles, '[]'::jsonb)) q) q
     where q.c in ('house', 'field', 'forest', 'flowers', 'tree')) g on true
  left join lateral (
    select sum(j.workers) as v
      from public.city_jobs j
      cross join lateral (select public.city_at(coalesce(c.tiles, '[]'::jsonb), j.x, j.y) as code) q
      join public.city_items it on it.code = q.code
     where j.user_id = c.user_id and public.city_part_kind(q.code) is null and it.jobs > 0) j on true
  left join lateral (
    select least(5, count(*)) as v
      from jsonb_array_elements(coalesce(c.tiles, '[]'::jsonb)) t
      join public.city_items it on it.code = t->>'c'
     where it.zone = 'industry' and exists (
       select 1 from jsonb_array_elements(coalesce(c.tiles, '[]'::jsonb)) n
         join public.city_items ni on ni.code = n->>'c'
        where ni.zone = 'industry'
          and abs((n->>'x')::int - (t->>'x')::int) <= 1
          and abs((n->>'y')::int - (t->>'y')::int) <= 1
          and not ((n->>'x')::int = (t->>'x')::int and (n->>'y')::int = (t->>'y')::int))) i on true
  where c.user_id = p_user
$$;
revoke execute on function public.city_budget(uuid) from public, anon, authenticated;

create or replace function public.city_ready(p_user uuid)
returns int
language sql
stable
security definer
set search_path = ''
as $$ select coalesce((public.city_budget(p_user) ->> 'ready')::int, 0) $$;
revoke execute on function public.city_ready(uuid) from public, anon, authenticated;

create or replace function public.city_budget_state()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  return public.city_budget(uid);
end;
$$;
revoke execute on function public.city_budget_state() from public, anon;
grant execute on function public.city_budget_state() to authenticated;

-- ---------- заказы города ----------
create or replace function public.city_contracts_state()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); today date := public.hero_today(); n int;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  if not exists (select 1 from public.city_contracts where user_id = uid and day = today) then
    for n in 1..3 loop
      insert into public.city_contracts (user_id, day, slot, kind, quality, qty, reward, title)
      select uid, today, n,
             k.kind, k.quality, k.qty, k.qty * (10 + 6 * k.quality) + floor(random() * 7)::int,
             case k.kind when 'wheels' then 'Колёсная мастерская' when 'axle' then 'Кузница'
                         when 'engine' then 'Моторный цех' else 'Кузовной цех' end
             || ': ' || k.qty || ' ' || case k.kind
                         when 'wheels' then case when k.qty > 1 then 'колеса' else 'колесо' end
                         when 'axle' then case when k.qty > 1 then 'оси' else 'ось' end
                         when 'engine' then case when k.qty > 1 then 'двигателя' else 'двигатель' end
                         else case when k.qty > 1 then 'кузова' else 'кузов' end end
             || ' ★' || k.quality || '+'
        from (select (array['wheels', 'axle', 'engine', 'body'])[1 + floor(random() * 4)::int] as kind,
                     2 + floor(random() * 3)::int as quality,
                     1 + floor(random() * 2)::int as qty) k
      on conflict (user_id, day, slot) do nothing;
    end loop;
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
        'id', c.id, 'kind', c.kind, 'title', c.title, 'quality', c.quality, 'qty', c.qty,
        'reward', c.reward, 'have', h.have, 'ready', h.have >= c.qty, 'claimed', c.status = 'claimed')
      order by c.slot)
      from public.city_contracts c
      cross join lateral (
        select coalesce(sum(p.qty), 0) as have from public.city_parts p
         where p.user_id = c.user_id and p.kind = c.kind and p.quality >= c.quality) h
     where c.user_id = uid and c.day = today), '[]'::jsonb);
end;
$$;
revoke execute on function public.city_contracts_state() from public, anon;
grant execute on function public.city_contracts_state() to authenticated;

create or replace function public.city_contract_claim(p_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid()); c public.city_contracts; rec record; need int; take int;
  have int; balance int;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  select * into c from public.city_contracts where id = p_id and user_id = uid for update;
  if not found then raise exception 'Такого заказа нет'; end if;
  if c.day <> public.hero_today() then raise exception 'Этот заказ уже вчерашний'; end if;
  if c.status = 'claimed' then raise exception 'Заказ уже сдан'; end if;
  select coalesce(sum(qty), 0) into have from public.city_parts
   where user_id = uid and kind = c.kind and quality >= c.quality and qty > 0;
  if have < c.qty then raise exception 'Не хватает деталей: есть % из %', have, c.qty; end if;
  need := c.qty;
  for rec in select quality, qty from public.city_parts
              where user_id = uid and kind = c.kind and quality >= c.quality and qty > 0
              order by quality loop
    exit when need <= 0;
    take := least(rec.qty, need);
    update public.city_parts set qty = qty - take
     where user_id = uid and kind = c.kind and quality = rec.quality;
    need := need - take;
  end loop;
  update public.hero set gears = gears + c.reward, updated_at = now() where user_id = uid returning gears into balance;
  delete from public.city_parts where user_id = uid and qty <= 0;
  update public.city_contracts set status = 'claimed', claimed_at = now() where id = c.id;
  return jsonb_build_object('reward', c.reward, 'balance', balance, 'title', c.title);
end;
$$;
revoke execute on function public.city_contract_claim(bigint) from public, anon;
grant execute on function public.city_contract_claim(bigint) to authenticated;

-- ---------- продажа лишних деталей ----------
create or replace function public.city_part_sell(p_kind text, p_quality int, p_qty int)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); have int; price int; balance int;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  if p_kind not in ('wheels', 'axle', 'engine', 'body') then raise exception 'Такой детали нет'; end if;
  if p_quality is null or p_quality not between 1 and 5 then raise exception 'Неверное качество детали'; end if;
  if p_qty is null or p_qty < 1 then raise exception 'Сколько деталей продать?'; end if;
  select qty into have from public.city_parts where user_id = uid and kind = p_kind and quality = p_quality;
  have := coalesce(have, 0);
  if have < p_qty then raise exception 'На складе только % шт', have; end if;
  price := (2 + 3 * p_quality) * p_qty;
  update public.city_parts set qty = qty - p_qty where user_id = uid and kind = p_kind and quality = p_quality;
  delete from public.city_parts where user_id = uid and qty <= 0;
  update public.hero set gears = gears + price, updated_at = now() where user_id = uid returning gears into balance;
  return jsonb_build_object('price', price, 'balance', balance, 'qty', p_qty);
end;
$$;
revoke execute on function public.city_part_sell(text, int, int) from public, anon;
grant execute on function public.city_part_sell(text, int, int) to authenticated;
