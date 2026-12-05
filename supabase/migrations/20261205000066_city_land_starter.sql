-- 66: город — рандомный ландшафт (река, озеро, холмы, горы), стартовый набор построек,
-- шаги первого вечера с наградами и больше расширений.
-- Всё идемпотентно: можно применять на живой базе.

alter table public.city add column if not exists seed int;
alter table public.city add column if not exists land_done boolean not null default false;

-- ---------- стартовый набор: больше построек доступно с самого начала ----------
update public.city_items set era = 0 where code in ('well', 'bridge', 'road', 'flowers');
insert into public.city_items (code, title, price, income, pop, era, sort) values
  ('sawmill', 'Лесопилка', 25, 2, 0, 0, 14),
  ('garden', 'Сад', 18, 1, 0, 0, 15),
  ('smithy', 'Кузница', 35, 2, 0, 0, 16)
on conflict (code) do nothing;

-- ---------- больше земли ----------
create or replace function public.city_expand_price(p_extra int)
returns int language sql immutable set search_path = '' as $$
  select (array[50, 120, 260, 520, 1000])[p_extra + 1]
$$;

create or replace function public.city_r(p_user uuid)
returns int language sql stable security definer set search_path = '' as $$
  select least(9, public.city_radius(public.city_era(p_user)) + coalesce((select extra from public.city where user_id = p_user), 0))
$$;
revoke execute on function public.city_r(uuid) from public, anon, authenticated;

create or replace function public.city_expand()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); c public.city; price int;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  insert into public.city (user_id) values (uid) on conflict (user_id) do nothing;
  select * into c from public.city where user_id = uid for update;
  if c.extra >= 5 or public.city_r(uid) >= 9 then raise exception 'Больше земли пока купить нельзя'; end if;
  price := public.city_expand_price(c.extra);
  update public.hero set gears = gears - price, updated_at = now() where user_id = uid and gears >= price;
  if not found then raise exception 'Не хватает шестерёнок'; end if;
  update public.city set extra = extra + 1, updated_at = now() where user_id = uid;
  return jsonb_build_object('radius', public.city_r(uid));
end;
$$;
revoke execute on function public.city_expand() from public, anon;

-- ---------- природа города ----------
-- Река — синусоида по строкам, озеро и россыпь холмов/гор из seed. Все клетки — обычные
-- тайлы с флагом r:true (бесплатные, их не продать), поэтому мосты, мельницы у реки
-- и запрет строить на клетке работают сами собой.
create or replace function public.city_make_land()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); c public.city; s int; r int; add jsonb;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  insert into public.city (user_id) values (uid) on conflict (user_id) do nothing;
  select * into c from public.city where user_id = uid for update;
  if coalesce(c.land_done, false) then return jsonb_build_object('done', true, 'added', 0); end if;

  s := coalesce(c.seed, (random() * 100000)::int);
  r := public.city_r(uid);

  with rv as (
    select distinct on (y) y, round((1 + (s % 3)) * sin(y / 2.0) + ((s % 5) - 2) * 0.6)::int as x
      from generate_series(-r, r) as y
     order by y
  ), lake as (
    select ((abs(hashtext(s::text || 'lx')) % (2 * r + 1)) - r) as x,
           ((abs(hashtext(s::text || 'ly')) % (2 * r + 1)) - r) as y
  ), cells as (
    select x, y, 'water' as c from rv where abs(x) <= r and not (x = 0 and y = 0)
    union all
    select l.x + dx, l.y + dy, 'water' from lake l, (values (0, 0), (1, 0), (0, 1)) d(dx, dy)
     where abs(l.x + dx) <= r and abs(l.y + dy) <= r and not (l.x + dx = 0 and l.y + dy = 0)
    union all
    select x, y, 'hill' from (
      select ((abs(hashtext(s::text || 'hx' || i)) % (2 * r + 1)) - r) as x,
             ((abs(hashtext(s::text || 'hy' || i)) % (2 * r + 1)) - r) as y
        from generate_series(1, 4) as i) h
     where abs(x) <= r and abs(y) <= r and not (x = 0 and y = 0)
    union all
    select x, y, 'mount' from (
      select ((abs(hashtext(s::text || 'mx' || i)) % (2 * r + 1)) - r) as x,
             ((abs(hashtext(s::text || 'my' || i)) % (2 * r + 1)) - r) as y
        from generate_series(1, 3) as i) m
     where abs(x) <= r and abs(y) <= r and not (x = 0 and y = 0)
  ), uniq as (
    select distinct on (x, y) x, y, c from cells order by x, y, (case c when 'mount' then 1 when 'hill' then 2 else 3 end)
  ), free as (
    -- не трогаем клетки, где уже что-то построено (города, созданные до этого обновления)
    select u.x, u.y, u.c from uniq u
     where not exists (
       select 1 from jsonb_array_elements(coalesce(c.tiles, '[]'::jsonb)) t
        where (t->>'x')::int = u.x and (t->>'y')::int = u.y)
  )
  select coalesce(jsonb_agg(jsonb_build_object('x', x, 'y', y, 'c', c, 'r', true)), '[]'::jsonb) into add from free;

  update public.city set tiles = tiles || add, seed = s, land_done = true, updated_at = now() where user_id = uid;
  return jsonb_build_object('done', true, 'added', jsonb_array_length(add), 'seed', s);
end;
$$;
revoke execute on function public.city_make_land() from public, anon;

-- ---------- первый вечер: четыре шага с наградами ----------
create table if not exists public.city_steps (
  user_id uuid not null references public.profiles (id) on delete cascade,
  step    int not null check (step between 1 and 9),
  done_at timestamptz not null default now(),
  primary key (user_id, step)
);
alter table public.city_steps enable row level security;
drop policy if exists city_steps_read on public.city_steps;
create policy city_steps_read on public.city_steps for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());

create or replace function public.city_step(p_step int)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); c public.city; n int; reward int; ok boolean; fresh boolean := false; left_gears int;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  insert into public.city (user_id) values (uid) on conflict (user_id) do nothing;
  select * into c from public.city where user_id = uid for update;
  select count(*) into n from jsonb_array_elements(coalesce(c.tiles, '[]'::jsonb)) t where not coalesce((t->>'r')::boolean, false);
  reward := case p_step when 1 then 10 when 2 then 15 when 3 then 10 when 4 then 25 else 0 end;
  ok := case p_step
    when 1 then n >= 1
    when 2 then n >= 3
    when 3 then c.collected_on is not null
    when 4 then n >= 6
    else false end;
  if not ok then raise exception 'Шаг ещё не выполнен'; end if;
  insert into public.city_steps (user_id, step) values (uid, p_step) on conflict do nothing;
  fresh := found;
  if fresh and reward > 0 then
    update public.hero set gears = gears + reward, updated_at = now() where user_id = uid returning gears into left_gears;
  end if;
  select gears into left_gears from public.hero where user_id = uid;
  return jsonb_build_object('step', p_step, 'fresh', fresh, 'reward', case when fresh then reward else 0 end, 'gears', coalesce(left_gears, 0));
end;
$$;
revoke execute on function public.city_step(int) from public, anon;
