-- 70 (локально, на проде ЕЩЁ НЕ ПРИМЕНЕНА): живая природа участков и цели города после «Первого вечера».
-- 1) Река — одна непрерывная лента шириной 2 клетки через весь город (формула от мировых координат,
--    поэтому участки стыкуются); пруды 5 клеток в узлах сетки 8×8; горы — редкие площадки 2×2 с общим id;
--    холмы — реже, чем раньше. Стартовый участок остаётся сухим.
-- 2) Цели города: шесть шагов с наградой, каждый — один раз (city_goals/city_goal), видны в городе,
--    когда «Первый вечер» пройден.
-- 3) city_state отдаёт steps/steps_done/goals, city_reset чистит и цели.
-- Идемпотентно. Уже купленные участки не перерисовываются — новую природу увидят новые участки (или после «Город заново»).

-- ---------- природа участка ----------
create or replace function public.city_land_plot(p_user uuid, p_px int, p_py int)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.city; s int; x0 int; y0 int; add jsonb := '[]'::jsonb;
  i int; j int; x int; y int; code text; h bigint; ph int; rx int; rxp int;
  bk int; bm int; ax int; ay int; mh int; keep_open boolean;
begin
  select * into c from public.city where user_id = p_user for update;
  if not found then return 0; end if;
  if exists (select 1 from public.city_plots where user_id = p_user and px = p_px and py = p_py and landed) then return 0; end if;
  insert into public.city_plots (user_id, px, py, landed) values (p_user, p_px, p_py, true)
    on conflict (user_id, px, py) do update set landed = true;

  s := coalesce(c.seed, 1);
  x0 := p_px * 4 - 2; y0 := p_py * 4 - 2;
  ph := s % 7;                     -- фаза меандра реки: у каждого города своя
  mh := (abs(hashtext(s::text || ':m:' || p_px || ':' || p_py)::bigint) % 100000)::int;

  for i in 0..3 loop
    for j in 0..3 loop
      x := x0 + i; y := y0 + j;
      keep_open := (p_px = 0 and p_py = 0 and abs(x) + abs(y) <= 2);
      continue when x = 0 and y = 0;
      continue when keep_open;
      code := null;
      -- река: одна клетка в ряд, а на изгибах русла — «колено», чтобы клетки всегда соединялись сторонами;
      -- x плавно гуляет по 2…8, поэтому река видна уже у стартового участка (справа) и не заливает его
      rx := 5 + round(2.5 * sin((y + ph) / 3.0))::int;
      rxp := 5 + round(2.5 * sin((y - 1 + ph) / 3.0))::int;
      if x = rx or (x = rxp and rxp <> rx) then code := 'water';
      -- пруд: ромб из 5 клеток вокруг узла сетки 8×8
      elsif (abs(hashtext(s::text || ':p:' || floor(x / 8.0)::int || ':' || floor(y / 8.0)::int)::bigint) % 4) = 0 then
        ax := floor(x / 8.0)::int * 8 + 3; ay := floor(y / 8.0)::int * 8 + 3;
        if abs(x - ax) + abs(y - ay) <= 2 then code := 'water'; end if;
      end if;
      -- горы: редкая площадка 2×2 с общим id
      if code is null then
        bk := floor(x / 2.0)::int; bm := floor(y / 2.0)::int;
        if (abs(hashtext(s::text || ':g:' || bk || ':' || bm)::bigint) % 23) = 0 then code := 'mount'; end if;
      end if;
      -- холмы
      if code is null and (abs(hashtext(s::text || ':' || x || ':' || y)::bigint) % 13) = 0 then code := 'hill'; end if;
      continue when code is null;
      continue when exists (select 1 from jsonb_array_elements(c.tiles) t
                             where (t->>'x')::int = x and (t->>'y')::int = y);
      add := add || jsonb_build_array(jsonb_build_object('x', x, 'y', y, 'c', code, 'r', true)
                                     || case when code = 'mount'
                                             then jsonb_build_object('m', (abs(hashtext(s::text || ':mid:' || bk || ':' || bm)::bigint) % 100000)::int)
                                             else '{}'::jsonb end);
    end loop;
  end loop;

  if jsonb_array_length(add) > 0 then
    update public.city set tiles = tiles || add, updated_at = now() where user_id = p_user;
  end if;
  return jsonb_array_length(add);
end;
$$;
revoke execute on function public.city_land_plot(uuid, int, int) from public, anon, authenticated;

-- ---------- цели города ----------
create table if not exists public.city_goals (
  user_id uuid not null references public.profiles (id) on delete cascade,
  n       int not null check (n between 1 and 12),
  done_at timestamptz not null default now(),
  primary key (user_id, n)
);
alter table public.city_goals enable row level security;
drop policy if exists city_goals_read on public.city_goals;
create policy city_goals_read on public.city_goals for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- выполнена ли цель (условия считаются по городу; ничего не пишет)
create or replace function public.city_goal_ok(p_user uuid, p_n int)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c public.city; cells int := 0; kinds int := 0; roads int := 0; plots int := 0;
  pop int := 0; mills int := 0; e int := 0;
begin
  select * into c from public.city where user_id = p_user;
  if not found then return false; end if;
  select count(*),
         count(distinct t->>'c'),
         count(*) filter (where t->>'c' in ('watermill', 'windmill'))
    into cells, kinds, mills
    from jsonb_array_elements(coalesce(c.tiles, '[]'::jsonb)) t
   where not coalesce((t->>'r')::boolean, false);
  e := public.city_era(p_user);
  select coalesce(sum(case when i.code = 'house' then i.pop + 2 * e else i.pop end), 0) + 4 into pop
    from jsonb_array_elements(coalesce(c.tiles, '[]'::jsonb)) t
    join public.city_items i on i.code = t->>'c'
   where not coalesce((t->>'r')::boolean, false);
  if to_regclass('public.city_plots') is not null then
    execute 'select count(*) from public.city_plots where user_id = $1' into plots using p_user;
  end if;
  with recursive road as (
    select (t->>'x')::int as x, (t->>'y')::int as y
      from jsonb_array_elements(coalesce(c.tiles, '[]'::jsonb)) t
     where t->>'c' in ('road', 'bridge')
  ), live(x, y) as (
    select r.x, r.y from road r where abs(r.x) + abs(r.y) = 1
    union
    select r.x, r.y from road r join live l on abs(r.x - l.x) + abs(r.y - l.y) = 1
  )
  select count(*) into roads from live;
  return case p_n
    when 1 then cells >= 10
    when 2 then kinds >= 4
    when 3 then roads >= 6
    when 4 then plots >= 2
    when 5 then pop >= 20
    when 6 then mills >= 1
    else false end;
end;
$$;
revoke execute on function public.city_goal_ok(uuid, int) from public, anon, authenticated;

-- забрать награду за цель (один раз); условия проверяет сервер
create or replace function public.city_goal(p_n int)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); reward int; fresh boolean := false; left_gears int;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  reward := case p_n when 1 then 20 when 2 then 25 when 3 then 30 when 4 then 30 when 5 then 35 when 6 then 40 else 0 end;
  if reward = 0 then raise exception 'Такой цели нет'; end if;
  if not public.city_goal_ok(uid, p_n) then raise exception 'Цель ещё не выполнена'; end if;
  insert into public.city_goals (user_id, n) values (uid, p_n) on conflict do nothing;
  fresh := found;
  if fresh then
    update public.hero set gears = gears + reward, updated_at = now() where user_id = uid returning gears into left_gears;
  end if;
  select gears into left_gears from public.hero where user_id = uid;
  return jsonb_build_object('n', p_n, 'fresh', fresh, 'reward', case when fresh then reward else 0 end, 'gears', coalesce(left_gears, 0));
end;
$$;
revoke execute on function public.city_goal(int) from public, anon;

-- ---------- состояние ----------
create or replace function public.city_state()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); e int; c public.city; r int; plots jsonb; opts jsonb; steps jsonb; goals jsonb;
        nx_title text; nx_total int; nx_done int;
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

-- ---------- сброс города: чистит и цели ----------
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
  if to_regclass('public.city_plots') is not null then
    execute 'delete from public.city_plots where user_id = $1' using uid;
    get diagnostics plots = row_count;
  end if;
  delete from public.city where user_id = uid;
  return jsonb_build_object('ok', true, 'plots', plots);
end;
$$;
revoke execute on function public.city_reset() from public, anon;
