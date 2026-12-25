/* ==========================================================================
   arcade/g2/unit4-system/js/data.js — 「가감법 해독 관제소 · 교점 봉인」
   중2 수학 Ⅳ단원 · 연립일차방정식
   --------------------------------------------------------------------------
   설계 원본: arcade/docs/grade2-plan.md §1장(공통 기준) · §3.4(Ⅳ단원)
   · 5스테이지 17문항 — §3.4 문제표의 수치·정답·대표 오답·오개념·피드백을 그대로 쓴다(2단계 도전).
   · 1단계(쉬움)는 EASY 사본 16문항(⑤ 보스 4문항) — 작은 정수 개념 확인 위주.
   · 스테이지 배분: ① 1~3 · ② 4~6 · ③ 7~9 · ④ 10~12 · ⑤ 13~17
   · 한 라운드 = 1~3개의 '스텝'. 스텝 여섯 가지:
       pair  — 순서쌍 카드를 두 검문 램프에 통과시킨다        (①)
       scale — 레일의 식 카드를 정수배로 복제해 계수를 맞춘다 (③⑤)
       elim  — 두 레일을 겹쳐 같은 문자를 소거한다            (②③⑤)
       sub   — 한 식을 다른 식의 문자 슬롯에 밀어 넣는다      (④)
       point — 남은 해를 교점에 찍어 봉인한다                 (②③④⑤)
       card  — 판정 카드를 고른다 (무수히 많다·없다·활용·계수)
   · 스텝 자료형
       { type:'pair',  ask, cards:[{x,y}], ok, code, note, steps }
       { type:'card',  ask, opts:[{label,ok,code}], note, steps, pairShown }
       { type:'scale', target:2, mult:2, opts:[{m,ok}], hi:'x', code, note, steps }
       { type:'elim',  op:'+'|'−', code, note, steps, result, solved, zero, keep }
       { type:'sub',   card, var:'y', slots:['x','y'], code, note, steps, result, simplified }
       { type:'point', x, y, range:[0,6], code, note, steps }
   ========================================================================== */
(function (global) {
  'use strict';

  var GAME = {
    id: 'system-solver',
    unit: 4,
    title: '가감법 해독 관제소 · 교점 봉인',
    subtitle: '중2 수학 4단원 · 연립일차방정식',
    saveKey: 'arcade.g2.4.system-solver.save'
  };

  /* ------------------------------------------------------------ 오개념 8종 */
  var CODES = {
    'pair-order': {
      label: 'x와 y를 바꿔 답함',
      note: '순서쌍은 (x, y) 순서예요.',
      line: '오늘은 <b>순서쌍은 (x, y) 순서</b>라는 것만 짚어 주세요.'
    },
    'one-eq-only': {
      label: '한 식만 만족하는 쌍을 해로',
      note: '해는 두 식을 동시에 만족해야 해요.',
      line: '오늘은 <b>두 식을 동시에</b> 확인해야 한다는 것만 짚어 주세요.'
    },
    'coefficient-not-matched': {
      label: '계수를 맞추지 않고 소거',
      note: '같은 문자의 계수를 먼저 같게 만들어요.',
      line: '오늘은 <b>계수를 먼저 맞춘다</b>만 한 문제로 확인해 주세요.'
    },
    'substitute-miss': {
      label: '대입 뒤 정리 오류',
      note: '대입한 뒤 동류항을 모아요.',
      line: '오늘은 <b>대입한 뒤 동류항 모으기</b>만 짚어 주세요.'
    },
    'inf-solutions-miss': {
      label: '무수히 많음을 모름',
      note: '두 식이 같은 직선이면 해가 무수히 많아요.',
      line: '오늘은 <b>두 식이 겹치면 해가 무수히 많다</b>만 확인해 주세요.'
    },
    'no-solution-miss': {
      label: '해가 없음을 모름',
      note: '평행하면 만나지 않아 해가 없어요.',
      line: '오늘은 <b>평행하면 만나지 않는다</b>만 확인해 주세요.'
    },
    'ax-solve-miss': {
      label: '해를 구한 뒤 계수 계산 오류',
      note: '해를 먼저 구하고 대입해요.',
      line: '오늘은 <b>해를 먼저 구하고 계수에 대입</b>만 짚어 주세요.'
    },
    'sign-add-sub': {
      label: '더할 것과 뺄 것을 바꿈',
      note: '같은 항의 부호를 보고 더할지 뺄지 정해요.',
      line: '오늘은 <b>부호가 같으면 빼고, 반대면 더한다</b>만 확인해 주세요.'
    },
    /* 운영 코드 — 오개념이 아니라 시간 초과를 따로 센다 */
    'time-out': {
      label: '시간 초과로 판단 못 함',
      note: '시간이 다 되기 전에 레일을 움직여야 해요.',
      line: '오늘은 <b>손이 늦은 학생</b>에게 소거 기준을 한 줄로 알려 주세요.'
    }
  };

  function E(a, b, c) { return { a: a, b: b, c: c }; }

  /* ------------------------------------------------------------- 표기 도구 */
  function neg(n) { return n < 0 ? '−' + Math.abs(n) : String(n); }
  function term(k, v) {
    if (k === 0) return '';
    if (k === 1) return v;
    if (k === -1) return '−' + v;
    return neg(k) + v;
  }
  function fmtEq(e) {
    var s = '';
    if (e.a !== 0) s += term(e.a, 'x');
    if (e.b !== 0) {
      if (s) s += e.b > 0 ? ' + ' : ' − ';
      else if (e.b < 0) s += '−';
      s += (Math.abs(e.b) === 1 ? '' : Math.abs(e.b)) + 'y';
    }
    if (!s) s = '0';
    return s + ' = ' + neg(e.c);
  }
  function fmtPair(x, y) { return '(' + neg(x) + ', ' + neg(y) + ')'; }
  function fmtSys(sys) { return fmtEq(sys.e1) + ' , ' + fmtEq(sys.e2); }
  /* 끝 글자에 맞는 조사 — 숫자는 읽는 소리(영 일 삼 육 칠 팔=받침 있음)로 고른다.
     생성 문항의 'x + 2을'·'2x − 3를'처럼 숫자 뒤 조사가 틀리던 것 정정 */
  function josaEnd(s, withB, withoutB) {
    s = String(s).trim();
    var c = s.charAt(s.length - 1);
    if (c >= '0' && c <= '9') return '013678'.indexOf(c) >= 0 ? withB : withoutB;
    if (c >= '가' && c <= '힣') return ((c.charCodeAt(0) - 0xAC00) % 28) ? withB : withoutB;
    return withoutB;   /* x·y 등 영문자로 끝나면 받침 없음(엑스를·와이를) */
  }

  /* -------------------------------------------------------------- 스테이지 */
  var STAGES = [
    /* ================================================================ ① */
    {
      id: 's1', badge: '①', name: '해 확인', short: '해 확인',
      concept: '두 식을 <b>동시에</b> 만족하는 순서쌍만 해입니다. 한 식만 맞으면 해가 아니에요.',
      text: '관제소의 두 레일 ①·②가 식을 나눠 들고 있습니다. <b>순서쌍 카드</b>를 레일에 올리면 두 검문 램프가 값을 하나씩 확인합니다. <b>두 램프가 모두 초록</b>이 되는 카드를 고르세요.',
      tip: '카드를 탭하면 ①·② 검문 램프가 차례로 켜집니다. 1 2 키로도 고를 수 있어요.',
      recap: '해는 두 식을 동시에 만족하는 순서쌍. (x, y) 순서를 지켜요.',
      minutes: '3분',
      rounds: [
        {
          q: 'x + y = 5 ,  x − y = 1', sys: { e1: E(1, 1, 5), e2: E(1, -1, 1) },
          steps: [{
            type: 'pair', ask: '두 식을 동시에 만족하는 순서쌍은?',
            cards: [{ x: 3, y: 2 }, { x: 2, y: 3 }], ok: 0,
            code: 'pair-order',
            note: '두 식에 넣어 확인해요. 3+2=5, 3−2=1.',
            steps: '3 + 2 = 5 ✓ ,  3 − 2 = 1 ✓'
          }]
        },
        {
          q: 'x + y = 7 ,  x − y = 3', sys: { e1: E(1, 1, 7), e2: E(1, -1, 3) },
          steps: [{
            type: 'pair', ask: '두 식을 동시에 만족하는 순서쌍은?',
            cards: [{ x: 5, y: 2 }, { x: 4, y: 3 }], ok: 0,
            code: 'one-eq-only',
            note: '한 식만 만족하면 해가 아니에요. 4+3=7이지만 4−3=1이에요.',
            steps: '5 + 2 = 7 ✓ ,  5 − 2 = 3 ✓'
          }]
        },
        {
          q: '(3, 1) 은  x + y = 4 , x − y = 1 의 해인가?', sys: { e1: E(1, 1, 4), e2: E(1, -1, 1) },
          steps: [{
            type: 'card', ask: '(3, 1)은 두 식을 모두 만족하는가?',
            pairShown: { x: 3, y: 1 },
            opts: [
              { label: '아니다 — ②를 만족하지 않아요', ok: true },
              { label: '맞다 — 두 식 모두 만족해요', code: 'one-eq-only' }
            ],
            note: '3−1=2이지 1이 아니에요. 두 식을 모두 봐야 해요.',
            steps: '① 3 + 1 = 4 ✓ ,  ② 3 − 1 = 2 ✗  →  해가 아니다'
          }]
        }
      ]
    },

    /* ================================================================ ② */
    {
      id: 's2', badge: '②', name: '가감법 기초', short: '가감 기초',
      concept: '같은 문자의 <b>계수가 같으면 빼고</b>, <b>부호가 반대면 더하면</b> 그 문자가 사라집니다.',
      text: '두 레일 사이에 <b>소거 슬롯</b>이 열렸습니다. <b>+</b> 또는 <b>−</b> 마디를 눌러 두 레일을 겹치세요. 같은 문자가 금빛 먼지로 흩어지고 한 줄만 남습니다.',
      tip: '계수와 부호를 보고 + / − 를 고르세요. 남은 식의 해를 교점에 찍으면 봉인됩니다.',
      recap: '부호가 같으면 빼기, 부호가 반대면 더하기 — 그 한 줄로 문자가 사라집니다.',
      minutes: '4분',
      rounds: [
        {
          q: '2x + 3y = 12 ,  2x − y = 4', sys: { e1: E(2, 3, 12), e2: E(2, -1, 4) },
          steps: [
            {
              type: 'elim', op: '−', code: 'sign-add-sub',
              result: '4y = 8', solved: 'y = 2', hi: 'x',
              note: '빼면 x가 사라지고 4y=8, y=2예요. ①에 넣으면 2x+6=12 → x=3.',
              steps: '(2x+3y) − (2x−y) = 12 − 4  →  4y = 8  →  y = 2'
            },
            {
              type: 'point', x: 3, y: 2, range: [0, 5], code: 'pair-order',
              note: 'y=2를 ①에 넣으면 2x+6=12, x=3. 두 직선이 만나는 곳이 (3, 2)예요.',
              steps: 'y = 2  →  2x + 6 = 12  →  x = 3  →  (3, 2)'
            }
          ]
        },
        {
          q: 'x + 2y = 8 ,  x − 2y = 0', sys: { e1: E(1, 2, 8), e2: E(1, -2, 0) },
          steps: [
            {
              type: 'elim', op: '+', code: 'sign-add-sub',
              result: '2x = 8', solved: 'x = 4', hi: 'y',
              note: '+2y와 −2y는 부호가 반대 — 더하면 y가 사라져요.',
              steps: '(x+2y) + (x−2y) = 8 + 0  →  2x = 8  →  x = 4'
            },
            {
              type: 'point', x: 4, y: 2, range: [0, 6], code: 'pair-order',
              note: 'x=4를 ②에 넣으면 4−2y=0, y=2. 교점은 (4, 2).',
              steps: 'x = 4  →  4 − 2y = 0  →  y = 2  →  (4, 2)'
            }
          ]
        },
        {
          q: '3x − y = 5 ,  x + y = 7', sys: { e1: E(3, -1, 5), e2: E(1, 1, 7) },
          steps: [
            {
              type: 'elim', op: '+', code: 'sign-add-sub',
              result: '4x = 12', solved: 'x = 3', hi: 'y',
              note: '−y와 +y는 부호가 반대 — 더하면 4x=12, x=3이에요.',
              steps: '(3x−y) + (x+y) = 5 + 7  →  4x = 12  →  x = 3'
            },
            {
              type: 'point', x: 3, y: 4, range: [0, 6], code: 'pair-order',
              note: 'x=3을 ②에 넣으면 3+y=7, y=4. 교점은 (3, 4).',
              steps: 'x = 3  →  3 + y = 7  →  y = 4  →  (3, 4)'
            }
          ]
        }
      ]
    },

    /* ================================================================ ③ */
    {
      id: 's3', badge: '③', name: '계수 맞추기', short: '계수 맞추기',
      concept: '계수가 다르면 <b>한 식을 정수배로 복제</b>해 같은 문자의 계수를 먼저 맞춥니다.',
      text: '레일 ②의 식 카드에 <b>스케일 다이얼</b>이 달렸습니다. 카드를 <b>×2 · ×3</b>으로 복제하면 계수가 자석처럼 붙습니다. 맞추지 않고 겹치면 레일이 비틀립니다.',
      tip: '맞출 문자를 고르고 ×2를 눌러 보세요. 계수가 딱 맞으면 딸깍 소리와 함께 붙습니다.',
      recap: '계수를 맞춘 뒤에 소거. 이 순서가 ③단원의 전부입니다.',
      minutes: '4분',
      rounds: [
        {
          q: '2x + 3y = 13 ,  x + y = 5', sys: { e1: E(2, 3, 13), e2: E(1, 1, 5) },
          steps: [
            {
              type: 'scale', target: 2, mult: 2, hi: 'x', code: 'coefficient-not-matched',
              opts: [{ m: 2, ok: true }, { m: 3 }, { m: 1 }],
              note: '②를 2배로 복제해 계수를 맞춰요.',
              steps: '② × 2  →  2x + 2y = 10'
            },
            {
              type: 'elim', op: '−', code: 'sign-add-sub',
              result: 'y = 3', solved: 'y = 3', hi: 'x',
              note: 'x의 계수가 2로 같아졌으니 빼면 y만 남아요.',
              steps: '(2x+3y) − (2x+2y) = 13 − 10  →  y = 3'
            },
            {
              type: 'point', x: 2, y: 3, range: [0, 5], code: 'pair-order',
              note: 'y=3을 ②에 넣으면 x+3=5, x=2. 교점은 (2, 3).',
              steps: 'y = 3  →  x + 3 = 5  →  x = 2  →  (2, 3)'
            }
          ]
        },
        {
          q: '3x + 2y = 16 ,  x + y = 6', sys: { e1: E(3, 2, 16), e2: E(1, 1, 6) },
          steps: [
            {
              type: 'scale', target: 2, mult: 2, hi: 'y', code: 'coefficient-not-matched',
              opts: [{ m: 2, ok: true }, { m: 3 }, { m: 1 }],
              note: '②를 2배(2x+2y=12)로 만들고 빼요.',
              steps: '② × 2  →  2x + 2y = 12'
            },
            {
              type: 'elim', op: '−', code: 'sign-add-sub',
              result: 'x = 4', solved: 'x = 4', hi: 'y',
              note: 'y의 계수가 2로 같아졌어요. 빼면 x만 남습니다.',
              steps: '(3x+2y) − (2x+2y) = 16 − 12  →  x = 4'
            },
            {
              type: 'point', x: 4, y: 2, range: [0, 6], code: 'pair-order',
              note: 'x=4를 ②에 넣으면 4+y=6, y=2. 교점은 (4, 2).',
              steps: 'x = 4  →  4 + y = 6  →  y = 2  →  (4, 2)'
            }
          ]
        },
        {
          q: '5x + 2y = 16 ,  2x − y = 1', sys: { e1: E(5, 2, 16), e2: E(2, -1, 1) },
          steps: [
            {
              type: 'scale', target: 2, mult: 2, hi: 'y', code: 'coefficient-not-matched',
              opts: [{ m: 2, ok: true }, { m: 3 }, { m: 1 }],
              note: '②를 2배(4x−2y=2)로 만들어 더해요.',
              steps: '② × 2  →  4x − 2y = 2'
            },
            {
              type: 'elim', op: '+', code: 'sign-add-sub',
              result: '9x = 18', solved: 'x = 2', hi: 'y',
              note: '+2y와 −2y — 부호가 반대라 더하면 사라져요.',
              steps: '(5x+2y) + (4x−2y) = 16 + 2  →  9x = 18  →  x = 2'
            },
            {
              type: 'point', x: 2, y: 3, range: [0, 5], code: 'pair-order',
              note: 'x=2를 ②에 넣으면 4−y=1, y=3. 교점은 (2, 3).',
              steps: 'x = 2  →  4 − y = 1  →  y = 3  →  (2, 3)'
            }
          ]
        }
      ]
    },

    /* ================================================================ ④ */
    {
      id: 's4', badge: '④', name: '대입법', short: '대입법',
      concept: '한 문자가 <b>이미 풀려 있는 식</b>은 다른 식의 그 문자 자리에 밀어 넣습니다.',
      text: '레일 ①이 <b>y = 2x</b>처럼 이미 풀린 식을 들고 있습니다. 이 카드를 ②의 <b>y 슬롯</b>에 밀어 넣으면 자리표시가 <b>2x</b>로 바뀌며 한 문자만 남습니다.',
      tip: '카드가 정의하는 문자를 고르세요 — y = 2x는 y 자리에 들어갑니다.',
      recap: '대입은 문자를 다른 문자로 바꾸는 일. 넣은 뒤 동류항을 모읍니다.',
      minutes: '4분',
      rounds: [
        {
          q: 'y = 2x ,  x + y = 9', sys: { e1: E(-2, 1, 0), e2: E(1, 1, 9) },
          steps: [
            {
              type: 'sub', card: 'y = 2x', var: 'y', slots: ['x', 'y'], code: 'substitute-miss',
              result: 'x + 2x = 9', simplified: '3x = 9',
              note: 'y 자리에 2x를 넣으면 3x=9. y가 사라졌어요.',
              steps: 'x + (2x) = 9  →  3x = 9  →  x = 3 , y = 6'
            },
            {
              type: 'point', x: 3, y: 6, range: [0, 7], code: 'pair-order',
              note: 'x=3을 y=2x에 넣으면 y=6. 교점은 (3, 6).',
              steps: 'x = 3  →  y = 2 × 3 = 6  →  (3, 6)'
            }
          ]
        },
        {
          q: 'y = x + 1 ,  2x + y = 7', sys: { e1: E(-1, 1, 1), e2: E(2, 1, 7) },
          steps: [
            {
              type: 'sub', card: 'y = x + 1', var: 'y', slots: ['x', 'y'], code: 'substitute-miss',
              result: '2x + (x + 1) = 7', simplified: '3x = 6',
              note: '2x+(x+1)=7 → 3x=6. 동류항을 모아야 해요.',
              steps: '2x + (x+1) = 7  →  3x + 1 = 7  →  3x = 6  →  x = 2 , y = 3'
            },
            {
              type: 'point', x: 2, y: 3, range: [0, 5], code: 'pair-order',
              note: 'x=2를 y=x+1에 넣으면 y=3. 교점은 (2, 3).',
              steps: 'x = 2  →  y = 2 + 1 = 3  →  (2, 3)'
            }
          ]
        },
        {
          q: 'y = 3x − 1 ,  x + y = 7', sys: { e1: E(-3, 1, -1), e2: E(1, 1, 7) },
          steps: [
            {
              type: 'sub', card: 'y = 3x − 1', var: 'y', slots: ['x', 'y'], code: 'substitute-miss',
              result: 'x + (3x − 1) = 7', simplified: '4x = 8',
              note: 'x+(3x−1)=7 → 4x=8. −1을 잊지 말고 옮겨요.',
              steps: 'x + (3x−1) = 7  →  4x − 1 = 7  →  4x = 8  →  x = 2 , y = 5'
            },
            {
              type: 'point', x: 2, y: 5, range: [0, 6], code: 'pair-order',
              note: 'x=2를 y=3x−1에 넣으면 y=5. 교점은 (2, 5).',
              steps: 'x = 2  →  y = 6 − 1 = 5  →  (2, 5)'
            }
          ]
        }
      ]
    },

    /* ================================================================ ⑤ */
    {
      id: 's5', badge: '⑤', name: '보스 · 해독', short: '보스 해독',
      boss: true,
      concept: '겹치면 <b>무수히 많고</b>, 평행하면 <b>없습니다</b>. 해를 구한 뒤에는 계수 문제로 넘어가요.',
      text: '레일 검문관이 마지막 관문을 잠갔습니다. 겹치는 레일과 나란한 레일을 판정하고, 문장을 식으로 세우고, 해를 구한 뒤 계수까지 해독하세요.',
      tip: '실수 1회마다 레일 한 칸이 잠깁니다. 판정 카드는 근거를 확인하고 고르세요.',
      recap: '연립방정식은 ① 겹침 ② 평행 ③ 한 점 — 세 경우뿐입니다.',
      minutes: '5분',
      rounds: [
        {
          q: '2x + y = 3 ,  4x + 2y = 6', sys: { e1: E(2, 1, 3), e2: E(4, 2, 6) },
          steps: [
            {
              type: 'scale', target: 1, mult: 2, hi: 'x', code: 'coefficient-not-matched',
              opts: [{ m: 2, ok: true }, { m: 3 }, { m: 1 }],
              note: '①을 2배로 복제하면 ②와 똑같아집니다.',
              steps: '① × 2  →  4x + 2y = 6  (②와 같음)'
            },
            {
              type: 'elim', op: '−', code: 'sign-add-sub', zero: true,
              result: '0 = 0', solved: '', hi: 'x',
              note: '양변이 똑같이 지워져요. 0=0은 참 — 두 식은 같은 직선입니다.',
              steps: '(4x+2y) − (4x+2y) = 6 − 6  →  0 = 0'
            },
            {
              type: 'card', ask: '두 식이 같은 직선일 때 해는?',
              opts: [
                { label: '해가 무수히 많다', ok: true },
                { label: '한 쌍만 있다', code: 'inf-solutions-miss' }
              ],
              note: '②는 ①의 2배예요. 같은 직선이라 겹칩니다.',
              steps: '② = ① × 2  →  두 직선이 겹침  →  해가 무수히 많다'
            }
          ]
        },
        {
          q: 'x + y = 2 ,  x + y = 3', sys: { e1: E(1, 1, 2), e2: E(1, 1, 3) },
          steps: [
            {
              type: 'elim', op: '−', code: 'sign-add-sub', zero: true,
              result: '0 = −1', solved: '', hi: 'x',
              note: '빼면 0=−1 — 거짓이에요. 두 직선은 평행합니다.',
              steps: '(x+y) − (x+y) = 2 − 3  →  0 = −1'
            },
            {
              type: 'card', ask: '두 식의 해는?',
              opts: [
                { label: '해가 없다', ok: true },
                { label: '(1, 1)', code: 'no-solution-miss' }
              ],
              note: '두 직선이 평행해 만나지 않아요.',
              steps: '기울기 1로 같고 절편만 다름  →  평행  →  해가 없다'
            }
          ]
        },
        {
          q: '두 수의 합이 10, 차가 4', sys: { e1: E(1, 1, 10), e2: E(1, -1, 4) },
          steps: [
            {
              type: 'card', ask: '두 수를 x, y라 할 때 식을 세우면?',
              opts: [
                { label: 'x + y = 10 ,  x − y = 4', ok: true },
                { label: 'x + y = 10 ,  x + y = 4', code: 'one-eq-only' }
              ],
              note: '"차가 4"는 큰 수에서 작은 수를 뺀 값이 4라는 뜻이에요.',
              steps: '합 10  →  x + y = 10 ,  차 4  →  x − y = 4'
            },
            {
              type: 'card', ask: '두 수는?',
              opts: [
                { label: '7과 3', ok: true },
                { label: '6과 4', code: 'one-eq-only' }
              ],
              note: '더해서 2x=14, x=7. 6과 4는 합만 10이에요.',
              steps: '2x = 14  →  x = 7 ,  y = 3'
            }
          ]
        },
        {
          q: '3x + 2y = 16 ,  2x + 3y = 14', sys: { e1: E(3, 2, 16), e2: E(2, 3, 14) },
          steps: [
            {
              type: 'elim', op: '+', code: 'sign-add-sub', keep: true,
              ask: '두 식을 겹쳐 한 줄로 만드세요 — <b>5로 나누면 정리되는</b> 쪽은?',
              result: '5x + 5y = 30', solved: '÷5 → x + y = 6', hi: '',
              note: '더하면 5x+5y=30. 5로 나누면 x+y=6이 남아요.',
              steps: '(3x+2y) + (2x+3y) = 16 + 14  →  5x+5y = 30  →  x + y = 6'
            },
            {
              type: 'elim', op: '−', code: 'sign-add-sub', keep: true,
              ask: '이번엔 두 식의 <b>차</b>를 남기세요 — 어느 마디를 고를까요?',
              result: 'x − y = 2', solved: '', hi: '',
              note: '이번엔 빼서 x−y=2를 남겨요. 두 줄을 함께 풀면 돼요.',
              steps: '(3x+2y) − (2x+3y) = 16 − 14  →  x − y = 2'
            },
            {
              type: 'point', x: 4, y: 2, range: [0, 6], code: 'pair-order',
              note: 'x+y=6과 x−y=2를 더하면 2x=8, x=4, y=2.',
              steps: 'x + y = 6 ,  x − y = 2  →  2x = 8  →  (4, 2)'
            }
          ]
        },
        {
          q: 'x + y = 3 ,  2x − y = 3  일 때  ax + y = 7 의 a', sys: { e1: E(1, 1, 3), e2: E(2, -1, 3) },
          steps: [
            {
              type: 'elim', op: '+', code: 'sign-add-sub',
              result: '3x = 6', solved: 'x = 2', hi: 'y',
              note: '+y와 −y — 더하면 3x=6, x=2. ①에 넣으면 y=1.',
              steps: '(x+y) + (2x−y) = 3 + 3  →  3x = 6  →  x = 2 , y = 1'
            },
            {
              type: 'point', x: 2, y: 1, range: [0, 4], code: 'pair-order',
              note: '먼저 해 (2, 1)을 봉인하세요.',
              steps: 'x = 2 ,  y = 1  →  (2, 1)'
            },
            {
              type: 'card', ask: '(2, 1)을 ax + y = 7 에 넣으면 a는?',
              opts: [
                { label: 'a = 3', ok: true },
                { label: 'a = 2', code: 'ax-solve-miss' }
              ],
              note: '2a+1=7 → 2a=6 → a=3. 해를 먼저 구하고 대입해요.',
              steps: '2a + 1 = 7  →  2a = 6  →  a = 3'
            }
          ]
        }
      ]
    }
  ];

  /* ------------------------------------------------------- 1단계(쉬움) 사본
     P2님 기준 "어려운 문제 보다는 쉽게 개념 확인하는 정도의 문제"에 맞춘 문항.
     · 작은 정수 해가 바로 나오는 대입법·가감법 기본, 해의 의미((x,y) 대입 확인),
       계수 맞추기 1단계(×2)만 두고 문장제·두 번의 가감은 2단계에 남긴다.
     · ⑤ 보스는 5문항 → 4문항(무수히 많다·없다·간단한 해·계수 대입)으로 줄인다.
     · 2단계(도전)는 위 STAGES 원본 그대로(기존 문항·제한 시간·보스 5문항). */
  var EASY = {
    /* ① 해 확인 — 작은 순서쌍을 두 식에 넣어 확인 */
    0: {
      minutes: '3분',
      rounds: [
        {
          q: 'x + y = 4 ,  x − y = 2', sys: { e1: E(1, 1, 4), e2: E(1, -1, 2) },
          steps: [{
            type: 'pair', ask: '두 식을 동시에 만족하는 순서쌍은?',
            cards: [{ x: 3, y: 1 }, { x: 1, y: 3 }], ok: 0,
            code: 'pair-order',
            note: '두 식에 넣어 확인해요. 3+1=4, 3−1=2.',
            steps: '3 + 1 = 4 ✓ ,  3 − 1 = 2 ✓'
          }]
        },
        {
          q: 'x + y = 6 ,  x − y = 2', sys: { e1: E(1, 1, 6), e2: E(1, -1, 2) },
          steps: [{
            type: 'pair', ask: '두 식을 동시에 만족하는 순서쌍은?',
            cards: [{ x: 4, y: 2 }, { x: 3, y: 3 }], ok: 0,
            code: 'one-eq-only',
            note: '한 식만 만족하면 해가 아니에요. 3+3=6이지만 3−3=0이에요.',
            steps: '4 + 2 = 6 ✓ ,  4 − 2 = 2 ✓'
          }]
        },
        {
          q: '(1, 2) 은  x + y = 3 , x − y = 1 의 해인가?', sys: { e1: E(1, 1, 3), e2: E(1, -1, 1) },
          steps: [{
            type: 'card', ask: '(1, 2)는 두 식을 모두 만족하는가?',
            pairShown: { x: 1, y: 2 },
            opts: [
              { label: '아니다 — ②를 만족하지 않아요', ok: true },
              { label: '맞다 — 두 식 모두 만족해요', code: 'one-eq-only' }
            ],
            note: '1−2=−1이지 1이 아니에요. 두 식을 모두 봐야 해요.',
            steps: '① 1 + 2 = 3 ✓ ,  ② 1 − 2 = −1 ✗  →  해가 아니다'
          }]
        }
      ]
    },

    /* ② 가감법 기초 — 계수가 이미 같아서 바로 더하거나 빼기 */
    1: {
      minutes: '3분',
      rounds: [
        {
          q: 'x + y = 6 ,  x − y = 2', sys: { e1: E(1, 1, 6), e2: E(1, -1, 2) },
          steps: [
            {
              type: 'elim', op: '+', code: 'sign-add-sub',
              result: '2x = 8', solved: 'x = 4', hi: 'y',
              note: '−y와 +y는 부호가 반대 — 더하면 y가 사라져요.',
              steps: '(x+y) + (x−y) = 6 + 2  →  2x = 8  →  x = 4'
            },
            {
              type: 'point', x: 4, y: 2, range: [0, 6], code: 'pair-order',
              note: 'x=4를 ②에 넣으면 4−y=2, y=2. 교점은 (4, 2).',
              steps: 'x = 4  →  4 − y = 2  →  y = 2  →  (4, 2)'
            }
          ]
        },
        {
          q: '2x + y = 7 ,  2x − y = 1', sys: { e1: E(2, 1, 7), e2: E(2, -1, 1) },
          steps: [
            {
              type: 'elim', op: '−', code: 'sign-add-sub',
              result: '2y = 6', solved: 'y = 3', hi: 'x',
              note: 'x의 계수가 2로 같으니 빼면 y만 남아요.',
              steps: '(2x+y) − (2x−y) = 7 − 1  →  2y = 6  →  y = 3'
            },
            {
              type: 'point', x: 2, y: 3, range: [0, 5], code: 'pair-order',
              note: 'y=3을 ①에 넣으면 2x+3=7, x=2. 교점은 (2, 3).',
              steps: 'y = 3  →  2x + 3 = 7  →  x = 2  →  (2, 3)'
            }
          ]
        },
        {
          q: 'x + 2y = 6 ,  x − 2y = 2', sys: { e1: E(1, 2, 6), e2: E(1, -2, 2) },
          steps: [
            {
              type: 'elim', op: '+', code: 'sign-add-sub',
              result: '2x = 8', solved: 'x = 4', hi: 'y',
              note: '+2y와 −2y — 부호가 반대라 더하면 2x=8, x=4예요.',
              steps: '(x+2y) + (x−2y) = 6 + 2  →  2x = 8  →  x = 4'
            },
            {
              type: 'point', x: 4, y: 1, range: [0, 5], code: 'pair-order',
              note: 'x=4를 ②에 넣으면 4−2y=2, y=1. 교점은 (4, 1).',
              steps: 'x = 4  →  4 − 2y = 2  →  y = 1  →  (4, 1)'
            }
          ]
        }
      ]
    },

    /* ③ 계수 맞추기 — ×2 복제 한 번이면 계수가 같아지는 시스템만 */
    2: {
      minutes: '3분',
      rounds: [
        {
          q: '2x + 3y = 12 ,  x + y = 5', sys: { e1: E(2, 3, 12), e2: E(1, 1, 5) },
          steps: [
            {
              type: 'scale', target: 2, mult: 2, hi: 'x', code: 'coefficient-not-matched',
              opts: [{ m: 2, ok: true }, { m: 3 }, { m: 1 }],
              note: '②를 2배로 복제해 x의 계수를 2로 맞춰요.',
              steps: '② × 2  →  2x + 2y = 10'
            },
            {
              type: 'elim', op: '−', code: 'sign-add-sub',
              result: 'y = 2', solved: 'y = 2', hi: 'x',
              note: 'x의 계수가 2로 같아졌으니 빼면 y만 남아요.',
              steps: '(2x+3y) − (2x+2y) = 12 − 10  →  y = 2'
            },
            {
              type: 'point', x: 3, y: 2, range: [0, 5], code: 'pair-order',
              note: 'y=2를 ②에 넣으면 x+2=5, x=3. 교점은 (3, 2).',
              steps: 'y = 2  →  x + 2 = 5  →  x = 3  →  (3, 2)'
            }
          ]
        },
        {
          q: '4x + 3y = 15 ,  2x + y = 7', sys: { e1: E(4, 3, 15), e2: E(2, 1, 7) },
          steps: [
            {
              type: 'scale', target: 2, mult: 2, hi: 'x', code: 'coefficient-not-matched',
              opts: [{ m: 2, ok: true }, { m: 3 }, { m: 1 }],
              note: '②를 2배로 복제하면 2x가 4x가 돼요.',
              steps: '② × 2  →  4x + 2y = 14'
            },
            {
              type: 'elim', op: '−', code: 'sign-add-sub',
              result: 'y = 1', solved: 'y = 1', hi: 'x',
              note: 'x의 계수가 4로 같아졌어요. 빼면 y만 남아요.',
              steps: '(4x+3y) − (4x+2y) = 15 − 14  →  y = 1'
            },
            {
              type: 'point', x: 3, y: 1, range: [0, 5], code: 'pair-order',
              note: 'y=1을 ②에 넣으면 2x+1=7, x=3. 교점은 (3, 1).',
              steps: 'y = 1  →  2x + 1 = 7  →  x = 3  →  (3, 1)'
            }
          ]
        },
        {
          q: '4x + 2y = 10 ,  2x − y = 3', sys: { e1: E(4, 2, 10), e2: E(2, -1, 3) },
          steps: [
            {
              type: 'scale', target: 2, mult: 2, hi: 'y', code: 'coefficient-not-matched',
              opts: [{ m: 2, ok: true }, { m: 3 }, { m: 1 }],
              note: '②를 2배로 복제하면 −y가 −2y가 돼요.',
              steps: '② × 2  →  4x − 2y = 6'
            },
            {
              type: 'elim', op: '+', code: 'sign-add-sub',
              result: '8x = 16', solved: 'x = 2', hi: 'y',
              note: '+2y와 −2y — 부호가 반대라 더하면 사라져요.',
              steps: '(4x+2y) + (4x−2y) = 10 + 6  →  8x = 16  →  x = 2'
            },
            {
              type: 'point', x: 2, y: 1, range: [0, 4], code: 'pair-order',
              note: 'x=2를 ②에 넣으면 4−y=3, y=1. 교점은 (2, 1).',
              steps: 'x = 2  →  4 − y = 3  →  y = 1  →  (2, 1)'
            }
          ]
        }
      ]
    },

    /* ④ 대입법 — y = 2x · y = x + 1 처럼 바로 풀린 식만 */
    3: {
      minutes: '3분',
      rounds: [
        {
          q: 'y = 2x ,  x + y = 6', sys: { e1: E(-2, 1, 0), e2: E(1, 1, 6) },
          steps: [
            {
              type: 'sub', card: 'y = 2x', var: 'y', slots: ['x', 'y'], code: 'substitute-miss',
              result: 'x + 2x = 6', simplified: '3x = 6',
              note: 'y 자리에 2x를 넣으면 3x=6. y가 사라졌어요.',
              steps: 'x + (2x) = 6  →  3x = 6  →  x = 2 , y = 4'
            },
            {
              type: 'point', x: 2, y: 4, range: [0, 5], code: 'pair-order',
              note: 'x=2를 y=2x에 넣으면 y=4. 교점은 (2, 4).',
              steps: 'x = 2  →  y = 2 × 2 = 4  →  (2, 4)'
            }
          ]
        },
        {
          q: 'y = x + 1 ,  x + y = 5', sys: { e1: E(-1, 1, 1), e2: E(1, 1, 5) },
          steps: [
            {
              type: 'sub', card: 'y = x + 1', var: 'y', slots: ['x', 'y'], code: 'substitute-miss',
              result: 'x + (x + 1) = 5', simplified: '2x = 4',
              note: 'x+(x+1)=5 → 2x=4. 동류항을 모아야 해요.',
              steps: 'x + (x+1) = 5  →  2x + 1 = 5  →  2x = 4  →  x = 2 , y = 3'
            },
            {
              type: 'point', x: 2, y: 3, range: [0, 5], code: 'pair-order',
              note: 'x=2를 y=x+1에 넣으면 y=3. 교점은 (2, 3).',
              steps: 'x = 2  →  y = 2 + 1 = 3  →  (2, 3)'
            }
          ]
        },
        {
          q: 'y = 2x − 1 ,  x + y = 8', sys: { e1: E(-2, 1, -1), e2: E(1, 1, 8) },
          steps: [
            {
              type: 'sub', card: 'y = 2x − 1', var: 'y', slots: ['x', 'y'], code: 'substitute-miss',
              result: 'x + (2x − 1) = 8', simplified: '3x = 9',
              note: 'x+(2x−1)=8 → 3x=9. −1을 잊지 말고 옮겨요.',
              steps: 'x + (2x−1) = 8  →  3x − 1 = 8  →  3x = 9  →  x = 3 , y = 5'
            },
            {
              type: 'point', x: 3, y: 5, range: [0, 6], code: 'pair-order',
              note: 'x=3을 y=2x−1에 넣으면 y=5. 교점은 (3, 5).',
              steps: 'x = 3  →  y = 6 − 1 = 5  →  (3, 5)'
            }
          ]
        }
      ]
    },

    /* ⑤ 보스 · 해독 — 4문항: 겹침(무수히) · 평행(없다) · 간단한 해 · 해를 대입해 계수 */
    4: {
      minutes: '4분',
      rounds: [
        {
          q: 'x + y = 2 ,  2x + 2y = 4', sys: { e1: E(1, 1, 2), e2: E(2, 2, 4) },
          steps: [
            {
              type: 'scale', target: 1, mult: 2, hi: 'x', code: 'coefficient-not-matched',
              opts: [{ m: 2, ok: true }, { m: 3 }, { m: 1 }],
              note: '①을 2배로 복제하면 ②와 똑같아집니다.',
              steps: '① × 2  →  2x + 2y = 4  (②와 같음)'
            },
            {
              type: 'elim', op: '−', code: 'sign-add-sub', zero: true,
              result: '0 = 0', solved: '', hi: 'x',
              note: '양변이 똑같이 지워져요. 0=0은 참 — 두 식은 같은 직선입니다.',
              steps: '(2x+2y) − (2x+2y) = 4 − 4  →  0 = 0'
            },
            {
              type: 'card', ask: '두 식이 같은 직선일 때 해는?',
              opts: [
                { label: '해가 무수히 많다', ok: true },
                { label: '한 쌍만 있다', code: 'inf-solutions-miss' }
              ],
              note: '②는 ①의 2배예요. 같은 직선이라 겹칩니다.',
              steps: '② = ① × 2  →  두 직선이 겹침  →  해가 무수히 많다'
            }
          ]
        },
        {
          q: 'x + y = 2 ,  x + y = 4', sys: { e1: E(1, 1, 2), e2: E(1, 1, 4) },
          steps: [
            {
              type: 'elim', op: '−', code: 'sign-add-sub', zero: true,
              result: '0 = −2', solved: '', hi: 'x',
              note: '빼면 0=−2 — 거짓이에요. 두 직선은 평행합니다.',
              steps: '(x+y) − (x+y) = 2 − 4  →  0 = −2'
            },
            {
              type: 'card', ask: '두 식의 해는?',
              opts: [
                { label: '해가 없다', ok: true },
                { label: '(1, 1)', code: 'no-solution-miss' }
              ],
              note: '두 직선이 평행해 만나지 않아요.',
              steps: '기울기 1로 같고 절편만 다름  →  평행  →  해가 없다'
            }
          ]
        },
        {
          q: '2x + y = 8 ,  x + y = 5', sys: { e1: E(2, 1, 8), e2: E(1, 1, 5) },
          steps: [
            {
              type: 'elim', op: '−', code: 'sign-add-sub',
              result: 'x = 3', solved: 'x = 3', hi: 'y',
              note: 'y의 계수가 1로 같으니 빼면 x만 남아요.',
              steps: '(2x+y) − (x+y) = 8 − 5  →  x = 3'
            },
            {
              type: 'point', x: 3, y: 2, range: [0, 5], code: 'pair-order',
              note: 'x=3을 ②에 넣으면 3+y=5, y=2. 교점은 (3, 2).',
              steps: 'x = 3  →  3 + y = 5  →  y = 2  →  (3, 2)'
            }
          ]
        },
        {
          q: 'x + y = 5 ,  x − y = 1  일 때  ax + y = 8 의 a', sys: { e1: E(1, 1, 5), e2: E(1, -1, 1) },
          steps: [
            {
              type: 'card', ask: '(3, 2)를 ax + y = 8 에 넣으면 a는?',
              pairShown: { x: 3, y: 2 },
              opts: [
                { label: 'a = 2', ok: true },
                { label: 'a = 3', code: 'ax-solve-miss' }
              ],
              note: '3a+2=8 → 3a=6 → a=2. 해를 먼저 구하고 대입해요.',
              steps: '3a + 2 = 8  →  3a = 6  →  a = 2'
            }
          ]
        }
      ]
    }
  };

  var LEVELS = [
    { id: 1, name: '1단계', tag: '쉬움', note: '개념 확인 문항 · 제한 시간 1.5배 · 레일 한 칸 더 · 보스 4문항' },
    { id: 2, name: '2단계', tag: '도전', note: '기존 문항 · 원래 제한 시간 · 레일 4칸 · 보스 5문항' }
  ];

  function makeEasy(st, i) {
    var e = EASY[i];
    if (!e) return st;
    var out = {};
    Object.keys(st).forEach(function (k) { out[k] = st[k]; });
    if (e.rounds) out.rounds = e.rounds;
    if (e.minutes) out.minutes = e.minutes;
    if (e.tip) out.tip = e.tip;
    out.easyOf = i;
    return out;
  }

  var STAGES_EASY = STAGES.map(makeEasy);
  function stagesFor(lv) { return lv === 1 ? STAGES_EASY : STAGES; }
  function levelInfo(lv) { return LEVELS[lv === 1 ? 0 : 1]; }

  /* 문항 수 세기 */
  var TOTAL = 0;
  STAGES.forEach(function (st) { TOTAL += st.rounds.length; });

  /* ==================================================== 무한·타임어택 생성 */
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function rngOf(x, y) {
    var m = Math.max(4, Math.max(x, y) + 1);
    if (m % 2 === 1) m += 1;
    return [0, m];
  }
  function pointStep(x, y) {
    return {
      type: 'point', x: x, y: y, range: rngOf(x, y), code: 'pair-order',
      note: '두 직선이 만나는 곳이 해예요.',
      steps: '(' + x + ', ' + y + ')'
    };
  }
  function elimStep(sys, op, hi) {
    var e1 = sys.e1, e2 = sys.e2, a, b, c, result, solved, keep = false;
    if (op === '+') {
      a = e1.a + e2.a; b = e1.b + e2.b; c = e1.c + e2.c;
    } else {
      a = e1.a - e2.a; b = e1.b - e2.b; c = e1.c - e2.c;
    }
    if (a === 0) { result = term(b, 'y') + ' = ' + neg(c); solved = 'y = ' + neg(c / b); }
    else if (b === 0) { result = term(a, 'x') + ' = ' + neg(c); solved = 'x = ' + neg(c / a); }
    else { result = fmtEq({ a: a, b: b, c: c }); solved = ''; keep = true; }
    return {
      type: 'elim', op: op, code: 'sign-add-sub', hi: hi, keep: keep,
      result: result, solved: solved,
      note: (op === '+' ? '더하면' : '빼면') + ' ' + (hi === 'x' ? 'x' : 'y') + '가 사라져요.',
      steps: result
    };
  }

  /* level 0 — 계수가 이미 맞는 시스템 (더하거나 빼면 한 문자 소거)
     easy=true 이면 1단계(쉬움)용 — 해와 계수를 더 작은 수로만 만든다. */
  function genLevel0(easy) {
    var x = ri(1, easy ? 3 : 4), y = ri(1, easy ? 4 : 5), mode = ri(0, 2);
    var e1, e2, op, hi;
    if (mode === 0) {
      /* 2x + by = c ,  2x − y = c'  → 빼서 x 소거 */
      var m = easy ? 2 : ri(2, 3), b = ri(2, easy ? 3 : 4);
      e1 = E(m, b, m * x + b * y);
      e2 = E(m, -1, m * x - y);
      op = '−'; hi = 'x';
    } else if (mode === 1) {
      /* x + by = c ,  x − by = c'  → 더해서 y 소거 */
      var b2 = ri(1, easy ? 2 : 3);
      e1 = E(1, b2, x + b2 * y);
      e2 = E(1, -b2, x - b2 * y);
      op = '+'; hi = 'y';
    } else {
      /* ax − y = c ,  x + y = c'  → 더해서 y 소거 */
      var a3 = ri(2, 3);
      e1 = E(a3, -1, a3 * x - y);
      e2 = E(1, 1, x + y);
      op = '+'; hi = 'y';
    }
    var sys = { e1: e1, e2: e2 };
    return { q: fmtSys(sys), sys: sys, steps: [elimStep(sys, op, hi), pointStep(x, y)] };
  }

  /* 1단계(쉬움) 대입 생성 — y = x + m 꼴 하나만 */
  function genEasySub() {
    var x = ri(1, 2), m = ri(1, 2), y = x + m;
    var card = 'y = x + ' + m;
    var sys = { e1: E(-1, 1, m), e2: E(1, 1, x + y) };
    var subStep = {
      type: 'sub', card: card, var: 'y', slots: ['x', 'y'], code: 'substitute-miss',
      result: 'x + (x + ' + m + ') = ' + (x + y),
      simplified: '2x = ' + (2 * x),
      note: 'y 자리에 x + ' + m + josaEnd(m, '을', '를') + ' 넣고 동류항을 모아요.',
      steps: card + '  →  대입  →  2x = ' + (2 * x)
    };
    return { q: fmtSys(sys), sys: sys, steps: [subStep, pointStep(x, y)] };
  }

  /* level 1 — ②를 2배로 복제한 뒤 소거 */
  function genLevel1() {
    var x = ri(1, 4), y = ri(1, 5), e1, e2, op, hi, mult = 2;
    if (Math.random() < 0.5) {
      /* ①: 2x + 3y = c ,  ②: x + y = c'  → ②×2 후 빼기 */
      var b = ri(3, 4);
      e1 = E(2, b, 2 * x + b * y);
      e2 = E(1, 1, x + y);
      op = '−'; hi = 'x';
      if (b === 2) { e1.b = 3; e1.c = 2 * x + 3 * y; }
    } else {
      /* ①: 5x + 2y = c ,  ②: 2x − y = c'  → ②×2 후 더하기 */
      e1 = E(ri(4, 5), 2, 0);
      e1.c = e1.a * x + 2 * y;
      e2 = E(2, -1, 2 * x - y);
      op = '+'; hi = 'y';
    }
    var sys = { e1: e1, e2: e2 };
    var scaled = { a: e2.a * mult, b: e2.b * mult, c: e2.c * mult };
    var scale = {
      type: 'scale', target: 2, mult: mult, hi: hi, code: 'coefficient-not-matched',
      opts: [{ m: 2, ok: true }, { m: 3 }, { m: 1 }],
      note: '②를 2배로 복제해 계수를 맞춰요.',
      steps: '② × 2  →  ' + fmtEq(scaled)
    };
    var after = { e1: e1, e2: scaled };
    return { q: fmtSys(sys), sys: sys, steps: [scale, elimStep(after, op, hi), pointStep(x, y)] };
  }

  /* level 2 — 대입법 또는 두 번의 가감 */
  function genLevel2() {
    var x = ri(1, 4), y = ri(1, 5);
    if (Math.random() < 0.55) {
      /* y = kx + m ,  x + y = c  → 대입 */
      var k = ri(1, 3), m = y - k * x;
      var rhs = (k === 1 ? 'x' : k + 'x') + (m === 0 ? '' : (m > 0 ? ' + ' + m : ' − ' + Math.abs(m)));
      var card = 'y = ' + rhs;
      var sys = { e1: E(-k, 1, m), e2: E(1, 1, x + y) };
      var subStep = {
        type: 'sub', card: card, var: 'y', slots: ['x', 'y'], code: 'substitute-miss',
        result: 'x + (' + rhs + ') = ' + (x + y),
        simplified: (k + 1) + 'x = ' + ((k + 1) * x),
        note: 'y 자리에 ' + rhs + josaEnd(rhs, '을', '를') + ' 넣고 동류항을 모아요.',
        steps: card + '  →  대입  →  ' + (k + 1) + 'x = ' + ((k + 1) * x)
      };
      return { q: fmtSys(sys), sys: sys, steps: [subStep, pointStep(x, y)] };
    }
    /* ②를 2배로 복제한 뒤 더하기 */
    var e1 = E(ri(4, 5), 2, 0);
    e1.c = e1.a * x + 2 * y;
    var e2 = E(2, -1, 2 * x - y);
    var sys2 = { e1: e1, e2: e2 };
    var sc = { a: 4, b: -2, c: 2 * (2 * x - y) };
    return {
      q: fmtSys(sys2), sys: sys2,
      steps: [
        {
          type: 'scale', target: 2, mult: 2, hi: 'y', code: 'coefficient-not-matched',
          opts: [{ m: 2, ok: true }, { m: 3 }, { m: 1 }],
          note: '②를 2배로 만들어 +2y와 −2y를 만나게 해요.',
          steps: '② × 2  →  ' + fmtEq(sc)
        },
        elimStep({ e1: e1, e2: sc }, '+', 'y'),
        pointStep(x, y)
      ]
    };
  }

  /* level 0~2 — easy=true 이면 1단계(쉬움) 생성 풀(작은 수 가감법·간단한 대입만) */
  function genRound(level, easy) {
    if (easy) return Math.random() < 0.68 ? genLevel0(true) : genEasySub();
    if (level >= 2) return genLevel2();
    if (level === 1) return Math.random() < 0.55 ? genLevel1() : genLevel0();
    return genLevel0();
  }

  global.SYS = {
    GAME: GAME, CODES: CODES, STAGES: STAGES, STAGES_EASY: STAGES_EASY, TOTAL: TOTAL,
    stagesFor: stagesFor, levelInfo: levelInfo, levels: LEVELS,
    E: E, neg: neg, term: term, fmtEq: fmtEq, fmtPair: fmtPair, fmtSys: fmtSys,
    genRound: genRound, pointStep: pointStep, elimStep: elimStep
  };
})(window);
