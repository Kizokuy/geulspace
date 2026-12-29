// IndexedDB-backed Korean–Hanja Dictionary Engine for GeulSpace
// Supports instant search across thousands of imported entries + syllable breakdown.
window.GeulDictDB = (function () {
  const DB_NAME = 'geulspace_dict_v1';
  const DB_VERSION = 1;
  const STORE = 'entries';
  const BUNDLED_FLAG = 'geulspace_dict_bundled_ver';
  const BUNDLED_VER = '0.5.0';
  let dbPromise = null;
  let bundledPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB недоступен в этом браузере'));
        return;
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE)) {
          const store = db.createObjectStore(STORE, { keyPath: 'id' });
          store.createIndex('hangul', 'hangul', { unique: false });
          store.createIndex('hanja', 'hanja', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('Ошибка открытия IndexedDB'));
    });
    return dbPromise;
  }

  function getCuratedRoots() {
    return [...(window.GEUL_HANJA_SEED || []), ...(window.GEUL_HANJA_EXT || [])];
  }

  // Build syllable -> root map from curated roots (instant, zero async wait)
  function getSyllableIndex() {
    const map = {};
    getCuratedRoots().forEach((entry) => {
      const r = entry.reading;
      if (!map[r]) map[r] = [];
      map[r].push(entry);
    });
    return map;
  }

  // Decomposes a Korean Hangul word syllable-by-syllable using known Hanja roots
  function decomposeWord(raw) {
    const clean = String(raw || '').replace(/[^가-힣]/g, '').trim();
    if (!clean) return [];
    const idx = getSyllableIndex();
    return Array.from(clean).map((syl) => ({
      syllable: syl,
      candidates: idx[syl] || []
    }));
  }

  async function countImported() {
    try {
      const db = await openDB();
      return await new Promise((resolve) => {
        const tx = db.transaction(STORE, 'readonly');
        const req = tx.objectStore(STORE).count();
        req.onsuccess = () => resolve(req.result || 0);
        req.onerror = () => resolve(0);
      });
    } catch {
      return 0;
    }
  }

  async function clearImported() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const req = tx.objectStore(STORE).clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  // Parses either:
  // 1) libhangul hanja.txt format ("가:佳:아름다울 가" per line, '#' comments)
  // 2) hanjadict table.json format ({ "雪": "눈 설", ... })
  // 3) GeulSpace array JSON ([{ hangul, hanja, meaning }])
  function parseImportText(rawText) {
    const trimmed = String(rawText || '').trim();
    if (!trimmed) return [];
    const out = [];

    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        parsed.forEach((item, i) => {
          const hangul = String(item.hangul || item.word || item.reading || '').trim();
          const hanja = String(item.hanja || '').trim();
          const meaning = String(item.meaning || item.ru || item.def || '').trim();
          if (hangul || hanja) {
            out.push({ id: `${hangul}|${hanja}|${i}`, hangul, hanja, meaning });
          }
        });
      } else {
        Object.entries(parsed).forEach(([hanja, val], i) => {
          const s = String(val || '').trim();
          const parts = s.split(/\s+/);
          const reading = parts.length > 1 ? parts[parts.length - 1] : '';
          out.push({ id: `${reading}|${hanja}|${i}`, hangul: reading, hanja, meaning: s });
        });
      }
      return out;
    }

    // TSV / colon-separated hanja.txt
    const lines = trimmed.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line || line.startsWith('#')) continue;
      const parts = line.includes(':') ? line.split(':') : line.split('\t');
      if (parts.length >= 2) {
        const hangul = parts[0].trim();
        const hanja = parts[1].trim();
        const meaning = (parts[2] || '').trim();
        if (hangul && hanja) {
          out.push({ id: `${hangul}|${hanja}|${i}`, hangul, hanja, meaning });
        }
      }
    }
    return out;
  }

  async function importEntries(entries, onProgress) {
    if (!Array.isArray(entries) || !entries.length) return 0;
    const db = await openDB();
    const BATCH = 1000;
    let saved = 0;
    for (let i = 0; i < entries.length; i += BATCH) {
      const slice = entries.slice(i, i + BATCH);
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE, 'readwrite');
        const store = tx.objectStore(STORE);
        slice.forEach((item) => store.put(item));
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      saved += slice.length;
      if (onProgress) onProgress(saved, entries.length);
    }
    return saved;
  }

  async function searchImported(query, limit = 30) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return [];
    try {
      const db = await openDB();
      return await new Promise((resolve) => {
        const hits = [];
        const tx = db.transaction(STORE, 'readonly');
        const req = tx.objectStore(STORE).openCursor();
        req.onsuccess = (e) => {
          const cursor = e.target.result;
          if (!cursor || hits.length >= limit) {
            resolve(hits);
            return;
          }
          const v = cursor.value;
          if (
            (v.hangul && v.hangul.toLowerCase().includes(q)) ||
            (v.hanja && v.hanja.includes(q)) ||
            (v.meaning && v.meaning.toLowerCase().includes(q))
          ) {
            hits.push(v);
          }
          cursor.continue();
        };
        req.onerror = () => resolve(hits);
      });
    } catch {
      return [];
    }
  }

  // Automatically downloads & indexes the bundled server-hosted dictionary into IndexedDB once
  async function ensureBundledLoaded(onProgress) {
    if (bundledPromise) return bundledPromise;
    bundledPromise = (async () => {
      const curCount = await countImported();
      if (curCount > 1000 && localStorage.getItem(BUNDLED_FLAG) === BUNDLED_VER) {
        return { loaded: false, count: curCount };
      }
      const res = await fetch(`./data/hanja_dict.json?v=${BUNDLED_VER}`);
      if (!res.ok) throw new Error(`Не удалось загрузить словарь (${res.status})`);
      const rows = await res.json();
      const entries = rows.map((r, i) => ({
        id: `${r[0]}|${r[1]}|b${i}`,
        hangul: r[0] || '',
        hanja: r[1] || '',
        meaning: r[2] || ''
      }));
      await clearImported();
      const saved = await importEntries(entries, onProgress);
      try { localStorage.setItem(BUNDLED_FLAG, BUNDLED_VER); } catch {}
      return { loaded: true, count: saved };
    })().catch((err) => {
      bundledPromise = null;
      throw err;
    });
    return bundledPromise;
  }

  // Exact lookup in IndexedDB by single hangul syllable (for rich decomposition)
  async function lookupSyllableInDB(syllable, limit = 10) {
    if (!syllable) return [];
    try {
      const db = await openDB();
      return await new Promise((resolve) => {
        const hits = [];
        const tx = db.transaction(STORE, 'readonly');
        const idx = tx.objectStore(STORE).index('hangul');
        const req = idx.openCursor(IDBKeyRange.only(syllable));
        req.onsuccess = (e) => {
          const cursor = e.target.result;
          if (!cursor || hits.length >= limit) { resolve(hits); return; }
          const v = cursor.value;
          if (v.hanja && v.hanja.length === 1) hits.push(v);
          cursor.continue();
        };
        req.onerror = () => resolve(hits);
      });
    } catch {
      return [];
    }
  }

  return {
    getCuratedRoots,
    decomposeWord,
    lookupSyllableInDB,
    ensureBundledLoaded,
    countImported,
    clearImported,
    parseImportText,
    importEntries,
    searchImported
  };
})();
