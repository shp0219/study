/* 🐶 블루이 놀이터 — 서비스 워커 (v1 · 2026-12-16)
   · 이 폴더(bluey/) 안의 파일만 다룹니다.
   · 화면·데이터는 네트워크 우선: 새로 배포한 내용이 바로 반영됩니다.
   · 인터넷이 끊기면 마지막으로 받은 화면·데이터로 열립니다. */
const CACHE = 'uni-bluey-v1';
const CORE = ['./', './index.html', './data.js', './manifest.webmanifest',
  './icon-64.png', './icon-180.png', './icon-192.png', './icon-512.png'];
const BASE = new URL('./', self.location).pathname;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => k.indexOf('uni-bluey-') === 0 && k !== CACHE).map((k) => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;          /* 유튜브·썸네일 등 바깥 요청은 그대로 */
  if (url.pathname.indexOf(BASE) !== 0) return;        /* bluey/ 폴더 안만 */

  e.respondWith(
    fetch(req, { cache: 'no-store' })
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((r) => r || caches.match('./index.html')))
  );
});
