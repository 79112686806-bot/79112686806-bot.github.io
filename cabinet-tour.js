// Кабинет: «донесение» с печатью клуба и короткая обучалка с подсветкой.
// Показывается один раз при входе в кабинет (ключ в localStorage), повторно — по кнопке «Как всё устроено».
(function (root) {
  const KEY = (uid) => 'cabTour:' + (uid || 'guest');
  let currentUid = null; // чей кабинет открыт — чтобы отметить показ именно ему
  const CSS = `
.cab-tour-link{border:0;background:none;padding:0;font:inherit;color:var(--sanguine);text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.cab-tour-link:hover{color:var(--ink)}
.ct-ov{position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(12,8,4,.55);backdrop-filter:blur(2px)}
.ct-letter{width:min(720px,100%);max-height:calc(100vh - 36px);overflow:auto;position:relative;padding:36px 38px 30px!important}
.ct-letter .eyebrow{margin-bottom:10px}
.ct-letter h2{font-size:clamp(24px,3.4vw,34px);margin:0 0 10px}
.ct-letter p{font-size:15px;line-height:1.6;margin:0 0 12px;color:var(--ink-soft)}
.ct-list{list-style:none;margin:6px 0 18px;padding:0;display:grid;gap:10px;max-width:500px}
.ct-list li{position:relative;padding-left:22px;font-size:14.5px;line-height:1.5;color:var(--ink)}
.ct-list li:before{content:"";position:absolute;left:2px;top:7px;width:9px;height:9px;border:1.6px solid var(--sanguine);border-radius:50%;transform:rotate(45deg)}
.ct-list b{color:var(--sanguine)}
.ct-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:6px}
.ct-seal{position:absolute;right:26px;top:24px;width:118px;height:118px;pointer-events:none;filter:drop-shadow(0 6px 10px rgba(60,20,10,.35));transform:rotate(-8deg)}
.ct-mobile-seal{display:none}
.ct-ov-tour{position:fixed;inset:0;z-index:85}
.ct-hole{position:absolute;border-radius:8px;box-shadow:0 0 0 9999px rgba(12,8,4,.62);border:2px dashed rgba(232,163,61,.9);transition:all .28s ease;pointer-events:none}
.ct-tip{position:absolute;width:min(330px,calc(100vw - 28px));padding:16px 18px;border-radius:4px;color:var(--ink);background:var(--parchment);background-size:260px,700px,100% 100%;border:1px solid rgba(58,35,19,.5);box-shadow:0 12px 26px rgba(40,20,8,.35);transition:transform .28s ease,opacity .2s ease}
.ct-tip h3{font:700 22px/1.15 "Cormorant Garamond",Georgia,serif;margin:0 0 6px;color:var(--ink)}
.ct-tip p{font-size:14px;line-height:1.5;margin:0 0 12px;color:var(--ink-soft)}
.ct-tip .ct-n{font:700 11px/1 Manrope,Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--sanguine);display:block;margin-bottom:6px}
.ct-tip .ct-btns{display:flex;gap:8px;align-items:center}
.ct-tip .ct-btns .btn{padding:9px 14px;font-size:14px}
.ct-tip .ct-skip{margin-left:auto;border:0;background:none;color:var(--ink-soft);font:inherit;font-size:13px;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
.ct-tip .ct-skip:hover{color:var(--ink)}
@media(max-width:620px){
  .ct-letter{padding:26px 20px 22px!important}
  .ct-seal{width:78px;height:78px;right:14px;top:14px}
  .ct-list{max-width:none}
  .ct-tip{padding:14px}
}
`;
  function style() {
    if (document.getElementById('cabTourCss')) return;
    const s = document.createElement('style'); s.id = 'cabTourCss'; s.textContent = CSS; document.head.append(s);
  }

  const SEAL = `<svg class="ct-seal" viewBox="0 0 140 140" aria-hidden="true">
<defs>
<filter id="ctWax" x="-30%" y="-30%" width="160%" height="160%">
<feTurbulence type="fractalNoise" baseFrequency="0.05 0.09" numOctaves="3" seed="11" result="n"/>
<feDisplacementMap in="SourceGraphic" in2="n" scale="15" xChannelSelector="R" yChannelSelector="G"/>
</filter>
<radialGradient id="ctWaxG" cx="36%" cy="30%" r="78%">
<stop offset="0" stop-color="#c14a32"/><stop offset=".55" stop-color="#9a3a1b"/><stop offset="1" stop-color="#6d220d"/>
</radialGradient>
</defs>
<circle cx="70" cy="72" r="52" fill="url(#ctWaxG)" filter="url(#ctWax)"/>
<circle cx="70" cy="70" r="41" fill="none" stroke="rgba(255,228,196,.34)" stroke-width="2"/>
<g stroke="rgba(255,232,205,.6)" fill="none" stroke-width="2" stroke-linecap="round">
<circle cx="70" cy="70" r="7"/>
<path d="M70 46v11M70 83v11M46 70h11M83 70h11M53 53l8 8M79 79l8 8M87 53l-8 8M61 79l-8 8"/>
</g>
<ellipse cx="57" cy="50" rx="16" ry="9" fill="rgba(255,240,220,.16)" transform="rotate(-24 57 50)"/>
</svg>`;

  function letter() {
    style();
    const ov = document.createElement('div');
    ov.className = 'ct-ov';
    ov.innerHTML = `<div class="modal-card ct-letter" role="dialog" aria-modal="true" aria-labelledby="ctLetterTitle">
${SEAL}
<p class="eyebrow">Инженерный клуб</p>
<h2 id="ctLetterTitle">Как устроен кабинет</h2>
<p>Это штаб. Здесь видно, что уже пройдено, что дальше и что вы заработали.</p>
<ul class="ct-list">
<li><b>Курс</b> открывается там, где вы остановились, а кольцо на карточке показывает, сколько пройдено.</li>
<li><b>Темы</b> идут по порядку: сделали задание, преподаватель проверил — открылась следующая.</li>
<li><b>Герой</b> растёт от серий, заданий, исследований и оценок. Характеристик шесть, у каждой свой уровень.</li>
<li><b>Вопрос</b> можно задать в чате: ответим там же.</li>
</ul>
<div class="ct-actions"><button type="button" class="btn primary" data-a="show">Показать, где что</button><button type="button" class="btn" data-a="ok">Понятно</button></div>
</div>`;
    document.body.append(ov);
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    const close = () => { try { localStorage.setItem(KEY(currentUid), '1'); } catch (e) {} ov.remove(); document.removeEventListener('keydown', onKey); };
    ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
    document.addEventListener('keydown', onKey);
    ov.querySelector('[data-a=ok]').onclick = close;
    ov.querySelector('[data-a=show]').onclick = () => { close(); tour(currentUid); };
  }

  // шаги: элемент, который подсвечиваем, и что о нём сказать
  const STEPS = [
    { sel: '#myCourseGrid', need: '.cab-course', title: 'Ваши курсы', text: 'Карточка курса: «Открыть» ведёт туда, где вы остановились, а кольцо показывает, сколько уже пройдено.' },
    { sel: '#cabHero', need: '.hero-card, .hero-invite', title: 'Герой-инженер', text: 'Шесть характеристик и уровень. Они растут от серий, заданий, исследований и оценок преподавателя.' },
    { sel: '#myMatsBox', title: 'Материалы', text: 'Материалы по курсам и блокам. Модуль появляется здесь, когда преподаватель подтвердит тему.' },
    { sel: '#myProfileBox', title: 'Мои данные', text: 'Имя и контакт для связи. Их видит преподаватель, когда проверяет работы.' },
    { sel: '.cab-row', title: 'Чат', text: 'Вопрос преподавателю — здесь. Ответ придёт в чат, письмо не нужно.' },
    { sel: '.cab-foot', title: 'Дальше', text: 'Другие программы и помощь. Если что-то непонятно — этот раздел всегда под рукой.' },
  ];

  function tour(uid) {
    style();
    const steps = STEPS.filter((s) => {
      const el = document.querySelector(s.sel);
      if (!el || !el.offsetParent) return false;
      return !s.need || el.querySelector(s.need);
    });
    if (!steps.length) return;
    let i = 0;
    const ov = document.createElement('div');
    ov.className = 'ct-ov-tour';
    ov.innerHTML = '<div class="ct-hole"></div><div class="ct-tip" role="dialog" aria-live="polite"></div>';
    document.body.append(ov);
    const hole = ov.querySelector('.ct-hole'), tip = ov.querySelector('.ct-tip');
    const onKey = (e) => { if (e.key === 'Escape') done(); };
    document.addEventListener('keydown', onKey);
    const done = () => { try { localStorage.setItem(KEY(uid), '1'); } catch (e) {} ov.remove(); document.removeEventListener('keydown', onKey); window.removeEventListener('scroll', place); window.removeEventListener('resize', place); };
    function place() {
      const s = steps[i], el = document.querySelector(s.sel);
      if (!el) return;
      const r = el.getBoundingClientRect();
      const pad = 6;
      hole.style.left = (r.left - pad) + 'px';
      hole.style.top = (r.top - pad) + 'px';
      hole.style.width = (r.width + pad * 2) + 'px';
      hole.style.height = (r.height + pad * 2) + 'px';
      const th = tip.offsetHeight || 150, tw = tip.offsetWidth || 320;
      let top = r.bottom + 14;
      if (top + th > innerHeight - 10) top = Math.max(10, r.top - th - 14);
      let left = Math.min(Math.max(10, r.left + r.width / 2 - tw / 2), innerWidth - tw - 10);
      tip.style.left = left + 'px';
      tip.style.top = top + 'px';
    }
    function draw() {
      const s = steps[i];
      tip.innerHTML = `<span class="ct-n">${i + 1} из ${steps.length}</span><h3>${s.title}</h3><p>${s.text}</p>
<div class="ct-btns"><button type="button" class="btn primary" data-a="next">${i === steps.length - 1 ? 'Готово' : 'Дальше →'}</button>${i ? '<button type="button" class="btn" data-a="back">← Назад</button>' : ''}<button type="button" class="ct-skip" data-a="skip">Пропустить</button></div>`;
      tip.querySelector('[data-a=next]').onclick = () => { if (i === steps.length - 1) return done(); i++; scrollAndDraw(); };
      const back = tip.querySelector('[data-a=back]'); if (back) back.onclick = () => { i--; scrollAndDraw(); };
      tip.querySelector('[data-a=skip]').onclick = done;
      place();
    }
    function scrollAndDraw() {
      const el = document.querySelector(steps[i].sel);
      if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      setTimeout(draw, 320);
    }
    window.addEventListener('scroll', place, { passive: true });
    window.addEventListener('resize', place);
    scrollAndDraw();
  }

  function maybe(uid) {
    currentUid = uid || null;
    try { if (localStorage.getItem(KEY(uid))) return; } catch (e) {}
    // не мешаем окну очков: если оно открыто — покажем донесение при следующем входе
    if (document.querySelector('.hero-ov')) return;
    setTimeout(() => { if (!document.querySelector('.hero-ov') && !document.querySelector('.ct-ov')) letter(); }, 900);
  }

  function show(force, uid) { if (uid) currentUid = uid; if (force) letter(); }
  root.CabTour = { maybe, show, tour };
})(window);
