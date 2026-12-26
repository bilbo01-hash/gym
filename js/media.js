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
  schraegdruecken_maschine: {
    clip: 'lever-incline-chest-press',
    steps: [
      'Stelle den Sitz so ein, dass die Griffe auf Höhe der oberen Brust liegen.',
      'Setze dich hin, lehne den Rücken ans schräge Polster und stelle die Füße fest auf den Boden.',
      'Fasse die Griffe und drücke sie schräg nach oben, bis die Arme fast gestreckt sind.',
      'Senke die Griffe kontrolliert zurück auf Brusthöhe und wiederhole.',
    ],
    tips: [
      'Halte Schultern und Rücken am Polster und ziehe die Schultern nicht zu den Ohren.',
      'Halte die Handgelenke gerade über den Unterarmen.',
      'Atme beim Drücken aus und beim Absenken ein.',
    ],
  },
  bankdruecken: {
    clip: 'barbell-bench-press',
    steps: [
      'Lege dich flach auf eine Bank, die Augen sind unter der Stange.',
      'Fasse die Stange etwas breiter als schulterbreit.',
      'Nimm die Stange aus der Ablage und senke sie zur Brustmitte.',
      'Drücke die Stange zurück, bis die Arme vollständig gestreckt sind, und wiederhole.',
    ],
    tips: [
      'Halte die Füße flach auf dem Boden.',
      'Behalte eine leichte Wölbung im unteren Rücken.',
      'Drücke für mehr Stabilität auch die Beine in den Boden.',
    ],
  },
  schraegbankdruecken: {
    clip: 'incline-barbell-bench-press',
    steps: [
      'Lege dich auf eine Schrägbank, die auf 30 bis 45 Grad eingestellt ist.',
      'Fasse die Stange etwas breiter als schulterbreit und nimm sie aus der Ablage.',
      'Senke die Stange zur oberen Brust.',
      'Drücke die Stange zurück, bis die Arme vollständig gestreckt sind, und wiederhole.',
    ],
    tips: [
      'Ziehe die Schulterblätter zusammen und halte sie fest auf der Bank.',
      'Senke die Stange kontrolliert, ohne sie auf der Brust abprallen zu lassen.',
      'Lass dich bei schweren Sätzen von jemandem absichern.',
    ],
  },
  bankdruecken_kh: {
    clip: 'dumbbell-bench-press',
    steps: [
      'Lege dich auf eine flache Bank und halte in jeder Hand eine Kurzhantel auf Brusthöhe.',
      'Drücke die Kurzhanteln nach oben, bis die Arme vollständig gestreckt sind.',
      'Senke sie langsam in die Ausgangsposition zurück und wiederhole.',
    ],
    tips: [
      'Halte die Handgelenke gerade.',
      'Spanne die Brust am höchsten Punkt an.',
    ],
  },
  schraegbankdruecken_kh: {
    clip: 'incline-dumbbell-press',
    steps: [
      'Stelle die Bank auf 30 Grad, lehne dich zurück und halte die Kurzhanteln auf Schulterhöhe.',
      'Drücke die Kurzhanteln nach oben zusammen, bis die Arme gestreckt sind.',
      'Senke sie kontrolliert zurück auf Schulterhöhe und wiederhole.',
    ],
    tips: [
      'Halte die Füße fest am Boden und den Rücken stabil an der Bank.',
      'Senke die Hanteln so weit, wie es deine Schultern schmerzfrei erlauben.',
      'Bewege beide Hanteln gleichmäßig und im selben Tempo.',
    ],
  },
  butterfly: {
    clip: 'pec-deck-fly',
    steps: [
      'Setze dich in die Butterfly-Maschine und stelle den Sitz so ein, dass die Griffe auf Brusthöhe sind.',
      'Fasse die Griffe mit leicht gebeugten Ellbogen.',
      'Führe die Griffe in einer runden Bewegung vor der Brust zusammen.',
      'Spanne die Brustmuskeln an, wenn sich die Griffe am nächsten sind.',
      'Kehre kontrolliert in die Ausgangsposition zurück und wiederhole.',
    ],
    tips: [
      'Halte die Ellbogen während der gesamten Bewegung leicht und gleichmäßig gebeugt.',
      'Konzentriere dich auf das Anspannen der Brust statt auf das Drücken mit den Armen.',
      'Lass das Gewicht auf dem Rückweg nicht aufschlagen.',
    ],
  },
  fliegende_kabel: {
    clip: 'cable-crossover',
    steps: [
      'Stelle dich zwischen zwei Kabelzüge und fasse die Griffe an den oberen Rollen.',
      'Öffne die Arme weit, die Ellbogen sind leicht gebeugt.',
      'Führe die Hände vor dem Körper zusammen, als würdest du jemanden umarmen.',
      'Kehre langsam in die Ausgangsposition zurück und wiederhole.',
    ],
    tips: [
      'Beuge die Ellbogen nicht weiter, sonst wird aus der Übung eine Drückbewegung.',
      'Spanne die Brust in der Endposition kurz bewusst an.',
      'Öffne die Arme auf dem Rückweg nur so weit, wie es deine Schultern zulassen.',
    ],
  },
  dips: {
    clip: 'chest-dip',
    steps: [
      'Fasse die parallelen Stangen und drücke dich mit gestreckten Armen in die obere Position.',
      'Lehne den Oberkörper leicht nach vorne.',
      'Beuge die Ellbogen und senke den Körper, bis die Schultern unter den Ellbogen sind.',
      'Drücke dich zurück in die Ausgangsposition und wiederhole.',
    ],
    tips: [
      'Senke dich kontrolliert ab, statt nach unten zu fallen.',
      'Halte die Schultern aktiv weg von den Ohren.',
      'Arbeite ohne Schwung aus den Beinen.',
    ],
  },
  liegestuetze: {
    clip: 'push-up',
    steps: [
      'Beginne im hohen Stütz, die Hände sind schulterbreit aufgesetzt.',
      'Senke deinen Körper, bis die Brust fast den Boden berührt.',
      'Drücke dich zurück in die Ausgangsposition und wiederhole.',
      'Halte deinen Körper die ganze Zeit in einer geraden Linie.',
    ],
    tips: [
      'Spanne Bauch und Gesäß an, damit die Hüfte nicht durchhängt.',
      'Lass die Ellbogen nicht weit nach außen wandern.',
      'Halte den Nacken gerade und schaue zum Boden.',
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
  latzug_eng: {
    clip: 'v-bar-lat-pulldown',
    steps: [
      'Befestige einen V-Griff am Kabelzug.',
      'Setze dich hin, fixiere die Oberschenkel unter den Polstern und fasse den Griff, die Handflächen zeigen zueinander.',
      'Beginne mit vollständig gestreckten Armen über dem Kopf.',
      'Führe die Ellbogen nach unten und leicht nach hinten und ziehe den Griff so zum Brustbein.',
      'Spanne unten den Latissimus an, kehre langsam und kontrolliert zurück und wiederhole.',
    ],
    tips: [
      'Der V-Griff schont die Schultern mehr als der Ober- oder Untergriff.',
      'Stelle dir vor, du ziehst die Rippen zu den Hüften. Denke an den Latissimus, nicht an die Arme.',
    ],
  },
  klimmzuege: {
    clip: 'pull-up',
    steps: [
      'Hänge dich im Obergriff an die Stange, etwas breiter als schulterbreit.',
      'Ziehe dich hoch, bis das Kinn über der Stange ist.',
      'Senke dich kontrolliert ab, bis die Arme wieder gestreckt sind, und wiederhole.',
    ],
    tips: [
      'Schwinge nicht und hole keinen Schwung aus der Hüfte.',
      'Aktiviere den Latissimus, indem du die Ellbogen nach unten ziehst.',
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
  rudern_maschine: {
    clip: 'lever-seated-row',
    steps: [
      'Stelle den Sitz so ein, dass die Griffe auf Höhe der unteren Brust sind. Setze dich mit der Brust ans Polster und stelle die Füße fest auf.',
      'Fasse die Griffe mit gestreckten Armen und entspannten Schultern.',
      'Spanne den Rumpf an und ziehe die Griffe nach hinten, indem du die Ellbogen hinter dich führst.',
      'Ziehe die Schulterblätter am Ende des Zugs zusammen, ohne die Brust vom Polster zu lösen.',
      'Halte kurz inne, strecke die Arme kontrolliert wieder nach vorne und wiederhole.',
    ],
    tips: [
      'Ziehe mit den Ellbogen statt mit den Händen. So führen Latissimus und mittlerer Rücken, und der Bizeps unterstützt nur.',
      'Halte die Brust am Polster und die Schultern unten. Hochziehen der Schultern oder Zurücklehnen verlagert die Arbeit in den oberen Trapezmuskel.',
      'Lass die Schulterblätter zu Beginn jeder Wiederholung nach vorne gleiten, damit der Rücken voll gedehnt wird.',
    ],
  },
  rudern_langhantel: {
    clip: 'bent-over-barbell-row',
    steps: [
      'Beuge die Knie leicht und neige den Oberkörper aus der Hüfte nach vorne.',
      'Fasse die Stange etwas breiter als schulterbreit.',
      'Ziehe die Stange zur unteren Brust und ziehe dabei die Schulterblätter zusammen.',
      'Senke die Stange kontrolliert und wiederhole.',
    ],
    tips: [
      'Halte den Oberkörper bei etwa 45 Grad.',
      'Bewege das Gewicht ohne Schwung.',
    ],
  },
  rudern_kh: {
    clip: 'one-arm-dumbbell-row',
    steps: [
      'Stütze ein Knie und eine Hand auf einer Bank ab.',
      'Halte in der anderen Hand eine Kurzhantel, der Arm ist gestreckt.',
      'Ziehe die Kurzhantel zur Hüfte und spanne die Muskeln am Schulterblatt an.',
      'Senke die Kurzhantel kontrolliert ab und wiederhole.',
      'Trainiere danach die andere Seite.',
    ],
    tips: [
      'Verdrehe den Oberkörper nicht, wenn du die Hantel ziehst.',
      'Führe den Ellbogen eng am Körper nach hinten.',
      'Beginne mit der schwächeren Seite und mache mit der anderen gleich viele Wiederholungen.',
    ],
  },
  ueberzuege_kabel: {
    clip: 'straight-arm-pulldown',
    steps: [
      'Stelle dich vor den Kabelzug und fasse die gerade Stange an der oberen Rolle.',
      'Drücke die Stange mit fast gestreckten Armen in einem Bogen zu den Oberschenkeln.',
      'Spanne den Latissimus am tiefsten Punkt an.',
      'Führe die Stange langsam in die Ausgangsposition zurück und wiederhole.',
    ],
    tips: [
      'Halte den Winkel im Ellbogen fest, damit kein Trizepsdrücken daraus wird.',
      'Hole keinen Schwung aus dem Oberkörper.',
      'Lass die Schultern unten, statt sie zu den Ohren zu ziehen.',
    ],
  },
  rueckenstrecker: {
    clip: 'back-extension',
    steps: [
      'Lege dich mit dem Gesicht nach unten auf die Rückenstreckerbank, die Hüfte liegt an der Polsterkante.',
      'Senke den Oberkörper in Richtung Boden.',
      'Hebe den Oberkörper wieder an, bis dein Körper gerade ist, und wiederhole.',
    ],
    tips: [
      'Führe die Bewegung kontrolliert aus.',
      'Überstrecke den Rücken oben nicht.',
    ],
  },
  kreuzheben: {
    clip: 'barbell-deadlift',
    steps: [
      'Stelle dich hüftbreit hin, die Stange ist über der Mitte der Füße.',
      'Beuge die Hüfte und fasse die Stange.',
      'Spanne den Rumpf an und hebe die Stange, indem du Hüfte und Knie streckst.',
      'Richte dich oben vollständig auf, senke die Stange kontrolliert ab und wiederhole.',
    ],
    tips: [
      'Halte die Stange nah am Körper.',
      'Halte den unteren Rücken gerade und mache ihn nicht rund.',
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
  schulterdruecken_maschine: {
    clip: 'lever-shoulder-press',
    steps: [
      'Setze dich in die Maschine, der Rücken liegt am Polster an.',
      'Fasse die Griffe auf Schulterhöhe.',
      'Drücke die Griffe nach oben, bis die Arme vollständig gestreckt sind.',
      'Senke die Griffe kontrolliert in die Ausgangsposition und wiederhole.',
    ],
    tips: [
      'Stelle den Sitz so ein, dass die Griffe auf Schulterhöhe starten.',
      'Spanne den Rumpf fest an und vermeide so ein Hohlkreuz.',
      'Ziehe die Schultern beim Drücken nicht zu den Ohren hoch.',
    ],
  },
  schulterdruecken_langhantel: {
    clip: 'seated-barbell-shoulder-press',
    steps: [
      'Stelle eine aufrechte Bank ins Rack und die Sicherheitsablagen im Sitzen auf Schulterhöhe.',
      'Setze dich mit flachem Rücken ans Polster und hebe die Stange auf die vorderen Schultern.',
      'Drücke die Stange über den Kopf, bis die Arme vollständig gestreckt sind, und schiebe den Kopf oben leicht nach vorne.',
      'Senke die Stange kontrolliert zurück auf die Schlüsselbeine und wiederhole.',
    ],
    tips: [
      'Halte die Rippen unten und das Gesäß angespannt. Lehne dich nicht nach hinten wie beim Bankdrücken.',
      'Drücke die Stange gerade nach oben, nicht nach vorne.',
    ],
  },
  seitheben: {
    clip: 'dumbbell-lateral-raise',
    steps: [
      'Stelle dich hin und halte die Kurzhanteln seitlich an den Hüften.',
      'Hebe die Kurzhanteln seitlich an, bis die Arme parallel zum Boden sind.',
      'Senke sie kontrolliert ab und wiederhole.',
    ],
    tips: [
      'Halte die Ellbogen leicht gebeugt.',
      'Führe die Bewegung mit den Ellbogen an, nicht mit den Händen.',
    ],
  },
  seitheben_kabel: {
    clip: 'cable-lateral-raise',
    steps: [
      'Stelle dich mittig zwischen zwei Kabelzüge mit den Rollen ganz unten.',
      'Fasse die Griffe über Kreuz: die linke Hand den rechten, die rechte Hand den linken. Die Kabel kreuzen sich vor deinem Körper.',
      'Halte die Ellbogen leicht gebeugt und hebe beide Arme seitlich, bis sie parallel zum Boden sind.',
      'Senke die Arme kontrolliert ab und wiederhole. Setze das Gewicht unten nicht ab, damit die Spannung bleibt.',
    ],
    tips: [
      'Führe mit den Ellbogen, nicht mit den Händen.',
      'Halte oben kurz inne und arbeite ohne Schwung.',
      'Wähle weniger Gewicht als mit Kurzhanteln, denn das Kabel hält die Spannung durchgehend.',
    ],
  },
  butterfly_reverse: {
    clip: 'reverse-machine-fly',
    steps: [
      'Stelle den Sitz so ein, dass die Griffe auf Schulterhöhe sind, und setze dich mit der Brust zum Polster.',
      'Fasse die Griffe mit nach vorne gestreckten Armen und leicht gebeugten Ellbogen.',
      'Halte die Schultern unten, weg von den Ohren, und spanne den Rumpf an.',
      'Führe die Griffe in einem weiten Bogen nach außen und hinten, bis deine Arme ungefähr auf einer Linie mit den Schultern sind.',
      'Ziehe die Schulterblätter kurz zusammen, ohne dich vom Polster wegzulehnen.',
      'Führe die Griffe langsam nach vorne zurück und wiederhole.',
    ],
    tips: [
      'Führe die Bewegung mit den Ellbogen statt mit den Händen. So arbeitet die hintere Schulter und nicht der Bizeps.',
      'Halte die Brust am Polster und den Nacken entspannt. Zurücklehnen oder Hochziehen der Schultern verlagert die Last in den oberen Trapezmuskel.',
      'Wähle ein Gewicht, das du langsam zurückführen kannst. Das trainiert die hintere Schulter besser als Schwung mit viel Gewicht.',
    ],
  },
  face_pulls: {
    clip: 'face-pull',
    steps: [
      'Befestige ein Seil an der oberen Rolle des Kabelzugs.',
      'Ziehe das Seil zu deinem Gesicht und führe die Enden auseinander.',
      'Spanne die hinteren Schultern an.',
      'Kehre kontrolliert in die Ausgangsposition zurück und wiederhole.',
    ],
    tips: [
      'Halte die Ellbogen hoch und führe sie weit nach außen.',
      'Wähle ein leichtes Gewicht und arbeite ohne Schwung.',
      'Bleibe aufrecht stehen und weiche mit dem Oberkörper nicht nach hinten aus.',
    ],
  },
  shrugs: {
    clip: 'dumbbell-shrug',
    steps: [
      'Stelle dich hin und halte die Kurzhanteln seitlich am Körper.',
      'Ziehe die Schultern gerade nach oben, so hoch wie möglich.',
      'Halte kurz, senke die Schultern dann ab und wiederhole.',
    ],
    tips: [
      'Rolle die Schultern nicht.',
      'Konzentriere dich oben auf die Anspannung im Trapezmuskel.',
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
  curls_sz: {
    clip: 'ez-bar-curl',
    steps: [
      'Stelle dich hin und fasse die abgewinkelten Stellen der SZ-Stange im Untergriff.',
      'Beuge die Arme und führe die Stange zu den Schultern, die Ellbogen bleiben fest an den Seiten.',
      'Spanne oben kurz an, senke dann kontrolliert ab und wiederhole.',
    ],
    tips: [
      'Wähle den inneren oder äußeren Griff, um den Schwerpunkt zu verändern.',
      'Halte die Handgelenke auf den abgewinkelten Stellen gerade.',
    ],
  },
  curls_kabel: {
    clip: 'cable-curl',
    steps: [
      'Stelle dich vor den Kabelzug und befestige eine gerade Stange oder eine SZ-Stange an der unteren Rolle.',
      'Fasse die Stange im Untergriff, die Ellbogen sind an den Seiten.',
      'Beuge die Arme und führe die Stange zu den Schultern.',
      'Senke sie kontrolliert ab und wiederhole.',
    ],
    tips: [
      'Lass die Ellbogen auf dem Weg nach oben nicht nach vorne wandern.',
      'Bleibe aufrecht und lehne dich nicht zurück, um nachzuhelfen.',
      'Strecke die Arme unten fast ganz, ohne die Spannung im Kabel zu verlieren.',
    ],
  },
  hammercurls: {
    clip: 'hammer-curl',
    steps: [
      'Stelle dich aufrecht hin und halte die Kurzhanteln seitlich, die Handflächen zeigen zueinander.',
      'Beuge die Arme und führe die Gewichte nach oben, die Handflächen zeigen weiter nach innen.',
      'Spanne oben kurz an, senke dann kontrolliert ab und wiederhole.',
    ],
    tips: [
      'Halte die Ellbogen fest am Körper, ohne sie vorzuschieben.',
      'Arbeite ohne Schwung aus Oberkörper oder Hüfte.',
      'Halte die Handgelenke gerade, in Verlängerung der Unterarme.',
    ],
  },
  trizepsdruecken: {
    clip: 'triceps-pushdown',
    steps: [
      'Stelle dich vor den Kabelzug mit einer geraden Stange an der oberen Rolle.',
      'Fasse die Stange und halte die Ellbogen fest an den Seiten.',
      'Drücke die Stange nach unten, bis die Arme vollständig gestreckt sind.',
      'Kehre langsam in die Ausgangsposition zurück und wiederhole.',
    ],
    tips: [
      'Halte den Oberkörper aufrecht.',
      'Bewege nur die Unterarme.',
    ],
  },
  trizeps_ueberkopf: {
    clip: 'cable-rope-overhead-triceps-extension',
    steps: [
      'Befestige ein Seil etwa auf Brusthöhe am Kabelzug und wähle ein leichtes Gewicht.',
      'Nimm das Seil in beide Hände, drehe dich vom Gerät weg und gehe einen Schritt nach vorne, bis das Kabel gespannt ist.',
      'Neige den Oberkörper leicht nach vorne. Die Ellbogen sind gebeugt, die Oberarme nah an den Ohren und die Hände hinter dem Kopf.',
      'Spanne den Rumpf an, halte die Oberarme ruhig und strecke die Ellbogen, bis die Arme schräg über dem Kopf gestreckt sind.',
      'Halte kurz inne, beuge die Ellbogen dann kontrolliert wieder und wiederhole.',
    ],
    tips: [
      'Lass die Ellbogen nach vorne zeigen und die Oberarme ruhig. Wandern sie nach außen, wird aus dem Strecken ein Drücken.',
      'Gehe so weit nach vorne, dass das Kabel gespannt bleibt, und vermeide ein Hohlkreuz.',
      'Wähle ein Gewicht, das du auch in der Dehnung kontrollieren kannst. Zu viel Gewicht zieht die Ellbogen auseinander.',
    ],
  },
  french_press: {
    clip: 'skull-crusher',
    steps: [
      'Lege dich auf eine flache Bank und halte eine Langhantel mit engem Griff über der Brust.',
      'Beuge die Ellbogen und senke die Stange zur Stirn.',
      'Strecke die Arme zurück in die Ausgangsposition und wiederhole.',
    ],
    tips: [
      'Halte die Oberarme die ganze Zeit senkrecht.',
      'Senke langsam ab, um die Ellbogen zu schonen.',
    ],
  },
  beinpresse: {
    clip: 'leg-press',
    steps: [
      'Setze dich in die Beinpresse und stelle die Füße schulterbreit auf die Plattform.',
      'Löse die Sicherung, beuge die Knie und senke die Plattform.',
      'Drücke die Plattform zurück, bis die Beine fast gestreckt sind.',
      'Drücke die Knie am höchsten Punkt nicht ganz durch und wiederhole.',
    ],
    tips: [
      'Halte den unteren Rücken am Polster, statt ihn unten abzurollen.',
      'Bewege die Knie in einer Linie mit den Fußspitzen.',
      'Drücke gleichmäßig über die ganze Fußsohle, vor allem über die Fersen.',
    ],
  },
  kniebeuge: {
    clip: 'barbell-back-squat',
    steps: [
      'Lege die Stange auf dem oberen Trapezmuskel ab.',
      'Hebe die Stange aus der Ablage und tritt zurück, die Füße stehen schulterbreit.',
      'Spanne den Rumpf an und gehe in die Knie, bis die Oberschenkel parallel zum Boden sind.',
      'Drücke dich über die Fersen zurück in den Stand und wiederhole.',
    ],
    tips: [
      'Halte die Brust während der gesamten Bewegung oben.',
      'Drücke die Knie nach außen, in einer Linie mit den Zehen.',
    ],
  },
  hackenschmidt: {
    clip: 'hack-squat',
    steps: [
      'Belade die Maschine und stelle dich hinein, Rücken und Schultern liegen am Polster an.',
      'Stelle die Füße schulterbreit auf die Plattform, die Zehen zeigen leicht nach außen.',
      'Löse die Sicherung, beuge Knie und Hüfte und senke den Schlitten.',
      'Gehe so tief, dass die Oberschenkel mindestens parallel zur Plattform sind.',
      'Drücke dich über die Fersen nach oben, bis die Beine gestreckt sind, und wiederhole.',
      'Raste die Sicherung nach der letzten Wiederholung wieder ein.',
    ],
    tips: [
      'Drücke den unteren Rücken während der gesamten Bewegung gegen das Polster.',
      'Stehen die Füße höher auf der Plattform, arbeiten Gesäß und hintere Oberschenkel mehr.',
      'Senke dich kontrolliert ab und federe unten nicht heraus.',
    ],
  },
  bulgarian_split_squat: {
    clip: 'dumbbell-bulgarian-split-squat',
    steps: [
      'Stelle dich vor eine Bank und lege einen Fuß hinter dir auf der Bank ab.',
      'Halte die Kurzhanteln seitlich am Körper.',
      'Senke den Körper, bis der vordere Oberschenkel parallel zum Boden ist.',
      'Drücke dich über die Ferse des vorderen Fußes nach oben und wiederhole.',
      'Trainiere danach die andere Seite.',
    ],
    tips: [
      'Wähle den Abstand zur Bank so, dass du stabil stehst.',
      'Lass das vordere Knie nicht nach innen kippen.',
      'Beginne mit dem schwächeren Bein und mache mit dem anderen gleich viele Wiederholungen.',
    ],
  },
  ausfallschritte: {
    clip: 'dumbbell-forward-lunge',
    steps: [
      'Stelle dich hin und halte die Kurzhanteln seitlich am Körper.',
      'Tritt mit einem Fuß nach vorne und senke das hintere Knie in Richtung Boden.',
      'Drücke dich mit dem vorderen Fuß ab und kehre in den Stand zurück.',
      'Wechsle das Bein und wiederhole.',
    ],
    tips: [
      'Halte den Oberkörper aufrecht.',
      'Halte das vordere Knie in einer Linie mit den Zehen.',
    ],
  },
  rumaenisches_kreuzheben: {
    clip: 'barbell-romanian-deadlift',
    steps: [
      'Stelle dich hin und halte die Langhantel im Obergriff auf Hüfthöhe.',
      'Schiebe die Hüfte nach hinten und beuge dich vor, die Beine bleiben fast gestreckt.',
      'Senke die Stange an den Beinen entlang, bis du eine Dehnung in den hinteren Oberschenkeln spürst.',
      'Schiebe die Hüfte nach vorne, richte dich wieder auf und wiederhole.',
    ],
    tips: [
      'Halte den unteren Rücken gerade und mache ihn nicht rund.',
      'Halte den Kniewinkel über die gesamte Bewegung gleich.',
      'Strecke die Hüfte am Ende vollständig, ohne ins Hohlkreuz zu fallen.',
    ],
  },
  beinstrecker: {
    clip: 'leg-extension',
    steps: [
      'Setze dich in die Maschine, die Fußknöchel sind hinter der Rolle.',
      'Strecke die Beine, bis sie gerade sind.',
      'Spanne die vorderen Oberschenkel am höchsten Punkt an.',
      'Senke die Beine kontrolliert ab und wiederhole.',
    ],
    tips: [
      'Stelle den Sitz so ein, dass deine Knie auf Höhe des Drehpunkts der Maschine sind.',
      'Halte den Rücken fest an der Lehne, ohne die Hüfte anzuheben.',
      'Arbeite ohne Schwung und lass das Gewicht nicht aufschlagen.',
    ],
  },
  beinbeuger: {
    clip: 'lying-leg-curl',
    steps: [
      'Lege dich bäuchlings auf die Maschine, die Fußknöchel sind unter der Rolle.',
      'Beuge die Knie und führe die Fersen in Richtung Gesäß.',
      'Spanne die hinteren Oberschenkel am höchsten Punkt an.',
      'Senke die Beine kontrolliert ab und wiederhole.',
    ],
    tips: [
      'Drücke die Hüfte während der gesamten Bewegung fest ins Polster.',
      'Spanne den Bauch leicht an und vermeide so ein Hohlkreuz.',
      'Setze das Gewicht zwischen den Wiederholungen nicht ab, damit die Spannung bleibt.',
    ],
  },
  hip_thrust: {
    clip: 'barbell-hip-thrust',
    steps: [
      'Setze dich auf den Boden und lehne den Oberkörper an eine Bank, die Langhantel liegt auf der Hüfte.',
      'Drücke die Hüfte nach oben, bis die Oberschenkel parallel zum Boden sind.',
      'Spanne oben das Gesäß an.',
      'Senke die Hüfte kontrolliert wieder ab und wiederhole.',
    ],
    tips: [
      'Halte das Kinn leicht angezogen und den Blick nach vorne gerichtet.',
      'Drücke kraftvoll über die Fersen statt über die Zehen.',
      'Strecke die Hüfte vollständig, ohne den unteren Rücken zu überstrecken.',
    ],
  },
  adduktoren: {
    clip: 'hip-adduction-machine',
    steps: [
      'Setze dich in die Maschine, der Rücken liegt fest am Polster an.',
      'Lege die Beine an die Polster und stelle die Maschine so ein, dass du eine angenehme Dehnung spürst.',
      'Drücke die Beine zusammen, bis sich die Polster in der Mitte treffen.',
      'Halte die Spannung dort kurz.',
      'Öffne die Beine kontrolliert bis in die Ausgangsposition und wiederhole.',
    ],
    tips: [
      'Wähle eine Startbreite, die dehnt, ohne die Leiste zu überlasten.',
      'Bewege dich über den ganzen Weg gleichmäßig und kontrolliert.',
      'Lass das Gewicht beim Öffnen der Beine nicht aufschlagen.',
    ],
  },
  abduktoren: {
    clip: 'hip-abduction-machine',
    steps: [
      'Setze dich in die Maschine, die Polster liegen außen an den Oberschenkeln.',
      'Drücke die Beine gegen den Widerstand auseinander.',
      'Halte am weitesten Punkt kurz inne.',
      'Kehre kontrolliert in die Ausgangsposition zurück und wiederhole.',
    ],
    tips: [
      'Sitze aufrecht und halte den Oberkörper während des Satzes ruhig.',
      'Öffne die Beine kontrolliert, ohne Schwung zu holen.',
      'Setze das Gewicht zwischen den Wiederholungen nicht ab, damit die Spannung bleibt.',
    ],
  },
  wadenheben_stehend: {
    clip: 'standing-calf-raise-machine',
    steps: [
      'Stelle dich in die Maschine, die Fußballen stehen auf der Plattform.',
      'Bringe die Schultern fest unter die Polster.',
      'Senke die Fersen unter die Plattform, bis die Waden voll gedehnt sind.',
      'Drücke dich über die Fußballen auf die Zehenspitzen.',
      'Spanne die Waden am höchsten Punkt an, senke dich kontrolliert ab und wiederhole.',
    ],
    tips: [
      'Federe unten nicht nach, sondern halte die Dehnung kurz.',
      'Halte die Knie gestreckt, ohne sie hart durchzudrücken.',
      'Verteile den Druck gleichmäßig auf die Fußballen beider Füße.',
    ],
  },
  wadenheben_sitzend: {
    clip: 'seated-calf-raise',
    steps: [
      'Setze dich an die Maschine, die Polster liegen auf den Oberschenkeln.',
      'Senke die Fersen so weit wie möglich.',
      'Hebe die Fersen an, bis du auf den Zehenspitzen stehst.',
      'Senke sie kontrolliert ab und wiederhole.',
    ],
    tips: [
      'Durch die gebeugten Knie arbeitet vor allem der tiefer liegende Wadenmuskel (Soleus).',
      'Nutze den vollen Bewegungsumfang.',
    ],
  },
  crunch_kabel: {
    clip: 'kneeling-cable-crunch',
    steps: [
      'Knie dich vor den Kabelzug mit einem Seil an der oberen Rolle.',
      'Halte das Seil mit gebeugten Ellbogen nah an der Stirn.',
      'Runde den Rücken und führe die Ellbogen zu den Oberschenkeln.',
      'Spanne unten die Bauchmuskeln kräftig an.',
      'Kehre in die Ausgangsposition zurück und wiederhole.',
    ],
    tips: [
      'Runde den oberen Rücken bewusst ein, statt nur in der Hüfte abzuknicken.',
      'Halte die Arme ruhig, statt mit ihnen zu ziehen.',
      'Atme beim Einrollen vollständig aus, um die Spannung zu erhöhen.',
    ],
  },
  crunch_maschine: {
    clip: 'ab-crunch-machine',
    steps: [
      'Setze dich in die Maschine und hake die Füße hinter den Rollen ein.',
      'Fasse die Griffe über den Schultern.',
      'Spanne die Bauchmuskeln an und beuge den Oberkörper nach vorne unten.',
      'Halte die Spannung am tiefsten Punkt kurz.',
      'Kehre kontrolliert in die Ausgangsposition zurück und wiederhole.',
    ],
    tips: [
      'Leite die Bewegung mit den Bauchmuskeln ein, nicht mit den Armen.',
      'Atme aus, während du dich nach vorne beugst.',
      'Wippe nicht mit dem Körper und hole keinen Schwung.',
    ],
  },
  beinheben: {
    clip: 'hanging-leg-raise',
    steps: [
      'Hänge dich im Obergriff an eine Klimmzugstange.',
      'Hebe die Beine vor dir an, bis sie parallel zum Boden sind.',
      'Halte kurz, senke sie dann kontrolliert ab und wiederhole.',
      'Vermeide dabei jedes Schwingen.',
    ],
    tips: [
      'Kippe das Becken oben leicht nach hinten, dann arbeiten die Bauchmuskeln stärker.',
      'Senke die Beine langsam ab, statt sie fallen zu lassen.',
      'Beuge die Knie, wenn gestreckte Beine noch zu schwer sind.',
    ],
  },
};

export const mediaIds = () => Object.keys(MEDIA);

// Liefert undefined, solange es zu einer Übung nichts gibt. Eigene Übungen haben nie eine Animation.
export function mediaFor(exerciseId) {
  if (!Object.hasOwn(MEDIA, exerciseId)) return undefined;
  const { clip, steps, tips } = MEDIA[exerciseId];
  return { video: `media/${clip}-blau.mp4`, poster: `media/${clip}-blau.webp`, thumb: `media/${clip}-blau.webp`, steps, tips };
}
