// Coach Teil B: baut aus Wünschen einen Planentwurf. Rechnet nur, speichert nichts und kennt keine Oberfläche.
// Gerüste und Punkte stehen in coach-rules.js, geprüft wird jeder Entwurf mit coach.js.
import { analyse, areaName, loadOf, minutesOf, usable } from './coach.js';
import { AREAS, BUILD, FRAMES, isCompound, LESS_COMMON, LIMITS, movementOf, MOVEMENTS, SUGGESTIONS } from './coach-rules.js';
import { formatDuration, plural } from './format.js';

const EPS = 1e-6;
const mainAreas = (exercise) => Object.entries(loadOf(exercise)).filter(([, share]) => share === 1).map(([area]) => area);
const orderIn = (exerciseId) => Math.max(0, MOVEMENTS[movementOf(exerciseId)]?.ids.indexOf(exerciseId) ?? 0);

const isDemanding = (e) => !e.favorite && BUILD.demanding.includes(e.id);

export const itemMinutes = (wishes) => (wishes.sets * (LIMITS.secondsPerSet + wishes.restSec)) / 60;

// So viele Übungen passen in die Höchstdauer.
export function slotsPerDay(wishes) {
  let slots = 0;
  while (slots < BUILD.maxExercises
    && minutesOf(Array.from({ length: slots + 1 }, () => wishes)) <= wishes.maxMinutes) slots++;
  return slots;
}

export function frameFor(wishes) {
  const days = Math.min(BUILD.maxDays, Math.max(BUILD.minDays, wishes.days));
  const legsMinor = BUILD.legs.filter((id) => wishes.minor.includes(id)).length >= BUILD.legsMinorFrom;
  return FRAMES[legsMinor ? 'legsMinor' : 'normal'][days];
}

// Jeder Tag ist einmal pro Woche dran.
const asPlan = (days) => ({ days, sessionsPerWeek: Math.max(1, days.filter((d) => d.items.length).length) });

// Je höher, desto besser: wenige und kleine Probleme, viele Sätze für wichtige Muskeln, Favoriten und Abwechslung.
function quality(days, exercises, wishes) {
  const plan = asPlan(days);
  const result = analyse(plan, exercises, wishes);
  let points = 0;
  for (const { key, score } of result.problems) if (!key.startsWith('muskel:')) points -= score;
  for (const [area, { sets }] of Object.entries(result.areas)) {
    const importance = wishes.focus.includes(area) ? 'focus' : wishes.minor.includes(area) ? 'minor' : 'normal';
    points += BUILD.value[importance] * Math.min(1, sets / BUILD.usefulSets);
    for (const [goal, cost] of BUILD.goals[importance]) points -= cost * Math.max(0, 1 - sets / goal);
  }
  const used = new Set();
  const movements = new Set();
  for (const { exerciseId, sets } of days.flatMap((d) => d.items)) {
    const { favorite } = exercises.get(exerciseId);
    if (favorite && !used.has(exerciseId)) points += BUILD.favorite;
    if (!favorite && LESS_COMMON.has(exerciseId)) points -= BUILD.lessCommonCost;
    if (isDemanding(exercises.get(exerciseId))) points -= BUILD.demandingCost;
    if (used.has(exerciseId)) points -= BUILD.repeated;
    else if (movements.has(movementOf(exerciseId))) points -= BUILD.sameMovement;
    points -= BUILD.missingSet * Math.max(0, wishes.sets - sets);
    points -= orderIn(exerciseId) / 100;
    used.add(exerciseId);
    movements.add(movementOf(exerciseId));
  }
  for (const { items } of days) points -= BUILD.shortDay * Math.max(0, 1 - minutesOf(items) / Math.max(1, wishes.minMinutes));
  return points;
}

// Große Übungen zuerst, danach kleine. Weniger wichtige Muskeln und Bauch ans Ende.
function sortItems(items, exercises, wishes) {
  const place = ({ exerciseId }) => {
    const areas = mainAreas(exercises.get(exerciseId));
    const late = areas.length > 0 && areas.every((a) => a === 'bauch' || wishes.minor.includes(a));
    return (isCompound(exerciseId) ? 0 : 2) + (late ? 1 : 0);
  };
  return [...items].sort((a, b) => place(a) - place(b));
}

// Baut den Entwurf einmal ohne und einmal mit anspruchsvollen Übungen und nimmt den besseren.
// quick: überspringt den letzten Durchgang, zum schnellen Vergleichen vieler Möglichkeiten.
export function buildDraft(wishes, exercises, { quick = false } = {}) {
  const pool = usable(exercises, wishes);
  const easy = pool.filter((e) => !isDemanding(e));
  const drafts = [easy, pool].map((some) => buildFrom(some, wishes, exercises, quick ? 0 : BUILD.retries));
  return drafts[1].points > drafts[0].points + EPS ? drafts[1] : drafts[0];
}

function buildFrom(pool, wishes, exercises, retries) {
  const frame = frameFor(wishes);
  const slots = slotsPerDay(wishes);
  const hasCoreDay = frame.days.some((d) => d.core);
  const newItem = (exercise, d, i, sets = wishes.sets) => ({
    id: `entwurf-${d}-${i}`, exerciseId: exercise.id, sets, repMin: wishes.repMin, repMax: wishes.repMax, restSec: wishes.restSec,
  });
  const allowed = frame.days.map((day) => {
    const areas = new Set([...day.areas, 'ruecken_unten', 'unterarme', ...(day.core || !hasCoreDay ? ['bauch'] : [])]);
    return pool.filter((e) => mainAreas(e).every((a) => areas.has(a)) && mainAreas(e).some((a) => a in AREAS));
  });
  const fits = (day, exercise, without) => day.items.every((i) => i === without || movementOf(i.exerciseId) !== movementOf(exercise.id));

  let days = frame.days.map((day, d) => ({ id: `entwurf-${d}`, name: day.name, items: [] }));
  const rate = (next) => quality(next, exercises, wishes);
  const withItems = (d, items) => days.map((day, i) => (i === d ? { ...day, items } : day));

  // 1. Große Übungen nach Gerüst. Dient eine nur weniger wichtigen Muskeln, kommt sie nach den anderen.
  // Favoriten zuerst, dann was in der Woche noch nicht vorkommt, dann die Reihenfolge aus MOVEMENTS.
  const fixed = new Set();
  const inWeek = (id) => days.some((day) => day.items.some((i) => i.exerciseId === id));
  const rank = (e) => (e.favorite ? 0 : 100) + (isDemanding(e) ? 20 : 0) + (inWeek(e.id) ? 10 : 0) + orderIn(e.id);
  const isMinor = ([movement]) => Number(mainAreas(exercises.get(MOVEMENTS[movement].ids[0])).every((a) => wishes.minor.includes(a)));
  frame.days.forEach((day, d) => {
    const big = [...day.big].sort((a, b) => isMinor(a) - isMinor(b)).slice(0, Math.ceil(slots * BUILD.bigShare));
    for (const slot of big) {
      const options = slot.map((movement) => allowed[d].filter((e) => movementOf(e.id) === movement && fits(days[d], e))).find((o) => o.length);
      if (!options) continue;
      const item = newItem(options.reduce((a, b) => (rank(b) < rank(a) ? b : a)), d, days[d].items.length);
      days = withItems(d, [...days[d].items, item]);
      fixed.add(item.id);
    }
  });

  // 2. Auffüllen: immer die Übung, die dem ganzen Plan am meisten bringt, bis die Zeit voll ist oder nichts mehr hilft.
  // Reicht die Zeit nicht für alle Sätze oder wäre es für einen Tag zu viel, dürfen es weniger Sätze sein.
  const counts = [];
  for (let sets = wishes.sets; sets >= Math.min(wishes.sets, SUGGESTIONS.minSets); sets--) counts.push(sets);
  let points = rate(days);
  let nextId = BUILD.maxExercises;
  const banned = (d, e, ban) => ban && ban.d === d && ban.exerciseId === e.id;
  const fill = (ban) => {
    for (;;) {
      let best = null;
      days.forEach((day, d) => {
        if (day.items.length >= BUILD.maxExercises) return;
        for (const sets of counts) {
          for (const e of allowed[d]) {
            if (banned(d, e, ban) || !fits(day, e)) continue;
            const items = [...day.items, newItem(e, d, nextId, sets)];
            if (minutesOf(items) > wishes.maxMinutes) break; // gilt für alle Übungen mit so vielen Sätzen
            const next = withItems(d, items);
            const value = rate(next);
            if (value > (best?.value ?? points) + EPS) best = { next, value };
          }
        }
      });
      if (!best) return;
      nextId++;
      days = best.next;
      points = best.value;
    }
  };

  // 3. Verbessern: jede kleinere Übung gegen jede erlaubte tauschen, solange der Plan dadurch besser wird.
  const improve = (ban) => {
    for (let round = 0; round < 40; round++) {
      let best = null;
      days.forEach((day, d) => day.items.forEach((item) => {
        if (fixed.has(item.id)) return;
        for (const e of allowed[d]) {
          if (e.id === item.exerciseId || banned(d, e, ban) || !fits(day, e, item)) continue;
          const next = withItems(d, day.items.map((i) => (i === item ? { ...i, exerciseId: e.id } : i)));
          const value = rate(next);
          if (value > (best?.value ?? points) + EPS) best = { next, value };
        }
      }));
      if (!best) return;
      days = best.next;
      points = best.value;
    }
  };
  fill();
  improve();

  // 4. Einzelne Tausche übersehen Verbesserungen, die zwei Schritte brauchen. Deshalb jede kleinere Übung einmal
  // herausnehmen, an diesem Tag verbieten und neu auffüllen. Behalten wird nur, was besser ist.
  for (let round = 0, better = true; better && round < retries; round++) {
    better = false;
    for (const { d, item } of days.flatMap((day, i) => day.items.map((it) => ({ d: i, item: it })))) {
      if (fixed.has(item.id) || !days[d].items.includes(item)) continue;
      const before = { days, points };
      const ban = { d, exerciseId: item.exerciseId };
      days = withItems(d, days[d].items.filter((i) => i !== item));
      points = rate(days);
      fill(ban);
      improve(ban);
      if (points > before.points + EPS) better = true;
      else ({ days, points } = before);
    }
  }

  days = days.map((day) => ({ ...day, items: sortItems(day.items, exercises, wishes) }));
  return { days, slots, points, reason: frame.reason, empty: days.filter((d) => !d.items.length).map((d) => d.name) };
}

// Der Entwurf als Plan, wie ihn die Prüfung erwartet. Leere Tage fallen weg.
export const draftPlan = (draft) => asPlan(draft.days.filter((d) => d.items.length));

// ---- Passen die Wünsche zusammen? ----

// Muskeln, die trotz Wunsch zu kurz kommen: Schwerpunkte unter dem Sollbereich, normale mit „wenig“.
function shortfalls(result, wishes) {
  return Object.entries(result.areas).filter(([id, { status }]) => (wishes.focus.includes(id)
    ? ['wenig', 'knapp'].includes(status)
    : !wishes.minor.includes(id) && status === 'wenig')).map(([id]) => id);
}

const listNames = (ids) => {
  const names = ids.map(areaName);
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} und ${names.at(-1)}` : names[0];
};

// Liefert { problems: [Text], compromises: [{ changes, label, effect }], notes: [Text] }
export function judge(draft, wishes, exercises, { compromises = true } = {}) {
  const plan = draftPlan(draft);
  const result = analyse(plan, exercises, wishes);
  const problems = [];
  const notes = [];
  const pool = usable(exercises, wishes);
  const without = Object.keys(AREAS).filter((area) => !pool.some((e) => loadOf(e)[area] === 1));
  const missing = shortfalls(result, wishes);
  const reachable = missing.filter((id) => !without.includes(id));
  const hasRoom = (d) => d.day.items.length < BUILD.maxExercises && d.minutes + itemMinutes(wishes) <= wishes.maxMinutes;
  const tooShort = draft.slots < BUILD.fewExercises;

  if (without.length) problems.push(`Mit deinen Geräten und Ausschlüssen gibt es keine Übung für ${listNames(without)}. Erlaube mehr Geräte oder weniger Ausschlüsse.`);
  if (draft.empty.length && draft.slots) problems.push(`Für ${draft.empty.map((n) => `„${n}“`).join(' und ')} gibt es keine passenden Übungen. ${draft.empty.length > 1 ? 'Diese Tage fehlen' : 'Dieser Tag fehlt'} im Entwurf.`);
  if (tooShort) {
    problems.push(`In ${wishes.maxMinutes} min ${draft.slots === 1 ? 'passt' : 'passen'} nur ${draft.slots ? plural(draft.slots, 'Übung', 'Übungen') : 'keine ganze Übung'} pro Tag: Eine Übung mit ${plural(wishes.sets, 'Satz', 'Sätzen')} und ${formatDuration(wishes.restSec)} min Pause dauert etwa ${Math.round(itemMinutes(wishes))} min.`);
  }
  if (reachable.length && draft.slots) {
    const reason = result.days.some(hasRoom)
      ? 'Mit den erlaubten Übungen geht nicht alles auf'
      : `${plural(draft.days.length, 'Tag', 'Tage')} mit höchstens ${wishes.maxMinutes} min reichen nicht für alles`;
    problems.push(`${reason}: ${listNames(reachable)} ${reachable.length > 1 ? 'kommen' : 'kommt'} zu kurz.`);
  }
  const short = result.days.filter((d) => d.minutes < wishes.minMinutes);
  if (short.length && draft.slots) {
    const full = !short.some(hasRoom);
    notes.push(`${short.map((d) => `„${d.name}“`).join(', ')} ${short.length > 1 ? 'sind' : 'ist'} kürzer als ${wishes.minMinutes} min, weil ${full
      ? draft.slots >= BUILD.maxExercises ? `mehr als ${BUILD.maxExercises} Übungen an einem Tag kaum sinnvoll sind` : 'eine weitere Übung die Höchstdauer überschreiten würde'
      : 'weitere Übungen dem Plan nichts mehr bringen'}.`);
  }
  return { problems, notes, compromises: compromises && (tooShort || reachable.length) ? compromisesFor(wishes, exercises, reachable) : [] };
}

function compromisesFor(wishes, exercises, missing) {
  const options = [
    ...BUILD.shorterRests.filter((s) => s < wishes.restSec).map((restSec) =>
      ({ changes: { restSec }, label: `${formatDuration(restSec)} min Pause statt ${formatDuration(wishes.restSec)}` })),
    ...BUILD.extraMinutes.map((extra) =>
      ({ changes: { maxMinutes: wishes.maxMinutes + extra }, label: `Bis ${wishes.maxMinutes + extra} min statt ${wishes.maxMinutes} min pro Tag` })),
    ...(wishes.days < BUILD.maxDays ? [{ changes: { days: wishes.days + 1 }, label: `${wishes.days + 1} Tage statt ${wishes.days} pro Woche` }] : []),
    ...(wishes.sets > BUILD.fewerSets ? [{ changes: { sets: BUILD.fewerSets }, label: `${BUILD.fewerSets} Sätze pro Übung statt ${wishes.sets}` }] : []),
  ];
  const tryOut = (option, quick) => {
    const next = { ...wishes, ...option.changes };
    const draft = buildDraft(next, exercises, { quick });
    const result = analyse(draftPlan(draft), exercises, next);
    return { ...option, slots: draft.slots, left: shortfalls(result, next), total: result.total };
  };
  const rated = options.map((option, order) => ({ ...tryOut(option, true), order, kind: Object.keys(option.changes)[0] }))
    .filter((o) => o.slots >= BUILD.fewExercises && (o.left.length < missing.length || !missing.length));
  // Je Art nur der kleinste Schritt, der am meisten löst
  const best = new Map();
  for (const o of rated) if (!best.has(o.kind) || o.left.length < best.get(o.kind).left.length) best.set(o.kind, o);
  return [...best.values()]
    .sort((a, b) => a.left.length - b.left.length || a.total - b.total || a.order - b.order)
    .slice(0, BUILD.compromises)
    .map((option) => tryOut(option, false)) // genau der Entwurf, den es beim Antippen gibt
    .map(({ changes, label, slots, left }) => ({
      changes, label,
      effect: `Dann ${slots === 1 ? 'passt' : 'passen'} ${plural(slots, 'Übung', 'Übungen')} in einen Tag. ${left.length ? `Zu kurz ${left.length > 1 ? 'kommen' : 'kommt'} nur noch ${listNames(left)}.` : 'Nichts Wichtiges kommt mehr zu kurz.'}`,
    }));
}

// ---- Tauschen ----

// Ähnliche Übungen für einen Platz: gleiche Bewegungsart zuerst, dann gleiche Hauptmuskeln. Favoriten jeweils vorne.
export function similarTo(itemId, draft, exercises, wishes) {
  const day = draft.days.find((d) => d.items.some((i) => i.id === itemId));
  const item = day.items.find((i) => i.id === itemId);
  const own = mainAreas(exercises.get(item.exerciseId));
  const score = (e) => (movementOf(e.id) === movementOf(item.exerciseId) ? 100 : 0)
    + 10 * mainAreas(e).filter((a) => own.includes(a)).length + (e.favorite ? 5 : 0) - orderIn(e.id) / 100;
  return usable(exercises, wishes)
    .filter((e) => e.id !== item.exerciseId && mainAreas(e).some((a) => own.includes(a))
      && day.items.every((i) => i === item || movementOf(i.exerciseId) !== movementOf(e.id)))
    .sort((a, b) => score(b) - score(a));
}

export const swapInDraft = (draft, itemId, exerciseId) => ({
  ...draft, days: draft.days.map((d) => ({ ...d, items: d.items.map((i) => (i.id === itemId ? { ...i, exerciseId } : i)) })),
});

