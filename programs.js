// «Путь инженера»: дерево программ на /programmy/, окно программы и страница темы /temy/<адрес>/.
// Общий файл для браузера и сборки (как course-page.js): данные — content/programs.json,
// их отдаёт сборка (window.PROGRAMS), а здесь только разметка.
// Цена у программы одна — та, что стоит в programs.json; сумму к оплате всё равно считает сервер.
(function (root) {
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const programPath = (p) => `/temy/${p.slug}/`;
  // подробнее о программе: у курса — страница курса, у пробного — его собственная страница
  const morePath = (p) => (p.slug === 'intro' ? programPath(p) : `/kursy/${p.slug}/`);
  const canPay = (p) => p.slug === 'intro' || p.status !== 'soon';

  // Карточка программы в дереве: значок, название, цена, пометка «скоро».
  // Ссылка настоящая (поисковики и новая вкладка), обычный клик открывает окно программы.
  function programCard(p, i) {
    return `<a class="course" href="${programPath(p)}" data-program="${esc(p.slug)}" onclick="return openProgram(event,'${esc(p.slug)}')"><span class="num">${String(i).padStart(2, '0')}</span><span class="icon"><img src="${esc(p.icon)}" alt="" width="120" height="90" loading="lazy" decoding="async"></span><h3>${esc(p.title)}</h3><small>${esc(p.price)}</small>${p.status === 'soon' ? '<span class="psoon">скоро</span>' : ''}</a>`;
  }

  // Дерево: пробный курс → направления (знающий инженер) → индивидуальный проект
  function programsTreeHtml(programs) {
    const [intro, ...branches] = (programs || []).slice(0, 6);
    if (!intro) return '';
    const rootCard = `<a class="course proot" href="${programPath(intro)}" data-program="${esc(intro.slug)}" onclick="return openProgram(event,'${esc(intro.slug)}')"><span class="plevel">${esc(intro.tag || intro.level)}</span><span class="icon"><img src="${esc(intro.icon)}" alt="" width="120" height="90" loading="lazy" decoding="async"></span><h3>${esc(intro.title)}</h3><small>${esc(intro.price)}</small></a>`;
    const project = `<a class="course pproj" href="#" onclick="Support.open({from:'программы'});return false"><span class="plevel">Продвинутый инженер</span><h3>Индивидуальный проект</h3><small>Свой проект с преподавателем · от 30 000 ₽</small></a>`;
    return `<div class="ptree">${rootCard}<span class="pconn" aria-hidden="true"></span>
<p class="pstage"><span aria-hidden="true">🎖</span> Знающий инженер — выберите направление</p>
<div class="pbranches">${branches.map((p, i) => `<div class="pbranch">${programCard(p, i + 1)}</div>`).join('')}</div>
<p class="pstage pstage-end"><span aria-hidden="true">🏆</span> Продвинутый инженер</p>
${project}</div>`;
  }

  // Окно программы (на /programmy/): описание, одна цена и кнопки — подробнее или оплатить
  function programModalHtml(p) {
    const trial = p.slug === 'intro';
    const soon = p.status === 'soon' && !trial;
    const pay = canPay(p)
      ? `<button class="btn primary" onclick="startProgramSignup('${esc(p.slug)}')">${trial ? 'Оплатить пробное занятие' : 'Выбрать этот курс'}</button>`
      : '';
    return `<div class="eyebrow">${esc(p.tag || p.level)}</div>
<h2>${esc(p.title)}</h2>
<p>${esc(p.description || '')}</p>
<p class="pm-price">${esc(p.price)}</p>
<p>Часть тем школьник проходит самостоятельно — с видеоуроками, материалами и заданиями, а на ключевых этапах обсуждает идеи с преподавателем и разрабатывает собственный проект. Мы на связи в чате на протяжении всего курса.</p>
<div class="modal-actions"><a class="btn" href="${morePath(p)}">Подробнее о программе курса →</a>${pay}</div>
${soon ? '<p class="note">Курс в разработке — запись откроется позже.</p>' : ''}`;
  }

  // Страница темы: описание, цена, что будет в курсе, кнопка записи
  function topicBodyHtml(p) {
    const trial = p.slug === 'intro';
    const soon = p.status === 'soon' && !trial;
    const main = trial
      ? '<a class="btn primary" href="/programmy/" onclick="startProgramSignup(\'intro\');return false">Записаться на пробное занятие</a>'
      : soon ? '<span class="btn is-off" aria-disabled="true">Скоро в расписании</span>'
        : `<a class="btn primary" href="/kursy/${esc(p.slug)}/">Записаться на курс</a>`;
    return `<nav class="crumbs" aria-label="Навигация"><a href="/">Главная</a> › <a href="/programmy/">Программы</a> › <span>${esc(p.title)}</span></nav>
<div class="eyebrow">${esc(p.level)}</div>
<h1 class="course-title">${esc(p.title)}</h1>
<p class="section-intro">${esc(p.description || '')}</p>
<p class="topic-price">${esc(p.price)}</p>
${soon ? '<p class="topic-note">Курс в разработке: программу и материалы дополняем. Записаться можно будет, когда откроем набор.</p>' : ''}
${(p.inside || []).length ? `<h2>Что будет в курсе</h2>\n<ul class="topic-inside">${p.inside.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
<div class="bottom">${main}${trial ? '' : ' <a class="btn" href="/programmy/">Все программы</a>'}</div>
<p class="topic-more"><a href="/kak-prohodyat-zanyatiya/">Как проходят занятия →</a></p>`;
  }

  root.programsTreeHtml = programsTreeHtml;
  root.programModalHtml = programModalHtml;
  root.topicBodyHtml = topicBodyHtml;
  root.programPath = programPath;
  if (typeof module !== 'undefined' && module.exports) module.exports = { programsTreeHtml, programModalHtml, topicBodyHtml, programPath };
})(typeof window !== 'undefined' ? window : globalThis);
