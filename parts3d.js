// 3D-сборка деталей на модели машины (three.js из vendor через import map).
// Parts3D.open({ kind, quality, mode, onDone }) — машина на подъёмнике, деталь ставится физически:
//   колесо надевается на ступицу с тормозным диском, ось поднимается в подвеску, двигатель опускается на подушки,
//   кузов — на раму. Три шага: попади в паз, затяни (держи кнопку), выставь зазор/биение.
// onDone({ pos, timing }) — точность 0…100; качество ★ решает сервер.
(function () {
  const CSS = `
.p3d{max-width:600px;color:#3a2313}
.p3d h3{margin:0 0 4px;font:700 24px "Cormorant Garamond",Georgia,serif}
.p3d-sub{margin:0 0 10px;color:#6e4b2c;font-size:14.5px;line-height:1.4}
.p3d canvas{display:block;width:100%;height:330px;border-radius:12px;background:linear-gradient(#f6ecd8,#e8d7b7);touch-action:none;cursor:grab}
.p3d-hud{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:8px 0 2px;font:700 14px "PT Serif",Georgia,serif;color:#3a2313}
.p3d-hud span{font-weight:400;color:#8a6d1f}
.p3d-live{height:8px;border-radius:4px;background:#efe3cf;border:1px solid rgba(58,35,19,.18);overflow:hidden;margin-bottom:6px}
.p3d-live i{display:block;height:100%;width:0;background:linear-gradient(90deg,#c9a227,#4f8a4a);transition:width .12s}
.p3d-ctl{display:grid;gap:8px;justify-items:stretch;width:100%;margin-top:6px}
.p3d-ctl .hero-b{justify-self:center}
.p3d-gauge{position:relative;height:30px;border-radius:15px;background:#efe3cf;border:1.5px solid rgba(58,35,19,.25);overflow:hidden}
.p3d-gauge i{position:absolute;left:0;top:0;bottom:0;width:0;background:linear-gradient(90deg,#c9a227,#4f8a4a)}
.p3d-gauge span{position:absolute;left:50%;top:0;bottom:0;width:2px;background:#4f8a4a;opacity:.7}
.p3d-gauge b{position:absolute;inset:0;display:grid;place-items:center;font:700 13px "PT Serif",Georgia,serif;color:#3a2313}
.p3d-gap-scale{position:relative;display:flex;justify-content:space-between;font-size:12.5px;color:#6e4b2c;width:100%}
.p3d-gap-zone{position:absolute;top:-2px;width:12%;height:12px;border-radius:6px;background:rgba(94,160,90,.4);border:1.5px solid #4f8a4a;pointer-events:none}
.p3d input[type=range]{width:100%}
.p3d-tip{margin-top:4px;color:#4f8a4a;font-weight:700;min-height:18px}
.p3d-result{display:grid;justify-items:center;gap:8px;padding:8px 0}
.p3d-result b{font:700 20px "Cormorant Garamond",Georgia,serif}
.p3d-bar{width:80%;height:10px;border-radius:5px;background:#efe3cf;border:1px solid rgba(58,35,19,.2);overflow:hidden}
.p3d-bar i{display:block;height:100%;background:linear-gradient(90deg,#c9a227,#4f8a4a)}
`;
  function style() { if (document.getElementById('p3d-css')) return; const s = document.createElement('style'); s.id = 'p3d-css'; s.textContent = CSS; document.head.append(s); }
  const H = () => window.Hero;
  const QUAL = [null,
    { c: '#8c8c8c', n: 'Обычная' }, { c: '#4f8a4a', n: 'Хорошая' }, { c: '#3f6d8a', n: 'Редкая' },
    { c: '#7a4fa3', n: 'Отличная' }, { c: '#c9a227', n: 'Золотая' }];
  const NAME = { wheels: 'Колёса', axle: 'Ось', engine: 'Двигатель', body: 'Кузов' };
  const STEP1 = {
    wheels: '1. Надень колесо на ступицу — тяни влево',
    axle: '1. Подними ось в подвеску — тяни вверх',
    engine: '1. Опусти двигатель на подушки — тяни вниз',
    body: '1. Опусти кузов на раму — тяни вниз'
  };
  // у каждой детали в мастерской своя сцена и свой инструмент
  const MAKE = {
    wheels: { step1: '1. Надень шину на диск — тяни вниз', sub: 'Шиномонтаж: надень шину, накачай и отбалансируй.', step2: '2. Накачай шину — держи пистолет, пока давление не дойдёт до 2.2 атм', step3: '3. Отбалансируй колесо — выставь грузик', tool: 'hose', gauge: 'Давление', low: 'спущено', high: 'перекачано' },
    axle: { step1: '1. Положи заготовку на наковальню — тяни вниз', sub: 'Кузница: нагрей, откуй и закали ось.', step2: '2. Откуй ось — бей молотом в зелёной зоне', step3: '3. Закали ось в масле — выставь температуру', tool: 'hammer', gauge: 'Удар', low: 'холодная', high: 'перегрев' },
    engine: { step1: '1. Опусти блок на стенд — тяни вниз', sub: 'Моторный цех: собери головку, затяни и запусти.', step2: '2. Затяни головку блока — держи до нужного момента', step3: '3. Запусти двигатель — выставь обороты', tool: 'wrench', gauge: 'Момент', low: 'недотянуто', high: 'перетянуто' },
    body: { step1: '1. Закрепи панель на стапеле — тяни вниз', sub: 'Кузовной цех: выбей вмятину и отполируй панель.', step2: '2. Выбей вмятину — бей молотом в зелёной зоне', step3: '3. Отполируй панель — выставь блеск', tool: 'hammer', gauge: 'Удар', low: 'матовая', high: 'перегрев' }
  };
  const TARGETS = {
    wheels: { x: -1.35, y: 0.42, z: 0.85 },
    axle: { x: 1.35, y: 0.42, z: 0 },
    engine: { x: 0.95, y: 0.74, z: 0 },
    body: { x: 0, y: 1.0, z: 0 }
  };
  const STARTS = {
    wheels: { x: -1.35, y: 0.42, z: 2.05 },
    axle: { x: 1.35, y: 1.75, z: 0 },
    engine: { x: 0.95, y: 1.9, z: 0 },
    body: { x: 0, y: 2.4, z: 0 }
  };
  const stars = (q) => { const n = Math.max(0, Math.min(5, q | 0)); return '★'.repeat(n) + '☆'.repeat(5 - n); };
  const overlay = (html, onClose) => (H() && H().overlay ? H().overlay(html, onClose) : (() => {
    const w = document.createElement('div');
    w.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.4);display:grid;place-items:center;z-index:9';
    w.innerHTML = `<div style="background:#fff8ea;padding:20px;max-width:620px">${html}</div>`;
    document.body.append(w);
    return { box: w, close() { w.remove(); onClose && onClose(); } };
  })());

  // мягкое студийное освещение с отражениями (комната из three.js addons)
  async function studio(THREE, renderer, scene) {
    try {
      const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
      const pm = new THREE.PMREMGenerator(renderer);
      scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    } catch (e) { /* без окружения — обычный свет */ }
  }
  // деталь для верстака (создание): те же формы, что и на машине
  function partMesh(THREE, kind) {
    const mat = (c, r = 0.55, m = 0.15) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
    const g = new THREE.Group();
    const mesh = (geo, color, r, m, x = 0, y = 0, z = 0, rx = 0, rz = 0) => {
      const o = new THREE.Mesh(geo, mat(color, r, m));
      o.position.set(x, y, z); o.rotation.x = rx; o.rotation.z = rz; g.add(o); return o;
    };
    if (kind === 'wheels') {
      mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.34, 30), '#33261c', 0.85, 0.05, 0, 0, 0, Math.PI / 2, 0);
      mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.37, 24), '#c9a227', 0.3, 0.8, 0, 0, 0, Math.PI / 2, 0);
      mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.4, 16), '#e2cfa6', 0.3, 0.6, 0, 0, 0, Math.PI / 2, 0);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const s = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.06), mat('#c9a227', 0.35, 0.75));
        s.position.set(Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0.19); s.rotation.z = a; g.add(s);
      }
    } else if (kind === 'axle') {
      mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.2, 16), '#6e4b2c', 0.4, 0.7, 0, 0, 0, 0, Math.PI / 2);
      for (const x of [-1.2, 1.2]) mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.3, 20), '#8a7a68', 0.35, 0.8, x, 0, 0, 0, Math.PI / 2);
    } else if (kind === 'engine') {
      mesh(new THREE.BoxGeometry(1.5, 1, 1.2), '#7a4f2a', 0.45, 0.5, 0, 0.5, 0);
      for (let i = 0; i < 4; i++) mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 12), '#c9a227', 0.4, 0.7, -0.45 + i * 0.3, 1.1, 0);
      mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 10), '#8a7a68', 0.4, 0.8, 0.7, 0.7, 0.4, 0, Math.PI / 3);
    } else {
      mesh(new THREE.BoxGeometry(2.8, 0.5, 1.3), '#9a3a1b', 0.45, 0.25, 0, 0.3, 0);
      mesh(new THREE.BoxGeometry(1.2, 0.55, 1.1), '#c9a227', 0.45, 0.3, 0.25, 0.8, 0);
      mesh(new THREE.BoxGeometry(0.8, 0.35, 1.2), '#9a3a1b', 0.45, 0.25, -1.3, 0.25, 0);
    }
    return g;
  }
  function build(THREE) {
    const mat = (color, rough = 0.55, metal = 0.15) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
    const add = (parent, mesh) => { parent.add(mesh); return mesh; };
    const box = (parent, w, h, d, color, x, y, z, rough, metal) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, rough, metal));
      m.position.set(x, y, z); return add(parent, m);
    };
    const cyl = (parent, r1, r2, h, color, x, y, z, axis, seg = 24, rough, metal) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat(color, rough, metal));
      m.position.set(x, y, z);
      if (axis === 'x') m.rotation.z = Math.PI / 2;
      if (axis === 'z') m.rotation.x = Math.PI / 2;
      return add(parent, m);
    };
    const wheel = (r = 0.42, w = 0.26) => {
      const g = new THREE.Group();
      cyl(g, r, r, w, '#2a2622', 0, 0, 0, 'z', 30, 0.85, 0.05);
      cyl(g, r * 0.62, r * 0.62, w * 1.03, '#b9b9c2', 0, 0, 0, 'z', 24, 0.3, 0.85);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const s = new THREE.Mesh(new THREE.BoxGeometry(r * 0.52, 0.05, 0.06), mat('#c9a227', 0.35, 0.75));
        s.position.set(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3, w * 0.52);
        s.rotation.z = a; g.add(s);
      }
      cyl(g, 0.1, 0.1, w * 1.2, '#e2cfa6', 0, 0, 0, 'z', 16, 0.3, 0.6);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.07, 8), mat('#d8d8de', 0.3, 0.9));
        b.rotation.x = Math.PI / 2;
        b.position.set(Math.cos(a) * 0.16, Math.sin(a) * 0.16, w * 0.56); g.add(b);
      }
      cyl(g, r * 0.7, r * 0.7, 0.03, '#9a9aa2', 0, 0, -w * 0.6, 'z', 24, 0.4, 0.8);
      return g;
    };

    function car(opts = {}) {
      const omit = opts.omit || {};
      const g = new THREE.Group();
      // рама и днище
      box(g, 4.0, 0.1, 0.14, '#6b6b74', 0, 0.55, 0.5, 0.45, 0.6);
      box(g, 4.0, 0.1, 0.14, '#6b6b74', 0, 0.55, -0.5, 0.45, 0.6);
      for (const x of [-1.4, 0, 1.4]) box(g, 0.12, 0.09, 1.05, '#5b5b64', x, 0.55, 0, 0.45, 0.6);
      // оси и подвеска
      if (!omit.axle) {
        cyl(g, 0.065, 0.065, 1.9, '#7d7d86', 1.35, 0.42, 0, 'z', 16, 0.4, 0.7);
        cyl(g, 0.18, 0.18, 0.26, '#8a8a92', 1.35, 0.42, 0, 'z', 18, 0.35, 0.75);
      } else {
        box(g, 0.18, 0.18, 0.6, '#7d7d86', 1.35, 0.42, 0.5, 0.4, 0.7);
        box(g, 0.18, 0.18, 0.6, '#7d7d86', 1.35, 0.42, -0.5, 0.4, 0.7);
      }
      for (const x of [-1.35, 1.35]) {
        cyl(g, 0.06, 0.06, 1.85, '#7d7d86', x, 0.42, 0, 'z', 14, 0.4, 0.7);
        for (const z of [-0.62, 0.62]) {
          // пружины
          for (let i = 0; i < 4; i++) {
            const t = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.028, 8, 18), mat('#c9a227', 0.4, 0.7));
            t.rotation.x = Math.PI / 2; t.position.set(x, 0.52 + i * 0.075, z); g.add(t);
          }
          box(g, 0.55, 0.06, 0.08, '#6b6b74', x, 0.5, z, 0.45, 0.6);
          // тормозной диск и суппорт (только там, где нет колеса)
          cyl(g, 0.3, 0.3, 0.035, '#a9a9b1', x, 0.42, z * 1.06, 'z', 26, 0.35, 0.85);
          box(g, 0.12, 0.2, 0.08, '#9a3a1b', x, 0.42, z * 1.06 + 0.02, 0.5, 0.3);
        }
      }
      // колёса
      const corners = { fl: [-1.35, 0.85], fr: [-1.35, -0.85], rl: [1.35, 0.85], rr: [1.35, -0.85] };
      for (const [key, [x, z]] of Object.entries(corners)) {
        if (omit.wheel === key || (omit.rearWheels && x > 0)) continue;
        const w = wheel(); w.position.set(x, 0.42, z); g.add(w);
        if (!omit.caliper) { const c = box(g, 0.1, 0.18, 0.07, '#9a3a1b', x, 0.42, z * 1.13, 0.5, 0.3); }
      }
      // двигатель
      if (!omit.engine) {
        box(g, 0.72, 0.34, 0.56, '#5d5d66', 0.95, 0.74, 0, 0.4, 0.7);
        box(g, 0.62, 0.12, 0.46, '#8a8a92', 0.95, 0.96, 0, 0.35, 0.8);
        box(g, 0.5, 0.12, 0.3, '#3a3a42', 0.95, 1.08, 0, 0.5, 0.4);
        cyl(g, 0.055, 0.055, 0.9, '#9a9aa2', 0.95, 0.55, 0.42, 'x', 12, 0.4, 0.8);
        cyl(g, 0.09, 0.09, 0.08, '#c9a227', 0.6, 0.74, 0, 'x', 14, 0.4, 0.7);
      }
      // кузов
      if (!omit.body) {
        box(g, 1.25, 0.26, 1.34, '#9a3a1b', -1.05, 1.02, 0, 0.45, 0.25);
        box(g, 1.05, 0.52, 1.28, '#9a3a1b', 0.15, 1.14, 0, 0.45, 0.25);
        box(g, 0.85, 0.24, 1.34, '#9a3a1b', 1.3, 1.0, 0, 0.45, 0.25);
        const glass = new THREE.MeshStandardMaterial({ color: '#bfe0e8', roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.75 });
        const ws = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 1.15), glass); ws.position.set(-0.44, 1.2, 0); g.add(ws);
        const rs = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 1.15), glass); rs.position.set(0.72, 1.18, 0); g.add(rs);
        for (const z of [-0.67, 0.67]) box(g, 2.2, 0.16, 0.06, '#7a2c14', 0.15, 0.82, z, 0.5, 0.2);
        // бамперы, решётка, зеркала, выхлоп — машина читается как машина
        box(g, 0.16, 0.14, 1.3, '#8a8a92', -1.72, 0.72, 0, 0.35, 0.8);
        box(g, 0.16, 0.14, 1.3, '#8a8a92', 1.98, 0.72, 0, 0.35, 0.8);
        box(g, 0.06, 0.2, 0.55, '#3a3a42', -1.8, 0.92, 0, 0.5, 0.5);
        for (const z of [-0.78, 0.78]) {
          box(g, 0.06, 0.05, 0.16, '#e2cfa6', -0.32, 1.26, z, 0.4, 0.6);
          cyl(g, 0.05, 0.05, 0.12, '#8a8a92', 1.95, 0.55, z, 'x', 10, 0.4, 0.8);
        }
        for (const x of [-0.6, 0.15]) box(g, 0.02, 0.5, 0.02, '#6b2410', x, 1.05, 0.676, 0.6, 0.1);
        for (const x of [-1.85, 1.85]) for (const z of [-0.5, 0.5]) {
          const l = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 12), new THREE.MeshStandardMaterial({ color: '#ffe9a8', emissive: '#c9a227', emissiveIntensity: 0.6 }));
          l.position.set(x, 0.95, z); g.add(l);
        }
      }
      return g;
    }
    return { car, wheel, mat, box, cyl, partMesh };
  }

  async function open(opts) {
    const { kind, quality, mode, onDone, onCancel } = opts;
    style();
    let THREE;
    try { THREE = await import('three'); } catch (e) { return false; }
    const q = QUAL[quality] || QUAL[1];
    const make = mode === 'make';
    if (make) return openMake({ THREE, kind, quality, onDone, onCancel });
    const preview = make ? Math.min(4, quality || 1) : quality;
    const title = make ? `${NAME[kind] || 'Деталь'} · до ${stars(preview)}` : `${NAME[kind] || 'Деталь'} ${stars(quality)}`;
    let finished = false;
    const o = overlay(`<div class="p3d"><h3>${title}</h3>` +
      `<p class="p3d-sub">${make ? 'Собери деталь и поставь её на машину. Точность решает качество: идеальная ★5 — только почти без ошибок.' : 'Поставь деталь на машину: попади в паз, затяни и выставь зазор.'}</p>` +
      `<canvas id="p3c" width="560" height="330"></canvas>` +
      `<div class="p3d-hud"><b id="p3h">${STEP1[kind]}</b><span id="p3s">Точность: —</span></div>` +
      `<div class="p3d-live"><i id="p3bar"></i></div>` +
      `<div class="p3d-ctl" id="p3ctl"></div><div class="p3d-tip" id="p3tip"></div></div>`, () => { if (!finished && onCancel) onCancel(); });
    const boxEl = o.box, canvas = boxEl.querySelector('#p3c'), hud = boxEl.querySelector('#p3h'), sub = boxEl.querySelector('#p3s'), ctl = boxEl.querySelector('#p3ctl'), tipEl = boxEl.querySelector('#p3tip'), bar = boxEl.querySelector('#p3bar');
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch (e) { finished = true; o.close(); return false; }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(canvas.clientWidth || 560, canvas.clientHeight || 330, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#efe2c8');
    const cam = new THREE.PerspectiveCamera(34, (canvas.clientWidth || 560) / (canvas.clientHeight || 330), 0.1, 100);
    cam.position.set(4.4, 3.1, 5.6); cam.lookAt(0, 0.6, 0);
    scene.add(new THREE.HemisphereLight(0xfff8ea, 0x6b5436, 1.2));
    const d1 = new THREE.DirectionalLight(0xffffff, 1.7); d1.position.set(4, 7, 5); scene.add(d1);
    const d2 = new THREE.DirectionalLight(0xffe6c0, 0.7); d2.position.set(-5, 3, -4); scene.add(d2);
    scene.add(new THREE.AmbientLight(0xffffff, 0.25));
    studio(THREE, renderer, scene);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    d1.castShadow = true; d1.shadow.mapSize.set(1024, 1024);
    d1.shadow.camera.left = -5; d1.shadow.camera.right = 5; d1.shadow.camera.top = 5; d1.shadow.camera.bottom = -5;
    d1.shadow.camera.updateProjectionMatrix();
    const stage = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.7, 0.1, 48), new THREE.MeshStandardMaterial({ color: '#c9a877', roughness: 0.8, metalness: 0.1 }));
    stage.position.y = -0.06; stage.receiveShadow = true; scene.add(stage);
    // подъёмник и инструмент — видно, что это мастерская
    const steel = new THREE.MeshStandardMaterial({ color: '#8a8a92', roughness: 0.45, metalness: 0.7 });
    for (const x of [-2.5, 2.5]) for (const z of [-1.5, 1.5]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.7, 12), steel);
      post.position.set(x, 0.8, z); scene.add(post);
    }
    for (const x of [-2.5, 2.5]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 3.1), steel);
      beam.position.set(x, 1.65, 0); scene.add(beam);
    }
    const cart = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 0.5), new THREE.MeshStandardMaterial({ color: '#9a3a1b', roughness: 0.6, metalness: 0.3 }));
    cart.position.set(2.9, 0.35, 2.1); scene.add(cart);
    for (let i = 0; i < 3; i++) {
      const dr = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.06, 0.46), steel);
      dr.position.set(2.9, 0.2 + i * 0.16, 2.36); scene.add(dr);
    }
    const { car, wheel, box, cyl } = build(THREE);

    const omit = {};
    if (kind === 'wheels') omit.wheel = 'fl';
    if (kind === 'axle') { omit.axle = true; omit.rearWheels = true; omit.body = true; }
    if (kind === 'engine') { omit.engine = true; omit.body = true; }
    if (kind === 'body') omit.body = true;
    const carG = car({ omit });
    carG.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    scene.add(carG);

    const T = TARGETS[kind], S0 = STARTS[kind];
    let part;
    if (kind === 'wheels') { part = wheel(); }
    else if (kind === 'axle') {
      part = new THREE.Group();
      cyl(part, 0.07, 0.07, 1.9, '#7d7d86', 0, 0, 0, 'z', 16, 0.35, 0.8);
      cyl(part, 0.18, 0.18, 0.26, '#8a8a92', 0.7, 0, 0, 'z', 18, 0.35, 0.85);
      cyl(part, 0.18, 0.18, 0.26, '#8a8a92', -0.7, 0, 0, 'z', 18, 0.35, 0.85);
      part.position.set(S0.x, S0.y, S0.z);
    } else if (kind === 'engine') {
      part = new THREE.Group();
      box(part, 0.72, 0.34, 0.56, '#5d5d66', 0, 0, 0, 0.4, 0.7);
      box(part, 0.62, 0.12, 0.46, '#8a8a92', 0, 0.22, 0, 0.35, 0.8);
      box(part, 0.5, 0.12, 0.3, '#3a3a42', 0, 0.34, 0, 0.5, 0.4);
      cyl(part, 0.09, 0.09, 0.08, '#c9a227', -0.35, 0, 0.1, 'x', 14, 0.4, 0.7);
      part.position.set(S0.x, S0.y, S0.z);
    } else {
      part = new THREE.Group();
      box(part, 3.6, 0.08, 1.36, '#6b2410', 0.05, -0.12, 0, 0.6, 0.2);
      box(part, 1.25, 0.26, 1.34, '#9a3a1b', -1.05, 0, 0.47, 0.45, 0.25);
      box(part, 1.05, 0.52, 1.28, '#9a3a1b', 0.15, 0.12, 0, 0.45, 0.25);
      box(part, 0.85, 0.24, 1.34, '#9a3a1b', 1.3, 0, 0, 0.45, 0.25);
      part.position.set(S0.x, S0.y, S0.z);
    }
    scene.add(part);
    if (kind === 'wheels') part.position.set(S0.x, S0.y, S0.z);

    // призрак детали на месте и подставка под ней
    const ghost = part.clone(true);
    ghost.traverse((m) => { if (m.isMesh) m.material = new THREE.MeshStandardMaterial({ color: '#c9a227', transparent: true, opacity: 0.16, depthWrite: false }); });
    ghost.position.set(T.x, T.y, T.z);
    scene.add(ghost);
    if (kind === 'wheels') {
      const rack = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.42, 16), new THREE.MeshStandardMaterial({ color: '#6b6b74', roughness: 0.5, metalness: 0.6 }));
      rack.position.set(S0.x, 0.15, S0.z); scene.add(rack);
    }

    // метка-цель
    const ringMat = new THREE.MeshStandardMaterial({ color: '#c9a227', emissive: '#c9a227', emissiveIntensity: 0.8, roughness: 0.35 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.045, 10, 40), ringMat);
    ring.position.set(T.x, T.y, T.z);
    const axis = kind === 'wheels' ? 'z' : 'y';
    if (kind === 'wheels') ring.rotation.y = Math.PI / 2; else ring.rotation.x = Math.PI / 2;
    scene.add(ring);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 12), ringMat);
    arrow.position.set(T.x, T.y + (axis === 'y' ? 0.9 : 0), T.z + (axis === 'z' ? 0.9 : 0));
    if (axis === 'z') arrow.rotation.x = Math.PI / 2; else arrow.rotation.z = Math.PI;
    scene.add(arrow);

    const clock = new THREE.Clock();
    const camTo = new THREE.Vector3(4.4, 3.1, 5.6);
    let raf = 0, phase = 1, dragging = false, dragStart = null, startPos = null, snapped = false;
    let pos = 0, torquing = false, torque = 0, acc = [0, 0, 0], gapTarget = 55, gapVal = 0, wheelSpin = 0;
    const dist = () => Math.hypot(
      kind === 'wheels' ? part.position.z - T.z : part.position.y - T.y,
      0
    );
    const live = () => Math.max(0, Math.min(100, Math.round(100 - dist() * 130)));
    const setLive = (v, hint) => { sub.textContent = `Точность: ${v}%`; bar.style.width = v + '%'; tipEl.textContent = hint || (v >= 92 ? 'Идеально — отпускай' : v >= 65 ? 'Почти, ещё немного' : 'Двигай к метке'); };
    const loop = () => {
      if (!boxEl.isConnected) return;
      const t = clock.getElapsedTime();
      ring.scale.setScalar(1 + Math.sin(t * 3) * 0.07);
      ringMat.emissiveIntensity = 0.55 + 0.35 * (0.5 + 0.5 * Math.sin(t * 3));
      arrow.position.y = T.y + (axis === 'y' ? 0.9 + Math.sin(t * 2.5) * 0.08 : 0);
      arrow.position.z = T.z + (axis === 'z' ? 0.9 + Math.sin(t * 2.5) * 0.08 : 0);
      if (torquing) {
        torque = Math.min(100, torque + 1.3);
        const gEl = ctl.querySelector('#p3gfill'); if (gEl) gEl.style.width = torque + '%';
        const gTxt = ctl.querySelector('#p3gtxt'); if (gTxt) gTxt.textContent = `Затяжка: ${Math.round(torque)}%`;
      }
      if (kind === 'wheels' && phase >= 3) { wheelSpin += 0.08; part.rotation.z = wheelSpin; }
      if (phase === 4) { cam.position.x = 4.4 + Math.sin(t * 0.35) * 1.2; cam.position.z = 5.6 + Math.cos(t * 0.35) * 0.8; }
      else cam.position.lerp(camTo, 0.05);
      cam.lookAt(0, 0.55, 0);
      ghost.visible = phase === 1;
      renderer.render(scene, cam);
      raf = requestAnimationFrame(loop);
    };
    loop();

    const unit = () => 6 / (canvas.clientWidth || 560);
    canvas.addEventListener('pointerdown', (e) => {
      if (phase !== 1) return;
      dragging = true; dragStart = { x: e.clientX, y: e.clientY }; startPos = part.position.clone();
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging || phase !== 1) return;
      const dx = (e.clientX - dragStart.x) * unit(), dy = (e.clientY - dragStart.y) * unit();
      if (kind === 'wheels') part.position.z = Math.max(T.z, Math.min(2.4, startPos.z + dx));
      else part.position.y = Math.max(T.y, Math.min(startPos.y + 0.4, startPos.y - dy));
      setLive(live());
    });
    canvas.addEventListener('pointerup', () => {
      if (!dragging || phase !== 1) return;
      dragging = false;
      acc[0] = live();
      snapped = true;
      const snapTo = () => {
        if (!boxEl.isConnected) return;
        const d = dist();
        if (kind === 'wheels') part.position.z += (T.z - part.position.z) * 0.3;
        else part.position.y += (T.y - part.position.y) * 0.3;
        if (d > 0.01 && snapped) { requestAnimationFrame(snapTo); return; }
        snapped = false;
        part.position.set(T.x, T.y, T.z);
        startTorque();
      };
      snapTo();
    });

    function startTorque() {
      phase = 2; camTo.set(3.2, 2.3, 4.6); hud.textContent = '2. Затяни крепление — держи и отпусти в зелёной зоне';
      tipEl.textContent = 'Держи кнопку, пока стрелка не дойдёт до середины';
      torque = 0;
      ctl.innerHTML = `<div class="p3d-gauge"><i id="p3gfill"></i><span></span><b id="p3gtxt">Затяжка: 0%</b></div>` +
        `<button type="button" class="hero-b main" id="p3hold">Держи и затягивай</button>`;
      const btn = ctl.querySelector('#p3hold');
      btn.addEventListener('pointerdown', (e) => { e.preventDefault(); torquing = true; });
      const stop = () => {
        if (!torquing) return;
        torquing = false;
        acc[1] = Math.max(0, Math.min(100, Math.round(100 - Math.abs(torque - 72) * 2.2)));
        boltsSpin();
        setTimeout(startGap, 700);
      };
      btn.addEventListener('pointerup', stop);
      btn.addEventListener('pointerleave', stop);
      btn.addEventListener('pointercancel', stop);
    }
    function boltsSpin() {
      // болты/гайки доворачиваются — видно, что крепление затянуто
      const spin = (o) => { if (!o) return; let n = 0; const step = () => { if (!boxEl.isConnected || n++ > 20) return; o.rotation.z += 0.35; requestAnimationFrame(step); }; step(); };
      spin(part);
    }
    function startGap() {
      phase = 3; camTo.set(3.8, 2.6, 5.1); hud.textContent = kind === 'wheels' ? '3. Прокрути колесо — убери биение' : '3. Выставь зазор';
      gapTarget = 38 + Math.round(Math.random() * 26); gapVal = 0;
      ctl.innerHTML = `<div class="p3d-gap-scale"><span>меньше</span><span class="p3d-gap-zone" style="left:${gapTarget}%"></span><span>больше</span></div>` +
        `<input type="range" min="0" max="100" value="0" id="p3gap"><button type="button" class="hero-b main" id="p3done">Готово</button>`;
      const gap = ctl.querySelector('#p3gap');
      const val = () => Math.max(0, Math.min(100, Math.round(100 - Math.abs(+gap.value - gapTarget) * 3)));
      const upd = () => {
        const v = val(); sub.textContent = `${kind === 'wheels' ? 'Биение' : 'Зазор'}: ${v}%`; bar.style.width = v + '%';
        tipEl.textContent = v >= 90 ? 'Точно' : Math.abs(+gap.value - gapTarget) < 12 ? 'Почти' : 'Двигай ползунок';
        if (kind === 'wheels') part.rotation.x = ((+gap.value - 50) / 50) * 0.06;
        else part.position.y = T.y + ((+gap.value - 50) / 50) * 0.05;
        return v;
      };
      gap.oninput = upd; upd();
      ctl.querySelector('#p3done').onclick = () => {
        cancelAnimationFrame(raf);
        acc[2] = upd();
        const pPos = acc[0], pTiming = Math.round((acc[1] + acc[2]) / 2);
        const total = Math.round((pPos + pTiming) / 2);
        phase = 4; hud.textContent = 'Готово!';
        part.position.set(T.x, T.y, T.z);
        ctl.innerHTML = `<div class="p3d-result"><b>${make ? 'Деталь собрана и стоит на машине' : 'Деталь установлена'}</b>` +
          `<span>Точность сборки: ${total}%</span><div class="p3d-bar"><i style="width:${total}%"></i></div>` +
          `<button type="button" class="hero-b main" id="p3fin">${make ? 'Забрать деталь' : 'Готово'}</button></div>`;
        ctl.querySelector('#p3fin').onclick = () => { finished = true; o.close(); if (onDone) onDone({ pos: pPos, timing: pTiming }); };
      };
    }
    return true;
  }
  // ---------- создание детали: верстак, тиски, дрель, полировка ----------
  async function openMake({ THREE, kind, quality, onDone, onCancel }) {
    let finished = false;
    const CFG = MAKE[kind] || MAKE.body;
    const o = overlay(`<div class="p3d"><h3>${NAME[kind] || 'Деталь'} · сборка</h3>` +
      `<p class="p3d-sub">${CFG.sub}</p>` +
      `<canvas id="p3m" width="560" height="330"></canvas>` +
      `<div class="p3d-hud"><b id="p3mh">${CFG.step1}</b><span id="p3ms">Точность: —</span></div>` +
      `<div class="p3d-live"><i id="p3mb"></i></div>` +
      `<div class="p3d-ctl" id="p3mc"></div><div class="p3d-tip" id="p3mt"></div></div>`,
      () => { if (!finished && onCancel) onCancel(); });
    const boxEl = o.box, canvas = boxEl.querySelector('#p3m'), hud = boxEl.querySelector('#p3mh'), sub = boxEl.querySelector('#p3ms'),
      ctl = boxEl.querySelector('#p3mc'), tipEl = boxEl.querySelector('#p3mt'), bar = boxEl.querySelector('#p3mb');
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch (e) { finished = true; o.close(); return false; }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(canvas.clientWidth || 560, canvas.clientHeight || 330, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#efe2c8');
    const cam = new THREE.PerspectiveCamera(34, (canvas.clientWidth || 560) / (canvas.clientHeight || 330), 0.1, 100);
    cam.position.set(0, 2.5, 6.2); cam.lookAt(0, 0.75, 0);
    scene.add(new THREE.HemisphereLight(0xfff8ea, 0x6b5436, 1.2));
    const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(4, 7, 5); scene.add(dl);
    scene.add(new THREE.AmbientLight(0xffffff, 0.25));
    studio(THREE, renderer, scene);
    const { mat, box, cyl, partMesh } = build(THREE);
    // верстак
    const bench = box(scene, 6, 0.2, 3, '#b98c5a', 0, -0.25, 0, 0.8, 0.1);
    bench.receiveShadow = true;
    // у каждой детали — свой станок и инструмент
    let tool;
    if (kind === 'wheels') {
      cyl(scene, 1.1, 1.2, 0.3, '#5d5d66', 0, -0.02, 0, 'y', 24, 0.5, 0.5);
      for (const [x, z] of [[-0.7, -0.5], [0.7, -0.5], [-0.7, 0.5], [0.7, 0.5]]) box(scene, 0.12, 0.5, 0.12, '#8a8a92', x, 0.25, z, 0.4, 0.7);
      cyl(scene, 0.08, 0.08, 0.9, '#b9b9c2', 0.8, 0.5, 0.1, 'x', 12, 0.35, 0.8);
      tool = new THREE.Group();
      cyl(tool, 0.05, 0.05, 0.5, '#3a3a42', 0, 0, 0, 'x', 10, 0.5, 0.4);
      cyl(tool, 0.1, 0.12, 0.12, '#9a3a1b', 0.3, 0, 0, 'x', 12, 0.5, 0.3);
      tool.position.set(0.9, 1.0, 0.35); scene.add(tool);
    } else if (kind === 'axle') {
      box(scene, 0.9, 0.5, 0.6, '#4a4a52', 0, 0.0, 0, 0.5, 0.7);
      cyl(scene, 0.18, 0.05, 0.7, '#4a4a52', 0.7, 0.2, 0, 'x', 12, 0.5, 0.7);
      box(scene, 0.8, 0.5, 0.7, '#6b3a1e', -1.7, 0.0, 0.2, 0.6, 0.2);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.4), new THREE.MeshStandardMaterial({ color: '#ff9a3a', emissive: '#ff6a1a', emissiveIntensity: 1.2 }));
      glow.position.set(-1.7, 0.28, 0.2); scene.add(glow);
      tool = new THREE.Group();
      box(tool, 0.55, 0.07, 0.09, '#6b4a2a', 0, 0, 0, 0.7, 0.1);
      box(tool, 0.2, 0.16, 0.16, '#8a8a92', 0.32, 0, 0, 0.4, 0.8);
      tool.position.set(1.0, 1.2, 0.2); scene.add(tool);
    } else if (kind === 'engine') {
      for (const x of [-0.8, 0.8]) box(scene, 0.14, 1.1, 0.14, '#5d5d66', x, 0.4, 0, 0.45, 0.7);
      box(scene, 1.8, 0.12, 0.16, '#5d5d66', 0, 0.95, 0, 0.45, 0.7);
      box(scene, 1.3, 0.12, 0.7, '#7a4f2a', 0, 0.85, 0, 0.5, 0.5);
      tool = new THREE.Group();
      box(tool, 0.7, 0.08, 0.1, '#b9b9c2', 0, 0, 0, 0.35, 0.85);
      box(tool, 0.18, 0.18, 0.12, '#8a8a92', 0.35, 0, 0, 0.4, 0.8);
      tool.position.set(0.9, 1.15, 0.25); scene.add(tool);
    } else {
      for (const [x, z] of [[-1.1, -0.6], [1.1, -0.6], [-1.1, 0.6], [1.1, 0.6]]) box(scene, 0.12, 1.0, 0.12, '#5d5d66', x, 0.35, z, 0.45, 0.7);
      box(scene, 2.5, 0.12, 0.12, '#5d5d66', 0, 0.85, -0.6, 0.45, 0.7);
      box(scene, 2.5, 0.12, 0.12, '#5d5d66', 0, 0.85, 0.6, 0.45, 0.7);
      tool = new THREE.Group();
      box(tool, 0.55, 0.07, 0.09, '#6b4a2a', 0, 0, 0, 0.7, 0.1);
      box(tool, 0.2, 0.14, 0.14, '#8a8a92', 0.32, 0, 0, 0.4, 0.8);
      tool.position.set(1.0, 1.2, 0.2); scene.add(tool);
    }
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    dl.castShadow = true; dl.shadow.mapSize.set(1024, 1024);
    dl.shadow.camera.left = -5; dl.shadow.camera.right = 5; dl.shadow.camera.top = 5; dl.shadow.camera.bottom = -5;
    dl.shadow.camera.updateProjectionMatrix();
    // деталь на верстаке
    const part = partMesh(THREE, kind);
    part.position.set(0, 1.55, 0);
    scene.add(part);
    const ringMat = new THREE.MeshStandardMaterial({ color: '#c9a227', emissive: '#c9a227', emissiveIntensity: 0.8, roughness: 0.35 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.04, 10, 36), ringMat);
    ring.rotation.x = Math.PI / 2; ring.position.set(0, 0.6, 0); scene.add(ring);
    // искры/стружка при работе
    const sparks = [];
    for (let i = 0; i < 14; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), new THREE.MeshBasicMaterial({ color: kind === 'wheels' ? '#cfe8ef' : kind === 'axle' ? '#ffb347' : '#ffd27a' }));
      s.visible = false; scene.add(s); sparks.push({ m: s, v: new THREE.Vector3((Math.random() - 0.5) * 1.4, Math.random() * 1.2, (Math.random() - 0.5) * 1.4), life: 0 });
    }
    const clock = new THREE.Clock();
    let raf = 0, phase = 1, dragging = false, startClient = 0, startY = 0, pos = 0, torquing = false, torque = 0, pol = 0, polTarget = 55;
    const acc = [0, 0, 0], meshes = [];
    part.traverse((m) => { if (m.isMesh) { meshes.push(m); m.castShadow = true; } });
    const dist = () => Math.abs(part.position.y - 0.62);
    const live = () => Math.max(0, Math.min(100, Math.round(100 - dist() * 130)));
    const setLive = (v, hint) => { sub.textContent = `Точность: ${v}%`; bar.style.width = v + '%'; tipEl.textContent = hint || (v >= 92 ? 'Отлично — фиксируй' : v >= 65 ? 'Почти' : 'Опускай к тискам'); };
    const pair = (arr, t) => { arr.life = t; arr.m.visible = true; arr.m.position.set(0, 0.7, 0); };
    const loop = () => {
      if (!boxEl.isConnected) return;
      const t = clock.getElapsedTime();
      ring.scale.setScalar(1 + Math.sin(t * 3) * 0.06);
      ringMat.emissiveIntensity = 0.55 + 0.3 * (0.5 + 0.5 * Math.sin(t * 3));
      if (phase === 2) part.rotation.y += 0.03;
      if (torquing) {
        torque = Math.min(100, torque + 1.2);
        if (CFG.tool === 'hammer') tool.rotation.z = -0.7 + Math.sin(t * 26) * 0.7;
        else if (CFG.tool === 'wrench') tool.rotation.y += 0.14;
        else if (CFG.tool === 'hose') tool.position.y = 1.0 + Math.sin(t * 18) * 0.05;
        const g = ctl.querySelector('#p3mgfill'); if (g) g.style.width = torque + '%';
        const gx = ctl.querySelector('#p3mgtxt'); if (gx) gx.textContent = `${CFG.gauge}: ${Math.round(torque)}%`;
        sparks.forEach((s) => {
          if (!s.m.visible && Math.random() < (kind === 'wheels' ? 0.12 : 0.3)) { s.m.visible = true; s.m.position.set(0, 0.7, 0); s.v.set((Math.random() - 0.5) * 1.6, Math.random() * 1.4, (Math.random() - 0.5) * 1.6); }
          if (s.m.visible) { s.m.position.addScaledVector(s.v, 0.03); s.v.y -= 0.02; s.life += 1; if (s.life > 40) s.m.visible = false; }
        });
      }
      if (phase === 3) {
        if (kind === 'wheels') part.rotation.z += 0.12;
        if (kind === 'engine') part.position.x = Math.sin(t * 45) * 0.006;
      }
      renderer.render(scene, cam);
      raf = requestAnimationFrame(loop);
    };
    loop();
    const unit = () => 6 / (canvas.clientWidth || 560);
    canvas.addEventListener('pointerdown', (e) => { if (phase !== 1) return; dragging = true; startClient = e.clientY; startY = part.position.y; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging || phase !== 1) return;
      part.position.y = Math.max(0.62, Math.min(2.1, startY - (e.clientY - startClient) * unit()));
      setLive(live());
    });
    canvas.addEventListener('pointerup', () => {
      if (!dragging || phase !== 1) return;
      dragging = false; acc[0] = live();
      const snap = () => {
        if (!boxEl.isConnected) return;
        part.position.y += (0.62 - part.position.y) * 0.3;
        if (Math.abs(part.position.y - 0.62) > 0.01) requestAnimationFrame(snap);
        else { part.position.y = 0.62; startPolish(); }
      };
      snap();
    });
    function startPolish() {
      phase = 2; hud.textContent = CFG.step2;
      tipEl.textContent = CFG.tool === 'hammer' ? 'Бей в такт — останови в зелёной зоне' : CFG.tool === 'wrench' ? 'Держи, пока момент не дойдёт до середины' : 'Держи пистолет, пока давление не дойдёт до середины'; torque = 0;
      const holdLabel = CFG.tool === 'hammer' ? 'Бей молотом' : CFG.tool === 'wrench' ? 'Затягивай' : CFG.tool === 'hose' ? 'Держи пистолет' : 'Работай';
      ctl.innerHTML = `<div class="p3d-gauge"><i id="p3mgfill"></i><span></span><b id="p3mgtxt">${CFG.gauge}: 0%</b></div>` +
        `<button type="button" class="hero-b main" id="p3mhold">${holdLabel}</button>`;
      const btn = ctl.querySelector('#p3mhold');
      btn.addEventListener('pointerdown', (e) => { e.preventDefault(); torquing = true; });
      const stop = () => {
        if (!torquing) return;
        torquing = false;
        sparks.forEach((s) => { s.m.visible = false; });
        acc[1] = Math.max(0, Math.min(100, Math.round(100 - Math.abs(torque - 72) * 2.2)));
        setTimeout(startGap, 500);
      };
      btn.addEventListener('pointerup', stop); btn.addEventListener('pointerleave', stop); btn.addEventListener('pointercancel', stop);
    }
    function startGap() {
      phase = 3; hud.textContent = CFG.step3;
      polTarget = 38 + Math.round(Math.random() * 26); pol = 0;
      const low = kind === 'wheels' ? 'лёгкий грузик' : kind === 'engine' ? 'холостые' : CFG.low;
      const high = kind === 'wheels' ? 'тяжёлый грузик' : kind === 'engine' ? 'перекрут' : CFG.high;
      ctl.innerHTML = `<div class="p3d-gap-scale"><span>${low}</span><span class="p3d-gap-zone" style="left:${polTarget}%"></span><span>${high}</span></div>` +
        `<input type="range" min="0" max="100" value="0" id="p3mpol"><button type="button" class="hero-b main" id="p3mfin">Готово</button>`;
      const rg = ctl.querySelector('#p3mpol');
      const upd = () => {
        const v = Math.max(0, Math.min(100, Math.round(100 - Math.abs(+rg.value - polTarget) * 3)));
        sub.textContent = `${kind === 'wheels' ? 'Баланс' : kind === 'engine' ? 'Обороты' : kind === 'axle' ? 'Закалка' : 'Блеск'}: ${v}%`;
        bar.style.width = v + '%';
        tipEl.textContent = v >= 90 ? 'Точно' : 'Двигай ползунок';
        if (kind === 'wheels') part.position.z = ((+rg.value - 50) / 50) * 0.04;
        if (kind === 'axle') meshes.forEach((m) => { if (m.material) { m.material.metalness = 0.15 + (+rg.value / 100) * 0.7; m.material.roughness = 0.7 - (+rg.value / 100) * 0.35; } });
        if (kind === 'body') meshes.forEach((m) => { if (m.material) { m.material.roughness = 0.85 - (+rg.value / 100) * 0.6; m.material.metalness = 0.15 + (+rg.value / 100) * 0.5; } });
        if (kind === 'engine') tool.rotation.y = (+rg.value / 100) * 2;
        return v;
      };
      rg.oninput = upd; upd();
      ctl.querySelector('#p3mfin').onclick = () => {
        cancelAnimationFrame(raf); acc[2] = upd();
        const pPos = acc[0], pTiming = Math.round((acc[1] + acc[2]) / 2); const total = Math.round((pPos + pTiming) / 2);
        phase = 4; hud.textContent = 'Готово!';
        part.position.set(0, 0.62, 0);
        ctl.innerHTML = `<div class="p3d-result"><b>Деталь готова</b><span>Точность сборки: ${total}%</span><div class="p3d-bar"><i style="width:${total}%"></i></div><button type="button" class="hero-b main" id="p3mdone">Забрать деталь</button></div>`;
        ctl.querySelector('#p3mdone').onclick = () => { finished = true; o.close(); if (onDone) onDone({ pos: pPos, timing: pTiming }); };
      };
    }
    return true;
  }
  window.Parts3D = { open, stars, NAME, QUAL };
})();
