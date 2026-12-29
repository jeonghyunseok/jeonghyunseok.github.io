/* 재의 주파수 (ASHFALL · 129.4 MHz) v5.1 — GitHub Pages 오프라인 캐시 서비스 워커
 * index.html이 https + *.github.io (또는 로컬 테스트 localhost)에서만 등록한다.
 * 전략: 설치 시 전체 파일 프리캐시 → 같은 오리진 GET 요청은 캐시 우선(즉시 로딩),
 *       내비게이션(HTML)은 네트워크 우선 + 실패 시 캐시 폴백. */
const VERSION = 'ashfall-1294-v51-1';
const SCOPE = self.registration.scope;
const urlOf = (p) => new URL(p, SCOPE).href;
const INDEX = urlOf('index.html');
const CORE = [
  './', './index.html', './style.css', './manifest.webmanifest',
  './src/audio.js', './src/sprites.js', './src/world.js', './src/story.js', './src/codex.js', './src/v5.js', './src/game.js',
  './fonts/Galmuri11.ttf', './fonts/Galmuri11-Bold.ttf',
  './assets/title-bg.webp', './assets/icon-180.png', './assets/icon-192.png', './assets/icon-512.png', './assets/icon-maskable-512.png',
  './assets/boss-b1.webp', './assets/boss-b2.webp', './assets/boss-b3.webp', './assets/boss-b4.webp', './assets/boss-b5.webp', './assets/boss-b6.webp',
  './assets/mon-armorclam.webp', './assets/mon-ashbear.webp', './assets/mon-ashslime.webp', './assets/mon-concretegolem.webp', './assets/mon-dunefox.webp',
  './assets/mon-dusthare.webp', './assets/mon-flameimp.webp', './assets/mon-frostwolf.webp', './assets/mon-frozenpenguin.webp', './assets/mon-lavalizard.webp',
  './assets/mon-rustbird.webp', './assets/mon-sentrybird.webp', './assets/mon-sporefairy.webp', './assets/mon-toxiccrab.webp',
  './assets/portrait-arin.webp', './assets/portrait-hero.webp', './assets/portrait-miru.webp', './assets/portrait-roan.webp', './assets/portrait-trader.webp', './assets/portrait-vern.webp',
  './assets/scene-bunker.webp', './assets/scene-ending.webp'
].map(urlOf);

self.addEventListener('install', (ev) => {
  ev.waitUntil((async () => {
    try {
      const cache = await caches.open(VERSION);
      // 하나가 실패해도 나머지는 남도록 개별 add (all-or-nothing 방지)
      await Promise.all(CORE.map((u) => cache.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    } catch (e) { }
    try { await self.skipWaiting(); } catch (e) { }
  })());
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k.indexOf('ashfall-1294-') === 0 && k !== VERSION).map((k) => caches.delete(k)));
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
          c.put(INDEX, fresh.clone()).catch(() => {});
        }
        return fresh;
      } catch (e) {
        const c = await caches.open(VERSION);
        return (await c.match(INDEX)) || (await c.match(urlOf('./'))) || Response.error();
      }
    })());
    return;
  }

  // 캐시 우선(즉시 로딩) + 백그라운드 재검증(stale-while-revalidate): 온라인이면 다음 접속에 최신 파일로 바뀐다
  ev.respondWith((async () => {
    const c = await caches.open(VERSION);
    const hit = await c.match(req, { ignoreSearch: true });
    const netP = fetch(req).then((res) => {
      if (res && res.ok) c.put(req, res.clone()).catch(() => {});
      return res;
    }).catch(() => null);
    if (hit) {
      ev.waitUntil(netP.then(() => {}, () => {}));
      return hit;
    }
    const res = await netP;
    return res || Response.error();
  })());
});
