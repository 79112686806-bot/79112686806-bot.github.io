-- Товары: страницы, остатки, привязка к курсу, фото в хранилище, списание остатка при оплате.
begin;

alter table public.products add column if not exists slug text;
alter table public.products add column if not exists stock integer not null default 0 check (stock >= 0);
alter table public.products add column if not exists course_id bigint references public.courses (id) on delete set null;
create unique index if not exists products_slug_key on public.products (slug) where slug is not null;

alter table public.orders add column if not exists address text;

-- остаток списывается один раз, когда заказ стал оплаченным
create or replace function public.orders_stock_after_paid()
returns trigger language plpgsql security definer set search_path = '' as $$
declare it jsonb;
begin
  if new.status = 'paid' and (old.status is distinct from 'paid') then
    for it in select * from jsonb_array_elements(coalesce(new.items -> 'addons', '[]'::jsonb)) loop
      update public.products
        set stock = greatest(stock - coalesce((it ->> 'qty')::int, 0), 0)
        where id = (it ->> 'id')::bigint;
    end loop;
  end if;
  return new;
end;
$$;

drop trigger if exists orders_stock_after_paid on public.orders;
create trigger orders_stock_after_paid after update of status on public.orders
  for each row execute function public.orders_stock_after_paid();

-- фото товаров: публичное чтение, загрузка только админу
insert into storage.buckets (id, name, public)
values ('products', 'products', true)
on conflict (id) do update set public = true;

drop policy if exists "Фото товаров видны всем" on storage.objects;
create policy "Фото товаров видны всем"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'products');

drop policy if exists "Фото товаров загружает админ" on storage.objects;
create policy "Фото товаров загружает админ"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'products' and public.is_admin());

drop policy if exists "Фото товаров меняет админ" on storage.objects;
create policy "Фото товаров меняет админ"
  on storage.objects for update to authenticated
  using (bucket_id = 'products' and public.is_admin())
  with check (bucket_id = 'products' and public.is_admin());

drop policy if exists "Фото товаров удаляет админ" on storage.objects;
create policy "Фото товаров удаляет админ"
  on storage.objects for delete to authenticated
  using (bucket_id = 'products' and public.is_admin());

commit;
