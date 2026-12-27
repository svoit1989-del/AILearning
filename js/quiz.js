// quiz.js — Quiz-Engine (Multiple Choice & Lückentext)
let quizAntworten = {};

function renderQuiz(view, quizId) {
  if (!quizId) {
    view.innerHTML = `
      <header class="page-head">
        <p class="page-head__eyebrow">ÜBUNGEN</p>
        <h1>Alle Quizze</h1>
      </header>
      ${quizListe()}`;
    return;
  }

  const quiz = getQuiz(quizId);
  if (!quiz) {
    view.innerHTML = `
      <header class="page-head">
        <p class="page-head__eyebrow">ÜBUNGEN</p>
        <h1>Noch kein Quiz für diese Woche</h1>
        <p class="page-head__sub">Für diese Woche wurde noch kein Quiz hinterlegt.</p>
      </header>
      <a href="#/wiederholen" class="btn btn--accent">← Zurück zu allen Quizzen</a>`;
    return;
  }

  quizAntworten = {};
  drawQuiz(view, quiz);
}

function quizListe() {
  return `
    <div class="grid grid--wochen">
      ${DATA.quizzes.map(q => {
        const erg = progress.quizErgebnisse[q.id];
        return `<a href="#/quiz/${q.id}" class="card card--sheet card--woche">
          <p class="card__eyebrow">${q.id.replace('-', ' ')}</p>
          <h3 class="card__title">${q.titel}</h3>
          <p class="card__meta">${erg ? `Letztes Ergebnis: ${esc(erg.richtig)}/${esc(erg.gesamt)}` : 'Noch nicht bearbeitet'}</p>
        </a>`;
      }).join('')}
    </div>`;
}

function drawQuiz(view, quiz) {
  view.innerHTML = `
    <header class="page-head">
      <p class="page-head__eyebrow">${quiz.id.toUpperCase()}</p>
      <h1>${quiz.titel}</h1>
    </header>
    <div id="quiz-fragen">
      ${quiz.fragen.map((f, i) => quizFrageHtml(f, i)).join('')}
    </div>
    <button class="btn btn--accent" id="btn-auswerten">Auswertung anzeigen</button>
    <div id="quiz-ergebnis"></div>
  `;

  quiz.fragen.forEach((f, i) => {
    if (f.typ === 'multiple-choice') {
      view.querySelectorAll(`[data-frage="${i}"]`).forEach(btn => {
        btn.addEventListener('click', () => {
          quizAntworten[i] = Number(btn.dataset.option);
          view.querySelectorAll(`[data-frage="${i}"]`).forEach(b => b.classList.remove('option--selected'));
          btn.classList.add('option--selected');
        });
      });
    } else if (f.typ === 'luecke') {
      const input = view.querySelector(`#luecke-${i}`);
      input.addEventListener('input', (e) => { quizAntworten[i] = e.target.value.trim(); });
    }
  });

  document.getElementById('btn-auswerten').addEventListener('click', () => auswerten(view, quiz));
}

function quizFrageHtml(f, i) {
  if (f.typ === 'multiple-choice') {
    return `
      <div class="card card--sheet quiz-frage">
        <p class="card__eyebrow">Frage ${i + 1} · Auswahl</p>
        <p class="quiz-frage__text">${f.frage}</p>
        <div class="quiz-optionen">
          ${f.optionen.map((o, idx) => `<button type="button" class="option" data-frage="${i}" data-option="${idx}">${o}</button>`).join('')}
        </div>
        <p class="quiz-erklaerung" id="erklaerung-${i}"></p>
      </div>`;
  }
  if (f.typ === 'luecke') {
    return `
      <div class="card card--sheet quiz-frage">
        <p class="card__eyebrow">Frage ${i + 1} · Lückentext</p>
        <p class="quiz-frage__text">${f.frage}</p>
        <input type="text" id="luecke-${i}" class="quiz-luecke-input" placeholder="Antwort eintragen …" />
        <p class="quiz-erklaerung" id="erklaerung-${i}"></p>
      </div>`;
  }
  return '';
}

function auswerten(view, quiz) {
  let richtig = 0;
  // Punkte gibt es je Frage einmal. Vor dem Umbau gelöste Quizze sind schon belohnt.
  const schonBelohnt = progress.xpVergeben[`quiz:${quiz.id}`];
  quiz.fragen.forEach((f, i) => {
    const erklDiv = document.getElementById(`erklaerung-${i}`);
    let istRichtig = false;
    if (f.typ === 'multiple-choice') {
      istRichtig = quizAntworten[i] === f.antwortIndex;
      view.querySelectorAll(`[data-frage="${i}"]`).forEach(btn => {
        const idx = Number(btn.dataset.option);
        if (idx === f.antwortIndex) btn.classList.add('option--richtig');
        else if (idx === quizAntworten[i]) btn.classList.add('option--falsch');
        btn.disabled = true;
      });
    } else if (f.typ === 'luecke') {
      const gegeben = (quizAntworten[i] || '').toLowerCase();
      istRichtig = gegeben === f.antwort.toLowerCase();
      document.getElementById(`luecke-${i}`).disabled = true;
      document.getElementById(`luecke-${i}`).classList.add(istRichtig ? 'option--richtig' : 'option--falsch');
    }
    if (istRichtig) {
      richtig++;
      if (!schonBelohnt) addXPEinmal(`quiz:${quiz.id}:${f.id || i}`, 5);
    }
    erklDiv.textContent = (istRichtig ? '✓ Richtig. ' : '✗ ') + f.erklaerung;
    erklDiv.classList.add('quiz-erklaerung--sichtbar');
  });

  progress.quizErgebnisse[quiz.id] = { richtig, gesamt: quiz.fragen.length, datum: todayISO() };
  addXP(0); // zählt als Lerntag, speichert und prüft Erfolge

  document.getElementById('quiz-ergebnis').innerHTML = `
    <div class="card card--sheet">
      <p class="card__eyebrow">Ergebnis</p>
      <p class="stat-number">${richtig}/${quiz.fragen.length} <span>richtig</span></p>
    </div>`;
  document.getElementById('btn-auswerten').remove();
}
