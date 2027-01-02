/* The Jeffrey Hub — Service Worker for Fast Repeat Loads & Offline App Shell */
const CACHE_NAME = "jeffrey-hub-v5";
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./styles.css?v=5",
  "./script.js?v=5",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
  "./assets/hero_chippings.jpg",
  "./assets/real_10_ton_911.jpg",
  "./assets/real_tarped_blue.jpg",
  "./assets/truck_30_tons.jpg",
  "./assets/real_trailer_heaped.jpg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Network-first for HTML, CSS, and JS so updates appear immediately; cache-first for images/icons
  const isDocOrCode =
    event.request.mode === "navigate" ||
    event.request.headers.get("accept")?.includes("text/html") ||
    url.pathname.endsWith(".css") ||
    url.pathname.endsWith(".js");

  if (isDocOrCode) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() => caches.match(event.request).then((m) => m || caches.match("./index.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return res;
      });
    })
  );
});
