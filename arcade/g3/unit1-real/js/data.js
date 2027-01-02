/* ==========================================================================
   arcade/g3/unit1-real/js/data.js — 「근호 채굴장 · √ 컨베이어」
   중3 수학 Ⅰ단원 · 실수와 그 계산
   · 5스테이지 15문항 (제곱근 4 · 무리수/대소 3 · 곱셈나눗셈 3 · a√b 2 · 유리화 3)
   · 오개념 코드 13종 (arcade/docs/grade3-plan.md 3.1)
   · 난이도: 2단계(도전)=아래 STAGES 원본 15문항 / 1단계(쉬움)=STAGES_EASY 14문항(개념 확인)
   · 무한·타임어택용 생성기 포함
   ========================================================================== */
(function (global) {
  'use strict';

  /* ------------------------------------------------------------ 오개념 13종 */
  var CODES = {
    'sqrt-value-vs-roots': {
      label: '√a를 제곱근 전체(±)로 봄',
      note: '근호 기호는 양의 제곱근 하나만 가리켜요. 16의 제곱근은 ±4지만 √16은 4예요.'
    },
    'roots-count': {
      label: '제곱근의 개수를 하나로 셈',
      note: '제곱해서 25가 되는 수는 5와 −5, 두 개예요.'
    },
    'square-of-root': {
      label: '(√a)²에서 a를 다시 제곱',
      note: '√7을 두 번 곱하면 근호 안 7이 그대로 나와요. 7을 또 제곱하지 않아요.'
    },
    'sqrt-square-abs': {
      label: '√(a²)을 a로 씀(음수 부호 유지)',
      note: '제곱한 뒤 근호를 벗기면 부호가 아니라 크기가 남아요. 결과는 늘 0 이상이에요.'
    },
    'decimal-root': {
      label: '소수 제곱근의 자릿수를 잘못 셈',
      note: '0.3²=0.09예요. 소수점은 자릿수의 절반만큼 옮겨요.'
    },
    'radical-compare': {
      label: '근호를 어림 소수로 바꿔 비교',
      note: '둘 다 제곱해 보세요. 1.4²=1.96이라 2보다 작아요.'
    },
    'irrational-misclass': {
      label: '근호가 있으면 무조건 무리수',
      note: '√9=3이라 유리수예요. 근호를 벗겨 정수가 되는지 먼저 봐요.'
    },
    'radical-mul-add': {
      label: '근호 안 수를 더함',
      note: '근호끼리 곱할 때는 안쪽 수끼리 곱해요. √2×√8=√16=4.'
    },
    'radical-not-simplified': {
      label: '√18을 그대로 둠',
      note: '√18=√(9×2)=3√2예요. 근호 안에 제곱수가 남으면 아직 안 끝났어요.'
    },
    'radical-div-raw': {
      label: '근호 안 수를 그대로 나눠 결과를 크게 씀',
      note: '나눗셈도 근호 안에서 해요. √12÷√3=√4=2.'
    },
    'pull-out-incomplete': {
      label: '가장 큰 제곱수를 꺼내지 않음',
      note: '근호 안에서 가장 큰 제곱수 36을 꺼내요. √72=√(36×2)=6√2.'
    },
    'add-radicand': {
      label: '근호 안 수끼리 더하고 뺌',
      note: '근호 안 수를 더하는 게 아니에요. 2√3+3√3=5√3.'
    },
    'rationalize-miss': {
      label: '분모의 근호를 남김',
      note: '분모·분자에 같은 √를 곱하면 분모가 정수가 돼요. 분모에 √는 남기지 않아요.'
    },
    'timeout': {
      label: '시간 안에 채굴하지 못함',
      note: '카드가 갱도로 떨어지기 전에 값을 정해야 해요. 먼저 무엇을 꺼낼지 보고 손을 움직여요.'
    }
  };

  /* ------------------------------------------------------------- 스테이지 ①~⑤ */
  var STAGES = [
    {
      badge: '①',
      name: '제곱근 카드',
      short: '제곱근',
      concept: '√a는 양의 제곱근 하나, a의 제곱근은 ± 두 개',
      text: '갱도 입구 <b>카드 선별대</b>입니다. 벨트 위 카드가 <b>값 카드 네 장</b> 앞에 멈춥니다. 맞는 값을 골라 <b>광차에 싣으면</b> 카드가 뒤져서 값이 확인돼요.',
      tip: '근호(<b>√</b>)는 양의 제곱근 <b>하나</b>만 가리켜요. <b>±</b>가 붙는 건 "25의 제곱근"처럼 <b>제곱근 전체</b>를 물을 때예요.',
      guide: ['① √a의 값 = 양수 하나', '② a의 제곱근 = ±두 개', '③ (√a)² = a'],
      rounds: [
        {
          kind: 'root', expr: '√16', mine: 16,
          prompt: '<span class="pl">선별대</span> <b>√16</b>의 값은?',
          plates: [
            { label: '4', ok: true },
            { label: '±4', code: 'sqrt-value-vs-roots' },
            { label: '16', note: '√16은 16이 아니라, 제곱해서 16이 되는 양수예요.' },
            { label: '8', note: '16을 반으로 나눈 값이 아니에요. √는 제곱의 반대예요.' }
          ],
          good: '√16 = 4 — 근호는 양의 제곱근 하나'
        },
        {
          kind: 'root', expr: '25의 제곱근', mine: 25,
          prompt: '<span class="pl">선별대</span> <b>25의 제곱근</b>은?',
          plates: [
            { label: '±5', ok: true },
            { label: '5', code: 'roots-count' },
            { label: '25', note: '25의 제곱근은 제곱해서 25가 되는 수예요. 25 그 자체가 아니에요.' },
            { label: '±25', note: '±25를 제곱하면 625예요. 25가 되지 않아요.' }
          ],
          good: '25의 제곱근 = ±5 — 두 개'
        },
        {
          kind: 'root', expr: '(√7)²', mine: 7,
          prompt: '<span class="pl">선별대</span> <b>(√7)²</b>의 값은?',
          plates: [
            { label: '7', ok: true },
            { label: '49', code: 'square-of-root' },
            { label: '√7', note: '제곱했으니 근호가 벗겨져요. √7이 그대로 남지 않아요.' },
            { label: '14', note: '√7×√7은 7+7이 아니라 근호 안 7×7의 제곱근이에요.' }
          ],
          good: '(√7)² = 7 — 근호와 제곱이 만나면 안이 그대로'
        },
        {
          kind: 'root', expr: '√((−5)²)', mine: 25,
          prompt: '<span class="pl">선별대</span> <b>√((−5)²)</b>의 값은?',
          plates: [
            { label: '5', ok: true },
            { label: '−5', code: 'sqrt-square-abs' },
            { label: '±5', code: 'sqrt-value-vs-roots' },
            { label: '25', note: '(−5)²=25이고, 그 25의 양의 제곱근을 묻는 거예요.' }
          ],
          good: '√((−5)²) = 5 — 근호를 벗기면 크기만 남아요'
        }
      ]
    },
    {
      badge: '②',
      name: '무리수 선별',
      short: '무리수',
      concept: '유리수·무리수를 가르고, 근호는 제곱해서 비교한다',
      text: '선별대가 <b>두 칸</b>으로 갈라집니다. 근호를 벗겨 정수가 되는지, 분수로 쓸 수 있는지 보고 <b>유리수·무리수 칸</b>에 넣으세요. 대소는 <b>수직선</b> 위에 직접 놓아 확인합니다.',
      tip: '√2는 1.414…예요. 눈금에 놓을 때 <b>1.4의 오른쪽</b>인지가 핵심이에요. 1.4²=1.96 &lt; 2.',
      guide: ['① 근호를 벗겨 정수가 되면 유리수', '② √a의 대소는 제곱해서 비교', '③ 분수 모양은 유리수'],
      rounds: [
        {
          kind: 'root', expr: '0.09의 제곱근', mine: 9, decimal: true,
          prompt: '<span class="pl">선별대</span> <b>0.09의 제곱근</b>은?',
          plates: [
            { label: '±0.3', ok: true },
            { label: '±0.03', code: 'decimal-root' },
            { label: '0.3', code: 'roots-count' },
            { label: '±0.9', note: '0.9²=0.81이에요. 0.09가 되지 않아요.' }
          ],
          good: '0.09의 제곱근 = ±0.3 — 소수점은 자릿수의 절반'
        },
        {
          kind: 'line', expr: '√2',
          prompt: '<span class="pl">수직선</span> <b>√2</b>를 제자리에 놓기 — 1.4보다 클까?',
          lo: 1, hi: 2, pin: 1.4, answer: '√2 > 1.4',
          code: 'radical-compare',
          good: '√2 ≈ 1.41 — 1.4의 오른쪽, √2 > 1.4'
        },
        {
          kind: 'bin', expr: '무리수 찾기',
          prompt: '<span class="pl">두 칸</span> 네 장 가운데 <b>무리수</b>를 골라 넣기',
          items: [
            { label: '√5', bin: 'irr', note: '√5는 근호를 벗겨도 정수가 되지 않아요 — 무리수' },
            { label: '√9', bin: 'rat', note: '√9 = 3 — 근호를 벗기면 정수, 유리수예요' },
            { label: '3.14', bin: 'rat', note: '3.14 = 314/100 — 분수로 쓸 수 있어요' },
            { label: '22/7', bin: 'rat', note: '분수 모양은 그 자체로 유리수예요' }
          ],
          code: 'irrational-misclass',
          good: '무리수는 √5 하나 — 근호가 남는 것만 무리수'
        }
      ]
    },
    {
      badge: '③',
      name: '탄도 라인',
      short: '탄도',
      concept: '√a×√b=√(ab), 나눗셈도 근호 안에서',
      text: '갱도 끝 <b>탄도 라인</b>입니다. 발사대의 근호 탄이 표적 근호와 부딪히면 <b>근호 안끼리</b> 곱해지거나 나뉘어요. 결과 캡슐 가운데 맞는 것을 <b>조준해 쏘세요</b>.',
      tip: '곱하면 <b>√(ab)</b>, 나누면 <b>√(a÷b)</b>. 안에 제곱수가 남으면 <b>a√b</b>로 정리하는 것까지가 한 문제예요.',
      guide: ['① √a×√b = √(ab)', '② 근호 안 제곱수는 꺼내 정리', '③ 나눗셈도 근호 안에서'],
      rounds: [
        {
          kind: 'shoot', expr: '√2 × √8', op: '×',
          prompt: '<span class="pl">탄도</span> <b>√2 × √8</b> — 맞는 결과 캡슐을 쏘세요',
          targets: [
            { label: '√10', code: 'radical-mul-add' },
            { label: '4', ok: true },
            { label: '16', code: 'radical-mul-add', note: '2×8=16에 근호를 다시 씌워요. √16=4예요.' },
            { label: '2√2', note: '√2를 두 번 더한 값이에요. 곱셈은 근호 안에서 2×8=16이에요.' }
          ],
          good: '√2 × √8 = √16 = 4'
        },
        {
          kind: 'shoot', expr: '√3 × √6', op: '×',
          prompt: '<span class="pl">탄도</span> <b>√3 × √6</b> — 가장 간단한 꼴로',
          targets: [
            { label: '√18', code: 'radical-not-simplified' },
            { label: '3√2', ok: true },
            { label: '3', note: '√18은 3이 아니라 3√2예요. 18=9×2니까요.' },
            { label: '9√2', note: '근호 안 3×6=18에서 제곱수 9를 꺼내면 9가 아니라 √9 = 3이 나와 3√2예요.' }
          ],
          good: '√3 × √6 = √18 = 3√2'
        },
        {
          kind: 'shoot', expr: '√12 ÷ √3', op: '÷',
          prompt: '<span class="pl">탄도</span> <b>√12 ÷ √3</b> — 역방향 탄을 맞히세요',
          targets: [
            { label: '2', ok: true },
            { label: '4', code: 'radical-div-raw', note: '12÷3=4를 그대로 쓰면 안 돼요. √4=2예요.' },
            { label: '√4', code: 'radical-not-simplified', note: '√4는 아직 근호가 남았어요. 2로 정리해요.' },
            { label: '6', note: '12÷3은 4예요. 6이 아니에요.' }
          ],
          good: '√12 ÷ √3 = √4 = 2'
        }
      ]
    },
    {
      badge: '④',
      name: '드릴 채굴',
      short: '채굴',
      concept: '근호 안 가장 큰 제곱수를 꺼내 a√b로 정리한다',
      text: '갱도 아래 <b>드릴 작업대</b>입니다. 카드를 눌러 <b>√ 드릴</b>을 돌리면 근호 안이 제곱수 후보로 쪼개져요. <b>가장 큰 제곱수</b>를 골라 밀어 올리면 광차가 계수를 싣고 나갑니다.',
      tip: '작은 제곱수를 고르면 광차가 <b>2√18</b>처럼 덜 정리된 채로 되돌아와요. 같은 근호가 된 광차끼리는 <b>이어 붙여</b> 계수를 더하거나 뺄 수 있어요.',
      guide: ['① 근호 안 가장 큰 제곱수를 꺼내기', '② 작은 제곱수는 덜 정리됨', '③ 같은 근호만 광차 연결'],
      rounds: [
        {
          kind: 'mine', expr: '√72', n: 72,
          prompt: '<span class="pl">드릴대</span> <b>√72</b> — 가장 큰 제곱수를 꺼내세요',
          shards: [4, 9, 16, 25, 36],
          answer: '6√2',
          code: 'pull-out-incomplete',
          good: '√72 = √(36×2) = 6√2'
        },
        {
          kind: 'mine2', expr: '√12 + √27', op: '+',
          prompt: '<span class="pl">드릴대</span> <b>√12 + √27</b> — 각각 채굴한 뒤 광차를 잇기',
          cards: [
            { expr: '√12', n: 12, shards: [4, 9, 16] },
            { expr: '√27', n: 27, shards: [4, 9, 16] }
          ],
          answer: '5√3',
          code: 'add-radicand',
          good: '√12+√27 = 2√3+3√3 = 5√3'
        }
      ]
    },
    {
      badge: '⑤',
      name: '보스 · 유리화',
      short: '유리화',
      boss: true,
      concept: '분모의 √를 지우고, 같은 근호끼리만 합친다',
      text: '갱도 마지막 <b>유리화 밸브</b>입니다. 분모에 √가 남으면 물이 새어 컨베이어가 멈춰요. <b>밸브를 돌려</b> 분모·분자에 같은 √를 뿌리고, <b>정리 레버</b>로 약분한 뒤 출하하세요.',
      tip: '분모가 √2일 때 <b>√2를 위아래에 곱해요</b>. 4/√2 = 4√2/2 = 2√2 — <b>약분까지</b> 해야 끝이에요.',
      guide: ['① 같은 근호끼리 계수를 더하고 빼기', '② 분모·분자에 같은 √ 곱하기', '③ 약분까지 해야 끝'],
      rounds: [
        {
          kind: 'mine2', expr: '√50 − √18', op: '−',
          prompt: '<span class="pl">보스</span> <b>√50 − √18</b> — 채굴하고 광차를 빼기',
          cards: [
            { expr: '√50', n: 50, shards: [4, 9, 16, 25, 36] },
            { expr: '√18', n: 18, shards: [4, 9, 16, 25, 36] }
          ],
          answer: '2√2',
          code: 'add-radicand',
          good: '√50−√18 = 5√2−3√2 = 2√2'
        },
        {
          kind: 'valve', expr: '4/√2', num: 4, rad: 2, reduce: true,
          prompt: '<span class="pl">보스</span> <b>4/√2</b> — 분모의 √를 지우세요',
          answer: '2√2',
          code: 'rationalize-miss',
          good: '4/√2 = 4√2/2 = 2√2'
        },
        {
          kind: 'valve', expr: '1/√3', num: 1, rad: 3, reduce: false,
          prompt: '<span class="pl">보스</span> <b>1/√3</b> — 분모의 √를 지우세요',
          answer: '√3/3',
          code: 'rationalize-miss',
          good: '1/√3 = √3/3'
        }
      ]
    }
  ];

  /* 각 문항의 정답 표기를 채운다 (값 카드·캡슐·두 칸에서 뽑아 쓴다) */
  STAGES.forEach(function (st) {
    st.rounds.forEach(function (r) {
      if (!r.answer) {
        if (r.kind === 'root') {
          var p = r.plates.filter(function (x) { return x.ok; })[0];
          r.answer = p ? p.label : '';
        } else if (r.kind === 'shoot') {
          var t = r.targets.filter(function (x) { return x.ok; })[0];
          r.answer = t ? t.label : '';
        } else if (r.kind === 'bin') {
          r.answer = r.items.filter(function (x) { return x.bin === 'irr'; })
            .map(function (x) { return x.label; }).join(', ');
        }
      }
    });
  });

  /* ==================================================== 1단계(쉬움) · 2단계(도전)
     2단계(도전)는 위 STAGES 원본 그대로 — 15문항 · 원래 제한 시간 · 보스 3문항.
     1단계(쉬움)는 P2님 기준("어려운 문제 보다는 쉽게 개념 확인하는 정도의 문제")대로
       · 제곱근의 뜻(√9=3, 4의 제곱근=±2, (√5)²=5)
       · 유리수·무리수 구별과 √의 대소(√5>2.2)
       · 작은 근호의 곱셈·나눗셈(√3×√3=3, √8÷√2=2)
       · 작은 수의 제곱수 꺼내기(√32=4√2)와 동류항 덧셈(√8+√18=5√2)
       · 간단한 유리화(4/√2=2√2, 1/√2=√2/2)
     만 14문항으로 묶는다. 큰 수 근호 꺼내기(√72)·복합 혼합계산(√50−√18)·
     약분이 두 단계 걸리는 유리화는 2단계에 그대로 남긴다.
     보스는 3문항 → 2문항(밸브 2칸). */
  var LEVELS = [
    { id: 1, name: '1단계', tag: '쉬움', note: '개념 확인 14문항 · 제한 시간 1.5배 · 드릴 한 칸 더 · 보스 2문항' },
    { id: 2, name: '2단계', tag: '도전', note: '기존 15문항 · 원래 제한 시간 · 드릴 5칸 · 보스 3문항' }
  ];

  var EASY = [
    /* ============================================================ ① 쉬움 */
    {
      minutes: '2분',
      tip: '근호(<b>√</b>)는 양의 제곱근 <b>하나</b>만 가리켜요. "4의 제곱근"처럼 <b>제곱근 전체</b>를 물으면 ±가 붙어요.',
      guide: ['① √a의 값 = 양수 하나', '② a의 제곱근 = ±두 개', '③ (√a)² = a'],
      rounds: [
        {
          kind: 'root', expr: '√9', mine: 9,
          prompt: '<span class="pl">선별대</span> <b>√9</b>의 값은?',
          plates: [
            { label: '3', ok: true },
            { label: '±3', code: 'sqrt-value-vs-roots' },
            { label: '9', note: '√9는 9가 아니라, 제곱해서 9가 되는 양수예요.' },
            { label: '6', note: '9를 반으로 나눈 값이 아니에요. √는 제곱의 반대예요.' }
          ],
          answer: '3',
          good: '√9 = 3 — 근호는 양의 제곱근 하나'
        },
        {
          kind: 'root', expr: '4의 제곱근', mine: 4,
          prompt: '<span class="pl">선별대</span> <b>4의 제곱근</b>은?',
          plates: [
            { label: '±2', ok: true },
            { label: '2', code: 'roots-count' },
            { label: '4', note: '4의 제곱근은 제곱해서 4가 되는 수예요. 4 그 자체가 아니에요.' },
            { label: '±4', note: '±4를 제곱하면 16이에요. 4가 되지 않아요.' }
          ],
          answer: '±2',
          good: '4의 제곱근 = ±2 — 두 개'
        },
        {
          kind: 'root', expr: '(√5)²', mine: 5,
          prompt: '<span class="pl">선별대</span> <b>(√5)²</b>의 값은?',
          plates: [
            { label: '5', ok: true },
            { label: '25', code: 'square-of-root' },
            { label: '√5', note: '제곱했으니 근호가 벗겨져요. √5가 그대로 남지 않아요.' },
            { label: '10', note: '√5×√5는 5+5가 아니라 근호 안 5×5의 제곱근이에요.' }
          ],
          answer: '5',
          good: '(√5)² = 5 — 근호와 제곱이 만나면 안이 그대로'
        },
        {
          kind: 'root', expr: '√((−3)²)', mine: 9,
          prompt: '<span class="pl">선별대</span> <b>√((−3)²)</b>의 값은?',
          plates: [
            { label: '3', ok: true },
            { label: '−3', code: 'sqrt-square-abs' },
            { label: '±3', code: 'sqrt-value-vs-roots' },
            { label: '9', note: '(−3)²=9이고, 그 9의 양의 제곱근을 묻는 거예요.' }
          ],
          answer: '3',
          good: '√((−3)²) = 3 — 근호를 벗기면 크기만 남아요'
        }
      ]
    },
    /* ============================================================ ② 쉬움 */
    {
      minutes: '2분',
      tip: '√4 = 2처럼 근호를 벗겨 정수가 되면 유리수예요. √5는 2.23…이라 <b>2.2보다 커요</b> — 2.2²=4.84 &lt; 5.',
      guide: ['① 근호를 벗겨 정수가 되면 유리수', '② √a의 대소는 제곱해서 비교', '③ 분수 모양은 유리수'],
      rounds: [
        {
          kind: 'root', expr: '0.04의 제곱근', mine: 4, decimal: true,
          prompt: '<span class="pl">선별대</span> <b>0.04의 제곱근</b>은?',
          plates: [
            { label: '±0.2', ok: true },
            { label: '±0.02', code: 'decimal-root' },
            { label: '0.2', code: 'roots-count' },
            { label: '±0.4', note: '0.4²=0.16이에요. 0.04가 되지 않아요.' }
          ],
          answer: '±0.2',
          good: '0.04의 제곱근 = ±0.2 — 소수점은 자릿수의 절반'
        },
        {
          kind: 'bin', expr: '무리수 찾기',
          prompt: '<span class="pl">두 칸</span> 네 장 가운데 <b>무리수</b>를 골라 넣기',
          items: [
            { label: '√4', bin: 'rat', note: '√4 = 2 — 근호를 벗기면 정수, 유리수예요' },
            { label: '√7', bin: 'irr', note: '√7은 근호를 벗겨도 정수가 되지 않아요 — 무리수' },
            { label: '0.25', bin: 'rat', note: '0.25 = 1/4 — 분수로 쓸 수 있어요' },
            { label: '1/3', bin: 'rat', note: '분수 모양은 그 자체로 유리수예요' }
          ],
          answer: '√7',
          code: 'irrational-misclass',
          good: '무리수는 √7 하나 — 근호가 남는 것만 무리수'
        },
        {
          kind: 'line', expr: '√5',
          prompt: '<span class="pl">수직선</span> <b>√5</b>를 제자리에 놓기 — 2.2보다 클까?',
          lo: 2, hi: 3, pin: 2.2, answer: '√5 > 2.2',
          miss: '2.2²=4.84 < 5예요. √5는 2.2의 오른쪽에 놓아야 해요.',
          code: 'radical-compare',
          good: '√5 ≈ 2.24 — 2.2의 오른쪽, √5 > 2.2 (2.2²=4.84 < 5)'
        }
      ]
    },
    /* ============================================================ ③ 쉬움 */
    {
      minutes: '3분',
      tip: '곱하면 <b>√(ab)</b>, 나누면 <b>√(a÷b)</b>. √3×√3=√9=3처럼 <b>근호 안 수를 먼저</b> 계산해요.',
      guide: ['① √a×√b = √(ab)', '② 근호 안 제곱수는 꺼내 정리', '③ 나눗셈도 근호 안에서'],
      rounds: [
        {
          kind: 'shoot', expr: '√4 × √9', op: '×',
          prompt: '<span class="pl">탄도</span> <b>√4 × √9</b> — 맞는 결과 캡슐을 쏘세요',
          targets: [
            { label: '6', ok: true },
            { label: '13', code: 'radical-mul-add', note: '근호 안 4+9=13이 아니라 4×9=36이에요. √36=6.' },
            { label: '36', note: '4×9=36은 근호 안 수예요. 근호를 씌운 √36=6으로 정리해요.' },
            { label: '√36', code: 'radical-not-simplified', note: '√36은 아직 근호가 남았어요. 6으로 정리해요.' }
          ],
          answer: '6',
          good: '√4 × √9 = √36 = 6'
        },
        {
          kind: 'shoot', expr: '√3 × √3', op: '×',
          prompt: '<span class="pl">탄도</span> <b>√3 × √3</b> — 맞는 결과 캡슐을 쏘세요',
          targets: [
            { label: '3', ok: true },
            { label: '6', code: 'radical-mul-add', note: '√3+√3이 아니라 √3×√3이에요. 근호 안 3×3=9.' },
            { label: '9', note: '3×3=9는 근호 안 수예요. √9=3으로 정리해요.' },
            { label: '√9', code: 'radical-not-simplified', note: '√9는 아직 근호가 남았어요. 3으로 정리해요.' }
          ],
          answer: '3',
          good: '√3 × √3 = √9 = 3'
        },
        {
          kind: 'shoot', expr: '√8 ÷ √2', op: '÷',
          prompt: '<span class="pl">탄도</span> <b>√8 ÷ √2</b> — 역방향 탄을 맞히세요',
          targets: [
            { label: '2', ok: true },
            { label: '4', code: 'radical-div-raw', note: '8÷2=4를 그대로 쓰면 안 돼요. √4=2예요.' },
            { label: '√4', code: 'radical-not-simplified', note: '√4는 아직 근호가 남았어요. 2로 정리해요.' },
            { label: '6', note: '8÷2는 4예요. 6이 아니에요.' }
          ],
          answer: '2',
          good: '√8 ÷ √2 = √4 = 2'
        }
      ]
    },
    /* ============================================================ ④ 쉬움 */
    {
      minutes: '3분',
      tip: '근호 안에 <b>가장 큰 제곱수</b>가 남아 있으면 아직 안 끝났어요. √32는 16을 꺼내 4√2. 같은 근호가 된 광차끼리만 계수를 더해요.',
      guide: ['① 근호 안 가장 큰 제곱수를 꺼내기', '② 작은 제곱수는 덜 정리됨', '③ 같은 근호만 광차 연결'],
      rounds: [
        {
          kind: 'mine', expr: '√32', n: 32,
          prompt: '<span class="pl">드릴대</span> <b>√32</b> — 가장 큰 제곱수를 꺼내세요',
          shards: [4, 9, 16, 25],
          answer: '4√2',
          code: 'pull-out-incomplete',
          good: '√32 = √(16×2) = 4√2'
        },
        {
          kind: 'mine2', expr: '√8 + √18', op: '+',
          prompt: '<span class="pl">드릴대</span> <b>√8 + √18</b> — 각각 채굴한 뒤 광차를 잇기',
          cards: [
            { expr: '√8', n: 8, shards: [4, 9, 16] },
            { expr: '√18', n: 18, shards: [4, 9, 16] }
          ],
          answer: '5√2',
          code: 'add-radicand',
          good: '√8+√18 = 2√2+3√2 = 5√2'
        }
      ]
    },
    /* ============================================================ ⑤ 쉬움 */
    {
      minutes: '3분',
      tip: '분모가 √2일 때 <b>√2를 위아래에 곱해요</b>. 4/√2 = 4√2/2 = 2√2 — <b>약분까지</b> 해야 끝이에요.',
      guide: ['① 같은 근호끼리 계수를 더하고 빼기', '② 분모·분자에 같은 √ 곱하기', '③ 약분까지 해야 끝'],
      rounds: [
        {
          kind: 'valve', expr: '4/√2', num: 4, rad: 2, reduce: true,
          prompt: '<span class="pl">보스</span> <b>4/√2</b> — 분모의 √를 지우세요',
          answer: '2√2',
          code: 'rationalize-miss',
          good: '4/√2 = 4√2/2 = 2√2'
        },
        {
          kind: 'valve', expr: '1/√2', num: 1, rad: 2, reduce: false,
          prompt: '<span class="pl">보스</span> <b>1/√2</b> — 분모의 √를 지우세요',
          answer: '√2/2',
          code: 'rationalize-miss',
          good: '1/√2 = √2/2'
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

  var TOTAL_EASY = 0;
  STAGES_EASY.forEach(function (st) { TOTAL_EASY += st.rounds.length; });

  /* ------------------------------------------------------------- 생성기 공용 */
  function rnd(n) { return Math.floor(Math.random() * n); }
  function pick(a) { return a[rnd(a.length)]; }
  function shuffle(a) {
    var out = a.slice(), i, j, t;
    for (i = out.length - 1; i > 0; i--) { j = rnd(i + 1); t = out[i]; out[i] = out[j]; out[j] = t; }
    return out;
  }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  function simplify(n) {
    var best = 1, k;
    for (k = 1; k * k <= n; k++) { if (n % (k * k) === 0) best = k * k; }
    var coef = Math.round(Math.sqrt(best));
    return { coef: coef, rad: n / best };
  }
  function radLabel(coef, rad) {
    if (rad === 1) return String(coef);
    if (coef === 1) return '√' + rad;
    return coef + '√' + rad;
  }
  /* 숫자 뒤 조사 — 우리말로 읽었을 때 마지막 자리에 받침이 있으면(0·1·3·6·7·8)
     이/은/을/으로, 없으면(2·4·5·9) 가/는/를/로. 생성 문항 안내문의 '4이·9을·16는' 같은
     조사 오류를 맞추는 데 쓴다. 예: 4가·16이·25가·36이·121이 / 4는·16은·25는. */
  function hasBachi(v) {
    var num = Number(v);
    if (!isFinite(num) || Math.floor(num) !== num) return false;
    var d = Math.abs(num) % 10;
    return d === 0 || d === 1 || d === 3 || d === 6 || d === 7 || d === 8;
  }
  function josa(v, withB, noB) {
    if (!hasBachi(v)) return noB;
    if (withB === '으로' && noB === '로') {
      var d = Math.abs(Number(v)) % 10;
      if (d === 1 || d === 7 || d === 8) return noB;
    }
    return withB;
  }

  /* ------------------------------------------------------------- 생성기 */

  function genRoot() {
    /* k=2면 k²=4와 두 배 2k=4가 같은 숫자라 보기 카드가 두 장 겹쳤다 — k는 3부터(3²~11²) */
    var t = rnd(4), k = 3 + rnd(9), n = k * k;
    if (t === 0) {
      return {
        kind: 'root', expr: '√' + n,
        prompt: '<span class="pl">선별대</span> <b>√' + n + '</b>의 값은?',
        plates: shuffle([
          { label: String(k), ok: true },
          { label: '±' + k, code: 'sqrt-value-vs-roots' },
          { label: String(n), note: '√' + n + josa(n, '은', '는') + ' ' + n + josa(n, '이', '가') + ' 아니라, 제곱해서 ' + n + josa(n, '이', '가') + ' 되는 양수예요.' },
          { label: String(k + k), note: '√' + n + josa(n, '은', '는') + ' ' + k + josa(k, '을', '를') + ' 두 배 한 값(' + (k + k) + ')이 아니에요. 제곱해서 ' + n + josa(n, '이', '가') + ' 되는 수를 찾아요.' }
        ]),
        answer: String(k),
        good: '√' + n + ' = ' + k
      };
    }
    if (t === 1) {
      return {
        kind: 'root', expr: n + '의 제곱근',
        prompt: '<span class="pl">선별대</span> <b>' + n + '의 제곱근</b>은?',
        plates: shuffle([
          { label: '±' + k, ok: true },
          { label: String(k), code: 'roots-count' },
          { label: String(n), note: n + '의 제곱근은 제곱해서 ' + n + josa(n, '이', '가') + ' 되는 수예요.' },
          { label: '±' + n, note: '±' + n + josa(n, '을', '를') + ' 제곱하면 ' + (n * n) + josa(n * n, '이에요', '예요') + '.' }
        ]),
        answer: '±' + k,
        good: n + '의 제곱근 = ±' + k
      };
    }
    if (t === 2) {
      return {
        kind: 'root', expr: '(√' + n + ')²',
        prompt: '<span class="pl">선별대</span> <b>(√' + n + ')²</b>의 값은?',
        plates: shuffle([
          { label: String(n), ok: true },
          { label: String(n * n), code: 'square-of-root' },
          { label: '√' + n, note: '제곱했으니 근호가 벗겨져요.' },
          { label: String(n + n), note: '두 번 더한 값이 아니에요.' }
        ]),
        answer: String(n),
        good: '(√' + n + ')² = ' + n
      };
    }
    return {
      kind: 'root', expr: '√((−' + k + ')²)', mine: n,
      prompt: '<span class="pl">선별대</span> <b>√((−' + k + ')²)</b>의 값은?',
      plates: shuffle([
        { label: String(k), ok: true },
        { label: '−' + k, code: 'sqrt-square-abs' },
        { label: '±' + k, code: 'sqrt-value-vs-roots' },
        { label: String(n), note: '(−' + k + ')²=' + n + '이고, 그 ' + n + '의 양의 제곱근을 묻는 거예요.' }
      ]),
      answer: String(k),
      good: '√((−' + k + ')²) = ' + k
    };
  }

  function genMine(level) {
    var base = pick([2, 3, 5, 6, 7, 10]);
    var sq = pick(level > 2 ? [4, 9, 16, 25, 36, 49] : [4, 9, 16, 25, 36]);
    var n = sq * base;
    if (n > 150) return genMine(level);
    var s = simplify(n);
    var shards = shuffle([4, 9, 16, 25, 36, 49]).slice(0, 4).filter(function (x) { return x !== sq; });
    shards.push(sq);
    return {
      kind: 'mine', expr: '√' + n, n: n,
      prompt: '<span class="pl">드릴대</span> <b>√' + n + '</b> — 가장 큰 제곱수를 꺼내세요',
      shards: shuffle(shards),
      answer: radLabel(s.coef, s.rad),
      code: 'pull-out-incomplete',
      good: '√' + n + ' = √(' + sq + '×' + base + ') = ' + radLabel(s.coef, s.rad)
    };
  }

  function genShoot(level) {
    var div = level >= 3 && rnd(2) === 0;
    if (!div) {
      var a = pick([2, 3, 5, 6, 8, 12, 18]), b = pick([2, 3, 5, 6, 8, 12, 18]);
      if (a === 2 && b === 2) a = 8;   /* 2×2일 때 √(a+b)와 √prod가 같은 √4로 겹치지 않게 */
      /* 정답이 √prod 그대로(제곱수 없음)면 '√prod 그대로' 함정과 겹치므로, 제곱수가 남는 곱으로 */
      if (simplify(a * b).coef === 1) b = 8;
      var prod = a * b;
      if (prod > 150) return genShoot(level);
      var s = simplify(prod);
      var ans = radLabel(s.coef, s.rad);
      var trap = { label: '√' + prod, code: 'radical-not-simplified' };
      return {
        kind: 'shoot', expr: '√' + a + ' × √' + b, op: '×',
        prompt: '<span class="pl">탄도</span> <b>√' + a + ' × √' + b + '</b> — 맞는 결과 캡슐을 쏘세요',
        targets: shuffle([
          { label: ans, ok: true },
          trap,
          { label: '√' + (a + b), code: 'radical-mul-add' },
          { label: String(prod), code: 'radical-not-simplified', note: a + '×' + b + '=' + prod + josa(prod, '은', '는') + ' 근호 안 수예요. √를 다시 씌워요.' }
        ]),
        answer: ans,
        good: '√' + a + ' × √' + b + ' = √' + prod + ' = ' + ans
      };
    }
    var k = pick([2, 3, 4, 5]);
    var r = pick([2, 3, 5]);
    var big = k * k * r;
    if (big > 150) return genShoot(level);
    return {
      kind: 'shoot', expr: '√' + big + ' ÷ √' + r, op: '÷',
      prompt: '<span class="pl">탄도</span> <b>√' + big + ' ÷ √' + r + '</b> — 역방향 탄',
      targets: shuffle([
        { label: String(k), ok: true },
        { label: String(big / r), code: 'radical-div-raw', note: big + '÷' + r + '=' + (big / r) + josa(big / r, '을', '를') + ' 그대로 쓰면 안 돼요. √' + (big / r) + '=' + (big / r === 1 ? 1 : Math.sqrt(big / r)) + josa(big / r === 1 ? 1 : Math.sqrt(big / r), '이에요', '예요') + '.' },
        { label: '√' + (big / r), code: 'radical-not-simplified' },
        { label: String(k + 1), note: '근호 안에서 ' + big + '÷' + r + '=' + (big / r) + josa(big / r, '을', '를') + ' 먼저 해요.' }
      ]),
      answer: String(k),
      good: '√' + big + ' ÷ √' + r + ' = √' + (big / r) + ' = ' + k
    };
  }

  function genValve(level) {
    var r = pick([2, 3, 5]);
    var k = pick([1, 2, 3, 4, 6]);
    var g = gcd(k, r);
    var coef = k / g, den = r / g;
    var ans = den === 1 ? radLabel(coef, r) : (coef === 1 ? '√' + r : coef + '√' + r) + '/' + den;
    return {
      kind: 'valve', expr: k + '/√' + r, num: k, rad: r, reduce: gcd(k, r) > 1,
      prompt: '<span class="pl">보스</span> <b>' + k + '/√' + r + '</b> — 분모의 √를 지우세요',
      answer: ans,
      code: 'rationalize-miss',
      /* 약분이 되는 경우(g>1)에만 뒤에 '= 2√2' 한 단계를 덧붙인다 — 종전에는
         약분이 안 되는 1/√2에서 '√2/2 = √2/2'가 겹치고, 약분이 되는 4/√2에서는
         '= 2√2'가 빠진 '4/√2 = 4√2/2'로 끝났다 */
      good: k + '/√' + r + ' = ' + (k === 1 ? '√' + r : k + '√' + r) + '/' + r + (g > 1 ? ' = ' + ans : '')
    };
  }

  function genLine() {
    var pairs = [
      { a: 2, dec: 1.4 }, { a: 3, dec: 1.7 }, { a: 5, dec: 2.2 }, { a: 6, dec: 2.4 }
    ];
    return lineTask(pick(pairs));
  }

  function lineTask(p) {
    var sq = Math.round(p.dec * p.dec * 100) / 100;
    return {
      kind: 'line', expr: '√' + p.a,
      prompt: '<span class="pl">수직선</span> <b>√' + p.a + '</b>' + josa(p.a, '을', '를') + ' 제자리에 놓기 — ' + p.dec + '보다 클까?',
      lo: Math.floor(p.dec), hi: Math.floor(p.dec) + 1, pin: p.dec,
      answer: '√' + p.a + ' > ' + p.dec,
      miss: p.dec + '²=' + sq + ' < ' + p.a + josa(p.a, '이에요', '예요') + '. √' + p.a + josa(p.a, '은', '는') + ' ' + p.dec + '의 오른쪽에 놓아야 해요.',
      code: 'radical-compare',
      good: '√' + p.a + josa(p.a, '은', '는') + ' ' + p.dec + '보다 오른쪽에 있어요 (' + p.dec + '²=' + sq + ' < ' + p.a + ')'
    };
  }

  function genLineEasy() {
    return lineTask(pick([{ a: 2, dec: 1.4 }, { a: 5, dec: 2.2 }]));
  }

  var POOL = [genRoot, genRoot, genMine, genShoot, genValve, genLine];

  /* ---- 1단계(쉬움) 생성 풀 — 작은 제곱수만, 답은 한 자리 또는 한 자리 계수 ---- */
  function genRootEasy() {
    /* k=2면 4가 두 장 겹치므로 k는 3부터 — 9 ~ 49 */
    var t = rnd(3), k = 3 + rnd(5), n = k * k;
    if (t === 0) {
      return {
        kind: 'root', expr: '√' + n,
        prompt: '<span class="pl">선별대</span> <b>√' + n + '</b>의 값은?',
        plates: shuffle([
          { label: String(k), ok: true },
          { label: '±' + k, code: 'sqrt-value-vs-roots' },
          { label: String(n), note: '√' + n + josa(n, '은', '는') + ' ' + n + josa(n, '이', '가') + ' 아니라, 제곱해서 ' + n + josa(n, '이', '가') + ' 되는 양수예요.' },
          { label: String(k + k), note: '√' + n + josa(n, '은', '는') + ' ' + k + josa(k, '을', '를') + ' 두 배 한 값(' + (k + k) + ')이 아니에요. 제곱해서 ' + n + josa(n, '이', '가') + ' 되는 수를 찾아요.' }
        ]),
        answer: String(k),
        good: '√' + n + ' = ' + k
      };
    }
    if (t === 1) {
      return {
        kind: 'root', expr: n + '의 제곱근',
        prompt: '<span class="pl">선별대</span> <b>' + n + '의 제곱근</b>은?',
        plates: shuffle([
          { label: '±' + k, ok: true },
          { label: String(k), code: 'roots-count' },
          { label: String(n), note: n + '의 제곱근은 제곱해서 ' + n + josa(n, '이', '가') + ' 되는 수예요.' },
          { label: '±' + n, note: '±' + n + josa(n, '을', '를') + ' 제곱하면 ' + (n * n) + josa(n * n, '이에요', '예요') + '.' }
        ]),
        answer: '±' + k,
        good: n + '의 제곱근 = ±' + k
      };
    }
    return {
      kind: 'root', expr: '(√' + n + ')²',
      prompt: '<span class="pl">선별대</span> <b>(√' + n + ')²</b>의 값은?',
      plates: shuffle([
        { label: String(n), ok: true },
        { label: String(n * n), code: 'square-of-root' },
        { label: '√' + n, note: '제곱했으니 근호가 벗겨져요.' },
        { label: String(n + n), note: '두 번 더한 값이 아니에요.' }
      ]),
      answer: String(n),
      good: '(√' + n + ')² = ' + n
    };
  }

  function genShootEasy() {
    var t = rnd(3);
    if (t === 0) {
      /* 같은 근호끼리 곱하기 — √k × √k = k */
      var k = pick([2, 3, 4, 5, 6, 7]);
      var dupk = (k + k === k * k);   /* k=2 → 4가 두 번 나오지 않게 */
      return {
        kind: 'shoot', expr: '√' + k + ' × √' + k, op: '×',
        prompt: '<span class="pl">탄도</span> <b>√' + k + ' × √' + k + '</b> — 맞는 결과 캡슐을 쏘세요',
        targets: shuffle([
          { label: String(k), ok: true },
          { label: String(k + k), code: 'radical-mul-add', note: '√' + k + '+√' + k + josa(k, '이', '가') + ' 아니라 √' + k + '×√' + k + josa(k, '이에요', '예요') + '. 근호 안 ' + k + '×' + k + '=' + (k * k) + '.' },
          dupk ? { label: '±' + k, code: 'sqrt-value-vs-roots', note: '√' + k + '×√' + k + josa(k, '은', '는') + ' 제곱해서 ' + (k * k) + josa(k * k, '이', '가') + ' 되는 양수 하나예요. ±가 아니에요.' }
            : { label: String(k * k), note: k + '×' + k + '=' + (k * k) + josa(k * k, '은', '는') + ' 근호 안 수예요. √' + (k * k) + '=' + k + josa(k, '으로', '로') + ' 정리해요.' },
          { label: '√' + (k * k), code: 'radical-not-simplified', note: '√' + (k * k) + josa(k * k, '은', '는') + ' 아직 근호가 남았어요. ' + k + josa(k, '으로', '로') + ' 정리해요.' }
        ]),
        answer: String(k),
        good: '√' + k + ' × √' + k + ' = √' + (k * k) + ' = ' + k
      };
    }
    if (t === 1) {
      /* 곱해서 제곱수가 되는 두 근호 — √2×√8 = 4, √3×√12 = 6, √4×√9 = 6 */
      var pr = pick([[2, 8], [3, 12], [4, 9], [2, 18]]);
      var a = pr[0], b = pr[1], prod = a * b;
      var s = simplify(prod);
      var ans = radLabel(s.coef, s.rad);
      return {
        kind: 'shoot', expr: '√' + a + ' × √' + b, op: '×',
        prompt: '<span class="pl">탄도</span> <b>√' + a + ' × √' + b + '</b> — 맞는 결과 캡슐을 쏘세요',
        targets: shuffle([
          { label: ans, ok: true },
          { label: '√' + prod, code: 'radical-not-simplified', note: '√' + prod + josa(prod, '은', '는') + ' 아직 근호가 남았어요. ' + ans + josa(ans, '으로', '로') + ' 정리해요.' },
          { label: '√' + (a + b), code: 'radical-mul-add', note: '근호 안 ' + a + '+' + b + '=' + (a + b) + josa(a + b, '이', '가') + ' 아니라 ' + a + '×' + b + '=' + prod + josa(prod, '이에요', '예요') + '.' },
          { label: String(prod), note: a + '×' + b + '=' + prod + josa(prod, '은', '는') + ' 근호 안 수예요. √' + prod + '=' + ans + josa(ans, '으로', '로') + ' 정리해요.' }
        ]),
        answer: ans,
        good: '√' + a + ' × √' + b + ' = √' + prod + ' = ' + ans
      };
    }
    /* 나눗셈 — √(k²r) ÷ √r = k */
    var k2 = pick([2, 3, 4]), r2 = pick([2, 3, 5]);
    var big = k2 * k2 * r2;
    var off2 = (k2 + 2 === big / r2) ? 3 : 2;   /* k=2일 때 k²과 k+2가 같은 4가 되지 않게 */
    return {
      kind: 'shoot', expr: '√' + big + ' ÷ √' + r2, op: '÷',
      prompt: '<span class="pl">탄도</span> <b>√' + big + ' ÷ √' + r2 + '</b> — 역방향 탄',
      targets: shuffle([
        { label: String(k2), ok: true },
        { label: String(big / r2), code: 'radical-div-raw', note: big + '÷' + r2 + '=' + (big / r2) + josa(big / r2, '을', '를') + ' 그대로 쓰면 안 돼요. √' + (big / r2) + '=' + k2 + josa(k2, '이에요', '예요') + '.' },
        { label: '√' + (big / r2), code: 'radical-not-simplified', note: '√' + (big / r2) + josa(big / r2, '은', '는') + ' 아직 근호가 남았어요. ' + k2 + josa(k2, '으로', '로') + ' 정리해요.' },
        { label: String(k2 + off2), note: '근호 안에서 ' + big + '÷' + r2 + '=' + (big / r2) + josa(big / r2, '을', '를') + ' 먼저 해요.' }
      ]),
      answer: String(k2),
      good: '√' + big + ' ÷ √' + r2 + ' = √' + (big / r2) + ' = ' + k2
    };
  }

  function genMineEasy() {
    var n = pick([8, 12, 18, 20, 32]);
    var s = simplify(n);
    var best = s.coef * s.coef;
    var shards = [4, 9, 16, 25].filter(function (x) { return x <= n; });
    if (shards.indexOf(best) < 0) shards.push(best);
    /* 파편이 너무 적으면(√8 → 4 하나) 나머지 제곱수를 빈틈으로 채워 고르는 맛을 남긴다 */
    var extra = shuffle([4, 9, 16, 25].filter(function (x) { return shards.indexOf(x) < 0; }));
    while (shards.length < 4 && extra.length) shards.push(extra.shift());
    return {
      kind: 'mine', expr: '√' + n, n: n,
      prompt: '<span class="pl">드릴대</span> <b>√' + n + '</b> — 가장 큰 제곱수를 꺼내세요',
      shards: shuffle(shards),
      answer: radLabel(s.coef, s.rad),
      code: 'pull-out-incomplete',
      good: '√' + n + ' = √(' + best + '×' + s.rad + ') = ' + radLabel(s.coef, s.rad)
    };
  }

  function genValveEasy() {
    var pr = pick([[4, 2], [6, 3], [1, 2]]);
    var k = pr[0], r = pr[1];
    var g = gcd(k, r);
    var coef = k / g, den = r / g;
    var ans = den === 1 ? radLabel(coef, r) : (coef === 1 ? '√' + r : coef + '√' + r) + '/' + den;
    return {
      kind: 'valve', expr: k + '/√' + r, num: k, rad: r, reduce: g > 1,
      prompt: '<span class="pl">보스</span> <b>' + k + '/√' + r + '</b> — 분모의 √를 지우세요',
      answer: ans,
      code: 'rationalize-miss',
      good: k + '/√' + r + ' = ' + (k === 1 ? '√' + r : k + '√' + r) + '/' + r + (g > 1 ? ' = ' + ans : '')
    };
  }

  /* level 0~2 — easy=true 이면 1단계(쉬움) 생성 풀(작은 제곱수·한 자리 답만) */
  function genTask(level, easy) {
    if (easy) {
      var bagE = level <= 1
        ? [genRootEasy, genRootEasy, genMineEasy, genShootEasy, genLineEasy]
        : [genRootEasy, genShootEasy, genMineEasy, genValveEasy, genLineEasy];
      return pick(bagE)(level);
    }
    var f = (level <= 1) ? (rnd(3) === 0 ? genMine : genRoot) : pick(POOL);
    return f(level);
  }

  global.ARCG1 = {
    unit: 'g3.1',
    gameId: 'radical-mine',
    unitLabel: '중3 수학 · Ⅰ단원 · 실수와 그 계산',
    title: '근호 채굴장',
    titleSub: '√ 컨베이어',
    certLabel: 'G3 UNIT 1 · 근호 채굴장',
    stages: STAGES,
    STAGES_EASY: STAGES_EASY, TOTAL_EASY: TOTAL_EASY, stagesFor: stagesFor, tierInfo: tierInfo, tiers: LEVELS,
    codes: CODES,
    genTask: genTask,
    genRoot: genRoot,
    genMine: genMine,
    genShoot: genShoot,
    genValve: genValve,
    genLine: genLine,
    simplify: simplify,
    radLabel: radLabel,
    hasBachi: hasBachi,
    josa: josa,
    gcd: gcd,
    shuffle: shuffle
  };
})(window);
