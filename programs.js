// «Путь инженера»: дерево программ на /programmy/ и страница темы /temy/<адрес>/.
// Общий файл для браузера и сборки (как course-page.js): данные — content/programs.json,
// их отдаёт сборка (window.PROGRAMS), а здесь только разметка.
(function (root) {
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const num = (s) => Number(String(s || '').replace(/[^\d]/g, '')) || 0;
  const programPath = (p) => `/temy/${p.slug}/`;

  // Карточка программы в дереве: значок, название, цена, пометка «скоро»
  function programCard(p, i) {
    return `<a class="course" href="${programPath(p)}"><span class="num">${String(i).padStart(2, '0')}</span><span class="icon"><img src="${esc(p.icon)}" alt="" width="120" height="90" loading="lazy" decoding="async"></span><h3>${esc(p.title)}</h3><small>${esc(p.price)}${p.old ? ` <s>${esc(p.old)}</s>` : ''}</small>${p.status === 'soon' ? '<span class="psoon">скоро</span>' : ''}</a>`;
  }

  // Дерево: пробный курс → направления (знающий инженер) → индивидуальный проект
  function programsTreeHtml(programs) {
    const [intro, ...branches] = (programs || []).slice(0, 6);
    if (!intro) return '';
    const rootCard = `<a class="course proot" href="${programPath(intro)}"><span class="plevel">${esc(intro.tag || intro.level)}</span><span class="icon"><img src="${esc(intro.icon)}" alt="" width="120" height="90" loading="lazy" decoding="async"></span><h3>${esc(intro.title)}</h3><small>${esc(intro.price)}${intro.old ? ` <s>${esc(intro.old)}</s>` : ''}${intro.discount ? ` <em>${esc(intro.discount)}</em>` : ''}</small></a>`;
    const project = `<a class="course pproj" href="#" onclick="Support.open({from:'программы'});return false"><span class="plevel">Продвинутый инженер</span><h3>Индивидуальный проект</h3><small>Свой проект с преподавателем · от 30 000 ₽</small></a>`;
    return `<div class="ptree">${rootCard}<span class="pconn" aria-hidden="true"></span>
<p class="pstage"><span aria-hidden="true">🎖</span> Знающий инженер — выберите направление</p>
<div class="pbranches">${branches.map((p, i) => `<div class="pbranch">${programCard(p, i + 1)}</div>`).join('')}</div>
<p class="pstage pstage-end"><span aria-hidden="true">🏆</span> Продвинутый инженер</p>
${project}</div>`;
  }

  // Страница темы: описание, цена, что будет в курсе, кнопка записи
  function topicBodyHtml(p) {
    const soon = p.status === 'soon' && p.slug !== 'intro';
    const old = num(p.old);
    // пробный — первая ступень пути: кнопка ведёт в каталог программ (его как раз переделываем)
    const main = p.slug === 'intro'
      ? '<a class="btn primary" href="/programmy/">Записаться на пробное занятие</a>'
      : soon ? '<span class="btn is-off" aria-disabled="true">Скоро в расписании</span>'
        : `<a class="btn primary" href="/kursy/${esc(p.slug)}/">Записаться на курс</a>`;
    const all = p.slug === 'intro' ? '' : ' <a class="btn" href="/programmy/">Все программы</a>';
    return `<nav class="crumbs" aria-label="Навигация"><a href="/">Главная</a> › <a href="/programmy/">Программы</a> › <span>${esc(p.title)}</span></nav>
<div class="eyebrow">${esc(p.level)}</div>
<h1 class="course-title">${esc(p.title)}</h1>
<p class="section-intro">${esc(p.description || '')}</p>
<p class="topic-price">${esc(p.price)}${old ? ` <s>${esc(old.toLocaleString('ru-RU'))} ₽</s>` : ''}${p.discount ? ` <em>${esc(p.discount)}</em>` : ''}</p>
${soon ? '<p class="topic-note">Курс в разработке: программу и материалы дополняем. Записаться можно будет, когда откроем набор.</p>' : ''}
${(p.inside || []).length ? `<h2>Что будет в курсе</h2>\n<ul class="topic-inside">${p.inside.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
<div class="bottom">${main}${all}</div>
<p class="topic-more"><a href="/kak-prohodyat-zanyatiya/">Как проходят занятия →</a></p>`;
  }

  root.programsTreeHtml = programsTreeHtml;
  root.topicBodyHtml = topicBodyHtml;
  root.programPath = programPath;
  if (typeof module !== 'undefined' && module.exports) module.exports = { programsTreeHtml, topicBodyHtml, programPath };
})(typeof window !== 'undefined' ? window : globalThis);
