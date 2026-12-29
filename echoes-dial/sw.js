/* 만년의 다이얼 (Echoes Dial · 129.4 MHz) — GitHub Pages 오프라인 캐시 서비스 워커
 * index.html 이 https + *.github.io (또는 로컬 테스트 localhost)에서만 등록한다.
 * 전략: 설치 시 전체 프리캐시 → 같은 오리진 GET 은 캐시 우선(즉시 로딩) + 백그라운드 재검증,
 *       내비게이션(HTML)은 네트워크 우선 + 실패 시 캐시 폴백. */
const VERSION = 'echoes-dial-v1-0';
const SCOPE = self.registration.scope;
const urlOf = (p) => new URL(p, SCOPE).href;
const INDEX = urlOf('index.html');
const CORE = [
  './', './index.html', './style.css', './manifest.webmanifest',
  './src/data.js', './src/audio.js', './src/art.js', './src/core.js', './src/combat.js', './src/bosses.js', './src/render.js', './src/main.js',
  './fonts/Galmuri11.ttf', './fonts/Galmuri11-Bold.ttf',
  './assets/title-cover.webp', './assets/ending.webp',
  './assets/era1.webp', './assets/era2.webp', './assets/era3.webp', './assets/era4.webp', './assets/era5.webp', './assets/era6.webp',
  './assets/icon-180.png', './assets/icon-192.png', './assets/icon-512.png', './assets/icon-maskable-512.png'
].map(urlOf);

self.addEventListener('install', (ev) => {
  ev.waitUntil((async () => {
    try {
      const cache = await caches.open(VERSION);
      await Promise.all(CORE.map((u) => cache.add(new Request(u, { cache: 'reload' })).catch(() => { })));
    } catch (e) { }
    try { await self.skipWaiting(); } catch (e) { }
  })());
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.indexOf('echoes-dial-') === 0 && k !== VERSION).map((k) => caches.delete(k)));
    } catch (e) { }
    try { await self.clients.claim(); } catch (e) { }
  })());
});

self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.href.indexOf(SCOPE) !== 0) return;

  if (req.mode === 'navigate') {
    ev.respondWith((async () => {
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok) {
          const c = await caches.open(VERSION);
          c.put(INDEX, fresh.clone()).catch(() => { });
        }
        return fresh;
      } catch (e) {
        const c = await caches.open(VERSION);
        return (await c.match(INDEX)) || (await c.match(urlOf('./'))) || Response.error();
      }
    })());
    return;
  }

  ev.respondWith((async () => {
    const c = await caches.open(VERSION);
    const hit = await c.match(req, { ignoreSearch: true });
    const netP = fetch(req).then((res) => {
      if (res && res.ok) c.put(req, res.clone()).catch(() => { });
      return res;
    }).catch(() => null);
    if (hit) {
      ev.waitUntil(netP.then(() => { }, () => { }));
      return hit;
    }
    const res = await netP;
    return res || Response.error();
  })());
});
