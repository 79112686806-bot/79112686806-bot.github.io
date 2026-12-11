// Мобильные PDF для просмотрщика курса: <mNN>.m.pdf, A5, крупный текст, одна колонка.
import fs from 'node:fs';
import { diagramSvg } from './airplane-diagrams.mjs';
import { resources } from './airplane-resources.mjs';

const data = JSON.parse(fs.readFileSync('content/airplane-course.json', 'utf8'));
const chapters = JSON.parse(fs.readFileSync('content/airplane-chapters.json', 'utf8'));
const root = process.cwd().replace(/\\/g, '/');
const font = (f) => `file:///${root}/assets/fonts/${f}`;
const img = (f) => `file:///${root}/assets/docs/airplane/img/${f}`;
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const imgs2=['s01.jpg','s02.jpg','s03.jpg','s04.jpg','s05.jpg','s06.jpg','s07.jpg','s08.jpg','s09.jpg','s10.jpg'];
const imgs = ['m01.jpg','m02.jpg','m03.png','m04.jpg','m05.jpg','m06.jpg','m07.jpg','m08.jpg','m09.png','m10.jpg'];
const caps = ['Птица, лист и бумажный планер','Воздушные шары и дирижабль','Четыре силы в полёте','Профили крыла','Центр тяжести','Изгиб и труба','Винт и резиномотор','Ракета и орбита','Метла как инженерная задача','Свой аппарат'];
function target(){return `<svg class="hico" viewBox="0 0 32 32" fill="none" stroke="#8c2f1b" stroke-width="2"><circle cx="16" cy="16" r="11"/><circle cx="16" cy="16" r="6"/><circle cx="16" cy="16" r="2" fill="#8c2f1b"/></svg>`}
const qs = (m) => { const out = []; const re = /^>\s*\*\*Вопрос\s*(\d+)\.\*\*\s*(.*)$/gm; let x; while ((x = re.exec(m.body))) out.push({ n: x[1], q: x[2] }); return out; };

function page(c, m, i) {
  const q = qs(m);
  return `<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><style>
  @font-face{font-family:'PT Serif';src:url('${font('PTSerif-400.woff2')}');font-weight:400}
  @font-face{font-family:'PT Serif';src:url('${font('PTSerif-700.woff2')}');font-weight:700}
  @font-face{font-family:'PT Serif';src:url('${font('PTSerif-400-italic.woff2')}');font-weight:400;font-style:italic}
  @font-face{font-family:'Cormorant Garamond';src:url('${font('CormorantGaramond-700.woff2')}');font-weight:700}
  @font-face{font-family:'Marck Script';src:url('${font('MarckScript-400.woff2')}');font-weight:400}
  @page{size:A5;margin:10mm 10mm 12mm}*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff;font:400 12.2pt/1.7 'PT Serif',Georgia,serif;color:#3a2313}
  .cover{background:#f6e7c6;border-top:2.5pt solid #9a3a1b;padding:5mm 6mm;margin:0 0 5mm;position:relative}.head{display:flex;gap:2mm;align-items:center;border-bottom:1px solid rgba(74,44,20,.3);padding-bottom:2mm;font:700 6.3pt 'PT Serif';letter-spacing:.08em;color:#5a3414}.mark{display:grid;place-items:center;width:6mm;height:6mm;border:1.2pt solid #9a3a1b;border-radius:50%;color:#9a3a1b;font-size:12pt}.kicker{font:400 13pt 'Marck Script',cursive;color:#9a3a1b;margin:4mm 0 1mm}h1{font:700 23pt/1.05 'Cormorant Garamond',Georgia,serif;margin:0 0 3mm}.hico{width:6mm;height:6mm;flex:none;margin-right:2mm}.lead{font-style:italic;color:#4d301b;font-size:10pt;margin:0 0 4mm}.learn{background:#fffdf7;border:1px solid rgba(74,44,20,.25);padding:3mm 4mm}.learn b{display:block;font:700 7.2pt 'PT Serif';letter-spacing:.04em;margin-bottom:1mm}.learn ul{margin:0;padding-left:4mm}.learn li{margin:1mm 0}
  h2{display:flex;align-items:center;gap:1mm;font:700 17pt/1.15 'Cormorant Garamond',Georgia,serif;color:#8c2f1b;margin:5mm 0 2mm;border-bottom:1px solid rgba(154,58,27,.3);padding-bottom:1mm;break-after:avoid}h3{font:700 12pt/1.2 'Cormorant Garamond',serif;color:#8c2f1b;margin:3mm 0 1mm}p{margin:0 0 2.5mm;orphans:3;widows:3}ul,ol{margin:0 0 2mm;padding-left:5mm}
  .fig{margin:3mm 0 4mm}.fig img{display:block;width:100%;height:68mm;object-fit:contain}.fig p{font-style:italic;font-size:9pt;color:#6e4b2c;margin:1mm 0}
  .tl{display:grid;gap:2mm;margin:3mm 0}.tl div{border-left:2pt solid #9a3a1b;padding-left:3mm}.tl b{display:block;color:#9a3a1b}
  .info,.quote,.calc,.hint{background:#f6e8ca;border-left:3pt solid #9a3a1b;padding:2.5mm 3mm;margin:3mm 0;font-size:10.4pt}.info{border-left:0;border-radius:3px;background:#f4e7c9}.calc{border-color:#b8862b;background:#fbf1d8}.hint b{color:#7a2c14}
.dg{break-inside:avoid;page-break-inside:avoid;margin:3mm 0;padding:3mm;background:#fbf1dc;border:1px solid #d8bf96;border-radius:4px}.dg-t{font:700 12pt/1.2 'Cormorant Garamond',serif;color:#8c2f1b;margin:0 0 2mm}.dg-art{height:40mm;display:flex;justify-content:center;margin:0 0 2mm}.dg-art svg{height:100%;width:auto;max-width:100%}.dg-row{display:grid;grid-template-columns:1fr 1fr;gap:2mm}.dg-c{background:#fffdf7;border:1px solid #d8bf96;border-radius:3px;padding:2.2mm;font-size:10pt;line-height:1.35}.dg-c b{display:block;font:700 11pt 'PT Serif';color:#9a3a1b}.dg-c strong{display:block;font:700 9.5pt 'PT Serif'}.dg-c span{display:block;color:#5b3d24;font-size:9pt}
  table{width:100%;border-collapse:collapse;font-size:8pt;margin:2mm 0}th,td{border:1px solid #b99d72;padding:1.4mm;text-align:left}th{background:#f2e4c4}
  .task{background:#edf2e2;border:1px solid #9db58b;padding:3mm;margin:3mm 0}.task b{color:#3f6a32}
.res{list-style:none;padding:0;margin:2mm 0;display:grid;gap:2mm}.res li{font-size:10pt;line-height:1.4}.res b{display:block;color:#6d4a2c;font-size:8pt;letter-spacing:.04em}.res a{color:#8c2f1b;font-weight:700;text-decoration:none}
  .foot{margin-top:4mm;border-top:1px dashed #b99d72;padding-top:1.5mm;font:italic 7pt 'PT Serif';color:#7a5a3a}
  </style></head><body>
  <div class="cover"><div class="head"><span class="mark">+</span><span>ИНЖЕНЕРНЫЙ КЛУБ · КУРС «ЛЕТАТЕЛЬНЫЕ АППАРАТЫ»</span></div><p class="kicker">Занятие ${[1,1,2,2,2,3,3,4,4,5][i]} · Модуль ${i+1}</p><h1>${esc(c.title)}</h1><p class="lead">${esc(m.summary)}</p><div class="learn"><b>В этом модуле ты узнаешь</b><ul>${c.learn.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div></div>
  <h2>${target()}Почему это важно</h2>${c.how_was.slice(0,2).map(x=>`<p>${esc(x)}</p>`).join('')}
  <h2>${target()}Как это было</h2><div class="fig"><img src="${img(imgs[i])}" alt=""><p>${esc(caps[i])}</p></div><p>${esc(c.how_was[2])}</p><div class="tl">${c.timeline.map(([y,t])=>`<div><b>${esc(y)}</b><span>${esc(t)}</span></div>`).join('')}</div>
  <h2>${target()}Как стало</h2>${c.how_became.map(x=>`<p>${esc(x)}</p>`).join('')}${diagramSvg(i)}<div class="info"><b>Это интересно</b><p>${esc(c.interesting || c.how_became[2])}</p></div>
  <h2>${target()}Почему это работает</h2>${c.why.map(x=>`<p>${esc(x)}</p>`).join('')}<div class="quote"><b>Запомни.</b> ${esc(c.remember || c.why[2])}</div><div class="calc"><b>Посчитаем</b><p>${esc(c.calc || '')}</p></div>
  <div class="fig"><img src="${img(imgs2[i])}" alt=""></div><h2>${target()}Практическое задание</h2><div class="task"><b>${esc(c.task.title)}</b><ol>${c.task.steps.map(x=>`<li>${esc(x)}</li>`).join('')}</ol><table><tr>${c.task.table.map(h=>`<th>${esc(h)}</th>`).join('')}</tr>${Array.from({length:4},()=>`<tr>${c.task.table.map(()=>'<td>&nbsp;</td>').join('')}</tr>`).join('')}</table><p>${esc(c.task.conclusion)}</p></div>
  <h2>${target()}Подсказки и ресурсы</h2>${q.map((x,k)=>`<div class="hint"><b>Вопрос ${x.n}. ${esc(x.q)}</b><p>${esc(c.hints[k]||'')}</p></div>`).join('')}
  <h2>Ресурсы, чтобы прокачаться</h2><ul class="res">${resources[i].map(([k,t,u,n])=>`<li><b>${esc(k)}</b> <a href="${u}">${esc(t)}</a> — ${esc(n)}</li>`).join('')}</ul><div class="foot">Инженерный клуб · ${esc(c.title)}</div></body></html>`;
}

fs.mkdirSync('tmp-airplane-docs',{recursive:true});
chapters.forEach((c,i)=>fs.writeFileSync(`tmp-airplane-docs/m${String(i+1).padStart(2,'0')}.m.html`,page(c,data.modules[i],i)));
console.log('mobile html');
