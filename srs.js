// Lightweight SM-2 Spaced Repetition (SRS) engine for GeulSpace (한자 + 문법)
window.GeulSRS = (function () {
  const SRS_KEY = 'geulspace_srs_v1';

  function loadMap() {
    try { return JSON.parse(localStorage.getItem(SRS_KEY) || '{}') || {}; } catch { return {}; }
  }

  function saveMap(map) {
    localStorage.setItem(SRS_KEY, JSON.stringify(map));
  }

  // SM-2 rating: 1 = Again, 2 = Hard, 3 = Good, 4 = Easy
  function computeNext(prev, rating, nowMs = Date.now()) {
    const p = prev || { reps: 0, intervalDays: 0, ease: 2.5, dueAt: 0 };
    let reps = p.reps || 0;
    let intervalDays = p.intervalDays || 0;
    let ease = typeof p.ease === 'number' ? p.ease : 2.5;
    let dueAt = nowMs;

    if (rating === 1) {
      reps = 0;
      intervalDays = 0;
      ease = Math.max(1.3, ease - 0.2);
      dueAt = nowMs + 10 * 60 * 1000; // 10 min
    } else if (rating === 2) {
      reps = Math.max(1, reps);
      intervalDays = intervalDays < 1 ? 1 : Math.round(intervalDays * 1.2);
      ease = Math.max(1.3, ease - 0.15);
      dueAt = nowMs + intervalDays * 86400000;
    } else if (rating === 3) {
      if (reps === 0) intervalDays = 1;
      else if (reps === 1) intervalDays = 3;
      else intervalDays = Math.round(intervalDays * ease);
      reps += 1;
      dueAt = nowMs + intervalDays * 86400000;
    } else {
      if (reps === 0) intervalDays = 4;
      else intervalDays = Math.round(Math.max(1, intervalDays) * ease * 1.3);
      reps += 1;
      ease = Math.min(3.0, ease + 0.15);
      dueAt = nowMs + intervalDays * 86400000;
    }

    return {
      reps,
      intervalDays,
      ease: Math.round(ease * 100) / 100,
      dueAt,
      updatedAt: new Date(nowMs).toISOString()
    };
  }

  function buildDeck(filter = 'all') {
    const cards = [];
    if (filter === 'all' || filter === 'grammar') {
      (window.GEUL_GRAMMAR || []).forEach((g) => {
        cards.push({
          id: `g:${g.id}`,
          kind: 'grammar',
          badge: `문법 · ${g.categoryLabel}`,
          front: g.pattern,
          frontSub: g.usage,
          backTitle: g.meaningRu,
          backExample: g.exampleKo,
          backExampleRu: g.exampleRu,
          backNote: g.examTip
        });
      });
    }
    if (filter === 'all' || filter === 'hanja') {
      const roots = window.GeulDictDB
        ? window.GeulDictDB.getCuratedRoots()
        : (window.GEUL_HANJA_SEED || []);
      roots.forEach((h) => {
        h.words.forEach((w) => {
          cards.push({
            id: `h:${w.word}`,
            kind: 'hanja',
            badge: `한자 · ${h.reading} (${h.hanja})`,
            front: w.word,
            frontSub: w.hanja,
            backTitle: w.ru,
            backExample: w.example,
            backExampleRu: '',
            backNote: `Корень ${h.hanja} (${h.reading}) — ${h.meaning}`
          });
        });
      });
    }
    return cards;
  }

  function getDueCards(filter = 'all', nowMs = Date.now()) {
    const map = loadMap();
    const deck = buildDeck(filter);
    const due = deck.filter((c) => {
      const rec = map[c.id];
      return !rec || (rec.dueAt || 0) <= nowMs;
    });
    // Show overdue/reviewed cards first, then new cards
    due.sort((a, b) => {
      const ra = map[a.id]?.dueAt || Infinity;
      const rb = map[b.id]?.dueAt || Infinity;
      return ra - rb;
    });
    return { due, total: deck.length, reviewed: Object.keys(map).length };
  }

  function reviewCard(cardId, rating) {
    const map = loadMap();
    map[cardId] = computeNext(map[cardId], rating);
    saveMap(map);
    return map[cardId];
  }

  function mergeCloudMap(cloudMap) {
    if (!cloudMap || typeof cloudMap !== 'object') return loadMap();
    const local = loadMap();
    Object.keys(cloudMap).forEach((id) => {
      const c = cloudMap[id];
      const l = local[id];
      if (!c) return;
      const cTs = Date.parse(c.updatedAt || '') || 0;
      const lTs = Date.parse(l?.updatedAt || '') || 0;
      if (!l || cTs > lTs) local[id] = c;
    });
    saveMap(local);
    return local;
  }

  return { loadMap, saveMap, computeNext, buildDeck, getDueCards, reviewCard, mergeCloudMap };
})();
