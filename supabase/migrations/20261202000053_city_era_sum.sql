-- Эпоха города = сумма полностью пройденных блоков по всем курсам (не больше 5).
-- Раньше считался максимум по одному курсу. После переноса «Занятия 0» в отдельный курс «Кто такие инженеры»
-- максимум перестал двигать эпоху: пробный блок давал 1, и первый блок «Колеса» тоже 1.
-- Теперь пробное — это первая земля (стоянка), «Колесо» продолжает: 2, 3, 4, 5.
create or replace function public.city_era(p_user uuid)
returns int
language sql
stable
security definer
set search_path = ''
as $$
  select least(5, coalesce(sum(n), 0))::int from (
    select count(*) as n
      from public.modules m
     where exists (select 1 from public.lessons l where l.module_id = m.id)
       and not exists (select 1 from public.lessons l where l.module_id = m.id and not exists (
             select 1 from public.lesson_progress p where p.user_id = p_user and p.lesson_id = l.id and p.status = 'approved'))
     group by m.course_id) t
$$;
revoke execute on function public.city_era(uuid) from public, anon, authenticated;
