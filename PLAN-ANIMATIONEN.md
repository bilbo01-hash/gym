# Plan: Animationen und Muskeln

**Stand 26.12.2026: Alle vier Etappen sind gebaut (Version 1.2.0).** Etappe 1 hat der Besitzer auf dem iPhone getestet
(„Alles passt“). Alle 51 Animationen wurden in der App am PC angesehen. Dieses Dokument bleibt als Nachweis für Quellen,
Lizenzen und Zuordnungen.
Dieser Plan ersetzt frühere Überlegungen zu Übungsbildern.

## Ziel

Jede Übung zeigt eine echte Animation der Ausführung und die trainierten Muskeln.
Der Stil der App bleibt, alles auf Deutsch. Der Besitzer hat zwei Bildschirmfotos einer anderen App als grobe
Orientierung gezeigt. Davon nichts 1:1 kopieren, keine Namen, Logos oder Grafiken übernehmen.

## Was der Besitzer verlangt

1. **Trainingsansicht:** oben groß die Animation der aktuellen Übung, darunter runde Vorschaubilder aller Übungen
   des Tages mit Status (offen, aktiv, erledigt), darunter die vorhandene Satztabelle.
2. **Animation:** Endlosschleife, stumm, in der Seite statt im Vollbild, mit Pause-Knopf. Startet sie nicht
   automatisch (z. B. Stromsparmodus): Vorschaubild mit Abspielknopf. „Bewegung reduzieren“ beachten.
3. **Knopf „Technik“:** Animation, Anleitung, Tipps, Haupt- und Hilfsmuskeln.
4. **Muskelfarben:** Rot/Orange per CSS zu Blau, Figur bleibt grau. Sieht es schlecht aus, Original behalten.
5. **Plan-Karten:** eigene schlichte SVG-Körperfigur von vorne und hinten, Hauptmuskeln kräftig blau,
   Hilfsmuskeln hellblau.
6. **Ohne passende Animation:** Start- und Endbild von RepDB weich überblenden, sonst Platzhalter.
   Nie eine andere Übung zeigen.
7. Trainingsdaten, Pläne und eigene Übungen bleiben erhalten. Zuordnung über feste IDs.
8. Der Videohintergrund ist hellgrau: im dunklen Design sauber als Karte mit runden Ecken einbinden.
9. Videos laufen auf dem iPhone auch offline. Safari fordert Videos in Teilstücken an (Range Requests),
   das muss der Service Worker unterstützen.
10. Nur Dateien laden, die die App braucht, und in der App speichern statt von außen zu verlinken.

## Quellen und Lizenzen (beide selbst gelesen)

| Quelle | Lizenz | Geprüfter Stand (Commit) |
|---|---|---|
| Animationen: [webmatehq/free-exercise-3d](https://github.com/webmatehq/free-exercise-3d) | CC0 1.0, frei nutzbar | `fb5cf3eb5921f2b007f43448df9361b89280d1a6` |
| Texte: [RepDB/exercise-dataset](https://github.com/RepDB/exercise-dataset) (früher `sergei-argutin/exercise-dataset`) | `LICENSE-DATA.md`, Free Tier v1.0 | `240f80216db18050f19d9cd8402ca126476d2b96` |

Dateien aus genau diesem Stand laden: `https://raw.githubusercontent.com/<Projekt>/<Commit>/<Datei>`

- **Animation:** `out/<id>-540.mp4`, **Vorschaubild:** `out/<id>.webp`, **Katalog mit Muskeln:** `catalog.json`
- **Texte:** `exercises.json`, Felder `instructions_de` und `tips_de` (alle 708 Einträge haben beides).
  Bilder für den Notfall: `images/flat/<id>-start.webp` und `-peak.webp` (nur 523 der 708 Einträge haben beide)

Pflichten bei RepDB:
- Sichtbarer Link „Exercise data by RepDB (repdb.co)“ zu https://repdb.co in den Einstellungen.
- Nur die nötigen Texte als Teil der App ausliefern, nie als Datensatz oder Schnittstelle anbieten, auch nicht geändert.
  Weil dieses Repository öffentlich ist: Hinweis in die README, dass diese Texte nicht frei weiterverwendbar sind.
- Nichts aus `premium-samples`. Bilder nicht als Vorlage für generative KI verwenden.

Laut Animationsprojekt hat noch kein Trainer und keine medizinische Fachperson die Bewegungen geprüft.

## Technische Lösung

- **Zuordnung im Code** (neue Datei, z. B. `js/media.js`): Übungs-ID → Animation, deutsche Anleitung, Tipps.
  Keine Migration, die Datenbank bleibt bei Version 1. `js/catalog.js` bleibt unverändert
  (seit 1.3.0 sind dort einige Muskelangaben nach beiden Quellen berichtigt).
- **Muskeln:** Für „Technik“ und Körperfigur gelten die Angaben aus unserem Katalog (`primary`, `secondary`).
  Das funktioniert auch bei eigenen Übungen. Die Animation weicht davon teils ab (siehe „Offene Punkte“).
- **Eigene Übungen:** Körperfigur als Platzhalter, kein Video.
- **RepDB-Überblendung wird nicht gebaut**, weil alle 51 Übungen eine Animation haben. Fällt beim Einbau eine
  Animation durch, gilt wieder Punkt 6 oben.
- **Trainingsansicht:** Auf kleinen iPhones wird die Animation flacher, damit „Satz speichern“ sichtbar bleibt.
- **Video:** `muted playsinline loop`, dazu das Vorschaubild. Schlägt das Abspielen fehl oder ist „Bewegung
  reduzieren“ an, bleibt das Vorschaubild mit Abspielknopf stehen.
- **Offline:** Videos und Vorschaubilder in einen eigenen Ordner und einen eigenen Cache, der App-Updates übersteht.
  Bereits geladene Dateien nicht bei jedem Update neu laden. Der Service Worker beantwortet Range-Anfragen aus dem
  Cache mit Status 206 und `Content-Range`. Alle 51 Übungen zusammen: rund 3,8 MB (102 Dateien, nachgemessen).
- **CSP** in `index.html` erlaubt Videos von der eigenen Adresse schon (`default-src 'self'`).
- **Testserver** `tools/server.ps1` braucht noch die Dateitypen `.mp4` und `.webp` sowie Range-Unterstützung.

### Seit Version 1.8.0: fest umgefärbte Dateien

Alle 51 Videos und Standbilder sind auf die Kartenfarbe `#0F1522` und blaue Muskeln umgerechnet: `media/<id>-blau.mp4` (540 px) und
`media/<id>-blau.webp` (240 px, durchsichtiger Hintergrund). Der Mischmodus unten und die Dateien `-klein.webp` gibt es nicht mehr.
Neue Videos lassen sich genauso umfärben. Die Farbtabelle liegt nur lokal in `gym-design/`:

```
ffmpeg -i ein.mp4 -vf "format=gbrp,lut3d=farbumwandlung.cube,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -crf 23 -an -movflags +faststart aus.mp4
```

### Blaufärbung bis 1.7.1: Ergebnis des Tests

Getestet in Chrome auf dem PC.
- `hue-rotate` färbt auch die graue Figur oliv: verworfen.
- SVG-Farbmatrix macht den Hintergrund gelblich: verworfen.
- **Gewählt: Mischmodus.** Eine blaue Fläche ändert nur den Farbton, Grau bleibt praktisch grau.
  An Vorschaubildern getestet, am laufenden Video und auf dem iPhone noch nicht.

```css
.karte { position: relative; isolation: isolate; overflow: hidden; border-radius: 18px; }
.karte::after { content: ""; position: absolute; inset: 0; background: #1e6eeb; mix-blend-mode: hue; pointer-events: none; }
```

Klappt das auf dem iPhone nicht sauber, bleiben die Originalfarben.

## Etappen

1. **Fünf Übungen komplett:** `brustpresse`, `latzug`, `schulterdruecken_kh`, `rudern_kabel`, `curls_kh`
   (der ganze Tag Oberkörper A). Alle Funktionen oben bauen, testen, Version erhöhen und als Testversion
   veröffentlichen. Übungen ohne Medien zeigen solange den Platzhalter.
2. **Der Besitzer testet auf dem iPhone**, auch im Flugmodus: Autostart, Schleife, Pause, Blaufärbung,
   Stromsparmodus, „Technik“, vorhandene Trainings noch da. **Dann auf sein OK warten.**
   Prüfliste:
   - Neue Version kommt an (Einstellungen zeigen 1.1.0), Trainings und Pläne sind noch da.
   - Animation startet von selbst, läuft ohne Sprung, Pause und Abspielen gehen, Musik läuft weiter.
   - Muskeln sind blau, die Figur ist grau, nichts flackert.
   - Flugmodus, App ganz schließen und neu öffnen: Animationen laufen weiter.
   - Stromsparmodus: Vorschaubild mit Abspielknopf, Antippen startet die Animation.
   - Während der Pause sind Übungsname und Sätze noch zu sehen.
3. **Die übrigen 46 Übungen** ergänzen (Einträge in `js/media.js`, Dateien in `media/`, Namen in `CLIPS` in `sw.js`) und jede in der App einmal ansehen.
4. **Abschluss:** Export und Import prüfen, alte Trainings noch da, in Git sichern, `CLAUDE.md` aktualisieren.

Neue Tests: Jede Katalog-ID hat genau eine Zuordnung, alle Mediendateien sind vorhanden und in der Offline-Liste,
Range-Antworten stimmen (Anfang, Mitte, Ende, ungültiger Bereich), Medien überstehen ein App-Update, Videos laufen offline.

## Zuordnungsliste (51 Übungen)

**Geprüft am 26.12.2026 gegen frisch geladene Quellen (Commits oben):** Alle 51 Übungen der App stehen genau einmal in
der Liste. Jede Animations-ID gibt es in `catalog.json`, jede RepDB-ID in `exercises.json`. Alle 51 Videos wurden an
vier Zeitpunkten angesehen: Gerät, Haltung und Bewegungsrichtung passen zur Übung.

„Sicher“ heißt: Animation und Übung stimmen eindeutig überein. „Unsicher“ heißt: Die Variante ist nicht eindeutig,
oder der Text passt nicht ohne Weiteres.

| Übungs-ID | Meine Übung | Animation (free-exercise-3d) | Deutscher Text (RepDB) | Status |
|---|---|---|---|---|
| `brustpresse` | Brustpresse | `machine-chest-press` | `chest-press-machine` | sicher |
| `schraegdruecken_maschine` | Schrägdrücken an der Maschine | `lever-incline-chest-press` | selbst schreiben | **unsicher** |
| `bankdruecken` | Bankdrücken | `barbell-bench-press` | `bench-press` | sicher |
| `schraegbankdruecken` | Schrägbankdrücken | `incline-barbell-bench-press` | `incline-bench-press` | sicher |
| `bankdruecken_kh` | Bankdrücken mit Kurzhanteln | `dumbbell-bench-press` | `db-bench-press` | sicher |
| `schraegbankdruecken_kh` | Schrägbankdrücken mit Kurzhanteln | `incline-dumbbell-press` | `incline-db-press` | sicher |
| `butterfly` | Butterfly | `pec-deck-fly` | `machine-chest-fly` | sicher |
| `fliegende_kabel` | Fliegende am Kabel | `cable-crossover` | `cable-fly` | sicher |
| `dips` | Dips | `chest-dip` | `dips` | sicher |
| `liegestuetze` | Liegestütze | `push-up` | `push-up` | sicher |
| `latzug` | Latzug | `wide-grip-lat-pulldown` | `lat-pulldown` | sicher |
| `latzug_eng` | Latzug eng | `v-bar-lat-pulldown` | `v-bar-lat-pulldown` | **unsicher** |
| `klimmzuege` | Klimmzüge | `pull-up` | `pull-up` | sicher |
| `rudern_kabel` | Rudern am Kabel | `seated-cable-row` | `seated-cable-row` | sicher |
| `rudern_maschine` | Rudern an der Maschine | `lever-seated-row` | `chest-supported-machine-row` | sicher |
| `rudern_langhantel` | Rudern mit Langhantel | `bent-over-barbell-row` | `barbell-row` | sicher |
| `rudern_kh` | Einarmiges Rudern | `one-arm-dumbbell-row` | `single-arm-db-row` | sicher |
| `ueberzuege_kabel` | Überzüge am Kabel | `straight-arm-pulldown` | `straight-arm-pulldown` | sicher |
| `rueckenstrecker` | Rückenstrecker | `back-extension` | `back-extension` | sicher |
| `kreuzheben` | Kreuzheben | `barbell-deadlift` | `deadlift` | sicher |
| `schulterdruecken_kh` | Schulterdrücken mit Kurzhanteln | `seated-dumbbell-shoulder-press` | `dumbbell-shoulder-press` | sicher |
| `schulterdruecken_maschine` | Schulterdrücken an der Maschine | `lever-shoulder-press` | `machine-shoulder-press` | sicher |
| `schulterdruecken_langhantel` | Schulterdrücken mit Langhantel | `seated-barbell-shoulder-press` | `seated-barbell-overhead-press` | **unsicher** |
| `seitheben` | Seitheben mit Kurzhanteln | `dumbbell-lateral-raise` | `lateral-raise` | sicher |
| `seitheben_kabel` | Seitheben am Kabel | `cable-lateral-raise` | `cable-lateral-raise` | **unsicher** |
| `butterfly_reverse` | Butterfly Reverse | `reverse-machine-fly` | `machine-reverse-fly` | sicher |
| `face_pulls` | Face Pulls | `face-pull` | `face-pull` | sicher |
| `shrugs` | Schulterheben (Shrugs) | `dumbbell-shrug` | `db-shrug` | sicher |
| `curls_kh` | Bizepscurls mit Kurzhanteln | `dumbbell-biceps-curl` | `bicep-curl` | sicher |
| `curls_sz` | Bizepscurls mit SZ-Stange | `ez-bar-curl` | `ez-bar-curl` | sicher |
| `curls_kabel` | Bizepscurls am Kabel | `cable-curl` | `cable-curl` | sicher |
| `hammercurls` | Hammercurls | `hammer-curl` | `hammer-curl` | sicher |
| `trizepsdruecken` | Trizepsdrücken am Kabel | `triceps-pushdown` | `tricep-pushdown` | sicher |
| `trizeps_ueberkopf` | Trizepsstrecken über Kopf | `cable-rope-overhead-triceps-extension` | `cable-overhead-tricep-extension` | **unsicher** |
| `french_press` | French Press | `skull-crusher` | `skull-crusher` | **unsicher** |
| `beinpresse` | Beinpresse | `leg-press` | `leg-press` | sicher |
| `kniebeuge` | Kniebeuge | `barbell-back-squat` | `squat` | sicher |
| `hackenschmidt` | Hackenschmidt-Kniebeuge | `hack-squat` | `hack-squat` | sicher |
| `bulgarian_split_squat` | Bulgarische Kniebeuge | `dumbbell-bulgarian-split-squat` | `bulgarian-split-squat` | sicher |
| `ausfallschritte` | Ausfallschritte | `dumbbell-forward-lunge` | `db-lunge` | sicher |
| `rumaenisches_kreuzheben` | Rumänisches Kreuzheben | `barbell-romanian-deadlift` | `romanian-deadlift` | sicher |
| `beinstrecker` | Beinstrecker | `leg-extension` | `leg-extension` | sicher |
| `beinbeuger` | Beinbeuger | `lying-leg-curl` | `leg-curl` | **unsicher** |
| `hip_thrust` | Hip Thrust | `barbell-hip-thrust` | `hip-thrust` | sicher |
| `adduktoren` | Adduktorenmaschine | `hip-adduction-machine` | `hip-adduction` | sicher |
| `abduktoren` | Abduktorenmaschine | `hip-abduction-machine` | `hip-abduction` | sicher |
| `wadenheben_stehend` | Wadenheben stehend | `standing-calf-raise-machine` | `machine-calf-raise` | sicher |
| `wadenheben_sitzend` | Wadenheben sitzend | `seated-calf-raise` | `seated-calf-raise` | sicher |
| `crunch_kabel` | Crunches am Kabel | `kneeling-cable-crunch` | `cable-crunch` | sicher |
| `crunch_maschine` | Bauchmaschine | `ab-crunch-machine` | `machine-seated-crunch` | sicher |
| `beinheben` | Beinheben | `hanging-leg-raise` | `hanging-leg-raise` | **unsicher** |

### Die 8 unsicheren Zuordnungen

Der Besitzer hat dazu keine Änderung gewünscht, deshalb gelten die Vorschläge aus der Tabelle.

| Übungs-ID | Warum unsicher | Vorschlag | Andere Möglichkeit |
|---|---|---|---|
| `latzug_eng` | V-Griff oder enge gerade Stange? | V-Griff | `close-grip-lat-pulldown`: Animation mit gerader Stange im engen Griff. Der gleichnamige RepDB-Text beschreibt aber zueinander zeigende Handflächen und müsste angepasst werden |
| `beinbeuger` | Liegend oder sitzend? | liegend | `seated-leg-curl` (Animation und Text) |
| `beinheben` | Hängend, liegend oder im Stütz? | hängend | `lying-leg-raise` oder `captains-chair-leg-raise` (jeweils Animation und Text) |
| `schulterdruecken_langhantel` | Sitzend oder stehend? | sitzend | Animation `standing-military-press`, Text `ohp` |
| `french_press` | Liegend; manche meinen damit über Kopf | liegend, gerade Stange | Mit SZ-Stange: Animation `ez-bar-skull-crusher`, Text `ez-bar-lying-tricep-extension` |
| `schraegdruecken_maschine` | Kein passender RepDB-Text | Text selbst schreiben | – |
| `seitheben_kabel` | Animation beidarmig, Text einarmig | Text an die Animation anpassen | – |
| `trizeps_ueberkopf` | Animation: Kabel etwa brusthoch, Text: unterer Kabelzug | Text an die Animation anpassen | – |

### Texte, die beim Einbau angepasst werden

Außer den drei letzten Zeilen oben (`schraegdruecken_maschine`, `seitheben_kabel`, `trizeps_ueberkopf`):

- `crunch_maschine`: Der Text nennt ein Brustpolster. In der Animation gibt es keins, dort werden Griffe über den
  Schultern gehalten und die Füße hinter Rollen gehakt.
- `schulterdruecken_kh`: Der Text sagt „Sitze oder stehe“, die Animation zeigt nur die sitzende Ausführung.

## Neue Übungen seit Version 1.12.0 (132)

**Alle Anleitungen und Tipps dieser 132 Übungen sind selbst geschrieben**, passend zur Animation. Kein Text stammt aus RepDB.
Die Muskeln folgen `catalog.json` des Animationsprojekts (Commit oben). Seitliche Bauchmuskeln zählen als Bauch, Hüftbeuger kennt die App nicht.
Alle Animationen wurden an zwei Zeitpunkten angesehen. Trainer oder Fachleute haben weder Animationen noch Texte geprüft.

| Übungs-ID | Übung | Animation (free-exercise-3d) |
|---|---|---|
| `negativ_bankdruecken` | Negativ-Bankdrücken | `decline-barbell-bench-press` |
| `bankdruecken_breit` | Bankdrücken, breiter Griff | `wide-grip-barbell-bench-press` |
| `bankdruecken_multipresse` | Bankdrücken an der Multipresse | `smith-machine-bench-press` |
| `schraegbankdruecken_multipresse` | Schrägbankdrücken an der Multipresse | `smith-machine-incline-bench-press` |
| `negativ_bankdruecken_kh` | Negativ-Bankdrücken mit Kurzhanteln | `decline-dumbbell-bench-press` |
| `bankdruecken_kh_neutral` | Bankdrücken mit Kurzhanteln, neutraler Griff | `neutral-grip-dumbbell-bench-press` |
| `schraegbankdruecken_kh_neutral` | Schrägbankdrücken mit Kurzhanteln, neutraler Griff | `incline-hammer-grip-dumbbell-press` |
| `fliegende_kh` | Fliegende mit Kurzhanteln | `dumbbell-fly` |
| `fliegende_schraeg_kh` | Schräge Fliegende mit Kurzhanteln | `incline-dumbbell-fly` |
| `fliegende_negativ_kh` | Negative Fliegende mit Kurzhanteln | `decline-dumbbell-fly` |
| `brustpresse_scheiben` | Brustpresse mit Hantelscheiben | `lever-chest-press` |
| `fliegende_kabel_unten` | Fliegende am Kabel von unten | `low-cable-crossover` |
| `brustdruecken_kabel` | Brustdrücken am Kabel, sitzend | `seated-cable-chest-press` |
| `liegestuetze_erhoeht` | Liegestütze, Hände erhöht | `incline-push-up` |
| `liegestuetze_fuesse_erhoeht` | Liegestütze, Füße erhöht | `feet-elevated-push-up` |
| `liegestuetze_breit` | Liegestütze, breiter Griff | `wide-push-up` |
| `latzug_eng_stange` | Latzug eng, gerade Stange | `close-grip-lat-pulldown` |
| `latzug_untergriff` | Latzug im Untergriff | `underhand-lat-pulldown` |
| `klimmzuege_untergriff` | Klimmzüge im Untergriff (Chin-ups) | `chin-up` |
| `klimmzuege_v_griff` | Klimmzüge am V-Griff | `v-bar-pull-up` |
| `klimmzuege_band` | Klimmzüge mit Band | `band-assisted-pull-up` |
| `rudern_umgekehrt` | Umgekehrtes Rudern | `inverted-row` |
| `rudern_kh_vorgebeugt` | Vorgebeugtes Rudern mit Kurzhanteln | `bent-over-dumbbell-row` |
| `rudern_kh_schraegbank` | Rudern auf der Schrägbank | `incline-dumbbell-row` |
| `rudern_langhantel_untergriff` | Rudern mit Langhantel, Untergriff | `reverse-grip-barbell-row` |
| `rudern_multipresse` | Rudern an der Multipresse | `smith-machine-bent-over-row` |
| `rudern_t_bar` | T-Bar-Rudern | `t-bar-row` |
| `rudern_t_bar_polster` | T-Bar-Rudern mit Brustpolster | `chest-supported-t-bar-row` |
| `rudern_hoch_maschine` | Hohes Rudern an der Maschine | `lever-high-row` |
| `ueberzuege_langhantel` | Überzüge mit Langhantel | `barbell-pullover` |
| `ueberzuege_kh` | Überzüge mit Kurzhantel | `dumbbell-pullover` |
| `shrugs_langhantel` | Schulterheben mit Langhantel | `barbell-shrug` |
| `rack_pulls` | Rack Pulls (Kreuzheben, erhöhter Start) | `rack-pull` |
| `superman` | Superman | `superman` |
| `schulterdruecken_langhantel_stehend` | Schulterdrücken mit Langhantel, stehend | `standing-military-press` |
| `push_press` | Push Press (mit Beinschwung) | `push-press` |
| `schulterdruecken_kh_stehend` | Schulterdrücken mit Kurzhanteln, stehend | `standing-dumbbell-shoulder-press` |
| `arnold_press` | Arnold Press | `arnold-dumbbell-press` |
| `schulterdruecken_multipresse` | Schulterdrücken an der Multipresse | `smith-machine-shoulder-press` |
| `schulterdruecken_kabel` | Schulterdrücken am Kabel, sitzend | `seated-cable-shoulder-press` |
| `schulterdruecken_kettlebell` | Schulterdrücken mit Kettlebells | `two-arm-kettlebell-press` |
| `frontheben_kh` | Frontheben mit Kurzhanteln | `dumbbell-front-raise` |
| `frontheben_kh_abwechselnd` | Frontheben mit Kurzhanteln, abwechselnd | `alternating-dumbbell-front-raise` |
| `frontheben_kabel` | Frontheben am Kabel | `cable-front-raise` |
| `frontheben_scheibe` | Frontheben mit Hantelscheibe | `front-plate-raise` |
| `seitheben_sitzend` | Seitheben sitzend | `seated-dumbbell-lateral-raise` |
| `aufrechtes_rudern_langhantel` | Aufrechtes Rudern mit Langhantel | `barbell-upright-row` |
| `aufrechtes_rudern_kh` | Aufrechtes Rudern mit Kurzhanteln | `dumbbell-upright-row` |
| `seitheben_vorgebeugt` | Vorgebeugtes Seitheben, sitzend | `seated-rear-delt-raise` |
| `reverse_flys_schraegbank` | Reverse Flys auf der Schrägbank | `incline-reverse-fly` |
| `reverse_flys_kabel` | Reverse Flys am Kabel | `cable-rear-delt-fly` |
| `band_pull_aparts` | Band auseinanderziehen (Pull-Aparts) | `band-pull-apart` |
| `curls_langhantel` | Bizepscurls mit Langhantel | `barbell-curl` |
| `drag_curls` | Drag Curls | `drag-curl` |
| `reverse_curls` | Reverse Curls (Obergriff) | `reverse-barbell-curl` |
| `scottcurls` | Scottcurls | `preacher-curl` |
| `scottcurls_maschine` | Scottcurls an der Maschine | `machine-preacher-curl` |
| `curls_kh_abwechselnd` | Bizepscurls abwechselnd | `alternating-dumbbell-curl` |
| `curls_kh_sitzend` | Bizepscurls sitzend | `seated-dumbbell-curl` |
| `curls_kh_schraegbank` | Bizepscurls auf der Schrägbank | `incline-dumbbell-curl` |
| `konzentrationscurls` | Konzentrationscurls | `concentration-curl` |
| `zottman_curls` | Zottman Curls | `zottman-curl` |
| `hammercurls_quer` | Hammercurls vor dem Körper | `cross-body-hammer-curl` |
| `hammercurls_schraegbank` | Hammercurls auf der Schrägbank | `incline-hammer-curl` |
| `hammercurls_seil` | Hammercurls am Seil | `cable-rope-hammer-curl` |
| `farmers_walk` | Farmer’s Walk | `farmers-walk` |
| `trizepsdruecken_seil` | Trizepsdrücken am Seil | `rope-triceps-pushdown` |
| `trizepsdruecken_untergriff` | Trizepsdrücken im Untergriff | `reverse-grip-triceps-pushdown` |
| `trizepsmaschine` | Trizepsmaschine | `machine-triceps-extension` |
| `french_press_sz` | French Press mit SZ-Stange | `ez-bar-skull-crusher` |
| `trizeps_ueberkopf_kh` | Trizepsstrecken über Kopf mit Kurzhantel | `standing-dumbbell-triceps-extension` |
| `trizeps_kickbacks` | Trizeps-Kickbacks | `dumbbell-triceps-kickback` |
| `bankdruecken_eng` | Enges Bankdrücken | `close-grip-barbell-bench-press` |
| `bodendruecken_kh` | Bodendrücken mit Kurzhanteln (Floor Press) | `dumbbell-floor-press` |
| `dips_trizeps` | Trizeps-Dips (aufrecht) | `triceps-dip` |
| `dips_bank` | Dips an der Bank | `bench-dip` |
| `liegestuetze_eng` | Enge Liegestütze | `close-grip-push-up` |
| `frontkniebeuge` | Frontkniebeuge | `barbell-front-squat` |
| `kniebeuge_box` | Box-Kniebeuge | `barbell-box-squat` |
| `kniebeuge_ueberkopf` | Überkopf-Kniebeuge | `overhead-squat` |
| `kniebeuge_zercher` | Zercher-Kniebeuge | `zercher-squat` |
| `kniebeuge_multipresse` | Kniebeuge an der Multipresse | `smith-machine-squat` |
| `kniebeuge_kh` | Kniebeuge mit Kurzhanteln | `dumbbell-squat` |
| `goblet_squat` | Goblet Squat | `goblet-squat` |
| `sumo_kniebeuge_kh` | Sumo-Kniebeuge mit Kurzhantel | `dumbbell-plie-squat` |
| `kniebeuge_koerpergewicht` | Kniebeuge ohne Gewicht | `bodyweight-squat` |
| `sprungkniebeuge` | Sprungkniebeuge | `jump-squat` |
| `thruster_kettlebell` | Thruster mit Kettlebells | `kettlebell-thruster` |
| `ausfallschritte_langhantel` | Ausfallschritte mit Langhantel | `barbell-lunge` |
| `ausfallschritte_gehend_langhantel` | Gehende Ausfallschritte mit Langhantel | `barbell-walking-lunge` |
| `ausfallschritte_gehend` | Gehende Ausfallschritte ohne Gewicht | `bodyweight-walking-lunge` |
| `ausfallschritte_rueckwaerts` | Ausfallschritte rückwärts | `dumbbell-reverse-lunge` |
| `bulgarian_split_squat_multipresse` | Bulgarische Kniebeuge an der Multipresse | `smith-machine-bulgarian-split-squat` |
| `ausfallschritt_spruenge` | Ausfallschritt-Sprünge | `split-squat-jump` |
| `step_ups_langhantel` | Step-ups mit Langhantel | `barbell-step-up` |
| `step_ups_kh` | Step-ups mit Kurzhanteln | `dumbbell-step-up` |
| `sternspruenge` | Sternsprünge | `star-jump` |
| `kreuzheben_trap_bar` | Kreuzheben mit Trap-Bar | `trap-bar-deadlift` |
| `kreuzheben_kabel` | Kreuzheben am Kabel | `cable-deadlift` |
| `kreuzheben_sumo` | Sumo-Kreuzheben | `sumo-deadlift` |
| `kreuzheben_gestreckt` | Kreuzheben mit gestreckten Beinen | `barbell-stiff-leg-deadlift` |
| `kreuzheben_gestreckt_kh` | Kreuzheben mit gestreckten Beinen, Kurzhanteln | `dumbbell-stiff-leg-deadlift` |
| `kreuzheben_einbeinig` | Einbeiniges Kreuzheben | `single-leg-dumbbell-deadlift` |
| `good_mornings` | Good Mornings | `good-morning` |
| `beinbeuger_sitzend` | Beinbeuger sitzend | `seated-leg-curl` |
| `kettlebell_swing` | Kettlebell Swing, einarmig | `one-arm-kettlebell-swing` |
| `glute_bridge_langhantel` | Glute Bridge mit Langhantel | `barbell-glute-bridge` |
| `glute_bridge` | Glute Bridge (Beckenheben) | `glute-bridge` |
| `glute_bridge_einbeinig` | Glute Bridge einbeinig | `single-leg-glute-bridge` |
| `glute_kickbacks` | Glute Kickbacks im Vierfüßlerstand | `glute-kickback` |
| `cable_pull_through` | Cable Pull-Through | `cable-pull-through` |
| `wadenheben_beinpresse` | Wadenheben an der Beinpresse | `leg-press-calf-raise` |
| `wadenheben_kh` | Wadenheben mit Kurzhanteln | `standing-dumbbell-calf-raise` |
| `crunches` | Crunches | `crunch` |
| `reverse_crunches` | Reverse Crunches | `reverse-crunch` |
| `fahrrad_crunches` | Fahrrad-Crunches | `bicycle-crunch` |
| `crunches_diagonal` | Diagonale Crunches | `cross-body-crunch` |
| `sit_ups` | Sit-ups | `sit-up` |
| `klappmesser` | Klappmesser | `jackknife-sit-up` |
| `crunches_zehen` | Crunches zu den Zehen | `toe-toucher` |
| `fersenberuehrungen` | Fersenberührungen | `alternating-heel-touch` |
| `beinheben_liegend` | Beinheben liegend | `lying-leg-raise` |
| `beinheben_stuetz` | Beinheben im Stütz | `captains-chair-leg-raise` |
| `dead_bug` | Dead Bug | `dead-bug` |
| `mountain_climbers` | Mountain Climbers | `mountain-climber` |
| `plank` | Unterarmstütz (Plank) | `plank` |
| `side_plank` | Seitstütz (Side Plank) | `side-plank` |
| `bauchroller` | Bauchroller (Ab Wheel) | `ab-wheel-rollout` |
| `russian_twists` | Russian Twists | `russian-twist` |
| `seitbeugen_kh` | Seitbeugen mit Kurzhantel | `dumbbell-side-bend` |
| `pallof_press` | Pallof Press | `pallof-press` |
| `holzhacker_kabel` | Holzhacker am Kabel | `standing-cable-wood-chop` |

## Offene Punkte

- `abduktoren`: Im Video geprüft, die Beine gehen gegen den Widerstand auseinander, also keine Verwechslung mit
  `adduktoren`. Die Animation färbt aber nur das Gesäß, sichtbar zwischen den Beinen. Unser Katalog nennt die Außenseite
  der Hüfte als Hauptmuskel. In „Technik“ gilt der Katalog.
- Kleinere Unterschiede zwischen Katalog und eingefärbten Muskeln gibt es öfter, z. B. beim Schulterdrücken
  (seitliche Schulter dort Hauptmuskel) und bei Dips (Trizeps dort Hilfsmuskel). Es gilt unser Katalog.
- Nach der Blaufärbung unterscheiden sich Haupt- und Hilfsmuskeln in der Animation nur noch über die Helligkeit.
  Deutlich getrennt sind sie in der Körperfigur.
- Einige RepDB-Texte klingen holprig oder enthalten Tippfehler („Curie die Gewichte“, „Entracke“): vorsichtig glätten,
  den Inhalt nicht verändern.
- Am PC geprüft: Die fünf Schleifen laufen ohne Sprung, der Mischmodus klappt am laufenden Video, Videos laufen offline.
- Vom Besitzer mit „Alles passt“ bestätigt, ohne Einzelheiten: Autostart und Stromsparmodus auf dem iPhone,
  Mischmodus über laufendem Video in Safari, Range-Antworten aus dem Cache in Safari.
