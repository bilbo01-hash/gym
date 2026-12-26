// Übersicht „Fortschritt“, Kurve und Rekorde einer Übung, dazu Texte und Bausteine für Training und Verlauf.
import { dayTime, formatDate, formatDay, formatLoad, formatLongDay, formatMonth, formatMonthName, formatNumber, formatRange, formatReps, formatSet, isAssisted, isBodyweight, isHold, plural } from '../format.js';
import { curve, findRecords, nextTarget, notedRaise, pendingQuestion, PERIODS, recordIn, sessionsFor, trend } from '../progress.js';
import { answerClean, getOptions, loadSessions, sessionsOf } from '../progress-store.js';
import { mondayOf } from '../streak.js';
import { exerciseMap, getExercise, localDate } from '../store.js';
import { button, card, chips, emptyState, h, header, icon, row, safely, toast } from '../ui.js';
import { withTechnique } from './technique.js';

// ---- Texte ----

const reps = (n) => plural(n, 'Wiederholung', 'Wiederholungen');

// Das Ziel vor der Übung, z. B. „Heute 60 kg × 8, letztes Mal 7“.
export function targetText(target, item, exercise) {
  const load = target.weight === undefined ? '' : formatLoad(target.weight, exercise);
  const amount = (n) => (isHold(exercise) ? `${n} s` : String(n));
  switch (target.kind) {
    case 'first':
      if (isHold(exercise) || isBodyweight(exercise)) return `Erstes Mal: Ziel ${formatRange(item, exercise)}${isHold(exercise) ? '' : ' Wdh.'}`;
      return `Erstes Mal: Wähle ${isAssisted(exercise) ? 'so viel Hilfe' : 'ein Gewicht'} für etwa ${target.reps} Wdh.`;
    case 'raise': return `Neue Stufe: ${load}, etwa ${target.reps} Wdh.`;
    case 'same': return `Diese Woche ${load}, ab Montag ${formatLoad(target.next.weight, exercise)}`;
    default: {
      const today = formatSet({ weight: target.weight, reps: target.reps }, exercise);
      return `Heute ${today}${target.kind === 'clean' ? ' sauber' : ''}, letztes Mal ${amount(target.last.reps)}`;
    }
  }
}

export const noteText = (raise, exercise, today = localDate()) =>
  `${mondayOf(today) >= raise.validFrom ? 'jetzt' : 'ab Montag'} ${formatLoad(raise.weight, exercise)}`;

const RECORDS = { start: 'Startwert', weight: 'Gewichtsrekord', reps: 'Wiederholungsrekord' };
export const recordName = (kind, exercise) =>
  (kind === 'reps' && isHold(exercise) ? 'Zeitrekord' : kind === 'weight' && isAssisted(exercise) ? 'Rekord mit weniger Hilfe' : RECORDS[kind]);

// Wiederholungsbereich, der zuletzt für diese Übung galt.
const lastItem = (session) => {
  const set = session.sets.at(-1);
  return { id: set.itemId, repMin: set.targetRepMin, repMax: set.targetRepMax, sets: session.planned[set.itemId] };
};

const since = (date, today) => (date.slice(0, 7) === today.slice(0, 7) ? formatDay(dayTime(date))
  : date.slice(0, 4) === today.slice(0, 4) ? formatMonthName(dayTime(date)) : formatMonth(dayTime(date)));

function nextStepText(sessions, exercise, options, today) {
  const item = lastItem(sessions.at(-1));
  const target = nextTarget({ sessions, item, exercise, options, today });
  if (target.kind === 'raise') return `nächste Stufe: ${formatLoad(target.weight, exercise)}`;
  if (target.kind === 'same') return `ab Montag ${formatLoad(target.next.weight, exercise)}`;
  const stepless = isHold(exercise) || ((isBodyweight(exercise) || isAssisted(exercise)) && !target.weight);
  if (stepless) return `nächstes Ziel: ${formatReps(target.reps, exercise)}`;
  if (options.raiseWhen === 'all') return `nächste Stufe, sobald alle Sätze sauber ${item.repMax} schaffen`;
  if (target.kind === 'clean') return `${item.repMax} sauber schaffen für die nächste Stufe`;
  return `noch ${reps(item.repMax - target.last.reps)} bis zur nächsten Stufe`;
}

// Kurzer Satz über der Kurve. Rückgänge werden nie genannt, dann steht dort einfach der jetzige Stand.
export function progressText(sessions, exercise, options, { period, today }) {
  const { axis, points } = curve(sessions, exercise, { period, today, options });
  if (!points.length) return 'In diesem Zeitraum gibt es kein Training.';
  const [first, last] = [points[0], points.at(-1)];
  const gain = Math.round((last.value - first.value) * 100) / 100;
  const amount = axis === 'weight' ? (isAssisted(exercise) ? `${formatNumber(gain)} kg weniger Hilfe` : `+${formatNumber(gain)} kg`)
    : isHold(exercise) ? `+${gain} s` : `+${reps(gain)}`;
  const start = gain > 0 ? `${amount} seit ${since(first.date, today)}`
    : (axis === 'weight' && formatLoad(last.best.weight, exercise)) || formatReps(last.best.reps, exercise);
  return `${start}, ${nextStepText(sessions, exercise, options, today)}`;
}

// ---- Frage „Saubere Ausführung?“ ----

export function cleanQuestion(set, exercise, { text = 'Saubere Ausführung?', after }) {
  const answer = (clean) => safely(async () => { await answerClean(set.id, clean); await after(clean); });
  return h('div', { class: 'clean-question', role: 'group', 'aria-label': `${formatSet(set, exercise)}: ${text}` },
    h('p', {}, h('strong', {}, formatSet(set, exercise)), h('span', {}, text)),
    button('Ja', answer(true), 'primary small'),
    button('Nein', answer(false), 'secondary small'));
}

// ---- Zusammenfassung eines Trainings ----

// all: alle Trainings je Übung aus loadSessions. Liefert null, wenn es nichts zu melden gibt.
export function workoutSummary(workout, exercises, all, options, redraw) {
  const lines = [];
  const questions = [];
  const seen = new Set();
  for (const item of workout.items) {
    const exercise = exercises.get(item.exerciseId);
    const sessions = all.get(item.exerciseId) ?? [];
    const session = sessions.find((s) => s.workoutId === workout.id);
    if (!exercise || !session) continue;
    if (!seen.has(exercise.id)) {
      const record = recordIn(findRecords(sessions, exercise, options), workout.id);
      if (record) {
        lines.push(h('li', {}, h('span', { class: 'record-star', 'aria-hidden': 'true' }, '★'),
          h('span', {}, h('strong', {}, `${item.name}: ${formatSet(record.set, exercise)}`), h('span', { class: 'muted' }, recordName(record.kind, exercise)))));
      }
    }
    seen.add(exercise.id);
    const own = { ...session, sets: session.sets.filter((s) => s.itemId === item.id) };
    if (!own.sets.length) continue;
    const raise = notedRaise(own, item, options, exercise);
    const latest = sessionsFor(sessions.filter((s) => s.done), item).at(-1)?.workoutId === workout.id;
    if (raise) {
      lines.push(h('li', {}, h('span', { class: 'raise-mark', 'aria-hidden': 'true' }, '▲'),
        h('span', {}, h('strong', {}, `${item.name}: ${formatLoad(raise.weight, exercise)}`),
          h('span', { class: 'muted' }, latest ? `Steigerung vorgemerkt, gilt ab ${formatDay(dayTime(raise.validFrom))}` : 'Nächste Stufe geschafft'))));
    }
    const ask = latest && pendingQuestion(sessions.slice(0, sessions.indexOf(session)), own, item, options, exercise);
    if (ask) questions.push(h('div', {}, h('p', { class: 'muted' }, item.name), cleanQuestion(ask, exercise, { after: redraw })));
  }
  return lines.length || questions.length
    ? card('', h('h2', {}, 'Zusammenfassung'), lines.length > 0 && h('ul', { class: 'summary' }, lines), questions)
    : null;
}

// ---- Übersicht ----

let cameFrom = '#/fortschritt'; // wohin „Zurück“ auf der Seite einer Übung führt
export function openProgress(exerciseId) {
  cameFrom = location.hash;
  location.hash = `#/fortschritt/${encodeURIComponent(exerciseId)}`;
}

const finished = (sessions = []) => sessions.filter((s) => s.done);
let tab = 'kurven';

export async function renderProgress(root) {
  const [all, exercises, options] = await Promise.all([loadSessions(), exerciseMap(), getOptions()]);
  const today = localDate();
  const list = [...all].map(([id, sessions]) => ({ exercise: exercises.get(id), sessions: finished(sessions) }))
    .filter((e) => e.exercise && e.sessions.length)
    .sort((a, b) => b.sessions.at(-1).startedAt - a.sessions.at(-1).startedAt);
  const describe = ({ exercise, sessions }) => {
    if (tab === 'kurven') return progressText(sessions, exercise, options, { period: 'alles', today });
    const { best } = findRecords(sessions, exercise, options);
    if (!best) return `Zählt ab ${options.recordReps} Wiederholungen`;
    return [h('span', { class: 'record-value' }, formatSet(best.set, exercise)),
      ` · ${best.kind === 'start' ? 'Startwert, ' : ''}${formatDate(dayTime(best.date))}`];
  };
  const draw = () => root.replaceChildren(
    ...header('Fortschritt', { back: '#/verlauf' }),
    ...(list.length ? [
      chips([['kurven', 'Übungen'], ['rekorde', 'Rekorde']], tab, (value) => { tab = value; draw(); }),
      h('div', { class: 'list' }, list.map((e) => withTechnique(e.exercise, e.exercise.name,
        row(e.exercise.name, describe(e), () => openProgress(e.exercise.id))))),
    ] : [emptyState('Nach deinem ersten Training siehst du hier, wie du stärker wirst.')]));
  draw();
}

// ---- Eine Übung ----

const PATH = 'http://www.w3.org/2000/svg';

// Jedes Training ist eine Spalte und zugleich eine Taste. Reicht die Breite nicht, lässt sich die Kurve schieben.
function chart({ axis, points }, exercise, selected, onselect) {
  const values = points.map((p) => p.value);
  const [low, high] = [Math.min(...values), Math.max(...values)];
  const height = (value) => (high === low ? 42 : 62 - ((value - low) / (high - low)) * 42);
  const svg = document.createElementNS(PATH, 'svg');
  svg.setAttribute('viewBox', `0 0 ${points.length} 100`);
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  const line = document.createElementNS(PATH, 'path');
  line.setAttribute('d', points.map((p, i) => `${i ? 'V' : 'M0,'}${height(p.value)}H${i + 1}`).join(''));
  svg.append(line);
  const columns = points.map((p, i) => {
    const load = formatLoad(p.best.weight, exercise);
    const label = [formatLongDay(dayTime(p.date)), formatSet(p.best, exercise), p.raised && 'Steigerung', p.record && recordName(p.record, exercise)];
    const mark = h('span', { class: 'point' },
      h('span', { class: 'point-reps' }, p.record && h('span', { class: 'record-star' }, '★'), String(p.best.reps)),
      h('span', { class: 'point-dot' }),
      axis === 'weight' && p.changed && h('span', { class: p.raised ? 'point-load up' : 'point-load' }, `${p.raised ? '▲ ' : ''}${load ? formatNumber(p.best.weight) : '0'}`));
    mark.style.top = `${height(p.value)}%`;
    return h('button', {
      type: 'button', class: 'column', 'aria-pressed': String(i === selected), 'aria-label': label.filter(Boolean).join(', '), onclick: () => onselect(i),
    }, mark, h('span', { class: 'column-date' }, `${Number(p.date.slice(8))}.${Number(p.date.slice(5, 7))}.`));
  });
  const plot = h('div', { class: 'plot' }, svg, columns);
  return h('div', { class: 'chart' }, plot);
}

// Kleine Kurve für eine Zeile, mit dem Zuwachs darunter. Bei einem Rückgang steht dort nichts.
export function sparkline(sessions, exercise, today) {
  const data = trend(finished(sessions), exercise, today);
  if (!data) return null;
  const { axis, values, gain } = data;
  const [low, high] = [Math.min(...values), Math.max(...values)];
  const x = (i) => 2 + (i / (values.length - 1)) * 56;
  const y = (value) => (high === low ? 12 : 21 - ((value - low) / (high - low)) * 18);
  const svg = document.createElementNS(PATH, 'svg');
  svg.setAttribute('viewBox', '0 0 62 24');
  svg.setAttribute('aria-hidden', 'true');
  const line = document.createElementNS(PATH, 'polyline');
  line.setAttribute('points', values.map((value, i) => `${x(i)},${y(value)}`).join(' '));
  const end = document.createElementNS(PATH, 'circle');
  for (const [key, value] of [['cx', x(values.length - 1)], ['cy', y(values.at(-1))], ['r', 3]]) end.setAttribute(key, value);
  svg.append(line, end);
  const unit = axis === 'weight' ? 'kg' : isHold(exercise) ? 's' : 'Wdh.';
  const text = gain < 0 ? '' : gain === 0 ? 'gleich' : axis === 'weight' && isAssisted(exercise) ? 'weniger Hilfe' : `+${formatNumber(gain)} ${unit}`;
  return h('span', { class: 'spark' }, svg, text && h('span', { class: 'muted' }, text));
}

let period = '3m';

export async function renderExerciseProgress(root, id) {
  const [exercise, everything, options] = await Promise.all([getExercise(id), sessionsOf(id), getOptions()]);
  if (!exercise) { location.replace('#/fortschritt'); return; }
  const sessions = finished(everything);
  const today = localDate();
  const back = cameFrom.startsWith('#/fortschritt/') ? '#/fortschritt' : cameFrom;
  const top = header(exercise.name, { back, sub: 'Fortschritt' });
  if (!sessions.length) {
    root.replaceChildren(...top, emptyState('Zu dieser Übung gibt es noch kein abgeschlossenes Training.'));
    return;
  }
  const records = findRecords(sessions, exercise, options);
  const box = h('div', { class: 'progress-box' });

  const draw = (chosen = null, scrolled = null) => {
    const data = curve(sessions, exercise, { period, today, options });
    const index = chosen ?? data.points.length - 1;
    const point = data.points[index];
    const picture = point && chart(data, exercise, index, (i) => draw(i, picture.scrollLeft));
    box.replaceChildren(
      h('p', { class: 'progress-text' }, progressText(sessions, exercise, options, { period, today })),
      chips(PERIODS, period, (value) => { period = value; draw(); }),
      ...(point ? [
        h('section', { class: 'chart-card' },
          h('p', { class: 'muted' }, data.axis === 'reps' ? (isHold(exercise) ? 'Sekunden im besten Satz' : 'Wiederholungen im besten Satz')
            : `${isAssisted(exercise) ? 'Hilfe' : 'Gewicht'} in kg, am Punkt die Wiederholungen`),
          picture),
        h('section', { class: 'day-detail', 'aria-live': 'polite' },
          h('h3', {}, formatLongDay(dayTime(point.date))),
          h('ol', { class: 'plain-sets' }, point.session.sets.map((set, n) => {
            const kind = records.kindOf.get(set.id);
            return h('li', {}, h('span', { class: 'muted' }, `Satz ${n + 1}`), h('span', { class: 'set-value' }, formatSet(set, exercise)),
              kind && h('span', { class: kind === 'start' ? 'muted' : 'record-name' }, recordName(kind, exercise)));
          })),
          h('a', { class: 'btn quiet small', href: `#/verlauf/${point.session.workoutId}` }, 'Training öffnen')),
      ] : []));
    if (picture) {
      const show = () => { picture.scrollLeft = scrolled ?? picture.scrollWidth; };
      show();
      requestAnimationFrame(show); // beim ersten Mal hängt die Seite erst danach im Dokument
    }
  };
  draw();

  const entry = (r) => h('li', {}, h('span', { class: 'set-value' }, formatSet(r.set, exercise)),
    h('span', { class: 'muted' }, `${recordName(r.kind, exercise)}, ${formatDate(dayTime(r.date))}`));
  const newest = [...records.list].reverse();
  root.replaceChildren(...top, box,
    h('h2', {}, 'Rekorde'),
    newest.length ? h('ul', { class: 'records' }, newest.slice(0, 5).map(entry))
      : h('p', { class: 'muted' }, `Ein Satz zählt ab ${options.recordReps} Wiederholungen.`),
    newest.length > 5 ? h('details', { class: 'more' }, h('summary', {}, 'Ältere Rekorde'), h('ul', { class: 'records' }, newest.slice(5).map(entry))) : '');
}
