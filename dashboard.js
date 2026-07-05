// dashboard.js — Startseite
function renderDashboard(view) {
  const wNr = currentWeekNumber();
  const woche = getWeek(wNr);
  const bausteine = progress.erledigteBausteine[wNr] || {};
  const heuteAufgaben = [
    { key: 'theorie', label: 'Theorie · ' + woche.bausteine.theorie.themen.join(', '), minuten: woche.bausteine.theorie.minuten },
    { key: 'sql', label: 'SQL · ' + woche.bausteine.sql.thema, minuten: woche.bausteine.sql.minuten },
    { key: 'familyflow', label: 'FamilyFlow · ' + woche.bausteine.familyflow.thema, minuten: woche.bausteine.familyflow.minuten },
    { key: 'coachBjoern', label: 'Coach Björn · ' + woche.bausteine.coachBjoern.thema, minuten: woche.bausteine.coachBjoern.minuten }
  ];
  const erledigtAnzahl = heuteAufgaben.filter(a => bausteine[a.key]).length;

  const naechsteBelohnung = DATA.achievements.find(a => !progress.unlockedAchievements.includes(a.id));
  const zitat = DATA.coachZitate[wNr % DATA.coachZitate.length];
  const wochenAbgeschlossen = countWochenAbgeschlossen();

  view.innerHTML = `
    <header class="page-head">
      <p class="page-head__eyebrow">BLATT ${String(wNr).padStart(2, '0')} / ${DATA.weeks.length} · MONAT ${woche.monat}</p>
      <h1>Willkommen zurück, Stefan.</h1>
      <p class="page-head__sub">${woche.beschreibung}</p>
    </header>

    <section class="grid grid--stats">
      <div class="card card--sheet">
        <p class="card__eyebrow">Lernserie</p>
        <p class="stat-number">${progress.streakTage} <span>Tage</span></p>
      </div>
      <div class="card card--sheet">
        <p class="card__eyebrow">XP</p>
        <p class="stat-number">${progress.xp} <span>Punkte</span></p>
      </div>
      <div class="card card--sheet">
        <p class="card__eyebrow">Bootcamp-Fortschritt</p>
        ${masslinie((wochenAbgeschlossen / DATA.weeks.length) * 100, `${wochenAbgeschlossen}/${DATA.weeks.length} Wochen`)}
      </div>
    </section>

    <section class="card card--sheet">
      <div class="card__head">
        <p class="card__eyebrow">Aktuelle Woche</p>
        <h2>${woche.titel}</h2>
      </div>
      <ul class="tasklist">
        ${heuteAufgaben.map(a => `
          <li class="tasklist__item ${bausteine[a.key] ? 'tasklist__item--done' : ''}">
            <label>
              <input type="checkbox" data-baustein="${a.key}" data-woche="${wNr}" ${bausteine[a.key] ? 'checked' : ''}/>
              <span>${a.label}</span>
            </label>
            <span class="tasklist__minuten">${a.minuten} min</span>
          </li>`).join('')}
      </ul>
      ${masslinie((erledigtAnzahl / 4) * 100, `${erledigtAnzahl}/4 Bausteine heute`)}
      <a href="#/woche/${wNr}" class="btn btn--accent">Weiter zur Wochenansicht →</a>
    </section>

    <section class="grid grid--two">
      <div class="card card--sheet">
        <p class="card__eyebrow">Coach-Nachricht</p>
        <p class="coach-quote">„${zitat}“</p>
        <a href="#/coach" class="link-more">Vollständige Analyse ansehen →</a>
      </div>
      <div class="card card--sheet">
        <p class="card__eyebrow">Nächste Belohnung</p>
        ${naechsteBelohnung ? `
          <p class="reward"><span class="reward__icon">${naechsteBelohnung.icon}</span> ${naechsteBelohnung.titel}</p>
          <p class="card__meta">${naechsteBelohnung.beschreibung}</p>
        ` : `<p>Alle Erfolge freigeschaltet – stark! 🎉</p>`}
        <a href="#/erfolge" class="link-more">Alle Erfolge ansehen →</a>
      </div>
    </section>
  `;

  view.querySelectorAll('input[data-baustein]').forEach(cb => {
    cb.addEventListener('change', (e) => {
      toggleBaustein(e.target.dataset.woche, e.target.dataset.baustein, e.target.checked);
      renderDashboard(view);
    });
  });
}

function toggleBaustein(wocheNr, key, checked) {
  if (!progress.erledigteBausteine[wocheNr]) progress.erledigteBausteine[wocheNr] = {};
  progress.erledigteBausteine[wocheNr][key] = checked;
  saveProgress(progress);
  if (checked) addXP(10); else { registerAktivitaet(); saveProgress(progress); }
  autoAbschliessenWennFertig(wocheNr);
}

function autoAbschliessenWennFertig(wocheNr) {
  const b = progress.erledigteBausteine[wocheNr] || {};
  const alle = ['theorie', 'sql', 'familyflow', 'coachBjoern'].every(k => b[k]);
  if (alle && progress.wocheStatus[wocheNr] !== 'abgeschlossen') {
    progress.wocheStatus[wocheNr] = 'abgeschlossen';
    saveProgress(progress);
    addXP(50);
    showToast(`✅ Woche ${wocheNr} abgeschlossen – gut gemacht!`);
  } else if (Object.values(b).some(Boolean) && progress.wocheStatus[wocheNr] === 'offen') {
    progress.wocheStatus[wocheNr] = 'inArbeit';
    saveProgress(progress);
  }
}
