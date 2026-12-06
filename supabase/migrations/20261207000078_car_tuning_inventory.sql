-- 78 (локально, на проде ЕЩЁ НЕ ПРИМЕНЕНА): тюнинг как инвентарь — можно снять деталь и поставить любую,
-- а мастерские считают вид детали без зависимости от старой версии city_part_kind.
-- 1) car_install больше не запрещает ставить деталь слабее: игрок сам выбирает, что ставить.
-- 2) car_uninstall снимает деталь и возвращает её на склад города (city_parts).
-- 3) city_part_kind пересоздаётся (лесопилка/кузница), city_assign определяет вид детали сам —
--    если в базе осталась старая версия функции, лесопилка всё равно принимает работников.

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

create or replace function public.car_install(p_kind text, p_quality int, p_pos int, p_timing int)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); c public.cars; final int; score numeric; bonus int;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
  if p_kind not in ('wheels', 'axle', 'engine', 'body') then raise exception 'Такую деталь нельзя поставить'; end if;
  if p_quality is null or p_quality not between 1 and 5 then raise exception 'Неверное качество детали'; end if;
  if p_pos is null or p_pos not between 0 and 100 or p_timing is null or p_timing not between 0 and 100 then
    raise exception 'Неверный результат установки';
  end if;
  c := public.car_row(uid);
  perform 1 from public.cars where user_id = uid for update;
  score := (p_pos + p_timing) / 2.0;
  bonus := case when score >= 85 then 1 else 0 end;
  final := least(5, greatest(1, p_quality + bonus));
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
  q := coalesce((c.tuning->>p_kind)::int, 0);
  if q <= 0 then raise exception 'На машине нет такой детали'; end if;
  insert into public.city_parts (user_id, kind, quality, qty) values (uid, p_kind, q, 1)
    on conflict (user_id, kind, quality) do update set qty = public.city_parts.qty + 1;
  update public.cars set tuning = tuning - p_kind, updated_at = now() where user_id = uid;
  return public.car_state();
end;
$$;
revoke execute on function public.car_uninstall(text) from public, anon;
grant execute on function public.car_uninstall(text) to authenticated;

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
  kind := case code
    when 'wheelshop' then 'wheels'
    when 'smithy' then 'axle'
    when 'garage' then 'engine'
    when 'sawmill' then 'body'
  end;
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
