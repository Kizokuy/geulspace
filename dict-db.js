// IndexedDB-backed Korean–Hanja Dictionary Engine for GeulSpace
// Supports instant search across thousands of imported entries + syllable breakdown.
window.GeulDictDB = (function () {
  const DB_NAME = 'geulspace_dict_v1';
  const DB_VERSION = 1;
  const STORE = 'entries';
  const BUNDLED_FLAG = 'geulspace_dict_bundled_ver';
  const BUNDLED_VER = '0.62.2';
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

  async function searchImported(query, limit = 24) {
    const rawQ = String(query || '').trim();
    const q = rawQ.toLowerCase();
    if (!q) return [];
    try {
      const db = await openDB();
      const hits = [];
      const seen = new Set();
      const pushHit = (v) => {
        if (!v || seen.has(v.id)) return false;
        seen.add(v.id);
        hits.push(v);
        return hits.length >= limit;
      };

      // 1) Instant exact index lookup by hangul or hanja
      const exactFetch = (indexName, key) => new Promise((resolve) => {
        const out = [];
        try {
          const tx = db.transaction(STORE, 'readonly');
          const req = tx.objectStore(STORE).index(indexName).openCursor(IDBKeyRange.only(key));
          req.onsuccess = (e) => {
            const c = e.target.result;
            if (!c || out.length >= limit * 2) { resolve(out); return; }
            out.push(c.value);
            c.continue();
          };
          req.onerror = () => resolve(out);
        } catch { resolve(out); }
      });

      const [exH, exC] = await Promise.all([
        exactFetch('hangul', rawQ),
        exactFetch('hanja', rawQ)
      ]);
      // Sort by official 한국어문회 grade rank (8급=1 first!), then entries with meaning
      const exactSorted = [...exH, ...exC].sort((a, b) => {
        const ra = (a.rank && a.rank > 0) ? a.rank : 99;
        const rb = (b.rank && b.rank > 0) ? b.rank : 99;
        if (ra !== rb) return ra - rb;
        return (b.meaning ? 1 : 0) - (a.meaning ? 1 : 0);
      });
      for (const v of exactSorted) {
        if (pushHit(v)) return hits;
      }

      // 2) Prefix/substring scan prioritizing entries with meaning
      if (hits.length < limit) {
        const fallbackNoMeaning = [];
        await new Promise((resolve) => {
          const tx = db.transaction(STORE, 'readonly');
          const req = tx.objectStore(STORE).openCursor();
          req.onsuccess = (e) => {
            const cursor = e.target.result;
            if (!cursor || hits.length >= limit) { resolve(); return; }
            const v = cursor.value;
            if (
              !seen.has(v.id) && (
                (v.hangul && v.hangul.toLowerCase().includes(q)) ||
                (v.hanja && v.hanja.includes(rawQ)) ||
                (v.meaning && v.meaning.toLowerCase().includes(q))
              )
            ) {
              if (v.meaning) pushHit(v);
              else if (fallbackNoMeaning.length < limit) fallbackNoMeaning.push(v);
            }
            cursor.continue();
          };
          req.onerror = () => resolve();
        });
        for (const v of fallbackNoMeaning) {
          if (pushHit(v)) break;
        }
      }
      return hits;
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
        meaning: r[2] || '',
        rank: Number(r[3]) || 99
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

  let etymCache = null;
  let etymPromise = null;
  async function getEtymology(hanjaChar) {
    if (!hanjaChar || hanjaChar.length !== 1) return null;
    if (!etymCache) {
      if (!etymPromise) {
        etymPromise = fetch(`./data/hanja_etym.json?v=${BUNDLED_VER}`)
          .then((r) => (r.ok ? r.json() : {}))
          .then((data) => { etymCache = data || {}; return etymCache; })
          .catch(() => { etymPromise = null; return {}; });
      }
      await etymPromise;
    }
    const arr = etymCache?.[hanjaChar];
    if (!Array.isArray(arr)) return null;
    return {
      def: arr[0] || '',
      radical: arr[1] || '',
      decomposition: arr[2] || '',
      type: arr[3] || '',
      hint: arr[4] || '',
      semantic: arr[5] || '',
      phonetic: arr[6] || '',
      ru: arr[7] || ''
    };
  }

  let metaCache = null;
  let metaPromise = null;
  async function getCharMeta(hanjaChar) {
    if (!hanjaChar || hanjaChar.length !== 1) return null;
    if (!metaCache) {
      if (!metaPromise) {
        metaPromise = fetch(`./data/hanja_meta.json?v=${BUNDLED_VER}`)
          .then((r) => (r.ok ? r.json() : {}))
          .then((data) => { metaCache = data || {}; return metaCache; })
          .catch(() => { metaPromise = null; return {}; });
      }
      await metaPromise;
    }
    const arr = metaCache?.[hanjaChar];
    if (!Array.isArray(arr)) return null;
    return {
      level: arr[0] || '',
      rank: arr[1] || 99,
      strokes: arr[2] || 0,
      words: Array.isArray(arr[3]) ? arr[3] : []
    };
  }

  async function browseCatalog(gradeFilter = 'all') {
    if (!metaCache) await getCharMeta('中');
    if (!etymCache) await getEtymology('中');
    const db = await openDB();
    const allRows = await new Promise((resolve) => {
      const rows = [];
      const seen = new Set();
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).openCursor();
      req.onsuccess = (e) => {
        const cursor = e.target.result;
        if (!cursor) { resolve(rows); return; }
        const v = cursor.value;
        if (v.hanja && v.hanja.length === 1 && !seen.has(v.hanja)) {
          const m = metaCache?.[v.hanja];
          const em = etymCache?.[v.hanja];
          const level = Array.isArray(m) ? (m[0] || '') : '';
          const rank = Array.isArray(m) ? (m[1] || 99) : 99;
          const match = gradeFilter === 'all' || (level && level.startsWith(gradeFilter));
          if (match) {
            seen.add(v.hanja);
            const en = Array.isArray(em) ? (em[0] || '') : '';
            const ru = Array.isArray(em) ? (em[7] || '') : '';
            rows.push({ ...v, level, rank, ru, en });
          }
        }
        cursor.continue();
      };
      req.onerror = () => resolve(rows);
    });
    allRows.sort((a, b) => (a.rank - b.rank) || a.hangul.localeCompare(b.hangul, 'ko'));
    return allRows;
  }

  async function lookupByHanja(hanjaChar) {
    const ch = String(hanjaChar || '').trim();
    if (!ch) return null;
    try {
      const db = await openDB();
      return await new Promise((resolve) => {
        const tx = db.transaction(STORE, 'readonly');
        const idx = tx.objectStore(STORE).index('hanja');
        const req = idx.openCursor(IDBKeyRange.only(ch));
        req.onsuccess = (e) => {
          const cursor = e.target.result;
          resolve(cursor ? cursor.value : null);
        };
        req.onerror = () => resolve(null);
      });
    } catch {
      return null;
    }
  }

  let wordIndexCache = null;
  async function searchWords(query, limit = 30) {
    const rawQ = String(query || '').trim();
    if (!rawQ) return [];
    const q = rawQ.toLowerCase();
    if (!metaCache) await getCharMeta('中');
    if (!wordIndexCache) {
      const seen = new Set();
      const list = [];
      const addWord = (word, hanja, ru, en, src) => {
        if (!word) return;
        const key = `${word}|${hanja || ''}`;
        if (seen.has(key)) return;
        seen.add(key);
        list.push({
          word: String(word).trim(),
          hanja: String(hanja || '').trim(),
          ru: String(ru || '').trim(),
          en: String(en || '').trim(),
          src: src || '',
          _hay: `${word} ${hanja || ''} ${ru || ''} ${en || ''}`.toLowerCase()
        });
      };
      getCuratedRoots().forEach((r) => {
        (r.words || []).forEach((w) => addWord(w.word || w.ko, w.hanja, w.ru, '', 'core'));
      });
      if (metaCache && typeof metaCache === 'object') {
        Object.entries(metaCache).forEach(([ch, arr]) => {
          const words = Array.isArray(arr) && Array.isArray(arr[3]) ? arr[3] : [];
          words.forEach((w) => {
            if (Array.isArray(w)) addWord(w[0], String(w[1] || '').replace(/-+$/, ''), w[5] || '', w[4] || '', ch);
          });
        });
      }
      wordIndexCache = list;
    }
    const hits = [];
    for (const item of wordIndexCache) {
      if (!item._hay.includes(q)) continue;
      const wl = item.word.toLowerCase();
      const hl = item.hanja.toLowerCase();
      let sc = 10;
      if (wl === q || (hl && hl === q)) sc = 100;
      else if (wl.startsWith(q) || (hl && hl.startsWith(q))) sc = 80;
      else if (wl.includes(q) || (hl && hl.includes(q))) sc = 60;
      else if (item.ru.toLowerCase().startsWith(q)) sc = 45;
      else if (item.ru.toLowerCase().includes(q)) sc = 35;
      hits.push({ item, sc });
    }
    hits.sort((a, b) => b.sc - a.sc);
    return hits.slice(0, limit).map((x) => x.item);
  }

  return {
    getCuratedRoots,
    decomposeWord,
    lookupSyllableInDB,
    lookupByHanja,
    searchWords,
    ensureBundledLoaded,
    browseCatalog,
    getEtymology,
    getCharMeta,
    countImported,
    clearImported,
    parseImportText,
    importEntries,
    searchImported
  };
})();
