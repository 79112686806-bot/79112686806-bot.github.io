-- Витрина товаров клуба: наборы, детали, сувениры. Публично видны только опубликованные.
create table if not exists public.products (
  id          bigint generated always as identity primary key,
  title       text not null check (length(title) <= 120),
  category    text check (length(category) <= 60),
  description text check (length(description) <= 2000),
  price       integer check (price is null or price >= 0),
  old_price   integer check (old_price is null or old_price >= 0),
  image_url   text check (image_url is null or image_url ~ '^https://'),
  is_published boolean not null default false,
  sort        integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists products_pub_idx on public.products (is_published, sort);

alter table public.products enable row level security;

drop policy if exists "Опубликованные товары видны всем" on public.products;
create policy "Опубликованные товары видны всем"
  on public.products for select to anon, authenticated
  using (is_published or public.is_admin());

drop policy if exists "Админ управляет товарами" on public.products;
create policy "Админ управляет товарами"
  on public.products for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create or replace function public.products_touch()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products
  for each row execute function public.products_touch();
