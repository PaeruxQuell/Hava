// Hava Durumum — service worker
// Sayfanın kendisi (index.html, ikonlar) önbelleğe alınır; böylece uygulama gibi hızlı açılır.
// Hava durumu verileri (Open-Meteo, radar, harita) HİÇ önbelleğe alınmaz, her zaman canlı çekilir.
const CACHE = 'hava-v9';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return; // dış istekler (API) doğrudan ağa gider
  if (url.pathname.endsWith('version.json')) return;                       // sürüm kontrolü her zaman canlı

  // Sayfa: önce ağ (güncel sürüm gelsin), internet yoksa önbellek
  if (req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/')) {
    e.respondWith(
      fetch(req)
        .then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); return res; })
        .catch(() => caches.match(req).then(r => r || caches.match('index.html')))
    );
    return;
  }
  // İkonlar ve manifest: önce önbellek
  e.respondWith(caches.match(req).then(r => r || fetch(req)));
});
