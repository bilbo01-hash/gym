// Wischen von rechts nach links legt „Löschen“ frei, wie in der Mitteilungszentrale. Weit gewischt, kommt die Frage sofort.
// Bewegt wird nur transform, das läuft auf dem iPhone flüssig.
import { h, safely } from './ui.js';

const OPEN = 96; // so weit bleibt die Zeile offen stehen
const SLOP = 8; // erst danach steht fest, ob gewischt oder gescrollt wird
const FULL = .6; // ab diesem Anteil der Breite kommt die Frage ohne Tippen
const FLICK = .4; // Punkte pro Millisekunde: ein schneller Wisch reicht auch auf kurzem Weg

let opened = null; // es ist immer höchstens eine Zeile offen
document.addEventListener('pointerdown', (event) => {
  if (opened && !opened.element.contains(event.target)) opened.close();
}, true);

// ask() liefert true, wenn wirklich gelöscht wurde. done() läuft, sobald die Zeile verschwunden ist.
export function swipeToDelete(content, label, ask, done) {
  const action = h('button', { type: 'button', class: 'swipe-action', 'aria-label': label }, h('span', {}, 'Löschen'));
  const track = h('div', { class: 'swipe-track' }, content, action);
  const element = h('div', { class: 'swipe' }, track);
  let offset = 0;
  let drag = null;
  let moved = false; // nach dem Wischen darf das Loslassen nichts öffnen

  const place = (x) => { offset = x; track.style.transform = x ? `translate3d(${x}px, 0, 0)` : ''; };
  const settle = (x) => {
    track.classList.remove('dragging');
    place(x);
    action.inert = !x;
    if (x) opened = self;
    else if (opened === self) opened = null;
  };
  const self = { element, close: () => settle(0) };

  const remove = safely(async () => {
    if (!(await ask())) { settle(0); return; }
    if (opened === self) opened = null;
    element.inert = true;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const { height } = element.getBoundingClientRect();
    const gap = parseFloat(getComputedStyle(element.parentElement).rowGap) || 0;
    place(-element.offsetWidth * 2 - OPEN); // Zeile und rote Fläche gleiten zusammen hinaus
    // Die Zeilen darunter rücken weich nach.
    await element.animate([{ height: `${height}px`, marginBottom: 0 }, { height: 0, marginBottom: `${-gap}px` }],
      { duration: still ? 0 : 340, delay: still ? 0 : 140, easing: 'cubic-bezier(.32, .72, 0, 1)', fill: 'forwards' }).finished;
    await done();
  });
  action.addEventListener('click', remove);

  element.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button) return;
    moved = false;
    if (action.contains(event.target)) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, from: offset, active: false, last: event.clientX, time: event.timeStamp, speed: 0 };
  });
  element.addEventListener('pointermove', (event) => {
    if (event.pointerId !== drag?.id) return;
    const dx = event.clientX - drag.x;
    if (!drag.active) {
      if (Math.abs(event.clientY - drag.y) > SLOP) { drag = null; return; }
      if (Math.abs(dx) < SLOP) return;
      drag.active = moved = true;
      drag.x += Math.sign(dx) * SLOP; // ohne Sprung beginnen
      track.classList.add('dragging');
      element.setPointerCapture(event.pointerId);
    }
    const time = event.timeStamp - drag.time;
    if (time > 0) drag.speed = .6 * ((event.clientX - drag.last) / time) + .4 * drag.speed;
    drag.last = event.clientX;
    drag.time = event.timeStamp;
    const x = drag.from + event.clientX - drag.x;
    place(x > 0 ? x * .15 : x); // nach rechts gibt sie nur ein wenig nach
  });
  const end = (event) => {
    if (event.pointerId !== drag?.id) return;
    const { active, from } = drag;
    const speed = event.timeStamp - drag.time > 80 ? 0 : drag.speed; // vor dem Loslassen angehalten
    drag = null;
    if (!active) {
      if (from) { moved = true; settle(0); } // Tippen auf eine offene Zeile schließt sie nur
      return;
    }
    const full = event.type === 'pointerup' && offset < -element.offsetWidth * FULL;
    const open = full || speed < -FLICK || (speed < FLICK && offset < -OPEN / 2);
    settle(open ? -OPEN : 0);
    if (full) remove();
  };
  element.addEventListener('pointerup', end);
  element.addEventListener('pointercancel', end);
  element.addEventListener('click', (event) => {
    if (!moved || action.contains(event.target)) return;
    moved = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);
  element.addEventListener('dragstart', (event) => event.preventDefault());
  action.inert = true;
  return element;
}
