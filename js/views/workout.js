import { formatDay, formatLoad, formatNumber, formatRange, formatDuration, formatSet, isAssisted, isBodyweight, isHold, parseNumber, plural, startWeight, weightUnit } from '../format.js';
import {
  addAfter, alternatives, countById, isComplete, isOpen, moveToEnd, nextOpen, openItems, removeAdded, skip, swapIn, unskip,
} from '../adjust.js';
import { getWishes } from '../coach-store.js';
import { findRecords, lastSets, nextTarget, notedRaise, pendingQuestion, withWeight } from '../progress.js';
import { getOptions, sessionsOf } from '../progress-store.js';
import {
  activeWorkout, addSet, changeSet, deleteSet, deleteWorkout, exerciseMap, finishWorkout, localDate, newId, newItem, setsOf, suggestSet, swapItem, updateWorkout,
} from '../store.js';
import { currentTimer, extendTimer, onTimer, partLeft, prepareSound, secondsLeft, startTimer, stopTimer } from '../timer.js';
import { button, confirmSheet, h, icon, iconButton, openSheet, restBar, roundButton, row, safely, stepper, toast, topBar } from '../ui.js';
import { itemSteppers, pickExercise } from './exercises.js';
import { cleanQuestion, noteText, openProgress, recordName, targetText } from './progress.js';
import { workoutSavedText } from './streak.js';
import { exerciseStage, exerciseThumb, withTechnique } from './technique.js';

const whole = (text) => {
  const value = parseNumber(text);
  return value === null ? null : Math.round(value);
};

// Die beiden Zeilen für Gewicht und Wiederholungen, gemeinsam für Eintragen und Korrigieren.
// big: große Zahlen im Trainingsbildschirm, die Einheit ersetzt dort die Beschriftung.
const setSteppers = (values, exercise, onchange = () => {}, big = false) => (isHold(exercise) ? [
  stepper({
    big, label: 'Gehalten', unit: 's', value: values.reps, step: 5, min: 1, max: 3600, mode: 'numeric', parse: whole,
    onchange: (v) => { values.reps = v; onchange(); },
  }),
] : [
  stepper({
    big, label: isBodyweight(exercise) ? 'Zusatzgewicht' : isAssisted(exercise) ? 'Unterstützung' : 'Gewicht', unit: weightUnit(exercise), value: values.weight,
    step: exercise?.step ?? 2.5, max: 999, onchange: (v) => { values.weight = v; onchange(); },
  }),
  stepper({
    big, label: 'Wiederholungen', unit: 'Wdh.', value: values.reps, min: 1, max: 200, mode: 'numeric', parse: whole,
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

// ---- Pause ----

const restPhase = () => {
  const timer = currentTimer();
  return !timer ? 'none' : secondsLeft(timer) > 0 ? 'running' : 'over';
};
let onRest = null; // zeichnet die offene Ansicht nach, solange das Training zu sehen ist
onTimer(() => onRest?.());
let fitting = null; // passt die Höhe der Animation an, siehe unten

// Läuft die Pause, ersetzt sie die Eingabe: Restzeit, Balken, nächster Satz und Tasten.
function restView(next, skipKind) {
  const time = h('p', { class: 'rest-time', role: 'timer' });
  const bar = restBar();
  const update = () => {
    const timer = currentTimer();
    time.textContent = formatDuration(Math.ceil(secondsLeft(timer)));
    bar.set(partLeft(timer));
  };
  return {
    update,
    elements: [
      time, bar, h('p', { class: 'rest-next' }, next),
      h('div', { class: 'rest-buttons' },
        button('−30 s', () => extendTimer(-30), 'secondary', { 'aria-label': 'Pause um 30 Sekunden verkürzen' }),
        button('+30 s', () => extendTimer(30), 'secondary', { 'aria-label': 'Pause um 30 Sekunden verlängern' }),
        button('Überspringen', stopTimer, skipKind, { 'aria-label': 'Pause überspringen' })),
    ],
  };
}

// Nach der Pause: schmale Zeile über der Eingabe, die mitzählt, wie lange sie schon vorbei ist.
function restOver() {
  const time = h('strong', {});
  const element = h('div', { class: 'rest-over' }, h('p', {}, 'Pause vorbei seit ', time),
    button('+30 s', () => extendTimer(30), 'quiet small', { 'aria-label': 'Pause um 30 Sekunden verlängern' }),
    iconButton('close', 'Anzeige schließen', stopTimer));
  return { elements: [element], update: () => { time.textContent = formatDuration(Math.floor(-secondsLeft(currentTimer()))); }, remove: () => element.remove() };
}

// Satzwert ohne Einheit für die schmalen Spalten, z. B. „60 × 7“.
const shortSet = (set, exercise) => (formatLoad(set.weight, exercise) && !(isAssisted(exercise) && !set.weight)
  ? `${isBodyweight(exercise) ? '+' : ''}${formatNumber(set.weight)} × ${set.reps}` : formatSet(set, exercise));

export async function renderWorkout(root) {
  const dock = document.getElementById('dock');
  const workout = await activeWorkout();
  if (!workout) { if (location.hash === '#/workout') location.replace('#/training'); return; }
  const [allSets, exercises] = await Promise.all([setsOf(workout.id), exerciseMap()]);
  const redraw = () => (location.hash === '#/workout' ? renderWorkout(root) : undefined);

  const { items } = workout;
  const index = Math.min(workout.currentItem, items.length - 1);
  const item = items[index];
  const exercise = exercises.get(item.exerciseId);
  const setsFor = (i) => allSets.filter((s) => s.itemId === i.id);
  const counts = countById(allSets);
  const isDone = (i) => isComplete(i, counts);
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

  const skippedNow = (i) => Boolean(i.skipped) && !isDone(i);
  const isSkipped = skippedNow(item);

  const goTo = (i) => safely(async () => {
    await updateWorkout(workout.id, (w) => ({ ...w, currentItem: i }));
    await redraw();
    document.getElementById('view').scrollTop = 0;
  });

  // ---- Beenden ----
  const finish = safely(async () => {
    if (!allSets.length) {
      if (!(await confirmSheet('Training verwerfen?', 'Du hast noch keinen Satz gespeichert.', 'Training verwerfen', true))) return;
      onRest = null;
      await deleteWorkout(workout.id);
    } else {
      const open = openItems(items, counts).length;
      const text = open
        ? `${open === 1 ? '1 Übung ist' : `${open} Übungen sind`} noch offen. Trotzdem beenden?`
        : `${items.some((i) => i.skipped) ? 'Nichts mehr offen' : 'Alle Übungen geschafft'}, ${plural(allSets.length, 'Satz', 'Sätze')} gespeichert.`;
      if (!(await confirmSheet('Training beenden?', text, 'Training beenden'))) return;
      onRest = null; // sonst zeichnet das Stoppen der Pause die Ansicht neu und führt zur Startseite statt in den Verlauf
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
          row(i.name, `${count} von ${plural(i.sets, 'Satz', 'Sätzen')}${skippedNow(i) ? ', übersprungen' : ''}`, () => close(n),
            { trailing: icon(isDone(i) ? 'check' : i.skipped ? 'skip' : 'next') }));
      })),
      h('div', { class: 'stack' },
        button('Übung hinzufügen', () => close('add')),
        button('Training beenden', () => close('finish'))),
    ]);
    if (action === 'finish') await finish();
    else if (action === 'add') await add();
    else if (action !== undefined) await goTo(action)();
  });

  // ---- Für heute anpassen: Der Plan bleibt dabei unverändert, der Pausentimer läuft weiter ----
  const adjust = async (change) => {
    await updateWorkout(workout.id, change);
    await redraw();
    document.getElementById('view').scrollTop = 0;
  };

  const add = safely(async () => {
    const picked = await pickExercise('Übung hinzufügen');
    if (!picked) return;
    const extra = { ...newItem(picked), name: picked.name };
    const ok = await openSheet(picked.name, (close) => [
      itemSteppers(extra, picked),
      button('Hinzufügen', () => close(true), 'primary'),
    ]);
    if (!ok) return;
    await adjust((w) => addAfter(w, item.id, extra));
    toast(`${picked.name} kommt als Nächstes`);
  });

  const swap = safely(async () => {
    const suggested = alternatives(exercise, exercises, await getWishes(), items.map((i) => i.exerciseId));
    const picked = await pickExercise('Übung für heute tauschen', suggested);
    if (!picked || picked.id === item.exerciseId) return;
    await adjust((w) => swapIn(w, item.id, { ...swapItem(item, exercise, picked), name: picked.name }, counts, newId()));
  });

  // Gerät belegt: später machen, tauschen oder auslassen
  const others = Boolean(nextOpen(items, item.id, counts));
  const isStray = item.added && !today.length; // hinzugefügt und noch nichts gemacht: verschwindet spurlos
  const occupied = safely(async () => {
    const action = await openSheet('Gerät belegt?', (close) => [
      h('p', { class: 'muted' }, item.name),
      h('div', { class: 'stack' },
        button('Später machen', () => close('later'), 'secondary', { disabled: !others }),
        button('Tauschen', () => close('swap')),
        isStray ? button('Entfernen', () => close('remove')) : button('Überspringen', () => close('skip'))),
      !others && h('p', { class: 'muted' }, 'Das ist die letzte offene Übung.'),
    ]);
    if (action === 'swap') await swap();
    if (action === 'later') { await adjust((w) => moveToEnd(w, item.id, counts)); toast(`${item.name} kommt am Ende`); }
    if (action === 'skip') { await adjust((w) => skip(w, item.id, counts)); toast(`${item.name} übersprungen`); }
    if (action === 'remove') { await adjust((w) => removeAdded(w, item.id, counts)); toast(`${item.name} entfernt`); }
  });
  const undoSkip = safely(() => adjust((w) => unskip(w, item.id, counts)));

  // ---- Satz eintragen ----
  const draftKey = `${workout.id}/${item.id}/${item.exerciseId}/${today.length}`;
  const values = drafts.get(draftKey) ?? suggestSet({ today, last: planned, item, startWeight: startWeight(exercise) });
  const extraKey = `${draftKey}/extra`;
  const entering = !isSkipped && (!isDone(item) || drafts.has(extraKey));
  const error = h('p', { class: 'field-error', 'aria-live': 'polite' });

  const save = safely(async () => {
    if (Date.now() - lastSavedAt < 700) return; // versehentliches Doppeltippen
    if (values.weight === null) { error.textContent = 'Bitte trage ein Gewicht ein.'; return; }
    prepareSound();
    const saved = await addSet({ workoutId: workout.id, item, ...values });
    onRest = null; // gezeichnet wird unten, wenn alles gespeichert ist
    lastSavedAt = Date.now();
    drafts.delete(draftKey);
    drafts.delete(extraKey);
    const remaining = openItems(items, new Map(counts).set(item.id, today.length + 1)).length > 0;
    if (remaining) startTimer(item.restSec, workout.id);
    else stopTimer();
    await redraw();
    const kind = findRecords(await sessionsOf(item.exerciseId), exercise, options).kindOf.get(saved.id);
    if (kind && kind !== 'start') toast(`★ ${recordName(kind, exercise)}: ${formatSet(saved, exercise)}`);
  });

  // ---- Fragen zur Ausführung und zum Gewicht ----
  // Kommt noch ein weiterer Satz dazu, ist der bisherige nicht der letzte.
  const openNow = !entering && pendingQuestion(past, current, item, options, exercise);
  const openBefore = !isSkipped && !today.length && target.ask;
  const question = openNow
    ? cleanQuestion(openNow, exercise, { after: async (saved) => {
      await redraw();
      const raise = notedRaise({ ...current, sets: current.sets.map((s) => (s.id === saved.id ? saved : s)) }, item, options, exercise);
      toast(raise ? `Vorgemerkt: ${noteText(raise, exercise)}` : 'Das Gewicht bleibt');
    } })
    : openBefore
      ? cleanQuestion(openBefore, exercise, { text: 'Letztes Mal sauber?', after: () => { drafts.delete(draftKey); return redraw(); } })
      : null;
  const goalText = noted ? `Vorgemerkt: ${noteText(noted, exercise)}`
    : chosen !== undefined && chosen !== target.weight ? `Heute ${formatLoad(chosen, exercise)}, etwa ${item.repMin} Wdh.`
      : targetText(target, item, exercise);

  const choose = (weight) => () => { choices.set(choiceKey, weight); drafts.delete(draftKey); redraw(); };
  const stuck = target.stuck && !isSkipped && !today.length && chosen === undefined
    ? h('section', { class: 'entry' },
      h('p', {}, `Zweimal in Folge unter ${item.repMin} mit ${formatLoad(target.weight, exercise)}. Was möchtest du heute nehmen?`),
      target.stuck.smaller !== null && button(`Kleinere Stufe: ${formatLoad(target.stuck.smaller, exercise)}`, choose(target.stuck.smaller), 'primary'),
      button(`Zurück auf ${formatLoad(target.stuck.back, exercise)}`, choose(target.stuck.back)),
      button(`Bei ${formatLoad(target.weight, exercise)} bleiben`, choose(target.weight), 'quiet'))
    : null;

  const then = last[today.length];
  const takeLast = () => { // Wert unter dem aktuellen Satz angetippt
    drafts.set(draftKey, { weight: then.weight, reps: then.reps });
    redraw();
  };
  const following = nextOpen(items, item.id, counts);

  // ---- Eingabebereich ----
  const phase = restPhase();
  const nextName = `Satz ${today.length + 1}`;
  const goOn = !following
    ? button('Training beenden', finish, 'primary big')
    : button(`Weiter: ${following.name}`, goTo(items.indexOf(following)), 'primary big');
  // Neben der Restzeit ist wenig Platz, deshalb stehen beide Tasten dort nebeneinander.
  const shortGoOn = following
    ? button('Weiter', goTo(items.indexOf(following)), 'primary', { 'aria-label': `Weiter: ${following.name}` })
    : button('Beenden', finish, 'primary', { 'aria-label': 'Training beenden' });
  const redo = button('Doch machen', undoSkip, 'secondary');
  const rest = phase === 'running'
    ? restView(entering ? [h('span', { class: 'muted' }, `Danach ${nextName}${values.weight === null || stuck ? '' : ':'}`), values.weight === null || stuck ? '' : ` ${formatSet(values, exercise)}`]
      : h('span', { class: 'muted' }, isSkipped ? 'Diese Übung ist übersprungen' : 'Alle Sätze dieser Übung geschafft'), entering ? 'primary' : 'secondary')
    : phase === 'over' ? restOver() : null;
  rest?.update();

  // Nach einer zu großen Steigerung wird erst das Gewicht gewählt, dann eingetragen.
  dock.replaceChildren(phase === 'running'
    ? h('section', { class: 'entry', 'aria-label': 'Pause' }, question, rest.elements,
      isSkipped ? h('div', { class: 'half-buttons' }, redo, shortGoOn) : !entering && goOn)
    : stuck ?? (entering
      ? h('section', { class: 'entry', 'aria-label': `${nextName} eintragen` },
        rest?.elements, question,
        setSteppers(values, exercise, () => { drafts.set(draftKey, values); error.textContent = ''; }, true),
        error,
        button(`${nextName} speichern`, save, 'primary big'))
      : h('section', { class: 'entry' },
        rest?.elements, question,
        isSkipped && h('p', { class: 'skip-note' }, today.length ? `Nach ${today.length} von ${item.sets} Sätzen übersprungen` : 'Für heute übersprungen'),
        goOn,
        isSkipped ? redo : button('Weiteren Satz machen', () => { drafts.set(extraKey, true); redraw(); }, 'quiet'))));

  onRest = () => {
    const now = restPhase();
    if (now === phase) rest?.update();
    else if (phase === 'over' && now === 'none') { rest.remove(); onRest = null; } // Eingabe bleibt stehen
    else { onRest = null; redraw(); }
  };

  // ---- Vorschaubilder aller Übungen ----
  const thumbs = h('nav', { class: 'thumbs', 'aria-label': 'Übungen dieses Trainings' }, items.map((i, n) => {
    const active = n === index;
    const done = isDone(i);
    const skipped = skippedNow(i);
    const status = done ? 'erledigt' : skipped ? 'übersprungen' : `${setsFor(i).length} von ${plural(i.sets, 'Satz', 'Sätzen')}`;
    return h('button', {
      type: 'button', class: `thumb-btn${active ? ' active' : ''}${done ? ' done' : ''}${skipped ? ' skipped' : ''}`,
      'aria-label': `${i.name}, ${status}`, 'aria-current': active ? 'step' : null, onclick: active ? () => {} : goTo(n),
    }, exerciseThumb(exercises.get(i.exerciseId)), (done || skipped) && h('span', { class: 'thumb-check' }, icon(done ? 'check' : 'skip')));
  }), h('button', { type: 'button', class: 'thumb-btn add', 'aria-label': 'Übung hinzufügen', onclick: add }, icon('plus')));

  // Die Animation bleibt beim Neuzeichnen stehen, damit sie nach jedem Satz ruhig weiterläuft.
  let stage = root.querySelector('.stage');
  if (stage?.dataset.exercise !== item.exerciseId) {
    stage = exerciseStage(exercise, item.name);
    stage.dataset.exercise = item.exerciseId;
    root.replaceChildren(stage);
  }
  for (const child of [...root.children]) if (child !== stage) child.remove();
  stage.before(topBar(workout.dayName, {
    back: '#/training', backLabel: 'Zurück, Training läuft weiter',
    action: button(`${index + 1} von ${items.length}`, overview, 'quiet small', { 'aria-label': `Übung ${index + 1} von ${items.length}, Übersicht öffnen` }),
  }));

  // ---- Satzbalken ----
  const count = Math.max(item.sets, today.length + (entering ? 1 : 0));
  const bars = h('div', { class: 'set-bars', role: 'group', 'aria-label': 'Sätze' }, Array.from({ length: count }, (_, n) => {
    const set = today[n];
    const title = `Satz ${n + 1}`;
    const content = (value, star) => [h('span', { class: 'set-name' }, title, star && h('span', { class: 'record-star' }, ' ★')), h('span', { class: 'set-load' }, value)];
    if (set) {
      return h('button', {
        type: 'button', class: 'set-bar done', 'aria-label': `${title}: ${formatSet(set, exercise)}${isRecord(set) ? ', Rekord' : ''}, bearbeiten`,
        onclick: safely(async () => { if (await editSet(set, exercise, title)) await redraw(); }),
      }, content(shortSet(set, exercise), isRecord(set)));
    }
    const value = last[n] ? shortSet(last[n], exercise) : 'offen';
    const isNext = n === today.length && entering;
    return isNext && last[n]
      ? h('button', { type: 'button', class: 'set-bar current', 'aria-label': `${title}, letztes Mal ${formatSet(last[n], exercise)}, Werte übernehmen`, onclick: takeLast }, content(value))
      : h('div', { class: isNext ? 'set-bar current' : 'set-bar' }, content(value));
  }));
  bars.style.setProperty('--columns', Math.min(4, count));

  const head = h('div', { class: 'exercise-head' },
    h('div', { class: 'top-text' }, h('h1', {}, item.name), h('p', { class: 'goal' }, goalText)),
    h('div', { class: 'head-buttons' },
      isOpen(item, counts) && roundButton('swap', 'Gerät belegt: später machen, tauschen oder überspringen', occupied),
      exercise && roundButton('curve', 'Fortschrittskurve', () => openProgress(exercise.id))));
  stage.after(
    thumbs,
    head,
    bars,
    h('p', { class: 'muted hint' }, `${plural(item.sets, 'Satz', 'Sätze')}, ${formatRange(item, exercise)}${isHold(exercise) ? '' : ' Wdh.'}, ${formatDuration(item.restSec)} min Pause`),
    h('p', { class: 'muted hint' }, last.length
      ? `Graue Werte: letztes Mal am ${formatDay(last[0].completedAt)}`
      : 'Diese Übung machst du zum ersten Mal. Ab dem nächsten Training siehst du hier deine Werte.'));

  // Aktives Vorschaubild in die Mitte rücken. Beim ersten Mal hängt die Seite erst danach im Dokument.
  requestAnimationFrame(() => {
    const active = thumbs.children[index];
    thumbs.scrollLeft = active.offsetLeft - (thumbs.clientWidth - active.offsetWidth) / 2;
  });

  // Die Animation gibt Platz ab, damit die Sätze immer ganz über dem Eingabebereich stehen, auch bei langen Namen.
  const view = document.getElementById('view');
  const fit = () => {
    stage.style.height = '';
    head.classList.remove('compact');
    const measure = () => bars.getBoundingClientRect().bottom - view.getBoundingClientRect().top + view.scrollTop + 14 - view.clientHeight;
    let hidden = measure();
    if (hidden > stage.offsetHeight - 120) { // reicht nicht: Name etwas kleiner, Knöpfe übereinander
      head.classList.add('compact');
      hidden = measure();
    }
    if (hidden > 0) stage.style.height = `${Math.max(100, stage.offsetHeight - hidden)}px`;
  };
  fitting?.disconnect();
  fitting = new ResizeObserver(fit); // meldet sich beim ersten Anzeigen und wenn der Eingabebereich höher oder flacher wird
  fitting.observe(view);

  return () => { onRest = null; fitting.disconnect(); dock.replaceChildren(); };
}
