/* ==========================================================================
   2단원 · 정수와 유리수 — 외계인 침공 · 부호 게이트
   data.js — 스테이지 5 · 게이트 41 · 보스 31문제 · 오개념 코드
   --------------------------------------------------------------------------
   출제 원칙(설정집 §3.1): 한두 자리 정수, 분모 2·3·4·6 분수, 한 자리 소수.
   게이트는 "지금 분대 숫자에 적용되는 식"이다. 두 게이트 중 결과가 더 큰 쪽이 정답.
   · op 게이트  : {op:'+', x:5}          →  n + 5          라벨 "+5"
   · 식 게이트  : {expr:'{n} − 3×(−2)'}  →  식을 그대로 계산  라벨 "12 − 3×(−2)"
   라벨과 값이 어긋나지 않도록 식 게이트는 같은 문자열을 파서로 계산한다.
   ========================================================================== */
(function (global) {
  'use strict';

  var GAME = {
    id: 'sign-survival',
    unit: 2,
    title: '외계인 침공 · 부호 게이트',
    subtitle: '중1 수학 2단원 · 정수와 유리수',
    tagline: '부호는 방향 — 더 커지는 게이트로 외계 군단을 돌파하고, 모선의 실드를 식으로 깬다',
    rounds: 41,
    bossRounds: 31
  };

  /* ---------------------------------------------------------------- 오개념 */
  var MISS = {
    'neg-add-sign': {
      label: '음수를 더할 때의 방향',
      note: '+(−a)와 −a는 둘 다 왼쪽으로 a만큼. 빼는 것과 음수를 더하는 것은 같은 방향입니다.',
      line: '오늘은 <b>+(−a)는 왼쪽으로 a</b>만큼이라는 것만 짚어 주세요.'
    },
    'minus-minus': {
      label: '−(−a)의 부호',
      note: '−(−a) = +a. 빼기가 두 번 겹치면 방향이 두 번 뒤집힙니다.',
      line: '오늘은 <b>−(−a) = +a</b>를 수직선에서 두 번 뒤집기로 보여 주세요.'
    },
    'neg-mult-sign': {
      label: '음수 곱셈의 부호',
      note: '(−)×(+)는 (−). 부호가 한 번만 뒤집힙니다.',
      line: '오늘은 <b>음수×양수는 음수</b>라는 것만 확인해 주세요.'
    },
    'neg-neg-product': {
      label: '(−)×(−)의 부호',
      note: '(−)×(−)는 (+). 부호가 두 번 뒤집히면 양수가 됩니다.',
      line: '오늘은 <b>(−)×(−) = +</b>를 두 번 뒤집기로 설명해 주세요.'
    },
    'neg-div-sign': {
      label: '음수 나눗셈의 부호',
      note: '나눗셈도 곱셈과 같은 부호 규칙입니다. (−)÷(−)는 (+).',
      line: '오늘은 <b>나눗셈의 부호 규칙은 곱셈과 같다</b>만 짚어 주세요.'
    },
    'div-fraction': {
      label: '분수로 나누기',
      note: '÷(1/2) = ×2. 나누는 수의 역수를 곱합니다.',
      line: '오늘은 <b>÷(1/2) = ×2</b>, <b>÷0.5 = ×2</b>만 다시 짚어 주세요.'
    },
    'mul-fraction': {
      label: '분수 곱하기',
      note: '×(1/2)는 절반, ÷2와 같습니다. 곱한다고 늘지 않습니다.',
      line: '오늘은 <b>×(1/2) = ÷2</b>를 한 번만 확인해 주세요.'
    },
    'rational-mul': {
      label: '유리수 곱셈의 부호',
      note: '부호를 먼저 정하고, 분자끼리·분모끼리 곱합니다.',
      line: '오늘은 <b>유리수도 부호를 먼저 정한다</b>만 짚어 주세요.'
    },
    'fraction-sum': {
      label: '분모가 다른 분수의 덧셈',
      note: '분모가 다르면 통분해서 계산합니다. −1/2 + 1/3 = −3/6 + 2/6.',
      line: '오늘은 <b>통분한 뒤 분자끼리 더한다</b>만 확인해 주세요.'
    },
    'abs-value': {
      label: '절댓값의 부호',
      note: '|−6| = 6이지만 −|−6| = −6. 앞에 붙은 부호는 남습니다.',
      line: '오늘은 <b>−|−6| = −6</b>처럼 앞의 부호가 남는다는 것만 짚어 주세요.'
    },
    'pow-sign': {
      label: '(−2)² 과 −2²',
      note: '(−2)² = +4, −2² = −4. 괄호 안의 음수까지 제곱되는지가 다릅니다.',
      line: '오늘은 <b>(−2)² = 4, −2² = −4</b>를 나란히 써 주세요.'
    },
    'order-mixed': {
      label: '혼합계산의 순서',
      note: '곱셈·나눗셈을 먼저, 덧셈·뺄셈을 나중에 계산합니다.',
      line: '오늘은 <b>곱셈 먼저, 덧셈 나중</b>만 표시해 가며 풀어 주세요.'
    },
    'neg-compare': {
      label: '음수의 대소 비교',
      note: '수직선에서 오른쪽이 큽니다. −1/2 < −1/3, −7 < −3.',
      line: '오늘은 <b>수직선에서 오른쪽이 크다</b>만 다시 짚어 주세요.'
    },
    'zero-trap': {
      label: '0이 되는 계산',
      note: '0을 곱하거나 0이 되면 분대가 사라집니다. 0은 가장 작은 결과입니다.',
      line: '오늘은 <b>0을 곱하면 0</b>이라는 것만 확인해 주세요.'
    },
    'one-trap': {
      label: '1을 곱하면 그대로',
      note: '1을 곱해도 값은 늘지 않습니다.',
      line: '오늘은 <b>×1은 그대로</b>라는 것만 짚어 주세요.'
    },
    'zero-add': {
      label: '0을 더하면 그대로',
      note: '0을 더해도 분대는 늘지 않습니다. 게이트를 지나도 화력은 그대로입니다.',
      line: '오늘은 <b>0을 더해도 그대로</b>라는 것만 확인해 주세요.'
    },
    'zero-div': {
      label: '0을 나누면 0',
      note: '0을 0이 아닌 수로 나누면 0입니다. 나누는 수가 음수여도 0입니다.',
      line: '오늘은 <b>0 ÷ (−5) = 0</b>처럼 0은 그대로 0이라는 것만 짚어 주세요.'
    }
  };

  /* ------------------------------------------------------------ 수 표기/계산 */
  function isFrac(x) { return x && typeof x === 'object' && typeof x.a === 'number' && typeof x.b === 'number'; }

  function fracVal(x) { return x.a / x.b; }

  function fmt(n) {
    if (!isFinite(n)) return '0';
    var r = Math.round(n * 1000) / 1000;
    if (Math.abs(r - Math.round(r)) < 1e-9) return String(Math.round(r));
    return String(r);
  }

  function disp(n) { return fmt(n).replace(/-/g, '−'); }

  /* 게이트 식 파서 — + − × ÷, 괄호, 소수, ² 만 지원. eval은 쓰지 않는다. */
  var cache = {};
  function makeEval(src) {
    if (cache[src]) return cache[src];
    var s = src.replace(/\s+/g, '');
    var i = 0;
    function fail() { throw new Error('bad expr: ' + src + ' @' + i); }
    function num() {
      var st = i;
      while (i < s.length && /[0-9.]/.test(s[i])) i++;
      if (st === i) fail();
      return parseFloat(s.slice(st, i));
    }
    function primary() {
      if (s[i] === '(') { i++; var v = expr(); if (s[i] !== ')') fail(); i++; return v; }
      if (s[i] === '|') { i++; var w = expr(); if (s[i] !== '|') fail(); i++; return Math.abs(w); }
      return num();
    }
    var SUPN = { '²': 2, '³': 3, '⁴': 4, '⁵': 5 };
    function power() {
      var v = primary();
      while (SUPN[s[i]]) {
        var e = SUPN[s[i++]];
        var b = v;
        for (var k = 1; k < e; k++) v *= b;
      }
      return v;
    }
    function unary() {
      if (s[i] === '-' || s[i] === '−') { i++; return -unary(); }
      return power();
    }
    function term() {
      var v = unary();
      for (;;) {
        var c = s[i];
        if (c === '*' || c === '×') { i++; v *= unary(); }
        else if (c === '/' || c === '÷') { i++; v /= unary(); }
        else if (c === '(' || (c >= '0' && c <= '9')) { v *= unary(); } /* 3(−2) */
        else break;
      }
      return v;
    }
    function expr() {
      var v = term();
      for (;;) {
        var c = s[i];
        if (c === '+') { i++; v += term(); }
        else if (c === '-' || c === '−') { i++; v -= term(); }
        else break;
      }
      return v;
    }
    var fn = function (n) {
      i = 0;
      var src2 = s.replace(/\{n\}/g, '(' + n + ')');
      var saved = s; s = src2;
      try {
        var v = expr();
        if (i < s.length) fail();
        return v;
      } finally { s = saved; }
    };
    cache[src] = fn;
    return fn;
  }

  function gateLabel(g, n) {
    if (g.expr) return g.expr.replace(/\{n\}/g, disp(n)).replace(/\s+/g, ' ');
    var x = isFrac(g.x) ? g.x : null;
    var neg = x ? x.a < 0 : g.x < 0;
    var abs = x ? Math.abs(x.a) + '/' + x.b : fmt(Math.abs(g.x));
    if (g.op === '+' || g.op === '-') {
      if (g.op === '+' && !neg) return '+' + abs;
      if (g.op === '+' && neg) return '+(−' + abs + ')';
      if (g.op === '-' && !neg) return '−' + abs;
      return '−(−' + abs + ')';
    }
    var sign = g.op === '×' || g.op === '*' ? '×' : '÷';
    if (neg) return sign + '(−' + abs + ')';
    if (x || abs.indexOf('.') >= 0) return sign + '(' + abs + ')';
    return sign + abs;
  }

  function gateVal(g, n) {
    if (g.expr) return makeEval(g.expr)(n);
    var x = isFrac(g.x) ? fracVal(g.x) : g.x;
    if (g.op === '+') return n + x;
    if (g.op === '-') return n - x;
    if (g.op === '*' || g.op === '×') return n * x;
    return n / x;
  }

  /* ---------------------------------------------------------------- 스테이지 */
  /* 게이트 라운드: L(왼쪽 레인) · R(오른쪽 레인). 값이 더 큰 쪽이 정답.
     각 게이트의 miss = 그 게이트를 골랐을 때 짚어 줄 오개념 코드. */
  var STAGES = [
    /* ================================================================== ① */
    {
      id: 's1', badge: '①', name: '튜토리얼 · 부호는 방향',
      concept: '<b>+</b>는 오른쪽, <b>−</b>는 왼쪽. 분대 숫자도 수직선 위를 움직입니다.',
      intro: '외계 군단이 몰려옵니다. 교량 위 두 에너지 장벽 중 <b>분대가 더 커지는 쪽</b>으로 붙어 <b>사격으로 깨부수고</b> 지나가세요. 장벽에 적힌 식은 지금 분대 숫자에 그대로 적용됩니다.',
      tip: '화면을 좌우로 드래그 · ← → 꾹 · 1 2 — 장벽을 계속 쏘면 숫자가 +1씩 올라갑니다!',
      recap: '부호는 값이 아니라 <b>방향</b>입니다. +(+)는 오른쪽, +(−)는 왼쪽.',
      minutes: '3분', start: 10, supplyEvery: 3,
      /* 1단계(쉬움) — 한 자리 정수 덧셈·뺄셈과 −(−a)·절댓값 한 번만. 문항 수·실드 4겹은 그대로. */
      easy: {
        boss: [
          { q: '(−3) + 5', a: 2, opts: [{ v: -2, code: 'neg-add-sign' }, { v: -8, code: 'neg-add-sign' }, { v: 8, code: 'neg-add-sign' }] },
          { q: '−4 + (−2)', a: -6, opts: [{ v: 6, code: 'neg-add-sign' }, { v: -2, code: 'neg-add-sign' }, { v: 2, code: 'neg-add-sign' }] },
          { q: '6 − (−2)', a: 8, opts: [{ v: 4, code: 'minus-minus' }, { v: -8, code: 'minus-minus' }, { v: -4, code: 'minus-minus' }] },
          { q: '|−4| + 3', a: 7, opts: [{ v: -7, code: 'abs-value' }, { v: 1, code: 'abs-value' }, { v: -1, code: 'abs-value' }] }
        ]
      },
      rounds: [
        { L: { op: '+', x: 5, miss: 'neg-add-sign' }, R: { op: '-', x: 5, miss: 'neg-add-sign' } },
        { L: { op: '+', x: 3, miss: 'neg-add-sign' }, R: { op: '+', x: 7, miss: 'neg-add-sign' } },
        { L: { op: '+', x: -4, miss: 'neg-add-sign' }, R: { op: '+', x: -9, miss: 'neg-add-sign' } },
        { L: { op: '+', x: 12, miss: 'neg-add-sign' }, R: { op: '-', x: 3, miss: 'neg-add-sign' } },
        { L: { op: '+', x: -6, miss: 'neg-add-sign' }, R: { op: '+', x: 2, miss: 'neg-add-sign' } },
        { L: { op: '+', x: 9, miss: 'neg-add-sign' }, R: { op: '+', x: 0, miss: 'zero-add' } },
        { L: { op: '+', x: -2, miss: 'neg-add-sign' }, R: { op: '+', x: -8, miss: 'neg-add-sign' } },
        { L: { op: '+', x: 4, miss: 'neg-add-sign' }, R: { op: '+', x: 6, miss: 'neg-add-sign' } }
      ],
      boss: {
        name: '보스 · 꼬마 외계인 대장',
        intro: '모선의 실드에 적힌 식의 값을 고르세요. 정답 탄환만이 실드를 깹니다.',
        hp: 4,
        questions: [
          { q: '(−3) + 8', a: 5, opts: [{ v: -5, code: 'neg-add-sign' }, { v: 11, code: 'neg-add-sign' }, { v: -11, code: 'neg-add-sign' }] },
          { q: '−6 + (−4)', a: -10, opts: [{ v: 10, code: 'neg-add-sign' }, { v: -2, code: 'neg-add-sign' }, { v: 2, code: 'neg-add-sign' }] },
          { q: '7 − (−3)', a: 10, opts: [{ v: 4, code: 'minus-minus' }, { v: -10, code: 'minus-minus' }, { v: -4, code: 'minus-minus' }] },
          { q: '|−5| + (−8)', a: -3, opts: [{ v: 3, code: 'abs-value' }, { v: 13, code: 'abs-value' }, { v: -13, code: 'abs-value' }] }
        ]
      }
    },

    /* ================================================================== ② */
    {
      id: 's2', badge: '②', name: '정수 덧셈·뺄셈',
      concept: '<b>−(−a) = +a</b>. 빼기가 두 번 겹치면 방향이 두 번 뒤집힙니다.',
      intro: '이번 구간에는 <b>−(−4)</b>처럼 부호가 겹친 장벽이 나옵니다. 괄호 앞의 빼기를 방향으로 바꿔 계산하고, 유리한 쪽 장벽을 사격으로 깨세요.',
      tip: '−(−a)는 +a. 절댓값 |−6|은 0에서 떨어진 거리 6.',
      recap: '−(−a) = +a, −|−6| = −6. 겹친 부호를 하나씩 방향으로 바꾸면 됩니다.',
      minutes: '4분', start: 8, supplyEvery: 3,
      /* 1단계(쉬움) — 한 자리 정수의 −(−a)·절댓값·대소비교만. 두 자리(−12 같은)와 |a|−|b|는 뺐다. */
      easy: {
        boss: [
          { q: '−3 − (−5)', a: 2, opts: [{ v: -8, code: 'minus-minus' }, { v: 8, code: 'minus-minus' }, { v: -2, code: 'minus-minus' }] },
          { q: '2 − 6', a: -4, opts: [{ v: 4, code: 'neg-add-sign' }, { v: -8, code: 'neg-add-sign' }, { v: 8, code: 'neg-add-sign' }] },
          { q: '−5 − (−5)', a: 0, opts: [{ v: -10, code: 'minus-minus' }, { v: 10, code: 'minus-minus' }, { v: 5, code: 'minus-minus' }] },
          { q: '−6과 −2 중 더 큰 수', a: -2, opts: [{ v: -6, code: 'neg-compare' }, { v: 6, code: 'neg-compare' }, { v: 2, code: 'neg-compare' }] },
          { q: '|−5| − 2', a: 3, opts: [{ v: -3, code: 'abs-value' }, { v: 7, code: 'abs-value' }, { v: -7, code: 'abs-value' }] }
        ]
      },
      rounds: [
        { L: { op: '-', x: -4, miss: 'minus-minus' }, R: { op: '+', x: -4, miss: 'minus-minus' } },
        { L: { op: '-', x: 9, miss: 'neg-add-sign' }, R: { op: '+', x: 9, miss: 'neg-add-sign' } },
        { L: { op: '-', x: -7, miss: 'minus-minus' }, R: { op: '-', x: 7, miss: 'minus-minus' } },
        { L: { expr: '{n} + |−6|', miss: 'abs-value' }, R: { expr: '{n} − |−6|', miss: 'abs-value' } },
        { L: { op: '-', x: -2, miss: 'minus-minus' }, R: { op: '+', x: -2, miss: 'minus-minus' } },
        { L: { op: '-', x: 5, miss: 'minus-minus' }, R: { op: '-', x: -5, miss: 'minus-minus' } },
        { L: { op: '+', x: -8, miss: 'neg-add-sign' }, R: { op: '+', x: 8, miss: 'neg-add-sign' } },
        { L: { expr: '{n} − |−3|', miss: 'abs-value' }, R: { expr: '{n} + |−3|', miss: 'abs-value' } }
      ],
      boss: {
        name: '보스 · 실드 크리처',
        intro: '에너지 실드의 식을 계산해 정답 탄환을 쏘세요. 부호가 겹친 식이 나옵니다.',
        hp: 5,
        questions: [
          { q: '−4 − (−9)', a: 5, opts: [{ v: -13, code: 'minus-minus' }, { v: 13, code: 'minus-minus' }, { v: -5, code: 'minus-minus' }] },
          { q: '2 − 8', a: -6, opts: [{ v: 6, code: 'neg-add-sign' }, { v: -10, code: 'neg-add-sign' }, { v: 10, code: 'neg-add-sign' }] },
          { q: '−12 − (−12)', a: 0, opts: [{ v: -24, code: 'minus-minus' }, { v: 24, code: 'minus-minus' }, { v: 12, code: 'minus-minus' }] },
          { q: '−7과 −3 중 더 큰 수', a: -3, opts: [{ v: -7, code: 'neg-compare' }, { v: 7, code: 'neg-compare' }, { v: 3, code: 'neg-compare' }] },
          { q: '|−7| − |−4|', a: 3, opts: [{ v: 11, code: 'abs-value' }, { v: -3, code: 'abs-value' }, { v: 7, code: 'abs-value' }] }
        ]
      }
    },

    /* ================================================================== ③ */
    {
      id: 's3', badge: '③', name: '곱셈·나눗셈',
      concept: '<b>(−)×(−) = +</b>. 부호가 두 번 뒤집히면 양수가 됩니다.',
      intro: '장벽이 <b>×2</b>, <b>÷(−3)</b>처럼 곱셈·나눗셈으로 바뀝니다. 부호를 먼저 정하고, 이득인 쪽 장벽을 사격으로 깨고 지나가세요.',
      tip: '부호를 먼저! (−)×(−)=+, (−)÷(−)=+. 바닥의 톱니·전기 가시는 부술 수 없으니 레인을 바꿔 피하세요.',
      recap: '곱셈·나눗셈은 부호를 먼저 정합니다. ÷(1/2) = ×2.',
      minutes: '4분', start: 6, supplyEvery: 3,
      /* 1단계(쉬움) — 분수·나눗셈으로 값이 반으로/3분의 1로 쪼개지는 식을 걷어내고,
         부호만 보고 1~2초에 판단되는 정수 식으로 바꾼다. 개념은 그대로(부호 규칙·0 트랩·÷(1/2)=×2). */
      easy: {
        rounds: [
          { L: { op: '×', x: 3, miss: 'neg-mult-sign' }, R: { op: '×', x: -3, miss: 'neg-mult-sign' } },
          { L: { op: '×', x: -1, miss: 'neg-mult-sign' }, R: { op: '×', x: 2, miss: 'neg-mult-sign' } },
          { L: { op: '÷', x: -1, miss: 'neg-div-sign' }, R: { op: '÷', x: 1, miss: 'neg-div-sign' } },
          { L: { expr: '{n} × 1', miss: 'one-trap' }, R: { expr: '{n} ÷ (1/2)', miss: 'div-fraction' } },
          { L: { op: '×', x: 0, miss: 'zero-trap' }, R: { op: '+', x: 6, miss: 'zero-trap' } },
          { L: { op: '÷', x: 1, miss: 'neg-div-sign' }, R: { op: '÷', x: -1, miss: 'neg-div-sign' } },
          { L: { op: '×', x: 2, miss: 'neg-mult-sign' }, R: { op: '×', x: -1, miss: 'neg-mult-sign' } },
          { L: { op: '×', x: -5, miss: 'neg-mult-sign' }, R: { op: '×', x: -1, miss: 'neg-mult-sign' } }
        ],
        /* 1단계(쉬움) 보스 — 구구단 범위 2항 곱셈·나눗셈과 0 나눗셈만. 3항 곱셈·(−48)÷6은 뺐다. */
        boss: [
          { q: '(−3) × (−4)', a: 12, opts: [{ v: -12, code: 'neg-neg-product' }, { v: -7, code: 'neg-neg-product' }, { v: 7, code: 'neg-neg-product' }] },
          { q: '(−18) ÷ 3', a: -6, opts: [{ v: 6, code: 'neg-div-sign' }, { v: -15, code: 'neg-div-sign' }, { v: 15, code: 'neg-div-sign' }] },
          { q: '(−2) × 5', a: -10, opts: [{ v: 10, code: 'neg-mult-sign' }, { v: -7, code: 'neg-mult-sign' }, { v: 7, code: 'neg-mult-sign' }] },
          { q: '0 ÷ (−4)', a: 0, opts: [{ v: -4, code: 'zero-div' }, { v: 4, code: 'zero-div' }, { v: 1, code: 'zero-div' }] },
          { q: '(−1) × (−1)', a: 1, opts: [{ v: -1, code: 'neg-neg-product' }, { v: -2, code: 'neg-neg-product' }, { v: 2, code: 'neg-neg-product' }] }
        ]
      },
      rounds: [
        { L: { op: '×', x: 3, miss: 'neg-mult-sign' }, R: { op: '×', x: -3, miss: 'neg-mult-sign' } },
        { L: { op: '×', x: -1, miss: 'neg-mult-sign' }, R: { op: '×', x: 2, miss: 'neg-mult-sign' } },
        { L: { op: '÷', x: -3, miss: 'neg-div-sign' }, R: { op: '÷', x: 3, miss: 'neg-div-sign' } },
        { L: { op: '×', x: { a: 1, b: 2 }, miss: 'mul-fraction' }, R: { op: '÷', x: { a: 1, b: 2 }, miss: 'div-fraction' } },
        { L: { op: '×', x: -2, miss: 'neg-mult-sign' }, R: { op: '+', x: 3, miss: 'neg-mult-sign' } },
        { L: { op: '×', x: 0, miss: 'zero-trap' }, R: { op: '+', x: 6, miss: 'zero-trap' } },
        { L: { op: '÷', x: { a: 1, b: 3 }, miss: 'div-fraction' }, R: { op: '×', x: { a: 1, b: 3 }, miss: 'div-fraction' } },
        { L: { op: '÷', x: 2, miss: 'neg-div-sign' }, R: { op: '÷', x: -2, miss: 'neg-div-sign' } }
      ],
      boss: {
        name: '보스 · 쌍둥이 크리처',
        intro: '두 크리처가 에너지 실드를 겹쳤습니다. 식의 값을 골라 하나씩 깨세요.',
        hp: 5,
        questions: [
          { q: '(−3) × (−7)', a: 21, opts: [{ v: -21, code: 'neg-neg-product' }, { v: -10, code: 'neg-neg-product' }, { v: 10, code: 'neg-neg-product' }] },
          { q: '(−48) ÷ 6', a: -8, opts: [{ v: 8, code: 'neg-div-sign' }, { v: -42, code: 'neg-div-sign' }, { v: 42, code: 'neg-div-sign' }] },
          { q: '(−2) × 5 × (−1)', a: 10, opts: [{ v: -10, code: 'neg-neg-product' }, { v: -7, code: 'neg-neg-product' }, { v: 7, code: 'neg-neg-product' }] },
          { q: '0 ÷ (−5)', a: 0, opts: [{ v: -5, code: 'zero-div' }, { v: 5, code: 'zero-div' }, { v: 1, code: 'zero-div' }] },
          { q: '(−1) × (−1) × (−1)', a: -1, opts: [{ v: 1, code: 'neg-mult-sign' }, { v: 3, code: 'neg-mult-sign' }, { v: -3, code: 'neg-mult-sign' }] }
        ]
      }
    },

    /* ================================================================== ④ */
    {
      id: 's4', badge: '④', name: '혼합계산·유리수',
      concept: '곱셈·나눗셈을 먼저, <b>÷(1/2) = ×2</b>. 이제 게이트에 식이 통째로 적힙니다.',
      intro: '장벽에 <b>12 − 3×(−2)</b>처럼 식이 적혀 있습니다. 식을 계산한 값이 새 분대 숫자가 됩니다. 두 식을 모두 계산해 더 큰 쪽으로 붙어 사격으로 깨세요.',
      tip: '곱셈 먼저 → 부호 → 분수는 역수 곱. 장벽에 쏟아부으면 식에 +보너스가 붙습니다.',
      recap: '혼합계산은 곱셈·나눗셈 먼저. 유리수도 부호를 먼저 정합니다.',
      minutes: '4분', start: 12, supplyEvery: 3,
      /* 1단계(쉬움) — 식은 그대로 읽되 한 번에 한 개념만: 곱을 먼저 계산하고 부호만 보면 되는
         수로 맞췄다. ÷(1/2)=×2, (−2)²/−2², −(−a) 함정은 남긴다. 결과는 언제나 정수. */
      easy: {
        rounds: [
          { L: { expr: '{n} + 2×(−3)', miss: 'order-mixed' }, R: { expr: '{n} − 2×(−3)', miss: 'order-mixed' } },
          { L: { expr: '{n} ÷ (1/2)', miss: 'div-fraction' }, R: { expr: '{n} − 2', miss: 'div-fraction' } },
          { L: { expr: '{n} + (−2)×3', miss: 'neg-mult-sign' }, R: { expr: '{n} + 2×3', miss: 'neg-mult-sign' } },
          { L: { expr: '{n} + (−3)²', miss: 'pow-sign' }, R: { expr: '{n} + (−3²)', miss: 'pow-sign' } },
          { L: { expr: '{n} + (−1/2)×8', miss: 'rational-mul' }, R: { expr: '{n} − (−1/2)×8', miss: 'rational-mul' } },
          { L: { expr: '{n} + (−2)²', miss: 'pow-sign' }, R: { expr: '{n} − (−2)²', miss: 'pow-sign' } },
          { L: { expr: '{n} ÷ (−1)', miss: 'neg-div-sign' }, R: { expr: '{n} + 1', miss: 'neg-div-sign' } },
          { L: { expr: '{n} − 4×(−2)', miss: 'order-mixed' }, R: { expr: '{n} + 4×(−2)', miss: 'order-mixed' } }
        ],
        /* 1단계(쉬움) 보스 — 한 문제당 한 개념. 분수 통분(−1/2+1/4)은 빼고 부호·거듭제곱·
           간단한 정수 나눗셈·소수×정수·쉬운 2항 혼합만 남겼다. 실드 7겹은 그대로. */
        boss: [
          { q: '(−2)² − 1', a: 3, opts: [{ v: -5, code: 'pow-sign' }, { v: 5, code: 'pow-sign' }, { v: -3, code: 'pow-sign' }] },
          { q: '−2² + 5', a: 1, opts: [{ v: 9, code: 'pow-sign' }, { v: -9, code: 'pow-sign' }, { v: -1, code: 'pow-sign' }] },
          { q: '(−12) ÷ (−3)', a: 4, opts: [{ v: -4, code: 'neg-div-sign' }, { v: 36, code: 'neg-div-sign' }, { v: -36, code: 'neg-div-sign' }] },
          { q: '2 × (−3) + 4', a: -2, opts: [{ v: 2, code: 'order-mixed' }, { v: -10, code: 'order-mixed' }, { v: 10, code: 'order-mixed' }] },
          { q: '8 ÷ (−2)', a: -4, opts: [{ v: 4, code: 'neg-div-sign' }, { v: -16, code: 'neg-div-sign' }, { v: 16, code: 'neg-div-sign' }] },
          { q: '(−1) × (−7)', a: 7, opts: [{ v: -7, code: 'neg-neg-product' }, { v: 8, code: 'neg-neg-product' }, { v: -8, code: 'neg-neg-product' }] },
          { q: '(−0.5) × (−4)', a: 2, opts: [{ v: -2, code: 'rational-mul' }, { v: 8, code: 'rational-mul' }, { v: -8, code: 'rational-mul' }] }
        ]
      },
      rounds: [
        { L: { expr: '{n} + 2×(−3)', miss: 'order-mixed' }, R: { expr: '{n} − 2×(−3)', miss: 'order-mixed' } },
        { L: { expr: '{n} ÷ (1/2)', miss: 'div-fraction' }, R: { expr: '{n} × (1/2)', miss: 'div-fraction' } },
        { L: { expr: '{n} + (−1/2)×8', miss: 'rational-mul' }, R: { expr: '{n} − (−1/2)×8', miss: 'rational-mul' } },
        { L: { expr: '{n} − (−2)×3', miss: 'minus-minus' }, R: { expr: '{n} + (−2)×3', miss: 'minus-minus' } },
        { L: { expr: '{n} × 0.5', miss: 'mul-fraction' }, R: { expr: '{n} ÷ 0.5', miss: 'div-fraction' } },
        { L: { expr: '{n} + (−3)²', miss: 'pow-sign' }, R: { expr: '{n} + (−3²)', miss: 'pow-sign' } },
        { L: { expr: '{n} ÷ 3', miss: 'neg-div-sign' }, R: { expr: '{n} ÷ (−3)', miss: 'neg-div-sign' } },
        { L: { expr: '{n} + (−2)²', miss: 'pow-sign' }, R: { expr: '{n} − (−2)²', miss: 'pow-sign' } }
      ],
      boss: {
        name: '보스 · 거대 크리처',
        intro: '실드의 식은 혼합계산입니다. 순서와 부호를 확인하고 발사하세요.',
        hp: 7,
        questions: [
          { q: '(−2)² − 3', a: 1, opts: [{ v: -7, code: 'pow-sign' }, { v: 7, code: 'pow-sign' }, { v: -1, code: 'order-mixed' }] },
          { q: '−2² + 6', a: 2, opts: [{ v: 10, code: 'pow-sign' }, { v: -10, code: 'pow-sign' }, { v: -2, code: 'pow-sign' }] },
          { q: '(−12) ÷ (−3) × (−2)', a: -8, opts: [{ v: 8, code: 'neg-div-sign' }, { v: 2, code: 'neg-div-sign' }, { v: -2, code: 'neg-div-sign' }] },
          { q: '−1/2 + 1/3', a: -1 / 6, opts: [{ v: 1 / 6, code: 'fraction-sum' }, { v: -5 / 6, code: 'fraction-sum' }, { v: 5 / 6, code: 'fraction-sum' }] },
          { q: '3 − 4 × (−2)', a: 11, opts: [{ v: 2, code: 'order-mixed' }, { v: -5, code: 'order-mixed' }, { v: -11, code: 'order-mixed' }] },
          { q: '8 ÷ (−1/2)', a: -16, opts: [{ v: 16, code: 'div-fraction' }, { v: -4, code: 'div-fraction' }, { v: 4, code: 'div-fraction' }] },
          { q: '(−0.5) × (−6)', a: 3, opts: [{ v: -3, code: 'rational-mul' }, { v: 6, code: 'rational-mul' }, { v: -6, code: 'rational-mul' }] }
        ]
      }
    },

    /* ================================================================== ⑤ */
    {
      id: 's5', badge: '⑤', name: '보스전 · 오개념 총집합',
      concept: '<b>(−2)²</b>과 <b>−2²</b>, <b>−1/2</b>과 <b>−1/3</b>. 오개념만 모았습니다.',
      intro: '최종 보스입니다. 장벽에도, 모선 실드에도 그동안 배운 오개념이 전부 나옵니다. 실드는 10겹 — 식을 끝까지 읽고, 이득인 장벽을 깨며 나아가세요.',
      tip: '괄호 위치, 연산 순서, 음수 대소 — 세 가지만 확인하면 됩니다.',
      recap: '(완료) 오개념을 피하는 것이 곧 실력입니다.',
      minutes: '5분', start: 12, supplyEvery: 3,
      /* 1단계(쉬움) — 함정은 그대로 두되 한 문제에 하나씩. 통분·2단계 암산이 필요한 식은 뺐다. */
      easy: {
        rounds: [
          { L: { expr: '{n} + (−2)²', miss: 'pow-sign' }, R: { expr: '{n} + (−2²)', miss: 'pow-sign' } },
          { L: { expr: '{n} × (−1)', miss: 'neg-mult-sign' }, R: { expr: '{n} × 1', miss: 'neg-mult-sign' } },
          { L: { expr: '{n} − (−1)', miss: 'minus-minus' }, R: { expr: '{n} ÷ (−1)', miss: 'neg-div-sign' } },
          { L: { expr: '{n} + (−|−6|)', miss: 'abs-value' }, R: { expr: '{n} − (−|−6|)', miss: 'abs-value' } },
          { L: { expr: '{n} + (−5)×(−2)', miss: 'neg-neg-product' }, R: { expr: '{n} − (−5)×(−2)', miss: 'neg-neg-product' } },
          { L: { expr: '{n} + (−4)', miss: 'neg-add-sign' }, R: { expr: '{n} − (−4)', miss: 'minus-minus' } },
          { L: { expr: '{n} − (−1/2)×6', miss: 'minus-minus' }, R: { expr: '{n} + (−1/2)×6', miss: 'minus-minus' } },
          { L: { expr: '{n} × (−3)', miss: 'neg-mult-sign' }, R: { expr: '{n} × 3', miss: 'neg-mult-sign' } },
          { L: { expr: '{n} − (−2)³', miss: 'pow-sign' }, R: { expr: '{n} + (−2)³', miss: 'pow-sign' } }
        ],
        /* 1단계(쉬움) 보스 — 함정은 남기되 한 문제에 하나씩. 분수 통분(1/2−1/3, −1/2 vs −1/3)과
           거듭제곱+나눗셈 2단계 혼합((−3)²÷(−9))은 뺐다. 실드 10겹은 그대로. */
        boss: [
          { q: '(−2)² − 2²', a: 0, opts: [{ v: 8, code: 'pow-sign' }, { v: -8, code: 'pow-sign' }, { v: 4, code: 'pow-sign' }] },
          /* R9: 1단계 ② 보스 첫 문제와 글자·정답·선택지가 똑같던 '−3 − (−5)'를 새 문항으로 */
          { q: '−4 − (−7)', a: 3, opts: [{ v: -11, code: 'minus-minus' }, { v: 11, code: 'minus-minus' }, { v: -3, code: 'minus-minus' }] },
          { q: '−5 + 2', a: -3, opts: [{ v: 3, code: 'neg-add-sign' }, { v: -7, code: 'neg-add-sign' }, { v: 7, code: 'neg-add-sign' }] },
          { q: '−4와 −1 중 더 큰 수', a: -1, opts: [{ v: -4, code: 'neg-compare' }, { v: 4, code: 'neg-compare' }, { v: 1, code: 'neg-compare' }] },
          { q: '(−3) × 4', a: -12, opts: [{ v: 12, code: 'neg-mult-sign' }, { v: -7, code: 'neg-mult-sign' }, { v: 7, code: 'neg-mult-sign' }] },
          { q: '−|−5| + 8', a: 3, opts: [{ v: 13, code: 'abs-value' }, { v: -13, code: 'abs-value' }, { v: -3, code: 'abs-value' }] },
          { q: '(−2)³', a: -8, opts: [{ v: 8, code: 'pow-sign' }, { v: -6, code: 'pow-sign' }, { v: 6, code: 'pow-sign' }] },
          { q: '6 − 2 × (−1)', a: 8, opts: [{ v: 4, code: 'order-mixed' }, { v: -4, code: 'order-mixed' }, { v: -8, code: 'order-mixed' }] },
          { q: '(−12) ÷ (−4)', a: 3, opts: [{ v: -3, code: 'neg-div-sign' }, { v: 48, code: 'neg-div-sign' }, { v: -48, code: 'neg-div-sign' }] },
          { q: '−(−7) − 3', a: 4, opts: [{ v: -10, code: 'minus-minus' }, { v: 10, code: 'minus-minus' }, { v: -4, code: 'minus-minus' }] }
        ]
      },
      rounds: [
        { L: { expr: '{n} + (−2)²', miss: 'pow-sign' }, R: { expr: '{n} + (−2²)', miss: 'pow-sign' } },
        { L: { expr: '{n} − (−3)×(−2)', miss: 'neg-neg-product' }, R: { expr: '{n} + (−3)×(−2)', miss: 'neg-neg-product' } },
        { L: { expr: '{n} × (−1/2)', miss: 'rational-mul' }, R: { expr: '{n} × (1/2)', miss: 'rational-mul' } },
        { L: { expr: '{n} ÷ (−2) × (−3)', miss: 'order-mixed' }, R: { expr: '{n} ÷ 2 − 3', miss: 'order-mixed' } },
        { L: { expr: '{n} − 4 × (−2)', miss: 'order-mixed' }, R: { expr: '{n} + 4 × (−2)', miss: 'order-mixed' } },
        { L: { expr: '{n} ÷ 2', miss: 'neg-div-sign' }, R: { expr: '{n} ÷ (−2)', miss: 'neg-div-sign' } },
        { L: { expr: '{n} × (−1/2)', miss: 'rational-mul' }, R: { expr: '{n} − (−1/2)×6', miss: 'minus-minus' } },
        { L: { expr: '{n} + (−1/2)×6', miss: 'minus-minus' }, R: { expr: '{n} − (−1/2)×6', miss: 'minus-minus' } },
        { L: { expr: '{n} × 2 − 5', miss: 'order-mixed' }, R: { expr: '{n} − 2×5', miss: 'order-mixed' } }
      ],
      boss: {
        name: '최종 보스 · 외계 모선',
        intro: '모선의 에너지 실드가 10겹입니다. 오개념 선택지를 피해 정답 탄환을 계속 쏘세요.',
        hp: 10,
        questions: [
          { q: '(−2)² − 2²', a: 0, opts: [{ v: 8, code: 'pow-sign' }, { v: -8, code: 'pow-sign' }, { v: 4, code: 'pow-sign' }] },
          { q: '−3 − (−8)', a: 5, opts: [{ v: -11, code: 'minus-minus' }, { v: 11, code: 'minus-minus' }, { v: -5, code: 'minus-minus' }] },
          { q: '(−1/2) ÷ (−1/4)', a: 2, opts: [{ v: -2, code: 'div-fraction' }, { v: 1 / 8, code: 'div-fraction' }, { v: 8, code: 'div-fraction' }] },
          { q: '−1/2과 −1/3 중 더 큰 수', a: -1 / 3, opts: [{ v: -1 / 2, code: 'neg-compare' }, { v: 1 / 2, code: 'neg-compare' }, { v: 1 / 3, code: 'neg-compare' }] },
          { q: '−7 + 4', a: -3, opts: [{ v: 3, code: 'neg-add-sign' }, { v: -11, code: 'neg-add-sign' }, { v: 11, code: 'neg-add-sign' }] },
          { q: '(−3)² ÷ (−9)', a: -1, opts: [{ v: 1, code: 'neg-div-sign' }, { v: 3, code: 'neg-div-sign' }, { v: -3, code: 'neg-div-sign' }] },
          { q: '5 − 2 × (−3)', a: 11, opts: [{ v: -9, code: 'order-mixed' }, { v: -1, code: 'order-mixed' }, { v: 5, code: 'order-mixed' }] },
          { q: '−|−6| + 10', a: 4, opts: [{ v: 16, code: 'abs-value' }, { v: -16, code: 'abs-value' }, { v: -4, code: 'abs-value' }] },
          { q: '(−2)³', a: -8, opts: [{ v: 8, code: 'pow-sign' }, { v: -6, code: 'pow-sign' }, { v: 6, code: 'pow-sign' }] },
          { q: '1/2 − 2/3', a: -1 / 6, opts: [{ v: 1 / 6, code: 'fraction-sum' }, { v: -5 / 6, code: 'fraction-sum' }, { v: 5 / 6, code: 'fraction-sum' }] }
        ]
      }
    }
  ];

  /* ---------------------------------------------------------------- 난이도
     1단계(쉬움) / 2단계(도전). 2단계는 위 STAGES 그대로이고, 1단계는 easy 블록이
     있는 스테이지만 갈아 끼운다(①②는 원래 한 자리 정수 ± · −(−a) 뿐이라 그대로 쓴다). */
  var LEVELS = [
    { id: 1, name: '1단계', tag: '쉬움', note: '느긋한 속도 · 쉬운 식 · 보스 18초' },
    { id: 2, name: '2단계', tag: '도전', note: '기존 난이도 · 보스 12초' }
  ];

  function makeEasy(st) {
    var er = (st.easy && st.easy.rounds) || st.rounds;
    var eq = (st.easy && st.easy.boss) || st.boss.questions;
    var boss = {};
    Object.keys(st.boss).forEach(function (k) { boss[k] = st.boss[k]; });
    boss.questions = eq;
    var out = {};
    Object.keys(st).forEach(function (k) { out[k] = st[k]; });
    out.rounds = er;
    out.boss = boss;
    out.easyOf = st.id;
    return out;
  }

  var STAGES_EASY = STAGES.map(makeEasy);

  function stagesFor(lv) { return lv === 1 ? STAGES_EASY : STAGES; }
  function levelInfo(lv) { return LEVELS[lv === 1 ? 0 : 1]; }

  /* 무한·타임어택용 게이트 풀 — 스테이지 순서를 난이도 단계로 쓴다 */
  function buildPool(stages) {
    var out = [];
    stages.forEach(function (st, si) {
      st.rounds.forEach(function (r) { out.push({ stage: si, tier: Math.min(3, Math.floor(si / 1.5)), L: r.L, R: r.R }); });
    });
    return out;
  }

  /* 보스 문제 풀 — 무한 모드 후반 '보스 습격'에 쓴다 */
  function buildBossPool(stages) {
    var out = [];
    stages.forEach(function (st, si) {
      st.boss.questions.forEach(function (q) { out.push({ stage: si, q: q }); });
    });
    return out;
  }

  var POOL = buildPool(STAGES);
  var POOL_EASY = buildPool(STAGES_EASY);
  var BOSS_POOL = buildBossPool(STAGES);
  var BOSS_POOL_EASY = buildBossPool(STAGES_EASY);

  global.Unit2Data = {
    GAME: GAME,
    MISS: MISS,
    LEVELS: LEVELS,
    STAGES: STAGES,
    STAGES_EASY: STAGES_EASY,
    stagesFor: stagesFor,
    levelInfo: levelInfo,
    POOL: POOL,
    POOL_EASY: POOL_EASY,
    BOSS_POOL: BOSS_POOL,
    BOSS_POOL_EASY: BOSS_POOL_EASY,
    fmt: fmt,
    disp: disp,
    evalExpr: makeEval,
    gateLabel: gateLabel,
    gateVal: gateVal,
    isFrac: isFrac
  };
})(window);
