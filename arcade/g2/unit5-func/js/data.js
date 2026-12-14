/* ==========================================================================
   arcade/g2/unit5-func/js/data.js — 「기울기 레이저 조준 · 그래프 레이더」
   중2 수학 Ⅴ단원 · 일차함수
   --------------------------------------------------------------------------
   설계 원본: arcade/docs/grade2-plan.md §1장(공통 기준) · §3.5(Ⅴ단원)
   · 5스테이지 16문항 — §3.5 문제표의 수치·정답·대표 오답·오개념·피드백을 그대로 쓴다.
   · 스테이지 배분: ① 1~3 · ② 4~6 · ③ 7~9 · ④ 10~13 · ⑤ 14~16
   · 한 라운드 = 한 스텝. 스텝 여섯 가지:
       aim    — 두 손잡이(a 기울기 · b y절편)를 밀어 레이저 직선으로 표적 점을 꿰뚫는다
       multi  — 후보 함수 카드 중 일차함수인 것을 모두 고른다            (②)
       pick   — 판정 카드를 고른다 (일차함수인가 · 그래프의 모양)         (②④)
       tapx   — 직선이 x축과 만나는 곳을 레이더에서 찍는다                (④)
       tapdot — 두 후보 점 중 직선이 지나는 점을 찍는다                   (④)
       cross  — 두 직선이 만나는 격자점을 찍는다                          (⑤)
   · 스텝 자료형
       { type:'aim', a, b, aLock, bLock, targets:[{x,y}], ghost:{a,b}, vguide,
         aRange, bRange, gx:[x0,x1], gy:[y0,y1], code, note, steps, ask }
       { type:'multi', opts:[{label, ok, code}], code, note, steps, ask }
       { type:'pick',  opts:[{label, ok, code, line:{a,b}}], code, note, steps, ask }
       { type:'tapx',  line:{a,b}, answer:{x,y}, gx, gy, code, note, steps, ask }
       { type:'tapdot',line:{a,b}, dots:[{x,y}], ok, gx, gy, code, note, steps, ask }
       { type:'cross', lines:[{a,b},{a,b}], answer:{x,y}, gx, gy, code, note, steps, ask }
   ========================================================================== */
(function (global) {
  'use strict';

  var GAME = {
    id: 'func-radar',
    unit: 5,
    title: '기울기 레이저 조준 · 그래프 레이더',
    subtitle: '중2 수학 5단원 · 일차함수',
    saveKey: 'arcade.g2.5.func-radar.save'
  };

  /* ------------------------------------------------------------ 오개념 8종 */
  var CODES = {
    'slope-intercept-swap': {
      label: '기울기와 절편을 바꿈',
      note: 'x 앞이 기울기, 뒤가 y절편이에요.',
      line: '오늘은 <b>x 앞이 기울기, 뒤가 y절편</b>이라는 것만 짚어 주세요.'
    },
    'x-intercept-sign': {
      label: 'x절편을 y절편과 혼동',
      note: 'x절편은 y = 0일 때의 x예요.',
      line: '오늘은 <b>x절편은 y = 0으로 놓고 구한다</b>만 확인해 주세요.'
    },
    'intercept-sign': {
      label: '절편의 부호 누락',
      note: '식에 적힌 부호 그대로예요.',
      line: '오늘은 <b>절편의 부호를 그대로 읽기</b>만 짚어 주세요.'
    },
    'parallel-slope': {
      label: '평행을 부호 반전으로 착각',
      note: '평행은 기울기가 같을 때예요.',
      line: '오늘은 <b>평행하면 기울기가 같다</b>만 확인해 주세요.'
    },
    'linear-misjudge': {
      label: 'y = x²·2/x를 일차함수로',
      note: '차수가 1인 항만 있어야 해요.',
      line: '오늘은 <b>y = ax + b 꼴인지</b>만 물어보세요. 차수와 분모를 보게 하세요.'
    },
    'sign-slope': {
      label: '기울기 부호를 반대로 봄',
      note: 'x가 커질 때 y가 커지는지 작아지는지 봐요.',
      line: '오늘은 <b>기울기의 부호가 방향을 정한다</b>는 것만 확인해 주세요.'
    },
    'frac-coef': {
      label: '분수 기울기 곱 누락',
      note: '½×4 = 2처럼 분수 곱을 먼저 해요.',
      line: '오늘은 <b>분수 기울기에서 곱셈 먼저</b>만 짚어 주세요.'
    },
    'func-value-miss': {
      label: '대입 뒤 마지막 계산 누락',
      note: '곱한 뒤 더하거나 빼는 것을 잊지 마세요.',
      line: '오늘은 <b>대입한 뒤 마지막 한 계산</b>만 짚어 주세요.'
    },
    'coef-solve-miss': {
      label: '지나는 점으로 a를 못 구함',
      note: '점을 식에 넣어 a만 남기고 풀어요.',
      line: '오늘은 <b>점을 식에 넣어 a만 남기기</b>만 확인해 주세요.'
    },
    'intercept-eq-miss': {
      label: '두 절편으로 식을 못 세움',
      note: '두 점의 기울기를 먼저 구해요.',
      line: '오늘은 <b>두 점으로 기울기부터 구하기</b>만 짚어 주세요.'
    },
    'swap-xy': {
      label: 'x와 y를 바꿔 봄',
      note: '가로가 x, 세로가 y예요.',
      line: '오늘은 <b>가로가 x, 세로가 y</b>라는 것만 짚어 주세요.'
    },
    /* 운영 코드 — 오개념이 아니라 시간 초과를 따로 센다 */
    'time-out': {
      label: '시간 초과로 조준 못 함',
      note: '시간이 다 되기 전에 손잡이를 움직여야 해요.',
      line: '오늘은 <b>손이 늦은 학생</b>에게 기울기부터 잡으라고 한 줄 알려 주세요.'
    }
  };

  /* ------------------------------------------------------------- 표기 도구 */
  function neg(n) { return n < 0 ? '−' + Math.abs(n) : String(n); }
  function fmtNum(n) {
    if (n === 0.5) return '½';
    if (n === -0.5) return '−½';
    if (Math.abs(n - Math.round(n)) < 1e-9) return neg(Math.round(n));
    return neg(n).replace('.', '.');
  }
  function fmtAB(a, b) {
    var s = 'y = ';
    if (a === 0) s += '';
    else if (a === 1) s += 'x';
    else if (a === -1) s += '−x';
    else s += fmtNum(a) + 'x';
    if (b !== 0) {
      if (a !== 0) s += b > 0 ? ' + ' : ' − ';
      else if (b < 0) s += '−';
      s += String(Math.abs(b));
    } else if (a === 0) s += '0';
    return s;
  }
  function fmtPt(p) { return '(' + neg(p.x) + ', ' + neg(p.y) + ')'; }
  function term(a) {
    if (a === 1) return 'x';
    if (a === -1) return '−x';
    return fmtNum(a) + 'x';
  }

  /* -------------------------------------------------------------- 스테이지 */
  var STAGES = [
    /* ================================================================ ① */
    {
      id: 's1', badge: '①', name: '함수값', short: '함수값',
      concept: '식에 <b>x</b>를 넣으면 <b>y</b>가 나옵니다. 그 (x, y)가 그래프 위의 점이에요.',
      text: '구름 위 레이더 데크에 <b>표적 점</b>이 떠 있습니다. 식과 x는 이미 정해져 있고, <b>y절편 손잡이</b>만 움직일 수 있어요. 손잡이를 밀어 레이저를 표적에 꿰뚫으면 그 점의 y가 화면에 찍힙니다.',
      tip: '식의 x 자리에 주어진 x를 넣어 보세요. 손잡이를 움직이면 x = 2에서 만나는 y가 실시간으로 바뀝니다.',
      recap: 'x를 넣어 나온 y가 그 점의 높이. (x, y)가 한 쌍으로 움직여요.',
      minutes: '3분',
      rounds: [
        {
          id: 1, q: 'y = 3x − 1 · x = 2일 때 y는?',
          step: {
            type: 'aim', code: 'func-value-miss',
            ask: 'y = 3x − 1 · <b>b 손잡이</b>를 밀어 <b>(2, ?)</b>를 꿰뚫으세요',
            a: 3, b: -1, aLock: true, bLock: false,
            aRange: [-3, 3], bRange: [-5, 5],
            targets: [{ x: 2, y: 5, hide: '(2, ?)' }], vguide: 2,
            gx: [-2, 5], gy: [-3, 7],
            note: '3×2 = 6, 6 − 1 = 5 — 대입해서 나온 y가 5예요.',
            steps: 'x = 2  →  y = 3×2 − 1 = 5'
          }
        },
        {
          id: 2, q: 'y = −2x + 5 · x = 1일 때 y는?',
          step: {
            type: 'aim', code: 'sign-slope',
            ask: 'y = −2x + 5 · <b>a 손잡이</b>를 밀어 <b>(1, ?)</b>를 꿰뚫으세요',
            a: -2, b: 5, aLock: false, bLock: true,
            aRange: [-3, 3], bRange: [-5, 5],
            targets: [{ x: 1, y: 3, hide: '(1, ?)' }], vguide: 1,
            gx: [-2, 5], gy: [-2, 8],
            note: '−2×1 = −2, 5 − 2 = 3이에요.',
            steps: 'x = 1  →  y = −2×1 + 5 = 3'
          }
        },
        {
          id: 3, q: 'y = ½x + 1 · x = 4일 때 y는?',
          step: {
            type: 'aim', code: 'frac-coef',
            ask: 'y = ½x + 1 · <b>a 손잡이</b>를 밀어 <b>(4, ?)</b>를 꿰뚫으세요',
            a: 0.5, b: 1, aLock: false, bLock: true,
            aRange: [-2, 2], bRange: [-5, 5],
            targets: [{ x: 4, y: 3, hide: '(4, ?)' }], vguide: 4,
            gx: [-2, 6], gy: [-3, 7],
            note: '½×4 = 2, 2 + 1 = 3.',
            steps: 'x = 4  →  y = ½×4 + 1 = 3'
          }
        }
      ]
    },

    /* ================================================================ ② */
    {
      id: 's2', badge: '②', name: '일차함수인가', short: '일차 판정',
      concept: '<b>y = ax + b</b> 꼴(a ≠ 0)이면 일차함수. 차수가 1인 항만 있어야 해요.',
      text: '레이더에 함수 카드가 떠올랐습니다. <b>x²</b>처럼 차수가 2인 항이나 <b>2/x</b>처럼 분모에 x가 있으면 일차함수가 아닙니다. 일차함수 카드만 골라 <b>발사</b>하세요.',
      tip: '카드를 탭하면 선택됩니다. 여러 장을 고를 수 있어요 — 고른 뒤 발사하면 판정합니다.',
      recap: '차수 1인 항만, 그리고 x가 분모에 없어야 일차함수.',
      minutes: '3분',
      rounds: [
        {
          id: 4, q: '일차함수인 것을 모두 고르세요',
          step: {
            type: 'multi', code: 'linear-misjudge',
            ask: '일차함수인 카드를 <b>모두</b> 고르고 발사하세요',
            opts: [
              { label: 'y = 5x', ok: true, plot: { kind: 'line', a: 5, b: 0 } },
              { label: 'y = x/2 − 3', ok: true, plot: { kind: 'line', a: 0.5, b: -3 } },
              { label: 'y = x²', ok: false, code: 'linear-misjudge', plot: { kind: 'quad' } },
              { label: 'y = 2/x', ok: false, code: 'linear-misjudge', plot: { kind: 'inv' } }
            ],
            note: 'y = x²은 차수가 2, y = 2/x는 분모에 x — 둘 다 일차함수가 아니에요.',
            steps: 'y = 5x ✓ ,  y = x/2 − 3 ✓ ,  y = x² ✗ ,  y = 2/x ✗'
          }
        },
        {
          id: 5, q: 'y = 3x − 1은 일차함수인가?',
          step: {
            type: 'pick', code: 'linear-misjudge',
            ask: 'y = 3x − 1은 일차함수일까요?',
            opts: [
              { label: '그렇다 — y = ax + b 꼴(a ≠ 0)', ok: true },
              { label: '아니다 — 수가 두 개라서', code: 'linear-misjudge' }
            ],
            note: 'y = ax + b 꼴이고 a = 3 ≠ 0이면 일차함수예요.',
            steps: 'a = 3 , b = −1  →  y = ax + b 꼴  →  일차함수'
          }
        },
        {
          id: 6, q: 'y = 2/x는 일차함수인가?',
          step: {
            type: 'pick', code: 'linear-misjudge',
            ask: 'y = 2/x는 일차함수일까요?',
            opts: [
              { label: '아니다 — 분모에 x가 있어요', ok: true },
              { label: '그렇다 — y = ax 꼴이라서', code: 'linear-misjudge' }
            ],
            note: '분모에 x가 있으면 반비례예요. 일차함수가 아닙니다.',
            steps: 'y = 2/x  →  분모에 x  →  일차함수 아님(반비례)'
          }
        }
      ]
    },

    /* ================================================================ ③ */
    {
      id: 's3', badge: '③', name: '기울기·y절편', short: 'a 와 b',
      concept: '<b>y = ax + b</b>에서 x 앞의 수가 <b>기울기 a</b>, 뒤의 수가 <b>y절편 b</b>.',
      text: '이제 두 손잡이가 모두 열렸습니다. 식을 보고 <b>a와 b</b>를 읽어 손잡이에 옮기세요. 레이저가 표적 점 두 개를 지나면 식과 그래프가 같은 것을 가리킵니다.',
      tip: '기울기는 x 앞의 수, y절편은 뒤의 수. 부호까지 그대로 옮기세요.',
      recap: '식 → 손잡이 → 직선. a와 b 하나씩이 직선의 성격을 다 정합니다.',
      minutes: '4분',
      rounds: [
        {
          id: 7, q: 'y = −2x + 3의 기울기는?',
          step: {
            type: 'aim', code: 'slope-intercept-swap',
            ask: 'y = −2x + 3 · <b>a 손잡이</b>로 기울기를 맞춰 <b>(1, 1)</b>을 지나게 하세요',
            a: -2, b: 3, aLock: false, bLock: true,
            aRange: [-3, 3], bRange: [-5, 5],
            targets: [{ x: 1, y: 1 }],
            gx: [-3, 4], gy: [-4, 6],
            note: 'x 앞의 수가 기울기 — −2예요. 뒤의 3은 y절편이에요.',
            steps: 'y = −2x + 3  →  기울기 −2 , y절편 3'
          }
        },
        {
          id: 8, q: 'y = 4x − 7의 y절편은?',
          step: {
            type: 'aim', code: 'intercept-sign',
            ask: 'y = 4x − 7 · <b>b 손잡이</b>로 y절편을 맞춰 <b>(1, −3)</b>을 지나게 하세요',
            a: 4, b: -7, aLock: true, bLock: false,
            aRange: [-4, 4], bRange: [-9, 3],
            targets: [{ x: 1, y: -3 }],
            gx: [-3, 3], gy: [-9, 1],
            note: 'y절편은 x = 0일 때의 y — 식 뒤의 수 −7 그대로예요.',
            steps: 'x = 0  →  y = −7  →  y절편 −7'
          }
        },
        {
          id: 9, q: '기울기 3, y절편 2인 일차함수는?',
          step: {
            type: 'aim', code: 'slope-intercept-swap',
            ask: '두 손잡이로 <b>기울기 3, y절편 2</b>인 직선을 만들어 표적을 꿰뚫으세요',
            a: 3, b: 2, aLock: false, bLock: false,
            aRange: [-3, 3], bRange: [-5, 5],
            targets: [{ x: 0, y: 2 }, { x: 1, y: 5 }],
            gx: [-3, 6], gy: [-4, 6],
            note: '기울기가 x 앞, y절편이 뒤 — y = 3x + 2예요.',
            steps: '기울기 3  →  3x ,  y절편 2  →  + 2  →  y = 3x + 2'
          }
        }
      ]
    },

    /* ================================================================ ④ */
    {
      id: 's4', badge: '④', name: '그래프 성질', short: '그래프 성질',
      concept: '<b>x절편</b>은 y = 0일 때의 x, <b>평행</b>은 기울기가 같음, 지나는 점은 대입해서 확인해요.',
      text: '레이더가 식 하나를 띄우고 <b>x축과 만나는 곳</b>을 물어옵니다. 다른 라운드에서는 후보 점 중 <b>직선이 지나는 점</b>을 찍어야 합니다. 손끝으로 그래프를 읽으세요.',
      tip: 'x축 위의 점은 y = 0. 가로 위치가 곧 x절편이에요.',
      recap: 'x절편 = y가 0이 되는 x, 평행 = 기울기 같음, 지나는 점 = 대입해서 확인.',
      minutes: '5분',
      rounds: [
        {
          id: 10, q: 'y = 2x − 6의 x절편은?',
          step: {
            type: 'tapx', code: 'x-intercept-sign',
            ask: '직선이 <b>x축과 만나는 곳</b>을 레이더에서 찍고 발사하세요',
            line: { a: 2, b: -6 }, answer: { x: 3, y: 0 },
            gx: [-2, 6], gy: [-8, 2],
            note: 'y = 0으로 놓으면 2x = 6, x = 3이에요.',
            steps: 'y = 0  →  2x − 6 = 0  →  x = 3'
          }
        },
        {
          id: 11, q: 'y = 3x + 1과 평행하고 y절편이 −2인 직선',
          step: {
            type: 'aim', code: 'parallel-slope',
            ask: '점선(<b>y = 3x + 1</b>)과 평행하게, y절편 −2로 조준하세요',
            a: 3, b: -2, aLock: false, bLock: false,
            aRange: [-3, 3], bRange: [-5, 5],
            targets: [{ x: 0, y: -2 }, { x: 1, y: 1 }],
            ghost: { a: 3, b: 1 },
            gx: [-3, 5], gy: [-5, 5],
            note: '평행하면 기울기가 같아요 — 부호를 바꾸면 만나 버립니다.',
            steps: '평행  →  기울기 3 그대로 ,  y절편 −2  →  y = 3x − 2'
          }
        },
        {
          id: 12, q: 'y = 2x + 1이 지나는 점은?',
          step: {
            type: 'tapdot', code: 'swap-xy',
            ask: '직선이 <b>지나는 점</b>을 찍고 발사하세요',
            line: { a: 2, b: 1 },
            dots: [{ x: 1, y: 3 }, { x: 3, y: 1 }], ok: 0,
            gx: [-3, 5], gy: [-2, 7],
            note: 'x에 1을 넣으면 y = 3이에요. (3, 1)은 x와 y를 바꿔 본 점이에요.',
            steps: 'x = 1  →  y = 2×1 + 1 = 3  →  (1, 3)'
          }
        },
        {
          id: 13, q: '기울기가 −2인 그래프의 모양은?',
          step: {
            type: 'pick', code: 'sign-slope',
            ask: '기울기가 −2인 그래프는 어느 쪽으로 향할까요?',
            opts: [
              { label: '오른쪽 아래로 향한다', ok: true, line: { a: -2, b: 0 } },
              { label: '오른쪽 위로 향한다', code: 'sign-slope', line: { a: 2, b: 0 } }
            ],
            note: 'x가 커질 때 y가 작아지는 방향 — 오른쪽 아래로 향해요.',
            steps: 'a = −2 < 0  →  x가 커지면 y는 작아짐  →  오른쪽 아래'
          }
        }
      ]
    },

    /* ================================================================ ⑤ */
    {
      id: 's5', badge: '⑤', name: '보스 · 교점', short: '보스 교점',
      boss: true,
      concept: '두 직선이 만나는 점 = <b>두 식을 동시에 만족하는 (x, y)</b>. 연립방정식의 해예요.',
      text: '레이더 파수꾼이 마지막 문을 잠갔습니다. 두 직선의 <b>교점</b>을 찍고, 지나는 점으로 <b>a</b>를 구하고, 두 절편으로 <b>식을 세우세요</b>. 세 번의 조준이면 문이 열립니다.',
      tip: '교점은 두 식에 넣어 모두 맞는 점. 가로가 x, 세로가 y예요.',
      recap: '교점 = 연립방정식의 해. 두 직선이 만나는 그 한 점입니다.',
      minutes: '5분',
      rounds: [
        {
          id: 14, q: 'y = x + 1 과 y = −x + 5 의 교점은?',
          step: {
            type: 'cross', code: 'swap-xy',
            ask: '두 직선이 만나는 <b>격자점</b>을 찍고 발사하세요',
            lines: [{ a: 1, b: 1 }, { a: -1, b: 5 }],
            answer: { x: 2, y: 3 },
            gx: [-3, 5], gy: [-2, 8],
            note: '두 식에 넣어 모두 맞는 점을 찾아요. x = 2 → 3 = 3, 3 = 3.',
            steps: 'x + 1 = −x + 5  →  2x = 4  →  x = 2 , y = 3  →  (2, 3)'
          }
        },
        {
          id: 15, q: 'y = ax + 2가 (2, 6)을 지날 때 a는?',
          step: {
            type: 'aim', code: 'coef-solve-miss',
            ask: 'y절편 2는 고정 · <b>a 손잡이</b>로 (2, 6)을 지나게 하세요',
            a: 2, b: 2, aLock: false, bLock: true,
            aRange: [-3, 4], bRange: [-5, 5],
            targets: [{ x: 2, y: 6 }],
            gx: [-3, 4], gy: [-3, 7],
            note: '2a + 2 = 6 → 2a = 4 → a = 2. 점을 식에 넣어 a만 남겨요.',
            steps: '(2, 6) 대입  →  6 = 2a + 2  →  a = 2'
          }
        },
        {
          id: 16, q: 'x절편 2, y절편 −4인 일차함수는?',
          step: {
            type: 'aim', code: 'intercept-eq-miss',
            ask: '두 표적 <b>(2, 0)</b>과 <b>(0, −4)</b>를 한 직선으로 꿰뚫으세요',
            a: 2, b: -4, aLock: false, bLock: false,
            aRange: [-3, 3], bRange: [-6, 2],
            targets: [{ x: 2, y: 0 }, { x: 0, y: -4 }],
            gx: [-3, 4], gy: [-5, 5],
            note: '두 점 (2, 0), (0, −4)를 지나는 기울기는 2예요. → y = 2x − 4',
            steps: '기울기 = (0 − (−4)) / (2 − 0) = 2 , y절편 −4  →  y = 2x − 4'
          }
        }
      ]
    }
  ];

  /* 문항 수 세기 */
  var TOTAL = 0;
  STAGES.forEach(function (st) { TOTAL += st.rounds.length; });

  /* ==================================================== 무한·타임어택 생성 */
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function snapHalf(v) { return Math.round(v * 2) / 2; }

  /* level 0 — 함수값: a 고정, b 손잡이로 (x, ?) 꿰뚫기 */
  function genAimValue() {
    var a = pick([-3, -2, -1, 1, 2, 3]);
    var b = ri(-4, 4);
    var x = ri(1, 4);
    var y = a * x + b;
    if (y < -6 || y > 8) { b = ri(-2, 2); y = a * x + b; }
    return {
      q: 'y = ' + fmtAB(a, b).slice(4) + ' · x = ' + x + '일 때 y는?',
      step: {
        type: 'aim', code: 'func-value-miss',
        ask: 'y = ' + fmtAB(a, b).slice(4) + ' · <b>b 손잡이</b>로 <b>(' + x + ', ?)</b>를 꿰뚫으세요',
        a: a, b: b, aLock: true, bLock: false,
        aRange: [-3, 3], bRange: [-6, 6],
        targets: [{ x: x, y: y }], vguide: x,
        gx: [-2, 5], gy: [Math.min(-3, y - 4), Math.max(7, y + 4)],
        note: a + '×' + x + ' = ' + (a * x) + ', ' + (a * x) + (b < 0 ? ' − ' + Math.abs(b) : ' + ' + b) + ' = ' + y,
        steps: 'x = ' + x + '  →  y = ' + y
      }
    };
  }

  /* level 1 — 기울기·절편으로 직선 만들기 (두 표적) */
  function genAimBuild() {
    var a = pick([-3, -2, -1, 1, 2, 3]);
    var b = ri(-4, 4);
    return {
      q: '기울기 ' + (a < 0 ? '−' + Math.abs(a) : a) + ', y절편 ' + (b < 0 ? '−' + Math.abs(b) : b) + '인 일차함수는?',
      step: {
        type: 'aim', code: 'slope-intercept-swap',
        ask: '두 손잡이로 <b>기울기 ' + (a < 0 ? '−' + Math.abs(a) : a) + ', y절편 ' + (b < 0 ? '−' + Math.abs(b) : b) + '</b>를 만들어 표적을 꿰뚫으세요',
        a: a, b: b, aLock: false, bLock: false,
        aRange: [-3, 3], bRange: [-6, 6],
        targets: [{ x: 0, y: b }, { x: 1, y: a + b }],
        gx: [-3, 6], gy: [Math.min(-4, b - 4), Math.max(6, a + b + 3)],
        note: fmtAB(a, b) + ' — 기울기가 x 앞, y절편이 뒤예요.',
        steps: 'y = ' + fmtAB(a, b).slice(4)
      }
    };
  }

  /* level 2 — 두 직선의 교점 찍기 */
  function genCross() {
    var x0 = ri(0, 3), y0 = ri(1, 4);
    var a1 = pick([-2, -1, 1, 2]);
    var a2 = pick([-2, -1, 1, 2]);
    if (a1 === a2) a2 = a1 === 1 ? -1 : 1;
    var b1 = y0 - a1 * x0, b2 = y0 - a2 * x0;
    if (b1 < -5 || b1 > 6 || b2 < -5 || b2 > 6) return genCross();
    return {
      q: 'y = ' + fmtAB(a1, b1).slice(4) + ' 과 y = ' + fmtAB(a2, b2).slice(4) + ' 의 교점은?',
      step: {
        type: 'cross', code: 'swap-xy',
        ask: '두 직선이 만나는 <b>격자점</b>을 찍고 발사하세요',
        lines: [{ a: a1, b: b1 }, { a: a2, b: b2 }],
        answer: { x: x0, y: y0 },
        gx: [-3, 5], gy: [-2, 8],
        note: '두 식에 넣어 모두 맞는 점이 교점이에요.',
        steps: '교점 = (' + x0 + ', ' + y0 + ')'
      }
    };
  }

  function genRound(level) {
    if (level >= 2) return Math.random() < 0.5 ? genCross() : genAimBuild();
    if (level === 1) return Math.random() < 0.55 ? genAimBuild() : genAimValue();
    return genAimValue();
  }

  /* 챌린지 — 함정만 5라운드 */
  var TRAP_POOL = [
    function () { /* 절편의 부호 */
      var a = pick([2, 3, 4]);
      var b = -ri(3, 7);
      var x = 1, y = a * x + b;
      return {
        q: 'y = ' + fmtAB(a, b).slice(4) + ' · x = ' + x + '일 때 y는?',
        step: {
          type: 'aim', code: 'intercept-sign',
          ask: 'y = ' + fmtAB(a, b).slice(4) + ' · <b>b 손잡이</b>로 <b>(' + x + ', ?)</b>를 꿰뚫으세요',
          a: a, b: b, aLock: true, bLock: false,
          aRange: [-4, 4], bRange: [-9, 3],
          targets: [{ x: x, y: y }], vguide: x,
          gx: [-3, 3], gy: [Math.min(-9, y - 2), Math.max(3, y + 3)],
          note: '식에 적힌 부호 그대로 — ' + fmtAB(a, b) + '.',
          steps: 'x = ' + x + '  →  y = ' + y
        }
      };
    },
    function () { /* 기울기와 절편 바꿈 */
      var a = -ri(1, 3), b = ri(2, 5);
      return {
        q: 'y = ' + fmtAB(a, b).slice(4) + '의 기울기는?',
        step: {
          type: 'aim', code: 'slope-intercept-swap',
          ask: 'y = ' + fmtAB(a, b).slice(4) + ' · <b>a 손잡이</b>로 기울기를 맞춰 <b>(1, ' + (a + b) + ')</b>을 지나게 하세요',
          a: a, b: b, aLock: false, bLock: true,
          aRange: [-3, 3], bRange: [-6, 6],
          targets: [{ x: 1, y: a + b }], ghost: { a: a, b: b },
          gx: [-3, 4], gy: [-4, 6],
          note: 'x 앞의 수가 기울기, 뒤의 수가 y절편이에요.',
          steps: '기울기 ' + (a < 0 ? '−' + Math.abs(a) : a) + ' , y절편 ' + b
        }
      };
    },
    function () { /* 평행 */
      var a = pick([2, 3]), b = ri(1, 4), nb = -ri(1, 4);
      return {
        q: 'y = ' + fmtAB(a, b).slice(4) + '과 평행하고 y절편이 ' + (nb < 0 ? '−' + Math.abs(nb) : nb) + '인 직선',
        step: {
          type: 'aim', code: 'parallel-slope',
          ask: '점선과 평행하게, y절편 ' + (nb < 0 ? '−' + Math.abs(nb) : nb) + '로 조준하세요',
          a: a, b: nb, aLock: false, bLock: false,
          aRange: [-3, 3], bRange: [-6, 6],
          targets: [{ x: 0, y: nb }, { x: 1, y: a + nb }],
          ghost: { a: a, b: b },
          gx: [-3, 5], gy: [-5, 5],
          note: '평행은 기울기가 같을 때예요.',
          steps: '기울기 ' + a + ' , y절편 ' + nb
        }
      };
    },
    function () { /* 교점 */
      return genCross();
    }
  ];
  function genTrap(i) {
    return TRAP_POOL[i % TRAP_POOL.length]();
  }

  global.FuncData = {
    GAME: GAME, CODES: CODES, STAGES: STAGES, TOTAL: TOTAL,
    fmtAB: fmtAB, fmtNum: fmtNum, fmtPt: fmtPt, term: term, neg: neg,
    genRound: genRound, genTrap: genTrap, snapHalf: snapHalf
  };
})(window);
