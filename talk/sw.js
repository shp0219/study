/* 화상영어 놀이터 — /talk/ 폴더 전용 서비스 워커 (v1)
   · 범위는 /talk/ 안으로만 한정합니다(다른 놀이터 캐시와 섞지 않음).
   · 앱 껍데기(index·data·manifest·아이콘)만 미리 받아 두고,
     교재 그림(pages)은 한 번 본 것만 캐시해 오프라인에서도 넘겨 볼 수 있게 합니다.
   · 음원(audio)은 네트워크 우선 — 브라우저 캐시(30일)가 재생을 맡고,
     이미 받아 둔 음원이 있으면 네트워크가 끊겨도 들을 수 있습니다.
   · 바깥(다른 도메인) 요청은 건드리지 않습니다. */
const CACHE = 'uni-talk-v1';
const CORE = [
  './',
  './index.html',
  './data.js',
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

function put(req, res) {
  if (!res || !res.ok || res.status !== 200) return;
  const copy = res.clone();
  caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
}

function netFirst(req) {
  return fetch(req)
    .then((res) => { put(req, res); return res; })
    .catch(() => caches.match(req));
}

function cacheFirst(req) {
  return caches.match(req).then((hit) => hit || fetch(req).then((res) => { put(req, res); return res; }));
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (!url.pathname.includes('/talk/')) return;

  if (req.mode === 'navigate') {
    e.respondWith(netFirst(req).then((r) => r || caches.match('./index.html')));
    return;
  }
  if (/\.(?:html|js|json|webmanifest)$/.test(url.pathname)) {
    e.respondWith(netFirst(req));
    return;
  }
  if (/\/talk\/(?:pages|audio)\//.test(url.pathname)) {
    /* 교재 그림은 캐시 우선(잘 안 바뀜), 음원은 네트워크 우선 + 받아 둔 것 대체 */
    if (/\/talk\/pages\//.test(url.pathname)) { e.respondWith(cacheFirst(req)); return; }
    e.respondWith(netFirst(req));
    return;
  }
  e.respondWith(cacheFirst(req));
});
