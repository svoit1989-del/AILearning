// week.js — Jahresplan (52/24-Wochen-Übersicht) und Wochendetailansicht
function renderJahresplan(view) {
  view.innerHTML = `
    <header class="page-head">
      <p class="page-head__eyebrow">JAHRESPLAN</p>
      <h1>Lernplan · ${DATA.weeks.length} Wochen</h1>
      <p class="page-head__sub">Vier Bausteine pro Woche: Theorie, SQL, FamilyFlow und Coach Björn – 6 Stunden gesamt.</p>
    </header>
    ${wochenListe()}`;
}

function wochenListe() {
  const monate = [...new Set(DATA.weeks.map(w => w.monat))];
  return monate.map(m => `
      <section class="monat-block">
        <h2 class="monat-block__title">Monat ${m}</h2>
        <div class="grid grid--wochen">
          ${DATA.weeks.filter(w => w.monat === m).map(w => wochenKarte(w)).join('')}
        </div>
      </section>
    `).join('');
}

function wochenKarte(w) {
  const status = esc(progress.wocheStatus[w.nummer] || 'offen');
  const statusLabel = { offen: 'Offen', inArbeit: 'In Arbeit', abgeschlossen: 'Abgeschlossen' }[status];
  const b = progress.erledigteBausteine[w.nummer] || {};
  const fertig = ['theorie', 'sql', 'familyflow', 'coachBjoern'].filter(k => b[k]).length;
  return `
    <a href="#/woche/${w.nummer}" class="card card--sheet card--woche status--${status}">
      <p class="card__eyebrow">BLATT ${String(w.nummer).padStart(2, '0')}/${DATA.weeks.length}</p>
      <h3 class="card__title">${w.titel}</h3>
      <p class="card__meta">${w.schwierigkeit}</p>
      ${masslinie((fertig / 4) * 100, `${fertig}/4 · ${statusLabel}`)}
    </a>`;
}

function renderWochenansicht(view, nummer) {
  const w = getWeek(nummer);
  if (!w) { view.innerHTML = `<p>Woche nicht gefunden.</p>`; return; }
  const b = progress.erledigteBausteine[w.nummer] || {};
  const reflexion = progress.reflexionen[w.nummer] || '';
  const status = esc(progress.wocheStatus[w.nummer] || 'offen');

  const bausteinKarte = (key, label, farbe, data) => `
    <div class="card card--sheet baustein baustein--${key}">
      <label class="baustein__head">
        <input type="checkbox" data-baustein="${key}" data-woche="${w.nummer}" ${b[key] ? 'checked' : ''}/>
        <span class="card__eyebrow">${label} · ${data.minuten} min</span>
      </label>
      <p class="baustein__thema">${data.thema || (data.themen || []).join(', ')}</p>
      <p class="baustein__aufgabe">${data.aufgabe || data.zusammenfassung}</p>
      ${(data.uebung || []).map(id => {
        const l = DATA.sqlLektionen.find(x => x.id === id);
        return `<a href="#/sql/${esc(id)}" class="btn">${l ? `Lektion ${esc(l.nummer)} öffnen` : 'Freies Üben öffnen'} →</a>`;
      }).join('')}
    </div>`;

  view.innerHTML = `
    <header class="page-head">
      <p class="page-head__eyebrow">BLATT ${String(w.nummer).padStart(2, '0')} / ${DATA.weeks.length} · MONAT ${w.monat} · ${w.schwierigkeit}</p>
      <h1>${w.titel}</h1>
      <p class="page-head__sub">${w.beschreibung}</p>
    </header>

    <section class="grid grid--bausteine">
      ${bausteinKarte('theorie', 'Theorie', '', w.bausteine.theorie)}
      ${bausteinKarte('sql', 'SQL', '', w.bausteine.sql)}
      ${bausteinKarte('familyflow', 'FamilyFlow', '', w.bausteine.familyflow)}
      ${bausteinKarte('coachBjoern', 'Coach Björn', '', w.bausteine.coachBjoern)}
    </section>

    <section class="grid grid--two">
      <a href="#/podcast/${w.nummer}" class="card card--sheet card--link">
        <p class="card__eyebrow">🎧 Podcast</p>
        <h3>${w.podcast.titel}</h3>
        <p class="card__meta">${w.podcast.dauerMinuten} min · ${w.podcast.kapitel.length} Kapitel</p>
      </a>
      <a href="#/anki/${w.ankiDeckIds[0] || DATA.decks[0].id}" class="card card--sheet card--link">
        <p class="card__eyebrow">🧠 Karteikarten</p>
        <h3>${w.neueKarten} neue Karten</h3>
        <p class="card__meta">Decks: ${w.ankiDeckIds.map(id => getDeck(id) ? getDeck(id).name : id).join(', ') || 'Wiederholung'}</p>
      </a>
    </section>

    <section class="card card--sheet card--link" onclick="location.hash='#/quiz/${w.quizId}'">
      <p class="card__eyebrow">💻 Quiz</p>
      <h3>${(getQuiz(w.quizId) || {}).titel || 'Wird bald ergänzt'}</h3>
    </section>

    <section class="card card--sheet">
      <p class="card__eyebrow">Reflexionsfrage</p>
      <p class="reflexion__frage">${w.reflexionsfrage}</p>
      <textarea id="reflexion-text" class="reflexion__input" rows="3" placeholder="Deine Notizen …">${esc(reflexion)}</textarea>
    </section>

    <section class="week-actions">
      <button class="btn ${status === 'abgeschlossen' ? 'btn--done' : 'btn--accent'}" id="btn-abschliessen">
        ${status === 'abgeschlossen' ? '✓ Woche abgeschlossen' : 'Woche als abgeschlossen markieren'}
      </button>
    </section>
  `;

  view.querySelectorAll('input[data-baustein]').forEach(cb => {
    cb.addEventListener('change', (e) => {
      toggleBaustein(e.target.dataset.woche, e.target.dataset.baustein, e.target.checked);
      renderWochenansicht(view, nummer);
    });
  });
  document.getElementById('reflexion-text').addEventListener('change', (e) => {
    progress.reflexionen[w.nummer] = e.target.value;
    saveProgress(progress);
    if (e.target.value.trim()) addXPEinmal(`reflexion:${w.nummer}`, 2);
  });
  document.getElementById('btn-abschliessen').addEventListener('click', () => {
    progress.wocheStatus[w.nummer] = 'abgeschlossen';
    ['theorie', 'sql', 'familyflow', 'coachBjoern'].forEach(k => {
      if (!progress.erledigteBausteine[w.nummer]) progress.erledigteBausteine[w.nummer] = {};
      progress.erledigteBausteine[w.nummer][k] = true;
    });
    saveProgress(progress);
    addXPEinmal(`woche:${w.nummer}`, 50);
    checkAchievements();
    renderWochenansicht(view, nummer);
  });
}
