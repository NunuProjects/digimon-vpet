const CACHE = "vpet-shell-v11";
const SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./game.js",
  "./creatures.js",
  "./online.js",
  "./story.js",
  "./expansion.js",
  "./config.js",
  "./manifest.webmanifest",
  "./data/digimon.json",
  "./data/game-config.json",
  "./data/expansion.json",
  "./data/evolutions.json",
  "./data/story/meta.json",
  "./data/story/chapter1.json",
  "./data/story/chapter2.json",
  "./data/story/chapter3.json",
  "./data/story/chapter4.json",
  "./data/story/chapter5.json",
  "./data/story/chapter6.json",
  "./data/story/chapter7.json",
  "./data/story/chapter8.json",
  "./data/story/sides.json",
  "./data/story/interludes.json",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/apple-touch-icon.png",
  "./assets/fonts/fredoka-600.ttf",
  "./assets/fonts/fredoka-700.ttf",
  "./assets/fonts/nunito-700.ttf",
  "./assets/fonts/nunito-800.ttf",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim())
  );
});

function isApi(url) {
  return url.pathname.startsWith("/api/") || url.pathname.includes("/api/");
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;
  if (isApi(url) || request.headers.get("upgrade") === "websocket") return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        const copy = response.clone();
        if (response.ok) caches.open(CACHE).then((cache) => cache.put(request, copy));
        return response;
      })
      .catch(() => caches.match(request).then((cached) => cached || caches.match("./index.html")))
  );
});
