-- Цена модуля — 4 500 ₽ (блок = модули × цена модуля). Пробное и весь курс + набор не меняются.
alter table public.courses alter column price_lesson set default 4500;
alter table public.courses alter column price_block  set default 4500;  -- не используется: блок = модули × price_lesson
update public.courses set price_lesson = 4500, price_block = 4500;

-- =====================================================================
-- Ноябрь 2026: весь курс + набор — 9 500 ₽, покупка модулей и тем по выбору отключена.
-- Пробное занятие (1 500 ₽) и правило «уже оплаченное вычитается» не меняются.
-- Блок написан так, чтобы его можно было безопасно запускать повторно.
-- =====================================================================

-- ---------- Цена всего курса ----------
alter table public.courses alter column price set default 9500;
update public.courses set price = 9500 where price = 29750;

-- ---------- Запрет покупки модулей и отдельных тем (kind = 'custom') ----------
-- Актуальную quote_order (из wheel_program_v2) не переписываем: переименовываем её
-- в quote_order_base, а под старым именем ставим обёртку, которая блокирует 'custom'.
do $$
begin
  if not exists (
    select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'quote_order_base'
  ) then
    alter function public.quote_order(uuid, bigint, text, bigint[], bigint[]) rename to quote_order_base;
  end if;
end $$;

create or replace function public.quote_order(
  p_user_id uuid, p_course_id bigint, p_kind text,
  p_module_ids bigint[] default '{}', p_lesson_ids bigint[] default '{}'
)
returns table (amount integer, lesson_ids bigint[], error text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_kind = 'custom' then
    return query select 0, null::bigint[], 'custom_disabled'::text;
    return;
  end if;
  return query
    select * from public.quote_order_base(p_user_id, p_course_id, p_kind, p_module_ids, p_lesson_ids);
end;
$$;

revoke execute on function public.quote_order_base(uuid, bigint, text, bigint[], bigint[]) from public, anon, authenticated;
grant  execute on function public.quote_order_base(uuid, bigint, text, bigint[], bigint[]) to service_role;
revoke execute on function public.quote_order(uuid, bigint, text, bigint[], bigint[]) from public, anon, authenticated;
grant  execute on function public.quote_order(uuid, bigint, text, bigint[], bigint[]) to service_role;
