// 画面の部品と、一度表示した（または保存した）地図を端末に残し、圏外でも開けるようにする
const SHELL = 'shell-v27', TILES = 'tiles-v1';
const FILES = ['./', 'index.html', 'app.css', 'app.js', 'sync.js', 'config.js', 'leaflet.css', 'leaflet.js', 'manifest.webmanifest', 'icon.svg'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(SHELL).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  if (u.hostname === 'cyberjapandata.gsi.go.jp') {
    e.respondWith(caches.open(TILES).then((c) => c.match(e.request.url).then((hit) => hit || fetch(e.request).then((r) => { c.put(e.request.url, r.clone()); return r; }))));
  } else if (u.origin === location.origin && u.pathname.slice(-11) === 'version.txt') {
    return;   // 版の確認は保存せず、いつもネットから
  } else if (u.origin === location.origin) {
    // 画面の部品は、電波があれば新しいものを取り、なければ保存済みのものを使う
    e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { const k = r.clone(); caches.open(SHELL).then((c) => c.put(e.request, k)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true })));
  }
});
