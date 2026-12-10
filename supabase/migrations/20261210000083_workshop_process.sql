-- 83 (локально, на проде ЕЩЁ НЕ ПРИМЕНЕНА): мастерская и гараж как техпроцесс.
-- 1) cars.installs — что именно поставили: исходное ★ детали, точность установки, дефекты и замеры.
-- 2) car_install_v2(kind, quality, pos, timing, report) — ставит деталь со склада, считает дефекты:
--    каждый дефект снижает ★ на 1 (дно — ★1), точность ≥ 90 без дефектов добавляет звезду.
--    Старая car_install(kind, quality, pos, timing) остаётся для совместимости и ставит без дефектов.
-- 3) car_rework(kind, pos, timing, report) — переделать установку: та же деталь, дефекты пересчитываются,
--    стоит 5 ⚙ + 5 ⚙ за каждый имеющийся дефект (материалы и работа).
-- 4) car_uninstall снимает деталь, возвращает её на склад и чистит запись об установке.
-- 5) car_state отдаёт installs (для приёмки в гараже).
-- 6) city_collect_part_v2(x, y, pos, timing, report) — сборка детали в мастерской: база ★ до 4
--    (рабочие, эпоха, мастерство) плюс точность и минус дефекты сборки.
-- 7) car_buy: краску и украшения по-прежнему можно купить за шестерёнки, остальные платные детали — только из мастерской.
-- Идемпотентно.

alter table public.cars add column if not exists installs jsonb not null default '{}'::jsonb;

-- что уже стоит на машинах: переносим рабочее ★ из tuning, чтобы старые установки тоже были видны в гараже
update public.cars c
   set installs = coalesce(c.installs, '{}'::jsonb) || (
     select coalesce(jsonb_object_agg(e.k, jsonb_build_object('q', e.v::int, 'score', null, 'defects', '[]'::jsonb)), '{}'::jsonb)
       from jsonb_each_text(coalesce(c.tuning, '{}'::jsonb)) e(k, v)
      where not (coalesce(c.installs, '{}'::jsonb) ? e.k))
 where coalesce(c.tuning, '{}'::jsonb) <> '{}'::jsonb;

-- сколько дефектов в отчёте (не больше 6 — дальше всё равно ★1)
create or replace function public.car_defects_count(p_report jsonb)
returns int
language sql
immutable
set search_path = ''
as $$
  select least(6, coalesce(jsonb_array_length(
    case when jsonb_typeof(coalesce(p_report, '{}'::jsonb) -> 'defects') = 'array'
         then p_report -> 'defects' else '[]'::jsonb end), 0))
$$;
revoke execute on function public.car_defects_count(jsonb) from public, anon;

create or replace function public.car_report_json(p_report jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'score', least(100, greatest(0, coalesce(nullif(p_report ->> 'score', '')::numeric, 0))),
    'defects', case when jsonb_typeof(coalesce(p_report, '{}'::jsonb) -> 'defects') = 'array'
                    then p_report -> 'defects' else '[]'::jsonb end,
    'ops', case when jsonb_typeof(coalesce(p_report, '{}'::jsonb) -> 'ops') = 'array'
                then p_report -> 'ops' else '[]'::jsonb end)
$$;
revoke execute on function public.car_report_json(jsonb) from public, anon;

-- ---------- установка детали со склада: дефекты и точность ----------
create or replace function public.car_install_v2(p_kind text, p_quality int, p_pos int, p_timing int, p_report jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid()); c public.cars; rep jsonb; d int; score numeric; bonus int; final int; old_q int;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  if p_kind not in ('wheels', 'axle', 'engine', 'body') then raise exception 'Такую деталь нельзя поставить'; end if;
  if p_quality is null or p_quality not between 1 and 5 then raise exception 'Неверное качество детали'; end if;
  if p_pos is null or p_pos not between 0 and 100 or p_timing is null or p_timing not between 0 and 100 then
    raise exception 'Неверный результат установки';
  end if;
  c := public.car_row(uid);
  perform 1 from public.cars where user_id = uid for update;
  rep := public.car_report_json(coalesce(p_report, '{}'::jsonb));
  d := public.car_defects_count(rep);
  score := coalesce(nullif(rep ->> 'score', '')::numeric, (p_pos + p_timing) / 2.0);
  bonus := case when score >= 90 and d = 0 then 1 else 0 end;
  final := least(5, greatest(1, p_quality + bonus - d));

  -- прежняя деталь не пропадает: возвращается на склад, её можно поставить снова
  old_q := coalesce((c.installs -> p_kind ->> 'q')::int, (c.tuning ->> p_kind)::int, 0);
  if old_q > 0 then
    insert into public.city_parts (user_id, kind, quality, qty) values (uid, p_kind, old_q, 1)
      on conflict (user_id, kind, quality) do update set qty = public.city_parts.qty + 1;
  end if;

  update public.city_parts set qty = qty - 1
   where user_id = uid and kind = p_kind and quality = p_quality and qty > 0;
  if not found then raise exception 'На складе нет такой детали'; end if;
  delete from public.city_parts where user_id = uid and kind = p_kind and quality = p_quality and qty <= 0;

  update public.cars
     set tuning = tuning || jsonb_build_object(p_kind, final),
         installs = installs || jsonb_build_object(p_kind, jsonb_build_object(
           'q', p_quality, 'score', round(score), 'defects', rep -> 'defects', 'at', now())),
         updated_at = now()
   where user_id = uid;
  return public.car_state();
end;
$$;
revoke execute on function public.car_install_v2(text, int, int, int, jsonb) from public, anon;
grant execute on function public.car_install_v2(text, int, int, int, jsonb) to authenticated;

-- ---------- переделать установку: та же деталь, дефекты пересчитываются ----------
create or replace function public.car_rework(p_kind text, p_pos int, p_timing int, p_report jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid()); c public.cars; rep jsonb; d0 int; d int; q0 int; score numeric;
  bonus int; final int; cost int;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  if p_kind not in ('wheels', 'axle', 'engine', 'body') then raise exception 'Такой детали нет'; end if;
  if p_pos is null or p_pos not between 0 and 100 or p_timing is null or p_timing not between 0 and 100 then
    raise exception 'Неверный результат установки';
  end if;
  c := public.car_row(uid);
  perform 1 from public.cars where user_id = uid for update;
  if coalesce((c.installs -> p_kind ->> 'q')::int, 0) = 0 then raise exception 'На машине нет такой детали'; end if;
  q0 := (c.installs -> p_kind ->> 'q')::int;
  d0 := jsonb_array_length(case when jsonb_typeof(c.installs -> p_kind -> 'defects') = 'array'
                                then c.installs -> p_kind -> 'defects' else '[]'::jsonb end);
  cost := 5 + 5 * d0;
  update public.hero set gears = gears - cost, updated_at = now() where user_id = uid and gears >= cost;
  if not found then raise exception 'Не хватает шестерёнок: переделка стоит % ⚙', cost; end if;
  rep := public.car_report_json(coalesce(p_report, '{}'::jsonb));
  d := public.car_defects_count(rep);
  score := coalesce(nullif(rep ->> 'score', '')::numeric, (p_pos + p_timing) / 2.0);
  bonus := case when score >= 90 and d = 0 then 1 else 0 end;
  final := least(5, greatest(1, q0 + bonus - d));
  update public.cars
     set tuning = tuning || jsonb_build_object(p_kind, final),
         installs = installs || jsonb_build_object(p_kind, jsonb_build_object(
           'q', q0, 'score', round(score), 'defects', rep -> 'defects', 'at', now())),
         updated_at = now()
   where user_id = uid;
  return public.car_state();
end;
$$;
revoke execute on function public.car_rework(text, int, int, jsonb) from public, anon;
grant execute on function public.car_rework(text, int, int, jsonb) to authenticated;

-- ---------- снять деталь: на склад и без записи об установке ----------
create or replace function public.car_uninstall(p_kind text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); c public.cars; q int;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  if p_kind not in ('wheels', 'axle', 'engine', 'body') then raise exception 'Такой детали нет'; end if;
  c := public.car_row(uid);
  perform 1 from public.cars where user_id = uid for update;
  -- возвращаем исходное ★ детали: дефекты были в установке, а не в самой детали
  q := coalesce((c.installs -> p_kind ->> 'q')::int, (c.tuning->>p_kind)::int, 0);
  if q <= 0 then raise exception 'На машине нет такой детали'; end if;
  insert into public.city_parts (user_id, kind, quality, qty) values (uid, p_kind, q, 1)
    on conflict (user_id, kind, quality) do update set qty = public.city_parts.qty + 1;
  update public.cars set tuning = tuning - p_kind, installs = installs - p_kind, updated_at = now()
   where user_id = uid;
  return public.car_state();
end;
$$;
revoke execute on function public.car_uninstall(text) from public, anon;
grant execute on function public.car_uninstall(text) to authenticated;

-- ---------- состояние гаража: с записями об установке ----------
create or replace function public.car_state()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); c public.cars; e int; today date := public.hero_today(); n int;
begin
  if uid is null then raise exception 'Нужно войти'; end if;
  c := public.car_row(uid);
  e := public.city_era(uid);
  select count(*) into n from public.races where user_id = uid and day = today and gears > 0;
  return jsonb_build_object(
    'car', jsonb_build_object('name', c.name, 'parts', c.parts, 'races', c.races, 'wins', c.wins, 'tuning', c.tuning),
    'stats', public.car_stats(c.parts, c.tuning),
    'tuning', c.tuning,
    'installs', c.installs,
    'inventory', coalesce((select jsonb_agg(jsonb_build_object('kind', kind, 'quality', quality, 'qty', qty)
                                             order by kind, quality desc)
                             from public.city_parts where user_id = uid), '[]'::jsonb),
    'gears', coalesce((select gears from public.hero where user_id = uid), 0),
    'era', e,
    'prize_left', greatest(0, 5 - n),
    'parts', coalesce((select jsonb_agg(jsonb_build_object(
        'code', p.code, 'slot', p.slot, 'title', p.title, 'price', p.price, 'era', p.era, 'stats', p.stats, 'note', p.note,
        'era_name', (array['Стоянка древних людей', 'Деревня у реки', 'Долина мельниц', 'Мастерская Леонардо', 'Город первых автомобилей', 'Город будущего'])[p.era + 1],
        'owned', p.price = 0 or p.code = any (c.owned), 'unlocked', p.era <= e) order by p.sort, p.code)
      from public.car_parts p where p.active), '[]'::jsonb));
end;
$$;
revoke execute on function public.car_state() from public, anon;
grant execute on function public.car_state() to authenticated;

-- ---------- сборка детали в мастерской: качество с дефектами ----------
create or replace function public.city_collect_part_v2(p_x int, p_y int, p_pos int default 70, p_timing int default 70, p_report jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid()); c public.city; rec public.city_jobs; knd text; rep jsonb;
  cycles int; q int; base int; skill numeric; bonus int; d int; have int; cap int := 12; cycle int; e int;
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
  base := least(4, 1 + rec.workers
                    + case when e >= 2 then 1 else 0 end
                    + case when coalesce((select craft from public.hero where user_id = uid), 0) >= 5 then 1 else 0 end);
  rep := public.car_report_json(coalesce(p_report, '{}'::jsonb));
  d := public.car_defects_count(rep);
  skill := coalesce(nullif(rep ->> 'score', '')::numeric, (p_pos + p_timing) / 2.0);
  bonus := case when skill >= 92 and d = 0 then 1 when skill >= 65 then 0 else -1 end;
  q := least(5, greatest(1, base + bonus - d));
  insert into public.city_parts (user_id, kind, quality, qty) values (uid, knd, q, cycles)
    on conflict (user_id, kind, quality) do update set qty = public.city_parts.qty + excluded.qty;
  update public.city_jobs set last_at = rec.last_at + make_interval(secs => cycles * cycle)
   where user_id = uid and x = p_x and y = p_y;
  return jsonb_build_object('kind', knd, 'quality', q, 'qty', cycles, 'base', base,
    'skill', round(skill), 'defects', rep -> 'defects', 'score', round(skill));
end;
$$;
revoke execute on function public.city_collect_part_v2(int, int, int, int, jsonb) from public, anon;
grant execute on function public.city_collect_part_v2(int, int, int, int, jsonb) to authenticated;

-- ---------- покупка краски и украшений за шестерёнки ----------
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
  if p.era > public.city_era(uid) then raise exception 'Эта деталь откроется в новой эпохе города — пройди следующий блок курса'; end if;
  if p.price > 0 and p.slot not in ('paint', 'extra') then
    raise exception 'Детали для машины делают в мастерских города — открой «🔧 Детали машины» и собери её';
  end if;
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
