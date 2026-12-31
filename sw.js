/* ================================================================
   كن مع اللَّه — Service Worker (PWA Cache)
   ================================================================ */
const CACHE_NAME = 'kon-ma-allah-pwa-v115';
const CORE_ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './quran.css',
  './quran.js',
  './listen.css',
  './listen.js',
  './prayer.css',
  './prayer.js',
  './adhkar.css',
  './adhkar.js',
  './traveler.css',
  './traveler.js',
  './reels.css',
  './reels.js',
  './fajr-companion.css',
  './fajr-companion.js',
  './manifest.json',
  './Code_Generated_Image.jpeg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      const fetchPromise = fetch(event.request)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(event.request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || fetchPromise;
    })
  );
});