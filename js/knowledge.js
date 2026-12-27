// knowledge.js — Interaktiver Wissensbaum
function knotenFreigeschaltet(knoten) {
  return knoten.abhaengigkeiten.every(depId => progress.wissenGelernt.includes(depId));
}
function knotenGelernt(knoten) {
  return progress.wissenGelernt.includes(knoten.id);
}

function renderWissensbaum(view) {
  const gelerntGesamt = progress.wissenGelernt.length;
  const gesamt = DATA.knowledgeKnoten.length;

  view.innerHTML = `
    <header class="page-head">
      <p class="page-head__eyebrow">WISSENSBAUM</p>
      <h1>Deine Skillmap</h1>
      <p class="page-head__sub">Ein Knoten schaltet sich frei, sobald seine Voraussetzungen gelernt sind. Anklicken zum Abhaken.</p>
      ${masslinie((gelerntGesamt / gesamt) * 100, `${gelerntGesamt}/${gesamt} Konzepte gelernt`)}
    </header>
    ${DATA.knowledgeBereiche.map(bereich => `
      <section class="bereich-block" style="--bereich-farbe:${bereich.farbe}">
        <h2 class="bereich-block__title">${bereich.name}</h2>
        <div class="grid grid--knoten">
          ${DATA.knowledgeKnoten.filter(k => k.bereich === bereich.id).map(k => knotenKarte(k)).join('')}
        </div>
      </section>
    `).join('')}
  `;

  view.querySelectorAll('[data-knoten]').forEach(el => {
    el.addEventListener('click', () => {
      const id = el.dataset.knoten;
      const knoten = DATA.knowledgeKnoten.find(k => k.id === id);
      if (!knotenFreigeschaltet(knoten)) {
        showToast('🔒 Erst die Voraussetzungen lernen.');
        return;
      }
      if (knotenGelernt(knoten)) {
        progress.wissenGelernt = progress.wissenGelernt.filter(x => x !== id);
      } else {
        progress.wissenGelernt.push(id);
        addXPEinmal(`wissen:${id}`, 8);
      }
      saveProgress(progress);
      checkAchievements();
      renderWissensbaum(view);
    });
  });
}

function knotenKarte(k) {
  const frei = knotenFreigeschaltet(k);
  const gelernt = knotenGelernt(k);
  const zustand = gelernt ? 'gelernt' : (frei ? 'frei' : 'gesperrt');
  return `
    <div class="knoten knoten--${zustand}" data-knoten="${k.id}" title="${k.beschreibung}">
      <span class="knoten__level">L${k.level}</span>
      <span class="knoten__name">${k.name}</span>
      ${gelernt ? '<span class="knoten__check">✓</span>' : (!frei ? '<span class="knoten__lock">🔒</span>' : '')}
    </div>`;
}
