// Bildschirm „Plan erstellen“: erst Wünsche, dann ein Entwurf. Gespeichert wird nur auf Knopfdruck und immer als neuer Plan.
import { analyse } from '../coach.js';
import { buildDraft, draftPlan, judge, similarTo, swapInDraft } from '../coach-builder.js';
import { getWishes, saveWishes } from '../coach-store.js';
import { formatTarget } from '../format.js';
import { addPlan, exerciseMap, newId, swapItem } from '../store.js';
import { askText, button, emptyState, h, header, openSheet, row, safely, toast } from '../ui.js';
import { areaRows, dayRow, ratioRow } from './coach.js';
import { pickExercise } from './exercises.js';
import { withTechnique } from './technique.js';
import { wishesForm } from './wishes.js';

// Der offene Entwurf bleibt beim Wechseln des Bildschirms erhalten: { draft, wishes, verdict }
let open = null;

const nextFrame = () => new Promise((resolve) => { requestAnimationFrame(() => setTimeout(resolve, 0)); });

function create(wishes, exercises) {
  const draft = buildDraft(wishes, exercises);
  open = { draft, wishes, verdict: judge(draft, wishes, exercises) };
}

export async function renderCreate(root) {
  const exercises = await exerciseMap();
  // Nach einem Import kann eine Übung aus dem Entwurf fehlen, dann von vorn.
  if (open?.draft.days.some((d) => d.items.some((i) => !exercises.has(i.exerciseId)))) open = null;
  if (open) showDraft(root, exercises);
  else showForm(root, exercises, await getWishes());
}

const toTop = (root) => { if (root.parentElement) root.parentElement.scrollTop = 0; };

function showForm(root, exercises, wishes) {
  const form = wishesForm(wishes, exercises, { withDays: true });
  const start = button('Entwurf erstellen', safely(async () => {
    await form.saved();
    start.textContent = 'Wird erstellt …';
    await nextFrame();
    try {
      create(structuredClone(wishes), exercises);
    } finally {
      start.textContent = 'Entwurf erstellen';
    }
    if (!root.isConnected) return;
    showDraft(root, exercises);
    toTop(root);
  }), 'primary');
  root.replaceChildren(
    header('Plan erstellen', { back: '#/plaene' }),
    h('p', { class: 'muted' }, 'Sag dem Coach, was du möchtest. Er macht daraus einen Entwurf, den du noch ändern kannst. Deine vorhandenen Pläne bleiben, wie sie sind.'),
    h('div', { class: 'form' }, form.elements),
    h('p', { class: 'muted' }, 'Tipp: Übungen, die du gern machst, kannst du unter „Übungen“ als Favorit merken. Der Coach nimmt sie dann bevorzugt.'),
    h('div', { class: 'bottom-action' }, start));
}

function showDraft(root, exercises) {
  const { draft, wishes, verdict } = open;
  const plan = draftPlan(draft);
  const result = analyse(plan, exercises, wishes);
  const redraw = () => { if (root.isConnected) showDraft(root, exercises); };
  const back = safely(async () => {
    const saved = await getWishes();
    open = null;
    if (!root.isConnected) return;
    showForm(root, exercises, saved);
    toTop(root);
  });

  const swap = (item) => safely(async () => {
    const name = exercises.get(item.exerciseId).name;
    const similar = similarTo(item.id, draft, exercises, wishes);
    let picked = await openSheet(`${name} tauschen`, (close) => [
      similar.length
        ? h('div', { class: 'list' }, similar.map((e) => withTechnique(e, e.name, row(e.name, e.favorite ? 'Favorit' : null, () => close(e)))))
        : emptyState('Es gibt keine ähnliche Übung, die zu deinen Wünschen passt.'),
      button('Alle Übungen zeigen', () => close('alle')),
    ], { tall: true });
    if (picked === 'alle') picked = await pickExercise(`${name} tauschen`);
    if (!picked || picked.id === item.exerciseId) return;
    if (draft.days.some((d) => d.items.includes(item) && d.items.some((i) => i.exerciseId === picked.id))) {
      toast('Diese Übung ist an dem Tag schon dabei.', true);
      return;
    }
    exercises.set(picked.id, picked); // könnte gerade erst angelegt worden sein
    const swapped = swapInDraft(draft, item.id, picked.id);
    const fit = (i) => (i.id === item.id ? swapItem(item, exercises.get(item.exerciseId), picked) : i);
    const next = { ...swapped, days: swapped.days.map((d) => ({ ...d, items: d.items.map(fit) })) };
    // Kompromisse bauen den Entwurf neu, das würde den Tausch verwerfen. Deshalb danach keine mehr anbieten.
    open = { draft: next, wishes, verdict: judge(next, wishes, exercises, { compromises: false }) };
    redraw();
  });

  const accept = (compromise) => safely(async () => {
    const changed = await saveWishes({ ...wishes, ...compromise.changes });
    create(changed, exercises);
    redraw();
    toTop(root);
  });

  const save = safely(async () => {
    const name = await askText('Plan speichern', `Mein ${plan.days.length}-Tage-Plan`, 'Name des Plans');
    if (!name) return;
    const saved = await addPlan({
      name, sessionsPerWeek: plan.sessionsPerWeek,
      days: plan.days.map((day) => ({ id: newId(), name: day.name, items: day.items.map((i) => ({ ...i, id: newId() })) })),
    });
    open = null;
    toast('Plan gespeichert');
    location.hash = `#/plaene/${saved.id}`;
  });

  const dayList = (day) => [
    h('div', { class: 'list' },
      dayRow(result.days.find((d) => d.id === day.id), exercises, wishes),
      day.items.map((item) => {
        const exercise = exercises.get(item.exerciseId);
        return withTechnique(exercise, exercise.name, row(exercise.name, formatTarget(item, exercise), swap(item),
          { trailing: h('span', { class: 'row-action' }, 'Tauschen'), label: `${exercise.name} tauschen` }));
      })),
  ];

  root.replaceChildren(
    header('Dein Entwurf', { back: '#/plaene', sub: 'Noch nicht gespeichert', action: button('Wünsche', back, 'quiet', { 'aria-label': 'Wünsche ändern' }) }),
    h('p', {}, draft.reason),
    verdict.problems.length ? h('section', { class: 'coach-card' },
      h('h3', {}, 'Das passt nicht ganz zusammen'),
      verdict.problems.map((text) => h('p', {}, text)),
      verdict.compromises.length ? h('p', { class: 'muted' }, verdict.compromises.length > 1 ? 'Mögliche Kompromisse:' : 'Möglicher Kompromiss:') : null,
      verdict.compromises.map((c) => h('div', { class: 'stack' },
        h('p', { class: 'change' }, c.label, h('span', { class: 'muted' }, c.effect)),
        button('So machen', accept(c), 'secondary', { 'aria-label': `So machen: ${c.label}` })))) : '',
    ...verdict.notes.map((text) => h('p', { class: 'muted' }, text)),
    ...(plan.days.length ? [
      h('h2', {}, 'Tage'),
      ...plan.days.flatMap(dayList),
      h('h2', {}, 'Sätze pro Woche'),
      areaRows(plan, result, exercises, wishes),
      h('h2', {}, 'Drücken und Ziehen'),
      h('div', { class: 'list' }, ratioRow(plan, result)),
      h('p', { class: 'muted disclaimer' }, 'Das sind Orientierungswerte, kein Ersatz für Trainer oder Arzt. Bei Schmerzen nicht weitertrainieren.'),
      h('div', { class: 'bottom-action' }, button('Plan speichern', save, 'primary')),
    ] : [button('Wünsche ändern', back, 'primary')]));
}
