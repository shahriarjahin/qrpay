const CACHE_NAME = "qrpay-offline-v23";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./script.js",
  "./qr-code-styling.js",
  "./qrcode.min.js",
  "./bangla-qr-logo.png",
  "./apple-touch-icon.png",
  "./logos/janata.png",
  "./logos/city.png",
  "./logos/bkash.png",
  "./logos/bkash-mark.png",
  "./logos/nagad-mark.png",
  "./logos/sonali.png",
  "./logos/rocket.png",
  "./logos/nexuspay.png",
  "./logos/cellfin.jpg",
  "./logos/upay.png",
  "./logos/citytouch.png",
  "./logos/astha.png",
  "./logos/skybanking.png",
  "./logos/pubali-pi.png",
  "./logos/gpay.png",
  "./manifest.json"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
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
  const isNav =
    event.request.mode === "navigate" ||
    event.request.url.endsWith("/qrpay/") ||
    event.request.url.endsWith("/index.html");

  if (isNav) {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          return res;
        })
        .catch(() => caches.match(event.request).then((c) => c || caches.match("./index.html")))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
