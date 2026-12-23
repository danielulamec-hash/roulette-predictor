// Keeps the page on the device, so that it also opens without a network. With a network the newest version wins.
const CACHE = 'roulette-predictor-fc0d73505653', FILES = ['./', 'manifest.webmanifest', 'icon-32.png', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'lizenzen.txt'], PATIENCE = 4000;

addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
// Other pages of the same account share this storage: only old versions of this page are thrown away.
addEventListener('activate', (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((n) => n.startsWith('roulette-predictor-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', (e) => { if (e.request.method === 'GET' && e.request.url.startsWith(registration.scope)) e.respondWith(answer(e.request)); });

async function answer(request) {
  const cache = await caches.open(CACHE), name = request.mode === 'navigate' ? './' : request, kept = await cache.match(name, { ignoreSearch: true });
  const fresh = fetch(request).then((r) => { if (r.ok && r.status === 200) void cache.put(name, r.clone()); return r; });
  if (!kept) return fresh;
  // A weak network must not hold up a page that is already here.
  return Promise.race([fresh.then((r) => (r.ok ? r : kept)).catch(() => kept), new Promise((go) => setTimeout(() => go(kept), PATIENCE))]);
}
