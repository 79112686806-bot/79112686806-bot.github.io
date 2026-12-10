// Мастерская: 3D-сборка деталей как настоящий техпроцесс (three.js из vendor через import map).
// У каждой детали — свои операции, приборы и допуски:
//   колёса — шиномонтаж: посадить борт, накачать манометром, отбалансировать, затянуть болты крест-накрест;
//   ось — кузница: нагрев до цвета, ковка, закалка в масле, контроль биения индикатором;
//   двигатель — моторный цех: очистка, затяжка головки по схеме, тепловой зазор щупом, запуск и компрессия;
//   кузов — стапель: выбить вмятину, сварить шов, зашпаклевать, покрасить.
// Ошибка за допуском оставляет дефект: он снижает качество детали и характеристики машины.
// Parts3D.open({ kind, quality, mode:'make'|'install', onDone, onCancel }) → Promise<boolean>
//   onDone({ pos, timing, score, defects, ops, quality }) — pos — установка на место (0…100),
//   timing — среднее по операциям, score — общая точность, defects — список дефектов, ops — замеры.
// Создание — верстак и станок (деталь ставят на место), установка — машина на подъёмнике.
(function () {
  const H = () => window.Hero;
  const MOBILE = typeof matchMedia === 'function' && matchMedia('(max-width:600px)').matches;
  const RATE = MOBILE ? 0.62 : 1;
  const QUAL = [null,
    { c: '#8c8c8c', n: 'Обычная' }, { c: '#4f8a4a', n: 'Хорошая' }, { c: '#3f6d8a', n: 'Редкая' },
    { c: '#7a4fa3', n: 'Отличная' }, { c: '#c9a227', n: 'Золотая' }];
  const NAME = { wheels: 'Колёса', axle: 'Ось', engine: 'Двигатель', body: 'Кузов' };
  const stars = (q) => { const n = Math.max(0, Math.min(5, q | 0)); return '★'.repeat(n) + '☆'.repeat(5 - n); };
  const num = (v, step = 1) => {
    const d = step >= 1 ? 0 : step >= 0.1 ? 1 : step >= 0.01 ? 2 : 3;
    return Number(v).toFixed(d).replace('.', ',');
  };
  const round = (v, d = 1) => Math.round(v * Math.pow(10, d)) / Math.pow(10, d);

  // ================= Техпроцесс: операции, приборы, допуски =================
  // kind операции: hold — держи инструмент, slider — выставь прибором, bolts — схема затяжки, drag — поставь на место.
  // lo/hi — допуск в единицах прибора; near — насколько близко ещё не брак (доля от допуска).
  const PROC = {
    wheels: {
      make: {
        title: 'Шиномонтаж',
        sub: 'Колесо из четырёх операций: борт, давление, балансировка, затяжка. Приборы показывают настоящие числа — держи их в допуске.',
        setup: 'Поставь колесо на станок',
        ops: [
          { id: 'bead', kind: 'hold', title: 'Посади шину на диск', what: 'Борт шины должен ровно лечь за край диска. Передавишь монтажкой — порвёшь борт, недожмёшь — шина не сядет.', hint: 'Держи монтажку: усилие 55–75 %', unit: 'усилие', u: '%', from: 0, to: 100, lo: 55, hi: 75, rate: 2.2, step: 1,
            defectLo: { code: 'bead_loose', title: 'Шина не села', text: 'Борт остался снаружи — при езде шина сползёт с диска.' },
            defectHi: { code: 'bead_torn', title: 'Борт порван', text: 'Слишком сильное усилие — резина надорвана, колесо держит плохо.' } },
          { id: 'pressure', kind: 'slider', title: 'Накачай шину', what: 'Манометр показывает давление. Норма 2,1–2,3 атм: меньше — шина проминается, больше — лопается на яме.', hint: 'Выставь 2,1–2,3 атм', unit: 'давление', u: 'атм', from: 0, to: 3.2, step: 0.02, lo: 2.1, hi: 2.3, start: 0.2,
            defectLo: { code: 'pressure_low', title: 'Мало воздуха', text: 'Шина проминается — растёт трение, износ и расход.' },
            defectHi: { code: 'pressure_high', title: 'Перекачано', text: 'Пятно контакта маленькое — на повороте колесо скользит.' } },
          { id: 'balance', kind: 'slider', title: 'Отбалансируй колесо', what: 'Станок показывает остаточный дисбаланс в граммах. Подбери грузик так, чтобы было не больше 8 г.', hint: 'Остаточный дисбаланс 0–8 г', unit: 'дисбаланс', u: 'г', from: 0, to: 60, step: 1, lo: 0, hi: 8, start: 55,
            defectHi: { code: 'balance', title: 'Колесо не отбалансировано', text: 'На скорости появится вибрация, подшипники и шина изнашиваются быстрее.' } },
          { id: 'bolts', kind: 'bolts', title: 'Затяни болты крест-накрест', what: 'Сначала пройди болты по схеме 1 → 4 → 2 → 3, потом доведи момент динамометрическим ключом до 100–120 Н·м.', hint: 'Схема 1 → 4 → 2 → 3, момент 100–120 Н·м', unit: 'момент', u: 'Н·м', from: 0, to: 160, lo: 100, hi: 120, rate: 2.8, step: 1,
            defectOrder: { code: 'bolts_seq', title: 'Болты затянуты не по схеме', text: 'Диск перекошен: одна сторона прижата сильнее, колесо бьёт.' },
            defectLo: { code: 'torque_low', title: 'Недотянуто', text: 'Болты могут ослабнуть — колесо открутится на ходу.' },
            defectHi: { code: 'torque_high', title: 'Перетянуто', text: 'Резьба и диск деформированы — крепление потеряло прочность.' } },
        ]
      },
      install: {
        title: 'Ставим колесо',
        sub: 'Колесо надевается на ступицу: попадёшь в ось, затянешь крест-накрест и проверишь биение.',
        setup: 'Надень колесо на ступицу — тяни влево',
        ops: [
          { id: 'align', kind: 'drag', title: 'Надень колесо на ступицу', what: 'Колесо должно сесть на фланец ровно, без перекоса. Зазор больше 2 мм — деталь встала криво.', hint: 'Тяни колесо к ступице', unit: 'зазор', u: 'мм', from: 0, to: 12, lo: 0, hi: 2, mm: 9,
            defectHi: { code: 'align', title: 'Колесо встало криво', text: 'Зазор больше допуска — колесо будет бить и «жрать» резину.' } },
          { id: 'torque', kind: 'bolts', title: 'Затяни крепление', what: 'Болты тянут крест-накрест, момент 100–120 Н·м. Недотянешь — колесо открутится, перетянешь — сорвёшь резьбу.', hint: 'Схема 1 → 4 → 2 → 3, момент 100–120 Н·м', unit: 'момент', u: 'Н·м', from: 0, to: 160, lo: 100, hi: 120, rate: 2.8,
            defectOrder: { code: 'bolts_seq', title: 'Крепление затянуто не по схеме', text: 'Диск перекошен — на скорости колесо вибрирует.' },
            defectLo: { code: 'torque_low', title: 'Крепление недотянуто', text: 'Болты ослабнут — колесо может открутиться.' },
            defectHi: { code: 'torque_high', title: 'Крепление перетянуто', text: 'Резьба деформирована — крепление потеряло прочность.' } },
          { id: 'spin', kind: 'slider', title: 'Проверь биение', what: 'Индикатор упирается в обод: прокрути колесо и выставь грузик, пока биение не станет меньше 0,05 мм.', hint: 'Биение 0–0,05 мм', unit: 'биение', u: 'мм', from: 0, to: 0.4, step: 0.005, lo: 0, hi: 0.05, start: 0.3,
            defectHi: { code: 'runout', title: 'Колесо бьёт', text: 'Биение больше допуска — вибрация, износ подшипника и неровный износ шины.' } },
        ]
      }
    },
    axle: {
      make: {
        title: 'Кузница',
        sub: 'Ось куют, как сто лет назад: нагрев, ковка, закалка и контроль. Температура и биение — настоящие приборы.',
        setup: 'Положи заготовку на наковальню',
        ops: [
          { id: 'heat', kind: 'hold', title: 'Нагрей заготовку', what: 'Металл куётся, когда раскалён до 850–980 °C (жёлто-оранжевый цвет). Холодный лопнет, перегретый потеряет прочность.', hint: 'Держи мех: 850–980 °C', unit: 'температура', u: '°C', from: 20, to: 1200, lo: 850, hi: 980, rate: 5,
            defectLo: { code: 'cold', title: 'Металл недогрет', text: 'На холодную в металле пошли трещины — ось может лопнуть.' },
            defectHi: { code: 'burn', title: 'Перегрев', text: 'Металл пережжён — прочность потеряна, ось будет гнуться.' } },
          { id: 'forge', kind: 'hold', title: 'Откуй и выправь ось', what: 'Удары молотом выпрямляют вал. Нужна ровность не ниже 88 %: кривая ось — это «восьмёрка» колеса.', hint: 'Бей в такт: ровность 88–100 %', unit: 'ровность', u: '%', from: 0, to: 100, lo: 88, hi: 100, rate: 2.8,
            defectLo: { code: 'bent', title: 'Ось осталась кривой', text: 'Колесо будет вилять, шина сотрётся с одной стороны.' } },
          { id: 'quench', kind: 'slider', title: 'Закали ось', what: 'Раскалённую ось опускают в масло. Твёрдость после закалки 45–55 HRC: мягкая гнётся, слишком твёрдая — хрупкая.', hint: 'Твёрдость 45–55 HRC', unit: 'твёрдость', u: 'HRC', from: 20, to: 65, step: 1, lo: 45, hi: 55, start: 62,
            defectLo: { code: 'soft', title: 'Слабая закалка', text: 'Ось мягкая — быстро сотрётся и погнётся.' },
            defectHi: { code: 'brittle', title: 'Перекал', text: 'Металл хрупкий: от удара ось может треснуть.' } },
          { id: 'runout', kind: 'slider', title: 'Проверь биение индикатором', what: 'Индикатор на стойке показывает, насколько ось «гуляет». Допуск — не больше 0,05 мм.', hint: 'Биение 0–0,05 мм', unit: 'биение', u: 'мм', from: 0, to: 0.3, step: 0.005, lo: 0, hi: 0.05, start: 0.22,
            defectHi: { code: 'runout', title: 'Ось бьёт', text: 'Биение больше допуска — колесо «восьмёркой», подшипники гудят.' } },
        ]
      },
      install: {
        title: 'Ставим ось',
        sub: 'Ось поднимают в подвеску, затягивают и выставляют натяг подшипников.',
        setup: 'Подними ось в подвеску — тяни вверх',
        ops: [
          { id: 'align', kind: 'drag', title: 'Поставь ось в подвеску', what: 'Ось должна сесть в кронштейны без перекоса: допустим зазор до 2 мм.', hint: 'Тяни ось вверх', unit: 'зазор', u: 'мм', from: 0, to: 12, lo: 0, hi: 2, mm: 9,
            defectHi: { code: 'align', title: 'Ось встала криво', text: 'Перекос — колесо стоит неровно, шина изнашивается с одной стороны.' } },
          { id: 'torque', kind: 'hold', title: 'Затяни кронштейны', what: 'Динамометрический ключ: 60–80 Н·м. Недотянешь — стук в подвеске, перетянешь — сорвёшь резьбу.', hint: 'Держи ключ: 60–80 Н·м', unit: 'момент', u: 'Н·м', from: 0, to: 120, lo: 60, hi: 80, rate: 2.4,
            defectLo: { code: 'torque_low', title: 'Кронштейны недотянуты', text: 'Ось будет стучать и гулять в подвеске.' },
            defectHi: { code: 'torque_high', title: 'Кронштейны перетянуты', text: 'Резьба деформирована — крепление потеряло прочность.' } },
          { id: 'preload', kind: 'slider', title: 'Выставь натяг подшипников', what: 'Подшипник не должен болтаться и не должен быть зажат: натяг 20–35 Н. Слишком мало — люфт, много — перегрев.', hint: 'Натяг 20–35 Н', unit: 'натяг', u: 'Н', from: 0, to: 60, step: 1, lo: 20, hi: 35, start: 5,
            defectLo: { code: 'preload_lo', title: 'Люфт подшипника', text: 'Колесо болтается — стук и быстрый износ.' },
            defectHi: { code: 'preload_hi', title: 'Подшипник зажат', text: 'Перегрев и задиры: подшипник заклинит.' } },
        ]
      }
    },
    engine: {
      make: {
        title: 'Моторный цех',
        sub: 'Двигатель собирают по схеме: чистая камера, затяжка головки, тепловой зазор и запуск с замером компрессии.',
        setup: 'Опусти блок на стенд',
        ops: [
          { id: 'clean', kind: 'hold', title: 'Очисти камеру от нагара', what: 'Нагар на стенках мешает смеси гореть. Щётка снимает его до 10 % — чище камера, сильнее двигатель.', hint: 'Держи щётку: нагар 0–10 %', unit: 'нагар', u: '%', from: 100, to: 0, lo: 0, hi: 10, rate: 2.2, reverse: true,
            defectHi: { code: 'carbon', title: 'Нагар остался', text: 'Слой нагара уменьшает объём камеры и мощность, двигатель детонирует.' } },
          { id: 'head', kind: 'bolts', title: 'Затяни головку по схеме', what: 'Головку тянут от центра по спирали в два прохода. Норма 70–90 Н·м: недотянешь — пробивает прокладку, перетянешь — головку ведёт.', hint: 'Схема от центра, момент 70–90 Н·м', unit: 'момент', u: 'Н·м', from: 0, to: 130, lo: 70, hi: 90, rate: 2.8,
            defectOrder: { code: 'head_seq', title: 'Головка затянута не по схеме', text: 'Перекос головки — прокладка пробита, газы рвутся наружу.' },
            defectLo: { code: 'head_low', title: 'Головка недотянута', text: 'Прорыв газов и потеря компрессии.' },
            defectHi: { code: 'head_high', title: 'Головка перетянута', text: 'Металл деформирован, прокладка сжата — двигатель стучит.' } },
          { id: 'valve', kind: 'slider', title: 'Выставь тепловой зазор', what: 'Щуп между клапаном и коромыслом: 0,13–0,18 мм. Мало — клапан зажат и прогорит, много — стучит.', hint: 'Зазор 0,13–0,18 мм', unit: 'зазор', u: 'мм', from: 0, to: 0.4, step: 0.005, lo: 0.13, hi: 0.18, start: 0.02,
            defectLo: { code: 'valve_lo', title: 'Клапан зажат', text: 'Зазора нет — клапан не закрывается и прогорает.' },
            defectHi: { code: 'valve_hi', title: 'Клапан стучит', text: 'Слишком большой зазор — стук и потеря мощности.' } },
          { id: 'start', kind: 'hold', title: 'Запусти и замерь компрессию', what: 'Компрессометр показывает давление в цилиндре. Норма — не меньше 10,5 бар. Низкая компрессия — кольца или клапаны не держат.', hint: 'Держи стартер: компрессия 10,5–13 бар', unit: 'компрессия', u: 'бар', from: 0, to: 13, lo: 10.5, hi: 13, step: 0.1, rate: 3,
            defectLo: { code: 'compression', title: 'Низкая компрессия', text: 'Двигатель не тянет: газы прорываются через кольца или клапаны.' } },
        ]
      },
      install: {
        title: 'Ставим двигатель',
        sub: 'Двигатель опускают на подушки, затягивают по схеме и выставляют зазор.',
        setup: 'Опусти двигатель на подушки — тяни вниз',
        ops: [
          { id: 'align', kind: 'drag', title: 'Опусти двигатель на подушки', what: 'Подушки должны совпасть с лапами двигателя: перекос больше 2 мм — вибрация.', hint: 'Тяни двигатель вниз', unit: 'зазор', u: 'мм', from: 0, to: 12, lo: 0, hi: 2, mm: 9,
            defectHi: { code: 'align', title: 'Двигатель встал криво', text: 'Перекос подушек — двигатель трясётся и рвёт крепления.' } },
          { id: 'torque', kind: 'bolts', title: 'Затяни головку по схеме', what: 'Схема от центра: 1 → 4 → 2 → 3, момент 70–90 Н·м.', hint: 'Схема 1 → 4 → 2 → 3, момент 70–90 Н·м', unit: 'момент', u: 'Н·м', from: 0, to: 130, lo: 70, hi: 90, rate: 2.8,
            defectOrder: { code: 'head_seq', title: 'Головка затянута не по схеме', text: 'Перекос — прокладка пробита.' },
            defectLo: { code: 'head_low', title: 'Головка недотянута', text: 'Прорыв газов, потеря мощности.' },
            defectHi: { code: 'head_high', title: 'Головка перетянута', text: 'Головку повело, прокладка сжата.' } },
          { id: 'gap', kind: 'slider', title: 'Выставь тепловой зазор', what: 'Щуп: 0,13–0,18 мм между клапаном и коромыслом.', hint: 'Зазор 0,13–0,18 мм', unit: 'зазор', u: 'мм', from: 0, to: 0.4, step: 0.005, lo: 0.13, hi: 0.18, start: 0.02,
            defectLo: { code: 'valve_lo', title: 'Клапан зажат', text: 'Клапан прогорает.' },
            defectHi: { code: 'valve_hi', title: 'Клапан стучит', text: 'Стук и потеря мощности.' } },
        ]
      }
    },
    body: {
      make: {
        title: 'Кузовной цех',
        sub: 'Панель правят на стапеле: выбить вмятину, сварить шов, зашпаклевать и покрасить.',
        setup: 'Закрепи панель на стапеле',
        ops: [
          { id: 'dent', kind: 'hold', title: 'Выбей вмятину', what: 'Молоток и подложка вытягивают металл. Гладкость нужна не ниже 88 %: остались бугры — шпаклёвка треснет.', hint: 'Бей молотком: гладкость 88–100 %', unit: 'гладкость', u: '%', from: 0, to: 100, lo: 88, hi: 100, rate: 2.6,
            defectLo: { code: 'dent', title: 'Вмятина осталась', text: 'Панель неровная — краска ляжет волнами и быстро треснет.' } },
          { id: 'weld', kind: 'hold', title: 'Свари шов', what: 'Сварка ведёт шов с постоянной скоростью. Прогреешь мало — шов не проварен, перегреешь — металл поведёт.', hint: 'Держи горелку: шов 82–92 %', unit: 'шов', u: '%', from: 0, to: 100, lo: 82, hi: 92, rate: 2.6,
            defectLo: { code: 'seam', title: 'Шов не проварен', text: 'По шву пойдёт трещина, деталь разойдётся.' },
            defectHi: { code: 'warp', title: 'Металл повело', text: 'Перегрев — зазоры ушли, панель «дышит» и трещит.' } },
          { id: 'sand', kind: 'slider', title: 'Зашпаклюй и отшлифуй', what: 'Толщиномер показывает слой шпаклёвки. Норма 0,25–0,7 мм: толстый слой отвалится, тонкий не скроет неровности.', hint: 'Слой 0,25–0,7 мм', unit: 'слой', u: 'мм', from: 0, to: 1.6, step: 0.01, lo: 0.25, hi: 0.7, start: 0,
            defectLo: { code: 'thin', title: 'Слой слишком тонкий', text: 'Неровности не скрыты — под краской видны бугры.' },
            defectHi: { code: 'thick', title: 'Слишком толстая шпаклёвка', text: 'Толстый слой со временем отвалится куском.' } },
          { id: 'paint', kind: 'hold', title: 'Покрась панель', what: 'Толщиномер показывает слой краски в микронах. 80–120 мкм — норма, толще — потёки, тоньше — просветы.', hint: 'Держи краскопульт: 80–120 мкм', unit: 'толщина', u: 'мкм', from: 0, to: 180, lo: 80, hi: 120, rate: 2.8,
            defectLo: { code: 'paint_thin', title: 'Краска тонкая', text: 'Просветы и слабое покрытие — металл начнёт ржаветь.' },
            defectHi: { code: 'paint_thick', title: 'Потёки краски', text: 'Слишком толстый слой — потёки и отслаивание.' } },
        ]
      },
      install: {
        title: 'Ставим кузов',
        sub: 'Кузов опускают на раму, выставляют зазоры и затягивают крепления.',
        setup: 'Опусти кузов на раму — тяни вниз',
        ops: [
          { id: 'align', kind: 'drag', title: 'Опусти кузов на раму', what: 'Кузов должен лечь ровно: перекос больше 2 мм — зазоры разойдутся.', hint: 'Тяни кузов вниз', unit: 'зазор', u: 'мм', from: 0, to: 12, lo: 0, hi: 2, mm: 9,
            defectHi: { code: 'align', title: 'Кузов встал криво', text: 'Перекос — двери и капот не совпадут по зазорам.' } },
          { id: 'gaps', kind: 'slider', title: 'Выставь зазоры', what: 'Зазор между панелями 3–5 мм. Меньше — панели трутся, больше — свист и вода.', hint: 'Зазор 3–5 мм', unit: 'зазор', u: 'мм', from: 0, to: 10, step: 0.1, lo: 3, hi: 5, start: 0.5,
            defectLo: { code: 'gap_lo', title: 'Панели трутся', text: 'Слишком маленький зазор — краска стирается, появляется скрип.' },
            defectHi: { code: 'gap_hi', title: 'Зазор слишком большой', text: 'Свист на скорости и вода в салоне.' } },
          { id: 'bolts', kind: 'hold', title: 'Затяни крепления кузова', what: 'Болты кузова тянут моментом 35–45 Н·м.', hint: 'Держи ключ: 35–45 Н·м', unit: 'момент', u: 'Н·м', from: 0, to: 80, lo: 35, hi: 45, rate: 2.2,
            defectLo: { code: 'torque_low', title: 'Кузов недотянут', text: 'Кузов скрипит и гуляет на неровностях.' },
            defectHi: { code: 'torque_high', title: 'Крепления перетянуты', text: 'Резьба и точки крепления деформированы.' } },
        ]
      }
    }
  };

  // ================= CSS =================
  const CSS = `
.p3d{max-width:620px;color:#3a2313}
.p3d h3{margin:0 0 4px;font:700 24px "Cormorant Garamond",Georgia,serif}
.p3d-sub{margin:0 0 8px;color:#6e4b2c;font-size:14px;line-height:1.4}
.p3d canvas{display:block;width:100%;height:300px;border-radius:12px;background:linear-gradient(#f6ecd8,#e8d7b7);touch-action:none;cursor:grab}
.p3d-bar{height:6px;border-radius:3px;background:#efe3cf;border:1px solid rgba(58,35,19,.18);overflow:hidden;margin:8px 0 6px}
.p3d-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#c9a227,#4f8a4a);transition:width .15s}
.p3d-step{border:1.5px solid rgba(58,35,19,.22);border-radius:12px;background:rgba(255,252,242,.85);padding:10px 12px}
.p3d-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin:0 0 4px}
.p3d-head b{font:700 18px "Cormorant Garamond",Georgia,serif}
.p3d-head span{font-size:12px;color:#8a6d1f;white-space:nowrap}
.p3d-what{margin:0 0 8px;font-size:13px;line-height:1.4;color:#6e4b2c}
.p3d-read{display:flex;align-items:baseline;gap:8px;margin:2px 0 6px}
.p3d-read b{font:700 30px/1 "Cormorant Garamond",Georgia,serif;color:#3a2313;min-width:58px}
.p3d-read span{font-size:13px;color:#8a6d1f}
.p3d-read em{font-style:normal;margin-left:auto;font-size:12.5px;font-weight:700;color:#6e4b2c;text-align:right}
.p3d-read.ok b{color:#2f7a3a}.p3d-read.bad b{color:#a65435}
.p3d-meter{position:relative;height:26px;border-radius:13px;background:#efe3cf;border:1.5px solid rgba(58,35,19,.25);overflow:hidden;margin-bottom:8px}
.p3d-meter .band{position:absolute;top:0;bottom:0;background:rgba(94,160,90,.32);border-left:1.5px solid #4f8a4a;border-right:1.5px solid #4f8a4a}
.p3d-meter .fill{position:absolute;left:0;top:0;bottom:0;width:0;background:linear-gradient(90deg,#c9a227,#e0661b);opacity:.55}
.p3d-meter .fill.ok{background:linear-gradient(90deg,#8dbb6a,#3f8a3a);opacity:.75}
.p3d-meter .mark{position:absolute;top:-2px;bottom:-2px;width:4px;margin-left:-2px;border-radius:2px;background:#3a2313;left:0}
.p3d-ctl{display:grid;gap:8px;width:100%}
.p3d-ctl .hero-b{justify-self:center}
.p3d-ctl input[type=range]{width:100%}
.p3d-scales{display:flex;justify-content:space-between;font-size:11.5px;color:#8a6d1f;margin-top:-4px}
.p3d-bolts{display:grid;grid-template-columns:repeat(2,56px);gap:10px;justify-content:center;padding:6px 0}
.p3d-bolt{position:relative;width:56px;height:56px;border-radius:50%;border:2px solid #8a6d1f;background:radial-gradient(circle at 35% 30%,#f4e6c6,#c9a877);font:700 20px Georgia,serif;color:#5a3a14;cursor:pointer}
.p3d-bolt.hit{background:radial-gradient(circle at 35% 30%,#c9e6b6,#6aa24f);border-color:#3f6a32;color:#fff}
.p3d-bolt.next{box-shadow:0 0 0 3px rgba(201,162,39,.45)}
.p3d-tip{margin-top:6px;color:#4f7a3a;font-weight:700;min-height:18px;font-size:13.5px}
.p3d-tip.bad{color:#a65435}
.p3d-result{display:grid;gap:6px;justify-items:stretch;padding:2px 0}
.p3d-result>b{font:700 20px "Cormorant Garamond",Georgia,serif;text-align:center}
.p3d-rep{width:100%;border-collapse:collapse;font-size:12.5px}
.p3d-rep th,.p3d-rep td{padding:3px 6px;border-bottom:1px solid rgba(58,35,19,.14);text-align:left}
.p3d-rep th{font-weight:700;color:#6e4b2c}
.p3d-rep td:last-child{text-align:right;white-space:nowrap}
.p3d-rep .ok{color:#2f7a3a;font-weight:700}.p3d-rep .bad{color:#a65435;font-weight:700}
.p3d-defects{margin:2px 0 0;padding-left:18px;font-size:12.5px;color:#8a3a1b;line-height:1.4}
.p3d-defects b{color:#7a2c14}
.p3d-sum{display:flex;justify-content:space-between;align-items:center;gap:8px;padding-top:6px;border-top:1px solid rgba(58,35,19,.18);font-size:14px}
.p3d-sum b{font:700 22px "Cormorant Garamond",Georgia,serif}
.p3d-again{margin:0;font-size:12.5px;color:#6e4b2c;text-align:center}
@media(max-width:600px){
  .p3d{max-width:100%}
  .p3d h3{font-size:21px}
  .p3d-sub{font-size:12.5px;margin-bottom:6px}
  .p3d canvas{height:220px;border-radius:10px}
  .p3d-step{padding:8px 10px}
  .p3d-head b{font-size:17px}
  .p3d-what{font-size:12.5px;margin-bottom:6px}
  .p3d-read b{font-size:26px;min-width:48px}
  .p3d-meter{height:24px;margin-bottom:6px}
  .p3d-ctl{gap:6px}
  .p3d-bolt{width:48px;height:48px;font-size:18px}
  .p3d-bolts{grid-template-columns:repeat(2,48px);gap:8px}
  .p3d-tip{font-size:12.5px;min-height:16px}
  .p3d-rep{font-size:11.5px}
}
`;

  // ================= три.js: сцена и детали =================
  async function studio(THREE, renderer, scene) {
    try {
      const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
      const pm = new THREE.PMREMGenerator(renderer);
      scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    } catch (e) { /* без окружения — обычный свет */ }
  }
  function style() { if (document.getElementById('p3d-css')) return; const s = document.createElement('style'); s.id = 'p3d-css'; s.textContent = CSS; document.head.append(s); }
  const overlay = (html, onClose) => (H() && H().overlay ? H().overlay(html, onClose) : (() => {
    const w = document.createElement('div');
    w.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.4);display:grid;place-items:center;z-index:9';
    w.innerHTML = `<div style="background:#fff8ea;padding:20px;max-width:640px">${html}</div>`;
    document.body.append(w);
    return { box: w, close() { w.remove(); onClose && onClose(); } };
  })());

  function makeBuilders(THREE) {
    const mat = (color, rough = 0.55, metal = 0.15) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
    const add = (parent, mesh) => { parent.add(mesh); return mesh; };
    const box = (parent, w, h, d, color, x, y, z, rough, metal) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, rough, metal));
      m.position.set(x, y, z); return add(parent, m);
    };
    const cyl = (parent, r1, r2, h, color, x, y, z, axis, seg = 24, rough, metal) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat(color, rough, metal));
      m.position.set(x, y, z);
      if (axis === 'x') m.rotation.z = Math.PI / 2;
      if (axis === 'z') m.rotation.x = Math.PI / 2;
      return add(parent, m);
    };
    const wheel = (r = 0.42, w = 0.26) => {
      const g = new THREE.Group();
      cyl(g, r, r, w, '#2a2622', 0, 0, 0, 'z', 30, 0.85, 0.05);
      const rim = cyl(g, r * 0.62, r * 0.62, w * 1.03, '#b9b9c2', 0, 0, 0, 'z', 24, 0.3, 0.85);
      rim.name = 'rim';
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const s = new THREE.Mesh(new THREE.BoxGeometry(r * 0.52, 0.05, 0.06), mat('#c9a227', 0.35, 0.75));
        s.position.set(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3, w * 0.52);
        s.rotation.z = a; g.add(s);
      }
      cyl(g, 0.1, 0.1, w * 1.2, '#e2cfa6', 0, 0, 0, 'z', 16, 0.3, 0.6);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.07, 8), mat('#d8d8de', 0.3, 0.9));
        b.rotation.x = Math.PI / 2;
        b.position.set(Math.cos(a) * 0.16, Math.sin(a) * 0.16, w * 0.56); g.add(b);
      }
      cyl(g, r * 0.7, r * 0.7, 0.03, '#9a9aa2', 0, 0, -w * 0.6, 'z', 24, 0.4, 0.8);
      return g;
    };
    // деталь для верстака (создание): те же формы, что и на машине
    const partMesh = (kind) => {
      const g = new THREE.Group();
      if (kind === 'wheels') {
        const w = wheel(0.74, 0.34);
        g.add(w);
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          const s = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.06), mat('#c9a227', 0.35, 0.75));
          s.position.set(Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0.19); s.rotation.z = a; g.add(s);
        }
      } else if (kind === 'axle') {
        cyl(g, 0.09, 0.09, 3.2, '#6e4b2c', 0, 0, 0, 'x', 16, 0.4, 0.7);
        for (const x of [-1.2, 1.2]) cyl(g, 0.28, 0.28, 0.3, '#8a7a68', x, 0, 0, 'x', 20, 0.35, 0.8);
      } else if (kind === 'engine') {
        box(g, 1.3, 0.85, 0.9, '#7d7d8a', 0, 0.45, 0, 0.5, 0.6);      // блок цилиндров
        box(g, 1.1, 0.18, 0.72, '#4a4a54', 0, 0.0, 0, 0.6, 0.4);      // поддон
        box(g, 1.26, 0.26, 0.86, '#b4b4bd', 0, 0.98, 0, 0.35, 0.8);   // головка
        box(g, 1.0, 0.16, 0.68, '#a5432b', 0, 1.18, 0, 0.45, 0.3);    // клапанная крышка
        for (let i = 0; i < 4; i++) cyl(g, 0.05, 0.05, 0.14, '#e2cfa6', -0.45 + i * 0.3, 1.32, 0, 'y', 8, 0.3, 0.6);
        cyl(g, 0.07, 0.07, 0.85, '#b0b0b8', 0.78, 0.55, 0.32, 'x', 12, 0.4, 0.8);   // выпуск
        cyl(g, 0.14, 0.14, 0.1, '#c9a227', -0.72, 0.55, 0, 'x', 16, 0.4, 0.7);      // шкив
        g.rotation.y = -0.5;
      } else {
        box(g, 3.0, 0.14, 1.3, '#6b2410', 0, 0.05, 0, 0.6, 0.2);       // дно
        box(g, 0.95, 0.52, 1.34, '#9a3a1b', -1.05, 0.42, 0, 0.45, 0.25); // заднее крыло
        box(g, 1.15, 0.52, 1.26, '#9a3a1b', 0.1, 0.72, 0, 0.45, 0.25);  // кабина
        box(g, 1.0, 0.3, 1.34, '#9a3a1b', 1.3, 0.42, 0, 0.45, 0.25);    // капот
        const glass = new THREE.MeshStandardMaterial({ color: '#bfe0e8', roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.72 });
        const ws = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.4, 1.16), glass); ws.position.set(-0.42, 0.82, 0); g.add(ws);
        const rs = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 1.16), glass); rs.position.set(0.68, 0.8, 0); g.add(rs);
        for (const z of [-0.68, 0.68]) box(g, 2.0, 0.14, 0.06, '#7a2c14', 0.15, 0.36, z, 0.5, 0.2);
        box(g, 0.1, 0.1, 1.3, '#8a8a92', -1.6, 0.28, 0, 0.35, 0.8);    // бампер
      }
      g.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      return g;
    };
    function car(opts = {}) {
      const omit = opts.omit || {};
      const g = new THREE.Group();
      box(g, 4.0, 0.1, 0.14, '#6b6b74', 0, 0.55, 0.5, 0.45, 0.6);
      box(g, 4.0, 0.1, 0.14, '#6b6b74', 0, 0.55, -0.5, 0.45, 0.6);
      for (const x of [-1.4, 0, 1.4]) box(g, 0.12, 0.09, 1.05, '#5b5b64', x, 0.55, 0, 0.45, 0.6);
      if (!omit.axle) {
        cyl(g, 0.065, 0.065, 1.9, '#7d7d86', 1.35, 0.42, 0, 'z', 16, 0.4, 0.7);
        cyl(g, 0.18, 0.18, 0.26, '#8a8a92', 1.35, 0.42, 0, 'z', 18, 0.35, 0.75);
      } else {
        box(g, 0.18, 0.18, 0.6, '#7d7d86', 1.35, 0.42, 0.5, 0.4, 0.7);
        box(g, 0.18, 0.18, 0.6, '#7d7d86', 1.35, 0.42, -0.5, 0.4, 0.7);
      }
      for (const x of [-1.35, 1.35]) {
        cyl(g, 0.06, 0.06, 1.85, '#7d7d86', x, 0.42, 0, 'z', 14, 0.4, 0.7);
        for (const z of [-0.62, 0.62]) {
          for (let i = 0; i < 4; i++) {
            const t = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 8, 18), mat('#c9a227', 0.4, 0.7));
            t.rotation.x = Math.PI / 2; t.position.set(x, 0.52 + i * 0.075, z); g.add(t);
          }
          box(g, 0.55, 0.06, 0.08, '#6b6b74', x, 0.5, z, 0.45, 0.6);
          cyl(g, 0.3, 0.3, 0.035, '#a9a9b1', x, 0.42, z * 1.06, 'z', 26, 0.35, 0.85);
          box(g, 0.12, 0.2, 0.08, '#9a3a1b', x, 0.42, z * 1.06 + 0.02, 0.5, 0.3);
        }
      }
      const corners = { fl: [-1.35, 0.85], fr: [-1.35, -0.85], rl: [1.35, 0.85], rr: [1.35, -0.85] };
      for (const [key, [x, z]] of Object.entries(corners)) {
        if (omit.wheel === key || (omit.rearWheels && x > 0)) continue;
        const w = wheel(); w.position.set(x, 0.42, z); g.add(w);
      }
      if (!omit.engine) {
        box(g, 0.72, 0.34, 0.56, '#5d5d66', 0.95, 0.74, 0, 0.4, 0.7);
        box(g, 0.62, 0.12, 0.46, '#8a8a92', 0.95, 0.96, 0, 0.35, 0.8);
        box(g, 0.5, 0.12, 0.3, '#3a3a42', 0.95, 1.08, 0, 0.5, 0.4);
        cyl(g, 0.055, 0.055, 0.9, '#9a9aa2', 0.95, 0.55, 0.42, 'x', 12, 0.4, 0.8);
        cyl(g, 0.09, 0.09, 0.08, '#c9a227', 0.6, 0.74, 0, 'x', 14, 0.4, 0.7);
      }
      if (!omit.body) {
        box(g, 1.25, 0.26, 1.34, '#9a3a1b', -1.05, 1.02, 0, 0.45, 0.25);
        box(g, 1.05, 0.52, 1.28, '#9a3a1b', 0.15, 1.14, 0, 0.45, 0.25);
        box(g, 0.85, 0.24, 1.34, '#9a3a1b', 1.3, 1.0, 0, 0.45, 0.25);
        const glass = new THREE.MeshStandardMaterial({ color: '#bfe0e8', roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.75 });
        const ws = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 1.15), glass); ws.position.set(-0.44, 1.2, 0); g.add(ws);
        const rs = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 1.15), glass); rs.position.set(0.72, 1.18, 0); g.add(rs);
        for (const z of [-0.67, 0.67]) box(g, 2.2, 0.16, 0.06, '#7a2c14', 0.15, 0.82, z, 0.5, 0.2);
        box(g, 0.16, 0.14, 1.3, '#8a8a92', -1.72, 0.72, 0, 0.35, 0.8);
        box(g, 0.16, 0.14, 1.3, '#8a8a92', 1.98, 0.72, 0, 0.35, 0.8);
        box(g, 0.06, 0.2, 0.55, '#3a3a42', -1.8, 0.92, 0, 0.5, 0.5);
        for (const z of [-0.78, 0.78]) {
          box(g, 0.06, 0.05, 0.16, '#e2cfa6', -0.32, 1.26, z, 0.4, 0.6);
          cyl(g, 0.05, 0.05, 0.12, '#8a8a92', 1.95, 0.55, z, 'x', 10, 0.4, 0.8);
        }
        for (const x of [-0.6, 0.15]) box(g, 0.02, 0.5, 0.02, '#6b2410', x, 1.05, 0.676, 0.6, 0.1);
        for (const x of [-1.85, 1.85]) for (const z of [-0.5, 0.5]) {
          const l = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), new THREE.MeshStandardMaterial({ color: '#ffe9a8', emissive: '#c9a227', emissiveIntensity: 0.6 }));
          l.position.set(x, 0.95, z); g.add(l);
        }
      }
      return g;
    }
    return { car, wheel, mat, box, cyl, partMesh };
  }

  function setupRenderer(THREE, canvas) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(canvas.clientWidth || 560, canvas.clientHeight || 300, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    return renderer;
  }
  function lights(THREE, scene) {
    scene.add(new THREE.HemisphereLight(0xfff8ea, 0x6b5436, 1.15));
    const d1 = new THREE.DirectionalLight(0xffffff, 1.65); d1.position.set(4, 7, 5); d1.castShadow = true;
    d1.shadow.mapSize.set(1024, 1024);
    d1.shadow.camera.left = -5; d1.shadow.camera.right = 5; d1.shadow.camera.top = 5; d1.shadow.camera.bottom = -5;
    d1.shadow.camera.updateProjectionMatrix();
    scene.add(d1);
    const d2 = new THREE.DirectionalLight(0xffe6c0, 0.7); d2.position.set(-5, 3, -4); scene.add(d2);
    scene.add(new THREE.AmbientLight(0xffffff, 0.28));
    return d1;
  }

  // верстак и станок: у каждой детали свой
  function makeScene(THREE, kind) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#efe2c8');
    const cam = new THREE.PerspectiveCamera(34, 560 / 300, 0.1, 100);
    cam.position.set(0, 2.5, 6.2); cam.lookAt(0, 0.75, 0);
    lights(THREE, scene);
    const { mat, box, cyl, partMesh } = makeBuilders(THREE);
    const bench = box(scene, 6, 0.2, 3, '#b98c5a', 0, -0.25, 0, 0.8, 0.1);
    bench.receiveShadow = true;
    let tool = new THREE.Group(), station = new THREE.Group();
    if (kind === 'wheels') {
      station = new THREE.Group();
      cyl(station, 1.1, 1.2, 0.3, '#5d5d66', 0, 0, 0, 'y', 24, 0.5, 0.5);
      for (const [x, z] of [[-0.7, -0.5], [0.7, -0.5], [-0.7, 0.5], [0.7, 0.5]]) box(station, 0.12, 0.5, 0.12, '#8a8a92', x, 0.25, z, 0.4, 0.7);
      cyl(station, 0.08, 0.08, 0.9, '#b9b9c2', 0.8, 0.5, 0.1, 'x', 12, 0.35, 0.8);
      station.position.y = 0.05; scene.add(station);
      cyl(tool, 0.05, 0.05, 0.5, '#3a3a42', 0, 0, 0, 'x', 10, 0.5, 0.4);
      cyl(tool, 0.1, 0.12, 0.12, '#9a3a1b', 0.3, 0, 0, 'x', 12, 0.5, 0.3);
      tool.position.set(0.9, 1.0, 0.35);
    } else if (kind === 'axle') {
      box(scene, 0.9, 0.5, 0.6, '#4a4a52', 0, 0.0, 0, 0.5, 0.7);          // наковальня
      cyl(scene, 0.18, 0.05, 0.7, '#4a4a52', 0.7, 0.2, 0, 'x', 12, 0.5, 0.7);
      const forge = box(scene, 0.8, 0.5, 0.7, '#6b3a1e', -1.7, 0.0, 0.2, 0.6, 0.2);
      forge.name = 'forge';
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.4), new THREE.MeshStandardMaterial({ color: '#ff9a3a', emissive: '#ff6a1a', emissiveIntensity: 1.2 }));
      glow.position.set(-1.7, 0.28, 0.2); glow.name = 'glow'; scene.add(glow);
      box(tool, 0.55, 0.07, 0.09, '#6b4a2a', 0, 0, 0, 0.7, 0.1);
      box(tool, 0.2, 0.16, 0.16, '#8a8a92', 0.32, 0, 0, 0.4, 0.8);
      tool.position.set(1.0, 1.2, 0.2);
    } else if (kind === 'engine') {
      station = new THREE.Group();
      for (const x of [-0.8, 0.8]) box(station, 0.14, 1.1, 0.14, '#5d5d66', x, 0.4, 0, 0.45, 0.7);
      box(station, 1.8, 0.12, 0.16, '#5d5d66', 0, 0.95, 0, 0.45, 0.7);
      box(station, 1.3, 0.12, 0.7, '#7a4f2a', 0, 0.85, 0, 0.5, 0.5);
      scene.add(station);
      box(tool, 0.7, 0.08, 0.1, '#b9b9c2', 0, 0, 0, 0.35, 0.85);
      box(tool, 0.18, 0.18, 0.12, '#8a8a92', 0.35, 0, 0, 0.4, 0.8);
      tool.position.set(0.9, 1.15, 0.25);
    } else {
      station = new THREE.Group();
      for (const [x, z] of [[-1.1, -0.6], [1.1, -0.6], [-1.1, 0.6], [1.1, 0.6]]) box(station, 0.12, 1.0, 0.12, '#5d5d66', x, 0.35, z, 0.45, 0.7);
      box(station, 2.5, 0.12, 0.12, '#5d5d66', 0, 0.85, -0.6, 0.45, 0.7);
      box(station, 2.5, 0.12, 0.12, '#5d5d66', 0, 0.85, 0.6, 0.45, 0.7);
      scene.add(station);
      box(tool, 0.55, 0.07, 0.09, '#6b4a2a', 0, 0, 0, 0.7, 0.1);
      box(tool, 0.2, 0.14, 0.14, '#8a8a92', 0.32, 0, 0, 0.4, 0.8);
      tool.position.set(1.0, 1.2, 0.2);
    }
    scene.add(tool);
    const part = partMesh(kind);
    part.position.set(0, 1.55, 0);
    scene.add(part);
    // метка на станке: куда ставить деталь
    const ringMat = new THREE.MeshStandardMaterial({ color: '#c9a227', emissive: '#c9a227', emissiveIntensity: 0.8, roughness: 0.35 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.04, 10, 36), ringMat);
    ring.rotation.x = Math.PI / 2; ring.position.set(0, kind === 'wheels' ? 1.0 : 0.62, 0); scene.add(ring);
    // искры/стружка/брызги
    const sparks = [];
    const sparkColor = kind === 'wheels' ? '#cfe8ef' : kind === 'axle' ? '#ffb347' : kind === 'engine' ? '#ffd27a' : '#ffd27a';
    for (let i = 0; i < 16; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), new THREE.MeshBasicMaterial({ color: sparkColor }));
      s.visible = false; scene.add(s); sparks.push({ m: s, v: new THREE.Vector3(), life: 0 });
    }
    const partMeshes = []; part.traverse((m) => { if (m.isMesh) { m.castShadow = true; partMeshes.push(m); } });

    const api = {
      scene, cam, part, tool, station, ringMat, ring, sparks, partMeshes, bench,
      settleY: kind === 'wheels' ? 1.0 : 0.62,
      settle: () => { part.position.set(0, api.settleY, 0); },
      // визуальные реакции на приборы
      visual(op, v) {
        if (!partMeshes.length) return;
        if (op.id === 'heat') {
          const k = Math.max(0, Math.min(1, (v - 20) / 1000));
          partMeshes.forEach((m) => { if (m.material && m.material.emissive) { m.material.emissive.setRGB(k * 1.2, k * 0.35, 0); m.material.emissiveIntensity = k; } });
        }
        if (op.id === 'quench') {
          const k = Math.max(0, Math.min(1, 1 - v / 65));
          partMeshes.forEach((m) => { if (m.material && 'metalness' in m.material) { m.material.metalness = 0.15 + k * 0.7; m.material.roughness = 0.7 - k * 0.35; } });
        }
        if (op.id === 'pressure') {
          const k = 1 + Math.min(0.14, v * 0.045);
          part.scale.set(k, k, Math.min(1.25, k + 0.06));
        }
        if (op.id === 'paint' || op.id === 'paint2') {
          partMeshes.forEach((m) => { if (m.material) { m.material.color.lerp(new THREE.Color('#4f8a3a'), 0.06); } });
        }
        if (op.id === 'dent' || op.id === 'forge' || op.id === 'weld' || op.id === 'bolts' || op.id === 'head') {
          if (op.kind === 'hold' || op.kind === 'bolts') sparkBurst(0.35);
        }
        if (op.id === 'balance' || op.id === 'spin' || op.id === 'runout') { part.rotation.z = v * 0.05; }
        if (op.id === 'sand') part.rotation.y = v * 0.6;
      },
      spark(on) { sparks.forEach((s) => { if (!on) { s.m.visible = false; return; } if (!s.m.visible && Math.random() < 0.35) { s.m.visible = true; s.m.position.set(0, 0.7, 0); s.v.set((Math.random() - 0.5) * 1.6, Math.random() * 1.4, (Math.random() - 0.5) * 1.6); s.life = 0; } }); }
    };
    function sparkBurst(n) {
      sparks.forEach((s) => { if (!s.m.visible && Math.random() < n) { s.m.visible = true; s.m.position.set(0, 0.7, 0); s.v.set((Math.random() - 0.5) * 1.6, Math.random() * 1.4, (Math.random() - 0.5) * 1.6); s.life = 0; } });
    }
    return api;
  }

  function installScene(THREE, kind) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#efe2c8');
    const cam = new THREE.PerspectiveCamera(34, 560 / 300, 0.1, 100);
    cam.position.set(4.4, 3.1, 5.6); cam.lookAt(0, 0.6, 0);
    lights(THREE, scene);
    const { car, wheel, box, cyl, mat } = makeBuilders(THREE);
    // подъёмник
    const steel = new THREE.MeshStandardMaterial({ color: '#8a8a92', roughness: 0.45, metalness: 0.7 });
    for (const x of [-2.5, 2.5]) for (const z of [-1.5, 1.5]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.7, 12), steel);
      post.position.set(x, 0.8, z); scene.add(post);
    }
    for (const x of [-2.5, 2.5]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 3.1), steel);
      beam.position.set(x, 1.65, 0); scene.add(beam);
    }
    box(scene, 6, 0.1, 3.4, '#c9a877', 0, -0.06, 0, 0.8, 0.1);
    const cart = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 0.5), new THREE.MeshStandardMaterial({ color: '#9a3a1b', roughness: 0.6, metalness: 0.3 }));
    cart.position.set(2.9, 0.35, 2.1); scene.add(cart);
    for (let i = 0; i < 3; i++) {
      const dr = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.06, 0.46), steel);
      dr.position.set(2.9, 0.2 + i * 0.16, 2.36); scene.add(dr);
    }
    const omit = {};
    if (kind === 'wheels') omit.wheel = 'fl';
    if (kind === 'axle') { omit.axle = true; omit.rearWheels = true; omit.body = true; }
    if (kind === 'engine') { omit.engine = true; omit.body = true; }
    if (kind === 'body') omit.body = true;
    const carG = car({ omit });
    scene.add(carG);
    const T = { wheels: { x: -1.35, y: 0.42, z: 0.85 }, axle: { x: 1.35, y: 0.42, z: 0 }, engine: { x: 0.95, y: 0.74, z: 0 }, body: { x: 0, y: 1.0, z: 0 } }[kind];
    const S0 = { wheels: { x: -1.35, y: 0.42, z: 2.05 }, axle: { x: 1.35, y: 1.75, z: 0 }, engine: { x: 0.95, y: 1.9, z: 0 }, body: { x: 0, y: 2.4, z: 0 } }[kind];
    let part;
    if (kind === 'wheels') { part = wheel(); }
    else if (kind === 'axle') {
      part = new THREE.Group();
      cyl(part, 0.07, 0.07, 1.9, '#7d7d86', 0, 0, 0, 'z', 16, 0.35, 0.8);
      cyl(part, 0.18, 0.18, 0.26, '#8a8a92', 0, 0, 0.7, 'z', 18, 0.35, 0.85);
      cyl(part, 0.18, 0.18, 0.26, '#8a8a92', 0, 0, -0.7, 'z', 18, 0.35, 0.85);
    } else if (kind === 'engine') {
      part = new THREE.Group();
      box(part, 0.72, 0.34, 0.56, '#5d5d66', 0, 0, 0, 0.4, 0.7);
      box(part, 0.62, 0.12, 0.46, '#8a8a92', 0, 0.22, 0, 0.35, 0.8);
      box(part, 0.5, 0.12, 0.3, '#3a3a42', 0, 0.34, 0, 0.5, 0.4);
      cyl(part, 0.09, 0.09, 0.08, '#c9a227', -0.35, 0, 0.1, 'x', 14, 0.4, 0.7);
    } else {
      part = new THREE.Group();
      box(part, 3.6, 0.08, 1.36, '#6b2410', 0.05, -0.12, 0, 0.6, 0.2);
      box(part, 1.25, 0.26, 1.34, '#9a3a1b', -1.05, 0, 0.47, 0.45, 0.25);
      box(part, 1.05, 0.52, 1.28, '#9a3a1b', 0.15, 0.12, 0, 0.45, 0.25);
      box(part, 0.85, 0.24, 1.34, '#9a3a1b', 1.3, 0, 0, 0.45, 0.25);
    }
    part.position.set(S0.x, S0.y, S0.z);
    part.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    scene.add(part);
    const ghost = part.clone(true);
    ghost.traverse((m) => { if (m.isMesh) m.material = new THREE.MeshStandardMaterial({ color: '#c9a227', transparent: true, opacity: 0.16, depthWrite: false }); });
    ghost.position.set(T.x, T.y, T.z); scene.add(ghost);
    const ringMat = new THREE.MeshStandardMaterial({ color: '#c9a227', emissive: '#c9a227', emissiveIntensity: 0.8, roughness: 0.35 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.045, 10, 40), ringMat);
    ring.position.set(T.x, T.y, T.z);
    if (kind === 'wheels') ring.rotation.y = Math.PI / 2; else ring.rotation.x = Math.PI / 2;
    scene.add(ring);
    const axis = kind === 'wheels' ? 'z' : 'y';
    const sparks = [];
    for (let i = 0; i < 12; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), new THREE.MeshBasicMaterial({ color: '#ffd27a' }));
      s.visible = false; scene.add(s); sparks.push({ m: s, v: new THREE.Vector3(), life: 0 });
    }
    const spark = (on) => {
      sparks.forEach((s) => {
        if (!on) { s.m.visible = false; return; }
        if (!s.m.visible && Math.random() < 0.3) { s.m.visible = true; s.m.position.set(T.x, T.y, T.z); s.v.set((Math.random() - 0.5) * 1.2, Math.random() * 0.9, (Math.random() - 0.5) * 1.2); s.life = 0; }
      });
    };
    const baseCam = cam.position.clone();
    const zoom = (on) => { cam.position.copy(on ? new THREE.Vector3(T.x + 2.5, 2.0, T.z + 3.4) : baseCam); cam.lookAt(T.x, T.y, T.z); };
    return { scene, cam, part, ghost, ring, ringMat, T, S0, axis, carG, spark, sparks, zoom };
  }

  // ================= Запуск =================
  async function open(opts) {
    const { kind, quality, mode = 'install', onDone, onCancel } = opts;
    style();
    let THREE;
    try { THREE = await import('three'); } catch (e) { return false; }
    const proc = (PROC[kind] || PROC.wheels)[mode === 'make' ? 'make' : 'install'];
    const make = mode === 'make';
    const title = make ? `${NAME[kind]} · ${proc.title}` : `${NAME[kind]} ${stars(quality)}`;
    let finished = false;
    const o = overlay(`<div class="p3d"><h3>${esc(title)}</h3>` +
      `<p class="p3d-sub">${esc(proc.sub)}</p>` +
      `<canvas id="p3c" width="560" height="300"></canvas>` +
      `<div class="p3d-bar"><i id="p3bar"></i></div>` +
      `<div class="p3d-step">` +
      `<div class="p3d-head"><b id="p3t">Загрузка…</b><span id="p3n"></span></div>` +
      `<p class="p3d-what" id="p3w"></p>` +
      `<div class="p3d-read" id="p3read"><b id="p3v">—</b><span id="p3u"></span><em id="p3e"></em></div>` +
      `<div class="p3d-meter"><span class="band" id="p3band"></span><span class="fill" id="p3fill"></span><span class="mark" id="p3mark"></span></div>` +
      `<div class="p3d-ctl" id="p3ctl"></div><div class="p3d-tip" id="p3tip"></div>` +
      `</div>`, () => { if (!finished && onCancel) onCancel(); });
    const boxEl = o.box, canvas = boxEl.querySelector('#p3c');
    const el = {
      t: boxEl.querySelector('#p3t'), n: boxEl.querySelector('#p3n'), w: boxEl.querySelector('#p3w'),
      read: boxEl.querySelector('#p3read'), v: boxEl.querySelector('#p3v'), u: boxEl.querySelector('#p3u'), e: boxEl.querySelector('#p3e'),
      band: boxEl.querySelector('#p3band'), fill: boxEl.querySelector('#p3fill'), mark: boxEl.querySelector('#p3mark'),
      ctl: boxEl.querySelector('#p3ctl'), tip: boxEl.querySelector('#p3tip'), bar: boxEl.querySelector('#p3bar')
    };
    let renderer;
    try { renderer = setupRenderer(THREE, canvas); } catch (e) { finished = true; o.close(); return false; }
    const sc = make ? makeScene(THREE, kind) : installScene(THREE, kind);
    studio(THREE, renderer, sc.scene);
    const clock = new THREE.Clock();
    let raf = 0, anim = 0, running = true;
    const loop = () => {
      if (!boxEl.isConnected) { running = false; return; }
      const t = clock.getElapsedTime();
      // метка и призрак
      if (sc.ring) { sc.ring.scale.setScalar(1 + Math.sin(t * 3) * 0.06); sc.ringMat.emissiveIntensity = 0.55 + 0.3 * (0.5 + 0.5 * Math.sin(t * 3)); }
      if (sc.ghost) sc.ghost.visible = anim === 0;
      if (sc.sparks) {
        sc.sparks.forEach((s) => {
          if (!s.m.visible) return;
          s.m.position.addScaledVector(s.v, 0.035); s.v.y -= 0.025; s.life += 1;
          if (s.life > 34) s.m.visible = false;
        });
      }
      if (sc.carG) sc.carG.rotation.y = make ? 0 : 0;
      // лёгкое покачивание камеры — сцена живая
      sc.cam.position.y += Math.sin(t * 0.7) * 0.0008;
      renderer.render(sc.scene, sc.cam);
      raf = requestAnimationFrame(loop);
    };
    loop();
    const close = () => { running = false; cancelAnimationFrame(raf); };
    const finish = (results, setupPos) => {
      close();
      const defects = [];
      const rows = [];
      results.forEach((r) => {
        rows.push({ title: r.op.title, value: r.value, unit: r.op.u, step: r.op.step, ok: r.ok, tol: `${num(r.op.lo, r.op.step)}–${num(r.op.hi, r.op.step)}` });
        (r.defects || []).forEach((d) => defects.push(d));
      });
      const score = Math.round(results.reduce((s, r) => s + r.score, 0) / Math.max(1, results.length));
      const timing = Math.round(results.reduce((s, r) => s + r.score, 0) / Math.max(1, results.length));
      const q0 = make ? Math.max(1, Math.min(4, quality || 1)) : Math.max(1, Math.min(5, quality || 1));
      const bonus = score >= 92 && !defects.length ? 1 : 0;
      const q = Math.max(1, Math.min(5, q0 + bonus - defects.length));
      const what = make ? 'Деталь собрана' : 'Деталь установлена';
      const verdict = defects.length ? 'Есть дефекты — деталь работает хуже' : score >= 92 ? 'Идеальная работа — ни одной ошибки' : score >= 70 ? 'Нормальная работа, мелкие отклонения' : 'Много ошибок — деталь слабая';
      el.t.textContent = what; el.n.textContent = `${NAME[kind]}`;
      el.w.textContent = verdict;
      el.read.className = 'p3d-read ' + (defects.length ? 'bad' : 'ok');
      el.v.textContent = `★${q}`; el.u.textContent = `из 5 · точность ${score}%`; el.e.textContent = defects.length ? `−${defects.length} ★` : '+0';
      el.fill.style.width = score + '%'; el.fill.className = 'fill' + (defects.length ? '' : ' ok');
      el.mark.style.left = score + '%'; el.band.style.left = '80%'; el.band.style.width = '20%';
      el.tip.textContent = ''; el.tip.className = 'p3d-tip';
      el.ctl.innerHTML = `<div class="p3d-result">` +
        `<table class="p3d-rep"><tr><th>Операция</th><th>Замер</th><th>Допуск</th></tr>` +
        rows.map((r) => `<tr><td>${esc(r.title)}</td><td>${num(r.value, r.step)} ${esc(r.unit)}</td><td class="${r.ok ? 'ok' : 'bad'}">${r.ok ? '✓' : '✗'} ${esc(r.tol)}</td></tr>`).join('') +
        `</table>` +
        (defects.length ? `<ul class="p3d-defects">${defects.map((d) => `<li><b>${esc(d.title)}.</b> ${esc(d.text)}</li>`).join('')}</ul>` : '') +
        `<div class="p3d-sum"><span>Качество</span><b>${stars(q)}</b></div>` +
        `<p class="p3d-again">${make ? 'Деталь уйдёт на склад города — потом поставишь её на машину в гараже.' : 'Деталь встанет на машину: её характеристики сразу изменятся.'}</p>` +
        `<button type="button" class="hero-b main" id="p3fin">${make ? 'Забрать деталь' : 'Готово'}</button></div>`;
      el.ctl.querySelector('#p3fin').onclick = () => {
        finished = true; o.close();
        if (onDone) onDone({ pos: setupPos, timing, score, defects, ops: rows, quality: q, mode });
      };
    };

    // ---- вспомогательные: показать замер, допуск, статус
    const show = (op, v, live) => {
      const ok = v >= op.lo && v <= op.hi;
      el.v.textContent = num(v, op.step);
      el.u.textContent = op.u;
      el.read.className = 'p3d-read ' + (ok ? 'ok' : 'bad');
      const span = op.to - op.from || 1;
      const pct = Math.max(0, Math.min(100, ((v - op.from) / span) * 100));
      const a = Math.max(0, Math.min(100, ((op.lo - op.from) / span) * 100));
      const b = Math.max(0, Math.min(100, ((op.hi - op.from) / span) * 100));
      el.mark.style.left = pct + '%';
      el.band.style.left = Math.min(a, b) + '%';
      el.band.style.width = Math.abs(b - a) + '%';
      if (!live) el.fill.style.width = pct + '%';
      el.e.textContent = ok ? 'в допуске' : v < op.lo ? 'ниже допуска' : 'выше допуска';
      el.tip.textContent = ok ? (op.kind === 'drag' ? 'На месте — отпускай' : 'В допуске — фиксируй') : (v < op.lo ? 'Мало — добавь' : 'Много — убери');
      el.tip.className = 'p3d-tip' + (ok ? '' : ' bad');
      if (sc.visual) sc.visual(op, v);
    };
    const fail = (op, v) => (v < op.lo ? op.defectLo || op.defectHi || op.defect : op.defectHi || op.defectLo || op.defect);

    // ---- прогон операций
    const results = [];
    let setupPos = 100;
    const run = async () => {
      // 1. поставить деталь на место (не входит в замеры)
      setupPos = await stepSetup();
      // 2. операции по очереди
      for (let i = 0; i < proc.ops.length; i++) {
        const op = proc.ops[i];
        el.t.textContent = op.title; el.n.textContent = `Шаг ${i + 1} из ${proc.ops.length}`;
        el.w.textContent = op.what; el.tip.textContent = ''; el.tip.className = 'p3d-tip';
        el.ctl.innerHTML = '';
        el.bar.style.width = ((i + 1) / proc.ops.length) * 100 + '%';
        const r = await stepOp(op);
        results.push(r);
        el.v.textContent = '—'; el.u.textContent = '';
      }
      finish(results, setupPos);
    };

    // постановка детали на место: тяни мышкой/пальцем
    function stepSetup() {
      return new Promise((resolve) => {
        el.t.textContent = proc.setup;
        el.w.textContent = make ? 'Поставь деталь на станок: тяни её вниз, к кольцу-метке.' : 'Наведи деталь на место: тяни к кольцу.';
        el.n.textContent = 'Подготовка';
        el.v.textContent = '—'; el.u.textContent = ''; el.e.textContent = '';
        el.ctl.innerHTML = '';
        el.bar.style.width = '4%';
        const part = sc.part;
        const T = make ? { x: 0, y: sc.settleY || 0.62, z: 0 } : sc.T;
        const axis = make ? 'y' : sc.axis;
        const start = { x: part.position.x, y: part.position.y, z: part.position.z };
        let dragging = false, startClient = null, startPos = null, done = false;
        const unit = () => 6 / (canvas.clientWidth || 560);
        const dist = () => Math.abs(part.position[axis] - T[axis]);
        const live = () => Math.max(0, Math.min(100, Math.round(100 - dist() * 110)));
        const setLive = (v) => {
          el.v.textContent = v + '%'; el.u.textContent = 'на месте'; el.e.textContent = v >= 85 ? 'ровно' : 'двигай к метке';
          el.read.className = 'p3d-read ' + (v >= 85 ? 'ok' : 'bad');
          el.fill.style.width = v + '%'; el.band.style.left = '85%'; el.band.style.width = '15%'; el.mark.style.left = v + '%';
          el.tip.textContent = v >= 85 ? 'Отпускай — встало ровно' : 'Тяни к кольцу-метке'; el.tip.className = 'p3d-tip' + (v >= 85 ? '' : ' bad');
        };
        canvas.style.cursor = 'grab';
        const down = (e) => { if (done) return; dragging = true; startClient = { x: e.clientX, y: e.clientY }; startPos = part.position.clone(); canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; };
        const move = (e) => {
          if (!dragging || done) return;
          const dx = (e.clientX - startClient.x) * unit(), dy = (e.clientY - startClient.y) * unit();
          if (axis === 'z') part.position.z = Math.max(T.z, Math.min(start.z + 1.6, startPos.z + dx));
          else part.position.y = Math.max(T.y, Math.min(start.y, startPos.y - dy));
          setLive(live());
        };
        const up = () => {
          if (!dragging || done) return;
          dragging = false; canvas.style.cursor = 'grab';
          const v = live();
          const end = () => {
            done = true;
            canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up);
            el.v.textContent = '—';
            resolve(Math.max(5, v));
          };
          if (make || v >= 85) {
            const snap = () => {
              if (done) return;
              if (axis === 'z') part.position.z += (T.z - part.position.z) * 0.35;
              else part.position.y += (T.y - part.position.y) * 0.35;
              if (Math.abs(part.position[axis] - T[axis]) > 0.004) { requestAnimationFrame(snap); return; }
              part.position[axis] = T[axis];
              if (make && sc.settle) sc.settle();
              end();
            };
            snap();
          } else {
            // встало криво: оставляем смещение — его измерит прибор на операции «поставь на место»
            end();
          }
        };
        canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up);
        setLive(0);
      });
    }

    // одна операция: прибор + управление
    function stepOp(op) {
      return new Promise((resolve) => {
        const value0 = op.start != null ? op.start : op.from;
        let value = value0, complete = false;
        const commit = (v, extraDefects) => {
          if (complete) return; complete = true;
          const inTol = v >= op.lo && v <= op.hi;
          const d = v < op.lo ? Math.max(0, op.lo - v) : Math.max(0, v - op.hi);
          const span = Math.max(0.001, op.hi - op.lo);
          const near = op.near != null ? op.near : Math.max(span * 0.5, op.step || 0.5);
          const defs = [];
          if (!inTol) { const df = fail(op, v); if (df) defs.push(df); }
          if (extraDefects && extraDefects.length) defs.push(...extraDefects);
          const ok = inTol && !defs.length;
          const score = defs.length && inTol ? 70 : inTol ? 100 : d <= near ? 70 : 30;
          show(op, v, false);
          if (!make && sc.zoom) sc.zoom(false);
          const res = { op, value: v, ok, score, defects: defs };
          el.tip.textContent = ok ? 'В допуске ✓' : (defs[0] ? defs[0].title : 'Мимо допуска');
          el.tip.className = 'p3d-tip' + (ok ? '' : ' bad');
          sc.spark(false);
          setTimeout(() => resolve(res), MOBILE ? 200 : 420);
        };
        // отрисовка текущего значения без фиксации
        const live = (v) => { value = v; show(op, v, true); el.fill.style.width = (((v - op.from) / (op.to - op.from || 1)) * 100) + '%'; };

        if (op.kind === 'hold') {
          el.ctl.innerHTML = `<button type="button" class="hero-b main" id="p3hold">${op.reverse ? 'Держи и очищай' : 'Держи и работай'}</button>` +
            `<div class="p3d-scales"><span>${num(op.from, op.step)} ${op.u}</span><span>${num(op.to, op.step)} ${op.u}</span></div>`;
          const btn = el.ctl.querySelector('#p3hold');
          let on = false, timer = 0, t0 = 0;
          const tick = () => {
            if (!on || complete) return;
            t0 += 1 / 60;
            const k = Math.min(1, t0 / (op.rate * RATE));
            live(op.from + (op.to - op.from) * k); sc.spark(true);
            timer = requestAnimationFrame(tick);
          };
          btn.addEventListener('pointerdown', (e) => { e.preventDefault(); on = true; t0 = 0; if (!make && sc.zoom) sc.zoom(true); tick(); });
          const stop = () => {
            if (!on || complete) return;
            on = false; cancelAnimationFrame(timer); sc.spark(false);
            commit(op.from + (op.to - op.from) * Math.min(1, t0 / (op.rate * RATE)));
          };
          btn.addEventListener('pointerup', stop); btn.addEventListener('pointerleave', stop); btn.addEventListener('pointercancel', stop);
          setLive0(op, value0);
          return;
        }

        if (op.kind === 'slider') {
          el.ctl.innerHTML = `<input type="range" min="0" max="1000" value="${Math.round(((value0 - op.from) / (op.to - op.from)) * 1000)}" id="p3sl">` +
            `<div class="p3d-scales"><span>${num(op.from, op.step)} ${op.u}</span><span>${num(op.to, op.step)} ${op.u}</span></div>` +
            `<button type="button" class="hero-b main" id="p3ok">Зафиксировать</button>`;
          const sl = el.ctl.querySelector('#p3sl');
          const map = (x) => op.from + ((+x / 1000) * (op.to - op.from));
          sl.oninput = () => live(map(sl.value));
          el.ctl.querySelector('#p3ok').onclick = () => commit(map(sl.value));
          live(value0);
          return;
        }

        if (op.kind === 'bolts') {
          const names = ['1', '2', '3', '4'];
          const order = [0, 3, 1, 2];   // крест: 1 → 4 → 2 → 3 (по диагоналям)
          const pos = [[0, 0], [1, 0], [0, 1], [1, 1]];
          let seq = [], t0 = 0, timer = 0, orderOk = true;
          el.ctl.innerHTML = `<div class="p3d-bolts">${pos.map((p, i) => `<button type="button" class="p3d-bolt" data-b="${i}" style="grid-column:${p[0] + 1};grid-row:${p[1] + 1}">${names[i]}</button>`).join('')}</div>` +
            `<p class="p3d-again" id="p3seq">Нажми болты по схеме: 1 → 4 → 2 → 3</p>`;
          const boltEls = [...el.ctl.querySelectorAll('.p3d-bolt')];
          const seqEl = el.ctl.querySelector('#p3seq');
          const nextExpected = () => order[seq.length];
          const markNext = () => { boltEls.forEach((b, i) => b.classList.toggle('next', !seq.includes(i) && i === nextExpected())); };
          markNext();
          boltEls.forEach((b, i) => b.onclick = () => {
            if (complete || seq.includes(i)) return;
            seq.push(i); b.classList.add('hit');
            if (i !== order[seq.length - 1]) orderOk = false;
            seqEl.textContent = `Затянуто ${seq.length} из 4${orderOk ? ' — по схеме' : ' — схема нарушена'}`;
            markNext();
            if (seq.length === 4) startTorque();
          });
          function startTorque() {
            el.ctl.innerHTML = `<div class="p3d-again">Теперь динамометрический ключ: доведи момент до нормы и отпусти</div>` +
              `<button type="button" class="hero-b main" id="p3hold">Держи и затягивай</button>` +
              `<div class="p3d-scales"><span>${num(op.from, op.step)} ${op.u}</span><span>${num(op.to, op.step)} ${op.u}</span></div>`;
            const btn = el.ctl.querySelector('#p3hold');
            let on = false, t = 0;
            const tick = () => {
              if (!on || complete) return;
              t += 1 / 60;
              const v = op.from + (op.to - op.from) * Math.min(1, t / (op.rate * RATE));
              live(v); sc.spark(true);
              timer = requestAnimationFrame(tick);
            };
            btn.addEventListener('pointerdown', (e) => { e.preventDefault(); on = true; if (!make && sc.zoom) sc.zoom(true); tick(); });
            const stop = () => {
              if (!on || complete) return;
              on = false; cancelAnimationFrame(timer); sc.spark(false);
              const v = op.from + (op.to - op.from) * Math.min(1, t / (op.rate * RATE));
              commit(v, orderOk ? [] : [op.defectOrder]);
            };
            btn.addEventListener('pointerup', stop); btn.addEventListener('pointerleave', stop); btn.addEventListener('pointercancel', stop);
          }
          setLive0(op, value0);
          return;
        }

        if (op.kind === 'drag') {
          // перетаскивание уже сделано на шаге установки; здесь — замер прибором
          const part = sc.part, T = sc.T, axis = sc.axis;
          const mm = () => Math.max(0, Math.min(op.to, Math.abs(part.position[axis] - T[axis]) * (op.mm || 9)));
          live(mm());
          el.ctl.innerHTML = `<button type="button" class="hero-b main" id="p3ok">Проверить прибором</button>`;
          el.ctl.querySelector('#p3ok').onclick = () => {
            const v = mm();
            part.position[axis] = T[axis];
            commit(v);
          };
          return;
        }
        // fallback
        el.ctl.innerHTML = `<button type="button" class="hero-b main" id="p3ok">Готово</button>`;
        el.ctl.querySelector('#p3ok').onclick = () => commit(value0);
      });
    }
    function setLive0(op, v) { show(op, v, true); el.fill.style.width = (((v - op.from) / (op.to - op.from || 1)) * 100) + '%'; }

    run().catch((e) => { console.error(e); close(); o.close(); if (onCancel) onCancel(); });
    return true;
  }

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  window.Parts3D = { open, stars, NAME, QUAL, PROC };
})();

