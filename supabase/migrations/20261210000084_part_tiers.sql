-- 84 (после 83): деталь определяется качеством ★, а не отдельным каталогом типов.
-- Убираем «переключатель типа детали» в гараже: то, что сделала мастерская, и есть деталь.
-- 1) Ступени: ★1…★5 → конкретная деталь каталога (мощность, сцепление, обтекаемость, трение растут со ★):
--    двигатель: без мотора → резиномотор → пружина → паровой котёл → электромотор;
--    колёса: деревянные → спицы → резина → широкие → слики;
--    ось: втулки → бронзовые втулки → подшипники → усиленная → гоночная;
--    кузов: тележка → клин → капля → болид → стреловидный.
-- 2) car_stats считает только детали (их ступень уже в коде): ручной бонус tuning больше не нужен.
-- 3) car_install_v2 / car_rework ставят код детали по итоговому ★; car_uninstall возвращает стоковую ★1.
-- 4) car_equip больше не переключает детали машины — они делаются в мастерской (краска и украшения остаются).
-- 5) Данные: у машин старые детали и ★ переводятся в новую шкалу (★5 → слики/стрела/электромотор…).
-- Идемпотентно.

-- ---------- новые ступени каталога ----------
insert into public.car_parts (code, slot, title, price, era, stats, note, sort) values
  ('axle2', 'axle', 'Ось на бронзовых втулках', 0, 0, '{"fr": 3}', 'Бронза скользит легче дерева: колесо крутится дольше.', 32),
  ('axle3', 'axle', 'Ось на подшипниках',       0, 0, '{"fr": 2}', 'Шарики катятся между кольцами — трение меньше.', 33),
  ('axle4', 'axle', 'Усиленная ось',            0, 0, '{"fr": 1}', 'Кованая ось с подшипниками: держит нагрузку и почти не тормозит.', 34),
  ('stream', 'body', 'Стреловидный кузов',      0, 0, '{"ar": 10, "ms": 2}', 'Самая обтекаемая форма: воздух обтекает кузов без срыва.', 15)
on conflict (code) do nothing;

-- ступень ★ → код детали
create or replace function public.car_part_for(p_slot text, p_q int)
returns text
language sql
immutable
set search_path = ''
as $$
  select case p_slot
    when 'wheels' then (array['wood', 'spoke', 'rubber', 'wide', 'slick'])[least(5, greatest(1, p_q))]
    when 'axle'   then (array['axle', 'axle2', 'axle3', 'axle4', 'bearing'])[least(5, greatest(1, p_q))]
    when 'engine' then (array['slope', 'rubber_m', 'spring', 'steam', 'electric'])[least(5, greatest(1, p_q))]
    when 'body'   then (array['cart', 'wedge', 'drop', 'racer', 'stream'])[least(5, greatest(1, p_q))]
  end
$$;
revoke execute on function public.car_part_for(text, int) from public, anon;

-- обратная шкала: какой ступени соответствует код (для перевода старых машин)
create or replace function public.car_part_tier(p_slot text, p_code text)
returns int
language sql
immutable
set search_path = ''
as $$
  select case p_slot
    when 'wheels' then array_position(array['wood', 'spoke', 'rubber', 'wide', 'slick'], p_code)
    when 'axle'   then array_position(array['axle', 'axle2', 'axle3', 'axle4', 'bearing'], p_code)
    when 'engine' then array_position(array['slope', 'rubber_m', 'spring', 'steam', 'electric'], p_code)
    when 'body'   then array_position(array['cart', 'wedge', 'drop', 'racer', 'stream'], p_code)
  end
$$;
revoke execute on function public.car_part_tier(text, text) from public, anon;

-- ---------- характеристики: только детали, без ручного бонуса ----------
drop function if exists public.car_stats(jsonb, jsonb);
create or replace function public.car_stats(p_parts jsonb, p_tuning jsonb default '{}'::jsonb)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'pw', least(10, greatest(0, coalesce(sum((p.stats->>'pw')::int), 0))),
    'gr', least(10, greatest(0, coalesce(sum((p.stats->>'gr')::int), 0))),
    'ar', least(10, greatest(0, coalesce(sum((p.stats->>'ar')::int), 0))),
    'fr', least(10, greatest(0, coalesce(sum((p.stats->>'fr')::int), 0))),
    'ms', least(10, greatest(0, coalesce(sum((p.stats->>'ms')::int), 0))))
  from jsonb_each_text(coalesce(p_parts, '{}'::jsonb)) e
  join public.car_parts p on p.code = e.value
$$;
revoke execute on function public.car_stats(jsonb, jsonb) from public, anon;

-- ---------- установка: код детали по итоговому ★ ----------
create or replace function public.car_install_v2(p_kind text, p_quality int, p_pos int, p_timing int, p_report jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid()); c public.cars; rep jsonb; d int; score numeric; bonus int; final int;
  old_q int; new_code text;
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
  new_code := public.car_part_for(p_kind, final);

  -- прежняя деталь не пропадает: возвращается на склад, её можно поставить снова
  old_q := coalesce((c.installs -> p_kind ->> 'q')::int, 0);
  if old_q > 0 then
    insert into public.city_parts (user_id, kind, quality, qty) values (uid, p_kind, old_q, 1)
      on conflict (user_id, kind, quality) do update set qty = public.city_parts.qty + 1;
  end if;

  update public.city_parts set qty = qty - 1
   where user_id = uid and kind = p_kind and quality = p_quality and qty > 0;
  if not found then raise exception 'На складе нет такой детали'; end if;
  delete from public.city_parts where user_id = uid and kind = p_kind and quality = p_quality and qty <= 0;

  update public.cars
     set parts = parts || jsonb_build_object(p_kind, new_code),
         tuning = tuning || jsonb_build_object(p_kind, final),
         installs = installs || jsonb_build_object(p_kind, jsonb_build_object(
           'q', p_quality, 'score', round(score), 'defects', rep -> 'defects', 'at', now())),
         updated_at = now()
   where user_id = uid;
  return public.car_state();
end;
$$;
revoke execute on function public.car_install_v2(text, int, int, int, jsonb) from public, anon;
grant execute on function public.car_install_v2(text, int, int, int, jsonb) to authenticated;

-- ---------- переделка: та же деталь и та же ступень ----------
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
     set parts = parts || jsonb_build_object(p_kind, public.car_part_for(p_kind, final)),
         tuning = tuning || jsonb_build_object(p_kind, final),
         installs = installs || jsonb_build_object(p_kind, jsonb_build_object(
           'q', q0, 'score', round(score), 'defects', rep -> 'defects', 'at', now())),
         updated_at = now()
   where user_id = uid;
  return public.car_state();
end;
$$;
revoke execute on function public.car_rework(text, int, int, jsonb) from public, anon;
grant execute on function public.car_rework(text, int, int, jsonb) to authenticated;

-- ---------- снять деталь: возвращаем стоковую ★1 и убираем запись ----------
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
  update public.cars
     set parts = parts || jsonb_build_object(p_kind, public.car_part_for(p_kind, 1)),
         tuning = tuning - p_kind,
         installs = installs - p_kind,
         updated_at = now()
   where user_id = uid;
  return public.car_state();
end;
$$;
revoke execute on function public.car_uninstall(text) from public, anon;
grant execute on function public.car_uninstall(text) to authenticated;

-- ---------- переключать тип детали вручную нельзя ----------
create or replace function public.car_equip(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); p public.car_parts;
begin
  if uid is null then raise exception 'Нужно войти'; end if;
  select * into p from public.car_parts where code = p_code and active;
  if not found then raise exception 'Такой детали нет'; end if;
  if p.slot in ('wheels', 'axle', 'engine', 'body') then
    raise exception 'Детали для машины делают в мастерских города — собери деталь и поставь её в гараже';
  end if;
  perform public.car_row(uid);
  update public.cars set parts = parts || jsonb_build_object(p.slot, p.code), updated_at = now() where user_id = uid;
  return public.car_state();
end;
$$;
revoke execute on function public.car_equip(text) from public, anon;
grant execute on function public.car_equip(text) to authenticated;

-- ---------- сборка детали: возвращаем и название ступени ----------
create or replace function public.city_collect_part_v2(p_x int, p_y int, p_pos int default 70, p_timing int default 70, p_report jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid()); c public.city; rec public.city_jobs; knd text; rep jsonb;
  cycles int; q int; base int; skill numeric; bonus int; d int; have int; cap int := 12; cycle int; e int;
  part_title text;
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
  select title into part_title from public.car_parts where code = public.car_part_for(knd, q);
  insert into public.city_parts (user_id, kind, quality, qty) values (uid, knd, q, cycles)
    on conflict (user_id, kind, quality) do update set qty = public.city_parts.qty + excluded.qty;
  update public.city_jobs set last_at = rec.last_at + make_interval(secs => cycles * cycle)
   where user_id = uid and x = p_x and y = p_y;
  return jsonb_build_object('kind', knd, 'quality', q, 'qty', cycles, 'base', base,
    'skill', round(skill), 'defects', rep -> 'defects', 'score', round(skill), 'part', part_title);
end;
$$;
revoke execute on function public.city_collect_part_v2(int, int, int, int, jsonb) from public, anon;
grant execute on function public.city_collect_part_v2(int, int, int, int, jsonb) to authenticated;

-- ---------- перевод старых машин на шкалу ★ ----------
with slots(slot) as (values ('wheels'), ('axle'), ('engine'), ('body')),
calc as (
  select c.user_id, s.slot,
         greatest(1, least(5, coalesce(nullif((c.tuning ->> s.slot)::int, 0),
                                       public.car_part_tier(s.slot, c.parts ->> s.slot), 1))) as q,
         (c.tuning ? s.slot) as had
    from public.cars c cross join slots s
),
agg as (
  select user_id,
         jsonb_object_agg(slot, public.car_part_for(slot, q)) as parts,
         jsonb_object_agg(slot, q) filter (where q > 1 or had) as tuning
    from calc group by user_id
)
update public.cars c
   set parts = coalesce(c.parts, '{}'::jsonb) || agg.parts,
       tuning = coalesce(agg.tuning, '{}'::jsonb),
       updated_at = now()
  from agg
 where c.user_id = agg.user_id;
