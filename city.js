// Мой город: градостроитель в духе эскизов (чернила + акварель на пергаменте). Город один у ученика и растёт вместе с курсом:
// эпоха = сколько блоков курса пройдено (стоянка древних людей → деревня у реки → долина мельниц → мастерская Леонардо →
// город первых автомобилей → город будущего). С новой эпохой поле становится больше, а дома и «сердце города» перерисовываются.
// Постройки открываются эпохой или темой курса (первая постройка за тему — подарок), строятся за шестерёнки и раз в день
// приносят доход (монетки над постройками). Реки, дороги и леса ставятся подряд, мост — только на реку, водяная мельница — у реки.
// Земля — участками 4×4 (миграция 67): свой участок растёт от сердца города, новый покупается за шестерёнки (city_plot_buy),
// у каждого участка своя природа — река, озеро, холмы и горы. Дорога «живая», если связана с сердцем города: постройка работает
// только у живой дороги (как в градостроителях), а на склоне холма строят только у дороги.
// Управление как в градостроителях: карту тянуть и приближать (колёсико, два пальца), постройка-«призрак»
// с ✓ / ✕, перетаскивание. Всё решает сервер: city_state, city_place, city_move, city_sell, city_collect, city_plot_buy.
// Одинаковые клетки рядом срастаются в группы с уровнями (двор → улица → квартал → район и т. п.): больше движения и бонус к доходу.
// Гонка: race_start (миграция 20261112000049) — трасса по дорогам города, машины из гаража (garage.js грузится по требованию).
// City.open(el, { sb, onChange, onEarn, guest, onGarage }) — onChange() после трат и сбора (обновить панель наград); onEarn {memo, brain} — где заработать,
// если шестерёнок не хватает; guest — играет без курса (страница /gorod/): вместо «пройди блок» — «эпохи открываются на курсе».
// Нужны hero.js (окна, звук) и path.js.
(function () {
  const H = () => window.Hero;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const plural = (n, a, b, c) => { n = Math.abs(n) % 100; const d = n % 10; return n > 10 && n < 20 ? c : d === 1 ? a : d > 1 && d < 5 ? b : c; };
  const gear = (s = 18) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="7" stroke-width="3.4" stroke-dasharray="2.6 2.9"/><circle cx="12" cy="12" r="5.4"/><circle cx="12" cy="12" r="2"/></svg>`;
  const rnd = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const f1 = (n) => Math.round(n * 10) / 10;
  const INK = '#4a2c14', INK2 = '#6e4b2c';
  const st = `stroke="${INK}" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round"`;
  const TW = 64, TH = 32;                                   // клетка в изометрии
  const scr = (x, y) => [(x - y) * TW / 2, (x + y) * TH / 2];
  // ---------- детали из мастерских: иконки и цвет качества ----------
  const PART_QUAL = [null,
    { c: '#8c8c8c', n: 'Обычная' }, { c: '#4f8a4a', n: 'Хорошая' }, { c: '#3f6d8a', n: 'Редкая' },
    { c: '#7a4fa3', n: 'Отличная' }, { c: '#c9a227', n: 'Золотая' }];
  const PART_NAME = { wheels: 'Колёса', axle: 'Ось', engine: 'Двигатель', body: 'Кузов' };
  const partStars = (q) => '★'.repeat(q) + '☆'.repeat(5 - q);
  const partIcon = (kind, q, size = 26) => {
    const c = (PART_QUAL[q] || PART_QUAL[1]).c;
    const art = {
      wheels: '<circle cx="12" cy="12" r="7.4" fill="#f6ecd8"/><circle cx="12" cy="12" r="7.4" fill="none" stroke="#4a2c14" stroke-width="2.2"/>'
        + Array.from({ length: 6 }, (_, i) => { const a = (i * Math.PI) / 3; return `<path d="M12 12L${(12 + 5.2 * Math.cos(a)).toFixed(1)} ${(12 + 5.2 * Math.sin(a)).toFixed(1)}" stroke="#4a2c14" stroke-width="1.1"/>`; }).join('')
        + '<circle cx="12" cy="12" r="2" fill="#4a2c14"/>',
      axle: '<path d="M3 12h18" stroke="#4a2c14" stroke-width="3" stroke-linecap="round"/><circle cx="5" cy="12" r="3.2" fill="#e3d2ae" stroke="#4a2c14" stroke-width="1.4"/><circle cx="19" cy="12" r="3.2" fill="#e3d2ae" stroke="#4a2c14" stroke-width="1.4"/>',
      engine: '<rect x="4" y="8" width="13" height="9" rx="2" fill="#d9c4a0" stroke="#4a2c14" stroke-width="1.6"/><path d="M17 10h3v5h-3" fill="none" stroke="#4a2c14" stroke-width="1.4"/><path d="M8 8V5M13 8V5" stroke="#4a2c14" stroke-width="1.4"/>',
      body: '<path d="M3 16l2-5h5l2-3h5l4 6v2H3z" fill="#d9c4a0" stroke="#4a2c14" stroke-width="1.4"/><circle cx="8" cy="17" r="1.6" fill="#4a2c14"/><circle cx="17" cy="17" r="1.6" fill="#4a2c14"/>',
    }[kind] || '';
    return `<svg class="part-ico" viewBox="0 0 24 24" width="${size}" height="${size}" style="--glow:${c}" aria-hidden="true">${art}</svg>`;
  };

  // эпохи: название, цвет земли, размер поля (радиус от центра)
  const ERAS = [
    { name: 'Стоянка древних людей', ground: ['#dcc493', '#d4ba84'], wild: '#c7ad7a', r: 2 },
    { name: 'Деревня у реки', ground: ['#e0cc8a', '#d8c27c'], wild: '#cdb873', r: 3 },
    { name: 'Долина мельниц', ground: ['#c3d197', '#b9c88b'], wild: '#a9bb7f', r: 3 },
    { name: 'Мастерская Леонардо', ground: ['#d9c4a0', '#d0b993'], wild: '#bfae8a', r: 4 },
    { name: 'Город первых автомобилей', ground: ['#d2c6b0', '#c8bba3'], wild: '#b6aa92', r: 4 },
    { name: 'Город будущего', ground: ['#c9dadd', '#bccfd3'], wild: '#a9c0c4', r: 5 },
  ];

  // ---------- Рисование в изометрии: всё строится вокруг центра клетки (0,0) ----------
  const P = (p) => f1(p[0]) + ' ' + f1(p[1]);
  const poly = (pts, fill, extra = '') => `<path d="M${pts.map(P).join('L')}z" fill="${fill}" ${st}${extra}/>`;
  const up = (p, h) => [p[0], p[1] - h];
  const corners = (s, lift = 0, ox = 0, oy = 0) => { const a = 32 * s, b = 16 * s; return { L: [ox - a, oy - lift], B: [ox, oy + b - lift], R: [ox + a, oy - lift], T: [ox, oy - b - lift] }; };
  // коробка: левая стена, правая стена, крыша-площадка
  function box(s, h, l, r, t, lift = 0, ox = 0, oy = 0) {
    const c = corners(s, lift, ox, oy);
    return poly([c.L, c.B, up(c.B, h), up(c.L, h)], l) + poly([c.B, c.R, up(c.R, h), up(c.B, h)], r) + poly([up(c.T, h), up(c.R, h), up(c.B, h), up(c.L, h)], t);
  }
  // четырёхскатная крыша-пирамида над стенами высотой h
  function pyramid(s, h, rh, l, r, lift = 0) {
    const c = corners(s, lift), A = [0, -lift - h - rh];
    return poly([up(c.T, h), up(c.R, h), A], r) + poly([up(c.L, h), up(c.T, h), A], l) + poly([up(c.L, h), up(c.B, h), A], l) + poly([up(c.B, h), up(c.R, h), A], r);
  }
  // двускатная крыша: конёк вдоль левой стены
  function gable(s, h, rh, l, r, back, lift = 0) {
    const c = corners(s, lift), mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const P1 = up(mid(c.L, c.T), h + rh), P2 = up(mid(c.B, c.R), h + rh);
    return poly([P1, P2, up(c.R, h), up(c.T, h)], back) + poly([up(c.L, h), up(c.B, h), P2, P1], l) + poly([up(c.B, h), up(c.R, h), P2], r);
  }
  // прямоугольник на стене: u — доля вдоль стены, v — высота (окна, двери)
  function onWall(side, s, u0, u1, v0, v1, fill, lift = 0) {
    const c = corners(s, lift), [p, q] = side === 'l' ? [c.L, c.B] : [c.B, c.R];
    const at = (u, v) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u - v];
    return poly([at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], fill, ' stroke-width="1"');
  }
  function cyl(rx, h, body, top, lift = 0, ox = 0) {
    const ry = rx / 2;
    return `<path d="M${f1(ox - rx)} ${f1(-lift - h)}L${f1(ox - rx)} ${f1(-lift)}A${rx} ${ry} 0 0 0 ${f1(ox + rx)} ${f1(-lift)}L${f1(ox + rx)} ${f1(-lift - h)}z" fill="${body}" ${st}/>`
      + `<ellipse cx="${f1(ox)}" cy="${f1(-lift - h)}" rx="${rx}" ry="${ry}" fill="${top}" ${st}/>`;
  }
  const flat = (s, fill, extra = '') => { const c = corners(s); return poly([c.L, c.B, c.R, c.T], fill, extra); };
  // колесо со спицами (крутится, если spin)
  const wheel = (cx, cy, r, spokes = 8, fill = '#c9955a', spin = '') => `<g transform="translate(${cx} ${cy})"><g class="${spin}"><circle r="${r}" fill="none" stroke="${INK}" stroke-width="${f1(r * 0.22)}"/><circle r="${f1(r * 0.82)}" fill="none" stroke="${fill}" stroke-width="${f1(r * 0.12)}"/>`
    + Array.from({ length: spokes }, (_, i) => { const a = (i * 2 * Math.PI) / spokes; return `<path d="M0 0L${f1(r * Math.cos(a))} ${f1(r * Math.sin(a))}" stroke="${INK}" stroke-width="1.1"/>`; }).join('')
    + `<circle r="${f1(Math.max(2, r * 0.18))}" fill="${INK}"/></g></g>`;
  const smoke = (x, y, c = '#b8ab95') => `<g class="ct-smoke" transform="translate(${x} ${y})"><circle cx="0" cy="0" r="4" fill="${c}"/><circle cx="3" cy="-8" r="5" fill="${c}"/><circle cx="0" cy="-18" r="6" fill="${c}"/></g>`;
  const flame = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="ct-flame"><path d="M0 0c-7-3-7-11-2-16 0 4 2 5 3 5 0-4 2-7 5-9-1 6 5 8 0 20z" fill="#e0661b" ${st}/><path d="M1 0c-3-2-3-5 0-8 0 2 1 3 2 3 1 2 1 3-2 5z" fill="#ffd36b"/></g></g>`;
  const person = (x, y, c = '#9a3a1b') => `<g transform="translate(${x} ${y})"><path d="M-3 0l1-8h4l1 8" fill="${c}" ${st}/><circle cy="-11" r="3" fill="#e9c9a0" ${st}/></g>`;

  // ---------- Постройки: (эпоха, случайность) → рисунок; у дома и «сердца города» — свой вид в каждой эпохе ----------
  const HOUSE = [
    () => pyramid(0.5, 0, 34, '#c9a25a', '#b08a45') + `<path d="M-6-30l6-6 6 6M0-36v-6" fill="none" stroke="${INK}" stroke-width="1.4"/>` + poly([[-10, 2], [-3, 5], [-6, -9]], '#4a2c14'),
    () => box(0.55, 14, '#dcbf8e', '#c9a877', '#e6cc9c') + pyramid(0.66, 14, 16, '#d4b062', '#bf9a4c') + onWall('l', 0.55, 0.55, 0.8, 0, 9, '#5c3a1c'),
    (r) => box(0.58, 18, '#efe2c4', '#dccaa3', '#f3e8d0') + gable(0.68, 18, 14, r > 0.5 ? '#b45f3d' : '#c0704a', '#a65435', '#9a4f33') + onWall('l', 0.58, 0.2, 0.42, 7, 14, '#8fb2c4') + onWall('r', 0.58, 0.3, 0.55, 0, 11, '#7a4a24'),
    () => box(0.62, 24, '#e0cba2', '#ccb48a', '#ead8b2') + pyramid(0.7, 24, 11, '#c0704a', '#a65d3c') + [0.15, 0.55].map((u) => onWall('l', 0.62, u, u + 0.2, 8, 18, '#8fb2c4')).join('') + onWall('r', 0.62, 0.35, 0.6, 0, 13, '#7a4a24'),
    () => box(0.58, 32, '#c98a66', '#b37552', '#d79a76') + gable(0.64, 32, 9, '#6e5a4e', '#5e4c42', '#57463d') + [6, 18].map((v) => [0.12, 0.55].map((u) => onWall('l', 0.58, u, u + 0.2, v, v + 8, '#f3d27a')).join('')).join('') + box(0.12, 12, '#a8664a', '#8e5038', '#b97a5e', 38, 8, -6) + smoke(8, -62),
    () => box(0.6, 34, '#eef3f4', '#d5e0e4', '#f6fafb') + onWall('l', 0.6, 0.05, 0.95, 10, 26, '#8fc3d6') + onWall('r', 0.6, 0.05, 0.95, 14, 26, '#7ab3c8') + `<path d="M-12-44l10-5 14 7-10 5z" fill="#6f8fa6" ${st}/><path d="M-8-46l14 7" stroke="#cfe0ea" stroke-width=".8"/><circle cx="12" cy="-45" r="5" fill="#a3b47f" ${st}/>`,
  ];
  const HALL = [
    () => [[-20, 6], [18, 6], [0, 16], [0, -6], [-14, -4], [14, -4]].map(([x, y]) => `<path d="M${x - 5} ${y}l2-5 6-1 3 6z" fill="#cbb999" ${st}/>`).join('') + `<path d="M-10 4l20-6M-10-2l20 6" stroke="#6b4420" stroke-width="3.5" stroke-linecap="round"/>` + flame(0, 0, 1.4) + smoke(2, -40) + `<path d="M24-2v-40" stroke="${INK}" stroke-width="3"/><path d="M18-40h12l-2 8h-8z" fill="#b45f3d" ${st}/><circle cx="24" cy="-46" r="4" fill="#e3b341" ${st}/>`,
    () => box(0.78, 18, '#dcbf8e', '#c9a877', '#e6cc9c') + pyramid(0.9, 18, 24, '#d4b062', '#bf9a4c') + onWall('l', 0.78, 0.4, 0.62, 0, 12, '#5c3a1c') + `<path d="M0-42v-16" stroke="${INK}" stroke-width="1.6"/><path d="M0-58h12l-3 4 3 4H0z" fill="#9a3a1b" ${st}/>`,
    () => box(0.8, 22, '#efe2c4', '#dccaa3', '#f3e8d0') + gable(0.9, 22, 14, '#b45f3d', '#a65435', '#9a4f33') + box(0.3, 46, '#e2cfa6', '#cfb88c', '#ead8b2', 0, 0, -2) + pyramid(0.36, 46, 16, '#b45f3d', '#9a4f33') + `<circle cx="-4" cy="-38" r="4.5" fill="#fff8ea" ${st}/><path d="M-4-38v-3M-4-38l2 1" stroke="${INK}" stroke-width=".9"/>`,
    () => box(0.86, 28, '#e0cba2', '#ccb48a', '#ead8b2') + `<path d="M-18-30a18 17 0 0 1 36 0z" fill="#c0704a" ${st}/><path d="M-6-44a8 6 0 0 1 12 0" fill="none" stroke="#e7a37e" stroke-width="2"/><path d="M0-47v-10" stroke="${INK}" stroke-width="1.4"/><circle cx="0" cy="-58" r="2.5" fill="#e3b341" ${st}/>` + [0.1, 0.4, 0.7].map((u) => onWall('l', 0.86, u, u + 0.16, 6, 20, '#8fb2c4')).join('') + onWall('r', 0.86, 0.4, 0.6, 0, 16, '#7a4a24'),
    () => box(0.86, 30, '#c98a66', '#b37552', '#d79a76') + gable(0.92, 30, 10, '#6e5a4e', '#5e4c42', '#57463d') + box(0.3, 64, '#c98a66', '#b37552', '#d79a76', 0, 0, -2) + pyramid(0.36, 64, 14, '#6e5a4e', '#57463d') + `<circle cx="-4" cy="-54" r="6" fill="#fff8ea" ${st}/><path d="M-4-54v-4M-4-54l3 1" stroke="${INK}" stroke-width="1"/>` + [0.1, 0.65].map((u) => onWall('l', 0.86, u, u + 0.2, 8, 20, '#f3d27a')).join(''),
    () => cyl(16, 70, '#dfe9ec', '#f6fafb') + `<path d="M-16-20h32M-16-40h32M-16-60h32" stroke="#7ab3c8" stroke-width="5"/><ellipse cx="0" cy="-48" rx="26" ry="9" fill="none" stroke="#6f8fa6" stroke-width="3"/><path d="M0-78v-16" stroke="${INK}" stroke-width="1.6"/><circle class="ct-blink" cx="0" cy="-96" r="3.5" fill="#e0661b"/>`,
  ];
  const ART = {
    hall: (e) => HALL[e](),
    tree: (e, r) => r > 0.5
      ? `<path d="M0 4v-12" stroke="${INK}" stroke-width="2.2"/><path d="M0-40l-10 14h5l-9 12h28l-9-12h5z" fill="#7f9a6a" ${st}/><path d="M-1-34l-5 9" stroke="#b8c99f" stroke-width="1.2"/>`
      : `<path d="M0 4v-14" stroke="${INK}" stroke-width="2.2"/><path d="M-13-14c-5-10 4-20 13-18 7-7 19 1 15 11 6 6-1 15-9 13-5 6-15 4-16-2-6 0-7-2-3-4z" fill="${r > 0.25 ? '#a9b984' : '#93aa78'}" ${st}/><path d="M-7-24c4-5 9-6 13-4" fill="none" stroke="#e8efd2" stroke-width="2" opacity=".7"/>`,
  };
  const FLOWERBED = () => flat(0.5, '#a3b47f') + [[-8, 0, '#d4804f'], [0, -4, '#e3b341'], [6, 1, '#b85c8a'], [-2, 4, '#e3b341'], [9, -3, '#d4804f']].map(([x, y, c]) => `<path d="M${x} ${y}v-5" stroke="${INK2}" stroke-width=".9"/><circle cx="${x}" cy="${y - 6}" r="2.6" fill="${c}" ${st} stroke-width=".7"/>`).join('');
  Object.assign(ART, {
    fire: () => [[-12, 2], [12, 2], [0, 8], [0, -5]].map(([x, y]) => `<path d="M${x - 5} ${y}l2-5 6-1 3 6z" fill="#cbb999" ${st}/>`).join('') + `<path d="M-8 3l16-5M-8-2l16 5" stroke="#6b4420" stroke-width="3" stroke-linecap="round"/>` + flame(0, 0, 1) + smoke(1, -30),
    well: () => cyl(13, 12, '#c9b79a', '#5f7f8f') + `<ellipse cx="0" cy="-12" rx="9" ry="4" fill="#8fb2c4"/><path d="M-12-12v-26M12-12v-26" stroke="${INK}" stroke-width="2.2"/><path d="M-18-36L0-48l18 12z" fill="#b45f3d" ${st}/><path d="M-12-30h24" stroke="${INK}" stroke-width="1.6"/><path d="M2-30v10" stroke="${INK2}" stroke-width="1"/><rect x="-1" y="-22" width="6" height="5" fill="#a06a33" ${st}/>`,
    stall: () => box(0.55, 12, '#d9b98a', '#c9a877', '#e6cc9c') + `<path d="M-22-14l22 11 22-11-4-12-18 8-18-8z" fill="#fff8ea" ${st}/><path d="M-14-10l-4-11M-4-5l-4-12M6-6l2-13M16-11l2-11" stroke="#9a3a1b" stroke-width="4"/>` + `<circle cx="-8" cy="-3" r="2.5" fill="#e0661b" ${st}/><circle cx="-2" cy="-1" r="2.5" fill="#a3b47f" ${st}/><circle cx="5" cy="-2" r="2.5" fill="#e3b341" ${st}/>`,
    wheelshop: () => box(0.6, 18, '#dcbf8e', '#c9a877', '#e6cc9c') + gable(0.7, 18, 12, '#9b7b4c', '#86683e', '#7a5f38') + onWall('l', 0.6, 0.45, 0.7, 0, 12, '#5c3a1c') + wheel(20, -12, 11, 8) + wheel(-14, 6, 6, 6) + `<path d="M-20 8l-3-14M-8 8l-3-14" stroke="#8a5a2b" stroke-width="2.4"/>`,
    watermill: () => `<path d="M-30 0l30 15 30-15-30-15z" fill="#8fb2c4" stroke="#5f7f8f" stroke-width="1"/><path class="ct-water" d="M-24 2l10 5M-6 10l10 5M8 0l10 5" stroke="#e5f1f6" stroke-width="1.6"/>` + box(0.5, 22, '#ead6ad', '#d9c196', '#f2e2bf', 0, -6, -4) + gable(0.6, 22, 12, '#b45f3d', '#a65435', '#9a4f33', 0) + wheel(18, -12, 15, 10, '#a06a33', 'ct-spin'),
    windmill: () => box(0.4, 34, '#e2cfa6', '#cfb88c', '#ead8b2') + pyramid(0.48, 34, 12, '#b45f3d', '#9a4f33') + onWall('l', 0.4, 0.4, 0.7, 0, 9, '#7a4a24') + `<g transform="translate(-6 -38)"><g class="ct-spin slow">${[0, 90, 180, 270].map((a) => `<g transform="rotate(${a})"><path d="M0 0v-28" stroke="${INK}" stroke-width="1.5"/><path d="M1-6h7v-22H1z" fill="#fff8ea" ${st}/></g>`).join('')}<circle r="2.6" fill="${INK}"/></g></g>`,
    ferris: () => `<path d="M-16 4l16-50 16 50" fill="none" stroke="${INK}" stroke-width="2.6"/><path d="M-10-12h20" stroke="${INK}" stroke-width="1.6"/>` + `<g transform="translate(0 -46)"><g class="ct-spin slow"><circle r="30" fill="none" stroke="${INK}" stroke-width="2"/><circle r="24" fill="none" stroke="#9a3a1b" stroke-width="1.2"/>${Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4, x = f1(30 * Math.cos(a)), y = f1(30 * Math.sin(a)); return `<path d="M0 0L${x} ${y}" stroke="${INK2}" stroke-width="1"/><rect x="${f1(x - 4)}" y="${f1(y - 1)}" width="8" height="7" rx="2" fill="${['#e3b341', '#9a3a1b', '#8fb2c4', '#a3b47f'][i % 4]}" ${st} stroke-width=".9"/>`; }).join('')}<circle r="3" fill="${INK}"/></g></g>`,
    lab: () => cyl(18, 26, '#e2cfa6', '#ead8b2') + `<path d="M-18-26a18 16 0 0 1 36 0z" fill="#8fb2c4" ${st}/><path d="M-2-40l20-14 3 4-19 12z" fill="#6e4b2c" ${st}/><path d="M-12-14h6v-8h-6z" fill="#7a4a24" ${st}/>` + `<circle class="ct-blink" cx="21" cy="-55" r="2" fill="#f3d27a"/>`,
    leonardo: () => box(0.66, 22, '#e8d2a6', '#d6be93', '#f0dcb4') + gable(0.76, 22, 12, '#b45f3d', '#a65435', '#9a4f33') + onWall('l', 0.66, 0.15, 0.4, 0, 14, '#7a4a24') + onWall('l', 0.66, 0.6, 0.85, 8, 16, '#8fb2c4') + `<g class="ct-float"><path d="M4-50c-10-9-22-10-32-5 9 0 16 3 21 9M4-50c10-9 22-10 32-5-9 0-16 3-21 9" fill="#fff8ea" ${st}/><path d="M1-48h6l-3 7z" fill="#a06a33" ${st}/></g>` + wheel(22, -14, 8, 10, '#d9b25a', 'ct-spin'),
    fountain: () => `<ellipse cx="0" cy="0" rx="24" ry="12" fill="#c9b79a" ${st}/><ellipse cx="0" cy="-2" rx="19" ry="9" fill="#8fb2c4" ${st}/>` + cyl(4, 16, '#e2cfa6', '#ead8b2', 2) + `<g class="ct-jet"><path d="M0-20c-6-6-12-4-14 4M0-20c6-6 12-4 14 4M0-20v-10" fill="none" stroke="#bfe0ee" stroke-width="2.2"/></g>`,
    lamp: () => `<circle cx="0" cy="-34" r="9" fill="#f6dc8a" opacity=".45"/><path d="M0 2v-32" stroke="${INK}" stroke-width="2"/><path d="M-5-30h10l-2-7h-6z" fill="#f3d27a" ${st}/>`,
    garage: () => box(0.8, 22, '#c9a98a', '#b39377', '#d6b899') + `<path d="M-24-24l8-10v10l8-10v10l8-10v10l8-10v10" fill="none" stroke="${INK}" stroke-width="1.2"/>` + onWall('l', 0.8, 0.1, 0.45, 0, 14, '#6e5a4e') + [0.6, 0.8].map((u) => onWall('l', 0.8, u, u + 0.12, 8, 15, '#f3d27a')).join('') + box(0.14, 46, '#a8664a', '#8e5038', '#b97a5e', 0, 18, -6) + smoke(18, -62) + `<g transform="translate(-28 12)"><path d="M-10 0h20l-2-6h-4l-3-4h-6l-3 4h-2z" fill="#9a3a1b" ${st}/><circle cx="-5" cy="1" r="2.6" fill="${INK}"/><circle cx="6" cy="1" r="2.6" fill="${INK}"/></g>`,
    solar: () => [[-10, -2], [10, 4]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M0 0v-8" stroke="${INK}" stroke-width="1.6"/><path d="M-12-6l6-12h20l-6 12z" fill="#6f8fa6" ${st}/><path d="M-6-6l6-12M2-6l6-12M-9-12h20" stroke="#cfe0ea" stroke-width=".7"/></g>`).join(''),
    monument: () => box(0.42, 14, '#e2cfa6', '#cfb88c', '#ead8b2') + box(0.3, 8, '#cbb999', '#b5a385', '#d8c8aa', 14) + `<g transform="translate(0 -40)"><g class="ct-spin slow"><circle r="13" fill="#e3b341" stroke="${INK}" stroke-width="5.4" stroke-dasharray="3.4 3.4"/><circle r="10" fill="#e3b341" ${st}/><circle r="3.5" fill="${INK}"/></g></g><path d="M-6-60l6-10 6 10-6-3z" fill="#fff3c4" ${st}/>`,
  });
  // ---------- природа: холмы и горы (приходят с рандомным ландшафтом) ----------
  Object.assign(ART, {
    hill: (e, r) => flat(1, '#b9c88b') + `<path d="M-20 3c3-10 10-15 20-17 9 2 16 7 19 17z" fill="#a9bb7f" stroke="${INK}" stroke-width="1.3"/>`
      + (r > 0.5 ? `<path d="M-6-9l-3 5M5-7l3 4" stroke="#8fa06a" stroke-width="1.3"/><circle cx="9" cy="-10" r="2" fill="#7f9a6a"/>` : `<path d="M-4-11l-2 6" stroke="#8fa06a" stroke-width="1.2"/>`),
    mount: () => flat(1, '#cfc3a8') + `<path d="M-28 3l15-27 8 13 6-10 19 24z" fill="#b6aa92" stroke="${INK}" stroke-width="1.4"/>`
      + `<path d="M-13-24l5 8 4-4" fill="#fff8ea" stroke="${INK}" stroke-width="1"/><path d="M9-21l3 6 3-3" fill="#fff8ea" stroke="${INK}" stroke-width="1"/>`,
    // новые постройки стартового набора
    sawmill: () => box(0.58, 18, '#d8c39a', '#c6ae84', '#e6d3aa') + gable(0.68, 18, 12, '#9b7b4c', '#86683e', '#7a5f38')
      + `<path d="M-18 6h36" stroke="${INK}" stroke-width="2"/><circle cx="14" cy="-2" r="9" fill="none" stroke="${INK}" stroke-width="2"/>`
      + `<g class="ct-spin">${[0, 60, 120, 180, 240, 300].map((a) => `<path d="M14-2L${f1(14 + 8 * Math.cos((a * Math.PI) / 180))} ${f1(-2 + 8 * Math.sin((a * Math.PI) / 180))}" stroke="${INK}" stroke-width="1.2"/>`).join('')}</g>`
      + `<path d="M-16-6l10-4M-16-2l10-4" stroke="#a06a33" stroke-width="3" stroke-linecap="round"/>`,
    garden: (e) => FLOWERBED() + `<path d="M-2 4v-10M6 3v-9" stroke="${INK}" stroke-width="1.4"/><circle cx="-2" cy="-8" r="3" fill="#a3b47f" ${st} stroke-width=".8"/>`,
    smithy: () => box(0.52, 16, '#c9a98a', '#b39377', '#d6b899') + gable(0.62, 16, 10, '#7a5a3c', '#6b4d32', '#5f4429')
      + `<path d="M-8 2h16l-3-6h-10z" fill="#6e5a4e" ${st}/><path d="M-2-6l-2-8h8l-2 8z" fill="#4b3a2e" ${st}/>` + smoke(6, -26),
  });

  // середины сторон клетки: сосед (x+1) — справа внизу, (x-1) — слева вверху, (y+1) — слева внизу, (y-1) — справа вверху
  const SIDES = [[1, 0, [16, 8], [[0, 16], [32, 0]]], [-1, 0, [-16, -8], [[-32, 0], [0, -16]]], [0, 1, [-16, 8], [[-32, 0], [0, 16]]], [0, -1, [16, -8], [[0, -16], [32, 0]]]];
  const wet = (c) => c === 'water' || c === 'bridge';
  ART.road = (e, r, nb = () => null) => {
    const link = SIDES.filter(([dx, dy]) => ['road', 'bridge'].includes(nb(dx, dy)));
    const col = e >= 4 ? '#8e8478' : '#cdb68c', line = e >= 4 ? '#f3e9d2' : '#b59c70';
    return flat(0.42, col, ' stroke-width=".8"') + link.map(([, , m]) => `<path d="M0 0L${m[0]} ${m[1]}" stroke="${INK}" stroke-width="15" stroke-linecap="round" opacity=".55"/><path d="M0 0L${m[0]} ${m[1]}" stroke="${col}" stroke-width="13" stroke-linecap="round"/>`).join('')
      + link.map(([, , m]) => `<path d="M0 0L${m[0]} ${m[1]}" stroke="${line}" stroke-width="1.2" stroke-dasharray="3 4"/>`).join('')
      + (link.length ? '' : `<path d="M-14-1l28 0" stroke="${line}" stroke-width="1.2" stroke-dasharray="3 4"/>`);
  };
  const waterBase = (nb) => flat(1, '#8fb2c4', ' stroke="#6f93a6" stroke-width=".6"')
    + SIDES.filter(([dx, dy]) => !wet(nb(dx, dy))).map(([, , , [a, b]]) => `<path d="M${P(a)}L${P(b)}" stroke="#d9c08a" stroke-width="5" stroke-linecap="round"/><path d="M${P(a)}L${P(b)}" stroke="${INK2}" stroke-width="1" opacity=".7"/>`).join('')
    + `<g class="ct-ripple"><path d="M-14-2q4-3 8 0t8 0M2 6q4-3 8 0t8 0M-8 8q3-2 6 0" fill="none" stroke="#e5f1f6" stroke-width="1.4" stroke-linecap="round"/></g>`;
  ART.water = (e, r, nb = () => null) => waterBase(nb);
  ART.bridge = (e, r, nb = () => null) => {
    // река течёт вдоль x — мост идёт поперёк, вдоль y (и наоборот)
    const alongX = wet(nb(1, 0)) || wet(nb(-1, 0)), s = alongX ? [24, -12] : [24, 12], w = alongX ? [8, 4] : [-8, 4], L = 6;
    const q = (k, m, lift) => [k * s[0] + m * w[0], k * s[1] + m * w[1] - lift];
    const posts = [-1, -0.5, 0, 0.5, 1].map((k) => [-1, 1].map((m) => { const p = q(k, m, L); return `<path d="M${P(p)}v-7" stroke="${INK}" stroke-width="1.6"/>`; }).join('')).join('');
    return waterBase(nb) + poly([q(-1, -1, 0), q(-1, 1, 0), q(-1, 1, L), q(-1, -1, L)], '#7a5530') + poly([q(-1, 1, 0), q(1, 1, 0), q(1, 1, L), q(-1, 1, L)], '#8a6038')
      + poly([q(-1, -1, L), q(1, -1, L), q(1, 1, L), q(-1, 1, L)], '#c49560')
      + [-0.6, -0.2, 0.2, 0.6].map((k) => `<path d="M${P(q(k, -1, L))}L${P(q(k, 1, L))}" stroke="#8a6038" stroke-width="1"/>`).join('')
      + posts + [-1, 1].map((m) => `<path d="M${P(q(-1, m, L + 7))}L${P(q(1, m, L + 7))}" stroke="${INK}" stroke-width="1.8"/>`).join('');
  };
  // ---------- Объединения: поля, леса, клумбы и дома рядом срастаются (g — группа: n клеток, front — передняя клетка, на ней украшения) ----------
  // уровень группы: 1–2 клетки → 0, 3–4 → 1, 5–7 → 2, 8 и больше → 3; бонус к доходу за группу (считает сервер, city_ready)
  const LV = {
    house: ['Двор', 'Улица', 'Квартал', 'Район'], field: ['Поле', 'Большое поле', 'Ферма', 'Угодья'], forest: ['Рощица', 'Лес', 'Чаща', 'Заповедник'],
    flowers: ['Клумбы', 'Сквер', 'Парк', 'Ботанический сад'], tree: ['Деревья', 'Сад', 'Фруктовый сад', 'Большой сад'],
    water: ['Ручей', 'Река', 'Озеро', 'Большая вода'], road: ['Дорожка', 'Дорога', 'Улица', 'Трасса'],
  };
  const BONUS = new Set(['house', 'field', 'forest', 'flowers', 'tree']);
  const lvl = (n) => (n >= 8 ? 3 : n >= 5 ? 2 : n >= 3 ? 1 : 0);
  const lvBonus = (n) => [0, 1, 3, 5][lvl(n)];
  const lvName = (code, n) => (LV[code] ? LV[code][lvl(n)] : code);
  // что появляется на новом уровне (подсказка после стройки)
  const LV_TIP = {
    house: ['', 'между домами пошли прохожие', 'по улице ездят повозки, зажглись фонари', 'на площади играют дети'],
    field: ['', 'на поле стог сена и корова', 'пришли пугало и пахарь', 'ещё одно стадо'],
    forest: ['', 'над лесом летают птицы', 'в чаще бродит олень', 'в заповеднике поселился лесник'],
    flowers: ['', 'прилетели бабочки, поставили скамейку', 'в парке беседка и гуляют люди', 'забил фонтан'],
    tree: ['', 'на деревьях поспели яблоки, прилетели птицы', 'над садом жужжат пчёлы', 'пришёл садовник'],
    water: ['', 'по реке плавают утки', 'по озеру ходит лодка', 'из воды выпрыгивает рыба'],
    road: ['', 'по дороге поехали повозки', 'движение стало оживлённее', 'по трассе мчатся машины'],
  };
  const diamond = (fill, k = 1, extra = '') => { const c = corners(k); return `<path d="M${[c.L, c.B, c.R, c.T].map(P).join('L')}z" fill="${fill}"${extra}/>`; };
  const along = (a, b, u, k = 0.93) => [(a[0] + (b[0] - a[0]) * u) * k, (a[1] + (b[1] - a[1]) * u) * k];
  // забор по краям группы (стороны без соседа того же вида)
  const fence = (sides, col = '#8a5a2b') => sides.map(([, , , [a, b]]) => [0, 0.25, 0.5, 0.75, 1].map((u) => `<path d="M${P(along(a, b, u))}v-6" stroke="${INK}" stroke-width="1.5"/>`).join('')
    + `<path d="M${P(up(along(a, b, 0), 4))}L${P(up(along(a, b, 1), 4))}" stroke="${col}" stroke-width="1.6"/>`).join('');
  const hay = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-9 0c-1-9 3-14 9-14s10 5 9 14z" fill="#e3b341" ${st}/><path d="M-5-5c2-4 6-6 9-5M-7-1h14" fill="none" stroke="#b08a2e" stroke-width="1"/></g>`;
  const scarecrow = (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 2v-24M-9-16h18" stroke="${INK}" stroke-width="1.8"/><path d="M-5-16l2 8h6l2-8z" fill="#9a3a1b" ${st}/><circle cy="-25" r="4" fill="#e9c9a0" ${st}/><path d="M-7-28h14l-7-6z" fill="#a06a33" ${st}/></g>`;
  const bench = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-8 0v-5M8 0v-5M-10-5h20" stroke="${INK}" stroke-width="1.6"/><path d="M-10-5l2-5h16l2 5" fill="#a06a33" ${st}/></g>`;
  const gazebo = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-10 2v-16M10 2v-16M-4 4v-16M4 0v-16" stroke="${INK}" stroke-width="1.5"/><path d="M-14-14l14-12 14 12z" fill="#fff8ea" ${st}/><path d="M0-26v-5" stroke="${INK}" stroke-width="1.4"/></g>`;
  ART.field = (e, r, nb = () => null, g) => {
    const big = SIDES.some(([dx, dy]) => nb(dx, dy) === 'field'), c = corners(big ? 1 : 0.82), lerp = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
    const rows = big ? [0.1, 0.3, 0.5, 0.7, 0.9] : [0.2, 0.4, 0.6, 0.8];
    return (big ? diamond('#e9cf7a') : flat(0.82, '#e9cf7a')) + rows.map((u) => { const a = lerp(c.L, c.T, u), b = lerp(c.B, c.R, u); return `<path d="M${P(a)}L${P(b)}" stroke="#b08a2e" stroke-width="1.3"/><path d="M${P(lerp(a, b, 0.3))}l1-6M${P(lerp(a, b, 0.7))}l1-6" stroke="#8a6d1f" stroke-width="1.2"/>`; }).join('')
      + (big ? fence(SIDES.filter(([dx, dy]) => nb(dx, dy) !== 'field')) : '')
      + (g && g.front ? (g.n >= 3 ? hay(-9, 3) : '') + (g.n >= 5 ? scarecrow(13, -1) : '') + (g.n >= 8 ? hay(2, 10) : '') : '');
  };
  ART.forest = (e, r, nb = () => null, g) => {
    const link = SIDES.filter(([dx, dy]) => nb(dx, dy) === 'forest');
    return (link.length ? diamond('#93aa78', 1, ' opacity=".55"') : '')
      + [...link.map(([, , m], i) => [m[0] * 0.72, m[1] * 0.72 - 2, 0.15 + i * 0.2]), [-14, -4, 0.8], [12, -6, 0.3], [0, 2, 0.6], [-4, -10, 0.1], [16, 6, 0.9]]
        .sort((a, b) => a[1] - b[1]).map(([x, y, k]) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(.72)">${ART.tree(e, (k + r) % 1)}</g>`).join('')
      + (g && g.front && g.n >= 4 ? `<g transform="translate(-20 10)"><path d="M-3 0v-4M3 0v-4" stroke="${INK}" stroke-width="1.4"/><path d="M-7-4c0-6 14-6 14 0z" fill="#c0704a" ${st}/><circle cx="-2" cy="-6" r="1.2" fill="#fff8ea"/><circle cx="3" cy="-5" r="1" fill="#fff8ea"/></g>` : '');
  };
  ART.flowers = (e, r, nb = () => null, g) => {
    const link = SIDES.filter(([dx, dy]) => nb(dx, dy) === 'flowers');
    if (!link.length) return FLOWERBED();
    return diamond('#a3b47f') + SIDES.filter(([dx, dy]) => nb(dx, dy) !== 'flowers').map(([, , , [a, b]]) => `<path d="M${P(along(a, b, 0.05, 0.9))}L${P(along(a, b, 0.95, 0.9))}" stroke="#5f7a4a" stroke-width="5" stroke-linecap="round"/><path d="M${P(up(along(a, b, 0.05, 0.9), 1.5))}L${P(up(along(a, b, 0.95, 0.9), 1.5))}" stroke="#7f9a6a" stroke-width="2.4" stroke-linecap="round"/>`).join('')
      + link.map(([, , m]) => `<path d="M0 0L${m[0]} ${m[1]}" stroke="#e8dcc0" stroke-width="7" stroke-linecap="round"/>`).join('') + `<circle r="5" fill="#e8dcc0"/>`
      + [[-12, -2, '#d4804f'], [12, -3, '#e3b341'], [-4, 7, '#b85c8a'], [6, 7, '#d4804f'], [2, -8, '#b85c8a']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="${c}" ${st} stroke-width=".6"/>`).join('')
      + (g && g.front ? (g.n >= 3 ? bench(-12, 4) : '') + (g.n >= 5 ? gazebo(10, -2) : '') : '');
  };
  // дома рядом — квартал: мощёный двор между домами
  const yard = (nb) => SIDES.filter(([dx, dy]) => nb(dx, dy) === 'house').map(([, , m]) => `<path d="M0 2L${m[0]} ${m[1] + 2}" stroke="#a89878" stroke-width="16" stroke-linecap="round"/><path d="M0 2L${m[0]} ${m[1] + 2}" stroke="#d8c9a6" stroke-width="13" stroke-linecap="round" stroke-dasharray="4 2"/>`).join('');
  ART.house = (e, r, nb = () => null) => yard(nb) + HOUSE[e](r);

  // жители бродят у домов (оживляет город)
  const walkers = (n, r) => Array.from({ length: n }, (_, i) => `<g class="ct-walk" style="--d:${(r() * 6).toFixed(1)}s;--x:${Math.round(r() * 24 - 12)}px">${person(Math.round(r() * 20 - 10), Math.round(r() * 8 + 6), ['#9a3a1b', '#5f7f8f', '#7f9a6a', '#a06a33'][i % 4])}</g>`).join('');
  // ---------- Жизнь в группах: чем больше одинаковых клеток рядом, тем больше движения ----------
  // Движение — только transform (CSS-переменные --ax/--ay → --bx/--by), каждое — маленький элемент; всего не больше LIFE_MAX на город.
  const MOBILE = typeof matchMedia === 'function' && matchMedia('(max-width:600px)').matches;
  const LIFE_MAX = MOBILE ? 24 : 70;
  const way = (a, b, dur, delay, body, cls = 'ct-way') => `<g class="${cls}" style="--ax:${f1(a[0])}px;--ay:${f1(a[1])}px;--bx:${f1(b[0])}px;--by:${f1(b[1])}px;animation-duration:${f1(dur)}s;animation-delay:-${f1(delay)}s">${body}</g>`;
  // повозка (до эпохи 3) или машинка в изометрии, нос — вправо-вниз (flip — влево)
  const cart = (era, col, flip) => `<g transform="scale(${flip ? -1 : 1} 1)">` + (era >= 3
    ? `<ellipse cy="2" rx="9" ry="3.5" fill="#000" opacity=".18"/><path d="M-8-1l8 4 8-4v-4l-8-4-8 4z" fill="${col}" stroke="${INK}" stroke-width=".9"/><path d="M-4-6l4 2 5-2.5-4-2z" fill="#cfe3ea" stroke="${INK}" stroke-width=".7"/><circle cx="-4" cy="1.5" r="1.8" fill="${INK}"/><circle cx="5" cy="1.5" r="1.8" fill="${INK}"/>`
    : `<ellipse cy="2" rx="9" ry="3" fill="#000" opacity=".15"/><path d="M-9-3l7 3.5 7-3.5v-3l-7-3.5-7 3.5z" fill="#b08a55" stroke="${INK}" stroke-width=".9"/><circle cx="-5" cy="1" r="2.6" fill="none" stroke="${INK}" stroke-width="1.2"/><circle cx="3" cy="1" r="2.6" fill="none" stroke="${INK}" stroke-width="1.2"/><path d="M5-4l4-1" stroke="${INK}" stroke-width="1"/><path d="M8-9l3 1v5h-3zM9-11a2 2 0 1 1 3 0" fill="#8a6038" stroke="${INK}" stroke-width=".8"/>`) + '</g>';
  const bird = (c = INK) => `<path class="ct-flap" d="M-5-1q2.5-3 5 0 2.5-3 5 0" fill="none" stroke="${c}" stroke-width="1.2" stroke-linecap="round"/>`;
  const butterfly = (c) => `<g class="ct-flap"><path d="M0 0c-3-4-6-1-4 1 1 1 3 0 4-1zM0 0c3-4 6-1 4 1-1 1-3 0-4-1z" fill="${c}" stroke="${INK}" stroke-width=".5"/></g>`;
  const cow = (x, y, flip) => `<g transform="translate(${x} ${y}) scale(${flip ? -1 : 1} 1)"><g class="ct-nod"><path d="M-7-4h11v-6h-11z" fill="#f4efe4" stroke="${INK}" stroke-width=".9"/><path d="M-4-10h3v3h-3zM1-7h3v3H1z" fill="#3a2a20"/><path d="M4-9l4-1 1 4-4 1z" fill="#f4efe4" stroke="${INK}" stroke-width=".9"/><path d="M-6-4v4M-3-4v4M1-4v4M3-4v4" stroke="${INK}" stroke-width="1"/></g></g>`;
  const deer = (c = '#a06a33') => `<path d="M-5-5h8v-4h-8zM3-9l3-5 2 1-2 4" fill="${c}" stroke="${INK}" stroke-width=".8"/><path d="M6-14l-1-3M6-14l2-2M7-15l2-1" stroke="${INK}" stroke-width=".8"/><path d="M-4-5v4M-1-5v4M1-5v4M3-5v4" stroke="${INK}" stroke-width=".9"/>`;
  const horse = `<path d="M-7-6h10v-4h-10zM3-10l3-4 3 1-2 4z" fill="#6e4b2c" stroke="${INK}" stroke-width=".8"/><path d="M-6-6v5M-3-6v5M0-6v5M2-6v5" stroke="${INK}" stroke-width="1"/><path d="M-7-8l-6 5h-4" fill="none" stroke="${INK}" stroke-width="1"/><path d="M-19-5l2 4h4l1-4z" fill="#a06a33" stroke="${INK}" stroke-width=".7"/>`;
  const duck = `<path d="M-3 0h6q1-3-2-3l1-2q-2-1-3 1-3 0-2 4z" fill="#f4efe4" stroke="${INK}" stroke-width=".7"/><path d="M2-5l2 .5-2 .5" fill="#e0661b"/>`;
  const boat = `<path d="M-9 0h18l-3 4H-6z" fill="#8a6038" stroke="${INK}" stroke-width=".9"/><path d="M0 0v-16" stroke="${INK}" stroke-width="1"/><path d="M1-15l8 12H1z" fill="#fff8ea" stroke="${INK}" stroke-width=".8"/>`;
  const fish = `<g class="ct-jump"><path d="M-4 0q4-4 8 0-4 4-8 0zM-4 0l-3-2v4z" fill="#d4804f" stroke="${INK}" stroke-width=".6"/></g>`;
  const bee = `<g class="ct-flap"><ellipse rx="2" ry="1.4" fill="#e3b341" stroke="${INK}" stroke-width=".5"/><path d="M-1-1l1 2" stroke="${INK}" stroke-width=".6"/></g>`;
  const ball = `<g class="ct-bounce"><circle cy="-3" r="2.2" fill="#c0392b" stroke="${INK}" stroke-width=".7"/></g>`;
  const hut = `<g transform="translate(-14 -2)"><path d="M-8 0v-8h16v8z" fill="#a06a33" stroke="${INK}" stroke-width=".9"/><path d="M-10-8l10-8 10 8z" fill="#7a5530" stroke="${INK}" stroke-width=".9"/><path d="M-2 0v-5h4v5" fill="#4a2c14"/></g>` + smoke(-8, -22);
  const apples = (r) => [[-6, -20], [4, -24], [8, -16], [-2, -14]].filter(() => r() > 0.25).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#c0392b" stroke="${INK}" stroke-width=".5"/>`).join('');
  const lampPost = (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 0v-18" stroke="${INK}" stroke-width="1.3"/><circle class="ct-glow" cy="-19" r="6" fill="#f6dc8a" opacity=".4"/><circle cy="-19" r="2.6" fill="#f3d27a" stroke="${INK}" stroke-width=".7"/></g>`;
  const TONE = ['#9a3a1b', '#5f7f8f', '#7f9a6a', '#a06a33', '#7b4aa0', '#2f6fb0'];
  // клетка в группе: L — уровень, links — соседи той же группы (SIDES), front — передняя клетка группы, take() — бюджет живых элементов
  function life(code, era, L, links, front, r, take, nb) {
    let o = '';
    const pos = links.filter(([dx, dy]) => dx + dy > 0); // каждая связь между клетками — один раз
    const tone = () => TONE[Math.floor(r() * TONE.length)];
    if (code === 'house' && L >= 1) {
      for (const [, , m] of pos.slice(0, 2)) if (take()) o += way([0, 6], [m[0], m[1] + 6], 5 + r() * 4, r() * 8, person(0, 0, tone()));
      if (L >= 2 && front) o += lampPost(-22, 4) + lampPost(22, 4);
      if (L >= 2 && pos.length && r() < 0.6 && take()) { const m = pos[0][2]; o += way([0, 8], [m[0], m[1] + 8], 7 + r() * 3, r() * 9, cart(era, tone(), m[0] < 0)); }
      if (L >= 3 && front && take()) o += `<g transform="translate(-12 12)">${ball}</g>${person(-18, 14, '#e0661b')}${person(-6, 15, '#2f6fb0')}`;
    } else if (code === 'road' && L >= 1) {
      const rl = SIDES.filter(([dx, dy]) => ['road', 'bridge'].includes(nb(dx, dy)));
      if (rl.length && (L >= 2 || r() < 0.6)) for (let i = 0; i < (L >= 3 && r() < 0.4 ? 2 : 1); i++) {
        if (!take()) break;
        const A = rl[Math.floor(r() * rl.length)][2], B = rl.length > 1 ? rl.find((q) => q[2] !== A)[2] : null;
        o += B ? way(A, B, 3 + r() * 2, r() * 5, cart(era, tone(), B[0] - A[0] < 0), 'ct-pass ct-traffic') : way([0, 0], A, 4 + r() * 2, r() * 5, cart(era, tone(), A[0] < 0), 'ct-way ct-traffic');
      }
    } else if (code === 'forest') {
      if (L >= 1 && front && take()) o += way([-40, -40], [40, -64], 9, r() * 9, bird(), 'ct-pass') + way([-30, -54], [44, -48], 11, r() * 11, bird(), 'ct-pass');
      if (L >= 2 && pos.length && r() < 0.5 && take()) { const m = pos[0][2]; o += way([-m[0] * 0.3, 8], [m[0], m[1] + 8], 8, r() * 8, deer()); }
      if (L >= 3 && front && take()) o += hut;
    } else if (code === 'field') {
      if (L >= 1 && front) o += cow(-16, 0, r() < 0.5);
      if (L >= 2 && front && take()) o += way([-18, -6], [10, 8], 7, r() * 7, era >= 4 ? cart(era, '#c0392b', false) : horse);
      if (L >= 3 && !front && r() < 0.35) o += cow(6, 6, r() < 0.5);
    } else if (code === 'flowers' && L >= 1) {
      if ((front || r() < 0.3) && take()) o += way([-10, -6], [10, -18], 4 + r() * 3, r() * 4, butterfly(['#e3b341', '#b85c8a', '#8fb2c4'][Math.floor(r() * 3)]));
      if (L >= 2 && pos.length && r() < 0.5 && take()) { const m = pos[0][2]; o += way([0, 4], [m[0], m[1] + 4], 8, r() * 8, person(0, 0, tone())); }
      if (L >= 3 && front && take()) o += `<g transform="translate(14 8) scale(.55)">${ART.fountain()}</g>`;
    } else if (code === 'tree' && L >= 1) {
      o += apples(r);
      if (front && take()) o += way([-30, -46], [30, -58], 8, r() * 8, bird(), 'ct-pass');
      if (L >= 2 && r() < 0.5 && take()) o += way([-6, -26], [8, -32], 2 + r(), r() * 2, bee);
      if (L >= 3 && front && take()) o += way([-14, 10], [14, 4], 9, r() * 9, person(0, 0, '#3f6a32'));
    } else if (code === 'water' && L >= 1) {
      if (r() < 0.5 && take()) o += way([-10, 0], [8, 4], 6 + r() * 4, r() * 8, duck);
      if (L >= 2 && front && take()) { const m = (pos[0] || links[0] || [0, 0, [12, 6]])[2]; o += way([-m[0] * 0.5, -m[1] * 0.5], [m[0], m[1]], 12, r() * 12, boat); }
      if (L >= 3 && r() < 0.35 && take()) o += `<g transform="translate(${Math.round(r() * 16 - 8)} 2)">${fish}</g>`;
    }
    return o;
  }
  const FLAT = new Set(['road', 'water', 'bridge', 'field', 'flowers']);           // лежат на земле — рисуются первыми
  const PAINT = new Set(['road', 'water', 'forest', 'tree', 'flowers', 'lamp', 'field']);  // ставятся подряд: нажал — построил
  const CATS = [['home', 'Дома', ['house', 'well', 'fire']], ['work', 'Работа', ['field', 'stall', 'wheelshop', 'sawmill', 'smithy', 'watermill', 'windmill', 'lab', 'leonardo', 'garage', 'solar']],
    ['nature', 'Природа', ['tree', 'forest', 'water', 'flowers', 'garden']], ['road', 'Дороги', ['road', 'bridge', 'lamp']], ['wonder', 'Чудеса', ['ferris', 'fountain', 'monument']]];
  const NEED = { on_water: 'Ставится только на реку', water_adj: 'Строится у реки' };

  const CSS = `
.city{font-family:"PT Serif",Georgia,serif;color:var(--ink,#3a2313)}
.city-next{display:flex;gap:10px;align-items:center;margin:0 0 10px;padding:9px 14px;border:1.5px dashed var(--sanguine,#9a3a1b);border-radius:6px;font-size:14.5px;background:rgba(255,248,230,.4)}
/* первый вечер: шаги с наградами */
.cw-start{margin:0 0 10px;padding:10px 12px 8px;border:1.5px solid rgba(154,58,27,.45);border-radius:8px;background:linear-gradient(180deg,rgba(255,250,236,.92),rgba(246,232,203,.85))}
.cw-start-h{display:flex;gap:10px;align-items:baseline;justify-content:space-between;font:700 14px "PT Serif",Georgia,serif;color:var(--sanguine,#9a3a1b);margin-bottom:6px}
.cw-start-h b{font:600 12.5px Manrope,Arial,sans-serif;color:var(--ink-soft,#6e4b2c)}
.cw-step{display:flex;align-items:center;gap:8px;padding:3px 0;font-size:13.5px;color:var(--ink,#3a2313)}
.cw-step span{flex:1}
.cw-step i{flex:none;width:19px;height:19px;border-radius:50%;border:1.5px solid rgba(154,58,27,.55);display:grid;place-items:center;font:700 11px Manrope,Arial,sans-serif;font-style:normal;color:var(--sanguine,#9a3a1b)}
.cw-step.done{opacity:.55}.cw-step.done i{background:#7eaa62;border-color:#3f6a32;color:#fff}
.cw-step.ok i{border-color:#3f6a32;color:#3f6a32}
.cw-step button{flex:none;font:700 12.5px Manrope,Arial,sans-serif;color:#fff;background:var(--sanguine,#9a3a1b);border:0;border-radius:14px;padding:5px 11px;cursor:pointer}
.cw-step button[disabled]{background:rgba(74,44,20,.16);color:rgba(58,35,19,.5);cursor:default}
.cw-step.ok button{box-shadow:0 0 0 2px rgba(154,58,27,.18);animation:cwPulse 1.6s ease-in-out infinite}
@keyframes cwPulse{50%{box-shadow:0 0 0 5px rgba(154,58,27,.12)}}
/* палитра всегда внизу экрана, чтобы выбирать постройку и видеть город одновременно */
.city-tools{position:sticky;bottom:0;z-index:6;background:linear-gradient(180deg,rgba(246,234,208,0),rgba(246,234,208,.96) 22%);padding-top:6px}
.city-next b{color:var(--sanguine,#9a3a1b)}
.city-next .bar{flex:0 0 120px;height:8px;border-radius:4px;background:rgba(74,44,20,.14);overflow:hidden}.city-next .bar i{display:block;height:100%;background:linear-gradient(90deg,#c9a227,#e0661b);width:var(--p)}
.city-wrap{position:relative;contain:layout paint;isolation:isolate;height:min(64vh,620px);min-height:360px;border:1.5px solid var(--line,rgba(74,44,20,.3));border-bottom-width:4px;border-radius:10px;overflow:hidden;background:radial-gradient(ellipse at 50% 45%,#fbf1dc 0,#ead8b0 75%);touch-action:none;user-select:none;-webkit-user-select:none}
.city-wrap>svg{position:absolute;inset:0;width:100%;height:100%;cursor:grab;will-change:transform;contain:strict}

.city-wrap>svg #cwView{will-change:transform}
.city-card .ct-th *{animation:none!important}
.city-wrap.panning>svg{cursor:grabbing}
.city-wrap.panning svg *,.city-wrap.off svg *{animation-play-state:paused!important}
.cw-fly svg,.cw-chip svg{display:block}
.cw-hud{position:absolute;top:10px;left:10px;right:10px;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;pointer-events:none;z-index:3}
.cw-chip{display:flex;align-items:center;gap:7px;padding:6px 12px 6px 7px;border-radius:22px;background:rgba(255,250,238,.94);border:1.5px solid rgba(74,44,20,.3);box-shadow:0 3px 0 rgba(74,44,20,.18);font-size:13px;pointer-events:auto}
.cw-chip b{font:700 20px/1 "Cormorant Garamond",Georgia,serif}
.cw-chip .i{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:#fff3cf;border:1.5px solid #c9a227;font-size:15px;color:#8a6d1f}
.cw-era small{display:block;color:var(--ink-soft,#6e4b2c);font-size:11.5px;line-height:1.1}.cw-era b{font-size:17px}
.cw-left{display:flex;flex-direction:column;gap:6px;align-items:flex-start;min-width:0}
.cw-top{display:flex;gap:6px;align-items:stretch}
.cw-actions{display:flex;flex-direction:column;gap:6px;align-items:flex-start}
.cw-gears.bump{animation:cwBump .45s}@keyframes cwBump{40%{transform:scale(1.18)}}
.cw-side{position:absolute;right:10px;bottom:12px;display:grid;gap:8px;z-index:3}
.cw-side button{width:44px;height:44px;border-radius:50%;border:1.5px solid rgba(74,44,20,.35);background:#fffaf0;font:700 22px/1 Georgia,serif;color:var(--ink,#3a2313);cursor:pointer;box-shadow:0 3px 0 rgba(74,44,20,.25)}
.cw-side button:active{transform:translateY(2px);box-shadow:0 1px 0 rgba(74,44,20,.25)}
.cw-land{pointer-events:auto;display:flex;align-items:center;gap:6px;padding:7px 12px;border-radius:20px;border:1.5px solid #5d8a48;background:#eef6e6;color:#2f5f2a;font:700 13px "PT Serif",Georgia,serif;cursor:pointer;box-shadow:0 3px 0 rgba(47,95,42,.25)}
.cw-part{pointer-events:auto;display:flex;align-items:center;gap:6px;padding:7px 12px;border-radius:20px;border:1.5px solid #8a6d1f;background:#fff3cf;color:#6b4a17;font:700 13px "PT Serif",Georgia,serif;cursor:pointer;box-shadow:0 3px 0 rgba(138,109,31,.22)}
.cw-job{pointer-events:auto;display:flex;align-items:center;gap:6px;padding:7px 12px;border-radius:20px;border:1.5px solid #3f6d8a;background:#eaf2f8;color:#2f4f66;font:700 13px "PT Serif",Georgia,serif;cursor:pointer;box-shadow:0 3px 0 rgba(47,79,102,.22);white-space:nowrap}
.cw-job[hidden]{display:none}
.cw-job b{font:700 16px/1 "Cormorant Garamond",Georgia,serif}
.cj-list{display:grid;gap:8px;max-height:58vh;overflow:auto;margin:8px 0}
.cj-row{display:grid;grid-template-columns:34px 1fr auto;align-items:center;gap:9px;padding:8px 10px;border:1.5px solid rgba(74,44,20,.22);border-radius:10px;background:rgba(255,252,242,.95);text-align:left}
.cj-ic{display:grid;place-items:center;width:32px;height:32px;border-radius:9px;background:#fff3cf;border:1.5px solid rgba(138,109,31,.5);font-size:17px}
.cj-nm b{display:block;font:700 16px/1.1 "Cormorant Garamond",Georgia,serif;color:#3a2313}
.cj-nm small{display:block;font-size:12px;color:#6e4b2c;line-height:1.3}
.cj-ctl{display:flex;align-items:center;gap:6px}
.cj-ctl button{width:30px;height:30px;border-radius:50%;border:1.5px solid rgba(74,44,20,.35);background:#fffaf0;color:#3a2313;font:700 18px/1 "PT Serif",Georgia,serif;cursor:pointer}
.cj-ctl button:disabled{opacity:.35;cursor:default}
.cj-ctl b{min-width:34px;text-align:center;font:700 15px "PT Serif",Georgia,serif}
.cj-head{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:baseline;justify-content:space-between;font-size:13px;color:#6e4b2c;margin:0 0 4px}
.cj-head b{font:700 22px "Cormorant Garamond",Georgia,serif;color:#3a2313}
.city-panel{max-width:560px;width:100%}
.cp-tabs{display:flex;gap:6px;margin:2px 0 10px;flex-wrap:wrap}
.cp-tabs button{padding:6px 10px;border:1.5px solid rgba(74,44,20,.25);border-radius:9px;background:rgba(255,252,242,.9);color:#5a3a20;font:700 12.5px "PT Serif",Georgia,serif;cursor:pointer}
.cp-tabs button.on{background:#3a2313;border-color:#3a2313;color:#fff8ea}
.cp-sum{display:flex;align-items:baseline;gap:8px;margin:2px 0 8px}
.cp-sum b{font:700 34px/1 "Cormorant Garamond",Georgia,serif;color:#3a2313}
.cp-sum span{font-size:12.5px;color:#6e4b2c}
.cp-brows{display:grid;gap:3px;margin:0 0 6px}
.cp-brow{display:flex;justify-content:space-between;gap:10px;padding:5px 8px;border-radius:6px;background:rgba(255,252,242,.65);font-size:13px;color:#4a2c14}
.cp-brow b{color:#2f5f2a}
.cp-brow.total{border-top:1.5px dashed rgba(74,44,20,.3);border-radius:0;background:none;font-weight:700}
.cp-brow .bl{display:inline-flex;align-items:center;gap:6px}
.cp-brow .bl i{display:inline-block;width:18px;text-align:center;font-style:normal}
.cp-needs{margin-top:10px;padding-top:8px;border-top:1.5px dashed rgba(74,44,20,.25)}
.cp-needs h4{margin:0 0 6px;font:700 17px "Cormorant Garamond",Georgia,serif;color:#3a2313}
.cp-need{display:grid;grid-template-columns:22px 66px 1fr 30px;align-items:center;gap:6px;font-size:12.5px;color:#4a2c14;margin:4px 0}
.cp-need .ni{text-align:center}
.cp-need .nl{white-space:nowrap}
.cp-need i{display:block;height:9px;border-radius:6px;background:rgba(74,44,20,.12);overflow:hidden}
.cp-need i b{display:block;height:100%;border-radius:6px;background:linear-gradient(90deg,#8fae6b,#3f6a32)}
.cp-need em{font-style:normal;text-align:right;color:#6e4b2c;font-size:11px}
.cp-link{border:0;background:none;padding:0;color:#9a3a1b;font:700 12.5px "PT Serif",Georgia,serif;cursor:pointer;text-decoration:underline}
.cp-contracts{display:grid;gap:7px;margin:6px 0}
.cp-more{display:grid;gap:7px;margin:6px 0}
.cp-more button{display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:10px 12px;border:1.5px solid rgba(74,44,20,.24);border-radius:10px;background:rgba(255,252,242,.95);color:#3a2313;text-align:left;cursor:pointer}
.cp-more button:disabled{opacity:.5;cursor:default}
.cp-more b{font:700 17px "Cormorant Garamond",Georgia,serif}
.cp-more small{font-size:12px;color:#6e4b2c}
.cp-contract{display:grid;grid-template-columns:40px 1fr auto;align-items:center;gap:9px;padding:8px 10px;border:1.5px solid rgba(74,44,20,.22);border-radius:10px;background:rgba(255,252,242,.95)}
.cp-contract.done{opacity:.55}
.cp-contract .ci{display:grid;place-items:center;width:38px;height:38px;border-radius:9px;background:#fff3cf;border:1.5px solid rgba(138,109,31,.45)}
.cp-contract .cn b{display:block;font:700 15px/1.15 "Cormorant Garamond",Georgia,serif;color:#3a2313}
.cp-contract .cn small{display:block;font-size:11.5px;color:#6e4b2c;line-height:1.3}
.cp-contract .cr{display:flex;flex-direction:column;align-items:flex-end;gap:4px}
.cp-contract .cr b{font:700 16px "Cormorant Garamond",Georgia,serif;color:#8a6d1f}
.cp-contract .cr em{font-style:normal;font-size:11px;color:#6e4b2c}
.cp-contract .cr button{padding:5px 10px;border-radius:8px;border:1.5px solid #3f6a32;background:#eef6e6;color:#2f5f2a;font:700 12px "PT Serif",Georgia,serif;cursor:pointer}
.cp-contract .cr button:disabled{opacity:.4;cursor:default}
.pt-sell{width:22px;height:22px;border-radius:50%;border:1.5px solid #8a6d1f;background:#fff3cf;color:#6b4a17;font:700 11px/1 "PT Serif",Georgia,serif;cursor:pointer;margin-left:4px}
.cw-zone{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:9px;background:rgba(63,109,138,.14);border:1px solid rgba(63,109,138,.45);color:#2f4f66;font:700 10.5px "PT Serif",Georgia,serif;vertical-align:1px}
.cw-zone.home{background:rgba(63,106,50,.12);border-color:rgba(63,106,50,.4);color:#2f5f2a}
.city-card .zn{position:absolute;left:6px;top:6px;padding:1px 6px;border-radius:8px;background:rgba(63,109,138,.9);color:#fff;font:700 10px "PT Serif",Georgia,serif}
.cw-part[hidden]{display:none}
.pt-list{display:grid;gap:6px;margin:10px 0}
.pt-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;padding:8px 12px;border:1px solid rgba(58,35,19,.22);border-radius:8px;background:rgba(255,248,230,.55);text-align:left}
.pt-row b{min-width:96px;font:700 15px "PT Serif",Georgia,serif}
.pt-row span{font-size:14px;color:#5a3414}
.pt-row .pt-empty{color:#9a8a70}
.pt-item{display:inline-flex;align-items:center;gap:6px;margin:0 8px 6px 0}
.pt-del{width:24px;height:24px;border-radius:50%;border:1px solid rgba(154,58,27,.5);background:rgba(154,58,27,.08);color:#9a3a1b;font:700 12px/1 Manrope,Arial,sans-serif;cursor:pointer}
.pt-del:hover{background:rgba(154,58,27,.18)}
.pt-row .pt-q{color:var(--q,#5a3414);font-weight:700}
.part-ico{display:inline-block;vertical-align:middle;filter:drop-shadow(0 0 4px var(--glow)) drop-shadow(0 0 1px var(--glow))}
.pt-q .part-ico{margin-right:5px}
.ct-partbub{cursor:pointer}
.ct-part-pulse{animation:partPulse 2.2s ease-in-out infinite}
@keyframes partPulse{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
.pt-note{font-size:13px;color:#8a6d1f;margin:4px 0 0}
.cw-tip{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);max-width:calc(100% - 90px);padding:8px 14px;border-radius:18px;background:rgba(58,35,19,.9);color:#fff6e6;font-size:13.5px;line-height:1.35;text-align:center;z-index:3;pointer-events:none}
.cw-act{position:absolute;z-index:4;display:flex;gap:8px;transform:translate(-50%,-100%);pointer-events:auto;animation:cwPop .18s ease-out}
@keyframes cwPop{from{opacity:0;transform:translate(-50%,-80%) scale(.8)}}
.cw-done{left:50%;top:10px;transform:translateX(-50%);z-index:5}
.cw-act button{display:flex;align-items:center;gap:5px;height:44px;min-width:44px;justify-content:center;padding:0 12px;border-radius:22px;border:2px solid rgba(74,44,20,.4);background:#fffaf0;font:700 14px "PT Serif",Georgia,serif;color:var(--ink,#3a2313);cursor:pointer;box-shadow:0 3px 0 rgba(74,44,20,.3);white-space:nowrap}
.cw-act .ok{background:#5d8a48;border-color:#3f6a32;color:#fff;font-size:20px}.cw-act .ok[disabled]{background:#b9b0a2;border-color:#9c9384;cursor:not-allowed}
.cw-act .no{background:#b45f3d;border-color:#8a4429;color:#fff;font-size:18px}
.cw-act .name{pointer-events:none;background:rgba(58,35,19,.9);color:#fff6e6;border-color:transparent;box-shadow:none;font-weight:400;font-size:13px;height:auto;padding:6px 10px}
.ct-ghost{opacity:.82;pointer-events:none}
.ct-ghost .ct-mark{fill:rgba(93,138,72,.45);stroke:#3f6a32;stroke-width:2;stroke-dasharray:5 3}
.ct-ghost.bad .ct-mark{fill:rgba(180,95,61,.45);stroke:#8a4429}
.ct-ghost.bad .ct-art{filter:grayscale(.6)}
.ct-ghost .ct-art{animation:ctHover 1.1s ease-in-out infinite}@keyframes ctHover{50%{transform:translateY(-4px)}}
.ct-ok{fill:rgba(126,170,98,.22);stroke:rgba(63,106,50,.5);stroke-width:1;pointer-events:none}
.ct-b.sel .ct-in{animation:ctHover 1.1s ease-in-out infinite;filter:drop-shadow(0 0 4px #fff3c4) drop-shadow(0 0 2px #c9a227)}
.ct-b.hide{opacity:.25}
.ct-b.new .ct-in{animation:ctDrop .55s cubic-bezier(.3,1.6,.5,1)}
@keyframes ctDrop{from{transform:translateY(-46px);opacity:0}}
.ct-puff circle{fill:#efe2c4;animation:ctPuff .7s ease-out forwards}@keyframes ctPuff{to{transform:translate(var(--x),var(--y)) scale(1.8);opacity:0}}
.ct-bub{cursor:pointer}.ct-bub>g{animation:ctBob 1.4s ease-in-out infinite}@keyframes ctBob{50%{transform:translateY(-5px)}}
.ct-sign{cursor:pointer}
.ct-spin{transform-box:fill-box;transform-origin:center;animation:ctSpin 5s linear infinite}.ct-spin.slow{animation-duration:12s}
@keyframes ctSpin{to{transform:rotate(360deg)}}
.ct-smoke circle{animation:ctSmoke 3.2s ease-out infinite;opacity:0}.ct-smoke circle:nth-child(2){animation-delay:1s}.ct-smoke circle:nth-child(3){animation-delay:2s}
@keyframes ctSmoke{0%{opacity:.8;transform:translateY(8px) scale(.6)}100%{opacity:0;transform:translateY(-14px) scale(1.4)}}
.ct-flame{transform-box:fill-box;transform-origin:50% 100%;animation:ctFlame .6s ease-in-out infinite alternate}@keyframes ctFlame{to{transform:scaleY(.82) skewX(4deg)}}
.ct-float{animation:ctFloat 3s ease-in-out infinite}@keyframes ctFloat{50%{transform:translateY(-4px)}}
.ct-blink{animation:ctBlink 1.4s steps(2) infinite}@keyframes ctBlink{50%{opacity:.2}}
.ct-jet{animation:ctJet 1.2s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 100%}@keyframes ctJet{to{transform:scaleY(.85)}}
.ct-water,.ct-ripple{animation:ctWater 2.4s ease-in-out infinite alternate}@keyframes ctWater{to{transform:translate(4px,2px)}}
.ct-walk{animation:ctWalk 7s ease-in-out infinite var(--d)}@keyframes ctWalk{50%{transform:translateX(var(--x))}}
.ct-way{animation:ctWay 6s ease-in-out infinite alternate}@keyframes ctWay{from{transform:translate(var(--ax),var(--ay))}to{transform:translate(var(--bx),var(--by))}}
.ct-pass{animation:ctPass 4s linear infinite}@keyframes ctPass{0%{transform:translate(var(--ax),var(--ay));opacity:0}12%,88%{opacity:1}100%{transform:translate(var(--bx),var(--by));opacity:0}}
.ct-flap{transform-box:fill-box;transform-origin:50% 50%;animation:ctFlap .35s ease-in-out infinite alternate}@keyframes ctFlap{to{transform:scaleY(.4)}}
.ct-nod{animation:ctNod 2.6s ease-in-out infinite alternate}@keyframes ctNod{to{transform:translate(1px,1px)}}
.ct-jump{animation:ctJump 3.4s ease-out infinite;opacity:0}@keyframes ctJump{0%,60%{opacity:0;transform:translateY(4px)}70%{opacity:1}80%{transform:translateY(-10px) rotate(-30deg);opacity:1}95%,100%{opacity:0;transform:translate(6px,4px) rotate(40deg)}}
.ct-bounce{animation:ctBounce .7s cubic-bezier(.3,0,.7,1) infinite alternate}@keyframes ctBounce{to{transform:translate(4px,-8px)}}
.ct-glow{animation:ctGlow 2.4s ease-in-out infinite alternate}@keyframes ctGlow{to{opacity:.15}}
.cw-race{pointer-events:auto;display:flex;align-items:center;gap:6px;padding:7px 12px;border-radius:20px;border:1.5px solid #9a3a1b;background:#fff3e6;color:#9a3a1b;font:700 13px "PT Serif",Georgia,serif;cursor:pointer;box-shadow:0 3px 0 rgba(154,58,27,.25)}
.cw-race[disabled]{opacity:.6;cursor:wait}.cw-gar{border-color:#3f6a32;color:#2f5f2a;background:#eef6e6;box-shadow:0 3px 0 rgba(47,95,42,.25)}
.city-wrap.racing>svg{cursor:default}.city-wrap.racing .ct-traffic{display:none}.cw-land[hidden]{display:none}.cw-land.on{background:#dff0d6;box-shadow:0 0 0 3px rgba(63,106,50,.35)}.cw-reset[hidden]{display:none}.cw-reset{pointer-events:auto;display:flex;align-items:center;gap:5px;padding:7px 12px;border-radius:20px;border:1.5px dashed rgba(154,58,27,.55);background:rgba(255,248,230,.8);color:#9a3a1b;font:700 13px "PT Serif",Georgia,serif;cursor:pointer}.city-wrap.racing .cw-side,.city-wrap.racing #cwAct{display:none}
.cw-board{position:absolute;left:10px;bottom:12px;z-index:4;display:grid;gap:3px;padding:8px 10px;border-radius:10px;background:rgba(255,250,238,.94);border:1.5px solid rgba(74,44,20,.3);font-size:12.5px;min-width:150px;pointer-events:none}
.cw-board div{display:flex;align-items:center;gap:6px}.cw-board i{width:10px;height:10px;border-radius:50%;border:1px solid #4a2c14;flex:none}.cw-board .me{font-weight:700}
.cw-racepos{display:flex;align-items:baseline;gap:4px}
.cw-racepos b{font:700 26px/1 "Cormorant Garamond",Georgia,serif;color:#9a3a1b}
.cw-racepos span{font-size:11px;color:#6e4b2c}
.cw-racepos em{font-style:normal;font-size:11px;font-weight:700;color:#6e4b2c;margin-left:4px}
.cw-race-dots{display:flex;gap:4px}
.cw-race-dots i{width:18px;height:18px;border-radius:50%;background:var(--c);color:#fff;font:700 9px/18px "PT Serif",Georgia,serif;text-align:center;font-style:normal;border:2px solid #fff8ea}
.cw-race-dots i.me{border-color:#c9a227;box-shadow:0 0 0 2px rgba(201,162,39,.55)}
.cw-count{position:absolute;inset:0;display:grid;place-items:center;z-index:5;pointer-events:none;font:700 92px/1 "Cormorant Garamond",Georgia,serif;color:#9a3a1b;text-shadow:0 3px 0 #fff6e6}
.cw-count b{animation:cwCount .9s ease-out both}@keyframes cwCount{from{transform:scale(1.8);opacity:0}30%{opacity:1}to{transform:scale(1);opacity:.85}}
.race-res{text-align:center}.race-res h3{font:700 30px/1.1 "Cormorant Garamond",Georgia,serif;margin:4px 0}
.race-res ol{list-style:none;margin:10px auto;padding:0;max-width:400px;display:grid;gap:6px;text-align:left}
.race-res li{display:grid;grid-template-columns:28px 64px 1fr auto;align-items:center;gap:8px;padding:5px 8px;border-radius:8px;background:rgba(255,252,242,.85);border:1.5px solid rgba(74,44,20,.18);font-size:14px}
.race-res li.me{border-color:#c9a227;background:#fff3cf}.race-res li b{font:700 20px/1 "Cormorant Garamond",Georgia,serif;text-align:center}
.race-res li svg{width:64px;height:auto}.race-res li small{display:block;color:var(--ink-soft,#6e4b2c);font-size:11.5px}.race-res li em{font-style:normal;font-size:12.5px;color:var(--ink-soft,#6e4b2c)}
.race-res .why{font-size:13.5px;color:var(--ink-soft,#6e4b2c);max-width:420px;margin:6px auto 12px}
.cw-fly{position:absolute;z-index:6;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;display:grid;place-items:center;background:#e3b341;border:2px solid #8a6d1f;color:#3a2313;transition:transform .8s cubic-bezier(.5,-.3,.6,1),opacity .8s;pointer-events:none}
.city-tools{margin-top:12px}
.cw-dock{display:none}
.city-tabs{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px}
.city-tabs button{flex:none;padding:7px 14px;border-radius:18px;border:1.5px solid var(--line,rgba(74,44,20,.3));background:#fffaf0;font:700 14px "PT Serif",Georgia,serif;color:var(--ink-soft,#6e4b2c);cursor:pointer}
.city-tabs button.on{background:var(--sanguine,#9a3a1b);border-color:var(--sanguine,#9a3a1b);color:#fff6e6}
.city-cards{display:flex;gap:10px;overflow-x:auto;padding:8px 2px 10px;scroll-snap-type:x proximity}
.city-card{position:relative;flex:0 0 128px;scroll-snap-align:start;display:grid;justify-items:center;gap:3px;padding:8px 8px 10px;border:1.5px solid var(--line,rgba(74,44,20,.26));border-bottom-width:4px;border-radius:8px;background:rgba(255,252,242,.85);cursor:pointer;font:inherit;color:inherit;text-align:center;transition:transform .12s}
.city-card:hover{transform:translateY(-3px)}
.city-card .ct-th{width:96px;height:80px}
.city-card b{font:700 15.5px/1.15 "Cormorant Garamond",Georgia,serif}
.city-card small{font-size:12px;color:var(--ink-soft,#6e4b2c);line-height:1.3}
.city-card .pr{display:flex;align-items:center;gap:4px;font-weight:700;color:#8a6d1f;font-size:14px}
.city-card .gift{color:#3f7d4a}
.city-card .nd{position:absolute;top:6px;left:6px;font-size:11px;padding:1px 6px;border-radius:8px;background:#dbe9f0;color:#3f6a80}
.city-card .one{position:absolute;top:6px;right:6px;font-size:11px;padding:1px 6px;border-radius:8px;background:#fff3cf;color:#8a6d1f;border:1px solid #e3c46a}
.city-card.has{background:rgba(233,244,226,.75)}.city-card .pr.ok{color:#3f7d4a}
.city-card.on{border-color:#c9a227;background:#fff3cf;box-shadow:0 0 0 3px rgba(201,162,39,.35)}
.city-card.poor .pr{color:#a65435}
.city-card.lock{cursor:default;opacity:.75;background:rgba(74,44,20,.05)}.city-card.lock .ct-th{filter:grayscale(1) opacity(.45)}
.city-card .lk{font-size:12px;color:var(--sanguine,#9a3a1b);line-height:1.25}
.city-sheet{text-align:center}
.city-sheet .ct-th{width:160px;height:140px}
.city-sheet h3{margin:4px 0 4px;font:700 26px/1.1 "Cormorant Garamond",Georgia,serif}
.city-sheet p{margin:0 0 12px;color:var(--ink-soft,#6e4b2c)}
.city-era{text-align:center}.city-era h3{font:700 30px/1.1 "Cormorant Garamond",Georgia,serif;margin:6px 0}
.city-era .pair{display:flex;justify-content:center;align-items:center;gap:8px}.city-era .pair .ct-th{width:130px;height:120px}
@media(max-width:600px){
  .ct-smoke circle,.ct-flame,.ct-water,.ct-ripple,.ct-jet,.ct-glow,.ct-blink,.ct-spin,.ct-nod,.ct-bounce{animation:none!important}
  .city-wrap svg *{animation:none!important}
  .city{height:100svh;min-height:560px;display:flex;flex-direction:column}
  .cw-start{flex:none;margin:0 0 6px;padding:6px 9px;border-radius:8px}
  .cw-start-h{font-size:12.5px;gap:6px;margin:0}
  .cw-start-h b{font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:48%}
  .cw-step{display:none}
  .cw-step.current{display:flex;margin-top:4px;padding:2px 0;font-size:12px}
  .cw-step.current i{width:18px;height:18px;font-size:10px}
  .cw-step.current button{padding:3px 8px;font-size:11px}
  .city-next{display:none}
  .city-wrap{height:auto;flex:1 1 auto;min-height:0;border-radius:10px}
  .cw-hud{display:block;top:6px;left:6px;right:6px}
  .cw-left{width:100%}
  .cw-top{padding-right:92px}
  .cw-actions{display:none}
  .cw-dock{display:flex;flex:none;gap:1px;background:#2a1c12;color:#f4e3c0;padding:6px 5px calc(6px + env(safe-area-inset-bottom));z-index:9;border-top:2px solid rgba(201,162,39,.5);box-shadow:0 -8px 20px rgba(42,28,18,.22)}
  .cw-dock button{flex:1;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-width:0;padding:4px 2px;border:0;border-radius:10px;background:none;color:inherit;font:700 9.5px "PT Serif",Georgia,serif;cursor:pointer}
  .cw-dock button:active{background:rgba(255,255,255,.09)}
  .cw-dock button b{font-size:20px;line-height:1}
  .cw-dock button span{white-space:nowrap;letter-spacing:.02em}
  .cw-dock button i{position:absolute;top:1px;right:calc(50% - 20px);min-width:15px;height:15px;padding:0 4px;border-radius:8px;background:#c9a227;color:#2a1c12;font:700 9px/15px "PT Serif",Georgia,serif;font-style:normal;text-align:center}
  .cw-gears{position:absolute;right:0;top:0;padding:5px 9px 5px 7px}
  .cw-gears b{font-size:18px}
  .cw-gears .i{width:24px;height:24px}
  .cw-chip{padding:5px 9px;border-radius:18px;font-size:12px;gap:5px}
  .cw-chip b{font-size:17px}
  .cw-chip .i{width:24px;height:24px;font-size:13px}
  .cw-era{display:none}
  .cw-actions .cw-job,.cw-actions .cw-land,.cw-actions .cw-part,.cw-actions .cw-race,.cw-actions .cw-reset{padding:6px 10px;font-size:12px;border-radius:16px;box-shadow:0 2px 0 rgba(74,44,20,.18);white-space:nowrap}
  .cw-tip{font-size:11.5px;padding:6px 10px;max-width:calc(100% - 28px);bottom:10px;border-radius:14px;line-height:1.3}
  .cw-act{left:6px!important;right:6px!important;top:auto!important;bottom:6px!important;transform:none!important;display:flex;flex-wrap:wrap;align-items:center;gap:5px;padding:6px 7px;border-radius:12px;background:rgba(255,250,238,.97);border:1.5px solid rgba(74,44,20,.28);box-shadow:0 8px 24px rgba(58,35,19,.22);z-index:7}
  .cw-act .name{flex:1 1 100%;justify-content:flex-start;text-align:left;padding:3px 5px;border:0;background:rgba(58,35,19,.06);color:#3a2313;border-radius:8px;font-size:13px;line-height:1.2}
  .cw-act button{height:36px;min-height:36px;padding:6px 9px;font-size:12px;border-radius:8px;white-space:nowrap}
  .cw-act .no{width:36px;min-width:36px;padding:0;font-size:16px}
  .cw-board{left:50%;right:auto;top:auto;bottom:10px;transform:translateX(-50%);width:calc(100% - 20px);max-width:none;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;font-size:11px}
  .city-wrap.racing ~ .city-tools,.city-wrap.racing ~ .cw-dock{display:none}
  .city-wrap.racing .cw-tip{display:none}
  .cw-side{right:6px;top:46%;gap:6px}
  .cw-side button{width:34px;height:34px;font-size:19px}
  .city-tools{display:none;margin-top:6px;padding-top:4px}
  .city.build-open .city-tools{display:block}
  .cw-dock button.on{background:rgba(201,162,39,.18);color:#ffd98a}
  .city-tabs{gap:5px;padding-bottom:2px;scrollbar-width:none}
  .city-tabs::-webkit-scrollbar{display:none}
  .city-tabs button{padding:6px 11px;font-size:13px}
  .city-cards{gap:8px;padding:6px 2px calc(8px + env(safe-area-inset-bottom))}
  .city-card{flex-basis:104px;padding:6px 6px 8px;gap:2px}
  .city-card .ct-th{width:78px;height:64px}
  .city-card b{font-size:15px}
  .city-card small,.city-card .d{font-size:10.5px}
}
@media(max-width:600px){
  .hero-ov{padding:8px}
  .hero-box{padding:16px 12px;max-height:calc(100dvh - 16px)}
  .city-sheet h3{font-size:24px}
  .city-panel{max-width:100%}
  .cp-tabs{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}
  .cp-tabs::-webkit-scrollbar{display:none}
  .cp-tabs button{flex:none}
  .city-sheet .hero-btns button{padding:9px 12px}
  .cj-list{max-height:none;overflow:visible}
  .city-sheet .hero-btns{position:sticky;bottom:-8px;z-index:2;padding:8px 0 4px;background:linear-gradient(180deg,rgba(242,228,196,0),var(--parchment,#f2e4c4) 35%)}
}
@media(max-width:600px) and (max-height:700px){
  .city-card{flex-basis:96px;padding:4px 6px 6px}
  .city-card .ct-th{width:66px;height:54px}
  .city-card b{font-size:14px}
  .city-card small,.city-card .d{font-size:10px}
  .city-tabs button{padding:5px 10px;font-size:12.5px}
}
@media(prefers-reduced-motion:reduce){.ct-way,.ct-pass,.ct-flap,.ct-nod,.ct-jump,.ct-bounce,.ct-glow,.ct-spin,.ct-smoke circle,.ct-flame,.ct-float,.ct-blink,.ct-jet,.ct-water,.ct-ripple,.ct-walk,.ct-bub>g,.ct-ghost .ct-art,.ct-b.sel .ct-in{animation:none}}
`;
  function style() { if (window.Path) Path.style(); else if (H()) H().style(); if (document.getElementById('city-css')) return; const s = document.createElement('style'); s.id = 'city-css'; s.textContent = CSS; document.head.append(s); }

  // маленькая картинка постройки (карточки, окна)
  const thumb = (code, era) => `<svg class="ct-th" viewBox="-38 -70 76 90" aria-hidden="true">${flat(0.9, ERAS[era].ground[0], ' opacity=".8"')}${ART[code] ? ART[code](era, 0.3, () => (code === 'bridge' ? 'water' : code === 'road' ? 'road' : null)) : ''}</svg>`;
  const coin = `<circle r="11" fill="#e3b341" stroke="${INK}" stroke-width="1.6"/><circle r="7" fill="none" stroke="#8a6d1f" stroke-width="3" stroke-dasharray="2.2 2.2"/><circle r="2.4" fill="#8a6d1f"/>`;

  async function open(el, { sb, onChange, onEarn, guest, onGarage }) {
    style();
    let S = null, mode = null, cat = 'home', fresh = null, cam = null, busy = false, touched = false, racing = false;
    let wrapW = 0, wrapH = 0;
    let ecoProbe = null;   // есть ли миграция 86: бюджет и заказы
    const rpc = async (fn, args) => { const { data, error } = await sb.rpc(fn, args); if (error) throw new Error(error.message || 'Ошибка'); return data; };
    const load = async () => {
      S = await rpc('city_state');
      S.radius = S.radius ?? ERAS[S.era].r;
      S.plots = Array.isArray(S.plots) ? S.plots : [];
      S.plot_options = Array.isArray(S.plot_options) ? S.plot_options : [];
      S.jobs = Array.isArray(S.jobs) ? S.jobs : [];
      S.parts = Array.isArray(S.parts) ? S.parts : [];
      // бюджет и заказы — отдельными запросами: до миграции 86 их просто нет, город работает как раньше
      if (ecoProbe !== false) {
        const [b, c] = await Promise.all([
          rpc('city_budget_state').catch(() => null),
          rpc('city_contracts_state').catch(() => null)
        ]);
        S.budget = b && typeof b === 'object' ? b : undefined;
        S.contracts = Array.isArray(c) ? c : undefined;
        ecoProbe = !!(S.budget || S.contracts);
      } else {
        S.budget = undefined;
        S.contracts = undefined;
      }
    };
    el.innerHTML = '<p class="note" style="text-align:center;padding:40px 0">Строим город…</p>';
    try { await load(); } catch (e) { el.innerHTML = `<p class="note">Город пока не открылся: ${esc(e.message)}</p>`; return; }
    // первый заход: природа города (река, озеро, холмы, горы) — один раз, на сервере по seed
    try { const land = await rpc('city_make_land'); if (land && land.added > 0) await load(); } catch (e) { /* миграция ещё не применена */ }
    const key = (x, y) => x + ':' + y;
    let occ = {};
    // ---------- участки 4×4 ----------
    // Мир — не квадрат, а набор купленных участков: участок 0 покрывает клетки -2…1.
    const hasPlots = () => S.plots.length > 0;
    const plotOf = (v) => Math.floor((v + 2) / 4);
    let plotMap = {};                       // "px:py" → 1, собран в index()
    let jobMap = {};                        // "x:y" → рабочее место, собрано в index()
    const plotOwned = (px, py) => !!plotMap[px + ':' + py];
    const plotRect = (p) => { const x0 = p.px * 4 - 2, y0 = p.py * 4 - 2; return { x0, y0, x1: x0 + 3, y1: y0 + 3 }; };
    const index = () => {
      occ = Object.fromEntries((S.tiles || []).map((t) => [key(t.x, t.y), t]));
      plotMap = Object.fromEntries(S.plots.map((p) => [p.px + ':' + p.py, 1]));
      jobMap = Object.fromEntries((S.jobs || []).map((j) => [key(j.x, j.y), j]));
      netCache = null;
      groups();
    };
    const codeAt = (x, y) => (x === 0 && y === 0 ? 'hall' : occ[key(x, y)] ? occ[key(x, y)].c : null);
    const item = (c) => (S.items || []).find((i) => i.code === c) || { code: c, title: c, income: 0 };
    const zoneOf = (code) => (item(code).zone || 'work');
    // соседняя клетка нужного района (включая угол): промзона и дома не должны соприкасаться
    const nearZone = (x, y, z) => {
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        if (!dx && !dy) continue;
        const c = codeAt(x + dx, y + dy);
        if (c && zoneOf(c) === z) return true;
      }
      return false;
    };
    const inside = (x, y) => (hasPlots() ? plotOwned(plotOf(x), plotOf(y)) : Math.abs(x) <= S.radius && Math.abs(y) <= S.radius);
    // клетки, которые рисуем: все купленные участки + один участок тумана вокруг
    function cellExtent() {
      if (!hasPlots()) { const R = S.radius + 1; return { x0: -R, x1: R, y0: -R, y1: R }; }
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const p of S.plots) { const r = plotRect(p); x0 = Math.min(x0, r.x0); x1 = Math.max(x1, r.x1); y0 = Math.min(y0, r.y0); y1 = Math.max(y1, r.y1); }
      if (MOBILE) return { x0: x0 - 1, x1: x1 + 1, y0: y0 - 1, y1: y1 + 1 };
      return { x0: x0 - 3, x1: x1 + 3, y0: y0 - 3, y1: y1 + 3 };
    }
    // группы одинаковых соседей (поле, лес, парк, квартал): клетка → { id, n, front }
    let grp = {};
    const groups = () => {
      grp = {}; let id = 0;
      for (const t of S.tiles || []) {
        const k0 = key(t.x, t.y); if (!LV[t.c] || grp[k0]) continue;
        const list = [t], g = { id: ++id, n: 0, code: t.c }; grp[k0] = g;
        for (let i = 0; i < list.length; i++) for (const [dx, dy] of SIDES) {
          const q = occ[key(list[i].x + dx, list[i].y + dy)]; if (q && q.c === t.c && !grp[key(q.x, q.y)]) { grp[key(q.x, q.y)] = g; list.push(q); }
        }
        g.n = list.length; const f = list.reduce((a, q) => (q.x + q.y > a.x + a.y || (q.x + q.y === a.x + a.y && q.x > a.x) ? q : a)); g.front = key(f.x, f.y);
      }
    };
    const near = (t) => SIDES.some(([dx, dy]) => codeAt(t.x + dx, t.y + dy) === t.c);
    // ---------- дорожная сеть: что связано с сердцем города (0,0) ----------
    // Дорога «живая», если она примыкает к сердцу города или к уже живой дороге.
    // Постройка работает, только если рядом живая дорога (как в Cities: Skylines).
    function roadNet() {
      const rs = new Set((S.tiles || []).filter((t) => t.c === 'road' || t.c === 'bridge').map((t) => key(t.x, t.y)));
      const seen = new Set(), q = [[0, 0]];
      while (q.length) {
        const [x, y] = q.pop();
        for (const [dx, dy] of SIDES) {
          const k = key(x + dx, y + dy);
          if (rs.has(k) && !seen.has(k)) { seen.add(k); q.push([x + dx, y + dy]); }
        }
      }
      return seen;
    }
    let netCache = null;
    const net = () => netCache || (netCache = roadNet());
    const connected = (x, y) => SIDES.some(([dx, dy]) => net().has(key(x + dx, y + dy)));
    // дорога рядом вообще и дорога у сердца: пока ни одна дорога не связана с сердцем (старые города),
    // годится любая дорога рядом — иначе старый город с одной дальней дорогой нельзя было бы достроить
    const roadNear = (x, y) => SIDES.some(([dx, dy]) => ['road', 'bridge'].includes(codeAt(x + dx, y + dy)));
    const roadRooted = () => SIDES.some(([dx, dy]) => ['road', 'bridge'].includes(codeAt(dx, dy)));
    const roadOk = (x, y) => connected(x, y) || (roadNear(x, y) && !roadRooted());
    const NEEDS_ROAD = new Set(['house', 'sawmill', 'smithy', 'garden', 'well', 'stall', 'wheelshop', 'watermill', 'windmill', 'ferris', 'lab', 'fountain', 'leonardo', 'garage', 'solar', 'monument', 'fire']);

    const jobIncome = (t) => { const it = item(t.c), j = jobAt(t.x, t.y); return j && (it.jobs || 0) && !WORKSHOP.has(t.c) ? (j.workers || 0) : 0; };
    const income = (t) => { const it = item(t.c); return (it.income || 0) + (it.merge && near(t) ? it.merge : 0) + jobIncome(t); };
    const built = (c) => (S.tiles || []).some((t) => t.c === c);
    const hasRoads = () => (S.tiles || []).some((t) => t.c === 'road' || t.c === 'bridge');
    // мастерские: куда можно нанять жителей и что они делают
    const WORKSHOP = new Set(['wheelshop', 'smithy', 'garage', 'sawmill']);
    const WORK_KIND = { wheelshop: 'Колёса', smithy: 'Ось', garage: 'Двигатель', sawmill: 'Кузов' };
    const jobAt = (x, y) => jobMap[key(x, y)];
    const jobFigs = (code, k) => {
      const j = jobMap[k];
      const slots = item(code).jobs ?? (WORKSHOP.has(code) ? 3 : 0);
      if (!j || !slots) return '';
      const cols = ['#9a3a1b', '#3f6d8a', '#7a4f2a'];
      return Array.from({ length: Math.min(3, j.workers) }, (_, i) => person(-16 + i * 15, 12 + (i === 1 ? -3 : 0), cols[i % 3])).join('');
    };
    // можно ли поставить постройку на клетку (сервер проверит ещё раз)
    function canPlace(code, x, y, from) {
      if (x === 0 && y === 0) return [false, 'Здесь сердце города — строить нельзя'];
      if (!inside(x, y)) return [false, hasPlots() ? 'Это чужая земля — купи участок' : 'Это за границей города'];
      const it = item(code), here = from && from.x === x && from.y === y ? null : codeAt(x, y);
      if (it.once && !from && built(code)) return [false, 'Особое здание уже стоит в городе'];
      if (it.need === 'on_water') { if (here !== 'water') return [false, 'Мост ставится только на реку']; }
      else if (here && here !== 'hill') return [false, 'Клетка занята'];
      if (it.need === 'water_adj' && !SIDES.some(([dx, dy]) => wet(codeAt(x + dx, y + dy)))) return [false, 'Нужна река рядом'];
      // склон: строят только там, куда дотянулась дорога
      if (here === 'hill' && !from && !PAINT.has(code) && !roadOk(x, y)) return [false, 'На склоне строят у дороги — проложи дорогу рядом'];
      // дорога должна дотянуться: постройка работает только у живой дороги
      if (NEEDS_ROAD.has(code) && !from && !roadOk(x, y) && hasRoads()) return [false, 'Нет дороги — проложи её от сердца города'];
      // промзона и дома не соприкасаются: между ними должна быть хотя бы одна клетка
      if (it.zone === 'industry' && nearZone(x, y, 'home')) return [false, 'Промзона не ставится вплотную к домам — отступи клетку'];
      if (it.zone === 'home' && nearZone(x, y, 'industry')) return [false, 'Дом не ставится вплотную к промзоне — отступи клетку'];
      return [true, ''];
    }

    // ---------- разметка: шапка, поле, панель построек ----------
    el.innerHTML = `<div class="city"><div class="cw-start" id="cwStart" hidden></div><div class="city-next" id="cwNext"></div><div class="city-wrap" id="cwWrap"><svg id="cwSvg" xmlns="http://www.w3.org/2000/svg"><g id="cwView"><g id="cwWorld"></g><g id="cwGhost"></g><g id="cwCars"></g></g></svg>`
      + `<div class="cw-hud"><div class="cw-left"><div class="cw-top"><div class="cw-chip cw-era"><span class="i">🏛</span><span><small>Эпоха</small><b id="cwEra"></b></span></div><div class="cw-chip"><span class="i">👥</span><b id="cwPop"></b></div></div><div class="cw-actions"><button type="button" class="cw-job" id="cwJobs" hidden>👷 Работа</button><button type="button" class="cw-job cw-contract" id="cwContracts" hidden>📜 Заказы</button><button type="button" class="cw-land" id="cwLand" hidden></button><button type="button" class="cw-part" id="cwParts" hidden></button>${onGarage ? '<button type="button" class="cw-race cw-gar" id="cwGarage">🔧 Гараж</button><button type="button" class="cw-race" id="cwRace">🏁 Гонка</button>' : ''}<button type="button" class="cw-reset" id="cwReset" hidden>↺ Город заново</button></div></div><div class="cw-chip cw-gears" id="cwGearsBox"><span class="i">${gear(17)}</span><b id="cwGears"></b></div></div>`
      + `<div class="cw-side"><button type="button" data-z="1" aria-label="Приблизить">+</button><button type="button" data-z="-1" aria-label="Отдалить">−</button><button type="button" data-z="0" aria-label="Показать весь город" style="font-size:17px">⌂</button></div><div id="cwAct"></div><div class="cw-tip" id="cwTip" hidden></div></div>`
      + `<div class="city-tools"><div class="city-tabs" id="cwTabs">${CATS.map(([k, t]) => `<button type="button" data-cat="${k}">${t}</button>`).join('')}</div><div class="city-cards" id="cwCards"></div></div>`
      + `<div class="cw-dock" id="cwDock">`
      + `<button type="button" data-m="build"><b>🔨</b><span>Строить</span></button>`
      + `<button type="button" data-m="city"><b>🏙</b><span>Город</span><i id="cwDockCity" hidden></i></button>`
      + `<button type="button" data-m="parts"><b>📦</b><span>Склад</span></button>`
      + `${onGarage ? '<button type="button" data-m="garage"><b>🔧</b><span>Гараж</span></button>' : ''}`
      + `<button type="button" data-m="race"><b>🏁</b><span>Гонка</span></button>`
      + `<button type="button" data-m="more"><b>⋯</b><span>Ещё</span></button>`
      + `</div></div>`;
    const $ = (id) => el.querySelector('#' + id);
    const wrap = $('cwWrap'), svg = $('cwSvg'), world = $('cwWorld'), ghost = $('cwGhost');

    // ---------- камера: перетаскивание, колёсико, два пальца ----------
    const bounds = () => {
      if (!hasPlots()) { const R = S.radius + 1; return { w: (R + 0.5) * TW, top: -R * TH - 90, bot: (R + 0.5) * TH }; }
      const b = cellExtent();
      const L = (b.x0 - b.y1) * TW / 2, Rr = (b.x1 - b.y0) * TW / 2, T = (b.x0 + b.y0) * TH / 2, Bt = (b.x1 + b.y1) * TH / 2;
      return { w: Math.max(320, (Rr - L) / 2), top: T - 90, bot: Bt + 30 };
    };
    function fit() {
      const b = bounds(), W = wrap.clientWidth || 600, Hh = wrap.clientHeight || 400;
      const s = Math.min(W / (2 * b.w), Hh / (b.bot - b.top)) * (W < 600 ? 1.5 : hasPlots() ? 1.3 : 1.05);
      cam = { x: 0, y: (b.top + b.bot) / 2 + 10, s };
    }
    function applyCam() {
      const W = wrapW || wrap.clientWidth, Hh = wrapH || wrap.clientHeight, b = bounds(), minS = Math.min(W / (2 * b.w), Hh / (b.bot - b.top)) * 0.8;
      if (!W || !Hh) return;
      if (!(Number.isFinite(cam.x) && Number.isFinite(cam.y) && Number.isFinite(cam.s) && cam.s > 0)) fit();
      cam.s = Math.max(minS, Math.min(3.2, cam.s));
      cam.x = Math.max(-b.w, Math.min(b.w, cam.x)); cam.y = Math.max(b.top, Math.min(b.bot, cam.y));
      // камера — CSS-transform группы, а не viewBox: на телефоне так плавнее (SVG не пересобирается)
      svg.setAttribute('viewBox', `0 0 ${W} ${Hh}`);
      const view = $('cwView');
      if (view) view.setAttribute('transform', `translate(${f1(W / 2 - cam.x * cam.s)} ${f1(Hh / 2 - cam.y * cam.s)}) scale(${cam.s})`);
      placeAct();
    }
    const toWorld = (cx, cy) => { const r = wrap.getBoundingClientRect(); return [cam.x + (cx - r.left - r.width / 2) / cam.s, cam.y + (cy - r.top - r.height / 2) / cam.s]; };
    const toScreen = (wx, wy) => [wrap.clientWidth / 2 + (wx - cam.x) * cam.s, wrap.clientHeight / 2 + (wy - cam.y) * cam.s];
    const cellAt = (cx, cy) => { const [wx, wy] = toWorld(cx, cy), a = wx / (TW / 2), b = wy / (TH / 2); return [Math.round((a + b) / 2), Math.round((b - a) / 2)]; };
    function zoomAt(k, cx, cy) {
      touched = true;
      const r = wrap.getBoundingClientRect(); cx = cx ?? r.left + r.width / 2; cy = cy ?? r.top + r.height / 2;
      const [wx, wy] = toWorld(cx, cy); cam.s *= k; applyCam();
      const [nx, ny] = toWorld(cx, cy); cam.x += wx - nx; cam.y += wy - ny; applyCam();
    }

    // ---------- отрисовка города ----------
    // Неподвижное (земля, дома, деревья, туман) рисуется готовыми картинками — по одной на ряд клеток, чтобы передние постройки
    // закрывали задние; живыми остаются только мелкие движущиеся части (мельницы, дым, огонь, вода, жители), выбранная и новая
    // постройка, монетки и табличка. Иначе телефон пересчитывает весь город на каждом кадре анимации.
    const ANIM = '.ct-spin,.ct-smoke,.ct-flame,.ct-float,.ct-blink,.ct-jet,.ct-water,.ct-ripple,.ct-walk,.ct-way,.ct-pass,.ct-nod,.ct-jump,.ct-bounce,.ct-glow';
    let shown = [], drawN = 0;
    function layer(body, B, urls) { // → неподвижная картинка + живые части
      if (!body) return '';
      const root = new DOMParser().parseFromString(`<svg>${body}</svg>`, 'text/html').querySelector('svg');
      let live = '';
      for (const el of [...root.querySelectorAll(ANIM)]) {
        if (!root.contains(el)) continue;
        const tr = []; for (let q = el.parentElement; q && q !== root; q = q.parentElement) { const t = q.getAttribute('transform'); if (t) tr.unshift(t); }
        live += `<g transform="${tr.join(' ')}">${el.outerHTML}</g>`; el.remove();
      }
      root.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); root.setAttribute('viewBox', B.join(' ')); root.setAttribute('width', B[2]); root.setAttribute('height', B[3]);
      const u = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(root)], { type: 'image/svg+xml' })); urls.push(u);
      return `<image href="${u}" x="${B[0]}" y="${B[1]}" width="${B[2]}" height="${B[3]}" preserveAspectRatio="none"/>` + live;
    }
    function drawWorld() {
      index();
      const era = S.era, E = ERAS[era], cells = [], PX = cellExtent();
      for (let y = PX.y0; y <= PX.y1; y++) for (let x = PX.x0; x <= PX.x1; x++) cells.push([x, y]);
      cells.sort((a, b) => a[0] + a[1] - (b[0] + b[1]) || a[0] - b[0]);
      let ground = '', groundLive = '', fog = '', bubbles = '', brd = '', budget = MOBILE ? 0 : LIFE_MAX;
      const take = () => budget-- > 0;
      const rows = {}, rowLive = {};
      const okMark = mode && (mode.kind === 'build' || mode.kind === 'move') ? mode.code : null;
      for (const [x, y] of cells) {
        const [sx, sy] = scr(x, y), rr = rnd(x * 73856093 ^ y * 19349663), d = x + y;
        rows[d] ??= ''; rowLive[d] ??= '';
        if (!inside(x, y)) {
          if (MOBILE) continue;
          // чужая земля: темнее и в тумане — своя видна сразу
          ground += `<g transform="translate(${sx} ${sy})">${flat(1, E.wild, ' stroke-width=".5" opacity=".85"')}${flat(1, '#3a2b12', ' opacity=".12" stroke="none"')}</g>`;
          if (rr() > 0.52) rows[d] += `<g transform="translate(${sx + Math.round(rr() * 10 - 5)} ${sy})" opacity=".8">${ART.tree(era, rr())}</g>`;
          if (!MOBILE) fog += `<ellipse cx="${sx}" cy="${sy - 6}" rx="42" ry="21" fill="#f5ead2" opacity=".66"/>`;
          continue;
        }
        const code = codeAt(x, y), nb = (dx, dy) => codeAt(x + dx, y + dy);
        ground += `<g transform="translate(${sx} ${sy})">${flat(1, (x + y) & 1 ? E.ground[0] : E.ground[1], ' stroke-width=".5" stroke-opacity=".3"')}`
          + (!code && rr() > 0.7 ? `<path d="M${Math.round(rr() * 20 - 10)} 2c0-4-2-6-3-7M${Math.round(rr() * 20 - 10)} 4c0-5 1-8 2-9" fill="none" stroke="${INK2}" stroke-width=".9" opacity=".55"/>` : '')
          + (okMark && canPlace(okMark, x, y, mode.from)[0] ? '<path d="M-30 0L0 15L30 0L0-15z" fill="#7eaa62" fill-opacity=".22" stroke="#3f6a32" stroke-opacity=".5" stroke-width="1"/>' : '') + '</g>';
        if (code === 'hill') ground += `<g transform="translate(${sx} ${sy})" opacity=".9">${ART.hill(era, rr())}</g>`;
        if (!code || !ART[code] || code === 'hill') continue;
        const k = key(x, y), sel = !MOBILE && mode && mode.kind === 'sel' && mode.x === x && mode.y === y, hide = mode && mode.kind === 'move' && mode.from.x === x && mode.from.y === y;
        const g = `<g class="ct-b${fresh === k ? ' new' : ''}${sel ? ' sel' : ''}${hide ? ' hide' : ''}" data-x="${x}" data-y="${y}" transform="translate(${sx} ${sy})"><g class="ct-in">${ART[code](era, rr(), nb, grp[k] && { n: grp[k].n, front: grp[k].front === k })}${jobFigs(code, k)}${!MOBILE && grp[k] ? life(code, era, lvl(grp[k].n), SIDES.filter(([dx, dy]) => nb(dx, dy) === code), grp[k].front === k, rr, take, nb) : ''}</g>${!MOBILE && (code === 'house' || code === 'hall') ? walkers(code === 'hall' ? 2 : 1, rr) : ''}${fresh === k ? `<g class="ct-puff">${[[-20, -4], [20, -4], [-12, 8], [14, 8]].map(([dx, dy]) => `<circle r="5" style="--x:${dx}px;--y:${dy}px"/>`).join('')}</g>` : ''}</g>`;
        const live = sel || hide || fresh === k;
        if (FLAT.has(code)) { if (live) groundLive += g; else ground += g; } else if (live) rowLive[d] += g; else rows[d] += g;
        if (S.ready > 0 && occ[k] && income(occ[k])) bubbles += `<g class="ct-bub" data-bub="1" transform="translate(${sx} ${sy - 62})"><g>${coin}<path d="M0 11l-4 6h8z" fill="#e3b341" stroke="${INK}" stroke-width="1.2"/></g></g>`;
      }
      // границы участков: пунктир по краю своей земли
      if (hasPlots()) for (const p of S.plots) {
        const r = plotRect(p), ln = (a, b, nx, ny) => plotOwned(nx, ny) ? '' :
          `<path d="M${P(scr(a[0], a[1]))}L${P(scr(b[0], b[1]))}" stroke="#6b5a2a" stroke-opacity=".7" stroke-width="1.8" stroke-dasharray="9 5" stroke-linecap="round"/>`;
        brd += ln([r.x0 - 0.5, r.y0 - 0.5], [r.x1 + 0.5, r.y0 - 0.5], p.px, p.py - 1)
          + ln([r.x1 + 0.5, r.y1 + 0.5], [r.x0 - 0.5, r.y1 + 0.5], p.px, p.py + 1)
          + ln([r.x0 - 0.5, r.y0 - 0.5], [r.x0 - 0.5, r.y1 + 0.5], p.px - 1, p.py)
          + ln([r.x1 + 0.5, r.y1 + 0.5], [r.x1 + 0.5, r.y0 - 0.5], p.px + 1, p.py);
      }
      // готовые детали: забери их с постройки (значок с иконкой и свечением по качеству)
      let partBub = '';
      for (const j of (S.jobs || [])) {
        if (!(j.pending > 0)) continue;
        const [sx, sy] = scr(j.x, j.y);
        partBub += `<g class="ct-partbub" data-part="${j.x}:${j.y}" transform="translate(${sx} ${sy - 74})"><g class="ct-part-pulse">`
          + `<circle r="18" fill="#fff8ea" stroke="${(PART_QUAL[j.quality] || PART_QUAL[1]).c}" stroke-width="2.4" opacity=".96"/>`
          + `<g transform="translate(-13 -13)">${partIcon(j.kind, j.quality, 26)}</g>`
          + `<circle cx="15" cy="-14" r="9" fill="#fff8ea" stroke="#8a6d1f" stroke-width="1.4"/>`
          + `<text x="15" y="-10" text-anchor="middle" font-size="11" font-weight="700" fill="#5a3414">${j.pending}</text></g></g>`;
      }
      // рамка картинок: весь город с туманом и самыми высокими постройками
      const L = (PX.x0 - PX.y1) * TW / 2 - 90, Rr = (PX.x1 - PX.y0) * TW / 2 + 90;
      const T = (PX.x0 + PX.y0) * TH / 2 - 150, Bt = (PX.x1 + PX.y1) * TH / 2 + 70;
      const B = [L, T, Rr - L, Bt - T];
      const urls = [], my = ++drawN;
      const rowKeys = Object.keys(rows).map(Number).sort((a, b) => a - b);
      let html;
      if (MOBILE) {
        // телефон: все неподвижные ряды — через layer(), одной валидной SVG-картинкой
        const body = ground + rowKeys.map((d) => rows[d]).join('');
        html = layer(body, B, urls) + groundLive + rowKeys.map((d) => rowLive[d]).join('') + brd + partBub + bubbles;
      } else {
        html = layer(ground, B, urls) + groundLive
          + rowKeys.map((d) => layer(rows[d], B, urls) + rowLive[d]).join('')
          + `<g pointer-events="none">${layer(fog, B, urls)}</g>` + brd + partBub + bubbles;
      }
      fresh = null;
      // картинки готовим заранее — город меняется без мигания
      Promise.all(urls.map((u) => { const im = new Image(); im.src = u; return im.decode().catch(() => {}); })).then(() => {
        if (my !== drawN) { urls.forEach(URL.revokeObjectURL); return; }
        world.innerHTML = html; const old = shown; shown = urls; setTimeout(() => old.forEach(URL.revokeObjectURL), 1000);
      });
    }
    // что под пальцем: постройки нарисованы картинкой, поэтому ищем по клеткам — сначала передние (их крыши заходят на задние клетки)
    function pick(cx, cy) {
      const [wx, wy] = toWorld(cx, cy), [x, y] = cellAt(cx, cy), cand = [];
      for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) cand.push([x + i, y + j]);
      cand.sort((a, b) => b[0] + b[1] - (a[0] + a[1]));
      for (const [qx, qy] of cand) {
        const c = codeAt(qx, qy); if (!c || FLAT.has(c)) continue;
        const [sx, sy] = scr(qx, qy); if (Math.abs(wx - sx) < 26 && wy > sy - (c === 'hall' ? 90 : 66) && wy < sy + 14) return [qx, qy];
      }
      return [x, y];
    }
    function drawGhost() {
      if (mode && mode.kind === 'plot') {
        // подсвечиваем землю, которую можно купить: ромб участка и цена
        ghost.innerHTML = (S.plot_options || []).map((o) => {
          const r = plotRect(o), q = [[r.x0 - 0.5, r.y0 - 0.5], [r.x1 + 0.5, r.y0 - 0.5], [r.x1 + 0.5, r.y1 + 0.5], [r.x0 - 0.5, r.y1 + 0.5]].map(([x, y]) => P(scr(x, y)));
          const [cx, cy] = scr((r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2);
          return `<g pointer-events="none"><path d="M${q.join('L')}z" fill="#7eaa62" fill-opacity=".18" stroke="#3f6a32" stroke-width="2" stroke-dasharray="8 6"/>`
            + `<g transform="translate(${f1(cx)} ${f1(cy - 16)})"><rect x="-34" y="-15" width="68" height="24" rx="12" fill="#fff8ea" stroke="#8a6d1f" stroke-width="1.4"/>`
            + `<text y="2" text-anchor="middle" font-family="PT Serif,Georgia,serif" font-weight="700" font-size="12" fill="#5a3414">＋ ${o.price} ⚙</text></g></g>`;
        }).join('');
        return;
      }
      if (mode && mode.kind === 'sel' && mode.x != null) {
        const [ssx, ssy] = scr(mode.x, mode.y);
        ghost.innerHTML = `<g pointer-events="none" transform="translate(${f1(ssx)} ${f1(ssy)})"><path d="M-30 0L0 15L30 0L0-15z" fill="#fff3c4" fill-opacity=".28" stroke="#c9a227" stroke-width="2.4"/></g>`;
        return;
      }
      if (!mode || (mode.kind !== 'build' && mode.kind !== 'move') || mode.x == null) { ghost.innerHTML = ''; return; }
      const [sx, sy] = scr(mode.x, mode.y), [ok] = canPlace(mode.code, mode.x, mode.y, mode.from);
      const nb = (dx, dy) => codeAt(mode.x + dx, mode.y + dy);
      ghost.innerHTML = `<g class="ct-ghost${ok ? '' : ' bad'}" transform="translate(${sx} ${sy})"><path class="ct-mark" d="M-32 0L0 16L32 0L0-16z"/><g class="ct-art">${ART[mode.code](S.era, 0.3, nb)}</g></g>`;
      // подсказка районов: красным обводим дома рядом с промзоной (или промзону рядом с домами)
      const z = item(mode.code).zone;
      if (z === 'industry' || z === 'home') {
        const target = z === 'industry' ? 'home' : 'industry';
        ghost.innerHTML += (S.tiles || []).filter((t) => zoneOf(t.c) === target && Math.abs(t.x - mode.x) <= 1 && Math.abs(t.y - mode.y) <= 1)
          .map((t) => { const [gx, gy] = scr(t.x, t.y); return `<circle cx="${f1(gx)}" cy="${f1(gy)}" r="22" fill="none" stroke="#c0392b" stroke-width="2" stroke-dasharray="5 4" opacity=".85"/>`; }).join('');
      }
    }
    // ---------- «Первый вечер», а после него — цели города ----------
    const claimed = new Set(); let collectedOnce = false;
    const builtCount = () => (S.tiles || []).filter((t) => !t.r).length;
    const START_STEPS = [
      { n: 1, t: 'Поставь первую постройку', r: 10, ok: () => builtCount() >= 1 },
      { n: 2, t: 'Построй три клетки города', r: 15, ok: () => builtCount() >= 3 },
      { n: 3, t: 'Собери доход с жителей', r: 10, ok: () => collectedOnce || !!S.collected_today },
      { n: 4, t: 'Построй шесть клеток', r: 25, ok: () => builtCount() >= 6 },
    ];
    const stepDone = () => new Set([...(S.steps || []), ...claimed]);
    async function claimStep(n) {
      try {
        const r = await rpc('city_step', { p_step: n });
        claimed.add(n);
        if (r && r.fresh) { S.gears = r.gears; H().ding(true); tip(`+${r.reward} ⚙ — шаг пройден!`); }
        drawHud();
      } catch (e) { tip(e.message); }
    }
    // цель города: сервер проверяет условие и выдаёт шестерёнки один раз
    async function claimGoal(n) {
      try {
        const r = await rpc('city_goal', { p_n: n });
        if (r && r.fresh) { S.gears = r.gears; H().ding(true); tip(`+${r.reward} ⚙ — цель пройдена!`); }
        await load(); redraw(); drawCards();
      } catch (e) { tip(e.message); }
    }
    function drawStart() {
      const box = $('cwStart'); if (!box) return;
      const done = stepDone();
      const open = START_STEPS.filter((s) => !done.has(s.n));
      const goals = S.goals || [];
      if (open.length) {
        box.hidden = false;
        box.innerHTML = `<div class="cw-start-h">Первый вечер · ${START_STEPS.length - open.length}/${START_STEPS.length}` +
          `<b>${open[0].ok() ? 'забери награду!' : 'дальше: ' + open[0].t.toLowerCase()}</b></div>` +
          START_STEPS.map((s) => {
            const d = done.has(s.n), ok = s.ok();
            return `<div class="cw-step${d ? ' done' : ''}${ok && !d ? ' ok' : ''}${s.n === open[0].n ? ' current' : ''}"><i>${d ? '✓' : s.n}</i><span>${s.t}</span>` +
              `<button type="button" data-step="${s.n}" ${d || !ok ? 'disabled' : ''}>+${s.r} ⚙</button></div>`;
          }).join('');
        box.querySelectorAll('[data-step]').forEach((b) => { b.onclick = () => claimStep(+b.dataset.step); });
        return;
      }
      // первый вечер пройден: дальше — цели города
      const openGoals = goals.filter((g) => !g.claimed);
      if (!openGoals.length) { box.hidden = true; box.innerHTML = ''; return; }
      const next = openGoals.find((g) => g.done) || openGoals[0];
      box.hidden = false;
      box.innerHTML = `<div class="cw-start-h">Город растёт · ${goals.length - openGoals.length}/${goals.length}` +
        `<b>${next.done ? 'забери награду!' : 'дальше: ' + esc(next.title.toLowerCase())}</b></div>` +
        goals.map((g) => `<div class="cw-step${g.claimed ? ' done' : ''}${g.done && !g.claimed ? ' ok' : ''}${g.n === next.n ? ' current' : ''}"><i>${g.claimed ? '✓' : g.n}</i><span>${esc(g.title)}</span>` +
          `<button type="button" data-goal="${g.n}" ${g.claimed || !g.done ? 'disabled' : ''}>+${g.reward} ⚙</button></div>`).join('');
      box.querySelectorAll('[data-goal]').forEach((b) => { b.onclick = () => claimGoal(+b.dataset.goal); });
    }
    function drawHud() {
      const E = ERAS[S.era], nx = ERAS[S.era + 1];
      const popCalc = (S.tiles || []).reduce((a, t) => a + (item(t.c).pop || 0) + (t.c === 'house' && near(t) ? 1 : 0), 0) + 4;
      const pop = S.pop_total ?? popCalc;
      const busyWork = S.jobs_used ?? (S.jobs || []).reduce((a, j) => a + (j.workers || 0), 0);
      const free = S.pop_free ?? Math.max(0, pop - busyWork);
      $('cwEra').textContent = E.name;
      $('cwPop').textContent = pop;
      $('cwPop').title = `Жителей ${pop}: работают ${busyWork}, свободны ${free}. Нажми «Работа», чтобы распределить.`;
      const popChip = $('cwPop').parentElement;
      popChip.style.cursor = 'pointer';
      popChip.onclick = () => openJobs();
      const jb = $('cwJobs');
      if (jb) {
        const jt = S.jobs_total ?? (S.tiles || []).reduce((a, t) => a + (item(t.c).jobs ?? (WORKSHOP.has(t.c) ? 3 : 0)), 0);
        jb.hidden = !jt;
        jb.innerHTML = jt ? `👷 Работа <b>${busyWork}/${jt}</b>` : '👷 Работа';
        jb.title = free ? `Свободных жителей: ${free}` : 'Все жители заняты';
      }
      const rb = $('cwRace');
      if (rb) rb.title = S.prize_left === undefined ? 'Гонка по дорогам города: 6 / 3 / 1 ⚙ за место' : S.prize_left ? `Гонка: сегодня ещё ${S.prize_left} с наградой` : 'Гонка: награды на сегодня закончились — тренировка';
      const readyContracts = (S.contracts || []).filter((c) => c.ready && !c.claimed).length;
      const cb = $('cwContracts');
      if (cb) {
        cb.hidden = !Array.isArray(S.contracts);
        cb.innerHTML = `📜 Заказы${readyContracts ? ` · <b>${readyContracts}</b>` : ''}`;
        cb.title = readyContracts ? `Готовы к сдаче: ${readyContracts}` : 'Заказы города на детали';
      }
      const gb = $('cwGearsBox');
      if (gb) { gb.style.cursor = S.budget ? 'pointer' : 'default'; gb.title = S.budget ? 'Бюджет города' : 'Шестерёнки'; }
      const dc = $('cwDockCity');
      if (dc) { dc.hidden = !readyContracts; dc.textContent = readyContracts || ''; }
      $('cwGears').textContent = S.gears;
      const partTotal = (S.parts || []).reduce((a, p) => a + (p.qty || 0), 0);
      const pb = $('cwParts');
      if (pb) { pb.hidden = false; pb.innerHTML = partTotal ? `📦 Склад · ${partTotal}` : '📦 Склад'; }
      drawStart();
      const land = $('cwLand');
      const opt = (S.plot_options || [])[0];
      land.hidden = !opt;
      land.innerHTML = opt ? `＋ Участок · от ${opt.price} ⚙` : '';
      land.classList.toggle('on', !!(mode && mode.kind === 'plot'));
      const rst = $('cwReset'); if (rst) rst.hidden = !S.admin;
      $('cwNext').innerHTML = guest && nx ? `🔒<span>Новая эпоха — <b>${esc(nx.name)}</b> — открывается на курсе: каждый пройденный блок перестраивает город. <a href="/programmy/">Выбрать курс →</a></span>`
        : nx ? `⏳<span>Новая эпоха — <b>${esc(nx.name)}</b>: ${S.next_hint ? 'пройди ' + esc(S.next_hint) : 'пройди следующий блок курса'}. Город вырастет и перестроится.</span>${S.next_total ? `<span class="bar" style="--p:${Math.round((100 * S.next_done) / S.next_total)}%"><i></i></span>` : ''}` : '🏆<span>Ты построил <b>город будущего</b>! Украшай его дальше.</span>';
    }
    function drawCards() {
      if (MOBILE) {
        const city = el.querySelector('.city');
        if (!city || !city.classList.contains('build-open')) { const c = $('cwCards'); if (c) c.innerHTML = ''; return; }
      }
      el.querySelectorAll('#cwTabs button').forEach((b) => b.classList.toggle('on', b.dataset.cat === cat));
      const codes = CATS.find((c) => c[0] === cat)[2];
      $('cwCards').innerHTML = codes.map(item).filter((i) => i.title).map((i) => {
        const lock = !i.unlocked, gift = i.unlocked && i.free, has = i.once && built(i.code), poor = !gift && !has && i.price > S.gears;
        const jobs = i.jobs ?? (WORK_KIND[i.code] ? 3 : 0);
        const gain = i.code === 'house' ? `+${i.pop} ${plural(i.pop, 'житель', 'жителя', 'жителей')} · рядом с домом +1`
          : jobs ? (WORK_KIND[i.code] ? `детали: ${WORK_KIND[i.code]} · 👷 ${jobs} ${plural(jobs, 'место', 'места', 'мест')}` : `+${i.income} ⚙ в день · 👷 ${jobs} ${plural(jobs, 'место', 'места', 'мест')}`)
          : i.merge ? (i.income ? `+${i.income} ⚙ в день · рядом +${i.merge}` : `+${i.merge} ⚙ в день, если рядом такой же`)
          : i.income ? `+${i.income} ⚙ в день` : i.pop ? `+${i.pop} ${plural(i.pop, 'житель', 'жителя', 'жителей')}` : 'для красоты';
        return `<button type="button" class="city-card${lock ? ' lock' : ''}${poor ? ' poor' : ''}${has ? ' has' : ''}${mode && mode.kind === 'build' && mode.code === i.code ? ' on' : ''}" data-code="${esc(i.code)}">${i.need && !lock ? `<span class="nd">${i.need === 'on_water' ? 'на реку' : 'у реки'}</span>` : ''}${i.zone === 'industry' ? '<span class="zn">🏭 промзона</span>' : ''}${i.once ? '<span class="one" title="Особое здание: в городе только одно">★ одно</span>' : ''}${thumb(i.code, S.era)}<b>${esc(i.title)}</b>`
          + (lock ? `<span class="lk">🔒 ${i.lesson ? 'Откроется после темы «' + esc(i.lesson) + '»' : 'Откроется в эпохе «' + esc(ERAS[i.era].name) + '»'}</span>`
            : has ? '<span class="pr ok">✓ Уже в городе</span><small>нажми — покажем</small>'
            : `<span class="pr">${gift ? '<span class="gift">🎁 Подарок за тему</span>' : gear(15) + ' ' + i.price}</span><small>${gain}</small>`)
          + '</button>';
      }).join('');
    }
    const tip = (t) => { const e = $('cwTip'); e.hidden = !t; e.textContent = t || ''; };
    // кнопки над постройкой: ✓ / ✕ при строительстве, «Переставить / Убрать» у выбранной
    function placeAct() {
      const box = $('cwAct'); if (!box) return;
      if (mode && mode.paint) { if (box.dataset.m !== 'paint') { box.dataset.m = 'paint'; box.innerHTML = '<div class="cw-act cw-done"><button type="button" class="ok" data-a="cancel" style="font-size:15px">✓ Готово</button></div>'; } return; }
      if (!mode || mode.x == null) { box.innerHTML = ''; box.dataset.m = ''; return; }
      const [sx, sy] = scr(mode.x, mode.y), [px, py] = toScreen(sx, sy - (FLAT.has(mode.code) ? 24 : 70));
      const mk = mode.kind + mode.code + (mode.kind === 'sel' ? mode.x + ':' + mode.y : '');
      if (!box.firstChild || box.dataset.m !== mk) {
        box.dataset.m = mk;
        if (mode.kind === 'sel') {
          const it = item(mode.code), t = occ[key(mode.x, mode.y)] || {}, g = grp[key(mode.x, mode.y)];
          const gi = (g && g.n > 1 ? (S.tiles || []).filter((q) => grp[key(q.x, q.y)] === g).reduce((a, q) => a + income(q), 0) : income(t)) + (g && BONUS.has(mode.code) ? lvBonus(g.n) : 0);
          const name = g && g.n > 1 ? `${lvName(mode.code, g.n)} · ${g.n} ${plural(g.n, 'клетка', 'клетки', 'клеток')}` : it.title;
          const slots = it.jobs ?? (WORKSHOP.has(mode.code) ? 3 : 0), workers = (jobAt(mode.x, mode.y) || {}).workers || 0;
          const zl = it.zone === 'industry' ? '<span class="cw-zone">🏭 промзона</span>' : it.zone === 'home' ? '<span class="cw-zone home">🏠 жилая</span>' : '';
          box.innerHTML = `<div class="cw-act"><button type="button" class="name" tabindex="-1">${esc(name)}${zl}${gi ? ' · +' + gi + ' ⚙/день' : ''}</button>${slots ? `<button type="button" data-a="workers">👷 ${workers}/${slots}</button>` : ''}${['water', 'bridge'].includes(mode.code) ? '' : '<button type="button" data-a="move">✥ Переставить</button>'}<button type="button" data-a="sell">Убрать${it.refund && !t.g ? ' +' + it.refund + ' ⚙' : ''}</button><button type="button" class="no" data-a="cancel" aria-label="Закрыть">✕</button></div>`;
        } else box.innerHTML = `<div class="cw-act"><button type="button" class="no" data-a="cancel" aria-label="Отмена">✕</button><button type="button" class="ok" data-a="ok" aria-label="Построить здесь">✓</button></div>`;
      }
      const a = box.firstChild; a.style.left = f1(px) + 'px'; a.style.top = f1(Math.max(56, py)) + 'px';
      const ok = a.querySelector('.ok'); if (ok) ok.disabled = !canPlace(mode.code, mode.x, mode.y, mode.from)[0];
    }
    function redraw() { drawWorld(); drawGhost(); drawHud(); placeAct(); }

    // не хватает шестерёнок — сразу предлагаем, где заработать (мемо и задачки — без ограничений)
    const poor = (html) => {
      const o = H().overlay(`<div class="city-sheet">${html}<div class="hero-btns" style="justify-content:center">${onEarn ? '<button type="button" class="hero-b main" data-earn="memo">🃏 Сыграть в Мемо</button><button type="button" class="hero-b" data-earn="brain">🧠 Задачки</button>' : ''}<button type="button" class="hero-b" data-earn="">Позже</button></div></div>`);
      o.box.addEventListener('click', (e) => { const b = e.target.closest('[data-earn]'); if (!b) return; o.close(); if (b.dataset.earn && onEarn) onEarn[b.dataset.earn](); });
    };
    const toast = (html) => { const o = H().overlay(`<div class="city-sheet">${html}<div class="hero-btns" style="justify-content:center"><button type="button" class="hero-b main">Хорошо</button></div></div>`); o.box.querySelector('.hero-b').onclick = o.close; };
    // действие на сервере: сразу показываем результат, при ошибке — возвращаем как было
    async function act(fn, args, local) {
      const keep = JSON.parse(JSON.stringify(S));
      if (local) { local(); redraw(); drawCards(); }
      try { await rpc(fn, args); await load(); redraw(); drawCards(); onChange && onChange(); return true; }
      catch (e) { S = keep; redraw(); drawCards(); toast(`<h3>Не получилось</h3><p>${esc(e.message)}</p>`); return false; }
    }
    // ближайшая к центру экрана клетка, куда можно поставить
    function bestCell(code) {
      const r = wrap.getBoundingClientRect(), [cx, cy] = cellAt(r.left + r.width / 2, r.top + r.height / 2); let best = null;
      const b = cellExtent(), lim = 2 * Math.max(Math.abs(b.x0), Math.abs(b.x1), Math.abs(b.y0), Math.abs(b.y1));
      for (let d = 0; d <= lim && !best; d++) for (let x = cx - d; x <= cx + d && !best; x++) for (let y = cy - d; y <= cy + d && !best; y++)
        if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) === d && canPlace(code, x, y)[0]) best = [x, y];
      return best || [cx, cy];
    }
    function closeBuildSheet() {
      const city = el.querySelector('.city');
      if (city) city.classList.remove('build-open');
      const b = el.querySelector('[data-m="build"]');
      if (b) { b.classList.remove('on'); const t = b.querySelector('span'); if (t) t.textContent = 'Строить'; }
      const cards = el.querySelector('#cwCards'); if (cards) cards.innerHTML = '';
    }
    function startBuild(code) {
      if (racing) return;
      closeBuildSheet();
      const it = item(code);
      if (!it.unlocked) return;
      if (it.once && built(code)) { const t = S.tiles.find((q) => q.c === code); mode = { kind: 'sel', x: t.x, y: t.y, code }; tip('Особое здание — в городе может быть только одно. Его можно переставить.'); redraw(); drawCards(); return; }
      if (!it.free && it.price > S.gears) return poor(`${thumb(code, S.era)}<h3>${esc(it.title)}</h3><p>Нужно ${it.price} ⚙, а у тебя ${S.gears} — не хватает ${it.price - S.gears}. Заработай их прямо сейчас: победа в Мемо — до 14 ⚙, задачка — 2 ⚙.</p>`);
      if (mode && mode.kind === 'build' && mode.code === code) return cancel();
      if (PAINT.has(code)) { mode = { kind: 'build', code, paint: true }; tip(it.merge || code === 'house' ? `Нажимай на клетки рядом друг с другом — «${it.title}» срастётся и даст больше` : `Нажимай на зелёные клетки — «${it.title}» строится сразу`); }
      else { const [x, y] = bestCell(code); mode = { kind: 'build', code, x, y }; const zt = it.zone === 'industry' ? ' Промзона: не ставь вплотную к домам — отступи клетку.' : ''; tip((NEED[it.need] ? NEED[it.need] + '. ' : '') + 'Перетащи постройку или нажми на клетку, потом ✓.' + zt); }
      redraw(); drawCards();
      if (matchMedia('(max-width:900px)').matches) wrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    function cancel() { mode = null; tip(''); drawGhost(); placeAct(); drawCards(); }
    async function confirm() {
      if (busy || !mode || mode.x == null) return;
      const m = mode, [ok, why] = canPlace(m.code, m.x, m.y, m.from); if (!ok) return tip(why);
      busy = true; mode = null; tip(''); fresh = key(m.x, m.y);
      if (m.kind === 'move') await act('city_move', { p_x: m.from.x, p_y: m.from.y, p_to_x: m.x, p_to_y: m.y }, () => { const t = S.tiles.find((t) => t.x === m.from.x && t.y === m.from.y); t.x = m.x; t.y = m.y; });
      else await place(m.code, m.x, m.y);
      busy = false;
    }
    async function place(code, x, y) {
      const it = item(code);
      const ok = await act('city_place', { p_code: code, p_x: x, p_y: y }, () => {
        if (!it.free) S.gears -= it.price; else it.free = false;
        const t = occ[key(x, y)];
        if (it.need === 'on_water' || (t && t.c === 'hill')) { t.c = code; delete t.r; delete t.m; } else S.tiles.push({ x, y, c: code });
        H().ding(true);
      });
      const g = ok && grp[key(x, y)];
      if (g && LV[code] && (g.n === 2 || lvl(g.n) > lvl(g.n - 1))) {
        const L = lvl(g.n), b = BONUS.has(code) && L ? ` +${lvBonus(g.n)} ⚙ в день за всю группу.` : '', nx = [3, 5, 8][L];
        tip(g.n === 2 ? `Рядом такие же — они срастаются. Собери 3 рядом — получится «${LV[code][1]}»!` : `Теперь это «${lvName(code, g.n)}»: ${LV_TIP[code][L]}!${b}${nx ? ` Следующий уровень — ${nx} ${plural(nx, 'клетка', 'клетки', 'клеток')}.` : ''}`);
        if (L) setTimeout(() => H().ding(true), 300);
      }
      return ok;
    }
    async function collect() {
      if (busy || !(S.ready > 0)) return; busy = true;
      const r = wrap.getBoundingClientRect(), to = $('cwGearsBox').getBoundingClientRect();
      [...world.querySelectorAll('.ct-bub')].forEach((b, i) => {
        const br = b.getBoundingClientRect(), f = document.createElement('div'); f.className = 'cw-fly'; f.innerHTML = gear(16);
        f.style.left = br.left + br.width / 2 - r.left + 'px'; f.style.top = br.top + br.height / 2 - r.top + 'px'; wrap.append(f);
        requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transitionDelay = i * 60 + 'ms'; f.style.transform = `translate(${to.left + 20 - br.left - br.width / 2}px,${to.top + 16 - br.top - br.height / 2}px) scale(.6)`; f.style.opacity = '.3'; }));
        setTimeout(() => f.remove(), 1000 + i * 60);
      });
      try {
        const g = await rpc('city_collect'); H().ding(true); collectedOnce = true;
        setTimeout(() => { $('cwGearsBox').classList.remove('bump'); void $('cwGearsBox').offsetWidth; $('cwGearsBox').classList.add('bump'); }, 800);
        await load(); redraw(); drawCards(); onChange && onChange(); tip(`+${g.gears} ⚙ — жители собрали доход. Загляни завтра!`); setTimeout(() => tip(mode ? $('cwTip').textContent : ''), 2600);
      } catch (e) { toast(`<h3>Не получилось</h3><p>${esc(e.message)}</p>`); }
      busy = false;
    }
    // ---------- земля: участки 4×4 ----------
    const plotOption = (px, py) => (S.plot_options || []).find((o) => o.px === px && o.py === py);
    function startPlot() {
      if (racing) return;
      if (!(S.plot_options || []).length) return tip('Дальше город пока не растёт — строй на своей земле.');
      if (mode && mode.kind === 'plot') return cancel();
      mode = { kind: 'plot' };
      tip('Земля — участками 4×4. Нажми на подсвеченную землю с ценником и купи её.');
      redraw(); drawCards();
    }
    function buyPlot(o) {
      if (!o) return;
      if (S.gears < o.price) return poor(`<h3>Новый участок</h3><p>Участок 4×4 стоит <b>${o.price} ⚙</b>, а у тебя ${S.gears}. Заработай шестерёнки: победа в Мемо — до 14 ⚙, задачка — 2 ⚙.</p>`);
      const d = H().overlay(`<div class="city-sheet"><h3>Новый участок</h3><p>Четыре на четыре клетки рядом с городом: со своей рекой, холмами и, может быть, горами. Стоит <b>${o.price} ⚙</b>, у тебя ${S.gears} ⚙.</p><div class="hero-btns" style="justify-content:center"><button type="button" class="hero-b main" data-a="y">Купить участок</button><button type="button" class="hero-b" data-a="n">Не сейчас</button></div></div>`);
      d.box.addEventListener('click', async (e) => {
        const btn = e.target.closest('[data-a]'); if (!btn) return; d.close();
        if (btn.dataset.a !== 'y') return;
        if (await act('city_plot_buy', { p_px: o.px, p_py: o.py })) {
          H().ding(true); mode = null;
          if (!touched) fit();
          applyCam(); drawGhost(); drawCards();
          tip('Земля твоя! Проложи дорогу и строй.');
          setTimeout(() => tip(''), 3200);
        }
      });
    }

    // ---------- пересоздать город (только админ): постройки, природа, участки и шаги первого вечера ----------
    async function resetCity() {
      if (racing || busy) return;
      const d = H().overlay(`<div class="city-sheet"><h3>Пересоздать город?</h3><p>Сбросятся все постройки, природа, участки земли и шаги «Первого вечера». Шестерёнки, гараж и прогресс курса останутся.</p><p style="font-size:13px;color:#8a6d1f">Это действие не отменить.</p><div class="hero-btns" style="justify-content:center"><button type="button" class="hero-b main" data-a="y">Пересоздать</button><button type="button" class="hero-b" data-a="n">Не сейчас</button></div></div>`);
      d.box.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-a]'); if (!b) return; d.close();
        if (b.dataset.a !== 'y') return;
        busy = true;
        try {
          await rpc('city_reset');
          claimed.clear(); collectedOnce = false; mode = null; touched = false;
          await load();
          try { const land = await rpc('city_make_land'); if (land && land.added > 0) await load(); } catch (err) { /* миграция ещё не применена */ }
          try { localStorage.setItem('cityEra', S.era); } catch (err) {}
          fit(); applyCam(); redraw(); drawCards(); onChange && onChange();
          tip('Город пересоздан — строй заново!');
          setTimeout(() => tip(''), 3200);
        } catch (err) { toast(`<h3>Не получилось</h3><p>${esc(err.message)}</p>`); }
        busy = false;
      });
    }

    // ---------- забрать готовые детали с постройки ----------
    const localSeen = (k) => { try { return !!localStorage.getItem('city:' + k); } catch (e) { return true; } };
    const localMark = (k) => { try { localStorage.setItem('city:' + k, '1'); } catch (e) {} };
    const congrats = (html) => { const o = H().overlay(`<div class="city-sheet"><div class="hero-bits">${H().bits()}</div>${html}<div class="hero-btns" style="justify-content:center"><button type="button" class="hero-b main">Здорово!</button></div></div>`); o.box.querySelector('.hero-b').onclick = o.close; H().ding(true); };
    const loadParts3D = () => (window.Parts3D ? Promise.resolve() : new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = '/parts3d.js';
      s.onload = ok; s.onerror = no;
      document.head.append(s);
    }));
    const isMissing = (e) => /PGRST202|Could not find the function|schema cache/i.test(String((e && e.message) || e));
    // приёмка: что показали приборы и какие дефекты остались
    function partAcceptance(r, res, after) {
      const name = PART_NAME[res.kind] || 'Деталь';
      const fv = (v, step) => { const d = !step || step >= 1 ? 0 : step >= 0.1 ? 1 : step >= 0.01 ? 2 : 3; return Number(v).toFixed(d).replace('.', ','); };
      const rows = ((r.ops) || []).map((o) => `<tr><td>${esc(o.title)}</td><td>${esc(fv(o.value, o.step))} ${esc(o.unit || '')}</td><td>${esc(o.tol || '')}</td><td class="${o.ok ? 'ok' : 'bad'}">${o.ok ? '✓' : '✗'}</td></tr>`).join('');
      const defs = (res.defects && res.defects.length ? res.defects : r.defects) || [];
      const q = res.quality || r.quality || 1;
      const o = H().overlay(`<div class="city-sheet"><h3>${esc(name)} · собрана</h3>` +
        (rows ? `<table class="p3d-rep"><tr><th>Операция</th><th>Замер</th><th>Допуск</th><th></th></tr>${rows}</table>` : '') +
        (defs.length ? `<ul class="p3d-defects">${defs.map((d) => `<li><b>${esc(d.title || '')}.</b> ${esc(d.text || '')}</li>`).join('')}</ul>` : '<p class="gr-slot-state gr-ok">Все замеры в допуске — дефектов нет.</p>') +
        `<p><b>${partStars(q)}</b> ${res.part ? esc(res.part) + ' · ' : ''}${(PART_QUAL[q] || {}).n || ''}${res.base ? ` · база ★${res.base}, точность ${res.skill != null ? res.skill : ''}%` : ''}</p>` +
        `<p class="pt-note">${defs.length ? 'Дефекты снизили качество — деталь будет слабее. В гараже её можно переделать.' : 'Деталь уйдёт на склад — потом поставь её на машину в гараже.'}</p>` +
        (!res.base && defs.length ? '<p class="pt-note" style="color:#a65435"><b>В базе старая версия сборки</b> — дефекты показаны, но качество не уменьшили. Примените <b>20261210000083_workshop_process.sql</b> в Supabase.</p>' : '') +
        `<div class="hero-btns" style="justify-content:center"><button type="button" class="hero-b main">Готово</button></div></div>`);
      o.box.querySelector('.hero-b').onclick = () => { o.close(); if (after) setTimeout(after, 250); };
    }
    async function collectPart(x, y) {
      if (busy) return;
      const j = jobAt(x, y);
      if (!j) return;
      const finish = async (r) => {
        try {
          let data;
          try {
            data = await rpc('city_collect_part_v2', { p_x: x, p_y: y, p_pos: r.pos, p_timing: r.timing, p_report: { score: r.score, defects: r.defects || [], ops: r.ops || [] } });
          } catch (e) {
            if (!isMissing(e)) throw e;
            data = await rpc('city_collect_part', { p_x: x, p_y: y, p_pos: r.pos, p_timing: r.timing });
            data.defects = r.defects || []; data.score = r.score;
          }
          H().ding(true);
          const name = PART_NAME[data.kind] || 'деталь';
          await load(); redraw(); drawCards(); onChange && onChange();
          tip(`Собрал: ${data.part || name} ${partStars(data.quality)} · ${data.qty} шт${data.quality === 5 ? ' — идеально!' : ''}`);
          setTimeout(() => tip(''), 3600);
          let after = null;
          if (!localSeen('partFirst')) {
            localMark('partFirst');
            after = () => congrats(`<h3>Первая деталь!</h3><p>${esc(data.part || name)} ${partStars(data.quality)} — теперь её можно поставить на машину в гараже.</p>`);
          } else if (data.quality === 5 && !localSeen('partGold')) {
            localMark('partGold');
            after = () => congrats(`<h3>Золотая деталь!</h3><p>${esc(data.part || name)} ★★★★★ — идеальная сборка. Скорее в гараж!</p>`);
          }
          partAcceptance(r, data, after);
        } catch (e) { tip(e.message); }
      };
      try {
        await loadParts3D();
        const started = await window.Parts3D.open({ kind: j.kind, quality: j.quality, mode: 'make', onDone: (r) => finish(r), onCancel: () => tip('Сборка остановлена — деталь осталась в мастерской') });
        if (!started) finish({ pos: 70, timing: 70, score: 70, defects: [], ops: [] });
      } catch (e) { finish({ pos: 70, timing: 70, score: 70, defects: [], ops: [] }); }
    }

    // ---------- жители: мастерские и обычная работа ----------
    function openWorkers(x, y) {
      const code = codeAt(x, y), it = item(code), workshop = WORKSHOP.has(code);
      const j = jobAt(x, y), w = j ? j.workers : 0, slots = it.jobs ?? (workshop ? 3 : 0);
      const kind = WORK_KIND[code] || '';
      const busy = S.jobs_used ?? (S.jobs || []).reduce((a, q) => a + (q.workers || 0), 0);
      const free = S.pop_free ?? Math.max(0, (S.pop_total ?? busy) - busy);
      const o = H().overlay(`<div class="city-sheet"><h3>${esc(it.title)}<span class="cw-zone${it.zone === 'home' ? ' home' : ''}">${it.zone === 'industry' ? '🏭 промзона' : it.zone === 'home' ? '🏠 жилая' : '🏘 работа'}</span></h3>` +
        (workshop
          ? `<p>Здесь делают: <b>${esc(kind.toLowerCase())}</b>. Деталь — раз в 15 минут, даже когда город закрыт.</p>`
          : `<p>Здесь работают жители: каждый приносит <b>+1 ⚙ в день</b>. Сейчас: <b>+${w} ⚙/день</b>.</p>`) +
        `<p>Работают: <b>${w} из ${slots}</b> · свободных жителей: <b>${free}</b></p>` +
        (workshop
          ? (j && j.pending > 0 ? `<p class="pt-note">Готово ${j.pending} — забери над мастерской в городе.</p>`
            : (j ? `<p class="pt-note">Следующая деталь — через ${Math.max(1, Math.ceil((j.ready_in || 0) / 60))} мин.</p>` : ''))
          : `<p class="pt-note">Обычная работа не мешает мастерским: одни жители делают детали, другие — приносят монеты.</p>`) +
        (workshop ? `<p class="pt-note">Деталь собирают руками: у каждой свой техпроцесс с приборами. База — до ★4 (рабочие, эпоха, мастерство), дальше точность добавляет звезду, а каждая ошибка оставляет дефект и снижает ★.</p>` : '') +
        `<div class="hero-btns" style="justify-content:center"><button type="button" class="hero-b" data-w="-1" ${w <= 0 ? 'disabled' : ''}>−</button>` +
        `<button type="button" class="hero-b main" data-w="1" ${w >= slots || free <= 0 ? 'disabled' : ''}>+</button></div>` +
        `<div class="hero-btns" style="justify-content:center"><button type="button" class="hero-b" data-w="0">Готово</button></div></div>`);
      o.box.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-w]'); if (!b) return;
        const dw = +b.dataset.w; o.close();
        if (!dw) return;
        if (await act('city_assign', { p_x: x, p_y: y, p_workers: Math.max(0, Math.min(slots, w + dw)) })) openWorkers(x, y);
      });
    }
    const JOB_ICON = { field: '🌾', stall: '🏪', garden: '🌿', ferris: '🎡', watermill: '💧', windmill: '🌬', solar: '☀️', lab: '🔭', leonardo: '🛠' };

    // что нужно городу: жильё, работа, промзона — мягкие подсказки, без штрафов
    function needsData() {
      const pop = S.pop_total || 0, free = S.pop_free || 0, jobs = S.jobs_total || 0, used = S.jobs_used || 0;
      const workshops = (S.tiles || []).filter((t) => WORKSHOP.has(t.c)).length;
      const parts = (S.parts || []).reduce((a, p) => a + (p.qty || 0), 0);
      const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));
      const home = clamp((jobs - pop) * 18 + (pop < 8 ? 30 : 0) + (free === 0 && jobs > 0 ? 15 : 0));
      const work = clamp((free - Math.max(0, jobs - used)) * 16 + (free > 2 ? 25 : 0) + (jobs === 0 ? 20 : 0));
      const industry = clamp((workshops === 0 ? 85 : workshops === 1 ? 60 : workshops < 3 ? 35 : 15) + (parts < 2 ? 10 : 0));
      const items = [
        { k: 'home', icon: '🏠', label: 'Жильё', v: home, cat: 'home', btn: 'К домам', adv: 'В городе есть работа, но не хватает жителей — построй дом.' },
        { k: 'work', icon: '👷', label: 'Работа', v: work, cat: 'work', btn: 'К работе', adv: 'Жителям не хватает работы — построй поле, рынок или мастерскую.' },
        { k: 'industry', icon: '🏭', label: 'Промзона', v: industry, cat: 'work', btn: 'К мастерским', adv: 'Деталей мало — построй мастерскую подальше от домов.' }
      ];
      const top = items.slice().sort((a, b) => b.v - a.v)[0];
      return { items, top, balanced: top.v < 30 };
    }

    function needsHtml() {
      const n = needsData();
      return `<div class="cp-needs"><h4>Что нужно городу</h4>` +
        n.items.map((q) => `<div class="cp-need"><span class="ni">${q.icon}</span><span class="nl">${q.label}</span><i><b style="width:${q.v}%"></b></i><em>${q.v}</em></div>`).join('') +
        (n.balanced
          ? '<p class="pt-note">Город сбалансирован — можно строить для красоты и новых идей.</p>'
          : `<p class="pt-note">${n.top.adv} <button type="button" class="cp-link" data-cat="${n.top.cat}">${n.top.btn} →</button></p>`) +
        `</div>`;
    }

    function budgetHtml() {
      const b = S.budget;
      if (!b) {
        return `<p class="pt-note">Бюджет появится после миграции 86. Пока можно смотреть доход над постройками.</p>` + needsHtml();
      }
      const rows = [
        ['buildings', '🏘', 'Постройки'], ['groups', '🧩', 'Группы клеток'],
        ['jobs', '👷', 'Работа жителей'], ['industry', '🏭', 'Промзона']
      ].map(([k, icon, label]) => `<div class="cp-brow"><span class="bl"><i>${icon}</i>${label}</span><b>+${b[k] || 0} ⚙</b></div>`).join('');
      const ready = b.collected ? 0 : (b.ready || 0);
      return `<div class="cp-sum"><b>${b.total || 0} ⚙</b><span>в день · предел ${b.cap || 60}</span></div>` +
        `<div class="cp-brows">${rows}<div class="cp-brow total"><span>Итого</span><b>${b.total || 0} ⚙</b></div></div>` +
        `<p class="pt-note">${b.collected ? 'Доход за сегодня уже собран — приходи завтра.' : ready > 0 ? `Можно собрать <b>${ready} ⚙</b>.` : 'Построй что-нибудь с доходом — и бюджет начнёт расти.'}</p>` +
        (b.collected ? '' : `<div class="hero-btns" style="justify-content:center"><button type="button" class="hero-b main" data-collect="1" ${ready <= 0 ? 'disabled' : ''}>Собрать ${ready} ⚙</button></div>`) +
        needsHtml();
    }

    function contractsHtml() {
      const list = S.contracts;
      if (!Array.isArray(list)) return `<p class="pt-note">Заказы появятся после миграции 86.</p>`;
      if (!list.length) return `<p class="pt-note">Сегодня заказов нет — загляни завтра.</p>`;
      return `<p class="pt-note">Город просит детали: сдай нужное количество — получишь шестерёнки. Заказы обновляются каждый день.</p>` +
        `<div class="cp-contracts">${list.map((c) => `<div class="cp-contract${c.claimed ? ' done' : ''}">` +
          `<span class="ci">${partIcon(c.kind, c.quality, 34)}</span>` +
          `<span class="cn"><b>${esc(c.title)}</b><small>Нужно ${c.qty} шт · ★${c.quality}+ · на складе ${c.have}</small></span>` +
          `<span class="cr"><b>+${c.reward} ⚙</b>${c.claimed ? '<em>сдано</em>' : `<button type="button" data-claim="${c.id}" ${c.ready ? '' : 'disabled'}>Сдать</button>`}</span>` +
          `</div>`).join('')}</div>` +
        `<p class="pt-note">Подойдут детали этого вида с ★ не ниже указанной. Сдаются самые дешёвые из подходящих.</p>`;
    }

    function workHtml() {
      const cells = (S.tiles || []).filter((t) => (item(t.c).jobs ?? (WORKSHOP.has(t.c) ? 3 : 0)) > 0);
      const busy = S.jobs_used ?? (S.jobs || []).reduce((a, q) => a + (q.workers || 0), 0);
      const free = S.pop_free ?? Math.max(0, (S.pop_total ?? busy) - busy);
      const rows = cells.sort((a, b) => (zoneOf(b.c) === 'industry') - (zoneOf(a.c) === 'industry') || a.y - b.y || a.x - b.x).map((t) => {
        const it = item(t.c), j = jobAt(t.x, t.y), w = j ? j.workers : 0, slots = it.jobs ?? (WORKSHOP.has(t.c) ? 3 : 0);
        const workshop = WORKSHOP.has(t.c), kind = WORK_KIND[t.c];
        const ikind = (j && j.kind) || { wheelshop: 'wheels', smithy: 'axle', garage: 'engine', sawmill: 'body' }[t.c];
        const sub = workshop
          ? `Мастерская · делает ${esc((kind || 'детали').toLowerCase())} · ${j && j.pending ? `готово ${j.pending}` : 'деталь раз в 15 минут'}`
          : `Обычная работа · +${w} ⚙ в день`;
        return `<div class="cj-row"><span class="cj-ic">${workshop ? partIcon(ikind, (j && j.quality) || 1, 24) : (JOB_ICON[t.c] || '🏘')}</span>` +
          `<span class="cj-nm"><b>${esc(it.title)}</b><small>${sub}</small></span>` +
          `<span class="cj-ctl"><button type="button" data-j="${t.x}:${t.y}:-1" ${w <= 0 ? 'disabled' : ''}>−</button><b>${w}/${slots}</b><button type="button" data-j="${t.x}:${t.y}:1" ${w >= slots || free <= 0 ? 'disabled' : ''}>+</button></span></div>`;
      }).join('');
      return `<div class="cj-head"><span>Жителей: <b>${S.pop_total ?? 0}</b> · свободны: <b>${free}</b> · заняты: <b>${busy}</b></span></div>` +
        (cells.length ? `<div class="cj-list">${rows}</div>` : '<p class="pt-note">Пока негде работать. Построй <b>поле</b> или <b>рынок</b> (обычная работа) или мастерскую (детали) — жители придут сами.</p>') +
        `<p class="pt-note">Обычная работа приносит <b>+1 ⚙ в день</b> за жителя. В мастерских жители делают детали для машины.</p>`;
    }

    // один общий экран города: работа, бюджет, заказы
    function openCity(tab = 'work') {
      if (tab === 'budget' && !S.budget) tab = 'work';
      if (tab === 'contracts' && !S.contracts) tab = 'work';
      let cur = tab;
      const readyC = (S.contracts || []).filter((c) => c.ready && !c.claimed).length;
      const o = H().overlay(`<div class="city-sheet city-panel" style="text-align:left"><h3>Город</h3>` +
        `<div class="cp-tabs">` +
        `<button type="button" data-cp="work"${cur === 'work' ? ' class="on"' : ''}>👷 Работа</button>` +
        (S.budget ? `<button type="button" data-cp="budget"${cur === 'budget' ? ' class="on"' : ''}>💰 Бюджет</button>` : '') +
        (S.contracts ? `<button type="button" data-cp="contracts"${cur === 'contracts' ? ' class="on"' : ''}>📜 Заказы${readyC ? ` · ${readyC}` : ''}</button>` : '') +
        `</div><div id="cpBody"></div>` +
        `<div class="hero-btns" style="justify-content:center"><button type="button" class="hero-b main">Готово</button></div></div>`);
      const body = o.box.querySelector('#cpBody');
      const tabs = [...o.box.querySelectorAll('[data-cp]')];
      const render = () => { body.innerHTML = cur === 'work' ? workHtml() : cur === 'budget' ? budgetHtml() : contractsHtml(); tabs.forEach((b) => b.classList.toggle('on', b.dataset.cp === cur)); };
      tabs.forEach((b) => { b.onclick = () => { cur = b.dataset.cp; render(); }; });
      o.box.querySelector('.hero-b.main').onclick = o.close;
      render();
      o.box.addEventListener('click', async (e) => {
        const j = e.target.closest('[data-j]');
        if (j) {
          const [x, y, d] = j.dataset.j.split(':').map(Number);
          const t = occ[key(x, y)]; if (!t) return;
          const slots = item(t.c).jobs ?? (WORKSHOP.has(t.c) ? 3 : 0), w = (jobAt(x, y) || {}).workers || 0;
          o.close();
          if (await act('city_assign', { p_x: x, p_y: y, p_workers: Math.max(0, Math.min(slots, w + d)) })) openCity('work');
          return;
        }
        const cl = e.target.closest('[data-claim]');
        if (cl) {
          o.close();
          try {
            const r = await rpc('city_contract_claim', { p_id: +cl.dataset.claim });
            H().ding(true); await load(); redraw(); drawCards(); drawHud();
            tip(`+${r.reward} ⚙ — заказ сдан!`); setTimeout(() => tip(''), 3200);
            openCity('contracts');
          } catch (err) { tip(err.message); }
          return;
        }
        const co = e.target.closest('[data-collect]');
        if (co) {
          o.close();
          try {
            const g = await rpc('city_collect'); H().ding(true);
            await load(); redraw(); drawCards(); drawHud(); onChange && onChange();
            tip(`+${g.gears} ⚙ — доход собран.`); setTimeout(() => tip(''), 3200);
            openCity('budget');
          } catch (err) { tip(err.message); }
          return;
        }
        const ca = e.target.closest('[data-cat]');
        if (ca) { o.close(); cat = ca.dataset.cat; drawCards(); }
      });
    }
    const openJobs = () => openCity('work');

    // «Ещё» на телефоне: участок, склад и пересоздание города — без свалки кнопок на карте
    function openMore() {
      const land = (S.plot_options || [])[0];
      const parts = (S.parts || []).reduce((a, p) => a + (p.qty || 0), 0);
      const o = H().overlay(`<div class="city-sheet" style="text-align:left"><h3>Ещё</h3>` +
        `<div class="cp-more">` +
        `<button type="button" data-more="land"${land ? '' : ' disabled'}><b>＋ Участок</b><small>${land ? `от ${land.price} ⚙` : 'рядом пока нет свободной земли'}</small></button>` +
        `<button type="button" data-more="parts"><b>📦 Склад деталей</b><small>${parts} ${plural(parts, 'деталь', 'детали', 'деталей')}</small></button>` +
        (S.admin ? `<button type="button" data-more="reset"><b>↺ Город заново</b><small>начать первый вечер</small></button>` : '') +
        `</div><div class="hero-btns" style="justify-content:center"><button type="button" class="hero-b main">Готово</button></div></div>`);
      o.box.querySelector('.hero-b.main').onclick = o.close;
      o.box.addEventListener('click', (e) => {
        const b = e.target.closest('[data-more]'); if (!b) return;
        const what = b.dataset.more;
        o.close();
        if (what === 'land') startPlot();
        else if (what === 'parts') openParts();
        else if (what === 'reset') resetCity();
      });
    }
    function openParts() {
      const parts = S.parts || [];
      const eco = !!S.budget;
      const rows = ['wheels', 'axle', 'engine', 'body'].map((k) => {
        const list = parts.filter((p) => p.kind === k && p.qty > 0).sort((a, b) => b.quality - a.quality);
        return `<div class="pt-row"><b>${PART_NAME[k]}</b>${list.length
          ? list.map((p) => `<span class="pt-item"><span class="pt-q" style="--q:${PART_QUAL[p.quality].c}">${partIcon(p.kind, p.quality, 22)}${partStars(p.quality)} ${PART_QUAL[p.quality].n} · ${p.qty} шт</span>`
            + (eco ? `<button type="button" class="pt-sell" data-sell="${p.kind}:${p.quality}" title="Продать за ${(2 + 3 * p.quality)} ⚙" aria-label="Продать">⚙</button>` : '')
            + (S.admin ? `<button type="button" class="pt-del" data-del="${k}:${p.quality}" title="Удалить деталь" aria-label="Удалить">✕</button>` : '')
            + '</span>').join('')
          : '<span class="pt-empty">пока нет</span>'}</div>`;
      }).join('');
      const o = H().overlay(`<div class="city-sheet"><h3>Склад деталей</h3>` +
        `<p>Детали делают рабочие в мастерских. База качества — до ★4, дальше ★ решает сборка: точность добавляет звезду, ошибки оставляют дефекты.</p>` +
        `<div class="pt-list">${rows}</div>` +
        (parts.length ? '' : `<p class="pt-note">Пока пусто: построй мастерскую и найми жителей — кнопка «👷» в панели здания. Колёса делает мастерская колесника, ось — кузница, двигатель — автозавод, кузов — лесопилка.</p>`) +
        `<p class="pt-note">Цвет: серая — обычная, зелёная — хорошая, синяя — редкая, фиолетовая — отличная, золотая — лучшая.</p>` +
        `<p class="pt-note">Детали копятся в мастерских: забери их с постройки (значок с иконкой), потом ставь на машину в гараже. ${eco ? 'Лишние можно продать: ⚙ — по 2 + 3·★ за штуку.' : 'Склад заполнен — удали лишние кнопкой ✕.'}</p>` +
        `<div class="hero-btns" style="justify-content:center"><button type="button" class="hero-b main">Хорошо</button></div></div>`);
      o.box.querySelector('.hero-b').onclick = o.close;
      o.box.addEventListener('click', (e) => {
        const d = e.target.closest('[data-del]'); if (d) { const [k, q] = d.dataset.del.split(':'); dropPart(k, +q, o.close); return; }
        const s = e.target.closest('[data-sell]'); if (s) { const [k, q] = s.dataset.sell.split(':'); o.close(); sellPart(k, +q); }
      });
    }
    // продать лишние детали со склада: 2 + 3·★ за штуку
    function sellPart(kind, quality) {
      const max = (S.parts || []).filter((p) => p.kind === kind && p.quality === quality).reduce((a, p) => a + p.qty, 0);
      if (!max) return;
      const price = 2 + 3 * quality;
      const o = H().overlay(`<div class="city-sheet"><h3>Продать деталь?</h3>` +
        `<p>${partIcon(kind, quality, 30)} ${PART_NAME[kind]} ${partStars(quality)} · на складе ${max} шт.</p>` +
        `<p>Цена: <b>${price} ⚙</b> за штуку. Всего за всё: <b>${price * max} ⚙</b>.</p>` +
        `<p class="pt-note">Детали нужны для машины и заказов города — продавай только лишние.</p>` +
        `<div class="hero-btns" style="justify-content:center">` +
        `<button type="button" class="hero-b" data-s="1">Продать 1</button>` +
        `<button type="button" class="hero-b main" data-s="all">Продать все (${max})</button>` +
        `<button type="button" class="hero-b" data-s="">Отмена</button></div></div>`);
      o.box.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-s]'); if (!b) return; o.close();
        if (!b.dataset.s) return;
        const n = b.dataset.s === 'all' ? max : 1;
        try {
          const r = await rpc('city_part_sell', { p_kind: kind, p_quality: quality, p_qty: n });
          await load(); redraw(); drawCards(); drawHud();
          tip(`+${r.price} ⚙ — продал ${n} ${plural(n, 'деталь', 'детали', 'деталей')}`);
          setTimeout(() => tip(''), 2800);
          openParts();
        } catch (err) { tip(err.message); }
      });
    }
    // удалить детали со склада: по одной или все (склад не бесконечный)
    function dropPart(kind, quality, closeBox) {
      const max = (S.parts || []).filter((p) => p.kind === kind && p.quality === quality).reduce((a, p) => a + p.qty, 0);
      if (!max) return;
      const q = PART_QUAL[quality];
      const o = H().overlay(`<div class="city-sheet"><h3>Удалить деталь?</h3>` +
        `<p>${partIcon(kind, quality, 30)} ${PART_NAME[kind]} ${partStars(quality)} (${q.n}) · на складе ${max} шт.</p>` +
        `<p class="pt-note">Место освободится — мастера смогут отдать новые детали.</p>` +
        `<div class="hero-btns" style="justify-content:center">` +
        `<button type="button" class="hero-b" data-d="1">Удалить 1</button>` +
        `<button type="button" class="hero-b main" data-d="all">Удалить все (${max})</button>` +
        `<button type="button" class="hero-b" data-d="">Отмена</button></div></div>`);
      o.box.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-d]'); if (!b) return; o.close();
        if (!b.dataset.d) return;
        const n = b.dataset.d === 'all' ? max : 1;
        if (closeBox) closeBox();
        try {
          await rpc('city_part_drop', { p_kind: kind, p_quality: quality, p_qty: n });
          await load(); redraw(); drawCards();
          tip(`Удалил ${n} ${plural(n, 'деталь', 'детали', 'деталей')}`);
          setTimeout(() => tip(''), 2600);
          openParts();
        } catch (err) { tip(err.message); }
      });
    }

    // ---------- гонка: трасса по дорогам города (или кольцо вокруг), время каждой машины посчитал сервер ----------
    const isRoad = (x, y) => ['road', 'bridge'].includes(codeAt(x, y));
    function trackCells(ring) {
      let best = [];
      if (!ring) { // самый длинный путь по дорогам (поиск в глубину с пределом шагов)
        const roads = (S.tiles || []).filter((t) => isRoad(t.x, t.y)), deg = (t) => SIDES.filter(([dx, dy]) => isRoad(t.x + dx, t.y + dy)).length;
        const ends = roads.filter((t) => deg(t) <= 1), seen = new Set(); let steps = 0;
        const dfs = (x, y, acc) => {
          if (++steps > 30000) return; if (acc.length > best.length) best = acc.slice();
          for (const [dx, dy] of SIDES) { const nx = x + dx, ny = y + dy, k = key(nx, ny); if (seen.has(k) || !isRoad(nx, ny)) continue; seen.add(k); acc.push([nx, ny]); dfs(nx, ny, acc); acc.pop(); seen.delete(k); }
        };
        for (const t of (ends.length ? ends : roads).slice(0, 8)) { seen.clear(); seen.add(key(t.x, t.y)); dfs(t.x, t.y, [[t.x, t.y]]); }
      }
      if (best.length >= 2) return { pts: best.map(([x, y]) => scr(x, y)), loop: false };
      // кольцо вокруг города — по краю купленной земли (или поля эпохи, если участков ещё нет)
      const N = hasPlots() ? 4 * Math.max(...S.plots.map((p) => Math.max(Math.abs(p.px), Math.abs(p.py)))) + 2 : S.radius + 1;
      const c = [];
      for (let x = -N; x < N; x++) c.push([x, -N]); for (let y = -N; y < N; y++) c.push([N, y]); for (let x = N; x > -N; x--) c.push([x, N]); for (let y = N; y > -N; y--) c.push([-N, y]);
      return { pts: c.map(([x, y]) => scr(x, y)), loop: true };
    }
    function polyline(T) { // трасса: кольцо — два круга, дорога — туда и обратно
      let p = T.pts.slice();
      if (T.loop) p = [...p, ...p, p[0]]; else p = [...p, ...p.slice(0, -1).reverse()];
      const len = [0]; for (let i = 1; i < p.length; i++) len.push(len[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
      const at = (u) => { const d = Math.max(0, Math.min(1, u)) * len[len.length - 1]; let i = 1; while (i < len.length - 1 && len[i] < d) i++; const a = p[i - 1], b = p[i], k = (d - len[i - 1]) / Math.max(1e-6, len[i] - len[i - 1]); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, b[0] - a[0], b[1] - a[1]]; };
      return { at };
    }
    const KIND = { me: 'это ты', player: 'машина игрока', bot: 'тренировочная' };
    // перед гонкой — короткая сводка: трасса, соперники, награда и как стать быстрее
    function raceMenu() {
      if (racing || busy) return;
      const roads = (S.tiles || []).filter((t) => isRoad(t.x, t.y)).length;
      const ring = roads < 4;
      const deg = (t) => SIDES.filter(([dx, dy]) => isRoad(t.x + dx, t.y + dy)).length;
      const turns = ring ? 4 : (S.tiles || []).filter((t) => isRoad(t.x, t.y) && deg(t) !== 2).length;
      const prize = S.prize_left;
      const o = H().overlay(`<div class="city-sheet" style="text-align:left"><h3>🏁 Гонка по городу</h3>` +
        `<p>${ring ? 'Пока нет дороги из четырёх клеток — машины едут по кольцу вокруг города. Проложи улицы, и трасса пойдёт по ним.' : `Трасса — по твоим улицам: <b>${roads}</b> ${plural(roads, 'клетка', 'клетки', 'клеток')} дороги${turns ? `, <b>${turns}</b> ${plural(turns, 'поворот', 'поворота', 'поворотов')}` : ''}. Туда и обратно.`}</p>` +
        `<p>Соперники: три машины, подобранные по силе твоей. Время считает сервер, поэтому гонка честная.</p>` +
        `<p>Награда за место: <b>6 · 3 · 1 ⚙</b>. ${prize === undefined ? 'Первые 5 гонок в день — с наградой.' : prize ? `Сегодня осталось <b>${prize}</b> ${plural(prize, 'гонка', 'гонки', 'гонок')} с наградой.` : 'Награды на сегодня закончились — это тренировка.'}</p>` +
        `<p class="pt-note">Быстрее едут: мощный двигатель на прямых, сцепление колёс в поворотах, обтекаемый кузов и лёгкая машина. Детали выше ★ — в мастерской города.</p>` +
        `<div class="hero-btns" style="justify-content:center"><button type="button" class="hero-b main" data-r="go">Поехали!</button>${onGarage ? '<button type="button" class="hero-b" data-r="garage">🔧 В гараж</button>' : ''}<button type="button" class="hero-b" data-r="">Позже</button></div></div>`);
      o.box.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (!b) return; o.close(); if (b.dataset.r === 'go') race(); if (b.dataset.r === 'garage' && onGarage) onGarage(); });
    }
    async function race() {
      if (racing || busy) return;
      const btn = $('cwRace'); btn.disabled = true;
      try { if (!window.Garage && window.need) await window.need('garage'); } catch (e) {}
      if (!window.Garage) { btn.disabled = false; return toast('<h3>Гонка не загрузилась</h3><p>Проверьте интернет и обновите страницу.</p>'); }
      Garage.style();
      let R; try { R = await rpc('race_start'); } catch (e) { btn.disabled = false; return toast(`<h3>Гонка не началась</h3><p>${esc(e.message)}</p>`); }
      racing = true; mode = null; placeAct(); redraw(); wrap.classList.add('racing'); touched = false; fit(); applyCam();
      const T = trackCells(R.track.ring), L = polyline(T), cars = $('cwCars'), rs = R.racers;
      const maxT = Math.max(...rs.map((q) => +q.time)), DUR = 11000, dur = rs.map((q) => (DUR * q.time) / maxT);
      const col = rs.map((q) => Garage.colorOf(q.parts));
      tip(T.loop ? 'Трасса — вокруг города, два круга. Построй дорогу из 4 клеток и больше — гонки пойдут по твоим улицам!' : `Трасса — по дорогам города: ${R.track.n} ${plural(R.track.n, 'клетка', 'клетки', 'клеток')}, поворотов — ${R.track.turns}. Туда и обратно!`);
      const board = document.createElement('div'); board.className = 'cw-board'; wrap.append(board);
      const draw = (t) => {
        const pos = rs.map((q, i) => { const u = Math.min(1, t / dur[i]), [x, y, dx, dy] = L.at(u), n = Math.hypot(dx, dy) || 1, off = (i - 1.5) * 3.2; return { i, u, x: x - (dy / n) * off, y: y + (dx / n) * off - 2, dir: dx >= 0 ? 1 : -1 }; });
        cars.innerHTML = pos.slice().sort((a, b) => a.y - b.y).map((p) => `<g transform="translate(${f1(p.x)} ${f1(p.y)}) scale(1.45)">${Garage.iso(col[p.i], p.dir)}${rs[p.i].me ? '<path d="M-4-24h8l-4 6z" fill="#e3b341" stroke="#4a2c14" stroke-width="1"/>' : ''}</g>`).join('');
        board.innerHTML = MOBILE
          ? (() => {
              const sorted = pos.slice().sort((a, b) => b.u - a.u || dur[a.i] - dur[b.i]);
              const mine = sorted.find((p) => rs[p.i].me), place = sorted.indexOf(mine) + 1;
              const gap = Math.max(0, (sorted[0].u - mine.u) * DUR / 1000);
              return `<div class="cw-racepos"><b>${place}</b><span>из ${sorted.length}</span><em>${place === 1 ? 'впереди' : `+${gap.toFixed(1)} с`}</em></div>`
                + `<div class="cw-race-dots">${sorted.map((p, k) => `<i class="${rs[p.i].me ? 'me' : ''}" style="--c:${col[p.i]}" title="${esc(rs[p.i].me ? 'Ты' : rs[p.i].name)}">${k + 1}</i>`).join('')}</div>`;
            })()
          : pos.slice().sort((a, b) => b.u - a.u || dur[a.i] - dur[b.i]).map((p, k) => `<div class="${rs[p.i].me ? 'me' : ''}"><span>${k + 1}.</span><i style="background:${col[p.i]}"></i>${esc(rs[p.i].me ? 'Ты' : rs[p.i].name)}${p.u >= 1 ? ' 🏁' : ''}</div>`).join('');
      };
      draw(0);
      const cnt = document.createElement('div'); cnt.className = 'cw-count'; wrap.append(cnt);
      for (const n of ['3', '2', '1', 'Старт!']) { cnt.innerHTML = `<b style="${n.length > 1 ? 'font-size:64px' : ''}">${n}</b>`; H().ding(n.length > 1); await new Promise((ok) => setTimeout(ok, n.length > 1 ? 600 : 800)); }
      cnt.remove();
      const t0 = performance.now(), end = Math.max(...dur) + 500;
      await new Promise((ok) => { const step = (now) => { const t = now - t0; draw(t); if (t < end && el.isConnected) requestAnimationFrame(step); else ok(); }; requestAnimationFrame(step); });
      board.remove(); cars.innerHTML = ''; wrap.classList.remove('racing'); racing = false; btn.disabled = false; tip('');
      S.gears = R.balance ?? S.gears;
      try { await load(); } catch (e) { /* остаёмся с тем, что есть */ }
      drawHud(); drawCards(); onChange && onChange();
      if (!el.isConnected) return;
      const me = rs.find((q) => q.me), win = rs[0];
      const why = R.place === 1 ? 'Твоя машина быстрее всех на этой трассе!' : (() => {
        const s1 = me.stats, s2 = win.stats, tips = [];
        if (s2.pw > s1.pw) tips.push('у победителя мощнее двигатель');
        if (s2.ar > s1.ar) tips.push('его кузов обтекаемее');
        if (s1.fr > s2.fr) tips.push('у тебя больше трение — попробуй подшипники');
        if (s1.ms > s2.ms) tips.push('твоя машина тяжелее');
        if (R.track.turns > 1 && s2.gr > s1.gr) tips.push(`на трассе ${R.track.turns} ${plural(R.track.turns, 'поворот', 'поворота', 'поворотов')} — помогло бы сцепление шин`);
        return tips.length ? 'Почему так: ' + tips.slice(0, 2).join(', ') + '. Загляни в гараж!' : 'Совсем чуть-чуть не хватило — в гонке есть немного удачи. Попробуй ещё!';
      })();
      const o = H().overlay(`<div class="race-res">${R.place === 1 ? `<div class="hero-bits">${H().bits()}</div>` : ''}<small>Гонка в городе</small><h3>${['🏆 Победа!', '🥈 Второе место!', '🥉 Третье место', 'Четвёртое место'][R.place - 1]}</h3>`
        + `<ol>${rs.map((q, i) => `<li class="${q.me ? 'me' : ''}"><b>${i + 1}</b>${Garage.side(q.parts)}<span>${esc(q.name)}<small>${KIND[q.kind] || ''}</small></span><em>${(dur[i] / 1000).toFixed(1)} с</em></li>`).join('')}</ol>`
        + `<p class="why">${esc(why)}</p><p>${R.gears ? `<b>+${R.gears} ⚙</b> за ${R.place} место.${R.prize_left ? ` Гонок с наградой сегодня: ещё ${R.prize_left}.` : ' Это была последняя гонка с наградой на сегодня.'}` : R.prize_left === 0 ? 'Гонки с наградой на сегодня закончились — дальше гоняем для тренировки. Завтра — снова за шестерёнками!' : 'В этот раз без шестерёнок — призы за первые три места.'}</p>`
        + `<div class="hero-btns" style="justify-content:center"><button type="button" class="hero-b main" data-r="again">🏁 Ещё гонка</button>${onGarage ? '<button type="button" class="hero-b" data-r="garage">🔧 В гараж</button>' : ''}<button type="button" class="hero-b" data-r="">Закрыть</button></div></div>`);
      if (R.place === 1) H().ding(true);
      o.box.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (!b) return; o.close(); if (b.dataset.r === 'again') setTimeout(race, 50); if (b.dataset.r === 'garage') onGarage(); });
    }

    // ---------- касания и мышь ----------
    const pts = new Map(); let gest = null;
    svg.addEventListener('pointerdown', (e) => {
      svg.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()]; gest = { pinch: Math.hypot(a[0] - b[0], a[1] - b[1]), s: cam.s, moved: true }; return; }
      const [x, y] = cellAt(e.clientX, e.clientY);
      const onGhost = mode && mode.x != null && (mode.kind === 'build' || mode.kind === 'move') && Math.abs(x - mode.x) + Math.abs(y - mode.y) <= 1;
      gest = { sx: e.clientX, sy: e.clientY, cx: cam.x, cy: cam.y, moved: false, drag: onGhost && !mode.paint };
    });
    svg.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId) || !gest) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2 && gest.pinch) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); zoomAt((gest.s * d) / gest.pinch / cam.s, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); return; }
      const dx = e.clientX - gest.sx, dy = e.clientY - gest.sy;
      if (!gest.moved && Math.hypot(dx, dy) < 7) return;
      gest.moved = true;
      if (gest.drag) { const [x, y] = cellAt(e.clientX, e.clientY - 20); if (x !== mode.x || y !== mode.y) { mode.x = x; mode.y = y; drawGhost(); placeAct(); } return; }
      touched = true; wrap.classList.add('panning'); cam.x = gest.cx - dx / cam.s; cam.y = gest.cy - dy / cam.s; applyCam();
    });
    const end = (e) => {
      if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); wrap.classList.remove('panning');
      if (pts.size || !gest) {
        if (!pts.size) gest = null;
        else if (gest && gest.pinch) { const [q] = [...pts.values()]; gest = { sx: q[0], sy: q[1], cx: cam.x, cy: cam.y, moved: true }; }
        return;
      }
      const g = gest; gest = null; if (g.moved) return;
      tap(e.clientX, e.clientY);
    };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', (e) => { pts.delete(e.pointerId); gest = null; wrap.classList.remove('panning'); });
    // iPhone: щипок по городу увеличивает город, а не всю страницу
    wrap.addEventListener('gesturestart', (e) => e.preventDefault());
    wrap.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
    svg.addEventListener('wheel', (e) => { e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX, e.clientY); }, { passive: false });

    function tap(cx, cy) {
      const hit = document.elementFromPoint(cx, cy), [x, y] = cellAt(cx, cy);
      if (racing) return;
      if (hit && hit.closest('[data-bub]')) return collect();
      if (hit && hit.closest('[data-part]')) { const [px, py] = hit.closest('[data-part]').dataset.part.split(':').map(Number); return collectPart(px, py); }
      // тап мимо постройки закрывает карточку здания
      if (mode && mode.kind === 'sel' && (!inside(x, y) || !codeAt(x, y))) { mode = null; drawGhost(); placeAct(); return; }
      // клик по чужой земле: рядом продаются участки 4×4
      if (!inside(x, y)) {
        if (mode && mode.kind !== 'plot') return tip('Это чужая земля — купи участок рядом с городом.');
        const o = plotOption(plotOf(x), plotOf(y));
        return o ? buyPlot(o) : tip('Это чужая земля — купи участок рядом с городом.');
      }
      if (mode && mode.kind === 'build' && mode.paint) {
        if (!canPlace(mode.code, x, y)[0]) return tip(canPlace(mode.code, x, y)[1] + '. Выбери зелёную клетку.');
        const it = item(mode.code); if (!it.free && it.price > S.gears) { cancel(); return poor(`<h3>Шестерёнки закончились</h3><p>Нужно ${it.price} ⚙. Заработай их прямо сейчас: победа в Мемо — до 14 ⚙, задачка — 2 ⚙.</p>`); }
        fresh = key(x, y); return place(mode.code, x, y);
      }
      if (mode && (mode.kind === 'build' || mode.kind === 'move')) { mode.x = x; mode.y = y; drawGhost(); placeAct(); return; }
      const b = hit && hit.closest('.ct-b'), [bx, by] = b ? [+b.dataset.x, +b.dataset.y] : pick(cx, cy), code = codeAt(bx, by);
      const cell = occ[key(bx, by)];
      if (cell && cell.r) { tip('Это часть природы: реку, горы и холмы не убрать. Строй рядом — мост через реку, мельницу у воды.'); return; }
      if (code === 'hall') {
        mode = null; drawGhost(); placeAct();
        return toast(`${thumb('hall', S.era)}<h3>Сердце города</h3><p>Оно меняется с каждой новой эпохой. Пройди следующий блок курса — и увидишь!</p>`);
      }
      if (code) { mode = { kind: 'sel', x: bx, y: by, code }; tip(''); drawGhost(); placeAct(); return; }
      if (mode) { mode = null; drawGhost(); placeAct(); }
    }
    wrap.addEventListener('click', (e) => {
      const z = e.target.closest('[data-z]');
      if (z) { if (z.dataset.z === '0') fit(), applyCam(); else zoomAt(z.dataset.z === '1' ? 1.3 : 1 / 1.3); return; }
      if (e.target.closest('#cwLand')) return startPlot();
      if (e.target.closest('#cwJobs')) return openCity('work');
      if (e.target.closest('#cwContracts')) return openCity('contracts');
      if (e.target.closest('#cwGearsBox') && S.budget) return openCity('budget');
      if (e.target.closest('#cwParts')) return openParts();
      if (e.target.closest('#cwReset')) return resetCity();
      if (e.target.closest('#cwRace')) return raceMenu();
      if (e.target.closest('#cwGarage')) return onGarage();
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'ok') return confirm();
      if (a.dataset.a === 'cancel') return cancel();
      if (a.dataset.a === 'workers') { const m = mode; mode = null; tip(''); return openWorkers(m.x, m.y); }
      if (a.dataset.a === 'move') { const m = mode; mode = { kind: 'move', code: m.code, from: { x: m.x, y: m.y }, x: m.x, y: m.y }; tip('Перетащи постройку на новое место и нажми ✓'); redraw(); return; }
      if (a.dataset.a === 'sell') {
        const m = mode, it = item(m.code), t = occ[key(m.x, m.y)] || {}; mode = null; tip('');
        act('city_sell', { p_x: m.x, p_y: m.y }, () => { if (m.code === 'bridge') t.c = 'water'; else S.tiles = S.tiles.filter((q) => q !== t); if (it.refund && !t.g) S.gears += it.refund; });
      }
    });
    el.querySelector('.city-tools').addEventListener('click', (e) => {
      const t = e.target.closest('[data-cat]'); if (t) { cat = t.dataset.cat; drawCards(); return; }
      const c = e.target.closest('.city-card'); if (c) startBuild(c.dataset.code);
    });
    const dock = $('cwDock');
    if (dock) dock.addEventListener('click', (e) => {
      const b = e.target.closest('[data-m]'); if (!b) return;
      const what = b.dataset.m;
      if (what === 'build') {
        const city = el.querySelector('.city');
        const open = city && !city.classList.contains('build-open');
        if (open) {
          cat = 'home'; city.classList.add('build-open'); drawCards(); b.classList.add('on');
          const t = b.querySelector('span'); if (t) t.textContent = 'Скрыть';
          tip('Выбери постройку внизу и поставь её на карту.');
          setTimeout(() => tip(''), 2800);
        } else { closeBuildSheet(); tip(''); }
      }
      else if (what === 'city') openCity('work');
      else if (what === 'parts') openParts();
      else if (what === 'garage') onGarage && onGarage();
      else if (what === 'race') raceMenu();
      else if (what === 'more') openMore();
    });
    document.addEventListener('keydown', function onKey(e) { if (!el.isConnected) return document.removeEventListener('keydown', onKey); if (e.key === 'Escape' && mode) cancel(); });
    // пока ребёнок сам не двигал карту — город целиком по размеру окна (и после поворота телефона)
    // город за экраном — анимации спят
    new IntersectionObserver((es) => wrap.classList.toggle('off', !es[0].isIntersecting)).observe(wrap);
    new ResizeObserver(() => { wrapW = wrap.clientWidth; wrapH = wrap.clientHeight; if (!wrapW) return; if (!touched) fit(); applyCam(); }).observe(wrap);

    fit(); applyCam(); redraw(); drawCards();
    // отладочная ручка: посмотреть состояние и перерисовать (используется в проверках, не в интерфейсе)
    window.City.last = { state: () => S, redraw: () => { redraw(); drawCards(); }, drawHud: () => drawHud(), canPlace: (c, x, y) => canPlace(c, x, y), select: (x, y) => { mode = { kind: 'sel', x, y, code: codeAt(x, y) }; redraw(); } };
    const pend = (S.jobs || []).reduce((a, j) => a + (j.pending || 0), 0);
    if (pend) {
      tip(`👷 В мастерских готовы ${pend} ${plural(pend, 'деталь', 'детали', 'деталей')} — забери их с построек.`);
      setTimeout(() => tip(''), 4800);
    } else if (S.ready > 0) tip('Над постройками — доход. Нажми на монетку, чтобы собрать!');
    // новая эпоха: праздник «было → стало» (видно один раз)
    let seen = -1; try { seen = +(localStorage.getItem('cityEra') ?? -1); } catch (e) {}
    if (S.era > seen && seen >= 0) {
      const o = H().overlay(`<div class="city-era"><div class="hero-bits">${H().bits()}</div><small>Новая эпоха!</small><h3>${esc(ERAS[S.era].name)}</h3><div class="pair">${thumb('house', S.era - 1)}<span style="font-size:28px">→</span>${thumb('house', S.era)}</div><p>Город стал больше, а дома перестроились. Открылись новые постройки!</p><div class="hero-btns" style="justify-content:center"><button type="button" class="hero-b main">Строить!</button></div></div>`);
      o.box.querySelector('.hero-b').onclick = o.close; H().ding(true);
    }
    try { localStorage.setItem('cityEra', S.era); } catch (e) {}
  }

  window.City = { open, ERAS, thumb, style };
})();
