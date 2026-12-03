-- Заказы товаров с доставкой СДЭК (оплата через ЮKassa, как курсы).
-- Создаёт и меняет заказы только сервер (Edge Function shop-order и вебхук yookassa).
create table if not exists public.product_orders (
  id                  uuid primary key default gen_random_uuid(),
  product_id          bigint references public.products (id) on delete set null,
  title               text not null,
  price               integer not null,
  delivery_sum        integer not null default 0,
  amount              integer not null,
  name                text,
  contact             text not null,
  city                text,
  city_code           integer,
  pvz_code            text,
  address             text,
  status              text not null default 'pending' check (status in ('pending', 'paid', 'canceled', 'refunded')),
  provider            text not null default 'yookassa' check (provider in ('yookassa')),
  provider_payment_id text unique,
  created_at          timestamptz not null default now(),
  paid_at             timestamptz
);

create index if not exists product_orders_status_idx on public.product_orders (status, created_at desc);

alter table public.product_orders enable row level security;

-- видят только админы; покупатель без аккаунта заказ не читает
drop policy if exists "Заказы товаров — админ" on public.product_orders;
create policy "Заказы товаров — админ"
  on public.product_orders for select to authenticated
  using (public.is_admin());

-- Оплата подтверждена: отмечаем заказ. Повторный вызов безопасен.
create or replace function public.mark_product_order_paid(p_order_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.product_orders
     set status = 'paid', paid_at = coalesce(paid_at, now())
   where id = p_order_id and status in ('pending', 'paid');
end;
$$;

revoke all on function public.mark_product_order_paid(uuid) from public, anon, authenticated;
