-- Вес и габариты посылки для расчёта доставки СДЭК.
-- Задаются вручную у каждого товара (админка → Товары → Вес/Длина/Ширина/Высота).
alter table public.products
  add column if not exists weight int not null default 1500,
  add column if not exists length int not null default 30,
  add column if not exists width  int not null default 20,
  add column if not exists height int not null default 15;

comment on column public.products.weight is 'Вес посылки с товаром, граммы';
comment on column public.products.length is 'Длина посылки, см';
comment on column public.products.width  is 'Ширина посылки, см';
comment on column public.products.height is 'Высота посылки, см';
