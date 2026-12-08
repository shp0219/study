/* 유니 놀이터 — 설치형 앱(PWA)용 최소 서비스 워커. (v4)
   캐시하지 않고 모든 요청을 그대로 네트워크로 보냅니다.
   v4(2026-12-09): 이 폴더는 영상·라디오 놀이터(../radio/)로 넘기는 안내 화면만 남겼습니다. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function () { /* network only */ });
