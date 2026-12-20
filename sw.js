/* =========================================================
   이정숙 · 별하 홈페이지 — Service Worker
   목적: 크롬 「앱 설치」(PWA) 요건 충족 + 가벼운 오프라인 열람

   원칙
   1) 화면(HTML)은 항상 네트워크 우선(network-first)
      → 매일 밤 갱신되는 최신 내용이 바로 반영됩니다.
   2) Firebase(gstatic CDN·realtime database)·외부 도메인 요청은
      전혀 가로채지 않습니다. (실시간 동기화·인증에 영향 없음)
   3) 같은 출처의 아이콘·매니페스트 같은 정적 파일만 캐시를 씁니다.
   ========================================================= */

const VERSION = "v3";
const CACHE = "byeolha-homepage-" + VERSION;

/* 미리 담아 둘 최소 파일 (설치 직후 오프라인에서도 첫 화면이 뜨도록) */
const PRECACHE = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./apple-touch-icon.png",
  "./favicon.ico"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // 하나가 실패해도 나머지는 담는다 (addAll은 전체 실패)
    await Promise.all(PRECACHE.map(async (path) => {
      try { await cache.add(new Request(path, { cache: "reload" })); } catch (e) { /* 없으면 건너뜀 */ }
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((k) => k.startsWith("byeolha-homepage-") && k !== CACHE)
      .map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

/* 새 버전으로 바로 전환하고 싶을 때 페이지에서 보내는 신호 */
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

function isStaticAsset(url) {
  return /\.(?:png|jpe?g|gif|webp|svg|ico|css|js|woff2?|ttf|otf|json)$/i.test(url.pathname);
}

/* 네트워크 우선: 최신 내용을 먼저 받고, 실패하면 캐시로 */
async function networkFirst(request, cacheKey) {
  const cache = await caches.open(CACHE);
  try {
    const fresh = await fetch(request, { cache: "no-cache" });
    if (fresh && fresh.ok && fresh.type === "basic") cache.put(cacheKey, fresh.clone());
    return fresh;
  } catch (e) {
    const cached = await cache.match(cacheKey, { ignoreSearch: true });
    if (cached) return cached;
    throw e;
  }
}

/* 캐시 우선 + 뒤에서 갱신: 아이콘·매니페스트 같은 변하지 않는 파일용 */
async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  const network = fetch(request).then((res) => {
    if (res && res.ok && res.type === "basic") cache.put(request, res.clone());
    return res;
  }).catch(() => null);
  return cached || (await network) || Response.error();
}

self.addEventListener("fetch", (event) => {
  const req = event.request;

  // GET 이외(문의 등록·인증 등)는 그대로 통과
  if (req.method !== "GET") return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }

  // 외부 도메인(Firebase SDK·gstatic·realtime database·구글 폰트 등)은 손대지 않음
  if (url.origin !== self.location.origin) return;

  // 범위(scope) 밖 요청은 통과
  const scopePath = new URL(self.registration.scope).pathname;
  if (!url.pathname.startsWith(scopePath)) return;

  // 하위 앱(자체 서비스 워커를 쓰는 폴더)은 가로채지 않음 — 홈페이지 오프라인 캐시와 충돌 방지
  const relPath = url.pathname.slice(scopePath.length);
  if (relPath.startsWith("secure-vault/") || relPath.startsWith("sinnyeon-diary/") || relPath.startsWith("gratitude-diary/") || relPath.startsWith("ai-meeting-room/")) return;

  // 화면 이동(HTML) → 네트워크 우선
  if (req.mode === "navigate") {
    event.respondWith((async () => {
      try {
        return await networkFirst(req, "./index.html");
      } catch (e) {
        const cache = await caches.open(CACHE);
        return (await cache.match("./index.html")) ||
               (await cache.match("./")) ||
               new Response("<h1>오프라인 상태입니다</h1><p>인터넷에 연결한 뒤 다시 열어 주세요.</p>",
                            { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });
      }
    })());
    return;
  }

  // 같은 출처의 정적 파일(아이콘·매니페스트 등) → 캐시 우선
  if (isStaticAsset(url) && req.destination !== "document") {
    event.respondWith(staleWhileRevalidate(req));
    return;
  }

  // 그 밖의 같은 출처 요청은 네트워크 그대로
});
