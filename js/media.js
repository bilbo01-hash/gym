// Animation, Anleitung und Tipps zu den mitgelieferten Übungen, zugeordnet über die festen Übungs-IDs.
// Steht nur im Programm, nicht in der Datenbank: Trainingsdaten bleiben davon unberührt.
//
// Animationen: free-exercise-3d (CC0 1.0). Neue Clips auch in CLIPS in sw.js eintragen.
// Texte: Exercise data by RepDB (https://repdb.co), sprachlich geglättet. Nur zur Nutzung in dieser App,
// nicht frei weiterverwendbar (RepDB Free Tier License v1.0, siehe README).

const MEDIA = {
  brustpresse: {
    clip: 'machine-chest-press',
    steps: [
      'Setze dich in die Maschine, der Rücken liegt flach am Polster an.',
      'Fasse die Griffe auf Brusthöhe.',
      'Drücke die Griffe nach vorne, bis die Arme vollständig gestreckt sind.',
      'Kehre langsam in die Ausgangsposition zurück und wiederhole.',
    ],
    tips: [
      'Stelle den Sitz so ein, dass die Griffe auf Brusthöhe liegen.',
      'Halte Schultern und Rücken während der gesamten Bewegung am Polster.',
      'Atme beim Drücken aus und beim Zurückführen ein.',
    ],
  },
  latzug: {
    clip: 'wide-grip-lat-pulldown',
    steps: [
      'Setze dich an das Latzuggerät und fixiere die Oberschenkel unter den Polstern.',
      'Fasse die breite Stange im Obergriff.',
      'Ziehe die Stange zum oberen Teil der Brust und spanne den Latissimus an.',
      'Führe die Stange langsam in die Ausgangsposition zurück und wiederhole.',
    ],
    tips: [
      'Leite den Zug über die Ellbogen ein, nicht über die Hände.',
      'Lehne den Oberkörper nur leicht zurück und vermeide jeden Schwung.',
      'Strecke die Arme oben vollständig, ohne die Spannung in den Schultern zu verlieren.',
    ],
  },
  schulterdruecken_kh: {
    clip: 'seated-dumbbell-shoulder-press',
    steps: [
      'Setze dich hin und halte die Kurzhanteln auf Schulterhöhe, die Handflächen zeigen nach vorne.',
      'Drücke beide Kurzhanteln über den Kopf, bis die Arme vollständig gestreckt sind.',
      'Spanne den Rumpf an und vermeide ein Hohlkreuz.',
      'Senke die Kurzhanteln kontrolliert zurück auf Schulterhöhe und wiederhole.',
      'Lass die Kurzhanteln dabei nicht hinter den Kopf wandern.',
    ],
    tips: [
      'Halte die Unterarme senkrecht unter den Hanteln.',
      'Drücke beide Seiten gleichmäßig hoch, ohne dass eine Hantel vorauseilt.',
      'Nutze keinen Schwung aus den Beinen, drücke nur aus den Schultern.',
    ],
  },
  rudern_kabel: {
    clip: 'seated-cable-row',
    steps: [
      'Setze dich an den Kabelzug und stelle die Füße auf die Fußstützen.',
      'Fasse den Griff und sitze aufrecht, leicht nach vorne geneigt.',
      'Führe die Ellbogen nach hinten und ziehe den Griff zum unteren Bauch.',
      'Ziehe die Schulterblätter am Ende des Zugs zusammen.',
      'Strecke die Arme kontrolliert zurück in die Ausgangsposition und wiederhole.',
    ],
    tips: [
      'Halte den Oberkörper aufrecht und schwinge möglichst wenig.',
      'Führe die Ellbogen gerade nach hinten, nicht zur Seite.',
      'Spanne die Muskeln zwischen den Schulterblättern am Ende des Zugs an.',
    ],
  },
  curls_kh: {
    clip: 'dumbbell-biceps-curl',
    steps: [
      'Stelle dich hin und halte die Kurzhanteln seitlich am Körper, die Handflächen zeigen nach vorne.',
      'Beuge die Arme und führe die Gewichte zu den Schultern.',
      'Spanne oben kurz an, senke dann kontrolliert ab und wiederhole.',
    ],
    tips: [
      'Halte die Ellbogen nah am Körper.',
      'Hole mit den Gewichten keinen Schwung.',
    ],
  },
};

export const mediaIds = () => Object.keys(MEDIA);

// Liefert undefined, solange es zu einer Übung nichts gibt. Eigene Übungen haben nie eine Animation.
export function mediaFor(exerciseId) {
  if (!Object.hasOwn(MEDIA, exerciseId)) return undefined;
  const { clip, steps, tips } = MEDIA[exerciseId];
  return { video: `media/${clip}.mp4`, poster: `media/${clip}.webp`, steps, tips };
}
