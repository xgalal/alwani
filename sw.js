/* Alwani service worker: makes the site installable as an app and available offline. */
var CACHE = "alwani-v2";
var FILES = [
  "./",
  "index.html",
  "manifest.json",
  "assets/logo.png",
  "assets/favicon.png",
  "assets/icon-192.png"
];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  // Pages and the manifest always try the network first, so updates reach
  // the user instead of serving the old cached copy forever.
  var url = new URL(e.request.url);
  var isPage = e.request.mode === "navigate" || url.pathname.endsWith("index.html") || url.pathname.endsWith("manifest.json") || url.pathname.endsWith("sw.js");
  if (isPage) {
    e.respondWith(fetch(e.request).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      return res;
    }).catch(function () { return caches.match(e.request); }));
    return;
  }
  e.respondWith(caches.match(e.request).then(function (hit) {
    return hit || fetch(e.request).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
      return res;
    }).catch(function () { return caches.match("index.html"); });
  }));
});
