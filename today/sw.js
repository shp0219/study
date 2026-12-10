/* 오늘의 공부 — /today/ 폴더 전용 서비스 워커 (v1)
   · 범위는 /today/ 안으로만 한정합니다(다른 놀이터 캐시와 섞지 않음).
   · index.html·manifest 는 네트워크 우선 → 새로 배포한 내용이 바로 보입니다.
   · 아이콘은 캐시 우선이라 오프라인에서도 앱이 열립니다.
   · 바깥(다른 도메인) 요청은 건드리지 않습니다. */
const CACHE = 'uni-today-v1';
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(CORE))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function netFirst(req) {
  return fetch(req)
    .then((res) => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      }
      return res;
    })
    .catch(() => caches.match(req));
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (!url.pathname.includes('/today/')) return;

  if (req.mode === 'navigate') {
    e.respondWith(netFirst(req).then((r) => r || caches.match('./index.html')));
    return;
  }
  if (/\.(?:html|js|json|webmanifest)$/.test(url.pathname)) {
    e.respondWith(netFirst(req));
    return;
  }
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      }
      return res;
    }))
  );
});
