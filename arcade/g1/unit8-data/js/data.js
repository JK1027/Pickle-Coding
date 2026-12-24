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
    'boundary-eq': { label: '계급 경계값을 앞 계급에 넣음', note: "20은 '20 이상' 계급에 들어가요. 경계값은 큰 쪽(위) 계급의 시작입니다." },
    'class-misplace': { label: '계급 구간을 잘못 봄', note: '계급은 (시작 이상 ~ 끝 미만)이에요. 숫자가 어느 구간에 있는지 다시 보세요.' },
    'class-value': { label: '계급값 계산 오류', note: '계급값은 (계급의 양 끝값의 합) ÷ 2예요. 30~40의 계급값은 35입니다.' },
    'class-size': { label: '계급의 크기 혼동', note: '계급의 크기는 한 계급의 너비예요. 10~20이면 10입니다.' },
    'max-class': { label: '가장 큰 막대 오독', note: '막대의 높이를 비교해요. 도수든 상대도수든 가장 높은 막대를 고르세요.' },
    'polygon-close': { label: '도수분포다각형 끝을 닫지 않음', note: '도수분포다각형은 양 끝 계급의 도수를 0으로 두고 닫아요.' },
    'area-sum': { label: '히스토그램 넓이의 합 오해', note: '넓이의 합 = (계급의 크기) × (도수의 합)이에요. 도수를 그대로 쓰면 안 됩니다.' },
    'rel-wrong': { label: '상대도수 계산 오류', note: '상대도수 = 그 계급의 도수 ÷ 총도수예요. 도수를 총도수로 나눠야 합니다.' },
    'relative-sum-100': { label: '상대도수 합계 오류', note: '상대도수의 합은 1이에요. 100은 백분율로 바꿨을 때이고, 1.2처럼 1을 넘을 수도 없습니다.' },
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
          /* 원자료 7·8·12·15·21·23·26·31·34·36 (10개) 그대로, 2줄기만 3·6·1 로 흐트러뜨렸다.
             잎 하나를 빼서 정렬되는 경우는 맨 끝 1을 뺄 때뿐이라 정답이 유일하다.
             (예전 1줄기 2·5·4 는 5를 빼도 2·4, 4를 빼도 2·5 로 정렬돼 정답이 둘이었다) */
          prompt: '위조 보고서입니다 — 잎의 <b>순서가 흐트러졌어요</b>. 잘못 놓인 잎 하나에 도장을 찍으세요',
          card: {
            type: 'leaf',
            rows: [
              { stem: '0', leaves: [7, 8] },
              { stem: '1', leaves: [2, 5] },
              { stem: '2', leaves: [3, 6, 1] },
              { stem: '3', leaves: [1, 4, 6] }
            ]
          },
          /* 잎 하나하나가 탭 대상 — 다른 잎을 잘못 찍어도 바로 오답 피드백 */
          spots: [{ r: 2, k: 2 }, { r: 0, k: 0 }, { r: 0, k: 1 }, { r: 1, k: 0 }, { r: 1, k: 1 },
            { r: 2, k: 0 }, { r: 2, k: 1 }, { r: 3, k: 0 }, { r: 3, k: 1 }, { r: 3, k: 2 }],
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
            claims: ['10개', '9개', '11개']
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
            claims: ['5', '15', '10']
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
            claims: ['20은 20 이상 30 미만 칸에 들어간다', '20은 10 이상 20 미만 칸에 들어간다']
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
      text: '자료를 계급에 넣으면 <b>막대가 자라나</b> 히스토그램이 됩니다. 계급 구간이 빈틈없이 이어지는지, 다각형의 양 끝이 0으로 닫히는지 확인하세요.',
      tip: '히스토그램은 계급 구간이 <b>빈틈없이 이어져</b> 막대를 붙여 그려요(얇은 경계선은 칸 구분선). 다각형은 양 끝이 <b>0</b>이에요.',
      guide: ['막대 높이 = 도수', '계급 구간은 빈틈없이 이어짐', '넓이 합 = 계급 크기 × 총도수'],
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
          /* 아래 카드들과 같은 자료 — 계급별 도수 2·4·5·3·1 (합계 15) */
          nums: [3, 7, 12, 14, 16, 18, 21, 24, 26, 27, 29, 31, 35, 38, 44]
        },
        {
          kind: 'card', ask: 'wrong',
          prompt: '도수분포다각형에서 <b>틀린 곳</b>을 찾아 도장을 찍으세요',
          card: {
            type: 'bars',
            labels: ['0~10', '10~20', '20~30', '30~40', '40~50'],
            values: [2, 4, 5, 3, 1],
            line: true,
            clipped: false
          },
          /* 각주로 답(양 끝은 0)을 미리 말하지 않는다 — 판정 뒤 공개용 reveal 로 분리 */
          reveal: { text: '도수분포다각형은 양 끝 계급의 도수를 0으로 두고 닫아요. 오른쪽 끝이 열려 있었어요.' },
          spots: [{ axis: true }, { end: true }, { i: 2 }, { i: 0 }, { i: 1 }, { i: 3 }, { i: 4 }],
          answer: 1,
          code: 'polygon-close'
        },
        {
          kind: 'card', ask: 'right',
          prompt: '계급의 크기 10, 도수의 합 15 — <b>히스토그램 넓이의 합</b>은?',
          card: {
            type: 'claim',
            lead: '계급의 크기 10 · 도수의 합 15',
            claims: ['15', '150', '25']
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
            values: [2, 4, 5, 3, 1],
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
      /* 이 스테이지는 파일 라운드가 없어 bins 는 엔진 자리표시용이다.
         예전처럼 '4 / 20 · 0.2' 로 적어 두면 아래 표의 상대도수 답이 데이터에 미리 노출된다. */
      bins: [
        { label: '0 이상', sub: '2 미만', from: 0, to: 2 },
        { label: '2 이상', sub: '4 미만', from: 2, to: 4 },
        { label: '4 이상', sub: '6 미만', from: 4, to: 6 },
        { label: '6 이상', sub: '8 미만', from: 6, to: 8 }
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
            claims: ['전체의 30%', '학생 3명', '전체의 3%']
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
            /* 위 표의 상대도수 0.2·0.3·0.4·0.1 을 백분율로 바꾼 값 그대로 */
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

    {
      badge: '⑤',
      name: '두 집단 비교 · 왜곡 보스',
      concept: '총도수가 다르면 상대도수로 비교한다',
      text: '마지막 관문 — <b>왜곡 코어</b>가 통계를 비틀어 보고서를 내보냅니다. 축을 자르고, 도수와 비율을 바꿔치기하죠. 위조를 적발해 코어의 결계를 깨세요.',
      tip: '총도수가 다르면 <b>도수</b>가 아니라 <b>상대도수</b>로 비교해요. 세로축은 반드시 <b>0</b>에서 시작!',
      guide: ['총도수가 같은지 확인', '축의 시작점 확인', '다각형의 양 끝 확인'],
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
            claims: ['A반이 만족 비율이 더 높다', 'B반이 만족 비율이 더 높다']
          },
          /* 비율 막대·백분율(30%·40%)은 계산 전에 보이면 답이 된다 — 판정 뒤 공개용으로 분리.
             엔진/아트가 reveal.groups 를 정답 뒤에만 그려야 한다(그 전까지는 안 그려져 누설 없음). */
          reveal: {
            text: 'A반 12 ÷ 40 = 0.3(30%) · B반 8 ÷ 20 = 0.4(40%) — 만족 비율은 B반이 더 높아요.',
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
            /* 반별 막대그래프는 히스토그램이 아니므로 막대 사이 간격이 있어야 한다(아트 연동용) */
            barGap: true
          },
          /* '세로축 2에서 시작' 각주는 답을 그대로 말한다 — 판정 뒤 공개용으로 분리.
             아트는 foot 가 있을 때만 잘린 축 캡션을 그리므로 foot 자체를 없앴다. */
          reveal: { text: '세로축이 0이 아니라 2에서 시작해 반별 차이가 실제보다 과장돼 보여요.' },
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
            claims: ['도수가 큰 반이 비율도 크다', '상대도수로 비교한다']
          },
          reveal: {
            text: 'A반 12 ÷ 40 = 0.3(30%) · B반 8 ÷ 20 = 0.4(40%) — 총도수가 다르면 상대도수로 비교해요.',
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
            clipped: false
          },
          reveal: { text: '도수분포다각형은 양 끝 계급의 도수를 0으로 두고 닫아요. 오른쪽 끝이 열려 있었어요.' },
          spots: [{ end: true }, { axis: true }, { i: 1 }, { i: 0 }, { i: 2 }, { i: 3 }],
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
     (예전 easyOf 표시는 읽는 곳이 없어 제거했다) */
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
               0:[3,7,8] · 1:[2,5,7] · 2:[1,4] · 3:[1]. 1줄기만 5·7·2 로 흐트러뜨렸다.
               잎 하나를 빼서 정렬되는 경우는 맨 끝 2를 뺄 때뿐이라 정답이 유일하다.
               (예전 2·7·5 는 7을 빼도 2·5, 5를 빼도 2·7 로 정렬돼 정답이 둘이었다) */
            rows: [
              { stem: '0', leaves: [3, 7, 8] },
              { stem: '1', leaves: [5, 7, 2] },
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
              { stem: '0', leaves: [3, 7, 8] },
              { stem: '1', leaves: [2, 5, 7] },
              { stem: '2', leaves: [1, 4] },
              { stem: '3', leaves: [1] }
            ],
            claims: ['15', '51', '105']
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
            lead: '잎을 모두 세어 보세요',
            leafRows: [
              { stem: '0', leaves: [3, 7, 8] },
              { stem: '1', leaves: [2, 5, 7] },
              { stem: '2', leaves: [1, 4] },
              { stem: '3', leaves: [1] }
            ],
            claims: ['8개', '9개', '7개']
          },
          spots: [{ c: 1 }, { c: 0 }, { c: 2 }],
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
            claims: ['2개', '3개', '4개']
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
            claims: ['10', '20', '30']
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
            claims: ['4명', '6명', '5명']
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
            foot: '세로축은 도수'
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
            lead: '계급의 크기 10 · 도수의 합 9',
            claims: ['9', '90', '10']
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
            claims: ['0', '전체 도수', '가장 큰 도수']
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
            lead: '총도수 20명 중 6명',
            claims: ['0.6', '0.3', '3']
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
            claims: ['학생 4명', '전체의 4%', '전체의 40%']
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
            claims: ['A반이 만족 비율이 더 높다', 'B반이 만족 비율이 더 높다']
          },
          reveal: {
            text: 'A반 10 ÷ 50 = 0.2(20%) · B반 8 ÷ 20 = 0.4(40%) — 만족 비율은 B반이 더 높아요.',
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
            barGap: true
          },
          reveal: { text: '세로축이 0이 아니라 2에서 시작해 반별 차이가 실제보다 과장돼 보여요.' },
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
            claims: ['도수가 큰 반이 비율도 크다', '상대도수로 비교한다']
          },
          reveal: {
            text: 'A반 12 ÷ 40 = 0.3(30%) · B반 8 ÷ 20 = 0.4(40%) — 총도수가 다르면 상대도수로 비교해요.',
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
    return out;
  }

  var STAGES_EASY = STAGES.map(makeEasy);

  function stagesFor(lv) { return lv === 1 ? STAGES_EASY : STAGES; }
  function levelInfo(lv) { return LEVELS[lv === 1 ? 0 : 1]; }

  /* ------------------------------------------------- 정답 위치 분산
     엔진은 spots 를 섞지 않고 answer 인덱스를 그대로 정답으로 쓴다(tryCard).
     예전 데이터는 answer 가 거의 전부 0이라, 내부 순서만 봐도 정답을 알 수 있었다.
     캠페인 문항은 spots 순서를 결정적으로 돌려 answer 인덱스를 분산하고,
     생성 문항은 finish() 가 spots 를 무작위로 섞는다.
     보이는 정답 위치(보기 순서·위조 칸 행·막대 위치)는 authored 값 그대로 유지된다.
     단, 다각형 'end' 스팟은 마지막 막대와 겹치므로 탭 우선순위상 마지막 막대보다
     앞에 있어야 한다 — 분산 뒤에도 이 순서를 지킨다. */
  function fixEndPriority(task) {
    if (!task.spots || !task.card || task.card.type !== 'bars') return;
    var lastI = (task.card.values || []).length - 1;
    var endIdx = -1, barIdx = -1;
    task.spots.forEach(function (sp, i) {
      if (sp.end) endIdx = i;
      if (sp.i === lastI) barIdx = i;
    });
    if (endIdx >= 0 && barIdx >= 0 && endIdx > barIdx) {
      var endSpot = task.spots.splice(endIdx, 1)[0];
      task.spots.splice(barIdx, 0, endSpot);
    }
  }

  function distributeAnswers(rounds, seed) {
    (rounds || []).forEach(function (task, ri) {
      if (task.kind !== 'card' || !task.spots || task.spots.length < 2) return;
      var correct = task.spots[task.answer];
      var rest = task.spots.filter(function (_, i) { return i !== task.answer; });
      var target = (seed + ri * 2 + 1) % task.spots.length;
      rest.splice(target, 0, correct);
      task.spots = rest;
      fixEndPriority(task);
      task.answer = task.spots.indexOf(correct);
    });
  }

  STAGES.forEach(function (st, si) { distributeAnswers(st.rounds, si * 3); });
  Object.keys(EASY).forEach(function (k) { distributeAnswers(EASY[k].rounds, 11 + Number(k) * 3); });

  /* ------------------------------------------------------- 무한·타임어택 생성기
     숫자 변형 풀 + 틀린 오개념 코드별 재출제 지원.
     · genCard(level)        : 무작위 카드 1장
     · genCard(level, code)  : 그 오개념 코드의 변형 문항 1장 (재출제용)
     · genRetry(code, level) : genCard(level, code) 와 같음 (엔진 연동용 별칭)
     · retryCodes            : 재출제 가능한 코드 목록
     모든 생성 문항은 code 를 달고 나오며, 판정 전에 답을 말하는 각주·백분율은
     card 가 아니라 reveal { text, groups? } 에만 둔다(엔진이 정답 뒤에 공개). */
  var rnd = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };
  var pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  function shuffled(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* 생성 문항 마무리 — spots 를 섞어 answer 인덱스를 분산한다.
     입력 task.answer 는 섞기 전 정답 스팟의 인덱스다. */
  function finish(task) {
    var correct = task.spots[task.answer];
    task.spots = shuffled(task.spots);
    fixEndPriority(task);
    task.answer = task.spots.indexOf(correct);
    return task;
  }

  /* 보기(claim) 문항 공통 — 보기 순서를 섞어 보이는 정답 위치도 분산한다 */
  function claimTask(prompt, lead, claims, correctIdx, code, revealText) {
    var order = shuffled(claims.map(function (_, i) { return i; }));
    var shown = order.map(function (i) { return claims[i]; });
    var spots = shown.map(function (_, i) { return { c: i }; });
    var task = {
      kind: 'card', ask: 'right', prompt: prompt,
      card: { type: 'claim', lead: lead, claims: shown },
      spots: spots, answer: order.indexOf(correctIdx), code: code
    };
    if (revealText) task.reveal = { text: revealText };
    return finish(task);
  }

  function binsOf(n, start, w) {
    var out = [], s = start || 10, width = w || 10;
    for (var i = 0; i < n; i++) {
      out.push({ label: (s + i * width) + ' 이상', sub: (s + i * width + width) + ' 미만', from: s + i * width, to: s + i * width + width });
    }
    return out;
  }

  /* 계급값 오류 — 위조값은 양 끝값 중 하나(계급값과 겹치지 않음) */
  function genClassValue(lv) {
    var n = 4, rows = [], start = pick([0, 10, 20]), width = pick([5, 10]), bad = rnd(0, 3);
    for (var i = 0; i < n; i++) {
      var f = start + i * width, t = f + width;
      var shown = i === bad ? String(pick([f, t])) : String((f + t) / 2);
      rows.push([f + ' ~ ' + t, String(rnd(2, 7)), shown]);
    }
    var spots = [{ r: bad, c: 2 }];
    for (var k = 0; k < n; k++) if (k !== bad) spots.push({ r: k, c: 2 });
    var bf = start + bad * width;
    return finish({
      kind: 'card', ask: 'wrong',
      prompt: '<b>계급값</b>이 틀린 칸 하나를 찾아 도장을 찍으세요',
      card: { type: 'table', head: ['계급', '도수', '계급값'], rows: rows },
      reveal: { text: bf + ' ~ ' + (bf + width) + '의 계급값은 (' + bf + ' + ' + (bf + width) + ') ÷ 2 = ' + (bf + width / 2) + '이에요.' },
      spots: spots, answer: 0, code: 'class-value'
    });
  }

  /* 상대도수 오류 (표의 한 칸) — 1단계는 총도수 10이라 암산 한 번이면 끝난다 */
  function genRelWrong(lv) {
    var total = lv === 1 ? 10 : 20;
    var raw = lv === 1 ? [2, 3, 4, 1] : [4, 6, 8, 2];
    var doList = shuffled(raw);
    var rows = [], bad = rnd(0, 3), i;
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
    return finish({
      kind: 'card', ask: 'wrong',
      prompt: '<b>상대도수</b>가 틀린 칸 하나를 찾아 도장을 찍으세요',
      card: { type: 'table', head: ['계급', '도수', '상대도수'], rows: rows, foot: '총도수 ' + total },
      reveal: { text: doList[bad] + ' ÷ ' + total + ' = ' + (doList[bad] / total) + '이에요.' },
      spots: [{ r: bad, c: 2 }].concat([0, 1, 2, 3].filter(function (kk) { return kk !== bad; }).map(function (kk) { return { r: kk, c: 2 }; })),
      answer: 0, code: 'rel-wrong'
    });
  }

  /* 상대도수 합계 오류 — 행 순서도 섞어 같은 표가 반복되지 않게 */
  function genRelSum(lv) {
    var total = lv === 1 ? 10 : 20;
    var doList = shuffled(lv === 1 ? [2, 3, 4, 1] : [4, 6, 8, 2]);
    var rows = [], i;
    for (i = 0; i < 4; i++) {
      var f = i * 2;
      rows.push([f + ' ~ ' + (f + 2), String(doList[i]), (doList[i] / total).toFixed(2).replace(/0$/, '')]);
    }
    return finish({
      kind: 'card', ask: 'wrong',
      prompt: '표의 <b>합계 칸</b>을 검사하세요 — 위조된 곳에 도장!',
      card: { type: 'table', head: ['계급', '도수', '상대도수'], rows: rows, foot: '합계 ' + total + '  |  ' + (lv === 1 ? '100' : pick(['1.2', '100', '0.9'])) },
      reveal: { text: '상대도수의 합은 1이에요. 백분율로 바꿨을 때만 100이 됩니다.' },
      spots: [{ foot: true }].concat([0, 1, 2, 3].map(function (kk) { return { r: kk, c: 2 }; })),
      answer: 0, code: 'relative-sum-100'
    });
  }

  /* 축 왜곡 — 각주에 '세로축 N에서 시작'을 적으면 답을 그대로 말하므로 reveal 로만 둔다.
     아트는 foot 가 있을 때만 잘린 축 캡션을 그리므로 foot 를 넣지 않는다. */
  function genClipAxis() {
    var labels = ['1반', '2반', '3반', '4반'];
    /* 가장 작은 막대가 3 이상이어야 0을 뺀 2칸 눈금(2·4·6…)이 성립한다 */
    var vals = [rnd(4, 9), rnd(5, 9), rnd(3, 8), rnd(3, 7)];
    var rawMin = Math.min.apply(null, vals);
    var minV = 2 * Math.floor((rawMin - 0.5) / 2); /* 아트 cardLayout 의 minV 계산과 동일 */
    return finish({
      kind: 'card', ask: 'wrong',
      prompt: '세로축이 수상한 그래프 — <b>위조된 곳</b>에 도장!',
      card: { type: 'bars', labels: labels, values: vals, clipped: true, line: false, barGap: true },
      reveal: { text: '세로축이 0이 아니라 ' + minV + '에서 시작해 반별 차이가 실제보다 과장돼 보여요.' },
      spots: [{ axis: true }].concat([0, 1, 2, 3].map(function (kk) { return { i: kk }; })),
      answer: 0, code: 'axis-clip'
    });
  }

  /* 도수 vs 비율 — 백분율·비율 막대는 계산 전에 보이면 답이므로 보기에는 반 이름만,
     백분율은 reveal 에만 둔다. 숫자는 나눠떨어지는 조합 풀에서 골라 반올림 오차가 없다. */
  var RATE_POOL = [
    [{ n: 40, hit: 12 }, { n: 20, hit: 8 }],
    [{ n: 50, hit: 10 }, { n: 20, hit: 8 }],
    [{ n: 30, hit: 12 }, { n: 25, hit: 5 }],
    [{ n: 40, hit: 8 }, { n: 30, hit: 9 }],
    [{ n: 50, hit: 15 }, { n: 25, hit: 10 }],
    [{ n: 30, hit: 6 }, { n: 40, hit: 14 }],
    [{ n: 100, hit: 25 }, { n: 40, hit: 16 }],
    [{ n: 25, hit: 10 }, { n: 50, hit: 15 }]
  ];
  function genCountVsRate(lv) {
    var pair = pick(RATE_POOL).slice();
    if (Math.random() < 0.5) pair.reverse();
    var a = pair[0], b = pair[1];
    var aPct = Math.round(a.hit / a.n * 100), bPct = Math.round(b.hit / b.n * 100);
    var aBetter = a.hit / a.n > b.hit / b.n;
    return finish({
      kind: 'card', ask: 'right',
      prompt: '두 반의 만족 비율, <b>어느 쪽이 더 높을까요?</b>',
      card: {
        type: 'claim',
        lead: 'A반 ' + a.n + '명 중 ' + a.hit + '명 · B반 ' + b.n + '명 중 ' + b.hit + '명',
        claims: ['A반', 'B반']
      },
      reveal: {
        text: 'A반 ' + a.hit + ' ÷ ' + a.n + ' = ' + (a.hit / a.n) + '(' + aPct + '%) · B반 ' +
          b.hit + ' ÷ ' + b.n + ' = ' + (b.hit / b.n) + '(' + bPct + '%) — ' + (aBetter ? 'A반' : 'B반') + ' 비율이 더 높아요.',
        groups: [
          { name: 'A반', n: a.n, hit: a.hit, color: 'sky' },
          { name: 'B반', n: b.n, hit: b.hit, color: 'violet' }
        ]
      },
      spots: [{ c: 0 }, { c: 1 }],
      answer: aBetter ? 0 : 1,
      code: 'count-vs-rate'
    });
  }

  /* 다각형 닫힘 — '양 끝 계급의 도수는 0' 각주는 답을 말하므로 reveal 로만 둔다 */
  function genPolygon(lv) {
    var vals = [rnd(2, 4), rnd(4, 7), rnd(4, 7), rnd(2, 5), rnd(1, 3)];
    return finish({
      kind: 'card', ask: 'wrong',
      prompt: '도수분포다각형 보고서 — 위조된 곳에 도장!',
      card: { type: 'bars', labels: ['0~10', '10~20', '20~30', '30~40', '40~50'], values: vals, line: true, clipped: false },
      reveal: { text: '도수분포다각형은 양 끝 계급의 도수를 0으로 두고 닫아요. 오른쪽 끝이 열려 있었어요.' },
      spots: [{ end: true }].concat([0, 1, 2, 3, 4].map(function (kk) { return { i: kk }; }), [{ axis: true }]),
      answer: 0, code: 'polygon-close'
    });
  }

  /* 줄기와 잎 위조 — 정답 유일성: 대상 줄기는 잎 3개(오름차순) 뒤에 둘째 잎보다 작은
     잎을 붙인다. 잎 하나를 빼서 정렬되는 경우는 그 마지막 잎을 뺄 때뿐이다.
     (예전처럼 잎 2개 뒤에 붙이면 앞 잎을 빼도 정렬돼 정답이 둘이 됐다) */
  function genStemLeaf(lv) {
    var rows = [
      { stem: '0', leaves: [rnd(4, 5), rnd(7, 9)] },
      { stem: '1', leaves: [rnd(1, 2), rnd(4, 5), rnd(7, 8)] },
      { stem: '2', leaves: [rnd(1, 2), rnd(4, 5), rnd(7, 8)] },
      { stem: '3', leaves: [rnd(1, 5)] }
    ];
    var target = rnd(1, 2);
    var row = rows[target];
    /* 1단계는 0·1이라 한눈에 보이고, 2단계는 첫 잎과 둘째 잎 사이 값이라 순서를 따져야 찾는다 */
    var wrongLeaf = lv === 1 ? rnd(0, 1) : rnd(row.leaves[0], row.leaves[1] - 1);
    row.leaves.push(wrongLeaf);
    var spots = [{ r: target, k: row.leaves.length - 1 }];
    rows.forEach(function (o, ri) {
      o.leaves.forEach(function (_, k) { if (!(ri === target && k === o.leaves.length - 1)) spots.push({ r: ri, k: k }); });
    });
    return finish({
      kind: 'card', ask: 'wrong',
      prompt: '위조된 줄기와 잎 그림 — <b>순서가 흐트러진 잎</b> 하나에 도장을 찍으세요',
      card: { type: 'leaf', rows: rows },
      reveal: { text: '잎은 작은 수부터 늘어놓아요. ' + row.stem + '줄기 맨 끝 잎 ' + wrongLeaf + '의 자리가 틀렸어요.' },
      spots: spots,
      answer: 0, code: 'stem-leaf-swap'
    });
  }

  /* 가장 큰 원자료 / 원자료 개수 — 같은 그림 풀 공유 */
  function stemRows() {
    return [
      { stem: '0', leaves: [rnd(3, 5), rnd(7, 8)] },
      { stem: '1', leaves: [rnd(1, 2), rnd(5, 6)] },
      { stem: '2', leaves: [rnd(1, 3), rnd(4, 6), rnd(7, 9)] },
      { stem: '3', leaves: [rnd(1, 2), rnd(4, 9)] }
    ];
  }
  function genStemMax(lv) {
    var rows = stemRows();
    var last = rows[3], k = last.leaves.length - 1;
    var spots = [{ r: 3, k: k }];
    rows.forEach(function (o, ri) {
      o.leaves.forEach(function (_, kk) { if (!(ri === 3 && kk === k)) spots.push({ r: ri, k: kk }); });
    });
    return finish({
      kind: 'card', ask: 'right',
      prompt: '가장 큰 원자료를 탭하세요',
      card: { type: 'leaf', rows: rows },
      reveal: { text: '가장 큰 원자료는 맨 아래 줄기의 가장 큰 잎, ' + (30 + last.leaves[k]) + '이에요.' },
      spots: spots, answer: 0, code: 'stem-max'
    });
  }
  function genStemCount(lv) {
    var rows = stemRows();
    var total = rows.reduce(function (a, o) { return a + o.leaves.length; }, 0);
    var task = claimTask('이 그림의 <b>원자료 개수</b>는 몇 개일까요?', '잎을 모두 세어 보세요',
      [total + '개', (total - 1) + '개', (total + 1) + '개'], 0, 'stem-count',
      '원자료의 개수는 잎의 개수를 모두 더한 ' + total + '개예요.');
    task.card.leafRows = rows;
    return task;
  }

  /* 계급 개수·크기·경계값·빈칸 도수·넓이·상대도수 의미 — 보기 문항 변형 풀 */
  function genClassCount(lv) {
    var n = rnd(3, 6), start = pick([0, 10]), width = 10, labels = [];
    for (var i = 0; i < n; i++) labels.push((start + i * width) + ' ~ ' + (start + (i + 1) * width));
    var task = claimTask('이 표의 <b>계급은 모두 몇 개</b>일까요?', '계급 ' + labels.join(' · '),
      [n + '개', (n - 1) + '개', (n + 1) + '개'], 0, 'class-count',
      '계급의 개수는 표의 계급 줄 수인 ' + n + '개예요.');
    return task;
  }
  function genClassSize(lv) {
    var width = pick([2, 5, 10]), start = pick([0, 10, 20]);
    var wrongs = { 2: ['4', '1'], 5: ['10', '15'], 10: ['20', '5'] }[width];
    return claimTask('이 표의 <b>계급의 크기</b>는 얼마일까요?',
      '계급 ' + start + ' ~ ' + (start + width) + ', ' + (start + width) + ' ~ ' + (start + width * 2) + ' …',
      [String(width), wrongs[0], wrongs[1]], 0, 'class-size',
      '계급의 크기는 한 계급의 너비인 ' + width + '이에요.');
  }
  function genBoundary(lv) {
    var edge = pick([10, 20, 30, 40]);
    var task = claimTask('경계값 <b>' + edge + '</b>에 대한 설명 중 <b>틀린 것</b>을 찾으세요',
      '계급 ' + (edge - 10) + ' 이상 ' + edge + ' 미만 · ' + edge + ' 이상 ' + (edge + 10) + ' 미만',
      [edge + '은 ' + (edge - 10) + ' 이상 ' + edge + ' 미만 칸에 들어간다',
       edge + '은 ' + edge + ' 이상 ' + (edge + 10) + ' 미만 칸에 들어간다'],
      0, 'boundary-eq',
      edge + '은 \'' + edge + ' 이상\' 계급에 들어가요. 경계값은 큰 쪽(위) 계급의 시작입니다.');
    task.ask = 'wrong';
    return task;
  }
  function genFreqSum(lv) {
    var a = rnd(2, 6), b = rnd(2, 6), c = rnd(2, 6), total = a + b + c;
    return claimTask('합계가 <b>' + total + '명</b>일 때, 빈칸 계급의 도수는?',
      '10 ~ 20: ' + a + '명 · 20 ~ 30: ? · 30 ~ 40: ' + c + '명 · 합계 ' + total + '명',
      [b + '명', (b + 1) + '명', (b - 1) + '명'], 0, 'freq-sum',
      total + ' − ' + a + ' − ' + c + ' = ' + b + '명이에요.');
  }
  function genAreaSum(lv) {
    var width = pick([5, 10]), total = pick([9, 12, 15, 20]);
    return claimTask('계급의 크기 ' + width + ', 도수의 합 ' + total + ' — <b>히스토그램 넓이의 합</b>은?',
      '계급의 크기 ' + width + ' · 도수의 합 ' + total,
      [String(width * total), String(total), String(width + total)], 0, 'area-sum',
      '넓이의 합 = ' + width + ' × ' + total + ' = ' + (width * total) + '이에요.');
  }
  function genRelMeaning(lv) {
    var rel = pick([0.2, 0.3, 0.4, 0.25, 0.5]);
    var pct = Math.round(rel * 100);
    return claimTask('상대도수 <b>' + rel + '</b>이 뜻하는 것은?', '어느 계급의 상대도수 ' + rel,
      ['전체의 ' + pct + '%', '학생 ' + Math.round(rel * 10) + '명', '전체의 ' + Math.round(rel * 10) + '%'],
      0, 'count-vs-rate',
      '상대도수 ' + rel + (String(rel).slice(-1) === '3' ? '은 ' : '는 ') + '전체의 ' + pct + '%라는 뜻이에요.');
  }
  function genRelCalc(lv) {
    var pair = pick([[10, 2], [10, 4], [20, 6], [20, 8], [40, 8], [40, 16], [25, 5], [50, 15]]);
    var total = pair[0], hit = pair[1], rel = hit / total;
    return claimTask('총도수 ' + total + '명 중 ' + hit + '명 — 이 계급의 <b>상대도수</b>는?',
      '총도수 ' + total + '명 중 ' + hit + '명',
      [String(rel), String(hit), String(Math.round((rel + 0.1) * 100) / 100)], 0, 'rel-wrong',
      hit + ' ÷ ' + total + ' = ' + rel + '이에요.');
  }
  function genMaxClass(lv) {
    var vals = shuffled([2, 4, 6, 3, 1]);
    var best = vals.indexOf(Math.max.apply(null, vals));
    var spots = [{ i: best }];
    vals.forEach(function (_, i) { if (i !== best) spots.push({ i: i }); });
    return finish({
      kind: 'card', ask: 'right',
      prompt: '<b>도수가 가장 큰 계급</b>의 막대를 탭하세요',
      card: { type: 'bars', labels: ['0~10', '10~20', '20~30', '30~40', '40~50'], values: vals, line: false, clipped: false, foot: '세로축은 도수' },
      spots: spots, answer: 0, code: 'max-class'
    });
  }

  /* 파일(분류) 생성 — 계급 5개. 1단계는 자료 수를 줄인다.
     code 가 줄기 계열이면 줄기 칸으로, 경계값 코드면 경계값을 꼭 포함해 재출제한다. */
  function genFile(fall, lv, code) {
    var nums = [], i;
    var n = lv === 1 ? 8 : 10;
    if (code === 'stem-leaf-swap' || code === 'stem-max' || code === 'stem-count') {
      var stemBins = [
        { label: '0줄기', sub: '0 ~ 9', from: 0, to: 10 },
        { label: '1줄기', sub: '10 ~ 19', from: 10, to: 20 },
        { label: '2줄기', sub: '20 ~ 29', from: 20, to: 30 },
        { label: '3줄기', sub: '30 ~ 39', from: 30, to: 40 }
      ];
      for (i = 0; i < n; i++) { var sb = pick(stemBins); nums.push(rnd(sb.from, sb.to - 1)); }
      return { kind: 'file', prompt: '원자료가 내려옵니다 — 앞자리가 맞는 <b>줄기</b>를 눌러 넣으세요', nums: nums, fall: fall || 4.4, bins: stemBins, code: code };
    }
    var bins = binsOf(5, 10, 10);
    for (i = 0; i < n; i++) {
      var b = pick(bins);
      nums.push(rnd(b.from, b.to - 1));
    }
    if (code === 'boundary-eq') nums[0] = pick([20, 30, 40]);
    return { kind: 'file', prompt: '숫자를 알맞은 <b>계급 칸</b>에 넣으세요', nums: nums, fall: fall || 4.4, bins: bins, code: code || 'class-misplace' };
  }

  /* 오개념 코드 → 재출제 생성기. 파일 분류 오류는 카드가 아니라 genFile 로 재출제한다. */
  var RETRY = {
    'stem-leaf-swap': genStemLeaf,
    'stem-max': genStemMax,
    'stem-count': genStemCount,
    'class-count': genClassCount,
    'freq-sum': genFreqSum,
    'boundary-eq': genBoundary,
    'class-value': genClassValue,
    'class-size': genClassSize,
    'max-class': genMaxClass,
    'polygon-close': genPolygon,
    'area-sum': genAreaSum,
    'rel-wrong': genRelCalc,
    'relative-sum-100': genRelSum,
    'count-vs-rate': genCountVsRate,
    'axis-clip': genClipAxis
  };
  var GENS = [genStemLeaf, genStemMax, genStemCount, genClassValue, genClassCount, genClassSize,
    genBoundary, genFreqSum, genMaxClass, genPolygon, genAreaSum, genRelWrong, genRelCalc,
    genRelSum, genRelMeaning, genClipAxis, genCountVsRate];

  function genCard(level, code) {
    var lv = level === 1 ? 1 : 2;
    if (code && RETRY[code]) return RETRY[code](lv);
    return pick(GENS)(lv);
  }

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
    genCard: genCard,
    genRetry: function (code, level) { return genCard(level, code); },
    retryCodes: Object.keys(RETRY),
    genFile: genFile
  };
})(window);
