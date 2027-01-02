/* ==========================================================================
   arcade/g3/unit4-quadfunc/js/data.js — 「포물선 레이저 조준 · 이동 콘솔」
   중3 수학 Ⅳ단원 · 이차함수
   --------------------------------------------------------------------------
   설계 원본: arcade/docs/grade3-plan.md §1장(공통 기준) · §3.4(Ⅳ단원)
   · 5스테이지 16문항(① 1~3 · ② 4~6 · ③ 7~9 · ④ 10~12 · ⑤ 13~16),
     §3.4 문제표의 수치·정답·대표 오답·오개념·피드백을 그대로 옮겼다.
   · 난이도: 2단계(도전)=아래 STAGES 원본 16문항 / 1단계(쉬움)=STAGES_EASY 14문항(개념 확인, 보스 2문항)
   · 한 라운드 = 한 문항. 스텝 종류
       { type:'aim', a, p, q, aLock, pLock, qLock, aRange, pRange, qRange,
         targets:[{x,y,hide}], ghost, gx, gy, dragMove, lever, showAxis, ... }
            a·p·q 세 손잡이(또는 이동 콘솔)로 포물선을 실시간으로 움직여
            모든 표적 위에 올리면 발사할 수 있다.
       { type:'pick', opts:[{label, ok, code, plot}] }
            카드 고르기 — 정답 카드에 미니 그래프(plot)를 함께 그린다.
       { type:'tapdot', parab:{a,p,q}, dots:[{x,y}], ok }
            주어진 포물선이 지나는 점을 레이더에서 탭한다.
   ========================================================================== */
(function (global) {
  'use strict';

  var GAME = {
    id: 'quadfunc',
    unit: 4,
    title: '포물선 레이저 조준 · 이동 콘솔',
    subtitle: '중3 수학 Ⅳ단원 · 이차함수',
    saveKey: 'arcade.g3.4.quadfunc.save'
  };

  /* ---------------------------------------------------- 오개념 코드 15종 */
  /* §3.4 오개념 코드표 15종 + 운영 코드(time-out) 1종 */
  var CODES = {
    'square-value-miss': {
      label: '함수값에서 제곱을 빠뜨림',
      note: 'x를 먼저 제곱한 뒤 a를 곱해요. 3² = 9, 2×9 = 18.',
      line: '오늘은 <b>x를 먼저 제곱하고 a를 곱한다</b>는 것만 짚어 주세요.'
    },
    'quadratic-vs-linear': {
      label: '일차함수를 이차로 봄',
      note: 'x²항이 있어야 이차함수예요. y = 2x + 1은 일차함수예요.',
      line: '오늘은 <b>x²항의 유무</b>로 이차함수를 가린다는 것만 확인해 주세요.'
    },
    'sign-a': {
      label: 'a의 부호와 그래프 방향을 반대로',
      note: 'a가 음수면 위로 볼록해요. y = −2x²는 (1, −2)를 지나요.',
      line: '오늘은 <b>a가 음수면 위로 볼록</b>이라는 것만 포물선을 가리키며 짚어 주세요.'
    },
    'width-a': {
      label: '폭을 a의 크기와 반대로 봄',
      note: 'a의 절댓값이 클수록 폭이 좁아요. |3| > |1/3|이니 y = 3x²이 좁아요.',
      line: '오늘은 <b>|a|가 클수록 폭이 좁다</b>는 것만 확인해 주세요.'
    },
    'shift-vertical-sign': {
      label: '위아래 이동의 부호를 반대로',
      note: '위로 3이면 +3을 붙여요. y = x² + 3.',
      line: '오늘은 <b>위로 가면 +q, 아래로 가면 −q</b>만 짚어 주세요.'
    },
    'shift-horizontal-sign': {
      label: '좌우 이동의 부호를 반대로',
      note: '오른쪽으로 2면 괄호 안이 (x − 2)예요. 부호가 반대예요.',
      line: '오늘은 <b>오른쪽 이동은 괄호 안이 −</b>라는 것만 판서해 주세요.'
    },
    'vertex-sign': {
      label: '꼭짓점의 부호를 반대로',
      note: '괄호가 0이 되는 x가 꼭짓점의 x예요. (x + 3)²이면 x = −3.',
      line: '오늘은 <b>괄호가 0이 되는 x 찾기</b>만 소리 내어 확인해 주세요.'
    },
    'vertex-read': {
      label: '(p, q)를 반대로 읽음',
      note: 'p는 괄호 안, q는 괄호 밖이에요. 2(x − 2)² + 1 → (2, 1).',
      line: '오늘은 <b>p는 괄호 안, q는 괄호 밖</b>이라는 것만 짚어 주세요.'
    },
    'axis-sign': {
      label: '축의 부호를 반대로',
      note: '축은 꼭짓점의 x좌표예요. x = p. (x + 1)²이면 축은 x = −1.',
      line: '오늘은 <b>축은 꼭짓점의 x좌표</b>라는 것만 확인해 주세요.'
    },
    'minmax-miss': {
      label: '최솟값을 q가 아닌 다른 값으로',
      note: 'a가 양수면 꼭짓점의 y인 q가 최솟값이에요.',
      line: '오늘은 <b>a > 0이면 꼭짓점의 y가 최솟값</b>만 짚어 주세요.'
    },
    'max-value-miss': {
      label: '최댓값을 a로 봄',
      note: 'a가 음수면 꼭짓점의 y인 q가 최댓값이에요.',
      line: '오늘은 <b>a < 0이면 꼭짓점의 y가 최댓값</b>만 짚어 주세요.'
    },
    'complete-square-para': {
      label: '완전제곱식 변환에서 상수 계산 오류',
      note: 'x² − 4x에 4를 더하고 빼요. 1 − 4 = −3 → (x − 2)² − 3.',
      line: '오늘은 <b>더한 수를 다시 빼는 것</b>만 한 줄로 짚어 주세요.'
    },
    'coef-complete': {
      label: 'a를 묶지 않고 변환',
      note: 'a로 먼저 묶고 완전제곱해요. 2x² + 4x + 1 = 2(x + 1)² − 1.',
      line: '오늘은 <b>x² 계수 a로 먼저 묶는다</b>는 것만 확인해 주세요.'
    },
    'minmax-standard': {
      label: '일반형의 최솟값을 상수항으로',
      note: '표준형으로 고친 뒤 q를 읽어요. x² − 2x + 3 = (x − 1)² + 2.',
      line: '오늘은 <b>표준형으로 고친 뒤 q 읽기</b>만 짚어 주세요.'
    },
    'max-standard': {
      label: '일반형의 최댓값을 0으로',
      note: '표준형으로 고쳐 꼭짓점을 찾아요. −x² + 4x = −(x − 2)² + 4.',
      line: '오늘은 <b>−로 묶어 완전제곱</b>한 뒤 최댓값을 읽는 것만 확인해 주세요.'
    },
    'time-out': {
      label: '시간 초과로 판정 못 함',
      note: '손잡이를 표적에 맞춘 뒤 발사해야 해요.',
      line: '오늘은 <b>손잡이를 먼저 맞추고 발사</b>하는 순서를 연습시켜 주세요.'
    }
  };

  /* -------------------------------------------------------------- 숫자 표기 */
  function neg(v) { return v < 0 ? '−' + Math.abs(v) : String(v); }
  function halfStr(v) {
    if (Math.abs(v - 0.5) < 1e-9) return '½';
    if (Math.abs(v + 0.5) < 1e-9) return '−½';
    if (Math.abs(v - Math.round(v)) < 1e-9) return neg(Math.round(v));
    return String(v).replace('-', '−');
  }
  /* y = a(x − p)² + q 꼴의 식 문자열 */
  function fmtQuad(a, p, q) {
    var s = 'y = ';
    var coef;
    if (a === 1) coef = '';
    else if (a === -1) coef = '−';
    else coef = halfStr(a);
    var P = Math.round(p), Q = Math.round(q);
    if (P === 0) {
      s += (coef === '' ? 'x²' : coef + 'x²');
    } else {
      s += coef + (P > 0 ? '(x − ' + P + ')' : '(x + ' + Math.abs(P) + ')') + '²';
    }
    if (Q !== 0) s += (Q > 0 ? ' + ' : ' − ') + Math.abs(Q);
    return s;
  }
  function fmtPt(p) { return '(' + neg(p.x) + ', ' + neg(p.y) + ')'; }

  /* ---------------------------------------------------------------- 스테이지 */
  var STAGES = [
    /* ================================================================ ① */
    {
      id: 's1', badge: '①', name: '이차함수란', short: '이차함수란',
      concept: '<b>y = ax² + bx + c</b>(a ≠ 0) 꼴이면 이차함수. 차수가 2인 항이 있어야 해요.',
      text: '구름 위 하늘 공원의 <b>곡예 사격장</b>에 오신 것을 환영합니다. 유리 레이더 위에 표적이 떠 있고, 아래 콘솔에는 <b>a · p · q</b> 세 손잡이가 달려 있어요. 먼저 이차함수가 무엇인지 골라 내고, <b>q 손잡이</b>로 포물선을 표적에 꿰뚫어 보세요.',
      tip: 'x²항이 있는지부터 보세요. 식에 x를 넣을 때는 <b>x를 먼저 제곱</b>한 뒤 a를 곱합니다.',
      recap: 'x²항이 있으면 이차함수. 함수값은 x를 먼저 제곱해서 구해요.',
      minutes: '3분',
      rounds: [
        {
          id: 1, q: 'y = 2x²에서 x = 3일 때 y는?',
          step: {
            type: 'aim', code: 'square-value-miss',
            ask: 'a = 2 고정 · <b>q 손잡이</b>를 밀어 포물선이 <b>(3, ?)</b>를 지나게 하세요',
            a: 2, p: 0, q: 0, aLock: true, pLock: true, qLock: false,
            aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
            targets: [{ x: 3, y: 18, hide: '(3, ?)' }],
            gx: [-4, 4], gy: [0, 20],
            note: '3² = 9, 2×9 = 18 — x를 먼저 제곱한 뒤 2를 곱해요.',
            steps: 'x = 3  →  y = 2×3² = 2×9 = 18'
          }
        },
        {
          id: 2, q: '다음 중 이차함수인 것은?',
          step: {
            type: 'pick', code: 'quadratic-vs-linear',
            ask: '이차함수인 카드를 고르세요',
            opts: [
              /* 미니 그래프를 붙이면 정답(x²항이 있는 카드)만 포물선이라 읽지도 않고 정답이 새어 나간다 — 식만 보여 준다 */
              { label: 'y = x² + 2x', ok: true },
              { label: 'y = 2x + 1', code: 'quadratic-vs-linear' },
              { label: 'y = 3x − 2', code: 'quadratic-vs-linear' }
            ],
            note: 'x²항이 있어야 이차함수예요. y = 2x + 1과 y = 3x − 2는 일차함수예요.',
            steps: 'y = x² + 2x  →  x²항 있음 ✓  →  이차함수'
          }
        },
        {
          id: 3, q: 'y = −2x² 그래프가 지나는 점은?',
          step: {
            type: 'tapdot', code: 'sign-a',
            ask: '포물선이 <b>지나는 점</b>을 레이더에서 탭하세요',
            parab: { a: -2, p: 0, q: 0 },
            dots: [{ x: 1, y: -2 }, { x: 1, y: 2 }],
            ok: 0,
            gx: [-3, 3], gy: [-5, 4],
            note: 'a가 음수면 x를 넣은 값에 −가 붙어요. x = 1 → y = −2×1² = −2.',
            steps: 'x = 1  →  y = −2×1² = −2  →  (1, −2)'
          }
        }
      ]
    },

    /* ================================================================ ② */
    {
      id: 's2', badge: '②', name: 'y = ax²의 모양', short: 'y = ax²',
      concept: 'a의 <b>부호</b>는 방향, <b>절댓값</b>은 폭을 정해요. |a|가 클수록 좁아요.',
      text: '이제 <b>a 손잡이</b>만 살아 있습니다. a를 밀면 포물선이 위로 볼록과 아래로 볼록을 오가고, 폭이 좁아졌다 넓어졌다 해요. 표적을 꿰뚫으며 <b>부호</b>와 <b>폭</b>이 a와 어떻게 이어지는지 손으로 확인하세요.',
      tip: 'a = 1이면 기본 폭, a가 커질수록 좁아지고 a가 음수면 뒤집혀요.',
      recap: 'a > 0 아래로 볼록, a < 0 위로 볼록. |a|가 클수록 폭이 좁아요.',
      minutes: '3분',
      rounds: [
        {
          id: 4, q: 'y = −x²의 그래프 모양은?',
          step: {
            type: 'pick', code: 'sign-a',
            ask: 'y = −x²의 그래프 모양을 고르세요',
            opts: [
              { label: '위로 볼록', ok: true, plot: { kind: 'parab', a: -1, p: 0, q: 0 } },
              { label: '아래로 볼록', code: 'sign-a', plot: { kind: 'parab', a: 1, p: 0, q: 0 } }
            ],
            note: 'a가 음수면 꼭짓점이 위에 있고 위로 볼록해요.',
            steps: 'a = −1 < 0  →  위로 볼록'
          }
        },
        {
          id: 5, q: 'y = 3x²과 y = (1/3)x² 중 폭이 좁은 것은?',
          step: {
            type: 'aim', code: 'width-a',
            ask: '<b>a 손잡이</b>를 밀어 폭이 좁은 포물선으로 <b>(1, 3)</b>과 <b>(−1, 3)</b>을 꿰뚫으세요',
            a: 3, p: 0, q: 0, aLock: false, pLock: true, qLock: true,
            aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
            ghost: { a: 1 / 3, p: 0, q: 0 },
            targets: [{ x: 1, y: 3 }, { x: -1, y: 3 }],
            gx: [-3, 3], gy: [-1, 10],
            note: 'a의 절댓값이 클수록 폭이 좁아요. |3| > |1/3|이니 y = 3x²이 좁아요.',
            steps: '|a| = 3  vs  |1/3|  →  y = 3x²이 좁다'
          }
        },
        {
          id: 6, q: 'y = x²을 y축 방향으로 3만큼 평행이동한 그래프는?',
          step: {
            type: 'aim', code: 'shift-vertical-sign',
            ask: 'a = 1, p = 0 고정 · <b>q 손잡이</b>로 두 표적 <b>(0, 3)</b>·<b>(1, 4)</b>를 꿰뚫으세요',
            a: 1, p: 0, q: 3, aLock: true, pLock: true, qLock: false,
            aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
            targets: [{ x: 0, y: 3 }, { x: 1, y: 4 }, { x: -1, y: 4 }],
            gx: [-4, 4], gy: [-2, 7],
            note: '위로 3이면 +3을 붙여요. y = x² + 3.',
            steps: 'y = x²  →  위로 3  →  y = x² + 3'
          }
        }
      ]
    },

    /* ================================================================ ③ */
    {
      id: 's3', badge: '③', name: '위아래·좌우 평행이동', short: '평행이동',
      concept: 'y = ax²을 x축으로 p, y축으로 q만큼 옮기면 <b>y = a(x − p)² + q</b>. 괄호 안 부호는 반대예요.',
      text: '<b>이동 콘솔</b>이 열렸습니다. 레이더의 포물선을 손으로 잡아 끌면 <b>통째로 평행이동</b>하고 식이 따라 붙어요. p를 오른쪽으로 밀면 포물선은 오른쪽으로 가는데 식은 <b>(x − p)</b> — 부호가 반대인 것을 눈으로 확인하세요.',
      tip: 'p를 +로 밀면 포물선은 오른쪽으로 가요. 꼭짓점의 좌표가 (p, q)예요.',
      recap: '평행이동한 뒤 꼭짓점은 (p, q), 식은 y = a(x − p)² + q.',
      minutes: '4분',
      rounds: [
        {
          id: 7, q: 'y = x²을 x축 방향으로 2만큼 평행이동한 그래프는?',
          step: {
            type: 'aim', code: 'shift-horizontal-sign',
            ask: '<b>포물선을 잡아 끌거나 p 손잡이</b>로 오른쪽으로 2칸 옮겨 표적을 꿰뚫으세요',
            a: 1, p: 2, q: 0, aLock: true, pLock: false, qLock: true,
            aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
            dragMove: true,
            targets: [{ x: 2, y: 0 }, { x: 3, y: 1 }, { x: 1, y: 1 }],
            gx: [-4, 5], gy: [-3, 4],
            note: '오른쪽으로 2면 괄호 안이 (x − 2)예요. 부호가 반대예요.',
            steps: '오른쪽 2  →  p = 2  →  y = (x − 2)²'
          }
        },
        {
          id: 8, q: 'y = (x + 3)²의 꼭짓점은?',
          step: {
            type: 'aim', code: 'vertex-sign',
            ask: '포물선을 <b>잡아 끌어</b> 꼭짓점을 알맞은 곳에 놓으세요',
            a: 1, p: -3, q: 0, aLock: true, pLock: false, qLock: false,
            aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
            dragMove: true, showAxis: true,
            targets: [{ x: -3, y: 0, hide: '꼭짓점 ?' }, { x: -2, y: 1 }],
            gx: [-5, 4], gy: [-3, 4],
            note: '괄호가 0이 되는 x가 −3이에요. 꼭짓점은 (−3, 0).',
            steps: '(x + 3)² = 0  →  x = −3  →  꼭짓점 (−3, 0)'
          }
        },
        {
          id: 9, q: 'y = 2(x − 2)² + 1의 꼭짓점은?',
          step: {
            type: 'aim', code: 'vertex-read',
            ask: '<b>a · p · q 세 손잡이</b>를 맞춰 꼭짓점 표적과 양옆 표적을 꿰뚫으세요',
            a: 2, p: 2, q: 1, aLock: false, pLock: false, qLock: false,
            aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
            targets: [{ x: 2, y: 1, hide: '꼭짓점 ?' }, { x: 3, y: 3 }, { x: 1, y: 3 }],
            gx: [-2, 5], gy: [-3, 6],
            note: '식에서 p와 q를 그대로 읽어요 — p = 2, q = 1. 꼭짓점은 (2, 1).',
            steps: 'y = 2(x − 2)² + 1  →  꼭짓점 (2, 1)'
          }
        }
      ]
    },

    /* ================================================================ ④ */
    {
      id: 's4', badge: '④', name: '꼭짓점과 축', short: '꼭짓점·축',
      concept: '<b>y = a(x − p)² + q</b>의 꼭짓점은 <b>(p, q)</b>, 축은 <b>x = p</b>. a > 0이면 q가 최솟값, a < 0이면 최댓값.',
      text: '세 손잡이가 모두 열렸습니다. 식을 보고 <b>꼭짓점 (p, q)</b>와 <b>축 x = p</b>를 읽어 손잡이로 옮기세요. 포물선이 표적에 꿰뚫리면 레이더에 <b>축</b>이 점선으로 남아 꼭짓점과의 관계를 보여 줍니다.',
      tip: 'a의 부호로 아래로 볼록(a > 0)인지 위로 볼록(a < 0)인지 먼저 보고, 꼭짓점의 y가 최솟값인지 최댓값인지 정하세요.',
      recap: '꼭짓점 (p, q) · 축 x = p. a > 0이면 q가 최솟값, a < 0이면 최댓값.',
      minutes: '4분',
      rounds: [
        {
          id: 10, q: 'y = −(x + 1)² + 4의 축은?',
          step: {
            type: 'aim', code: 'axis-sign',
            ask: 'a = −1 고정 · <b>p · q 손잡이</b>로 꼭짓점 표적과 (0, 3)을 꿰뚫으세요',
            a: -1, p: -1, q: 4, aLock: true, pLock: false, qLock: false,
            aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
            showAxis: true,
            targets: [{ x: -1, y: 4, hide: '꼭짓점 ?' }, { x: 0, y: 3 }],
            gx: [-4, 3], gy: [-2, 6],
            note: '축은 꼭짓점의 x좌표예요. 꼭짓점 (−1, 4) → 축 x = −1.',
            steps: '(x + 1)² = 0  →  x = −1  →  축 x = −1'
          }
        },
        {
          id: 11, q: 'y = (1/2)(x − 3)² − 2의 최솟값은?',
          step: {
            type: 'aim', code: 'minmax-miss',
            ask: '<b>세 손잡이</b>로 포물선을 맞춰 꼭짓점의 y를 읽으세요 — (3, ?)와 (5, 0)',
            a: 0.5, p: 3, q: -2, aLock: false, pLock: false, qLock: false,
            aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
            targets: [{ x: 3, y: -2, hide: '꼭짓점 ?' }, { x: 5, y: 0 }, { x: 1, y: 0 }],
            gx: [-1, 6], gy: [-4, 4],
            note: 'a > 0이면 꼭짓점의 y가 최솟값이에요. 최솟값은 −2.',
            steps: 'a = ½ > 0  →  꼭짓점 (3, −2)의 y  →  최솟값 −2'
          }
        },
        {
          id: 12, q: 'y = −2(x − 1)² + 5의 최댓값은?',
          step: {
            type: 'aim', code: 'max-value-miss',
            ask: '<b>세 손잡이</b>로 포물선을 맞춰 꼭짓점의 y를 읽으세요 — (1, ?)와 (2, 3)',
            a: -2, p: 1, q: 5, aLock: false, pLock: false, qLock: false,
            aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 6],
            targets: [{ x: 1, y: 5, hide: '꼭짓점 ?' }, { x: 2, y: 3 }, { x: 0, y: 3 }],
            gx: [-3, 4], gy: [-1, 7],
            note: 'a < 0이면 꼭짓점의 y가 최댓값이에요. 최댓값은 5.',
            steps: 'a = −2 < 0  →  꼭짓점 (1, 5)의 y  →  최댓값 5'
          }
        }
      ]
    },

    /* ================================================================ ⑤ */
    {
      id: 's5', badge: '⑤', name: '보스 · 일반형 변환', short: '보스 변환', boss: true,
      concept: '<b>y = ax² + bx + c</b>를 완전제곱식으로 접어 <b>y = a(x − p)² + q</b>로. 접힌 순간 꼭짓점과 최대·최소가 드러나요.',
      text: '하늘 표적 지기가 마지막 관문을 잠갔습니다. 일반형 카드가 오면 <b>변환 레버(또는 T)</b>를 당겨 <b>표준형 콘솔로 접으세요</b>. 일반형을 머릿속으로 완전제곱해 꼭짓점을 읽고, 세 손잡이로 표준형 포물선을 두 표적에 맞추면 관문이 열립니다.',
      tip: 'a가 1이 아니면 먼저 a로 묶고 완전제곱할 수 있어요. 더한 수는 그 자리에서 다시 빼야 해요.',
      recap: '일반형 → 완전제곱식으로 접으면 꼭짓점 (p, q)가 보이고 최댓값·최솟값은 q.',
      minutes: '5분',
      rounds: [
        {
          id: 13, q: 'y = x² − 4x + 1을 y = (x − p)² + q 꼴로 고치면?',
          step: {
            type: 'aim', code: 'complete-square-para',
            lever: { general: 'y = x² − 4x + 1', std: 'y = (x − 2)² − 3' },
            ask: 'a = 1 고정 · <b>p · q 손잡이</b>로 표준형 포물선을 표적에 맞추세요',
            a: 1, p: 2, q: -3, aLock: true, pLock: false, qLock: false,
            aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
            targets: [{ x: 2, y: -3, hide: '꼭짓점 ?' }, { x: 3, y: -2, hide: '(?, ?)' }, { x: 1, y: -2, hide: '(?, ?)' }],
            gx: [-2, 4], gy: [-4, 2],
            note: 'x² − 4x에 4를 더하고 빼요. 1 − 4 = −3 → (x − 2)² − 3.',
            steps: 'x² − 4x + 1 = (x² − 4x + 4) − 4 + 1 = (x − 2)² − 3'
          }
        },
        {
          id: 14, q: 'y = 2x² + 4x + 1의 꼭짓점은?',
          step: {
            type: 'aim', code: 'coef-complete',
            lever: { general: 'y = 2x² + 4x + 1', std: 'y = 2(x + 1)² − 1' },
            ask: '<b>세 손잡이</b>로 표준형 포물선을 표적에 맞춰 꼭짓점을 읽으세요',
            a: 2, p: -1, q: -1, aLock: false, pLock: false, qLock: false,
            aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
            targets: [{ x: -1, y: -1, hide: '꼭짓점 ?' }, { x: 0, y: 1, hide: '(?, ?)' }, { x: -2, y: 1, hide: '(?, ?)' }],
            gx: [-4, 3], gy: [-3, 4],
            note: 'a로 먼저 묶어요. 2(x² + 2x + 1) − 2 + 1 = 2(x + 1)² − 1. 꼭짓점 (−1, −1).',
            steps: '2x² + 4x + 1 = 2(x + 1)² − 1  →  꼭짓점 (−1, −1)'
          }
        },
        {
          id: 15, q: 'y = −x² + 4x의 최댓값은?',
          step: {
            type: 'aim', code: 'max-standard',
            lever: { general: 'y = −x² + 4x', std: 'y = −(x − 2)² + 4' },
            ask: '<b>세 손잡이</b>로 표준형 포물선을 표적에 맞춰 꼭짓점의 y를 읽으세요',
            a: -1, p: 2, q: 4, aLock: false, pLock: false, qLock: false,
            aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
            targets: [{ x: 2, y: 4, hide: '꼭짓점 ?' }, { x: 3, y: 3, hide: '(?, ?)' }, { x: 1, y: 3, hide: '(?, ?)' }],
            gx: [-2, 5], gy: [-2, 6],
            note: '−로 묶어 −(x − 2)² + 4. a < 0이니 꼭짓점의 y = 4가 최댓값이에요.',
            steps: '−x² + 4x = −(x² − 4x + 4) + 4 = −(x − 2)² + 4  →  최댓값 4'
          }
        },
        {
          id: 16, q: 'y = x² − 2x + 3의 최솟값은?',
          step: {
            type: 'aim', code: 'minmax-standard',
            lever: { general: 'y = x² − 2x + 3', std: 'y = (x − 1)² + 2' },
            ask: '<b>세 손잡이</b>로 표준형 포물선을 표적에 맞춰 꼭짓점의 y를 읽으세요',
            a: 1, p: 1, q: 2, aLock: false, pLock: false, qLock: false,
            aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
            targets: [{ x: 1, y: 2, hide: '꼭짓점 ?' }, { x: 2, y: 3, hide: '(?, ?)' }, { x: 0, y: 3, hide: '(?, ?)' }],
            gx: [-3, 4], gy: [-1, 5],
            note: '(x − 1)² + 2이므로 a > 0, 최솟값은 q = 2. 상수항 3을 그대로 쓰지 않아요.',
            steps: 'x² − 2x + 3 = (x − 1)² + 2  →  최솟값 2'
          }
        }
      ]
    }
  ];

  /* ==================================================== 1단계(쉬움) · 2단계(도전)
     2단계(도전)는 위 STAGES 원본 그대로 — 16문항 · 원래 제한 시간 · 보스 4문항.
     1단계(쉬움)는 P2님 기준("어려운 문제 보다는 쉽게 개념 확인하는 정도의 문제")대로
       · 이차함수 구별과 함수값(작은 수, x를 먼저 제곱)
       · y = ax²의 위로/아래로 볼록과 폭 비교(|a|가 클수록 좁다)
       · y = a(x − p)² + q의 꼭짓점·축·최솟값·최댓값 읽기
       · 간단한 위아래·좌우 평행이동(이동 콘솔 포함)
     만 14문항(①~④ 각 3문항, ⑤ 보스 2문항)으로 묶는다.
     계수가 1/2·−2인 꼭짓점/최대·최소 판별과 일반형 완전제곱 변환(5문항)은 2단계에 그대로 남긴다.
     보스는 4문항 → 2문항(HP 2)이고, 완전제곱식 (x − p)² 꼴과 표준형 최댓값 확인만 다룬다. */
  var LEVELS = [
    { id: 1, name: '1단계', tag: '쉬움', note: '개념 확인 14문항 · 제한 시간 1.5배 · 코어 5칸(보스 4칸) · 실수 3회에 정답 공개 · 보스 2문항' },
    { id: 2, name: '2단계', tag: '도전', note: '기존 16문항 · 원래 제한 시간 · 코어 4칸(보스 3칸) · 실수 2회에 정답 공개 · 보스 4문항' }
  ];

  var EASY = [
    /* ============================================================ ① 쉬움 */
    {
      minutes: '3분',
      rounds: [
        {
          id: 1, q: 'y = 2x²에서 x = 2일 때 y는?',
          step: {
            type: 'aim', code: 'square-value-miss',
            ask: 'a = 2 고정 · <b>q 손잡이</b>를 밀어 포물선이 <b>(2, ?)</b>를 지나게 하세요',
            a: 2, p: 0, q: 0, aLock: true, pLock: true, qLock: false,
            aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
            targets: [{ x: 2, y: 8, hide: '(2, ?)' }],
            gx: [-4, 4], gy: [0, 10],
            note: '2² = 4, 2×4 = 8 — x를 먼저 제곱한 뒤 2를 곱해요.',
            steps: 'x = 2  →  y = 2×2² = 2×4 = 8'
          }
        },
        {
          id: 2, q: '다음 중 이차함수인 것은?',
          step: {
            type: 'pick', code: 'quadratic-vs-linear',
            ask: '이차함수인 카드를 고르세요',
            opts: [
              /* 미니 그래프를 붙이면 정답(x²항이 있는 카드)만 포물선이라 읽지도 않고 정답이 새어 나간다 — 식만 보여 준다 */
              { label: 'y = x² + 1', ok: true },
              { label: 'y = 2x + 1', code: 'quadratic-vs-linear' },
              { label: 'y = x − 3', code: 'quadratic-vs-linear' }
            ],
            note: 'x²항이 있어야 이차함수예요. y = 2x + 1과 y = x − 3은 일차함수예요.',
            steps: 'y = x² + 1  →  x²항 있음 ✓  →  이차함수'
          }
        },
        {
          id: 3, q: 'y = −x² 그래프가 지나는 점은?',
          step: {
            type: 'tapdot', code: 'sign-a',
            ask: '포물선이 <b>지나는 점</b>을 레이더에서 탭하세요',
            parab: { a: -1, p: 0, q: 0 },
            dots: [{ x: 1, y: -1 }, { x: 1, y: 1 }],
            ok: 0,
            gx: [-3, 3], gy: [-4, 3],
            note: 'a가 음수면 x를 넣은 값에 −가 붙어요. x = 1 → y = −1×1² = −1.',
            steps: 'x = 1  →  y = −1×1² = −1  →  (1, −1)'
          }
        }
      ]
    },
    /* ============================================================ ② 쉬움 */
    {
      minutes: '3분',
      tip: 'a가 양수면 아래로 볼록, 음수면 위로 볼록해요. <b>|a|가 클수록</b> 폭이 좁아져요.',
      rounds: [
        {
          id: 4, q: 'y = 2x²의 그래프 모양은?',
          step: {
            type: 'pick', code: 'sign-a',
            ask: 'y = 2x²의 그래프 모양을 고르세요',
            opts: [
              { label: '아래로 볼록', ok: true, plot: { kind: 'parab', a: 2, p: 0, q: 0 } },
              { label: '위로 볼록', code: 'sign-a', plot: { kind: 'parab', a: -2, p: 0, q: 0 } }
            ],
            note: 'a = 2 > 0이면 꼭짓점이 아래에 있고 아래로 볼록해요.',
            steps: 'a = 2 > 0  →  아래로 볼록'
          }
        },
        {
          id: 5, q: 'y = x²과 y = 3x² 중 폭이 좁은 것은?',
          step: {
            type: 'aim', code: 'width-a',
            ask: '<b>a 손잡이</b>를 밀어 폭이 좁은 포물선으로 <b>(1, 3)</b>과 <b>(−1, 3)</b>을 꿰뚫으세요',
            a: 3, p: 0, q: 0, aLock: false, pLock: true, qLock: true,
            aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
            ghost: { a: 1, p: 0, q: 0 },
            targets: [{ x: 1, y: 3 }, { x: -1, y: 3 }],
            gx: [-3, 3], gy: [-1, 10],
            note: 'a의 절댓값이 클수록 폭이 좁아요. |3| > |1|이니 y = 3x²이 좁아요.',
            steps: '|a| = 3  >  |1|  →  y = 3x²이 좁다'
          }
        },
        {
          id: 6, q: 'y = x²을 y축 방향으로 2만큼 위로 평행이동한 그래프는?',
          step: {
            type: 'aim', code: 'shift-vertical-sign',
            ask: 'a = 1, p = 0 고정 · <b>q 손잡이</b>로 두 표적 <b>(0, 2)</b>·<b>(1, 3)</b>을 꿰뚫으세요',
            a: 1, p: 0, q: 2, aLock: true, pLock: true, qLock: false,
            aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
            targets: [{ x: 0, y: 2 }, { x: 1, y: 3 }, { x: -1, y: 3 }],
            gx: [-4, 4], gy: [-1, 6],
            note: '위로 2면 +2를 붙여요. y = x² + 2.',
            steps: 'y = x²  →  위로 2  →  y = x² + 2'
          }
        }
      ]
    },
    /* ============================================================ ③ 쉬움 */
    {
      minutes: '3분',
      tip: '오른쪽으로 p만큼 옮기면 식은 <b>(x − p)²</b> — 부호가 반대예요. 꼭짓점의 좌표가 그대로 (p, q)가 돼요.',
      rounds: [
        {
          id: 7, q: 'y = x²을 x축 방향으로 2만큼 오른쪽으로 평행이동한 그래프는?',
          step: {
            type: 'aim', code: 'shift-horizontal-sign',
            ask: '<b>포물선을 잡아 끌거나 p 손잡이</b>로 오른쪽으로 2칸 옮겨 표적을 꿰뚫으세요',
            a: 1, p: 2, q: 0, aLock: true, pLock: false, qLock: true,
            aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
            dragMove: true,
            targets: [{ x: 2, y: 0 }, { x: 3, y: 1 }],
            gx: [-3, 5], gy: [-3, 4],
            note: '오른쪽으로 2면 괄호 안이 (x − 2)예요. 부호가 반대예요.',
            steps: '오른쪽 2  →  p = 2  →  y = (x − 2)²'
          }
        },
        {
          id: 8, q: 'y = (x + 1)²의 꼭짓점은?',
          step: {
            type: 'aim', code: 'vertex-sign',
            ask: '포물선을 <b>잡아 끌어</b> 꼭짓점을 알맞은 곳에 놓으세요',
            a: 1, p: -1, q: 0, aLock: true, pLock: false, qLock: false,
            aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
            dragMove: true, showAxis: true,
            targets: [{ x: -1, y: 0, hide: '꼭짓점 ?' }, { x: 0, y: 1 }],
            gx: [-4, 3], gy: [-3, 4],
            note: '괄호가 0이 되는 x가 −1이에요. 꼭짓점은 (−1, 0).',
            steps: '(x + 1)² = 0  →  x = −1  →  꼭짓점 (−1, 0)'
          }
        },
        {
          id: 9, q: 'y = (x − 2)² + 1의 꼭짓점은?',
          step: {
            type: 'aim', code: 'vertex-read',
            ask: '<b>p · q 손잡이</b>를 맞춰 꼭짓점 표적과 (3, 2)를 꿰뚫으세요',
            a: 1, p: 2, q: 1, aLock: true, pLock: false, qLock: false,
            aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
            targets: [{ x: 2, y: 1, hide: '꼭짓점 ?' }, { x: 3, y: 2 }],
            gx: [-1, 5], gy: [-2, 4],
            note: '식에서 p와 q를 그대로 읽어요 — p = 2, q = 1. 꼭짓점은 (2, 1).',
            steps: 'y = (x − 2)² + 1  →  꼭짓점 (2, 1)'
          }
        }
      ]
    },
    /* ============================================================ ④ 쉬움 */
    {
      minutes: '3분',
      text: '이번 스테이지는 <b>p · q 손잡이</b>만 움직입니다. 식을 보고 <b>꼭짓점 (p, q)</b>와 <b>축 x = p</b>를 읽어 손잡이로 옮기세요. 포물선이 표적에 꿰뚫리면 레이더에 <b>축</b>이 점선으로 남아 꼭짓점과의 관계를 보여 줍니다.',
      tip: '축은 꼭짓점의 x좌표 <b>x = p</b>. a > 0이면 꼭짓점의 y인 q가 <b>최솟값</b>, a < 0이면 <b>최댓값</b>이에요.',
      rounds: [
        {
          id: 10, q: 'y = (x − 1)² + 2의 축은?',
          step: {
            type: 'aim', code: 'axis-sign',
            ask: 'a = 1 고정 · <b>p · q 손잡이</b>로 꼭짓점 표적과 (2, 3)을 꿰뚫으세요',
            a: 1, p: 1, q: 2, aLock: true, pLock: false, qLock: false,
            aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
            showAxis: true,
            targets: [{ x: 1, y: 2, hide: '꼭짓점 ?' }, { x: 2, y: 3 }],
            gx: [-3, 4], gy: [-1, 5],
            note: '축은 꼭짓점의 x좌표예요. 꼭짓점 (1, 2) → 축 x = 1.',
            steps: '(x − 1)² = 0  →  x = 1  →  축 x = 1'
          }
        },
        {
          id: 11, q: 'y = (x − 2)² − 1의 최솟값은?',
          step: {
            type: 'aim', code: 'minmax-miss',
            ask: '<b>p · q 손잡이</b>로 포물선을 맞춰 꼭짓점의 y를 읽으세요 — (2, ?)와 (3, 0)',
            a: 1, p: 2, q: -1, aLock: true, pLock: false, qLock: false,
            aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
            targets: [{ x: 2, y: -1, hide: '꼭짓점 ?' }, { x: 3, y: 0 }],
            gx: [-1, 5], gy: [-3, 3],
            note: 'a > 0이면 꼭짓점의 y가 최솟값이에요. 최솟값은 −1.',
            steps: 'a = 1 > 0  →  꼭짓점 (2, −1)의 y  →  최솟값 −1'
          }
        },
        {
          id: 12, q: 'y = −(x + 2)² + 3의 최댓값은?',
          step: {
            type: 'aim', code: 'max-value-miss',
            ask: '<b>p · q 손잡이</b>로 포물선을 맞춰 꼭짓점의 y를 읽으세요 — (−2, ?)와 (−1, 2)',
            a: -1, p: -2, q: 3, aLock: true, pLock: false, qLock: false,
            aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 6],
            targets: [{ x: -2, y: 3, hide: '꼭짓점 ?' }, { x: -1, y: 2 }, { x: -3, y: 2 }],
            gx: [-4, 2], gy: [-1, 5],
            note: 'a < 0이면 위로 볼록 — 꼭짓점의 y가 최댓값이에요. 최댓값은 3.',
            steps: 'a = −1 < 0  →  꼭짓점 (−2, 3)의 y  →  최댓값 3'
          }
        }
      ]
    },
    /* ============================================================ ⑤ 쉬움 · 보스 */
    {
      name: '보스 · 표준형 점검', short: '보스 점검',
      concept: '<b>y = a(x − p)² + q</b>에서 꼭짓점 <b>(p, q)</b>, 축 <b>x = p</b>, 최댓값·최솟값은 <b>q</b>. (x − p)² 꼴은 완전제곱식.',
      text: '하늘 표적 지기가 마지막 관문을 잠갔습니다. 이번 관문은 <b>표준형 점검</b> — 완전제곱식 카드를 변환 레버로 접고, 표준형 포물선에서 꼭짓점과 최댓값을 손잡이로 확인하세요.',
      tip: '괄호가 0이 되는 x가 꼭짓점의 x예요. a가 음수면 위로 볼록해서 꼭짓점의 y가 최댓값.',
      recap: '표준형 y = a(x − p)² + q에서 꼭짓점 (p, q), 축 x = p, 최댓값·최솟값은 q.',
      minutes: '3분',
      rounds: [
        {
          id: 13, q: 'y = x² − 4x + 4를 y = (x − p)² 꼴로 고치면?',
          step: {
            type: 'aim', code: 'complete-square-para',
            lever: { general: 'y = x² − 4x + 4', std: 'y = (x − 2)²' },
            ask: 'a = 1 고정 · <b>p · q 손잡이</b>로 표준형 포물선을 표적에 맞추세요',
            a: 1, p: 2, q: 0, aLock: true, pLock: false, qLock: false,
            aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
            targets: [{ x: 2, y: 0, hide: '꼭짓점 ?' }, { x: 3, y: 1, hide: '(?, ?)' }],
            gx: [-2, 5], gy: [-2, 4],
            note: '완전제곱식 (x − 2)² = x² − 4x + 4 그대로예요. 꼭짓점은 (2, 0).',
            steps: 'x² − 4x + 4 = (x − 2)²  →  꼭짓점 (2, 0)'
          }
        },
        {
          id: 14, q: 'y = −(x + 1)² + 4의 최댓값은?',
          step: {
            type: 'aim', code: 'max-value-miss',
            ask: '<b>p · q 손잡이</b>로 표준형 포물선을 표적에 맞춰 꼭짓점의 y를 읽으세요',
            a: -1, p: -1, q: 4, aLock: true, pLock: false, qLock: false,
            aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
            targets: [{ x: -1, y: 4, hide: '꼭짓점 ?' }, { x: 0, y: 3, hide: '(?, ?)' }],
            gx: [-4, 2], gy: [-1, 6],
            note: 'a < 0이면 위로 볼록 — 꼭짓점의 y인 4가 최댓값이에요.',
            steps: 'y = −(x + 1)² + 4  →  꼭짓점 (−1, 4)  →  최댓값 4'
          }
        }
      ]
    }
  ];

  function makeEasy(st, i) {
    var e = EASY[i];
    var out = {};
    Object.keys(st).forEach(function (k) { out[k] = st[k]; });
    if (e) {
      ['rounds', 'minutes', 'tip', 'text', 'concept', 'recap', 'name', 'short'].forEach(function (k) {
        if (e[k] !== undefined) out[k] = e[k];
      });
    }
    out.easyOf = i;
    return out;
  }

  var STAGES_EASY = STAGES.map(makeEasy);
  function stagesFor(lv) { return lv === 1 ? STAGES_EASY : STAGES; }
  function tierInfo(lv) { return LEVELS[lv === 1 ? 0 : 1]; }

  /* 문항 수 세기 */
  var TOTAL = 0;
  STAGES.forEach(function (st) { TOTAL += st.rounds.length; });
  var TOTAL_EASY = 0;
  STAGES_EASY.forEach(function (st) { TOTAL_EASY += st.rounds.length; });

  /* ==================================================== 무한·타임어택 생성 */
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  /* 숫자 뒤 조사 — 1(일)·3(삼) 등 받침 있는 수는 이면/을, 2(이)·4(사) 등은 면/를 */
  function numImyeon(v) { var n = Math.abs(Math.round(v)) % 10; return (n === 2 || n === 4 || n === 5 || n === 9 || n === 0) ? '면' : '이면'; }
  function numEul(v) { var n = Math.abs(Math.round(v)) % 10; return (n === 2 || n === 4 || n === 5 || n === 9 || n === 0) ? '를' : '을'; }

  /* 위아래 평행이동 — q 손잡이 */
  function genVertShift() {
    var a = pick([1, 1, 2]);
    var q = pick([-4, -3, -2, -1, 1, 2, 3, 4]);
    var coef = a === 1 ? '' : '2';
    return {
      q: 'y = ' + coef + 'x²을 y축 방향으로 ' + Math.abs(q) + '만큼 ' + (q > 0 ? '위' : '아래') + '로 평행이동한 그래프는?',
      step: {
        type: 'aim', code: 'shift-vertical-sign',
        ask: 'a·p 고정 · <b>q 손잡이</b>로 두 표적을 꿰뚫으세요',
        a: a, p: 0, q: q, aLock: true, pLock: true, qLock: false,
        aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
        targets: [{ x: 0, y: q }, { x: 1, y: a + q }],
        gx: [-4, 4], gy: [Math.min(-1, q - 3), Math.max(5, q + 3)],
        note: (q > 0 ? '위로 ' : '아래로 ') + Math.abs(q) + numImyeon(q) + ' ' + (q > 0 ? '+' : '−') + Math.abs(q) + numEul(q) + ' 붙여요. ' + fmtQuad(a, 0, q) + '.',
        steps: 'y = ' + coef + 'x²  →  ' + fmtQuad(a, 0, q)
      }
    };
  }

  /* 좌우 평행이동 — p 손잡이 · 이동 콘솔 */
  function genHorizShift() {
    var p = pick([-4, -3, -2, -1, 1, 2, 3, 4]);
    return {
      q: 'y = x²을 x축 방향으로 ' + Math.abs(p) + '만큼 ' + (p > 0 ? '오른쪽' : '왼쪽') + '으로 평행이동한 그래프는?',
      step: {
        type: 'aim', code: 'shift-horizontal-sign',
        ask: '<b>포물선을 끌거나 p 손잡이</b>로 표적을 꿰뚫으세요',
        a: 1, p: p, q: 0, aLock: true, pLock: false, qLock: true,
        aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4], dragMove: true,
        targets: [{ x: p, y: 0 }, { x: p + 1, y: 1 }],
        gx: [Math.min(-2, p - 2), Math.max(3, p + 2)], gy: [-2, 4],
        note: (p > 0 ? '오른쪽' : '왼쪽') + '으로 ' + Math.abs(p) + numImyeon(p) + ' 괄호 안이 ' + (p > 0 ? '(x − ' + p + ')' : '(x + ' + Math.abs(p) + ')') + '예요.',
        steps: 'y = x²  →  ' + fmtQuad(1, p, 0)
      }
    };
  }

  /* 표준형 읽기 — 세 손잡이 */
  function genVertexForm() {
    var a = pick([-2, -1, 1, 2]);
    var p = ri(-3, 3);
    var q = ri(-3, 3);
    return {
      q: fmtQuad(a, p, q) + '의 꼭짓점은?',
      step: {
        type: 'aim', code: 'vertex-read',
        ask: '<b>세 손잡이</b>로 꼭짓점 표적과 양옆 표적을 꿰뚫으세요',
        a: a, p: p, q: q, aLock: false, pLock: false, qLock: false,
        aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
        targets: [{ x: p, y: q, hide: '꼭짓점 ?' }, { x: p + 1, y: a + q }, { x: p - 1, y: a + q }],
        gx: [Math.min(-3, p - 2), Math.max(3, p + 3)],
        gy: [Math.min(-3, Math.min(q, a + q) - 2), Math.max(4, Math.max(q, a + q) + 3)],
        note: 'p는 괄호 안, q는 괄호 밖 — 꼭짓점은 (' + neg(p) + ', ' + neg(q) + ')예요.',
        steps: fmtQuad(a, p, q) + '  →  꼭짓점 (' + neg(p) + ', ' + neg(q) + ')'
      }
    };
  }

  /* 폭 a — a 손잡이 */
  function genWidth() {
    var a = pick([2, 3]);
    return {
      q: 'y = (1/2)x²보다 폭이 좁은 포물선은?',
      step: {
        type: 'aim', code: 'width-a',
        ask: '<b>a 손잡이</b>로 폭이 좁은 포물선을 만들어 <b>(1, ' + a + ')</b>' + numEul(a) + ' 꿰뚫으세요',
        a: a, p: 0, q: 0, aLock: false, pLock: true, qLock: true,
        aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
        ghost: { a: 0.5, p: 0, q: 0 },
        targets: [{ x: 1, y: a }, { x: -1, y: a }],
        gx: [-3, 3], gy: [-1, 10],
        note: 'a의 절댓값이 클수록 폭이 좁아요. |' + a + '| > |½|.',
        steps: '|a| = ' + a + '  >  |½|  →  폭이 좁다'
      }
    };
  }

  /* ---- 1단계(쉬움) 생성 풀 — y = x², y = a(x − p)² + q 개념 확인만 ---- */
  function easyVertShift() {
    var q = pick([-3, -2, -1, 1, 2, 3]);
    return {
      q: 'y = x²을 y축 방향으로 ' + Math.abs(q) + '만큼 ' + (q > 0 ? '위' : '아래') + '로 평행이동한 그래프는?',
      step: {
        type: 'aim', code: 'shift-vertical-sign',
        ask: 'a·p 고정 · <b>q 손잡이</b>로 두 표적을 꿰뚫으세요',
        a: 1, p: 0, q: q, aLock: true, pLock: true, qLock: false,
        aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
        targets: [{ x: 0, y: q }, { x: 1, y: 1 + q }],
        gx: [-4, 4], gy: [Math.min(-1, q - 3), Math.max(4, q + 3)],
        note: (q > 0 ? '위로 ' : '아래로 ') + Math.abs(q) + numImyeon(q) + ' ' + (q > 0 ? '+' : '−') + Math.abs(q) + numEul(q) + ' 붙여요. ' + fmtQuad(1, 0, q) + '.',
        steps: 'y = x²  →  ' + fmtQuad(1, 0, q)
      }
    };
  }

  function easyHorizShift() {
    var p = pick([-3, -2, -1, 1, 2, 3]);
    return {
      q: 'y = x²을 x축 방향으로 ' + Math.abs(p) + '만큼 ' + (p > 0 ? '오른쪽' : '왼쪽') + '으로 평행이동한 그래프는?',
      step: {
        type: 'aim', code: 'shift-horizontal-sign',
        ask: '<b>포물선을 끌거나 p 손잡이</b>로 표적을 꿰뚫으세요',
        a: 1, p: p, q: 0, aLock: true, pLock: false, qLock: true,
        aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4], dragMove: true,
        targets: [{ x: p, y: 0 }, { x: p + 1, y: 1 }],
        gx: [Math.min(-2, p - 2), Math.max(3, p + 2)], gy: [-2, 4],
        note: (p > 0 ? '오른쪽' : '왼쪽') + '으로 ' + Math.abs(p) + numImyeon(p) + ' 괄호 안이 ' + (p > 0 ? '(x − ' + p + ')' : '(x + ' + Math.abs(p) + ')') + '예요.',
        steps: 'y = x²  →  ' + fmtQuad(1, p, 0)
      }
    };
  }

  function easyVertex() {
    var a = pick([1, 1, -1]);
    var p = ri(-3, 3), q = ri(-3, 3);
    var qq = a < 0 ? pick([2, 3, 4]) : q;
    return {
      q: fmtQuad(a, p, qq) + '의 꼭짓점은?',
      step: {
        type: 'aim', code: 'vertex-read',
        ask: '<b>p · q 손잡이</b>로 꼭짓점 표적과 옆 표적을 꿰뚫으세요',
        a: a, p: p, q: qq, aLock: true, pLock: false, qLock: false,
        aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
        targets: [{ x: p, y: qq, hide: '꼭짓점 ?' }, { x: p + 1, y: a + qq }],
        gx: [Math.min(-3, p - 2), Math.max(3, p + 3)],
        gy: [Math.min(-3, Math.min(qq, a + qq) - 2), Math.max(4, Math.max(qq, a + qq) + 3)],
        note: 'p는 괄호 안, q는 괄호 밖 — 꼭짓점은 (' + neg(p) + ', ' + neg(qq) + ')예요.',
        steps: fmtQuad(a, p, qq) + '  →  꼭짓점 (' + neg(p) + ', ' + neg(qq) + ')'
      }
    };
  }

  function easyWidth() {
    var a = pick([2, 3]);
    return {
      q: 'y = x²보다 폭이 좁은 포물선은?',
      step: {
        type: 'aim', code: 'width-a',
        ask: '<b>a 손잡이</b>로 폭이 좁은 포물선을 만들어 <b>(1, ' + a + ')</b>' + numEul(a) + ' 꿰뚫으세요',
        a: a, p: 0, q: 0, aLock: false, pLock: true, qLock: true,
        aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
        ghost: { a: 1, p: 0, q: 0 },
        targets: [{ x: 1, y: a }, { x: -1, y: a }],
        gx: [-3, 3], gy: [-1, 10],
        note: 'a의 절댓값이 클수록 폭이 좁아요. |' + a + '| > |1|.',
        steps: '|a| = ' + a + '  >  |1|  →  폭이 좁다'
      }
    };
  }

  function easyShape() {
    var s = pick([-1, 1]);
    return {
      q: 'y = ' + (s < 0 ? '−' : '') + 'x²의 그래프 모양은?',
      step: {
        type: 'pick', code: 'sign-a',
        ask: 'y = ' + (s < 0 ? '−' : '') + 'x²의 그래프 모양을 고르세요',
        opts: s < 0 ? [
          { label: '위로 볼록', ok: true, plot: { kind: 'parab', a: -1, p: 0, q: 0 } },
          { label: '아래로 볼록', code: 'sign-a', plot: { kind: 'parab', a: 1, p: 0, q: 0 } }
        ] : [
          { label: '아래로 볼록', ok: true, plot: { kind: 'parab', a: 1, p: 0, q: 0 } },
          { label: '위로 볼록', code: 'sign-a', plot: { kind: 'parab', a: -1, p: 0, q: 0 } }
        ],
        note: s < 0 ? 'a가 음수면 꼭짓점이 위에 있고 위로 볼록해요.' : 'a가 양수면 꼭짓점이 아래에 있고 아래로 볼록해요.',
        steps: 'a = ' + (s < 0 ? '−1 < 0' : '1 > 0') + '  →  ' + (s < 0 ? '위로 볼록' : '아래로 볼록')
      }
    };
  }

  /* 시작 상태(손잡이 기본값)의 포물선이 이미 모든 표적 위에 있는지 —
     기계적으로 만든 문항이 발사만 누르면 풀려 버리지 않게 생성 직후 검사한다.
     엔진 startVal과 같은 기본값: a는 [1, 0.5, −1, 2, −2, 3] 중 정답이 아닌 첫 값, p·q는 0이면 1, 아니면 0. */
  function startAVal(a) {
    var opts = [1, 0.5, -1, 2, -2, 3];
    for (var i = 0; i < opts.length; i++) if (Math.abs(opts[i] - a) > 1e-9) return opts[i];
    return 1;
  }
  function startSolved(st) {
    if (!st || st.type !== 'aim' || !st.targets) return false;
    var a = st.aLock ? st.a : startAVal(st.a);
    var p = st.pLock ? st.p : (st.p === 0 ? 1 : 0);
    var q = st.qLock ? st.q : (st.q === 0 ? 1 : 0);
    return st.targets.every(function (tp) {
      return Math.abs(a * (tp.x - p) * (tp.x - p) + q - tp.y) < 1e-9;
    });
  }

  /* level 0~2, easy=true 이면 1단계(쉬움) 생성 풀 — 계수 1 위주·개념 확인만 */
  function genRoundOnce(level, easy) {
    var t = Math.random();
    if (easy) {
      if (level <= 0) return t < 0.5 ? easyVertShift() : easyHorizShift();
      if (level === 1) return t < 0.34 ? easyVertShift() : (t < 0.66 ? easyHorizShift() : (t < 0.86 ? easyVertex() : easyShape()));
      return t < 0.24 ? easyVertShift() : (t < 0.48 ? easyHorizShift() : (t < 0.70 ? easyVertex() : (t < 0.88 ? easyWidth() : easyShape())));
    }
    if (level <= 0) return t < 0.5 ? genVertShift() : genHorizShift();
    if (level === 1) return t < 0.4 ? genVertShift() : (t < 0.78 ? genHorizShift() : genVertexForm());
    return t < 0.34 ? genVertexForm() : (t < 0.62 ? genWidth() : (t < 0.82 ? genVertShift() : genHorizShift()));
  }
  function genRound(level, easy) {
    var r = genRoundOnce(level, easy);
    /* 예: y = −(x + 1)² + 1 (a = −1, p = −1, q = 1)은 기본 손잡이 (1, 0, 0)의 y = x²이
       이미 꼭짓점 (−1, 1)과 (0, 0)을 지나 시작하자마자 정답이 됐다 — 다시 뽑는다 */
    for (var i = 0; i < 6 && startSolved(r && r.step); i++) r = genRoundOnce(level, easy);
    return r;
  }

  /* 60초 타임어택 — ①~④(보스 제외 12문항)를 무작위 순서로 · 1단계는 쉬운 12문항 */
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }
  function timeAttackPool(easy) {
    var list = stagesFor(easy ? 1 : 2);
    var pool = [];
    for (var i = 0; i < 4; i++) {
      list[i].rounds.forEach(function (r) { pool.push(r); });
    }
    return shuffle(pool);
  }

  /* 챌린지 — 이 단원 함정만 5라운드 */
  var TRAP_POOL = [
    function () { /* sign-a */
      return {
        q: 'y = −x²의 그래프가 지나는 점은?',
        step: {
          type: 'aim', code: 'sign-a',
          ask: '<b>a 손잡이</b>를 밀어 포물선이 <b>(1, −1)</b>과 <b>(−1, −1)</b>을 지나게 하세요',
          a: -1, p: 0, q: 0, aLock: false, pLock: true, qLock: true,
          aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
          targets: [{ x: 1, y: -1 }, { x: -1, y: -1 }],
          gx: [-3, 3], gy: [-5, 4],
          note: 'a가 음수면 위로 볼록하고 x를 넣은 값에 −가 붙어요.',
          steps: 'a = −1 < 0  →  위로 볼록  →  (1, −1)'
        }
      };
    },
    function () { /* shift-horizontal-sign */
      return {
        q: 'y = x²을 오른쪽으로 3만큼 평행이동한 그래프는?',
        step: {
          type: 'aim', code: 'shift-horizontal-sign',
          ask: '<b>포물선을 끌거나 p 손잡이</b>로 오른쪽 3칸 — 표적을 꿰뚫으세요',
          a: 1, p: 3, q: 0, aLock: true, pLock: false, qLock: true,
          aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4], dragMove: true,
          targets: [{ x: 3, y: 0 }, { x: 4, y: 1 }, { x: 2, y: 1 }],
          gx: [-3, 5], gy: [-3, 4],
          note: '오른쪽으로 3이면 괄호 안이 (x − 3)예요. 부호가 반대예요.',
          steps: '오른쪽 3  →  p = 3  →  y = (x − 3)²'
        }
      };
    },
    function () { /* width-a */
      return {
        q: 'y = 3x²과 y = (1/3)x² 중 폭이 좁은 것은?',
        step: {
          type: 'aim', code: 'width-a',
          ask: '<b>a 손잡이</b>로 폭이 좁은 포물선을 만들어 <b>(1, 3)</b>을 꿰뚫으세요',
          a: 3, p: 0, q: 0, aLock: false, pLock: true, qLock: true,
          aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
          ghost: { a: 1 / 3, p: 0, q: 0 },
          targets: [{ x: 1, y: 3 }, { x: -1, y: 3 }],
          gx: [-3, 3], gy: [-1, 10],
          note: 'a의 절댓값이 클수록 폭이 좁아요. |3| > |1/3|이니 y = 3x²이 좁아요.',
          steps: '|a| = 3  >  |1/3|  →  y = 3x²이 좁다'
        }
      };
    },
    function () { /* vertex-sign */
      return {
        q: 'y = (x + 2)²의 꼭짓점은?',
        step: {
          type: 'aim', code: 'vertex-sign',
          ask: '포물선을 <b>잡아 끌어</b> 꼭짓점을 알맞은 곳에 놓으세요',
          a: 1, p: -2, q: 0, aLock: true, pLock: false, qLock: false,
          aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
          dragMove: true, showAxis: true,
          targets: [{ x: -2, y: 0, hide: '꼭짓점 ?' }, { x: -1, y: 1 }],
          gx: [-5, 4], gy: [-3, 4],
          note: '괄호가 0이 되는 x가 −2예요. 꼭짓점은 (−2, 0).',
          steps: '(x + 2)² = 0  →  x = −2  →  꼭짓점 (−2, 0)'
        }
      };
    },
    function () { /* complete-square-para */
      return {
        q: 'y = x² − 6x + 5를 y = (x − p)² + q 꼴로 고치면?',
        step: {
          type: 'aim', code: 'complete-square-para',
          lever: { general: 'y = x² − 6x + 5', std: 'y = (x − 3)² − 4' },
          ask: 'a = 1 고정 · <b>p · q 손잡이</b>로 표준형 포물선을 표적에 맞추세요',
          a: 1, p: 3, q: -4, aLock: true, pLock: false, qLock: false,
          aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
          targets: [{ x: 3, y: -4, hide: '꼭짓점 ?' }, { x: 4, y: -3, hide: '(?, ?)' }],
          gx: [-1, 6], gy: [-5, 2],
          note: 'x² − 6x에 9를 더하고 빼요. 5 − 9 = −4 → (x − 3)² − 4.',
          steps: 'x² − 6x + 5 = (x − 3)² − 4'
        }
      };
    }
  ];
  /* ---- 1단계(쉬움) 챌린지 함정 5종 — 같은 오개념을 쉬운 수치로 ---- */
  var TRAP_POOL_EASY = [
    function () { /* sign-a */
      return {
        q: 'y = −x²의 그래프가 지나는 점은?',
        step: {
          type: 'aim', code: 'sign-a',
          ask: '<b>a 손잡이</b>를 밀어 포물선이 <b>(1, −1)</b>과 <b>(−1, −1)</b>을 지나게 하세요',
          a: -1, p: 0, q: 0, aLock: false, pLock: true, qLock: true,
          aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
          targets: [{ x: 1, y: -1 }, { x: -1, y: -1 }],
          gx: [-3, 3], gy: [-4, 3],
          note: 'a가 음수면 위로 볼록하고 x를 넣은 값에 −가 붙어요.',
          steps: 'a = −1 < 0  →  위로 볼록  →  (1, −1)'
        }
      };
    },
    function () { /* shift-horizontal-sign */
      return {
        q: 'y = x²을 오른쪽으로 2만큼 평행이동한 그래프는?',
        step: {
          type: 'aim', code: 'shift-horizontal-sign',
          ask: '<b>포물선을 끌거나 p 손잡이</b>로 오른쪽 2칸 — 표적을 꿰뚫으세요',
          a: 1, p: 2, q: 0, aLock: true, pLock: false, qLock: true,
          aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4], dragMove: true,
          targets: [{ x: 2, y: 0 }, { x: 3, y: 1 }],
          gx: [-3, 5], gy: [-3, 4],
          note: '오른쪽으로 2면 괄호 안이 (x − 2)예요. 부호가 반대예요.',
          steps: '오른쪽 2  →  p = 2  →  y = (x − 2)²'
        }
      };
    },
    function () { /* width-a */
      return {
        q: 'y = x²과 y = 2x² 중 폭이 좁은 것은?',
        step: {
          type: 'aim', code: 'width-a',
          ask: '<b>a 손잡이</b>로 폭이 좁은 포물선을 만들어 <b>(1, 2)</b>를 꿰뚫으세요',
          a: 2, p: 0, q: 0, aLock: false, pLock: true, qLock: true,
          aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
          ghost: { a: 1, p: 0, q: 0 },
          targets: [{ x: 1, y: 2 }, { x: -1, y: 2 }],
          gx: [-3, 3], gy: [-1, 7],
          note: 'a의 절댓값이 클수록 폭이 좁아요. |2| > |1|이니 y = 2x²이 좁아요.',
          steps: '|a| = 2  >  |1|  →  y = 2x²이 좁다'
        }
      };
    },
    function () { /* vertex-sign */
      return {
        q: 'y = (x + 2)²의 꼭짓점은?',
        step: {
          type: 'aim', code: 'vertex-sign',
          ask: '포물선을 <b>잡아 끌어</b> 꼭짓점을 알맞은 곳에 놓으세요',
          a: 1, p: -2, q: 0, aLock: true, pLock: false, qLock: false,
          aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
          dragMove: true, showAxis: true,
          targets: [{ x: -2, y: 0, hide: '꼭짓점 ?' }, { x: -1, y: 1 }],
          gx: [-4, 3], gy: [-3, 4],
          note: '괄호가 0이 되는 x가 −2예요. 꼭짓점은 (−2, 0).',
          steps: '(x + 2)² = 0  →  x = −2  →  꼭짓점 (−2, 0)'
        }
      };
    },
    function () { /* shift-vertical-sign */
      return {
        q: 'y = x²을 아래로 2만큼 평행이동한 그래프는?',
        step: {
          type: 'aim', code: 'shift-vertical-sign',
          ask: 'a·p 고정 · <b>q 손잡이</b>로 두 표적을 꿰뚫으세요',
          a: 1, p: 0, q: -2, aLock: true, pLock: true, qLock: false,
          aRange: [-3, 3], pRange: [-4, 4], qRange: [-4, 4],
          targets: [{ x: 0, y: -2 }, { x: 1, y: -1 }],
          gx: [-4, 4], gy: [-4, 3],
          note: '아래로 2면 −2를 붙여요. y = x² − 2.',
          steps: 'y = x²  →  아래로 2  →  y = x² − 2'
        }
      };
    }
  ];
  function genTrap(i, easy) {
    if (easy) return TRAP_POOL_EASY[i % TRAP_POOL_EASY.length]();
    return TRAP_POOL[i % TRAP_POOL.length]();
  }
  /* 챌린지 함정 5종 출제 순서 — 판마다 한 번 섞어 늘 같은 순서로 나오지 않게 */
  function trapOrder() {
    var a = [];
    for (var i = 0; i < TRAP_POOL.length; i++) a.push(i);
    return shuffle(a);
  }

  global.QuadData = {
    GAME: GAME, CODES: CODES, STAGES: STAGES, TOTAL: TOTAL,
    STAGES_EASY: STAGES_EASY, TOTAL_EASY: TOTAL_EASY, stagesFor: stagesFor, tierInfo: tierInfo, tiers: LEVELS,
    fmtQuad: fmtQuad, neg: neg, halfStr: halfStr, fmtPt: fmtPt,
    genRound: genRound, genTrap: genTrap, trapOrder: trapOrder, timeAttackPool: timeAttackPool
  };
})(window);
