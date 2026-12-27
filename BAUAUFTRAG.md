# Bauauftrag: Umbau AI Learning Coach

Für Claude Code. Repository: `svoit1989-del/AILearning` (Vanilla JS, GitHub Pages, kein Build, kein Backend).

**Startprompt:**

> Lies BAUAUFTRAG.md vollständig. Setze nur Phase 1 um, prüfe die Abnahmekriterien und stoppe dann, damit ich testen kann. Arbeite auf einem eigenen Branch.

## 1. Ziel

Die bestehende App wird umgebaut, nicht ersetzt. Stefan öffnet sie am Handy, sieht auf der Startseite sofort den nächsten Lernschritt und lernt danach direkt in der App.

- Dashboard mit Fortschritt, Tipp des Tages und Neuigkeiten
- SQL in der App üben, mit sofortiger Rückmeldung. Startniveau: ganz am Anfang
- KI lernen an den eigenen Projekten FamilyFlow und Coach Björn

## 2. Regeln

- Oberfläche komplett auf Deutsch, Anrede „du“, einfache Sätze
- Kein Framework, kein Build-Schritt, kein Server. Einzige neue Bibliothek: sql.js 1.17.0, lokal unter `vendor/`
- Relative Pfade, weil GitHub Pages die App in einem Unterordner ausliefert
- Design „Konstruktionsheft“ behalten: Farbvariablen, Karten (`card card--sheet`) und `masslinie()` aus `css/style.css` und `js/app.js` nutzen
- Handy zuerst: 360 px Breite ohne seitliches Scrollen der Seite, Tippflächen mindestens 44 px, Eingabefelder mindestens 16 px Schrift
- Hell- und Dunkelmodus müssen beide funktionieren
- Das Repository ist öffentlich: keine echten Familien-, Gesundheits- oder Trainingsdaten, keine Schlüssel oder IDs
- Gespeicherter Fortschritt bleibt erhalten. Die Schlüssel `alc_progress_v1` und `alc_settings_v1` nicht umbenennen
- SQL-Ergebnisse, Nutzereingaben und Neuigkeiten vor `innerHTML` maskieren oder per `textContent` setzen

## 3. Ausgangslage (Commit 9f8e900)

Geprüfte Befunde:

1. **Die App startet nicht.** Alle Dateien liegen im Hauptordner, der Code erwartet `js/`, `css/`, `data/` und `icons/`. Im Browser getestet: leere Seite, 404 für Skripte und CSS. Mit richtigen Ordnern laufen alle vorhandenen Seiten fehlerfrei.
2. **Neue Fortschrittsfelder würden fehlen.** `loadProgress()` gibt den gespeicherten Stand unverändert zurück. Fehlt dort ein neues Feld, stürzt der Zugriff ab. Der Import in `einstellungen.js` hat dasselbe Problem.
3. **Updates kommen nicht an.** `sw.js` liefert App-Dateien immer zuerst aus dem Cache.
4. **10 Menüpunkte** sind am Handy zu viele.
5. **SQL-Aufgaben verweisen nach außen**, z. B. auf „Papier oder einen Online-SQL-Editor“ in Woche 1.
6. **Punkte lassen sich beliebig sammeln**, z. B. durch wiederholtes An- und Abhaken eines Bausteins.
7. Quizze gibt es nur für die Wochen 1 bis 8, die Podcast-Skripte ab Woche 9 sind Kurzfassungen.

## 4. Zielstruktur

```
index.html  manifest.json  sw.js  README.md  BAUAUFTRAG.md
css/style.css
icons/icon-192.png, icon-512.png
js/      vorhandene Skripte + sql-engine.js, sql.js, ki.js, wiederholen.js
data/    vorhandene JSON-Dateien + sql-lektionen.json, sql-seed.sql,
         sql-kontrolle.sql, ki-projekte.json, tipps.json, news.json
vendor/  sql-wasm.js, sql-wasm.wasm
tests/   test-sql.js
```

## 5. Navigation

| Menüpunkt | Route | Inhalt |
|---|---|---|
| Heute | `#/dashboard` | Startseite |
| SQL | `#/sql`, `#/sql/<lektion-id>`, `#/sql/frei` | Lernpfad, Lektion, freies Üben |
| KI | `#/ki`, `#/ki/<lektion-id>` | Projektlektionen, darunter die 24 Bootcamp-Wochen |
| Wiederholen | `#/wiederholen` | Karteikarten und Quiz |
| Fortschritt | `#/fortschritt` | Verlauf, Wissensbaum, Erfolge |

- Einstellungen: Zahnrad oben rechts
- Alte Routen (`lernplan`, `woche/…`, `anki/…`, `quiz/…`, `podcast/…`, `wissensbaum`, `erfolge`, `coach`, `einstellungen`) funktionieren weiter. `coach` leitet auf Heute um
- Auf Unterseiten bleibt der übergeordnete Menüpunkt markiert und es gibt einen Zurück-Link

## 6. Startseite „Heute“

Reihenfolge am Handy:

1. **Weiter lernen:** genau ein Hauptknopf zum nächsten offenen Schritt, mit geschätzter Dauer. Priorität: angefangene SQL-Lektion, dann ab 15 fälligen Karten das Wiederholen, dann nächste SQL-Lektion oder KI-Lektion im Wechsel
2. **Stand:** Lernserie, SQL-Fortschritt, KI-Fortschritt, fällige Karten
3. **Tipp des Tages:** aus `data/tipps.json`, Auswahl über das Datum, damit er den ganzen Tag gleich bleibt
4. **Neuigkeiten:** die 3 neuesten aus `data/news.json`, Rest aufklappbar. „Neu“-Markierung, bis sie angesehen wurden
5. **Diese Woche:** Bausteine der aktuellen Bootcamp-Woche, kompakt

Fehlt eine Inhaltsdatei oder ist sie leer, zeigt nur dieser Block einen freundlichen Hinweis. Der Rest der Seite funktioniert.

## 7. SQL-Bereich

Lektionsseite: Erklärung, ausführbares Beispiel, verwendete Tabellen zum Aufklappen (Spalten und Beispielzeilen), dann die Aufgaben nacheinander.

Je Aufgabe:

- Eingabefeld in `--font-mono` mit `autocapitalize="off"`, `autocorrect="off"`, `spellcheck="false"`. Typografische Anführungszeichen vor dem Ausführen in gerade umwandeln
- Tippleiste über dem Feld für das Handy: `SELECT`, `FROM`, `WHERE`, `*`, `'`, `,`, `=`, `;`
- Knopf „Ausführen“: ruft `SqlEngine.pruefe()` auf, zeigt Meldung und Ergebnistabelle. Die Tabelle scrollt in ihrem eigenen Rahmen
- Tipp 1, dann Tipp 2, danach „Lösung zeigen“
- Richtig: grüne Meldung und Knopf zur nächsten Aufgabe. Nie nur Farbe verwenden, immer auch Text
- Der letzte Versuch bleibt gespeichert

Regeln:

- Alle Lektionen sind frei zugänglich, die Reihenfolge ist nur eine Empfehlung
- 10 XP je gelöster Aufgabe, 5 XP nach angezeigter Lösung, jeweils nur einmal
- Freies Üben: gleiche Tabellen, `SqlEngine.ausfuehren()`, ohne Bewertung
- sql.js erst beim Öffnen des SQL-Bereichs laden, mit Ladeanzeige und deutscher Fehlermeldung
- In `weeks.json` die SQL-Aufgaben so umformulieren, dass sie auf die Lektion oder das freie Üben zeigen. Kein Verweis auf Papier oder externe Editoren

Zuordnung: Woche 1 → Lektion 1, Woche 2 → 2, Wochen 3 und 4 → 3, Woche 5 → 6, Woche 6 → 4 und 5, Woche 7 → 6, Woche 8 → 8, ab Woche 9 → freies Üben. CASE, UNION, CTE und Window Functions laufen dort ebenfalls.

Lektionen, Übungsdaten, Prüflogik und Test sind fertig, siehe Anhang.

## 8. KI-Bereich

Datei `data/ki-projekte.json`, Aufbau je Lektion:

```json
{ "id": "ki-1", "nummer": 1, "titel": "", "projekt": "Coach Björn", "dauerMin": 10,
  "idee": "", "beispiel": "", "aufgabe": "", "musterantwort": "", "merksatz": "",
  "fragen": [ { "frage": "", "optionen": ["", "", ""], "antwortIndex": 0, "erklaerung": "" } ] }
```

Je Lektion 200 bis 300 Wörter, eine Mini-Aufgabe mit Notizfeld und Musterantwort, 3 Fragen mit sofortiger Rückmeldung. Fachwörter beim ersten Auftreten erklären.

| Nr. | Thema | Projektbezug | Mini-Aufgabe |
|---|---|---|---|
| 1 | Tokens und Kontextfenster | Coach Björn: warum ein kompakter Wochenbericht besser ist als die ganze Trainingshistorie | Entscheiden, welche 5 Angaben in den Bericht gehören |
| 2 | Gute Prompts, feste Ausgabeformate | Coach Björn: 4-Wochen-Plan als JSON anfordern | Einen vagen Prompt verbessern: Rolle, Daten, Grenzen, Format |
| 3 | Halluzinationen und Prüfung | Coach Björn: Plan vor dem Import prüfen | 3 Prüfregeln aufschreiben, z. B. Pflichtfelder, gültige Daten, maximale Steigerung |
| 4 | RAG: eigenes Wissen nutzen | FamilyFlow: Essensvorschläge aus Rezepten und Vorrat | Festlegen, welche Daten vor der Frage herausgesucht werden |
| 5 | Schnittstellen und MCP | FamilyFlow und Coach Björn: Google Sheets, Trello, Google Kalender | Zuordnen: welches System liefert was, was darf geschrieben werden |
| 6 | Agenten mit Freigabe | FamilyFlow: Einkaufsliste automatisch vorbereiten | Markieren, bei welchen Schritten ein Mensch zustimmen muss |

Fachlich sauber bleiben: Ein Prüfschritt senkt das Risiko falscher Antworten, er beseitigt es nicht. Trainingsbeispiele sind Lernbeispiele, keine Trainings- oder Gesundheitsberatung.

Der Podcast wird in der jeweiligen Bootcamp-Woche abgespielt, nicht mehr über einen eigenen Menüpunkt. Die PIM-, CPQ- und camos-Inhalte in den Wochen bleiben unverändert.

## 9. Tipps und Neuigkeiten

`data/tipps.json`: 30 kurze Tipps, je höchstens 200 Zeichen, gemischt aus SQL, KI und Lernen.

```json
{ "tipps": [ { "id": "t-01", "bereich": "SQL", "text": "Prüfe ein DELETE zuerst mit SELECT und derselben WHERE-Bedingung." } ] }
```

`data/news.json` startet mit leerer Liste. **Keine Neuigkeiten erfinden.** Stefan bekommt die Datei wöchentlich fertig recherchiert und lädt sie hoch.

```json
{ "stand": "", "news": [] }
```

Format je Eintrag: `id`, `datum` (JJJJ-MM-TT), `titel`, `text` (2 Sätze), `fuerMich` (1 Satz), `quelle`, `url`. Nur `https`-Links ausgeben, mit `target="_blank" rel="noopener"`. Ist `stand` älter als 14 Tage, das Datum sichtbar als veraltet kennzeichnen.

## 10. Fortschritt und Migration

Neue Felder in `defaultProgress()`:

```js
sql: {},           // { "1-1": { geloest: true, mitLoesung: false, versuch: "SELECT …", datum: "2026-12-27" } }
kiLektionen: {},   // { "ki-1": { fertig: true, richtig: 3, notiz: "" } }
newsGesehen: [],   // IDs
xpVergeben: {}     // { "sql:1-1": true } verhindert doppelte Punkte
```

Laden, Import und Reset nutzen dieselbe Funktion:

```js
function mitStandardwerten(p) {
  return { ...defaultProgress(), ...(p && typeof p === 'object' ? p : {}) };
}
```

- `addXPEinmal(schluessel, punkte)` für Bausteine, Wochenabschluss, Podcast, Reflexion, Quiz, SQL und KI. Karteikarten behalten `addXP()`. Bereits vorhandene Punkte nicht verändern
- Abschlüsse, die beim Update schon gespeichert sind, einmalig in `xpVergeben` eintragen, ohne Punkte zu vergeben
- Neue Erfolge: erste SQL-Aufgabe, erste SQL-Lektion, alle 24 SQL-Aufgaben, alle 6 KI-Lektionen. Neue Bedingungstypen in `checkAchievements()` **und** `renderErfolge()` ergänzen

## 11. Service Worker

- `CACHE_VERSION` auf `alc-v2`
- App-Dateien des eigenen Ursprungs: zuerst Netz (`fetch(request, { cache: 'no-cache' })`), bei Fehler Cache. Damit entfällt das Löschen der Browserdaten nach Updates
- `vendor/`: zuerst Cache
- Neue Dateien in `APP_SHELL` aufnehmen, auch alle Dateien aus `data/` und die `.wasm`-Datei
- Nur erfolgreiche GET-Antworten speichern, beim Aktivieren nur alte Caches mit Präfix `alc-` löschen. Auf derselben Adresse laufen auch FamilyFlow und Coach Björn, deren Caches dürfen nicht angefasst werden. Der heutige Code löscht sie

## 12. Phasen

Nach jeder Phase stoppen. Stefan lädt hoch, testet am Handy und gibt Rückmeldung.

**Phase 1: App läuft, neue Startseite**

```bash
mkdir -p js css data icons vendor tests
git mv style.css css/
git mv icon-192.png icon-512.png icons/
for f in *.js;   do [ "$f" = sw.js ]         || git mv "$f" js/;   done
for f in *.json; do [ "$f" = manifest.json ] || git mv "$f" data/; done
```

Dazu Migration (10), Service Worker (11), Navigation (5), Startseite (6), Tipps und leere Neuigkeiten (9). SQL und KI zeigen vorerst die vorhandenen Inhalte.

Abnahme: keine 404 und keine Konsolenfehler, alle alten Routen öffnen sich, ein alter Spielstand ohne neue Felder lädt mit unveränderten Punkten, die App startet offline nach dem ersten Besuch.

**Phase 2: SQL**

Dateien aus dem Anhang anlegen, sql.js holen, Oberfläche nach Abschnitt 7 bauen.

```bash
tmp=$(mktemp -d) && (cd "$tmp" && npm pack sql.js@1.17.0 && tar xzf sql.js-1.17.0.tgz)
cp "$tmp"/package/dist/sql-wasm.js "$tmp"/package/dist/sql-wasm.wasm vendor/
cp "$tmp"/package/LICENSE vendor/sql.js-LICENSE
node tests/test-sql.js   # erwartet: 88/88 Prüfungen bestanden
```

Abnahme: Test besteht, alle 24 Aufgaben sind im Browser lösbar, Tippfehler ergeben deutsche Hinweise, Fortschritt übersteht das Neuladen, SQL funktioniert offline, Bedienung bei 360 px geprüft.

**Phase 3: KI**

Sechs Projektlektionen schreiben und einbauen, Podcast in die Wochen verschieben.

Abnahme: alle Lektionen vollständig, Fragen geben sofort Rückmeldung, Notizen bleiben gespeichert.

**Phase 4: Feinschliff**

Erfolge, Seite Fortschritt zusammenführen, README aktualisieren, beide Farbmodi und Tastaturbedienung prüfen.

## 13. Nicht Teil des Auftrags

Kein Login, kein Server, keine KI-Schnittstelle in der App, kein Anki-Export, keine Änderungen an den Repositories FamilyFlow und Coach-Bjoern.

## Anhang: fertige Dateien

Getestet mit sql.js 1.17.0 unter Node und Chromium. Unverändert übernehmen. Dieses Skript legt alle Dateien im Projektordner an:

```bash
python3 - <<'EOF'
import re, pathlib
text = pathlib.Path('BAUAUFTRAG.md').read_text(encoding='utf-8')
for pfad, inhalt in re.findall(r'^### Datei: (\S+)\n\n```\w+\n(.*?)\n```$', text, re.S | re.M):
    ziel = pathlib.Path(pfad)
    ziel.parent.mkdir(parents=True, exist_ok=True)
    ziel.write_text(inhalt + '\n', encoding='utf-8')
    print('angelegt:', pfad)
EOF
```

### Datei: js/sql-engine.js

```js
// sql-engine.js — SQLite im Browser (sql.js) und Prüfung der Übungen
const SqlEngine = {
  SQL: null, seed: '', kontrolle: '',

  async init() {
    if (this.SQL) return;
    const holen = async (pfad) => {
      const r = await fetch(pfad);
      if (!r.ok) throw new Error(`${pfad} nicht gefunden (${r.status})`);
      return r.text();
    };
    const [seed, kontrolle] = await Promise.all([holen('data/sql-seed.sql'), holen('data/sql-kontrolle.sql')]);
    const SQL = await initSqlJs({ locateFile: () => 'vendor/sql-wasm.wasm' });
    Object.assign(this, { seed, kontrolle, SQL });
  },

  // Jede Ausführung startet mit einer frischen Datenbank.
  neueDb(mitKontrolle = false) {
    const db = new this.SQL.Database();
    db.run(this.seed);
    if (mitKontrolle) db.run(this.kontrolle);
    return db;
  },

  // Führt SQL aus. Rückgabe: { spalten, zeilen } der letzten Abfrage mit Ergebnis.
  // pruefabfrage: zeigt bei INSERT/UPDATE/DELETE den Tabellenzustand danach.
  ausfuehren(sql, { mitKontrolle = false, pruefabfrage = null } = {}) {
    const db = this.neueDb(mitKontrolle);
    try {
      let zuletzt = null;
      for (const stmt of db.iterateStatements(sql)) {
        const spalten = stmt.getColumnNames();
        const zeilen = [];
        while (stmt.step()) {
          zeilen.push(stmt.get());
          if (zeilen.length > 5000) throw new Error('ZU_VIELE_ZEILEN');
        }
        if (spalten.length) zuletzt = { spalten, zeilen };
      }
      if (pruefabfrage) {
        const r = db.exec(pruefabfrage)[0];
        return r ? { spalten: r.columns, zeilen: r.values } : { spalten: [], zeilen: [] };
      }
      return zuletzt || { spalten: [], zeilen: [] };
    } finally { db.close(); }
  },

  zelle(v) {
    if (v === null) return 'NULL';
    return typeof v === 'number' ? 'n:' + (Math.round(v * 100) / 100) : 't:' + v;
  },

  vergleiche(ist, soll, aufgabe) {
    if (!ist.spalten.length) return 'Deine Eingabe liefert kein Ergebnis. Beginnt sie mit SELECT?';
    if (ist.spalten.length !== soll.spalten.length)
      return `Erwartet: ${soll.spalten.length} Spalte(n). Dein Ergebnis hat ${ist.spalten.length}.`;
    if (ist.zeilen.length !== soll.zeilen.length)
      return `Erwartet: ${soll.zeilen.length} Zeile(n). Dein Ergebnis hat ${ist.zeilen.length}.`;
    const text = (e) => e.zeilen.map(z => JSON.stringify(z.map(this.zelle)));
    const a = text(ist), b = text(soll);
    if ([...a].sort().join('\n') !== [...b].sort().join('\n'))
      return 'Die Größe stimmt, aber einzelne Werte weichen ab. Prüfe Spalten, Spaltenreihenfolge und Bedingung.';
    if (aufgabe.reihenfolgeWichtig) {
      // sortierSpalte: nur diese Spalte muss sortiert sein (Gleichstände erlaubt)
      const s = aufgabe.sortierSpalte;
      const folge = (e, t) => s === undefined ? t : e.zeilen.map(z => this.zelle(z[s]));
      if (folge(ist, a).join('\n') !== folge(soll, b).join('\n'))
        return 'Die Zeilen stimmen, nur die Reihenfolge noch nicht. Schau dir ORDER BY an.';
    }
    return null;
  },

  // Rückgabe: { richtig, meldung, ergebnis }
  pruefe(sql, aufgabe) {
    const opt = { pruefabfrage: aufgabe.pruefabfrage || null };
    let ergebnis;
    try { ergebnis = this.ausfuehren(sql, opt); }
    catch (e) { return { richtig: false, meldung: this.fehlerDeutsch(e.message), ergebnis: null }; }
    const abweichung = this.vergleiche(ergebnis, this.ausfuehren(aufgabe.loesung, opt), aufgabe);
    if (abweichung) return { richtig: false, meldung: abweichung, ergebnis };
    // Zweiter Datensatz: erkennt Abfragen, die nur zufällig passen
    try {
      const k = { ...opt, mitKontrolle: true };
      if (this.vergleiche(this.ausfuehren(sql, k), this.ausfuehren(aufgabe.loesung, k), aufgabe))
        return { richtig: false, ergebnis, meldung: 'Mit diesen Daten passt es, mit anderen Daten nicht mehr. Prüfe, ob deine Bedingung allgemein gilt.' };
    } catch (e) { return { richtig: false, meldung: this.fehlerDeutsch(e.message), ergebnis }; }
    return { richtig: true, meldung: 'Richtig!', ergebnis };
  },

  fehlerDeutsch(m) {
    const regeln = [
      [/no such table: (.+)/, 'Die Tabelle „$1“ gibt es nicht. Prüfe die Schreibweise.'],
      [/no such column: (.+)/, 'Die Spalte „$1“ gibt es nicht. Prüfe die Schreibweise. Text braucht einfache Anführungszeichen.'],
      [/ambiguous column name: (.+)/, 'Die Spalte „$1“ gibt es in mehreren Tabellen. Schreibe den Tabellennamen davor, z. B. v.artikel.'],
      [/near "(.+)": syntax error/, 'Tippfehler in der Nähe von „$1“. Oft fehlt kurz davor ein Komma oder ein Schlüsselwort.'],
      [/incomplete input/, 'Die Abfrage ist unvollständig. Fehlt am Ende etwas?'],
      [/unrecognized token/, 'Ein Zeichen passt nicht. Ist ein Anführungszeichen offen geblieben?'],
      [/misuse of aggregate/, 'COUNT, SUM oder AVG darf nicht in WHERE stehen. Nutze HAVING nach GROUP BY.'],
      [/no such function: (.+)/, 'Die Funktion „$1“ gibt es nicht.'],
      [/ZU_VIELE_ZEILEN/, 'Das Ergebnis ist zu groß. Fehlt bei einem JOIN die ON-Bedingung?']
    ];
    for (const [re, text] of regeln) {
      const t = m.match(re);
      if (t) return text.replace('$1', () => t[1]);
    }
    return 'SQLite meldet: ' + m;
  }
};
```

### Datei: data/sql-seed.sql

```sql
CREATE TABLE vorrat (id INTEGER PRIMARY KEY, artikel TEXT, menge REAL, einheit TEXT, kategorie TEXT, lagerort TEXT, ablaufdatum TEXT);
CREATE TABLE rezepte (id INTEGER PRIMARY KEY, name TEXT, mahlzeit TEXT, dauer_min INTEGER);
CREATE TABLE rezept_zutaten (rezept_id INTEGER, artikel TEXT, menge REAL, einheit TEXT);
CREATE TABLE wartung (id INTEGER PRIMARY KEY, geraet TEXT, aufgabe TEXT, intervall_tage INTEGER, zuletzt_erledigt TEXT);
CREATE TABLE training (id INTEGER PRIMARY KEY, datum TEXT, sportart TEXT, dauer_min INTEGER, distanz_km REAL, puls INTEGER);
INSERT INTO vorrat VALUES
(1,'Nudeln',1500,'g','Trockenware','Keller','2027-08-01'),
(2,'Hackfleisch',500,'g','Fleisch','Gefrierschrank','2027-03-15'),
(3,'Milch',2,'l','Milchprodukte','Kühlschrank','2027-01-05'),
(4,'Passierte Tomaten',4,'Stück','Konserven','Keller','2028-02-01'),
(5,'Lachs',400,'g','Fisch','Gefrierschrank','2027-02-10'),
(6,'Käse',200,'g','Milchprodukte','Kühlschrank','2027-01-12'),
(7,'Reis',1000,'g','Trockenware','Keller','2028-05-01'),
(8,'Joghurt',4,'Stück','Milchprodukte','Kühlschrank','2027-01-03'),
(9,'Erbsen',750,'g','Gemüse','Gefrierschrank','2027-11-20'),
(10,'Kartoffeln',2500,'g','Gemüse','Keller','2027-01-25');
INSERT INTO rezepte VALUES
(1,'Nudeln Bolognese','Abend',40),(2,'Lachs mit Reis','Mittag',30),(3,'Kartoffelsuppe','Mittag',45),(4,'Joghurt mit Obst','Frühstück',5),(5,'Pfannkuchen','Frühstück',25);
INSERT INTO rezept_zutaten VALUES
(1,'Nudeln',500,'g'),(1,'Hackfleisch',750,'g'),(1,'Passierte Tomaten',2,'Stück'),
(2,'Lachs',400,'g'),(2,'Reis',250,'g'),(3,'Kartoffeln',1000,'g'),(3,'Möhren',300,'g'),
(4,'Joghurt',2,'Stück'),(4,'Äpfel',2,'Stück'),(5,'Mehl',250,'g'),(5,'Milch',0.5,'l');
INSERT INTO wartung VALUES
(1,'Spülmaschine','Filter reinigen',30,'2026-12-01'),(2,'Kaffeemaschine','Entkalken',60,'2026-10-20'),
(3,'Kaffeemaschine','Dichtung prüfen',180,'2026-08-15'),(4,'Waschmaschine','Flusensieb reinigen',90,'2026-11-10');
INSERT INTO training VALUES
(1,'2026-12-01','Laufen',45,7.5,142),(2,'2026-12-03','Rad',60,28,131),(3,'2026-12-05','Laufen',80,13.2,138),
(4,'2026-12-08','Kraft',35,NULL,112),(5,'2026-12-10','Laufen',50,9,151),(6,'2026-12-12','Rad',95,45.5,134),
(7,'2026-12-15','Laufen',30,5,136),(8,'2026-12-18','Kraft',40,NULL,115),(9,'2026-12-20','Laufen',95,16,140);
```

### Datei: data/sql-kontrolle.sql

```sql
INSERT INTO vorrat VALUES (11,'Mehl',900,'g','Trockenware','Speisekammer','2027-06-01'),(12,'Quark',250,'g','Milchprodukte','Kühlschrank','2027-01-01'),(13,'Brokkoli',600,'g','Gemüse','Gefrierschrank','2027-09-09');
INSERT INTO rezepte VALUES (6,'Gemüsepfanne','Abend',20),(7,'Wasser mit Zitrone','Frühstück',2);
INSERT INTO rezept_zutaten VALUES (6,'Brokkoli',700,'g'),(6,'Reis',200,'g'),(6,'Paprika',2,'Stück');
INSERT INTO wartung VALUES (5,'Heizung','Druck prüfen',45,'2026-09-30');
INSERT INTO training VALUES (10,'2026-12-22','Schwimmen',42,1.8,129),(11,'2026-12-23','Laufen',62,11,147),(12,'2026-12-26','Rad',120,60,128);
```

### Datei: data/sql-lektionen.json

```json
{
 "lektionen": [
  {
   "id": "sql-1",
   "nummer": 1,
   "titel": "SELECT: Daten ansehen",
   "erklaerung": "Eine Datenbank besteht aus Tabellen, ähnlich wie Tabellenblätter. Mit SELECT nennst du die Spalten, mit FROM die Tabelle. Der Stern * steht für alle Spalten.",
   "beispiel": "SELECT name, mahlzeit FROM rezepte;",
   "aufgaben": [
    {
     "id": "1-1",
     "text": "Zeige alle Spalten der Tabelle vorrat.",
     "loesung": "SELECT * FROM vorrat;",
     "reihenfolgeWichtig": false,
     "tipps": [
      "Der Stern steht für alle Spalten.",
      "SELECT * FROM …"
     ]
    },
    {
     "id": "1-2",
     "text": "Zeige nur Artikel und Lagerort aus vorrat, in dieser Reihenfolge.",
     "loesung": "SELECT artikel, lagerort FROM vorrat;",
     "reihenfolgeWichtig": false,
     "tipps": [
      "Mehrere Spalten trennst du mit einem Komma.",
      "SELECT artikel, … FROM vorrat"
     ]
    },
    {
     "id": "1-3",
     "text": "Zeige jeden Lagerort aus vorrat nur einmal.",
     "loesung": "SELECT DISTINCT lagerort FROM vorrat;",
     "reihenfolgeWichtig": false,
     "tipps": [
      "Es gibt ein Schlüsselwort, das doppelte Zeilen entfernt.",
      "SELECT DISTINCT … FROM vorrat"
     ]
    }
   ]
  },
  {
   "id": "sql-2",
   "nummer": 2,
   "titel": "WHERE: Zeilen filtern",
   "erklaerung": "WHERE lässt nur Zeilen durch, die eine Bedingung erfüllen. Text steht in einfachen Anführungszeichen, Zahlen stehen ohne. Bedingungen verbindest du mit AND oder OR.",
   "beispiel": "SELECT name FROM rezepte WHERE dauer_min < 30;",
   "aufgaben": [
    {
     "id": "2-1",
     "text": "Zeige alle Spalten der Vorräte, die im Kühlschrank liegen.",
     "loesung": "SELECT * FROM vorrat WHERE lagerort = 'Kühlschrank';",
     "reihenfolgeWichtig": false,
     "tipps": [
      "Filtere die Spalte lagerort.",
      "… WHERE lagerort = 'Kühlschrank'"
     ]
    },
    {
     "id": "2-2",
     "text": "Zeige Datum und Distanz aller Läufe über 8 km.",
     "loesung": "SELECT datum, distanz_km FROM training WHERE sportart = 'Laufen' AND distanz_km > 8;",
     "reihenfolgeWichtig": false,
     "tipps": [
      "Du brauchst zwei Bedingungen: Sportart und Distanz.",
      "… WHERE sportart = 'Laufen' AND …"
     ]
    },
    {
     "id": "2-3",
     "text": "Welche Artikel laufen vor dem 15.01.2027 ab? Zeige nur den Artikel.",
     "loesung": "SELECT artikel FROM vorrat WHERE ablaufdatum < '2027-01-15';",
     "reihenfolgeWichtig": false,
     "tipps": [
      "Das Datum steht als Text im Format JJJJ-MM-TT und lässt sich direkt vergleichen.",
      "… WHERE ablaufdatum < '2027-01-15'"
     ]
    }
   ]
  },
  {
   "id": "sql-3",
   "nummer": 3,
   "titel": "ORDER BY und LIMIT: sortieren und begrenzen",
   "erklaerung": "ORDER BY sortiert das Ergebnis, aufsteigend oder mit DESC absteigend. LIMIT begrenzt die Zahl der Zeilen. Ohne ORDER BY ist die Reihenfolge nicht garantiert.",
   "beispiel": "SELECT name, dauer_min FROM rezepte ORDER BY dauer_min DESC;",
   "aufgaben": [
    {
     "id": "3-1",
     "text": "Zeige Artikel und Ablaufdatum aller Vorräte. Was zuerst abläuft, steht oben.",
     "loesung": "SELECT artikel, ablaufdatum FROM vorrat ORDER BY ablaufdatum;",
     "reihenfolgeWichtig": true,
     "tipps": [
      "Aufsteigend ist die Voreinstellung.",
      "… ORDER BY ablaufdatum"
     ]
    },
    {
     "id": "3-2",
     "text": "Zeige Datum und Distanz der drei längsten Läufe, den längsten zuerst.",
     "loesung": "SELECT datum, distanz_km FROM training WHERE sportart = 'Laufen' ORDER BY distanz_km DESC LIMIT 3;",
     "reihenfolgeWichtig": true,
     "tipps": [
      "Erst filtern, dann absteigend sortieren, dann begrenzen.",
      "… WHERE sportart = 'Laufen' ORDER BY distanz_km DESC LIMIT …"
     ]
    },
    {
     "id": "3-3",
     "text": "Welche zwei Artikel laufen als Nächstes ab? Zeige nur den Artikel, den dringendsten zuerst.",
     "loesung": "SELECT artikel FROM vorrat ORDER BY ablaufdatum LIMIT 2;",
     "reihenfolgeWichtig": true,
     "tipps": [
      "Du darfst nach einer Spalte sortieren, die du nicht anzeigst.",
      "SELECT artikel FROM vorrat ORDER BY … LIMIT 2"
     ]
    }
   ]
  },
  {
   "id": "sql-4",
   "nummer": 4,
   "titel": "COUNT, SUM, AVG: rechnen",
   "erklaerung": "Aggregatfunktionen fassen viele Zeilen zu einem Wert zusammen: COUNT zählt, SUM addiert, AVG bildet den Durchschnitt, MIN und MAX finden die Grenzen. Leere Werte (NULL) werden dabei übersprungen, nur COUNT(*) zählt jede Zeile.",
   "beispiel": "SELECT COUNT(*), AVG(dauer_min) FROM rezepte;",
   "aufgaben": [
    {
     "id": "4-1",
     "text": "Wie viele Trainings gibt es insgesamt?",
     "loesung": "SELECT COUNT(*) FROM training;",
     "reihenfolgeWichtig": false,
     "tipps": [
      "COUNT(*) zählt alle Zeilen.",
      "SELECT COUNT(*) FROM …"
     ]
    },
    {
     "id": "4-2",
     "text": "Wie viele Kilometer bist du insgesamt gelaufen?",
     "loesung": "SELECT SUM(distanz_km) FROM training WHERE sportart = 'Laufen';",
     "reihenfolgeWichtig": false,
     "tipps": [
      "Addiere die Distanz und filtere vorher die Sportart.",
      "SELECT SUM(…) FROM training WHERE …"
     ]
    },
    {
     "id": "4-3",
     "text": "Zeige kürzeste und längste Trainingsdauer in Minuten, in dieser Reihenfolge.",
     "loesung": "SELECT MIN(dauer_min), MAX(dauer_min) FROM training;",
     "reihenfolgeWichtig": false,
     "tipps": [
      "Zwei Funktionen dürfen in einem SELECT stehen.",
      "SELECT MIN(…), MAX(…) FROM training"
     ]
    }
   ]
  },
  {
   "id": "sql-5",
   "nummer": 5,
   "titel": "GROUP BY: Gruppen bilden",
   "erklaerung": "GROUP BY bildet Gruppen und rechnet je Gruppe. WHERE filtert Zeilen vor dem Gruppieren, HAVING filtert die fertigen Gruppen.",
   "beispiel": "SELECT mahlzeit, COUNT(*) FROM rezepte GROUP BY mahlzeit;",
   "aufgaben": [
    {
     "id": "5-1",
     "text": "Zeige je Sportart die Anzahl der Trainings.",
     "loesung": "SELECT sportart, COUNT(*) FROM training GROUP BY sportart;",
     "reihenfolgeWichtig": false,
     "tipps": [
      "Gruppiere nach der Sportart.",
      "SELECT sportart, COUNT(*) … GROUP BY …"
     ]
    },
    {
     "id": "5-2",
     "text": "Zeige je Lagerort die Anzahl der Artikel, die größte Anzahl zuerst.",
     "loesung": "SELECT lagerort, COUNT(*) FROM vorrat GROUP BY lagerort ORDER BY COUNT(*) DESC;",
     "reihenfolgeWichtig": true,
     "tipps": [
      "ORDER BY steht nach GROUP BY. Bei gleicher Anzahl ist die Reihenfolge egal.",
      "… GROUP BY lagerort ORDER BY COUNT(*) DESC"
     ],
     "sortierSpalte": 1
    },
    {
     "id": "5-3",
     "text": "Bei welchen Sportarten liegt die durchschnittliche Dauer über 55 Minuten? Zeige Sportart und Durchschnitt.",
     "loesung": "SELECT sportart, AVG(dauer_min) FROM training GROUP BY sportart HAVING AVG(dauer_min) > 55;",
     "reihenfolgeWichtig": false,
     "tipps": [
      "Hier filterst du Gruppen, nicht Zeilen.",
      "… GROUP BY sportart HAVING AVG(dauer_min) > 55"
     ]
    }
   ]
  },
  {
   "id": "sql-6",
   "nummer": 6,
   "titel": "JOIN: Tabellen verbinden",
   "erklaerung": "JOIN verbindet Zeilen aus zwei Tabellen über eine gemeinsame Spalte. INNER JOIN (kurz JOIN) zeigt nur Treffer. LEFT JOIN behält alle Zeilen der linken Tabelle, fehlende Werte sind NULL.",
   "beispiel": "SELECT r.name, z.artikel FROM rezepte r JOIN rezept_zutaten z ON z.rezept_id = r.id;",
   "aufgaben": [
    {
     "id": "6-1",
     "text": "Zeige Artikel und Menge der Zutaten für das Rezept 'Nudeln Bolognese'.",
     "loesung": "SELECT z.artikel, z.menge FROM rezepte r JOIN rezept_zutaten z ON z.rezept_id = r.id WHERE r.name = 'Nudeln Bolognese';",
     "reihenfolgeWichtig": false,
     "tipps": [
      "Verbinde rezepte.id mit rezept_zutaten.rezept_id.",
      "… JOIN rezept_zutaten z ON z.rezept_id = r.id WHERE r.name = …"
     ]
    },
    {
     "id": "6-2",
     "text": "Welche Zutaten fehlen ganz im Vorrat? Zeige nur den Artikel.",
     "loesung": "SELECT z.artikel FROM rezept_zutaten z LEFT JOIN vorrat v ON v.artikel = z.artikel WHERE v.id IS NULL;",
     "reihenfolgeWichtig": false,
     "tipps": [
      "Mit LEFT JOIN bleiben Zutaten ohne Treffer stehen. Ihre Vorratsspalten sind NULL.",
      "… LEFT JOIN vorrat v ON v.artikel = z.artikel WHERE v.id IS NULL"
     ]
    },
    {
     "id": "6-3",
     "text": "Baue eine kleine Einkaufsliste: Zeige Artikel und fehlende Menge für Zutaten, die im Vorrat sind, aber nicht reichen.",
     "loesung": "SELECT z.artikel, z.menge - v.menge FROM rezept_zutaten z JOIN vorrat v ON v.artikel = z.artikel WHERE v.menge < z.menge;",
     "reihenfolgeWichtig": false,
     "tipps": [
      "Du darfst Spalten voneinander abziehen und miteinander vergleichen.",
      "SELECT z.artikel, z.menge - v.menge … WHERE v.menge < z.menge"
     ]
    }
   ]
  },
  {
   "id": "sql-7",
   "nummer": 7,
   "titel": "INSERT, UPDATE, DELETE: Daten ändern",
   "erklaerung": "INSERT fügt Zeilen hinzu, UPDATE ändert sie, DELETE löscht sie. Ohne WHERE treffen UPDATE und DELETE die ganze Tabelle. Hier kannst du gefahrlos üben: Vor jeder Ausführung wird die Datenbank zurückgesetzt.",
   "beispiel": "UPDATE rezepte SET dauer_min = 35 WHERE id = 1;",
   "aufgaben": [
    {
     "id": "7-1",
     "text": "Trage ein neues Training ein: Datum 2026-12-28, Sportart Laufen, 40 Minuten, 6.5 km, Puls 139.",
     "loesung": "INSERT INTO training (datum, sportart, dauer_min, distanz_km, puls) VALUES ('2026-12-28','Laufen',40,6.5,139);",
     "reihenfolgeWichtig": false,
     "tipps": [
      "Die id kannst du weglassen, sie wird automatisch vergeben.",
      "INSERT INTO training (datum, …) VALUES ('2026-12-28', …)"
     ],
     "pruefabfrage": "SELECT datum, sportart, dauer_min, distanz_km, puls FROM training"
    },
    {
     "id": "7-2",
     "text": "Du hast 500 g Nudeln verbraucht. Verringere die Menge im Vorrat.",
     "loesung": "UPDATE vorrat SET menge = menge - 500 WHERE artikel = 'Nudeln';",
     "reihenfolgeWichtig": false,
     "tipps": [
      "Du kannst mit dem alten Wert rechnen: menge = menge - …",
      "UPDATE vorrat SET menge = … WHERE artikel = 'Nudeln'"
     ],
     "pruefabfrage": "SELECT * FROM vorrat"
    },
    {
     "id": "7-3",
     "text": "Lösche alle Vorräte, die vor dem 06.01.2027 ablaufen.",
     "loesung": "DELETE FROM vorrat WHERE ablaufdatum < '2027-01-06';",
     "reihenfolgeWichtig": false,
     "tipps": [
      "Prüfe die Bedingung zuerst gedanklich mit einem SELECT.",
      "DELETE FROM vorrat WHERE …"
     ],
     "pruefabfrage": "SELECT * FROM vorrat"
    }
   ]
  },
  {
   "id": "sql-8",
   "nummer": 8,
   "titel": "Abschlussprojekt: echte Fragen beantworten",
   "erklaerung": "Jetzt kombinierst du alles. Reihenfolge der Bausteine: SELECT, FROM, JOIN, WHERE, GROUP BY, HAVING, ORDER BY, LIMIT.",
   "beispiel": "SELECT sportart, SUM(dauer_min) FROM training WHERE puls < 145 GROUP BY sportart;",
   "aufgaben": [
    {
     "id": "8-1",
     "text": "Coach Björn: Zeige je Sportart mit Distanz die gesamten Kilometer, die größte Summe zuerst. Trainings ohne Distanz sollen fehlen.",
     "loesung": "SELECT sportart, SUM(distanz_km) FROM training WHERE distanz_km IS NOT NULL GROUP BY sportart ORDER BY SUM(distanz_km) DESC;",
     "reihenfolgeWichtig": true,
     "tipps": [
      "Leere Werte prüfst du mit IS NOT NULL.",
      "… WHERE distanz_km IS NOT NULL GROUP BY … ORDER BY …"
     ],
     "sortierSpalte": 1
    },
    {
     "id": "8-2",
     "text": "Coach Björn: Zeige Datum und Pace (Minuten pro Kilometer) aller Läufe, den schnellsten zuerst.",
     "loesung": "SELECT datum, dauer_min / distanz_km FROM training WHERE sportart = 'Laufen' ORDER BY dauer_min / distanz_km;",
     "reihenfolgeWichtig": true,
     "tipps": [
      "Pace ist Dauer geteilt durch Distanz. Schnell heißt kleiner Wert.",
      "SELECT datum, dauer_min / distanz_km … ORDER BY …"
     ]
    },
    {
     "id": "8-3",
     "text": "FamilyFlow: Welche Rezepte kannst du komplett aus dem Vorrat kochen? Zeige nur den Namen. Rezepte ohne hinterlegte Zutaten zählen nicht.",
     "loesung": "SELECT r.name FROM rezepte r JOIN rezept_zutaten z ON z.rezept_id = r.id LEFT JOIN vorrat v ON v.artikel = z.artikel AND v.menge >= z.menge GROUP BY r.id, r.name HAVING COUNT(*) = COUNT(v.id);",
     "reihenfolgeWichtig": false,
     "tipps": [
      "Vergleiche je Rezept die Zahl aller Zutaten mit der Zahl der ausreichend vorhandenen.",
      "… LEFT JOIN vorrat v ON v.artikel = z.artikel AND v.menge >= z.menge GROUP BY … HAVING COUNT(*) = COUNT(v.id)"
     ]
    }
   ]
  }
 ]
}
```

### Datei: tests/test-sql.js

```js
// Aufruf im Projektordner: node tests/test-sql.js
const fs = require('fs'), path = require('path');
const w = path.join(__dirname, '..');
const lies = (p) => fs.readFileSync(path.join(w, p), 'utf8');
const initSqlJs = require(path.join(w, 'vendor/sql-wasm.js'));
const Engine = new Function(lies('js/sql-engine.js') + '\nreturn SqlEngine;')();
const falsch = {
  '1-1': 'SELECT artikel FROM vorrat', '1-2': 'SELECT lagerort, artikel FROM vorrat', '1-3': 'SELECT lagerort FROM vorrat',
  '2-1': "SELECT * FROM vorrat WHERE kategorie = 'Fisch'", '2-2': 'SELECT datum, distanz_km FROM training WHERE distanz_km > 8',
  '2-3': "SELECT artikel FROM vorrat WHERE artikel IN ('Milch','Käse','Joghurt')", '3-1': 'SELECT artikel, ablaufdatum FROM vorrat',
  '3-2': "SELECT datum, distanz_km FROM training WHERE sportart = 'Laufen' LIMIT 3", '3-3': 'SELECT artikel FROM vorrat LIMIT 2',
  '4-1': 'SELECT 9', '4-2': 'SELECT SUM(distanz_km) FROM training', '4-3': 'SELECT MAX(dauer_min), MIN(dauer_min) FROM training',
  '5-1': 'SELECT sportart, COUNT(distanz_km) FROM training GROUP BY sportart', '5-2': 'SELECT lagerort, COUNT(*) FROM vorrat GROUP BY lagerort ORDER BY COUNT(*)',
  '5-3': 'SELECT sportart, AVG(dauer_min) FROM training GROUP BY sportart', '6-1': 'SELECT artikel, menge FROM rezept_zutaten',
  '6-2': 'SELECT z.artikel FROM rezept_zutaten z JOIN vorrat v ON v.artikel = z.artikel', '6-3': 'SELECT z.artikel, v.menge - z.menge FROM rezept_zutaten z JOIN vorrat v ON v.artikel = z.artikel WHERE v.menge < z.menge',
  '7-1': 'SELECT 1', '7-2': 'UPDATE vorrat SET menge = menge - 500', '7-3': 'DELETE FROM vorrat',
  '8-1': 'SELECT sportart, SUM(distanz_km) FROM training GROUP BY sportart ORDER BY 2 DESC', '8-2': "SELECT datum, dauer_min / distanz_km FROM training WHERE sportart='Laufen' ORDER BY datum",
  '8-3': 'SELECT DISTINCT r.name FROM rezepte r JOIN rezept_zutaten z ON z.rezept_id = r.id JOIN vorrat v ON v.artikel = z.artikel'
};
(async () => {
  Engine.SQL = await initSqlJs({ locateFile: () => path.join(w, 'vendor/sql-wasm.wasm') });
  Engine.seed = lies('data/sql-seed.sql'); Engine.kontrolle = lies('data/sql-kontrolle.sql');
  let fehler = 0, n = 0;
  const ok = (b, t) => { n++; if (!b) { fehler++; console.log('FEHLER', t); } };
  for (const l of JSON.parse(lies('data/sql-lektionen.json')).lektionen) {
    ok(Engine.ausfuehren(l.beispiel, {}) , 'Beispiel ' + l.id);
    for (const a of l.aufgaben) {
      const r = Engine.pruefe(a.loesung, a);
      ok(r.richtig && r.ergebnis.zeilen.length > 0, a.id + ' Lösung: ' + r.meldung);
      ok(falsch[a.id] && !Engine.pruefe(falsch[a.id], a).richtig, a.id + ' falsche Antwort wird akzeptiert');
      ok(!Engine.pruefe('', a).richtig, a.id + ' leere Eingabe wird akzeptiert');
    }
  }
  const a = { loesung: 'SELECT 1' };
  for (const s of ['SELECT * FROM vorat', 'SELECT foo FROM vorrat', 'SELEC * FROM vorrat', 'SELECT * FROM', "SELECT 'a", 'SELECT sportart FROM training WHERE COUNT(*) > 1', 'SELECT artikel FROM vorrat v JOIN rezept_zutaten z ON z.artikel = v.artikel'])
    ok(!Engine.pruefe(s, a).meldung.startsWith('SQLite meldet'), s + ' -> ' + Engine.pruefe(s, a).meldung);
  ok(Engine.pruefe("SELECT datum, distanz_km AS km FROM training WHERE distanz_km > 8.0 AND sportart LIKE 'laufen'", { ...JSON.parse(lies('data/sql-lektionen.json')).lektionen[1].aufgaben[1] }).richtig, 'andere Schreibweise');
  console.log(`${n - fehler}/${n} Prüfungen bestanden`); process.exit(fehler ? 1 : 0);
})();
```
