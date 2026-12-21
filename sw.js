/* Sextant — mémoire hors-ligne. Aucune donnée ne sort de l'appareil. */
var CACHE = 'sextant-v1';
var FILES = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icone.svg',
  './icon-192.png',
  './icon-512.png'
];

/* Installation : on met tout en cache, un fichier après l'autre.
   Si un fichier manque, les autres sont quand même gardés. */
self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(FILES.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () { return null; });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

/* Activation : on efface les anciennes versions du cache. */
self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return (k === CACHE) ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

/* Lecture : le cache d'abord, le réseau seulement s'il manque quelque chose. */
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;

  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () {
        if (req.mode === 'navigate') return caches.match('./index.html');
        return new Response('', { status: 504, statusText: 'hors-ligne' });
      });
    })
  );
});