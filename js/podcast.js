// podcast.js — Podcast-Skripte inkl. Vorlese-Funktion (Web Speech API, keine externe Bibliothek)
// Vorgelesen wird Satz für Satz: Viele Browser brechen lange Texte ab, und
// Pause/Weiter der Schnittstelle ist auf Handys unzuverlässig. Pause merkt sich
// deshalb den Satz und startet dort neu.
const podcastPlayer = { saetze: [], index: 0, laeuft: false, lauf: 0, woche: null, text: '', aeusserung: null, stimmen: [null], stimme: 0, waechter: null, anzeige: () => {} };

function podcastSaetze(text) {
  const teile = [];
  let teil = '';
  text.split(/\s+/).filter(Boolean).forEach(wort => {
    teil += (teil ? ' ' : '') + wort;
    const satzende = teil.length >= 60 && /[^.\s]{3,}[.!?:]["“”)]*$/.test(wort);
    const zuLang = teil.length >= 180 || (teil.length >= 130 && /[,;–]$/.test(wort));
    if (satzende || zuLang) { teile.push(teil); teil = ''; }
  });
  if (teil) teile.push(teil);
  return teile;
}

function deutscheStimmen() {
  const gesehen = new Set();
  return window.speechSynthesis.getVoices().filter(v => {
    const neu = /^de([-_]|$)/i.test(v.lang) && !gesehen.has(stimmenId(v));
    if (neu) gesehen.add(stimmenId(v));
    return neu;
  });
}
function stimmenId(v) {
  return `${v.voiceURI || v.name}|${v.lang}`;
}
function gewaehlteStimme() {
  return deutscheStimmen().find(v => stimmenId(v) === settings.stimme) || null;
}
function neueAeusserung(text, stimme) {
  const a = new SpeechSynthesisUtterance(text);
  a.lang = 'de-DE';
  a.rate = Number(settings.tempo) || 1;
  a.pitch = Number(settings.tonlage) || 1;
  if (stimme) a.voice = stimme;
  return a;
}

// Handys melden auch Stimmen, die gar nicht installiert sind. Deshalb der Reihe nach:
// erst die gewählte Stimme, dann die Standardstimme des Geräts (null), dann weitere.
function podcastStimmen() {
  const wunsch = gewaehlteStimme();
  const deutsch = deutscheStimmen().filter(v => v !== wunsch);
  const lokal = deutsch.filter(v => v.localService), netz = deutsch.filter(v => !v.localService);
  return [...(wunsch ? [wunsch] : []), null, ...lokal.slice(0, 2), ...netz.slice(0, 2), ...lokal.slice(2, 4)];
}

function podcastSprich() {
  const p = podcastPlayer, synth = window.speechSynthesis, lauf = p.lauf;
  clearTimeout(p.waechter);
  if (p.index >= p.saetze.length) {
    p.laeuft = false;
    p.index = 0;
    p.anzeige('Fertig vorgelesen.');
    return;
  }
  const a = neueAeusserung(p.saetze[p.index], p.stimmen[p.stimme]);
  p.aeusserung = a; // Referenz halten, sonst fehlt in manchen Browsern das Ende-Ereignis
  const gueltig = () => p.laeuft && p.lauf === lauf;
  a.onstart = () => { if (gueltig()) { clearTimeout(p.waechter); p.anzeige(`Liest vor: Abschnitt ${p.index + 1} von ${p.saetze.length}`); } };
  a.onend = () => { if (gueltig()) { p.index++; podcastSprich(); } };
  a.onerror = (e) => { if (gueltig()) podcastNaechsteStimme(e.error); };
  p.waechter = setTimeout(() => { if (gueltig()) podcastNaechsteStimme('kein Start'); }, 5000);
  synth.speak(a);
}

// Klappt eine Stimme nicht, denselben Satz mit der nächsten versuchen.
function podcastNaechsteStimme(grund) {
  const p = podcastPlayer;
  clearTimeout(p.waechter);
  const lauf = ++p.lauf; // späte Ereignisse des Fehlversuchs ignorieren
  window.speechSynthesis.cancel();
  if (p.stimme + 1 >= p.stimmen.length) { podcastFehler(grund); return; }
  p.stimme++;
  p.anzeige(`Andere Stimme wird versucht (${p.stimme + 1} von ${p.stimmen.length}) …`);
  setTimeout(() => { if (p.laeuft && p.lauf === lauf) podcastSprich(); }, 150);
}

function podcastFehler(grund) {
  const p = podcastPlayer;
  podcastPause();
  p.stimme = 0;
  console.warn('Sprachausgabe:', grund);
  const deutsche = p.stimmen.filter(Boolean).length;
  p.anzeige(`Dein Gerät kann gerade nicht vorlesen (${grund}, ${deutsche} deutsche ${deutsche === 1 ? 'Stimme' : 'Stimmen'} versucht). `
    + 'Auf Android hilft meist: In den Handy-Einstellungen nach „Sprachausgabe“ oder „Text-in-Sprache“ suchen, die Google-Sprachausgabe auswählen und dort Deutsch herunterladen. '
    + 'Danach den Browser ganz schließen und neu öffnen. Den Text kannst du unten lesen.');
}

function podcastStart() {
  const p = podcastPlayer, synth = window.speechSynthesis;
  if (p.laeuft) return;
  if (synth.speaking || synth.pending) synth.cancel();
  if (synth.paused) synth.resume(); // sonst bleibt nach einer alten Pause alles stumm
  p.stimmen = podcastStimmen();
  if (p.stimme >= p.stimmen.length) p.stimme = 0;
  p.laeuft = true;
  p.lauf++;
  p.anzeige('Vorlesen startet …');
  podcastSprich();
}

function podcastPause() {
  const p = podcastPlayer;
  clearTimeout(p.waechter);
  p.laeuft = false;
  p.lauf++;
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

function podcastStopp() {
  if (podcastPlayer.laeuft) podcastPause();
  Object.assign(podcastPlayer, { index: 0, woche: null, text: '' });
}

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
          <p class="card__meta">${progress.podcastGehoert[w.nummer] ? '✓ Gehört' : 'Noch nicht gehört'}</p>
        </a>`).join('')}
    </div>`;
}

function renderPodcastPlayer(view, wocheNr) {
  const w = getWeek(wocheNr);
  if (!w) { view.innerHTML = `<p>Folge nicht gefunden.</p>`; return; }
  view.innerHTML = `
    <header class="page-head">
      <p class="page-head__eyebrow">PODCAST · WOCHE ${w.nummer}</p>
      <h1>${w.podcast.titel}</h1>
    </header>
    ${podcastHtml(w, true)}`;
  verbindePodcast(w);
}

// Player für die Folge einer Woche, genutzt in der Wochenansicht und auf der Folgenseite
function podcastHtml(w, textOffen = false) {
  return `
    <section class="card card--sheet" id="podcast">
      <p class="card__eyebrow">🎧 Podcast</p>
      <h3>${w.podcast.titel}</h3>
      <div class="player-controls">
        <button type="button" class="btn btn--accent" id="btn-play">▶ Vorlesen</button>
        <button type="button" class="btn" id="btn-pause">⏸ Pause</button>
        <button type="button" class="btn" id="btn-stop">⏹ Stopp</button>
      </div>
      <p class="card__meta" id="tts-hinweis" role="status"></p>
      <details class="aufklappen" ${textOffen ? 'open' : ''}>
        <summary>Themen und Text</summary>
        <ul class="kapitelliste">${w.podcast.kapitel.map(k => `<li>${k.titel}</li>`).join('')}</ul>
        <p class="podcast-skript">${w.podcast.skript.replace(/\n+/g, '<br><br>')}</p>
      </details>
      <details class="aufklappen">
        <summary>Stimme ändern</summary>
        <label class="settings-row"><span>Stimme</span><select id="sel-stimme"></select></label>
        <label class="settings-row"><span>Tempo</span><select id="sel-tempo">${podcastOptionen([[0.8, 'Langsam'], [1, 'Normal'], [1.2, 'Schneller'], [1.4, 'Schnell']], settings.tempo)}</select></label>
        <label class="settings-row"><span>Tonlage</span><select id="sel-tonlage">${podcastOptionen([[0.8, 'Tiefer'], [1, 'Normal'], [1.2, 'Höher']], settings.tonlage)}</select></label>
        <button type="button" class="btn" id="btn-probe">Probe hören</button>
        <p class="card__meta" id="stimmen-hinweis"></p>
      </details>
      <label class="baustein__head">
        <input type="checkbox" id="chk-gehoert" ${progress.podcastGehoert[w.nummer] ? 'checked' : ''}/>
        <span>Als gehört markieren</span>
      </label>
    </section>`;
}

function podcastOptionen(liste, aktuell) {
  return liste.map(([wert, name]) => `<option value="${wert}" ${(Number(aktuell) || 1) === wert ? 'selected' : ''}>${name}</option>`).join('');
}

function zeigeStimmen() {
  const auswahl = document.getElementById('sel-stimme');
  if (!auswahl) return;
  const stimmen = deutscheStimmen();
  auswahl.innerHTML = '<option value="">Standard des Geräts</option>' + stimmen.map((v, i) =>
    `<option value="${esc(stimmenId(v))}">${i + 1}: ${esc(v.name)}${v.localService ? '' : ' (nur online)'}</option>`).join('');
  auswahl.value = gewaehlteStimme() ? settings.stimme : '';
  document.getElementById('stimmen-hinweis').textContent = stimmen.length > 1 ? ''
    : 'Dein Browser bietet hier keine weitere deutsche Stimme an. Auf Android wechselst du sie in den Handy-Einstellungen: „Sprachausgabe“ → Zahnrad bei der Google-Sprachausgabe → „Sprachdaten installieren“ → Deutsch. Danach den Browser ganz schließen und neu öffnen.';
}

function verbindeStimmenwahl() {
  const synth = window.speechSynthesis, p = podcastPlayer;
  zeigeStimmen();
  synth.onvoiceschanged = zeigeStimmen; // Stimmen laden oft verzögert

  const probe = () => {
    if (synth.speaking || synth.pending) synth.cancel();
    const a = neueAeusserung('So klinge ich beim Vorlesen.', gewaehlteStimme());
    p.aeusserung = a;
    a.onerror = (e) => {
      if (!['canceled', 'interrupted'].includes(e.error)) document.getElementById('stimmen-hinweis').textContent = 'Diese Stimme funktioniert auf deinem Gerät gerade nicht. Wähle eine andere.';
    };
    setTimeout(() => { if (!p.laeuft) synth.speak(a); }, 150);
  };
  // Läuft eine Folge, geht es beim aktuellen Satz mit der neuen Einstellung weiter.
  const anwenden = () => {
    p.stimme = 0;
    if (!p.laeuft) { probe(); return; }
    podcastPause();
    const lauf = p.lauf;
    setTimeout(() => { if (p.lauf === lauf) podcastStart(); }, 150);
  };
  [['sel-stimme', 'stimme'], ['sel-tempo', 'tempo'], ['sel-tonlage', 'tonlage']].forEach(([id, feld]) => {
    document.getElementById(id).addEventListener('change', (e) => {
      settings[feld] = feld === 'stimme' ? e.target.value : Number(e.target.value);
      saveSettings(settings);
      zeigeStimmen();
      anwenden();
    });
  });
  document.getElementById('btn-probe').addEventListener('click', () => { if (!p.laeuft) probe(); });
}

function verbindePodcast(w) {
  const p = podcastPlayer;
  const hinweis = document.getElementById('tts-hinweis');
  const [play, pause, stopp] = ['btn-play', 'btn-pause', 'btn-stop'].map(id => document.getElementById(id));
  if (!('speechSynthesis' in window)) {
    hinweis.textContent = 'Dein Browser unterstützt keine Sprachausgabe. Lies den Text einfach unten.';
    [play, pause, stopp, document.getElementById('btn-probe')].forEach(b => { b.disabled = true; });
  } else {
    p.anzeige = (text) => { p.text = text; hinweis.textContent = text; };
    if (p.woche === w.nummer) {
      hinweis.textContent = p.text; // Ansicht wurde nur neu gezeichnet, das Vorlesen läuft weiter
    } else {
      podcastStopp();
      p.woche = w.nummer;
      p.saetze = podcastSaetze(w.podcast.skript);
      window.speechSynthesis.getVoices(); // stößt das Laden der Stimmen an
    }
    verbindeStimmenwahl();
    play.addEventListener('click', podcastStart);
    pause.addEventListener('click', () => {
      if (!p.laeuft) return;
      podcastPause();
      p.anzeige(`Pause bei Abschnitt ${p.index + 1} von ${p.saetze.length}. „Vorlesen“ macht hier weiter.`);
    });
    stopp.addEventListener('click', () => {
      podcastPause();
      p.index = 0;
      p.anzeige('Gestoppt.');
    });
  }

  document.getElementById('chk-gehoert').addEventListener('change', (e) => {
    progress.podcastGehoert[w.nummer] = e.target.checked;
    saveProgress(progress);
    if (e.target.checked) addXPEinmal(`podcast:${w.nummer}`, 5);
  });
}
