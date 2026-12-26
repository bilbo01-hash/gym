// Speichert, was zum Coach gehört: Wünsche, ignorierte Hinweise und die Schritte zum Rückgängigmachen.
// Alles liegt in „meta“, die Datenbank braucht dafür keine Migration. Pläne ändern sich nur in applyToPlan und undoLast.
import { applyChange, NEW_ITEM } from './coach.js';
import { AREAS, DEFAULT_WISHES, SUGGESTIONS } from './coach-rules.js';
import * as db from './db.js';
import { req } from './db.js';
import { getMeta, newId } from './store.js';

const WISHES = 'coachWishes';
const IGNORED = 'coachIgnored'; // { Plan-ID: { Schlüssel: Punktzahl } }
const UNDO = 'coachUndo'; // { Plan-ID: [{ label, before, after }] }, gehört zum Gerät und nicht in die Exportdatei

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Liest und schreibt in einem Schritt, damit schnelles Tippen nichts verliert.
const changeMeta = (key, change) => db.run(['meta'], 'readwrite', async (tx) => {
  const store = tx.objectStore('meta');
  const value = change((await req(store.get(key)))?.value ?? {});
  store.put({ key, value });
  return value;
});

// ---- Wünsche ----

// Unbrauchbare Werte, z. B. aus einer fremden Datei, fallen auf die Vorgabe zurück.
function complete(saved) {
  const wishes = { ...DEFAULT_WISHES };
  for (const [key, standard] of Object.entries(DEFAULT_WISHES)) {
    const value = saved?.[key];
    if (Array.isArray(standard) ? Array.isArray(value) : Number.isFinite(value) && value >= 0) wishes[key] = value;
  }
  wishes.focus = wishes.focus.filter((id) => id in AREAS);
  wishes.minor = wishes.minor.filter((id) => id in AREAS && !wishes.focus.includes(id));
  return wishes;
}

export const getWishes = async () => complete(await getMeta(WISHES));
export const saveWishes = async (changes) => complete(await changeMeta(WISHES, (saved) => ({ ...saved, ...changes })));

// ---- Ignorieren ----

export const getIgnored = async (planId) => (await getMeta(IGNORED, {}))[planId] ?? {};
export const ignoreHint = (planId, { key, score }) =>
  changeMeta(IGNORED, (all) => ({ ...all, [planId]: { ...all[planId], [key]: score } }));
export const showIgnored = (planId) => changeMeta(IGNORED, ({ [planId]: _, ...rest }) => rest);

// ---- Übernehmen und Rückgängig ----

const changedMeanwhile = () => Object.assign(new Error('Plan ist nicht mehr auf dem geprüften Stand'), {
  userMessage: 'Der Plan wurde inzwischen geändert. Bitte prüfe ihn noch einmal.',
});

// Übernimmt einen Vorschlag. Plan und Rückweg werden zusammen gespeichert oder gar nicht.
export const applyToPlan = (plan, change, label) => db.run(['plans', 'meta'], 'readwrite', async (tx) => {
  const plans = tx.objectStore('plans');
  const meta = tx.objectStore('meta');
  const stored = await req(plans.get(plan.id));
  if (!stored || !same(stored.days, plan.days)) throw changedMeanwhile();
  const next = applyChange(stored, change);
  for (const day of next.days) day.items = day.items.map((i) => (i.id === NEW_ITEM ? { ...i, id: newId() } : i));
  const undo = (await req(meta.get(UNDO)))?.value ?? {};
  const steps = [...(undo[plan.id] ?? []), { label, before: stored.days, after: next.days }].slice(-SUGGESTIONS.undoSteps);
  meta.put({ key: UNDO, value: { ...undo, [plan.id]: steps } });
  const saved = { ...next, updatedAt: Date.now() };
  plans.put(saved);
  return saved;
});

// Der letzte Schritt lässt sich nur zurücknehmen, solange der Plan danach nicht von Hand geändert wurde.
export async function lastStep(plan) {
  const step = (await getMeta(UNDO, {}))[plan.id]?.at(-1);
  return step && same(step.after, plan.days) ? step : null;
}

export const undoLast = (planId) => db.run(['plans', 'meta'], 'readwrite', async (tx) => {
  const plans = tx.objectStore('plans');
  const meta = tx.objectStore('meta');
  const stored = await req(plans.get(planId));
  const undo = (await req(meta.get(UNDO)))?.value ?? {};
  const steps = undo[planId] ?? [];
  const step = steps.at(-1);
  if (!stored || !step || !same(step.after, stored.days)) throw changedMeanwhile();
  meta.put({ key: UNDO, value: { ...undo, [planId]: steps.slice(0, -1) } });
  const saved = { ...stored, days: step.before, updatedAt: Date.now() };
  plans.put(saved);
  return saved;
});

// Räumt auf, wenn ein Plan gelöscht wird.
export async function forgetPlan(planId) {
  for (const key of [IGNORED, UNDO]) await changeMeta(key, ({ [planId]: _, ...rest }) => rest);
}
