# AI Learning Coach

Ein vollständig lokaler, persönlicher Lerncoach für dein 24-Wochen-Solution-Architect-Bootcamp
(Theorie, SQL, FamilyFlow, Coach Björn). Kein Server, keine Datenbank, kein Login —
alles läuft im Browser, aller Fortschritt liegt in `localStorage`.

## Design

„Konstruktionsheft" — eine Blaupausen-Ästhetik, die zu deinem Maschinenbau-Hintergrund passt:
dunkles Blaupausen-Navy, Bernstein als Zeichenstift-Akzent, Wochenkarten wie nummerierte
Zeichnungsblätter ("BLATT 01/24"), und ein Fortschrittsbalken im Stil einer technischen
Maßlinie statt eines generischen Ladebalkens.

## Starten

Browser blockieren `fetch()` auf lokale Dateien bei einfachem Doppelklick (`file://`).
Zwei Optionen:

**Lokal testen:**
```bash
cd ai-learning-coach
python3 -m http.server 8080
# dann im Browser: http://localhost:8080
```

**Dauerhaft nutzen (wie FamilyFlow / Coach Björn):** Ordnerinhalt in ein GitHub-Repo pushen
und GitHub Pages aktivieren. Die App ist danach unter deiner GitHub-Pages-URL erreichbar
und als PWA auf dem Homescreen installierbar (Icon, Offline-Fähigkeit durch `sw.js`).

## Architektur

```
index.html          — App-Shell, Navigation, Script-Reihenfolge
css/style.css        — komplettes Design-System (ein File)
js/storage.js        — localStorage-Wrapper + Progress-Schema
js/app.js            — Datenladen, Router, Gamification-Engine, Theme
js/dashboard.js       js/week.js         js/anki.js
js/quiz.js            js/coach.js        js/podcast.js
js/knowledge.js        js/erfolge.js     js/progress-view.js
js/einstellungen.js   js/notifications.js
data/*.json          — sämtliche Lerninhalte (Engine/Content strikt getrennt)
sw.js                — Service Worker (Network-First für /data, Cache-First für App-Shell)
manifest.json        — PWA-Manifest
icons/               — App-Icons
```

Kein Framework, keine Build-Tools, keine Pflicht-Bibliotheken — genau wie FamilyFlow und
Coach Björn. Die einzige externe Ressource sind die Google Fonts (Space Grotesk, Inter,
JetBrains Mono); fallen sie offline aus, greifen System-Fonts als Fallback.

## Wochen 1–8 im Detail, Wochen 9–24 als Kurzfassung

Die ersten zwei Monate (Wochen 1–8) sind vollständig mit echten Podcast-Skripten, Anki-Karten
und Praxisaufgaben aus deinem Konzept ausgearbeitet. Monat 3–6 (Wochen 9–24) sind bereits mit
echten Themen, Aufgaben und Reflexionsfragen befüllt, aber mit kürzeren Podcast-Kurzskripten —
das lässt sich jederzeit erweitern.

## Content erweitern (keine Code-Änderung nötig)

- **Neue/ausführlichere Woche:** Eintrag in `data/weeks.json` ergänzen bzw. `podcast.skript`
  verlängern. Feldstruktur einfach von Woche 1–8 übernehmen.
- **Neue Anki-Karten:** Karte im passenden Deck in `data/anki.json` ergänzen (`id`, `frage`, `antwort`).
- **Neues Quiz:** Eintrag mit passender `id` (Format `woche-NN`) in `data/quiz.json` ergänzen.
- **Neuer Wissensbaum-Knoten:** Eintrag in `data/knowledge.json`, `abhaengigkeiten` verweist auf
  andere Knoten-IDs.
- **Neuer Meilenstein:** Eintrag in `data/achievements.json`
  (`bedingung.typ`: `kartenGelernt` | `aufgabenErledigt` | `serieTage` | `wochenAbgeschlossen` |
  `decksEroeffnet` | `quizAbsolviert`).

## Bekannte Vereinfachungen (bewusst für V1)

- **Push-Benachrichtigungen:** Ohne eigenen Server nur Vordergrund-Benachrichtigungen möglich,
  wenn die App offen ist (`Notification`-API). Echter Hintergrund-Push bräuchte einen Server.
- **Podcast-Vorlesen:** Nutzt die im Browser eingebaute Web-Speech-API (`speechSynthesis`),
  keine externe TTS-Bibliothek, daher keine Audio-Dateien nötig — Qualität hängt vom Browser ab.
- **Quiz-Typen:** Multiple Choice und Lückentext sind fertig umgesetzt; Drag & Drop, Reihenfolge
  und "Code vervollständigen" aus dem Ursprungskonzept sind in der Datenstruktur vorbereitbar,
  aber noch nicht als Frage-Typ im Quiz-Renderer implementiert.
- **Spaced Repetition:** Vereinfachter SM-2-artiger Algorithmus (kein Anki-Import/-Export als
  `.apkg`, nur eigenes JSON-Format).
