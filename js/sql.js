// sql.js — SQL-Bereich: Lernpfad, Lektion mit Aufgaben, freies Üben
const SQL_TIPPLEISTE = ['SELECT', 'FROM', 'WHERE', '*', "'", ',', '=', ';'];
const SQL_ZEILEN_MAX = 200;

// ---------- Fortschritt ----------
function sqlStand(aufgabeId) {
  return progress.sql[aufgabeId] || {};
}
function sqlAufgaben() {
  return DATA.sqlLektionen.flatMap(l => l.aufgaben);
}
function sqlGeloest(aufgaben) {
  return aufgaben.filter(a => sqlStand(a.id).geloest).length;
}
function sqlLektionFertig(l) {
  return sqlGeloest(l.aufgaben) === l.aufgaben.length;
}
function sqlLektionAngefangen(l) {
  return !sqlLektionFertig(l) && l.aufgaben.some(a => {
    const s = sqlStand(a.id);
    return s.geloest || s.mitLoesung || s.versuch;
  });
}
function sqlMinuten(l) {
  return 3 + 4 * (l.aufgaben.length - sqlGeloest(l.aufgaben));
}
// Die zuletzt bearbeitete angefangene Lektion
function sqlAngefangeneLektion() {
  const zuletzt = (l) => l.aufgaben.map(a => sqlStand(a.id).datum || '').sort().pop();
  return DATA.sqlLektionen.filter(sqlLektionAngefangen).sort((a, b) => zuletzt(b).localeCompare(zuletzt(a)))[0];
}
function sqlMerke(id, werte) {
  progress.sql[id] = { geloest: false, mitLoesung: false, versuch: '', ...sqlStand(id), ...werte, datum: todayISO() };
  saveProgress(progress);
}

// ---------- sql.js erst bei Bedarf laden ----------
let sqlLaedt = null;

function ladeSqlEngine() {
  if (!sqlLaedt) {
    sqlLaedt = (async () => {
      if (typeof initSqlJs === 'undefined') {
        await new Promise((fertig, fehler) => {
          const s = document.createElement('script');
          s.src = 'vendor/sql-wasm.js';
          s.onload = fertig;
          s.onerror = () => { s.remove(); fehler(new Error('vendor/sql-wasm.js nicht erreichbar')); };
          document.head.appendChild(s);
        });
      }
      await SqlEngine.init();
    })();
    sqlLaedt.catch(() => { sqlLaedt = null; }); // ein neuer Versuch bleibt möglich
  }
  return sqlLaedt;
}

// Zeigt eine Ladeanzeige und danach den Inhalt, sobald SQL bereit ist.
async function mitSqlEngine(el, zeigen) {
  const hash = location.hash;
  el.innerHTML = '<div class="card card--sheet" role="status"><p class="card__meta">SQL wird geladen …</p></div>';
  try {
    await ladeSqlEngine();
  } catch (e) {
    console.warn('SQL konnte nicht geladen werden:', e.message);
    if (!el.isConnected || location.hash !== hash) return;
    el.innerHTML = `
      <div class="card card--sheet card--error" role="alert">
        <h2>SQL konnte nicht geladen werden</h2>
        <p>Prüfe deine Internetverbindung und versuche es noch einmal.</p>
        <button type="button" class="btn btn--accent">Nochmal versuchen</button>
      </div>`;
    el.querySelector('button').addEventListener('click', () => mitSqlEngine(el, zeigen));
    return;
  }
  if (el.isConnected && location.hash === hash) zeigen(el);
}

// ---------- Seiten ----------
function renderSql(view, id) {
  if (id === 'frei') return renderSqlFrei(view);
  if (id) return renderSqlLektion(view, id);

  const alle = sqlAufgaben();
  const fertig = sqlGeloest(alle);
  const deck = getDeck('sql');
  view.innerHTML = `
    <header class="page-head">
      <p class="page-head__eyebrow">SQL</p>
      <h1>SQL lernen</h1>
      <p class="page-head__sub">Von der ersten Abfrage bis zum Abschlussprojekt. Die Reihenfolge ist eine Empfehlung, du kannst jede Lektion öffnen.</p>
      ${masslinie(alle.length ? fertig / alle.length * 100 : 0, `${fertig}/${alle.length} Aufgaben`)}
    </header>
    ${alle.length ? '' : hinweisKarte('Lektionen', 'Die Lektionen sind gerade nicht verfügbar. Das freie Üben funktioniert trotzdem.')}
    <div class="grid grid--wochen">
      ${DATA.sqlLektionen.map(l => {
        const n = sqlGeloest(l.aufgaben);
        const status = sqlLektionFertig(l) ? '✓ Fertig' : (sqlLektionAngefangen(l) ? 'Angefangen' : 'Offen');
        const klasse = sqlLektionFertig(l) ? 'status--abgeschlossen' : (sqlLektionAngefangen(l) ? 'status--inArbeit' : '');
        return `
        <a href="#/sql/${esc(l.id)}" class="card card--sheet card--woche ${klasse}">
          <p class="card__eyebrow">Lektion ${esc(l.nummer)}</p>
          <h3 class="card__title">${esc(l.titel)}</h3>
          ${masslinie(n / l.aufgaben.length * 100, `${n}/${l.aufgaben.length} Aufgaben · ${status}`)}
        </a>`;
      }).join('')}
    </div>
    <section class="grid grid--two">
      <a href="#/sql/frei" class="card card--sheet card--link">
        <p class="card__eyebrow">Freies Üben</p>
        <h3>Eigene Abfragen ausprobieren</h3>
        <p class="card__meta">Gleiche Tabellen, ohne Bewertung</p>
      </a>
      ${deck ? `
      <a href="#/anki/sql" class="card card--sheet card--link">
        <p class="card__eyebrow">🧠 Karteikarten</p>
        <h3>SQL wiederholen</h3>
        <p class="card__meta">${deck.karten.length} Karten</p>
      </a>` : ''}
    </section>
  `;
}

function renderSqlLektion(view, id) {
  const l = DATA.sqlLektionen.find(x => x.id === id);
  if (!l) {
    view.innerHTML = `
      <header class="page-head"><p class="page-head__eyebrow">SQL</p><h1>Diese Lektion gibt es nicht</h1></header>
      <a href="#/sql" class="btn btn--accent">Zu allen Lektionen</a>`;
    return;
  }
  view.innerHTML = `
    <header class="page-head">
      <p class="page-head__eyebrow">LEKTION ${esc(l.nummer)} VON ${DATA.sqlLektionen.length}</p>
      <h1>${esc(l.titel)}</h1>
    </header>
    <section class="card card--sheet"><p class="card__eyebrow">Erklärung</p><p>${esc(l.erklaerung)}</p></section>
    <div id="sql-inhalt"></div>
  `;
  mitSqlEngine(document.getElementById('sql-inhalt'), (el) => {
    el.innerHTML = `
      <section class="card card--sheet">
        <p class="card__eyebrow">Beispiel</p>
        <pre class="sql-code"><code>${esc(l.beispiel)}</code></pre>
        <button type="button" class="btn" id="btn-beispiel">Beispiel ausführen</button>
        <div id="beispiel-ergebnis" aria-live="polite"></div>
      </section>
      ${tabellenKarte(verwendeteTabellen(l))}
      <section id="sql-aufgabe"></section>
    `;
    document.getElementById('btn-beispiel').addEventListener('click', () => {
      zeigeFreiesErgebnis(document.getElementById('beispiel-ergebnis'), l.beispiel);
    });
    const offen = l.aufgaben.findIndex(a => !sqlStand(a.id).geloest);
    zeigeSqlAufgabe(l, Math.max(0, offen));
  });
}

function renderSqlFrei(view) {
  view.innerHTML = `
    <header class="page-head">
      <p class="page-head__eyebrow">SQL</p>
      <h1>Freies Üben</h1>
      <p class="page-head__sub">Probiere aus, was du willst. Vor jeder Ausführung wird die Datenbank zurückgesetzt, du kannst also nichts kaputt machen.</p>
    </header>
    <div id="sql-inhalt"></div>
  `;
  mitSqlEngine(document.getElementById('sql-inhalt'), (el) => {
    el.innerHTML = `
      ${tabellenKarte(alleTabellen())}
      <section class="card card--sheet">
        ${sqlEingabeHtml('Deine Abfrage', sqlStand('frei').versuch || 'SELECT * FROM training;')}
        <button type="button" class="btn btn--accent btn--gross" id="btn-ausfuehren">Ausführen</button>
        <div id="sql-ergebnis" aria-live="polite"></div>
      </section>
    `;
    verbindeSqlEingabe(el, 'frei', (sql) => zeigeFreiesErgebnis(document.getElementById('sql-ergebnis'), sql));
  });
}

// ---------- Aufgabe ----------
function zeigeSqlAufgabe(l, index, springen = false) {
  const el = document.getElementById('sql-aufgabe');
  const a = l.aufgaben[index];
  const stand = sqlStand(a.id);
  el.innerHTML = `
    <div class="card card--sheet">
      <div class="aufgaben-wahl" role="group" aria-label="Aufgaben">
        ${l.aufgaben.map((x, i) => {
          const geloest = sqlStand(x.id).geloest;
          return `<button type="button" class="aufgaben-wahl__knopf ${i === index ? 'aufgaben-wahl__knopf--aktiv' : ''}" data-index="${i}"
            ${i === index ? 'aria-current="step"' : ''} aria-label="Aufgabe ${i + 1}${geloest ? ', gelöst' : ''}">${geloest ? '✓ ' : ''}${i + 1}</button>`;
        }).join('')}
      </div>
      <h2 id="aufgabe-titel" tabindex="-1">Aufgabe ${index + 1} von ${l.aufgaben.length}</h2>
      <p class="aufgabe__text">${esc(a.text)}</p>
      ${stand.geloest ? `<p class="card__meta">✓ Schon gelöst${stand.mitLoesung ? ' (mit Lösung)' : ''}</p>` : ''}
      ${sqlEingabeHtml('Deine Abfrage', stand.versuch || '')}
      <button type="button" class="btn btn--accent btn--gross" id="btn-ausfuehren">Ausführen</button>
      <div id="sql-ergebnis" aria-live="polite"></div>
      <div id="sql-hilfe" aria-live="polite"></div>
      <button type="button" class="btn" id="btn-hilfe"></button>
    </div>
  `;
  el.querySelectorAll('[data-index]').forEach(b => {
    b.addEventListener('click', () => zeigeSqlAufgabe(l, Number(b.dataset.index)));
  });
  verbindeSqlEingabe(el, a.id, (sql) => pruefeSqlAufgabe(l, index, sql));
  verbindeSqlHilfe(a);
  if (springen) {
    el.scrollIntoView({ block: 'start' });
    document.getElementById('aufgabe-titel').focus({ preventScroll: true });
  }
}

function verbindeSqlHilfe(a) {
  const knopf = document.getElementById('btn-hilfe');
  const hilfe = document.getElementById('sql-hilfe');
  const stufen = [
    ...a.tipps.map((t, i) => ({ knopf: `Tipp ${i + 1} zeigen`, titel: `Tipp ${i + 1}`, inhalt: `<p>${esc(t)}</p>` })),
    { knopf: 'Lösung zeigen', titel: 'Lösung', inhalt: `<pre class="sql-code"><code>${esc(a.loesung)}</code></pre><p class="card__meta">Tippe sie selbst ein und führe sie aus.</p>`, loesung: true }
  ];
  let naechste = 0;
  knopf.textContent = stufen[0].knopf;
  knopf.addEventListener('click', () => {
    const s = stufen[naechste++];
    hilfe.insertAdjacentHTML('beforeend', `<div class="hilfe"><p class="card__eyebrow">${s.titel}</p>${s.inhalt}</div>`);
    if (s.loesung && !sqlStand(a.id).geloest) sqlMerke(a.id, { mitLoesung: true });
    if (naechste < stufen.length) knopf.textContent = stufen[naechste].knopf;
    else knopf.hidden = true;
  });
}

function pruefeSqlAufgabe(l, index, sql) {
  const a = l.aufgaben[index];
  const el = document.getElementById('sql-ergebnis');
  if (!sql.trim()) { el.innerHTML = sqlMeldung(false, 'Schreibe zuerst eine Abfrage in das Feld.'); return; }

  const r = SqlEngine.pruefe(sql, a);
  const tabelle = r.ergebnis && r.ergebnis.spalten.length
    ? (a.pruefabfrage ? '<p class="card__meta">So sieht die Tabelle danach aus:</p>' : '') + ergebnisTabelle(r.ergebnis) : '';
  if (!r.richtig) { el.innerHTML = sqlMeldung(false, r.meldung) + tabelle; return; }

  let punkte = 0;
  if (!sqlStand(a.id).geloest) {
    sqlMerke(a.id, { geloest: true });
    const wert = sqlStand(a.id).mitLoesung ? 5 : 10;
    if (addXPEinmal(`sql:${a.id}`, wert)) punkte = wert;
  } else {
    addXP(0); // Wiederholen zählt als Lerntag
  }

  const letzte = index === l.aufgaben.length - 1;
  const naechsteLektion = DATA.sqlLektionen[DATA.sqlLektionen.indexOf(l) + 1];
  let weiter;
  if (!letzte) weiter = '<button type="button" class="btn btn--accent btn--gross" id="btn-weiter">Nächste Aufgabe →</button>';
  else if (!sqlLektionFertig(l)) weiter = '<button type="button" class="btn btn--accent btn--gross" id="btn-weiter">Zur offenen Aufgabe →</button>';
  else weiter = `<p>🎉 Lektion ${esc(l.nummer)} ist fertig.</p><a class="btn btn--accent btn--gross" href="#/sql${naechsteLektion ? '/' + esc(naechsteLektion.id) : ''}">${naechsteLektion ? 'Nächste Lektion' : 'Zur Übersicht'} →</a>`;

  el.innerHTML = sqlMeldung(true, r.meldung + (punkte ? ` +${punkte} XP` : '')) + tabelle + weiter;
  const knopf = document.getElementById('btn-weiter');
  if (knopf) knopf.addEventListener('click', () => {
    zeigeSqlAufgabe(l, letzte ? l.aufgaben.findIndex(x => !sqlStand(x.id).geloest) : index + 1, true);
  });
}

// ---------- Eingabefeld ----------
function sqlEingabeHtml(label, wert) {
  return `
    <label class="card__eyebrow" for="sql-eingabe">${label}</label>
    <div class="tippleiste" role="group" aria-label="Schnelleingabe">
      ${SQL_TIPPLEISTE.map(t => `<button type="button" class="tippleiste__knopf" data-einfuegen="${esc(t)}">${esc(t)}</button>`).join('')}
    </div>
    <textarea id="sql-eingabe" class="sql-eingabe" rows="4" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false">${esc(wert)}</textarea>`;
}

// Handytastaturen setzen gern typografische Zeichen, die SQL nicht versteht.
function geradeZeichen(sql) {
  return sql.replace(/[‘’‚‛]/g, "'").replace(/[“”„‟]/g, '"').replace(/\u00a0/g, ' ');
}

function verbindeSqlEingabe(el, id, ausfuehren) {
  const feld = el.querySelector('#sql-eingabe');
  const merken = () => { if (feld.value !== (sqlStand(id).versuch || '')) sqlMerke(id, { versuch: feld.value }); };
  feld.addEventListener('input', merken);

  el.querySelectorAll('[data-einfuegen]').forEach(b => {
    b.addEventListener('pointerdown', (e) => e.preventDefault()); // Tastatur bleibt offen
    b.addEventListener('click', () => {
      const vorher = feld.value.slice(0, feld.selectionStart);
      const wort = /^\w+$/.test(b.dataset.einfuegen);
      const text = wort ? `${vorher && !/[\s(]$/.test(vorher) ? ' ' : ''}${b.dataset.einfuegen} ` : b.dataset.einfuegen;
      feld.focus();
      feld.setRangeText(text, feld.selectionStart, feld.selectionEnd, 'end');
      merken();
    });
  });

  const starten = () => {
    const gerade = geradeZeichen(feld.value);
    if (gerade !== feld.value) feld.value = gerade;
    merken();
    ausfuehren(gerade);
  };
  el.querySelector('#btn-ausfuehren').addEventListener('click', starten);
  feld.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); starten(); }
  });
}

// ---------- Ausgabe ----------
function sqlMeldung(richtig, text) {
  return `<p class="sql-meldung ${richtig ? 'sql-meldung--richtig' : 'sql-meldung--falsch'}">${richtig ? '✓' : '✗ Noch nicht.'} ${esc(text)}</p>`;
}

function ergebnisTabelle({ spalten, zeilen }, fusszeile = null) {
  const zelle = (v) => {
    if (v === null) return '<td class="ergebnis__null">NULL</td>';
    if (typeof v === 'number') return `<td class="ergebnis__zahl">${Number(v.toFixed(4))}</td>`;
    return `<td>${esc(v)}</td>`;
  };
  const mehr = zeilen.length > SQL_ZEILEN_MAX ? `, die ersten ${SQL_ZEILEN_MAX} siehst du hier` : '';
  return `
    <div class="ergebnis" tabindex="0" role="region" aria-label="Ergebnistabelle">
      <table>
        <thead><tr>${spalten.map(s => `<th scope="col">${esc(s)}</th>`).join('')}</tr></thead>
        <tbody>${zeilen.slice(0, SQL_ZEILEN_MAX).map(z => `<tr>${z.map(zelle).join('')}</tr>`).join('')}</tbody>
      </table>
    </div>
    <p class="card__meta">${fusszeile || `${zeilen.length} ${zeilen.length === 1 ? 'Zeile' : 'Zeilen'}${mehr}`}</p>`;
}

// Ausführen ohne Bewertung. Nach INSERT, UPDATE oder DELETE zeigt es die Tabelle danach.
function zeigeFreiesErgebnis(el, sql) {
  if (!sql.trim()) { el.innerHTML = '<p class="sql-meldung">Schreibe zuerst eine Abfrage in das Feld.</p>'; return; }
  try {
    const ergebnis = SqlEngine.ausfuehren(sql);
    if (ergebnis.spalten.length) { el.innerHTML = ergebnisTabelle(ergebnis); return; }
    const geaendert = [...sql.matchAll(/\b(?:insert\s+into|update|delete\s+from)\s+(\w+)/gi)].map(t => t[1]).pop();
    el.innerHTML = geaendert
      ? `<p class="card__meta">Ausgeführt. So sieht die Tabelle ${esc(geaendert)} danach aus:</p>${ergebnisTabelle(SqlEngine.ausfuehren(sql, { pruefabfrage: `SELECT * FROM ${geaendert}` }))}`
      : '<p class="sql-meldung">Ausgeführt, aber ohne Ergebnis. Mit SELECT kannst du dir Daten ansehen.</p>';
  } catch (e) {
    el.innerHTML = `<p class="sql-meldung sql-meldung--falsch">✗ ${esc(SqlEngine.fehlerDeutsch(e.message))}</p>`;
  }
}

// ---------- Tabellen zum Nachschlagen ----------
function alleTabellen() {
  return SqlEngine.ausfuehren("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY rowid").zeilen.map(z => z[0]);
}
function verwendeteTabellen(l) {
  const text = [l.beispiel, ...l.aufgaben.map(a => a.loesung)].join(' ');
  return alleTabellen().filter(t => new RegExp(`\\b${t}\\b`).test(text));
}
function tabellenKarte(namen) {
  return `
    <section class="card card--sheet">
      <p class="card__eyebrow">Tabellen zum Nachschlagen</p>
      ${namen.map(t => {
        const { spalten, zeilen } = SqlEngine.ausfuehren(`SELECT * FROM ${t} LIMIT 3`);
        return `
        <details class="aufklappen">
          <summary><code>${esc(t)}</code></summary>
          <p class="card__meta">Spalten: <code>${spalten.map(esc).join(', ')}</code></p>
          ${ergebnisTabelle({ spalten, zeilen }, 'Beispielzeilen')}
        </details>`;
      }).join('')}
    </section>`;
}
