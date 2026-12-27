// app.js — Datenhaltung, Router, Navigation, Gamification-Engine
const DATA = {
  weeks: [],
  decks: [],
  quizzes: [],
  achievements: [],
  knowledgeBereiche: [],
  knowledgeKnoten: [],
  tipps: [],
  news: [],
  sqlLektionen: [],
  kiLektionen: [],
  newsStand: ''
};

let progress = defaultProgress();
let settings = {};
let settingsDefaults = {};

// Hauptmenü. „unter“ nennt die Routen, bei denen der Menüpunkt markiert bleibt.
const ROUTES = [
  { path: 'dashboard', label: 'Heute', icon: '🏠', unter: [] },
  { path: 'sql', label: 'SQL', icon: '💻', unter: [] },
  { path: 'ki', label: 'KI', icon: '🤖', unter: ['lernplan', 'woche', 'podcast'] },
  { path: 'wiederholen', label: 'Wiederholen', icon: '🧠', unter: ['anki', 'quiz'] },
  { path: 'fortschritt', label: 'Fortschritt', icon: '📈', unter: ['wissensbaum', 'erfolge'] }
];

// Eine fehlende oder defekte Datei liefert null und legt nicht die ganze App lahm.
async function ladeJson(pfad) {
  try {
    const r = await fetch(pfad);
    if (!r.ok) throw new Error(`Status ${r.status}`);
    return await r.json();
  } catch (e) {
    console.warn(`${pfad} konnte nicht geladen werden:`, e.message);
    return null;
  }
}

async function loadData() {
  const namen = ['weeks', 'anki', 'quiz', 'knowledge', 'achievements', 'settings', 'tipps', 'news', 'sql-lektionen', 'ki-projekte'];
  const dateien = await Promise.all(namen.map(n => ladeJson(`data/${n}.json`)));
  if (dateien.every(d => d === null)) throw new Error('Keine Inhaltsdatei erreichbar');
  const [weeks, anki, quiz, knowledge, achievements, einstellungen, tipps, news, sql, ki] = dateien;
  const liste = (datei, feld) => (datei && Array.isArray(datei[feld])) ? datei[feld] : [];

  DATA.weeks = liste(weeks, 'weeks');
  DATA.decks = liste(anki, 'decks');
  DATA.quizzes = liste(quiz, 'quizzes');
  DATA.knowledgeBereiche = liste(knowledge, 'bereiche');
  DATA.knowledgeKnoten = liste(knowledge, 'knoten');
  DATA.achievements = liste(achievements, 'achievements');
  DATA.tipps = liste(tipps, 'tipps');
  DATA.news = liste(news, 'news');
  DATA.sqlLektionen = liste(sql, 'lektionen');
  DATA.kiLektionen = liste(ki, 'lektionen');
  DATA.newsStand = (news && news.stand) || '';

  settingsDefaults = einstellungen || {};
  settings = loadSettings(settingsDefaults);
  setzeFortschritt(loadProgress());
}

// Übernimmt einen Spielstand (Laden, Import, Reset) und ergänzt fehlende Wochen.
function setzeFortschritt(p) {
  progress = p;
  DATA.weeks.forEach(w => {
    if (!(w.nummer in progress.wocheStatus)) progress.wocheStatus[w.nummer] = w.status || 'offen';
  });
  saveProgress(progress);
}

// Text sicher in HTML einsetzen
function esc(wert) {
  return String(wert ?? '').replace(/[&<>"']/g, z => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[z]));
}

// ---------- Helper: Wochen/Decks/Quizze finden ----------
function getWeek(nummer) {
  return DATA.weeks.find(w => w.nummer === Number(nummer));
}
function getDeck(id) {
  return DATA.decks.find(d => d.id === id);
}
function getQuiz(id) {
  return DATA.quizzes.find(q => q.id === id);
}
function currentWeekNumber() {
  if (!DATA.weeks.length) return null;
  const offen = DATA.weeks.find(w => progress.wocheStatus[w.nummer] !== 'abgeschlossen');
  return offen ? offen.nummer : DATA.weeks[DATA.weeks.length - 1].nummer;
}

// ---------- Gamification ----------
function addXP(amount) {
  progress.xp += amount;
  registerAktivitaet();
  saveProgress(progress);
  checkAchievements();
}

// Punkte für einen Abschluss gibt es nur beim ersten Mal. Gelernt zählt trotzdem.
function addXPEinmal(schluessel, punkte) {
  const neu = !progress.xpVergeben[schluessel];
  if (neu) progress.xpVergeben[schluessel] = true;
  addXP(neu ? punkte : 0);
  return neu;
}

function registerAktivitaet() {
  const heute = todayISO();
  progress.aktivitaetsLog[heute] = true;
  if (progress.letzterAktivTag === heute) return;
  if (progress.letzterAktivTag) {
    const gestern = new Date();
    gestern.setDate(gestern.getDate() - 1);
    const gesternISO = `${gestern.getFullYear()}-${String(gestern.getMonth() + 1).padStart(2, '0')}-${String(gestern.getDate()).padStart(2, '0')}`;
    progress.streakTage = (progress.letzterAktivTag === gesternISO) ? progress.streakTage + 1 : 1;
  } else {
    progress.streakTage = 1;
  }
  progress.letzterAktivTag = heute;
}

// Fällig sind nur Karten, die schon einmal gelernt wurden. Neue Karten zählen extra.
function kartenStand() {
  return DATA.decks.map(deckStats).reduce(
    (s, d) => ({ faellig: s.faellig + d.faellig, neu: s.neu + d.neu }), { faellig: 0, neu: 0 });
}

function countKarten() {
  return Object.values(progress.ankiFortschritt).reduce((s, c) => s + (c.gelerntCount || 0), 0);
}
function countAufgaben() {
  let n = 0;
  Object.values(progress.erledigteBausteine).forEach(w => {
    Object.values(w).forEach(v => { if (v) n++; });
  });
  return n;
}
function countDecksEroeffnet() {
  const berührt = new Set();
  Object.keys(progress.ankiFortschritt).forEach(cardId => {
    const deck = DATA.decks.find(d => d.karten.some(k => k.id === cardId));
    if (deck) berührt.add(deck.id);
  });
  return berührt.size;
}
function countWochenAbgeschlossen() {
  return Object.values(progress.wocheStatus).filter(s => s === 'abgeschlossen').length;
}
function countQuizAbsolviert() {
  return Object.keys(progress.quizErgebnisse).length;
}

function checkAchievements() {
  const werte = {
    kartenGelernt: countKarten(),
    aufgabenErledigt: countAufgaben(),
    serieTage: progress.streakTage,
    wochenAbgeschlossen: countWochenAbgeschlossen(),
    decksEroeffnet: countDecksEroeffnet(),
    quizAbsolviert: countQuizAbsolviert()
  };
  let neu = [];
  DATA.achievements.forEach(a => {
    if (progress.unlockedAchievements.includes(a.id)) return;
    const wert = werte[a.bedingung.typ] || 0;
    if (wert >= a.bedingung.schwellenwert) {
      progress.unlockedAchievements.push(a.id);
      neu.push(a);
    }
  });
  if (neu.length) {
    saveProgress(progress);
    neu.forEach(a => showToast(`${a.icon} Erfolg freigeschaltet: ${a.titel}`));
  }
  return neu;
}

// ---------- Toast ----------
let toastTimer = null;
function showToast(text) {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = text;
  el.classList.add('toast--show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('toast--show'), 3200);
}

// ---------- Theme ----------
function applyTheme() {
  document.documentElement.setAttribute('data-theme', settings.darkMode ? 'dark' : 'light');
  document.documentElement.style.setProperty('--accent', settings.accentColor || '#E8A33D');
  document.documentElement.setAttribute('data-fontsize', settings.fontSize || 'normal');
}

// ---------- Maßlinie (Signature Progress Component) ----------
function masslinie(prozent, label) {
  const p = Math.max(0, Math.min(100, Math.round(prozent)));
  return `
    <div class="massline">
      <div class="massline__label">${label !== undefined ? label : p + ' %'}</div>
      <div class="massline__track">
        <span class="massline__tick massline__tick--start"></span>
        <div class="massline__fill" style="width:${p}%"></div>
        <span class="massline__tick massline__tick--end" style="left:${p}%"></span>
      </div>
    </div>`;
}

// ---------- Router ----------
function router() {
  podcastStopp(); // Vorlesen endet beim Verlassen der Folge
  const hash = location.hash.replace('#/', '') || 'dashboard';
  const [path, ...rest] = hash.split('/');
  if (path === 'coach') { location.replace('#/dashboard'); return; }

  renderNav(path);
  renderKopfleiste(path, rest[0]);
  const view = document.getElementById('view');
  view.innerHTML = '';
  view.classList.remove('view--enter');

  try {
    zeigeSeite(view, path, rest[0]);
  } catch (e) {
    console.error(e);
    view.innerHTML = `<div class="card card--sheet card--error">
      <h2>Diese Seite lässt sich gerade nicht anzeigen</h2>
      <p>Wahrscheinlich fehlt eine Inhaltsdatei. Die anderen Bereiche funktionieren weiter.</p>
    </div>`;
  }
  requestAnimationFrame(() => view.classList.add('view--enter'));
  window.scrollTo(0, 0);
}

function zeigeSeite(view, path, id) {
  switch (path) {
    case 'sql': renderSql(view, id); break;
    case 'ki': renderKi(view, id); break;
    case 'wiederholen': renderWiederholen(view); break;
    case 'lernplan': renderJahresplan(view); break;
    case 'woche': renderWochenansicht(view, id); break;
    case 'anki': renderAnkiUebersicht(view, id); break;
    case 'quiz': renderQuiz(view, id); break;
    case 'podcast': renderPodcastUebersicht(view, id); break;
    case 'fortschritt': renderFortschritt(view); break;
    case 'wissensbaum': renderWissensbaum(view); break;
    case 'erfolge': renderErfolge(view); break;
    case 'einstellungen': renderEinstellungen(view); break;
    default: renderDashboard(view);
  }
}

function hauptmenuPfad(path) {
  const treffer = ROUTES.find(r => r.path === path || r.unter.includes(path));
  return treffer ? treffer.path : (path === 'einstellungen' ? null : 'dashboard');
}

function renderNav(path) {
  const aktiv = hauptmenuPfad(path);
  const items = ROUTES.map(r => `
    <a href="#/${r.path}" class="nav__item ${aktiv === r.path ? 'nav__item--active' : ''}" ${aktiv === r.path ? 'aria-current="page"' : ''}>
      <span class="nav__icon" aria-hidden="true">${r.icon}</span>
      <span class="nav__label">${r.label}</span>
    </a>`).join('');
  document.getElementById('sidebar-nav').innerHTML = items;
  document.getElementById('tab-nav').innerHTML = items;
}

// Ziel des Zurück-Links: null auf den fünf Hauptseiten
function zurueckZiel(path, id) {
  if (path === 'einstellungen') return { path: 'dashboard', label: 'Heute' };
  if (path === 'podcast' && getWeek(id)) return { path: `woche/${Number(id)}`, label: `Woche ${Number(id)}` };
  const eltern = ROUTES.find(r => r.unter.includes(path) || (id && r.path === path && path !== 'dashboard'));
  return eltern ? { path: eltern.path, label: eltern.label } : null;
}

function renderKopfleiste(path, id) {
  const ziel = zurueckZiel(path, id);
  document.getElementById('zurueck').innerHTML = ziel
    ? `<a href="#/${ziel.path}" class="zurueck">← ${ziel.label}</a>` : '';
  const zahnrad = document.getElementById('zahnrad');
  if (path === 'einstellungen') zahnrad.setAttribute('aria-current', 'page');
  else zahnrad.removeAttribute('aria-current');
}

// ---------- Init ----------
async function init() {
  try {
    await loadData();
  } catch (e) {
    document.getElementById('view').innerHTML = `<div class="card card--sheet card--error">
      <h2>Daten konnten nicht geladen werden</h2>
      <p>Wenn du diese Seite lokal per Doppelklick geöffnet hast, blockiert der Browser das Nachladen der JSON-Dateien.
      Starte stattdessen einen kleinen lokalen Server oder öffne die Seite über GitHub Pages.</p>
      <p class="card__meta">Technischer Hinweis: ${esc(e.message)}</p>
    </div>`;
    console.error(e);
    return;
  }
  applyTheme();
  window.addEventListener('hashchange', router);
  router();
  registerServiceWorker();
  maybeShowStreakWarning();
}

function maybeShowStreakWarning() {
  if (!progress.letzterAktivTag) return;
  const heute = todayISO();
  if (progress.letzterAktivTag === heute) return;
  const gestern = new Date();
  gestern.setDate(gestern.getDate() - 1);
  const gesternISO = `${gestern.getFullYear()}-${String(gestern.getMonth() + 1).padStart(2, '0')}-${String(gestern.getDate()).padStart(2, '0')}`;
  if (progress.letzterAktivTag === gesternISO && progress.streakTage >= 3) {
    showToast(`🔥 Deine ${progress.streakTage}-Tage-Serie wartet auf dich – heute schon aktiv gewesen?`);
  }
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(err => console.warn('SW-Registrierung fehlgeschlagen', err));
  }
}

document.addEventListener('DOMContentLoaded', init);
