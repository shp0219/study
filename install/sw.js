/* 놀이터 설치 모음 — /install/ 폴더 전용 서비스 워커 (v1)
   · 범위는 /install/ 안으로만 한정합니다(다른 놀이터 앱과 충돌 없음).
   · 화면 HTML·manifest 는 네트워크 우선 → 새로 배포한 내용이 바로 보입니다.
   · 아이콘은 캐시 우선(stale-while-revalidate) → 오프라인에서도 앱이 열립니다.
   · /install/ 밖 요청(각 놀이터 페이지)은 그대로 네트워크로 보냅니다. */
const CACHE = 'install-v1';
const SCOPE = new URL('./', self.location.href).pathname; // '/install/' 또는 GitHub Pages의 '/study/install/'
const CORE = [
  './',
  './index.html',
  './manifest.json',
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

  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== location.origin) return;
  // /install/ 전용 — 다른 앱 요청은 건드리지 않음
  if (url.pathname.indexOf(SCOPE) !== 0) return;

  // 아이콘: 캐시 먼저 보여 주고 뒤에서 새 파일로 갱신
  if (url.pathname.indexOf(SCOPE) === 0 && /\/icon-.*\.png$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then((hit) => {
        const net = fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        }).catch(() => hit);
        return hit || net;
      })
    );
    return;
  }

  // 화면·manifest: 네트워크 우선, 오프라인이면 캐시
  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
  );
});
