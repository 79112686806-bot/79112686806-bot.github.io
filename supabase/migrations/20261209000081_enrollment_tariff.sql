-- Тариф ученика: full — весь курс с тремя встречами, light — весь курс с одной встречей.
-- Нужен, чтобы кабинет показывал только оплаченное количество встреч и не предлагал «докупить» больше.
alter table public.enrollments
  add column if not exists tariff text not null default 'full'
  check (tariff in ('full', 'light'));

comment on column public.enrollments.tariff is 'Тариф курса: full — 3 встречи, light — 1 встреча. Выбирается один раз при покупке.';

-- Уже существующие записи считаем полным тарифом.
update public.enrollments set tariff = 'full' where tariff is null;
