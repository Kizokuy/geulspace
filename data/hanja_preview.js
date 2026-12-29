// Modular seed dataset for future Hanja (한자 / кандзи) dictionary & root breakdown module.
// Later this can be swapped or extended with a full JSON dictionary / IndexedDB store.
window.GEUL_HANJA_SEED = [
  {
    hanja: '增',
    reading: '증',
    meaning: 'увеличиваться, возрастать (늘다)',
    words: [
      { word: '증가', hanja: '增加', ru: 'увеличение, рост (Q53 key)', example: '이용자 수가 꾸준히 증가했다.' },
      { word: '급증', hanja: '急增', ru: 'резкий рост, скачок', example: '온라인 학습이 급증하는 추세다.' },
      { word: '증대', hanja: '增大', ru: 'расширение, наращивание', example: '생산성을 증대시킬 필요가 있다.' }
    ]
  },
  {
    hanja: '減',
    reading: '감',
    meaning: 'уменьшаться, сокращаться (줄다)',
    words: [
      { word: '감소', hanja: '減少', ru: 'уменьшение, снижение (Q53 key)', example: '학원 수강 비율이 크게 감소했다.' },
      { word: '급감', hanja: '急減', ru: 'резкое падение', example: '종이책 구매가 급감하고 있다.' },
      { word: '절감', hanja: '節減', ru: 'экономия, сокращение затрат', example: '시간과 비용을 절감할 수 있다.' }
    ]
  },
  {
    hanja: '社',
    reading: '사',
    meaning: 'общество, компания (모이다)',
    words: [
      { word: '사회', hanja: '社會', ru: 'общество (Q54 key)', example: '현대 사회의 중요한 과제이다.' },
      { word: '회사', hanja: '會社', ru: 'компания, фирма', example: '회사 생활에서도 협력이 중요하다.' },
      { word: '사회적', hanja: '社會的', ru: 'общественный, социальный', example: '사회적 노력이 함께 필요하다.' }
    ]
  },
  {
    hanja: '因',
    reading: '인',
    meaning: 'причина, основание (까닭)',
    words: [
      { word: '원인', hanja: '原因', ru: 'причина (Q53/Q54 key)', example: '이러한 변화의 원인으로는 ~을 들 수 있다.' },
      { word: '요인', hanja: '要因', ru: 'фактор, ключевая причина', example: '성공의 주요 요인을 분석했다.' },
      { word: '인과', hanja: '因果', ru: 'причина и следствие', example: '인과 관계를 명확히 밝혀야 한다.' }
    ]
  },
  {
    hanja: '果',
    reading: '과',
    meaning: 'плод, результат (열매)',
    words: [
      { word: '결과', hanja: '結果', ru: 'результат, итог (Q53 key)', example: '조사한 결과에 따르면 ~로 나타났다.' },
      { word: '효과', hanja: '效果', ru: 'эффект, результативность', example: '짧은 휴식이 큰 효과를 낸다.' },
      { word: '성과', hanja: '成果', ru: 'достижение, результат труда', example: '성과만을 강조해서는 안 된다.' }
    ]
  },
  {
    hanja: '解',
    reading: '해',
    meaning: 'решать, распутывать (풀다)',
    words: [
      { word: '해결', hanja: '解決', ru: 'решение (проблемы)', example: '이를 해결하기 위해서는 노력이 필요하다.' },
      { word: '이해', hanja: '理解', ru: 'понимание', example: '상대방의 입장을 이해해야 한다.' },
      { word: '해소', hanja: '解消', ru: 'устранение, снятие', example: '갈등을 해소하는 방안이 요구된다.' }
    ]
  },
  {
    hanja: '展',
    reading: '전',
    meaning: 'раскрывать, развивать (펼치다)',
    words: [
      { word: '전망', hanja: '展望', ru: 'прогноз, перспектива (Q53 key)', example: '앞으로도 계속 증가할 것으로 전망된다.' },
      { word: '발전', hanja: '發展', ru: 'развитие, прогресс', example: '기술이 빠르게 발전하고 있다.' },
      { word: '전개', hanja: '展開', ru: 'развёртывание (мысли/сюжета)', example: '글의 전개 구조가 논리적이다.' }
    ]
  },
  {
    hanja: '環',
    reading: '환',
    meaning: 'кольцо, среда (고리)',
    words: [
      { word: '환경', hanja: '環境', ru: 'окружающая среда, условия', example: '환경 보호는 모두의 책임이다.' },
      { word: '순환', hanja: '循環', ru: 'круговорот, цикл', example: '자원의 선순환 구조를 만들어야 한다.' },
      { word: '환경오염', hanja: '環境汚染', ru: 'загрязнение среды', example: '환경오염 문제가 심각해지고 있다.' }
    ]
  },
  {
    hanja: '影',
    reading: '영',
    meaning: 'тень, влияние (그림자)',
    words: [
      { word: '영향', hanja: '影響', ru: 'влияние, воздействие (Q54 key)', example: '긍정적인 영향을 미치는 경우가 많다.' },
      { word: '악영향', hanja: '惡影響', ru: 'негативное влияние', example: '건강에 악영향을 끼칠 수 있다.' },
      { word: '영화', hanja: '映畵', ru: 'фильм, кино', example: '영화 속 문화 요소를 분석한다.' }
    ]
  },
  {
    hanja: '態',
    reading: '태',
    meaning: 'отношение, состояние (모습)',
    words: [
      { word: '태도', hanja: '態度', ru: 'отношение, позиция', example: '비판적으로 검증하는 태도가 필요하다.' },
      { word: '상태', hanja: '狀態', ru: 'состояние', example: '책 상태는 깨끗했으면 좋겠습니다.' },
      { word: '실태', hanja: '實態', ru: 'реальное положение дел', example: '현실적인 실태를 조사했다.' }
    ]
  },
  {
    hanja: '經',
    reading: '경',
    meaning: 'основа, проходить, управлять',
    words: [
      { word: '경제', hanja: '經濟', ru: 'экономика', example: '경제 성장이 둔화되고 있다.' },
      { word: '경험', hanja: '經驗', ru: 'опыт', example: '다양한 경험을 쌓는 것이 좋다.' },
      { word: '경쟁', hanja: '競爭', ru: 'конкуренция (Q54 key)', example: '건강한 경쟁 문화를 만들어야 한다.' }
    ]
  },
  {
    hanja: '育',
    reading: '육',
    meaning: 'воспитывать, растить (기르다)',
    words: [
      { word: '교육', hanja: '敎育', ru: 'образование', example: '디지털 문해력 교육을 확대해야 한다.' },
      { word: '양육', hanja: '養育', ru: 'воспитание (детей)', example: '자녀 양육 비용이 부담된다.' },
      { word: '체육', hanja: '體育', ru: 'физкультура, спорт', example: '체육 활동은 건강에 유익하다.' }
    ]
  }
];
