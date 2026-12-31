// Dual Grading Engine for GeulSpace:
// 1) Instant offline heuristic checker (length, style endings, connectors, paragraphs)
// 2) Live BYOK AI grading via Google Gemini API or OpenAI-compatible endpoint
window.GeulAI = (function () {
  const STORAGE_KEY = 'geulspace_ai_settings_v1';
  const CACHE_KEY = 'geulspace_ai_cache_v1';
  const MAX_CACHE = 25;
  const PROMPT_VER = 'niied-v2';

  let lastCallAt = 0;
  let inFlightKey = null;

  function hashText(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) + h) ^ str.charCodeAt(i);
    }
    return (h >>> 0).toString(36);
  }

  function readCache() {
    try { return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}') || {}; } catch { return {}; }
  }
  function writeCache(map) {
    const entries = Object.entries(map).sort((a, b) => (b[1]?.at || 0) - (a[1]?.at || 0)).slice(0, MAX_CACHE);
    const trimmed = Object.fromEntries(entries);
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(trimmed)); } catch {}
  }

  const DEFAULT_SETTINGS = {
    provider: 'gemini', // 'gemini' | 'openai'
    apiKey: '',
    model: 'gemini-helium',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    syncEnabled: true,
    updatedAt: ''
  };

  function getSettings() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      const merged = { ...DEFAULT_SETTINGS, ...saved };
      if (/^gemini-(2\.5|2\.0|1\.5)/.test(merged.model || '')) {
        merged.model = 'gemini-helium';
      }
      return merged;
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings(next, opts = {}) {
    const merged = {
      ...getSettings(),
      ...next,
      updatedAt: opts.updatedAt || new Date().toISOString()
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    return merged;
  }

  function isConfigured() {
    const s = getSettings();
    return Boolean(s.apiKey && s.apiKey.trim().length > 8);
  }

  // Offline heuristic rubric analysis (instant feedback without API key)
  function analyzeOffline(task, answer) {
    const checks = [];
    const text = typeof answer === 'string' ? answer.trim() : `${answer.a || ''} / ${answer.b || ''}`.trim();

    if (!text || text === '/') {
      return {
        checks: [{ level: 'warn', text: 'Введите ваш ответ, чтобы запустить автоматическую проверку.' }],
        stats: { chars: 0, paragraphs: 0, connectors: 0, styleViolations: 0 }
      };
    }

    if (task.type === '51' || task.type === '52') {
      const a = (answer.a || '').trim();
      const b = (answer.b || '').trim();
      let estScore = 0;
      const maxPoints = task.points || 10;
      if (!a || !b) {
        checks.push({ level: 'warn', text: 'Заполните оба пропуска (㉠ и ㉡), чтобы получить полный разбор.' });
      } else {
        estScore += 3;
        checks.push({ level: 'ok', text: 'Оба пропуска заполнены. Сравните свой стиль с эталоном ниже.' });
      }
      if (task.type === '51') {
        if (/(다\.|ㄴ다|는다)/.test(a + ' ' + b)) {
          checks.push({ level: 'err', text: 'В Q51 обычно используется вежливый/официальный стиль (-습니다 / -십시오 / -을까요?), а не -다.' });
        } else {
          estScore += 2;
          checks.push({ level: 'ok', text: 'Грубых нарушений книжного стиля в Q51 не обнаружено.' });
        }
      } else {
        if (/(요\?|요\.|습니다|ㅂ니다)/.test(a + ' ' + b)) {
          checks.push({ level: 'err', text: 'В Q52 требуется письменный нейтральный стиль (-ㄴ다/는다/이다), избегайте -아요/어요 и -습니다.' });
        } else {
          estScore += 2;
          checks.push({ level: 'ok', text: 'Стиль окончания соответствует формату Q52 (-다).' });
        }
      }
      if (/\s+[.,?!]/.test(a + ' ' + b)) {
        checks.push({ level: 'warn', text: 'Перед знаками препинания (.,?!) в корейском письме пробел не ставится.' });
      }
      // Lexical overlap with model answer
      const modelStr = typeof task.modelAnswer === 'string'
        ? task.modelAnswer
        : `${task.modelAnswer?.a || ''} ${task.modelAnswer?.b || ''}`;
      const stopTok = new Set(['있다', '없다', '하다', '되다', '이다', '수', '것', '및', '등', '때', '위해', '대한']);
      const modelToks = Array.from(new Set((modelStr.match(/[가-힣]{2,}/g) || []).filter((w) => !stopTok.has(w))));
      const userToks = a + ' ' + b;
      const matched = modelToks.filter((w) => userToks.includes(w.slice(0, Math.min(2, w.length))));
      const overlapPct = modelToks.length ? Math.round((matched.length / modelToks.length) * 100) : 0;
      if (a && b && modelToks.length) {
        if (overlapPct >= 50) {
          estScore += 4;
          checks.push({ level: 'ok', text: `Совпадение по ключевым словам с эталоном: ${overlapPct}% (${matched.length} из ${modelToks.length}).` });
        } else if (overlapPct >= 25) {
          estScore += 2;
          checks.push({ level: 'info', text: `Частичное совпадение с эталоном: ${overlapPct}%. Откройте блок «Эталонный ответ», чтобы сравнить формулировку.` });
        } else {
          estScore += 1;
          checks.push({ level: 'warn', text: `Совпадение с ключевыми корнями эталона низкое (${overlapPct}%). Проверьте, передали ли нужный смысл и связку.` });
        }
      }
      return {
        checks,
        stats: {
          chars: text.length,
          paragraphs: 1,
          connectors: 0,
          styleViolations: 0,
          overlapPct,
          estScore: Math.min(maxPoints, estScore),
          maxPoints
        }
      };
    }

    // Q53 & Q54 checks
    const chars = window.Wongoji.countChars(text);
    const min = task.minChars || 200;
    const max = task.maxChars || 300;
    const paragraphs = text.split(/\n+/).map((p) => p.trim()).filter(Boolean);

    if (chars < min * 0.7) {
      checks.push({ level: 'err', text: `Объём: ${chars} знаков (цель ${min}–${max}자). Критический недобор — большой штраф на экзамене.` });
    } else if (chars < min) {
      checks.push({ level: 'warn', text: `Объём: ${chars} знаков (цель ${min}–${max}자). Не хватает ещё ${min - chars} зн. до минимума.` });
    } else if (chars > max) {
      checks.push({ level: 'warn', text: `Объём: ${chars} знаков — превышен лимит ${max}자 на ${chars - max} зн. Сократите лишние повторы.` });
    } else {
      checks.push({ level: 'ok', text: `Отличный объём: ${chars} знаков — точно внутри диапазона ${min}–${max}자.` });
    }

    // Forbidden conversational/polite endings check
    const politeRegex = /([가-힣]+(?:아요|어요|해요|예요|이에요|네요|죠|습니다|ㅂ니다|읍니다))(?=[.?!,\s]|$)/g;
    const matches = [];
    let m;
    while ((m = politeRegex.exec(text)) !== null) {
      if (!matches.includes(m[1])) matches.push(m[1]);
    }
    if (matches.length > 0) {
      checks.push({
        level: 'err',
        text: `Обнаружен неподходящий стиль (-아요/어요 или -습니다): ${matches.slice(0, 6).join(', ')}. В Q${task.type} нужно писать только в -ㄴ다/는다/이다.`
      });
    } else {
      checks.push({ level: 'ok', text: 'Стиль выдержан: запрещённых разговорных/вежливых окончаний (-아요/-습니다) не найдено.' });
    }

    // Paragraph structure check
    if (task.type === '54') {
      if (paragraphs.length < 3) {
        checks.push({ level: 'warn', text: `Абзацев: ${paragraphs.length}. Для Q54 рекомендуется 4 абзаца (서론 · 본론 1 · 본론 2 · 결론).` });
      } else if (paragraphs.length >= 3 && paragraphs.length <= 4) {
        checks.push({ level: 'ok', text: `Структура абзацев хорошая (${paragraphs.length} абзаца).` });
      } else {
        checks.push({ level: 'info', text: `У вас ${paragraphs.length} абзацев — для Q54 обычно компактнее и логичнее 4 абзаца.` });
      }
    } else if (task.type === '53') {
      if (paragraphs.length > 1) {
        checks.push({ level: 'info', text: 'В Q53 обычно пишут одним цельным абзацем (но до 2 допустимо, если логика чёткая).' });
      }
    }

    // Connector check
    const connectorPool = task.type === '53'
      ? ['결과', '따르면', '추세', '양상', '증가', '감소', '늘어나', '줄어들', '반면', '비해', '원인', '전망', '예상', '보인다', '나타났']
      : ['먼저', '첫째', '둘째', '반면', '그러나', '하지만', '따라서', '결국', '결론', '원인', '해결', '필요', '중요', '뿐만', '나아가', '더불어', '통해'];
    const usedConnectors = connectorPool.filter((c) => text.includes(c));
    if (usedConnectors.length >= 4) {
      checks.push({ level: 'ok', text: `Академические маркеры и связки (${usedConnectors.length}): ${usedConnectors.slice(0, 7).join(', ')}.` });
    } else {
      checks.push({ level: 'warn', text: `Мало экзаменационных связок (найдено ${usedConnectors.length}: ${usedConnectors.join(', ') || 'нет'}). Добавьте слова из вкладки «Справочник».` });
    }

    // Spoken-to-written (구어체 → 문어체) vocabulary check before spending AI tokens
    const spokenMap = [
      ['그래서', '따라서 / 그러므로'],
      ['그런데', '그러나 / 반면에'],
      ['하지만', '그러나 / 그렇지만'],
      ['왜냐하면', '그 까닭은 / 원인은'],
      ['엄청', '크게 / 급격히'],
      ['진짜', '실제로 / 매우'],
      ['아주', '매우 / 대단히'],
      ['어쨌든', '결론적으로 / 종합해 보면'],
      ['결국엔', '결국 / 결론적으로'],
      ['점점', '점차 / 지속적으로'],
      ['많아졌', '증가했다 / 급증했다'],
      ['늘었', '증가했다 / 늘었다'],
      ['적어졌', '감소했다 / 하락했다'],
      ['줄었', '감소했다 / 줄었다'],
      ['알게 됐', '드러났다 / 나타났다'],
      ['바뀌었', '변화했다 / 전환되었다']
    ];
    const spokenHits = [];
    spokenMap.forEach(([bad, good]) => {
      if (text.includes(bad)) spokenHits.push(`${bad} → ${good}`);
    });
    if (spokenHits.length > 0) {
      checks.push({
        level: 'warn',
        text: `Разговорная лексика (구어체 → 문어체): ${spokenHits.slice(0, 5).join('; ')}.`
      });
    }

    // Repeated words check (helps diversify vocabulary before AI review)
    const stopWords = new Set(['있다', '있는', '한다', '하는', '된다', '되는', '이다', '것이', '것을', '것은', '것이다', '수있는', '대한', '통해', '위해', '따르면', '그리고', '그러나', '따라서', '때문이다', '때문에', '있으며', '있고', '하는지']);
    const wordCounts = {};
    (text.match(/[가-힣]{2,}/g) || []).forEach((w) => {
      if (stopWords.has(w)) return;
      wordCounts[w] = (wordCounts[w] || 0) + 1;
    });
    const repeats = Object.entries(wordCounts)
      .filter(([, cnt]) => cnt >= (task.type === '53' ? 3 : 4))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([w, cnt]) => `${w} (×${cnt})`);
    if (repeats.length > 0) {
      checks.push({
        level: 'warn',
        text: `Частые повторы слов: ${repeats.join(', ')}. Попробуйте заменить часть синонимами.`
      });
    }

    // Check spotted Hanja seed roots
    if (window.GEUL_HANJA_SEED) {
      const spotted = [];
      window.GEUL_HANJA_SEED.forEach((h) => {
        h.words.forEach((w) => {
          if (text.includes(w.word) && !spotted.includes(`${w.word}(${w.hanja})`)) {
            spotted.push(`${w.word}(${w.hanja})`);
          }
        });
      });
      if (spotted.length > 0) {
        checks.push({ level: 'info', text: `Использованы ключевые 한자-слова: ${spotted.slice(0, 6).join(', ')}.` });
      }
    }

    // Punctuation spacing check (원고지 rule)
    const badPunctSpaces = (text.match(/\s+[.,?!]/g) || []).length;
    if (badPunctSpaces > 0) {
      checks.push({ level: 'warn', text: `Обнаружено ${badPunctSpaces} лишн. пробел(ов) перед точкой/запятой — в 원고지 это считается ошибкой.` });
    }

    // Sentence count & run-on sentence check
    const sentences = text.split(/[.?!]+/).map((s) => s.trim()).filter((s) => s.length >= 4);
    const longSentences = sentences.filter((s) => s.length > 90);
    if (sentences.length > 0) {
      if (longSentences.length > 0) {
        checks.push({ level: 'warn', text: `Предложений: ${sentences.length}. Найдено слишком длинных (>90 зн.): ${longSentences.length} — разбейте на более чёткие фразы.` });
      } else {
        checks.push({ level: 'info', text: `Предложений: ${sentences.length}, средняя длина ~${Math.round(chars / Math.max(1, sentences.length))} знаков.` });
      }
    }

    // Q53 prompt numbers/years coverage check
    let cueHitPct = null;
    if (task.type === '53') {
      const cueText = `${task.promptPlain || ''} ${(task.cues || []).map((c) => c.text || '').join(' ')}`;
      const nums = Array.from(new Set(cueText.match(/\d{2,4}(?:년|%|만|명|억|배)?/g) || [])).slice(0, 8);
      if (nums.length >= 2) {
        const usedNums = nums.filter((n) => text.includes(n.replace(/[년%만명억배]/g, '')));
        cueHitPct = Math.round((usedNums.length / nums.length) * 100);
        if (usedNums.length >= Math.min(3, nums.length)) {
          checks.push({ level: 'ok', text: `Цифры и годы из графика учтены: ${usedNums.slice(0, 6).join(', ')} (${cueHitPct}%).` });
        } else {
          checks.push({ level: 'warn', text: `В тексте мало цифр из условия (${usedNums.length} из ${nums.length}). Обязательно укажите ключевые годы и значения.` });
        }
      }
    }

    // Model vocabulary overlap %
    const modelStr = typeof task.modelAnswer === 'string' ? task.modelAnswer : '';
    const modelToks = Array.from(new Set((modelStr.match(/[가-힣]{2,}/g) || []).filter((w) => !stopWords.has(w))));
    const matchedToks = modelToks.filter((w) => text.includes(w.slice(0, 2)));
    const overlapPct = modelToks.length ? Math.round((matchedToks.length / modelToks.length) * 100) : 0;

    // Heuristic offline rubric estimate (clearly labeled as estimate, not official AI grading)
    const maxPoints = task.points || (task.type === '54' ? 50 : 30);
    let scoreRatio = 0;
    if (chars >= min && chars <= max) scoreRatio += 0.30;
    else if (chars >= min * 0.75 && chars <= max * 1.15) scoreRatio += 0.18;
    else if (chars >= min * 0.5) scoreRatio += 0.08;
    if (matches.length === 0) scoreRatio += 0.22;
    else if (matches.length <= 2) scoreRatio += 0.08;
    scoreRatio += Math.min(0.18, usedConnectors.length * 0.035);
    if (task.type === '54') {
      if (paragraphs.length >= 3 && paragraphs.length <= 4) scoreRatio += 0.12;
      else if (paragraphs.length >= 2) scoreRatio += 0.06;
    } else {
      scoreRatio += 0.06;
      if (cueHitPct !== null) scoreRatio += (cueHitPct / 100) * 0.06;
    }
    scoreRatio += Math.min(0.12, (overlapPct / 100) * 0.18);
    if (spokenHits.length > 0) scoreRatio -= Math.min(0.08, spokenHits.length * 0.02);
    if (badPunctSpaces > 0) scoreRatio -= 0.04;
    if (repeats.length > 0) scoreRatio -= Math.min(0.05, repeats.length * 0.015);
    const estScore = Math.max(0, Math.min(maxPoints, Math.round(scoreRatio * maxPoints)));

    return {
      checks,
      stats: {
        chars,
        paragraphs: paragraphs.length,
        sentences: sentences.length,
        connectors: usedConnectors.length,
        styleViolations: matches.length,
        overlapPct,
        estScore,
        maxPoints
      }
    };
  }

  const GRADER_SYSTEM_INSTRUCTION = `Ты — строгий официальный экзаменатор TOPIK II (쓰기), отвечающий на русском (корейские примеры — на хангыле).
Оценивай БЕЗ поблажек по критериям NIIED:
1) 내용 및 과제 수행 (полнота ответа, данные графика, без копирования условия)
2) 글의 전개 구조 (логика, абзацы, связки)
3) 언어 사용 ×2 (грамматика, частицы, 맞춤법, 띄어쓰기, лексика, строгий стиль -ㄴ다/는다/이다 в Q52–Q54; вежливый -습니다/-십시오 в Q51)
Всегда начинай первую строку со счёта: **Балл:** \`X / MAX\`.`;

  function buildPrompt(task, answer) {
    const userText = typeof answer === 'string'
      ? answer.trim()
      : `㉠: ${answer.a || '(пусто)'}\n㉡: ${answer.b || '(пусто)'}`;
    const lenInfo = task.minChars ? `Лимит: ${task.minChars}~${task.maxChars}자 (ученик: ${window.Wongoji.countChars(userText)}자).` : '';
    const cuesText = task.cues ? task.cues.map((c) => `- ${c.label}: ${c.text}`).join('\n') : '';
    const modelRef = typeof task.modelAnswer === 'string' ? task.modelAnswer : `㉠ ${task.modelAnswer.a} / ㉡ ${task.modelAnswer.b}`;

    return `Q${task.type} (макс. ${task.points} б.) · ${task.title}
${lenInfo}
Условие: ${task.promptPlain}
${cuesText ? `Данные:\n${cuesText}\n` : ''}
Ответ ученика:
${userText}

Эталон (ориентир): ${modelRef}

Формат ответа (компактно и по делу):
1. **Балл:** \`X / ${task.points}\` (короткая разбивка: 내용 / 구조 / 언어×2).
2. **Ошибки:** таблица Markdown \`Оригинал | Исправление | Причина\` (проверь окончания, частицы, 띄어쓰기, стиль).
3. **Улучшенная версия** мыслей ученика (уровень 5–6급).
4. **3 коротких совета** + 3 ключевых слова (с 한자 в скобках).`;
  }

  async function callGeminiFast(settings, prompt, opts = {}) {
    const model = (settings.model || 'gemini-helium').trim();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const baseGenConfig = {
      temperature: opts.temperature ?? 0.3,
      maxOutputTokens: opts.maxOutputTokens ?? 1800,
      ...(opts.responseMimeType ? { responseMimeType: opts.responseMimeType } : {})
    };
    const fastGenConfig = {
      ...baseGenConfig,
      thinkingConfig: { thinkingLevel: 'LOW' }
    };

    const bodyFor = (genConfig) => {
      const b = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: genConfig
      };
      if (opts.systemInstruction) {
        b.systemInstruction = { parts: [{ text: opts.systemInstruction }] };
      }
      return b;
    };

    const doFetch = async (genConfig) => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), opts.timeoutMs || 45000);
      try {
        return await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': settings.apiKey.trim()
          },
          body: JSON.stringify(bodyFor(genConfig)),
          signal: controller.signal
        });
      } catch (err) {
        if (err && err.name === 'AbortError') {
          throw new Error('ИИ не ответил за 45 секунд. Попробуйте gemini-3.5-flash-lite или повторите позже.');
        }
        throw err;
      } finally {
        clearTimeout(timeout);
      }
    };

    let res = await doFetch(fastGenConfig);
    if (res.status === 400) {
      res = await doFetch(baseGenConfig);
    }
    // Single automatic backoff retry for transient rate-limit / overload
    if (res.status === 429 || res.status === 503) {
      await new Promise((r) => setTimeout(r, 1500));
      res = await doFetch(fastGenConfig);
      if (res.status === 400) res = await doFetch(baseGenConfig);
    }
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`Ошибка Gemini API (${res.status}): ${errBody.slice(0, 220) || 'проверьте ключ и модель.'}`);
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('\n') || '';
    if (!text) throw new Error('Gemini вернул пустой ответ. Попробуйте ещё раз.');
    const tokens = data?.usageMetadata?.totalTokenCount || null;
    if (opts.returnMeta) return { text, tokens, cached: false };
    return text;
  }

  async function gradeWithAI(task, answer) {
    const settings = getSettings();
    if (!settings.apiKey || !settings.apiKey.trim()) {
      throw new Error('API-ключ не указан. Нажмите «ИИ» вверху или скопируйте готовый промпт.');
    }

    const userText = typeof answer === 'string'
      ? answer.trim().replace(/\s+/g, ' ')
      : `${(answer.a || '').trim()}|${(answer.b || '').trim()}`;
    if (!userText || userText === '|') {
      throw new Error('Сначала введите ваш ответ, чтобы не тратить токены впустую.');
    }

    const cacheKey = `${PROMPT_VER}:${settings.provider}:${settings.model}:${task.id}:${hashText(userText)}`;
    const cache = readCache();
    if (cache[cacheKey]?.text) {
      return { text: cache[cacheKey].text, tokens: 0, cached: true };
    }

    if (inFlightKey === cacheKey) {
      throw new Error('Этот ответ уже проверяется — дождитесь результата.');
    }
    const now = Date.now();
    if (now - lastCallAt < 1800) {
      throw new Error('Подождите секунду перед следующим запросом (защита лимита API).');
    }
    lastCallAt = now;
    inFlightKey = cacheKey;

    const prompt = buildPrompt(task, answer);

    try {
      let result;
      if (settings.provider === 'gemini') {
        result = await callGeminiFast(settings, prompt, {
          systemInstruction: GRADER_SYSTEM_INSTRUCTION,
          temperature: 0.25,
          maxOutputTokens: 1800,
          timeoutMs: 45000,
          returnMeta: true
        });
      } else {
        const endpoint = (settings.endpoint || 'https://api.openai.com/v1/chat/completions').trim();
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${settings.apiKey.trim()}`
          },
          body: JSON.stringify({
            model: (settings.model || 'gpt-4o-mini').trim(),
            messages: [
              { role: 'system', content: GRADER_SYSTEM_INSTRUCTION },
              { role: 'user', content: prompt }
            ],
            temperature: 0.25,
            max_tokens: 1800
          })
        });
        if (!res.ok) {
          const errBody = await res.text().catch(() => '');
          throw new Error(`Ошибка AI API (${res.status}): ${errBody.slice(0, 220) || 'проверьте endpoint, ключ и модель.'}`);
        }
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content || '';
        if (!text) throw new Error('Модель вернула пустой ответ.');
        result = { text, tokens: data?.usage?.total_tokens || null, cached: false };
      }

      cache[cacheKey] = { text: result.text, at: Date.now() };
      writeCache(cache);
      return result;
    } finally {
      inFlightKey = null;
    }
  }

  // Minimal safe Markdown -> HTML renderer for AI commentary
  function renderMarkdown(md) {
    if (!md) return '';
    let s = md
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Tables
    s = s.replace(/(^\|.+\|\n\|[\s:|-]+\|\n(?:\|.+\|\n?)*)/gm, (block) => {
      const lines = block.trim().split('\n').filter(Boolean);
      if (lines.length < 2) return block;
      const parseRow = (line) => line.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const headers = parseRow(lines[0]);
      const bodyRows = lines.slice(2).map(parseRow);
      return `<table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${bodyRows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    });

    // Headings
    s = s.replace(/^####\s+(.+)$/gm, '<h4>$1</h4>');
    s = s.replace(/^###\s+(.+)$/gm, '<h3>$1</h3>');
    s = s.replace(/^##\s+(.+)$/gm, '<h3>$1</h3>');

    // Blockquotes
    s = s.replace(/^&gt;\s+(.+)$/gm, '<blockquote>$1</blockquote>');

    // Ordered lists (1. 2. 3.)
    s = s.replace(/(^(?:\d+\.\s+.+\n?)+)/gm, (m) => {
      const items = m.trim().split('\n').map((l) => `<li>${l.replace(/^\d+\.\s+/, '')}</li>`).join('');
      return `<ol>${items}</ol>`;
    });

    // Unordered lists
    s = s.replace(/(^(?:[-*•]\s+.+\n?)+)/gm, (m) => {
      const items = m.trim().split('\n').map((l) => `<li>${l.replace(/^[-*•]\s+/, '')}</li>`).join('');
      return `<ul>${items}</ul>`;
    });

    // Inline code, bold, italic
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');

    // Paragraphs
    s = s.split(/\n{2,}/).map((block) => {
      const trimmed = block.trim();
      if (!trimmed) return '';
      if (/^<(h3|h4|table|ul|ol|blockquote)/.test(trimmed)) return trimmed;
      return `<p>${trimmed.replace(/\n/g, '<br>')}</p>`;
    }).join('\n');

    return s;
  }

  // Extracts numeric score like "38 / 50" or "24/30" from AI review markdown
  function extractScore(md, maxPoints) {
    if (!md) return null;
    const re = new RegExp(`(\\d{1,2}(?:[.,]\\d+)?)\\s*\\/\\s*${maxPoints}\\b`);
    const m = String(md).match(re);
    if (!m) return null;
    const val = Number(m[1].replace(',', '.'));
    if (Number.isNaN(val) || val < 0 || val > maxPoints) return null;
    return Math.round(val * 10) / 10;
  }

  return {
    getSettings,
    saveSettings,
    isConfigured,
    analyzeOffline,
    buildPrompt,
    gradeWithAI,
    callGeminiFast,
    renderMarkdown,
    extractScore
  };
})();
