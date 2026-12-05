-- 71 (локально, на проде ЕЩЁ НЕ ПРИМЕНЕНА): жители и производство деталей.
-- Жители города (население домов) могут работать в мастерских: мастерская колесника → колёса,
-- кузница → ось, автозавод → двигатель, лесопилка → кузов. Деталь делается раз в 4 минуты (идёт и без игрока),
-- качество ★1–5 зависит от числа рабочих, эпохи и мастерства героя. Детали лежат на складе (до 12 каждого вида).
-- Установка деталей на машину и тюнинг — следующая миграция/шаг (тут только производство и склад).
-- Идемпотентно; city_reset чистит и мастерские, и склад.

-- ---------- население и профессии ----------
create or replace function public.city_pop(p_user uuid)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(case when i.code = 'house' then i.pop + 2 * public.city_era(p_user) else i.pop end), 0) + 4
    from jsonb_array_elements(coalesce((select tiles from public.city where user_id = p_user), '[]'::jsonb)) t
    join public.city_items i on i.code = t->>'c'
   where not coalesce((t->>'r')::boolean, false)
$$;
revoke execute on function public.city_pop(uuid) from public, anon, authenticated;

-- что делает мастерская
create or replace function public.city_part_kind(p_code text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case p_code
    when 'wheelshop' then 'wheels'
    when 'smithy' then 'axle'
    when 'garage' then 'engine'
    when 'sawmill' then 'body'
  end
$$;

-- ---------- рабочие места и склад ----------
create table if not exists public.city_jobs (
  user_id uuid not null references public.profiles (id) on delete cascade,
  x       int not null,
  y       int not null,
  workers int not null check (workers between 1 and 3),
  last_at timestamptz not null default now(),
  primary key (user_id, x, y)
);
alter table public.city_jobs enable row level security;
drop policy if exists city_jobs_read on public.city_jobs;
create policy city_jobs_read on public.city_jobs for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

create table if not exists public.city_parts (
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind    text not null check (kind in ('wheels', 'axle', 'engine', 'body')),
  quality int not null check (quality between 1 and 5),
  qty     int not null default 0 check (qty >= 0),
  primary key (user_id, kind, quality)
);
alter table public.city_parts enable row level security;
drop policy if exists city_parts_read on public.city_parts;
create policy city_parts_read on public.city_parts for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- мастерскую снесли или переставили — рабочее место убираем (жители освобождаются)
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
        where (t->>'x')::int = j.x and (t->>'y')::int = j.y
          and t->>'c' in ('wheelshop', 'smithy', 'garage', 'sawmill'));
  return new;
end;
$$;
drop trigger if exists city_jobs_sync on public.city;
create trigger city_jobs_sync after insert or update of tiles on public.city
  for each row execute function public.city_jobs_sync();

-- назначить жителей на мастерскую (0 — снять всех)
create or replace function public.city_assign(p_x int, p_y int, p_workers int)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); c public.city; code text; kind text; pop int; used int;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  if p_workers is null or p_workers < 0 or p_workers > 3 then raise exception 'На одну мастерскую — от 0 до 3 жителей'; end if;
  select * into c from public.city where user_id = uid for update;
  if not found then raise exception 'Город ещё не построен'; end if;
  code := public.city_at(c.tiles, p_x, p_y);
  kind := public.city_part_kind(code);
  if kind is null then raise exception 'Здесь не мастерская — выбери мастерскую, кузницу, автозавод или лесопилку'; end if;
  if p_workers = 0 then
    delete from public.city_jobs where user_id = uid and x = p_x and y = p_y;
    return jsonb_build_object('workers', 0, 'kind', kind);
  end if;
  pop := public.city_pop(uid);
  select coalesce(sum(workers), 0) into used from public.city_jobs
   where user_id = uid and not (x = p_x and y = p_y);
  if used + p_workers > pop then
    raise exception 'Свободных жителей не хватает: всего %, занято %', pop, used;
  end if;
  insert into public.city_jobs (user_id, x, y, workers) values (uid, p_x, p_y, p_workers)
    on conflict (user_id, x, y) do update set workers = excluded.workers;
  return jsonb_build_object('workers', p_workers, 'kind', kind);
end;
$$;
revoke execute on function public.city_assign(int, int, int) from public, anon;

-- собрать готовые детали: цикл 4 минуты, максимум 12 циклов за раз, склад — 12 каждого вида
create or replace function public.city_produce()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid()); c public.city; rec record;
  cycle int := 240; maxc int := 12; cap int := 12;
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

-- ---------- состояние ----------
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
  -- рабочие места и склад
  pop := public.city_pop(uid);
  select coalesce(sum(workers), 0) into busy from public.city_jobs where user_id = uid;
  select coalesce(jsonb_agg(jsonb_build_object(
           'x', j.x, 'y', j.y, 'workers', j.workers,
           'kind', public.city_part_kind(public.city_at(c.tiles, j.x, j.y)),
           'progress', least(1.0, extract(epoch from (now() - j.last_at)) / 240.0),
           'ready_in', greatest(0, ceil(240 - extract(epoch from (now() - j.last_at))))::int
         ) order by j.y, j.x), '[]'::jsonb)
    into jobs from public.city_jobs j where j.user_id = uid;
  select coalesce(jsonb_agg(jsonb_build_object('kind', kind, 'quality', quality, 'qty', qty) order by kind, quality desc), '[]'::jsonb)
    into parts from public.city_parts where user_id = uid;
  -- подсказка «следующий блок курса» (если курсы ещё не заведены — просто пусто)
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

-- ---------- сброс города: чистит и мастерские, и склад ----------
create or replace function public.city_reset()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); plots int := 0;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  if not public.is_admin() then raise exception 'Пересоздать город может только администратор'; end if;
  if to_regclass('public.city_steps') is not null then
    execute 'delete from public.city_steps where user_id = $1' using uid;
  end if;
  if to_regclass('public.city_goals') is not null then
    execute 'delete from public.city_goals where user_id = $1' using uid;
  end if;
  if to_regclass('public.city_jobs') is not null then
    execute 'delete from public.city_jobs where user_id = $1' using uid;
  end if;
  if to_regclass('public.city_parts') is not null then
    execute 'delete from public.city_parts where user_id = $1' using uid;
  end if;
  if to_regclass('public.city_plots') is not null then
    execute 'delete from public.city_plots where user_id = $1' using uid;
    get diagnostics plots = row_count;
  end if;
  delete from public.city where user_id = uid;
  return jsonb_build_object('ok', true, 'plots', plots);
end;
$$;
revoke execute on function public.city_reset() from public, anon;
