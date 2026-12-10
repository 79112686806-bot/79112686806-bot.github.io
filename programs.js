// «Путь инженера»: дерево на /programmy/, окно программы и страница программы /temy/<адрес>/.
// Общий файл для браузера и сборки (как course-page.js): данные — content/programs.json,
// их отдаёт сборка (window.PROGRAMS), готовые значки — там же (p.svg — встроенный SVG с pathLength).
(function (root) {
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const programPath = (p) => `/temy/${p.slug}/`;
  const isProject = (p) => p.kind === 'project';
  // у программы-курса «подробнее» — страница курса; у пробного и проекта — своя страница программы
  const morePath = (p) => (isProject(p) ? programPath(p) : `/kursy/${p.slug}/`);
  const canPay = (p) => !isProject(p) && (p.slug === 'intro' || p.status !== 'soon');
  const isSoon = (p) => p.status === 'soon' && p.slug !== 'intro';

  // Значок программы: встроенный SVG (сборка кладёт p.svg) — по наведению линии дорисовываются
  const iconHtml = (p, size = 0) => (p.svg
    ? `<span class="picon" aria-hidden="true">${p.svg}</span>`
    : `<img src="${esc(p.icon)}" alt="" width="120" height="90" loading="lazy" decoding="async">`);

  // Начало темы — жирным, уточнение после точки — обычным
  function titleHtml(p) {
    const m = String(p.title).match(/^(.+?)\.\s+(.+)$/);
    return m ? `<b>${esc(m[1])}.</b> ${esc(m[2])}` : `<b>${esc(p.title)}</b>`;
  }

  // выбранный формат участия: 3 встречи (9 500 ₽) или 1 встреча (3 500 ₽)
  let programTariff = 'full';
  try { const saved = localStorage.getItem('programTariff'); if (saved === 'light') programTariff = 'light'; } catch (e) {}
  const priceText = (p) => programTariff === 'light' ? '3 500 ₽' : esc(p.price || '9 500 ₽');

  // Карточка программы в дереве: значок, название, цена, пометка «скоро».
  // Ссылка настоящая (поисковики и новая вкладка), обычный клик открывает окно программы.
  function programCard(p, i) {
    return `<a class="course" href="${programPath(p)}" data-program="${esc(p.slug)}" onclick="return openProgram(event,'${esc(p.slug)}')"><span class="num">${String(i).padStart(2, '0')}</span><span class="icon">${iconHtml(p)}</span><h3>${titleHtml(p)}</h3><small class="pprice" data-full="${esc(p.price || '9 500 ₽')}" data-light="3 500 ₽">${priceText(p)}</small>${isSoon(p) ? '<span class="psoon">скоро</span>' : ''}</a>`;
  }

  // Переключатель формата: обе цены видны сразу, карточки показывают выбранную.
  function tariffSwitchHtml() {
    return `<div class="ptariff" role="group" aria-label="Формат участия">
  <span class="pt-lbl">Формат участия</span>
  <button type="button" class="pt-opt${programTariff === 'full' ? ' on' : ''}" data-tariff="full"><span>3 встречи</span><b>9 500 ₽</b></button>
  <button type="button" class="pt-opt${programTariff === 'light' ? ' on' : ''}" data-tariff="light"><span>1 встреча</span><b>3 500 ₽</b></button>
</div>
<p class="pt-note">Тариф выбирается один раз — после покупки нельзя будет доплатить и получить больше встреч.</p>`;
  }

  function syncTariff() {
    document.querySelectorAll('.ptariff [data-tariff]').forEach((b) => b.classList.toggle('on', b.dataset.tariff === programTariff));
    document.querySelectorAll('.pbranches .pprice').forEach((s) => { s.textContent = programTariff === 'light' ? s.dataset.light : s.dataset.full; });
  }
  if (typeof window !== 'undefined' && !window.programTariff) window.programTariff = programTariff;
  if (typeof document !== 'undefined') {
    document.addEventListener('click', (e) => {
      const b = e.target.closest('.ptariff [data-tariff]');
      if (!b) return;
      programTariff = b.dataset.tariff;
      try { localStorage.setItem('programTariff', programTariff); } catch (err) {}
      window.programTariff = programTariff;
      syncTariff();
    });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncTariff);
    else setTimeout(syncTariff, 0);
  }

  // Дерево: пробный курс → направления (знающий инженер) → стрелки → индивидуальный проект
  function programsTreeHtml(programs) {
    const list = (programs || []).slice(0, 7);
    const intro = list.find((p) => p.slug === 'intro') || list[0];
    const project = list.find(isProject);
    const branches = list.filter((p) => p !== intro && p !== project).slice(0, 5);
    if (!intro) return '';
    const rootCard = `<a class="course proot" href="${programPath(intro)}" data-program="${esc(intro.slug)}" onclick="return openProgram(event,'${esc(intro.slug)}')"><span class="plevel">${esc(intro.tag || intro.level)}</span><span class="icon">${iconHtml(intro)}</span><h3>${titleHtml(intro)}</h3><small>${esc(intro.price)}${intro.old ? ` <s>${esc(intro.old)}</s>` : ''}${intro.discount ? ` <em>${esc(intro.discount)}</em>` : ''}</small></a>`;
    const projectCard = project
      ? `<a class="course pproj" href="${programPath(project)}" data-program="${esc(project.slug)}" onclick="return openProgram(event,'${esc(project.slug)}')"><span class="plevel">${esc(project.tag || project.level)}</span><span class="icon">${iconHtml(project)}</span><h3>${titleHtml(project)}</h3><small>${esc(project.price)}</small></a>`
      : '';
    const merge = project && branches.length
      ? `<div class="pflow" aria-hidden="true"><svg viewBox="0 0 1000 116" preserveAspectRatio="none"><path d="M100 0V22M300 0V22M500 0V22M700 0V22M900 0V22M100 22H900"/><path d="M350 22V58Q350 76 368 76H500M650 22V58Q650 76 632 76H500M500 76V100"/><path class="head" d="M490 98h20l-10 13z"/></svg><b class="pword"><span aria-hidden="true">🏆</span> Продвинутый инженер</b></div>`
      : '';
    return `<div class="ptree">${rootCard}<span class="pconn" aria-hidden="true"></span>
<p class="pstage"><span aria-hidden="true">🎖</span> Знающий инженер — выберите направление</p>
${tariffSwitchHtml()}
<div class="pbranches">${branches.map((p, i) => `<div class="pbranch">${programCard(p, i + 1)}</div>`).join('')}</div>
${merge}
${projectCard}</div>`;
  }

  // Окно программы: только основная информация, без цены (цена — на странице программы и в оплате)
  function programModalHtml(p) {
    const project = isProject(p);
    const soon = isSoon(p);
    const pay = canPay(p)
      ? `<button class="btn primary" onclick="${p.slug === 'intro' ? `startProgramSignup('${esc(p.slug)}')` : `chooseCourseTariff('${esc(p.slug)}')`}">${p.slug === 'intro' ? 'Оплатить пробное занятие' : 'Выбрать этот курс'}</button>`
      : '';
    const talk = project ? `<button class="btn primary" onclick="closeModal();openProjectForm()">Обсудить проект</button>` : '';
    const more = project ? 'Подробнее о проекте →' : 'Подробнее о программе курса →';
    return `<div class="eyebrow">${esc(p.tag || p.level)}</div>
<h2>${esc(p.title)}</h2>
<p>${esc(p.description || '')}</p>
<p>${project ? 'Ребёнок придумывает проект сам. Мы помогаем разобрать его на понятные шаги, проверить расчёты и довести до готового результата.' : 'Часть тем школьник проходит самостоятельно — с видеоуроками, материалами и заданиями, а на темах с исследованиями обсуждает идеи с преподавателем и разрабатывает собственный проект. Мы на связи в чате на протяжении всего курса.'}</p>
<div class="modal-actions"><a class="btn" href="${morePath(p)}">${more}</a>${talk}${pay}</div>
${soon ? '<p class="note">Курс в разработке — запись откроется позже.</p>' : ''}`;
  }

  // Частые вопросы индивидуального проекта: из них же собирается FAQPage в разметке
  const PROJECT_FAQ = [
    ['Сколько стоит индивидуальный проект?', 'От 30 000 до 150 000 ₽. Цена зависит от темы, числа встреч и материалов — точную смету присылаем после первого разговора.'],
    ['Сколько времени это займёт?', 'Обычно от месяца до полугода. На встрече разбиваем работу на этапы и договариваемся о темпе.'],
    ['Что нужно от ребёнка?', 'Идея и желание её сделать. Если идеи пока нет, поможем выбрать из того, что интересно ребёнку.'],
    ['Что получится в конце?', 'Чертёж, расчёт или модель — то, что можно показать и обсудить. В конце ребёнок защищает проект перед преподавателем и родителями.'],
  ];
  function projectFaqHtml() {
    return `<h2>Частые вопросы</h2><div class="faq">${PROJECT_FAQ.map(([q, a]) => `<details class="faq-item"><summary>${esc(q)}</summary><div class="faq-a">${esc(a)}</div></details>`).join('')}</div>`;
  }

  // Страница программы /temy/<адрес>/ — тот же каркас, что у страницы курса
  function programPageHtml(p) {
    const project = isProject(p);
    const trial = p.slug === 'intro';
    const soon = isSoon(p);
    const icon = (d) => `<span class="fact-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg></span>`;
    const ICON_FORMAT = '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/><path d="M10 8.5l4 1.5-4 1.5z"/>';
    const ICON_PROGRAM = '<path d="M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-.5V19c-2.5-1.5-5.5-1.5-8 .5-2.5-2-5.5-2-8-.5z"/><path d="M12 6v13.5"/>';
    const ICON_PRICE = '<path d="M3 12.5V4h8.5L20 12.5 12.5 20z"/><circle cx="7.5" cy="8.5" r="1.3"/>';
    const format = project
      ? '<ul class="fact-list"><li>онлайн-встречи с преподавателем</li><li>раз в неделю или чаще — как договоримся</li><li>между встречами ребёнок работает сам, мы отвечаем в чате</li></ul>'
      : trial
        ? '<ul class="fact-list"><li>первое занятие с преподавателем</li><li>сборка тележки из набора клуба</li><li>чат до и после занятия</li></ul>'
        : '<ul class="fact-list"><li>самостоятельные видеоуроки и задания</li><li>встречи с преподавателем на темах с исследованиями</li><li>чат по каждому модулю</li></ul>';
    const formatLead = project ? 'Онлайн, с преподавателем:' : trial ? 'Онлайн, одно занятие:' : 'Онлайн, через личный кабинет:';
    const priceNote = project
      ? 'Точную смету составим после первого разговора: цена зависит от темы, числа встреч и материалов.'
      : trial ? 'Первое занятие и встреча с преподавателем.'
        : 'Если нужны дополнительные встречи — напишите, согласуем.';
    const price = `<b>${esc(p.price)}</b>${!project && p.old ? ` <s>${esc(p.old)}</s>` : ''}${!project && p.discount ? ` <em>${esc(p.discount)}</em>` : ''}`;
    const main = project
      ? '<button type="button" class="btn primary" onclick="openProjectForm()">Обсудить проект</button>'
      : soon ? '<span class="btn is-off" aria-disabled="true">Скоро в расписании</span>'
        : trial ? `<button type="button" class="btn primary" onclick="startProgramSignup('intro')">Записаться на пробное занятие</button>`
          : `<a class="btn primary" href="/kursy/${esc(p.slug)}/">Записаться на курс</a>`;
    const steps = typeof courseStepsHtml === 'function' && !project
      ? `<h2>Как проходят занятия</h2>\n<p>Курс устроен как маршрут:</p>\n${courseStepsHtml()}`
      : '';
    const projectSteps = project
      ? `<h2>Как это устроено</h2>
<ol class="road-steps">
<li><span class="rs-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20l1.2-4.2L16 4l4 4L8.2 20z"/><path d="M14.5 5.5l4 4"/></svg></span><b>Разговор об идее</b><small>что ребёнок хочет сделать и зачем это ему</small></li>
<li><span class="rs-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3.5" width="16" height="17" rx="2"/><path d="M8 9h8M8 13h5M8 17h7"/></svg></span><b>План работ</b><small>разбиваем проект на этапы и договариваемся о встречах</small></li>
<li><span class="rs-ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 6.5l3 3-7.5 7.5H7v-3z"/><circle cx="17.5" cy="17.5" r="3"/></svg></span><b>Работа и защита</b><small>ребёнок делает, мы проверяем; в конце показываем результат родителям</small></li>
</ol>`
      : '';
    return `<nav class="crumbs" aria-label="Навигация"><a href="/">Главная</a> › <a href="/programmy/">Программы</a> › <span>${esc(p.title)}</span></nav>
<div class="eyebrow">${esc(p.level)}</div>
<h1 class="course-title">${esc(p.title)}</h1>
<p class="section-intro">${esc(p.description || '')}</p>
<div class="features how-steps course-facts">
  <div class="feature">${icon(ICON_FORMAT)}<strong>Формат</strong><p class="fact-lead">${formatLead}</p>${format}
    <p class="fact-small">${project ? 'Если удобнее заниматься в другое время — скажите, подстроимся.' : 'На каждую встречу отводим около часа.'}</p></div>
  <div class="feature">${icon(ICON_PROGRAM)}<strong>${project ? 'Что входит' : 'Что будет в программе'}</strong>
    <ul class="fact-list">${(p.inside || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
  <div class="feature">${icon(ICON_PRICE)}<strong>Стоимость</strong>
    <ul class="fact-prices"><li class="fact-best"><span>${project ? 'Индивидуальный проект' : trial ? 'Пробное занятие' : 'Весь курс'}</span>${price}<small>${priceNote}</small></li></ul></div>
</div>
<div class="bottom">${main}${project || trial ? '' : ' <a class="btn" href="/programmy/">Все программы</a>'}</div>
${steps}
${projectSteps}
${project ? projectFaqHtml() : ''}
<p class="road-more"><a href="/kak-prohodyat-zanyatiya/">Подробнее о формате занятий →</a></p>`;
  }

  root.programsTreeHtml = programsTreeHtml;
  root.programModalHtml = programModalHtml;
  root.programPageHtml = programPageHtml;
  root.projectFaq = PROJECT_FAQ;
  root.programPath = programPath;
  if (typeof module !== 'undefined' && module.exports) module.exports = { programsTreeHtml, programModalHtml, programPageHtml, programPath };
})(typeof window !== 'undefined' ? window : globalThis);
