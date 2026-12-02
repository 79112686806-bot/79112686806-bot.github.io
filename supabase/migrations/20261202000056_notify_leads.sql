-- Заявки с сайта должны приходить даже тогда, когда их отправляет сам админ (проверка формы).
-- Раньше триггер пропускал любые действия администратора — включая заявку «Обсудить проект».
create or replace function public.notify_admin()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  url text;
  k jsonb;
begin
  -- свои действия администратору не присылаем, но заявки с сайта — всегда
  if public.is_admin() and tg_table_name <> 'leads' then return new; end if;
  if tg_table_name = 'lesson_progress' then
    if new.status <> 'submitted' or (tg_op = 'UPDATE' and old.status = 'submitted') then return new; end if;
    k := jsonb_build_object('user_id', new.user_id, 'lesson_id', new.lesson_id);
  elsif tg_table_name = 'orders' then
    if new.status <> 'paid' or (tg_op = 'UPDATE' and old.status = 'paid') then return new; end if;
    k := jsonb_build_object('id', new.id);
  elsif tg_table_name = 'reviews' then
    if new.status <> 'pending' then return new; end if;
    k := jsonb_build_object('id', new.id);
  else
    k := jsonb_build_object('id', to_jsonb(new) -> 'id');
  end if;
  select value into url from public.app_config where key = 'notify_url';
  if url is null then return new; end if;
  perform net.http_post(url := url, body := jsonb_build_object('table', tg_table_name, 'key', k),
    headers := '{"Content-Type": "application/json"}'::jsonb);
  return new;
exception when others then
  return new;   -- оповещение никогда не мешает основному действию
end;
$$;
