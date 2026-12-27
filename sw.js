// sw.js — Offline-Unterstützung
// App-Dateien: zuerst Netz, bei Fehler Cache. So kommen Updates sofort an.
// vendor/: zuerst Cache, weil sich diese Dateien nur mit einer neuen CACHE_VERSION ändern.
const CACHE_PREFIX = 'alc-';
const CACHE_VERSION = 'alc-v2';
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
  'js/sql-engine.js',
  'js/sql.js',
  'js/ki.js',
  'js/wiederholen.js',
  'js/podcast.js',
  'js/knowledge.js',
  'js/erfolge.js',
  'js/progress-view.js',
  'js/einstellungen.js',
  'js/notifications.js',
  'data/weeks.json',
  'data/anki.json',
  'data/quiz.json',
  'data/coach.json',
  'data/knowledge.json',
  'data/achievements.json',
  'data/settings.json',
  'data/tipps.json',
  'data/news.json',
  'data/ki-projekte.json',
  'data/sql-lektionen.json',
  'data/sql-seed.sql',
  'data/sql-kontrolle.sql',
  'vendor/sql-wasm.js',
  'vendor/sql-wasm.wasm',
  'icons/icon-192.png',
  'icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(APP_SHELL.map((pfad) => new Request(pfad, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

// Auf derselben Adresse laufen auch FamilyFlow und Coach Björn:
// nur eigene alte Caches löschen.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_VERSION).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

async function ausCache(request) {
  const cache = await caches.open(CACHE_VERSION);
  return (await cache.match(request, { ignoreSearch: true }))
    || (request.mode === 'navigate' ? cache.match('index.html') : undefined);
}

async function speichern(request, antwort) {
  if (!antwort.ok) return;
  const cache = await caches.open(CACHE_VERSION);
  await cache.put(request, antwort);
}

async function netzZuerst(event) {
  try {
    const antwort = await fetch(event.request, { cache: 'no-cache' });
    if (antwort.status >= 500) return (await ausCache(event.request)) || antwort;
    event.waitUntil(speichern(event.request, antwort.clone()));
    return antwort;
  } catch (e) {
    return (await ausCache(event.request)) || Response.error();
  }
}

async function cacheZuerst(event) {
  const gespeichert = await ausCache(event.request);
  if (gespeichert) return gespeichert;
  const antwort = await fetch(event.request);
  event.waitUntil(speichern(event.request, antwort.clone()));
  return antwort;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const pfad = request.url.slice(self.registration.scope.length);
  event.respondWith(pfad.startsWith('vendor/') ? cacheZuerst(event) : netzZuerst(event));
});
