// Лаборатория «Летательные аппараты» — 3D-опыты по 8 исследованиям курса.
// three.js из /vendor/ через import map. start(root) рисует сцену; при уходе со страницы цикл останавливается.
import * as THREE from 'three';
import { OrbitControls } from '/vendor/OrbitControls.js';

const C = {
  bg: 0xf7ead2, ground: 0xe6cfa6, line: 0xb99d72, ink: 0x4d2f1b,
  paper: 0xe8d1a7, paper2: 0xf3e2bf, wood: 0x9a6a3f, red: 0x9a3a1b,
  green: 0x3f6a32, steel: 0xc9d3da, gold: 0xb8862b, white: 0xfff8e8,
};
const MAT = {
  paper: new THREE.MeshStandardMaterial({ color: C.paper, roughness: .82, metalness: 0 }),
  paper2: new THREE.MeshStandardMaterial({ color: C.paper2, roughness: .8 }),
  wood: new THREE.MeshStandardMaterial({ color: C.wood, roughness: .7 }),
  red: new THREE.MeshStandardMaterial({ color: C.red, roughness: .55 }),
  green: new THREE.MeshStandardMaterial({ color: C.green, roughness: .6 }),
  steel: new THREE.MeshStandardMaterial({ color: C.steel, roughness: .35, metalness: .45 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xbfd8de, roughness: .2, metalness: .1, transparent: true, opacity: .55 }),
  flame: new THREE.MeshStandardMaterial({ color: 0xf3a23a, emissive: 0xd96a1a, emissiveIntensity: .9, roughness: .4 }),
  water: new THREE.MeshStandardMaterial({ color: 0x7fb6c9, roughness: .25, transparent: true, opacity: .7 }),
};
const edgeMat = new THREE.LineBasicMaterial({ color: C.ink, transparent: true, opacity: .28 });

function solid(geo, mat, edge = true) {
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true;
  if (edge) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 24), edgeMat));
  return m;
}
function group(...items) { const g = new THREE.Group(); items.forEach((x) => x && g.add(x)); return g; }
function arrow(color, len = 1.4) {
  return new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 0), len, color, .22, .14);
}
function labelSprite(text) {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
  const c = cv.getContext('2d'); c.font = '700 24px Georgia'; c.textAlign = 'center'; c.fillStyle = '#4d2f1b'; c.fillText(text, 128, 34);
  const t = new THREE.CanvasTexture(cv); t.minFilter = THREE.LinearFilter;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  s.scale.set(2.4, .6, 1); return s;
}
function airfoilShape(chord = 3, thick = .38, camber = .11) {
  const s = new THREE.Shape();
  s.moveTo(-chord / 2, 0);
  s.bezierCurveTo(-chord / 3, thick, chord / 3, thick, chord / 2, 0);
  s.bezierCurveTo(chord / 3, -thick * camber * 4, -chord / 3, -thick * camber * 4, -chord / 2, 0);
  return s;
}
function makeAirfoil(chord = 3, thick = .38, camber = .11) {
  const geo = new THREE.ExtrudeGeometry(airfoilShape(chord, thick, camber), { depth: .7, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 3 });
  geo.translate(0, 0, -.35); geo.rotateX(-Math.PI / 2);
  return solid(geo, MAT.paper);
}

export function start(root, opts = {}) {
  if (!root) return;
  root.innerHTML = `<div class="la">
    <div class="la-top"><div><div class="la-kicker">3D-лаборатория · Летательные аппараты</div><h2>Опыты и исследования</h2><p>Вращай сцену мышью или пальцем. Выбери опыт и нажми «Запустить».</p></div><div class="la-hint">3D · можно вращать</div></div>
    <div class="la-chips">${['Шар','Крылья','Профиль','Центровка','Балка','Тяга','Ракета','Метла'].map((n,i)=>`<button type="button" class="la-chip${i===0?' on':''}" data-ch="${i}"><b>${i+1}</b><span>${n}</span></button>`).join('')}</div>
    <div class="la-body"><div class="la-stage"><canvas></canvas><div class="la-badge">опыт 1 / 8</div></div>
      <aside class="la-panel"><div class="la-pt" id="laTitle"></div><p class="la-ps" id="laSub"></p>
        <label class="la-slider" id="laSliderWrap"><span id="laSliderLabel"></span><input type="range" id="laSlider" min="0" max="100" value="50"><output id="laSliderOut"></output></label>
        <div class="la-metric"><span id="laMetricLabel">Высота</span><b id="laMetric">—</b></div>
        <div class="la-btns"><button type="button" class="btn primary" id="laPlay">Запустить</button><button type="button" class="btn" id="laReset">Сбросить</button></div>
        <p class="la-note" id="laNote"></p><div class="la-legend"><i class="lg-green"></i> силы <i class="lg-red"></i> вес / тяга <i class="lg-ink"></i> части аппарата</div>
      </aside></div></div>
  <style>
    .la{width:100%;overflow:hidden;--cream:#fbf1dc;--ink:#4d2f1b;--red:#9a3a1b;--gold:#b8862b;--green:#3f6a32;font-family:"PT Serif",Georgia,serif;color:var(--ink);background:#f7ead2;border:1px solid #d8bf96;border-radius:8px;padding:16px;max-width:1280px;margin:0 auto}
    .la *{box-sizing:border-box}.la-top{display:flex;flex-wrap:wrap;justify-content:space-between;gap:14px;align-items:flex-start;margin-bottom:12px}.la-kicker{font:700 10px Arial,sans-serif;letter-spacing:.12em;color:var(--red);text-transform:uppercase}.la h2{font:700 30px/1.05 "Cormorant Garamond",Georgia,serif;margin:2px 0 4px}.la-top p{margin:0;font-size:13px;color:#6d4a2c;max-width:650px}.la-hint{font:700 9px Arial,sans-serif;letter-spacing:.08em;color:#8a6d1f;border:1px solid #d8bf96;border-radius:999px;padding:7px 10px;white-space:nowrap}
    .la-chips{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:6px;margin:0 0 12px}.la-chip{min-width:0;overflow:hidden;display:flex;align-items:center;gap:7px;border:1px solid #d8bf96;background:#fffaf0;color:var(--ink);border-radius:6px;padding:8px;cursor:pointer;text-align:left;font:400 12px "PT Serif",serif}.la-chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.la-chip b{display:grid;place-items:center;width:24px;height:24px;border-radius:50%;border:1px solid var(--red);color:var(--red);font:700 11px Arial;flex:none}.la-chip.on{background:var(--red);color:#fff7e8;border-color:var(--red)}.la-chip.on b{border-color:#fff7e8;color:#fff7e8}
    .la-body{display:grid;grid-template-columns:minmax(0,1fr) 310px;gap:14px}.la-stage{position:relative;min-height:520px;background:radial-gradient(circle at 50% 40%,#fff8e8,#efd9b2);border:1px solid #d8bf96;border-radius:8px;overflow:hidden}.la-stage canvas{display:block;width:100%;height:100%}.la-badge{position:absolute;left:12px;top:12px;background:#fff8e8cc;border:1px solid #d8bf96;border-radius:999px;padding:5px 9px;font:700 9px Arial;letter-spacing:.08em;color:var(--red)}
    .la-panel{background:var(--cream);border:1px solid #d8bf96;border-radius:8px;padding:15px;display:flex;flex-direction:column;gap:10px}.la-pt{font:700 22px/1.15 "Cormorant Garamond",Georgia,serif;color:var(--red)}.la-ps{margin:0;font-size:13px;line-height:1.5;color:#5b3d24}.la-slider{display:grid;grid-template-columns:1fr auto;gap:4px 8px;font-size:11px;font-weight:700;color:#6d4a2c}.la-slider input{grid-column:1/-1;width:100%;accent-color:var(--red)}.la-slider output{font-weight:400;color:var(--ink)}
    .la-metric{display:flex;justify-content:space-between;align-items:baseline;background:#fffaf0;border:1px solid #e0c9a4;border-radius:6px;padding:9px 10px;font-size:11px;color:#6d4a2c}.la-metric b{font:700 20px "Cormorant Garamond",serif;color:var(--red)}.la-btns{display:flex;gap:7px}.la-btns .btn{flex:1;padding:9px 10px;font-size:12px}.la-note{margin:auto 0 0;font-size:12px;line-height:1.45;color:#6d4a2c;border-top:1px dashed #d8bf96;padding-top:9px}.la-legend{display:flex;gap:12px;font-size:10px;color:#7a5a3a}.la-legend i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:4px}.lg-green{background:var(--green)}.lg-red{background:var(--red)}.lg-ink{background:var(--ink)}
    @media(max-width:800px){.la{padding:11px}.la-top p{font-size:12px}.la-hint{display:none}.la-chips{grid-template-columns:repeat(4,1fr)}.la-body{grid-template-columns:1fr}.la-stage{min-height:44vh;height:44vh}.la-panel{padding:12px}.la-pt{font-size:20px}.la-note{margin-top:2px}}
    @media(max-width:430px){.la h2{font-size:24px}.la-chip{padding:7px 6px;font-size:11px}.la-chip b{width:20px;height:20px}.la-stage{height:40vh;min-height:300px}}
.la.embed{padding:0;border:0;background:transparent;border-radius:0}.la.embed .la-top,.la.embed .la-panel{display:none}.la.embed .la-chips{display:none}.la.embed .la-chip{padding:6px 5px;font-size:11px;background:rgba(255,252,242,.7)}.la.embed .la-chip.on{background:var(--red);color:#fff7e8}.la.embed .la-chip b{width:20px;height:20px;font-size:9px}.la.embed .la-body{grid-template-columns:1fr;gap:0}.la.embed .la-stage{height:340px;min-height:340px;border-radius:10px}.la.embed .la-badge{display:none}@media(max-width:640px){.la.embed .la-stage{height:240px;min-height:240px}.la.embed .la-chips{grid-template-columns:repeat(4,1fr)}.la.embed .la-chip span{font-size:10px}}
  </style>`;

  if (opts.embed || new URLSearchParams(location.search).has('embed')) root.querySelector('.la').classList.add('embed');
  const canvas = root.querySelector('canvas');
  const stage = root.querySelector('.la-stage');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(C.bg);
  const camera = new THREE.PerspectiveCamera(42, 1, .1, 120);
  camera.position.set(7, 5, 9);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = .075; controls.target.set(0, 2.6, 0);
  controls.minDistance = 4; controls.maxDistance = 18; controls.maxPolarAngle = Math.PI * .49;
  scene.add(new THREE.HemisphereLight(0xfff4dd, 0x6d4a2c, 1.25));
  const sun = new THREE.DirectionalLight(0xffe3b5, 2.3); sun.position.set(5, 9, 6); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.camera.left = -8; sun.shadow.camera.right = 8; sun.shadow.camera.top = 8; sun.shadow.camera.bottom = -8;
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x9fc7c9, .6); rim.position.set(-6, 4, -5); scene.add(rim);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(8, 64), new THREE.MeshStandardMaterial({ color: C.ground, roughness: .9 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const grid = new THREE.GridHelper(16, 16, 0xb99d72, 0xd8c5a0); grid.position.y = .005; grid.material.transparent = true; grid.material.opacity = .32; scene.add(grid);
  const world = new THREE.Group(); scene.add(world);

  const state = { ch: 0, t: 0, playing: false, val: .5, metric: '—' };
  const defs = [
    { title: 'Шар: подъёмная сила и груз', sub: 'Меняй груз и смотри, на какой высоте шар держится.', slider: 'Груз, г', min: 0, max: 30, metric: 'Высота', note: 'Горячий воздух легче холодного. Чем больше груз, тем ниже поднимается шар.' },
    { title: 'Три крыла: форма и дальность', sub: 'Плоское крыло, дуга и профиль стартуют одинаково. Сравни, кто улетит дальше.', slider: 'Сила броска, %', min: 0, max: 100, metric: 'Дальность', note: 'Профиль направляет поток плавнее, поэтому дольше держится в воздухе.' },
    { title: 'Профиль: угол атаки', sub: 'Меняй угол атаки и следи за подъёмной силой.', slider: 'Угол атаки, °', min: -4, max: 22, metric: 'Подъёмная сила', note: 'После 15–16° поток срывается: подъёмная сила падает, появляется тряска.' },
    { title: 'Центровка: нос и хвост', sub: 'Двигай груз вдоль планера и смотри, как меняется наклон.', slider: 'Положение груза', min: -100, max: 100, metric: 'Наклон', note: 'Груз впереди — нос вниз. Груз сзади — хвост вниз и срыв.' },
    { title: 'Балка: стержень и труба', sub: 'Одинаковая масса, разное сечение. Сравни прогиб под нагрузкой.', slider: 'Нагрузка, %', min: 0, max: 100, metric: 'Прогиб', note: 'Труба распределяет материал дальше от центра — жёстче при той же массе.' },
    { title: 'Тяга: винт и ветер', sub: 'Раскрути винт и поменяй ветер. От чего зависит дальность?', slider: 'Обороты, %', min: 0, max: 100, metric: 'Тяга', note: 'Винт отбрасывает воздух назад. Ветер меняет и подъёмную силу, и сопротивление.' },
    { title: 'Ракета: вода и высота', sub: 'Выбери долю воды и запусти водяную ракету.', slider: 'Доля воды, %', min: 0, max: 100, metric: 'Высота', note: 'Слишком мало воды — мало тяги. Слишком много — тяжёлая ракета. Ищи оптимум.' },
    { title: 'Метла: центр тяжести', sub: 'Двигай груз по метле и смотри, когда она переворачивается.', slider: 'Положение груза', min: -100, max: 100, metric: 'Устойчивость', note: 'У метлы нет крыла и тяги. Даже с грузом она не создаёт подъёмную силу.' },
  ];
  let build;

  const slider = root.querySelector('#laSlider'), sliderOut = root.querySelector('#laSliderOut'), sliderLabel = root.querySelector('#laSliderLabel');
  const titleEl = root.querySelector('#laTitle'), subEl = root.querySelector('#laSub'), noteEl = root.querySelector('#laNote');
  const metricEl = root.querySelector('#laMetric'), metricLabel = root.querySelector('#laMetricLabel');
  const playBtn = root.querySelector('#laPlay'), resetBtn = root.querySelector('#laReset');

  function clear() {
    while (world.children.length) {
      const o = world.children.pop();
      o.traverse?.((x) => { if (x.geometry) x.geometry.dispose?.(); });
    }
    build = null;
  }
  function reset() { state.t = 0; state.playing = false; playBtn.textContent = 'Запустить'; if (build) build.reset?.(); }
  function select(n) {
    state.ch = n; state.t = 0; state.playing = true; state.val = .5; playBtn.textContent = 'Пауза';
    root.querySelectorAll('.la-chip').forEach((b, i) => b.classList.toggle('on', i === n));
    root.querySelector('.la-badge').textContent = `опыт ${n + 1} / 8`;
    const d = defs[n]; titleEl.textContent = d.title; subEl.textContent = d.sub; noteEl.textContent = d.note;
    sliderLabel.textContent = d.slider; slider.min = d.min; slider.max = d.max; slider.value = (d.min + d.max) / 2; state.val = .5;
    sliderOut.textContent = d.slider.includes('°') ? Math.round((d.min + d.max) / 2) + '°' : (slider.value + (d.slider.includes('%') ? '%' : ''));
    metricLabel.textContent = d.metric; metricEl.textContent = '—';
    clear(); build = builders[n](); build.build?.();
    controls.target.set(...build.target); camera.position.set(...build.cam); if (root.querySelector('.la.embed')) camera.position.multiplyScalar(1.22); controls.update();
  }
  function setVal() {
    const d = defs[state.ch]; const v = +slider.value;
    state.val = (v - d.min) / (d.max - d.min);
    sliderOut.textContent = d.slider.includes('°') ? v + '°' : v + (d.slider.includes('%') ? '%' : '');
    build?.onValue?.(state.val);
  }
  playBtn.onclick = () => { if (state.t >= .999) { state.t = 0; build?.reset?.(); } state.playing = !state.playing; playBtn.textContent = state.playing ? 'Пауза' : 'Запустить'; };
  resetBtn.onclick = () => { reset(); state.val = .5; slider.value = (defs[state.ch].min + defs[state.ch].max) / 2; setVal(); };
  slider.oninput = setVal;
  root.querySelectorAll('.la-chip').forEach((b) => b.onclick = () => select(+b.dataset.ch));

  /* ---------- 1. Шар ---------- */
  const builders = [
    () => {
      const g = new THREE.Group();
      const env = solid(new THREE.SphereGeometry(1.35, 32, 24), MAT.paper); env.scale.y = 1.22; env.position.y = 3.2;
      const stripes = new THREE.Group();
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * Math.PI * 2;
        const pts = [];
        for (let k = 0; k <= 24; k++) { const th = -Math.PI / 2 + k / 24 * Math.PI; pts.push(new THREE.Vector3(Math.cos(th) * 1.355 * Math.cos(a), 3.2 + Math.sin(th) * 1.62, Math.cos(th) * 1.355 * Math.sin(a))); }
        stripes.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x8f6b42, transparent: true, opacity: .35 })));
      }
      const basket = solid(new THREE.BoxGeometry(.72, .52, .72), MAT.wood); basket.position.y = 1.2;
      const burner = solid(new THREE.CylinderGeometry(.16, .22, .3, 16), MAT.steel); burner.position.y = 1.55;
      const flame = solid(new THREE.ConeGeometry(.12, .38, 12), MAT.flame, false); flame.position.y = 1.82;
      for (const s of [-1, 1]) { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(.35 * s, 1.46, .2), new THREE.Vector3(.8 * s, 2.25, .45)]), new THREE.LineBasicMaterial({ color: 0x6d4a2c })); g.add(l); }
      const lift = arrow(C.green, 1.5); lift.position.y = 2.5; const weight = arrow(C.red, 1.1); weight.rotation.z = Math.PI; weight.position.y = 1.15;
      g.add(env, stripes, basket, burner, flame, lift, weight);
      g.position.x = 0; world.add(g);
      let startY = 0;
      return { target: [0, 2.8, 0], cam: [6, 4.5, 8.5], build: () => { }, reset: () => { state.t = 0; }, onValue: () => { }, update: (dt) => {
        state.t += dt * .25 * (state.playing ? 1 : 0);
        const load = defs[0].min + state.val * (defs[0].max - defs[0].min);
        const target = 1.4 + (1 - load / 30) * 2.4;
        if (!startY) startY = g.position.y = target;
        g.position.y += (target - g.position.y) * Math.min(1, dt * 2.2);
        g.position.y += Math.sin(performance.now() / 900) * .015;
        flame.scale.y = 1 + Math.sin(performance.now() / 90) * .18;
        metricEl.textContent = (g.position.y + 1.2).toFixed(1).replace('.', ',') + ' м';
      } };
    },
    /* ---------- 2. Три крыла ---------- */
    () => {
      const g = new THREE.Group();
      const shapes = [-2.7, 0, 2.7];
      const planes = shapes.map((x, i) => {
        const p = new THREE.Group();
        const wing = solid(i === 0 ? new THREE.BoxGeometry(1.6, .05, .55) : i === 1 ? new THREE.TorusGeometry(.9, .035, 8, 24, Math.PI) : new THREE.ExtrudeGeometry(airfoilShape(1.7, .26, .13), { depth: .45, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2 }), MAT.paper2);
        if (i === 1) wing.rotation.x = Math.PI / 2;
        if (i === 2) { wing.geometry.translate(0, 0, -.22); wing.geometry.rotateX(-Math.PI / 2); }
        const body = solid(new THREE.BoxGeometry(.16, .12, .95), MAT.wood); body.position.z = .1;
        p.add(wing, body); p.position.set(x, 3.1, 2.5); g.add(p); return p;
      });
      const streakMat = new THREE.LineBasicMaterial({ color: 0x8aa26a, transparent: true, opacity: .35 });
      const streaks = new THREE.Group();
      for (let i = 0; i < 8; i++) { const y = 2.2 + i * .22; streaks.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-4, y, 4), new THREE.Vector3(4, y, 4)]), streakMat)); }
      g.add(streaks); world.add(g);
      return { target: [0, 2.2, 1], cam: [5.2, 3.4, 7], build: () => { }, reset: () => { state.t = 0; planes.forEach((p, i) => { p.position.set(shapes[i], 3.1, 2.5); p.rotation.set(0, 0, 0); }); }, onValue: () => { }, update: (dt) => {
        if (state.playing) state.t += dt * .32;
        planes.forEach((p, i) => {
          const t = Math.min(1, state.t * (1 + i * .1));
          const fall = i === 0 ? 2.4 : i === 1 ? 1.2 : .45;
          p.position.z = 2.5 - t * (5 + state.val * 4);
          p.position.y = 3.1 - t * fall;
          p.rotation.z = i === 0 ? t * .5 : Math.sin(t * 5) * .05;
          p.visible = p.position.y > .2;
        });
        metricEl.textContent = planes[2].position.z < -5 ? 'профиль дальше' : 'летят';
      } };
    },
    /* ---------- 3. Профиль ---------- */
    () => {
      const g = new THREE.Group();
      const foil = makeAirfoil(3, .42, .12); foil.position.y = 1.7; g.add(foil);
      const pivot = new THREE.Group(); pivot.position.set(0, 0, 0);
      const flows = [];
      for (let i = 0; i < 9; i++) {
        const pts = [];
        const y = .55 + i * .28;
        for (let k = 0; k <= 18; k++) { const x = -4 + k / 18 * 8; const bump = Math.exp(-(x * x) / 1.4) * (i < 5 ? .55 : -.35); pts.push(new THREE.Vector3(x, y + bump, 0)); }
        const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x6f8f63, transparent: true, opacity: .55 }));
        g.add(line); flows.push(line);
      }
      const lift = arrow(C.green, 1.2); lift.position.set(1.3, 1.9, .5); g.add(lift);
      const stall = new THREE.Group(); for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.045, 8, 6), new THREE.MeshBasicMaterial({ color: 0xc4512d })); s.position.set(Math.random() * 1.4, 2 + Math.random() * .7, (Math.random() - .5) * .8); stall.add(s); } g.add(stall);
      world.add(g);
      return { target: [0, 1.6, 0], cam: [4.4, 2.8, 6], build: () => { }, reset: () => { state.t = 0; }, onValue: () => { }, update: () => {
        const a = -4 + state.val * 26;
        foil.rotation.z = -THREE.MathUtils.degToRad(a);
        const l = Math.max(.25, Math.min(2.5, .5 + a * .08));
        lift.setLength(l, .22, .14); lift.visible = a < 17;
        stall.visible = a > 16; stall.children.forEach((s, i) => { s.position.x += Math.sin(performance.now() / 200 + i) * .01; s.position.y += .008; });
        metricEl.textContent = Math.round(a) + '° · ' + (a > 16 ? 'срыв' : 'поток ровный');
      } };
    },
    /* ---------- 4. Центровка ---------- */
    () => {
      const g = new THREE.Group();
      const plane = new THREE.Group();
      const body = solid(new THREE.CylinderGeometry(.16, .22, 3.2, 16), MAT.paper2); body.rotation.z = Math.PI / 2; body.position.y = 1.8;
      const nose = solid(new THREE.ConeGeometry(.23, .55, 16), MAT.paper2); nose.rotation.z = -Math.PI / 2; nose.position.set(-1.85, 1.8, 0);
      const wing = makeAirfoil(1.6, .22, .08); wing.scale.set(1, 1, .75); wing.position.set(.1, 1.95, 0);
      const tail = solid(new THREE.BoxGeometry(.06, .5, .8), MAT.paper); tail.position.set(1.45, 2.1, 0);
      const weight = solid(new THREE.SphereGeometry(.17, 16, 12), MAT.red); weight.position.set(.2, 2.2, 0);
      plane.add(body, nose, wing, tail, weight); g.add(plane);
      const stand = solid(new THREE.ConeGeometry(.45, .7, 4), MAT.wood); stand.rotation.y = Math.PI / 4; stand.position.set(0, .35, 0); g.add(stand);
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.2, 8), MAT.steel)).position.set(0, 1.15, 0);
      world.add(g);
      return { target: [0, 1.6, 0], cam: [4.2, 2.6, 5.6], build: () => { }, reset: () => { state.t = 0; }, onValue: () => { }, update: () => {
        const x = (state.val - .5) * 2.2; weight.position.x = x;
        plane.rotation.z = -x * .22;
        plane.position.y = Math.sin(performance.now() / 700) * .025;
        metricEl.textContent = x < -.25 ? 'нос вниз' : x > .25 ? 'хвост вниз' : 'ровно';
      } };
    },
    /* ---------- 5. Балка ---------- */
    () => {
      const g = new THREE.Group();
      const supports = new THREE.Group(); for (const s of [-1, 1]) { const p = solid(new THREE.BoxGeometry(.25, .8, .8), MAT.wood); p.position.set(s * 2.6, .4, 0); supports.add(p); }
      const solidBeam = solid(new THREE.BoxGeometry(5.2, .28, .34), MAT.paper2); solidBeam.position.y = .9;
      const tube = solid(new THREE.CylinderGeometry(.26, .26, 5.2, 24, 1, true), MAT.steel); tube.rotation.z = Math.PI / 2; tube.position.set(0, .9, 1.1);
      const load = solid(new THREE.BoxGeometry(.5, .5, .5), MAT.red); load.position.set(0, 1.35, 0);
      g.add(supports, solidBeam, tube, load); world.add(g);
      return { target: [0, 1, 0], cam: [4.5, 2.8, 6], build: () => { }, reset: () => { state.t = 0; }, onValue: () => { }, update: () => {
        const p = state.val * .45;
        solidBeam.rotation.z = p; solidBeam.position.y = .9 - p * 1.5;
        tube.rotation.z = Math.PI / 2 + p * .35; tube.position.y = .9 - p * .55;
        metricEl.textContent = 'стержень ' + (p * 100).toFixed(0) + '%, труба ' + (p * 35).toFixed(0) + '%';
      } };
    },
    /* ---------- 6. Тяга ---------- */
    () => {
      const g = new THREE.Group();
      const body = solid(new THREE.CylinderGeometry(.14, .2, 2, 16), MAT.paper2); body.rotation.z = Math.PI / 2; body.position.y = 1.8;
      const wing = solid(new THREE.BoxGeometry(.8, .06, 2.4), MAT.paper); wing.position.set(.1, 1.95, 0);
      const prop = new THREE.Group(); prop.position.set(-1.15, 1.8, 0);
      for (let i = 0; i < 3; i++) { const b = solid(new THREE.BoxGeometry(.05, .8, .16), MAT.wood); b.rotation.x = i * Math.PI * 2 / 3; prop.add(b); }
      const hub = solid(new THREE.SphereGeometry(.12, 12, 8), MAT.red); prop.add(hub);
      const rubber = new THREE.Mesh(new THREE.TorusGeometry(.34, .04, 8, 24), MAT.red); rubber.rotation.y = Math.PI / 2; rubber.position.set(-.75, 1.8, 0);
      const wind = new THREE.Group(); for (let i = 0; i < 6; i++) { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-4, 1.5 + i * .2, -1), new THREE.Vector3(-2, 1.5 + i * .2, -1)]), new THREE.LineBasicMaterial({ color: 0x6f8f63, transparent: true, opacity: .4 })); wind.add(l); }
      g.add(body, wing, prop, rubber, wind); world.add(g);
      return { target: [0, 1.6, 0], cam: [4.2, 2.6, 5.6], build: () => { }, reset: () => { state.t = 0; }, onValue: () => { }, update: (dt) => {
        if (state.playing) state.t += dt * .3;
        prop.rotation.x += dt * (3 + state.val * 18);
        g.position.z = -state.t * (2 + state.val * 3);
        wind.position.x = (performance.now() / 500) % 1.5;
        metricEl.textContent = (60 + state.val * 35).toFixed(0) + ' усл. ед.';
        if (state.t > 1) { state.playing = false; playBtn.textContent = 'Запустить'; }
      } };
    },
    /* ---------- 7. Ракета ---------- */
    () => {
      const g = new THREE.Group();
      const bottle = solid(new THREE.CylinderGeometry(.32, .38, 1.5, 20), MAT.glass); bottle.position.y = 1.5;
      const nose = solid(new THREE.ConeGeometry(.32, .6, 20), MAT.red); nose.position.y = 2.55;
      const water = solid(new THREE.CylinderGeometry(.28, .34, .7, 20), MAT.water); water.position.y = 1.45;
      const pad = solid(new THREE.CylinderGeometry(.7, .8, .12, 24), MAT.wood); pad.position.y = .45;
      const plume = solid(new THREE.ConeGeometry(.25, 1.1, 16), MAT.flame, false); plume.rotation.z = Math.PI; plume.position.y = .35;
      g.add(bottle, nose, water, pad, plume); world.add(g);
      return { target: [0, 1.8, 0], cam: [4.4, 3.2, 6.2], build: () => { }, reset: () => { state.t = 0; bottle.position.y = 1.5; nose.position.y = 2.55; water.position.y = 1.45; plume.visible = false; }, onValue: () => { }, update: (dt) => {
        if (state.playing) state.t += dt * .42;
        const w = state.val; const h = Math.sin(Math.min(1, state.t) * Math.PI) * (1.5 + w * 3);
        bottle.position.y = 1.5 + h; nose.position.y = 2.55 + h; water.position.y = 1.45 + h;
        plume.visible = state.playing && state.t < .28; plume.position.y = .35 + h;
        metricEl.textContent = (h * 2.1).toFixed(1).replace('.', ',') + ' м';
        if (state.t > 1) { state.playing = false; playBtn.textContent = 'Запустить'; }
      } };
    },
    /* ---------- 8. Метла ---------- */
    () => {
      const g = new THREE.Group();
      const handle = solid(new THREE.CylinderGeometry(.06, .06, 3.2, 10), MAT.wood); handle.rotation.z = -.75; handle.position.y = 1.6;
      const band = solid(new THREE.CylinderGeometry(.11, .11, .22, 12), MAT.steel); band.rotation.z = -.75; band.position.set(-.95, .75, 0);
      const brist = new THREE.Group(); for (let i = 0; i < 12; i++) { const b = solid(new THREE.CylinderGeometry(.012, .03, .9, 5), MAT.wood); const a = i / 12 * Math.PI * 2; b.position.set(-1.25 + Math.cos(a) * .12, .4, Math.sin(a) * .18); b.rotation.z = .85 + Math.cos(a) * .1; brist.add(b); }
      const weight = solid(new THREE.SphereGeometry(.2, 16, 12), MAT.red); weight.position.set(.6, 1.85, 0);
      const drone = new THREE.Group(); const db = solid(new THREE.BoxGeometry(.6, .14, .6), MAT.steel); drone.add(db); for (const [x, z] of [[-.38, -.38], [.38, -.38], [-.38, .38], [.38, .38]]) { const r = solid(new THREE.TorusGeometry(.16, .025, 6, 16), MAT.red); r.rotation.x = Math.PI / 2; r.position.set(x, .08, z); drone.add(r); }
      drone.position.set(2.4, 2.2, 0); g.add(handle, band, brist, weight, drone); world.add(g);
      return { target: [0, 1.4, 0], cam: [5, 3, 6], build: () => { }, reset: () => { state.t = 0; }, onValue: () => { }, update: () => {
        const x = (state.val - .5) * 2.2; weight.position.x = x;
        const tilt = x * .28; g.rotation.z = THREE.MathUtils.clamp(tilt, -.55, .55);
        g.position.y = Math.max(-.2, Math.abs(tilt) * .3);
        drone.position.y = 2.2 + Math.sin(performance.now() / 500) * .12;
        metricEl.textContent = x < -.3 ? 'заваливается' : x > .3 ? 'переворачивается' : 'держится';
      } };
    },
  ];

  // launch loop + resize
  let raf = 0, last = performance.now(), alive = true;
  function resize() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  const ro = new ResizeObserver(resize); ro.observe(stage); resize();
  function frame(now) {
    if (!alive || !root.isConnected) { cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); renderer.dispose(); return; }
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    build?.update?.(dt);
    controls.update(); renderer.render(scene, camera); raf = requestAnimationFrame(frame);
  }
  select(Math.max(0, Math.min(7, +(new URLSearchParams(location.search).get('labch') || 0))));
  raf = requestAnimationFrame(frame);
}
