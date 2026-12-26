import { EQUIPMENT, GROUPS, MUSCLES } from '../catalog.js';
import { formatNumber } from '../format.js';
import { getExercise, listExercises, saveExercise } from '../store.js';
import { button, chips, confirmSheet, emptyState, h, header, openSheet, row, safely, stepper, toast } from '../ui.js';
import { showTechnique } from './technique.js';

const ALL = 'Alle';
const HIDDEN = 'Ausgeblendet';
let filter = ALL;
let search = '';

const muscleNames = (ids) => ids.map((id) => MUSCLES[id]?.name ?? id).join(', ');
const groupsOf = (exercise) => exercise.primary.map((id) => MUSCLES[id]?.group);
const describe = (exercise) => `${muscleNames(exercise.primary)} · ${EQUIPMENT[exercise.equipment] ?? 'Sonstiges'}`;

// Suchfeld, Filter und Liste. Wird in der Übungsliste und beim Auswählen benutzt.
function exerciseBrowser(exercises, { state, onpick, showHidden = false, footer }) {
  const list = h('div', { class: 'list' });
  const filters = h('div');
  const draw = () => {
    const options = [ALL, ...GROUPS];
    if (showHidden && exercises.some((e) => e.archived)) options.push(HIDDEN);
    if (!options.includes(state.filter)) state.filter = ALL;
    const scrolled = filters.firstChild?.scrollLeft ?? 0;
    filters.replaceChildren(chips(options.map((o) => [o, o]), state.filter, (value) => { state.filter = value; draw(); }));
    filters.firstChild.scrollLeft = scrolled; // Filterleiste springt beim Tippen nicht zurück
    const words = state.search.trim().toLocaleLowerCase('de').split(/\s+/);
    const hits = exercises.filter((e) =>
      (state.filter === HIDDEN ? e.archived : !e.archived)
      && ([ALL, HIDDEN].includes(state.filter) || groupsOf(e).includes(state.filter))
      && words.every((word) => `${e.name} ${describe(e)}`.toLocaleLowerCase('de').includes(word)));
    list.replaceChildren(...(hits.length
      ? hits.map((e) => row(e.name, describe(e), onpick(e)))
      : [emptyState('Keine passende Übung gefunden.')]), footer ?? '');
  };
  const input = h('input', {
    type: 'search', placeholder: 'Übung suchen', 'aria-label': 'Übung suchen', value: state.search,
    autocomplete: 'off', enterkeyhint: 'search',
    oninput: (event) => { state.search = event.target.value; draw(); },
  });
  draw();
  return [input, filters, list];
}

export async function renderExercises(root) {
  const state = {
    get filter() { return filter; }, set filter(value) { filter = value; },
    get search() { return search; }, set search(value) { search = value; },
  };
  const exercises = await listExercises();
  root.replaceChildren(
    header('Übungen'),
    ...exerciseBrowser(exercises, { state, showHidden: true, onpick: (e) => `#/uebungen/${e.id}` }),
    h('div', { class: 'bottom-action' }, button('Eigene Übung anlegen', () => { location.hash = '#/uebungen/neu'; }, 'primary')));
}

function exerciseForm(exercise, onsaved) {
  const draft = { name: '', equipment: 'maschine', primary: [], secondary: [], step: 2.5, ...exercise };
  const error = h('p', { class: 'field-error', 'aria-live': 'polite' });
  const name = h('input', {
    type: 'text', value: draft.name, maxlength: 60, autocomplete: 'off', enterkeyhint: 'done',
    oninput: () => { draft.name = name.value; error.textContent = ''; },
  });
  const equipment = h('select', { onchange: () => { draft.equipment = equipment.value; } },
    Object.entries(EQUIPMENT).map(([value, label]) => h('option', { value, selected: value === draft.equipment }, label)));

  const muscles = h('div');
  const drawMuscles = () => {
    const picker = (key, other) => h('div', { class: 'chips wrap' }, Object.entries(MUSCLES).map(([id, muscle]) =>
      h('button', {
        type: 'button', class: 'chip', 'aria-pressed': String(draft[key].includes(id)),
        onclick: () => {
          draft[key] = draft[key].includes(id) ? draft[key].filter((m) => m !== id) : [...draft[key], id];
          draft[other] = draft[other].filter((m) => m !== id);
          error.textContent = '';
          drawMuscles();
        },
      }, muscle.name)));
    muscles.replaceChildren(
      h('h3', {}, 'Hauptmuskeln'), picker('primary', 'secondary'),
      h('h3', {}, 'Arbeitet auch mit'), picker('secondary', 'primary'));
  };
  drawMuscles();

  const save = safely(async () => {
    draft.name = draft.name.trim();
    if (!draft.name) { error.textContent = 'Bitte gib einen Namen ein.'; return; }
    if (!draft.primary.length) { error.textContent = 'Bitte wähle mindestens einen Hauptmuskel.'; return; }
    draft.type = draft.equipment === 'koerper' ? 'bodyweight' : 'weight';
    onsaved(await saveExercise(draft));
  });

  return [
    h('label', { class: 'field' }, 'Name', name),
    h('label', { class: 'field' }, 'Gerät', equipment),
    muscles,
    h('h3', {}, 'Plus und Minus ändern das Gewicht um'),
    stepper({ label: 'Schritt', value: draft.step, unit: 'kg', step: 0.25, min: 0.25, max: 50, format: formatNumber, onchange: (v) => { draft.step = v; } }),
    error,
    button('Speichern', save, 'primary'),
  ];
}

export async function renderExercise(root, id) {
  const isNew = id === 'neu';
  const exercise = isNew ? undefined : await getExercise(id);
  if (!isNew && !exercise) { location.replace('#/uebungen'); return; }
  const toggleHidden = safely(async () => {
    if (!exercise.archived && !(await confirmSheet('Übung ausblenden?',
      'Sie verschwindet aus der Auswahl. Deine Trainings und Pläne mit dieser Übung bleiben erhalten.', 'Ausblenden'))) return;
    await saveExercise({ ...exercise, archived: !exercise.archived });
    toast(exercise.archived ? 'Übung wieder eingeblendet' : 'Übung ausgeblendet');
    location.hash = '#/uebungen';
  });
  root.replaceChildren(
    header(isNew ? 'Eigene Übung' : exercise.name, { back: '#/uebungen' }),
    exercise ? button('Technik ansehen', () => showTechnique(exercise)) : '',
    h('div', { class: 'form' },
      exerciseForm(exercise, () => { toast('Gespeichert'); location.hash = '#/uebungen'; }),
      exercise && button(exercise.archived ? 'Wieder einblenden' : 'Übung ausblenden', toggleHidden, 'quiet')));
}

// Fenster zum Auswählen einer Übung. Liefert die Übung oder undefined.
export async function pickExercise(title = 'Übung auswählen') {
  const exercises = await listExercises();
  const state = { filter: ALL, search: '' };
  const picked = await openSheet(title, (close) => exerciseBrowser(exercises, {
    state,
    onpick: (exercise) => () => close(exercise),
    footer: button('Eigene Übung anlegen', () => close('neu')),
  }), { tall: true });
  if (picked !== 'neu') return picked;
  return openSheet('Eigene Übung', (close) => h('div', { class: 'form' }, exerciseForm(undefined, close)), { tall: true });
}
