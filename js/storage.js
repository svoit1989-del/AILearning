// storage.js — dünner Wrapper um localStorage mit JSON-(De)Serialisierung
const Storage = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (e) {
      console.warn('Storage.get Fehler für', key, e);
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.warn('Storage.set Fehler für', key, e);
      return false;
    }
  },
  remove(key) {
    localStorage.removeItem(key);
  }
};

const PROGRESS_KEY = 'alc_progress_v1';
const SETTINGS_KEY = 'alc_settings_v1';

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function defaultProgress() {
  return {
    xp: 0,
    streakTage: 0,
    letzterAktivTag: null,
    wocheStatus: {},        // { "1": "offen" | "inArbeit" | "abgeschlossen" }
    erledigteBausteine: {}, // { "1": { theorie:true, sql:false, familyflow:false, coachBjoern:false } }
    reflexionen: {},        // { "1": "freier Text" }
    ankiFortschritt: {},    // { cardId: { interval, ease, due, reps, gelerntCount } }
    quizErgebnisse: {},     // { quizId: { richtig, gesamt, datum } }
    podcastGehoert: {},     // { "1": true }
    wissenGelernt: [],      // [ "sql-select", ... ]
    unlockedAchievements: [],
    aktivitaetsLog: {},     // { "2026-07-04": true } — für Fortschritt/Heatmap
    sql: {},                // { "1-1": { geloest, mitLoesung, versuch, datum } }
    kiLektionen: {},        // { "ki-1": { fertig, richtig, notiz } }
    newsGesehen: [],        // IDs angesehener Neuigkeiten
    xpVergeben: {}          // { "baustein:1:sql": true } verhindert doppelte Punkte
  };
}

// Gemeinsame Grundlage für Laden, Import und Reset: fehlende oder
// unbrauchbare Felder bekommen den Standardwert, alles andere bleibt.
function mitStandardwerten(p) {
  const alt = p && typeof p === 'object' && !Array.isArray(p) ? p : {};
  const standard = defaultProgress();
  const neu = { ...standard, ...alt };
  Object.keys(standard).forEach(feld => {
    if (standard[feld] === null) return;
    const passt = typeof neu[feld] === typeof standard[feld] && neu[feld] !== null
      && Array.isArray(neu[feld]) === Array.isArray(standard[feld]);
    if (!passt) neu[feld] = standard[feld];
  });
  if (!('xpVergeben' in alt)) merkeAlteAbschluesse(neu);
  return neu;
}

// Einmalig bei Spielständen von vor dem Umbau: Was schon erledigt ist, gilt als
// belohnt. Die Punkte selbst bleiben unverändert.
function merkeAlteAbschluesse(p) {
  const merke = (schluessel) => { p.xpVergeben[schluessel] = true; };
  Object.entries(p.erledigteBausteine).forEach(([woche, bausteine]) => {
    Object.entries(bausteine || {}).forEach(([key, erledigt]) => { if (erledigt) merke(`baustein:${woche}:${key}`); });
  });
  Object.entries(p.wocheStatus).forEach(([woche, status]) => { if (status === 'abgeschlossen') merke(`woche:${woche}`); });
  Object.entries(p.podcastGehoert).forEach(([woche, gehoert]) => { if (gehoert) merke(`podcast:${woche}`); });
  Object.entries(p.reflexionen).forEach(([woche, text]) => { if (text) merke(`reflexion:${woche}`); });
  Object.keys(p.quizErgebnisse).forEach(id => merke(`quiz:${id}`));
  p.wissenGelernt.forEach(id => merke(`wissen:${id}`));
}

function loadProgress() {
  return mitStandardwerten(Storage.get(PROGRESS_KEY));
}

function saveProgress(p) {
  Storage.set(PROGRESS_KEY, p);
}

function einstellungenMitStandardwerten(s, defaults) {
  const basis = { darkMode: true, accentColor: '#E8A33D', fontSize: 'normal', ...(defaults || {}) };
  const alt = s && typeof s === 'object' ? s : {};
  return { ...basis, ...alt, erinnerungen: { ...(basis.erinnerungen || {}), ...(alt.erinnerungen || {}) } };
}

function loadSettings(defaults) {
  return einstellungenMitStandardwerten(Storage.get(SETTINGS_KEY), defaults);
}

function saveSettings(s) {
  Storage.set(SETTINGS_KEY, s);
}
