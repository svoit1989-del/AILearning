// einstellungen.js — Einstellungen: Theme, Erinnerungen, Export/Import/Reset
const ACCENT_OPTIONEN = [
  { name: 'Bernstein', wert: '#E8A33D' },
  { name: 'Petrol', wert: '#4FD1C5' },
  { name: 'Koralle', wert: '#E86A5C' },
  { name: 'Stahlblau', wert: '#7C93C7' }
];

function renderEinstellungen(view) {
  view.innerHTML = `
    <header class="page-head">
      <p class="page-head__eyebrow">EINSTELLUNGEN</p>
      <h1>Einstellungen</h1>
    </header>

    <section class="card card--sheet">
      <p class="card__eyebrow">Darstellung</p>
      <label class="settings-row">
        <span>Dunkelmodus</span>
        <input type="checkbox" id="chk-darkmode" ${settings.darkMode ? 'checked' : ''}/>
      </label>
      <div class="settings-row">
        <span>Akzentfarbe</span>
        <div class="swatches">
          ${ACCENT_OPTIONEN.map(o => `<button type="button" class="swatch ${settings.accentColor === o.wert ? 'swatch--active' : ''}" style="background:${o.wert}" data-farbe="${o.wert}" title="${o.name}"></button>`).join('')}
        </div>
      </div>
      <label class="settings-row">
        <span>Schriftgröße</span>
        <select id="sel-fontsize">
          <option value="normal" ${settings.fontSize === 'normal' ? 'selected' : ''}>Normal</option>
          <option value="gross" ${settings.fontSize === 'gross' ? 'selected' : ''}>Groß</option>
        </select>
      </label>
    </section>

    <section class="card card--sheet">
      <p class="card__eyebrow">Erinnerungen</p>
      <p class="card__meta">Benachrichtigungen funktionieren nur, während die App geöffnet ist (kein Server im Hintergrund) – gut geeignet als sanfte Erinnerung beim Öffnen.</p>
      <label class="settings-row"><span>Neue Woche verfügbar</span><input type="checkbox" id="chk-neuewoche" ${settings.erinnerungen.neueWoche ? 'checked' : ''}/></label>
      <label class="settings-row"><span>Neue Karten fällig</span><input type="checkbox" id="chk-neuekarten" ${settings.erinnerungen.neueKarten ? 'checked' : ''}/></label>
      <label class="settings-row"><span>Serie retten</span><input type="checkbox" id="chk-serie" ${settings.erinnerungen.serieRetten ? 'checked' : ''}/></label>
      <label class="settings-row"><span>Wochenabschluss</span><input type="checkbox" id="chk-abschluss" ${settings.erinnerungen.wochenabschluss ? 'checked' : ''}/></label>
      <button class="btn btn--accent" id="btn-notif-permission">Benachrichtigungen erlauben</button>
    </section>

    <section class="card card--sheet">
      <p class="card__eyebrow">Daten</p>
      <div class="settings-actions">
        <button class="btn" id="btn-export">Fortschritt exportieren</button>
        <label class="btn" for="input-import">Fortschritt importieren</label>
        <input type="file" id="input-import" accept="application/json" style="display:none" />
        <button class="btn btn--danger" id="btn-reset">Zurücksetzen</button>
      </div>
    </section>
  `;

  document.getElementById('chk-darkmode').addEventListener('change', (e) => {
    settings.darkMode = e.target.checked;
    saveSettings(settings);
    applyTheme();
  });
  view.querySelectorAll('.swatch').forEach(sw => {
    sw.addEventListener('click', () => {
      settings.accentColor = sw.dataset.farbe;
      saveSettings(settings);
      applyTheme();
      renderEinstellungen(view);
    });
  });
  document.getElementById('sel-fontsize').addEventListener('change', (e) => {
    settings.fontSize = e.target.value;
    saveSettings(settings);
    applyTheme();
  });
  ['neuewoche', 'neuekarten', 'serie', 'abschluss'].forEach((key, i) => {
    const feldNamen = ['neueWoche', 'neueKarten', 'serieRetten', 'wochenabschluss'];
    document.getElementById(`chk-${key}`).addEventListener('change', (e) => {
      settings.erinnerungen[feldNamen[i]] = e.target.checked;
      saveSettings(settings);
    });
  });
  document.getElementById('btn-notif-permission').addEventListener('click', async () => {
    const status = await requestNotificationPermission();
    showToast(status === 'granted' ? '🔔 Benachrichtigungen aktiviert' : 'Benachrichtigungen nicht erlaubt');
  });

  document.getElementById('btn-export').addEventListener('click', () => {
    const daten = { progress, settings, exportiertAm: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(daten, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ai-learning-coach-fortschritt-${todayISO()}.json`;
    a.click();
  });
  document.getElementById('input-import').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const daten = JSON.parse(reader.result);
        if (!daten.progress && !daten.settings) throw new Error('kein Spielstand');
        if (daten.progress) setzeFortschritt(mitStandardwerten(daten.progress));
        if (daten.settings) { settings = einstellungenMitStandardwerten(daten.settings, settingsDefaults); saveSettings(settings); }
        applyTheme();
        showToast('✓ Fortschritt importiert');
        router();
      } catch (err) {
        showToast('✗ Die Datei enthält keinen lesbaren Spielstand');
      }
    };
    reader.readAsText(file);
  });
  document.getElementById('btn-reset').addEventListener('click', () => {
    if (!confirm('Wirklich den gesamten Fortschritt zurücksetzen? Das kann nicht rückgängig gemacht werden.')) return;
    setzeFortschritt(mitStandardwerten(null));
    showToast('Fortschritt zurückgesetzt');
    location.hash = '#/dashboard';
    router();
  });
}
