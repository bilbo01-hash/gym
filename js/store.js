// Fachlogik: Übungen, Pläne, Trainings und Sätze. Kennt keine Oberfläche.
import * as db from './db.js';
import { applyToDay, closeOpen, countById, planChanges } from './adjust.js';
import { req } from './db.js';
import { CATALOG, CATALOG_VERSION, samplePlan } from './catalog.js';
import { isHold } from './format.js';

export const newId = () => crypto.randomUUID();

export function localDate(time = Date.now()) {
  const d = new Date(time);
  const two = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

// ---- Einstellungen und Startdaten ----

export const getMeta = async (key, fallback = null) => (await db.get('meta', key))?.value ?? fallback;
export const setMeta = (key, value) => db.put('meta', { key, value });

const DEFAULT_SETTINGS = { sound: true };
export const getSettings = async () => ({ ...DEFAULT_SETTINGS, ...(await getMeta('settings', {})) });
export const saveSettings = async (changes) => setMeta('settings', { ...(await getSettings()), ...changes });

// Ergänzt fehlende mitgelieferte Übungen. Vorhandene Einträge bleiben unangetastet.
export async function seed() {
  const known = await getMeta('catalogVersion', 0);
  if (known >= CATALOG_VERSION) return;
  await db.run(['meta', 'exercises', 'plans'], 'readwrite', async (tx) => {
    const exercises = tx.objectStore('exercises');
    const existing = new Set(await req(exercises.getAllKeys()));
    const now = Date.now();
    for (const exercise of CATALOG) {
      if (!existing.has(exercise.id)) exercises.put({ ...exercise, createdAt: now, updatedAt: now });
    }
    if (known === 0 && (await req(tx.objectStore('plans').count())) === 0) {
      tx.objectStore('plans').put({ ...samplePlan(), createdAt: now, updatedAt: now });
    }
    tx.objectStore('meta').put({ key: 'catalogVersion', value: CATALOG_VERSION });
  });
}

// ---- Übungen ----

const byName = (a, b) => a.name.localeCompare(b.name, 'de');

// Muskeln der mitgelieferten Übungen kommen immer aus dem Katalog. So gelten Berichtigungen dort sofort,
// ohne dass gespeicherte Daten angefasst werden.
const inCatalog = new Map(CATALOG.map((e) => [e.id, e]));
const withMuscles = (exercise) => {
  const known = inCatalog.get(exercise?.id);
  return known ? { ...exercise, primary: known.primary, secondary: known.secondary } : exercise;
};

export const listExercises = async () => (await db.getAll('exercises')).map(withMuscles).sort(byName);
export const getExercise = async (id) => withMuscles(await db.get('exercises', id));
export const exerciseMap = async () => new Map((await listExercises()).map((e) => [e.id, e]));

export function saveExercise(exercise) {
  const now = Date.now();
  return db.put('exercises', {
    id: newId(), custom: true, archived: false, createdAt: now, ...exercise, updatedAt: now,
  });
}

// ---- Pläne ----

export const listPlans = async () =>
  (await db.getAll('plans')).sort((a, b) => Number(b.active) - Number(a.active) || byName(a, b));
export const getPlan = (id) => db.get('plans', id);
export const activePlan = async () => (await db.getAll('plans')).find((p) => p.active) ?? null;

export const savePlan = (plan) => db.put('plans', { ...plan, updatedAt: Date.now() });

// Legt immer einen neuen Plan an. Aktiv wird er nur, wenn es noch keinen aktiven gibt.
export async function addPlan(plan) {
  const isFirst = !(await activePlan());
  return savePlan({ ...plan, id: newId(), active: isFirst, createdAt: Date.now() });
}

export const createPlan = (name) => addPlan({ name, sessionsPerWeek: 3, days: [{ id: newId(), name: 'Tag 1', items: [] }] });

export async function activatePlan(id) {
  await db.run(['plans'], 'readwrite', async (tx) => {
    const store = tx.objectStore('plans');
    for (const plan of await req(store.getAll())) {
      const active = plan.id === id;
      if (plan.active !== active) store.put({ ...plan, active, updatedAt: Date.now() });
    }
  });
}

// Trainings enthalten eine eigene Kopie des Tages, der Verlauf bleibt also vollständig.
export async function deletePlan(id) {
  await db.remove('plans', id);
}

// Bei Halteübungen stehen in repMin, repMax und reps Sekunden.
const rangeFor = (exercise) => (isHold(exercise) ? { repMin: 30, repMax: 60 } : { repMin: 6, repMax: 8 });
export const newItem = (exercise) => ({ id: newId(), exerciseId: exercise.id, sets: 4, ...rangeFor(exercise), restSec: 180 });

// Tauscht die Übung eines Eintrags. Der Bereich bleibt, außer es wird zwischen Wiederholungen und Sekunden gewechselt.
export const swapItem = (item, from, to) =>
  ({ ...item, exerciseId: to.id, ...(isHold(from) === isHold(to) ? {} : rangeFor(to)) });

// ---- Trainings ----

export const activeWorkout = async () => (await db.getAllBy('workouts', 'status', 'active'))[0] ?? null;
export const getWorkout = (id) => db.get('workouts', id);
export const finishedWorkouts = async () =>
  (await db.getAllBy('workouts', 'status', 'done')).sort((a, b) => b.startedAt - a.startedAt);

export async function startWorkout(plan, day) {
  const exercises = await exerciseMap();
  const now = Date.now();
  const workout = {
    id: newId(), status: 'active', startedAt: now, finishedAt: null, localDate: localDate(now),
    planId: plan.id, planName: plan.name, dayId: day.id, dayName: day.name,
    items: day.items.map((item) => ({ ...item, name: exercises.get(item.exerciseId)?.name ?? 'Unbekannte Übung' })),
    currentItem: 0,
  };
  return db.run(['workouts'], 'readwrite', async (tx) => {
    const store = tx.objectStore('workouts');
    const running = await req(store.index('status').get('active'));
    if (running) return running; // nie zwei Trainings gleichzeitig
    store.put(workout);
    return workout;
  });
}

export const updateWorkout = (id, change) => db.run(['workouts'], 'readwrite', async (tx) => {
  const store = tx.objectStore('workouts');
  const workout = await req(store.get(id));
  if (!workout) throw new Error('Training nicht gefunden');
  const updated = change(workout) ?? workout;
  store.put(updated);
  return updated;
});

const HOUR = 3600_000;

export async function finishWorkout(id) {
  const sets = await setsOf(id);
  const lastSet = Math.max(0, ...sets.map((s) => s.completedAt));
  const now = Date.now();
  // Vergessenes Training: als Ende zählt dann der letzte Satz.
  const finishedAt = lastSet && now - lastSet > HOUR ? lastSet : now;
  const counts = countById(sets);
  return updateWorkout(id, (w) => {
    const done = { ...w, items: closeOpen(w.items, counts), status: 'done', finishedAt };
    // Nur dann wird danach einmal gefragt, ob etwas davon in den Plan soll.
    return done.items.some((i) => i.added || i.swap) ? { ...done, askPlan: true } : done;
  });
}

// Was sich nach diesem Training in den Plan übernehmen ließe, solange die Frage offen ist.
export const openPlanChanges = async (workout, sets) => (workout.askPlan && workout.planId
  ? planChanges(workout, await getPlan(workout.planId), countById(sets)) : []);

// Beantwortet die Frage: übernimmt die gewählten Einträge (IDs) in den Plan, ohne Auswahl bleibt er unverändert.
export async function answerPlan(workoutId, itemIds = []) {
  const [sets, exercises] = await Promise.all([setsOf(workoutId), exerciseMap()]);
  return db.run(['workouts', 'plans'], 'readwrite', async (tx) => {
    const workouts = tx.objectStore('workouts');
    const plans = tx.objectStore('plans');
    const workout = await req(workouts.get(workoutId));
    if (!workout?.askPlan) return 0;
    const { askPlan, ...answered } = workout;
    workouts.put(answered);
    const plan = itemIds.length ? await req(plans.get(workout.planId)) : null;
    const changes = planChanges(workout, plan, countById(sets)).filter((c) => itemIds.includes(c.item.id));
    if (!changes.length) return 0;
    const swap = (item, from, to) => swapItem(item, exercises.get(from), exercises.get(to) ?? { id: to });
    const days = plan.days.map((d) => (d.id === workout.dayId ? applyToDay(d, workout, changes, swap) : d));
    plans.put({ ...plan, days, updatedAt: Date.now() });
    return changes.length;
  });
}

export const deleteWorkout = (id) => db.run(['workouts', 'sets'], 'readwrite', async (tx) => {
  const sets = tx.objectStore('sets');
  for (const key of await req(sets.index('workoutId').getAllKeys(id))) sets.delete(key);
  tx.objectStore('workouts').delete(id);
});

export function nextDay(plan, workouts) {
  if (!plan?.days.length) return null;
  const last = workouts.find((w) => w.planId === plan.id && plan.days.some((d) => d.id === w.dayId));
  const index = last ? plan.days.findIndex((d) => d.id === last.dayId) + 1 : 0;
  return plan.days[index % plan.days.length];
}

// ---- Sätze: jeder Satz ist ein eigener Datensatz ----

const byPosition = (a, b) => a.position - b.position || a.completedAt - b.completedAt;

export const setsOf = async (workoutId) => (await db.getAllBy('sets', 'workoutId', workoutId)).sort(byPosition);

export function addSet({ workoutId, item, weight, reps, completedAt = Date.now() }) {
  const id = newId();
  return db.run(['sets'], 'readwrite', async (tx) => {
    const store = tx.objectStore('sets');
    const others = (await req(store.index('workoutId').getAll(workoutId))).filter((s) => s.itemId === item.id);
    const set = {
      id, workoutId, itemId: item.id, exerciseId: item.exerciseId,
      position: Math.max(0, ...others.map((s) => s.position)) + 1,
      weight, reps, kind: 'work',
      targetRepMin: item.repMin, targetRepMax: item.repMax,
      completedAt, updatedAt: Date.now(),
    };
    store.put(set);
    return set;
  });
}

export const hasSets = async (exerciseId) => (await db.run(['sets'], 'readonly', (tx) =>
  req(tx.objectStore('sets').index('exercise').count(IDBKeyRange.bound([exerciseId, 0], [exerciseId, Infinity]))))) > 0;
export const changeSet = (set, { weight, reps }) => db.put('sets', { ...set, weight, reps, updatedAt: Date.now() });
export const deleteSet = (id) => db.remove('sets', id);

// Vorschlag für den nächsten Satz: normalerweise der gleiche Satz vom letzten Mal.
// Wurde heute schon ein anderes Gewicht gewählt, gilt das heutige.
export function suggestSet({ today, last, item, startWeight = null }) {
  const n = today.length;
  const previous = today.at(-1);
  const then = last[n] ?? last.at(-1);
  if (previous) {
    const compare = last[n - 1] ?? last.at(-1);
    if (then && compare.weight === previous.weight) return { weight: then.weight, reps: then.reps };
    return { weight: previous.weight, reps: previous.reps };
  }
  if (then) return { weight: then.weight, reps: then.reps };
  return { weight: startWeight, reps: item.repMin };
}
