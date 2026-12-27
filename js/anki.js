// anki.js — Karteikarten mit einfachem SM-2-artigem Wiederholungsalgorithmus
function kartenStatus(cardId) {
  return progress.ankiFortschritt[cardId] || null;
}
function istFaellig(cardId) {
  const c = kartenStatus(cardId);
  if (!c) return true; // neue Karte
  return c.due <= todayISO();
}

function deckStats(deck) {
  let neu = 0, faellig = 0, gelerntHeute = 0;
  deck.karten.forEach(k => {
    const c = kartenStatus(k.id);
    if (!c) neu++;
    else if (c.due <= todayISO()) faellig++;
    if (c && c.letzteWiederholung === todayISO()) gelerntHeute++;
  });
  return { neu, faellig, gelerntHeute, gesamt: deck.karten.length };
}

function renderAnkiUebersicht(view, deckId) {
  if (deckId) return renderAnkiReview(view, deckId);

  view.innerHTML = `
    <header class="page-head">
      <p class="page-head__eyebrow">KARTEIKARTEN</p>
      <h1>Deine ${DATA.decks.length} Decks</h1>
      <p class="page-head__sub">10–20 Karten am Tag reichen völlig – ideal für kurze Wartezeiten.</p>
    </header>
    ${deckListe()}
  `;
}

function deckListe() {
  return `
    <div class="grid grid--decks">
      ${DATA.decks.map(d => {
        const s = deckStats(d);
        return `
        <a href="#/anki/${d.id}" class="card card--sheet card--deck" style="--deck-farbe:${d.farbe}">
          <p class="card__eyebrow">${d.name}</p>
          <p class="card__meta">${d.beschreibung}</p>
          <div class="deck-stats">
            <span>${s.neu} neu</span><span>${s.faellig} fällig</span><span>${s.gesamt} gesamt</span>
          </div>
        </a>`;
      }).join('')}
    </div>`;
}

let reviewQueue = [];
let reviewIndex = 0;
let reviewGeflippt = false;

function renderAnkiReview(view, deckId) {
  const deck = getDeck(deckId);
  if (!deck) { view.innerHTML = `<p>Deck nicht gefunden.</p>`; return; }

  reviewQueue = deck.karten.filter(k => istFaellig(k.id));
  reviewIndex = 0;
  reviewGeflippt = false;

  if (reviewQueue.length === 0) {
    view.innerHTML = `
      <header class="page-head">
        <p class="page-head__eyebrow">${deck.name}</p>
        <h1>Alles gelernt für heute 🎉</h1>
        <p class="page-head__sub">Keine fälligen Karten in diesem Deck. Schau morgen wieder vorbei.</p>
      </header>
      <a href="#/wiederholen" class="btn btn--accent">← Zurück zu den Decks</a>`;
    return;
  }
  drawReviewCard(view, deck);
}

function drawReviewCard(view, deck) {
  if (reviewIndex >= reviewQueue.length) {
    view.innerHTML = `
      <header class="page-head">
        <p class="page-head__eyebrow">${deck.name}</p>
        <h1>Runde abgeschlossen 🎉</h1>
        <p class="page-head__sub">Du hast alle fälligen Karten in diesem Deck wiederholt.</p>
      </header>
      <a href="#/wiederholen" class="btn btn--accent">← Zurück zu den Decks</a>`;
    return;
  }
  const karte = reviewQueue[reviewIndex];
  view.innerHTML = `
    <header class="page-head">
      <p class="page-head__eyebrow">${deck.name} · Karte ${reviewIndex + 1}/${reviewQueue.length}</p>
      ${masslinie((reviewIndex / reviewQueue.length) * 100, `${reviewIndex}/${reviewQueue.length}`)}
    </header>
    <div class="flashcard ${reviewGeflippt ? 'flashcard--flipped' : ''}" id="flashcard" style="--deck-farbe:${deck.farbe}">
      <div class="flashcard__face flashcard__face--front">
        <p class="card__eyebrow">Frage</p>
        <p class="flashcard__text">${karte.frage}</p>
        <p class="flashcard__hint">Tippen zum Umdrehen</p>
      </div>
      <div class="flashcard__face flashcard__face--back">
        <p class="card__eyebrow">Antwort</p>
        <p class="flashcard__text">${karte.antwort}</p>
      </div>
    </div>
    <div class="flashcard-actions ${reviewGeflippt ? '' : 'flashcard-actions--hidden'}">
      <button class="btn btn--nochmal" data-guete="nochmal">Nochmal</button>
      <button class="btn btn--schwer" data-guete="schwer">Schwer</button>
      <button class="btn btn--gut" data-guete="gut">Gut</button>
      <button class="btn btn--einfach" data-guete="einfach">Einfach</button>
    </div>
  `;

  document.getElementById('flashcard').addEventListener('click', () => {
    reviewGeflippt = !reviewGeflippt;
    drawReviewCard(view, deck);
  });
  view.querySelectorAll('[data-guete]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      reviewCard(karte.id, e.target.dataset.guete);
      reviewIndex++;
      reviewGeflippt = false;
      drawReviewCard(view, deck);
    });
  });
}

function reviewCard(cardId, guete) {
  const c = progress.ankiFortschritt[cardId] || { interval: 0, ease: 2.5, due: todayISO(), reps: 0, gelerntCount: 0 };
  c.reps++;
  c.gelerntCount = (c.gelerntCount || 0) + 1;
  c.letzteWiederholung = todayISO();

  switch (guete) {
    case 'nochmal':
      c.ease = Math.max(1.3, c.ease - 0.2);
      c.interval = 0;
      break;
    case 'schwer':
      c.ease = Math.max(1.3, c.ease - 0.15);
      c.interval = Math.max(1, Math.round((c.interval || 1) * 1.2));
      break;
    case 'gut':
      c.interval = c.interval ? Math.round(c.interval * c.ease) : 1;
      break;
    case 'einfach':
      c.ease = c.ease + 0.15;
      c.interval = c.interval ? Math.round(c.interval * c.ease * 1.3) : 4;
      break;
  }
  const due = new Date();
  due.setDate(due.getDate() + c.interval);
  c.due = `${due.getFullYear()}-${String(due.getMonth() + 1).padStart(2, '0')}-${String(due.getDate()).padStart(2, '0')}`;
  progress.ankiFortschritt[cardId] = c;
  saveProgress(progress);
  addXP(guete === 'nochmal' ? 1 : 5);
}
