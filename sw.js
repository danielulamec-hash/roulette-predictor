// Keeps the page on the device, so that it also opens without a network. With a network the newest version wins.
const CACHE = 'roulette-predictor-8228ac5b10cd', FILES = ['./', 'manifest.webmanifest', 'icon-32.png', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'lizenzen.txt'], PATIENCE = 4000;

addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
// Other pages of the same account share this storage: only old versions of this page are thrown away.
addEventListener('activate', (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((n) => n.startsWith('roulette-predictor-') && n !== CACHE && n !== 'roulette-predictor-filme').map((n) => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', (e) => {
  // A player asks for parts of a film: only the server can answer that.
  if (e.request.method !== 'GET' || !e.request.url.startsWith(registration.scope) || e.request.headers.has('range')) return;
  e.respondWith(/\.mp4(\?|$)/.test(e.request.url) ? film(e.request) : answer(e.request));
});

// Films never change under the same address. Once watched, they stay on the device, also for later versions of the page.
async function film(request) {
  const cache = await caches.open('roulette-predictor-filme'), kept = await cache.match(request); if (kept) return kept;
  const r = await fetch(request); if (r.status === 200) void cache.put(request, r.clone()).catch(() => undefined); return r;
}

async function answer(request) {
  const cache = await caches.open(CACHE), name = request.mode === 'navigate' ? './' : request, kept = await cache.match(name, { ignoreSearch: true });
  const fresh = fetch(request).then((r) => { if (r.ok && r.status === 200) void cache.put(name, r.clone()); return r; });
  if (!kept) return fresh;
  // A weak network must not hold up a page that is already here.
  return Promise.race([fresh.then((r) => (r.ok ? r : kept)).catch(() => kept), new Promise((go) => setTimeout(() => go(kept), PATIENCE))]);
}
