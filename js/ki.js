// ki.js — KI-Bereich: Projektlektionen und darunter die Bootcamp-Wochen
const KI_XP = 15;

function kiStand(id) {
  return { fertig: false, richtig: 0, notiz: '', ...progress.kiLektionen[id] };
}
function kiMerke(id, werte) {
  progress.kiLektionen[id] = { ...kiStand(id), ...werte };
  saveProgress(progress);
}
function kiFertig() {
  return DATA.kiLektionen.filter(l => kiStand(l.id).fertig).length;
}

function renderKi(view, id) {
  if (id) return renderKiLektion(view, id);

  const lektionen = DATA.kiLektionen;
  const wochen = countWochenAbgeschlossen();
  view.innerHTML = `
    <header class="page-head">
      <p class="page-head__eyebrow">KI</p>
      <h1>KI lernen</h1>
      <p class="page-head__sub">Sechs kurze Lektionen an deinen eigenen Projekten. Darunter findest du dein Bootcamp.</p>
      ${masslinie(lektionen.length ? kiFertig() / lektionen.length * 100 : 0, `${kiFertig()}/${lektionen.length} Lektionen`)}
    </header>
    ${lektionen.length ? '' : hinweisKarte('Lektionen', 'Die Projektlektionen sind gerade nicht verfügbar. Das Bootcamp funktioniert trotzdem.')}
    <div class="grid grid--wochen">
      ${lektionen.map(l => {
        const s = kiStand(l.id);
        return `
        <a href="#/ki/${esc(l.id)}" class="card card--sheet card--woche ${s.fertig ? 'status--abgeschlossen' : (s.notiz ? 'status--inArbeit' : '')}">
          <p class="card__eyebrow">Lektion ${esc(l.nummer)} · ${esc(l.projekt)}</p>
          <h3 class="card__title">${esc(l.titel)}</h3>
          <p class="card__meta">${esc(l.dauerMin)} Min. · ${s.fertig ? `✓ Fertig, ${esc(s.richtig)}/${l.fragen.length} richtig` : (s.notiz ? 'Angefangen' : 'Offen')}</p>
        </a>`;
      }).join('')}
    </div>
    <h2 class="abschnitt">Bootcamp</h2>
    ${masslinie((wochen / (DATA.weeks.length || 1)) * 100, `${wochen}/${DATA.weeks.length} Wochen`)}
    ${wochenListe()}
  `;
}

function renderKiLektion(view, id) {
  const l = DATA.kiLektionen.find(x => x.id === id);
  if (!l) {
    view.innerHTML = `
      <header class="page-head"><p class="page-head__eyebrow">KI</p><h1>Diese Lektion gibt es nicht</h1></header>
      <a href="#/ki" class="btn btn--accent">Zu allen Lektionen</a>`;
    return;
  }
  const absaetze = (text) => esc(text).split('\n\n').map(a => `<p class="ki-text">${a}</p>`).join('');
  view.innerHTML = `
    <header class="page-head">
      <p class="page-head__eyebrow">LEKTION ${esc(l.nummer)} VON ${DATA.kiLektionen.length} · ${esc(l.projekt)}</p>
      <h1>${esc(l.titel)}</h1>
      <p class="page-head__sub">Etwa ${esc(l.dauerMin)} Minuten</p>
    </header>
    <section class="card card--sheet"><p class="card__eyebrow">Die Idee</p>${absaetze(l.idee)}</section>
    <section class="card card--sheet">
      <p class="card__eyebrow">Beispiel</p>${absaetze(l.beispiel)}
      ${l.projekt.includes('Coach Björn') ? '<p class="card__meta">Erfundene Werte zum Lernen, keine Trainings- oder Gesundheitsberatung.</p>' : ''}
    </section>
    <section class="card card--sheet card--weiter"><p class="card__eyebrow">Merksatz</p><p class="tipp">${esc(l.merksatz)}</p></section>
    <section class="card card--sheet">
      <p class="card__eyebrow">Mini-Aufgabe</p>
      <p>${esc(l.aufgabe)}</p>
      <label class="card__eyebrow" for="ki-notiz">Deine Notizen</label>
      <textarea id="ki-notiz" class="reflexion__input" rows="6">${esc(kiStand(l.id).notiz)}</textarea>
      <p class="card__meta">Wird automatisch auf diesem Gerät gespeichert.</p>
      <details class="aufklappen"><summary>Musterantwort zeigen</summary>${absaetze(l.musterantwort)}</details>
    </section>
    <h2 class="abschnitt">3 kurze Fragen</h2>
    <div id="ki-fragen"></div>
    <div id="ki-ergebnis" aria-live="polite"></div>
  `;
  document.getElementById('ki-notiz').addEventListener('input', (e) => kiMerke(l.id, { notiz: e.target.value }));
  zeigeKiFragen(l);
}

function zeigeKiFragen(l) {
  const el = document.getElementById('ki-fragen');
  const ergebnis = document.getElementById('ki-ergebnis');
  const antworten = {};
  ergebnis.innerHTML = kiStand(l.id).fertig
    ? `<p class="card__meta">✓ Schon fertig, bestes Ergebnis: ${esc(kiStand(l.id).richtig)}/${l.fragen.length}</p>` : '';
  el.innerHTML = l.fragen.map((f, i) => `
    <div class="card card--sheet quiz-frage">
      <p class="card__eyebrow">Frage ${i + 1} von ${l.fragen.length}</p>
      <p class="quiz-frage__text">${esc(f.frage)}</p>
      <div class="quiz-optionen">
        ${f.optionen.map((o, j) => `<button type="button" class="option" data-frage="${i}" data-option="${j}">${esc(o)}</button>`).join('')}
      </div>
      <div class="ki-rueckmeldung" aria-live="polite"></div>
    </div>`).join('');

  el.querySelectorAll('.option').forEach(knopf => knopf.addEventListener('click', () => {
    const i = Number(knopf.dataset.frage), wahl = Number(knopf.dataset.option);
    if (i in antworten) return;
    const f = l.fragen[i], richtig = wahl === f.antwortIndex;
    antworten[i] = richtig;
    el.querySelectorAll(`[data-frage="${i}"]`).forEach((b, j) => {
      if (j === f.antwortIndex) { b.classList.add('option--richtig'); b.textContent = `✓ ${f.optionen[j]}`; }
      else if (j === wahl) { b.classList.add('option--falsch'); b.textContent = `✗ ${f.optionen[j]}`; }
      b.setAttribute('aria-disabled', 'true');
    });
    knopf.closest('.quiz-frage').querySelector('.ki-rueckmeldung').innerHTML =
      `<p class="sql-meldung ${richtig ? 'sql-meldung--richtig' : 'sql-meldung--falsch'}">${richtig ? '✓ Richtig.' : '✗ Nicht ganz.'} ${esc(f.erklaerung)}</p>`;
    if (Object.keys(antworten).length === l.fragen.length) kiAbschliessen(l, Object.values(antworten).filter(Boolean).length);
  }));
}

function kiAbschliessen(l, richtig) {
  kiMerke(l.id, { fertig: true, richtig: Math.max(richtig, Number(kiStand(l.id).richtig) || 0) });
  const neu = addXPEinmal(`ki:${l.id}`, KI_XP);
  const naechste = DATA.kiLektionen[DATA.kiLektionen.indexOf(l) + 1];
  const el = document.getElementById('ki-ergebnis');
  el.innerHTML = `
    <div class="card card--sheet card--weiter">
      <p class="card__eyebrow">Ergebnis</p>
      <h2>${richtig} von ${l.fragen.length} richtig</h2>
      <p>Lektion ${esc(l.nummer)} ist fertig.${neu ? ` +${KI_XP} XP` : ''}</p>
      <a href="#/ki${naechste ? '/' + esc(naechste.id) : ''}" class="btn btn--accent btn--gross">${naechste ? 'Nächste Lektion' : 'Zur Übersicht'} →</a>
      <button type="button" class="btn" id="btn-ki-nochmal">Fragen nochmal beantworten</button>
    </div>`;
  document.getElementById('btn-ki-nochmal').addEventListener('click', () => {
    zeigeKiFragen(l);
    document.getElementById('ki-fragen').scrollIntoView({ block: 'start' });
  });
}
