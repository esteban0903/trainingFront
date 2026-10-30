/* Training — service worker: installable app + works with a bad connection.
 * - app shell / static files: cache-first
 * - pages: network-first, then the last copy, then /offline.html
 * - API reads (JSON): network-first, then the last copy (so you can still look at your data offline)
 */
const VERSION = "v1";
const STATIC = `training-static-${VERSION}`;
const PAGES = `training-pages-${VERSION}`;
const DATA = `training-data-${VERSION}`;
const MAX_DATA_ENTRIES = 80;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC)
      .then((c) => c.addAll(["/offline.html", "/icons/icon-192.png", "/icons/icon-512.png", "/manifest.webmanifest"]))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => ![STATIC, PAGES, DATA].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function networkFirst(request, cacheName, { fallbackPage } = {}) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(request);
    if (res && res.ok) cache.put(request, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(request);
    if (hit) return hit;
    if (fallbackPage) {
      const page = await caches.match(fallbackPage);
      if (page) return page;
    }
    throw err;
  }
}

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // pages
  if (req.mode === "navigate") {
    event.respondWith(networkFirst(req, PAGES, { fallbackPage: "/offline.html" }));
    return;
  }

  // our own static files
  if (url.origin === self.location.origin && (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/"))) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) caches.open(STATIC).then((c) => c.put(req, res.clone()));
            return res;
          })
      )
    );
    return;
  }

  // API reads from the backend (JSON only; skip animations and single-session photos)
  if (url.pathname.includes("/api/") && !/\/media(\/|$)|\/manual-sessions\/\d+$/.test(url.pathname)) {
    event.respondWith(
      networkFirst(req, DATA).then((res) => {
        trim(DATA, MAX_DATA_ENTRIES);
        return res;
      })
    );
  }
});
