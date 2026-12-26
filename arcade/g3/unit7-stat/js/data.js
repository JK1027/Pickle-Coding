/* ==========================================================================
   arcade/g3/unit7-stat/js/data.js — 「통계 관제소 Ⅲ · 상자그림 팩트체크」
   중3 수학 Ⅶ단원 · 통계
   --------------------------------------------------------------------------
   설계 원본: arcade/docs/grade3-plan.md §1장(공통 기준) · §3.7(Ⅶ단원)
   · 5스테이지 14문항 — §3.7 문제표의 수치·정답·대표 오답·오개념·피드백을 그대로 쓴다.
   · 스테이지 배분: ① 1~3 · ② 4~6 · ③ 7~9 · ④ 10~11 · ⑤ 12~14
   · 난이도: 2단계(도전)=아래 STAGES 원본 14문항 / 1단계(쉬움)=STAGES_EASY 13문항(개념 확인)
   · 한 라운드 = 문제 1개(q) + 스텝 1개(step). 스텝 종류:
       balance — 평균선을 움직여 편차 막대의 합이 0이 되는 곳을 찾는다     (①)
       devsum  — 자료 점을 탭해 편차 막대를 만들고 편차의 합을 맞힌다       (①)
       tower   — 편차 막대를 탭해 제곱 탑을 쌓고 ÷·√로 분산·표준편차를 만든다 (②⑤)
       five    — 다섯 수 카드를 자리에 꽂아 상자그림을 완성한다             (③)
       iqr     — 사분위범위 자의 양 끝을 Q1·Q3로 옮긴다                    (③)
       pick    — 그림(상자그림·점 띠)을 보고 카드를 고른다                  (②③⑤)
       corr    — 점 구름(산점도)을 보고 상관 판정 도장을 찍는다             (④)
       verdict — 보고서 문장에 참/거짓(적발) 도장을 찍는다                  (④)
       compare — 두 집단 점 구름을 보고 더 흩어진 쪽을 고른다               (⑤)
   ========================================================================== */
(function (global) {
  'use strict';

  var GAME = {
    id: 'stat-control',
    unit: 7,
    title: '통계 관제소 Ⅲ · 상자그림 팩트체크',
    subtitle: '중3 수학 7단원 · 통계',
    saveKey: 'arcade.g3.7.stat-control.save'
  };

  /* ------------------------------------------------------------ 오개념 13종 + 운영 1 */
  var CODES = {
    'mean-miss': {
      label: '평균 계산 오류',
      note: '합을 자료 수로 나눠요.',
      line: '오늘은 <b>합 ÷ 자료 수</b>로 평균을 구한다는 것만 짚어 주세요.'
    },
    'mean-divide-miss': {
      label: '합을 자료 수가 아닌 수로 나눔',
      note: '자료 수는 3개예요.',
      line: '오늘은 <b>자료 수만큼</b> 똑같이 나눈다는 것만 확인해 주세요.'
    },
    'deviation-sum-miss': {
      label: '편차의 합을 0이 아닌 값으로',
      note: '편차의 합은 늘 0이에요.',
      line: '오늘은 <b>편차의 합은 언제나 0</b>이라는 것만 확인해 주세요.'
    },
    'variance-divide-miss': {
      label: '편차 제곱합을 나누지 않음',
      note: '자료 수로 나눠야 분산이에요.',
      line: '오늘은 <b>편차 제곱의 합 ÷ 자료 수</b>라는 나누기 단계만 짚어 주세요.'
    },
    'sd-sqrt-miss': {
      label: '표준편차를 분산과 같게',
      note: '표준편차는 분산의 제곱근이에요.',
      line: '오늘은 <b>표준편차 = √분산</b> 한 줄만 확인해 주세요.'
    },
    'variance-zero-miss': {
      label: '모두 같은 자료의 흩어짐을 0이 아니게',
      note: '편차가 0이면 분산도 0이에요.',
      line: '오늘은 <b>편차가 모두 0이면 흩어짐도 0</b>이라는 것만 짚어 주세요.'
    },
    'median-miss': {
      label: '짝수 개에서 중앙값을 한 값으로',
      note: '가운데 두 수의 평균이에요.',
      line: '오늘은 <b>짝수 개의 중앙값은 가운데 두 수의 평균</b>이라는 것만 확인해 주세요.'
    },
    'iqr-miss': {
      label: '사분위범위를 최댓값−최솟값으로',
      note: 'Q3−Q1이에요.',
      line: '오늘은 <b>사분위범위 = Q3 − Q1</b> 하나만 짚어 주세요.'
    },
    'box-edge-miss': {
      label: '상자의 끝을 최솟값·최댓값으로',
      note: '상자의 끝은 Q1·Q3예요.',
      line: '오늘은 <b>상자는 Q1에서 Q3까지</b>라는 것만 확인해 주세요.'
    },
    'correlation-sign-miss': {
      label: '상관관계의 방향을 반대로',
      note: '오른쪽 위로 향하면 양의 상관관계예요.',
      line: '오늘은 <b>오른쪽 위 = 양, 오른쪽 아래 = 음</b>만 짚어 주세요.'
    },
    'causation-miss': {
      label: '상관관계를 인과관계로',
      note: '함께 변하는 것과 원인은 달라요.',
      line: '오늘은 <b>상관관계와 인과관계는 다르다</b>는 것만 확인해 주세요.'
    },
    'sd-compare-miss': {
      label: '표준편차가 작은 쪽을 더 흩어졌다고 봄',
      note: '표준편차가 클수록 흩어져 있어요.',
      line: '오늘은 <b>표준편차가 클수록 더 흩어졌다</b>는 것만 짚어 주세요.'
    },
    'median-box-miss': {
      label: '상자 안 선을 평균으로',
      note: '상자그림의 선은 중앙값이에요.',
      line: '오늘은 <b>상자 안의 선은 중앙값</b>이라는 것만 확인해 주세요.'
    },
    /* 운영 코드 — 오개념이 아니라 시간 초과를 따로 센다 */
    'time-out': {
      label: '시간 초과로 판단 못 함',
      note: '시간이 다 되기 전에 답을 확정해야 해요.',
      line: '오늘은 <b>손이 늦은 학생</b>에게 평균·분산 기준을 한 줄로 알려 주세요.'
    }
  };

  /* -------------------------------------------------------------- 산점도 점 구름 */
  var SCATTERS = {
    up: [
      [1.0, 1.2], [1.6, 2.3], [2.1, 1.6], [2.8, 3.1], [3.3, 2.6], [3.9, 4.3], [4.5, 3.7],
      [5.1, 5.4], [5.7, 4.8], [6.2, 6.1], [6.9, 6.8], [7.4, 6.2], [8.1, 7.9], [8.8, 8.6]
    ],
    down: [
      [1.0, 8.8], [1.6, 7.7], [2.1, 8.4], [2.8, 6.9], [3.3, 7.4], [3.9, 5.7], [4.5, 6.3],
      [5.1, 4.6], [5.7, 5.2], [6.2, 3.9], [6.9, 3.2], [7.4, 3.8], [8.1, 2.1], [8.8, 1.4]
    ],
    none: [
      [1.0, 5.2], [1.7, 2.1], [2.3, 7.8], [2.9, 4.4], [3.5, 8.9], [4.0, 1.8], [4.7, 6.3],
      [5.2, 3.2], [5.9, 8.1], [6.4, 5.6], [7.0, 2.6], [7.6, 7.1], [8.2, 4.5], [8.9, 6.8]
    ]
  };
  var CORR_LABEL = { pos: '양의 상관관계', neg: '음의 상관관계', none: '상관없음' };

  /* ---------------------------------------------------------------- 스테이지 */
  var STAGES = [
    /* ================================================================ ① */
    {
      id: 's1', badge: '①', name: '평균과 편차', short: '평균·편차',
      concept: '<b>평균</b> = (자료의 합) ÷ (자료 수). <b>편차</b> = (자료 값) − (평균), 편차의 합은 늘 0.',
      text: '크림·농금빛 <b>통계 관제소 Ⅲ</b>의 관측 보드가 켜졌습니다. 보드 위 <b>평균선</b>을 위아래로 움직이면 자료마다 <b>편차 막대</b>가 솟거나 처져요. 위로 솟은 막대와 아래로 처진 막대의 합이 <b>0</b>이 되는 곳이 바로 평균입니다.',
      tip: '평균선에서 위로 솟은 막대(+)와 아래로 처진 막대(−)의 합이 0이면 그 선이 평균이에요.',
      recap: '평균은 합을 자료 수로 나눈 값, 편차의 합은 늘 0.',
      minutes: '3분',
      rounds: [
        {
          id: 1, q: '2, 4, 6, 8, 10의 평균은?', draw: null,
          step: {
            type: 'balance', code: 'mean-miss',
            ask: '<b>평균선</b>을 움직여 편차의 합이 <b>0</b>이 되는 곳을 찾으세요',
            data: [2, 4, 6, 8, 10], answer: 6, axis: [0, 12], start: 5, unit: 1,
            note: '합 30을 자료 수 5로 나눠요.',
            steps: '(2+4+6+8+10) ÷ 5 = 30 ÷ 5 = 6'
          }
        },
        {
          id: 2, q: '위 자료에서 편차의 합은?', draw: null,
          step: {
            type: 'devsum', code: 'deviation-sum-miss',
            ask: '자료 점을 탭해 <b>편차 막대</b>를 모두 만들고, <b>편차의 합</b>을 맞히세요',
            data: [2, 4, 6, 8, 10], mean: 6, answer: 0, gauge: [-10, 10], start: 6, unit: 1,
            note: '평균보다 큰 만큼과 작은 만큼이 서로 상쇄돼요.',
            steps: '−4 − 2 + 0 + 2 + 4 = 0'
          }
        },
        {
          id: 3, q: '3, 7, 8의 평균은?', draw: null,
          step: {
            type: 'balance', code: 'mean-divide-miss',
            ask: '<b>평균선</b>을 움직여 편차의 합이 <b>0</b>이 되는 곳을 찾으세요',
            data: [3, 7, 8], answer: 6, axis: [0, 10], start: 4, unit: 1,
            note: '합 18을 <b>자료 수 3</b>으로 나눠요.',
            steps: '(3+7+8) ÷ 3 = 18 ÷ 3 = 6'
          }
        }
      ]
    },

    /* ================================================================ ② */
    {
      id: 's2', badge: '②', name: '분산과 표준편차', short: '분산·표준편차',
      concept: '<b>분산</b> = (편차)²의 평균. <b>표준편차</b> = 분산의 양의 제곱근(√분산).',
      text: '이제 관측 보드의 <b>편차 막대</b>를 탭하면 막대가 <b>제곱</b>되어 블록 탑이 됩니다. 탑을 모두 쌓은 뒤 <b>÷ 자료 수</b>를 누르면 탑이 낮아지며 <b>분산</b>, 다시 <b>√</b>를 누르면 <b>표준편차</b>가 돼요.',
      tip: '탑 한 층의 높이는 (편차)². 탑을 모두 더한 뒤 자료 수로 나눠야 분산이에요.',
      recap: '분산 = 편차 제곱의 평균, 표준편차 = √분산.',
      minutes: '4분',
      rounds: [
        {
          id: 4, q: '1, 2, 3, 4, 5의 분산은?', draw: null,
          step: {
            type: 'tower', code: 'variance-divide-miss',
            ask: '편차 막대를 탭해 <b>제곱 탑</b>을 쌓고 <b>÷ 5</b>로 나눈 뒤 확정하세요',
            data: [1, 2, 3, 4, 5], mean: 3, target: 'variance', div: 5,
            answer: '2', answerVal: 2, axis: [0, 12],
            note: '편차 제곱의 합 10을 자료 수 5로 나눠요.',
            steps: '(−2)²+(−1)²+0²+1²+2² = 4+1+0+1+4 = 10  →  10 ÷ 5 = 2'
          }
        },
        {
          id: 5, q: '1, 2, 3, 4, 5의 표준편차는?', draw: null,
          step: {
            type: 'tower', code: 'sd-sqrt-miss',
            ask: '<b>제곱 탑</b>을 쌓고 <b>÷ 5</b>, 그다음 <b>√</b>를 눌러 표준편차를 만드세요',
            data: [1, 2, 3, 4, 5], mean: 3, target: 'sd', div: 5,
            answer: '√2', answerVal: Math.SQRT2, axis: [0, 12],
            note: '표준편차는 분산의 <b>양의 제곱근</b>이에요.',
            steps: '분산 2  →  √2'
          }
        },
        {
          id: 6, q: '5, 5, 5, 5, 5의 표준편차는?',
          draw: null,
          step: {
            type: 'pick', code: 'variance-zero-miss',
            ask: '표준편차 카드를 고르세요',
            plot: { kind: 'strip', data: [5, 5, 5, 5, 5], mean: 5, axis: [0, 10], title: '5, 5, 5, 5, 5의 관측값' },
            opts: [
              { label: '0', ok: true },
              { label: '5', code: 'variance-zero-miss' },
              { label: '√5', code: 'variance-zero-miss' }
            ],
            note: '편차가 모두 0이라 흩어짐이 없어요.',
            steps: '편차 0, 0, 0, 0, 0  →  분산 0  →  표준편차 0'
          }
        }
      ]
    },

    /* ================================================================ ③ */
    {
      id: 's3', badge: '③', name: '상자그림', short: '상자그림',
      concept: '<b>다섯 수</b>: 최솟값 · Q1 · 중앙값 · Q3 · 최댓값. 상자 = Q1~Q3, <b>사분위범위 = Q3 − Q1</b>.',
      text: '<b>상자 작업대</b>로 이동합니다. 다섯 수 카드를 상자그림의 다섯 자리에 꽂으면 상자와 수염이 뻗어요. 왼쪽에서 오른쪽으로 <b>점점 커지는 순서</b>가 맞지 않으면 카드가 자리에 들어가지 않습니다.',
      tip: '자료를 반으로 갈라 아래쪽 절반의 중앙값이 Q1, 위쪽 절반의 중앙값이 Q3예요.',
      recap: '상자는 Q1~Q3, 상자 안 선은 중앙값, 수염 끝은 최솟값·최댓값.',
      minutes: '4분',
      rounds: [
        {
          id: 7, q: '1, 2, 3, 4, 5, 6, 7, 8의 중앙값은?',
          draw: { kind: 'box', five: { min: 1, q1: 2.5, med: 4.5, q3: 6.5, max: 8 }, label: '1~8 상자그림' },
          step: {
            type: 'five', code: 'median-miss',
            ask: '다섯 수 카드를 자리에 꽂아 <b>상자그림</b>을 완성하세요',
            data: [1, 2, 3, 4, 5, 6, 7, 8],
            five: { min: 1, q1: 2.5, med: 4.5, q3: 6.5, max: 8 },
            cards: [4, 1, 6.5, 2.5, 8, 4.5], axis: [0, 9],
            note: '짝수 개면 가운데 두 수의 <b>평균</b>이 중앙값이에요.',
            steps: '가운데 두 수 4와 5  →  (4+5) ÷ 2 = 4.5'
          }
        },
        {
          id: 8, q: '위 자료의 사분위범위는?',
          draw: { kind: 'box', five: { min: 1, q1: 2.5, med: 4.5, q3: 6.5, max: 8 }, label: '1~8 상자그림' },
          step: {
            type: 'iqr', code: 'iqr-miss',
            ask: '<b>사분위범위 자</b>의 양 끝을 옮겨 <b>Q1에서 Q3까지</b>로 맞히세요',
            data: [1, 2, 3, 4, 5, 6, 7, 8],
            five: { min: 1, q1: 2.5, med: 4.5, q3: 6.5, max: 8 }, axis: [0, 9],
            answer: 4,
            note: '사분위범위는 Q3에서 Q1을 뺀 값이에요.',
            steps: 'Q3 6.5 − Q1 2.5 = 4'
          }
        },
        {
          id: 9, q: '상자그림에서 상자의 왼쪽 끝은?',
          draw: { kind: 'box', five: { min: 1, q1: 2.5, med: 4.5, q3: 6.5, max: 8 }, label: '상자그림 · Q1' },
          step: {
            type: 'pick', code: 'box-edge-miss',
            ask: '상자의 <b>왼쪽 끝</b>이 무엇을 뜻하는지 고르세요',
            plot: { kind: 'box', five: { min: 1, q1: 2.5, med: 4.5, q3: 6.5, max: 8 }, axis: [0, 9], highlight: 'boxLeft', hideLabels: false },
            opts: [
              { label: '최솟값', code: 'box-edge-miss' },
              { label: '제1사분위수', ok: true },
              { label: '제3사분위수', code: 'box-edge-miss' }
            ],
            note: '상자는 Q1부터 Q3까지, 수염이 최솟값·최댓값이에요.',
            steps: '상자 왼쪽 끝 = Q1(제1사분위수) = 2.5'
          }
        }
      ]
    },

    /* ================================================================ ④ */
    {
      id: 's4', badge: '④', name: '산점도와 상관관계', short: '산점도·상관',
      concept: '<b>양의 상관관계</b> = 오른쪽 위로, <b>음의 상관관계</b> = 오른쪽 아래로, 방향이 없으면 상관없음. 상관관계 ≠ 인과관계.',
      text: '<b>점 구름 레이더</b>에서는 두 변수 x·y의 관측값이 산점도로 흩어져 있습니다. 점 구름이 어느 쪽으로 향하는지 보고 <b>상관 판정 도장</b>을 쾅 찍으세요. 보고서 문장이 사실인지 위조인지 적발하는 라운드도 있습니다.',
      tip: 'x가 커질수록 y가 커지면 양(+), x가 커질수록 y가 작아지면 음(−), 흩어져 있으면 상관없음이에요.',
      recap: '점 구름의 방향이 상관관계. 함께 변한다고 원인이 되는 것은 아니에요.',
      minutes: '4분',
      rounds: [
        {
          id: 10, q: '산점도가 오른쪽 위로 향할 때의 상관관계는?',
          draw: { kind: 'scatter', trend: 'up', label: '양의 상관관계' },
          step: {
            type: 'corr', code: 'correlation-sign-miss',
            ask: '점 구름을 보고 <b>상관 판정 도장</b>을 찍으세요',
            scatter: 'up', answer: 'pos',
            opts: [
              { id: 'pos', label: '양의 상관관계', ok: true },
              { id: 'neg', label: '음의 상관관계', code: 'correlation-sign-miss' },
              { id: 'none', label: '상관없음', code: 'correlation-sign-miss' }
            ],
            note: 'x가 커지면 y도 커지는 모양이에요.',
            steps: '오른쪽 위로 향함  →  양의 상관관계'
          }
        },
        {
          id: 11, q: '"상관관계가 있으면 원인과 결과도 있다" — 참일까, 거짓일까?',
          draw: { kind: 'scatter', trend: 'up', label: '상관 ≠ 인과' },
          step: {
            type: 'verdict', code: 'causation-miss',
            ask: '보고서 문장이 사실인지 위조인지 <b>도장</b>을 찍으세요',
            claim: '"상관관계가 있으면 원인과 결과도 있다"',
            scatter: 'up', answer: 'false',
            opts: [
              { id: 'true', label: '참 · 승인', ok: false, code: 'causation-miss' },
              { id: 'false', label: '거짓 · 적발', ok: true }
            ],
            note: '상관관계는 함께 변한다는 것뿐, 인과관계는 아니에요.',
            steps: '상관관계 ≠ 인과관계  →  거짓'
          }
        }
      ]
    },

    /* ================================================================ ⑤ */
    {
      id: 's5', badge: '⑤', name: '보스 · 팩트체크', short: '팩트체크', boss: true,
      concept: '표준편차가 클수록 더 흩어짐. 상자 안 선은 중앙값. 분산 = 편차 제곱합 ÷ 자료 수.',
      text: '마지막은 <b>팩트체크 심사</b> — 보고서 세 장이 차례로 내려옵니다. 두 반의 흩어짐을 비교하고, 상자그림의 세로선과 분산 계산을 검증해 보고서를 통과시키세요.',
      tip: '두 집단의 평균이 같아도 표준편차가 크면 더 흩어져 있어요.',
      recap: '표준편차 비교, 상자 안 선은 중앙값, 분산 = 편차 제곱합 ÷ 자료 수.',
      minutes: '5분',
      rounds: [
        {
          id: 12, q: 'A반 평균 70·표준편차 3, B반 평균 70·표준편차 8일 때 더 흩어진 반은?',
          draw: { kind: 'dot', groups: [{ name: 'A반', mean: 70, sd: 3 }, { name: 'B반', mean: 70, sd: 8 }], label: 'B반이 더 흩어짐' },
          step: {
            type: 'compare', code: 'sd-compare-miss',
            ask: '두 반의 점 구름을 보고 <b>더 흩어진 반</b>을 고르세요',
            groups: [
              { name: 'A반', mean: 70, sd: 3, data: [65, 67, 69, 70, 70, 71, 73, 75] },
              { name: 'B반', mean: 70, sd: 8, data: [59, 61, 64, 66, 74, 76, 79, 81] }
            ],
            axis: [55, 85], answer: 1,
            note: '표준편차가 클수록 자료가 흩어져 있어요.',
            steps: '표준편차 3 < 8  →  B반이 더 흩어짐'
          }
        },
        {
          id: 13, q: '상자그림에서 상자 안의 세로선은?',
          draw: { kind: 'box', five: { min: 2, q1: 4, med: 6, q3: 8, max: 10 }, label: '상자그림 · 중앙값' },
          step: {
            type: 'pick', code: 'median-box-miss',
            ask: '상자 안의 <b>세로선</b>이 무엇을 뜻하는지 고르세요',
            plot: { kind: 'box', five: { min: 2, q1: 4, med: 6, q3: 8, max: 10 }, axis: [0, 12], highlight: 'innerLine', hideLabels: false },
            opts: [
              { label: '평균', code: 'median-box-miss' },
              { label: '중앙값', ok: true }
            ],
            note: '상자그림이 보여 주는 것은 중앙값이에요.',
            steps: '상자 안의 세로선 = 중앙값'
          }
        },
        {
          id: 14, q: '2, 4, 6, 8의 분산은?', draw: null,
          step: {
            type: 'tower', code: 'variance-divide-miss',
            ask: '편차 막대를 탭해 <b>제곱 탑</b>을 쌓고 <b>÷ 4</b>로 나눈 뒤 확정하세요',
            data: [2, 4, 6, 8], mean: 5, target: 'variance', div: 4,
            answer: '5', answerVal: 5, axis: [0, 14],
            note: '평균 5, 편차 −3·−1·1·3 → 20÷4=5.',
            steps: '(−3)²+(−1)²+1²+3² = 9+1+1+9 = 20  →  20 ÷ 4 = 5'
          }
        }
      ]
    }
  ];

  /* ==================================================== 1단계(쉬움) · 2단계(도전)
     2단계(도전)는 위 STAGES 원본 그대로 — 14문항 · 원래 제한 시간 · 보스 3문항.
     1단계(쉬움)는 P2님 기준("어려운 문제보다는 쉽게 개념 확인하는 정도의 문제")대로
       · 평균·편차: 작은 수(1~10) 평균선 찾기, 편차의 합 = 0 확인
       · 분산·표준편차: 편차가 ±1·±2뿐인 작은 제곱수 패턴(분산 1·4, 표준편차 1·2), 모두 같은 자료의 표준편차 0
       · 상자그림: 짝수 개 작은 자료(2~7)의 다섯 수와 Q3−Q1, 상자 왼쪽 끝 = Q1
       · 산점도: 오른쪽 위/오른쪽 아래/방향 없음의 양·음·상관없음 구분만
       · 보스(2문항): 표준편차 비교(더 흩어진 반), 상자 안 세로선 = 중앙값
     만 13문항으로 묶는다. 편차 ±3 복합 분산(5)·√2·√5 표준편차, 짝수 자료의 중앙값 4.5 계산,
     사분위범위 자 2.5~6.5, '상관≠인과' 보고서 판정(verdict), 보스 분산 계산은 2단계에 그대로 남긴다.
     보스는 3문항 → 2문항(심사관 HP 2). */
  var LEVELS = [
    { id: 1, name: '1단계', tag: '쉬움', note: '개념 확인 13문항 · 제한 시간 1.5배 · 전원 5칸(보스 4칸) · 실수 3번까지 · 보스 2문항' },
    { id: 2, name: '2단계', tag: '도전', note: '기존 14문항 · 원래 제한 시간 · 전원 4칸(보스 3칸) · 실수 2번까지 · 보스 3문항' }
  ];

  var EASY = [
    /* ============================================================ ① 쉬움 */
    {
      minutes: '2분',
      concept: '<b>평균</b> = (자료의 합) ÷ (자료 수). <b>편차</b> = (자료 값) − (평균), 편차의 합은 늘 0.',
      text: '크림·농금빛 <b>통계 관제소 Ⅲ</b>의 관측 보드가 켜졌습니다. 작은 수 다섯 개가 놓여 있어요. <b>평균선</b>을 위아래로 움직이면 자료마다 <b>편차 막대</b>가 솟거나 처집니다. 위로 솟은 막대와 아래로 처진 막대의 합이 <b>0</b>이 되는 곳이 바로 평균입니다.',
      tip: '평균선에서 위로 솟은 막대(+)와 아래로 처진 막대(−)의 합이 0이면 그 선이 평균이에요.',
      recap: '평균은 합을 자료 수로 나눈 값, 편차의 합은 늘 0.',
      rounds: [
        {
          id: 101, q: '1, 2, 3, 4, 5의 평균은?', draw: null,
          step: {
            type: 'balance', code: 'mean-miss',
            ask: '<b>평균선</b>을 움직여 편차의 합이 <b>0</b>이 되는 곳을 찾으세요',
            data: [1, 2, 3, 4, 5], answer: 3, axis: [0, 7], start: 5, unit: 1,
            note: '합 15를 자료 수 5로 나눠요.',
            steps: '(1+2+3+4+5) ÷ 5 = 15 ÷ 5 = 3'
          }
        },
        {
          id: 102, q: '위 자료에서 편차의 합은?', draw: null,
          step: {
            type: 'devsum', code: 'deviation-sum-miss',
            ask: '자료 점을 탭해 <b>편차 막대</b>를 모두 만들고, <b>편차의 합</b>을 맞히세요',
            data: [1, 2, 3, 4, 5], mean: 3, answer: 0, gauge: [-10, 10], start: 4, unit: 1,
            note: '평균보다 큰 만큼과 작은 만큼이 서로 상쇄돼요.',
            steps: '−2 − 1 + 0 + 1 + 2 = 0'
          }
        }
      ]
    },

    /* ============================================================ ② 쉬움 */
    {
      minutes: '3분',
      concept: '<b>분산</b> = (편차)²의 평균. <b>표준편차</b> = 분산의 양의 제곱근(√분산).',
      text: '관측 보드의 <b>편차 막대</b>를 탭하면 막대가 <b>제곱</b>되어 블록 탑이 됩니다. 이번 자료는 편차가 ±1이나 ±2뿐이라 제곱수가 작아요. 탑을 모두 쌓은 뒤 <b>÷ 자료 수</b>를 누르면 <b>분산</b>, 다시 <b>√</b>를 누르면 <b>표준편차</b>가 돼요.',
      tip: '탑 한 층의 높이는 (편차)². 탑을 모두 더한 뒤 자료 수로 나눠야 분산이에요.',
      recap: '분산 = 편차 제곱의 평균, 표준편차 = √분산.',
      rounds: [
        {
          id: 103, q: '5, 5, 7, 7의 분산은?', draw: null,
          step: {
            type: 'tower', code: 'variance-divide-miss',
            ask: '편차 막대를 탭해 <b>제곱 탑</b>을 쌓고 <b>÷ 4</b>로 나눈 뒤 확정하세요',
            data: [5, 5, 7, 7], mean: 6, target: 'variance', div: 4,
            answer: '1', answerVal: 1, axis: [0, 10],
            note: '편차는 −1, −1, 1, 1. 제곱의 합 4를 자료 수 4로 나눠요.',
            steps: '(−1)²+(−1)²+1²+1² = 4  →  4 ÷ 4 = 1'
          }
        },
        {
          id: 104, q: '3, 3, 7, 7의 표준편차는?', draw: null,
          step: {
            type: 'tower', code: 'sd-sqrt-miss',
            ask: '<b>제곱 탑</b>을 쌓고 <b>÷ 4</b>, 그다음 <b>√</b>를 눌러 표준편차를 만드세요',
            data: [3, 3, 7, 7], mean: 5, target: 'sd', div: 4,
            answer: '2', answerVal: 2, axis: [0, 10],
            note: '표준편차는 분산의 <b>양의 제곱근</b>이에요.',
            steps: '(−2)²+(−2)²+2²+2² = 16  →  16 ÷ 4 = 4  →  √4 = 2'
          }
        },
        {
          id: 105, q: '4, 4, 4, 4의 표준편차는?', draw: null,
          step: {
            type: 'pick', code: 'variance-zero-miss',
            ask: '표준편차 카드를 고르세요',
            plot: { kind: 'strip', data: [4, 4, 4, 4], mean: 4, axis: [0, 10], title: '4, 4, 4, 4의 관측값' },
            opts: [
              { label: '0', ok: true },
              { label: '4', code: 'variance-zero-miss' },
              { label: '2', code: 'variance-zero-miss' }
            ],
            note: '편차가 모두 0이라 흩어짐이 없어요.',
            steps: '편차 0, 0, 0, 0  →  분산 0  →  표준편차 0'
          }
        }
      ]
    },

    /* ============================================================ ③ 쉬움 */
    {
      minutes: '3분',
      concept: '<b>다섯 수</b>: 최솟값 · Q1 · 중앙값 · Q3 · 최댓값. 상자 = Q1~Q3, <b>사분위범위 = Q3 − Q1</b>.',
      text: '<b>상자 작업대</b>로 이동합니다. 작은 수 여섯 개(2~7)로 다섯 수 카드를 상자그림의 자리에 꽂아 보세요. 왼쪽에서 오른쪽으로 <b>점점 커지는 순서</b>가 맞지 않으면 카드가 자리에 들어가지 않습니다.',
      tip: '자료를 반으로 갈라 아래쪽 절반의 중앙값이 Q1, 위쪽 절반의 중앙값이 Q3예요.',
      recap: '상자는 Q1~Q3, 상자 안 선은 중앙값, 수염 끝은 최솟값·최댓값.',
      rounds: [
        {
          id: 106, q: '2, 3, 4, 5, 6, 7의 중앙값은?',
          draw: { kind: 'box', five: { min: 2, q1: 3, med: 4.5, q3: 6, max: 7 }, label: '2~7 상자그림' },
          step: {
            type: 'five', code: 'median-miss',
            ask: '다섯 수 카드를 자리에 꽂아 <b>상자그림</b>을 완성하세요',
            data: [2, 3, 4, 5, 6, 7],
            five: { min: 2, q1: 3, med: 4.5, q3: 6, max: 7 },
            cards: [2, 3, 4.5, 6, 7, 4], axis: [0, 9],
            note: '짝수 개면 가운데 두 수의 <b>평균</b>이 중앙값이에요.',
            steps: '가운데 두 수 4와 5  →  (4+5) ÷ 2 = 4.5'
          }
        },
        {
          id: 107, q: '위 자료의 사분위범위는?',
          draw: { kind: 'box', five: { min: 2, q1: 3, med: 4.5, q3: 6, max: 7 }, label: '2~7 상자그림' },
          step: {
            type: 'iqr', code: 'iqr-miss',
            ask: '<b>사분위범위 자</b>의 양 끝을 옮겨 <b>Q1에서 Q3까지</b>로 맞히세요',
            data: [2, 3, 4, 5, 6, 7],
            five: { min: 2, q1: 3, med: 4.5, q3: 6, max: 7 }, axis: [0, 9],
            answer: 3,
            note: '사분위범위는 Q3에서 Q1을 뺀 값이에요.',
            steps: 'Q3 6 − Q1 3 = 3'
          }
        },
        {
          id: 108, q: '상자그림에서 상자의 왼쪽 끝은?',
          draw: { kind: 'box', five: { min: 2, q1: 3, med: 4.5, q3: 6, max: 7 }, label: '상자그림 · Q1' },
          step: {
            type: 'pick', code: 'box-edge-miss',
            ask: '상자의 <b>왼쪽 끝</b>이 무엇을 뜻하는지 고르세요',
            plot: { kind: 'box', five: { min: 2, q1: 3, med: 4.5, q3: 6, max: 7 }, axis: [0, 9], highlight: 'boxLeft', hideLabels: false },
            opts: [
              { label: '최솟값', code: 'box-edge-miss' },
              { label: '제1사분위수', ok: true },
              { label: '제3사분위수', code: 'box-edge-miss' }
            ],
            note: '상자는 Q1부터 Q3까지, 수염이 최솟값·최댓값이에요.',
            steps: '상자 왼쪽 끝 = Q1(제1사분위수) = 3'
          }
        }
      ]
    },

    /* ============================================================ ④ 쉬움 */
    {
      minutes: '3분',
      concept: '<b>양의 상관관계</b> = 오른쪽 위로, <b>음의 상관관계</b> = 오른쪽 아래로, 방향이 없으면 상관없음.',
      text: '<b>점 구름 레이더</b>에서는 두 변수 x·y의 관측값이 산점도로 흩어져 있습니다. 점 구름이 어느 쪽으로 향하는지 보고 <b>상관 판정 도장</b>을 쾅 찍으세요. 오른쪽 위는 양, 오른쪽 아래는 음, 방향이 없으면 상관없음이에요.',
      tip: 'x가 커질수록 y가 커지면 양(+), x가 커질수록 y가 작아지면 음(−), 흩어져 있으면 상관없음이에요.',
      recap: '점 구름의 방향이 상관관계 — 오른쪽 위는 양, 오른쪽 아래는 음, 방향이 없으면 상관없음.',
      rounds: [
        {
          id: 109, q: '산점도가 오른쪽 위로 향할 때의 상관관계는?',
          draw: { kind: 'scatter', trend: 'up', label: '양의 상관관계' },
          step: {
            type: 'corr', code: 'correlation-sign-miss',
            ask: '점 구름을 보고 <b>상관 판정 도장</b>을 찍으세요',
            scatter: 'up', answer: 'pos',
            opts: [
              { id: 'pos', label: '양의 상관관계', ok: true },
              { id: 'neg', label: '음의 상관관계', code: 'correlation-sign-miss' },
              { id: 'none', label: '상관없음', code: 'correlation-sign-miss' }
            ],
            note: 'x가 커지면 y도 커지는 모양이에요.',
            steps: '오른쪽 위로 향함  →  양의 상관관계'
          }
        },
        {
          id: 110, q: '산점도가 오른쪽 아래로 향할 때의 상관관계는?',
          draw: { kind: 'scatter', trend: 'down', label: '음의 상관관계' },
          step: {
            type: 'corr', code: 'correlation-sign-miss',
            ask: '점 구름을 보고 <b>상관 판정 도장</b>을 찍으세요',
            scatter: 'down', answer: 'neg',
            opts: [
              { id: 'pos', label: '양의 상관관계', code: 'correlation-sign-miss' },
              { id: 'neg', label: '음의 상관관계', ok: true },
              { id: 'none', label: '상관없음', code: 'correlation-sign-miss' }
            ],
            note: 'x가 커지면 y는 작아지는 모양이에요.',
            steps: '오른쪽 아래로 향함  →  음의 상관관계'
          }
        },
        {
          id: 111, q: '점들이 방향 없이 흩어져 있을 때의 상관관계는?',
          draw: { kind: 'scatter', trend: 'none', label: '상관없음' },
          step: {
            type: 'corr', code: 'correlation-sign-miss',
            ask: '점 구름을 보고 <b>상관 판정 도장</b>을 찍으세요',
            scatter: 'none', answer: 'none',
            opts: [
              { id: 'pos', label: '양의 상관관계', code: 'correlation-sign-miss' },
              { id: 'neg', label: '음의 상관관계', code: 'correlation-sign-miss' },
              { id: 'none', label: '상관없음', ok: true }
            ],
            note: '점들이 흩어져 있어 방향이 없어요.',
            steps: '방향이 없음  →  상관없음'
          }
        }
      ]
    },

    /* ============================================================ ⑤ 쉬움 */
    {
      minutes: '3분',
      concept: '표준편차가 클수록 더 흩어짐. 상자 안 선은 중앙값.',
      text: '마지막은 <b>팩트체크 심사</b> — 보고서 두 장이 차례로 내려옵니다. 두 반의 흩어짐을 비교하고, 상자그림의 세로선이 무엇을 뜻하는지 확인해 보고서를 통과시키세요.',
      tip: '두 집단의 평균이 같아도 표준편차가 크면 더 흩어져 있어요.',
      recap: '표준편차가 크면 더 흩어짐, 상자 안 선은 중앙값.',
      rounds: [
        {
          id: 112, q: 'A반 평균 70·표준편차 2, B반 평균 70·표준편차 8일 때 더 흩어진 반은?',
          draw: { kind: 'dot', groups: [{ name: 'A반', mean: 70, sd: 2 }, { name: 'B반', mean: 70, sd: 8 }], label: 'B반이 더 흩어짐' },
          step: {
            type: 'compare', code: 'sd-compare-miss',
            ask: '두 반의 점 구름을 보고 <b>더 흩어진 반</b>을 고르세요',
            groups: [
              { name: 'A반', mean: 70, sd: 2, data: [67, 68, 69, 69, 71, 71, 72, 73] },
              { name: 'B반', mean: 70, sd: 8, data: [59, 61, 64, 66, 74, 76, 79, 81] }
            ],
            axis: [55, 85], answer: 1,
            note: '표준편차가 클수록 자료가 흩어져 있어요.',
            steps: '표준편차 2 < 8  →  B반이 더 흩어짐'
          }
        },
        {
          id: 113, q: '상자그림에서 상자 안의 세로선은?',
          draw: { kind: 'box', five: { min: 2, q1: 4, med: 6, q3: 8, max: 10 }, label: '상자그림 · 중앙값' },
          step: {
            type: 'pick', code: 'median-box-miss',
            ask: '상자 안의 <b>세로선</b>이 무엇을 뜻하는지 고르세요',
            plot: { kind: 'box', five: { min: 2, q1: 4, med: 6, q3: 8, max: 10 }, axis: [0, 12], highlight: 'innerLine', hideLabels: false },
            opts: [
              { label: '평균', code: 'median-box-miss' },
              { label: '중앙값', ok: true }
            ],
            note: '상자그림이 보여 주는 것은 중앙값이에요.',
            steps: '상자 안의 세로선 = 중앙값'
          }
        }
      ]
    }
  ];

  function makeEasy(st, i) {
    var e = EASY[i];
    var out = {};
    Object.keys(st).forEach(function (k) { out[k] = st[k]; });
    if (e) {
      ['rounds', 'minutes', 'tip', 'guide', 'text', 'concept', 'recap'].forEach(function (k) {
        if (e[k] !== undefined) out[k] = e[k];
      });
    }
    out.easyOf = i;
    return out;
  }

  var STAGES_EASY = STAGES.map(makeEasy);
  function stagesFor(lv) { return lv === 1 ? STAGES_EASY : STAGES; }
  function tierInfo(lv) { return LEVELS[lv === 1 ? 0 : 1]; }

  var TOTAL = 0;
  STAGES.forEach(function (st) { TOTAL += st.rounds.length; });
  var TOTAL_EASY = 0;
  STAGES_EASY.forEach(function (st) { TOTAL_EASY += st.rounds.length; });

  /* ------------------------------------------------------------- 표기 도구 */
  function fmtNum(v) {
    if (typeof v === 'string') return v;
    var r = Math.round(v * 100) / 100;
    return String(r);
  }
  function neg(v) { return (v < 0 ? '−' + Math.abs(v) : String(v)); }
  /* 숫자 뒤 조사 — 마지막 자리 수의 읽기(영·일·삼·육·칠·팔에 받침)로 고른다. 6과 7, 8이에요 처럼 */
  function numJosa(v, withB, noB) {
    var s = String(Math.round(v * 100) / 100);
    return /[013678]/.test(s.charAt(s.length - 1)) ? withB : noB;
  }

  /* --------------------------------------------------------------- 생성기 */
  function rint(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  var DEV_PATTERNS = [
    { dv: [-2, -1, 0, 1, 2], v: 2, sd: '√2' },
    { dv: [-3, -1, 1, 3], v: 5, sd: '√5' },
    { dv: [-2, -2, 2, 2], v: 4, sd: '2' },
    { dv: [-1, -1, 1, 1], v: 1, sd: '1' },
    { dv: [-3, -3, 3, 3], v: 9, sd: '3' }
  ];

  function genBalance() {
    var d = Math.random() < 0.6 ? 1 : 2;
    var m = rint(4, 9);
    while (m - 2 * d < 1 || m + 2 * d > 12) m = rint(4, 9);
    var data = [m - 2 * d, m - d, m, m + d, m + 2 * d];
    var start = m + (Math.random() < 0.5 ? -1 : 1) * (Math.random() < 0.5 ? 1 : 2);
    start = Math.max(1, Math.min(data[4] + 1, start));
    if (start === m) start = m + 1;
    return {
      q: data.join(', ') + '의 평균은?', draw: null,
      step: {
        type: 'balance', code: 'mean-miss',
        ask: '<b>평균선</b>을 움직여 편차의 합이 <b>0</b>이 되는 곳을 찾으세요',
        data: data, answer: m, axis: [0, data[4] + 2], start: start, unit: 1,
        note: CODES['mean-miss'].note,
        steps: '(' + data.join('+') + ') ÷ ' + data.length + ' = ' + (m * data.length) + ' ÷ ' + data.length + ' = ' + m
      }
    };
  }

  /* 편차의 합이 0이 되는 다섯 수 — 서로 다른 값(중복 없음)으로만 만든다.
     예전처럼 무작위로 배수를 키우면 같은 값이 겹치거나 범위를 벗어나 평균 문항으로 되돌아가는 일이 잦았다. */
  var DEVSUM_PATTERNS = [
    [-2, -1, 0, 1, 2],
    [-3, -1, 0, 1, 3],
    [-3, -2, 0, 2, 3],
    [-4, -1, 0, 2, 3],
    [-4, -2, 0, 1, 5]
  ];
  function genDevsum() {
    var pat = DEVSUM_PATTERNS[rint(0, DEVSUM_PATTERNS.length - 1)];
    var span = Math.max.apply(null, pat.map(function (d) { return Math.abs(d); }));
    var m = rint(1 + span, 12 - span);
    var data = pat.map(function (d) { return m + d; }).sort(function (a, b) { return a - b; });
    var start = (Math.random() < 0.5 ? -1 : 1) * rint(2, 6);
    var stepTxt = data.map(function (v) {
      var d = v - m;
      if (d === 0) return '0';
      return (d < 0 ? '− ' + Math.abs(d) : '+ ' + d);
    }).join(' ');
    return {
      q: '위 자료에서 편차의 합은?', draw: null,
      step: {
        type: 'devsum', code: 'deviation-sum-miss',
        ask: '자료 점을 탭해 <b>편차 막대</b>를 모두 만들고, <b>편차의 합</b>을 맞히세요',
        data: data, mean: m, answer: 0, gauge: [-10, 10], start: start, unit: 1,
        note: '평균보다 큰 만큼과 작은 만큼이 서로 상쇄돼요.',
        steps: '편차의 합 = ' + stepTxt + ' = 0'
      }
    };
  }

  function genTower(target) {
    var pat = DEV_PATTERNS[rint(0, DEV_PATTERNS.length - 1)];
    if (!target) target = Math.random() < 0.55 ? 'variance' : 'sd';
    if (target === 'sd' && pat.v === 1) pat = DEV_PATTERNS[0];
    var m = rint(5, 9);
    var data = pat.dv.map(function (d) { return m + d; });
    var isVar = target === 'variance';
    return {
      q: data.join(', ') + (isVar ? '의 분산은?' : '의 표준편차는?'), draw: null,
      step: {
        type: 'tower', code: isVar ? 'variance-divide-miss' : 'sd-sqrt-miss',
        ask: '편차 막대를 탭해 <b>제곱 탑</b>을 쌓고 <b>÷ ' + data.length + '</b>' + (isVar ? '로 나눈 뒤 확정하세요' : ', 그다음 <b>√</b>를 눌러 표준편차를 만드세요'),
        data: data, mean: m, target: target, div: data.length,
        answer: isVar ? String(pat.v) : pat.sd,
        answerVal: isVar ? pat.v : Math.sqrt(pat.v),
        axis: [0, data[data.length - 1] + 3],
        note: isVar ? CODES['variance-divide-miss'].note : CODES['sd-sqrt-miss'].note,
        steps: isVar
          ? '편차 제곱의 합 ' + (pat.v * data.length) + '  →  ÷ ' + data.length + ' = ' + pat.v
          : '분산 ' + pat.v + '  →  √' + pat.v + ' = ' + pat.sd
      }
    };
  }

  function genZero() {
    var m = rint(2, 9);
    var data = [m, m, m, m, m];
    return {
      q: data.join(', ') + '의 표준편차는?', draw: null,
      step: {
        type: 'pick', code: 'variance-zero-miss',
        ask: '표준편차 카드를 고르세요',
        plot: { kind: 'strip', data: data, mean: m, axis: [0, 10], title: data.join(', ') + '의 관측값' },
        opts: [
          { label: '0', ok: true },
          { label: String(m), code: 'variance-zero-miss' },
          { label: '√' + m, code: 'variance-zero-miss' }
        ],
        note: '편차가 모두 0이라 흩어짐이 없어요.',
        steps: '편차 0, 0, 0, 0, 0  →  분산 0  →  표준편차 0'
      }
    };
  }

  function arithData(a, n, d) {
    var out = [];
    for (var i = 0; i < n; i++) out.push(a + i * d);
    return out;
  }

  function genFive() {
    var a = rint(1, 4);
    var data = arithData(a, 8, 1);
    var five = { min: a, q1: a + 1.5, med: a + 3.5, q3: a + 5.5, max: a + 7 };
    var decoy = a + 3;
    var cards = shuffle([five.min, five.q1, five.med, five.q3, five.max, decoy]);
    return {
      q: data.join(', ') + '의 중앙값은?',
      draw: { kind: 'box', five: five, label: a + '~' + (a + 7) + ' 상자그림' },
      step: {
        type: 'five', code: 'median-miss',
        ask: '다섯 수 카드를 자리에 꽂아 <b>상자그림</b>을 완성하세요',
        data: data, five: five, cards: cards, axis: [0, a + 8],
        note: '짝수 개면 가운데 두 수의 <b>평균</b>이 중앙값이에요.',
        steps: '가운데 두 수 ' + (a + 3) + numJosa(a + 3, '과', '와') + ' ' + (a + 4) + '  →  (' + (a + 3) + '+' + (a + 4) + ') ÷ 2 = ' + (a + 3.5)
      }
    };
  }

  function genIqr() {
    var d = Math.random() < 0.5 ? 1 : 2;
    var a = d === 1 ? rint(1, 3) : rint(1, 2);
    var data = arithData(a, 8, d);
    var five = { min: a, q1: a + 1.5 * d, med: a + 3.5 * d, q3: a + 5.5 * d, max: a + 7 * d };
    return {
      q: data.join(', ') + '의 사분위범위는?',
      draw: { kind: 'box', five: five, label: '사분위범위 ' + (4 * d) },
      step: {
        type: 'iqr', code: 'iqr-miss',
        ask: '<b>사분위범위 자</b>의 양 끝을 옮겨 <b>Q1에서 Q3까지</b>로 맞히세요',
        data: data, five: five, axis: [0, a + 7 * d + 1], answer: 4 * d,
        note: '사분위범위는 Q3에서 Q1을 뺀 값이에요.',
        steps: 'Q3 ' + five.q3 + ' − Q1 ' + five.q1 + ' = ' + (4 * d)
      }
    };
  }

  function genCorr() {
    var r = Math.random();
    var trend = r < 0.42 ? 'up' : (r < 0.78 ? 'down' : 'none');
    var qs = {
      up: '산점도가 오른쪽 위로 향할 때의 상관관계는?',
      down: '산점도가 오른쪽 아래로 향할 때의 상관관계는?',
      none: '점들이 방향 없이 흩어져 있을 때의 상관관계는?'
    };
    var ans = trend === 'up' ? 'pos' : (trend === 'down' ? 'neg' : 'none');
    var notes = {
      up: 'x가 커지면 y도 커지는 모양이에요.',
      down: 'x가 커지면 y는 작아지는 모양이에요.',
      none: '점들이 흩어져 있어 방향이 없어요.'
    };
    return {
      q: qs[trend], draw: { kind: 'scatter', trend: trend, label: CORR_LABEL[ans] },
      step: {
        type: 'corr', code: 'correlation-sign-miss',
        ask: '점 구름을 보고 <b>상관 판정 도장</b>을 찍으세요',
        scatter: trend, answer: ans,
        opts: [
          { id: 'pos', label: '양의 상관관계', ok: ans === 'pos' },
          { id: 'neg', label: '음의 상관관계', ok: ans === 'neg' },
          { id: 'none', label: '상관없음', ok: ans === 'none' }
        ],
        note: notes[trend],
        steps: CORR_LABEL[ans]
      }
    };
  }

  /* 보고서 문장 — trend는 문제 그림에 띄우는 점 구름. 문장이 말하는 산점도와 같은 방향이어야 한다
     (예: '오른쪽 아래로 향하면 음의 상관관계다'라는 참 문장에는 아래로 향하는 점 구름).
     오개념 코드는 문장에 맞춘다 — 인과 관련 문장을 틀리면 causation-miss,
     상관 방향을 말하는 참 문장을 '거짓'으로 판정하면 correlation-sign-miss(방향 오개념)로 진단한다. */
  var CLAIMS = [
    { claim: '상관관계가 있으면 원인과 결과도 있다', ans: 'false', trend: 'up', code: 'causation-miss', note: '상관관계는 함께 변한다는 것뿐, 인과관계는 아니에요.' },
    { claim: '상관관계가 있으면 한쪽이 다른 쪽의 원인이다', ans: 'false', trend: 'up', code: 'causation-miss', note: '함께 변한다고 원인이 되는 것은 아니에요.' },
    { claim: '키가 클수록 몸무게가 크게 나타나는 것은 양의 상관관계다', ans: 'true', trend: 'up', code: 'correlation-sign-miss', note: '두 변수가 함께 커지면 양의 상관관계예요.' },
    { claim: '산점도에서 점들이 오른쪽 아래로 향하면 음의 상관관계다', ans: 'true', trend: 'down', code: 'correlation-sign-miss', note: 'x가 커질수록 y가 작아지면 음의 상관관계예요.' }
  ];
  function genVerdict() {
    var c = CLAIMS[rint(0, CLAIMS.length - 1)];
    var ans = c.ans;
    return {
      q: '\"' + c.claim + '\" — 참일까, 거짓일까?',
      draw: { kind: 'scatter', trend: c.trend, label: ans === 'true' ? '참 보고서' : '위조 적발' },
      step: {
        type: 'verdict', code: c.code || 'causation-miss',
        ask: '보고서 문장이 사실인지 위조인지 <b>도장</b>을 찍으세요',
        claim: '\"' + c.claim + '\"', scatter: c.trend, answer: ans,
        opts: [
          { id: 'true', label: '참 · 승인', ok: ans === 'true' },
          { id: 'false', label: '거짓 · 적발', ok: ans === 'false' }
        ],
        note: c.note,
        steps: ans === 'true' ? '사실  →  참' : '위조  →  거짓'
      }
    };
  }

  /* 점 띠에 그리는 편차 패턴 — 문제에 적은 표준편차와 실제로 맞도록(반올림 오차 0.1 이내)
     편차가 대칭(±a±b±c±d)이라 합 0, 제곱합 ÷ 8 = sd². */
  var SPREAD_BY_SD = {
    2: [-3, -2, -1, -1, 1, 1, 2, 3],          /* 제곱합 30 ÷ 8 = 3.75 → 1.94 */
    3: [-5, -3, -1, 0, 0, 1, 3, 5],            /* 70 ÷ 8 = 8.75 → 2.96 */
    4: [-6, -4, -3, -1, 1, 3, 4, 6],           /* 124 ÷ 8 = 15.5 → 3.94 */
    8: [-11, -9, -6, -4, 4, 6, 9, 11],         /* 508 ÷ 8 = 63.5 → 7.97 */
    9: [-12, -10, -8, -4, 4, 8, 10, 12]        /* 648 ÷ 8 = 81 → 9 */
  };
  var SMALL_SDS = [2, 3, 4], BIG_SDS = [8, 9];
  function genCompare() {
    var m = rint(60, 76);
    var sdS = SMALL_SDS[rint(0, SMALL_SDS.length - 1)], sdB = BIG_SDS[rint(0, BIG_SDS.length - 1)];
    var bigFirst = Math.random() < 0.5;
    var names = ['A반', 'B반'];
    var groups = [0, 1].map(function (i) {
      var big = (i === 0) === bigFirst;
      var sd = big ? sdB : sdS;
      return {
        name: names[i], mean: m, sd: sd,
        data: SPREAD_BY_SD[sd].map(function (d) { return m + d; })
      };
    });
    var answer = bigFirst ? 0 : 1;
    return {
      q: groups[0].name + ' 평균 ' + m + '·표준편차 ' + groups[0].sd + ', ' + groups[1].name + ' 평균 ' + m + '·표준편차 ' + groups[1].sd + '일 때 더 흩어진 반은?',
      draw: { kind: 'dot', groups: [{ name: groups[0].name, mean: m, sd: groups[0].sd }, { name: groups[1].name, mean: m, sd: groups[1].sd }], label: groups[answer].name + '이 더 흩어짐' },
      step: {
        type: 'compare', code: 'sd-compare-miss',
        ask: '두 반의 점 구름을 보고 <b>더 흩어진 반</b>을 고르세요',
        groups: groups, axis: [m - 18, m + 18], answer: answer,
        note: '표준편차가 클수록 자료가 흩어져 있어요.',
        steps: '표준편차 ' + Math.min(groups[0].sd, groups[1].sd) + ' < ' + Math.max(groups[0].sd, groups[1].sd) + '  →  ' + groups[answer].name + '이 더 흩어짐'
      }
    };
  }

  function genPickEdge() {
    var w = rint(1, 2);
    var a = rint(1, 3);
    var five = { min: a, q1: a + w, med: a + 2 * w, q3: a + 3 * w, max: a + 4 * w };
    return {
      q: '상자그림에서 상자의 왼쪽 끝은?',
      draw: { kind: 'box', five: five, label: '상자그림 · Q1' },
      step: {
        type: 'pick', code: 'box-edge-miss',
        ask: '상자의 <b>왼쪽 끝</b>이 무엇을 뜻하는지 고르세요',
        plot: { kind: 'box', five: five, axis: [0, a + 4 * w + 2], highlight: 'boxLeft', hideLabels: false },
        opts: [
          { label: '최솟값', code: 'box-edge-miss' },
          { label: '제1사분위수', ok: true },
          { label: '제3사분위수', code: 'box-edge-miss' }
        ],
        note: '상자는 Q1부터 Q3까지, 수염이 최솟값·최댓값이에요.',
        steps: '상자 왼쪽 끝 = Q1(제1사분위수)'
      }
    };
  }

  function genPickLine() {
    var w = rint(1, 2);
    var a = rint(1, 3);
    var five = { min: a, q1: a + w, med: a + 2 * w, q3: a + 3 * w, max: a + 4 * w };
    return {
      q: '상자그림에서 상자 안의 세로선은?',
      draw: { kind: 'box', five: five, label: '상자그림 · 중앙값' },
      step: {
        type: 'pick', code: 'median-box-miss',
        ask: '상자 안의 <b>세로선</b>이 무엇을 뜻하는지 고르세요',
        plot: { kind: 'box', five: five, axis: [0, a + 4 * w + 2], highlight: 'innerLine', hideLabels: false },
        opts: [
          { label: '평균', code: 'median-box-miss' },
          { label: '중앙값', ok: true }
        ],
        note: '상자그림이 보여 주는 것은 중앙값이에요.',
        steps: '상자 안의 세로선 = 중앙값'
      }
    };
  }

  /* 무한 모드 — 수치만 바꾼 생성기. 레벨이 오를수록 개념이 늘어난다 */
  /* ---- 1단계(쉬움) 생성 풀 — 작은 수 평균·편차, 편차 ±1·±2 제곱 패턴, 단순 상관 구분만 ---- */
  function genBalanceEasy() {
    var m = rint(3, 8);
    var data = [m - 2, m - 1, m, m + 1, m + 2];
    var start = m + (Math.random() < 0.5 ? -1 : 1);
    return {
      q: data.join(', ') + '의 평균은?', draw: null,
      step: {
        type: 'balance', code: 'mean-miss',
        ask: '<b>평균선</b>을 움직여 편차의 합이 <b>0</b>이 되는 곳을 찾으세요',
        data: data, answer: m, axis: [0, data[4] + 2], start: start, unit: 1,
        note: CODES['mean-miss'].note,
        steps: '(' + data.join('+') + ') ÷ ' + data.length + ' = ' + (m * data.length) + ' ÷ ' + data.length + ' = ' + m
      }
    };
  }

  function genDevsumEasy() {
    var m = rint(3, 8);
    var data = [m - 2, m - 1, m, m + 1, m + 2];
    return {
      q: '위 자료에서 편차의 합은?', draw: null,
      step: {
        type: 'devsum', code: 'deviation-sum-miss',
        ask: '자료 점을 탭해 <b>편차 막대</b>를 모두 만들고, <b>편차의 합</b>을 맞히세요',
        data: data, mean: m, answer: 0, gauge: [-10, 10], start: Math.random() < 0.5 ? 4 : -4, unit: 1,
        note: '평균보다 큰 만큼과 작은 만큼이 서로 상쇄돼요.',
        steps: '편차의 합 = 0'
      }
    };
  }

  var EASY_DEV_PATTERNS = [
    { dv: [-1, -1, 1, 1], v: 1, sd: '1' },
    { dv: [-2, -2, 2, 2], v: 4, sd: '2' }
  ];
  function genTowerEasy(target) {
    var pat = EASY_DEV_PATTERNS[rint(0, EASY_DEV_PATTERNS.length - 1)];
    if (!target) target = Math.random() < 0.55 ? 'variance' : 'sd';
    var m = rint(4, 8);
    var data = pat.dv.map(function (d) { return m + d; });
    var isVar = target === 'variance';
    return {
      q: data.join(', ') + (isVar ? '의 분산은?' : '의 표준편차는?'), draw: null,
      step: {
        type: 'tower', code: isVar ? 'variance-divide-miss' : 'sd-sqrt-miss',
        ask: '편차 막대를 탭해 <b>제곱 탑</b>을 쌓고 <b>÷ ' + data.length + '</b>' + (isVar ? '로 나눈 뒤 확정하세요' : ', 그다음 <b>√</b>를 눌러 표준편차를 만드세요'),
        data: data, mean: m, target: target, div: data.length,
        answer: isVar ? String(pat.v) : pat.sd,
        answerVal: isVar ? pat.v : Math.sqrt(pat.v),
        axis: [0, data[data.length - 1] + 3],
        note: isVar ? CODES['variance-divide-miss'].note : CODES['sd-sqrt-miss'].note,
        steps: isVar
          ? '편차 제곱의 합 ' + (pat.v * data.length) + '  →  ÷ ' + data.length + ' = ' + pat.v
          : '분산 ' + pat.v + '  →  √' + pat.v + ' = ' + pat.sd
      }
    };
  }

  function genFiveEasy() {
    var a = rint(1, 3);
    var data = arithData(a, 6, 1);
    var five = { min: a, q1: a + 1, med: a + 2.5, q3: a + 4, max: a + 5 };
    var cards = shuffle([five.min, five.q1, five.med, five.q3, five.max, a + 2]);
    return {
      q: data.join(', ') + '의 중앙값은?',
      draw: { kind: 'box', five: five, label: a + '~' + (a + 5) + ' 상자그림' },
      step: {
        type: 'five', code: 'median-miss',
        ask: '다섯 수 카드를 자리에 꽂아 <b>상자그림</b>을 완성하세요',
        data: data, five: five, cards: cards, axis: [0, a + 7],
        note: '짝수 개면 가운데 두 수의 <b>평균</b>이 중앙값이에요.',
        steps: '가운데 두 수 ' + (a + 2) + numJosa(a + 2, '과', '와') + ' ' + (a + 3) + '  →  (' + (a + 2) + '+' + (a + 3) + ') ÷ 2 = ' + (a + 2.5)
      }
    };
  }

  function genIqrEasy() {
    var a = rint(1, 3);
    var data = arithData(a, 6, 1);
    var five = { min: a, q1: a + 1, med: a + 2.5, q3: a + 4, max: a + 5 };
    return {
      q: data.join(', ') + '의 사분위범위는?',
      draw: { kind: 'box', five: five, label: '사분위범위 3' },
      step: {
        type: 'iqr', code: 'iqr-miss',
        ask: '<b>사분위범위 자</b>의 양 끝을 옮겨 <b>Q1에서 Q3까지</b>로 맞히세요',
        data: data, five: five, axis: [0, a + 7], answer: 3,
        note: '사분위범위는 Q3에서 Q1을 뺀 값이에요.',
        steps: 'Q3 ' + (a + 4) + ' − Q1 ' + (a + 1) + ' = 3'
      }
    };
  }

  function genEasyRound(level) {
    var r = Math.random();
    if (level <= 0) {
      if (r < 0.26) return genBalanceEasy();
      if (r < 0.44) return genTowerEasy('variance');
      if (r < 0.62) return genCorr();
      if (r < 0.74) return genZero();
      if (r < 0.86) return genCompare();
      return genDevsumEasy();
    }
    if (level === 1) {
      if (r < 0.14) return genBalanceEasy();
      if (r < 0.3) return genTowerEasy('variance');
      if (r < 0.46) return genTowerEasy('sd');
      if (r < 0.6) return genCorr();
      if (r < 0.72) return genCompare();
      if (r < 0.86) return genPickEdge();
      return genFiveEasy();
    }
    if (r < 0.12) return genTowerEasy('variance');
    if (r < 0.24) return genTowerEasy('sd');
    if (r < 0.38) return genFiveEasy();
    if (r < 0.5) return genIqrEasy();
    if (r < 0.62) return genCorr();
    if (r < 0.74) return genCompare();
    if (r < 0.84) return genPickLine();
    if (r < 0.92) return genDevsumEasy();
    return genBalanceEasy();
  }

  function genRound(level, easy) {
    if (easy) return genEasyRound(level);
    var r = Math.random();
    if (level <= 0) {
      if (r < 0.34) return genBalance();
      if (r < 0.58) return genTower('variance');
      if (r < 0.72) return genCorr();
      if (r < 0.86) return genZero();
      return genCompare();
    }
    if (level === 1) {
      if (r < 0.2) return genBalance();
      if (r < 0.4) return genTower('variance');
      if (r < 0.56) return genTower('sd');
      if (r < 0.7) return genCorr();
      if (r < 0.82) return genCompare();
      if (r < 0.92) return genPickEdge();
      return genVerdict();
    }
    if (r < 0.14) return genTower('variance');
    if (r < 0.28) return genTower('sd');
    if (r < 0.44) return genFive();
    if (r < 0.58) return genIqr();
    if (r < 0.7) return genCorr();
    if (r < 0.8) return genCompare();
    if (r < 0.88) return genPickLine();
    if (r < 0.94) return genDevsum();
    return genVerdict();
  }

  /* 챌린지 — 이 단원 함정만 5라운드 */
  var TRAP_POOL = [
    function () {
      return {
        q: '0, 2, 4, 6, 8의 평균은?', draw: null,
        step: {
          type: 'balance', code: 'mean-miss',
          ask: '<b>평균선</b>을 움직여 편차의 합이 <b>0</b>이 되는 곳을 찾으세요',
          data: [0, 2, 4, 6, 8], answer: 4, axis: [0, 10], start: 5, unit: 1,
          note: '합 20을 자료 수 5로 나눠요.',
          steps: '(0+2+4+6+8) ÷ 5 = 20 ÷ 5 = 4'
        }
      };
    },
    function () {
      return {
        q: '4, 6, 8, 10의 분산은?', draw: null,
        step: {
          type: 'tower', code: 'variance-divide-miss',
          ask: '편차 막대를 탭해 <b>제곱 탑</b>을 쌓고 <b>÷ 4</b>로 나눈 뒤 확정하세요',
          data: [4, 6, 8, 10], mean: 7, target: 'variance', div: 4,
          answer: '5', answerVal: 5, axis: [0, 14],
          note: '편차 제곱의 합 20을 자료 수 4로 나눠요.',
          steps: '(−3)²+(−1)²+1²+3² = 20  →  20 ÷ 4 = 5'
        }
      };
    },
    function () {
      return {
        q: '1, 2, 3, 4, 5, 6, 7, 8의 중앙값은?',
        draw: { kind: 'box', five: { min: 1, q1: 2.5, med: 4.5, q3: 6.5, max: 8 }, label: '1~8 상자그림' },
        step: {
          type: 'five', code: 'median-miss',
          ask: '다섯 수 카드를 자리에 꽂아 <b>상자그림</b>을 완성하세요',
          data: [1, 2, 3, 4, 5, 6, 7, 8],
          five: { min: 1, q1: 2.5, med: 4.5, q3: 6.5, max: 8 },
          cards: [4, 1, 6.5, 2.5, 8, 4.5], axis: [0, 9],
          note: '짝수 개면 가운데 두 수의 <b>평균</b>이 중앙값이에요.',
          steps: '가운데 두 수 4와 5  →  (4+5) ÷ 2 = 4.5'
        }
      };
    },
    function () {
      return {
        q: '산점도가 오른쪽 아래로 향할 때의 상관관계는?',
        draw: { kind: 'scatter', trend: 'down', label: '음의 상관관계' },
        step: {
          type: 'corr', code: 'correlation-sign-miss',
          ask: '점 구름을 보고 <b>상관 판정 도장</b>을 찍으세요',
          scatter: 'down', answer: 'neg',
          opts: [
            { id: 'pos', label: '양의 상관관계', code: 'correlation-sign-miss' },
            { id: 'neg', label: '음의 상관관계', ok: true },
            { id: 'none', label: '상관없음', code: 'correlation-sign-miss' }
          ],
          note: 'x가 커지면 y는 작아지는 모양이에요.',
          steps: '오른쪽 아래로 향함  →  음의 상관관계'
        }
      };
    },
    function () {
      return {
        q: '"상관관계가 있으면 원인과 결과도 있다" — 참일까, 거짓일까?',
        draw: { kind: 'scatter', trend: 'up', label: '상관 ≠ 인과' },
        step: {
          type: 'verdict', code: 'causation-miss',
          ask: '보고서 문장이 사실인지 위조인지 <b>도장</b>을 찍으세요',
          claim: '"상관관계가 있으면 원인과 결과도 있다"',
          scatter: 'up', answer: 'false',
          opts: [
            { id: 'true', label: '참 · 승인', ok: false, code: 'causation-miss' },
            { id: 'false', label: '거짓 · 적발', ok: true }
          ],
          note: '상관관계는 함께 변한다는 것뿐, 인과관계는 아니에요.',
          steps: '상관관계 ≠ 인과관계  →  거짓'
        }
      };
    }
  ];
  function genTrap(i) { return TRAP_POOL[i % TRAP_POOL.length](); }

  /* 챌린지 1단계(쉬움) — 함정 응용(상관≠인과 보고서) 없이 개념 확인 5라운드 */
  var TRAP_POOL_EASY = [
    function () {
      return {
        q: '0, 2, 4, 6, 8의 평균은?', draw: null,
        step: {
          type: 'balance', code: 'mean-miss',
          ask: '<b>평균선</b>을 움직여 편차의 합이 <b>0</b>이 되는 곳을 찾으세요',
          data: [0, 2, 4, 6, 8], answer: 4, axis: [0, 10], start: 5, unit: 1,
          note: '합 20을 자료 수 5로 나눠요.',
          steps: '(0+2+4+6+8) ÷ 5 = 20 ÷ 5 = 4'
        }
      };
    },
    function () {
      return {
        q: '2, 2, 4, 4의 분산은?', draw: null,
        step: {
          type: 'tower', code: 'variance-divide-miss',
          ask: '편차 막대를 탭해 <b>제곱 탑</b>을 쌓고 <b>÷ 4</b>로 나눈 뒤 확정하세요',
          data: [2, 2, 4, 4], mean: 3, target: 'variance', div: 4,
          answer: '1', answerVal: 1, axis: [0, 10],
          note: '편차 −1, −1, 1, 1의 제곱 합 4를 자료 수 4로 나눠요.',
          steps: '(−1)²+(−1)²+1²+1² = 4  →  4 ÷ 4 = 1'
        }
      };
    },
    function () {
      return {
        q: '2, 3, 4, 5, 6, 7의 중앙값은?',
        draw: { kind: 'box', five: { min: 2, q1: 3, med: 4.5, q3: 6, max: 7 }, label: '2~7 상자그림' },
        step: {
          type: 'five', code: 'median-miss',
          ask: '다섯 수 카드를 자리에 꽂아 <b>상자그림</b>을 완성하세요',
          data: [2, 3, 4, 5, 6, 7],
          five: { min: 2, q1: 3, med: 4.5, q3: 6, max: 7 },
          cards: [2, 3, 4.5, 6, 7, 4], axis: [0, 9],
          note: '짝수 개면 가운데 두 수의 <b>평균</b>이 중앙값이에요.',
          steps: '가운데 두 수 4와 5  →  (4+5) ÷ 2 = 4.5'
        }
      };
    },
    function () {
      return {
        q: '산점도가 오른쪽 아래로 향할 때의 상관관계는?',
        draw: { kind: 'scatter', trend: 'down', label: '음의 상관관계' },
        step: {
          type: 'corr', code: 'correlation-sign-miss',
          ask: '점 구름을 보고 <b>상관 판정 도장</b>을 찍으세요',
          scatter: 'down', answer: 'neg',
          opts: [
            { id: 'pos', label: '양의 상관관계', code: 'correlation-sign-miss' },
            { id: 'neg', label: '음의 상관관계', ok: true },
            { id: 'none', label: '상관없음', code: 'correlation-sign-miss' }
          ],
          note: 'x가 커지면 y는 작아지는 모양이에요.',
          steps: '오른쪽 아래로 향함  →  음의 상관관계'
        }
      };
    },
    function () {
      return {
        q: '상자그림에서 상자 안의 세로선은?',
        draw: { kind: 'box', five: { min: 1, q1: 2, med: 3, q3: 4, max: 5 }, label: '상자그림 · 중앙값' },
        step: {
          type: 'pick', code: 'median-box-miss',
          ask: '상자 안의 <b>세로선</b>이 무엇을 뜻하는지 고르세요',
          plot: { kind: 'box', five: { min: 1, q1: 2, med: 3, q3: 4, max: 5 }, axis: [0, 7], highlight: 'innerLine', hideLabels: false },
          opts: [
            { label: '평균', code: 'median-box-miss' },
            { label: '중앙값', ok: true }
          ],
          note: '상자그림이 보여 주는 것은 중앙값이에요.',
          steps: '상자 안의 세로선 = 중앙값'
        }
      };
    }
  ];
  function genTrapEasy(i) { return TRAP_POOL_EASY[i % TRAP_POOL_EASY.length](); }

  /* 60초 타임어택 — ①~④(보스 제외 11문항)를 무작위 순서로 */
  function timeAttackPool(easy) {
    var src = easy ? STAGES_EASY : STAGES;
    var pool = [];
    for (var i = 0; i < 4; i++) {
      src[i].rounds.forEach(function (r) { pool.push(r); });
    }
    return shuffle(pool);
  }

  global.StatData = {
    GAME: GAME, CODES: CODES, STAGES: STAGES, TOTAL: TOTAL, SCATTERS: SCATTERS,
    CORR_LABEL: CORR_LABEL, fmtNum: fmtNum, neg: neg,
    STAGES_EASY: STAGES_EASY, TOTAL_EASY: TOTAL_EASY, stagesFor: stagesFor, tierInfo: tierInfo, tiers: LEVELS,
    genRound: genRound, genTrap: function (i, easy) { return easy ? genTrapEasy(i) : genTrap(i); },
    timeAttackPool: timeAttackPool
  };
})(window);
