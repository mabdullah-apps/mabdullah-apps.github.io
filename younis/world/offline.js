/* keeps the whole of Juz Amma on the device, so memorising works with no internet. window.OFF = { have, all, on } */
(() => {
  const OFF = window.OFF = { have: 0, all: 0, on: null, ready: false }; if (window.APP) { OFF.ready = true; return; }
  if (!('serviceWorker' in navigator) || !window.caches) return;
  const p3 = n => String(n).padStart(3, '0'), tell = () => { OFF.ready = OFF.all > 0 && OFF.have >= OFF.all; if (OFF.on) OFF.on(); };
  let busy = false; const fill = async () => {
    if (busy) return; busy = true;
    try { const c = await caches.open('younis-quran-1'), got = new Set((await c.keys()).map(r => r.url.split('/').pop())), L = []; window.QURAN.forEach(s => s.v.forEach((_, i) => L.push(p3(s.n) + p3(i + 1) + '.mp3')));
      OFF.all = L.length; OFF.have = L.filter(f => got.has(f)).length; tell(); const T = L.filter(f => !got.has(f)); let bad = 0;
      const one = async () => { while (T.length && bad < 6) { const f = T.shift(); try { const r = await fetch('quran/' + f); if (r.status !== 200) throw 0; await c.put('quran/' + f, r); OFF.have++; tell(); } catch (e) { bad++; } } }; await Promise.all([one(), one(), one(), one()]);
    } catch (e) {} busy = false; };
  addEventListener('load', () => { navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); setTimeout(fill, 4000); }).catch(() => {}); });
  addEventListener('online', () => setTimeout(fill, 1500));
})();
