-- Репетитор: чат с учениками, ответы в сериях, список встреч.
-- Доступ к переписке и ответам — только по привязанным ученикам (tutor_students).
begin;

-- ---------- Чат: читать и писать своим ученикам ----------
drop policy if exists "Репетитор читает переписку учеников" on public.lesson_messages;
create policy "Репетитор читает переписку учеников"
  on public.lesson_messages for select to authenticated
  using (exists (
    select 1 from public.tutor_students ts
    where ts.tutor_id = (select auth.uid()) and ts.student_id = lesson_messages.student_id));

drop policy if exists "Репетитор пишет своим ученикам" on public.lesson_messages;
create policy "Репетитор пишет своим ученикам"
  on public.lesson_messages for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and exists (
      select 1 from public.tutor_students ts
      where ts.tutor_id = (select auth.uid()) and ts.student_id = lesson_messages.student_id));

drop policy if exists "Репетитор правит свои сообщения" on public.lesson_messages;
create policy "Репетитор правит свои сообщения"
  on public.lesson_messages for update to authenticated
  using (
    author_id = (select auth.uid())
    and exists (
      select 1 from public.tutor_students ts
      where ts.tutor_id = (select auth.uid()) and ts.student_id = lesson_messages.student_id))
  with check (author_id = (select auth.uid()));

-- Отметка «прочитано» — теперь и для репетитора
create or replace function public.mark_thread_read(p_student_id uuid, p_lesson_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) = p_student_id then
    update public.lesson_messages set read_at = now()
    where student_id = p_student_id and lesson_id = p_lesson_id
      and author_id <> p_student_id and read_at is null;
  elsif public.is_admin() or exists (
    select 1 from public.tutor_students ts
    where ts.tutor_id = (select auth.uid()) and ts.student_id = p_student_id) then
    update public.lesson_messages set read_at = now()
    where student_id = p_student_id and lesson_id = p_lesson_id
      and author_id = p_student_id and read_at is null;
  end if;
end;
$$;

-- ---------- Ответы в сериях ----------
drop policy if exists "Репетитор видит ответы своих учеников" on public.episode_answers;
create policy "Репетитор видит ответы своих учеников"
  on public.episode_answers for select to authenticated
  using (exists (
    select 1 from public.tutor_students ts
    where ts.tutor_id = (select auth.uid()) and ts.student_id = episode_answers.user_id));

-- ---------- Переписки репетитора ----------
create or replace function public.tutor_threads()
returns table (
  student_id uuid, student_name text,
  lesson_id bigint, lesson_title text, course_id bigint,
  last_at timestamptz, last_body text, last_has_files boolean,
  last_deleted boolean, last_from_student boolean, unread integer
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  if not (public.is_tutor() or public.is_admin()) then
    raise exception 'Нет доступа';
  end if;

  return query
  select t.student_id, p.student_name, t.lesson_id, l.title, m.course_id,
    last.created_at, last.body, jsonb_array_length(last.attachments) > 0,
    last.deleted_at is not null, last.author_id = t.student_id,
    (select count(*)::integer from public.lesson_messages u
      where u.student_id = t.student_id and u.lesson_id = t.lesson_id
        and u.author_id = t.student_id and u.read_at is null and u.deleted_at is null)
  from (
    select distinct lm.student_id, lm.lesson_id
    from public.lesson_messages lm
    where public.is_admin() or exists (
      select 1 from public.tutor_students ts
      where ts.tutor_id = (select auth.uid()) and ts.student_id = lm.student_id)
  ) t
  join public.lessons l on l.id = t.lesson_id
  join public.modules m on m.id = l.module_id
  join public.profiles p on p.id = t.student_id
  cross join lateral (
    select x.created_at, x.body, x.attachments, x.deleted_at, x.author_id
    from public.lesson_messages x
    where x.student_id = t.student_id and x.lesson_id = t.lesson_id
    order by x.created_at desc
    limit 1
  ) last
  order by last.created_at desc;
end;
$$;

-- ---------- Встречи ----------
create or replace function public.tutor_calls()
returns table (
  student_id uuid, student_name text,
  lesson_id bigint, lesson_title text,
  url text, starts_at timestamptz, note text
)
language sql stable security definer set search_path = '' as $$
  select c.user_id, p.student_name, c.lesson_id, l.title, c.url, c.starts_at, c.note
  from public.lesson_calls c
  join public.lessons l on l.id = c.lesson_id
  join public.profiles p on p.id = c.user_id
  where (public.is_admin() or exists (
      select 1 from public.tutor_students ts
      where ts.tutor_id = (select auth.uid()) and ts.student_id = c.user_id))
  order by c.starts_at desc nulls last;
$$;

revoke execute on function public.tutor_threads() from public, anon;
revoke execute on function public.tutor_calls() from public, anon;
grant execute on function public.tutor_threads() to authenticated;
grant execute on function public.tutor_calls() to authenticated;

commit;
