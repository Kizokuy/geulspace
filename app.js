(function () {
  const DRAFT_KEY = 'geulspace_drafts_v1';
  const DRAFT_META_KEY = 'geulspace_draft_meta_v1';
  const DELETED_TASKS_KEY = 'geulspace_deleted_tasks_v1';
  const HISTORY_KEY = 'geulspace_history_v1';
  const THEME_KEY = 'geulspace_theme_v1';

  // Crisp linear SVG icons matching GeulSpace editorial aesthetic
  const ICONS = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    xCircle: '<circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    info: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
    clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    sparkles: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z"/><path d="M19 3v4"/><path d="M21 5h-4"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    lightbulb: '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.4 1 1.1 1 1.8V17h6v-.5c0-.7.4-1.4 1-1.8A7 7 0 0 0 12 2z"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/>',
    shuffle: '<polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>',
    volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z"/>'
  };
  function ico(name, cls = '') {
    const body = ICONS[name] || '';
    return `<svg class="ico${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
  }

  // Lightweight natural Korean TTS (browser SpeechSynthesis, per-device voice selector)
  const TTS_KEY = 'geulspace_tts_v1';
  let _activeTtsBtn = null;
  let _koVoiceCache = null;
  function loadTtsPrefs() {
    try { return JSON.parse(localStorage.getItem(TTS_KEY) || '{}') || {}; } catch { return {}; }
  }
  function saveTtsPrefs(prefs) {
    try { localStorage.setItem(TTS_KEY, JSON.stringify(prefs)); } catch {}
  }
  function getKoreanVoices() {
    if (!('speechSynthesis' in window)) return [];
    const voices = window.speechSynthesis.getVoices() || [];
    const ko = voices.filter((v) => /^ko([_-]|$)/i.test(v.lang || ''));
    const score = (v) => {
      const n = (v.name || '').toLowerCase();
      let s = 0;
      if (/^ko-kr$/i.test(v.lang || '')) s += 10;
      if (/premium|enhanced|natural|siri|neural/.test(n)) s += 30;
      if (/yuna|sora|sunhi|injoon|google 한국의|heami/.test(n)) s += 20;
      if (v.localService) s += 5;
      return s;
    };
    return [...ko].sort((a, b) => score(b) - score(a));
  }
  function pickKoreanVoice() {
    const ko = getKoreanVoices();
    if (!ko.length) return null;
    const prefs = loadTtsPrefs();
    if (prefs.voiceURI) {
      const chosen = ko.find((v) => v.voiceURI === prefs.voiceURI || v.name === prefs.voiceURI);
      if (chosen) return chosen;
    }
    return ko[0];
  }
  function populateTtsControls() {
    const sel = document.getElementById('ttsVoiceSelect');
    const rateEl = document.getElementById('ttsRateRange');
    const rateLbl = document.getElementById('ttsRateLabel');
    const prefs = loadTtsPrefs();
    const rate = typeof prefs.rate === 'number' ? prefs.rate : 0.92;
    if (rateEl) rateEl.value = String(rate);
    if (rateLbl) rateLbl.textContent = `${rate.toFixed(2)}×`;
    if (!sel) return;
    const ko = getKoreanVoices();
    const current = prefs.voiceURI || '';
    sel.innerHTML = `<option value="">Авто (лучший доступный)</option>`
      + ko.map((v) => `<option value="${escapeHtml(v.voiceURI || v.name)}">${escapeHtml(v.name)} (${escapeHtml(v.lang)})</option>`).join('');
    sel.value = current;
  }
  function speakKorean(text, btn) {
    const clean = String(text || '').replace(/[\(\)（）\[\]]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!clean) return;
    if (!('speechSynthesis' in window)) {
      showToast('Озвучка не поддерживается этим браузером');
      return;
    }
    const wasSame = _activeTtsBtn === btn && window.speechSynthesis.speaking;
    window.speechSynthesis.cancel();
    if (_activeTtsBtn) { _activeTtsBtn.classList.remove('speaking'); _activeTtsBtn = null; }
    if (wasSame) return;

    const prefs = loadTtsPrefs();
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = 'ko-KR';
    utter.rate = typeof prefs.rate === 'number' ? prefs.rate : 0.92;
    utter.pitch = 1.0;
    const voice = pickKoreanVoice();
    if (voice) { utter.voice = voice; _koVoiceCache = voice; }
    if (btn) {
      btn.classList.add('speaking');
      _activeTtsBtn = btn;
      utter.onend = () => { if (_activeTtsBtn === btn) { btn.classList.remove('speaking'); _activeTtsBtn = null; } };
      utter.onerror = () => { if (_activeTtsBtn === btn) { btn.classList.remove('speaking'); _activeTtsBtn = null; } };
    }
    window.speechSynthesis.speak(utter);
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.addEventListener?.('voiceschanged', () => {
      _koVoiceCache = pickKoreanVoice();
      populateTtsControls();
    });
  }

  const baseTasks = window.GEUL_TASKS || [];
  const handbook = window.GEUL_HANDBOOK || {};
  const grammarList = window.GEUL_GRAMMAR || [];
  const hanjaSeed = window.GeulDictDB
    ? window.GeulDictDB.getCuratedRoots()
    : (window.GEUL_HANJA_SEED || []);

  function getAllTasks() {
    const custom = window.GeulGenerator ? window.GeulGenerator.loadCustomTasks() : [];
    return [...custom, ...baseTasks];
  }

  let state = {
    view: 'home',
    filter: 'all',
    activeTaskId: baseTasks[4]?.id || baseTasks[0]?.id, // Start nicely on Q53-1
    showWongoji: true,
    grammarCategory: 'all',
    grammarPage: 1,
    hanjaPage: 1,
    hanjaGrade: 'curated',
    hanjaDbPage: 1,
    hanjaDbHits: [],
    selectedHanja: hanjaSeed[0]?.hanja || null,
    timerSec: 0,
    timerId: null,
    drafts: loadJson(DRAFT_KEY, {}),
    draftMeta: loadJson(DRAFT_META_KEY, {}),
    deletedCustomIds: loadJson(DELETED_TASKS_KEY, []),
    history: loadJson(HISTORY_KEY, {}),
    historyIndex: {},
    lastOffline: {},
    lastAI: {}
  };

  function loadJson(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || 'null') || fallback; } catch { return fallback; }
  }
  function buildCloudDraftPayload() {
    const payload = { ...state.drafts, __meta: state.draftMeta, __deleted: state.deletedCustomIds };
    if (window.GeulSRS) {
      payload.__srs = window.GeulSRS.loadMap();
    }
    try {
      const rawTr = JSON.parse(localStorage.getItem('geulspace_trainer_v1') || 'null');
      if (rawTr && typeof rawTr === 'object') {
        payload.__trainer = {
          level: rawTr.level || 'all',
          counts: rawTr.counts || null,
          inc: rawTr.inc || { g: true, h: true, r: true, w: true },
          lesson: rawTr.lesson || null,
          completedCount: rawTr.completedCount || 0,
          history: Array.isArray(rawTr.history) ? rawTr.history.slice(0, 20) : [],
          updatedAt: rawTr.updatedAt || new Date().toISOString()
        };
      }
    } catch {}
    try {
      const rawKn = JSON.parse(localStorage.getItem('geulspace_known_v1') || 'null');
      if (rawKn && typeof rawKn === 'object') {
        payload.__known = {
          g: Array.isArray(rawKn.g) ? rawKn.g : [],
          d: Array.isArray(rawKn.d) ? rawKn.d : [],
          updatedAt: rawKn.updatedAt || new Date().toISOString()
        };
      }
    } catch {}
    if (window.GeulAI) {
      const ai = window.GeulAI.getSettings();
      if (ai.syncEnabled !== false) {
        payload.__ai = {
          provider: ai.provider,
          model: ai.model,
          endpoint: ai.endpoint,
          apiKey: ai.apiKey,
          syncEnabled: true,
          updatedAt: ai.updatedAt || new Date().toISOString()
        };
      }
    }
    return payload;
  }

  function pushCloudNow() {
    if (!window.GeulAuth) return;
    window.GeulAuth.schedulePush({
      drafts: buildCloudDraftPayload(),
      history: state.history,
      customTasks: window.GeulGenerator ? window.GeulGenerator.loadCustomTasks() : []
    });
  }

  function saveJson(key, val) {
    localStorage.setItem(key, JSON.stringify(val));
    if (window.GeulAuth && (key === DRAFT_KEY || key === HISTORY_KEY || key === DRAFT_META_KEY || key === DELETED_TASKS_KEY)) {
      pushCloudNow();
    }
  }

  function touchDraft(taskId, value) {
    state.drafts[taskId] = value;
    state.draftMeta[taskId] = new Date().toISOString();
    localStorage.setItem(DRAFT_META_KEY, JSON.stringify(state.draftMeta));
    saveJson(DRAFT_KEY, state.drafts);
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove('show'), 2600);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Theme
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = saved ? saved === 'dark' : prefersDark;
    document.body.classList.toggle('dark', isDark);
    document.getElementById('themeToggle').innerHTML = isDark ? ico('sun') : ico('moon');
  }
  function toggleTheme() {
    const isDark = !document.body.classList.contains('dark');
    document.body.classList.toggle('dark', isDark);
    localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    document.getElementById('themeToggle').innerHTML = isDark ? ico('sun') : ico('moon');
  }

  // Navigation
  // Subtle self-expiring "What's New" indicator system (zero DB load, 1 global switch)
  const WHATS_NEW = {
    enabled: true,   // Set to false to hide all indicators across the entire site
    ttlDays: 14,     // Indicators vanish automatically after 14 days
    newGrammarUpdatedAt: '2026-12-30-c',
    newGrammarIds: [
      'g-boda-2','g-e-bulman','g-e-yeolju','g-e-gachuda','g-e-mijeon',
      'g-e-jeong-ri','g-e-yeongi','g-e-jeonse','g-e-mideum','g-e-daeche',
      'g-e-sujeong','g-e-jeong-seok','g-e-bujin','g-e-chuljeon','g-e-jiwon',
      'g-e-jeonseol','g-e-jisaek','g-e-choem','g-e-gwada','g-e-jeong-geuk',
      'g-e-chudo','g-e-daehan-sa','g-e-jihyang','g-e-pilyeon','g-e-deol-g',
      'g-e-banjeon','g-e-jeolban-u','g-e-gyeolbu','g-e-yeoljeong','g-e-gajang-d',
      'g-e-hwakdae','g-e-hwagin','g-e-gidaed','g-e-jipjung','g-e-pyeong',
      'g-e-jeong-geol','g-e-chujeong','g-e-balpy','g-e-yeomno','g-e-jeong-geum-2',
      'g-e-gyuha','g-e-bunsan','g-e-sengsang','g-e-chuljeon-2','g-e-jeong-ga',
      'g-e-boch','g-e-geunjeol-s','g-e-sams','g-e-gajang-j','g-e-chujeong-2'
    ],
    items: [
      {
        key: 'trainer-v1',
        updatedAt: '2026-12-30',
        selectors: ['.nav-btn[data-view="trainer"]', '.tab-btn[data-view="trainer"]'],
        dismissViews: ['trainer']
      },
      {
        key: 'reading-18',
        updatedAt: '2026-12-30',
        selectors: ['.nav-btn[data-view="topik"]', '.tab-btn[data-view="topik"]', '[data-goto="reading"]'],
        dismissViews: ['reading']
      },
      {
        key: 'grammar-300',
        updatedAt: '2026-12-30',
        selectors: ['.nav-btn[data-view="handbook"]', '.tab-btn[data-view="handbook"]', '[data-goto="grammar"]'],
        dismissViews: ['grammar']
      },
      {
        key: 'profile-access-edit',
        updatedAt: '2026-12-30',
        selectors: ['#openAuthModal'],
        dismissViews: ['profile']
      },
      {
        key: 'dictionaries-50',
        updatedAt: '2026-12-30',
        selectors: ['.nav-btn[data-view="hanja"]', '.tab-btn[data-view="hanja"]', '[data-open-dict="idioms"]', '[data-open-dict="sajaseong"]', '[data-open-dict="mimetics"]'],
        dismissViews: []
      }
    ]
  };
  const NEW_GRAMMAR_SET = new Set(WHATS_NEW.newGrammarIds);
  const NEW_SEEN_KEY = 'geulspace_seen_new_v1';
  const NEW_GRAMMAR_SEEN_KEY = 'geulspace_seen_grammar_v1';
  const NEW_PREF_KEY = 'geulspace_show_new_dots_v1';
  function isNewWindowActive(dateStr) {
    if (!isNewDotsEnabled()) return false;
    const ts = Date.parse(dateStr + 'T00:00:00Z');
    return Number.isNaN(ts) || (Date.now() - ts <= WHATS_NEW.ttlDays * 86400000);
  }
  function loadSeenGrammar() {
    try { return JSON.parse(localStorage.getItem(NEW_GRAMMAR_SEEN_KEY) || '{}') || {}; } catch { return {}; }
  }
  function markGrammarSeen(id) {
    if (!NEW_GRAMMAR_SET.has(id)) return;
    const seen = loadSeenGrammar();
    if (seen[id] === WHATS_NEW.newGrammarUpdatedAt) return;
    seen[id] = WHATS_NEW.newGrammarUpdatedAt;
    try { localStorage.setItem(NEW_GRAMMAR_SEEN_KEY, JSON.stringify(seen)); } catch {}
  }
  function isGrammarUnseenNew(id) {
    if (!isNewWindowActive(WHATS_NEW.newGrammarUpdatedAt)) return false;
    if (!NEW_GRAMMAR_SET.has(id)) return false;
    return loadSeenGrammar()[id] !== WHATS_NEW.newGrammarUpdatedAt;
  }
  function renderChangelogBox() {
    const box = document.getElementById('changelogBox');
    const logs = window.GEUL_CHANGELOG || [];
    if (!box || !logs.length) return;
    const fmtInline = (s) => escapeHtml(s).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>');
    const renderSections = (entry) => (entry.sections || []).map((sec) => `
      <div class="changelog-sec-title">${escapeHtml(sec.title)}</div>
      <ul class="changelog-list">${(sec.items || []).map((it) => `<li>${fmtInline(it)}</li>`).join('')}</ul>
    `).join('');
    const current = logs[0];
    const older = logs.slice(1);
    box.innerHTML = `
      <div class="changelog-current">
        <div class="changelog-current-head">
          <span class="badge badge-accent">v${escapeHtml(current.version)}</span>
          <span style="color:var(--text-muted);font-weight:600">${escapeHtml(current.date || '')}</span>
          <span class="badge badge-gold">текущая</span>
        </div>
        ${renderSections(current)}
      </div>
      ${older.length ? `
        <details class="changelog-history">
          <summary>История обновлений (${older.length} ${older.length === 1 ? 'версия' : (older.length < 5 ? 'версии' : 'версий')})</summary>
          <div class="changelog-scroll">
            ${older.map((entry) => `
              <div class="changelog-entry">
                <div class="changelog-current-head" style="margin-bottom:4px">
                  <strong>v${escapeHtml(entry.version)}</strong>
                  <span style="color:var(--text-muted)">${escapeHtml(entry.date || '')}</span>
                </div>
                ${renderSections(entry)}
              </div>
            `).join('')}
          </div>
        </details>
      ` : ''}
    `;
  }
  function isNewDotsEnabled() {
    if (!WHATS_NEW.enabled) return false;
    try { return localStorage.getItem(NEW_PREF_KEY) !== '0'; } catch { return true; }
  }
  function loadSeenNew() {
    try { return JSON.parse(localStorage.getItem(NEW_SEEN_KEY) || '{}') || {}; } catch { return {}; }
  }
  function markNewSeenForView(viewName) {
    const seen = loadSeenNew();
    let changed = false;
    for (const it of WHATS_NEW.items) {
      if (it.dismissViews.includes(viewName) && seen[it.key] !== it.updatedAt) {
        seen[it.key] = it.updatedAt;
        changed = true;
      }
    }
    if (changed) {
      try { localStorage.setItem(NEW_SEEN_KEY, JSON.stringify(seen)); } catch {}
    }
  }
  function applyNewDots() {
    document.querySelectorAll('.has-new-dot').forEach((el) => el.classList.remove('has-new-dot'));
    if (!isNewDotsEnabled()) return;
    const seen = loadSeenNew();
    const now = Date.now();
    const ttlMs = WHATS_NEW.ttlDays * 86400000;
    for (const it of WHATS_NEW.items) {
      const ts = Date.parse(it.updatedAt + 'T00:00:00Z');
      if (!Number.isNaN(ts) && now - ts > ttlMs) continue;
      if (seen[it.key] === it.updatedAt) continue;
      it.selectors.forEach((sel) => {
        document.querySelectorAll(sel).forEach((el) => el.classList.add('has-new-dot'));
      });
    }
  }

  function setView(viewName, opts = {}) {
    state.view = viewName;
    markNewSeenForView(viewName);
    document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${viewName}`));
    const navKey = (viewName === 'practice' || viewName === 'reading')
      ? 'topik'
      : (viewName === 'grammar' ? 'handbook' : viewName);
    document.querySelectorAll('.nav-btn, .tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.view === navKey));
    document.getElementById('openAuthModal')?.classList.toggle('active', viewName === 'profile');
    applyNewDots();

    if (opts.filter) {
      state.filter = opts.filter;
      const firstMatch = getAllTasks().find((t) => opts.filter === 'all' || t.type === opts.filter);
      if (firstMatch) state.activeTaskId = firstMatch.id;
    }

    if (viewName === 'home') updateHomeStats();
    if (viewName === 'trainer') _renderTrainerView();
    if (viewName === 'profile') renderProfileView();
    if (viewName === 'practice') {
      renderTaskList();
      renderWorkspace();
    }
    if (viewName === 'grammar') {
      renderGrammar();
    }
    if (viewName === 'handbook') {
      showRulesHub();
    }
    if (viewName === 'reading') {
      renderReadingList();
    }
    if (viewName === 'hanja') {
      showDictHub();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    renderFooterQuote(false);
  }

  function updateAiIndicator() {
    const configured = Boolean(window.GeulAI?.isConfigured());
    const dot = document.getElementById('aiDot');
    if (dot) dot.classList.toggle('online', configured);
    const lbl = document.getElementById('aiProfileStatus');
    if (lbl) {
      const s = window.GeulAI?.getSettings ? window.GeulAI.getSettings() : null;
      lbl.textContent = configured ? `Активен · ${s?.model || 'Gemini'}` : 'Ключ не настроен';
    }
  }

  let lastQuoteIdx = -1;
  const readingList = window.GEUL_READING || [];
  let activeReadingLevel = 'all';
  function renderReadingList() {
    const listWrap = document.getElementById('readingListWrap');
    const detailWrap = document.getElementById('readingDetailView');
    const grid = document.getElementById('readingGrid');
    if (!grid || !listWrap || !detailWrap) return;
    listWrap.style.display = 'block';
    detailWrap.style.display = 'none';
    const items = readingList.filter((r) => activeReadingLevel === 'all' || r.level === activeReadingLevel);
    grid.innerHTML = items.map((r) => `
      <button class="card reading-card" data-open-reading="${escapeHtml(r.id)}" type="button">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;width:100%">
          <span class="badge badge-accent">${escapeHtml(r.level)}</span>
          <span class="badge badge-muted">${escapeHtml(r.topic)} · ${r.questions.length} вопр.</span>
        </div>
        <div class="ko" style="font-size:16px;font-weight:700;margin-top:2px">${escapeHtml(r.titleKo)}</div>
        <div style="font-size:12.5px;color:var(--text-muted)">${escapeHtml(r.titleRu)}</div>
        <div style="font-size:11.5px;color:var(--accent);font-weight:600;margin-top:auto;padding-top:4px">${escapeHtml(r.format)} →</div>
      </button>
    `).join('');
    grid.querySelectorAll('[data-open-reading]').forEach((btn) => {
      btn.addEventListener('click', () => openReadingDetail(btn.dataset.openReading));
    });
  }
  function openReadingDetail(id, opts = {}) {
    const idx = readingList.findIndex((r) => r.id === id);
    if (idx === -1) return;
    const r = readingList[idx];
    const listWrap = document.getElementById('readingListWrap');
    const detailWrap = document.getElementById('readingDetailView');
    if (!listWrap || !detailWrap) return;
    listWrap.style.display = 'none';
    detailWrap.style.display = 'block';

    const prevR = idx > 0 ? readingList[idx - 1] : null;
    const nextR = idx < readingList.length - 1 ? readingList[idx + 1] : null;
    detailWrap.innerHTML = `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
          <button class="btn btn-secondary btn-sm" id="readingBackBtn" type="button">← К текстам</button>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <span class="badge badge-accent">${escapeHtml(r.level)}</span>
            <span class="badge badge-muted">${escapeHtml(r.topic)}</span>
            <button class="tts-btn" id="readingTtsBtn" type="button" title="Озвучить текст" aria-label="Озвучить текст">${ico('volume', 'ico-sm')}</button>
          </div>
        </div>
        <h2 class="ko" style="margin:0 0 2px;font-size:20px">${escapeHtml(r.titleKo)}</h2>
        <div style="font-size:13px;color:var(--text-muted);margin-bottom:12px">${escapeHtml(r.titleRu)}</div>

        <div class="reading-passage ko">${escapeHtml(r.text)}</div>

        <details class="reading-gloss-toggle mt-12" id="readingGlossPanel">
          <summary>Перевод и разбор текста</summary>
          <div class="reading-gloss-tabs" role="tablist">
            <button type="button" class="reading-gloss-tab active" data-gloss-tab="ru">Перевод</button>
            <button type="button" class="reading-gloss-tab" data-gloss-tab="sents">По предложениям</button>
          </div>
          <div class="reading-gloss-scroll">
            <div class="reading-gloss-pane" id="readingRuBody"><span style="color:var(--text-muted)">Загрузка перевода…</span></div>
            <div class="reading-gloss-pane" id="readingGlossBody" style="display:none"><span style="color:var(--text-muted)">Загрузка разбора…</span></div>
          </div>
        </details>

        ${r.grammarRefs?.length ? `
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:12px">
            <span style="font-size:11.5px;color:var(--text-muted);font-weight:600">문법 в тексте:</span>
            ${r.grammarRefs.map((gr) => `<button class="pill" data-read-grammar="${escapeHtml(gr.id)}" type="button">${escapeHtml(gr.pattern)}</button>`).join('')}
          </div>` : ''}

        ${r.vocab?.length ? `
          <details class="mt-12" style="font-size:13px">
            <summary style="cursor:pointer;font-weight:600;color:var(--accent)">Словарь текста (${r.vocab.length})</summary>
            <div class="reading-vocab-list">
              ${r.vocab.map((v) => `<div class="reading-vocab-item"><strong class="ko">${escapeHtml(v.ko)}</strong>${v.hanja ? ` <span class="hanja" style="font-size:11.5px;color:var(--text-muted)">(${escapeHtml(v.hanja)})</span>` : ''}<div style="color:var(--text-muted);font-size:12px">${escapeHtml(v.ru)}</div></div>`).join('')}
            </div>
          </details>` : ''}
      </div>

      <div class="card mt-16">
        <h3 style="margin:0 0 10px;font-size:15px">Проверка понимания (${r.questions.length})</h3>
        <div style="display:flex;flex-direction:column;gap:12px">
          ${r.questions.map((q, qi) => `
            <div class="reading-q-block" data-rq-idx="${qi}">
              <div class="ko" style="font-size:14px;font-weight:700;margin-bottom:8px">${qi + 1}. ${escapeHtml(q.prompt)}</div>
              <div style="display:flex;flex-direction:column;gap:6px">
                ${q.options.map((opt, oi) => `<button class="reading-opt ko" data-rq="${qi}" data-ro="${oi}" type="button">${['①','②','③','④'][oi]} ${escapeHtml(opt)}</button>`).join('')}
              </div>
              <div class="reading-explain" id="rqExplain-${qi}" style="display:none;margin-top:8px;font-size:12.5px;padding:8px 10px;border-radius:8px;background:var(--surface);border:1px solid var(--border)"></div>
            </div>`).join('')}
        </div>
        <div style="display:flex;justify-content:space-between;gap:8px;margin-top:14px;flex-wrap:wrap">
          ${prevR ? `<button class="btn btn-ghost btn-sm" id="readingPrevBtn" type="button">← ${escapeHtml(prevR.titleKo)}</button>` : '<span></span>'}
          ${nextR ? `<button class="btn btn-secondary btn-sm" id="readingNextBtn" type="button">${escapeHtml(nextR.titleKo)} →</button>` : ''}
        </div>
      </div>
    `;

    document.getElementById('readingBackBtn')?.addEventListener('click', renderReadingList);
    document.getElementById('readingTtsBtn')?.addEventListener('click', (e) => speakKorean(r.text, e.currentTarget));

    const loadReadingGloss = async () => {
      if (window._geulReadingGloss) return window._geulReadingGloss;
      const res = await fetch('./data/reading_gloss.json');
      if (!res.ok) throw new Error('HTTP ' + res.status);
      window._geulReadingGloss = await res.json();
      return window._geulReadingGloss;
    };
    const glossPanel = detailWrap.querySelector('#readingGlossPanel');
    const ruBody = detailWrap.querySelector('#readingRuBody');
    const sentsBody = detailWrap.querySelector('#readingGlossBody');
    const ensureGlossLoaded = async () => {
      if (!ruBody || !sentsBody || ruBody.dataset.loaded) return;
      try {
        const all = await loadReadingGloss();
        const entry = all[r.id];
        ruBody.textContent = entry?.ru || 'Перевод пока не добавлен.';
        const sents = entry?.sentences || [];
        sentsBody.innerHTML = sents.map((s, si) => `
          <div class="reading-sent-item">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
              <div class="ko" style="font-size:13.5px;font-weight:600;line-height:1.55">${si + 1}. ${escapeHtml(s.ko)}</div>
              <button class="tts-btn" type="button" data-sent-tts="${si}" title="Озвучить предложение" aria-label="Озвучить предложение">${ico('volume', 'ico-sm')}</button>
            </div>
            <div style="font-size:12.5px;color:var(--text-muted);margin-top:4px">${escapeHtml(s.ru)}</div>
            ${s.grammar ? `<div class="reading-sent-gram">${escapeHtml(s.grammar)}</div>` : ''}
            ${s.words?.length ? `
              <div class="reading-word-chips">
                ${s.words.map((w) => `<span class="reading-word-chip"><strong class="ko">${escapeHtml(w[0])}</strong>${w[2] ? ` <em>${escapeHtml(w[2])}</em>` : ''} · ${escapeHtml(w[1])}</span>`).join('')}
              </div>` : ''}
          </div>
        `).join('') || 'Разбор пока не добавлен.';
        sentsBody.querySelectorAll('[data-sent-tts]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const sent = sents[Number(btn.dataset.sentTts)];
            if (sent) speakKorean(sent.ko, btn);
          });
        });
        ruBody.dataset.loaded = '1';
      } catch {
        ruBody.textContent = 'Не удалось загрузить перевод. Проверьте подключение.';
        sentsBody.textContent = 'Не удалось загрузить разбор. Проверьте подключение.';
      }
    };
    glossPanel?.addEventListener('toggle', () => {
      if (glossPanel.open) ensureGlossLoaded();
    });
    glossPanel?.querySelectorAll('[data-gloss-tab]').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        const key = tabBtn.dataset.glossTab;
        glossPanel.querySelectorAll('[data-gloss-tab]').forEach((b) => b.classList.toggle('active', b === tabBtn));
        if (ruBody) ruBody.style.display = key === 'ru' ? 'block' : 'none';
        if (sentsBody) sentsBody.style.display = key === 'sents' ? 'block' : 'none';
        ensureGlossLoaded();
      });
    });
    document.getElementById('readingPrevBtn')?.addEventListener('click', () => openReadingDetail(prevR.id));
    document.getElementById('readingNextBtn')?.addEventListener('click', () => openReadingDetail(nextR.id));
    detailWrap.querySelectorAll('[data-read-grammar]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setView('grammar');
        openGrammarDetail(btn.dataset.readGrammar);
      });
    });
    detailWrap.querySelectorAll('[data-rq]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const qi = Number(btn.dataset.rq);
        const oi = Number(btn.dataset.ro);
        const q = r.questions[qi];
        const block = btn.closest('.reading-q-block');
        block.querySelectorAll('.reading-opt').forEach((b, bi) => {
          b.disabled = true;
          if (bi === q.answer) b.classList.add('correct');
          else if (bi === oi && oi !== q.answer) b.classList.add('wrong');
        });
        const exp = document.getElementById(`rqExplain-${qi}`);
        if (exp) {
          exp.style.display = 'block';
          exp.innerHTML = `<strong style="color:${oi === q.answer ? 'var(--ok)' : 'var(--err)'}">${oi === q.answer ? 'Верно!' : 'Неверно.'}</strong> ${escapeHtml(q.explainRu)}`;
        }
      });
    });
    if (!opts.preserveScroll) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function showRulesHub() {
    const hub = document.getElementById('rulesHubWrap');
    if (hub) hub.style.display = 'block';
    document.querySelectorAll('.rules-tab-panel').forEach((p) => p.classList.remove('active'));
  }

  function openRulesPanel(panel) {
    const hub = document.getElementById('rulesHubWrap');
    if (hub) hub.style.display = 'none';
    document.querySelectorAll('.rules-tab-panel').forEach((p) => p.classList.toggle('active', p.id === `rulesPanel-${panel}`));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderFooterQuote(animate = false) {
    const quotes = window.GEUL_QUOTES || [];
    const footer = document.getElementById('quoteFooter');
    const koEl = document.getElementById('quoteFooterKo');
    const enEl = document.getElementById('quoteFooterEn');
    if (!quotes.length || !footer || !koEl || !enEl) return;
    let idx = Math.floor(Math.random() * quotes.length);
    if (quotes.length > 1 && idx === lastQuoteIdx) idx = (idx + 1) % quotes.length;
    lastQuoteIdx = idx;
    const apply = () => {
      koEl.textContent = quotes[idx].ko;
      enEl.textContent = quotes[idx].en;
      footer.classList.remove('fade');
    };
    if (animate) {
      footer.classList.add('fade');
      setTimeout(apply, 160);
    } else {
      apply();
    }
  }

  const DAILY_SPOTLIGHT_KEY = 'geulspace_daily_spotlight_v1';
  function dailyMixHash(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }
  function getTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function getOrCreateDailySpotlight(forceShuffle = false) {
    const dayKey = getTodayKey();
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(DAILY_SPOTLIGHT_KEY) || 'null'); } catch {}
    const gLen = grammarList.length;
    const hLen = hanjaSeed.length;
    const valid = saved
      && saved.dayKey === dayKey
      && Number.isInteger(saved.gIdx) && saved.gIdx >= 0 && saved.gIdx < gLen
      && Number.isInteger(saved.hIdx) && saved.hIdx >= 0 && saved.hIdx < hLen;
    if (valid && !forceShuffle) return saved;
    let gIdx, hIdx;
    if (forceShuffle && valid) {
      gIdx = gLen > 1 ? Math.floor(Math.random() * (gLen - 1)) : 0;
      if (gLen > 1 && gIdx >= saved.gIdx) gIdx++;
      hIdx = hLen > 1 ? Math.floor(Math.random() * (hLen - 1)) : 0;
      if (hLen > 1 && hIdx >= saved.hIdx) hIdx++;
    } else {
      gIdx = gLen ? dailyMixHash(`g:${dayKey}:geulspace`) % gLen : 0;
      hIdx = hLen ? dailyMixHash(`h:${dayKey}:hanja`) % hLen : 0;
    }
    const next = { dayKey, gIdx, hIdx };
    try { localStorage.setItem(DAILY_SPOTLIGHT_KEY, JSON.stringify(next)); } catch {}
    return next;
  }
  function renderDailySpotlight(forceShuffle = false) {
    const body = document.getElementById('homeDailyBody');
    if (!body) return;
    const pick = getOrCreateDailySpotlight(forceShuffle);
    const g = grammarList[pick.gIdx];
    const h = hanjaSeed[pick.hIdx];
    if (!g && !h) return;
    const hWord = h?.words?.[0];

    body.innerHTML = `
      ${g ? `
        <div class="daily-pane" id="dailyGrammarBtn">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <span class="badge badge-accent">문법 дня</span>
            ${g.level ? `<span class="badge badge-muted">${escapeHtml(g.level)}</span>` : ''}
          </div>
          <div class="ko" style="font-size:20px;font-weight:700;color:var(--accent)">${escapeHtml(g.pattern)}</div>
          <div style="font-size:13.5px;font-weight:600">${escapeHtml(g.meaningRu)}</div>
          <div class="ko" style="font-size:13px;color:var(--text-muted);line-height:1.5">${escapeHtml(g.exampleKo)}</div>
          <div class="daily-foot">Открыть полный разбор →</div>
        </div>` : ''}
      ${h ? `
        <div class="daily-pane gold" id="dailyHanjaBtn">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <span class="badge badge-gold">한자 дня</span>
          </div>
          <div style="display:flex;align-items:center;gap:14px">
            <div style="display:flex;flex-direction:column;align-items:center;gap:4px;flex-shrink:0">
              <span class="hanja" style="font-size:44px;line-height:1;color:var(--gold)">${escapeHtml(h.hanja)}</span>
              <span class="badge badge-muted ko" style="font-size:11.5px;padding:2px 8px">чтение: ${escapeHtml(h.reading)}</span>
            </div>
            <div>
              <div style="font-size:14.5px;font-weight:700">${escapeHtml(h.meaning)}</div>
              ${hWord ? `<div class="ko" style="font-size:12.5px;color:var(--text-muted);margin-top:4px;line-height:1.45"><strong>${escapeHtml(hWord.word)}</strong> (${escapeHtml(hWord.hanja)}) — ${escapeHtml(hWord.ru)}</div>` : ''}
              ${h.words?.[1] ? `<div class="ko" style="font-size:12px;color:var(--text-muted);margin-top:2px;line-height:1.4"><strong>${escapeHtml(h.words[1].word)}</strong> (${escapeHtml(h.words[1].hanja)}) — ${escapeHtml(h.words[1].ru)}</div>` : ''}
            </div>
          </div>
          <div class="daily-foot">Открыть карточку корня →</div>
        </div>` : ''}
    `;

    document.getElementById('dailyGrammarBtn')?.addEventListener('click', () => {
      if (!g) return;
      state.activeGrammarId = g.id;
      setView('grammar');
    });
    document.getElementById('dailyHanjaBtn')?.addEventListener('click', () => {
      if (!h) return;
      openHanjaModal(h.hanja);
    });
  }

  function updateHomeStats() {
    const all = getAllTasks();
    let totalDone = 0;
    ['51', '52', '53', '54'].forEach((tp) => {
      const group = all.filter((t) => t.type === tp);
      const done = group.filter((t) => {
        const d = state.drafts[t.id];
        if (!d) return false;
        if (typeof d === 'string') return d.trim().length > 10;
        return Boolean((d.a || '').trim() || (d.b || '').trim());
      }).length;
      totalDone += done;
      const el = document.getElementById(`stat-${tp}`);
      if (el) el.textContent = `${done} из ${group.length} в работе`;
    });
    const pct = all.length ? Math.round((totalDone / all.length) * 100) : 0;
    const barEl = document.getElementById('totalProgressBar');
    if (barEl) barEl.style.width = `${pct}%`;
    const lblEl = document.getElementById('totalProgressLabel');
    if (lblEl) lblEl.textContent = `${totalDone} / ${all.length} заданий`;
    const draftsEl = document.getElementById('homeDraftsCount');
    if (draftsEl) draftsEl.innerHTML = `Черновиков: <strong style="color:var(--text)">${totalDone}</strong>`;

    // Score summary from AI review history
    const scoreEl = document.getElementById('scoreSummaryText');
    if (scoreEl) {
      const scored = [];
      Object.entries(state.history || {}).forEach(([tid, list]) => {
        if (!Array.isArray(list) || !list.length) return;
        const latest = list[0];
        const t = all.find((x) => x.id === tid);
        const max = latest.maxPoints || t?.points || 0;
        const sc = typeof latest.score === 'number'
          ? latest.score
          : (max && window.GeulAI?.extractScore ? window.GeulAI.extractScore(latest.md, max) : null);
        if (sc !== null && max > 0) scored.push({ sc, max });
      });
      if (!scored.length) {
        scoreEl.textContent = 'Пока нет оценённых ИИ попыток — проверьте любой ответ, чтобы видеть динамику баллов.';
      } else {
        const avgPct = Math.round(scored.reduce((s, r) => s + (r.sc / r.max) * 100, 0) / scored.length);
        scoreEl.textContent = `Оценено заданий: ${scored.length} · средний результат: ${avgPct}%`;
      }
    }
    updateProfileDataSize();
  }

  function formatBytesRu(bytes) {
    if (!bytes || bytes < 1024) return `${Math.max(0, Math.round(bytes || 0))} Б`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace('.', ',')} КБ`;
    return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} МБ`;
  }

  function updateProfileDataSize() {
    const el = document.getElementById('profileDataSize');
    if (!el) return;
    const rawPayload = {
      drafts: buildCloudDraftPayload(),
      history: state.history,
      customTasks: window.GeulGenerator ? window.GeulGenerator.loadCustomTasks() : []
    };
    let cloudBytes = 0;
    if (window.GeulAuth?.estimatePayloadBytes) {
      cloudBytes = window.GeulAuth.estimatePayloadBytes(rawPayload);
    } else {
      try {
        const s = JSON.stringify(rawPayload);
        cloudBytes = typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(s).length : s.length;
      } catch { cloudBytes = 0; }
    }
    let localBytes = 0;
    try {
      const enc = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || !k.startsWith('geulspace_')) continue;
        const v = localStorage.getItem(k) || '';
        localBytes += enc ? enc.encode(k + v).length : (k.length + v.length);
      }
    } catch {}
    el.innerHTML = `В облаке (Supabase): <strong style="color:var(--text)">${formatBytesRu(cloudBytes)}</strong> · Локально (браузер): <strong style="color:var(--text)">${formatBytesRu(localBytes)}</strong>`;
  }

  function setProfileTab(tabName) {
    document.querySelectorAll('#profileTabs .pill').forEach((b) => {
      b.classList.toggle('active', b.dataset.ptab === tabName);
    });
    document.querySelectorAll('.profile-tab-panel').forEach((p) => {
      p.classList.toggle('active', p.id === `profileTab-${tabName}`);
    });
    if (tabName === 'admin' && window.GeulAuth?.getStatus().isAdmin) {
      renderInviteList();
    }
    if (tabName === 'settings') {
      updateProfileDataSize();
      populateTtsControls();
    }
  }

  let _renderTrainerView = () => {};
  let _renderProfileTrainerHistory = () => {};
  function renderProfileView() {
    updateHomeStats();
    _renderProfileTrainerHistory();
    const all = getAllTasks();
    const totalDone = all.filter((t) => {
      const d = state.drafts[t.id];
      if (!d) return false;
      if (typeof d === 'string') return d.trim().length > 10;
      return Boolean((d.a || '').trim() || (d.b || '').trim());
    }).length;

    // Gather all scored AI evaluations across tasks
    const evals = [];
    Object.entries(state.history || {}).forEach(([tid, list]) => {
      if (!Array.isArray(list) || !list.length) return;
      const t = all.find((x) => x.id === tid);
      list.forEach((item) => {
        const max = item.maxPoints || t?.points || 0;
        const sc = typeof item.score === 'number'
          ? item.score
          : (max && window.GeulAI?.extractScore ? window.GeulAI.extractScore(item.md, max) : null);
        if (sc !== null && max > 0) {
          evals.push({
            taskId: tid,
            title: t?.title || tid,
            type: t?.type || (tid.startsWith('q') ? tid.slice(1, 3) : '—'),
            score: sc,
            max,
            pct: Math.round((sc / max) * 100),
            at: item.at || ''
          });
        }
      });
    });
    evals.sort((a, b) => (a.at || '').localeCompare(b.at || ''));

    // KPI tiles
    const draftsEl = document.getElementById('profStatDrafts');
    const draftsMeta = document.getElementById('profStatDraftsMeta');
    const checksEl = document.getElementById('profStatChecks');
    const avgEl = document.getElementById('profStatAvg');
    const srsEl = document.getElementById('profStatSrs');
    const srsMeta = document.getElementById('profStatSrsMeta');
    if (draftsEl) draftsEl.textContent = String(totalDone);
    if (draftsMeta) draftsMeta.textContent = `из ${all.length} заданий`;
    if (checksEl) checksEl.textContent = String(evals.length);
    if (avgEl) {
      avgEl.textContent = evals.length
        ? `${Math.round(evals.reduce((s, e) => s + e.pct, 0) / evals.length)}%`
        : '—';
    }
    if (srsEl && window.GeulSRS) {
      const srsInfo = window.GeulSRS.getDueCards('all');
      srsEl.textContent = String(srsInfo.reviewed || 0);
      if (srsMeta) srsMeta.textContent = `из ${srsInfo.total || 270} повторено`;
    }

    // 1. SVG Trend Line Chart (last 14 attempts)
    const trendBox = document.getElementById('profileTrendChart');
    const trendBadge = document.getElementById('profTrendBadge');
    const recent = evals.slice(-14);
    if (trendBadge) trendBadge.textContent = recent.length ? `${recent.length} попыт.` : 'нет данных';
    if (trendBox) {
      if (!recent.length) {
        trendBox.innerHTML = `<div class="profile-empty">Пока нет проверенных ИИ попыток. Проверьте любой ответ в «쓰기 Тренажёр», чтобы увидеть график динамики.</div>`;
      } else {
        const W = 420, H = 165, padL = 34, padR = 14, padT = 18, padB = 26;
        const innerW = W - padL - padR;
        const innerH = H - padT - padB;
        const pts = recent.map((e, i) => {
          const x = recent.length === 1 ? padL + innerW / 2 : padL + (i / (recent.length - 1)) * innerW;
          const y = padT + (1 - Math.max(0, Math.min(100, e.pct)) / 100) * innerH;
          return { x, y, e };
        });
        const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
        const areaPath = pts.length > 1
          ? `${linePath} L${pts[pts.length - 1].x.toFixed(1)},${(padT + innerH).toFixed(1)} L${pts[0].x.toFixed(1)},${(padT + innerH).toFixed(1)} Z`
          : '';
        const gridSvg = [0, 50, 100].map((v) => {
          const gy = (padT + (1 - v / 100) * innerH).toFixed(1);
          return `<line x1="${padL}" y1="${gy}" x2="${W - padR}" y2="${gy}" stroke="var(--border-strong)" stroke-dasharray="3 3" stroke-width="1" />`
            + `<text x="${padL - 6}" y="${(+gy + 3.5).toFixed(1)}" text-anchor="end" fill="var(--text-muted)" font-size="10">${v}%</text>`;
        }).join('');
        const dotsSvg = pts.map((p) => {
          const dt = p.e.at ? p.e.at.slice(5, 10) : '';
          return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.2" fill="var(--accent)" stroke="var(--surface)" stroke-width="2"><title>${escapeHtml(p.e.title)}: ${p.e.score}/${p.e.max} (${p.e.pct}%) ${dt}</title></circle>`
            + `<text x="${p.x.toFixed(1)}" y="${(p.y - 8).toFixed(1)}" text-anchor="middle" fill="var(--text)" font-size="9.5" font-weight="600">${p.e.pct}</text>`;
        }).join('');
        const xLabels = pts.length >= 2
          ? `<text x="${pts[0].x.toFixed(1)}" y="${H - 6}" text-anchor="start" fill="var(--text-muted)" font-size="9.5">${escapeHtml((pts[0].e.at || '').slice(5, 10) || '#1')}</text>`
            + `<text x="${pts[pts.length - 1].x.toFixed(1)}" y="${H - 6}" text-anchor="end" fill="var(--text-muted)" font-size="9.5">${escapeHtml((pts[pts.length - 1].e.at || '').slice(5, 10) || `#${pts.length}`)}</text>`
          : `<text x="${pts[0].x.toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="var(--text-muted)" font-size="9.5">${escapeHtml((pts[0].e.at || '').slice(5, 10) || '#1')}</text>`;

        trendBox.innerHTML = `<svg class="profile-trend-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="График динамики баллов ИИ">
          ${gridSvg}
          ${areaPath ? `<path d="${areaPath}" fill="var(--accent-soft)" opacity="0.7" />` : ''}
          ${pts.length > 1 ? `<path d="${linePath}" fill="none" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />` : ''}
          ${dotsSvg}
          ${xLabels}
        </svg>`;
      }
    }

    // 2. Q51-Q54 Type Breakdown Bars
    const barsBox = document.getElementById('profileTypeBars');
    if (barsBox) {
      const types = [
        { k: '51', label: 'Q51 · Письмо (10 б.)' },
        { k: '52', label: 'Q52 · Текст (10 б.)' },
        { k: '53', label: 'Q53 · График (30 б.)' },
        { k: '54', label: 'Q54 · Эссе (50 б.)' }
      ];
      barsBox.innerHTML = `<div class="type-bar-list">${types.map((tp) => {
        const sub = evals.filter((e) => e.type === tp.k);
        const avg = sub.length ? Math.round(sub.reduce((s, e) => s + e.pct, 0) / sub.length) : 0;
        const meta = sub.length ? `${avg}% · ${sub.length} пров.` : 'нет оценок';
        return `<div class="type-bar-row">
          <div class="type-bar-head">
            <span class="type-bar-label">${tp.label}</span>
            <span class="type-bar-meta">${meta}</span>
          </div>
          <div class="type-bar-track"><div class="type-bar-fill" style="width:${sub.length ? Math.max(6, avg) : 0}%"></div></div>
        </div>`;
      }).join('')}</div>`;
    }

    // 3. Recent AI Evaluations List (primary focus in Profile, compact + per-item delete)
    const recBox = document.getElementById('profileRecentList');
    const recCount = document.getElementById('profRecentCount');
    const latest = [...evals].reverse().slice(0, 8);
    if (recCount) recCount.textContent = String(evals.length);
    if (recBox) {
      if (!latest.length) {
        recBox.innerHTML = `<div class="profile-empty">История проверок ИИ пока пуста.</div>`;
      } else {
        recBox.innerHTML = latest.map((e) => {
          const dt = e.at ? new Date(e.at).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
          const badgeCls = e.pct >= 75 ? 'badge-ok' : (e.pct >= 50 ? 'badge-gold' : 'badge-muted');
          return `<div class="prof-row">
            <button class="prof-row-main" type="button" data-open-task="${escapeHtml(e.taskId)}">
              <div style="min-width:0">
                <div style="font-size:13px;font-weight:600;overflow-wrap:break-word">${escapeHtml(e.title)}</div>
                <div style="font-size:11.5px;color:var(--text-muted)">Q${escapeHtml(e.type)}${dt ? ` · ${escapeHtml(dt)}` : ''}</div>
              </div>
              <span class="badge ${badgeCls}">${e.score}/${e.max} (${e.pct}%)</span>
            </button>
            <button class="btn btn-ghost btn-sm prof-row-del" type="button" data-del-eval-task="${escapeHtml(e.taskId)}" data-del-eval-at="${escapeHtml(e.at || '')}" title="Удалить проверку" aria-label="Удалить проверку">${ico('x', 'ico-sm')}</button>
          </div>`;
        }).join('');
        recBox.querySelectorAll('[data-open-task]').forEach((btn) => {
          btn.addEventListener('click', () => {
            state.activeTaskId = btn.dataset.openTask;
            setView('practice');
          });
        });
        recBox.querySelectorAll('[data-del-eval-task]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (!window.confirm('Удалить эту проверку ИИ?')) return;
            const tid = btn.dataset.delEvalTask;
            const at = btn.dataset.delEvalAt;
            const arr = state.history[tid];
            if (Array.isArray(arr)) {
              const idx = arr.findIndex((x) => (x.at || '') === at);
              if (idx >= 0) arr.splice(idx, 1);
              if (!arr.length) delete state.history[tid];
              saveJson(STORAGE.history, state.history);
              pushCloudNow();
              renderProfileView();
              showToast('Проверка удалена');
            }
          });
        });
      }
    }

    // 4. Active Drafts List (compact + per-item delete)
    const draftBox = document.getElementById('profileDraftsList');
    const draftCnt = document.getElementById('profDraftsCount');
    const activeDrafts = all
      .filter((t) => {
        const d = state.drafts[t.id];
        if (!d) return false;
        if (typeof d === 'string') return d.trim().length > 10;
        return Boolean((d.a || '').trim() || (d.b || '').trim());
      })
      .map((t) => ({
        task: t,
        at: state.draftMeta?.[t.id] || '',
        len: typeof state.drafts[t.id] === 'string'
          ? state.drafts[t.id].trim().length
          : ((state.drafts[t.id].a || '').trim().length + (state.drafts[t.id].b || '').trim().length)
      }))
      .sort((a, b) => (b.at || '').localeCompare(a.at || ''))
      .slice(0, 8);
    if (draftCnt) draftCnt.textContent = String(activeDrafts.length);
    if (draftBox) {
      if (!activeDrafts.length) {
        draftBox.innerHTML = `<div class="profile-empty">Пока нет черновиков в работе.</div>`;
      } else {
        draftBox.innerHTML = activeDrafts.map((item) => {
          const dt = item.at ? new Date(item.at).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
          return `<div class="prof-row">
            <button class="prof-row-main" type="button" data-resume-task="${escapeHtml(item.task.id)}">
              <div style="min-width:0">
                <div style="font-size:13px;font-weight:600;overflow-wrap:break-word">${escapeHtml(item.task.title)}</div>
                <div style="font-size:11.5px;color:var(--text-muted)">Q${escapeHtml(item.task.type)}${dt ? ` · ${escapeHtml(dt)}` : ''}</div>
              </div>
              <span class="badge badge-muted">${item.len} зн. →</span>
            </button>
            <button class="btn btn-ghost btn-sm prof-row-del" type="button" data-del-draft="${escapeHtml(item.task.id)}" title="Удалить черновик" aria-label="Удалить черновик">${ico('x', 'ico-sm')}</button>
          </div>`;
        }).join('');
        draftBox.querySelectorAll('[data-resume-task]').forEach((btn) => {
          btn.addEventListener('click', () => {
            state.activeTaskId = btn.dataset.resumeTask;
            setView('practice');
          });
        });
        draftBox.querySelectorAll('[data-del-draft]').forEach((btn) => {
          btn.addEventListener('click', () => {
            if (!window.confirm('Удалить этот черновик?')) return;
            const tid = btn.dataset.delDraft;
            delete state.drafts[tid];
            delete state.draftMeta[tid];
            saveJson(STORAGE.drafts, state.drafts);
            saveJson(STORAGE.draftMeta, state.draftMeta);
            pushCloudNow();
            renderProfileView();
            showToast('Черновик удалён');
          });
        });
      }
    }
  }

  function deleteCustomTaskById(taskId) {
    if (!taskId) return;
    if (!window.confirm('Удалить это сгенерированное задание?')) return;
    window.GeulGenerator.deleteCustomTask(taskId);
    delete state.drafts[taskId];
    delete state.draftMeta[taskId];
    if (!state.deletedCustomIds.includes(taskId)) {
      state.deletedCustomIds.push(taskId);
      localStorage.setItem(DELETED_TASKS_KEY, JSON.stringify(state.deletedCustomIds.slice(-150)));
    }
    saveJson(DRAFT_KEY, state.drafts);
    if (state.activeTaskId === taskId) {
      const remaining = getAllTasks();
      state.activeTaskId = remaining[0]?.id;
    }
    renderTaskList();
    renderWorkspace();
    updateHomeStats();
    showToast('Сгенерированное задание удалено');
  }

  // Practice sidebar
  function renderTaskList() {
    const all = getAllTasks();
    document.querySelectorAll('#taskFilters .pill').forEach((p) => {
      p.classList.toggle('active', p.dataset.filter === state.filter);
    });
    const filtered = state.filter === 'all' ? all : all.filter((t) => t.type === state.filter);
    document.getElementById('sidebarCount').textContent = String(filtered.length);

    const listEl = document.getElementById('taskList');
    listEl.innerHTML = filtered.map((t) => {
      const isActive = t.id === state.activeTaskId;
      const hasDraft = Boolean(state.drafts[t.id] && (typeof state.drafts[t.id] === 'string' ? state.drafts[t.id].trim() : (state.drafts[t.id].a || state.drafts[t.id].b)));
      const hasAI = Boolean(state.lastAI[t.id] || (state.history[t.id] && state.history[t.id].length));
      const tagIcon = (t.sourceTag === 'ai' || t.sourceTag === '✨') ? ico('sparkles', 'ico-sm') : ((t.sourceTag === 'gen' || t.sourceTag === '🎲') ? ico('shuffle', 'ico-sm') : '');
      const tag = tagIcon ? `<span style="display:inline-flex;margin-right:3px">${tagIcon}</span>` : (t.sourceTag ? `<span style="margin-right:3px">${escapeHtml(t.sourceTag)}</span>` : '');
      const statusBadge = hasAI ? `<span class="badge badge-ok">${ico('check', 'ico-sm')}</span>` : (hasDraft ? '<span class="badge badge-muted">черновик</span>' : '');
      const delAction = t.isCustom ? `<button type="button" class="task-item-del" data-del-task-id="${t.id}" title="Удалить сгенерированное задание" aria-label="Удалить сгенерированное задание">${ico('trash', 'ico-sm')}</button>` : '';
      return `
        <div class="task-item ${isActive ? 'active' : ''}" role="button" tabindex="0" data-task-id="${t.id}">
          <div class="task-item-top">
            <span class="badge ${t.type === '54' ? 'badge-gold' : 'badge-accent'}">${tag}Q${t.type} · ${t.points}б.</span>
            <span class="task-item-actions">${statusBadge}${delAction}</span>
          </div>
          <div class="task-item-title">${escapeHtml(t.title)}</div>
          <div class="task-item-meta"><span>${escapeHtml(t.level)}</span><span>${t.minChars ? `${t.minChars}–${t.maxChars}자` : '2 пропуска'}</span></div>
        </div>`;
    }).join('');

    listEl.querySelectorAll('.task-item').forEach((row) => {
      const openTask = () => {
        state.activeTaskId = row.dataset.taskId;
        renderTaskList();
        renderWorkspace();
      };
      row.addEventListener('click', openTask);
      row.addEventListener('keydown', (e) => {
        if (e.target !== row) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openTask();
        }
      });
    });

    listEl.querySelectorAll('.task-item-del').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        btn.blur();
        deleteCustomTaskById(btn.dataset.delTaskId);
      });
    });
  }

  function formatTimer(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  }

  function toggleTimer() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    } else {
      state.timerId = setInterval(() => {
        state.timerSec++;
        const el = document.getElementById('timerBtn');
        if (el) {
          el.innerHTML = `${ico('clock', 'ico-sm')} ${formatTimer(state.timerSec)}`;
          el.classList.add('running');
        }
      }, 1000);
    }
    const el = document.getElementById('timerBtn');
    if (el) {
      el.classList.toggle('running', Boolean(state.timerId));
      el.innerHTML = `${ico('clock', 'ico-sm')} ${formatTimer(state.timerSec)}${state.timerId ? '' : ' (пауза)'}`;
    }
  }

  function getActiveTask() {
    const all = getAllTasks();
    return all.find((t) => t.id === state.activeTaskId) || all[0];
  }

  function getDraftFor(task) {
    if (task.type === '51' || task.type === '52') {
      const d = state.drafts[task.id];
      return d && typeof d === 'object' ? d : { a: '', b: '' };
    }
    return typeof state.drafts[task.id] === 'string' ? state.drafts[task.id] : '';
  }

  function findHanjaMatches(text) {
    const src = String(text || '');
    const found = [];
    const seen = new Set();
    hanjaSeed.forEach((entry) => {
      entry.words.forEach((w) => {
        if (src.includes(w.word) && !seen.has(w.word)) {
          seen.add(w.word);
          found.push({ word: w.word, hanja: w.hanja, ru: w.ru, root: entry.hanja, reading: entry.reading });
        }
      });
    });
    return found.slice(0, 18);
  }

  function renderHanjaDrawer(task) {
    const box = document.getElementById('hanjaInTaskBody');
    if (!box) return;
    const draft = getDraftFor(task);
    const draftText = typeof draft === 'string' ? draft : `${draft.a || ''} ${draft.b || ''}`;
    const matches = findHanjaMatches(`${task.promptPlain || ''} ${draftText}`);
    if (!matches.length) {
      box.innerHTML = `<span style="font-size:13px;color:var(--text-muted)">Пока не найдено совпадений из базового словаря 한자 (108 слов).</span>`;
      return;
    }
    box.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:7px">${matches.map((m) => `
      <button class="pill" data-open-hanja="${escapeHtml(m.root)}" title="${escapeHtml(m.ru)}" style="text-align:left">
        <strong class="ko">${escapeHtml(m.word)}</strong> <span class="hanja" style="color:var(--gold)">${escapeHtml(m.hanja)}</span>
      </button>
    `).join('')}</div><p style="margin:8px 0 0;font-size:12px;color:var(--text-muted)">Нажмите на любое слово, чтобы открыть его корень и родственные слова во вкладке «한자 Словарь».</p>`;
    box.querySelectorAll('[data-open-hanja]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedHanja = btn.dataset.openHanja;
        document.getElementById('hanjaSearch').value = '';
        setView('hanja');
        openDictSection('hanja');
        openHanjaModal(btn.dataset.openHanja);
      });
    });
  }

  function renderWorkspace() {
    const task = getActiveTask();
    if (!task) return;
    const isEssay = task.type === '53' || task.type === '54';
    const draft = getDraftFor(task);
    const wrap = document.getElementById('workspaceCard');

    const cuesHtml = task.cues ? `
      <div class="cue-list">
        ${task.cues.map((c) => `<div class="cue-item"><strong>${escapeHtml(c.label)}</strong><span class="ko">${escapeHtml(c.text)}</span></div>`).join('')}
      </div>` : '';

    const chartHtml = task.svgChart ? `<div class="chart-wrap">${task.svgChart}</div>` : '';

    let q53SheetHtml = '';
    if (task.type === '53' && task.svgChart) {
      const cues = task.cues || [];
      const metaCues = cues.filter((c) => /기관|대상|출처/.test(c.label || ''));
      const causeCues = cues.filter((c) => /원인|이유|배경/.test(c.label || ''));
      const outlookCues = cues.filter((c) => /전망|계획|예상|결과|변화|특징/.test(c.label || ''));
      const otherCues = cues.filter((c) => !metaCues.includes(c) && !causeCues.includes(c) && !outlookCues.includes(c));
      const splitBullets = (txt) => String(txt || '')
        .split(/\s*(?:,|·|;|\n|및)\s*/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 2);
      const causeBullets = causeCues.flatMap((c) => splitBullets(c.text));
      const outlookItems = outlookCues.concat(otherCues);
      q53SheetHtml = `
        <div class="topik-q53-sheet">
          <div class="q53-sheet-head">
            <span class="q53-head-tag">자료 요약 · TOPIK II 53번</span>
            ${metaCues.length ? `<div class="q53-head-meta ko">${metaCues.map((c) => `<span><strong>${escapeHtml(c.label)}:</strong> ${escapeHtml(c.text)}</span>`).join(' · ')}</div>` : ''}
          </div>
          <div class="q53-sheet-grid">
            <div class="q53-sheet-chart">${task.svgChart}</div>
            <div class="q53-sheet-side">
              ${causeBullets.length ? `
                <div class="q53-info-box">
                  <div class="q53-info-title">변화 원인</div>
                  <ul class="q53-info-list ko">
                    ${causeBullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}
                  </ul>
                </div>` : ''}
              ${outlookItems.length ? `
                <div class="q53-info-box muted">
                  <div class="q53-info-title">${outlookCues.length ? '핵심 내용 · 전망' : '참고 내용'}</div>
                  <ul class="q53-info-list ko">
                    ${outlookItems.map((c) => `<li><strong>${escapeHtml(c.label)}:</strong> ${escapeHtml(c.text)}</li>`).join('')}
                  </ul>
                </div>` : ''}
            </div>
          </div>
        </div>`;
    }

    const quickConnectors = task.type === '53'
      ? ['~에 따르면 ', '증가하는 추세를 보였다. ', '감소하는 추세를 보였다. ', '반면 ', '원인은 ~ 때문이다. ', '~을/를 들 수 있다. ', '전망된다. ']
      : ['먼저 ', '첫째, ', '둘째, ', '반면에 ', '그러나 ', '따라서 ', '~을/를 통해 ', '~기 위해서는 ', '결론적으로 '];

    const editorHtml = isEssay ? `
      <div class="editor-toolbar">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
          <span class="char-counter" id="charCounter">0 / ${task.minChars}–${task.maxChars}자</span>
          <button class="btn btn-ghost btn-sm" id="toggleWongojiBtn">${state.showWongoji ? 'Скрыть 원고지' : 'Показать 원고지'}</button>
        </div>
        <button class="timer-badge ${state.timerId ? 'running' : ''}" id="timerBtn">${ico('clock', 'ico-sm')} ${formatTimer(state.timerSec)}</button>
      </div>
      <div class="quick-connector-bar" id="quickConnectorBar" aria-label="Быстрые связки">
        <span class="qc-label">Связки:</span>
        ${quickConnectors.map((c) => `<button class="qc-chip ko" type="button" data-insert-conn="${escapeHtml(c)}">${escapeHtml(c.trim())}</button>`).join('')}
      </div>
      <textarea class="korean-editor ko" id="essayInput" rows="${task.type === '54' ? 11 : 6}" autocomplete="off" data-lpignore="true" data-1p-ignore="true" data-bwignore="true" data-form-type="other" placeholder="${task.type === '53' ? 'Начните описание графика в стиле -ㄴ다/는다 (без заголовка)…' : 'Напишите эссе из 4 абзацев (서론 · 본론 1 · 본론 2 · 결론) в стиле -ㄴ다/는다…'}">${escapeHtml(draft)}</textarea>
      <div id="wongojiContainer" style="${state.showWongoji ? '' : 'display:none'}"></div>
    ` : `
      <div class="blank-inputs">
        ${task.blanks.map((b) => `
          <div>
            <label for="blank-${b.key}" style="display:block;font-size:12.5px;font-weight:700;margin-bottom:5px;color:var(--accent)">${escapeHtml(b.label)}</label>
            <input class="korean-input ko" id="blank-${b.key}" type="text" autocomplete="off" data-lpignore="true" data-1p-ignore="true" data-bwignore="true" data-form-type="other" value="${escapeHtml(draft[b.key] || '')}" placeholder="${task.type === '51' ? 'Введите фразу (-습니다 / -(으)십시오)…' : 'Введите фразу (-ㄴ다/는다/이다)…'}" />
          </div>
        `).join('')}
      </div>
    `;

    const SELFCHECK_KEY = 'geulspace_selfcheck_v1';
    const selfCheckItems = {
      '51': [
        'Соблюдён вежливый/официальный стиль (-습니다 / -(으)십시오 / -(으)ㄹ까요?)',
        'Учтены смысл и логика всего объявления / письма',
        'Проверены частицы (을/를, 이/가, 에/에서) и пробелы',
        'Окончание согласовано со знаком в бланке (? или .)'
      ],
      '52': [
        'Строго письменный нейтральный стиль (-ㄴ다/는다/이다)',
        'Нет разговорных окончаний (-아요/어요, -습니다)',
        'Продолжена логическая связка (причина / контраст / вывод)',
        'Использована уместная лексика уровня 4–5급'
      ],
      '53': [
        'Описаны все ключевые годы, цифры и единицы (%, 만, 명)',
        'Указаны тренд, причина и прогноз (추세를 보였다 / 원인 / 전망)',
        'Объём попадает в 200–300자 без заголовка',
        'Только стиль -ㄴ다/는다/이다, нет пробелов перед точкой/запятой',
        'Текст уложен в 1 цельный абзац'
      ],
      '54': [
        'Раскрыты все 3 вопроса задания (без копирования условия)',
        'Чёткая структура: 3–4 абзаца (서론 · 본론 1 · 본론 2 · 결론)',
        'Объём попадает в 600–700자',
        'Только стиль -ㄴ다/는다/이다, нет разговорной лексики (그래서/진짜)',
        'Использованы связки уровня 5–6급 и разные примеры'
      ]
    }[task.type] || [];
    let scAll = {};
    try { scAll = JSON.parse(localStorage.getItem(SELFCHECK_KEY) || '{}') || {}; } catch {}
    const scDone = new Set(Array.isArray(scAll[task.id]) ? scAll[task.id] : []);
    const selfCheckHtml = selfCheckItems.length ? `
      <details class="box">
        <summary>Чек-лист самопроверки NIIED (<span id="selfCheckCount">${scDone.size}</span> / ${selfCheckItems.length})</summary>
        <div class="box-body">
          <div class="selfcheck-list">
            ${selfCheckItems.map((txt, idx) => `
              <label class="selfcheck-row">
                <input type="checkbox" data-sc-idx="${idx}" ${scDone.has(idx) ? 'checked' : ''} />
                <span>${escapeHtml(txt)}</span>
              </label>`).join('')}
          </div>
          <p style="margin:8px 0 0;font-size:12px;color:var(--text-muted)">Сохраняется локально для каждого задания — удобно проверять себя без ИИ.</p>
        </div>
      </details>` : '';

    const modelPlain = typeof task.modelAnswer === 'string'
      ? task.modelAnswer
      : `${task.modelAnswer.a} ${task.modelAnswer.b}`;
    const modelHtml = typeof task.modelAnswer === 'string'
      ? `<p class="prompt-ko ko" style="margin:0">${escapeHtml(task.modelAnswer)}</p>`
      : `<p class="ko" style="margin:0"><strong>㉠:</strong> ${escapeHtml(task.modelAnswer.a)}<br><strong>㉡:</strong> ${escapeHtml(task.modelAnswer.b)}</p>`;

    wrap.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap">
        <div>
          <div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:6px">
            <span class="badge ${task.type === '54' ? 'badge-gold' : 'badge-accent'}">TOPIK II · Q${task.type}</span>
            <span class="badge badge-muted">${task.points} баллов</span>
            <span class="badge badge-muted">${escapeHtml(task.level)}</span>
          </div>
          <h2 style="margin:0;font-size:21px;letter-spacing:-0.015em">${escapeHtml(task.title)}</h2>
          <p style="margin:3px 0 0;font-size:13.5px;color:var(--text-muted)">${escapeHtml(task.subtitle)}</p>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          ${task.isCustom ? `<button class="btn btn-ghost btn-sm" id="deleteTaskBtn" title="Удалить сгенерированное задание">${ico('trash', 'ico-sm')} Удалить</button>` : ''}
          <button class="btn btn-ghost btn-sm" id="clearDraftBtn">Очистить</button>
        </div>
      </div>

      <div class="prompt-box">
        <div class="prompt-ko ko">${task.promptHtml || escapeHtml(task.promptPlain)}</div>
        ${q53SheetHtml || (chartHtml + cuesHtml)}
      </div>

      ${editorHtml}

      <div class="practice-action-bar${isEssay ? '' : ' no-model'}">
        <button class="btn btn-primary" id="offlineCheckBtn">Быстрая проверка (офлайн)</button>
        <button class="btn btn-gold" id="aiGradeBtn">${ico('sparkles')} Проверить с ИИ (развёрнуто)</button>
        <button class="btn btn-secondary" id="copyPromptBtn">${ico('copy')} Скопировать промпт</button>
        ${isEssay ? '<button class="btn btn-secondary" id="insertModelBtn">Вставить эталон</button>' : ''}
      </div>

      <details class="box">
        <summary>Подсказки к заданию (${task.hints.length})</summary>
        <div class="box-body">
          <ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:5px">
            ${task.hints.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
          </ul>
        </div>
      </details>

      ${selfCheckHtml}

      <details class="box">
        <summary>Эталонный ответ и разбор</summary>
        <div class="box-body">
          <div style="display:flex;justify-content:flex-end;gap:6px;margin-bottom:8px;flex-wrap:wrap">
            <button class="btn btn-ghost btn-sm" id="speakModelBtn" type="button">${ico('volume', 'ico-sm')} Озвучить эталон</button>
            <button class="btn btn-ghost btn-sm" id="compareModelBtn" type="button">Сравнить с моим текстом</button>
          </div>
          ${modelHtml}
          <div id="modelCompareBox" style="display:none;margin-top:10px"></div>
          <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border);font-size:13.5px;color:var(--text-muted);white-space:pre-line">${escapeHtml(task.explanation)}</div>
        </div>
      </details>

      <details class="box" id="hanjaDrawerBox">
        <summary>한자 Разбор слов из задания и вашего текста</summary>
        <div class="box-body" id="hanjaInTaskBody"></div>
      </details>

      <div id="feedbackContainer"></div>
    `;

    // Bind controls
    const delBtn = document.getElementById('deleteTaskBtn');
    if (delBtn) {
      delBtn.addEventListener('click', () => deleteCustomTaskById(task.id));
    }

    document.getElementById('clearDraftBtn').addEventListener('click', () => {
      touchDraft(task.id, isEssay ? '' : { a: '', b: '' });
      renderWorkspace();
      renderTaskList();
      showToast('Черновик очищен');
    });

    if (isEssay) {
      const textarea = document.getElementById('essayInput');
      const updateLive = (persist = true) => {
        const val = textarea.value;
        if (persist) touchDraft(task.id, val);

        const count = window.Wongoji.countChars(val);
        const counter = document.getElementById('charCounter');
        counter.textContent = `${count} / ${task.minChars}–${task.maxChars}자`;
        counter.classList.remove('ok', 'warn', 'err');
        if (count >= task.minChars && count <= task.maxChars) counter.classList.add('ok');
        else if (count >= task.minChars * 0.7 && count <= task.maxChars * 1.15) counter.classList.add('warn');
        else if (count > 0) counter.classList.add('err');

        if (state.showWongoji) {
          const wg = window.Wongoji.renderHtml(val);
          document.getElementById('wongojiContainer').innerHTML = `<div class="wongoji-panel">${wg.html}</div>`;
        }
        renderHanjaDrawer(task);
      };
      textarea.addEventListener('input', () => updateLive(true));
      updateLive(false);

      document.getElementById('toggleWongojiBtn').addEventListener('click', () => {
        state.showWongoji = !state.showWongoji;
        document.getElementById('wongojiContainer').style.display = state.showWongoji ? '' : 'none';
        document.getElementById('toggleWongojiBtn').textContent = state.showWongoji ? 'Скрыть 원고지' : 'Показать 원고지';
        if (state.showWongoji) updateLive(false);
      });

      document.getElementById('timerBtn').addEventListener('click', toggleTimer);

      wrap.querySelectorAll('[data-insert-conn]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const snippet = btn.dataset.insertConn || '';
          const s = textarea.selectionStart ?? textarea.value.length;
          const e = textarea.selectionEnd ?? textarea.value.length;
          const before = textarea.value.slice(0, s);
          const after = textarea.value.slice(e);
          const needSp = before.length > 0 && !/[\s\n]$/.test(before) && !snippet.startsWith(' ');
          textarea.value = before + (needSp ? ' ' : '') + snippet + after;
          const pos = (before + (needSp ? ' ' : '') + snippet).length;
          textarea.focus();
          textarea.setSelectionRange(pos, pos);
          updateLive(true);
        });
      });

      const insertBtn = document.getElementById('insertModelBtn');
      if (insertBtn) {
        insertBtn.addEventListener('click', () => {
          textarea.value = task.modelAnswer;
          updateLive(true);
          showToast('Эталон вставлен — попробуйте проверить его!');
        });
      }
    } else {
      task.blanks.forEach((b) => {
        const inp = document.getElementById(`blank-${b.key}`);
        inp.addEventListener('input', () => {
          const cur = getDraftFor(task);
          cur[b.key] = inp.value;
          touchDraft(task.id, cur);
        });
      });
    }

    wrap.querySelectorAll('[data-sc-idx]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const idx = Number(cb.dataset.scIdx);
        if (cb.checked) scDone.add(idx);
        else scDone.delete(idx);
        scAll[task.id] = Array.from(scDone);
        try { localStorage.setItem(SELFCHECK_KEY, JSON.stringify(scAll)); } catch {}
        const cntEl = document.getElementById('selfCheckCount');
        if (cntEl) cntEl.textContent = String(scDone.size);
      });
    });

    document.getElementById('speakModelBtn')?.addEventListener('click', (e) => {
      speakKorean(modelPlain, e.currentTarget);
    });

    document.getElementById('compareModelBtn')?.addEventListener('click', () => {
      const box = document.getElementById('modelCompareBox');
      if (!box) return;
      if (box.style.display === 'block') { box.style.display = 'none'; return; }
      const d = getDraftFor(task);
      const userTxt = typeof d === 'string' ? d : `${d.a || ''} ${d.b || ''}`;
      const stop = new Set(['있다', '없다', '하다', '되다', '이다', '것이다', '수있는', '대한', '통해', '위해', '따르면', '그리고', '그러나', '따라서', '때문이다', '때문에']);
      const toks = Array.from(new Set((modelPlain.match(/[가-힣]{2,}/g) || []).filter((w) => !stop.has(w)))).slice(0, 24);
      const used = toks.filter((w) => userTxt.includes(w.slice(0, 2)));
      const missed = toks.filter((w) => !used.includes(w));
      const pct = toks.length ? Math.round((used.length / toks.length) * 100) : 0;
      box.innerHTML = `
        <div class="card-subtle" style="padding:10px 12px">
          <div style="font-size:12.5px;font-weight:700;margin-bottom:6px">Совпадение ключевых слов с эталоном: <span style="color:var(--accent)">${pct}%</span> (${used.length} / ${toks.length})</div>
          ${used.length ? `<div class="model-overlap-chips">${used.map((w) => `<span class="ov-chip ok ko">${escapeHtml(w)}</span>`).join('')}</div>` : ''}
          ${missed.length ? `<div style="font-size:11.5px;color:var(--text-muted);margin:8px 0 4px">Можно усилить словами из эталона:</div><div class="model-overlap-chips">${missed.slice(0, 14).map((w) => `<span class="ov-chip miss ko">${escapeHtml(w)}</span>`).join('')}</div>` : ''}
        </div>`;
      box.style.display = 'block';
    });

    document.getElementById('offlineCheckBtn').addEventListener('click', () => {
      const res = window.GeulAI.analyzeOffline(task, getDraftFor(task));
      state.lastOffline[task.id] = res;
      renderFeedback(task);
      showToast('Офлайн-проверка выполнена');
    });

    document.getElementById('copyPromptBtn').addEventListener('click', async () => {
      const prompt = window.GeulAI.buildPrompt(task, getDraftFor(task));
      try {
        await navigator.clipboard.writeText(prompt);
        showToast('Промпт скопирован! Вставьте в ChatGPT / Gemini');
      } catch {
        showToast('Не удалось скопировать автоматически');
      }
    });

    document.getElementById('aiGradeBtn').addEventListener('click', async () => {
      if (!window.GeulAI.isConfigured()) {
        openAiModal();
        showToast('Добавьте API-ключ для живой проверки ИИ');
        return;
      }
      const btn = document.getElementById('aiGradeBtn');
      btn.disabled = true;
      let elapsed = 0;
      btn.innerHTML = '<span class="spinner"></span> Проверяю… 0с';
      const tick = setInterval(() => {
        elapsed++;
        btn.innerHTML = `<span class="spinner"></span> Проверяю… ${elapsed}с`;
      }, 1000);
      try {
        const answer = getDraftFor(task);
        state.lastOffline[task.id] = window.GeulAI.analyzeOffline(task, answer);
        const res = await window.GeulAI.gradeWithAI(task, answer);
        const md = typeof res === 'string' ? res : res.text;
        const tokens = typeof res === 'object' ? res.tokens : null;
        const cached = typeof res === 'object' ? Boolean(res.cached) : false;
        const score = window.GeulAI.extractScore ? window.GeulAI.extractScore(md, task.points) : null;
        state.lastAI[task.id] = md;
        if (!cached) {
          const arr = state.history[task.id] || [];
          arr.unshift({ at: new Date().toISOString(), md, score, maxPoints: task.points, tokens });
          state.history[task.id] = arr.slice(0, 10);
          state.historyIndex[task.id] = 0;
          saveJson(HISTORY_KEY, state.history);
          updateHomeStats();
        }
        renderFeedback(task);
        renderTaskList();
        showToast(cached ? 'Взято из кэша (0 токенов)' : (tokens ? `ИИ-разбор готов (${tokens} ток.)` : 'ИИ-разбор готов!'));
      } catch (err) {
        showToast(err.message || 'Ошибка ИИ-проверки');
        const box = document.getElementById('feedbackContainer');
        box.innerHTML = `<div class="feedback-panel"><div class="check-item err">${ico('alert')}<span>${escapeHtml(err.message || String(err))}</span></div></div>`;
      } finally {
        clearInterval(tick);
        btn.disabled = false;
        btn.innerHTML = `${ico('sparkles')} Проверить с ИИ (развёрнуто)`;
      }
    });

    renderFeedback(task);
    renderHanjaDrawer(task);
  }

  function renderFeedback(task) {
    const container = document.getElementById('feedbackContainer');
    if (!container) return;
    const off = state.lastOffline[task.id];
    const histArr = Array.isArray(state.history[task.id]) ? state.history[task.id] : [];
    const activeIdx = Math.min(state.historyIndex[task.id] || 0, Math.max(0, histArr.length - 1));
    const activeEntry = histArr[activeIdx];
    const aiMd = activeEntry?.md || state.lastAI[task.id];
    if (!off && !aiMd) { container.innerHTML = ''; return; }

    let html = '<div class="feedback-panel">';
    if (off) {
      const est = typeof off.stats?.estScore === 'number' && off.stats?.maxPoints
        ? `<span class="badge badge-accent">Ориентир: ${off.stats.estScore} / ${off.stats.maxPoints}</span>`
        : '';
      const ov = typeof off.stats?.overlapPct === 'number' && off.stats.overlapPct > 0
        ? `<span class="badge badge-muted">С эталоном: ${off.stats.overlapPct}%</span>`
        : '';
      html += `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px">
        <h3 style="margin:0;font-size:15px">Офлайн-диагностика</h3>
        <div style="display:flex;gap:6px;flex-wrap:wrap">${est}${ov}</div>
      </div>`;
      html += `<div class="check-list">${off.checks.map((c) => {
        const icoHtml = c.level === 'ok' ? ico('checkCircle') : c.level === 'err' ? ico('xCircle') : c.level === 'warn' ? ico('alert') : ico('info');
        return `<div class="check-item ${c.level}">${icoHtml}<span>${escapeHtml(c.text)}</span></div>`;
      }).join('')}</div>`;
    }
    if (aiMd) {
      const scoreVal = typeof activeEntry?.score === 'number'
        ? activeEntry.score
        : (window.GeulAI?.extractScore ? window.GeulAI.extractScore(aiMd, task.points) : null);
      const maxPts = activeEntry?.maxPoints || task.points;
      const scoreBadge = scoreVal !== null ? `<span class="badge badge-accent">${scoreVal} / ${maxPts}</span>` : '';
      const dateStr = activeEntry?.at ? new Date(activeEntry.at).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
      const historyPills = histArr.length > 1
        ? `<div style="display:flex;gap:5px;flex-wrap:wrap;margin:8px 0 10px">${histArr.map((item, idx) => {
            const sc = typeof item.score === 'number' ? ` (${item.score})` : '';
            return `<button class="pill ${idx === activeIdx ? 'active' : ''}" data-hist-idx="${idx}">#${histArr.length - idx}${sc}</button>`;
          }).join('')}</div>`
        : '';

      html += `<div class="card-subtle mt-16">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
            <span class="badge badge-gold">${ico('sparkles', 'ico-sm')} Развёрнутый разбор ИИ</span>
            ${scoreBadge}
          </div>
          <span style="font-size:11.5px;color:var(--text-muted)">${activeEntry?.tokens ? `${ico('zap', 'ico-sm')} ${activeEntry.tokens} ток. · ` : ''}${dateStr ? `${dateStr} · ` : ''}Сохранено локально</span>
        </div>
        ${historyPills}
        <div class="ai-markdown">${window.GeulAI.renderMarkdown(aiMd)}</div>
      </div>`;
    }
    html += '</div>';
    container.innerHTML = html;

    container.querySelectorAll('[data-hist-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.historyIndex[task.id] = Number(btn.dataset.histIdx);
        renderFeedback(task);
      });
    });
  }

  // Handbook rendering (uniform cards opening a clean modal popup)
  function openHbModal({ title, badgeHtml, subtitle, bullets, example, formula }) {
    const modal = document.getElementById('hbModal');
    const titleEl = document.getElementById('hbModalTitle');
    const badgeEl = document.getElementById('hbModalBadge');
    const bodyEl = document.getElementById('hbModalBody');
    if (!modal || !bodyEl) return;
    if (titleEl) titleEl.textContent = title || 'Подробнее';
    if (badgeEl) badgeEl.innerHTML = badgeHtml || '';
    bodyEl.innerHTML = `
      ${subtitle ? `<p style="margin:0 0 12px;font-size:14px;color:var(--text-muted)">${escapeHtml(subtitle)}</p>` : ''}
      ${formula ? `<div class="blueprint-formula ko" style="margin:0 0 12px;font-size:13px">${escapeHtml(formula)}</div>` : ''}
      ${bullets && bullets.length ? `<ul style="margin:0 0 14px;padding-left:18px;font-size:14px;line-height:1.55;display:flex;flex-direction:column;gap:6px">${bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join('')}</ul>` : ''}
      ${example ? `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:5px">
          <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--text-muted)">Пример (клик — копировать)</div>
          <button class="tts-btn" id="hbModalTtsBtn" type="button" title="Озвучить по-корейски" aria-label="Озвучить">${ico('volume', 'ico-sm')}</button>
        </div>
        <div class="example-card ko" id="hbModalExample" style="font-size:14.5px;line-height:1.6">${escapeHtml(example)}</div>` : ''}
      <div style="display:flex;justify-content:flex-end;margin-top:16px">
        <button class="btn btn-primary btn-sm" id="hbModalCloseBtn">Закрыть</button>
      </div>
    `;
    modal.classList.add('open');
    document.getElementById('hbModalCloseBtn')?.addEventListener('click', () => modal.classList.remove('open'));
    document.getElementById('hbModalTtsBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      speakKorean(example, e.currentTarget);
    });
    document.getElementById('hbModalExample')?.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(example); showToast('Пример скопирован'); }
      catch { showToast('Скопировано'); }
    });
  }

  function renderHandbook() {
    const scoringEl = document.getElementById('hbScoring');
    scoringEl.innerHTML = (handbook.scoring || []).map((s, idx) => `
      <button type="button" class="card-subtle hb-card-btn" data-hb-score="${idx}">
        <div style="display:flex;justify-content:space-between;align-items:center;width:100%;gap:8px">
          <strong style="color:var(--accent);font-size:15px">${escapeHtml(s.q)}</strong>
          <span class="badge badge-gold">${escapeHtml(s.pts)}</span>
        </div>
        <div style="font-size:12.5px;color:var(--text-muted);margin-top:6px;line-height:1.45">${escapeHtml(s.desc)}</div>
        <span class="hb-details-more">Подробнее →</span>
      </button>`).join('');
    scoringEl.querySelectorAll('[data-hb-score]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const s = (handbook.scoring || [])[Number(btn.dataset.hbScore)];
        if (!s) return;
        openHbModal({
          title: `${s.q} · Критерии NIIED`,
          badgeHtml: `<span class="badge badge-gold">${escapeHtml(s.pts)}</span>`,
          subtitle: s.desc,
          bullets: s.details,
          example: s.sample
        });
      });
    });

    document.getElementById('hbPillars').innerHTML = (handbook.pillars || []).map((p) => `
      <div class="rubric-card">
        <h4>${escapeHtml(p.name)}</h4>
        <div style="font-weight:700;font-size:14px;margin-bottom:4px">${escapeHtml(p.ru)}</div>
        <p style="margin:0;font-size:12.5px;color:var(--text-muted)">${escapeHtml(p.note)}</p>
      </div>`).join('');

    const renderBlueprint = (el, items, isGold, groupLabel) => {
      if (!el) return;
      el.innerHTML = (items || []).map((b, idx) => `
        <button type="button" class="blueprint-step ${isGold ? 'gold' : ''} hb-card-btn" data-hb-bp="${idx}">
          <div class="blueprint-step-head">
            <span class="blueprint-num ${isGold ? 'ko' : ''}">${isGold ? escapeHtml(b.step) : `Шаг ${escapeHtml(b.step)}`}</span>
            <span class="blueprint-chars">${escapeHtml(b.chars)}</span>
          </div>
          <div class="blueprint-title ko">${escapeHtml(b.name)}</div>
          <div class="blueprint-desc">${escapeHtml(b.desc)}</div>
          <div class="blueprint-formula ko">${escapeHtml(b.formula)}</div>
          <span class="hb-details-more">Подробнее и пример →</span>
        </button>`).join('');
      el.querySelectorAll('[data-hb-bp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const b = (items || [])[Number(btn.dataset.hbBp)];
          if (!b) return;
          openHbModal({
            title: `${groupLabel} · ${isGold ? b.step : `Шаг ${b.step}`} (${b.name})`,
            badgeHtml: `<span class="badge ${isGold ? 'badge-gold' : 'badge-accent'}">${escapeHtml(b.chars)}</span>`,
            subtitle: b.desc,
            formula: b.formula,
            bullets: b.tips,
            example: b.example
          });
        });
      });
    };

    renderBlueprint(document.getElementById('hbQ53Blueprint'), handbook.q53Blueprint, false, 'Q53');
    renderBlueprint(document.getElementById('hbQ54Blueprint'), handbook.q54Blueprint, true, 'Q54');

    const hbModal = document.getElementById('hbModal');
    if (hbModal && !hbModal.dataset.bound) {
      hbModal.dataset.bound = '1';
      document.getElementById('closeHbModal')?.addEventListener('click', () => hbModal.classList.remove('open'));
      hbModal.addEventListener('click', (e) => { if (e.target.id === 'hbModal') hbModal.classList.remove('open'); });
    }

    const styleTbl = document.getElementById('hbStyleCompare');
    if (styleTbl) {
      styleTbl.innerHTML = `
        <table class="style-table">
          <thead><tr><th>Разговорный (구어체)</th><th>Письменный (문어체)</th><th>Когда использовать</th></tr></thead>
          <tbody>
            ${(handbook.styleCompare || []).map((row) => `
              <tr>
                <td class="ko" style="color:var(--err);font-weight:500">${escapeHtml(row.spoken)}</td>
                <td class="ko" style="color:var(--ok);font-weight:700">${escapeHtml(row.written)}</td>
                <td style="color:var(--text-muted)">${escapeHtml(row.note)}</td>
              </tr>`).join('')}
          </tbody>
        </table>`;
    }

    document.getElementById('hbWongojiRules').innerHTML = (handbook.wongojiRules || []).map((r) => `
      <div class="card-subtle">
        <h4 style="margin:0 0 4px;font-size:14px">${escapeHtml(r.title)}</h4>
        <p style="margin:0;font-size:13px;color:var(--text-muted)">${escapeHtml(r.text)}</p>
      </div>`).join('');

    const bindCopy = (selector) => {
      document.querySelectorAll(selector).forEach((el) => {
        el.addEventListener('click', async () => {
          try { await navigator.clipboard.writeText(el.dataset.copy); showToast(`Скопировано: ${el.dataset.copy}`); }
          catch { showToast(el.dataset.copy); }
        });
      });
    };

    const renderGroupedPhrases = (el, items, badgeClass) => {
      if (!el) return;
      const groups = new Map();
      (items || []).forEach((p) => {
        const key = p.cat || 'Другое';
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(p);
      });
      el.innerHTML = Array.from(groups.entries()).map(([cat, list]) => `
        <div class="phrase-group">
          <div class="phrase-group-head">
            <span class="badge ${badgeClass}">${escapeHtml(cat)}</span>
            <span style="font-size:11.5px;color:var(--text-muted)">${list.length}</span>
          </div>
          <div class="phrase-grid">
            ${list.map((p) => `
              <div class="phrase-card" data-copy="${escapeHtml(p.ko)}">
                <div class="phrase-ko ko">${escapeHtml(p.ko)}</div>
                <div class="phrase-ru">${escapeHtml(p.ru)}</div>
                ${p.ex ? `<div class="phrase-ex ko">${escapeHtml(p.ex)}</div>` : ''}
              </div>`).join('')}
          </div>
        </div>`).join('');
    };

    renderGroupedPhrases(document.getElementById('hbQ53Phrases'), handbook.q53Phrases, 'badge-accent');
    renderGroupedPhrases(document.getElementById('hbQ54Connectors'), handbook.q54Connectors, 'badge-gold');
    renderGroupedPhrases(document.getElementById('hbConnectorsBank'), handbook.connectorsBank, 'badge-accent');
    bindCopy('.phrase-card, [data-copy].example-card');

    document.getElementById('hbCommonErrors').innerHTML = (handbook.commonErrors || []).map((e) => `
      <div class="check-item warn" style="flex-direction:column;gap:4px">
        <div class="ko"><strong style="color:var(--err)">${ico('x', 'ico-sm')} ${escapeHtml(e.bad)}</strong> → <strong style="color:var(--ok)">${ico('check', 'ico-sm')} ${escapeHtml(e.good)}</strong></div>
        <div style="font-size:12.5px;color:var(--text-muted)">${escapeHtml(e.why)}</div>
      </div>`).join('');

    const srcBox = document.getElementById('hbSourcesBox');
    if (srcBox && handbook.sources) {
      srcBox.innerHTML = (handbook.sources || []).map((s) => `<span class="badge badge-muted">${escapeHtml(s)}</span>`).join('');
    }
  }

  // Reusable compact page-based pagination (← 1 2 3 … →)
  function renderPagination(elOrId, page, totalPages, onPage) {
    const el = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
    if (!el) return;
    if (totalPages <= 1) { el.innerHTML = ''; return; }
    const nums = [];
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || Math.abs(i - page) <= 1) nums.push(i);
      else if (nums[nums.length - 1] !== '…') nums.push('…');
    }
    el.innerHTML = `
      <div style="display:flex;justify-content:center;align-items:center;gap:6px;flex-wrap:wrap">
        <button class="pill" data-pg="${page - 1}" ${page <= 1 ? 'disabled style="opacity:.4;cursor:default"' : ''}>←</button>
        ${nums.map((n) => n === '…'
          ? `<span style="color:var(--text-muted);font-size:12px;padding:0 3px">…</span>`
          : `<button class="pill ${n === page ? 'active' : ''}" data-pg="${n}">${n}</button>`
        ).join('')}
        <button class="pill" data-pg="${page + 1}" ${page >= totalPages ? 'disabled style="opacity:.4;cursor:default"' : ''}>→</button>
      </div>`;
    el.querySelectorAll('[data-pg]').forEach((btn) => {
      if (btn.disabled) return;
      btn.addEventListener('click', () => onPage(Number(btn.dataset.pg)));
    });
  }

  // Lightweight "Already Known" (Знаю) tracker for Grammar & Extra Dictionaries (NOT Hanja)
  const KNOWN_KEY = 'geulspace_known_v1';
  function loadKnownState() {
    try {
      const raw = JSON.parse(localStorage.getItem(KNOWN_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        return {
          g: Array.isArray(raw.g) ? raw.g : [],
          d: Array.isArray(raw.d) ? raw.d : [],
          updatedAt: raw.updatedAt || ''
        };
      }
    } catch {}
    return { g: [], d: [], updatedAt: '' };
  }
  function isKnownItem(bucket, id) {
    if (!id) return false;
    return loadKnownState()[bucket]?.includes(id) || false;
  }
  function toggleKnownItem(bucket, id) {
    if (!id) return false;
    const st = loadKnownState();
    const list = new Set(st[bucket] || []);
    let nowKnown = false;
    if (list.has(id)) {
      list.delete(id);
    } else {
      list.add(id);
      nowKnown = true;
    }
    st[bucket] = Array.from(list);
    st.updatedAt = new Date().toISOString();
    try { localStorage.setItem(KNOWN_KEY, JSON.stringify(st)); } catch {}
    pushCloudNow();
    return nowKnown;
  }

  // Shared search normalization & relevance helpers
  function normSearchText(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/\(으\)/g, '으')
      .replace(/[()[\]{}~·•]/g, ' ')
      .replace(/[-_–—/]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function normCompact(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/\(.*?\)/g, '')
      .replace(/[\s\-_–—/~·•.,!?'"()]/g, '');
  }
  function scoreGrammarMatch(g, q) {
    if (!q) return 1;
    const nq = normSearchText(q);
    const cq = normCompact(q);
    const pat = String(g.pattern || '').toLowerCase();
    const npat = normSearchText(pat);
    const cpat = normCompact(pat);
    const mru = String(g.meaningRu || '').toLowerCase();
    const usage = String(g.usage || '').toLowerCase();
    const cat = String(g.categoryLabel || '').toLowerCase();

    if (pat === q || (cq && cpat === cq)) return 1000;
    if (pat.startsWith(q) || (nq && npat.startsWith(nq)) || (cq && cpat.startsWith(cq))) return 800;
    if (pat.includes(q) || (nq && npat.includes(nq)) || (cq && cpat.includes(cq))) return 650;
    if (mru.startsWith(q)) return 500;
    if (mru.includes(q)) return 420;
    if (usage.includes(q) || (nq && normSearchText(usage).includes(nq))) return 320;
    if (cat.includes(q)) return 260;
    if ((g.explanation || '').toLowerCase().includes(q)) return 200;
    if ((g.examTip || '').toLowerCase().includes(q)) return 170;
    if ((g.formula || []).some((f) => `${f.cond || ''} ${f.form || ''} ${f.ex || ''}`.toLowerCase().includes(q))) return 150;
    if ((g.nuances || []).some((n) => `${n.label || ''} ${n.value || ''}`.toLowerCase().includes(q))) return 130;
    if ((g.pitfalls || []).some((p) => `${p.bad || ''} ${p.good || ''} ${p.why || ''}`.toLowerCase().includes(q))) return 120;
    if ((g.exampleKo || '').toLowerCase().includes(q) || (g.exampleRu || '').toLowerCase().includes(q)) return 100;
    if ((g.examples || []).some((ex) => `${ex.ko || ''} ${ex.ru || ''} ${ex.tag || ''}`.toLowerCase().includes(q))) return 90;
    return 0;
  }

  // Grammar Explorer (문법) with pagination + dedicated full-screen lesson view
  function getFilteredGrammar() {
    const q = (document.getElementById('grammarSearch')?.value || '').trim().toLowerCase();
    const lvl = document.getElementById('grammarLevelFilter')?.value || 'all';
    const tag = document.getElementById('grammarTagFilter')?.value || 'all';
    const pos = document.getElementById('grammarPosFilter')?.value || 'all';
    const sortBy = document.getElementById('grammarSort')?.value || 'default';
    const scored = [];
    for (const g of grammarList) {
      if (state.grammarCategory === 'new') {
        if (!NEW_GRAMMAR_SET.has(g.id)) continue;
      } else if (state.grammarCategory === 'known') {
        if (!isKnownItem('g', g.id)) continue;
      } else if (state.grammarCategory === 'unseen') {
        if (isKnownItem('g', g.id)) continue;
      } else if (state.grammarCategory !== 'all' && g.category !== state.grammarCategory) continue;
      if (lvl !== 'all' && g.level !== lvl) continue;
      if (tag !== 'all' && !(g.examples || []).some((ex) => (ex.tag || '').includes(tag))) continue;
      if (pos !== 'all') {
        const u = String(g.usage || '');
        const re = new RegExp(`\\b${pos}\\b`);
        if (!re.test(u)) continue;
      }
      const sc = scoreGrammarMatch(g, q);
      if (sc <= 0) continue;
      scored.push({ g, sc });
    }
    const lvlRank = (l) => (l === '3–4급' ? 1 : l === '4–5급' ? 2 : l === '5–6급' ? 3 : 9);
    const cleanKo = (s) => String(s || '').replace(/^[-(\s~으]+/, '');
    if (sortBy === 'default' && q) {
      scored.sort((a, b) => (b.sc - a.sc) || (lvlRank(a.g.level) - lvlRank(b.g.level)));
    }
    const list = scored.map((x) => x.g);
    if (sortBy === 'level-asc') list.sort((a, b) => lvlRank(a.level) - lvlRank(b.level));
    else if (sortBy === 'level-desc') list.sort((a, b) => lvlRank(b.level) - lvlRank(a.level));
    else if (sortBy === 'ko-asc') list.sort((a, b) => cleanKo(a.pattern).localeCompare(cleanKo(b.pattern), 'ko'));
    else if (sortBy === 'ru-asc') list.sort((a, b) => String(a.meaningRu || '').localeCompare(String(b.meaningRu || ''), 'ru'));
    else if (sortBy === 'ex-desc') list.sort((a, b) => (b.examples || []).length - (a.examples || []).length);
    return list;
  }

  function closeGrammarDetail() {
    state.activeGrammarId = null;
    const listView = document.getElementById('grammarListView');
    const detailView = document.getElementById('grammarDetailView');
    if (listView) listView.style.display = '';
    if (detailView) { detailView.style.display = 'none'; detailView.innerHTML = ''; }
  }

  function openGrammarDetail(id, opts = {}) {
    const listView = document.getElementById('grammarListView');
    const detailView = document.getElementById('grammarDetailView');
    const g = grammarList.find((item) => item.id === id);
    if (!g || !detailView || !listView) return;
    state.activeGrammarId = g.id;
    markGrammarSeen(g.id);

    const pool = grammarList;
    const idx = pool.findIndex((item) => item.id === g.id);
    const prevItem = idx > 0 ? pool[idx - 1] : null;
    const nextItem = idx < pool.length - 1 ? pool[idx + 1] : null;
    const examples = (g.examples && g.examples.length) ? g.examples : [{ ko: g.exampleKo, ru: g.exampleRu, tag: 'пример' }];

    const formulaHtml = (g.formula && g.formula.length) ? `
      <div class="card mt-16">
        <div class="section-head" style="margin-bottom:6px">
          <h3 style="margin:0;font-size:16px">Схема присоединения</h3>
          <span class="badge badge-muted">${escapeHtml(g.usage)}</span>
        </div>
        <div class="formula-grid">
          ${g.formula.map((f) => `
            <div class="formula-node">
              <div class="formula-cond">${escapeHtml(f.cond)}</div>
              <div class="formula-rule ko">${escapeHtml(f.form)}</div>
              <div class="formula-ex ko">${escapeHtml(f.ex)}</div>
            </div>`).join('')}
        </div>
      </div>` : '';

    const nuancesHtml = (g.nuances && g.nuances.length) ? `
      <div class="card mt-16">
        <div class="section-head" style="margin-bottom:8px">
          <h3 style="margin:0;font-size:16px">Нюансы и ограничения использования</h3>
          <span>Время · подлежащее · части речи</span>
        </div>
        <div class="nuance-grid">
          ${g.nuances.map((n) => {
            const k = n.kind || 'info';
            const nIco = k === 'ok' ? 'checkCircle' : (k === 'err' ? 'xCircle' : (k === 'warn' ? 'alert' : 'info'));
            return `
              <div class="nuance-item ${k}">
                ${ico(nIco, 'ico-sm')}
                <div>
                  <span class="nuance-label">${escapeHtml(n.label)}</span>
                  <span>${escapeHtml(n.value)}</span>
                </div>
              </div>`;
          }).join('')}
        </div>
      </div>` : '';

    const pitfallsHtml = (g.pitfalls && g.pitfalls.length) ? `
      <div class="card mt-16">
        <h3 style="margin:0 0 10px;font-size:16px">Частые ошибки и ловушки</h3>
        <div class="check-list" style="margin-top:0">
          ${g.pitfalls.map((p) => `
            <div class="check-item warn" style="flex-direction:column;gap:4px">
              <div class="ko"><strong style="color:var(--err)">${ico('x', 'ico-sm')} ${escapeHtml(p.bad)}</strong> → <strong style="color:var(--ok)">${ico('check', 'ico-sm')} ${escapeHtml(p.good)}</strong></div>
              <div style="font-size:13px;color:var(--text-muted)">${escapeHtml(p.why)}</div>
            </div>`).join('')}
        </div>
      </div>` : '';

    const compareHtml = (g.compare && g.compare.length) ? `
      <div class="card mt-16">
        <h3 style="margin:0 0 10px;font-size:16px">Сравнение с похожими конструкциями</h3>
        <div class="grid-2">
          ${g.compare.map((c) => `
            <button class="compare-chip" data-open-grammar="${escapeHtml(c.id || '')}">
              <strong class="ko" style="color:var(--accent);font-size:15px">${escapeHtml(c.pattern)}</strong>
              <span style="font-size:12.5px;color:var(--text-muted)">${escapeHtml(c.nuance)}</span>
            </button>`).join('')}
        </div>
      </div>` : '';

    detailView.innerHTML = `
      <div class="card hero-card">
        <div class="grammar-detail-head">
          <button class="btn btn-secondary btn-sm" id="grammarBackBtn">← Назад к списку</button>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <button class="known-toggle-btn${isKnownItem('g', g.id) ? ' active' : ''}" id="grammarKnownBtn" type="button">${ico('check', 'ico-sm')}<span>${isKnownItem('g', g.id) ? 'Знаю' : 'Отметить «Знаю»'}</span></button>
            <button class="btn btn-ghost btn-sm" id="grammarCopyPatternBtn">${ico('copy', 'ico-sm')} Копировать</button>
            <button class="btn btn-gold btn-sm" id="grammarDetailSrsBtn">${ico('layers', 'ico-sm')} Повторять в SRS</button>
          </div>
        </div>
        <div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:8px">
          <span class="badge badge-gold">${escapeHtml(g.categoryLabel)}</span>
          ${g.level ? `<span class="badge badge-accent">${escapeHtml(g.level)}</span>` : ''}
          ${g.register ? `<span class="badge badge-muted">${escapeHtml(g.register)}</span>` : ''}
        </div>
        <h2 class="ko" style="margin:0 0 6px;font-size:clamp(24px,4vw,34px);color:var(--accent);letter-spacing:-0.02em">${escapeHtml(g.pattern)}</h2>
        <div style="font-size:17px;font-weight:600;margin-bottom:10px">${escapeHtml(g.meaningRu)}</div>
        <p style="margin:0;font-size:14.5px;line-height:1.65;color:var(--text)">${escapeHtml(g.explanation || g.examTip)}</p>
      </div>

      ${formulaHtml}
      ${nuancesHtml}

      <div class="card mt-16">
        <div class="section-head" style="margin-bottom:8px">
          <h3 style="margin:0;font-size:16px">Примеры использования (${examples.length})</h3>
          <span>Нажмите на пример, чтобы скопировать</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px">
          ${examples.map((ex, i) => `
            <div class="example-card" data-copy-ex="${escapeHtml(ex.ko)}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                  <span class="badge badge-accent">Пример ${i + 1}</span>
                  ${ex.tag ? `<span class="badge badge-muted">${escapeHtml(ex.tag)}</span>` : ''}
                </div>
                <button class="tts-btn" type="button" data-tts-ko="${escapeHtml(ex.ko)}" title="Озвучить по-корейски" aria-label="Озвучить">${ico('volume', 'ico-sm')}</button>
              </div>
              <div class="ko" style="font-size:15.5px;font-weight:500;line-height:1.6">${escapeHtml(ex.ko)}</div>
              <div style="font-size:13.5px;color:var(--text-muted);margin-top:4px">${escapeHtml(ex.ru)}</div>
            </div>`).join('')}
        </div>
      </div>

      <div class="card mt-16" style="background:var(--accent-soft);border-color:rgba(29,86,97,0.25)">
        <div style="display:flex;gap:10px;align-items:flex-start">
          <span style="color:var(--accent);margin-top:2px">${ico('lightbulb', 'ico-lg')}</span>
          <div>
            <strong style="display:block;font-size:14px;margin-bottom:3px">Совет для TOPIK II</strong>
            <span style="font-size:13.5px;color:var(--text)">${escapeHtml(g.examTip)}</span>
          </div>
        </div>
      </div>

      ${pitfallsHtml}
      ${compareHtml}

      <div class="grammar-nav-footer">
        ${prevItem ? `<button class="btn btn-secondary btn-sm" data-open-grammar="${escapeHtml(prevItem.id)}">← ${escapeHtml(prevItem.pattern)}</button>` : '<span></span>'}
        ${nextItem ? `<button class="btn btn-secondary btn-sm" data-open-grammar="${escapeHtml(nextItem.id)}">${escapeHtml(nextItem.pattern)} →</button>` : '<span></span>'}
      </div>
    `;

    listView.style.display = 'none';
    detailView.style.display = 'block';
    if (!opts.preserveScroll) window.scrollTo({ top: 0, behavior: 'smooth' });

    document.getElementById('grammarBackBtn')?.addEventListener('click', () => {
      closeGrammarDetail();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    document.getElementById('grammarKnownBtn')?.addEventListener('click', (e) => {
      const now = toggleKnownItem('g', g.id);
      const btn = e.currentTarget;
      btn.classList.toggle('active', now);
      const sp = btn.querySelector('span');
      if (sp) sp.textContent = now ? 'Знаю' : 'Отметить «Знаю»';
      btn.blur();
      showToast(now ? 'Отмечено как «Знаю»' : 'Возвращено в изучение');
    });
    document.getElementById('grammarCopyPatternBtn')?.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(g.pattern); showToast(`Скопировано: ${g.pattern}`); }
      catch { showToast(g.pattern); }
    });
    document.getElementById('grammarDetailSrsBtn')?.addEventListener('click', () => {
      document.getElementById('openSrsGrammar')?.click();
    });
    detailView.querySelectorAll('[data-tts-ko]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        speakKorean(btn.dataset.ttsKo, btn);
      });
    });
    detailView.querySelectorAll('[data-copy-ex]').forEach((el) => {
      el.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(el.dataset.copyEx); showToast('Пример скопирован'); }
        catch { showToast('Скопировано'); }
      });
    });
    detailView.querySelectorAll('[data-open-grammar]').forEach((btn) => {
      const target = btn.dataset.openGrammar;
      if (!target) return;
      btn.addEventListener('click', () => openGrammarDetail(target));
    });
  }

  function renderGrammar(opts = {}) {
    const grid = document.getElementById('grammarGrid');
    if (!grid) return;
    if (state.activeGrammarId) {
      openGrammarDetail(state.activeGrammarId, opts);
      return;
    }
    const PER_PAGE = 8;
    const knownGCount = grammarList.filter((x) => isKnownItem('g', x.id)).length;
    const allPill = document.getElementById('grammarAllFilterPill');
    const knownPill = document.getElementById('grammarKnownFilterPill');
    const unseenPill = document.getElementById('grammarUnseenFilterPill');
    if (allPill) allPill.textContent = `Все (${grammarList.length})`;
    if (knownPill) knownPill.textContent = `Знаю (${knownGCount})`;
    if (unseenPill) unseenPill.textContent = `Изучаю (${grammarList.length - knownGCount})`;
    const newPill = document.getElementById('grammarNewFilterPill');
    if (newPill) {
      const showNewPill = isNewWindowActive(WHATS_NEW.newGrammarUpdatedAt);
      newPill.style.display = showNewPill ? '' : 'none';
      if (!showNewPill && state.grammarCategory === 'new') state.grammarCategory = 'all';
    }
    document.querySelectorAll('#grammarFilters .pill').forEach((p) => {
      p.classList.toggle('active', p.dataset.gcat === state.grammarCategory);
    });
    const list = getFilteredGrammar();
    const foundEl = document.getElementById('grammarFoundLabel');
    if (foundEl) foundEl.textContent = `Найдено: ${list.length} из ${grammarList.length}`;
    const q = (document.getElementById('grammarSearch')?.value || '').trim();
    const totalPages = Math.max(1, Math.ceil(list.length / PER_PAGE));
    if (state.grammarPage > totalPages) state.grammarPage = totalPages;
    if (state.grammarPage < 1) state.grammarPage = 1;
    const slice = list.slice((state.grammarPage - 1) * PER_PAGE, state.grammarPage * PER_PAGE);

    grid.innerHTML = slice.map((g) => {
      const kn = isKnownItem('g', g.id);
      return `
      <div class="card grammar-card${isGrammarUnseenNew(g.id) ? ' has-new-dot' : ''}${kn ? ' is-known' : ''}" data-open-grammar="${escapeHtml(g.id)}">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
          <strong class="ko" style="font-size:18px;color:var(--accent)">${escapeHtml(g.pattern)}</strong>
          <div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end">
            ${kn ? `<span class="known-chip">${ico('check', 'ico-sm')} Знаю</span>` : ''}
            ${g.level ? `<span class="badge badge-accent">${escapeHtml(g.level)}</span>` : ''}
            <span class="badge badge-gold">${escapeHtml(g.categoryLabel)}</span>
          </div>
        </div>
        <div style="font-size:14px;font-weight:600">${escapeHtml(g.meaningRu)}</div>
        <div style="font-size:12px;color:var(--text-muted);font-family:var(--mono)">${escapeHtml(g.usage)}</div>
        <div class="card-subtle" style="padding:10px 12px">
          <div class="ko" style="font-size:13.5px;font-weight:500">${escapeHtml(g.exampleKo)}</div>
          <div style="font-size:12.5px;color:var(--text-muted);margin-top:3px">${escapeHtml(g.exampleRu)}</div>
        </div>
        <div class="grammar-card-foot">
          <button class="known-dot-btn${kn ? ' active' : ''}" type="button" data-quick-known-g="${escapeHtml(g.id)}" title="${kn ? 'Убрать «Знаю»' : 'Отметить «Знаю»'}" aria-label="${kn ? 'Убрать «Знаю»' : 'Отметить «Знаю»'}">${ico('check', 'ico-sm')}</button>
          <span style="color:var(--text-muted);font-weight:500;margin-right:auto;margin-left:6px">${(g.examples || []).length || 1} прим. · схема</span>
          <span>Открыть разбор →</span>
        </div>
      </div>
    `;
    }).join('') || `<div class="card-subtle">Ничего не найдено по запросу «${escapeHtml(q)}».</div>`;

    grid.querySelectorAll('[data-quick-known-g]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const now = toggleKnownItem('g', btn.dataset.quickKnownG);
        btn.blur();
        renderGrammar({ preserveScroll: true });
        showToast(now ? 'Отмечено как «Знаю»' : 'Возвращено в изучение');
      });
    });
    grid.querySelectorAll('[data-open-grammar]').forEach((card) => {
      card.addEventListener('click', () => openGrammarDetail(card.dataset.openGrammar));
    });

    renderPagination('grammarPager', state.grammarPage, totalPages, (pg) => {
      state.grammarPage = pg;
      renderGrammar();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // Hanja Explorer + Syllable Decomposition + Bundled libhangul IndexedDB (34,472 entries)
  async function updateDictBadge() {
    const badge = document.getElementById('dictDbBadge');
    if (!badge || !window.GeulDictDB) return;
    const count = await window.GeulDictDB.countImported();
    badge.textContent = `IndexedDB: ${count.toLocaleString()} записей`;
  }

  let bundledLoading = false;
  let hanjaSearchSeq = 0;
  let hanjaDebounce = null;
  let hanjaDbLimit = 36;
  let lastHanjaQuery = '';
  async function ensureServerDict() {
    if (bundledLoading || !window.GeulDictDB?.ensureBundledLoaded) return;
    const badge = document.getElementById('dictDbBadge');
    try {
      bundledLoading = true;
      const res = await window.GeulDictDB.ensureBundledLoaded((done, total) => {
        if (badge) badge.textContent = `Загрузка базы: ${Math.round((done / total) * 100)}%…`;
      });
      await updateDictBadge();
      if (res?.loaded) {
        showToast(`Загружен словарь: ${res.count.toLocaleString()} записей`);
        renderHanja();
      }
    } catch {
      if (badge) badge.textContent = 'IndexedDB: базовое ядро';
    } finally {
      bundledLoading = false;
    }
  }

  const IDC_MAP = {
    '⿰': 'слева / справа',
    '⿱': 'сверху / снизу',
    '⿲': 'слева / центр / справа',
    '⿳': 'сверху / центр / снизу',
    '⿴': 'вокруг / внутри',
    '⿵': 'сверху-по бокам',
    '⿶': 'снизу-по бокам',
    '⿷': 'слева-охватывает',
    '⿸': 'сверху-слева',
    '⿹': 'сверху-справа',
    '⿺': 'снизу-слева',
    '⿻': 'пересечение'
  };

  const HINT_RU_MAP = {
    water: 'вода', earth: 'земля', soil: 'земля', fire: 'огонь', wood: 'дерево',
    tree: 'дерево', person: 'человек', man: 'человек', hand: 'рука', heart: 'сердце',
    mind: 'разум/сердце', mouth: 'рот', speech: 'речь', word: 'слово', words: 'слова',
    metal: 'металл', gold: 'золото', grass: 'трава', plant: 'растение', sun: 'солнце',
    day: 'день', moon: 'луна', mountain: 'гора', stone: 'камень', eye: 'глаз',
    foot: 'нога', roof: 'крыша', building: 'здание', enclosure: 'граница/ограда',
    silk: 'шёлк/нить', thread: 'нить', knife: 'нож', sword: 'меч', horse: 'лошадь',
    dog: 'собака', bird: 'птица', fish: 'рыба', rain: 'дождь', wind: 'ветер',
    door: 'дверь', gate: 'ворота', cloth: 'ткань', clothes: 'одежда', food: 'еда',
    eat: 'есть', woman: 'женщина', child: 'ребёнок', bone: 'кость', flesh: 'плоть/тело',
    disease: 'болезнь', sickness: 'болезнь', walk: 'ходьба', movement: 'движение',
    ice: 'лёд', vehicle: 'повозка/транспорт', cart: 'повозка', money: 'деньги/ценность',
    shell: 'раковина/деньги', field: 'поле', bamboo: 'бамбук', jade: 'нефрит',
    spirit: 'дух', strength: 'сила', power: 'сила', arrow: 'стрела',
    'side-by-side': 'рядом', 'two parts': 'две части'
  };

  function formatDecomposition(raw) {
    if (!raw) return { layout: '', parts: '' };
    let layout = '';
    const parts = [];
    for (const ch of Array.from(raw)) {
      if (IDC_MAP[ch]) {
        if (!layout) layout = IDC_MAP[ch];
      } else if (ch !== '？' && ch !== '?') {
        parts.push(ch);
      }
    }
    return { layout, parts: parts.join(' + ') };
  }

  function renderEtymCard(targetEl, hanjaChar) {
    if (!targetEl || !hanjaChar || hanjaChar.length !== 1) return;
    Promise.all([
      window.GeulDictDB?.getEtymology ? window.GeulDictDB.getEtymology(hanjaChar) : null,
      window.GeulDictDB?.getCharMeta ? window.GeulDictDB.getCharMeta(hanjaChar) : null
    ]).then(([et, meta]) => {
      if (!et && !meta) return;
      const parts = [];
      if (meta && (meta.level || meta.strokes)) {
        parts.push(`<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">
          ${meta.level ? `<span class="badge badge-gold">Уровень 한자: ${escapeHtml(meta.level)}</span>` : ''}
          ${meta.strokes ? `<span class="badge badge-muted">${meta.strokes} черт</span>` : ''}
        </div>`);
      }
      if (et) {
        const typeLabel = et.type === 'ideographic' ? 'Идеограмма'
          : et.type === 'pictographic' ? 'Пиктограмма'
          : et.type === 'pictophonetic' ? 'Фоносемантический'
          : et.type;
        const dec = formatDecomposition(et.decomposition);
        const hintKey = (et.hint || '').trim().toLowerCase();
        const hintRu = HINT_RU_MAP[hintKey] || '';
        const hintLine = hintRu ? `Смысловая часть: ${hintRu}` : (et.hint || '');
        parts.push(`<div class="card-subtle" style="margin-bottom:10px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:6px">
            <span class="badge badge-accent">Этимология и структура</span>
            ${typeLabel ? `<span style="font-size:11.5px;color:var(--text-muted)">${escapeHtml(typeLabel)}</span>` : ''}
          </div>
          ${et.ru ? `<div style="font-size:14px;margin-bottom:4px"><strong>Значение:</strong> ${escapeHtml(et.ru)}</div>` : ''}
          ${et.def ? `<div style="font-size:12px;color:var(--text-muted);margin-bottom:6px"><strong>EN:</strong> ${escapeHtml(et.def)}</div>` : ''}
          <div style="display:flex;gap:8px;flex-wrap:wrap;font-size:12.5px;margin-bottom:${hintLine ? '6px' : '0'}">
            ${et.radical ? `<span class="badge badge-muted">Ключ: <span class="hanja" style="color:var(--gold)">${linkifyHanja(et.radical)}</span></span>` : ''}
            ${dec.parts ? `<span class="badge badge-muted">Части${dec.layout ? ` (${dec.layout})` : ''}: <span class="hanja">${linkifyHanja(dec.parts)}</span></span>` : ''}
            ${et.semantic ? `<span class="badge badge-muted">Смысл: <span class="hanja" style="color:var(--accent)">${linkifyHanja(et.semantic)}</span></span>` : ''}
            ${et.phonetic ? `<span class="badge badge-muted">Звук: <span class="hanja" style="color:var(--gold)">${linkifyHanja(et.phonetic)}</span></span>` : ''}
          </div>
          ${hintLine ? `<div style="font-size:12.5px;color:var(--text-muted);font-style:italic">${escapeHtml(hintLine)}</div>` : ''}
        </div>`);
      }
      if (meta?.words?.length) {
        parts.push(`<div class="card-subtle" style="margin-bottom:10px">
          <div style="font-size:12px;color:var(--text-muted);font-weight:700;text-transform:uppercase;letter-spacing:0.04em;margin-bottom:8px">Частые слова TOPIK / NIKL (${meta.words.length})</div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:7px">
            ${meta.words.map((w) => {
              const cleanH = String(w[1] || '').replace(/-+$/, '');
              return `
              <div style="padding:7px 9px;border-radius:9px;background:var(--wongoji-bg);border:1px solid var(--border)">
                <div style="display:flex;justify-content:space-between;align-items:baseline;gap:4px">
                  <strong class="ko" style="color:var(--accent);font-size:13.5px">${escapeHtml(w[0])}</strong>
                  <span class="hanja" style="color:var(--gold);font-size:12.5px">${linkifyHanja(cleanH)}</span>
                </div>
                ${w[5] ? `<div style="font-size:12px;color:var(--text);font-weight:600;margin-top:2px">${escapeHtml(w[5])}</div>${w[4] ? `<div style="font-size:11px;color:var(--text-muted)">${escapeHtml(w[4])}</div>` : ''}` : (w[4] ? `<div style="font-size:12px;color:var(--text);font-weight:500;margin-top:2px">${escapeHtml(w[4])}</div>` : '')}
                ${w[2] || w[3] ? `<div class="ko" style="font-size:11px;color:var(--text-muted);margin-top:2px">${escapeHtml(w[2] || '')}${w[3] ? ` <span class="badge badge-muted" style="font-size:10px;padding:1px 5px">${escapeHtml(w[3])}</span>` : ''}</div>` : ''}
              </div>`;
            }).join('')}
          </div>
        </div>`);
      }
      targetEl.innerHTML = parts.join('');
    });
  }

  const HANJA_RE = /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/g;
  function linkifyHanja(str) {
    if (!str) return '';
    return escapeHtml(String(str)).replace(HANJA_RE, (ch) => `<span class="hanja-char-link" data-hchar="${ch}" title="Открыть ${ch}">${ch}</span>`);
  }
  async function openAnyHanja(hanjaChar) {
    const ch = String(hanjaChar || '').trim();
    if (!ch) return;
    const curated = hanjaSeed.find((h) => h.hanja === ch);
    if (curated) {
      openHanjaModal(curated.hanja);
      return;
    }
    if (window.GeulDictDB?.lookupByHanja) {
      try {
        const entry = await window.GeulDictDB.lookupByHanja(ch);
        if (entry) {
          openDbEntryModal(entry);
          return;
        }
      } catch {}
    }
    showToast(`Иероглиф «${ch}» не найден в локальной базе`);
  }

  function openHanjaModal(hanjaChar) {
    const modal = document.getElementById('hanjaModal');
    const body = document.getElementById('hanjaModalBody');
    const title = document.getElementById('hanjaModalTitle');
    if (!modal || !body) return;
    const active = hanjaSeed.find((h) => h.hanja === hanjaChar);
    if (!active) {
      openAnyHanja(hanjaChar);
      return;
    }
    state.selectedHanja = active.hanja;
    title.innerHTML = `<span class="hanja" style="font-size:22px;color:var(--gold)">${escapeHtml(active.hanja)}</span> · <span class="ko">${escapeHtml(active.reading)}</span>`;
    body.innerHTML = `
      <p style="margin:0 0 12px;color:var(--text-muted);font-size:14.5px">${escapeHtml(active.meaning)}</p>
      <div id="curatedEtymBox"></div>
      <div class="grid-2" style="gap:10px">
        ${active.words.map((w) => `
          <div class="card-subtle">
            <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px">
              <strong class="ko" style="font-size:16px;color:var(--accent)">${escapeHtml(w.word)}</strong>
              <span class="hanja" style="font-size:13.5px;color:var(--gold)">${linkifyHanja(w.hanja)}</span>
            </div>
            <div style="font-size:13px;margin:4px 0">${escapeHtml(w.ru)}</div>
            <div class="ko" style="font-size:12.5px;color:var(--text-muted);font-style:italic">${escapeHtml(w.example)}</div>
          </div>`).join('')}
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px">
        <button class="btn btn-gold btn-sm" id="hanjaModalSrsBtn">${ico('layers', 'ico-sm')} Учить 한자 в SRS</button>
        <button class="btn btn-secondary btn-sm" id="hanjaModalCloseBtn">Закрыть</button>
      </div>
    `;
    modal.classList.add('open');
    renderEtymCard(document.getElementById('curatedEtymBox'), active.hanja);
    document.getElementById('hanjaModalCloseBtn').addEventListener('click', () => modal.classList.remove('open'));
    document.getElementById('hanjaModalSrsBtn').addEventListener('click', () => {
      modal.classList.remove('open');
      document.getElementById('openSrsHanja')?.click();
    });
  }

  function openDbEntryModal(entry) {
    const modal = document.getElementById('hanjaModal');
    const body = document.getElementById('hanjaModalBody');
    const title = document.getElementById('hanjaModalTitle');
    if (!modal || !body || !entry) return;
    // If entry matches one of our curated 60 roots, show the rich curated card
    const curated = hanjaSeed.find((h) => h.hanja === entry.hanja);
    if (curated) {
      openHanjaModal(curated.hanja);
      return;
    }
    title.innerHTML = `<span class="hanja" style="font-size:24px;color:var(--gold)">${entry.hanja && entry.hanja.length > 1 ? linkifyHanja(entry.hanja) : escapeHtml(entry.hanja)}</span> · <span class="ko">${escapeHtml(entry.hangul || '')}</span>`;
    const HANJA_NOTES_CACHE_KEY = 'geulspace_hanja_notes_v1';
    const readHanjaCache = () => { try { return JSON.parse(localStorage.getItem(HANJA_NOTES_CACHE_KEY) || '{}') || {}; } catch { return {}; } };
    const writeHanjaCache = (m) => { try { localStorage.setItem(HANJA_NOTES_CACHE_KEY, JSON.stringify(m)); } catch {} };

    const emptyHint = (entry.hanja && entry.hanja.length === 1)
      ? 'Редкий иероглиф — в базе нет краткого описания. Нажмите «Объяснить с ИИ», чтобы получить значение, образ и примеры.'
      : 'Значение отсутствует для этого составного слова — разберите по слогам ниже или нажмите «Объяснить с ИИ».';
    body.innerHTML = `
      <div class="card-subtle" style="margin-bottom:12px">
        <div style="font-size:12px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.04em;margin-bottom:4px">훈음 (чтение и значение)</div>
        <div class="ko" style="font-size:15.5px;font-weight:600">${escapeHtml(entry.meaning || emptyHint)}</div>
      </div>
      <div id="dbEtymBox"></div>
      <div id="dbModalExtra"></div>
      <div id="dbModalAiBox" style="margin-top:12px"></div>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px;flex-wrap:nowrap">
        <button class="btn btn-gold btn-sm" id="dbModalAiBtn" style="white-space:nowrap">${ico('sparkles', 'ico-sm')} ИИ-разбор</button>
        <button class="btn btn-secondary btn-sm" id="dbModalCopyBtn" style="white-space:nowrap">Копировать</button>
        <button class="btn btn-primary btn-sm" id="dbModalCloseBtn" style="white-space:nowrap">Закрыть</button>
      </div>
    `;
    modal.classList.add('open');
    renderEtymCard(document.getElementById('dbEtymBox'), entry.hanja);
    document.getElementById('dbModalCloseBtn').addEventListener('click', () => modal.classList.remove('open'));
    document.getElementById('dbModalCopyBtn').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(entry.hanja); showToast(`Скопировано: ${entry.hanja}`); }
      catch { showToast(entry.hanja); }
    });

    const renderCachedNote = (md, label) => {
      const box = document.getElementById('dbModalAiBox');
      if (!box || !md) return;
      box.innerHTML = `<div class="card-subtle ai-markdown" style="font-size:13.5px"><div style="margin-bottom:6px"><span class="badge badge-ok">${escapeHtml(label)}</span></div>${window.GeulAI.renderMarkdown(md)}</div>`;
    };

    // Instant local cache check (zero Supabase DB load)
    const localCache = readHanjaCache();
    if (localCache[entry.hanja]) {
      renderCachedNote(localCache[entry.hanja], 'Из кэша');
    }

    document.getElementById('dbModalAiBtn').addEventListener('click', async () => {
      const box = document.getElementById('dbModalAiBox');
      const btn = document.getElementById('dbModalAiBtn');
      const cached = readHanjaCache()[entry.hanja];
      if (cached) {
        renderCachedNote(cached, 'Из кэша');
        showToast('Уже есть в кэше');
        return;
      }
      if (!window.GeulAI?.isConfigured()) {
        modal.classList.remove('open');
        openAiModal();
        showToast('Добавьте API-ключ для объяснения иероглифов с ИИ');
        return;
      }
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Думаю…';
      try {
        const s = window.GeulAI.getSettings();
        const prompt = `Коротко объясни по-русски корейский иероглиф/слово 한자: ${entry.hanja} (${entry.hangul || ''}${entry.meaning ? ', ' + entry.meaning : ''}).\n1. Значение и образ.\n2. 3 самых полезных корейских слова с этим иероглифом (хангыль + 한자 + перевод).`;
        const txt = await window.GeulAI.callGeminiFast(s, prompt, {
          systemInstruction: 'Ты — лаконичный преподаватель корейского 한자 для русскоязычных учеников.',
          temperature: 0.25,
          maxOutputTokens: 600,
          timeoutMs: 30000
        });
        const c = readHanjaCache();
        c[entry.hanja] = txt;
        writeHanjaCache(c);
        renderCachedNote(txt, 'Сохранено локально');
      } catch (err) {
        box.innerHTML = `<div class="check-item err">${ico('alert')}<span>${escapeHtml(err.message || String(err))}</span></div>`;
      } finally {
        btn.disabled = false;
        btn.innerHTML = `${ico('sparkles', 'ico-sm')} ИИ-разбор`;
      }
    });
    // If multi-syllable, offer instant breakdown right inside the modal
    if (entry.hangul && entry.hangul.length >= 2 && window.GeulDictDB) {
      const parts = window.GeulDictDB.decomposeWord(entry.hangul);
      const extra = document.getElementById('dbModalExtra');
      extra.innerHTML = `<div style="display:flex;gap:8px;flex-wrap:wrap">${parts.map((p) => `
        <div class="card-subtle" style="flex:1;min-width:110px">
          <strong class="ko" style="color:var(--accent);font-size:18px">${escapeHtml(p.syllable)}</strong>
          <div style="font-size:12px;color:var(--text-muted);margin-top:3px">${p.candidates.map((c) => `<span class="hanja" style="color:var(--gold)">${escapeHtml(c.hanja)}</span> ${escapeHtml(c.meaning)}`).join('<br>') || 'поиск…'}</div>
        </div>`).join('')}</div>`;
    }
  }

  function renderHanjaDbPage() {
    const dbBox = document.getElementById('hanjaDbResultsBox');
    if (!dbBox) return;
    const allHits = state.hanjaDbHits || [];
    if (!allHits.length) { dbBox.innerHTML = ''; return; }
    const DB_PER_PAGE = 12;
    const totalPages = Math.max(1, Math.ceil(allHits.length / DB_PER_PAGE));
    if (state.hanjaDbPage > totalPages) state.hanjaDbPage = totalPages;
    if (state.hanjaDbPage < 1) state.hanjaDbPage = 1;
    const start = (state.hanjaDbPage - 1) * DB_PER_PAGE;
    const hits = allHits.slice(start, start + DB_PER_PAGE);

    dbBox.innerHTML = `
      <div class="card">
        <div class="section-head" style="margin-bottom:8px">
          <h3 style="margin:0;font-size:15px">Из большой базы 한자 (libhangul)</h3>
          <span class="badge badge-gold">Стр. ${state.hanjaDbPage}/${totalPages} · ${allHits.length} совп.</span>
        </div>
        <div class="grid-3">
          ${hits.map((h, i) => `
            <div class="card-subtle" style="padding:10px 12px;cursor:pointer" data-db-idx="${start + i}">
              <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px">
                <strong class="ko" style="color:var(--accent)">${escapeHtml(h.hangul)}</strong>
                <span class="hanja" style="color:var(--gold);font-size:18px">${escapeHtml(h.hanja)}</span>
              </div>
              <div style="font-size:12px;color:var(--text-muted);margin-top:2px">${escapeHtml(h.meaning || 'нажмите для подробностей')}</div>
            </div>
          `).join('')}
        </div>
        <div id="hanjaDbPager" class="mt-12"></div>
      </div>`;
    dbBox.querySelectorAll('[data-db-idx]').forEach((el) => {
      el.addEventListener('click', () => openDbEntryModal(allHits[Number(el.dataset.dbIdx)]));
    });
    renderPagination('hanjaDbPager', state.hanjaDbPage, totalPages, (pg) => {
      state.hanjaDbPage = pg;
      renderHanjaDbPage();
    });
  }

  // Unified Dictionary hub (한자 · 관용어/속담 · 사자성어 · 의성어/의태어)
  const EXTRA_DICT_META = {
    idioms: {
      eyebrow: 'Словарь · 관용어 · 속담',
      title: 'Идиомы и пословицы',
      sub: '223 устойчивых выражения и пословицы (включая 65 속담) с корейским толкованием, русским смыслом и озвученными примерами.'
    },
    sajaseong: {
      eyebrow: 'Словарь · 사자성어',
      title: 'Иероглифические идиомы',
      sub: '204 четырёхсложных выражения с 한자, дословным смыслом, толкованием на корейском и примерами.'
    },
    mimetics: {
      eyebrow: 'Словарь · 의성어 · 의태어',
      title: 'Звукоподражания и образы',
      sub: '200 живых 의성어 · 의태어 с корейским толкованием, переводом и озвученными примерами.'
    }
  };
  let activeExtraDict = null;
  let extraDictPage = 1;
  let extraDictKnownFilter = 'all';
  let extraDictTopicFilter = 'all';
  const EXTRA_DICT_PAGE_SIZE = 12;

  function showDictHub() {
    const hub = document.getElementById('dictHubWrap');
    const hPanel = document.getElementById('dictHanjaPanel');
    const ePanel = document.getElementById('dictExtraPanel');
    if (hub) hub.style.display = 'block';
    if (hPanel) hPanel.style.display = 'none';
    if (ePanel) ePanel.style.display = 'none';
    activeExtraDict = null;
  }

  async function loadExtraDicts() {
    if (window._geulDicts) return window._geulDicts;
    const res = await fetch('./data/dictionaries.json?v=0.71.0');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    window._geulDicts = data;
    return data;
  }

  function openDictEntryModal(item) {
    const modal = document.getElementById('dictEntryModal');
    const titleEl = document.getElementById('dictEntryModalTitle');
    const bodyEl = document.getElementById('dictEntryModalBody');
    if (!modal || !bodyEl || !item) return;
    const badgeText = item.kind || item.type || (item.hanja ? '사자성어' : '');
    if (titleEl) {
      titleEl.innerHTML = `<span class="ko">${escapeHtml(item.term || '')}</span>${item.hanja ? ` <span class="hanja" style="color:var(--gold);font-size:16px">${linkifyHanja(item.hanja)}</span>` : ''}`;
    }
    const examples = item.examples || [];
    const exHtml = examples.map((ex, idx) => `
      <div class="dict-ex-item">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
          <div class="ko" style="font-weight:600;line-height:1.55">${idx + 1}. ${escapeHtml(ex.ko || '')}</div>
          <button class="tts-btn" type="button" data-dict-tts="${escapeHtml(ex.ko || '')}" title="Озвучить пример" aria-label="Озвучить пример">${ico('volume', 'ico-sm')}</button>
        </div>
        <div class="dict-tr-wrap">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <button class="dict-tr-toggle" type="button" data-dict-tr-btn="${idx}">Показать перевод</button>
            ${ex.tag ? `<span class="badge badge-muted">${escapeHtml(ex.tag)}</span>` : ''}
          </div>
          <div class="dict-tr-text" data-dict-tr-box="${idx}" style="display:none">${escapeHtml(ex.ru || '')}</div>
        </div>
      </div>
    `).join('');

    const knNow = isKnownItem('d', item.id);
    bodyEl.innerHTML = `
      <div class="dict-entry-card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <div style="font-size:15px;font-weight:700">${escapeHtml(item.ru || '')}</div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            ${badgeText ? `<span class="badge badge-gold">${escapeHtml(badgeText)}</span>` : ''}
            <button class="known-toggle-btn${knNow ? ' active' : ''}" type="button" id="dictEntryKnownBtn">${ico('check', 'ico-sm')}<span>${knNow ? 'Знаю' : 'Отметить «Знаю»'}</span></button>
          </div>
        </div>
        ${item.literal ? `<div style="font-size:12.5px;color:var(--text-muted)">Дословно: ${escapeHtml(item.literal)}</div>` : ''}
        ${item.defKo ? `<div class="dict-def-ko ko">${escapeHtml(item.defKo)}</div>` : ''}
        ${examples.length ? `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:6px;flex-wrap:wrap">
            <span style="font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--text-muted)">Примеры (${examples.length})</span>
            <button class="dict-tr-toggle" type="button" id="dictToggleAllTr">Показать все переводы</button>
          </div>
          <div class="dict-ex-list">${exHtml}</div>
        ` : ''}
      </div>
    `;

    bodyEl.querySelector('#dictEntryKnownBtn')?.addEventListener('click', (e) => {
      const now = toggleKnownItem('d', item.id);
      const btn = e.currentTarget;
      btn.classList.toggle('active', now);
      const sp = btn.querySelector('span');
      if (sp) sp.textContent = now ? 'Знаю' : 'Отметить «Знаю»';
      btn.blur();
      renderExtraDict();
      showToast(now ? 'Отмечено как «Знаю»' : 'Возвращено в изучение');
    });
    bodyEl.querySelectorAll('[data-dict-tts]').forEach((btn) => {
      btn.addEventListener('click', () => speakKorean(btn.dataset.dictTts, btn));
    });
    const syncAllLabel = () => {
      const allBtn = bodyEl.querySelector('#dictToggleAllTr');
      if (!allBtn) return;
      const boxes = [...bodyEl.querySelectorAll('[data-dict-tr-box]')];
      const allOpen = boxes.length > 0 && boxes.every((b) => b.style.display !== 'none');
      allBtn.textContent = allOpen ? 'Скрыть все переводы' : 'Показать все переводы';
    };
    bodyEl.querySelectorAll('[data-dict-tr-btn]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const box = bodyEl.querySelector(`[data-dict-tr-box="${btn.dataset.dictTrBtn}"]`);
        if (!box) return;
        const hidden = box.style.display === 'none';
        box.style.display = hidden ? 'block' : 'none';
        btn.textContent = hidden ? 'Скрыть перевод' : 'Показать перевод';
        syncAllLabel();
      });
    });
    bodyEl.querySelector('#dictToggleAllTr')?.addEventListener('click', () => {
      const boxes = [...bodyEl.querySelectorAll('[data-dict-tr-box]')];
      const openAll = boxes.some((b) => b.style.display === 'none');
      boxes.forEach((b) => {
        b.style.display = openAll ? 'block' : 'none';
        const tBtn = bodyEl.querySelector(`[data-dict-tr-btn="${b.dataset.dictTrBox}"]`);
        if (tBtn) tBtn.textContent = openAll ? 'Скрыть перевод' : 'Показать перевод';
      });
      syncAllLabel();
    });

    modal.classList.add('open');
  }

  function renderExtraDict() {
    const grid = document.getElementById('dictExtraGrid');
    const pager = document.getElementById('dictExtraPager');
    if (!grid || !activeExtraDict) return;
    const all = (window._geulDicts && Array.isArray(window._geulDicts[activeExtraDict]))
      ? window._geulDicts[activeExtraDict]
      : [];
    const knTotal = all.filter((x) => isKnownItem('d', x.id)).length;
    document.querySelectorAll('#dictExtraKnownFilters .pill').forEach((p) => {
      const fk = p.dataset.dkFilter;
      p.classList.toggle('active', fk === extraDictKnownFilter);
      if (fk === 'all') p.textContent = `Все (${all.length})`;
      if (fk === 'unseen') p.textContent = `Изучаю (${all.length - knTotal})`;
      if (fk === 'known') p.textContent = `Знаю (${knTotal})`;
    });
    document.querySelectorAll('#dictExtraTopicFilters .pill').forEach((p) => {
      p.classList.toggle('active', p.dataset.dtFilter === extraDictTopicFilter);
    });
    const q = (document.getElementById('dictExtraSearch')?.value || '').trim().toLowerCase();
    const cq = normCompact(q);
    const scoredDict = [];
    for (const item of all) {
      if (extraDictKnownFilter === 'known' && !isKnownItem('d', item.id)) continue;
      if (extraDictKnownFilter === 'unseen' && isKnownItem('d', item.id)) continue;
      if (extraDictTopicFilter === 'news') {
        const hasNews = (item.examples || []).some((ex) => /TOPIK|Новости|Работа/i.test(ex.tag || ''));
        if (!hasNews) continue;
      } else if (extraDictTopicFilter === 'fiction') {
        const hasFic = (item.examples || []).some((ex) => /Быт|Жизнь|Природа|Семья|Чат|Культура|Мысли/i.test(ex.tag || ''));
        if (!hasFic) continue;
      }
      if (!q) { scoredDict.push({ item, sc: 1 }); continue; }
      const term = String(item.term || '').toLowerCase();
      const cterm = normCompact(term);
      const hj = String(item.hanja || '').toLowerCase();
      const ru = String(item.ru || '').toLowerCase();
      const defKo = String(item.defKo || '').toLowerCase();
      const lit = String(item.literal || '').toLowerCase();
      let sc = 0;
      if (term === q || (hj && hj === q) || (cq && cterm === cq)) sc = 1000;
      else if (term.startsWith(q) || (cq && cterm.startsWith(cq))) sc = 800;
      else if (term.includes(q) || (hj && hj.includes(q)) || (cq && cterm.includes(cq))) sc = 620;
      else if (ru.startsWith(q)) sc = 480;
      else if (ru.includes(q)) sc = 400;
      else if (lit.includes(q) || defKo.includes(q)) sc = 260;
      else if (String(item.kind || item.type || '').toLowerCase().includes(q)) sc = 200;
      else if ((item.examples || []).some((ex) => `${ex.ko || ''} ${ex.ru || ''} ${ex.tag || ''}`.toLowerCase().includes(q))) sc = 100;
      if (sc > 0) scoredDict.push({ item, sc });
    }
    if (q) scoredDict.sort((a, b) => b.sc - a.sc);
    const list = scoredDict.map((x) => x.item);
    if (!list.length) {
      const msg = q ? `По запросу «${escapeHtml(q)}» ничего не найдено.` : (extraDictKnownFilter === 'known' ? 'В этом разделе пока нет отмеченных «Знаю» записей.' : 'Все записи уже отмечены как изученные!');
      grid.innerHTML = `<div class="card" style="grid-column:1/-1;color:var(--text-muted);font-size:13.5px">${msg}</div>`;
      if (pager) pager.innerHTML = '';
      return;
    }
    const totalPages = Math.max(1, Math.ceil(list.length / EXTRA_DICT_PAGE_SIZE));
    if (extraDictPage > totalPages) extraDictPage = totalPages;
    const start = (extraDictPage - 1) * EXTRA_DICT_PAGE_SIZE;
    const pageItems = list.slice(start, start + EXTRA_DICT_PAGE_SIZE);

    grid.innerHTML = pageItems.map((item, idx) => {
      const badgeText = item.kind || item.type || (item.hanja ? '사자성어' : '');
      const kn = isKnownItem('d', item.id);
      return `
        <div class="card dict-mini-card${kn ? ' is-known' : ''}" role="button" tabindex="0" data-dict-idx="${start + idx}">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:6px;width:100%">
            <strong class="ko" style="font-size:16.5px;color:var(--accent);line-height:1.25">${escapeHtml(item.term || '')}</strong>
            ${badgeText ? `<span class="badge badge-gold" style="font-size:10.5px;padding:2px 6px;flex-shrink:0">${escapeHtml(badgeText)}</span>` : ''}
          </div>
          ${item.hanja ? `<div class="hanja" style="font-size:13px;color:var(--gold);line-height:1.2">${escapeHtml(item.hanja)}</div>` : ''}
          <div class="dict-mini-ru">${escapeHtml(item.ru || '')}</div>
          <div class="dict-mini-foot">
            <button class="known-dot-btn${kn ? ' active' : ''}" type="button" data-quick-known-d="${escapeHtml(item.id)}" title="${kn ? 'Убрать «Знаю»' : 'Отметить «Знаю»'}" aria-label="${kn ? 'Убрать «Знаю»' : 'Отметить «Знаю»'}">${ico('check', 'ico-sm')}</button>
            <span>Открыть →</span>
          </div>
        </div>
      `;
    }).join('');
    grid.querySelectorAll('[data-quick-known-d]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const now = toggleKnownItem('d', btn.dataset.quickKnownD);
        btn.blur();
        renderExtraDict();
        showToast(now ? 'Отмечено как «Знаю»' : 'Возвращено в изучение');
      });
    });
    grid.querySelectorAll('[data-dict-idx]').forEach((card) => {
      card.addEventListener('click', () => openDictEntryModal(list[Number(card.dataset.dictIdx)]));
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openDictEntryModal(list[Number(card.dataset.dictIdx)]);
        }
      });
    });
    renderPagination('dictExtraPager', extraDictPage, totalPages, (pg) => {
      extraDictPage = pg;
      renderExtraDict();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  async function openDictSection(key) {
    const hub = document.getElementById('dictHubWrap');
    const hPanel = document.getElementById('dictHanjaPanel');
    const ePanel = document.getElementById('dictExtraPanel');
    if (hub) hub.style.display = 'none';
    if (key === 'hanja') {
      activeExtraDict = null;
      if (ePanel) ePanel.style.display = 'none';
      if (hPanel) hPanel.style.display = 'block';
      ensureServerDict();
      renderHanja();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const meta = EXTRA_DICT_META[key];
    if (!meta) return;
    activeExtraDict = key;
    extraDictPage = 1;
    extraDictKnownFilter = 'all';
    extraDictTopicFilter = 'all';
    if (hPanel) hPanel.style.display = 'none';
    if (ePanel) ePanel.style.display = 'block';
    const eyebrow = document.getElementById('dictExtraEyebrow');
    const title = document.getElementById('dictExtraTitle');
    const sub = document.getElementById('dictExtraSub');
    const searchEl = document.getElementById('dictExtraSearch');
    const grid = document.getElementById('dictExtraGrid');
    const pager = document.getElementById('dictExtraPager');
    if (eyebrow) eyebrow.textContent = meta.eyebrow;
    if (title) title.textContent = meta.title;
    if (sub) sub.textContent = meta.sub;
    if (searchEl) searchEl.value = '';
    if (grid) grid.innerHTML = '<div class="card" style="grid-column:1/-1;color:var(--text-muted);font-size:13.5px">Загружаю словарь…</div>';
    if (pager) pager.innerHTML = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    try {
      await loadExtraDicts();
      if (activeExtraDict === key) renderExtraDict();
    } catch (err) {
      if (grid) grid.innerHTML = `<div class="card" style="grid-column:1/-1;color:var(--danger);font-size:13.5px">Не удалось загрузить словарь: ${escapeHtml(err.message)}</div>`;
    }
  }

  function renderHanja() {
    const q = (document.getElementById('hanjaSearch').value || '').trim().toLowerCase();
    const queryChanged = q !== lastHanjaQuery;
    if (queryChanged) {
      lastHanjaQuery = q;
      state.hanjaPage = 1;
      state.hanjaDbPage = 1;
      state.hanjaDbHits = [];
    }

    // 1. Live syllable-by-syllable Hanja breakdown for multi-syllable Korean words
    const decBox = document.getElementById('hanjaDecomposeBox');
    if (decBox && window.GeulDictDB) {
      const sylOnly = q.replace(/[^가-힣]/g, '');
      if (sylOnly.length >= 2) {
        const parts = window.GeulDictDB.decomposeWord(sylOnly);
        decBox.innerHTML = `
          <div class="card">
            <div class="section-head" style="margin-bottom:10px">
              <h3 style="margin:0;font-size:16px">Разбор слова по слогам: <span class="ko" style="color:var(--accent)">${escapeHtml(sylOnly)}</span></h3>
              <span class="badge badge-accent">${parts.length} слог(а)</span>
            </div>
            <div style="display:flex;gap:10px;flex-wrap:wrap">
              ${parts.map((p) => `
                <div class="card-subtle" style="min-width:130px;flex:1" data-syl-slot="${escapeHtml(p.syllable)}">
                  <div class="ko" style="font-size:20px;font-weight:700;color:var(--accent)">${escapeHtml(p.syllable)}</div>
                  ${p.candidates.length
                    ? p.candidates.map((c) => `
                        <button class="pill" data-pick-root="${escapeHtml(c.hanja)}" style="margin-top:6px;display:block;width:100%;text-align:left">
                          <span class="hanja" style="font-size:15px;color:var(--gold)">${escapeHtml(c.hanja)}</span>
                          <span style="font-size:11.5px;display:block;color:var(--text-muted)">${escapeHtml(c.meaning)}</span>
                        </button>
                      `).join('')
                    : `<div style="font-size:12px;color:var(--text-muted);margin-top:6px" class="syl-fallback">ищу в базе 28k+…</div>`}
                </div>
              `).join('')}
            </div>
          </div>`;
        decBox.querySelectorAll('[data-pick-root]').forEach((b) => {
          b.addEventListener('click', () => openHanjaModal(b.dataset.pickRoot));
        });
        // Enrich missing syllables from bundled 28,472-char libhangul IndexedDB
        parts.forEach((p) => {
          if (p.candidates.length || !window.GeulDictDB.lookupSyllableInDB) return;
          window.GeulDictDB.lookupSyllableInDB(p.syllable, 6).then((rows) => {
            const slot = decBox.querySelector(`[data-syl-slot="${p.syllable}"] .syl-fallback`);
            if (!slot) return;
            if (!rows.length) { slot.textContent = 'нет совпадений'; return; }
            slot.innerHTML = rows.map((r) => `<div style="margin-top:3px"><span class="hanja" style="color:var(--gold);font-size:14px">${escapeHtml(r.hanja)}</span> <span style="font-size:11.5px">${escapeHtml(r.meaning || '')}</span></div>`).join('');
          });
        });
      } else {
        decBox.innerHTML = '';
      }
    }

    // 2. Imported IndexedDB search + Word search across all TOPIK words (with clickable Hanja)
    const dbBox = document.getElementById('hanjaDbResultsBox');
    if (dbBox && window.GeulDictDB) {
      if (q.length >= 1) {
        if (queryChanged || !state.hanjaDbHits.length) {
          const seq = ++hanjaSearchSeq;
          Promise.all([
            window.GeulDictDB.searchImported(q, 180),
            window.GeulDictDB.searchWords ? window.GeulDictDB.searchWords(q, 24) : Promise.resolve([])
          ]).then(([rawHits, wordHits]) => {
            if (seq !== hanjaSearchSeq) return;
            state.hanjaDbHits = rawHits;
            renderHanjaDbPage();
            let wBox = document.getElementById('hanjaWordHitsBox');
            if (wordHits && wordHits.length) {
              if (!wBox) {
                wBox = document.createElement('div');
                wBox.id = 'hanjaWordHitsBox';
                wBox.className = 'card mt-12';
                dbBox.parentNode?.insertBefore(wBox, dbBox);
              }
              wBox.style.display = 'block';
              wBox.innerHTML = `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px">
                  <strong style="font-size:14.5px">Слова с 한자 (${wordHits.length})</strong>
                  <span style="font-size:11.5px;color:var(--text-muted)">Нажмите на любой иероглиф</span>
                </div>
                <div class="grid-2" style="gap:8px">
                  ${wordHits.map((w) => `
                    <div class="hanja-word-hit">
                      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;flex-wrap:wrap">
                        <strong class="ko" style="font-size:15px;color:var(--accent)">${escapeHtml(w.word)}</strong>
                        ${w.hanja ? `<span class="hanja" style="font-size:14px;color:var(--gold)">${linkifyHanja(w.hanja)}</span>` : ''}
                      </div>
                      <div style="font-size:12.5px;color:var(--text-muted)">${escapeHtml(w.ru || w.en || '')}</div>
                    </div>`).join('')}
                </div>
              `;
            } else if (wBox) {
              wBox.style.display = 'none';
              wBox.innerHTML = '';
            }
          });
        } else {
          renderHanjaDbPage();
        }
      } else {
        state.hanjaDbHits = [];
        dbBox.innerHTML = '';
        const wBox = document.getElementById('hanjaWordHitsBox');
        if (wBox) { wBox.style.display = 'none'; wBox.innerHTML = ''; }
      }
    }

    const grade = state.hanjaGrade || 'curated';
    document.querySelectorAll('#hanjaGradeFilters .pill').forEach((p) => {
      p.classList.toggle('active', p.dataset.hgrade === grade);
    });

    if (grade !== 'curated' && !q && window.GeulDictDB?.browseCatalog) {
      const grid = document.getElementById('hanjaGrid');
      const pager = document.getElementById('hanjaPager');
      if (!grid) return;
      if (!renderHanja._catalogCache) renderHanja._catalogCache = {};
      const drawCatalog = (rows) => {
        if (state.hanjaGrade !== grade) return;
        const PER_PAGE = 24;
        const totalPages = Math.max(1, Math.ceil(rows.length / PER_PAGE));
        if (state.hanjaPage > totalPages) state.hanjaPage = totalPages;
        if (state.hanjaPage < 1) state.hanjaPage = 1;
        const slice = rows.slice((state.hanjaPage - 1) * PER_PAGE, state.hanjaPage * PER_PAGE);
        grid.innerHTML = slice.map((r) => `
          <div class="hanja-card" data-db-idx-char="${escapeHtml(r.hanja)}">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:4px">
              <div class="hanja-big">${escapeHtml(r.hanja)}</div>
              ${r.level ? `<span class="badge badge-accent" style="font-size:10px;padding:2px 6px">${escapeHtml(r.level)}</span>` : ''}
            </div>
            <div class="hanja-read ko">${escapeHtml(r.hangul || '')}</div>
            <div class="hanja-mean ko">${escapeHtml(r.meaning || '')}</div>
            ${r.ru ? `<div style="font-size:12px;font-weight:600;color:var(--text);margin-top:4px;line-height:1.3">${escapeHtml(r.ru)}</div>` : ''}
            ${r.en ? `<div style="font-size:11px;color:var(--text-muted);font-style:italic;line-height:1.25;margin-top:1px">${escapeHtml(r.en)}</div>` : ''}
          </div>`).join('') || `<div class="card-subtle">В этом уровне нет записей (подождите загрузки базы).</div>`;
        grid.querySelectorAll('[data-db-idx-char]').forEach((card, i) => {
          card.addEventListener('click', () => openDbEntryModal(slice[i]));
        });
        renderPagination(pager, state.hanjaPage, totalPages, (pg) => {
          state.hanjaPage = pg;
          drawCatalog(rows);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      };
      if (renderHanja._catalogCache[grade]) {
        drawCatalog(renderHanja._catalogCache[grade]);
      } else {
        grid.innerHTML = `<div class="card-subtle" style="grid-column:1/-1">Загружаю иероглифы уровня ${escapeHtml(grade === 'all' ? 'Все' : grade)}…</div>`;
        if (pager) pager.innerHTML = '';
        window.GeulDictDB.browseCatalog(grade).then((rows) => {
          renderHanja._catalogCache[grade] = rows;
          drawCatalog(rows);
        });
      }
      return;
    }

    const list = hanjaSeed
      .map((h) => {
        if (!q) return { h, sc: 1 };
        const rd = (h.reading || '').toLowerCase();
        const mn = (h.meaning || '').toLowerCase();
        if (h.hanja === q || rd === q) return { h, sc: 100 };
        if (h.hanja.includes(q) || rd.startsWith(q)) return { h, sc: 80 };
        if (rd.includes(q) || mn.startsWith(q)) return { h, sc: 60 };
        if (mn.includes(q)) return { h, sc: 40 };
        if ((h.words || []).some((w) => (w.word || '').includes(q) || (w.hanja || '').includes(q) || (w.ru || '').toLowerCase().includes(q))) return { h, sc: 20 };
        return { h, sc: 0 };
      })
      .filter((x) => x.sc > 0)
      .sort((a, b) => q ? (b.sc - a.sc) : 0)
      .map((x) => x.h);

    const ROOT_PER_PAGE = 12;
    const totalRootPages = Math.max(1, Math.ceil(list.length / ROOT_PER_PAGE));
    if (state.hanjaPage > totalRootPages) state.hanjaPage = totalRootPages;
    if (state.hanjaPage < 1) state.hanjaPage = 1;
    const pageList = list.slice((state.hanjaPage - 1) * ROOT_PER_PAGE, state.hanjaPage * ROOT_PER_PAGE);

    const grid = document.getElementById('hanjaGrid');
    grid.innerHTML = pageList.map((h) => `
      <div class="hanja-card ${h.hanja === state.selectedHanja ? 'active' : ''}" data-hanja="${h.hanja}">
        <div class="hanja-big">${h.hanja}</div>
        <div class="hanja-read ko">${escapeHtml(h.reading)}</div>
        <div class="hanja-mean">${escapeHtml(h.meaning)}</div>
      </div>`).join('') || `<div class="card-subtle">Ничего не найдено по запросу «${escapeHtml(q)}».</div>`;

    grid.querySelectorAll('.hanja-card').forEach((card) => {
      card.addEventListener('click', () => {
        grid.querySelectorAll('.hanja-card').forEach((c) => c.classList.remove('active'));
        card.classList.add('active');
        openHanjaModal(card.dataset.hanja);
      });
    });

    renderPagination('hanjaPager', state.hanjaPage, totalRootPages, (pg) => {
      state.hanjaPage = pg;
      renderHanja();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // AI Modal
  function syncAiModelSelectUI(val) {
    const sel = document.getElementById('aiModelSelect');
    const inp = document.getElementById('aiModel');
    if (!sel || !inp) return;
    const presetVals = Array.from(sel.options).map((o) => o.value).filter((v) => v !== '__custom__');
    if (presetVals.includes(val)) {
      sel.value = val;
      inp.style.display = 'none';
    } else {
      sel.value = '__custom__';
      inp.style.display = '';
    }
    inp.value = val || '';
  }
  function openAiModal() {
    const s = window.GeulAI.getSettings();
    document.getElementById('aiProvider').value = s.provider;
    syncAiModelSelectUI(s.model);
    document.getElementById('aiEndpoint').value = s.endpoint;
    document.getElementById('aiApiKey').value = s.apiKey;
    const syncBox = document.getElementById('aiSyncToggle');
    if (syncBox) syncBox.checked = s.syncEnabled !== false;
    document.getElementById('aiEndpointField').style.display = s.provider === 'openai' ? '' : 'none';
    document.getElementById('aiModal').classList.add('open');
  }
  function closeAiModal() {
    document.getElementById('aiModal').classList.remove('open');
  }

  // Export progress
  function exportProgress() {
    const blob = new Blob([JSON.stringify({ drafts: state.drafts, history: state.history, exportedAt: new Date().toISOString() }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `geulspace-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Резервная копия сохранена');
  }

  // Service Worker lifecycle: honest update banner, single reload, auto-check on launch/resume, manual button
  let swReg = null;
  let swRefreshing = false;
  let lastSwCheckAt = 0;

  function showUpdateBanner(waitingWorker) {
    const banner = document.getElementById('updateBanner');
    const applyBtn = document.getElementById('applyUpdateBtn');
    if (!banner || !applyBtn || !waitingWorker) return;
    banner.classList.add('show');
    applyBtn.onclick = () => {
      applyBtn.disabled = true;
      applyBtn.textContent = 'Обновляю…';
      waitingWorker.postMessage('SKIP_WAITING');
    };
  }

  function updateVersionLabel(reg) {
    const lbl = document.getElementById('appVersionLabel');
    if (!lbl || !reg?.active) return;
    const ch = new MessageChannel();
    ch.port1.onmessage = (e) => {
      if (e.data?.version) lbl.textContent = `Версия: ${e.data.version}`;
    };
    try { reg.active.postMessage({ type: 'GET_VERSION' }, [ch.port2]); } catch {}
  }

  async function checkForAppUpdate(manual = false) {
    const btn = document.getElementById('checkUpdateBtn');
    if (!('serviceWorker' in navigator)) {
      if (manual) window.location.reload();
      return;
    }
    const now = Date.now();
    if (!manual && now - lastSwCheckAt < 60000) return;
    lastSwCheckAt = now;

    if (manual && btn) {
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Проверяю…';
    }
    try {
      const reg = swReg || (await navigator.serviceWorker.getRegistration());
      if (!reg) {
        if (manual) {
          showToast('Перезагружаю свежую версию…');
          setTimeout(() => window.location.reload(), 400);
        }
        return;
      }
      await reg.update();
      // Give browser a moment to transition installing -> waiting
      const worker = reg.waiting || reg.installing;
      if (worker) {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) {
          if (manual) {
            showToast('Найдено обновление — устанавливаю…');
            worker.postMessage('SKIP_WAITING');
          } else {
            showUpdateBanner(worker);
          }
          return;
        }
        if (worker.state === 'installing') {
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && navigator.serviceWorker.controller) {
              if (manual) worker.postMessage('SKIP_WAITING');
              else showUpdateBanner(worker);
            }
          });
          return;
        }
      }
      if (manual) showToast('У вас установлена последняя версия');
    } catch {
      if (manual) showToast('Не удалось проверить обновление (проверьте сеть)');
    } finally {
      if (manual && btn) {
        btn.disabled = false;
        btn.innerHTML = `${ico('refresh', 'ico-sm')} Проверить обновление`;
      }
    }
  }

  function initSW() {
    if (!('serviceWorker' in navigator)) return;

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (swRefreshing) return;
      swRefreshing = true;
      window.location.reload();
    });

    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
      swReg = reg;
      updateVersionLabel(reg);

      // If an update is already waiting on launch, activate it smoothly
      if (reg.waiting && navigator.serviceWorker.controller) {
        showUpdateBanner(reg.waiting);
      }

      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            showUpdateBanner(nw);
          }
        });
      });

      // Check for updates automatically on resume (Home Screen PWA friendly)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') checkForAppUpdate(false);
      });
    }).catch(() => {});

    const checkBtn = document.getElementById('checkUpdateBtn');
    if (checkBtn) checkBtn.addEventListener('click', () => checkForAppUpdate(true));
  }

  // Wire events
  function init() {
    initTheme();
    updateAiIndicator();
    renderHandbook();
    renderGrammar();
    renderHanja();
    updateHomeStats();
    initSW();
    renderDailySpotlight();
    document.querySelectorAll('#readingLevelFilters .pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#readingLevelFilters .pill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeReadingLevel = btn.dataset.rlevel;
        renderReadingList();
      });
    });

    renderFooterQuote(false);
    document.querySelectorAll('[data-open-rule]').forEach((btn) => {
      btn.addEventListener('click', () => openRulesPanel(btn.dataset.openRule));
    });
    document.querySelectorAll('[data-rules-back]').forEach((btn) => {
      btn.addEventListener('click', () => {
        showRulesHub();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    document.getElementById('topikListeningBtn')?.addEventListener('click', () => {
      showToast('Раздел 듣기 (Аудирование) скоро появится!');
    });

    document.getElementById('quoteFooter')?.addEventListener('click', () => renderFooterQuote(true));
    document.getElementById('quoteFooterTts')?.addEventListener('click', (e) => {
      e.stopPropagation();
      const ko = document.getElementById('quoteFooterKo')?.textContent || '';
      speakKorean(ko, e.currentTarget);
    });
    document.getElementById('shuffleDailyBtn')?.addEventListener('click', () => {
      renderDailySpotlight(true);
    });

    document.getElementById('themeToggle').addEventListener('click', toggleTheme);
    const newDotsToggle = document.getElementById('showNewDotsToggle');
    if (newDotsToggle) {
      newDotsToggle.checked = isNewDotsEnabled();
      newDotsToggle.addEventListener('change', () => {
        try { localStorage.setItem(NEW_PREF_KEY, newDotsToggle.checked ? '1' : '0'); } catch {}
        applyNewDots();
        if (state.view === 'grammar') renderGrammar();
      });
    }
    renderChangelogBox();
    applyNewDots();

    // Subtle ambient drifting petals (respects prefers-reduced-motion & user toggle) + 5-tap logo Easter egg
    const AMBIENT_PREF_KEY = 'geulspace_ambient_anim_v1';
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isAmbientEnabled = () => {
      if (reduceMotion) return false;
      try { return localStorage.getItem(AMBIENT_PREF_KEY) !== '0'; } catch { return true; }
    };
    const applyAmbientState = () => {
      const on = isAmbientEnabled();
      document.body.classList.toggle('no-ambient-anim', !on);
      if (!on) {
        document.querySelectorAll('.petal-layer .hanok-petal, .petal-layer .ink-glyph').forEach((n) => n.remove());
      }
    };
    const ambientToggle = document.getElementById('ambientAnimToggle');
    if (ambientToggle) {
      ambientToggle.checked = isAmbientEnabled();
      ambientToggle.disabled = reduceMotion;
      ambientToggle.addEventListener('change', () => {
        try { localStorage.setItem(AMBIENT_PREF_KEY, ambientToggle.checked ? '1' : '0'); } catch {}
        applyAmbientState();
        showToast(ambientToggle.checked ? 'Фоновые анимации включены' : 'Фоновые анимации выключены');
      });
    }
    applyAmbientState();

    const spawnPetal = (layer, opts = {}) => {
      if (!layer || !isAmbientEnabled()) return;
      const p = document.createElement('span');
      p.className = 'hanok-petal';
      const startX = opts.x ?? (5 + Math.random() * 90);
      const size = opts.size ?? (8 + Math.random() * 6);
      const dur = opts.dur ?? (12 + Math.random() * 8);
      const sway = (Math.random() < 0.5 ? -1 : 1) * (26 + Math.random() * 44);
      const endX = sway + (Math.random() - 0.5) * 90;
      p.style.left = `${startX}vw`;
      p.style.setProperty('--p-size', `${size.toFixed(1)}px`);
      p.style.setProperty('--p-dur', `${dur.toFixed(1)}s`);
      p.style.setProperty('--p-sway', `${sway.toFixed(0)}px`);
      p.style.setProperty('--p-end-x', `${endX.toFixed(0)}px`);
      p.style.setProperty('--p-op', (opts.op ?? (0.34 + Math.random() * 0.24)).toFixed(2));
      layer.appendChild(p);
      setTimeout(() => p.remove(), Math.ceil(dur * 1000) + 400);
    };
    if (!reduceMotion) {
      const ambientLayer = document.createElement('div');
      ambientLayer.className = 'petal-layer';
      ambientLayer.setAttribute('aria-hidden', 'true');
      document.body.appendChild(ambientLayer);
      const scheduleAmbient = () => {
        if (document.visibilityState === 'visible' && isAmbientEnabled()) {
          spawnPetal(ambientLayer);
          if (Math.random() < 0.72) setTimeout(() => spawnPetal(ambientLayer), 1400);
          if (Math.random() < 0.28) setTimeout(() => spawnPetal(ambientLayer), 3000);
        }
        setTimeout(scheduleAmbient, 5500 + Math.random() * 5500);
      };
      setTimeout(scheduleAmbient, 2000);

      // Ghost calligraphy character drifting softly in the background (auto-removed from DOM)
      const INK_GLYPHS = ['글', '문', '心', '道', '學', '和', '春', '風', '月', '夢', '筆', '詩', '林', '靜'];
      const spawnInkGlyph = () => {
        if (document.visibilityState === 'visible' && isAmbientEnabled()) {
          const g = document.createElement('span');
          g.className = 'ink-glyph';
          g.setAttribute('aria-hidden', 'true');
          g.textContent = INK_GLYPHS[Math.floor(Math.random() * INK_GLYPHS.length)];
          g.style.left = `${(8 + Math.random() * 68).toFixed(1)}vw`;
          g.style.top = `${(14 + Math.random() * 56).toFixed(1)}vh`;
          g.style.setProperty('--g-op', (0.088 + Math.random() * 0.032).toFixed(3));
          ambientLayer.appendChild(g);
          setTimeout(() => g.remove(), 16500);
        }
        setTimeout(spawnInkGlyph, 16000 + Math.random() * 12000);
      };
      setTimeout(spawnInkGlyph, 2800);
    }
    const EASTER_NOTES = [
      '꾸준함이 실력이다 — Постоянство рождает мастерство',
      '천리 길도 한 걸음부터 — Путь в тысячу ли начинается с шага',
      '오늘도 잘 해내고 있어요 — У вас сегодня отлично получается',
      '작은 기록이 큰 변화를 만든다 — Малые записи ведут к большим переменам'
    ];
    let logoTaps = [];
    document.getElementById('brandHome').addEventListener('click', () => {
      setView('home');
      const now = Date.now();
      logoTaps = logoTaps.filter((t) => now - t < 1800);
      logoTaps.push(now);
      if (logoTaps.length >= 5) {
        logoTaps = [];
        const burstLayer = document.createElement('div');
        burstLayer.className = 'petal-layer burst';
        burstLayer.setAttribute('aria-hidden', 'true');
        document.body.appendChild(burstLayer);
        for (let i = 0; i < 12; i++) {
          setTimeout(() => spawnPetal(burstLayer, { dur: 4.5 + Math.random() * 2.5, op: 0.72, size: 9 + Math.random() * 6 }), i * 90);
        }
        setTimeout(() => burstLayer.remove(), 8000);
        showToast(EASTER_NOTES[Math.floor(Math.random() * EASTER_NOTES.length)]);
      }
    });
    document.getElementById('exportDataBtn')?.addEventListener('click', exportProgress);
    document.getElementById('resetScoresBtn')?.addEventListener('click', () => {
      if (!window.confirm('Сбросить всю историю ИИ-оценок и средний балл? Черновики сохранятся.')) return;
      state.history = {};
      state.lastAI = {};
      state.historyIndex = {};
      saveJson(HISTORY_KEY, state.history);
      updateHomeStats();
      if (state.view === 'profile') renderProfileView();
      if (state.view === 'practice') { renderTaskList(); renderWorkspace(); }
      showToast('История ИИ-оценок сброшена');
    });
    document.getElementById('resetDraftsBtn')?.addEventListener('click', () => {
      if (!window.confirm('Удалить все сохранённые черновики? Это действие нельзя отменить.')) return;
      state.drafts = {};
      state.draftMeta = {};
      localStorage.setItem(DRAFT_META_KEY, JSON.stringify(state.draftMeta));
      saveJson(DRAFT_KEY, state.drafts);
      updateHomeStats();
      if (state.view === 'profile') renderProfileView();
      if (state.view === 'practice') { renderTaskList(); renderWorkspace(); }
      showToast('Все черновики сброшены');
    });
    document.getElementById('openAiModal')?.addEventListener('click', () => {
      openAiModal();
    });
    document.getElementById('openAiFromHome')?.addEventListener('click', openAiModal);
    document.getElementById('closeAiModal').addEventListener('click', closeAiModal);
    document.getElementById('cancelAiModal').addEventListener('click', closeAiModal);
    document.getElementById('aiModal').addEventListener('click', (e) => { if (e.target.id === 'aiModal') closeAiModal(); });

    document.getElementById('aiModelSelect')?.addEventListener('change', (e) => {
      const inp = document.getElementById('aiModel');
      if (!inp) return;
      if (e.target.value === '__custom__') {
        inp.style.display = '';
        inp.focus();
      } else {
        inp.style.display = 'none';
        inp.value = e.target.value;
      }
    });
    document.getElementById('aiProvider').addEventListener('change', (e) => {
      const p = e.target.value;
      document.getElementById('aiEndpointField').style.display = p === 'openai' ? '' : 'none';
      const modelInp = document.getElementById('aiModel');
      if (p === 'openai' && modelInp.value.startsWith('gemini')) syncAiModelSelectUI('gpt-4o-mini');
      if (p === 'gemini' && !modelInp.value.startsWith('gemini')) syncAiModelSelectUI('gemini-helium');
    });

    document.getElementById('saveAiModal').addEventListener('click', () => {
      const syncEnabled = document.getElementById('aiSyncToggle')?.checked !== false;
      const selVal = document.getElementById('aiModelSelect')?.value;
      const finalModel = (selVal && selVal !== '__custom__')
        ? selVal
        : document.getElementById('aiModel').value.trim();
      window.GeulAI.saveSettings({
        provider: document.getElementById('aiProvider').value,
        model: finalModel,
        endpoint: document.getElementById('aiEndpoint').value.trim(),
        apiKey: document.getElementById('aiApiKey').value.trim(),
        syncEnabled
      });
      updateAiIndicator();
      closeAiModal();
      if (syncEnabled) pushCloudNow();
      showToast(syncEnabled ? 'Настройки ИИ сохранены и отправлены в аккаунт' : 'Настройки ИИ сохранены только локально');
    });

    document.getElementById('clearAiKeyBtn').addEventListener('click', () => {
      const s = window.GeulAI.getSettings();
      window.GeulAI.saveSettings({ apiKey: '' });
      document.getElementById('aiApiKey').value = '';
      updateAiIndicator();
      if (s.syncEnabled !== false) pushCloudNow();
      showToast('API-ключ удалён');
    });

    document.querySelectorAll('.nav-btn, .tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => setView(btn.dataset.view));
    });

    document.querySelectorAll('[data-goto]').forEach((el) => {
      el.addEventListener('click', () => setView(el.dataset.goto, { filter: el.dataset.filter }));
    });

    document.querySelectorAll('#taskFilters .pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        state.filter = pill.dataset.filter;
        const all = getAllTasks();
        const first = state.filter === 'all' ? all[0] : all.find((t) => t.type === state.filter);
        if (first && !all.find((t) => t.id === state.activeTaskId && (state.filter === 'all' || t.type === state.filter))) {
          state.activeTaskId = first.id;
        }
        renderTaskList();
        renderWorkspace();
      });
    });

    // Generator Modal wiring
    const genModal = document.getElementById('genModal');
    const genErr = document.getElementById('genError');
    const openGen = () => {
      genErr.style.display = 'none';
      if (state.filter !== 'all') document.getElementById('genType').value = state.filter;
      genModal.classList.add('open');
    };
    const closeGen = () => genModal.classList.remove('open');

    document.getElementById('openGenModal').addEventListener('click', openGen);
    document.getElementById('closeGenModal').addEventListener('click', closeGen);
    genModal.addEventListener('click', (e) => { if (e.target.id === 'genModal') closeGen(); });

    document.getElementById('genOfflineBtn').addEventListener('click', () => {
      const type = document.getElementById('genType').value;
      const created = window.GeulGenerator.generateOffline(type);
      window.GeulGenerator.addCustomTask(created);
      state.filter = 'all';
      state.activeTaskId = created.id;
      closeGen();
      renderTaskList();
      renderWorkspace();
      updateHomeStats();
      showToast(`Новое задание Q${type} готово!`);
    });

    document.getElementById('genAiBtn').addEventListener('click', async () => {
      if (!window.GeulAI.isConfigured()) {
        closeGen();
        openAiModal();
        showToast('Добавьте API-ключ для ИИ-генерации или выберите «Офлайн»');
        return;
      }
      const btn = document.getElementById('genAiBtn');
      const type = document.getElementById('genType').value;
      const topic = document.getElementById('genTopic').value.trim();
      genErr.style.display = 'none';
      btn.disabled = true;
      let elapsed = 0;
      btn.innerHTML = '<span class="spinner"></span> Генерирую… 0с';
      const tick = setInterval(() => {
        elapsed++;
        btn.innerHTML = `<span class="spinner"></span> Генерирую… ${elapsed}с`;
      }, 1000);
      try {
        const created = await window.GeulGenerator.generateWithAI({ type, topic });
        state.filter = 'all';
        state.activeTaskId = created.id;
        document.getElementById('genTopic').value = '';
        closeGen();
        renderTaskList();
        renderWorkspace();
        updateHomeStats();
        showToast(`Сгенерировано новое Q${type}!`);
      } catch (err) {
        genErr.innerHTML = `${ico('alert')}<span>${escapeHtml(err.message || String(err))}</span>`;
        genErr.style.display = 'flex';
      } finally {
        clearInterval(tick);
        btn.disabled = false;
        btn.innerHTML = `${ico('sparkles')} Сгенерировать с ИИ`;
      }
    });

    // Auth / Sync + Profile page + closed Login Gate wiring
    const authErr = document.getElementById('authErrorBox');
    const gateChecking = document.getElementById('gateChecking');
    const gateErr = document.getElementById('gateError');
    const gateGoogleBtn = document.getElementById('gateGoogleBtn');

    document.querySelectorAll('#profileTabs .pill').forEach((btn) => {
      btn.addEventListener('click', () => setProfileTab(btn.dataset.ptab));
    });

    populateTtsControls();
    document.getElementById('ttsVoiceSelect')?.addEventListener('change', (e) => {
      const prefs = loadTtsPrefs();
      prefs.voiceURI = e.target.value;
      saveTtsPrefs(prefs);
      _koVoiceCache = pickKoreanVoice();
    });
    document.getElementById('ttsRateRange')?.addEventListener('input', (e) => {
      const r = Number(e.target.value) || 0.92;
      const lbl = document.getElementById('ttsRateLabel');
      if (lbl) lbl.textContent = `${r.toFixed(2)}×`;
      const prefs = loadTtsPrefs();
      prefs.rate = r;
      saveTtsPrefs(prefs);
    });
    document.getElementById('ttsTestBtn')?.addEventListener('click', (e) => {
      speakKorean('한국어 쓰기 연습을 함께 시작해 봅시다.', e.currentTarget);
    });

    const updateAuthUI = (info) => {
      const dot = document.getElementById('authDot');
      const lbl = document.getElementById('authLabel');
      const box = document.getElementById('authSignedInBox');
      const emailEl = document.getElementById('authEmailText');
      const gBtn = document.getElementById('authGoogleBtn');
      const adminPanel = document.getElementById('authAdminPanel');
      const adminTabBtn = document.getElementById('profileAdminTabBtn');

      const wasLocked = document.body.classList.contains('auth-locked');
      const shouldLock = Boolean(info?.configured && !info?.signedIn);
      document.body.classList.toggle('auth-checking', Boolean(info?.checking));
      document.body.classList.toggle('auth-locked', shouldLock);
      if (wasLocked && !shouldLock && info?.signedIn) {
        document.body.classList.add('auth-entering');
        clearTimeout(updateAuthUI._enterT);
        updateAuthUI._enterT = setTimeout(() => {
          document.body.classList.remove('auth-entering');
        }, 480);
      }
      if (gateChecking) gateChecking.style.display = info?.checking ? 'block' : 'none';
      if (gateGoogleBtn) gateGoogleBtn.style.display = info?.checking ? 'none' : 'inline-flex';

      const isAdmin = Boolean(info?.signedIn && info?.isAdmin);
      const canInv = Boolean(info?.signedIn && (info?.isAdmin || info?.canInvite));
      if (dot) dot.classList.toggle('online', Boolean(info?.signedIn));
      if (lbl) lbl.textContent = 'Профиль';
      if (box) box.style.display = info?.signedIn ? 'flex' : 'none';
      if (emailEl) emailEl.textContent = info?.email || '';
      if (gBtn) gBtn.style.display = info?.signedIn ? 'none' : '';
      if (adminTabBtn) adminTabBtn.style.display = canInv ? 'inline-flex' : 'none';
      if (adminPanel) adminPanel.style.display = canInv ? 'block' : 'none';
      const roleBadge = document.getElementById('inviteRoleBadge');
      if (roleBadge) roleBadge.textContent = isAdmin ? 'Владелец' : 'Приглашатель';
    };

    const formatLastSeen = (iso) => {
      if (!iso) return { text: 'ещё не входил', online: false };
      const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
      if (diffSec < 300) return { text: 'Онлайн', online: true };
      if (diffSec < 3600) return { text: `${Math.floor(diffSec / 60)} мин назад`, online: false };
      if (diffSec < 86400) return { text: `${Math.floor(diffSec / 3600)} ч назад`, online: false };
      const days = Math.floor(diffSec / 86400);
      return { text: `${days} д назад`, online: false };
    };

    let cachedInviteItems = [];
    let inviteHasPresenceCols = true;
    let editingInviteEmail = null;

    const paintInviteRows = () => {
      const box = document.getElementById('inviteList');
      const sumBadge = document.getElementById('inviteSummaryBadge');
      const hint = document.getElementById('inviteMigrationHint');
      const sWrap = document.getElementById('inviteSearchWrap');
      if (!box) return;
      const myEmail = (window.GeulAuth?.getStatus().email || '').toLowerCase();
      const q = (document.getElementById('inviteSearchInput')?.value || '').trim().toLowerCase();
      const onlineCount = cachedInviteItems.filter((it) => formatLastSeen(it.last_seen_at).online).length;
      if (sumBadge) {
        sumBadge.style.display = 'inline-flex';
        sumBadge.textContent = inviteHasPresenceCols
          ? `Всего: ${cachedInviteItems.length} · Онлайн: ${onlineCount}`
          : `Всего: ${cachedInviteItems.length}`;
      }
      if (hint) hint.style.display = inviteHasPresenceCols ? 'none' : 'flex';
      if (sWrap) sWrap.style.display = cachedInviteItems.length >= 4 ? 'block' : 'none';

      const rows = cachedInviteItems.filter((it) =>
        !q || it.email.toLowerCase().includes(q) || (it.note || '').toLowerCase().includes(q)
      );
      box.innerHTML = rows.map((item) => {
        const emailLower = item.email.toLowerCase();
        const isMe = emailLower === myEmail;
        const isEditing = editingInviteEmail === emailLower;
        const ls = inviteHasPresenceCols ? formatLastSeen(item.last_seen_at) : null;
        const roleTag = isMe
          ? '<span class="badge badge-gold">вы</span>'
          : (item.can_invite ? '<span class="badge badge-accent">приглашает</span>' : '');
        const dotHtml = ls
          ? `<span class="ai-status-dot${ls.online ? ' online' : ''}" style="margin:0;flex-shrink:0" title="${escapeHtml(ls.text)}"></span>`
          : '';
        if (isEditing) {
          return `
            <div class="check-item info" style="justify-content:space-between;align-items:center;padding:9px 12px;gap:10px;flex-wrap:wrap">
              <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1">
                ${dotHtml}
                <div style="min-width:0;flex:1;display:flex;flex-direction:column;gap:6px">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                    <strong style="word-break:break-all">${escapeHtml(item.email)}</strong>
                    ${roleTag}
                  </div>
                  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
                    <input type="text" class="input" data-note-input autocomplete="off" data-lpignore="true" data-1p-ignore="true" data-bwignore="true" data-form-type="other" value="${escapeHtml(item.note || '')}" maxlength="60" placeholder="Имя или заметка (пусто — убрать)" style="flex:1;min-width:160px;padding:6px 10px;font-size:13px" />
                    <button class="btn btn-primary btn-sm" data-save-note="${escapeHtml(item.email)}" title="Сохранить имя" aria-label="Сохранить имя">${ico('check', 'ico-sm')}</button>
                    <button class="btn btn-ghost btn-sm" data-cancel-note title="Отмена" aria-label="Отмена">${ico('x', 'ico-sm')}</button>
                  </div>
                </div>
              </div>
            </div>`;
        }
        return `
          <div class="check-item info" style="justify-content:space-between;align-items:center;padding:9px 12px;gap:10px;flex-wrap:wrap">
            <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1">
              ${dotHtml}
              <div style="min-width:0">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                  <strong style="word-break:break-all">${escapeHtml(item.email)}</strong>
                  ${item.note ? `<span style="color:var(--text-muted);font-size:12px">· ${escapeHtml(item.note)}</span>` : ''}
                  ${roleTag}
                </div>
                ${ls ? `<div style="font-size:11.5px;color:${ls.online ? 'var(--ok)' : 'var(--text-muted)'};font-weight:${ls.online ? '600' : '400'}">${escapeHtml(ls.text)}</div>` : ''}
              </div>
            </div>
            <div style="display:flex;gap:6px;align-items:center">
              <button class="btn btn-ghost btn-sm" data-edit-note="${escapeHtml(item.email)}" title="Изменить имя" aria-label="Изменить имя">${ico('edit', 'ico-sm')}</button>
              ${isMe ? '' : `
                ${inviteHasPresenceCols ? `<button class="btn btn-ghost btn-sm" data-toggle-invite="${escapeHtml(item.email)}" data-next-val="${item.can_invite ? '0' : '1'}" title="${item.can_invite ? 'Снять право приглашать' : 'Разрешить приглашать друзей'}">${item.can_invite ? 'Снять права' : '+ Приглашать'}</button>` : ''}
                <button class="btn btn-ghost btn-sm" data-rm-email="${escapeHtml(item.email)}" title="Отозвать доступ" aria-label="Отозвать доступ">${ico('x', 'ico-sm')}</button>`}
            </div>
          </div>`;
      }).join('') || `<div style="font-size:12.5px;color:var(--text-muted)">Список пока пуст.</div>`;

      box.querySelectorAll('[data-edit-note]').forEach((btn) => {
        btn.addEventListener('click', () => {
          editingInviteEmail = btn.dataset.editNote.toLowerCase();
          paintInviteRows();
          const inp = box.querySelector('[data-note-input]');
          if (inp) { inp.focus(); inp.select(); }
        });
      });

      const cancelBtn = box.querySelector('[data-cancel-note]');
      if (cancelBtn) {
        cancelBtn.addEventListener('click', () => {
          editingInviteEmail = null;
          paintInviteRows();
        });
      }

      const saveBtn = box.querySelector('[data-save-note]');
      const noteInput = box.querySelector('[data-note-input]');
      if (saveBtn && noteInput) {
        const doSave = async () => {
          const target = saveBtn.dataset.saveNote;
          const nextNote = noteInput.value.trim();
          saveBtn.disabled = true;
          try {
            await window.GeulAuth.updateWhitelistNote(target, nextNote);
            const idx = cachedInviteItems.findIndex((it) => it.email.toLowerCase() === target.toLowerCase());
            if (idx >= 0) cachedInviteItems[idx].note = nextNote || null;
            editingInviteEmail = null;
            paintInviteRows();
            showToast(nextNote ? `Имя обновлено: ${nextNote}` : `Имя очищено: ${target}`);
          } catch (err) {
            saveBtn.disabled = false;
            showToast(err.message || 'Не удалось сохранить имя');
          }
        };
        saveBtn.addEventListener('click', doSave);
        noteInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); doSave(); }
          else if (e.key === 'Escape') { editingInviteEmail = null; paintInviteRows(); }
        });
      }

      box.querySelectorAll('[data-toggle-invite]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const target = btn.dataset.toggleInvite;
          const nextVal = btn.dataset.nextVal === '1';
          try {
            await window.GeulAuth.setCanInvite(target, nextVal);
            showToast(nextVal ? `${target}: теперь может приглашать` : `${target}: права сняты`);
            renderInviteList();
          } catch (err) {
            showToast(err.message || 'Не удалось обновить права');
          }
        });
      });

      box.querySelectorAll('[data-rm-email]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const target = btn.dataset.rmEmail;
          if (!window.confirm(`Отозвать доступ у ${target}?`)) return;
          try {
            await window.GeulAuth.removeWhitelistEmail(target);
            showToast(`Удалён: ${target}`);
            renderInviteList();
          } catch (err) {
            showToast(err.message || 'Ошибка удаления');
          }
        });
      });
    };

    const renderInviteLinkState = async () => {
      const wrap = document.getElementById('inviteLinkBox');
      if (!wrap || !window.GeulAuth) return;
      if (!window.GeulAuth.getStatus().isAdmin) {
        wrap.style.display = 'none';
        return;
      }
      wrap.style.display = 'block';
      const badge = document.getElementById('inviteLinkStatusBadge');
      const hint = document.getElementById('inviteLinkMigrationHint');
      const urlRow = document.getElementById('inviteLinkUrlRow');
      const urlInp = document.getElementById('inviteLinkUrlInput');
      const toggleBtn = document.getElementById('toggleInviteLinkBtn');
      const metaEl = document.getElementById('inviteLinkUsesMeta');
      const rotateBtn = document.getElementById('rotateInviteLinkBtn');
      try {
        const st = await window.GeulAuth.getInviteLinkState();
        if (hint) hint.style.display = 'none';
        if (rotateBtn) rotateBtn.disabled = false;
        if (!st.exists) {
          if (badge) { badge.className = 'badge badge-muted'; badge.textContent = 'Не создана'; }
          if (urlRow) urlRow.style.display = 'none';
          if (toggleBtn) toggleBtn.style.display = 'none';
          if (metaEl) metaEl.textContent = '';
          return;
        }
        if (badge) {
          badge.className = st.isActive ? 'badge badge-ok' : 'badge badge-muted';
          badge.textContent = st.isActive ? 'Открыта' : 'Закрыта';
        }
        if (urlRow) urlRow.style.display = 'flex';
        if (urlInp) urlInp.value = st.url || '';
        if (toggleBtn) {
          toggleBtn.style.display = 'inline-flex';
          toggleBtn.textContent = st.isActive ? 'Закрыть ссылку' : 'Открыть ссылку';
          toggleBtn.dataset.nextActive = st.isActive ? '0' : '1';
          toggleBtn.className = st.isActive ? 'btn btn-secondary btn-sm' : 'btn btn-primary btn-sm';
        }
        if (metaEl) metaEl.textContent = `Входов по этой ссылке: ${st.usesCount || 0}`;
      } catch (err) {
        if (badge) { badge.className = 'badge badge-muted'; badge.textContent = 'Нужен SQL'; }
        if (hint) hint.style.display = 'flex';
        if (urlRow) urlRow.style.display = 'none';
        if (toggleBtn) toggleBtn.style.display = 'none';
        if (metaEl) metaEl.textContent = '';
      }
    };

    const renderInviteList = async () => {
      const box = document.getElementById('inviteList');
      if (!box || !window.GeulAuth) return;
      renderInviteLinkState();
      if (!window.GeulAuth.getStatus().isAdmin) {
        box.innerHTML = `<div style="font-size:12.5px;color:var(--text-muted)">Вы можете приглашать новых друзей. Полный список видит только владелец.</div>`;
        return;
      }
      box.innerHTML = `<div style="font-size:12.5px;color:var(--text-muted)">Загрузка списка…</div>`;
      try {
        const res = await window.GeulAuth.listWhitelist();
        cachedInviteItems = res.items || [];
        inviteHasPresenceCols = Boolean(res.hasPresenceCols);
        paintInviteRows();
      } catch (err) {
        const detail = err?.message || err?.error_description || String(err);
        box.innerHTML = `<div class="check-item warn" style="font-size:12.5px;flex-direction:column;gap:4px"><strong>Не удалось загрузить список:</strong><code>${escapeHtml(detail)}</code></div>`;
      }
    };
    document.getElementById('inviteSearchInput')?.addEventListener('input', paintInviteRows);

    if (gateGoogleBtn) {
      gateGoogleBtn.addEventListener('click', async () => {
        gateErr.style.display = 'none';
        try {
          await window.GeulAuth.signInWithGoogle();
        } catch (err) {
          gateErr.innerHTML = `${ico('alert')}<span>${escapeHtml(err.message || String(err))}</span>`;
          gateErr.style.display = 'flex';
        }
      });
    }

    document.getElementById('copyInviteLinkBtn')?.addEventListener('click', async () => {
      const val = document.getElementById('inviteLinkUrlInput')?.value || '';
      if (!val) return;
      try {
        await navigator.clipboard.writeText(val);
        showToast('Ссылка-приглашение скопирована');
      } catch {
        const inp = document.getElementById('inviteLinkUrlInput');
        if (inp) { inp.select(); document.execCommand('copy'); }
        showToast('Ссылка-приглашение скопирована');
      }
    });

    document.getElementById('toggleInviteLinkBtn')?.addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const nextActive = btn.dataset.nextActive === '1';
      try {
        await window.GeulAuth.setInviteLinkActive(nextActive);
        showToast(nextActive ? 'Ссылка открыта' : 'Ссылка закрыта');
        renderInviteLinkState();
      } catch (err) {
        showToast(err.message || 'Не удалось обновить статус ссылки');
      }
    });

    document.getElementById('rotateInviteLinkBtn')?.addEventListener('click', async () => {
      const already = Boolean(document.getElementById('inviteLinkUrlInput')?.value);
      if (already && !window.confirm('Создать новый адрес ссылки? Старая ссылка сразу перестанет работать.')) return;
      try {
        const res = await window.GeulAuth.generateNewInviteLink();
        showToast('Создана новая открытая ссылка');
        renderInviteLinkState();
        if (res.url) {
          try { await navigator.clipboard.writeText(res.url); showToast('Новая ссылка создана и скопирована'); } catch {}
        }
      } catch (err) {
        showToast(err.message || 'Не удалось создать ссылку');
      }
    });

    const gateInviteBanner = document.getElementById('gateInviteBanner');
    if (gateInviteBanner && window.GeulAuth?.hasPendingInvite?.()) {
      gateInviteBanner.style.display = 'flex';
    }

    if (window.GeulAuth) {
      window.GeulAuth.onChange(updateAuthUI);
      window.GeulAuth.init();

      window.addEventListener('geul:invite-redeemed', () => {
        showToast('Доступ по ссылке-приглашению активирован');
      });

      window.addEventListener('geul:auth-denied', (e) => {
        const reason = e.detail?.reason || '';
        const msg = reason
          ? `Доступ закрыт: ${reason}`
          : `Доступ закрыт: ${e.detail?.email || 'этот email'} не найден в списке приглашённых (whitelist).`;
        authErr.innerHTML = `${ico('xCircle')}<span>${escapeHtml(msg)}</span>`;
        authErr.style.display = 'flex';
        if (gateErr) {
          gateErr.innerHTML = `${ico('xCircle')}<span>${escapeHtml(msg)}</span>`;
          gateErr.style.display = 'flex';
        }
      });

      window.addEventListener('geul:cloud-pulled', (e) => {
        const d = e.detail || {};
        // Merge tombstones (deleted custom tasks)
        const cloudDrafts = (d.drafts && typeof d.drafts === 'object') ? { ...d.drafts } : {};
        const cloudMeta = (cloudDrafts.__meta && typeof cloudDrafts.__meta === 'object') ? cloudDrafts.__meta : {};
        const cloudDeleted = Array.isArray(cloudDrafts.__deleted) ? cloudDrafts.__deleted : [];
        const cloudAi = (cloudDrafts.__ai && typeof cloudDrafts.__ai === 'object') ? cloudDrafts.__ai : null;
        const cloudSrs = (cloudDrafts.__srs && typeof cloudDrafts.__srs === 'object') ? cloudDrafts.__srs : null;
        const cloudTrainer = (cloudDrafts.__trainer && typeof cloudDrafts.__trainer === 'object') ? cloudDrafts.__trainer : null;
        const cloudKnown = (cloudDrafts.__known && typeof cloudDrafts.__known === 'object') ? cloudDrafts.__known : null;
        delete cloudDrafts.__meta;
        delete cloudDrafts.__deleted;
        delete cloudDrafts.__ai;
        delete cloudDrafts.__srs;
        delete cloudDrafts.__trainer;
        delete cloudDrafts.__known;

        if (cloudKnown) {
          try {
            const localKn = loadKnownState();
            const localTs = Date.parse(localKn.updatedAt || '') || 0;
            const cloudTs = Date.parse(cloudKnown.updatedAt || d.updated_at || '') || 0;
            if (!localTs || cloudTs > localTs) {
              const prevJson = JSON.stringify({ g: localKn.g, d: localKn.d });
              const nextG = Array.isArray(cloudKnown.g) ? cloudKnown.g : [];
              const nextD = Array.isArray(cloudKnown.d) ? cloudKnown.d : [];
              const nextJson = JSON.stringify({ g: nextG, d: nextD });
              localStorage.setItem(KNOWN_KEY, JSON.stringify({
                g: nextG,
                d: nextD,
                updatedAt: cloudKnown.updatedAt || d.updated_at || new Date().toISOString()
              }));
              if (prevJson !== nextJson) {
                if (state.view === 'grammar') {
                  if (state.activeGrammarId) {
                    const kb = document.getElementById('grammarKnownBtn');
                    if (kb) {
                      const now = nextG.includes(state.activeGrammarId);
                      kb.classList.toggle('active', now);
                      const sp = kb.querySelector('span');
                      if (sp) sp.textContent = now ? 'Знаю' : 'Отметить «Знаю»';
                    }
                  } else {
                    renderGrammar({ preserveScroll: true });
                  }
                }
                if (state.view === 'hanja' && activeExtraDict) renderExtraDict();
              }
            }
          } catch {}
        }

        if (cloudTrainer) {
          try {
            const localTr = JSON.parse(localStorage.getItem('geulspace_trainer_v1') || 'null') || {};
            const localTs = Date.parse(localTr.updatedAt || '') || 0;
            const cloudTs = Date.parse(cloudTrainer.updatedAt || d.updated_at || '') || 0;
            if (!localTs || cloudTs >= localTs) {
              localStorage.setItem('geulspace_trainer_v1', JSON.stringify(cloudTrainer));
              if (state.view === 'trainer') _renderTrainerView();
              if (state.view === 'profile') _renderProfileTrainerHistory();
            }
          } catch {}
        }

        if (cloudSrs && window.GeulSRS) {
          window.GeulSRS.mergeCloudMap(cloudSrs);
        }

        // Sync AI settings (key/provider/model) strictly inside user's own RLS-protected row
        if (cloudAi && window.GeulAI) {
          const localAi = window.GeulAI.getSettings();
          if (localAi.syncEnabled !== false) {
            const localTs = Date.parse(localAi.updatedAt || '') || 0;
            const cloudTs = Date.parse(cloudAi.updatedAt || d.updated_at || '') || 0;
            if ((!localAi.apiKey && cloudAi.apiKey) || cloudTs > localTs) {
              window.GeulAI.saveSettings({
                provider: cloudAi.provider || localAi.provider,
                model: cloudAi.model || localAi.model,
                endpoint: cloudAi.endpoint || localAi.endpoint,
                apiKey: typeof cloudAi.apiKey === 'string' ? cloudAi.apiKey : localAi.apiKey,
                syncEnabled: true
              }, { updatedAt: cloudAi.updatedAt || d.updated_at || new Date().toISOString() });
              updateAiIndicator();
            }
          }
        }

        const deletedSet = new Set([...(state.deletedCustomIds || []), ...cloudDeleted]);
        state.deletedCustomIds = Array.from(deletedSet).slice(-150);
        localStorage.setItem(DELETED_TASKS_KEY, JSON.stringify(state.deletedCustomIds));

        // Smart per-item timestamp merge for drafts
        Object.keys(cloudDrafts).forEach((tid) => {
          if (deletedSet.has(tid)) return;
          const localTs = Date.parse(state.draftMeta[tid] || '') || 0;
          const cloudTs = Date.parse(cloudMeta[tid] || d.updated_at || '') || 0;
          if (!(tid in state.drafts) || cloudTs > localTs) {
            state.drafts[tid] = cloudDrafts[tid];
            state.draftMeta[tid] = cloudMeta[tid] || d.updated_at || new Date().toISOString();
          }
        });
        localStorage.setItem(DRAFT_KEY, JSON.stringify(state.drafts));
        localStorage.setItem(DRAFT_META_KEY, JSON.stringify(state.draftMeta));

        // Merge AI history deduplicated by timestamp, newest first
        if (d.history && typeof d.history === 'object') {
          Object.keys(d.history).forEach((tid) => {
            if (deletedSet.has(tid)) return;
            const localArr = Array.isArray(state.history[tid]) ? state.history[tid] : [];
            const cloudArr = Array.isArray(d.history[tid]) ? d.history[tid] : [];
            const byAt = new Map();
            [...localArr, ...cloudArr].forEach((item) => {
              if (item?.at && !byAt.has(item.at)) byAt.set(item.at, item);
            });
            state.history[tid] = Array.from(byAt.values())
              .sort((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0))
              .slice(0, 10);
          });
          localStorage.setItem(HISTORY_KEY, JSON.stringify(state.history));
        }

        // Merge custom tasks respecting tombstones
        if (Array.isArray(d.custom_tasks) && window.GeulGenerator) {
          const localCustom = window.GeulGenerator.loadCustomTasks().filter((t) => !deletedSet.has(t.id));
          const seen = new Set(localCustom.map((t) => t.id));
          const merged = [...localCustom];
          d.custom_tasks.forEach((t) => {
            if (t?.id && !deletedSet.has(t.id) && !seen.has(t.id)) merged.push(t);
          });
          localStorage.setItem('geulspace_custom_tasks_v1', JSON.stringify(merged.slice(0, 60)));
        }
        updateHomeStats();
        if (state.view === 'practice') { renderTaskList(); renderWorkspace(); }
        showToast('Прогресс синхронизирован');
      });
    }

    document.getElementById('openAuthModal').addEventListener('click', () => {
      authErr.style.display = 'none';
      setView('profile');
      if (window.GeulAuth?.getStatus().isAdmin) renderInviteList();
    });

    const inviteAddBtn = document.getElementById('inviteAddBtn');
    if (inviteAddBtn) {
      inviteAddBtn.addEventListener('click', async () => {
        const emailInp = document.getElementById('inviteEmailInput');
        const noteInp = document.getElementById('inviteNoteInput');
        try {
          const added = await window.GeulAuth.addWhitelistEmail(emailInp.value, noteInp.value);
          emailInp.value = '';
          noteInp.value = '';
          showToast(`Приглашён: ${added}`);
          renderInviteList();
        } catch (err) {
          showToast(err.message || 'Не удалось добавить email');
        }
      });
    }

    const saveSbBtn = document.getElementById('saveSbCfgBtn');
    if (saveSbBtn) {
      saveSbBtn.addEventListener('click', () => {
        window.GeulAuth.saveConfig({
          url: document.getElementById('sbUrl').value,
          anonKey: document.getElementById('sbAnonKey').value
        });
        window.GeulAuth.init();
        showToast('Подключение Supabase сохранено');
      });
    }

    document.getElementById('authGoogleBtn').addEventListener('click', async () => {
      authErr.style.display = 'none';
      try {
        await window.GeulAuth.signInWithGoogle();
      } catch (err) {
        authErr.innerHTML = `${ico('alert')}<span>${escapeHtml(err.message || String(err))}</span>`;
        authErr.style.display = 'flex';
      }
    });

    document.getElementById('authSignOutBtn').addEventListener('click', async () => {
      await window.GeulAuth.signOut();
      showToast('Вы вышли из аккаунта');
    });

    // Mock Exam Mode (50 min, Q51 + Q52 + Q53 + Q54)
    const mockModal = document.getElementById('mockModal');
    const mockBody = document.getElementById('mockBody');
    const mockTimerBadge = document.getElementById('mockTimerBadge');
    let mockState = { tasks: [], activeIdx: 0, remaining: 3000, timerId: null, finished: false };

    const stopMockTimer = () => {
      if (mockState.timerId) { clearInterval(mockState.timerId); mockState.timerId = null; }
    };

    const renderMockTimer = () => {
      const m = String(Math.floor(mockState.remaining / 60)).padStart(2, '0');
      const s = String(mockState.remaining % 60).padStart(2, '0');
      if (mockTimerBadge) mockTimerBadge.innerHTML = `${ico('clock', 'ico-sm')} ${m}:${s}`;
    };

    const renderMock = () => {
      if (!mockState.tasks.length) return;
      if (mockState.finished) {
        const rows = mockState.tasks.map((t) => {
          const ans = getDraftFor(t);
          const off = window.GeulAI.analyzeOffline(t, ans);
          const errCount = off.checks.filter((c) => c.level === 'err').length;
          const okCount = off.checks.filter((c) => c.level === 'ok').length;
          const chars = t.minChars ? window.Wongoji.countChars(typeof ans === 'string' ? ans : '') : null;
          const statusBadge = errCount > 0 ? '<span class="badge badge-err">есть ошибки</span>' : (okCount >= 2 ? '<span class="badge badge-ok">готово</span>' : '<span class="badge badge-warn">неполно</span>');
          return `<div class="check-item info" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px">
            <div>
              <strong>Q${t.type} · ${t.points}б.</strong> — ${escapeHtml(t.title)}
              <div style="font-size:12px;color:var(--text-muted)">${chars !== null ? `Объём: ${chars} / ${t.minChars}–${t.maxChars}자` : '2 пропуска'} · замечаний: ${errCount}</div>
            </div>
            <div style="display:flex;gap:6px;align-items:center">
              ${statusBadge}
              <button class="btn btn-gold btn-sm" data-mock-open="${t.id}">Открыть для ИИ-оценки</button>
            </div>
          </div>`;
        }).join('');
        mockBody.innerHTML = `
          <div class="card-subtle" style="margin-bottom:12px">
            <h4 style="margin:0 0 4px">Экзамен завершён!</h4>
            <p style="margin:0;font-size:13px;color:var(--text-muted)">Все ответы сохранены в ваши черновики. Откройте каждое задание для точной ИИ-проверки по критериям NIIED и подсчёта итогового балла из 100.</p>
          </div>
          <div class="check-list">${rows}</div>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px">
            <button class="btn btn-secondary" id="mockResumeBtn">Вернуться к ответам</button>
            <button class="btn btn-primary" id="mockCloseDoneBtn">Закрыть</button>
          </div>
        `;
        mockBody.querySelectorAll('[data-mock-open]').forEach((b) => {
          b.addEventListener('click', () => {
            stopMockTimer();
            mockModal.classList.remove('open');
            state.filter = 'all';
            state.activeTaskId = b.dataset.mockOpen;
            setView('practice');
          });
        });
        document.getElementById('mockResumeBtn').addEventListener('click', () => { mockState.finished = false; renderMock(); });
        document.getElementById('mockCloseDoneBtn').addEventListener('click', () => { stopMockTimer(); mockModal.classList.remove('open'); });
        return;
      }

      const t = mockState.tasks[mockState.activeIdx];
      const isEssay = t.type === '53' || t.type === '54';
      const draft = getDraftFor(t);
      const tabs = mockState.tasks.map((mt, idx) => `
        <button class="pill ${idx === mockState.activeIdx ? 'active' : ''}" data-mock-tab="${idx}">Q${mt.type} · ${mt.points}б.</button>
      `).join('');

      mockBody.innerHTML = `
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">${tabs}</div>
        <div class="prompt-box" style="margin-top:0">
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:4px"><strong>Q${t.type}</strong> · ${escapeHtml(t.title)}</div>
          <div class="prompt-ko ko">${t.promptHtml || escapeHtml(t.promptPlain)}</div>
          ${t.svgChart ? `<div class="chart-wrap">${t.svgChart}</div>` : ''}
          ${t.cues ? `<div class="cue-list">${t.cues.map((c) => `<div class="cue-item"><strong>${escapeHtml(c.label)}</strong><span class="ko">${escapeHtml(c.text)}</span></div>`).join('')}</div>` : ''}
        </div>
        ${isEssay ? `
          <div class="editor-toolbar">
            <span class="char-counter" id="mockCounter">${window.Wongoji.countChars(draft)} / ${t.minChars}–${t.maxChars}자</span>
          </div>
          <textarea class="korean-editor ko" id="mockEssayInput" rows="${t.type === '54' ? 8 : 5}" autocomplete="off" data-lpignore="true" data-1p-ignore="true" data-bwignore="true" data-form-type="other" placeholder="Пишите в стиле -ㄴ다/는다…">${escapeHtml(draft)}</textarea>
        ` : `
          <div class="blank-inputs">
            ${t.blanks.map((b) => `<div><label style="display:block;font-size:12px;font-weight:700;margin-bottom:4px">${escapeHtml(b.label)}</label><input class="korean-input ko" type="text" autocomplete="off" data-lpignore="true" data-1p-ignore="true" data-bwignore="true" data-form-type="other" data-mock-blank="${b.key}" value="${escapeHtml(draft[b.key] || '')}" placeholder="Ваш ответ…" /></div>`).join('')}
          </div>
        `}
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:16px">
          <span style="font-size:12px;color:var(--text-muted)">Черновики сохраняются автоматически.</span>
          <div style="display:flex;gap:8px">
            ${mockState.activeIdx < mockState.tasks.length - 1 ? '<button class="btn btn-secondary btn-sm" id="mockNextBtn">Следующее →</button>' : ''}
            <button class="btn btn-gold btn-sm" id="mockFinishBtn">Завершить и проверить</button>
          </div>
        </div>
      `;

      mockBody.querySelectorAll('[data-mock-tab]').forEach((b) => {
        b.addEventListener('click', () => { mockState.activeIdx = Number(b.dataset.mockTab); renderMock(); });
      });
      if (isEssay) {
        const ta = document.getElementById('mockEssayInput');
        ta.addEventListener('input', () => {
          touchDraft(t.id, ta.value);
          const cnt = window.Wongoji.countChars(ta.value);
          const cEl = document.getElementById('mockCounter');
          cEl.textContent = `${cnt} / ${t.minChars}–${t.maxChars}자`;
          cEl.classList.toggle('ok', cnt >= t.minChars && cnt <= t.maxChars);
        });
      } else {
        mockBody.querySelectorAll('[data-mock-blank]').forEach((inp) => {
          inp.addEventListener('input', () => {
            const cur = getDraftFor(t);
            cur[inp.dataset.mockBlank] = inp.value;
            touchDraft(t.id, cur);
          });
        });
      }
      const nextBtn = document.getElementById('mockNextBtn');
      if (nextBtn) nextBtn.addEventListener('click', () => { mockState.activeIdx++; renderMock(); });
      document.getElementById('mockFinishBtn').addEventListener('click', () => {
        stopMockTimer();
        mockState.finished = true;
        renderMock();
      });
    };

    const startMockExam = () => {
      const all = getAllTasks();
      const pick = (tp) => {
        const arr = all.filter((x) => x.type === tp);
        return arr[Math.floor(Math.random() * arr.length)];
      };
      mockState = {
        tasks: ['51', '52', '53', '54'].map(pick).filter(Boolean),
        activeIdx: 0,
        remaining: 50 * 60,
        timerId: null,
        finished: false
      };
      renderMockTimer();
      stopMockTimer();
      mockState.timerId = setInterval(() => {
        if (mockState.remaining > 0) {
          mockState.remaining--;
          renderMockTimer();
        } else {
          stopMockTimer();
          mockState.finished = true;
          renderMock();
          showToast('Время экзамена вышло!');
        }
      }, 1000);
      mockModal.classList.add('open');
      renderMock();
    };

    const btnMockHome = document.getElementById('startMockFromHome');
    const btnMockSide = document.getElementById('startMockFromSidebar');
    if (btnMockHome) btnMockHome.addEventListener('click', startMockExam);
    if (btnMockSide) btnMockSide.addEventListener('click', startMockExam);
    document.getElementById('closeMockModal').addEventListener('click', () => {
      if (mockState.timerId && !window.confirm('Закрыть пробный экзамен? Черновики сохранятся.')) return;
      stopMockTimer();
      mockModal.classList.remove('open');
    });

    const gSearch = document.getElementById('grammarSearch');
    if (gSearch) gSearch.addEventListener('input', () => { state.grammarPage = 1; renderGrammar(); });
    document.getElementById('grammarLevelFilter')?.addEventListener('change', () => { state.grammarPage = 1; renderGrammar(); });
    document.getElementById('grammarTagFilter')?.addEventListener('change', () => { state.grammarPage = 1; renderGrammar(); });
    document.getElementById('grammarPosFilter')?.addEventListener('change', () => { state.grammarPage = 1; renderGrammar(); });
    document.getElementById('grammarSort')?.addEventListener('change', () => { state.grammarPage = 1; renderGrammar(); });
    document.querySelectorAll('#grammarFilters .pill').forEach((p) => {
      p.addEventListener('click', () => {
        state.grammarCategory = p.dataset.gcat;
        state.grammarPage = 1;
        renderGrammar();
      });
    });

    // SRS Flashcards Modal (SM-2)
    const srsModal = document.getElementById('srsModal');
    const srsBody = document.getElementById('srsBody');
    const srsStatsLabel = document.getElementById('srsStatsLabel');
    let srsState = { deck: 'all', queue: [], revealed: false, sessionDone: 0 };

    const updateSrsBadges = () => {
      if (!window.GeulSRS) return;
      const dueAll = window.GeulSRS.getDueCards('all').due.length;
      const btnHome = document.getElementById('openSrsHome');
      if (btnHome) btnHome.innerHTML = `${ico('layers')} Карточки SRS (${dueAll})`;
    };

    const renderSrsCard = () => {
      if (!window.GeulSRS) return;
      document.querySelectorAll('#srsDeckFilters .pill').forEach((p) => {
        p.classList.toggle('active', p.dataset.srsDeck === srsState.deck);
      });
      const stats = window.GeulSRS.getDueCards(srsState.deck);
      srsStatsLabel.textContent = `К повтору: ${srsState.queue.length} из ${stats.total} · пройдено за сессию: ${srsState.sessionDone}`;

      if (!srsState.queue.length) {
        srsBody.innerHTML = `
          <div class="card-subtle" style="text-align:center;padding:28px 18px">
            <div style="color:var(--gold);margin-bottom:10px">${ico('award', 'ico-xl')}</div>
            <h4 style="margin:0 0 6px">На сегодня всё повторено!</h4>
            <p style="margin:0 0 14px;font-size:13.5px;color:var(--text-muted)">Отличная работа. Прогресс сохранён и синхронизирован с аккаунтом.</p>
            <button class="btn btn-primary btn-sm" id="srsDoneCloseBtn">Закрыть</button>
          </div>`;
        document.getElementById('srsDoneCloseBtn').addEventListener('click', () => srsModal.classList.remove('open'));
        updateSrsBadges();
        return;
      }

      const card = srsState.queue[0];
      if (!srsState.revealed) {
        srsBody.innerHTML = `
          <div class="card-subtle" style="text-align:center;padding:34px 18px;min-height:190px;display:flex;flex-direction:column;justify-content:center;align-items:center">
            <span class="badge badge-accent" style="margin-bottom:12px">${escapeHtml(card.badge)}</span>
            <div class="ko" style="font-size:28px;font-weight:700;line-height:1.25">${escapeHtml(card.front)}</div>
            <div class="${card.kind === 'hanja' ? 'hanja' : ''}" style="font-size:15px;color:var(--gold);margin-top:6px">${escapeHtml(card.frontSub || '')}</div>
          </div>
          <button class="btn btn-primary" id="srsRevealBtn" style="width:100%;margin-top:14px;padding:11px">Показать ответ</button>
        `;
        document.getElementById('srsRevealBtn').addEventListener('click', () => {
          srsState.revealed = true;
          renderSrsCard();
        });
        return;
      }

      srsBody.innerHTML = `
        <div class="card-subtle" style="padding:22px 18px;min-height:190px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">
            <span class="badge badge-accent">${escapeHtml(card.badge)}</span>
            <span class="${card.kind === 'hanja' ? 'hanja' : ''}" style="font-size:14px;color:var(--gold)">${escapeHtml(card.frontSub || '')}</span>
          </div>
          <div class="ko" style="font-size:22px;font-weight:700;margin-bottom:4px">${escapeHtml(card.front)}</div>
          <div style="font-size:16px;font-weight:600;color:var(--accent);margin-bottom:10px">${escapeHtml(card.backTitle)}</div>
          <div class="ko" style="font-size:14px;padding:10px 12px;background:var(--wongoji-bg);border:1px solid var(--border);border-radius:10px">
            ${escapeHtml(card.backExample)}
            ${card.backExampleRu ? `<div style="font-size:12.5px;color:var(--text-muted);margin-top:4px">${escapeHtml(card.backExampleRu)}</div>` : ''}
          </div>
          <div style="font-size:12.5px;color:var(--text-muted);margin-top:9px;display:flex;align-items:flex-start;gap:5px">${ico('lightbulb', 'ico-sm')}<span>${escapeHtml(card.backNote)}</span></div>
        </div>
        <div class="grid-4" style="margin-top:14px;gap:8px">
          <button class="btn btn-secondary btn-sm" data-srs-rate="1" style="border-color:var(--err);color:var(--err)">Снова<br><small>10 мин</small></button>
          <button class="btn btn-secondary btn-sm" data-srs-rate="2" style="border-color:var(--warn);color:var(--warn)">Трудно<br><small>×1.2</small></button>
          <button class="btn btn-primary btn-sm" data-srs-rate="3">Хорошо<br><small>обычно</small></button>
          <button class="btn btn-gold btn-sm" data-srs-rate="4">Легко<br><small>+бонус</small></button>
        </div>
      `;

      srsBody.querySelectorAll('[data-srs-rate]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rating = Number(btn.dataset.srsRate);
          window.GeulSRS.reviewCard(card.id, rating);
          srsState.queue.shift();
          if (rating === 1) {
            // Re-insert soon in current session
            srsState.queue.splice(Math.min(2, srsState.queue.length), 0, card);
          } else {
            srsState.sessionDone += 1;
          }
          srsState.revealed = false;
          pushCloudNow();
          updateSrsBadges();
          renderSrsCard();
        });
      });
    };

    const openSrs = (deck = 'all') => {
      srsState = {
        deck,
        queue: window.GeulSRS.getDueCards(deck).due.slice(0, 25),
        revealed: false,
        sessionDone: 0
      };
      srsModal.classList.add('open');
      renderSrsCard();
    };

    updateSrsBadges();
    const srsHomeBtn = document.getElementById('openSrsHome');
    const srsGramBtn = document.getElementById('openSrsGrammar');
    const srsHanjaBtn = document.getElementById('openSrsHanja');
    if (srsHomeBtn) srsHomeBtn.addEventListener('click', () => openSrs('all'));
    if (srsGramBtn) srsGramBtn.addEventListener('click', () => openSrs('grammar'));
    if (srsHanjaBtn) srsHanjaBtn.addEventListener('click', () => openSrs('hanja'));
    document.getElementById('closeSrsModal').addEventListener('click', () => srsModal.classList.remove('open'));
    srsModal.addEventListener('click', (e) => { if (e.target.id === 'srsModal') srsModal.classList.remove('open'); });
    document.querySelectorAll('#srsDeckFilters .pill').forEach((p) => {
      p.addEventListener('click', () => openSrs(p.dataset.srsDeck));
    });

    // Universal instant search on Home (Обзор) — zero server/DB queries
    const homeSearch = document.getElementById('homeGlobalSearch');
    const homeSearchClear = document.getElementById('homeSearchClear');
    const homeSearchRes = document.getElementById('homeSearchResults');
    const renderHomeSearch = () => {
      if (!homeSearch || !homeSearchRes) return;
      const raw = homeSearch.value.trim();
      const q = raw.toLowerCase();
      if (homeSearchClear) homeSearchClear.style.display = raw ? '' : 'none';
      if (!q) {
        homeSearchRes.style.display = 'none';
        homeSearchRes.innerHTML = '';
        return;
      }
      const gHits = grammarList
        .map((g) => ({ g, sc: scoreGrammarMatch(g, q) }))
        .filter((x) => x.sc > 0)
        .sort((a, b) => b.sc - a.sc)
        .slice(0, 6)
        .map((x) => x.g);
      const rHits = readingList.filter((r) =>
        (r.titleKo || '').toLowerCase().includes(q) ||
        (r.titleRu || '').toLowerCase().includes(q) ||
        (r.topic || '').toLowerCase().includes(q) ||
        (r.level || '').toLowerCase().includes(q) ||
        (r.text || '').toLowerCase().includes(q) ||
        (r.gloss || []).some((s) => `${s.ko || ''} ${s.ru || ''}`.toLowerCase().includes(q))
      ).slice(0, 4);
      const tHits = getAllTasks().filter((t) =>
        (t.title || '').toLowerCase().includes(q) ||
        (t.topic || '').toLowerCase().includes(q) ||
        String(t.prompt || '').toLowerCase().includes(q) ||
        `q${t.type}` === q || String(t.type) === q
      ).slice(0, 4);
      const hHits = hanjaSeed.filter((h) =>
        (h.hanja || '').includes(raw) ||
        (h.reading || h.hangul || '').toLowerCase().includes(q) ||
        (h.meaning || '').toLowerCase().includes(q) ||
        (h.hun || '').toLowerCase().includes(q) ||
        (h.words || []).some((w) => (w.word || w.ko || '').includes(raw) || (w.hanja || '').includes(raw) || (w.ru || '').toLowerCase().includes(q))
      ).slice(0, 4);
      const dHits = [];
      if (window._geulDicts) {
        const cq = normCompact(q);
        for (const [dictKey, badge] of [['idioms', '관용어'], ['sajaseong', '사자성어'], ['mimetics', '의성·의태']]) {
          const arr = window._geulDicts[dictKey] || [];
          for (const it of arr) {
            const term = String(it.term || '').toLowerCase();
            const cterm = normCompact(term);
            const match =
              term.includes(q) ||
              (cq && cterm.includes(cq)) ||
              (it.hanja || '').includes(raw) ||
              (it.ru || '').toLowerCase().includes(q) ||
              (it.defKo || '').toLowerCase().includes(q);
            if (match) {
              dHits.push({ dictKey, badge, item: it, sc: (term === q || (cq && cterm === cq)) ? 3 : (term.includes(q) || (it.hanja || '').includes(raw) ? 2 : 1) });
            }
          }
        }
        dHits.sort((a, b) => b.sc - a.sc);
      }

      const rows = [];
      gHits.forEach((g) => rows.push(`<button class="home-sr-item" type="button" data-hs-g="${escapeHtml(g.id)}"><div class="home-sr-main"><span class="home-sr-title ko">${escapeHtml(g.pattern)}</span><span class="home-sr-sub">${escapeHtml(g.meaningRu)}</span></div><span class="badge badge-gold">문법</span></button>`));
      dHits.slice(0, 4).forEach((dh, i) => rows.push(`<button class="home-sr-item" type="button" data-hs-d="${i}"><div class="home-sr-main"><span class="home-sr-title ko">${escapeHtml(dh.item.term)}${dh.item.hanja ? ` <span class="hanja" style="color:var(--gold);font-size:12px">${escapeHtml(dh.item.hanja)}</span>` : ''}</span><span class="home-sr-sub">${escapeHtml(dh.item.ru || '')}</span></div><span class="badge badge-accent">${dh.badge}</span></button>`));
      rHits.forEach((r) => rows.push(`<button class="home-sr-item" type="button" data-hs-r="${escapeHtml(r.id)}"><div class="home-sr-main"><span class="home-sr-title ko">${escapeHtml(r.titleKo)}</span><span class="home-sr-sub">${escapeHtml(r.titleRu)}</span></div><span class="badge badge-accent">읽기</span></button>`));
      tHits.forEach((t) => rows.push(`<button class="home-sr-item" type="button" data-hs-t="${escapeHtml(t.id)}"><div class="home-sr-main"><span class="home-sr-title">${escapeHtml(t.title)}</span><span class="home-sr-sub">Q${escapeHtml(t.type)} · ${escapeHtml(t.topic || '')}</span></div><span class="badge badge-muted">쓰기</span></button>`));
      hHits.forEach((h) => rows.push(`<button class="home-sr-item" type="button" data-hs-h="${escapeHtml(h.hanja)}"><div class="home-sr-main"><span class="home-sr-title"><span class="hanja">${escapeHtml(h.hanja)}</span> · <span class="ko">${escapeHtml(h.reading || h.hangul || '')}</span></span><span class="home-sr-sub">${escapeHtml(h.meaning || h.hun || '')}</span></div><span class="badge badge-ok">한자</span></button>`));
      rows.push(`<button class="home-sr-item" type="button" data-hs-fullhanja="1"><div class="home-sr-main"><span class="home-sr-title">Искать «${escapeHtml(raw)}» в полной базе 한자</span><span class="home-sr-sub">9 031 знак · этимология · слова TOPIK</span></div><span class="badge badge-muted">→</span></button>`);

      homeSearchRes.innerHTML = rows.join('');
      homeSearchRes.style.display = 'flex';
      homeSearchRes.querySelectorAll('[data-hs-g]').forEach((b) => b.addEventListener('click', () => { setView('grammar'); openGrammarDetail(b.dataset.hsG); }));
      homeSearchRes.querySelectorAll('[data-hs-d]').forEach((b) => b.addEventListener('click', () => {
        const dh = dHits[Number(b.dataset.hsD)];
        if (dh) openDictEntryModal(dh.item);
      }));
      homeSearchRes.querySelectorAll('[data-hs-r]').forEach((b) => b.addEventListener('click', () => { setView('reading'); openReadingDetail(b.dataset.hsR); }));
      homeSearchRes.querySelectorAll('[data-hs-t]').forEach((b) => b.addEventListener('click', () => { state.activeTaskId = b.dataset.hsT; setView('practice'); }));
      homeSearchRes.querySelectorAll('[data-hs-h]').forEach((b) => b.addEventListener('click', () => { openHanjaModal(b.dataset.hsH); }));
      homeSearchRes.querySelector('[data-hs-fullhanja]')?.addEventListener('click', () => {
        const hs = document.getElementById('hanjaSearch');
        if (hs) hs.value = raw;
        setView('hanja');
        openDictSection('hanja');
        if (hs) hs.dispatchEvent(new Event('input'));
      });
    };
    homeSearch?.addEventListener('input', renderHomeSearch);
    homeSearch?.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { homeSearch.value = ''; renderHomeSearch(); }
    });
    homeSearchClear?.addEventListener('click', () => {
      if (homeSearch) { homeSearch.value = ''; homeSearch.focus(); }
      renderHomeSearch();
    });

    // Smart offline Daily Lesson Trainer (Тренер)
    const TRAINER_KEY = 'geulspace_trainer_v1';
    const loadTrainerState = () => {
      try {
        return JSON.parse(localStorage.getItem(TRAINER_KEY) || '{}') || {};
      } catch {
        return {};
      }
    };
    const saveTrainerState = (ts, syncCloud = true) => {
      ts.updatedAt = new Date().toISOString();
      try { localStorage.setItem(TRAINER_KEY, JSON.stringify(ts)); } catch {}
      if (syncCloud) pushCloudNow();
    };
    const pickRandom = (arr, n = 1) => {
      const copy = arr.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy.slice(0, n);
    };
    const getTrainerCounts = (ts) => {
      if (ts?.counts && typeof ts.counts === 'object') {
        return {
          g: Math.max(0, Math.min(5, Number(ts.counts.g) || 0)),
          h: Math.max(0, Math.min(3, Number(ts.counts.h) || 0)),
          r: Math.max(0, Math.min(3, Number(ts.counts.r) || 0)),
          w: Math.max(0, Math.min(3, Number(ts.counts.w) || 0))
        };
      }
      const inc = ts?.inc || { g: true, h: true, r: true, w: true };
      return {
        g: inc.g ? 2 : 0,
        h: inc.h ? 1 : 0,
        r: inc.r ? 1 : 0,
        w: inc.w ? 1 : 0
      };
    };
    const updateTrainerTotalBadge = (counts) => {
      const el = document.getElementById('trainerTotalBadge');
      if (!el) return;
      const sum = (counts.g || 0) + (counts.h || 0) + (counts.r || 0) + (counts.w || 0);
      el.textContent = `Итого: ${sum}`;
    };
    const buildTrainerLesson = () => {
      const ts = loadTrainerState();
      const lvl = ts.level || 'all';
      const cnt = getTrainerCounts(ts);
      const total = cnt.g + cnt.h + cnt.r + cnt.w;
      if (total <= 0) {
        showToast('Выберите хотя бы 1 блок для урока');
        return null;
      }
      const gPool = grammarList.filter((g) => lvl === 'all' || g.level === lvl);
      const rPool = readingList.filter((r) => lvl === 'all' || r.level === lvl);
      const tPool = getAllTasks();
      const hanjaChars = cnt.h && hanjaSeed.length ? pickRandom(hanjaSeed, cnt.h).map((x) => x.hanja) : [];
      const readingIds = cnt.r && (rPool.length || readingList.length) ? pickRandom(rPool.length ? rPool : readingList, cnt.r).map((x) => x.id) : [];
      const taskIds = cnt.w && tPool.length ? pickRandom(tPool, cnt.w).map((x) => x.id) : [];
      const lesson = {
        createdAt: new Date().toISOString().slice(0, 10),
        level: lvl,
        grammarIds: cnt.g ? pickRandom(gPool.length ? gPool : grammarList, cnt.g).map((x) => x.id) : [],
        hanjaChars,
        hanjaChar: hanjaChars[0] || null,
        readingIds,
        readingId: readingIds[0] || null,
        taskIds,
        taskId: taskIds[0] || null,
        doneKeys: []
      };
      ts.lesson = lesson;
      saveTrainerState(ts);
      return lesson;
    };
    function renderTrainerView() {
      const wrap = document.getElementById('trainerLessonWrap');
      if (!wrap) return;
      const ts = loadTrainerState();
      const lvl = ts.level || 'all';
      const cnt = getTrainerCounts(ts);
      document.querySelectorAll('#trainerLevelPills .pill').forEach((p) => {
        p.classList.toggle('active', p.dataset.trLvl === lvl);
      });
      const setSel = (id, v) => { const el = document.getElementById(id); if (el) el.value = String(v); };
      setSel('trCntGrammar', cnt.g);
      setSel('trCntHanja', cnt.h);
      setSel('trCntReading', cnt.r);
      setSel('trCntWriting', cnt.w);
      updateTrainerTotalBadge(cnt);

      const lesson = ts.lesson;
      if (!lesson) {
        wrap.innerHTML = `
          <div class="card-subtle" style="grid-column:1 / -1;text-align:center;padding:24px 16px">
            <div style="font-size:15px;font-weight:700;margin-bottom:4px">Сейчас активного урока нет</div>
            <div style="font-size:13px;color:var(--text-muted);margin-bottom:12px">Настройте уровень и модули выше и нажмите «Собрать новый урок». Он сохранится и синхронизируется между устройствами, пока вы сами его не очистите или не замените.</div>
            <button class="btn btn-primary btn-sm" type="button" id="trainerEmptyBuildBtn">Собрать новый урок</button>
          </div>`;
        const fill = document.getElementById('trainerProgressFill');
        const pText = document.getElementById('trainerProgressText');
        const sBadge = document.getElementById('trainerStatsBadge');
        if (fill) fill.style.width = '0%';
        if (pText) pText.textContent = '0 из 0';
        if (sBadge) sBadge.textContent = `Уроков завершено: ${ts.completedCount || 0}`;
        wrap.querySelector('#trainerEmptyBuildBtn')?.addEventListener('click', () => {
          buildTrainerLesson();
          renderTrainerView();
          showToast('Собран новый урок');
        });
        return;
      }
      const done = new Set(lesson.doneKeys || []);
      const steps = [];

      (lesson.grammarIds || []).forEach((gid, idx) => {
        const g = grammarList.find((x) => x.id === gid);
        if (!g) return;
        const k = `g:${g.id}`;
        steps.push({
          key: k,
          html: `
            <div class="card trainer-step${done.has(k) ? ' done' : ''}">
              <div class="trainer-step-head">
                <span class="badge badge-gold">문법 ${idx + 1} · ${escapeHtml(g.level || '')}</span>
                <label class="trainer-done-check"><input type="checkbox" data-tr-done="${escapeHtml(k)}" ${done.has(k) ? 'checked' : ''} /> Готово</label>
              </div>
              <div class="ko" style="font-size:18px;font-weight:700;color:var(--accent)">${escapeHtml(g.pattern)}</div>
              <div style="font-size:13.5px;font-weight:600">${escapeHtml(g.meaningRu)}</div>
              <div class="card-subtle" style="padding:10px 12px;font-size:12.5px">
                <div class="ko" style="font-weight:500">${escapeHtml(g.exampleKo || '')}</div>
                <div style="color:var(--text-muted);margin-top:3px">${escapeHtml(g.exampleRu || '')}</div>
              </div>
              <div style="display:flex;gap:8px;margin-top:auto;padding-top:4px;align-items:center">
                <button class="btn btn-secondary btn-sm" type="button" data-tr-open-g="${escapeHtml(g.id)}">Открыть разбор →</button>
                <button class="tts-btn" type="button" data-tr-tts="${escapeHtml(g.exampleKo || g.pattern)}" aria-label="Озвучить">${ico('volume', 'ico-sm')}</button>
              </div>
            </div>`
        });
      });

      const hList = Array.isArray(lesson.hanjaChars) && lesson.hanjaChars.length
        ? lesson.hanjaChars
        : (lesson.hanjaChar ? [lesson.hanjaChar] : []);
      hList.forEach((hChar, idx) => {
        const h = hanjaSeed.find((x) => x.hanja === hChar);
        if (!h) return;
        const k = `h:${h.hanja}`;
        const label = hList.length > 1 ? `한자 ${idx + 1} · корень` : '한자 · корень дня';
        steps.push({
          key: k,
          html: `
            <div class="card trainer-step${done.has(k) ? ' done' : ''}">
              <div class="trainer-step-head">
                <span class="badge badge-ok">${label}</span>
                <label class="trainer-done-check"><input type="checkbox" data-tr-done="${escapeHtml(k)}" ${done.has(k) ? 'checked' : ''} /> Готово</label>
              </div>
              <div style="display:flex;align-items:baseline;gap:10px">
                <span class="hanja" style="font-size:32px;color:var(--accent);line-height:1">${escapeHtml(h.hanja)}</span>
                <span class="ko" style="font-size:16px;font-weight:700">${escapeHtml(h.reading || h.hangul || '')}</span>
              </div>
              <div style="font-size:13.5px;font-weight:600">${escapeHtml(h.meaning || h.hun || '')}</div>
              ${(h.words || []).slice(0, 3).map((w) => `<div style="font-size:12.5px;color:var(--text-muted)"><strong class="ko" style="color:var(--text)">${escapeHtml(w.word || w.ko || '')}</strong> — ${escapeHtml(w.ru || '')}</div>`).join('')}
              <div style="margin-top:auto;padding-top:4px">
                <button class="btn btn-secondary btn-sm" type="button" data-tr-open-h="${escapeHtml(h.hanja)}">Полная карточка →</button>
              </div>
            </div>`
        });
      });

      const rList = Array.isArray(lesson.readingIds) && lesson.readingIds.length
        ? lesson.readingIds
        : (lesson.readingId ? [lesson.readingId] : []);
      rList.forEach((rid, idx) => {
        const r = readingList.find((x) => x.id === rid);
        if (!r) return;
        const k = `r:${r.id}`;
        const label = rList.length > 1 ? `읽기 ${idx + 1} · ${escapeHtml(r.level || '')}` : `읽기 · ${escapeHtml(r.level || '')}`;
        steps.push({
          key: k,
          html: `
            <div class="card trainer-step${done.has(k) ? ' done' : ''}">
              <div class="trainer-step-head">
                <span class="badge badge-accent">${label}</span>
                <label class="trainer-done-check"><input type="checkbox" data-tr-done="${escapeHtml(k)}" ${done.has(k) ? 'checked' : ''} /> Готово</label>
              </div>
              <div class="ko" style="font-size:16px;font-weight:700">${escapeHtml(r.titleKo)}</div>
              <div style="font-size:12.5px;color:var(--text-muted)">${escapeHtml(r.titleRu)}</div>
              <div style="font-size:12.5px;line-height:1.45" class="ko">${escapeHtml((r.text || '').slice(0, 92))}…</div>
              <div style="margin-top:auto;padding-top:4px">
                <button class="btn btn-secondary btn-sm" type="button" data-tr-open-r="${escapeHtml(r.id)}">Читать и пройти тест →</button>
              </div>
            </div>`
        });
      });

      const wList = Array.isArray(lesson.taskIds) && lesson.taskIds.length
        ? lesson.taskIds
        : (lesson.taskId ? [lesson.taskId] : []);
      wList.forEach((tid, idx) => {
        const t = getAllTasks().find((x) => x.id === tid);
        if (!t) return;
        const k = `w:${t.id}`;
        const label = wList.length > 1 ? `쓰기 ${idx + 1} · Q${escapeHtml(t.type)}` : `쓰기 · Q${escapeHtml(t.type)}`;
        steps.push({
          key: k,
          html: `
            <div class="card trainer-step${done.has(k) ? ' done' : ''}">
              <div class="trainer-step-head">
                <span class="badge badge-muted">${label}</span>
                <label class="trainer-done-check"><input type="checkbox" data-tr-done="${escapeHtml(k)}" ${done.has(k) ? 'checked' : ''} /> Готово</label>
              </div>
              <div style="font-size:15.5px;font-weight:700">${escapeHtml(t.title)}</div>
              <div style="font-size:12.5px;color:var(--text-muted)">${escapeHtml(t.topic || 'Практика TOPIK II')}</div>
              <div style="margin-top:auto;padding-top:4px">
                <button class="btn btn-secondary btn-sm" type="button" data-tr-open-w="${escapeHtml(t.id)}">Перейти к заданию →</button>
              </div>
            </div>`
        });
      });

      steps.push({
        key: 'listen-soon',
        skipCount: true,
        html: `
          <div class="card trainer-step" style="opacity:0.78">
            <div class="trainer-step-head">
              <span class="badge badge-muted">듣기 · Аудирование</span>
              <span class="badge badge-muted">Скоро</span>
            </div>
            <div style="font-size:13px;color:var(--text-muted);line-height:1.45">Когда добавим раздел 듣기, сюда автоматически будут подставляться короткие аудиозадания под выбранный уровень.</div>
          </div>`
      });

      wrap.innerHTML = steps.map((s) => s.html).join('');
      const trackable = steps.filter((s) => !s.skipCount);
      const doneCount = trackable.filter((s) => done.has(s.key)).length;
      const fill = document.getElementById('trainerProgressFill');
      const pText = document.getElementById('trainerProgressText');
      const sBadge = document.getElementById('trainerStatsBadge');
      if (fill) fill.style.width = `${trackable.length ? Math.round((doneCount / trackable.length) * 100) : 0}%`;
      if (pText) pText.textContent = `${doneCount} из ${trackable.length}`;
      if (sBadge) sBadge.textContent = `Уроков завершено: ${ts.completedCount || 0}`;

      wrap.querySelectorAll('[data-tr-done]').forEach((cb) => {
        cb.addEventListener('change', () => {
          const st = loadTrainerState();
          const arr = new Set(st.lesson?.doneKeys || []);
          if (cb.checked) arr.add(cb.dataset.trDone);
          else arr.delete(cb.dataset.trDone);
          if (st.lesson) st.lesson.doneKeys = Array.from(arr);
          saveTrainerState(st);
          renderTrainerView();
        });
      });
      wrap.querySelectorAll('[data-tr-open-g]').forEach((b) => b.addEventListener('click', () => { setView('grammar'); openGrammarDetail(b.dataset.trOpenG); }));
      wrap.querySelectorAll('[data-tr-open-h]').forEach((b) => b.addEventListener('click', () => openHanjaModal(b.dataset.trOpenH)));
      wrap.querySelectorAll('[data-tr-open-r]').forEach((b) => b.addEventListener('click', () => { setView('reading'); openReadingDetail(b.dataset.trOpenR); }));
      wrap.querySelectorAll('[data-tr-open-w]').forEach((b) => b.addEventListener('click', () => { state.activeTaskId = b.dataset.trOpenW; setView('practice'); }));
      wrap.querySelectorAll('[data-tr-tts]').forEach((b) => b.addEventListener('click', () => speakKorean(b.dataset.trTts, b)));
    }
    document.querySelectorAll('#trainerLevelPills .pill').forEach((p) => {
      p.addEventListener('click', () => {
        const ts = loadTrainerState();
        ts.level = p.dataset.trLvl;
        saveTrainerState(ts);
        renderTrainerView();
      });
    });
    ['trCntGrammar', 'trCntHanja', 'trCntReading', 'trCntWriting'].forEach((id) => {
      document.getElementById(id)?.addEventListener('change', () => {
        const ts = loadTrainerState();
        ts.counts = {
          g: Number(document.getElementById('trCntGrammar')?.value || 0),
          h: Number(document.getElementById('trCntHanja')?.value || 0),
          r: Number(document.getElementById('trCntReading')?.value || 0),
          w: Number(document.getElementById('trCntWriting')?.value || 0),
        };
        updateTrainerTotalBadge(ts.counts);
        saveTrainerState(ts);
      });
    });
    document.getElementById('trainerBuildBtn')?.addEventListener('click', () => {
      if (!buildTrainerLesson()) return;
      renderTrainerView();
      showToast('Собран новый урок');
    });
    document.getElementById('trainerClearBtn')?.addEventListener('click', () => {
      const ts = loadTrainerState();
      if (!ts.lesson) return;
      if (!window.confirm('Очистить текущий урок?')) return;
      ts.lesson = null;
      saveTrainerState(ts);
      renderTrainerView();
      showToast('Текущий урок очищен');
    });
    document.getElementById('trainerCompleteBtn')?.addEventListener('click', () => {
      const ts = loadTrainerState();
      if (!ts.lesson) {
        showToast('Сначала соберите урок');
        return;
      }
      const cur = ts.lesson;
      ts.history = Array.isArray(ts.history) ? ts.history : [];
      const nowD = new Date();
      const pad2 = (n) => String(n).padStart(2, '0');
      ts.history.unshift({
        d: `${nowD.getFullYear()}-${pad2(nowD.getMonth() + 1)}-${pad2(nowD.getDate())}`,
        t: `${pad2(nowD.getHours())}:${pad2(nowD.getMinutes())}`,
        l: cur.level || 'all',
        g: (cur.grammarIds || []).slice(0, 5),
        h: Array.isArray(cur.hanjaChars) ? cur.hanjaChars.slice(0, 3) : (cur.hanjaChar ? [cur.hanjaChar] : []),
        r: Array.isArray(cur.readingIds) ? cur.readingIds.slice(0, 3) : (cur.readingId ? [cur.readingId] : []),
        w: Array.isArray(cur.taskIds) ? cur.taskIds.slice(0, 3) : (cur.taskId ? [cur.taskId] : [])
      });
      if (ts.history.length > 20) ts.history = ts.history.slice(0, 20);
      ts.completedCount = (ts.completedCount || 0) + 1;
      ts.lesson = null;
      saveTrainerState(ts);
      renderTrainerView();
      renderProfileTrainerHistory();
      showToast('Урок сохранён в историю профиля!');
    });

    document.getElementById('clearTrainerHistBtn')?.addEventListener('click', () => {
      const ts = loadTrainerState();
      if (!(ts.history || []).length && !ts.completedCount) return;
      if (!window.confirm('Очистить всю историю уроков?')) return;
      ts.history = [];
      ts.completedCount = 0;
      saveTrainerState(ts);
      renderTrainerView();
      renderProfileTrainerHistory();
      showToast('История уроков очищена');
    });

    function renderProfileTrainerHistory() {
      const box = document.getElementById('profileTrainerHistory');
      const cnt = document.getElementById('profileTrainerCount');
      if (!box) return;
      const ts = loadTrainerState();
      const hist = Array.isArray(ts.history) ? ts.history : [];
      if (cnt) cnt.textContent = String(hist.length);
      if (!hist.length) {
        box.innerHTML = `<div style="font-size:12.5px;color:var(--text-muted)">Завершённых уроков пока нет.</div>`;
        return;
      }
      box.innerHTML = hist.map((entry, idx) => {
        const dtShort = entry.d ? entry.d.slice(5).split('-').reverse().join('.') : '';
        const metaTxt = `${dtShort}${entry.t ? ` · ${entry.t}` : ''}`;
        const lvlTxt = entry.l === 'all' ? 'все' : entry.l;
        const gChips = (entry.g || []).map((id) => {
          const g = grammarList.find((x) => x.id === id);
          return g ? `<button class="pill" type="button" data-ph-g="${escapeHtml(g.id)}">${escapeHtml(g.pattern)}</button>` : '';
        }).join('');
        const hArr = Array.isArray(entry.h) ? entry.h : (entry.h ? [entry.h] : []);
        const hChip = hArr.map((hc) => `<button class="pill" type="button" data-ph-h="${escapeHtml(hc)}"><span class="hanja">${escapeHtml(hc)}</span></button>`).join('');
        const rArr = Array.isArray(entry.r) ? entry.r : (entry.r ? [entry.r] : []);
        const rChip = rArr.map((rid) => {
          const rItem = readingList.find((x) => x.id === rid);
          return rItem ? `<button class="pill" type="button" data-ph-r="${escapeHtml(rItem.id)}">읽기</button>` : '';
        }).join('');
        const wArr = Array.isArray(entry.w) ? entry.w : (entry.w ? [entry.w] : []);
        const wChip = wArr.map((wid) => {
          const wItem = getAllTasks().find((x) => x.id === wid);
          return wItem ? `<button class="pill" type="button" data-ph-w="${escapeHtml(wItem.id)}">Q${escapeHtml(wItem.type)}</button>` : '';
        }).join('');
        return `
          <div class="prof-lesson-row">
            <span class="prof-lesson-meta"><strong>${escapeHtml(metaTxt)}</strong> · <span class="badge badge-accent" style="padding:2px 6px;font-size:10.5px">${escapeHtml(lvlTxt)}</span></span>
            <div class="prof-lesson-chips">${gChips}${hChip}${rChip}${wChip}</div>
            <button class="btn btn-ghost btn-sm prof-row-del" type="button" data-del-lesson="${idx}" title="Удалить урок" aria-label="Удалить урок">${ico('x', 'ico-sm')}</button>
          </div>`;
      }).join('');
      box.querySelectorAll('[data-ph-g]').forEach((b) => b.addEventListener('click', () => { setView('grammar'); openGrammarDetail(b.dataset.phG); }));
      box.querySelectorAll('[data-ph-h]').forEach((b) => b.addEventListener('click', () => openHanjaModal(b.dataset.phH)));
      box.querySelectorAll('[data-ph-r]').forEach((b) => b.addEventListener('click', () => { setView('reading'); openReadingDetail(b.dataset.phR); }));
      box.querySelectorAll('[data-ph-w]').forEach((b) => b.addEventListener('click', () => { state.activeTaskId = b.dataset.phW; setView('practice'); }));
      box.querySelectorAll('[data-del-lesson]').forEach((b) => b.addEventListener('click', () => {
        if (!window.confirm('Удалить этот урок из истории?')) return;
        const st = loadTrainerState();
        const i = Number(b.dataset.delLesson);
        if (Array.isArray(st.history) && i >= 0 && i < st.history.length) {
          st.history.splice(i, 1);
          st.completedCount = Math.max(0, (st.completedCount || 1) - 1);
          saveTrainerState(st);
          renderTrainerView();
          renderProfileTrainerHistory();
          showToast('Урок удалён');
        }
      }));
    }

    _renderTrainerView = renderTrainerView;
    _renderProfileTrainerHistory = renderProfileTrainerHistory;
    document.querySelectorAll('[data-open-dict]').forEach((btn) => {
      btn.addEventListener('click', () => openDictSection(btn.dataset.openDict));
    });
    document.querySelectorAll('[data-dict-back]').forEach((btn) => {
      btn.addEventListener('click', () => {
        showDictHub();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
    document.querySelectorAll('#dictExtraKnownFilters .pill').forEach((p) => {
      p.addEventListener('click', () => {
        extraDictKnownFilter = p.dataset.dkFilter || 'all';
        extraDictPage = 1;
        renderExtraDict();
      });
    });
    document.querySelectorAll('#dictExtraTopicFilters .pill').forEach((p) => {
      p.addEventListener('click', () => {
        extraDictTopicFilter = p.dataset.dtFilter || 'all';
        extraDictPage = 1;
        renderExtraDict();
      });
    });

    // Q25–Q27 Headline Idiom Trainer (100% offline, uses dictionaries.json)
    let hqCorrect = 0;
    let hqTotal = 0;
    const hqModal = document.getElementById('headlineQuizModal');
    const hqBody = document.getElementById('headlineQuizBody');
    const hqBadge = document.getElementById('hqScoreBadge');
    const nextHeadlineQuestion = async () => {
      if (!hqBody) return;
      hqBody.innerHTML = `<div style="color:var(--text-muted);font-size:13.5px">Загружаю словарь…</div>`;
      const data = await loadExtraDicts();
      const pool = [...(data.idioms || []), ...(data.sajaseong || [])].filter((x) => x && x.term && x.ru);
      if (pool.length < 4) return;
      const target = pool[Math.floor(Math.random() * pool.length)];
      const distractors = [];
      const used = new Set([target.id]);
      while (distractors.length < 3 && used.size < pool.length) {
        const cand = pool[Math.floor(Math.random() * pool.length)];
        if (used.has(cand.id)) continue;
        used.add(cand.id);
        distractors.push(cand);
      }
      const options = [target, ...distractors].sort(() => Math.random() - 0.5);
      const exList = target.examples || [];
      const bestEx = exList.find((e) => /TOPIK|Новости/i.test(e.tag || '')) || exList[0];
      const badgeTxt = target.hanja ? '사자성어' : (target.kind || '관용어');

      hqBody.innerHTML = `
        <div class="card-subtle" style="padding:14px">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap">
            <span class="badge badge-accent">${escapeHtml(badgeTxt)}</span>
            ${bestEx?.tag ? `<span class="badge badge-muted">${escapeHtml(bestEx.tag)}</span>` : ''}
          </div>
          <div class="ko" style="font-size:21px;font-weight:700;color:var(--accent);line-height:1.35">${escapeHtml(target.term)}${target.hanja ? ` <span class="hanja" style="color:var(--gold);font-size:16px">(${escapeHtml(target.hanja)})</span>` : ''}</div>
          ${bestEx?.ko ? `<div class="ko" style="font-size:13.5px;color:var(--text-muted);margin-top:6px;line-height:1.5">«${escapeHtml(bestEx.ko)}»</div>` : ''}
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;margin-top:12px" id="hqOptions">
          ${options.map((opt, idx) => `<button class="btn btn-secondary" type="button" data-hq-opt="${idx}" style="justify-content:flex-start;text-align:left;padding:10px 12px;font-size:13.5px">${idx + 1}. ${escapeHtml(opt.ru)}</button>`).join('')}
        </div>
        <div id="hqExplain" style="display:none;margin-top:12px"></div>
      `;
      let answered = false;
      hqBody.querySelectorAll('[data-hq-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (answered) return;
          answered = true;
          const picked = options[Number(btn.dataset.hqOpt)];
          const ok = picked.id === target.id;
          hqTotal += 1;
          if (ok) hqCorrect += 1;
          if (hqBadge) hqBadge.textContent = `${hqCorrect} / ${hqTotal}`;
          hqBody.querySelectorAll('[data-hq-opt]').forEach((b, i) => {
            b.disabled = true;
            if (options[i].id === target.id) {
              b.style.borderColor = 'var(--ok)';
              b.style.background = 'var(--ok-soft)';
              b.style.color = 'var(--ok)';
            } else if (b === btn && !ok) {
              b.style.borderColor = 'var(--err)';
              b.style.background = 'var(--err-soft)';
              b.style.color = 'var(--err)';
            }
          });
          const exp = hqBody.querySelector('#hqExplain');
          if (exp) {
            exp.style.display = 'block';
            exp.innerHTML = `
              <div class="card-subtle" style="padding:12px">
                <div style="font-size:13.5px;font-weight:700;color:${ok ? 'var(--ok)' : 'var(--err)'};margin-bottom:4px">${ok ? 'Верно!' : `Неверно. Правильно: ${escapeHtml(target.ru)}`}</div>
                ${target.defKo ? `<div class="ko" style="font-size:12.5px;color:var(--text-muted);margin-bottom:4px">${escapeHtml(target.defKo)}</div>` : ''}
                ${bestEx?.ru ? `<div style="font-size:12.5px;margin-bottom:8px">${escapeHtml(bestEx.ru)}</div>` : ''}
                <div style="display:flex;gap:8px;flex-wrap:wrap">
                  <button class="btn btn-primary btn-sm" type="button" id="hqNextBtn">Следующий вопрос →</button>
                  <button class="btn btn-ghost btn-sm" type="button" id="hqOpenCardBtn">Открыть карточку</button>
                </div>
              </div>`;
            exp.querySelector('#hqNextBtn')?.addEventListener('click', nextHeadlineQuestion);
            exp.querySelector('#hqOpenCardBtn')?.addEventListener('click', () => openDictEntryModal(target));
          }
        });
      });
    };
    document.getElementById('openHeadlineQuizBtn')?.addEventListener('click', () => {
      hqModal?.classList.add('open');
      nextHeadlineQuestion();
    });
    document.getElementById('closeHeadlineQuizModal')?.addEventListener('click', () => hqModal?.classList.remove('open'));
    hqModal?.addEventListener('click', (e) => { if (e.target.id === 'headlineQuizModal') hqModal.classList.remove('open'); });

    // Unified instant search inside Dictionary hub (한자 + 관용어/속담 + 사자성어 + 의성어/의태어)
    const dhInput = document.getElementById('dictHubSearch');
    const dhClear = document.getElementById('dictHubSearchClear');
    const dhRes = document.getElementById('dictHubSearchResults');
    let dhSeq = 0;
    const renderDictHubSearch = async () => {
      if (!dhInput || !dhRes) return;
      const raw = dhInput.value.trim();
      const q = raw.toLowerCase();
      if (dhClear) dhClear.style.display = raw ? '' : 'none';
      if (!q) {
        dhRes.style.display = 'none';
        dhRes.innerHTML = '';
        return;
      }
      const seq = ++dhSeq;
      const data = await loadExtraDicts().catch(() => null);
      if (seq !== dhSeq) return;
      const cq = normCompact(q);
      const dHits = [];
      if (data) {
        for (const [k, badge] of [['idioms', '관용어 · 속담'], ['sajaseong', '사자성어'], ['mimetics', '의성·의태']]) {
          for (const it of (data[k] || [])) {
            const term = String(it.term || '').toLowerCase();
            const cterm = normCompact(term);
            const hj = String(it.hanja || '').toLowerCase();
            const ru = String(it.ru || '').toLowerCase();
            const defKo = String(it.defKo || '').toLowerCase();
            let sc = 0;
            if (term === q || (hj && hj === q) || (cq && cterm === cq)) sc = 100;
            else if (term.startsWith(q) || (cq && cterm.startsWith(cq))) sc = 80;
            else if (term.includes(q) || (hj && hj.includes(q)) || (cq && cterm.includes(cq))) sc = 60;
            else if (ru.startsWith(q)) sc = 45;
            else if (ru.includes(q) || defKo.includes(q)) sc = 30;
            if (sc > 0) dHits.push({ badge, item: it, sc });
          }
        }
        dHits.sort((a, b) => b.sc - a.sc);
      }
      const hHits = hanjaSeed
        .map((h) => {
          const rd = (h.reading || '').toLowerCase();
          const mn = (h.meaning || '').toLowerCase();
          let sc = 0;
          if (h.hanja === raw || rd === q) sc = 100;
          else if (h.hanja.includes(raw) || rd.startsWith(q)) sc = 80;
          else if (rd.includes(q) || mn.includes(q)) sc = 40;
          else if ((h.words || []).some((w) => (w.word || '').includes(raw) || (w.hanja || '').includes(raw) || (w.ru || '').toLowerCase().includes(q))) sc = 25;
          return { h, sc };
        })
        .filter((x) => x.sc > 0)
        .sort((a, b) => b.sc - a.sc)
        .slice(0, 4)
        .map((x) => x.h);

      const rows = [];
      dHits.slice(0, 8).forEach((dh, i) => rows.push(`<button class="home-sr-item" type="button" data-dh-d="${i}"><div class="home-sr-main"><span class="home-sr-title ko">${escapeHtml(dh.item.term)}${dh.item.hanja ? ` <span class="hanja" style="color:var(--gold);font-size:12px">${escapeHtml(dh.item.hanja)}</span>` : ''}</span><span class="home-sr-sub">${escapeHtml(dh.item.ru || '')}</span></div><span class="badge badge-gold">${escapeHtml(dh.badge)}</span></button>`));
      hHits.forEach((h) => rows.push(`<button class="home-sr-item" type="button" data-dh-h="${escapeHtml(h.hanja)}"><div class="home-sr-main"><span class="home-sr-title"><span class="hanja">${escapeHtml(h.hanja)}</span> · <span class="ko">${escapeHtml(h.reading || '')}</span></span><span class="home-sr-sub">${escapeHtml(h.meaning || '')}</span></div><span class="badge badge-ok">한자</span></button>`));
      rows.push(`<button class="home-sr-item" type="button" data-dh-full="1"><div class="home-sr-main"><span class="home-sr-title">Искать «${escapeHtml(raw)}» в полной базе 한자</span><span class="home-sr-sub">9 031 знак · этимология · слова TOPIK</span></div><span class="badge badge-muted">→</span></button>`);

      dhRes.innerHTML = rows.join('');
      dhRes.style.display = 'flex';
      dhRes.querySelectorAll('[data-dh-d]').forEach((b) => b.addEventListener('click', () => {
        const dh = dHits[Number(b.dataset.dhD)];
        if (dh) openDictEntryModal(dh.item);
      }));
      dhRes.querySelectorAll('[data-dh-h]').forEach((b) => b.addEventListener('click', () => openHanjaModal(b.dataset.dhH)));
      dhRes.querySelector('[data-dh-full]')?.addEventListener('click', () => {
        const hs = document.getElementById('hanjaSearch');
        if (hs) hs.value = raw;
        openDictSection('hanja');
        if (hs) hs.dispatchEvent(new Event('input'));
      });
    };
    dhInput?.addEventListener('input', renderDictHubSearch);
    dhInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { dhInput.value = ''; renderDictHubSearch(); }
    });
    dhClear?.addEventListener('click', () => {
      if (dhInput) { dhInput.value = ''; dhInput.focus(); }
      renderDictHubSearch();
    });
    document.getElementById('dictExtraSearch')?.addEventListener('input', () => {
      extraDictPage = 1;
      renderExtraDict();
    });
    const dictEntryModal = document.getElementById('dictEntryModal');
    const closeDictEntryBtn = document.getElementById('closeDictEntryModal');
    if (closeDictEntryBtn) closeDictEntryBtn.addEventListener('click', () => dictEntryModal?.classList.remove('open'));
    if (dictEntryModal) dictEntryModal.addEventListener('click', (e) => { if (e.target.id === 'dictEntryModal') dictEntryModal.classList.remove('open'); });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const hm = document.getElementById('hanjaModal');
      if (hm?.classList.contains('open')) { hm.classList.remove('open'); return; }
      if (dictEntryModal?.classList.contains('open')) dictEntryModal.classList.remove('open');
    });
    document.addEventListener('click', (e) => {
      const chEl = e.target?.closest?.('[data-hchar]');
      if (!chEl) return;
      e.stopPropagation();
      openAnyHanja(chEl.dataset.hchar);
    });
    document.getElementById('hanjaSearch').addEventListener('input', () => {
      clearTimeout(hanjaDebounce);
      hanjaDebounce = setTimeout(renderHanja, 120);
    });
    document.querySelectorAll('#hanjaGradeFilters .pill').forEach((p) => {
      p.addEventListener('click', () => {
        state.hanjaGrade = p.dataset.hgrade || 'curated';
        state.hanjaPage = 1;
        if (state.hanjaGrade !== 'curated') {
          const hs = document.getElementById('hanjaSearch');
          if (hs && hs.value) hs.value = '';
        }
        renderHanja();
      });
    });
    const hanjaModal = document.getElementById('hanjaModal');
    const closeHanjaBtn = document.getElementById('closeHanjaModal');
    if (closeHanjaBtn) closeHanjaBtn.addEventListener('click', () => hanjaModal.classList.remove('open'));
    if (hanjaModal) hanjaModal.addEventListener('click', (e) => { if (e.target.id === 'hanjaModal') hanjaModal.classList.remove('open'); });

    // IndexedDB Dictionary import & clear controls
    updateDictBadge();
    const importFile = document.getElementById('dictImportFile');
    const importStatus = document.getElementById('dictImportStatus');
    const dictClearBtn = document.getElementById('dictClearBtn');
    if (importFile && window.GeulDictDB) {
      importFile.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        importStatus.textContent = `Читаю ${file.name}…`;
        try {
          const text = await file.text();
          const entries = window.GeulDictDB.parseImportText(text);
          if (!entries.length) {
            importStatus.textContent = 'Не удалось распознать записи в файле.';
            return;
          }
          const saved = await window.GeulDictDB.importEntries(entries, (done, total) => {
            importStatus.textContent = `Импорт в IndexedDB: ${done.toLocaleString()} / ${total.toLocaleString()}…`;
          });
          importStatus.textContent = `Готово! Сохранено ${saved.toLocaleString()} записей.`;
          updateDictBadge();
          renderHanja();
        } catch (err) {
          importStatus.textContent = `Ошибка импорта: ${err.message || String(err)}`;
        }
      });
    }
    if (dictClearBtn && window.GeulDictDB) {
      dictClearBtn.addEventListener('click', async () => {
        if (!window.confirm('Очистить импортированную базу словаря в IndexedDB?')) return;
        await window.GeulDictDB.clearImported();
        if (importStatus) importStatus.textContent = 'База очищена.';
        updateDictBadge();
        renderHanja();
      });
    }

    // Accessibility: close any open modal on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop.open').forEach((m) => m.classList.remove('open'));
      }
    });

    // Bulletproof iOS Safari background scroll lock when any modal is open
    let lockedScrollY = 0;
    let isScrollLocked = false;
    const syncModalScrollLock = () => {
      const anyOpen = Boolean(document.querySelector('.modal-backdrop.open'));
      if (anyOpen && !isScrollLocked) {
        isScrollLocked = true;
        lockedScrollY = window.scrollY || document.documentElement.scrollTop || 0;
        document.documentElement.classList.add('modal-open');
        document.body.classList.add('modal-open');
        document.body.style.position = 'fixed';
        document.body.style.top = `-${lockedScrollY}px`;
        document.body.style.left = '0';
        document.body.style.right = '0';
        document.body.style.width = '100%';
      } else if (!anyOpen && isScrollLocked) {
        isScrollLocked = false;
        document.documentElement.classList.remove('modal-open');
        document.body.classList.remove('modal-open');
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.left = '';
        document.body.style.right = '';
        document.body.style.width = '';
        window.scrollTo(0, lockedScrollY);
      }
    };
    const modalObserver = new MutationObserver(syncModalScrollLock);
    document.querySelectorAll('.modal-backdrop').forEach((m) => {
      modalObserver.observe(m, { attributes: true, attributeFilter: ['class'] });
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
