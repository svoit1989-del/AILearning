// coach.js — Virtueller Coach: leitet Empfehlungen aus echten Fortschrittsdaten ab
function renderCoach(view) {
  const wNr = currentWeekNumber();
  const w = getWeek(wNr);
  const zitat = DATA.coachZitate[wNr % DATA.coachZitate.length];

  const kartenFaellig = DATA.decks.reduce((sum, d) => sum + d.karten.filter(k => istFaellig(k.id)).length, 0);
  const bausteine = progress.erledigteBausteine[wNr] || {};
  const offeneBausteine = ['theorie', 'sql', 'familyflow', 'coachBjoern'].filter(k => !bausteine[k]);

  let empfehlung;
  if (kartenFaellig >= 15) {
    empfehlung = `Du hast ${kartenFaellig} fällige Karten – starte heute lieber mit einer kurzen Anki-Runde, bevor sie sich weiter stauen.`;
  } else if (offeneBausteine.length > 0) {
    empfehlung = `In Woche ${wNr} fehlt noch: ${offeneBausteine.join(', ')}. Am besten den kleinsten Baustein zuerst angehen.`;
  } else {
    empfehlung = `Woche ${wNr} ist inhaltlich fertig – ein guter Moment, die Reflexionsfrage in Ruhe zu Ende zu denken oder das Wochenquiz zu machen.`;
  }

  const wochenAbgeschlossen = countWochenAbgeschlossen();
  const verbleibend = DATA.weeks.length - wochenAbgeschlossen;

  view.innerHTML = `
    <header class="page-head">
      <p class="page-head__eyebrow">COACH</p>
      <h1>Deine Wochenanalyse</h1>
    </header>

    <section class="card card--sheet">
      <p class="card__eyebrow">Motivation</p>
      <p class="coach-quote">„${zitat}“</p>
    </section>

    <section class="grid grid--two">
      <div class="card card--sheet">
        <p class="card__eyebrow">Wochenziel</p>
        <h3>${w.titel}</h3>
        <p class="card__meta">${w.beschreibung}</p>
      </div>
      <div class="card card--sheet">
        <p class="card__eyebrow">Empfehlung</p>
        <p>${empfehlung}</p>
      </div>
    </section>

    <section class="card card--sheet">
      <p class="card__eyebrow">Lernanalyse</p>
      <ul class="analyse-liste">
        <li>🔥 ${progress.streakTage} Tage Lernserie</li>
        <li>🧠 ${countKarten()} Karten insgesamt wiederholt, davon ${kartenFaellig} aktuell fällig</li>
        <li>📅 ${wochenAbgeschlossen}/${DATA.weeks.length} Wochen abgeschlossen · noch ${verbleibend} bis zum Bootcamp-Abschluss</li>
        <li>✅ ${countAufgaben()} Praxisaufgaben insgesamt erledigt</li>
      </ul>
    </section>

    <section class="card card--sheet">
      <p class="card__eyebrow">Reflexionsfrage dieser Woche</p>
      <p class="reflexion__frage">${w.reflexionsfrage}</p>
      <a href="#/woche/${wNr}" class="link-more">Zur Wochenansicht, um zu antworten →</a>
    </section>

    <section class="card card--sheet">
      <p class="card__eyebrow">Nächster Schritt</p>
      <p>${offeneBausteine.length ? `Baustein „${offeneBausteine[0]}“ in Woche ${wNr} angehen.` : `Podcast „${w.podcast.titel}“ anhören oder direkt das Wochenquiz starten.`}</p>
      <a href="#/woche/${wNr}" class="btn btn--accent">Zur aktuellen Woche →</a>
    </section>
  `;
}
