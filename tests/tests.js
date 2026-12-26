// Läuft im Browser gegen eine eigene Testdatenbank. Echte Daten werden nie berührt.
import * as backup from '../js/backup.js';
import { bodyFigure, dayMuscles, drawnMuscles } from '../js/body.js';
import { CATALOG, MUSCLES, samplePlan } from '../js/catalog.js';
import * as coach from '../js/coach.js';
import * as builder from '../js/coach-builder.js';
import * as rules from '../js/coach-rules.js';
import * as coachStore from '../js/coach-store.js';
import * as db from '../js/db.js';
import { formatDuration, parseDuration, parseNumber } from '../js/format.js';
import { mediaFor, mediaIds } from '../js/media.js';
import '../js/range.js';
import * as store from '../js/store.js';
import { secondsLeft } from '../js/timer.js';
import { exerciseStage, exerciseThumb, showTechnique, withTechnique } from '../js/views/technique.js';

const NAME = 'gym-app-test';
const tests = [];
const test = (name, run) => tests.push([name, run]);
const equal = (actual, expected, note = '') => {
  const [a, b] = [actual, expected].map((v) => JSON.stringify(v));
  if (a !== b) throw new Error(`${note} erwartet ${b}, bekommen ${a}`);
};
const throws = async (run) => {
  try { await run(); } catch (error) { return error; }
  throw new Error('Fehler erwartet, aber es kam keiner');
};
const erase = (name) => new Promise((resolve, reject) => {
  const request = indexedDB.deleteDatabase(name);
  request.onsuccess = resolve;
  request.onerror = () => reject(request.error);
  request.onblocked = () => reject(new Error(`${name} ist blockiert`));
});
const fresh = async (options = {}) => {
  db.close();
  await new Promise((r) => { setTimeout(r, 20); });
  await erase(NAME);
  await erase(`${NAME}-sicherungen`);
  db.configure({ name: NAME, ...options });
};

async function doWorkout(dayIndex, sets) {
  const plan = await store.activePlan();
  const workout = await store.startWorkout(plan, plan.days[dayIndex]);
  for (const [i, weight, reps] of sets) await store.addSet({ workoutId: workout.id, item: workout.items[i], weight, reps });
  return store.finishWorkout(workout.id);
}

test('Katalog ist in sich stimmig', () => {
  equal(new Set(CATALOG.map((e) => e.id)).size, CATALOG.length, 'doppelte IDs');
  for (const e of CATALOG) for (const m of [...e.primary, ...e.secondary]) if (!MUSCLES[m]) throw new Error(`${e.id}: ${m}`);
  const used = samplePlan().days.flatMap((d) => d.items);
  for (const i of used) if (!CATALOG.some((e) => e.id === i.exerciseId)) throw new Error(i.exerciseId);
  equal(used.some((i) => i.exerciseId.includes('bank')), false, 'Bankdrücken im Beispielplan');
  equal(CATALOG.some((e) => e.id === 'bankdruecken'), true, 'Bankdrücken in der Liste');
});

test('Startdaten werden angelegt und eigene Änderungen nie überschrieben', async () => {
  await store.seed();
  equal((await store.listExercises()).length, CATALOG.length);
  await store.saveExercise({ ...(await store.getExercise('latzug')), name: 'Mein Latzug' });
  await store.deletePlan('beispielplan');
  await store.setMeta('catalogVersion', 0.5); // so sähe ein Katalog-Update aus
  await store.seed();
  equal((await store.getExercise('latzug')).name, 'Mein Latzug');
  equal((await store.listPlans()).length, 0, 'gelöschter Plan kam zurück');
});

test('Es läuft nie mehr als ein Training', async () => {
  await store.seed();
  const plan = await store.activePlan();
  const [a, b] = await Promise.all([store.startWorkout(plan, plan.days[0]), store.startWorkout(plan, plan.days[1])]);
  equal(a.id, b.id);
  equal((await db.getAll('workouts')).length, 1);
});

test('Jeder Satz ist einzeln gespeichert und übersteht einen Neustart', async () => {
  await store.seed();
  const plan = await store.activePlan();
  const workout = await store.startWorkout(plan, plan.days[0]);
  await Promise.all([8, 7, 6].map((reps) => store.addSet({ workoutId: workout.id, item: workout.items[0], weight: 57.5, reps })));
  db.close();
  const sets = await store.setsOf(workout.id);
  equal(sets.map((s) => s.position), [1, 2, 3]);
  equal(sets.map((s) => s.reps).sort(), [6, 7, 8]);
  equal((await store.activeWorkout()).id, workout.id);
});

test('Werte vom letzten Mal kommen aus dem jüngsten anderen Training', async () => {
  await store.seed();
  await doWorkout(0, [[0, 50, 8], [0, 50, 7]]);
  await new Promise((r) => { setTimeout(r, 5); });
  const second = await doWorkout(0, [[0, 52.5, 8], [1, 60, 8]]);
  equal((await store.lastSets('brustpresse', 'neu', 'bp-a1')).map((s) => s.weight), [52.5]);
  equal((await store.lastSets('brustpresse', second.id, 'bp-a1')).map((s) => s.reps), [8, 7]);
  equal(await store.lastSets('kniebeuge', 'neu', 'x'), []);
});

test('Vorschlag für den nächsten Satz', () => {
  const item = { repMin: 6, repMax: 8 };
  const s = (weight, reps) => ({ weight, reps });
  const suggest = (today, last, bodyweight = false) => store.suggestSet({ today, last, item, bodyweight });
  equal(suggest([], []), s(null, 6), 'erstes Mal');
  equal(suggest([], [], true), s(0, 6), 'Körpergewicht');
  equal(suggest([], [s(50, 8), s(50, 7)]), s(50, 8), 'erster Satz');
  equal(suggest([s(50, 8)], [s(50, 8), s(47.5, 7)]), s(47.5, 7), 'gleiches Gewicht wie letztes Mal');
  equal(suggest([s(55, 6)], [s(50, 8), s(50, 7)]), s(55, 6), 'heute schwerer');
  equal(suggest([s(50, 8), s(50, 8)], [s(50, 8)]), s(50, 8), 'mehr Sätze als letztes Mal');
});

test('Nächster Trainingstag läuft im Kreis', async () => {
  await store.seed();
  const plan = await store.activePlan();
  equal(store.nextDay(plan, []).name, 'Oberkörper A');
  await doWorkout(0, [[0, 50, 8]]);
  equal(store.nextDay(plan, await store.finishedWorkouts()).name, 'Beine');
  await new Promise((r) => { setTimeout(r, 5); });
  await doWorkout(2, [[0, 50, 8]]);
  equal(store.nextDay(plan, await store.finishedWorkouts()).name, 'Oberkörper A');
});

test('Planänderungen verändern alte Trainings nicht', async () => {
  await store.seed();
  const done = await doWorkout(0, [[0, 50, 8]]);
  await store.deletePlan('beispielplan');
  const kept = await store.getWorkout(done.id);
  equal([kept.dayName, kept.items.length, kept.items[0].name], ['Oberkörper A', 5, 'Brustpresse']);
});

test('Löschen eines Trainings entfernt nur dessen Sätze', async () => {
  await store.seed();
  const a = await doWorkout(0, [[0, 50, 8]]);
  const b = await doWorkout(1, [[0, 100, 8], [0, 100, 8]]);
  await store.deleteWorkout(a.id);
  equal((await db.getAll('sets')).map((s) => s.workoutId), [b.id, b.id]);
});

test('Vergessenes Training endet mit dem letzten Satz', async () => {
  await store.seed();
  const plan = await store.activePlan();
  const w = await store.startWorkout(plan, plan.days[0]);
  const then = Date.now() - 5 * 3600_000;
  await store.addSet({ workoutId: w.id, item: w.items[0], weight: 1, reps: 1, completedAt: then });
  equal((await store.finishWorkout(w.id)).finishedAt, then);
});

test('Wochenziel wird mit Datum festgehalten', async () => {
  await store.seed();
  equal((await db.getAll('goals')).map((g) => [g.validFrom, g.sessionsPerWeek]), [[store.localDate(), 3]]);
  await store.savePlan({ ...(await store.activePlan()), sessionsPerWeek: 4 });
  equal((await db.getAll('goals')).map((g) => g.sessionsPerWeek), [4]);
});

test('Export und Import ergeben exakt dieselben Daten', async () => {
  await store.seed();
  await doWorkout(0, [[0, 57.5, 8], [1, 60, 7]]);
  await store.setMeta('timer', { endsAt: 1 });
  const before = await backup.createExport();
  equal(before.data.meta.some((m) => m.key === 'timer'), false, 'Timer in der Datei');
  const text = await backup.toFile(before).text();
  await fresh();
  await store.seed();
  await backup.applyImport(backup.parseImport(text).data);
  equal((await backup.createExport()).data, before.data);
});

test('Beschädigte Dateien werden abgelehnt und ändern nichts', async () => {
  await store.seed();
  await doWorkout(0, [[0, 50, 8]]);
  const good = await backup.createExport();
  const variants = [
    'kein json', '{}', JSON.stringify({ ...good, app: 'andere' }), JSON.stringify({ ...good, schemaVersion: 99 }),
    JSON.stringify({ ...good, data: { ...good.data, sets: undefined } }),
    JSON.stringify({ ...good, data: { ...good.data, sets: [{ id: 'x' }] } }),
    JSON.stringify({ ...good, data: { ...good.data, plans: [{ id: 'x', name: 'y', days: [{}] }] } }),
  ];
  for (const text of variants) {
    const error = await throws(() => backup.parseImport(text));
    equal(error instanceof backup.ImportError, true, text.slice(0, 40));
  }
  equal((await backup.createExport()).data, good.data);
});

test('Scheitert ein Import mittendrin, bleibt der alte Stand', async () => {
  await store.seed();
  await doWorkout(0, [[0, 50, 8]]);
  const before = await db.dumpAll();
  await throws(() => db.replaceAll({ ...before, sets: [{ ohneId: true }] }));
  equal(await db.dumpAll(), before);
});

test('Vor dem Import entsteht eine Sicherung, die sich zurückholen lässt', async () => {
  await store.seed();
  const empty = (await backup.createExport()).data;
  await doWorkout(0, [[0, 50, 8]]);
  await backup.applyImport(empty);
  equal((await db.getAll('sets')).length, 0);
  const [saved] = await db.listBackups();
  await backup.restoreBackup(saved);
  equal((await db.getAll('sets')).map((s) => s.weight), [50]);
});

test('Datenbank-Update behält alle Daten und legt vorher eine Sicherung an', async () => {
  await store.seed();
  await doWorkout(0, [[0, 50, 8], [0, 50, 7]]);
  const before = await db.dumpAll();
  db.configure({ name: NAME, migrations: [...db.MIGRATIONS, (database) => { database.createObjectStore('zukunft'); }] });
  equal(await db.dumpAll(), before);
  const backups = await db.listBackups();
  equal([backups.length, backups[0].schemaVersion, backups[0].data.sets.length], [1, 1, 2]);
});

test('Scheitert ein Datenbank-Update, bleiben die Daten unverändert', async () => {
  await store.seed();
  await doWorkout(0, [[0, 50, 8]]);
  const before = await db.dumpAll();
  db.configure({ name: NAME, migrations: [...db.MIGRATIONS, (database) => { database.deleteObjectStore('sets'); throw new Error('kaputt'); }] });
  await throws(() => db.dumpAll());
  db.configure({ name: NAME });
  equal(await db.dumpAll(), before);
});

test('Eine ältere App öffnet neuere Daten nicht', async () => {
  await store.seed();
  db.configure({ name: NAME, migrations: [...db.MIGRATIONS, () => {}] });
  await db.dumpAll();
  db.configure({ name: NAME });
  equal((await throws(() => db.dumpAll())).name, 'DataTooNewError');
});

test('Es bleiben höchstens fünf automatische Sicherungen', async () => {
  for (let i = 1; i <= 7; i++) await db.addBackup(`Nr. ${i}`, 1, {});
  equal((await db.listBackups()).map((b) => b.reason), ['Nr. 7', 'Nr. 6', 'Nr. 5', 'Nr. 4', 'Nr. 3']);
});

test('Erinnerung an die Sicherung', () => {
  const day = 86_400_000;
  const now = 100 * day;
  const w = (daysAgo) => ({ finishedAt: now - daysAgo * day });
  equal(backup.exportIsDue(null, [], now), false);
  equal(backup.exportIsDue(null, [w(1)], now), false);
  equal(backup.exportIsDue(null, [w(1), w(2), w(3)], now), true);
  equal(backup.exportIsDue(now - 20 * day, [w(15)], now), true);
  equal(backup.exportIsDue(now - 10 * day, [w(15), w(2)], now), false);
});

test('Restzeit hängt nur von der Uhrzeit ab', () => {
  const timer = { endsAt: 1_000_000 };
  equal(secondsLeft(timer, 1_000_000 - 180_000), 180);
  equal(secondsLeft(timer, 1_000_000 + 5_000), -5);
});

test('Eingaben mit Komma und Uhrzeit', () => {
  equal(['57,5', '57.5', ' 60 ', '', 'abc', '-5', '1,2,3'].map(parseNumber), [57.5, 57.5, 60, null, null, null, null]);
  equal(['2:30', '3', '2,5', '0:45', 'x'].map(parseDuration), [150, 180, 150, 45, null]);
  equal(formatDuration(125), '2:05');
});

test('Offline-Liste enthält alle Programmdateien', async () => {
  const text = await (await fetch('../sw.js')).text();
  const files = [.../const FILES = \[([\s\S]*?)\];/.exec(text)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  for (const file of files) if (!(await fetch(`../${file}`)).ok) throw new Error(`${file} fehlt`);
  const seen = new Set();
  const visit = async (url) => {
    if (seen.has(url.href)) return;
    seen.add(url.href);
    const path = url.href.slice(new URL('../', location.href).href.length);
    if (!files.includes(path)) throw new Error(`${path} fehlt in sw.js`);
    const source = await (await fetch(url)).text();
    for (const [, target] of source.matchAll(/from '(\.[^']+)'/g)) await visit(new URL(target, url));
  };
  await visit(new URL('../js/app.js', location.href));
});

// Liest eine Liste aus sw.js, z. B. FILES.
const swList = async (name) => {
  const text = await (await fetch('../sw.js')).text();
  return [...new RegExp(`const ${name} = \\[([\\s\\S]*?)\\];`).exec(text)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
};

test('Animationen gehören zu echten Übungen und sind vollständig', async () => {
  const media = mediaIds().map((id) => [id, mediaFor(id)]);
  equal(mediaIds().sort(), CATALOG.map((e) => e.id).sort(), 'jede mitgelieferte Übung genau einmal');
  for (const [id, m] of media) {
    equal(m.steps.length > 1 && m.tips.length > 0, true, `${id}: Texte`);
    for (const [file, type] of [[m.video, 'video/mp4'], [m.poster, 'image/webp'], [m.thumb, 'image/webp']]) {
      const response = await fetch(`../${file}`);
      equal([response.ok, response.headers.get('Content-Type')], [true, type], file);
    }
  }
  equal(new Set(media.map(([, m]) => m.video)).size, media.length, 'Animation doppelt vergeben');
  equal(media.map(([, m]) => m.video).sort(), (await swList('CLIPS')).map((c) => `media/${c}.mp4`).sort(), 'Offline-Liste');
  equal([mediaFor('kniebeuge-gibt-es-nicht'), mediaFor(undefined), mediaFor('toString')], [null, null, null].map(() => undefined));
});

test('Teilstücke von Videos stimmen', async () => {
  const bytes = Uint8Array.from({ length: 100 }, (_, i) => i);
  const ask = async (range) => {
    const r = await self.rangeResponse(range, new Response(bytes, { headers: { 'Content-Type': 'video/mp4' } }));
    const body = [...new Uint8Array(await r.arrayBuffer())];
    return [r.status, r.headers.get('Content-Range'), body.length, body[0] ?? null, body.at(-1) ?? null];
  };
  equal(await ask('bytes=0-1'), [206, 'bytes 0-1/100', 2, 0, 1], 'Anfang');
  equal(await ask('bytes=40-59'), [206, 'bytes 40-59/100', 20, 40, 59], 'Mitte');
  equal(await ask('bytes=90-'), [206, 'bytes 90-99/100', 10, 90, 99], 'bis zum Ende');
  equal(await ask('bytes=90-500'), [206, 'bytes 90-99/100', 10, 90, 99], 'über das Ende hinaus');
  equal(await ask('bytes=-5'), [206, 'bytes 95-99/100', 5, 95, 99], 'die letzten fünf');
  equal(await ask('bytes=-500'), [206, 'bytes 0-99/100', 100, 0, 99], 'mehr als vorhanden');
  equal(await ask('bytes=100-'), [416, 'bytes */100', 0, null, null], 'hinter dem Ende');
  for (const odd of ['bytes=-', 'bytes=9-3', 'zeilen=1-2']) equal((await ask(odd)).slice(0, 3), [200, null, 100], odd);
});

test('Körperfigur kennt alle Muskeln', () => {
  equal([...drawnMuscles].sort(), Object.keys(MUSCLES).sort());
  const figure = bodyFigure({ primary: ['lat'], secondary: ['bizeps'] });
  equal([figure.querySelectorAll('.main').length, figure.querySelectorAll('.helper').length], [2, 2]);
  bodyFigure(undefined); // unbekannte Übung
});

test('Muskeln eines Tages: Hauptmuskel geht vor Hilfsmuskel', () => {
  const exercises = new Map(CATALOG.map((e) => [e.id, e]));
  const items = ['brustpresse', 'trizepsdruecken', 'gibt-es-nicht'].map((exerciseId) => ({ exerciseId }));
  equal(dayMuscles(items, exercises), { primary: ['brust', 'trizeps'], secondary: ['schulter_vorn'] });
});

test('Eigene Übung: Körperfigur statt Video, Name bleibt Text', async () => {
  const own = { id: store.newId(), name: '<b>Meine</b>', primary: ['brust'], secondary: [] };
  const stage = exerciseStage(own, own.name);
  equal([stage.querySelectorAll('video').length, stage.querySelectorAll('svg.body-figure').length], [0, 1]);
  const closed = showTechnique(own);
  const dialog = document.querySelector('dialog[open]');
  equal([dialog.querySelector('h2').textContent, dialog.querySelectorAll('video, b').length], ['<b>Meine</b>', 0]);
  dialog.close();
  await closed;
});

test('Muskeln mitgelieferter Übungen kommen aus dem Katalog, eigene bleiben eigene', async () => {
  await store.seed();
  await db.put('exercises', { ...(await db.get('exercises', 'latzug')), primary: ['waden'], secondary: [] });
  const own = await store.saveExercise({ name: 'Eigene', equipment: 'sonstiges', type: 'weight', step: 1, primary: [], secondary: [] });
  const map = await store.exerciseMap();
  const known = CATALOG.find((e) => e.id === 'latzug');
  equal([map.get('latzug').primary, (await store.getExercise('latzug')).secondary], [known.primary, known.secondary]);
  equal(map.get(own.id).primary, []);
  equal((await db.get('exercises', 'latzug')).primary, ['waden'], 'gespeicherte Daten unberührt');
  backup.parseImport(JSON.stringify(await backup.createExport())); // Übung ohne Muskeln bleibt importierbar
});

test('Vorschaubild: Standbild lädt nach, sonst Körperfigur', () => {
  const known = CATALOG.find((e) => e.id === 'latzug');
  const img = exerciseThumb(known, { lazy: true }).querySelector('img');
  equal([img.loading, img.getAttribute('src')], ['lazy', mediaFor('latzug').thumb]);
  equal(withTechnique(known, known.name).querySelectorAll('video').length, 0, 'Video in der Liste');
  for (const e of [undefined, { id: store.newId(), name: 'x', primary: [], secondary: [] }]) {
    equal(exerciseThumb(e).querySelectorAll('svg.body-figure').length, 1);
  }
});

// ---- Coach ----

const known = new Map(CATALOG.map((e) => [e.id, e]));
const wish = (changes = {}) => ({ ...rules.DEFAULT_WISHES, ...changes });
// planOf([['curls_kh', 8], 'latzug'], …): je Liste ein Tag. Ohne Angabe 4 Sätze, 2:30 Pause.
const planOf = (days, extra = {}) => ({
  id: 'p', name: 'P', active: true, sessionsPerWeek: days.length,
  days: days.map((items, d) => ({
    id: `t${d}`, name: `Tag ${d + 1}`,
    items: items.map((entry, i) => {
      const [exerciseId, sets = 4, restSec = 150] = [entry].flat();
      return { id: `t${d}i${i}`, exerciseId, sets, repMin: 6, repMax: 8, restSec };
    }),
  })),
  ...extra,
});
const check = (days, { wishes = wish(), exercises = known, ...extra } = {}) => coach.analyse(planOf(days, extra), exercises, wishes);
const kinds = (result) => result.problems.map((p) => p.kind);

test('Coach: 8 Sätze Curls und 8 Sätze Latzug sind 12 Sätze Bizeps', () => {
  const { areas } = check([[['curls_kh', 8], ['latzug', 8]]]);
  equal([areas.bizeps.sets, areas.bizeps.status], [12, 'passt']);
  equal(areas.ruecken.sets, 8, 'Latissimus und oberer Rücken zählen nur einmal');
});

test('Coach: 6 Übungen mit 4 Sätzen und 2:30 Pause dauern 76 Minuten', () => {
  const day = ['brustpresse', 'latzug', 'schulterdruecken_kh', 'rudern_kabel', 'seitheben', 'curls_kh'];
  equal(check([day]).days[0].minutes, 76);
  equal(coach.minutesOf([]), 0);
});

test('Coach: Grenzen von wenig, knapp, passt und viel', () => {
  equal([0, 5.5, 6, 9.5, 10, 20, 20.5].map(rules.statusOf), ['wenig', 'wenig', 'knapp', 'knapp', 'passt', 'passt', 'viel']);
});

test('Coach: Tage zählen so oft, wie sie pro Woche dran sind', () => {
  equal(check([['wadenheben_stehend']], { sessionsPerWeek: 3 }).areas.waden.sets, 12);
  equal(check([['wadenheben_stehend'], ['brustpresse']], { sessionsPerWeek: 3 }).areas.waden.sets, 6);
  equal(check([['wadenheben_stehend'], []], { sessionsPerWeek: 2 }).areas.waden.sets, 8, 'leere Tage werden nicht trainiert');
});

test('Coach: Regeln passen zum Katalog', () => {
  const ids = Object.values(rules.MOVEMENTS).flatMap((m) => m.ids);
  equal([...ids].sort(), CATALOG.map((e) => e.id).sort(), 'jede Übung hat genau eine Bewegungsart');
  const muscles = Object.values({ ...rules.AREAS, ...rules.OTHER_AREAS }).flatMap((a) => a.muscles);
  equal([...muscles].sort(), Object.keys(MUSCLES).sort(), 'jeder Muskel gehört zu genau einer Gruppe');
  for (const id of rules.DEFAULT_WISHES.excluded) if (!known.has(id)) throw new Error(id);
  for (const id of [...rules.DEFAULT_WISHES.focus, ...rules.DEFAULT_WISHES.minor]) if (!rules.AREAS[id]) throw new Error(id);
});

test('Coach: erkennt die einzelnen Probleme', () => {
  const has = (kind, days, extra) => equal(kinds(check(days, extra)).includes(kind), true, kind);
  const not = (kind, days, extra) => equal(kinds(check(days, extra)).includes(kind), false, `nicht ${kind}`);
  const six = ['brustpresse', 'latzug', 'seitheben', 'curls_kh', 'trizepsdruecken', 'crunch_maschine'];
  not('dauer', [six]);
  has('dauer', [[...six, 'beinpresse']]);
  has('gleiche_uebung', [['latzug', 'latzug_eng']]);
  not('gleiche_uebung', [['latzug'], ['latzug_eng']]);
  has('verhaeltnis', [['brustpresse', 'butterfly']]);
  not('verhaeltnis', [['brustpresse', 'latzug']]);
  has('zu_viel', [[['brustpresse', 11]]]);
  not('zu_viel', [[['brustpresse', 10]]]);
  has('zu_viel', [[['brustpresse', 7]], [['butterfly', 7]], [['brustpresse', 7]]]);
  // Beine sind weniger wichtig: gleicher Wert, sanfterer Hinweis
  const legs = check([['brustpresse']]);
  equal([legs.areas.waden.status, legs.problems.find((p) => p.area === 'waden').kind], ['wenig', 'unwichtig_wenig']);
  equal(check([['brustpresse']], { wishes: wish({ minor: [] }) }).problems.find((p) => p.area === 'waden').kind, 'muskel_wenig');
});

test('Coach: zwei Tage hintereinander nur mit Wochentagen, auch von Sonntag auf Montag', () => {
  const days = (a, b) => {
    const plan = planOf([['brustpresse'], ['butterfly']]);
    if (a) plan.days[0].weekdays = a;
    if (b) plan.days[1].weekdays = b;
    return coach.analyse(plan, known, wish()).problems.filter((p) => p.kind === 'tage_hintereinander').length;
  };
  equal([days(), days([1], [3]), days([1], [2]), days([7], [1]), days([1], [7]), days([4, 5])], [0, 0, 1, 1, 1, 1]);
});

test('Coach: Hinweise stehen nach Wichtigkeit und lassen sich ignorieren', () => {
  const result = check([['latzug', 'latzug_eng'], ['beinpresse']]);
  const ranks = result.problems.map((p) => p.rank);
  equal(ranks, [...ranks].sort((a, b) => a - b));
  const [first] = result.problems;
  equal(coach.hintsOf(result, { [first.key]: first.score }).open.includes(first), false, 'ignoriert');
  equal(coach.hintsOf(result, { [first.key]: first.score - 1 }).open.includes(first), true, 'schlimmer geworden');
});

test('Coach: fehlende Muskelangaben werden erfragt, nicht geraten', () => {
  const exercises = new Map([...known, ['eigen', { id: 'eigen', name: 'Eigene', custom: true, primary: [], secondary: [] }]]);
  const open = check([['eigen', 'latzug', 'latzug_eng']], { exercises });
  equal(open.missing, ['eigen']);
  equal([...new Set(coach.hintsOf(open).open.map((p) => p.kind))], ['gleiche_uebung'], 'keine Aussagen zu fehlenden Sätzen');
  const skipped = check([['eigen']], { exercises, wishes: wish({ uncounted: ['eigen'] }) });
  equal([skipped.missing, skipped.uncounted], [[], ['eigen']]);
  for (const p of open.problems) {
    const best = coach.suggest(p, planOf([['eigen', 'latzug', 'latzug_eng']]), exercises, wish());
    if (JSON.stringify(best?.change ?? '').includes('"exerciseId":"eigen"')) throw new Error('schlägt Übung ohne Muskeln vor');
  }
});

test('Coach: Beispielplan bekommt Bauch als ersten Hinweis und einen brauchbaren Vorschlag', () => {
  const plan = samplePlan();
  const result = coach.analyse(plan, known, wish());
  equal(Object.fromEntries(Object.entries(result.areas).map(([id, a]) => [id, a.sets])), {
    brust: 8, ruecken: 16, schulter_vorn: 8, schulter_seite: 8, schulter_hinten: 6, bizeps: 12, trizeps: 10,
    bauch: 0, bein_vorn: 8, bein_hinten: 10, po: 8, waden: 6,
  });
  equal(result.days.map((d) => d.minutes), [69, 61, 65]);
  equal(result.problems[0].key, 'muskel:bauch');
  const best = coach.suggest(result.problems[0], plan, known, wish());
  equal([best.change.type, best.after.areas.bauch.sets], ['add', 4]);
  equal(coach.compare(result, best.after).areas.map((a) => a.id), ['bauch']);
});

// Einfacher Zufall mit festem Startwert, damit Fehler wiederholbar sind
const random = (seed) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648;
  return seed / 2147483648;
};

test('Coach: kein Vorschlag schadet an anderer Stelle (200 zufällige Pläne)', () => {
  const next = random(7);
  const pick = (list) => list[Math.floor(next() * list.length)];
  let suggestions = 0;
  for (let n = 0; n < 200; n++) {
    const days = Array.from({ length: 1 + Math.floor(next() * 5) }, () =>
      Array.from({ length: Math.floor(next() * 9) }, () => [pick(CATALOG).id, 1 + Math.floor(next() * 8), pick([60, 120, 150, 180])]));
    const plan = planOf(days, { sessionsPerWeek: 1 + Math.floor(next() * 6) });
    for (const day of plan.days) if (next() < 0.5) day.weekdays = [1 + Math.floor(next() * 7)];
    const wishes = wish({ maxMinutes: pick([45, 60, 80, 100]), minor: pick([[], rules.DEFAULT_WISHES.minor]) });
    const untouched = JSON.stringify(plan);
    const before = coach.analyse(plan, known, wishes);
    const old = new Map(before.problems.map((p) => [p.key, p]));
    for (const problem of before.problems) {
      const text = coach.describeProblem(problem, before, wishes);
      if (/undefined|NaN|null/.test(Object.values(text).join())) throw new Error(JSON.stringify(text));
      const best = coach.suggest(problem, plan, known, wishes, before);
      if (!best) continue;
      suggestions++;
      const where = `Plan ${n}, ${problem.key}, ${JSON.stringify(best.change)}`;
      if (/undefined|NaN/.test(coach.describeChange(best.change, plan, known))) throw new Error(where);
      const after = coach.analyse(best.plan, known, wishes);
      equal(after.total < before.total, true, `insgesamt besser: ${where}`);
      const target = after.problems.find((p) => p.key === problem.key);
      equal(!target || target.score < problem.score, true, `hilft: ${where}`);
      for (const p of after.problems) {
        const worse = p.score > (old.get(p.key)?.score ?? 0) + 1e-6;
        if (worse && p.rank <= Math.max(5, problem.rank)) throw new Error(`verschlimmert ${p.key}: ${where}`);
        if (p.kind === 'gleiche_uebung' && worse) throw new Error(`fast gleiche Übung: ${where}`);
      }
      const added = best.change.exerciseId ?? best.change.item?.exerciseId;
      if (added && wishes.excluded.includes(added)) throw new Error(`ausgeschlossen: ${where}`);
      const { sets } = best.change.item ?? best.change;
      if (best.change.type !== 'swap' && sets !== undefined && (sets < 2 || (sets > 5 && best.change.type === 'add'))) throw new Error(`Sätze: ${where}`);
    }
    equal(JSON.stringify(plan), untouched, 'Prüfen verändert den Plan');
  }
  equal(suggestions > 300, true, `Vorschläge gefunden: ${suggestions}`);
});

test('Coach: ausgeblendete und ausgeschlossene Übungen werden nie vorgeschlagen', () => {
  const abs = ['crunch_kabel', 'crunch_maschine', 'beinheben'];
  const exercises = new Map(CATALOG.map((e) => [e.id, { ...e, archived: e.id === 'crunch_maschine' }]));
  const wishes = wish({ excluded: ['beinheben'] });
  const plan = samplePlan();
  const [bauch] = coach.analyse(plan, exercises, wishes).problems;
  equal(coach.suggest(bauch, plan, exercises, wishes).change.item.exerciseId, 'crunch_kabel');
  equal(coach.suggest(bauch, plan, exercises, wish({ excluded: abs })), null);
});

test('Coach: reine Bein- und Oberkörpertage bleiben beim Thema', () => {
  const [upper, legs] = samplePlan().days;
  const suits = (id, day) => coach.suitsDay(known.get(id), day, known);
  equal([suits('seitheben', legs), suits('seitheben', upper), suits('beinpresse', upper)], [false, true, false]);
  equal([suits('beinheben', legs), suits('beinheben', upper)], [true, true], 'Bauch passt überall');
  const mixed = { ...legs, items: [...legs.items, ...upper.items] };
  equal([suits('seitheben', mixed), suits('seitheben', { ...legs, items: legs.items.slice(0, 2) })], [true, true]);
});

test('Coach: Übernehmen und Rückgängig, Training und Verlauf bleiben unberührt', async () => {
  await store.seed();
  await doWorkout(0, [[0, 50, 8]]);
  const plan = await store.activePlan();
  const running = await store.startWorkout(plan, plan.days[1]);
  const [workouts, sets] = [await db.getAll('workouts'), await db.getAll('sets')];
  const exercises = await store.exerciseMap();
  const wishes = await coachStore.getWishes();
  const [problem] = coach.analyse(plan, exercises, wishes).problems;
  const { change } = coach.suggest(problem, plan, exercises, wishes);
  equal(await store.getPlan(plan.id), plan, 'Prüfen und Vorschlagen speichert nichts');

  const saved = await coachStore.applyToPlan(plan, change, 'Test');
  const ids = saved.days.flatMap((d) => d.items.map((i) => i.id));
  equal([ids.length, new Set(ids).size, ids.includes(coach.NEW_ITEM)], [16, 16, false]);
  equal(await db.getAll('workouts'), workouts, 'Trainings');
  equal(await db.getAll('sets'), sets, 'Sätze');
  equal((await store.activeWorkout()).id, running.id);

  db.close(); // wie nach einem Neustart
  equal((await coachStore.lastStep(await store.getPlan(plan.id))).label, 'Test');
  await store.savePlan({ ...(await store.getPlan(plan.id)), name: 'Umbenannt' });
  const back = await coachStore.undoLast(plan.id);
  equal([back.days, back.name], [plan.days, 'Umbenannt']);
  equal(await coachStore.lastStep(back), null);
});

test('Coach: veralteter Stand wird nicht überschrieben', async () => {
  await store.seed();
  const plan = await store.activePlan();
  const change = { type: 'sets', dayId: plan.days[0].id, itemId: plan.days[0].items[0].id, sets: 5 };
  const saved = await coachStore.applyToPlan(plan, change, 'Eins');
  await throws(() => coachStore.applyToPlan(plan, change, 'Zwei'));
  equal(await store.getPlan(plan.id), saved);
  saved.days[0].items[1].sets = 2; // von Hand geändert
  const manual = await store.savePlan(saved);
  equal(await coachStore.lastStep(manual), null);
  await throws(() => coachStore.undoLast(plan.id));
  equal(await store.getPlan(plan.id), manual, 'Handänderung bleibt');
});

test('Coach: Wünsche und Wochentage überstehen Export und Import, Unsinn fällt auf Vorgaben zurück', async () => {
  await store.seed();
  equal(await coachStore.getWishes(), rules.DEFAULT_WISHES);
  await coachStore.saveWishes({ maxMinutes: 45, focus: ['po'], minor: ['po', 'waden'] });
  await coachStore.ignoreHint('beispielplan', { key: 'muskel:bauch', score: 60 });
  const plan = await store.activePlan();
  plan.days[0].weekdays = [1];
  await store.savePlan(plan);
  await coachStore.applyToPlan(plan, { type: 'sets', dayId: plan.days[0].id, itemId: plan.days[0].items[0].id, sets: 5 }, 'Test');
  const file = await backup.createExport();
  equal(file.data.meta.some((m) => m.key === 'coachUndo'), false, 'Rückweg gehört nicht in die Datei');
  await fresh();
  await store.seed();
  await backup.applyImport(backup.parseImport(JSON.stringify(file)).data);
  const wishes = await coachStore.getWishes();
  equal([wishes.maxMinutes, wishes.focus, wishes.minor], [45, ['po'], ['waden']]);
  equal(await coachStore.getIgnored('beispielplan'), { 'muskel:bauch': 60 });
  equal((await store.activePlan()).days[0].weekdays, [1]);
  await store.setMeta('coachWishes', { maxMinutes: 'x', focus: 'brust', minor: ['gibt-es-nicht'] });
  const repaired = await coachStore.getWishes();
  equal([repaired.maxMinutes, repaired.focus, repaired.minor], [80, rules.DEFAULT_WISHES.focus, []]);
  await coachStore.forgetPlan('beispielplan');
  equal(await coachStore.getIgnored('beispielplan'), {});
});

// ---- Coach: Plan erstellen ----

const draftIds = (draft) => draft.days.map((d) => d.items.map((i) => i.exerciseId));
const areaSets = (draft, wishes, exercises = known) =>
  Object.fromEntries(Object.entries(coach.analyse(builder.draftPlan(draft), exercises, wishes).areas).map(([id, a]) => [id, a.sets]));

// Prüft alles, was für jeden Entwurf gelten muss.
function checkDraft(draft, wishes, exercises, where) {
  const expected = builder.frameFor(wishes).days.length;
  equal(draft.days.length, expected, `Tage: ${where}`);
  for (const day of draft.days) {
    if (coach.minutesOf(day.items) > wishes.maxMinutes) throw new Error(`zu lang: ${where}`);
    const kinds = day.items.map((i) => rules.movementOf(i.exerciseId));
    equal(new Set(kinds).size, kinds.length, `fast gleiche Übungen: ${where}`);
    const big = day.items.map((i) => rules.isCompound(i.exerciseId));
    equal(big, [...big].sort((a, b) => b - a), `große Übungen zuerst: ${where}`);
    for (const item of day.items) {
      const e = exercises.get(item.exerciseId);
      if (wishes.excluded.includes(e.id)) throw new Error(`ausgeschlossen ${e.id}: ${where}`);
      if (!wishes.equipment.includes(e.equipment)) throw new Error(`Gerät fehlt ${e.id}: ${where}`);
      if (e.archived || !e.primary.length) throw new Error(`nicht erlaubt ${e.id}: ${where}`);
      if (item.sets > wishes.sets || item.sets < Math.min(2, wishes.sets)) throw new Error(`Sätze ${item.sets}: ${where}`);
      equal([item.repMin, item.repMax, item.restSec], [wishes.repMin, wishes.repMax, wishes.restSec], where);
    }
  }
  const ids = draft.days.flatMap((d) => d.items.map((i) => i.id));
  equal(new Set(ids).size, ids.length, `doppelte Kennung: ${where}`);
}

test('Plan erstellen: Standardwünsche ergeben 2× Oberkörper und 1× Beine, je 6 Übungen und 76 Minuten', () => {
  const wishes = wish();
  const draft = builder.buildDraft(wishes, known);
  checkDraft(draft, wishes, known, 'Standard');
  equal(draft.days.map((d) => [d.name, d.items.length, coach.minutesOf(d.items)]),
    [['Oberkörper A', 6, 76], ['Beine', 6, 76], ['Oberkörper B', 6, 76]]);
  const sets = areaSets(draft, wishes);
  for (const area of wishes.focus) equal(sets[area] >= 10 && sets[area] <= 20, true, `${area}: ${sets[area]}`);
  equal(draftIds(draft).flat().some((id) => id.includes('bank')), false, 'kein Bankdrücken');
  equal(builder.judge(draft, wishes, known), { problems: [], notes: [], compromises: [] });
  equal(draft, builder.buildDraft(wishes, known), 'gleiche Wünsche, gleicher Entwurf');
});

test('Plan erstellen: Ausschlüsse, Geräte und Höchstdauer gelten bei allen Tagen und Dauern', () => {
  const next = random(11);
  const devices = rules.DEFAULT_WISHES.equipment;
  for (const days of [2, 3, 4, 5]) {
    for (const maxMinutes of [10, 20, 30, 45, 60, 80, 100, 150]) {
      const own = Array.from({ length: 12 }, () => CATALOG[Math.floor(next() * CATALOG.length)].id);
      for (const excluded of [rules.DEFAULT_WISHES.excluded, own]) {
        const wishes = wish({
          days, maxMinutes, minMinutes: Math.max(10, maxMinutes - 20), excluded,
          minor: next() < 0.5 ? [] : rules.DEFAULT_WISHES.minor,
          equipment: excluded === own ? devices.filter(() => next() < 0.7) : devices,
        });
        const draft = builder.buildDraft(wishes, known, { quick: true });
        const where = `${days} Tage, ${maxMinutes} min, ${wishes.equipment}, ohne ${excluded}`;
        checkDraft(draft, wishes, known, where);
        const text = JSON.stringify(builder.judge(draft, wishes, known, { compromises: false }));
        if (/undefined|NaN/.test(text)) throw new Error(`${text}: ${where}`);
      }
    }
  }
});

test('Plan erstellen: das Grundgerüst passt zu Tagen und Beinen', () => {
  const names = (changes) => builder.frameFor(wish(changes)).days.map((d) => d.name);
  equal(names({ days: 3 }), ['Oberkörper A', 'Beine', 'Oberkörper B']);
  equal(names({ days: 3, minor: [] }), ['Ganzkörper A', 'Ganzkörper B', 'Ganzkörper C']);
  equal(names({ days: 4, minor: [] }), ['Oberkörper A', 'Unterkörper A', 'Oberkörper B', 'Unterkörper B']);
  equal(names({ days: 4 }), ['Drücken', 'Beine', 'Ziehen', 'Arme und Schultern']);
  for (const frames of Object.values(rules.FRAMES)) {
    for (const [n, frame] of Object.entries(frames)) {
      equal([frame.days.length, frame.reason.length > 20], [Number(n), true]);
      const areas = Object.keys({ ...rules.AREAS, ...rules.OTHER_AREAS });
      for (const day of frame.days) {
        for (const a of day.areas) if (!areas.includes(a)) throw new Error(a);
        for (const m of day.big.flat()) if (!rules.MOVEMENTS[m]?.compound) throw new Error(m);
      }
    }
  }
});

test('Plan erstellen: Favoriten werden bevorzugt', () => {
  const exercises = new Map(CATALOG.map((e) => [e.id, { ...e, favorite: ['klimmzuege', 'french_press'].includes(e.id) }]));
  const used = draftIds(builder.buildDraft(wish(), exercises)).flat();
  equal([used.includes('klimmzuege'), used.includes('french_press')], [true, true]);
});

test('Plan erstellen: unpassende Wünsche werden benannt, Kompromisse halten ihr Versprechen', () => {
  const wishes = wish({ minMinutes: 30, maxMinutes: 45 });
  const verdict = builder.judge(builder.buildDraft(wishes, known), wishes, known);
  equal([verdict.problems.length > 0, verdict.compromises.length], [true, 2]);
  for (const { changes, effect } of verdict.compromises) {
    const next = { ...wishes, ...changes };
    const after = builder.judge(builder.buildDraft(next, known), next, known, { compromises: false });
    equal(after.problems.length === 0, effect.includes('Nichts Wichtiges'), JSON.stringify(changes));
  }
  const none = wish({ equipment: [] });
  equal(builder.judge(builder.buildDraft(none, known), none, known).problems[0].startsWith('Mit deinen Geräten'), true);
  const tiny = wish({ minMinutes: 10, maxMinutes: 10 });
  const draft = builder.buildDraft(tiny, known);
  equal(builder.judge(draft, tiny, known).problems.some((p) => p.startsWith('In 10 min')), true);
});

test('Plan erstellen: Tauschen bietet nur Ähnliches und Erlaubtes an', () => {
  const wishes = wish();
  const draft = builder.buildDraft(wishes, known);
  for (const day of draft.days) {
    for (const item of day.items) {
      const similar = builder.similarTo(item.id, draft, known, wishes);
      const own = known.get(item.exerciseId);
      for (const e of similar) {
        if (wishes.excluded.includes(e.id) || day.items.some((i) => i.exerciseId === e.id)) throw new Error(e.id);
        const [a, b] = [coach.loadOf(own), coach.loadOf(e)];
        if (!Object.keys(a).some((k) => a[k] === 1 && b[k] === 1)) throw new Error(`${own.id} → ${e.id}`);
      }
      if (similar.length) {
        const next = builder.swapInDraft(draft, item.id, similar[0].id);
        equal(draftIds(next).flat().filter((id, i) => id !== draftIds(draft).flat()[i]), [similar[0].id]);
      }
    }
  }
});

test('Plan erstellen: Speichern legt einen neuen Plan an, vorhandene bleiben unverändert', async () => {
  await store.seed();
  const before = await store.listPlans();
  const { days, sessionsPerWeek } = builder.draftPlan(builder.buildDraft(wish(), await store.exerciseMap()));
  const saved = await store.addPlan({ name: 'Neu', days, sessionsPerWeek });
  equal((await store.listPlans()).filter((p) => p.id !== saved.id), before);
  equal([saved.active, saved.sessionsPerWeek, (await store.activePlan()).id], [false, 3, 'beispielplan']);
  backup.parseImport(JSON.stringify(await backup.createExport()));
});

const list = document.getElementById('list');
let failed = 0;
for (const [name, run] of tests) {
  const line = document.createElement('li');
  try {
    await fresh();
    await run();
    line.className = 'ok';
    line.textContent = name;
  } catch (error) {
    failed++;
    line.className = 'fail';
    line.textContent = `${name}: ${error.message}`;
    console.error(name, error);
  }
  list.append(line);
}
await fresh().catch(() => {});
document.getElementById('result').textContent = failed ? `${failed} von ${tests.length} fehlgeschlagen` : `Alle ${tests.length} Tests bestanden`;
