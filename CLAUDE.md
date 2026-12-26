# Gym-App

Trainings-App als PWA für das iPhone. Komplett auf Deutsch, offline, ohne Login und Server.
Der Besitzer programmiert kaum: technische Entscheidungen selbst treffen und kurz auf Deutsch erklären.
Dieses Repository ist öffentlich. Keine persönlichen Angaben und keine Trainingsdaten hineinschreiben.

Animationen und Muskeln sind für alle 51 Übungen gebaut. Quellen, Lizenzen und Zuordnungen stehen in
[PLAN-ANIMATIONEN.md](PLAN-ANIMATIONEN.md). Vor Änderungen an `js/media.js` oder `media/` dort nachlesen.

## Feste Regeln

1. **Updates dürfen niemals Trainingsdaten löschen.**
   - Migrationen in `js/db.js` nur anhängen, bestehende nie ändern. Nur hinzufügen, nie Stores löschen.
   - Zu jeder neuen Migration gehört ein Eintrag in `DATA_MIGRATIONS` (`js/backup.js`), damit alte Exportdateien lesbar bleiben, und ein Test.
   - Ein laufendes Training muss jede Migration überstehen.
   - Der Datenbankname `gym-app` bleibt für immer gleich. Die Web-Adresse auch: An ihr hängen die Daten.
2. **Jeder Satz ist ein eigener Datensatz** und wird sofort gespeichert. Erfolg erst zeigen, wenn die Datenbank bestätigt hat.
3. **Übungs-IDs im Katalog nie ändern oder wiederverwenden.** Neue Übungen anhängen und `CATALOG_VERSION` erhöhen.
   Jede neue Übung braucht auch einen Eintrag in `js/media.js` (wird von `tests/` geprüft).
4. Trainings enthalten eine Kopie des Plantags. Planänderungen ändern den Verlauf nie.
5. Oberfläche: große Tasten (mindestens 44 px, wichtige 52 px und mehr), wichtige Aktionen unten, dunkel, wenig Tippen.
6. Texte immer über `h()` einsetzen, nie Nutzertext als HTML.
7. Jeden funktionierenden Stand in Git sichern.
8. Dateien in `media/` nie unter gleichem Namen austauschen: Installierte Apps laden sie nur einmal. Neue Fassung, neuer Name.

## Veröffentlichen

1. Neue Dateien in `FILES` in `sw.js` eintragen, neue Animationen in `CLIPS`.
   Zu neuen Animationen gehören kleine Vorschaubilder: `powershell -ExecutionPolicy Bypass -File tools/vorschaubilder.ps1`.
2. Tests ausführen (siehe unten).
3. Version in `version.js` erhöhen. Ohne neue Version bekommen installierte Apps kein Update.
4. Committen und pushen. Veröffentlicht wird nur mit OK des Besitzers.

## Testen

Auf dem PC gibt es weder Node noch Python, deshalb läuft alles mit PowerShell und Browser.

- App starten: Konfiguration `gym-app` in `.claude/launch.json`, dann http://localhost:8123/
- Logiktests: http://localhost:8123/tests/ (eigene Testdatenbank, echte Daten bleiben unberührt)
- Ist Port 8123 belegt: `tools/server.ps1 -Port 8124` starten.
- Offline und Updates: `powershell -ExecutionPolicy Bypass -File tools/offline-test.ps1`
- Auf localhost ist der Service Worker aus, damit man immer den neuesten Code sieht. Mit `?sw=1` einschalten.
  Der eingebaute Browser der Claude-App ist dafür ungeeignet, dafür gibt es das Skript.

## Stand (26.12.2026)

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

## Offene Punkte

- iPhone-Test von 1.3.0 und 1.3.1 steht aus, vor allem: Scrollposition und Tastatur nach dem Schließen der Technik.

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
| Blaue Muskeln | CSS-Mischmodus `hue`, sonst Originalfarben | `hue-rotate` färbt auch die graue Figur |
| Pause im Training | Animation wird während der Pause flacher | Name und Sätze bleiben neben der Zeitanzeige sichtbar |
| Muskelangaben | Es gilt unser Katalog, nicht die Einfärbung der Animation. Beim Lesen überschreibt er gespeicherte Angaben (`js/store.js`) | Berichtigungen wirken sofort, ohne Migration |
| Muskelauswahl | Bei mitgelieferten Übungen keine, bei eigenen freiwillig und zugeklappt | Wunsch des Besitzers: aufgeräumter, Muskeln recherchiert Claude |
| Muskelquellen | Im Katalog steht jeder Muskel, den RepDB und `free-exercise-3d` übereinstimmend nennen, soweit die App ihn kennt | Nachvollziehbar statt geschätzt |
| Bilder in Listen | Kleine, fest blau gefärbte Standbilder `media/*-klein.webp`, beim Scrollen nachgeladen | Volle Größe und Mischmodus kosten in langen Listen Speicher und Tempo |

## Projektaufbau

- `index.html` Grundgerüst und Sicherheitsregeln (CSP), `css/app.css` Aussehen, `version.js` einzige Stelle für die Version
- `js/app.js` Start, Navigation und Timerleiste
- `js/db.js` Datenbank, Migrationen, automatische Sicherungen
- `js/store.js` Fachlogik (Pläne, Trainings, Sätze, Vorschläge)
- `js/catalog.js` Muskeln, mitgelieferte Übungen, Beispielplan
- `js/media.js` Übungs-ID → Animation, Anleitung, Tipps; `media/` Videos und Vorschaubilder
- `js/body.js` eigene Körperfigur (SVG) mit Haupt- und Hilfsmuskeln
- `js/range.js` Teilstücke von Videos für Safari, wird nur von `sw.js` geladen
- `js/backup.js` Export, Import, Prüfung der Dateien
- `js/timer.js` Pausentimer, Display anlassen, Ton
- `js/update.js`, `sw.js` Offline-Betrieb und Updates (ein Cache je Version aus `FILES`, dazu `gym-medien` für Videos, der Updates übersteht)
- `js/ui.js`, `js/format.js` Bausteine und deutsche Formate
- `js/views/` je Bildschirm eine Datei: `home`, `workout`, `plans`, `exercises`, `history`, `settings`, `technique` (Animation, Vorschaubilder und Fenster „Technik“)
- `tests/` Logiktests, `tools/` Testserver, Offline-Prüfung, Symbole und kleine Vorschaubilder, `icons/` App-Symbole
- `PLAN-ANIMATIONEN.md` Quellen, Lizenzen und Zuordnungsliste der Animationen

## Datenmodell (Version 1)

Datenbank `gym-app`, sechs Stores. Die Animationen ändern daran nichts.

- `exercises`: `id`, `name`, `equipment`, `primary[]` und `secondary[]` (Haupt- und Hilfsmuskeln),
  `type` (weight/bodyweight), `step` (Gewichtsschritt), `custom`, `archived`
- `plans`: `id`, `name`, `active`, `sessionsPerWeek`, `days[]` mit `items[]`
  (`id`, `exerciseId`, `sets`, `repMin`, `repMax`, `restSec`)
- `goals`: `validFrom`, `sessionsPerWeek`, `planId`: ab wann welches Wochenziel galt (für Wochen-Streaks)
- `workouts`: `status` (active/done), `startedAt`, `finishedAt`, `localDate`, `planId`, `planName`, `dayId`, `dayName`,
  `items[]` (Kopie des Plantags mit Übungsnamen), `currentItem`. Nie zwei aktive Trainings gleichzeitig.
- `sets`: `workoutId`, `itemId`, `exerciseId`, `position`, `weight`, `reps`, `kind` (bisher nur `work`),
  `targetRepMin`, `targetRepMax`, `completedAt`
- `meta`: Schlüssel und Wert: `settings`, `timer`, `lastExportAt`, `catalogVersion`
- Dazu `createdAt` und `updatedAt`, wo sinnvoll. Kurzhanteln: Gewicht je Hantel. Körpergewicht: `weight` ist das Zusatzgewicht.
- Exportdatei: `app`, `schemaVersion`, `appVersion`, `exportedAt`, `data` (alle Stores)

## Später (noch nicht bauen)

Fortschrittskurven und Bestwerte, Wochen-Streaks (keine Tages-Streaks),
regelbasierte Planbewertung (Sätze pro Muskel und Woche, Hinweis zur Gewichtssteigerung).
