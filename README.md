<div align="center">

<img src="public/favicon.svg" width="72" height="72" alt="">

# Fast Dame

**Dame auf Zeit als 3D-Brett im Browser. Gegen den Computer oder zu zweit am selben Gerät.**

[![Testen und veröffentlichen](https://github.com/wm87/fast-dame/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/wm87/fast-dame/actions/workflows/ci.yml)
[![TypeScript 6](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)](tsconfig.json)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL_2-000000?logo=threedotjs&logoColor=white)](src/scene/stage.ts)
[![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](vite.config.ts)
[![Lizenz: MIT](https://img.shields.io/badge/Lizenz-MIT-1F5FD0)](LICENSE)

### [▶ Demo: jetzt spielen](https://wm87.github.io/fast-dame/)

Kostenlos · ohne Anmeldung · ohne Werbung

[![Steinbrett in 3D: Eine rote Dame ist ausgewählt, ihr Ziel leuchtet und der bedrohte schwarze Stein ist umrandet](assets/screenshot.png)](https://wm87.github.io/fast-dame/)

</div>

Rubinrote Steine mit Goldkern spielen gegen schwarze mit blauem Licht im Inneren, auf einem Brett aus Marmor und dunklem Stein. Wer zu lange überlegt, verliert seinen Zug: Pro Zug bleiben 60 Sekunden, auf Wunsch nur 30 oder beliebig viel Zeit. Dahinter stecken ein vollständiges Regelwerk mit Schlagzwang und ein Computergegner in drei Stärken. Alles zusammen ist komprimiert rund 180 KB groß.

**Inhalt:** [Schnellstart](#schnellstart) · [Bedienung](#bedienung) · [Funktionen](#funktionen) · [Computergegner](#computergegner) · [Regeln](#regeln) · [Architektur](#architektur) · [Entwicklung](#entwicklung) · [Veröffentlichen](#veröffentlichen) · [Datenschutz](#datenschutz) · [Grenzen](#grenzen) · [Lizenz](#lizenz)

## Schnellstart

Auf dem eigenen Rechner läuft das Spiel mit Docker, ohne lokales Node.js:

```bash
git clone https://github.com/wm87/fast-dame.git
cd fast-dame
docker compose up
```

Oder mit Node.js ab Version 24:

```bash
npm ci
npm run dev
```

Das Spiel läuft danach unter **<http://localhost:5175>**. Ein Doppelklick auf `index.html` genügt nicht, weil Vite den Code erst übersetzen muss.

## Bedienung

1. Einen der umrandeten Steine wählen.
2. Eines der leuchtenden Felder wählen.
3. Kann derselbe Stein weiter schlagen, bleibt er ausgewählt, bis die Schlagfolge zu Ende ist.

| Eingabe  | Ziehen und schlagen                 | Zurücknehmen                                   | Wiederholen                                    | Kamera                           |
| -------- | ----------------------------------- | ---------------------------------------------- | ---------------------------------------------- | -------------------------------- |
| Maus     | anklicken                           | „Zurücknehmen“                                 | „Wiederholen“                                  | ziehen dreht, Mausrad zoomt      |
| Finger   | antippen                            | „Zurücknehmen“                                 | „Wiederholen“                                  | ziehen dreht, zwei Finger zoomen |
| Tastatur | <kbd>Tab</kbd> und <kbd>Enter</kbd> | <kbd>U</kbd> oder <kbd>Strg</kbd>+<kbd>Z</kbd> | <kbd>R</kbd> oder <kbd>Strg</kbd>+<kbd>Y</kbd> | „Ansicht zurücksetzen“ im Kopf   |

<kbd>N</kbd> startet ein neues Spiel, <kbd>Esc</kbd> hebt die Auswahl auf. Gegner, Stärke und Bedenkzeit stehen im Menü.

## Funktionen

**Eine Uhr, die fair bleibt**

Die Zeit läuft erst nach dem ersten Zug und nur für Menschen. Sie steht still, solange ein Dialog offen oder der Browser-Tab im Hintergrund ist. Die letzten fünf Sekunden sind zu hören. Eine Schlagfolge zählt als ein Zug und teilt sich dessen Zeit.

**Nur erlaubte Züge**

Ziehbare Steine sind umrandet, Ziele leuchten und bedrohte Steine sind markiert. Besteht Schlagzwang, sind nur Steine wählbar, die schlagen können. Der letzte Zug bleibt blau hinterlegt.

**Zurück und wieder vor**

Jeder Zug eines laufenden Spiels lässt sich zurücknehmen und wiederholen. Gegen den Computer geht es immer um deinen Zug samt seiner Antwort.

**Weiterspielen, wo du aufgehört hast**

Jeder Schritt wird im Browser gespeichert, mitsamt Verlauf und Siegen. Beim Laden spielt das Programm alle Züge nach. Ein beschädigter Spielstand fällt dabei auf und wird verworfen.

**Auch ohne 3D und ohne Maus**

Kann der Browser kein WebGL 2, erscheint ein flaches Brett mit denselben Regeln. Jedes Feld hat eine Beschreibung für Vorleseprogramme, etwa „c3: roter Stein, ziehbar“. Wer im System weniger Bewegung einstellt, bekommt keine Animationen. Auf langsamen Geräten senkt das Spiel die Auflösung von selbst.

## Computergegner

| Stärke | So entscheidet er                                                                        |
| ------ | ---------------------------------------------------------------------------------------- |
| Leicht | bewertet jeden Zug, aber mit einem kräftigen Zufallsanteil, und macht deshalb Fehler     |
| Mittel | rechnet drei Züge voraus                                                                 |
| Schwer | rechnet bis zu 16 Züge voraus, begrenzt auf 40.000 Stellungen pro Zug (Alpha-Beta-Suche) |

Schlagfolgen rechnet er auf jeder Stufe zu Ende. In die Bewertung fließen Steine, Damen, der Weg zur Umwandlung, die eigene Grundreihe und die Brettmitte ein. Der Code dazu steht in [`src/core/ai.ts`](src/core/ai.ts).

## Regeln

Rot beginnt. Wer dem Gegner alle Steine nimmt oder ihn einsperrt, gewinnt.

<details>
<summary><strong>Alle Regeln und wie das Spiel sie umsetzt</strong></summary>

<br>

| Regel                                                                           | Im Spiel                                      |
| ------------------------------------------------------------------------------- | --------------------------------------------- |
| Steine ziehen schräg vorwärts auf das nächste freie dunkle Feld                 | nur diese Ziele leuchten                      |
| Steine schlagen vorwärts, indem sie über einen gegnerischen Stein springen      | der bedrohte Stein ist umrandet               |
| Schlagen ist Pflicht, bei mehreren Möglichkeiten besteht freie Wahl             | andere Steine sind nicht wählbar              |
| Kann derselbe Stein weiter schlagen, muss er es tun                             | er bleibt ausgewählt                          |
| Auf der letzten Reihe wird ein Stein zur Dame                                   | er bekommt eine Krone                         |
| Damen ziehen und schlagen auch rückwärts, aber nur ein Feld weit                | auch direkt nach der Umwandlung im selben Zug |
| Ist die Zeit um, kommt der Gegner an die Reihe                                  | bereits Geschlagenes bleibt geschlagen        |
| Verloren hat, wer keine Steine mehr hat oder nicht mehr ziehen kann             | das Ergebnis erscheint mit Begründung         |
| Unentschieden bei der dritten gleichen Stellung oder nach 50 ruhigen Damenzügen | beide Seiten zusammen gezählt                 |

</details>

Der Verlauf benutzt eine kurze Schreibweise: `c3-d4` zieht, `c3xe5xg7` schlägt zwei Steine.

## Architektur

Die Spielregeln wissen nichts vom Browser, und die 3D-Szene entscheidet nichts: Sie zeigt eine Stellung und meldet, welches Feld angeklickt wurde.

```mermaid
flowchart LR
  ui["<b>src/ui</b><br>Eingaben, Anzeige, Ton"]
  app["<b>src/app</b><br>Ablauf, Uhr, Statistik"]
  core["<b>src/core</b><br>Regeln, Computergegner"]
  scene["<b>src/scene</b><br>3D-Szene"]
  storage[("localStorage")]

  ui -->|"gewählter Zug"| app
  app -->|"Ereignis, Zustand, Restzeit"| ui
  ui -->|"erlaubte Züge abfragen"| core
  app -->|"prüfen und ausführen"| core
  core -->|"neuer Zustand"| app
  ui -->|"Stellung"| scene
  scene -->|"angeklicktes Feld"| ui
  app <-->|"Spielstand"| storage
```

- **Unveränderlicher Zustand:** Jeder Zug liefert eine neue Stellung, statt die alte zu ändern.
- **Die Zugliste genügt:** Zurücknehmen, Wiederholen und Laden spielen die Züge einfach neu ab. Auch eine abgelaufene Zeit steht in der Liste.
- **Ein Zuggenerator für alle:** Die Markierungen auf dem Brett und der Computergegner nutzen [dieselben Funktionen](src/core/moves.ts). Der Computer kann also nicht schummeln.
- **Abgeschirmter Kern:** ESLint verbietet in `src/core` den Zugriff auf `document`, `window` und `localStorage` sowie Importe aus Oberfläche und Ablauf.
- **Austauschbare Szene:** Die Oberfläche kennt nur die [Schnittstelle `Stage`](src/ui/stage.ts). Das HTML-Brett läuft immer mit, als Ersatz ohne WebGL und für Tastatur und Vorleseprogramme.

## Entwicklung

| Aufgabe                            | Befehl                  |
| ---------------------------------- | ----------------------- |
| Entwicklungsserver starten         | `npm run dev`           |
| Format, Lint, Tests und Build      | `npm run check`         |
| Tests                              | `npm test`              |
| Tests mit Abdeckung des Regelkerns | `npm run test:coverage` |
| Code formatieren                   | `npm run format`        |
| Fertige Seite nach `dist/` bauen   | `npm run build`         |

Mit Docker steht `docker compose run --rm app` davor, zum Beispiel `docker compose run --rm app npm run check`. Beim ersten Mal installiert `docker compose run --rm app npm ci` die Pakete.

Die Tests prüfen die Regeln einzeln und vergleichen die Zahl aller möglichen Zugfolgen bis zur Tiefe sechs mit bekannten Referenzwerten. Der Computer spielt 20 komplette Partien gegen sich selbst, und nach jedem Zug wird nachgezählt, ob kein Stein verloren ging. Weitere Tests bedienen Oberfläche und Uhr. Bei jedem Push auf `main` und jedem Pull Request läuft alles in der [CI](.github/workflows/ci.yml).

Fehler gefunden oder eine Idee? [Schreib ein Issue.](https://github.com/wm87/fast-dame/issues)

## Veröffentlichen

Nach jedem Push auf `main` stellt derselbe Workflow das Spiel auf GitHub Pages online. Schlägt eine Prüfung fehl, bleibt die bisherige Version stehen. Einmalig nötig ist unter _Settings → Pages → Source_ die Auswahl „GitHub Actions“.

Wer das Repository forkt, passt außerdem in `index.html` die Adressen bei `og:url` und `og:image` an. Der Inhalt von `dist/` läuft auch auf jedem anderen Webserver, selbst in einem Unterordner.

## Datenschutz

- Spielstand, Statistik und Einstellungen bleiben im Speicher des Browsers und verlassen das Gerät nicht
- Keine Cookies, keine Analyse, keine Verbindung zu fremden Servern, auch nicht für Schriften
- Die veröffentlichte Seite liegt bei GitHub Pages; für den Abruf gilt die [Datenschutzerklärung von GitHub](https://docs.github.com/de/site-policy/privacy-policies/github-general-privacy-statement)

## Grenzen

- **Eine Regelvariante:** Damen ziehen nur ein Feld weit. Varianten mit weit ziehender Dame gibt es nicht.
- **Feste Farben:** Gegen den Computer spielst du immer Rot und beginnst.
- **Ein Gerät für alle:** Partien über das Internet gibt es nicht, dafür wäre ein Server nötig.
- **Ein Browser, ein Gedächtnis:** Spielstände wandern nicht auf andere Geräte.
- **Handys:** Das Layout passt sich an Hoch- und Querformat an, auf echten Geräten ist es noch nicht getestet.
- **Eine Sprache:** Oberfläche und Regeln gibt es nur auf Deutsch.

## Lizenz

[MIT](LICENSE): Nutzen, ändern und weitergeben ist erlaubt, solange der Lizenztext dabeibleibt. Die 3D-Darstellung baut auf [Three.js](https://threejs.org) auf, das ebenfalls unter der MIT-Lizenz steht.
