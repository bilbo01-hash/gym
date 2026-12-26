// Export und Import als Datei.
import * as db from './db.js';
import { getMeta, localDate, seed, setMeta } from './store.js';

const APP = 'gym-app';
const LOCAL_META = ['timer', 'lastExportAt', 'coachUndo']; // gehört zum Gerät, nicht in die Datei

// Hebt ältere Dateien auf das heutige Datenformat. Eintrag n: von Version n+1 auf n+2.
// Muss zu db.MIGRATIONS passen (eine Umwandlung weniger als Migrationen).
export const DATA_MIGRATIONS = [];

export async function createExport() {
  const data = await db.dumpAll();
  data.meta = data.meta.filter((row) => !LOCAL_META.includes(row.key));
  return { app: APP, schemaVersion: db.SCHEMA_VERSION, appVersion: self.APP_VERSION, exportedAt: new Date().toISOString(), data };
}

export function toFile(content) {
  return new File([JSON.stringify(content)], `gym-app-${localDate()}.json`, { type: 'application/json' });
}

// Liefert 'shared', 'downloaded' oder 'cancelled'.
export async function deliver(file) {
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (error) {
      if (error.name === 'AbortError') return 'cancelled';
      if (error.name === 'NotAllowedError') throw error;
      console.warn('Teilen ging nicht, lade stattdessen herunter', error);
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return 'downloaded';
}

export const markExported = () => setMeta('lastExportAt', Date.now());

export class ImportError extends Error {}

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isText = (v) => typeof v === 'string' && v.length > 0;
const isNumber = (v) => typeof v === 'number' && Number.isFinite(v);
const isItem = (i) => isObject(i) && isText(i.id) && isText(i.exerciseId)
  && [i.sets, i.repMin, i.repMax, i.restSec].every((n) => isNumber(n) && n >= 0);

const CHECKS = {
  meta: (r) => isText(r.key),
  exercises: (r) => isText(r.id) && isText(r.name) && Array.isArray(r.primary) && Array.isArray(r.secondary) && isNumber(r.step),
  plans: (r) => isText(r.id) && isText(r.name) && Array.isArray(r.days)
    && r.days.every((d) => isObject(d) && isText(d.id) && typeof d.name === 'string' && Array.isArray(d.items) && d.items.every(isItem)),
  goals: (r) => isText(r.id) && isText(r.validFrom) && isNumber(r.sessionsPerWeek),
  workouts: (r) => isText(r.id) && ['active', 'done'].includes(r.status) && isNumber(r.startedAt)
    && Array.isArray(r.items) && r.items.every((i) => isItem(i) && isText(i.name)),
  sets: (r) => isText(r.id) && isText(r.workoutId) && isText(r.itemId) && isText(r.exerciseId)
    && isNumber(r.weight) && isNumber(r.reps) && isNumber(r.position) && isNumber(r.completedAt),
};

// Prüft den Dateiinhalt vollständig, bevor irgendetwas verändert wird.
export function parseImport(text) {
  let content;
  try {
    content = JSON.parse(text);
  } catch {
    throw new ImportError('Die Datei ist beschädigt oder keine Export-Datei dieser App.');
  }
  if (!isObject(content) || content.app !== APP || !isObject(content.data) || !Number.isInteger(content.schemaVersion)) {
    throw new ImportError('Das ist keine Export-Datei dieser App.');
  }
  if (content.schemaVersion > db.SCHEMA_VERSION) {
    throw new ImportError('Die Datei stammt aus einer neueren App-Version. Aktualisiere zuerst die App.');
  }
  let data = content.data;
  for (let v = content.schemaVersion; v < db.SCHEMA_VERSION; v++) data = DATA_MIGRATIONS[v - 1](data);
  const clean = {};
  for (const store of db.STORES) {
    const rows = data[store];
    if (!Array.isArray(rows) || !rows.every((row) => isObject(row) && CHECKS[store](row))) {
      throw new ImportError(`Die Datei ist unvollständig oder beschädigt (Bereich „${store}“). Es wurde nichts verändert.`);
    }
    clean[store] = rows;
  }
  if (clean.workouts.filter((w) => w.status === 'active').length > 1) {
    throw new ImportError('Die Datei enthält mehrere laufende Trainings. Es wurde nichts verändert.');
  }
  clean.meta = clean.meta.filter((row) => !LOCAL_META.includes(row.key));
  return { data: clean, exportedAt: content.exportedAt };
}

export async function applyImport(data, reason = 'Vor dem Import') {
  await db.addBackup(reason, db.SCHEMA_VERSION, await db.dumpAll());
  const lastExportAt = await getMeta('lastExportAt');
  await db.replaceAll(data);
  if (lastExportAt) await setMeta('lastExportAt', lastExportAt);
  await seed();
}

export function restoreBackup(backup) {
  const { data } = parseImport(JSON.stringify({ app: APP, schemaVersion: backup.schemaVersion, data: backup.data }));
  return applyImport(data, 'Vor dem Wiederherstellen');
}

const DAY = 86_400_000;

// Erinnern, wenn es Trainings gibt, die seit über 14 Tagen in keiner Datei stecken.
export function exportIsDue(lastExportAt, workouts, now = Date.now()) {
  const unsaved = workouts.filter((w) => w.finishedAt > (lastExportAt ?? 0));
  return unsaved.some((w) => now - w.finishedAt > 14 * DAY) || (!lastExportAt && unsaved.length >= 3);
}
