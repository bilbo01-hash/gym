// Läuft im Browser gegen eine eigene Testdatenbank. Echte Daten werden nie berührt.
import * as backup from '../js/backup.js';
import { CATALOG, MUSCLES, samplePlan } from '../js/catalog.js';
import * as db from '../js/db.js';
import { formatDuration, parseDuration, parseNumber } from '../js/format.js';
import * as store from '../js/store.js';
import { secondsLeft } from '../js/timer.js';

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
