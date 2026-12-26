// Alle Regeln und Grenzwerte des Coachs. Wer etwas anders haben will, ändert es nur hier.
// Gerechnet wird in coach.js, angezeigt in views/coach.js.

// ---- Muskelgruppen ----

// Trifft eine Übung mehrere Muskeln derselben Gruppe, zählt nur der höchste Anteil.
export const AREAS = {
  brust: { name: 'Brust', muscles: ['brust'] },
  ruecken: { name: 'Rücken', muscles: ['lat', 'ruecken_oben'] },
  schulter_vorn: { name: 'Schulter vorne', muscles: ['schulter_vorn'] },
  schulter_seite: { name: 'Schulter seitlich', muscles: ['schulter_seite'] },
  schulter_hinten: { name: 'Schulter hinten', muscles: ['schulter_hinten'] },
  bizeps: { name: 'Bizeps', muscles: ['bizeps'] },
  trizeps: { name: 'Trizeps', muscles: ['trizeps'] },
  bauch: { name: 'Bauch', muscles: ['bauch'] },
  bein_vorn: { name: 'Oberschenkel vorne', muscles: ['quadrizeps'] },
  bein_hinten: { name: 'Oberschenkel hinten', muscles: ['beinbeuger'] },
  po: { name: 'Po', muscles: ['gesaess', 'abduktoren'] },
  waden: { name: 'Waden', muscles: ['waden'] },
};

// Werden mitgezählt und angezeigt, haben aber keinen Sollbereich und lösen keine Hinweise aus.
export const OTHER_AREAS = {
  ruecken_unten: { name: 'Unterer Rücken', muscles: ['ruecken_unten'] },
  unterarme: { name: 'Unterarme', muscles: ['unterarme'] },
  bein_innen: { name: 'Innenseite Oberschenkel', muscles: ['adduktoren'] },
};

// Tage, an denen alle Übungen zur selben Körperhälfte gehören, bleiben beim Thema: keine Schulterübung am Beintag.
// Muskeln, die hier fehlen (Bauch, unterer Rücken), passen zu jedem Tag.
export const REGIONS = {
  oben: ['brust', 'ruecken', 'schulter_vorn', 'schulter_seite', 'schulter_hinten', 'bizeps', 'trizeps', 'unterarme'],
  unten: ['bein_vorn', 'bein_hinten', 'po', 'waden', 'bein_innen'],
};

// Anteil, mit dem ein Satz für einen Muskel zählt
export const SHARE = { primary: 1, secondary: 0.5 };

// ---- Grenzwerte ----

export const LIMITS = {
  weekLow: 6, // darunter: wenig
  weekGood: 10, // darunter: knapp
  weekHigh: 20, // darüber: viel
  dayHigh: 10, // mehr Sätze für einen Muskel an einem Tag: Hinweis
  secondsPerSet: 40, // Dauer eines Satzes, dazu kommt die Pause
  pushOverPull: 1.25, // Drücken höchstens so viel Mal Ziehen
  pullOverPush: 1.75, // Ziehen höchstens so viel Mal Drücken
  ratioFrom: 6, // Verhältnis erst prüfen, wenn eine Seite so viele Sätze hat
  consecutiveSets: 4, // so viele Sätze an beiden Tagen, damit „zwei Tage hintereinander“ zählt
};

export const STATUS = {
  wenig: { label: 'wenig' },
  knapp: { label: 'knapp' },
  passt: { label: 'passt' },
  viel: { label: 'viel' },
};

export function statusOf(sets) {
  if (sets < LIMITS.weekLow) return 'wenig';
  if (sets < LIMITS.weekGood) return 'knapp';
  return sets > LIMITS.weekHigh ? 'viel' : 'passt';
}

// Drücken und Ziehen: entscheidend ist der Hauptmuskel.
export const PUSH = ['brust', 'schulter_vorn'];
export const PULL = ['lat', 'ruecken_oben', 'schulter_hinten'];

// ---- Hinweise ----

// rank: Reihenfolge der Anzeige, 1 ist am wichtigsten.
// weight: so schwer wiegt das Problem, wenn der Coach einen Plan vorher und nachher vergleicht.
export const PROBLEMS = {
  schwerpunkt_wenig: { rank: 1, weight: 100 },
  dauer: { rank: 2, weight: 80 },
  muskel_wenig: { rank: 3, weight: 60 },
  zu_viel: { rank: 4, weight: 50 },
  verhaeltnis: { rank: 5, weight: 40 },
  schwerpunkt_knapp: { rank: 6, weight: 30 },
  gleiche_uebung: { rank: 7, weight: 25 },
  tage_hintereinander: { rank: 8, weight: 20 },
  muskel_knapp: { rank: 9, weight: 10 },
  unwichtig_wenig: { rank: 10, weight: 5 },
};

export const SUGGESTIONS = {
  shown: 3, // so viele Hinweise sofort zeigen, den Rest zum Aufklappen
  minSets: 2, // Sätze pro Übung, zwischen denen der Coach vorschlägt
  maxSets: 5,
  // Bis zu diesem Rang darf ein Vorschlag nie ein Problem auslösen oder verschlimmern, egal was er sonst verbessert.
  protectedRank: 5,
  // Je größer der Eingriff, desto mehr muss er bringen.
  cost: { sets: 1, add: 3, swap: 4, remove: 6, repeated: 1 },
  themedDayFrom: 3, // ab so vielen Übungen gilt ein Tag als reiner Bein- oder Oberkörpertag
  undoSteps: 10,
};

// ---- Wünsche: gelten, solange nichts anderes eingestellt ist ----

export const DEFAULT_WISHES = {
  minMinutes: 60,
  maxMinutes: 80,
  sets: 4,
  repMin: 6,
  repMax: 8,
  restSec: 150,
  focus: ['brust', 'schulter_vorn', 'schulter_seite', 'schulter_hinten', 'bizeps', 'trizeps'],
  minor: ['bein_vorn', 'bein_hinten', 'po', 'waden'], // weniger wichtig
  excluded: ['bankdruecken', 'schraegbankdruecken', 'bankdruecken_kh', 'schraegbankdruecken_kh'], // nie vorschlagen
  uncounted: [], // eigene Übungen, die bewusst nicht mitzählen
};

// ---- Bewegungsarten ----

// Übungen mit gleicher Bewegungsart gelten als fast gleich. compound: Mehrgelenksübung, kommt im Tag vor den kleinen.
const movement = (name, compound, ids) => ({ name, compound, ids });
export const MOVEMENTS = {
  druecken_flach: movement('Drücken nach vorne', true, ['brustpresse', 'bankdruecken', 'bankdruecken_kh', 'liegestuetze']),
  druecken_schraeg: movement('Schrägdrücken', true, ['schraegdruecken_maschine', 'schraegbankdruecken', 'schraegbankdruecken_kh']),
  dips: movement('Dips', true, ['dips']),
  fliegende: movement('Fliegende', false, ['butterfly', 'fliegende_kabel']),
  zug_oben: movement('Ziehen von oben', true, ['latzug', 'latzug_eng', 'klimmzuege']),
  rudern: movement('Rudern', true, ['rudern_kabel', 'rudern_maschine', 'rudern_langhantel', 'rudern_kh']),
  ueberzuege: movement('Überzüge', false, ['ueberzuege_kabel']),
  rueckenstrecken: movement('Rückenstrecken', false, ['rueckenstrecker']),
  hueftbeuge: movement('Kreuzheben', true, ['kreuzheben', 'rumaenisches_kreuzheben']),
  druecken_kopf: movement('Schulterdrücken', true, ['schulterdruecken_kh', 'schulterdruecken_maschine', 'schulterdruecken_langhantel']),
  seitheben: movement('Seitheben', false, ['seitheben', 'seitheben_kabel']),
  reverse: movement('Hintere Schulter', false, ['butterfly_reverse', 'face_pulls']),
  shrugs: movement('Schulterheben', false, ['shrugs']),
  curls: movement('Bizepscurls', false, ['curls_kh', 'curls_sz', 'curls_kabel']),
  hammercurls: movement('Hammercurls', false, ['hammercurls']),
  trizeps_unten: movement('Trizepsdrücken', false, ['trizepsdruecken']),
  trizeps_oben: movement('Trizepsstrecken', false, ['trizeps_ueberkopf', 'french_press']),
  kniebeuge: movement('Kniebeuge und Beinpresse', true, ['beinpresse', 'kniebeuge', 'hackenschmidt']),
  einbeinig: movement('Einbeinige Kniebeuge', true, ['bulgarian_split_squat', 'ausfallschritte']),
  hueftstrecken: movement('Hüftstrecken', true, ['hip_thrust']),
  beinstrecken: movement('Beinstrecken', false, ['beinstrecker']),
  beinbeugen: movement('Beinbeugen', false, ['beinbeuger']),
  beine_zu: movement('Beine zusammendrücken', false, ['adduktoren']),
  beine_auf: movement('Beine auseinanderdrücken', false, ['abduktoren']),
  wadenheben: movement('Wadenheben', false, ['wadenheben_stehend', 'wadenheben_sitzend']),
  crunch: movement('Crunches', false, ['crunch_kabel', 'crunch_maschine']),
  beinheben: movement('Beinheben', false, ['beinheben']),
};

const movementOfExercise = new Map(Object.entries(MOVEMENTS).flatMap(([id, m]) => m.ids.map((e) => [e, id])));

// Eigene Übungen haben keine Bewegungsart. Sie gelten nur dann als gleich, wenn es dieselbe Übung ist.
export const movementOf = (exerciseId) => movementOfExercise.get(exerciseId) ?? exerciseId;
export const isCompound = (exerciseId) => MOVEMENTS[movementOf(exerciseId)]?.compound ?? false;
