-- 85: город — районы и работа жителей.
-- 1) У построек появился район: home (дома), work (поле, рынок, сад…), industry (мастерские, мельницы, станции),
--    nature, road. Промзона не ставится вплотную к домам (и дом — к промзоне): районы не «соприкасаются».
-- 2) У построек появились рабочие места (city_items.jobs). Жители работают не только в мастерских:
--    поле, рынок, сад, мельницы и станции приносят +1 ⚙ в день за каждого работника (в мастерских — детали).
-- 3) city_ready: доход = постройки + группы клеток + работники обычных мест + бонус за промзону (кластер), предел 60 ⚙/день.
-- 4) city_assign принимает любую постройку с jobs > 0, city_produce не трогает обычные рабочие места,
--    city_jobs_sync сохраняет их при перестановке зданий.
-- 5) city_state отдаёт район и рабочие места у построек, все рабочие места, свободных жителей и остаток гонок с наградой.
-- Идемпотентно.

alter table public.city_items add column if not exists zone text not null default 'work';
alter table public.city_items add column if not exists jobs int not null default 0;

update public.city_items set zone = 'home',    jobs = 0 where code in ('house', 'well', 'fire');
update public.city_items set zone = 'work',    jobs = 0 where code in ('fountain', 'monument');
update public.city_items set zone = 'work',    jobs = 2 where code = 'field';
update public.city_items set zone = 'work',    jobs = 3 where code = 'stall';
update public.city_items set zone = 'work',    jobs = 1 where code = 'garden';
update public.city_items set zone = 'work',    jobs = 2 where code in ('ferris', 'lab');
update public.city_items set zone = 'industry', jobs = 2 where code in ('watermill', 'windmill', 'solar');
update public.city_items set zone = 'industry', jobs = 3 where code = 'leonardo';
update public.city_items set zone = 'industry', jobs = 3 where code in ('wheelshop', 'smithy', 'garage', 'sawmill');
update public.city_items set zone = 'nature',  jobs = 0 where code in ('tree', 'forest', 'flowers', 'water');
update public.city_items set zone = 'road',    jobs = 0 where code in ('road', 'bridge', 'lamp');

-- ---------- доход города: постройки + группы + работники + промзона ----------
create or replace function public.city_ready(p_user uuid)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select case when c.collected_on = public.hero_today() then 0 else least(60,
    coalesce((
      select sum(i.income + case when i.merge > 0 and exists (
               select 1 from jsonb_array_elements(c.tiles) n
                where n->>'c' = t->>'c' and abs((n->>'x')::int - (t->>'x')::int) + abs((n->>'y')::int - (t->>'y')::int) = 1)
             then i.merge else 0 end)
        from jsonb_array_elements(c.tiles) t join public.city_items i on i.code = t->>'c'), 0)
    + coalesce((
      select sum(public.city_bonus(g.n)) from (select distinct q.gid, q.n, q.c from public.city_groups(c.tiles) q) g
       where g.c in ('house', 'field', 'forest', 'flowers', 'tree')), 0)
    -- обычная работа: каждый житель приносит 1 ⚙ в день (мастерские дают детали, а не монеты)
    + coalesce((
      select sum(j.workers) from public.city_jobs j
        cross join lateral (select public.city_at(c.tiles, j.x, j.y) as code) q
        join public.city_items i on i.code = q.code
       where j.user_id = c.user_id and public.city_part_kind(q.code) is null and i.jobs > 0), 0)
    -- промзона: мастерские и мельницы, стоящие рядом, работают дружнее (+1 за каждое такое здание, не больше +5)
    + coalesce((
      select least(5, count(*)) from jsonb_array_elements(c.tiles) t
        join public.city_items i on i.code = t->>'c'
       where i.zone = 'industry' and exists (
         select 1 from jsonb_array_elements(c.tiles) n join public.city_items ni on ni.code = n->>'c'
          where ni.zone = 'industry'
            and abs((n->>'x')::int - (t->>'x')::int) <= 1
            and abs((n->>'y')::int - (t->>'y')::int) <= 1
            and not ((n->>'x')::int = (t->>'x')::int and (n->>'y')::int = (t->>'y')::int))), 0))::int end
  from public.city c where c.user_id = p_user
$$;
revoke execute on function public.city_ready(uuid) from public, anon, authenticated;

-- ---------- поставить постройку: районы не соприкасаются ----------
create or replace function public.city_place(p_code text, p_x int, p_y int)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid()); it public.city_items; c public.city; e int; ok boolean; gift boolean;
  left_gears int; here text; has_road boolean;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  select * into it from public.city_items where code = p_code and active;
  if not found then raise exception 'Такой постройки нет'; end if;
  insert into public.city (user_id) values (uid) on conflict (user_id) do nothing;
  insert into public.city_plots (user_id, px, py, landed) values (uid, 0, 0, false)
    on conflict (user_id, px, py) do nothing;
  perform public.city_land_plot(uid, 0, 0);
  select * into c from public.city where user_id = uid for update;
  e := public.city_era(uid);
  ok := case when it.lesson_id is not null
    then exists (select 1 from public.lesson_progress p where p.user_id = uid and p.lesson_id = it.lesson_id and p.status = 'approved')
    else it.era <= e end;
  if not ok then raise exception 'Эта постройка ещё не открыта'; end if;
  if p_x = 0 and p_y = 0 then raise exception 'Здесь сердце города — строить нельзя'; end if;
  if not public.city_cell_owned(uid, p_x, p_y) then raise exception 'Это чужая земля — сначала купи участок'; end if;
  here := public.city_at(c.tiles, p_x, p_y);
  if it.need = 'on_water' then
    if here is distinct from 'water' then raise exception 'Мост ставится только на реку'; end if;
  elsif here is not null and here <> 'hill' then
    raise exception 'Клетка занята — выбери свободную';
  end if;
  if it.need = 'water_adj' and not exists (select 1 from (values (1, 0), (-1, 0), (0, 1), (0, -1)) d(dx, dy)
       where public.city_at(c.tiles, p_x + d.dx, p_y + d.dy) in ('water', 'bridge')) then
    raise exception 'Водяную мельницу строят у реки — сначала проведи рядом реку';
  end if;
  -- склон: строить можно только у проложенной дороги (а дорогу и реку — можно)
  if here = 'hill' and it.code not in ('road', 'water', 'forest', 'tree', 'flowers', 'field', 'lamp')
     and not public.city_road_ok(c.tiles, p_x, p_y) then
    raise exception 'На склоне строят у дороги — проложи дорогу рядом';
  end if;
  -- постройка должна стоять у живой дороги; правило включается, когда в городе уже есть дороги
  select exists (select 1 from jsonb_array_elements(c.tiles) t where t->>'c' in ('road', 'bridge')) into has_road;
  if has_road and it.code = any (array['house', 'sawmill', 'smithy', 'garden', 'well', 'stall', 'wheelshop',
      'watermill', 'windmill', 'ferris', 'lab', 'fountain', 'leonardo', 'garage', 'solar', 'monument', 'fire'])
     and not public.city_road_ok(c.tiles, p_x, p_y) then
    raise exception 'Нет дороги — проложи её от сердца города';
  end if;
  -- промзона и дома не должны касаться друг друга (включая угол)
  if it.zone = 'industry' and exists (
       select 1 from jsonb_array_elements(c.tiles) t join public.city_items i on i.code = t->>'c'
        where i.zone = 'home'
          and abs((t->>'x')::int - p_x) <= 1 and abs((t->>'y')::int - p_y) <= 1) then
    raise exception 'Промзона не ставится вплотную к домам — отступи хотя бы одну клетку';
  end if;
  if it.zone = 'home' and exists (
       select 1 from jsonb_array_elements(c.tiles) t join public.city_items i on i.code = t->>'c'
        where i.zone = 'industry'
          and abs((t->>'x')::int - p_x) <= 1 and abs((t->>'y')::int - p_y) <= 1) then
    raise exception 'Дом не ставится вплотную к промзоне — отступи хотя бы одну клетку';
  end if;
  gift := it.lesson_id is not null and not (it.code = any (c.gifts));
  if not gift then
    update public.hero set gears = gears - it.price, updated_at = now() where user_id = uid and gears >= it.price returning gears into left_gears;
    if not found then raise exception 'Не хватает шестерёнок'; end if;
  end if;
  update public.city set
    tiles = case when it.need = 'on_water' or here = 'hill'
      then (select coalesce(jsonb_agg(case when (t->>'x')::int = p_x and (t->>'y')::int = p_y
              then (t - 'r' - 'm') || jsonb_build_object('c', it.code) || case when gift then '{"g": true}'::jsonb else '{}'::jsonb end
              else t end), '[]'::jsonb) from jsonb_array_elements(tiles) t)
      else tiles || jsonb_build_array(jsonb_build_object('x', p_x, 'y', p_y, 'c', it.code) || case when gift then '{"g": true}'::jsonb else '{}'::jsonb end) end,
    gifts = case when gift then array_append(gifts, it.code) else gifts end,
    updated_at = now()
  where user_id = uid;
  return jsonb_build_object('gift', gift, 'gears', left_gears);
end;
$$;
revoke execute on function public.city_place(text, int, int) from public, anon;

-- переставить постройку: те же правила районов
create or replace function public.city_move(p_x int, p_y int, p_to_x int, p_to_y int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); c public.city; i int; cell text; it public.city_items;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  select * into c from public.city where user_id = uid for update;
  if not found then raise exception 'Город ещё не построен'; end if;
  select k - 1, v->>'c' into i, cell from jsonb_array_elements(c.tiles) with ordinality t(v, k) where (v->>'x')::int = p_x and (v->>'y')::int = p_y limit 1;
  if i is null then raise exception 'Здесь ничего нет'; end if;
  if cell in ('bridge', 'water') then raise exception 'Реку и мост не переставить — их можно убрать и построить заново'; end if;
  select * into it from public.city_items where city_items.code = cell;
  if not public.city_cell_owned(uid, p_to_x, p_to_y) or (p_to_x = 0 and p_to_y = 0) or public.city_at(c.tiles, p_to_x, p_to_y) is not null then
    raise exception 'Туда переставить нельзя — выбери свободную клетку на своей земле';
  end if;
  if it.need = 'water_adj'
     and not exists (select 1 from (values (1, 0), (-1, 0), (0, 1), (0, -1)) d(dx, dy)
       where public.city_at(c.tiles, p_to_x + d.dx, p_to_y + d.dy) in ('water', 'bridge')) then
    raise exception 'Водяная мельница должна стоять у реки';
  end if;
  if it.zone = 'industry' and exists (
       select 1 from jsonb_array_elements(c.tiles) t join public.city_items i2 on i2.code = t->>'c'
        where i2.zone = 'home'
          and abs((t->>'x')::int - p_to_x) <= 1 and abs((t->>'y')::int - p_to_y) <= 1) then
    raise exception 'Промзона не ставится вплотную к домам — отступи хотя бы одну клетку';
  end if;
  if it.zone = 'home' and exists (
       select 1 from jsonb_array_elements(c.tiles) t join public.city_items i2 on i2.code = t->>'c'
        where i2.zone = 'industry'
          and abs((t->>'x')::int - p_to_x) <= 1 and abs((t->>'y')::int - p_to_y) <= 1) then
    raise exception 'Дом не ставится вплотную к промзоне — отступи хотя бы одну клетку';
  end if;
  update public.city set tiles = jsonb_set(jsonb_set(tiles, array[i::text, 'x'], to_jsonb(p_to_x)), array[i::text, 'y'], to_jsonb(p_to_y)), updated_at = now()
  where user_id = uid;
end;
$$;
revoke execute on function public.city_move(int, int, int, int) from public, anon;

-- рабочее место убирается, только если на клетке больше нет постройки с работой
create or replace function public.city_jobs_sync()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.city_jobs j
   where j.user_id = new.user_id
     and not exists (
       select 1 from jsonb_array_elements(new.tiles) t
        join public.city_items i on i.code = t->>'c'
        where (t->>'x')::int = j.x and (t->>'y')::int = j.y and i.jobs > 0);
  return new;
end;
$$;
drop trigger if exists city_jobs_sync on public.city;
create trigger city_jobs_sync after insert or update of tiles on public.city
  for each row execute function public.city_jobs_sync();

-- назначить жителей на любую работу (0 — снять всех)
create or replace function public.city_assign(p_x int, p_y int, p_workers int)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); c public.city; cell text; it public.city_items; kind text; pop int; used int;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  if p_workers is null or p_workers < 0 then raise exception 'Число жителей не может быть отрицательным'; end if;
  select * into c from public.city where user_id = uid for update;
  if not found then raise exception 'Город ещё не построен'; end if;
  cell := public.city_at(c.tiles, p_x, p_y);
  select * into it from public.city_items where city_items.code = cell;
  if not found or it.jobs <= 0 then raise exception 'Здесь нет рабочих мест — выбери мастерскую, поле, рынок или мельницу'; end if;
  if p_workers > it.jobs then raise exception 'На этой постройке % рабочих мест', it.jobs; end if;
  kind := public.city_part_kind(cell);
  if p_workers = 0 then
    delete from public.city_jobs where user_id = uid and x = p_x and y = p_y;
    return jsonb_build_object('workers', 0, 'kind', kind, 'jobs', it.jobs, 'title', it.title);
  end if;
  pop := public.city_pop(uid);
  select coalesce(sum(workers), 0) into used from public.city_jobs
   where user_id = uid and not (x = p_x and y = p_y);
  if used + p_workers > pop then
    raise exception 'Свободных жителей не хватает: всего %, занято %', pop, used;
  end if;
  insert into public.city_jobs (user_id, x, y, workers) values (uid, p_x, p_y, p_workers)
    on conflict (user_id, x, y) do update set workers = excluded.workers;
  return jsonb_build_object('workers', p_workers, 'kind', kind, 'jobs', it.jobs, 'title', it.title);
end;
$$;
revoke execute on function public.city_assign(int, int, int) from public, anon;

-- производство: обычные рабочие места не трогаем и не удаляем
create or replace function public.city_produce()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid()); c public.city; rec record;
  cycle int; maxc int := 12; cap int := 12;
  cycles int; q int; have int; total int := 0; items jsonb := '[]'::jsonb; knd text;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  select * into c from public.city where user_id = uid;
  if not found then return jsonb_build_object('produced', 0, 'items', '[]'::jsonb); end if;
  cycle := public.city_part_seconds();
  for rec in select * from public.city_jobs where user_id = uid loop
    knd := public.city_part_kind(public.city_at(c.tiles, rec.x, rec.y));
    if knd is null then continue; end if;   -- обычная работа: монеты, не детали
    cycles := floor(extract(epoch from (now() - rec.last_at)) / cycle)::int;
    if cycles <= 0 then continue; end if;
    cycles := least(cycles, maxc);
    select coalesce(sum(qty), 0) into have from public.city_parts where user_id = uid and kind = knd;
    cycles := least(cycles, greatest(0, cap - have));
    if cycles <= 0 then continue; end if;
    q := 1 + rec.workers
           + case when public.city_era(uid) >= 2 then 1 else 0 end
           + case when coalesce((select craft from public.hero where user_id = uid), 0) >= 5 then 1 else 0 end;
    q := least(5, greatest(1, q));
    insert into public.city_parts (user_id, kind, quality, qty) values (uid, knd, q, cycles)
      on conflict (user_id, kind, quality) do update set qty = public.city_parts.qty + cycles;
    update public.city_jobs set last_at = rec.last_at + make_interval(secs => cycles * cycle)
     where user_id = uid and x = rec.x and y = rec.y;
    total := total + cycles;
    items := items || jsonb_build_array(jsonb_build_object('kind', knd, 'quality', q, 'qty', cycles));
  end loop;
  return jsonb_build_object('produced', total, 'items', items);
end;
$$;
revoke execute on function public.city_produce() from public, anon, authenticated;
grant execute on function public.city_produce() to authenticated;

-- ---------- состояние города: районы, рабочие места, свободные жители ----------
create or replace function public.city_state()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); e int; c public.city; r int; plots jsonb; opts jsonb; steps jsonb; goals jsonb;
        nx_title text; nx_total int; nx_done int; jobs jsonb; parts jsonb; pop int; busy int; jobs_total int; prize int;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  insert into public.city (user_id) values (uid) on conflict (user_id) do nothing;
  insert into public.city_plots (user_id, px, py, landed) values (uid, 0, 0, false)
    on conflict (user_id, px, py) do nothing;
  select * into c from public.city where user_id = uid;
  e := public.city_era(uid); r := public.city_r(uid);
  select coalesce(jsonb_agg(jsonb_build_object('px', px, 'py', py) order by px, py), '[]'::jsonb)
    into plots from public.city_plots where user_id = uid;
  select coalesce(jsonb_agg(jsonb_build_object('px', q.px, 'py', q.py, 'price', public.city_plot_price(q.px, q.py))
                            order by public.city_plot_price(q.px, q.py), q.px, q.py), '[]'::jsonb)
    into opts
    from (select distinct p.px + d.dx as px, p.py + d.dy as py
            from public.city_plots p
            cross join (values (1, 0), (-1, 0), (0, 1), (0, -1)) d(dx, dy)
           where p.user_id = uid
             and abs(p.px + d.dx) + abs(p.py + d.dy) <= 4
             and not exists (select 1 from public.city_plots o
                              where o.user_id = uid and o.px = p.px + d.dx and o.py = p.py + d.dy)) q;
  select coalesce(jsonb_agg(step order by step), '[]'::jsonb) into steps
    from public.city_steps where user_id = uid;
  select coalesce(jsonb_agg(jsonb_build_object(
           'n', g.n, 'title', g.title, 'reward', g.reward,
           'done', public.city_goal_ok(uid, g.n),
           'claimed', exists (select 1 from public.city_goals cg where cg.user_id = uid and cg.n = g.n)) order by g.n), '[]'::jsonb)
    into goals
    from (values (1, 'Построй 10 клеток города', 20),
                 (2, 'Поставь четыре разные постройки', 25),
                 (3, 'Проложи от сердца дорогу в 6 клеток', 30),
                 (4, 'Купи второй участок земли', 30),
                 (5, 'Доведи население до 20', 35),
                 (6, 'Построй мельницу у реки', 40)) g(n, title, reward);
  pop := public.city_pop(uid);
  select coalesce(sum(workers), 0) into busy from public.city_jobs where user_id = uid;
  select coalesce(sum(i.jobs), 0) into jobs_total
    from jsonb_array_elements(c.tiles) t join public.city_items i on i.code = t->>'c';
  select coalesce(jsonb_agg(jsonb_build_object(
           'x', j.x, 'y', j.y, 'workers', j.workers,
           'code', q.code,
           'title', i.title,
           'zone', i.zone,
           'jobs', i.jobs,
           'kind', public.city_part_kind(q.code),
           'quality', case when public.city_part_kind(q.code) is not null then least(5, greatest(1, 1 + j.workers
                       + case when e >= 2 then 1 else 0 end
                       + case when coalesce((select craft from public.hero where user_id = uid), 0) >= 5 then 1 else 0 end)) end,
           'pending', case when public.city_part_kind(q.code) is not null then least(12,
                        floor(extract(epoch from (now() - j.last_at)) / public.city_part_seconds())::int,
                        greatest(0, 12 - (select coalesce(sum(p2.qty), 0) from public.city_parts p2
                                           where p2.user_id = uid and p2.kind = public.city_part_kind(q.code)))) else 0 end,
           'progress', case when public.city_part_kind(q.code) is not null then
                        least(1.0, extract(epoch from (now() - j.last_at)) / public.city_part_seconds()) else 1.0 end,
           'ready_in', case when public.city_part_kind(q.code) is not null then
                        greatest(0, ceil(public.city_part_seconds() - extract(epoch from (now() - j.last_at))))::int else 0 end,
           'income', case when public.city_part_kind(q.code) is null then j.workers else 0 end
         ) order by j.y, j.x), '[]'::jsonb)
    into jobs
    from public.city_jobs j
    cross join lateral (select public.city_at(c.tiles, j.x, j.y) as code) q
    join public.city_items i on i.code = q.code
   where j.user_id = uid;
  select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'quality', quality, 'qty', qty) order by kind, quality desc), '[]'::jsonb)
    into parts from public.city_parts where user_id = uid;
  select m.title, count(l.id) as total,
         count(l.id) filter (where exists (select 1 from public.lesson_progress p where p.user_id = uid and p.lesson_id = l.id and p.status = 'approved')) as done
    into nx_title, nx_total, nx_done
    from public.modules m join public.lessons l on l.module_id = m.id
   where m.course_id = (select mm.course_id from public.modules mm join public.lessons ll on ll.module_id = mm.id
                         left join public.lesson_progress pp on pp.lesson_id = ll.id and pp.user_id = uid and pp.status = 'approved'
                         group by mm.course_id order by count(pp.lesson_id) desc, mm.course_id limit 1)
   group by m.id, m.title, m.sort
  having count(l.id) filter (where exists (select 1 from public.lesson_progress p where p.user_id = uid and p.lesson_id = l.id and p.status = 'approved')) < count(l.id)
   order by m.sort limit 1;
  select greatest(0, 5 - count(*)) into prize from public.races where user_id = uid and day = public.hero_today() and gears > 0;
  return jsonb_build_object(
    'era', e,
    'radius', r,
    'plots', plots,
    'plot_options', opts,
    'admin', public.is_admin(),
    'expand_price', null,
    'steps', steps,
    'steps_done', jsonb_array_length(steps),
    'collected_today', coalesce(c.collected_on = public.hero_today(), false),
    'goals', goals,
    'pop_total', pop,
    'pop_free', greatest(0, pop - busy),
    'jobs_used', busy,
    'jobs_total', jobs_total,
    'prize_left', prize,
    'jobs', jobs,
    'parts', parts,
    'parts_cap', 12,
    'gears', coalesce((select gears from public.hero where user_id = uid), 0),
    'tiles', c.tiles,
    'ready', coalesce(public.city_ready(uid), 0),
    'next_hint', case when nx_title is not null then 'блок «' || nx_title || '»' end,
    'next_done', nx_done, 'next_total', nx_total,
    'items', coalesce((select jsonb_agg(jsonb_build_object(
        'code', i.code, 'title', i.title, 'price', i.price, 'income', i.income, 'refund', i.price / 2, 'need', i.need,
        'merge', i.merge, 'once', i.once, 'zone', i.zone, 'jobs', i.jobs,
        'pop', case when i.code = 'house' then i.pop + 2 * e else i.pop end,
        'era', i.era, 'unlocked', u.ok, 'free', u.ok and i.lesson_id is not null and not (i.code = any (c.gifts)),
        'lesson', case when not u.ok and i.lesson_id is not null then l.title end) order by i.sort, i.code)
      from public.city_items i
      left join public.lessons l on l.id = i.lesson_id
      cross join lateral (select case when i.lesson_id is not null
          then exists (select 1 from public.lesson_progress p where p.user_id = uid and p.lesson_id = i.lesson_id and p.status = 'approved')
          else i.era <= e end as ok) u
      where i.active), '[]'::jsonb));
end;
$$;
revoke execute on function public.city_state() from public, anon;
