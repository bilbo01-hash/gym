// Offline-Betrieb: legt alle Programmdateien auf dem Gerät ab.
// Trainingsdaten liegen in der Datenbank (IndexedDB) und werden hier nie angefasst.
importScripts('version.js');

const PREFIX = 'gym-app-';
const CACHE = PREFIX + self.APP_VERSION;

// Jede neue Programmdatei muss hier stehen (wird von tests/ geprüft).
const FILES = [
  './', 'version.js', 'manifest.webmanifest', 'css/app.css',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
  'js/app.js', 'js/backup.js', 'js/catalog.js', 'js/db.js', 'js/format.js', 'js/store.js', 'js/timer.js', 'js/ui.js', 'js/update.js',
  'js/views/exercises.js', 'js/views/history.js', 'js/views/home.js', 'js/views/plans.js', 'js/views/settings.js', 'js/views/workout.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Entweder kommen alle Dateien an oder das Update wird verworfen und die alte Version bleibt.
    const loaded = await Promise.all(FILES.map(async (file) => {
      const response = await fetch(`${file}?v=${self.APP_VERSION}`, { cache: 'reload' });
      if (!response.ok) throw new Error(`${file}: ${response.status}`);
      // Inhalt sofort ganz lesen: offene Antworten halten Verbindungen fest und blockieren die übrigen.
      const body = await response.blob();
      return [file, new Response(body, { headers: { 'Content-Type': response.headers.get('Content-Type') } })];
    }));
    await Promise.all(loaded.map(([file, response]) => cache.put(file, response)));
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'update-anwenden') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  const path = url.pathname.slice(new URL(self.registration.scope).pathname.length);
  const key = path === '' || path === 'index.html' ? './' : path;
  if (!FILES.includes(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(key)) ?? fetch(request);
  })());
});
