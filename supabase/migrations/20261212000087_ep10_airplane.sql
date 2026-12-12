-- Серия 1 курса «Летательные аппараты» (Модуль 1 «Инженерный дневник: почему птицы летают?»).
-- Ролики — бакет episodes/ep10 (node scripts/upload-episode.mjs ep10 video/out/ep10/player/clips),
-- граф вопросов — episodes/ep10.js. Плеер спрашивает ответы голосом/кнопками, ответы идут в episode_answers.
update public.lesson_content
   set video_url = 'episode:ep10'
 where lesson_id = 83
   and coalesce(video_url, '') in ('', 'episode:ep1');
