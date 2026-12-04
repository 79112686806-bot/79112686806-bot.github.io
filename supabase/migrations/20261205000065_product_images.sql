-- Несколько фотографий у товара.
-- image_url остаётся обложкой (первое фото), images — полный список ссылок по порядку.
alter table public.products
  add column if not exists images jsonb not null default '[]'::jsonb;

comment on column public.products.images is 'Фотографии товара: массив https-ссылок, первая — обложка';

-- уже загруженное одиночное фото переносим в список
update public.products
   set images = jsonb_build_array(image_url)
 where (images is null or images = '[]'::jsonb) and image_url is not null;
