// Installiert Updates. Während eines laufenden Trainings wird nie neu geladen.
import { activeWorkout } from './store.js';

let registration = null;
let onReady = () => {};
let applying = false;

export const updateIsReady = () => Boolean(registration?.waiting && navigator.serviceWorker.controller);

export async function applyUpdate() {
  if (!updateIsReady() || (await activeWorkout())) return false;
  applying = true;
  registration.waiting.postMessage('update-anwenden');
  return true;
}

export async function initUpdates(listener) {
  onReady = listener;
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  if (!('serviceWorker' in navigator) || (local && !location.search.includes('sw=1'))) return;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (applying) location.reload(); });
  try {
    registration = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
  } catch (error) {
    console.warn('Offline-Betrieb nicht verfügbar', error);
    return;
  }
  registration.addEventListener('updatefound', () => {
    registration.installing?.addEventListener('statechange', () => { if (updateIsReady()) onReady(); });
  });
  if (updateIsReady()) await applyUpdate(); // lag schon beim App-Start bereit
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') registration.update().catch(() => {});
  });
}
