// Berechnet Ziel, Steigerung, Rekorde und Fortschrittskurve aus den gespeicherten Sätzen.
// Reine Berechnung ohne Datenbank und Oberfläche. Es gibt bewusst kein geschätztes Maximalgewicht.
//
// Ein „Training“ ist hier: { workoutId, date, startedAt, done, planned: { Satzziel je itemId }, sets: [...] } einer einzigen Übung.
// Einzige gespeicherte Zutat ist set.clean: true = sauber, false = unsauber, fehlt = nicht gefragt.
// Dazu set.cleanLast: true, wenn nach der Regel „nur der letzte Satz“ gefragt wurde (seit 1.14.0).
import { isAssisted, isHold } from './format.js';
import { addDays, mondayOf } from './streak.js';

export const DEFAULT_OPTIONS = { raiseWhen: 'any', recordReps: 5 };
// raiseWhen ist die frühere Einstellung „ein Satz / alle Sätze“. Sie gilt nur noch für alte Antworten, siehe oldAnswer.

export const cleanOptions = (saved) => ({
  raiseWhen: saved?.raiseWhen === 'all' ? 'all' : 'any',
  recordReps: Number.isInteger(saved?.recordReps) && saved.recordReps >= 1 && saved.recordReps <= 30 ? saved.recordReps : DEFAULT_OPTIONS.recordReps,
});

// ---- Vergleichen ----

const round = (n) => Math.round(n * 100) / 100;

// Last im Sinne von Fortschritt: mehr Gewicht ist mehr, bei Unterstützung ist weniger Hilfe mehr.
export const loadOf = (set, exercise) => (isHold(exercise) ? 0 : isAssisted(exercise) ? -set.weight || 0 : set.weight);
// Erst das Gewicht, dann die Wiederholungen (bei Halteübungen Sekunden). Positiv heißt: a ist besser.
export const compareSets = (a, b, exercise) => loadOf(a, exercise) - loadOf(b, exercise) || a.reps - b.reps;
export const bestSet = (sets, exercise) =>
  sets.reduce((best, set) => (!best || compareSets(set, best, exercise) > 0 ? set : best), null);

// Nur mit echtem Gewicht gibt es Stufen. Ohne Zusatzgewicht, ohne Hilfe und bei Halteübungen zählen allein die Wiederholungen.
const hasSteps = (set, exercise) =>
  !isHold(exercise) && ((exercise?.type !== 'bodyweight' && !isAssisted(exercise)) || set.weight > 0);

const stepOf = (exercise) => (exercise?.step > 0 ? exercise.step : 2.5);
const raised = (weight, step, exercise) => round(isAssisted(exercise) ? Math.max(0, weight - step) : weight + step);
export const nextWeight = (weight, exercise) => raised(weight, stepOf(exercise), exercise);

// ---- Obergrenze im letzten Satz erreicht? ----

// Der letzte Satz eines Eintrags, sobald alle geplanten Sätze gemacht sind. Zusätzliche Sätze zählen mit. Sonst null.
function finalSet(session, itemId, item) {
  const own = session.sets.filter((s) => s.itemId === itemId);
  return own.length >= (session.planned?.[itemId] ?? item.sets ?? 1) ? own.at(-1) : null;
}

// Antworten aus Versionen vor 1.14.0 (ohne cleanLast) galten auch an früheren Sätzen. Was damit vorgemerkt war, bleibt.
function oldAnswer(session, hits, item, options) {
  const planned = session.planned?.[session.sets[0].itemId] ?? item.sets ?? 1;
  return (options.raiseWhen === 'all' ? hits.slice(planned - 1) : hits).some((s) => s.clean === true && !s.cleanLast);
}

// Der Satz, dessen Antwort zählt, und ob die Steigerung damit feststeht. Es entscheidet nur der letzte Satz,
// und nur mit dem schwersten Gewicht des Trainings.
function verdict(session, item, options, exercise) {
  const best = bestSet(session.sets, exercise);
  if (!best || !hasSteps(best, exercise)) return { reached: false };
  const hits = session.sets.filter((s) => s.weight === best.weight && s.reps >= item.repMax);
  const finals = hits.filter((s) => s === finalSet(session, s.itemId, item));
  return { reached: finals.some((s) => s.clean === true) || oldAnswer(session, hits, item, options), ask: finals.at(-1) };
}

// Der Satz, zu dem „Saubere Ausführung?“ noch offen ist, sonst null.
export function openQuestion(session, item, options, exercise) {
  if (!session) return null;
  const { reached, ask } = verdict(session, item, options, exercise);
  return !reached && ask && ask.clean === undefined ? ask : null;
}

// Vorgemerktes Gewicht aus diesem Training mit dem Montag, ab dem es gilt. Sonst null.
export function notedRaise(session, item, options, exercise) {
  if (!session || !verdict(session, item, options, exercise).reached) return null;
  const { weight } = bestSet(session.sets, exercise);
  return { from: weight, weight: raised(weight, stepOf(exercise), exercise), validFrom: addDays(mondayOf(session.date), 7) };
}

// ---- Ziel für die nächste Einheit ----

const sameRange = (set, item) => set.targetRepMin === item.repMin && set.targetRepMax === item.repMax;

// Jeder Wiederholungsbereich steigert für sich. Gibt es zu diesem noch nichts, zählt alles bisherige.
export function sessionsFor(sessions, item) {
  const own = sessions.map((s) => ({ ...s, sets: s.sets.filter((set) => sameRange(set, item)) })).filter((s) => s.sets.length);
  return own.length ? own : sessions;
}

// sessions: frühere Trainings der Übung, ältestes zuerst und ohne das laufende. today: heutiges Datum.
export function nextTarget({ sessions, item, exercise, options = DEFAULT_OPTIONS, today }) {
  const past = sessionsFor(sessions, item);
  const session = past.at(-1);
  if (!session) return { kind: 'first', reps: item.repMin };
  const last = bestSet(session.sets, exercise);
  const step = stepOf(exercise);

  // Die Steigerung gilt, wenn sie in der letzten Trainingswoche geschafft und danach nicht schon genommen wurde.
  const week = past.filter((s) => mondayOf(s.date) === mondayOf(session.date));
  const raise = week.map((s) => notedRaise(s, item, options, exercise)).filter(Boolean)
    .reduce((best, r) => (!best || compareSets({ ...r, reps: 0 }, { ...best, reps: 0 }, exercise) > 0 ? r : best), null);
  if (raise && loadOf(raise, exercise) > loadOf(last, exercise)) {
    return mondayOf(today) >= raise.validFrom
      ? { kind: 'raise', weight: raise.weight, reps: item.repMin, last }
      : { kind: 'same', weight: raise.from, reps: item.repMax, last, next: raise };
  }

  const steps = hasSteps(last, exercise);
  if (!steps) return { kind: 'more', weight: last.weight, reps: last.reps + (isHold(exercise) ? 5 : 1), last };

  // Mit Gewicht zählt der letzte Satz. final fehlt, wenn er ausgelassen wurde oder leichter war.
  const closing = finalSet(session, itemIdIn(session, item), item);
  const final = closing?.weight === last.weight ? closing : null;
  const target = {
    kind: final?.reps >= item.repMax ? 'clean' : 'last', weight: last.weight, reps: Math.min(item.repMax, (final ?? last).reps + 1),
    last, final, ask: openQuestion(session, item, options, exercise),
  };

  // Nach einer Steigerung zweimal in Folge unter der Untergrenze: kleinere Stufe oder zurück.
  const bests = past.map((s) => bestSet(s.sets, exercise));
  const [previous] = bests.slice(-2);
  if (bests.length > 2 && previous.weight === last.weight && previous.reps < item.repMin && last.reps < item.repMin) {
    const before = bests.findLast((s) => s.weight !== last.weight);
    if (before && loadOf(before, exercise) < loadOf(last, exercise)) {
      const between = (weight) => compareSets({ weight, reps: 0 }, { ...last, reps: 0 }, exercise) < 0
        && compareSets({ weight, reps: 0 }, { ...before, reps: 0 }, exercise) > 0;
      const full = raised(before.weight, step, exercise);
      const half = Math.round((before.weight + last.weight) / 2 * 4) / 4;
      target.stuck = { back: before.weight, smaller: [full, half].find(between) ?? null };
    }
  }
  return target;
}

// Offene Frage zu einem Training. Entfällt, wenn die Steigerung in derselben Woche schon vorgemerkt ist.
export function pendingQuestion(past, session, item, options, exercise) {
  const ask = openQuestion(session, item, options, exercise);
  if (!ask) return null;
  const target = nextTarget({ sessions: past, item, exercise, options, today: session.date });
  return target.kind === 'same' && target.weight === ask.weight ? null : ask;
}

// Werte vom letzten Mal, umgerechnet auf das neue Gewicht. Leichtere Sätze bleiben, wie sie waren.
export const withWeight = (sets, weight, item, exercise) => {
  const best = bestSet(sets, exercise);
  return sets.map((s) => (s.weight === best.weight && weight !== s.weight ? { ...s, weight, reps: item.repMin } : s));
};

// Kam die Übung in einem Training doppelt vor, zählt möglichst derselbe Eintrag.
const itemIdIn = (session, item) => (session.sets.some((s) => s.itemId === item.id) ? item.id : session.sets.at(-1).itemId);

// Sätze der letzten Einheit, passend zum Bereich.
export function lastSets(sessions, item) {
  const session = sessionsFor(sessions, item).at(-1);
  if (!session) return [];
  const wanted = itemIdIn(session, item);
  return session.sets.filter((s) => s.itemId === wanted);
}

// ---- Rekorde ----

// Geht alle Sätze der Reihe nach durch. Liefert den heutigen Rekord und zu jedem Rekordsatz seine Art.
export function findRecords(sessions, exercise, options = DEFAULT_OPTIONS) {
  const counts = (set) => set.reps >= (hasSteps(set, exercise) || isAssisted(exercise) ? options.recordReps : 1);
  const list = []; // { set, date, workoutId, kind: 'start' | 'weight' | 'reps' }
  let top = null;
  for (const session of sessions) {
    const add = (set, kind) => { top = set; list.push({ set, kind, date: session.date, workoutId: session.workoutId }); };
    const valid = session.sets.filter(counts);
    if (!top) {
      const start = bestSet(valid, exercise);
      if (start) add(start, 'start');
      continue;
    }
    for (const set of valid) {
      const more = loadOf(set, exercise) - loadOf(top, exercise);
      if (more > 0) add(set, 'weight');
      else if (more === 0 && set.reps > top.reps) add(set, 'reps');
    }
  }
  return { list, best: list.at(-1) ?? null, kindOf: new Map(list.map((r) => [r.set.id, r.kind])) };
}

// Der beste Rekord eines Trainings für die Zusammenfassung. Ein Gewichtsrekord bleibt einer, auch wenn danach
// beim selben Gewicht noch mehr Wiederholungen dazukamen.
export function recordIn(records, workoutId) {
  const own = records.list.filter((r) => r.workoutId === workoutId && r.kind !== 'start');
  if (!own.length) return null;
  return { ...own.at(-1), kind: own.some((r) => r.kind === 'weight') ? 'weight' : 'reps' };
}

// In wie vielen Übungen ein Training Rekorde brachte: workoutId → Anzahl. all: Übungs-ID → Trainings.
export function countRecords(all, exercises, options) {
  const counts = new Map();
  for (const [id, sessions] of all) {
    const own = findRecords(sessions, exercises.get(id), options).list.filter((r) => r.kind !== 'start');
    for (const workoutId of new Set(own.map((r) => r.workoutId))) counts.set(workoutId, (counts.get(workoutId) ?? 0) + 1);
  }
  return counts;
}

// ---- Kurve ----

export const PERIODS = [['4w', '4 Wo.', 28, '4 Wochen'], ['3m', '3 Mon.', 92, '3 Monate'], ['1j', '1 Jahr', 365, '1 Jahr'], ['alles', 'Alles', Infinity, 'Alles']];

// Zwei bis vier runde Werte für die Linien hinter der Kurve.
export function ticks(low, high, axis) {
  for (const step of axis === 'reps' ? [1, 2, 5, 10, 20, 50, 100] : [2.5, 5, 10, 20, 50, 100, 200]) {
    const list = [];
    for (let value = Math.ceil(low / step) * step; value <= high; value += step) list.push(value + 0);
    if (list.length < 2) break;
    if (list.length <= 4) return list;
  }
  return low === high ? [low] : [low, high];
}

// axis 'weight': Treppe aus Gewichten. axis 'reps': ohne Gewicht zählen Wiederholungen oder Sekunden.
export function curve(sessions, exercise, { period = 'alles', today, options = DEFAULT_OPTIONS } = {}) {
  const records = findRecords(sessions, exercise, options);
  const bests = sessions.map((s) => bestSet(s.sets, exercise));
  const axis = isHold(exercise) || (exercise?.type === 'bodyweight' && bests.every((s) => !s.weight)) ? 'reps' : 'weight';
  const days = PERIODS.find(([id]) => id === period)[2];
  const from = days === Infinity ? '' : addDays(today, -days);
  const points = sessions.map((session, i) => {
    const best = bests[i];
    const change = i && axis === 'weight' ? round(loadOf(best, exercise) - loadOf(bests[i - 1], exercise)) : 0;
    return {
      session, best, date: session.date, value: axis === 'reps' ? best.reps : loadOf(best, exercise),
      raised: change > 0, changed: !i || change !== 0, record: recordIn(records, session.workoutId)?.kind ?? null,
    };
  }).filter((p) => p.date >= from);
  return { axis, points };
}

// Kleine Kurve im Trainingstag: die letzten drei Monate. null, wenn es dafür zu wenige Trainings gibt.
export function trend(sessions, exercise, today) {
  const { axis, points } = curve(sessions, exercise, { period: '3m', today });
  if (points.length < 2) return null;
  const values = points.map((p) => p.value);
  return { axis, values, gain: round(values.at(-1) - values[0]) };
}
