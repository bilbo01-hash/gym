// Speichert und lädt, was zur Streak gehört. Alles liegt in „meta“, die Datenbank braucht dafür keine Migration:
//  - „streak“: Start, Wochenpläne mit „gültig ab“ und Pausen
//  - „streakTold“: bis wohin Joker-Meldungen bestätigt sind
import * as db from './db.js';
import { req } from './db.js';
import { addDays, cleanSettings, computeStreak, isDate, newsSince, toldNow, withWeekdays } from './streak.js';
import { localDate, newId } from './store.js';

const SETTINGS = 'streak';
const TOLD = 'streakTold';

const dateOf = (workout) => (isDate(workout.localDate) ? workout.localDate : localDate(workout.startedAt));

// Trainings, zu denen es mindestens einen Satz gibt. Die Sätze selbst werden dafür nicht geladen.
const workoutsWithSets = (tx) => new Promise((resolve, reject) => {
  const found = new Set();
  const cursor = tx.objectStore('sets').index('workoutId').openKeyCursor(null, 'nextunique');
  cursor.onerror = () => reject(cursor.error);
  cursor.onsuccess = () => {
    if (!cursor.result) { resolve(found); return; }
    found.add(cursor.result.key);
    cursor.result.continue();
  };
});

// Der komplette heutige Stand. without: so rechnen, als gäbe es dieses Training nicht.
export async function getStreak({ today = localDate(), without = null } = {}) {
  const { workouts, filled, settings, told } = await db.run(['workouts', 'sets', 'meta'], 'readonly', async (tx) => {
    const [all, withSets, saved, seen] = await Promise.all([
      req(tx.objectStore('workouts').getAll()), workoutsWithSets(tx),
      req(tx.objectStore('meta').get(SETTINGS)), req(tx.objectStore('meta').get(TOLD)),
    ]);
    return { workouts: all, filled: withSets, settings: cleanSettings(saved?.value), told: seen?.value };
  });
  const counted = workouts.filter((w) => filled.has(w.id) && w.id !== without);
  const byDate = new Map();
  for (const workout of counted.filter((w) => w.status === 'done').sort((a, b) => a.startedAt - b.startedAt)) {
    const date = dateOf(workout);
    byDate.set(date, [...(byDate.get(date) ?? []), workout]);
  }
  const running = counted.find((w) => w.status === 'active');
  const result = computeStreak({ settings, trained: byDate.keys(), today, running: running ? dateOf(running) : null });
  return { ...result, byDate, news: newsSince(result, told) };
}

export const confirmNews = (result) => db.put('meta', { key: TOLD, value: toldNow(result) });

// Nach einer Korrektur: liefert einen kurzen Text, wenn sich Streak oder Joker dadurch geändert haben.
export async function afterChange(before) {
  const after = await getStreak({ today: before.today });
  if (!after.settings) return '';
  // Noch nicht bestätigte Meldungen bleiben stehen, sonst gilt der neue Stand als bekannt.
  if (!before.news.length) await confirmNews(after);
  if (after.streak === before.streak && after.jokers === before.jokers) return '';
  return `Streak jetzt ${after.streak}, Joker ${after.jokers}`;
}

const changeSettings = (change) => db.run(['meta'], 'readwrite', async (tx) => {
  const store = tx.objectStore('meta');
  const value = change(cleanSettings((await req(store.get(SETTINGS)))?.value));
  store.put({ key: SETTINGS, value });
  return value;
});

export async function saveWeekdays(weekdays, today = localDate()) {
  let isNew = false;
  const saved = await changeSettings((settings) => {
    isNew = !settings;
    return withWeekdays(settings, weekdays, today);
  });
  if (isNew) await confirmNews(await getStreak({ today }));
  return saved;
}

const pauseError = (userMessage) => Object.assign(new Error(userMessage), { userMessage });

export const savePause = ({ id = newId(), from, to }) => changeSettings((settings) => {
  if (!settings) throw pauseError('Lege zuerst deine Trainingstage fest.');
  if (!isDate(from) || !isDate(to)) throw pauseError('Bitte wähle Anfang und Ende aus.');
  if (to < from) throw pauseError('Das Ende liegt vor dem Anfang.');
  if (to < settings.start) throw pauseError('Vor der Einführung der Streak ist keine Pause nötig.');
  return { ...settings, pauses: [...settings.pauses.filter((p) => p.id !== id), { id, from, to }] };
});

export const deletePause = (id) => changeSettings((settings) =>
  ({ ...settings, pauses: settings.pauses.filter((p) => p.id !== id) }));

// Beendet eine laufende Pause: Ab heute zählt wieder alles.
export const endPause = (pause, today = localDate()) =>
  (pause.from < today ? savePause({ ...pause, to: addDays(today, -1) }) : deletePause(pause.id));
