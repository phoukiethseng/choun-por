/* Choun Por — offline app-shell service worker (production builds only). */
const CACHE_VERSION = 'chounpor-shell-v6';
// Resolve every cached URL against the registration scope so the same worker
// works at the site root and under a subpath (for example /choun-por/).
const SCOPE = self.registration.scope;
const scoped = (path) => new URL(path.replace(/^\/+/, ''), SCOPE).href;
const CORE_ASSETS = [
  scoped(''),
  scoped('index.html'),
  scoped('manifest.webmanifest'),
  scoped('favicon.svg'),
  scoped('icons/icon-192.png'),
  scoped('icons/icon-512.png'),
  scoped('icons/apple-touch-icon.png'),
  scoped('images/sample-portrait.svg'),
  scoped('fonts/fonts.css'),
  scoped('THIRD_PARTY_NOTICES.txt'),
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return;

  // Page navigations: fresh HTML when online, cached shell when offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            void caches.open(CACHE_VERSION).then((cache) => cache.put(scoped('index.html'), copy));
          }
          return response;
        })
        .catch(
          async () =>
            (await caches.match(scoped('index.html'))) ||
            (await caches.match(scoped(''))) ||
            Response.error(),
        ),
    );
    return;
  }

  // Static assets: serve from cache immediately and refresh in the background.
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            void caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    }),
  );
});
