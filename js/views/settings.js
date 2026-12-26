import { applyImport, createExport, deliver, ImportError, markExported, parseImport, restoreBackup, toFile } from '../backup.js';
import { listBackups } from '../db.js';
import { formatDay, formatLongDay, formatTime, plural } from '../format.js';
import { getMeta, getSettings, saveSettings } from '../store.js';
import { getOptions, saveOptions } from '../progress-store.js';
import { playSignal, prepareSound, stopTimer } from '../timer.js';
import { button, card, confirmSheet, h, header, openSheet, reportError, row, safely, segments, stepper, toast } from '../ui.js';

const summary = (data) => {
  const done = data.workouts?.filter((w) => w.status === 'done').length ?? 0;
  return `${plural(done, 'Training', 'Trainings')}, ${plural(data.sets?.length ?? 0, 'Satz', 'Sätze')} und ${plural(data.plans?.length ?? 0, 'Plan', 'Pläne')}`;
};

const source = (title, sub, url) => {
  const link = row(title, sub, url);
  link.target = '_blank';
  link.rel = 'noopener';
  return link;
};

const section = (title, ...children) => card('', h('h2', {}, title), children);

const backToStart = () => { location.hash = '#/training'; };

export async function renderSettings(root) {
  const [settings, lastExportAt, backups, progress] = await Promise.all([getSettings(), getMeta('lastExportAt'), listBackups(), getOptions()]);
  const persisted = await navigator.storage?.persisted?.().catch(() => false);
  // Die Datei liegt schon bereit, damit das Teilen-Menü beim Tippen sofort aufgehen darf.
  const file = toFile(await createExport());

  const doExport = safely(async () => {
    const result = await deliver(file);
    if (result === 'cancelled') return;
    await markExported();
    toast(result === 'shared' ? 'Daten gesichert' : 'Datei wurde heruntergeladen');
    await renderSettings(root);
  });

  const input = h('input', { type: 'file', accept: '.json,application/json', hidden: true });
  input.addEventListener('change', async () => {
    const chosen = input.files[0];
    input.value = '';
    if (!chosen) return;
    try {
      const { data } = parseImport(await chosen.text());
      const ok = await confirmSheet('Daten ersetzen?',
        `Die Datei enthält ${summary(data)}. Sie ersetzt alles, was jetzt in der App ist. Der jetzige Stand wird vorher automatisch gesichert.`,
        'Daten ersetzen');
      if (!ok) return;
      stopTimer();
      await applyImport(data);
      toast('Daten importiert');
      backToStart();
    } catch (error) {
      if (error instanceof ImportError) toast(error.message, true);
      else reportError(error);
    }
  });

  const restore = safely(async () => {
    const backup = await openSheet('Automatische Sicherungen', (close) => h('div', { class: 'list' }, backups.map((b) =>
      row(`${formatDay(b.createdAt)}, ${formatTime(b.createdAt)} Uhr`, `${b.reason} · ${summary(b.data)}`, () => close(b)))));
    if (!backup) return;
    const ok = await confirmSheet('Sicherung wiederherstellen?',
      `Sie enthält ${summary(backup.data)} und ersetzt den jetzigen Stand. Auch der wird vorher gesichert.`, 'Wiederherstellen');
    if (!ok) return;
    stopTimer();
    await restoreBackup(backup);
    toast('Sicherung wiederhergestellt');
    backToStart();
  });

  const sound = h('input', {
    type: 'checkbox', checked: settings.sound, class: 'switch',
    onchange: safely(async () => { await saveSettings({ sound: sound.checked }); }),
  });

  const raise = h('div', {});
  const drawRaise = (value) => raise.replaceChildren(segments([['any', 'Ein Satz reicht'], ['all', 'Alle Sätze']], value,
    safely(async (next) => { await saveOptions({ raiseWhen: next }); drawRaise(next); })));
  drawRaise(progress.raiseWhen);

  root.replaceChildren(
    ...header('Einstellungen', { back: '#/training' }),
    section('Daten sichern',
      h('p', { class: 'muted' }, lastExportAt
        ? `Zuletzt gesichert am ${formatLongDay(lastExportAt)}.`
        : 'Noch nie gesichert. Deine Daten gibt es bisher nur auf diesem Gerät.'),
      h('div', { class: 'stack' },
        button('Daten exportieren', doExport, 'primary'),
        button('Daten importieren', () => input.click()),
        backups.length ? button('Automatische Sicherung wiederherstellen', restore, 'quiet') : '',
        input),
      h('p', { class: 'muted' }, 'Speichere die Datei am besten in „Dateien“ in iCloud Drive. Löschst du die App vom Home-Bildschirm, sind auch die Daten darin weg.')),
    section('Pausentimer',
      h('label', { class: 'row toggle' }, h('span', { class: 'row-text' },
        h('span', { class: 'row-title' }, 'Ton am Pausenende'),
        h('span', { class: 'muted' }, 'Nur bei eingeschaltetem Display')), sound),
      button('Ton testen', () => { prepareSound(); playSignal(); })),
    section('Steigerung',
      h('p', { class: 'muted' }, 'Wann steigt das Gewicht? Sobald so viele Sätze sauber die obere Wiederholungszahl erreichen:'),
      raise),
    section('Rekorde',
      h('p', { class: 'muted' }, 'Ein neues Höchstgewicht zählt als Rekord ab so vielen Wiederholungen:'),
      stepper({ label: 'Wiederholungen', value: progress.recordReps, min: 1, max: 30, mode: 'numeric',
        onchange: (v) => { saveOptions({ recordReps: Math.round(v) }).catch(reportError); } })),
    section('Über die App',
      h('p', { class: 'muted' }, `Version ${self.APP_VERSION}. ${persisted ? 'Der Speicher ist vor automatischem Aufräumen geschützt.' : 'Der Browser hat dauerhaften Speicher noch nicht zugesagt. Sichere deine Daten regelmäßig.'}`)),
    section('Quellen',
      h('div', { class: 'list' },
        source('Exercise data by RepDB (repdb.co)', 'Anleitungen und Tipps', 'https://repdb.co'),
        source('free-exercise-3d', 'Animationen, frei nutzbar (CC0)', 'https://github.com/webmatehq/free-exercise-3d')),
      h('p', { class: 'muted' }, 'Animationen und Anleitungen dienen nur zur Orientierung. Sie sind nicht medizinisch geprüft und ersetzen keine Beratung.')));
}
