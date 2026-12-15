-- Серия 2 курса «Летательные аппараты» (Модуль 2 «Легче воздуха: Архимед, шар и дирижабль»).
-- Ролики — бакет episodes/ep11 (node scripts/upload-episode.mjs ep11 video/out/ep11/player/clips),
-- граф вопросов — episodes/ep11.js. Плеер спрашивает ответы голосом/кнопками, ответы идут в episode_answers.
update public.lesson_content
   set video_url = 'episode:ep11'
 where lesson_id = 84
   and coalesce(video_url, '') = '';
