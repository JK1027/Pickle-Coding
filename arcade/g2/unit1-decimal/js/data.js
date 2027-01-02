/* ==========================================================================
   arcade/g2/unit1-decimal/js/data.js — 「소수 검수 컨베이어」
   중2 수학 Ⅰ단원 · 유리수와 순환소수
   · 5스테이지 21문항 (2단계 도전: 5·5·4·4·3 / 1단계 쉬움: 5·5·4·4·2)
   · 오개념 코드 11종 (arcade/docs/grade2-plan.md 3.1)
   ========================================================================== */
(function (global) {
  'use strict';

  var CODES = {
    'denom-2-5-miss': {
      label: '2와 5만 남았는데 순환으로 봄',
      note: '분모의 소인수가 2와 5뿐이면 유한소수예요. 2로만 나누어떨어지면 소수가 끝납니다.'
    },
    'denom-extra-prime': {
      label: '3·7·11이 남았는데 유한으로 봄',
      note: '2와 5가 아닌 소인이 남아 있으면 소수가 끝없이 되풀이됩니다.'
    },
    'reduce-skip': {
      label: '약분 전 분모로 판정',
      note: '약분이 먼저예요. 약분한 뒤의 분모에 어떤 소인이 남는지 보세요.'
    },
    'cycle-digit': {
      label: '순환마디 자릿수를 잘못 셈',
      note: '되풀이되는 부분만, 자릿수만큼 점을 찍어요.'
    },
    'cycle-dot-span': {
      label: '되풀이 안 되는 자리에도 점',
      note: '되풀이되지 않는 자리에는 점이 없어요.'
    },
    'cycle-dot-count': {
      label: '두 자리 순환마디에 점 하나',
      note: '순환마디가 두 자리면 점도 두 개예요.'
    },
    'cycle-to-frac-denom': {
      label: '분모를 10·100으로 씀',
      note: '순환소수의 분모는 9·99·90·900이에요. 10이나 100이 아니에요.'
    },
    'cycle-sub-miss': {
      label: '(전체 − 되풀이 안 하는 부분) 누락',
      note: '되풀이되지 않는 자리를 빼고 90으로 나눠요.'
    },
    'nines-count': {
      label: '9의 개수를 틀림',
      note: '순환마디 자릿수만큼 9를 씁니다. 두 자리면 99예요.'
    },
    'timeout': {
      label: '시간 안에 판정하지 못함',
      note: '카드가 게이트를 지나기 전에 유한·순환을 정해야 해요. 먼저 스캔하고 칸을 고르세요.'
    },
    'cycle-add-decimal': {
      label: '순환소수를 어림 소수로 계산',
      note: '순환소수는 분수로 바꾼 뒤 계산해요. 0.5̇은 0.5가 아니에요.'
    }
  };

  /* --------------------------------------------------------------- 문제 21 */
  var STAGES = [
    {
      badge: '①',
      name: '검수 입문',
      short: '검수 입문',
      concept: '유한소수와 순환소수는 분모의 소인수로 갈린다',
      text: '벨트 위로 분수 카드가 흘러옵니다. <b>카드를 눌러 스캔</b>하면 분모의 소인수만 뜹니다. <b>2와 5만 남았는지 직접 판단</b>해 유한·순환 칸으로 던지세요. 스캔 없이 바로 맞히면 <b>직관 보너스 +45점!</b>',
      tip: '스캔은 <b>길게 누르기</b>(1.25초) 또는 <b>S</b> — 소인수만 알려 줘요. 판정은 <b>←/Enter = 유한</b>, <b>→/Space = 순환</b>.',
      rule: '분모가 2와 5만으로 이루어지면 유한소수',
      guide: ['① 분모 소인수 확인', '② 2와 5만 남으면 유한', '③ 노스캔 즉답 +45점'],
      rounds: [
        {
          kind: 'classify', n: 3, d: 8, answer: 'finite',
          prompt: '<span class="pl">벨트 위</span> <b>3/8</b> — 유한소수일까, 순환소수일까?',
          code: 'denom-2-5-miss'
        },
        {
          kind: 'classify', n: 5, d: 12, answer: 'cycle',
          prompt: '<span class="pl">벨트 위</span> <b>5/12</b> — 유한소수일까, 순환소수일까?',
          code: 'denom-extra-prime'
        },
        {
          kind: 'classify', n: 7, d: 20, answer: 'finite',
          prompt: '<span class="pl">벨트 위</span> <b>7/20</b> — 유한소수일까, 순환소수일까?',
          code: 'denom-2-5-miss'
        },
        {
          kind: 'classify', n: 11, d: 16, answer: 'finite',
          prompt: '<span class="pl">벨트 위</span> <b>11/16</b> — 유한소수일까, 순환소수일까?',
          code: 'denom-2-5-miss'
        },
        {
          kind: 'classify', n: 7, d: 15, answer: 'cycle',
          prompt: '<span class="pl">벨트 위</span> <b>7/15</b> — 유한소수일까, 순환소수일까?',
          code: 'denom-extra-prime'
        }
      ]
    },
    {
      badge: '②',
      name: '약분 먼저',
      short: '약분 먼저',
      concept: '약분한 뒤의 분모로 판정한다',
      text: '이 구역에는 <b>공약수 봉인 카드</b>가 흘러옵니다. 봉인 배지(<b>÷g</b>)를 탭하거나 <b>R</b> 키를 누르면 약분되어 <b>+20점 보너스</b>와 함께 기약분수로 변신합니다. 봉인을 안 풀고 바로 던져도 판정은 돼요.',
      tip: '6/15는 분모 15만 보면 3이 남지만, <b>÷3 봉인을 풀면 2/5</b>라서 유한소수예요.',
      rule: '약분 → 분모의 소인수 확인 → 판정',
      guide: ['① 봉인(÷g) 탭 또는 R', '② 약분 보너스 +20점', '③ 기약분수로 판정'],
      rounds: [
        {
          kind: 'classify', n: 6, d: 15, answer: 'finite', seal: true,
          prompt: '<span class="pl">약분 함정</span> <b>6/15</b> — 약분하고 나면?',
          code: 'reduce-skip'
        },
        {
          kind: 'classify', n: 9, d: 24, answer: 'finite', seal: true,
          prompt: '<span class="pl">약분 함정</span> <b>9/24</b> — 약분하고 나면?',
          code: 'reduce-skip'
        },
        {
          kind: 'classify', n: 4, d: 14, answer: 'cycle', seal: true,
          prompt: '<span class="pl">약분 함정</span> <b>4/14</b> — 약분하고 나면?',
          code: 'denom-extra-prime'
        },
        {
          kind: 'classify', n: 15, d: 40, answer: 'finite', seal: true,
          prompt: '<span class="pl">약분 함정</span> <b>15/40</b> — 약분하고 나면?',
          code: 'reduce-skip'
        },
        {
          kind: 'classify', n: 14, d: 35, answer: 'finite', seal: true,
          prompt: '<span class="pl">약분 함정</span> <b>14/35</b> — 약분하고 나면?',
          code: 'reduce-skip'
        }
      ]
    },
    {
      badge: '③',
      name: '순환마디 읽기',
      short: '순환마디',
      concept: '되풀이되는 부분에만, 자릿수만큼 점을 찍는다',
      text: '라인 끝 <b>순환마디 포탑</b>입니다. 소수 표기에서 <b>되풀이되는 자리</b>를 탭해 점을 찍고 확인하세요. 포탑이 도트 탄환을 쏴 표적을 맞힙니다.',
      tip: '0.1666…은 6만 되풀이돼요. 1에는 점을 찍지 않습니다. → <b>0.16̇</b>',
      rule: '되풀이되는 자리만, 자릿수만큼 점',
      guide: ['① 되풀이 부분 찾기', '② 자릿수만큼 점 찍기', '③ 포탑으로 발사!'],
      rounds: [
        {
          kind: 'cycle', digits: ['3', '3', '3'], dots: [0],
          notation: '0.3̇',
          prompt: '<span class="pl">0.333…</span> 되풀이되는 자리에 점을 찍으세요',
          code: 'cycle-digit'
        },
        {
          kind: 'cycle', digits: ['1', '6', '6'], dots: [1],
          notation: '0.16̇',
          prompt: '<span class="pl">0.1666…</span> 되풀이되는 자리에 점을 찍으세요',
          code: 'cycle-dot-span'
        },
        {
          kind: 'cycle', digits: ['2', '7', '2'], dots: [0, 1],
          notation: '0.2̇7̇',
          prompt: '<span class="pl">0.272727…</span> 되풀이되는 자리에 점을 찍으세요',
          code: 'cycle-dot-count'
        },
        {
          kind: 'cycle', digits: ['8', '3', '3'], dots: [1],
          notation: '0.83̇',
          prompt: '<span class="pl">0.8333…</span> 되풀이되는 자리에 점을 찍으세요',
          code: 'cycle-dot-span'
        }
      ]
    },
    {
      badge: '④',
      name: '순환소수 → 분수',
      short: '분수 조립',
      concept: '순환마디 자릿수만큼 9, 되풀이 안 하는 자리는 0',
      text: '조립대에서 순환소수를 분수로 되돌립니다. <b>분모 카드 9·90·99</b>는 옆에 항상 있습니다. 분자를 입력하고 분모 카드를 골라 <b>조립</b>하세요.',
      tip: '0.12̇은 (12−1)/90 = 11/90. 되풀이되지 않는 <b>1을 빼는 것</b>을 잊지 마세요.',
      rule: '순환마디 1자리 → 9 · 2자리 → 99 · 앞에 안 되풀이 자리 → 90',
      guide: ['① 순환마디 자릿수 세기', '② 9·90·99 고르기', '③ 되풀이 안 하는 자리 빼기'],
      rounds: [
        {
          kind: 'frac', digits: ['3'], dots: [0], value: [1, 3],
          prompt: '<span class="pl">0.3̇</span> 분수로 조립하세요',
          code: 'cycle-to-frac-denom'
        },
        {
          kind: 'frac', digits: ['1', '2'], dots: [1], value: [11, 90],
          prompt: '<span class="pl">0.12̇</span> 분수로 조립하세요',
          code: 'cycle-sub-miss'
        },
        {
          kind: 'frac', digits: ['2', '7'], dots: [0, 1], value: [3, 11],
          prompt: '<span class="pl">0.2̇7̇</span> 분수로 조립하세요',
          code: 'nines-count'
        },
        {
          kind: 'frac', digits: ['1', '6'], dots: [1], value: [1, 6],
          prompt: '<span class="pl">0.16̇</span> 분수로 조립하세요',
          code: 'cycle-sub-miss'
        }
      ]
    },
    {
      badge: '⑤',
      name: '최종 검수 · 포탑 보스',
      short: '최종 검수',
      concept: '위장 분수 → 포탑 반격 → 분수 포격',
      text: '포탑이 라인을 막고 있습니다. <b>3페이즈 직접 조작 보스전</b> — 1실드 위장 분수 판정, 2실드 순환마디 포탑 반격, 3실드 분수 조립 포격으로 실드를 깨세요.',
      tip: '0.5̇ + 0.3̇은 소수로 더하면 0.8이 아니라 <b>8/9</b>. 분수로 바꿔 조립하세요.',
      rule: '실수 1회 = 라인 1칸 손실',
      guide: ['① 3페이즈 직접 조작', '② 실수 1회당 라인 1칸', '③ 포탑 실드 3겹'],
      boss: true,
      bossHp: 3,
      rounds: [
        {
          kind: 'classify', n: 12, d: 30, answer: 'finite', seal: true,
          bossPhase: '1실드 · 위장 분수',
          prompt: '<span class="pl">보스 1실드 · 위장 분수</span> <b>12/30</b> — 약분해 판정하세요',
          code: 'reduce-skip'
        },
        {
          kind: 'cycle', digits: ['4', '5', '4'], dots: [0, 1],
          notation: '0.4̇5̇', bossPhase: '2실드 · 포탑 반격',
          prompt: '<span class="pl">보스 2실드 · 0.454545…</span> 포탑으로 점을 쏴 반격하세요',
          code: 'cycle-dot-count'
        },
        {
          kind: 'frac', digits: ['5'], dots: [0], value: [8, 9],
          /* 합 문항: 조립대 패널에도 0.5̇ + 0.3̇ 두 항을 그대로 그린다(terms) */
          terms: [{ digits: ['5'], dots: [0] }, { digits: ['3'], dots: [0] }],
          expr: '0.5̇ + 0.3̇', bossPhase: '3실드 · 분수 포격',
          prompt: '<span class="pl">보스 3실드 · 0.5̇ + 0.3̇</span> 분수로 조립해 실드를 깨세요',
          code: 'cycle-add-decimal'
        }
      ]
    }
  ];

  /* ------------------------------------------------------- 1단계(쉬움) 사본
     1단계는 "개념 하나 확인" 수준의 문항만 쓰고, 카드 이동·제한 시간이 넉넉하며
     보스 실드는 2겹이다(문항 2개와 일치). 2단계는 위 STAGES 원본 그대로.
     easyOf 에 어느 스테이지의 사본인지 남겨 두어 리포트·디버그에서 구분한다. */
  var EASY = {
    0: {
      tip: '스캔은 <b>분모의 소인수만</b> 보여 줘요. <b>2와 5만 남으면 유한</b>, 다른 소수가 남으면 <b>순환</b>이에요. 노스캔 즉답 +45점!',
      rounds: [
        {
          kind: 'classify', n: 1, d: 4, answer: 'finite',
          prompt: '<span class="pl">벨트 위</span> <b>1/4</b> — 유한소수일까, 순환소수일까?',
          code: 'denom-2-5-miss'
        },
        {
          kind: 'classify', n: 1, d: 3, answer: 'cycle',
          prompt: '<span class="pl">벨트 위</span> <b>1/3</b> — 유한소수일까, 순환소수일까?',
          code: 'denom-extra-prime'
        },
        {
          kind: 'classify', n: 1, d: 8, answer: 'finite',
          prompt: '<span class="pl">벨트 위</span> <b>1/8</b> — 유한소수일까, 순환소수일까?',
          code: 'denom-2-5-miss'
        },
        {
          kind: 'classify', n: 3, d: 5, answer: 'finite',
          prompt: '<span class="pl">벨트 위</span> <b>3/5</b> — 유한소수일까, 순환소수일까?',
          code: 'denom-2-5-miss'
        },
        {
          kind: 'classify', n: 5, d: 6, answer: 'cycle',
          prompt: '<span class="pl">벨트 위</span> <b>5/6</b> — 유한소수일까, 순환소수일까?',
          code: 'denom-extra-prime'
        }
      ]
    },
    1: {
      tip: '3/6은 <b>봉인(÷3)을 풀면 1/2</b>! 약분한 분모에 2와 5만 남으면 유한소수예요.',
      rounds: [
        {
          kind: 'classify', n: 3, d: 6, answer: 'finite', seal: true,
          prompt: '<span class="pl">약분 확인</span> <b>3/6</b> — 약분하고 나면?',
          code: 'reduce-skip'
        },
        {
          kind: 'classify', n: 3, d: 15, answer: 'finite', seal: true,
          prompt: '<span class="pl">약분 확인</span> <b>3/15</b> — 약분하고 나면?',
          code: 'reduce-skip'
        },
        {
          kind: 'classify', n: 2, d: 14, answer: 'cycle', seal: true,
          prompt: '<span class="pl">약분 확인</span> <b>2/14</b> — 약분하고 나면?',
          code: 'denom-extra-prime'
        },
        {
          kind: 'classify', n: 6, d: 12, answer: 'finite', seal: true,
          prompt: '<span class="pl">약분 확인</span> <b>6/12</b> — 약분하고 나면?',
          code: 'reduce-skip'
        },
        {
          kind: 'classify', n: 5, d: 15, answer: 'cycle', seal: true,
          prompt: '<span class="pl">약분 확인</span> <b>5/15</b> — 약분하고 나면?',
          code: 'denom-extra-prime'
        }
      ]
    },
    2: {
      tip: '한 자리만 되풀이되면 점도 <b>한 개</b>. 0.333…은 <b>0.3̇</b>, 0.2727…은 <b>0.2̇7̇</b>이에요.',
      rounds: [
        {
          kind: 'cycle', digits: ['3', '3', '3'], dots: [0],
          notation: '0.3̇',
          prompt: '<span class="pl">0.333…</span> 되풀이되는 자리에 점을 찍으세요',
          code: 'cycle-digit'
        },
        {
          kind: 'cycle', digits: ['7', '7', '7'], dots: [0],
          notation: '0.7̇',
          prompt: '<span class="pl">0.777…</span> 되풀이되는 자리에 점을 찍으세요',
          code: 'cycle-digit'
        },
        {
          kind: 'cycle', digits: ['2', '7', '2'], dots: [0, 1],
          notation: '0.2̇7̇',
          prompt: '<span class="pl">0.272727…</span> 되풀이되는 자리에 점을 찍으세요',
          code: 'cycle-dot-count'
        },
        {
          kind: 'cycle', digits: ['1', '6', '6'], dots: [1],
          notation: '0.16̇',
          prompt: '<span class="pl">0.1666…</span> 되풀이되는 자리에 점을 찍으세요',
          code: 'cycle-dot-span'
        }
      ]
    },
    3: {
      tip: '순환마디가 한 자리면 분모는 <b>9</b>. 0.3̇ = 3/9 = 1/3, 0.6̇ = 6/9 = 2/3이에요.',
      rounds: [
        {
          kind: 'frac', digits: ['3'], dots: [0], value: [1, 3],
          prompt: '<span class="pl">0.3̇</span> 분수로 조립하세요',
          code: 'cycle-to-frac-denom'
        },
        {
          kind: 'frac', digits: ['6'], dots: [0], value: [2, 3],
          prompt: '<span class="pl">0.6̇</span> 분수로 조립하세요',
          code: 'cycle-to-frac-denom'
        },
        {
          kind: 'frac', digits: ['1'], dots: [0], value: [1, 9],
          prompt: '<span class="pl">0.1̇</span> 분수로 조립하세요',
          code: 'cycle-to-frac-denom'
        },
        {
          kind: 'frac', digits: ['5'], dots: [0], value: [5, 9],
          prompt: '<span class="pl">0.5̇</span> 분수로 조립하세요',
          code: 'cycle-to-frac-denom'
        }
      ]
    },
    4: {
      bossHp: 2,
      guide: ['① 2페이즈 직접 조작', '② 실수 1회당 라인 1칸', '③ 포탑 실드 2겹'],
      tip: '3/15는 약분하면 <b>1/5</b>(유한). 0.5̇은 분모 <b>9</b> 카드와 <b>5</b>로 조립해요.',
      rounds: [
        {
          kind: 'classify', n: 3, d: 15, answer: 'finite', seal: true,
          bossPhase: '1실드 · 위장 분수',
          prompt: '<span class="pl">보스 1실드 · 위장 분수</span> <b>3/15</b> — 약분해 판정하세요',
          code: 'reduce-skip'
        },
        {
          kind: 'frac', digits: ['5'], dots: [0], value: [5, 9],
          bossPhase: '2실드 · 분수 포격',
          prompt: '<span class="pl">보스 2실드 · 0.5̇</span> 분수로 조립해 실드를 깨세요',
          code: 'cycle-to-frac-denom'
        }
      ]
    }
  };

  var LEVELS = [
    { id: 1, name: '1단계', tag: '쉬움', note: '개념 확인 문항 · 카드가 천천히 · 제한 시간 여유 · 보스 실드 2겹' },
    { id: 2, name: '2단계', tag: '도전', note: '기존 문항 · 원래 속도와 제한 시간 · 보스 실드 3겹' }
  ];

  function makeEasy(st, i) {
    var e = EASY[i];
    if (!e) return st;
    var out = {};
    Object.keys(st).forEach(function (k) { out[k] = st[k]; });
    if (e.rounds) out.rounds = e.rounds;
    if (e.tip) out.tip = e.tip;
    if (e.guide) out.guide = e.guide;
    if (e.bossHp) out.bossHp = e.bossHp;
    out.easyOf = i;
    return out;
  }

  var STAGES_EASY = STAGES.map(makeEasy);
  function stagesFor(lv) { return lv === 1 ? STAGES_EASY : STAGES; }
  function levelInfo(lv) { return LEVELS[lv === 1 ? 0 : 1]; }

  /* ------------------------------------------------------------- 소인수분해 */
  function primeFactors(n) {
    var out = [], d = 2;
    while (d * d <= n) {
      while (n % d === 0) { out.push(d); n /= d; }
      d++;
    }
    if (n > 1) out.push(n);
    return out;
  }
  function gcd(a, b) { while (b) { var t = a % b; a = b; b = t; } return a; }
  function reduce(n, d) { var g = gcd(n, d); return [n / g, d / g]; }
  function isFiniteDen(d) {
    var f = primeFactors(d);
    for (var i = 0; i < f.length; i++) if (f[i] !== 2 && f[i] !== 5) return false;
    return true;
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

  /* 분모 스캔 정보 — 약분 → 소인수 */
  function scanInfo(n, d) {
    var r = reduce(n, d);
    var f = primeFactors(r[1]);
    var extra = f.filter(function (p) { return p !== 2 && p !== 5; });
    return {
      rn: r[0], rd: r[1], reduced: r[0] !== n || r[1] !== d, factors: f,
      extra: extra, finite: extra.length === 0
    };
  }

  /* ------------------------------------------------------------ 문제 생성기 */
  var FINITE_D = [4, 5, 8, 10, 16, 20, 25, 40, 50];
  var CYCLE_D = [3, 6, 7, 9, 11, 12, 14, 15, 18, 21, 22, 24, 30, 45];

  /* 1단계(쉬움) 생성 풀 — 작은 분모, 한 자리 순환마디만 */
  var FINITE_D_EASY = [4, 5, 8, 10];
  var CYCLE_D_EASY = [3, 6, 9];

  function genClassify(prog, easy) {
    var finite = Math.random() < 0.5;
    var pool = easy ? (finite ? FINITE_D_EASY : CYCLE_D_EASY) : (finite ? FINITE_D : CYCLE_D);
    var d = pick(pool);
    if (!easy && prog >= 2 && Math.random() < 0.5) d = pick(pool.concat(pool));
    var n = rnd(1, Math.min(d - 1, easy ? 8 : 29));
    /* 너무 자명한 1/2 · 1/3은 살짝 피한다 */
    var info = scanInfo(n, d);
    var answer = info.finite ? 'finite' : 'cycle';
    var code;
    if (info.reduced) code = 'reduce-skip';
    else code = info.finite ? 'denom-2-5-miss' : 'denom-extra-prime';
    var seal = !!(info.reduced && Math.random() < 0.7);
    return {
      kind: 'classify', n: n, d: d, answer: answer, code: code, seal: seal,
      prompt: '<span class="pl">벨트 위</span> <b>' + n + '/' + d + '</b> — 유한소수일까, 순환소수일까?'
    };
  }

  var CYCLE_TPL = [
    { digits: ['3', '3', '3'], dots: [0], notation: '0.3̇' },
    { digits: ['1', '6', '6'], dots: [1], notation: '0.16̇' },
    { digits: ['2', '7', '2'], dots: [0, 1], notation: '0.2̇7̇' },
    { digits: ['4', '5', '4'], dots: [0, 1], notation: '0.4̇5̇' },
    { digits: ['8', '3', '3'], dots: [1], notation: '0.83̇' },
    { digits: ['0', '9', '0'], dots: [0, 1], notation: '0.0̇9̇' },
    /* 예전 템플릿(4·1·6, 마지막 자리에 점 하나)은 0.41666…처럼 석 자리 안에서
       되풀이가 한 번만 보여 모호했다 → 0.13̇ = 0.1333…처럼 세 자리 안에서
       반복이 또렷한 소수로 바꿔 둔다 */
    { digits: ['1', '3', '3'], dots: [1], notation: '0.13̇' },
    { digits: ['6', '3', '6'], dots: [0, 1], notation: '0.6̇3̇' }
  ];
  var FRAC_TPL = [
    { digits: ['3'], dots: [0], value: [1, 3] },
    { digits: ['6'], dots: [0], value: [2, 3] },
    { digits: ['1'], dots: [0], value: [1, 9] },
    { digits: ['1', '2'], dots: [1], value: [11, 90] },
    { digits: ['2', '7'], dots: [0, 1], value: [3, 11] },
    { digits: ['4', '5'], dots: [0, 1], value: [5, 11] },
    { digits: ['8', '3'], dots: [1], value: [5, 6] },
    { digits: ['1', '6'], dots: [1], value: [1, 6] },
    { digits: ['0', '9'], dots: [0, 1], value: [1, 11] },
    { digits: ['6', '3'], dots: [0, 1], value: [7, 11] }
  ];

  var CYCLE_TPL_EASY = [
    { digits: ['3', '3', '3'], dots: [0], notation: '0.3̇' },
    { digits: ['6', '6', '6'], dots: [0], notation: '0.6̇' },
    { digits: ['7', '7', '7'], dots: [0], notation: '0.7̇' },
    { digits: ['1', '1', '1'], dots: [0], notation: '0.1̇' },
    { digits: ['4', '4', '4'], dots: [0], notation: '0.4̇' },
    { digits: ['2', '7', '2'], dots: [0, 1], notation: '0.2̇7̇' }
  ];
  var FRAC_TPL_EASY = [
    { digits: ['3'], dots: [0], value: [1, 3] },
    { digits: ['6'], dots: [0], value: [2, 3] },
    { digits: ['1'], dots: [0], value: [1, 9] },
    { digits: ['2'], dots: [0], value: [2, 9] },
    { digits: ['4'], dots: [0], value: [4, 9] },
    { digits: ['5'], dots: [0], value: [5, 9] }
  ];

  function decText(t) {
    var s = '0.' + t.digits.join('');
    return s + (t.notation ? '' : '…');
  }

  function genCycle(easy) {
    var t = pick(easy ? CYCLE_TPL_EASY : CYCLE_TPL);
    return {
      kind: 'cycle', digits: t.digits.slice(), dots: t.dots.slice(), notation: t.notation,
      prompt: '<span class="pl">' + decText(t) + '…</span> 되풀이되는 자리에 점을 찍으세요',
      code: t.dots.length > 1 ? 'cycle-dot-count' : 'cycle-digit'
    };
  }

  /* 점 표기(0.12̇) — 조합 문자(U+0307)를 되풀이되는 자리 뒤에 붙인다 */
  function dotted(digits, dots) {
    return '0.' + digits.map(function (d, i) {
      return d + ((dots || []).indexOf(i) >= 0 ? '\u0307' : '');
    }).join('');
  }

  function genFrac(easy) {
    var t = pick(easy ? FRAC_TPL_EASY : FRAC_TPL);
    return {
      kind: 'frac', digits: t.digits.slice(), dots: t.dots.slice(), value: t.value.slice(),
      prompt: '<span class="pl">' + dotted(t.digits, t.dots) + '</span> 분수로 조립하세요',
      code: 'cycle-to-frac-denom'
    };
  }

  function choiceSet() {
    var sets = [
      {
        prompt: '<span class="pl">0.5̇ + 0.3̇</span> 계산 결과는?',
        choices: ['8/9', '0.8', '4/9', '0.9'], answer: 0,
        explain: '5/9 + 3/9 = 8/9. 소수로 어림하면 0.8로 보이지만 정확한 값이 아니에요.',
        code: 'cycle-add-decimal'
      },
      {
        prompt: '<span class="pl">0.8̇ × 3</span> 계산 결과는?',
        choices: ['8/3', '2.4', '8/9', '2.7'], answer: 0,
        explain: '8/9 × 3 = 8/3 = 2.6̇. 소수 2.4로 어림하면 어긋나요.',
        code: 'cycle-add-decimal'
      },
      {
        prompt: '<span class="pl">0.4̇ + 0.2̇</span> 계산 결과는?',
        choices: ['2/3', '0.6', '1/3', '0.66'], answer: 0,
        explain: '4/9 + 2/9 = 6/9 = 2/3. 0.6은 어림값이에요.',
        code: 'cycle-add-decimal'
      },
      {
        prompt: '<span class="pl">0.1̇ × 9</span> 계산 결과는?',
        choices: ['1', '0.9', '1/9', '0.1'], answer: 0,
        explain: '1/9 × 9 = 1. 0.111… × 9 = 0.999… = 1이에요.',
        code: 'cycle-add-decimal'
      }
    ];
    var s = pick(sets);
    return {
      kind: 'choice', prompt: s.prompt, choices: s.choices.slice(), answer: s.answer,
      explain: s.explain, code: s.code
    };
  }

  function shuffleAll(all) {
    for (var i = all.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = all[i]; all[i] = all[j]; all[j] = t;
    }
    return all;
  }

  /* 1단계(쉬움) 보기 — 개념을 바로 확인하는 한 줄 문항만 */
  function easyChoiceSet() {
    var sets = [
      {
        prompt: '<span class="pl">0.3̇</span>을 바르게 나타낸 분수는?',
        choices: ['1/3', '3/10', '3/100', '1/30'], answer: 0,
        explain: '0.3̇ = 3/9 = 1/3. 순환마디 한 자리면 분모는 9예요.',
        code: 'cycle-to-frac-denom'
      },
      {
        prompt: '<span class="pl">0.6̇</span>을 바르게 나타낸 분수는?',
        choices: ['2/3', '6/10', '1/3', '1/6'], answer: 0,
        explain: '0.6̇ = 6/9 = 2/3. 분모는 9, 약분하면 2/3예요.',
        code: 'cycle-to-frac-denom'
      },
      {
        prompt: '<span class="pl">2 ÷ 5</span>를 소수로 나타내면?',
        choices: ['0.4', '0.25', '0.2', '4.5'], answer: 0,
        explain: '2/5 = 0.4. 분모가 5뿐이라 유한소수예요.',
        code: 'denom-2-5-miss'
      },
      {
        prompt: '<span class="pl">1 ÷ 3</span>을 소수로 나타내면?',
        choices: ['0.333…', '0.3', '0.13…', '3.1'], answer: 0,
        explain: '1/3 = 0.333… = 0.3̇. 3이 끝없이 되풀이돼요.',
        code: 'denom-extra-prime'
      }
    ];
    var s = pick(sets);
    return {
      kind: 'choice', prompt: s.prompt, choices: s.choices.slice(), answer: s.answer,
      explain: s.explain, code: s.code
    };
  }

  function easyFiniteChoice() {
    var finitePool = ['1/4', '3/5', '7/8', '9/10'];
    var cycPool = ['1/3', '5/6', '4/9', '2/7'];
    var ok = pick(finitePool);
    var rest = [];
    while (rest.length < 3) {
      var c = pick(cycPool);
      if (rest.indexOf(c) < 0) rest.push(c);
    }
    var all = shuffleAll([ok].concat(rest));
    return {
      kind: 'choice', prompt: '다음 중 <b>유한소수</b>로 나타낼 수 있는 분수는?',
      choices: all, answer: all.indexOf(ok),
      explain: ok + '만 분모의 소인수가 2와 5뿐이에요. 나머지는 다른 소인이 남습니다.',
      code: 'denom-extra-prime'
    };
  }

  function genFiniteChoice() {
    var finitePool = ['1/25', '3/8', '7/20', '9/40', '1/16'];
    var cycPool = ['1/6', '7/12', '5/18', '2/21', '5/24'];
    var ok = pick(finitePool);
    var rest = [];
    while (rest.length < 3) {
      var c = pick(cycPool);
      if (rest.indexOf(c) < 0) rest.push(c);
    }
    var all = [ok].concat(rest);
    /* 섞기 */
    for (var i = all.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = all[i]; all[i] = all[j]; all[j] = t;
    }
    return {
      kind: 'choice', prompt: '다음 중 <b>유한소수</b>로 나타낼 수 있는 분수는?',
      choices: all, answer: all.indexOf(ok),
      explain: ok + '만 분모의 소인수가 2와 5뿐이에요. 나머지는 3이나 7 같은 다른 소인이 남습니다.',
      code: 'denom-extra-prime'
    };
  }

  function genChoice(easy) {
    if (easy) return Math.random() < 0.45 ? easyFiniteChoice() : easyChoiceSet();
    return Math.random() < 0.45 ? genFiniteChoice() : choiceSet();
  }

  function genRound(prog, easy) {
    var r = Math.random();
    if (easy) {
      if (r < 0.42) return genClassify(prog, true);
      if (r < 0.68) return genCycle(true);
      if (r < 0.90) return genFrac(true);
      return genChoice(true);
    }
    if (r < 0.34) return genClassify(prog);
    if (r < 0.56) return genCycle();
    if (r < 0.80) return genFrac();
    return genChoice();
  }

  /* 스테이지별 생성 비중 — 무한·타임어택에서 단계가 오르면 판정이 줄고 조립이 는다 */
  function genForStage(stageIdx, level, easy) {
    if (easy) {
      if (stageIdx <= 1) return Math.random() < 0.72 ? genClassify(level, true) : genCycle(true);
      if (stageIdx === 2) return Math.random() < 0.60 ? genCycle(true) : genClassify(level, true);
      if (stageIdx === 3) return Math.random() < 0.65 ? genFrac(true) : genClassify(level, true);
      var er = Math.random();
      if (er < 0.40) return genClassify(level, true);
      if (er < 0.65) return genCycle(true);
      if (er < 0.85) return genFrac(true);
      return genChoice(true);
    }
    if (stageIdx <= 1) return Math.random() < 0.72 ? genClassify(level) : genCycle();
    if (stageIdx === 2) return Math.random() < 0.66 ? genCycle() : genClassify(level);
    if (stageIdx === 3) return Math.random() < 0.66 ? genFrac() : genClassify(level);
    var r = Math.random();
    if (r < 0.36) return genClassify(level);
    if (r < 0.56) return genCycle();
    if (r < 0.78) return genFrac();
    return genChoice();
  }

  /* 모드별 웨이브 생성기 — 조작 전환 피로를 줄이고 컨베이어 리듬을 유지한다
     · timeattack: 분류 5연속 → 순환마디 포탑 1회 (60초 컨베이어 러시)
     · endless / challenge: 분류 4연속 → 포탑 2연속 → 분수 조립 1회 */
  function genForMode(m, seqIdx, prog, easy) {
    if (m === 'timeattack') {
      return (seqIdx % 6 < 5) ? genClassify(prog, easy) : genCycle(easy);
    }
    var k = seqIdx % 7;
    if (k < 4) return genClassify(prog, easy);
    if (k < 6) return genCycle(easy);
    return genFrac(easy);
  }

  /* 화면에 보여줄 소수 표기 — 캔버스가 직접 그린다 */
  function decView(t) {
    return { lead: '0.', digits: t.digits.slice(), dots: t.dots.slice(), trail: t.notation ? '' : '…' };
  }

  global.ARC1 = {
    unit: 'g2.1',
    gameId: 'decimal-conveyor',
    unitLabel: '중2 수학 · Ⅰ단원 · 유리수와 순환소수',
    title: '소수 검수 컨베이어',
    stages: STAGES,
    stagesEasy: STAGES_EASY,
    stagesFor: stagesFor,
    levelInfo: levelInfo,
    levels: LEVELS,
    codes: CODES,
    util: {
      primeFactors: primeFactors, gcd: gcd, reduce: reduce, isFiniteDen: isFiniteDen,
      scanInfo: scanInfo, pick: pick, rnd: rnd, decView: decView
    },
    gen: {
      classify: genClassify, cycle: genCycle, frac: genFrac, choice: genChoice,
      round: genRound, forStage: genForStage, forMode: genForMode
    }
  };
})(window);
