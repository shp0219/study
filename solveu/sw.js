/* 저절로 교재 놀이터 — /solveu/ 폴더 전용 서비스 워커 (v2)
   · 범위는 /solveu/ 안으로만 한정합니다.
   · 화면(index.html·manifest·data.js·app.js)은 네트워크 우선 → 새로 배포한 내용이 바로 보입니다.
   · 아이콘만 캐시해 오프라인에서도 앱이 열립니다.
   · 음원(audio/**)은 62MB라 캐시하지 않고 그대로 네트워크로 보냅니다. */
const CACHE = 'solveu-v3';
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

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // 음원·PDF 원본은 캐시하지 않음(용량 큼)
  if (url.pathname.indexOf('/solveu/audio/') === 0) return;
  if (url.pathname.indexOf('/solveu/files/') === 0) return;

  // 아이콘만 캐시 우선
  if (/\/solveu\/icon-.*\.png$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => hit))
    );
    return;
  }

  // 나머지(화면·데이터)는 네트워크 우선
  e.respondWith(fetch(req).catch(() => caches.match(req)));
});
