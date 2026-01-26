![HTML5](https://img.shields.io/badge/HTML5-orange?logo=html5\&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-blue?logo=css3\&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-yellow?logo=javascript\&logoColor=black)
![jQuery](https://img.shields.io/badge/jQuery-0769AD?logo=jquery\&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

# ♛ Dame-Spiel mit Zeitvorgabe

## Projektübersicht

Dieses Projekt ist eine voll funktionsfähige **Dame-Anwendung**, umgesetzt in **HTML5, CSS3 und JavaScript**. Das Spiel enthält alle klassischen Spielregeln, eine interaktive Benutzeroberfläche und fortgeschrittene Features wie **Undo/Redo**, **Zughistorie**, **Statistiken** und eine **zeitliche Zugkontrolle**.

Es eignet sich hervorragend, um Fähigkeiten in **Webentwicklung, Frontend-Logik, UX-Design und spielbasierter Benutzerinteraktion** zu demonstrieren.

---

## 🎮 Spielregeln

* **Ziel:** Alle gegnerischen Steine schlagen oder blockieren.
* **Zugregeln:**

  * Diagonal auf dunklen Feldern bewegen.
  * Nur ein Feld pro Zug, außer beim Schlag.
* **Schlagen & Mehrfachschlagen:**

  * Pflichtschlagen ist aktiviert.
  * Mehrfachschläge werden korrekt angezeigt und erzwungen.
* **Dame:**

  * Wenn eine Figur die gegnerische Grundlinie erreicht, wird sie zur „Dame“.
  * Dame kann vorwärts und rückwärts ziehen.
* **Zeitkontrolle:**

  * Jeder Spieler hat **60 Sekunden**, um eine Entscheidung zu treffen.
  * Zeit abgelaufen → Zug wird automatisch an den Gegner übergeben.
* **Spielende:**

  * Alle Figuren einer Farbe geschlagen.
  * Kein gültiger Zug möglich.
  * Gewinner wird klar in der Oberfläche und Zughistorie angezeigt.

---

## ⚙️ Umsetzung & Features

### Technologien

* **HTML5** – Struktur des Spiels, Spielfeld, Buttons und Zughistorie.
* **CSS3** – modernes, responsives Design, Farbcodierung, Akkordeons, Tabellen.
* **JavaScript + jQuery 3.7.1** – komplette Spiel-Logik, Timer, Undo/Redo, Zughistorie, Pflichtzüge.

### Features im Detail

1. **Interaktives Spielfeld**

   * Figuren können per Klick bewegt werden.
   * Pflichtschläge werden visuell hervorgehoben.
   * Letzter Zug wird deutlich in der Zughistorie angezeigt.

2. **Zughistorie & Statistik**

   * Historie **aller Züge** in scrollbarer Tabelle.
   * Spielerfarben farblich gekennzeichnet (Rot/Schwarz).
   * Aktion-Spalte zeigt Spielerfarbe farblich, Gewinnerzeilen grün hinterlegt.
   * Zughistorie ermöglicht **Reflexion eigener Spielzüge**, Lern- und Strategieverbesserung.

3. **Undo & Redo**

   * Jeder Zug kann rückgängig gemacht oder wiederhergestellt werden, inkl. Mehrfachschläge.

4. **Timer & Zugkontrolle**

   * Spieler müssen **innerhalb von 60 Sekunden eine Entscheidung treffen**.
   * Zeitdruck erhöht die Herausforderung und fördert schnelle strategische Entscheidungen.
   * Timer und „Am Zug“-Anzeige werden nach Spielende ausgeblendet.

5. **Responsive & modernes UI**

   * Saubere Trennung von HTML, CSS und JS.
   * Akkordeons für Anleitung und Statistik.
   * Buttons, Zughistorie und Spielfeld optisch modern und klar gestaltet.
   * Spielfeldrand mit Koordinaten (A–H, 1–8) für bessere Nachvollziehbarkeit der Züge.

6. **Gewinneranzeige**

   * Über dem Spielfeld sichtbar: klare visuelle Anzeige mit Pokal-Symbol.
   * Gewinner auch in der Zughistorie markiert: `🏆 Gewinner: Rot/Schwarz`.

### Warum dieses Spiel hervorsticht

* **Zeitdruck:** Spieler müssen Entscheidungen innerhalb einer vorgegebenen Zeit treffen, was schnelle strategische Reflexion erfordert.
* **Zughistorie:** Jede Aktion wird gespeichert, farblich codiert und reflektierbar – **Lernfaktor** für die eigene Spielstrategie.
* **Professionelles UX-Design:** Akkordeons, Scroll-Tabelle, Pflichtzüge visuell hervorgehoben.
* **Undo/Redo:** Ermöglicht taktische Experimente ohne Verlust des Spielflusses.
* **Saubere technische Umsetzung:** HTML, CSS, JS sauber getrennt, wartbarer Code, sofort startklar.

---

## 🚀 Installation & Nutzung

1. Repository klonen:

```bash
git clone https://github.com/wm87/fast-dame.git
```

2. In Browser öffnen:

```bash
cd fast-dame
open index.html
```

Keine weiteren Abhängigkeiten erforderlich, funktioniert **direkt offline**.

---

## 🏅 Was dieses Projekt zeigt

* **JavaScript-Fähigkeiten:** komplexe Logik, Pflichtzüge, Mehrfachschläge, Undo/Redo.
* **DOM-Manipulation mit jQuery:** interaktive Oberfläche, dynamische Zughistorie, Akkordeons.
* **UX & Design:** klare, moderne Tabellen, visuelle Hervorhebungen, intuitive Bedienung.
* **Reflexion & Strategie:** Zughistorie ermöglicht Analyse und Optimierung eigener Spielzüge.

---

## 🔖 Mögliche Erweiterungen

* KI-Gegner implementieren
* Animierte Züge oder Highlight für den letzten Zug
* Soundeffekte für Schläge und Gewinn

---

Dieses Projekt hebt sich von anderen Dame-Spielen ab, da **strategische Reflexion, Zeitdruck und eine klare UX mit professioneller Zughistorie** kombiniert werden – ideal, um sowohl Spielspaß als auch **technische Kompetenz** zu demonstrieren.


## 💻 Screenshot

![Dame-Spiel](assets/screenshot.png)

## 📄 Lizenz

Dieses Projekt ist unter der **MIT License** lizenziert. Siehe [LICENSE](LICENSE) für Details.
