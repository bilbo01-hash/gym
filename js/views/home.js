import { exportIsDue } from '../backup.js';
import { formatRange, formatTime, plural } from '../format.js';
import { activePlan, activeWorkout, exerciseMap, finishedWorkouts, getMeta, nextDay, setsOf, startWorkout } from '../store.js';
import { button, emptyState, h, header, iconButton, row, safely } from '../ui.js';
import { applyUpdate, updateIsReady } from '../update.js';

const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent);

const notice = (title, text, action) =>
  h('section', { class: 'notice' }, h('h2', {}, title), h('p', {}, text), action);

export async function renderHome(root) {
  const [plan, running, workouts, exercises, lastExportAt] = await Promise.all([
    activePlan(), activeWorkout(), finishedWorkouts(), exerciseMap(), getMeta('lastExportAt'),
  ]);

  const start = (day) => safely(async () => {
    await startWorkout(plan, day);
    location.hash = '#/workout';
  });

  let main;
  if (running) {
    const sets = await setsOf(running.id);
    main = h('section', { class: 'hero' },
      h('p', { class: 'muted' }, `Läuft seit ${formatTime(running.startedAt)} Uhr`),
      h('h2', {}, running.dayName),
      h('p', {}, `${plural(sets.length, 'Satz', 'Sätze')} gespeichert`),
      button('Training fortsetzen', () => { location.hash = '#/workout'; }, 'primary big'));
  } else if (!plan) {
    main = emptyState('Du hast noch keinen aktiven Plan.', button('Zu den Plänen', () => { location.hash = '#/plaene'; }, 'primary'));
  } else {
    const usable = { ...plan, days: plan.days.filter((d) => d.items.length) };
    const next = nextDay(usable, workouts);
    main = next
      ? [
        h('section', { class: 'hero' },
          h('p', { class: 'muted' }, 'Als Nächstes dran'),
          h('h2', {}, next.name),
          h('ul', { class: 'preview' }, next.items.map((item) => h('li', {},
            h('span', {}, exercises.get(item.exerciseId)?.name ?? 'Unbekannte Übung'),
            h('span', { class: 'muted' }, `${item.sets} × ${formatRange(item)}`)))),
          button('Training starten', start(next), 'primary big')),
        usable.days.length > 1 ? h('h2', {}, 'Oder etwas anderes') : '',
        h('div', { class: 'list' }, usable.days.filter((d) => d !== next).map((day) =>
          row(day.name, `${plural(day.items.length, 'Übung', 'Übungen')}`, start(day), { label: `${day.name} starten` }))),
      ]
      : emptyState('Dein Plan hat noch keine Übungen.', button('Plan bearbeiten', () => { location.hash = `#/plaene/${plan.id}`; }, 'primary'));
  }

  root.replaceChildren(
    header('Training', { sub: plan?.name, action: iconButton('settings', 'Einstellungen', () => { location.hash = '#/einstellungen'; }) }),
    isIos() && !standalone()
      ? notice('Erst installieren, dann loslegen',
        'Tippe in Safari auf „Teilen“ und dann auf „Zum Home-Bildschirm“. Öffne die App danach nur noch über das Symbol. Was du hier in Safari einträgst, erscheint dort nicht.')
      : '',
    updateIsReady() && !running
      ? notice('Neue Version bereit', 'Deine Trainingsdaten bleiben erhalten.', button('Jetzt aktualisieren', safely(applyUpdate)))
      : '',
    ...[main].flat(),
    exportIsDue(lastExportAt, workouts)
      ? notice('Zeit für eine Sicherung', 'Löschst du die App oder verlierst du dein iPhone, sind nicht gesicherte Trainings weg.',
        button('Daten sichern', () => { location.hash = '#/einstellungen'; }))
      : '');
}

