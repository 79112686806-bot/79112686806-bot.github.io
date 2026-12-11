// Аннотированные чертежи для методичек: подписи стоят на самих элементах,
// с выносками, стрелками и размерными линиями. Без нумерованных карточек.
const T = (x, y, t, anchor = 'start', color = '#3a2313', size = 18) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="PT Serif,Georgia,serif" font-size="${size}" fill="${color}" stroke="#fbf1dc" stroke-width="4" paint-order="stroke">${t}</text>`;
const L = (d, color = '#9a3a1b') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="1.2" stroke-dasharray="3 3"/>`;
const A = (x1, y1, x2, y2, color = '#9a3a1b') =>
  `<path d="M${x1} ${y1}L${x2} ${y2}" fill="none" stroke="${color}" stroke-width="3" marker-end="url(#ar)"/>`;
const dot = (x, y, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#9a3a1b"/>`;

const titles = [
  'Планер: что где находится',
  'Аэростат: оболочка, газ и корзина',
  'Четыре силы на крыле',
  'Три формы крыла в потоке',
  'Центр тяжести планера',
  'Разрез крыла: лонжерон и нервюры',
  'Винт и резиномотор',
  'Ракета: ступени и орбита',
  'Метла и дрон: чего не хватает',
  'Цикл инженерного проекта',
];
const captions = [
  'Подпиши части планера и найди центр тяжести — от него зависит, полетит модель ровно или клюнет носом.',
  'Подъёмная сила равна весу вытесненного воздуха: чем больше оболочка и горячее газ, тем больше груз.',
  'В горизонтальном полёте подъёмная сила уравновешивает вес, а тяга — сопротивление.',
  'Чем плавнее профиль, тем меньше завихрений за крылом и больше подъёмной силы при том же угле атаки.',
  'Центр тяжести — точка равновесия. Сместишь груз вперёд — нос опустится, назад — аппарат задерёт нос.',
  'Обшивка работает на растяжение и сжатие, лонжерон держит изгиб, нервюры сохраняют форму профиля.',
  'Резина запасает энергию, винт отбрасывает воздух назад и создаёт тягу; ветер меняет и подъёмную силу, и сопротивление.',
  'Ступени сбрасывают пустые баки, а скорость 7,9 км/с превращает падение в орбиту.',
  'У метлы нет крыла и двигателя: стрелки показывают, какие силы нужны, а каких у неё нет.',
  'Инженер возвращается к задаче после испытаний: один цикл — это задача, идея, модель, испытание, доработка и защита.',
];

function frame(inner) {
  return `<defs>
    <marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#9a3a1b"/></marker>
    <marker id="arg" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#3f6a32"/></marker>
    <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7L7 0" stroke="#c9a87a" stroke-width="1"/></pattern>
    <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#e3d1ac" stroke-width=".7"/></pattern>
    <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#5b3d24" flood-opacity=".16"/></filter>
    <linearGradient id="wing" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f5e4c4"/><stop offset="1" stop-color="#d7b07a"/></linearGradient>
    <linearGradient id="balloon" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3dfbb"/><stop offset="1" stop-color="#d2a56c"/></linearGradient>
    <linearGradient id="rocket" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#efd9b0"/><stop offset="1" stop-color="#c79a63"/></linearGradient>
    <linearGradient id="wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9a6a3f"/><stop offset="1" stop-color="#4d2f1b"/></linearGradient>
  </defs><rect x="0" y="0" width="720" height="430" fill="url(#grid)" opacity=".55"/>${inner}`;
}

function plane() {
  const p = `
  <path d="M70 335C130 310 170 280 210 270" fill="none" stroke="#9a3a1b" stroke-width="1.5" stroke-dasharray="6 6"/>
  <path d="M140 250C180 230 300 225 500 230L560 220L570 240L500 255C350 265 220 265 140 250Z" fill="url(#wing)" stroke="#5b3d24" stroke-width="2" filter="url(#soft)"/>
  <path d="M230 235C280 202 380 198 470 220C400 236 300 241 230 235Z" fill="url(#wing)" stroke="#5b3d24" stroke-width="2" filter="url(#soft)"/>
  <path d="M220 235C240 218 270 218 290 235" fill="none" stroke="#5b3d24" stroke-width="2"/>
  <path d="M520 230L560 178L582 178L570 230Z" fill="url(#wing)" stroke="#5b3d24" stroke-width="2"/>
  <path d="M530 230L615 218L615 236L540 241Z" fill="url(#wing)" stroke="#5b3d24" stroke-width="2"/>
  <path d="M345 270H415L380 300Z" fill="#efd9b0" stroke="#5b3d24" stroke-width="2"/>
  ${dot(380, 246, 6)}
  ${T(60, 210, 'нос')}${L('M105 218C125 225 140 232 155 240')}
  ${T(235, 130, 'крыло')}${L('M285 140C305 165 320 185 330 210')}
  ${T(625, 195, 'хвост')}${L('M615 205C600 212 585 218 572 224')}
  ${T(610, 140, 'киль')}${L('M605 150C590 165 578 180 568 195')}
  ${T(300, 330, 'центр тяжести')}${L('M355 322C365 300 373 275 377 255')}
  ${T(420, 320, 'точка опоры', 'start', '#3f6a32')}${L('M415 312C405 302 395 292 385 285', '#3f6a32')}
  `;
  return frame(p);
}

function balloon() {
  const p = `
  <path d="M360 40C270 40 235 110 235 170C235 230 285 270 320 305H400C435 270 485 230 485 170C485 110 450 40 360 40Z" fill="url(#balloon)" stroke="#5b3d24" stroke-width="2.5" filter="url(#soft)"/>
  <path d="M360 42C335 75 330 130 335 185C338 230 345 270 350 305M360 42C385 75 390 130 385 185C382 230 375 270 370 305" fill="none" stroke="#b99d72" stroke-width="1.2"/>
  <path d="M320 305H400V350H320Z" fill="#d8b887" stroke="#5b3d24" stroke-width="2"/>
  <path d="M330 305V282M350 305V282M370 305V282M390 305V282" stroke="#5b3d24" stroke-width="1.5"/>
  <path d="M345 282C345 265 375 265 375 282" fill="#f6e8ca" stroke="#9a3a1b" stroke-width="2"/>
  ${A(360, 260, 360, 80, '#3f6a32')}
  ${T(375, 70, 'подъёмная сила', 'start', '#3f6a32')}
  ${A(330, 340, 330, 395, '#9a3a1b')}
  ${T(215, 400, 'вес', 'start', '#9a3a1b')}
  ${T(120, 140, 'оболочка')}${L('M208 148C225 155 240 160 255 165')}
  ${T(520, 110, 'горячий воздух')}${L('M515 118C500 130 475 145 455 155')}
  ${T(120, 335, 'корзина')}${L('M205 330C240 330 280 330 315 330')}
  ${T(520, 300, 'горелка')}${L('M515 292C480 285 430 278 390 276')}
  ${T(95, 215, 'вытесненный', 'start', '#6d4a2c', 15) + T(95, 235, 'воздух', 'start', '#6d4a2c', 15)}`;
  return frame(p);
}

function forces() {
  const p = `
  <path d="M150 225C230 170 350 165 450 200C520 220 560 245 600 255C530 270 440 275 360 272C270 270 195 255 150 225Z" fill="url(#wing)" stroke="#5b3d24" stroke-width="2.5" filter="url(#soft)"/>
  ${A(380, 245, 380, 65, '#3f6a32')}${T(395, 60, 'подъёмная сила', 'start', '#3f6a32')}
  ${A(380, 245, 640, 245, '#3f6a32')}${T(575, 225, 'тяга', 'start', '#3f6a32')}
  ${A(380, 245, 90, 245, '#9a3a1b')}${T(60, 225, 'сопротивление', 'start', '#9a3a1b')}
  ${A(380, 245, 380, 400, '#9a3a1b')}${T(395, 395, 'вес', 'start', '#9a3a1b')}
  <path d="M170 300H560" stroke="#6d4a2c" stroke-width="1.2" stroke-dasharray="5 5"/>
  <path d="M240 300C270 270 310 255 360 250" fill="none" stroke="#9a3a1b" stroke-width="1.5"/>
  ${T(185, 320, 'угол атаки', 'start', '#6d4a2c', 16)}
  <g stroke="#3f6a32" stroke-width="1.1" stroke-dasharray="4 5"><path d="M90 90H650M90 115H650M90 140H650"/></g>
  ${T(90, 75, 'поток воздуха', 'start', '#3f6a32', 16)}`;
  return frame(p);
}

function profiles() {
  const p = `
  <g stroke="#3f6a32" stroke-width="1.1" stroke-dasharray="4 5"><path d="M30 70H690M30 95H690M30 120H690"/></g>
  ${T(30, 55, 'поток воздуха', 'start', '#3f6a32', 16)}
  <path d="M50 225H220" stroke="#5b3d24" stroke-width="3"/>${T(55, 255, 'плоская пластина', 'start', '#3a2313', 15)}
  <path d="M275 225C310 160 370 160 405 225" fill="none" stroke="#5b3d24" stroke-width="3"/>${T(275, 255, 'дуга', 'start', '#3a2313', 15)}
  <path d="M470 225C510 155 590 155 650 225C590 238 520 238 470 225Z" fill="#e5cda3" stroke="#5b3d24" stroke-width="2.5"/>${T(485, 255, 'профиль', 'start', '#3a2313', 15)}
  <path d="M60 300C100 280 150 285 190 310" fill="none" stroke="#9a3a1b" stroke-width="1.3" stroke-dasharray="4 4"/>
  <path d="M290 310C330 280 380 285 420 315" fill="none" stroke="#9a3a1b" stroke-width="1.3" stroke-dasharray="4 4"/>
  <path d="M500 310C545 275 610 285 660 315" fill="none" stroke="#9a3a1b" stroke-width="1.3" stroke-dasharray="4 4"/>
  ${T(45, 340, 'завихрений больше', 'start', '#9a3a1b', 15)}${T(480, 340, 'завихрений меньше', 'start', '#3f6a32', 15)}`;
  return frame(p);
}

function balance() {
  const p = `
  <path d="M160 210H560L510 255H210Z" fill="#e5cda3" stroke="#5b3d24" stroke-width="2.5"/>
  <path d="M160 210L120 190 130 225Z" fill="#d8b887" stroke="#5b3d24" stroke-width="2"/>
  <path d="M560 210L600 190 590 225Z" fill="#d8b887" stroke="#5b3d24" stroke-width="2"/>
  ${dot(380, 230, 7)}
  <path d="M380 230V285" stroke="#5b3d24" stroke-width="2"/>
  <path d="M335 285H425L405 305H355Z" fill="#efd9b0" stroke="#5b3d24" stroke-width="2"/>
  ${T(95, 180, 'нос')}${L('M150 186C175 192 200 200 220 205')}
  ${T(585, 180, 'хвост')}${L('M585 186C560 192 540 200 520 205')}
  ${T(380, 345, 'точка опоры', 'middle', '#3f6a32')}${L('M380 335V310', '#3f6a32')}
  ${T(380, 120, 'центр тяжести', 'middle')}${L('M380 130V218')}
  ${A(300, 150, 250, 185, '#9a3a1b')}${T(210, 140, 'нос тяжелее — вниз', 'start', '#9a3a1b', 15)}
  ${A(455, 150, 505, 185, '#3f6a32')}${T(455, 140, 'хвост тяжелее — вверх', 'start', '#3f6a32', 15)}`;
  return frame(p);
}

function wing() {
  const p = `
  <path d="M100 190C210 135 490 135 610 190C560 230 500 250 420 255C330 260 220 245 100 190Z" fill="#efd9b0" stroke="#5b3d24" stroke-width="2.5"/>
  <path d="M110 190C220 140 480 140 600 190" fill="none" stroke="#5b3d24" stroke-width="3"/>
  <rect x="280" y="155" width="26" height="95" fill="url(#hatch)" stroke="#5b3d24" stroke-width="2"/>
  <path d="M220 155V245M330 150V250M390 150V252M450 152V248M510 160V240" stroke="#9a3a1b" stroke-width="2"/>
  <path d="M330 180H390M330 220H390" stroke="#b99d72" stroke-width="1"/>
  ${T(120, 110, 'обшивка')}${L('M210 120C235 135 255 150 275 165')}
  ${T(275, 280, 'лонжерон', 'middle')}${L('M293 270V255')}
  ${T(520, 280, 'нервюры', 'middle')}${L('M500 270C480 255 460 245 445 235')}
  ${T(540, 110, 'полость')}${L('M530 120C500 145 470 170 440 190')}
  ${A(180, 70, 180, 145, '#3f6a32')}${T(190, 65, 'нагрузка', 'start', '#3f6a32', 15)}
  ${T(150, 335, 'сверху — растяжение, снизу — сжатие', 'start', '#6d4a2c', 15)}`;
  return frame(p);
}

function propeller() {
  const p = `
  <circle cx="330" cy="210" r="105" fill="none" stroke="#b99d72" stroke-width="1.2" stroke-dasharray="5 5"/>
  <path d="M330 210L410 145M330 210L245 150M330 210L340 305" stroke="#9a3a1b" stroke-width="12" stroke-linecap="round"/>
  <circle cx="330" cy="210" r="18" fill="#e5cda3" stroke="#5b3d24" stroke-width="2.5"/>
  <path d="M460 210H610" stroke="#3f6a32" stroke-width="3" marker-end="url(#ar)"/>
  <path d="M120 210H45" stroke="#9a3a1b" stroke-width="2" stroke-dasharray="5 4"/>
  ${T(570, 190, 'тяга', 'start', '#3f6a32')}
  ${T(35, 190, 'поток', 'start', '#9a3a1b', 15)}
  ${T(425, 120, 'лопасть')}${L('M415 130C405 145 395 158 380 170')}
  ${T(330, 370, 'ось', 'middle')}${L('M330 355V330')}
  <path d="M500 315C520 285 548 285 566 310C584 335 612 335 630 310" fill="none" stroke="#9a3a1b" stroke-width="3"/>
  ${T(500, 340, 'резиномотор', 'start', '#9a3a1b', 15)}${L('M520 330C530 320 545 312 560 308')}`;
  return frame(p);
}

function rocket() {
  const p = `
  <path d="M330 55L365 135H295Z" fill="#e5cda3" stroke="#5b3d24" stroke-width="2.5"/>
  <rect x="295" y="135" width="70" height="55" fill="#efd9b0" stroke="#5b3d24" stroke-width="2"/>
  <rect x="295" y="190" width="70" height="55" fill="#d8b887" stroke="#5b3d24" stroke-width="2"/>
  <path d="M295 245L330 285L365 245Z" fill="#c9a87a" stroke="#5b3d24" stroke-width="2"/>
  <path d="M330 285C320 315 340 330 330 360" fill="none" stroke="#9a3a1b" stroke-width="3"/>
  ${T(375, 150, 'ступень 1', 'start', '#9a3a1b', 16)}${L('M370 155H350')}
  ${T(375, 205, 'ступень 2', 'start', '#9a3a1b', 16)}${L('M370 208H350')}
  ${T(230, 275, 'сопло', 'start', '#9a3a1b', 16)}${L('M290 270C270 270 250 270 235 270')}
  <path d="M380 360C520 330 620 280 650 210" fill="none" stroke="#6d4a2c" stroke-width="1.5" stroke-dasharray="6 6"/>
  <circle cx="650" cy="210" r="13" fill="#f6e8ca" stroke="#6d4a2c" stroke-width="2"/>
  ${T(660, 190, 'орбита', 'start', '#6d4a2c', 16)}
  ${T(560, 120, 'спутник', 'start', '#6d4a2c', 15)}${L('M600 130C620 150 635 170 645 195')}
  ${T(400, 315, '7,9 км/с', 'start', '#3f6a32', 16)}`;
  return frame(p);
}

function broom() {
  const p = `
  <path d="M170 310L470 130" stroke="url(#wood)" stroke-width="10" stroke-linecap="round"/>
  <path d="M455 140L510 110" stroke="#5b3d24" stroke-width="10" stroke-linecap="round"/>
  <g stroke="#9a3a1b" stroke-width="3"><path d="M160 315L110 350M180 305L130 340M200 295L150 330M220 285L170 320M240 275L190 310"/></g>
  <path d="M290 220L410 150" stroke="#9a3a1b" stroke-width="1.2" stroke-dasharray="4 4"/>
  ${A(350, 230, 350, 160, '#3f6a32')}${T(285, 112, 'подъёмная сила?', 'start', '#3f6a32', 15)}
  ${A(300, 250, 180, 330, '#9a3a1b')}${T(145, 365, 'вес', 'start', '#9a3a1b', 15)}
  ${A(280, 280, 400, 345, '#3f6a32')}${T(420, 370, 'тяга?', 'start', '#3f6a32', 15)}
  ${T(470, 200, 'руль', 'start', '#6d4a2c', 15)}${L('M465 210C450 230 430 250 415 265')}
  <circle cx="600" cy="140" r="52" fill="none" stroke="#9a3a1b" stroke-width="2"/>
  <path d="M600 140L635 110M600 140L565 110M600 140V185" stroke="#9a3a1b" stroke-width="4"/>
  ${T(555, 65, 'дрон: есть винты', 'start', '#9a3a1b', 14)}
  ${T(40, 70, 'у метлы нет крыла —', 'start', '#9a3a1b', 16)}${T(40, 92, 'подъёмной силы нет', 'start', '#9a3a1b', 16)}${L('M205 84C250 105 280 160 310 220')}`;
  return frame(p);
}

function cycle() {
  const cx = 360, cy = 215, r = 145;
  const pts = [0, 60, 120, 180, 240, 300].map((a) => {
    const rad = (a - 90) * Math.PI / 180;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
  });
  let p = '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#9a3a1b" stroke-width="2" stroke-dasharray="7 6"/>';
  pts.forEach(([x, y], k) => {
    const nx = pts[(k + 1) % 6][0], ny = pts[(k + 1) % 6][1];
    p += '<path d="M' + x + ' ' + y + 'L' + nx + ' ' + ny + '" stroke="#9a3a1b" stroke-width="1.2" stroke-dasharray="4 4"/>';
    p += '<circle cx="' + x + '" cy="' + y + '" r="34" fill="#f6e8ca" stroke="#9a3a1b" stroke-width="2"/>';
  });
  p += T(cx, cy + 5, 'проект', 'middle', '#8c2f1b', 20);
  const callouts = [
    [250, 36, 'Задача', 'start', 330, 45, 356, 58],
    [585, 82, 'Анализ', 'start', 565, 90, 508, 105],
    [590, 300, 'Идеи', 'start', 575, 304, 517, 310],
    [300, 410, 'Модель', 'middle', 333, 398, 352, 380],
    [80, 330, 'Испытание', 'start', 130, 330, 208, 320],
    [60, 92, 'Доработка', 'start', 115, 100, 207, 120],
  ];
  callouts.forEach(([x,y,name,anchor,lx,ly,nx,ny]) => {
    p += T(x,y,name,anchor,'#5b3d24',18) + L('M' + lx + ' ' + ly + 'L' + nx + ' ' + ny);
  });
  return frame(p);
}

const draw = [plane, balloon, forces, profiles, balance, wing, propeller, rocket, broom, cycle];

export function diagramSvg(i) {
  return `<figure class="dgm"><figcaption class="dgm-t">${titles[i]}</figcaption><svg viewBox="0 0 720 430" role="img" aria-label="${titles[i]}">${draw[i]()}</svg><figcaption>${captions[i]}</figcaption></figure>`;
}
