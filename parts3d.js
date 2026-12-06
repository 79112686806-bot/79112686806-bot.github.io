// 3D-сборка деталей (three.js из vendor через import map): колесо, ось, двигатель, кузов.
// Parts3D.open({ kind, quality, mode, onDone }) — три шага: попади в паз, затяни, выставь зазор.
// onDone({ pos, timing }) — точность 0…100; сервер сам решает, какое получится качество ★.
(function () {
  const CSS = `
.p3d{max-width:560px;color:#3a2313}
.p3d h3{margin:0 0 6px;font:700 24px "Cormorant Garamond",Georgia,serif}
.p3d-sub{margin:0 0 10px;color:#6e4b2c;font-size:14.5px}
.p3d canvas{display:block;width:100%;height:320px;border-radius:12px;background:#f3e7cf;touch-action:none;cursor:grab}
.p3d-hud{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:8px 0 4px;font:700 14px "PT Serif",Georgia,serif;color:#3a2313}
.p3d-hud span{font-weight:400;color:#8a6d1f}
.p3d-ctl{display:grid;gap:8px;justify-items:stretch;width:100%;margin-top:6px}
.p3d-ctl .hero-b{justify-self:center}
.p3d-track{position:relative;width:100%;height:34px;border-radius:17px;background:#efe3cf;border:1.5px solid rgba(58,35,19,.25);overflow:hidden}
.p3d-zone{position:absolute;left:40%;width:20%;top:0;bottom:0;background:rgba(94,160,90,.35);border-left:1.5px solid #4f8a4a;border-right:1.5px solid #4f8a4a}
.p3d-mark{position:absolute;top:2px;bottom:2px;width:6px;margin-left:-3px;border-radius:3px;background:#9a3a1b;left:0}
.p3d-gap-scale{position:relative;display:flex;justify-content:space-between;font-size:12.5px;color:#6e4b2c;width:100%}
.p3d-gap-zone{position:absolute;top:-2px;width:12%;height:12px;border-radius:6px;background:rgba(94,160,90,.35);border:1.5px solid #4f8a4a;pointer-events:none}
.p3d input[type=range]{width:100%}
`;
  function style() { if (document.getElementById('p3d-css')) return; const s = document.createElement('style'); s.id = 'p3d-css'; s.textContent = CSS; document.head.append(s); }
  const H = () => window.Hero;
  const QUAL = [null,
    { c: '#8c8c8c', n: 'Обычная' }, { c: '#4f8a4a', n: 'Хорошая' }, { c: '#3f6d8a', n: 'Редкая' },
    { c: '#7a4fa3', n: 'Отличная' }, { c: '#c9a227', n: 'Золотая' }];
  const NAME = { wheels: 'Колёса', axle: 'Ось', engine: 'Двигатель', body: 'Кузов' };
  const STEP1 = {
    wheels: '1. Надень колесо на ось',
    axle: '1. Вставь ось в подшипники',
    engine: '1. Опусти двигатель на раму',
    body: '1. Надень кузов на раму'
  };
  const stars = (q) => { const n = Math.max(0, Math.min(5, q | 0)); return '★'.repeat(n) + '☆'.repeat(5 - n); };
  const overlay = (html) => (H() && H().overlay ? H().overlay(html) : (() => {
    const w = document.createElement('div');
    w.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.4);display:grid;place-items:center;z-index:9';
    w.innerHTML = `<div style="background:#fff8ea;padding:20px;max-width:600px">${html}</div>`;
    document.body.append(w);
    return { box: w, close() { w.remove(); } };
  })());

  function partMesh(THREE, kind) {
    const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.15 });
    const g = new THREE.Group();
    if (kind === 'wheels') {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.74, 0.74, 0.34, 32), mat('#33261c')); tire.rotation.z = Math.PI / 2; g.add(tire);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.37, 24), mat('#c9a227')); rim.rotation.z = Math.PI / 2; g.add(rim);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.4, 16), mat('#e2cfa6')); hub.rotation.z = Math.PI / 2; g.add(hub);
    } else if (kind === 'axle') {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.2, 16), mat('#6e4b2c')); rod.rotation.z = Math.PI / 2; g.add(rod);
      for (const x of [-1.2, 1.2]) {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.3, 20), mat('#8a7a68'));
        b.rotation.z = Math.PI / 2; b.position.x = x; g.add(b);
      }
    } else if (kind === 'engine') {
      const block = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1, 1.2), mat('#7a4f2a')); block.position.y = 0.5; g.add(block);
      for (let i = 0; i < 4; i++) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.3, 12), mat('#c9a227'));
        p.position.set(-0.45 + i * 0.3, 1.1, 0); g.add(p);
      }
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 10), mat('#8a7a68'));
      pipe.position.set(0.7, 0.7, 0.4); pipe.rotation.z = Math.PI / 3; g.add(pipe);
    } else {
      const shell = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.5, 1.3), mat('#9a3a1b')); shell.position.y = 0.3; g.add(shell);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.55, 1.1), mat('#c9a227')); cabin.position.set(0.25, 0.8, 0); g.add(cabin);
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.35, 1.2), mat('#9a3a1b')); nose.position.set(-1.3, 0.25, 0); g.add(nose);
    }
    return g;
  }

  async function open(opts) {
    const { kind, quality, mode, onDone } = opts;
    style();
    let THREE;
    try { THREE = await import('three'); } catch (e) { return false; }
    const q = QUAL[quality] || QUAL[1];
    const make = mode === 'make';
    const o = overlay(`<div class="p3d"><h3>${NAME[kind] || 'Деталь'} ${stars(quality)}</h3>` +
      `<p class="p3d-sub">${make ? 'Собери деталь в мастерской: точность рук решает, какое будет качество.' : 'Поставь деталь на машину: попади в паз, затяни и выставь зазор.'} Деталь: ${q.n}.</p>` +
      `<canvas id="p3c" width="520" height="320"></canvas>` +
      `<div class="p3d-hud"><b id="p3h">${STEP1[kind] || '1. Попади в паз'}</b><span id="p3s">Паз: —</span></div>` +
      `<div class="p3d-ctl" id="p3ctl"></div></div>`);
    const box = o.box, canvas = box.querySelector('#p3c'), hud = box.querySelector('#p3h'), sub = box.querySelector('#p3s'), ctl = box.querySelector('#p3ctl');
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch (e) { o.close(); return false; }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(canvas.clientWidth || 520, canvas.clientHeight || 320, false);
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#f3e7cf');
    const cam = new THREE.PerspectiveCamera(35, (canvas.clientWidth || 520) / (canvas.clientHeight || 320), 0.1, 100);
    cam.position.set(0, 2.6, 6.6); cam.lookAt(0, 0.4, 0);
    scene.add(new THREE.HemisphereLight(0xfff6e2, 0x6b5436, 1.1));
    const dl = new THREE.DirectionalLight(0xffffff, 1.5); dl.position.set(3, 6, 4); scene.add(dl);
    const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.15 });
    const bench = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.2, 4), mat('#caa877')); bench.position.y = -0.45; scene.add(bench);
    if (kind === 'wheels') {
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.36, 1.5), mat('#9a3a1b')); chassis.position.y = 0.32; scene.add(chassis);
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.4, 16), mat('#6e4b2c'));
      axle.rotation.z = Math.PI / 2; axle.position.set(0, 0.32, 0); scene.add(axle);
    } else if (kind === 'axle') {
      for (const x of [-1.5, 1.5]) {
        const s = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.9), mat('#7a4f2a'));
        s.position.set(x, 0.3, 0); scene.add(s);
      }
    } else if (kind === 'engine') {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 1.6), mat('#7a4f2a')); frame.position.y = 0.05; scene.add(frame);
    } else {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.2, 1.6), mat('#7a4f2a')); frame.position.y = 0.05; scene.add(frame);
    }
    const part = partMesh(THREE, kind);
    part.position.set(2.2, kind === 'wheels' ? 0.32 : 0.2, 0);
    scene.add(part);
    const bolts = [];
    for (let i = 0; i < 4; i++) {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), mat('#8a7a68'));
      b.position.set(-0.3 + (i % 2) * 0.6, 0.15, -0.3 + Math.floor(i / 2) * 0.6);
      scene.add(b); bolts.push(b);
    }
    let raf = 0, phase = 1, startX = 2.2, startClient = 0, dragging = false, traf = 0;
    const acc = [0, 0, 0];
    const draw3 = () => renderer.render(scene, cam);
    const loop = () => { if (!box.isConnected) return; draw3(); raf = requestAnimationFrame(loop); };
    loop();
    const scaleX = () => 7 / (canvas.clientWidth || 520);
    canvas.addEventListener('pointerdown', (e) => { if (phase !== 1) return; dragging = true; startClient = e.clientX; startX = part.position.x; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging || phase !== 1) return;
      part.position.x = Math.max(-0.5, Math.min(2.3, startX + (e.clientX - startClient) * scaleX()));
    });
    canvas.addEventListener('pointerup', () => {
      if (!dragging || phase !== 1) return;
      dragging = false;
      acc[0] = Math.max(0, Math.min(100, Math.round(100 - Math.abs(part.position.x) * 110)));
      phase = 2; hud.textContent = '2. Затяни крепление — останови в зелёной зоне';
      sub.textContent = `Паз: ${acc[0]}%`;
      bolts.forEach((b) => b.material.color.set('#c9a227'));
      ctl.innerHTML = `<div class="p3d-track"><div class="p3d-zone"></div><div class="p3d-mark" id="p3mark"></div></div><button type="button" class="hero-b main" id="p3stop">Затянуть</button>`;
      const mark = ctl.querySelector('#p3mark');
      let pos = 0, dir = 1;
      const step = () => { if (!box.isConnected) return; pos += dir * 2.8; if (pos > 100) { pos = 100; dir = -1; } if (pos < 0) { pos = 0; dir = 1; } mark.style.left = pos + '%'; traf = requestAnimationFrame(step); };
      step();
      ctl.querySelector('#p3stop').onclick = () => {
        cancelAnimationFrame(traf);
        acc[1] = Math.max(0, Math.min(100, Math.round(100 - Math.abs(pos - 50) * 5)));
        phase = 3; hud.textContent = '3. Выставь зазор';
        sub.textContent = `Паз: ${acc[0]}% · Затяжка: ${acc[1]}%`;
        const target = 32 + Math.round(Math.random() * 36);
        ctl.innerHTML = `<div class="p3d-gap-scale"><span>меньше</span><span class="p3d-gap-zone" style="left:${target}%"></span><span>больше</span></div>` +
          `<input type="range" min="0" max="100" value="0" id="p3gap"><button type="button" class="hero-b main" id="p3done">Готово</button>`;
        const gap = ctl.querySelector('#p3gap');
        gap.oninput = () => { part.position.x = ((+gap.value - 50) / 50) * 0.1; };
        ctl.querySelector('#p3done').onclick = () => {
          cancelAnimationFrame(raf); cancelAnimationFrame(traf);
          acc[2] = Math.max(0, Math.min(100, Math.round(100 - Math.abs(+gap.value - target) * 3)));
          const pos1 = acc[0], timing = Math.round((acc[1] + acc[2]) / 2);
          o.close();
          if (onDone) onDone({ pos: pos1, timing });
        };
      };
    });
    return true;
  }
  window.Parts3D = { open, stars, NAME, QUAL };
})();
