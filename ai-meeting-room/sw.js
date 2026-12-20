/* AI 비서 회의실 — 오프라인 캐시 서비스 워커
   · 캐시 이름: ai-meeting-room-v1
   · 이 앱의 하위 경로(/Homepage/ai-meeting-room/)만 처리한다.
   · 외부 중계 방(https://ai-meeting-relay.jsbianca.workers.dev) 요청은 가로채지 않고 네트워크로 통과시킨다.
   · 오프라인일 때 화면(HTML)은 캐시한 index.html로 연다. */
const CACHE_PREFIX = 'ai-meeting-room-';
const CACHE = CACHE_PREFIX + 'v1';
const SCOPE_PATH = new URL('./', self.location.href).pathname;
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => Promise.all(ASSETS.map((url) =>
        cache.add(new Request(url, { cache: 'reload' })).catch(() => null)
      )))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((k) => k !== CACHE && k.startsWith(CACHE_PREFIX))
          .map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;

  // GET 이외(POST /messages, /messages/{id}/status 등)는 그대로 통과
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }

  // 외부 도메인(중계 방 workers.dev 포함)은 가로채지 않고 네트워크로 통과
  if (url.origin !== self.location.origin) return;

  // 이 앱의 하위 경로 밖(홈페이지 본체·다른 앱) 요청은 가로채지 않는다.
  if (!url.pathname.startsWith(SCOPE_PATH)) return;

  // 화면(HTML)은 네트워크 우선 — 새 버전을 바로 받고, 오프라인이면 캐시 index.html로.
  if (req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put('./index.html', copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match('./index.html').then((hit) => hit || caches.match('./')))
    );
    return;
  }

  // 아이콘·매니페스트 같은 정적 파일은 캐시 우선.
  event.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      });
    })
  );
});
