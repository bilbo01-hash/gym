// Animation, Anleitung und Tipps zu den mitgelieferten Übungen, zugeordnet über die festen Übungs-IDs.
// Steht nur im Programm, nicht in der Datenbank: Trainingsdaten bleiben davon unberührt.
//
// Animationen: free-exercise-3d (CC0 1.0). Neue Clips auch in CLIPS in sw.js eintragen.
// Texte der ersten 51 Übungen: Exercise data by RepDB (https://repdb.co), sprachlich geglättet. Nur zur Nutzung in dieser App,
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

  // ---- Seit 1.12.0: Texte selbst geschrieben, nicht aus RepDB ----

  negativ_bankdruecken: {
    clip: 'decline-barbell-bench-press',
    steps: [
      'Lege dich auf die Negativbank und sichere die Beine unter den Polstern.',
      'Fasse die Stange etwas breiter als schulterbreit und nimm sie aus der Ablage.',
      'Senke sie kontrolliert zum unteren Rand der Brust.',
      'Drücke sie nach oben, bis die Arme fast gestreckt sind.',
    ],
    tips: [
      'Lass dir beim Herausheben und Ablegen helfen, wenn es schwer wird.',
      'Führe die Ellbogen schräg zum Körper, nicht weit nach außen.',
    ],
  },
  bankdruecken_breit: {
    clip: 'wide-grip-barbell-bench-press',
    steps: [
      'Lege dich flach auf die Bank und stelle die Füße fest auf den Boden.',
      'Fasse die Stange deutlich breiter als schulterbreit.',
      'Senke sie kontrolliert zur Brustmitte.',
      'Drücke sie nach oben, bis die Arme fast gestreckt sind.',
    ],
    tips: [
      'Nimm weniger Gewicht als beim normalen Griff, die Schultern werden stärker belastet.',
      'Halte die Schulterblätter zusammen und fest auf der Bank.',
    ],
  },
  bankdruecken_multipresse: {
    clip: 'smith-machine-bench-press',
    steps: [
      'Stelle die Bank so unter die Stange, dass sie über der Brustmitte läuft.',
      'Fasse die Stange etwas breiter als schulterbreit und drehe sie aus der Sicherung.',
      'Senke sie kontrolliert bis kurz über die Brust.',
      'Drücke sie nach oben, bis die Arme fast gestreckt sind.',
    ],
    tips: [
      'Stelle die Sicherheitsanschläge knapp unter deine tiefste Position.',
      'Drehe die Stange nach dem letzten Satz wieder sicher ein.',
    ],
  },
  schraegbankdruecken_multipresse: {
    clip: 'smith-machine-incline-bench-press',
    steps: [
      'Stelle die Lehne auf etwa 30 Grad und die Bank so, dass die Stange über der oberen Brust läuft.',
      'Fasse die Stange etwas breiter als schulterbreit und drehe sie aus der Sicherung.',
      'Senke sie kontrolliert zur oberen Brust.',
      'Drücke sie nach oben, bis die Arme fast gestreckt sind.',
    ],
    tips: [
      'Prüfe die Position der Bank zuerst mit der leeren Stange.',
      'Halte Schultern und Rücken fest an der Lehne.',
    ],
  },
  negativ_bankdruecken_kh: {
    clip: 'decline-dumbbell-bench-press',
    steps: [
      'Lege dich mit den Kurzhanteln auf die Negativbank und sichere die Beine.',
      'Halte die Hanteln neben der unteren Brust.',
      'Drücke sie nach oben, bis die Arme fast gestreckt sind.',
      'Senke sie kontrolliert zurück neben die Brust.',
    ],
    tips: [
      'Lass dir die Hanteln anreichen, wenn sie schwer sind.',
      'Halte die Handgelenke gerade über den Ellbogen.',
    ],
  },
  bankdruecken_kh_neutral: {
    clip: 'neutral-grip-dumbbell-bench-press',
    steps: [
      'Lege dich flach auf die Bank und halte die Kurzhanteln neben der Brust.',
      'Drehe die Handflächen zueinander.',
      'Drücke die Hanteln nach oben, bis die Arme fast gestreckt sind.',
      'Senke sie kontrolliert dicht am Körper ab.',
    ],
    tips: [
      'Halte die Ellbogen nah am Oberkörper.',
      'Dieser Griff ist für viele Schultern angenehmer.',
    ],
  },
  schraegbankdruecken_kh_neutral: {
    clip: 'incline-hammer-grip-dumbbell-press',
    steps: [
      'Stelle die Lehne auf etwa 30 Grad und halte die Kurzhanteln neben der oberen Brust.',
      'Drehe die Handflächen zueinander.',
      'Drücke die Hanteln nach oben, bis die Arme fast gestreckt sind.',
      'Senke sie kontrolliert dicht am Körper ab.',
    ],
    tips: [
      'Halte Schultern und Rücken an der Lehne.',
      'Lass die Hanteln oben nicht aneinanderschlagen.',
    ],
  },
  fliegende_kh: {
    clip: 'dumbbell-fly',
    steps: [
      'Lege dich flach auf die Bank und halte die Kurzhanteln über der Brust, die Handflächen zeigen zueinander.',
      'Beuge die Ellbogen leicht.',
      'Senke die Arme in einem weiten Bogen zur Seite, bis du eine Dehnung in der Brust spürst.',
      'Führe die Hanteln im selben Bogen wieder zusammen.',
    ],
    tips: [
      'Lass den Winkel in den Ellbogen immer gleich.',
      'Wähle weniger Gewicht als beim Drücken.',
    ],
  },
  fliegende_schraeg_kh: {
    clip: 'incline-dumbbell-fly',
    steps: [
      'Stelle die Lehne auf etwa 30 Grad und halte die Kurzhanteln über der oberen Brust.',
      'Beuge die Ellbogen leicht, die Handflächen zeigen zueinander.',
      'Senke die Arme in einem weiten Bogen zur Seite.',
      'Führe die Hanteln im selben Bogen wieder zusammen.',
    ],
    tips: [
      'Gehe nur so tief, wie es sich in den Schultern gut anfühlt.',
      'Halte den Winkel in den Ellbogen gleich.',
    ],
  },
  fliegende_negativ_kh: {
    clip: 'decline-dumbbell-fly',
    steps: [
      'Lege dich auf die Negativbank, sichere die Beine und halte die Kurzhanteln über der Brust.',
      'Beuge die Ellbogen leicht, die Handflächen zeigen zueinander.',
      'Senke die Arme in einem weiten Bogen zur Seite.',
      'Führe die Hanteln im selben Bogen wieder zusammen.',
    ],
    tips: [
      'Beginne mit wenig Gewicht, die Lage ist ungewohnt.',
      'Bewege dich langsam und ohne Schwung.',
    ],
  },
  brustpresse_scheiben: {
    clip: 'lever-chest-press',
    steps: [
      'Belade beide Seiten gleich und stelle den Sitz so ein, dass die Griffe auf Brusthöhe liegen.',
      'Lehne den Rücken fest an und fasse die Griffe.',
      'Drücke sie nach vorne, bis die Arme fast gestreckt sind.',
      'Führe sie kontrolliert zurück neben die Brust.',
    ],
    tips: [
      'Halte die Schultern am Polster.',
      'Trage hier immer gleich ein, zum Beispiel das Gewicht der Scheiben beider Seiten zusammen.',
    ],
  },
  fliegende_kabel_unten: {
    clip: 'low-cable-crossover',
    steps: [
      'Stelle beide Rollen ganz nach unten und fasse je einen Griff.',
      'Tritt einen Schritt nach vorne, die Arme hängen schräg nach hinten unten.',
      'Führe die Hände mit leicht gebeugten Ellbogen in einem Bogen nach vorne oben zusammen.',
      'Lass sie kontrolliert auf demselben Weg zurück.',
    ],
    tips: [
      'Ziehe die Schultern nicht zu den Ohren.',
      'Halte den Oberkörper ruhig und den Bauch fest.',
    ],
  },
  brustdruecken_kabel: {
    clip: 'seated-cable-chest-press',
    steps: [
      'Stelle die Bank zwischen die Kabeltürme und die Rollen etwa auf Brusthöhe.',
      'Setze dich aufrecht hin und halte die Griffe neben der Brust.',
      'Drücke beide Griffe nach vorne, bis die Arme fast gestreckt sind.',
      'Führe sie kontrolliert zurück.',
    ],
    tips: [
      'Halte die Unterarme in einer Linie mit den Kabeln.',
      'Lehne den Rücken fest an und mache kein Hohlkreuz.',
    ],
  },
  liegestuetze_erhoeht: {
    clip: 'incline-push-up',
    steps: [
      'Stütze die Hände etwas breiter als schulterbreit auf eine Bank.',
      'Gehe mit den Füßen zurück, bis der Körper eine gerade Linie bildet.',
      'Senke die Brust kontrolliert zur Bank.',
      'Drücke dich zurück, bis die Arme gestreckt sind.',
    ],
    tips: [
      'Je höher die Hände stehen, desto leichter wird es.',
      'Lass die Hüfte nicht durchhängen.',
    ],
  },
  liegestuetze_fuesse_erhoeht: {
    clip: 'feet-elevated-push-up',
    steps: [
      'Stütze die Hände auf den Boden und lege die Füße auf eine Bank.',
      'Spanne Bauch und Gesäß an, der Körper bildet eine gerade Linie.',
      'Senke die Brust kontrolliert zum Boden.',
      'Drücke dich zurück, bis die Arme gestreckt sind.',
    ],
    tips: [
      'Je höher die Füße stehen, desto schwerer wird es.',
      'Halte den Kopf in Verlängerung des Rückens.',
    ],
  },
  liegestuetze_breit: {
    clip: 'wide-push-up',
    steps: [
      'Stütze die Hände deutlich breiter als schulterbreit auf den Boden.',
      'Spanne Bauch und Gesäß an, der Körper bildet eine gerade Linie.',
      'Senke die Brust kontrolliert zum Boden.',
      'Drücke dich zurück, bis die Arme gestreckt sind.',
    ],
    tips: [
      'Gehe nur so breit, wie es sich in den Schultern gut anfühlt.',
      'Lass die Hüfte nicht durchhängen.',
    ],
  },
  latzug_eng_stange: {
    clip: 'close-grip-lat-pulldown',
    steps: [
      'Stelle das Polster fest über die Oberschenkel.',
      'Fasse die gerade Stange im Obergriff, etwa schulterbreit oder enger.',
      'Ziehe sie zur oberen Brust, die Ellbogen gehen nach unten.',
      'Lass sie kontrolliert nach oben, bis die Arme gestreckt sind.',
    ],
    tips: [
      'Lehne dich nur leicht zurück und hole keinen Schwung.',
      'Ziehe zuerst die Schultern nach unten, dann die Arme.',
    ],
  },
  latzug_untergriff: {
    clip: 'underhand-lat-pulldown',
    steps: [
      'Stelle das Polster fest über die Oberschenkel.',
      'Fasse die Stange schulterbreit, die Handflächen zeigen zu dir.',
      'Ziehe sie zur oberen Brust, die Ellbogen bleiben nah am Körper.',
      'Lass sie kontrolliert nach oben, bis die Arme gestreckt sind.',
    ],
    tips: [
      'Halte die Brust aufrecht und hole keinen Schwung.',
      'Denke daran, die Ellbogen nach unten zu ziehen.',
    ],
  },
  klimmzuege_untergriff: {
    clip: 'chin-up',
    steps: [
      'Hänge dich schulterbreit an die Stange, die Handflächen zeigen zu dir.',
      'Spanne den Bauch an und ziehe die Schultern nach unten.',
      'Ziehe dich hoch, bis das Kinn über der Stange ist.',
      'Senke dich kontrolliert ab, bis die Arme gestreckt sind.',
    ],
    tips: [
      'Hole keinen Schwung mit den Beinen.',
      'Sind es noch zu wenige Wiederholungen, nimm ein Band zur Hilfe.',
    ],
  },
  klimmzuege_v_griff: {
    clip: 'v-bar-pull-up',
    steps: [
      'Lege den V-Griff über die Stange und fasse ihn, die Handflächen zeigen zueinander.',
      'Hänge dich mit gestreckten Armen aus.',
      'Ziehe dich hoch, bis die obere Brust nahe am Griff ist.',
      'Senke dich kontrolliert ab.',
    ],
    tips: [
      'Führe den Kopf abwechselnd links und rechts an der Stange vorbei.',
      'Halte den Körper ruhig, ohne zu schwingen.',
    ],
  },
  klimmzuege_band: {
    clip: 'band-assisted-pull-up',
    steps: [
      'Befestige das Band an der Stange und stelle einen Fuß in die Schlaufe.',
      'Fasse die Stange etwas breiter als schulterbreit und strecke die Arme.',
      'Ziehe dich hoch, bis das Kinn über der Stange ist.',
      'Senke dich kontrolliert ab.',
    ],
    tips: [
      'Trage als Hilfe die ungefähre Stärke des Bands in kg ein. Weniger Hilfe ist besser.',
      'Prüfe das Band vor jedem Satz auf Risse und festen Sitz.',
    ],
  },
  rudern_umgekehrt: {
    clip: 'inverted-row',
    steps: [
      'Stelle eine Stange etwa auf Hüfthöhe fest und lege dich darunter.',
      'Fasse sie etwas breiter als schulterbreit, der Körper bildet eine gerade Linie.',
      'Ziehe die Brust zur Stange.',
      'Senke dich kontrolliert ab, bis die Arme gestreckt sind.',
    ],
    tips: [
      'Je aufrechter der Körper, desto leichter wird es.',
      'Halte Bauch und Gesäß fest, die Hüfte hängt nicht durch.',
    ],
  },
  rudern_kh_vorgebeugt: {
    clip: 'bent-over-dumbbell-row',
    steps: [
      'Stelle dich hüftbreit hin, beuge die Knie leicht und neige den Oberkörper mit geradem Rücken nach vorne.',
      'Lass die Kurzhanteln unter den Schultern hängen.',
      'Ziehe beide zu den unteren Rippen.',
      'Senke sie kontrolliert ab.',
    ],
    tips: [
      'Halte den Oberkörper im selben Winkel.',
      'Ziehe die Schulterblätter oben kurz zusammen.',
    ],
  },
  rudern_kh_schraegbank: {
    clip: 'incline-dumbbell-row',
    steps: [
      'Lege dich mit der Brust auf eine Schrägbank und lass die Kurzhanteln hängen.',
      'Ziehe beide Hanteln neben den Körper.',
      'Drücke die Schulterblätter kurz zusammen.',
      'Senke die Hanteln kontrolliert ab, bis die Arme gestreckt sind.',
    ],
    tips: [
      'Halte die Brust am Polster, dann bleibt der untere Rücken entlastet.',
      'Ziehe mit den Ellbogen statt mit den Händen.',
    ],
  },
  rudern_langhantel_untergriff: {
    clip: 'reverse-grip-barbell-row',
    steps: [
      'Fasse die Stange schulterbreit, die Handflächen zeigen nach vorne.',
      'Beuge die Knie leicht und neige den Oberkörper mit geradem Rücken nach vorne.',
      'Ziehe die Stange zum Bauchnabel, die Ellbogen bleiben eng.',
      'Senke sie kontrolliert ab.',
    ],
    tips: [
      'Halte den Rücken gerade und den Bauch fest.',
      'Hole keinen Schwung aus der Hüfte.',
    ],
  },
  rudern_multipresse: {
    clip: 'smith-machine-bent-over-row',
    steps: [
      'Stelle dich nah an die Stange und fasse sie etwas breiter als schulterbreit.',
      'Beuge die Knie leicht und neige den Oberkörper mit geradem Rücken nach vorne.',
      'Ziehe die Stange zum Bauch.',
      'Senke sie kontrolliert ab, bis die Arme gestreckt sind.',
    ],
    tips: [
      'Stelle dich so, dass die Stange senkrecht zum Bauch läuft.',
      'Halte den Oberkörper ruhig.',
    ],
  },
  rudern_t_bar: {
    clip: 't-bar-row',
    steps: [
      'Stelle dich über die Stange und fasse den Griff.',
      'Beuge die Knie leicht und neige den Oberkörper mit geradem Rücken nach vorne.',
      'Ziehe das Gewicht zum Bauch.',
      'Senke es kontrolliert ab, bis die Arme gestreckt sind.',
    ],
    tips: [
      'Halte Rücken und Kopf in einer Linie.',
      'Kleine Scheiben erlauben dir einen längeren Weg.',
    ],
  },
  rudern_t_bar_polster: {
    clip: 'chest-supported-t-bar-row',
    steps: [
      'Lege dich mit der Brust auf das Polster und stelle die Füße fest auf.',
      'Fasse die Griffe und strecke die Arme.',
      'Ziehe das Gewicht nach oben und drücke die Schulterblätter zusammen.',
      'Senke es kontrolliert ab.',
    ],
    tips: [
      'Halte die Brust am Polster.',
      'Ziehe die Schultern nicht zu den Ohren.',
    ],
  },
  rudern_hoch_maschine: {
    clip: 'lever-high-row',
    steps: [
      'Stelle Sitz und Polster so ein, dass du die Griffe über dir gut erreichst.',
      'Fasse die Griffe und strecke die Arme.',
      'Ziehe sie schräg nach hinten unten neben den Körper.',
      'Lass sie kontrolliert nach oben.',
    ],
    tips: [
      'Halte die Brust am Polster oder den Oberkörper ruhig.',
      'Führe die Ellbogen nach unten und hinten.',
    ],
  },
  ueberzuege_langhantel: {
    clip: 'barbell-pullover',
    steps: [
      'Lege dich flach auf die Bank und halte die Stange mit leicht gebeugten Armen über der Brust.',
      'Senke sie in einem Bogen hinter den Kopf.',
      'Stoppe, sobald du eine deutliche Dehnung spürst.',
      'Führe sie im selben Bogen zurück über die Brust.',
    ],
    tips: [
      'Halte den unteren Rücken auf der Bank.',
      'Beginne mit sehr wenig Gewicht.',
    ],
  },
  ueberzuege_kh: {
    clip: 'dumbbell-pullover',
    steps: [
      'Lege dich flach auf die Bank und halte eine Kurzhantel mit beiden Händen über der Brust.',
      'Beuge die Ellbogen leicht.',
      'Senke die Hantel in einem Bogen hinter den Kopf.',
      'Führe sie im selben Bogen zurück über die Brust.',
    ],
    tips: [
      'Lass den Winkel in den Ellbogen gleich.',
      'Prüfe vorher, ob die Scheiben der Hantel fest sitzen.',
    ],
  },
  shrugs_langhantel: {
    clip: 'barbell-shrug',
    steps: [
      'Stelle dich aufrecht hin und halte die Stange schulterbreit vor den Oberschenkeln.',
      'Ziehe die Schultern gerade nach oben.',
      'Halte oben kurz.',
      'Senke sie kontrolliert ab.',
    ],
    tips: [
      'Kreise nicht mit den Schultern.',
      'Lass die Arme gestreckt, sie halten nur die Stange.',
    ],
  },
  rack_pulls: {
    clip: 'rack-pull',
    steps: [
      'Lege die Stange im Gestell etwa auf Kniehöhe ab.',
      'Fasse sie knapp neben den Beinen, der Rücken ist gerade und der Bauch fest.',
      'Strecke Hüfte und Knie, bis du aufrecht stehst.',
      'Lege die Stange kontrolliert wieder ab.',
    ],
    tips: [
      'Halte die Stange nah am Körper.',
      'Lehne dich oben nicht nach hinten.',
    ],
  },
  superman: {
    clip: 'superman',
    steps: [
      'Lege dich auf den Bauch und strecke die Arme nach vorne.',
      'Hebe Arme, Brust und Beine gleichzeitig ein Stück vom Boden.',
      'Halte oben kurz.',
      'Senke alles kontrolliert ab.',
    ],
    tips: [
      'Schaue zum Boden, damit der Nacken lang bleibt.',
      'Hebe langsam und ohne Schwung.',
    ],
  },
  schulterdruecken_langhantel_stehend: {
    clip: 'standing-military-press',
    steps: [
      'Stelle dich hüftbreit hin und halte die Stange auf Höhe der oberen Brust.',
      'Spanne Bauch und Gesäß an.',
      'Drücke die Stange über den Kopf, bis die Arme gestreckt sind.',
      'Senke sie kontrolliert zurück zur oberen Brust.',
    ],
    tips: [
      'Nimm den Kopf leicht zurück, bis die Stange vorbei ist.',
      'Mache kein Hohlkreuz und hole keinen Schwung aus den Beinen.',
    ],
  },
  push_press: {
    clip: 'push-press',
    steps: [
      'Halte die Stange auf Höhe der oberen Brust und stelle dich hüftbreit hin.',
      'Beuge die Knie kurz ein kleines Stück.',
      'Strecke die Beine kräftig und drücke die Stange mit dem Schwung über den Kopf.',
      'Senke sie kontrolliert zurück.',
    ],
    tips: [
      'Halte den Oberkörper beim Beugen aufrecht.',
      'Fange das Gewicht unten mit leicht gebeugten Knien ab.',
    ],
  },
  schulterdruecken_kh_stehend: {
    clip: 'standing-dumbbell-shoulder-press',
    steps: [
      'Stelle dich hüftbreit hin und halte die Kurzhanteln neben den Schultern.',
      'Spanne Bauch und Gesäß an.',
      'Drücke die Hanteln über den Kopf, bis die Arme fast gestreckt sind.',
      'Senke sie kontrolliert auf Schulterhöhe.',
    ],
    tips: [
      'Halte die Unterarme senkrecht.',
      'Mache kein Hohlkreuz.',
    ],
  },
  arnold_press: {
    clip: 'arnold-dumbbell-press',
    steps: [
      'Setze dich aufrecht hin und halte die Kurzhanteln vor den Schultern, die Handflächen zeigen zu dir.',
      'Drücke sie nach oben und drehe die Handflächen dabei nach vorne.',
      'Strecke die Arme oben fast ganz.',
      'Senke die Hanteln und drehe sie auf demselben Weg zurück.',
    ],
    tips: [
      'Drehe gleichmäßig über den ganzen Weg.',
      'Nimm etwas weniger Gewicht als beim normalen Schulterdrücken.',
    ],
  },
  schulterdruecken_multipresse: {
    clip: 'smith-machine-shoulder-press',
    steps: [
      'Stelle die Bank mit steiler Lehne so, dass die Stange knapp vor dem Gesicht läuft.',
      'Fasse sie etwas breiter als schulterbreit und drehe sie aus der Sicherung.',
      'Senke sie kontrolliert etwa bis auf Kinnhöhe.',
      'Drücke sie nach oben, bis die Arme fast gestreckt sind.',
    ],
    tips: [
      'Halte den Rücken an der Lehne.',
      'Stelle die Sicherheitsanschläge knapp unter deine tiefste Position.',
    ],
  },
  schulterdruecken_kabel: {
    clip: 'seated-cable-shoulder-press',
    steps: [
      'Stelle die Bank zwischen die Kabeltürme und die Rollen nach unten.',
      'Halte die Griffe neben den Schultern, der Rücken ist angelehnt.',
      'Drücke sie über den Kopf, bis die Arme fast gestreckt sind.',
      'Senke sie kontrolliert auf Schulterhöhe.',
    ],
    tips: [
      'Halte die Unterarme möglichst senkrecht.',
      'Mache kein Hohlkreuz.',
    ],
  },
  schulterdruecken_kettlebell: {
    clip: 'two-arm-kettlebell-press',
    steps: [
      'Stelle dich hüftbreit hin und halte die Kettlebells vor den Schultern, sie liegen außen an den Unterarmen.',
      'Spanne Bauch und Gesäß an.',
      'Drücke beide über den Kopf, bis die Arme gestreckt sind.',
      'Senke sie kontrolliert zurück.',
    ],
    tips: [
      'Halte die Handgelenke gerade.',
      'Trage das Gewicht einer Kettlebell ein.',
    ],
  },
  frontheben_kh: {
    clip: 'dumbbell-front-raise',
    steps: [
      'Stelle dich aufrecht hin und halte die Kurzhanteln vor den Oberschenkeln.',
      'Hebe beide Arme fast gestreckt nach vorne bis auf Schulterhöhe.',
      'Halte oben kurz.',
      'Senke sie kontrolliert ab.',
    ],
    tips: [
      'Hole keinen Schwung aus dem Rücken.',
      'Ziehe die Schultern nicht zu den Ohren.',
    ],
  },
  frontheben_kh_abwechselnd: {
    clip: 'alternating-dumbbell-front-raise',
    steps: [
      'Stelle dich aufrecht hin und halte die Kurzhanteln vor den Oberschenkeln.',
      'Hebe einen Arm fast gestreckt nach vorne bis auf Schulterhöhe.',
      'Senke ihn kontrolliert ab.',
      'Wechsle dann den Arm.',
    ],
    tips: [
      'Halte den Oberkörper ruhig, ohne dich zu drehen.',
      'Zähle die Wiederholungen je Arm.',
    ],
  },
  frontheben_kabel: {
    clip: 'cable-front-raise',
    steps: [
      'Stelle die Rolle nach unten und dich mit dem Rücken zum Kabelturm.',
      'Halte den Griff am Oberschenkel, das Kabel ist gespannt.',
      'Hebe den Arm fast gestreckt nach vorne bis auf Schulterhöhe.',
      'Senke ihn kontrolliert ab.',
    ],
    tips: [
      'Halte den Bauch fest und lehne dich nicht zurück.',
      'Trainiere beide Seiten gleich oft.',
    ],
  },
  frontheben_scheibe: {
    clip: 'front-plate-raise',
    steps: [
      'Stelle dich aufrecht hin und fasse eine Hantelscheibe an beiden Seiten.',
      'Halte sie vor den Oberschenkeln.',
      'Hebe sie mit leicht gebeugten Armen bis auf Schulterhöhe.',
      'Senke sie kontrolliert ab.',
    ],
    tips: [
      'Halte den Bauch fest und hole keinen Schwung.',
      'Prüfe, ob die Scheibe gut in der Hand liegt.',
    ],
  },
  seitheben_sitzend: {
    clip: 'seated-dumbbell-lateral-raise',
    steps: [
      'Setze dich aufrecht auf die Bank, die Kurzhanteln hängen neben dir.',
      'Beuge die Ellbogen leicht.',
      'Hebe die Arme zur Seite bis auf Schulterhöhe.',
      'Senke sie kontrolliert ab.',
    ],
    tips: [
      'Führe die Bewegung mit den Ellbogen an.',
      'Bleib aufrecht, im Sitzen fällt Schwung weg.',
    ],
  },
  aufrechtes_rudern_langhantel: {
    clip: 'barbell-upright-row',
    steps: [
      'Stelle dich aufrecht hin und halte die Stange vor den Oberschenkeln.',
      'Ziehe sie nah am Körper nach oben, die Ellbogen gehen voran.',
      'Stoppe spätestens auf Höhe der oberen Brust.',
      'Senke sie kontrolliert ab.',
    ],
    tips: [
      'Ein etwas breiterer Griff ist für die Schultern angenehmer.',
      'Ziehe weniger hoch, wenn du Druck in der Schulter spürst.',
    ],
  },
  aufrechtes_rudern_kh: {
    clip: 'dumbbell-upright-row',
    steps: [
      'Stelle dich aufrecht hin und halte die Kurzhanteln vor den Oberschenkeln.',
      'Ziehe sie nah am Körper nach oben, die Ellbogen gehen voran.',
      'Stoppe, wenn die Ellbogen auf Schulterhöhe sind.',
      'Senke sie kontrolliert ab.',
    ],
    tips: [
      'Halte die Hanteln etwa schulterbreit auseinander.',
      'Ziehe weniger hoch, wenn du Druck in der Schulter spürst.',
    ],
  },
  seitheben_vorgebeugt: {
    clip: 'seated-rear-delt-raise',
    steps: [
      'Setze dich auf die Kante der Bank und beuge den Oberkörper mit geradem Rücken nach vorne.',
      'Lass die Kurzhanteln unter den Beinen hängen.',
      'Hebe die Arme leicht gebeugt zur Seite.',
      'Senke sie kontrolliert ab.',
    ],
    tips: [
      'Halte den Oberkörper unten, ohne zu wippen.',
      'Wähle wenig Gewicht, damit die hintere Schulter arbeitet.',
    ],
  },
  reverse_flys_schraegbank: {
    clip: 'incline-reverse-fly',
    steps: [
      'Lege dich mit der Brust auf eine Schrägbank und lass die Kurzhanteln hängen.',
      'Beuge die Ellbogen leicht.',
      'Hebe die Arme zur Seite, bis sie etwa auf Schulterhöhe sind.',
      'Senke sie kontrolliert ab.',
    ],
    tips: [
      'Halte die Brust am Polster.',
      'Lass den Winkel in den Ellbogen gleich.',
    ],
  },
  reverse_flys_kabel: {
    clip: 'cable-rear-delt-fly',
    steps: [
      'Stelle die Rollen etwa auf Kopfhöhe und fasse die Kabel über Kreuz.',
      'Stelle dich mittig hin, die Arme zeigen nach vorne.',
      'Führe die Arme leicht gebeugt zur Seite und nach hinten.',
      'Lass sie kontrolliert nach vorne zurück.',
    ],
    tips: [
      'Ziehe die Schultern nicht zu den Ohren.',
      'Halte den Oberkörper ruhig.',
    ],
  },
  band_pull_aparts: {
    clip: 'band-pull-apart',
    steps: [
      'Stelle dich aufrecht hin und halte das Band mit gestreckten Armen auf Schulterhöhe vor dir.',
      'Ziehe es auseinander, bis es nahe an der Brust ist.',
      'Drücke die Schulterblätter kurz zusammen.',
      'Lass es kontrolliert zurück.',
    ],
    tips: [
      'Halte die Schultern unten.',
      'Trage die ungefähre Stärke des Bands in kg ein.',
    ],
  },
  curls_langhantel: {
    clip: 'barbell-curl',
    steps: [
      'Stelle dich aufrecht hin und fasse die Stange schulterbreit, die Handflächen zeigen nach vorne.',
      'Halte die Ellbogen am Körper.',
      'Beuge die Arme, bis die Stange nahe an den Schultern ist.',
      'Senke sie kontrolliert ab.',
    ],
    tips: [
      'Hole keinen Schwung aus dem Rücken.',
      'Drücken die Handgelenke, ist die SZ-Stange angenehmer.',
    ],
  },
  drag_curls: {
    clip: 'drag-curl',
    steps: [
      'Stelle dich aufrecht hin und halte die Stange im Untergriff an den Oberschenkeln.',
      'Ziehe sie dicht am Körper nach oben, die Ellbogen wandern nach hinten.',
      'Stoppe etwa auf Höhe der unteren Brust.',
      'Senke sie auf demselben Weg ab.',
    ],
    tips: [
      'Halte die Stange die ganze Zeit nah am Körper.',
      'Nimm weniger Gewicht als bei normalen Curls.',
    ],
  },
  reverse_curls: {
    clip: 'reverse-barbell-curl',
    steps: [
      'Stelle dich aufrecht hin und fasse die Stange schulterbreit, die Handrücken zeigen nach vorne.',
      'Halte die Ellbogen am Körper.',
      'Beuge die Arme, bis die Stange auf Brusthöhe ist.',
      'Senke sie kontrolliert ab.',
    ],
    tips: [
      'Halte die Handgelenke gerade.',
      'Beginne mit deutlich weniger Gewicht als bei normalen Curls.',
    ],
  },
  scottcurls: {
    clip: 'preacher-curl',
    steps: [
      'Stelle das Pult so ein, dass die Achseln oben am Polster anliegen.',
      'Fasse die Stange im Untergriff und lege die Oberarme auf.',
      'Beuge die Arme, bis die Unterarme fast senkrecht sind.',
      'Senke die Stange langsam ab.',
    ],
    tips: [
      'Strecke die Arme unten nicht ruckartig durch.',
      'Halte die Oberarme fest auf dem Polster.',
    ],
  },
  scottcurls_maschine: {
    clip: 'machine-preacher-curl',
    steps: [
      'Stelle den Sitz so ein, dass die Oberarme flach auf dem Polster liegen.',
      'Fasse die Griffe im Untergriff.',
      'Beuge die Arme so weit wie möglich.',
      'Lass das Gewicht langsam zurück, bis die Arme fast gestreckt sind.',
    ],
    tips: [
      'Bringe die Ellbogen auf eine Linie mit der Drehachse der Maschine.',
      'Hebe die Oberarme nicht vom Polster.',
    ],
  },
  curls_kh_abwechselnd: {
    clip: 'alternating-dumbbell-curl',
    steps: [
      'Stelle dich aufrecht hin, die Kurzhanteln hängen neben dem Körper.',
      'Beuge einen Arm und drehe die Handfläche dabei nach oben.',
      'Senke die Hantel kontrolliert ab.',
      'Wechsle dann den Arm.',
    ],
    tips: [
      'Halte die Ellbogen am Körper.',
      'Zähle die Wiederholungen je Arm.',
    ],
  },
  curls_kh_sitzend: {
    clip: 'seated-dumbbell-curl',
    steps: [
      'Setze dich aufrecht auf die Bank, die Kurzhanteln hängen neben dir.',
      'Halte die Ellbogen am Körper.',
      'Beuge beide Arme, bis die Hanteln nahe an den Schultern sind.',
      'Senke sie kontrolliert ab.',
    ],
    tips: [
      'Lehne dich nicht zurück.',
      'Strecke die Arme unten fast ganz.',
    ],
  },
  curls_kh_schraegbank: {
    clip: 'incline-dumbbell-curl',
    steps: [
      'Stelle die Lehne auf etwa 45 bis 60 Grad und lehne dich an.',
      'Lass die Arme mit den Kurzhanteln senkrecht hängen.',
      'Beuge die Arme, die Ellbogen bleiben hinten.',
      'Senke die Hanteln langsam ab.',
    ],
    tips: [
      'Halte Schultern und Kopf an der Lehne.',
      'Nimm weniger Gewicht als im Stehen, der Bizeps ist stark gedehnt.',
    ],
  },
  konzentrationscurls: {
    clip: 'concentration-curl',
    steps: [
      'Setze dich breitbeinig auf die Bank und halte eine Kurzhantel.',
      'Stütze den Oberarm innen am Oberschenkel ab.',
      'Beuge den Arm, bis die Hantel nahe an der Schulter ist.',
      'Senke sie langsam ab.',
    ],
    tips: [
      'Halte den Oberkörper ruhig.',
      'Beginne mit dem schwächeren Arm und mache auf beiden Seiten gleich viele.',
    ],
  },
  zottman_curls: {
    clip: 'zottman-curl',
    steps: [
      'Stelle dich aufrecht hin, die Handflächen zeigen nach vorne.',
      'Beuge die Arme, bis die Kurzhanteln nahe an den Schultern sind.',
      'Drehe oben die Handflächen nach unten.',
      'Senke die Hanteln langsam ab und drehe sie unten zurück.',
    ],
    tips: [
      'Das Absenken bestimmt das Gewicht, wähle es leicht.',
      'Halte die Ellbogen am Körper.',
    ],
  },
  hammercurls_quer: {
    clip: 'cross-body-hammer-curl',
    steps: [
      'Stelle dich aufrecht hin, die Handflächen zeigen zum Körper.',
      'Führe eine Kurzhantel vor dem Körper zur anderen Schulter.',
      'Senke sie kontrolliert ab.',
      'Wechsle dann den Arm.',
    ],
    tips: [
      'Halte den Oberarm ruhig am Körper.',
      'Zähle die Wiederholungen je Arm.',
    ],
  },
  hammercurls_schraegbank: {
    clip: 'incline-hammer-curl',
    steps: [
      'Stelle die Lehne auf etwa 45 bis 60 Grad und lehne dich an.',
      'Lass die Arme hängen, die Handflächen zeigen zueinander.',
      'Beuge die Arme, ohne die Hände zu drehen.',
      'Senke die Kurzhanteln langsam ab.',
    ],
    tips: [
      'Halte die Ellbogen hinten und die Schultern an der Lehne.',
      'Nimm weniger Gewicht als im Stehen.',
    ],
  },
  hammercurls_seil: {
    clip: 'cable-rope-hammer-curl',
    steps: [
      'Befestige das Seil an der unteren Rolle und stelle dich davor.',
      'Fasse die Seilenden, die Handflächen zeigen zueinander.',
      'Beuge die Arme, bis die Hände nahe an den Schultern sind.',
      'Senke sie kontrolliert ab.',
    ],
    tips: [
      'Halte die Ellbogen am Körper.',
      'Bleib aufrecht und lehne dich nicht zurück.',
    ],
  },
  farmers_walk: {
    clip: 'farmers-walk',
    steps: [
      'Hebe zwei schwere Kurzhanteln mit geradem Rücken vom Boden auf.',
      'Stelle dich aufrecht hin, die Schultern sind unten.',
      'Gehe mit kurzen, ruhigen Schritten.',
      'Stelle die Hanteln mit geradem Rücken wieder ab.',
    ],
    tips: [
      'Trage bei den Wiederholungen deine Schritte ein.',
      'Halte den Bauch fest und neige dich nicht zur Seite.',
    ],
  },
  trizepsdruecken_seil: {
    clip: 'rope-triceps-pushdown',
    steps: [
      'Befestige das Seil an der oberen Rolle und stelle dich davor.',
      'Halte die Oberarme am Körper, die Unterarme zeigen nach vorne.',
      'Drücke das Seil nach unten und ziehe die Enden leicht auseinander.',
      'Lass es kontrolliert nach oben.',
    ],
    tips: [
      'Bewege nur die Unterarme.',
      'Strecke die Arme unten ganz.',
    ],
  },
  trizepsdruecken_untergriff: {
    clip: 'reverse-grip-triceps-pushdown',
    steps: [
      'Befestige eine gerade Stange an der oberen Rolle.',
      'Fasse sie im Untergriff, die Handflächen zeigen nach oben.',
      'Drücke sie nach unten, bis die Arme gestreckt sind.',
      'Lass sie kontrolliert nach oben.',
    ],
    tips: [
      'Halte die Oberarme am Körper und die Handgelenke gerade.',
      'Nimm weniger Gewicht als im Obergriff.',
    ],
  },
  trizepsmaschine: {
    clip: 'machine-triceps-extension',
    steps: [
      'Stelle den Sitz so ein, dass die Oberarme auf dem Polster liegen.',
      'Fasse die Griffe.',
      'Strecke die Arme gegen den Widerstand.',
      'Lass das Gewicht kontrolliert zurück.',
    ],
    tips: [
      'Halte die Oberarme auf dem Polster.',
      'Bringe die Ellbogen auf eine Linie mit der Drehachse der Maschine.',
    ],
  },
  french_press_sz: {
    clip: 'ez-bar-skull-crusher',
    steps: [
      'Lege dich flach auf die Bank und halte die SZ-Stange über der Brust.',
      'Beuge nur die Ellbogen und senke die Stange Richtung Stirn.',
      'Stoppe kurz vor der Stirn.',
      'Strecke die Arme wieder.',
    ],
    tips: [
      'Halte die Oberarme ruhig und die Ellbogen eng.',
      'Bewege dich langsam, die Stange ist nah am Kopf.',
    ],
  },
  trizeps_ueberkopf_kh: {
    clip: 'standing-dumbbell-triceps-extension',
    steps: [
      'Stelle dich aufrecht hin und halte eine Kurzhantel mit beiden Händen über dem Kopf.',
      'Beuge die Ellbogen und senke die Hantel hinter den Kopf.',
      'Strecke die Arme wieder nach oben.',
      'Halte die Oberarme dabei nah am Kopf.',
    ],
    tips: [
      'Spanne den Bauch an, damit kein Hohlkreuz entsteht.',
      'Prüfe vorher, ob die Scheiben der Hantel fest sitzen.',
    ],
  },
  trizeps_kickbacks: {
    clip: 'dumbbell-triceps-kickback',
    steps: [
      'Beuge den Oberkörper mit geradem Rücken nach vorne.',
      'Halte die Oberarme neben dem Körper, die Unterarme hängen nach unten.',
      'Strecke die Arme nach hinten.',
      'Senke die Kurzhanteln kontrolliert ab.',
    ],
    tips: [
      'Bewege nur die Unterarme.',
      'Halte die gestreckte Position kurz.',
    ],
  },
  bankdruecken_eng: {
    clip: 'close-grip-barbell-bench-press',
    steps: [
      'Lege dich flach auf die Bank und fasse die Stange etwa schulterbreit.',
      'Senke sie zur unteren Brust, die Ellbogen bleiben nah am Körper.',
      'Drücke sie nach oben, bis die Arme gestreckt sind.',
    ],
    tips: [
      'Greife nicht enger als schulterbreit, das schont die Handgelenke.',
      'Lass dich bei schweren Sätzen absichern.',
    ],
  },
  bodendruecken_kh: {
    clip: 'dumbbell-floor-press',
    steps: [
      'Lege dich mit gebeugten Knien auf den Boden und halte die Kurzhanteln über der Brust.',
      'Senke sie, bis die Oberarme den Boden leicht berühren.',
      'Halte kurz.',
      'Drücke sie wieder nach oben.',
    ],
    tips: [
      'Lass die Ellbogen nicht auf den Boden fallen.',
      'Halte die Handgelenke gerade über den Ellbogen.',
    ],
  },
  dips_trizeps: {
    clip: 'triceps-dip',
    steps: [
      'Stütze dich mit gestreckten Armen auf die Holme.',
      'Halte den Oberkörper aufrecht und die Ellbogen eng.',
      'Senke dich ab, bis die Oberarme etwa waagerecht sind.',
      'Drücke dich nach oben, bis die Arme gestreckt sind.',
    ],
    tips: [
      'Je aufrechter du bleibst, desto mehr arbeitet der Trizeps.',
      'Ziehe die Schultern nach unten und gehe nicht zu tief.',
    ],
  },
  dips_bank: {
    clip: 'bench-dip',
    steps: [
      'Stütze die Hände neben der Hüfte auf die Kante der Bank und strecke die Beine nach vorne.',
      'Schiebe die Hüfte knapp vor die Bank.',
      'Senke dich ab, die Ellbogen zeigen nach hinten.',
      'Drücke dich wieder nach oben.',
    ],
    tips: [
      'Bleib mit dem Rücken nah an der Bank.',
      'Beuge die Knie, wenn es zu schwer ist, und höre bei Schulterschmerzen auf.',
    ],
  },
  liegestuetze_eng: {
    clip: 'close-grip-push-up',
    steps: [
      'Stütze die Hände schulterbreit oder enger auf den Boden.',
      'Spanne Bauch und Gesäß an, der Körper bildet eine gerade Linie.',
      'Senke die Brust ab, die Ellbogen bleiben am Körper.',
      'Drücke dich zurück, bis die Arme gestreckt sind.',
    ],
    tips: [
      'Stelle die Hände etwas weiter, wenn die Handgelenke drücken.',
      'Lass die Hüfte nicht durchhängen.',
    ],
  },
  frontkniebeuge: {
    clip: 'barbell-front-squat',
    steps: [
      'Lege die Stange vorne auf die Schultern und halte die Ellbogen hoch.',
      'Stelle dich etwa schulterbreit hin und spanne den Bauch an.',
      'Beuge Knie und Hüfte und halte den Oberkörper aufrecht.',
      'Drücke dich über den ganzen Fuß nach oben.',
    ],
    tips: [
      'Lass die Ellbogen nicht absinken, sonst rollt die Stange nach vorne.',
      'Übe den Griff zuerst mit der leeren Stange.',
    ],
  },
  kniebeuge_box: {
    clip: 'barbell-box-squat',
    steps: [
      'Stelle eine stabile Box hinter dich und lege die Stange auf den oberen Rücken.',
      'Schiebe die Hüfte nach hinten und senke dich kontrolliert zur Box.',
      'Setze dich kurz auf, ohne die Spannung zu lösen.',
      'Drücke dich über den ganzen Fuß nach oben.',
    ],
    tips: [
      'Lass dich nicht auf die Box fallen.',
      'Halte Bauch und Rücken auch im Sitzen fest.',
    ],
  },
  kniebeuge_ueberkopf: {
    clip: 'overhead-squat',
    steps: [
      'Halte die Stange mit breitem Griff und gestreckten Armen über dem Kopf.',
      'Stelle dich etwas breiter als schulterbreit hin und spanne den Bauch an.',
      'Beuge Knie und Hüfte, die Stange bleibt über der Fußmitte.',
      'Drücke dich wieder nach oben.',
    ],
    tips: [
      'Beginne mit einer leeren, leichten Stange.',
      'Lass die Stange nach vorne fallen, wenn du das Gleichgewicht verlierst.',
    ],
  },
  kniebeuge_zercher: {
    clip: 'zercher-squat',
    steps: [
      'Lege die Stange in die Armbeugen und halte die Hände vor der Brust zusammen.',
      'Stelle dich etwas breiter als schulterbreit hin und spanne den Bauch an.',
      'Beuge Knie und Hüfte und halte den Oberkörper aufrecht.',
      'Drücke dich über den ganzen Fuß nach oben.',
    ],
    tips: [
      'Ein Polster um die Stange schont die Arme.',
      'Halte die Stange nah am Körper.',
    ],
  },
  kniebeuge_multipresse: {
    clip: 'smith-machine-squat',
    steps: [
      'Lege die Stange auf den oberen Rücken und drehe sie aus der Sicherung.',
      'Stelle die Füße etwa schulterbreit und ein kleines Stück nach vorne.',
      'Beuge Knie und Hüfte, bis die Oberschenkel etwa waagerecht sind.',
      'Drücke dich über den ganzen Fuß nach oben.',
    ],
    tips: [
      'Stelle die Sicherheitsanschläge knapp unter deine tiefste Position.',
      'Halte die Knie in Richtung der Zehen.',
    ],
  },
  kniebeuge_kh: {
    clip: 'dumbbell-squat',
    steps: [
      'Stelle dich schulterbreit hin, die Kurzhanteln hängen neben dem Körper.',
      'Spanne den Bauch an.',
      'Beuge Knie und Hüfte, bis die Oberschenkel etwa waagerecht sind.',
      'Drücke dich über den ganzen Fuß nach oben.',
    ],
    tips: [
      'Halte die Brust aufrecht und die Fersen am Boden.',
      'Halte die Knie in Richtung der Zehen.',
    ],
  },
  goblet_squat: {
    clip: 'goblet-squat',
    steps: [
      'Halte eine Kurzhantel senkrecht mit beiden Händen vor der Brust.',
      'Stelle dich etwas breiter als schulterbreit hin, die Zehen zeigen leicht nach außen.',
      'Beuge Knie und Hüfte, die Ellbogen gehen zwischen die Knie.',
      'Drücke dich über den ganzen Fuß nach oben.',
    ],
    tips: [
      'Halte die Hantel nah an der Brust.',
      'Mit einer Kettlebell geht es genauso.',
    ],
  },
  sumo_kniebeuge_kh: {
    clip: 'dumbbell-plie-squat',
    steps: [
      'Stelle dich deutlich breiter als schulterbreit hin, die Zehen zeigen nach außen.',
      'Halte eine Kurzhantel mit beiden Händen zwischen den Beinen.',
      'Beuge die Knie nach außen und senke dich gerade nach unten.',
      'Drücke dich über den ganzen Fuß nach oben.',
    ],
    tips: [
      'Halte die Knie in Richtung der Zehen.',
      'Bleib mit dem Oberkörper aufrecht.',
    ],
  },
  kniebeuge_koerpergewicht: {
    clip: 'bodyweight-squat',
    steps: [
      'Stelle dich etwa schulterbreit hin.',
      'Schiebe die Hüfte nach hinten und strecke die Arme nach vorne.',
      'Beuge die Knie, bis die Oberschenkel etwa waagerecht sind.',
      'Drücke dich über den ganzen Fuß nach oben.',
    ],
    tips: [
      'Halte die Fersen am Boden.',
      'Lass die Knie nicht nach innen kippen.',
    ],
  },
  sprungkniebeuge: {
    clip: 'jump-squat',
    steps: [
      'Stelle dich etwa schulterbreit hin.',
      'Beuge Knie und Hüfte.',
      'Springe kräftig nach oben.',
      'Lande weich mit gebeugten Knien und gehe direkt in die nächste Wiederholung.',
    ],
    tips: [
      'Lande leise über den ganzen Fuß.',
      'Höre auf, sobald die Sprünge unsauber werden.',
    ],
  },
  thruster_kettlebell: {
    clip: 'kettlebell-thruster',
    steps: [
      'Halte die Kettlebells vor den Schultern und stelle dich schulterbreit hin.',
      'Beuge Knie und Hüfte zu einer tiefen Kniebeuge.',
      'Stehe kräftig auf und drücke die Kettlebells dabei über den Kopf.',
      'Senke sie zurück zu den Schultern.',
    ],
    tips: [
      'Mache aus Kniebeuge und Drücken eine flüssige Bewegung.',
      'Trage das Gewicht einer Kettlebell ein.',
    ],
  },
  ausfallschritte_langhantel: {
    clip: 'barbell-lunge',
    steps: [
      'Lege die Stange auf den oberen Rücken und stelle dich hüftbreit hin.',
      'Mache einen großen Schritt nach vorne.',
      'Senke das hintere Knie bis kurz über den Boden.',
      'Drücke dich mit dem vorderen Bein zurück in den Stand.',
    ],
    tips: [
      'Halte den Oberkörper aufrecht.',
      'Übe zuerst ohne Gewicht, bis du sicher stehst.',
    ],
  },
  ausfallschritte_gehend_langhantel: {
    clip: 'barbell-walking-lunge',
    steps: [
      'Lege die Stange auf den oberen Rücken und stelle dich hüftbreit hin.',
      'Mache einen großen Schritt nach vorne und senke das hintere Knie bis kurz über den Boden.',
      'Drücke dich über das vordere Bein hoch.',
      'Gehe mit dem hinteren Bein direkt in den nächsten Schritt.',
    ],
    tips: [
      'Achte auf genug freien Platz vor dir.',
      'Halte die Füße hüftbreit, dann bleibst du stabil.',
    ],
  },
  ausfallschritte_gehend: {
    clip: 'bodyweight-walking-lunge',
    steps: [
      'Stelle dich aufrecht hin, die Hände liegen an der Hüfte.',
      'Mache einen großen Schritt nach vorne und senke das hintere Knie bis kurz über den Boden.',
      'Drücke dich über das vordere Bein hoch.',
      'Gehe mit dem hinteren Bein direkt in den nächsten Schritt.',
    ],
    tips: [
      'Halte den Oberkörper aufrecht.',
      'Lass das vordere Knie nicht nach innen kippen.',
    ],
  },
  ausfallschritte_rueckwaerts: {
    clip: 'dumbbell-reverse-lunge',
    steps: [
      'Stelle dich hüftbreit hin, die Kurzhanteln hängen neben dem Körper.',
      'Mache einen großen Schritt nach hinten.',
      'Senke das hintere Knie bis kurz über den Boden.',
      'Drücke dich mit dem vorderen Bein zurück in den Stand.',
    ],
    tips: [
      'Lass das Gewicht auf dem vorderen Fuß.',
      'Für die Knie ist das oft angenehmer als der Schritt nach vorne.',
    ],
  },
  bulgarian_split_squat_multipresse: {
    clip: 'smith-machine-bulgarian-split-squat',
    steps: [
      'Stelle eine Bank hinter dich und lege die Stange auf den oberen Rücken.',
      'Lege einen Fuß mit dem Spann auf die Bank, der andere steht weit genug vorne.',
      'Senke das hintere Knie Richtung Boden.',
      'Drücke dich mit dem vorderen Bein nach oben.',
    ],
    tips: [
      'Suche die richtige Fußposition zuerst ohne Gewicht.',
      'Trainiere beide Seiten gleich oft.',
    ],
  },
  ausfallschritt_spruenge: {
    clip: 'split-squat-jump',
    steps: [
      'Gehe in einen Ausfallschritt, beide Knie sind gebeugt.',
      'Springe kräftig nach oben.',
      'Wechsle in der Luft die Beine.',
      'Lande weich im Ausfallschritt.',
    ],
    tips: [
      'Lande leise und mit gebeugten Knien.',
      'Höre auf, sobald du unsicher landest.',
    ],
  },
  step_ups_langhantel: {
    clip: 'barbell-step-up',
    steps: [
      'Lege die Stange auf den oberen Rücken und stelle dich vor eine stabile Bank.',
      'Stelle einen Fuß ganz auf die Bank.',
      'Drücke dich mit diesem Bein nach oben.',
      'Steige kontrolliert wieder ab.',
    ],
    tips: [
      'Stoße dich mit dem unteren Fuß möglichst wenig ab.',
      'Die Bank darf nicht wackeln oder rutschen.',
    ],
  },
  step_ups_kh: {
    clip: 'dumbbell-step-up',
    steps: [
      'Halte die Kurzhanteln neben dem Körper und stelle dich vor eine stabile Bank.',
      'Stelle einen Fuß ganz auf die Bank.',
      'Drücke dich mit diesem Bein nach oben.',
      'Steige kontrolliert wieder ab.',
    ],
    tips: [
      'Stoße dich mit dem unteren Fuß möglichst wenig ab.',
      'Halte den Oberkörper aufrecht.',
    ],
  },
  sternspruenge: {
    clip: 'star-jump',
    steps: [
      'Stelle dich hüftbreit hin und beuge die Knie.',
      'Springe kräftig nach oben.',
      'Strecke Arme und Beine in der Luft zur Seite.',
      'Lande weich mit gebeugten Knien und geschlossenen Beinen.',
    ],
    tips: [
      'Lande leise über den ganzen Fuß.',
      'Höre auf, sobald die Sprünge unsauber werden.',
    ],
  },
  kreuzheben_trap_bar: {
    clip: 'trap-bar-deadlift',
    steps: [
      'Stelle dich mittig in die Stange, die Füße stehen hüftbreit.',
      'Beuge Knie und Hüfte, fasse die Griffe und mache den Rücken gerade.',
      'Drücke dich vom Boden weg, bis du aufrecht stehst.',
      'Senke das Gewicht kontrolliert ab.',
    ],
    tips: [
      'Spanne den Bauch an, bevor du ziehst.',
      'Lass die Arme gestreckt.',
    ],
  },
  kreuzheben_kabel: {
    clip: 'cable-deadlift',
    steps: [
      'Stelle beide Rollen nach unten und dich mittig zwischen die Kabeltürme.',
      'Beuge Knie und Hüfte, fasse die Griffe und mache den Rücken gerade.',
      'Strecke Knie und Hüfte, bis du aufrecht stehst.',
      'Senke dich kontrolliert ab.',
    ],
    tips: [
      'Halte die Arme gestreckt.',
      'Lehne dich oben nicht nach hinten.',
    ],
  },
  kreuzheben_sumo: {
    clip: 'sumo-deadlift',
    steps: [
      'Stelle dich breit vor die Stange, die Zehen zeigen nach außen.',
      'Fasse die Stange zwischen den Beinen und mache den Rücken gerade.',
      'Drücke die Knie nach außen und stehe auf, die Stange bleibt nah am Körper.',
      'Senke sie kontrolliert ab.',
    ],
    tips: [
      'Halte die Knie in Richtung der Zehen.',
      'Hebe Hüfte und Schultern gleichzeitig.',
    ],
  },
  kreuzheben_gestreckt: {
    clip: 'barbell-stiff-leg-deadlift',
    steps: [
      'Stelle dich hüftbreit hin und halte die Stange vor den Oberschenkeln.',
      'Schiebe die Hüfte nach hinten, die Knie bleiben fast gestreckt.',
      'Senke die Stange nah an den Beinen, solange der Rücken gerade bleibt.',
      'Richte dich über die Hüfte wieder auf.',
    ],
    tips: [
      'Gehe nur so tief, wie es deine Beweglichkeit erlaubt.',
      'Runde den Rücken nicht.',
    ],
  },
  kreuzheben_gestreckt_kh: {
    clip: 'dumbbell-stiff-leg-deadlift',
    steps: [
      'Stelle dich hüftbreit hin und halte die Kurzhanteln vor den Oberschenkeln.',
      'Schiebe die Hüfte nach hinten, die Knie bleiben fast gestreckt.',
      'Senke die Hanteln nah an den Beinen, solange der Rücken gerade bleibt.',
      'Richte dich über die Hüfte wieder auf.',
    ],
    tips: [
      'Die Bewegung kommt aus der Hüfte, nicht aus dem Rücken.',
      'Halte die Hanteln nah am Körper.',
    ],
  },
  kreuzheben_einbeinig: {
    clip: 'single-leg-dumbbell-deadlift',
    steps: [
      'Stelle dich auf ein Bein und beuge das Knie leicht.',
      'Neige den Oberkörper nach vorne und strecke das andere Bein nach hinten.',
      'Senke das Gewicht, bis der Rücken fast waagerecht ist.',
      'Richte dich über die Hüfte wieder auf.',
    ],
    tips: [
      'Halte die Hüfte gerade, ohne sie aufzudrehen.',
      'Halte dich leicht fest, wenn das Gleichgewicht fehlt.',
    ],
  },
  good_mornings: {
    clip: 'good-morning',
    steps: [
      'Lege die Stange auf den oberen Rücken und stelle dich hüftbreit hin.',
      'Beuge die Knie leicht und spanne den Bauch an.',
      'Schiebe die Hüfte nach hinten und neige den Oberkörper mit geradem Rücken nach vorne.',
      'Richte dich über die Hüfte wieder auf.',
    ],
    tips: [
      'Beginne mit der leeren Stange.',
      'Gehe nur so tief, wie der Rücken gerade bleibt.',
    ],
  },
  beinbeuger_sitzend: {
    clip: 'seated-leg-curl',
    steps: [
      'Stelle Lehne und Polster so ein, dass die Knie auf Höhe der Drehachse sind.',
      'Das Polster liegt knapp über den Fersen, die Oberschenkel sind fixiert.',
      'Beuge die Knie so weit wie möglich.',
      'Lass das Gewicht kontrolliert zurück.',
    ],
    tips: [
      'Halte den Rücken an der Lehne.',
      'Strecke die Beine langsam, ohne das Gewicht abzusetzen.',
    ],
  },
  kettlebell_swing: {
    clip: 'one-arm-kettlebell-swing',
    steps: [
      'Stelle dich etwas breiter als schulterbreit hin und fasse die Kettlebell mit einer Hand.',
      'Schiebe die Hüfte nach hinten und schwinge das Gewicht zwischen die Beine.',
      'Strecke die Hüfte kräftig, die Kettlebell schwingt bis auf Brusthöhe.',
      'Lass sie zurückschwingen und wiederhole.',
    ],
    tips: [
      'Der Schwung kommt aus der Hüfte, nicht aus dem Arm.',
      'Halte den Rücken gerade und wechsle die Seite.',
    ],
  },
  glute_bridge_langhantel: {
    clip: 'barbell-glute-bridge',
    steps: [
      'Lege dich auf den Rücken, stelle die Füße auf und lege die gepolsterte Stange auf die Hüfte.',
      'Halte die Stange mit den Händen fest.',
      'Drücke die Hüfte nach oben, bis Oberkörper und Oberschenkel eine Linie bilden.',
      'Senke sie kontrolliert ab.',
    ],
    tips: [
      'Drücke über die Fersen.',
      'Spanne das Gesäß oben an, ohne ins Hohlkreuz zu gehen.',
    ],
  },
  glute_bridge: {
    clip: 'glute-bridge',
    steps: [
      'Lege dich auf den Rücken und stelle die Füße hüftbreit auf.',
      'Drücke die Hüfte nach oben, bis Oberkörper und Oberschenkel eine Linie bilden.',
      'Spanne das Gesäß oben kurz an.',
      'Senke die Hüfte kontrolliert ab.',
    ],
    tips: [
      'Drücke über die Fersen.',
      'Halte die Knie hüftbreit.',
    ],
  },
  glute_bridge_einbeinig: {
    clip: 'single-leg-glute-bridge',
    steps: [
      'Lege dich auf den Rücken, stelle einen Fuß auf und strecke das andere Bein nach oben.',
      'Drücke die Hüfte mit dem aufgestellten Bein nach oben.',
      'Halte oben kurz.',
      'Senke die Hüfte kontrolliert ab.',
    ],
    tips: [
      'Halte das Becken gerade.',
      'Trainiere beide Seiten gleich oft.',
    ],
  },
  glute_kickbacks: {
    clip: 'glute-kickback',
    steps: [
      'Gehe in den Vierfüßlerstand, die Hände stehen unter den Schultern.',
      'Hebe ein Bein mit gebeugtem Knie nach hinten oben.',
      'Spanne das Gesäß oben kurz an.',
      'Senke das Bein kontrolliert ab.',
    ],
    tips: [
      'Halte den unteren Rücken ruhig.',
      'Trainiere beide Seiten gleich oft.',
    ],
  },
  cable_pull_through: {
    clip: 'cable-pull-through',
    steps: [
      'Befestige das Seil an der unteren Rolle und stelle dich mit dem Rücken zum Kabelturm.',
      'Fasse das Seil zwischen den Beinen und gehe ein Stück nach vorne.',
      'Schiebe die Hüfte mit geradem Rücken nach hinten.',
      'Strecke die Hüfte, bis du aufrecht stehst.',
    ],
    tips: [
      'Die Arme halten nur das Seil.',
      'Beuge die Knie nur leicht.',
    ],
  },
  wadenheben_beinpresse: {
    clip: 'leg-press-calf-raise',
    steps: [
      'Setze dich in die Beinpresse und stelle die Fußballen auf den unteren Rand der Platte.',
      'Strecke die Beine fast ganz.',
      'Drücke die Platte mit den Fußballen weg.',
      'Lass die Fersen kontrolliert zurück, bis du eine Dehnung spürst.',
    ],
    tips: [
      'Lass die Sicherung der Beinpresse eingerastet, wenn das möglich ist.',
      'Drücke die Knie nicht ganz durch.',
    ],
  },
  wadenheben_kh: {
    clip: 'standing-dumbbell-calf-raise',
    steps: [
      'Stelle dich mit den Fußballen auf eine Stufe und halte die Kurzhanteln neben dem Körper.',
      'Senke die Fersen unter die Stufe.',
      'Drücke dich so hoch wie möglich auf die Zehenspitzen.',
      'Senke die Fersen kontrolliert ab.',
    ],
    tips: [
      'Halte oben kurz.',
      'Wippe nicht, sondern bewege dich langsam.',
    ],
  },
  crunches: {
    clip: 'crunch',
    steps: [
      'Lege dich auf den Rücken, stelle die Füße auf und halte die Hände locker am Kopf.',
      'Rolle Kopf und Schultern vom Boden hoch.',
      'Halte die Spannung im Bauch kurz.',
      'Senke dich kontrolliert ab.',
    ],
    tips: [
      'Ziehe nicht mit den Händen am Kopf.',
      'Der untere Rücken bleibt am Boden.',
    ],
  },
  reverse_crunches: {
    clip: 'reverse-crunch',
    steps: [
      'Lege dich auf den Rücken und hebe die Beine mit gebeugten Knien an.',
      'Ziehe die Knie Richtung Brust.',
      'Hebe das Becken dabei ein Stück vom Boden.',
      'Senke es kontrolliert ab.',
    ],
    tips: [
      'Rolle das Becken mit dem Bauch ein, statt mit den Beinen zu schwingen.',
      'Senke die Beine nur so weit, wie der untere Rücken am Boden bleibt.',
    ],
  },
  fahrrad_crunches: {
    clip: 'bicycle-crunch',
    steps: [
      'Lege dich auf den Rücken, hebe die Schultern an und halte die Hände locker am Kopf.',
      'Ziehe ein Knie heran und drehe den gegenüberliegenden Ellbogen dorthin.',
      'Strecke das andere Bein.',
      'Wechsle die Seiten in ruhigem Tempo.',
    ],
    tips: [
      'Drehe den Oberkörper, nicht nur die Arme.',
      'Zähle die Wiederholungen je Seite.',
    ],
  },
  crunches_diagonal: {
    clip: 'cross-body-crunch',
    steps: [
      'Lege dich auf den Rücken, stelle die Füße auf und halte die Hände locker am Kopf.',
      'Rolle dich hoch und drehe einen Ellbogen zum gegenüberliegenden Knie.',
      'Senke dich kontrolliert ab.',
      'Wechsle dann die Seite.',
    ],
    tips: [
      'Ziehe nicht am Kopf.',
      'Zähle die Wiederholungen je Seite.',
    ],
  },
  sit_ups: {
    clip: 'sit-up',
    steps: [
      'Lege dich auf den Rücken und stelle die Füße auf.',
      'Rolle dich mit dem Bauch hoch, bis du aufrecht sitzt.',
      'Rolle dich langsam Wirbel für Wirbel wieder ab.',
    ],
    tips: [
      'Hole keinen Schwung mit den Armen.',
      'Spürst du es vor allem im unteren Rücken, mache lieber Crunches.',
    ],
  },
  klappmesser: {
    clip: 'jackknife-sit-up',
    steps: [
      'Lege dich gestreckt auf den Rücken, die Arme zeigen über den Kopf.',
      'Hebe Oberkörper und gestreckte Beine gleichzeitig an.',
      'Führe Hände und Füße über der Hüfte zusammen.',
      'Senke alles kontrolliert ab.',
    ],
    tips: [
      'Beuge die Knie, wenn es zu schwer ist.',
      'Bewege dich ruhig und ohne Schwung.',
    ],
  },
  crunches_zehen: {
    clip: 'toe-toucher',
    steps: [
      'Lege dich auf den Rücken und strecke die Beine senkrecht nach oben.',
      'Strecke die Arme zu den Füßen.',
      'Hebe die Schultern vom Boden und schiebe die Hände Richtung Zehen.',
      'Senke die Schultern kontrolliert ab.',
    ],
    tips: [
      'Halte die Beine ruhig.',
      'Beuge die Knie leicht, wenn die Beinrückseite spannt.',
    ],
  },
  fersenberuehrungen: {
    clip: 'alternating-heel-touch',
    steps: [
      'Lege dich auf den Rücken und stelle die Füße auf.',
      'Hebe Kopf und Schultern leicht an.',
      'Neige dich zur Seite und schiebe die Hand zur Ferse.',
      'Wechsle dann die Seite.',
    ],
    tips: [
      'Lass die Schultern die ganze Zeit angehoben.',
      'Zähle die Wiederholungen je Seite.',
    ],
  },
  beinheben_liegend: {
    clip: 'lying-leg-raise',
    steps: [
      'Lege dich flach auf eine Bank oder den Boden und halte dich fest.',
      'Hebe die gestreckten Beine an, bis sie senkrecht stehen.',
      'Senke sie langsam ab.',
      'Stoppe, bevor der untere Rücken abhebt.',
    ],
    tips: [
      'Drücke den unteren Rücken fest auf die Unterlage.',
      'Beuge die Knie, wenn es zu schwer ist.',
    ],
  },
  beinheben_stuetz: {
    clip: 'captains-chair-leg-raise',
    steps: [
      'Stütze die Unterarme auf die Polster und lehne den Rücken an.',
      'Lass die Beine gestreckt hängen.',
      'Hebe sie an, bis sie etwa waagerecht sind.',
      'Senke sie kontrolliert ab.',
    ],
    tips: [
      'Ziehe die Schultern nach unten.',
      'Beuge die Knie, wenn es zu schwer ist.',
    ],
  },
  dead_bug: {
    clip: 'dead-bug',
    steps: [
      'Lege dich auf den Rücken, strecke die Arme nach oben und beuge Hüfte und Knie im rechten Winkel.',
      'Senke einen Arm und das gegenüberliegende Bein Richtung Boden.',
      'Führe beide kontrolliert zurück.',
      'Wechsle dann die Seite.',
    ],
    tips: [
      'Drücke den unteren Rücken die ganze Zeit in den Boden.',
      'Zähle die Wiederholungen je Seite.',
    ],
  },
  mountain_climbers: {
    clip: 'mountain-climber',
    steps: [
      'Gehe in die Liegestützposition, die Hände stehen unter den Schultern.',
      'Ziehe ein Knie Richtung Brust.',
      'Wechsle die Beine in zügigem Tempo.',
      'Halte den Körper dabei in einer Linie.',
    ],
    tips: [
      'Lass die Hüfte nicht nach oben wandern.',
      'Zähle die Wiederholungen je Bein.',
    ],
  },
  plank: {
    clip: 'plank',
    steps: [
      'Stütze dich auf die Unterarme, die Ellbogen stehen unter den Schultern.',
      'Hebe die Hüfte, bis der Körper eine gerade Linie bildet.',
      'Spanne Bauch und Gesäß an und halte die Position.',
      'Atme ruhig weiter.',
    ],
    tips: [
      'Lass die Hüfte weder durchhängen noch nach oben wandern.',
      'Beende den Satz, sobald du die Linie nicht mehr halten kannst.',
    ],
  },
  side_plank: {
    clip: 'side-plank',
    steps: [
      'Lege dich auf die Seite und stütze die Hand unter der Schulter auf.',
      'Hebe die Hüfte, bis der Körper eine gerade Linie bildet.',
      'Halte die Position und atme ruhig.',
      'Wechsle dann die Seite.',
    ],
    tips: [
      'Auf dem Unterarm ist es leichter und für das Handgelenk angenehmer.',
      'Trage die Zeit je Seite ein.',
    ],
  },
  bauchroller: {
    clip: 'ab-wheel-rollout',
    steps: [
      'Knie dich hin und fasse die Griffe des Bauchrollers.',
      'Spanne Bauch und Gesäß an.',
      'Rolle langsam nach vorne, solange der Rücken gerade bleibt.',
      'Ziehe dich mit dem Bauch zurück.',
    ],
    tips: [
      'Rolle am Anfang nur ein kurzes Stück.',
      'Stoppe, bevor die Hüfte durchhängt.',
    ],
  },
  russian_twists: {
    clip: 'russian-twist',
    steps: [
      'Setze dich hin, beuge die Knie und lehne den Oberkörper leicht zurück.',
      'Halte die Hände vor der Brust zusammen.',
      'Drehe den Oberkörper zu einer Seite.',
      'Drehe dich kontrolliert zur anderen Seite.',
    ],
    tips: [
      'Halte den Rücken gerade.',
      'Zähle die Wiederholungen je Seite.',
    ],
  },
  seitbeugen_kh: {
    clip: 'dumbbell-side-bend',
    steps: [
      'Stelle dich hüftbreit hin und halte eine Kurzhantel an einer Seite.',
      'Neige den Oberkörper langsam zur Hantel.',
      'Richte dich mit dem seitlichen Bauch wieder auf.',
      'Wechsle nach dem Satz die Seite.',
    ],
    tips: [
      'Neige dich nur zur Seite, nicht nach vorne.',
      'Halte nur auf einer Seite Gewicht.',
    ],
  },
  pallof_press: {
    clip: 'pallof-press',
    steps: [
      'Stelle die Rolle auf Brusthöhe und dich seitlich zum Kabelturm.',
      'Halte den Griff mit beiden Händen vor der Brust.',
      'Strecke die Arme nach vorne, ohne dich zum Kabel zu drehen.',
      'Führe die Hände kontrolliert zurück.',
    ],
    tips: [
      'Gehe weiter vom Turm weg, damit das Kabel gespannt bleibt.',
      'Trainiere beide Seiten gleich oft.',
    ],
  },
  holzhacker_kabel: {
    clip: 'standing-cable-wood-chop',
    steps: [
      'Stelle die Rolle nach oben und dich seitlich zum Kabelturm.',
      'Fasse den Griff mit beiden Händen und strecke die Arme.',
      'Ziehe ihn schräg nach unten zur anderen Seite und drehe den Oberkörper mit.',
      'Führe ihn kontrolliert zurück.',
    ],
    tips: [
      'Die Drehung kommt aus dem Rumpf, nicht aus den Armen.',
      'Trainiere beide Seiten gleich oft.',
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
