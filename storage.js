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
    aktivitaetsLog: {}      // { "2026-07-04": true } — für Fortschritt/Heatmap
  };
}

function loadProgress() {
  return Storage.get(PROGRESS_KEY, defaultProgress()) || defaultProgress();
}

function saveProgress(p) {
  Storage.set(PROGRESS_KEY, p);
}

function loadSettings(defaults) {
  return Storage.get(SETTINGS_KEY, defaults) || defaults;
}

function saveSettings(s) {
  Storage.set(SETTINGS_KEY, s);
}
