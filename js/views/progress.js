// Übersicht „Fortschritt“, Kurve und Rekorde einer Übung, dazu Texte und Bausteine für Training und Verlauf.
import { MUSCLES } from '../catalog.js';
import { dayTime, formatDate, formatDay, formatDayMonth, formatLoad, formatLongDay, formatShortMonth, formatMonth, formatMonthName, formatNumber, formatRange, formatReps, formatSet, isAssisted, isBodyweight, isHold, plural, weightUnit } from '../format.js';
import { bestSet, curve, findRecords, nextTarget, nextWeight, notedRaise, pendingQuestion, PERIODS, recordIn, sessionsFor, ticks, trend } from '../progress.js';
import { answerClean, getOptions, loadSessions, sessionsOf } from '../progress-store.js';
import { mondayOf } from '../streak.js';
import { exerciseMap, getExercise, localDate } from '../store.js';
import { button, card, emptyState, h, header, iconButton, row, safely, segments, topBar } from '../ui.js';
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
  const next = formatLoad(nextWeight(target.last.weight, exercise), exercise);
  if (options.raiseWhen === 'all') return `alle Sätze mit ${item.repMax} Wdh. sauber bis ${next}`;
  if (target.kind === 'clean') return `${item.repMax} Wdh. sauber bis ${next}`;
  return `noch ${item.repMax - target.last.reps} Wdh. bis ${next}`;
}

// Zuwachs im gezeigten Zeitraum, z. B. „+10 kg seit Oktober“. Leer, wenn es keinen gibt: Rückgänge werden nie genannt.
function gainText({ axis, points }, exercise, today) {
  if (!points.length) return '';
  const gain = Math.round((points.at(-1).value - points[0].value) * 100) / 100;
  if (gain <= 0) return '';
  const amount = axis === 'weight' ? (isAssisted(exercise) ? `${formatNumber(gain)} kg weniger Hilfe` : `+${formatNumber(gain)} kg`)
    : isHold(exercise) ? `+${gain} s` : `+${reps(gain)}`;
  return `${amount} seit ${since(points[0].date, today)}`;
}

// Kurzer Satz für die Übersicht. Ohne Zuwachs steht dort einfach der jetzige Stand.
export function progressText(sessions, exercise, options, { period, today }) {
  const data = curve(sessions, exercise, { period, today, options });
  const last = data.points.at(-1)?.best;
  if (!last) return 'In diesem Zeitraum gibt es kein Training.';
  const start = gainText(data, exercise, today) || (data.axis === 'weight' && formatLoad(last.weight, exercise)) || formatReps(last.reps, exercise);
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
          h('span', {}, h('strong', {}, `${item.name}: `, h('span', { class: 'nowrap' }, formatSet(record.set, exercise))), h('span', { class: 'muted' }, recordName(record.kind, exercise)))));
      }
    }
    seen.add(exercise.id);
    const own = { ...session, sets: session.sets.filter((s) => s.itemId === item.id) };
    if (!own.sets.length) continue;
    const raise = notedRaise(own, item, options, exercise);
    const latest = sessionsFor(sessions.filter((s) => s.done), item).at(-1)?.workoutId === workout.id;
    if (raise) {
      lines.push(h('li', {}, h('span', { class: 'raise-mark', 'aria-hidden': 'true' }, '▲'),
        h('span', {}, h('strong', {}, `${item.name}: `, h('span', { class: 'nowrap' }, formatLoad(raise.weight, exercise))),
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
      segments([['kurven', 'Übungen'], ['rekorde', 'Rekorde']], tab, (value) => { tab = value; draw(); }),
      card('rows', h('div', { class: 'list' }, list.map((e) => withTechnique(e.exercise, e.exercise.name,
        row(e.exercise.name, describe(e), () => openProgress(e.exercise.id)))))),
    ] : [emptyState('Nach deinem ersten Training siehst du hier, wie du stärker wirst.')]));
  draw();
}

// ---- Eine Übung ----

const PATH = 'http://www.w3.org/2000/svg';

// Jedes Training ist eine Spalte und zugleich eine Taste. Reicht die Breite nicht, lässt sich die Kurve schieben,
// die Werte links bleiben dabei stehen.
function chart({ axis, points }, exercise, selected, onselect) {
  const values = points.map((p) => p.value);
  const [low, high] = [Math.min(...values), Math.max(...values)];
  const height = (value) => (high === low ? 48 : 72 - ((value - low) / (high - low)) * 48); // Prozent von oben
  const svg = document.createElementNS(PATH, 'svg');
  svg.setAttribute('viewBox', `0 0 ${points.length} 100`);
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  const line = document.createElementNS(PATH, 'path');
  line.setAttribute('d', points.map((p, i) => (i ? `H${i + .5}V${height(p.value)}` : `M.5,${height(p.value)}`)).join(''));
  svg.append(line);
  const columns = points.map((p, i) => {
    const label = [formatLongDay(dayTime(p.date)), formatSet(p.best, exercise), p.raised && 'Steigerung', p.record && recordName(p.record, exercise)];
    const mark = h('span', { class: 'point' },
      h('span', { class: 'point-reps' }, p.record && h('span', { class: 'record-star' }, '★'), String(p.best.reps)),
      h('span', { class: p.raised ? 'point-dot raised' : 'point-dot' }));
    mark.style.top = `${height(p.value)}%`;
    const newMonth = p.date.slice(0, 7) !== points[i - 1]?.date.slice(0, 7);
    return h('button', {
      type: 'button', class: 'column', 'aria-pressed': String(i === selected), 'aria-label': label.filter(Boolean).join(', '), onclick: () => onselect(i),
    }, mark, newMonth && h('span', { class: 'column-month' }, formatShortMonth(dayTime(p.date))));
  });
  const lines = ticks(low, high, axis).map((value) => {
    const element = h('div', { class: 'tick' }, formatNumber(Math.abs(value)));
    element.style.top = `${height(value)}%`;
    return element;
  });
  const scroller = h('div', { class: 'chart-scroll' }, h('div', { class: 'plot' }, svg, columns));
  const wide = lines.some((l) => l.textContent.length > 3);
  return { scroller, element: h('div', { class: wide ? 'chart wide' : 'chart' }, h('div', { 'aria-hidden': 'true' }, lines), scroller) };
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
  const muscles = [...exercise.primary, ...exercise.secondary].map((id) => MUSCLES[id]?.name ?? id).join(', ');
  const top = [
    topBar('Fortschritt', { back }),
    h('div', { class: 'exercise-title' }, withTechnique(exercise, exercise.name,
      h('div', { class: 'top-text' }, h('h1', {}, exercise.name), muscles && h('p', { class: 'muted' }, muscles)))),
  ];
  if (!sessions.length) {
    root.replaceChildren(...top, emptyState('Zu dieser Übung gibt es noch kein abgeschlossenes Training.'));
    return;
  }
  const records = findRecords(sessions, exercise, options);
  const box = h('div', { class: 'cards' });

  // Jetziger Stand: das Gewicht, ohne Gewicht die Wiederholungen oder Sekunden.
  const best = bestSet(sessions.at(-1).sets, exercise);
  const loaded = isAssisted(exercise) || formatLoad(best.weight, exercise);
  const now = h('p', { class: 'now-value' }, h('strong', {}, formatNumber(loaded ? best.weight : best.reps)),
    h('span', { class: 'unit' }, loaded ? weightUnit(exercise) : isHold(exercise) ? 's' : 'Wdh.'));

  // chosen: angetipptes Training, seine Sätze stehen unter der Kurve
  const draw = (chosen = null, scrolled = null) => {
    const data = curve(sessions, exercise, { period, today, options });
    const { points } = data;
    const picture = points.length > 0 && chart(data, exercise, chosen, (i) => draw(i === chosen ? null : i, picture.scroller.scrollLeft));
    const point = points[chosen];
    const move = (name, label, by) => iconButton(name, label, () => draw(chosen + by, picture.scroller.scrollLeft), { disabled: !points[chosen + by] });
    const unit = data.axis === 'reps' ? (isHold(exercise) ? 'Sekunden im besten Satz.' : 'Wiederholungen im besten Satz.')
      : `Zahl am Punkt: Wiederholungen.${points.some((p) => p.raised) ? ` Weißer Punkt: ${isAssisted(exercise) ? 'weniger Hilfe' : 'neues Gewicht'}.` : ''}`;
    const gain = gainText(data, exercise, today);
    box.replaceChildren(
      h('div', { class: 'now' }, now, h('p', { class: 'now-side' }, gain && h('strong', {}, gain), h('span', {}, nextStepText(sessions, exercise, options, today)))),
      card('tight',
        segments(PERIODS.map(([id, text, , label]) => [id, text, label]), period, (value) => { period = value; draw(); }),
        ...(picture ? [picture.element, h('p', { class: 'muted' }, `${unit}${points.some((p) => p.record) ? ' ★ Rekord.' : ''} Antippen: alle Sätze.`)]
          : [emptyState('In diesem Zeitraum gibt es kein Training.')])),
      point ? card('tight',
        h('div', { class: 'pager' }, move('back', 'Vorheriges Training', -1), h('h3', { 'aria-live': 'polite' }, formatLongDay(dayTime(point.date))), move('next', 'Nächstes Training', 1)),
        h('ol', { class: 'plain-sets' }, point.session.sets.map((set, n) => {
          const kind = records.kindOf.get(set.id);
          return h('li', {}, h('span', { class: 'muted' }, `Satz ${n + 1}`), h('span', { class: 'set-value' }, formatSet(set, exercise)),
            kind && h('span', { class: kind === 'start' ? 'muted' : 'record-name' }, recordName(kind, exercise)));
        })),
        h('a', { class: 'btn secondary small', href: `#/verlauf/${point.session.workoutId}` }, 'Training öffnen')) : '');
    if (picture) {
      const { scroller } = picture;
      const show = () => {
        scroller.scrollLeft = scrolled ?? scroller.scrollWidth;
        // Beim Blättern bleibt das gewählte Training sichtbar.
        const column = scroller.querySelector('[aria-pressed="true"]');
        if (!column) return;
        const [left, right] = [column.offsetLeft, column.offsetLeft + column.offsetWidth];
        if (left < scroller.scrollLeft) scroller.scrollLeft = left;
        else if (right > scroller.scrollLeft + scroller.clientWidth) scroller.scrollLeft = right - scroller.clientWidth;
      };
      show();
      requestAnimationFrame(show); // beim ersten Mal hängt die Seite erst danach im Dokument
    }
  };
  draw();

  root.replaceChildren(...top, box, h('h2', {}, 'Rekorde'), ...recordCards(records.list, exercise, options, today));
}

// Bestwerte als Kacheln, darunter zugeklappt alle bisherigen Rekorde.
function recordCards(list, exercise, options, today) {
  const best = list.at(-1);
  if (!best) return [h('p', { class: 'muted' }, `Ein Satz zählt ab ${options.recordReps} Wiederholungen.`)];
  const on = (date) => (date.slice(0, 4) === today.slice(0, 4) ? formatDayMonth : formatDate)(dayTime(date));
  const tile = (title, value, date) => card('tight stat', h('span', { class: 'muted' }, title),
    h('strong', { class: value.length > 11 ? 'long' : null }, value), h('span', { class: 'muted' }, on(date)));
  const load = formatLoad(best.set.weight, exercise);
  const reached = list.find((r) => r.set.weight === best.set.weight); // seit wann das Gewicht geschafft ist
  const tiles = load
    ? [tile(isAssisted(exercise) ? 'Wenigste Hilfe' : isBodyweight(exercise) ? 'Meistes Zusatzgewicht' : 'Höchstes Gewicht', load.replace('kg Hilfe', 'kg'), reached.date),
      tile('Meiste Wdh. dabei', formatSet(best.set, exercise).replace('kg Hilfe', 'kg'), best.date)]
    : [tile(isHold(exercise) ? 'Längste Zeit' : 'Meiste Wiederholungen', formatReps(best.set.reps, exercise), best.date)];
  const entry = (r) => h('li', {}, h('span', { class: 'set-value' }, formatSet(r.set, exercise)),
    h('span', { class: 'muted' }, `${recordName(r.kind, exercise)}, ${formatDate(dayTime(r.date))}`));
  return [
    h('div', { class: 'pair' }, tiles),
    list.length > 1 ? h('details', { class: 'more' }, h('summary', {}, `Alle ${list.length} Bestwerte`),
      card('rows', h('ul', { class: 'records' }, [...list].reverse().map(entry)))) : '',
  ];
}
