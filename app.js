// app.js — Datenhaltung, Router, Navigation, Gamification-Engine
const DATA = {
  weeks: [],
  decks: [],
  quizzes: [],
  achievements: [],
  knowledgeBereiche: [],
  knowledgeKnoten: [],
  coachZitate: []
};

let progress = defaultProgress();
let settings = {};

const ROUTES = [
  { path: 'dashboard', label: 'Dashboard', icon: '🏠' },
  { path: 'lernplan', label: 'Lernplan', icon: '📅' },
  { path: 'anki', label: 'Anki', icon: '🧠' },
  { path: 'quiz', label: 'Übungen', icon: '💻' },
  { path: 'podcast', label: 'Podcast', icon: '🎧' },
  { path: 'fortschritt', label: 'Fortschritt', icon: '📈' },
  { path: 'wissensbaum', label: 'Wissensbaum', icon: '🌳' },
  { path: 'erfolge', label: 'Erfolge', icon: '🏆' },
  { path: 'coach', label: 'Coach', icon: '🤖' },
  { path: 'einstellungen', label: 'Einstellungen', icon: '⚙' }
];

async function loadData() {
  const [weeks, anki, quiz, coach, knowledge, achievements, settingsDefaults] = await Promise.all([
    fetch('data/weeks.json').then(r => r.json()),
    fetch('data/anki.json').then(r => r.json()),
    fetch('data/quiz.json').then(r => r.json()),
    fetch('data/coach.json').then(r => r.json()),
    fetch('data/knowledge.json').then(r => r.json()),
    fetch('data/achievements.json').then(r => r.json()),
    fetch('data/settings.json').then(r => r.json())
  ]);
  DATA.weeks = weeks.weeks;
  DATA.decks = anki.decks;
  DATA.quizzes = quiz.quizzes;
  DATA.coachZitate = coach.zitate;
  DATA.knowledgeBereiche = knowledge.bereiche;
  DATA.knowledgeKnoten = knowledge.knoten;
  DATA.achievements = achievements.achievements;

  settings = loadSettings(settingsDefaults);
  progress = loadProgress();

  // Wochen-Status aus Progress übernehmen (falls schon gespeichert), sonst Default aus JSON
  DATA.weeks.forEach(w => {
    if (!(w.nummer in progress.wocheStatus)) {
      progress.wocheStatus[w.nummer] = w.status || 'offen';
    }
  });
  saveProgress(progress);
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
  const hash = location.hash.replace('#/', '') || 'dashboard';
  const [path, ...rest] = hash.split('/');
  renderNav(path);
  const view = document.getElementById('view');
  view.innerHTML = '';
  view.classList.remove('view--enter');

  switch (path) {
    case 'dashboard': renderDashboard(view); break;
    case 'lernplan': renderJahresplan(view); break;
    case 'woche': renderWochenansicht(view, rest[0]); break;
    case 'anki': renderAnkiUebersicht(view, rest[0]); break;
    case 'quiz': renderQuiz(view, rest[0]); break;
    case 'podcast': renderPodcastUebersicht(view, rest[0]); break;
    case 'fortschritt': renderFortschritt(view); break;
    case 'wissensbaum': renderWissensbaum(view); break;
    case 'erfolge': renderErfolge(view); break;
    case 'coach': renderCoach(view); break;
    case 'einstellungen': renderEinstellungen(view); break;
    default: renderDashboard(view);
  }
  requestAnimationFrame(() => view.classList.add('view--enter'));
  window.scrollTo(0, 0);
}

function renderNav(activePath) {
  const items = ROUTES.map(r => `
    <a href="#/${r.path}" class="nav__item ${activePath === r.path ? 'nav__item--active' : ''}">
      <span class="nav__icon">${r.icon}</span>
      <span class="nav__label">${r.label}</span>
    </a>`).join('');
  document.getElementById('sidebar-nav').innerHTML = items;
  document.getElementById('tab-nav').innerHTML = items;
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
      <p class="card__meta">Technischer Hinweis: ${e.message}</p>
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
