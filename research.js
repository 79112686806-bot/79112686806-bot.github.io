// Таблицы исследований: шаблон темы (lessons.research_plan) + данные ученика (research_answers.data).
// Общий модуль для кабинета (ввод) и админ-панели (просмотр).
// Шаблон: { anim, caption, how: [...], tables: [{ title, unit, hint, rows, cols, avg, addRows }] }
(function (root) {
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const col = (c) => (typeof c === 'string' ? { n: c } : c);
  const num = (v) => { const x = parseFloat(String(v ?? '').replace(',', '.').replace(/\s/g, '')); return Number.isFinite(x) ? x : null; };

  function average(t, cells) {
    const vals = t.cols.map(col).map((c, i) => (c.text ? null : num(cells[i]))).filter((x) => x !== null);
    if (!vals.length) return '';
    const a = vals.reduce((s, x) => s + x, 0) / vals.length;
    return String(Math.round(a * 10) / 10).replace('.', ',');
  }

  const rowsOf = (t, d) => [
    ...t.rows.map((name, r) => ({ name, cells: (d.rows && d.rows[r]) || [], fixed: true })),
    ...(d.extra || []).map((x) => ({ name: x.name || '', cells: x.cells || [], fixed: false })),
  ];
  const title = (t) => `<h5>${esc(t.title)}${t.unit ? ` <small>(${esc(t.unit)})</small>` : ''}</h5>` +
    (t.hint ? `<div class="rt-hint" style="margin:-4px 0 6px;color:#6e4b2c;font-family:'PT Serif',Georgia,serif;font-size:13px;font-style:italic">${esc(t.hint)}</div>` : '');

  // ---------- сцена исследования ----------
  const CAR_SCENE = (type) => `
  <div class="r-stage" data-stage="${type}">
    <svg viewBox="0 0 640 200" width="100%" height="200" role="img" aria-label="Опыт: нажми на строку таблицы">
      <rect x="0" y="0" width="640" height="200" fill="#f2e4c4"/>
      <g class="st-wood"><rect x="0" y="150" width="640" height="50" fill="#dcbc8c"/>
        <g stroke="#b8905f" stroke-width="1">
          <line x1="0" y1="162" x2="640" y2="162"/><line x1="0" y1="176" x2="640" y2="176"/><line x1="0" y1="190" x2="640" y2="190"/>
          <line x1="80" y1="150" x2="80" y2="200"/><line x1="220" y1="150" x2="220" y2="200"/><line x1="360" y1="150" x2="360" y2="200"/><line x1="500" y1="150" x2="500" y2="200"/>
        </g>
      </g>
      <g class="st-carpet" opacity="0"><rect x="0" y="150" width="640" height="50" fill="#c98d63"/>
        <g stroke="#a86a45" stroke-width="1.4">
          <path d="M10 160 l4 -4 l4 4 M30 172 l4 -4 l4 4 M52 160 l4 -4 l4 4 M74 172 l4 -4 l4 4 M96 160 l4 -4 l4 4 M118 172 l4 -4 l4 4 M140 160 l4 -4 l4 4 M162 172 l4 -4 l4 4 M184 160 l4 -4 l4 4 M206 172 l4 -4 l4 4 M228 160 l4 -4 l4 4 M250 172 l4 -4 l4 4 M272 160 l4 -4 l4 4 M294 172 l4 -4 l4 4 M316 160 l4 -4 l4 4 M338 172 l4 -4 l4 4 M360 160 l4 -4 l4 4 M382 172 l4 -4 l4 4 M404 160 l4 -4 l4 4 M426 172 l4 -4 l4 4 M448 160 l4 -4 l4 4 M470 172 l4 -4 l4 4 M492 160 l4 -4 l4 4 M514 172 l4 -4 l4 4 M536 160 l4 -4 l4 4 M558 172 l4 -4 l4 4 M580 160 l4 -4 l4 4 M602 172 l4 -4 l4 4"/>
        </g>
      </g>
      <g stroke="#8a6a44" stroke-width="1">
        <line x1="40" y1="150" x2="40" y2="156"/><line x1="140" y1="150" x2="140" y2="156"/><line x1="240" y1="150" x2="240" y2="156"/>
        <line x1="340" y1="150" x2="340" y2="156"/><line x1="440" y1="150" x2="440" y2="156"/><line x1="540" y1="150" x2="540" y2="156"/><line x1="620" y1="150" x2="620" y2="156"/>
      </g>
      <g class="st-dust" opacity="0" fill="#b08a5a">
        <circle cx="26" cy="146" r="2.4"><animate attributeName="opacity" values="0;.8;0" dur="0.7s" repeatCount="indefinite"/></circle>
        <circle cx="46" cy="141" r="3"><animate attributeName="opacity" values="0;.7;0" dur="0.9s" repeatCount="indefinite"/></circle>
        <circle cx="70" cy="145" r="2"><animate attributeName="opacity" values="0;.8;0" dur="0.6s" repeatCount="indefinite"/></circle>
      </g>
      <g transform="translate(40,150)"><g class="st-car" style="--d:0px">
        <ellipse class="st-shadow" cx="50" cy="2" rx="48" ry="5" fill="rgba(74,44,20,.28)"/>
        <g class="st-skid" opacity="0" stroke="#6e4b2c" stroke-width="1.6"><line x1="-6" y1="2" x2="30" y2="2" stroke-dasharray="3 3"/><line x1="46" y1="2" x2="82" y2="2" stroke-dasharray="3 3"/></g>
        <rect class="st-body" x="14" y="-40" width="86" height="18" rx="4" fill="#f6ead0" stroke="#6e4b2c" stroke-width="2"/>
        <rect class="st-cabin" x="32" y="-54" width="32" height="14" rx="3" fill="#efe0c0" stroke="#6e4b2c" stroke-width="2"/>
        <g class="st-wheel"><circle class="st-w1" cx="34" cy="-11" r="11" fill="#e8d4aa" stroke="#6e4b2c" stroke-width="3"/><line x1="34" y1="-22" x2="34" y2="0" stroke="#9a3a1b" stroke-width="2"/></g>
        <g class="st-wheel"><circle class="st-w2" cx="84" cy="-11" r="11" fill="#e8d4aa" stroke="#6e4b2c" stroke-width="3"/><line x1="84" y1="-22" x2="84" y2="0" stroke="#9a3a1b" stroke-width="2"/></g>
      </g></g>
    </svg>
    <p class="st-note">Нажми на строку таблицы — машинка проедет этот вариант. <button type="button" class="st-replay" style="border:1px solid #9a3a1b;background:none;color:#9a3a1b;border-radius:8px;padding:2px 8px;font-size:12px;cursor:pointer">Ещё раз</button></p>
  </div>`;

  const STRENGTH_SCENE = `
  <div class="r-stage" data-stage="strength">
    <svg viewBox="0 0 640 200" width="100%" height="200" role="img" aria-label="Удары по колесу">
      <rect x="0" y="0" width="640" height="200" fill="#f2e4c4"/>
      <line x1="20" y1="170" x2="620" y2="170" stroke="#6e4b2c" stroke-width="2"/>
      <circle cx="330" cy="132" r="30" fill="none" stroke="#6e4b2c" stroke-width="2.4"/>
      <circle cx="330" cy="132" r="6" fill="#9a3a1b"/>
      <g class="st-hammer"><animateTransform attributeName="transform" type="rotate" values="-42 330 40; 22 330 40; -42 330 40" dur="1.8s" repeatCount="indefinite"/>
        <rect x="320" y="30" width="20" height="42" fill="none" stroke="#6e4b2c" stroke-width="2"/>
        <rect x="308" y="62" width="44" height="12" fill="#6e4b2c"/>
      </g>
      <g class="st-crack" stroke="#9a3a1b" stroke-width="2" fill="none" opacity="0">
        <path d="M294 156 l12 10 M366 156 l-12 10 M310 108 l-8 -12 M350 108 l8 -12"/>
      </g>
      <text x="60" y="100" font-family="PT Serif, Georgia, serif" font-size="15" fill="#6e4b2c">считай удары</text>
      <text x="430" y="100" font-family="PT Serif, Georgia, serif" font-size="13" fill="#6e4b2c">пластилин / клей / скотч</text>
    </svg>
    <p class="st-note">Нажми на строку таблицы — увидишь, что происходит с креплением.</p>
  </div>`;

  const STAGE = { friction: CAR_SCENE('friction'), size: CAR_SCENE('size'), motors: CAR_SCENE('motors'), strength: STRENGTH_SCENE };
  // полноценные 3D-сцены (страницы в корне сайта)
  const SCENES = {
    frict: '/research-frict.html',
    size: '/research-size.html',
    strength: '/research-strength.html',
    motors: '/research-motors.html',
    lab: '/research-lab.html',
    shapes: '/research-shapes.html',
    measure: '/research-measure.html',
    air: '/research-air.html',
  };
  // высота под содержимое каждой сцены — чтобы отступ до нижнего текста был одинаковый
  const SCENE_H = { frict: 360, strength: 385, motors: 395, size: 455, lab: 400, shapes: 455, measure: 455, air: 392 };
  // сцена сообщает свою высоту — подгоняем iframe, чтобы отступ до текста был одинаковым
  if (typeof window !== 'undefined' && !window.__sceneHeightBound) {
    window.__sceneHeightBound = true;
    window.addEventListener('message', (e) => {
      const d = e.data;
      if (!d || d.type !== 'scene-height' || typeof d.height !== 'number') return;
      document.querySelectorAll('.r-scene iframe').forEach((fr) => {
        if (fr.contentWindow === e.source) fr.style.height = Math.max(260, Math.min(520, Math.round(d.height))) + 'px';
      });
    });
  }
  const stageBlock = (plan) => {
    if (plan && plan.scene && SCENES[plan.scene]) {
      const src = SCENES[plan.scene] + `?embed=1&v=20261212d${plan.scene === 'air' ? '&chapter=' + encodeURIComponent(plan.scene_mode || '0') : plan.scene === 'lab' ? '&mode=' + encodeURIComponent(plan.scene_mode || 'shapes') : ''}`;
      return `<div class="r-scene" style="margin:0 0 10px;border:0;border-radius:14px;overflow:hidden;background:transparent">` +
        `<iframe src="${src}" title="3D-опыт" loading="lazy" allow="fullscreen" scrolling="no" style="width:100%;height:${SCENE_H[plan.scene] || 400}px;border:0;display:block;background:transparent;overflow:hidden"></iframe></div>` +
        (plan.caption ? `<p class="st-cap" style="margin:4px 0 10px;font-size:14px;line-height:1.45;color:#3a2313">${esc(plan.caption)}</p>` : '');
    }
    return (plan && plan.anim && STAGE[plan.anim])
      ? `<div class="r-stage-wrap">${STAGE[plan.anim]}${plan.caption ? `<p class="st-cap" style="margin:4px 0 10px;font-size:14px;line-height:1.45;color:#3a2313">${esc(plan.caption)}</p>` : ''}</div>`
      : '';
  };
  const howBlock = (plan) => (plan && plan.how && plan.how.length
    ? `<details class="r-how" style="margin:0 0 12px"><summary style="cursor:pointer;font-size:14px;color:#6e4b2c">Как делать</summary><ul style="margin:6px 0 0;padding-left:18px;font-size:14px;line-height:1.5;color:#3a2313">${plan.how.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></details>`
    : '');

  const RA_CSS = `@keyframes raSpin{to{transform:rotate(360deg)}}@keyframes raSkid{0%,100%{transform:translateX(0)}50%{transform:translateX(1.5px)}}` +
    `.st-car{transform:translateX(0);transition:transform 2.6s cubic-bezier(.22,.72,.3,1)}` +
    `.st-car.go{transform:translateX(var(--d))}` +
    `.st-wheel{transform-box:fill-box;transform-origin:center}` +
    `.st-rolling .st-wheel{animation:raSpin 1.1s linear infinite}` +
    `.st-blocked .st-wheel{animation:none}` +
    `.st-blocked .st-skid{opacity:1}` +
    `.st-blocked .st-dust{opacity:1}` +
    `.st-crack.hit{opacity:1}` +
    `.rtable tbody tr{cursor:pointer}` +
    `.rtable tbody tr:hover th{color:#9a3a1b}` +
    `.rtable tbody tr.on th{color:#9a3a1b;font-weight:700}`;
  if (typeof document !== 'undefined' && document.head && !document.getElementById('ra-style')) {
    const st = document.createElement('style');
    st.id = 'ra-style';
    st.textContent = RA_CSS;
    document.head.appendChild(st);
  }

  const D = { friction: [40, 200, 20, 130], size: [90, 160, 240], motors: [60, 110, 160, 220, 140] };
  const R = { friction: [11, 11, 11, 11], size: [9, 13, 18], motors: [11, 11, 11, 11, 11] };

  function playStage(stage, idx) {
    if (!stage) return;
    const type = stage.dataset.stage;
    if (type === 'strength') {
      const crack = stage.querySelector('.st-crack');
      if (crack) {
        crack.classList.remove('hit');
        void crack.getBoundingClientRect();
        crack.classList.add('hit');
        setTimeout(() => crack.classList.remove('hit'), 1200);
      }
      return;
    }
    const car = stage.querySelector('.st-car');
    if (!car) return;
    const ds = D[type] || [90];
    const rs = R[type] || [11];
    const d = ds[idx % ds.length];
    const r = rs[idx % rs.length];
    const blocked = type === 'friction' && idx % 2 === 0;
    const surface = type === 'friction' && idx >= 2 ? 'carpet' : 'wood';
    car.classList.remove('go');
    void car.offsetWidth;
    stage.querySelector('.st-wood').style.opacity = surface === 'wood' ? 1 : 0;
    stage.querySelector('.st-carpet').style.opacity = surface === 'carpet' ? 1 : 0;
    stage.style.setProperty('--r', r + 'px');
    stage.querySelectorAll('.st-wheel').forEach((g, i) => {
      const c = g.querySelector('circle');
      const line = g.querySelector('line');
      const cx = i === 0 ? 34 : 84;
      c.setAttribute('cx', cx); c.setAttribute('cy', -r); c.setAttribute('r', r);
      line.setAttribute('x1', cx); line.setAttribute('x2', cx); line.setAttribute('y1', -2 * r); line.setAttribute('y2', 0);
    });
    const body = stage.querySelector('.st-body');
    const cab = stage.querySelector('.st-cabin');
    body.setAttribute('y', -(2 * r + 18));
    cab.setAttribute('y', -(2 * r + 32));
    car.style.setProperty('--d', d + 'px');
    stage._idx = idx;
    stage.classList.toggle('st-blocked', blocked);
    stage.classList.toggle('st-rolling', !blocked);
    void car.offsetWidth;
    requestAnimationFrame(() => car.classList.add('go'));
  }

  function run(root) {
    if (!root) return;
    root.querySelectorAll('.r-stage').forEach((stage) => playStage(stage, 0));
  }

  // ---------- таблицы ----------
  const wrapTable = (t, attrs, body, after = '') => `<div class="rtable"${attrs}>${title(t)}<div class="rt-scroll"><table>${head(t)}<tbody>${body}</tbody></table></div>${after}</div>`;
  const head = (t) => `<thead><tr><th>Вариант</th>${t.cols.map((c) => `<th>${esc(col(c).n)}</th>`).join('')}${t.avg ? '<th>Среднее</th>' : ''}</tr></thead>`;

  const editRow = (t, row) => `<tr data-fixed="${row.fixed ? 1 : 0}">` +
    `<th>${row.fixed ? esc(row.name) : `<input class="rt-name" value="${esc(row.name)}" placeholder="Свой вариант" maxlength="60">`}</th>` +
    t.cols.map((c, ci) => `<td><input class="rt-cell" data-c="${ci}" value="${esc(row.cells[ci] ?? '')}" maxlength="${col(c).text ? 60 : 12}"${col(c).text ? '' : ' inputmode="decimal"'}></td>`).join('') +
    (t.avg ? `<td class="rt-avg">${esc(average(t, row.cells))}</td>` : '') + '</tr>';

  function editHtml(plan, data, opt) {
    if (!plan || !plan.tables) return '';
    return (opt && opt.skipScene ? '' : stageBlock(plan)) + howBlock(plan) + plan.tables.map((t, ti) => {
      const d = (data && data.tables && data.tables[ti]) || {};
      return wrapTable(t, ` data-t="${ti}"`, rowsOf(t, d).map((row) => editRow(t, row)).join(''),
        t.addRows ? '<button type="button" class="rt-add">+ строка</button>' : '');
    }).join('');
  }

  function bind(box, plan, onChange) {
    run(box.closest('.research-card') || box);
    box.addEventListener('click', (e) => {
      const tr = e.target.closest('.rtable tr');
      if (!tr) return;
      const stage = (box.closest('.research-card') || box).querySelector('.r-stage');
      const table = tr.closest('.rtable');
      const idx = [...table.querySelectorAll('tbody tr')].indexOf(tr);
      playStage(stage, Math.max(0, idx));
      (box.closest('.research-card') || box).querySelectorAll('.rtable tr.on').forEach((x) => x.classList.remove('on'));
      tr.classList.add('on');
    });
    box.addEventListener('input', (e) => {
      const tr = e.target.closest('.rtable tr');
      if (!tr) return;
      const t = plan.tables[+tr.closest('.rtable').dataset.t];
      const avg = tr.querySelector('.rt-avg');
      if (avg) avg.textContent = average(t, [...tr.querySelectorAll('.rt-cell')].map((i) => i.value));
      onChange();
    });
    box.addEventListener('click', (e) => {
      const b = e.target.closest('.st-replay');
      if (b) {
        const st = b.closest('.r-stage');
        playStage(st, st._idx || 0);
        return;
      }
      const b2 = e.target.closest('.rt-add');
      if (b2) {
        const wrap = b2.closest('.rtable'), t = plan.tables[+wrap.dataset.t];
        wrap.querySelector('tbody').insertAdjacentHTML('beforeend', editRow(t, { name: '', cells: [], fixed: false }));
        wrap.querySelector('tbody tr:last-child input').focus();
      }
    });
  }

  function collect(box, plan) {
    return {
      tables: plan.tables.map((t, ti) => {
        const out = { rows: [], extra: [] };
        const wrap = box.querySelector(`.rtable[data-t="${ti}"]`);
        if (!wrap) return out;
        wrap.querySelectorAll('tbody tr').forEach((tr) => {
          const cells = [...tr.querySelectorAll('.rt-cell')].map((i) => i.value.trim());
          if (tr.dataset.fixed === '1') { out.rows.push(cells); return; }
          const name = tr.querySelector('.rt-name').value.trim();
          if (name || cells.some(Boolean)) out.extra.push({ name, cells });
        });
        return out;
      }),
    };
  }

  function viewHtml(plan, data) {
    if (!plan || !plan.tables) return '';
    return stageBlock(plan) + howBlock(plan) + plan.tables.map((t, ti) => {
      const d = (data && data.tables && data.tables[ti]) || {};
      return wrapTable(t, '', rowsOf(t, d).map((row) =>
        `<tr><th>${esc(row.name) || '—'}</th>${t.cols.map((c, ci) => `<td>${esc(row.cells[ci] ?? '')}</td>`).join('')}${t.avg ? `<td class="rt-avg">${esc(average(t, row.cells))}</td>` : ''}</tr>`).join(''));
    }).join('');
  }

  const filled = (data) => !!(data && data.tables && data.tables.some((t) => (t.rows || []).some((r) => r.some(Boolean)) || (t.extra || []).length));

  root.Research = { editHtml, bind, collect, viewHtml, average, filled, run, scene: stageBlock };
})(typeof window !== 'undefined' ? window : globalThis);
