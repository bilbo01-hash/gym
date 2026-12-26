// Bildschirm „Plan prüfen“. Gerechnet wird in coach.js, die Grenzwerte stehen in coach-rules.js.
import { analyse, areaName, compare, describeChange, describeProblem, formatSets, hintsOf, sourcesOf, suggest } from '../coach.js';
import { AREAS, LIMITS, OTHER_AREAS, SHARE, STATUS, SUGGESTIONS } from '../coach-rules.js';
import { applyToPlan, getIgnored, getWishes, ignoreHint, lastStep, saveWishes, showIgnored, undoLast } from '../coach-store.js';
import { formatDuration, formatNumber, plural } from '../format.js';
import { exerciseMap, getPlan, saveExercise } from '../store.js';
import { button, card, emptyState, h, header, icon, openSheet, row, safely, toast } from '../ui.js';
import { musclePicker } from './exercises.js';
import { pendingSaves } from './plans.js';
import { exerciseThumb } from './technique.js';
import { editWishes, wishesText } from './wishes.js';

const info = (text) => h('p', { class: 'muted' }, text);
const badge = (status, label = STATUS[status].label) => h('span', { class: `badge ${status}` }, label);

// Zeile mit Wert, die beim Antippen erklärt, wie er zustande kommt.
const explained = (name, target, ...content) => h('button', { type: 'button', class: 'value-row', onclick: target, 'aria-haspopup': 'dialog' },
  h('span', { class: 'value-main' }, content), h('span', { class: 'info-mark', role: 'img', 'aria-label': `Rechnung zu ${name} zeigen` }, icon('info')));

function bar(sets, status) {
  const scale = Math.max(LIMITS.weekHigh * 1.2, sets);
  const zone = h('span', { class: 'bar-zone' });
  zone.style.left = `${(LIMITS.weekGood / scale) * 100}%`;
  zone.style.width = `${((LIMITS.weekHigh - LIMITS.weekGood) / scale) * 100}%`;
  const fill = h('span', { class: `bar-fill ${status}` });
  fill.style.width = `${(sets / scale) * 100}%`;
  return h('span', { class: 'bar', 'aria-hidden': 'true' }, zone, fill);
}

const calculation = (lines, total) => h('div', { class: 'calc' },
  lines.map(([name, sub, value]) => h('div', {}, h('span', {}, name, sub && h('span', { class: 'muted' }, sub)), h('span', {}, value))),
  h('div', { class: 'calc-total' }, h('span', {}, total[0]), h('span', {}, total[1])));

const often = (frequency) => `${formatNumber(frequency)}-mal`;
const perWeek = (plan, result) =>
  `${plural(result.days.length, 'Trainingstag', 'Trainingstage')} bei ${plural(plan.sessionsPerWeek, 'Einheit', 'Einheiten')} pro Woche: Jeder Tag ist im Schnitt ${often(result.frequency)} pro Woche dran.`;

function showArea(area, plan, result, exercises, wishes) {
  const { sets, status } = result.areas[area] ?? result.other[area];
  const sources = sourcesOf(area, result, exercises);
  const importance = wishes.focus.includes(area) ? 'einer deiner Schwerpunkte' : wishes.minor.includes(area) ? 'dir weniger wichtig' : null;
  openSheet(`So kommt ${areaName(area)} zustande`, () => [
    importance && h('p', {}, `${areaName(area)} ist ${importance}.`),
    info(`Ein Satz zählt ${formatNumber(SHARE.primary)} für den Hauptmuskel und ${formatNumber(SHARE.secondary)} für einen Hilfsmuskel. ${perWeek(plan, result)}`),
    sources.length
      ? calculation(
        sources.map((s) => [s.name, `${s.day} · ${s.share === SHARE.primary ? 'Hauptmuskel' : 'Hilfsmuskel'}`,
          `${s.sets} × ${formatNumber(s.share)}${result.frequency === 1 ? '' : ` × ${formatNumber(result.frequency)}`} = ${formatNumber(s.sets * s.share * result.frequency)}`]),
        ['Pro Woche', formatSets(sets)])
      : info('Keine Übung in diesem Plan trainiert diesen Muskel.'),
    Number.isInteger(result.frequency) ? '' : info('Gerundet auf halbe Sätze.'),
    status
      ? info(`Unter ${LIMITS.weekLow} Sätzen: wenig. ${LIMITS.weekLow} bis unter ${LIMITS.weekGood}: knapp. ${LIMITS.weekGood} bis ${LIMITS.weekHigh}: passt. Darüber: viel.`)
      : info('Für diesen Muskel gibt es im Coach keinen Sollbereich.'),
    area === 'ruecken' ? info('Zum Rücken gehören Latissimus und oberer Rücken. Trifft eine Übung beide, zählt der Satz nur einmal. Der untere Rücken steht extra.') : '',
  ]);
}

function showDay(day, exercises, wishes) {
  openSheet(`So lange dauert „${day.name}“`, () => [
    info(`Jeder Satz zählt ${LIMITS.secondsPerSet} Sekunden plus seine Pause. Aufwärmen und Umbauen kommen noch dazu.`),
    calculation(day.day.items.map((i) => [exercises.get(i.exerciseId)?.name ?? 'Unbekannte Übung', `${i.sets} × (0:${LIMITS.secondsPerSet} + ${formatDuration(i.restSec)})`,
      `${formatDuration(i.sets * (LIMITS.secondsPerSet + i.restSec))} min`]), ['Zusammen etwa', `${day.minutes} min`]),
    info(`Gewünscht sind ${wishes.minMinutes} bis ${wishes.maxMinutes} min.`),
  ]);
}

const showRatio = (plan, result) => openSheet('Drücken und Ziehen', () => [
  calculation([
    ['Drücken', 'Hauptmuskel Brust oder vordere Schulter', formatSets(result.push)],
    ['Ziehen', 'Hauptmuskel Rücken oder hintere Schulter', formatSets(result.pull)],
  ], ['Drücken : Ziehen', `${formatNumber(result.push)} : ${formatNumber(result.pull)}`]),
  info(`${perWeek(plan, result)} Einen Hinweis gibt es, wenn Drücken mehr als ${formatNumber(LIMITS.pushOverPull)}-mal so viel ist wie Ziehen oder Ziehen mehr als ${formatNumber(LIMITS.pullOverPush)}-mal so viel wie Drücken.`),
]);

// Vorschau: was sich an Sätzen und Dauer ändert. Liefert true, wenn übernommen werden soll.
function preview(text, before, after) {
  const { areas, days } = compare(before, after);
  const line = (name, from, to, sub) => h('div', {}, h('span', {}, name, sub), h('span', {}, `${from} → ${to}`));
  return openSheet('Das ändert sich', (close) => [
    h('p', { class: 'change' }, text),
    h('div', { class: 'calc' },
      areas.map(({ id, from, to }) => line(areaName(id), formatNumber(from.sets), formatSets(to.sets),
        to.status && h('span', { class: 'muted' }, from.status === to.status ? `bleibt „${STATUS[to.status].label}“` : `„${STATUS[from.status].label}“ → „${STATUS[to.status].label}“`))),
      days.map(({ name, from, to }) => line(`Dauer „${name}“`, from, `${to} min`))),
    !areas.length && !days.length ? info('Sätze pro Muskel und Dauer bleiben gleich.') : '',
    h('div', { class: 'stack' },
      button('Jetzt übernehmen', () => close(true), 'primary'),
      button('Abbrechen', () => close(false))),
  ]).then(Boolean);
}

// Fragt bei eigenen Übungen nach den Muskeln, statt zu raten. Liefert true, wenn sich etwas geändert hat.
const askMuscles = (exercise, wishes) => openSheet(exercise.name, (close) => {
  const draft = { ...exercise };
  const error = h('p', { class: 'field-error', 'aria-live': 'polite' });
  const save = safely(async () => {
    if (!draft.primary.length) { error.textContent = 'Bitte wähle mindestens einen Hauptmuskel.'; return; }
    await saveExercise(draft);
    close(true);
  });
  const skip = safely(async () => {
    await saveWishes({ uncounted: [...new Set([...wishes.uncounted, exercise.id])] });
    close(true);
  });
  return h('div', { class: 'form' },
    info('Hauptmuskeln machen die meiste Arbeit, Hilfsmuskeln helfen mit.'),
    musclePicker(draft, () => { error.textContent = ''; }),
    error,
    button('Speichern', save, 'primary'),
    wishes.uncounted.includes(exercise.id) ? null : button('Diese Übung nicht mitzählen', skip, 'quiet'));
}, { tall: true });

// ---- Zeilen mit Werten, auch für „Plan erstellen“ ----

// Karte „Sätze pro Woche“: je Muskel Balken, Zahl und Urteil. Antippen zeigt die Rechnung.
export const areaCard = (plan, result, exercises, wishes, note) => card('sets-card',
  h('div', { class: 'card-title' }, h('h2', {}, 'Sätze pro Woche'), h('span', { class: 'muted' }, `Ziel ${LIMITS.weekGood}–${LIMITS.weekHigh}`)),
  note && info(note),
  h('div', {}, Object.entries(result.areas).map(([id, { sets, status }]) => h('button', {
    type: 'button', class: 'area-row', 'aria-haspopup': 'dialog', 'aria-label': `${areaName(id)}: ${formatSets(sets)}, ${STATUS[status].label}. Rechnung zeigen`,
    onclick: () => showArea(id, plan, result, exercises, wishes),
  }, h('span', {}, areaName(id)), bar(sets, status), h('span', { class: `area-value ${status}` }, h('strong', {}, formatNumber(sets)), ` ${STATUS[status].label}`)))),
  info('Tippe auf einen Muskel, um die Rechnung zu sehen.'));

export function dayRow(day, exercises, wishes) {
  const [status, label] = day.minutes > wishes.maxMinutes ? ['viel', 'zu lang']
    : day.minutes < wishes.minMinutes ? ['knapp', 'kürzer als gewünscht'] : ['passt', 'passt'];
  return explained(day.name, () => showDay(day, exercises, wishes), h('span', { class: 'value-head' },
    h('span', {}, day.name), h('span', { class: 'value-number' }, `${day.minutes} min`, badge(status, label))));
}

export function ratioRow(plan, result) {
  const unbalanced = result.problems.some((p) => p.kind === 'verhaeltnis');
  return explained('Drücken und Ziehen', () => showRatio(plan, result), h('span', { class: 'value-head' },
    h('span', {}, `${formatNumber(result.push)} zu ${formatNumber(result.pull)} Sätze`),
    h('span', { class: 'value-number' }, badge(unbalanced ? 'viel' : 'passt', unbalanced ? 'unausgewogen' : 'passt'))));
}

// ---- Bildschirm ----

export async function renderCoach(root, planId) {
  await pendingSaves();
  const [plan, exercises, wishes, ignored] = await Promise.all([getPlan(planId), exerciseMap(), getWishes(), getIgnored(planId)]);
  if (!plan) { location.replace('#/plaene'); return; }
  const step = await lastStep(plan);
  const result = analyse(plan, exercises, wishes);
  const hints = hintsOf(result, ignored);
  const redraw = async ({ top = false } = {}) => {
    if (!root.isConnected) return;
    await renderCoach(root, planId);
    if (top) root.parentElement.scrollTop = 0; // dort stehen „Rückgängig“ und die neuen Hinweise
  };

  const undo = safely(async () => {
    try {
      await undoLast(planId);
      toast('Rückgängig gemacht');
    } finally {
      await redraw({ top: true });
    }
  });

  // Höchstens zwei Muskeln und die Dauer, das Übrige zeigt die Vorschau. Der Muskel, um den es geht, steht vorn.
  const effects = (problem, best) => {
    const { areas, days } = compare(result, best.after);
    const change = ({ from, to }) => Math.abs(to.sets - from.sets);
    const shown = areas.filter(({ id }) => id in AREAS).sort((a, b) => (b.id === problem.area) - (a.id === problem.area) || change(b) - change(a)).slice(0, 2);
    const value = (name, text) => h('div', {}, h('span', {}, name), h('strong', {}, text));
    return h('div', { class: 'effects' },
      shown.map(({ id, from, to }) => value(areaName(id), `${formatNumber(from.sets)} → ${formatNumber(to.sets)}`)),
      value('Dauer', days.length === 1 ? `${days[0].from} → ${days[0].to} min` : days.length ? 'ändert sich' : 'bleibt gleich'));
  };

  // main: der wichtigste Hinweis steht hervorgehoben oben, mit Bild und Wirkung.
  const hintCard = (problem, main = false) => {
    const { title, reason, compromise } = describeProblem(problem, result, wishes);
    const best = suggest(problem, plan, exercises, wishes, result);
    const text = best && describeChange(best.change, plan, exercises);
    const accept = safely(async () => {
      if (!(await preview(text, result, best.after))) return;
      try {
        await applyToPlan(plan, best.change, text);
        toast('Übernommen');
      } finally {
        await redraw({ top: true });
      }
    });
    const ignore = safely(async () => { await ignoreHint(planId, problem); await redraw(); });
    const buttons = h('div', { class: best ? 'pair' : 'stack' },
      best && button('Übernehmen', accept, 'primary', { 'aria-label': `Übernehmen: ${text}` }),
      button('Ignorieren', ignore, 'secondary', { 'aria-label': `Hinweis ignorieren: ${title}` }));
    if (main) {
      const { change } = best ?? {};
      const items = plan.days.flatMap((d) => d.items);
      const exerciseId = change && (change.exerciseId ?? change.item?.exerciseId ?? items.find((i) => i.id === change.itemId)?.exerciseId);
      return card('feature',
        h('div', { class: 'hint-text' },
          h('p', { class: 'kicker' }, best ? 'Wichtigster Vorschlag' : 'Wichtigster Hinweis'),
          h('h2', {}, text ?? title),
          h('div', { class: 'hint-reason' }, h('p', {}, best && h('strong', {}, `${title}. `), reason), exerciseId && exerciseThumb(exercises.get(exerciseId)))),
        best ? effects(problem, best) : h('p', {}, compromise),
        buttons);
    }
    return card('',
      h('h3', {}, title),
      h('p', {}, reason),
      best ? h('p', { class: 'change' }, h('span', { class: 'muted' }, 'Vorschlag'), text) : h('p', { class: 'muted' }, compromise),
      buttons);
  };

  const questions = result.missing.map((id) => exercises.get(id)).map((exercise) => card('',
    h('h3', {}, `Welche Muskeln trainiert „${exercise.name}“?`),
    h('p', {}, 'Ohne diese Angabe sind die Sätze unvollständig. Hinweise zu fehlenden Sätzen kommen erst danach.'),
    button('Muskeln angeben', safely(async () => { if (await askMuscles(exercise, wishes)) await redraw({ top: true }); }), 'primary')));

  const wishesRow = row('Deine Wünsche', wishesText(wishes), safely(async () => {
    await editWishes(wishes, exercises);
    await redraw();
  }), { boxed: true });
  const [main, ...others] = hints.open;
  const [next, more] = [others.slice(0, SUGGESTIONS.shown - 1), others.slice(SUGGESTIONS.shown - 1)];
  const later = h('div', { class: 'cards' });
  const moreHints = h('details', { class: 'more', ontoggle: () => { if (moreHints.open && !later.firstChild) later.append(...more.map((p) => hintCard(p))); } },
    h('summary', {}, plural(more.length, 'weiterer Hinweis', 'weitere Hinweise')), later);

  const back = `#/plaene/${plan.id}`;
  if (!result.days.length) {
    root.replaceChildren(...header('Plan-Check', { back, sub: plan.name }),
      emptyState('In diesem Plan sind noch keine Übungen. Füge zuerst welche hinzu, dann kann der Coach ihn prüfen.'),
      step ? button('Letzte Änderung rückgängig machen', undo) : '');
    return;
  }
  const minutes = result.days.map((d) => d.minutes);
  const [shortest, longest] = [Math.min(...minutes), Math.max(...minutes)];
  root.replaceChildren(
    ...header('Plan-Check', { back, sub: plan.name,
      detail: `${plural(plan.sessionsPerWeek, 'Training', 'Trainings')} pro Woche, je ca. ${shortest === longest ? shortest : `${shortest}–${longest}`} min` }),
    step ? card('tight',
      h('p', {}, h('span', { class: 'muted' }, 'Zuletzt übernommen: '), step.label), button('Rückgängig', undo)) : '',
    ...questions,
    main ? hintCard(main, true) : questions.length ? '' : card('', h('h2', {}, 'Keine offenen Hinweise'), h('p', { class: 'muted' }, 'Der Plan passt zu deinen Wünschen.')),
    areaCard(plan, result, exercises, wishes, result.missing.length > 0 && 'Achtung: Die Werte sind unvollständig.'),
    wishesRow,

    next.length ? h('h2', {}, 'Weitere Hinweise') : '',
    ...next.map((p) => hintCard(p)),
    more.length ? moreHints : '',
    hints.ignored.length
      ? button(`${plural(hints.ignored.length, 'ignorierten Hinweis', 'ignorierte Hinweise')} wieder anzeigen`,
        safely(async () => { await showIgnored(planId); await redraw(); }), 'quiet')
      : '',

    card('sets-card', h('h2', {}, 'Dauer pro Tag'), h('div', { class: 'list' }, result.days.map((day) => dayRow(day, exercises, wishes)))),
    card('sets-card', h('h2', {}, 'Drücken und Ziehen'), h('div', { class: 'list' }, ratioRow(plan, result))),
    card('sets-card', h('h2', {}, 'Weitere Muskeln'), info('Für sie gibt es keinen Sollbereich.'),
      h('div', { class: 'list' }, Object.keys(OTHER_AREAS).map((id) => explained(areaName(id), () => showArea(id, plan, result, exercises, wishes),
        h('span', { class: 'value-head' }, h('span', {}, areaName(id)), h('span', { class: 'value-number' }, formatSets(result.other[id].sets))))))),

    result.uncounted.length ? h('h2', {}, 'Nicht mitgezählt') : '',
    ...result.uncounted.map((id) => row(exercises.get(id).name, 'Antippen, um Muskeln anzugeben',
      safely(async () => { if (await askMuscles(exercises.get(id), wishes)) await redraw(); }), { boxed: true })),
    h('p', { class: 'muted disclaimer' }, 'Das sind Orientierungswerte, kein Ersatz für Trainer oder Arzt. Bei Schmerzen nicht weitertrainieren.'));
}
