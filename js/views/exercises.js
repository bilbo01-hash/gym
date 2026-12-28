import { EQUIPMENT, GROUPS, MUSCLES } from '../catalog.js';
import { formatDuration, formatNumber, isHold, parseDuration, parseNumber } from '../format.js';
import { matcher } from '../search.js';
import { hasSets, listExercises, saveExercise } from '../store.js';
import { button, chips, confirmSheet, emptyState, h, header, icon, openSheet, roundButton, row, safely, stepper, toast } from '../ui.js';
import { exerciseThumb, showTechnique, withTechnique } from './technique.js';

const ALL = 'Alle';
const FAVORITES = 'Favoriten';
const HIDDEN = 'Ausgeblendet';
let filter = ALL;
let search = '';

const muscleNames = (ids) => ids.map((id) => MUSCLES[id]?.name ?? id).join(', ');
const groupsOf = (exercise) => exercise.primary.map((id) => MUSCLES[id]?.group);
const subtitle = (exercise) => muscleNames(exercise.primary) || (EQUIPMENT[exercise.equipment] ?? 'Sonstiges');

const nameWithStar = (exercise) => (exercise.favorite ? [h('span', { class: 'favorite', role: 'img', 'aria-label': 'Favorit' }, '★'), ` ${exercise.name}`] : exercise.name);

// Suchfeld, Filter und Liste. Wird in der Übungsliste und beim Auswählen benutzt.
// toRow(übung) liefert die Zeile. draw(neueListe) zeichnet neu, Suche und Filter bleiben dabei stehen.
// suggested: Übungen, die ganz oben stehen, solange weder gesucht noch gefiltert wird.
function exerciseBrowser(exercises, { state, toRow, showHidden = false, footer, suggested = [] }) {
  const list = h('div', { class: 'list' });
  const filters = h('div');
  const top = h('div', { class: 'suggested' });
  const draw = (updated = exercises) => {
    exercises = updated;
    const options = [ALL, ...(exercises.some((e) => e.favorite && !e.archived) ? [FAVORITES] : []), ...GROUPS];
    if (showHidden && exercises.some((e) => e.archived)) options.push(HIDDEN);
    if (!options.includes(state.filter)) state.filter = ALL;
    const scrolled = filters.firstChild?.scrollLeft ?? 0;
    filters.replaceChildren(chips(options.map((o) => [o, o]), state.filter, (value) => { state.filter = value; draw(); }));
    filters.firstChild.scrollLeft = scrolled; // Filterleiste springt beim Tippen nicht zurück
    const match = matcher(state.search);
    const hits = exercises.filter((e) =>
      (state.filter === HIDDEN ? e.archived : !e.archived)
      && ([ALL, HIDDEN].includes(state.filter) || (state.filter === FAVORITES ? e.favorite : groupsOf(e).includes(state.filter)))
      && match(e)).sort((a, b) => match(b) - match(a)); // Treffer im Namen zuerst, sonst nach dem Alphabet
    const first = !state.search.trim() && state.filter === ALL ? suggested : [];
    top.replaceChildren(...(first.length ? [h('h3', {}, 'Gleicher Muskel, anderes Gerät'), h('div', { class: 'list' }, first.map(toRow)), h('h3', {}, 'Alle Übungen')] : []));
    list.replaceChildren(...(hits.length ? hits.map(toRow) : [emptyState('Keine passende Übung gefunden.')]), footer ?? '');
  };
  const input = h('input', {
    type: 'search', placeholder: 'Übung suchen', 'aria-label': 'Übung suchen', value: state.search,
    autocomplete: 'off', enterkeyhint: 'search',
    oninput: (event) => { state.search = event.target.value; draw(); },
  });
  draw();
  return { elements: [h('label', { class: 'search' }, icon('exercises'), input), filters, suggested.length > 0 && top, list].filter(Boolean), draw };
}

export async function renderExercises(root) {
  const state = {
    get filter() { return filter; }, set filter(value) { filter = value; },
    get search() { return search; }, set search(value) { search = value; },
  };
  const open = safely(async (exercise) => {
    const action = await showTechnique(exercise, exercise.name, (close) => h('div', { class: 'stack' },
      button(exercise.favorite ? 'Kein Favorit mehr' : '★ Als Favorit merken', () => close('favorite')),
      button('Übung anpassen', () => close('edit'))));
    if (action === 'favorite') {
      await saveExercise({ ...exercise, favorite: !exercise.favorite });
      toast(exercise.favorite ? 'Kein Favorit mehr' : 'Als Favorit gemerkt');
      browser.draw(await listExercises());
    }
    if (action === 'edit' && await adjustExercise(exercise)) browser.draw(await listExercises());
  });
  const create = safely(async () => {
    if (!(await createExercise())) return;
    toast('Gespeichert');
    browser.draw(await listExercises());
  });
  const browser = exerciseBrowser(await listExercises(), {
    state, showHidden: true,
    toRow: (e) => row(nameWithStar(e), subtitle(e), () => open(e), { leading: exerciseThumb(e, { lazy: true }) }),
  });
  root.replaceChildren(
    header('Übungen', { action: roundButton('plus', 'Eigene Übung anlegen', create) }),
    ...browser.elements);
}

// Auswahl der Haupt- und Hilfsmuskeln. Ändert draft.primary und draft.secondary.
export function musclePicker(draft, onchange = () => {}) {
  const box = h('div');
  const draw = () => {
    const picker = (key, other) => h('div', { class: 'chips wrap' }, Object.entries(MUSCLES).map(([id, muscle]) =>
      h('button', {
        type: 'button', class: 'chip', 'aria-pressed': String(draft[key].includes(id)),
        onclick: () => {
          draft[key] = draft[key].includes(id) ? draft[key].filter((m) => m !== id) : [...draft[key], id];
          draft[other] = draft[other].filter((m) => m !== id);
          draw();
          onchange();
        },
      }, muscle.name)));
    box.replaceChildren(
      h('h3', {}, 'Hauptmuskeln'), picker('primary', 'secondary'),
      h('h3', {}, 'Hilfsmuskeln'), picker('secondary', 'primary'));
  };
  draw();
  return box;
}

const TYPES = [
  ['weight', 'Gewicht und Wiederholungen'], ['bodyweight', 'Körpergewicht, Zusatzgewicht möglich'],
  ['assisted', 'Mit Unterstützung, weniger Hilfe ist besser'], ['hold', 'Halten auf Zeit'],
];

// Bei mitgelieferten Übungen stehen Gerät und Muskeln fest. Bei eigenen sind Muskeln freiwillig und zugeklappt.
// locked: Es gibt schon Sätze, dann bleibt die Zählweise, sonst würden sie falsch gelesen.
function exerciseForm(exercise, onsaved, locked = false) {
  const own = !exercise || exercise.custom;
  const draft = { name: '', equipment: 'maschine', type: 'weight', primary: [], secondary: [], step: 2.5, ...exercise };
  const error = h('p', { class: 'field-error', 'aria-live': 'polite' });
  const name = h('input', {
    type: 'text', value: draft.name, maxlength: 60, autocomplete: 'off', enterkeyhint: 'done',
    oninput: () => { draft.name = name.value; error.textContent = ''; },
  });
  const equipment = h('select', { onchange: () => {
    draft.equipment = equipment.value;
    if (!locked && ['weight', 'bodyweight'].includes(draft.type)) setType(draft.equipment === 'koerper' ? 'bodyweight' : 'weight');
  } },
    Object.entries(EQUIPMENT).map(([value, label]) => h('option', { value, selected: value === draft.equipment }, label)));
  const type = h('select', { disabled: locked, onchange: () => setType(type.value) },
    TYPES.map(([value, label]) => h('option', { value, selected: value === draft.type }, label)));
  const step = h('div', { class: 'form' },
    h('h3', {}, 'Gewichtsstufe für Plus, Minus und Steigerung'),
    stepper({ label: 'Stufe', value: draft.step, unit: 'kg', step: 0.25, min: 0.25, max: 50, format: formatNumber, onchange: (v) => { draft.step = v; } }));
  function setType(value) {
    draft.type = value;
    type.value = value;
    step.hidden = value === 'hold';
  }
  setType(draft.type);

  const muscles = own ? musclePicker(draft) : null;

  const save = safely(async () => {
    draft.name = draft.name.trim();
    if (!draft.name) { error.textContent = 'Bitte gib einen Namen ein.'; return; }
    onsaved(await saveExercise(draft));
  });

  return [
    h('label', { class: 'field' }, 'Name', name),
    own && h('label', { class: 'field' }, 'Gerät', equipment),
    own && h('label', { class: 'field' }, 'Gezählt wird', type),
    own && locked && h('p', { class: 'muted' }, 'Das lässt sich nicht mehr ändern, weil es schon Sätze gibt.'),
    step,
    own && h('details', { class: 'more' }, h('summary', {}, 'Muskeln angeben (freiwillig)'), muscles),
    error,
    button('Speichern', save, 'primary'),
  ];
}

const createExercise = () =>
  openSheet('Eigene Übung', (close) => h('div', { class: 'form' }, exerciseForm(undefined, close)), { tall: true });

// Fenster zum Umbenennen, Einstellen und Ausblenden. Liefert true, wenn sich etwas geändert hat.
async function adjustExercise(exercise) {
  const locked = await hasSets(exercise.id);
  const result = await openSheet('Übung anpassen', (close) => h('div', { class: 'form' },
    exerciseForm(exercise, close, locked),
    button(exercise.archived ? 'Wieder einblenden' : 'Übung ausblenden', () => close('toggle'), 'quiet')));
  if (!result) return false;
  if (result !== 'toggle') { toast('Gespeichert'); return true; }
  if (!exercise.archived && !(await confirmSheet('Übung ausblenden?',
    'Sie verschwindet aus der Auswahl. Deine Trainings und Pläne mit dieser Übung bleiben erhalten.', 'Ausblenden'))) return false;
  await saveExercise({ ...exercise, archived: !exercise.archived });
  toast(exercise.archived ? 'Übung wieder eingeblendet' : 'Übung ausgeblendet');
  return true;
}

// Fenster zum Auswählen einer Übung. Liefert die Übung oder undefined. Das Bild öffnet die Technik darüber.
export async function pickExercise(title = 'Übung auswählen', suggested = []) {
  const exercises = await listExercises();
  const picked = await openSheet(title, (close) => exerciseBrowser(exercises, {
    state: { filter: ALL, search: '' },
    suggested,
    toRow: (e) => withTechnique(e, e.name, row(nameWithStar(e), suggested.includes(e) ? `${EQUIPMENT[e.equipment] ?? 'Sonstiges'} · ${subtitle(e)}` : subtitle(e), () => close(e))),
    footer: button('Eigene Übung anlegen', () => close('neu')),
  }).elements, { tall: true });
  return picked === 'neu' ? createExercise() : picked;
}

const whole = (text) => {
  const value = parseNumber(text);
  return value === null ? null : Math.round(value);
};

// Sätze, Bereich und Pause eines Eintrags, für den Plan und für Hinzugefügtes im Training. save umschließt jede Änderung.
// „von“ und „bis“ schieben sich gegenseitig mit, damit der Bereich immer stimmt.
export function itemSteppers(item, exercise, save = (change) => change) {
  const hold = isHold(exercise);
  const range = { min: 1, max: hold ? 3600 : 100, step: hold ? 5 : 1, unit: hold ? 's' : '', mode: 'numeric', parse: whole };
  const from = stepper({ ...range, label: hold ? 'Halten von' : 'Wiederholungen von', value: item.repMin,
    onchange: save((v) => { item.repMin = v; if (item.repMax < v) to.show(item.repMax = v); }) });
  const to = stepper({ ...range, label: hold ? 'Halten bis' : 'Wiederholungen bis', value: item.repMax,
    onchange: save((v) => { item.repMax = v; if (item.repMin > v) from.show(item.repMin = v); }) });
  return [
    stepper({ label: 'Sätze', value: item.sets, min: 1, max: 20, mode: 'numeric', parse: whole, onchange: save((v) => { item.sets = v; }) }),
    from,
    to,
    stepper({ label: 'Pause', unit: 'min', value: item.restSec, step: 15, min: 0, max: 900, format: formatDuration, parse: parseDuration,
      onchange: save((v) => { item.restSec = v; }) }),
  ];
}
