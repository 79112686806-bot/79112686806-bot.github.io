-- Брошенные заказы товаров не копятся: неоплаченные («pending») живут 15 минут.
-- За это время покупатель может вернуться на страницу оплаты (черновик в браузере),
-- а после — запись удаляется, чтобы не грузить базу.
create extension if not exists pg_cron;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'clean-product-orders') then
    perform cron.unschedule('clean-product-orders');
  end if;
  perform cron.schedule(
    'clean-product-orders',
    '*/10 * * * *',
    $cron$delete from public.product_orders where status = 'pending' and created_at < now() - interval '15 minutes'$cron$
  );
end $$;
