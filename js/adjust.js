// Spontane Änderungen im laufenden Training. Reine Berechnung auf einer Kopie des Trainings, ohne Datenbank und Oberfläche.
// Zusätzliche, freiwillige Angaben an den Übungen eines Trainings:
//   skipped: true            für heute ausgelassen, schon gespeicherte Sätze zählen trotzdem
//   added: true              spontan dazugekommen
//   swap: { itemId, exerciseId, name }   ersetzt diese Übung aus dem Plan
//   swappedTo: { itemId, name }          nach einigen Sätzen getauscht, die restlichen macht die genannte Übung
import { LESS_COMMON } from './coach-rules.js';
import { usable } from './coach.js';

// counts: itemId → gespeicherte Sätze
const countOf = (counts, item) => counts.get(item.id) ?? 0;
export const countById = (sets) => {
  const counts = new Map();
  for (const set of sets) counts.set(set.itemId, (counts.get(set.itemId) ?? 0) + 1);
  return counts;
};
export const isComplete = (item, counts) => countOf(counts, item) >= item.sets;
export const isOpen = (item, counts) => !item.skipped && !isComplete(item, counts);
export const openItems = (items, counts) => items.filter((i) => isOpen(i, counts));

// Die nächste offene Übung nach itemId, am Ende geht es vorne weiter. Ohne eine solche null.
export function nextOpen(items, itemId, counts) {
  const index = items.findIndex((i) => i.id === itemId);
  return [...items.slice(index + 1), ...items.slice(0, Math.max(0, index))].find((i) => isOpen(i, counts)) ?? null;
}

const editItems = (workout, items, currentId) => ({
  ...workout, items, currentItem: Math.max(0, items.findIndex((i) => i.id === currentId)),
});

// Kommt direkt nach der aktuellen Übung. Man bleibt bei der aktuellen.
export function addAfter(workout, itemId, item) {
  const at = workout.items.findIndex((i) => i.id === itemId) + 1;
  return editItems(workout, [...workout.items.slice(0, at), { ...item, added: true }, ...workout.items.slice(at)], itemId);
}

export function moveToEnd(workout, itemId, counts) {
  const next = nextOpen(workout.items, itemId, counts);
  if (!next) return workout; // sonst käme gleich wieder dieselbe Übung
  const rest = workout.items.filter((i) => i.id !== itemId);
  return editItems(workout, [...rest, workout.items.find((i) => i.id === itemId)], next.id);
}

export function skip(workout, itemId, counts) {
  const next = nextOpen(workout.items, itemId, counts);
  return editItems(workout, workout.items.map((i) => (i.id === itemId ? { ...i, skipped: true } : i)), next?.id ?? itemId);
}

// Macht das Überspringen rückgängig. Nach einem Tausch mitten in der Übung entfällt die Ersatzübung wieder, solange sie keine Sätze hat.
export function unskip(workout, itemId, counts) {
  const replacement = workout.items.find((i) => i.id === itemId)?.swappedTo?.itemId;
  const items = workout.items
    .filter((i) => i.id !== replacement || countOf(counts, i) > 0)
    .map((i) => {
      if (i.id === itemId) { const { skipped, swappedTo, ...item } = i; return item; }
      if (i.id === replacement) { const { swap, ...item } = i; return { ...item, added: true }; }
      return i;
    });
  return editItems(workout, items, itemId);
}

// Nur für hinzugefügte Übungen ohne Sätze.
export function removeAdded(workout, itemId, counts) {
  const item = workout.items.find((i) => i.id === itemId);
  if (!item?.added || countOf(counts, item) || workout.items.length < 2) return workout;
  const next = nextOpen(workout.items, itemId, counts);
  const items = workout.items.filter((i) => i.id !== itemId);
  return editItems(workout, items, (next ?? items.at(-1)).id);
}

// Tauscht die Übung. swapped: derselbe Eintrag mit der neuen Übung (aus swapItem, mit neuem Namen). Gibt es schon Sätze,
// bleiben sie bei der alten Übung, und die neue übernimmt unter newId nur die restlichen.
export function swapIn(workout, itemId, swapped, counts, newId) {
  const old = workout.items.find((i) => i.id === itemId);
  const done = countOf(counts, old);
  const origin = old.swap ?? (old.added ? null : { itemId: old.id, exerciseId: old.exerciseId, name: old.name });
  const { swap, ...item } = swapped;
  if (origin && origin.exerciseId !== item.exerciseId) item.swap = origin; // zurückgetauscht ist nicht getauscht
  if (!done) return { ...workout, items: workout.items.map((i) => (i.id === itemId ? item : i)) };
  const fresh = { ...item, id: newId, sets: Math.max(1, old.sets - done) };
  const items = workout.items.flatMap((i) => (i.id === itemId
    ? [{ ...i, skipped: true, swappedTo: { itemId: newId, name: item.name } }, fresh] : [i]));
  return editItems(workout, items, newId);
}

// Beim Beenden gilt alles Offene als übersprungen.
export const closeOpen = (items, counts) => items.map((i) => (isOpen(i, counts) ? { ...i, skipped: true } : i));

// Was im Verlauf bei einer Übung steht, z. B. „Hinzugefügt · Nach 2 von 4 Sätzen übersprungen“.
export function describeItem(item, count) {
  const parts = [item.added && 'Hinzugefügt', item.swap && `Getauscht, im Plan: ${item.swap.name}`];
  if (item.skipped && !count) parts.push('Übersprungen');
  else if (item.skipped && count < item.sets) {
    parts.push(item.swappedTo ? `Nach ${count} von ${item.sets} Sätzen getauscht gegen ${item.swappedTo.name}` : `Nach ${count} von ${item.sets} Sätzen übersprungen`);
  }
  return parts.filter(Boolean).join(' · ');
}

// ---- Vorschläge beim Tauschen ----

// Übungen für denselben Hauptmuskel mit anderem Gerät, Favoriten und gängige zuerst. taken: Übungen, die heute schon dran sind.
export function alternatives(exercise, exercises, wishes, taken = [], max = 6) {
  const [main] = exercise?.primary ?? [];
  if (!main) return [];
  const rank = (e) => (e.primary[0] === main ? 0 : 4) + (e.favorite ? 0 : 1) + (LESS_COMMON.has(e.id) ? 2 : 0);
  return usable(exercises, wishes)
    .filter((e) => e.equipment !== exercise.equipment && e.primary.includes(main) && !taken.includes(e.id))
    .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, 'de')).slice(0, max);
}

// ---- Übernahme in den Plan ----

// Was sich in den Plan übernehmen ließe: Getauschtes und Hinzugefügtes mit mindestens einem Satz, soweit es dort noch passt.
export function planChanges(workout, plan, counts) {
  const day = plan?.days.find((d) => d.id === workout.dayId);
  if (!day) return [];
  return workout.items.filter((i) => countOf(counts, i) > 0).flatMap((item) => {
    if (item.added) return day.items.some((i) => i.id === item.id) ? [] : [{ type: 'add', item }];
    if (!item.swap || item.swappedTo) return [];
    return day.items.some((i) => i.id === item.swap.itemId && i.exerciseId === item.swap.exerciseId) ? [{ type: 'swap', item }] : [];
  });
}

// swapItem(eintrag, alteId, neueId) tauscht die Übung eines Plan-Eintrags.
export function applyToDay(day, workout, changes, swapItem) {
  let items = [...day.items];
  for (const { type, item } of changes) {
    if (type === 'swap') {
      items = items.map((i) => (i.id === item.swap.itemId ? swapItem(i, item.swap.exerciseId, item.exerciseId) : i));
      continue;
    }
    // Hinter die Übung, nach der sie im Training kam. Getauschte stehen im Plan unter ihrem alten Eintrag.
    const before = workout.items.slice(0, workout.items.findIndex((i) => i.id === item.id)).reverse()
      .map((i) => items.findIndex((p) => p.id === i.id || p.id === i.swap?.itemId)).find((at) => at >= 0);
    const { id, exerciseId, sets, repMin, repMax, restSec } = item;
    items.splice(before === undefined ? items.length : before + 1, 0, { id, exerciseId, sets, repMin, repMax, restSec });
  }
  return { ...day, items };
}
