import { bodyFigure, dayMuscles } from '../body.js';
import { analyse, hintsOf, minutesOf } from '../coach.js';
import { forgetPlan, getIgnored, getWishes } from '../coach-store.js';
import { formatDuration, formatRange, formatTarget, isHold, parseDuration, parseNumber, plural } from '../format.js';
import { loadSessions } from '../progress-store.js';
import { activatePlan, activeWorkout, createPlan, deletePlan, exerciseMap, getPlan, listPlans, localDate, newId, newItem, savePlan, startWorkout, swapItem } from '../store.js';
import { swipeToDelete } from '../swipe.js';
import { askText, button, card, confirmSheet, emptyState, h, header, icon, iconButton, openSheet, row, safely, stepper, toast, topBar } from '../ui.js';
import { pickExercise } from './exercises.js';
import { openProgress, sparkline } from './progress.js';
import { showTechnique, withTechnique } from './technique.js';

const move = (list, from, to) => {
  if (to < 0 || to >= list.length) return;
  list.splice(to, 0, ...list.splice(from, 1));
};

const WEEKDAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

export const daySize = (items) => `${plural(items.length, 'Übung', 'Übungen')}${items.length ? `, ca. ${minutesOf(items)} min` : ''}`;

// Kopf eines Trainingstags: Name und Zusatz links, Körperfigur rechts. title ist eine fertige Überschrift.
export const dayHead = (title, sub, items, exercises, kicker) => h('div', { class: 'day-head' },
  h('div', {}, kicker && h('p', { class: 'kicker' }, kicker), title, h('p', { class: 'muted' }, sub)),
  bodyFigure(dayMuscles(items, exercises)));

let cameFrom = null; // wohin „Zurück“ in der Ansicht eines Trainingstags führt
export function openDay(planId, dayId) {
  cameFrom = location.hash;
  location.hash = `#/plaene/${planId}/${dayId}`;
}

// Kacheln aller Tage mit Körperfigur, Name und Wochentag. Ohne Wochentag steht dort die Zahl der Übungen.
const dayTiles = (plan, exercises) => {
  const tiles = h('div', { class: 'day-tiles' }, plan.days.map((day) => h('button', {
    type: 'button', class: 'day-tile', onclick: () => openDay(plan.id, day.id),
  }, bodyFigure(dayMuscles(day.items, exercises)), h('span', { class: 'day-name' }, day.name),
  h('span', { class: 'muted' }, day.weekdays?.length ? day.weekdays.map((n) => WEEKDAYS[n - 1].slice(0, 2)).join(', ') : plural(day.items.length, 'Übung', 'Übungen')))));
  tiles.style.setProperty('--columns', { 1: 1, 2: 2, 4: 2 }[plan.days.length] ?? 3);
  return tiles;
};

// Zeile „Plan prüfen“ mit der Zahl der offenen Hinweise. Ohne Übungen gibt es nichts zu prüfen.
async function checkRow(plan, exercises) {
  if (!plan.days.some((d) => d.items.length)) return null;
  const [wishes, ignored] = await Promise.all([getWishes(), getIgnored(plan.id)]);
  const result = analyse(plan, exercises, wishes);
  const count = hintsOf(result, ignored).open.length + result.missing.length;
  return h('a', { class: 'check-row', href: `#/coach/${plan.id}` }, h('span', {}, 'Plan prüfen'),
    h('span', { class: count ? 'check-count open' : 'check-count' }, count ? plural(count, 'Hinweis', 'Hinweise') : 'Keine Hinweise', icon('next')));
}

// Fragt nach und löscht. Liefert true, wenn der Plan weg ist.
async function erasePlan(plan) {
  const ok = await confirmSheet('Plan löschen?',
    `„${plan.name}“ wird endgültig gelöscht.${plan.active ? ' Danach ist kein Plan aktiv.' : ''} Deine bisherigen Trainings bleiben im Verlauf.`, 'Plan löschen', true);
  if (!ok) return false;
  await deletePlan(plan.id);
  await forgetPlan(plan.id);
  return true;
}

export async function renderPlans(root) {
  await queue;
  const [plans, exercises] = await Promise.all([listPlans(), exerciseMap()]);
  const create = safely(async () => {
    const name = await askText('Neuer Plan', '', 'Name des Plans', 'Anlegen');
    if (name) location.hash = `#/plaene/${(await createPlan(name)).id}`;
  });
  const active = plans.find((p) => p.active);
  const swipe = (plan, content) => swipeToDelete(content, `${plan.name} löschen`, () => erasePlan(plan), () => renderPlans(root));
  root.replaceChildren(
    header('Pläne'),
    active ? swipe(active, card('',
      h('a', { class: 'plan-head', href: `#/plaene/${active.id}` }, h('h2', {}, active.name), h('span', { class: 'tag' }, 'Aktiv')),
      active.days.length ? dayTiles(active, exercises) : h('p', { class: 'muted' }, 'Noch keine Tage. Tippe auf den Namen, um den Plan zu füllen.'),
      await checkRow(active, exercises))) : '',
    ...plans.filter((p) => p !== active).map((plan) =>
      swipe(plan, row(plan.name, plural(plan.days.length, 'Tag', 'Tage'), `#/plaene/${plan.id}`, { boxed: true }))),
    plans.length ? '' : emptyState('Du hast noch keinen Plan. Lege einen an, dann kannst du trainieren.'),
    h('div', { class: 'bottom-action stack' },
      button('Plan vom Coach erstellen lassen', () => { location.hash = '#/erstellen'; }, 'primary big'),
      button('Leeren Plan anlegen', create, 'secondary big')));
}

export async function renderPlan(root, planId) {
  await queue;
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
    cameFrom = `#/plaene/${plan.id}`;
    location.hash = `#/plaene/${plan.id}/${day.id}/aendern`;
  });
  const activate = safely(async () => {
    await activatePlan(plan.id);
    toast('Dieser Plan ist jetzt aktiv');
    await redraw();
  });
  const erase = safely(async () => {
    if (await erasePlan(plan)) location.hash = '#/plaene';
  });

  root.replaceChildren(
    ...header(plan.name, { back: '#/plaene', sub: plan.active ? 'Aktiver Plan' : null, action: button('Umbenennen', rename, 'quiet') }),
    !plan.active ? button('Diesen Plan verwenden', activate, 'primary big') : '',
    card('', h('h2', {}, 'Tage'),
      plan.days.length ? dayTiles(plan, exercises) : h('p', { class: 'muted' }, 'Noch keine Tage.'),
      await checkRow(plan, exercises)),
    button('Tag hinzufügen', addDay),
    card('', h('h2', {}, 'Geplante Einheiten pro Woche'),
      stepper({
        label: 'Einheiten', value: plan.sessionsPerWeek, min: 1, max: 14, mode: 'numeric',
        onchange: safeSave(plan, (value) => { plan.sessionsPerWeek = Math.round(value); }),
      })),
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

// Ansicht eines Trainingstags: Übungen mit kleiner Kurve und „Training starten“. Geändert wird hinter „Ändern“.
export async function renderDay(root, planId, dayId) {
  await queue;
  const [plan, exercises, running, sessions] = await Promise.all([getPlan(planId), exerciseMap(), activeWorkout(), loadSessions()]);
  const day = plan?.days.find((d) => d.id === dayId);
  if (!day) { location.replace(plan ? `#/plaene/${planId}` : '#/plaene'); return; }
  const today = localDate();
  const change = `#/plaene/${planId}/${dayId}/aendern`;
  const back = cameFrom ?? `#/plaene/${planId}`;

  const line = (item) => {
    const exercise = exercises.get(item.exerciseId);
    const name = exercise?.name ?? 'Unbekannte Übung';
    const done = sessions.get(item.exerciseId);
    const trained = exercise && done?.some((s) => s.done);
    const spark = trained && sparkline(done, exercise, today);
    return withTechnique(exercise, name, row(name, `${item.sets} × ${formatRange(item, exercise)}`,
      () => (trained ? openProgress(item.exerciseId) : showTechnique(exercise, name)),
      { trailing: spark || '', label: `${name}, ${trained ? 'Fortschritt' : 'Technik'} zeigen` }));
  };
  const start = safely(async () => {
    await startWorkout(plan, day);
    location.hash = '#/workout';
  });
  const activate = safely(async () => {
    await activatePlan(plan.id);
    toast('Dieser Plan ist jetzt aktiv');
    if (root.isConnected) await renderDay(root, planId, dayId);
  });
  const action = running ? button('Training fortsetzen', () => { location.hash = '#/workout'; }, 'primary big')
    : !day.items.length ? button('Übungen hinzufügen', () => { location.hash = change; }, 'primary big')
      : plan.active ? button('Training starten', start, 'primary big')
        : [h('p', { class: 'muted' }, 'Trainieren kannst du mit dem aktiven Plan.'), button('Diesen Plan verwenden', activate, 'secondary big')];

  root.replaceChildren(
    topBar(plan.name, { back, action: h('a', { class: 'btn quiet small', href: change }, 'Ändern') }),
    dayHead(h('h1', {}, day.name), daySize(day.items), day.items, exercises),
    day.items.length ? card('rows', h('div', { class: 'list' }, day.items.map(line))) : emptyState('Noch keine Übungen an diesem Tag.'),
    h('div', { class: 'bottom-action stack' }, action));
}

export async function renderDayEdit(root, planId, dayId) {
  await queue;
  const [plan, exercises] = await Promise.all([getPlan(planId), exerciseMap()]);
  const day = plan?.days.find((d) => d.id === dayId);
  if (!day) { location.replace(plan ? `#/plaene/${planId}` : '#/plaene'); return; }
  const redraw = () => renderDayEdit(root, planId, dayId);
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
    if (root.isConnected && location.hash === `#/plaene/${planId}/${dayId}/aendern`) await redraw();
  }

  root.replaceChildren(
    ...header(day.name, { back: `#/plaene/${planId}/${dayId}`, sub: 'Tag ändern', action: button('Umbenennen', rename, 'quiet') }),
    day.items.length
      ? card('rows', h('div', { class: 'list' }, day.items.map((item, i) => {
        const name = exercises.get(item.exerciseId)?.name ?? 'Unbekannte Übung';
        const shift = (offset) => safely(async () => { move(day.items, i, i + offset); await saveAndRedraw(); });
        return withTechnique(exercises.get(item.exerciseId), name,
          row(name, formatTarget(item, exercises.get(item.exerciseId)), safely(() => edit(item)), { trailing: '' }),
          iconButton('up', `${name} nach oben`, shift(-1), { disabled: i === 0 }),
          iconButton('down', `${name} nach unten`, shift(1), { disabled: i === day.items.length - 1 }));
      })))
      : emptyState('Noch keine Übungen an diesem Tag.'),
    button('Übung hinzufügen', add, day.items.length ? 'secondary' : 'primary'),
    card('', h('h2', {}, 'Wochentage (freiwillig)'),
      h('p', { class: 'muted' }, 'Hilft dem Coach zu erkennen, ob ein Muskel an zwei Tagen hintereinander dran ist.'),
      weekdayPicker(plan, day)),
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
