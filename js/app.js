import { DataTooNewError } from './db.js';
import { formatDuration } from './format.js';
import { activeWorkout, localDate, seed } from './store.js';
import { currentTimer, extendTimer, loadTimer, onTimer, partLeft, secondsLeft, stopTimer } from './timer.js';
import { button, closeSheets, h, icon, reportError, restBar } from './ui.js';
import { initUpdates } from './update.js';
import { renderCoach } from './views/coach.js';
import { renderCreate } from './views/create.js';
import { renderExercises } from './views/exercises.js';
import { renderHistory, renderHistoryEntry } from './views/history.js';
import { renderHome } from './views/home.js';
import { renderDay, renderDayEdit, renderPlan, renderPlans } from './views/plans.js';
import { renderExerciseProgress, renderProgress } from './views/progress.js';
import { renderSettings } from './views/settings.js';
import { renderWorkout } from './views/workout.js';

document.documentElement.classList.toggle('installed', navigator.standalone === true); // gibt es nur auf iPhone und iPad

const view = document.getElementById('view');
const tabs = document.getElementById('tabs');
const timerBar = document.getElementById('timer');

const TABS = [
  ['training', 'Training', 'training'],
  ['plaene', 'Pläne', 'plan'],
  ['verlauf', 'Verlauf', 'history'],
  ['uebungen', 'Übungen', 'exercises'],
];

const ROUTES = {
  training: [renderHome],
  workout: [renderWorkout],
  plaene: [renderPlans, renderPlan, renderDay, renderDayEdit], // …/Plan/Tag/aendern
  coach: [undefined, renderCoach],
  erstellen: [renderCreate],
  verlauf: [renderHistory, renderHistoryEntry],
  fortschritt: [renderProgress, renderExerciseProgress],
  uebungen: [renderExercises],
  einstellungen: [renderSettings],
};

const PARENT = { coach: 'plaene', erstellen: 'plaene', fortschritt: 'verlauf' }; // gehört zu diesem Tab

let cleanup = null;
let navigation = 0;
let shownDate = localDate();

async function navigate() {
  const [name, ...params] = location.hash.replace(/^#\//, '').split('/').map(decodeURIComponent);
  const render = params.length === 3 && params[2] !== 'aendern' ? null : ROUTES[name]?.[params.length];
  if (!render) { location.replace('#/training'); return; }
  const current = ++navigation;
  shownDate = localDate();
  closeSheets();
  cleanup?.();
  cleanup = null;
  document.body.classList.toggle('in-workout', name === 'workout');
  document.body.classList.toggle('no-tabs', name === 'coach' || (name === 'plaene' && params.length === 2) || (name === 'fortschritt' && params.length === 1)); // Trainingstag, Plan-Check, Kurve
  tabs.replaceChildren(...TABS.map(([id, label, symbol]) =>
    h('a', { href: `#/${id}`, 'aria-current': id === (PARENT[name] ?? name) ? 'page' : null }, icon(symbol), h('span', {}, label))));
  // Jede Ansicht zeichnet in ihren eigenen Rahmen, damit eine langsame alte keine neue überschreibt.
  const page = h('div', { class: 'page' });
  try {
    const done = await render(page, ...params);
    if (current !== navigation) { done?.(); return; }
    cleanup = done ?? null;
    view.replaceChildren(page);
    view.scrollTop = 0;
  } catch (error) {
    if (current !== navigation) return;
    view.replaceChildren(h('div', { class: 'empty' },
      h('p', {}, 'Diese Ansicht konnte nicht geladen werden. Deine Daten sind davon nicht betroffen.'),
      button('Noch einmal versuchen', navigate, 'primary')));
    reportError(error);
  }
}

// ---- Pausenleiste ----
// Im Training zeigt der Eingabebereich die Pause (views/workout.js), auf allen anderen Seiten diese Leiste.

const timeText = h('span', { class: 'timer-time' });
const timeLabel = h('span', { class: 'muted' });
const progress = restBar();
timerBar.append(
  h('div', { class: 'timer-text' }, h('div', { class: 'timer-line' }, timeText, timeLabel), progress),
  button('+30 s', () => extendTimer(30), 'secondary', { 'aria-label': 'Pause um 30 Sekunden verlängern' }),
  button('Beenden', stopTimer, 'secondary', { 'aria-label': 'Pause beenden' }));

onTimer(() => {
  const timer = currentTimer();
  timerBar.hidden = !timer;
  if (!timer) return;
  const left = secondsLeft(timer);
  const over = left <= 0;
  timerBar.classList.toggle('over', over);
  timeLabel.textContent = over ? 'seit Pausenende' : 'Pause';
  timeText.textContent = formatDuration(over ? Math.floor(-left) : Math.ceil(left));
  progress.set(partLeft(timer));
});

// ---- Start ----

function showStartError(error) {
  console.error(error);
  const text = error instanceof DataTooNewError
    ? 'Deine Daten stammen von einer neueren App-Version. Schließe die App ganz, stelle eine Internetverbindung her und öffne sie erneut.'
    : 'Die Datenbank lässt sich gerade nicht öffnen. Schließe die App ganz und öffne sie erneut. Lösche die App nicht vom Home-Bildschirm, sonst gehen deine Daten verloren.';
  view.replaceChildren(h('div', { class: 'empty' }, h('p', {}, text), button('Neu laden', () => location.reload(), 'primary')));
}

const withTimeout = (promise, ms) => Promise.race([
  promise, new Promise((_, reject) => { setTimeout(() => reject(new Error('Zeitüberschreitung')), ms); }),
]);

async function start() {
  try {
    await withTimeout(seed(), 10_000);
  } catch (error) {
    showStartError(error);
    initUpdates(() => {}).catch(console.error);
    return;
  }
  navigator.storage?.persist?.().catch(() => {});
  await loadTimer();
  window.addEventListener('hashchange', navigate);
  // Beim Öffnen direkt zurück ins laufende Training.
  if (!location.hash && (await activeWorkout())) history.replaceState(null, '', '#/workout');
  await navigate();
  initUpdates(() => { if (location.hash === '#/training') navigate(); }).catch(console.error);
}

// Bleibt die App über Mitternacht offen, stimmen Streak und Kalender sonst nicht mehr.
function refreshOnNewDay() {
  const outdated = shownDate !== localDate() && document.visibilityState === 'visible';
  if (outdated && ['#/training', '#/verlauf'].includes(location.hash) && !document.querySelector('dialog[open]')) navigate();
}
document.addEventListener('visibilitychange', refreshOnNewDay);
setInterval(refreshOnNewDay, 30_000);

// iOS lässt die Seite nach dem Schließen der Tastatur manchmal verschoben stehen.
document.addEventListener('focusout', () => setTimeout(() => window.scrollTo(0, 0), 50));

start();
