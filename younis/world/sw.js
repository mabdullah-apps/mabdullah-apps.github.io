/* Younis works without internet: the app itself is stored on install, the recitation right after (offline.js) */
const V = '3026a08e55', APP = 'younis-app-' + V, QUR = 'younis-quran-1', FILES = ['./', 'amma.js', 'animals.bin', 'animals.js', 'game.js', 'head.bin', 'i/younis.jpg', 'index.html', 'letters.js', 'lib/RoundedBoxGeometry.js', 'lib/font.woff', 'lib/quran.woff', 'lib/three.module.min.js', 'more.js', 'offline.js', 'pack.json', 'parents.js', 'prayer.js', 'ptext.js', 'quran.js', 'read.js', 'younis.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(APP).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('younis-app-') && n !== APP).map(n => caches.delete(n)))).then(() => self.clients.claim())));
/* media players ask for pieces of a file: answer them from the stored copy */
async function piece(req, r) {
  const h = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || ''); if (!h || !r) return r;
  const b = await r.arrayBuffer(), n = b.byteLength, s = h[1] ? +h[1] : Math.max(0, n - +h[2]), e = h[1] && h[2] ? Math.min(+h[2], n - 1) : n - 1;
  if (s >= n) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${n}` } });
  return new Response(b.slice(s, e + 1), { status: 206, headers: { 'Content-Type': r.headers.get('Content-Type') || 'audio/mpeg', 'Content-Range': `bytes ${s}-${e}/${n}`, 'Content-Length': e - s + 1, 'Accept-Ranges': 'bytes' } });
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  const q = u.pathname.includes('/quran/');
  e.respondWith((async () => { const c = await caches.open(q ? QUR : APP), hit = await c.match(e.request.mode === 'navigate' ? './' : u.href.split(/[?#]/)[0]); return hit ? piece(e.request, hit) : fetch(e.request); })());
});
