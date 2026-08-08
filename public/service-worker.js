/*
 * SafeCircle service worker.
 *
 * Three jobs:
 *   1. Precache the app shell on install, so the app opens with no network.
 *   2. Serve navigations network-first, falling back to the cached shell.
 *      A single-page app only ever has one real HTML document, so any route
 *      the user is on can be rebuilt from that cached index.html.
 *   3. Serve same-origin build assets cache-first (stale-while-revalidate),
 *      because Vite fingerprints filenames — a given URL's content never
 *      changes, so a cache hit is always correct and a background refetch
 *      keeps the next load current.
 *
 * Firebase traffic is deliberately NOT cached. Auth tokens and Firestore
 * reads must always hit the network so the app never shows stale incident
 * data or acts on an expired session; Firestore has its own offline layer.
 */

const VERSION = "safecircle-v1";
const SHELL_CACHE = `${VERSION}-shell`;
const ASSET_CACHE = `${VERSION}-assets`;

// Only stable, unhashed URLs go here. Hashed build assets are picked up at
// runtime instead, so this list never goes out of date between deploys.
const SHELL_URLS = [
  "/",
  "/index.html",
  "/manifest.json",
  "/favicon.svg",
  "/safecircle-icon.svg",
  "/safecircle-icon-192.png",
  "/safecircle-icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      // addAll() is atomic — one 404 would reject the whole install and leave
      // the worker unactivated, so each URL is added independently.
      .then((cache) =>
        Promise.all(
          SHELL_URLS.map((url) =>
            cache.add(new Request(url, { cache: "reload" })).catch(() => {
              console.warn("[SW] Could not precache", url);
            })
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== SHELL_CACHE && key !== ASSET_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

// Lets the page tell a waiting worker to take over immediately.
self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Cross-origin (Firebase, Google APIs, fonts) always goes to the network.
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirstForShell(request));
    return;
  }

  event.respondWith(staleWhileRevalidate(request));
});

async function networkFirstForShell(request) {
  try {
    const response = await fetch(request);
    const cache = await caches.open(SHELL_CACHE);
    cache.put("/index.html", response.clone());
    return response;
  } catch {
    const cached = (await caches.match("/index.html")) || (await caches.match("/"));
    if (cached) return cached;
    return new Response(
      "<h1>SafeCircle is offline</h1><p>Reconnect to load this page.</p>",
      { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(ASSET_CACHE);
  const cached = await cache.match(request);

  const network = fetch(request)
    .then((response) => {
      // Opaque/error responses must not poison the cache.
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => null);

  const response = cached || (await network);
  if (response) return response;

  return new Response("Offline and not cached.", { status: 503 });
}
