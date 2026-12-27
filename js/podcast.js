// podcast.js — Podcast-Skripte inkl. Vorlese-Funktion (Web Speech API, keine externe Bibliothek)
let speechUtterance = null;

function renderPodcastUebersicht(view, wocheNr) {
  if (wocheNr) return renderPodcastPlayer(view, wocheNr);

  view.innerHTML = `
    <header class="page-head">
      <p class="page-head__eyebrow">PODCAST</p>
      <h1>Alle Folgen</h1>
      <p class="page-head__sub">Zum Hören beim Spazierengehen, Joggen in Zone 2 oder beim Kinderwagen schieben.</p>
    </header>
    <div class="grid grid--wochen">
      ${DATA.weeks.map(w => `
        <a href="#/podcast/${w.nummer}" class="card card--sheet card--woche">
          <p class="card__eyebrow">BLATT ${String(w.nummer).padStart(2, '0')}</p>
          <h3 class="card__title">${w.podcast.titel}</h3>
          <p class="card__meta">${w.podcast.dauerMinuten} min ${progress.podcastGehoert[w.nummer] ? '· ✓ gehört' : ''}</p>
        </a>`).join('')}
    </div>`;
}

function renderPodcastPlayer(view, wocheNr) {
  const w = getWeek(wocheNr);
  if (!w) { view.innerHTML = `<p>Folge nicht gefunden.</p>`; return; }
  const gehoert = !!progress.podcastGehoert[w.nummer];

  view.innerHTML = `
    <header class="page-head">
      <p class="page-head__eyebrow">PODCAST · BLATT ${String(w.nummer).padStart(2, '0')}</p>
      <h1>${w.podcast.titel}</h1>
      <p class="page-head__sub">${w.podcast.dauerMinuten} min</p>
    </header>

    <section class="card card--sheet">
      <div class="player-controls">
        <button class="btn btn--accent" id="btn-play">▶ Vorlesen</button>
        <button class="btn" id="btn-pause">⏸ Pause</button>
        <button class="btn" id="btn-stop">⏹ Stopp</button>
      </div>
      <p class="card__meta" id="tts-hinweis"></p>
    </section>

    <section class="card card--sheet">
      <p class="card__eyebrow">Kapitel</p>
      <ul class="kapitelliste">
        ${w.podcast.kapitel.map(k => `<li><span class="kapitelliste__zeit">${k.zeit}</span> ${k.titel}</li>`).join('')}
      </ul>
    </section>

    <section class="card card--sheet">
      <p class="card__eyebrow">Skript</p>
      <p class="podcast-skript">${w.podcast.skript.replace(/\n/g, '<br><br>')}</p>
    </section>

    <label class="baustein__head">
      <input type="checkbox" id="chk-gehoert" ${gehoert ? 'checked' : ''}/>
      <span>Als gehört markieren</span>
    </label>
  `;

  const hinweis = document.getElementById('tts-hinweis');
  if (!('speechSynthesis' in window)) {
    hinweis.textContent = 'Dein Browser unterstützt keine Sprachausgabe – lies das Skript einfach direkt.';
    document.getElementById('btn-play').disabled = true;
    document.getElementById('btn-pause').disabled = true;
    document.getElementById('btn-stop').disabled = true;
  }

  document.getElementById('btn-play').addEventListener('click', () => {
    if (window.speechSynthesis.paused && speechUtterance) {
      window.speechSynthesis.resume();
      return;
    }
    window.speechSynthesis.cancel();
    speechUtterance = new SpeechSynthesisUtterance(w.podcast.skript);
    speechUtterance.lang = 'de-DE';
    speechUtterance.rate = 1;
    window.speechSynthesis.speak(speechUtterance);
  });
  document.getElementById('btn-pause').addEventListener('click', () => window.speechSynthesis.pause());
  document.getElementById('btn-stop').addEventListener('click', () => window.speechSynthesis.cancel());

  document.getElementById('chk-gehoert').addEventListener('change', (e) => {
    progress.podcastGehoert[w.nummer] = e.target.checked;
    saveProgress(progress);
    if (e.target.checked) addXPEinmal(`podcast:${w.nummer}`, 5);
  });
}
