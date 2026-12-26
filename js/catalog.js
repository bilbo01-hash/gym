// Mitgelieferte Übungen und Beispielplan.
// Die IDs sind dauerhaft: Trainingsdaten verweisen darauf. Niemals ändern oder wiederverwenden.

export const MUSCLES = {
  brust: { name: 'Brust', group: 'Brust' },
  lat: { name: 'Latissimus', group: 'Rücken' },
  ruecken_oben: { name: 'Oberer Rücken', group: 'Rücken' },
  ruecken_unten: { name: 'Unterer Rücken', group: 'Rücken' },
  schulter_vorn: { name: 'Vordere Schulter', group: 'Schultern' },
  schulter_seite: { name: 'Seitliche Schulter', group: 'Schultern' },
  schulter_hinten: { name: 'Hintere Schulter', group: 'Schultern' },
  bizeps: { name: 'Bizeps', group: 'Arme' },
  trizeps: { name: 'Trizeps', group: 'Arme' },
  unterarme: { name: 'Unterarme', group: 'Arme' },
  quadrizeps: { name: 'Vorderer Oberschenkel', group: 'Beine' },
  beinbeuger: { name: 'Hinterer Oberschenkel', group: 'Beine' },
  gesaess: { name: 'Gesäß', group: 'Beine' },
  adduktoren: { name: 'Innenseite Oberschenkel', group: 'Beine' },
  abduktoren: { name: 'Außenseite Hüfte', group: 'Beine' },
  waden: { name: 'Waden', group: 'Beine' },
  bauch: { name: 'Bauch', group: 'Bauch' },
};

export const GROUPS = [...new Set(Object.values(MUSCLES).map((m) => m.group))];

export const EQUIPMENT = {
  maschine: 'Maschine',
  kabel: 'Kabelzug',
  langhantel: 'Langhantel',
  kurzhantel: 'Kurzhanteln',
  koerper: 'Körpergewicht',
  sonstiges: 'Sonstiges',
};

// Erhöhen, wenn unten Übungen dazukommen. Neue Übungen werden ergänzt, bestehende nie überschrieben.
export const CATALOG_VERSION = 1;

const ex = (id, name, equipment, primary, secondary = [], extra = {}) => ({
  id, name, equipment, primary, secondary,
  type: equipment === 'koerper' ? 'bodyweight' : 'weight',
  step: equipment === 'kurzhantel' ? 2 : 2.5,
  custom: false, archived: false, ...extra,
});

export const CATALOG = [
  ex('brustpresse', 'Brustpresse', 'maschine', ['brust'], ['trizeps', 'schulter_vorn']),
  ex('schraegdruecken_maschine', 'Schrägdrücken an der Maschine', 'maschine', ['brust'], ['schulter_vorn', 'trizeps']),
  ex('bankdruecken', 'Bankdrücken', 'langhantel', ['brust'], ['trizeps', 'schulter_vorn']),
  ex('schraegbankdruecken', 'Schrägbankdrücken', 'langhantel', ['brust'], ['schulter_vorn', 'trizeps']),
  ex('bankdruecken_kh', 'Bankdrücken mit Kurzhanteln', 'kurzhantel', ['brust'], ['trizeps', 'schulter_vorn']),
  ex('schraegbankdruecken_kh', 'Schrägbankdrücken mit Kurzhanteln', 'kurzhantel', ['brust'], ['schulter_vorn', 'trizeps']),
  ex('butterfly', 'Butterfly', 'maschine', ['brust'], ['schulter_vorn']),
  ex('fliegende_kabel', 'Fliegende am Kabel', 'kabel', ['brust'], ['schulter_vorn']),
  ex('dips', 'Dips', 'koerper', ['brust', 'trizeps'], ['schulter_vorn']),
  ex('liegestuetze', 'Liegestütze', 'koerper', ['brust'], ['trizeps', 'schulter_vorn', 'bauch']),

  ex('latzug', 'Latzug', 'kabel', ['lat'], ['bizeps', 'ruecken_oben', 'schulter_hinten']),
  ex('latzug_eng', 'Latzug eng', 'kabel', ['lat'], ['bizeps', 'ruecken_oben']),
  ex('klimmzuege', 'Klimmzüge', 'koerper', ['lat'], ['bizeps', 'ruecken_oben', 'schulter_hinten']),
  ex('rudern_kabel', 'Rudern am Kabel', 'kabel', ['ruecken_oben', 'lat'], ['bizeps', 'schulter_hinten']),
  ex('rudern_maschine', 'Rudern an der Maschine', 'maschine', ['ruecken_oben', 'lat'], ['bizeps', 'schulter_hinten']),
  ex('rudern_langhantel', 'Rudern mit Langhantel', 'langhantel', ['ruecken_oben', 'lat'], ['bizeps', 'schulter_hinten', 'ruecken_unten']),
  ex('rudern_kh', 'Einarmiges Rudern', 'kurzhantel', ['lat', 'ruecken_oben'], ['bizeps', 'schulter_hinten']),
  ex('ueberzuege_kabel', 'Überzüge am Kabel', 'kabel', ['lat'], ['trizeps', 'schulter_hinten']),
  ex('rueckenstrecker', 'Rückenstrecker', 'koerper', ['ruecken_unten'], ['gesaess', 'beinbeuger']),
  ex('kreuzheben', 'Kreuzheben', 'langhantel', ['gesaess', 'beinbeuger', 'ruecken_unten'], ['quadrizeps', 'ruecken_oben', 'unterarme']),

  ex('schulterdruecken_kh', 'Schulterdrücken mit Kurzhanteln', 'kurzhantel', ['schulter_vorn', 'schulter_seite'], ['trizeps']),
  ex('schulterdruecken_maschine', 'Schulterdrücken an der Maschine', 'maschine', ['schulter_vorn', 'schulter_seite'], ['trizeps']),
  ex('schulterdruecken_langhantel', 'Schulterdrücken mit Langhantel', 'langhantel', ['schulter_vorn'], ['schulter_seite', 'trizeps']),
  ex('seitheben', 'Seitheben mit Kurzhanteln', 'kurzhantel', ['schulter_seite'], [], { step: 1 }),
  ex('seitheben_kabel', 'Seitheben am Kabel', 'kabel', ['schulter_seite'], ['schulter_vorn', 'ruecken_oben'], { step: 1.25 }),
  ex('butterfly_reverse', 'Butterfly Reverse', 'maschine', ['schulter_hinten'], ['ruecken_oben']),
  ex('face_pulls', 'Face Pulls', 'kabel', ['schulter_hinten', 'ruecken_oben'], []),
  ex('shrugs', 'Schulterheben (Shrugs)', 'kurzhantel', ['ruecken_oben'], ['unterarme']),

  ex('curls_kh', 'Bizepscurls mit Kurzhanteln', 'kurzhantel', ['bizeps'], ['unterarme'], { step: 1 }),
  ex('curls_sz', 'Bizepscurls mit SZ-Stange', 'langhantel', ['bizeps'], ['unterarme']),
  ex('curls_kabel', 'Bizepscurls am Kabel', 'kabel', ['bizeps'], ['unterarme']),
  ex('hammercurls', 'Hammercurls', 'kurzhantel', ['bizeps', 'unterarme'], [], { step: 1 }),
  ex('trizepsdruecken', 'Trizepsdrücken am Kabel', 'kabel', ['trizeps'], []),
  ex('trizeps_ueberkopf', 'Trizepsstrecken über Kopf', 'kabel', ['trizeps'], []),
  ex('french_press', 'French Press', 'langhantel', ['trizeps'], []),

  ex('beinpresse', 'Beinpresse', 'maschine', ['quadrizeps', 'gesaess'], ['beinbeuger', 'adduktoren'], { step: 5 }),
  ex('kniebeuge', 'Kniebeuge', 'langhantel', ['quadrizeps', 'gesaess'], ['beinbeuger', 'adduktoren', 'ruecken_unten']),
  ex('hackenschmidt', 'Hackenschmidt-Kniebeuge', 'maschine', ['quadrizeps', 'gesaess'], ['beinbeuger', 'adduktoren'], { step: 5 }),
  ex('bulgarian_split_squat', 'Bulgarische Kniebeuge', 'kurzhantel', ['quadrizeps', 'gesaess'], ['beinbeuger', 'adduktoren']),
  ex('ausfallschritte', 'Ausfallschritte', 'kurzhantel', ['quadrizeps', 'gesaess'], ['adduktoren', 'beinbeuger']),
  ex('rumaenisches_kreuzheben', 'Rumänisches Kreuzheben', 'langhantel', ['beinbeuger', 'gesaess'], ['ruecken_unten', 'unterarme']),
  ex('beinstrecker', 'Beinstrecker', 'maschine', ['quadrizeps'], []),
  ex('beinbeuger', 'Beinbeuger', 'maschine', ['beinbeuger'], ['waden']),
  ex('hip_thrust', 'Hip Thrust', 'langhantel', ['gesaess'], ['beinbeuger']),
  ex('adduktoren', 'Adduktorenmaschine', 'maschine', ['adduktoren'], []),
  ex('abduktoren', 'Abduktorenmaschine', 'maschine', ['abduktoren'], ['gesaess']),
  ex('wadenheben_stehend', 'Wadenheben stehend', 'maschine', ['waden'], []),
  ex('wadenheben_sitzend', 'Wadenheben sitzend', 'maschine', ['waden'], []),

  ex('crunch_kabel', 'Crunches am Kabel', 'kabel', ['bauch'], []),
  ex('crunch_maschine', 'Bauchmaschine', 'maschine', ['bauch'], []),
  ex('beinheben', 'Beinheben', 'koerper', ['bauch'], []),
];

const LONG = 180;
const SHORT = 120;
const item = (id, exerciseId, restSec) => ({ id, exerciseId, sets: 4, repMin: 6, repMax: 8, restSec });

export const samplePlan = () => ({
  id: 'beispielplan',
  name: '3-Tage-Plan',
  active: true,
  sessionsPerWeek: 3,
  days: [
    { id: 'bp-ok-a', name: 'Oberkörper A', items: [
      item('bp-a1', 'brustpresse', LONG),
      item('bp-a2', 'latzug', LONG),
      item('bp-a3', 'schulterdruecken_kh', LONG),
      item('bp-a4', 'rudern_kabel', LONG),
      item('bp-a5', 'curls_kh', SHORT),
    ] },
    { id: 'bp-beine', name: 'Beine', items: [
      item('bp-b1', 'beinpresse', LONG),
      item('bp-b2', 'rumaenisches_kreuzheben', LONG),
      item('bp-b3', 'beinstrecker', SHORT),
      item('bp-b4', 'beinbeuger', SHORT),
      item('bp-b5', 'wadenheben_stehend', SHORT),
    ] },
    { id: 'bp-ok-b', name: 'Oberkörper B', items: [
      item('bp-c1', 'rudern_maschine', LONG),
      item('bp-c2', 'schraegdruecken_maschine', LONG),
      item('bp-c3', 'latzug_eng', LONG),
      item('bp-c4', 'seitheben', SHORT),
      item('bp-c5', 'trizepsdruecken', SHORT),
    ] },
  ],
});
