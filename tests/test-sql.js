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
