-- Защита Edge Function notify: запросы от триггеров базы подписываются секретом.
--
-- Раньше функцию можно было вызвать снаружи без авторизации и попросить разослать
-- уведомление по существующей заявке/заказу/сообщению. Текст брался из базы, но это
-- позволяло спамить push/ВК и дёргать чувствительные события.
--
-- Теперь:
--   1) в app_config лежит случайный notify_secret (таблица без RLS-политик — читает
--      только сервер и Edge Function под service_role);
--   2) notify_admin() передаёт его заголовком x-notify-secret;
--   3) функция сверяет заголовок с app_config.notify_secret и без него не работает.
--
-- Порядок применения: сначала этот файл, потом redeploy функции notify (clever-action).
-- Старая функция заголовок просто игнорирует, поэтому уведомления не прерываются.

insert into public.app_config (key, value)
values ('notify_secret', replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''))
on conflict (key) do nothing;

create or replace function public.notify_admin()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  url text;
  secret text;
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
  select value into secret from public.app_config where key = 'notify_secret';
  perform net.http_post(
    url := url,
    body := jsonb_build_object('table', tg_table_name, 'key', k),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', coalesce(secret, ''))
  );
  return new;
exception when others then
  return new;   -- уведомление никогда не мешает основному действию
end;
$$;
