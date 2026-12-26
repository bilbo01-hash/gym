// Datenbank-Schicht (IndexedDB). Hier liegen alle Regeln, die Trainingsdaten schützen:
//  - Migrationen fügen nur hinzu, sie löschen nie.
//  - Vor jeder Migration wird automatisch eine Sicherung in einer eigenen Datenbank abgelegt.
//  - Ein Speichervorgang gilt erst als erledigt, wenn die Datenbank ihn bestätigt hat.

export const STORES = ['meta', 'exercises', 'plans', 'goals', 'workouts', 'sets'];

// Eintrag n bringt die Datenbank von Version n auf n+1.
// Bestehende Einträge NIE ändern, nur neue anhängen.
export const MIGRATIONS = [
  (db) => {
    db.createObjectStore('meta', { keyPath: 'key' });
    db.createObjectStore('exercises', { keyPath: 'id' });
    db.createObjectStore('plans', { keyPath: 'id' });
    db.createObjectStore('goals', { keyPath: 'id' });
    const workouts = db.createObjectStore('workouts', { keyPath: 'id' });
    workouts.createIndex('status', 'status');
    workouts.createIndex('startedAt', 'startedAt');
    const sets = db.createObjectStore('sets', { keyPath: 'id' });
    sets.createIndex('workoutId', 'workoutId');
    sets.createIndex('exercise', ['exerciseId', 'completedAt']);
  },
];

export const SCHEMA_VERSION = MIGRATIONS.length;

export class DataTooNewError extends Error {
  constructor() {
    super('Die Daten auf diesem Gerät stammen von einer neueren App-Version.');
    this.name = 'DataTooNewError';
  }
}

let config = { name: 'gym-app', migrations: MIGRATIONS };
let connection = null;

export function configure(options) {
  close();
  config = { migrations: MIGRATIONS, ...options };
}

export function close() {
  const old = connection;
  connection = null;
  old?.then((db) => db.close(), () => {});
}

export const req = (request) => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

// Öffnet die Datenbank ohne Versionswechsel. Liefert null, wenn es sie noch nicht gibt.
function openExisting(name) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name);
    let isNew = false;
    request.onupgradeneeded = () => {
      isNew = true;
      request.transaction.abort();
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = (event) => {
      event.preventDefault();
      if (isNew) resolve(null);
      else reject(request.error);
    };
  });
}

function openUpgraded(name, migrations) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, migrations.length);
    request.onupgradeneeded = (event) => {
      for (let v = event.oldVersion; v < migrations.length; v++) {
        migrations[v](request.result, request.transaction);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => console.warn('Datenbank ist noch in einem anderen Fenster offen.');
  });
}

async function open() {
  const { name, migrations } = config;
  let db = await openExisting(name);
  if (db && db.version > migrations.length) {
    db.close();
    throw new DataTooNewError();
  }
  if (db && db.version < migrations.length) {
    const data = await dump(db);
    const version = db.version;
    db.close();
    await addBackup(`Vor Datenbank-Update auf Version ${migrations.length}`, version, data);
    db = null;
  }
  db ??= await openUpgraded(name, migrations);
  const reset = () => { connection = null; };
  db.onclose = reset;
  db.onversionchange = () => { db.close(); reset(); };
  return db;
}

function connect() {
  if (!connection) {
    const opening = open();
    connection = opening;
    opening.catch(() => { if (connection === opening) connection = null; });
  }
  return connection;
}

function transact(db, stores, mode, work) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, mode, { durability: 'strict' });
    let result;
    let failure = null;
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(failure ?? tx.error ?? new Error('Speichern abgebrochen'));
    let pending;
    try {
      pending = Promise.resolve(work(tx));
    } catch (error) {
      pending = Promise.reject(error);
    }
    pending.then((value) => { result = value; }, (error) => {
      failure = error;
      try { tx.abort(); } catch { reject(error); }
    });
  });
}

// iOS trennt die Verbindung manchmal, wenn die App lange im Hintergrund war.
// Eine abgebrochene Transaktion hat nichts gespeichert, deshalb ist ein zweiter Versuch sicher.
const connectionLost = (error) =>
  ['InvalidStateError', 'UnknownError'].includes(error?.name) || /connection|server lost/i.test(error?.message ?? '');

export async function run(stores, mode, work) {
  try {
    return await transact(await connect(), stores, mode, work);
  } catch (error) {
    if (!connectionLost(error)) throw error;
    close();
    return transact(await connect(), stores, mode, work);
  }
}

export const get = (store, key) => run([store], 'readonly', (tx) => req(tx.objectStore(store).get(key)));
export const getAll = (store) => run([store], 'readonly', (tx) => req(tx.objectStore(store).getAll()));
export const getAllBy = (store, index, query) =>
  run([store], 'readonly', (tx) => req(tx.objectStore(store).index(index).getAll(query)));
export const put = (store, value) => run([store], 'readwrite', async (tx) => {
  await req(tx.objectStore(store).put(value));
  return value;
});
export const remove = (store, key) => run([store], 'readwrite', (tx) => req(tx.objectStore(store).delete(key)));

async function dump(db) {
  const names = STORES.filter((name) => db.objectStoreNames.contains(name));
  return transact(db, names, 'readonly', async (tx) => {
    const all = await Promise.all(names.map((name) => req(tx.objectStore(name).getAll())));
    return Object.fromEntries(names.map((name, i) => [name, all[i]]));
  });
}

export const dumpAll = async () => dump(await connect());

// Ersetzt alle Daten in EINER Transaktion: entweder klappt alles oder es bleibt alles, wie es war.
export const replaceAll = (data) => run(STORES, 'readwrite', (tx) => {
  for (const name of STORES) {
    const store = tx.objectStore(name);
    store.clear();
    for (const row of data[name] ?? []) store.put(row);
  }
});

// ---- Automatische Sicherungen, bewusst in einer getrennten Datenbank ----

const BACKUPS_TO_KEEP = 5;

function openBackups() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(`${config.name}-sicherungen`, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('backups', { keyPath: 'id', autoIncrement: true });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function withBackups(mode, work) {
  const db = await openBackups();
  try {
    return await transact(db, ['backups'], mode, (tx) => work(tx.objectStore('backups')));
  } finally {
    db.close();
  }
}

export const addBackup = (reason, schemaVersion, data) => withBackups('readwrite', async (store) => {
  await req(store.add({ createdAt: Date.now(), reason, schemaVersion, data }));
  const keys = await req(store.getAllKeys());
  for (const key of keys.slice(0, -BACKUPS_TO_KEEP)) store.delete(key);
});

export const listBackups = async () =>
  (await withBackups('readonly', (store) => req(store.getAll()))).reverse();
