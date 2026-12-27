// dashboard.js — Startseite „Heute“. Jeder Block steht für sich: Fehlt eine
// Inhaltsdatei, zeigt nur dieser Block einen Hinweis.
const BAUSTEINE = [
  { key: 'theorie', label: 'Theorie' },
  { key: 'sql', label: 'SQL' },
  { key: 'familyflow', label: 'FamilyFlow' },
  { key: 'coachBjoern', label: 'Coach Björn' }
];

function renderDashboard(view) {
  const datum = new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  view.innerHTML = `
    <header class="page-head">
      <p class="page-head__eyebrow">HEUTE · ${datum}</p>
      <h1>Hallo Stefan.</h1>
    </header>
    <section id="block-weiter"></section>
    <section id="block-stand"></section>
    <section id="block-tipp"></section>
    <section id="block-news"></section>
    <section id="block-woche"></section>
  `;
  zeigeBlock('block-weiter', blockWeiter);
  zeigeBlock('block-stand', blockStand);
  zeigeBlock('block-tipp', blockTipp);
  zeigeBlock('block-news', blockNews);
  zeigeWochenblock();
  beobachteNews();
}

function zeigeBlock(id, bauen) {
  const el = document.getElementById(id);
  try {
    el.innerHTML = bauen();
  } catch (e) {
    console.warn(`${id} lässt sich nicht anzeigen:`, e.message);
    el.innerHTML = hinweisKarte('Hinweis', 'Dieser Bereich lässt sich gerade nicht anzeigen. Der Rest funktioniert weiter.');
  }
}

function hinweisKarte(titel, text) {
  return `<div class="card card--sheet"><p class="card__eyebrow">${titel}</p><p class="card__meta">${text}</p></div>`;
}

// ---------- 1. Weiter lernen ----------
function naechsterSchritt() {
  const lektion = (l) => l && { bereich: `SQL · Lektion ${esc(l.nummer)}`, titel: esc(l.titel), minuten: sqlMinuten(l), ziel: `#/sql/${esc(l.id)}` };
  const angefangen = sqlAngefangeneLektion();
  if (angefangen) return lektion(angefangen);

  const { faellig, neu } = kartenStand();
  if (faellig >= 15) {
    return { bereich: 'Wiederholen', titel: `${faellig} fällige Karten`, minuten: Math.ceil(faellig / 2), ziel: '#/wiederholen' };
  }

  const offen = (key) => DATA.weeks.find(w => !(progress.erledigteBausteine[w.nummer] || {})[key]);
  const schritt = (key, bereich, titel) => {
    const w = offen(key);
    return w && { bereich: `${bereich} · Woche ${w.nummer}`, titel: titel(w.bausteine[key]), minuten: w.bausteine[key].minuten, ziel: `#/woche/${w.nummer}` };
  };
  const sql = lektion(DATA.sqlLektionen.find(l => !sqlLektionFertig(l)));
  const kiOffen = DATA.kiLektionen.find(l => !kiStand(l.id).fertig);
  const ki = kiOffen && { bereich: `KI · Lektion ${esc(kiOffen.nummer)}`, titel: esc(kiOffen.titel), minuten: esc(kiOffen.dauerMin), ziel: `#/ki/${esc(kiOffen.id)}` };
  // Im Wechsel: Der Bereich mit weniger fertigen Lektionen ist dran, bei Gleichstand SQL.
  // Sind alle Lektionen fertig, geht es mit den Bootcamp-Wochen weiter.
  const sqlZuerst = DATA.sqlLektionen.filter(sqlLektionFertig).length <= kiFertig();
  const lernen = (sqlZuerst ? (sql || ki) : (ki || sql)) || schritt('theorie', 'KI', b => b.themen.join(', '));
  if (lernen) return lernen;

  const projekt = schritt('sql', 'SQL', b => b.thema) || schritt('familyflow', 'FamilyFlow', b => b.thema) || schritt('coachBjoern', 'Coach Björn', b => b.thema);
  if (projekt) return projekt;
  if (faellig + neu > 0) {
    return { bereich: 'Wiederholen', titel: `${faellig + neu} Karten warten`, minuten: Math.ceil((faellig + neu) / 2), ziel: '#/wiederholen' };
  }
  return null;
}

function blockWeiter() {
  const s = naechsterSchritt();
  if (!s) {
    return DATA.weeks.length
      ? hinweisKarte('Weiter lernen', 'Alles erledigt. Morgen gibt es wieder Karten zum Wiederholen.')
      : hinweisKarte('Weiter lernen', 'Der nächste Lernschritt ist gerade nicht verfügbar. Schau später noch einmal vorbei.');
  }
  return `
    <div class="card card--sheet card--weiter">
      <p class="card__eyebrow">${s.bereich}</p>
      <h2>${s.titel}</h2>
      <p class="card__meta">Dauert etwa ${s.minuten} Minuten</p>
      <a href="${s.ziel}" class="btn btn--accent btn--gross">Weiter lernen →</a>
    </div>`;
}

// ---------- 2. Stand ----------
function blockStand() {
  const { faellig, neu } = kartenStand();
  const kiGesamt = DATA.kiLektionen.length, ki = kiFertig();
  const aufgaben = sqlAufgaben();
  const sql = sqlGeloest(aufgaben);
  const kachel = (titel, inhalt) => `<div class="card card--sheet"><p class="card__eyebrow">${titel}</p>${inhalt}</div>`;
  const zahl = (n, einheit) => `<p class="stat-number">${n} <span>${einheit}</span></p>`;
  return `
    <div class="grid grid--stand">
      ${kachel('Lernserie', zahl(progress.streakTage, progress.streakTage === 1 ? 'Tag' : 'Tage'))}
      ${kachel('Karten', zahl(faellig, 'fällig') + `<p class="card__meta">${neu} neu</p>`)}
      ${kachel('SQL', masslinie(aufgaben.length ? sql / aufgaben.length * 100 : 0, `${sql}/${aufgaben.length} Aufgaben`))}
      ${kachel('KI', masslinie(kiGesamt ? ki / kiGesamt * 100 : 0, `${ki}/${kiGesamt} Lektionen`))}
    </div>`;
}

// ---------- 3. Tipp des Tages ----------
function tagesNummer(d = new Date()) {
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
}

function blockTipp() {
  if (!DATA.tipps.length) return hinweisKarte('Tipp des Tages', 'Heute gibt es keinen Tipp.');
  const tipp = DATA.tipps[tagesNummer() % DATA.tipps.length];
  return `
    <div class="card card--sheet">
      <p class="card__eyebrow">Tipp des Tages · ${esc(tipp.bereich)}</p>
      <p class="tipp">${esc(tipp.text)}</p>
    </div>`;
}

// ---------- 4. Neuigkeiten ----------
function isoTag(iso) {
  const t = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return t ? { nummer: Date.UTC(t[1], t[2] - 1, t[3]) / 86400000, text: `${t[3]}.${t[2]}.${t[1]}` } : null;
}

function sichererLink(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' ? u.href : null;
  } catch (e) { return null; }
}

function newsEintrag(n) {
  const tag = isoTag(n.datum);
  const link = sichererLink(n.url);
  const quelle = esc(n.quelle || 'Quelle');
  const neu = !progress.newsGesehen.includes(n.id);
  return `
    <article class="news" ${neu ? `data-news="${esc(n.id)}"` : ''}>
      <p class="card__meta">${neu ? '<span class="marke">Neu</span> ' : ''}${tag ? tag.text : ''}</p>
      <h3>${esc(n.titel)}</h3>
      <p>${esc(n.text)}</p>
      ${n.fuerMich ? `<p class="news__fuer-mich"><strong>Für dich:</strong> ${esc(n.fuerMich)}</p>` : ''}
      ${link ? `<a href="${esc(link)}" target="_blank" rel="noopener" class="link-more">${quelle} ↗</a>` : `<p class="card__meta">${n.quelle ? quelle : ''}</p>`}
    </article>`;
}

function blockNews() {
  const news = DATA.news.filter(n => n && n.id && n.titel)
    .sort((a, b) => String(b.datum || '').localeCompare(String(a.datum || '')));
  if (!news.length) return hinweisKarte('Neuigkeiten', 'Noch keine Neuigkeiten da. Sie erscheinen hier, sobald es welche gibt.');

  const stand = isoTag(DATA.newsStand);
  const veraltet = stand && tagesNummer() - stand.nummer > 14;
  const rest = news.slice(3);
  return `
    <div class="card card--sheet">
      <p class="card__eyebrow">Neuigkeiten</p>
      ${stand ? `<p class="card__meta ${veraltet ? 'veraltet' : ''}">Stand: ${stand.text}${veraltet ? ' · ⚠ veraltet' : ''}</p>` : ''}
      ${news.slice(0, 3).map(newsEintrag).join('')}
      ${rest.length ? `<details class="aufklappen"><summary>${rest.length} weitere anzeigen</summary>${rest.map(newsEintrag).join('')}</details>` : ''}
    </div>`;
}

// Angesehen ist eine Meldung, sobald sie auf dem Bildschirm war. Die Markierung
// verschwindet erst beim nächsten Öffnen der Seite.
function beobachteNews() {
  const neue = document.querySelectorAll('[data-news]');
  if (!neue.length || !('IntersectionObserver' in window)) return;
  const beobachter = new IntersectionObserver((eintraege) => {
    eintraege.filter(e => e.isIntersecting).forEach(e => {
      const id = e.target.dataset.news;
      if (!progress.newsGesehen.includes(id)) progress.newsGesehen.push(id);
      beobachter.unobserve(e.target);
      saveProgress(progress);
    });
  }, { threshold: 0.5 });
  neue.forEach(el => beobachter.observe(el));
}

// ---------- 5. Diese Woche ----------
function blockWoche() {
  const wNr = currentWeekNumber();
  if (wNr === null) return hinweisKarte('Diese Woche', 'Die Wochenübersicht ist gerade nicht verfügbar.');
  const woche = getWeek(wNr);
  const erledigt = progress.erledigteBausteine[wNr] || {};
  const anzahl = BAUSTEINE.filter(b => erledigt[b.key]).length;
  return `
    <div class="card card--sheet">
      <p class="card__eyebrow">Diese Woche · Woche ${wNr} von ${DATA.weeks.length}</p>
      <h2>${woche.titel}</h2>
      <ul class="tasklist">
        ${BAUSTEINE.map(b => {
          const inhalt = woche.bausteine[b.key];
          return `
          <li class="tasklist__item ${erledigt[b.key] ? 'tasklist__item--done' : ''}">
            <label>
              <input type="checkbox" data-baustein="${b.key}" data-woche="${wNr}" ${erledigt[b.key] ? 'checked' : ''}/>
              <span>${b.label} · ${inhalt.thema || inhalt.themen.join(', ')}</span>
            </label>
            <span class="tasklist__minuten">${inhalt.minuten} Min.</span>
          </li>`;
        }).join('')}
      </ul>
      ${masslinie((anzahl / 4) * 100, `${anzahl}/4 Bausteine`)}
      <a href="#/woche/${wNr}" class="btn">Zur Woche ${wNr} →</a>
    </div>`;
}

function zeigeWochenblock() {
  zeigeBlock('block-woche', blockWoche);
  document.querySelectorAll('#block-woche input[data-baustein]').forEach(cb => {
    cb.addEventListener('change', () => {
      const { woche, baustein } = cb.dataset;
      toggleBaustein(woche, baustein, cb.checked);
      zeigeBlock('block-weiter', blockWeiter);
      zeigeBlock('block-stand', blockStand);
      zeigeWochenblock();
      const wieder = document.querySelector(`#block-woche input[data-baustein="${baustein}"]`);
      if (wieder) wieder.focus({ preventScroll: true });
    });
  });
}

function toggleBaustein(wocheNr, key, checked) {
  if (!progress.erledigteBausteine[wocheNr]) progress.erledigteBausteine[wocheNr] = {};
  progress.erledigteBausteine[wocheNr][key] = checked;
  if (checked) addXPEinmal(`baustein:${wocheNr}:${key}`, 10);
  else { registerAktivitaet(); saveProgress(progress); }
  autoAbschliessenWennFertig(wocheNr);
}

function autoAbschliessenWennFertig(wocheNr) {
  const b = progress.erledigteBausteine[wocheNr] || {};
  const alle = BAUSTEINE.every(x => b[x.key]);
  if (alle && progress.wocheStatus[wocheNr] !== 'abgeschlossen') {
    progress.wocheStatus[wocheNr] = 'abgeschlossen';
    addXPEinmal(`woche:${wocheNr}`, 50);
    showToast(`✅ Woche ${wocheNr} abgeschlossen – gut gemacht!`);
  } else if (Object.values(b).some(Boolean) && progress.wocheStatus[wocheNr] === 'offen') {
    progress.wocheStatus[wocheNr] = 'inArbeit';
    saveProgress(progress);
  }
}
