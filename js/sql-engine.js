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
