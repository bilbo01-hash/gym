import { bodyFigure, dayMuscles } from '../body.js';
import { forgetPlan } from '../coach-store.js';
import { formatDuration, formatTarget, isHold, parseDuration, parseNumber, plural } from '../format.js';
import { activatePlan, createPlan, deletePlan, exerciseMap, getPlan, listPlans, newId, newItem, savePlan, swapItem } from '../store.js';
import { askText, button, confirmSheet, emptyState, h, header, iconButton, openSheet, row, safely, stepper, toast } from '../ui.js';
import { pickExercise } from './exercises.js';
import { withTechnique } from './technique.js';

const move = (list, from, to) => {
  if (to < 0 || to >= list.length) return;
  list.splice(to, 0, ...list.splice(from, 1));
};

// Karte eines Trainingstags mit Körperfigur. Wird auch auf der Startseite benutzt.
export function dayCard(day, exercises, target, label) {
  const names = day.items.map((i) => exercises.get(i.exerciseId)?.name ?? 'Unbekannte Übung').join(', ');
  const card = row(day.name, [h('span', {}, plural(day.items.length, 'Übung', 'Übungen')), names && h('span', { class: 'card-names' }, names)],
    target, { trailing: bodyFigure(dayMuscles(day.items, exercises)), label });
  card.classList.add('card');
  return card;
}

export async function renderPlans(root) {
  const plans = await listPlans();
  const create = safely(async () => {
    const name = await askText('Neuer Plan', '', 'Name des Plans', 'Anlegen');
    if (name) location.hash = `#/plaene/${(await createPlan(name)).id}`;
  });
  root.replaceChildren(
    header('Pläne'),
    plans.length
      ? h('div', { class: 'list' }, plans.map((plan) => row(plan.name,
        `${plan.active ? 'Aktiver Plan · ' : ''}${plural(plan.days.length, 'Tag', 'Tage')}`, `#/plaene/${plan.id}`)))
      : emptyState('Du hast noch keinen Plan. Lege einen an, dann kannst du trainieren.'),
    h('div', { class: 'bottom-action stack' },
      button('Plan vom Coach erstellen lassen', () => { location.hash = '#/erstellen'; }, 'primary'),
      button('Leeren Plan anlegen', create)));
}

export async function renderPlan(root, planId) {
  const [plan, exercises] = await Promise.all([getPlan(planId), exerciseMap()]);
  if (!plan) { location.replace('#/plaene'); return; }
  const redraw = () => renderPlan(root, planId);
  const rename = safely(async () => {
    const name = await askText('Plan umbenennen', plan.name, 'Name des Plans');
    if (!name) return;
    await savePlan({ ...plan, name });
    await redraw();
  });
  const addDay = safely(async () => {
    const name = await askText('Neuer Tag', `Tag ${plan.days.length + 1}`, 'Name des Tages', 'Anlegen');
    if (!name) return;
    const day = { id: newId(), name, items: [] };
    plan.days.push(day);
    await savePlan(plan);
    location.hash = `#/plaene/${plan.id}/${day.id}`;
  });
  const activate = safely(async () => {
    await activatePlan(plan.id);
    toast('Dieser Plan ist jetzt aktiv');
    await redraw();
  });
  const erase = safely(async () => {
    const ok = await confirmSheet('Plan löschen?',
      `„${plan.name}“ wird endgültig gelöscht. Deine bisherigen Trainings bleiben im Verlauf.`, 'Plan löschen', true);
    if (!ok) return;
    await deletePlan(plan.id);
    await forgetPlan(plan.id);
    location.hash = '#/plaene';
  });

  root.replaceChildren(
    header(plan.name, { back: '#/plaene', sub: plan.active ? 'Aktiver Plan' : null, action: button('Umbenennen', rename, 'quiet') }),
    !plan.active ? button('Diesen Plan verwenden', activate, 'primary') : '',
    button('Plan prüfen', () => { location.hash = `#/coach/${plan.id}`; }),
    h('h2', {}, 'Tage'),
    plan.days.length
      ? h('div', { class: 'cards' }, plan.days.map((day) => dayCard(day, exercises, `#/plaene/${plan.id}/${day.id}`)))
      : emptyState('Noch keine Tage.'),
    button('Tag hinzufügen', addDay),
    h('h2', {}, 'Geplante Einheiten pro Woche'),
    stepper({
      label: 'Einheiten', value: plan.sessionsPerWeek, min: 1, max: 14, mode: 'numeric',
      onchange: safeSave(plan, (value) => { plan.sessionsPerWeek = Math.round(value); }),
    }),
    button('Plan löschen', erase, 'quiet danger-text'));
}

// Speichert Änderungen nacheinander, damit schnelles Tippen nichts durcheinanderbringt.
let queue = Promise.resolve();
export const pendingSaves = () => queue;

function safeSave(plan, change) {
  return (value) => {
    change(value);
    const snapshot = structuredClone(plan);
    queue = queue.then(() => savePlan(snapshot)).catch((error) => {
      console.error(error);
      toast('Der Plan konnte nicht gespeichert werden.', true);
    });
  };
}

const WEEKDAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

// weekdays: Liste aus 1 (Montag) bis 7 (Sonntag). Reihenfolge und Häufigkeit der Tage ändert das nicht.
function weekdayPicker(plan, day) {
  const toggle = safeSave(plan, (n) => {
    const chosen = day.weekdays ?? [];
    day.weekdays = chosen.includes(n) ? chosen.filter((w) => w !== n) : [...chosen, n].sort();
  });
  return h('div', { class: 'weekdays' }, WEEKDAYS.map((name, i) => h('button', {
    type: 'button', class: 'chip', 'aria-label': name, 'aria-pressed': String((day.weekdays ?? []).includes(i + 1)),
    onclick: (event) => {
      toggle(i + 1);
      event.currentTarget.setAttribute('aria-pressed', String(day.weekdays.includes(i + 1)));
    },
  }, name.slice(0, 2))));
}

export async function renderDay(root, planId, dayId) {
  await queue;
  const [plan, exercises] = await Promise.all([getPlan(planId), exerciseMap()]);
  const day = plan?.days.find((d) => d.id === dayId);
  if (!day) { location.replace(plan ? `#/plaene/${planId}` : '#/plaene'); return; }
  const redraw = () => renderDay(root, planId, dayId);
  const saveAndRedraw = async () => { await savePlan(plan); await redraw(); };

  const rename = safely(async () => {
    const name = await askText('Tag umbenennen', day.name, 'Name des Tages');
    if (!name) return;
    day.name = name;
    await saveAndRedraw();
  });
  const add = safely(async () => {
    const exercise = await pickExercise('Übung hinzufügen');
    if (!exercise) return;
    const item = newItem(exercise);
    day.items.push(item);
    await saveAndRedraw();
    await edit(item);
  });
  const moveDay = (offset) => safely(async () => {
    const index = plan.days.indexOf(day);
    move(plan.days, index, index + offset);
    await saveAndRedraw();
    toast(`Jetzt Tag ${plan.days.indexOf(day) + 1} von ${plan.days.length}`);
  });
  const erase = safely(async () => {
    const ok = await confirmSheet('Tag löschen?',
      `„${day.name}“ wird aus dem Plan gelöscht. Deine bisherigen Trainings bleiben im Verlauf.`, 'Tag löschen', true);
    if (!ok) return;
    plan.days = plan.days.filter((d) => d !== day);
    await savePlan(plan);
    location.hash = `#/plaene/${planId}`;
  });

  async function edit(item) {
    const save = (change) => safeSave(plan, change);
    const name = () => exercises.get(item.exerciseId)?.name ?? 'Übung';
    const action = await openSheet(name(), (close) => {
      // "von" und "bis" schieben sich gegenseitig mit, damit der Bereich immer stimmt.
      const hold = isHold(exercises.get(item.exerciseId));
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
        h('div', { class: 'stack' },
          button('Fertig', () => close(), 'primary'),
          button('Andere Übung wählen', () => close('swap')),
          button('Aus dem Tag entfernen', () => close('remove'), 'quiet danger-text')),
      ];
    });
    await queue;
    if (action === 'swap') {
      const exercise = await pickExercise('Andere Übung wählen');
      if (exercise) Object.assign(item, swapItem(item, exercises.get(item.exerciseId), exercise));
    }
    if (action === 'remove') day.items = day.items.filter((i) => i !== item);
    if (action) await savePlan(plan);
    if (root.isConnected && location.hash === `#/plaene/${planId}/${dayId}`) await redraw();
  }

  root.replaceChildren(
    header(day.name, { back: `#/plaene/${planId}`, sub: plan.name, action: button('Umbenennen', rename, 'quiet') }),
    day.items.length
      ? h('div', { class: 'list' }, day.items.map((item, i) => {
        const name = exercises.get(item.exerciseId)?.name ?? 'Unbekannte Übung';
        const shift = (offset) => safely(async () => { move(day.items, i, i + offset); await saveAndRedraw(); });
        return withTechnique(exercises.get(item.exerciseId), name,
          row(name, formatTarget(item, exercises.get(item.exerciseId)), safely(() => edit(item)), { trailing: '' }),
          iconButton('up', `${name} nach oben`, shift(-1), { disabled: i === 0 }),
          iconButton('down', `${name} nach unten`, shift(1), { disabled: i === day.items.length - 1 }));
      }))
      : emptyState('Noch keine Übungen an diesem Tag.'),
    button('Übung hinzufügen', add, day.items.length ? 'secondary' : 'primary'),
    h('h2', {}, 'Wochentage (freiwillig)'),
    h('p', { class: 'muted' }, 'Hilft dem Coach zu erkennen, ob ein Muskel an zwei Tagen hintereinander dran ist.'),
    weekdayPicker(plan, day),
    plan.days.length > 1
      ? h('div', { class: 'pair' },
        button('Tag früher', moveDay(-1), 'secondary', { disabled: plan.days[0] === day }),
        button('Tag später', moveDay(1), 'secondary', { disabled: plan.days.at(-1) === day }))
      : '',
    button('Tag löschen', erase, 'quiet danger-text'));
}

function whole(text) {
  const value = parseNumber(text);
  return value === null ? null : Math.round(value);
}
