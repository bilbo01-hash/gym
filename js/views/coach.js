// Bildschirm „Plan prüfen“. Gerechnet wird in coach.js, die Grenzwerte stehen in coach-rules.js.
import { analyse, areaName, compare, describeChange, describeProblem, formatSets, hintsOf, sourcesOf, suggest } from '../coach.js';
import { AREAS, LIMITS, OTHER_AREAS, SHARE, STATUS, SUGGESTIONS } from '../coach-rules.js';
import { applyToPlan, getIgnored, getWishes, ignoreHint, lastStep, saveWishes, showIgnored, undoLast } from '../coach-store.js';
import { formatDuration, formatNumber, plural } from '../format.js';
import { exerciseMap, getPlan, saveExercise } from '../store.js';
import { button, emptyState, h, header, icon, openSheet, row, safely, stepper, toast } from '../ui.js';
import { musclePicker, pickExercise } from './exercises.js';
import { pendingSaves } from './plans.js';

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

function showArea(area, plan, result, exercises) {
  const { sets, status } = result.areas[area] ?? result.other[area];
  const sources = sourcesOf(area, result, exercises);
  openSheet(`So kommt ${areaName(area)} zustande`, () => [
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

// ---- Wünsche ----

const SHORT_NAMES = [
  ['Schultern', ['schulter_vorn', 'schulter_seite', 'schulter_hinten']],
  ['Arme', ['bizeps', 'trizeps']],
  ['Beine', ['bein_vorn', 'bein_hinten', 'po', 'waden']],
];

function shortList(ids) {
  let rest = Object.keys(AREAS).filter((id) => ids.includes(id));
  const names = [];
  for (const [name, all] of SHORT_NAMES) {
    if (!all.every((id) => rest.includes(id))) continue;
    rest = rest.filter((id) => !all.includes(id));
    names.push(name);
  }
  return [...rest.map(areaName), ...names].join(', ');
}

const wishesText = (wishes) => [
  `${wishes.minMinutes}–${wishes.maxMinutes} min`,
  wishes.focus.length && `Schwerpunkt: ${shortList(wishes.focus)}`,
  wishes.minor.length && `weniger wichtig: ${shortList(wishes.minor)}`,
].filter(Boolean).join(' · ');

function editWishes(saved, exercises) {
  const wishes = structuredClone(saved);
  let queue = Promise.resolve();
  const save = () => {
    const snapshot = structuredClone(wishes);
    queue = queue.then(() => saveWishes(snapshot)).catch((error) => {
      console.error(error);
      toast('Die Wünsche konnten nicht gespeichert werden.', true);
    });
  };
  const minutes = { step: 5, min: 10, max: 240, unit: 'min', mode: 'numeric' };
  // „von“ und „bis“ schieben sich gegenseitig mit.
  const from = stepper({ ...minutes, label: 'Dauer von', value: wishes.minMinutes,
    onchange: (v) => { if (v === null) return; wishes.minMinutes = v; if (wishes.maxMinutes < v) to.show(wishes.maxMinutes = v); save(); } });
  const to = stepper({ ...minutes, label: 'Dauer bis', value: wishes.maxMinutes,
    onchange: (v) => { if (v === null) return; wishes.maxMinutes = v; if (wishes.minMinutes > v) from.show(wishes.minMinutes = v); save(); } });

  const areas = h('div');
  const drawAreas = () => {
    const picker = (key, other) => h('div', { class: 'chips wrap' }, Object.entries(AREAS).map(([id, area]) => h('button', {
      type: 'button', class: 'chip', 'aria-pressed': String(wishes[key].includes(id)),
      onclick: () => {
        wishes[key] = wishes[key].includes(id) ? wishes[key].filter((a) => a !== id) : [...wishes[key], id];
        wishes[other] = wishes[other].filter((a) => a !== id);
        drawAreas();
        save();
      },
    }, area.name)));
    areas.replaceChildren(h('h3', {}, 'Schwerpunkte'), picker('focus', 'minor'), h('h3', {}, 'Weniger wichtig'), picker('minor', 'focus'));
  };
  drawAreas();

  const excluded = h('div');
  const drawExcluded = () => excluded.replaceChildren(
    h('h3', {}, 'Diese Übungen nie vorschlagen'),
    h('div', { class: 'list' }, wishes.excluded.filter((id) => exercises.has(id)).map((id) => h('div', { class: 'row-group' },
      h('span', { class: 'row-text' }, exercises.get(id).name),
      button('Entfernen', () => { wishes.excluded = wishes.excluded.filter((e) => e !== id); drawExcluded(); save(); }, 'quiet small')))),
    button('Übung ausschließen', safely(async () => {
      const exercise = await pickExercise('Übung ausschließen');
      if (!exercise) return;
      exercises.set(exercise.id, exercise); // könnte gerade erst angelegt worden sein
      wishes.excluded = [...new Set([...wishes.excluded, exercise.id])];
      drawExcluded();
      save();
    })));
  drawExcluded();

  return openSheet('Deine Wünsche', (close) => h('div', { class: 'form' },
    info('Der Coach richtet sich bei allen Plänen danach.'),
    from, to, areas, excluded,
    button('Fertig', () => close(), 'primary')), { tall: true }).then(() => queue);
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

  const hintCard = (problem) => {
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
    return h('section', { class: 'coach-card' },
      h('h3', {}, title),
      h('p', {}, reason),
      best ? h('p', { class: 'change' }, h('span', { class: 'muted' }, 'Vorschlag'), text) : h('p', { class: 'muted' }, compromise),
      h('div', { class: best ? 'pair' : 'stack' },
        best && button('Übernehmen', accept, 'primary', { 'aria-label': `Übernehmen: ${text}` }),
        button('Ignorieren', ignore, 'secondary', { 'aria-label': `Hinweis ignorieren: ${title}` })));
  };

  const questions = result.missing.map((id) => exercises.get(id)).map((exercise) => h('section', { class: 'coach-card' },
    h('h3', {}, `Welche Muskeln trainiert „${exercise.name}“?`),
    h('p', {}, 'Ohne diese Angabe sind die Sätze unvollständig. Hinweise zu fehlenden Sätzen kommen erst danach.'),
    button('Muskeln angeben', safely(async () => { if (await askMuscles(exercise, wishes)) await redraw({ top: true }); }), 'primary')));

  const areaRow = ([id, { sets, status }]) => {
    const importance = wishes.focus.includes(id) ? 'Schwerpunkt' : wishes.minor.includes(id) ? 'weniger wichtig' : null;
    return explained(areaName(id), () => showArea(id, plan, result, exercises),
      h('span', { class: 'value-head' },
        h('span', {}, areaName(id), importance && h('span', { class: 'importance' }, importance)),
        h('span', { class: 'value-number' }, formatSets(sets), badge(status))),
      bar(sets, status));
  };

  const dayRow = (day) => {
    const [status, label] = day.minutes > wishes.maxMinutes ? ['viel', 'zu lang']
      : day.minutes < wishes.minMinutes ? ['knapp', 'kürzer als gewünscht'] : ['passt', 'passt'];
    return explained(day.name, () => showDay(day, exercises, wishes), h('span', { class: 'value-head' },
      h('span', {}, day.name), h('span', { class: 'value-number' }, `${day.minutes} min`, badge(status, label))));
  };

  const unbalanced = result.problems.some((p) => p.kind === 'verhaeltnis');
  const wishesRow = row('Deine Wünsche', wishesText(wishes), safely(async () => {
    await editWishes(wishes, exercises);
    await redraw();
  }));
  const [first, more] = [hints.open.slice(0, SUGGESTIONS.shown), hints.open.slice(SUGGESTIONS.shown)];
  const later = h('div', { class: 'cards' });
  const moreHints = h('details', { class: 'more', ontoggle: () => { if (moreHints.open && !later.firstChild) later.append(...more.map(hintCard)); } },
    h('summary', {}, plural(more.length, 'weiterer Hinweis', 'weitere Hinweise')), later);

  const back = `#/plaene/${plan.id}`;
  if (!result.days.length) {
    root.replaceChildren(header('Plan prüfen', { back, sub: plan.name }),
      emptyState('In diesem Plan sind noch keine Übungen. Füge zuerst welche hinzu, dann kann der Coach ihn prüfen.'),
      step ? button('Letzte Änderung rückgängig machen', undo) : '');
    return;
  }
  root.replaceChildren(
    header('Plan prüfen', { back, sub: plan.name }),
    wishesRow,
    step ? h('section', { class: 'notice' },
      h('p', {}, h('span', { class: 'muted' }, 'Zuletzt übernommen: '), step.label), button('Rückgängig', undo)) : '',
    h('h2', {}, 'Hinweise'),
    h('div', { class: 'cards' }, questions, first.map(hintCard)),
    hints.open.length || questions.length ? '' : h('p', { class: 'muted' }, 'Keine offenen Hinweise. Der Plan passt zu deinen Wünschen.'),
    more.length ? moreHints : '',
    hints.ignored.length
      ? button(`${plural(hints.ignored.length, 'ignorierten Hinweis', 'ignorierte Hinweise')} wieder anzeigen`,
        safely(async () => { await showIgnored(planId); await redraw(); }), 'quiet')
      : '',

    h('h2', {}, 'Sätze pro Woche'),
    info(`Die Markierung im Balken zeigt den Sollbereich von ${LIMITS.weekGood} bis ${LIMITS.weekHigh} Sätzen.${result.missing.length ? ' Achtung: Die Werte sind unvollständig.' : ''}`),
    h('div', { class: 'list' }, Object.entries(result.areas).map(areaRow)),
    h('h3', {}, 'Weitere Muskeln, ohne Sollbereich'),
    h('div', { class: 'list' }, Object.keys(OTHER_AREAS).map((id) => explained(areaName(id), () => showArea(id, plan, result, exercises),
      h('span', { class: 'value-head' }, h('span', {}, areaName(id)), h('span', { class: 'value-number' }, formatSets(result.other[id].sets)))))),

    h('h2', {}, 'Dauer pro Tag'),
    h('div', { class: 'list' }, result.days.map(dayRow)),

    h('h2', {}, 'Drücken und Ziehen'),
    h('div', { class: 'list' }, explained('Drücken und Ziehen', () => showRatio(plan, result), h('span', { class: 'value-head' },
      h('span', {}, `${formatNumber(result.push)} zu ${formatNumber(result.pull)} Sätze`),
      h('span', { class: 'value-number' }, badge(unbalanced ? 'viel' : 'passt', unbalanced ? 'unausgewogen' : 'passt'))))),

    result.uncounted.length ? h('h2', {}, 'Nicht mitgezählt') : '',
    h('div', { class: 'list' }, result.uncounted.map((id) => row(exercises.get(id).name, 'Antippen, um Muskeln anzugeben',
      safely(async () => { if (await askMuscles(exercises.get(id), wishes)) await redraw(); })))),
    h('p', { class: 'muted disclaimer' }, 'Das sind Orientierungswerte, kein Ersatz für Trainer oder Arzt. Bei Schmerzen nicht weitertrainieren.'));
}
