-- 67 (локально, не применять на проде до теста): участки земли 4×4 вместо рядов,
-- горные массивы с общим id и застройка склонов по дороге.

-- ---------- участки ----------
create table if not exists public.city_plots (
  user_id uuid not null references public.profiles (id) on delete cascade,
  px      int not null,          -- номер участка по X (0 — центральный)
  py      int not null,
  bought_at timestamptz not null default now(),
  primary key (user_id, px, py)
);
alter table public.city_plots enable row level security;
drop policy if exists city_plots_read on public.city_plots;
create policy city_plots_read on public.city_plots for select to authenticated using (user_id = (select auth.uid()) or public.is_admin());

-- клетка → участок
create or replace function public.city_plot_of(p int)
returns int language sql immutable set search_path = '' as $$
  select floor((p + 2)::numeric / 4)::int
$$;

-- участок куплен?
create or replace function public.city_plot_owned(p_user uuid, p_px int, p_py int)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.city_plots where user_id = p_user and px = p_px and py = p_py)
$$;

-- цена участка: чем дальше от центра, тем дороже; первый — бесплатно при создании
create or replace function public.city_plot_price(p_px int, p_py int)
returns int language sql immutable set search_path = '' as $$
  select (80 + 60 * (abs(p_px) + abs(p_py)))::int
$$;

-- купить участок: только соседний с уже открытыми
create or replace function public.city_plot_buy(p_px int, p_py int)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid()); price int; left_gears int; near boolean;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  insert into public.city (user_id) values (uid) on conflict (user_id) do nothing;
  insert into public.city_plots (user_id, px, py) values (uid, 0, 0) on conflict do nothing;
  if public.city_plot_owned(uid, p_px, p_py) then raise exception 'Этот участок уже твой'; end if;
  select exists (select 1 from public.city_plots
                  where user_id = uid and abs(px - p_px) + abs(py - p_py) = 1) into near;
  if not near then raise exception 'Участок должен примыкать к твоей земле'; end if;
  if abs(p_px) + abs(p_py) > 4 then raise exception 'Дальше город пока не растёт'; end if;
  price := public.city_plot_price(p_px, p_py);
  update public.hero set gears = gears - price, updated_at = now()
   where user_id = uid and gears >= price returning gears into left_gears;
  if not found then raise exception 'Не хватает шестерёнок — нужно % ⚙', price; end if;
  insert into public.city_plots (user_id, px, py) values (uid, p_px, p_py);
  return jsonb_build_object('price', price, 'gears', left_gears);
end;
$$;
revoke execute on function public.city_plot_buy(int, int) from public, anon;

-- границы: клетка внутри купленного участка (заменяет радиус в проверках)
create or replace function public.city_cell_owned(p_user uuid, p_x int, p_y int)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.city_plot_owned(p_user, public.city_plot_of(p_x), public.city_plot_of(p_y))
$$;
revoke execute on function public.city_cell_owned(uuid, int, int) from public, anon, authenticated;
