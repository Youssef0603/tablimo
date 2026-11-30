/* Tablimo service worker.
 * - Static assets: cache-first (they are content-hashed).
 * - Menu images: stale-while-revalidate (bounded).
 * - Public menu pages: network-first and always revalidated, cached copy when offline.
 * - Dashboard / admin / auth / API: never cached (private), offline page on failure.
 */
const VERSION = "v2";
const STATIC = `static-${VERSION}`;
const PAGES = `pages-${VERSION}`;
const IMAGES = `images-${VERSION}`;
const OFFLINE_URL = "/offline";
const PRIVATE = /^\/(dashboard|admin|connexion|auth|api|invitation|design)(\/|$)/;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(PAGES).then((c) => c.add(OFFLINE_URL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => ![STATIC, PAGES, IMAGES].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  if (url.origin === location.origin && url.pathname.startsWith("/_next/static/")) {
    event.respondWith(caches.open(STATIC).then(async (c) => (await c.match(req)) || fetch(req).then((res) => { if (res.ok) c.put(req, res.clone()); return res; })));
    return;
  }

  if (req.destination === "image" && /\/(storage\/v1\/object\/public\/menu-images|menu-images)\//.test(url.pathname)) {
    event.respondWith(caches.open(IMAGES).then(async (c) => {
      const cached = await c.match(req);
      const network = fetch(req).then((res) => { if (res.ok || res.type === "opaque") { c.put(req, res.clone()); trim(IMAGES, 300); } return res; }).catch(() => cached);
      return cached || network;
    }));
    return;
  }

  if (req.mode === "navigate" && url.origin === location.origin) {
    if (PRIVATE.test(url.pathname)) {
      event.respondWith(fetch(req).catch(() => caches.match(OFFLINE_URL)));
      return;
    }
    // Always revalidate with the server (cheap 304 via ETag). Without this, Chrome honours the
    // CDN's stale-while-revalidate and would show a returning diner yesterday's menu/prices once.
    const fresh = fetch(url.href, { cache: "no-cache", credentials: "same-origin", redirect: "manual", headers: { accept: req.headers.get("accept") || "text/html" } });
    event.respondWith(
      fresh
        .then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(PAGES).then((c) => { c.put(url.pathname, copy); trim(PAGES, 30); }); }
          return res;
        })
        .catch(async () => (await caches.match(url.pathname)) || caches.match(OFFLINE_URL)),
    );
  }
});
