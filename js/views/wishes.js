// Eingaben für die Wünsche an den Coach. Sie gelten für „Plan prüfen“ und „Plan erstellen“ und werden sofort gespeichert.
import { EQUIPMENT } from '../catalog.js';
import { areaName } from '../coach.js';
import { AREAS, BUILD } from '../coach-rules.js';
import { saveWishes } from '../coach-store.js';
import { formatDuration, formatRange, parseDuration, parseNumber } from '../format.js';
import { button, h, openSheet, safely, stepper, toast } from '../ui.js';
import { pickExercise } from './exercises.js';

const SHORT_NAMES = [
  ['Schultern', ['schulter_vorn', 'schulter_seite', 'schulter_hinten']],
  ['Arme', ['bizeps', 'trizeps']],
  ['Beine', ['bein_vorn', 'bein_hinten', 'po', 'waden']],
];

function shortList(ids) {
  let rest = Object.keys(AREAS).filter((id) => ids.includes(id));
  const names = [];
  for (const [name, all] of SHORT_NAMES) {
    if (!all.every((id) => rest.includes(id))) continue;
    rest = rest.filter((id) => !all.includes(id));
    names.push(name);
  }
  return [...rest.map(areaName), ...names].join(', ');
}

export const wishesText = (wishes) => [
  `${wishes.minMinutes}–${wishes.maxMinutes} min`,
  wishes.focus.length && `Schwerpunkt: ${shortList(wishes.focus)}`,
  wishes.minor.length && `weniger wichtig: ${shortList(wishes.minor)}`,
].filter(Boolean).join(' · ');

const whole = (text) => {
  const value = parseNumber(text);
  return value === null ? null : Math.round(value);
};

const toggled = (list, id) => (list.includes(id) ? list.filter((e) => e !== id) : [...list, id]);
const chip = (label, pressed, onclick) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(pressed), onclick }, label);

// Liefert die Eingabefelder in Gruppen (sections). Änderungen landen in wishes und in der Datenbank. saved() wartet, bis alles gespeichert ist.
export function wishesForm(wishes, exercises, { withDays = false } = {}) {
  let queue = Promise.resolve();
  const save = () => {
    const snapshot = structuredClone(wishes);
    queue = queue.then(() => saveWishes(snapshot)).catch((error) => {
      console.error(error);
      toast('Die Wünsche konnten nicht gespeichert werden.', true);
    });
  };
  // Zwei Werte „von“ und „bis“, die sich gegenseitig mitschieben
  const range = (options, label, low, high) => {
    const from = stepper({ ...options, label: `${label} von`, value: wishes[low],
      onchange: (v) => { if (v === null) return; wishes[low] = v; if (wishes[high] < v) to.show(wishes[high] = v); changed(); } });
    const to = stepper({ ...options, label: `${label} bis`, value: wishes[high],
      onchange: (v) => { if (v === null) return; wishes[high] = v; if (wishes[low] > v) from.show(wishes[low] = v); changed(); } });
    return [from, to];
  };
  const box = (draw) => {
    const element = h('div');
    const redraw = () => { element.replaceChildren(...draw(() => { redraw(); save(); })); };
    redraw();
    return element;
  };

  const days = box((done) => [h('h3', {}, 'Trainingstage pro Woche'), h('div', { class: 'chips wrap' },
    Array.from({ length: BUILD.maxDays - BUILD.minDays + 1 }, (_, i) => BUILD.minDays + i)
      .map((n) => chip(`${n} Tage`, wishes.days === n, () => { wishes.days = n; done(); })))]);

  const areas = box((done) => {
    const picker = (key, other) => h('div', { class: 'chips wrap' }, Object.entries(AREAS).map(([id, area]) =>
      chip(area.name, wishes[key].includes(id), () => {
        wishes[key] = toggled(wishes[key], id);
        wishes[other] = wishes[other].filter((a) => a !== id);
        done();
      })));
    return [h('h3', {}, 'Schwerpunkte'), picker('focus', 'minor'), h('h3', {}, 'Weniger wichtig'), picker('minor', 'focus')];
  });

  const setsSummary = h('span');
  const showSets = () => { setsSummary.textContent = `Pro Übung: ${wishes.sets} × ${formatRange(wishes)}, ${formatDuration(wishes.restSec)} min Pause`; };
  const changed = () => { showSets(); save(); };
  showSets();
  const sets = h('details', { class: 'more' }, h('summary', {}, setsSummary), h('div', { class: 'form' },
    stepper({ label: 'Sätze', value: wishes.sets, min: 1, max: 10, mode: 'numeric', parse: whole, onchange: (v) => { if (v !== null) { wishes.sets = v; changed(); } } }),
    range({ min: 1, max: 100, mode: 'numeric', parse: whole }, 'Wiederholungen', 'repMin', 'repMax'),
    stepper({ label: 'Pause', unit: 'min', value: wishes.restSec, step: 15, min: 0, max: 900, format: formatDuration, parse: parseDuration,
      onchange: (v) => { if (v !== null) { wishes.restSec = v; changed(); } } })));

  const equipment = box((done) => [h('h3', {}, 'Verfügbare Geräte'), h('div', { class: 'chips wrap' }, Object.entries(EQUIPMENT)
    .map(([id, name]) => chip(name, wishes.equipment.includes(id), () => { wishes.equipment = toggled(wishes.equipment, id); done(); })))]);

  const excluded = box((done) => [
    h('h3', {}, 'Diese Übungen nie vorschlagen'),
    h('div', { class: 'list' }, wishes.excluded.filter((id) => exercises.has(id)).map((id) => h('div', { class: 'row-group' },
      h('span', { class: 'row-text' }, exercises.get(id).name),
      button('Entfernen', () => { wishes.excluded = wishes.excluded.filter((e) => e !== id); done(); }, 'quiet small', { 'aria-label': `${exercises.get(id).name} wieder erlauben` })))),
    button('Übung ausschließen', safely(async () => {
      const exercise = await pickExercise('Übung ausschließen');
      if (!exercise) return;
      exercises.set(exercise.id, exercise); // könnte gerade erst angelegt worden sein
      wishes.excluded = [...new Set([...wishes.excluded, exercise.id])];
      done();
    })),
  ]);

  return {
    sections: [
      withDays && days,
      [h('h3', {}, 'Dauer pro Training'), ...range({ step: 5, min: 10, max: 240, unit: 'min', mode: 'numeric' }, 'Dauer', 'minMinutes', 'maxMinutes')],
      areas, sets, equipment, excluded,
    ].filter(Boolean),
    saved: () => queue,
  };
}

export function editWishes(wishes, exercises) {
  const form = wishesForm(structuredClone(wishes), exercises);
  return openSheet('Deine Wünsche', (close) => h('div', { class: 'form' },
    h('p', { class: 'muted' }, 'Der Coach richtet sich bei allen Plänen danach.'),
    form.sections,
    button('Fertig', () => close(), 'primary')), { tall: true }).then(form.saved);
}
