// ki.js — KI-Bereich. Bis zu den Projektlektionen (Phase 3): die Bootcamp-Wochen.
function renderKi(view) {
  const fertig = countWochenAbgeschlossen();
  view.innerHTML = `
    <header class="page-head">
      <p class="page-head__eyebrow">KI</p>
      <h1>KI lernen</h1>
      <p class="page-head__sub">Dein Bootcamp in ${DATA.weeks.length} Wochen. Theorie, Podcast und Aufgaben findest du in der jeweiligen Woche.</p>
      ${masslinie((fertig / (DATA.weeks.length || 1)) * 100, `${fertig}/${DATA.weeks.length} Wochen`)}
    </header>
    ${wochenListe()}
  `;
}
