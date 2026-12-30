// Lädt die Sätze einer oder aller Übungen für progress.js und speichert die Antwort auf „Saubere Ausführung?“.
import * as db from './db.js';
import { req } from './db.js';
import { cleanOptions } from './progress.js';
import { getSettings, localDate, saveSettings } from './store.js';
import { isDate } from './streak.js';

export const getOptions = async () => cleanOptions((await getSettings()).progress);
export const saveOptions = async (changes) => saveSettings({ progress: { ...(await getOptions()), ...changes } });

const inOrder = (a, b) => a.completedAt - b.completedAt || a.position - b.position;

// Übungs-ID → Trainings, ältestes zuerst. Mit exerciseId werden nur deren Sätze gelesen.
export async function loadSessions(exerciseId = null) {
  const { sets, workouts } = await db.run(['workouts', 'sets'], 'readonly', async (tx) => {
    const store = tx.objectStore('sets');
    const [found, all] = await Promise.all([
      req(exerciseId === null ? store.getAll()
        : store.index('exercise').getAll(IDBKeyRange.bound([exerciseId, 0], [exerciseId, Infinity]))),
      req(tx.objectStore('workouts').getAll()),
    ]);
    return { sets: found, workouts: all };
  });
  const known = new Map(workouts.map((w) => [w.id, w]));
  const byExercise = new Map();
  for (const set of sets.sort(inOrder)) {
    const workout = known.get(set.workoutId);
    if (!workout || set.kind !== 'work') continue; // nur Arbeitssätze
    if (!byExercise.has(set.exerciseId)) byExercise.set(set.exerciseId, new Map());
    const sessions = byExercise.get(set.exerciseId);
    if (!sessions.has(workout.id)) {
      sessions.set(workout.id, {
        workoutId: workout.id, startedAt: workout.startedAt, done: workout.status === 'done', dayName: workout.dayName,
        date: isDate(workout.localDate) ? workout.localDate : localDate(workout.startedAt),
        planned: Object.fromEntries(workout.items.map((i) => [i.id, i.sets])), sets: [],
      });
    }
    sessions.get(workout.id).sets.push(set);
  }
  return new Map([...byExercise].map(([id, sessions]) => [id, [...sessions.values()].sort((a, b) => a.startedAt - b.startedAt)]));
}

export const sessionsOf = async (exerciseId) => (await loadSessions(exerciseId)).get(exerciseId) ?? [];

// Merkt sich die Antwort am letzten Satz einer Übung. Gewicht und Wiederholungen bleiben unberührt.
export const answerClean = (setId, clean) => db.run(['sets'], 'readwrite', async (tx) => {
  const store = tx.objectStore('sets');
  const set = await req(store.get(setId));
  if (!set) throw new Error('Satz nicht gefunden');
  const saved = { ...set, clean, cleanLast: true, updatedAt: Date.now() };
  store.put(saved);
  return saved;
});
