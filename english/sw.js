/* 유니혀니 영어·파닉스 놀이터 — 허브 전용 서비스 워커 (v1)
   · 캐시 범위: 허브 파일(index.html · app.js · data.js · 아이콘 · manifest)만.
   · lv/ (영어 회화 놀이터) 와 ../gate.js · ../pwa-install.js 는 절대 건드리지 않습니다.
   · 화면(HTML)·앱 코드는 네트워크 우선(브라우저 HTTP 캐시도 건너뜀) → 새로 배포한 내용이 바로 반영됩니다. */
const CACHE = 'uni-english-hub-v5';
const CORE = [
  './index.html',
  './app.js',
  './data.js',
  './videos.js',
  './manifest.webmanifest',
  './icon.svg',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png'
];
const BASE = new URL('./', self.location).pathname;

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
      .then((keys) => Promise.all(
        keys.filter((k) => k.indexOf('uni-english-hub-') === 0 && k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;            /* 바깥 요청은 그대로 통과 */
  if (url.pathname.indexOf(BASE) !== 0) return;          /* 허브 폴더 안만 */
  const rest = url.pathname.slice(BASE.length);
  if (rest === '' || rest.indexOf('lv/') === 0) return;  /* 영어 놀이터 폴더는 맡지 않음 */

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
    );
    return;
  }

  e.respondWith(
    fetch(req, { cache: 'no-store' })
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
