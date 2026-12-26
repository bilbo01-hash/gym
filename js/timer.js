// Pausentimer. Gespeichert wird die Uhrzeit, zu der die Pause endet, kein Zähler.
// Dadurch stimmt die Restzeit auch nach dem Sperren oder Neustart der App.
import { getMeta, getSettings, setMeta } from './store.js';

const GONE_AFTER = 15 * 60; // Sekunden nach Pausenende, dann verschwindet die Anzeige
const LIGHT_AFTER_END = 60; // so lange bleibt das Display nach dem Signal noch an

let state = null; // { startedAt, endsAt, workoutId, signaled }
let ticker = null;
const listeners = new Set();

export const onTimer = (listener) => { listeners.add(listener); };
export const currentTimer = () => state;
export const secondsLeft = (timer, now = Date.now()) => (timer.endsAt - now) / 1000;
export const partLeft = (timer) => Math.max(0, secondsLeft(timer)) / ((timer.endsAt - timer.startedAt) / 1000); // 1 bis 0

const emit = (event) => listeners.forEach((listener) => listener(event));
const persist = () => setMeta('timer', state).catch((error) => console.error('Timer nicht gespeichert', error));

export async function loadTimer() {
  state = await getMeta('timer');
  tick();
}

export function startTimer(seconds, workoutId) {
  if (seconds <= 0) return stopTimer();
  const now = Date.now();
  state = { startedAt: now, endsAt: now + seconds * 1000, workoutId, signaled: false };
  persist();
  tick();
}

// Verlängert oder verkürzt (negativ) die Pause. Bleibt keine Zeit übrig, ist sie zu Ende.
export function extendTimer(seconds) {
  if (!state) return;
  const endsAt = Math.max(state.endsAt, Date.now()) + seconds * 1000;
  if (endsAt <= Date.now()) { stopTimer(); return; }
  state = { ...state, endsAt, signaled: false };
  prepareSound();
  persist();
  tick();
}

export function stopTimer() {
  if (!state) return;
  state = null;
  persist();
  tick();
}

function tick() {
  if (state && secondsLeft(state) < -GONE_AFTER) {
    state = null;
    persist();
  }
  if (state && !state.signaled && secondsLeft(state) <= 0) {
    // Nur direkt am Pausenende tönen, nicht erst Minuten später beim Entsperren.
    const punctual = secondsLeft(state) > -3 && document.visibilityState === 'visible';
    state = { ...state, signaled: true };
    persist();
    if (punctual) signal();
  }
  if (state && !ticker) ticker = setInterval(tick, 250);
  if (!state && ticker) {
    clearInterval(ticker);
    ticker = null;
  }
  updateWakeLock();
  emit();
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') tick();
});

// ---- Display anlassen ----

let lock = null;
let requesting = false;

async function updateWakeLock() {
  const wanted = state !== null && secondsLeft(state) > -LIGHT_AFTER_END && document.visibilityState === 'visible';
  if (!wanted) {
    lock?.release().catch(() => {});
    lock = null;
    return;
  }
  if (lock || requesting || !('wakeLock' in navigator)) return;
  requesting = true;
  try {
    const granted = await navigator.wakeLock.request('screen');
    granted.addEventListener('release', () => { if (lock === granted) lock = null; });
    lock = granted;
  } catch {
    // z. B. im Stromsparmodus. Der Timer selbst läuft trotzdem richtig.
  } finally {
    requesting = false;
  }
}

// ---- Ton ----

let audio = null;

// Muss direkt aus einem Fingertipp heraus aufgerufen werden, sonst erlaubt iOS keinen Ton.
export function prepareSound() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // Musik läuft weiter
    audio ??= new AudioContext();
    if (audio.state !== 'running') audio.resume().catch(() => {});
  } catch (error) {
    console.warn('Ton nicht verfügbar', error);
  }
}

export async function playSignal() {
  if (!audio) return;
  try {
    if (audio.state !== 'running') await audio.resume();
    [0, 0.25, 0.5].forEach((offset, i) => {
      const at = audio.currentTime + 0.02 + offset;
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.frequency.value = i === 2 ? 1175 : 880;
      volume.gain.setValueAtTime(0.0001, at);
      volume.gain.exponentialRampToValueAtTime(0.9, at + 0.02);
      volume.gain.exponentialRampToValueAtTime(0.0001, at + (i === 2 ? 0.6 : 0.2));
      tone.connect(volume).connect(audio.destination);
      tone.start(at);
      tone.stop(at + 0.7);
    });
  } catch (error) {
    console.warn('Ton konnte nicht abgespielt werden', error);
  }
}

async function signal() {
  navigator.vibrate?.([200, 100, 200]);
  if ((await getSettings()).sound) await playSignal();
}
