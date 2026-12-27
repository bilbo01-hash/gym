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
  cost: { sets: 1, add: 3, swap: 4, remove: 6, repeated: 1, lessCommon: 1.5, favorite: -2 },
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
  druecken_flach: movement('Drücken nach vorne', true, ['brustpresse', 'bankdruecken_kh', 'bankdruecken', 'liegestuetze',
    'negativ_bankdruecken', 'bankdruecken_breit', 'bankdruecken_multipresse', 'negativ_bankdruecken_kh', 'bankdruecken_kh_neutral', 'brustpresse_scheiben', 'brustdruecken_kabel', 'liegestuetze_erhoeht', 'liegestuetze_fuesse_erhoeht', 'liegestuetze_breit']),
  druecken_schraeg: movement('Schrägdrücken', true, ['schraegdruecken_maschine', 'schraegbankdruecken', 'schraegbankdruecken_kh',
    'schraegbankdruecken_multipresse', 'schraegbankdruecken_kh_neutral']),
  dips: movement('Dips', true, ['dips',
    'dips_trizeps', 'dips_bank']),
  fliegende: movement('Fliegende', false, ['butterfly', 'fliegende_kabel',
    'fliegende_kh', 'fliegende_schraeg_kh', 'fliegende_negativ_kh', 'fliegende_kabel_unten']),
  zug_oben: movement('Ziehen von oben', true, ['latzug', 'latzug_eng', 'klimmzuege',
    'latzug_eng_stange', 'latzug_untergriff', 'klimmzuege_untergriff', 'klimmzuege_v_griff', 'klimmzuege_band']),
  rudern: movement('Rudern', true, ['rudern_kabel', 'rudern_maschine', 'rudern_langhantel', 'rudern_kh',
    'rudern_umgekehrt', 'rudern_kh_vorgebeugt', 'rudern_kh_schraegbank', 'rudern_langhantel_untergriff', 'rudern_multipresse', 'rudern_t_bar', 'rudern_t_bar_polster', 'rudern_hoch_maschine']),
  ueberzuege: movement('Überzüge', false, ['ueberzuege_kabel',
    'ueberzuege_langhantel', 'ueberzuege_kh']),
  rueckenstrecken: movement('Rückenstrecken', false, ['rueckenstrecker',
    'superman']),
  hueftbeuge: movement('Kreuzheben', true, ['rumaenisches_kreuzheben', 'kreuzheben',
    'rack_pulls', 'kreuzheben_trap_bar', 'kreuzheben_kabel', 'kreuzheben_sumo', 'kreuzheben_gestreckt', 'kreuzheben_gestreckt_kh', 'kreuzheben_einbeinig', 'good_mornings', 'kettlebell_swing', 'cable_pull_through']),
  druecken_kopf: movement('Schulterdrücken', true, ['schulterdruecken_kh', 'schulterdruecken_maschine', 'schulterdruecken_langhantel',
    'schulterdruecken_langhantel_stehend', 'push_press', 'schulterdruecken_kh_stehend', 'arnold_press', 'schulterdruecken_multipresse', 'schulterdruecken_kabel', 'schulterdruecken_kettlebell']),
  seitheben: movement('Seitheben', false, ['seitheben', 'seitheben_kabel',
    'seitheben_sitzend']),
  reverse: movement('Hintere Schulter', false, ['butterfly_reverse', 'face_pulls',
    'seitheben_vorgebeugt', 'reverse_flys_schraegbank', 'reverse_flys_kabel', 'band_pull_aparts']),
  shrugs: movement('Schulterheben', false, ['shrugs',
    'shrugs_langhantel']),
  curls: movement('Bizepscurls', false, ['curls_kh', 'curls_sz', 'curls_kabel',
    'curls_langhantel', 'drag_curls', 'scottcurls', 'scottcurls_maschine', 'curls_kh_abwechselnd', 'curls_kh_sitzend', 'curls_kh_schraegbank', 'konzentrationscurls', 'zottman_curls']),
  hammercurls: movement('Hammercurls', false, ['hammercurls',
    'hammercurls_quer', 'hammercurls_schraegbank', 'hammercurls_seil']),
  trizeps_unten: movement('Trizepsdrücken', false, ['trizepsdruecken',
    'trizepsdruecken_seil', 'trizepsdruecken_untergriff', 'trizeps_kickbacks']),
  trizeps_oben: movement('Trizepsstrecken', false, ['trizeps_ueberkopf', 'french_press',
    'trizepsmaschine', 'french_press_sz', 'trizeps_ueberkopf_kh']),
  kniebeuge: movement('Kniebeuge und Beinpresse', true, ['beinpresse', 'kniebeuge', 'hackenschmidt',
    'frontkniebeuge', 'kniebeuge_box', 'kniebeuge_ueberkopf', 'kniebeuge_zercher', 'kniebeuge_multipresse', 'kniebeuge_kh', 'goblet_squat', 'sumo_kniebeuge_kh', 'kniebeuge_koerpergewicht']),
  einbeinig: movement('Einbeinige Kniebeuge', true, ['bulgarian_split_squat', 'ausfallschritte',
    'ausfallschritte_langhantel', 'ausfallschritte_gehend_langhantel', 'ausfallschritte_gehend', 'ausfallschritte_rueckwaerts', 'bulgarian_split_squat_multipresse', 'step_ups_langhantel', 'step_ups_kh']),
  hueftstrecken: movement('Hüftstrecken', true, ['hip_thrust',
    'glute_bridge_langhantel', 'glute_bridge', 'glute_bridge_einbeinig']),
  beinstrecken: movement('Beinstrecken', false, ['beinstrecker']),
  beinbeugen: movement('Beinbeugen', false, ['beinbeuger',
    'beinbeuger_sitzend']),
  beine_zu: movement('Beine zusammendrücken', false, ['adduktoren']),
  beine_auf: movement('Beine auseinanderdrücken', false, ['abduktoren']),
  wadenheben: movement('Wadenheben', false, ['wadenheben_stehend', 'wadenheben_sitzend',
    'wadenheben_beinpresse', 'wadenheben_kh']),
  crunch: movement('Crunches', false, ['crunch_kabel', 'crunch_maschine',
    'crunches', 'sit_ups', 'crunches_zehen']),
  beinheben: movement('Beinheben', false, ['beinheben',
    'reverse_crunches', 'klappmesser', 'beinheben_liegend', 'beinheben_stuetz']),
  frontheben: movement('Frontheben', false, ['frontheben_kh', 'frontheben_kh_abwechselnd', 'frontheben_kabel', 'frontheben_scheibe']),
  aufrechtes_rudern: movement('Aufrechtes Rudern', false, ['aufrechtes_rudern_langhantel', 'aufrechtes_rudern_kh']),
  reverse_curls: movement('Reverse Curls', false, ['reverse_curls']),
  tragen: movement('Tragen', true, ['farmers_walk']),
  druecken_eng: movement('Enges Drücken', true, ['bankdruecken_eng', 'bodendruecken_kh', 'liegestuetze_eng']),
  spruenge: movement('Sprünge', true, ['sprungkniebeuge', 'ausfallschritt_spruenge', 'sternspruenge', 'mountain_climbers']),
  thruster: movement('Thruster', true, ['thruster_kettlebell']),
  gesaess_kickback: movement('Kickbacks', false, ['glute_kickbacks']),
  bauch_drehen: movement('Bauch mit Drehung', false, ['fahrrad_crunches', 'crunches_diagonal', 'russian_twists', 'pallof_press', 'holzhacker_kabel']),
  bauch_seite: movement('Seitlicher Bauch', false, ['fersenberuehrungen', 'side_plank', 'seitbeugen_kh']),
  bauch_halten: movement('Rumpf stabil halten', false, ['plank', 'dead_bug', 'bauchroller']),
};

const movementOfExercise = new Map(Object.entries(MOVEMENTS).flatMap(([id, m]) => m.ids.map((e) => [e, id])));

// Eigene Übungen haben keine Bewegungsart. Sie gelten nur dann als gleich, wenn es dieselbe Übung ist.
export const movementOf = (exerciseId) => movementOfExercise.get(exerciseId) ?? exerciseId;
export const isCompound = (exerciseId) => MOVEMENTS[movementOf(exerciseId)]?.compound ?? false;

// ---- Verbreitete und seltene Übungen ----

// Was hier nicht steht, sind die Grundübungen. Sie schlägt der Coach zuerst vor.
// Verbreitete Varianten: Der Coach nimmt sie nur, wenn sie klar mehr bringen als eine Grundübung.
export const LESS_COMMON = new Set([
  'fliegende_kh', 'fliegende_schraeg_kh', 'brustpresse_scheiben', 'fliegende_kabel_unten', 'latzug_untergriff',
  'rudern_kh_schraegbank', 'rudern_t_bar', 'rudern_t_bar_polster', 'rudern_hoch_maschine', 'shrugs_langhantel',
  'schulterdruecken_kh_stehend', 'arnold_press', 'schulterdruecken_multipresse', 'frontheben_kh',
  'seitheben_sitzend', 'reverse_flys_schraegbank', 'reverse_flys_kabel', 'curls_langhantel', 'scottcurls',
  'scottcurls_maschine', 'curls_kh_sitzend', 'curls_kh_schraegbank', 'hammercurls_seil', 'trizepsdruecken_seil',
  'trizepsmaschine', 'french_press_sz', 'trizeps_ueberkopf_kh', 'frontkniebeuge', 'kniebeuge_multipresse',
  'goblet_squat', 'ausfallschritte_rueckwaerts', 'kreuzheben_gestreckt_kh', 'beinbeuger_sitzend',
  'glute_bridge_langhantel', 'wadenheben_beinpresse', 'wadenheben_kh', 'crunches', 'reverse_crunches',
  'beinheben_liegend', 'beinheben_stuetz',
]);

// Seltene Übungen, schwierige Techniken und alle zusätzlichen Arten von Bankdrücken: nur als Favorit oder von Hand.
export const ON_REQUEST = new Set([
  'negativ_bankdruecken', 'bankdruecken_breit', 'bankdruecken_multipresse', 'schraegbankdruecken_multipresse',
  'negativ_bankdruecken_kh', 'bankdruecken_kh_neutral', 'schraegbankdruecken_kh_neutral', 'fliegende_negativ_kh',
  'brustdruecken_kabel', 'liegestuetze_erhoeht', 'liegestuetze_fuesse_erhoeht', 'liegestuetze_breit',
  'latzug_eng_stange', 'klimmzuege_untergriff', 'klimmzuege_v_griff', 'klimmzuege_band', 'rudern_umgekehrt',
  'rudern_kh_vorgebeugt', 'rudern_langhantel_untergriff', 'rudern_multipresse', 'ueberzuege_langhantel',
  'ueberzuege_kh', 'rack_pulls', 'superman', 'schulterdruecken_langhantel_stehend', 'push_press',
  'schulterdruecken_kabel', 'schulterdruecken_kettlebell', 'frontheben_kh_abwechselnd', 'frontheben_kabel',
  'frontheben_scheibe', 'aufrechtes_rudern_langhantel', 'aufrechtes_rudern_kh', 'seitheben_vorgebeugt',
  'band_pull_aparts', 'drag_curls', 'reverse_curls', 'curls_kh_abwechselnd', 'konzentrationscurls', 'zottman_curls',
  'hammercurls_quer', 'hammercurls_schraegbank', 'farmers_walk', 'trizepsdruecken_untergriff', 'trizeps_kickbacks',
  'bankdruecken_eng', 'bodendruecken_kh', 'dips_trizeps', 'dips_bank', 'liegestuetze_eng', 'kniebeuge_box',
  'kniebeuge_ueberkopf', 'kniebeuge_zercher', 'kniebeuge_kh', 'sumo_kniebeuge_kh', 'kniebeuge_koerpergewicht',
  'sprungkniebeuge', 'thruster_kettlebell', 'ausfallschritte_langhantel', 'ausfallschritte_gehend_langhantel',
  'ausfallschritte_gehend', 'bulgarian_split_squat_multipresse', 'ausfallschritt_spruenge', 'step_ups_langhantel',
  'step_ups_kh', 'sternspruenge', 'kreuzheben_trap_bar', 'kreuzheben_kabel', 'kreuzheben_sumo',
  'kreuzheben_gestreckt', 'kreuzheben_einbeinig', 'good_mornings', 'kettlebell_swing', 'glute_bridge',
  'glute_bridge_einbeinig', 'glute_kickbacks', 'cable_pull_through', 'fahrrad_crunches', 'crunches_diagonal',
  'sit_ups', 'klappmesser', 'crunches_zehen', 'fersenberuehrungen', 'dead_bug', 'mountain_climbers', 'plank',
  'side_plank', 'bauchroller', 'russian_twists', 'seitbeugen_kh', 'pallof_press', 'holzhacker_kabel',
]);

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
  lessCommonCost: 2, // verbreitete Variante statt Grundübung, außer als Favorit
  shortDay: 15, // Abzug für einen leeren Tag, bis zur gewünschten Mindestdauer sinkt er auf 0
  retries: 3, // so oft geht der Coach einen fertigen Entwurf noch einmal durch
  // Kompromisse, die der Coach durchrechnet, wenn die Wünsche nicht zusammenpassen
  shorterRests: [120, 90],
  extraMinutes: [15, 30],
  fewerSets: 3,
  compromises: 2, // so viele davon zeigen
};
