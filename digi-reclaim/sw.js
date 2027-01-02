const CACHE = "digi-reclaim-v5";
const CORE = ["./", "styles.css", "manifest.webmanifest", "icon-192.png", "js/content.js", "js/story.js", "js/audio.js", "js/numbers.js", "js/catalog.js", "js/save.js", "js/field.js", "js/fx.js", "js/game.js",
  "data/digimon.json", "assets/animations/player.js", "assets/animations/player.js?v=64", "assets/animations/runtime.js?v=64", "assets/animations/index.json", "assets/animations/index.json?v=64", "assets/animations/motions.json?v=64"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(CORE.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
  const store = (res) => {
    if (res.ok && !res.redirected) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return res;
  };
  // Sprites rarely change, so serve them from cache. Everything else prefers the network.
  if (url.pathname.endsWith(".webp")) {
    e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then(store)));
  } else {
    e.respondWith(fetch(e.request).then(store).catch(() => caches.match(e.request).then((hit) => hit || (e.request.mode === "navigate" ? caches.match("./") : Response.error()))));
  }
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window" }).then((list) => (list[0] ? list[0].focus() : self.clients.openWindow("./"))));
});
