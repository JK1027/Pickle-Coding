/* 7단원 자료의 정리와 해석 — 데이터 감찰관 · 미니 가게 경영
   스테이지·수치·오개념 코드 (값을 고치면 화면이 따라온다) */
window.UNIT7 = {
  meta: {
    unit: 7,
    id: 'data',
    title: '데이터 감찰관',
    saveKey: 'arcade.7.data.save'
  },

  /* ── 라운드 1 · 축 왜곡 ───────────────────────────────── */
  round1: {
    claim: '롤러코스터가 관람차보다 2배 인기!',
    unit: '표',
    max: 100,
    startDefault: 40,
    bars: [
      { name: '롤러코스터', value: 92, color: '#ff8a5b', icon: '🎢' },
      { name: '범퍼카',     value: 85, color: '#4dabf7', icon: '🚗' },
      { name: '회전목마',   value: 78, color: '#b197fc', icon: '🎠' },
      { name: '관람차',     value: 66, color: '#51cf66', icon: '🎡' }
    ]
  },

  /* ── 라운드 2 · 상대도수 함정 ─────────────────────────── */
  round2: {
    total: 200,
    rows: [
      { name: '팝콘',      icon: '🍿', freq: 70, rel: 0.35, forged: false },
      { name: '음료',      icon: '🥤', freq: 50, rel: 0.25, forged: false },
      { name: '아이스크림', icon: '🍦', freq: 40, rel: 0.30, forged: true, correct: 0.20 },
      { name: '츄러스',     icon: '🥨', freq: 40, rel: 0.20, forged: false }
    ],
    chips: [
      { v: 0.2, label: '0.2' },
      { v: 0.3, label: '0.3' },
      { v: 0.1, label: '0.1' },
      { v: 40,  label: '40' }
    ]
  },

  /* ── 라운드 3 · 러시 아워 타이쿤 ──────────────────────── */
  round3: {
    total: 100,
    stalls: [
      { id: 'pop',   name: '팝콘',      icon: '🍿', rel: 0.5, color: '#ffb020', accent: '#ffe7b0' },
      { id: 'drink', name: '음료',      icon: '🥤', rel: 0.3, color: '#4dabf7', accent: '#d3e9ff' },
      { id: 'ice',   name: '아이스크림', icon: '🍦', rel: 0.2, color: '#ff7fb0', accent: '#ffdceb' }
    ],
    start: [34, 33, 33]
  },

  /* ── 오개념 코드 → 이름·한 줄 교정 ───────────────────── */
  mis: {
    'axis-truncated': {
      label: '세로축 0점을 잘라 비교',
      fix: '세로축은 0부터 그려야 막대 높이가 실제 비율과 같아집니다.'
    },
    'axis-partial': {
      label: '축을 끝까지 복원하지 않음',
      fix: '축 시작점이 0이 아니면 차이는 여전히 과장돼 보입니다.'
    },
    'sum-not-one': {
      label: '상대도수 합이 1이 아님을 놓침',
      fix: '상대도수의 합은 1이에요. 40÷200을 계산하면 위조 칸이 보입니다.'
    },
    'freq-vs-relative': {
      label: '도수(개수)와 상대도수(비율) 혼동',
      fix: '도수는 개수, 상대도수는 전체에 대한 비율입니다. 40과 0.2는 다릅니다.'
    },
    'relative-sum-100': {
      label: '상대도수 합을 100으로 검사',
      fix: '상대도수의 합은 1이에요. 100은 백분율로 바꿨을 때입니다.'
    },
    'alloc-not-proportional': {
      label: '상대도수를 물량 배분에 적용하지 않음',
      fix: '상대도수 × 전체 = 물량. 0.5는 100명 중 50명이라는 뜻입니다.'
    }
  },

  /* ── 수업 마무리 한 줄 제안 ──────────────────────────── */
  teacher: {
    'axis-truncated': '오늘은 “세로축은 0부터”만 다시 짚어 주세요.',
    'axis-partial': '축을 0까지 내려야 비교가 정직해진다는 것만 확인해 주세요.',
    'sum-not-one': '상대도수 표는 합이 1인지부터 확인하게 해 주세요.',
    'freq-vs-relative': '도수(개수)와 상대도수(비율)를 나란히 놓고 다시 보게 해 주세요.',
    'relative-sum-100': '상대도수의 합은 1, 백분율은 100이라는 것만 짚어 주세요.',
    'alloc-not-proportional': '상대도수 × 전체 인원으로 물량을 계산하는 연습을 시켜 주세요.'
  }
};
