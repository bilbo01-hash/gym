# Gym-App

Trainings-App als PWA für das iPhone. Komplett auf Deutsch, offline, ohne Login und Server.
Der Besitzer programmiert kaum: technische Entscheidungen selbst treffen und kurz auf Deutsch erklären.
Dieses Repository ist öffentlich. Keine persönlichen Angaben und keine Trainingsdaten hineinschreiben.

Animationen und Muskeln sind für alle 183 Übungen gebaut. Quellen, Lizenzen und Zuordnungen stehen in
[PLAN-ANIMATIONEN.md](PLAN-ANIMATIONEN.md). Vor Änderungen an `js/media.js` oder `media/` dort nachlesen.

## Feste Regeln

1. **Updates dürfen niemals Trainingsdaten löschen.**
   - Migrationen in `js/db.js` nur anhängen, bestehende nie ändern. Nur hinzufügen, nie Stores löschen.
   - Zu jeder neuen Migration gehört ein Eintrag in `DATA_MIGRATIONS` (`js/backup.js`), damit alte Exportdateien lesbar bleiben, und ein Test.
   - Ein laufendes Training muss jede Migration überstehen.
   - Der Datenbankname `gym-app` bleibt für immer gleich. Die Web-Adresse auch: An ihr hängen die Daten.
2. **Jeder Satz ist ein eigener Datensatz** und wird sofort gespeichert. Erfolg erst zeigen, wenn die Datenbank bestätigt hat.
3. **Übungs-IDs im Katalog nie ändern oder wiederverwenden.** Neue Übungen anhängen und `CATALOG_VERSION` erhöhen.
   Jede neue Übung braucht auch einen Eintrag in `js/media.js` und eine Bewegungsart in `js/coach-rules.js` (beides wird von `tests/` geprüft).
   Dazu Suchbegriffe in `js/search.js` und eine Einstufung in `js/coach-rules.js` (Grundübung, `LESS_COMMON` oder `ON_REQUEST`), auch das prüfen die Tests.
4. Trainings enthalten eine Kopie des Plantags. Planänderungen ändern den Verlauf nie.
5. Oberfläche: große Tasten (mindestens 44 px, wichtige 52 px und mehr), wichtige Aktionen unten, dunkel, wenig Tippen.
6. Texte immer über `h()` einsetzen, nie Nutzertext als HTML.
7. Jeden funktionierenden Stand in Git sichern.
8. Dateien in `media/` nie unter gleichem Namen austauschen: Installierte Apps laden sie nur einmal. Neue Fassung, neuer Name.
9. Der Coach arbeitet nur mit festen Regeln und ändert nie etwas ohne Bestätigung. Grenzwerte stehen nur in `js/coach-rules.js`.

## Veröffentlichen

1. Neue Dateien in `FILES` in `sw.js` eintragen, neue Animationen in `CLIPS`.
   Neue Animationen müssen vorher auf die dunkle Kartenfarbe umgefärbt werden, siehe `PLAN-ANIMATIONEN.md`.
2. Tests ausführen (siehe unten).
3. Version in `version.js` erhöhen. Ohne neue Version bekommen installierte Apps kein Update.
4. Committen und pushen. Veröffentlicht wird nur mit OK des Besitzers.

## Testen

Auf dem PC gibt es weder Node noch Python, deshalb läuft alles mit PowerShell und Browser.

- App starten: Konfiguration `gym-app` in `.claude/launch.json`, dann http://localhost:8123/
- Logiktests: http://localhost:8123/tests/ (eigene Testdatenbank, echte Daten bleiben unberührt)
- Ist Port 8123 belegt: `tools/server.ps1 -Port 8124` starten.
- Offline und Updates: `powershell -ExecutionPolicy Bypass -File tools/offline-test.ps1`
- iPhone-Abstände, Tastatur und Safari nachgestellt: `powershell -ExecutionPolicy Bypass -File tools/iphone-test.ps1` (mit `-Bilder Ordner` auch Bildschirmfotos).
- Auf localhost ist der Service Worker aus, damit man immer den neuesten Code sieht. Mit `?sw=1` einschalten.
  Der eingebaute Browser der Claude-App ist dafür ungeeignet, dafür gibt es das Skript.

## Stand (30.12.2026)

- Version 1.0.0 war die erste veröffentlichte Version: Pläne, Training mit einzeln gespeicherten Sätzen,
  Pausentimer, Verlauf, 51 Übungen und eigene, Export und Import, Offline-Betrieb, Updates.
- Adresse der App: https://bilbo01-hash.github.io/gym/ (nie ändern, daran hängen die Daten)
- Repository: https://github.com/bilbo01-hash/gym
- Vom Besitzer auf dem iPhone ausprobiert: Installation und Offline-Start bestätigt, sonst fiel nichts auf.
- **Version 1.1.0:** Animationen, „Technik“ und Vorschaubilder für die fünf Übungen von Oberkörper A,
  Körperfigur für alle Übungen und Trainingstage. Am PC getestet, auch offline und als Update von 1.0.0 mitten im Training.
  Vom Besitzer auf dem iPhone getestet: „Alles passt“ (Prüfliste in `PLAN-ANIMATIONEN.md`).
- **Version 1.2.0:** Animationen und Anleitungen für alle 51 Übungen. Am PC getestet: jede Übung angesehen, offline,
  Update von 1.1.0 mitten im Training, Export und Import. Welche Version online ist, zeigt `version.js` unter der App-Adresse.
- **Version 1.3.0:** Vorschaubilder im Tab „Übungen“, in der Übungsauswahl und im Plan, von dort geht es zur Technik.
  Muskeln sind fest eingetragen, die Muskelauswahl ist weg. Am PC getestet (iPhone-Größe, offline, Update von 1.2.0
  mitten im Training). Auf dem iPhone noch nicht geprüft.
- **Version 1.3.1:** Vorschaubilder auch im Verlauf und in der Übersicht „Übung 1 von 5“. Startseite, Tageskarten und
  die Taste „Weiter“ bleiben bewusst ohne Übungsbilder.
- **Version 1.4.0:** Coach Teil A, „Plan prüfen“: Sätze pro Muskel, Dauer, Hinweise mit Vorschlägen, Übernehmen, Ignorieren,
  Rückgängig, freiwillige Wochentage. Am PC getestet (iPhone-Größe, offline). Veröffentlicht am 26.12.2026, vom Besitzer auf dem iPhone noch nicht ausprobiert.
- **Version 1.5.0:** Coach Teil B, „Plan erstellen“, dazu Favoriten (Stern) und Wünsche zu Tagen und Geräten. Am PC getestet
  (iPhone-Größe, offline). Veröffentlicht am 26.12.2026, vom Besitzer auf dem iPhone noch nicht ausprobiert.
- **Version 1.6.0:** Streak mit Jokern, Jahreskalender, feste Trainingstage und Pausen. Am PC getestet (iPhone-Größe, offline,
  Update von 1.5.0 mitten im Training, Export und Import). Veröffentlicht am 26.12.2026, vom Besitzer auf dem iPhone noch nicht ausprobiert.
- **Version 1.7.0:** Steigerungs-Helfer, Fortschrittskurve, Rekorde, Zusammenfassung nach dem Training, eigene Halteübungen und
  unterstützte Übungen. Am PC getestet (iPhone-Größe, offline, Update von 1.6.0 mitten im Training, Export und Import).
  Veröffentlicht am 26.12.2026, vom Besitzer auf dem iPhone noch nicht ausprobiert.
- **Version 1.7.1:** Leerer Streifen unter der Menüleiste und verblasste Überschrift auf dem iPhone behoben, siehe „iPhone-Bildschirm“.
  Am PC mit nachgestellten Abständen geprüft. Veröffentlicht am 26.12.2026, die Wirkung auf dem iPhone ist noch nicht bestätigt.

- **Version 1.8.0:** Neues schwarz-blaues Design, Schritt 1 von 3: zentrale Werte, Schrift, Bausteine, Menüleiste, neue Animationen, Startseite,
  Training mit Pause im Eingabebereich. Am PC getestet (iPhone-Größe, offline, Update von 1.7.1 mitten im Training). Veröffentlicht am 26.12.2026, vom Besitzer auf dem iPhone noch nicht getestet.
- **Version 1.9.0:** Neues Design, Schritt 2 von 3: Pläne mit Tageskacheln, neue Ansicht eines Trainingstags mit kleinen Kurven und „Training starten“,
  Plan-Check, Plan erstellen. Am PC getestet (iPhone-Größe, offline). Veröffentlicht am 26.12.2026, vom Besitzer auf dem iPhone noch nicht getestet.
- **Version 1.10.0:** Neues Design, Schritt 3 von 3: Verlauf, Kurve, Übungen, Technik, Einstellungen, Fenster und Meldungen. Am PC getestet
  (iPhone-Größe, offline, Update von 1.9.0 mitten im Training). Veröffentlicht am 26.12.2026, vom Besitzer auf dem iPhone noch nicht getestet.
- **Version 1.11.0:** Pläne löschen per Wischen von rechts nach links, mit Rückfrage. Am PC mit nachgestellter Berührung getestet,
  auch offline und als Update von 1.10.0 mitten im Training. Veröffentlicht am 26.12.2026, vom Besitzer auf dem iPhone noch nicht getestet.
- **Version 1.12.0:** 132 neue Übungen, jetzt 183 (Liste in `PLAN-ANIMATIONEN.md`). Texte der neuen selbst geschrieben. Suche kennt englische und andere Namen.
  Coach bevorzugt Grundübungen. Am PC getestet (iPhone-Größe, offline, Update von 1.11.0 mitten im Training). Veröffentlicht am 28.12.2026, vom Besitzer auf dem iPhone noch nicht getestet.
- **Version 1.13.0:** Laufendes Training spontan anpassen: hinzufügen, später machen, tauschen (auch mitten in der Übung), überspringen, mit offenen Übungen
  beenden, danach einmalige Frage zum Plan. Behoben: Beenden während der Pause führte auf die Startseite statt in den Verlauf. Am PC getestet (iPhone-Größe,
  offline, Update von 1.12.0 mitten im Training, Export und Import). Veröffentlicht am 28.12.2026, vom Besitzer auf dem iPhone noch nicht getestet.
- **Version 1.14.0:** Gewicht steigern nur noch nach dem letzten Satz (Regeln unter „Fortschritt“), Einstellung „ein Satz / alle Sätze“ entfernt, Texte zum Ziel angepasst.
  Am PC getestet (iPhone-Größe, offline, Update von 1.13.0 mitten im Training mit vorgemerkter Steigerung). Veröffentlicht am 30.12.2026, vom Besitzer auf dem iPhone noch nicht getestet.

## Design

Schwarz-blau, seit 1.10.0 überall. Die Vorlagen liegen nur lokal in `gym-design/` (von Git ausgeschlossen, **nie hochladen**). Regeln für jede neue Seite:
- **Eine Stelle für Werte:** Farben, Schriftgrößen und Radien stehen nur oben in `css/app.css` unter `:root`. Weiter unten und in `js/` nur `var(--…)`.
- **Bausteine statt Eigenbau** (`js/ui.js`): `card` (Arten `tight`, `rows`, `feature`), `button`, `roundButton`, `row`, `header`, `topBar`, `segments`
  (Umschalter mit 2 bis 4 Feldern), `chips` (Filter und Mehrfachauswahl), `stepper`, `openSheet`, `emptyState`, `toast`.
- **Aufbau:** Hauptseiten haben einen großen Titel und rechts höchstens einen runden Knopf, Unterseiten `topBar` und den Titel darunter. Was zusammengehört,
  liegt in einer Karte, Überschriften stehen darüber oder darin. Pro Bildschirm eine blaue Haupttaste, sie steht unten.
- **Ohne Menüleiste** (Klasse `no-tabs` in `js/app.js`): Trainingstag, Plan-Check, Kurve. Die Technik ist ein Fenster über den ganzen Bildschirm
  (`openSheet` mit `full`), damit Eingaben und Scrollposition darunter erhalten bleiben.
- **Farben:** Blau = trainiert, erledigt, Hauptmuskel. Hellblau = Hilfsmuskel. Gelb = Hinweis, Joker, Rekord. Rot = ausgefallen, Fehler, löschen.
  Weiß = aktuell, heute, neues Gewicht. Nie Farbe allein, immer mit Text, Form oder Symbol. Rückgänge bleiben neutral.
- **Schrift:** Große Zahlen und Satzwerte in Barlow Condensed, alles andere in der Systemschrift. Nicht kleiner als 15 px, Ausnahmen: Menüleiste (13), Monatsnamen (14).
- Keine Verläufe, Schatten oder Leuchteffekte. Alles Antippbare mindestens 44 px. Ausnahmen mit Ausweichweg: Monate im Jahreskalender (Pfeile in der
  Monatsansicht) und Punkte der Kurve (Pfeile über den Sätzen).
- Immer prüfen: 393 x 852 und 375 x 667, lange Übungsnamen, „102,5 kg je Hantel“, leere Zustände.
- Abweichungen von den Vorlagen, vom Besitzer bestätigt: oben mehr Abstand (siehe „iPhone-Bildschirm“), größere bisherige Schriften bleiben, App-Symbol bleibt grün.
- Trainingstag: Ansicht `#/plaene/Plan/Tag`, Bearbeiten hinter „Ändern“ unter `…/aendern`. Die Kacheln der Startseite öffnen den Tag.

## Offene Punkte

- iPhone-Test von 1.14.0 steht aus, vor allem: Frage nur nach dem letzten Satz, Vormerkung verschwindet nach Korrektur auf 7.
- Bei 375 x 667 mit zweizeiligem Übungsnamen verdeckt der Eingabebereich die Satzwerte knapp (Animation ist dann schon auf 100 px verkleinert). Scrollen hilft.
- iPhone-Test von 1.13.0 steht aus, vor allem: Knopf „Gerät belegt“ und Plus-Kreis einhändig treffen, App mitten im Training schließen.
- iPhone-Test von 1.12.0 steht aus, vor allem: Das Update lädt einmalig rund 8 MB Animationen, flüssiges Scrollen der langen Liste.
- Der Besitzer wollte eine Liste „MIR FEHLEN“ schicken, sie kam nicht mit an. Übungen daraus ohne passende Animation: Ersatzbild oder Platzhalter, nie eine fremde Animation.
- iPhone-Test von 1.3.0 und 1.3.1 steht aus, vor allem: Scrollposition und Tastatur nach dem Schließen der Technik.
- iPhone-Test von „Plan prüfen“ (1.4.0) und „Plan erstellen“ (1.5.0) steht aus.
- iPhone-Test der Streak (1.6.0) steht aus, vor allem: Monate im Jahreskalender treffen, Datumsfelder der Pause.
- Bestätigung von 1.7.1 auf dem iPhone steht aus: Sitzt die Leiste ganz unten, auch nach App-Wechsel und Tastatur? Ist die Überschrift klar?
- iPhone-Test des neuen Designs (1.8.0 bis 1.10.0) steht aus, vor allem: Kopf der Technik unter der Statusleiste, Punkte der Kurve treffen, Silbentrennung langer Tagesnamen.
- iPhone-Test von 1.7.0 steht aus, vor allem: Frage und Pausentimer zusammen auf dem Bildschirm, seitliches Schieben der Kurve.
- Ein komplett vergessenes Training lässt sich nicht nachträglich anlegen. Der Tag zählt dann als ausgefallen.

- Bei 8 Übungen ist die Variante eine Annahme (z. B. Beinbeuger liegend). Alternativen stehen in `PLAN-ANIMATIONEN.md`.
- Auf dem iPhone nicht einzeln bestätigt: Display bleibt in der Pause an, Restzeit nach dem Sperren, Ton neben Musik
  und bei Stummschaltung, Export über „Teilen“ und Import. Bei Meldungen dazu zuerst dort suchen.

## Entscheidungen

| Thema | Entscheidung | Grund |
|---|---|---|
| Technik | Reines HTML, CSS und JavaScript ohne Pakete und Build | Nichts veraltet, keine Installation nötig |
| Daten | IndexedDB, IDs als UUID, Zeiten in Millisekunden | Zuverlässig, Datensätze bleiben eindeutig |
| Sicherung | Automatisch vor Migration und Import, eigene Datenbank `gym-app-sicherungen`, die letzten 5 | Rückweg, falls etwas schiefgeht |
| Import | Ersetzt alles in einer Transaktion, kein Zusammenführen | Einfach und eindeutig |
| Timer | Gespeichert wird die Endzeit | Restzeit stimmt nach Sperren und Neustart |
| Signal | Nur bei eingeschaltetem Display; Wake Lock hält es in der Pause an | Klingeln im Sperrzustand ginge nur mit Server |
| Ton | Audio-Session `ambient` | Musik läuft weiter; bei Stummschaltung bleibt es vermutlich still |
| Updates | Neue Version wartet, solange ein Training läuft; sonst beim Start oder per Taste | Kein Neuladen mitten im Training |
| Bankdrücken | In der Übungsliste, nicht im Beispielplan | Wunsch des Besitzers |
| Hosting | GitHub Pages, Branch `main`, Hauptordner | Kostenlos, kein Build |
| Animationen | `free-exercise-3d` (CC0), nur benötigte Dateien, in der App gespeichert | Lizenz geklärt, läuft offline |
| Anleitungen | Deutsche Texte von RepDB, Link in den Einstellungen ist Pflicht | Lizenz verlangt es; nicht als Datensatz weitergeben |
| Zuordnung | Im Code über feste Übungs-IDs, nicht in der Datenbank | Keine Migration, Nutzerdaten bleiben unberührt |
| Blaue Muskeln | Fest in Videos und Bilder eingerechnet (`-blau`), kein Farbfilter in CSS | Hintergrund entspricht der Kartenfarbe, kein Rand sichtbar |
| Pause im Training | Die Restzeit ersetzt die Eingabe, der nächste Satz geht nach der Pause oder nach „Überspringen“. Auf anderen Seiten Leiste über dem Menü | Vorgabe der Vorlage, vom Besitzer bestätigt |
| Höhe der Animation | Sie gibt Platz ab, wenn Name oder Eingabebereich mehr brauchen (`fit` in `js/views/workout.js`) | Die Sätze bleiben immer sichtbar |
| Schrift | Zahlen in Barlow Condensed (`fonts/`, SIL OFL), Text in der Systemschrift | Vorgabe der Vorlage, läuft offline |
| App-Symbol | Bleibt grün | iOS übernimmt ein neues erst nach Löschen und Neuinstallieren, dabei gingen die Daten verloren |
| Muskelangaben | Es gilt unser Katalog, nicht die Einfärbung der Animation. Beim Lesen überschreibt er gespeicherte Angaben (`js/store.js`) | Berichtigungen wirken sofort, ohne Migration |
| Muskelauswahl | Bei mitgelieferten Übungen keine, bei eigenen freiwillig und zugeklappt | Wunsch des Besitzers: aufgeräumter, Muskeln recherchiert Claude |
| Muskelquellen | Im Katalog steht jeder Muskel, den RepDB und `free-exercise-3d` übereinstimmend nennen, soweit die App ihn kennt | Nachvollziehbar statt geschätzt |
| Bilder in Listen | Dasselbe Standbild `media/*-blau.webp` (240 px, durchsichtig) wie vor dem Video, beim Scrollen nachgeladen | Klein genug für lange Listen |
| Coach: Zählweise | Hauptmuskel 1, Hilfsmuskel 0,5. Je Muskelgruppe zählt nur der höchste Anteil einer Übung | Sonst zählte ein Satz Rudern doppelt für den Rücken |
| Coach: unterer Rücken | Eigener Wert ohne Sollbereich, wie Unterarme und Innenseite Oberschenkel | Kreuzheben ließe den Rücken sonst besser aussehen |
| Coach: Häufigkeit | Einheiten pro Woche ÷ Tage mit Übungen, Wochentage ändern daran nichts | Die App geht die Tage im Kreis durch |
| Coach: „kein Bankdrücken“ | Alle vier Varianten (Langhantel, Kurzhantel, flach, schräg) werden nie vorgeschlagen, änderbar | Wunsch des Besitzers |
| Coach: anspruchsvolle Übungen | Dips, Klimmzüge, Liegestütze und Kreuzheben nur, wenn der Entwurf dadurch klar besser wird, oder als Favorit | Lassen sich schwer leichter machen oder brauchen viel Übung |
| Coach: Entwurf | Bleibt nur im Arbeitsspeicher, bis gespeichert wird. Speichern legt immer einen neuen Plan an | Vorhandene Pläne bleiben sicher |
| Coach: Speicherort | Wünsche und Ignoriertes in `meta`, Wochentage als `weekdays` am Plantag | Keine Migration nötig |
| Streak: Berechnung | Streak, Joker und Farben werden immer neu aus Trainings, Wochenplänen und Pausen berechnet, nie gespeichert | Nichts zählt doppelt, Korrekturen wirken sofort |
| Streak: Trainingstage | Gelten für die ganze App, unabhängig vom aktiven Plan. `weekdays` am Plantag bleibt Hinweis für den Coach und Vorschlag beim Einrichten | Planwechsel ändern die Streak nicht |
| Streak: Auslegung | Vorholen zählt wie Nachholen. Bei Streak 0 kein Joker-Einsatz. Pausen auch rückwirkend. Training in der Pause zählt | Vom Besitzer bestätigt |
| Streak: Start | Zählt ab dem Tag der Einrichtung, Ausfälle erst ab dem nächsten Montag (an einem Montag sofort) | Nie rückwirkend rot |
| Fortschritt: Maßstab | Erst das Gewicht, dann die Wiederholungen. Kein geschätztes Maximalgewicht (1RM), nirgends | Trainingsprinzip des Besitzers: Sätze bis zum Muskelversagen, 6 bis 8 Wiederholungen |
| Fortschritt: Berechnung | Ziel, Steigerung, Kurve und Rekorde entstehen immer neu aus den Sätzen. Gespeichert wird nur die Antwort `clean` am Satz (mit `cleanLast`) | Korrigieren und Löschen wirkt sofort |
| Fortschritt: letzter Satz | Nur der letzte Satz einer Übung entscheidet über die Steigerung, früher ein Satz oder alle Sätze | Wunsch des Besitzers. Vorher Vorgemerktes bleibt |
| Fortschritt: Stufe | Das vorhandene `step` der Übung gilt für Plus, Minus und Steigerung | Eine Einstellung statt zwei, vom Besitzer bestätigt |
| Fortschritt: Rückgänge | Neutrale Farbe, kein Rot, kein Minus, keine Rückschritts-Texte | Wunsch des Besitzers |
| Halten und Unterstützung | Mitgeliefert: `plank`, `side_plank` (Halten) und `klimmzuege_band` (Unterstützung). Sonst als eigene Übung. Mit vorhandenen Sätzen ist `type` gesperrt | Sonst würden alte Sätze falsch gelesen |
| Farmer’s Walk | Gewicht, dazu Schritte als Wiederholungen | Die App kennt keine Strecken |
| Kettlebell, Band, Scheibe, Bauchroller | Gerät „Sonstiges“, Multipresse ist „Maschine“ | Keine neuen Geräte, gespeicherte Wünsche des Coachs bleiben gültig |
| Coach: neue Übungen | `LESS_COMMON` nur mit klarem Vorteil, `ON_REQUEST` (Seltenes, alle weiteren Arten von Bankdrücken) nur als Favorit oder von Hand | Wunsch des Besitzers: Grundübungen zuerst |
| Suche | Andere Namen stehen im Programm (`js/search.js`), nicht in der Datenbank. Treffer im Namen zuerst | Keine Migration, auch umbenannte Übungen werden gefunden |
| Training anpassen | Gilt nur für heute und steht am Eintrag in `workouts.items`, keine Migration. Übersprungen ist nie ein eigener Satz | Der Plan bleibt unberührt, Kurve, Rekorde und Streak rechnen weiter nur mit Sätzen |
| Tauschen mitten in der Übung | Gespeicherte Sätze bleiben bei der alten Übung, die neue übernimmt die restlichen | Vom Besitzer bestätigt |
| Frage zum Plan | Einmal in der Zusammenfassung, nur für Übungen mit Satz. Verlassen der Seite heißt Nein | Wunsch des Besitzers: unaufdringlich |

## Projektaufbau

- `index.html` Grundgerüst und Sicherheitsregeln (CSP), `css/app.css` Aussehen, `version.js` einzige Stelle für die Version
- `js/app.js` Start, Navigation und Timerleiste
- `js/db.js` Datenbank, Migrationen, automatische Sicherungen
- `js/store.js` Fachlogik (Pläne, Trainings, Sätze, Vorschläge)
- `js/adjust.js` laufendes Training anpassen, Texte für den Verlauf, Vorschläge beim Tauschen, Übernahme in den Plan (reine Berechnung)
- `js/catalog.js` Muskeln, mitgelieferte Übungen, Beispielplan
- `js/search.js` Suche mit englischen und anderen Namen
- `js/coach-rules.js` alle Regeln, Grenzwerte, Muskelgruppen, Bewegungsarten und Standardwünsche des Coachs
- `js/coach.js` Berechnung: prüfen, Vorschläge suchen und vergleichen, Texte dazu (ohne Datenbank und Oberfläche)
- `js/coach-builder.js` Entwurf bauen, prüfen, Kompromisse, Tauschen (ebenfalls reine Berechnung)
- `js/coach-store.js` Wünsche, Ignorieren, Übernehmen, Rückgängig
- `js/streak.js` Berechnung von Streak, Jokern und Kalender (reine Berechnung), `js/streak-store.js` Laden, Trainingstage, Pausen, Meldungen
- `js/progress.js` Berechnung von Ziel, Steigerung, Rekorden und Kurve (reine Berechnung), `js/progress-store.js` Sätze laden, Antwort und Einstellungen speichern
- `js/media.js` Übungs-ID → Animation, Anleitung, Tipps; `media/` Videos und Vorschaubilder
- `js/body.js` eigene Körperfigur (SVG) mit Haupt- und Hilfsmuskeln
- `js/range.js` Teilstücke von Videos für Safari, wird nur von `sw.js` geladen
- `js/backup.js` Export, Import, Prüfung der Dateien
- `js/timer.js` Pausentimer, Display anlassen, Ton
- `js/update.js`, `sw.js` Offline-Betrieb und Updates (ein Cache je Version aus `FILES`, dazu `gym-medien` für Videos, der Updates übersteht)
- `js/swipe.js` Zeile, die sich durch Wischen löschen lässt (bisher nur Pläne). „Plan löschen“ auf der Planseite bleibt als zweiter Weg
- `js/ui.js`, `js/format.js` Bausteine und deutsche Formate
- `js/views/` je Bildschirm eine Datei: `home`, `workout`, `plans`, `exercises`, `history`, `settings`, `technique` (Animation, Vorschaubilder und Seite „Technik“), `coach` („Plan prüfen“), `create` („Plan erstellen“), `wishes` (Eingabe der Wünsche für beide), `streak` (Karte der Startseite, oberer Teil von „Verlauf“, Monatsansicht, Trainingstage, Pause), `progress` (Übersicht „Fortschritt“, Kurve, Zusammenfassung, Texte zum Ziel)
- `tests/` Logiktests, `tools/` Testserver, Offline-Prüfung, iPhone-Abstände und Symbole, `fonts/` Schrift für Zahlen, `icons/` App-Symbole
- `PLAN-ANIMATIONEN.md` Quellen, Lizenzen und Zuordnungsliste der Animationen

## Datenmodell (Version 1)

Datenbank `gym-app`, sechs Stores. Die Animationen ändern daran nichts.

- `exercises`: `id`, `name`, `equipment`, `primary[]` und `secondary[]` (Haupt- und Hilfsmuskeln),
  `type` (weight/bodyweight, bei eigenen auch assisted/hold), `step` (Gewichtsschritt), `custom`, `archived`, freiwillig `favorite`
- `plans`: `id`, `name`, `active`, `sessionsPerWeek`, `days[]` mit `items[]`
  (`id`, `exerciseId`, `sets`, `repMin`, `repMax`, `restSec`), je Tag freiwillig `weekdays[]` (1 = Montag bis 7 = Sonntag)
- `goals`: unbenutzt seit 1.6.0. Alte Einträge bleiben liegen, der Store wird nie gelöscht
- `workouts`: `status` (active/done), `startedAt`, `finishedAt`, `localDate`, `planId`, `planName`, `dayId`, `dayName`,
  `items[]` (Kopie des Plantags mit Übungsnamen), `currentItem`. Nie zwei aktive Trainings gleichzeitig.
  Freiwillig an den `items`: `skipped`, `added`, `swap` (ersetzte Übung aus dem Plan), `swappedTo` (nach einigen Sätzen getauscht), genauer in `js/adjust.js`.
  Freiwillig am Training: `askPlan`, solange die Frage zum Plan offen ist. Beim Beenden bekommt alles Offene `skipped`
- `sets`: `workoutId`, `itemId`, `exerciseId`, `position`, `weight`, `reps`, `kind` (bisher nur `work`),
  `targetRepMin`, `targetRepMax`, `completedAt`, freiwillig `clean` (true sauber, false unsauber, fehlt = nicht beantwortet)
  und `cleanLast` (true: Antwort nach der Regel „letzter Satz“, fehlt bei Antworten vor 1.14.0).
  Bei `hold` stehen in `reps`, `repMin` und `repMax` Sekunden, bei `assisted` ist `weight` die Hilfe in kg
- `meta`: Schlüssel und Wert: `settings` (`sound`, `progress` mit `recordReps` und `raiseWhen` any/all, das nur noch alte Antworten auslegt), `timer`, `lastExportAt`, `catalogVersion`, `coachWishes`, `coachIgnored`,
  `streak` (`start`, `schedules[]` mit `validFrom` und `weekdays[]`, `pauses[]` mit `id`, `from`, `to`), `streakTold` (bestätigte Meldungen),
  `coachUndo` (bleibt wie `timer` und `lastExportAt` auf dem Gerät, steht nicht in der Exportdatei)
- Dazu `createdAt` und `updatedAt`, wo sinnvoll. Kurzhanteln: Gewicht je Hantel. Körpergewicht: `weight` ist das Zusatzgewicht.
- Exportdatei: `app`, `schemaVersion`, `appVersion`, `exportedAt`, `data` (alle Stores)

## Coach

Teil A („Plan prüfen“) ist gebaut. So arbeitet er: `analyse` findet Probleme mit Rang und Punktzahl. `suggest` rechnet für ein Problem
alle passenden Änderungen komplett durch und nimmt die beste. Verworfen wird alles, was den Plan insgesamt nicht verbessert oder ein
gleich wichtiges oder wichtigeres Problem auslöst. Übungen ohne Muskelangabe werden erfragt, nie geschätzt.

Teil B („Plan erstellen“) ist gebaut, erreichbar über den Tab „Pläne“:
- Wünsche (`coachWishes`) gelten für beide Teile. Die Trainingstage (2–5) stehen nur bei „Plan erstellen“. Standardwerte: `DEFAULT_WISHES`.
- Grundgerüste stehen in `FRAMES`. Sind mindestens drei der vier Beinmuskeln „weniger wichtig“, gilt `legsMinor`, sonst `normal`.
- `buildDraft` setzt erst die großen Übungen des Gerüsts. Dann füllt es mit der Übung auf, die dem ganzen Plan am meisten bringt,
  bis die Zeit voll ist oder nichts mehr hilft, und verbessert durch Tauschen. Gemessen wird mit `analyse` aus Teil A und den Punkten in `BUILD`.
  Gleiche Wünsche ergeben immer denselben Entwurf.
- `judge` nennt, was nicht zusammenpasst, und rechnet Kompromisse komplett durch (Pause, Dauer, Tage, Sätze). Sie gelten erst nach Antippen
  und ändern dann die Wünsche. Nach einem Tausch gibt es keine Kompromisse mehr, weil sie den Entwurf neu bauen würden.
- Übungen ohne Muskelangabe, ausgeblendete und ausgeschlossene kommen nie in einen Entwurf (`usable` in `js/coach.js`).
  Von Hand darf der Besitzer beim Tauschen über „Alle Übungen zeigen“ jede Übung wählen.
- Die gewünschten Sätze pro Übung hält der Entwurf ein (weniger nur, wenn die Zeit knapp ist). „Plan prüfen“ kann danach trotzdem noch Feinheiten
  vorschlagen, zum Beispiel einen Satz mehr für den Bauch.

## Streak

`computeStreak` in `js/streak.js` geht alle Wochen seit `start` der Reihe nach durch:
- Grün ist jeder Kalendertag (`localDate`) mit beendetem Training und mindestens einem Satz. Er bringt +1, auch zusätzliche Tage.
- Trainings an anderen Tagen der Woche ersetzen die frühesten offenen Trainingstage. Abgerechnet wird, wenn der Sonntag vorbei ist;
  läuft dann noch ein Training vom Sonntag, wartet die Abrechnung.
- Fehlen Trainings: je Ausfall ein Joker (blau). Reichen sie nicht für alle, fällt die Streak auf 0, die Joker bleiben (rot).
- Vollständige Woche ohne Pause = Fortschritt, 2 Wochen = 1 Joker, höchstens 5. Der Joker kommt sofort mit dem letzten nötigen Training.
- Neue Trainingstage gelten ab dem nächsten Montag, am Tag der Einrichtung lassen sie sich noch berichtigen.
- Gerechnet wird mit Datumstexten in UTC-Tagen, nie mit Stunden. Eine Änderung dieser Regeln ändert auch die Vergangenheit.

## iPhone-Bildschirm

Gilt nur, wenn die App vom Home-Bildschirm gestartet wurde (Klasse `installed` an `html`, gesetzt in `js/app.js` über `navigator.standalone`).
- **Streifen unten, Ursache:** Mit `black-translucent` und `viewport-fit=cover` startet iOS die App mit einer Fläche, der genau die Statusleiste fehlt
  (793 statt 852 Punkte). `100%`, `100dvh`, `innerHeight` und `bottom: 0` sind dann alle zu kurz, `100lvh` stimmt. Der untere Abstand wurde nicht doppelt gerechnet.
  WebKit-Fehler 254868, 301108, 313800. Messungen: github.com/LivingSparks10/ios-pwa-status-bar-gap (iOS 18.2), frappe/frappe-ui Nr. 1289 (iOS 26.2, Simulator).
- **Lösung:** iOS vergrößert die Fläche selbst, sobald die Seite so hoch ist wie der Bildschirm. Deshalb ist nur `html` so hoch (`100lvh`, begrenzt auf
  `100dvh` plus Statusleiste). `body` bleibt bei `100dvh` und wächst mit.
- **Nicht tun:** Leiste oder `body` selbst auf `100lvh` oder `screen.height` setzen. Unterhalb der kurzen Fläche zeichnet iOS nichts, die Leiste wäre abgeschnitten.
- **Verblasste Überschrift, Ursache:** Seit iOS 26.1 legt iOS bei `black-translucent` selbst einen Verlauf über den oberen Rand. Die Seite kann ihn nicht abschalten.
  Im Screenshot des Besitzers reichte er bis etwa 92 Punkte, die Schrift begann bei 84.
- **Lösung:** `--top` ist in der installierten App das 1,35-Fache der Statusleiste. Kopfzeilen, Fenster und Meldungen beginnen dadurch unter dem Verlauf.
- `apple-mobile-web-app-status-bar-style` nicht ändern: iOS liest es nur beim Hinzufügen zum Home-Bildschirm. Das hieße löschen und neu installieren, und dabei gehen die Daten verloren.

## Fortschritt

Alles in `js/progress.js`, gemessen am besten Satz eines Trainings (schwerster, dann meiste Wiederholungen):
- `nextTarget` liefert das Ziel: `first`, `more` (ohne Gewicht: eine Wiederholung mehr), `last` (mit Gewicht: so viele im letzten Satz),
  `clean` (Obergrenze im letzten Satz noch einmal sauber), `same` (Steigerung vorgemerkt,
  gilt erst ab Montag) oder `raise` (neues Gewicht). `target.stuck` steht für zwei Trainings in Folge unter der Untergrenze nach einer Steigerung.
- Nur der letzte Satz löst Frage und Steigerung aus (`finalSet`): Alle geplanten Sätze sind gemacht, zusätzliche zählen mit, er hat das schwerste Gewicht
  des Trainings, erreicht die Obergrenze und hat `clean: true`. Ein zusätzlicher Satz danach ist der neue letzte und nimmt die Vormerkung zurück, bis er selbst zählt.
- Antworten ohne `cleanLast` stammen aus der Zeit vor 1.14.0 und gelten weiter nach der alten Regel (`oldAnswer`), damit Vorgemerktes bleibt. Nicht entfernen.
- Maßgeblich ist die letzte Woche mit dieser Übung.
- Jeder Wiederholungsbereich steigert für sich (`sessionsFor`), Rekorde und Kurve gelten über alle Bereiche.
- `findRecords` geht alle Sätze der Reihe nach durch. Das erste Training ist der Startwert, Gleichstand ist kein Rekord. Ein Gewichtsrekord braucht
  mindestens `recordReps` Wiederholungen (Standard 5), ohne Gewicht gibt es keine Untergrenze.
- Es gibt nur Arbeitssätze (`kind: 'work'`). Kommen Aufwärmsätze dazu, brauchen sie ein anderes `kind`, dann zählen sie hier nicht.

## Später (noch nicht bauen)

Coach: Auswertung der echten Trainings (`countSets` in `js/coach.js` ist dafür vorbereitet) und Export des Plans als Text für eine KI.

