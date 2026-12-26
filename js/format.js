// Zahlen, Zeiten und Datumsangaben auf Deutsch.
const number = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2, useGrouping: false });

export const formatNumber = (n) => number.format(n);

// Versteht Komma und Punkt. Liefert null, wenn es keine sinnvolle Zahl ist.
export function parseNumber(text) {
  const clean = String(text).trim().replace(',', '.');
  if (!/^\d+(\.\d*)?$|^\.\d+$/.test(clean)) return null;
  return Math.round(Number(clean) * 100) / 100;
}

export function formatDuration(seconds) {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// "2:30" sind Minuten und Sekunden, eine einzelne Zahl sind Minuten ("2,5").
export function parseDuration(text) {
  const clock = /^(\d{1,2})[:.](\d{2})$/.exec(String(text).trim());
  if (clock) return Number(clock[1]) * 60 + Number(clock[2]);
  const minutes = parseNumber(text);
  return minutes === null ? null : Math.round(minutes * 60);
}

const date = (options) => new Intl.DateTimeFormat('de-DE', options);
const day = date({ weekday: 'short', day: 'numeric', month: 'short' });
const longDay = date({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const month = date({ month: 'long', year: 'numeric' });
const weekday = date({ weekday: 'long' });
const time = date({ hour: '2-digit', minute: '2-digit' });

export const formatDay = (t) => day.format(t);
export const formatLongDay = (t) => longDay.format(t);
export const formatMonth = (t) => month.format(t);
export const formatTime = (t) => time.format(t);
export const formatWeekday = (t) => weekday.format(t);

// Mittag eines Kalendertags („2026-12-28“), passend für die Formate oben.
export const dayTime = (day) => new Date(`${day}T12:00:00`).getTime();

export function formatLength(ms) {
  const minutes = Math.max(1, Math.round(ms / 60_000));
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export const isBodyweight = (exercise) => exercise?.type === 'bodyweight';

export function weightUnit(exercise) {
  if (isBodyweight(exercise)) return 'kg extra';
  return exercise?.equipment === 'kurzhantel' ? 'kg je Hantel' : 'kg';
}

export function formatSet(set, exercise) {
  if (isBodyweight(exercise)) return set.weight ? `+${formatNumber(set.weight)} kg × ${set.reps}` : `${set.reps} Wdh.`;
  return `${formatNumber(set.weight)} kg × ${set.reps}`;
}

export const formatRange = (item) => (item.repMin === item.repMax ? `${item.repMin}` : `${item.repMin}–${item.repMax}`);
export const formatTarget = (item) => `${item.sets} × ${formatRange(item)} · ${formatDuration(item.restSec)} min Pause`;
