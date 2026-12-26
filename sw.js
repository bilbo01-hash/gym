// Offline-Betrieb: legt alle Programmdateien, Videos und Vorschaubilder auf dem Gerät ab.
// Trainingsdaten liegen in der Datenbank (IndexedDB) und werden hier nie angefasst.
importScripts('version.js', 'js/range.js');

const PREFIX = 'gym-app-';
const CACHE = PREFIX + self.APP_VERSION;

// Jede neue Programmdatei muss hier stehen (wird von tests/ geprüft).
const FILES = [
  './', 'version.js', 'manifest.webmanifest', 'css/app.css',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
  'js/app.js', 'js/backup.js', 'js/body.js', 'js/catalog.js', 'js/db.js', 'js/format.js', 'js/media.js', 'js/store.js',
  'js/timer.js', 'js/ui.js', 'js/update.js',
  'js/views/exercises.js', 'js/views/history.js', 'js/views/home.js', 'js/views/plans.js', 'js/views/settings.js',
  'js/views/technique.js', 'js/views/workout.js',
];

// Videos und Vorschaubilder bleiben über App-Updates hinweg gespeichert und werden nur einmal geladen.
// Deshalb eine Mediendatei nie unter gleichem Namen austauschen, sondern neu benennen.
// Der Name darf nicht mit PREFIX beginnen, sonst räumt eine App-Version den Speicher weg.
const MEDIA_CACHE = 'gym-medien';
const CLIPS = [
  'machine-chest-press', 'wide-grip-lat-pulldown', 'seated-dumbbell-shoulder-press', 'seated-cable-row', 'dumbbell-biceps-curl',
];
const MEDIA = CLIPS.flatMap((clip) => [`media/${clip}.mp4`, `media/${clip}.webp`]);

async function load(file) {
  const response = await fetch(`${file}?v=${self.APP_VERSION}`, { cache: 'reload' });
  if (!response.ok) throw new Error(`${file}: ${response.status}`);
  // Inhalt sofort ganz lesen: offene Antworten halten Verbindungen fest und blockieren die übrigen.
  const body = await response.blob();
  return new Response(body, { headers: { 'Content-Type': response.headers.get('Content-Type') } });
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    // Entweder kommen alle Dateien an oder das Update wird verworfen und die alte Version bleibt.
    // Schon geladene Medien bleiben liegen, der nächste Versuch holt nur noch den Rest.
    const media = await caches.open(MEDIA_CACHE);
    const loadMedia = async (file) => {
      if (!(await media.match(file))) await media.put(file, await load(file));
    };
    const [loaded] = await Promise.all([
      Promise.all(FILES.map(async (file) => [file, await load(file)])),
      Promise.all(MEDIA.map(loadMedia)),
    ]);
    const cache = await caches.open(CACHE);
    await Promise.all(loaded.map(([file, response]) => cache.put(file, response)));
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    }
    // Medien, die keine Übung mehr benutzt
    const media = await caches.open(MEDIA_CACHE);
    const wanted = new Set(MEDIA.map((file) => new URL(file, self.registration.scope).href));
    for (const request of await media.keys()) if (!wanted.has(request.url)) await media.delete(request);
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
  const isMedia = MEDIA.includes(key);
  if (!isMedia && !FILES.includes(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(isMedia ? MEDIA_CACHE : CACHE);
    const stored = await cache.match(key);
    if (!stored) return fetch(request);
    const range = request.headers.get('range');
    return isMedia && range ? self.rangeResponse(range, stored) : stored;
  })());
});
