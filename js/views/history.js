import { formatDay, formatLength, formatLongDay, formatMonth, formatSet, formatTime, plural, startWeight } from '../format.js';
import { addSet, deleteWorkout, exerciseMap, finishedWorkouts, getWorkout, setsOf, suggestSet } from '../store.js';
import * as db from '../db.js';
import { findRecords } from '../progress.js';
import { getOptions, loadSessions } from '../progress-store.js';
import { afterChange, getStreak } from '../streak-store.js';
import { button, confirmSheet, emptyState, h, header, icon, row, safely, toast } from '../ui.js';
import { openProgress, workoutSummary } from './progress.js';
import { streakSection } from './streak.js';
import { withTechnique } from './technique.js';
import { editSet, enterSet } from './workout.js';

export async function renderHistory(root) {
  const [workouts, sets, streak] = await Promise.all([finishedWorkouts(), db.getAll('sets'), getStreak()]);
  const counts = new Map();
  for (const set of sets) counts.set(set.workoutId, (counts.get(set.workoutId) ?? 0) + 1);
  const months = new Map();
  for (const workout of workouts) {
    const key = formatMonth(workout.startedAt);
    if (!months.has(key)) months.set(key, []);
    months.get(key).push(workout);
  }
  root.replaceChildren(
    header('Verlauf', { sub: workouts.length ? plural(workouts.length, 'Training', 'Trainings') : null }),
    ...streakSection(streak, () => renderHistory(root)),
    workouts.length ? button('Fortschritt und Rekorde', () => { location.hash = '#/fortschritt'; }) : '',
    ...(workouts.length
      ? [...months].flatMap(([month, entries]) => [
        h('h2', {}, month),
        h('div', { class: 'list' }, entries.map((w) => row(w.dayName,
          `${formatDay(w.startedAt)} · ${plural(counts.get(w.id) ?? 0, 'Satz', 'Sätze')} · ${formatLength(w.finishedAt - w.startedAt)}`,
          `#/verlauf/${w.id}`))),
      ])
      : [emptyState('Hier erscheinen deine abgeschlossenen Trainings.', button('Zum Training', () => { location.hash = '#/training'; }, 'primary'))]));
}

export async function renderHistoryEntry(root, id) {
  const workout = await getWorkout(id);
  if (!workout || workout.status !== 'done') { location.replace('#/verlauf'); return; }
  const [sets, exercises, sessions, options] = await Promise.all([setsOf(id), exerciseMap(), loadSessions(), getOptions()]);
  const redraw = () => renderHistoryEntry(root, id);

  // Meldet, wenn eine Korrektur Streak oder Joker verändert hat.
  const showChange = async (before, message = '') => {
    const text = [message, await afterChange(before)].filter(Boolean).join('. ');
    if (text) toast(text);
  };

  const erase = safely(async () => {
    const [before, without] = await Promise.all([getStreak(), getStreak({ without: id })]);
    const cost = before.settings && (before.streak !== without.streak || before.jokers !== without.jokers)
      ? ` Streak danach: ${without.streak} statt ${before.streak}, Joker: ${without.jokers} statt ${before.jokers}.` : '';
    const ok = await confirmSheet('Training löschen?',
      `${workout.dayName} vom ${formatDay(workout.startedAt)} mit ${plural(sets.length, 'Satz', 'Sätzen')} wird endgültig gelöscht.${cost}`,
      'Training löschen', true);
    if (!ok) return;
    await deleteWorkout(id);
    await showChange(before, 'Training gelöscht');
    location.hash = '#/verlauf';
  });

  const sections = workout.items.map((item) => {
    const exercise = exercises.get(item.exerciseId);
    const own = sets.filter((s) => s.itemId === item.id);
    const { kindOf } = findRecords(sessions.get(item.exerciseId) ?? [], exercise, options);
    const isRecord = (set) => ['weight', 'reps'].includes(kindOf.get(set.id));
    const add = safely(async () => {
      const suggestion = suggestSet({ today: own, last: [], item, startWeight: startWeight(exercise) });
      const values = await enterSet(`${item.name}, Satz ${own.length + 1}`, exercise, suggestion);
      if (!values) return;
      const before = await getStreak();
      await addSet({ workoutId: id, item, ...values, completedAt: own.at(-1)?.completedAt ?? workout.finishedAt });
      await redraw();
      await showChange(before);
    });
    return h('section', { class: 'history-exercise' },
      withTechnique(exercise, item.name, h('h2', {}, item.name),
        exercise && own.length > 0 && button('Fortschritt', () => openProgress(exercise.id), 'quiet small', { 'aria-label': `Fortschritt: ${item.name}` })),
      h('ol', { class: 'sets' }, own.map((set, n) => h('li', {}, h('button', {
        type: 'button', class: 'set', 'aria-label': `Satz ${n + 1}: ${formatSet(set, exercise)}${isRecord(set) ? ', Rekord' : ''}, bearbeiten`,
        onclick: safely(async () => {
          const before = await getStreak();
          if (!(await editSet(set, exercise, `${item.name}, Satz ${n + 1}`))) return;
          await redraw();
          await showChange(before);
        }),
      }, h('span', { class: 'muted' }, `Satz ${n + 1}`), h('span', { class: 'set-value' }, formatSet(set, exercise), isRecord(set) && h('span', { class: 'record-star' }, ' ★')), icon('next'))))),
      !own.length && h('p', { class: 'muted' }, 'Nicht gemacht'),
      button('Satz nachtragen', add, 'quiet small'));
  });

  root.replaceChildren(
    ...header(workout.dayName, { back: '#/verlauf', sub: formatLongDay(workout.startedAt) }),
    h('p', { class: 'muted' }, `${formatTime(workout.startedAt)} bis ${formatTime(workout.finishedAt)} Uhr · ${formatLength(workout.finishedAt - workout.startedAt)} · ${plural(sets.length, 'Satz', 'Sätze')}`),
    workoutSummary(workout, exercises, sessions, options, redraw) ?? '',
    ...sections,
    button('Training löschen', erase, 'quiet danger-text'));
}
