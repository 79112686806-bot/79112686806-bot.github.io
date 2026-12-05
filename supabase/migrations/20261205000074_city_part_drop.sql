-- 74 (локально, на проде ЕЩЁ НЕ ПРИМЕНЕНА): удалить детали со склада.
-- Нужно, когда склад забит (12 каждого вида) и мастерская не может отдать новые.
-- city_part_drop(kind, quality, qty) — убрать qty деталей (если qty больше остатка — убирает все).

create or replace function public.city_part_drop(p_kind text, p_quality int, p_qty int default 1)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare uid uuid := (select auth.uid()); have int; left_qty int;
begin
  if uid is null then raise exception 'Нужно войти в кабинет'; end if;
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
