/* 무지개놀이터 — /radio/ 폴더 전용 서비스 워커 (v12 · 학습 놀이터 + 채널 통합 + 시리즈 카드)
   · 이 워커의 범위는 /radio/ 안으로만 한정됩니다(다른 놀이터 폴더와 캐시를 섞지 않음).
   · 화면(HTML)과 앱 코드(app.js·data.js·blocks-data.js·manifest)는 항상 네트워크 우선
     → 새로 배포한 내용이 바로 반영됩니다.
   · 아이콘 같은 고정 파일만 캐시 우선이라 오프라인에서도 앱이 열립니다.
   · 유튜브(iframe/oembed/썸네일 i.ytimg.com) 등 바깥 요청은 절대 건드리지 않습니다.
   · v9 → v10(2026-12-09): 학습 놀이터(blocks/)와 라디오를 하나로 합치며
     캐시 이름을 uni-radio-v10 으로 올리고, 블록스 자료(blocks-data.js)를 CORE 에 넣었습니다.
   · v10 → v11(2026-12-09): 이름을 '무지개놀이터'로 바꾸고, 역할놀이 채널 자료(channels-data.js)를
     CORE 에 넣었습니다(app.js?v=11).
   · v11 → v12(2026-12-11): 첫 화면을 '전체 영상' 목록 대신 시리즈 아이콘 카드로 바꾸고(app.js?v=12),
     페파 피그 공식 채널 영어 합본 40편을 넣었습니다(data.js?v=8). */
const CACHE = 'uni-radio-v12';
const CORE = [
  './index.html',
  './app.js?v=12',
  './data.js?v=8',
  './blocks-data.js?v=1',
  './channels-data.js?v=1',
  './manifest.json?v=2',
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
