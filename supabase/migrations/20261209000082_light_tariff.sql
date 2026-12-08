-- Тариф «весь курс, одна встреча» за 3 500 ₽.
-- 1) Разрешаем kind = 'light' в заказах и счетах.
-- 2) quote_order считает light за 3 500 ₽ и запрещает потом докупать full (и наоборот).
-- 3) mark_order_paid открывает весь курс и для light — встречи ограничивает кабинет.

alter table public.orders drop constraint if exists orders_kind_check;
alter table public.orders add constraint orders_kind_check
  check (kind in ('trial', 'custom', 'full', 'light'));

alter table public.invoices drop constraint if exists invoices_kind_check;
alter table public.invoices add constraint invoices_kind_check
  check (kind in ('trial', 'custom', 'full', 'light'));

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
#variable_conflict use_column
declare
  c         public.courses;
  v_scope   text;
  v_paid    integer;
  v_owned   bigint[];
  v_first   bigint;
  v_mod     bigint;
  v_mod_ls  bigint[];
  v_all     bigint[] := '{}';
  v_extra   bigint[];
  v_amount  integer := 0;
  v_light   boolean;
begin
  select * into c from public.courses where id = p_course_id;
  if not found or c.status <> 'available' then
    return query select 0, null::bigint[], 'course_unavailable'; return;
  end if;

  select e.scope into v_scope from public.enrollments e where e.user_id = p_user_id and e.course_id = p_course_id;
  if v_scope = 'full' then
    return query select 0, null::bigint[], 'already_full'; return;
  end if;

  select coalesce(sum(o.amount), 0)::integer into v_paid
  from public.orders o where o.user_id = p_user_id and o.course_id = p_course_id and o.status = 'paid';

  select exists(
    select 1 from public.orders o
    where o.user_id = p_user_id and o.course_id = p_course_id
      and o.kind = 'light' and o.status = 'paid'
  ) into v_light;

  -- тариф выбирается один раз: после light нельзя докупить full и наоборот
  if v_light and p_kind in ('full', 'light') then
    return query select 0, null::bigint[], 'tariff_locked'; return;
  end if;

  select coalesce(array_agg(a.lesson_id), '{}') into v_owned
  from public.lesson_access a
  join public.lessons l on l.id = a.lesson_id
  join public.modules m on m.id = l.module_id
  where a.user_id = p_user_id and m.course_id = p_course_id;

  if p_kind = 'light' then
    if v_paid > 0 then
      return query select 0, null::bigint[], 'tariff_locked'; return;
    end if;
    return query select 3500, null::bigint[], null::text; return;

  elsif p_kind = 'full' then
    -- весь курс за вычетом уже оплаченного за этот курс
    return query select greatest(c.price - v_paid, 0), null::bigint[], null::text; return;

  elsif p_kind = 'trial' then
    if v_scope is not null or v_paid > 0 then
      return query select 0, null::bigint[], 'trial_used'; return;
    end if;
    select l.id into v_first
    from public.lessons l join public.modules m on m.id = l.module_id
    where m.course_id = p_course_id
    order by m.sort, l.sort limit 1;
    if v_first is null then
      return query select 0, null::bigint[], 'no_lessons'; return;
    end if;
    return query select c.price_trial, array[v_first], null::text; return;

  elsif p_kind = 'custom' then
    for v_mod in select distinct x from unnest(coalesce(p_module_ids, '{}')) as x loop
      select coalesce(array_agg(l.id), '{}') into v_mod_ls
      from public.lessons l join public.modules m on m.id = l.module_id
      where m.id = v_mod and m.course_id = p_course_id;
      if cardinality(v_mod_ls) = 0 then
        return query select 0, null::bigint[], 'bad_module'; return;
      end if;
      if v_mod_ls && v_owned then
        return query select 0, null::bigint[], 'module_partially_owned'; return;
      end if;
      v_all := v_all || v_mod_ls;
      v_amount := v_amount + c.price_block;
    end loop;
    select coalesce(array_agg(distinct l.id), '{}') into v_extra
    from public.lessons l join public.modules m on m.id = l.module_id
    where l.id = any (coalesce(p_lesson_ids, '{}')) and m.course_id = p_course_id
      and not (l.id = any (v_all)) and not (l.id = any (v_owned));
    v_all := v_all || v_extra;
    v_amount := v_amount + cardinality(v_extra) * c.price_lesson;
    if cardinality(v_all) = 0 then
      return query select 0, null::bigint[], 'nothing_selected'; return;
    end if;
    return query select v_amount, v_all, null::text; return;
  end if;

  return query select 0, null::bigint[], 'bad_kind';
end;
$$;

create or replace function public.mark_order_paid(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.orders;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Заказ не найден';
  end if;
  if o.status = 'paid' then
    return;
  end if;

  update public.orders set status = 'paid', paid_at = now() where id = o.id;

  if o.kind in ('full', 'light') then
    insert into public.enrollments (user_id, course_id, source, scope)
    values (o.user_id, o.course_id, 'payment', 'full')
    on conflict (user_id, course_id) do update set status = 'active', scope = 'full';
  else
    insert into public.enrollments (user_id, course_id, source, scope)
    values (o.user_id, o.course_id, 'payment', 'partial')
    on conflict (user_id, course_id) do update set status = 'active';
    insert into public.lesson_access (user_id, lesson_id, order_id)
    select o.user_id, x::bigint, o.id
    from jsonb_array_elements_text(coalesce(o.items -> 'lesson_ids', '[]'::jsonb)) as x
    on conflict (user_id, lesson_id) do nothing;
  end if;
end;
$$;
