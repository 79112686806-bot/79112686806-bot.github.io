// Лаборатория «Разбор летательных аппаратов» — курс «Летательные аппараты» (index.html → openLab).
// Три аппарата (воздушный шар, дирижабль, самолёт): реалистичные модели на стенде, точки-детали,
// разбор по узлам с пояснениями, режим «Разобрать» (детали расходятся) и «Вращать».
// three.js из /vendor/ (import map в <head> index.html), OrbitControls — как в lab-car.js.
import * as THREE from 'three';
import { OrbitControls } from '/vendor/addons/OrbitControls.js';

const $ = (s, r = document) => r.querySelector(s);
const f2 = (n) => Math.round(n * 100) / 100;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const V2 = (x, y) => new THREE.Vector2(x, y);

/* ================= текстуры ================= */
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c, { rx = 1, ry = 1, srgb = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  return t;
}
// оболочка шара: дольки с прожилками и мягкими тенями
function goreTex() {
  const w = 1024, h = 1024, c = cv(w, h), g = c.getContext('2d');
  const n = 16, bw = w / n;
  for (let i = 0; i < n; i++) {
    g.fillStyle = i % 2 ? '#b23c22' : '#f2e6c8';
    g.fillRect(i * bw, 0, bw, h);
    const grd = g.createLinearGradient(i * bw, 0, (i + 1) * bw, 0);
    grd.addColorStop(0, 'rgba(90,30,10,.22)');
    grd.addColorStop(.5, 'rgba(255,255,255,.12)');
    grd.addColorStop(1, 'rgba(90,30,10,.22)');
    g.fillStyle = grd; g.fillRect(i * bw, 0, bw, h);
    g.strokeStyle = 'rgba(60,26,12,.55)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(i * bw, 0); g.lineTo(i * bw, h); g.stroke();
  }
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgba(${60 + Math.random() * 40},${40 + Math.random() * 30},20,${Math.random() * .06})`;
    g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 5, 1 + Math.random() * 2);
  }
  return c;
}
// плетение корзины
function weaveTex() {
  const s = 512, c = cv(s, s), g = c.getContext('2d');
  g.fillStyle = '#b98b52'; g.fillRect(0, 0, s, s);
  const cell = 32;
  for (let y = 0; y < s / cell; y++) {
    for (let x = 0; x < s / cell; x++) {
      const odd = (x + y) % 2;
      g.fillStyle = odd ? '#c79a5e' : '#a9793f';
      g.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2);
      g.fillStyle = 'rgba(70,40,15,.22)';
      g.fillRect(x * cell + 1, y * cell + cell - 5, cell - 2, 4);
    }
  }
  return c;
}
// оболочка дирижабля: панели, заклёпки и тёмное брюхо
function hullTex() {
  const w = 2048, h = 512, c = cv(w, h), g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, '#f2f3ee'); grd.addColorStop(.45, '#e6e8e2'); grd.addColorStop(.72, '#c9ccc6'); grd.addColorStop(1, '#a9ada7');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(118,122,116,.5)'; g.lineWidth = 2;
  for (let i = 1; i < 16; i++) { const x = (i * w) / 16; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  g.strokeStyle = 'rgba(118,122,116,.22)';
  for (let i = 1; i < 26; i++) { const y = (i * h) / 26; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  for (let i = 0; i < 900; i++) {
    g.fillStyle = 'rgba(92,96,90,.3)';
    g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 1.5, 0, 7); g.fill();
  }
  g.fillStyle = 'rgba(30,32,34,.18)';
  g.fillRect(0, h * .86, w, h * .14);
  return c;
}
// фюзеляж самолёта: белый борт с красной полосой вдоль борта и линиями панелей
function fuseTex() {
  const w = 2048, h = 512, c = cv(w, h), g = c.getContext('2d');
  g.fillStyle = '#f6f3ea'; g.fillRect(0, 0, w, h);
  // продольные полосы вдоль борта (в текстуре это вертикальные полосы: u — вокруг фюзеляжа)
  for (const [x, col, wd] of [[.19, '#b23c22', .075], [.71, '#b23c22', .075], [.265, '#2f4a6a', .018], [.64, '#2f4a6a', .018]]) {
    g.fillStyle = col; g.fillRect(w * x, 0, w * wd, h);
  }
  g.strokeStyle = 'rgba(120,116,104,.38)'; g.lineWidth = 1.8;
  for (let i = 1; i < 26; i++) { const y = (i * h) / 26; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(90,86,74,.22)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  return c;
}
// пол стенда: тёплая поверхность с мягким затемнением к краям
function floorTex() {
  const s = 1024, c = cv(s, s), g = c.getContext('2d');
  const grd = g.createRadialGradient(s / 2, s / 2, s * .05, s / 2, s / 2, s * .5);
  grd.addColorStop(0, '#efe6d2'); grd.addColorStop(.7, '#e2d6bd'); grd.addColorStop(1, '#cbbfa6');
  g.fillStyle = grd; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 4000; i++) {
    g.fillStyle = `rgba(120,100,70,${Math.random() * .05})`;
    g.fillRect(Math.random() * s, Math.random() * s, 2, 2);
  }
  return c;
}
// небо для отражений (окружение)
function skyCanvas() {
  const w = 1024, h = 512, c = cv(w, h), g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, '#5d8fc4'); grd.addColorStop(.42, '#9dc1de'); grd.addColorStop(.55, '#e2e8e2');
  grd.addColorStop(.62, '#cfc7b2'); grd.addColorStop(1, '#8d8570');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  const sun = g.createRadialGradient(w * .72, h * .3, 4, w * .72, h * .3, w * .3);
  sun.addColorStop(0, 'rgba(255,250,235,1)'); sun.addColorStop(.3, 'rgba(255,244,214,.55)'); sun.addColorStop(1, 'rgba(255,240,210,0)');
  g.fillStyle = sun; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 22; i++) {
    const x = Math.random() * w, y = h * (.34 + Math.random() * .14), r = 30 + Math.random() * 90;
    const cl = g.createRadialGradient(x, y, 0, x, y, r);
    cl.addColorStop(0, 'rgba(255,255,255,.42)'); cl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = cl; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  return c;
}

/* ================= материалы ================= */
function buildMats() {
  const std = (o) => new THREE.MeshStandardMaterial(o);
  return {
    gore: std({ map: tex(goreTex()), roughness: .84, metalness: .02, side: THREE.DoubleSide, envMapIntensity: .75 }),
    weave: std({ map: tex(weaveTex(), { rx: 2, ry: 2 }), roughness: .95, metalness: .02 }),
    hull: std({ map: tex(hullTex()), roughness: .5, metalness: .28, envMapIntensity: 1 }),
    fuse: std({ map: tex(fuseTex()), roughness: .38, metalness: .18, envMapIntensity: 1.05 }),
    alu: std({ color: 0xd7dde0, roughness: .32, metalness: .82, envMapIntensity: 1.1 }),
    steel: std({ color: 0x9aa3a8, roughness: .38, metalness: .8, envMapIntensity: 1 }),
    dark: std({ color: 0x2b2f33, roughness: .55, metalness: .35 }),
    rubber: std({ color: 0x1d2124, roughness: .88, metalness: .05 }),
    red: std({ color: 0xa8371f, roughness: .42, metalness: .12 }),
    white: std({ color: 0xf3efe4, roughness: .44, metalness: .06 }),
    glass: std({ color: 0x7fa7bd, roughness: .06, metalness: .35, transparent: true, opacity: .55, envMapIntensity: 1.6 }),
    brass: std({ color: 0xc9a227, roughness: .3, metalness: .9, envMapIntensity: 1.2 }),
    flame: new THREE.MeshBasicMaterial({ color: 0xffb04a, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false }),
    flameCore: new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false }),
  };
}

/* ================= геометрия-помощники ================= */
function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
}
function latheMesh(pts, mat, seg = 64) { return mesh(new THREE.LatheGeometry(pts.map(([r, y]) => V2(r, y)), seg), mat); }
function rod(a, b, r, mat, seg = 10) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const m = mesh(new THREE.CylinderGeometry(r, r, len, seg), mat, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return m;
}
function extrudeShape(shape, depth, mat, bevel = .01) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 });
  geo.translate(0, 0, -depth / 2);
  return mesh(geo, mat);
}

/* ---------- помощники показа: стрелки и потоки ---------- */
function arrowTag(color, len = .45) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .85, depthWrite: false });
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, len, 8), mat); shaft.position.y = len / 2; g.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(.042, .11, 10), mat); head.position.y = len + .055; g.add(head);
  g.visible = false;
  return g;
}
function flowDots(n, color, r = .022, op = .6) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false });
  const g = new THREE.Group(); const geo = new THREE.SphereGeometry(r, 8, 6);
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, mat); m.visible = false; g.add(m); }
  g.visible = false;
  return g;
}
// точки потока вдоль оси x
function flowAlong(grp, p, { from = -1.4, to = 1.4, y = 0, z = 0, spread = 0, wave = 0 } = {}) {
  grp.visible = true;
  const n = grp.children.length;
  grp.children.forEach((m, i) => {
    const k = (p + i / n) % 1;
    m.visible = true;
    m.position.set(from + (to - from) * k, y + Math.sin(k * 6.283 + i) * wave, z + ((i % 3) - 1) * spread);
  });
}
// точки поднимаются вверх по спирали (тёплый воздух)
function flowUp(grp, p, y0, y1, r0, r1) {
  grp.visible = true;
  const n = grp.children.length;
  grp.children.forEach((m, i) => {
    const k = (p + i / n) % 1, a = i * 2.399;
    const r = r0 + (r1 - r0) * k;
    m.visible = true;
    m.position.set(Math.cos(a) * r, y0 + (y1 - y0) * k, Math.sin(a) * r);
  });
}

/* ================= аппарат 1: воздушный шар ================= */
function buildBalloon(M) {
  const g = new THREE.Group();
  const parts = [];
  const LIFT = .94;                     // горловина купола над корзиной
  const envelope = new THREE.Group(); envelope.position.y = LIFT; g.add(envelope);
  // каплевидный купол: широкий вверху, узкая горловина снизу
  const prof = [[.34, .04], [.44, .16], [.62, .45], [.86, .8], [1.02, 1.15], [1.1, 1.55], [1.06, 1.9], [.9, 2.16], [.62, 2.32], [.3, 2.38], [.02, 2.4]];
  const env = latheMesh(prof, M.gore, 72);
  env.material.side = THREE.DoubleSide;
  envelope.add(env);
  // кольцо горловины
  envelope.add(mesh(new THREE.TorusGeometry(.36, .022, 8, 40), M.alu, 0, .03, 0).rotateX(Math.PI / 2));
  // верхний клапан
  const valve = mesh(new THREE.CylinderGeometry(.11, .13, .09, 20), M.alu, 0, 2.42, 0); envelope.add(valve);
  parts.push({ key: 'env', name: 'Оболочка', text: 'Купол из долек ткани. Тёплый воздух от горелки легче холодного — поэтому шар поднимается. Вверху клапан: через него выпускают воздух, чтобы спуститься.', at: new THREE.Vector3(0, LIFT + 1.55, 1.02), obj: envelope, dir: new THREE.Vector3(0, .9, 0), ctls: [{ key: 'heat', label: 'Нагрев купола', min: 0, max: 100, value: 55, unit: '%' }] });
  parts.push({ key: 'valve', name: 'Клапан', text: 'Клапан в верхней точке купола. Пилот дёргает верёвку — тёплый воздух выходит, шар перестаёт набирать высоту и плавно опускается.', at: new THREE.Vector3(0, LIFT + 2.5, 0), obj: valve, dir: new THREE.Vector3(0, .6, 0), ctls: [{ key: 'valve', label: 'Клапан', kind: 'switch', value: 0, on: 'Открыт', off: 'Закрыт' }] });

  // корзина
  const basket = new THREE.Group(); g.add(basket);
  const body = mesh(new THREE.BoxGeometry(.62, .46, .62), M.weave, 0, .24, 0);
  basket.add(body);
  for (const y of [.02, .46]) basket.add(mesh(new THREE.BoxGeometry(.66, .04, .66), M.weave, 0, y, 0));
  for (const [x, z] of [[-.3, -.3], [-.3, .3], [.3, -.3], [.3, .3]]) basket.add(mesh(new THREE.BoxGeometry(.05, .5, .05), M.weave, x, .25, z));
  basket.add(mesh(new THREE.BoxGeometry(.64, .03, .06), M.alu, 0, .48, .31));
  parts.push({ key: 'basket', name: 'Корзина', text: 'Плетёная корзина из лозы: лёгкая и упругая — при посадке пружинит вместо того, чтобы разбиться. В ней экипаж, баллоны с газом и приборы.', at: new THREE.Vector3(0, .3, .34), obj: basket, dir: new THREE.Vector3(0, -.35, 0), ctls: [{ key: 'load', label: 'Груз в корзине', min: 0, max: 3, value: 0, unit: ' меш.' }] });

  // горелка
  const burner = new THREE.Group(); g.add(burner);
  burner.add(rod(new THREE.Vector3(0, .48, 0), new THREE.Vector3(0, .66, 0), .03, M.steel));
  burner.add(mesh(new THREE.CylinderGeometry(.1, .12, .12, 18), M.brass, 0, .68, 0));
  burner.add(mesh(new THREE.CylinderGeometry(.05, .07, .1, 14), M.steel, 0, .78, 0));
  const flame = new THREE.Group(); flame.position.set(0, .82, 0); burner.add(flame);
  const fc = mesh(new THREE.ConeGeometry(.09, .42, 16, 1, true), M.flame, 0, .2, 0); fc.castShadow = false; flame.add(fc);
  const fcore = mesh(new THREE.ConeGeometry(.05, .26, 14, 1, true), M.flameCore, 0, .13, 0); fcore.castShadow = false; flame.add(fcore);
  parts.push({ key: 'burner', name: 'Горелка', text: 'Горелка греет воздух внутри купола. Чем сильнее пламя, тем горячее воздух и больше подъёмная сила. Именно она заменяет мотор.', at: new THREE.Vector3(0, .78, .12), obj: burner, dir: new THREE.Vector3(0, .25, 0), view: new THREE.Vector3(.95, .1, 1), zoom: 1.5, ctls: [{ key: 'flame', label: 'Пламя', min: 0, max: 100, value: 55, unit: '%' }] });

  // стропы
  const ropes = new THREE.Group(); g.add(ropes);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ropes.add(rod(new THREE.Vector3(Math.cos(a) * .31, .48, Math.sin(a) * .31), new THREE.Vector3(Math.cos(a) * .34, .95, Math.sin(a) * .34), .008, M.dark, 6));
  }
  parts.push({ key: 'ropes', name: 'Стропы', text: 'Стальные тросы держат корзину за кольцо горловины. Они распределяют вес корзины по куполу, поэтому ткань не рвётся в одной точке.', at: new THREE.Vector3(.34, .72, .26), obj: ropes, dir: new THREE.Vector3(.3, 0, 0) });

  // ---------- подсказки для показа ----------
  const upA = arrowTag(0x2f8f4a, .5); upA.position.set(0, LIFT + 2.55, 0); g.add(upA);
  const airIn = flowDots(12, 0xffb04a, .028, .75); g.add(airIn);
  const airOut = flowDots(10, 0xcfe6f2, .028, .75); g.add(airOut);
  let dk = '', d0 = 0;
  const resetDemo = () => {
    g.position.set(0, .12, 0); envelope.position.y = LIFT; envelope.rotation.z = 0;
    basket.rotation.set(0, 0, 0); ropes.rotation.set(0, 0, 0); ropes.scale.set(1, 1, 1);
    upA.visible = false; upA.scale.setScalar(1); airIn.visible = false; airOut.visible = false;
  };
  const anim = (t, dt, key, state = {}) => {
    const active = key || '';
    if (active !== dk) { dk = active; d0 = 0; resetDemo(); }
    const flameP = clamp01((state.flame == null ? 55 : +state.flame) / 100);
    const k = .5 + flameP * .95 + Math.sin(t * 9) * .06 * (.3 + flameP);
    flame.scale.set(k, k * (1 + Math.sin(t * 13) * .08), k);
    envelope.rotation.z = Math.sin(t * .7) * .012;
    basket.rotation.z = Math.sin(t * .9 + 1) * .01;
    if (!active) return;
    d0 += dt;
    const p = (d0 % 4) / 4, s = Math.sin(p * Math.PI * 2);
    const heat = state.heat == null ? 55 : +state.heat;
    const flameState = state.flame == null ? 55 : +state.flame;
    const power = active === 'env' ? heat : flameState;
    const load = +state.load || 0;
    const valveOpen = !!state.valve;
    // подъёмная сила: нагрев против груза и открытого клапана
    const lift = clamp01(power / 100) - .32 - load * .13 - (valveOpen ? .35 : 0);
    const dy = Math.max(-.45, Math.min(.55, lift)) * .7;
    if (active === 'burner') {
      flowUp(airIn, (d0 * (.2 + flameP * .7)) % 1, LIFT + .2, LIFT + 2.15, .1, .72);
      g.position.y = .12 + dy;
      upA.visible = lift > .03; upA.scale.setScalar(.55 + Math.abs(lift) * 1.3); upA.rotation.z = lift < 0 ? Math.PI : 0;
    } else if (active === 'env') {
      flowUp(airIn, (d0 * .35) % 1, LIFT + .15, LIFT + 2.2, .1, .76);
      envelope.scale.setScalar(1 + Math.max(0, dy) * .12);
      g.position.y = .12 + dy;
      upA.visible = lift > .03; upA.scale.setScalar(.55 + Math.abs(lift) * 1.3); upA.rotation.z = lift < 0 ? Math.PI : 0;
    } else if (active === 'valve') {
      if (valveOpen) flowUp(airOut, (d0 * .8) % 1, LIFT + 2.45, LIFT + 3.7, .06, .34);
      g.position.y = .12 + dy;
      envelope.position.y = LIFT - (valveOpen ? .08 : 0);
    } else if (active === 'basket') {
      g.position.y = .12 - load * .1;
      basket.rotation.z = .1 * s;
    } else if (active === 'ropes') {
      basket.rotation.z = .08 * s; ropes.rotation.z = -.05 * s; ropes.scale.y = 1 + .02 * Math.abs(s);
    }
  };
  const readout = (key, state = {}) => {
    const flameP = state.flame == null ? 55 : +state.flame;
    const heat = state.heat == null ? 55 : +state.heat;
    const load = +state.load || 0;
    const valveOpen = !!state.valve;
    const liftOf = (pw) => pw / 100 - .32 - load * .13 - (valveOpen ? .35 : 0);
    if (key === 'burner') {
      const lift = liftOf(flameP);
      return `Пламя ${flameP}%: ${lift > .08 ? 'воздух горячий — шар поднимается' : lift < -.03 ? 'тепла мало — шар опускается' : 'тепла ровно столько, чтобы висеть на месте'}. Крути ползунок — увидишь, как меняется подъём.`;
    }
    if (key === 'env') {
      const lift = liftOf(heat);
      return `Нагрев ${heat}%: ${lift > .08 ? 'купола хватает, чтобы набрать высоту' : lift < -.03 ? 'купол остыл — шар теряет высоту' : 'шар держится на одной высоте'}.`;
    }
    if (key === 'valve') return valveOpen ? 'Клапан открыт: тёплый воздух уходит, подъёмная сила падает, шар опускается.' : 'Клапан закрыт: воздух держится в куполе, шар сохраняет высоту.';
    if (key === 'basket') return load ? `В корзине ${load} меш.: чем тяжелее, тем ниже висит шар. Подъёмная сила купола остаётся прежней.` : 'Корзина пустая — шар держится выше всего. Добавь груз и сравни.';
    return 'Стропы передают вес корзины на купол — поэтому ткань не рвётся в одной точке.';
  };

  return {
    group: g,
    parts,
    anim,
    readout,
    cam: { dist: 6.6, y: 2.0, target: new THREE.Vector3(0, 1.58, 0) },
  };
}

/* ================= аппарат 2: дирижабль ================= */
function buildAirship(M) {
  const g = new THREE.Group();
  const parts = [];
  const Y = 2.2;                                  // ось оболочки
  const hullG = new THREE.Group(); g.add(hullG);
  const prof = [[.02, -2.6], [.26, -2.46], [.5, -2.12], [.68, -1.6], [.79, -1.0], [.82, -.3], [.82, .3], [.79, 1.0], [.68, 1.6], [.5, 2.12], [.26, 2.46], [.02, 2.6]];
  const hull = latheMesh(prof, M.hull, 72);
  hull.rotation.z = Math.PI / 2; hull.position.y = Y; hullG.add(hull);
  // носовой обтекатель и причальный конус
  hullG.add(mesh(new THREE.ConeGeometry(.11, .34, 18).rotateZ(-Math.PI / 2), M.alu, 2.64, Y, 0));
  hullG.add(mesh(new THREE.TorusGeometry(.16, .022, 8, 28).rotateY(Math.PI / 2), M.red, 2.44, Y, 0));
  parts.push({ key: 'hull', name: 'Оболочка', text: 'Оболочка заполнена газом легче воздуха (водород или гелий). Огромный объём даёт подъёмную силу, поэтому дирижабль не нуждается в крыльях. Внутри — каркас из шпангоутов и стрингеров.', at: new THREE.Vector3(.2, Y + .78, .3), obj: hullG, dir: new THREE.Vector3(0, 1.2, 0), ctls: [{ key: 'gas', label: 'Газ в оболочке', min: 0, max: 100, value: 50, unit: '%' }] });

  // оперение: четыре плавника крестом
  const fins = new THREE.Group(); fins.position.set(-1.15, Y, 0); g.add(fins);
  const finShape = new THREE.Shape([V2(0, 0), V2(-.3, 1.52), V2(-1.1, 1.5), V2(-1.36, 0)]);
  for (let i = 0; i < 4; i++) {
    const f = extrudeShape(finShape, .05, M.hull);
    f.rotation.x = (i * Math.PI) / 2;
    fins.add(f);
    const tip = mesh(new THREE.BoxGeometry(1.1, .045, .07), M.red, 0, 0, 0);
    tip.position.set(-.72, 1.47, 0); f.add(tip);
  }
  parts.push({ key: 'fins', name: 'Оперение', text: 'Четыре плавника в хвосте удерживают дирижабль по курсу и высоте: как оперение стрелы, они не дают корпусу кувыркаться. Задние кромки отклоняются — это рули.', at: new THREE.Vector3(-1.2, Y + 1.5, 0), obj: fins, dir: new THREE.Vector3(-.9, 0, 0), ctls: [{ key: 'rud', label: 'Руль поворота', min: -100, max: 100, value: 0, plus: true }] });

  // гондола
  const gond = new THREE.Group(); g.add(gond);
  const gy = Y - 1.42;
  const shell = extrudeShape(new THREE.Shape([V2(-.86, -.22), V2(.72, -.22), V2(.9, -.05), V2(.9, .12), V2(.72, .26), V2(-.86, .26), V2(-1.0, .05), V2(-.96, -.14)]), .54, M.white);
  shell.position.set(0, gy, 0); gond.add(shell);
  gond.add(mesh(new THREE.BoxGeometry(1.74, .05, .58), M.alu, -.05, gy + .28, 0));
  for (let i = 0; i < 6; i++) {
    for (const z of [-1, 1]) gond.add(mesh(new THREE.BoxGeometry(.17, .16, .02), M.glass, -.62 + i * .22, gy + .06, z * .255));
  }
  gond.add(mesh(new THREE.BoxGeometry(.22, .3, .02), M.dark, .62, gy - .02, .256));
  for (const x of [-.55, .5]) for (const z of [-1, 1]) gond.add(rod(new THREE.Vector3(x, gy + .26, z * .2), new THREE.Vector3(x, Y - .78, z * .45), .025, M.steel));
  for (const z of [-1, 1]) gond.add(mesh(new THREE.BoxGeometry(1.5, .05, .07), M.steel, -.1, gy - .24, z * .22));
  parts.push({ key: 'gond', name: 'Гондола', text: 'Пассажирская гондола: кабина, окна, приборы. Крепится к оболочке снизу — центр тяжести уходит вниз, и дирижабль держится ровно. Под ней — посадочные полозья.', at: new THREE.Vector3(.3, gy + .1, .28), obj: gond, dir: new THREE.Vector3(0, -1.2, 0), ctls: [{ key: 'pitch', label: 'Центровка', min: -100, max: 100, value: 0, plus: true }] });

  // двигатели с винтами
  const engines = new THREE.Group(); g.add(engines);
  const props = [];
  for (const s of [-1, 1]) {
    const nac = new THREE.Group(); nac.position.set(.35, Y - .62, s * 1.12); engines.add(nac);
    nac.add(mesh(new THREE.CylinderGeometry(.13, .15, .62, 18).rotateZ(Math.PI / 2), M.alu, 0, 0, 0));
    nac.add(mesh(new THREE.SphereGeometry(.13, 16, 12, 0, 6.283, 0, Math.PI / 2).rotateZ(-Math.PI / 2), M.alu, .3, 0, 0));
    nac.add(mesh(new THREE.BoxGeometry(.34, .1, .16), M.alu, -.05, .12, s * -.18));
    nac.add(rod(new THREE.Vector3(-.05, .16, s * -.26), new THREE.Vector3(.1, .62, s * -.58), .035, M.steel));
    const prop = new THREE.Group(); prop.position.x = .4; nac.add(prop);
    for (let i = 0; i < 3; i++) {
      const bl = new THREE.Group(); bl.rotation.x = (i / 3) * Math.PI * 2;
      bl.add(mesh(new THREE.BoxGeometry(.03, .44, .075), M.dark, 0, .23, 0));
      prop.add(bl);
    }
    prop.add(mesh(new THREE.ConeGeometry(.05, .14, 14).rotateZ(-Math.PI / 2), M.brass, .07, 0, 0));
    props.push(prop);
  }
  parts.push({ key: 'engines', name: 'Двигатели', text: 'Винтовые двигатели на пилонах по бокам. Винт отбрасывает воздух назад — дирижабль получает тягу и может лететь против ветра, а не только по воле ветра.', at: new THREE.Vector3(.35, Y - .5, 1.16), obj: engines, dir: new THREE.Vector3(0, -.2, 1.3), ctls: [{ key: 'rpm', label: 'Обороты', min: 0, max: 100, value: 0, unit: '%' }] });

  // ---------- подсказки для показа ----------
  const liftA = [arrowTag(0x2f8f4a, .55), arrowTag(0x2f8f4a, .55)];
  liftA.forEach((a, i) => { a.position.set(i ? -.85 : .85, Y + 1.02, 0); g.add(a); });
  const jetFlow = [flowDots(7, 0xcfe6f2, .03, .55), flowDots(7, 0xcfe6f2, .03, .55)];
  jetFlow.forEach((f) => g.add(f));
  let dk = '', d0 = 0;
  const resetDemo = () => {
    g.position.set(0, .12, 0); g.rotation.set(0, 0, 0);
    hullG.scale.setScalar(1);
    liftA.forEach((a) => { a.visible = false; a.scale.setScalar(1); });
    jetFlow.forEach((f) => { f.visible = false; });
    fins.rotation.y = 0;
  };
  const anim = (t, dt, key, state = {}) => {
    const active = key || '';
    if (active !== dk) { dk = active; d0 = 0; resetDemo(); }
    const rpm = clamp01((+state.rpm || 0) / 100);
    for (const p of props) p.rotation.x += dt * (4 + rpm * 90);
    hullG.rotation.z = Math.sin(t * .6) * .006;
    if (!active) return;
    d0 += dt;
    const p = (d0 % 4) / 4, s = Math.sin(p * Math.PI * 2);
    if (active === 'hull') {
      const gas = (state.gas == null ? 50 : +state.gas) / 100;
      g.position.y = .12 + (gas - .5) * .8;
      liftA.forEach((a) => { a.visible = gas > .5; a.scale.setScalar(.5 + gas * .8); });
    } else if (active === 'fins') {
      const rd = (+state.rud || 0) / 100;
      fins.rotation.y = rd * .35; g.rotation.y = rd * .22;
    } else if (active === 'gond') {
      g.rotation.z = (+state.pitch || 0) / 100 * .14;
    } else if (active === 'engines') {
      if (rpm > .03) jetFlow.forEach((f, i) => flowAlong(f, (d0 * (.2 + rpm)) % 1, { from: .8, to: -.55, y: Y - .62, z: i ? -1.12 : 1.12, spread: .05 }));
      g.position.x = .35 * rpm;
    }
  };
  const readout = (key, state = {}) => {
    const rpm = +state.rpm || 0;
    if (key === 'engines') {
      if (rpm < 3) return 'Двигатели стоят — дирижабль летит только туда, куда несёт ветер.';
      if (rpm < 45) return `Обороты ${rpm}%: винты дают небольшую тягу, дирижабль медленно идёт вперёд.`;
      return `Обороты ${rpm}%: тяга большая — дирижабль может идти против ветра.`;
    }
    if (key === 'hull') {
      const gas = state.gas == null ? 50 : +state.gas;
      if (gas < 35) return `Газа ${gas}%: подъёмной силы мало — дирижабль опускается.`;
      if (gas > 65) return `Газа ${gas}%: подъёмной силы много — дирижабль поднимается.`;
      return `Газа ${gas}%: сила подъёма уравновешивает вес — дирижабль висит на месте.`;
    }
    if (key === 'fins') {
      const rd = +state.rud || 0;
      return rd > 5 ? 'Рули поворота отклонены — корпус разворачивается вправо.' : rd < -5 ? 'Рули поворота отклонены — корпус разворачивается влево.' : 'Рули в нейтрали — дирижабль летит прямо.';
    }
    if (key === 'gond') {
      const pt = +state.pitch || 0;
      return pt > 5 ? 'Центровка назад — нос поднимается, дирижабль идёт вверх.' : pt < -5 ? 'Центровка вперёд — нос опускается, дирижабль снижается.' : 'Центровка посередине — гондола висит ровно.';
    }
    return '';
  };

  return {
    group: g,
    parts,
    anim,
    readout,
    cam: { dist: 8.2, y: 2.4, target: new THREE.Vector3(0, 1.95, 0) },
  };
}

/* ================= аппарат 3: самолёт ================= */
function buildPlane(M) {
  const g = new THREE.Group();
  const parts = [];
  const Y = .78;                                         // ось фюзеляжа
  const fuse = new THREE.Group(); g.add(fuse);
  const prof = [[.02, -2.0], [.07, -1.9], [.14, -1.72], [.21, -1.4], [.27, -.95], [.3, -.35], [.3, .2], [.28, .65], [.24, .95], [.17, 1.12], [.02, 1.18]];
  const body = latheMesh(prof, M.fuse, 56);
  body.rotation.z = -Math.PI / 2; body.position.y = Y; fuse.add(body);
  // капот двигателя, воздухозаборники, выхлоп
  const cowl = mesh(new THREE.CylinderGeometry(.26, .3, .3, 28).rotateZ(Math.PI / 2), M.red, 1.02, Y, 0); fuse.add(cowl);
  for (const z of [-.15, .15]) fuse.add(mesh(new THREE.BoxGeometry(.1, .11, .1), M.dark, 1.15, Y - .05, z));
  fuse.add(mesh(new THREE.CylinderGeometry(.025, .032, .18, 10).rotateZ(Math.PI / 2), M.dark, 1.0, Y - .17, -.16));
  // остекление: фонарь и боковые окна
  const canopy = mesh(new THREE.SphereGeometry(.3, 24, 16, 0, 6.283, 0, Math.PI / 2), M.glass, .5, Y + .08, 0);
  canopy.scale.set(1.5, .74, 1); fuse.add(canopy);
  for (const z of [-1, 1]) for (const x of [-.12, .16]) fuse.add(mesh(new THREE.BoxGeometry(.22, .19, .03), M.glass, x, Y + .14, z * .245));
  fuse.add(mesh(new THREE.BoxGeometry(.3, .05, .42), M.white, .0, Y + .31, 0));
  parts.push({ key: 'fuse', name: 'Фюзеляж', text: 'Корпус самолёта: в нём кабина, приборы, топливо и груз. Обтекаемая форма нужна, чтобы воздух обходил корпус с наименьшим сопротивлением.', at: new THREE.Vector3(.1, Y + .34, .18), obj: fuse, dir: new THREE.Vector3(0, .9, 0) });
  parts.push({ key: 'cabin', name: 'Кабина', text: 'Кабина пилота: фонарь из прозрачного пластика, приборная доска, штурвал и педали. Из кабины видны крыло и винт — так проще оценивать положение в полёте.', at: new THREE.Vector3(.52, Y + .3, .12), obj: canopy, dir: new THREE.Vector3(.2, .7, 0), ctls: [{ key: 'roll', label: 'Элероны', min: -100, max: 100, value: 0, plus: true }] });

  // крыло (высокоплан) с закрылками и подкосами
  const wing = new THREE.Group(); g.add(wing);
  const plan = new THREE.Shape([V2(.46, 0), V2(.34, 1.3), V2(.02, 1.3), V2(-.16, 0), V2(.02, -1.3), V2(.34, -1.3)]);
  const wgeo = new THREE.ExtrudeGeometry(plan, { depth: .075, bevelEnabled: true, bevelSize: .018, bevelThickness: .018, bevelSegments: 2 });
  wgeo.rotateX(-Math.PI / 2);
  wing.add(mesh(wgeo, M.white, 0, Y + .42, 0));
  for (const z of [-1, 1]) {
    wing.add(mesh(new THREE.BoxGeometry(.07, .11, .62), M.alu, -.14, Y + .42, z * .86));
    wing.add(mesh(new THREE.BoxGeometry(.07, .11, .3), M.alu, -.1, Y + .42, z * 1.16));
    wing.add(rod(new THREE.Vector3(.3, Y - .22, z * .26), new THREE.Vector3(.4, Y + .36, z * .74), .032, M.alu));
    wing.add(mesh(new THREE.SphereGeometry(.035, 10, 8), z > 0 ? M.red : new THREE.MeshStandardMaterial({ color: 0x2f6f4a, roughness: .4 }), .34, Y + .46, z * 1.31));
  }
  parts.push({ key: 'wing', name: 'Крыло', text: 'Крыло создаёт подъёмную силу: воздух над профилем идёт быстрее, давление там меньше — и крыло тянет самолёт вверх. Закрылки на задней кромке увеличивают подъёмную силу на посадке.', at: new THREE.Vector3(.0, Y + .5, 1.05), obj: wing, dir: new THREE.Vector3(0, .7, .8), ctls: [{ key: 'flaps', label: 'Закрылки', min: 0, max: 35, value: 0, unit: '°' }] });

  // хвостовое оперение
  const tail = new THREE.Group(); g.add(tail);
  const stShape = new THREE.Shape([V2(.28, 0), V2(.22, .7), V2(-.14, .7), V2(-.24, 0), V2(-.14, -.7), V2(.22, -.7)]);
  const stGeo = new THREE.ExtrudeGeometry(stShape, { depth: .07, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 2 });
  stGeo.rotateX(-Math.PI / 2);
  tail.add(mesh(stGeo, M.white, -1.5, Y + .1, 0));
  const finShape = new THREE.Shape([V2(.28, 0), V2(.06, .68), V2(-.2, .68), V2(-.3, 0)]);
  const fin = extrudeShape(finShape, .07, M.white);
  fin.position.set(-1.54, Y + .1, 0); tail.add(fin);
  tail.add(mesh(new THREE.BoxGeometry(.26, .1, .076), M.red, -1.66, Y + .74, 0));
  tail.add(mesh(new THREE.BoxGeometry(.1, .04, 1.36), M.alu, -1.62, Y + .1, 0));
  parts.push({ key: 'tail', name: 'Хвостовое оперение', text: 'Стабилизатор и киль держат самолёт ровно, а рули высоты и поворота меняют направление полёта. Без хвоста самолёт сразу кувыркался бы.', at: new THREE.Vector3(-1.58, Y + .78, .1), obj: tail, dir: new THREE.Vector3(-1.2, 0, 0), ctls: [{ key: 'elev', label: 'Руль высоты', min: -100, max: 100, value: 0, plus: true }, { key: 'rud', label: 'Руль поворота', min: -100, max: 100, value: 0, plus: true }] });

  // винт
  const propG = new THREE.Group(); propG.position.set(1.32, Y, 0); g.add(propG);
  for (let i = 0; i < 3; i++) {
    const bl = new THREE.Group(); bl.rotation.x = (i / 3) * Math.PI * 2;
    bl.add(mesh(new THREE.BoxGeometry(.05, .7, .09), M.dark, 0, .36, 0));
    propG.add(bl);
  }
  propG.add(mesh(new THREE.ConeGeometry(.1, .26, 18).rotateZ(-Math.PI / 2), M.brass, .08, 0, 0));
  parts.push({ key: 'prop', name: 'Винт', text: 'Винт вращается и отбрасывает воздух назад. По третьему закону Ньютона самолёт получает тягу вперёд: чем больше оборотов — тем она сильнее.', at: new THREE.Vector3(1.42, Y + .38, 0), obj: propG, dir: new THREE.Vector3(1.2, 0, 0), ctls: [{ key: 'rpm', label: 'Обороты винта', min: 0, max: 100, value: 0, unit: '%' }] });

  // шасси
  const gear = new THREE.Group(); g.add(gear);
  const wheel = (x, y, z, r) => {
    gear.add(mesh(new THREE.CylinderGeometry(r, r, .12, 20).rotateX(Math.PI / 2), M.rubber, x, y, z));
    gear.add(mesh(new THREE.CylinderGeometry(r * .5, r * .5, .14, 14).rotateX(Math.PI / 2), M.alu, x, y, z));
  };
  wheel(.9, .18, 0, .18); wheel(-.05, .23, .62, .23); wheel(-.05, .23, -.62, .23);
  gear.add(rod(new THREE.Vector3(.9, Y - .3, 0), new THREE.Vector3(.9, .18, 0), .035, M.alu));
  for (const z of [-1, 1]) {
    gear.add(rod(new THREE.Vector3(.02, Y - .22, z * .16), new THREE.Vector3(-.05, .23, z * .62), .045, M.alu));
    gear.add(mesh(new THREE.BoxGeometry(.34, .14, .16), M.white, -.05, .32, z * .62));
  }
  parts.push({ key: 'gear', name: 'Шасси', text: 'Колёса нужны для взлёта и посадки. Стойки пружинят: при касании земли они гасят удар, чтобы не повредить корпус и крыло.', at: new THREE.Vector3(-.05, .24, .68), obj: gear, dir: new THREE.Vector3(0, -.15, 1.1), zoom: 1.2, ctls: [{ key: 'gear', label: 'Шасси', kind: 'switch', value: 0, on: 'Убрать', off: 'Выпустить' }] });

  // ---------- подвижные поверхности и подсказки для показа ----------
  const ailR = new THREE.Group(); ailR.position.set(-.16, Y + .42, .78); wing.add(ailR);
  ailR.add(mesh(new THREE.BoxGeometry(.08, .05, .44), M.alu, -.045, 0, 0));
  const ailL = new THREE.Group(); ailL.position.set(-.16, Y + .42, -.78); wing.add(ailL);
  ailL.add(mesh(new THREE.BoxGeometry(.08, .05, .44), M.alu, -.045, 0, 0));
  const elev = new THREE.Group(); elev.position.set(-1.62, Y + .1, 0); tail.add(elev);
  elev.add(mesh(new THREE.BoxGeometry(.1, .04, 1.16), M.alu, -.06, -.01, 0));
  const rud = new THREE.Group(); rud.position.set(-1.66, Y + .1, 0); tail.add(rud);
  rud.add(mesh(new THREE.BoxGeometry(.09, .36, .05), M.alu, -.05, .3, 0));
  const liftA = [arrowTag(0x2f8f4a, .5), arrowTag(0x2f8f4a, .5)];
  liftA.forEach((a, i) => { a.position.set(.06, Y + .58, i ? -.72 : .72); g.add(a); });
  const thrustA = [arrowTag(0xc9a227, .45), arrowTag(0xc9a227, .45)];
  thrustA.forEach((a, i) => { a.position.set(1.5, Y + .12, i ? -.22 : .22); a.rotation.z = -Math.PI / 2; g.add(a); });
  const wingFlow = flowDots(9, 0x9fd3ee, .034, .6); g.add(wingFlow);
  const speedFlow = flowDots(9, 0xcfe6f2, .03, .5); g.add(speedFlow);
  let dk = '', d0 = 0;
  const resetDemo = () => {
    g.position.set(0, .12, 0); g.rotation.set(0, 0, 0);
    ailL.rotation.z = ailR.rotation.z = 0; elev.rotation.z = 0; rud.rotation.y = 0;
    gear.rotation.z = 0; gear.position.set(0, 0, 0);
    [...liftA, ...thrustA].forEach((a) => { a.visible = false; a.scale.setScalar(1); });
    wingFlow.visible = false; speedFlow.visible = false;
  };
  const anim = (t, dt, key, state = {}) => {
    const active = key || '';
    if (active !== dk) { dk = active; d0 = 0; resetDemo(); }
    const rpm = clamp01((+state.rpm || 0) / 100);
    propG.rotation.x += dt * (6 + rpm * 90);
    if (!active) return;
    d0 += dt;
    const p = (d0 % 4) / 4, s = Math.sin(p * Math.PI * 2);
    if (active === 'prop') {
      thrustA.forEach((a) => { a.visible = rpm > .03; a.scale.setScalar(.4 + rpm * 1.05); });
      if (rpm > .03) flowAlong(speedFlow, (d0 * (.25 + rpm * .9)) % 1, { from: 1.4, to: -1.8, y: Y + .06, z: 0, spread: .42 });
      g.position.x = .3 * rpm;
    } else if (active === 'wing') {
      const f = (+state.flaps || 0) * Math.PI / 180, fk = clamp01(f / (33 * Math.PI / 180));
      ailR.rotation.z = f; ailL.rotation.z = f;
      liftA.forEach((a) => { a.visible = true; a.scale.setScalar(.5 + .85 * fk); });
      flowAlong(wingFlow, (d0 * (.28 + rpm * .7 + fk * .5)) % 1, { from: 1.15, to: -.55, y: Y + .53, z: 0, spread: .8, wave: .035 });
      g.position.y = .12 + .1 * fk;
      g.rotation.z = .12 * fk;
    } else if (active === 'tail') {
      const el = (+state.elev || 0) / 100, rd = (+state.rud || 0) / 100;
      elev.rotation.z = -el * .5; rud.rotation.y = -rd * .55;
      g.rotation.z = el * .16; g.rotation.y = rd * .2;
    } else if (active === 'cabin') {
      const a = (+state.roll || 0) / 100;
      ailR.rotation.z = -a * .45; ailL.rotation.z = a * .45;
      g.rotation.x = -a * .3;
    } else if (active === 'gear') {
      const up = +state.gear ? 1 : 0;
      gear.position.y = .26 * up;
      g.position.y = .12;
    } else if (active === 'fuse') {
      g.rotation.z = .02 * Math.sin(p * Math.PI * 2);
      flowAlong(speedFlow, (d0 * (.2 + rpm * .8)) % 1, { from: 1.3, to: -1.7, y: Y + .2, z: 0, spread: .3 });
    }
  };
  const readout = (key, state = {}) => {
    const rpm = +state.rpm || 0, fl = +state.flaps || 0;
    if (key === 'prop') {
      if (rpm < 3) return 'Винт стоит — тяги нет, самолёт не разгоняется.';
      if (rpm < 45) return `Обороты ${rpm}%: тяга небольшая, самолёт медленно набирает скорость.`;
      if (rpm < 80) return `Обороты ${rpm}%: тяга растёт, разгон уверенный.`;
      return `Обороты ${rpm}%: максимальная тяга — самый быстрый разгон, но и расход топлива больше.`;
    }
    if (key === 'wing') {
      if (fl < 2) return 'Закрылки убраны: сопротивление минимальное, скорость выше — так летят по маршруту.';
      if (fl < 18) return `Закрылки ${fl}°: подъёмная сила растёт, самолёт держится медленнее без потери высоты.`;
      return `Закрылки ${fl}°: большая подъёмная сила и большое сопротивление — так заходят на посадку.`;
    }
    if (key === 'tail') {
      const el = +state.elev || 0, rd = +state.rud || 0;
      return `Руль высоты: ${el > 5 ? 'вверх — нос поднимается' : el < -5 ? 'вниз — нос опускается' : 'в нейтрали'} · руль поворота: ${rd > 5 ? 'вправо — самолёт поворачивает' : rd < -5 ? 'влево — самолёт поворачивает' : 'в нейтрали'}.`;
    }
    if (key === 'cabin') {
      const a = +state.roll || 0;
      if (Math.abs(a) < 5) return 'Элероны в нейтрали — самолёт летит ровно.';
      return a > 0 ? 'Элерон правого крыла вверх, левого вниз — самолёт кренится вправо и входит в поворот.' : 'Элерон левого крыла вверх, правого вниз — самолёт кренится влево.';
    }
    if (key === 'gear') return +state.gear ? 'Шасси убраны: сопротивление меньше, скорость выше. Перед посадкой их выпускают обратно.' : 'Шасси выпущены: можно садиться. В полёте их убирают, чтобы не тормозили воздух.';
    return 'Фюзеляж держит форму и закрывает всё внутри от потока воздуха.';
  };

  return {
    group: g,
    parts,
    anim,
    readout,
    cam: { dist: 6.4, y: 1.9, target: new THREE.Vector3(0, .95, 0) },
  };
}

/* ================= лаборатория ================= */
const MODELS = [
  { key: 'balloon', label: 'Воздушный шар', icon: '🎈', short: 'Шар', sub: 'Купол, горелка, корзина и стропы — почему шар поднимается.', build: buildBalloon },
  { key: 'airship', label: 'Дирижабль', icon: '🛩', short: 'Дирижабль', sub: 'Оболочка с газом, оперение, гондола и двигатели.', build: buildAirship },
  { key: 'plane', label: 'Самолёт', icon: '✈', short: 'Самолёт', sub: 'Фюзеляж, крыло, винт, оперение и шасси — разбор по узлам.', build: buildPlane },
];

export function start(root) {
  root.innerHTML = `<div class="alp" tabindex="-1">
    <div class="alp-head">
      <div class="alp-title"><div class="alp-kick">3D-лаборатория · Летательные аппараты</div><h2>Разбор летательных аппаратов</h2><p id="alpSub"></p></div>
      <div class="alp-modes" role="tablist" id="alpModes"></div>
    </div>
    <div class="alp-stage" id="alpStage">
      <canvas id="alpCanvas"></canvas>
      <div class="alp-spots" id="alpSpots"></div>
      <div class="alp-nav" role="group" aria-label="Управление видом">
        <button type="button" data-v="l" title="Повернуть влево">⟲</button>
        <button type="button" data-v="r" title="Повернуть вправо">⟳</button>
        <button type="button" data-v="+" title="Ближе">+</button>
        <button type="button" data-v="-" title="Дальше">−</button>
        <button type="button" data-v="h" title="Весь вид">⌂</button>
      </div>
      <div class="alp-hint" id="alpHint"><b>Тяни</b> — повернуть · колесо — ближе · <b>нажми на точку</b></div>
    </div>
    <div class="alp-parts" id="alpParts" role="tablist"></div>
    <div class="alp-ctl" id="alpCtl" hidden></div>
    <div class="alp-deck">
      <div class="alp-card" id="alpCard"><b>Выбери деталь</b><span>Нажми на оранжевую точку на модели или на название узла — покажу, что это и зачем.</span></div>
      <div class="alp-acts">
        <button type="button" id="alpAgain" disabled>▶ Ещё раз</button>
        <button type="button" id="alpExplode">✂ Разобрать</button>
        <button type="button" id="alpSpin">↻ Вращать</button>
        <button type="button" id="alpReset">↺ Сброс</button>
      </div>
    </div>
  </div>`;

  const stage = $('#alpStage', root), canvas = $('#alpCanvas', root), spotsEl = $('#alpSpots', root);
  const modesEl = $('#alpModes', root), partsEl = $('#alpParts', root), cardEl = $('#alpCard', root), subEl = $('#alpSub', root);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1.6, .1, 200);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = .08;
  controls.minDistance = 2.4; controls.maxDistance = 22; controls.maxPolarAngle = Math.PI * .52; controls.minPolarAngle = Math.PI * .12;
  controls.enablePan = false;

  const M = buildMats();
  scene.add(new THREE.HemisphereLight(0xfff4e2, 0x7d6a4c, .62));
  const sun = new THREE.DirectionalLight(0xfff2da, 3.0); sun.position.set(6, 10, 7);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .02;
  const sc = sun.shadow.camera; sc.left = -6; sc.right = 6; sc.top = 6; sc.bottom = -6; sc.near = .5; sc.far = 40;
  scene.add(sun, sun.target);
  const rimLight = new THREE.DirectionalLight(0xc6dcf0, 1.1); rimLight.position.set(-7, 3.5, -6); scene.add(rimLight);
  const fill = new THREE.DirectionalLight(0xfff0dc, .35); fill.position.set(-4, 2, 7); scene.add(fill);
  scene.environment = (() => {
    const t = new THREE.CanvasTexture(skyCanvas()); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
    const pm = new THREE.PMREMGenerator(renderer); const env = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose(); return env;
  })();
  scene.environmentIntensity = .85;

  // стенд
  const stand = new THREE.Group(); scene.add(stand);
  const disc = mesh(new THREE.CylinderGeometry(3.2, 3.3, .12, 64), new THREE.MeshStandardMaterial({ map: tex(floorTex(), { rx: 2, ry: 2 }), roughness: .92, metalness: .02 }), 0, .06, 0);
  disc.castShadow = false; stand.add(disc);
  const rim = mesh(new THREE.TorusGeometry(3.24, .03, 8, 96), new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: .4, metalness: .6 }), 0, .12, 0); rim.rotation.x = Math.PI / 2; stand.add(rim);

  let cur = -1, built = null, t = 0, spinning = false, exploded = 0, explodeTo = 0, hintOff = false;
  let st = {};                                    // положения регуляторов выбранного узла
  let sel = null, selPart = null;
  const spots = [];
  const camFrom = new THREE.Vector3(), camTo = new THREE.Vector3(), tgtFrom = new THREE.Vector3(), tgtTo = new THREE.Vector3();
  let camT = 1;

  // дистанция, на которой объект целиком влезает в кадр при текущем угле и пропорциях
  const fitDist = (box, margin = 1.15) => {
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const vf = camera.fov * Math.PI / 180;
    const hf = 2 * Math.atan(Math.tan(vf / 2) * Math.max(.35, camera.aspect));
    return { sphere, d: sphere.radius / Math.sin(Math.min(vf, hf) / 2) * margin };
  };
  const home = () => {
    const { sphere, d } = fitDist(new THREE.Box3().setFromObject(built.group), .82);
    const dir = new THREE.Vector3(.62, .46, 1).normalize();
    const target = sphere.center.clone();
    return { pos: target.clone().add(dir.multiplyScalar(Math.min(14, Math.max(2.6, d)))), target };
  };
  function setCam(pos, target, instant) {
    camFrom.copy(camera.position); camTo.copy(pos); tgtFrom.copy(controls.target); tgtTo.copy(target); camT = instant ? 1 : 0;
    if (instant) { camera.position.copy(pos); controls.target.copy(target); }
  }
  function buildModel(i) {
    if (cur === i && built) return;
    if (built) scene.remove(built.group);
    cur = i;
    built = MODELS[i].build(M);
    built.group.position.set(0, .12, 0);
    scene.add(built.group);
    stand.scale.setScalar(i === 0 ? .78 : i === 1 ? 1.02 : .94);
    built.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const h = home();
    setCam(h.pos, h.target, true);
    subEl.textContent = MODELS[i].sub;
    modesEl.querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === i));
    partsEl.innerHTML = '';
    const all = { key: '', name: 'Целиком', text: 'Потяни модель, чтобы рассмотреть её со всех сторон. Выбери узел — покажу его отдельно.' };
    [all, ...built.parts].forEach((p) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'alp-part'; b.textContent = p.name;
      b.onclick = () => (p.key ? selectPart(p) : clearPart());
      b.dataset.k = p.key; partsEl.append(b);
    });
    buildSpots();
    clearPart(true);
    exploded = explodeTo = 0; spinning = false; st = {}; syncActs();
  }
  function buildSpots() {
    spots.splice(0).forEach((s) => s.el.remove());
    for (const p of built.parts) {
      const el = document.createElement('button');
      el.type = 'button'; el.className = 'alp-spot'; el.dataset.k = p.key;
      el.innerHTML = `<i></i><b>${p.name}</b>`;
      el.onclick = () => selectPart(p);
      spotsEl.append(el);
      spots.push({ p, el, at: p.at.clone() });
    }
  }
  function renderCtl(p) {
    const ctlEl = $('#alpCtl', root), list = (p && p.ctls) || [];
    ctlEl.innerHTML = '';
    ctlEl.hidden = !list.length;
    if (!list.length) return;
    const out = document.createElement('p'); out.className = 'alp-out';
    const upd = () => { out.textContent = built.readout?.(p.key, st) || ''; };
    for (const c of list) {
      if (st[c.key] == null) st[c.key] = c.value;
      const row = document.createElement('div'); row.className = 'alp-row';
      const lab = document.createElement('span'); lab.className = 'alp-lab'; lab.textContent = c.label;
      row.append(lab);
      if (c.kind === 'switch') {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'alp-sw';
        const paint = () => { b.classList.toggle('on', !!st[c.key]); b.textContent = st[c.key] ? c.on : c.off; };
        paint();
        b.onclick = () => { st[c.key] = st[c.key] ? 0 : 1; if (c.once) { list.forEach((x) => { if (x !== c) st[x.key] = x.value; }); } paint(); upd(); };
        row.append(b);
      } else {
        const r = document.createElement('input'); r.type = 'range'; r.min = c.min; r.max = c.max; r.step = c.step || 1; r.value = st[c.key];
        const val = document.createElement('b'); val.className = 'alp-val';
        const paint = () => { val.textContent = (st[c.key] > 0 && c.plus ? '+' : '') + st[c.key] + (c.unit || ''); };
        r.oninput = () => { st[c.key] = +r.value; paint(); upd(); };
        paint();
        row.append(r, val);
      }
      ctlEl.append(row);
    }
    ctlEl.append(out);
    upd();
  }
  function selectPart(p) {
    selPart = p;
    cardEl.innerHTML = `<b>${p.name}</b><span>${p.text}</span><i class="alp-demo">▶ покрути регуляторы и посмотри, что изменится</i>`;
    partsEl.querySelectorAll('.alp-part').forEach((b) => b.classList.toggle('on', b.dataset.k === p.key));
    renderCtl(p);
    $('#alpAgain', root).disabled = !p.ctls;
    const box = new THREE.Box3().setFromObject(p.obj);
    const { sphere, d } = fitDist(box, 1.1 * (p.zoom || 1));
    const dir = (p.view ? p.view.clone() : new THREE.Vector3(.7, .45, 1)).normalize();
    const cw = sphere.center.clone();
    setCam(cw.clone().add(dir.multiplyScalar(Math.min(12, Math.max(2.4, d)))), cw, false);
    hintOff = true; $('#alpHint', root).classList.add('off');
    // на телефоне подкручиваем страницу к регуляторам, чтобы они были на виду
    if (matchMedia('(max-width:640px)').matches) {
      setTimeout(() => { const c = $('#alpCtl', root); if (c && !c.hidden) c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 280);
    }
  }
  function clearPart(instant) {
    selPart = null;
    cardEl.innerHTML = `<b>Выбери деталь</b><span>Нажми на оранжевую точку на модели или на название узла — покажу, что это и зачем.</span>`;
    partsEl.querySelectorAll('.alp-part').forEach((b) => b.classList.toggle('on', !b.dataset.k));
    $('#alpAgain', root).disabled = true;
    const ctlEl = $('#alpCtl', root); ctlEl.innerHTML = ''; ctlEl.hidden = true;
    const h = home(); setCam(h.pos, h.target, !!instant);
  }
  function syncActs() {
    $('#alpExplode', root).classList.toggle('on', explodeTo > 0);
    $('#alpSpin', root).classList.toggle('on', spinning);
  }

  // смена аппарата
  MODELS.forEach((m, i) => {
    const b = document.createElement('button'); b.type = 'button';
    b.innerHTML = `<span>${m.icon}</span><span class="lm-l">${m.label}</span><span class="lm-s">${m.short}</span>`;
    b.onclick = () => buildModel(i);
    modesEl.append(b);
  });
  buildModel(0);

  // управление видом
  $('#alpStage', root).querySelectorAll('.alp-nav button').forEach((b) => {
    b.onclick = () => {
      const v = b.dataset.v;
      const off = new THREE.Vector3().subVectors(camera.position, controls.target);
      if (v === 'l' || v === 'r') {
        const a = (v === 'l' ? 1 : -1) * .42;
        const m = new THREE.Matrix4().makeRotationY(a);
        off.applyMatrix4(m); setCam(controls.target.clone().add(off), controls.target.clone(), false);
      } else if (v === '+' || v === '-') {
        off.multiplyScalar(v === '+' ? .78 : 1.28);
        setCam(controls.target.clone().add(off), controls.target.clone(), false);
      } else if (v === 'h') { clearPart(false); }
    };
  });
  $('#alpExplode', root).onclick = () => { explodeTo = explodeTo > 0 ? 0 : 1; syncActs(); };
  $('#alpAgain', root).onclick = () => {
    if (!selPart) return;
    const key = selPart.key;
    built.anim?.(0, 0, '');
    built.anim?.(0, 0, key);
  };
  $('#alpSpin', root).onclick = () => { spinning = !spinning; controls.autoRotate = spinning; controls.autoRotateSpeed = .9; syncActs(); };
  $('#alpReset', root).onclick = () => { explodeTo = 0; spinning = false; controls.autoRotate = false; syncActs(); clearPart(true); };

  // размеры и отрисовка
  let wasPortrait = null;
  function fit() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(w, h, false);
    const ar = w / h;
    // на вертикальном экране телефона расширяем угол, чтобы аппарат влезал целиком
    camera.fov = ar < 1 ? Math.min(50, 34 / Math.max(.68, ar)) : 34;
    camera.aspect = ar; camera.updateProjectionMatrix();
    // при смене ориентации (или первом расчёте) кадрируем модель заново
    const portrait = ar < 1;
    if (portrait !== wasPortrait) { wasPortrait = portrait; if (built) { const hh = home(); setCam(hh.pos, hh.target, true); } }
  }
  const ro = new ResizeObserver(fit); ro.observe(stage); fit();
  // подсказка не должна мешать: на телефоне она тихо уходит через несколько секунд
  setTimeout(() => { const h = $('#alpHint', root); if (h && !hintOff) h.classList.add('off'); }, 7000);

  const clock = new THREE.Clock();
  const v3 = new THREE.Vector3();
  let raf = 0;
  function frame() {
    if (!root.isConnected) { cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); renderer.dispose(); return; }
    const dt = Math.min(.05, clock.getDelta()); t += dt;
    // камера к цели
    if (camT < 1) {
      camT = Math.min(1, camT + dt / .55); const k = ease(camT);
      camera.position.lerpVectors(camFrom, camTo, k);
      controls.target.lerpVectors(tgtFrom, tgtTo, k);
    }
    // разборка
    if (Math.abs(exploded - explodeTo) > .002) {
      exploded += (explodeTo - exploded) * Math.min(1, dt * 4);
      for (const p of built.parts) {
        if (!p.obj || !p.dir) continue;
        if (!p.base) p.base = p.obj.position.clone();
        p.shift = p.dir.clone().multiplyScalar(exploded * .34);
        p.obj.position.copy(p.base).add(p.shift);
      }
    }
    built.anim?.(t, dt, selPart ? selPart.key : '', st);
    controls.update();
    renderer.render(scene, camera);
    // точки
    const w = stage.clientWidth, h = stage.clientHeight;
    for (const s of spots) {
      v3.copy(s.p.at);
      if (s.p.shift) v3.add(s.p.shift);
      built.group.localToWorld(v3);
      const d = v3.distanceTo(camera.position);
      v3.project(camera);
      const x = (v3.x * .5 + .5) * w, y = (-v3.y * .5 + .5) * h;
      const vis = v3.z < 1 && x > 6 && x < w - 6 && y > 6 && y < h - 6;
      s.el.style.transform = `translate(${f2(x)}px,${f2(y)}px)`;
      s.el.style.opacity = vis ? (s.p === selPart ? 1 : .92) : 0;
      s.el.style.pointerEvents = vis ? 'auto' : 'none';
      s.el.classList.toggle('on', s.p === selPart);
      s.el.style.setProperty('--d', String(Math.round(d)));
    }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  fit();
}

/* ================= стили ================= */
const CSS = `
.alp{--red:#7a2e1e;--paper:#fffaf0;font-family:"PT Serif",Georgia,serif;color:#3a2313}
.alp-head{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap;margin-bottom:10px}
.alp-kick{font:700 10px Arial,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--red)}
.alp h2{font:700 26px/1.05 "Cormorant Garamond",Georgia,serif;margin:2px 0 4px}
.alp-title p{margin:0;font-size:13px;color:#5b3d24;max-width:560px}
.alp-modes{display:flex;gap:6px;flex-wrap:wrap}
.alp-modes button{display:flex;align-items:center;gap:6px;font:700 12.5px "PT Serif",serif;color:var(--red);background:rgba(255,250,238,.75);border:1.5px solid rgba(122,46,30,.5);border-radius:999px;padding:7px 13px;cursor:pointer}
.alp-modes button span{font-size:15px}
.alp-modes button.on{background:var(--red);color:#f7ecd8;border-color:var(--red)}
.alp-modes .lm-s{display:none}
.alp-stage{position:relative;width:100%;height:clamp(320px,46vh,520px);border-radius:14px;overflow:hidden;background:radial-gradient(120% 90% at 50% 12%,#f7f1e2 0%,#e8dfc9 58%,#d6cbb1 100%);border:1px solid rgba(122,46,30,.18);box-shadow:inset 0 2px 18px rgba(90,60,30,.14)}
.alp-stage canvas{display:block;width:100%;height:100%}
.alp-spots{position:absolute;inset:0;pointer-events:none}
.alp-spot{position:absolute;left:0;top:0;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:3px;background:none;border:0;padding:0;cursor:pointer;pointer-events:auto;transition:opacity .18s;will-change:transform;z-index:2}
.alp-spot i{width:15px;height:15px;border-radius:50%;background:#e0661b;border:2px solid #fff6e6;box-shadow:0 0 0 3px rgba(224,102,27,.32),0 2px 6px rgba(60,25,5,.35);display:block;transition:transform .15s}
.alp-spot:hover i{transform:scale(1.18)}
.alp-spot b{font:700 10.5px "PT Serif",serif;color:#5a3414;background:rgba(255,250,238,.94);border:1px solid rgba(122,46,30,.3);border-radius:5px;padding:2px 6px;white-space:nowrap;opacity:0;transform:translateY(-2px);transition:opacity .15s}
.alp-spot:hover b,.alp-spot.on b{opacity:1}
.alp-spot.on i{background:#c9a227;box-shadow:0 0 0 4px rgba(201,162,39,.35),0 2px 8px rgba(60,25,5,.4)}
.alp-nav{position:absolute;right:8px;top:50%;transform:translateY(-50%);display:grid;gap:5px;z-index:3}
.alp-nav button{width:32px;height:32px;border-radius:8px;border:1.5px solid rgba(122,46,30,.55);background:rgba(255,250,238,.9);color:var(--red);font:700 15px Arial;cursor:pointer;line-height:1}
.alp-nav button:hover{background:#fff}
.alp-hint{position:absolute;left:10px;bottom:8px;font-size:11.5px;color:#5b3d24;background:rgba(255,250,238,.9);border:1px solid rgba(122,46,30,.24);border-radius:6px;padding:4px 10px;white-space:nowrap;transition:opacity .3s}
.alp-hint.off{opacity:0}
.alp-parts{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 0}
.alp-part{font:700 12px "PT Serif",serif;color:var(--red);background:rgba(255,250,238,.7);border:1.5px solid rgba(122,46,30,.45);border-radius:6px;padding:6px 11px;cursor:pointer;line-height:1.1}
.alp-part.on{background:var(--red);color:#f7ecd8;border-color:var(--red)}
.alp-deck{display:flex;gap:10px;align-items:stretch;margin-top:10px;flex-wrap:wrap}
.alp-card{flex:1 1 320px;min-width:0;border:1px solid rgba(122,46,30,.22);border-radius:10px;background:rgba(255,250,238,.6);padding:9px 12px;font-size:13.5px;line-height:1.5}
.alp-card b{display:block;font-size:15px;margin-bottom:2px}
.alp-card .alp-demo{display:block;margin-top:6px;font:700 11px Arial,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#2f6f4a}
.alp-ctl{margin-top:8px;border:1px solid rgba(122,46,30,.22);border-radius:10px;background:rgba(255,250,238,.6);padding:8px 12px}
.alp-row{display:flex;align-items:center;gap:10px;padding:4px 0;flex-wrap:wrap}
.alp-lab{flex:0 0 auto;font-size:13px;color:#6e4b2c;min-width:120px}
.alp-row input[type=range]{flex:1 1 160px;min-width:120px;accent-color:#9a3a1b;height:22px}
.alp-val{flex:0 0 auto;min-width:44px;text-align:right;font:700 13px "PT Serif",serif;color:#7a2e1e}
.alp-sw{font:700 12.5px "PT Serif",serif;color:#7a2e1e;background:rgba(255,250,238,.85);border:1.5px solid #7a2e1e;border-radius:6px;padding:6px 12px;cursor:pointer}
.alp-sw.on{background:#7a2e1e;color:#f7ecd8}
.alp-out{margin:6px 0 0;font-size:12.5px;line-height:1.45;color:#5b3d24;border-top:1px dashed rgba(122,46,30,.24);padding-top:6px}
@media(max-width:640px){.alp-lab{min-width:96px;font-size:12px}.alp-out{font-size:12px}}
.alp-acts button:disabled{opacity:.4;cursor:default}
.alp-acts{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.alp-acts button{font:700 12.5px "PT Serif",serif;color:var(--red);background:rgba(255,250,238,.8);border:1.5px solid var(--red);border-radius:6px;padding:8px 13px;cursor:pointer;min-height:34px}
.alp-acts button.on{background:var(--red);color:#f7ecd8}
@media(max-width:640px){
  .alp h2{font-size:21px;line-height:1.08}
  .alp-title p{font-size:12px}
  .alp-modes{width:100%}
  .alp-modes button{flex:1 1 0;justify-content:center;font-size:11.5px;padding:8px 6px;gap:4px}
  .alp-modes .lm-l{display:none}
  .alp-modes .lm-s{display:inline}
  .alp-stage{height:clamp(300px,50vh,470px);border-radius:12px}
  .alp-spot{padding:13px;margin:-13px}
  .alp-spot i{width:17px;height:17px}
  .alp-spot b{display:none}
  .alp-nav{right:6px;gap:6px}
  .alp-nav button{width:34px;height:34px;font-size:14px}
  .alp-hint{left:8px;bottom:8px;font-size:10px;padding:3px 7px;max-width:66%;white-space:normal;line-height:1.3}
  .alp-parts{gap:5px}
  .alp-part{font-size:11.5px;padding:7px 9px}
  .alp-card{font-size:12.5px;padding:9px 10px}
  .alp-acts{display:grid;grid-template-columns:1fr 1fr;gap:6px;width:100%;margin-top:8px}
  .alp-acts button{padding:9px 6px;font-size:12px}
  .alp-ctl{padding:8px 10px}
  .alp-row{gap:6px 8px}
  .alp-lab{flex:1 1 100%;min-width:0;font-size:12px}
  .alp-row input[type=range]{flex:1 1 auto;min-width:0;height:26px}
  .alp-val{min-width:40px}
  .alp-out{font-size:12px}
}
`;
if (typeof document !== 'undefined' && !document.getElementById('alp-css')) {
  const s = document.createElement('style'); s.id = 'alp-css'; s.textContent = CSS; document.head.append(s);
}
