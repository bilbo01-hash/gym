# Gym-App

Trainings-App als PWA für das iPhone. Komplett auf Deutsch, offline, ohne Login und Server.
Der Besitzer programmiert kaum: technische Entscheidungen selbst treffen und kurz auf Deutsch erklären.
Dieses Repository wird öffentlich. Keine persönlichen Angaben und keine Trainingsdaten hineinschreiben.

## Feste Regeln

1. **Updates dürfen niemals Trainingsdaten löschen.**
   - Migrationen in `js/db.js` nur anhängen, bestehende nie ändern. Nur hinzufügen, nie Stores löschen.
   - Zu jeder neuen Migration gehört ein Eintrag in `DATA_MIGRATIONS` (`js/backup.js`), damit alte Exportdateien lesbar bleiben, und ein Test.
   - Ein laufendes Training muss jede Migration überstehen.
   - Der Datenbankname `gym-app` bleibt für immer gleich. Die Web-Adresse auch: An ihr hängen die Daten.
2. **Jeder Satz ist ein eigener Datensatz** und wird sofort gespeichert. Erfolg erst zeigen, wenn die Datenbank bestätigt hat.
3. **Übungs-IDs im Katalog nie ändern oder wiederverwenden.** Neue Übungen anhängen und `CATALOG_VERSION` erhöhen.
4. Trainings enthalten eine Kopie des Plantags. Planänderungen ändern den Verlauf nie.
5. Oberfläche: große Tasten (mindestens 44 px, wichtige 52 px und mehr), wichtige Aktionen unten, dunkel, wenig Tippen.
6. Texte immer über `h()` einsetzen, nie Nutzertext als HTML.
7. Jeden funktionierenden Stand in Git sichern.

## Veröffentlichen

1. Neue Dateien in `FILES` in `sw.js` eintragen.
2. Tests ausführen (siehe unten).
3. Version in `version.js` erhöhen. Ohne neue Version bekommen installierte Apps kein Update.
4. Committen und pushen. Veröffentlicht wird nur mit OK des Besitzers.

## Testen

Auf dem PC gibt es weder Node noch Python, deshalb läuft alles mit PowerShell und Browser.

- App starten: Konfiguration `gym-app` in `.claude/launch.json`, dann http://localhost:8123/
- Logiktests: http://localhost:8123/tests/ (eigene Testdatenbank, echte Daten bleiben unberührt)
- Offline und Updates: `powershell -ExecutionPolicy Bypass -File tools/offline-test.ps1`
- Auf localhost ist der Service Worker aus, damit man immer den neuesten Code sieht. Mit `?sw=1` einschalten.
  Der eingebaute Browser der Claude-App ist dafür ungeeignet, dafür gibt es das Skript.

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

## Aufbau

- `js/db.js` Datenbank, Migrationen, automatische Sicherungen
- `js/store.js` Fachlogik (Pläne, Trainings, Sätze, Vorschläge)
- `js/catalog.js` Muskeln, mitgelieferte Übungen, Beispielplan
- `js/backup.js` Export, Import, Prüfung der Dateien
- `js/timer.js` Pausentimer, Display anlassen, Ton
- `js/update.js`, `sw.js` Offline-Betrieb und Updates
- `js/ui.js`, `js/format.js` Bausteine und deutsche Formate
- `js/views/` je Bildschirm eine Datei, `js/app.js` Navigation und Start

## Datenmodell (Version 1)

- `exercises`: Name, Gerät, Haupt- und Nebenmuskeln, `type` (weight/bodyweight), Gewichtsschritt, custom, archived
- `plans`: `days[]` mit `items[]` (Übung, Sätze, Wdh. von/bis, Pause in Sekunden), `active`, `sessionsPerWeek`
- `goals`: ab wann welches Wochenziel galt (für Wochen-Streaks)
- `workouts`: Status active/done, Beginn, Ende, `localDate`, Kopie des Plantags
- `sets`: Training, Übung, Position, Gewicht, Wdh., `kind` (bisher nur `work`), Zielbereich, Zeitpunkt
- `meta`: Einstellungen, laufender Timer, letzter Export, Katalogversion
- Kurzhanteln: Gewicht je Hantel. Körpergewicht: `weight` ist das Zusatzgewicht.

## Später (noch nicht bauen)

Fortschrittskurven und Bestwerte, Wochen-Streaks (keine Tages-Streaks), Animationen nur mit geklärter Lizenz,
regelbasierte Planbewertung (Sätze pro Muskel und Woche, Hinweis zur Gewichtssteigerung).

## Stand

- 26.12.2026: Version 1.0.0 fertig gebaut, auf dem PC getestet und veröffentlicht.
- Adresse der App: https://bilbo01-hash.github.io/gym/ (nie ändern, daran hängen die Daten)
- Repository: https://github.com/bilbo01-hash/gym
- 26.12.2026: Vom Besitzer auf dem iPhone ausprobiert. Installation und Offline-Start bestätigt, sonst fiel nichts auf.
- Nicht einzeln bestätigt: Display bleibt in der Pause an, Restzeit nach dem Sperren, Ton neben Musik und bei
  Stummschaltung, Export über „Teilen“ und Import. Bei Meldungen dazu zuerst dort suchen.
