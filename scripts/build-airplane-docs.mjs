// Учебные главы «Летательных аппаратов» в структуре PDF «Колеса».
// Данные глав — content/airplane-chapters.json.
// HTML: tmp-airplane-docs/mNN.html; PDF печатается Chrome (см. команды в конце).
import fs from 'node:fs';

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

const imgs = ['m01.jpg','m02.jpg','m03.png','m04.jpg','m05.jpg','m06.jpg','m07.jpg','m08.jpg','m09.png','m10.jpg'];
const captions = ['Птица, лист и бумажный планер — разные формы, разные траектории','Воздушные шары и дирижабль: полёт легче воздуха','Четыре силы, которые действуют на аппарат в полёте','Крылья и профиль: форма, которая держит поток','Планер на пальцах: так ищут центр тяжести','Испытание на изгиб: где материал работает сильнее','Винт, резина и ветер — три источника тяги','Ракета и орбита: путь от земли к небу','Метла как инженерная задача: тяга, крыло, руль','Свой аппарат: от чертежа к настоящему полёту'];
const blocks = [1,1,2,2,2,3,3,4,4,5];

const compare=[[["Крыло","плоское или изогнутое «на глаз»","профиль с закрылками и механизацией"],["Управление","переносом веса тела","рулями и автоматикой"],["Скорость","десятки км/ч у планера","сотни км/ч у лайнера"]],[["Подъёмная сила","дым и горячий воздух без расчёта","горячий воздух или гелий с расчётом"],["Управление","по ветру","балласт, клапан, рули"],["Безопасность","пожары и катастрофы","инертные газы и контроль"]],[["Крыло","плоская пластина","профиль и механизация"],["Тяга","мышцы, ветер","двигатель и винт"],["Управление","телом","рулями и автоматикой"]],[["Профиль","плоская или слегка изогнутая поверхность","рассчитанный профиль"],["Угол атаки","подбирали на глаз","датчики и ограничения"],["Испытания","единичные полёты","труба и компьютер"]],[["Центровка","балансировка телом","расчёт перед вылетом"],["Устойчивость","зависила от удачи","стабилизатор и автоматика"],["Управление","перекос крыла","рули и элероны"]],[["Материал","дерево, ткань, проволока","алюминий и композиты"],["Крыло","гибкое, с нервюрами","полая ферма с обшивкой"],["Прочность","проверяли в полёте","испытания и расчёт"]],[["Тяга","мышцы и ветер","двигатель, винт, реакция"],["Винт","редкая модель","турбовинтовой и вентилятор"],["Энергия","резина и пар","топливо и электричество"]],[["Ракета","идея и порох","жидкостные и твёрдотопливные"],["Орбита","теория","спутники и станции"],["Скорость","не достигалась","7,9 км/с и больше"]],[["Полёт","волшебство","тяга, крыло, управление"],["Аппарат","метла","дрон или автожир"],["Управление","заклинание","контроллер и рули"]],[["Процесс","одна попытка","цикл испытаний"],["Документы","рисунки","чертежи и отчёт"],["Результат","случайный успех","проверенное решение"]]];

function page(inner, num) {
  return `<section class="page">${inner}<div class="foot"><span>Инженерный клуб · курс «Летательные аппараты»</span><span>${num}</span></div></section>`;
}

function timelineHtml(c) {
  return `<div class="timeline">${c.timeline.map(([y, t], k) => `<div class="tl"><span class="tl-dot">${k + 1}</span><b>${esc(y)}</b><p>${esc(t)}</p></div>`).join('')}</div>`;
}

function doc(m, c, i) {
  const q = qs(m), n = i + 1;
  const cover = `<div class="head"><span class="mark">+</span><span>ИНЖЕНЕРНЫЙ КЛУБ</span><span class="dot">·</span><span>КУРС «ЛЕТАТЕЛЬНЫЕ АППАРАТЫ»</span></div>
  <div class="hero"><p class="kicker">Занятие ${blocks[i]} · Модуль ${n}</p><h1>${esc(c.title)}</h1><p class="lead">${esc(m.summary)}</p><div class="learn"><b>В этом модуле ты узнаешь</b><ul>${(c.learn || m.doc.questions).slice(0,4).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div></div>
  <p>${esc(c.how_was[0])}</p><p>${esc(c.how_was[1])}</p><div class="vd"><div><b>В видео</b><p>${esc(c.video)}</p></div><div><b>В документе</b><p>${esc(c.document)}</p></div></div>`;
  const p2 = `<h2><span>1</span>Как это было</h2><div class="fig"><img src="${img(imgs[i])}" alt=""><p>${esc(c.caption || captions[i])}</p></div><p>${esc(c.how_was[2])}</p>${timelineHtml(c)}${q[0] ? qbox(q[0]) : ''}${q[1] ? qbox(q[1]) : ''}`;
  const p3 = `<h2><span>2</span>Как стало</h2>${c.how_became.map((p) => `<p>${esc(p)}</p>`).join('')}<div class="info"><span class="ib">i</span><div><b>Это интересно</b><p>${esc(c.interesting || c.how_became[2])}</p></div></div><h3>Было и стало</h3><table class="compare"><tr><th></th><th>Как было</th><th>Как стало</th></tr>${compare[i].map(([w,a,b])=>`<tr><th>${esc(w)}</th><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</table>`;
  const p4 = `<h2><span>3</span>Почему это работает</h2>${c.why.map((p) => `<p>${esc(p)}</p>`).join('')}<div class="quote"><b>Запомни.</b> ${esc(c.remember || c.why[2])}</div>${q[2] ? qbox(q[2]) : ''}`;
  const p5 = `<h2><span>4</span>Практическое задание</h2><div class="task"><div class="task-h"><span class="pencil">+</span><div><b>${esc(c.task.title)}</b><p>${esc(c.task.conclusion)}</p></div></div><h3>Ход работы</h3><ol>${c.task.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol><table><tr>${c.task.table.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>${Array.from({ length: 4 }, () => `<tr>${c.task.table.map(() => '<td></td>').join('')}</tr>`).join('')}</table><p class="small">${esc(c.task.conclusion)}</p></div><h3>Что записать в вывод</h3><ol class="prompts"><li>Какая гипотеза была до опыта?</li><li>Что показали цифры и что оказалось неожиданным?</li><li>Что ты изменишь во второй версии?</li></ol>`;
  const p6 = `<h2><span>5</span>Подсказки и источники</h2>${q.map((x, k) => `<div class="hint"><b>Вопрос ${x.n}. ${esc(x.q)}</b><p>${esc(c.hints[k] || '')}</p></div>`).join('')}<h3>Что дальше</h3><p>${i < mods.length - 1 ? `Следующий модуль — «${esc(chapters[i + 1].title)}».` : 'Финальный модуль — свой аппарат и защита проекта.'}</p><div class="src"><b>Источники</b>${c.sources.map((s) => `<span>${esc(s)}</span>`).join('')}</div>`;
  return `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><style>
  @font-face{font-family:'PT Serif';src:url('${font('PTSerif-400.woff2')}');font-weight:400;font-style:normal}
  @font-face{font-family:'PT Serif';src:url('${font('PTSerif-700.woff2')}');font-weight:700;font-style:normal}
  @font-face{font-family:'PT Serif';src:url('${font('PTSerif-400-italic.woff2')}');font-weight:400;font-style:italic}
  @font-face{font-family:'Cormorant Garamond';src:url('${font('CormorantGaramond-600.woff2')}');font-weight:600}
  @font-face{font-family:'Cormorant Garamond';src:url('${font('CormorantGaramond-700.woff2')}');font-weight:700}
  @font-face{font-family:'Marck Script';src:url('${font('MarckScript-400.woff2')}');font-weight:400}
  @page{size:A4;margin:0}*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff}
  body{font:400 12.2pt/1.7 'PT Serif',Georgia,serif;color:#3a2313;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .page{width:210mm;height:297mm;padding:15mm 17mm 13mm;position:relative;overflow:hidden;page-break-after:always;background:#fbf5e6}.page:last-child{page-break-after:auto}
  .head{display:flex;align-items:center;gap:3mm;border-top:2.5pt solid #9a3a1b;border-bottom:1pt solid rgba(74,44,20,.3);padding:2mm 0;font:700 7pt/1.2 'PT Serif',serif;letter-spacing:.1em;color:#5a3414}.mark{display:grid;place-items:center;width:7mm;height:7mm;border:1.5pt solid #9a3a1b;border-radius:50%;color:#9a3a1b;font-size:14pt}.dot{color:#9a3a1b}
  .hero{margin-top:6mm;padding:7mm 9mm 6mm;background:linear-gradient(135deg,#f7e7c2,#ecd3a5);border:1px solid rgba(74,44,20,.24)}.kicker{font:400 15pt 'Marck Script',cursive;color:#9a3a1b;margin:0 0 2mm}h1{font:700 25pt/1.04 'Cormorant Garamond',Georgia,serif;margin:0 0 4mm;letter-spacing:-.01em}.lead{font-style:italic;color:#5b3d24;font-size:10.5pt;margin:0 0 5mm;line-height:1.5}
  .learn{border-top:1pt solid rgba(74,44,20,.25);padding-top:3mm}.learn b{display:block;font:700 8pt/1.2 'PT Serif',serif;color:#5a3414;margin-bottom:2mm}.learn ul{list-style:none;margin:0;padding:0;display:grid;gap:1.1mm}.learn li:before{content:"—";color:#9a3a1b;margin-right:2.5mm}
  h2{font:700 17pt/1.1 'Cormorant Garamond',Georgia,serif;margin:6mm 0 2.5mm;display:flex;align-items:center;gap:3mm}h2 span{display:grid;place-items:center;width:8mm;height:8mm;border:1.4pt solid #9a3a1b;border-radius:50%;font:700 10pt 'PT Serif';color:#9a3a1b;flex:none}h3{font:700 11.5pt/1.2 'Cormorant Garamond',Georgia,serif;margin:4mm 0 1.2mm;color:#9a3a1b}p{margin:0 0 2.6mm}ul,ol{margin:0 0 2.5mm;padding-left:5mm}li{margin:0 0 1mm}
  .fig{margin:2mm 0 4mm;padding:2mm;background:#f2e2c0;border:1px solid rgba(74,44,20,.25)}.fig img{display:block;width:100%;height:72mm;object-fit:contain}.fig p{font-style:italic;font-size:8.3pt;color:#6e4b2c;margin:2mm 1mm 0}
  .vd{display:grid;grid-template-columns:1fr 1fr;gap:5mm;margin:4mm 0 0;padding:3mm 0 0;border-top:1pt dashed rgba(74,44,20,.3)}.vd b{display:block;font:700 9pt 'PT Serif',serif;color:#9a3a1b;margin-bottom:1mm}.vd p{margin:0;font-size:9.2pt;color:#5b3d24}
  .quote{border:1.4pt solid rgba(154,58,27,.65);border-left:5pt solid #9a3a1b;background:rgba(246,232,202,.55);padding:3mm 4mm;margin:3mm 0;font-size:10.5pt}.quote b{color:#7a2c14}
  .info{display:flex;gap:3mm;background:#f3e6c8;border:1px solid rgba(74,44,20,.3);padding:3mm 4mm;margin:3mm 0}.ib{flex:none;display:grid;place-items:center;width:7mm;height:7mm;border-radius:50%;background:#c9a227;color:#3a2313;font-weight:700}.info b{color:#7a2c14}.info p{margin:1mm 0 0;font-size:9.7pt}
  .timeline{display:grid;grid-template-columns:repeat(4,1fr);gap:2mm;margin:3mm 0 4mm}.tl{position:relative;border-top:1.4pt solid #9a3a1b;padding-top:4mm;font-size:8.4pt;line-height:1.35}.tl-dot{position:absolute;top:-3mm;left:0;width:5mm;height:5mm;border-radius:50%;background:#9a3a1b;color:#fff5e5;display:grid;place-items:center;font:700 6.5pt 'PT Serif'}.tl b{display:block;font:700 10pt 'Cormorant Garamond';color:#9a3a1b}.tl p{margin:0;color:#5b3d24}
  .task{border:1px solid rgba(63,106,50,.4);background:rgba(232,240,219,.55);padding:3mm 4mm;margin:2mm 0 3mm}.task-h{display:flex;gap:3mm;align-items:flex-start;margin-bottom:2mm}.pencil{flex:none;display:grid;place-items:center;width:8mm;height:8mm;border-radius:50%;background:#3f6a32;color:#fff;font-size:15pt}.task b{color:#3f6a32}.task p{margin:0;font-size:9.7pt}
  .qbox{display:flex;gap:3mm;padding:2.6mm 4mm;margin:2.5mm 0;background:#f6e8ca;border:1px solid rgba(154,58,27,.35);border-left:3pt solid #9a3a1b}.qbox b{color:#7a2c14;font-size:9.8pt}.qbox p{margin:.8mm 0 0;font-style:italic;color:#6e4b2c;font-size:8.8pt}.qmark{flex:none;display:grid;place-items:center;width:7mm;height:7mm;border-radius:50%;background:#9a3a1b;color:#fff5e5;font:700 11pt 'PT Serif'}
  table{width:100%;border-collapse:collapse;margin:2mm 0 3mm;font-size:8.8pt}th,td{border:1px solid #b99d72;padding:2mm;text-align:left;vertical-align:top}th{background:#f2e4c4;font-weight:700}
  .hint{border:1px solid rgba(154,58,27,.3);border-left:3pt solid #9a3a1b;background:#f6e8ca;padding:2.5mm 4mm;margin:2.5mm 0}.hint b{color:#7a2c14}.hint p{margin:1mm 0 0;font-size:9.5pt}
  .src{margin-top:4mm;border-top:1px dashed rgba(74,44,20,.28);padding-top:2mm;font-size:7.2pt;color:#7a5a3a;display:grid;gap:1mm}.src b{font-size:7.5pt}
  .foot{position:absolute;left:17mm;right:17mm;bottom:7mm;display:flex;justify-content:space-between;border-top:1px dashed rgba(74,44,20,.28);padding-top:2mm;font:italic 7.5pt 'PT Serif';color:#7a5a3a}.small{font-size:8.5pt;color:#6e4b2c;font-style:italic}
  </style></head><body>${page(cover, '')}${page(p2, '1')}${page(p3, '2')}${page(p4, '3')}${page(p5, '4')}${page(p6, '5')}</body></html>`;
}

fs.mkdirSync('tmp-airplane-docs', { recursive: true });
mods.forEach((m, i) => fs.writeFileSync(`tmp-airplane-docs/m${String(i + 1).padStart(2, '0')}.html`, doc(m, chapters[i], i)));
console.log('HTML готов');
