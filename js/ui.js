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
  training: '<path d="M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12"/>',
  plan: '<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  history: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  exercises: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  settings: '<path d="M3 8h9M18 8h3M3 16h3M12 16h9"/><circle cx="15" cy="8" r="3"/><circle cx="9" cy="16" r="3"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  next: '<path d="M9 5l7 7-7 7"/>',
  plus: '<path d="M6 12h12M12 6v12"/>',
  minus: '<path d="M6 12h12"/>',
  close: '<path d="M7 7l10 10M17 7L7 17"/>',
  curve: '<path d="M3 17l6-6 4 3 8-8"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11.5v4.5M12 8h.01"/>',
  up: '<path d="m5 14.5 7-7 7 7"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
  pause: '<path d="M9 6v12M15 6v12"/>',
  swap: '<path d="M4 8.5h15M15 4.5l4 4-4 4M20 15.5H5M9 11.5l-4 4 4 4"/>',
  skip: '<path d="M6 6l8 6-8 6zM18 6v12"/>',
  down: '<path d="m5 9.5 7 7 7-7"/>',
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

// Runder Knopf auf der Seite, z. B. Einstellungen oder Kurve.
export const roundButton = (name, label, onclick) => iconButton(name, label, onclick, { class: 'icon-btn round' });

// Karte: die Grundfläche für alles, was zusammengehört. kind: 'tight' (flacher) oder 'feature' (hervorgehoben).
export const card = (kind, ...children) => h('section', { class: kind ? `card ${kind}` : 'card' }, children);

// Leiste oben auf Unterseiten: Zurück, Titel in der Mitte, rechts Platz für eine Aktion.
export const topBar = (title, { back, backLabel = 'Zurück', action } = {}) => h('header', { class: 'bar-top' },
  h('a', { class: 'icon-btn', href: back, 'aria-label': backLabel }, icon('back')), h('span', {}, title), action);

// Fortschrittsbalken der Pause. set(0 bis 1)
export function restBar() {
  const fill = h('div', {});
  const element = h('div', { class: 'rest-bar', 'aria-hidden': 'true' }, fill);
  element.set = (part) => { fill.style.transform = `scaleX(${Math.min(1, Math.max(0, part))})`; };
  return element;
}

// Kopf einer Seite. Mit back steht sub in der Leiste und der Titel darunter, sonst sub unter dem Titel. detail: Zeile unter dem Titel.
export function header(title, { back, action, sub, detail } = {}) {
  if (back) return [topBar(sub ?? '', { back, action }), h('div', { class: 'top-text' }, h('h1', {}, title), detail && h('p', { class: 'muted' }, detail))];
  return h('header', { class: 'top' },
    h('div', { class: 'top-text' }, h('h1', {}, title), sub && h('p', { class: 'muted' }, sub)),
    action);
}

// Antippbare Zeile mit Titel, Zusatztext und Pfeil, auf Wunsch mit Bild davor.
export function row(title, sub, target, { leading, trailing = icon('next'), label, boxed = false } = {}) {
  const kind = boxed ? 'row boxed' : 'row';
  const content = [
    leading,
    h('span', { class: 'row-text' }, h('span', { class: 'row-title' }, title), sub && h('span', { class: 'muted' }, sub)),
    trailing,
  ];
  return typeof target === 'string'
    ? h('a', { class: kind, href: target, 'aria-label': label }, content)
    : h('button', { type: 'button', class: kind, onclick: target, 'aria-label': label }, content);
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

// Fenster, das von unten hereinkommt. build(close) liefert den Inhalt. full: ganzer Bildschirm mit Zurück-Pfeil wie eine Unterseite.
export function openSheet(title, build, { tall = false, full = false, label = title } = {}) {
  return new Promise((resolve) => {
    let result;
    const dialog = h('dialog', { class: full ? 'sheet full' : tall ? 'sheet tall' : 'sheet', 'aria-label': label });
    const close = (value) => { result = value; dialog.close(); };
    dialog.append(
      full
        ? h('header', { class: 'bar-top' }, iconButton('back', 'Zurück', () => close()), h('span', { tabindex: '-1', autofocus: true }, title))
        : h('div', { class: 'sheet-head' },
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
export function stepper({ label, value, unit = '', step = 1, min = 0, max = 999, format = formatNumber, parse = parseNumber, mode = 'decimal', big = false, onchange }) {
  let current = value;
  const input = h('input', {
    type: 'text', inputmode: mode, 'aria-label': unit ? `${label} in ${unit}` : label, autocomplete: 'off', enterkeyhint: 'done',
    placeholder: '–',
  });
  const show = () => {
    input.value = current === null ? '' : format(current);
    fit();
  };
  // Ein Komma ist halb so breit wie eine Ziffer. Sehr lange Werte werden in der großen Eingabe etwas kleiner.
  const fit = () => {
    const narrow = (input.value.match(/[,.:]/g) ?? []).length;
    input.style.width = `${Math.max(1, input.value.length - narrow / 2) + 0.3}ch`;
    input.classList.toggle('long', input.value.length > 5);
  };
  const set = (next) => {
    current = next === null ? null : Math.min(max, Math.max(min, Math.round(next * 100) / 100));
    show();
    onchange(current);
  };
  const bump = (direction) => set((current ?? 0) + direction * step);

  input.addEventListener('focus', () => setTimeout(() => input.select(), 0));
  input.addEventListener('input', () => {
    fit();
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
  const element = h('div', { class: big ? 'stepper big' : 'stepper' },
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

// Umschalter mit wenigen gleich breiten Feldern. options: [Wert, Text, ausführlicher Text für die Sprachausgabe]
export const segments = (options, selected, onselect) => h('div', { class: 'segments' }, options.map(([value, text, label]) =>
  h('button', { type: 'button', 'aria-label': label, 'aria-pressed': String(value === selected), onclick: () => onselect(value) }, text)));

export const emptyState = (text, action) => h('div', { class: 'empty' }, h('p', {}, text), action);
