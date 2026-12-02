-- Цены «Пути инженера» (декабрь 2026): пробное занятие — 3 000 ₽ (было 1 500 ₽, базовая 6 000 ₽),
-- весь курс + набор для исследований — 9 500 ₽. Те же числа на страницах программ (content/programs.json).
-- Миграция 20261012000018 могла примениться раньше — тогда её новые строки про цену пробного уже не выполнятся,
-- поэтому цены выставлены здесь ещё раз. Скрипт можно запускать повторно.
alter table public.courses alter column price set default 9500;
alter table public.courses alter column price_trial set default 3000;
alter table public.courses alter column price_trial_base set default 6000;

update public.courses set price = 9500, price_trial = 3000, price_trial_base = 6000;
