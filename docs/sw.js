// Keeps TextMuse working offline: answers from the saved copy, then refreshes it in the background.
var CACHE = "textmuse-v6";
var FILES = [
  "./", "index.html", "style.css?v=10", "engine.js?v=4", "docx.js?v=2", "ai.js?v=1", "manifest.json",
  "assets/logo.svg?v=2", "assets/favicon.svg?v=2", "assets/icon-192.png", "assets/icon-512.png",
  "faq.html", "how-it-works.html", "privacy.html", "terms.html"
];

// cache: "reload" skips the browser's own (maybe stale) copy when saving the offline files.
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: "reload" }); })); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(e.request, { ignoreSearch: e.request.mode === "navigate" }).then(function (hit) {
      var fresh = fetch(e.request).then(function (res) {
        if (res.ok) c.put(e.request, res.clone());
        return res;
      }).catch(function () { return hit; });
      return hit || fresh;
    });
  }));
});
