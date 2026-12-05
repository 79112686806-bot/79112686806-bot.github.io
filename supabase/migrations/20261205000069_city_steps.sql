-- 69 (локально, на проде ЕЩЁ НЕ ПРИМЕНЕНА): «Первый вечер» — таблица шагов и награда за шаг.
-- Нужна, если миграция 66 (city_steps/city_step) не применялась: без неё кнопки +10/+15/+10/+25
-- в городе не работали, а сброс города падал на «relation public.city_steps does not exist».
-- Плюс city_reset, который не падает, если city_steps или city_plots ещё нет. Всё идемпотентно.

-- ---------- шаги «Первого вечера» ----------
create table if not exists public.city_steps (
  user_id uuid not null references public.profiles (id) on delete cascade,
  step    int not null check (step between 1 and 9),
  done_at timestamptz not null default now(),
  primary key (user_id, step)
);
alter table public.city_steps enable row level security;
drop policy if exists city_steps_read on public.city_steps;
create policy city_steps_read on public.city_steps for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());

-- отметить шаг и выдать шестерёнки (один раз); начисляет только сервер
create or replace function public.city_step(p_step int)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); c public.city; n int; reward int; ok boolean; fresh boolean := false; left_gears int;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  insert into public.city (user_id) values (uid) on conflict (user_id) do nothing;
  select * into c from public.city where user_id = uid for update;
  select count(*) into n from jsonb_array_elements(coalesce(c.tiles, '[]'::jsonb)) t where not coalesce((t->>'r')::boolean, false);
  reward := case p_step when 1 then 10 when 2 then 15 when 3 then 10 when 4 then 25 else 0 end;
  ok := case p_step
    when 1 then n >= 1
    when 2 then n >= 3
    when 3 then c.collected_on is not null
    when 4 then n >= 6
    else false end;
  if not ok then raise exception 'Шаг ещё не выполнен'; end if;
  insert into public.city_steps (user_id, step) values (uid, p_step) on conflict do nothing;
  fresh := found;
  if fresh and reward > 0 then
    update public.hero set gears = gears + reward, updated_at = now() where user_id = uid returning gears into left_gears;
  end if;
  select gears into left_gears from public.hero where user_id = uid;
  return jsonb_build_object('step', p_step, 'fresh', fresh, 'reward', case when fresh then reward else 0 end, 'gears', coalesce(left_gears, 0));
end;
$$;
revoke execute on function public.city_step(int) from public, anon;

-- ---------- сброс города (только админ), не падает без city_steps/city_plots ----------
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
  if to_regclass('public.city_plots') is not null then
    execute 'delete from public.city_plots where user_id = $1' using uid;
    get diagnostics plots = row_count;
  end if;
  -- сам город: клетки, подарки, seed, докупленная земля, дата сбора дохода
  delete from public.city where user_id = uid;
  return jsonb_build_object('ok', true, 'plots', plots);
end;
$$;
revoke execute on function public.city_reset() from public, anon;
