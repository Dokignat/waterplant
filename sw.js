// Минимальный service worker для установки PWA.
// Стратегия: сеть в приоритете, при офлайне — кэш. Данные Firebase живут отдельно.
var CACHE = "autopolyv-v1";
var ASSETS = ["./", "./index.html", "./manifest.json"];

self.addEventListener("install", function(e) {
  e.waitUntil(
    caches.open(CACHE).then(function(c) { return c.addAll(ASSETS); })
      .then(function() { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function(e) {
  e.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(keys.map(function(k) {
        if (k !== CACHE) return caches.delete(k);
      }));
    }).then(function() { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function(e) {
  var url = new URL(e.request.url);
  // Запросы к Firebase всегда через сеть
  if (url.hostname.indexOf("firebaseio.com") >= 0 ||
      url.hostname.indexOf("firebase") >= 0 ||
      url.hostname.indexOf("gstatic") >= 0 ||
      url.hostname.indexOf("telegram") >= 0) {
    return;
  }
  e.respondWith(
    fetch(e.request).then(function(resp) {
      var copy = resp.clone();
      caches.open(CACHE).then(function(c) { c.put(e.request, copy); });
      return resp;
    }).catch(function() {
      return caches.match(e.request).then(function(hit) {
        return hit || caches.match("./index.html");
      });
    })
  );
});
