const CACHE_VERSION = "sqlsense-shell-v4";
const NO_OFFLINE_CACHE_PATHS = ["/dashboard", "/history", "/sign-in", "/sign-up", "/account"];
const PRECACHE_URLS = [
  "/",
  "/examples",
  "/practice",
  "/about",
  "/privacy",
  "/terms",
  "/offline",
  "/manifest.webmanifest",
  "/logo.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/status/offline.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_VERSION)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Never cache authenticated API endpoints or auth/private page routes.
  if (url.pathname.startsWith("/api/")) {
    return;
  }

  if (NO_OFFLINE_CACHE_PATHS.some((path) => url.pathname.startsWith(path))) {
    if (request.mode === "navigate") {
      event.respondWith(
        fetch(request).catch(async () => {
          return (await caches.match("/offline")) || Response.error();
        }),
      );
    }
    return;
  }

  // Network-first for HTML navigations so pages stay up to date when online,
  // falling back to cached shell or custom offline page when disconnected.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return (
            cached ||
            (await caches.match("/offline")) ||
            (await caches.match("/")) ||
            Response.error()
          );
        }),
    );
    return;
  }

  // Static Next bundles, icons, and images: cache-first with background refresh.
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/logo.png" ||
    url.pathname === "/manifest.webmanifest"
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => cached);

        return cached || networkFetch;
      }),
    );
  }
});
