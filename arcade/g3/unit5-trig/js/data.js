/* ==========================================================================
   arcade/g3/unit5-trig/js/data.js — 「삼각비 사격 · 측량 드론」
   중3 수학 Ⅴ단원 · 삼각비
   --------------------------------------------------------------------------
   설계 원본: arcade/docs/grade3-plan.md §1장(공통 기준) · §3.5(Ⅴ단원)
   · 5스테이지 14문항(① 1~3 · ② 4~6 · ③ 7~9 · ④ 10~11 · ⑤ 12~14)
   · 문제표의 수치·정답·대표 오답·오개념·피드백을 그대로 옮겼다.
   · 난이도: 2단계(도전)=아래 STAGES 원본 14문항 / 1단계(쉬움)=STAGES_EASY 13문항(개념 확인, 보스 2문항)
   · 한 라운드 = 한 문항. 라운드는 '스텝' 하나로 이루어진다.
       { type:'ratio' }  비 레버 + 비 카드 — 직각삼각형의 두 변을 고르고 값을 쏜다
       { type:'aim'   }  각도 사격 — 각도 눈금과 비 레버로 표적을 꿰뚫는다
                         mode:'angle' 은 표적이 정답 각도에 떠 있고,
                         mode:'value' 는 레버가 잠기고 표적의 식과 값이 같아지는 각을 찾는다
       { type:'drone' }  측량 드론 — 고도 레일(↑↓)과 ×√3 으로 높이를 맞춘다
       { type:'pick'  }  표적 판정 — 식이 적힌 표적을 골라 사격한다
   ========================================================================== */
(function (global) {
  'use strict';

  var GAME = {
    id: 'trig-drone',
    unit: 5,
    title: '삼각비 사격 · 측량 드론',
    subtitle: '중3 수학 Ⅴ단원 · 삼각비',
    saveKey: 'arcade.g3.5.trig-drone.save'
  };

  /* ------------------------------------------------------------ 특수각 값 */
  /* 30·45·60·90°의 sin·cos·tan — 전부 §1.5 허용 수치. */
  var TRIG = {
    30: { sin: '1/2', cos: '√3/2', tan: '√3/3' },
    45: { sin: '√2/2', cos: '√2/2', tan: '1' },
    60: { sin: '√3/2', cos: '1/2', tan: '√3' },
    90: { sin: '1', cos: '0', tan: '' }
  };
  var SPECIAL = [30, 45, 60];

  /* ---------------------------------------------------- 오개념 코드 (§3.5 9종 + 운영 3종) */
  var CODES = {
    'sin-cos-swap': {
      label: 'sin과 cos의 분자를 바꿈',
      note: 'sin은 높이, cos은 밑변을 빗변으로 나눠요.',
      line: '오늘은 <b>sin은 빗변 분의 높이, cos은 빗변 분의 밑변</b>만 짚어 주세요.'
    },
    'tan-inverse': {
      label: 'tan의 분모·분자를 뒤집음',
      note: 'tan은 밑변 분의 높이예요.',
      line: '오늘은 <b>tan은 밑변 분의 높이</b>라는 것만 확인해 주세요.'
    },
    'special-angle-swap': {
      label: '특수각의 값을 서로 바꿈',
      note: '30·45·60의 표를 변의 비로 기억해요.',
      line: '오늘은 <b>30·45·60° 삼각형의 변의 비(1:√3:2, 1:1:√2)</b>를 직접 그려 보게 해 주세요.'
    },
    'special-angle-tan': {
      label: 'tan 45°를 √3으로',
      note: '45°는 두 변이 같아 1이에요.',
      line: '오늘은 <b>tan 45° = 1</b>만 판서해 주세요.'
    },
    'complement-miss': {
      label: '여각 관계를 못 씀',
      note: 'sin A = cos(90°−A)예요.',
      line: '오늘은 <b>sin A = cos(90°−A)</b>만 확인해 주세요.'
    },
    'tan-one-miss': {
      label: 'tan 1의 각을 90°로',
      note: 'tan 45°=1이에요.',
      line: '오늘은 <b>tan이 1이 되는 각은 45°</b>라는 것만 짚어 주세요.'
    },
    'sin-use-miss': {
      label: '높이를 구할 때 cos을 씀',
      note: '높이는 빗변×sin이에요.',
      line: '오늘은 <b>높이 = 빗변 × sin</b>만 확인해 주세요.'
    },
    'tan-use-miss': {
      label: '거리와 높이의 관계를 뒤집음',
      note: '높이 = 거리×tan이에요.',
      line: '오늘은 <b>높이 = 거리 × tan</b>만 판서해 주세요.'
    },
    'trig-range-miss': {
      label: '예각의 sin 범위를 0~1로',
      note: '예각이면 0과 1은 되지 않아요.',
      line: '오늘은 <b>예각의 sin은 0보다 크고 1보다 작다</b>는 것만 짚어 주세요.'
    },
    /* 운영 코드 — 문제표의 9종에 더해 흔한 실수와 시간 초과를 따로 센다 */
    'ratio-flip': {
      label: '변의 비를 위아래 뒤집음',
      note: '비는 (앞 변) ÷ (뒤 변) 순서예요. 분자와 분모를 바꾸지 않아요.',
      line: '오늘은 <b>비를 쓸 때 어느 변이 분자, 어느 변이 분모인지</b>만 짚어 주세요.'
    },
    'aim-off': {
      label: '각도를 잘못 조준',
      note: '특수각 30°·45°·60° 중에서 찾아보세요.',
      line: '오늘은 <b>30°·45°·60° 눈금에 맞춰 조준</b>하는 것만 연습시켜 주세요.'
    },
    'time-out': {
      label: '시간 초과로 판정 못 함',
      note: '표적이 지나가기 전에 발사해야 해요.',
      line: '오늘은 <b>각을 보고 바로 발사</b>하는 연습을 시켜 주세요.'
    }
  };

  /* ------------------------------------------------------------- 스텝 헬퍼 */
  function ratio(o) {
    return {
      type: 'ratio', h: o.h, b: o.b, hyp: o.hyp, hide: o.hide || '',
      cards: o.cards, answer: o.answer, leverStart: o.leverStart || 'sin',
      code: o.code || 'sin-cos-swap', note: o.note || '', hint: o.hint || ''
    };
  }
  function aim(o) {
    return {
      type: 'aim', mode: o.mode || 'angle', angle: o.angle, lever: o.lever,
      lock: !!o.lock, answer: o.answer || '', target: o.target || '',
      targetVal: o.targetVal || '', startAngle: o.startAngle === undefined ? 45 : o.startAngle,
      leverStart: o.leverStart || 'sin',
      code: o.code || 'special-angle-swap', note: o.note || '', hint: o.hint || ''
    };
  }
  function drone(o) {
    return {
      type: 'drone', scene: o.scene, hyp: o.hyp || 10, dist: o.dist || 20,
      angle: o.angle, ratio: o.ratio, answer: o.answer,
      ansN: o.ansN, ansSqrt: !!o.ansSqrt, maxN: o.maxN || 10, startN: o.startN || 3,
      code: o.code || 'sin-use-miss', note: o.note || '', hint: o.hint || ''
    };
  }
  function pick(o) {
    return { type: 'pick', plates: o.plates, code: o.code || 'trig-range-miss', note: o.note || '', hint: o.hint || '' };
  }

  /* -------------------------------------------------------------- 스테이지 */
  var STAGES = [
    /* ================================================================ ① */
    {
      id: 's1', badge: '①', name: '삼각비의 뜻', short: '삼각비의 뜻',
      concept: 'sin = <b>높이 / 빗변</b> · cos = <b>밑변 / 빗변</b> · tan = <b>높이 / 밑변</b>. 삼각비는 각이 아니라 <b>변의 비</b>입니다.',
      text: '구름 위 사선 사격장의 첫 삼각대입니다. 빗변 5, 높이 3, 밑변 4인 직각삼각형이 서 있고, 각 A는 밑변과 빗변 사이에 있습니다. <b>비 레버</b>를 돌리면 어느 두 변을 비교하는지 금빛으로 켜집니다. 알맞은 <b>비 카드</b>를 골라 표적에 발사하세요.',
      tip: '비 레버(또는 <b>S · C · T</b>)를 돌려 두 변을 확인하고, 비 카드를 탭한 뒤 <b>발사</b>(Enter).',
      recap: 'sin·cos·tan은 직각삼각형의 두 변의 비. 빗변·높이·밑변의 자리를 기억.',
      minutes: '3분',
      rounds: [
        {
          id: 1, q: 'sin A', ask: '빗변 5, 높이 3, 밑변 4인 직각삼각형에서 <b>sin A</b>의 값은?', answer: '3/5', code: 'sin-cos-swap',
          fb: 'sin은 <b>빗변 분의 높이</b>예요.',
          steps: [ratio({
            h: 3, b: 4, hyp: 5,
            cards: [
              { v: '3/5', ok: true },
              { v: '4/5', code: 'sin-cos-swap' },
              { v: '5/3', code: 'ratio-flip' }
            ],
            note: 'sin A = 높이 ÷ 빗변 = 3/5.',
            hint: 'sin의 두 변은 높이와 빗변 — 비 레버를 sin에 놓아 보세요.'
          })]
        },
        {
          id: 2, q: 'cos A', ask: '같은 직각삼각형에서 <b>cos A</b>의 값은?', answer: '4/5', code: 'sin-cos-swap',
          fb: 'cos은 <b>빗변 분의 밑변</b>이에요.',
          steps: [ratio({
            h: 3, b: 4, hyp: 5,
            cards: [
              { v: '4/5', ok: true },
              { v: '3/5', code: 'sin-cos-swap' },
              { v: '5/4', code: 'ratio-flip' }
            ],
            note: 'cos A = 밑변 ÷ 빗변 = 4/5.',
            hint: 'cos의 두 변은 밑변과 빗변 — 비 레버를 cos에 놓아 보세요.'
          })]
        },
        {
          id: 3, q: 'tan A', ask: '같은 직각삼각형에서 <b>tan A</b>의 값은?', answer: '3/4', code: 'tan-inverse',
          fb: 'tan은 <b>밑변 분의 높이</b>. 위아래를 뒤집지 않아요.',
          steps: [ratio({
            h: 3, b: 4, hyp: 5,
            cards: [
              { v: '3/4', ok: true },
              { v: '4/3', code: 'tan-inverse' },
              { v: '5/3', code: 'ratio-flip' }
            ],
            note: 'tan A = 높이 ÷ 밑변 = 3/4.',
            hint: 'tan의 두 변은 높이와 밑변 — 빗변은 쓰지 않아요.'
          })]
        }
      ]
    },

    /* ================================================================ ② */
    {
      id: 's2', badge: '②', name: '30°·45°·60°의 값', short: '특수각',
      concept: '특수각은 <b>변의 비</b>로 외웁니다. 30°·60°는 <b>1 : √3 : 2</b>, 45°는 <b>1 : 1 : √2</b>.',
      text: '사선 사격장에 표적이 떠올랐습니다. <b>각도 눈금</b>을 돌려 각을 정하고 <b>비 레버</b>로 sin·cos·tan을 고른 뒤 발사하면, 그 삼각형의 변의 비가 사선 위에 나타납니다. 표적을 정확히 꿰뚫으세요.',
      tip: '각도는 5°씩 움직이고 <b>30°·45°·60°</b>에 철컥 붙어요. 레버는 <b>S · C · T</b>, 각도는 <b>← →</b> 키.',
      recap: '30°·45°·60°의 삼각형 변의 비에서 sin·cos·tan 값을 읽는다.',
      minutes: '4분',
      rounds: [
        {
          id: 4, q: 'sin 30°', ask: '<b>sin 30°</b>의 값은? 각도를 30°에 맞추고 비 레버를 sin에 놓아 발사하세요', answer: '1/2', code: 'special-angle-swap',
          fb: '30°는 가장 짧은 변이 빗변의 절반이에요.',
          steps: [aim({
            mode: 'angle', angle: 30, lever: 'sin', answer: '1/2', startAngle: 45,
            note: '30°는 가장 짧은 변이 빗변의 절반 — sin 30° = 1/2.',
            hint: '30° 삼각형은 1 : √3 : 2. 높이 1, 빗변 2.'
          })]
        },
        {
          id: 5, q: 'cos 60°', ask: '<b>cos 60°</b>의 값은?', answer: '1/2', code: 'special-angle-swap',
          fb: '60°에서는 밑변이 빗변의 절반이 돼요.',
          steps: [aim({
            mode: 'angle', angle: 60, lever: 'cos', answer: '1/2', startAngle: 45, leverStart: 'sin',
            note: '60°에서는 밑변이 빗변의 절반 — cos 60° = 1/2.',
            hint: '60° 삼각형은 1 : √3 : 2. 밑변 1, 빗변 2.'
          })]
        },
        {
          id: 6, q: 'tan 45°', ask: '<b>tan 45°</b>의 값은?', answer: '1', code: 'special-angle-tan',
          fb: '45°는 두 변이 같아서 비가 1이에요.',
          steps: [aim({
            mode: 'angle', angle: 45, lever: 'tan', answer: '1', startAngle: 30, leverStart: 'sin', code: 'special-angle-tan',
            note: '45°는 두 변이 같아서 비가 1 — tan 45° = 1.',
            hint: '45° 삼각형은 1 : 1 : √2. 높이와 밑변이 같아요.'
          })]
        }
      ]
    },

    /* ================================================================ ③ */
    {
      id: 's3', badge: '③', name: '예각의 삼각비 성질', short: '예각의 성질',
      concept: '<b>sin A = cos(90°−A)</b>, <b>tan A = sin A / cos A</b>. 예각의 sin·cos은 0과 1 사이, tan는 0보다 큽니다.',
      text: '세 번째 구간은 <b>레버 잠금</b>입니다. 표적에는 오른쪽 식이 적혀 있고, 비 레버는 한 자리에 잠겨 있습니다. <b>표적의 값과 내 사선의 값이 같아지는 각도</b>를 찾아 발사하세요.',
      tip: '잠긴 구간에서는 각도만 돌립니다. 표적의 식을 먼저 값으로 바꿔 보세요.',
      recap: 'sin A = cos(90°−A). tan A = 1이 되는 각은 45°. 특수각은 변의 비로 구한다.',
      minutes: '4분',
      rounds: [
        {
          id: 7, q: 'sin 45°', ask: '<b>sin 45°</b>의 값은?', answer: '√2/2', code: 'special-angle-swap',
          fb: '45°는 1 : 1 : √2의 비예요.',
          steps: [aim({
            mode: 'angle', angle: 45, lever: 'sin', answer: '√2/2', startAngle: 30,
            note: '45°는 1 : 1 : √2. 빗변 2면 높이 √2 — sin 45° = √2/2.',
            hint: '45° 삼각형은 1 : 1 : √2. 빗변을 2로 두면 높이는 √2.'
          })]
        },
        {
          id: 8, q: 'sin A = cos 60°', ask: '<b>sin A = cos 60°</b>일 때, 예각 A는 몇 도일까요? 레버는 sin에 잠겨 있습니다', answer: '30°', code: 'complement-miss',
          fb: 'cos 60°=1/2이고 sin 30°=1/2이에요.',
          steps: [aim({
            mode: 'value', angle: 30, lever: 'sin', lock: true, target: 'cos 60°', targetVal: '1/2',
            startAngle: 60, answer: '30°', code: 'complement-miss',
            note: 'cos 60° = 1/2이고 sin 30° = 1/2이에요.',
            hint: 'cos 60° = 1/2. sin이 1/2이 되는 예각은 30°.'
          })]
        },
        {
          id: 9, q: 'tan A = 1', ask: '<b>tan A = 1</b>일 때, 예각 A는 몇 도일까요? 레버는 tan에 잠겨 있습니다', answer: '45°', code: 'tan-one-miss',
          fb: '45°에서 높이와 밑변이 같아요.',
          steps: [aim({
            mode: 'value', angle: 45, lever: 'tan', lock: true, target: '1', targetVal: '1',
            startAngle: 30, answer: '45°', code: 'tan-one-miss',
            note: 'tan 45° = 1. 45°에서 높이와 밑변이 같아요.',
            hint: '높이와 밑변이 같은 직각삼각형 — 두 변의 비가 1이에요.'
          })]
        }
      ]
    },

    /* ================================================================ ④ */
    {
      id: 's4', badge: '④', name: '삼각비의 활용', short: '삼각비 활용',
      concept: '<b>높이 = 빗변 × sin(각)</b> · 거리 = 빗변 × cos(각) · <b>높이 = 거리 × tan(각)</b>.',
      text: '측량 드론 출동입니다. 사다리와 지면 사이의 각, 사다리의 길이가 주어집니다. 드론을 세로 레일로 올리고 <b>×√3</b> 버튼으로 꼴을 바꿔, 벽 꼭대기의 높이에 맞추세요.',
      tip: '드론을 끌거나 <b>↑ ↓</b> 키로 올리고, <b>×√3</b>으로 5 ↔ 5√3. 높이를 맞추면 <b>확정</b>(Enter).',
      recap: '높이 = 빗변 × sin(각). 10 × sin 30° = 5, 10 × sin 60° = 5√3.',
      minutes: '4분',
      rounds: [
        {
          id: 10, q: '사다리 10m · 30°', ask: '길이 10m인 사다리가 지면과 <b>30°</b>를 이룰 때, 벽의 높이는?', answer: '5m', code: 'sin-use-miss',
          fb: '높이는 빗변×sin 30° = 10×1/2.',
          steps: [drone({
            scene: 'ladder', hyp: 10, angle: 30, ratio: 'sin', answer: '5', ansN: 5, ansSqrt: false,
            maxN: 10, startN: 3,
            note: '높이는 빗변×sin 30° = 10×1/2 = 5m.',
            hint: '높이는 빗변 × sin 30° = 10 × 1/2. 5m.'
          })]
        },
        {
          id: 11, q: '사다리 10m · 60°', ask: '길이 10m인 사다리가 지면과 <b>60°</b>를 이룰 때, 벽의 높이는?', answer: '5√3m', code: 'special-angle-swap',
          fb: '10×sin 60° = 10×√3/2.',
          steps: [drone({
            scene: 'ladder', hyp: 10, angle: 60, ratio: 'sin', answer: '5√3', code: 'special-angle-swap', ansN: 5, ansSqrt: true,
            maxN: 10, startN: 5,
            note: '10×sin 60° = 10×√3/2 = 5√3m.',
            hint: 'sin 60° = √3/2. 10 × √3/2 = 5√3.'
          })]
        }
      ]
    },

    /* ================================================================ ⑤ */
    {
      id: 's5', badge: '⑤', name: '보스 · 혼합 측량', short: '보스 측량', boss: true,
      concept: '<b>높이 = 거리 × tan(각)</b> · 예각 A에서 <b>0 < sin A < 1</b> · sin A = 3/5이면 <b>3 : 4 : 5</b> 삼각형.',
      text: '마지막 관문, <b>보스 측량</b>입니다. 건물 높이를 드론으로 재고, 예각의 삼각비 범위를 표적으로 판정하고, 마지막은 3 : 4 : 5 삼각형의 비를 읽습니다.',
      tip: '세 문제가 이어집니다 — 드론 · 표적 판정 · 비 카드. 집중해서 세 번 연속 꿰뚫으세요!',
      recap: '높이 = 거리 × tan. 예각의 sin은 0과 1 사이. 3 : 4 : 5 삼각형.',
      minutes: '5분',
      rounds: [
        {
          id: 12, q: '건물 · 45°', ask: '20m 떨어진 곳에서 건물 꼭대기를 올려본 각이 <b>45°</b>일 때, 건물의 높이는?', answer: '20m', code: 'tan-use-miss',
          fb: '높이 = 거리×tan 45° = 20×1.',
          steps: [drone({
            scene: 'building', dist: 20, angle: 45, ratio: 'tan', answer: '20', code: 'tan-use-miss', ansN: 20, ansSqrt: false,
            maxN: 20, startN: 10,
            note: '높이 = 거리 × tan 45° = 20 × 1 = 20m.',
            hint: '높이 = 거리 × tan 45°. tan 45° = 1.'
          })]
        },
        {
          id: 13, q: 'sin A의 범위', ask: '예각 A에서 <b>sin A</b>의 값의 범위는? 표적을 골라 발사하세요', answer: '0 < sin A < 1', code: 'trig-range-miss',
          fb: '예각이면 빗변보다 짧아서 1보다 작고 0보다 커요.',
          steps: [pick({
            plates: [
              { v: '0 < sin A < 1', ok: true },
              { v: '0 ≤ sin A ≤ 1', code: 'trig-range-miss' },
              { v: '0 < sin A ≤ 1', code: 'trig-range-miss' }
            ],
            note: '예각이면 빗변보다 짧아서 1보다 작고 0보다 커요.',
            hint: '예각에서 높이는 빗변보다 짧아요. 0°나 90°가 아니니 0과 1은 될 수 없어요.'
          })]
        },
        {
          id: 14, q: 'sin A = 3/5 → cos A', ask: '<b>sin A = 3/5</b>인 예각 A에서 <b>cos A</b>의 값은?', answer: '4/5', code: 'sin-cos-swap',
          fb: '3 : 4 : 5 삼각형. 밑변 4, 빗변 5예요.',
          steps: [ratio({
            h: 3, b: 4, hyp: 5, hide: 'b', leverStart: 'cos',
            cards: [
              { v: '4/5', ok: true },
              { v: '5/4', code: 'sin-cos-swap' },
              { v: '3/5', code: 'sin-cos-swap' }
            ],
            note: '3 : 4 : 5 삼각형. 밑변 4, 빗변 5이니 cos A = 4/5.',
            hint: '높이 3, 빗변 5 → 밑변은 4. cos A = 밑변 ÷ 빗변.'
          })]
        }
      ]
    }
  ];

  /* ==================================================== 1단계(쉬움) · 2단계(도전)
     2단계(도전)는 위 STAGES 원본 그대로 — 14문항 · 원래 제한 시간 · 보스 3문항.
     1단계(쉬움)는 P2님 기준("어려운 문제보다는 쉽게 개념 확인하는 정도의 문제")대로
       · 직각삼각형의 sin·cos·tan 정의(3-4-5, 6-8-10, 5-12-13 정수비)
       · 30°·45°·60° 기본 특수각 값
       · 단순 높이·거리 구하기(사다리 30°, 건물 45°) 개념 확인
     만 13문항(①·②·③ 각 3문항, ④ 2문항, ⑤ 보스 2문항)으로 묶는다.
     무리수 높이(5√3)·여각 관계(sin A = cos 60°)·예각 범위 판정·복합 3:4:5 활용은 2단계에 그대로 남긴다.
     보스는 3문항 → 2문항(HP 2)이고, 45° 건물 높이와 3:4:5 삼각형의 cos만 다룬다. */
  var LEVELS = [
    { id: 1, name: '1단계', tag: '쉬움', note: '개념 확인 13문항 · 제한 시간 1.5배 · 에너지 5칸 · 실수 3번까지 · 보스 2문항' },
    { id: 2, name: '2단계', tag: '도전', note: '기존 14문항 · 원래 제한 시간 · 에너지 4칸 · 실수 2번까지 · 보스 3문항' }
  ];

  var EASY = [
    /* ================================================================ ① 쉬움 */
    {
      text: '구름 위 사선 사격장의 첫 삼각대입니다. 직각삼각형의 빗변·높이·밑변 길이가 주어집니다. <b>비 레버</b>를 돌리면 어느 두 변을 비교하는지 금빛으로 켜집니다. 알맞은 <b>비 카드</b>를 골라 표적에 발사하세요.',
      minutes: '3분',
      rounds: [
        {
          id: 1, q: 'sin A', ask: '빗변 5, 높이 3, 밑변 4인 직각삼각형에서 <b>sin A</b>의 값은?', answer: '3/5', code: 'sin-cos-swap',
          fb: 'sin은 <b>빗변 분의 높이</b>예요.',
          steps: [ratio({
            h: 3, b: 4, hyp: 5,
            cards: [
              { v: '3/5', ok: true },
              { v: '4/5', code: 'sin-cos-swap' },
              { v: '5/3', code: 'ratio-flip' }
            ],
            note: 'sin A = 높이 ÷ 빗변 = 3/5.',
            hint: 'sin의 두 변은 높이와 빗변 — 비 레버를 sin에 놓아 보세요.'
          })]
        },
        {
          id: 2, q: 'cos A', ask: '빗변 13, 높이 5, 밑변 12인 직각삼각형에서 <b>cos A</b>의 값은?', answer: '12/13', code: 'sin-cos-swap',
          fb: 'cos은 <b>빗변 분의 밑변</b>이에요.',
          steps: [ratio({
            h: 5, b: 12, hyp: 13,
            cards: [
              { v: '12/13', ok: true },
              { v: '5/13', code: 'sin-cos-swap' },
              { v: '13/12', code: 'ratio-flip' }
            ],
            note: 'cos A = 밑변 ÷ 빗변 = 12/13.',
            hint: 'cos의 두 변은 밑변과 빗변 — 비 레버를 cos에 놓아 보세요.'
          })]
        },
        {
          id: 3, q: 'tan A', ask: '빗변 10, 높이 6, 밑변 8인 직각삼각형에서 <b>tan A</b>의 값은?', answer: '3/4', code: 'tan-inverse',
          fb: 'tan은 <b>밑변 분의 높이</b> — 6/8을 약분하면 3/4이에요.',
          steps: [ratio({
            h: 6, b: 8, hyp: 10,
            cards: [
              { v: '3/4', ok: true },
              { v: '4/3', code: 'tan-inverse' },
              { v: '5/3', code: 'ratio-flip' }
            ],
            note: 'tan A = 높이 ÷ 밑변 = 6/8 = 3/4.',
            hint: 'tan의 두 변은 높이와 밑변 — 빗변은 쓰지 않아요.'
          })]
        }
      ]
    },

    /* ================================================================ ② 쉬움 */
    {
      minutes: '4분',
      rounds: [
        {
          id: 4, q: 'sin 30°', ask: '<b>sin 30°</b>의 값은? 각도를 30°에 맞추고 비 레버를 sin에 놓아 발사하세요', answer: '1/2', code: 'special-angle-swap',
          fb: '30°는 가장 짧은 변이 빗변의 절반이에요.',
          steps: [aim({
            mode: 'angle', angle: 30, lever: 'sin', answer: '1/2', startAngle: 45,
            note: '30°는 가장 짧은 변이 빗변의 절반 — sin 30° = 1/2.',
            hint: '30° 삼각형은 1 : √3 : 2. 높이 1, 빗변 2.'
          })]
        },
        {
          id: 5, q: 'cos 60°', ask: '<b>cos 60°</b>의 값은?', answer: '1/2', code: 'special-angle-swap',
          fb: '60°에서는 밑변이 빗변의 절반이 돼요.',
          steps: [aim({
            mode: 'angle', angle: 60, lever: 'cos', answer: '1/2', startAngle: 45, leverStart: 'sin',
            note: '60°에서는 밑변이 빗변의 절반 — cos 60° = 1/2.',
            hint: '60° 삼각형은 1 : √3 : 2. 밑변 1, 빗변 2.'
          })]
        },
        {
          id: 6, q: 'tan 45°', ask: '<b>tan 45°</b>의 값은?', answer: '1', code: 'special-angle-tan',
          fb: '45°는 두 변이 같아서 비가 1이에요.',
          steps: [aim({
            mode: 'angle', angle: 45, lever: 'tan', answer: '1', startAngle: 30, leverStart: 'sin', code: 'special-angle-tan',
            note: '45°는 두 변이 같아서 비가 1 — tan 45° = 1.',
            hint: '45° 삼각형은 1 : 1 : √2. 높이와 밑변이 같아요.'
          })]
        }
      ]
    },

    /* ================================================================ ③ 쉬움 */
    {
      name: '특수각 45°·30°·60°', short: '특수각 넓히기',
      concept: '45°는 <b>1 : 1 : √2</b>, 30°·60°는 <b>1 : √3 : 2</b>. 변의 비로 45°·30°·60°의 sin·cos·tan 값을 읽습니다.',
      text: '세 번째 구간은 특수각 값 확인입니다. <b>각도 눈금</b>을 45°·30°·60°에 맞추고 <b>비 레버</b>로 sin·cos·tan을 골라, 표적의 값과 같은 값을 쏘세요.',
      tip: '각도는 5°씩 움직이고 <b>30°·45°·60°</b>에 철컥 붙어요. 레버는 <b>S · C · T</b>, 각도는 <b>← →</b> 키.',
      recap: '45°는 1 : 1 : √2, 30°·60°는 1 : √3 : 2의 변의 비로 값을 읽는다.',
      minutes: '4분',
      rounds: [
        {
          id: 7, q: 'sin 45°', ask: '<b>sin 45°</b>의 값은? 각도를 45°에 맞추고 비 레버를 sin에 놓아 발사하세요', answer: '√2/2', code: 'special-angle-swap',
          fb: '45°는 1 : 1 : √2의 비예요.',
          steps: [aim({
            mode: 'angle', angle: 45, lever: 'sin', answer: '√2/2', startAngle: 30,
            note: '45°는 1 : 1 : √2. 빗변 2면 높이 √2 — sin 45° = √2/2.',
            hint: '45° 삼각형은 1 : 1 : √2. 빗변을 2로 두면 높이는 √2.'
          })]
        },
        {
          id: 8, q: 'cos 30°', ask: '<b>cos 30°</b>의 값은?', answer: '√3/2', code: 'special-angle-swap',
          fb: '30°에서는 밑변이 빗변의 √3/2배예요.',
          steps: [aim({
            mode: 'angle', angle: 30, lever: 'cos', answer: '√3/2', startAngle: 45, leverStart: 'sin',
            note: '30° 삼각형은 1 : √3 : 2. 밑변 √3, 빗변 2 — cos 30° = √3/2.',
            hint: '30° 삼각형은 1 : √3 : 2. 밑변 √3, 빗변 2.'
          })]
        },
        {
          id: 9, q: 'tan 60°', ask: '<b>tan 60°</b>의 값은?', answer: '√3', code: 'special-angle-swap',
          fb: '60°는 높이 √3, 밑변 1이에요.',
          steps: [aim({
            mode: 'angle', angle: 60, lever: 'tan', answer: '√3', startAngle: 45, leverStart: 'sin',
            note: '60° 삼각형은 1 : √3 : 2. 높이 √3, 밑변 1 — tan 60° = √3.',
            hint: '60° 삼각형은 1 : √3 : 2. 높이 √3, 밑변 1.'
          })]
        }
      ]
    },

    /* ================================================================ ④ 쉬움 */
    {
      minutes: '4분',
      text: '측량 드론 출동입니다. 사다리와 지면 사이의 각, 또는 건물까지의 거리와 각이 주어집니다. 드론을 세로 레일로 올리고 <b>×√3</b> 버튼으로 꼴을 바꿔, 벽 꼭대기의 높이에 맞추세요.',
      recap: '높이 = 빗변 × sin(각). 10 × sin 30° = 5. 높이 = 거리 × tan 45° = 거리.',
      rounds: [
        {
          id: 10, q: '사다리 10m · 30°', ask: '길이 10m인 사다리가 지면과 <b>30°</b>를 이룰 때, 벽의 높이는?', answer: '5m', code: 'sin-use-miss',
          fb: '높이는 빗변×sin 30° = 10×1/2.',
          steps: [drone({
            scene: 'ladder', hyp: 10, angle: 30, ratio: 'sin', answer: '5', ansN: 5, ansSqrt: false,
            maxN: 10, startN: 3,
            note: '높이는 빗변×sin 30° = 10×1/2 = 5m.',
            hint: '높이는 빗변 × sin 30° = 10 × 1/2. 5m.'
          })]
        },
        {
          id: 11, q: '건물 10m · 45°', ask: '10m 떨어진 곳에서 건물 꼭대기를 올려본 각이 <b>45°</b>일 때, 건물의 높이는?', answer: '10m', code: 'tan-use-miss',
          fb: '높이 = 거리×tan 45° = 10×1.',
          steps: [drone({
            scene: 'building', dist: 10, angle: 45, ratio: 'tan', answer: '10', code: 'tan-use-miss', ansN: 10, ansSqrt: false,
            maxN: 10, startN: 4,
            note: '높이 = 거리 × tan 45° = 10 × 1 = 10m.',
            hint: '높이 = 거리 × tan 45°. tan 45° = 1.'
          })]
        }
      ]
    },

    /* ================================================================ ⑤ 쉬움 · 보스 */
    {
      name: '보스 · 개념 확인', short: '보스 개념 확인',
      concept: '<b>높이 = 거리 × tan(각)</b> · sin A = 3/5이면 <b>3 : 4 : 5</b> 삼각형.',
      text: '마지막 관문, <b>개념 확인 보스</b>입니다. 45°에서 거리와 높이의 관계를 드론으로 확인하고, 3 : 4 : 5 삼각형에서 cos A를 읽으세요. 두 문제를 꿰뚫으면 완주!',
      tip: '두 문제가 이어집니다 — 드론 · 비 카드. 집중해서 두 번 연속 꿰뚫으세요!',
      recap: '높이 = 거리 × tan(각). 3 : 4 : 5 삼각형이면 밑변 4, 빗변 5.',
      minutes: '3분',
      rounds: [
        {
          id: 12, q: '건물 · 45°', ask: '20m 떨어진 곳에서 건물 꼭대기를 올려본 각이 <b>45°</b>일 때, 건물의 높이는?', answer: '20m', code: 'tan-use-miss',
          fb: '높이 = 거리×tan 45° = 20×1.',
          steps: [drone({
            scene: 'building', dist: 20, angle: 45, ratio: 'tan', answer: '20', code: 'tan-use-miss', ansN: 20, ansSqrt: false,
            maxN: 20, startN: 10,
            note: '높이 = 거리 × tan 45° = 20 × 1 = 20m.',
            hint: '높이 = 거리 × tan 45°. tan 45° = 1.'
          })]
        },
        {
          id: 13, q: 'sin A = 3/5 → cos A', ask: '<b>sin A = 3/5</b>인 예각 A에서 <b>cos A</b>의 값은?', answer: '4/5', code: 'sin-cos-swap',
          fb: '3 : 4 : 5 삼각형. 밑변 4, 빗변 5예요.',
          steps: [ratio({
            h: 3, b: 4, hyp: 5, hide: 'b', leverStart: 'cos',
            cards: [
              { v: '4/5', ok: true },
              { v: '5/4', code: 'sin-cos-swap' },
              { v: '3/5', code: 'sin-cos-swap' }
            ],
            note: '3 : 4 : 5 삼각형. 밑변 4, 빗변 5이니 cos A = 4/5.',
            hint: '높이 3, 빗변 5 → 밑변은 4. cos A = 밑변 ÷ 빗변.'
          })]
        }
      ]
    }
  ];

  function makeEasy(st, i) {
    var e = EASY[i];
    var out = {};
    Object.keys(st).forEach(function (k) { out[k] = st[k]; });
    if (e) {
      ['rounds', 'minutes', 'tip', 'text', 'concept', 'recap', 'name', 'short'].forEach(function (k) {
        if (e[k] !== undefined) out[k] = e[k];
      });
    }
    out.easyOf = i;
    return out;
  }

  var STAGES_EASY = STAGES.map(makeEasy);
  function stagesFor(lv) { return lv === 1 ? STAGES_EASY : STAGES; }
  function tierInfo(lv) { return LEVELS[lv === 1 ? 0 : 1]; }

  /* ------------------------------------------------- 무한·타임어택 생성기 */
  /* 캠페인의 조작과 수치 범위만 바꿔 같은 개념을 계속 푼다. */
  var TRIS = [
    { h: 3, b: 4, hyp: 5 },
    { h: 6, b: 8, hyp: 10 },
    { h: 5, b: 12, hyp: 13 }
  ];
  var FNS = ['sin', 'cos', 'tan'];

  function rndPick(a, rnd) { return a[Math.floor(rnd() * a.length) % a.length]; }
  function shuffleWithRnd(a, rnd) {
    var b = a.slice();
    for (var i = b.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = b[i]; b[i] = b[j]; b[j] = t;
    }
    return b;
  }
  /* 기약분수로 줄여 쓴다 — 6-8-10 삼각형에서 6/10·8/10·6/8이 그대로 정답으로 나오던 것을 3/5·4/5·3/4로 */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function frac(n, d) { var g = gcd(n, d); return (n / g) + '/' + (d / g); }

  function genRatio(rnd) {
    var tr = rndPick(TRIS, rnd), fn = rndPick(FNS, rnd);
    var T = { sin: frac(tr.h, tr.hyp), cos: frac(tr.b, tr.hyp), tan: frac(tr.h, tr.b) };
    var cards;
    if (fn === 'sin') cards = [
      { v: T.sin, ok: true }, { v: T.cos, code: 'sin-cos-swap' }, { v: frac(tr.hyp, tr.h), code: 'ratio-flip' }
    ];
    else if (fn === 'cos') cards = [
      { v: T.cos, ok: true }, { v: T.sin, code: 'sin-cos-swap' }, { v: frac(tr.hyp, tr.b), code: 'ratio-flip' }
    ];
    else cards = [
      { v: T.tan, ok: true }, { v: frac(tr.b, tr.h), code: 'tan-inverse' }, { v: frac(tr.hyp, tr.h), code: 'ratio-flip' }
    ];
    return {
      q: fn + ' A', answer: T[fn], code: 'sin-cos-swap',
      ask: '빗변 ' + tr.hyp + ', 높이 ' + tr.h + ', 밑변 ' + tr.b + '인 직각삼각형에서 <b>' + fn + ' A</b>의 값은?',
      steps: [ratio({
        h: tr.h, b: tr.b, hyp: tr.hyp, cards: shuffleWithRnd(cards, rnd),
        note: fn + ' A = ' + (fn === 'sin' ? '높이 ÷ 빗변' : (fn === 'cos' ? '밑변 ÷ 빗변' : '높이 ÷ 밑변')) + ' = ' + T[fn] + '.',
        hint: fn === 'sin' ? 'sin의 두 변은 높이와 빗변.' : (fn === 'cos' ? 'cos의 두 변은 밑변과 빗변.' : 'tan의 두 변은 높이와 밑변.')
      })]
    };
  }

  function genAimAngle(rnd) {
    var ang = rndPick(SPECIAL, rnd), fn = rndPick(FNS, rnd);
    var val = TRIG[ang][fn];
    var starts = SPECIAL.filter(function (a) { return a !== ang; });
    return {
      q: fn + ' ' + ang + '°', answer: val, code: 'special-angle-swap',
      ask: '<b>' + fn + ' ' + ang + '°</b>의 값은? 각도를 맞추고 비 레버를 ' + fn + '에 놓아 발사하세요',
      steps: [aim({
        mode: 'angle', angle: ang, lever: fn, answer: val, startAngle: rndPick(starts, rnd), leverStart: rndPick(FNS, rnd),
        note: fn + ' ' + ang + '° = ' + val + '.',
        hint: ang === 45 ? '45° 삼각형은 1 : 1 : √2.' : (ang === 30 ? '30° 삼각형은 1 : √3 : 2 — 높이 1, 빗변 2.' : '60° 삼각형은 1 : √3 : 2 — 높이 √3, 빗변 2.')
      })]
    };
  }

  function genAimValue(rnd) {
    var A = rndPick(SPECIAL, rnd);
    var useSin = rnd() < 0.5;
    var B = 90 - A;
    var val = useSin ? TRIG[B].cos : TRIG[B].sin;
    var fn = useSin ? 'sin' : 'cos';
    var other = useSin ? 'cos' : 'sin';
    var eq = fn + ' A = ' + other + ' ' + B + '°';
    var starts = SPECIAL.filter(function (a) { return a !== A; });
    return {
      q: eq, answer: A + '°', code: 'complement-miss',
      ask: '<b>' + eq + '</b>일 때, 예각 A는 몇 도일까요? 레버는 ' + fn + '에 잠겨 있습니다',
      steps: [aim({
        mode: 'value', angle: A, lever: fn, lock: true, target: other + ' ' + B + '°', targetVal: val,
        startAngle: rndPick(starts, rnd), answer: A + '°', code: 'complement-miss',
        note: other + ' ' + B + '° = ' + val + '이고 ' + fn + ' ' + A + '° = ' + val + '이에요.',
        hint: other + ' ' + B + '°의 값을 먼저 구해 보세요.'
      })]
    };
  }

  function genDrone(rnd) {
    var ladder = rnd() < 0.6;
    if (ladder) {
      var ang = rnd() < 0.5 ? 30 : 60;
      var is60 = ang === 60;
      return {
        q: '사다리 10m · ' + ang + '°', answer: is60 ? '5√3m' : '5m', code: is60 ? 'special-angle-swap' : 'sin-use-miss',
        ask: '길이 10m인 사다리가 지면과 <b>' + ang + '°</b>를 이룰 때, 벽의 높이는?',
        steps: [drone({
          scene: 'ladder', hyp: 10, angle: ang, ratio: 'sin', answer: is60 ? '5√3' : '5', code: is60 ? 'special-angle-swap' : 'sin-use-miss',
          ansN: 5, ansSqrt: is60, maxN: 10, startN: is60 ? 5 : 3,
          note: is60 ? '10×sin 60° = 10×√3/2 = 5√3m.' : '높이는 빗변×sin 30° = 10×1/2 = 5m.',
          hint: is60 ? 'sin 60° = √3/2. 10 × √3/2 = 5√3.' : '높이는 빗변 × sin 30° = 10 × 1/2.'
        })]
      };
    }
    var d = rnd() < 0.5 ? 10 : 20;
    return {
      q: '건물 · 45°', answer: d + 'm', code: 'tan-use-miss',
      ask: d + 'm 떨어진 곳에서 건물 꼭대기를 올려본 각이 <b>45°</b>일 때, 건물의 높이는?',
      steps: [drone({
        scene: 'building', dist: d, angle: 45, ratio: 'tan', answer: String(d), code: 'tan-use-miss',
        ansN: d, ansSqrt: false, maxN: d, startN: Math.round(d / 2),
        note: '높이 = 거리 × tan 45° = ' + d + ' × 1 = ' + d + 'm.',
        hint: '높이 = 거리 × tan 45°. tan 45° = 1.'
      })]
    };
  }

  /* 1단계(쉬움) 드론 — 무리수(5√3) 없이 사다리 30°와 건물 45°만 */
  function genEasyDrone(rnd) {
    if (rnd() < 0.5) {
      return {
        q: '사다리 10m · 30°', answer: '5m', code: 'sin-use-miss',
        ask: '길이 10m인 사다리가 지면과 <b>30°</b>를 이룰 때, 벽의 높이는?',
        steps: [drone({
          scene: 'ladder', hyp: 10, angle: 30, ratio: 'sin', answer: '5',
          ansN: 5, ansSqrt: false, maxN: 10, startN: 3,
          note: '높이는 빗변×sin 30° = 10×1/2 = 5m.',
          hint: '높이는 빗변 × sin 30° = 10 × 1/2.'
        })]
      };
    }
    var d = rnd() < 0.5 ? 10 : 20;
    return {
      q: '건물 · 45°', answer: d + 'm', code: 'tan-use-miss',
      ask: d + 'm 떨어진 곳에서 건물 꼭대기를 올려본 각이 <b>45°</b>일 때, 건물의 높이는?',
      steps: [drone({
        scene: 'building', dist: d, angle: 45, ratio: 'tan', answer: String(d), code: 'tan-use-miss',
        ansN: d, ansSqrt: false, maxN: d, startN: Math.round(d / 2),
        note: '높이 = 거리 × tan 45° = ' + d + ' × 1 = ' + d + 'm.',
        hint: '높이 = 거리 × tan 45°. tan 45° = 1.'
      })]
    };
  }

  function genPick(rnd) {
    var fn = rnd() < 0.5 ? 'sin' : 'cos';
    return {
      q: fn + ' A의 범위', answer: '0 < ' + fn + ' A < 1', code: 'trig-range-miss',
      ask: '예각 A에서 <b>' + fn + ' A</b>의 값의 범위는? 표적을 골라 발사하세요',
      steps: [pick({
        plates: shuffleWithRnd([
          { v: '0 < ' + fn + ' A < 1', ok: true },
          { v: '0 ≤ ' + fn + ' A ≤ 1', code: 'trig-range-miss' },
          { v: '0 < ' + fn + ' A ≤ 1', code: 'trig-range-miss' }
        ], rnd),
        note: '예각이면 빗변보다 짧아서 1보다 작고 0보다 커요.',
        hint: '예각에서 높이와 밑변은 빗변보다 짧아요.'
      })]
    };
  }

  /* level 0~2, easy=true 이면 1단계(쉬움) 생성 풀 —
     sin·cos·tan 정의(정수비) · 기본 특수각 값 · 단순 높이/거리만. 여각 관계·범위 판정·5√3은 2단계 풀에 둔다. */
  function genRound(level, easy, rnd) {
    if (typeof easy === 'function') { rnd = easy; easy = false; }
    rnd = rnd || Math.random;
    level = Math.max(0, Math.min(2, level | 0));
    if (easy) {
      var epool = ['ratio', 'aimAngle', 'ratio', 'aimAngle', 'easyDrone'];
      if (level >= 1) epool.push('ratio', 'aimAngle', 'easyDrone');
      if (level >= 2) epool.push('aimAngle', 'easyDrone');
      var ek = rndPick(epool, rnd);
      if (ek === 'ratio') return genRatio(rnd);
      if (ek === 'aimAngle') return genAimAngle(rnd);
      return genEasyDrone(rnd);
    }
    var pool = ['ratio', 'aimAngle', 'ratio', 'aimAngle', 'aimValue'];
    if (level >= 1) pool.push('drone', 'aimValue', 'aimAngle');
    if (level >= 2) pool.push('drone', 'pick');
    var kind = rndPick(pool, rnd);
    if (kind === 'ratio') return genRatio(rnd);
    if (kind === 'aimAngle') return genAimAngle(rnd);
    if (kind === 'aimValue') return genAimValue(rnd);
    if (kind === 'drone') return genDrone(rnd);
    return genPick(rnd);
  }

  global.TRIGDATA = {
    GAME: GAME, CODES: CODES, TRIG: TRIG, SPECIAL: SPECIAL, STAGES: STAGES, genRound: genRound,
    STAGES_EASY: STAGES_EASY, stagesFor: stagesFor, tierInfo: tierInfo, tiers: LEVELS,
    TOTAL: STAGES.reduce(function (n, s) { return n + s.rounds.length; }, 0),
    TOTAL_EASY: STAGES_EASY.reduce(function (n, s) { return n + s.rounds.length; }, 0)
  };
})(window);
