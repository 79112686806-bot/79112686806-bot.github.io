-- Первое занятие — отдельный курс «Кто такие инженеры» (3 000 ₽).
-- Блок «Занятие 0. Вводное» целиком (модуль, урок, контент с серией ep1) уходит из курса «Колесо»:
-- переносится modules.course_id, уроки и lesson_content остаются на своих местах.
-- У «Колеса» пробного больше нет (price_trial = 0) — пробное покупается как курс «Кто такие инженеры».
-- sort = 11 у нового курса: массивы сайта индексируются по sort-1, поэтому старые адреса не сдвигаются.
begin;

-- 1. Курс
insert into public.courses (slug, title, subtitle, description, price, price_trial, price_trial_base, price_lesson, status, sort)
values ('intro', 'Кто такие инженеры', 'Первое занятие: как мыслит инженер',
        'Пробное занятие клуба: знакомимся с инженерным мышлением, смотрим серию о том, как думает инженер, и разбираем, чем инженер отличается от изобретателя.',
        3000, 0, 0, 0, 'available', 11)
on conflict (slug) do update set
  title = excluded.title, subtitle = excluded.subtitle, description = excluded.description,
  price = excluded.price, price_trial = 0, price_trial_base = 0, price_lesson = 0,
  status = 'available', sort = 11;

-- 2. Модуль «Занятие 0. Вводное» → в новый курс
do $$
declare
  v_intro bigint;
  v_mod   bigint;
begin
  select id into v_intro from public.courses where slug = 'intro';
  select m.id into v_mod
  from public.modules m
  join public.courses c on c.id = m.course_id
  where c.slug = 'wheel' and m.title like 'Занятие 0%'
  order by m.sort
  limit 1;
  if v_mod is not null then
    update public.modules set course_id = v_intro, sort = 1 where id = v_mod;
  end if;
end $$;

-- 3. Кому открыть новый курс: кто брал пробное (доступ к урокам блока) или покупал «Колесо» целиком
insert into public.enrollments (user_id, course_id, source, scope, status)
select distinct u.user_id, i.id, 'payment', 'full', 'active'
from (
  select la.user_id
  from public.lesson_access la
  join public.lessons l on l.id = la.lesson_id
  join public.modules m on m.id = l.module_id
  join public.courses c on c.id = m.course_id
  where c.slug = 'intro'
  union
  select o.user_id
  from public.orders o
  join public.courses w on w.id = o.course_id
  where w.slug = 'wheel' and o.status = 'paid' and o.kind = 'full'
) u
cross join public.courses i
where i.slug = 'intro'
on conflict (user_id, course_id) do update set status = 'active', scope = 'full';

-- 4. Пустые частичные записи на «Колесо» у тех, кто покупал только пробное
delete from public.enrollments e
using public.courses w
where e.course_id = w.id and w.slug = 'wheel' and e.scope = 'partial'
  and exists (select 1 from public.orders o where o.user_id = e.user_id and o.course_id = w.id and o.kind = 'trial' and o.status = 'paid')
  and not exists (select 1 from public.orders o2 where o2.user_id = e.user_id and o2.course_id = w.id and o2.kind <> 'trial' and o2.status = 'paid');

-- 5. Пробное у «Колеса» больше не продаётся
update public.courses set price_trial = 0, price_trial_base = 0 where slug = 'wheel';

-- 6. Порядок модулей «Колеса» без пропусков (был 2…6 после переноса)
with ordered as (
  select id, row_number() over (order by sort, id) as n
  from public.modules m
  join public.courses c on c.id = m.course_id
  where c.slug = 'wheel'
)
update public.modules m set sort = o.n from ordered o where o.id = m.id;

commit;
