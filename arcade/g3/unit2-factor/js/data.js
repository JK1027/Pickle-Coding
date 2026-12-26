/* ==========================================================================
   arcade/g3/unit2-factor/js/data.js — 「전개 크러셔 · 인수분해 머지」 문제 데이터
   중3 수학 Ⅱ단원 · 다항식의 곱셈과 인수분해 (2022 개정)
   기획서 arcade/docs/grade3-plan.md §3.2 의 16문항 · 오개념 15종을 그대로 옮겼다.

   · 스테이지 5개 · 16문항 (3 + 3 + 3 + 3 + 4)
   · 난이도: 2단계(도전)=아래 STAGES 원본 16문항 / 1단계(쉬움)=STAGES_EASY 14문항(개념 확인) + 쉬운 생성 풀
   · 라운드 종류
       crush : 빔 크러셔 — 식 카드에 빔을 쏘면 조각이 흩어지고, 같은 차수 조각이
               겹쳐지며 가운데 항이 뭉친다. 결과 접시를 검산해 성문을 연다. (①②③ · 보스 전개)
       pull  : 조각 수렴 — 식에 맞는 괄호 조각 두 개가 홈에 끼워져 타워가 선다. (④⑤)
       card  : 곱 크러셔 — 두 카드를 부수면 결과 조각 세 개가 나온다. 맞는 것 하나를 고른다. (①②·⑤)
   · 표기 규칙 — 지수는 '^'로 적는다(x^2). 화면에서는 art.js 가 위첨자로 그린다.
   · 오개념 코드(code)는 피드백 문구 · 저장(misses) · 수업 리포트가 함께 쓴다.
   ========================================================================== */
(function (global) {
  'use strict';

  /* 오개념 사전 — 코드 → 이름 + 한 줄 설명 (기획서 §3.2 오개념 코드표 15종) */
  var CODES = {
    'pow-add-mult': { label: '곱셈에서 지수를 곱함', note: '곱할 때는 지수를 더해요. 2+3=5.' },
    'coef-exp-miss': { label: '계수와 지수를 따로 못 봄', note: '계수는 2×3=6, 문자는 x²·x=x³.' },
    'dist-miss': { label: '분배법칙 한 항 누락', note: '2x를 괄호 안 두 항 모두에 곱해요.' },
    'expand-mid-miss': { label: '전개에서 가운데 항 누락', note: '두 수의 합이 가운데 항이에요. 2x+3x=5x.' },
    'square-mid-miss': { label: '완전제곱식의 가운데 항 누락', note: '2ab 항이 빠지면 안 돼요. 2×x×3=6x.' },
    'diff-square-miss': { label: '합과 차의 곱을 제곱으로', note: '같은 수의 합과 차는 가운데 항이 상쇄돼요.' },
    'coef-square-miss': { label: '계수의 제곱 누락', note: '계수도 제곱해요. (2x)²=4x².' },
    'conjugate-miss': { label: '켤레의 곱을 전개해 버림', note: '합과 차의 곱은 제곱의 차로 바로 계산해요. 3−2=1.' },
    'common-factor-miss': { label: '공통인수로 묶은 뒤 남은 항 계산 오류', note: '묶은 뒤 각 항을 공통인수로 나눠요. (−6x)÷3x=−2처럼 부호까지 나눠요.' },
    'common-first-miss': { label: '공통인수를 빼지 않고 끝냄', note: '공통인수를 먼저 빼야 끝까지 인수분해돼요.' },
    'diff-square-factor-miss': { label: '제곱의 차를 완전제곱식으로', note: '제곱 두 개의 차는 (a+b)(a−b)예요.' },
    'perfect-square-miss': { label: '완전제곱식을 일반 인수분해로', note: '곱해서 9, 더해서 6인 두 수는 3과 3뿐이에요.' },
    'sum-product-swap': { label: '합과 곱의 두 수를 바꿈', note: '곱이 끝 항, 합이 가운데 항이에요.' },
    'sign-factor-miss': { label: '두 수의 부호를 반대로', note: '곱이 음수면 두 수의 부호가 달라요.' },
    'formula-modify-miss': { label: '곱셈공식 변형에서 2ab 누락', note: '(a+b)²에서 2ab를 빼요. 25−6=19.' }
  };

  /* ============================================================ 스테이지 ① */
  var S1 = {
    badge: '①', name: '다항식의 곱셈', short: '다항식의 곱셈',
    concept: 'x<sup>m</sup> × x<sup>n</sup> = x<sup>m+n</sup> — 곱하면 지수는 더해지고, 분배법칙은 괄호 안 <b>모든 항</b>에.',
    text: '수정 광산의 <b>성형 공방</b>이 문을 열었어요. 위에서 식 카드가 내려오면 아래 <b>빔 크러셔</b>로 쏘아 부숩니다. 부서진 조각은 차수별로 색이 달라요 — <b>같은 색 조각끼리 겹치면</b> 하나로 뭉칩니다.',
    tip: '<b>x<sup>2</sup> × x<sup>3</sup></b>은 x를 2번·3번 곱한 것 → <b>x<sup>5</sup></b>. <b>2x(x−3)</b>은 2x를 <b>x와 −3 둘 다</b>에 곱해 <b>2x<sup>2</sup>−6x</b>. 조각을 접시에 다 올렸는지 마지막에 검산해요.',
    rounds: [
      { k: 'card', ex: 'x^2 × x^3', ask: '곱 크러셔가 토해 낸 결과 조각 중 맞는 하나를 골라요',
        cards: ['x^5', 'x^6', '5x'], ok: 'x^5', out: 'x^5', code: 'pow-add-mult',
        fb: '곱하면 지수를 더해요. 2+3=5.' },
      { k: 'card', ex: '(2x^2) × (3x)', ask: '곱 크러셔가 토해 낸 결과 조각 중 맞는 하나를 골라요',
        cards: ['6x^3', '6x^2', '5x^3'], ok: '6x^3', out: '6x^3', code: 'coef-exp-miss',
        fb: '계수는 2×3=6, 문자는 x²·x=x³.' },
      { k: 'crush', ex: '2x(x − 3)', ask: '빔으로 카드를 부수고, 조각을 결과 접시에 올려요',
        pieces: [{ k: 'x2', c: 2 }, { k: 'x', c: -6 }],
        ans: { x2: 2, x: -6 }, out: '2x^2 − 6x', code: 'dist-miss',
        fb: '2x를 x와 −3 두 항 모두에 곱했어요.' }
    ]
  };

  /* ============================================================ 스테이지 ② */
  var S2 = {
    badge: '②', name: '곱셈공식 1', short: '곱셈공식 1',
    concept: '(a±b)<sup>2</sup> 은 <b>가운데 항 2ab</b>가 살아 있어야 완성된다.',
    text: '빔이 카드를 <b>네 칸 격자</b>로 흩뿌려요. 같은 차수 조각 두 개를 <b>끌어 겹치면</b> 가운데 항이 뭉치고, 금빛 이음매가 생깁니다. 겹치지 않은 채로는 검산되지 않아요.',
    tip: '<b>(x+3)<sup>2</sup></b>은 (x+3)(x+3) — 조각이 x<sup>2</sup>, 3x, 3x, 9 로 나와요. 3x 두 개를 겹치면 <b>6x</b>. 가운데를 빼먹으면 <b>x<sup>2</sup>+9</b>로 남아 성문이 열리지 않아요.',
    rounds: [
      { k: 'crush', ex: '(x + 2)(x + 3)', ask: '같은 차수 조각을 겹쳐 가운데 항을 뭉쳐요',
        pieces: [{ k: 'x2', c: 1 }, { k: 'x', c: 3 }, { k: 'x', c: 2 }, { k: 'c', c: 6 }],
        ans: { x2: 1, x: 5, c: 6 }, out: 'x^2 + 5x + 6', code: 'expand-mid-miss',
        fb: '가운데 항은 2x+3x=5x예요.' },
      { k: 'crush', ex: '(x + 3)^2', ask: '완전제곱식 — 3x 두 조각을 겹쳐요',
        pieces: [{ k: 'x2', c: 1 }, { k: 'x', c: 3 }, { k: 'x', c: 3 }, { k: 'c', c: 9 }],
        ans: { x2: 1, x: 6, c: 9 }, out: 'x^2 + 6x + 9', code: 'square-mid-miss',
        fb: '2×x×3=6x가 가운데에 남아요.' },
      { k: 'crush', ex: '(x − 4)^2', ask: '부호를 살펴 겹쳐요 — −4x 두 조각',
        pieces: [{ k: 'x2', c: 1 }, { k: 'x', c: -4 }, { k: 'x', c: -4 }, { k: 'c', c: 16 }],
        ans: { x2: 1, x: -8, c: 16 }, out: 'x^2 − 8x + 16', code: 'square-mid-miss',
        fb: '(−4x)+(−4x)=−8x. (x+4)(x−4)와 달라요.' }
    ]
  };

  /* ============================================================ 스테이지 ③ */
  var S3 = {
    badge: '③', name: '곱셈공식 2', short: '곱셈공식 2',
    concept: '합과 차의 곱은 가운데 항이 <b>사라지고</b>, 계수는 <b>계수도 제곱</b>한다.',
    text: '이번 격자에는 <b>부스러기 조각</b>이 섞여 나와요. 값이 틀린 조각은 접시에 올리지 말고 <b>부스러기 통</b>에 버려야 해요. 합과 차의 곱에서는 두 조각이 <b>서로 지워지며 연기로</b> 사라집니다.',
    tip: '<b>(x+2)(x−2)</b> → 2x와 −2x를 겹치면 <b>0</b>이 되어 사라져요. <b>(2x+1)<sup>2</sup></b>은 (2x)<sup>2</sup>=<b>4x<sup>2</sup></b> — 계수 2도 제곱!',
    rounds: [
      { k: 'crush', ex: '(x + 2)(x − 2)', ask: '2x와 −2x를 겹쳐 서로 지우게 해요',
        pieces: [{ k: 'x2', c: 1 }, { k: 'x', c: 2 }, { k: 'x', c: -2 }, { k: 'c', c: -4 }],
        ans: { x2: 1, c: -4 }, out: 'x^2 − 4', code: 'diff-square-miss', needAll: true,
        fb: '가운데 항이 상쇄되어 사라졌어요.' },
      { k: 'crush', ex: '(2x + 1)^2', ask: '부스러기 조각을 가려내고 겹쳐요',
        pieces: [{ k: 'x2', c: 4 }, { k: 'x', c: 2 }, { k: 'x', c: 2 }, { k: 'c', c: 1 }],
        slag: [{ k: 'x2', c: 2, code: 'coef-square-miss' }],
        ans: { x2: 4, x: 4, c: 1 }, out: '4x^2 + 4x + 1', code: 'coef-square-miss',
        fb: '(2x)²=4x², 2×2x×1=4x.' },
      { k: 'crush', ex: '(√3 + √2)(√3 − √2)', ask: '√6 조각을 겹쳐 지우고, 수 두 개를 합쳐요',
        pieces: [{ k: 'c', c: 3 }, { k: 'r6', c: 1 }, { k: 'r6', c: -1 }, { k: 'c', c: -2 }],
        ans: { c: 1 }, out: '1', code: 'conjugate-miss', needAll: true,
        fb: '제곱의 차 — 3−2=1이에요.' }
    ]
  };

  /* ============================================================ 스테이지 ④ */
  var S4 = {
    badge: '④', name: '인수분해 1', short: '인수분해 1',
    concept: '공통인수 → 완전제곱식 → 제곱의 차. <b>먼저 빼야</b> 나머지가 보인다.',
    text: '방향이 반대예요. 이제는 <b>흩어진 항이 짝을 찾아 괄호로 빨려 들어갑니다.</b> 모든 항에 공통인수가 있으면 <b>크레인</b>이 먼저 들어 올려야 조각 수렴이 시작돼요.',
    tip: '<b>3x<sup>2</sup>−6x</b> → 크레인이 <b>3x</b>를 들면 x−2가 남아요. <b>x<sup>2</sup>−25</b>는 제곱 두 개의 차 → <b>(x+5)(x−5)</b>. 같은 조각 두 개를 끼우면 (x−5)<sup>2</sup>이 되어 값이 달라져요.',
    rounds: [
      { k: 'pull', ex: '3x^2 − 6x', ask: '크레인으로 공통인수를 먼저 들어 올려요',
        crane: { opts: [{ lab: '3x', ok: true }, { lab: 'x', ok: false }, { lab: '3', ok: false }],
          lift: '3x', after: '3x(x − 2)', code: 'common-factor-miss' },
        chips: [{ a: 1, b: -2, lab: '(x − 2)', ok: true }, { a: 1, b: -6, lab: '(x − 6)' },
          { a: 1, b: -3, lab: '(x − 3)' }, { a: 1, b: 2, lab: '(x + 2)' }],
        slots: 1, target: { x2: 0, x: 1, c: -2 }, out: '3x(x − 2)', code: 'common-factor-miss',
        fb: '3x로 묶으면 3x²÷3x=x, (−6x)÷3x=−2예요.' },
      { k: 'pull', ex: 'x^2 − 25', ask: '제곱의 차 — 맞는 괄호 두 개를 끼워요',
        chips: [{ a: 1, b: 5, lab: '(x + 5)', ok: true }, { a: 1, b: -5, lab: '(x − 5)', ok: true },
          { a: 1, b: -5, lab: '(x − 5)' }, { a: 1, b: 25, lab: '(x + 25)' }],
        slots: 2, target: { x2: 1, x: 0, c: -25 }, out: '(x + 5)(x − 5)', code: 'diff-square-factor-miss',
        fb: '제곱 두 개의 차는 (a+b)(a−b)예요.' },
      { k: 'pull', ex: 'x^2 + 6x + 9', ask: '곱해서 9, 더해서 6인 두 수를 찾아요',
        chips: [{ a: 1, b: 3, lab: '(x + 3)', ok: true }, { a: 1, b: 3, lab: '(x + 3)', ok: true },
          { a: 1, b: 6, lab: '(x + 6)' }, { a: 1, b: 1, lab: '(x + 1)' }, { a: 1, b: 9, lab: '(x + 9)' }],
        slots: 2, target: { x2: 1, x: 6, c: 9 }, out: '(x + 3)^2', code: 'perfect-square-miss',
        fb: '같은 수 두 번 — (x+3)²이에요.' }
    ]
  };

  /* ============================================================ 스테이지 ⑤ */
  var S5 = {
    badge: '⑤', name: '보스 · 인수분해 2', short: '인수분해 보스',
    concept: 'x<sup>2</sup>+bx+c 는 <b>곱이 c, 합이 b</b>인 두 수. 공식은 <b>변형</b>해서 쓴다.',
    text: '성문 앞 <b>타워</b>가 서 있어요. 한 문제를 풀 때마다 타워가 한 층 올라가고, <b>실수하면 한 층이 무너집니다.</b> 4문제를 버티면 성문이 열려요.',
    tip: '곱이 <b>−6</b>, 합이 <b>−1</b>이면 부호가 다른 두 수 — 큰 수에 −를 붙여요. <b>2x<sup>2</sup>−8</b>은 <b>2를 먼저</b> 빼야 (x+2)(x−2)가 보여요. <b>a+b=5, ab=3</b>이면 a<sup>2</sup>+b<sup>2</sup>=25−6=<b>19</b>.',
    boss: true,
    rounds: [
      { k: 'pull', ex: 'x^2 + 5x + 6', ask: '곱이 6, 합이 5인 두 수를 찾아요',
        chips: [{ a: 1, b: 2, lab: '(x + 2)', ok: true }, { a: 1, b: 3, lab: '(x + 3)', ok: true },
          { a: 1, b: 1, lab: '(x + 1)' }, { a: 1, b: 6, lab: '(x + 6)' }, { a: 1, b: -2, lab: '(x − 2)' }],
        slots: 2, target: { x2: 1, x: 5, c: 6 }, out: '(x + 2)(x + 3)', code: 'sum-product-swap',
        fb: '곱이 6, 합이 5 — 2와 3이에요.' },
      { k: 'pull', ex: 'x^2 − x − 6', ask: '곱이 −6, 합이 −1인 두 수를 찾아요',
        chips: [{ a: 1, b: -3, lab: '(x − 3)', ok: true }, { a: 1, b: 2, lab: '(x + 2)', ok: true },
          { a: 1, b: -2, lab: '(x − 2)' }, { a: 1, b: 3, lab: '(x + 3)' }, { a: 1, b: -6, lab: '(x − 6)' }],
        slots: 2, target: { x2: 1, x: -1, c: -6 }, out: '(x − 3)(x + 2)', code: 'sign-factor-miss',
        fb: '곱이 −6, 합이 −1 — −3과 2예요.' },
      { k: 'pull', ex: '2x^2 − 8', ask: '공통인수를 먼저 빼고, 끝까지 인수분해해요',
        crane: { opts: [{ lab: '2', ok: true }, { lab: 'x', ok: false }, { lab: '2x', ok: false }],
          lift: '2', after: '2(x^2 − 4)', code: 'common-first-miss' },
        chips: [{ a: 1, b: 2, lab: '(x + 2)', ok: true }, { a: 1, b: -2, lab: '(x − 2)', ok: true },
          { a: 2, b: 4, lab: '(2x + 4)' }, { a: 1, b: 4, lab: '(x + 4)' }],
        slots: 2, target: { x2: 1, x: 0, c: -4 }, out: '2(x + 2)(x − 2)', code: 'common-first-miss', prim: true,
        fb: '2를 먼저 빼면 (x+2)(x−2)가 보여요.' },
      { k: 'card', ex: 'a + b = 5, ab = 3', ask: 'a^2 + b^2 의 값 — 맞는 수정을 골라요',
        cards: ['19', '25', '22'], ok: '19', out: '19', code: 'formula-modify-miss',
        fb: '(a+b)²=25에서 2ab=6을 빼요.' }
    ]
  };

  /* ==================================================== 1단계(쉬움) · 2단계(도전)
     2단계(도전)는 위 STAGES 원본 그대로 — 16문항 · 원래 제한 시간 · 보스 4문항.
     1단계(쉬움)는 P2님 기준("어려운 문제 보다는 쉽게 개념 확인하는 정도의 문제")대로
       · 지수법칙·단항식의 곱셈(작은 지수·한 자리 계수)
       · (x+a)(x+b), (x±a)² 의 기본 전개
       · 합과 차의 곱 (x+a)(x−a), 계수 제곱 (2x+1)(2x−1)
       · 공통인수 크레인(2x), 제곱의 차 x²−9, 완전제곱식 x²+4x+4
       · 곱이 c, 합이 b인 두 수(작은 수)
     만 14문항(3+3+3+3+2)으로 묶는다. 큰 계수 (2x²)×(3x), 부스러기 조각 (2x+1)²,
     근호 (√3+√2)(√3−√2), 공통인수+제곱의 차 2x²−8, a²+b² 변형은 2단계에 남긴다.
     보스는 4문항 → 2문항(타워 2층). */
  var STAGES = [S1, S2, S3, S4, S5];
  var LEVELS = [
    { id: 1, name: '1단계', tag: '쉬움', note: '개념 확인 14문항 · 제한 시간 1.5배 · 수정 6개(보스 5개) · 오답 허용 4회 · 보스 2문항' },
    { id: 2, name: '2단계', tag: '도전', note: '기존 16문항 · 원래 제한 시간 · 수정 5개(보스 4개) · 오답 허용 3회 · 보스 4문항' }
  ];

  var EASY = [
    /* ============================================================ ① 쉬움 */
    {
      tip: '<b>x<sup>2</sup> × x<sup>4</sup></b>는 x를 2번·4번 곱한 것 → <b>x<sup>6</sup></b>. <b>3x(x+2)</b>는 3x를 <b>x와 2 둘 다</b>에 곱해 <b>3x<sup>2</sup>+6x</b>.',
      rounds: [
        { k: 'card', ex: 'x^2 × x^4', ask: '곱 크러셔가 토해 낸 결과 조각 중 맞는 하나를 골라요',
          cards: ['x^6', 'x^8', '6x'], ok: 'x^6', out: 'x^6', code: 'pow-add-mult',
          fb: '곱하면 지수를 더해요. 2+4=6.' },
        { k: 'card', ex: '2x × 3x', ask: '곱 크러셔가 토해 낸 결과 조각 중 맞는 하나를 골라요',
          cards: ['6x^2', '6x', '5x^2'], ok: '6x^2', out: '6x^2', code: 'coef-exp-miss',
          fb: '계수는 2×3=6, 문자는 x·x=x².' },
        { k: 'crush', ex: '3x(x + 2)', ask: '빔으로 카드를 부수고, 조각을 결과 접시에 올려요',
          pieces: [{ k: 'x2', c: 3 }, { k: 'x', c: 6 }],
          ans: { x2: 3, x: 6 }, out: '3x^2 + 6x', code: 'dist-miss',
          fb: '3x를 x와 2 두 항 모두에 곱했어요.' }
      ]
    },
    /* ============================================================ ② 쉬움 */
    {
      tip: '<b>(x+2)<sup>2</sup></b>은 (x+2)(x+2) — 조각이 x<sup>2</sup>, 2x, 2x, 4로 나와요. 2x 두 개를 겹치면 <b>4x</b>. 가운데를 빼먹으면 x<sup>2</sup>+4로 남아 성문이 열리지 않아요.',
      rounds: [
        { k: 'crush', ex: '(x + 1)(x + 2)', ask: '같은 차수 조각을 겹쳐 가운데 항을 뭉쳐요',
          pieces: [{ k: 'x', c: 2 }, { k: 'x2', c: 1 }, { k: 'x', c: 1 }, { k: 'c', c: 2 }],
          ans: { x2: 1, x: 3, c: 2 }, out: 'x^2 + 3x + 2', code: 'expand-mid-miss',
          fb: '가운데 항은 2x+x=3x예요.' },
        { k: 'crush', ex: '(x + 2)^2', ask: '완전제곱식 — 2x 두 조각을 겹쳐요',
          pieces: [{ k: 'x2', c: 1 }, { k: 'x', c: 2 }, { k: 'x', c: 2 }, { k: 'c', c: 4 }],
          ans: { x2: 1, x: 4, c: 4 }, out: 'x^2 + 4x + 4', code: 'square-mid-miss',
          fb: '2×x×2=4x가 가운데에 남아요.' },
        { k: 'crush', ex: '(x − 3)^2', ask: '부호를 살펴 겹쳐요 — −3x 두 조각',
          pieces: [{ k: 'x2', c: 1 }, { k: 'x', c: -3 }, { k: 'x', c: -3 }, { k: 'c', c: 9 }],
          ans: { x2: 1, x: -6, c: 9 }, out: 'x^2 − 6x + 9', code: 'square-mid-miss',
          fb: '(−3x)+(−3x)=−6x예요.' }
      ]
    },
    /* ============================================================ ③ 쉬움 */
    {
      text: '이번 격자에서는 같은 차수 조각 두 개가 <b>서로 지워지며 연기로 사라집니다.</b> 합과 차의 곱에서는 가운데 항이 <b>0</b>이 되어 없어져요.',
      tip: '<b>(x+2)(x−2)</b> → 2x와 −2x를 겹치면 <b>0</b>이 되어 사라져요. <b>(2x+1)(2x−1)</b>은 (2x)<sup>2</sup>=<b>4x<sup>2</sup></b> — 계수 2도 제곱!',
      rounds: [
        { k: 'crush', ex: '(x + 2)(x − 2)', ask: '2x와 −2x를 겹쳐 서로 지우게 해요',
          pieces: [{ k: 'x', c: 2 }, { k: 'x2', c: 1 }, { k: 'x', c: -2 }, { k: 'c', c: -4 }],
          ans: { x2: 1, c: -4 }, out: 'x^2 − 4', code: 'diff-square-miss', needAll: true,
          fb: '가운데 항이 상쇄되어 사라졌어요.' },
        { k: 'crush', ex: '(x + 5)(x − 5)', ask: '5x와 −5x를 겹쳐 지우고, 수 두 개를 합쳐요',
          pieces: [{ k: 'x2', c: 1 }, { k: 'x', c: 5 }, { k: 'x', c: -5 }, { k: 'c', c: -25 }],
          ans: { x2: 1, c: -25 }, out: 'x^2 − 25', code: 'diff-square-miss', needAll: true,
          fb: '제곱의 차 — x² − 5² = x² − 25예요.' },
        { k: 'crush', ex: '(2x + 1)(2x − 1)', ask: '계수도 제곱해요 — 2x와 −2x를 겹쳐 지워요',
          pieces: [{ k: 'x2', c: 4 }, { k: 'x', c: 2 }, { k: 'x', c: -2 }, { k: 'c', c: -1 }],
          ans: { x2: 4, c: -1 }, out: '4x^2 − 1', code: 'coef-square-miss', needAll: true,
          fb: '(2x)²=4x², 가운데 항은 2x−2x=0으로 사라져요.' }
      ]
    },
    /* ============================================================ ④ 쉬움 */
    {
      tip: '<b>2x<sup>2</sup>+4x</b> → 크레인이 <b>2x</b>를 들면 x+2가 남아요. <b>x<sup>2</sup>−9</b>는 제곱 두 개의 차 → <b>(x+3)(x−3)</b>. <b>x<sup>2</sup>+4x+4</b>는 같은 수 두 번 → <b>(x+2)<sup>2</sup></b>.',
      rounds: [
        { k: 'pull', ex: '2x^2 + 4x', ask: '크레인으로 공통인수를 먼저 들어 올려요',
          crane: { opts: [{ lab: '2x', ok: true }, { lab: 'x', ok: false }, { lab: '2', ok: false }],
            lift: '2x', after: '2x(x + 2)', code: 'common-factor-miss' },
          chips: [{ a: 1, b: 2, lab: '(x + 2)', ok: true }, { a: 1, b: 4, lab: '(x + 4)' },
            { a: 1, b: -2, lab: '(x − 2)' }, { a: 1, b: 1, lab: '(x + 1)' }],
          slots: 1, target: { x2: 0, x: 1, c: 2 }, out: '2x(x + 2)', code: 'common-factor-miss',
          fb: '2x로 묶으면 2x²÷2x=x, 4x÷2x=2예요.' },
        { k: 'pull', ex: 'x^2 − 9', ask: '제곱의 차 — 맞는 괄호 두 개를 끼워요',
          chips: [{ a: 1, b: 3, lab: '(x + 3)', ok: true }, { a: 1, b: -3, lab: '(x − 3)', ok: true },
            { a: 1, b: 9, lab: '(x + 9)' }, { a: 1, b: -9, lab: '(x − 9)' }],
          slots: 2, target: { x2: 1, x: 0, c: -9 }, out: '(x + 3)(x − 3)', code: 'diff-square-factor-miss',
          fb: '제곱 두 개의 차는 (a+b)(a−b)예요.' },
        { k: 'pull', ex: 'x^2 + 4x + 4', ask: '곱해서 4, 더해서 4인 두 수를 찾아요',
          chips: [{ a: 1, b: 2, lab: '(x + 2)', ok: true }, { a: 1, b: 2, lab: '(x + 2)', ok: true },
            { a: 1, b: 4, lab: '(x + 4)' }, { a: 1, b: 1, lab: '(x + 1)' }, { a: 1, b: -2, lab: '(x − 2)' }],
          slots: 2, target: { x2: 1, x: 4, c: 4 }, out: '(x + 2)^2', code: 'perfect-square-miss',
          fb: '같은 수 두 번 — (x+2)²이에요.' }
      ]
    },
    /* ============================================================ ⑤ 쉬움 */
    {
      text: '성문 앞 <b>타워</b>가 서 있어요. 한 문제를 풀 때마다 타워가 한 층 올라가고, <b>실수하면 한 층이 무너집니다.</b> 2문제를 버티면 성문이 열려요.',
      tip: '곱이 <b>3</b>, 합이 <b>4</b>인 두 수는 1과 3 → <b>(x+1)(x+3)</b>. 곱이 <b>−2</b>, 합이 <b>−1</b>이면 부호가 다른 두 수 — −2와 1이에요.',
      rounds: [
        { k: 'pull', ex: 'x^2 + 4x + 3', ask: '곱이 3, 합이 4인 두 수를 찾아요',
          chips: [{ a: 1, b: 1, lab: '(x + 1)', ok: true }, { a: 1, b: 3, lab: '(x + 3)', ok: true },
            { a: 1, b: 2, lab: '(x + 2)' }, { a: 1, b: 4, lab: '(x + 4)' }, { a: 1, b: -3, lab: '(x − 3)' }],
          slots: 2, target: { x2: 1, x: 4, c: 3 }, out: '(x + 1)(x + 3)', code: 'sum-product-swap',
          fb: '곱이 3, 합이 4 — 1과 3이에요.' },
        { k: 'pull', ex: 'x^2 − x − 2', ask: '곱이 −2, 합이 −1인 두 수를 찾아요',
          chips: [{ a: 1, b: -2, lab: '(x − 2)', ok: true }, { a: 1, b: 1, lab: '(x + 1)', ok: true },
            { a: 1, b: 2, lab: '(x + 2)' }, { a: 1, b: -1, lab: '(x − 1)' }, { a: 1, b: -3, lab: '(x − 3)' }],
          slots: 2, target: { x2: 1, x: -1, c: -2 }, out: '(x − 2)(x + 1)', code: 'sign-factor-miss',
          fb: '곱이 −2, 합이 −1 — −2와 1이에요.' }
      ]
    }
  ];

  function makeEasy(st, i) {
    var e = EASY[i];
    var out = {};
    Object.keys(st).forEach(function (k) { out[k] = st[k]; });
    if (e) {
      ['rounds', 'tip', 'text', 'concept'].forEach(function (k) {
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

  /* ---- 1단계(쉬움) 생성 풀 — 타임어택·무한·챌린지용 개념 확인 변형 ----
     한 개념씩, 작은 계수·작은 수만. 각 문항의 _si 는 사이드 개념 카드용 스테이지 번호. */
  var EASY_POOL = [
    /* ① 다항식의 곱셈 */
    { k: 'card', ex: 'x^3 × x^2', ask: '곱 크러셔가 토해 낸 결과 조각 중 맞는 하나를 골라요',
      cards: ['x^5', 'x^6', '5x'], ok: 'x^5', out: 'x^5', code: 'pow-add-mult',
      fb: '곱하면 지수를 더해요. 3+2=5.', _si: 0 },
    { k: 'card', ex: '3x × 2x^2', ask: '곱 크러셔가 토해 낸 결과 조각 중 맞는 하나를 골라요',
      cards: ['6x^3', '6x^2', '5x^3'], ok: '6x^3', out: '6x^3', code: 'coef-exp-miss',
      fb: '계수는 3×2=6, 문자는 x·x²=x³.', _si: 0 },
    { k: 'crush', ex: '2x(x + 4)', ask: '빔으로 카드를 부수고, 조각을 결과 접시에 올려요',
      pieces: [{ k: 'x2', c: 2 }, { k: 'x', c: 8 }],
      ans: { x2: 2, x: 8 }, out: '2x^2 + 8x', code: 'dist-miss',
      fb: '2x를 x와 4 두 항 모두에 곱했어요.', _si: 0 },
    { k: 'crush', ex: '4(x − 2)', ask: '빔으로 카드를 부수고, 조각을 결과 접시에 올려요',
      pieces: [{ k: 'x', c: 4 }, { k: 'c', c: -8 }],
      ans: { x: 4, c: -8 }, out: '4x − 8', code: 'dist-miss',
      fb: '4를 x와 −2 두 항 모두에 곱했어요.', _si: 0 },
    /* ② 곱셈공식 1 */
    { k: 'card', ex: '(x + 1)^2', ask: '곱 크러셔가 토해 낸 결과 조각 중 맞는 하나를 골라요',
      cards: ['x^2 + 2x + 1', 'x^2 + 1', 'x^2 + x + 1'], ok: 'x^2 + 2x + 1', out: 'x^2 + 2x + 1', code: 'square-mid-miss',
      fb: '가운데 항 2×x×1=2x를 넣어요.', _si: 1 },
    { k: 'crush', ex: '(x + 1)(x + 3)', ask: '같은 차수 조각을 겹쳐 가운데 항을 뭉쳐요',
      pieces: [{ k: 'x2', c: 1 }, { k: 'x', c: 3 }, { k: 'x', c: 1 }, { k: 'c', c: 3 }],
      ans: { x2: 1, x: 4, c: 3 }, out: 'x^2 + 4x + 3', code: 'expand-mid-miss',
      fb: '가운데 항은 3x+x=4x예요.', _si: 1 },
    { k: 'crush', ex: '(x − 1)^2', ask: '부호를 살펴 겹쳐요 — −x 두 조각',
      pieces: [{ k: 'x2', c: 1 }, { k: 'x', c: -1 }, { k: 'x', c: -1 }, { k: 'c', c: 1 }],
      ans: { x2: 1, x: -2, c: 1 }, out: 'x^2 − 2x + 1', code: 'square-mid-miss',
      fb: '(−x)+(−x)=−2x예요.', _si: 1 },
    /* ③ 곱셈공식 2 */
    { k: 'card', ex: '(x + 4)(x − 4)', ask: '곱 크러셔가 토해 낸 결과 조각 중 맞는 하나를 골라요',
      cards: ['x^2 − 16', 'x^2 + 16', 'x^2 − 8x − 16'], ok: 'x^2 − 16', out: 'x^2 − 16', code: 'diff-square-miss',
      fb: '합과 차의 곱은 가운데 항이 사라져요.', _si: 2 },
    { k: 'crush', ex: '(x + 6)(x − 6)', ask: '6x와 −6x를 겹쳐 서로 지우게 해요',
      pieces: [{ k: 'x2', c: 1 }, { k: 'x', c: 6 }, { k: 'x', c: -6 }, { k: 'c', c: -36 }],
      ans: { x2: 1, c: -36 }, out: 'x^2 − 36', code: 'diff-square-miss', needAll: true,
      fb: '가운데 항 6x−6x=0이 되어 사라져요.', _si: 2 },
    { k: 'crush', ex: '(2x + 3)(2x − 3)', ask: '계수도 제곱해요 — 6x와 −6x를 겹쳐 지워요',
      pieces: [{ k: 'x2', c: 4 }, { k: 'x', c: 6 }, { k: 'x', c: -6 }, { k: 'c', c: -9 }],
      ans: { x2: 4, c: -9 }, out: '4x^2 − 9', code: 'coef-square-miss', needAll: true,
      fb: '(2x)²=4x², 가운데 항은 사라져요.', _si: 2 },
    /* ④ 인수분해 1 */
    { k: 'pull', ex: '5x^2 + 10x', ask: '크레인으로 공통인수를 먼저 들어 올려요',
      crane: { opts: [{ lab: '5x', ok: true }, { lab: '5', ok: false }, { lab: 'x', ok: false }],
        lift: '5x', after: '5x(x + 2)', code: 'common-factor-miss' },
      chips: [{ a: 1, b: 2, lab: '(x + 2)', ok: true }, { a: 1, b: 5, lab: '(x + 5)' },
        { a: 1, b: 10, lab: '(x + 10)' }, { a: 1, b: -2, lab: '(x − 2)' }],
      slots: 1, target: { x2: 0, x: 1, c: 2 }, out: '5x(x + 2)', code: 'common-factor-miss',
      fb: '5x로 묶으면 5x²÷5x=x, 10x÷5x=2예요.', _si: 3 },
    { k: 'pull', ex: 'x^2 − 16', ask: '제곱의 차 — 맞는 괄호 두 개를 끼워요',
      chips: [{ a: 1, b: 4, lab: '(x + 4)', ok: true }, { a: 1, b: -4, lab: '(x − 4)', ok: true },
        { a: 1, b: 16, lab: '(x + 16)' }, { a: 1, b: -8, lab: '(x − 8)' }],
      slots: 2, target: { x2: 1, x: 0, c: -16 }, out: '(x + 4)(x − 4)', code: 'diff-square-factor-miss',
      fb: '제곱 두 개의 차 — (x+4)(x−4)예요.', _si: 3 },
    { k: 'pull', ex: 'x^2 + 8x + 16', ask: '곱해서 16, 더해서 8인 두 수를 찾아요',
      chips: [{ a: 1, b: 4, lab: '(x + 4)', ok: true }, { a: 1, b: 4, lab: '(x + 4)', ok: true },
        { a: 1, b: 2, lab: '(x + 2)' }, { a: 1, b: 8, lab: '(x + 8)' }],
      slots: 2, target: { x2: 1, x: 8, c: 16 }, out: '(x + 4)^2', code: 'perfect-square-miss',
      fb: '곱해서 16, 더해서 8인 두 수는 4와 4예요.', _si: 3 },
    /* ⑤ 인수분해 2 */
    { k: 'card', ex: 'x^2 + 7x + 12', ask: '곱 크러셔가 토해 낸 결과 조각 중 맞는 하나를 골라요',
      cards: ['(x + 3)(x + 4)', '(x + 2)(x + 6)', '(x + 1)(x + 12)'], ok: '(x + 3)(x + 4)', out: '(x + 3)(x + 4)', code: 'sum-product-swap',
      fb: '곱이 12, 합이 7 — 3과 4예요.', _si: 4 },
    { k: 'pull', ex: 'x^2 + 6x + 8', ask: '곱이 8, 합이 6인 두 수를 찾아요',
      chips: [{ a: 1, b: 2, lab: '(x + 2)', ok: true }, { a: 1, b: 4, lab: '(x + 4)', ok: true },
        { a: 1, b: 1, lab: '(x + 1)' }, { a: 1, b: 8, lab: '(x + 8)' }, { a: 1, b: -2, lab: '(x − 2)' }],
      slots: 2, target: { x2: 1, x: 6, c: 8 }, out: '(x + 2)(x + 4)', code: 'sum-product-swap',
      fb: '곱이 8, 합이 6 — 2와 4예요.', _si: 4 },
    { k: 'pull', ex: 'x^2 − 4x + 3', ask: '곱이 3, 합이 −4인 두 수를 찾아요',
      chips: [{ a: 1, b: -1, lab: '(x − 1)', ok: true }, { a: 1, b: -3, lab: '(x − 3)', ok: true },
        { a: 1, b: 1, lab: '(x + 1)' }, { a: 1, b: 3, lab: '(x + 3)' }, { a: 1, b: -4, lab: '(x − 4)' }],
      slots: 2, target: { x2: 1, x: -4, c: 3 }, out: '(x − 1)(x − 3)', code: 'sign-factor-miss',
      fb: '곱이 3, 합이 −4 — −1과 −3이에요.', _si: 4 }
  ];

  /* 챌린지 5문항 — 단계별 대표 함정 문항 */
  var CHALLENGE_KEYS = {
    1: ['x^2 × x^4', '(x + 2)^2', '(x + 5)(x − 5)', '2x^2 + 4x', 'x^2 + 4x + 3'],
    2: ['(x + 3)^2', '(2x + 1)^2', '(√3 + √2)(√3 − √2)', 'x^2 + 6x + 9', 'x^2 − x − 6']
  };

  /* 선택지·조각 순서 섞기 — 고정 문항의 정답이 늘 첫 번째 자리에 오지 않게 엔진이 쓴다 */
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ------------------------------------------------------------- 게임 메타 */
  var DATA = {
    unit: 'g3.2',
    gameId: 'factor-merge',
    title: '전개 크러셔 · 인수분해 머지',
    subtitle: '다항식의 곱셈과 인수분해',
    unitLabel: '중3 · Ⅱ단원 다항식의 곱셈과 인수분해',
    grade: '중3',
    sound: 'arcade.g3.sound',
    stages: STAGES,
    STAGES_EASY: STAGES_EASY, TOTAL_EASY: TOTAL_EASY,
    stagesFor: stagesFor, tierInfo: tierInfo, tiers: LEVELS,
    easyPool: EASY_POOL, challengeKeys: CHALLENGE_KEYS, shuffle: shuffle,
    codes: CODES
  };

  global.ARC3U2 = DATA;
})(window);
