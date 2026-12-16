-- Серия 3 курса «Летательные аппараты» (Модуль 3 «Четыре силы и крыло»).
-- Ролики — бакет episodes/ep12 (node scripts/upload-episode.mjs ep12 video/out/ep12/player/clips),
-- граф вопросов — episodes/ep12.js. Плеер спрашивает ответы голосом/кнопками, ответы идут в episode_answers.
update public.lesson_content
   set video_url = 'episode:ep12'
 where lesson_id = 85
   and coalesce(video_url, '') = '';
