// Kleine Bausteine für die Oberfläche. Texte landen immer als Text im Dokument, nie als HTML.
import { formatNumber, parseNumber } from './format.js';

export function h(tag, props = {}, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) element.addEventListener(key.slice(2), value);
    else if (key === 'class') element.className = value;
    else if (key === 'value') element.value = value;
    else element.setAttribute(key, value === true ? '' : value);
  }
  element.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  return element;
}

const ICONS = {
  training: '<path d="M7 7v10M17 7v10M4 9.5v5M20 9.5v5M7 12h10"/>',
  plan: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  history: '<path d="M4 5v4h4M4.6 9a8 8 0 1 1-.6 3M12 8v4.5l3 1.5"/>',
  exercises: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  back: '<path d="m14.5 5-7 7 7 7"/>',
  next: '<path d="m9.5 5 7 7-7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11.5v4.5M12 8h.01"/>',
  up: '<path d="m5 14.5 7-7 7 7"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
  pause: '<path d="M9 6v12M15 6v12"/>',
  down: '<path d="m5 9.5 7 7 7-7"/>',
  flame: '<path d="M11.8 2.2c.4 3.1 2 4.8 3.7 6.7 1.7 1.9 3 3.8 3 6.4a6.5 6.5 0 0 1-13 0c0-2.3 1-4.2 2.4-5.5.2 1.5.8 2.5 1.8 3.1-.4-3.8.2-7.6 2.1-10.7z" fill="currentColor"/>',
  joker: '<rect x="5" y="2.5" width="14" height="19" rx="3"/><path class="star" d="m12 7.5 1.4 2.9 3.1.4-2.3 2.2.6 3.2-2.8-1.6-2.8 1.6.6-3.2-2.3-2.2 3.1-.4z"/>',
};

export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  svg.innerHTML = ICONS[name]; // nur feste Zeichnungen von oben
  return svg;
}

export const button = (label, onclick, kind = 'secondary', props = {}) =>
  h('button', { type: 'button', class: `btn ${kind}`, onclick, ...props }, label);

export const iconButton = (name, label, onclick, props = {}) =>
  h('button', { type: 'button', class: 'icon-btn', 'aria-label': label, onclick, ...props }, icon(name));

export function header(title, { back, action, sub } = {}) {
  return h('header', { class: 'top' },
    back && h('a', { class: 'icon-btn', href: back, 'aria-label': 'Zurück' }, icon('back')),
    h('div', { class: 'top-text' }, h('h1', {}, title), sub && h('p', { class: 'muted' }, sub)),
    action);
}

// Antippbare Zeile mit Titel, Zusatztext und Pfeil, auf Wunsch mit Bild davor.
export function row(title, sub, target, { leading, trailing = icon('next'), label } = {}) {
  const content = [
    leading,
    h('span', { class: 'row-text' }, h('span', { class: 'row-title' }, title), sub && h('span', { class: 'muted' }, sub)),
    trailing,
  ];
  return typeof target === 'string'
    ? h('a', { class: 'row', href: target, 'aria-label': label }, content)
    : h('button', { type: 'button', class: 'row', onclick: target, 'aria-label': label }, content);
}

let toastTimer;
export function toast(message, isError = false) {
  const box = document.getElementById('toast');
  // Offene Dialoge liegen über allem, deshalb wandert die Meldung mit hinein.
  const dialogs = document.querySelectorAll('dialog[open]');
  (dialogs[dialogs.length - 1] ?? document.body).append(box);
  box.textContent = message;
  box.className = isError ? 'show error' : 'show';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.className = ''; }, isError ? 7000 : 2600);
}

export function reportError(error) {
  console.error(error);
  toast(error?.userMessage ?? 'Das hat nicht geklappt. Bitte versuche es noch einmal.', true);
}

// Führt eine Aktion aus und zeigt Fehler sichtbar an. Doppeltes Antippen wird ignoriert.
export function safely(action) {
  let busy = false;
  return async (...args) => {
    if (busy) return;
    busy = true;
    try {
      await action(...args);
    } catch (error) {
      reportError(error);
    } finally {
      busy = false;
    }
  };
}

// Fenster, das von unten hereinkommt. build(close) liefert den Inhalt.
export function openSheet(title, build, { tall = false } = {}) {
  return new Promise((resolve) => {
    let result;
    const dialog = h('dialog', { class: tall ? 'sheet tall' : 'sheet', 'aria-label': title });
    const close = (value) => { result = value; dialog.close(); };
    dialog.append(
      h('div', { class: 'sheet-head' },
        h('h2', { tabindex: '-1', autofocus: true }, title),
        button('Schließen', () => close(), 'quiet')),
      h('div', { class: 'sheet-body' }, build(close)));
    dialog.addEventListener('click', (event) => { if (event.target === dialog) close(); });
    dialog.addEventListener('close', () => {
      const box = document.getElementById('toast');
      if (dialog.contains(box)) document.body.append(box);
      dialog.remove();
      resolve(result);
    });
    document.body.append(dialog);
    dialog.showModal();
  });
}

export const closeSheets = () => document.querySelectorAll('dialog[open]').forEach((d) => d.close());

export const confirmSheet = (title, text, okLabel, danger = false) =>
  openSheet(title, (close) => [
    h('p', {}, text),
    h('div', { class: 'stack' },
      button(okLabel, () => close(true), danger ? 'danger' : 'primary'),
      button('Abbrechen', () => close(false))),
  ]).then(Boolean);

export const askText = (title, value, label, okLabel = 'Speichern') =>
  openSheet(title, (close) => {
    const input = h('input', { type: 'text', value, maxlength: 60, 'aria-label': label, enterkeyhint: 'done', autocomplete: 'off' });
    const error = h('p', { class: 'field-error', 'aria-live': 'polite' });
    const submit = () => {
      const text = input.value.trim();
      if (text) close(text);
      else error.textContent = 'Bitte gib einen Namen ein.';
    };
    input.addEventListener('keydown', (event) => { if (event.key === 'Enter') submit(); });
    input.addEventListener('input', () => { error.textContent = ''; });
    return [h('label', { class: 'field' }, label, input), error, button(okLabel, submit, 'primary')];
  });

// Große Plus- und Minustasten mit antippbarem Wert dazwischen. Gedrückt halten zählt weiter.
export function stepper({ label, value, unit = '', step = 1, min = 0, max = 999, format = formatNumber, parse = parseNumber, mode = 'decimal', onchange }) {
  let current = value;
  const input = h('input', {
    type: 'text', inputmode: mode, 'aria-label': unit ? `${label} in ${unit}` : label, autocomplete: 'off', enterkeyhint: 'done',
    placeholder: '–',
  });
  const show = () => {
    input.value = current === null ? '' : format(current);
    input.style.width = `${Math.max(2, input.value.length) + 0.6}ch`;
  };
  const set = (next) => {
    current = next === null ? null : Math.min(max, Math.max(min, Math.round(next * 100) / 100));
    show();
    onchange(current);
  };
  const bump = (direction) => set((current ?? 0) + direction * step);

  input.addEventListener('focus', () => setTimeout(() => input.select(), 0));
  input.addEventListener('input', () => {
    input.style.width = `${Math.max(2, input.value.length) + 0.6}ch`;
    const typed = parse(input.value);
    if (typed !== null && typed >= min && typed <= max) onchange(current = typed);
  });
  input.addEventListener('blur', () => {
    const typed = parse(input.value);
    if (typed === null) show();
    else set(typed);
  });
  input.addEventListener('keydown', (event) => { if (event.key === 'Enter') input.blur(); });

  const key = (name, text, direction) => {
    let delay;
    let repeat;
    let held = false;
    const release = () => { clearTimeout(delay); clearInterval(repeat); };
    return h('button', {
      type: 'button', class: 'step', 'aria-label': `${label} ${text}`,
      onpointerdown: () => {
        held = false;
        delay = setTimeout(() => { held = true; repeat = setInterval(() => (input.isConnected ? bump(direction) : release()), 110); }, 450);
      },
      onpointerup: release, onpointercancel: release, onpointerleave: release,
      oncontextmenu: (event) => event.preventDefault(),
      onclick: () => { if (!held) bump(direction); held = false; },
    }, icon(name));
  };

  show();
  const element = h('div', { class: 'stepper' },
    key('minus', 'verringern', -1),
    h('label', { class: 'step-value' }, h('span', { class: 'step-number' }, input, unit && h('span', { class: 'unit' }, unit)),
      h('span', { class: 'step-label' }, label)),
    key('plus', 'erhöhen', 1));
  element.show = (next) => { current = next; show(); }; // Wert von außen setzen, ohne onchange
  return element;
}

export function chips(options, selected, onselect) {
  return h('div', { class: 'chips' }, options.map(([value, label]) =>
    h('button', { type: 'button', class: 'chip', 'aria-pressed': String(value === selected), onclick: () => onselect(value) }, label)));
}

export const emptyState = (text, action) => h('div', { class: 'empty' }, h('p', {}, text), action);
