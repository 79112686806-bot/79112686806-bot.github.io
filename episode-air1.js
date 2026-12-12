// Живая 3D-серия «Летательные аппараты · Серия 1: почему птицы летают».
// Плеер без видео: сцены рисуются three.js в браузере, вопросы — голосом (SpeechRecognition),
// ответы уходят в episode_answers (episode = 'air1'), как у обычных серий.
// Монтаж: МОНТАЖ.mount(el, { sb, lessonId, onAnswer }) → { destroy }.
import * as THREE from 'three';

const $ = (s, r = document) => r.querySelector(s);
const f1 = (n) => Math.round(n * 10) / 10;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

/* ================= маленькие текстуры ================= */
function cvs(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(c, rx = 1, ry = 1) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
  return t;
}
function grassCanvas() {
  const s = 1024, c = cvs(s, s), g = c.getContext('2d'), r = (() => { let x = 7; return () => ((x = (x * 16807) % 2147483647) - 1) / 2147483646; })();
  g.fillStyle = '#7d9a4c'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 220; i++) {
    const x = r() * s, y = r() * s, rad = 20 + r() * 120;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, r() > .5 ? 'rgba(140,160,80,.25)' : 'rgba(70,95,45,.25)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  for (let i = 0; i < 22000; i++) {
    const x = r() * s, y = r() * s, len = 3 + r() * 9;
    g.strokeStyle = r() > .6 ? 'rgba(170,180,100,.35)' : 'rgba(80,110,50,.35)';
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 4, y - len); g.stroke();
  }
  return c;
}
function skyCanvas() {
  const w = 1024, h = 512, c = cvs(w, h), g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, '#5f93c8'); grd.addColorStop(.45, '#a8cbe4'); grd.addColorStop(.56, '#e4ecdf');
  grd.addColorStop(.62, '#cdd7b6'); grd.addColorStop(1, '#7d8f5c');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  const sun = g.createRadialGradient(w * .74, h * .26, 6, w * .74, h * .26, w * .3);
  sun.addColorStop(0, 'rgba(255,250,235,1)'); sun.addColorStop(.3, 'rgba(255,244,214,.5)'); sun.addColorStop(1, 'rgba(255,240,210,0)');
  g.fillStyle = sun; g.fillRect(0, 0, w, h);
  const rr = (() => { let x = 11; return () => ((x = (x * 16807) % 2147483647) - 1) / 2147483646; })();
  for (let i = 0; i < 16; i++) {
    const x = rr() * w, y = h * (.3 + rr() * .12), rad = 40 + rr() * 90;
    const cl = g.createRadialGradient(x, y, 0, x, y, rad);
    cl.addColorStop(0, 'rgba(255,255,255,.5)'); cl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = cl; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  return c;
}
function paperCanvas() {
  const s = 256, c = cvs(s, s), g = c.getContext('2d');
  g.fillStyle = '#f6f1e2'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(160,140,110,${Math.random() * .06})`; g.fillRect(Math.random() * s, Math.random() * s, 2, 2); }
  return c;
}
function pageCanvas() {
  const w = 512, h = 640, c = cvs(w, h), g = c.getContext('2d');
  g.fillStyle = '#fbf6e6'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(120,100,70,.18)'; g.lineWidth = 1;
  for (let y = 120; y < h - 40; y += 34) { g.beginPath(); g.moveTo(40, y); g.lineTo(w - 30, y); g.stroke(); }
  g.fillStyle = '#7a2e1e'; g.font = 'bold 26px Georgia'; g.fillText('ДНЕВНИК ИНЖЕНЕРА', 40, 60);
  g.fillStyle = '#4a2c14'; g.font = '18px Georgia';
  const lines = ['Дата: 12 декабря', 'Условия: тихая комната', 'Что менял: форму крыла', 'Что измерил: 5,6 м', 'Вывод: площадь важна'];
  lines.forEach((s, i) => g.fillText(s, 44, 120 + i * 34));
  g.strokeStyle = '#9a3a1b'; g.lineWidth = 2; g.beginPath(); g.moveTo(40, 190); g.lineTo(300, 190); g.stroke();
  return c;
}

/* ================= сцена ================= */
function buildRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1.7, .1, 400);
  // небо и земля
  scene.background = new THREE.Color(0x9fc4e3);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshStandardMaterial({ map: tex(grassCanvas(), 60, 60), roughness: .96, metalness: 0 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const sun = new THREE.DirectionalLight(0xfff4e0, 3.4); sun.position.set(6, 12, 7); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0005; sun.shadow.normalBias = .02;
  const sc = sun.shadow.camera; sc.left = -12; sc.right = 12; sc.top = 12; sc.bottom = -12; sc.near = .5; sc.far = 60;
  scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight(0xfff4e2, 0x6e7a4a, .85));
  const rim = new THREE.DirectionalLight(0xcfe2ee, .8); rim.position.set(-8, 4, -7); scene.add(rim);
  const envTex = tex(skyCanvas()); envTex.flipY = false; envTex.mapping = THREE.EquirectangularReflectionMapping;
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(envTex).texture; pm.dispose();
  scene.environmentIntensity = .7;
  return { renderer, scene, camera, sun };
}

/* ================= модели ================= */
function MAT() {
  const std = (o) => new THREE.MeshStandardMaterial(o);
  return {
    paper: std({ map: tex(paperCanvas()), roughness: .92, metalness: .02, side: THREE.DoubleSide }),
    paperW: std({ map: tex(paperCanvas()), color: 0xffffff, roughness: .9, side: THREE.DoubleSide }),
    page: std({ map: tex(pageCanvas()), roughness: .9, side: THREE.DoubleSide }),
    wood: std({ color: 0x9a6a3a, roughness: .8 }),
    dark: std({ color: 0x2b2f33, roughness: .6 }),
    steel: std({ color: 0xa8b0b6, roughness: .4, metalness: .8 }),
    bird: std({ color: 0x6b4a2a, roughness: .7 }),
    birdLight: std({ color: 0x7d6446, roughness: .75 }),
    red: std({ color: 0xa8371f, roughness: .5 }),
    green: std({ color: 0x2f8f4a, roughness: .5 }),
    gold: std({ color: 0xc9a227, roughness: .4, metalness: .4 }),
    glass: std({ color: 0x9fc3d6, roughness: .15, metalness: .2 }),
    wing: std({ color: 0xf2ecd8, roughness: .55, metalness: .05 }),
  };
}
function mesh(geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; }
function arrowTag(color, len = .6) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .9, depthWrite: false });
  const g = new THREE.Group();
  const sh = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, len, 8), mat); sh.position.y = len / 2; g.add(sh);
  const hd = new THREE.Mesh(new THREE.ConeGeometry(.07, .18, 10), mat); hd.position.y = len + .09; g.add(hd);
  return g;
}
function flowDots(n, color, r = .03) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .55, depthWrite: false });
  const g = new THREE.Group(); const geo = new THREE.SphereGeometry(r, 8, 6);
  for (let i = 0; i < n; i++) g.add(new THREE.Mesh(geo, mat));
  return g;
}

/* ---- птица ---- */
function bird(M) {
  const g = new THREE.Group();
  const body = mesh(new THREE.SphereGeometry(.16, 20, 14), M.bird, 0, 0, 0); body.scale.set(2.1, .8, .8); g.add(body);
  const head = mesh(new THREE.SphereGeometry(.09, 16, 12), M.bird, .3, .05, 0); g.add(head);
  g.add(mesh(new THREE.ConeGeometry(.035, .16, 10).rotateZ(-Math.PI / 2), M.gold, .4, .05, 0));
  const tail = mesh(new THREE.ConeGeometry(.13, .34, 4).rotateZ(Math.PI / 2), M.bird, -.4, 0, 0); tail.scale.set(1, .3, 1); g.add(tail);
  const wings = [];
  for (const s of [-1, 1]) {
    const geo = new THREE.BufferGeometry();
    const pts = [.2, 0, 0, -.16, 0, 0, .1, .06, s * 1.25, -.2, .02, s * 1.1];
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    geo.setIndex([0, 1, 2, 1, 3, 2]); geo.computeVertexNormals();
    const wm = new THREE.MeshStandardMaterial({ color: 0x8a6c48, roughness: .75, side: THREE.DoubleSide }); const w = new THREE.Mesh(geo, wm); w.castShadow = true; g.add(w); wings.push(w);
  }
  g.userData.wings = wings;
  return g;
}

/* ---- объекты опыта ---- */
function sheet(M) { const g = new THREE.Group(); g.add(mesh(new THREE.BoxGeometry(.34, .006, .24), M.paper)); return g; }
function ball(M) {
  const geo = new THREE.IcosahedronGeometry(.09, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 1 + (Math.sin(i * 12.9) * .5 + .5) * .22; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  geo.computeVertexNormals();
  return mesh(geo, M.paper);
}
function dart(M, scale = 1) {
  const g = new THREE.Group();
  const shape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(-.34, .16), new THREE.Vector2(-.26, 0), new THREE.Vector2(-.34, -.16)]);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: .012, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
  g.add(mesh(geo, M.paperW));
  g.add(mesh(new THREE.BoxGeometry(.2, .04, .04), M.paperW, -.1, .02, 0));
  g.scale.setScalar(scale);
  return g;
}
function profile(M) {
  const shape = new THREE.Shape([new THREE.Vector2(-.5, 0), new THREE.Vector2(-.3, .11), new THREE.Vector2(.1, .14), new THREE.Vector2(.5, .01), new THREE.Vector2(.1, -.02), new THREE.Vector2(-.3, -.03)]);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: .5, bevelEnabled: true, bevelSize: .01, bevelThickness: .01, bevelSegments: 2 });
  geo.translate(0, 0, -.25);
  return mesh(geo, M.wing);
}
function notebook(M) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(1.2, 1.5, .06), M.page, 0, 0, 0));
  g.add(mesh(new THREE.BoxGeometry(1.26, 1.56, .03), M.wood, 0, 0, -.05));
  g.rotation.x = -.25;
  return g;
}

/* ================= сцены ================= */
// каждая: build(M) → { g, update(t, dt), cam: {pos, target} }
function scIntro(M) {
  const g = new THREE.Group();
  const b = bird(M); b.position.set(-2, 3.4, 0); g.add(b);
  const b2 = bird(M); b2.scale.setScalar(.6); b2.position.set(-4.5, 4.4, -2); g.add(b2);
  return {
    g, cam: { pos: [2.0, 2.0, 6.0], target: [-1.2, 3.6, 0] },
    update(t) {
      b.position.x = -2 + ((t * .5) % 1) * .2;
      b.position.y = 3.3 + Math.sin(t * 1.4) * .12;
      b.rotation.z = Math.sin(t * 1.4) * .06; b.rotation.y = -.1;
      b2.position.x = -4.5 + ((t * .4) % 1) * .2;
      b2.position.y = 4.4 + Math.sin(t * 1.1 + 1) * .14;
    },
  };
}
function scDrops(M) {
  const g = new THREE.Group();
  // тумба, с которой бросаем
  g.add(mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), M.wood, 0, .55, 0));
  const sc = 2.4;
  const objs = [
    { o: sheet(M), x: -1.5, t0: 0, s: sc },
    { o: ball(M), x: 0, t0: 1.0, s: sc },
    { o: dart(M), x: 1.5, t0: 2.0, s: sc },
  ];
  for (const it of objs) { it.o.scale.setScalar(it.s); it.o.position.set(it.x, 2.9, 0); g.add(it.o); }
  return {
    g, cam: { pos: [-1.1, 1.85, 4.7], target: [0, 1.45, 0] },
    update(t) {
      for (const it of objs) {
        const lt = Math.max(0, t - it.t0);
        const fall = Math.min(1, lt / 2.4);
        const y = 2.9 - fall * 2.5;
        it.o.position.y = Math.max(.55, y);
        if (it.o === objs[0].o) { it.o.rotation.z = Math.sin(lt * 9) * .5; it.o.rotation.x = Math.sin(lt * 7) * .3; }
        else if (it.o === objs[1].o) { it.o.rotation.x += .02; it.o.rotation.z += .03; }
        else { it.o.rotation.z = -.15 + Math.sin(lt * 3) * .05; it.o.position.x = it.x + Math.min(lt, 1.6) * .45; }
      }
    },
  };
}
function scCompare(M) {
  const g = new THREE.Group();
  const s = sheet(M); s.position.set(-.9, 1.6, 0); s.rotation.x = -1.2; g.add(s);
  const b = ball(M); b.position.set(.9, 1.6, 0); g.add(b);
  const flow = flowDots(26, 0xffffff, .025); g.add(flow);
  const arrows = [arrowTag(0x2f8f4a, .7), arrowTag(0xb8432a, .7)];
  arrows[0].position.set(-.9, 2.3, 0); arrows[1].position.set(-.9, .7, 0); arrows[1].rotation.z = Math.PI;
  const arrows2 = [arrowTag(0x2f8f4a, .7), arrowTag(0xb8432a, .7)];
  arrows2[0].position.set(.9, 2.3, 0); arrows2[1].position.set(.9, .7, 0); arrows2[1].rotation.z = Math.PI;
  arrows.forEach((a) => g.add(a)); arrows2.forEach((a) => g.add(a));
  return {
    g, cam: { pos: [0, 1.55, 3.4], target: [0, 1.5, 0] },
    update(t) {
      const n = flow.children.length;
      flow.children.forEach((m, i) => {
        const k = ((t * .5 + i / n) % 1);
        m.position.set(-2.2 + k * 4.4, 1.6 + Math.sin(k * 6.28 + i) * .35, .35);
        m.scale.setScalar(.6 + .8 * Math.sin(k * Math.PI));
      });
      s.rotation.z = Math.sin(t * 2) * .06;
      b.rotation.y = t * .6;
    },
  };
}
function scBirdForces(M) {
  const g = new THREE.Group();
  const b = bird(M); b.scale.setScalar(1.7); b.position.set(0, 2.6, 0); b.rotation.y = -.2; g.add(b);
  const up = arrowTag(0x2f8f4a, 1.0); up.position.set(0, 3.0, 0); g.add(up);
  const down = arrowTag(0xb8432a, .8); down.position.set(0, 2.1, 0); down.rotation.z = Math.PI; g.add(down);
  const fwd = arrowTag(0xc9a227, .9); fwd.position.set(.3, 2.6, 0); fwd.rotation.z = -Math.PI / 2; g.add(fwd);
  const back = arrowTag(0x8299a6, .7); back.position.set(-.4, 2.6, 0); back.rotation.z = Math.PI / 2; g.add(back);
  return {
    g, cam: { pos: [0, 2.05, 4.1], target: [0, 3.0, 0] },
    update(t) {
      b.position.y = 2.6 + Math.sin(t * 1.6) * .06;
      const k = .8 + .2 * Math.sin(t * 2.2);
      up.scale.setScalar(k); down.scale.setScalar(1.05 - k * .2);
      fwd.scale.setScalar(1); back.scale.setScalar(.9);
    },
  };
}
function scWing(M) {
  const g = new THREE.Group();
  const p = profile(M); p.scale.setScalar(1.7); p.position.set(0, 1.9, 0); g.add(p);
  const flow = flowDots(22, 0x9fd3ee, .028); g.add(flow);
  const lift = [arrowTag(0x2f8f4a, .9), arrowTag(0x2f8f4a, .9)];
  lift[0].position.set(-.25, 2.55, 0); lift[1].position.set(.25, 2.55, 0);
  lift.forEach((a) => g.add(a));
  return {
    g, cam: { pos: [0, 1.95, 3.2], target: [0, 1.95, 0] },
    update(t) {
      const n = flow.children.length;
      flow.children.forEach((m, i) => {
        const k = ((t * .45 + i / n) % 1);
        const x = -2.4 + k * 4.8, h = Math.abs(x) < .55 ? .16 : .02;
        m.position.set(x, 1.9 + Math.sin(k * 6.28) * .02 + (x < 0 ? h : 0), .1);
        m.scale.setScalar(.6 + .7 * Math.sin(k * Math.PI));
      });
      const k2 = .85 + .15 * Math.sin(t * 2);
      lift.forEach((a) => a.scale.setScalar(k2));
    },
  };
}
function scDiary(M) {
  const g = new THREE.Group();
  const nb = notebook(M); nb.position.set(0, 2.0, 0); g.add(nb);
  const pen = mesh(new THREE.CylinderGeometry(.02, .03, .6, 10), M.dark, .7, 1.55, .1); pen.rotation.z = -.5; g.add(pen);
  return {
    g, cam: { pos: [0, 2.2, 4.2], target: [0, 2.0, 0] },
    update(t) { nb.rotation.y = Math.sin(t * .5) * .12; pen.position.z = .1 + Math.sin(t * 1.5) * .05; },
  };
}
function scLaunches(M) {
  const g = new THREE.Group();
  const darts = [dart(M), dart(M), dart(M)];
  darts.forEach((d, i) => { d.position.set(-2.4, .55 + i * .5, -.5 + i * .5); g.add(d); });
  const tape = mesh(new THREE.BoxGeometry(6, .02, .5), M.wood, 0, .02, .2); g.add(tape);
  const flags = [];
  return {
    g, cam: { pos: [-.6, 1.6, 5.4], target: [.6, 1.0, 0] },
    update(t) {
      const k = (t % 6) / 6;
      darts.forEach((d, i) => {
        const ph = Math.max(0, k - i * .18);
        const fly = Math.min(1, ph / .55);
        d.position.set(-2.4 + fly * (3 + i * 1.2), .55 + i * .5 + Math.sin(fly * Math.PI) * (.9 + i * .1) - fly * .4, -.5 + i * .5);
        d.rotation.z = -.1 + Math.sin(fly * 6) * .04;
      });
    },
  };
}
function scRecap(M) {
  const g = new THREE.Group();
  const d = dart(M, 1.4); d.position.set(0, 2.2, 0); g.add(d);
  const up = arrowTag(0x2f8f4a, .9); up.position.set(0, 2.7, 0);
  const down = arrowTag(0xb8432a, .7); down.position.set(0, 1.8, 0); down.rotation.z = Math.PI;
  const fwd = arrowTag(0xc9a227, .8); fwd.position.set(.5, 2.2, 0); fwd.rotation.z = -Math.PI / 2;
  const back = arrowTag(0x8299a6, .6); back.position.set(-.5, 2.2, 0); back.rotation.z = Math.PI / 2;
  [up, down, fwd, back].forEach((a) => g.add(a));
  return { g, cam: { pos: [.8, 2.4, 5.0], target: [0, 2.2, 0] }, update(t) { d.rotation.y = Math.sin(t * .6) * .3; } };
}

/* ================= сценарий ================= */
const STEPS = [
  { id: 'intro', scene: 'intro', dur: 22, title: 'Почему птицы летают?', say: 'Серия первая. Почему птицы летают? Сегодня мы будем не гадать, а наблюдать: как падает лист, как летит самолётик и почему птица держится в воздухе.' },
  { id: 'drops', scene: 'drops', dur: 40, title: 'Три падения', say: 'Возьми лист бумаги, скомкай второй лист в шарик и сложи третий в самолётик. Брось все три с одной высоты. Лист падает медленно и качается, шарик — быстро и прямо, а самолётик улетает вперёд.' },
  { id: 'compare', scene: 'compare', dur: 42, title: 'Площадь и сопротивление', say: 'Всё дело в площади и форме. У листа большая площадь, воздух упирается в него и тормозит падение. У шарика площадь маленькая — он падает почти как камень. А самолётик подставляет воздуху крыло и летит вперёд.' },
  { id: 'birdforce', scene: 'birdforce', dur: 40, title: 'Четыре силы', say: 'На любой летящий предмет действуют четыре силы. Вниз тянет вес, вверх поднимает подъёмная сила, вперёд толкает тяга, назад тянет сопротивление воздуха. Птица машет крыльями — и сама создаёт и подъёмную силу, и тягу.' },
  { id: 'wing', scene: 'wing', dur: 40, title: 'Крыло — это профиль', say: 'Посмотри на разрез крыла. Воздух над выпуклой частью проходит быстрее, давление там меньше — и крыло тянет вверх. Это и есть подъёмная сила. Чем больше скорость и площадь, тем она больше.' },
  { id: 'q1', kind: 'question', q: 'Как ты думаешь, почему лист бумаги падает медленнее, чем скомканный шарик?', options: ['У листа больше площадь — воздух сильнее тормозит', 'Шарик тяжелее, поэтому падает быстрее', 'Лист легче, его сдувает ветром'], tag: 'area' },
  { id: 'diary', scene: 'diary', dur: 40, title: 'Инженерный дневник', say: 'Настоящий инженер всё записывает. Дата, условия, что менял, что измерил и какой вывод. Пять строк — и опыт уже не потеряется. В конце курса по записям можно собрать целый проект.' },
  { id: 'launches', scene: 'launches', dur: 45, title: 'Три запуска', say: 'Сложи три планера с разной формой крыла и запусти каждый с одной высоты три раза. Каждый раз дальность немного другая — это не ошибка, а разброс измерений. Запиши все три значения и возьми среднее.' },
  { id: 'q2', kind: 'question', q: 'Планер улетел на 5,4 м, 5,7 м и 5,6 м. Что записать в дневник как результат?', options: ['Среднее: около 5,6 м', 'Лучший результат: 5,7 м', 'Только первое измерение'], tag: 'mean' },
  { id: 'recap', scene: 'recap', dur: 38, title: 'Итог', say: 'Итак: на всё, что летит, действуют четыре силы. Крыло создаёт подъёмную силу, а форма и площадь решают, как быстро предмет теряет высоту. В следующем модуле проверим, почему воздушный шар легче воздуха.' },
  { id: 'q3', kind: 'question', q: 'Где в обычной жизни ты замечал сопротивление воздуха?', options: ['Когда высовываешь руку из окна машины', 'Когда бежишь против ветра', 'Когда раскрываешь зонт'], tag: 'life' },
  { id: 'outro', scene: 'intro', dur: 24, title: 'Попробуй сам', say: 'А теперь твоя очередь. Возьми три листа, сделай лист, шарик и самолётик — и проверь, кто упадёт быстрее. Запиши в дневник. До встречи в следующей серии!' },
];

const VOICE_STEPS = STEPS.filter((s) => s.say);

/* ================= плеер ================= */
export function mount(root, opts = {}) {
  const total = STEPS.reduce((a, s) => a + (s.dur || 0), 0);
  root.innerHTML = `<div class="ea">
    <div class="ea-stage"><canvas id="eaCanvas"></canvas>
      <div class="ea-top"><span class="ea-kick">Серия 1 · Летательные аппараты</span><h2 id="eaTitle"></h2></div>
      <div class="ea-sub" id="eaSub"></div>
      <div class="ea-ctrls">
        <button type="button" id="eaPlay" aria-label="Пауза">❚❚</button>
        <div class="ea-prog"><i id="eaBar"></i></div>
        <span class="ea-time" id="eaTime">0:00</span>
        <button type="button" id="eaSound" class="on" aria-label="Звук">🔊</button>
        <button type="button" id="eaNext" aria-label="Дальше">Дальше →</button>
      </div>
      <div class="ea-q" id="eaQ" hidden></div>
    </div>
  </div>
  <style>
    .ea{font-family:"PT Serif",Georgia,serif;color:#3a2313}
    .ea-stage{position:relative;width:100%;height:clamp(360px,62vh,640px);border-radius:14px;overflow:hidden;background:#9dbbd6;box-shadow:inset 0 2px 18px rgba(40,30,10,.25)}
    .ea-stage canvas{display:block;width:100%;height:100%}
    .ea-top{position:absolute;left:0;right:0;top:0;padding:14px 16px;background:linear-gradient(180deg,rgba(30,20,10,.22),rgba(30,20,10,0));color:#fff8ea;pointer-events:none}
    .ea-kick{font:700 10px Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;opacity:.85}
    .ea-top h2{margin:2px 0 0;font:700 clamp(18px,2.6vw,28px)/1.1 "Cormorant Garamond",Georgia,serif;text-shadow:0 2px 10px rgba(0,0,0,.4)}
    .ea-sub{position:absolute;left:0;right:0;bottom:64px;padding:0 16px;display:flex;justify-content:center;pointer-events:none}
    .ea-sub p{margin:0;max-width:900px;background:rgba(20,14,8,.72);color:#fff8ea;border-radius:10px;padding:9px 14px;font-size:clamp(13px,1.5vw,16px);line-height:1.45}
    .ea-ctrls{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;gap:10px;padding:10px 14px;background:linear-gradient(0deg,rgba(20,14,8,.72),rgba(20,14,8,0))}
    .ea-ctrls button{border:1.5px solid rgba(255,246,230,.5);background:rgba(20,14,8,.4);color:#fff8ea;border-radius:8px;min-width:38px;height:34px;font:700 13px Arial;cursor:pointer}
    .ea-prog{flex:1;height:6px;border-radius:99px;background:rgba(255,246,230,.25);overflow:hidden}
    .ea-prog i{display:block;height:100%;width:0;background:#e0b25a}
    .ea-time{font:700 11px Arial;color:#fff8ea;opacity:.85;min-width:38px}
    .ea-q{position:absolute;inset:0;display:grid;place-items:center;padding:18px;background:rgba(24,16,8,.62)}
    .ea-q[hidden]{display:none}
    .ea-q .box{max-width:620px;width:100%;background:#fffaf0;border-radius:14px;padding:16px 18px;box-shadow:0 18px 40px rgba(0,0,0,.35)}
    .ea-q .q{font:700 18px/1.35 "Cormorant Garamond",Georgia,serif;margin:0 0 10px}
    .ea-q .opts{display:grid;gap:7px;margin:0 0 10px}
    .ea-q .opts button{text-align:left;border:1.5px solid rgba(122,46,30,.5);background:#fff;color:#7a2e1e;border-radius:8px;padding:9px 12px;font:600 13.5px "PT Serif",serif;cursor:pointer}
    .ea-q .opts button:hover{background:#fdf2dc}
    .ea-q .mic{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    .ea-q .mic button{width:46px;height:46px;border-radius:50%;border:0;background:#9a3a1b;color:#fff;font-size:20px;cursor:pointer}
    .ea-q .mic button.rec{background:#c0392b;animation:eaPulse 1s infinite}
    .ea-q .mic span{font-size:12.5px;color:#6e4b2c;flex:1;min-width:140px}
    .ea-q .heard{font-size:13px;color:#2f6f4a;margin-top:6px;min-height:18px}
    @keyframes eaPulse{50%{box-shadow:0 0 0 10px rgba(192,57,43,.25)}}
    @media(max-width:640px){.ea-stage{height:clamp(320px,58vh,520px)}.ea-sub{bottom:58px}.ea-top h2{font-size:19px}.ea-ctrls{gap:6px;padding:8px 10px}.ea-q .q{font-size:16px}.ea-q .opts button{font-size:12.5px}}
  </style>`;
  const canvas = $('#eaCanvas', root), stage = root.querySelector('.ea-stage');
  const titleEl = $('#eaTitle', root), subEl = $('#eaSub', root), barEl = $('#eaBar', root), timeEl = $('#eaTime', root);
  const playBtn = $('#eaPlay', root), soundBtn = $('#eaSound', root), nextBtn = $('#eaNext', root), qEl = $('#eaQ', root);
  const { renderer, scene, camera } = buildRenderer(canvas);
  const M = MAT();
  const SCENES = { intro: scIntro(M), drops: scDrops(M), compare: scCompare(M), birdforce: scBirdForces(M), wing: scWing(M), diary: scDiary(M), launches: scLaunches(M), recap: scRecap(M) };
  for (const k in SCENES) { SCENES[k].g.visible = false; scene.add(SCENES[k].g); }

  let step = 0, tIn = 0, playing = true, sound = true, raf = 0, last = performance.now();
  let answerRun = null;
  const answers = [];
  const runId = (crypto && crypto.randomUUID) ? crypto.randomUUID() : 'run-' + Date.now();
  const startedAt = Date.now();

  function fit() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(w, h, false);
    const ar = w / h;
    camera.aspect = ar;
    camera.fov = ar < 1 ? Math.min(52, 38 / Math.max(.7, ar)) : 38;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(fit); ro.observe(stage); fit();

  function speak(text) {
    if (!sound || !window.speechSynthesis) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ru-RU'; u.rate = 1.02; u.pitch = 1;
      const v = speechSynthesis.getVoices().find((x) => /ru/i.test(x.lang));
      if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  function stopVoice() { try { speechSynthesis.cancel(); } catch (e) {} }

  function setSub(text) {
    subEl.innerHTML = text ? `<p>${text}</p>` : '';
  }
  function placeCam(sc) {
    const c = sc.cam;
    camera.position.set(c.pos[0], c.pos[1], c.pos[2]);
    camera.userData.target = new THREE.Vector3(c.target[0], c.target[1], c.target[2]);
    camera.lookAt(camera.userData.target);
  }
  function enterStep(i, autoplay = true) {
    step = Math.max(0, Math.min(STEPS.length - 1, i));
    tIn = 0;
    const s = STEPS[step];
    titleEl.textContent = s.title || '';
    if (s.kind === 'question') { startQuestion(s); return; }
    for (const k in SCENES) SCENES[k].g.visible = false;
    const sc = SCENES[s.scene] || SCENES.intro;
    sc.g.visible = true; placeCam(sc);
    setSub(s.say);
    if (autoplay) speak(s.say);
    playing = true; playBtn.textContent = '❚❚';
  }
  function nextStep() {
    stopVoice();
    if (step >= STEPS.length - 1) { finish(); return; }
    enterStep(step + 1);
  }
  function startQuestion(s) {
    playing = false; playBtn.textContent = '▶';
    titleEl.textContent = s.q;
    setSub('');
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    qEl.hidden = false;
    qEl.innerHTML = `<div class="box"><p class="q">${s.q}</p>
      <div class="opts">${s.options.map((o, i) => `<button type="button" data-i="${i}">${o}</button>`).join('')}</div>
      <div class="mic"><button type="button" id="eaMic" aria-label="Ответить голосом">🎤</button><span id="eaMicHint">${SR ? 'Нажми и скажи свой ответ — я запишу' : 'Микрофон не поддерживается — выбери вариант или напиши'}</span></div>
      ${SR ? '' : '<input id="eaText" placeholder="Написать ответ" style="width:100%;margin-top:8px;padding:9px;border:1px solid #c9b48a;border-radius:8px;font:14px Georgia">'}
      <p class="heard" id="eaHeard"></p></div>`;
    const heardEl = $('#eaHeard', root);
    const done = (answer, via, heard) => {
      const a = { node: s.id, question: s.q, answer, via, heard: heard || null, tag: s.tag || null };
      answers.push(a);
      qEl.hidden = true; qEl.innerHTML = '';
      if (opts.onAnswer) { try { opts.onAnswer(a); } catch (e) {} }
      if (opts.sb && opts.lessonId) {
        try {
          opts.sb.from('episode_answers').insert({ lesson_id: opts.lessonId, episode: 'air1', run_id: runId, node: a.node, question: a.question, answer: a.answer, heard: a.heard, via: a.via }).then(() => {}, () => {});
        } catch (e) {}
      }
      if (step >= STEPS.length - 1) finish(); else enterStep(step + 1);
    };
    qEl.querySelectorAll('.opts button').forEach((b) => { b.onclick = () => done(b.textContent, 'button'); });
    const micBtn = $('#eaMic', root);
    let rec = null;
    if (micBtn) micBtn.onclick = () => {
      try {
        if (!rec) {
          rec = new SR(); rec.lang = 'ru-RU'; rec.interimResults = true; rec.maxAlternatives = 1;
          rec.onresult = (e) => {
            let txt = '', fin = false;
            for (let i = e.resultIndex; i < e.results.length; i++) { txt += e.results[i][0].transcript; if (e.results[i].isFinal) fin = true; }
            heardEl.textContent = '«' + txt.trim() + '»';
            if (fin && txt.trim()) { const v = txt.trim(); micBtn.classList.remove('rec'); try { rec.stop(); } catch (e2) {} setTimeout(() => done(v, 'voice', v), 500); }
          };
          rec.onerror = () => { micBtn.classList.remove('rec'); heardEl.textContent = 'Не расслышал — попробуй ещё раз или выбери вариант.'; };
          rec.onend = () => micBtn.classList.remove('rec');
        }
        micBtn.classList.add('rec'); heardEl.textContent = 'Слушаю…'; rec.start();
      } catch (e) { heardEl.textContent = 'Микрофон не сработал — выбери вариант.'; }
    };
    const txt = $('#eaText', root);
    if (txt) txt.onkeydown = (e) => { if (e.key === 'Enter' && txt.value.trim()) done(txt.value.trim(), 'text'); };
  }
  function finish() {
    playing = false; stopVoice();
    qEl.hidden = false;
    qEl.innerHTML = `<div class="box"><p class="q">Серия закончилась</p><p style="font-size:14px;line-height:1.5;margin:0 0 8px">Ты ответил на ${answers.length} ${answers.length === 1 ? 'вопрос' : 'вопроса'}. Теперь возьми три листа бумаги и проверь опыт сам — это и есть инженерный дневник.</p><button type="button" id="eaAgain" style="border:1.5px solid #7a2e1e;background:#7a2e1e;color:#f7ecd8;border-radius:8px;padding:9px 14px;font:700 13px Georgia;cursor:pointer">Посмотреть снова</button></div>`;
    $('#eaAgain', root).onclick = () => { answers.length = 0; qEl.hidden = true; enterStep(0); };
  }

  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const s = STEPS[step];
    if (playing && s.kind !== 'question') {
      tIn += dt;
      const sc = SCENES[s.scene];
      sc.update?.(tIn + (s.id === 'outro' ? 3 : 0), dt);
      if (tIn >= (s.dur || 0)) nextStep();
    } else {
      const sc = s.kind === 'question' ? null : SCENES[s.scene];
      sc?.update?.(tIn, dt);
    }
    // лёгкое покачивание камеры
    const camT = performance.now() / 1000;
    camera.position.x += Math.sin(camT * .35) * .0012;
    camera.position.y += Math.cos(camT * .29) * .0008;
    camera.lookAt(camera.userData.target || new THREE.Vector3());
    renderer.render(scene, camera);
    // прогресс
    let acc = 0;
    for (let i = 0; i < step; i++) acc += STEPS[i].dur || 0;
    const cur = acc + Math.min(tIn, s.dur || 0);
    const shown = Math.min(total, cur);
    barEl.style.width = (shown / total * 100).toFixed(1) + '%';
    timeEl.textContent = `${Math.floor(shown / 60)}:${String(Math.floor(shown % 60)).padStart(2, '0')}`;
    raf = requestAnimationFrame(frame);
  }
  // камера смотрит в точку сцены
  playBtn.onclick = () => {
    if (STEPS[step].kind === 'question') return;
    playing = !playing;
    playBtn.textContent = playing ? '❚❚' : '▶';
    if (!playing) stopVoice(); else speak(STEPS[step].say);
  };
  soundBtn.onclick = () => { sound = !sound; soundBtn.classList.toggle('on', sound); soundBtn.textContent = sound ? '🔊' : '🔇'; if (!sound) stopVoice(); };
  nextBtn.onclick = () => nextStep();

  // стартовое состояние: показываем первую сцену и ждём жеста для звука
  enterStep(0, false);
  setSub(STEPS[0].say);
  raf = requestAnimationFrame(frame);
  return {
    destroy() { cancelAnimationFrame(raf); ro.disconnect(); stopVoice(); renderer.dispose(); },
    answers,
    go: (i) => enterStep(i, false),
    total,
  };
}
