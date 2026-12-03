// Письмо родителям на странице программ: пергамент с печатью, три формата и короткие пояснения.
// Показывается один раз (localStorage), повторно — ссылкой «Письмо для родителей».
(function (root) {
  const KEY = 'parentsLetter';
  const CSS = `
.pl-reopen{margin:-14px 0 28px;text-align:center}
.pl-open{display:inline-flex;align-items:center;gap:11px;padding:9px 18px 9px 11px;border:1px solid rgba(154,58,27,.5);border-radius:3px;background:rgba(255,250,236,.55);color:var(--sanguine);font:600 14px/1.2 Manrope,Arial,sans-serif;text-align:left;cursor:pointer;transition:transform .18s,border-color .18s,background .18s,box-shadow .18s;box-shadow:0 1px 0 rgba(58,35,19,.08)}
.pl-open:hover{transform:translateY(-1px);border-color:var(--sanguine);background:rgba(255,250,236,.9);box-shadow:0 6px 14px rgba(80,40,15,.14)}
.pl-open:focus-visible{outline:2px solid rgba(154,58,27,.55);outline-offset:2px}
.pl-open .ic{width:28px;height:28px;border-radius:50%;border:1px solid rgba(154,58,27,.4);display:grid;place-items:center;background:rgba(154,58,27,.07);flex:none}
.pl-open .ic svg{width:15px;height:15px}
.pl-open small{display:block;font-weight:400;font-size:11.5px;color:var(--ink-soft);margin-top:2px}
@media(max-width:560px){.pl-open{width:100%;justify-content:center;text-align:center}}
.pl-ov{position:fixed;inset:0;z-index:82;display:flex;align-items:center;justify-content:center;padding:14px;background:rgba(12,8,4,.55);backdrop-filter:blur(2px)}
html.pl-lock,body.pl-lock{overflow:hidden!important}
.pl-x{position:absolute;top:10px;right:12px;z-index:5;width:34px;height:34px;border:0;border-radius:0;background:none;color:#2f2a24;font:400 26px/1 Arial,sans-serif;cursor:pointer;padding:0}
.pl-x:hover{color:#000;transform:scale(1.08)}
.pl-letter{width:min(760px,100%);max-height:calc(100dvh - 28px);overflow:hidden;position:relative;padding:0!important}
.pl-letter{box-shadow:inset 0 0 90px rgba(255,255,255,.28)}
.pl-scroll{max-height:calc(100dvh - 28px);overflow:auto;padding:36px 40px 28px;scrollbar-width:none}
.pl-scroll::-webkit-scrollbar{width:0;height:0}
.pl-scroll::-webkit-scrollbar-thumb{background:rgba(154,58,27,.35);border-radius:8px}
.pl-letter .eyebrow{margin-bottom:8px}
.pl-letter p,.pl-letter li,.pl-letter summary{overflow-wrap:break-word}
.pl-letter h2{font-size:clamp(26px,3.6vw,36px);margin:0 0 10px}
.pl-lead{font-size:15.5px;line-height:1.6;margin:0 0 18px;color:var(--ink-soft);max-width:540px}
.pl-tabs{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 14px}
.pl-tab{border:1px solid rgba(58,35,19,.35);background:transparent;color:var(--ink);font:inherit;font-size:14px;padding:8px 13px;border-radius:3px;cursor:pointer;transition:background .18s,border-color .18s,color .18s}
.pl-tab:hover{border-color:rgba(154,58,27,.6)}
.pl-tab.on{background:var(--sanguine);border-color:var(--sanguine);color:#fdf3e2}
.pl-panel{border:1px solid rgba(154,58,27,.45);border-radius:4px;background:rgba(255,250,236,.55);padding:16px 18px;margin:0 0 16px}
.pl-price{font:700 30px/1.1 "Cormorant Garamond",Georgia,serif;color:var(--sanguine);margin:0 0 6px}
.pl-price small{font:400 13px/1.3 Manrope,Arial,sans-serif;color:var(--ink-soft);margin-left:8px}
.pl-panel p{margin:0;font-size:14.5px;line-height:1.55;color:var(--ink)}
.pl-panel ul{margin:8px 0 0;padding-left:18px;font-size:14px;line-height:1.55;color:var(--ink)}
.pl-note{margin:0 0 16px;padding:12px 14px;border-left:3px solid var(--sanguine);background:rgba(154,58,27,.06);font-size:14px;line-height:1.55;color:var(--ink)}
.pl-more{margin:0 0 10px;border-top:1px dashed rgba(58,35,19,.3);padding-top:10px}
.pl-more summary{cursor:pointer;font-size:14px;font-weight:700;color:var(--sanguine);list-style:none;display:flex;align-items:center;gap:8px}
.pl-more summary::-webkit-details-marker{display:none}
.pl-more summary:before{content:"+";font-size:18px;line-height:1}
.pl-more[open] summary:before{content:"–"}
.pl-more p{margin:8px 0 0;font-size:14px;line-height:1.55;color:var(--ink-soft)}
.pl-seal{position:absolute;right:28px;top:26px;width:104px;height:104px;transform:rotate(-7deg);filter:drop-shadow(0 6px 10px rgba(60,20,10,.32));pointer-events:none}
.pl-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}
@media(max-width:640px){
  .pl-scroll{padding:22px 24px 20px}
  .pl-scroll > .eyebrow{padding-right:66px}
  .pl-scroll > .pl-lead{padding-right:58px}
  .pl-seal{width:58px;height:58px;right:14px;top:46px}
  .pl-x{top:4px;right:8px}
  .pl-lead{max-width:none;font-size:14.5px;line-height:1.55}
  .pl-price{font-size:26px}
}
`;
  function style() { if (document.getElementById('plCss')) return; const s = document.createElement('style'); s.id = 'plCss'; s.textContent = CSS; document.head.append(s); }

  const SEAL = `<svg class="pl-seal" viewBox="0 0 140 140" aria-hidden="true">
<defs><filter id="plWax" x="-30%" y="-30%" width="160%" height="160%">
<feTurbulence type="fractalNoise" baseFrequency="0.055 0.09" numOctaves="3" seed="5" result="n"/>
<feDisplacementMap in="SourceGraphic" in2="n" scale="14" xChannelSelector="R" yChannelSelector="G"/></filter>
<radialGradient id="plWaxG" cx="38%" cy="30%" r="76%"><stop offset="0" stop-color="#bd4830"/><stop offset=".6" stop-color="#9a3a1b"/><stop offset="1" stop-color="#6d220d"/></radialGradient></defs>
<circle cx="70" cy="72" r="50" fill="url(#plWaxG)" filter="url(#plWax)"/>
<circle cx="70" cy="70" r="38" fill="none" stroke="rgba(255,228,196,.34)" stroke-width="2"/>
<g stroke="rgba(255,232,205,.62)" fill="none" stroke-width="2" stroke-linecap="round">
<path d="M70 44v10M70 86v10M44 70h10M86 70h10"/>
<circle cx="70" cy="70" r="9"/>
<path d="M55 55l7 7M78 78l7 7M85 55l-7 7M62 78l-7 7"/>
</g></svg>`;

  const OPTIONS = [
    {
      id: 'start', tab: 'Начальная программа', price: '3 000 ₽', sub: 'знакомство',
      text: 'Материалы и видео по первой теме и одно занятие с преподавателем. Хороший способ посмотреть, как всё устроено, и понять, нравится ли ребёнку.',
      list: ['видео и материалы темы', 'одно занятие с преподавателем', 'первая сборка из набора клуба'],
    },
    {
      id: 'course', tab: 'Курс', price: '9 500 ₽', sub: 'пять блоков',
      text: 'Продолжение начальной программы: серии, задания, исследования и встречи с преподавателем на темах с исследованиями. В конце — свой проект.',
      list: ['5 блоков с сериями и заданиями', 'исследования с замерами', 'встречи на исследованиях', 'свой инженерный проект'],
    },
    {
      id: 'personal', tab: 'Индивидуально', price: 'от 30 000 до 150 000 ₽', sub: 'под школьника',
      text: 'Тема и объём работы зависят от идеи школьника. Стоимость посчитаем после разговора: она зависит от числа занятий и комплектующих — моторов, приводов, 3D-деталей.',
      list: ['тема — по идее ребёнка', 'план работ и этапы', 'встречи в удобном темпе'],
    },
  ];

  function panel(o) {
    return `<div class="pl-panel"><p>${o.text}</p><ul>${o.list.map((x) => `<li>${x}</li>`).join('')}</ul></div>`;
  }

  function letter() {
    style();
    const ov = document.createElement('div');
    ov.className = 'pl-ov';
    ov.innerHTML = `<div class="modal-card pl-letter" role="dialog" aria-modal="true" aria-labelledby="plTitle">
${SEAL}
<button type="button" class="pl-x" aria-label="Закрыть письмо">×</button>
<div class="pl-scroll">
<p class="eyebrow">Инженерный клуб</p>
<h2 id="plTitle">Письмо родителям</h2>
<p class="pl-lead">Если хотите, чтобы ребёнок развивался в инженерии, у нас три формата. Они отличаются глубиной и темпом, и начинать можно с маленького шага.</p>
<div class="pl-tabs" role="tablist">${OPTIONS.map((o, i) => `<button type="button" class="pl-tab${i === 0 ? ' on' : ''}" role="tab" data-o="${o.id}" aria-selected="${i === 0}">${o.tab}</button>`).join('')}</div>
<div id="plPanel">${panel(OPTIONS[0])}</div>
<p class="pl-note"><b>Как обычно выбирают:</b> сначала начальная программа — посмотреть, нравится ли ребёнку. Если «заходит» — курс. Индивидуальные занятия часто оставляют на следующий учебный год, когда есть своя идея.</p>
<details class="pl-more"><summary>Уровень сложности</summary><p>Занятия разбиты по сложности, преподаватель подстраивает работу под ребёнка. Начинающим — мультяшные видео и игры, дальше появляются расчёты, гипотезы и работа над проектом.</p></details>
<details class="pl-more"><summary>Что это даёт, кроме инженерии</summary><p>Инженерия здесь — узкое направление, но навык получается шире: логика, понимание сути процессов, работа над проектом от идеи до результата. Рядом — дизайн, психология, экономика, управление.</p></details>
<div class="pl-actions"><button type="button" class="btn primary" data-a="ok">Понятно</button><button type="button" class="btn" data-a="to">К программам</button></div>
</div>
</div>`;
    let prevOverflow = document.documentElement.style.overflow;
    document.body.append(ov);
    document.documentElement.classList.add('pl-lock');
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    const close = () => { try { localStorage.setItem(KEY, '1'); } catch (e) {} ov.remove(); document.removeEventListener('keydown', onKey); document.documentElement.classList.remove('pl-lock');document.documentElement.style.overflow = prevOverflow;document.body.style.overflow = ''; };
    document.addEventListener('keydown', onKey);
    ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
    ov.querySelectorAll('.pl-tab').forEach((b) => (b.onclick = () => {
      ov.querySelectorAll('.pl-tab').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
      ov.querySelector('#plPanel').innerHTML = panel(OPTIONS.find((o) => o.id === b.dataset.o));
    }));
    ov.querySelector('.pl-x').onclick = close;
    ov.querySelector('[data-a=ok]').onclick = close;
    ov.querySelector('[data-a=to]').onclick = () => { close(); const g = document.getElementById('courseGrid'); if (g) g.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  }

  function maybe() {
    style();
    try { if (localStorage.getItem(KEY)) return; } catch (e) {}
    setTimeout(() => { if (!document.querySelector('.pl-ov')) letter(); }, 700);
  }
  function show(force) { if (force) letter(); }

  root.ParentsLetter = { maybe, show };
})(window);
