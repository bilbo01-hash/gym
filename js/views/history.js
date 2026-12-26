import { formatDay, formatLength, formatLongDay, formatMonth, formatSet, formatTime, plural } from '../format.js';
import { addSet, deleteWorkout, exerciseMap, finishedWorkouts, getWorkout, setsOf, suggestSet } from '../store.js';
import * as db from '../db.js';
import { button, confirmSheet, emptyState, h, header, icon, row, safely, toast } from '../ui.js';
import { isBodyweight } from '../format.js';
import { withTechnique } from './technique.js';
import { editSet, enterSet } from './workout.js';

export async function renderHistory(root) {
  const [workouts, sets] = await Promise.all([finishedWorkouts(), db.getAll('sets')]);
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
  const [sets, exercises] = await Promise.all([setsOf(id), exerciseMap()]);
  const redraw = () => renderHistoryEntry(root, id);

  const erase = safely(async () => {
    const ok = await confirmSheet('Training löschen?',
      `${workout.dayName} vom ${formatDay(workout.startedAt)} mit ${plural(sets.length, 'Satz', 'Sätzen')} wird endgültig gelöscht.`,
      'Training löschen', true);
    if (!ok) return;
    await deleteWorkout(id);
    toast('Training gelöscht');
    location.hash = '#/verlauf';
  });

  const sections = workout.items.map((item) => {
    const exercise = exercises.get(item.exerciseId);
    const own = sets.filter((s) => s.itemId === item.id);
    const add = safely(async () => {
      const suggestion = suggestSet({ today: own, last: [], item, bodyweight: isBodyweight(exercise) });
      const values = await enterSet(`${item.name}, Satz ${own.length + 1}`, exercise, suggestion);
      if (!values) return;
      await addSet({ workoutId: id, item, ...values, completedAt: own.at(-1)?.completedAt ?? workout.finishedAt });
      await redraw();
    });
    return h('section', { class: 'history-exercise' },
      withTechnique(exercise, item.name, h('h2', {}, item.name)),
      h('ol', { class: 'sets' }, own.map((set, n) => h('li', {}, h('button', {
        type: 'button', class: 'set', 'aria-label': `Satz ${n + 1}: ${formatSet(set, exercise)}, bearbeiten`,
        onclick: safely(async () => { if (await editSet(set, exercise, `${item.name}, Satz ${n + 1}`)) await redraw(); }),
      }, h('span', { class: 'muted' }, `Satz ${n + 1}`), h('span', { class: 'set-value' }, formatSet(set, exercise)), icon('next'))))),
      !own.length && h('p', { class: 'muted' }, 'Nicht gemacht'),
      button('Satz nachtragen', add, 'quiet small'));
  });

  root.replaceChildren(
    header(workout.dayName, { back: '#/verlauf', sub: formatLongDay(workout.startedAt) }),
    h('p', { class: 'muted' }, `${formatTime(workout.startedAt)} bis ${formatTime(workout.finishedAt)} Uhr · ${formatLength(workout.finishedAt - workout.startedAt)} · ${plural(sets.length, 'Satz', 'Sätze')}`),
    ...sections,
    button('Training löschen', erase, 'quiet danger-text'));
}
