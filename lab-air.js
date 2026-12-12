// 3D-лаборатория курса «Летательные аппараты» — восемь уличных сцен по исследованиям модулей 2–9.
// Луг, небо, пусковая катапульта, рулетка по траве. three.js из /vendor/, пост-обработка: DOF, виньетка, зерно.
import * as THREE from 'three';
import { OrbitControls } from '/vendor/addons/OrbitControls.js';
import { mergeGeometries } from '/vendor/addons/utils/BufferGeometryUtils.js';

/* ================= помощники ================= */
const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const rnd = (seed) => { let s = seed || 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; };
const clamp = THREE.MathUtils.clamp;
const deg = THREE.MathUtils.degToRad;
// разброс результата, как у настоящего измерения: значение ± доля
const spread = (v, pct) => v * (1 + (Math.random() * 2 - 1) * pct);
const num = (v, d = 1) => v.toFixed(d).replace('.', ',');
function tex(canvas, { srgb = true, rep = [1, 1], aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep[0], rep[1]);
  t.anisotropy = aniso;
  return t;
}
function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
}
const box = (w, h, d, mat, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
const cyl = (r1, r2, h, mat, x, y, z, seg = 20) => mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat, x, y, z);
const sph = (r, mat, x, y, z, seg = 20) => mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg * .6 | 0)), mat, x, y, z);

/* ================= текстуры ================= */
function skyCanvas() {
  const w = 4096, h = 2048, c = cvs(w, h), g = c.getContext('2d'), r = rnd(101);
  const grd = g.createLinearGradient(0, 0, 0, h * .5);
  grd.addColorStop(0, '#2f6cb0');
  grd.addColorStop(.5, '#4b8ecb');
  grd.addColorStop(.76, '#6fa9d8');
  grd.addColorStop(.88, '#93c1e2');
  grd.addColorStop(.94, '#b6d5e6');
  grd.addColorStop(.975, '#dbe7e6');
  grd.addColorStop(1, '#f2e8d0');
  g.fillStyle = grd; g.fillRect(0, 0, w, h * .56);
  const sun = g.createRadialGradient(w * .82, h * .17, 10, w * .82, h * .17, w * .42);
  sun.addColorStop(0, 'rgba(255,250,232,.95)'); sun.addColorStop(.35, 'rgba(255,240,206,.45)'); sun.addColorStop(1, 'rgba(255,240,206,0)');
  g.fillStyle = sun; g.fillRect(0, 0, w, h * .56);
  for (let k = 0; k < 26; k++) {
    const cx = r() * w, cy = h * (.40 + r() * .085), rad = 40 + r() * 95;
    for (let j = 0; j < 7; j++) {
      const x = cx + (r() - .5) * rad * 2.4, y = cy + (r() - .5) * rad * .5, rr = rad * (.45 + r() * .55);
      const grd2 = g.createRadialGradient(x, y, 0, x, y, rr);
      const a = .3 + r() * .45;
      grd2.addColorStop(0, `rgba(255,253,247,${a})`);
      grd2.addColorStop(.5, `rgba(253,250,242,${a * .6})`);
      grd2.addColorStop(1, 'rgba(253,250,242,0)');
      g.fillStyle = grd2; g.beginPath(); g.arc(x, y, rr, 0, 7); g.fill();
    }
  }
  const haze = g.createLinearGradient(0, h * .488, 0, h * .5);
  haze.addColorStop(0, 'rgba(246,238,220,0)'); haze.addColorStop(1, 'rgba(246,238,220,.5)');
  g.fillStyle = haze; g.fillRect(0, h * .488, w, h * .012);
  const hill = (baseY, amp, col, seed) => {
    const rr = rnd(seed);
    g.fillStyle = col; g.beginPath(); g.moveTo(0, h * .56);
    for (let x = 0; x <= w; x += 16) {
      const y = baseY + Math.sin(x * .0021 + seed) * amp + Math.sin(x * .0072 + seed * 2) * amp * .5 + (rr() - .5) * 3;
      g.lineTo(x, y);
    }
    g.lineTo(w, h * .6); g.lineTo(0, h * .6); g.closePath(); g.fill();
  };
  hill(h * .494, 6, 'rgba(150,162,142,.9)', 3);
  const rr = rnd(17);
  for (let pass = 0; pass < 2; pass++) {
    const baseY = h * (.5 - pass * .004), col = pass ? 'rgba(72,90,64,.96)' : 'rgba(96,116,84,.85)';
    g.fillStyle = col; g.beginPath(); g.moveTo(0, h * .58);
    for (let x = 0; x <= w; x += 6) {
      const hh = 2 + rr() * (pass ? 10 : 7);
      g.lineTo(x, baseY - hh);
    }
    g.lineTo(w, h * .58); g.lineTo(0, h * .58); g.closePath(); g.fill();
  }
  const gnd = g.createLinearGradient(0, h * .56, 0, h);
  gnd.addColorStop(0, '#8a9468'); gnd.addColorStop(.3, '#5d6b40'); gnd.addColorStop(1, '#3f4a2a');
  g.fillStyle = gnd; g.fillRect(0, h * .56, w, h * .44);
  return c;
}
function grassCanvas() {
  const s = 1024, c = cvs(s, s), g = c.getContext('2d'), r = rnd(7);
  g.fillStyle = '#5f7d38'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 260; i++) {
    const x = r() * s, y = r() * s, rad = 12 + r() * 90;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    const k = r() > .5 ? '126,132,66' : '72,92,48';
    grd.addColorStop(0, `rgba(${k},${.05 + r() * .12})`); grd.addColorStop(1, `rgba(${k},0)`);
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
  }
  for (let i = 0; i < 26000; i++) {
    const x = r() * s, y = r() * s, len = 3 + r() * 11, a = -1.55 + (r() - .5) * .9;
    const t = r();
    g.strokeStyle = t > .82 ? `rgba(178,172,96,${.3 + r() * .4})` : t > .55 ? `rgba(108,134,58,${.3 + r() * .4})` : `rgba(60,84,38,${.25 + r() * .4})`;
    g.lineWidth = .8 + r() * 1.4;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
  return c;
}
function grassBumpCanvas() {
  const s = 512, c = cvs(s, s), g = c.getContext('2d'), r = rnd(19);
  g.fillStyle = '#808080'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 9000; i++) {
    g.strokeStyle = r() > .5 ? 'rgba(210,210,210,.5)' : 'rgba(50,50,50,.5)';
    g.lineWidth = 1;
    const x = r() * s, y = r() * s;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 4, y + (r() - .5) * 4); g.stroke();
  }
  return c;
}
function stripCanvas() {
  const w = 1024, h = 256, c = cvs(w, h), g = c.getContext('2d'), r = rnd(23);
  g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(126,146,74,.75)'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 16000; i++) {
    const x = r() * w, y = r() * h, len = 2 + r() * 7, a = -1.55 + (r() - .5) * .8;
    const t = r();
    g.strokeStyle = t > .8 ? `rgba(186,190,112,${.3 + r() * .4})` : t > .5 ? `rgba(132,158,74,${.3 + r() * .4})` : `rgba(92,118,52,${.3 + r() * .4})`;
    g.lineWidth = .8 + r() * 1.2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(160,176,96,${.03 + r() * .05})`; g.fillRect(r() * w, 0, 6 + r() * 30, h); }
  g.globalCompositeOperation = 'destination-in';
  const grd = g.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(.22, 'rgba(0,0,0,1)');
  grd.addColorStop(.78, 'rgba(0,0,0,1)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
  return c;
}
function paperCanvasColored(base, dark, light) {
  const s = 512, c = cvs(s, s), g = c.getContext('2d'), r = rnd(29);
  g.fillStyle = base; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 2400; i++) {
    g.strokeStyle = r() > .45 ? dark : light;
    g.globalAlpha = .05 + r() * .1;
    g.lineWidth = .5 + r();
    const x = r() * s, y = r() * s, l = 3 + r() * 18, a = r() * Math.PI;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 400; i++) { g.fillStyle = r() > .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.04)'; g.fillRect(r() * s, r() * s, 1 + r() * 2, 1); }
  return c;
}
function tapeCanvas() {
  const w = 1024, h = 128, c = cvs(w, h), g = c.getContext('2d'), r = rnd(5);
  g.fillStyle = '#e9c53c'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(255,246,190,${.03 + r() * .05})`; g.fillRect(r() * w, r() * h, 2 + r() * 14, 1); }
  g.fillStyle = 'rgba(120,92,20,.3)'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3);
  g.fillStyle = '#2a2118';
  for (let mm = 0; mm <= 1000; mm += 10) {
    const x = mm / 1000 * w;
    const big = mm % 100 === 0, mid = mm % 50 === 0;
    const hh = big ? h * .46 : mid ? h * .31 : h * .19;
    g.fillRect(x - (big ? 2.4 : 1.1), 5, big ? 4.8 : 2.2, hh);
    if (big && mm > 0) { g.font = '700 36px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(String(mm / 10), x, h * .47); }
  }
  g.font = '700 30px Arial, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('см', w * .05, h * .5);
  return c;
}
function woodCanvas() {
  const s = 512, c = cvs(s, s), g = c.getContext('2d'), r = rnd(37);
  g.fillStyle = '#b68a58'; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 340; i++) {
    const y = r() * s, amp = 1 + r() * 3, f = .006 + r() * .02;
    g.strokeStyle = r() > .5 ? `rgba(80,52,26,${.1 + r() * .2})` : `rgba(214,178,126,${.08 + r() * .16})`;
    g.lineWidth = .6 + r() * 1.6;
    g.beginPath();
    for (let x = 0; x <= s; x += 8) g.lineTo(x, y + Math.sin(x * f) * amp);
    g.stroke();
  }
  return c;
}
function metalCanvas() {
  const s = 256, c = cvs(s, s), g = c.getContext('2d'), r = rnd(31);
  const grd = g.createLinearGradient(0, 0, 0, s);
  grd.addColorStop(0, '#d6dcdf'); grd.addColorStop(.4, '#9fa9af'); grd.addColorStop(.55, '#c9d1d5'); grd.addColorStop(1, '#828c92');
  g.fillStyle = grd; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 400; i++) { g.strokeStyle = `rgba(${r() > .5 ? '255,255,255' : '60,70,76'},${.03 + r() * .1})`; g.lineWidth = .6 + r(); const y = r() * s; g.beginPath(); g.moveTo(0, y); g.lineTo(s, y + (r() - .5) * 5); g.stroke(); }
  return c;
}
function bladeCanvas() {
  const w = 128, h = 256, c = cvs(w, h), g = c.getContext('2d'), r = rnd(43);
  g.clearRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) {
    const x0 = 20 + r() * (w - 40), hh = 90 + r() * 150, bend = (r() - .5) * 50;
    const grd = g.createLinearGradient(x0, h, x0 + bend, h - hh);
    grd.addColorStop(0, '#4c6a30'); grd.addColorStop(.55, '#7d9840'); grd.addColorStop(1, '#b3c069');
    g.strokeStyle = grd; g.lineWidth = 2 + r() * 2.4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x0, h); g.quadraticCurveTo(x0 + bend * .4, h - hh * .55, x0 + bend, h - hh); g.stroke();
  }
  return c;
}
function sheetCanvas() {
  const w = 512, h = 384, c = cvs(w, h), g = c.getContext('2d'), r = rnd(13);
  g.fillStyle = '#fbf5e6'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(160,140,110,${.03 + r() * .05})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1); }
  g.strokeStyle = 'rgba(90,120,150,.14)'; g.lineWidth = 1;
  for (let y = 62; y < h - 20; y += 26) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.strokeStyle = 'rgba(58,44,30,.7)'; g.lineWidth = 2.6; g.fillStyle = 'rgba(58,44,30,.05)';
  g.save(); g.translate(112, 96);
  g.beginPath(); g.moveTo(62, 0); g.lineTo(-24, 32); g.lineTo(-24, -32); g.closePath(); g.fill(); g.stroke();
  g.restore();
  g.save(); g.translate(300, 96);
  g.beginPath(); g.moveTo(56, 0); g.lineTo(-20, 27); g.lineTo(-20, -27); g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-20, 27); g.lineTo(4, 27); g.lineTo(4, 5); g.stroke();
  g.beginPath(); g.moveTo(-20, -27); g.lineTo(4, -27); g.lineTo(4, -5); g.stroke();
  g.restore();
  g.fillStyle = 'rgba(58,44,30,.8)'; g.font = 'italic 20px "PT Serif", Georgia, serif';
  g.fillText('прямое', 214, 112); g.fillText('с загибом', 386, 112);
  return c;
}

/* ================= материалы ================= */
function buildMaterials() {
  return {
    grass: new THREE.MeshStandardMaterial({ map: tex(grassCanvas(), { rep: [120, 120] }), bumpMap: tex(grassBumpCanvas(), { srgb: false, rep: [120, 120] }), bumpScale: .06, roughness: .95, metalness: 0, envMapIntensity: .35 }),
    strip: new THREE.MeshStandardMaterial({ map: tex(stripCanvas()), transparent: true, roughness: .95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
    wood: new THREE.MeshStandardMaterial({ map: tex(woodCanvas()), roughness: .72, metalness: .02, envMapIntensity: .5 }),
    woodDark: new THREE.MeshStandardMaterial({ map: tex(woodCanvas()), color: 0x9a7a56, roughness: .78, metalness: .02 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x8a3b22, roughness: .58, metalness: .03 }),
    metal: new THREE.MeshStandardMaterial({ map: tex(metalCanvas()), color: 0xdfe5e8, roughness: .34, metalness: .9, envMapIntensity: 1.1 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x9aa4aa, roughness: .35, metalness: .85, envMapIntensity: 1 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x2c3236, roughness: .5, metalness: .4 }),
    plastic: new THREE.MeshStandardMaterial({ color: 0x6d747a, roughness: .42, metalness: .12 }),
    plasticLight: new THREE.MeshStandardMaterial({ color: 0xb9c2c6, roughness: .45, metalness: .1 }),
    tape: new THREE.MeshStandardMaterial({ map: tex(tapeCanvas(), { rep: [11, 1] }), roughness: .82, metalness: .02 }),
    blade: new THREE.MeshStandardMaterial({ map: tex(bladeCanvas()), alphaTest: .42, side: THREE.DoubleSide, roughness: .9, metalness: 0 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xdff0f2, roughness: .04, metalness: 0, transparent: true, opacity: .1, envMapIntensity: 1.8 }),
    water: new THREE.MeshPhysicalMaterial({ color: 0x2f8ba6, roughness: .04, metalness: 0, transparent: true, opacity: .42, envMapIntensity: 1.4 }),
    egg: new THREE.MeshStandardMaterial({ color: 0xe4cfa4, roughness: .5, metalness: .02 }),
    paper: new THREE.MeshStandardMaterial({ map: tex(paperCanvasColored('#efe4cc', 'rgba(120,98,70,.5)', 'rgba(255,255,245,.5)')), roughness: .92, side: THREE.DoubleSide, envMapIntensity: .45 }),
    paperWhite: new THREE.MeshStandardMaterial({ map: tex(paperCanvasColored('#f6efdd', 'rgba(140,120,92,.35)', 'rgba(255,255,250,.5)')), roughness: .93, side: THREE.DoubleSide, envMapIntensity: .4 }),
    cardboard: new THREE.MeshStandardMaterial({ color: 0xc9a878, roughness: .88, metalness: 0 }),
    red: new THREE.MeshStandardMaterial({ color: 0x9a3a1b, roughness: .55, metalness: .05 }),
    green: new THREE.MeshStandardMaterial({ color: 0x3f6a3a, roughness: .6, metalness: .02 }),
    gliders: [
      { top: new THREE.MeshStandardMaterial({ map: tex(paperCanvasColored('#5f8cba', 'rgba(22,44,76,.55)', 'rgba(190,220,248,.5)')), roughness: .9, side: THREE.DoubleSide, envMapIntensity: .6 }),
        under: new THREE.MeshStandardMaterial({ map: tex(paperCanvasColored('#4f7aa6', 'rgba(16,34,60,.6)', 'rgba(170,205,235,.45)')), roughness: .93, side: THREE.DoubleSide, envMapIntensity: .5 }) },
      { top: new THREE.MeshStandardMaterial({ map: tex(paperCanvasColored('#3f6a3a', 'rgba(14,34,14,.7)', 'rgba(180,215,160,.4)')), roughness: .9, side: THREE.DoubleSide, envMapIntensity: .6 }),
        under: new THREE.MeshStandardMaterial({ map: tex(paperCanvasColored('#355a32', 'rgba(10,26,10,.72)', 'rgba(160,200,140,.35)')), roughness: .93, side: THREE.DoubleSide, envMapIntensity: .5 }) },
      { top: new THREE.MeshStandardMaterial({ map: tex(paperCanvasColored('#b4552f', 'rgba(70,24,10,.65)', 'rgba(255,190,150,.5)')), roughness: .9, side: THREE.DoubleSide, envMapIntensity: .6 }),
        under: new THREE.MeshStandardMaterial({ map: tex(paperCanvasColored('#9c4526', 'rgba(60,18,6,.7)', 'rgba(240,170,130,.4)')), roughness: .93, side: THREE.DoubleSide, envMapIntensity: .5 }) },
    ],
    flag: [0x9a3a1b, 0x3f6a32, 0x2f4a6a].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: .85, side: THREE.DoubleSide })),
  };
}

/* ================= мир ================= */
function buildWorld(scene, renderer) {
  const M = buildMaterials();
  const world = new THREE.Group(); scene.add(world);
  const skyCanvasEl = skyCanvas();
  const skyMap = tex(skyCanvasEl);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(240, 48, 32), new THREE.MeshBasicMaterial({ map: skyMap, side: THREE.BackSide, fog: false }));
  world.add(sky);
  const envTex = tex(skyCanvasEl); envTex.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(envTex).texture;
  scene.environmentIntensity = .55;

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), M.grass);
  ground.rotation.x = -Math.PI / 2; ground.position.set(10, 0, 10); ground.receiveShadow = true; world.add(ground);
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.6), M.strip);
  strip.rotation.x = -Math.PI / 2; strip.position.set(5.4, .006, .35); strip.receiveShadow = true; world.add(strip);

  const q1 = new THREE.PlaneGeometry(.16, .34, 1, 2); q1.translate(0, .17, 0);
  const q2 = q1.clone(); q2.rotateY(Math.PI / 2);
  const merged = mergeGeometries([q1, q2]);
  const N = 1900;
  const inst = new THREE.InstancedMesh(merged, M.blade, N);
  inst.receiveShadow = true;
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), sc3 = new THREE.Vector3(), p3 = new THREE.Vector3();
  const rr = rnd(9);
  let k = 0;
  while (k < N) {
    const x = -6 + rr() * 22, z = -6 + rr() * 14;
    if (Math.abs(z - .35) < 1.6) continue;
    p3.set(x, 0, z);
    qq.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rr() * Math.PI);
    const s2 = .45 + rr() * .75;
    sc3.set(s2, s2 * (.8 + rr() * .6), s2);
    m4.compose(p3, qq, sc3); inst.setMatrixAt(k, m4); k++;
  }
  world.add(inst);

  const sun = new THREE.DirectionalLight(0xffdca2, 4.6);
  sun.position.set(5.5, 5.2, 12); sun.target.position.set(3, 0, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -8; sc.right = 8; sc.top = 8; sc.bottom = -8; sc.near = .5; sc.far = 40;
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
  world.add(sun, sun.target);
  world.add(new THREE.HemisphereLight(0xbcd8ee, 0x44562c, .42));
  const rim = new THREE.DirectionalLight(0xcfe2ee, 1.0); rim.position.set(-1.5, 4.5, 6); world.add(rim);
  scene.fog = new THREE.Fog(0xdfe6da, 30, 160);
  return { M, world };
}

/* ================= общие детали ================= */
function buildTable(M, { w = 1.5, d = .9, h = .75 } = {}) {
  const g = new THREE.Group();
  const top = box(w, .06, d, M.wood, 0, h - .03, 0); g.add(top);
  for (const [x, z] of [[-w / 2 + .08, -d / 2 + .08], [w / 2 - .08, -d / 2 + .08], [-w / 2 + .08, d / 2 - .08], [w / 2 - .08, d / 2 - .08]]) {
    g.add(box(.07, h - .06, .07, M.woodDark, x, (h - .06) / 2, z));
  }
  for (const z of [-d / 2 + .08, d / 2 - .08]) g.add(box(w - .18, .09, .04, M.woodDark, 0, h - .12, z));
  return g;
}
function buildTape(M, x0, len, z) {
  const g = new THREE.Group();
  const geo = new THREE.PlaneGeometry(len, .065, 200, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    p.setZ(i, Math.sin(x * 2.4) * .002 + Math.sin(x * 8.1) * .001);
  }
  geo.rotateX(-Math.PI / 2); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, M.tape);
  m.position.set(x0 + len / 2, .012, z); m.receiveShadow = true; g.add(m);
  g.add(box(.016, .012, .08, M.metal, x0 + .004, .016, z));
  return g;
}
function buildFlag(M, x, z, mat) {
  const g = new THREE.Group();
  g.add(cyl(.002, .0024, .12, M.woodDark, 0, .06, 0, 6));
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(.06, .034), mat);
  flag.position.set(.032, .1, 0); flag.castShadow = true; g.add(flag);
  g.position.set(x, 0, z); g.rotation.y = -.35;
  return g;
}
function buildLauncher(M) {
  const g = new THREE.Group();
  const post = (x, h, y) => {
    g.add(box(.06, h, .06, M.woodDark, x, h / 2, 0));
    g.add(box(.18, .04, .18, M.woodDark, x, .02, 0));
  };
  post(-.16, .5); post(.72, .56);
  const ramp = box(1.08, .02, .11, M.wood, .28, .545, 0); ramp.rotation.z = .07; g.add(ramp);
  for (const z of [-.062, .062]) {
    const rail = box(1.08, .025, .012, M.woodDark, .28, .566, z); rail.rotation.z = .07; g.add(rail);
  }
  const wedge = box(.2, .012, .1, M.wood, .78, .57, 0); wedge.rotation.z = .16; g.add(wedge);
  const hook = cyl(.008, .008, .18, M.metal, .78, .585, 0, 8); hook.rotation.x = Math.PI / 2; g.add(hook);
  const car = new THREE.Group();
  car.add(box(.1, .04, .1, M.wood, 0, 0, 0));
  car.add(cyl(.007, .007, .05, M.metal, -.03, .035, 0, 8));
  car.position.set(-.18, .592, 0);
  g.add(car);
  const bands = [-.055, .055].map((z) => { const b = cyl(.009, .009, 1, M.rubber, 0, 0, 0, 6); g.add(b); return { mesh: b, z }; });
  const trigger = cyl(.006, .006, .14, M.red, -.3, .67, .09, 8); trigger.rotation.x = .55; g.add(trigger);
  g.add(cyl(.012, .014, .09, M.woodDark, -.34, .7, .1, 8));
  return { group: g, car, bands, link() {
    const cx = car.position.x;
    for (const band of bands) {
      const ax = .77, ay = .6, az = 0, bx2 = cx - .02, by = .615, bz = band.z * 1.3;
      const dx = bx2 - ax, dy = by - ay, dz = bz - az, len = Math.hypot(dx, dy, dz) || .01;
      band.mesh.position.set((ax + bx2) / 2, (ay + by) / 2, (az + bz) / 2);
      band.mesh.scale.set(1, len, 1);
      band.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / len, dy / len, dz / len));
    }
  } };
}
function buildFan(M, { up = true } = {}) {
  const g = new THREE.Group();
  const base = cyl(.12, .14, .05, M.plastic, 0, .025, 0, 24); g.add(base);
  const stem = cyl(.02, .026, .18, M.steel, 0, .12, 0, 12); g.add(stem);
  const hub = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.2, .013, 8, 36), M.metal); ring.castShadow = true; hub.add(ring);
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2;
    hub.add(cyl(.0025, .0025, .4, M.steel, Math.cos(a) * .1, Math.sin(a) * .1, 0, 4));
  }
  const blades = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const b = box(.02, .13, .07, M.plasticLight, 0, .055, 0);
    b.rotation.y = .3; b.rotation.z = i * Math.PI / 2;
    const wrap = new THREE.Group(); wrap.rotation.z = i * Math.PI / 2; wrap.add(box(.02, .16, .08, M.plasticLight, .07, 0, 0));
    wrap.children[0].rotation.y = .35; blades.add(wrap);
  }
  hub.add(blades);
  hub.position.set(0, .3, 0);
  if (up) hub.rotation.x = -Math.PI / 2;
  g.add(hub);
  g.userData.blades = blades;
  return g;
}
function buildHairdryer(M) {
  const g = new THREE.Group();
  const body = cyl(.055, .05, .19, M.plastic, 0, .09, 0, 20); body.rotation.x = Math.PI / 2; g.add(body);
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(.035, .05, .07, 18), M.plastic); nozzle.rotation.x = -Math.PI / 2; nozzle.position.set(0, .16, 0); nozzle.castShadow = true; g.add(nozzle);
  const grill = new THREE.Mesh(new THREE.CircleGeometry(.032, 18), M.dark); grill.rotation.x = -Math.PI / 2; grill.position.set(0, .2, 0); g.add(grill);
  g.add(box(.045, .1, .05, M.plastic, 0, .02, .14));
  return g;
}
function airfoilShape(chord, thick, camber) {
  const s = new THREE.Shape();
  s.moveTo(-chord / 2, 0);
  s.bezierCurveTo(-chord / 3, thick, chord / 3, thick, chord / 2, 0);
  s.bezierCurveTo(chord / 3, -thick * camber * 4, -chord / 3, -thick * camber * 4, -chord / 2, 0);
  return s;
}
function buildProfile(M, kind) {
  const g = new THREE.Group();
  const shape = kind === 0 ? new THREE.Shape([new THREE.Vector2(-.22, 0), new THREE.Vector2(.22, 0), new THREE.Vector2(.22, .03), new THREE.Vector2(-.22, .03)])
    : kind === 1 ? airfoilShape(.45, .075, .55) : airfoilShape(.45, .11, .02);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: .18, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2 });
  geo.translate(0, 0, -.09); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, M.paperWhite); m.castShadow = true; m.receiveShadow = true; g.add(m);
  return g;
}
// подвес с грузиками: тросики, поддон и стопка плит, которые добавляются по одной
function buildWeightHanger(M, max, { cable = .045, plate = [.1, .01, .08] } = {}) {
  const g = new THREE.Group();
  const [pw, ph, pd] = plate;
  for (const dz of [-pd * .32, pd * .32]) g.add(cyl(.0012, .0012, cable, M.steel, 0, -cable / 2, dz, 4));
  g.add(box(pw * 1.12, .008, pd * 1.12, M.metal, 0, -cable - .004, 0));
  const plates = [];
  for (let i = 0; i < max; i++) {
    const k = i % 2 ? .92 : 1;
    const p = box(pw * k, ph, pd * k, i % 2 ? M.metal : M.dark, 0, -cable - .008 - ph / 2 - i * (ph + .0015), 0);
    p.visible = false; g.add(p); plates.push(p);
  }
  g.userData.setCount = (n) => plates.forEach((p, i) => { p.visible = i < n; });
  return g;
}
function buildRocket(M, waterFrac) {
  const g = new THREE.Group();
  const body = cyl(.048, .048, .3, M.glass, 0, .15, 0, 22); g.add(body);
  const water = cyl(.045, .045, .3 * waterFrac, M.water, 0, .04 + .3 * waterFrac / 2, 0, 22); g.add(water);
  g.add(cyl(.048, .048, .1, M.dark, 0, .32, 0, 22));
  const nose = new THREE.Mesh(new THREE.ConeGeometry(.048, .12, 20), M.red); nose.position.y = .42; nose.castShadow = true; g.add(nose);
  for (let i = 0; i < 3; i++) {
    const fin = new THREE.Mesh(new THREE.PlaneGeometry(.11, .14), M.red);
    const a = i / 3 * Math.PI * 2;
    fin.position.set(Math.cos(a) * .06, .08, Math.sin(a) * .06);
    fin.rotation.y = -a; fin.rotation.z = Math.PI / 2; fin.castShadow = true; g.add(fin);
  }
  g.userData.water = water;
  return g;
}
function buildBroom(M) {
  const g = new THREE.Group();
  const stick = cyl(.022, .026, 1.05, M.wood, 0, 0, 0, 12);
  stick.rotation.z = Math.PI / 2; stick.position.set(0, .03, 0); g.add(stick);
  const brush = new THREE.Mesh(new THREE.ConeGeometry(.075, .3, 16), M.cardboard);
  brush.rotation.z = -Math.PI / 2; brush.position.set(-.69, .03, 0); brush.castShadow = true; brush.receiveShadow = true; g.add(brush);
  const binding = cyl(.045, .05, .07, M.rubber, -.5, .03, 0, 12);
  binding.rotation.z = Math.PI / 2; g.add(binding);
  return g;
}

/* ================= модель самолёта с резиномотором ================= */
// Нос смотрит в +x: фюзеляж, кабина, крыло, хвостовое оперение, винт и шасси. Низ модели — на y = 0.
function buildAirplane(M) {
  const g = new THREE.Group();
  const V = (x, y) => new THREE.Vector2(x, y);
  const glass = new THREE.MeshStandardMaterial({ color: 0x9fc3d6, roughness: .16, metalness: .3, envMapIntensity: 1.2 });
  const part = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m; };
  // фюзеляж: середина, носовая часть, хвостовая
  const body = part(new THREE.CylinderGeometry(.042, .042, .4, 18), M.red);
  body.rotation.z = -Math.PI / 2; body.position.set(-.02, .052, 0); g.add(body);
  const nose = part(new THREE.CylinderGeometry(.028, .042, .1, 18), M.red);
  nose.rotation.z = -Math.PI / 2; nose.position.set(.23, .052, 0); g.add(nose);
  const tail = part(new THREE.CylinderGeometry(.042, .014, .2, 16), M.red);
  tail.rotation.z = -Math.PI / 2; tail.position.set(-.32, .052, 0); g.add(tail);
  // белая полоса по борту
  for (const z of [-.0305, .0305]) {
    const stripe = part(new THREE.BoxGeometry(.36, .009, .002), M.paperWhite);
    stripe.position.set(-.02, .052, z); g.add(stripe);
  }
  // кабина
  const canopy = part(new THREE.SphereGeometry(.05, 20, 12, 0, 6.283, 0, Math.PI / 2), glass);
  canopy.scale.set(1.8, .8, 1); canopy.position.set(.08, .078, 0); g.add(canopy);
  // крыло: сужается к концам, передняя кромка со стреловидностью
  const wingGeo = new THREE.ExtrudeGeometry(new THREE.Shape([
    V(.11, 0), V(.02, .4), V(-.045, .4), V(-.07, 0), V(-.045, -.4), V(.02, -.4),
  ]), { depth: .016, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 1 });
  wingGeo.translate(0, 0, -.008); wingGeo.rotateX(-Math.PI / 2);
  const wing = part(wingGeo, M.paperWhite); wing.position.set(0, .058, 0); g.add(wing);
  // стабилизатор
  const tpGeo = new THREE.ExtrudeGeometry(new THREE.Shape([
    V(.07, 0), V(.03, .13), V(-.03, .13), V(-.05, 0), V(-.03, -.13), V(.03, -.13),
  ]), { depth: .012, bevelEnabled: false });
  tpGeo.translate(0, 0, -.006); tpGeo.rotateX(-Math.PI / 2);
  const tp = part(tpGeo, M.paperWhite); tp.position.set(-.35, .062, 0); g.add(tp);
  // киль
  const finGeo = new THREE.ExtrudeGeometry(new THREE.Shape([V(.07, 0), V(.0, .15), V(-.08, .15), V(-.11, 0)]), { depth: .012, bevelEnabled: false });
  finGeo.translate(0, 0, -.006);
  const fin = part(finGeo, M.red); fin.position.set(-.36, .05, 0); g.add(fin);
  // винт
  const prop = new THREE.Group(); prop.position.set(.283, .052, 0); g.add(prop);
  for (let i = 0; i < 2; i++) {
    const blade = part(new THREE.BoxGeometry(.014, .13, .03), M.dark);
    blade.position.y = i ? -.055 : .055;
    blade.rotation.z = i ? .3 : -.3;
    prop.add(blade);
  }
  const spinner = part(new THREE.ConeGeometry(.022, .06, 14), M.metal);
  spinner.rotation.z = -Math.PI / 2; spinner.position.set(.03, 0, 0); prop.add(spinner);
  // шасси и костыль
  for (const z of [-.093, .093]) {
    const strut = part(new THREE.CylinderGeometry(.006, .006, .05, 8), M.steel);
    strut.position.set(.06, .03, z * .8); strut.rotation.x = z > 0 ? -.3 : .3; g.add(strut);
    const wheel = part(new THREE.CylinderGeometry(.023, .023, .016, 16), M.dark);
    wheel.rotation.x = Math.PI / 2; wheel.position.set(.06, .023, z); g.add(wheel);
  }
  const skid = part(new THREE.CylinderGeometry(.005, .005, .05, 6), M.steel);
  skid.rotation.z = .5; skid.position.set(-.4, .022, 0); g.add(skid);
  g.userData.prop = prop;
  return g;
}

/* ================= пост-обработка ================= */
function makePost(renderer) {
  const rt = new THREE.WebGLRenderTarget(2, 2, {
    type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    depthBuffer: true, depthTexture: new THREE.DepthTexture(2, 2, THREE.UnsignedIntType),
  });
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      tDiffuse: { value: rt.texture }, tDepth: { value: rt.depthTexture },
      res: { value: new THREE.Vector2(2, 2) }, near: { value: .1 }, far: { value: 260 },
      focus: { value: 2.2 }, aperture: { value: 1.5 }, maxBlur: { value: 8 }, exposure: { value: 1.04 },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      precision highp float;
      varying vec2 vUv;
      uniform sampler2D tDiffuse; uniform sampler2D tDepth;
      uniform vec2 res; uniform float near; uniform float far;
      uniform float focus; uniform float aperture; uniform float maxBlur; uniform float exposure;
      float linDepth(vec2 uv){
        float d = texture2D(tDepth, uv).x;
        return (2.0 * near * far) / (far + near - (2.0 * d - 1.0) * (far - near));
      }
      vec3 aces(vec3 x){ x *= exposure; return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
      vec3 toSrgb(vec3 c){ return mix(1.055 * pow(max(c, 0.0), vec3(1.0/2.4)) - 0.055, 12.92 * c, step(c, vec3(0.0031308))); }
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        float d = linDepth(vUv);
        float coc = clamp(abs(1.0 / max(d, 0.05) - 1.0 / focus) * aperture, 0.0, 1.0);
        float rad = coc * maxBlur * (res.y / 400.0);
        vec3 col = texture2D(tDiffuse, vUv).rgb;
        if (rad > 0.6) {
          vec3 sum = col; float wsum = 1.0;
          for (int i = 0; i < 14; i++) {
            float a = float(i) * 2.3999632;
            float rr = sqrt((float(i) + 0.5) / 14.0) * rad;
            vec2 off = vec2(cos(a), sin(a)) * rr / res;
            sum += texture2D(tDiffuse, vUv + off).rgb; wsum += 1.0;
          }
          col = sum / wsum;
        }
        col = aces(col);
        float g = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(col, vec3(g), 0.06);
        col = pow(col, vec3(1.01, 1.0, 0.99));
        col = mix(col, col * col * (3.0 - 2.0 * col), 0.3);
        float vig = 1.0 - 0.3 * pow(length((vUv - 0.5) * vec2(1.2, 1.0)) * 1.35, 2.4);
        col *= clamp(vig, 0.0, 1.0);
        col = toSrgb(col);
        col += (hash(vUv * res) - 0.5) * 0.02;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const quadScene = new THREE.Scene();
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  return {
    rt, mat,
    setSize(w, h) { rt.setSize(w, h); mat.uniforms.res.value.set(w, h); },
    render(scene, camera) {
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera);
      renderer.setRenderTarget(null); renderer.render(quadScene, quadCam);
    },
  };
}

/* ================= планеры ================= */
function surf(pts, tris, mat) {
  const pos = [], uv = [], idx = [];
  pts.forEach((p) => { pos.push(p[0], p[1], p[2]); uv.push(.5 + p[2] * 1.6, .5 + p[0] * 1.6); });
  tris.forEach((t) => idx.push(t[0], t[1], t[2]));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true;
  return m;
}
function gliderBase(build, scale = 1) {
  const g = new THREE.Group();
  build(g);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.scale.setScalar(scale);
  return g;
}
function wingPanel(P, { x0 = .3, x1 = -.24, span = .22, dih = .07, camber = .012, seg = 9, side = 1 } = {}) {
  const pos = [], uv = [], idx = [];
  const chord = x0 - x1;
  for (let i = 0; i <= seg; i++) {
    const u = i / seg;
    for (let j = 0; j <= seg; j++) {
      const v = j / seg;
      const vv = v * Math.pow(u, .92);
      pos.push(x0 - chord * u, .026 + dih * vv * vv + camber * Math.sin(Math.PI * u) * Math.sin(Math.PI * .85 * vv), side * span * vv);
      uv.push(u, v);
    }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < seg; j++) {
    const a = i * (seg + 1) + j, b = a + 1, c = a + seg + 1, d = c + 1;
    if (side > 0) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, P.top); m.castShadow = true; m.receiveShadow = true;
  return m;
}
function keel(P, x0, x1, depth) { return surf([[x0, .02, 0], [x1, .016, 0], [x1 + .04, -depth, 0]], [[0, 1, 2]], P.under); }
function stripe(P, len, x0, w = .012) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(len, .007, w), P.under);
  m.position.set(x0 + len / 2, .031, 0); m.castShadow = true; return m;
}
function gliderStraight(P) {
  return gliderBase((g) => {
    g.add(wingPanel(P, { x0: .3, x1: -.26, span: .235, dih: .1, camber: .018, side: 1 }));
    g.add(wingPanel(P, { x0: .3, x1: -.26, span: .235, dih: .1, camber: .018, side: -1 }));
    g.add(keel(P, .12, -.24, .055));
    g.add(stripe(P, .52, -.24));
    g.add(surf([[.31, .028, 0], [.12, .034, .034], [.1, .03, -.03]], [[0, 1, 2]], P.under));
  }, .88);
}
function gliderFolded(P) {
  return gliderBase((g) => {
    const SPAN0 = .12, SPAN1 = .235, DIH = .096;
    g.add(wingPanel(P, { x0: .3, x1: -.26, span: SPAN0, dih: .02, camber: .012, side: 1 }));
    g.add(wingPanel(P, { x0: .3, x1: -.26, span: SPAN0, dih: .02, camber: .012, side: -1 }));
    for (const side of [-1, 1]) {
      const leX = .3 - .56 * (SPAN0 / SPAN1);
      g.add(surf([[leX, .032, side * SPAN0], [-.26, .028, side * SPAN0], [-.26, .028 + DIH, side * SPAN1]], [[0, 1, 2]], P.top));
      g.add(surf([[leX, .026, side * SPAN0], [-.26, .022, side * SPAN0], [-.26, .022 + DIH, side * SPAN1]], [[0, 2, 1]], P.under));
    }
    g.add(keel(P, .12, -.24, .05));
    g.add(stripe(P, .52, -.24));
    g.add(surf([[.31, .028, 0], [.12, .034, .032], [.1, .03, -.028]], [[0, 1, 2]], P.under));
    g.add(surf([[-.2, .026, 0], [-.27, .024, 0], [-.25, .1, 0]], [[0, 1, 2]], P.under));
  }, .9);
}
function gliderBig(P) {
  return gliderBase((g) => {
    const h = .29, y = .04;
    const geo = new THREE.PlaneGeometry(h * 2, .46, 10, 3);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), yy = pos.getY(i);
      pos.setZ(i, Math.cos(x / h * Math.PI / 2) * .01 + Math.cos(yy / .46 * Math.PI) * .006);
    }
    geo.computeVertexNormals();
    const wing = new THREE.Mesh(geo, P.top); wing.rotation.x = -Math.PI / 2; wing.position.set(-.06, y, 0); wing.castShadow = true; g.add(wing);
    const pod = box(.5, .055, .075, P.under, -.08, .012, 0); g.add(pod);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(.042, .13, 6), P.under);
    nose.rotation.z = -Math.PI / 2; nose.position.set(.23, .012, 0); nose.castShadow = true; g.add(nose);
  }, .92);
}

/* ================= сцены ================= */
const SCENES = [
{
  key: 'buoy', title: 'Легче воздуха: плотность и температура',
  sub: 'Опусти яйцо в пресную и солёную воду, подержи бумажный купол над феном.',
  note: 'Солёная вода плотнее пресной, тёплый воздух легче холодного — поэтому в солёной воде яйцо всплывает, а над тёплым воздухом купол поднимается.',
  cam: { pos: [-.72, .96, 1.32], target: [0, .88, .02] },
  groups: [{ label: 'Вода', chips: ['Пресная', 'Солёная'] }, { label: 'Воздух', chips: ['Холодный', 'Тёплый'] }],
  build(root, M) {
    root.add(buildTable(M, { w: 1.15, d: .72, h: .75 }));
    const jar = cyl(.078, .074, .24, M.glass, -.34, .87, .06, 26); root.add(jar);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(.078, .005, 8, 30), M.glass); rim.rotation.x = Math.PI / 2; rim.position.set(-.34, .99, .06); root.add(rim);
    root.add(cyl(.069, .069, .18, M.water, -.34, .84, .06, 26));
    const egg = sph(.033, M.egg, -.34, .9, .06, 22); egg.scale.set(1, 1.22, 1); root.add(egg);
    root.add(cyl(.024, .028, .09, M.paperWhite, -.52, .795, .16, 14));
    root.add(cyl(.026, .026, .014, M.metal, -.52, .845, .16, 14));
    const dryer = buildHairdryer(M); dryer.position.set(.3, .75, -.06); root.add(dryer);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.12, .008, 8, 30), M.woodDark);
    ring.rotation.x = Math.PI / 2; ring.position.set(.3, .83, -.06); ring.castShadow = true; root.add(ring);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(.12, 24, 16, 0, 6.283, 0, Math.PI / 2), M.paperWhite);
    dome.castShadow = true; dome.position.set(.3, 1.02, -.06); root.add(dome);
    let water = 0, air = 0, playing = false, done = false;
    const eggTarget = () => (water ? .925 : .812);
    const domeTarget = () => (air ? 1.3 : 1.02);
    const api = {
      play() { playing = true; done = false; },
      reset() { playing = false; done = false; egg.position.y = .9; dome.position.y = 1.02; dome.position.x = .3; },
      set(g, i) { if (g === 0) water = i; else air = i; },
      update(dt) {
        const k = Math.min(1, dt * 3.2);
        egg.position.y += (eggTarget() - egg.position.y) * k;
        const dy = domeTarget() - dome.position.y;
        dome.position.y += dy * k;
        dome.position.x = .3 + (air ? Math.sin(performance.now() / 700) * .012 : 0);
        dome.rotation.z = air ? Math.sin(performance.now() / 900) * .05 : 0;
        if (playing && Math.abs(dy) < .01 && Math.abs(egg.position.y - eggTarget()) < .005) { playing = false; done = true; }
        return {};
      },
      state() { return playing ? 'flying' : done ? 'done' : 'idle'; },
      focus() { return new THREE.Vector3(-.2, .92, .05); },
      metric() { return 'яйцо: ' + (water ? 'всплыло' : 'тонет') + ' · купол: ' + (air ? 'поднялся' : 'лежит'); },
    };
    return api;
  },
},
{
  key: 'wings', title: 'Форма крыла и дальность планера',
  sub: 'Три планера с разной формой крыла стартуют с одной высоты. Сравни дальность.',
  note: 'Прямое крыло летит ровно, с загнутыми вверх законцовками — дальше всех, большая площадь тормозит и садится раньше. Каждый запуск немного отличается — повтори опыт 3 раза и возьми среднее.',
  cam: { pos: [-1.45, .8, 1.95], target: [1.95, .6, .15] },
  groups: [{ label: 'Крыло', chips: ['Прямое крыло', 'С загибом', 'Большая площадь'] }],
  build(root, M) {
    const launcher = buildLauncher(M); root.add(launcher.group);
    const specs = [
      { make: gliderStraight, dist: 5.6, dur: 2.6, rise: .3 },
      { make: gliderFolded, dist: 7.8, dur: 3.0, rise: .34 },
      { make: gliderBig, dist: 4.9, dur: 2.5, rise: .26 },
    ];
    const START = { x: -.2, y: .625, z: 0 };
    const models = specs.map((s, i) => {
      const g = s.make(M.gliders[i]); g.position.set(START.x, START.y, START.z); g.rotation.set(0, -.12, 0); root.add(g); return g;
    });
    const flags = [];
    root.add(buildTape(M, .5, 11, .12));
    const sheetMat = new THREE.MeshStandardMaterial({ map: tex(sheetCanvas()), roughness: .95, side: THREE.DoubleSide });
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(.34, .25), sheetMat);
    sheet.rotation.set(-Math.PI / 2, 0, -.42); sheet.position.set(-.55, .014, -.35); sheet.receiveShadow = true; root.add(sheet);
    let sel = 0, playing = false, done = false, t = 0, launched = false, run = specs[0].dist;
    const api = {
      play() { if (playing) return; playing = true; done = false; t = 0; launched = false; run = spread(specs[sel].dist, .04); models.forEach((m, i) => { m.visible = i === sel; m.position.set(START.x, START.y, START.z); m.rotation.set(0, -.12, 0); }); launcher.car.position.x = -.18; },
      reset() { playing = false; done = false; t = 0; launched = false; models.forEach((m) => { m.position.set(START.x, START.y, START.z); m.rotation.set(0, -.12, 0); }); launcher.car.position.x = -.18; flags.splice(0).forEach((f) => root.remove(f)); },
      set(g, i) { sel = i; models.forEach((m, j) => { m.visible = j === i; }); },
      update(dt) {
        launcher.link();
        if (!playing) { models.forEach((m, i) => { m.visible = i === sel; }); return {}; }
        const s = specs[sel], it = models[sel];
        t += dt;
        if (!launched) {
          const k = Math.min(1, t / .28), e = 1 - Math.pow(1 - k, 3);
          launcher.car.position.x = -.18 + .88 * e;
          it.position.set(START.x + .88 * e, START.y, START.z);
          it.rotation.z = .06 * e;
          if (k >= 1) { launched = true; t = 0; }
          return { follow: .88 * e * .2 };
        }
        const q = Math.min(1, t / s.dur);
        const x = START.x + .88 + run * q;
        const y = Math.max(.06, .625 - .56 * Math.pow(q, .9) + s.rise * Math.sin(Math.PI * q) * (1 - q * .3));
        it.position.set(x, y, .06 * q * q);
        it.rotation.z = (q < .3 ? .12 * (1 - q / .3) : -.14 * (q - .3));
        it.rotation.y = -.12 + Math.sin(q * 6.5) * .05;
        if (q >= 1) {
          playing = false; done = true;
          it.position.y = .06;
          const f = buildFlag(M, x, .2, M.flag[sel]); root.add(f); flags.push(f);
        }
        return { follow: Math.max(0, (x - START.x - .88)) * .62 };
      },
      state() { return playing ? 'flying' : done ? 'done' : 'idle'; },
      focus() { return models[sel].position; },
      metric() { return 'дальность ≈ ' + Math.round(run * 100) + ' см'; },
    };
    models.forEach((m, i) => { m.visible = i === 0; });
    return api;
  },
},
{
  key: 'lift', title: 'Профиль крыла и подъёмная сила',
  sub: 'Подвешивай грузики к крылу над вентилятором и добавляй их до отрыва.',
  note: 'Плоская пластина почти не держит, дуга даёт больше подъёмной силы, симметричный профиль — ещё больше при том же потоке. Грузики висят на подвесе: сколько крыло удержало, столько и записываем в таблицу. Предел у каждого запуска свой, с небольшим разбросом — как на настоящих весах.',
  cam: { pos: [-.78, 1.2, 1.32], target: [-.09, 1.26, 0] },
  groups: [{ label: 'Профиль', chips: ['Плоская пластина', 'Дуга', 'Симметричный'] }],
  build(root, M) {
    root.add(buildTable(M, { w: 1.1, d: .72, h: .75 }));
    const fan = buildFan(M); fan.position.set(-.1, .75, .02); root.add(fan);
    const blades = fan.userData.blades;
    // стойка с коромыслом
    const post = box(.05, .8, .05, M.woodDark, -.52, 1.15, -.02); root.add(post);
    const arm = box(.62, .04, .04, M.woodDark, -.24, 1.55, -.02); root.add(arm);
    const BASE_Y = 1.36, WIRE_TOP = 1.44, WIRE_LEN = .12;
    const wires = [-.1, .1].map((dx) => cyl(.0025, .0025, WIRE_LEN, M.steel, -.1 + dx, WIRE_TOP - WIRE_LEN / 2, -.02, 4));
    wires.forEach((w) => root.add(w));
    const rig = new THREE.Group(); rig.position.set(-.1, BASE_Y, .02); root.add(rig);
    const profiles = [0, 1, 2].map((k) => { const p = buildProfile(M, k); rig.add(p); p.visible = k === 0; return p; });
    const hanger = buildWeightHanger(M, 8, { cable: .04, plate: [.1, .01, .09] });
    hanger.position.set(0, -.09, 0); rig.add(hanger);
    rig.add(box(.03, .022, .045, M.dark, 0, -.076, 0)); // зажим, из которого висит подвес
    const CAP = [50, 110, 150]; // сколько граммов держит профиль, г
    const UNIT = 20, MAXW = 8;
    let sel = 0, count = 0, mass = 0, playing = false, done = false, t = 0, cap = CAP[0], held = true;
    const stretchWires = () => {
      for (const w of wires) {
        const len = Math.max(.02, WIRE_TOP - rig.position.y);
        w.scale.y = len / WIRE_LEN; w.position.y = WIRE_TOP - len / 2;
      }
    };
    const applyLoad = (n) => { count = clamp(n, 0, MAXW); mass = count * UNIT; hanger.userData.setCount(count); playing = false; done = false; t = 0; };
    const api = {
      add() { if (count < MAXW) applyLoad(count + 1); },
      drop() { if (count > 0) applyLoad(count - 1); },
      setLoad(n) { applyLoad(n); },
      set(g, i) { sel = i; profiles.forEach((p, k) => { p.visible = k === i; }); done = false; },
      // каждый запуск даёт свой предел: крыло «дышит» в потоке, как настоящие весы
      play() { playing = true; done = false; t = 0; cap = spread(CAP[sel], .05); held = mass <= cap; },
      reset() { count = 0; mass = 0; hanger.userData.setCount(0); playing = false; done = false; t = 0; rig.position.y = BASE_Y; stretchWires(); },
      update(dt) {
        blades.rotation.z += dt * (playing ? 26 : 3);
        if (playing) {
          t += dt;
          const q = Math.min(1, t / 1.1), e = 1 - Math.pow(1 - q, 3);
          const rise = .025 + .05 * Math.max(0, 1 - mass / Math.max(1, cap));
          rig.position.y = held ? BASE_Y + rise * e : BASE_Y - .03 * e;
          if (q >= 1) { playing = false; done = true; }
        } else if (!done) {
          rig.position.y += (BASE_Y - count * .0011 - rig.position.y) * Math.min(1, dt * 4);
        }
        stretchWires();
        return {};
      },
      state() { return playing ? 'flying' : done ? 'done' : 'idle'; },
      focus() { return new THREE.Vector3(-.1, 1.18, .02); },
      metric() { return held ? 'удержал ' + mass + ' г · предел ≈ ' + Math.round(cap) + ' г' : 'сорвалось: ' + mass + ' г · предел ≈ ' + Math.round(cap) + ' г'; },
      live() { return count ? 'груз на подвесе: ' + mass + ' г (' + count + ' × ' + UNIT + ' г)' : 'подвесьте грузик: «＋ Груз 20 г»'; },
      actions: [{ label: '＋ Груз 20 г', run: () => api.add() }, { label: '− Груз', run: () => api.drop() }],
      playLabel: '▶ Включить вентилятор',
    };
    return api;
  },
},
{
  key: 'cg', title: 'Центр тяжести и управление',
  sub: 'Одна модель, три центровки: груз у носа, посередине и у хвоста.',
  note: 'Груз впереди — нос клюёт вниз. Груз посередине — ровный планирующий полёт. Груз сзади — хвост опускается и планер срывается. Каждый запуск немного отличается — повтори опыт 3 раза и возьми среднее.',
  cam: { pos: [-1.0, 1.0, 1.5], target: [.45, 1.0, 0] },
  groups: [{ label: 'Груз', chips: ['У носа', 'Посередине', 'У хвоста'] }],
  build(root, M) {
    const launcher = buildLauncher(M); root.add(launcher.group);
    const g = gliderStraight(M.gliders[0]); g.rotation.set(0, -.12, 0); root.add(g);
    const clip = box(.03, .03, .045, M.red, 0, .05, 0); g.add(clip);
    const START = { x: -.2, y: .625, z: 0 };
    root.add(buildTape(M, .5, 11, .12));
    const flags = [];
    const specs = [
      { dist: 2.1, dur: 1.8, drop: 1.1, pitch: -.3, name: 'нос вниз' },
      { dist: 5.6, dur: 2.6, drop: .9, pitch: 0, name: 'ровный полёт' },
      { dist: 2.6, dur: 2.2, drop: .7, pitch: .4, name: 'срыв' },
    ];
    let sel = 0, playing = false, done = false, t = 0, launched = false, run = specs[0].dist;
    const clipX = [-.16, .04, .2];
    const api = {
      set(g2, i) { sel = i; clip.position.x = clipX[i]; },
      play() { if (playing) return; playing = true; done = false; t = 0; launched = false; run = spread(specs[sel].dist, .045); g.position.set(START.x, START.y, START.z); g.rotation.set(0, -.12, 0); g.visible = true; launcher.car.position.x = -.18; },
      reset() { playing = false; done = false; t = 0; launched = false; g.position.set(START.x, START.y, START.z); g.rotation.set(0, -.12, 0); launcher.car.position.x = -.18; flags.splice(0).forEach((f) => root.remove(f)); },
      update(dt) {
        launcher.link();
        if (!playing) return {};
        const s = specs[sel];
        t += dt;
        if (!launched) {
          const k = Math.min(1, t / .28), e = 1 - Math.pow(1 - k, 3);
          launcher.car.position.x = -.18 + .88 * e;
          g.position.set(START.x + .88 * e, START.y, START.z);
          if (k >= 1) { launched = true; t = 0; }
          return {};
        }
        const q = Math.min(1, t / s.dur);
        const x = START.x + .88 + run * q;
        let y = .625 - s.drop * Math.pow(q, 1.3);
        if (sel === 2) y = .625 + .24 * Math.sin(Math.PI * Math.min(1, q * 1.4)) * (1 - q * .5) - .62 * Math.pow(q, 1.9);
        y = Math.max(.06, y);
        g.position.set(x, y, 0);
        g.rotation.z = s.pitch + Math.sin(q * 8) * (sel === 2 ? .5 : .05);
        if (q >= 1) {
          playing = false; done = true;
          g.position.y = .06;
          const f = buildFlag(M, x, .2, M.flag[sel]); root.add(f); flags.push(f);
        }
        return { follow: Math.max(0, x - START.x - .88) * .62 };
      },
      state() { return playing ? 'flying' : done ? 'done' : 'idle'; },
      focus() { return g.position; },
      metric() { return specs[sel].name + ' · ' + Math.round(run * 100) + ' см'; },
    };
    return api;
  },
},
{
  key: 'beam', title: 'Материалы и прочность: почему крыло полое',
  sub: 'Подвешивай грузики к рейке и измеряй прогиб: дерево, бамбук, пластик, углепластик.',
  note: 'Труба и углеродная рейка распределяют материал дальше от центра — при той же массе они жёстче и почти не прогибаются. Грузики висят на крюке посередине рейки: добавляй по 100 г и следи за прогибом. Значение немного гуляет от опыта к опыту — повтори и возьми среднее.',
  cam: { pos: [-.72, 1.04, 1.15], target: [0, .9, 0] },
  groups: [{ label: 'Рейка', chips: ['Дерево', 'Бамбук', 'Пластик', 'Углепластик'] }],
  build(root, M) {
    root.add(buildTable(M, { w: 1.15, d: .68, h: .75 }));
    const sup = (x) => { root.add(box(.07, .15, .14, M.woodDark, x, .825, 0)); };
    sup(-.38); sup(.38);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(1.0, .025, .06, 40, 1, 1), M.wood);
    beam.position.set(0, .91, 0); beam.castShadow = true; beam.receiveShadow = true; root.add(beam);
    root.add(box(.04, .022, .07, M.dark, 0, .898, 0));
    const hanger = buildWeightHanger(M, 5, { cable: .045, plate: [.13, .009, .11] });
    hanger.position.set(0, .9, 0); root.add(hanger);
    const ruler = box(.5, .004, .03, M.paperWhite, .5, .902, .12); root.add(ruler);
    const mats = [M.wood, new THREE.MeshStandardMaterial({ color: 0xc4a76a, roughness: .6 }), new THREE.MeshStandardMaterial({ color: 0x8a8f96, roughness: .45 }), new THREE.MeshStandardMaterial({ color: 0x2f3336, roughness: .35, metalness: .5 })];
    const MM = [9, 6.5, 5, 1.2]; // прогиб, мм при нагрузке 300 г
    const SAG = 2.8; // насколько прогиб в миллиметрах растянут в 3D
    const LOAD = 100, MAXW = 5;
    const base = beam.geometry.attributes.position.array.slice();
    let sel = 0, count = 0, playing = false, done = false, sag = 0, jit = 1;
    const api = {
      add() { if (count < MAXW) { count++; hanger.userData.setCount(count); done = false; } },
      drop() { if (count > 0) { count--; hanger.userData.setCount(count); done = false; } },
      setLoad(n) { count = clamp(n, 0, MAXW); hanger.userData.setCount(count); done = false; },
      set(g, i) { sel = i; beam.material = mats[i]; done = false; },
      play() { playing = true; done = false; jit = spread(1, .03); },
      reset() { playing = false; done = false; jit = 1; sag = 0; count = 0; hanger.userData.setCount(0); hanger.position.y = .9; bend(0); },
      update(dt) {
        const goal = MM[sel] * (count * LOAD / 300) * jit / 1000 * SAG;
        sag += (goal - sag) * Math.min(1, dt * 4);
        if (Math.abs(goal - sag) < .00002) sag = goal;
        bend(sag);
        hanger.position.y = .9 - sag;
        if (playing && Math.abs(goal - sag) < .0006) { sag = goal; bend(sag); hanger.position.y = .9 - sag; playing = false; done = true; }
        return {};
      },
      state() { return playing ? 'flying' : done ? 'done' : 'idle'; },
      focus() { return new THREE.Vector3(0, .88, 0); },
      metric() { return count ? 'прогиб ≈ ' + num(sag / SAG * 1000) + ' мм при ' + count * LOAD + ' г' : 'груза нет — прогиб 0 мм'; },
      live() { return count ? 'нагрузка: ' + count * LOAD + ' г (' + count + ' × ' + LOAD + ' г)' : 'подвесьте грузик: «＋ Груз 100 г»'; },
      actions: [{ label: '＋ Груз 100 г', run: () => api.add() }, { label: '− Груз', run: () => api.drop() }],
      playLabel: '▶ Нагрузить рейку',
    };
    function bend(s2) {
      const p = beam.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = base[i * 3];
        p.setY(i, base[i * 3 + 1] - s2 * Math.sin(Math.PI * (x / 1 + .5)));
      }
      p.needsUpdate = true; beam.geometry.computeVertexNormals();
    }
    return api;
  },
},
{
  key: 'motor', title: 'Тяга, ветер и воздушные змеи',
  sub: 'Намотай резиномотор и запусти модель самолёта против ветра, по ветру и сбоку.',
  note: 'Больше оборотов — сильнее тяга. По ветру самолёт улетает дальше, против ветра теряет скорость, сбоку его сносит. Каждый запуск немного отличается — повтори опыт 3 раза и возьми среднее.',
  cam: { pos: [-.55, .86, 2.0], target: [.3, .42, .05] },
  groups: [{ label: 'Обороты', chips: ['50', '100', '150'] }, { label: 'Ветер', chips: ['Против', 'По ветру', 'Сбоку'] }],
  build(root, M) {
    const g = buildAirplane(M); root.add(g);
    const prop = g.userData.prop;
    const START = { x: .3, y: .3, z: 0 };
    g.position.set(START.x, START.y, START.z);
    const stand = new THREE.Group();
    stand.add(box(.1, .27, .08, M.woodDark, .3, .135, 0));
    stand.add(box(.09, .05, .13, M.wood, .3, .275, 0));
    root.add(stand);
    // ветроуказатель
    const pole = cyl(.015, .02, .95, M.metal, -.95, .48, -.95, 8); root.add(pole);
    const sock = new THREE.Group();
    sock.add(new THREE.Mesh(new THREE.ConeGeometry(.08, .34, 14, 1, true), M.red));
    sock.children[0].rotation.z = Math.PI / 2; sock.children[0].position.x = .17; sock.children[0].material.side = THREE.DoubleSide;
    sock.position.set(-.95, .95, -.95); root.add(sock);
    root.add(buildTape(M, .8, 9.4, .12));
    const flags = [];
    let selTurn = 0, selWind = 0, playing = false, done = false, t = 0, spin = 0, run = 0;
    const dists = [[4.2, 6.4, 5.6], [5.6, 8.4, 7.0], [6.6, 9.4, 7.8]];
    const api = {
      set(gr, i) { if (gr === 0) selTurn = i; else selWind = i; sock.rotation.y = [Math.PI, 0, Math.PI / 2][selWind]; },
      play() { if (playing) return; playing = true; done = false; t = 0; spin = 0; run = spread(dists[selTurn][selWind], .05); g.position.set(START.x, START.y, START.z); g.rotation.set(0, -.12, 0); },
      reset() { playing = false; done = false; t = 0; g.position.set(START.x, START.y, START.z); g.rotation.set(0, -.12, 0); flags.splice(0).forEach((f) => root.remove(f)); },
      update(dt) {
        if (!playing) { prop.rotation.x += dt * 0; return {}; }
        t += dt;
        const q = Math.min(1, t / 2.6);
        const d = run;
        spin += dt * 30;
        prop.rotation.x = spin;
        const x = START.x + d * q;
        const y = Math.max(.06, .3 + .5 * Math.sin(Math.PI * q) * (1 - q * .4) - .5 * Math.pow(q, 1.6));
        const drift = selWind === 0 ? -.4 * q : selWind === 1 ? .4 * q : .9 * q;
        g.position.set(x, y, drift);
        g.rotation.z = .1 - .2 * q;
        if (q >= 1) {
          playing = false; done = true; g.position.y = .02;
          root.add(buildFlag(M, x, drift + .1, M.flag[selTurn])); flags.push(root.children[root.children.length - 1]);
        }
        return { follow: Math.max(0, x - START.x) * .85 };
      },
      state() { return playing ? 'flying' : done ? 'done' : 'idle'; },
      focus() { return g.position; },
      metric() { return 'обороты ' + ['50', '100', '150'][selTurn] + ' · ' + ['против ветра', 'по ветру', 'сбоку'][selWind] + ' · ' + Math.round(run * 100) + ' см'; },
    };
    return api;
  },
},
{
  key: 'rocket', title: 'Ракеты, орбиты и космос',
  sub: 'Меняй количество воды в бутылке и измеряй высоту и дальность.',
  note: 'Мало воды — мало тяги, много — тяжёлая ракета. Лучший результат у средней заправки: воды примерно половина. Каждый запуск немного отличается — повтори опыт 3 раза и возьми среднее.',
  cam: { pos: [-.95, .92, 1.55], target: [.1, 1.02, -.05] },
  groups: [{ label: 'Вода', chips: ['1/3', '1/2', '2/3'] }],
  build(root, M) {
    // стартовый стол
    const pad = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const a = i / 3 * Math.PI * 2;
      const leg = cyl(.012, .016, .5, M.woodDark, Math.cos(a) * .16, .25, Math.sin(a) * .16, 8);
      leg.rotation.z = Math.cos(a) * -.16; leg.rotation.x = Math.sin(a) * .16; pad.add(leg);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.07, .01, 8, 24), M.metal);
    ring.rotation.x = Math.PI / 2; ring.position.y = .48; pad.add(ring);
    root.add(pad);
    const bottle = buildRocket(M, .5); bottle.position.set(0, .48, 0); root.add(bottle);
    // насос и шланг
    const pump = new THREE.Group();
    pump.add(box(.16, .12, .1, M.plastic, 0, .06, 0));
    const handle = box(.03, .18, .03, M.steel, 0, .2, 0); pump.add(handle);
    pump.position.set(.62, 0, .42); root.add(pump);
    const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(.62, .07, .42), new THREE.Vector3(.4, .02, .3), new THREE.Vector3(.18, .02, .14), new THREE.Vector3(.05, .46, .02),
    ]), 24, .012, 8, false), M.dark);
    hose.castShadow = true; root.add(hose);
    // мерная рейка
    for (let m = 1; m <= 3; m++) {
      const pole = cyl(.01, .012, 1, m % 2 ? M.paperWhite : M.red, 2.25, m - .5, -1.05, 8); root.add(pole);
    }
    let sel = 0, playing = false, done = false, t = 0, h = 0, runH = 0;
    const H = [2.6, 4.2, 3.2];
    const api = {
      set(g, i) {
        sel = i;
        bottle.userData.water.scale.y = [1 / 3, .5, 2 / 3][i] / .5;
        bottle.userData.water.position.y = .04 + .3 * [1 / 3, .5, 2 / 3][i] / 2;
      },
      play() { if (playing) return; playing = true; done = false; t = 0; runH = spread(H[sel], .035); bottle.position.set(0, .48, 0); bottle.rotation.set(0, 0, 0); },
      reset() { playing = false; done = false; t = 0; bottle.position.set(0, .48, 0); bottle.rotation.set(0, 0, 0); },
      update(dt) {
        if (!playing) return {};
        t += dt;
        const q = Math.min(1, t / 2.4);
        h = Math.max(0, Math.sin(Math.PI * q) * runH * 1.0);
        bottle.position.y = .48 + h;
        bottle.rotation.z = Math.sin(q * Math.PI) * .25 * (sel === 2 ? 1.4 : 1);
        if (q >= 1) { playing = false; done = true; bottle.position.y = .52; bottle.position.x = 1.2; bottle.rotation.z = Math.PI / 2; }
        return {};
      },
      state() { return playing ? 'flying' : done ? 'done' : 'idle'; },
      focus() { return bottle.position; },
      metric() { return 'высота ≈ ' + num(runH) + ' м'; },
    };
    return api;
  },
},
{
  key: 'broom', title: 'Полёты на метле: инженерный разбор',
  sub: 'Собери метлу и проверь, как положение груза меняет полёт.',
  note: 'Груз у носа — метла клюёт и падает. Посередине — держится ровно. У хвоста — задирает нос и кувыркается. Каждый запуск немного отличается — повтори опыт 3 раза и возьми среднее.',
  cam: { pos: [-1.0, 1.0, 1.5], target: [.45, 1.0, 0] },
  groups: [{ label: 'Груз', chips: ['У носа', 'Посередине', 'У хвоста'] }],
  build(root, M) {
    const broom = buildBroom(M); root.add(broom);
    const weight = box(.07, .06, .06, M.red, 0, .06, 0); broom.add(weight);
    const START = { x: -.05, y: 1.05, z: 0 };
    broom.position.set(START.x, START.y, START.z);
    root.add(buildTape(M, .3, 9, .12));
    const flags = [];
    const specs = [{ dist: 2.2, dur: 1.9, kind: 0 }, { dist: 4.6, dur: 2.4, kind: 1 }, { dist: 3.0, dur: 2.2, kind: 2 }];
    let sel = 0, playing = false, done = false, t = 0, run = specs[0].dist;
    const wx = [-.34, -.05, .22];
    const api = {
      set(g, i) { sel = i; weight.position.x = wx[i]; },
      play() { if (playing) return; playing = true; done = false; t = 0; run = spread(specs[sel].dist, .045); broom.position.set(START.x, START.y, START.z); broom.rotation.set(0, -.12, .2); },
      reset() { playing = false; done = false; t = 0; broom.position.set(START.x, START.y, START.z); broom.rotation.set(0, -.12, 0); flags.splice(0).forEach((f) => root.remove(f)); },
      update(dt) {
        if (!playing) return {};
        const s2 = specs[sel];
        t += dt;
        const q = Math.min(1, t / s2.dur);
        const x = START.x + run * q;
        let y = START.y + .35 * Math.sin(Math.PI * Math.min(1, q * 1.3)) * (1 - q * .4) - (START.y - .06) * Math.pow(q, 1.35);
        if (s2.kind === 0) y -= .35 * Math.pow(q, 3);
        y = Math.max(.06, y);
        broom.position.set(x, y, 0);
        broom.rotation.z = s2.kind === 0 ? -.6 * q : s2.kind === 1 ? -.1 + .05 * q : .75 * q + Math.sin(q * 12) * .22;
        if (q >= 1) {
          playing = false; done = true; broom.position.y = .06;
          const f = buildFlag(M, x, .2, M.flag[sel]); root.add(f); flags.push(f);
        }
        return { follow: Math.max(0, x - START.x) * .62 };
      },
      state() { return playing ? 'flying' : done ? 'done' : 'idle'; },
      focus() { return broom.position; },
      metric() { return ['клюёт носом', 'планирует', 'кувыркается'][sel] + ' · ' + Math.round(run * 100) + ' см'; },
    };
    return api;
  },
}
];

/* ================= запуск ================= */
export function start(root, opts = {}) {
  if (!root) return;
  const card = !!(opts.card || opts.embed);
  root.innerHTML = `<div class="la${card ? ' card' : ''}">
    <div class="la-head">
      <div><div class="la-kicker">3D-лаборатория · Летательные аппараты</div><h2 id="laTitle">Опыты и исследования</h2><p id="laSub"></p></div>
      <div class="la-hint">⟳ вращайте</div>
    </div>
    <div class="la-chips" id="laChips"></div>
    <div class="la-stage"><canvas></canvas><div class="la-val" id="laVal"></div><div class="la-badge" id="laBadge"></div></div>
    <div class="la-bar">
      <div class="la-groups" id="laGroups"></div>
      <div class="la-actions"><span class="la-extra" id="laExtra"></span><button type="button" class="la-btn on" id="laPlay">▶ Запустить</button><button type="button" class="la-btn" id="laReset">↺ Сброс</button></div>
    </div>
    <p class="la-note" id="laNote"></p>
  </div>
  <style>
    .la{width:100%;max-width:1000px;margin:0 auto;font-family:"PT Serif",Georgia,serif;--red:#7a2e1e;color:#3a2313}
    .la-head{display:flex;justify-content:space-between;gap:14px;align-items:flex-start;margin-bottom:10px}
    .la-kicker{font:700 10px Arial,sans-serif;letter-spacing:.12em;color:var(--red);text-transform:uppercase}
    .la h2{font:700 26px/1.05 "Cormorant Garamond",Georgia,serif;margin:2px 0 4px}
    .la-head p{margin:0;font-size:13px;color:#5b3d24;max-width:640px}
    .la-hint{font:700 9px Arial,sans-serif;letter-spacing:.08em;color:#8a6d1f;border:1px solid #d8bf96;border-radius:999px;padding:7px 10px;white-space:nowrap}
    .la-chips{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:6px;margin:0 0 10px}
    .la-chip{min-width:0;overflow:hidden;display:flex;align-items:center;gap:6px;border:1.5px solid #7a2e1e;background:rgba(255,252,242,.8);color:var(--red);border-radius:4px;padding:7px 8px;cursor:pointer;text-align:left;font:700 11.5px "PT Serif",serif}
    .la-chip b{display:grid;place-items:center;width:20px;height:20px;border-radius:50%;border:1px solid var(--red);font:700 10px Arial;flex:none}
    .la-chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .la-chip.on{background:var(--red);color:#f7ecd8}
    .la-chip.on b{border-color:#f7ecd8;color:#f7ecd8}
    .la-stage{position:relative;width:100%;height:400px;border-radius:12px;overflow:hidden;background:#cfe0e8}
    .la-stage canvas{display:block;width:100%;height:100%}
    .la-val{position:absolute;right:12px;top:10px;padding:5px 11px;border-radius:5px;background:rgba(255,252,242,.92);border:1px solid rgba(122,46,30,.4);color:#7a2e1e;font-size:12.5px;font-weight:700;opacity:0;transition:opacity .25s}
    .la-val.on{opacity:1}
    .la-badge{position:absolute;left:12px;top:10px;padding:5px 10px;border-radius:5px;background:rgba(255,252,242,.84);border:1px solid rgba(122,46,30,.35);color:#7a2e1e;font-size:11.5px}
    .la-bar{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between;padding:8px 2px 0}
    .la-groups{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center}
    .la-group{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
    .la-glabel{font-size:11.5px;color:#6e4b2c}
    .la-chips2{display:flex;gap:6px;flex-wrap:wrap}
    .la-btn{font:700 12.5px "PT Serif",Georgia,serif;color:#7a2e1e;background:rgba(255,252,242,.82);border:1.5px solid #7a2e1e;border-radius:4px;padding:7px 13px;cursor:pointer;line-height:1.1;min-height:32px;touch-action:manipulation}
    .la-btn:hover{background:rgba(122,46,30,.08)}
    .la-btn:active{transform:translateY(1px)}
    .la-btn.on{background:#7a2e1e;color:#f7ecd8}
    .la-actions{display:flex;gap:6px;margin-left:auto}
    .la-extra{display:flex;gap:6px;flex-wrap:wrap}
    .la-extra:empty{display:none}
    .la-note{margin:10px 0 0;font-size:12.5px;line-height:1.5;color:#5b3d24;border-top:1px dashed #d8bf96;padding-top:8px}
    .la.card .la-head,.la.card .la-chips,.la.card .la-note,.la.card .la-badge{display:none}
    .la.card .la-stage{height:330px}
    @media(max-width:800px){.la-chips{grid-template-columns:repeat(4,1fr)}.la-stage{height:300px}.la-head p{font-size:12px}}
    @media(max-width:640px){
      .la-stage,.la.card .la-stage{height:260px}
      .la-actions{margin-left:0;width:100%;display:grid;grid-template-columns:1fr 1fr;gap:6px}
      .la-extra{grid-column:1/-1;display:grid;grid-template-columns:1fr 1fr;gap:6px}
      .la-actions .la-btn{width:100%;padding:9px 8px;font-size:12.5px}
      .la-chip{font-size:11px;padding:7px 5px}
      .la-val{font-size:11px;padding:4px 8px;max-width:72%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .la-hint{display:none}
      .la-note{font-size:12px;line-height:1.45}
    }
    @media(max-width:430px){
      .la-chips{grid-template-columns:repeat(8,minmax(0,1fr));gap:4px}
      .la-chip{justify-content:center;padding:7px 2px}
      .la-chip span{display:none}
      .la-stage,.la.card .la-stage{height:250px}
    }
  </style>`;

  const stage = root.querySelector('.la-stage');
  const canvas = root.querySelector('canvas');
  const valEl = root.querySelector('#laVal');
  const groupsEl = root.querySelector('#laGroups');
  const chipsEl = root.querySelector('#laChips');
  const playBtn = root.querySelector('#laPlay');
  const resetBtn = root.querySelector('#laReset');
  const titleEl = root.querySelector('#laTitle');
  const subEl = root.querySelector('#laSub');
  const noteEl = root.querySelector('#laNote');
  const badgeEl = root.querySelector('#laBadge');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xbdd7e4);
  const { M } = buildWorld(scene, renderer);
  const camera = new THREE.PerspectiveCamera(36, 2.5, .05, 400);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = .08;
  controls.minDistance = .8; controls.maxDistance = 12;
  controls.maxPolarAngle = Math.PI * .52; controls.minPolarAngle = Math.PI * .22;
  controls.enablePan = false;

  const roots = SCENES.map((s) => { const g = new THREE.Group(); scene.add(g); g.visible = false; const api = s.build(g, M); return { s, g, api }; });
  const post = makePost(renderer);
  let sel = -1, home = null, camShift = 0;

  function setGroups() {
    const sc = SCENES[sel];
    groupsEl.innerHTML = '';
    sc.groups.forEach((gr, gi) => {
      const wrap = document.createElement('div'); wrap.className = 'la-group';
      const lab = document.createElement('span'); lab.className = 'la-glabel'; lab.textContent = gr.label; wrap.appendChild(lab);
      const row = document.createElement('div'); row.className = 'la-chips2';
      gr.chips.forEach((c, ci) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'la-btn' + (ci === 0 ? ' on' : ''); b.textContent = c;
        b.onclick = () => { roots[sel].api.set(gi, ci); [...row.children].forEach((x, k) => x.classList.toggle('on', k === ci)); };
        row.appendChild(b);
      });
      wrap.appendChild(row); groupsEl.appendChild(wrap);
    });
  }
  function select(i) {
    if (i === sel) return;
    sel = i;
    const sc = SCENES[i];
    roots.forEach((r, j) => { r.g.visible = j === i; });
    roots[i].api.reset?.();
    home = { pos: new THREE.Vector3(...sc.cam.pos), target: new THREE.Vector3(...sc.cam.target) };
    camera.position.copy(home.pos); controls.target.copy(home.target); controls.update();
    camShift = 0;
    titleEl.textContent = sc.title; subEl.textContent = sc.sub; noteEl.textContent = sc.note;
    badgeEl.textContent = (i + 1) + ' / 8';
    setGroups();
    const extraEl = root.querySelector('#laExtra');
    extraEl.innerHTML = '';
    (roots[i].api.actions || []).forEach((a) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'la-btn'; b.textContent = a.label;
      b.onclick = () => a.run();
      extraEl.appendChild(b);
    });
    valEl.classList.remove('on'); valEl.textContent = '';
    playBtn.textContent = roots[i].api.playLabel || '▶ Запустить';
    chipsEl.querySelectorAll('.la-chip').forEach((b, k) => b.classList.toggle('on', k === i));
    controls.enabled = true;
  }
  SCENES.forEach((s, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'la-chip' + (i === 0 ? ' on' : ''); b.dataset.ch = i;
    b.innerHTML = `<b>${i + 1}</b><span>${s.key === 'buoy' ? 'Шар' : s.key === 'wings' ? 'Крылья' : s.key === 'lift' ? 'Профиль' : s.key === 'cg' ? 'Центровка' : s.key === 'beam' ? 'Балка' : s.key === 'motor' ? 'Тяга' : s.key === 'rocket' ? 'Ракета' : 'Метла'}</span>`;
    b.onclick = () => select(i);
    chipsEl.appendChild(b);
  });

  playBtn.onclick = () => { const api = roots[sel].api; api.play?.(); };
  resetBtn.onclick = () => { const api = roots[sel].api; api.reset?.(); camShift = 0; if (home) { camera.position.copy(home.pos); controls.target.copy(home.target); controls.update(); } valEl.classList.remove('on'); };

  const clock = new THREE.Clock();
  let raf = 0;
  function fit() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    post.setSize(Math.floor(w * dpr), Math.floor(h * dpr));
    post.mat.uniforms.near.value = camera.near; post.mat.uniforms.far.value = camera.far;
    const ar = w / h;
    // на вертикальном экране телефона расширяем угол, чтобы сцена влезала целиком
    camera.fov = ar < 1 ? Math.min(54, 36 / Math.max(.66, ar)) : 36;
    camera.aspect = ar; camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(fit); ro.observe(stage); fit();
  // сообщаем странице курса свою высоту: в карточке появились кнопки «Груз», iframe не должен их обрезать
  let ho = null;
  if (window.parent && window.parent !== window && root.firstElementChild) {
    const boxEl = root.firstElementChild;
    const sendH = () => { try { window.parent.postMessage({ type: 'scene-height', height: Math.round(boxEl.getBoundingClientRect().height) }, '*'); } catch (e) {} };
    ho = new ResizeObserver(sendH); ho.observe(boxEl); sendH();
  }

  function frame() {
    if (!root.isConnected) { cancelAnimationFrame(raf); ro.disconnect(); ho?.disconnect(); controls.dispose(); renderer.dispose(); return; }
    const dt = Math.min(.05, clock.getDelta());
    const cur = roots[sel]; if (!cur) { raf = requestAnimationFrame(frame); return; }
    const api = cur.api;
    const res = api.update?.(dt) || {};
    const st = api.state?.() || 'idle';
    if (typeof res.follow === 'number' && home) {
      camShift = res.follow;
      camera.position.x = home.pos.x + camShift;
      controls.target.x = home.target.x + camShift;
    }
    controls.enabled = st !== 'flying';
    if (st === 'flying') playBtn.textContent = '… идёт опыт';
    else if (st === 'done') playBtn.textContent = '▶ Ещё раз';
    else playBtn.textContent = api.playLabel || '▶ Запустить';
    const m = api.metric?.();
    if (m && st === 'done') { valEl.textContent = m; valEl.classList.add('on'); }
    else if (api.live) {
      const lv = api.live();
      if (lv) { valEl.textContent = lv; valEl.classList.add('on'); } else valEl.classList.remove('on');
    }
    const f = api.focus?.();
    if (f) post.mat.uniforms.focus.value = camera.position.distanceTo(f) + .25;
    if (!controls.enabled) camera.lookAt(controls.target);
    controls.update();
    post.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  const initial = Math.max(0, Math.min(SCENES.length - 1, opts.chapter != null ? +opts.chapter : 0));
  select(initial);
  if (opts.load != null) roots[sel].api.setLoad?.(+opts.load);
  if (opts.skip) {
    const api = roots[sel].api;
    api.play?.();
    for (let i = 0; i < Math.round(opts.skip * 60); i++) api.update?.(1 / 60);
    const r = api.update?.(0) || {};
    if (typeof r.follow === 'number' && home) {
      camera.position.x = home.pos.x + r.follow;
      controls.target.x = home.target.x + r.follow;
    }
  }
  raf = requestAnimationFrame(frame);
}
