-- 76 (локально, на проде ЕЩЁ НЕ ПРИМЕНЕНА): деталь собирают руками — качество зависит от сборки;
-- магазин гаража продаёт только стартовые детали (остальное делают в мастерских).
-- 1) city_collect_part(x, y, pos, timing): база ★ до 4 (рабочие/эпоха/мастерство), сборка добавляет:
--    точность ≥ 92 → +1 (идеальная ★5), ≥ 65 → без изменений, ниже → −1. Идеальная сборка — редкость.
-- 2) car_buy: детали с ценой больше не продаются («сделай в мастерской»); бесплатные стартовые — можно.
-- Идемпотентно.

drop function if exists public.city_collect_part(int, int);
create or replace function public.city_collect_part(p_x int, p_y int, p_pos int default 70, p_timing int default 70)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid()); c public.city; rec public.city_jobs; knd text;
  cycles int; q int; base int; skill numeric; bonus int; have int; cap int := 12; cycle int; e int;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  if p_pos is null or p_pos not between 0 and 100 or p_timing is null or p_timing not between 0 and 100 then
    raise exception 'Неверный результат сборки';
  end if;
  select * into c from public.city where user_id = uid for update;
  if not found then raise exception 'Город ещё не построен'; end if;
  select * into rec from public.city_jobs where user_id = uid and x = p_x and y = p_y for update;
  if not found then raise exception 'Здесь никто не работает'; end if;
  knd := public.city_part_kind(public.city_at(c.tiles, p_x, p_y));
  if knd is null then raise exception 'Это не мастерская'; end if;
  cycle := public.city_part_seconds();
  cycles := floor(extract(epoch from (now() - rec.last_at)) / cycle)::int;
  if cycles <= 0 then raise exception 'Деталь ещё не готова — мастера работают'; end if;
  select coalesce(sum(qty), 0) into have from public.city_parts where user_id = uid and public.city_parts.kind = knd;
  cycles := least(cycles, 12, greatest(0, cap - have));
  if cycles <= 0 then raise exception 'Склад заполнен — сначала поставь детали на машину'; end if;
  e := public.city_era(uid);
  -- база без сборки: максимум ★4, идеальная ★5 только точной сборкой
  base := least(4, 1 + rec.workers
                    + case when e >= 2 then 1 else 0 end
                    + case when coalesce((select craft from public.hero where user_id = uid), 0) >= 5 then 1 else 0 end);
  skill := (p_pos + p_timing) / 2.0;
  bonus := case when skill >= 92 then 1 when skill >= 65 then 0 else -1 end;
  q := least(5, greatest(1, base + bonus));
  insert into public.city_parts (user_id, kind, quality, qty) values (uid, knd, q, cycles)
    on conflict (user_id, kind, quality) do update set qty = public.city_parts.qty + excluded.qty;
  update public.city_jobs set last_at = rec.last_at + make_interval(secs => cycles * cycle)
   where user_id = uid and x = p_x and y = p_y;
  return jsonb_build_object('kind', knd, 'quality', q, 'qty', cycles, 'base', base, 'skill', round(skill));
end;
$$;
revoke execute on function public.city_collect_part(int, int, int, int) from public, anon;
grant execute on function public.city_collect_part(int, int, int, int) to authenticated;

create or replace function public.car_buy(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); p public.car_parts; c public.cars;
begin
  if uid is null then raise exception 'Нужно войти'; end if;
  select * into p from public.car_parts where code = p_code and active;
  if not found then raise exception 'Такой детали нет'; end if;
  c := public.car_row(uid);
  perform 1 from public.cars where user_id = uid for update;
  if p.price > 0 then
    raise exception 'Детали теперь делают в мастерских города — открой «🛠 Тюнинг» и собери её';
  end if;
  if p.era > public.city_era(uid) then raise exception 'Эта деталь откроется в новой эпохе города — пройди следующий блок курса'; end if;
  if p.price > 0 and not (p.code = any (c.owned)) then
    update public.hero set gears = gears - p.price, updated_at = now() where user_id = uid and gears >= p.price;
    if not found then raise exception 'Не хватает шестерёнок'; end if;
    update public.cars set owned = array_append(owned, p.code) where user_id = uid;
  end if;
  update public.cars set parts = parts || jsonb_build_object(p.slot, p.code), updated_at = now() where user_id = uid;
  return public.car_state();
end;
$$;
revoke execute on function public.car_buy(text) from public, anon;
grant execute on function public.car_buy(text) to authenticated;
