// Streak-Karte der Startseite und der obere Teil von „Verlauf“: Streak, Joker, Jahreskalender, Trainingstage, Pause.
import { dayTime, formatDay, formatLongDay, formatMonth, formatTime, formatWeekday, plural } from '../format.js';
import { afterChange, confirmNews, deletePause, endPause, getStreak, savePause, saveWeekdays } from '../streak-store.js';
import { addDays, MAX_JOKERS, nextTrainingDay, pauseOn, mondayOf, validFromFor, WEEKS_PER_JOKER, weekdayOf, yearGrid } from '../streak.js';
import { activePlan } from '../store.js';
import { button, card, h, icon, iconButton, openSheet, row, safely, toast } from '../ui.js';

const WEEKDAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const MONTHS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const day = (date) => formatDay(dayTime(date));
const range = (pause) => (pause.from === pause.to ? day(pause.from) : `${day(pause.from)} bis ${day(pause.to)}`);
const workouts = (n) => plural(n, 'Training', 'Trainings');

const jokerRow = (count) => h('span', { class: 'jokers', role: 'img', 'aria-label': `${count} von ${MAX_JOKERS} Jokern` },
  Array.from({ length: MAX_JOKERS }, (_, i) => h('span', { class: i < count ? 'joker full' : 'joker' }, icon('joker'))));

// ---- Texte ----

function statusText(result) {
  const { settings, today, week } = result;
  const pause = pauseOn(settings, today);
  if (pause) return `Pause bis ${day(pause.to)}`;
  if (settings.schedules[0]?.validFrom > today) return `Trainingstage zählen ab ${day(settings.schedules[0].validFrom)}`;
  if (week.missing > week.possible) {
    return `Diese Woche ${week.missing === 1 ? 'fehlt' : 'fehlen'} ${workouts(week.missing)}, ${week.possible ? `${week.possible} noch möglich` : 'Nachholen geht nicht mehr'}`;
  }
  if (week.missed) return `${workouts(week.missed)} bis Sonntag nachholen`;
  const next = nextTrainingDay(result);
  if (next === today) return 'Heute ist Trainingstag';
  const text = next ? `Nächster Trainingstag: ${next <= addDays(today, 6) ? formatWeekday(dayTime(next)) : day(next)}` : '';
  return week.complete ? ['Woche geschafft', text].filter(Boolean).join('. ') : text;
}

function jokerText({ jokers, progress }) {
  if (jokers >= MAX_JOKERS) return 'Alle Joker gesammelt';
  return `noch ${plural(WEEKS_PER_JOKER - progress, 'Woche', 'Wochen')} bis zum nächsten Joker`;
}

// Fasst alles zusammen, was seit der letzten Bestätigung passiert ist.
export function newsText({ news, jokers }) {
  const sum = (type) => news.filter((e) => e.type === type).reduce((n, e) => n + e.count, 0);
  const [gained, used] = [sum('gain'), sum('used')];
  const reset = news.findLast((e) => e.type === 'reset');
  const parts = [];
  if (used) parts.push(`${plural(used, 'Joker', 'Joker')} für ${used === 1 ? 'ein verpasstes Training' : `${used} verpasste Trainings`} eingesetzt.`);
  if (reset) parts.push(`Deine Streak ist bei ${reset.streak} zu Ende gegangen: ${workouts(reset.count)} verpasst, dafür reichten die Joker nicht.`);
  if (gained) parts.push(`${plural(gained, 'Joker', 'Joker')} dazugewonnen.`);
  if (used && !reset) parts.push('Deine Streak bleibt.');
  parts.push(`Du hast jetzt ${plural(jokers, 'Joker', 'Joker')}.`);
  const title = reset ? 'Streak beendet' : used ? 'Joker eingesetzt' : gained === 1 ? 'Neuer Joker' : 'Neue Joker';
  return { title, text: parts.join(' ') };
}

// ---- Startseite ----

const isPlanned = (state) => ['open', 'planned', 'moved', 'joker', 'failed'].includes(state);

// Sieben Balken für die laufende Woche. Trainingstage haben helle Schrift, heute einen weißen Umriss.
function weekBars(result) {
  const monday = mondayOf(result.today);
  return h('ol', { class: 'week-bars', 'aria-hidden': 'true' }, WEEKDAYS.map((name, i) => {
    const date = addDays(monday, i);
    const { state } = result.stateOf(date);
    return h('li', { class: [DOTS[state] ?? 'grey', (state === 'trained' || isPlanned(state)) && 'planned', date === result.today && 'today'].filter(Boolean).join(' ') },
      name.slice(0, 2));
  }));
}

// Kurzer Stand für die rechte Spalte. Leer, wenn er dort nicht hineinpasst, dann steht statusText unter den Balken.
function shortStatus(result) {
  const { settings, today, week } = result;
  if (pauseOn(settings, today) || settings.schedules[0]?.validFrom > today || week.missed || week.missing > week.possible) return '';
  if (week.complete) return 'Woche geschafft';
  const next = nextTrainingDay(result);
  if (next === today) return 'Heute ist dran';
  return next ? `Nächstes: ${next <= addDays(today, 6) ? formatWeekday(dayTime(next)) : day(next)}` : '';
}

export function streakCard(result, redraw) {
  if (!result.settings) {
    return row('Streak starten', 'Trainingstage festlegen', safely(async () => { if (await editWeekdays(result)) await redraw(); }), { boxed: true });
  }
  const short = shortStatus(result);
  const long = short ? '' : statusText(result);
  const box = h('a', { class: 'card tight', href: '#/verlauf', 'aria-label': `Streak ${result.streak}, ${result.jokers} von ${MAX_JOKERS} Jokern. ${statusText(result)}. Kalender öffnen` },
    h('div', { class: 'streak-head' },
      h('span', { class: result.streak ? 'streak-number' : 'streak-number off' }, String(result.streak)),
      h('span', { class: 'streak-label' }, h('span', {}, result.streak === 1 ? 'Training' : 'Trainings'), h('span', {}, 'in Folge')),
      h('span', { class: 'streak-side' }, h('span', {}, `${result.jokers} von ${MAX_JOKERS} Jokern`), short && h('span', {}, short))),
    weekBars(result),
    long && h('p', { class: 'muted' }, long));
  if (!result.news.length) return box;
  const { title, text } = newsText(result);
  return [
    card('', h('h2', {}, title), h('p', {}, text),
      button('Verstanden', safely(async () => { await confirmNews(result); await redraw(); }))),
    box,
  ];
}

// Nach dem Beenden eines Trainings: ein gewonnener Joker wird gleich gemeldet. Alles andere wartet auf der Startseite.
export async function workoutSavedText() {
  const result = await getStreak();
  if (!result.news.length || result.news.some((e) => e.type !== 'gain')) return 'Training gespeichert';
  await confirmNews(result);
  return `Training gespeichert. Neuer Joker, du hast jetzt ${result.jokers}!`;
}

// ---- Verlauf ----

export function streakSection(result, redraw) {
  const { settings } = result;
  const calendar = h('div', {});
  const years = [result.today, ...result.byDate.keys()].map((d) => Number(d.slice(0, 4)));
  const [first, last] = [Math.min(...years), Math.max(...years)];
  const show = (year) => calendar.replaceChildren(yearCard(result, year, { first, last }, show));
  show(Number(result.today.slice(0, 4)));

  const weekdays = safely(async () => { if (await editWeekdays(result)) await redraw(); });
  if (!settings) {
    return [
      card('',
        h('h2', {}, 'Streak starten'),
        h('p', { class: 'muted' }, 'Lege fest, an welchen Wochentagen du trainierst. Frühere Trainings siehst du schon im Kalender, Ausfälle zählen erst ab jetzt.'),
        button('Trainingstage festlegen', weekdays, 'primary')),
      calendar,
    ];
  }
  return [
    h('section', { class: 'streak-stats' },
      h('div', {}, h('span', { class: 'streak-big' }, h('span', { class: result.streak ? 'flame' : 'flame off' }, icon('flame')), String(result.streak)),
        h('span', { class: 'muted' }, 'Aktuelle Streak')),
      h('div', {}, h('span', { class: 'streak-big' }, String(result.longest)), h('span', { class: 'muted' }, 'Längste Streak'))),
    h('p', { class: 'muted' }, statusText(result)),
    h('section', { class: 'joker-line' }, jokerRow(result.jokers), h('span', { class: 'muted' }, jokerText(result))),
    calendar,
    h('div', { class: 'pair' },
      button('Trainingstage', weekdays),
      button('Pause', safely(async () => { if (await editPauses(result)) await redraw(); }))),
  ];
}

const DOTS = { trained: 'green', failed: 'red', joker: 'blue', open: 'open' }; // alles andere ist grau
const svg = (tag, props) => {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(props)) element.setAttribute(key, value);
  return element;
};

function yearCard(result, year, { first, last }, show) {
  const { days, months, columns } = yearGrid(year);
  const count = result.trainedIn(year);
  const dots = svg('svg', { viewBox: `0 0 ${columns * 10} 70`, class: 'dots', 'aria-hidden': 'true' });
  for (const { date, column, row: line } of days) {
    const at = { cx: column * 10 + 5, cy: line * 10 + 5 };
    const kind = DOTS[result.stateOf(date).state] ?? 'grey';
    dots.append(svg('circle', { ...at, r: kind === 'open' ? 3.3 : 4, class: `dot ${kind}` }));
    if (date === result.today) dots.append(svg('circle', { ...at, r: 5, class: 'dot today' }));
  }
  // Über den Punkten liegen zwölf unsichtbare Tasten, eine je Monat.
  const buttons = MONTHS.map((name, i) => {
    const from = months[i];
    const to = months[i + 1] ?? columns;
    const prefix = `${year}-${String(i + 1).padStart(2, '0')}`;
    const trained = days.filter((d) => d.date.startsWith(prefix) && result.stateOf(d.date).state === 'trained').length;
    const element = h('button', {
      type: 'button', class: 'month', 'aria-label': `${formatMonth(dayTime(`${prefix}-01`))}, ${plural(trained, 'Trainingstag', 'Trainingstage')}, öffnen`,
      onclick: () => openMonth(result, prefix, { first, last }),
    }, name);
    element.style.left = `${(from / columns) * 100}%`;
    element.style.width = `${((to - from) / columns) * 100}%`;
    return element;
  });
  const arrow = (name, label, target) => iconButton(name, label, () => show(target), { disabled: target < first || target > last });
  return card('',
    h('div', { class: 'year-head' },
      first < last && arrow('back', 'Vorheriges Jahr', year - 1),
      h('h2', {}, String(year)),
      first < last && arrow('next', 'Nächstes Jahr', year + 1),
      h('span', { class: 'year-count' }, h('span', { class: count ? 'flame' : 'flame off' }, icon('flame')), h('strong', {}, String(count)),
        h('span', { class: 'muted' }, count === 1 ? 'Trainingstag' : 'Trainingstage'))),
    h('div', { class: 'year-grid' }, dots, buttons),
    legend());
}

const legend = () => h('ul', { class: 'legend' }, [
  ['green', 'Trainiert'], ['red', 'Ausgefallen'], ['open', 'Nachholbar'], ['blue', 'Joker'], ['grey', 'Ruhetag'],
].map(([kind, label]) => h('li', { class: `key ${kind}` }, label)));

// ---- Monatsansicht ----

function stateText(result, date) {
  const { state, moved, covers } = result.stateOf(date);
  const { start } = result.settings ?? {};
  switch (state) {
    case 'trained': return covers ? `Trainiert, zählt für ${day(covers)}` : 'Trainiert';
    case 'failed': return 'Training ausgefallen';
    case 'joker': return 'Ausgefallen, Joker eingesetzt';
    case 'open': return 'Verpasst, bis Sonntag noch nachholbar';
    case 'moved': return `Trainingstag, ${moved < date ? 'vorgeholt' : 'nachgeholt'} am ${day(moved)}`;
    case 'paused': return 'Pause';
    case 'planned': return date === result.today ? 'Heute ist Trainingstag' : 'Trainingstag';
    default: return date > result.today ? 'Kein Training geplant' : start && date >= start ? 'Ruhetag' : 'Kein Training';
  }
}

const shiftMonth = (month, by) => {
  const n = Number(month.slice(0, 4)) * 12 + Number(month.slice(5)) - 1 + by;
  return `${Math.floor(n / 12)}-${String((n % 12) + 1).padStart(2, '0')}`;
};

function openMonth(result, startMonth, { first, last }) {
  return openSheet('Kalender', () => {
    const box = h('div', { class: 'month-view' });
    const draw = (month, selected) => {
      const start = `${month}-01`;
      const dates = [];
      for (let d = start; d.startsWith(month); d = addDays(d, 1)) dates.push(d);
      selected ??= dates.includes(result.today) ? result.today : dates.findLast((d) => result.byDate.has(d)) ?? start;
      const move = (name, label, by) => {
        const target = shiftMonth(month, by);
        const year = Number(target.slice(0, 4));
        return iconButton(name, label, () => draw(target), { disabled: year < first || year > last });
      };
      const done = result.byDate.get(selected) ?? [];
      box.replaceChildren(
        h('div', { class: 'month-head' }, move('back', 'Vorheriger Monat', -1), h('h3', {}, formatMonth(dayTime(start))), move('next', 'Nächster Monat', 1)),
        h('div', { class: 'month-days' },
          WEEKDAYS.map((name) => h('span', { class: 'muted', 'aria-hidden': 'true' }, name.slice(0, 2))),
          Array.from({ length: weekdayOf(start) - 1 }, () => h('span', {})),
          dates.map((date) => {
            const { state } = result.stateOf(date);
            return h('button', {
              type: 'button', class: `day ${DOTS[state] ?? 'grey'}${state === 'planned' ? ' planned' : ''}${date === result.today ? ' today' : ''}`,
              'aria-pressed': String(date === selected), 'aria-label': `${formatLongDay(dayTime(date))}: ${stateText(result, date)}`,
              onclick: () => draw(month, date),
            }, h('span', {}, String(Number(date.slice(8)))));
          })),
        h('section', { class: 'day-detail', 'aria-live': 'polite' },
          h('h3', {}, formatLongDay(dayTime(selected))),
          h('p', { class: 'muted' }, stateText(result, selected)),
          h('div', { class: 'list' }, done.map((w) => row(w.dayName, `${formatTime(w.startedAt)} bis ${formatTime(w.finishedAt)} Uhr`, `#/verlauf/${w.id}`)))));
    };
    draw(startMonth);
    return [box, legend()];
  }, { tall: true });
}

// ---- Trainingstage ----

const STANDARD = [[1], [1, 4], [1, 3, 5], [1, 2, 4, 5], [1, 2, 3, 4, 5], [1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6, 7]];

// Vorschlag beim Einrichten: die Wochentage aus dem aktiven Plan, sonst passend zur Zahl der Einheiten.
async function suggestWeekdays() {
  const plan = await activePlan();
  const chosen = [...new Set(plan?.days.flatMap((d) => (Array.isArray(d.weekdays) ? d.weekdays : [])))].sort();
  return chosen.length ? chosen : STANDARD[Math.min(7, Math.max(1, plan?.sessionsPerWeek ?? 3)) - 1];
}

const names = (weekdays) => weekdays.map((n) => WEEKDAYS[n - 1].slice(0, 2)).join(', ');

async function editWeekdays(result) {
  const { settings, today } = result;
  const latest = settings?.schedules.at(-1);
  const current = settings?.schedules.findLast((s) => s.validFrom <= today);
  let chosen = latest?.weekdays ?? await suggestWeekdays();
  const from = validFromFor(settings, today);
  const saved = await openSheet('Trainingstage', (close) => {
    const error = h('p', { class: 'field-error', 'aria-live': 'polite' });
    return [
      h('p', { class: 'muted' }, 'An welchen Tagen willst du jede Woche trainieren? Verpasste Trainings kannst du bis Sonntag an einem anderen Tag nachholen.'),
      h('div', { class: 'weekdays' }, WEEKDAYS.map((name, i) => h('button', {
        type: 'button', class: 'chip', 'aria-label': name, 'aria-pressed': String(chosen.includes(i + 1)),
        onclick: (event) => {
          chosen = chosen.includes(i + 1) ? chosen.filter((n) => n !== i + 1) : [...chosen, i + 1].sort();
          event.currentTarget.setAttribute('aria-pressed', String(chosen.includes(i + 1)));
          error.textContent = '';
        },
      }, name.slice(0, 2)))),
      h('p', {}, from === today ? 'Gilt ab heute' : `Gilt ab ${day(from)}`),
      current && current !== latest && h('p', { class: 'muted' }, `Bis dahin gilt noch: ${names(current.weekdays)}.`),
      !settings && h('p', { class: 'muted' }, 'Trainings zählen ab heute für die Streak. Du startest mit einem Joker.'),
      error,
      button('Speichern', safely(async () => {
        if (!chosen.length) { error.textContent = 'Bitte wähle mindestens einen Tag.'; return; }
        await saveWeekdays(chosen);
        close(true);
      }), 'primary'),
    ];
  });
  if (saved) toast('Trainingstage gespeichert');
  return saved;
}

// ---- Pause ----

async function editPauses(result) {
  const { settings, today } = result;
  const pauses = [...settings.pauses].reverse();
  const when = (p) => (p.to < today ? 'Vorbei' : p.from > today ? 'Geplant' : 'Läuft gerade');
  const chosen = pauses.length
    ? await openSheet('Pause', (close) => [
      h('div', { class: 'list' }, pauses.map((p) => row(range(p), when(p), () => close(p)))),
      button('Neue Pause eintragen', () => close({}), 'primary'),
    ])
    : {};
  if (!chosen) return false;
  const text = await openSheet(chosen.id ? 'Pause ändern' : 'Neue Pause', (close) => {
    const input = (value) => h('input', { type: 'date', value, min: settings.start, required: true });
    const from = input(chosen.from ?? today);
    const to = input(chosen.to ?? addDays(today, 6));
    const error = h('p', { class: 'field-error', 'aria-live': 'polite' });
    const act = (label, work, message, kind) => button(label, safely(async () => {
      try {
        await work();
      } catch (problem) {
        if (!problem.userMessage) throw problem;
        error.textContent = problem.userMessage;
        return;
      }
      close([message, await afterChange(result)].filter(Boolean).join('. '));
    }), kind);
    const running = chosen.id && chosen.from <= today && today <= chosen.to;
    return [
      h('p', { class: 'muted' }, 'Bei Krankheit oder Urlaub. In dieser Zeit fällt nichts aus und die Streak bleibt stehen. Geht auch nachträglich.'),
      h('label', { class: 'field' }, 'Erster Tag', from),
      h('label', { class: 'field' }, 'Letzter Tag', to),
      error,
      h('div', { class: 'stack' },
        act('Pause speichern', () => savePause({ id: chosen.id, from: from.value, to: to.value }), 'Pause gespeichert', 'primary'),
        running && act('Ab heute wieder trainieren', () => endPause(chosen), 'Pause beendet', 'secondary'),
        chosen.id && act('Pause löschen', () => deletePause(chosen.id), 'Pause gelöscht', 'quiet danger-text')),
    ];
  });
  if (text) toast(text);
  return Boolean(text);
}
