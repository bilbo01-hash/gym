// Coach: rechnet Pläne durch und sucht Verbesserungen. Kennt weder Datenbank noch Oberfläche und ändert nie etwas selbst.
// Regeln und Grenzwerte stehen in coach-rules.js.
import {
  AREAS, isCompound, LESS_COMMON, LIMITS, movementOf, MOVEMENTS, ON_REQUEST, OTHER_AREAS, PROBLEMS, PULL, PUSH, REGIONS, SHARE, statusOf, SUGGESTIONS,
} from './coach-rules.js';
import { formatDuration, formatNumber, formatRange } from './format.js';

const EPS = 1e-6;
const half = (n) => Math.round(n * 2) / 2;
const sum = (list, value) => list.reduce((total, entry) => total + value(entry), 0);

export const formatSets = (n) => `${formatNumber(n)} ${n === 1 ? 'Satz' : 'Sätze'}`;
export const areaName = (id) => (AREAS[id] ?? OTHER_AREAS[id]).name;

// ---- Zählen ----

const areaOf = new Map(Object.entries({ ...AREAS, ...OTHER_AREAS }).flatMap(([id, a]) => a.muscles.map((m) => [m, id])));
const loads = new WeakMap();

// Anteil je Muskelgruppe für einen Satz, z. B. { ruecken: 1, bizeps: 0.5 }
export function loadOf(exercise) {
  if (!exercise) return {};
  let load = loads.get(exercise);
  if (!load) {
    load = {};
    for (const [part, share] of Object.entries(SHARE)) {
      for (const muscle of exercise[part] ?? []) {
        const area = areaOf.get(muscle);
        if (area) load[area] = Math.max(load[area] ?? 0, share);
      }
    }
    loads.set(exercise, load);
  }
  return load;
}

// Zählt Sätze pro Muskelgruppe. entries: Liste aus { exerciseId, sets }.
// Bewusst unabhängig vom Plan, damit später auch echte Trainings so ausgewertet werden können.
export function countSets(entries, exercises) {
  const total = {};
  for (const { exerciseId, sets } of entries) {
    for (const [area, share] of Object.entries(loadOf(exercises.get(exerciseId)))) total[area] = (total[area] ?? 0) + sets * share;
  }
  return total;
}

// Geschätzte Dauer in Minuten
export const minutesOf = (items) => Math.round(sum(items, (i) => i.sets * (LIMITS.secondsPerSet + i.restSec)) / 60);

// Nur Tage mit Übungen werden trainiert.
const usedDays = (plan) => plan.days.filter((day) => day.items.length);

// So oft pro Woche ist ein Tag im Schnitt dran. Die App geht die Tage im Kreis durch.
export const frequencyOf = (plan) => plan.sessionsPerWeek / Math.max(1, usedDays(plan).length);

const isPush = (exercise) => exercise?.primary.some((m) => PUSH.includes(m)) ?? false;
const isPull = (exercise) => exercise?.primary.some((m) => PULL.includes(m)) ?? false;

const hasNoMuscles = (exercise) => !exercise?.primary?.length && !exercise?.secondary?.length;

// Körperhälften, die eine Übung hauptsächlich trainiert: [], ['oben'], ['unten'] oder beide
const regionsOf = (exercise) => Object.keys(REGIONS).filter((r) => REGIONS[r].some((area) => loadOf(exercise)[area] === 1));

// Passt eine Übung zum Thema des Tages? Gemischte und kurze Tage nehmen alles auf.
export function suitsDay(exercise, day, exercises) {
  if (day.items.length < SUGGESTIONS.themedDayFrom) return true;
  const theme = new Set(day.items.flatMap((i) => regionsOf(exercises.get(i.exerciseId))));
  return theme.size !== 1 || regionsOf(exercise).every((r) => theme.has(r));
}

// ---- Prüfen ----

const weekdaysOf = (day) => (Array.isArray(day.weekdays) ? day.weekdays : []);
const follows = (a, b) => weekdaysOf(a).some((w) => weekdaysOf(b).includes((w % 7) + 1));

export function analyse(plan, exercises, wishes) {
  const frequency = frequencyOf(plan);
  const days = usedDays(plan).map((day) => ({
    id: day.id, name: day.name, day, minutes: minutesOf(day.items), areas: countSets(day.items, exercises),
  }));
  const week = (id) => half(sum(days, (d) => d.areas[id] ?? 0) * frequency);
  const areas = Object.fromEntries(Object.keys(AREAS).map((id) => {
    const sets = week(id);
    return [id, { sets, status: statusOf(sets) }];
  }));
  const other = Object.fromEntries(Object.keys(OTHER_AREAS).map((id) => [id, { sets: week(id) }]));
  const items = days.flatMap((d) => d.day.items);
  const setsWhere = (check) => half(sum(items, (i) => (check(exercises.get(i.exerciseId)) ? i.sets : 0)) * frequency);
  const push = setsWhere(isPush);
  const pull = setsWhere(isPull);
  const missing = [...new Set(items.map((i) => i.exerciseId))]
    .filter((id) => exercises.has(id) && hasNoMuscles(exercises.get(id)));

  const problems = [];
  const add = (key, kind, severity, data) => problems.push({
    key, kind, rank: PROBLEMS[kind].rank, score: PROBLEMS[kind].weight * (0.5 + 0.5 * severity), ...data,
  });

  for (const [area, { sets, status }] of Object.entries(areas)) {
    const focus = wishes.focus.includes(area);
    const minor = wishes.minor.includes(area);
    if (status === 'wenig') {
      add(`muskel:${area}`, focus ? 'schwerpunkt_wenig' : minor ? 'unwichtig_wenig' : 'muskel_wenig', (LIMITS.weekGood - sets) / LIMITS.weekGood, { area, sets });
    } else if (status === 'knapp' && !minor) {
      add(`muskel:${area}`, focus ? 'schwerpunkt_knapp' : 'muskel_knapp', (LIMITS.weekGood - sets) / (LIMITS.weekGood - LIMITS.weekLow), { area, sets });
    } else if (status === 'viel') {
      add(`woche:${area}`, 'zu_viel', (sets - LIMITS.weekHigh) / LIMITS.weekGood, { area, sets });
    }
  }
  for (const { id: dayId, minutes, day, areas: load } of days) {
    if (minutes > wishes.maxMinutes) {
      add(`dauer:${dayId}`, 'dauer', (minutes - wishes.maxMinutes) / 30, { dayId, minutes });
    }
    for (const area of Object.keys(AREAS)) {
      if (load[area] > LIMITS.dayHigh) {
        add(`tag:${dayId}:${area}`, 'zu_viel', (load[area] - LIMITS.dayHigh) / LIMITS.dayHigh, { dayId, area, sets: load[area] });
      }
    }
    const kinds = new Map();
    for (const item of day.items) {
      const id = movementOf(item.exerciseId);
      kinds.set(id, [...(kinds.get(id) ?? []), item]);
    }
    for (const [id, same] of kinds) {
      if (same.length > 1) add(`gleich:${dayId}:${id}`, 'gleiche_uebung', (same.length - 1) / 3, { dayId, movement: id, itemIds: same.map((i) => i.id) });
    }
  }
  const [most, least, limit] = pull > push ? [pull, push, LIMITS.pullOverPush] : [push, pull, LIMITS.pushOverPull];
  if (most >= LIMITS.ratioFrom && most > least * limit) {
    add('verhaeltnis', 'verhaeltnis', (most - least * limit) / most, { weak: pull > push ? 'push' : 'pull', push, pull });
  }
  days.forEach((a, i) => days.slice(i).forEach((b) => {
    if (!follows(a.day, b.day) && !follows(b.day, a.day)) return;
    const both = Object.keys(AREAS).filter((id) => Math.min(a.areas[id] ?? 0, b.areas[id] ?? 0) >= LIMITS.consecutiveSets);
    if (both.length) add(`folge:${a.id}:${b.id}`, 'tage_hintereinander', both.length / 6, { dayIds: [a.id, b.id], areas: both });
  }));

  problems.sort((a, b) => a.rank - b.rank || b.score - a.score);
  return {
    frequency, days, areas, other, push, pull, problems, total: sum(problems, (p) => p.score),
    missing: missing.filter((id) => !wishes.uncounted.includes(id)),
    uncounted: missing.filter((id) => wishes.uncounted.includes(id)),
  };
}

// Solange Muskelangaben fehlen, wären Aussagen wie „zu wenig“ geraten.
const NEEDS_ALL_MUSCLES = ['schwerpunkt_wenig', 'muskel_wenig', 'unwichtig_wenig', 'schwerpunkt_knapp', 'muskel_knapp', 'verhaeltnis'];

// ignored: { Schlüssel: Punktzahl }. Ein ignorierter Hinweis kommt wieder, wenn das Problem größer wird.
export function hintsOf(result, ignored = {}) {
  const usable = result.problems.filter((p) => !result.missing.length || !NEEDS_ALL_MUSCLES.includes(p.kind));
  const isIgnored = (p) => p.score <= (ignored[p.key] ?? -1) + EPS;
  return { open: usable.filter((p) => !isIgnored(p)), ignored: usable.filter(isIgnored) };
}

// ---- Vorschläge ----

// Neue Übungen tragen diese Kennung, bis sie gespeichert werden.
export const NEW_ITEM = 'neu';

// Arten: sets { itemId, sets }, add { item, index }, swap { itemId, exerciseId }, remove { itemId }
export function applyChange(plan, change) {
  const edit = (items) => {
    if (change.type === 'add') return [...items.slice(0, change.index), change.item, ...items.slice(change.index)];
    if (change.type === 'remove') return items.filter((i) => i.id !== change.itemId);
    const update = change.type === 'sets' ? { sets: change.sets } : { exerciseId: change.exerciseId };
    return items.map((i) => (i.id === change.itemId ? { ...i, ...update } : i));
  };
  return { ...plan, days: plan.days.map((d) => (d.id === change.dayId ? { ...d, items: edit(d.items) } : d)) };
}

// Übungen, die der Coach vorschlagen darf. Seltene nur, wenn sie Favorit sind.
export const usable = (exercises, wishes) => [...exercises.values()].filter((e) =>
  e.type !== 'hold' && (e.favorite || !ON_REQUEST.has(e.id)) && e.primary.length && !e.archived && !wishes.excluded.includes(e.id) && wishes.equipment.includes(e.equipment));

function changesFor(problem, plan, exercises, wishes, result) {
  const pool = usable(exercises, wishes);
  const loadIn = (area) => (exerciseId) => loadOf(exercises.get(exerciseId))[area] ?? 0;
  const inPlan = new Set(plan.days.flatMap((d) => d.items.map((i) => i.exerciseId)));
  const { cost, minSets, maxSets } = SUGGESTIONS;
  const changes = [];
  const push = (price, change) => {
    const added = change.exerciseId ?? change.item?.exerciseId;
    const favorite = exercises.get(added)?.favorite;
    const taste = favorite ? cost.favorite : LESS_COMMON.has(added) ? cost.lessCommon : 0;
    changes.push({ ...change, cost: price + (change.repeats ? cost.repeated : 0) + taste });
  };
  // Nie eine fast gleiche Übung am selben Tag und nichts, was nicht zum Tag passt
  const fits = (day, exercise, without) => suitsDay(exercise, day, exercises)
    && day.items.every((i) => i === without || movementOf(i.exerciseId) !== movementOf(exercise.id));

  const more = (day, item) => {
    for (let sets = item.sets + 1; sets <= maxSets; sets++) push(cost.sets * (sets - item.sets), { type: 'sets', dayId: day.id, itemId: item.id, sets });
  };
  const fewer = (day, item) => {
    for (let sets = item.sets - 1; sets >= minSets; sets--) push(cost.sets * (item.sets - sets), { type: 'sets', dayId: day.id, itemId: item.id, sets });
  };
  const remove = (day, item) => push(cost.remove, { type: 'remove', dayId: day.id, itemId: item.id });
  const swap = (day, item, candidates) => {
    for (const e of candidates) {
      if (e.id !== item.exerciseId && fits(day, e, item)) {
        push(cost.swap, { type: 'swap', dayId: day.id, itemId: item.id, exerciseId: e.id, repeats: inPlan.has(e.id) });
      }
    }
  };
  const addNew = (candidates) => {
    for (const day of plan.days) {
      for (const e of candidates) {
        if (!fits(day, e)) continue;
        // Große Übungen kommen vor die erste kleine, kleine ans Ende.
        const firstSmall = day.items.findIndex((i) => !isCompound(i.exerciseId));
        const index = isCompound(e.id) && firstSmall >= 0 ? firstSmall : day.items.length;
        for (let sets = Math.min(wishes.sets, maxSets); sets >= minSets; sets--) {
          const item = { id: NEW_ITEM, exerciseId: e.id, sets, repMin: wishes.repMin, repMax: wishes.repMax, restSec: wishes.restSec };
          push(cost.add, { type: 'add', dayId: day.id, index, item, repeats: inPlan.has(e.id) });
        }
      }
    }
  };
  const each = (work, dayIds = plan.days.map((d) => d.id)) => {
    for (const day of plan.days) if (dayIds.includes(day.id)) for (const item of day.items) work(day, item);
  };
  // Übungen für Muskeln, die noch Sätze vertragen
  const useful = () => pool.filter((e) => Object.entries(loadOf(e)).some(([id, share]) => share === 1 && ['wenig', 'knapp'].includes(result.areas[id]?.status)));

  switch (problem.kind) {
    case 'dauer':
      each((day, item) => { fewer(day, item); remove(day, item); }, [problem.dayId]);
      break;
    case 'zu_viel': {
      const load = loadIn(problem.area);
      const others = useful().filter((e) => load(e.id) < 1);
      each((day, item) => {
        if (!load(item.exerciseId)) return;
        fewer(day, item);
        remove(day, item);
        swap(day, item, others);
      }, problem.dayId && [problem.dayId]);
      break;
    }
    case 'verhaeltnis': {
      const [weak, strong] = problem.weak === 'pull' ? [isPull, isPush] : [isPush, isPull];
      const candidates = pool.filter((e) => weak(e) && !strong(e));
      addNew(candidates);
      each((day, item) => {
        const exercise = exercises.get(item.exerciseId);
        if (weak(exercise)) more(day, item);
        if (strong(exercise)) { fewer(day, item); remove(day, item); swap(day, item, candidates); }
      });
      break;
    }
    case 'gleiche_uebung':
      each((day, item) => {
        if (!problem.itemIds.includes(item.id)) return;
        const own = loadOf(exercises.get(item.exerciseId));
        remove(day, item);
        swap(day, item, pool.filter((e) => Object.entries(loadOf(e)).some(([id, share]) => share === 1 && own[id] === 1)));
      }, [problem.dayId]);
      break;
    case 'tage_hintereinander':
      each((day, item) => {
        const load = loadOf(exercises.get(item.exerciseId));
        if (!problem.areas.some((id) => load[id])) return;
        fewer(day, item);
        remove(day, item);
        swap(day, item, useful());
      }, problem.dayIds);
      break;
    default: { // zu wenig Sätze für einen Muskel
      const load = loadIn(problem.area);
      const candidates = pool.filter((e) => load(e.id) === 1);
      addNew(candidates);
      each((day, item) => {
        if (load(item.exerciseId)) more(day, item);
        if (load(item.exerciseId) < 1) swap(day, item, candidates);
      });
    }
  }
  return changes;
}

// Punktgewinn eines Vorschlags oder null, wenn er nicht hilft oder an anderer Stelle mehr schadet.
export function gainOf(problem, before, after) {
  const old = new Map(before.problems.map((p) => [p.key, p.score]));
  const left = after.problems.find((p) => p.key === problem.key);
  if (left && left.score >= problem.score - EPS) return null;
  const guarded = Math.max(problem.rank, SUGGESTIONS.protectedRank);
  if (after.problems.some((p) => p.rank <= guarded && p.score > (old.get(p.key) ?? 0) + EPS)) return null;
  const gain = before.total - after.total;
  return gain > EPS ? gain : null;
}

// Rechnet alle passenden Änderungen komplett durch und liefert die beste oder null.
export function suggest(problem, plan, exercises, wishes, before = analyse(plan, exercises, wishes)) {
  let best = null;
  for (const change of changesFor(problem, plan, exercises, wishes, before)) {
    const next = applyChange(plan, change);
    const after = analyse(next, exercises, wishes);
    const gain = gainOf(problem, before, after);
    const value = gain === null ? null : gain - change.cost;
    if (value !== null && (!best || value > best.value + EPS)) best = { change, plan: next, after, value };
  }
  return best;
}

// Was sich zwischen zwei Prüfungen ändert, für die Vorschau vor dem Übernehmen.
export function compare(before, after) {
  const changed = (ids, pick) => ids
    .map((id) => ({ id, from: pick(before, id), to: pick(after, id) }))
    .filter(({ from, to }) => from.sets !== to.sets);
  const minutes = (result, id) => result.days.find((d) => d.id === id)?.minutes ?? 0;
  const days = [...new Map([...before.days, ...after.days].map((d) => [d.id, d.name]))]
    .map(([id, name]) => ({ id, name, from: minutes(before, id), to: minutes(after, id) }));
  return {
    areas: [...changed(Object.keys(AREAS), (r, id) => r.areas[id]), ...changed(Object.keys(OTHER_AREAS), (r, id) => r.other[id])],
    days: days.filter((d) => d.from !== d.to),
  };
}

// ---- Erklären ----

// Welche Übungen zu einer Muskelgruppe beitragen
export function sourcesOf(area, result, exercises) {
  return result.days.flatMap((d) => d.day.items
    .map((i) => ({ name: exercises.get(i.exerciseId)?.name, day: d.name, sets: i.sets, share: loadOf(exercises.get(i.exerciseId))[area] ?? 0 }))
    .filter((s) => s.share));
}

export function describeChange(change, plan, exercises) {
  const day = plan.days.find((d) => d.id === change.dayId);
  const item = day.items.find((i) => i.id === change.itemId);
  const name = (id) => exercises.get(id)?.name ?? 'Unbekannte Übung';
  switch (change.type) {
    case 'add': return `${name(change.item.exerciseId)} in „${day.name}“ ergänzen: ${change.item.sets}\u00a0×\u00a0${formatRange(change.item).replace('–', '\u2060–\u2060')}`;
    case 'remove': return `${name(item.exerciseId)} aus „${day.name}“ streichen`;
    case 'swap': return `${name(item.exerciseId)} in „${day.name}“ gegen ${name(change.exerciseId)} tauschen`;
    default: return `${name(item.exerciseId)} in „${day.name}“: ${change.sets} statt ${formatSets(item.sets)}`;
  }
}

const and = (names) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} und ${names.at(-1)}` : names[0]);

// Titel, Begründung und ein Kompromiss für den Fall, dass es keinen sauberen Vorschlag gibt.
export function describeProblem(problem, result, wishes) {
  const { weekLow, weekGood, weekHigh, dayHigh } = LIMITS;
  const day = result.days.find((d) => d.id === (problem.dayId ?? problem.dayIds?.[0]));
  const area = problem.area && areaName(problem.area);
  const range = `Als Orientierung gelten ${weekGood} bis ${weekHigh}.`;
  const amount = problem.sets ? formatSets(problem.sets) : 'Keine Sätze';
  switch (problem.kind) {
    case 'dauer': {
      const sets = sum(day.day.items, (i) => i.sets);
      const shortest = Math.min(...day.day.items.map((i) => i.restSec));
      const shorter = Math.ceil((problem.minutes - wishes.maxMinutes) * 60 / sets / 5) * 5;
      return {
        title: `„${day.name}“ dauert zu lang`,
        reason: `Etwa ${problem.minutes} min bei ${day.day.items.length} Übungen, gewünscht sind höchstens ${wishes.maxMinutes} min.`,
        compromise: shortest - shorter >= 60
          ? `Kompromiss: Mache jede Pause etwa ${formatDuration(shorter)} min kürzer oder verteile die Übungen auf einen weiteren Tag.`
          : 'Kompromiss: Verteile die Übungen auf einen weiteren Tag oder plane mehr Zeit ein.',
      };
    }
    case 'zu_viel':
      return problem.dayId
        ? {
          title: `${area}: viel an einem Tag`,
          reason: `${formatSets(problem.sets)} in „${day.name}“. Mehr als etwa ${dayHigh} für einen Muskel an einem Tag bringen oft weniger, als sie auf zwei Tage zu verteilen.`,
          compromise: 'Kompromiss: Lege eine dieser Übungen auf einen anderen Tag.',
        }
        : {
          title: `${area}: viele Sätze`,
          reason: `${formatSets(problem.sets)} pro Woche. Über ${weekHigh} bringen meist wenig zusätzlich und brauchen mehr Erholung.`,
          compromise: 'Kompromiss: Lass es so, wenn du dich gut erholst, sonst mache einzelne Sätze weniger.',
        };
    case 'verhaeltnis': {
      const less = problem.weak === 'pull' ? 'Ziehen' : 'Drücken';
      return {
        title: `Zu wenig ${less}`,
        reason: `${formatSets(problem.push)} Drücken und ${formatSets(problem.pull)} Ziehen pro Woche. Für die Schultern ist ein ausgewogenes Verhältnis günstig.`,
        compromise: `Kompromiss: Ersetze eine ${problem.weak === 'pull' ? 'Brust- oder Schulterübung durch eine Rückenübung' : 'Rückenübung durch eine Brust- oder Schulterübung'}.`,
      };
    }
    case 'gleiche_uebung': {
      const kind = MOVEMENTS[problem.movement]?.name;
      return {
        title: `Fast gleiche Übungen in „${day.name}“`,
        reason: kind
          ? `${problem.itemIds.length} Übungen derselben Art (${kind}). Eine andere Bewegung bringt mehr Abwechslung für die Muskeln.`
          : 'Dieselbe Übung steht mehrmals an diesem Tag.',
        compromise: 'Kompromiss: Lege eine davon auf einen anderen Tag.',
      };
    }
    case 'tage_hintereinander': {
      const second = result.days.find((d) => d.id === problem.dayIds[1]);
      return {
        title: 'Wenig Erholung zwischen zwei Tagen',
        reason: `„${day.name}“ und „${second.name}“ liegen direkt hintereinander und trainieren beide ${and(problem.areas.map(areaName))}.`,
        compromise: 'Kompromiss: Lass einen Tag Pause dazwischen oder lege einen Tag mit anderen Muskeln dazwischen.',
      };
    }
    case 'unwichtig_wenig':
      return {
        title: `${area}: eher wenig`,
        reason: `${amount} pro Woche. ${range} Weil dir das weniger wichtig ist, kannst du es so lassen.`,
        compromise: 'Einen guten Platz dafür gibt es in diesem Plan gerade nicht.',
      };
    default: {
      const few = problem.sets < weekLow;
      return {
        title: `${area}: ${few ? 'wenig Sätze' : 'etwas knapp'}`,
        reason: `${amount} pro Woche. ${range}${wishes.focus.includes(problem.area) ? ' Das ist einer deiner Schwerpunkte.' : ''}`,
        compromise: `Kompromiss: Dafür ist gerade kein Platz. Plane mehr als ${wishes.maxMinutes} min ein, mache kürzere Pausen oder nimm einen Tag dazu.`,
      };
    }
  }
}
