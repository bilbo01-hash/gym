// Berechnet Streak, Joker und Kalender. Reine Berechnung ohne Datenbank und Oberfläche.
// Gespeichert werden nur Start, Wochenpläne und Pausen. Alles andere entsteht jedes Mal neu aus den Trainings,
// deshalb kann nichts doppelt zählen und jede Korrektur wirkt sofort.
// Tage sind Texte wie „2026-12-28“. Gerechnet wird in Kalendertagen, nicht in Stunden (Zeitumstellung).

export const START_JOKERS = 1;
export const MAX_JOKERS = 5;
export const WEEKS_PER_JOKER = 2;

// ---- Kalendertage ----

const DAY = 86_400_000;
const toNumber = (date) => Date.parse(`${date}T00:00:00Z`) / DAY;
const toDate = (number) => new Date(number * DAY).toISOString().slice(0, 10);

export const isDate = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(toNumber(value)) && toDate(toNumber(value)) === value;
export const addDays = (date, days) => toDate(toNumber(date) + days);
export const weekdayOf = (date) => ((toNumber(date) + 3) % 7) + 1; // 1 = Montag bis 7 = Sonntag
export const mondayOf = (date) => addDays(date, 1 - weekdayOf(date));
export const daysBetween = (from, to) => toNumber(to) - toNumber(from);

// ---- Einstellungen: { start, schedules: [{ validFrom, weekdays }], pauses: [{ id, from, to }] } ----

const cleanWeekdays = (list) =>
  [...new Set(Array.isArray(list) ? list : [])].filter((n) => Number.isInteger(n) && n >= 1 && n <= 7).sort();

// Unbrauchbares, z. B. aus einer fremden Datei, fällt weg. Ohne Start gibt es keine Streak.
export function cleanSettings(saved) {
  if (!isDate(saved?.start)) return null;
  const list = (value) => (Array.isArray(value) ? value : []);
  return {
    start: saved.start,
    schedules: list(saved.schedules)
      .filter((s) => isDate(s?.validFrom) && cleanWeekdays(s.weekdays).length)
      .map((s) => ({ validFrom: mondayOf(s.validFrom), weekdays: cleanWeekdays(s.weekdays) }))
      .sort((a, b) => a.validFrom.localeCompare(b.validFrom)),
    pauses: list(saved.pauses)
      .filter((p) => isDate(p?.from) && isDate(p?.to) && p.from <= p.to && p.id)
      .sort((a, b) => a.from.localeCompare(b.from)),
  };
}

const scheduleFor = (settings, date) => settings.schedules.findLast((s) => s.validFrom <= mondayOf(date)) ?? null;
export const pauseOn = (settings, date) => settings?.pauses.find((p) => p.from <= date && date <= p.to) ?? null;

// Ab wann neue Trainingstage gelten: ab dem nächsten Montag. Am Tag der Einrichtung lässt sich die Wahl noch
// berichtigen, und an einem Montag gilt sie dann sofort.
export function validFromFor(settings, today) {
  const fresh = !settings || settings.start >= today;
  return fresh && weekdayOf(today) === 1 ? today : addDays(mondayOf(today), 7);
}

export function withWeekdays(settings, weekdays, today) {
  const chosen = cleanWeekdays(weekdays);
  if (!chosen.length) throw new Error('Mindestens ein Trainingstag ist nötig');
  const validFrom = validFromFor(settings, today);
  if (!settings || settings.start >= today) {
    return { start: today, schedules: [{ validFrom, weekdays: chosen }], pauses: settings?.pauses ?? [] };
  }
  const kept = settings.schedules.filter((s) => s.validFrom < validFrom);
  const same = String(kept.at(-1)?.weekdays) === String(chosen);
  return { ...settings, schedules: same ? kept : [...kept, { validFrom, weekdays: chosen }] };
}

// ---- Berechnung ----

// trained: Tage mit abgeschlossenem Training. running: Starttag eines laufenden Trainings mit Sätzen, sonst null.
export function computeStreak({ settings, trained, today, running = null }) {
  const did = new Set(trained);
  const known = new Map(); // Tag → { state, moved?, covers? } für alle Wochen seit dem Start
  const events = [];
  const thisWeek = mondayOf(today);
  let streak = 0;
  let longest = 0;
  let jokers = START_JOKERS;
  let progress = 0;
  let openWeek = thisWeek; // älteste noch nicht abgerechnete Woche
  let week = null;

  for (let monday = settings ? mondayOf(settings.start) : addDays(thisWeek, 7); monday <= thisWeek; monday = addDays(monday, 7)) {
    const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
    const planned = scheduleFor(settings, monday)?.weekdays ?? [];
    const required = days.filter((d) => planned.includes(weekdayOf(d)) && !pauseOn(settings, d));
    const trainedDays = days.filter((d) => did.has(d) && d >= settings.start);
    // Trainings an anderen Tagen der Woche ersetzen die frühesten noch offenen Trainingstage.
    const extra = trainedDays.filter((d) => !required.includes(d));
    const missing = required.filter((d) => !did.has(d));
    const covered = missing.splice(0, extra.length);
    // Läuft am Montag noch ein Training vom Sonntag, wartet die Abrechnung.
    const waiting = running !== null && mondayOf(running) === monday && monday === addDays(thisWeek, -7);
    const closed = monday < thisWeek && !waiting;
    if (waiting) openWeek = monday;

    for (const d of days) known.set(d, { state: did.has(d) ? 'trained' : pauseOn(settings, d) ? 'paused' : 'rest' });
    covered.forEach((d, i) => {
      known.set(d, { state: 'moved', moved: extra[i] });
      known.set(extra[i], { state: 'trained', covers: d });
    });

    streak += trainedDays.length;
    longest = Math.max(longest, streak);

    let outcome = 'planned';
    if (closed && missing.length) {
      const count = missing.length;
      outcome = 'failed';
      if (streak > 0 && jokers >= count) {
        outcome = 'joker';
        jokers -= count;
        events.push({ week: monday, type: 'used', count, streak });
      } else if (streak > 0) {
        events.push({ week: monday, type: 'reset', count, streak });
        streak = 0;
      } // Bei Streak 0 gibt es nichts zu schützen, der Joker bleibt.
    }
    for (const d of missing) known.set(d, { state: !closed && d < today ? 'open' : outcome });

    const complete = required.length > 0 && !missing.length && !days.some((d) => pauseOn(settings, d));
    if (complete && jokers < MAX_JOKERS && ++progress === WEEKS_PER_JOKER) {
      progress = 0;
      jokers++;
      events.push({ week: monday, type: 'gain', count: 1, streak });
    }

    if (monday === thisWeek) {
      week = {
        complete: required.length > 0 && !missing.length,
        missed: missing.filter((d) => d < today).length,
        missing: missing.length,
        possible: days.filter((d) => d >= today && !did.has(d)).length,
      };
    }
  }

  const stateOf = (date) => {
    if (known.has(date)) return known.get(date);
    if (did.has(date)) return { state: 'trained' };
    if (!settings || date < settings.start) return { state: 'rest' };
    if (pauseOn(settings, date)) return { state: 'paused' };
    return { state: scheduleFor(settings, date)?.weekdays.includes(weekdayOf(date)) ? 'planned' : 'rest' };
  };

  return {
    settings, today, streak, longest, jokers, progress, week, events, openWeek, stateOf,
    trainedIn: (year) => [...did].filter((d) => d.startsWith(`${year}-`)).length,
  };
}

// Nächster Tag, an dem ein Training ansteht (heute eingeschlossen).
export function nextTrainingDay(result) {
  for (let i = 0; i < 14; i++) {
    const date = addDays(result.today, i);
    if (result.stateOf(date).state === 'planned') return date;
  }
  return null;
}

// ---- Meldungen: Was ist seit der letzten Bestätigung passiert? ----

export const toldNow = ({ events, openWeek }) =>
  ({ week: openWeek, types: events.filter((e) => e.week === openWeek).map((e) => e.type) });

export const newsSince = ({ events }, told) => (isDate(told?.week)
  ? events.filter((e) => e.week > told.week || (e.week === told.week && !told.types?.includes(e.type)))
  : []);

// ---- Jahresraster: Spalten sind Wochen, Zeilen Montag bis Sonntag ----

export function yearGrid(year) {
  const first = `${year}-01-01`;
  const origin = mondayOf(first);
  const days = [];
  for (let date = first; date.startsWith(`${year}-`); date = addDays(date, 1)) {
    const offset = daysBetween(origin, date);
    days.push({ date, column: Math.floor(offset / 7), row: offset % 7 });
  }
  const months = days.filter((d) => d.date.endsWith('-01')).map((d) => d.column);
  return { days, months, columns: days.at(-1).column + 1 };
}
