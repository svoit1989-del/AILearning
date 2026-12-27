// progress-view.js — Fortschrittsübersicht inkl. Aktivitäts-Heatmap
function renderFortschritt(view) {
  const tage = 12 * 7; // ~12 Wochen Heatmap
  const heute = new Date();
  const zellen = [];
  for (let i = tage - 1; i >= 0; i--) {
    const d = new Date(heute);
    d.setDate(d.getDate() - i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    zellen.push({ iso, aktiv: !!progress.aktivitaetsLog[iso] });
  }

  const deckBalken = DATA.decks.map(d => {
    const gelernt = d.karten.reduce((s, k) => s + ((kartenStatus(k.id) || {}).gelerntCount || 0), 0);
    return { name: d.name, farbe: d.farbe, gelernt };
  });
  const maxGelernt = Math.max(1, ...deckBalken.map(d => d.gelernt));

  const quizWerte = Object.values(progress.quizErgebnisse);
  const quizSchnitt = quizWerte.length
    ? Math.round(100 * quizWerte.reduce((s, q) => s + q.richtig / q.gesamt, 0) / quizWerte.length)
    : null;

  view.innerHTML = `
    <header class="page-head">
      <p class="page-head__eyebrow">FORTSCHRITT</p>
      <h1>Deine Lernaktivität</h1>
    </header>

    <section class="card card--sheet">
      <p class="card__eyebrow">Aktivität · letzte 12 Wochen</p>
      <div class="heatmap">
        ${zellen.map(z => `<span class="heatmap__zelle ${z.aktiv ? 'heatmap__zelle--aktiv' : ''}" title="${z.iso}"></span>`).join('')}
      </div>
    </section>

    <section class="grid grid--stats">
      <div class="card card--sheet">
        <p class="card__eyebrow">Bootcamp</p>
        ${masslinie((countWochenAbgeschlossen() / DATA.weeks.length) * 100, `${countWochenAbgeschlossen()}/${DATA.weeks.length} Wochen`)}
      </div>
      <div class="card card--sheet">
        <p class="card__eyebrow">Lernserie</p>
        <p class="stat-number">${progress.streakTage} <span>Tage</span></p>
      </div>
      <div class="card card--sheet">
        <p class="card__eyebrow">Quiz-Durchschnitt</p>
        <p class="stat-number">${quizSchnitt !== null ? quizSchnitt + ' %' : '–'}</p>
      </div>
    </section>

    <section class="card card--sheet">
      <p class="card__eyebrow">Karten gelernt pro Deck</p>
      <div class="barchart">
        ${deckBalken.map(d => `
          <div class="barchart__row">
            <span class="barchart__label">${d.name}</span>
            <div class="barchart__track"><div class="barchart__fill" style="width:${(d.gelernt / maxGelernt) * 100}%; background:${d.farbe}"></div></div>
            <span class="barchart__value">${d.gelernt}</span>
          </div>`).join('')}
      </div>
    </section>

    <section class="grid grid--two">
      <a href="#/wissensbaum" class="card card--sheet card--link">
        <p class="card__eyebrow">🌳 Wissensbaum</p>
        <h3>${progress.wissenGelernt.length}/${DATA.knowledgeKnoten.length} Konzepte gelernt</h3>
      </a>
      <a href="#/erfolge" class="card card--sheet card--link">
        <p class="card__eyebrow">🏆 Erfolge</p>
        <h3>${progress.unlockedAchievements.length}/${DATA.achievements.length} freigeschaltet</h3>
      </a>
    </section>
  `;
}
