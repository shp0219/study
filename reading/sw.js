/* 유니의 리딩 놀이터 — 홈 화면 앱(standalone) 실행용 서비스 워커
   · 화면(HTML)은 항상 네트워크 우선 → 새로 배포한 내용이 바로 반영됩니다.
   · 아이콘·매니페스트 같은 고정 파일만 캐시해서 앱 아이콘/오프라인 실행을 돕습니다. */
const CACHE = 'uni-reading-v13';  /* v13: RAZ A 《Halloween Pumpkins》·《This Insect》(각 8문장), I Can Read! Set 2 《Pen Hen Knits a Hat》(Book 8, 11문장) 3권 추가 + 《Tug the Pup Is Brave》 10문장 보강 — 627권·9,465문장(2026-12-17) · index.html 은 항상 네트워크 우선 */
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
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
  if (url.origin !== location.origin) return;   // 유튜브 등 바깥 요청은 건드리지 않음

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
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      }
      return res;
    }))
  );
});
