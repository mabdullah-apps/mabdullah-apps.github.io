import * as THREE from 'three';
import { RoundedBoxGeometry } from './lib/RoundedBoxGeometry.js';
import { L, TR, EN, ENTR } from './letters.js';
import amma from './amma.js';
import prayer from './prayer.js';
import more from './more.js';
import parents from './parents.js';
import read from './read.js';
import { loadHead, makeYounis, POSE } from './younis.js';
import { loadAnimals, animal, hasAnimal } from './animals.js';

const $ = id => document.getElementById(id);
const wait = ms => new Promise(r => setTimeout(r, ms));
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const lerp = THREE.MathUtils.lerp;
let S = { stars: 0, done: {} };
try { S = Object.assign(S, JSON.parse(localStorage.getItem('younis.world') || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem('younis.world', JSON.stringify(S)); } catch (e) {} };

/* ---------- sound: Younis's recorded lines, and effects made on the spot ---------- */
/* all voice lines and word pictures come in one file, pack.json, so nothing waits during play */
const PACK = {}, url = k => PACK[k] || k;
let packDone = false; const packed = fetch('pack.json').then(r => r.json()).then(a => a.forEach(o => { const s = atob(o.d), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); PACK[o.k] = URL.createObjectURL(new Blob([b], { type: o.k.endsWith('mp3') ? 'audio/mpeg' : 'image/png' })); packDone = true; })).catch(() => {});
const VA = new Audio(); let vEnd = null, ac = null, eng = null, lastSay = null;
function stopVoice() { const f = vEnd; vEnd = null; VA.pause(); if (SY && SY.speaking) SY.cancel(); $('face').classList.remove('talk'); if (f) f(); }
/* a line that is not recorded yet is read by the device's Arabic voice; adhkar never are */
const has = k => !!PACK[`v/${k}.mp3`];
function voice(k, text) {
  return new Promise(res => {
    if (k.startsWith('en:')) return speak(k.slice(3)).then(res);
    if (!has(k) && packDone) { if (/^[dk]w?_/.test(k)) { stopVoice(); return setTimeout(res, 3500); } return speak(text || '', 1).then(res); }
    stopVoice(); let ok = false; const fin = () => { if (ok) return; ok = true; $('face').classList.remove('talk'); if (vEnd === fin) vEnd = null; res(); };
    vEnd = fin; VA.onended = fin; VA.onerror = fin; setTimeout(fin, 9500);
    $('face').classList.add('talk'); VA.src = url(`v/${k}.mp3`); VA.play().catch(() => setTimeout(fin, 900));
  });
}
const SY = window.speechSynthesis; let enV = null, arV = null; const findV = () => { const al = SY.getVoices(), av = al.filter(x => /^ar/i.test(x.lang)); arV = av.find(x => /premium|enhanced|natural|google|laila|zariyah|hoda/i.test(x.name)) || av[0] || null; const v = al.filter(x => /^en/i.test(x.lang)); enV = v.find(x => /samantha|google us|aria|jenny/i.test(x.name)) || v.find(x => /en[-_]US/i.test(x.lang)) || v[0] || null; };
if (SY) { findV(); SY.onvoiceschanged = findV; }
function speak(t, ara) { return new Promise(res => { stopVoice(); if (!SY || (ara && !arV)) return setTimeout(res, 900 + (ara ? t.length * 75 : 0)); SY.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = ara ? arV.lang : 'en-US'; if (ara) u.voice = arV; else if (enV) u.voice = enV; u.rate = ara ? .85 : .8; u.pitch = 1.150; let ok = false; const fin = () => { if (ok) return; ok = true; $('face').classList.remove('talk'); if (vEnd === fin) { vEnd = null; SY.cancel(); } res(); }; vEnd = fin; u.onend = fin; u.onerror = fin; setTimeout(fin, 2600 + t.length * 90); $('face').classList.add('talk'); SY.speak(u); }); }
let sayT = 0;
function say(text, k) { lastSay = [text, k]; clearTimeout(sayT); const s = $('say'); s.textContent = text; s.classList.remove('off'); return voice(k, text).then(() => { sayT = setTimeout(() => s.classList.add('off'), 1500); }); }
$('face').onclick = () => { if (lastSay) say(...lastSay); };
function audio() { if (ac) { ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
function tone(f, d, t = 0, type = 'triangle', v = .16, f2) {
  if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f, n); if (f2) o.frequency.exponentialRampToValueAtTime(f2, n + d);
  g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(v, n + .015); g.gain.exponentialRampToValueAtTime(.0001, n + d);
  o.connect(g).connect(ac.destination); o.start(n); o.stop(n + d + .05);
}
let dingN = 0;
const FX = {
  tap: () => tone(520, .12, 0, 'sine', .2, 880), pop: () => { tone(300, .1, 0, 'square', .09, 1200); tone(900, .12, .04, 'sine', .15, 300); },
  ding: () => { const s = [523, 587, 659, 784, 880, 1047, 1175, 1319]; tone(s[dingN++ % 8], .3, 0, 'sine', .2); },
  no: () => tone(240, .25, 0, 'sine', .2, 160), whoosh: () => tone(180, .5, 0, 'sine', .14, 900),
  horn: () => { tone(415, .16, 0, 'square', .06); tone(523, .16, 0, 'square', .06); tone(415, .3, .22, 'square', .06); tone(523, .3, .22, 'square', .06); },
  win: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .45, i * .1, 'triangle', .18))
};
/* the vehicle's hum follows its speed */
function engine(speed, kind) {
  if (!ac) return;
  if (!eng) { const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 380; g.gain.value = 0; o.connect(f).connect(g).connect(ac.destination); o.start(); eng = { o, g }; }
  const base = [70, 52, 60, 95][kind || 0];
  eng.o.frequency.setTargetAtTime(base + Math.min(speed, 14) * 9, ac.currentTime, .08); eng.g.gain.setTargetAtTime(speed > .3 ? .045 : 0, ac.currentTime, .1);
}

/* ---------- 3D basics ---------- */
const R = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
document.body.prepend(R.domElement);
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const cam = new THREE.PerspectiveCamera(38, 1, .5, 300);
const look = new THREE.Vector3(), camTo = new THREE.Vector3(0, 20, 30), lookTo = new THREE.Vector3();
let scene = new THREE.Scene(), mode = '', tick = () => {}, onDown = null, onMove = null, onUp = null, run = 0, camEase = 3, refit = null;
const size = () => { const w = innerWidth, h = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); if (refit) refit(); };
addEventListener('resize', size);
/* put the camera where a half-width x half-height area is all seen */
function frame(tx, ty, tz, hw, hh, tilt, yaw = 0) {
  const t = Math.tan(cam.fov * Math.PI / 360), d = Math.max(hh / t, hw / (t * cam.aspect));
  lookTo.set(tx, ty, tz); camTo.set(tx + Math.sin(yaw) * Math.cos(tilt) * d, ty + Math.sin(tilt) * d, tz + Math.cos(yaw) * Math.cos(tilt) * d);
}
const snap = () => { cam.position.copy(camTo); look.copy(lookTo); };
const mats = {};
const M = (c, o) => { const k = c + JSON.stringify(o || ''); return mats[k] || (mats[k] = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .55, metalness: 0 }, o))); };
const mesh = (g, m, x = 0, y = 0, z = 0, sh = true) => { const o = new THREE.Mesh(g, typeof m === 'string' ? M(m) : m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; return o; };
const box = (w, h, d, c, x, y, z, r = .16) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), c, x, y, z);
const ball = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => { const b = mesh(new THREE.SphereGeometry(r, 24, 18), c, x, y, z); b.scale.set(sx, sy, sz); return b; };
const cyl = (a, b, h, c, x, y, z, n = 28) => mesh(new THREE.CylinderGeometry(a, b, h, n), c, x, y, z);
const G = (...k) => { const g = new THREE.Group(); k.forEach(x => g.add(x)); return g; };
function newScene(sky, ground, night) {
  scene.traverse(o => { if (o.geometry && !o.geometry.keep) o.geometry.dispose(); });
  scene = new THREE.Scene(); scene.background = new THREE.Color(sky); scene.fog = new THREE.Fog(sky, 60, 150);
  scene.add(new THREE.HemisphereLight(night ? '#aab4ff' : '#ffffff', ground, night ? 1.35 : 1.55));
  const s = new THREE.DirectionalLight(night ? '#cfd6ff' : '#fff1d0', night ? 1.6 : 2.2); s.position.set(-14, 26, 12); s.castShadow = true;
  s.shadow.mapSize.set(1024, 1024); Object.assign(s.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 70 }); s.shadow.bias = -.0006; s.shadow.normalBias = .04;
  scene.add(s, s.target); scene.sun = s; scene.fill = new THREE.DirectionalLight('#ffe9d8', .75); scene.add(scene.fill, scene.fill.target); anims.length = 0; return scene;
}
const anims = [];                                   /* small movements: fn(time, dt) -> false when finished */
const spring = t => t >= 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(11 * t);
function pop(o, d = 0, s = 1) { let t = -d; o.scale.setScalar(.001); anims.push((_, dt) => { t += dt; if (t > 0) o.scale.setScalar(Math.max(.001, s * spring(t))); return t < 1.300 || (o.scale.setScalar(s), false); }); return o; }
function letterTex(ch, fg, bg, ring) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, 256, 256); }
  x.font = '800 170px Baloo'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.direction = 'rtl';
  const m = x.measureText(ch), y = 128 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2, px = 128 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2;
  if (ring) { x.lineWidth = 26; x.lineJoin = 'round'; x.strokeStyle = ring; x.strokeText(ch, px, y); }
  x.fillStyle = fg; x.fillText(ch, px, y);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const CONF = ['#ffc400', '#f4584a', '#16b3b0', '#7a5cff', '#ff8fb8', '#5ecb3e'];
function confetti(x, y, z, n = 40, p = 9) {
  const g = new THREE.BoxGeometry(.3, .3, .07);
  for (let i = 0; i < n; i++) { const o = mesh(g, pick(CONF), x, y, z, false), v = new THREE.Vector3(rand(-1, 1) * p * .7, rand(.5, 1.200) * p, rand(-1, 1) * p * .7), r = rand(3, 9); let t = 0; scene.add(o);
    anims.push((_, dt) => { t += dt; v.y -= 16 * dt; v.multiplyScalar(1 - .8 * dt); o.position.addScaledVector(v, dt); o.rotation.x += r * dt; o.rotation.y += r * dt; if (t > 1.900) { scene.remove(o); return false; } }); }
}

/* ---------- toys ---------- */
POSE.drive = { hip: [0, .3, 0], chest: [0, .98, .02], neck: [0, 1.34, .02], head: [0, 2.16, .05], el: [.62, .82, .26], wr: [.34, 1.0, .72], hd: [-.35, .6, .7], pl: [-.2, -.5, .6], kn: [.2, .22, .3], an: [.2, .05, .3] };
/* younis() = the driver, sized for the toy vehicles; younis({...}) = the whole boy */
function younis(o) {
  const talk = () => $('face').classList.contains('talk');
  if (o && typeof o === 'object') { const y = makeYounis(o); if (!o.raw) anims.push((t, dt) => { y.H.rest = y.rest; y.update(t, dt, talk()); }); return y; }
  const y = makeYounis({ pose: 'drive', lod: 1 }), g = new THREE.Group(); y.scale.setScalar(.66); y.position.y = -.3; g.add(y); g.head = new THREE.Object3D(); g.Y = y; anims.push((t, dt) => { y.look = g.look || 0; y.lift = g.lift || 0; y.update(t, dt, talk()); }); return g;
}
const wheel = (x, z, r = .36) => { const w = G(cyl(r, r, .3, '#2e2a33', 0, 0, 0, 20), cyl(r * .5, r * .5, .33, '#ffe9a8', 0, 0, 0, 14)); w.rotation.z = Math.PI / 2; const g = G(w); g.position.set(x, r, z); g.spin = w; return g; };
/* every vehicle faces +z */
const VEH = [
  () => { const g = G(box(1.500, .62, 2.700, '#f4584a', 0, .62, 0, .28), box(1.300, .3, 1, '#ff8674', 0, .95, .85, .14), box(1.250, .5, .12, M('#bff0ff', { transparent: true, opacity: .7 }), 0, 1.250, .42, .05), box(1.200, .5, .3, '#c93a30', 0, 1.100, -.95, .12), ball(.17, '#fff6c9', -.45, .68, 1.340), ball(.17, '#fff6c9', .45, .68, 1.340), box(1.550, .16, .2, '#ffffff', 0, .42, 1.330, .07), box(1.550, .16, .2, '#ffffff', 0, .42, -1.330, .07));
    g.w = [[-.78, .85], [.78, .85], [-.78, -.85], [.78, -.85]].map(p => { const w = wheel(...p); g.add(w); return w; }); const y = younis(); y.position.set(0, .7, -.35); g.add(y); g.y = y; return g; },
  () => { const hull = mesh(new THREE.SphereGeometry(1, 28, 14, 0, 6.283, Math.PI / 2, Math.PI / 2), '#f4584a', 0, .85, 0); hull.scale.set(.95, .85, 1.650); const g = G(hull, cyl(1, 1, .16, '#ffffff', 0, .88, 0)); g.children[1].scale.set(.98, 1, 1.680); g.add(cyl(.86, .86, .06, '#d99a54', 0, .96, 0)); g.children[2].scale.z = 1.700;
    g.add(cyl(.06, .06, 2.900, '#8a5a34', 0, 2.200, .55)); const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(1.250, .5, 0, 2.300); const sail = mesh(new THREE.ExtrudeGeometry(sh, { depth: .07, bevelEnabled: false }), '#ffc400', 0, 1.300, .5); sail.rotation.y = -Math.PI / 2 - .5; g.add(sail); const y = younis(); y.position.set(0, .75, -.45); g.add(y); g.y = y; g.boat = 1; return g; },
  () => { const g = G(box(1.300, .4, 2.700, '#2b5f9e', 0, .5, 0, .12), cyl(.52, .52, 1.500, '#16b3b0', 0, 1.150, .5), cyl(.56, .56, .16, '#ffc400', 0, 1.150, 1.250), box(1.300, .9, .9, '#16b3b0', 0, 1.100, -.8, .14), cyl(.26, .16, .6, '#f4584a', 0, 1.900, .85), ball(.2, '#ffc400', 0, 1.680, .25), box(1.100, .3, .3, '#f4584a', 0, .4, 1.420, .1)); g.children[1].rotation.x = g.children[2].rotation.x = Math.PI / 2;
    g.w = [[-.66, .9], [.66, .9], [-.66, 0], [.66, 0], [-.66, -.9], [.66, -.9]].map(p => { const w = wheel(p[0], p[1], .32); g.add(w); return w; }); const y = younis(); y.position.set(0, 1.050, -.8); g.add(y); g.y = y; g.train = 1; return g; },
  () => { const b = cyl(.6, .75, 1.700, '#ffffff', 0, 1, -.1); b.rotation.x = Math.PI / 2; const n = cyl(.02, .6, 1, '#f4584a', 0, 1, 1.250); n.rotation.x = Math.PI / 2; const g = G(b, n, cyl(.42, .6, .4, '#5b5f78', 0, 1, -1.100)); g.children[2].rotation.x = Math.PI / 2; [-1, 1].forEach(s => g.add(box(.7, .14, .9, '#f4584a', s * .9, .9, -.7, .07))); g.add(box(.14, .8, .8, '#f4584a', 0, 1.700, -.8, .07));
    const f = mesh(new THREE.ConeGeometry(.42, 1.500, 16), new THREE.MeshBasicMaterial({ color: '#ffb52e' }), 0, 1, -2, false); f.rotation.x = -Math.PI / 2; g.add(f); g.flame = f; const y = younis(); y.position.set(0, 1.150, .1); g.add(y); g.y = y; g.rocket = 1; return g; }
];
const tree = () => pick([() => G(cyl(.16, .22, .9, '#8a5a34', 0, .45, 0), ball(.85, '#4fb53a', 0, 1.500, 0), ball(.55, '#6bcf4d', .4, 2.050, .2), ball(.5, '#3f9d31', -.45, 1.900, -.1)), () => G(cyl(.15, .2, .6, '#8a5a34', 0, .3, 0), mesh(new THREE.ConeGeometry(.95, 1.300, 20), '#2f9e58', 0, 1.100, 0), mesh(new THREE.ConeGeometry(.72, 1.100, 20), '#3bb869', 0, 1.800, 0), mesh(new THREE.ConeGeometry(.46, .9, 20), '#55cf80', 0, 2.400, 0))])();
const house = c => { const r = mesh(new THREE.ConeGeometry(1.350, 1, 4), pick(['#f4584a', '#7a5cff', '#0f8f96']), 0, 2.100, 0); r.rotation.y = Math.PI / 4; return G(box(1.700, 1.600, 1.700, c || pick(['#fff3d6', '#ffd9e4', '#d8f3ff']), 0, .8, 0, .1), r, box(.45, .8, .1, '#8a5a34', 0, .45, .86, .05), box(.35, .35, .1, '#7fd6f7', .52, 1, .86, .05), box(.35, .35, .1, '#7fd6f7', -.52, 1, .86, .05)); };
const flower = () => { const c = pick(['#ff8fb8', '#ffffff', '#ffc400', '#b79bff']), g = G(cyl(.04, .04, .5, '#3f9d31', 0, .25, 0, 6)); for (let i = 0; i < 5; i++) g.add(ball(.13, c, Math.cos(i * 1.257) * .16, .55, Math.sin(i * 1.257) * .16)); g.add(ball(.1, '#ffb000', 0, .6, 0)); return g; };
const palm = () => { const g = G(); for (let i = 0; i < 5; i++) g.add(cyl(.15, .2, .55, '#a8713d', i * i * .035, .25 + i * .48, 0, 10)); for (let i = 0; i < 7; i++) { const l = ball(1, '#3fae55', 0, 0, 0, .95, .09, .26), q = G(l); l.position.set(.8, -.16, 0); l.rotation.z = -.35; q.position.set(.56, 2.550, 0); q.rotation.y = i * .9; g.add(q); } return g; };
const cactus = () => G(cyl(.3, .34, 1.700, '#3fa66b', 0, .85, 0), ball(.3, '#3fa66b', 0, 1.700, 0), box(.75, .26, .26, '#3fa66b', .4, 1, 0, .12), cyl(.15, .15, .6, '#3fa66b', .66, 1.300, 0), ball(.13, '#ff8fb8', 0, 2, 0));
const rock = c => { const o = mesh(new THREE.DodecahedronGeometry(rand(.35, .7), 0), c || '#c8b3a0', 0, .25, 0); o.rotation.set(rand(0, 3), rand(0, 3), 0); return G(o); };
const planet = () => { const g = G(ball(rand(.6, 1.050), pick(['#ff9d5c', '#7ad0ff', '#ff86b0', '#9be36b']), 0, 1.200, 0)); const t = mesh(new THREE.TorusGeometry(1.450, .11, 8, 40), '#ffe08a', 0, 1.200, 0); t.rotation.set(1.250, .3, 0); g.add(t); return g; };
const cloud = () => { const g = G(); [[0, 0, 1], [1, -.1, .75], [-1, -.12, .8], [.4, .45, .75]].forEach(c => g.add(Object.assign(ball(c[2], M('#ffffff', { emissive: '#bcd8ee', emissiveIntensity: .35 }), c[0], c[1], 0), { castShadow: false }))); return g; };
const DOME = [[0, 1.62], [.05, 1.5], [.16, 1.36], [.42, 1.18], [.74, .92], [.97, .6], [1.06, .3], [1.02, .08], [.93, 0]];
function mosque() {
  const g = G(), gold = M('#f7b718', { metalness: .08, roughness: .3 }), wt = '#fffaf0', tl = '#0f8f96', dome = (r, x, y, z, s = 1.05) => { const d = mesh(new THREE.LatheGeometry(DOME.map(a => new THREE.Vector2(...a)), 40), gold, x, y, z); d.scale.set(r, r * s, r); g.add(d); const f = cyl(.035 * r + .012, .035 * r + .012, .42 * r, gold, x, y + 1.62 * r * s + .18 * r, z, 8); g.add(f, ball(.09 * r + .01, gold, x, y + 1.66 * r * s, z)); return y + 1.62 * r * s + .4 * r; };
  const arch = (w, hh, c, x, y, z, dp = .06) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(-w, hh * .55); s.quadraticCurveTo(-w, hh * .86, 0, hh); s.quadraticCurveTo(w, hh * .86, w, hh * .55); s.lineTo(w, 0); g.add(mesh(new THREE.ExtrudeGeometry(s, { depth: dp, bevelEnabled: false, curveSegments: 16 }), c, x, y, z)); };
  g.add(box(4, 1.750, 2.900, wt, 0, .875, 0, .1), box(4.200, .16, 3.100, '#f0dcae', 0, 1.780, 0, .06), box(4.300, .14, 3.200, '#f0dcae', 0, .07, 0, .05), cyl(1.120, 1.180, .42, wt, 0, 2.040, 0, 40), cyl(1.180, 1.180, .08, tl, 0, 2.250, 0, 40)); for (let i = 0; i < 12; i++) { const a = i * .5236; g.add(box(.16, .24, .05, tl, Math.sin(a) * 1.140, 2.040, Math.cos(a) * 1.140, .02)); g.children[g.children.length - 1].rotation.y = a; }
  const top = dome(1.050, 0, 2.270, 0), cr = new THREE.Shape(); cr.absarc(0, 0, .27, .75, 5.530, false); cr.absarc(.135, 0, .228, 5.150, 1.130, true); const c = mesh(new THREE.ExtrudeGeometry(cr, { depth: .06, bevelEnabled: false }), gold, 0, top + .3, -.03); c.rotation.z = Math.PI / 2 + .1; g.add(c);
  g.add(box(1.500, 1.650, .3, wt, 0, .82, 1.500, .06)); arch(.52, 1.420, '#f0dcae', 0, 0, 1.640); arch(.42, 1.260, tl, 0, 0, 1.690); g.add(ball(.04, gold, .1, .55, 1.770)); [-1.350, 1.350].forEach(x => { arch(.3, 1.050, '#f0dcae', x, .42, 1.420); arch(.22, .9, '#7fd6f7', x, .49, 1.450); });
  [-2.350, 2.350].forEach(x => { g.add(box(.86, .9, .86, wt, x, .45, .75, .06), cyl(.27, .33, 2.700, wt, x, 2.200, .75), cyl(.45, .34, .22, '#f0dcae', x, 3.500, .75), cyl(.47, .47, .08, tl, x, 3.640, .75), cyl(.21, .21, .55, wt, x, 3.900, .75)); for (let i = 0; i < 8; i++) g.add(cyl(.022, .022, .24, gold, x + Math.sin(i * .785) * .43, 3.770, .75 + Math.cos(i * .785) * .43, 6)); dome(.27, x, 4.160, .75, 1.250); }); return g;
}
function island(r, top, side, h = 1.600) {
  const p = [[0, 0], [r - .5, 0], [r - .12, -.12], [r, -.5], [r * .97, -h * .5], [r * .8, -h], [0, -h]].map(q => new THREE.Vector2(...q)).reverse();
  const g = mesh(new THREE.LatheGeometry(p, 72), M(side, { side: THREE.DoubleSide }), 0, 0, 0), t = mesh(new THREE.CylinderGeometry(r - .12, r - .02, .3, 72), top, 0, -.14, 0); return G(g, t);
}
function sea(c, y = -1.200) { const m = mesh(new THREE.PlaneGeometry(900, 500), M(c, { roughness: .25 }), -90, y, 0, false); m.rotation.x = -Math.PI / 2; return m; }

/* ---------- the iris: the picture closes to a circle and opens on the next place ---------- */
let going = false, leave = null;
async function go(fn) {
  if (going) return; going = true; FX.whoosh(); stopVoice(); engine(0);
  const i = $('iris'), D = Math.hypot(innerWidth, innerHeight) + 20; i.style.visibility = 'visible';
  const z = (a, b, ms) => new Promise(r => { const t0 = performance.now(); (function s() { const k = Math.min(1, (performance.now() - t0) / ms), e = k * k * (3 - 2 * k); i.style.width = i.style.height = lerp(a, b, e) + 'px'; k < 1 ? requestAnimationFrame(s) : r(); })(); });
  await z(D, 0, 420); run++; ['title', 'word', 'acts', 'next', 'prev', 'slots'].forEach(k => $(k).hidden = true); $('say').classList.add('off'); refit = onDown = onMove = onUp = null; tick = () => {};
  if (leave) { const f = leave; leave = null; f(); } document.body.classList.remove('wd'); fn(); snap(); PA.turn(); await wait(120); going = false; await z(0, D, 520); i.style.visibility = 'hidden';
}

/* ---------- the world: islands in the sea ---------- */
let isl = 0;
function world() {
  mode = 'world'; document.body.classList.add('wd'); newScene('#8fdcff', '#5fb0c9'); scene.add(sea('#22b5d6')); camEase = 3.500; scene.sun.shadow.camera.left = -14;
  const X = i => -i * 26, items = [];
  /* letters: a toy town with letter blocks and a car going round */
  const a = G(island(7.500, '#7ed957', '#d8a263', 2.400)); a.position.x = X(0);
  const ringRoad = mesh(new THREE.RingGeometry(4.700, 6.300, 64), '#59606e', 0, .03, 0, false); ringRoad.rotation.x = -Math.PI / 2; a.add(ringRoad);
  for (let i = 0; i < 24; i++) { const d = box(.6, .03, .13, '#ffffff', Math.cos(i * .2618) * 5.500, .05, Math.sin(i * .2618) * 5.500, .01); d.rotation.y = -i * .2618 + Math.PI / 2; a.add(d); }
  [['أ', '#f4584a', -1.900, 0, 1.200], ['ب', '#ffc400', .2, 0, 1.600], ['ت', '#16b3b0', 2.300, 0, 1], ['ج', '#7a5cff', -.8, 2, .2]].forEach(([ch, c, x, y, z]) => { const b = box(2, 2, 2, c, x, y + 1.020, z, .3), f = mesh(new THREE.PlaneGeometry(1.650, 1.650), new THREE.MeshBasicMaterial({ map: letterTex(ch, '#fff'), transparent: true }), x, y + 1.020, z + 1.010, false); a.add(b, f); });
  [[-2.500, -2], [0, -2.800], [2.500, -2]].forEach(p => { const h = house(); h.position.set(p[0], 0, p[1]); a.add(h); }); const car = VEH[0](); a.add(car);
  anims.push(t => { const k = t * .5; car.position.set(Math.cos(k) * 5.500, .04, Math.sin(k) * 5.500); car.rotation.y = -k; car.w.forEach(w => w.spin.rotation.x = t * 8); });
  const e1 = G(island(7.500, '#6db8ff', '#3667b5', 2.400)); [['A', '#f4584a', -2.300, 1.100], ['B', '#ffc400', 0, 1.500], ['C', '#7a5cff', 2.300, 1.100]].forEach(([ch, c, x, z], i) => { const b = block(ch, c, 2.100); b.position.set(x, 1.080, z); e1.add(b); anims.push(t => { b.position.y = 1.080 + Math.max(0, Math.sin(t * 3 - i * 1.200)) * .9; }); }); { const bus = G(box(5.400, 2.200, 2.100, '#ffc400', 0, 1.750, 0, .3), box(5.450, .3, 2.150, '#2e2a33', 0, 1.350, 0, .1), ...[-1.800, -.6, .6, 1.800].map(x => box(.95, .8, 2.180, '#bff0ff', x, 2.150, 0, .14)), ...[-1.600, 1.600].map(x => { const w = cyl(.55, .55, 2.250, '#2e2a33', x, .6, 0, 24); w.rotation.x = Math.PI / 2; return w; }), ...[-1.600, 1.600].map(x => { const w = cyl(.26, .26, 2.300, '#ffe9a8', x, .6, 0, 16); w.rotation.x = Math.PI / 2; return w; })); bus.position.set(0, 0, -2.300); e1.add(bus); [[-5, 0], [5, 0], [-4.300, -3], [4.300, -3]].forEach(c => { const o = tree(); o.position.set(c[0], 0, c[1]); e1.add(o); }); }
  /* the race: a winding road with letters on it */
  const c1 = G(island(7.500, '#ffb84d', '#c9732e', 2.400)); c1.position.x = X(2); { const rd = box(5, .12, 13.400, '#59606e', 0, .06, 0, .05); c1.add(rd); for (let i = 0; i < 6; i++) [-.85, .85].forEach(x => c1.add(box(.14, .03, 1.100, '#fff', x, .14, -5.500 + i * 2.200, .01)));
    const rc1 = VEH[0](); rc1.scale.setScalar(1.250); c1.add(rc1); [['س', '#7a5cff', -1.700, 3], ['م', '#16b3b0', 1.700, 1.200], ['ك', '#ff7aa8', 0, -3.400]].forEach(([ch, cc, x, z], i) => { const b = G(box(1.500, 1.500, 1.500, cc, 0, 0, 0, .25), mesh(new THREE.PlaneGeometry(1.300, 1.300), new THREE.MeshBasicMaterial({ map: letterTex(ch, '#fff'), transparent: true }), 0, 0, .760, false)); b.position.set(x, 1.200, z); c1.add(b); anims.push(t => { b.position.y = 1.250 + Math.sin(t * 2.500 + i * 2) * .25; }); }); rc1.position.y = .12; anims.push(t => { rc1.position.x = Math.sin(t * 1.100) * 1.500; rc1.rotation.y = Math.cos(t * 1.100) * .3; rc1.w.forEach(w => w.spin.rotation.x = t * 12); });
    [-1, 1].forEach(s => { c1.add(cyl(.18, .18, 4.600, '#ffffff', s * 2.900, 2.300, -5)); for (let i = 0; i < 4; i++) { const t = tree(); t.position.set(s * (4.300 + i % 2 * 1.200), 0, -3.500 + i * 2.100); c1.add(t); } }); for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) c1.add(box(.74, .5, .2, (i + j) % 2 ? '#2e2a33' : '#ffffff', -2.590 + i * .74, 4 + j * .5, -5, .02)); }
  /* building words */
  const w1 = G(island(7.500, '#ff9fc4', '#c25a8c', 2.400)); w1.position.x = X(3); { const d = G(cyl(3.400, 3.600, .5, '#fff3d6', 0, .25, .8, 48)); w1.add(d); [...'بيت'].forEach((ch, i) => { const b = G(box(1.900, 1.900, 1.900, COL[i * 2], 0, 0, 0, .3), mesh(new THREE.PlaneGeometry(1.600, 1.600), new THREE.MeshBasicMaterial({ map: letterTex(ch, '#fff'), transparent: true }), 0, 0, .960, false)); b.position.set((1 - i) * 2.050, 1.450, 1.400); w1.add(b); anims.push(t => { const k = (t * .7 + i * .33) % 3; b.position.y = 1.450 + (k < 1 ? Math.abs(Math.sin(k * Math.PI)) * 1.100 : 0); }); }); const hs = house('#fff3d6'); hs.scale.setScalar(1.900); hs.position.set(0, .2, -2.800); w1.add(hs); for (let i = 0; i < 8; i++) { const f = flower(), w = i * .785; f.scale.setScalar(1.400); f.position.set(Math.cos(w) * 6, 0, Math.sin(w) * 6); w1.add(f); } }
  /* surahs: a night island under a moon */
  const q = G(island(7.500, '#5b4bc4', '#2f2a72', 2.400)); q.position.x = X(1);
  const ms0 = new THREE.Shape(); ms0.absarc(0, 0, 2.500, .75, 5.530, false); ms0.absarc(1.250, 0, 2.120, 5.150, 1.130, true);
  const moon = mesh(new THREE.ExtrudeGeometry(ms0, { depth: .5, bevelSize: .22, bevelThickness: .22, bevelSegments: 4, curveSegments: 40 }), M('#ffe27a', { emissive: '#ffb52e', emissiveIntensity: .4 }), 0, 5, -1.600); moon.rotation.z = .45; anims.push(t => { moon.rotation.y = Math.sin(t * .7) * .35; }); q.add(moon);
  const starShape = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .45 : 1, w = i * .6283 + 1.571; starShape[i ? 'lineTo' : 'moveTo'](Math.cos(w) * r, Math.sin(w) * r); }
  const sg = new THREE.ExtrudeGeometry(starShape, { depth: .25, bevelSize: .1, bevelThickness: .1, bevelSegments: 2 });
  [[-4, 3.500, 0, .7], [3.800, 4.700, 0, .85], [-3, 6.700, -1, .5], [3, 7.400, -1, .5], [4.700, 2, 1.500, .45]].forEach(([x, y, z, s], i) => { const o = mesh(sg, M('#ffd84d', { emissive: '#ffb52e', emissiveIntensity: .5 }), x, y, z); o.scale.setScalar(s); q.add(o); anims.push(t => { o.rotation.y = Math.sin(t + i) * .7; o.position.y = y + Math.sin(t * 1.300 + i) * .3; }); });
  const book = G(box(4.600, .3, 3, '#0f8f96', 0, .5, 0, .12), box(2.150, .3, 2.700, '#fffbea', -1.080, .76, 0, .1), box(2.150, .3, 2.700, '#fffbea', 1.080, .76, 0, .1)); book.children[1].rotation.z = -.07; book.children[2].rotation.z = .07; for (let i = 0; i < 5; i++) [-1, 1].forEach(s => book.add(box(1.500, .03, .1, '#caa84a', s * 1.080, .94, -.9 + i * .45, .01))); book.rotation.x = .35; book.position.set(0, .7, 2); q.add(book);
  for (let i = 0; i < 9; i++) { const t = tree(), w = i * .7 + 2; t.position.set(Math.cos(w) * 5.900, 0, Math.sin(w) * 5.300); if (t.position.z < 2.500) q.add(t); }
  /* the letters train and the shadows */
  const t1 = G(island(7.500, '#a6e36a', '#b98255', 2.400)); t1.position.x = X(4); { const rr = mesh(new THREE.RingGeometry(4.500, 5.900, 60), '#b98255', 0, .03, 0, false); rr.rotation.x = -Math.PI / 2; t1.add(rr); [4.800, 5.600].forEach(k => { const o = mesh(new THREE.TorusGeometry(k, .06, 6, 80), '#e8edf2', 0, .08, 0, false); o.rotation.x = Math.PI / 2; t1.add(o); }); const cars = [VEH[2](), ...['ق', 'ط', 'ر'].map((c, i) => wagon(COL[i * 2 + 1], c))]; cars.forEach((o, i) => { t1.add(o); anims.push(t => { const k = t * .6 - i * .52; o.position.set(Math.cos(k) * 5.200, .06, Math.sin(k) * 5.200); o.rotation.y = -k; }); }); const hh = house(); hh.scale.setScalar(1.500); t1.add(hh); [[-2.300, 1.500], [2.300, 1.200], [0, 3], [-1.500, -2.500], [2, -2]].forEach(c => { const o = tree(); o.position.set(c[0], 0, c[1]); t1.add(o); }); }
  const h1 = G(island(7.500, '#6fd1b5', '#2f8c7c', 2.400)); h1.position.x = X(5); { const pl = animal('elephant', 3.300), sh = animal('elephant', 3.300, 1); pl.position.set(-2.300, .4, .6); sh.position.set(2.300, .4, .6); h1.add(cyl(2.100, 2.300, .4, '#fff3d6', -2.300, .2, .4), cyl(2.100, 2.300, .4, '#fff3d6', 2.300, .2, .4), pl, sh); const zoo = ['elephant', 'lion', 'camel', 'giraffe', 'rabbit']; let zi = 0, zt = 0; let cur = [pl, sh]; anims.push((t, dt) => { zt += dt; cur.forEach(o => { o.rotation.y = .5 + Math.sin(t * .9) * .7; o.update(t, Math.max(0, Math.sin(t * 4)) * .15); }); if (zt > 3.500) { zt = 0; zi = (zi + 1) % zoo.length; cur = cur.map((o, i) => { h1.remove(o); const n = animal(zoo[zi], 3.300, i); n.position.copy(o.position); h1.add(n); pop(n); return n; }); } }); for (let i = 0; i < 7; i++) { const o = tree(), w = i * .5 + 3.300; o.position.set(Math.cos(w) * 5.900, 0, Math.sin(w) * 5.300); h1.add(o); } }
  /* prayer */
  const p = G(island(7.500, '#ffd98a', '#d98a4e', 2.400)), ms = mosque(); p.position.x = X(6); ms.scale.setScalar(1.350); ms.position.z = -1.300; p.add(ms); [[-5.200, 1.500], [5.200, 1.500], [-4.600, -2.800], [4.600, -2.800]].forEach(c => { const t = palm(); t.position.set(c[0], 0, c[1]); p.add(t); }); p.add(box(2, .08, 2.900, '#8c1420', 0, .04, 4.200, .03), box(1.720, .09, 2.620, '#c22b38', 0, .045, 4.200, .03)); const y = younis({ robe: true, kufi: true, lod: 1, pose: 'takbir' }); y.scale.setScalar(.78); y.still = 1; y.rest = .3; y.position.set(0, .08, 4); p.add(y); const seq = ['takbir', 'qiyam', 'ruku', 'takbir', 'sujud', 'kneel', 'sujud', 'tash']; let sq = 0, sw = 0; anims.push((t, dt) => { sw += dt; if (sw > 2.600) { sw = 0; sq = (sq + 1) % seq.length; y.pose(seq[sq]); } const side = ['ruku', 'sujud'].includes(seq[sq]) ? 1.100 : .25; y.rotation.y += (side - y.rotation.y) * Math.min(1, dt * 4); });
  /* numbers, colours, adhkar, stories */
  const n1 = G(island(7.5, '#8fe0c0', '#3c9c86', 2.4)); [['١', '#f4584a', -2.4, 1], ['٢', '#ffb400', 0, 2.1], ['٣', '#7a5cff', 2.4, 1]].forEach(([c, k, x, y], i) => { const b = block(c, k, 2.1); b.position.set(x, y, .4); n1.add(b); anims.push(t => { b.rotation.y = Math.sin(t * 1.3 + i) * .25; }); }); n1.add(box(2.1, 1.05, 2.1, '#fff3d6', 0, .52, .4, .14)); [0, 1, 2].forEach(i => { const d = animal('duck', 1.5); n1.add(d); anims.push(t => { const k = -t * .45 - i * .42; d.position.set(Math.cos(k) * 5.2, 0, Math.sin(k) * 5.2); d.rotation.y = -k + Math.PI; d.update(t + i, Math.abs(Math.sin(t * 6 + i)) * .12); }); });
  const c2 = G(island(7.5, '#ffd0e4', '#c76a98', 2.4)); ['#ee3b34', '#ff8412', '#ffcf1c', '#35ad3f', '#2374ea', '#8b45dd'].forEach((c, i) => c2.add(mesh(new THREE.TorusGeometry(4.9 - i * .44, .23, 12, 56, Math.PI), M(c, { roughness: .4 }), 0, 0, -1.6))); [['h_circle', '#ee3b34'], ['l25_w3', '#ffcf1c'], ['h_tri', '#35ad3f']].forEach(([k, c], i) => { const o = MO.solid(k, c); o.scale.setScalar(1.05); c2.add(o); anims.push(t => { o.position.set((i - 1) * 2.7, 1.5 + Math.abs(Math.sin(t * 2.2 + i)) * .8, 2.4); o.rotation.y = Math.sin(t + i) * .7; }); }); [-1, 1].forEach(s => { const o = MO.pot(s < 0 ? '#2374ea' : '#ff8412'); o.position.set(s * 5.2, .65, 1.4); c2.add(o); });
  const u1 = G(island(7.5, '#ffe2a0', '#cf9a4a', 2.4)); { const sun = ball(1.1, M('#ffd83a', { emissive: '#ffb52e', emissiveIntensity: .6 }), 0, 0, 0), mn = MO.solid('l26_w3', M('#fff2c0', { emissive: '#ffd98a', emissiveIntensity: .5 }), .3); u1.add(sun, mn); anims.push(t => { const k = t * .35; sun.position.set(Math.cos(k) * 4.6, 2.6 + Math.sin(k) * 4, -2.4); mn.position.set(-Math.cos(k) * 4.6, 2.6 - Math.sin(k) * 4, -2.4); sun.visible = sun.position.y > .8; mn.visible = mn.position.y > .8; }); const yy = younis({ robe: true, kufi: true, lod: 1, pose: 'book' }); yy.scale.setScalar(1.25); yy.position.set(0, .1, 1.6); u1.add(yy, box(4, .1, 3.2, '#b3202e', 0, .05, 1.9, .04), box(3.6, .11, 2.8, '#d64552', 0, .055, 1.9, .04)); [[-4.8, .8], [4.8, .8], [-3.4, -3.4], [3.4, -3.4]].forEach(c => { const o = palm(); o.position.set(c[0], 0, c[1]); u1.add(o); }); }
  const s1 = G(island(7.5, '#b8a4ff', '#6a4fc0', 2.4)); { const b = G(box(8, .4, 5.2, '#8b45dd', 0, .4, 0, .14), box(3.8, .4, 4.8, '#fffbea', -1.95, .72, 0, .12), box(3.8, .4, 4.8, '#fffbea', 1.95, .72, 0, .12)); b.children[1].rotation.z = -.05; b.children[2].rotation.z = .05; b.position.z = 1; s1.add(b); const yy = younis({ lod: 1, pose: 'cheer' }), ct = animal('cat', 1.7), tr = tree(), hh = house(); yy.scale.setScalar(.85); yy.position.set(1.2, .95, 1.4); ct.position.set(-1, .95, 1.8); tr.position.set(-2.9, .95, .4); hh.scale.setScalar(1.3); hh.position.set(2.9, .95, -.4); s1.add(yy, ct, tr, hh); anims.push(t => { ct.rotation.y = .4 + Math.sin(t) * .4; ct.update(t, Math.max(0, Math.sin(t * 4)) * .2); }); }
  /* reading: an open book with a word rising out of it; sums: ducks that add up */
  const b1 = G(island(7.5, '#ffb3a0', '#c4614c', 2.4)); { const bk = G(box(7, .4, 4.6, '#f4584a', 0, .5, 0, .14), box(3.3, .4, 4.2, '#fffbea', -1.7, .84, 0, .12), box(3.3, .4, 4.2, '#fffbea', 1.7, .84, 0, .12)); bk.children[1].rotation.z = -.06; bk.children[2].rotation.z = .06; for (let i = 0; i < 6; i++) [-1, 1].forEach(s => bk.add(box(2.3, .03, .12, '#d9b9a0', s * 1.7, 1.08, -1.4 + i * .55, .01))); bk.position.z = 1.4; b1.add(bk); [...'قطة'].forEach((ch, i) => { const o = block(ch, COL[i * 2], 1.9); b1.add(o); anims.push(t => { o.position.set((1 - i) * 2.15, 3.2 + Math.sin(t * 2 + i * .8) * .35, 1); o.rotation.y = Math.sin(t * 1.2 + i) * .25; }); }); const ct = animal('cat', 2); ct.position.set(-4.6, 0, 3); b1.add(ct); anims.push(t => { ct.rotation.y = .5 + Math.sin(t) * .4; ct.update(t); }); [[5, -1.5], [-5, -1.8], [3, -4.4], [-2.8, -4.6]].forEach(c => { const o = tree(); o.position.set(c[0], 0, c[1]); b1.add(o); }); }
  const m1 = G(island(7.5, '#9fd4ff', '#3f7fb8', 2.4)); { [['٢', '#16b3b0', 4], ['+', '#f4584a', 2], ['١', '#7a5cff', 0], ['=', '#ffb400', -2], ['٣', '#35ad3f', -4]].forEach(([c, k, x], i) => { const o = block(c, k, 1.8); m1.add(o); anims.push(t => { o.position.set(x, .95 + Math.max(0, Math.sin(t * 2.4 - i * .7)) * .8, 3); }); }); [3.4, 1.4, -1.8].forEach((x, i) => { const d = animal('duck', 2.1), pd = cyl(1, 1.1, .3, '#fff3d6', x, .15, -.6); d.position.set(x, .3, -.6); m1.add(d, pd); anims.push(t => { d.rotation.y = Math.sin(t * .9 + i) * .5; d.update(t + i, Math.max(0, Math.sin(t * 4 + i)) * .15); }); }); [[5.4, -2], [-5.4, -2], [0, -4.6]].forEach(c => { const o = palm(); o.position.set(c[0], 0, c[1]); m1.add(o); }); }
  [a, b1, q, p, u1, n1, m1, c2, s1, e1, c1, w1, t1, h1].forEach((g, i) => { scene.add(g); g.position.x = X(i); items.push(g); anims.push(t => { g.visible = Math.abs(X(i) - look.x) < 42; g.position.y = Math.sin(t * .9 + i * 2) * .2; const s = 1 + (g.hit || 0) * .1; g.hit = Math.max(0, (g.hit || 0) - .04); g.scale.setScalar(s); }); });
  for (let i = 0; i < 44; i++) { const c = cloud(); c.position.set(rand(-362, 22), rand(8, 15), rand(-26, -12)); c.scale.setScalar(rand(1, 2)); scene.add(c); const v = rand(.3, .8); anims.push((_, dt) => { c.position.x += v * dt; if (c.position.x > 26) c.position.x = -364; c.visible = Math.abs(c.position.x - look.x) < 60; }); }
  for (let i = 0; i < 84; i++) { const w = box(rand(1, 2.500), .05, .14, '#9be9f7', rand(-362, 22), -1.150, rand(-14, 16), .02); w.castShadow = false; scene.add(w); const o = rand(0, 6); anims.push(t => { w.scale.x = .5 + .5 * Math.sin(t * 1.200 + o); }); }
  const IC = { read: '<text x="12" y="16.500" text-anchor="middle" font-family="Baloo" font-weight="800" font-size="12.500">قطة</text>', sum: '<path d="M5 3.500h3.200V7h3.500v3.200H8.200v3.500H5v-3.500H1.500V7H5zM13.500 7h9v3.200h-9zM4 17h16v3.200H4z"/>', num: '<text x="12" y="17" text-anchor="middle" font-family="Baloo" font-weight="800" font-size="13">١٢٣</text>', col: '<circle cx="7" cy="8" r="5"/><path d="m17.500 3 5 9h-10z"/><rect x="7.500" y="14" width="9" height="8" rx="1.500"/>', dua: '<path d="M10.800 3.500c.6 0 1 .5 1 1.100V20c-2.300 0-4.800-.8-6.300-3L3 12.800c-.4-.7-.2-1.500.4-1.900.7-.4 1.500-.2 1.900.4l1.500 2.200 3-9.200c.1-.5.5-.8 1-.8zM13.200 3.500c-.6 0-1 .5-1 1.100V20c2.300 0 4.800-.8 6.300-3l2.500-4.200c.4-.7.2-1.500-.4-1.900-.7-.4-1.500-.2-1.900.4l-1.500 2.200-3-9.200c-.1-.5-.5-.8-1-.8z"/>', story: '<path d="M5 2.500h12a2.500 2.500 0 0 1 2.500 2.500v16.500H6.500A2.500 2.500 0 0 1 4 19V3.500c0-.6.4-1 1-1zM6.500 17.500a1.200 1.200 0 0 0 0 2.300h11v-2.300z" fill-rule="evenodd"/><path d="m12 5.500 1.300 2.600 2.900.4-2.100 2 .5 2.900-2.600-1.400-2.600 1.400.5-2.900-2.100-2 2.900-.4z" fill="#0004"/>', letters: '<text x="12" y="18" text-anchor="middle" font-family="Baloo" font-weight="800" font-size="19">أ</text>', en: '<text x="12" y="18.500" text-anchor="middle" font-family="Baloo" font-weight="800" font-size="19">A</text>', book: '<path d="M12 6.500C9.500 4.700 6 4.300 3 4.800v13.400c3-.5 6.500-.1 9 1.700 2.500-1.800 6-2.200 9-1.700V4.800c-3-.5-6.500-.1-9 1.700z"/><path d="M12 7v12" stroke="#0005" stroke-width="1.400"/>', mosque: '<path d="M12 2.500c.3 1.500 5.500 3.600 5.500 7.500h-11c0-3.900 5.200-6 5.500-7.500zM5 11.500h14V21h-4.500v-3.500a2.500 2.500 0 0 0-5 0V21H5zM1.800 9l1.100-2L4 9v12H1.800zM20 9l1.100-2 1.100 2v12H20z"/>', race: '<path d="M4 3h2v18H4zM7 4h13l-3 4.500 3 4.500H7z"/>', build: '<rect x="2.500" y="12.500" width="9" height="9" rx="2"/><rect x="12.700" y="12.500" width="9" height="9" rx="2"/><rect x="7.600" y="2.500" width="9" height="9" rx="2"/>', train: '<path d="M4 8h7V4h9v12H3v-4.500zM6 3h3v4H6zM13.500 6.500v3.500h4V6.500z" fill-rule="evenodd"/><circle cx="7.500" cy="18.500" r="2.500"/><circle cx="16" cy="18.500" r="2.500"/>', shadow: '<ellipse cx="12" cy="15.500" rx="5" ry="4.300"/><ellipse cx="5" cy="10.500" rx="2" ry="2.700"/><ellipse cx="9.500" cy="6" rx="2" ry="2.800"/><ellipse cx="14.500" cy="6" rx="2" ry="2.800"/><ellipse cx="19" cy="10.500" rx="2" ry="2.700"/>' };
  const cn = o => Object.keys(o || {}).length, T = [['الحروف العربية', 'سُق على الحرف واكتبه', 'letters', '#f4584a', `${cn(S.done)} من 28`], ['هيا نقرأ', 'من الحرف إلى الكلمة والجملة', 'read', '#e2604a', `${cn(S.rd)} من ${RD.N[0]}`], ['حفظ جزء عمّ', 'اسمع وردّد ثم قل من حفظك', 'book', '#5b4bc4', ''], ['الوضوء والصلاة', 'تعلّم مع يونس خطوة بخطوة', 'mosque', '#0f8f96', `${cn(S.pr)} من 9`], ['أذكار اليوم', 'ردّد مع يونس في وقتها', 'dua', '#c9862a', `${cn(S.du)} من ${MO.N[2]}`], ['الأرقام والعدّ', 'عُدّ الحيوانات ورتّب الأرقام', 'num', '#1fa37e', `${cn(S.nu)} من ${MO.N[0]}`], ['الحساب', 'اجمع واطرح مع الحيوانات', 'sum', '#2f86d6', `${cn(S.mt)} من ${RD.N[1]}`], ['الألوان والأشكال', 'المس وافرز وركّب', 'col', '#e0508c', `${cn(S.cs)} من ${MO.N[1]}`], ['قصص الآداب', 'قصص قصيرة نتعلّم منها', 'story', '#7a4fd0', `${cn(S.st)} من ${MO.N[3]}`], ['English Letters', 'الحروف الإنجليزية', 'en', '#2f7fe0', `${cn(S.doneEn)} من 26`], ['سباق الكلمات', 'اجمع حروف الكلمة وأنت تسوق', 'race', '#f08a1c', ''], ['تركيب الكلمات', 'ضع كل حرف في مكانه', 'build', '#d9558f', ''], ['قطار الحروف', 'حمّل الكلمة في القطار', 'train', '#4a9e2f', ''], ['لعبة الظل', 'خمّن الحيوان من ظله', 'shadow', '#2a9d86', '']];
  const ico = i => `<i class="ic" style="--c:${T[i][3]}"><svg viewBox="0 0 24 24" fill="#fff">${IC[T[i][2]]}</svg></i>`;
  const label = () => { $('title').hidden = false; $('title').innerHTML = `<button id="card">${ico(isl)}<span><b>${T[isl][0]}</b><small>${T[isl][1]}</small></span><em>${T[isl][4] ? `<u>${T[isl][4]}</u>` : ''}<s>ابدأ</s></em></button><div id="tabs">${T.map((_, i) => `<button data-i="${i}" class="${i === isl ? 'now' : ''}" aria-label="${T[i][0]}">${ico(i)}</button>`).join('')}</div>`; $('card').onclick = () => enter(); $('tabs').onclick = e => { const b = e.target.closest('button'); if (b) move(+b.dataset.i - isl); }; const nb = $('tabs').children[isl], tb = $('tabs'); tb.scrollLeft += nb.getBoundingClientRect().left - tb.getBoundingClientRect().left - tb.clientWidth / 2 + 27; $('next').hidden = isl > 12; $('prev').hidden = isl < 1; };
  const enter = () => { if (going) return; items[isl].hit = 1; FX.tap(); go([() => garage('ar'), RD.reading, AM.sky, () => PR.hub(), MO.duas, MO.nums, RD.sums, MO.colours, MO.stories, () => garage('en'), () => race(), () => build(), () => train(), () => shadow()][isl]); };
  const place = () => { const wide = cam.aspect > 1.200; frame(X(isl), wide ? 1.500 : .6, 0, 9.300, wide ? 7.400 : 9.500, .36); };
  refit = () => { place(); }; place(); label();
  const move = d => { const n = Math.max(0, Math.min(13, isl + d)); if (n !== isl) { isl = n; FX.whoosh(); place(); label(); } };
  $('next').onclick = () => move(1); $('prev').onclick = () => move(-1);
  let x0 = 0, moved = 0; onDown = e => { x0 = e.clientX; moved = 0; }; onMove = e => { moved = e.clientX - x0; };
  onUp = () => { if (Math.abs(moved) > 40) return move(moved > 0 ? 1 : -1);
    enter(); };
  tick = () => { scene.sun.target.position.set(look.x, 0, 0); scene.sun.position.set(look.x - 14, 26, 12); };
  $('home').style.visibility = 'hidden'; const r = run; setTimeout(() => { if (r === run && mode === 'world') say('ماذا نتعلّم اليوم؟', 'n_hello'); }, 900);
}

/* the two alphabets share the garage, the drive and the balloons */
const AB = { ar: { L, TR, done: 'done', key: (i, k) => `l${String(i + 1).padStart(2, '0')}_${k}` }, en: { L: EN, TR: ENTR, done: 'doneEn', key: (i, k) => 'en:' + ({ intro: EN[i][0], sound: EN[i][0], w1: EN[i][2], qletter: `Where is ${EN[i][0]}?` })[k] } };
let D = AB.ar; S.doneEn = S.doneEn || {};
/* ---------- letters: the blocks ---------- */
const COL = ['#f4584a', '#ffb800', '#16b3b0', '#7a5cff', '#ff7aa8', '#4fb53a', '#2f8ff0'];
function garage(lang) {
  if (lang) D = AB[lang]; const L = D.L, en = D === AB.en;
  mode = 'garage'; newScene('#ffd23f', '#f0a500'); camEase = 4; $('home').style.visibility = '';
  const fl = mesh(new THREE.PlaneGeometry(300, 300), '#ffcb2b', 0, 0, 0, false); fl.rotation.x = -Math.PI / 2; scene.add(fl);
  const wide = cam.aspect > 1.100, C = wide ? 7 : 4, Rn = Math.ceil(L.length / C), hits = [];
  L.forEach((l, i) => {
    const x = ((C - 1) / 2 - i % C) * 2.500 * (en ? -1 : 1), z = (Math.floor(i / C) - (Rn - 1) / 2) * 2.500, c = COL[i % 7], b = box(2.050, 1.300, 2.050, c, 0, .65, 0, .32);
    const f = mesh(new THREE.PlaneGeometry(1.750, 1.750), new THREE.MeshBasicMaterial({ map: letterTex(l[0], '#fff'), transparent: true }), 0, 1.312, 0, false); f.rotation.x = -Math.PI / 2;
    const g = G(b, f); g.position.set(x, 0, z); if (S[D.done][i]) { const s = ball(.34, M('#ffe14a', { emissive: '#ffb000', emissiveIntensity: .4 }), .8, 1.400, -.8); g.add(s); }
    g.i = i; b.root = g; hits.push(b); scene.add(g); pop(g, .25 + (i % C + Math.floor(i / C)) * .05);
  });
  refit = () => frame(0, 0, wide ? .4 : .5, (C * 2.500) / 2 + .5, (Rn * 2.500) / 2 + (wide ? 1.400 : 2.600), 1.120); refit();
  let sel = null; onDown = e => { const h = ray(e).intersectObjects(hits)[0]; if (!h) return; sel = h.object.root; FX.tap(); sel.position.y = -.5; };
  onUp = () => { if (!sel) return; const s = sel; sel = null; s.position.y = 0; confetti(s.position.x, 2, s.position.z, 14, 6); setTimeout(() => go(() => drive(s.i)), 260); };
  const r = run; setTimeout(() => { if (r === run) say('اختر حرفاً', en ? 'en:Pick a letter!' : 'n_letters'); }, 700);
}
const rc = new THREE.Raycaster(), v2 = new THREE.Vector2();
const ray = e => { v2.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); rc.setFromCamera(v2, cam); return rc; };
const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

/* ---------- driving on a letter ---------- */
const THEME = [
  { sky: '#a5e4ff', gr: '#74b65a', top: '#82d95c', side: '#cf9a5e', sea: '#2cbbdc', road: '#59606e', edge: '#ffffff', dash: '#ffe14a', ink: '#ffc400', back: () => Math.random() < .4 ? house() : tree(), front: flower, vy: .04 },
  { sky: '#b9f0ff', gr: '#3aa7c4', top: '#ffe3a0', side: '#e8bd74', sea: '#18a5cf', road: '#39c6e8', edge: '#fff7dd', dash: '#c9f5ff', ink: '#ff7a5c', back: palm, front: () => rock('#e6c79a'), vy: -.18 },
  { sky: '#ffdcae', gr: '#d99a58', top: '#f7bd72', side: '#c97d43', sea: '#eaa65e', road: '#b98255', edge: '#8a5a34', dash: null, ink: '#16b3b0', back: cactus, front: () => rock('#c98a5b'), vy: .1, rail: 1 },
  { sky: '#1d1a4e', gr: '#4a3fa8', top: '#5a4cc9', side: '#352c86', sea: null, road: '#2b2570', edge: '#8de8ff', dash: '#ffffff', ink: '#ffd23f', back: planet, front: () => rock('#8d82e6'), vy: .35, night: 1 }
];
const svgNS = 'http://www.w3.org/2000/svg';
const sample = d => { const p = document.createElementNS(svgNS, 'path'); p.setAttribute('d', d); const n = p.getTotalLength(), m = Math.max(4, Math.round(n / 3)); return Array.from({ length: m + 1 }, (_, i) => { const q = p.getPointAtLength(n * i / m); return new THREE.Vector3((q.x - 100) / 10, 0, (q.y - 100) / 10); }); };
const dirAt = (P, i) => { const a = P[Math.max(0, i - 2)], b = P[Math.min(P.length - 1, i + 2)]; return new THREE.Vector3().subVectors(b, a).normalize(); };
function tube(P, r, mat) {                          /* a soft, slightly flat 3D stroke that can grow from its start */
  const N = 14, pos = [], idx = [];
  P.forEach((p, i) => { const d = dirAt(P, i); for (let k = 0; k < N; k++) { const a = k / N * Math.PI * 2; pos.push(p.x - d.z * Math.cos(a) * r, .1 + Math.max(-.1, Math.sin(a) * r * .62), p.z + d.x * Math.cos(a) * r); } });
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < N; k++) { const a = i * N + k, b = i * N + (k + 1) % N; idx.push(a, a + N, b, b, a + N, b + N); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.setDrawRange(0, 0);
  const m = mesh(g, mat), c0 = ball(r, mat, P[0].x, .1, P[0].z, 1, .62, 1), c1 = ball(r, mat, 0, .1, 0, 1, .62, 1), o = G(m, c0, c1); m.frustumCulled = false;
  o.grow = i => { g.setDrawRange(0, i * N * 6); c0.visible = c1.visible = i > 0; c1.position.set(P[i].x, .1, P[i].z); }; o.grow(0); return o;
}
function drive(li) { const { L, TR } = D, en = D === AB.en, vk = k => D.key(li, k);
  if (location.hash === '#test') window.li = li;
  mode = 'drive'; const r = run, k = li % 4, T = THEME[k], l = L[li], nn = String(li + 1).padStart(2, '0'), tr = TR[li], live = () => r === run;
  newScene(T.sky, T.gr, T.night); camEase = 2.600; $('home').style.visibility = '';
  if (T.sea) scene.add(sea(T.sea, -1.300)); else for (let i = 0; i < 170; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(rand(.06, .2), 6, 5), new THREE.MeshBasicMaterial({ color: pick(['#fff', '#ffe9a8', '#a8d8ff']), fog: false })); s.position.set(rand(-50, 50), rand(-28, -6), rand(-46, 34)); scene.add(s); }
  const isle = island(13.800, T.top, T.side, 2.600); scene.add(isle);
  const strokes = tr.s.map(sample), dots = (tr.d || []).map(d => new THREE.Vector3((d[0] - 100) / 10, 0, (d[1] - 100) / 10));
  /* the road is painted once on a sheet laid on the island */
  const cv = document.createElement('canvas'), Z = 1024; cv.width = cv.height = Z; const cx = cv.getContext('2d'), u = Z / 240, U = v => (v + 12) * 10 * u; cx.lineCap = cx.lineJoin = 'round';
  const trace = (w, c, dash) => { cx.lineWidth = w * u; cx.strokeStyle = c; cx.setLineDash(dash || []); strokes.forEach(P => { cx.beginPath(); P.forEach((p, i) => cx[i ? 'lineTo' : 'moveTo'](U(p.x), U(p.z))); cx.stroke(); }); };
  trace(29, T.edge); trace(24, T.road);
  if (T.rail) { cx.lineCap = 'butt'; strokes.forEach(P => { for (let i = 0; i < P.length; i += 2) { const d = dirAt(P, i), p = P[i]; cx.lineWidth = 3.200 * u; cx.strokeStyle = '#7a4c28'; cx.beginPath(); cx.moveTo(U(p.x - d.z * 1.050), U(p.z + d.x * 1.050)); cx.lineTo(U(p.x + d.z * 1.050), U(p.z - d.x * 1.050)); cx.stroke(); } [-1, 1].forEach(s => { cx.lineWidth = 1.800 * u; cx.strokeStyle = '#e8edf2'; cx.beginPath(); P.forEach((p, i) => { const d = dirAt(P, i); cx[i ? 'lineTo' : 'moveTo'](U(p.x - d.z * .62 * s), U(p.z + d.x * .62 * s)); }); cx.stroke(); }); }); } else trace(1.700, T.dash, [6 * u, 7 * u]);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const sheet = mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2 }), 0, .03, 0, false); sheet.rotation.x = -Math.PI / 2; scene.add(sheet);
  /* trees and houses where the road is not; low things in front */
  const all = strokes.flat().concat(dots), taken = [];
  for (let i = 0; i < 400 && taken.length < 34; i++) { const a = rand(0, 6.283), q = Math.sqrt(rand(.02, 1)) * 12.700, p = new THREE.Vector3(Math.cos(a) * q, 0, Math.sin(a) * q), near = Math.min(...all.map(o => o.distanceTo(p)));
    /* something tall must not hide the road behind it */
    const hides = all.some(o => Math.abs(o.x - p.x) < 1.900 && o.z < p.z && p.z - o.z < 4.600), tall = !hides && near > 2.900;
    if (near < 1.900 || taken.some(o => o.distanceTo(p) < (tall ? 2 : 1.100))) continue; taken.push(p); const o = (tall ? T.back : T.front)(); o.position.copy(p); o.rotation.y = rand(-.4, .4); scene.add(o); pop(o, rand(.2, .9), tall ? rand(.75, 1) : rand(.8, 1.200)); }
  if (!T.night) for (let i = 0; i < 6; i++) { const c = cloud(); c.position.set(rand(-26, 26), rand(-1, 3), rand(-30, -17)); c.scale.setScalar(rand(1, 1.800)); scene.add(c); const v = rand(.3, .7); anims.push((_, dt) => { c.position.x += v * dt; if (c.position.x > 28) c.position.x = -28; }); }
  /* golden stars to collect along the way */
  const coins = strokes.map(P => { const a = []; for (let i = 7; i < P.length - 3; i += 8) { const c = mesh(new THREE.OctahedronGeometry(.42), M('#ffd23f', { emissive: '#ff9d00', emissiveIntensity: .5, roughness: .25 }), P[i].x, .95, P[i].z); scene.add(c); a.push({ i, c }); anims.push(t => { c.rotation.y = t * 2 + i; c.position.y = .95 + Math.sin(t * 3 + i) * .12; return c.visible; }); } return a; });
  const ink = M(T.ink, { roughness: .28 }), tubes = strokes.map(P => { const t = tube(P, 1.020, ink); scene.add(t); return t; });
  const veh = VEH[k](); veh.scale.setScalar(1.120); scene.add(veh);
  const ring = mesh(new THREE.RingGeometry(1.500, 1.900, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true }), 0, .12, 0, false); ring.rotation.x = -Math.PI / 2; scene.add(ring);
  const arrow = G(mesh(new THREE.ConeGeometry(.62, 1.100, 4), M('#ffffff', { emissive: '#ffffff', emissiveIntensity: .35 }), 0, 0, 0)); arrow.children[0].rotation.x = Math.PI / 2; scene.add(arrow);
  const pads = dots.map(d => { const p = mesh(new THREE.CylinderGeometry(1.150, 1.250, .16, 32), M(T.edge, { transparent: true, opacity: .9 }), d.x, .08, d.z); scene.add(p); return p; });
  let si = 0, at = 0, show = 0, held = false, done = false, idle = 0, gifts = null, got = 0, yaw = 0, sway = 0, speed = 0;
  refit = () => { const wide = cam.aspect > 1.200; done ? 0 : frame(wide ? 0 : 0, 0, wide ? .8 : 1.300, 10, wide ? 9.900 : 13, 1); }; refit();
  const put = i => { const P = strokes[Math.min(si, strokes.length - 1)], a = Math.floor(i), b = Math.min(P.length - 1, a + 1); veh.position.lerpVectors(P[a], P[b], i - a); veh.position.y = T.vy; const d = dirAt(P, Math.round(i)), w = Math.atan2(d.x, d.z); let e = w - yaw; e = Math.atan2(Math.sin(e), Math.cos(e)); sway = e; return w; };
  yaw = put(0); veh.rotation.y = yaw;
  let fing = null;
  const pull = e => { fing = e;                               /* the vehicle follows the finger along the road only */
    if (!held || done || si >= strokes.length) return; const P = strokes[si], q = new THREE.Vector3(); if (!ray(e).ray.intersectPlane(ground, q)) return;
    for (let n = 0; n < 5; n++) { let best = at, bd = 2.700; for (let i = at; i <= Math.min(P.length - 1, at + 9); i++) { const d = P[i].distanceTo(q); if (d < bd) { bd = d; best = i; } } if (best === at) break; at = best; idle = 0; }
    if (at >= P.length - 5) at = P.length - 1;
  };
  onDown = e => { idle = 0;
    if (gifts) { const h = ray(e).intersectObjects(gifts.filter(Boolean), true)[0]; const q = new THREE.Vector3(); ray(e).ray.intersectPlane(ground, q); let i = h ? gifts.findIndex(g => g && g.getObjectById(h.object.id)) : -1; if (i < 0) i = dots.findIndex((d, j) => gifts[j] && d.distanceTo(q) < 2); if (i >= 0) open(i); return; }
    held = true; if (!done && at === 0) FX.horn(); pull(e); };
  onMove = pull; onUp = () => { held = false; fing = null; };
  const open = i => { const g = gifts[i]; gifts[i] = null; scene.remove(g); FX.pop(); confetti(dots[i].x, 1.500, dots[i].z, 22, 7); const b = ball(1.150, ink, dots[i].x, .15, dots[i].z); b.scale.set(1, .62, 1); const h = G(b); b.position.set(0, .15, 0); h.position.copy(dots[i]); scene.add(h); pop(h); tubes.push(h); star(1); if (++got === dots.length) win(); };
  const strokeEnd = async () => {
    tubes[si].grow(strokes[si].length - 1); coins[si].forEach(c => { if (c.c.visible) { c.c.visible = false; } }); FX.win(); confetti(veh.position.x, 1.500, veh.position.z, 24); held = false; si++; at = show = 0;
    if (si < strokes.length) { const a = veh.position.clone(), b = strokes[si][0]; let t = 0; hop = true; FX.whoosh(); const w = strokes[si]; anims.push((_, dt) => { t = Math.min(1, t + dt * 1.500); veh.position.lerpVectors(a, b, t); veh.position.y = T.vy + Math.sin(t * Math.PI) * 4; veh.rotation.y += dt * 9; if (t >= 1) { hop = false; const d = dirAt(w, 0); yaw = Math.atan2(d.x, d.z); return false; } }); return; }
    ring.visible = arrow.visible = false;
    if (!dots.length) return win();
    gifts = dots.map((d, i) => { const c = pick(COL), g = G(box(1.700, 1.300, 1.700, c, 0, .65, 0, .15), box(1.850, .36, 1.850, c, 0, 1.350, 0, .12), box(.4, 1.750, 1.900, '#ffffff', 0, .8, 0, .05), box(1.900, 1.750, .4, '#ffffff', 0, .8, 0, .05), ball(.32, '#ffffff', -.3, 1.900, 0, 1.200, .8, .6), ball(.32, '#ffffff', .3, 1.900, 0, 1.200, .8, .6)); g.scale.setScalar(.95); g.position.set(d.x, 16, d.z); scene.add(g); let v = 0, t = -i * .25; anims.push((tm, dt) => { if (gifts[i] !== g) return false; t += dt; if (t < 0) return; v -= 40 * dt; g.position.y += v * dt; if (g.position.y < .1) { g.position.y = .1; if (Math.abs(v) > 4) FX.tap(); v = Math.abs(v) > 3 ? -v * .35 : 0; } g.rotation.y = Math.sin(tm * 6 + i) * .14; }); return g; });
    say(dots.length > 1 ? 'افتح الهدايا: نقط الحرف!' : 'افتح الهدية: نقطة الحرف!', vk('sound'));
  };
  let hop = false;
  const win = async () => {
    if (done) return; done = true; S[D.done][li] = 1; star(2); FX.win(); engine(0); camEase = 1.700; const wide = cam.aspect > 1.200;
    ring.visible = arrow.visible = false; veh.visible = false;
    frame(wide ? 6 : 0, 0, wide ? 0 : -4.500, wide ? 17 : 11, wide ? 11 : 15, .85, .25);
    tubes.forEach((t, i) => { let x = -i * .15; anims.push((_, dt) => { x += dt; if (x > 0) { const s = Math.sin(Math.min(1, x / .7) * Math.PI); t.position.y = s * 2.600; } return x < .8 || (t.position.y = 0, false); }); });
    alive(tubes[0], strokes[0], tubes);
    for (let i = 0; i < 4; i++) setTimeout(() => { if (live()) confetti(rand(-7, 7), 3, rand(-6, 6), 26, 11); }, i * 260);
    await say(pick(['أحسنت!', 'رائع!']), pick(['b_good1', 'b_good3'])); if (!live()) return;
    await say(`حرف ${l[1].replace(/[ً-ْٰ]/g, '')}`, vk('intro')); if (!live()) return;
    const f = l[2][0], j = en ? '' : 'اأإآدذرزو'.includes(f) ? '' : '\u200d'; $('word').innerHTML = `${wpic(l[3])}<span dir="${en ? 'ltr' : 'rtl'}"><b>${f}${j}</b>${j}${l[2].slice(1)}</span>`; $('word').hidden = false; wlive(l[3]); FX.pop();
    await say(l[2], vk('w1')); if (!live()) return; await wait(300); if (!live()) return; acts(() => balloons(li), () => drive(li));
  };
  tick = (t, dt) => {
    if (held && fing) pull(fing);
    if (!hop && si < strokes.length) {
      const s0 = show; show = Math.min(at, show + Math.max((at - show) * 9, at > show ? 3 : 0) * dt); if (at - show < .04) show = at; speed = (show - s0) / Math.max(dt, .001);
      const w = put(show); yaw += sway * Math.min(1, dt * 12); veh.rotation.y = yaw; veh.rotation.z = T.rail ? 0 : -sway * .35; void w; tubes[si].grow(Math.floor(show));
      coins[si].forEach(c => { if (c.c.visible && show >= c.i - 1) { c.c.visible = false; FX.ding(); star(1); confetti(c.c.position.x, 1.200, c.c.position.z, 5, 5); } });
      if (show >= strokes[si].length - 1.600) { speed = 0; strokeEnd(); }
    } else speed = 0;
    engine(speed * .5, k);
    if (veh.w) veh.w.forEach(w => { w.spin.rotation.x += speed * dt; }); if (veh.boat) { veh.position.y = T.vy + Math.sin(t * 2.500) * .1; veh.rotation.x = Math.sin(t * 2) * .05; } if (veh.rocket) { if (!hop) veh.position.y = T.vy + Math.sin(t * 3) * .12; veh.flame.scale.set(1, (speed > .3 ? 1.300 : .7) + Math.sin(t * 40) * .15, 1); }
    veh.y.rotation.y = -veh.rotation.y; veh.y.lift = -.5;
    if (si < strokes.length && !hop) { const P = strokes[si], a = Math.min(P.length - 1, at + 9 + Math.floor(t * 9 % 6)), d = dirAt(P, a); arrow.position.set(P[a].x, 1.700, P[a].z); arrow.rotation.y = Math.atan2(d.x, d.z); arrow.visible = !held; ring.visible = !held; ring.position.set(veh.position.x, .14, veh.position.z); ring.scale.setScalar(1 + (t % 1) * .6); ring.material.opacity = 1 - t % 1; }
    if (!held && !done && !gifts && !hop) { idle += dt; if (idle > 9) { idle = -4; say('اسحب بإصبعك على الطريق', vk('intro')); } }
    if (!done) { const wide = cam.aspect > 1.200; lookTo.x = veh.position.x * (wide ? .12 : .1); }
  };
  setTimeout(() => { if (live()) say(['سُق على الحرف!', 'أبحر على الحرف!', 'سيّر القطار على الحرف!', 'طِر على الحرف!'][k], vk('intro')); }, 700);
}
/* eyes, a smile and arms: the letter dances */
function alive(tb, P, tubes) {
  let bi = 0, bs = -1e9; P.forEach((p, i) => { if (i < 4 || i > P.length - 5) return; const d = dirAt(P, i), s = Math.abs(d.x) * 3 - Math.abs(p.x) * .25 + p.z * .02; if (s > bs) { bs = s; bi = i; } });
  const p = P[bi], up = Math.abs(dirAt(P, bi).x) > .5, f = G(), k = up ? .95 : .72;
  const eyes = [-1, 1].map(s => { const e = G(ball(.62, '#ffffff', 0, 0, 0, 1, .6, 1.150), ball(.36, '#2b1a12', 0, .24, .1, 1, .6, 1.100), ball(.12, '#ffffff', -.1, .46, -.08)); e.position.set(s * k, .72, -.12); f.add(e); return e; });
  const m = mesh(new THREE.TorusGeometry(.42, .1, 8, 20, Math.PI), '#5a1512', 0, .78, .55); m.rotation.x = Math.PI / 2; f.add(m); f.position.set(p.x, 0, p.z); tb.add(f); pop(f, .3, 1.250);
  const ar = [-1, 1].map(s => { const a = G(box(1.900, .26, .26, '#2b1a12', .95, 0, 0, .12), ball(.36, '#ffffff', 1.950, 0, 0)), h = G(a); h.position.set(p.x + (up ? s * 1.900 : s * .8), .3, p.z + (up ? -.5 : .6)); const lift = up ? .95 : 0; h.rotation.y = s > 0 ? lift : Math.PI - lift; tb.add(h); pop(h, .5); return [a, s]; });
  anims.push(t => { const b = (t * .4) % 1 < .05 ? .1 : 1; eyes.forEach(e => { e.scale.z = b; e.children[1].position.x = Math.sin(t * 1.300) * .14; }); ar.forEach(([a, s]) => { a.rotation.y = Math.sin(t * 7) * .55 * s + .3 * s; }); tubes.forEach(o => { o.rotation.y = Math.sin(t * 3.500) * .045; }); });
}
function star(n) { S.stars += n; save(); $('n').textContent = S.stars; const s = $('star'); s.classList.remove('hit'); void s.offsetWidth; s.classList.add('hit'); }
const PLAY = '<svg viewBox="0 0 24 24" style="transform:scaleX(-1);margin:0"><path d="M6 3.600c0-1.300 1.400-2 2.500-1.400l12 8.400c1 .7 1 2.100 0 2.800l-12 8.400C7.400 22.400 6 21.700 6 20.400z"/></svg>';
const REDO = '<svg viewBox="0 0 24 24"><path d="M12 4a8 8 0 1 0 7.700 10.200" fill="none" stroke="#fff" stroke-width="3.600" stroke-linecap="round"/><path d="m11 0 6 4.200-6 4.300z"/></svg>';
function acts(next, again) { const a = $('acts'); a.innerHTML = `<button class="big again" aria-label="مرة أخرى">${REDO}</button><button class="big" aria-label="التالي">${PLAY}</button>`; a.hidden = false; a.children[0].onclick = () => { FX.tap(); go(again); }; a.children[1].onclick = () => { FX.tap(); go(next); }; }

/* ---------- words: the picture and the slots at the top, and the joined word at the end ---------- */
const WORDS = L.map((l, i) => i).filter(i => [...L[i][2]].length < 5);
const idx = c => c === 'ا' ? 0 : L.findIndex(l => l[0] === c);
const joined = w => { const nj = 'اأإآدذرزوة'; return [...w].map((c, i, a) => `<b style="color:${['#ffe14a', '#ff9d8a', '#7ff0e6', '#c9baff'][i % 4]}">${i && !nj.includes(a[i - 1]) ? '\u200d' : ''}${c}${i < a.length - 1 && !nj.includes(c) ? '\u200d' : ''}</b>`).join(''); };
function showWord(i) { $('word').innerHTML = `${wpic(L[i][3])}<span>${joined(L[i][2])}</span>`; $('word').hidden = false; wlive(L[i][3]); FX.pop(); return say(L[i][2], `l${String(i + 1).padStart(2, '0')}_w1`); }
function slots(i, n) { const s = $('slots'); s.hidden = false; s.innerHTML = `<img src="${url(`i/${L[i][3]}.png`)}" alt="">` + [...L[i][2]].map((c, k) => `<i class="${k < n ? 'on' : k === n ? 'now' : ''}">${c}</i>`).join(''); }
const block = (ch, c, s = 1.900) => { const f = mesh(new THREE.PlaneGeometry(s * .84, s * .84), new THREE.MeshBasicMaterial({ map: letterTex(ch, '#fff'), transparent: true }), 0, 0, s / 2 + .012, false); return G(box(s, s, s, c, 0, 0, 0, s * .16), f); };

/* ---------- the race: change lanes, collect the letters of the word in order ---------- */
let lastW = -1; const newWord = () => { let i; do i = pick(WORDS); while (i === lastW); return lastW = i; };
function race(wi = newWord()) {
  mode = 'race'; const r = run, W = [...L[wi][2]]; newScene('#9be2ff', '#79b85c'); camEase = 5; $('home').style.visibility = ''; scene.fog.near = 45; scene.fog.far = 105;
  const LW = 2.700, SL = 4, NS = 32, segs = [], obs = [], side = []; let bend = 0, dist = 0, sp = 0, lane = 0, x = 0, got = 0, row = 0, end = false, wob = 0;
  const lay = (o, px, py, z) => { o.position.set(px + bend * z * z, py - .0032 * z * z, z); o.rotation.x = Math.atan(.0064 * z); };
  const gB = new THREE.BoxGeometry(1, 1, 1), bx = (w, hh, d, c, px, py) => { const m = mesh(gB, c, px, py, 0); m.scale.set(w, hh, d); m.castShadow = false; return m; };
  for (let i = 0; i < NS; i++) { const e = i % 2, g = G(bx(110, .3, SL + .06, e ? '#83d95b' : '#79cf52', 0, -.3), bx(LW * 3 + .5, .3, SL + .06, '#636b7a', 0, -.15), ...[-1, 1].map(s => bx(.55, .42, SL + .06, e ? '#f4584a' : '#ffffff', s * (LW * 1.500 + .45), -.08)), ...[-1, 1].map(s => bx(.16, .02, 2, '#ffffff', s * LW / 2, .02))); g.z = 12 - i * SL; segs.push(g); scene.add(g); }
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, o = Math.random() < .4 ? house() : tree(); o.scale.setScalar(rand(1.300, 2)); o.px = s * rand(7.500, 17); o.z = 8 - i * 4.500; side.push(o); scene.add(o); }
  for (let i = 0; i < 6; i++) { const c = cloud(); c.position.set(rand(-26, 26), rand(12, 24), -80); c.scale.setScalar(rand(2, 3.500)); scene.add(c); }
  const car = VEH[0](); car.scale.setScalar(1.150); car.rotation.y = Math.PI; scene.add(car); slots(wi, 0);
  refit = () => { const t = Math.tan(cam.fov * Math.PI / 360), d = Math.max(13, 4.900 / (t * cam.aspect)); camTo.set(0, d * .52, d * .86); lookTo.set(0, 1, -d * .28); }; refit();
  const put = (o, ln, kind, ch) => { o.px = ln * LW; o.z = -98 - (o.dz || 0); o.kind = kind; o.ch = ch; obs.push(o); scene.add(o); };
  const spawn = () => { row++; const ls = [-1, 0, 1].sort(() => Math.random() - .5);
    if (row % 2) { const need = W[got], bad = pick(L.filter(l => !W.includes(l[0])))[0]; put(block(need, pick(COL), 1.900), ls[0], 'l', need); put(block(bad, pick(COL), 1.900), ls[1], 'l', bad); if (Math.random() < .5) cone(ls[2]); }
    else { for (let i = 0; i < 5; i++) { const c = mesh(new THREE.OctahedronGeometry(.55), M('#ffd23f', { emissive: '#ff9d00', emissiveIntensity: .5, roughness: .25 }), 0, 0, 0), g = G(c); g.dz = i * 2.300; g.spin = c; put(g, ls[0], 'c'); } if (Math.random() < .6) cone(ls[1]); } };
  const cone = ln => put(G(box(1.300, .16, 1.300, '#f4584a', 0, .1, 0, .06), mesh(new THREE.ConeGeometry(.5, 1.500, 20), '#ff8a2b', 0, .9, 0), cyl(.27, .35, .3, '#ffffff', 0, .95, 0)), ln, 'x');
  const shift = d => { const n = Math.max(-1, Math.min(1, lane + d)); if (n !== lane) { lane = n; tone(330, .16, 0, 'sine', .14, 620); } };
  let x0 = 0, sw = false; onDown = e => { x0 = e.clientX; sw = false; }; onMove = e => { const d = e.clientX - x0; if (Math.abs(d) > 34) { shift(Math.sign(d)); x0 = e.clientX; sw = true; } }; onUp = e => { if (!sw) shift(e.clientX > innerWidth / 2 ? 1 : -1); };
  const finish = async () => { end = true; FX.win(); star(3); for (let i = 0; i < 5; i++) setTimeout(() => { if (r === run) confetti(rand(-4, 4), 3, rand(-6, 0), 26, 10); }, i * 220); await wait(700); if (r !== run) return; $('slots').hidden = true; await showWord(wi); if (r !== run) return; await say('أحسنت!', 'b_good1'); if (r === run) acts(() => race(), () => race(wi)); };
  let nextRow = 0;
  tick = (t, dt) => {
    sp = lerp(sp, end ? 3 : 15, Math.min(1, dt * 1.200)); const dz = sp * dt; dist += dz; bend = Math.sin(dist * .012) * .0032; nextRow -= dz; if (!end && nextRow < 0) { spawn(); nextRow = 17; }
    segs.forEach(s => { s.z += dz; if (s.z > 16) s.z -= NS * SL; lay(s, 0, 0, s.z); }); side.forEach(s => { s.z += dz; if (s.z > 14) { s.z -= 117; } lay(s, s.px, -.2, s.z); });
    const px = x; x = lerp(x, lane * LW, 1 - Math.exp(-9 * dt)); const vx = (x - px) / Math.max(dt, .001); wob = Math.max(0, wob - dt); car.position.set(x, .02 + Math.abs(Math.sin(t * 18)) * .03, 0); car.rotation.set(0, Math.PI - vx * .035 + Math.sin(wob * 30) * wob * .5, vx * .012); car.w.forEach(w => w.spin.rotation.x += dz); car.y.look = -vx * .04; engine(sp * .55, 0);
    for (const o of [...obs]) { o.z += dz; lay(o, o.px, o.kind === 'l' ? 1.350 + Math.sin(t * 3 + o.px) * .15 : o.kind === 'c' ? 1 : 0, o.z); if (o.spin) o.spin.rotation.y = t * 3; if (o.kind === 'l') o.rotation.y = Math.sin(t * 2 + o.px) * .22;
      const hit = !o.hit && o.z > -2 && o.z < 1.500 && Math.abs(o.px - x) < 1.250;
      if (hit) { o.hit = 1; if (o.kind === 'c') { FX.ding(); star(1); confetti(x, 1.500, -1, 4, 6); scene.remove(o); o.z = 99; }
        else if (o.kind === 'l' && o.ch === W[got] && !end) { got++; slots(wi, got); FX.pop(); FX.ding(); star(1); confetti(x, 2, -1, 24, 9); scene.remove(o); o.z = 99; const k = idx(o.ch); if (k >= 0 && o.ch !== 'ا' && got < W.length) voice(`l${String(k + 1).padStart(2, '0')}_sound`); if (got === W.length) finish(); }
        else if (o.kind !== 'c') { FX.no(); wob = .7; const s = pick([-1, 1]); let q = 0; anims.push((_, d) => { q += d; o.px += s * 14 * d; o.position.y += Math.sin(Math.min(q * 3, 3.140)) * 4; return q < .8; }); } }
      if (o.z > 14) { scene.remove(o); obs.splice(obs.indexOf(o), 1); } }
  };
  setTimeout(() => { if (r === run) say(`اجمع حروف: ${L[wi][2]}`, `l${String(wi + 1).padStart(2, '0')}_w1`); }, 700);
}

/* ---------- building a word: drag the letters to their places ---------- */
function build(wi = newWord()) {
  mode = 'build'; const r = run, W = [...L[wi][2]], n = W.length; newScene('#ffc7dd', '#d97aa6'); camEase = 4; $('home').style.visibility = '';
  const bk = mesh(new THREE.PlaneGeometry(200, 200), '#ffb3d1', 0, 0, -2, false); scene.add(bk); for (let i = 0; i < 26; i++) { const o = ball(rand(.5, 1.900), pick(['#ffc3db', '#ffa5c8', '#ffd3e5']), rand(-20, 20), rand(-16, 16), -2, 1, 1, .12); o.castShadow = false; scene.add(o); }
  scene.sun.position.set(-8, 14, 26); const S0 = 2.350, extra = n < 4 ? [pick(L.filter(l => !W.includes(l[0])))[0]] : [], pad = [], pcs = [];
  const wide = cam.aspect > 1.200, Yp = wide ? -.6 : .2, Yt = wide ? -5 : -5.400;
  W.forEach((c, i) => { const px = ((n - 1) / 2 - i) * (S0 + .3), g = G(box(S0 + .2, S0 + .2, .5, '#ffffff', 0, 0, -.9, .2), mesh(new THREE.PlaneGeometry(1.900, 1.900), new THREE.MeshBasicMaterial({ map: letterTex(c, '#ffd0e2'), transparent: true }), 0, 0, -.62, false)); g.position.set(px, Yp, 0); g.c = c; scene.add(g); pop(g, .2 + i * .1); pad.push(g); });
  const tray = [...W, ...extra].sort(() => Math.random() - .5), m = tray.length, gap = Math.min(S0 + .35, 11 / m); scene.add(box(m * gap + 1, 3.100, .6, '#8f4fe0', 0, Yt, -1.300, .3));
  tray.forEach((c, i) => { const g = block(c, COL[(i * 2 + wi) % 7], S0 * .92); g.home = new THREE.Vector3(((m - 1) / 2 - i) * gap, Yt, 0); g.position.copy(g.home); g.c = c; g.to = g.home; g.i = i; scene.add(g); pop(g, .6 + i * .1, 1); pcs.push(g); });
  refit = () => frame(0, wide ? -1.200 : -.6, 0, Math.max(5.900, n * 1.330 + .6), wide ? 6.200 : 10, .1); refit();
  $('word').innerHTML = wpic(L[wi][3]); $('word').hidden = false; wlive(L[wi][3]);
  let h = null, left = n; const pl = new THREE.Plane(new THREE.Vector3(0, 0, 1), -1.500), q = new THREE.Vector3(), off = new THREE.Vector3();
  onDown = e => { const o = ray(e).intersectObjects(pcs.filter(p => !p.done), true)[0]; if (!o) return; h = pcs.find(p => p.getObjectById(o.object.id)); ray(e).ray.intersectPlane(pl, q); off.set(h.position.x - q.x, h.position.y - q.y, 0); FX.tap(); const k = idx(h.c); if (k >= 0 && h.c !== 'ا') voice(`l${String(k + 1).padStart(2, '0')}_sound`); };
  onMove = e => { if (!h) return; if (ray(e).ray.intersectPlane(pl, q)) h.to = new THREE.Vector3(q.x + off.x, q.y + off.y, 1.500); };
  onUp = () => { if (!h) return; const p = h; h = null; let s = null, bd = 2; pad.forEach(o => { if (o.done) return; const d = Math.hypot(o.position.x - p.to.x, o.position.y - p.to.y); if (d < bd) { bd = d; s = o; } });
    if (s && s.c === p.c) { s.done = p.done = 1; p.to = new THREE.Vector3(s.position.x, s.position.y, .3); FX.ding(); FX.pop(); star(1); confetti(s.position.x, s.position.y, 1.500, 18, 7); if (!--left) fin(); } else { if (s) FX.no(); p.to = p.home; } };
  const fin = async () => { await wait(500); if (r !== run) return; FX.win(); for (let i = 0; i < 5; i++) confetti(rand(-4, 4), rand(-3, 4), 1, 24, 9); pcs.filter(p => p.done).forEach((p, i) => { p.jump = i * .12; }); await wait(900); if (r !== run) return; pcs.forEach(p => { p.visible = false; }); pad.forEach(p => { p.visible = false; }); await showWord(wi); if (r !== run) return; await say('رائع!', 'b_good2'); if (r === run) acts(() => build(), () => build(wi)); };
  tick = (t, dt) => { pcs.forEach(p => { p.position.lerp(p.to, 1 - Math.exp(-14 * dt)); p.rotation.z = p === h ? Math.sin(t * 9) * .07 : 0; if (p.jump !== undefined) { p.jump -= dt; if (p.jump < 0 && p.jump > -.5) p.position.y = p.to.y + Math.sin(-p.jump * 6.283) * 1.300; } else if (!p.done && p !== h) p.position.y += Math.sin(t * 2.500 + p.i) * .006; }); };
  setTimeout(() => { if (r === run) say(`ركّب كلمة: ${L[wi][2]}`, `l${String(wi + 1).padStart(2, '0')}_w1`); }, 800);
}

const AN = { deer: 'gazelle' };
/* a second small stage: still shots for the cards, and a turning animal beside a word */
let SR = null, SC = null, SS = null; const stage = n => { if (!SR) { SR = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); SR.shadowMap.enabled = false; SC = new THREE.PerspectiveCamera(26, 1, .1, 100); } SR.setPixelRatio(1); SR.setSize(n, n, false); SS = new THREE.Scene(); SS.add(new THREE.HemisphereLight('#ffffff', '#ffe6c8', 1.700)); const l = new THREE.DirectionalLight('#fff4e0', 2.200); l.position.set(-4, 7, 7); const f = new THREE.DirectionalLight('#ffe9d8', .8); f.position.set(4, 2, 8); SS.add(l, f); };
const still = (make, from, at, n = 320) => { stage(n); live3 = null; SS.add(make()); SC.position.set(...from); SC.lookAt(...at); SR.render(SS, SC); return SR.domElement.toDataURL('image/png'); };
let live3 = null; function show3(box, name) { stage(480); const o = animal(name, 3); SS.add(o); SC.position.set(0, 2.900, 8.800); SC.lookAt(0, 1.500, 0); box.innerHTML = ''; SR.domElement.className = 'a3'; box.append(SR.domElement); let k = 0; live3 = (t, dt) => { if (!SR.domElement.isConnected) { live3 = null; return; } k += dt; o.rotation.y = .6 + (k < 1 ? (1 - k) * -6 : Math.sin(k * 1.200) * .7); o.update(t, Math.max(0, Math.sin(k * 5)) * .22); SR.render(SS, SC); }; }
const wpic = k => `<div class="wp"><img src="${url(`i/${k}.png`)}" alt=""></div>`, wlive = k => { const n = AN[k] || k; if (hasAnimal(n)) show3($('word').querySelector('.wp'), n); };
const PT = {}, picture = (i, s, tint) => { const u = url(`i/${L[i][3]}.png`), t = PT[u] || (PT[u] = new THREE.TextureLoader().load(u, x => { x.needsUpdate = true; })); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: t, transparent: true, color: tint || '#ffffff', alphaTest: .02 })); return m; };
function wagon(c, ch) { const g = G(box(1.300, .3, 1.700, '#2b5f9e', 0, .45, 0, .1), box(1.300, .5, 1.700, c, 0, .8, 0, .14)); g.w = [[-.66, .5], [.66, .5], [-.66, -.5], [.66, -.5]].map(p => { const w = wheel(p[0], p[1], .3); g.add(w); return w; }); g.load = x => { const b = block(x, pick(COL), 1.350); b.position.y = 1.750; g.add(b); const bk = b.children[1].clone(); bk.rotation.x = -Math.PI / 2; bk.position.set(0, .690, 0); b.add(bk); pop(b); g.b = b; }; if (ch) g.load(ch); return g; }

/* ---------- the letters train: hold a finger anywhere and the train goes there; every letter rides in a wagon ---------- */
function train(wi = newWord()) {
  mode = 'train'; const r = run, W = [...L[wi][2]], RD = 30; newScene('#a5e4ff', '#8fbf6a'); camEase = 4; $('home').style.visibility = ''; scene.add(sea('#2cbbdc', -1.500)); const gd = island(RD + 4, '#a6e36a', '#d8a263', 2.200); gd.position.y = -.02; scene.add(gd); scene.fog.near = 60; scene.fog.far = 120;
  for (let i = 0; i < 40; i++) { const o = mesh(new THREE.CircleGeometry(rand(.8, 2.600), 24), pick(['#99d95d', '#b4ec7b']), 0, .015 + i * .0004, 0, false); o.rotation.x = -Math.PI / 2; const a = rand(0, 6.283), q = Math.sqrt(Math.random()) * RD; o.position.x = Math.cos(a) * q; o.position.z = Math.sin(a) * q; scene.add(o); }
  const deco = []; for (let i = 0; i < 46; i++) { const a = rand(0, 6.283), q = rand(8, RD + 2), o = pick([tree, tree, flower, flower, rock, house])(); o.position.set(Math.cos(a) * q, 0, Math.sin(a) * q); deco.push(o); scene.add(o); }
  const loco = VEH[2](); scene.add(loco); const cars = W.map((_, i) => { const w = wagon(COL[(i * 2 + 1) % 7]); scene.add(w); return w; }), hist = []; for (let i = 0; i < 400; i++) hist.push([0, i * .15, 0]);
  let x = 0, z = 0, dir = Math.PI, sp = 0, got = 0, end = false, tgt = null, dist = 0, L3 = []; const fr = [];
  const free = far => { for (let n = 0; n < 60; n++) { const a = rand(0, 6.283), q = rand(far, far + 7), px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q; if (Math.hypot(px, pz) < RD - 2 && L3.every(o => Math.hypot(o.position.x - px, o.position.z - pz) > 5)) return [px, pz]; } return [rand(-10, 10), rand(-10, 10)]; };
  const put = (ch, good) => { const [px, pz] = free(good ? 9 : 10), g = block(ch, good ? pick(COL) : '#9aa3b5', 2), pd = mesh(new THREE.CylinderGeometry(1.700, 1.800, .14, 30), '#ffffff', px, .07, pz); g.position.set(px, 1.400, pz); g.rotation.x = -.45; g.ch = ch; g.good = good; g.pd = pd; scene.add(g, pd); L3.push(g); pop(g); deco.forEach(d => { if (Math.hypot(d.position.x - px, d.position.z - pz) < 3.200) d.visible = false; }); };
  const next = () => { L3.forEach(o => scene.remove(o, o.pd)); L3 = []; put(W[got], true); [0, 1].forEach(() => put(pick(L.filter(l => !W.includes(l[0])))[0], false)); };
  const arrow = G(mesh(new THREE.ConeGeometry(.7, 1.400, 4), M('#ffc400', { emissive: '#ff9d00', emissiveIntensity: .4 }))); arrow.children[0].rotation.x = Math.PI / 2; scene.add(arrow); next(); slots(wi, 0);
  refit = () => { const wide = cam.aspect > 1.200; frame(x, 0, z + (wide ? .5 : 1.500), wide ? 14 : 8, wide ? 7.500 : 13, .95); }; refit();
  let fe = null; onDown = e => { fe = e; FX.horn(); }; onMove = e => { fe = e; }; onUp = () => { fe = null; };
  const finish = async () => { end = true; FX.win(); star(3); FX.horn(); for (let i = 0; i < 5; i++) setTimeout(() => { if (r === run) confetti(x + rand(-4, 4), 3, z + rand(-4, 4), 26, 10); }, i * 220); await wait(900); if (r !== run) return; $('slots').hidden = true; await showWord(wi); if (r !== run) return; await say('أحسنت!', 'b_good3'); if (r === run) acts(() => train(), () => train(wi)); };
  tick = (t, dt) => {
    if (fe && !end) { const q = new THREE.Vector3(); if (ray(fe).ray.intersectPlane(ground, q)) tgt = q; } else tgt = null;
    const d = tgt ? Math.hypot(tgt.x - x, tgt.z - z) : 0; sp = lerp(sp, d > 1.200 ? 8.500 : 0, Math.min(1, dt * 4)); if (d > 1.200) { let e = Math.atan2(tgt.x - x, tgt.z - z) - dir; e = Math.atan2(Math.sin(e), Math.cos(e)); dir += Math.max(-3.600 * dt, Math.min(3.600 * dt, e)); }
    x += Math.sin(dir) * sp * dt; z += Math.cos(dir) * sp * dt; const q = Math.hypot(x, z); if (q > RD) { x *= RD / q; z *= RD / q; } dist += sp * dt; while (dist > .15) { dist -= .15; hist.unshift([x, z, dir]); if (hist.length > 400) hist.pop(); }
    loco.position.set(x, .05, z); loco.rotation.y = dir; loco.y.rotation.y = -dir; loco.y.lift = -.45; loco.w.forEach(w => { w.spin.rotation.x += sp * dt; }); cars.forEach((c, i) => { const p = hist[Math.min(399, 15 + i * 13)]; c.position.set(p[0], .05, p[1]); c.rotation.y = p[2]; c.w.forEach(w => { w.spin.rotation.x += sp * dt; }); if (c.b) c.b.rotation.y = -p[2]; }); engine(sp * .6, 2); if (sp > 2 && Math.random() < dt * 4) { const s = ball(.35, M('#ffffff', { transparent: true, opacity: .75 }), x + Math.sin(dir) * .85, 2.500, z + Math.cos(dir) * .85); let k = 0; scene.add(s); anims.push((_, d2) => { k += d2; s.position.y += 2 * d2; s.scale.setScalar(1 + k * 1.500); if (k > .9) { scene.remove(s); return false; } }); }
    deco.forEach(o => { if (o.visible && !o.hit && Math.hypot(o.position.x - x, o.position.z - z) < 1.500) { o.hit = 1; FX.tap(); let k = 0; anims.push((_, d2) => { k += d2; o.scale.y = Math.max(.15, 1 - Math.sin(Math.min(1, k * 1.200) * Math.PI) * .8); if (k > .85) { o.scale.y = 1; o.hit = 0; return false; } }); } });
    let g0 = null; for (const o of [...L3]) { o.position.y = 1.450 + Math.sin(t * 3 + o.position.x) * .15; if (o.good) g0 = o; if (!end && !o.hit && Math.hypot(o.position.x - x, o.position.z - z) < 2.100) { o.hit = 1; if (o.good) { cars[got].load(o.ch); got++; slots(wi, got); FX.pop(); FX.ding(); star(1); confetti(o.position.x, 2, o.position.z, 22, 8); const k = idx(o.ch); if (k >= 0 && o.ch !== 'ا' && got < W.length) voice(`l${String(k + 1).padStart(2, '0')}_sound`); if (got === W.length) { L3.forEach(q => scene.remove(q, q.pd)); L3 = []; arrow.visible = false; finish(); } else next(); break; } FX.no(); let k = 0; anims.push((_, d2) => { k += d2; o.rotation.z = Math.sin(k * 30) * .3 * (1 - k); if (k > 1) { o.hit = 0; o.rotation.z = 0; return false; } }); } }
    if (g0) { const a = Math.atan2(g0.position.x - x, g0.position.z - z); arrow.position.set(x + Math.sin(a) * 3.400, 2.300 + Math.sin(t * 6) * .2, z + Math.cos(a) * 3.400); arrow.rotation.y = a; }
    scene.sun.target.position.set(x, 0, z); scene.sun.position.set(x - 14, 26, z + 12); if (refit) refit();
  };
  setTimeout(() => { if (r === run) say(`اجمع حروف: ${L[wi][2]}`, `l${String(wi + 1).padStart(2, '0')}_w1`); }, 700);
}

/* ---------- whose shadow? the letter is the clue ---------- */
let lastS = -1;
function shadow(li) {
  const ZO = L.map((l, i) => i).filter(i => hasAnimal(AN[L[i][3]] || L[i][3])), an = i => AN[L[i][3]] || L[i][3]; if (li === undefined) { do li = pick(ZO); while (li === lastS); } lastS = li;
  mode = 'shadow'; const r = run, l = L[li], nn = String(li + 1).padStart(2, '0'); newScene('#7fd8f5', '#7ed957'); camEase = 4; $('home').style.visibility = ''; const wide = cam.aspect > 1.200;
  const hill = ball(30, '#83d95b', 0, -35, -36); hill.castShadow = false; scene.add(hill, Object.assign(ball(24, '#6cc94a', -20, -29, -42), { castShadow: false }), Object.assign(ball(24, '#74d153', 22, -29.500, -42), { castShadow: false })); for (let i = 0; i < 5; i++) { const c = cloud(); c.position.set(rand(-13, 13), rand(4, 10), rand(-14, -8)); scene.add(c); }
  [-1, 1].forEach(s => { for (let i = 0; i < 3; i++) { const o = tree(); o.scale.setScalar(2.400); o.position.set(s * (wide ? 11 : 7) + s * i * 2.200, -7.200 - i * .3, -6 - i); scene.add(o); } });
  const stage = cyl(3.300, 3.600, .6, '#fff3d6', 0, wide ? -4.300 : -1.700, 0, 48); scene.add(stage); const cy = stage.position.y + 2.900, sh = animal(an(li), 4.700, 1); sh.position.set(0, cy - 2.600, 0); scene.add(sh); let turn = 0; anims.push((t, dt) => { if (!done) { turn += dt; sh.rotation.y = .75 + Math.sin(turn * .8) * .55; sh.update(t); } });
  const clue = block(l[0], '#f4584a', 2.300); clue.position.set(0, cy + (wide ? 4.300 : 4.400), 0); scene.add(clue); pop(clue, .3); anims.push(t => { clue.rotation.y = Math.sin(t * 1.500) * .35; });
  const op = [li, ...ZO.filter(i => i !== li).sort(() => Math.random() - .5).slice(0, 3)].sort(() => Math.random() - .5), cards = op.map((i, k) => { const g = G(box(3.300, 3.300, .5, COL[(k * 2 + 1) % 7], 0, 0, 0, .24), box(2.900, 2.900, .2, '#ffffff', 0, 0, .24, .09)), p = animal(an(i), 2.050); p.position.set(0, -1.150, .85); p.rotation.y = .6; g.add(p); anims.push(t => { p.rotation.y = .5 + Math.sin(t * 1.100 + k) * .45; p.update(t); }); const c = k % 2 ? 1 : -1, rw = Math.floor(k / 2); g.position.set(wide ? c * 6.600 : c * 2, wide ? 1.600 - rw * 3.900 : -4.700 - rw * 3.800, .6); g.i = i; scene.add(g); pop(g, .5 + k * .12); return g; });
  refit = () => frame(0, wide ? -.6 : -2, 0, wide ? 9 : 4.300, wide ? 5.600 : 10.700, .03); refit(); let done = false;
  onDown = async e => { if (done) return; const h = ray(e).intersectObjects(cards, true)[0]; if (!h) return; const g = cards.find(c => c.getObjectById(h.object.id)); if (g.off) return;
    if (g.i !== li) { g.off = 1; FX.no(); let k = 0; anims.push((_, dt) => { k += dt; g.rotation.z = Math.sin(k * 35) * .15 * (1 - k); g.scale.setScalar(1 - Math.min(1, k) * .22); return k < 1; }); voice(`l${String(g.i + 1).padStart(2, '0')}_w1`); return; }
    done = true; FX.win(); star(2); sh.colour(); let k = 0; anims.push((t, dt) => { k += dt; sh.rotation.y = .6 + (k < 1.200 ? k * 5.236 : 0) + Math.sin(k * 1.300) * .4; sh.update(t, Math.abs(Math.sin(k * 5)) * 1.300 * Math.max(.12, 1 - k * .4)); }); for (let i = 0; i < 4; i++) confetti(rand(-3, 3), cy + 1, 1.500, 24, 9); cards.forEach(c => { c.visible = false; });
    await wait(500); if (r !== run) return; scene.remove(clue); const w = $('word'); w.innerHTML = `<span>${joined(l[2])}</span>`; w.hidden = false; await say(l[2], `l${nn}_w1`); if (r !== run) return; await say('رائع!', 'b_good2'); if (r === run) acts(() => shadow(), () => shadow(li)); };
  setTimeout(() => { if (r === run) say(`ما الذي يبدأ بحرف ${l[1].replace(/[ً-ْٰ]/g, '')}؟`, `l${nn}_sound`); }, 700);
}

/* ---------- Juz Amma ---------- */
const AM = amma({ $, wait, rand, pick, S, save, FX, say, stopVoice, G, ball, box, cyl, mesh, M, cloud, pop, confetti, star, anims, frame, younis, letterTex, newScene, cam, go: f => go(f), ray, ac: () => ac, run: () => run, setMode: m => { mode = m; }, setRefit: f => { refit = f; }, refit: () => refit && refit(), setEase: e => { camEase = e; }, setTick: f => { tick = f; }, input: (d, m, u) => { onDown = d; onMove = m; onUp = u; }, onLeave: f => { leave = f; } });
const PR = prayer({ $, wait, rand, pick, S, save, FX, say, voice, stopVoice, G, ball, box, cyl, mesh, M, cloud, confetti, star, anims, frame, younis, mosque, palm, sea, island, AM, snap: still, url, newScene, cam, go: f => go(f), run: () => run, setMode: m => { mode = m; }, setRefit: f => { refit = f; }, refit: () => refit && refit(), setTick: f => { tick = f; }, input: (d, m, u) => { onDown = d; onMove = m; onUp = u; }, onLeave: f => { leave = f; } });

/* ---------- balloons: pop the ones that carry the letter ---------- */
function balloons(li) { const { L } = D;
  mode = 'balloons'; const r = run, l = L[li], nn = String(li + 1).padStart(2, '0'); newScene('#8fdcff', '#9fe08a'); camEase = 3;
  const hill = ball(40, '#7ed957', 0, -47.500, -8); hill.castShadow = false; scene.add(hill, Object.assign(ball(30, '#63c548', -24, -38, -20), { castShadow: false }), Object.assign(ball(30, '#6fce50', 26, -38.500, -22), { castShadow: false }));
  for (let i = 0; i < 7; i++) { const c = cloud(); c.position.set(rand(-14, 14), rand(1, 11), rand(-16, -8)); c.scale.setScalar(rand(1, 1.700)); scene.add(c); }
  refit = () => frame(0, 0, 0, 5.500, 9, .02); refit();
  const need = 5; let got = 0, end = false; const B = [], bar = [], tex = {}, T = i => tex[i] || (tex[i] = letterTex(L[i][0], '#fff'));
  const half = () => Math.tan(cam.fov * Math.PI / 360) * camTo.z, hw = () => Math.min(9, half() * cam.aspect - 1.300);
  for (let i = 0; i < need; i++) { const o = ball(.36, M('#ffffff', { transparent: true, opacity: .55 }), (need / 2 - .5 - i) * 1.050, 0, 1); o.castShadow = false; scene.add(o); bar.push(o); }
  const spawn = low => { const good = !B.some(b => b.good && b.g.position.y < 1) || Math.random() < .4; let i = li; while (!good && i === li) i = Math.floor(Math.random() * L.length); const c = pick(COL), body = ball(1.200, M(c, { roughness: .2 }), 0, 0, 0, 1, 1.150, 1), f = mesh(new THREE.PlaneGeometry(1.750, 1.750), new THREE.MeshBasicMaterial({ map: T(i), transparent: true }), 0, 0, 1.240, false), g = G(body, f, mesh(new THREE.ConeGeometry(.2, .3, 12), c, 0, -1.450, 0), cyl(.025, .025, 1.800, '#ffffff', 0, -2.400, 0, 5), ball(.2, M('#ffffff', { transparent: true, opacity: .55 }), -.5, .75, .82, 1, .7, .4)); body.b = null;
    const lane = B.length ? 0 : 0; let x = rand(-hw(), hw()); for (let n = 0; n < 12 && B.some(b => Math.abs(b.g.position.x - x) < 2.600 && b.g.position.y < -half() + 3.600); n++) x = rand(-hw(), hw()); void lane; g.position.set(x, low === undefined ? -half() - 2.600 : low, 0); scene.add(g); const o = { g, good, i, v: rand(1.900, 2.700), o: rand(0, 6), c }; body.b = f.b = o; B.push(o); };
  onDown = e => { if (end) return; const h = ray(e).intersectObjects(B.map(b => b.g), true).find(h => h.object.b); if (!h) return; const b = h.object.b;
    if (!b.good) { FX.no(); let t = 0; anims.push((_, dt) => { t += dt; b.g.rotation.z = Math.sin(t * 40) * .25 * (1 - t); return t < 1; }); return; }
    FX.pop(); FX.ding(); confetti(b.g.position.x, b.g.position.y, b.g.position.z, 26, 8); scene.remove(b.g); B.splice(B.indexOf(b), 1); bar[got].material = M('#ffc400', { emissive: '#ffae00', emissiveIntensity: .4 }); pop(bar[got], 0, 1.250); star(1);
    if (++got === need) { end = true; FX.win(); setTimeout(async () => { if (r !== run) return; for (let i = 0; i < 5; i++) confetti(rand(-4, 4), rand(-4, 5), 0, 26, 9); await say('أحسنت يا بطل!', 'b_good4'); if (r === run) acts(() => drive((li + 1) % L.length), () => balloons(li)); }, 300); } };
  let next = 0; [-7, -4, -1].forEach(y => spawn(y));
  tick = (t, dt) => { next -= dt; if (!end && next < 0 && B.length < 9) { spawn(); next = .95; } bar.forEach(o => { o.position.y = half() - 2.900; }); for (const b of [...B]) { b.g.position.y += b.v * dt * (end ? 3 : 1); b.g.position.x += Math.sin(t * 1.500 + b.o) * .5 * dt; b.g.rotation.y = Math.sin(t + b.o) * .15; if (b.g.position.y > half() + 2) { scene.remove(b.g); B.splice(B.indexOf(b), 1); } } };
  setTimeout(() => { if (r === run) say(`أين حرف ${l[1].replace(/[ً-ْٰ]/g, '')}؟`, D.key(li, 'qletter')); }, 600);
}

/* ---------- input, loop, start ---------- */
const cvs = R.domElement; let pid = null;
cvs.addEventListener('pointerdown', e => { audio(); if (going || pid !== null) return; pid = e.pointerId; try { cvs.setPointerCapture(pid); } catch (x) {} onDown && onDown(e); });
cvs.addEventListener('pointermove', e => { if (e.pointerId === pid && !going) (e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]).forEach(x => onMove && onMove(x)); });
const up = e => { if (e.pointerId !== pid) return; pid = null; if (!going) onUp && onUp(e); }; cvs.addEventListener('pointerup', up); cvs.addEventListener('pointercancel', e => { if (e.pointerId === pid) pid = null; });
document.addEventListener('visibilitychange', () => { if (document.hidden) { stopVoice(); engine(0); ac && ac.suspend(); } else ac && ac.resume(); });
$('home').onclick = () => { FX.tap(); go(mode === 'surah' ? AM.sky : mode === 'prayer2' ? PR.hub : mode === 'more2' ? back2 : ['drive', 'balloons'].includes(mode) ? () => garage() : world); };
const back = () => { if (mode === 'world' || mode === '') return false; $('home').click(); return true; }; window.appBack = back;
let last = 0, time = 0, slow = 0, frames = 0;
const MO = more({ $, wait, rand, pick, S, save, FX, say, voice, G, ball, box, cyl, mesh, M, confetti, star, anims, frame, younis, animal, mosque, house, tree, cloud, block, pop, ray, letterTex, acts, snap: still, has, PR, newScene, cam, go: f => go(f), run: () => run, setMode: m => { mode = m; }, setRefit: f => { refit = f; }, refit: () => refit && refit(), setTick: f => { tick = f; }, input: (d, m, u) => { onDown = d; onMove = m; onUp = u; }, onLeave: f => { leave = f; } });
/* a word's picture: the animal itself when we have it, its painting when we do not */
const thing = (i, s) => { const n = AN[L[i][3]] || L[i][3], g = new THREE.Group(); if (hasAnimal(n)) { const a = animal(n, s * .84); a.position.y = -s * .42; a.rotation.y = .55; g.add(a); g.up3 = t => { a.rotation.y = .5 + Math.sin(t * 1.1 + i) * .4; a.update(t); }; } else g.add(picture(i, s)); return g; };
const RD = read({ $, wait, rand, pick, S, save, FX, say, voice, G, ball, box, cyl, mesh, M, confetti, star, anims, frame, younis, animal, block, pop, ray, acts, snap: still, L, thing, idx, cam, go: f => go(f), run: () => run, setMode: m => { mode = m; }, setRefit: f => { refit = f; }, refit: () => refit && refit(), setTick: f => { tick = f; }, input: (d, m, u) => { onDown = d; onMove = m; onUp = u; }, onLeave: f => { leave = f; } }, MO);
/* the home button inside a lesson goes back to the menu it came from */
let back2 = null; [[MO, 'duas'], [MO, 'nums'], [MO, 'colours'], [MO, 'stories'], [RD, 'reading'], [RD, 'sums']].forEach(([o, k]) => { const f = o[k]; o[k] = () => { back2 = o[k]; f(); }; });
const PA = parents({ $, S, save, FX, say, stopVoice, world: () => go(world), weak: () => Object.entries(S.ms || {}).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k]) => (k[0] === 'w' ? L[+k.slice(1)][2] : 'حرف ' + L[+k.slice(1)][0])), rows: () => { const c = o => Object.values(o || {}).filter(Boolean).length; return [['الحروف العربية', c(S.done), 28, '#f4584a'], ['القراءة', c(S.rd), RD.N[0], '#e2604a'], ['الحساب', c(S.mt), RD.N[1], '#2f86d6'], ['جزء عمّ', window.QURAN.filter(s => (S.q[s.n] || []).length && S.q[s.n].every(Boolean)).length, 38, '#5b4bc4'], ['الوضوء والصلاة', c(S.pr), 9, '#0f8f96'], ['أذكار اليوم', c(S.du), MO.N[2], '#c9862a'], ['الأرقام', c(S.nu), MO.N[0], '#1fa37e'], ['الألوان والأشكال', c(S.cs), MO.N[1], '#e0508c'], ['قصص الآداب', c(S.st), MO.N[3], '#7a4fd0'], ['English', c(S.doneEn), 26, '#2f7fe0']]; } }); $('pa').onclick = () => { FX.tap(); stopVoice(); PA.open(); };
function step(dt) { time += dt; for (const f of anims.slice()) if (f(time, dt) === false) { const i = anims.indexOf(f); if (i >= 0) anims.splice(i, 1); } tick(time, dt); if (live3) live3(time, dt); const k = 1 - Math.exp(-camEase * dt); cam.position.lerp(camTo, k); look.lerp(lookTo, k); cam.lookAt(look); if (scene.fill) { scene.fill.position.copy(cam.position); scene.fill.target.position.copy(look); } R.render(scene, cam); }
function loop(t) { requestAnimationFrame(loop); if (document.hidden) return; const raw = (t - last) / 1000, dt = Math.min(.05, raw || .016); last = t; if (mode) PA.tick(raw || 0); step(dt);
  /* a weak screen gets fewer pixels, then no shadows, rather than a jerky picture */
  frames++; if (raw > .034 && raw < .5) slow++; if (frames === 90) { if (slow > 50) { if (R.getPixelRatio() > 1) R.setPixelRatio(1), R.setSize(innerWidth, innerHeight, false); else R.shadowMap.enabled = false, scene.traverse(o => o.material && (o.material.needsUpdate = true)); } frames = slow = 0; } }
size(); $('n').textContent = S.stars;
const bin = f => fetch(f).then(r => r.arrayBuffer());
const models = Promise.all([bin('head.bin').then(loadHead), bin('animals.bin').then(loadAnimals)]);
Promise.all([Promise.race([document.fonts.load('800 40px Baloo', 'ب'), wait(4000)]), models]).then(() => { newScene('#8fdcff', '#5fb0c9'); snap(); requestAnimationFrame(loop); });
$('play').onclick = async () => { audio(); FX.win(); $('play').onclick = null; await models; await Promise.race([packed, wait(15000)]); for (const k of ['rabbit', 'duck', 'fox', 'camel', 'horse', 'sheep', 'bear', 'giraffe', 'fish', 'frog', 'deer', 'elephant', 'cat', 'dog', 'bee', 'lion']) PACK[`i/${k}.png`] = still(() => { const a = animal(AN[k] || k, 3); a.rotation.y = .6; return a; }, [0, 2.900, 8.800], [0, 1.500, 0], 256); $('hud').hidden = false; go(() => { $('splash').hidden = true; world(); }); };
if (location.hash === '#test') window.THREE = THREE; window.T = { RD, PR, MO, PA, S, world, AB, setD: k => { D = AB[k]; }, AM, train, shadow, url, get scene() { return scene; }, WORDS, L, race, build, go, drive, balloons, garage, world, isl: i => { isl = i; }, cam, TR, sample, state: () => mode };
