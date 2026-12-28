import { formatDay, formatLength, formatLongDay, formatMonth, formatSet, formatShortMonth, formatTime, plural, startWeight } from '../format.js';
import { describeItem } from '../adjust.js';
import { addSet, answerPlan, deleteWorkout, exerciseMap, finishedWorkouts, getWorkout, openPlanChanges, setsOf, suggestSet } from '../store.js';
import * as db from '../db.js';
import { countRecords, findRecords } from '../progress.js';
import { getOptions, loadSessions } from '../progress-store.js';
import { afterChange, getStreak } from '../streak-store.js';
import { button, card, confirmSheet, emptyState, h, header, icon, roundButton, row, safely, toast } from '../ui.js';
import { openProgress, workoutSummary } from './progress.js';
import { streakSection } from './streak.js';
import { withTechnique } from './technique.js';
import { editSet, enterSet } from './workout.js';

export async function renderHistory(root) {
  const [workouts, sets, streak, sessions, exercises, options] = await Promise.all([
    finishedWorkouts(), db.getAll('sets'), getStreak(), loadSessions(), exerciseMap(), getOptions(),
  ]);
  const records = countRecords(sessions, exercises, options);
  const counts = new Map();
  for (const set of sets) counts.set(set.workoutId, (counts.get(set.workoutId) ?? 0) + 1);
  const months = new Map();
  for (const workout of workouts) {
    const key = formatMonth(workout.startedAt);
    if (!months.has(key)) months.set(key, []);
    months.get(key).push(workout);
  }
  const entry = (w) => {
    const size = `${formatLength(w.finishedAt - w.startedAt)}, ${plural(counts.get(w.id) ?? 0, 'Satz', 'Sätze')}`;
    const found = records.get(w.id) ? plural(records.get(w.id), 'Rekord', 'Rekorde') : '';
    return row(w.dayName, size, `#/verlauf/${w.id}`, {
      leading: h('span', { class: 'date-tile' }, h('strong', {}, String(new Date(w.startedAt).getDate())), h('span', {}, formatShortMonth(w.startedAt))),
      trailing: found && h('span', { class: 'row-action' }, found),
      label: [w.dayName, formatDay(w.startedAt), size, found].filter(Boolean).join(', '),
    });
  };
  root.replaceChildren(
    header('Verlauf'),
    ...streakSection(streak, () => renderHistory(root)),
    workouts.length ? row('Fortschritt und Rekorde', 'Kurven und Bestwerte deiner Übungen', '#/fortschritt', { boxed: true }) : '',
    ...(workouts.length
      ? [
        ...[...months].flatMap(([month, entries], i) => [
          i ? h('h2', {}, month) : h('div', { class: 'section-head' }, h('h2', {}, 'Letzte Trainings'), h('span', { class: 'muted' }, month)),
          card('rows', h('div', { class: 'list' }, entries.map(entry))),
        ]),
        h('p', { class: 'muted' }, `${plural(workouts.length, 'Training', 'Trainings')} insgesamt`),
      ]
      : [emptyState('Hier erscheinen deine abgeschlossenen Trainings.', button('Zum Training', () => { location.hash = '#/training'; }, 'primary'))]));
}

const chosen = new Set(); // für den Plan ausgewählte Änderungen, gilt bis zum Verlassen der Seite

export async function renderHistoryEntry(root, id) {
  const workout = await getWorkout(id);
  if (!workout || workout.status !== 'done') { location.replace('#/verlauf'); return; }
  const [sets, exercises, sessions, options] = await Promise.all([setsOf(id), exerciseMap(), loadSessions(), getOptions()]);
  const redraw = () => renderHistoryEntry(root, id);

  // Einmalige Frage direkt nach dem Training. Wer sie übergeht und die Seite verlässt, lässt den Plan, wie er ist.
  const changes = await openPlanChanges(workout, sets);
  const planQuestion = () => {
    const apply = button('In den Plan übernehmen', safely(async () => {
      const count = await answerPlan(id, [...chosen]);
      await redraw();
      toast(count ? 'Plan geändert' : 'Der Plan bleibt, wie er ist');
    }), 'secondary', { disabled: !chosen.size });
    return card('', h('h2', {}, 'Auch in den Plan?'),
      h('p', { class: 'muted' }, 'Das hast du heute geändert. Ohne Auswahl bleibt dein Plan, wie er ist.'),
      h('div', { class: 'chips wrap' }, changes.map(({ type, item }) => {
        const chip = h('button', {
          type: 'button', class: 'chip plan-choice', 'aria-pressed': String(chosen.has(item.id)),
          onclick: () => {
            if (!chosen.delete(item.id)) chosen.add(item.id);
            chip.setAttribute('aria-pressed', String(chosen.has(item.id)));
            apply.disabled = !chosen.size;
          },
        }, type === 'add' ? `${item.name} dazu` : `${item.name} statt ${item.swap.name}`);
        return chip;
      })),
      apply,
      button('Nein, Plan so lassen', safely(async () => { await answerPlan(id); await redraw(); }), 'quiet'));
  };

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
    const note = describeItem(item, own.length);
    return card('tight',
      withTechnique(exercise, item.name, h('h2', {}, item.name),
        exercise && own.length > 0 && roundButton('curve', `Fortschritt: ${item.name}`, () => openProgress(exercise.id))),
      note && h('p', { class: 'muted' }, note),
      h('ol', { class: 'sets' }, own.map((set, n) => h('li', {}, h('button', {
        type: 'button', class: 'set', 'aria-label': `Satz ${n + 1}: ${formatSet(set, exercise)}${isRecord(set) ? ', Rekord' : ''}, bearbeiten`,
        onclick: safely(async () => {
          const before = await getStreak();
          if (!(await editSet(set, exercise, `${item.name}, Satz ${n + 1}`))) return;
          await redraw();
          await showChange(before);
        }),
      }, h('span', { class: 'muted' }, `Satz ${n + 1}`), h('span', { class: 'set-value' }, formatSet(set, exercise), isRecord(set) && h('span', { class: 'record-star' }, ' ★')), icon('next'))))),
      !own.length && !item.skipped && h('p', { class: 'muted' }, 'Nicht gemacht'),
      button('Satz nachtragen', add, 'quiet small'));
  });

  root.replaceChildren(
    ...header(workout.dayName, { back: '#/verlauf', sub: formatLongDay(workout.startedAt) }),
    h('p', { class: 'muted' }, `${formatTime(workout.startedAt)} bis ${formatTime(workout.finishedAt)} Uhr · ${formatLength(workout.finishedAt - workout.startedAt)} · ${plural(sets.length, 'Satz', 'Sätze')}`),
    workoutSummary(workout, exercises, sessions, options, redraw) ?? '',
    changes.length ? planQuestion() : '',
    ...sections,
    button('Training löschen', erase, 'secondary danger-text'));

  return () => { chosen.clear(); if (workout.askPlan) answerPlan(id).catch(console.error); };
}
