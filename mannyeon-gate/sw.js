/* 만년의 문 — 오프라인 캐시 (GitHub Pages/localhost에서만 등록) */
var CACHE = 'mannyeon-gate-v2';
var ASSETS = [
  './', './index.html', './style.css', './manifest.webmanifest',
  './src/data.js', './src/audio.js', './src/art.js', './src/sprites.js', './src/core.js',
  './src/equip.js', './src/companions.js', './src/combat.js', './src/bosses.js', './src/render.js', './src/main.js',
  './fonts/Galmuri11.ttf', './fonts/Galmuri11-Bold.ttf',
  './assets/icon-180.png', './assets/icon-192.png', './assets/icon-512.png', './assets/icon-maskable-512.png',
  './assets/title-cover.jpg',
  './assets/illus/title.webp', './assets/illus/era0.webp', './assets/illus/era1.webp', './assets/illus/era2.webp',
  './assets/illus/era3.webp', './assets/illus/era4.webp', './assets/illus/era5.webp',
  './assets/illus/ending_a.webp', './assets/illus/ending_b.webp'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return k === CACHE ? null : caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then(function (r) { return r || fetch(e.request).then(function (res) { return res; }).catch(function () { return caches.match('./index.html'); }); }));
});
