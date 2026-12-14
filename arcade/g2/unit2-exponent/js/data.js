/* ==========================================================================
   arcade/g2/unit2-exponent/js/data.js — 「지수 합체 · 다항식 레시피 공방」 문제 데이터
   중2 수학 2단원 · 식의 계산 (2022 개정) · 기획서 arcade/docs/grade2-plan.md §3.2
   · 스테이지 5개 · 17문항 (3 + 3 + 4 + 3 + 4)
   · 라운드 종류
       fuse  : 같은 밑 카드를 끌어 겹쳐 지수 합체 · 거듭제곱 틀 · 나눗셈 접시 (①②)
       lane  : 계수 줄 · 문자 줄 두 줄 조리대 (③)
       plate : 동류항 접시 — 같은 항끼리 한 접시, 괄호는 부호 스탬프로 열기 (④)
       laser : 괄호 앞 계수 레이저 — 안쪽 모든 항을 통과해야 (③⑩ · ⑤)
   · 표기 규칙 — 지수는 '^'로 적는다(a^5). 화면에서는 art.js 가 위첨자로 그린다.
   · 오개념 코드(code)는 피드백 문구 · 저장(misses) · 수업 리포트가 함께 쓴다.
   ========================================================================== */
(function (global) {
  'use strict';

  /* 오개념 사전 — 코드 → 이름 + 한 줄 설명 (기획서 §3.2 오개념 코드표 14종) */
  var CODES = {
    'pow-add-mult': { label: '곱셈에서 지수를 곱함', note: '곱할 때는 지수를 더해요. 2+3=5번 곱한 것과 같아요.' },
    'pow-div-sub': { label: '나눗셈에서 지수를 나눔', note: '나눗셈은 지수를 빼요. 6−2=4.' },
    'pow-power-mult': { label: '거듭제곱에서 지수를 더함', note: '괄호 밖 지수는 안쪽 지수에 곱해요. 2×3=6.' },
    'invisible-exponent': { label: 'x의 지수 1 누락', note: 'x는 x^1이에요. 지수 1을 빠뜨리지 마세요.' },
    'coef-power': { label: '계수의 거듭제곱 누락', note: '계수 2도 세 번 곱해요. 2×2×2=8.' },
    'coef-only': { label: '계수만 곱하고 지수 방치', note: '계수는 계수끼리 3×2, 문자는 문자끼리 x²·x = x³.' },
    'minus-paren': { label: '괄호 앞 − 배분 누락', note: '−는 안쪽 모든 항의 부호를 바꿔요.' },
    'dist-miss': { label: '분배법칙 한 항 누락', note: '2를 x와 3 둘 다에 곱해요.' },
    'div-first-only': { label: '나눗셈을 첫 항에만', note: '뒤 항 4x도 2x로 나눠야 해요.' },
    'neg-neg-product': { label: '음수끼리 곱의 부호', note: '음수끼리 곱하면 부호는 +예요.' },
    'like-term-power': { label: '동류항을 더하며 차수를 올림', note: '더할 때는 차수가 그대로예요. 5개+3개=8개.' },
    'sign-sub': { label: '계수 뺄셈의 부호', note: '4−7=−3이에요.' },
    'paren-plus': { label: '괄호 앞 +에서 부호를 바꿈', note: '괄호 앞이 +면 안쪽 부호는 그대로예요.' },
    'neg-dist-sign': { label: '음수 배분의 부호 반전 누락', note: '−3×(−2)=+6이에요.' }
  };

  /* ============================================================ 스테이지 ① */
  var S1 = {
    badge: '①', name: '지수 곱셈', short: '지수 곱셈',
    concept: 'a<sup>m</sup> × a<sup>n</sup> = a<sup>m+n</sup> — 곱하면 지수는 더해진다.',
    text: '공방 2호점의 첫 주문은 <b>같은 밑의 카드 두 장</b>이에요. 두 카드를 <b>끌어 겹치면</b> 하나로 타오르고, 지수 자리만 비어 있어요. <b>몇 번 곱했는지</b> 세어 지수 탁자를 넣으세요.',
    tip: '<b>a<sup>2</sup> × a<sup>3</sup></b>은 a를 2번 곱한 것과 3번 곱한 것 — 합쳐서 <b>a<sup>5</sup></b>. 오른쪽 <b>거듭제곱 틀</b>에 넣으면 지수가 곱해져요(그건 (a<sup>2</sup>)<sup>3</sup>일 때).',
    rounds: [
      { k: 'fuse', ex: 'a^2 × a^3', ask: '두 카드를 합체 접시에 겹쳐요', tool: 'mul',
        pieces: ['a^2', 'a^3'], frame: 3, frameRes: 'a^6', frameCode: 'pow-add-mult',
        out: 'a^5', tickets: ['5', '6', '8'], ok: '5', code: 'pow-add-mult' },
      { k: 'fuse', ex: 'x^4 × x', ask: '두 카드를 합체 접시에 겹쳐요', tool: 'mul',
        pieces: ['x^4', 'x'], frame: 1, frameRes: 'x^4', frameCode: 'invisible-exponent',
        out: 'x^5', tickets: ['5', '4', '8'], ok: '5', code: 'invisible-exponent' },
      { k: 'fuse', ex: 'x^3 × x^4', ask: '두 카드를 합체 접시에 겹쳐요', tool: 'mul',
        pieces: ['x^3', 'x^4'], frame: 4, frameRes: 'x^12', frameCode: 'pow-add-mult',
        out: 'x^7', tickets: ['7', '12', '8'], ok: '7', code: 'pow-add-mult' }
    ]
  };

  /* ============================================================ 스테이지 ② */
  var S2 = {
    badge: '②', name: '지수 나눗셈 · 거듭제곱', short: '나눗셈·거듭제곱',
    concept: 'a<sup>m</sup> ÷ a<sup>n</sup> = a<sup>m−n</sup>, (a<sup>m</sup>)<sup>n</sup> = a<sup>mn</sup> — 나누면 빼고, 틀에 넣으면 곱한다.',
    text: '나눗셈 접시에는 <b>나뉘는 카드</b>가 먼저 앉아 있어요. 나누는 카드를 그 위로 끌어 놓으면 지수가 <b>빠져나가요</b>. 거듭제곱은 오른쪽 <b>틀</b>에 카드를 넣어요 — 틀의 지수는 안쪽 지수에 곱해져요.',
    tip: '<b>a<sup>6</sup> ÷ a<sup>2</sup></b> → 지수 6−2=<b>4</b>. <b>(a<sup>2</sup>)<sup>3</sup></b> → 2×3=<b>6</b>. <b>(2a)<sup>3</sup></b>은 계수 2도 세 번 곱해 <b>8a<sup>3</sup></b>.',
    rounds: [
      { k: 'fuse', ex: 'a^6 ÷ a^2', ask: '나눗셈 접시에 나누는 카드를 올려요', tool: 'div',
        pieces: ['a^6', 'a^2'], seat: 0,
        wrong: { mul: { res: 'a^8', code: 'pow-div-sub', note: '나눗셈인데 지수를 더했어요.' } },
        out: 'a^4', tickets: ['4', '3', '8'], ok: '4', code: 'pow-div-sub' },
      { k: 'fuse', ex: '(a^2)^3', ask: '거듭제곱 틀에 카드를 넣어요', tool: 'pow',
        pieces: ['a^2'], frame: 3,
        out: 'a^6', tickets: ['6', '5', '8'], ok: '6', code: 'pow-power-mult' },
      { k: 'fuse', ex: '(2a)^3', ask: '거듭제곱 틀에 카드를 넣어요', tool: 'pow',
        pieces: ['2a'], frame: 3,
        out: '8a^3', cards: ['8a^3', '2a^3', '6a^3'], ok: '8a^3', code: 'coef-power' }
    ]
  };

  /* ============================================================ 스테이지 ③ */
  var S3 = {
    badge: '③', name: '단항식 곱 · 나눗셈', short: '단항식 곱셈',
    concept: '계수는 계수끼리, 문자는 문자끼리 — 두 줄로 나눠 놓고 보면 보인다.',
    text: '조리대가 <b>두 줄</b>이에요. <b>계수 줄</b>에는 수 카드를, <b>문자 줄</b>에는 문자 카드를 밀어 넣으세요. 줄마다 따로 계산하고, 마지막에 한 카드로 합쳐져요.',
    tip: '<b>3x<sup>2</sup> × 2x</b> → 계수 줄 3×2=6, 문자 줄 x<sup>2</sup>·x=x<sup>3</sup> → <b>6x<sup>3</sup></b>. 나눗셈은 같은 줄에서 빼기.',
    rounds: [
      { k: 'lane', ex: '3x^2 × 2x', ask: '계수 줄과 문자 줄에 카드를 나눠 넣어요', op: 'mul',
        pieces: ['3', 'x^2', '2', 'x'],
        coef: { ok: '6', tickets: ['6', '5', '−6'], code: 'coef-only' },
        letter: { ok: 'x^3', tickets: ['x^3', 'x^2', 'x^6'], code: 'coef-only' },
        card: '6x^3', code: 'coef-only' },
      { k: 'lane', ex: '12x^4 ÷ 4x^2', ask: '계수 줄과 문자 줄에 카드를 나눠 넣어요', op: 'div',
        pieces: ['12', 'x^4', '4', 'x^2'],
        coef: { ok: '3', tickets: ['3', '8', '48'], code: 'pow-div-sub' },
        letter: { ok: 'x^2', tickets: ['x^2', 'x^6', 'x^3'], code: 'pow-div-sub' },
        card: '3x^2', code: 'pow-div-sub' },
      { k: 'lane', ex: '(−2a) × (−3a^2)', ask: '부호부터 확인하고 두 줄에 나눠 넣어요', op: 'mul',
        pieces: ['−2', 'a', '−3', 'a^2'],
        coef: { ok: '6', tickets: ['6', '−6', '5'], code: 'neg-neg-product' },
        letter: { ok: 'a^3', tickets: ['a^3', 'a^2', 'a^6'], code: 'coef-only' },
        card: '6a^3', code: 'neg-neg-product' },
      { k: 'laser', ex: '(6x^2 + 4x) ÷ 2x', ask: '나누는 2x를 괄호 안 모든 항에 통과시켜요',
        head: '', groups: [{ coef: '2x', op: 'div', terms: ['6x^2', '4x'] }],
        out: '3x + 2', cards: ['3x + 2', '3x + 4', '3x^2 + 2'], ok: '3x + 2', code: 'div-first-only' }
    ]
  };

  /* ============================================================ 스테이지 ④ */
  var S4 = {
    badge: '④', name: '다항식 덧 · 뺄셈', short: '동류항',
    concept: '같은 항끼리만 한 접시에 담긴다 — 더해도 차수는 그대로.',
    text: '재료 벨트에서 흘러온 항을 <b>동류항 접시</b>에 담아요. 문자 부분이 같은 항끼리 <b>끌어 겹치면</b> 한 덩어리로 묶이고, 종류가 다르면 튕겨 나가요. 괄호 카드는 <b>부호 스탬프</b>를 눌러 열어요.',
    tip: '<b>5x + 3x</b>는 x가 5개+3개 → <b>8x</b>. 차수는 그대로! <b>3x+(x−2)</b>는 괄호 앞 +라서 안쪽 부호가 그대로예요.',
    rounds: [
      { k: 'plate', ex: '5x + 3x', ask: '같은 항끼리 한 접시에 담아요',
        pieces: ['5x', '3x'],
        cards: ['8x', '8x^2', '15x^2'], ok: '8x', code: 'like-term-power' },
      { k: 'plate', ex: '4a − 7a', ask: '같은 항끼리 한 접시에 담아요',
        pieces: ['4a', '−7a'],
        cards: ['−3a', '3a', '−21a^2'], ok: '−3a', code: 'sign-sub' },
      { k: 'plate', ex: '3x + (x − 2)', ask: '괄호 카드를 부호 스탬프로 열어요',
        pieces: ['3x'], paren: { sign: '+', terms: ['x', '−2'] },
        cards: ['4x − 2', '4x + 2', '2x − 2'], ok: '4x − 2', code: 'paren-plus' }
    ]
  };

  /* ============================================================ 스테이지 ⑤ */
  var S5 = {
    badge: '⑤', name: '최종 조리 · 오븐 보스', short: '오븐 보스',
    concept: '괄호 앞 계수는 안쪽 모든 항에 조사한다 — 하나라도 빠지면 문이 열리지 않는다.',
    text: '오븐이 스스로 불을 붙였어요. <b>괄호 앞 계수</b>를 잡고 안쪽 <b>모든 항</b>을 지나가며 조사하세요. 하나라도 빠뜨리면 그 항은 회색으로 남고, 오븐 문이 <b>한 단씩 잠겨요</b>.',
    tip: '<b>2(x+3)</b> → 2를 x와 3 <b>둘 다</b>에. <b>−3(a−2)</b> → −3×(−2)=<b>+6</b>. 남은 항은 접시에서 합쳐요.',
    boss: true,
    rounds: [
      { k: 'laser', ex: '3x − (x − 2)', ask: '괄호 앞 −를 안쪽 모든 항에 조사해요',
        head: '3x', groups: [{ coef: '−', op: 'mul', terms: ['x', '−2'] }],
        out: '2x + 2', cards: ['2x + 2', '2x − 2', '4x + 2'], ok: '2x + 2', code: 'minus-paren' },
      { k: 'laser', ex: '2(x + 3)', ask: '괄호 앞 2를 안쪽 모든 항에 조사해요',
        head: '', groups: [{ coef: '2', op: 'mul', terms: ['x', '3'] }],
        out: '2x + 6', cards: ['2x + 6', '2x + 3', '2x − 6'], ok: '2x + 6', code: 'dist-miss' },
      { k: 'laser', ex: '−3(a − 2)', ask: '음수 계수도 안쪽 모든 항에 조사해요',
        head: '', groups: [{ coef: '−3', op: 'mul', terms: ['a', '−2'] }],
        out: '−3a + 6', cards: ['−3a + 6', '−3a − 6', '−3a + 2'], ok: '−3a + 6', code: 'neg-dist-sign' },
      { k: 'laser', ex: '2(x + 3) − 3(x − 1)', ask: '두 괄호를 차례로 조사해요',
        head: '', groups: [
          { coef: '2', op: 'mul', terms: ['x', '3'] },
          { coef: '−3', op: 'mul', terms: ['x', '−1'] }
        ],
        out: '−x + 9', cards: ['−x + 9', 'x + 9', '−x + 3'], ok: '−x + 9', code: 'minus-paren' }
    ]
  };

  /* ------------------------------------------------------------- 게임 메타 */
  var DATA = {
    unit: 'g2.2',
    gameId: 'exponent-recipe',
    title: '지수 합체 · 다항식 레시피 공방',
    subtitle: '식의 계산',
    unitLabel: '중2 · 2단원 식의 계산',
    grade: '중2',
    sound: 'arcade.g2.sound',
    stages: [S1, S2, S3, S4, S5],
    codes: CODES
  };

  global.ARC2 = DATA;
})(window);
