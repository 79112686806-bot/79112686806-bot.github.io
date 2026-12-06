-- 75 (локально, на проде ЕЩЁ НЕ ПРИМЕНЕНА): детали делаются реже и удалять их может только админ.
-- 1) Цикл производства — 15 минут (было 4): city_part_seconds() в одном месте, чтобы менять цену времени.
-- 2) city_part_drop — только is_admin (ученик не может выбрасывать детали).
-- 3) city_collect_part и city_state считают pending/progress/ready_in по новому циклу.
-- 4) city_produce (старый путь) тоже с новым циклом. Идемпотентно.

create or replace function public.city_part_seconds()
returns int
language sql
immutable
set search_path = ''
as $$ select 900 $$;

create or replace function public.city_part_drop(p_kind text, p_quality int, p_qty int default 1)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); have int; left_qty int;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  if not public.is_admin() then raise exception 'Удалять детали может только администратор'; end if;
  if p_kind not in ('wheels', 'axle', 'engine', 'body') then raise exception 'Такой детали нет'; end if;
  if p_quality is null or p_quality not between 1 and 5 then raise exception 'Неверное качество детали'; end if;
  if p_qty is null or p_qty < 1 then raise exception 'Сколько деталей удалить?'; end if;
  select qty into have from public.city_parts
   where user_id = uid and kind = p_kind and quality = p_quality for update;
  if not found then raise exception 'На складе нет такой детали'; end if;
  if p_qty >= have then
    delete from public.city_parts where user_id = uid and kind = p_kind and quality = p_quality;
    left_qty := 0;
  else
    update public.city_parts set qty = qty - p_qty
     where user_id = uid and kind = p_kind and quality = p_quality;
    left_qty := have - p_qty;
  end if;
  return jsonb_build_object('kind', p_kind, 'quality', p_quality, 'left', left_qty, 'removed', least(p_qty, have));
end;
$$;
revoke execute on function public.city_part_drop(text, int, int) from public, anon;
grant execute on function public.city_part_drop(text, int, int) to authenticated;

create or replace function public.city_collect_part(p_x int, p_y int)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid()); c public.city; rec public.city_jobs; knd text;
  cycles int; q int; have int; cap int := 12; cycle int; e int;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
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
  q := 1 + rec.workers
         + case when e >= 2 then 1 else 0 end
         + case when coalesce((select craft from public.hero where user_id = uid), 0) >= 5 then 1 else 0 end;
  q := least(5, greatest(1, q));
  insert into public.city_parts (user_id, kind, quality, qty) values (uid, knd, q, cycles)
    on conflict (user_id, kind, quality) do update set qty = public.city_parts.qty + excluded.qty;
  update public.city_jobs set last_at = rec.last_at + make_interval(secs => cycles * cycle)
   where user_id = uid and x = p_x and y = p_y;
  return jsonb_build_object('kind', knd, 'quality', q, 'qty', cycles);
end;
$$;
revoke execute on function public.city_collect_part(int, int) from public, anon;
grant execute on function public.city_collect_part(int, int) to authenticated;

create or replace function public.city_produce()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid()); c public.city; rec record;
  cycle int := public.city_part_seconds(); maxc int := 12; cap int := 12;
  cycles int; q int; have int; total int := 0; items jsonb := '[]'::jsonb;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  select * into c from public.city where user_id = uid;
  if not found then return jsonb_build_object('produced', 0, 'items', '[]'::jsonb); end if;
  for rec in select * from public.city_jobs where user_id = uid loop
    if public.city_part_kind(public.city_at(c.tiles, rec.x, rec.y)) is null then
      delete from public.city_jobs where user_id = uid and x = rec.x and y = rec.y;
      continue;
    end if;
    cycles := floor(extract(epoch from (now() - rec.last_at)) / cycle)::int;
    if cycles <= 0 then continue; end if;
    cycles := least(cycles, maxc);
    select coalesce(sum(qty), 0) into have from public.city_parts where user_id = uid and kind =
      public.city_part_kind(public.city_at(c.tiles, rec.x, rec.y));
    cycles := least(cycles, greatest(0, cap - have));
    if cycles <= 0 then continue; end if;
    q := 1 + rec.workers
           + case when public.city_era(uid) >= 2 then 1 else 0 end
           + case when coalesce((select craft from public.hero where user_id = uid), 0) >= 5 then 1 else 0 end;
    q := least(5, greatest(1, q));
    insert into public.city_parts (user_id, kind, quality, qty)
      values (uid, public.city_part_kind(public.city_at(c.tiles, rec.x, rec.y)), q, cycles)
      on conflict (user_id, kind, quality) do update set qty = public.city_parts.qty + excluded.qty;
    update public.city_jobs set last_at = rec.last_at + make_interval(secs => cycles * cycle)
     where user_id = uid and x = rec.x and y = rec.y;
    total := total + cycles;
    items := items || jsonb_build_array(jsonb_build_object(
      'kind', public.city_part_kind(public.city_at(c.tiles, rec.x, rec.y)), 'quality', q, 'qty', cycles));
  end loop;
  return jsonb_build_object('produced', total, 'items', items);
end;
$$;
revoke execute on function public.city_produce() from public, anon;

-- состояние: заказы считаются по новому циклу
create or replace function public.city_state()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); e int; c public.city; r int; plots jsonb; opts jsonb; steps jsonb; goals jsonb;
        nx_title text; nx_total int; nx_done int; jobs jsonb; parts jsonb; pop int; busy int;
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
  select coalesce(jsonb_agg(jsonb_build_object(
           'x', j.x, 'y', j.y, 'workers', j.workers,
           'kind', public.city_part_kind(public.city_at(c.tiles, j.x, j.y)),
           'quality', least(5, greatest(1, 1 + j.workers
                       + case when e >= 2 then 1 else 0 end
                       + case when coalesce((select craft from public.hero where user_id = uid), 0) >= 5 then 1 else 0 end)),
           'pending', least(12,
                        floor(extract(epoch from (now() - j.last_at)) / public.city_part_seconds())::int,
                        greatest(0, 12 - (select coalesce(sum(p2.qty), 0) from public.city_parts p2
                                           where p2.user_id = uid
                                             and p2.kind = public.city_part_kind(public.city_at(c.tiles, j.x, j.y))))),
           'progress', least(1.0, extract(epoch from (now() - j.last_at)) / public.city_part_seconds()),
           'ready_in', greatest(0, ceil(public.city_part_seconds() - extract(epoch from (now() - j.last_at))))::int
         ) order by j.y, j.x), '[]'::jsonb)
    into jobs from public.city_jobs j where j.user_id = uid;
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
    'pop_free', pop - busy,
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
        'merge', i.merge, 'once', i.once,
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
