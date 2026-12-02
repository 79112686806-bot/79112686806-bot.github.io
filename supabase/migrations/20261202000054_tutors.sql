-- Кабинет репетитора: роль tutor, привязка учеников по почте и узкий набор RPC.
-- Ничего не открываем напрямую: все чтения и правки идут через функции SECURITY DEFINER,
-- каждая проверяет, что ученик привязан к этому репетитору (или что это админ).
begin;

-- 1. Роль
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role in ('student', 'admin', 'tutor'));

create or replace function public.is_tutor()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'tutor');
$$;
revoke execute on function public.is_tutor() from public, anon;
grant execute on function public.is_tutor() to authenticated;

-- 2. Привязка «репетитор → ученик» (правила чтения не нужны: доступ только через функции)
create table if not exists public.tutor_students (
  tutor_id   uuid not null references public.profiles (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (tutor_id, student_id)
);
alter table public.tutor_students enable row level security;

-- 3. Список учеников репетитора
create or replace function public.tutor_students()
returns table (student_id uuid, name text, email text, contact text, submitted int, approved int)
language sql stable security definer set search_path = '' as $$
  select p.id, p.student_name, u.email, p.contact,
    (select count(*) from public.lesson_progress lp where lp.user_id = p.id and lp.status = 'submitted')::int,
    (select count(*) from public.lesson_progress lp where lp.user_id = p.id and lp.status = 'approved')::int
  from public.tutor_students ts
  join public.profiles p on p.id = ts.student_id
  join auth.users u on u.id = ts.student_id
  where ts.tutor_id = (select auth.uid()) or public.is_admin()
  order by p.student_name nulls last, u.email;
$$;

-- 4. Добавить ученика по почте
create or replace function public.tutor_add_student(p_email text)
returns table (student_id uuid, name text, email text)
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid; v_email text; v_role text; v_name text;
begin
  if not (public.is_tutor() or public.is_admin()) then
    raise exception 'Добавлять учеников может только репетитор';
  end if;
  select u.id, u.email into v_id, v_email
  from auth.users u
  where lower(u.email) = lower(trim(p_email)) and coalesce(u.is_anonymous, false) = false
  limit 1;
  if v_id is null then
    raise exception 'Ученик с такой почтой не найден. Проверьте адрес — он должен совпадать с почтой при регистрации';
  end if;
  if v_id = (select auth.uid()) then
    raise exception 'Нельзя добавить самого себя';
  end if;
  select role, student_name into v_role, v_name from public.profiles where id = v_id;
  if v_role in ('admin', 'tutor') then
    raise exception 'Это не ученик';
  end if;
  insert into public.tutor_students (tutor_id, student_id)
  values ((select auth.uid()), v_id)
  on conflict do nothing;
  return query select v_id, v_name, v_email;
end;
$$;

-- 5. Убрать ученика из своего списка
create or replace function public.tutor_remove_student(p_student uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not (public.is_tutor() or public.is_admin()) then raise exception 'Нет доступа'; end if;
  delete from public.tutor_students
  where tutor_id = (select auth.uid()) and student_id = p_student;
end;
$$;

-- 6. Карточка ученика
create or replace function public.tutor_student_info(p_student uuid)
returns table (name text, email text, contact text)
language sql stable security definer set search_path = '' as $$
  select p.student_name, u.email, p.contact
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.id = p_student
    and (public.is_admin() or exists (
      select 1 from public.tutor_students ts
      where ts.tutor_id = (select auth.uid()) and ts.student_id = p_student));
$$;

-- 7. Темы ученика: курсы, блоки, статусы, ответы исследования, назначенный звонок
create or replace function public.tutor_lessons(p_student uuid)
returns table (
  course_id bigint, course_title text, module_title text, module_sort int,
  lesson_id bigint, lesson_title text, lesson_sort int,
  status text, comment text, research text, answers jsonb,
  call_url text, call_at timestamptz, call_note text
)
language sql stable security definer set search_path = '' as $$
  select m.course_id, c.title, m.title, m.sort,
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

-- 8. Подтвердить тему + комментарий + оценка героя
create or replace function public.tutor_approve(
  p_student uuid, p_lesson bigint, p_comment text default null, p_deltas jsonb default '{}'
)
returns void language plpgsql security definer set search_path = '' as $$
declare d jsonb := '{}'::jsonb; k text; v int;
begin
  if not (public.is_admin() or exists (
    select 1 from public.tutor_students ts
    where ts.tutor_id = (select auth.uid()) and ts.student_id = p_student)) then
    raise exception 'Этот ученик не привязан к вам';
  end if;
  if not exists (
    select 1 from public.enrollments e
    join public.modules m on m.course_id = e.course_id
    join public.lessons l on l.module_id = m.id
    where e.user_id = p_student and l.id = p_lesson
  ) then
    raise exception 'Ученик не записан на курс этой темы';
  end if;

  insert into public.lesson_progress (user_id, lesson_id, status, approved_at, approved_by, teacher_comment)
  values (p_student, p_lesson, 'approved', now(), (select auth.uid()), nullif(trim(coalesce(p_comment, '')), ''))
  on conflict (user_id, lesson_id) do update
    set status = 'approved',
        approved_at = now(),
        approved_by = (select auth.uid()),
        teacher_comment = coalesce(excluded.teacher_comment, public.lesson_progress.teacher_comment);

  for k, v in select key, value::int from jsonb_each_text(coalesce(p_deltas, '{}'::jsonb)) loop
    d := d || jsonb_build_object(k, greatest(-30, least(30, v)));
  end loop;
  if d <> '{}'::jsonb then
    perform public.hero_award(
      p_student, 'teacher', 'teacher:' || gen_random_uuid(), d,
      nullif(left(trim(coalesce(p_comment, '')), 500), ''), p_lesson, (select auth.uid()));
  end if;
end;
$$;

-- 9. Назначить встречу (ссылка + время)
create or replace function public.tutor_call(
  p_student uuid, p_lesson bigint, p_url text, p_starts_at timestamptz default null, p_note text default null
)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not (public.is_admin() or exists (
    select 1 from public.tutor_students ts
    where ts.tutor_id = (select auth.uid()) and ts.student_id = p_student)) then
    raise exception 'Этот ученик не привязан к вам';
  end if;
  if coalesce(p_url, '') !~ '^https://' then
    raise exception 'Ссылка на встречу должна начинаться с https://';
  end if;
  insert into public.lesson_calls (user_id, lesson_id, url, starts_at, note)
  values (p_student, p_lesson, trim(p_url), p_starts_at, nullif(trim(coalesce(p_note, '')), ''))
  on conflict (user_id, lesson_id) do update
    set url = excluded.url, starts_at = excluded.starts_at, note = excluded.note, updated_at = now();
end;
$$;

-- 10. Админ: выдать и снять доступ репетитора
create or replace function public.admin_tutors()
returns table (id uuid, email text, name text, students int)
language sql stable security definer set search_path = '' as $$
  select p.id, u.email, p.student_name,
    (select count(*) from public.tutor_students ts where ts.tutor_id = p.id)::int
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.role = 'tutor'
  order by u.email;
$$;

create or replace function public.admin_set_tutor(p_email text, p_on boolean)
returns text language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not public.is_admin() then raise exception 'Только для администратора'; end if;
  select u.id into v_id from auth.users u
  where lower(u.email) = lower(trim(p_email)) and coalesce(u.is_anonymous, false) = false
  limit 1;
  if v_id is null then raise exception 'Пользователь с такой почтой не найден'; end if;
  if p_on then
    update public.profiles set role = 'tutor' where id = v_id and role <> 'admin';
    return 'Доступ репетитора выдан';
  else
    update public.profiles set role = 'student' where id = v_id and role = 'tutor';
    delete from public.tutor_students where tutor_id = v_id;
    return 'Доступ репетитора снят';
  end if;
end;
$$;

-- 11. Права
revoke execute on function public.tutor_students() from public, anon;
revoke execute on function public.tutor_add_student(text) from public, anon;
revoke execute on function public.tutor_remove_student(uuid) from public, anon;
revoke execute on function public.tutor_student_info(uuid) from public, anon;
revoke execute on function public.tutor_lessons(uuid) from public, anon;
revoke execute on function public.tutor_approve(uuid, bigint, text, jsonb) from public, anon;
revoke execute on function public.tutor_call(uuid, bigint, text, timestamptz, text) from public, anon;
revoke execute on function public.admin_tutors() from public, anon;
revoke execute on function public.admin_set_tutor(text, boolean) from public, anon;

grant execute on function public.tutor_students() to authenticated;
grant execute on function public.tutor_add_student(text) to authenticated;
grant execute on function public.tutor_remove_student(uuid) to authenticated;
grant execute on function public.tutor_student_info(uuid) to authenticated;
grant execute on function public.tutor_lessons(uuid) to authenticated;
grant execute on function public.tutor_approve(uuid, bigint, text, jsonb) to authenticated;
grant execute on function public.tutor_call(uuid, bigint, text, timestamptz, text) to authenticated;
grant execute on function public.admin_tutors() to authenticated;
grant execute on function public.admin_set_tutor(text, boolean) to authenticated;

commit;
