// Infinite TOPIK II 쓰기 Task Generator (AI structured JSON + offline procedural fallback)
window.GeulGenerator = (function () {
  const CUSTOM_KEY = 'geulspace_custom_tasks_v1';

  function loadCustomTasks() {
    try {
      const arr = JSON.parse(localStorage.getItem(CUSTOM_KEY) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  function saveCustomTasks(list) {
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(list));
  }

  function addCustomTask(task) {
    const list = loadCustomTasks();
    list.unshift(task);
    saveCustomTasks(list.slice(0, 60));
    return task;
  }

  function deleteCustomTask(id) {
    const list = loadCustomTasks().filter((t) => t.id !== id);
    saveCustomTasks(list);
    return list;
  }

  function escapeXml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Renders clean exam-style SVG charts from structured chartData
  function buildChartSvg(chart) {
    if (!chart || !Array.isArray(chart.labels) || !chart.labels.length || !Array.isArray(chart.series) || !chart.series.length) {
      return '';
    }
    const W = 640;
    const H = 265;
    const padL = 68;
    const padR = 46;
    const padT = 62;
    const padB = 42;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const allVals = chart.series.flatMap((s) => s.values.map(Number)).filter((n) => !Number.isNaN(n));
    const rawMax = Math.max(...allVals, 10);
    const niceMax = Math.ceil(rawMax / 10) * 10 || rawMax;
    const stepCount = 4;

    let svg = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeXml(chart.title || 'TOPIK II 그래프')}">`;
    svg += `<text x="${W / 2}" y="24" text-anchor="middle" font-size="14.5" font-weight="700" fill="currentColor">${escapeXml(chart.title || '')}${chart.unit ? ` (단위: ${escapeXml(chart.unit)})` : ''}</text>`;
    if (chart.source) {
      svg += `<text x="${W - padR}" y="42" text-anchor="end" font-size="11" fill="currentColor" opacity="0.65">출처: ${escapeXml(chart.source)}</text>`;
    }

    // Horizontal grid
    for (let i = 0; i <= stepCount; i++) {
      const y = padT + (plotH * i) / stepCount;
      const val = Math.round(niceMax * (1 - i / stepCount));
      svg += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="currentColor" opacity="${i === stepCount ? '0.45' : '0.14'}" ${i === stepCount ? 'stroke-width="1.5"' : 'stroke-dasharray="4 4"'}/>`;
      svg += `<text x="${padL - 9}" y="${y + 4}" text-anchor="end" font-size="11" fill="currentColor" opacity="0.7">${val.toLocaleString()}</text>`;
    }

    const palette = ['#215e69', '#b3782c', '#6e8c82', '#b54f38'];
    const labels = chart.labels;

    if (chart.type === 'line') {
      const s = chart.series[0];
      const count = labels.length;
      const pts = labels.map((_, idx) => {
        const x = padL + (count === 1 ? plotW / 2 : (plotW * idx) / (count - 1));
        const val = Number(s.values[idx] || 0);
        const y = padT + plotH * (1 - val / niceMax);
        return { x, y, val };
      });
      const polyPts = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      const areaPts = `${polyPts} ${pts[pts.length - 1].x.toFixed(1)},${padT + plotH} ${pts[0].x.toFixed(1)},${padT + plotH}`;
      svg += `<polygon points="${areaPts}" fill="#2b7a85" opacity="0.13"/>`;
      svg += `<polyline points="${polyPts}" fill="none" stroke="#2b7a85" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
      pts.forEach((p, idx) => {
        svg += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5.2" fill="#b3782c"/>`;
        svg += `<text x="${p.x.toFixed(1)}" y="${(p.y - 12).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700" fill="currentColor">${p.val.toLocaleString()}</text>`;
        svg += `<text x="${p.x.toFixed(1)}" y="${H - 16}" text-anchor="middle" font-size="12" fill="currentColor">${escapeXml(labels[idx])}</text>`;
      });
    } else {
      // Grouped bar chart
      const sCount = chart.series.length;
      if (sCount > 1) {
        let lx = padL;
        chart.series.forEach((s, si) => {
          svg += `<rect x="${lx}" y="35" width="11" height="11" rx="2" fill="${palette[si % palette.length]}"/>`;
          svg += `<text x="${lx + 15}" y="44" font-size="11" fill="currentColor">${escapeXml(s.name || `항목 ${si + 1}`)}</text>`;
          lx += 82;
        });
      }
      const groupW = plotW / labels.length;
      const barW = Math.min(44, Math.max(16, (groupW * 0.68) / sCount));
      labels.forEach((lbl, li) => {
        const groupCenter = padL + groupW * (li + 0.5);
        const totalBarsW = barW * sCount + 6 * (sCount - 1);
        chart.series.forEach((s, si) => {
          const val = Number(s.values[li] || 0);
          const bh = Math.max(2, (val / niceMax) * plotH);
          const x = groupCenter - totalBarsW / 2 + si * (barW + 6);
          const y = padT + plotH - bh;
          svg += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="4" fill="${palette[si % palette.length]}"/>`;
          svg += `<text x="${(x + barW / 2).toFixed(1)}" y="${(y - 6).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="600" fill="currentColor">${val.toLocaleString()}</text>`;
        });
        svg += `<text x="${groupCenter.toFixed(1)}" y="${H - 16}" text-anchor="middle" font-size="12" fill="currentColor">${escapeXml(lbl)}</text>`;
      });
    }

    svg += '</svg>';
    return svg;
  }

  // Instant offline procedural generator (works with ZERO API key)
  function generateOffline(type) {
    const stamp = Date.now();
    if (type === '53') {
      const scenarios = [
        {
          title: 'Популярность доставки еды / 1인 가구',
          chartTitle: '국내 1인 가구 배달 음식 이용 비율 변화',
          unit: '%',
          source: '한국소비자생활연구소',
          labels: ['2019년', '2021년', '2023년', '2025년'],
          values: [28, 43, 56, 67],
          causes: ['1인 가구 수의 지속적인 증가', '모바일 주문 앱의 편리성 확대', '조리 시간 절약 선호'],
          outlook: '시간과 비용을 아끼려는 소비자가 늘어 향후에도 상승세가 지속될 전망'
        },
        {
          title: 'Использование общественного транспорта и велошеринга',
          chartTitle: '공공 자전거 이용 건수 변화',
          unit: '만 건',
          source: '도시교통정책연구원',
          labels: ['2019년', '2021년', '2023년', '2025년'],
          values: [140, 210, 295, 360],
          causes: ['친환경 이동 수단에 대한 관심 확대', '출퇴근 교통비 절감 효과', '자전거 도로 인프라 확충'],
          outlook: '기후 위기 대응과 건강 관리 인식이 높아지며 이용 건수가 더 늘어날 것으로 예상'
        },
        {
          title: 'Покупка экологичных (다회용) товаров',
          chartTitle: '친환경·다회용 제품 구매 경험률',
          unit: '%',
          source: '한국환경산업연구원',
          labels: ['2019년', '2021년', '2023년', '2025년'],
          values: [32, 46, 61, 74],
          causes: ['환경 오염에 대한 시민 의식 향상', '기업의 친환경 포장 확대', '일회용품 규제 정책 강화'],
          outlook: '가치 소비 문화가 확산되면서 앞으로도 꾸준히 증가할 전망'
        }
      ];
      const base = scenarios[Math.floor(Math.random() * scenarios.length)];
      // Slight randomization so numbers stay fresh every run
      const jitter = Math.floor(Math.random() * 9) - 4;
      const vals = base.values.map((v, i) => Math.max(10, v + (i === 0 ? jitter : jitter + Math.floor(Math.random() * 5))));
      const ratio = (vals[vals.length - 1] / vals[0]).toFixed(1);
      const chart = {
        type: 'line',
        title: base.chartTitle,
        unit: base.unit,
        source: base.source,
        labels: base.labels,
        series: [{ name: base.chartTitle, values: vals }]
      };
      return {
        id: `gen-53-${stamp}`,
        isCustom: true,
        sourceTag: '🎲',
        type: '53',
        points: 30,
        minChars: 200,
        maxChars: 300,
        level: 'TOPIK II · 실전',
        title: base.title,
        subtitle: 'Сгенерированный график (200–300자)',
        promptPlain: `다음을 참고하여 ‘${base.chartTitle}’에 대한 글을 200~300자로 쓰십시오. 단, 글의 제목을 쓰지 마십시오.`,
        cues: [
          { label: '조사 기관', text: base.source },
          { label: '핵심 추세', text: base.labels.map((l, i) => `${l} ${vals[i]}${base.unit}`).join(' → ') },
          { label: '증가 원인', text: base.causes.map((c, i) => `${i + 1}) ${c}`).join(' ') },
          { label: '향후 전망', text: base.outlook }
        ],
        svgChart: buildChartSvg(chart),
        hints: [
          'Начните с источника и общего тренда без заголовка.',
          `Обязательно укажите динамику (${vals[0]} → ${vals[vals.length - 1]}${base.unit}, рост примерно в ${ratio} раза), причины и прогноз.`
        ],
        modelAnswer: `${base.source} 조사 결과에 따르면 ${base.chartTitle}는 꾸준히 증가했다. ${base.labels[0]} ${vals[0]}${base.unit}에서 ${base.labels[1]} ${vals[1]}${base.unit}, ${base.labels[2]} ${vals[2]}${base.unit}로 늘어나더니 ${base.labels[3]}에는 ${vals[3]}${base.unit}에 달했다. 이는 약 ${ratio}배 가까이 상승한 수치이다. 원인은 ${base.causes.join(', ')} 등을 들 수 있다. ${base.outlook}이다.`,
        explanation: `Офлайн-задание со случайными реалистичными цифрами (${base.labels[0]}–${base.labels[3]}). Для ещё более разнообразных таблиц и тем используйте ✨ «Сгенерировать с ИИ».`
      };
    }

    if (type === '54') {
      const topics = [
        {
          title: 'Переход на 4-дневную рабочую неделю',
          topic: '주 4일 근무제 도입',
          prompt: `최근 일과 삶의 균형을 중시하는 분위기가 확산되면서 ‘주 4일 근무제’ 도입에 대한 논의가 활발해지고 있다. 찬성하는 의견도 많지만 우려의 목소리도 적지 않다. 이에 대해 자신의 생각을 쓰십시오.\n\n• 주 4일 근무제의 기대 효과는 무엇인가?\n• 도입 과정에서 발생할 수 있는 문제점은 무엇인가?\n• 제도가 성공적으로 정착하기 위해 어떤 준비가 필요한가?`,
          model: `현대 사회에서 일과 삶의 균형이 중요해지면서 주 4일 근무제 도입에 대한 관심이 높아지고 있다. 근무 시간을 줄이면 삶의 질이 향상될 수 있지만, 기업과 사회 전체가 감당해야 할 현실적인 과제도 존재한다.\n\n먼저 주 4일 근무제는 근로자의 피로와 스트레스를 줄여 건강 증진과 여가 활동 확대에 긍정적인 영향을 미친다. 충분히 휴식한 근로자는 업무 몰입도가 높아져 오히려 생산성이 향상될 수도 있으며, 소비 활동이 늘어 경제 전반에도 활력이 생길 수 있다. 반면에 인력이 부족한 중소기업은 업무 공백과 인건비 부담이 커질 수 있으며, 업종 간 형평성 논란이 발생할 우려도 있다.\n\n따라서 이 제도가 안정적으로 정착하기 위해서는 단순한 근무일 축소에 그쳐서는 안 된다. 기업은 불필요한 업무를 줄이고 효율적인 협업 방식을 마련해야 하며, 정부는 중소기업의 인력 충원과 전환 비용을 지원하는 정책을 병행할 필요가 있다. 또한 임금과 평가 기준에 대한 사회적 합의를 이루는 과정도 필수적이다.\n\n결론적으로 주 4일 근무제는 무조건 빠르게 시행하기보다 현실에 맞게 단계적으로 추진해야 한다. 개인의 행복과 기업의 지속 가능성을 함께 고려할 때 비로소 성공적인 변화가 가능할 것이다.`
        },
        {
          title: 'Онлайн-общение и живые отношения',
          topic: '비대면 소통의 확산',
          prompt: `스마트폰과 사회관계망서비스(SNS)의 발달로 사람들과 직접 만나지 않고도 쉽게 소통할 수 있는 시대가 되었다. 이러한 비대면 소통은 편리하지만 동시에 인간관계의 변화를 가져오고 있다. 이에 대해 자신의 의견을 쓰십시오.\n\n• 비대면 소통의 장점과 한계는 무엇인가?\n• 비대면 소통이 확산되는 배경은 무엇인가?\n• 건강한 인간관계를 유지하기 위해 어떤 노력이 필요한가?`,
          model: `디지털 기술이 발전하면서 오늘날 우리는 시간과 장소에 구애받지 않고 타인과 연결되는 시대를 살아가고 있다. 비대면 소통은 일상을 편리하게 만들었지만, 그 이면에는 관계가 얕아지고 고립감이 커진다는 우려도 함께 존재한다.\n\n비대면 소통의 가장 큰 장점은 멀리 있는 사람과도 빠르게 정보를 나누고 관계를 이어 갈 수 있다는 점이다. 또한 바쁜 현대인에게 대면 만남에 대한 시간적·심리적 부담을 줄여 주고, 다양한 공동체에 쉽게 참여할 기회를 넓혀 준다. 그러나 표정이나 목소리의 미묘한 감정이 충분히 전달되지 않아 오해가 생기기 쉽고, 깊은 정서적 교류가 약화되는 한계도 분명하다.\n\n이러한 현상이 확산된 배경에는 스마트폰의 보편화와 개인 중심의 생활 방식 변화가 있다. 효율성을 중시하는 사회 분위기 속에서 간편한 연락 수단을 선호하게 된 것이다. 건강한 인간관계를 지키기 위해서는 온라인 연락에 지나치게 의존하지 말고 중요한 관계일수록 직접 만나 대화하는 노력을 기울여야 한다. 더불어 디지털 소통에서도 상대방을 배려하는 언어 예절을 지키는 태도가 필요하다.\n\n결국 비대면 소통은 대면 관계를 대신하는 것이 아니라 보완하는 수단이어야 한다. 두 방식의 균형을 찾을 때 비로소 따뜻하고 지속적인 인간관계가 유지될 것이다.`
        }
      ];
      const pick = topics[Math.floor(Math.random() * topics.length)];
      return {
        id: `gen-54-${stamp}`,
        isCustom: true,
        sourceTag: '🎲',
        type: '54',
        points: 50,
        minChars: 600,
        maxChars: 700,
        level: 'TOPIK II · 실전',
        title: pick.title,
        subtitle: 'Эссе-рассуждение (600–700자)',
        promptPlain: pick.prompt,
        cues: [
          { label: '서론 (~110자)', text: 'Актуальность темы своими словами + тезис.' },
          { label: '본론 1 (~180자)', text: 'Ответ на 1-й и 2-й вопросы (плюсы / ограничения).' },
          { label: '본론 2 (~190자)', text: 'Причины/меры и роль общества и человека.' },
          { label: '결론 (~130자)', text: 'Зрелый вывод в стиле -ㄴ다/는다.' }
        ],
        hints: ['Не копируйте условие дословно.', 'Соблюдайте диапазон 600–700 знаков с пробелами.'],
        modelAnswer: pick.model,
        explanation: `Офлайн-задание уровня 5–6급 по теме «${pick.topic}».`
      };
    }

    // Q51 / Q52 simple randomized fallbacks
    if (type === '51') {
      return {
        id: `gen-51-${stamp}`,
        isCustom: true,
        sourceTag: '🎲',
        type: '51',
        points: 10,
        level: 'TOPIK II · 실전',
        title: 'Объявление о потере зонта в библиотеке',
        subtitle: 'Официальное объявление (-습니다 / -십시오)',
        promptHtml: `학생 여러분께 안내 말씀드립니다.\n어제 저녁 중앙 도서관 3층 열람실 앞에서 검은색 우산을 ( <span class="blank-chip">㉠</span> ).\n우산 손잡이에는 파란색 이름표가 붙어 있습니다.\n혹시 이 우산을 찾으시는 분은 1층 안내 데스크로 ( <span class="blank-chip">㉡</span> ).\n감사합니다.`,
        promptPlain: `학생 여러분께 안내 말씀드립니다.\n어제 저녁 중앙 도서관 3층 열람실 앞에서 검은색 우산을 ( ㉠ ).\n우산 손잡이에는 파란색 이름표가 붙어 있습니다.\n혹시 이 우산을 찾으시는 분은 1층 안내 데스크로 ( ㉡ ).\n감사합니다.`,
        hints: ['㉠ — глагол «нашли (вещь)» в стиле -습니다 (주웠습니다).', '㉡ — вежливая просьба «приходите / свяжитесь» (오시기 바랍니다 / 연락해 주십시오).'],
        blanks: [
          { key: 'a', label: '㉠ (1-й пропуск)', placeholder: '주웠습니다' },
          { key: 'b', label: '㉡ (2-й пропуск)', placeholder: '오시기 바랍니다 / 연락해 주십시오' }
        ],
        modelAnswer: { a: '주웠습니다', b: '오시기 바랍니다' },
        explanation: 'Типичное объявление о находке: в ㉠ используют 주웠습니다 / 습득했습니다, в ㉡ — вежливый призыв 오시기 바랍니다.'
      };
    }

    return {
      id: `gen-52-${stamp}`,
      isCustom: true,
      sourceTag: '🎲',
      type: '52',
      points: 10,
      level: 'TOPIK II · 실전',
      title: 'Почему важна разминка перед спортом',
      subtitle: 'Объяснительный текст (-ㄴ다/는다)',
      promptHtml: `운동을 시작하기 전에 가벼운 스트레칭을 하는 것은 매우 중요하다.\n갑자기 격렬한 운동을 하면 근육이 놀라 ( <span class="blank-chip">㉠</span> ).\n반면에 준비 운동으로 몸의 온도를 서서히 높여 주면 유연성이 좋아진다.\n따라서 부상을 예방하고 운동 효과를 높이기 위해서는 ( <span class="blank-chip">㉡</span> ).`,
      promptPlain: `운동을 시작하기 전에 가벼운 스트레칭을 하는 것은 매우 중요하다.\n갑자기 격렬한 운동을 하면 근육이 놀라 ( ㉠ ).\n반면에 준비 운동으로 몸의 온도를 서서히 높여 주면 유연성이 좋아진다.\n따라서 부상을 예방하고 운동 효과를 높이기 위해서는 ( ㉡ ).`,
      hints: ['㉠ — последствие резкой нагрузки («можно получить травму»).', '㉡ — рекомендация в письменном стиле (-는 것이 좋다 / 필요하다).'],
      blanks: [
        { key: 'a', label: '㉠ (1-й пропуск)', placeholder: '다칠 수 있다 / 부상을 입기 쉽다' },
        { key: 'b', label: '㉡ (2-й пропуск)', placeholder: '준비 운동을 반드시 해야 한다' }
      ],
      modelAnswer: { a: '다칠 수 있다', b: '준비 운동을 하는 것이 좋다' },
      explanation: 'Логическая пара: «если не размяться — 다칠 수 있다», «поэтому — 준비 운동을 하는 것이 좋다».'
    };
  }

  function buildGenerationPrompt(type, topic) {
    const topicLine = topic ? `Тема: ${topic}` : 'Тема: выбери современную, актуальную для экзамена TOPIK II тему (общество, технологии, экология, работа, образование, здоровье, культура).';
    const baseRules = `Сгенерируй ОДНО реальное экзаменационное задание TOPIK II 쓰기 Q${type} БЕЗ каких-либо облегчений, в полном соответствии с официальными стандартами и сложностью единого экзамена NIIED (국립국제교육원).
Не разделяй задание на уровни — создай аутентичный вариант как в настоящем экзаменационном буклете TOPIK II.
${topicLine}
ВАЖНО: Верни ТОЛЬКО валидный JSON (без markdown-ограждений \`\`\`, без пояснений вне JSON).`;

    if (type === '51') {
      return `${baseRules}
Схема JSON:
{
  "title": "Краткое название на русском",
  "subtitle": "Тип текста на русском (-습니다 / -십시오)",
  "promptPlain": "Корейский текст объявления/письма/приглашения (4–6 строк) с двумя пропусками ( ㉠ ) и ( ㉡ )",
  "hints": ["Подсказка 1 на русском", "Подсказка 2 на русском"],
  "modelAnswer": { "a": "Корейский ответ для ㉠", "b": "Корейский ответ для ㉡" },
  "explanation": "Краткий разбор на русском"
}`;
    }

    if (type === '52') {
      return `${baseRules}
Схема JSON:
{
  "title": "Краткое название на русском",
  "subtitle": "Объяснительный текст (-ㄴ다/는다)",
  "promptPlain": "Корейский научно-популярный/информационный текст (4–5 строк) в стиле -ㄴ다/는다 с двумя пропусками ( ㉠ ) и ( ㉡ )",
  "hints": ["Подсказка 1 на русском", "Подсказка 2 на русском"],
  "modelAnswer": { "a": "Корейский ответ для ㉠ в -다", "b": "Корейский ответ для ㉡ в -다" },
  "explanation": "Краткий разбор на русском"
}`;
    }

    if (type === '53') {
      return `${baseRules}
Требования Q53: объём эталонного ответа строго 220~290자 с пробелами, БЕЗ заголовка, строгий письменный стиль (-ㄴ다/는다/이다).
Схема JSON:
{
  "title": "Краткое название графика на русском",
  "subtitle": "Описание графика (200–300자)",
  "promptPlain": "다음을 참고하여 ‘...’에 대한 글을 200~300자로 쓰십시오. 단, 글의 제목을 쓰지 마십시오.",
  "chartData": {
    "type": "line",
    "title": "Заголовок графика на корейском",
    "unit": "% или 만 명 или 시간",
    "source": "Название института на корейском",
    "labels": ["2019년", "2021년", "2023년", "2025년"],
    "series": [{ "name": "Название серии", "values": [25, 40, 58, 72] }]
  },
  "cues": [
    { "label": "조사 기관", "text": "..." },
    { "label": "핵심 추세", "text": "..." },
    { "label": "원인", "text": "2-3 причины на корейском" },
    { "label": "향후 전망", "text": "прогноз на корейском" }
  ],
  "hints": ["Подсказка 1", "Подсказка 2"],
  "modelAnswer": "Эталонный ответ строго 220–290 знаков на корейском (-다)",
  "explanation": "Краткий разбор структуры на русском"
}
(Можно также делать "type": "bar" с 2 сериями: 2019년 и 2025년 для сравнения категорий!)`;
    }

    // Q54
    return `${baseRules}
Требования Q54: 3 направляющих вопроса (• ...?), объём эталонного ответа строго 615~685자 с пробелами, 4 абзаца (서론 · 본론 1 · 본론 2 · 결론), БЕЗ заголовка, строгий стиль (-ㄴ다/는다/이다).
Схема JSON:
{
  "title": "Краткое название темы на русском",
  "subtitle": "Эссе-рассуждение (600–700자)",
  "promptPlain": "Полное условие на корейском с 3 пунктами (• ...?)",
  "cues": [
    { "label": "서론 (~110자)", "text": "План введения на русском" },
    { "label": "본론 1 (~180자)", "text": "План 1-го абзаца основной части" },
    { "label": "본론 2 (~190자)", "text": "План 2-го абзаца основной части" },
    { "label": "결론 (~130자)", "text": "План заключения" }
  ],
  "hints": ["Подсказка 1", "Подсказка 2"],
  "modelAnswer": "Эталонное эссе из 4 абзацев (разделённых \\n\\n) строго 615–685 знаков",
  "explanation": "Разбор логики и ключевой лексики на русском"
}`;
  }

  function extractJson(raw) {
    const cleaned = String(raw || '').replace(/```json\s*/gi, '').replace(/```\s*/g, '').trim();
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start === -1 || end === -1) throw new Error('ИИ вернул ответ не в формате JSON. Попробуйте ещё раз.');
    return JSON.parse(cleaned.slice(start, end + 1));
  }

  async function generateWithAI({ type, topic }) {
    const settings = window.GeulAI.getSettings();
    if (!settings.apiKey || !settings.apiKey.trim()) {
      throw new Error('Для ИИ-генерации нужен API-ключ (кнопка «ИИ-проверка» вверху), либо нажмите «Офлайн-генератор».');
    }

    const prompt = buildGenerationPrompt(type, topic);
    let rawText = '';

    if (settings.provider === 'gemini') {
      const model = (settings.model || 'gemini-helium').trim();
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(settings.apiKey.trim())}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.75, responseMimeType: 'application/json' }
        })
      });
      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        throw new Error(`Ошибка Gemini API (${res.status}): ${errBody.slice(0, 220)}`);
      }
      const data = await res.json();
      rawText = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('\n') || '';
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
            { role: 'system', content: 'Ты — составитель экзамена TOPIK II 쓰기. Возвращай только валидный JSON.' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.75
        })
      });
      if (!res.ok) {
        const errBody = await res.text().catch(() => '');
        throw new Error(`Ошибка AI API (${res.status}): ${errBody.slice(0, 220)}`);
      }
      const data = await res.json();
      rawText = data?.choices?.[0]?.message?.content || '';
    }

    const parsed = extractJson(rawText);
    const ptsMap = { '51': 10, '52': 10, '53': 30, '54': 50 };
    const task = {
      id: `ai-${type}-${Date.now()}`,
      isCustom: true,
      sourceTag: '✨',
      type: String(type),
      points: ptsMap[type] || 10,
      level: 'TOPIK II · 실전',
      title: parsed.title || `Сгенерированное Q${type}`,
      subtitle: parsed.subtitle || `TOPIK II · Q${type}`,
      promptPlain: parsed.promptPlain || '',
      hints: Array.isArray(parsed.hints) ? parsed.hints : [],
      modelAnswer: parsed.modelAnswer,
      explanation: parsed.explanation || ''
    };

    if (type === '51' || type === '52') {
      const safe = String(task.promptPlain)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/㉠/g, '<span class="blank-chip">㉠</span>')
        .replace(/㉡/g, '<span class="blank-chip">㉡</span>');
      task.promptHtml = safe;
      task.blanks = [
        { key: 'a', label: '㉠ (1-й пропуск)', placeholder: 'Введите ответ для ㉠' },
        { key: 'b', label: '㉡ (2-й пропуск)', placeholder: 'Введите ответ для ㉡' }
      ];
    } else if (type === '53') {
      task.minChars = 200;
      task.maxChars = 300;
      task.cues = Array.isArray(parsed.cues) ? parsed.cues : [];
      if (parsed.chartData) task.svgChart = buildChartSvg(parsed.chartData);
    } else {
      task.minChars = 600;
      task.maxChars = 700;
      task.cues = Array.isArray(parsed.cues) ? parsed.cues : [];
    }

    return addCustomTask(task);
  }

  return {
    loadCustomTasks,
    addCustomTask,
    deleteCustomTask,
    generateOffline,
    generateWithAI,
    buildChartSvg
  };
})();
