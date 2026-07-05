// sw.js — Offline-Unterstützung
// Netzwerk-zuerst für /data/*.json (damit Inhalts-Updates ankommen),
// Cache-zuerst für den Rest (App-Shell). Versionierter Cache-Name,
// damit alte Caches beim Update sauber entfernt werden.
const CACHE_VERSION = 'alc-v1';
const APP_SHELL = [
  './',
  'index.html',
  'manifest.json',
  'css/style.css',
  'js/storage.js',
  'js/app.js',
  'js/dashboard.js',
  'js/week.js',
  'js/anki.js',
  'js/quiz.js',
  'js/coach.js',
  'js/podcast.js',
  'js/knowledge.js',
  'js/erfolge.js',
  'js/progress-view.js',
  'js/einstellungen.js',
  'js/notifications.js',
  'icons/icon-192.png',
  'icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  if (url.pathname.includes('/data/') && url.pathname.endsWith('.json')) {
    // Netzwerk zuerst, Fallback auf Cache (damit Wocheninhalte aktuell bleiben)
    event.respondWith(
      fetch(event.request)
        .then((resp) => {
          const clone = resp.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(event.request, clone));
          return resp;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // Cache zuerst für App-Shell, Fallback auf Netzwerk
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
