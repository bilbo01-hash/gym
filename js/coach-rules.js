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
  cost: { sets: 1, add: 3, swap: 4, remove: 6, repeated: 1, favorite: -2 },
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
  days: 3,
  equipment: ['maschine', 'kabel', 'langhantel', 'kurzhantel', 'koerper', 'sonstiges'],
  focus: ['brust', 'schulter_vorn', 'schulter_seite', 'schulter_hinten', 'bizeps', 'trizeps'],
  minor: ['bein_vorn', 'bein_hinten', 'po', 'waden'], // weniger wichtig
  excluded: ['bankdruecken', 'schraegbankdruecken', 'bankdruecken_kh', 'schraegbankdruecken_kh'], // nie vorschlagen
  uncounted: [], // eigene Übungen, die bewusst nicht mitzählen
};

// ---- Bewegungsarten ----

// Übungen mit gleicher Bewegungsart gelten als fast gleich. Weiter vorne steht, was der Coach beim Erstellen eher nimmt.
// compound: Mehrgelenksübung, kommt im Tag vor den kleinen.
const movement = (name, compound, ids) => ({ name, compound, ids });
export const MOVEMENTS = {
  druecken_flach: movement('Drücken nach vorne', true, ['brustpresse', 'bankdruecken_kh', 'bankdruecken', 'liegestuetze']),
  druecken_schraeg: movement('Schrägdrücken', true, ['schraegdruecken_maschine', 'schraegbankdruecken', 'schraegbankdruecken_kh']),
  dips: movement('Dips', true, ['dips']),
  fliegende: movement('Fliegende', false, ['butterfly', 'fliegende_kabel']),
  zug_oben: movement('Ziehen von oben', true, ['latzug', 'latzug_eng', 'klimmzuege']),
  rudern: movement('Rudern', true, ['rudern_kabel', 'rudern_maschine', 'rudern_langhantel', 'rudern_kh']),
  ueberzuege: movement('Überzüge', false, ['ueberzuege_kabel']),
  rueckenstrecken: movement('Rückenstrecken', false, ['rueckenstrecker']),
  hueftbeuge: movement('Kreuzheben', true, ['rumaenisches_kreuzheben', 'kreuzheben']),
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

// ---- Plan erstellen ----

const OBEN = ['brust', 'ruecken', 'schulter_vorn', 'schulter_seite', 'schulter_hinten', 'bizeps', 'trizeps'];
const BEINE = ['bein_vorn', 'bein_hinten', 'po', 'waden', 'bein_innen'];

// Plätze für die großen Übungen. Gibt es zur ersten Bewegungsart keine erlaubte Übung, gilt die nächste.
const FLACH = ['druecken_flach', 'druecken_schraeg', 'dips'];
const SCHRAEG = ['druecken_schraeg', 'druecken_flach', 'dips'];
const VON_OBEN = ['zug_oben', 'rudern'];
const RUDERN = ['rudern', 'zug_oben'];
const UEBER_KOPF = ['druecken_kopf'];
const KNIE = ['kniebeuge', 'einbeinig'];
const HUEFTE = ['hueftbeuge', 'hueftstrecken'];

// areas: Muskeln, die an diesem Tag Hauptmuskel sein dürfen. big: große Übungen, wichtigste zuerst.
// Bauch kommt an die Tage mit core; hat ein Gerüst keinen solchen Tag, darf er überall hin.
const day = (name, areas, big, core = false) => ({ name, areas, big, core });
const DAYS = {
  ganz_a: day('Ganzkörper A', [...OBEN, ...BEINE], [FLACH, VON_OBEN, KNIE, UEBER_KOPF], true),
  ganz_b: day('Ganzkörper B', [...OBEN, ...BEINE], [RUDERN, SCHRAEG, HUEFTE], true),
  ganz_c: day('Ganzkörper C', [...OBEN, ...BEINE], [UEBER_KOPF, VON_OBEN, KNIE], true),
  oben_a: day('Oberkörper A', OBEN, [SCHRAEG, VON_OBEN, UEBER_KOPF, RUDERN]),
  oben_b: day('Oberkörper B', OBEN, [FLACH, RUDERN]),
  beine: day('Beine', BEINE, [KNIE, HUEFTE], true),
  unten_a: day('Unterkörper A', BEINE, [KNIE, HUEFTE], true),
  unten_b: day('Unterkörper B', BEINE, [HUEFTE, KNIE], true),
  druecken: day('Drücken', ['brust', 'schulter_vorn', 'schulter_seite', 'trizeps'], [FLACH, UEBER_KOPF, SCHRAEG]),
  ziehen: day('Ziehen', ['ruecken', 'schulter_hinten', 'bizeps'], [VON_OBEN, RUDERN]),
  arme_schultern: day('Arme und Schultern', ['schulter_vorn', 'schulter_seite', 'schulter_hinten', 'bizeps', 'trizeps'], [UEBER_KOPF]),
};
const frame = (days, reason) => ({ days: days.map((id) => ({ id, ...DAYS[id] })), reason });

// Grundgerüste nach Tagen pro Woche
export const FRAMES = {
  normal: {
    2: frame(['ganz_a', 'ganz_b'], '2× Ganzkörper: Bei nur zwei Tagen kommt so jeder große Muskel zweimal pro Woche dran.'),
    3: frame(['ganz_a', 'ganz_b', 'ganz_c'], '3× Ganzkörper: So verteilen sich die Sätze jedes Muskels gleichmäßig auf die Woche.'),
    4: frame(['oben_a', 'unten_a', 'oben_b', 'unten_b'], '2× Oberkörper und 2× Unterkörper im Wechsel: Jeder Muskel ist zweimal dran und hat dazwischen Pause.'),
    5: frame(['druecken', 'ziehen', 'beine', 'oben_b', 'unten_b'], 'Drücken, Ziehen und Beine, dazu je ein Tag Ober- und Unterkörper: Jeder Muskel ist zweimal dran, ohne dass ein Tag zu viel wird.'),
  },
  legsMinor: {
    2: frame(['ganz_a', 'ganz_b'], '2× Ganzkörper mit wenig Beinen: Bei nur zwei Tagen kommt der Oberkörper so zweimal pro Woche dran.'),
    3: frame(['oben_a', 'beine', 'oben_b'], '2× Oberkörper und 1× Beine: Der Oberkörper ist zweimal dran, und der Beintag dazwischen gibt ihm Pause.'),
    4: frame(['druecken', 'beine', 'ziehen', 'arme_schultern'], 'Drücken, Beine, Ziehen und ein eigener Tag für Arme und Schultern: So bleibt viel Zeit für den Oberkörper.'),
    5: frame(['druecken', 'ziehen', 'beine', 'oben_b', 'arme_schultern'], 'Vier Tage Oberkörper und ein Beintag: So bleibt viel Zeit für den Oberkörper.'),
  },
};

export const BUILD = {
  legs: ['bein_vorn', 'bein_hinten', 'po', 'waden'],
  legsMinorFrom: 3, // so viele Beinmuskeln müssen „weniger wichtig“ sein, damit das Gerüst mit einem Beintag gilt
  minDays: 2,
  maxDays: 5,
  maxExercises: 9, // mehr Übungen an einem Tag plant der Coach nie, auch wenn noch Zeit wäre
  bigShare: 2 / 3, // höchstens dieser Anteil der Plätze geht vorab an große Übungen
  fewExercises: 3, // weniger Übungen pro Tag gelten als zu wenig Zeit
  // Punkte, mit denen Entwürfe verglichen werden. Dazu kommen Abzüge für Probleme wie „zu viel“ aus PROBLEMS.
  // goals: [Sätze, Abzug bei 0 Sätzen]. Der Abzug sinkt gleichmäßig, bis die Sätze erreicht sind.
  goals: {
    focus: [[LIMITS.weekGood, 60]],
    normal: [[LIMITS.weekLow, 40], [LIMITS.weekGood, 15]],
    minor: [[LIMITS.weekLow, 6]],
  },
  usefulSets: 14, // bis hierhin zählt jeder weitere Satz als Gewinn
  value: { focus: 6, normal: 3, minor: 1.5 },
  favorite: 8,
  repeated: 6, // dieselbe Übung noch einmal in der Woche
  sameMovement: 2, // dieselbe Bewegungsart an einem anderen Tag
  missingSet: 2, // je Satz weniger als gewünscht
  // Lassen sich nur schwer leichter machen oder brauchen viel Übung. Der Coach nimmt sie seltener, außer als Favorit.
  demanding: ['dips', 'klimmzuege', 'liegestuetze', 'kreuzheben'],
  demandingCost: 10,
  shortDay: 15, // Abzug für einen leeren Tag, bis zur gewünschten Mindestdauer sinkt er auf 0
  retries: 3, // so oft geht der Coach einen fertigen Entwurf noch einmal durch
  // Kompromisse, die der Coach durchrechnet, wenn die Wünsche nicht zusammenpassen
  shorterRests: [120, 90],
  extraMinutes: [15, 30],
  fewerSets: 3,
  compromises: 2, // so viele davon zeigen
};
