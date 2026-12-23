import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => { t = clamp(t); return t * t * t * (t * (6 * t - 15) + 10); };
const span = (v, a, b) => clamp((v - a) / (b - a));
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const B = (x, y, z) => V(x, z, -y);              // model files use z up, the page uses y up
const rnd = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(7);

/* ---------- words ---------- */
let L = 'ru', T = TEXT.ru;
const SEC = ['hero', 'problem', 'survival', 'dive', 'explode', 'try', 'science', 'built', 'v2', 'path', 'money', 'team'].map(id => document.getElementById(id));
const RATE = ['49,1', '22,2', '10,7', '3,5'];
function setLang(l) {
  L = l; T = TEXT[l]; document.documentElement.lang = l;
  $$('[data-i]').forEach(e => { if (T[e.dataset.i] != null) e.textContent = T[e.dataset.i]; });
  $$('.lang button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === l));
  const steps = (el, a) => { $(el).innerHTML = a.map(([b, s], i) => `<li><i class="num" style="font-style:normal">${i + 1}</i><b>${b}</b><span><em>${s}</em></span></li>`).join(''); };
  steps('#eSteps', T.e); steps('#vSteps', T.v); steps('#rSteps', T.r);
  $('#tags').innerHTML = RATE.map((r, i) => `<div><p class="num">${l === 'en' ? r.replace(',', '.') : r}%</p><span>${['I', 'II', 'III', 'IV'][i]} ${T.stage}</span></div>`).join('');
  $('#faq').innerHTML = T.q.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('');
  $('#tour').textContent = touring ? T.stop : T.tour;
  try { localStorage.setItem('gd-lang', l); } catch (e) {}
  split(); if (window.ScrollTrigger) ScrollTrigger.refresh();
}
/* headlines rise word by word when they arrive */
let tweens = [];
function split() {
  tweens.forEach(t => { t.scrollTrigger && t.scrollTrigger.kill(); t.kill(); }); tweens = [];
  if (calm || !window.gsap) return;
  $$('main h2').forEach(h => {
    if (h.closest('.cap')) return;
    const words = h.textContent.trim().split(/\s+/);
    h.innerHTML = words.map(w => `<span class="w"><i>${w}</i></span>`).join(' ');
    tweens.push(gsap.from(h.querySelectorAll('i'), { yPercent: 105, duration: .9, ease: 'power4.out', stagger: .06, scrollTrigger: { trigger: h.closest('section'), start: 'top 45%' } }));
  });
}

/* ---------- smooth scroll ---------- */
let lenis = null, speed = 0, touring = false;
gsap.registerPlugin(ScrollTrigger);
if (!calm && window.Lenis) {
  lenis = window.gdLenis = new Lenis({ lerp: .09, anchors: true });
  lenis.on('scroll', e => { speed = Math.abs(e.velocity); ScrollTrigger.update(); });
  gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
}
$('#tour').onclick = () => {
  if (touring) return stopTour();
  touring = true; $('#tour').textContent = T.stop;
  const end = SEC[11].offsetTop;
  if (lenis) { lenis.scrollTo(0, { immediate: true }); lenis.scrollTo(end, { duration: 60, easing: t => t, onComplete: stopTour }); }
  else { scrollTo(0, 0); touring = false; $('#tour').textContent = T.tour; }
};
function stopTour() { if (!touring) return; touring = false; $('#tour').textContent = T.tour; if (lenis) { lenis.stop(); lenis.start(); } }
['wheel', 'touchstart', 'keydown'].forEach(n => addEventListener(n, e => { if (touring && !(e.target.closest && e.target.closest('#tour'))) stopTour(); }, { passive: true }));

$$('.lang button').forEach(b => b.onclick = () => setLang(b.dataset.l));
{ let l = 'ru'; try { l = localStorage.getItem('gd-lang') || 'ru'; } catch (e) {} setLang(TEXT[l] ? l : 'ru'); }
try { const q = qrcode(0, 'M'); q.addData('https://zhezguys-p3yy.vercel.app'); q.make(); $('#qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); $$('#qr path').forEach(p => p.setAttribute('fill', '#143a3e')); $$('#qr rect').forEach(p => p.setAttribute('fill', 'transparent')); } catch (e) { $('#qr').remove(); }
$('#bars').innerHTML = ['2', '3', '4', '5', '6', '7', '8', '9', '135'].map(n => `<div><u><i></i></u>${n}</div>`).join('');

/* ---------- where we are: section i holds S = 2i … 2i+1, the way to the next one 2i+1 … 2i+2 ---------- */
let W = innerWidth, H = innerHeight, tall = false, tops = [];
function measure() {
  W = innerWidth; H = innerHeight; tall = W <= 820 || W < H;
  tops = SEC.map(s => ({ y: s.offsetTop, h: s.offsetHeight }));
}
function where(y) {
  for (let i = 0; i < tops.length; i++) {
    const { y: a, h } = tops[i], hold = Math.max(1, h - H), next = tops[i + 1];
    if (y < a + hold) return 2 * i + span(y, a, a + hold);
    if (!next || y < next.y) return 2 * i + 1 + (next ? span(y, a + hold, next.y) : 0);
  }
  return 2 * tops.length;
}

const chrome = S => { $('header').style.visibility = S > 18.95 ? 'hidden' : ''; $('#tour').style.visibility = S < 1.3 || touring ? '' : 'hidden'; };

/* ---------- sky: soft colours that flow from section to section ---------- */
const SKY = [['#cde8e0', '#f2ecdf', '#f8d0c1'], ['#f8d0c1', '#f8e8d2', '#ddebdd'], ['#ddebdd', '#dce7ea', '#f3e2df'], ['#fbe0d2', '#fbeee0', '#f6d3c4'], ['#f3e2df', '#f5ead6', '#d6e9e0'], ['#d6e9e0', '#efeedd', '#f9dfcf'], ['#f9d9cc', '#f6ead8', '#d3e7e3'], ['#d3e7e3', '#eeeddb', '#f8d9cd'], ['#f8d9cd', '#f3ebd6', '#cfe8df'], ['#cfe8df', '#f0ead6', '#f9d5c8'], ['#f9d5c8', '#f3e5d8', '#dfe9e0'], ['#fffaf5', '#fffaf5', '#fffaf5']].map(r => r.map(c => new THREE.Color(c)));
const sky = $('#sky'), tmpC = new THREE.Color();
function paint(S) {
  const i = Math.min(SKY.length - 1, S >> 1), t = S % 2 > 1 ? ease(S % 2 - 1) : 0, n = Math.min(SKY.length - 1, i + 1);
  sky.style.background = `linear-gradient(112deg,${[0, 1, 2].map(k => '#' + tmpC.copy(SKY[i][k]).lerp(SKY[n][k], t).getHexString() + ' ' + k * 50 + '%').join(',')})`;
}

/* ---------- 3D ---------- */
let gl;
try { gl = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { $('#load').className = 'done'; }
if (gl) start();
else { const f = () => { measure(); paint(where(scrollY)); chrome(where(scrollY)); $$('.steps li').forEach(l => l.classList.add('on')); $$('#dive .cap').forEach((c, i) => { c.style.cssText = 'opacity:1;visibility:visible;top:' + (12 + i * 28) + 'svh;bottom:auto'; }); }; f(); addEventListener('scroll', f, { passive: true }); }

async function start() {
  gl.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 820 ? 1.5 : 1.75));
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
  gl.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 2, 9000);
  scene.environment = new THREE.PMREMGenerator(gl).fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .55;
  const sun = new THREE.DirectionalLight('#fff3ea', 1.45), fill = new THREE.DirectionalLight('#ffd2b8', .55);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 9; sun.shadow.bias = -.0006; sun.shadow.normalBias = 1.2;
  Object.assign(sun.shadow.camera, { left: -420, right: 420, top: 420, bottom: -420, near: 50, far: 2200 });
  scene.add(sun, sun.target, fill, fill.target);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40000, 6000).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: '#4b3a33', opacity: .15 }));
  floor.receiveShadow = true; scene.add(floor);

  /* materials: soft versions of the real colours */
  const M = {}, look = { white: ['#efebe6', .5], black: ['#1d2426', .4], gray: ['#90a5a2', .6], pcb: ['#4fa79b', .45], pcb2: ['#2f7f78', .4], steel: ['#d4dad9', .24, 1], mesh: ['#b9c1c0', .5, 1], dark: ['#35575a', .5], lg: ['#d3dad8', .5], org: ['#f29c86', .45], gold: ['#d8b46a', .3, 1], bez: ['#173234', .5], lcd: ['#14737a', .5], hole: ['#22393b', .9], red: ['#ee7f69', .35], bl: ['#8f9add', .45], stomach: ['#f3a894', .3], mi: ['#8ccbbe', .3], wh: ['#f3efea', .34], inn: ['#e8f3ee', .6], sg: ['#9cc9be', .35], dk: ['#173e42', .3], met: ['#d5dad9', .25, 1], pe: ['#f4a896', .3], w: ['#fbf8f4', .35], go: ['#f3cb86', .3] };
  const mat = (n, m) => {
    if (M[n]) return M[n];
    if (n === 'ui') { const t = new THREE.TextureLoader().load('ui.jpg'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return M[n] = new THREE.MeshBasicMaterial({ map: t }); }
    if (n === 'tube' || n === 'clr') return M[n] = new THREE.MeshPhysicalMaterial({ color: '#eef4f5', roughness: .12, transparent: true, opacity: n === 'tube' ? .34 : .26, side: THREE.DoubleSide, depthWrite: false });
    const s = look[n]; return M[n] = s ? new THREE.MeshPhysicalMaterial({ color: s[0], roughness: s[1], metalness: s[2] || 0, clearcoat: /stomach|mi|pe|wh|go/.test(n) ? .5 : 0, clearcoatRoughness: .3 }) : new THREE.MeshStandardMaterial({ color: m ? m.color : '#fff', roughness: .5 });
  };
  const soft = (c, r = .3) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: .5, clearcoatRoughness: .3 });

  /* load the model with honest progress */
  let buf;
  try {
    const res = await fetch('scene.glb'); if (!res.ok) throw new Error(res.status);
    const total = 2411332, rd = res.body.getReader(), parts = []; let got = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; $('#load i').style.width = Math.min(100, got / total * 100) + '%'; }
    buf = await new Blob(parts).arrayBuffer();
  } catch (e) { $('#load').className = 'done'; console.error('model', e); return; }
  const gltf = await new GLTFLoader().parseAsync(buf, '');
  gltf.scene.updateMatrixWorld(true);
  const plain = mesh => {                       // full floats, position baked in
    const g = new THREE.BufferGeometry(), s = mesh.geometry;
    for (const k of ['position', 'normal', 'uv']) { const a = s.attributes[k]; if (!a) continue; const n = a.itemSize, f = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) f[i * n + j] = a.getComponent(i, j); g.setAttribute(k, new THREE.BufferAttribute(f, n)); }
    g.setIndex(s.index); return g.applyMatrix4(mesh.matrixWorld);
  };
  const part = name => {
    const out = new THREE.Group(); gltf.scene.getObjectByName(name).traverse(m => {
      if (!m.isMesh) return; const k = new THREE.Mesh(plain(m), mat(m.material.name, m.material)); k.castShadow = !/tube|clr|ui/.test(m.material.name); k.receiveShadow = k.castShadow; out.add(k);
    }); return out;
  };

  /* the device: five layers */
  const device = new THREE.Group(), lay = {};
  for (const n of ['base', 'inner', 'lid', 'sens', 'chamber', 'tubes']) device.add(lay[n] = part(n));
  const lcdC = document.createElement('canvas'); lcdC.width = 640; lcdC.height = 164; const lx = lcdC.getContext('2d'), lcdT = new THREE.CanvasTexture(lcdC); lcdT.colorSpace = THREE.SRGBColorSpace; lcdT.anisotropy = 8;
  const lcdM = new THREE.Mesh(new THREE.PlaneGeometry(61.2, 15.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: lcdT })); lcdM.position.copy(B(47.5, 85.5, 71.7)); lay.lid.add(lcdM);
  let lcdWas = '';
  const lcd = (a, b) => { if (lcdWas === a + b) return; lcdWas = a + b; lx.fillStyle = '#137a80'; lx.fillRect(0, 0, 640, 164); lx.fillStyle = '#eafffb'; lx.font = '700 58px "Courier New",monospace'; lx.textAlign = 'center'; lx.fillText(a, 320, 66); lx.fillText(b, 320, 138); lcdT.needsUpdate = true; };
  lcd('GastroDetect', 'Iske kosyldy');
  const SPOT = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) SPOT.push([135 + i * 28, 96 - j * 31]);
  const glow = SPOT.map(([x, y]) => { const m = new THREE.Mesh(new THREE.CircleGeometry(7.6, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff6d50', transparent: true, opacity: 0 })); m.position.copy(B(x, y, 91.6)); lay.sens.add(m); return m; });
  scene.add(device);

  /* stomach and its breath */
  const stomach = part('stomach'); stomach.position.copy(B(372, 34, 30)); stomach.scale.setScalar(.5); stomach.rotation.y = -20 * Math.PI / 180; stomach.children.forEach(m => { m.receiveShadow = false; }); scene.add(stomach);
  const ballG = new THREE.IcosahedronGeometry(1, 3), ballM = soft('#ffffff', .25), PAL = ['#ffffff', '#f9c3a9', '#a9dacf', '#ee8a75'].map(c => new THREE.Color(c)), O = new THREE.Object3D();
  const balls = (n, g = ballG) => { const m = new THREE.InstancedMesh(g, ballM, n); m.frustumCulled = false; m.castShadow = true; for (let i = 0; i < n; i++) m.setColorAt(i, PAL[i % 4]); return m; };
  const airLine = new THREE.CatmullRomCurve3([[366, 36, 168], [364, 32, 188], [350, 16, 204], [326, -10, 204], [300, -34, 182], [274, -54, 142], [250, -72, 94], [222, -84, 50], [196, -78, 18], [181, -58, 7], [189, -44, 5]].map(p => B(...p)));
  const airW = [4, 7, 12, 16, 18, 17, 14, 11, 8, 4, 1.5], AN = innerWidth < 820 ? 170 : 280;
  const air = balls(AN), airD = Array.from({ length: AN }, () => ({ t: rnd(), v: .6 + rnd() * .6, a: rnd() * 6.28, b: rnd() * 2 - 1, r: 1.1 + rnd() ** 2 * 3.4, q: .3 + rnd() * .7 })); scene.add(air);
  const AP = airLine.getSpacedPoints(200);

  /* inside the tube */
  const tubePts = TUBE.map(p => B(...p)); tubePts.push(B(228, 82, 86), B(216, 82, 86), B(206, 81.5, 88), B(200, 81, 94.6));
  const tubeLine = new THREE.CatmullRomCurve3([B(120, -92, 12), B(166, -62, 6), ...tubePts]), TP = tubeLine.getSpacedPoints(600);
  const at = t => { const f = clamp(t) * 600, i = Math.min(599, f | 0); return TP[i].clone().lerp(TP[i + 1], f - i); };
  const IN = 220, inn = balls(IN, new THREE.IcosahedronGeometry(1, innerWidth < 820 ? 2 : 4)), innD = Array.from({ length: IN }, () => ({ t: rnd(), v: .7 + rnd() * .5, a: rnd() * 6.28, q: .55 + rnd() * .42, r: .13 + rnd() ** 2 * .4 })); inn.castShadow = false; device.add(inn);
  const rings = new THREE.InstancedMesh(new THREE.TorusGeometry(3.02, .035, 6, 48), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .7 }), 64); rings.frustumCulled = false; device.add(rings);
  for (let i = 0; i < 64; i++) { const t = .2 + i / 64 * .7, p = at(t); O.position.copy(p); O.lookAt(at(t + .004)); O.scale.setScalar(1); O.updateMatrix(); rings.setMatrixAt(i, O.matrix); }

  /* one hundred stomachs */
  const XB = 1700, XC = 3400, XD = 5100, XP = 6800, XV = 8500, XR = 10200;
  let mini; { const src = gltf.scene.getObjectByName('stomachLow'); let g; src.traverse(m => { if (m.isMesh) g = plain(m); }); g.translate(12, -143, 0); mini = new THREE.InstancedMesh(g, soft('#ffffff'), 100); mini.frustumCulled = false; scene.add(mini); }
  const spin = Array.from({ length: 100 }, () => [rnd() * .5 - .25, rnd() * .16 - .08]), pink = new THREE.Color('#ee8a75'), mint = new THREE.Color('#a4d8cc');
  for (let i = 0; i < 100; i++) mini.setColorAt(i, mint);

  /* four tubes, filled to the real percentage */
  const glass = new THREE.MeshPhysicalMaterial({ color: '#f4fbfa', roughness: .08, transparent: true, opacity: .13, side: THREE.DoubleSide, depthWrite: false }), rimM = soft('#ffffff');
  const cups = new THREE.Group(); scene.add(cups); cups.position.x = XC;
  const cupX = k => (k - 1.5) * (tall ? 88 : 112);
  const cup = [0, 1, 2, 3].map(k => { const g = new THREE.Group(), c = new THREE.Mesh(new THREE.CylinderGeometry(34, 34, 303, 96, 1, true), glass); c.position.y = 152; g.add(c); for (const y of [2, 303]) { const r = new THREE.Mesh(new THREE.TorusGeometry(34.4, 1.7, 14, 96).rotateX(Math.PI / 2), rimM); r.position.y = y; r.castShadow = true; g.add(r); } const b = new THREE.Mesh(new THREE.CylinderGeometry(33.6, 33.6, 2.4, 96), rimM); b.position.y = 1.4; g.add(b); cups.add(g); return g; });
  const pour = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), ballM, PACK.length); pour.frustumCulled = false; pour.castShadow = true; cups.add(pour);
  PACK.forEach((p, i) => pour.setColorAt(i, PAL[(i * 7 + (p[0] | 0)) % 4]));
  const rank = [0, 1, 2, 3].map(k => PACK.filter(p => p[0] === k).length), seen = [0, 0, 0, 0], order = PACK.map(p => seen[p[0]]++ / Math.max(...rank));

  /* 44 people */
  let folk; { const pr = [[0, 0], [14.5, 0], [15.8, 1.2], [16, 3.5], [15.2, 7], [12.6, 15], [10.2, 25], [8.7, 35], [7.9, 42], [6.6, 46.5], [.01, 48]].map(p => new THREE.Vector2(...p)); const a = new THREE.LatheGeometry(pr, 40), h = new THREE.SphereGeometry(11.6, 32, 24); h.translate(0, 56, 0); folk = new THREE.InstancedMesh(mergeGeometries([a, h]), soft('#ffffff'), 44); folk.frustumCulled = false; folk.castShadow = folk.receiveShadow = true; scene.add(folk); }
  const pale = new THREE.Color('#fbf7f2'); for (let i = 0; i < 44; i++) folk.setColorAt(i, pale);

  /* version 2.0 */
  const next = new THREE.Group(); const ui = part('v2ui'); next.add(part('v2'), ui);
  ui.traverse(m => { if (!m.isMesh) return; const g = m.geometry, p = g.attributes.position; g.computeBoundingBox(); const b = g.boundingBox, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - b.min.x) / (b.max.x - b.min.x); uv[i * 2 + 1] = (p.getY(i) - b.min.y) / (b.max.y - b.min.y); } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }); next.position.x = XV; scene.add(next);

  /* the stairs */
  const road = new THREE.Group(); road.position.x = XR; scene.add(road);
  const SH = [24, 62, 100, 138], SX = i => i * 150 - 225;
  ['#f6b9a8', '#f8d3b4', '#d6e3cf', '#a9d9cd'].forEach((c, i) => { const m = new THREE.Mesh(new RoundedBoxGeometry(146, SH[i], 124, 5, 5), soft(c, .5)); m.position.set(SX(i), SH[i] / 2, 0); m.castShadow = m.receiveShadow = true; road.add(m); });
  { const s = device.clone(true); s.traverse(o => { if (o.isInstancedMesh) o.visible = false; }); s.scale.setScalar(.44); s.rotation.y = -.3; s.position.set(SX(0) - 48, SH[0], 24); road.add(s); road.userData.mini = s; }
  { const pr = [[.01, 0], [26, 0], [29, 2], [30, 5], [28, 12], [12, 46], [10, 52], [10, 72], [12.5, 74]].map(p => new THREE.Vector2(...p)), f = new THREE.Mesh(new THREE.LatheGeometry(pr, 72), glass); f.position.set(SX(1), SH[1], 0); road.add(f); const n = 230, b = balls(n, new THREE.IcosahedronGeometry(1, 2)); for (let i = 0; i < n; i++) { const y = 3 + rnd() ** 1.3 * 24, R = (y < 5 ? 27 : 29.5 - (y - 5) * .52) - 3.2, a = rnd() * 6.28, q = Math.sqrt(rnd()) * R; O.position.set(SX(1) + q * Math.cos(a), SH[1] + y, q * Math.sin(a)); O.rotation.set(0, 0, 0); O.scale.setScalar(2.5); O.updateMatrix(); b.setMatrixAt(i, O.matrix); } road.add(b); }
  const cross = new THREE.Group(); { const t = new THREE.Mesh(new RoundedBoxGeometry(66, 66, 16, 6, 7), rimM), a = new THREE.Mesh(new RoundedBoxGeometry(15, 42, 7, 4, 3), soft('#8ccbbe')), b = new THREE.Mesh(new RoundedBoxGeometry(42, 15, 6.6, 4, 3), soft('#8ccbbe')); a.position.z = b.position.z = 9; cross.add(t, a, b); cross.position.set(SX(2), SH[2] + 34, 0); }
  const medal = new THREE.Group(); { const d = new THREE.Mesh(new THREE.CylinderGeometry(34, 34, 12, 96).rotateX(Math.PI / 2), soft('#f4a896')), bar = (x1, y1, x2, y2) => { const n = Math.hypot(x2 - x1, y2 - y1), m = new THREE.Mesh(new THREE.CapsuleGeometry(3.8, n, 8, 20), rimM); m.position.set((x1 + x2) / 2, (y1 + y2) / 2, 7); m.rotation.z = Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2; return m; }; medal.add(d, bar(-15, 2, -4, -10), bar(-4, -10, 17, 14)); medal.position.set(SX(3), SH[3] + 35, 0); }
  [cross, medal].forEach(g => { g.traverse(o => { if (o.isMesh) o.castShadow = true; }); road.add(g); });

  /* loose air that keeps the long flights alive */
  const DN = 90, dust = balls(DN); dust.castShadow = false; const dustD = Array.from({ length: DN }, () => [rnd() * 2 - 1, rnd() * 2 - 1, rnd(), 1.5 + rnd() ** 2 * 7]); scene.add(dust);

  function arrange() {                          // layouts that depend on the screen shape
    cup.forEach((g, k) => { g.position.x = cupX(k); });
    folkAt = Array.from({ length: 44 }, (_, i) => { const g = i < 16 ? 0 : 1, n = g ? i - 16 : i, c = n >> 2, r = n % 4; return tall ? [XP + (g ? c * 40 - 120 : c * 40 - 60), g ? 90 + r * 40 : -110 + r * 40] : [XP + (g ? c * 47 - 10 : c * 47 - 272), r * 47 - 70]; });
  }
  let folkAt = [];

  /* ---------- camera ---------- */
  const view = { p: V(0, 0, 0), l: V(0, 0, 0), f: 28, x: 0, y: 0 };
  /* a frame: look from azimuth/elevation at a target, far enough to fit w×h millimetres into the free part of the screen */
  const frame = (o, az, el, w, h, tx, ty, tz, side = 'c', f = 28) => {
    const free = tall ? { w: .9, h: side === 'full' ? .8 : .47 } : side === 'l' || side === 'r' ? { w: .54, h: .8 } : side === 'low' ? { w: .84, h: .6 } : side === 'full' ? { w: .9, h: .8 } : { w: .86, h: .62 };
    const k = Math.tan(f * Math.PI / 360), d = Math.max(h / (2 * k * free.h), w / (2 * k * (W / H) * free.w)), a = az * Math.PI / 180, e = el * Math.PI / 180;
    o.l.copy(B(tx, ty, tz)); o.p.copy(B(tx + Math.sin(a) * Math.cos(e) * d, ty - Math.cos(a) * Math.cos(e) * d, tz + Math.sin(e) * d)); o.f = f;
    o.x = tall ? 0 : side === 'r' ? .2 : side === 'l' ? -.2 : 0; o.y = tall ? (side === 'full' ? 0 : side === 'low' ? -.02 : .15) : side === 'low' ? -.13 : side === 'c' ? -.06 : 0; return o;
  };
  const F = () => ({ p: V(), l: V(), f: 28, x: 0, y: 0 }), fa = F(), fb = F();
  function dive(o, t) {                         // fly through the tube itself
    const u = lerp(.0, 1, t); o.p.copy(at(u)); o.p.x += XD;
    o.l.copy(at(Math.min(1, u + .035))); o.l.x += XD;
    if (u > .9) { const e = ease(span(u, .9, 1)), c = B(150, 62, 80); c.x += XD; o.l.lerp(c, e); if (u >= .965) o.l.copy(o.l); }
    o.f = lerp(38, 74, ease(span(t, 0, .2))); o.x = 0; o.y = 0; return o;
  }
  function shot(i, t, o) {
    switch (i) {
      case 0: frame(o, lerp(-20, -6, t), lerp(17, 13, t), 440, 215, 206, 20, 86, 'low'); if (!tall) o.x = .16; return o;
      case 1: return tall ? Object.assign(frame(o, lerp(-10, 8, t), 3, 750, 1010, XB, 0, 495, 'c'), { y: -.18 }) : Object.assign(frame(o, lerp(-16, 12, t), 4, 1560, 560, XB, 0, 250, 'low'), { y: -.17 });
      case 2: frame(o, lerp(-14, 14, t), 9, tall ? 360 : 430, 330, XC, 0, 156, 'r'); if (tall) o.y = -.17; return o;
      case 3: if (t < .13) { frame(fa, 40, 15, 300, 150, XD + 205, 0, 40, tall ? 'c' : 'r'); dive(fb, .02); return mix(o, fa, fb, ease(t / .13)); } return dive(o, lerp(.02, 1, ease(span(t, .13, .97)) * .35 + span(t, .13, .97) * .65));
      case 4: return frame(o, lerp(-30, -14, t), lerp(26, 31, t), 310, tall ? 420 : 375, XD + 128, 40, 172, 'r');
      case 5: frame(o, lerp(-34, -16, t), 34, 300, tall ? 400 : 190, XD + 128, 40, tall ? 92 : 74, 'l'); if (tall) o.y = .29; return o;
      case 6: return tall ? Object.assign(frame(o, lerp(-12, 10, t), 34, 330, 420, XP, -10, 20, 'c'), { y: -.1 }) : frame(o, lerp(-10, 10, t), 25, 600, 205, XP, 0, 20, 'c');
      case 7: return frame(o, 0, 10, 700, 400, lerp(XP + 700, XV - 900, t), 0, 260, 'c');
      case 8: return frame(o, lerp(-38, 26, t), lerp(14, 20, t), 250, 265, XV, 0, 124, 'r');
      case 9: { frame(fa, -10, 14, 250, 200, XR + lerp(-215, 215, ease(span(t, .02, .78))), 0, lerp(56, 150, ease(span(t, .02, .78))), 'c'); if (t < .78) return Object.assign(o, { f: fa.f, x: fa.x, y: fa.y, p: o.p.copy(fa.p), l: o.l.copy(fa.l) }); frame(fb, 0, 13, 640, 250, XR, 0, 100, 'c'); return mix(o, fa, fb, ease(span(t, .78, 1))); }
      default: return frame(o, 4, 12, 900, 420, XR + 500, 0, 300, 'c');
    }
  }
  const mix = (o, a, b, t) => { o.p.lerpVectors(a.p, b.p, t); o.l.lerpVectors(a.l, b.l, t); for (const k of ['f', 'x', 'y']) o[k] = lerp(a[k], b[k], t); return o; };
  const ga = F(), gb = F();
  function aim(S) {
    const i = Math.min(11, S >> 1), u = S - 2 * i;
    if (u <= 1) shot(i, u, view); else mix(view, shot(i, 1, ga), shot(i + 1, 0, gb), ease(u - 1));
    cam.position.copy(view.p); cam.lookAt(view.l); cam.fov = view.f; cam.aspect = W / H; cam.near = S > 6 && S < 8 ? .25 : 4;
    cam.setViewOffset(W, H, -view.x * W, view.y * H, W, H);
  }

  /* ---------- the simulation ---------- */
  const sim = { on: false, t: 0, kind: 0, v: Array(9).fill(0) }, AIM = [[.3, .25, .22, .28, .26, .2, .18, .24, .32], [.35, .62, .3, .4, .33, .28, .22, .55, .78]], state = $('#state');
  const run = k => { sim.on = true; sim.t = 0; sim.kind = k; $('#try').classList.toggle('odd', !!k); $('#b0').disabled = $('#b1').disabled = true; };
  $('#b0').onclick = () => run(0); $('#b1').onclick = () => run(1);
  const bars = $$('#bars i');
  function simulate(dt) {
    if (!sim.on) return; sim.t += dt; const s = sim.t, ph = s < 1.6 ? 0 : s < 4.8 ? 1 : s < 8.4 ? 2 : 3;
    sim.v = sim.v.map((v, i) => { const goal = ph === 1 ? AIM[sim.kind][i] : ph === 0 || ph === 2 ? .04 : v; return v + (goal - v) * (1 - Math.exp(-dt * (ph === 1 ? 1.7 + i * .16 : 1.1))); });
    if (ph === 1) sim.top = sim.v.slice(); if (ph === 3) sim.v = sim.top;
    state.textContent = ph === 3 ? T.st[3 + sim.kind] : T.st[ph] + ' (' + T.fast + ')';
    lcd(['Taza aua', 'URLENIZ!', 'Tazartu', 'Dayin'][ph], ph === 3 ? 'demo' : [30 - s / 1.6 * 30, 60 - (s - 1.6) / 3.2 * 60, 90 - (s - 4.8) / 3.6 * 90][ph].toFixed(0) + ' s');
    bars.forEach((b, i) => { b.style.height = 4 + sim.v[i] * 118 + '%'; });
    if (ph === 3) { sim.on = false; $('#b0').disabled = $('#b1').disabled = false; }
  }

  /* ---------- step lists with a line to the real part ---------- */
  const wire = $('#wire path'), dot = $('#wire circle'), pt = V();
  const lift = { z: 0, c: 0 };
  const spots = {
    4: [() => [193, -44, 5 + lift.c], () => [219, 78, 90 + lift.c], () => [163, 34, 91 + lift.z], () => [195, 30, 10 + lift.i], () => [47, 85, 72 + lift.z], () => [34, 40, 40 + lift.i]],
    8: [() => [-60, -12, 214], () => [0, 34, 88], () => [-28, -46, 42]], 9: [() => [SX(0) - 40, -20, 60], () => [SX(1), -10, 90], () => [SX(2), -12, 134], () => [SX(3), -10, 172]]
  };
  const lists = { 4: '#eSteps', 8: '#vSteps', 9: '#rSteps' }, base = { 4: XD, 8: XV, 9: XR };
  function guide(S) {
    const i = S >> 1, u = S - 2 * i, fn = spots[i]; let d = '';
    if (fn && u <= 1) {
      const li = $$(lists[i] + ' li'), n = fn.length, from = i === 4 ? .16 : .04, to = i === 9 ? .82 : 1, k = Math.min(n - 1, Math.floor(span(u, from, to) * n)), all = i === 9 && u > .9 && !tall;
      li.forEach((e, j) => e.classList.toggle('on', all || (u > from - .06 && j === k)));
      if (u > from && !all && li[k]) {
        pt.copy(B(...fn[k]())); if (i === 8) pt.applyAxisAngle(V(0, 1, 0), next.rotation.y); pt.x += base[i]; pt.project(cam);
        const x = (pt.x + 1) / 2 * W, y = (1 - pt.y) / 2 * H, r = li[k].querySelector('b').getBoundingClientRect();
        if (tall) d = 'M0 0'; else if (i === 9) d = `M${x} ${y}V${r.top - 26}H${r.left + 14}V${r.top - 6}`; else { const sx = r.left + li[k].querySelector('b').firstChild.length * 11 + 34, sy = r.top + r.height / 2; d = `M${Math.min(sx, r.right)} ${sy}H${Math.max(sx, x - 70)}L${x} ${y}`; }
        dot.setAttribute('cx', x); dot.setAttribute('cy', y);
      }
    }
    wire.setAttribute('d', d); dot.style.display = d ? '' : 'none';
  }

  /* ---------- every frame ---------- */
  const caps = $$('#dive .cap'), tags = () => $$('#tags div'), q = new THREE.Quaternion();
  let clock = 0, was = performance.now(), flow = 0, lastS = -1, pcWas = '';
  function draw(now) {
    const dt = clamp((now - was) / 1000, 0, .05); was = now; if (!calm) clock += dt;
    speed *= .94; flow += dt * (calm ? 0 : .05 + Math.min(.35, speed * .0045));
    const S = where(scrollY); paint(S); simulate(dt); chrome(S);
    if (S > 21.4) { if (lastS !== -2) { gl.clear(); lastS = -2; wire.setAttribute('d', ''); dot.style.display = 'none'; } return; } lastS = S;

    /* the device waits at the start, then moves on for the second half */
    device.position.x = S < 3 ? 0 : XD; device.visible = S < 1.99 || (S > 5 && S < 12); stomach.visible = air.visible = S < 1.99;
    const open = ease(span(S, 7.55, 8.35)) * (1 - ease(span(S, 9, 9.8))), peek = ease(span(S, 9.3, 9.95));
    lift.z = 160 * open; lift.i = 72 * open; lift.c = 262 * open + 95 * peek;
    lay.inner.position.y = lift.i; lay.lid.position.y = lay.sens.position.y = lift.z; lay.chamber.position.y = lay.tubes.position.y = lift.c;
    if (!sim.on && S < 9.2) lcd('GastroDetect', 'Iske kosyldy');

    if (air.visible) {
      for (let i = 0; i < AN; i++) { const a = airD[i], t = (a.t + flow * a.v) % 1, k = Math.min(199, t * 200 | 0), w = airW[Math.min(10, t * 10 | 0)], p = AP[k].clone().lerp(AP[k + 1], t * 200 - k), s = a.a + clock * .5; O.position.set(p.x + Math.cos(s) * w * a.q, Math.max(a.r, p.y + Math.sin(s * 1.3) * w * a.q), p.z + a.b * w * .8); O.scale.setScalar(a.r * Math.min(1, t * 14, (1 - t) * 9 + .3)); O.rotation.set(0, 0, 0); O.updateMatrix(); air.setMatrixAt(i, O.matrix); }
      air.instanceMatrix.needsUpdate = true; stomach.scale.setScalar(.5 * (1 + (calm ? 0 : Math.sin(clock * 1.3) * .012)));
    }
    const inside = S > 5.4 && S < 8, blow = sim.on && sim.t > 1.6 && sim.t < 4.8; inn.visible = inside || blow; rings.visible = inside;
    if (inn.visible) {
      const f = flow * (blow ? 3 : 1.6); inn.position.y = lift.c;
      for (let i = 0; i < IN; i++) { const a = innD[i], t = (a.t + f * a.v) % 1, p = at(t), s = a.a + clock * .7, w = t < .16 ? 9 * (1 - t / .16) + 2 : t > .955 ? 2.2 + (t - .955) * 330 : 2.2; let x = 0; if (t > .955) x = (t - .955) / .045; O.position.set(p.x - x * 52 * a.q, p.y + Math.sin(s) * Math.min(w, 5) * a.q, p.z + Math.cos(s) * w * a.q * (x ? 2.2 : 1)); O.scale.setScalar(a.r * (blow ? 5 : t < .16 ? 1 + (1 - t / .16) * 5 : 1 + x * 2)); O.rotation.set(0, 0, 0); O.updateMatrix(); inn.setMatrixAt(i, O.matrix); }
      inn.instanceMatrix.needsUpdate = true;
    }
    const wake = ease(span(S, 6.86, 6.99)) * (1 - ease(span(S, 7.4, 7.9)));
    const dark = ease(span(S, 6.8, 6.95)) * (1 - ease(span(S, 7.3, 7.7))); M.gray.emissive.set('#b9d3cc'); M.gray.emissiveIntensity = dark * .42; M.steel.emissive.set('#ff7a5c'); M.steel.emissiveIntensity = wake * (.16 + .1 * Math.sin(clock * 3)); scene.environmentIntensity = .55 + dark * .35;
    glow.forEach((g, i) => { g.material.opacity = Math.max(wake * (.35 + .4 * Math.sin(clock * 3 + i * .9) ** 2), S > 9.2 && S < 11.8 ? sim.v[i] * 1.2 - .05 : 0); g.visible = g.material.opacity > .01; });

    mini.visible = S > 1 && S < 4;
    if (mini.visible) {
      const c = tall ? 10 : 20, rows = 100 / c, sc = .3, wave = span(S, 2.02, 2.72) * 60, grow = span(S, 1.2, 2);
      for (let i = 0; i < 100; i++) { const cx = tall ? i % c : i / rows | 0, ry = tall ? i / c | 0 : i % rows, on = i < 58 ? ease(wave - i) : 0, g = ease(grow * 2.2 - cx / c); O.position.set(XB + (cx - (c - 1) / 2) * 75, (rows - ry - .5) * 99, 0); O.rotation.set(0, spin[i][0] + on * Math.PI * 2 + (S - 2.5) * .5, spin[i][1]); O.scale.setScalar(sc * Math.max(.001, g) * (1 + .22 * Math.sin(on * Math.PI))); O.updateMatrix(); mini.setMatrixAt(i, O.matrix); mini.setColorAt(i, tmpC.copy(mint).lerp(pink, on)); }
      mini.instanceMatrix.needsUpdate = mini.instanceColor.needsUpdate = true;
      const n = (57.8 * span(S, 2.02, 2.72)).toFixed(1).replace('.', L === 'en' ? '.' : ',') + '%'; if (n !== pcWas) $('#pc').textContent = pcWas = n;
    }
    cups.visible = S > 3 && S < 6;
    if (cups.visible) {
      const fillUp = span(S, 3.75, 4.75) * 1.25;
      for (let i = 0; i < PACK.length; i++) { const [k, x, y, z, r] = PACK[i], e = clamp((fillUp - order[i]) / .22), fall = 1 - e * e; O.position.set(cupX(k) + x, z + 2.6 + fall * 330, -y); O.scale.setScalar(e > 0 ? r : .001); O.rotation.set(0, 0, 0); O.updateMatrix(); pour.setMatrixAt(i, O.matrix); }
      pour.instanceMatrix.needsUpdate = true;
    }
    folk.visible = S > 11 && S < 13.75;
    if (folk.visible) {
      const rise = span(S, 11.4, 12.15) * 1.5, tint = span(S, 12.2, 12.8);
      for (let i = 0; i < 44; i++) { const g = i < 16 ? 0 : 1, n = g ? i - 16 : i, ok = g ? n < 20 : n < 13, e = ease(rise - (folkAt[i][0] - XP + 280) / 1200), c = ok ? ease(tint * 1.6 - n / (g ? 20 : 13) * .6) : 0; O.position.set(folkAt[i][0], (1 - e) * -90 + Math.sin(c * Math.PI) * 16, folkAt[i][1]); O.rotation.set(0, 0, 0); O.scale.setScalar(Math.max(.001, e)); O.updateMatrix(); folk.setMatrixAt(i, O.matrix); folk.setColorAt(i, tmpC.copy(pale).lerp(g ? COL2 : COL1, c)); }
      folk.instanceMatrix.needsUpdate = folk.instanceColor.needsUpdate = true;
    }
    next.visible = S > 14.5 && S < 18.3; next.rotation.y = calm ? 0 : Math.sin(clock * .5) * .05;
    road.visible = S > 17; if (road.visible) { cross.rotation.y = lerp(-1.4, 0, ease(span(S, 18.35, 18.6))) + Math.sin(clock) * .06; medal.rotation.y = lerp(3.14, 0, ease(span(S, 18.55, 18.85))) + Math.sin(clock * .9) * .06; }

    aim(S);
    dust.visible = !(S > 5.9 && S < 8) && !calm; if (dust.visible) { const show = Math.max(ease(span(S % 2, .9, 1.2)) * (1 - ease(span(S % 2, 1.8, 2))), S > 13 && S < 16 ? .9 : 0, .12); for (let i = 0; i < DN; i++) { const [a, b, c, r] = dustD[i], z = lerp(-1500, 260, c), y = ((b + 1 + clock * .012 * (1 + c)) % 2) - 1; O.position.set(cam.position.x * .0 + view.l.x + a * 1300 - ((view.l.x * .35 * c) % 700), 330 + y * 620, z); O.scale.setScalar(r * show); O.rotation.set(0, 0, 0); O.updateMatrix(); dust.setMatrixAt(i, O.matrix); } dust.instanceMatrix.needsUpdate = true; }

    sun.target.position.set(view.l.x, 0, 0); sun.position.set(view.l.x - 330, 620, 420); fill.target.position.copy(sun.target.position); fill.position.set(view.l.x + 600, 260, 200);
    sun.castShadow = !inside; floor.visible = !inside && !(S > 1.3 && S < 3.7);

    /* captions */
    const u = S - 6; [[.04, .4], [.72, .86], [.89, 1.3]].forEach(([a, b], i) => { const o = Math.min(span(u, a, a + .03), 1 - span(u, b, b + .03)); caps[i].style.opacity = o; caps[i].style.visibility = o > .01 ? 'visible' : 'hidden'; });
    if (S > 3.4 && S < 5.6) tags().forEach((e, k) => { pt.set(XC + cupX(k), tall ? 312 : 316, 0).project(cam); e.style.transform = `translate(${(pt.x + 1) / 2 * W}px,${(1 - pt.y) / 2 * H - e.offsetHeight - 6 - SEC[2].firstElementChild.getBoundingClientRect().top}px)`; e.style.opacity = ease(span(S, 3.9 + order0[k] * .3, 4.15 + order0[k] * .35)); });
    guide(S);
    gl.render(scene, cam);
  }
  const COL1 = new THREE.Color('#ee8f7b'), COL2 = new THREE.Color('#86c9bb'), order0 = [.9, .55, .25, 0];
  function size() { measure(); gl.setSize(W, H, false); $('#wire').setAttribute('viewBox', `0 0 ${W} ${H}`); arrange(); }
  let ro = 0; addEventListener('resize', () => { cancelAnimationFrame(ro); ro = requestAnimationFrame(size); }); new ResizeObserver(() => { measure(); }).observe(document.body); size();
  $('#load').className = 'done';
  window.gdDraw = () => draw(performance.now());
  if (!window.gdStill) gl.setAnimationLoop(draw);          // gdStill: single frames for screenshots

  /* the photo leans a little with the scroll */
  if (!calm) gsap.fromTo('#built img', { rotateY: -14, rotateX: 7, y: 60 }, { rotateY: 5, rotateX: -2, y: -30, ease: 'none', scrollTrigger: { trigger: '#built', start: 'top bottom', end: 'bottom top', scrub: true } });
}
