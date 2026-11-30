/* 혀니의 공부 놀이터 — /hyeoni/ 폴더 전용 서비스 워커 (v1)
   · 이 워커의 범위는 /hyeoni/ 안으로만 한정됩니다(다른 놀이터 폴더와 캐시를 섞지 않음).
   · 화면(HTML)과 앱 코드는 항상 네트워크 우선 → 새로 배포한 내용이 바로 반영됩니다.
   · 아이콘·매니페스트 같은 고정 파일은 캐시해서 오프라인에서도 앱이 열립니다.
   · ../gate.js · ../pwa-install.js 같은 바깥 폴더 요청은 절대 건드리지 않습니다. */
const CACHE = 'hyeoni-study-v1';
const CORE = [
  './index.html',
  './app.js',
  './data.js',
  './manifest.json',
  './icon.svg'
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

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;                    /* 바깥 요청은 그대로 통과 */
  if (!url.pathname.includes('/hyeoni/')) return;                 /* /hyeoni/ 범위 한정 */

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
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
    fetch(req)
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
