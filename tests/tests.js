// Läuft im Browser gegen eine eigene Testdatenbank. Echte Daten werden nie berührt.
import * as adjust from '../js/adjust.js';
import * as backup from '../js/backup.js';
import { bodyFigure, dayMuscles, drawnMuscles } from '../js/body.js';
import { CATALOG, EQUIPMENT, MUSCLES, samplePlan } from '../js/catalog.js';
import * as coach from '../js/coach.js';
import * as builder from '../js/coach-builder.js';
import * as rules from '../js/coach-rules.js';
import * as coachStore from '../js/coach-store.js';
import * as db from '../js/db.js';
import { formatDuration, formatSet, parseDuration, parseNumber } from '../js/format.js';
import { mediaFor, mediaIds } from '../js/media.js';
import '../js/range.js';
import * as progress from '../js/progress.js';
import * as progressStore from '../js/progress-store.js';
import { matcher, searchIds } from '../js/search.js';
import * as store from '../js/store.js';
import * as streak from '../js/streak.js';
import * as streakStore from '../js/streak-store.js';
import { currentTimer, extendTimer, partLeft, secondsLeft, startTimer } from '../js/timer.js';
import { swipeToDelete } from '../js/swipe.js';
import { progressText, targetText } from '../js/views/progress.js';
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

test('Jede Übung ist vollständig und eindeutig benannt', () => {
  equal([CATALOG.length, new Set(CATALOG.map((e) => e.name)).size], [183, 183], 'Anzahl und Namen');
  equal(searchIds().sort(), CATALOG.map((e) => e.id).sort(), 'Suchbegriffe');
  for (const e of CATALOG) {
    equal([e.name.length > 2, e.primary.length > 0, e.equipment in EQUIPMENT, e.step > 0, !!mediaFor(e.id)], [true, true, true, true, true], e.id);
    equal(['weight', 'bodyweight', 'assisted', 'hold'].includes(e.type), true, `${e.id}: Zählweise`);
    equal(e.primary.some((m) => e.secondary.includes(m)), false, `${e.id}: Muskel doppelt`);
    if (e.equipment === 'koerper') equal(['bodyweight', 'hold'].includes(e.type), true, `${e.id}: Körpergewicht`);
  }
  const typed = (type) => CATALOG.filter((e) => e.type === type).map((e) => e.id);
  equal([typed('hold'), typed('assisted')], [['plank', 'side_plank'], ['klimmzuege_band']]);
});

test('Suche findet englische, andere und verschieden geschriebene Namen', () => {
  const find = (text) => { const match = matcher(text); return CATALOG.filter((e) => match(e)).map((e) => e.id); };
  for (const [text, id] of [['Bench Press', 'bankdruecken'], ['lat pull down', 'latzug'], ['Latziehen', 'latzug'], ['Bizeps-Curls', 'curls_kh'],
    ['KH Schulterdrücken', 'schulterdruecken_kh'], ['Rueckenstrecker', 'rueckenstrecker'], ['stepups', 'step_ups_kh'], ['step ups', 'step_ups_kh'],
    ['Farmers Walk', 'farmers_walk'], ['Planke', 'plank'], ['Seated Leg Curl', 'beinbeuger_sitzend'], ['smith squat', 'kniebeuge_multipresse'], ['  trizeps  ', 'trizepsmaschine']]) {
    equal(find(text).includes(id), true, text);
  }
  equal([find('').length, find('gibt es nicht').length], [CATALOG.length, 0]);
  const match = matcher('hammergriff');
  equal([match({ id: 'toString', name: 'x', primary: [], equipment: 'maschine' }), match({ id: 'x', name: 'Hammergriff', primary: [], equipment: 'maschine' })], [0, 2]);
});

test('Neue Übungen kommen dazu, alles Vorhandene bleibt unverändert', async () => {
  // Stand vor 1.12.0: nur die ersten 51 Übungen, eine davon angepasst, dazu eine eigene, ein Plan und ein laufendes Training
  await store.seed();
  for (const e of CATALOG.slice(51)) await db.run(['exercises'], 'readwrite', (tx) => { tx.objectStore('exercises').delete(e.id); });
  await store.saveExercise({ ...(await store.getExercise('latzug')), name: 'Mein Latzug', step: 1.25, favorite: true });
  await store.saveExercise({ name: 'Goblet Squat', equipment: 'kurzhantel', type: 'weight', step: 2, primary: [], secondary: [] });
  await doWorkout(0, [[0, 50, 8]]);
  const plan = await store.activePlan();
  await store.startWorkout(plan, plan.days[1]);
  await store.setMeta('catalogVersion', 1);
  const read = async () => Object.fromEntries(await Promise.all(['exercises', 'plans', 'workouts', 'sets'].map(async (s) => [s, await db.getAll(s)])));
  const before = await read();
  equal(before.exercises.length, 52);
  await store.seed();
  const after = await read();
  equal(after.exercises.length, CATALOG.length + 1);
  const old = new Set(before.exercises.map((e) => e.id));
  equal({ ...after, exercises: after.exercises.filter((e) => old.has(e.id)) }, before);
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
  const item = second.items[0];
  const sessions = await progressStore.sessionsOf('brustpresse');
  equal(progress.lastSets(sessions, item).map((s) => s.weight), [52.5]);
  equal(progress.lastSets(sessions.filter((s) => s.workoutId !== second.id), item).map((s) => s.reps), [8, 7]);
  equal(progress.lastSets([], item), []);
});

test('Vorschlag für den nächsten Satz', () => {
  const item = { repMin: 6, repMax: 8 };
  const s = (weight, reps) => ({ weight, reps });
  const suggest = (today, last, startWeight) => store.suggestSet({ today, last, item, startWeight });
  equal(suggest([], []), s(null, 6), 'erstes Mal');
  equal(suggest([], [], 0), s(0, 6), 'Körpergewicht');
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

test('Pause verlängern und verkürzen', () => {
  startTimer(60);
  extendTimer(30);
  equal(Math.round(secondsLeft(currentTimer())), 90);
  equal(partLeft(currentTimer()) > 0.99, true, 'Balken voll');
  extendTimer(-30);
  extendTimer(-30);
  equal(Math.round(secondsLeft(currentTimer())), 30);
  extendTimer(-30);
  equal(currentTimer(), null, 'Pause zu Ende');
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
  equal(media.map(([, m]) => m.video).sort(), (await swList('CLIPS')).map((c) => `media/${c}-blau.mp4`).sort(), 'Offline-Liste');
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
  equal([dialog.querySelector('h1').textContent, dialog.querySelectorAll('video, b').length], ['<b>Meine</b>', 0]);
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

test('Wischen zum Löschen: erst nach Bestätigung verschwindet die Zeile', async () => {
  const calls = [];
  let answer = false;
  const element = swipeToDelete(document.createElement('p'), 'Plan löschen', async () => { calls.push('frage'); return answer; }, () => calls.push('fertig'));
  document.body.append(element);
  const action = element.querySelector('button');
  equal(action.inert, true, 'zugeklappt nicht erreichbar');
  const tap = async () => { action.click(); await new Promise((r) => { setTimeout(r, 700); }); };
  await tap();
  equal([calls, element.inert], [['frage'], false], 'abgebrochen');
  answer = true;
  await tap();
  equal(calls, ['frage', 'frage', 'fertig']);
  element.remove();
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
  const abs = CATALOG.filter((e) => e.primary.includes('bauch')).map((e) => e.id);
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
  equal(draftIds(draft).flat().some((id) => id.includes('bankdruecken')), false, 'kein Bankdrücken');
  equal(builder.judge(draft, wishes, known), { problems: [], notes: [], compromises: [] });
  equal(draft, builder.buildDraft(wishes, known), 'gleiche Wünsche, gleicher Entwurf');
});

test('Coach: Grundübungen zuerst, Seltenes nur als Favorit', () => {
  const base = CATALOG.slice(0, 51).map((e) => e.id);
  equal([...base, ...rules.LESS_COMMON, ...rules.ON_REQUEST].sort(), CATALOG.map((e) => e.id).sort(), 'jede Übung genau einmal eingeordnet');
  const allowed = coach.usable(known, wish()).map((e) => e.id);
  equal(allowed.some((id) => rules.ON_REQUEST.has(id) || id.includes('bankdruecken')), false, 'Seltenes');
  const loved = new Map(CATALOG.map((e) => [e.id, { ...e, favorite: e.id === 'sternspruenge' }]));
  equal(coach.usable(loved, wish()).some((e) => e.id === 'sternspruenge'), true, 'als Favorit');
  for (const days of [2, 3, 4, 5]) {
    const ids = draftIds(builder.buildDraft(wish({ days }), known)).flat();
    const basics = ids.filter((id) => base.includes(id)).length;
    equal(basics >= ids.length * 0.7, true, `${days} Tage: ${basics} von ${ids.length} sind Grundübungen (${ids.filter((id) => !base.includes(id))})`);
  }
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

// ---- Streak, Joker, Kalender ----

const MWF = [1, 3, 5];
const MONDAY = '2026-01-05'; // ein Montag
// Tag n der Woche w (beide ab 1), gerechnet ab MONDAY.
const dayIn = (w, n, first = MONDAY) => streak.addDays(first, (w - 1) * 7 + n - 1);
// weeks: je Woche die Wochentage mit Training. today: Vorgabe ist der Montag nach der letzten Woche.
const calc = (weeks, { today, weekdays = MWF, pauses = [], first = MONDAY, ...rest } = {}) => streak.computeStreak({
  settings: streak.cleanSettings({ start: first, schedules: [{ validFrom: first, weekdays }], pauses }),
  trained: weeks.flatMap((days, i) => days.map((n) => dayIn(i + 1, n, first))),
  today: today ?? dayIn(weeks.length + 1, 1, first), ...rest,
});
const score = (r) => [r.streak, r.jokers, r.progress];
const states = (r, w) => [1, 2, 3, 4, 5, 6, 7].map((n) => r.stateOf(dayIn(w, n)).state);
const FULL = [1, 3, 5];

test('Streak: Beispiel mit 3 Trainings pro Woche', () => {
  equal(score(calc([], { today: MONDAY })), [0, 1, 0], 'Start');
  equal(score(calc([FULL])), [3, 1, 1], 'Woche 1');
  equal(score(calc([FULL, FULL])), [6, 2, 0], 'Woche 2');
  equal(score(calc([FULL, FULL, [1, 3]])), [8, 1, 0], 'Woche 3');
  const end = calc([FULL, FULL, [1, 3], [1]]);
  equal(score(end), [0, 1, 0], 'Woche 4');
  equal(end.longest, 9, 'längste Streak');
  equal(states(end, 3), ['trained', 'rest', 'trained', 'rest', 'joker', 'rest', 'rest']);
  equal(states(end, 4), ['trained', 'rest', 'failed', 'rest', 'failed', 'rest', 'rest']);
  equal(end.events.map((e) => [e.type, e.count, e.streak]), [['gain', 1, 6], ['used', 1, 8], ['reset', 2, 9]]);
});

test('Streak: Nachholen, Vorholen und Zusatztrainings', () => {
  const open = calc([[3]], { today: dayIn(1, 4) });
  equal(states(open, 1), ['open', 'rest', 'trained', 'rest', 'planned', 'rest', 'rest'], 'noch nachholbar');
  equal([open.week.missed, open.week.missing, open.week.possible], [1, 2, 4]);
  const late = calc([[3, 5, 7]], { today: dayIn(1, 7) });
  equal(states(late, 1), ['moved', 'rest', 'trained', 'rest', 'trained', 'rest', 'trained'], 'nachgeholt');
  equal([late.stateOf(dayIn(1, 1)).moved, late.stateOf(dayIn(1, 7)).covers], [dayIn(1, 7), dayIn(1, 1)]);
  equal(score(late), [3, 1, 1]);
  equal(states(calc([[1, 2, 3]]), 1), ['trained', 'trained', 'trained', 'rest', 'moved', 'rest', 'rest'], 'vorgeholt');
  equal(score(calc([[1, 2, 3, 5, 6]])), [5, 1, 1], 'Zusatztrainings zählen');
  // Auch am Sonntag ist noch nichts ausgefallen, am Montag schon.
  equal(score(calc([FULL, [1, 3]], { today: dayIn(2, 7) })), [5, 1, 1]);
  equal(score(calc([FULL, [1, 3]], { today: dayIn(3, 1) })), [5, 0, 1]);
  // In der nächsten Woche lässt sich nichts mehr nachholen.
  equal(score(calc([FULL, [1, 3], [1]], { today: dayIn(3, 1) })), [6, 0, 1]);
});

test('Streak: Mehrere Trainings am selben Tag zählen einmal und holen nichts nach', async () => {
  const twice = calc([[1, 1, 3]]);
  equal(score(twice), [2, 0, 0]);
  equal(twice.trainedIn(2026), 2);
});

test('Streak: Höchstens 5 Joker, darüber wird nichts angespart', () => {
  const weeks = (n) => Array.from({ length: n }, () => FULL);
  equal(score(calc(weeks(7))).slice(1), [4, 1]);
  equal(score(calc(weeks(8))).slice(1), [5, 0]);
  equal(score(calc(weeks(11))).slice(1), [5, 0], 'nichts angespart');
  equal(score(calc([...weeks(11), [1, 3]])).slice(1), [4, 0]);
  equal(score(calc([...weeks(11), [1, 3], FULL])).slice(1), [4, 1], 'danach wieder von vorn');
});

test('Streak: Wochen für Joker müssen nicht aufeinander folgen, ein Reset löscht nichts', () => {
  equal(score(calc([FULL, [1, 3], FULL])), [8, 1, 0], 'Joker-Woche dazwischen');
  equal(score(calc([FULL, [1], FULL])), [3, 2, 0], 'Reset dazwischen');
  // Reichen die Joker nicht für alle Ausfälle, bleiben sie erhalten.
  equal(score(calc([FULL, FULL, []])), [0, 2, 0]);
});

test('Streak: Joker-Gewinn sofort, Einsatz erst nach Sonntag', () => {
  equal(score(calc([FULL, FULL], { today: dayIn(2, 5) })), [6, 2, 0]);
  equal(score(calc([FULL, [1, 2, 3]], { today: dayIn(2, 3) })), [6, 2, 0]);
});

test('Streak: Bei Streak 0 wird kein Joker verbraucht', () => {
  const idle = calc([[], []]);
  equal(score(idle), [0, 1, 0]);
  equal(states(idle, 1)[0], 'failed');
  equal(idle.events, []);
});

test('Streak: 3 Wochen nicht geöffnet', () => {
  const weeks = [...Array.from({ length: 8 }, () => FULL), [], [], []];
  const result = calc(weeks, { today: dayIn(12, 3) });
  equal(score(result), [0, 2, 0]);
  equal(result.events.slice(-2).map((e) => [e.week, e.type, e.count, e.streak]),
    [[dayIn(9, 1), 'used', 3, 24], [dayIn(10, 1), 'reset', 3, 24]]);
  equal([9, 10, 11].map((w) => states(result, w)[0]), ['joker', 'failed', 'failed']);
  equal(states(result, 12).slice(0, 3), ['open', 'rest', 'planned']);
  // Zwischendurch geöffnet oder nicht: dasselbe Ergebnis, weil nichts fortgeschrieben wird.
  const told = streak.toldNow(calc(weeks.slice(0, 8), { today: dayIn(8, 7) }));
  equal(streak.newsSince(result, told).map((e) => e.type), ['used', 'reset']);
  equal(streak.newsSince(result, streak.toldNow(result)), []);
});

test('Streak: Meldungen kommen genau einmal', () => {
  const friday = calc([FULL, FULL], { today: dayIn(2, 5) });
  const before = streak.toldNow(calc([FULL, [1, 3]], { today: dayIn(2, 4) }));
  equal(streak.newsSince(friday, before).map((e) => e.type), ['gain']);
  const told = streak.toldNow(friday);
  equal(streak.newsSince(calc([FULL, FULL], { today: dayIn(3, 2) }), told), [], 'nächste Woche nicht noch einmal');
  equal(streak.newsSince(calc([FULL, FULL, [1]], { today: dayIn(4, 1) }), told).map((e) => e.type), ['used']);
  equal(streak.newsSince(friday, undefined), [], 'ohne Merker keine alten Meldungen');
});

test('Streak: Start mitten in der Woche', () => {
  const saturday = '2026-12-26';
  const settings = streak.withWeekdays(null, [5, 1, 3, 3], saturday);
  equal(settings, { start: saturday, schedules: [{ validFrom: '2026-12-28', weekdays: MWF }], pauses: [] });
  const trained = ['2026-12-21', '2026-12-23', '2026-12-26'];
  const now = streak.computeStreak({ settings, trained, today: '2026-12-27' });
  equal(score(now), [1, 1, 0], 'nur ab Einführung');
  equal(['2026-12-21', '2026-12-22', '2026-12-25', '2026-12-26', '2026-12-28'].map((d) => now.stateOf(d).state),
    ['trained', 'rest', 'rest', 'trained', 'planned'], 'nie rückwirkend rot');
  equal(now.trainedIn(2026), 3, 'frühere Trainings zählen im Jahr');
  equal(streak.withWeekdays(null, MWF, '2026-12-28').schedules[0].validFrom, '2026-12-28', 'montags sofort');
});

test('Streak: Neue Trainingstage gelten ab der nächsten Woche', () => {
  const start = streak.withWeekdays(null, MWF, MONDAY);
  equal(streak.withWeekdays(start, [2, 4], MONDAY).schedules, [{ validFrom: MONDAY, weekdays: [2, 4] }], 'am ersten Tag berichtigen');
  const changed = streak.withWeekdays(start, [2, 4], dayIn(2, 1));
  equal(changed.schedules, [{ validFrom: MONDAY, weekdays: MWF }, { validFrom: dayIn(3, 1), weekdays: [2, 4] }]);
  equal(streak.withWeekdays(changed, [6], dayIn(2, 7)).schedules.at(-1), { validFrom: dayIn(3, 1), weekdays: [6] }, 'noch einmal geändert');
  equal(streak.withWeekdays(changed, MWF, dayIn(2, 7)).schedules.length, 1, 'zurückgenommen');
  const trained = [dayIn(1, 1), dayIn(1, 3), dayIn(2, 1), dayIn(2, 3), dayIn(2, 5), dayIn(3, 2), dayIn(3, 4)];
  const [a, b] = [start, changed].map((settings) => streak.computeStreak({ settings, trained, today: dayIn(4, 1) }));
  equal([1, 2].map((w) => states(b, w)), [1, 2].map((w) => states(a, w)), 'Vergangenheit unverändert');
  equal(states(b, 3), ['rest', 'trained', 'rest', 'trained', 'rest', 'rest', 'rest']);
  equal(score(b), [7, 1, 0]);
});

test('Streak: Pause kostet nichts, friert ein und bringt keinen Fortschritt', () => {
  const holiday = [{ id: 'p', from: dayIn(2, 3), to: dayIn(4, 2) }];
  const result = calc([FULL, [1], [], [3, 5], FULL], { pauses: holiday });
  equal(score(result), [9, 2, 0], 'nur Woche 1 und 5 zählen für den Joker');
  equal(result.events.map((e) => e.type), ['gain']);
  equal(states(result, 2), ['trained', 'rest', 'paused', 'paused', 'paused', 'paused', 'paused']);
  equal(states(result, 4), ['paused', 'paused', 'trained', 'rest', 'trained', 'rest', 'rest']);
  // Ausfälle außerhalb der Pause zählen weiter.
  equal(score(calc([FULL, []], { pauses: holiday })), [3, 0, 1]);
  // Pause nur an einem Ruhetag: alles geschafft, trotzdem kein Fortschritt.
  equal(score(calc([FULL], { pauses: [{ id: 'p', from: dayIn(1, 7), to: dayIn(1, 7) }] })), [3, 1, 0]);
  // Training in der Pause zählt.
  equal(score(calc([FULL, [1, 4]], { pauses: holiday })), [5, 1, 1]);
  // Nachträglich eingetragen kommt der Joker zurück.
  equal([score(calc([FULL, [1, 3]])), score(calc([FULL, [1, 3]], { pauses: [{ id: 'p', from: dayIn(2, 5), to: dayIn(2, 5) }] }))],
    [[5, 0, 1], [5, 1, 1]]);
});

test('Streak: Jahreswechsel', () => {
  const first = '2026-12-28';
  const result = calc([[1, 3, 6]], { first, today: '2027-01-03' });
  equal(score(result), [3, 1, 1]);
  equal([result.trainedIn(2026), result.trainedIn(2027)], [2, 1]);
  equal([result.stateOf('2027-01-01').state, result.stateOf('2027-01-02').state], ['moved', 'trained']);
  equal(score(calc([[1, 3]], { first })), [2, 0, 0], 'Ausfall am 1. Januar');
});

test('Streak: Zeitumstellung und Kalendertage', () => {
  for (const first of ['2026-03-23', '2026-10-19']) {
    equal(score(calc([FULL, FULL], { first })), [6, 2, 0], first);
  }
  equal(['2026-03-28', '2026-03-29', '2026-10-25'].map((d) => streak.addDays(d, 1)), ['2026-03-29', '2026-03-30', '2026-10-26']);
  equal(['2026-12-26', '2026-12-27', '2026-12-28', '1969-12-29'].map((d) => streak.weekdayOf(d)), [6, 7, 1, 1]);
  equal(['2026-02-30', '2026-2-3', '', null, '2028-02-29'].map(streak.isDate), [false, false, false, false, true]);
  for (const time of [new Date(2026, 2, 29, 0, 30), new Date(2026, 2, 29, 23, 30), new Date(2026, 9, 25, 2, 30)]) {
    equal(store.localDate(time.getTime()), `2026-${time.getMonth() === 2 ? '03-29' : '10-25'}`);
  }
});

test('Streak: Laufendes Training vom Sonntag hält die Abrechnung an', () => {
  const sunday = dayIn(2, 7);
  const during = calc([FULL, [1, 3]], { running: sunday });
  equal([score(during), during.events.length, during.openWeek], [[5, 1, 1], 0, dayIn(2, 1)]);
  equal(score(calc([FULL, [1, 3, 7]])), [6, 2, 0], 'danach nachgeholt');
  equal(score(calc([FULL, [1, 3]], { running: sunday, today: dayIn(4, 1) })).slice(1), [0, 1], 'nicht für immer');
});

test('Streak: Jahresraster passt für jedes Jahr', () => {
  for (let year = 2024; year <= 2052; year++) {
    const { days, months, columns } = streak.yearGrid(year);
    const leap = year % 4 === 0;
    equal([days.length, months.length], [leap ? 366 : 365, 12], String(year));
    equal(columns === 53 || columns === 54, true, `${year}: ${columns}`);
    equal(new Set(days.map((d) => `${d.column}/${d.row}`)).size, days.length);
    for (const d of days) if (d.row !== streak.weekdayOf(d.date) - 1) throw new Error(d.date);
  }
});

test('Streak: Zufällige Verläufe verletzen keine Regel', () => {
  let seed = 7;
  const next = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  for (let round = 0; round < 150; round++) {
    const weekdays = [1, 2, 3, 4, 5, 6, 7].filter(() => next() < 0.45);
    if (!weekdays.length) weekdays.push(2);
    const weeks = Array.from({ length: 30 }, () => [1, 2, 3, 4, 5, 6, 7].filter((n) => next() < (weekdays.includes(n) ? 0.9 : 0.1)));
    const from = 1 + Math.floor(next() * 200);
    const pauses = next() < 0.5 ? [{ id: 'p', from: streak.addDays(MONDAY, from), to: streak.addDays(MONDAY, from + 12) }] : [];
    const result = calc(weeks, { weekdays, pauses });
    const count = (state) => weeks.flatMap((_, i) => states(result, i + 1)).filter((s) => s === state).length;
    const sum = (type) => result.events.filter((e) => e.type === type).reduce((n, e) => n + e.count, 0);
    equal(result.jokers, 1 + sum('gain') - sum('used'), 'Joker-Rechnung');
    equal(result.jokers >= 0 && result.jokers <= 5 && result.progress < 2, true);
    equal(count('joker'), sum('used'), 'blaue Tage');
    equal(count('trained'), result.trainedIn(2026), 'grüne Tage');
    equal(count('open') + count('planned'), 0, 'vergangene Wochen sind abgerechnet');
    if (!result.events.some((e) => e.type === 'reset')) equal(result.streak, count('trained'));
  }
});

// Legt ein beendetes Training an einem bestimmten Tag an.
async function workoutOn(date, sets = 1) {
  const plan = await store.activePlan();
  const started = await store.startWorkout(plan, plan.days[0]);
  const startedAt = new Date(`${date}T18:00:00`).getTime();
  await store.updateWorkout(started.id, (w) => ({ ...w, startedAt, localDate: date }));
  for (let i = 0; i < sets; i++) {
    await store.addSet({ workoutId: started.id, item: started.items[0], weight: 20, reps: 8, completedAt: startedAt + i });
  }
  await store.finishWorkout(started.id);
  return started.id;
}
const saved = async (today) => score(await streakStore.getStreak({ today }));

test('Streak: Löschen und Korrigieren wirkt sofort', async () => {
  await store.seed();
  await streakStore.saveWeekdays(MWF, MONDAY);
  const ids = [];
  for (const [w, n] of [[1, 1], [1, 3], [1, 5], [2, 1], [2, 3], [2, 5]]) ids.push(await workoutOn(dayIn(w, n)));
  const today = dayIn(3, 1);
  equal(await saved(today), [6, 2, 0]);
  const before = await streakStore.getStreak({ today });
  equal(score(await streakStore.getStreak({ today, without: ids[1] })), [5, 0, 1], 'Vorschau');
  equal(await saved(today), [6, 2, 0], 'Vorschau ändert nichts');
  await store.deleteWorkout(ids[1]);
  equal(await streakStore.afterChange(before), 'Streak jetzt 5, Joker 0');
  equal(await saved(today), [5, 0, 1]);
  // Letzter Satz gelöscht: Der Tag zählt nicht mehr. Satz nachgetragen: Er zählt wieder.
  const [set] = await store.setsOf(ids[5]);
  await store.deleteSet(set.id);
  equal((await streakStore.getStreak({ today })).byDate.has(dayIn(2, 5)), false);
  await store.addSet({ workoutId: ids[5], item: { id: set.itemId, exerciseId: set.exerciseId, repMin: 6, repMax: 8 }, weight: 20, reps: 8 });
  equal(await saved(today), [5, 0, 1]);
});

test('Streak: Laufende und leere Trainings zählen nicht', async () => {
  await store.seed();
  await streakStore.saveWeekdays(MWF, MONDAY);
  await workoutOn(MONDAY, 0);
  equal(await saved(MONDAY), [0, 1, 0]);
  const plan = await store.activePlan();
  const w = await store.startWorkout(plan, plan.days[0]);
  await store.addSet({ workoutId: w.id, item: w.items[0], weight: 1, reps: 1 });
  const now = await streakStore.getStreak();
  equal([now.streak, now.byDate.size], [0, 0]);
});

test('Streak: Ohne Einrichtung nur Kalender, keine Ausfälle', async () => {
  await store.seed();
  await workoutOn('2025-05-05');
  const result = await streakStore.getStreak({ today: MONDAY });
  equal([result.settings, ...score(result), result.trainedIn(2025), result.stateOf('2025-05-07').state], [null, 0, 1, 0, 1, 'rest']);
});

test('Streak: Meldungen bleiben bis zur Bestätigung, mehrfaches Öffnen zählt nichts doppelt', async () => {
  await store.seed();
  await streakStore.saveWeekdays(MWF, MONDAY);
  for (const n of [1, 3]) await workoutOn(dayIn(1, n));
  const today = dayIn(4, 2);
  for (let i = 0; i < 3; i++) {
    const again = await streakStore.getStreak({ today });
    equal([score(again), again.news.map((e) => e.type)], [[0, 0, 0], ['used', 'reset']]);
  }
  await streakStore.confirmNews(await streakStore.getStreak({ today }));
  equal((await streakStore.getStreak({ today })).news, []);
});

test('Streak: Pausen speichern, ändern, beenden und löschen', async () => {
  await store.seed();
  await throws(() => streakStore.savePause({ from: MONDAY, to: MONDAY }));
  await streakStore.saveWeekdays(MWF, MONDAY);
  const pauses = async () => (await streakStore.getStreak({ today: MONDAY })).settings.pauses.map((p) => [p.from, p.to]);
  await throws(() => streakStore.savePause({ from: dayIn(1, 3), to: dayIn(1, 2) }));
  await throws(() => streakStore.savePause({ from: '', to: dayIn(1, 2) }));
  await streakStore.savePause({ from: dayIn(1, 3), to: dayIn(2, 3) });
  const [pause] = (await streakStore.getStreak({ today: MONDAY })).settings.pauses;
  await streakStore.savePause({ ...pause, to: dayIn(2, 5) });
  equal(await pauses(), [[dayIn(1, 3), dayIn(2, 5)]]);
  await streakStore.endPause(pause, dayIn(1, 6));
  equal(await pauses(), [[dayIn(1, 3), dayIn(1, 5)]]);
  await streakStore.endPause(pause, dayIn(1, 3));
  equal(await pauses(), []);
});

test('Streak: Export und Import enthalten Wochenplan, Pausen und Joker', async () => {
  await store.seed();
  await streakStore.saveWeekdays(MWF, MONDAY);
  for (const n of FULL) await workoutOn(dayIn(1, n));
  await streakStore.saveWeekdays([2, 4], dayIn(1, 6));
  await streakStore.savePause({ from: dayIn(3, 1), to: dayIn(3, 7) });
  const today = dayIn(3, 1);
  const before = await streakStore.getStreak({ today });
  const text = await backup.toFile(await backup.createExport()).text();
  await fresh();
  await store.seed();
  await backup.applyImport(backup.parseImport(text).data);
  const after = await streakStore.getStreak({ today });
  equal([after.settings, score(after), after.news], [before.settings, score(before), before.news]);
  // Unsinnige Werte aus fremden Dateien bringen die App nicht zum Absturz.
  for (const value of [null, 5, {}, { start: 'x' }, { start: MONDAY, schedules: 3, pauses: [{}] }, { start: MONDAY, schedules: [{ validFrom: MONDAY, weekdays: ['a', 9] }] }]) {
    await store.setMeta('streak', value);
    equal(await saved(today), [value?.start === MONDAY ? 3 : 0, 1, 0]);
  }
});

test('Streak: Alte Wochenziele bleiben unangetastet liegen', async () => {
  await store.seed();
  const old = { id: '2026-01-01', validFrom: '2026-01-01', sessionsPerWeek: 3, planId: 'beispielplan' };
  await db.put('goals', old);
  await store.savePlan({ ...(await store.activePlan()), sessionsPerWeek: 4 });
  await streakStore.saveWeekdays(MWF, MONDAY);
  equal(await db.getAll('goals'), [old]);
});

// ---- Ziel, Steigerung, Rekorde, Kurve ----

const RANGE = { id: 'i', repMin: 6, repMax: 8, sets: 3 };
const PRESS = { id: 'brustpresse', type: 'weight', step: 2.5 };
// Ein Training aus Sätzen wie [60, 8] oder [60, 8, true]. Das dritte Feld ist die Antwort auf „Saubere Ausführung?“.
// Geplant sind so viele Sätze, wie da stehen, außer planned sagt etwas anderes.
const session = (date, sets, range = RANGE, planned = sets.length) => ({
  workoutId: date, date, startedAt: Date.parse(date), done: true, planned: { [range.id]: planned },
  sets: sets.map(([weight, reps, clean], i) => ({
    id: `${date}#${i + 1}`, itemId: range.id, weight, reps, ...(clean === undefined ? {} : { clean, cleanLast: true }),
    targetRepMin: range.repMin, targetRepMax: range.repMax, kind: 'work', position: i + 1,
  })),
});
// Dasselbe mit Antworten, wie sie vor 1.14.0 gespeichert wurden.
const beforeRule = (sessions) => sessions.map((s) => ({ ...s, sets: s.sets.map(({ cleanLast, ...set }) => set) }));
const history = (...list) => list.map(([w, n, ...sets]) => session(dayIn(w, n), sets));
const target = (sessions, [w, n], { exercise = PRESS, item = RANGE, ...options } = {}) =>
  progress.nextTarget({ sessions, item, exercise, options: progress.cleanOptions(options), today: dayIn(w, n) });
const goal = (t) => [t.kind, t.weight, t.reps];

test('Fortschritt: Mehr Gewicht ist immer besser, danach zählen Wiederholungen', () => {
  const s = (weight, reps) => ({ weight, reps });
  equal(progress.compareSets(s(62.5, 6), s(60, 8), PRESS) > 0, true, '62,5 × 6 vor 60 × 8');
  equal(progress.compareSets(s(60, 8), s(60, 7), PRESS) > 0, true, '60 × 8 vor 60 × 7');
  equal(progress.bestSet([s(60, 8), s(62.5, 4), s(60, 9)], PRESS), s(62.5, 4));
  equal(progress.bestSet([s(20, 8), s(15, 6)], { type: 'assisted' }), s(15, 6), 'weniger Hilfe');
  equal(progress.bestSet([s(0, 40), s(0, 55)], { type: 'hold' }), s(0, 55), 'länger halten');
  equal(progress.bestSet([], PRESS), null);
});

test('Fortschritt: Ziel aus dem letzten Training', () => {
  equal(goal(target([], [1, 1])), ['first', undefined, 6]);
  equal(goal(target(history([1, 1, [60, 6], [60, 7]]), [2, 1])), ['last', 60, 8]);
  equal(goal(target(history([1, 1, [60, 7], [60, 5]]), [2, 1])), ['last', 60, 6], 'der letzte Satz zählt');
  equal(goal(target(history([1, 1, [60, 8], [60, 8], [60, 8], [60, 7]]), [2, 1])), ['last', 60, 8]);
  equal(goal(target([session(dayIn(1, 1), [[60, 8], [60, 8]], RANGE, 4)], [2, 1])), ['last', 60, 8], 'nicht zu Ende gemacht');
});

test('Fortschritt: 60 kg × 8 sauber steigert erst in der nächsten Woche', () => {
  const done = history([1, 1, [60, 7], [60, 8, true]]);
  equal(goal(target(done, [1, 5])), ['same', 60, 8], 'gleiche Woche');
  equal(target(done, [1, 5]).next, { from: 60, weight: 62.5, validFrom: dayIn(2, 1) });
  equal(goal(target(done, [1, 7])), ['same', 60, 8], 'Sonntag');
  equal(goal(target(done, [2, 1])), ['raise', 62.5, 6], 'Montag');
  equal(goal(target(done, [9, 3])), ['raise', 62.5, 6], 'lange Pause');
  // Kommt die Übung in der Woche noch einmal vor, bleibt die Steigerung vorgemerkt, auch mit weniger Wiederholungen.
  const twice = history([1, 1, [60, 8, true]], [1, 5, [60, 6]]);
  equal([goal(target(twice, [1, 6])), goal(target(twice, [2, 1]))], [['same', 60, 8], ['raise', 62.5, 6]]);
  equal(goal(target(history([1, 1, [60, 10, true]]), [2, 1])), ['raise', 62.5, 6], 'mehr als 8: trotzdem eine Stufe');
  equal(goal(target(done, [2, 1], { exercise: { ...PRESS, step: 5 } })), ['raise', 65, 6], 'eigene Stufe');
});

test('Fortschritt: Unsauber oder nicht beantwortet steigert nicht', () => {
  const dirty = history([1, 1, [60, 8, false]]);
  equal([goal(target(dirty, [2, 1])), target(dirty, [2, 1]).ask], [['clean', 60, 8], null]);
  const open = target(history([1, 1, [60, 8], [60, 8]]), [2, 1]);
  equal([goal(open), open.ask.id], [['clean', 60, 8], `${dayIn(1, 1)}#2`], 'fragt nach');
});

test('Fortschritt: Nur der letzte Satz löst die Frage aus', () => {
  const ask = (sets, planned = 4, exercise = PRESS) => progress.openQuestion(session(MONDAY, sets, RANGE, planned), RANGE, progress.DEFAULT_OPTIONS, exercise)?.position ?? null;
  const at = (...reps) => reps.map((n) => [60, n]);
  equal(ask(at(8, 8, 8, 7)), null, '8/8/8/7');
  equal(ask(at(7, 7, 6, 8)), 4, '7/7/6/8');
  equal(ask(at(7, 7, 6, 10)), 4, 'mehr als 8');
  equal([ask(at(8)), ask(at(8, 9)), ask(at(8, 8, 8))], [null, null, null], 'letzter Satz übersprungen oder noch offen');
  equal(ask([[60, 8], [60, 8], [60, 8], [55, 8]]), null, 'letzter Satz mit weniger Gewicht');
  equal(ask([[60, 6], [60, 6], [60, 6], [62.5, 8]]), 4, 'letzter Satz mit mehr Gewicht');
  equal(ask([[20, 8], [25, 8]], 2, { type: 'assisted', step: 5 }), null, 'letzter Satz mit mehr Hilfe');
  equal([ask(at(7, 7, 6, 8, 6)), ask(at(7, 7, 6, 6, 8))], [null, 5], 'ein zusätzlicher Satz ist der letzte');
  equal([ask([...at(7, 7, 7), [60, 8, true]]), ask([...at(7, 7, 7), [60, 8, false]])], [null, null], 'schon beantwortet');
  equal(ask([[60, 7], [60, 8, true], [60, 8]], 2), 3, 'neuer letzter Satz, neue Frage');
});

test('Fortschritt: Nur der letzte Satz steigert, ein zusätzlicher Satz nimmt die Vormerkung zurück', () => {
  const next = (...sets) => goal(target(history([1, 1, ...sets]), [2, 1]));
  equal(next([60, 7], [60, 8, true]), ['raise', 62.5, 6]);
  equal(next([60, 7], [60, 8, true], [60, 6]), ['last', 60, 7]);
  equal(next([60, 7], [60, 8, true], [60, 8, false]), ['clean', 60, 8]);
  equal(next([60, 8], [60, 8], [55, 8]), ['last', 60, 8], 'leichter');
  // Zweimal dieselbe Übung an einem Tag: Jeder Eintrag hat seinen eigenen letzten Satz.
  const twice = session(dayIn(1, 1), [[60, 8, true], [60, 6]]);
  twice.sets[1].itemId = 'z';
  twice.planned = { i: 1, z: 1 };
  equal(goal(target([twice], [2, 1])), ['raise', 62.5, 6]);
});

test('Fortschritt: Vor 1.14.0 vorgemerkte Steigerungen bleiben, auch mit der früheren Einstellung', () => {
  const next = (sets, day = [2, 1], options = {}, planned = 3) =>
    goal(target(beforeRule([session(dayIn(1, 1), sets, RANGE, planned)]), day, options));
  equal(next([[60, 8, true], [60, 7], [60, 6]]), ['raise', 62.5, 6], 'früherer Satz');
  equal(next([[60, 8, true], [60, 7]], [1, 5]), ['same', 60, 8], 'gilt weiter erst ab Montag');
  equal(next([[60, 7, true], [60, 7], [60, 6]]), ['last', 60, 7], 'auf 7 berichtigt');
  const all = { raiseWhen: 'all' };
  equal(next([[60, 8, true], [60, 7], [60, 6]], [2, 1], all), ['last', 60, 7]);
  equal(next([[60, 8], [60, 8], [60, 8, true], [60, 5]], [2, 1], all), ['raise', 62.5, 6]);
});

test('Fortschritt: Ist die Steigerung in dieser Woche schon vorgemerkt, wird nicht noch einmal gefragt', () => {
  const ask = (past, now) => progress.pendingQuestion(past, now, RANGE, progress.DEFAULT_OPTIONS, PRESS)?.position ?? null;
  const [first] = history([1, 1, [60, 8, true]]);
  equal([ask([first], ...history([1, 4, [60, 8]])), ask([first], ...history([2, 1, [60, 8]])), ask([], first), ask([], ...history([1, 4, [60, 8]]))],
    [null, 1, null, 1]);
});

test('Fortschritt: Es zählt, was wirklich gemacht wurde', () => {
  const done = [1, 1, [60, 8, true]];
  equal(goal(target(history(done, [2, 1, [60, 7]]), [3, 1])), ['last', 60, 8], 'Vorschlag nicht genommen');
  equal(goal(target(history(done, [2, 1, [65, 5]]), [3, 1])), ['last', 65, 6], 'mehr genommen');
  equal(goal(target(history(done, [1, 4, [62.5, 5]]), [2, 1])), ['last', 62.5, 6], 'schon in derselben Woche gesteigert');
  equal(goal(target(history([1, 1, [60, 7], [62.5, 5]]), [2, 1])), ['last', 62.5, 6]);
});

test('Fortschritt: Nach einer Steigerung zweimal unter 6', () => {
  const stuck = (...list) => target(history([1, 1, [60, 8, true]], ...list), [9, 1]).stuck;
  equal(stuck([2, 1, [62.5, 5]]), undefined, 'einmal');
  equal(stuck([2, 1, [62.5, 5]], [3, 1, [62.5, 4], [62.5, 3]]), { back: 60, smaller: 61.25 });
  equal(stuck([2, 1, [62.5, 5]], [3, 1, [62.5, 6]]), undefined, 'erholt');
  equal(stuck([2, 1, [62.5, 5]], [3, 1, [62.5, 6]], [4, 1, [62.5, 5]]), undefined, 'nicht in Folge');
  equal(stuck([2, 1, [65, 5]], [3, 1, [65, 5]]), { back: 60, smaller: 62.5 }, 'großer Sprung');
  equal(stuck([2, 1, [57.5, 5]], [3, 1, [57.5, 5]]), undefined, 'keine Steigerung davor');
  equal(target(history([1, 1, [60, 5]], [2, 1, [60, 5]]), [3, 1]).stuck, undefined, 'noch nie gesteigert');
  // Nach dem Zurückgehen läuft alles normal weiter.
  equal(goal(target(history([1, 1, [60, 8, true]], [2, 1, [62.5, 5]], [3, 1, [62.5, 5]], [4, 1, [60, 8, true]]), [5, 1])), ['raise', 62.5, 6]);
});

test('Fortschritt: Verschiedene Bereiche steigern getrennt', () => {
  const light = { id: 'j', repMin: 10, repMax: 12, sets: 3 };
  const mixed = [session(dayIn(1, 1), [[60, 8, true]]), session(dayIn(1, 4), [[45, 11]], light)];
  equal(goal(target(mixed, [2, 1])), ['raise', 62.5, 6]);
  equal(goal(target(mixed, [2, 1], { item: light })), ['last', 45, 12]);
  equal(goal(target(mixed, [2, 1], { item: { id: 'k', repMin: 8, repMax: 12, sets: 3 } })), ['last', 45, 12], 'neuer Bereich nimmt das letzte Training');
  equal(progress.lastSets(mixed, RANGE).map((s) => s.weight), [60]);
});

test('Fortschritt: Körpergewicht, Unterstützung und Halten', () => {
  const body = { exercise: { type: 'bodyweight', step: 2.5 } };
  equal(goal(target(history([1, 1, [0, 8]]), [2, 1], body)), ['more', 0, 9], 'nur Wiederholungen');
  equal(goal(target(history([1, 1, [5, 8, true]]), [2, 1], body)), ['raise', 7.5, 6], 'mit Zusatzgewicht');
  const help = { exercise: { type: 'assisted', step: 5 } };
  equal(goal(target(history([1, 1, [20, 8, true]]), [2, 1], help)), ['raise', 15, 6], 'weniger Hilfe');
  equal(goal(target(history([1, 1, [2, 8, true]]), [2, 1], help)), ['raise', 0, 6], 'nie unter 0');
  equal(goal(target(history([1, 1, [0, 8]]), [2, 1], help)), ['more', 0, 9], 'ohne Hilfe');
  equal(target(history([1, 1, [20, 8, true]], [2, 1, [15, 5]], [3, 1, [15, 5]]), [4, 1], help).stuck, { back: 20, smaller: 17.5 });
  const hold = { exercise: { type: 'hold' }, item: { id: 'i', repMin: 30, repMax: 60, sets: 3 } };
  equal(goal(target(history([1, 1, [0, 60]]), [2, 1], hold)), ['more', 0, 65]);
});

const recordsOf = (sessions, exercise = PRESS, recordReps = 5) =>
  progress.findRecords(sessions, exercise, { raiseWhen: 'any', recordReps }).list.map((r) => [r.kind, r.set.weight, r.set.reps]);

test('Rekorde: Startwert, Gewicht und Wiederholungen', () => {
  const list = history([1, 1, [55, 8], [60, 7]], [2, 1, [60, 7], [57.5, 12]], [3, 1, [60, 8]], [4, 1, [62.5, 4], [62.5, 5], [62.5, 6]], [5, 1, [60, 10], [62.5, 6]]);
  equal(recordsOf(list), [['start', 60, 7], ['reps', 60, 8], ['weight', 62.5, 5], ['reps', 62.5, 6]]);
  equal(recordsOf(list, PRESS, 4)[2], ['weight', 62.5, 4], 'Grenze einstellbar');
  const records = progress.findRecords(list, PRESS);
  const best = progress.recordIn(records, dayIn(4, 1));
  equal([best.kind, best.set.weight, best.set.reps], ['weight', 62.5, 6], 'Zusammenfassung zeigt den besten');
  equal([progress.recordIn(records, dayIn(1, 1)), progress.recordIn(records, dayIn(5, 1))], [null, null], 'Start und Gleichstand');
});

test('Rekorde: Sonderfälle', () => {
  equal(recordsOf(history([1, 1, [100, 3]], [2, 1, [60, 6]])), [['start', 60, 6]], 'zu wenige Wiederholungen sind kein Start');
  equal(recordsOf(history([1, 1, [0, 3]], [2, 1, [0, 4]], [3, 1, [2.5, 3]], [4, 1, [2.5, 5]]), { type: 'bodyweight' }),
    [['start', 0, 3], ['reps', 0, 4], ['weight', 2.5, 5]]);
  equal(recordsOf(history([1, 1, [20, 8]], [2, 1, [25, 10]], [3, 1, [15, 6]]), { type: 'assisted' }), [['start', 20, 8], ['weight', 15, 6]]);
  equal(recordsOf(history([1, 1, [0, 40]], [2, 1, [0, 45]]), { type: 'hold' }), [['start', 0, 40], ['reps', 0, 45]]);
  equal(recordsOf([]), []);
});

test('Kurve: Treppe, Steigerungen und Zeiträume', () => {
  const list = history([1, 1, [60, 7]], [2, 1, [60, 8, true]], [3, 1, [62.5, 6]], [12, 1, [62.5, 7]]);
  const at = (period, exercise = PRESS) => progress.curve(list, exercise, { period, today: dayIn(12, 1) });
  equal(at('alles').points.map((p) => [p.value, p.best.reps, p.raised, p.changed, p.record]),
    [[60, 7, false, true, null], [60, 8, false, false, 'reps'], [62.5, 6, true, true, 'weight'], [62.5, 7, false, false, 'reps']]);
  equal([at('4w'), at('3m'), at('1j')].map((c) => c.points.length), [1, 4, 4]);
  equal(at('4w').points[0].record, 'reps', 'Rekorde zählen über den Zeitraum hinaus');
  const body = progress.curve(history([1, 1, [0, 7]], [2, 1, [0, 9]]), { type: 'bodyweight' }, { today: dayIn(3, 1) });
  equal([body.axis, body.points.map((p) => p.value)], ['reps', [7, 9]]);
  const help = progress.curve(history([1, 1, [20, 8]], [2, 1, [15, 6]]), { type: 'assisted' }, { today: dayIn(3, 1) });
  equal(help.points.map((p) => [p.value, p.raised]), [[-20, false], [-15, true]], 'weniger Hilfe geht nach oben');
});

test('Kleine Kurve im Trainingstag', () => {
  const list = history([1, 1, [50, 7]], [20, 1, [60, 7]], [21, 1, [57.5, 7]], [22, 1, [62.5, 7]]);
  equal(progress.trend(list, PRESS, dayIn(22, 1)), { axis: 'weight', values: [60, 57.5, 62.5], gain: 2.5 }, 'nur die letzten drei Monate');
  equal(progress.trend(list.slice(0, 3), PRESS, dayIn(21, 1)).gain, -2.5);
  equal(progress.trend(list.slice(0, 1), PRESS, dayIn(1, 1)), null, 'ein Training ist noch keine Kurve');
});

test('Linien hinter der Kurve: wenige runde Werte', () => {
  equal(progress.ticks(50, 60, 'weight'), [50, 55, 60]);
  equal(progress.ticks(50, 52.5, 'weight'), [50, 52.5]);
  equal(progress.ticks(-20, -15, 'weight'), [-20, -17.5, -15], 'Hilfe in kg');
  equal(progress.ticks(51, 52, 'weight'), [51, 52], 'keine runden Werte dazwischen');
  equal(progress.ticks(7, 9, 'reps'), [7, 8, 9]);
  equal(progress.ticks(60, 60, 'weight'), [60]);
  for (const [low, high] of [[0, 300], [2.5, 97.5], [30, 180]]) {
    equal(progress.ticks(low, high, 'weight').length <= 4, true, `${low} bis ${high}`);
  }
});

test('Rekorde je Training: jede Übung zählt einmal, der Startwert nicht', () => {
  const press = history([1, 1, [60, 7]], [2, 1, [62.5, 6], [62.5, 7]], [3, 1, [60, 6]]);
  const other = history([1, 1, [40, 7]], [2, 1, [45, 7]]);
  other.forEach((s, i) => { s.workoutId = press[i].workoutId; });
  const counts = progress.countRecords(new Map([['a', press], ['b', other]]), new Map([['a', PRESS], ['b', PRESS]]));
  equal(press.map((s) => counts.get(s.workoutId) ?? 0), [0, 2, 0]);
});

test('Fortschritt: Texte', () => {
  const text = (sessions, day, more = {}) => targetText(target(sessions, day, more), RANGE, more.exercise ?? PRESS, dayIn(...day));
  equal(text(history([1, 1, [60, 7]]), [2, 1]), 'Heute 60 kg, Ziel: 8 im letzten Satz');
  equal(text(history([1, 1, [60, 8, false]]), [2, 1]), 'Heute 60 kg, Ziel: 8 sauber im letzten Satz');
  equal(text(history([1, 1, [60, 8, true]]), [2, 1]), 'Neue Stufe: 62,5 kg, etwa 6 Wdh.');
  equal(text(history([1, 1, [60, 8, true]]), [1, 3]), 'Diese Woche 60 kg, ab Montag 62,5 kg');
  equal(text(history([1, 1, [0, 8]]), [2, 1], { exercise: { type: 'bodyweight' } }), 'Heute 9 Wdh., letztes Mal 8');
  equal(text([], [1, 1]), 'Erstes Mal: Wähle ein Gewicht für etwa 6 Wdh.');
  const line = (sessions, period = 'alles', today = dayIn(12, 1)) => progressText(sessions, PRESS, progress.DEFAULT_OPTIONS, { period, today });
  equal(line(history([1, 1, [57.5, 8, true]], [10, 1, [62.5, 7]])), '+5 kg seit Januar, noch 1 Wdh. im letzten Satz bis 65 kg');
  // Weniger Wiederholungen oder weniger Gewicht erscheinen nie als Rückschritt.
  const after = line(history([1, 1, [60, 8, true]], [2, 1, [62.5, 5]]));
  equal(after, '+2,5 kg seit Januar, noch 3 Wdh. im letzten Satz bis 65 kg');
  equal(line(history([1, 1, [62.5, 5]], [2, 1, [60, 7]])), '60 kg, noch 1 Wdh. im letzten Satz bis 62,5 kg');
  equal(line(history([1, 1, [60, 8], [60, 6]])), '60 kg, noch 2 Wdh. im letzten Satz bis 62,5 kg', 'nicht der beste Satz');
  equal(line(history([1, 1, [60, 8], [55, 8]])), '60 kg, 8 Wdh. im letzten Satz bis 62,5 kg', 'letzter Satz leichter');
  equal(line(history([1, 1, [60, 8, false]])), '60 kg, 8 Wdh. sauber im letzten Satz bis 62,5 kg');
  equal(/[-−]\d|weniger|schlechter/.test(after), false);
});

// Trägt ein beendetes Training mit Sätzen für die erste Übung des Plans ein.
async function pressOn(date, sets) {
  const id = await workoutOn(date, 0);
  const workout = await store.getWorkout(id);
  for (const [i, [weight, reps]] of sets.entries()) {
    await store.addSet({ workoutId: id, item: workout.items[0], weight, reps, completedAt: workout.startedAt + i });
  }
  return id;
}

test('Fortschritt: Rekordsatz löschen oder korrigieren wirkt sofort, alte Daten bleiben gleich', async () => {
  await store.seed();
  await pressOn(dayIn(1, 1), [[60, 7]]);
  await pressOn(dayIn(2, 1), [[60, 8]]);
  const id = await pressOn(dayIn(3, 1), [[62.5, 6]]);
  const before = await db.dumpAll();
  const best = async () => {
    const { set } = progress.findRecords(await progressStore.sessionsOf('brustpresse'), PRESS).best;
    return [set.weight, set.reps];
  };
  equal(await best(), [62.5, 6]);
  equal(await db.dumpAll(), before, 'Berechnen ändert nichts');
  const [set] = await store.setsOf(id);
  await store.changeSet(set, { weight: 62.5, reps: 4 });
  equal(await best(), [60, 8], 'korrigiert');
  await store.changeSet(set, { weight: 65, reps: 5 });
  equal(await best(), [65, 5]);
  await store.deleteSet(set.id);
  equal(await best(), [60, 8], 'gelöscht');
});

test('Fortschritt: Antwort steht am Satz, übersteht Korrektur, Export und Import', async () => {
  await store.seed();
  const id = await pressOn(dayIn(1, 1), [[60, 7], [60, 7], [60, 6], [60, 8]]);
  const at = async () => goal(target(await progressStore.sessionsOf('brustpresse'), [2, 1], { item: { ...RANGE, sets: 4 } }));
  const set = (await store.setsOf(id)).at(-1);
  equal(await at(), ['clean', 60, 8]);
  const answered = await progressStore.answerClean(set.id, true);
  equal(answered, { ...set, clean: true, cleanLast: true, updatedAt: answered.updatedAt }, 'sonst bleibt alles gleich');
  equal(await at(), ['raise', 62.5, 6]);
  await store.changeSet(answered, { weight: 60, reps: 7 });
  equal(await at(), ['last', 60, 8], 'doch nur 7: Vormerkung zurückgenommen');
  await store.changeSet(answered, { weight: 60, reps: 8 });
  await progressStore.saveOptions({ recordReps: 6 });
  const text = await backup.toFile(await backup.createExport()).text();
  await fresh();
  await store.seed();
  await backup.applyImport(backup.parseImport(text).data);
  equal(await at(), ['raise', 62.5, 6]);
  equal([await progressStore.getOptions(), (await store.getSettings()).sound], [{ raiseWhen: 'any', recordReps: 6 }, true]);
  equal([null, 5, { raiseWhen: 'x', recordReps: -1 }].map(progress.cleanOptions), [1, 2, 3].map(() => progress.DEFAULT_OPTIONS));
});

test('Fortschritt: Alle Übungen auf einmal geladen ergibt dasselbe wie einzeln', async () => {
  await store.seed();
  await doWorkout(0, [[0, 50, 8], [1, 60, 7]]);
  await doWorkout(1, [[0, 100, 8]]);
  const all = await progressStore.loadSessions();
  equal([...all.keys()].sort(), ['beinpresse', 'brustpresse', 'latzug']);
  for (const [id, sessions] of all) equal(sessions, await progressStore.sessionsOf(id), id);
  equal(await progressStore.sessionsOf('kniebeuge'), []);
});

test('Halteübungen und unterstützte Übungen: Anzeige und Bereich', () => {
  const [hold, help] = [{ id: 'h', type: 'hold' }, { id: 'a', type: 'assisted' }];
  equal([formatSet({ weight: 0, reps: 45 }, hold), formatSet({ weight: 20, reps: 8 }, help), formatSet({ weight: 0, reps: 8 }, help)],
    ['45 s', '20 kg Hilfe × 8', 'ohne Hilfe × 8']);
  equal([formatSet({ weight: 0, reps: 8 }, { type: 'bodyweight' }), formatSet({ weight: 5, reps: 8 }, { type: 'bodyweight' }), formatSet({ weight: 60, reps: 8 }, PRESS)],
    ['8 Wdh.', '+5 kg × 8', '60 kg × 8']);
  const item = store.newItem(hold);
  equal([item.exerciseId, item.repMin, item.repMax], ['h', 30, 60]);
  const back = store.swapItem(item, hold, PRESS);
  equal([back.id, back.exerciseId, back.repMin, back.repMax], [item.id, 'brustpresse', 6, 8]);
  equal(store.swapItem({ ...back, repMax: 12 }, PRESS, help).repMax, 12, 'Bereich bleibt');
  equal(coach.usable(new Map([['h', { ...hold, primary: ['bauch'], secondary: [] }]]), wish()), [], 'nie im Entwurf des Coachs');
});

// ---- Training spontan anpassen ----

const begin = async () => {
  await store.seed();
  const plan = await store.activePlan();
  return store.startWorkout(plan, plan.days[0]);
};
const countsOf = async (w) => adjust.countById(await store.setsOf(w.id));
const change = async (w, run) => { const counts = await countsOf(w); return store.updateWorkout(w.id, (now) => run(now, counts)); };
const lift = async (w, n, count, weight = 50) => {
  for (let i = 0; i < count; i++) await store.addSet({ workoutId: w.id, item: w.items[n], weight, reps: 7 });
};
const extra = async (id, more = {}) => {
  const exercise = await store.getExercise(id);
  return { ...store.newItem(exercise), name: exercise.name, ...more };
};
const names = (w) => w.items.map((i) => i.exerciseId);
const now = (w) => w.items[w.currentItem].exerciseId;

test('Anpassen: erste, mittlere und letzte Übung überspringen, danach geht es bei der nächsten offenen weiter', async () => {
  let w = await begin();
  const ids = w.items.map((i) => i.id);
  w = await change(w, (x, c) => adjust.skip(x, ids[0], c));
  equal([now(w), w.items[0].skipped], ['latzug', true]);
  w = await change(w, (x, c) => adjust.skip({ ...x, currentItem: 2 }, ids[2], c));
  equal(now(w), 'rudern_kabel');
  w = await change(w, (x, c) => adjust.skip({ ...x, currentItem: 4 }, ids[4], c));
  equal(now(w), 'latzug', 'nach der letzten geht es vorne weiter, Übersprungenes wird ausgelassen');
  equal(adjust.openItems(w.items, await countsOf(w)).map((i) => i.id), [ids[1], ids[3]]);
  equal(w, await store.activeWorkout(), 'steht so in der Datenbank');
});

test('Anpassen: nach 2 von 4 Sätzen überspringen und rückgängig machen', async () => {
  let w = await begin();
  const before = w.items[0];
  await lift(w, 0, 2);
  w = await change(w, (x, c) => adjust.skip(x, before.id, c));
  equal([(await store.setsOf(w.id)).length, now(w), adjust.describeItem(w.items[0], 2)], [2, 'latzug', 'Nach 2 von 4 Sätzen übersprungen']);
  w = await change(w, (x, c) => adjust.unskip(x, before.id, c));
  equal([w.items[0], w.currentItem, (await store.setsOf(w.id)).length], [before, 0, 2]);
});

test('Anpassen: alle Übungen überspringen, die letzte bleibt stehen und lässt sich zurückholen', async () => {
  let w = await begin();
  for (const { id } of w.items) w = await change(w, (x, c) => adjust.skip(x, id, c));
  equal([adjust.openItems(w.items, new Map()).length, w.currentItem], [0, 4]);
  w = await change(w, (x, c) => adjust.unskip(x, w.items[1].id, c));
  equal([adjust.openItems(w.items, new Map()).length, now(w)], [1, 'latzug']);
});

test('Anpassen: zwei Übungen hinzufügen, sie überstehen Neustart, Export und Import', async () => {
  let w = await begin();
  const [first] = w.items;
  for (const id of ['butterfly', 'plank']) {
    const item = await extra(id);
    w = await change(w, (x) => adjust.addAfter(x, first.id, item));
  }
  equal([names(w).slice(0, 4), now(w)], [['brustpresse', 'plank', 'butterfly', 'latzug'], 'brustpresse']);
  equal([w.items[1].added, w.items[1].sets, w.items[1].repMin, w.items[2].repMin, w.items[2].restSec], [true, 4, 30, 6, 180]);
  await lift(w, 2, 1, 30);
  w = await change(w, (x, c) => adjust.skip(x, w.items[3].id, c));
  db.close();
  equal(await store.activeWorkout(), w, 'nach dem Neustart');
  const text = await backup.toFile(await backup.createExport()).text();
  await fresh();
  await store.seed();
  await backup.applyImport(backup.parseImport(text).data);
  equal(await store.activeWorkout(), w, 'nach dem Import');
  equal((await progressStore.sessionsOf('butterfly')).length, 1, 'zählt für Kurve und Rekorde');
});

test('Anpassen: Später machen und wieder entfernen', async () => {
  let w = await begin();
  const [a, b] = w.items;
  await lift(w, 0, 1);
  w = await change(w, (x, c) => adjust.moveToEnd(x, a.id, c));
  equal([names(w).at(-1), now(w), (await store.setsOf(w.id))[0].itemId], ['brustpresse', 'latzug', a.id]);
  const item = await extra('butterfly');
  w = await change(w, (x) => adjust.addAfter(x, b.id, item));
  w = await change({ ...w }, (x, c) => adjust.removeAdded({ ...x, currentItem: 1 }, item.id, c));
  equal([w.items.length, now(w)], [5, 'schulterdruecken_kh']);
  equal(adjust.removeAdded(w, b.id, new Map()), w, 'Übungen aus dem Plan lassen sich nicht entfernen');
  const single = { items: [a], currentItem: 0 };
  equal(adjust.moveToEnd(single, a.id, new Map()), single);
});

test('Anpassen: Tauschen vor dem ersten Satz und mitten in der Übung', async () => {
  let w = await begin();
  const [a, b] = w.items;
  const [press, fly, pull] = await Promise.all(['brustpresse', 'butterfly', 'klimmzuege'].map(store.getExercise));
  w = await change(w, (x, c) => adjust.swapIn(x, a.id, { ...store.swapItem(a, press, fly), name: fly.name }, c, 'neu'));
  equal([w.items[0].id, w.items[0].exerciseId, w.items[0].swap.name], [a.id, 'butterfly', a.name]);
  const back = adjust.swapIn(w, a.id, { ...store.swapItem(w.items[0], fly, press), name: a.name }, new Map(), 'x');
  equal(back.items[0], a, 'zurückgetauscht ist wie vorher');
  await lift(w, 1, 3, 60);
  w = await change(w, (x, c) => adjust.swapIn(x, b.id, { ...store.swapItem(b, null, pull), name: pull.name }, c, 'neu'));
  equal([w.items[1].exerciseId, w.items[1].skipped, w.items[2].exerciseId, w.items[2].sets, now(w)], ['latzug', true, 'klimmzuege', 1, 'klimmzuege']);
  equal(adjust.describeItem(w.items[1], 3), `Nach 3 von 4 Sätzen getauscht gegen ${pull.name}`);
  const undone = adjust.unskip(w, b.id, await countsOf(w));
  equal([undone.items.length, undone.items[1]], [5, b], 'Ersatz ohne Sätze entfällt wieder');
  await lift(w, 2, 1, 0);
  equal(adjust.unskip(w, b.id, await countsOf(w)).items[2].added, true, 'Ersatz mit Sätzen bleibt');
});

test('Anpassen: Beenden mit offenen Übungen, Verlauf, Streak und Fortschritt', async () => {
  let w = await begin();
  await store.finishWorkout(w.id);
  equal((await store.getWorkout(w.id)).items.every((i) => i.skipped), true);
  await store.deleteWorkout(w.id);
  w = await store.startWorkout(await store.activePlan(), (await store.activePlan()).days[0]);
  await lift(w, 0, 4);
  await lift(w, 1, 2);
  const before = await progressStore.loadSessions();
  const done = await store.finishWorkout(w.id);
  equal(done.items.map((i) => Boolean(i.skipped)), [false, true, true, true, true]);
  equal(done.items.map((i, n) => adjust.describeItem(i, [4, 2, 0, 0, 0][n])).slice(0, 3), ['', 'Nach 2 von 4 Sätzen übersprungen', 'Übersprungen']);
  equal(done.askPlan, undefined, 'nichts getauscht, keine Frage');
  const after = await progressStore.loadSessions();
  equal([...after.keys()].sort(), ['brustpresse', 'latzug'], 'Übersprungenes ohne Sätze erzeugt keine Werte');
  equal(after.get('latzug')[0].sets, before.get('latzug')[0].sets);
  const options = await progressStore.getOptions();
  const target = progress.nextTarget({ sessions: after.get('latzug'), item: w.items[1], exercise: await store.getExercise('latzug'), options, today: store.localDate() });
  equal([target.kind, target.weight, target.reps, target.final, Boolean(target.stuck)], ['last', 50, 8, null, false]);
  await streakStore.saveWeekdays([streak.weekdayOf(done.localDate)]);
  equal((await streakStore.getStreak()).streak, 1, 'zählt trotz übersprungener Übungen');
});

test('Anpassen: Frage nach dem Plan, Standard ist Nein', async () => {
  let w = await begin();
  const plan = await store.activePlan();
  const [a, b] = w.items;
  const [press, fly] = await Promise.all(['brustpresse', 'butterfly'].map(store.getExercise));
  const one = await extra('plank', { sets: 2 });
  const two = await extra('seitheben');
  w = await change(w, (x) => adjust.addAfter(x, b.id, one));
  w = await change(w, (x) => adjust.addAfter(x, one.id, two));
  await lift(w, 0, 1);
  w = await change(w, (x, c) => adjust.swapIn(x, a.id, { ...store.swapItem(a, press, fly), name: fly.name }, c, 'neu'));
  await lift(w, 1, 1);
  await lift(w, 3, 1, 0);
  const done = await store.finishWorkout(w.id);
  const sets = await store.setsOf(w.id);
  equal((await store.openPlanChanges(done, sets)).map((c) => [c.type, c.item.exerciseId]), [['swap', 'butterfly'], ['add', 'plank']], 'ohne Sätze wird nichts angeboten');
  equal(await store.getPlan(plan.id), plan, 'bis hier unverändert');
  equal(await store.answerPlan(w.id, ['neu', one.id]), 2);
  const day = (await store.getPlan(plan.id)).days[0];
  equal(day.items.map((i) => i.exerciseId), ['butterfly', 'latzug', 'plank', ...plan.days[0].items.slice(2).map((i) => i.exerciseId)]);
  equal([day.items[0].id, day.items[0].sets, day.items[2].sets, 'added' in day.items[2]], [a.id, 4, 2, false]);
  equal((await store.getPlan(plan.id)).days.slice(1), plan.days.slice(1));
  equal(await store.answerPlan(w.id, ['neu']), 0, 'nur einmal');
  equal((await store.getWorkout(w.id)).askPlan, undefined);
});

test('Anpassen: Nein oder ein gelöschter Plan ändern nichts', async () => {
  let w = await begin();
  const plan = await store.activePlan();
  const item = await extra('plank');
  w = await change(w, (x) => adjust.addAfter(x, w.items[0].id, item));
  await lift(w, 1, 1, 0);
  const done = await store.finishWorkout(w.id);
  equal(done.askPlan, true);
  await store.answerPlan(w.id);
  equal(await store.getPlan(plan.id), plan);
  await store.updateWorkout(w.id, (x) => ({ ...x, askPlan: true }));
  await store.deletePlan(plan.id);
  equal(await store.openPlanChanges(done, await store.setsOf(w.id)), []);
  equal(await store.answerPlan(w.id, [item.id]), 0);
});

test('Anpassen: Vorschläge beim Tauschen haben denselben Muskel und ein anderes Gerät', async () => {
  await store.seed();
  const exercises = await store.exerciseMap();
  const press = exercises.get('brustpresse');
  const found = adjust.alternatives(press, exercises, wish(), ['fliegende_kh']);
  if (!found.length || found.length > 6) throw new Error(`${found.length} Vorschläge`);
  for (const e of found) {
    if (!e.primary.includes('brust') || e.equipment === 'maschine' || rules.DEFAULT_WISHES.excluded.includes(e.id) || e.id === 'fliegende_kh') throw new Error(e.id);
  }
  equal(adjust.alternatives({ id: 'x', primary: [] }, exercises, wish()), []);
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
