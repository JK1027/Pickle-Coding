/* ==========================================================================
   1단원 · 소인수분해 — 소수 칼날 · 슬라이스 (Prime Blade)
   data.js — 5스테이지 · 보스 15층 · 함정 라운드 · 오개념 코드
   --------------------------------------------------------------------------
   출제 원칙(설정집 §3.1): 한두 자리 수, 소인수는 2·3·5·7·11만.
   블록은 소수 칼날로만 쪼갠다. 맞는 소수 = 지금 수를 나누어떨어지게 하는 소수.
   1단계(쉬움)는 스테이지마다 easy.list·easy.boss 사본을 따로 가진다(2단계는 위 list·boss 그대로).
   · 블록 { n }                       : 수정 블록 — 소수로 베면 n ÷ p 로 갈라진다
   · 블록 { kind:'gcd'|'lcm', a, b }  : 관계 수정 — 공통/최대 소인수를 베어 낸다
   · 보스 층 { kind:'factor', n }     : n을 1로 만들기
   · 보스 층 { kind:'gcd'|'lcm', a, b }
   ========================================================================== */
(function (global) {
  'use strict';

  var GAME = {
    id: 'prime-merge',
    unit: 1,
    title: '소수 칼날 · 슬라이스',
    subtitle: '중1 수학 1단원 · 소인수분해',
    tagline: '공중으로 솟는 수정을 소수 칼날로 베어 쪼개라',
    blocks: 95,
    bossFloors: 15
  };

  var PRIMES = [2, 3, 5, 7, 11];

  /* 칼날 5종 — 색은 엔진·CSS·가이드가 함께 쓴다 */
  var BLADES = {
    2: { p: 2, name: '×2', col: '#4fd7ff', rgb: '79,215,255', tip: '짝수는 모두 2로 나뉨' },
    3: { p: 3, name: '×3', col: '#7dffb0', rgb: '125,255,176', tip: '자리합이 3의 배수' },
    5: { p: 5, name: '×5', col: '#c79bff', rgb: '199,155,255', tip: '끝자리 0 또는 5' },
    7: { p: 7, name: '×7', col: '#ffc04d', rgb: '255,192,77', tip: '49 · 77 · 105에 자주' },
    11: { p: 11, name: '×11', col: '#ff7ba8', rgb: '255,123,168', tip: '121 · 55 · 77에 자주' }
  };

  /* ---------------------------------------------------------------- 오개념 */
  var MISS = {
    'one-not-prime': {
      label: '1은 소수가 아니다',
      note: '1은 소수가 아니고 소인수도 없어요. 1 수정은 베지 말고 그대로 통과시키면 보너스!',
      line: '오늘은 <b>1은 소수가 아니고 소인수도 없다</b>는 것만 다시 짚어 주세요.'
    },
    'prime-whole': {
      label: '소수는 더 쪼개지지 않음',
      note: '2·3·5·7·11은 1과 자기 자신만으로 이루어진 소수예요. 소수 수정은 베어도 갈라지지 않습니다 — 그대로 통과시키면 보너스.',
      line: '오늘은 <b>소수는 더 쪼갤 수 없다</b>는 것만 다시 짚어 주세요.'
    },
    'two-even-prime': {
      label: '2는 유일한 짝수 소수',
      note: '8 = 2×2×2처럼 2의 거듭제곱은 ×2로만 쪼갤 수 있어요. 2는 유일한 짝수 소수예요.',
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
      label: '최대공약수를 남겨 둠',
      note: '최대공약수 수정은 두 수에 <b>공통으로</b> 들어 있는 소인수를 <b>적은 쪽 개수</b>만큼 다 베기 전에 바닥에 떨어뜨리면 안 돼요. 남은 공통 소인수까지 끝까지 베어야 합니다.',
      line: '오늘은 <b>최대공약수는 공통 소인수를 적은 쪽 개수만큼 끝까지 베어야 완성</b>된다는 것만 짚어 주세요.'
    },
    'missed': {
      label: '합성수를 놓침',
      note: '합성수 수정이 바닥으로 떨어지기 전에 소수 칼날로 베어야 해요. 남은 소인수를 세면서 베면 놓치지 않습니다.',
      line: '오늘은 <b>남은 소인수 개수</b>를 세며 베는 연습을 한 번 해 주세요.'
    },
    'gcd-extra': {
      label: '최대공약수에 공통 아닌 소인수',
      note: '최대공약수는 두 수에 <b>공통으로</b> 들어 있는 소인수만 씁니다. 한 수에만 있는 소수로 베면 수정이 튕겨 나가요.',
      line: '오늘은 <b>최대공약수 = 공통 소인수만</b>이라는 것만 짚어 주세요.'
    },
    'gcd-duplicate': {
      label: '최대공약수의 중복 소인수',
      note: '최대공약수는 공통 소인수를 <b>더 적은 쪽 개수</b>만큼만 씁니다. 12와 18의 최대공약수 6 = 2×3에는 2가 한 번 들어 있어요.',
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
    /* [C4] 0이면 v % p === 0이 영원히 참이라 무한 루프 — 1 이하·비유한수는 즉시 반환 */
    if (!(v >= 2) || !isFinite(v)) return { f: out, rest: isFinite(v) ? v : 1 };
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

  function isPrime(n) {
    if (!(n > 1)) return false;
    for (var i = 2; i * i <= n; i++) if (n % i === 0) return false;
    return true;
  }

  /* 관계 수정(GCD·LCM)에서 지금 베어야 하는 소인수 지도 */
  function needOf(kind, a, b) {
    var fa = factorize(a).f, fb = factorize(b).f, out = {};
    PRIMES.forEach(function (p) {
      var x = fa[p] || 0, y = fb[p] || 0;
      var c = kind === 'lcm' ? Math.max(x, y) : Math.min(x, y);
      if (c > 0) out[p] = c;
    });
    return out;
  }

  /* {"2":3,"3":1} → [2,2,2,3] — 칼날 순서 안내용 */
  function needList(need) {
    var list = [];
    PRIMES.forEach(function (p) { for (var i = 0; i < (need[p] || 0); i++) list.push(p); });
    return list;
  }

  /* ---------------------------------------------------------------- 스테이지 */
  var STAGES = [
    /* ================================================================== ① */
    {
      id: 's1', badge: '①', name: '소수와 합성수',
      concept: '소수는 <b>1과 자기 자신만</b>으로 이루어진 수. 합성수는 소수 여러 개로 쪼개집니다.',
      intro: '수정 동굴의 첫 구간입니다. 아래에서 공중으로 솟아오르는 <b>수정 블록</b>을 소수 칼날로 베어 쪼개세요. 합성수는 베면 갈라지고, <b>금빛 소수 수정</b>은 베지 말고 통과시켜야 합니다.',
      tip: '바닥의 칼날(2·3·5·7)을 고르고 수정 위를 <b>쓱— 베어 넘기세요.</b> 틀린 칼날로 베면 칼이 튕겨 나갑니다.',
      recap: '소수는 더 쪼갤 수 없고, 합성수는 소인수로 끝까지 나뉩니다. <b>1은 소수가 아니에요.</b>',
      minutes: '3분', blades: [2, 3, 5, 7], showExpo: false, gap: 1.6, flight: 2.35,
      /* 1단계(쉬움) — 체공 3.8~4.5초·등장 간격 2.2~2.6초. 2단계(도전)는 위 기존 값 그대로
         문항도 1단계 전용 — 2·3·5만으로 이루어진 작은 합성수와 소수·1 함정만.
         7이 섞인 14·21·35는 1단계에서 뺐다(2단계 list는 위 그대로 유지). */
      easy: {
        gap: 2.6, flight: 3.8, bossAdd: 6,
        list: [4, 6, 9, 1, 8, 5, 10, 15, 2, 25, 12, 18, 20, 7, 27, 3, 16],
        /* 보스는 이미 "소인수분해해 1 만들기" 한 개념 한 층씩 — 12·18·20 그대로 쓴다 */
        boss: { layers: [{ kind: 'factor', n: 12 }, { kind: 'factor', n: 18 }, { kind: 'factor', n: 20 }] }
      },
      guide: [['합성수', '소수 여러 개의 곱'], ['소수', '1과 자기 자신만'], ['1 수정', '소수가 아님'], ['금빛 수정', '베지 말고 통과']],
      list: [6, 4, 9, 1, 8, 5, 10, 15, 14, 2, 21, 25, 12, 18, 7, 35, 27, 20],
      boss: {
        name: '보스 · 쌍둥이 수정', time: 20,
        intro: '쌍둥이 수정이 방패를 펼칩니다. 방패의 수를 소수 칼날로 모두 베어 1로 만드세요.',
        layers: [{ kind: 'factor', n: 12 }, { kind: 'factor', n: 18 }, { kind: 'factor', n: 20 }]
      }
    },

    /* ================================================================== ② */
    {
      id: 's2', badge: '②', name: '2·3 소인수분해',
      concept: '<b>24 → 12 → 6 → 3</b>. 반으로, 3분의 1로 계속 나누면 남는 것은 소수뿐입니다.',
      intro: '수정이 커졌습니다. ×2로 반씩 줄이고, 더 이상 2로 나뉘지 않으면 ×3으로 넘어가세요. <b>남은 수가 소수가 되는 순간</b> 수정이 완성됩니다.',
      tip: '수정 아래 작은 점은 <b>남은 소인수의 개수</b>예요. 색 힌트는 ①까지만 — 이제 짝수인지, 자리합을 보고 칼날을 고르세요.',
      recap: '소인수분해는 <b>소수만 남을 때까지</b> 소수로 나누기 — 마지막 소수는 베지 않고 확정돼요. 순서는 상관없습니다.',
      minutes: '4분', blades: [2, 3, 5, 7], showExpo: false, gap: 1.55, flight: 2.32, /* [B2] 베기 횟수 급증 구간(평균 2.6회)이라 ①보다 느리게 */
      /* 1단계 — 96·108·72·48·32·81처럼 베기가 5~6회인 수를 빼고, 한 수정당 최대 4회
         (16 = 2⁴, 36 = 2²×3², 40 = 2³×5, 54 = 2×3³)까지만 남겼다. 보스도 24·36·54. */
      easy: {
        gap: 2.6, flight: 4.2, bossAdd: 6,
        list: [12, 18, 8, 1, 24, 16, 36, 5, 27, 30, 9, 3, 40, 20, 6, 45, 25, 54],
        boss: { layers: [{ kind: 'factor', n: 24 }, { kind: 'factor', n: 36 }, { kind: 'factor', n: 54 }] }
      },
      guide: [['24 = 2³×3', '×2로 세 번 — 3은 확정'], ['÷2 하면', '반으로 줄어요'], ['3이 남으면', '소수 — 완성!'], ['점 개수', '남은 소인수 개수']],
      list: [12, 18, 8, 1, 27, 24, 16, 36, 5, 54, 48, 3, 72, 32, 81, 45, 24, 108, 40, 96],
      boss: {
        name: '보스 · 수정 골렘', time: 19,
        intro: '골렘의 가슴판에 큰 수가 나타납니다. 2와 3 칼날로 정확히 나눠 1로 만드세요.',
        layers: [{ kind: 'factor', n: 24 }, { kind: 'factor', n: 72 }, { kind: 'factor', n: 108 }]
      }
    },

    /* ================================================================== ③ */
    {
      id: 's3', badge: '③', name: '5·7·11 확장',
      concept: '<b>5 · 7 · 11</b>도 소수. 25 = 5², 77 = 7×11, 121 = 11²처럼 쪼갭니다.',
      intro: '새 칼날 <b>×11</b>이 열렸어요. 25는 ×5로 한 번 베면 5가 남아 완성되고, 77은 ×7이나 ×11로 한 번 베면 나머지 소수가 남아 완성됩니다. 끝자리와 배수를 보고 칼날을 고르세요.',
      tip: '끝자리가 0·5면 ×5부터! 7·11은 49·77·121에서 자주 나옵니다.',
      recap: '소인수는 2·3·5·7·11처럼 <b>소수만</b>. 25 = 5², 77 = 7×11.',
      minutes: '4분', blades: [2, 3, 5, 7, 11], showExpo: false, gap: 1.4, flight: 2.2, /* [B2] 새 칼날 11 인식 시간 */
      /* 1단계 — 한 수정 안에 큰 소수(7·11)가 두 번 들어가지 않게(105·110·245·88·99·70 제외).
         7·11 인식 확인용으로 77·121은 남기되 베기는 2회. 보스도 45·55·121로 한 개념씩. */
      easy: {
        gap: 2.4, flight: 4.0, bossAdd: 6,
        list: [25, 35, 45, 1, 55, 33, 49, 7, 121, 50, 21, 77, 63, 75, 10, 11, 25, 55],
        boss: { layers: [{ kind: 'factor', n: 45 }, { kind: 'factor', n: 55 }, { kind: 'factor', n: 121 }] }
      },
      guide: [['25 = 5²', '×5 한 번, 5는 확정'], ['77 = 7×11', '×7 또는 ×11 한 번'], ['105 = 3×5×7', '세 소인수 · 두 번 베기'], ['121 = 11²', '×11 한 번, 11은 확정']],
      list: [25, 35, 45, 1, 55, 33, 49, 70, 77, 99, 7, 121, 63, 105, 110, 245, 25, 55, 33, 88],
      boss: {
        name: '보스 · 오색 결정수', time: 18,
        intro: '세 개의 소수가 섞인 방패입니다. 어떤 소수가 들어 있는지 하나씩 베어 내세요.',
        layers: [{ kind: 'factor', n: 105 }, { kind: 'factor', n: 110 }, { kind: 'factor', n: 245 }]
      }
    },

    /* ================================================================== ④ */
    {
      id: 's4', badge: '④', name: '거듭제곱 표현',
      concept: '<b>2³은 2를 세 번</b> 곱한 수. 지수는 소수가 몇 번 곱해졌는지를 나타냅니다.',
      intro: '수정에 숫자 대신 <b>2³</b>, <b>3²×2</b>처럼 거듭제곱이 적혀 있습니다. 지수를 보고 소인수가 모두 몇 개인지 센 뒤, 마지막 소수 하나는 남기고 그보다 하나 적게 베세요.',
      tip: '2³ = 2×2×2 = 8. ×2를 두 번 베면 2가 남아 완성! 2²×3이면 ×2 두 번이면 3이 남아 완성.',
      recap: '지수는 곱한 횟수. <b>2³은 2×3이 아니라 2×2×2</b>입니다.',
      minutes: '4분', blades: [2, 3, 5, 7, 11], showExpo: true, gap: 1.45, flight: 2.18, /* [B2] 거듭제곱 읽기 + 베기 평균 2.1회 */
      /* 1단계 — 지수 읽기만 확인한다. 2⁵(32)·2³×3²(72)·3⁴(81) 같은 5~6회 베기는 2단계 몫.
         보스도 지수가 한눈에 보이는 16(2⁴)·25(5²)·36(2²×3²). */
      easy: {
        gap: 2.4, flight: 4.2, bossAdd: 5,
        list: [8, 9, 1, 4, 16, 25, 12, 18, 27, 49, 36, 40, 50, 24, 45, 11, 121, 100],
        boss: { layers: [{ kind: 'factor', n: 16 }, { kind: 'factor', n: 25 }, { kind: 'factor', n: 36 }] }
      },
      guide: [['2³ = 2×2×2', '지수 = 곱한 횟수'], ['2²×3 = 12', '×2 두 번이면 3이 남아 완성'], ['2³ ≠ 2×3', '가장 흔한 함정'], ['5² = 25', '×5 한 번, 5는 확정']],
      list: [8, 9, 1, 16, 25, 12, 18, 49, 40, 27, 121, 32, 36, 45, 24, 50, 81, 100, 72, 11],
      boss: {
        name: '보스 · 지수 수정', time: 18,
        intro: '층마다 거듭제곱 방패가 나옵니다. 방패는 1이 될 때까지, 지수만큼 같은 칼날로 정확히 베어야 다음 층이 열립니다.',
        layers: [{ kind: 'factor', n: 24 }, { kind: 'factor', n: 72 }, { kind: 'factor', n: 144 }]
      }
    },

    /* ================================================================== ⑤ */
    {
      id: 's5', badge: '⑤', name: '최대공약수 · 최소공배수',
      concept: '<b>최대공약수</b> = 공통 소인수만 · <b>최소공배수</b> = 모든 소인수를 가장 많이.',
      intro: '마지막 구간입니다. 두 수가 붙은 <b>관계 수정</b>이 나옵니다. 최대공약수(∩)는 <b>두 수 모두</b>를 나누는 소수만, 최소공배수(∪)는 <b>모든</b> 소인수를 가장 많이 베어 내세요.',
      tip: '최대공약수(∩) 수정은 한 수에만 있는 소수로 베면 튕겨 나갑니다. 최소공배수(∪)는 두 수를 합친 소인수를 모두 모읍니다.',
      recap: '최대공약수는 공통 소인수만, 최소공배수는 모든 소인수를 가장 많이 모읍니다.',
      minutes: '5분', blades: [2, 3, 5, 7, 11], showExpo: false, gap: 1.45, flight: 2.12, relation: true, /* [B2] 관계 판단 + 베기 평균 2.5회 */
      /* 1단계 — 두 수 모두 30 이하, 한 짝에 개념 하나(공통 소인수 1~2개)만. 여전히
         최대공약수·최소공배수를 판별해야 하므로 1단계 전용 짝을 따로 둔다.
         보스도 gcd(6·9) · lcm(4·6) · gcd(12·18)로 한 층에 한 개념. */
      easy: {
        gap: 2.2, flight: 4.5, bossAdd: 5,
        list: [
          { kind: 'gcd', a: 6, b: 9 }, { kind: 'lcm', a: 2, b: 3 }, 1,
          { kind: 'gcd', a: 8, b: 12 }, { kind: 'lcm', a: 4, b: 6 },
          { kind: 'gcd', a: 10, b: 15 }, { kind: 'lcm', a: 4, b: 10 },
          { kind: 'gcd', a: 12, b: 18 }, { kind: 'lcm', a: 5, b: 10 },
          { kind: 'gcd', a: 6, b: 8 }, { kind: 'lcm', a: 6, b: 9 },
          { kind: 'gcd', a: 10, b: 20 }, { kind: 'lcm', a: 3, b: 5 },
          { kind: 'gcd', a: 9, b: 15 }, { kind: 'lcm', a: 3, b: 8 },
          { kind: 'gcd', a: 20, b: 30 }, { kind: 'lcm', a: 4, b: 8 },
          { kind: 'gcd', a: 6, b: 12 }
        ],
        boss: { layers: [{ kind: 'gcd', a: 6, b: 9 }, { kind: 'lcm', a: 4, b: 6 }, { kind: 'gcd', a: 12, b: 18 }] }
      },
      guide: [['GCD', '공통 소인수만'], ['LCM', '모든 소인수 가장 많이'], ['12 · 18 → GCD 6', '2 × 3'], ['4 · 6 → LCM 12', '2² × 3']],
      list: [
        { kind: 'gcd', a: 12, b: 18 }, { kind: 'lcm', a: 4, b: 6 }, 1,
        { kind: 'gcd', a: 24, b: 36 }, { kind: 'lcm', a: 6, b: 10 },
        { kind: 'gcd', a: 18, b: 27 }, { kind: 'lcm', a: 8, b: 12 },
        { kind: 'gcd', a: 20, b: 30 }, { kind: 'lcm', a: 5, b: 10 },
        { kind: 'gcd', a: 16, b: 24 }, { kind: 'lcm', a: 9, b: 6 },
        { kind: 'gcd', a: 30, b: 45 }, { kind: 'lcm', a: 4, b: 10 },
        { kind: 'gcd', a: 36, b: 60 }, { kind: 'lcm', a: 12, b: 18 },
        { kind: 'gcd', a: 14, b: 21 }, { kind: 'lcm', a: 15, b: 6 }
      ],
      boss: {
        name: '최종 보스 · 관계 골렘', time: 17,
        intro: '가슴판에 두 수와 요청이 번갈아 나타납니다. 요청에 맞는 소인수만 베어 내세요.',
        layers: [{ kind: 'gcd', a: 12, b: 18 }, { kind: 'lcm', a: 4, b: 6 }, { kind: 'gcd', a: 24, b: 36 }]
      }
    }
  ];

  /* 함정만 모은 챌린지 5라운드 — 이미 배운 개념을 함정으로만 다시 쓴다 */
  var CHALLENGE = [
    { name: '함정 ①', list: [1, 7, 4, 11, 9] },
    { name: '함정 ②', list: [25, 2, 35, 1, 49] },
    { name: '함정 ③', list: [12, 5, 8, 77, 1] },
    { name: '함정 ④', list: [27, 3, 45, 16, 1] },
    { name: '함정 ⑤', list: [{ kind: 'gcd', a: 12, b: 18 }, 1, { kind: 'lcm', a: 4, b: 6 }, 7, 105] }
  ];

  /* ------------------------------------------------------- 1단계(쉬움) 사본
     1단계는 "개념 하나 확인" 수준의 문항만 쓰고(각 스테이지 easy.list·easy.boss),
     2단계는 위 STAGES 원본 그대로(기존 문항·속도·제한 시간). easyOf 로 어느 스테이지의
     사본인지 남겨 두어 리포트·디버그에서 구분할 수 있다. */
  function makeEasy(st) {
    var e = st.easy || {};
    var out = {};
    Object.keys(st).forEach(function (k) { out[k] = st[k]; });
    if (e.list) out.list = e.list;
    if (e.boss && e.boss.layers) {
      out.boss = {
        name: st.boss.name, time: st.boss.time, intro: e.boss.intro || st.boss.intro,
        layers: e.boss.layers
      };
    }
    out.easyOf = st.id;
    return out;
  }
  var STAGES_EASY = STAGES.map(makeEasy);
  function stagesFor(lv) { return lv === 1 ? STAGES_EASY : STAGES; }

  /* 무한·타임어택용 수정 풀 — 스테이지 순서를 난이도로 쓴다(1단계는 사본 풀) */
  function buildPool(stages) {
    var pool = [];
    stages.forEach(function (st, si) {
      st.list.forEach(function (e) {
        var tier = Math.min(3, si);
        if (e && typeof e === 'object') {
          var t = e.kind === 'gcd' ? gcd(e.a, e.b) : lcm(e.a, e.b);
          pool.push({ entry: e, n: t, tier: tier, stage: si });
        } else {
          pool.push({ entry: e, n: e, tier: tier, stage: si });
        }
      });
    });
    return pool;
  }
  var POOL = buildPool(STAGES);
  var POOL_EASY = buildPool(STAGES_EASY);

  /* 숫자 뒤 목적격 조사 — 끝자리 읽기의 받침으로 고른다(12를·18을·20을·24를) */
  function josaEul(n) {
    return [0, 1, 3, 6, 7, 8].indexOf(Math.abs(Math.round(n)) % 10) >= 0 ? '을' : '를';
  }

  /* 보스 층을 공통 형태로 정규화 */
  function bossFloors(st) {
    return (st.boss.floors || st.boss.layers || []).map(function (l) {
      if (l.kind === 'factor') {
        return {
          kind: 'factor', n: l.n, target: l.n, a: null, b: null,
          need: factorize(l.n).f, label: l.n + josaEul(l.n) + ' 1로 만들기',
          sub: l.n + ' = ' + expo(factorize(l.n).f)
        };
      }
      var t = l.kind === 'gcd' ? gcd(l.a, l.b) : lcm(l.a, l.b);
      return {
        kind: l.kind, a: l.a, b: l.b, target: t,
        need: needOf(l.kind, l.a, l.b), label: (l.kind === 'gcd' ? '최대공약수' : '최소공배수'),
        sub: l.a + ' · ' + l.b
      };
    });
  }

  global.Unit1Data = {
    GAME: GAME,
    PRIMES: PRIMES,
    BLADES: BLADES,
    MISS: MISS,
    STAGES: STAGES,
    STAGES_EASY: STAGES_EASY,
    stagesFor: stagesFor,
    CHALLENGE: CHALLENGE,
    POOL: POOL,
    POOL_EASY: POOL_EASY,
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
    isPrime: isPrime,
    needOf: needOf,
    needList: needList,
    bossFloors: bossFloors
  };
})(window);
