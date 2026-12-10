/* CU 2026 손익표 — /cu2026/ 전용 서비스 워커 (v2)
   · 이 폴더(/cu2026/)의 파일만 다룹니다. 아이들 놀이터 파일은 건드리지 않습니다.
   · 화면(HTML)은 네트워크 우선 → 새로 배포한 내용이 바로 반영되고, 인터넷이 없으면
     마지막에 받아 둔 화면을 씁니다(오프라인에서도 잠금 화면과 손익표가 열립니다).
   · 아이콘·manifest는 캐시 먼저(빠른 설치 화면). */
const CACHE = 'cu2026-v2';
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-180.png',
  './icon-192.png',
  './icon-512.png',
  './icon-512-maskable.png'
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
        keys.filter((k) => k.indexOf('cu2026-') === 0 && k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;              /* 바깥 요청은 그대로 통과 */
  if (url.pathname.indexOf(BASE) !== 0) return;            /* /cu2026/ 안만 맡음 */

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
    caches.match(req).then((hit) => {
      if (hit) {
        fetch(req, { cache: 'no-store' })
          .then((res) => {
            if (res && res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
            }
          })
          .catch(() => {});
        return hit;
      }
      return fetch(req, { cache: 'no-store' })
        .then((res) => {
          if (res && res.ok && url.pathname.indexOf(BASE) === 0) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        });
    })
  );
});
