-- Вводное занятие «Кто такие инженеры» — 1 500 ₽ (было 3 000 ₽).
-- Зачёркнутая цена 3 000 ₽ остаётся как «обычная» цена.
update public.courses
set price = 1500, price_trial_base = 3000
where slug = 'intro';
