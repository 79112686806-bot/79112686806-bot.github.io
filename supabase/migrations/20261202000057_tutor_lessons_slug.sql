-- tutor_lessons: добавляем slug курса, чтобы панель понимала, где встречи ещё возможны
-- (темы с исследованием и пробный курс intro), а где их больше нет.
drop function if exists public.tutor_lessons(uuid);

create or replace function public.tutor_lessons(p_student uuid)
returns table (
  course_id bigint, course_slug text, course_title text, module_title text, module_sort int,
  lesson_id bigint, lesson_title text, lesson_sort int,
  status text, comment text, research text, answers jsonb,
  call_url text, call_at timestamptz, call_note text
)
language sql stable security definer set search_path = '' as $$
  select m.course_id, c.slug, c.title, m.title, m.sort,
         l.id, l.title, l.sort,
         coalesce(lp.status, 'open'), lp.teacher_comment, l.research_task,
         case when ra.user_id is null then null else jsonb_build_object(
           'hypothesis', ra.hypothesis, 'method', ra.method,
           'result', ra.result, 'conclusion', ra.conclusion, 'data', ra.data) end,
         lc.url, lc.starts_at, lc.note
  from public.enrollments e
  join public.courses c on c.id = e.course_id
  join public.modules m on m.course_id = c.id
  join public.lessons l on l.module_id = m.id
  left join public.lesson_progress lp on lp.lesson_id = l.id and lp.user_id = p_student
  left join public.research_answers ra on ra.lesson_id = l.id and ra.user_id = p_student
  left join public.lesson_calls lc on lc.lesson_id = l.id and lc.user_id = p_student
  where e.user_id = p_student and e.status in ('active', 'finished')
    and (public.is_admin() or exists (
      select 1 from public.tutor_students ts
      where ts.tutor_id = (select auth.uid()) and ts.student_id = p_student))
  order by c.sort, m.sort, l.sort;
$$;

revoke execute on function public.tutor_lessons(uuid) from public, anon;
grant execute on function public.tutor_lessons(uuid) to authenticated;
