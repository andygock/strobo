const CACHE = "strobo-cache-v1";
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      self.skipWaiting();
      const cache = await caches.open(CACHE);
      // Cache the root and current URL where possible.
      await cache.addAll(["./"]).catch(() => {});
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.map((k) => (k === CACHE ? null : caches.delete(k)))
      );
      self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(req, { ignoreSearch: true });
      if (cached) return cached;
      try {
        const fresh = await fetch(req);
        // Cache only same-origin documents/assets.
        if (new URL(req.url).origin === self.location.origin) {
          cache.put(req, fresh.clone()).catch(() => {});
        }
        return fresh;
      } catch {
        // Fallback to root if offline and request is for navigation.
        if (req.mode === "navigate") {
          const root = await cache.match("./");
          if (root) return root;
        }
        throw new Error("offline");
      }
    })()
  );
});
