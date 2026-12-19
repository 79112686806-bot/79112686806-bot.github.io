-- Серия 4 курса «Летательные аппараты» (Модуль 4 «Профиль крыла: крыло против палки»).
-- Ролики — бакет episodes/ep13 (node scripts/upload-episode.mjs ep13 video/out/ep13/player/clips),
-- граф вопросов — episodes/ep13.js. Урок 86 — четвёртый модуль курса.
update public.lesson_content
   set video_url = 'episode:ep13'
 where lesson_id = 86
   and coalesce(video_url, '') = '';
