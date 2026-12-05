-- 72 (локально, на проде ЕЩЁ НЕ ПРИМЕНЕНА): тюнинг машины из деталей города + починка сбора дохода.
-- 1) city_collect больше не зависит от hero_events: после «Город заново» доход снова можно собрать
--    (раньше мешал старый ref city:<дата>, и город писал «сегодня уже собирал»).
-- 2) cars.tuning (слот → качество ★1–5), car_install (деталь со склада + результат мини-игры),
--    car_stats учитывает тюнинг, race_start считает гонку с тюнингом (и у соперников тоже).
-- Идемпотентно.

-- ---------- сбор дохода ----------
create or replace function public.city_collect()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); today date := public.hero_today(); g int; c public.city;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  select * into c from public.city where user_id = uid for update;
  if not found then raise exception 'Город ещё не построен'; end if;
  if c.collected_on = today then raise exception 'Сегодня доход уже собран — загляни завтра'; end if;
  g := public.city_ready(uid);
  if g <= 0 then raise exception 'Сегодня доход уже собран — загляни завтра'; end if;
  update public.hero set gears = gears + g, updated_at = now() where user_id = uid;
  update public.city set collected_on = today, updated_at = now() where user_id = uid;
  return jsonb_build_object('gears', g);
end;
$$;
revoke execute on function public.city_collect() from public, anon;
grant execute on function public.city_collect() to authenticated;

-- ---------- тюнинг ----------
alter table public.cars add column if not exists tuning jsonb not null default '{}'::jsonb;

-- характеристики: детали + тюнинг (качество 3 — нейтрально, 5 — бонус, 1 — минус)
drop function if exists public.car_stats(jsonb);
create or replace function public.car_stats(p_parts jsonb, p_tuning jsonb default '{}'::jsonb)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'pw', least(10, greatest(0, coalesce(sum((p.stats->>'pw')::int), 0) + coalesce((p_tuning->>'engine')::int - 2, 0))),
    'gr', least(10, greatest(0, coalesce(sum((p.stats->>'gr')::int), 0) + coalesce((p_tuning->>'wheels')::int - 2, 0))),
    'ar', least(10, greatest(0, coalesce(sum((p.stats->>'ar')::int), 0) + coalesce((p_tuning->>'body')::int - 2, 0))),
    'fr', least(10, greatest(0, coalesce(sum((p.stats->>'fr')::int), 0) - coalesce((p_tuning->>'axle')::int - 2, 0))),
    'ms', least(10, greatest(0, coalesce(sum((p.stats->>'ms')::int), 0)))
  )
  from jsonb_each_text(coalesce(p_parts, '{}'::jsonb)) e
  join public.car_parts p on p.code = e.value
$$;
revoke execute on function public.car_stats(jsonb, jsonb) from public, anon;

-- установить деталь со склада: качество = деталь + точность мини-игры (не хуже того, что уже стоит)
create or replace function public.car_install(p_kind text, p_quality int, p_pos int, p_timing int)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); c public.cars; final int; score numeric; bonus int; existing int;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  if p_kind not in ('wheels', 'axle', 'engine', 'body') then raise exception 'Такую деталь нельзя поставить'; end if;
  if p_quality is null or p_quality not between 1 and 5 then raise exception 'Неверное качество детали'; end if;
  if p_pos is null or p_pos not between 0 and 100 or p_timing is null or p_timing not between 0 and 100 then
    raise exception 'Неверный результат установки';
  end if;
  c := public.car_row(uid);
  perform 1 from public.cars where user_id = uid for update;
  select coalesce((c.tuning->>p_kind)::int, 0) into existing;
  score := (p_pos + p_timing) / 2.0;
  -- точная установка добавляет звезду, но никогда не отнимает: деталь не портится
  bonus := case when score >= 85 then 1 else 0 end;
  final := least(5, greatest(1, p_quality + bonus));
  if final <= existing then
    raise exception 'На машине уже стоит не хуже (★%) — не трать деталь', existing;
  end if;
  update public.city_parts set qty = qty - 1
   where user_id = uid and kind = p_kind and quality = p_quality and qty > 0;
  if not found then raise exception 'На складе нет такой детали'; end if;
  delete from public.city_parts where user_id = uid and kind = p_kind and quality = p_quality and qty <= 0;
  update public.cars set tuning = tuning || jsonb_build_object(p_kind, final), updated_at = now()
   where user_id = uid;
  return public.car_state();
end;
$$;
revoke execute on function public.car_install(text, int, int, int) from public, anon;
grant execute on function public.car_install(text, int, int, int) to authenticated;

-- состояние гаража: тюнинг и склад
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

-- гонка: тюнинг учитывается и у игрока, и у соперников
create or replace function public.race_start()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid()); c public.cars; today date := public.hero_today(); tl jsonb; r int;
  n_road int; n_turn int; ring boolean; my jsonb; my_t numeric; racers jsonb := '[]'::jsonb; q record; k int := 0;
  place int; prize int; g int := 0; rid bigint; res jsonb;
  bots jsonb := '[
    {"name": "Тренировочная «Улитка»", "parts": {"body": "cart",  "wheels": "wood",   "axle": "axle",    "engine": "slope",    "paint": "paint_white",  "extra": "none"}},
    {"name": "Тренировочная «Телега»", "parts": {"body": "box",   "wheels": "wood",   "axle": "axle",    "engine": "slope",    "paint": "paint_yellow", "extra": "none"}},
    {"name": "Тренировочная «Пчёлка»", "parts": {"body": "cart",  "wheels": "spoke",  "axle": "axle",    "engine": "slope",    "paint": "paint_orange", "extra": "flag"}},
    {"name": "Тренировочная «Ёжик»",   "parts": {"body": "cart",  "wheels": "spoke",  "axle": "axle",    "engine": "rubber_m", "paint": "paint_green",  "extra": "none"}},
    {"name": "Тренировочная «Жук»",    "parts": {"body": "box",   "wheels": "rubber", "axle": "bearing", "engine": "rubber_m", "paint": "paint_blue",   "extra": "flag"}},
    {"name": "Тренировочная «Стриж»",  "parts": {"body": "wedge", "wheels": "rubber", "axle": "bearing", "engine": "balloon",  "paint": "paint_yellow", "extra": "number"}},
    {"name": "Тренировочная «Сокол»",  "parts": {"body": "drop",  "wheels": "wide",   "axle": "bearing", "engine": "spring",   "paint": "paint_orange", "extra": "lights"}},
    {"name": "Тренировочная «Гепард»", "parts": {"body": "racer", "wheels": "slick",  "axle": "bearing", "engine": "steam",    "paint": "paint_purple", "extra": "spoiler"}},
    {"name": "Тренировочная «Ракета»", "parts": {"body": "racer", "wheels": "slick",  "axle": "bearing", "engine": "electric", "paint": "paint_black",  "extra": "spoiler"}}]'::jsonb;
begin
  if uid is null then raise exception 'Нужно войти'; end if;
  c := public.car_row(uid);
  select * into c from public.cars where user_id = uid for update;
  if c.last_race is not null and c.last_race > now() - interval '12 seconds' then raise exception 'Машина ещё не остыла после гонки — подожди несколько секунд'; end if;

  -- трасса: дороги и мосты города; меньше 4 клеток — кольцо вокруг города
  select coalesce((select tiles from public.city where user_id = uid), '[]'::jsonb) into tl;
  r := public.city_r(uid);
  select count(*), count(*) filter (where not (
           (e1 and e2 and not e3 and not e4) or (e3 and e4 and not e1 and not e2) or (e1::int + e2::int + e3::int + e4::int) <= 1))
    into n_road, n_turn
    from (select public.city_at(tl, x + 1, y) in ('road', 'bridge') is true as e1, public.city_at(tl, x - 1, y) in ('road', 'bridge') is true as e2,
                 public.city_at(tl, x, y + 1) in ('road', 'bridge') is true as e3, public.city_at(tl, x, y - 1) in ('road', 'bridge') is true as e4
            from (select (t->>'x')::int as x, (t->>'y')::int as y from jsonb_array_elements(tl) t where t->>'c' in ('road', 'bridge')) s) w;
  ring := n_road < 4;
  if ring then n_road := 8 * (r + 1); n_turn := 4; end if;

  my := public.car_stats(c.parts, c.tuning);
  my_t := public.car_lap(my, n_road - n_turn, n_turn);
  racers := jsonb_build_array(jsonb_build_object('name', c.name, 'me', true, 'kind', 'me', 'parts', c.parts, 'tuning', c.tuning, 'stats', my,
    'time', round(my_t * (0.95 + random()::numeric * 0.1), 3)));

  -- соперники: машины других игроков с похожей силой (имя, детали и тюнинг)
  for q in
    select o.name, o.parts, o.tuning, public.car_stats(o.parts, o.tuning) as s
      from public.cars o
     where o.user_id <> uid and o.updated_at > now() - interval '60 days'
     order by abs(public.car_lap(public.car_stats(o.parts, o.tuning), n_road - n_turn, n_turn) - my_t) / greatest(my_t, 1) + random() * 0.35
     limit 3
  loop
    k := k + 1;
    racers := racers || jsonb_build_object('name', q.name, 'kind', 'player', 'parts', q.parts, 'tuning', q.tuning, 'stats', q.s,
      'time', round(public.car_lap(q.s, n_road - n_turn, n_turn) * (0.95 + random()::numeric * 0.1), 3));
  end loop;
  -- не хватает игроков — тренировочные машины примерно той же силы
  for q in
    select b->>'name' as name, b->'parts' as parts, public.car_stats(b->'parts') as s
      from jsonb_array_elements(bots) b
     order by abs(public.car_lap(public.car_stats(b->'parts'), n_road - n_turn, n_turn) - my_t) / greatest(my_t, 1) + random() * 0.6
     limit greatest(0, 3 - k)
  loop
    racers := racers || jsonb_build_object('name', q.name, 'kind', 'bot', 'parts', q.parts, 'stats', q.s,
      'time', round(public.car_lap(q.s, n_road - n_turn, n_turn) * (0.95 + random()::numeric * 0.1), 3));
  end loop;

  select jsonb_agg(x order by (x->>'time')::numeric) into racers from jsonb_array_elements(racers) x;
  select i::int into place from jsonb_array_elements(racers) with ordinality a(x, i) where (x->>'me')::boolean is true;

  select greatest(0, 5 - count(*)) into prize from public.races where user_id = uid and day = today and gears > 0;
  if prize > 0 then g := (array[6, 3, 1, 0])[place]; end if;
  res := jsonb_build_object('track', jsonb_build_object('n', n_road, 'turns', n_turn, 'ring', ring), 'racers', racers);
  insert into public.races (user_id, day, place, gears, result) values (uid, today, place, g, res) returning id into rid;
  if g > 0 then perform public.hero_bonus(uid, 'game', 'race:' || rid, '{}'::jsonb, g, 'Гонка в городе: ' || place || ' место', true); end if;
  update public.cars set races = races + 1, wins = wins + (place = 1)::int, last_race = now() where user_id = uid;
  return res || jsonb_build_object('id', rid, 'place', place, 'gears', g, 'prize_left', greatest(0, prize - (g > 0)::int),
    'balance', coalesce((select gears from public.hero where user_id = uid), 0));
end;
$$;
revoke execute on function public.race_start() from public, anon;
grant execute on function public.race_start() to authenticated;
