-- 67 (локально, на проде ЕЩЁ НЕ ПРИМЕНЕНА): участки земли 4×4 вместо рядов,
-- река/озеро/холмы/горный массив на каждом участке и застройка склонов у дороги.
-- Проверено на локальном Postgres 16 (новый игрок, старый город, повторное применение).
-- Всё идемпотентно: можно применять на живой базе. Откат — supabase/rollback/20261205000067_city_plots_rollback.sql.

-- ---------- участки ----------
-- seed нужен для природы участков (появляется в миграции 66; здесь — на случай порядка применения)
alter table public.city add column if not exists seed int;

create table if not exists public.city_plots (
  user_id   uuid not null references public.profiles (id) on delete cascade,
  px        int not null,          -- номер участка по X (0 — центральный)
  py        int not null,
  landed    boolean not null default false,  -- природу участка уже насыпали
  bought_at timestamptz not null default now(),
  primary key (user_id, px, py)
);
alter table public.city_plots add column if not exists landed boolean not null default false;
alter table public.city_plots enable row level security;
drop policy if exists city_plots_read on public.city_plots;
create policy city_plots_read on public.city_plots for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- клетка → участок 4×4; участок 0 покрывает клетки -2…1
create or replace function public.city_plot_of(p int)
returns int language sql immutable set search_path = '' as $$
  select floor((p + 2)::numeric / 4)::int
$$;

-- участок куплен?
create or replace function public.city_plot_owned(p_user uuid, p_px int, p_py int)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.city_plots where user_id = p_user and px = p_px and py = p_py)
$$;
revoke execute on function public.city_plot_owned(uuid, int, int) from public, anon, authenticated;

-- цена участка: чем дальше от центра, тем дороже
create or replace function public.city_plot_price(p_px int, p_py int)
returns int language sql immutable set search_path = '' as $$
  select (80 + 60 * (abs(p_px) + abs(p_py)))::int
$$;

-- границы: клетка внутри купленного участка (заменяет радиус в проверках)
create or replace function public.city_cell_owned(p_user uuid, p_x int, p_y int)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.city_plot_owned(p_user, public.city_plot_of(p_x), public.city_plot_of(p_y))
$$;
revoke execute on function public.city_cell_owned(uuid, int, int) from public, anon, authenticated;

-- города, которые были до этого обновления: вся их земля становится участками, природу не трогаем
-- (distinct: в одном участке много клеток — иначе ON CONFLICT получит одну строку дважды)
insert into public.city_plots (user_id, px, py, landed)
select distinct c.user_id, public.city_plot_of((t->>'x')::int), public.city_plot_of((t->>'y')::int), true
  from public.city c cross join lateral jsonb_array_elements(c.tiles) t
on conflict (user_id, px, py) do update set landed = true;
insert into public.city_plots (user_id, px, py, landed)
select user_id, 0, 0, jsonb_array_length(tiles) > 0 from public.city
on conflict (user_id, px, py) do nothing;

-- ---------- природа одного участка ----------
-- Река одна на весь город (формула от мировых координат), поэтому соседние участки стыкуются.
-- Озеро, горный массив (с общим id m) и холмы — по seed и номеру участка.
-- Всё, что вырастает, помечается r:true — это природа, её не продать и не переставить.
create or replace function public.city_land_plot(p_user uuid, p_px int, p_py int)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.city; s int; x0 int; y0 int; add jsonb := '[]'::jsonb;
  i int; j int; x int; y int; h bigint; code text; mh bigint;
  lx int; ly int; mx int; my int; massif boolean; keep_open boolean;
begin
  select * into c from public.city where user_id = p_user for update;
  if not found then return 0; end if;
  if exists (select 1 from public.city_plots where user_id = p_user and px = p_px and py = p_py and landed) then return 0; end if;
  insert into public.city_plots (user_id, px, py, landed) values (p_user, p_px, p_py, true)
    on conflict (user_id, px, py) do update set landed = true;

  s := coalesce(c.seed, 1);
  x0 := p_px * 4 - 2; y0 := p_py * 4 - 2;
  h := abs(hashtext(s::text || ':' || p_px || ':' || p_py)::bigint);
  mh := abs(hashtext(s::text || ':m:' || p_px || ':' || p_py)::bigint);
  -- озеро — две клетки в ряд в углу участка, горы — площадка 2×2
  lx := x0 + (h % 3)::int; ly := y0 + ((h / 3) % 4)::int;
  massif := (h / 11) % 3 = 0;
  mx := x0 + (h / 37)::int % 3; my := y0 + ((h / 111) % 3)::int;

  for i in 0..3 loop
    for j in 0..3 loop
      x := x0 + i; y := y0 + j;
      keep_open := (p_px = 0 and p_py = 0 and abs(x) + abs(y) <= 2);
      continue when x = 0 and y = 0;
      continue when keep_open;
      code := null;
      -- река: диагональная полоса через весь город (в стартовом участке её нет)
      if (x - y + s * 3 + 700) % 7 = 0 and not (p_px = 0 and p_py = 0) then code := 'water'; end if;
      -- озеро
      if code is null and h % 4 = 0 and y = ly and (x = lx or x = lx + 1) then code := 'water'; end if;
      -- горный массив
      if code is null and massif and x between mx and mx + 1 and y between my and my + 1 then code := 'mount'; end if;
      -- холмы
      if code is null and abs(hashtext(s::text || ':' || x || ':' || y)::bigint) % 9 = 0 then code := 'hill'; end if;
      continue when code is null;
      continue when exists (select 1 from jsonb_array_elements(c.tiles) t
                             where (t->>'x')::int = x and (t->>'y')::int = y);
      add := add || jsonb_build_array(jsonb_build_object('x', x, 'y', y, 'c', code, 'r', true)
                                     || case when code = 'mount' then jsonb_build_object('m', (mh % 100000)::int) else '{}'::jsonb end);
    end loop;
  end loop;

  if jsonb_array_length(add) > 0 then
    update public.city set tiles = tiles || add, updated_at = now() where user_id = p_user;
  end if;
  return jsonb_array_length(add);
end;
$$;
revoke execute on function public.city_land_plot(uuid, int, int) from public, anon, authenticated;

-- купить участок: только соседний с уже открытыми, не дальше 4 участков от центра
create or replace function public.city_plot_buy(p_px int, p_py int)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); price int; left_gears int; near boolean; added int;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  insert into public.city (user_id) values (uid) on conflict (user_id) do nothing;
  insert into public.city_plots (user_id, px, py, landed) values (uid, 0, 0, false)
    on conflict (user_id, px, py) do nothing;
  perform public.city_land_plot(uid, 0, 0);
  if public.city_plot_owned(uid, p_px, p_py) then raise exception 'Этот участок уже твой'; end if;
  if abs(p_px) + abs(p_py) > 4 then raise exception 'Дальше город пока не растёт'; end if;
  select exists (select 1 from public.city_plots
                  where user_id = uid and abs(px - p_px) + abs(py - p_py) = 1) into near;
  if not near then raise exception 'Участок должен примыкать к твоей земле'; end if;
  price := public.city_plot_price(p_px, p_py);
  update public.hero set gears = gears - price, updated_at = now()
   where user_id = uid and gears >= price returning gears into left_gears;
  if not found then raise exception 'Не хватает шестерёнок — нужно % ⚙', price; end if;
  insert into public.city_plots (user_id, px, py, landed) values (uid, p_px, p_py, false);
  added := public.city_land_plot(uid, p_px, p_py);
  return jsonb_build_object('price', price, 'gears', left_gears, 'px', p_px, 'py', p_py, 'added', added);
end;
$$;
revoke execute on function public.city_plot_buy(int, int) from public, anon;

-- ---------- дорожная сеть ----------
-- Дорога «живая», если она связана с сердцем города (0,0) — как в градостроителях:
-- постройка работает, только если рядом живая дорога.
create or replace function public.city_road_live(p_tiles jsonb, p_x int, p_y int)
returns boolean language sql immutable set search_path = '' as $$
  with recursive road as (
    select (t->>'x')::int as x, (t->>'y')::int as y
      from jsonb_array_elements(p_tiles) t
     where t->>'c' in ('road', 'bridge')
  ), live(x, y) as (
    select r.x, r.y from road r where abs(r.x) + abs(r.y) = 1
    union
    select r.x, r.y from road r join live l on abs(r.x - l.x) + abs(r.y - l.y) = 1
  )
  select exists (select 1 from live where abs(live.x - p_x) + abs(live.y - p_y) = 1)
$$;

-- рядом вообще есть дорога (пусть даже не связанная с сердцем)
create or replace function public.city_road_any(p_tiles jsonb, p_x int, p_y int)
returns boolean language sql immutable set search_path = '' as $$
  select exists (
    select 1 from jsonb_array_elements(p_tiles) t
     where t->>'c' in ('road', 'bridge')
       and abs((t->>'x')::int - p_x) + abs((t->>'y')::int - p_y) = 1)
$$;

-- в городе уже есть дорога, примыкающая к сердцу
create or replace function public.city_road_rooted(p_tiles jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select exists (
    select 1 from jsonb_array_elements(p_tiles) t
     where t->>'c' in ('road', 'bridge')
       and abs((t->>'x')::int) + abs((t->>'y')::int) = 1)
$$;

-- можно ли строить здесь с точки зрения дорог: у живой дороги; а пока ни одна дорога
-- не связана с сердцем (старые города) — годится любая дорога рядом
create or replace function public.city_road_ok(p_tiles jsonb, p_x int, p_y int)
returns boolean language sql immutable set search_path = '' as $$
  select public.city_road_live(p_tiles, p_x, p_y)
      or (public.city_road_any(p_tiles, p_x, p_y) and not public.city_road_rooted(p_tiles))
$$;

-- ---------- постройка ----------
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

create or replace function public.city_move(p_x int, p_y int, p_to_x int, p_to_y int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); c public.city; i int; code text;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  select * into c from public.city where user_id = uid for update;
  if not found then raise exception 'Город ещё не построен'; end if;
  select k - 1, v->>'c' into i, code from jsonb_array_elements(c.tiles) with ordinality t(v, k) where (v->>'x')::int = p_x and (v->>'y')::int = p_y limit 1;
  if i is null then raise exception 'Здесь ничего нет'; end if;
  if code in ('bridge', 'water') then raise exception 'Реку и мост не переставить — их можно убрать и построить заново'; end if;
  if not public.city_cell_owned(uid, p_to_x, p_to_y) or (p_to_x = 0 and p_to_y = 0) or public.city_at(c.tiles, p_to_x, p_to_y) is not null then
    raise exception 'Туда переставить нельзя — выбери свободную клетку на своей земле';
  end if;
  if (select need from public.city_items where city_items.code = city_move.code) = 'water_adj'
     and not exists (select 1 from (values (1, 0), (-1, 0), (0, 1), (0, -1)) d(dx, dy)
       where public.city_at(c.tiles, p_to_x + d.dx, p_to_y + d.dy) in ('water', 'bridge')) then
    raise exception 'Водяная мельница должна стоять у реки';
  end if;
  update public.city set tiles = jsonb_set(jsonb_set(tiles, array[i::text, 'x'], to_jsonb(p_to_x)), array[i::text, 'y'], to_jsonb(p_to_y)), updated_at = now()
  where user_id = uid;
end;
$$;
revoke execute on function public.city_move(int, int, int, int) from public, anon;

-- природа города: заселяем стартовый участок (реку, озеро, холмы и горы насыпает city_land_plot)
create or replace function public.city_make_land()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); n int; m int;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  insert into public.city (user_id) values (uid) on conflict (user_id) do nothing;
  insert into public.city_plots (user_id, px, py, landed) values (uid, 0, 0, false)
    on conflict (user_id, px, py) do nothing;
  select jsonb_array_length(tiles) into n from public.city where user_id = uid;
  perform public.city_land_plot(uid, 0, 0);
  select jsonb_array_length(tiles) into m from public.city where user_id = uid;
  return jsonb_build_object('done', true, 'added', coalesce(m - n, 0));
end;
$$;
revoke execute on function public.city_make_land() from public, anon;

-- земля теперь покупается участками, а не рядами
create or replace function public.city_expand()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  raise exception 'Землю покупают участками — нажми «＋ Участок» в городе';
end;
$$;
revoke execute on function public.city_expand() from public, anon;

-- ---------- состояние ----------
create or replace function public.city_state()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); e int; c public.city; nx record; r int; plots jsonb; opts jsonb;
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
  select m.title, count(l.id) as total,
         count(l.id) filter (where exists (select 1 from public.lesson_progress p where p.user_id = uid and p.lesson_id = l.id and p.status = 'approved')) as done
    into nx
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
    'gears', coalesce((select gears from public.hero where user_id = uid), 0),
    'tiles', c.tiles,
    'ready', coalesce(public.city_ready(uid), 0),
    'next_hint', case when nx.title is not null then 'блок «' || nx.title || '»' end,
    'next_done', nx.done, 'next_total', nx.total,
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
