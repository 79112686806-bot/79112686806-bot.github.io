-- Черновик ep13 снят с публикации до пересборки в стиле ep10–ep12:
-- переозвучка с правильными голосами и ударениями, настоящие 3D-сцены в мастерской.
update public.lesson_content
   set video_url = null
 where lesson_id = 86
   and video_url = 'episode:ep13';
