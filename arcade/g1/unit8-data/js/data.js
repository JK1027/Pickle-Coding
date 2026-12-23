/* ==========================================================================
   arcade/unit8-data/js/data.js — 「데이터 팩트체크 · 통계 관제소」 자료
   중1 수학 8단원 · 자료의 정리와 해석
   · 스테이지 5개, 오개념 코드, 카드(표·막대·줄기와 잎·비교) 문제
   · 무한·타임어택 모드용 문제 생성기
   ========================================================================== */
(function (global) {
  'use strict';

  var CODES = {
    'stem-leaf-swap': { label: '줄기와 잎 자리·순서 오류', note: '잎은 일의 자리 한 자리, 줄기는 앞자리예요. 34는 3줄기 4잎이고, 잎은 작은 수부터 늘어놓아요.' },
    'stem-max': { label: '가장 큰 원자료 찾기 오류', note: '줄기와 잎을 합쳐 수로 읽어요. 3줄기 6잎은 36이고, 가장 큰 원자료는 맨 아래 줄기에서 찾습니다.' },
    'stem-count': { label: '원자료 개수 헷갈림', note: '원자료의 개수는 잎의 개수를 모두 더한 값이에요. 줄기 수가 아닙니다.' },
    'class-count': { label: '계급의 개수 세기 오류', note: '계급의 개수는 표의 계급 줄 수예요. 10~20 · 20~30 · 30~40이면 3개입니다.' },
    'freq-sum': { label: '도수 합에서 빈칸 계산 오류', note: '빈칸의 도수 = 합계 − (다른 계급의 도수)예요. 12 − 4 − 3 = 5명입니다.' },
    'boundary-eq': { label: '계급 경계값을 앞 계급에 넣음', note: "20은 '20 이상' 계급에 들어가요. 경계값은 아래 계급의 시작입니다." },
    'class-misplace': { label: '계급 구간을 잘못 봄', note: '계급은 (시작 이상 ~ 끝 미만)이에요. 숫자가 어느 구간에 있는지 다시 보세요.' },
    'class-value': { label: '계급값 계산 오류', note: '계급값은 (계급의 양 끝값의 합) ÷ 2예요. 30~40의 계급값은 35입니다.' },
    'class-size': { label: '계급의 크기 혼동', note: '계급의 크기는 한 계급의 너비예요. 10~20이면 10입니다.' },
    'max-class': { label: '도수가 가장 큰 계급 오독', note: '막대의 높이가 도수예요. 가장 높은 막대의 계급을 고르세요.' },
    'polygon-close': { label: '도수분포다각형 끝을 닫지 않음', note: '도수분포다각형은 양 끝 계급의 도수를 0으로 두고 닫아요.' },
    'area-sum': { label: '히스토그램 넓이의 합 오해', note: '넓이의 합 = (계급의 크기) × (도수의 합)이에요. 도수를 그대로 쓰면 안 됩니다.' },
    'rel-wrong': { label: '상대도수 계산 오류', note: '상대도수 = 그 계급의 도수 ÷ 총도수예요. 도수를 총도수로 나눠야 합니다.' },
    'relative-sum-100': { label: '상대도수의 합을 100으로 봄', note: '상대도수의 합은 1이에요. 100은 백분율로 바꿨을 때입니다.' },
    'count-vs-rate': { label: '도수와 비율 혼동', note: '도수는 사람 수, 상대도수는 전체에 대한 비율이에요. 총도수가 다르면 비율로 비교합니다.' },
    'axis-clip': { label: '세로축 0점이 잘린 그래프를 승인', note: '세로축이 0에서 시작하지 않으면 차이가 과장돼 보여요. 축을 0까지 복원해야 합니다.' },
    'wrong-spot': { label: '정상 값을 위조로 지목', note: '위조된 곳이 아닌 값을 골랐어요. 수치를 하나씩 다시 계산해 보세요.' },
    'file-timeout': { label: '자료를 계급에 넣지 못함', note: '자료가 바닥에 닿기 전에 계급 칸을 눌러 넣어야 해요.' },
    'timeout': { label: '시간 초과', note: '제한 시간 안에 판정하지 못했어요.' }
  };

  /* ---------------------------------------------------------------- 스테이지 */
  var STAGES = [
    {
      badge: '①',
      name: '줄기와 잎 그림',
      concept: '자료를 자리값으로 나눠 세로로 정리한 그림',
      text: '뉴스룸에 원자료가 쏟아집니다. 숫자가 바닥에 닿기 전에 <b>앞자리(줄기)</b>가 맞는 칸을 눌러 넣으세요. 넣은 숫자는 <b>일의 자리(잎)</b>만 남아 그림이 됩니다.',
      tip: '17은 <b>1줄기</b>에 <b>7잎</b>으로 들어가요. 줄기는 앞자리, 잎은 일의 자리 하나!',
      guide: ['줄기 = 앞자리, 잎 = 일의 자리', '잎은 작은 수부터 늘어놓기', '원자료 개수 = 잎의 개수 합'],
      rule: '잎 = 일의 자리 한 자리',
      clock: 7.0,
      cardClock: 16,
      bins: [
        { label: '0줄기', sub: '0 ~ 9', from: 0, to: 10 },
        { label: '1줄기', sub: '10 ~ 19', from: 10, to: 20 },
        { label: '2줄기', sub: '20 ~ 29', from: 20, to: 30 },
        { label: '3줄기', sub: '30 ~ 39', from: 30, to: 40 }
      ],
      rounds: [
        {
          kind: 'file',
          prompt: '원자료가 내려옵니다 — 앞자리가 맞는 <b>줄기</b>를 눌러 넣으세요',
          nums: [8, 12, 15, 21, 23, 26, 31, 34, 36, 7]
        },
        {
          kind: 'card', ask: 'wrong',
          /* 원자료 7·8·12·15·21·23·26·31·34·36 (10개)에 없는 14가 1줄기 끝에 끼어들어
             순서(2·5 뒤)가 깨진 그림. 3줄기의 4(34)도 그대로 있어야 한다. */
          prompt: '위조 보고서입니다 — 잎의 <b>순서가 흐트러졌어요</b>. 잘못 놓인 잎 하나에 도장을 찍으세요',
          card: {
            type: 'leaf',
            rows: [
              { stem: '0', leaves: [7, 8] },
              { stem: '1', leaves: [2, 5, 4] },
              { stem: '2', leaves: [1, 3, 6] },
              { stem: '3', leaves: [1, 4, 6] }
            ]
          },
          /* 잎 하나하나가 탭 대상 — 다른 잎을 잘못 찍어도 바로 오답 피드백 (정답은 맨 앞 index 0) */
          spots: [{ r: 1, k: 2 }, { r: 0, k: 0 }, { r: 0, k: 1 }, { r: 1, k: 0 }, { r: 1, k: 1 },
            { r: 2, k: 0 }, { r: 2, k: 1 }, { r: 2, k: 2 }, { r: 3, k: 0 }, { r: 3, k: 1 }, { r: 3, k: 2 }],
          answer: 0,
          code: 'stem-leaf-swap'
        },
        {
          kind: 'card', ask: 'right',
          prompt: '가장 큰 원자료를 탭하세요',
          card: {
            type: 'leaf',
            rows: [
              { stem: '0', leaves: [7, 8] },
              { stem: '1', leaves: [2, 5] },
              { stem: '2', leaves: [1, 3, 6] },
              { stem: '3', leaves: [1, 4, 6] }
            ]
          },
          spots: [{ r: 3, k: 2 }, { r: 0, k: 0 }, { r: 0, k: 1 }, { r: 1, k: 0 }, { r: 1, k: 1 },
            { r: 2, k: 0 }, { r: 2, k: 1 }, { r: 2, k: 2 }, { r: 3, k: 0 }, { r: 3, k: 1 }],
          answer: 0,
          code: 'stem-max'
        },
        {
          kind: 'card', ask: 'right',
          prompt: '이 그림의 <b>원자료 개수</b>는 몇 개일까요?',
          card: {
            type: 'claim',
            lead: '잎을 모두 세어 보세요',
            leafRows: [
              { stem: '0', leaves: [7, 8] },
              { stem: '1', leaves: [2, 5] },
              { stem: '2', leaves: [1, 3, 6] },
              { stem: '3', leaves: [1, 4, 6] }
            ],
            claims: ['10개', '9개', '11개'],
            groups: []
          },
          spots: [{ c: 0 }, { c: 1 }, { c: 2 }],
          answer: 0,
          code: 'stem-count'
        }
      ]
    },

    {
      badge: '②',
      name: '도수분포표와 계급',
      concept: '계급·도수·계급값으로 표를 만든다',
      text: '학생 기록이 관제소로 들어옵니다. 숫자를 <b>계급 칸</b>에 넣어 도수분포표를 완성하세요. 경계값 <b>10, 20</b>이 함정이에요.',
      tip: '계급은 <b>10 이상 20 미만</b>처럼 적어요. 20은 <b>20 이상</b> 칸으로 갑니다.',
      guide: ['계급: 10 이상 20 미만', '계급값 = (시작+끝) ÷ 2', '경계값은 위 계급의 시작'],
      rule: '계급값 = (계급의 양 끝값 합) ÷ 2',
      clock: 6.0,
      cardClock: 15,
      bins: [
        { label: '10 이상', sub: '20 미만', from: 10, to: 20 },
        { label: '20 이상', sub: '30 미만', from: 20, to: 30 },
        { label: '30 이상', sub: '40 미만', from: 30, to: 40 },
        { label: '40 이상', sub: '50 미만', from: 40, to: 50 },
        { label: '50 이상', sub: '60 미만', from: 50, to: 60 }
      ],
      rounds: [
        {
          kind: 'file',
          prompt: '숫자를 알맞은 <b>계급 칸</b>에 넣으세요 — 경계값을 조심!',
          nums: [12, 18, 10, 27, 33, 35, 41, 48, 52, 57, 20]
        },
        {
          kind: 'card', ask: 'wrong',
          prompt: '<b>계급값</b>이 틀린 칸 하나를 찾아 도장을 찍으세요',
          card: {
            type: 'table',
            head: ['계급', '도수', '계급값'],
            /* 앞 파일 라운드에서 12·18·10 / 20·27 / 33·35 / 41·48 / 52·57 을 넣은 결과 그대로 —
               3·2·2·2·2 (합계 11). 위조는 50~60의 계급값 60(바른 값 55) 하나뿐이다.
               (예전에는 늘 셋째 줄 30~40이 위조라 줄만 찍으면 맞았다 — 마지막 줄로 옮겼다) */
            rows: [
              ['10 ~ 20', '3', '15'],
              ['20 ~ 30', '2', '25'],
              ['30 ~ 40', '2', '35'],
              ['40 ~ 50', '2', '45'],
              ['50 ~ 60', '2', '60']
            ],
            foot: '합계 11'
          },
          /* 계급값 줄의 다섯 칸 모두 탭 대상 */
          spots: [{ r: 4, c: 2 }, { r: 0, c: 2 }, { r: 1, c: 2 }, { r: 2, c: 2 }, { r: 3, c: 2 }],
          answer: 0,
          code: 'class-value'
        },
        {
          kind: 'card', ask: 'right',
          prompt: '이 표의 <b>계급의 크기</b>는 얼마일까요?',
          card: {
            type: 'claim',
            lead: '계급 10 ~ 20, 20 ~ 30, 30 ~ 40 …',
            claims: ['5', '15', '10'],
            groups: []
          },
          spots: [{ c: 2 }, { c: 0 }, { c: 1 }],
          answer: 0,
          code: 'class-size'
        },
        {
          kind: 'card', ask: 'wrong',
          prompt: '경계값 <b>20</b>에 대한 설명 중 <b>틀린 것</b>을 찾으세요',
          card: {
            type: 'claim',
            lead: '계급 10 이상 20 미만 · 20 이상 30 미만',
            claims: ['20은 20 이상 30 미만 칸에 들어간다', '20은 10 이상 20 미만 칸에 들어간다'],
            groups: []
          },
          spots: [{ c: 1 }, { c: 0 }],
          answer: 0,
          code: 'boundary-eq'
        }
      ]
    },

    {
      badge: '③',
      name: '히스토그램과 도수분포다각형',
      concept: '막대의 높이 = 도수, 넓이의 합 = 계급의 크기 × 총도수',
      text: '자료를 계급에 넣으면 <b>막대가 자라나</b> 히스토그램이 됩니다. 막대가 붙어 있는지, 다각형의 양 끝이 0으로 닫히는지 확인하세요.',
      tip: '히스토그램은 계급이 이어지므로 <b>막대 사이가 붙어</b> 있어요. 다각형은 양 끝이 <b>0</b>이에요.',
      guide: ['막대 높이 = 도수', '히스토그램은 막대가 붙어 있음', '넓이 합 = 계급 크기 × 총도수'],
      rule: '넓이의 합 = 계급의 크기 × 도수의 합',
      clock: 5.4,
      cardClock: 14,
      bins: [
        { label: '0 이상', sub: '10 미만', from: 0, to: 10 },
        { label: '10 이상', sub: '20 미만', from: 10, to: 20 },
        { label: '20 이상', sub: '30 미만', from: 20, to: 30 },
        { label: '30 이상', sub: '40 미만', from: 30, to: 40 },
        { label: '40 이상', sub: '50 미만', from: 40, to: 50 }
      ],
      rounds: [
        {
          kind: 'file',
          prompt: '자료를 계급에 넣어 <b>히스토그램 막대</b>를 키우세요',
          nums: [3, 7, 9, 12, 16, 18, 21, 24, 27, 31, 35, 42, 47, 49]
        },
        {
          kind: 'card', ask: 'wrong',
          prompt: '도수분포다각형에서 <b>틀린 곳</b>을 찾아 도장을 찍으세요',
          card: {
            type: 'bars',
            labels: ['0~10', '10~20', '20~30', '30~40', '40~50'],
            values: [3, 5, 6, 4, 2],
            line: true,
            clipped: false,
            foot: '양 끝 계급의 도수는 0'
          },
          spots: [{ axis: true }, { end: true }, { i: 2 }, { i: 0 }, { i: 1 }, { i: 3 }, { i: 4 }],
          answer: 1,
          code: 'polygon-close'
        },
        {
          kind: 'card', ask: 'right',
          prompt: '계급의 크기 10, 도수의 합 20 — <b>히스토그램 넓이의 합</b>은?',
          card: {
            type: 'claim',
            lead: '계급의 크기 10 · 도수의 합 20',
            claims: ['20', '200', '30'],
            groups: []
          },
          spots: [{ c: 1 }, { c: 0 }, { c: 2 }],
          answer: 0,
          code: 'area-sum'
        },
        {
          kind: 'card', ask: 'right',
          prompt: '<b>도수가 가장 큰 계급</b>의 막대를 탭하세요',
          card: {
            type: 'bars',
            labels: ['0~10', '10~20', '20~30', '30~40', '40~50'],
            values: [3, 5, 6, 4, 2],
            line: false,
            clipped: false,
            foot: '세로축은 도수'
          },
          spots: [{ i: 2 }, { i: 0 }, { i: 1 }, { i: 3 }, { i: 4 }],
          answer: 0,
          code: 'max-class'
        }
      ]
    },

    {
      badge: '④',
      name: '상대도수',
      concept: '상대도수 = 도수 ÷ 총도수, 합은 1',
      text: '이제 <b>비율</b>로 바꿔 봅니다. 상대도수가 맞는지, 합이 1인지, 0.3이 3명인지 30%인지 확인하며 위조 보고서를 잡으세요.',
      tip: '상대도수는 <b>도수 ÷ 총도수</b>. 모두 더하면 <b>1</b>이 됩니다. 100이 아니라 1!',
      guide: ['상대도수 = 도수 ÷ 총도수', '상대도수의 합 = 1', '0.3 = 전체의 30%'],
      rule: '상대도수의 합 = 1 (100% 아님)',
      clock: 5.0,
      cardClock: 15,
      bins: [
        { label: '4 / 20', sub: '0.2', from: 0, to: 2 },
        { label: '6 / 20', sub: '0.3', from: 2, to: 4 },
        { label: '8 / 20', sub: '0.4', from: 4, to: 6 },
        { label: '2 / 20', sub: '0.1', from: 6, to: 8 }
      ],
      rounds: [
        {
          kind: 'card', ask: 'wrong',
          prompt: '<b>상대도수</b>가 틀린 칸 하나를 찾아 도장을 찍으세요',
          card: {
            type: 'table',
            head: ['계급', '도수', '상대도수'],
            /* 위조를 둘째 줄 2~4(6 ÷ 20 = 0.3 자리에 0.5)로 옮겼다 — 늘 셋째 줄이던 자리를 고르게 */
            rows: [
              ['0 ~ 2', '4', '0.2'],
              ['2 ~ 4', '6', '0.5'],
              ['4 ~ 6', '8', '0.4'],
              ['6 ~ 8', '2', '0.1']
            ],
            foot: '총도수 20'
          },
          spots: [{ r: 1, c: 2 }, { r: 0, c: 2 }, { r: 2, c: 2 }, { r: 3, c: 2 }],
          answer: 0,
          code: 'rel-wrong'
        },
        {
          kind: 'card', ask: 'wrong',
          prompt: '표의 <b>합계 칸</b>을 검사하세요 — 위조된 곳에 도장!',
          card: {
            type: 'table',
            head: ['계급', '도수', '상대도수'],
            rows: [
              ['0 ~ 2', '4', '0.2'],
              ['2 ~ 4', '6', '0.3'],
              ['4 ~ 6', '8', '0.4'],
              ['6 ~ 8', '2', '0.1']
            ],
            foot: '합계 20  |  100'
          },
          spots: [{ foot: true }, { r: 0, c: 2 }, { r: 1, c: 2 }, { r: 2, c: 2 }, { r: 3, c: 2 }],
          answer: 0,
          code: 'relative-sum-100'
        },
        {
          kind: 'card', ask: 'right',
          prompt: '상대도수 <b>0.3</b>이 뜻하는 것은?',
          card: {
            type: 'claim',
            lead: '어느 계급의 상대도수 0.3',
            claims: ['전체의 30%', '학생 3명', '전체의 3%'],
            groups: []
          },
          spots: [{ c: 0 }, { c: 1 }, { c: 2 }],
          answer: 0,
          code: 'count-vs-rate'
        },
        {
          kind: 'card', ask: 'right',
          prompt: '<b>상대도수가 가장 큰</b> 막대를 탭하세요',
          card: {
            type: 'bars',
            labels: ['0~2', '2~4', '4~6', '6~8'],
            values: [15, 35, 30, 20],
            unit: '%',
            line: false,
            clipped: false,
            foot: '상대도수를 백분율로 표시'
          },
          spots: [{ i: 1 }, { i: 0 }, { i: 2 }, { i: 3 }],
          answer: 0,
          code: 'max-class'
        }
      ]
    },

    {
      badge: '⑤',
      name: '두 집단 비교 · 왜곡 보스',
      concept: '총도수가 다르면 상대도수로 비교한다',
      text: '마지막 관문 — <b>왜곡 코어</b>가 통계를 비틀어 보고서를 내보냅니다. 축을 자르고, 도수와 비율을 바꿔치기하죠. 위조를 적발해 코어의 결계를 깨세요.',
      tip: '총도수가 다르면 <b>도수</b>가 아니라 <b>상대도수</b>로 비교해요. 세로축은 반드시 <b>0</b>에서 시작!',
      guide: ['총도수가 다르면 비율로 비교', '세로축은 0에서 시작', '다각형 양 끝은 0'],
      rule: '도수가 아니라 상대도수로 비교',
      clock: 4.6,
      cardClock: 14,
      boss: 3,
      bins: [
        { label: '0 이상', sub: '10 미만', from: 0, to: 10 },
        { label: '10 이상', sub: '20 미만', from: 10, to: 20 },
        { label: '20 이상', sub: '30 미만', from: 20, to: 30 },
        { label: '30 이상', sub: '40 미만', from: 30, to: 40 },
        { label: '40 이상', sub: '50 미만', from: 40, to: 50 }
      ],
      rounds: [
        {
          kind: 'file',
          prompt: '자료를 먼저 정리하세요 — 경계값 조심!',
          nums: [8, 15, 19, 20, 26, 31, 33, 38, 44, 47]
        },
        {
          kind: 'card', ask: 'wrong',
          prompt: '두 반 비교 보고서 — <b>잘못된 설명</b>을 찾아 도장을 찍으세요',
          card: {
            type: 'claim',
            lead: 'A반 40명 중 12명 · B반 20명 중 8명이 만족',
            claims: ['A반이 만족 비율이 더 높다', 'B반이 만족 비율이 더 높다'],
            groups: [
              { name: 'A반', n: 40, hit: 12, color: 'sky' },
              { name: 'B반', n: 20, hit: 8, color: 'violet' }
            ]
          },
          spots: [{ c: 0 }, { c: 1 }],
          answer: 0,
          code: 'count-vs-rate'
        },
        {
          kind: 'card', ask: 'wrong',
          prompt: '세로축이 수상한 그래프 — <b>위조된 곳</b>에 도장!',
          card: {
            type: 'bars',
            labels: ['1반', '2반', '3반', '4반'],
            values: [6, 8, 5, 3],
            clipped: true,
            line: false,
            foot: '세로축 2에서 시작'
          },
          spots: [{ axis: true }, { i: 1 }, { i: 0 }, { i: 2 }, { i: 3 }],
          answer: 0,
          code: 'axis-clip'
        },
        {
          kind: 'card', ask: 'wrong',
          prompt: '상대도수 표의 <b>합계</b>를 검사하세요',
          card: {
            type: 'table',
            head: ['계급', '도수', '상대도수'],
            rows: [
              ['0 ~ 10', '3', '0.15'],
              ['10 ~ 20', '7', '0.35'],
              ['20 ~ 30', '6', '0.3'],
              ['30 ~ 40', '4', '0.2']
            ],
            foot: '합계 20  |  1.2'
          },
          spots: [{ foot: true }, { r: 0, c: 2 }, { r: 1, c: 2 }, { r: 2, c: 2 }, { r: 3, c: 2 }],
          answer: 0,
          code: 'relative-sum-100'
        },
        {
          kind: 'card', ask: 'right',
          prompt: '총도수가 다른 두 반을 비교할 때 옳은 방법은?',
          card: {
            type: 'claim',
            lead: 'A반 40명 · B반 20명',
            claims: ['도수가 큰 반이 비율도 크다', '상대도수로 비교한다'],
            groups: [
              { name: 'A반', n: 40, hit: 12, color: 'sky' },
              { name: 'B반', n: 20, hit: 8, color: 'violet' }
            ]
          },
          spots: [{ c: 1 }, { c: 0 }],
          answer: 0,
          code: 'count-vs-rate'
        },
        {
          kind: 'card', ask: 'wrong',
          prompt: '도수분포다각형 보고서 — 위조된 곳에 도장!',
          card: {
            type: 'bars',
            labels: ['0~10', '10~20', '20~30', '30~40'],
            values: [2, 6, 5, 3],
            line: true,
            clipped: false,
            foot: '양 끝 계급의 도수는 0'
          },
          spots: [{ end: true }, { i: 1 }, { i: 0 }, { i: 2 }, { i: 3 }],
          answer: 0,
          code: 'polygon-close'
        },
        {
          kind: 'card', ask: 'wrong',
          prompt: '마지막 보고서 — <b>계급값</b>이 틀린 칸을 찾으세요',
          card: {
            type: 'table',
            head: ['계급', '도수', '계급값'],
            /* 위조는 마지막 줄 40~50의 계급값 40(바른 값 45) — 줄 위치를 고르게 */
            rows: [
              ['10 ~ 20', '4', '15'],
              ['20 ~ 30', '5', '25'],
              ['30 ~ 40', '1', '35'],
              ['40 ~ 50', '2', '40']
            ],
            foot: '합계 12'
          },
          spots: [{ r: 3, c: 2 }, { r: 0, c: 2 }, { r: 1, c: 2 }, { r: 2, c: 2 }],
          answer: 0,
          code: 'class-value'
        }
      ]
    }
  ];

  /* ------------------------------------------------------- 1단계(쉬움) 사본
     1단계는 "개념 하나 확인" 수준의 문항만 쓰고, 자료가 천천히 내려오며 판정
     제한 시간도 넉넉하다. 2단계는 위 STAGES 원본 그대로(기존 문항·낙하 속도·제한).
     easyOf 에 어느 스테이지의 사본인지 남겨 두어 리포트·디버그에서 구분한다. */
  var EASY = {
    0: {
      clock: 8.6,
      cardClock: 22,
      rounds: [
        {
          kind: 'file', fall: 8.6,
          prompt: '원자료를 앞자리가 맞는 <b>줄기</b> 칸에 넣으세요 — 천천히 내려옵니다',
          nums: [3, 7, 8, 12, 15, 17, 21, 24, 31]
        },
        {
          kind: 'card', ask: 'wrong',
          prompt: '위조 보고서 — 잎의 <b>순서가 흐트러진 곳</b> 하나에 도장을 찍으세요',
          card: {
            type: 'leaf',
            /* 바로 앞 파일 라운드에 넣은 자료(3·7·8·12·15·17·21·24·31)와 같은 잎으로
               0:[3,7,8] · 1:[2,5,7] · 2:[1,4] · 3:[1]. 1줄기의 5가 7 뒤에 놓여 순서가 깨졌다. */
            rows: [
              { stem: '0', leaves: [3, 7, 8] },
              { stem: '1', leaves: [2, 7, 5] },
              { stem: '2', leaves: [1, 4] },
              { stem: '3', leaves: [1] }
            ]
          },
          /* 잎 하나하나가 모두 탭 대상 — 아무 잎이나 눌러도 바로 피드백이 온다 */
          spots: [{ r: 0, k: 0 }, { r: 0, k: 1 }, { r: 0, k: 2 }, { r: 1, k: 0 }, { r: 1, k: 1 }, { r: 1, k: 2 },
            { r: 2, k: 0 }, { r: 2, k: 1 }, { r: 3, k: 0 }],
          answer: 5,
          code: 'stem-leaf-swap'
        },
        {
          kind: 'card', ask: 'right',
          prompt: '<b>1줄기 5잎</b>이 나타내는 수를 고르세요',
          card: {
            type: 'claim',
            lead: '줄기 1 · 잎 5',
            leafRows: [
              { stem: '0', leaves: [3, 7] },
              { stem: '1', leaves: [2, 5, 8] },
              { stem: '2', leaves: [1, 4] }
            ],
            claims: ['15', '51', '105'],
            groups: []
          },
          spots: [{ c: 0 }, { c: 1 }, { c: 2 }],
          answer: 0,
          code: 'stem-leaf-swap'
        },
        {
          kind: 'card', ask: 'right',
          prompt: '이 그림의 <b>원자료 개수</b>는 몇 개일까요? 잎을 하나씩 세어 보세요',
          card: {
            type: 'claim',
            lead: '잎의 개수를 모두 더하면 원자료의 개수',
            leafRows: [
              { stem: '0', leaves: [3, 7, 8] },
              { stem: '1', leaves: [2, 5] },
              { stem: '2', leaves: [1, 4] }
            ],
            claims: ['8개', '9개', '7개'],
            groups: []
          },
          spots: [{ c: 2 }, { c: 0 }, { c: 1 }],
          answer: 0,
          code: 'stem-count'
        }
      ]
    },

    1: {
      clock: 8.4,
      cardClock: 22,
      rounds: [
        {
          kind: 'file', fall: 8.4,
          prompt: '숫자를 알맞은 <b>계급 칸</b>에 넣으세요 — 20과 30은 어느 칸일까요?',
          nums: [12, 14, 18, 20, 25, 30, 33, 42]
        },
        {
          kind: 'card', ask: 'right',
          prompt: '이 표의 <b>계급은 모두 몇 개</b>일까요?',
          card: {
            type: 'claim',
            lead: '계급 10 ~ 20 · 20 ~ 30 · 30 ~ 40',
            claims: ['2개', '3개', '4개'],
            groups: []
          },
          spots: [{ c: 1 }, { c: 0 }, { c: 2 }],
          answer: 0,
          code: 'class-count'
        },
        {
          kind: 'card', ask: 'right',
          prompt: '이 표의 <b>계급의 크기</b>는 얼마일까요?',
          card: {
            type: 'claim',
            lead: '계급 20 ~ 30, 30 ~ 40, 40 ~ 50',
            claims: ['10', '20', '30'],
            groups: []
          },
          spots: [{ c: 0 }, { c: 1 }, { c: 2 }],
          answer: 0,
          code: 'class-size'
        },
        {
          kind: 'card', ask: 'right',
          prompt: '합계가 <b>12명</b>일 때, 빈칸 계급의 도수는?',
          card: {
            type: 'claim',
            lead: '10 ~ 20: 4명 · 20 ~ 30: ? · 30 ~ 40: 3명 · 합계 12명',
            claims: ['4명', '6명', '5명'],
            groups: []
          },
          spots: [{ c: 2 }, { c: 0 }, { c: 1 }],
          answer: 0,
          code: 'freq-sum'
        },
        {
          kind: 'card', ask: 'wrong',
          prompt: '<b>계급값</b>이 틀린 칸 하나를 찾아 도장을 찍으세요',
          card: {
            type: 'table',
            head: ['계급', '도수', '계급값'],
            /* 앞 파일 라운드에서 12·14·18 / 20·25 / 30·33 / 42 를 넣은 결과 그대로 — 3·2·2·1 (합계 8).
               위조는 첫째 줄 10~20의 계급값 20(바른 값 15) — 늘 셋째 줄이던 자리를 옮겼다 */
            rows: [
              ['10 ~ 20', '3', '20'],
              ['20 ~ 30', '2', '25'],
              ['30 ~ 40', '2', '35'],
              ['40 ~ 50', '1', '45']
            ],
            foot: '합계 8'
          },
          spots: [{ r: 0, c: 2 }, { r: 1, c: 2 }, { r: 2, c: 2 }, { r: 3, c: 2 }],
          answer: 0,
          code: 'class-value'
        }
      ]
    },

    2: {
      clock: 8.2,
      cardClock: 20,
      rounds: [
        {
          kind: 'file', fall: 8.2,
          prompt: '자료를 계급에 넣어 <b>히스토그램 막대</b>를 키우세요 — 천천히 내려옵니다',
          nums: [2, 5, 9, 13, 16, 22, 27, 34, 41]
        },
        {
          kind: 'card', ask: 'right',
          prompt: '<b>도수가 가장 큰 계급</b>의 막대를 탭하세요',
          card: {
            type: 'bars',
            labels: ['0~10', '10~20', '20~30', '30~40', '40~50'],
            /* 바로 앞 파일 라운드에 넣은 자료(2·5·9 / 13·16 / 22·27 / 34 / 41) 그대로 — 3·2·2·1·1.
               예전에는 2·5·6·4·1(합 18)이라 방금 키운 히스토그램·"도수의 합 10"과 어긋났다. */
            values: [3, 2, 2, 1, 1],
            line: false,
            clipped: false,
            foot: '막대 높이 = 도수'
          },
          spots: [{ i: 0 }, { i: 1 }, { i: 2 }, { i: 3 }, { i: 4 }],
          answer: 0,
          code: 'max-class'
        },
        {
          kind: 'card', ask: 'right',
          prompt: '계급의 크기 10, 도수의 합 9 — <b>히스토그램 넓이의 합</b>은?',
          card: {
            type: 'claim',
            lead: '넓이의 합 = 계급의 크기 × 도수의 합',
            claims: ['9', '90', '10'],
            groups: []
          },
          spots: [{ c: 1 }, { c: 0 }, { c: 2 }],
          answer: 0,
          code: 'area-sum'
        },
        {
          kind: 'card', ask: 'right',
          prompt: '<b>도수분포다각형</b>의 양 끝 계급의 도수는 얼마일까요?',
          card: {
            type: 'claim',
            lead: '다각형의 양 끝을 닫는 값',
            claims: ['0', '전체 도수', '가장 큰 도수'],
            groups: []
          },
          spots: [{ c: 0 }, { c: 1 }, { c: 2 }],
          answer: 0,
          code: 'polygon-close'
        }
      ]
    },

    3: {
      clock: 8.0,
      cardClock: 20,
      rounds: [
        {
          kind: 'card', ask: 'right',
          prompt: '총도수 20명 중 6명 — 이 계급의 <b>상대도수</b>는?',
          card: {
            type: 'claim',
            lead: '상대도수 = 도수 ÷ 총도수',
            claims: ['0.6', '0.3', '3'],
            groups: []
          },
          spots: [{ c: 1 }, { c: 0 }, { c: 2 }],
          answer: 0,
          code: 'rel-wrong'
        },
        {
          kind: 'card', ask: 'right',
          prompt: '상대도수 <b>0.4</b>가 뜻하는 것은?',
          card: {
            type: 'claim',
            lead: '어느 계급의 상대도수 0.4',
            claims: ['학생 4명', '전체의 4%', '전체의 40%'],
            groups: []
          },
          spots: [{ c: 2 }, { c: 0 }, { c: 1 }],
          answer: 0,
          code: 'count-vs-rate'
        },
        {
          kind: 'card', ask: 'wrong',
          prompt: '표의 <b>합계 칸</b>을 검사하세요 — 위조된 곳에 도장!',
          card: {
            type: 'table',
            head: ['계급', '도수', '상대도수'],
            rows: [
              ['0 ~ 2', '2', '0.2'],
              ['2 ~ 4', '3', '0.3'],
              ['4 ~ 6', '4', '0.4'],
              ['6 ~ 8', '1', '0.1']
            ],
            foot: '합계 10  |  100'
          },
          spots: [{ foot: true }, { r: 1, c: 2 }, { r: 0, c: 2 }, { r: 2, c: 2 }, { r: 3, c: 2 }],
          answer: 0,
          code: 'relative-sum-100'
        },
        {
          kind: 'card', ask: 'right',
          prompt: '<b>상대도수가 가장 큰</b> 막대를 탭하세요',
          card: {
            type: 'bars',
            labels: ['0~2', '2~4', '4~6', '6~8'],
            values: [20, 30, 40, 10],
            unit: '%',
            line: false,
            clipped: false,
            foot: '상대도수를 백분율로 표시'
          },
          spots: [{ i: 2 }, { i: 0 }, { i: 1 }, { i: 3 }],
          answer: 0,
          code: 'max-class'
        }
      ]
    },

    4: {
      clock: 8.0,
      cardClock: 20,
      boss: 2,
      rounds: [
        {
          kind: 'file', fall: 8.0,
          prompt: '자료를 계급 칸에 넣으세요 — 20은 어느 칸일까요?',
          nums: [6, 12, 18, 20, 25, 31, 37, 44]
        },
        {
          kind: 'card', ask: 'wrong',
          prompt: '두 반 비교 보고서 — <b>잘못된 설명</b>을 찾아 도장을 찍으세요',
          card: {
            type: 'claim',
            lead: 'A반 50명 중 10명 · B반 20명 중 8명이 만족',
            claims: ['A반이 만족 비율이 더 높다', 'B반이 만족 비율이 더 높다'],
            groups: [
              { name: 'A반', n: 50, hit: 10, color: 'sky' },
              { name: 'B반', n: 20, hit: 8, color: 'violet' }
            ]
          },
          spots: [{ c: 0 }, { c: 1 }],
          answer: 0,
          code: 'count-vs-rate'
        },
        {
          kind: 'card', ask: 'wrong',
          prompt: '세로축이 수상한 그래프 — <b>위조된 곳</b>에 도장!',
          card: {
            type: 'bars',
            labels: ['1반', '2반', '3반', '4반'],
            values: [6, 8, 5, 3],
            clipped: true,
            line: false,
            foot: '세로축 2에서 시작'
          },
          spots: [{ axis: true }, { i: 1 }, { i: 0 }, { i: 2 }, { i: 3 }],
          answer: 0,
          code: 'axis-clip'
        },
        {
          kind: 'card', ask: 'right',
          prompt: '총도수가 다른 두 반을 비교할 때 옳은 방법은?',
          card: {
            type: 'claim',
            lead: 'A반 40명 · B반 20명',
            claims: ['도수가 큰 반이 비율도 크다', '상대도수로 비교한다'],
            groups: [
              { name: 'A반', n: 40, hit: 12, color: 'sky' },
              { name: 'B반', n: 20, hit: 8, color: 'violet' }
            ]
          },
          spots: [{ c: 1 }, { c: 0 }],
          answer: 0,
          code: 'count-vs-rate'
        }
      ]
    }
  };

  var LEVELS = [
    { id: 1, name: '1단계', tag: '쉬움', note: '개념 확인 문항 · 느린 자료 낙하 · 제한 시간 여유 · 보스 결계 2겹' },
    { id: 2, name: '2단계', tag: '도전', note: '기존 문항 · 원래 낙하 속도 · 원래 제한 시간 · 보스 결계 3겹' }
  ];

  function makeEasy(st, i) {
    var e = EASY[i];
    if (!e) return st;
    var out = {};
    Object.keys(st).forEach(function (k) { out[k] = st[k]; });
    out.rounds = e.rounds || st.rounds;
    if (e.clock) out.clock = e.clock;
    if (e.cardClock) out.cardClock = e.cardClock;
    if (e.boss) out.boss = e.boss;
    out.easyOf = i;
    return out;
  }

  var STAGES_EASY = STAGES.map(makeEasy);

  function stagesFor(lv) { return lv === 1 ? STAGES_EASY : STAGES; }
  function levelInfo(lv) { return LEVELS[lv === 1 ? 0 : 1]; }

  /* ------------------------------------------------------- 무한·타임어택 생성기 */
  var rnd = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };
  var pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };

  function binsOf(n, start, w) {
    var out = [], s = start || 10, width = w || 10;
    for (var i = 0; i < n; i++) {
      out.push({ label: (s + i * width) + ' 이상', sub: (s + i * width + width) + ' 미만', from: s + i * width, to: s + i * width + width });
    }
    return out;
  }

  /* 계급값 오류 */
  function genClassValue(lv) {
    var n = 4, rows = [], start = 10, width = 10, bad = rnd(0, 3);
    for (var i = 0; i < n; i++) {
      var f = start + i * width, t = f + width;
      rows.push([f + ' ~ ' + t, String(rnd(2, 7)), i === bad ? String(t) : String((f + t) / 2)]);
    }
    /* 계급값 칸 네 곳 모두 탭 대상 — 정답을 앞에 두고 나머지는 화면 순서대로 */
    var spots = [{ r: bad, c: 2 }];
    for (var k = 0; k < n; k++) if (k !== bad) spots.push({ r: k, c: 2 });
    return {
      kind: 'card', ask: 'wrong',
      prompt: '<b>계급값</b>이 틀린 칸 하나를 찾아 도장을 찍으세요',
      card: { type: 'table', head: ['계급', '도수', '계급값'], rows: rows, foot: '계급값 = 양 끝값의 평균' },
      spots: spots, answer: 0, code: 'class-value'
    };
  }

  /* 상대도수 오류 (표의 한 칸) — 1단계는 총도수 10이라 암산 한 번이면 끝난다 */
  function genRelWrong(lv) {
    var total = lv === 1 ? 10 : 20;
    var raw = lv === 1 ? [2, 3, 4, 1] : [4, 6, 8, 2];
    var doList, i;
    var perm = [0, 1, 2, 3];
    for (i = perm.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = perm[i]; perm[i] = perm[j]; perm[j] = t; }
    doList = perm.map(function (k) { return raw[k]; });
    var rows = [], bad = rnd(0, 3);
    /* 위조값은 옳은 값과 겹치지 않는 다른 상대도수로 — 두 칸이 같은 값으로 보이는 일 없게 */
    var pool = ['0.1', '0.2', '0.3', '0.4', '0.5', '0.6', '0.7', '0.8', '0.9'];
    var right = doList.map(function (d) { return (d / total).toFixed(1); });
    var free = pool.filter(function (v) { return right.indexOf(v) < 0; });
    var fake = pick(free.length ? free : pool);
    for (i = 0; i < 4; i++) {
      var f = i * 2, rel = doList[i] / total;
      var shown = (i === bad) ? fake : rel.toFixed(2).replace(/0$/, '');
      rows.push([f + ' ~ ' + (f + 2), String(doList[i]), shown]);
    }
    return {
      kind: 'card', ask: 'wrong',
      prompt: '<b>상대도수</b>가 틀린 칸 하나를 찾아 도장을 찍으세요',
      card: { type: 'table', head: ['계급', '도수', '상대도수'], rows: rows, foot: '총도수 ' + total },
      spots: [{ r: bad, c: 2 }].concat([0, 1, 2, 3].filter(function (kk) { return kk !== bad; }).map(function (kk) { return { r: kk, c: 2 }; })),
      answer: 0, code: 'rel-wrong'
    };
  }

  /* 상대도수 합계 오류 */
  function genRelSum(lv) {
    var total = lv === 1 ? 10 : 20;
    var doList = lv === 1 ? [2, 3, 4, 1] : [4, 6, 8, 2];
    var rows = [], i;
    for (i = 0; i < 4; i++) {
      var f = i * 2;
      rows.push([f + ' ~ ' + (f + 2), String(doList[i]), (doList[i] / total).toFixed(2).replace(/0$/, '')]);
    }
    return {
      kind: 'card', ask: 'wrong',
      prompt: '표의 <b>합계 칸</b>을 검사하세요 — 위조된 곳에 도장!',
      card: { type: 'table', head: ['계급', '도수', '상대도수'], rows: rows, foot: '합계 ' + total + '  |  ' + (lv === 1 ? '100' : (Math.random() < 0.5 ? '1.2' : '100')) },
      spots: [{ foot: true }].concat([0, 1, 2, 3].map(function (kk) { return { r: kk, c: 2 }; })),
      answer: 0, code: 'relative-sum-100'
    };
  }

  /* 축 왜곡 */
  function genClipAxis() {
    var labels = ['1반', '2반', '3반', '4반'];
    /* 가장 작은 막대가 3 이상이어야 0을 뺀 2칸 눈금(2·4·6…)이 성립한다.
       값이 2면 카드 쪽 눈금이 1·3·5…·11로 어긋나 그래프 위에 11눈금이 뜬다. */
    var vals = [rnd(4, 9), rnd(5, 9), rnd(3, 8), rnd(3, 7)];
    var bad = rnd(0, 3);
    return {
      kind: 'card', ask: 'wrong',
      prompt: '세로축이 수상한 그래프 — <b>위조된 곳</b>에 도장!',
      card: { type: 'bars', labels: labels, values: vals, clipped: true, line: false, foot: '세로축 ' + rnd(1, 3) + '에서 시작' },
      spots: [{ axis: true }].concat([0, 1, 2, 3].map(function (kk) { return { i: kk }; })),
      answer: 0, code: 'axis-clip'
    };
  }

  /* 도수 vs 비율 — 1단계는 총도수 50·100 대 20, 비율 차이도 크게 잡아 한눈에 보인다 */
  function genCountVsRate(lv) {
    if (lv === 1) {
      var easyA = pick([50, 100]), easyB = 20;
      var hi = Math.random() < 0.5;
      var rHi = 0.4, rLo = 0.2;
      var aR = hi ? rLo : rHi, bR = hi ? rHi : rLo;
      var ah1 = Math.round(easyA * aR), bh1 = Math.round(easyB * bR);
      return {
        kind: 'card', ask: 'right',
        prompt: '두 반의 만족 비율, <b>어느 쪽이 더 높을까요?</b>',
        card: {
          type: 'claim',
          lead: 'A반 ' + easyA + '명 중 ' + ah1 + '명 · B반 ' + easyB + '명 중 ' + bh1 + '명',
          claims: ['A반 (' + Math.round(ah1 / easyA * 100) + '%)', 'B반 (' + Math.round(bh1 / easyB * 100) + '%)'],
          groups: [
            { name: 'A반', n: easyA, hit: ah1, color: 'sky' },
            { name: 'B반', n: easyB, hit: bh1, color: 'violet' }
          ]
        },
        spots: [{ c: 0 }, { c: 1 }],
        answer: ah1 / easyA > bh1 / easyB ? 0 : 1,
        code: 'count-vs-rate'
      };
    }
    var an = pick([30, 40, 50]), bn = pick([20, 25, 30]);
    var aRate, bRate, tries = 0;
    do {
      aRate = pick([0.2, 0.25, 0.3, 0.35, 0.4]);
      bRate = pick([0.2, 0.25, 0.3, 0.35, 0.4]);
      tries++;
    } while (aRate === bRate && tries < 12);
    if (aRate === bRate) bRate = aRate >= 0.35 ? 0.2 : 0.4;
    var ah = Math.round(an * aRate), bh = Math.round(bn * bRate);
    if (ah / an === bh / bn) bh = bh + 1 <= bn ? bh + 1 : bh - 1;
    var sA = Math.round(ah / an * 100), sB = Math.round(bh / bn * 100);
    /* 보기 두 개가 같은 백분율로 보이면 비교 문제가 성립하지 않는다 */
    if (sA === sB) bh = sA > 50 ? bh - 1 : (bh + 1 <= bn ? bh + 1 : bh - 1);
    /* 보기에 쓰는 백분율은 반드시 그림의 (명 중 명)과 같은 값에서 계산 */
    sA = Math.round(ah / an * 100); sB = Math.round(bh / bn * 100);
    var aBetter = ah / an > bh / bn;
    return {
      kind: 'card', ask: 'right',
      prompt: '두 반의 만족 비율, <b>어느 쪽이 더 높을까요?</b>',
      card: {
        type: 'claim',
        lead: 'A반 ' + an + '명 중 ' + ah + '명 · B반 ' + bn + '명 중 ' + bh + '명',
        claims: ['A반 (' + sA + '%)', 'B반 (' + sB + '%)'],
        groups: [
          { name: 'A반', n: an, hit: ah, color: 'sky' },
          { name: 'B반', n: bn, hit: bh, color: 'violet' }
        ]
      },
      spots: [{ c: 0 }, { c: 1 }],
      answer: aBetter ? 0 : 1,
      code: 'count-vs-rate'
    };
  }

  /* 다각형 닫힘 */
  function genPolygon(lv) {
    var vals = [rnd(2, 4), rnd(4, 7), rnd(4, 7), rnd(2, 5), rnd(1, 3)];
    return {
      kind: 'card', ask: 'wrong',
      prompt: '도수분포다각형 보고서 — 위조된 곳에 도장!',
      card: { type: 'bars', labels: ['0~10', '10~20', '20~30', '30~40', '40~50'], values: vals, line: true, clipped: false, foot: '양 끝 계급의 도수는 0' },
      spots: [{ end: true }].concat([0, 1, 2, 3, 4].map(function (kk) { return { i: kk }; }), [{ axis: true }]),
      answer: 0, code: 'polygon-close'
    };
  }

  /* 줄기와 잎 위조 — 1단계는 흐트러진 잎이 더 크게 벌어져 눈으로 바로 보인다 */
  function genStemLeaf(lv) {
    var rows = [
      { stem: '0', leaves: [rnd(4, 6), rnd(7, 9)] },
      { stem: '1', leaves: [rnd(1, 3), rnd(4, 6)] },
      { stem: '2', leaves: [rnd(3, 5), rnd(6, 8)] },
      { stem: '3', leaves: [rnd(1, 5)] }
    ];
    /* 순서(작은 수부터)를 깨뜨려 눈으로 찾을 수 있게 — 큰 잎 뒤에 작은 잎을 붙인다 */
    var target = rnd(1, 2);
    var row = rows[target];
    var last = row.leaves[row.leaves.length - 1];
    /* 1단계는 맨 앞(0·1)이라 한눈에 보이고, 2단계는 두 잎 사이 값이라 순서를 따져야 찾는다 */
    var wrongLeaf;
    if (lv === 1) wrongLeaf = Math.max(0, Math.min(last - 1, rnd(0, 1)));
    else wrongLeaf = Math.max(row.leaves[0] || 0, Math.min(last - 1, rnd(row.leaves[0] || 0, last - 1)));
    if (wrongLeaf >= last) wrongLeaf = Math.max(0, last - 1);
    row.leaves.push(wrongLeaf);
    /* 모든 잎이 탭 대상 — 순서가 흐트러진 마지막 잎이 정답, 나머지는 오답 피드백용 */
    var spots = [{ r: target, k: row.leaves.length - 1 }];
    rows.forEach(function (o, ri) {
      o.leaves.forEach(function (_, k) { if (!(ri === target && k === o.leaves.length - 1)) spots.push({ r: ri, k: k }); });
    });
    return {
      kind: 'card', ask: 'wrong',
      prompt: '위조된 줄기와 잎 그림 — <b>순서가 흐트러진 잎</b> 하나에 도장을 찍으세요',
      card: { type: 'leaf', rows: rows },
      spots: spots,
      answer: 0, code: 'stem-leaf-swap'
    };
  }

  /* 파일(분류) 생성 — 계급 5개. 1단계는 자료 수를 줄인다. */
  function genFile(fall, lv) {
    var bins = binsOf(5, 10, 10), nums = [], i;
    var n = lv === 1 ? 8 : 10;
    for (i = 0; i < n; i++) {
      var b = pick(bins);
      nums.push(rnd(b.from, b.to - 1));
    }
    return { kind: 'file', prompt: '숫자를 알맞은 <b>계급 칸</b>에 넣으세요', nums: nums, fall: fall || 4.4, bins: bins };
  }

  var GENS = [genStemLeaf, genClassValue, genRelWrong, genRelSum, genClipAxis, genCountVsRate, genPolygon];

  global.ARC8 = {
    unit: 8,
    gameId: 'data-audit',
    title: '데이터 팩트체크',
    sub: '통계 관제소',
    unitLabel: '8단원 · 자료의 정리와 해석',
    stages: STAGES,
    stagesEasy: STAGES_EASY,
    stagesFor: stagesFor,
    levels: LEVELS,
    levelInfo: levelInfo,
    codes: CODES,
    binsOf: binsOf,
    genCard: function (level) {
      var g = GENS[Math.floor(Math.random() * GENS.length)];
      return g(level === 1 ? 1 : 2);
    },
    genFile: genFile
  };
})(window);
