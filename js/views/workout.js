import { formatDay, formatLoad, formatRange, formatDuration, formatSet, isAssisted, isBodyweight, isHold, parseNumber, plural, startWeight, weightUnit } from '../format.js';
import { findRecords, lastSets, nextTarget, notedRaise, pendingQuestion, withWeight } from '../progress.js';
import { getOptions, sessionsOf } from '../progress-store.js';
import {
  activeWorkout, addSet, changeSet, deleteSet, deleteWorkout, exerciseMap, finishWorkout, localDate, setsOf, suggestSet, swapItem, updateWorkout,
} from '../store.js';
import { prepareSound, startTimer, stopTimer } from '../timer.js';
import { button, confirmSheet, h, icon, iconButton, openSheet, row, safely, stepper, toast } from '../ui.js';
import { pickExercise } from './exercises.js';
import { cleanQuestion, noteText, recordName, targetText } from './progress.js';
import { workoutSavedText } from './streak.js';
import { exerciseStage, exerciseThumb, withTechnique } from './technique.js';

const whole = (text) => {
  const value = parseNumber(text);
  return value === null ? null : Math.round(value);
};

// Die beiden Zeilen für Gewicht und Wiederholungen, gemeinsam für Eintragen und Korrigieren.
const setSteppers = (values, exercise, onchange = () => {}) => (isHold(exercise) ? [
  stepper({
    label: 'Gehalten', unit: 's', value: values.reps, step: 5, min: 1, max: 3600, mode: 'numeric', parse: whole,
    onchange: (v) => { values.reps = v; onchange(); },
  }),
] : [
  stepper({
    label: isBodyweight(exercise) ? 'Zusatzgewicht' : isAssisted(exercise) ? 'Unterstützung' : 'Gewicht', unit: weightUnit(exercise), value: values.weight,
    step: exercise?.step ?? 2.5, max: 999, onchange: (v) => { values.weight = v; onchange(); },
  }),
  stepper({
    label: 'Wiederholungen', unit: 'Wdh.', value: values.reps, min: 1, max: 200, mode: 'numeric', parse: whole,
    onchange: (v) => { values.reps = v; onchange(); },
  }),
]);

export async function editSet(set, exercise, title) {
  const values = { weight: set.weight, reps: set.reps };
  const action = await openSheet(title, (close) => [
    ...setSteppers(values, exercise),
    h('div', { class: 'stack' },
      button('Änderung speichern', () => close('save'), 'primary'),
      button('Satz löschen', () => close('delete'), 'quiet danger-text')),
  ]);
  if (action === 'save') await changeSet(set, values);
  if (action === 'delete') {
    if (!(await confirmSheet('Satz löschen?', `${title}: ${formatSet(set, exercise)}`, 'Satz löschen', true))) return false;
    await deleteSet(set.id);
  }
  return Boolean(action);
}

// Fenster zum Nachtragen eines Satzes im Verlauf.
export const enterSet = (title, exercise, values) => openSheet(title, (close) => {
  const error = h('p', { class: 'field-error', 'aria-live': 'polite' });
  return [
    ...setSteppers(values, exercise, () => { error.textContent = ''; }), error,
    button('Satz speichern', () => {
      if (values.weight === null) error.textContent = 'Bitte trage ein Gewicht ein.';
      else close(values);
    }, 'primary'),
  ];
});

const drafts = new Map(); // noch nicht gespeicherte Eingaben, solange die App offen ist
const choices = new Map(); // für heute gewähltes Gewicht nach einer zu großen Steigerung
let lastSavedAt = 0;

export async function renderWorkout(root) {
  const dock = document.getElementById('dock');
  const workout = await activeWorkout();
  if (!workout) { location.replace('#/training'); return; }
  const [allSets, exercises] = await Promise.all([setsOf(workout.id), exerciseMap()]);
  const redraw = () => (location.hash === '#/workout' ? renderWorkout(root) : undefined);

  const { items } = workout;
  const index = Math.min(workout.currentItem, items.length - 1);
  const item = items[index];
  const exercise = exercises.get(item.exerciseId);
  const setsFor = (i) => allSets.filter((s) => s.itemId === i.id);
  const isDone = (i) => setsFor(i).length >= i.sets;
  const today = setsFor(item);
  const [sessions, options] = await Promise.all([sessionsOf(item.exerciseId), getOptions()]);
  if (location.hash !== '#/workout') return; // inzwischen woanders hingegangen

  // ---- Ziel und Steigerung ----
  const past = sessions.filter((s) => s.workoutId !== workout.id);
  const now = sessions.find((s) => s.workoutId === workout.id);
  const current = today.length && now ? { ...now, sets: now.sets.filter((s) => s.itemId === item.id) } : null;
  const last = lastSets(past, item);
  const target = nextTarget({ sessions: past, item, exercise, options, today: localDate() });
  const choiceKey = `${workout.id}/${item.id}/${item.exerciseId}`;
  const chosen = choices.get(choiceKey);
  const weightToday = chosen ?? target.weight;
  const planned = last.length && weightToday !== undefined ? withWeight(last, weightToday, item, exercise) : last;
  const noted = notedRaise(current, item, options, exercise);
  const { kindOf } = findRecords(sessions, exercise, options);
  const isRecord = (set) => ['weight', 'reps'].includes(kindOf.get(set.id));

  const goTo = (i) => safely(async () => {
    await updateWorkout(workout.id, (w) => ({ ...w, currentItem: i }));
    await redraw();
    document.getElementById('view').scrollTop = 0;
  });

  // ---- Beenden ----
  const finish = safely(async () => {
    if (!allSets.length) {
      if (!(await confirmSheet('Training verwerfen?', 'Du hast noch keinen Satz gespeichert.', 'Training verwerfen', true))) return;
      await deleteWorkout(workout.id);
    } else {
      const open = items.filter((i) => !isDone(i)).length;
      const text = open
        ? `Bei ${plural(open, 'Übung', 'Übungen')} fehlen noch Sätze. Gespeicherte Sätze bleiben erhalten.`
        : `Alle Übungen geschafft, ${plural(allSets.length, 'Satz', 'Sätze')} gespeichert.`;
      if (!(await confirmSheet('Training beenden?', text, 'Training beenden'))) return;
      await finishWorkout(workout.id);
      toast(await workoutSavedText());
    }
    drafts.clear();
    choices.clear();
    stopTimer();
    location.hash = allSets.length ? `#/verlauf/${workout.id}` : '#/training';
  });

  // ---- Übersicht aller Übungen ----
  const overview = safely(async () => {
    const action = await openSheet(workout.dayName, (close) => [
      h('div', { class: 'list' }, items.map((i, n) => {
        const count = setsFor(i).length;
        return withTechnique(exercises.get(i.exerciseId), i.name,
          row(i.name, `${count} von ${plural(i.sets, 'Satz', 'Sätzen')}`, () => close(n),
            { trailing: isDone(i) ? icon('check') : icon('next') }));
      })),
      button('Training beenden', () => close('finish')),
    ]);
    if (action === 'finish') await finish();
    else if (action !== undefined) await goTo(action)();
  });

  const swap = safely(async () => {
    const picked = await pickExercise('Übung für heute tauschen');
    if (!picked) return;
    await updateWorkout(workout.id, (w) => ({
      ...w, items: w.items.map((i) => (i.id === item.id ? { ...swapItem(i, exercise, picked), name: picked.name } : i)),
    }));
    await redraw();
  });

  // ---- Satz eintragen ----
  const draftKey = `${workout.id}/${item.id}/${item.exerciseId}/${today.length}`;
  const values = drafts.get(draftKey) ?? suggestSet({ today, last: planned, item, startWeight: startWeight(exercise) });
  const extraKey = `${draftKey}/extra`;
  const entering = !isDone(item) || drafts.has(extraKey);
  const error = h('p', { class: 'field-error', 'aria-live': 'polite' });

  const save = safely(async () => {
    if (Date.now() - lastSavedAt < 700) return; // versehentliches Doppeltippen
    if (values.weight === null) { error.textContent = 'Bitte trage ein Gewicht ein.'; return; }
    prepareSound();
    const saved = await addSet({ workoutId: workout.id, item, ...values });
    lastSavedAt = Date.now();
    drafts.delete(draftKey);
    drafts.delete(extraKey);
    const remaining = items.some((i) => setsFor(i).length + (i.id === item.id ? 1 : 0) < i.sets);
    if (remaining) startTimer(item.restSec, workout.id);
    else stopTimer();
    await redraw();
    const kind = findRecords(await sessionsOf(item.exerciseId), exercise, options).kindOf.get(saved.id);
    if (kind && kind !== 'start') toast(`★ ${recordName(kind, exercise)}: ${formatSet(saved, exercise)}`);
  });

  // ---- Fragen zur Ausführung und zum Gewicht ----
  const openNow = pendingQuestion(past, current, item, options, exercise);
  const openBefore = !today.length && target.ask;
  const question = openNow
    ? cleanQuestion(openNow, exercise, { after: async (clean) => {
      await redraw();
      const raise = clean && notedRaise({ ...current, sets: current.sets.map((s) => (s.id === openNow.id ? { ...s, clean } : s)) }, item, options, exercise);
      toast(raise ? `Vorgemerkt: ${noteText(raise, exercise)}` : 'Das Gewicht bleibt');
    } })
    : openBefore
      ? cleanQuestion(openBefore, exercise, { text: 'Letztes Mal sauber?', after: () => { drafts.delete(draftKey); return redraw(); } })
      : null;
  const goal = h('p', { class: 'goal' }, noted ? `Vorgemerkt: ${noteText(noted, exercise)}`
    : chosen !== undefined && chosen !== target.weight ? `Heute ${formatLoad(chosen, exercise)}, etwa ${item.repMin} Wdh.`
      : targetText(target, item, exercise));

  const choose = (weight) => () => { choices.set(choiceKey, weight); drafts.delete(draftKey); redraw(); };
  const stuck = target.stuck && !today.length && chosen === undefined
    ? h('section', { class: 'entry' },
      h('p', {}, `Zweimal in Folge unter ${item.repMin} mit ${formatLoad(target.weight, exercise)}. Was möchtest du heute nehmen?`),
      target.stuck.smaller !== null && button(`Kleinere Stufe: ${formatLoad(target.stuck.smaller, exercise)}`, choose(target.stuck.smaller), 'primary'),
      button(`Zurück auf ${formatLoad(target.stuck.back, exercise)}`, choose(target.stuck.back)),
      button(`Bei ${formatLoad(target.weight, exercise)} bleiben`, choose(target.weight), 'quiet'))
    : null;

  const then = last[today.length];
  const takeLast = () => { drafts.set(draftKey, { weight: then.weight, reps: then.reps }); redraw(); };
  const following = [...items.keys()].map((n) => (index + 1 + n) % items.length).find((n) => n !== index && !isDone(items[n]));

  // Nach einer zu großen Steigerung wird erst das Gewicht gewählt, dann eingetragen.
  dock.replaceChildren(stuck ?? (entering
    ? h('section', { class: 'entry' },
      question,
      h('div', { class: 'entry-head' },
        h('h2', {}, `Satz ${today.length + 1}`),
        then && h('button', { type: 'button', class: 'chip', onclick: takeLast }, `Letztes Mal: ${formatSet(then, exercise)}`)),
      !question && goal,
      setSteppers(values, exercise, () => { drafts.set(draftKey, values); error.textContent = ''; }),
      error,
      button('Satz speichern', save, 'primary big'))
    : h('section', { class: 'entry' },
      question ?? (noted && goal),
      following === undefined
        ? button('Training beenden', finish, 'primary big')
        : button(`Weiter: ${items[following].name}`, goTo(following), 'primary big'),
      button('Weiteren Satz machen', () => { drafts.set(extraKey, true); redraw(); }, 'quiet'))));

  // ---- Vorschaubilder aller Übungen ----
  const thumbs = h('nav', { class: 'thumbs', 'aria-label': 'Übungen dieses Trainings' }, items.map((i, n) => {
    const active = n === index;
    const done = isDone(i);
    const status = done ? 'erledigt' : `${setsFor(i).length} von ${plural(i.sets, 'Satz', 'Sätzen')}`;
    return h('button', {
      type: 'button', class: `thumb-btn${active ? ' active' : ''}${done ? ' done' : ''}`,
      'aria-label': `${i.name}, ${status}`, 'aria-current': active ? 'step' : null, onclick: active ? () => {} : goTo(n),
    }, exerciseThumb(exercises.get(i.exerciseId)), done && h('span', { class: 'thumb-check' }, icon('check')));
  }));

  // Die Animation bleibt beim Neuzeichnen stehen, damit sie nach jedem Satz ruhig weiterläuft.
  let stage = root.querySelector('.stage');
  if (stage?.dataset.exercise !== item.exerciseId) {
    stage = exerciseStage(exercise, item.name);
    stage.dataset.exercise = item.exerciseId;
    root.replaceChildren(stage);
  }
  for (const child of [...root.children]) if (child !== stage) child.remove();
  stage.before(
    h('header', { class: 'top' },
      h('a', { class: 'icon-btn', href: '#/training', 'aria-label': 'Zurück, Training läuft weiter' }, icon('back')),
      h('div', { class: 'top-text' }, h('p', { class: 'muted' }, workout.dayName)),
      button(`Übung ${index + 1} von ${items.length}`, overview, 'secondary small', { 'aria-label': `Übung ${index + 1} von ${items.length}, Übersicht öffnen` })));
  stage.after(
    thumbs,
    h('div', { class: 'exercise-head' },
      h('div', { class: 'top-text' },
        h('h1', {}, item.name),
        h('p', { class: 'muted' }, `${plural(item.sets, 'Satz', 'Sätze')}, ${formatRange(item, exercise)}${isHold(exercise) ? '' : ' Wdh.'}, ${formatDuration(item.restSec)} min Pause`)),
      iconButton('back', 'Vorherige Übung', goTo(index - 1), { disabled: index === 0 }),
      iconButton('next', 'Nächste Übung', goTo(index + 1), { disabled: index === items.length - 1 })),
    h('ol', { class: 'sets' }, Array.from({ length: Math.max(item.sets, today.length + (entering ? 1 : 0)) }, (_, n) => {
      const set = today[n];
      const title = `Satz ${n + 1}`;
      if (set) {
        return h('li', {}, h('button', {
          type: 'button', class: 'set done', 'aria-label': `${title}: ${formatSet(set, exercise)}${isRecord(set) ? ', Rekord' : ''}, bearbeiten`,
          onclick: safely(async () => { if (await editSet(set, exercise, title)) await redraw(); }),
        }, h('span', { class: 'muted' }, title), h('span', { class: 'set-value' }, formatSet(set, exercise), isRecord(set) && h('span', { class: 'record-star' }, ' ★')), icon('check')));
      }
      return h('li', { class: n === today.length && entering ? 'set current' : 'set' },
        h('span', { class: 'muted' }, title),
        h('span', { class: 'muted' }, last[n] ? `letztes Mal ${formatSet(last[n], exercise)}` : 'offen'));
    })),
    last.length
      ? h('p', { class: 'muted hint' }, `Letztes Mal am ${formatDay(last[0].completedAt)}, ${plural(last.length, 'Satz', 'Sätze')}.`)
      : h('p', { class: 'muted hint' }, 'Diese Übung machst du zum ersten Mal. Ab dem nächsten Training siehst du hier deine Werte.'),
    !today.length ? button('Übung für heute tauschen', swap, 'quiet') : '');

  // Aktives Vorschaubild in die Mitte rücken. Beim ersten Mal hängt die Seite erst danach im Dokument.
  requestAnimationFrame(() => {
    const active = thumbs.children[index];
    thumbs.scrollLeft = active.offsetLeft - (thumbs.clientWidth - active.offsetWidth) / 2;
  });

  return () => dock.replaceChildren();
}
