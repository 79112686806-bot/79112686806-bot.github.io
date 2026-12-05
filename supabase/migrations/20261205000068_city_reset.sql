-- 68 (локально, на проде ЕЩЁ НЕ ПРИМЕНЕНА): пересоздать свой город — сбросить постройки, природу,
-- участки и шаги «Первого вечера». Доступно только администратору (проверка is_admin).
-- Шестерёнки, гараж, награды и прогресс курса не трогаются. Работает и без миграции 67 (участков ещё нет).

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
  -- шаги первого вечера выдаются заново (таблица появляется в миграции 66)
  if to_regclass('public.city_steps') is not null then
    execute 'delete from public.city_steps where user_id = $1' using uid;
  end if;
  -- участки (таблица появляется только с миграцией 67)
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
