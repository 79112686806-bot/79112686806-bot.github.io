// Письмо родителям на странице программ: пергамент с печатью, три формата и короткие пояснения.
// Показывается один раз (localStorage), повторно — ссылкой «Письмо для родителей».
(function (root) {
  const KEY = 'parentsLetterSeen';
  // ?letter — показать конверт ещё раз (демонстрация), ?letter=open — сразу открыть письмо
  const forced = /[?&]letter(?:[=&]|$)/.test(location.search);
  const askOpen = /[?&]letter=open(?:[=&]|$)/.test(location.search);
  const CSS = `
.pl-reopen{margin:-14px 0 28px;text-align:center}
.pl-open{display:inline-flex;align-items:center;gap:11px;padding:9px 18px 9px 11px;border:1px solid rgba(154,58,27,.5);border-radius:3px;background:rgba(255,250,236,.55);color:var(--sanguine);font:600 14px/1.2 Manrope,Arial,sans-serif;text-align:left;cursor:pointer;transition:transform .18s,border-color .18s,background .18s,box-shadow .18s;box-shadow:0 1px 0 rgba(58,35,19,.08)}
.pl-open:hover{transform:translateY(-1px);border-color:var(--sanguine);background:rgba(255,250,236,.9);box-shadow:0 6px 14px rgba(80,40,15,.14)}
.pl-open:focus-visible{outline:2px solid rgba(154,58,27,.55);outline-offset:2px}
.pl-open .ic{width:28px;height:28px;border-radius:50%;border:1px solid rgba(154,58,27,.4);display:grid;place-items:center;background:rgba(154,58,27,.07);flex:none}
.pl-open .ic svg{width:15px;height:15px}
.pl-open:hover .ic svg{animation:plMailWiggle .6s ease}
@keyframes plMailWiggle{0%,100%{transform:none}30%{transform:rotate(-8deg)}60%{transform:rotate(6deg)}}
.pl-open small{display:block;font-weight:400;font-size:11.5px;color:var(--ink-soft);margin-top:2px}
.pl-open.is-read{background:rgba(154,58,27,.05);border-color:rgba(154,58,27,.3)}
.pl-open.is-read .ic{background:rgba(154,58,27,.13)}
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
/* ===== Запечатанный конверт: письмо закрыто, пока его не откроют ===== */
.pl-env{position:fixed;left:20px;bottom:20px;z-index:76;display:flex;align-items:center;gap:12px;padding:10px 18px 10px 10px;border:1.5px solid rgba(154,58,27,.55);border-radius:12px;background:linear-gradient(180deg,rgba(255,250,236,.97),rgba(244,226,192,.97));color:var(--sanguine);cursor:pointer;text-align:left;font:600 14px/1.2 Manrope,Arial,sans-serif;box-shadow:0 16px 34px rgba(60,30,10,.3);animation:plEnvIn .55s cubic-bezier(.2,.9,.3,1.2) both}
.pl-env:hover{border-color:var(--sanguine);box-shadow:0 20px 38px rgba(60,30,10,.34)}
.pl-env:focus-visible{outline:2px solid rgba(154,58,27,.55);outline-offset:3px}
.pl-env b{display:block;color:var(--sanguine)}
.pl-env small{display:block;font-weight:400;font-size:11.5px;color:var(--ink-soft);margin-top:2px}
.pl-env .pe{width:56px;height:40px;flex:none;overflow:visible;animation:plEnvBob 3.4s ease-in-out 1.1s infinite}
.pl-env .flapg{transform-box:view-box;transform-origin:32px 5px;transition:transform .5s cubic-bezier(.4,.1,.3,1)}
.pl-env.unsealing .flapg{transform:scaleY(-1)}
.pl-env .wax{transform-box:view-box;transform-origin:32px 27px;transition:opacity .3s,transform .3s}
.pl-env.unsealing .wax{opacity:0;transform:scale(.55)}
.pl-env.unsealing{pointer-events:none}
@keyframes plEnvIn{from{opacity:0;transform:translateY(26px) scale(.92)}to{opacity:1;transform:none}}
@keyframes plEnvBob{0%,100%{transform:translateY(0) rotate(-1.5deg)}50%{transform:translateY(-4px) rotate(1.5deg)}}
@keyframes plFade{from{opacity:0}to{opacity:1}}
@keyframes plUnfold{from{opacity:0;transform:translateY(18px) scale(.94)}to{opacity:1;transform:none}}
.pl-ov{animation:plFade .28s ease both}
.pl-letter{animation:plUnfold .5s cubic-bezier(.2,.9,.3,1.1) both}
@media(max-width:640px){.pl-env{left:12px;right:82px;bottom:12px;padding:9px 12px 9px 9px}.pl-env .pe{width:46px;height:33px}.pl-env small{font-size:11px}}
body.has-sticky .pl-env{bottom:calc(74px + env(safe-area-inset-bottom))}
.pl-sealed .pl-reopen{display:none}
@media(prefers-reduced-motion:reduce){.pl-env,.pl-env .pe,.pl-ov,.pl-letter{animation:none!important}}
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
      text: 'Материалы и видео по первой теме и одно занятие с преподавателем. Хороший способ посмотреть, как всё устроено, и понять, нравится ли школьнику.',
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
      list: ['тема — по идее школьника', 'план работ и этапы', 'встречи в удобном темпе'],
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
<p class="pl-lead">Уважаемые родители!<br>Предлагаем вам три уровня занятий. Они отличаются глубиной и количеством занятий.</p>
 <ol><li><b>Начальная программа</b> включает вводный курс, тест и мини-курс.</li>
 <li><b>Курсы.</b> Школьник выбирает одно или несколько направлений, проводит исследования и обсуждает результаты с преподавателем.</li>
 <li><b>Индивидуальный курс.</b> Школьник вместе с преподавателем работает над собственной идеей.</li></ol>
 <p class="pl-note"><b>С чего начать?</b> Если школьник пока присматривается к инженерии, начните с бесплатного ознакомительного курса. Тест поможет выбрать направление, а на пробном занятии школьник соберёт первую тележку. Если у него уже есть идея своего устройства, можно сразу обсудить индивидуальный курс.</p>
 <details class="pl-more"><summary>Уровень сложности</summary><p>Занятия разбиты по сложности, преподаватель подстраивает работу под школьника. Начинающим — мультяшные видео и игры, дальше появляются расчёты, гипотезы и работа над проектом.</p></details>
<details class="pl-more"><summary>Что это даёт, кроме инженерии</summary><p>Инженерия здесь — узкое направление, но навык получается шире: логика, понимание сути процессов, работа над проектом от идеи до результата. Рядом — дизайн, психология, экономика, управление.</p></details>
<div class="pl-actions"><button type="button" class="btn primary" data-a="ok">Понятно</button><button type="button" class="btn" data-a="to">К курсам</button></div>
</div>
</div>`;
    let prevOverflow = document.documentElement.style.overflow;
    document.body.append(ov);
    document.documentElement.classList.add('pl-lock');
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    const close = () => { try { localStorage.setItem(KEY, '1'); } catch (e) {} ov.remove(); const env = document.querySelector('.pl-env'); if (env) env.remove(); document.body.classList.remove('pl-sealed'); syncLink(); document.removeEventListener('keydown', onKey); document.documentElement.classList.remove('pl-lock');document.documentElement.style.overflow = prevOverflow;document.body.style.overflow = ''; };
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
    syncLink();
    if (askOpen) { setTimeout(() => { const env = document.querySelector('.pl-env'); if (env) env.remove(); document.body.classList.remove('pl-sealed'); letter(); }, 400); return; }
    let seen = false;
    try { seen = !!localStorage.getItem(KEY); } catch (e) {}
    if (seen && !forced) return;
    setTimeout(() => tease(forced), 600);
  }
  function show(force) { if (!force) return; const env = document.querySelector('.pl-env'); if (env) env.remove(); document.body.classList.remove('pl-sealed'); letter(); }

  // Состояние ссылки под вступлением: пока не прочитано — «три формата», после — «прочитано»
  function syncLink() {
    const b = document.querySelector('.pl-open');
    if (!b) return;
    const s = b.querySelector('small');
    if (!s) return;
    let seen = false;
    try { seen = !!localStorage.getItem(KEY); } catch (e) {}
    if (!s.dataset.orig) s.dataset.orig = s.textContent;
    b.classList.toggle('is-read', seen);
    s.textContent = seen ? 'прочитано · можно перечитать' : s.dataset.orig;
  }

  // Конверт при первом заходе: письмо закрыто, пока его не вскроют
  const ENV = `<svg class="pe" viewBox="0 0 64 44" aria-hidden="true">
<rect x="1.6" y="4.4" width="60.8" height="37.2" rx="3.2" fill="#f8ecd2" stroke="#9a3a1b" stroke-width="1.7"/>
<path d="M5 39.4L30.4 23M59 39.4L33.6 23" stroke="#9a3a1b" stroke-width="1.2" opacity=".4"/>
<g class="flapg"><path d="M2.6 5.2L32 25.2 61.4 5.2V4.4H2.6Z" fill="#f0dcb6" stroke="#9a3a1b" stroke-width="1.7" stroke-linejoin="round"/>
<g class="wax"><circle cx="32" cy="25.6" r="7.6" fill="#9a3a1b"/><circle cx="32" cy="25.6" r="4.6" fill="none" stroke="#f6e2c6" stroke-width="1" opacity=".85"/><path d="M32 21.6v8M28 25.6h8" stroke="#f6e2c6" stroke-width="1" opacity=".8"/></g></g></svg>`;

  function tease(force) {
    style();
    if (document.querySelector('.pl-env') || document.querySelector('.pl-ov')) return;
    if (!force) { try { if (localStorage.getItem(KEY)) return; } catch (e) {} }
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pl-env';
    b.setAttribute('aria-label', 'Открыть письмо родителям');
    b.innerHTML = `${ENV}<span><b>Письмо родителям</b><small>запечатано · нажмите, чтобы открыть</small></span>`;
    b.addEventListener('click', () => {
      if (b.classList.contains('unsealing')) return;
      b.classList.add('unsealing');
      setTimeout(() => { b.remove(); document.body.classList.remove('pl-sealed'); if (!document.querySelector('.pl-ov')) letter(); }, 430);
    });
    document.body.classList.add('pl-sealed');
    document.body.append(b);
  }

  root.ParentsLetter = { maybe, show };
})(window);
