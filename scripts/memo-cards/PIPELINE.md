# Карточки МЕМО «Инженерия»: производство новых карточек

Рецепт, по которому сделана карточка «Радиация» (эталон — `media/out/memo/radiation-final-lora.png`).
Повторение для новой темы занимает ~10–15 минут.

## 1. Стиль: LoRA на ваших карточках (делается один раз)

- Датасет: все PNG из `Карточки МЕМО/Карточки старые` → 1024×1536, подписи `.txt` с триггером `memo_style`.
- Скрипт подготовки: `scripts/memo-cards/make_dataset.py` (пути к SRC/DST внутри).
- Обучение (sd-scripts/kohya): `scripts/memo-cards/train_lora.ps1` (запускать из `D:\AI\sd-scripts`,
  интерпретатор — `D:\AI\ComfyUI\ComfyUI_windows_portable\python_embeded\python.exe`).
  Итог: `D:\AI\lora\output\memo_style.safetensors` (1000 шагов, ~40 мин на RTX 3060).
- LoRA копируется в `D:\AI\ComfyUI\ComfyUI_windows_portable\ComfyUI\models\loras\memo_style.safetensors`.

## 2. Генерация сюжета в ComfyUI

- Запуск сервера: `python_embeded\python.exe -s ComfyUI\main.py --listen 127.0.0.1 --port 8188`.
- Воркфлоу: `scripts/memo-cards/comfy_lora_gen.py` (CheckpointLoader → LoraLoader memo_style → KSampler 30 шагов,
  832×1216, cfg 6, euler). LoRA strength 0.85.
- Промпт: `memo_style, vintage sepia pencil technical illustration on aged parchment, hand-drawn engineering sketch,
  cross-hatching, <сюжет>, blueprint dimension lines, no text`.
- Негатив: `text, letters, words, watermark, photo, colorful, 3d render, blurry`.
- Генерировать 3–5 вариантов (разные seed), выбрать лучший.

## 3. Сборка карточки (код)

Скрипт-эталон: `scripts/memo-cards/compose_final_lora.py`. Ключевые параметры:

- **Основа** — `Карточки МЕМО/Карточки старые/Оборотная сторона.png` (точные обгоревшие края и бумага).
- **Эмблема** закрывается куском той же бумаги (патч из верхней зоны, цветоподгонка по кольцу вокруг центра)
  + подавление красных пикселей в зоне r<380.
- **Рисунок** вставляется только штрихами (high-pass: `bg = gray.blur(28); alpha = (bg−gray)*3.3`),
  цвет чернил `(70,40,20)`.
- **Отступы**: 88 px по бокам, 148 px сверху/снизу; рисунок масштабируется в `912×1240`.
- **Подписи** (в полях, внутри рамки):
  - год: Caveat, 78 px, `(104, 66)`, наклон −2°;
  - имя: Marck Script, 44 px, `(600, 68)`;
  - курсив: PT Serif Italic, 22 px, `(604, 124)`;
  - размерная линия: `y = 1418`, подпись «≈ 30 см»;
  - нижние подписи: `y = 1434`.
- Шрифты: `media/fonts` (Caveat, MarckScript, PTSerif-Italic, CormorantGaramond).
- Результат: `media/out/memo/radiation-final-lora.png` (переименовать по теме).

## 4. Постобработка (по желанию)

- «Псевдонадписи» модели — затереть в Photoshop (JSX-инструмент `mcp__media__photoshop`) или оставить как пометки.
- Знак радиации/темы — можно рисовать кодом (PIL) и ставить в угол.
- Оборот: стандартная `Оборотная сторона.png` или тематический знак.

## Быстрый чек-лист новой карточки

1. `python scripts/memo-cards/comfy_lora_gen.py <имя> <seed> 0.85 "<сюжет>"` — 3–5 вариантов.
2. Выбрать лучший, положить путь в `DRAW` в `compose_final_lora.py`.
3. Поменять год/имя/подписи в скрипте под тему.
4. Запустить скрипт, сохранить PNG 1024×1536.
5. Проверить: текст внутри полей, края ваши, эмблемы нет.

## Что уже сделано для «Радиации»

- LoRA: `D:\AI\lora\output\memo_style.safetensors`
- Лучший лист: `media/out/memo/lora-rad-1.png`
- Финальная карточка: `media/out/memo/radiation-final-lora.png`
