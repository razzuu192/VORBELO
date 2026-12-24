// Vorbelo service worker. Keeps the app's own static files and the last visited
// pages, so lessons open without a connection. It never stores anything from
// /api: no account data, no recordings and no AI replies.
const VERSION = "vorbelo-1";
const ASSETS = `${VERSION}-assets`;
const PAGES = `${VERSION}-pages`;
const MAX_PAGES = 40;
const MAX_ASSETS = 250;

/** Stores a copy and drops the oldest ones, so new versions never fill the device. */
async function keep(cache, request, response, max) {
  await cache.put(request, response);
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - max)).map((k) => cache.delete(k)));
}

// Pages that can show account details are never kept.
const PRIVATE = /^\/[a-z]{2}\/(account|settings)(\/|$)/;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;

  if (url.pathname.startsWith("/_next/static/")) {
    // File names change with their content, so a cached copy is always right.
    event.respondWith(
      caches.open(ASSETS).then(async (cache) => {
        const hit = await cache.match(request);
        if (hit) return hit;
        const response = await fetch(request);
        if (response.ok) event.waitUntil(keep(cache, request, response.clone(), MAX_ASSETS));
        return response;
      }),
    );
    return;
  }

  if (request.mode === "navigate" && !PRIVATE.test(url.pathname)) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Signed-in pages carry the e-mail address, so only guest pages are kept.
          if (response.ok && !response.redirected && response.headers.get("x-lingua-guest") === "1") {
            const copy = response.clone();
            event.waitUntil(caches.open(PAGES).then((cache) => keep(cache, request, copy, MAX_PAGES)));
          }
          return response;
        })
        .catch(async () => (await caches.match(request)) ?? Response.error()),
    );
  }
});
