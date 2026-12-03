-- Уведомления админу о заказах товаров: пуш + сообщение ВК.
-- 1) notify_admin() получает ветку product_orders (только переход в статус paid);
-- 2) триггер на product_orders;
-- 3) админ может удалять заказы товаров (RLS-политика на delete).
-- После применения — redeploy функции notify (clever-action): она умеет собирать текст для product_orders.

create or replace function public.notify_admin()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  url text;
  secret text;
  k jsonb;
begin
  -- свои действия администратору не присылаем, но заявки с сайта — всегда
  if public.is_admin() and tg_table_name <> 'leads' then return new; end if;
  if tg_table_name = 'lesson_progress' then
    if new.status <> 'submitted' or (tg_op = 'UPDATE' and old.status = 'submitted') then return new; end if;
    k := jsonb_build_object('user_id', new.user_id, 'lesson_id', new.lesson_id);
  elsif tg_table_name = 'orders' then
    if new.status <> 'paid' or (tg_op = 'UPDATE' and old.status = 'paid') then return new; end if;
    k := jsonb_build_object('id', new.id);
  elsif tg_table_name = 'product_orders' then
    -- уведомляем об оплате заказа товара (и только о ней)
    if new.status <> 'paid' or (tg_op = 'UPDATE' and old.status = 'paid') then return new; end if;
    k := jsonb_build_object('id', new.id);
  elsif tg_table_name = 'reviews' then
    if new.status <> 'pending' then return new; end if;
    k := jsonb_build_object('id', new.id);
  else
    k := jsonb_build_object('id', to_jsonb(new) -> 'id');
  end if;
  select value into url from public.app_config where key = 'notify_url';
  if url is null then return new; end if;
  select value into secret from public.app_config where key = 'notify_secret';
  perform net.http_post(
    url := url,
    body := jsonb_build_object('table', tg_table_name, 'key', k),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', coalesce(secret, ''))
  );
  return new;
exception when others then
  return new;   -- уведомление никогда не мешает основному действию
end;
$$;

-- Триггер: оплаченный заказ товара → пуш и ВК
drop trigger if exists notify_admin on public.product_orders;
create trigger notify_admin after insert or update of status on public.product_orders
for each row execute function public.notify_admin();

-- Админ может удалять заказы товаров (раньше была только политика на select)
drop policy if exists "Заказы товаров — админ" on public.product_orders;
create policy "Заказы товаров — админ"
  on public.product_orders for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());
