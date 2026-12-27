// sql.js — SQL-Bereich. Bis zum Übungsbereich (Phase 2): die SQL-Bausteine der Wochen.
function renderSql(view) {
  const fertig = zaehleBaustein('sql');
  const deck = getDeck('sql');
  view.innerHTML = `
    <header class="page-head">
      <p class="page-head__eyebrow">SQL</p>
      <h1>SQL lernen</h1>
      <p class="page-head__sub">Schritt für Schritt von der ersten Abfrage bis zur Analyse. Das Üben direkt in der App kommt als Nächstes dazu.</p>
      ${masslinie((fertig / (DATA.weeks.length || 1)) * 100, `${fertig}/${DATA.weeks.length} SQL-Bausteine`)}
    </header>
    ${deck ? `
    <a href="#/anki/sql" class="card card--sheet card--link">
      <p class="card__eyebrow">🧠 Karteikarten</p>
      <h3>${deck.name}</h3>
      <p class="card__meta">${deck.karten.length} Karten zum Wiederholen</p>
    </a>` : ''}
    <div class="grid grid--wochen">
      ${DATA.weeks.map(w => {
        const erledigt = (progress.erledigteBausteine[w.nummer] || {}).sql;
        return `
        <a href="#/woche/${w.nummer}" class="card card--sheet card--woche ${erledigt ? 'status--abgeschlossen' : ''}">
          <p class="card__eyebrow">Woche ${w.nummer}</p>
          <h3 class="card__title">${w.bausteine.sql.thema}</h3>
          <p class="card__meta">${w.bausteine.sql.minuten} Min. · ${erledigt ? '✓ Erledigt' : 'Offen'}</p>
        </a>`;
      }).join('')}
    </div>
  `;
}
