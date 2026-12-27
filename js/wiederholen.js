// wiederholen.js — Karteikarten und Quiz auf einer Seite
function renderWiederholen(view) {
  const { faellig, neu } = kartenStand();
  view.innerHTML = `
    <header class="page-head">
      <p class="page-head__eyebrow">WIEDERHOLEN</p>
      <h1>Karteikarten und Quiz</h1>
      <p class="page-head__sub">${faellig} Karten sind heute fällig, ${neu} sind neu. 10 bis 20 Karten am Tag reichen völlig.</p>
    </header>
    <h2 class="abschnitt">Karteikarten</h2>
    ${deckListe()}
    <h2 class="abschnitt">Quiz</h2>
    ${quizListe()}
  `;
}
