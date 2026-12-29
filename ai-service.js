// Dual Grading Engine for GeulSpace:
// 1) Instant offline heuristic checker (length, style endings, connectors, paragraphs)
// 2) Live BYOK AI grading via Google Gemini API or OpenAI-compatible endpoint
window.GeulAI = (function () {
  const STORAGE_KEY = 'geulspace_ai_settings_v1';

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
      if (!a || !b) {
        checks.push({ level: 'warn', text: 'Заполните оба пропуска (㉠ и ㉡), чтобы получить полный разбор.' });
      } else {
        checks.push({ level: 'ok', text: 'Оба пропуска заполнены. Сравните свой стиль с эталоном ниже.' });
      }
      if (task.type === '51') {
        if (/(다\.|ㄴ다|는다)/.test(a + ' ' + b)) {
          checks.push({ level: 'err', text: 'В Q51 обычно используется вежливый/официальный стиль (-습니다 / -십시오 / -을까요?), а не -다.' });
        } else {
          checks.push({ level: 'ok', text: 'Грубых нарушений книжного стиля в Q51 не обнаружено.' });
        }
      } else {
        if (/(요\?|요\.|습니다|ㅂ니다)/.test(a + ' ' + b)) {
          checks.push({ level: 'err', text: 'В Q52 требуется письменный нейтральный стиль (-ㄴ다/는다/이다), избегайте -아요/어요 и -습니다.' });
        } else {
          checks.push({ level: 'ok', text: 'Стиль окончания соответствует формату Q52 (-다).' });
        }
      }
      return { checks, stats: { chars: text.length, paragraphs: 1, connectors: 0, styleViolations: 0 } };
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

    return {
      checks,
      stats: { chars, paragraphs: paragraphs.length, connectors: usedConnectors.length, styleViolations: matches.length }
    };
  }

  function buildPrompt(task, answer) {
    const userText = typeof answer === 'string'
      ? answer.trim()
      : `㉠: ${answer.a || '(пусто)'}\n㉡: ${answer.b || '(пусто)'}`;
    const lenInfo = task.minChars ? `Требуемый объём: ${task.minChars}~${task.maxChars}자 (сейчас ~${window.Wongoji.countChars(userText)}자).` : '';
    const cuesText = task.cues ? task.cues.map((c) => `- ${c.label}: ${c.text}`).join('\n') : '';

    return `Ты — строгий официальный экзаменатор TOPIK II (쓰기), говорящий по-русски.
Оцени письменный ответ ученика БЕЗ поблажек и завышения баллов, строго по реальным правилам и рубрике NIIED (국립국제교육원) для единого экзамена TOPIK II:
- Обязательно штрафуй за недобор/перебор объёма (Q53: 200~300자, Q54: 600~700자).
- В Q53/Q54 строго штрафуй за разговорные/вежливые окончания (-아요/어요, -습니다/ㅂ니다) вместо письменного стиля (-ㄴ다/는다/이다).
- В Q54 штрафуй за дословное копирование условия и пропущенные подвопросы.
- Тщательно проверяй частицы, грамматику, 맞춤법, 띄어쓰기 и естественность академического корейского.

### Задание: TOPIK II 쓰기 Q${task.type} (макс. ${task.points} баллов)
Тема: ${task.title}
${lenInfo}
Условие:
${task.promptPlain}
${cuesText ? `\nДанные/план:\n${cuesText}\n` : ''}

### Ответ ученика:
${userText}

### Эталонный ориентир (не требуй дословного совпадения):
${typeof task.modelAnswer === 'string' ? task.modelAnswer : `㉠ ${task.modelAnswer.a} / ㉡ ${task.modelAnswer.b}`}

### Формат твоего разбора (пиши на русском, корейские примеры оставляй на хангыле):
1. **Предварительный балл:** \`X / ${task.points}\`
   - Краткая разбивка по критериям: *내용 및 과제 수행* (содержание), *글의 전개 구조* (структура), *언어 사용* (грамматика, лексика, стиль — двойной вес).
2. **Общая оценка:** 2–3 предложения — что уже получилось хорошо и что больше всего тормозит балл.
3. **Разбор ошибок и улучшений** (таблица Markdown: \`Оригинал | Исправление | Почему / правило\`): проверь грамматику, частицы, 띄어쓰기 (пробелы), 맞춤법 и стиль (-다 vs -아요/-습니다).
4. **Улучшенная версия ответа ученика (목표 5~6급)** с сохранением его собственных мыслей.
5. **Топ-3 рекомендации** для следующей попытки + 3–4 полезных слова (с указанием 한자 в скобках, если это сино-корейская лексика).`;
  }

  async function callGeminiFast(settings, prompt, opts = {}) {
    const model = (settings.model || 'gemini-helium').trim();
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const baseGenConfig = {
      temperature: opts.temperature ?? 0.35,
      ...(opts.responseMimeType ? { responseMimeType: opts.responseMimeType } : {})
    };
    const fastGenConfig = {
      ...baseGenConfig,
      thinkingConfig: { thinkingLevel: 'LOW' }
    };

    const doFetch = async (genConfig) => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), opts.timeoutMs || 45000);
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': settings.apiKey.trim()
          },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: genConfig
          }),
          signal: controller.signal
        });
        return res;
      } catch (err) {
        if (err && err.name === 'AbortError') {
          throw new Error('ИИ не ответил за 45 секунд. Попробуйте более быструю модель (gemini-helium или gemini-3.5-flash-lite).');
        }
        throw err;
      } finally {
        clearTimeout(timeout);
      }
    };

    let res = await doFetch(fastGenConfig);
    if (res.status === 400) {
      // Fallback if selected model does not accept thinkingConfig
      res = await doFetch(baseGenConfig);
    }
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`Ошибка Gemini API (${res.status}): ${errBody.slice(0, 220) || 'проверьте ключ и модель.'}`);
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('\n') || '';
    if (!text) throw new Error('Gemini вернул пустой ответ. Попробуйте ещё раз.');
    return text;
  }

  async function gradeWithAI(task, answer) {
    const settings = getSettings();
    if (!settings.apiKey || !settings.apiKey.trim()) {
      throw new Error('API-ключ не указан. Нажмите «ИИ-настройки» вверху или скопируйте готовый промпт.');
    }

    const prompt = buildPrompt(task, answer);

    if (settings.provider === 'gemini') {
      return callGeminiFast(settings, prompt, { temperature: 0.35, timeoutMs: 45000 });
    }

    // OpenAI-compatible endpoint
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
          { role: 'system', content: 'Ты — строгий, но поддерживающий экзаменатор TOPIK II 쓰기. Отвечай структурированным Markdown на русском языке.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.35
      })
    });
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`Ошибка AI API (${res.status}): ${errBody.slice(0, 220) || 'проверьте endpoint, ключ и модель.'}`);
    }
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content || '';
    if (!text) throw new Error('Модель вернула пустой ответ.');
    return text;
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
