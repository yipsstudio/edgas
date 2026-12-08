/* EdGas — Service Worker
   - Aset statis: cache-dulu + segarkan di latar (instan saat dibuka lagi)
   - Halaman (navigasi): jaringan-dulu, cadangan cache saat offline
   - API Google Apps Script, YouTube, dan Google Sign-In TIDAK PERNAH di-cache
   Naikkan VERSI setiap rilis agar pengguna menerima berkas terbaru. */
const VERSI = 'edgas-v1.0.0';
const ASET = [
  './', './index.html', './manifest.json', './css/app.css?v=1.0.0',
  './js/config.js?v=1.0.0', './js/core.js?v=1.0.0', './js/halaman.js?v=1.0.0', './js/admin.js?v=1.0.0',
  './img/hero.jpg', './icons/icon-192.png', './icons/icon-512.png', './icons/favicon-32.png'
];
const JANGAN_CACHE = /script\.google\.com|script\.googleusercontent\.com|youtube\.com|ytimg\.com|googlevideo\.com|accounts\.google\.com|oauth2\.googleapis\.com|api\.fonnte\.com/;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSI).then((c) => c.addAll(ASET)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSI).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (JANGAN_CACHE.test(url.hostname)) return;                 // biarkan langsung ke jaringan
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { const k = r.clone(); caches.open(VERSI).then((c) => c.put('./index.html', k)); return r; })
      .catch(() => caches.match('./index.html')));
    return;
  }
  // aset & font: stale-while-revalidate
  e.respondWith(caches.match(req).then((hit) => {
    const jaringan = fetch(req).then((r) => { if (r && (r.ok || r.type === 'opaque')) { const k = r.clone(); caches.open(VERSI).then((c) => c.put(req, k)); } return r; }).catch(() => hit);
    return hit || jaringan;
  }));
});
