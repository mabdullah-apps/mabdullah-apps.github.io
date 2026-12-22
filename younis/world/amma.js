/* Juz Amma for memorising: the sky of surahs, and the lesson for one surah, verse by verse.
   A verse goes through: listen (the sheikh, repeated) -> say it with the words shown -> say it from memory with the words covered.
   The app does not judge the recitation: the child hears his own voice, then the sheikh, and marks the verse himself (or a parent does). */
import * as THREE from 'three';
const Q = window.QURAN, BASM = Q[0].v[0];
const SHEIKH = 'المنشاوي';
const p3 = n => String(n).padStart(3, '0'), arn = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
/* the opening basmala is shown on its own line; the verse itself is never altered */
const bare = t => t.replace(/[\u064b-\u065f\u0670\u06d6-\u06ed]/g, '');
const split = (s, i) => { const t = s.v[i]; if (i || s.n === 1) return ['', t]; const w = t.split(' '); return w.length > 4 && bare(w.slice(0, 4).join(' ')) === bare(BASM) ? [w.slice(0, 4).join(' '), w.slice(4).join(' ')] : ['', t]; };

export default function amma(A) {
  const { $, wait, rand, pick, S, save, FX, say, G, ball, box, cyl, mesh, M, cloud, pop, confetti, star, anims, frame, younis, letterTex } = A;
  S.q = S.q || {}; S.rep = S.rep || 3;
  try { const o = JSON.parse(localStorage.getItem('younis.v2') || '{}').q || {}; Q.forEach(s => { if (o[s.n] && o[s.n].mem && !S.q[s.n]) S.q[s.n] = s.v.map(() => 1); }); } catch (e) {}
  const rec = s => S.q[s.n] || (S.q[s.n] = s.v.map(() => 0)), cnt = s => (S.q[s.n] || []).filter(Boolean).length, full = s => cnt(s) === s.v.length;
  const audioUrl = (s, a) => `quran/${p3(s)}${p3(a)}.mp3`;
  const AU = new Audio(); let auEnd = null, scr = 0;
  const quiet = () => { const f = auEnd; auEnd = null; AU.pause(); if (f) f(false); };
  const play = u => new Promise(res => { quiet(); A.stopVoice(); let d = false; const fin = ok => { if (d) return; d = true; if (auEnd === fin) auEnd = null; res(ok); }; auEnd = fin; AU.onended = () => fin(true); AU.onerror = () => fin(null); AU.src = u; AU.play().catch(e => { if (e.name !== 'AbortError') fin(null); }); });

  function nameTex(t, sub) { const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.textAlign = 'center'; x.direction = 'rtl'; x.lineJoin = 'round'; x.font = '800 104px Baloo'; x.lineWidth = 24; x.strokeStyle = '#1c1550'; x.strokeText(t, 256, 118); x.fillStyle = '#fff'; x.fillText(t, 256, 118); x.font = '700 56px Baloo'; x.lineWidth = 16; x.strokeText(sub, 256, 204); x.fillStyle = '#ffe27a'; x.fillText(sub, 256, 204); const k = new THREE.CanvasTexture(c); k.colorSpace = THREE.SRGBColorSpace; return k; }
  const shape = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .52 : 1, w = i * .6283 + 1.571; shape[i ? 'lineTo' : 'moveTo'](Math.cos(w) * r, Math.sin(w) * r); }
  const starGeo = () => new THREE.ExtrudeGeometry(shape, { depth: .28, bevelSize: .14, bevelThickness: .14, bevelSegments: 3 });
  function night(scene) { for (let i = 0; i < 260; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(rand(.05, .16), 5, 4), new THREE.MeshBasicMaterial({ color: pick(['#ffffff', '#ffe9a8', '#b9c8ff']), fog: false })); o.position.set(rand(-34, 34), rand(-130, 26), rand(-26, -14)); scene.add(o); } }
  function crescent(s = 1) { const h = new THREE.Shape(); h.absarc(0, 0, 2.5, .75, 5.53, false); h.absarc(1.25, 0, 2.12, 5.15, 1.13, true); const m = mesh(new THREE.ExtrudeGeometry(h, { depth: .5, bevelSize: .22, bevelThickness: .22, bevelSegments: 4, curveSegments: 40 }), M('#ffe27a', { emissive: '#ffb52e', emissiveIntensity: .5 })); m.scale.setScalar(s); m.rotation.z = .45; return m; }

  /* ---------- the sky: every surah is a star on a cloud, from the shortest up ---------- */
  function sky() {
    A.setMode('sky'); const scene = A.newScene('#1d1757', '#a79ff0'); scene.fog = null; $('home').style.visibility = ''; night(scene);
    const mo = crescent(.9); mo.position.set(-2.1, 7.7, -5); scene.add(mo); anims.push(t => { mo.rotation.y = Math.sin(t * .7) * .35; });
    const wide = A.cam.aspect > 1.1, C = wide ? 5 : 2, hits = [], gap = wide ? 5.2 : 4.6, dy = wide ? 4.6 : 4.5, gm = starGeo(); let nxt = Q.findIndex(s => !full(s)); if (nxt < 0) nxt = 0;
    const at = i => { const r = Math.floor(i / C), c = i % C, k = r % 2 ? C - 1 - c : c; return [((C - 1) / 2 - k) * gap, 2.6 - r * dy - (wide ? 0 : c * .8), 0]; };
    Q.forEach((s, i) => { const [x, y] = at(i), on = full(s), part = cnt(s) > 0, g = G(), c = cloud(); c.scale.set(1.05, .75, .7); c.position.set(0, -1.15, -.7);
      const st = mesh(gm, on ? M('#ffd23f', { emissive: '#ffae00', emissiveIntensity: .65, roughness: .3 }) : part ? M('#ff9db8', { emissive: '#d84a7c', emissiveIntensity: .35 }) : M('#8f86e8', { emissive: '#4a3fc0', emissiveIntensity: .35 })); st.scale.setScalar(1.15); st.position.y = .45;
      const lb = mesh(new THREE.PlaneGeometry(4.2, 2.1), new THREE.MeshBasicMaterial({ map: nameTex(s.name, part || on ? `${arn(cnt(s))} من ${arn(s.v.length)}` : `${arn(s.v.length)} ${s.v.length > 10 ? 'آية' : 'آيات'}`), transparent: true, depthTest: false }), 0, -1.25, 1.1, false); lb.renderOrder = 5;
      g.add(c, st, lb); g.position.set(x, y, 0); g.i = i; st.root = lb.root = g; c.children.forEach(o => { o.root = g; hits.push(o); }); hits.push(st, lb); scene.add(g); anims.push(t => { st.rotation.y = Math.sin(t * (i === nxt ? 2.4 : .9) + i) * (i === nxt ? .7 : .35); if (i === nxt) st.scale.setScalar(1.2 + Math.sin(t * 4) * .1); }); });
    const y = younis({ robe: true, kufi: true, lod: 1, pose: 'wave' }); y.scale.setScalar(.44); const [nx, ny] = at(nxt); y.position.set(nx + (nx > 0 ? -1.75 : 1.75), ny - .75, 1); scene.add(y); anims.push(t => { y.position.y = ny - .75 + Math.abs(Math.sin(t * 3)) * .14; });
    const rows = Math.ceil(38 / C), low = 2.6 - (rows - 1) * dy; let cy = Math.min(1.2, ny - (wide ? 0 : 1.5)), vy = 0;
    const put = () => { cy = Math.max(low, Math.min(1.2, cy)); frame(0, cy, 0, wide ? 13 : 5, wide ? 6 : 9.5, 0); }; A.setRefit(put); put(); A.setEase(9);
    let py = 0, x0 = 0, mv = 0, down = false; const half = () => wide ? 6 : 9.5;
    A.input(e => { down = true; py = e.clientY; x0 = e.clientX; mv = 0; vy = 0; }, e => { if (!down) return; const d = (e.clientY - py) / innerHeight * 2 * half(); py = e.clientY; mv += Math.abs(d) * 20 + Math.abs(e.clientX - x0) * .1; x0 = e.clientX; cy += d; vy = d * 40; put(); }, e => { down = false; if (mv > 12) return; const h = A.ray(e).intersectObjects(hits)[0]; if (!h) return; const g = h.object.root; FX.ding(); confetti(g.position.x, g.position.y, 1, 16, 6); setTimeout(() => A.go(() => surah(g.i)), 220); });
    A.setTick((t, dt) => { if (!down && Math.abs(vy) > .05) { cy += vy * dt; vy *= Math.exp(-3 * dt); put(); } });
    const r = A.run(); setTimeout(() => { if (r === A.run()) say('اختر نجمة سورة لتحفظها', 'n_sky'); }, 700);
    const of = document.createElement('div'); of.id = 'off'; document.body.append(of); const O = window.OFF, sh = () => { of.hidden = !O.all; of.className = O.ready ? 'ok' : ''; of.textContent = O.ready ? 'يعمل بدون إنترنت' : `حفظ التلاوة على الجهاز ${Math.floor(O.have / O.all * 100)}%`; }; O.on = sh; sh(); A.onLeave(() => { O.on = null; of.remove(); });
  }

  /* ---------- one surah ---------- */
  function surah(si) {
    A.setMode('surah'); const r = A.run(), s = Q[si], R = rec(s), live = () => r === A.run(); const scene = A.newScene('#2a1f73', '#a79ff0'); scene.fog = null; $('home').style.visibility = '';
    for (let i = 0; i < 110; i++) { const o = new THREE.Mesh(new THREE.SphereGeometry(rand(.04, .12), 5, 4), new THREE.MeshBasicMaterial({ color: pick(['#fff', '#ffe9a8', '#b9c8ff']) })); o.position.set(rand(-22, 22), rand(-14, 14), rand(-16, -8)); scene.add(o); }
    const Y = younis({ robe: true, kufi: true, pose: 'book' }); Y.scale.setScalar(1.12); Y.position.y = -.42; { const mu = G(box(.62, .06, .86, '#0f7f58', -.3, 0, 0, .03), box(.62, .06, .86, '#0f7f58', .3, 0, 0, .03), box(.56, .07, .78, '#fffaf0', -.285, .04, 0, .03), box(.56, .07, .78, '#fffaf0', .285, .04, 0, .03)); mu.children[0].rotation.z = mu.children[2].rotation.z = -.16; mu.children[1].rotation.z = mu.children[3].rotation.z = .16; for (let i = 0; i < 6; i++) [-1, 1].forEach(s => { const l = box(.4, .012, .03, '#8a7a55', s * .29, .085, -.27 + i * .11, .004); l.rotation.z = s * .16; mu.add(l); }); mu.position.set(0, .98, .98); mu.rotation.x = .55; Y.add(mu); } const cl = cloud(); cl.scale.set(2.2, 1, 1.4); cl.position.set(0, -.75, -.2); const mo = crescent(.62); mo.position.set(-2.900, 2.300, -2.500);
    const lan = [-1, 1].map(k => { const l = G(cyl(.03, .03, 3, '#ffc400', 0, 2, 0, 6), cyl(.12, .42, .4, '#ffc400', 0, .45, 0, 8), mesh(new THREE.CylinderGeometry(.42, .34, .8, 8), M('#ffd98a', { emissive: '#ff9d2e', emissiveIntensity: .9 }), 0, -.15, 0), cyl(.34, .16, .2, '#ffc400', 0, -.65, 0, 8)); l.position.set(k * 3.6, 3.1, -1); scene.add(l); anims.push(t => { l.rotation.z = Math.sin(t * 1.3 + k) * .06; }); return l; }); void lan;
    const grp = G(Y, cl, mo); scene.add(grp);
    A.setRefit(() => { const wide = A.cam.aspect > 1.1; wide ? frame(-7.2, 1.3, 0, 12, 4.6, .04) : frame(0, -4.7, 0, 4.2, 9.3, .04); }); A.refit(); A.input(null, null, null);
    let mood = 0, lvl = 0, missed = 0; A.setTick((t, dt) => { Y.lift = mood === 1 ? .12 : 0; Y.rest = mood === 2 ? .7 : .35; grp.position.y = Math.sin(t * 1.4) * .1; const m = $('mic'); if (m) m.style.setProperty('--l', lvl.toFixed(2)); void dt; });
    let v = R.findIndex(x => !x), tk = 0; if (v < 0) v = 0; let mode = 'idle', st = 0;
    const el = $('sura'); el.hidden = false; document.body.classList.add('sr'); const id = ++scr;
    const ok = t => live() && t === tk && id === scr;
    const stop = () => { tk++; quiet(); micOff(); lvl = 0; mood = 0; mode = 'idle'; };
    A.onLeave(() => { stop(); scr++; document.body.classList.remove('sr'); removeEventListener('resize', fit); el.hidden = true; el.innerHTML = ''; });
    const I = { ear: '<path d="M4 9v6h4l5 5V4L8 9z"/><path d="M16 8a5.500 5.500 0 0 1 0 8M18.500 5a9.500 9.500 0 0 1 0 14" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>', mic: '<rect x="8.500" y="2" width="7" height="12" rx="3.500"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/>', mind: '<path d="M7 18a4.500 4.500 0 0 1-.6-8.950A6 6 0 0 1 18 8.500a4.800 4.800 0 0 1-.5 9.500z"/>', ok: '<path d="m4 13 5.500 5.500L20 7" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>', redo: '<path d="M12 5a7.500 7.500 0 1 0 7.200 9.500" fill="none" stroke="currentColor" stroke-width="3.200" stroke-linecap="round"/><path d="m11 1 6 4-6 4z"/>', stop: '<rect x="6" y="6" width="12" height="12" rx="2.500"/>' }, svg = k => `<svg viewBox="0 0 24 24" fill="currentColor">${I[k]}</svg>`;
    el.innerHTML = `<div class="sh"><h2>سورة ${s.name}</h2><span id="shk"></span><button id="rp"></button></div><div class="vs" id="vs"></div><div class="mus"><div class="bs" id="bs"></div><div class="ay" id="ay"></div></div><div class="stp" id="stp"></div><div class="cta" id="cta"></div>`;
    const head = () => { $('shk').textContent = 'الشيخ ' + SHEIKH; $('rp').textContent = `تكرار ×${arn(S.rep)}`; };
    $('rp').onclick = () => { FX.tap(); S.rep = S.rep === 1 ? 3 : S.rep === 3 ? 5 : S.rep === 5 ? 7 : 1; save(); head(); };
    const dots = () => { $('vs').innerHTML = s.v.map((_, i) => `<button data-i="${i}" class="${R[i] ? 'on' : ''}${i === v ? ' now' : ''}" aria-label="الآية ${i + 1}">${arn(i + 1)}</button>`).join(''); const n = $('vs').querySelector('.now'); if (n) $('vs').scrollLeft += n.getBoundingClientRect().left - $('vs').getBoundingClientRect().left - $('vs').clientWidth / 2 + 24; };
    $('vs').onclick = e => { const b = e.target.closest('button'); if (!b) return; stop(); FX.tap(); v = +b.dataset.i; show(v); step(0); };
    /* the text, as large as fits */
    function show(i, cls = '') { const [b, t] = split(s, i), a = $('ay'); $('bs').textContent = b; a.className = 'ay ' + cls; a.innerHTML = t.split(' ').map(w => `<span>${w}</span>`).join(' ') + `&nbsp;<i>${arn(i + 1)}</i>`; dots(); fit(); }
    function fit() { const a = $('ay'), box = a.parentElement; if (!a) return; let f = Math.min(88, innerWidth * .115); const put = () => { a.style.fontSize = f + 'px'; $('bs').style.fontSize = Math.max(14, Math.min(30, f * .62)) + 'px'; }; put(); while (f > 17 && a.scrollHeight + $('bs').offsetHeight > box.clientHeight - 30) { f -= 2; put(); } }
    const steps = () => { $('stp').innerHTML = [['ear', 'اسمع'], ['mic', 'ردّد'], ['mind', 'من حفظك']].map(([k, n], i) => `<button data-s="${i}" class="${i === st ? 'now' : i < st ? 'was' : ''}">${svg(k)}<span>${n}</span></button>`).join(''); $('stp').querySelectorAll('button').forEach(b => b.onclick = () => { stop(); FX.tap(); step(+b.dataset.s, 1); }); };
    const cta = h => { $('cta').innerHTML = h; };
    const big = (k, c, label, idn) => `<button class="mb ${c}" id="${idn}" aria-label="${label}">${svg(k)}</button><b class="lb">${label}</b>`;
    function step(n, auto) { st = n; steps(); show(v, n === 2 ? 'hid' : ''); if (n === 0) { cta(big('ear', 'g', 'اسمع الشيخ', 'b0')); $('b0').onclick = listen; if (auto) listen(); } else { cta(big('mic', 'r', n === 1 ? 'اضغط وردّد الآية' : 'قلها من حفظك', 'mic')); $('mic').onclick = () => turn(n === 2); if (auto === 2) turn(n === 2); } }
    async function sheikh(i, t, cls) { mood = 1; show(i, cls); const o = await play(audioUrl(s.n, i + 1)); mood = 0; if (!ok(t)) return false; if (o === null) { cta(`<p class="er">لم تُحفظ هذه الآية على الجهاز بعد. اتصل بالإنترنت مرة واحدة واضغط «اسمع».</p>${big('ear', 'g', 'اسمع الشيخ', 'b0')}`); $('b0').onclick = listen; return false; } return true; }
    async function listen() {
      stop(); const t = tk; mode = 'play'; st = 0; steps(); cta(big('stop', 'g', 'إيقاف', 'b0')); $('b0').onclick = () => { stop(); FX.tap(); step(0); };
      /* tie this verse to the one before it */
      if (v > 0) { if (!await sheikh(v - 1, t, 'dim')) return; }
      for (let k = 0; k < S.rep; k++) { const l = $('cta').querySelector('.lb'); if (l) l.textContent = `المرة ${arn(k + 1)} من ${arn(S.rep)}`; if (!await sheikh(v, t, 'lit')) return; await wait(450); if (!ok(t)) return; }
      await say('دورك! ردّد الآية', 'b_turn'); if (!ok(t)) return; step(1, 2);
    }
    /* the child's turn: recorded on this device only, and only to be played back to him */
    let stream = null, mr = null;
    function micOff() { if (mr && mr.state !== 'inactive') { mr.onstop = null; try { mr.stop(); } catch (e) {} } mr = null; if (stream) stream.getTracks().forEach(x => x.stop()); stream = null; }
    async function turn(hid) {
      stop(); const t = tk; mode = 'rec'; show(v, hid ? 'hid' : 'lit'); let chunks = [], spoke = 0, sil = 0, blob = null;
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } }); } catch (e) { stream = null; }
      if (!ok(t)) { micOff(); return; }
      cta(big('stop', 'r on', stream ? 'أسمعك… اضغط لما تخلّص' : 'قلها بصوت عالٍ ثم اضغط', 'mic')); let end = false; $('mic').onclick = () => { end = true; }; mood = 2; FX.tap();
      const t0 = performance.now(), max = Math.max(9, s.v[v].length * .26) * 1000; let an = null, buf = null, src = null;
      if (stream) { try { mr = new MediaRecorder(stream); mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); }; mr.start(); } catch (e) { mr = null; } const ac = A.ac(); if (ac) { src = ac.createMediaStreamSource(stream); an = ac.createAnalyser(); an.fftSize = 1024; src.connect(an); buf = new Float32Array(1024); } }
      while (!end) { await wait(70); if (!ok(t)) return; if (an) { an.getFloatTimeDomainData(buf); let q = 0; for (const x of buf) q += x * x; q = Math.sqrt(q / buf.length); lvl = Math.min(1, q * 9); if (q > .011) { spoke += 70; sil = 0; } else sil += 70; if (spoke > 900 && sil > 2600) end = true; } if (performance.now() - t0 > max * 2) end = true; }
      lvl = 0; mood = 0; if (src) src.disconnect();
      if (mr) { blob = await new Promise(res => { mr.onstop = () => res(new Blob(chunks, { type: mr.mimeType })); try { mr.stop(); } catch (e) { res(null); } setTimeout(() => res(null), 2500); }); mr = null; } micOff(); if (!ok(t)) return;
      /* asked once to speak up; a second time the lesson goes on, the microphone may just be weak */
      if (an && spoke < 280 && !missed) { missed = 1; await say('ما سمعتك! قلها بصوت أعلى', 'b_again'); if (ok(t)) step(hid ? 2 : 1); return; }
      show(v, 'lit');
      if (blob && blob.size) { cta(`<b class="lb">هذا صوتك أنت</b>`); const u = URL.createObjectURL(blob); await play(u); URL.revokeObjectURL(u); if (!ok(t)) return; await wait(250); if (!ok(t)) return; }
      if (!hid) { star(1); await say('أحسنت!', pick(['b_good1', 'b_good2', 'b_good3'])); if (!ok(t)) return; step(2); await say('الآن قلها من حفظك', 'b_comp'); return; }
      cta(`<b class="lb">واسمع الشيخ وقارن</b>`); if (!await sheikh(v, t, 'lit')) return;
      cta(`<div class="two">${big('redo', 't', 'مرة أخرى', 'ag')}</div><div class="two">${big('ok', 'g', 'حفظتها!', 'yes')}</div>`); $('ag').onclick = () => { FX.tap(); step(0, 1); }; $('yes').onclick = mark;
    }
    async function mark() {
      stop(); const t = tk; const fresh = !R[v]; R[v] = 1; save(); if (fresh) star(3); FX.win(); dots(); for (let i = 0; i < 3; i++) confetti(rand(-3, 3), rand(-2, 3), 2, 24, 9); cta('');
      if (full(s)) return finish(); await say('ما شاء الله!', pick(['b_good4', 'b_good2'])); if (!ok(t)) return; let n = v; do n = (n + 1) % s.v.length; while (R[n]); v = n; step(0, 1);
    }
    async function finish() { const t = tk; for (let i = 0; i < 6; i++) setTimeout(() => { if (ok(t)) confetti(rand(-4, 4), rand(-3, 4), 2, 30, 11); }, i * 250); $('stp').innerHTML = ''; $('ay').className = 'ay fin'; $('bs').textContent = ''; $('ay').innerHTML = `<b>حفظت سورة ${s.name}</b>`; $('ay').style.fontSize = '';
      await say('أضاءت نجمة السورة!', 'b_star'); if (!ok(t)) return; cta(`<div class="two">${big('redo', 't', 'سمّعها كلها', 'all')}</div><div class="two">${big('mind', 'g', 'العب واختبر', 'qz')}</div>`); $('all').onclick = whole; $('qz').onclick = quiz; }
    async function whole() { stop(); const t = tk; st = 0; steps(); cta(big('stop', 'g', 'إيقاف', 'b0')); $('b0').onclick = () => { stop(); step(0); }; for (let i = 0; i < s.v.length; i++) if (!await sheikh(i, t, 'lit')) return; if (ok(t)) finish(); }
    /* what comes next? */
    async function quiz() {
      stop(); const t = tk, T = s.v.map((_, i) => split(s, i)[1]), can = T.map((_, i) => i).filter(i => i < T.length - 1 && T.indexOf(T[i]) === T.lastIndexOf(T[i])); $('stp').innerHTML = ''; let got = 0;
      const order = can.sort(() => Math.random() - .5).slice(0, 3);
      for (const q of order) { $('bs').textContent = ''; cta(''); show(q, 'lit'); mood = 1; const o = await play(audioUrl(s.n, q + 1)); mood = 0; if (!ok(t)) return; if (o === null) { step(0); return; }
        const right = T[q + 1], pool = [...new Set([...T, ...Q[(si + 1) % 38].v.map((_, i) => split(Q[(si + 1) % 38], i)[1]), ...Q[(si + 2) % 38].v.map((_, i) => split(Q[(si + 2) % 38], i)[1])])].filter(x => x !== right && x !== T[q]);
        const op = [right, ...pool.sort(() => Math.random() - .5).slice(0, 2)].sort(() => Math.random() - .5); $('bs').textContent = ''; $('ay').className = 'ay opt'; $('ay').style.fontSize = ''; $('ay').innerHTML = '<b>ما الآية التي بعدها؟</b>' + op.map((x, i) => `<button data-i="${i}">${x}</button>`).join(''); say('ما الآية التي بعدها؟', 'b_nextv');
        await new Promise(res => $('ay').querySelectorAll('button').forEach(b => b.onclick = () => { if (op[+b.dataset.i] === right) { b.className = 'yes'; FX.ding(); star(1); got++; confetti(0, 0, 2, 26, 9); setTimeout(res, 1300); } else { b.className = 'no'; b.disabled = true; FX.no(); } })); if (!ok(t)) return; }
      FX.win(); await say('أحسنت يا بطل!', 'b_good4'); if (ok(t)) finish();
    }
    addEventListener('resize', fit); head(); steps(); show(v); cta(big('ear', 'g', 'اسمع الشيخ', 'b0')); $('b0').onclick = listen; if (document.fonts) document.fonts.load('30px Quran', 'بسم').then(() => { if (live()) show(v); });
    setTimeout(() => { if (live() && mode === 'idle') say(full(s) ? `راجع سورة ${s.name}` : `سورة ${s.name}`, 's' + p3(s.n)); }, 700);
  }
  return { sky, surah, play, quiet, audioUrl, text: (s, a) => split(Q.find(x => x.n === s), a - 1)[1] };
}
