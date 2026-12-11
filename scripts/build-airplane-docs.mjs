// Учебные главы «Летательных аппаратов» в структуре PDF «Колеса».
// Данные глав — content/airplane-chapters.json.
// HTML: tmp-airplane-docs/mNN.html; PDF печатается Chrome (см. команды в конце).
import fs from 'node:fs';
import { diagramSvg } from './airplane-diagrams.mjs';
import { resources } from './airplane-resources.mjs';

const data = JSON.parse(fs.readFileSync('content/airplane-course.json', 'utf8'));
const chapters = JSON.parse(fs.readFileSync('content/airplane-chapters.json', 'utf8'));
const mods = data.modules;
if (chapters.length !== mods.length) throw new Error('chapters != modules');

const root = process.cwd().replace(/\\/g, '/');
const font = (f) => `file:///${root}/assets/fonts/${f}`;
const img = (f) => `file:///${root}/assets/docs/airplane/img/${f}`;
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const qs = (m) => { const out = []; const re = /^>\s*\*\*Вопрос\s*(\d+)\.\*\*\s*(.*)$/gm; let x; while ((x = re.exec(m.body))) out.push({ n: x[1], q: x[2] }); return out; };
const qbox = (q) => `<div class="qbox"><span class="qmark">?</span><div><b>Вопрос ${q.n}. ${esc(q.q)}</b><p>Сначала ответь сам, потом сверься с подсказкой в конце.</p></div></div>`;

const imgs2 = ['s01.jpg','s02.jpg','s03.jpg','s04.jpg','s05.jpg','s06.jpg','s07.jpg','s08.jpg','s09.jpg','s10.jpg'];
const caps2 = ['Инженерная тетрадь: крыло и планер','Первые воздушные шары над городом','Планер в полёте над холмами','Аэродинамическая труба братьев Райт','Планер и чертёж: поиск центра тяжести','Устройство крыла: ферма и обшивка','Винт и тяга: самолёт в полёте','Ступени ракеты и орбита','Инженерный стол: чертёж, винты и модели','Испытания бумажных планеров'];
const imgs = ['m01.jpg','m02.jpg','m03.png','m04.jpg','m05.jpg','m06.jpg','m07.jpg','m08.jpg','m09.png','m10.jpg'];
const captions = ['Птица, лист и бумажный планер — разные формы, разные траектории','Воздушные шары и дирижабль: полёт легче воздуха','Четыре силы, которые действуют на аппарат в полёте','Крылья и профиль: форма, которая держит поток','Планер на пальцах: так ищут центр тяжести','Испытание на изгиб: где материал работает сильнее','Винт, резина и ветер — три источника тяги','Ракета и орбита: путь от земли к небу','Метла как инженерная задача: тяга, крыло, руль','Свой аппарат: от чертежа к настоящему полёту'];
const blocks = [1,1,2,2,2,3,3,4,4,5];

const facts = ['Птица машет крыльями, но планер летит без махания: важна не сила взмаха, а поток воздуха.','Монгольфье использовали влажный горячий воздух: он поднимал шар лучше сухого.','Кейли понял главное: подъёмную силу, тягу и управление нужно решать по отдельности.','Братья Райт проверяли крылья в трубе, потому что готовым таблицам не доверяли.','Центр тяжести — не середина крыла: его ищут по всему аппарату.','Труба жёстче стержня при той же массе, поэтому крыло делают полым.','Пено доказал: винт и резина могут тянуть модель, но управление всё равно нужно.','Годдард запустил первую жидкостную ракету всего на 12,5 метра.','У метлы нет крыла, поэтому она не создаёт подъёмную силу.','Братья Райт меняли одну вещь за раз — так и рождается инженерный вывод.'];
const calc=["Если площадь крыла увеличить в 2 раза, при той же скорости подъёмная сила тоже вырастет примерно в 2 раза.","Кубометр воздуха весит около 1,2 кг. Горячий воздух легче, поэтому шар с горячим воздухом поднимается.","При увеличении скорости в 2 раза подъёмная сила растёт примерно в 4 раза — поэтому скорость так важна.","Угол атаки увеличивает подъёмную силу, но только до срыва потока. После срыва крыло резко теряет силу.","Груз 10 г, закреплённый впереди, смещает центр тяжести — и планер начинает опускать нос.","Труба диаметром 10 мм при той же массе жёстче сплошного прутка: материал работает по краям сечения.","При удвоении оборотов тяга винта растёт, но не бесконечно: резина теряет энергию, а винт — эффективность.","7,9 км/с — это около 28 400 км/ч. На такой скорости аппарат успевает «падать мимо» Земли.","Метла массой 2 кг требует подъёмной силы не меньше 20 Н — и это без веса двигателя и пилота.","Чтобы сравнить три версии честно, нужно минимум по три запуска каждой: всего девять, а не один."];
const compare=[[["Крыло","плоское или изогнутое «на глаз»","профиль с закрылками и механизацией"],["Управление","переносом веса тела","рулями и автоматикой"],["Скорость","десятки км/ч у планера","сотни км/ч у лайнера"]],[["Подъёмная сила","дым и горячий воздух без расчёта","горячий воздух или гелий с расчётом"],["Управление","по ветру","балласт, клапан, рули"],["Безопасность","пожары и катастрофы","инертные газы и контроль"]],[["Крыло","плоская пластина","профиль и механизация"],["Тяга","мышцы, ветер","двигатель и винт"],["Управление","телом","рулями и автоматикой"]],[["Профиль","плоская или слегка изогнутая поверхность","рассчитанный профиль"],["Угол атаки","подбирали на глаз","датчики и ограничения"],["Испытания","единичные полёты","труба и компьютер"]],[["Центровка","балансировка телом","расчёт перед вылетом"],["Устойчивость","зависила от удачи","стабилизатор и автоматика"],["Управление","перекос крыла","рули и элероны"]],[["Материал","дерево, ткань, проволока","алюминий и композиты"],["Крыло","гибкое, с нервюрами","полая ферма с обшивкой"],["Прочность","проверяли в полёте","испытания и расчёт"]],[["Тяга","мышцы и ветер","двигатель, винт, реакция"],["Винт","редкая модель","турбовинтовой и вентилятор"],["Энергия","резина и пар","топливо и электричество"]],[["Ракета","идея и порох","жидкостные и твёрдотопливные"],["Орбита","теория","спутники и станции"],["Скорость","не достигалась","7,9 км/с и больше"]],[["Полёт","волшебство","тяга, крыло, управление"],["Аппарат","метла","дрон или автожир"],["Управление","заклинание","контроллер и рули"]],[["Процесс","одна попытка","цикл испытаний"],["Документы","рисунки","чертежи и отчёт"],["Результат","случайный успех","проверенное решение"]]];

function page(inner, num) {
  return `<section class="page">${inner}<div class="foot"><span>Инженерный клуб · курс «Летательные аппараты»</span><span>${num}</span></div></section>`;
}

function timelineHtml(c) {
  return `<div class="timeline">${c.timeline.map(([y, t], k) => `<div class="tl"><span class="tl-dot">${k + 1}</span><b>${esc(y)}</b><p>${esc(t)}</p></div>`).join('')}</div>`;
}

function target(){return `<svg class="hico" viewBox="0 0 32 32" fill="none" stroke="#8c2f1b" stroke-width="2" stroke-linecap="round"><circle cx="16" cy="16" r="11"/><circle cx="16" cy="16" r="6"/><circle cx="16" cy="16" r="2" fill="#8c2f1b"/></svg>`}
function bulb(){return `<svg viewBox="0 0 32 32" width="28" height="28" fill="none" stroke="#b8862b" stroke-width="1.8"><path d="M16 4a8 8 0 0 0-5 14c1.5 1.4 2 3 2 5h6c0-2 .5-3.6 2-5a8 8 0 0 0-5-14z"/><path d="M12 27h8M13 23h6"/></svg>`}
function emblem() {
  return `<svg viewBox="0 0 80 80" fill="none" stroke="#9a3a1b" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="40" cy="40" r="31" opacity=".45"/><path d="M18 44L61 24 48 54 37 45z"/><path d="M61 24L37 45M37 45l-6 16 10-8"/><path d="M12 62c12 5 30 4 46-6" stroke-dasharray="3 5" opacity=".65"/></svg>`;
}

function diagram(i) {
  const wrap = (body) => `<div class="dgm">${body}<p>${['Наблюдение, гипотеза, опыт, вывод','Архимед: вес вытесненного воздуха','Четыре силы в полёте','Профили крыла в потоке','Центр тяжести и равновесие','Изгиб: стержень и труба','Винт, резина и тяга','Ступени и орбита','Метла: тяга, крыло, руль','Цикл инженерного проекта'][i]}</p></div>`;
  const S = `<svg viewBox="0 0 600 190" fill="none" stroke="#6d4a2c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">`;
  const T = (x, y, t, a = 'middle', s = 12) => `<text x="${x}" y="${y}" text-anchor="${a}" font-family="PT Serif,Georgia,serif" font-size="${s}" fill="#5b3d24" stroke="#fbf1dc" stroke-width="4" paint-order="stroke">${t}</text>`;
  const A = (x1, y1, x2, y2, c = '#9a3a1b') => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="3"/><path d="M${x2} ${y2}l-10-5M${x2} ${y2}l10-5" stroke="${c}" stroke-width="2.5"/>`;
  let b = '';
  if (i === 0) {
    b = `<path d="M40 145h520" stroke="#b99d72" stroke-width="1" stroke-dasharray="5 6"/>${A(80, 145, 80, 45)}${A(210, 145, 210, 65)}${A(340, 145, 340, 35)}${A(470, 145, 470, 75)}`;
    b += `<circle cx="80" cy="45" r="18" fill="#f6e8ca" stroke="#9a3a1b"/><path d="M80 35v20M70 45h20" stroke="#9a3a1b"/>`;
    b += `<path d="M170 95c30-30 60-30 90 0-30-12-60-12-90 0z" fill="#e6cda2" stroke="#6d4a2c"/>`;
    b += `<path d="M300 48l70 24-70 24-14-24z" fill="#f6e8ca" stroke="#9a3a1b"/><path d="M300 48v48" stroke="#9a3a1b" stroke-width="1"/>`;
    b += `<circle cx="470" cy="75" r="25" fill="#f6e8ca" stroke="#9a3a1b"/><path d="M470 58v17l13 8" stroke="#9a3a1b"/>`;
    b += T(80, 180, 'наблюдаю') + T(210, 180, 'гипотеза') + T(340, 180, 'опыт') + T(470, 180, 'вывод');
  } else if (i === 1) {
    b = `<path d="M210 45c-40 0-62 26-62 56 0 28 26 42 40 62h44c14-20 40-34 40-62 0-30-22-56-62-56z" fill="#e6cda2" stroke="#6d4a2c" stroke-width="3"/>`;
    b += `<path d="M210 45c-12 12-16 32-12 52 4 18 8 34 8 52M210 45c12 12 16 32 12 52-4 18-8 34-8 52" stroke="#b99d72" stroke-width="1"/>`;
    b += `<path d="M190 165h40v22h-40z" fill="#d8b887" stroke="#6d4a2c"/>${A(210, 120, 210, 55, '#3f6a32')}${A(210, 125, 210, 180, '#9a3a1b')}`;
    b += T(350, 80, 'подъёмная сила') + T(350, 100, '= вес вытесненного воздуха') + T(350, 130, 'горячий воздух или гелий') + T(350, 150, 'легче холодного');
    b += `<path d="M330 175c40 0 70-8 90-24" stroke="#3f6a32" stroke-width="2" stroke-dasharray="5 5"/>`;
  } else if (i === 2) {
    b = `<path d="M170 105c80-46 170-46 250 0-80 24-170 24-250 0z" fill="#e6cda2" stroke="#6d4a2c" stroke-width="3"/><path d="M295 105l40 18 22-18" stroke="#6d4a2c"/>`;
    b += A(300, 105, 300, 22, '#3f6a32') + A(300, 105, 300, 185, '#9a3a1b') + A(300, 105, 105, 105, '#9a3a1b') + A(300, 105, 500, 105, '#3f6a32');
    b += T(300, 12, 'подъёмная сила') + T(300, 179, 'гравитация') + T(80, 95, 'сопротивление') + T(520, 95, 'тяга');
  } else if (i === 3) {
    b = `<path d="M35 145C90 55 170 55 225 145" fill="none" stroke="#6d4a2c" stroke-width="2.5"/><path d="M35 145h190" stroke="#9a3a1b" stroke-width="2"/>`;
    b += `<path d="M245 145c55-55 115-55 170 0" fill="none" stroke="#6d4a2c" stroke-width="2.5"/><path d="M245 145h170" stroke="#9a3a1b" stroke-width="2"/>`;
    b += `<path d="M455 145c55-35 115-35 110 0" fill="none" stroke="#6d4a2c" stroke-width="2.5"/><path d="M455 145h110" stroke="#9a3a1b" stroke-width="2"/>`;
    b += `<g stroke="#3f6a32" stroke-width="1.4" stroke-dasharray="4 5"><path d="M20 30h560M20 50h560M20 70h560"/></g>`;
    b += T(130, 175, 'плоская') + T(330, 175, 'дуга') + T(510, 175, 'профиль');
  } else if (i === 4) {
    b = `<path d="M150 84h300l-50 42H200z" fill="#e6cda2" stroke="#6d4a2c" stroke-width="3"/><path d="M300 126v38" stroke="#6d4a2c" stroke-width="3"/>`;
    b += `<circle cx="300" cy="126" r="12" fill="#9a3a1b"/><path d="M300 126V82" stroke="#3f6a32" stroke-width="2" stroke-dasharray="4 4"/>`;
    b += `<path d="M120 170h360" stroke="#b99d72" stroke-width="1" stroke-dasharray="5 6"/><path d="M180 170l-12 12M420 170l12 12" stroke="#6d4a2c"/>`;
    b += T(300, 58, 'центр тяжести') + T(300, 190, 'точка равновесия');
  } else if (i === 5) {
    b = `<path d="M40 80h520M90 80v70M510 80v70" stroke="#6d4a2c" stroke-width="4"/><path d="M90 80c90 35 330 35 420 0" stroke="#9a3a1b" stroke-width="3" stroke-dasharray="5 5"/>`;
    b += `<path d="M280 80v-30h40v30" fill="#e6cda2" stroke="#6d4a2c" stroke-width="2.5"/><path d="M300 50v-26" stroke="#6d4a2c"/><circle cx="300" cy="18" r="8" fill="#9a3a1b"/>`;
    b += `<path d="M150 165h90v24h-90z" fill="#f6e8ca" stroke="#6d4a2c"/><path d="M160 165v24M240 165v24" stroke="#b99d72"/><circle cx="195" cy="177" r="9" fill="#e6cda2" stroke="#6d4a2c"/>`;
    b += T(300, 185, 'нагрузка и прогиб') + T(450, 177, 'труба жёстче');
  } else if (i === 6) {
    b = `<circle cx="160" cy="95" r="58" fill="none" stroke="#6d4a2c" stroke-width="3"/><path d="M160 95l52-30M160 95l-52-30M160 95v68M160 95l62 42" stroke="#9a3a1b" stroke-width="4"/><circle cx="160" cy="95" r="10" fill="#9a3a1b"/>`;
    b += `<path d="M270 100h110" stroke="#6d4a2c" stroke-width="8"/><path d="M380 100c50 0 80-20 80-20" stroke="#9a3a1b" stroke-width="2" stroke-dasharray="4 4"/>`;
    b += `<path d="M460 140c40 0 70-18 90-40" stroke="#3f6a32" stroke-width="3"/><path d="M530 78l18 22-24 6" stroke="#3f6a32" stroke-width="2"/>`;
    b += T(160, 180, 'винт') + T(350, 78, 'резина') + T(520, 152, 'тяга');
  } else if (i === 7) {
    b = `<path d="M270 40l18 110h-36z" fill="#e6cda2" stroke="#6d4a2c" stroke-width="3"/><path d="M260 65h20M255 92h30M250 120h40" stroke="#9a3a1b" stroke-width="2"/>`;
    b += `<path d="M270 40V18M270 18l-10 12M270 18l10 12" stroke="#6d4a2c" stroke-width="2"/>`;
    b += `<path d="M350 130c80-65 170-65 220 0" fill="none" stroke="#6d4a2c" stroke-width="2" stroke-dasharray="6 5"/><circle cx="470" cy="78" r="18" fill="#f6e8ca" stroke="#6d4a2c"/>`;
    b += T(270, 180, 'ступени') + T(470, 115, 'орбита') + T(270, 160, 'сопло');
  } else if (i === 8) {
    b = `<path d="M110 155L440 60" stroke="#6d4a2c" stroke-width="8"/><path d="M430 55l22-6-10 20" stroke="#6d4a2c" stroke-width="3"/>`;
    b += `<g stroke="#9a3a1b" stroke-width="3"><path d="M90 165l-30 18M105 160l-30 18M120 155l-30 18M135 150l-30 18"/></g>`;
    b += `<circle cx="260" cy="90" r="34" fill="none" stroke="#3f6a32" stroke-width="3"/><path d="M260 90l24-20M260 90l-24-20M260 90v28" stroke="#3f6a32" stroke-width="2"/>`;
    b += `<path d="M340 145c30 10 50 10 70-2" stroke="#3f6a32" stroke-width="2" stroke-dasharray="4 4"/>`;
    b += T(240, 180, 'двигатель') + T(430, 160, 'хвост-руль') + T(330, 45, 'крыло');
  } else {
    const pts = [[110, 95], [240, 45], [370, 95], [500, 55], [500, 150], [240, 150]];
    const labels = ['задача', 'идея', 'модель', 'испытание', 'вывод', 'доработка'];
    b = `<path d="M110 95L240 45 370 95 500 55 500 150 240 150z" fill="none" stroke="#9a3a1b" stroke-width="2.5" stroke-dasharray="6 5"/>`;
    pts.forEach(([x, y], k) => { b += `<circle cx="${x}" cy="${y}" r="24" fill="#f6e8ca" stroke="#9a3a1b" stroke-width="2"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-family="PT Serif" font-size="11" fill="#5b3d24" stroke="none">${k + 1}</text>`; });
    labels.forEach((t, k) => { b += `<text x="${pts[k][0]}" y="${pts[k][1] + 40}" text-anchor="middle" font-family="PT Serif" font-size="11" fill="#6d4a2c" stroke="none">${t}</text>`; });
  }
  return wrap(S + b + '</svg>');
}

function doc(m, c, i) {
  const q = qs(m), n = i + 1;
  const cover = `<div class="hero"><div class="head"><span class="mark">+</span><span>ИНЖЕНЕРНЫЙ КЛУБ</span><span class="dot">·</span><span>КУРС «ЛЕТАТЕЛЬНЫЕ АППАРАТЫ»</span></div>
  <span class="emblem">${emblem()}</span><p class="kicker">Занятие ${blocks[i]} · Модуль ${n}</p><h1>${esc(c.title)}</h1><p class="lead">${esc(m.summary)}</p><div class="learn"><b>В этом модуле ты узнаешь</b><ul>${(c.learn || m.doc.questions).slice(0,4).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></div><h2>${target()}Почему это важно</h2><p>${esc(c.how_was[0])}</p><p>${esc(c.how_was[1])}</p><p>${esc(c.how_became[0])}</p>`;
  const p2 = `<h2>${target()}Как это было</h2><div class="fig"><img src="${img(imgs[i])}" alt=""><p>${esc(c.caption || captions[i])}</p></div><p>${esc(c.how_was[2])}</p>${timelineHtml(c)}${q[0] ? qbox(q[0]) : ''}${q[1] ? qbox(q[1]) : ''}`;
  const p3 = `<h2>${target()}Как стало</h2>${c.how_became.slice(1).map((p) => `<p>${esc(p)}</p>`).join('')}<div class="info">${bulb()}<div><b>Это интересно</b><p>${esc(c.interesting || facts[i])}</p></div></div>${diagramSvg(i)}`;
  const p4 = `<h2>${target()}Почему это работает</h2>${c.why.map((p) => `<p>${esc(p)}</p>`).join('')}<div class="quote"><b>Запомни.</b> ${esc(c.remember || c.why[2])}</div><div class="calc"><b>Посчитаем</b><p>${esc(calc[i])}</p></div><div class="fig fig2"><img src="${img(imgs2[i])}" alt=""><p>${esc(caps2[i])}</p></div>${q[2] ? qbox(q[2]) : ''}`;
  const p5 = `<h2>${target()}Практическое задание</h2><div class="task"><div class="task-h"><span class="pencil">+</span><div><b>${esc(c.task.title)}</b><p>${esc(c.task.conclusion)}</p></div></div><h3>Ход работы</h3><ol>${c.task.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol><table><tr>${c.task.table.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>${Array.from({ length: 4 }, () => `<tr>${c.task.table.map(() => '<td></td>').join('')}</tr>`).join('')}</table><p class="small">${esc(c.task.conclusion)}</p></div><h3>Что записать в вывод</h3><ol class="prompts"><li>Какая гипотеза была до опыта?</li><li>Что показали цифры и что оказалось неожиданным?</li><li>Что ты изменишь во второй версии?</li></ol>`;
  const p6 = `<h2>${target()}Подсказки и ресурсы</h2>${q.map((x, k) => `<div class="hint"><b>Вопрос ${x.n}. ${esc(x.q)}</b><p>${esc(c.hints[k] || '')}</p></div>`).join('')}<h3>Что дальше</h3><p>${i < mods.length - 1 ? `Следующий модуль — «${esc(chapters[i + 1].title)}».` : 'Финальный модуль — свой аппарат и защита проекта.'}</p><h3>Ресурсы, чтобы прокачаться</h3><ul class="res">${resources[i].map(([k,t,u,n])=>`<li><b>${esc(k)}</b> <a href="${u}">${esc(t)}</a> — ${esc(n)}</li>`).join('')}</ul>`;
  return `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><style>
  @font-face{font-family:'PT Serif';src:url('${font('PTSerif-400.woff2')}');font-weight:400;font-style:normal}
  @font-face{font-family:'PT Serif';src:url('${font('PTSerif-700.woff2')}');font-weight:700;font-style:normal}
  @font-face{font-family:'PT Serif';src:url('${font('PTSerif-400-italic.woff2')}');font-weight:400;font-style:italic}
  @font-face{font-family:'Cormorant Garamond';src:url('${font('CormorantGaramond-600.woff2')}');font-weight:600}
  @font-face{font-family:'Cormorant Garamond';src:url('${font('CormorantGaramond-700.woff2')}');font-weight:700}
  @font-face{font-family:'Marck Script';src:url('${font('MarckScript-400.woff2')}');font-weight:400}
  @page{size:A4;margin:0}*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff}
  body{font:400 12.2pt/1.7 'PT Serif',Georgia,serif;color:#3a2313;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .page{width:210mm;height:297mm;padding:15mm 17mm 13mm;position:relative;overflow:hidden;page-break-after:always;background:#fff}.page:last-child{page-break-after:auto}
  .head{display:flex;align-items:center;gap:3mm;border-bottom:1pt solid rgba(74,44,20,.3);padding:1mm 0 2mm;font:700 7pt/1.2 'PT Serif',serif;letter-spacing:.1em;color:#5a3414}.mark{display:grid;place-items:center;width:7mm;height:7mm;border:1.5pt solid #9a3a1b;border-radius:50%;color:#9a3a1b;font-size:14pt}.dot{color:#9a3a1b}
  .hero{position:relative;margin-top:0;padding:5mm 24mm 5mm 8mm;background:linear-gradient(135deg,#f8e8c6,#efd7aa);border:1px solid rgba(74,44,20,.28);border-top:2.5pt solid #9a3a1b;border-radius:0;box-shadow:none}.emblem{position:absolute;right:6mm;top:5mm;width:19mm;height:19mm;opacity:.8}.kicker{font:400 15pt 'Marck Script',cursive;color:#9a3a1b;margin:0 0 2mm}h1{font:700 25pt/1.04 'Cormorant Garamond',Georgia,serif;margin:0 0 4mm;letter-spacing:-.01em}.lead{font-style:italic;color:#5b3d24;font-size:10.5pt;margin:0 0 5mm;line-height:1.5}
  .learn{background:#fffdf7;border:1px solid rgba(74,44,20,.22);border-radius:3px;padding:3mm 4mm;margin-top:2mm}.learn b{display:block;font:700 8pt/1.2 'PT Serif',serif;color:#5a3414;margin-bottom:2mm}.learn ul{list-style:none;margin:0;padding:0;display:grid;gap:1.1mm}.learn li{position:relative;padding-left:4mm}.learn li:before{content:"";position:absolute;left:0;top:1.5mm;width:1.8mm;height:1.8mm;border:1pt solid #9a3a1b;transform:rotate(45deg)}
  h2{font:700 18pt/1.1 'Cormorant Garamond',Georgia,serif;margin:6mm 0 2.5mm;display:flex;align-items:center;gap:3mm;color:#8c2f1b}.hico{width:9mm;height:9mm;flex:none}h3{font:700 11.5pt/1.2 'Cormorant Garamond',Georgia,serif;margin:4mm 0 1.2mm;color:#9a3a1b}p{margin:0 0 2.6mm}ul,ol{margin:0 0 2.5mm;padding-left:5mm}li{margin:0 0 1mm}
  .fig{margin:2mm 0 4mm;padding:0;background:none;border:0}.fig img{display:block;width:100%;height:78mm;object-fit:contain}.fig2 img{height:52mm;width:100%;object-fit:cover}.fig p{font-style:italic;font-size:8.3pt;color:#6e4b2c;margin:2mm 1mm 0}
.dg{break-inside:avoid;page-break-inside:avoid;margin:3mm 0;padding:3mm 4mm;background:#fbf1dc;border:1px solid rgba(74,44,20,.25);border-radius:4px}.dg-t{font:700 12.5pt/1.2 'Cormorant Garamond',serif;color:#8c2f1b;margin:0 0 2mm}.dg-art{height:30mm;display:flex;justify-content:center;margin:0 0 2mm}.dg-art svg{height:100%;width:auto;max-width:100%}.dg-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(30mm,1fr));gap:2mm}.dg-c{background:#fffdf7;border:1px solid rgba(74,44,20,.2);border-radius:3px;padding:2mm;font-size:8.8pt;line-height:1.35}.dg-c b{display:block;font:700 10pt 'PT Serif';color:#9a3a1b;margin-bottom:.5mm}.dg-c strong{display:block;font:700 9pt 'PT Serif';color:#3a2313}.dg-c span{display:block;color:#5b3d24;font-size:8pt}
  .calc{border:1px solid rgba(201,162,39,.55);background:#fbf1d8;padding:3mm 4mm;margin:3mm 0}.calc b{color:#8a6d1f;font-size:10pt}.calc p{margin:1mm 0 0;font-size:10pt}
.dgm{margin:3mm 0;padding:2mm;border:1px solid rgba(74,44,20,.25);background:#fbf1dc}.dgm svg{display:block;width:100%;height:auto;max-height:92mm}.dgm p{font-style:italic;font-size:8.3pt;color:#6e4b2c;margin:1mm 1mm 0}
  .quote{border:1.4pt solid rgba(154,58,27,.65);border-left:5pt solid #9a3a1b;background:rgba(246,232,202,.55);padding:3mm 4mm;margin:3mm 0;font-size:10.5pt}.quote b{color:#7a2c14}
  .info{display:flex;gap:3mm;background:#f4e7c9;border:0;border-radius:4px;padding:3mm 4mm;margin:3mm 0;align-items:flex-start}.ib{flex:none;display:grid;place-items:center;width:7mm;height:7mm;border-radius:50%;background:#c9a227;color:#3a2313;font-weight:700}.info b{color:#7a2c14}.info p{margin:1mm 0 0;font-size:9.7pt}
  .timeline{display:grid;grid-template-columns:repeat(4,1fr);gap:2mm;margin:3mm 0 4mm}.tl{position:relative;border-top:1.4pt solid #9a3a1b;padding-top:4mm;font-size:8.4pt;line-height:1.35}.tl-dot{position:absolute;top:-3mm;left:0;width:5mm;height:5mm;border-radius:50%;background:#9a3a1b;color:#fff5e5;display:grid;place-items:center;font:700 6.5pt 'PT Serif'}.tl b{display:block;font:700 10pt 'Cormorant Garamond';color:#9a3a1b}.tl p{margin:0;color:#5b3d24}
  .task{border:1px solid rgba(63,106,50,.4);background:rgba(232,240,219,.55);padding:3mm 4mm;margin:2mm 0 3mm}.task-h{display:flex;gap:3mm;align-items:flex-start;margin-bottom:2mm}.pencil{flex:none;display:grid;place-items:center;width:8mm;height:8mm;border-radius:50%;background:#3f6a32;color:#fff;font-size:15pt}.task b{color:#3f6a32}.task p{margin:0;font-size:9.7pt}
  .qbox{display:flex;gap:3mm;padding:2.6mm 4mm;margin:2.5mm 0;background:#f6e8ca;border:1px solid rgba(154,58,27,.35);border-left:3pt solid #9a3a1b}.qbox b{color:#7a2c14;font-size:9.8pt}.qbox p{margin:.8mm 0 0;font-style:italic;color:#6e4b2c;font-size:8.8pt}.qmark{flex:none;display:grid;place-items:center;width:7mm;height:7mm;border-radius:50%;background:#9a3a1b;color:#fff5e5;font:700 11pt 'PT Serif'}
  table{width:100%;border-collapse:collapse;margin:2mm 0 3mm;font-size:8.8pt}th,td{border:1px solid #b99d72;padding:2mm;text-align:left;vertical-align:top}th{background:#f2e4c4;font-weight:700}
  .hint{border:1px solid rgba(154,58,27,.3);border-left:3pt solid #9a3a1b;background:#f6e8ca;padding:2.5mm 4mm;margin:2.5mm 0}.hint b{color:#7a2c14}.hint p{margin:1mm 0 0;font-size:9.5pt}
  .src{margin-top:4mm;border-top:1px dashed rgba(74,44,20,.28);padding-top:2mm;font-size:7.2pt;color:#7a5a3a;display:grid;gap:1mm}.src b{font-size:7.5pt}
.res{list-style:none;padding:0;margin:2mm 0;display:grid;gap:1.6mm}.res li{font-size:8.8pt;line-height:1.35}.res b{color:#6d4a2c;font-size:7.5pt;letter-spacing:.04em}.res a{color:#8c2f1b;font-weight:700;text-decoration:none}
  .foot{position:absolute;left:17mm;right:17mm;bottom:7mm;display:flex;justify-content:space-between;border-top:1px dashed rgba(74,44,20,.28);padding-top:2mm;font:italic 7.5pt 'PT Serif';color:#7a5a3a}.small{font-size:8.5pt;color:#6e4b2c;font-style:italic}
  </style></head><body>${page(cover, '')}${page(p2, '1')}${page(p3, '2')}${page(p4, '3')}${page(p5, '4')}${page(p6, '5')}</body></html>`;
}

fs.mkdirSync('tmp-airplane-docs', { recursive: true });
mods.forEach((m, i) => fs.writeFileSync(`tmp-airplane-docs/m${String(i + 1).padStart(2, '0')}.html`, doc(m, chapters[i], i)));
console.log('HTML готов');
