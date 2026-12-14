/* ==========================================================================
   1단원 · 소인수분해 — 소수 타일 · 머지 디펜스
   data.js — 스테이지 5 · 블록 108 · 보스 17층 · 오개념 코드
   --------------------------------------------------------------------------
   출제 원칙(설정집 §3.1): 한두 자리 수, 소인수는 2·3·5·7·11만.
   블록은 소인수로만 쪼갠다. 맞는 소수 = 나누어떨어지는 소수.
   · 블록 { n }            : 합성수/소수/1 블록
   · 보스 층 { kind:'factor', n }        : n을 1로 만들기
   · 보스 층 { kind:'gcd'|'lcm', a, b }  : 두 수의 최대공약수/최소공배수를 소인수로 채우기
   ========================================================================== */
(function (global) {
  'use strict';

  var GAME = {
    id: 'prime-merge',
    unit: 1,
    title: '소수 타일 · 머지 디펜스',
    subtitle: '중1 수학 1단원 · 소인수분해',
    tagline: '합성수 블록을 소수 탄환으로 쪼개 1로 만들어라 — 2×2=2² 머지 포격',
    blocks: 108,
    bossFloors: 17
  };

  var PRIMES = [2, 3, 5, 7, 11];

  /* ---------------------------------------------------------------- 오개념 */
  var MISS = {
    'one-not-prime': {
      label: '1은 소수가 아니다',
      note: '1은 1과 자기 자신만으로 이루어졌지만 소수가 아니에요. 소인수분해에도 1은 쓰지 않습니다.',
      line: '오늘은 <b>1은 소수가 아니고 소인수도 없다</b>는 것만 다시 짚어 주세요.'
    },
    'two-even-prime': {
      label: '2는 유일한 짝수 소수',
      note: '8 = 2×2×2처럼 2의 거듭제곱은 ×2로만 쪼갤 수 있어요. 짝수라고 2를 빼면 안 됩니다 — 2는 유일한 짝수 소수예요.',
      line: '오늘은 <b>2는 유일한 짝수 소수</b>라는 것만 확인해 주세요.'
    },
    'not-divisor': {
      label: '나누어떨어지지 않는 소수',
      note: '소인수는 그 수를 나누어떨어지게 하는 소수만 씁니다. 나머지가 생기면 소인수가 아니에요.',
      line: '오늘은 <b>나누어떨어지는 소수만 소인수</b>라는 것만 짚어 주세요.'
    },
    'exp-confuse': {
      label: '지수를 곱셈으로 착각',
      note: '2³은 2×3이 아니라 2를 세 번 곱한 수예요. 지수는 그 소수가 몇 번 곱해졌는지를 나타냅니다.',
      line: '오늘은 <b>2³ = 2×2×2</b>를 펼쳐 써 보며 확인해 주세요.'
    },
    'left-composite': {
      label: '합성수를 남겨 둠',
      note: '1이 되기 전에는 아직 쪼갤 수 있는 수가 남아 있어요. 남은 수를 끝까지 소인수로 나눠야 합니다.',
      line: '오늘은 <b>1이 될 때까지 나누기</b>를 마지막까지 해 보게 해 주세요.'
    },
    'gcd-extra': {
      label: '최대공약수에 공통 아닌 소인수',
      note: '최대공약수는 두 수에 <b>공통으로</b> 들어 있는 소인수만, 가장 적게 들어 있는 개수만큼 씁니다.',
      line: '오늘은 <b>최대공약수 = 공통 소인수만</b>이라는 것만 짚어 주세요.'
    },
    'gcd-duplicate': {
      label: '최대공약수의 중복 소인수',
      note: '최대공약수는 공통 소인수를 <b>더 적은 쪽 개수</b>만큼만 씁니다. 12와 18의 공약수에는 2가 한 번입니다.',
      line: '오늘은 <b>공통 소인수를 적은 쪽만큼</b> 쓰는 것만 확인해 주세요.'
    },
    'lcm-missing': {
      label: '최소공배수에 소인수 누락',
      note: '최소공배수는 <b>모든 소인수</b>를 <b>가장 많이</b> 들어 있는 개수만큼 모아야 합니다.',
      line: '오늘은 <b>최소공배수 = 모든 소인수를 가장 많이</b>라는 것만 짚어 주세요.'
    },
    'lcm-extra': {
      label: '최소공배수에 필요 없는 소인수',
      note: '최소공배수에는 두 수에 나오는 소인수만, 가장 많은 개수까지만 씁니다.',
      line: '오늘은 <b>최소공배수의 소인수는 두 수에 있는 것뿐</b>이라는 것만 확인해 주세요.'
    }
  };

  /* ------------------------------------------------------------ 수 계산 도구 */
  var SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  function sup(n) { return String(n).split('').map(function (c) { return SUP[c] || c; }).join(''); }

  function factorize(n) {
    var out = {};
    var v = Math.abs(n);
    for (var i = 0; i < PRIMES.length; i++) {
      var p = PRIMES[i];
      while (v % p === 0) { out[p] = (out[p] || 0) + 1; v /= p; }
    }
    return { f: out, rest: v };
  }

  function factorsOf(n) {
    var r = factorize(n), list = [];
    Object.keys(r.f).map(Number).sort(function (a, b) { return a - b; }).forEach(function (p) {
      for (var i = 0; i < r.f[p]; i++) list.push(p);
    });
    return list;
  }

  function product(f) {
    var v = 1;
    Object.keys(f).forEach(function (p) { v *= Math.pow(Number(p), f[p]); });
    return v;
  }

  function countOf(f) {
    var c = 0;
    Object.keys(f).forEach(function (p) { c += f[p]; });
    return c;
  }

  /* "2³×3" — 지수 표기 (지수가 1이면 생략) */
  function expo(f) {
    var parts = Object.keys(f).map(Number).sort(function (a, b) { return a - b; });
    if (!parts.length) return '1';
    return parts.map(function (p) {
      var c = f[p];
      return c > 1 ? p + sup(c) : String(p);
    }).join('×');
  }

  /* "2 × 2 × 2 × 3" — 펼친 표기 */
  function expand(f) {
    var list = [];
    Object.keys(f).map(Number).sort(function (a, b) { return a - b; }).forEach(function (p) {
      for (var i = 0; i < f[p]; i++) list.push(p);
    });
    return list.length ? list.join(' × ') : '1';
  }

  function fmtDisp(n) { return String(n).replace(/-/g, '−'); }

  function gcd(a, b) { var x = Math.abs(a), y = Math.abs(b); while (y) { var t = x % y; x = y; y = t; } return x || 1; }
  function lcm(a, b) { return Math.abs(a * b) / gcd(a, b); }

  function primeOf(n) {
    for (var i = 2; i * i <= n; i++) if (n % i === 0) return false;
    return n > 1;
  }

  /* ---------------------------------------------------------------- 스테이지 */
  var STAGES = [
    /* ================================================================== ① */
    {
      id: 's1', badge: '①', name: '소수와 합성수',
      concept: '소수는 <b>1과 자기 자신만</b>으로 이루어진 수. 합성수는 소수 여러 개로 쪼개집니다.',
      intro: '수정 채석장의 첫 구간입니다. 길로 내려오는 <b>합성수 블록</b>을 아래 발사대에서 <b>소수 탄환</b>으로 쪼개 1로 만드세요. 나누어떨어지는 소수만 블록을 가를 수 있습니다.',
      tip: '드래그로 발사대를 움직이고 아래 ×2·×3 버튼으로 소수를 바꿔요. 사격은 자동! 블록을 톡 치면 그 블록만 조준돼요.',
      recap: '소수는 더 쪼갤 수 없고, 합성수는 소인수로 끝까지 나뉩니다. <b>1은 소수가 아니에요.</b>',
      minutes: '3분', weapons: [2, 3, 5, 7], interval: 3.6, speed: 52,
      blocks: [4, 6, 9, 8, 10, 1, 12, 2, 15, 14, 6, 1, 9, 4, 12, 10, 15, 8, 2, 6, 9, 12],
      boss: {
        name: '보스 · 쌍둥이 수정',
        intro: '거대한 합성수 블록이 내려옵니다. 블록의 소인수를 모두 맞혀 1로 만드세요.',
        layers: [{ kind: 'factor', n: 12 }, { kind: 'factor', n: 18 }, { kind: 'factor', n: 20 }]
      }
    },

    /* ================================================================== ② */
    {
      id: 's2', badge: '②', name: '2·3 소인수분해',
      concept: '<b>24 → 12 → 6 → 3 → 1</b>. 반으로, 3분의 1로 계속 나누면 1이 됩니다.',
      intro: '블록이 커졌습니다. ×2로 반씩 줄이고, 더 이상 2로 나뉘지 않으면 ×3으로 넘어가세요. <b>남은 수가 1이 되는 순간</b> 블록이 터집니다.',
      tip: '같은 소수를 2연속 맞히면 2² 묶음 탄이 장전돼 한 번에 두 번 나눕니다.',
      recap: '소인수분해는 <b>1이 될 때까지 소수로 나누기</b>. 순서는 상관없습니다.',
      minutes: '4분', weapons: [2, 3, 5, 7], interval: 3.2, speed: 58,
      blocks: [12, 18, 24, 36, 16, 54, 1, 72, 27, 108, 12, 24, 18, 36, 48, 72, 54, 16, 1, 108, 24, 36, 72],
      boss: {
        name: '보스 · 수정 골렘',
        intro: '골렘의 가슴판에 소인수 자리가 비어 있습니다. 들어 있는 소인수를 모두 채우면 판이 깨집니다.',
        layers: [{ kind: 'factor', n: 24 }, { kind: 'factor', n: 72 }, { kind: 'factor', n: 108 }]
      }
    },

    /* ================================================================== ③ */
    {
      id: 's3', badge: '③', name: '5·7·11 확장',
      concept: '<b>5 · 7 · 11</b>도 소수. 25 = 5², 77 = 7×11, 121 = 11²처럼 쪼갭니다.',
      intro: '이제 5, 7, 11 탄환이 필요합니다. 25는 ×5로, 77은 ×7과 ×11로 나뉩니다. 블록 위의 작은 점은 <b>남은 소인수의 개수</b>예요.',
      tip: '5로 끝나면 ×5부터! 7·11은 큰 수에서 자주 나옵니다.',
      recap: '소인수는 2·3·5·7·11처럼 <b>소수만</b>. 25 = 5², 77 = 7×11.',
      minutes: '4분', weapons: [2, 3, 5, 7, 11], interval: 3.0, speed: 62,
      blocks: [25, 35, 45, 55, 33, 1, 70, 77, 99, 121, 15, 25, 55, 35, 77, 45, 70, 121, 99, 33, 11, 1, 105],
      boss: {
        name: '보스 · 오색 결정수',
        intro: '세 개의 소수가 섞인 블록입니다. 어떤 소수가 들어 있는지 하나씩 채워 보세요.',
        layers: [{ kind: 'factor', n: 105 }, { kind: 'factor', n: 110 }, { kind: 'factor', n: 245 }]
      }
    },

    /* ================================================================== ④ */
    {
      id: 's4', badge: '④', name: '거듭제곱 표현',
      concept: '<b>2³은 2를 세 번</b> 곱한 수. 지수는 소수가 몇 번 곱해졌는지를 나타냅니다.',
      intro: '블록에 숫자 대신 <b>2³</b>, <b>3²×2</b>처럼 거듭제곱이 적혀 있습니다. 지수를 보고 몇 번 나눠야 하는지 세면서 쪼개세요.',
      tip: '2³ = 2×2×2 = 8. ×2를 세 번! 2²×3이면 ×2 두 번, ×3 한 번.',
      recap: '지수는 곱한 횟수. <b>2³은 2×3이 아니라 2×2×2</b>입니다.',
      minutes: '4분', weapons: [2, 3, 5, 7, 11], interval: 2.9, speed: 64, expo: true,
      blocks: [8, 9, 16, 25, 12, 18, 49, 40, 121, 27, 32, 36, 45, 24, 50, 81, 121, 72, 18, 100, 1, 27],
      boss: {
        name: '보스 · 지수 수정',
        intro: '층마다 거듭제곱 블록이 나옵니다. 지수만큼 정확히 나눠야 다음 층이 열립니다.',
        layers: [{ kind: 'factor', n: 24 }, { kind: 'factor', n: 72 }, { kind: 'factor', n: 144 }]
      }
    },

    /* ================================================================== ⑤ */
    {
      id: 's5', badge: '⑤', name: '최대공약수 · 최소공배수',
      concept: '<b>최대공약수</b> = 공통 소인수만 · <b>최소공배수</b> = 모든 소인수를 가장 많이.',
      intro: '마지막 구간입니다. 블록에도 <b>두 수와 요청(GCD · LCM)</b>이 적혀 나옵니다. 최대공약수·최소공배수를 먼저 구하고, 그 수를 소인수로 쪼개 1로 만드세요.',
      tip: 'GCD는 겹치는 소인수만, LCM은 모든 소인수를 가장 많이. 블록의 점 개수가 결과의 소인수 개수예요.',
      recap: '최대공약수는 공통 소인수만, 최소공배수는 모든 소인수를 가장 많이 모읍니다.',
      minutes: '5분', weapons: [2, 3, 5, 7, 11], interval: 2.8, speed: 66,
      blocks: [
        { kind: 'gcd', a: 12, b: 18 }, { kind: 'lcm', a: 4, b: 6 }, 1,
        { kind: 'gcd', a: 24, b: 36 }, { kind: 'lcm', a: 6, b: 10 },
        { kind: 'gcd', a: 18, b: 27 }, { kind: 'lcm', a: 8, b: 12 },
        { kind: 'gcd', a: 20, b: 30 }, { kind: 'lcm', a: 5, b: 10 },
        { kind: 'gcd', a: 16, b: 24 }, { kind: 'lcm', a: 9, b: 6 },
        { kind: 'gcd', a: 30, b: 45 }, { kind: 'lcm', a: 4, b: 10 },
        { kind: 'gcd', a: 36, b: 60 }, { kind: 'lcm', a: 12, b: 18 },
        { kind: 'gcd', a: 14, b: 21 }, { kind: 'lcm', a: 6, b: 9 }, 1
      ],
      boss: {
        name: '최종 보스 · 공약수 골렘',
        intro: '가슴판에 두 수와 요청이 번갈아 나타납니다. 요청에 맞는 소인수만 채우세요.',
        floors: [
          { kind: 'gcd', a: 12, b: 18 },
          { kind: 'lcm', a: 4, b: 6 },
          { kind: 'gcd', a: 24, b: 36 },
          { kind: 'lcm', a: 6, b: 10 },
          { kind: 'lcm', a: 8, b: 12 }
        ]
      }
    }
  ];

  /* 보스 층을 공통 형태로 정규화: {kind, a, b, n, target, slots, label, req} */
  function bossFloors(st) {
    var src = st.boss.floors || st.boss.layers || [];
    return src.map(function (l) {
      if (l.kind === 'factor') {
        return {
          kind: 'factor', n: l.n, target: l.n, a: null, b: null,
          slots: factorsOf(l.n), req: 'FACTOR',
          label: l.n + '을 1로 만들기',
          sub: l.n + ' = ' + expo(factorize(l.n).f)
        };
      }
      var t = l.kind === 'gcd' ? gcd(l.a, l.b) : lcm(l.a, l.b);
      return {
        kind: l.kind, a: l.a, b: l.b, target: t,
        slots: factorsOf(t), req: l.kind === 'gcd' ? 'GCD' : 'LCM',
        label: (l.kind === 'gcd' ? '최대공약수' : '최소공배수'),
        sub: l.a + ' · ' + l.b
      };
    });
  }

  /* 무한·타임어택용 블록 풀 — 스테이지 순서를 난이도로 쓴다 */
  var POOL = [];
  STAGES.forEach(function (st, si) {
    st.blocks.forEach(function (n) {
      if (n && typeof n === 'object') n = (n.kind === 'gcd' ? gcd(n.a, n.b) : lcm(n.a, n.b));
      POOL.push({ n: n, stage: si, tier: Math.min(3, si) });
    });
  });

  global.Unit1Data = {
    GAME: GAME,
    PRIMES: PRIMES,
    MISS: MISS,
    STAGES: STAGES,
    POOL: POOL,
    factorize: factorize,
    factorsOf: factorsOf,
    product: product,
    countOf: countOf,
    expo: expo,
    expand: expand,
    disp: fmtDisp,
    sup: sup,
    gcd: gcd,
    lcm: lcm,
    isPrime: primeOf,
    bossFloors: bossFloors
  };
})(window);
