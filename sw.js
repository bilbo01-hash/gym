// Offline-Betrieb: legt alle Programmdateien, Videos und Vorschaubilder auf dem Gerät ab.
// Trainingsdaten liegen in der Datenbank (IndexedDB) und werden hier nie angefasst.
importScripts('version.js', 'js/range.js');

const PREFIX = 'gym-app-';
const CACHE = PREFIX + self.APP_VERSION;

// Jede neue Programmdatei muss hier stehen (wird von tests/ geprüft).
const FILES = [
  './', 'version.js', 'manifest.webmanifest', 'css/app.css',
  'fonts/barlow-condensed-500.woff2', 'fonts/barlow-condensed-600.woff2', 'fonts/LICENSE.txt',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
  'js/adjust.js', 'js/app.js', 'js/backup.js', 'js/body.js', 'js/catalog.js', 'js/coach.js', 'js/coach-builder.js', 'js/coach-rules.js', 'js/coach-store.js', 'js/db.js', 'js/format.js', 'js/media.js', 'js/progress.js', 'js/progress-store.js', 'js/search.js', 'js/store.js', 'js/streak.js', 'js/streak-store.js', 'js/swipe.js',
  'js/timer.js', 'js/ui.js', 'js/update.js',
  'js/views/coach.js', 'js/views/create.js', 'js/views/exercises.js', 'js/views/history.js', 'js/views/home.js', 'js/views/plans.js', 'js/views/progress.js', 'js/views/settings.js', 'js/views/streak.js',
  'js/views/technique.js', 'js/views/wishes.js', 'js/views/workout.js',
];

// Videos und Vorschaubilder bleiben über App-Updates hinweg gespeichert und werden nur einmal geladen.
// Deshalb eine Mediendatei nie unter gleichem Namen austauschen, sondern neu benennen.
// Der Name darf nicht mit PREFIX beginnen, sonst räumt eine App-Version den Speicher weg.
const MEDIA_CACHE = 'gym-medien';
const CLIPS = [
  'machine-chest-press', 'lever-incline-chest-press', 'barbell-bench-press', 'incline-barbell-bench-press',
  'dumbbell-bench-press', 'incline-dumbbell-press', 'pec-deck-fly', 'cable-crossover', 'chest-dip', 'push-up',
  'wide-grip-lat-pulldown', 'v-bar-lat-pulldown', 'pull-up', 'seated-cable-row', 'lever-seated-row',
  'bent-over-barbell-row', 'one-arm-dumbbell-row', 'straight-arm-pulldown', 'back-extension', 'barbell-deadlift',
  'seated-dumbbell-shoulder-press', 'lever-shoulder-press', 'seated-barbell-shoulder-press', 'dumbbell-lateral-raise',
  'cable-lateral-raise', 'reverse-machine-fly', 'face-pull', 'dumbbell-shrug', 'dumbbell-biceps-curl', 'ez-bar-curl',
  'cable-curl', 'hammer-curl', 'triceps-pushdown', 'cable-rope-overhead-triceps-extension', 'skull-crusher',
  'leg-press', 'barbell-back-squat', 'hack-squat', 'dumbbell-bulgarian-split-squat', 'dumbbell-forward-lunge',
  'barbell-romanian-deadlift', 'leg-extension', 'lying-leg-curl', 'barbell-hip-thrust', 'hip-adduction-machine',
  'hip-abduction-machine', 'standing-calf-raise-machine', 'seated-calf-raise', 'kneeling-cable-crunch',
  'ab-crunch-machine', 'hanging-leg-raise',
  'decline-barbell-bench-press', 'wide-grip-barbell-bench-press', 'smith-machine-bench-press',
  'smith-machine-incline-bench-press', 'decline-dumbbell-bench-press', 'neutral-grip-dumbbell-bench-press',
  'incline-hammer-grip-dumbbell-press', 'dumbbell-fly', 'incline-dumbbell-fly', 'decline-dumbbell-fly',
  'lever-chest-press', 'low-cable-crossover', 'seated-cable-chest-press', 'incline-push-up', 'feet-elevated-push-up',
  'wide-push-up', 'close-grip-lat-pulldown', 'underhand-lat-pulldown', 'chin-up', 'v-bar-pull-up',
  'band-assisted-pull-up', 'inverted-row', 'bent-over-dumbbell-row', 'incline-dumbbell-row',
  'reverse-grip-barbell-row', 'smith-machine-bent-over-row', 't-bar-row', 'chest-supported-t-bar-row',
  'lever-high-row', 'barbell-pullover', 'dumbbell-pullover', 'barbell-shrug', 'rack-pull', 'superman',
  'standing-military-press', 'push-press', 'standing-dumbbell-shoulder-press', 'arnold-dumbbell-press',
  'smith-machine-shoulder-press', 'seated-cable-shoulder-press', 'two-arm-kettlebell-press', 'dumbbell-front-raise',
  'alternating-dumbbell-front-raise', 'cable-front-raise', 'front-plate-raise', 'seated-dumbbell-lateral-raise',
  'barbell-upright-row', 'dumbbell-upright-row', 'seated-rear-delt-raise', 'incline-reverse-fly',
  'cable-rear-delt-fly', 'band-pull-apart', 'barbell-curl', 'drag-curl', 'reverse-barbell-curl', 'preacher-curl',
  'machine-preacher-curl', 'alternating-dumbbell-curl', 'seated-dumbbell-curl', 'incline-dumbbell-curl',
  'concentration-curl', 'zottman-curl', 'cross-body-hammer-curl', 'incline-hammer-curl', 'cable-rope-hammer-curl',
  'farmers-walk', 'rope-triceps-pushdown', 'reverse-grip-triceps-pushdown', 'machine-triceps-extension',
  'ez-bar-skull-crusher', 'standing-dumbbell-triceps-extension', 'dumbbell-triceps-kickback',
  'close-grip-barbell-bench-press', 'dumbbell-floor-press', 'triceps-dip', 'bench-dip', 'close-grip-push-up',
  'barbell-front-squat', 'barbell-box-squat', 'overhead-squat', 'zercher-squat', 'smith-machine-squat',
  'dumbbell-squat', 'goblet-squat', 'dumbbell-plie-squat', 'bodyweight-squat', 'jump-squat', 'kettlebell-thruster',
  'barbell-lunge', 'barbell-walking-lunge', 'bodyweight-walking-lunge', 'dumbbell-reverse-lunge',
  'smith-machine-bulgarian-split-squat', 'split-squat-jump', 'barbell-step-up', 'dumbbell-step-up', 'star-jump',
  'trap-bar-deadlift', 'cable-deadlift', 'sumo-deadlift', 'barbell-stiff-leg-deadlift',
  'dumbbell-stiff-leg-deadlift', 'single-leg-dumbbell-deadlift', 'good-morning', 'seated-leg-curl',
  'one-arm-kettlebell-swing', 'barbell-glute-bridge', 'glute-bridge', 'single-leg-glute-bridge', 'glute-kickback',
  'cable-pull-through', 'leg-press-calf-raise', 'standing-dumbbell-calf-raise', 'crunch', 'reverse-crunch',
  'bicycle-crunch', 'cross-body-crunch', 'sit-up', 'jackknife-sit-up', 'toe-toucher', 'alternating-heel-touch',
  'lying-leg-raise', 'captains-chair-leg-raise', 'dead-bug', 'mountain-climber', 'plank', 'side-plank',
  'ab-wheel-rollout', 'russian-twist', 'dumbbell-side-bend', 'pallof-press', 'standing-cable-wood-chop',
];
const MEDIA = CLIPS.flatMap((clip) => [`media/${clip}-blau.mp4`, `media/${clip}-blau.webp`]);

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
