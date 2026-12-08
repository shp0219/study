/* 유니혀니 영어 라디오 — /radio/ 폴더 전용 서비스 워커 (v8 · 🌟 BEST 20 탭 추가)
   · 이 워커의 범위는 /radio/ 안으로만 한정됩니다(다른 놀이터 폴더와 캐시를 섞지 않음).
   · 화면(HTML)과 앱 코드(app.js·data.js·manifest)는 항상 네트워크 우선 → 새로 배포한 내용이 바로 반영됩니다.
   · 아이콘 같은 고정 파일만 캐시 우선이라 오프라인에서도 앱이 열립니다.
   · 유튜브(iframe/oembed/썸네일 i.ytimg.com) 등 바깥 요청은 절대 건드리지 않습니다.
   · v7 → v8(2026-12-09): 🌟 BEST 20 탭에 맞춰 캐시 이름을 올리고 CORE 를 app.js?v=7 로 버스팅했습니다.
     BEST 20 자료(../best20.js)는 이 워커 범위 밖이라 캐시하지 않고 네트워크에서 바로 받습니다.
   · v8 → v9(2026-12-09): BEST 20 을 시리즈당 4~6편(총 112편)으로 늘리며 app.js?v=8 · data.js?v=6 으로 올렸습니다. */
const CACHE = 'uni-radio-v9';
const CORE = [
  './index.html',
  './app.js?v=8',
  './data.js?v=6',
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
