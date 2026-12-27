// erfolge.js — Erfolge & Meilensteine
function renderErfolge(view) {
  const werte = {
    kartenGelernt: countKarten(),
    aufgabenErledigt: countAufgaben(),
    serieTage: progress.streakTage,
    wochenAbgeschlossen: countWochenAbgeschlossen(),
    decksEroeffnet: countDecksEroeffnet(),
    quizAbsolviert: countQuizAbsolviert()
  };

  view.innerHTML = `
    <header class="page-head">
      <p class="page-head__eyebrow">ERFOLGE</p>
      <h1>${progress.unlockedAchievements.length}/${DATA.achievements.length} freigeschaltet</h1>
      <p class="page-head__sub">Level ${Math.floor(progress.xp / 100) + 1} · ${progress.xp} XP gesamt</p>
    </header>
    <div class="grid grid--erfolge">
      ${DATA.achievements.map(a => {
        const unlocked = progress.unlockedAchievements.includes(a.id);
        const wert = werte[a.bedingung.typ] || 0;
        const prozent = Math.min(100, (wert / a.bedingung.schwellenwert) * 100);
        return `
          <div class="card card--sheet erfolg ${unlocked ? 'erfolg--unlocked' : ''}">
            <span class="erfolg__icon">${a.icon}</span>
            <h3 class="card__title">${a.titel}</h3>
            <p class="card__meta">${a.beschreibung}</p>
            ${unlocked ? '<p class="erfolg__status">✓ Freigeschaltet</p>' : masslinie(prozent, `${Math.min(wert, a.bedingung.schwellenwert)}/${a.bedingung.schwellenwert}`)}
          </div>`;
      }).join('')}
    </div>
  `;
}
