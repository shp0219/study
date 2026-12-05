/* 리딩+ 놀이터 — /reading-plus/ 폴더 전용 서비스 워커 (v6, 별빛 스튜디오 테마 · 안드로이드 음성인식·영상 점검 · 영상 대본 따라읽기)
   · 범위는 /reading-plus/ 안으로만 한정합니다(다른 놀이터 폴더 캐시와 섞지 않음).
   · 화면과 앱 코드는 항상 네트워크 우선(network-first) → 새로 배포한 내용이 바로 반영됩니다.
   · 네트워크가 없을 때만 캐시로 대신 열어 줍니다. */
const CACHE = 'uni-reading-plus-v6';
const CORE = [
  './index.html',
  './styles.css?v=5',
  './judge.js?v=4',
  './phon.js?v=1',
  './app.js?v=6',
  './data.js?v=3',
  './manifest.webmanifest',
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
  if (url.origin !== location.origin) return;              /* 바깥 요청은 손대지 않음 */
  if (!url.pathname.includes('/reading-plus/')) return;    /* 다른 폴더도 손대지 않음 */

  e.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => {
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match('./index.html');
        return new Response('', { status: 504, statusText: 'offline' });
      }))
  );
});
