/* 유니혀니 영어 라디오 — /radio/ 폴더 전용 서비스 워커 (v7 · 📚 내 책 10권 추가)
   · 이 워커의 범위는 /radio/ 안으로만 한정됩니다(다른 놀이터 폴더와 캐시를 섞지 않음).
   · 화면(HTML)과 앱 코드(app.js·data.js·manifest)는 항상 네트워크 우선 → 새로 배포한 내용이 바로 반영됩니다.
   · 아이콘 같은 고정 파일만 캐시 우선이라 오프라인에서도 앱이 열립니다.
   · 유튜브(iframe/oembed/썸네일 i.ytimg.com) 등 바깥 요청은 절대 건드리지 않습니다.
   · v5 → v6: 캐시 이름을 올리고 CORE 를 버스팅된 경로(app.js?v=5·data.js?v=4)로 맞춰,
     이미 설치된 태블릿·폰에서도 📚 내 책 탭과 새 10권(총 142편)이 바로 뜨게 합니다.
   · v6 → v7(2026-12-03): 📚 내 책 10권 추가에 맞춰 캐시 이름을 올리고 CORE 경로를 app.js?v=6 · data.js?v=5 로 버스팅했습니다. */
const CACHE = 'uni-radio-v7';
const CORE = [
  './index.html',
  './app.js?v=6',
  './data.js?v=5',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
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

/* 네트워크 우선: 새 배포가 바로 보이고, 오프라인이면 캐시로 연다. */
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
  if (url.origin !== location.origin) return;   /* 유튜브·썸네일 등 바깥 요청은 그대로 통과 */
  if (!url.pathname.includes('/radio/')) return;

  const isCode = /\.(?:html|js|json)$/.test(url.pathname) || url.pathname.endsWith('/');

  if (req.mode === 'navigate') {
    e.respondWith(
      netFirst(req).then((r) => r || caches.match('./index.html'))
    );
    return;
  }

  if (isCode) {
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
