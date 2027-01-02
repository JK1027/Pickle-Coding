/* ==========================================================================
   arcade/unit3-expr/js/data.js — 「수식 레시피 · 컨베이어 공방」 문제 데이터
   중1 수학 3단원 · 문자와 식 (2022 개정)
   · 스테이지 5개 · 주문 63개 (12 + 13 + 14 + 12 + 12)
   · 라운드 종류
       pick  : 벨트 위 후보 중 정답을 골라 오븐에 넣는다 (기호 생략 · 식의 값 · 식 세우기)
       merge : 조리대의 항을 끌어다 붙여 동류항을 합친다 (일차식의 덧셈·뺄셈)
       scale : 양팔저울의 양변에 같은 연산 칩을 쏜다 (등식의 성질 · 일차방정식)
   · 오개념 코드(code)는 피드백 문구 · 저장(misses) · 수업 리포트가 함께 쓴다.
   ========================================================================== */
(function (global) {
  'use strict';

  /* 오개념 사전 — 코드 → 이름 + 한 줄 설명 (리포트 · 피드백이 함께 쓴다) */
  var CODES = {
    'coef-order': { label: '수를 문자 뒤에 씀', note: '수를 문자 앞에 써요. a3이 아니라 3a입니다.' },
    'alpha-order': { label: '문자 순서를 지키지 않음', note: '문자는 알파벳 순서로 써요. ba가 아니라 ab입니다.' },
    'concat': { label: '수를 이어 붙임', note: '문자 자리에 수를 넣으면 곱해서 계산해요. 2x에 x=3이면 6이지 23이 아니에요.' },
    'sym-keep': { label: '곱셈 기호를 남김', note: '문자끼리·수와 문자 사이의 ×는 생략해요.' },
    'add-confuse': { label: '곱셈을 덧셈으로 바꿈', note: '3×a는 3과 a를 더하는 것이 아니라 곱하는 것이에요.' },
    'div-order': { label: '나누는 수와 나뉘는 수를 뒤집음', note: 'a÷b에서 b가 분모(아래)로 내려가요.' },
    'one-omit': { label: '1을 생략하지 않음', note: '1×a는 1a가 아니라 a예요. 계수 1은 쓰지 않아요.' },
    'pow-confuse': { label: 'x²와 2x를 혼동', note: 'x×x는 x², x+x는 2x예요. 곱과 합은 달라요.' },
    'paren-miss': { label: '괄호 전체에 적용하지 않음', note: '나누거나 곱하는 대상은 괄호 전체예요.' },
    'coef-drop': { label: '계수 곱셈을 빠뜨림', note: '2x에 x=4를 넣으면 2×4=8이에요. 2+4가 아니에요.' },
    'op-drop': { label: '뒤 연산을 빠뜨림', note: '대입한 뒤에도 +, − 계산은 그대로 해요.' },
    'sign-drop': { label: '음수 대입에서 부호를 놓침', note: '−x에 x=−3을 넣으면 −(−3)=+3이에요.' },
    'square-sign': { label: '(−a)²와 −a²를 혼동', note: '(−4)²=16, −4²=−16이에요. 괄호가 부호까지 제곱해요.' },
    'div-sign': { label: '나눗셈의 부호를 놓침', note: '−6÷2=−3이에요. 부호는 그대로 따라가요.' },
    'like-term': { label: '동류항을 합치지 않음', note: '문자 부분이 같은 항끼리만 합칠 수 있어요.' },
    'no-pair': { label: '붙일 차례가 아닌 짝', note: '이번 주문에서는 다른 짝을 먼저 붙여야 해요.' },
    'diff-term': { label: '문자항과 상수항을 합침', note: '2x와 3은 종류가 달라서 더 이상 합쳐지지 않아요.' },
    'dist-miss': { label: '분배법칙에서 한 항 누락', note: '3(x−2)=3x−6이에요. 괄호 안 두 항에 모두 곱해요.' },
    'minus-paren': { label: '괄호 앞 − 부호 처리 오류', note: '−(x−4)=−x+4예요. 괄호를 풀면 부호가 모두 바뀌어요.' },
    'eq-both': { label: '양변에 같은 연산을 하지 않음', note: '등식은 양변에 같은 수를 더하거나 곱해야 유지돼요.' },
    'sign-flip': { label: '이항할 때 부호를 바꾸지 않음', note: '붙은 수를 없앨 때는 반대 부호를 써요. +5가 붙었으면 −5예요.' },
    'wrong-inverse': { label: '역연산이 아닌 연산을 고름', note: '곱해진 수는 나눠서, 나눠진 수는 곱해서 x만 남겨요.' },
    'wrong-op': { label: 'x를 남기는 연산이 아님', note: '먼저 x에 붙은 수를 없애고, 마지막에 계수로 나눠요.' },
    'story-sign': { label: '문장의 부호를 반대로 세움', note: '"빼면"은 −, "더하면"은 +로 식에 그대로 옮겨요.' },
    'story-order': { label: '문장의 순서를 뒤집음', note: '"2배에서 3을 빼면"은 2x−3이에요.' },
    'op-mul': { label: '덧셈·뺄셈을 곱셈으로 계산', note: '덧셈·뺄셈은 그대로 계산해요. x + 5에 x = 4를 넣으면 4 + 5 = 9예요.' },
    'sub-add': { label: '뺄셈을 덧셈으로 바꿈', note: '뺄셈은 그대로 빼요. x − 2에 x = 6을 넣으면 6 − 2 = 4예요.' },
    'mul-div': { label: '나눗셈을 곱셈으로 바꿈', note: '나눗셈은 그대로 나눠요. x/2에 x = 8을 넣으면 8 ÷ 2 = 4예요.' },
    'pow-count': { label: '덧셈을 곱셈으로 바꿈', note: 'a + a + a에 a = 2를 넣으면 2 + 2 + 2 = 6이에요. 2 × 2 × 2 = 8이 아니에요.' },
    'extra-coef': { label: '없는 계수를 붙임', note: 'a × b는 ab예요. 계수 1은 쓰지 않아요.' },
    'op-swap': { label: '나눗셈을 다른 연산으로 바꿈', note: 'a ÷ 2는 a/2예요. ×나 −로 바꾸지 않아요.' },
    'sign-lost': { label: '음수 부호를 빠뜨림', note: 'x × (−2)는 −2x예요. − 부호를 그대로 남겨요.' },
    'pow-omit': { label: '제곱을 하지 않음', note: 'x²은 x를 두 번 곱해요. x = 3이면 3×3 = 9예요.' },
  };

  /* ============================================================ 스테이지 1 */
  var S1 = {
    badge: '①', name: '기호 생략 · 식 세우기', short: '기호 생략',
    concept: '5 × b = 5b — 곱셈 기호는 조용히 사라진다.',
    text: '공방의 주문서에는 <b>곱셈 기호가 없다.</b> 수와 문자 사이, 문자와 문자 사이의 ×는 생략하고, 수를 앞에 써요. 나눗셈은 분수로 눕혀 적습니다.',
    tip: '<b>3 × a</b>는 <b>3a</b>, <b>a ÷ 2</b>는 <b>a/2</b>. 계수 1은 쓰지 않아요.',
    rounds: [
      { k: 'pick', ex: '3 × a', ask: '곱셈 기호를 생략하면?', out: '3a', code: 'coef-order',
        opts: [{ t: '3a', ok: 1 }, { t: 'a3', c: 'coef-order' }, { t: '3 · a', c: 'sym-keep' }, { t: '3 + a', c: 'add-confuse' }] },
      { k: 'pick', ex: 'a × b', ask: '곱셈 기호를 생략하면?', out: 'ab', code: 'sym-keep',
        opts: [{ t: 'ab', ok: 1 }, { t: 'a + b', c: 'add-confuse' }, { t: 'a · b', c: 'sym-keep' }, { t: '2ab', c: 'extra-coef' }] },
      { k: 'pick', ex: 'a ÷ 2', ask: '나눗셈을 분수로 쓰면?', out: 'a/2', code: 'div-order',
        opts: [{ t: 'a/2', ok: 1 }, { t: '2/a', c: 'div-order' }, { t: 'a × 2', c: 'op-swap' }, { t: 'a − 2', c: 'op-swap' }] },
      { k: 'pick', ex: 'a ÷ b', ask: '나눗셈을 분수로 쓰면?', out: 'a/b', code: 'div-order',
        opts: [{ t: 'a/b', ok: 1 }, { t: 'b/a', c: 'div-order' }, { t: 'ab', c: 'op-swap' }, { t: 'a − b', c: 'op-swap' }] },
      { k: 'pick', ex: 'a × (−1)', ask: '곱셈 기호를 생략하면?', out: '−a', code: 'one-omit',
        opts: [{ t: '−a', ok: 1 }, { t: '−1a', c: 'one-omit' }, { t: 'a', c: 'sign-lost' }, { t: '1/a', c: 'op-swap' }] },
      { k: 'pick', ex: '1 × x', ask: '곱셈 기호를 생략하면?', out: 'x', code: 'one-omit',
        opts: [{ t: 'x', ok: 1 }, { t: '1x', c: 'one-omit' }, { t: 'x²', c: 'pow-confuse' }, { t: '1 + x', c: 'add-confuse' }] },
      { k: 'pick', ex: 'x × x', ask: '곱셈 기호를 생략하면?', out: 'x²', code: 'pow-confuse',
        opts: [{ t: 'x²', ok: 1 }, { t: '2x', c: 'pow-confuse' }, { t: 'x + x', c: 'pow-confuse' }, { t: '2x²', c: 'pow-confuse' }] },
      { k: 'pick', ex: 'x × (−2)', ask: '곱셈 기호를 생략하면?', out: '−2x', code: 'coef-order',
        opts: [{ t: '−2x', ok: 1 }, { t: 'x(−2)', c: 'coef-order' }, { t: '−2 + x', c: 'add-confuse' }, { t: '2x', c: 'sign-lost' }] },
      { k: 'pick', ex: '2 × a × b', ask: '곱셈 기호를 생략하면?', out: '2ab', code: 'coef-order',
        opts: [{ t: '2ab', ok: 1 }, { t: 'ab2', c: 'coef-order' }, { t: '2a + b', c: 'add-confuse' }, { t: '2a²b', c: 'pow-confuse' }] },
      { k: 'pick', ex: '(a + b) ÷ 3', ask: '나눗셈을 분수로 쓰면?', out: '(a+b)/3', code: 'paren-miss',
        opts: [{ t: '(a+b)/3', ok: 1 }, { t: 'a + b/3', c: 'paren-miss' }, { t: '3/(a+b)', c: 'div-order' }, { t: '(a+b) − 3', c: 'op-swap' }] },
      { k: 'pick', ex: 'a × 1/2', ask: '곱셈 기호를 생략하면?', out: 'a/2', code: 'sym-keep',
        opts: [{ t: 'a/2', ok: 1 }, { t: '2a', c: 'op-swap' }, { t: 'a − 1/2', c: 'op-swap' }, { t: '1/2a', c: 'div-order' }] },
      { k: 'pick', ex: 'a × b ÷ 2', ask: '곱셈·나눗셈 기호를 생략하면?', out: 'ab/2', code: 'div-order',
        opts: [{ t: 'ab/2', ok: 1 }, { t: 'a/(2b)', c: 'div-order' }, { t: '2ab', c: 'mul-div' }, { t: 'ab − 2', c: 'op-swap' }] }
    ]
  };

  /* ============================================================ 스테이지 2 */
  var S2 = {
    badge: '②', name: '식의 값 · 대입', short: '식의 값',
    concept: '문자 자리에 수를 넣으면 식이 하나의 수가 된다.',
    text: '재료 상자 <b>x</b>에 주문서가 적어 준 수를 <b>끼워 넣으면</b> 식이 값으로 바뀌어요. 음수를 넣을 때는 <b>괄호째</b> 넣는다는 것만 기억하세요.',
    tip: '<b>2x</b>는 <b>2 × x</b>. x = −3이면 2 × (−3) = −6.',
    rounds: [
      { k: 'pick', ex: '2x + 3', ask: 'x = 4 일 때의 값은?', out: '11', code: 'coef-drop',
        opts: [{ t: '11', ok: 1 }, { t: '9', c: 'coef-drop' }, { t: '24', c: 'concat' }, { t: '7', c: 'coef-drop' }] },
      { k: 'pick', ex: '3x − 1', ask: 'x = 2 일 때의 값은?', out: '5', code: 'coef-drop',
        opts: [{ t: '5', ok: 1 }, { t: '6', c: 'op-drop' }, { t: '7', c: 'sub-add' }, { t: '4', c: 'coef-drop' }] },
      { k: 'pick', ex: '−x + 5', ask: 'x = −3 일 때의 값은?', out: '8', code: 'sign-drop',
        opts: [{ t: '8', ok: 1 }, { t: '2', c: 'sign-drop' }, { t: '−8', c: 'sign-drop' }, { t: '−2', c: 'sign-drop' }] },
      { k: 'pick', ex: 'x²', ask: 'x = −4 일 때의 값은?', out: '16', code: 'square-sign',
        opts: [{ t: '16', ok: 1 }, { t: '−16', c: 'square-sign' }, { t: '8', c: 'pow-confuse' }, { t: '−8', c: 'pow-confuse' }] },
      { k: 'pick', ex: '−x²', ask: 'x = 3 일 때의 값은?', out: '−9', code: 'square-sign',
        opts: [{ t: '−9', ok: 1 }, { t: '9', c: 'square-sign' }, { t: '6', c: 'pow-confuse' }, { t: '−6', c: 'pow-confuse' }] },
      { k: 'pick', ex: '2x²', ask: 'x = −2 일 때의 값은?', out: '8', code: 'square-sign',
        opts: [{ t: '8', ok: 1 }, { t: '−8', c: 'square-sign' }, { t: '4', c: 'coef-drop' }, { t: '−4', c: 'pow-confuse' }] },
      { k: 'pick', ex: 'x/2 + 1', ask: 'x = −6 일 때의 값은?', out: '−2', code: 'div-sign',
        opts: [{ t: '−2', ok: 1 }, { t: '−4', c: 'sign-drop' }, { t: '4', c: 'div-sign' }, { t: '2', c: 'sign-drop' }] },
      { k: 'pick', ex: '5 − 2x', ask: 'x = −1 일 때의 값은?', out: '7', code: 'sign-drop',
        opts: [{ t: '7', ok: 1 }, { t: '3', c: 'sign-drop' }, { t: '−7', c: 'sign-drop' }, { t: '5', c: 'op-drop' }] },
      { k: 'pick', ex: '2a + 3b', ask: 'a = 3, b = −2 일 때의 값은?', out: '0', code: 'sign-drop',
        opts: [{ t: '0', ok: 1 }, { t: '12', c: 'sign-drop' }, { t: '3', c: 'op-drop' }, { t: '−3', c: 'sign-drop' }] },
      { k: 'pick', ex: 'x(x + 2)', ask: 'x = 3 일 때의 값은?', out: '15', code: 'coef-drop',
        opts: [{ t: '15', ok: 1 }, { t: '9', c: 'op-drop' }, { t: '11', c: 'paren-miss' }, { t: '6', c: 'coef-drop' }] },
      { k: 'pick', ex: '4 − 3x', ask: 'x = −2 일 때의 값은?', out: '10', code: 'sign-drop',
        opts: [{ t: '10', ok: 1 }, { t: '−2', c: 'sign-drop' }, { t: '2', c: 'sign-drop' }, { t: '−10', c: 'sign-drop' }] },
      { k: 'pick', ex: 'x² − 2x', ask: 'x = −1 일 때의 값은?', out: '3', code: 'square-sign',
        opts: [{ t: '3', ok: 1 }, { t: '−3', c: 'sign-drop' }, { t: '1', c: 'square-sign' }, { t: '−1', c: 'sign-drop' }] },
      { k: 'pick', ex: '−2x + 7', ask: 'x = 5 일 때의 값은?', out: '−3', code: 'sign-drop',
        opts: [{ t: '−3', ok: 1 }, { t: '17', c: 'sign-lost' }, { t: '3', c: 'sign-drop' }, { t: '−17', c: 'sign-drop' }] }
    ]
  };

  /* ============================================================ 스테이지 3 */
  var S3 = {
    badge: '③', name: '동류항 · 일차식의 덧셈과 뺄셈', short: '동류항',
    concept: '문자 부분이 같아야 한 접시에 담긴다 — 같은 항만 합쳐진다.',
    text: '조리대에 <b>항</b>이 흩어져 있어요. <b>끌어다 붙이면</b> 한 덩어리가 됩니다. 문자 부분이 같은 항만 합쳐지고, 다른 항은 튕겨 나가요. 괄호 앞의 수는 괄호 안 <b>모두</b>에 곱해집니다.',
    tip: '<b>2x + 3 − x + 5</b> → 2x와 −x를, 3과 5를 붙여요. <b>5(x − 2) = 5x − 10</b>은 5를 x와 2에 모두.',
    rounds: [
      { k: 'merge', ex: '2x + 3 − x + 5', ask: '같은 항끼리 붙여 정리하면?', out: 'x + 8', code: 'like-term',
        terms: ['2x', '3', '−x', '5'], pairs: [['2x', '−x', 'x'], ['3', '5', '8']] },
      { k: 'merge', ex: '4a − 2 − 3a + 7', ask: '같은 항끼리 붙여 정리하면?', out: 'a + 5', code: 'like-term',
        terms: ['4a', '−2', '−3a', '7'], pairs: [['4a', '−3a', 'a'], ['−2', '7', '5']] },
      { k: 'merge', ex: '5y + 2 − y − 6', ask: '같은 항끼리 붙여 정리하면?', out: '4y − 4', code: 'like-term',
        terms: ['5y', '2', '−y', '−6'], pairs: [['5y', '−y', '4y'], ['2', '−6', '−4']] },
      { k: 'merge', ex: 'x + x + x', ask: '같은 항끼리 붙여 정리하면?', out: '3x', code: 'pow-confuse',
        terms: ['x', 'x', 'x'], pairs: [['x', 'x', '2x'], ['2x', 'x', '3x']] },
      { k: 'merge', ex: '−3x + 4 + 6x − 1', ask: '같은 항끼리 붙여 정리하면?', out: '3x + 3', code: 'like-term',
        terms: ['−3x', '4', '6x', '−1'], pairs: [['−3x', '6x', '3x'], ['4', '−1', '3']] },
      { k: 'merge', ex: '3x − 5x + 2', ask: '같은 항끼리 붙여 정리하면?', out: '−2x + 2', code: 'like-term',
        terms: ['3x', '−5x', '2'], pairs: [['3x', '−5x', '−2x']] },
      { k: 'merge', ex: '7 − 2x − 7 + 2x', ask: '같은 항끼리 붙여 정리하면?', out: '0', code: 'like-term',
        terms: ['7', '−2x', '−7', '2x'], pairs: [['7', '−7', '0'], ['−2x', '2x', '0']] },
      { k: 'merge', ex: '2(x + 3)', ask: '괄호를 풀면?', out: '2x + 6', code: 'dist-miss',
        terms: ['2', '(x+3)'], pairs: [['2', '(x+3)', ['2x', '6']]] },
      { k: 'merge', ex: '3(x − 2) + 4', ask: '괄호를 풀어 정리하면?', out: '3x − 2', code: 'dist-miss',
        terms: ['3', '(x−2)', '4'], pairs: [['3', '(x−2)', ['3x', '−6']], ['−6', '4', '−2']] },
      { k: 'merge', ex: '−(x − 4)', ask: '괄호를 풀면?', out: '−x + 4', code: 'minus-paren',
        terms: ['−', '(x−4)'], pairs: [['−', '(x−4)', ['−x', '4']]] },
      { k: 'merge', ex: '5 − 2(x − 1)', ask: '괄호를 풀어 정리하면?', out: '−2x + 7', code: 'dist-miss',
        terms: ['5', '−2', '(x−1)'], pairs: [['−2', '(x−1)', ['−2x', '2']], ['5', '2', '7']] },
      { k: 'merge', ex: '2(3x − 1) − 4x', ask: '괄호를 풀어 정리하면?', out: '2x − 2', code: 'dist-miss',
        terms: ['2', '(3x−1)', '−4x'], pairs: [['2', '(3x−1)', ['6x', '−2']], ['6x', '−4x', '2x']] },
      { k: 'merge', ex: '4x − 3 − 2(x + 1)', ask: '괄호를 풀어 정리하면?', out: '2x − 5', code: 'dist-miss',
        terms: ['4x', '−3', '−2', '(x+1)'], pairs: [['−2', '(x+1)', ['−2x', '−2']], ['4x', '−2x', '2x'], ['−3', '−2', '−5']] },
      { k: 'merge', ex: 'x/2 + x/2', ask: '같은 항끼리 붙이면?', out: 'x', code: 'like-term',
        terms: ['x/2', 'x/2'], pairs: [['x/2', 'x/2', 'x']] }
    ]
  };

  /* ============================================================ 스테이지 4 */
  var S4 = {
    badge: '④', name: '등식의 성질 · 이항', short: '등식의 성질',
    concept: '양변에 같은 것을 하면 저울은 계속 수평이다.',
    text: '저울이 수평이면 등식이에요. <b>양쪽 접시에 똑같이</b> 더하고, 빼고, 곱하고, 나누면 수평은 그대로. x만 남도록 <b>붙은 수를 먼저 없애고</b>, 그다음 계수로 나눠요.',
    tip: '<b>2x + 3 = 11</b> → 양변 <b>−3</b> → 2x = 8 → 양변 <b>÷2</b> → x = 4.',
    rounds: [
      { k: 'scale', ex: 'x + 3 = 8', ask: '양변에 같은 연산을 해서 x를 구해요', l: 'x + 3', r: '8', out: 'x = 5', code: 'sign-flip',
        steps: [{ op: '−3', l: 'x', r: '5' }], chips: ['−3', '+3', '×3', '÷3'] },
      { k: 'scale', ex: '2x = 10', ask: '양변에 같은 연산을 해서 x를 구해요', l: '2x', r: '10', out: 'x = 5', code: 'wrong-inverse',
        steps: [{ op: '÷2', l: 'x', r: '5' }], chips: ['÷2', '×2', '−2', '+2'] },
      { k: 'scale', ex: '2x + 3 = 11', ask: '두 번의 연산으로 x를 구해요', l: '2x + 3', r: '11', out: 'x = 4', code: 'sign-flip',
        steps: [{ op: '−3', l: '2x', r: '8' }, { op: '÷2', l: 'x', r: '4' }], paths: [[{op:'−3',l:'2x',r:'8'},{op:'÷2',l:'x',r:'4'}],[{op:'÷2',l:'x + 3/2',r:'11/2'},{op:'−3/2',l:'x',r:'4'}]], chips: ['−3', '+3', '÷2', '×2'] },
      { k: 'scale', ex: '3x − 4 = 8', ask: '두 번의 연산으로 x를 구해요', l: '3x − 4', r: '8', out: 'x = 4', code: 'sign-flip',
        steps: [{ op: '+4', l: '3x', r: '12' }, { op: '÷3', l: 'x', r: '4' }], paths: [[{op:'+4',l:'3x',r:'12'},{op:'÷3',l:'x',r:'4'}],[{op:'÷3',l:'x − 4/3',r:'8/3'},{op:'+4/3',l:'x',r:'4'}]], chips: ['+4', '−4', '÷3', '×3'] },
      { k: 'scale', ex: 'x − 5 = −2', ask: '양변에 같은 연산을 해서 x를 구해요', l: 'x − 5', r: '−2', out: 'x = 3', code: 'sign-flip',
        steps: [{ op: '+5', l: 'x', r: '3' }], chips: ['+5', '−5', '×5', '÷5'] },
      { k: 'scale', ex: '5x = −15', ask: '양변에 같은 연산을 해서 x를 구해요', l: '5x', r: '−15', out: 'x = −3', code: 'wrong-inverse',
        steps: [{ op: '÷5', l: 'x', r: '−3' }], chips: ['÷5', '×5', '+5', '−5'] },
      { k: 'scale', ex: '−2x = 8', ask: '양변에 같은 연산을 해서 x를 구해요', l: '−2x', r: '8', out: 'x = −4', code: 'wrong-inverse',
        steps: [{ op: '÷(−2)', l: 'x', r: '−4' }], chips: ['÷(−2)', '÷2', '×(−2)', '+2'] },
      { k: 'scale', ex: 'x/2 = 3', ask: '양변에 같은 연산을 해서 x를 구해요', l: 'x/2', r: '3', out: 'x = 6', code: 'wrong-inverse',
        steps: [{ op: '×2', l: 'x', r: '6' }], chips: ['×2', '÷2', '+2', '−2'] },
      { k: 'scale', ex: 'x/3 + 1 = 3', ask: '두 번의 연산으로 x를 구해요', l: 'x/3 + 1', r: '3', out: 'x = 6', code: 'sign-flip',
        steps: [{ op: '−1', l: 'x/3', r: '2' }, { op: '×3', l: 'x', r: '6' }], paths: [[{op:'−1',l:'x/3',r:'2'},{op:'×3',l:'x',r:'6'}],[{op:'×3',l:'x + 3',r:'9'},{op:'−3',l:'x',r:'6'}]], chips: ['−1', '+1', '×3', '÷3'] },
      { k: 'scale', ex: '4x + 1 = x + 10', ask: '양변에 x가 있어요. 세 번의 연산!', l: '4x + 1', r: 'x + 10', out: 'x = 3', code: 'wrong-op',
        steps: [{ op: '−x', l: '3x + 1', r: '10' }, { op: '−1', l: '3x', r: '9' }, { op: '÷3', l: 'x', r: '3' }],
        paths: [[{ op: '−x', l: '3x + 1', r: '10' }, { op: '−1', l: '3x', r: '9' }, { op: '÷3', l: 'x', r: '3' }], [{ op: '−1', l: '4x', r: 'x + 9' }, { op: '−x', l: '3x', r: '9' }, { op: '÷3', l: 'x', r: '3' }]],
        chips: ['−x', '+x', '−1', '÷3'] },
      { k: 'scale', ex: '3(x − 1) = 9', ask: '먼저 3으로 나누면 빨라요', l: '3(x − 1)', r: '9', out: 'x = 4', code: 'wrong-inverse',
        steps: [{ op: '÷3', l: 'x − 1', r: '3' }, { op: '+1', l: 'x', r: '4' }], chips: ['÷3', '×3', '−1', '+1'] },
      { k: 'scale', ex: '2x + 7 = 3', ask: '두 번의 연산으로 x를 구해요', l: '2x + 7', r: '3', out: 'x = −2', code: 'sign-flip',
        steps: [{ op: '−7', l: '2x', r: '−4' }, { op: '÷2', l: 'x', r: '−2' }], paths: [[{op:'−7',l:'2x',r:'−4'},{op:'÷2',l:'x',r:'−2'}],[{op:'÷2',l:'x + 7/2',r:'3/2'},{op:'−7/2',l:'x',r:'−2'}]], chips: ['−7', '+7', '÷2', '×2'] }
    ]
  };

  /* ============================================================ 스테이지 5 */
  var S5 = {
    badge: '⑤', name: '일차방정식 · 활용 (보스)', short: '일차방정식',
    concept: '문장을 식으로 세우고, 등식의 성질로 x를 꺼낸다.',
    text: '거대한 <b>믹서 골렘</b>이 공방의 오븐을 차지했어요. 문장을 식으로 세우고(벨트에서 고르기), 저울로 x를 풀어 <b>한 접시씩</b> 먹여서 밀어내세요.',
    tip: '"빼면"은 <b>−</b>, "나누면"은 <b>÷</b>. 세운 식은 저울에서 그대로 풀려요.',
    boss: true,
    rounds: [
      { k: 'pick', ex: '어떤 수 x의 2배에서 3을 빼면 11이다.', ask: '식으로 세우면?', out: '2x − 3 = 11', code: 'story-order', wide: 1,
        opts: [{ t: '2x − 3 = 11', ok: 1 }, { t: '2x + 3 = 11', c: 'story-sign' }, { t: '2(x − 3) = 11', c: 'story-order' }, { t: '3 − 2x = 11', c: 'story-order' }] },
      { k: 'scale', ex: '2x − 3 = 11', ask: '세운 식을 저울에서 풀어요', l: '2x − 3', r: '11', out: 'x = 7', code: 'sign-flip',
        steps: [{ op: '+3', l: '2x', r: '14' }, { op: '÷2', l: 'x', r: '7' }], paths: [[{op:'+3',l:'2x',r:'14'},{op:'÷2',l:'x',r:'7'}],[{op:'÷2',l:'x − 3/2',r:'11/2'},{op:'+3/2',l:'x',r:'7'}]], chips: ['+3', '−3', '÷2', '×2'] },
      { k: 'pick', ex: '한 변이 x인 정사각형의 둘레는 20이다.', ask: '식으로 세우면?', out: '4x = 20', code: 'story-order', wide: 1,
        opts: [{ t: '4x = 20', ok: 1 }, { t: 'x² = 20', c: 'pow-confuse' }, { t: 'x + 4 = 20', c: 'story-order' }, { t: '2x = 20', c: 'story-order' }] },
      { k: 'scale', ex: '4x = 20', ask: '식을 풀어 x를 구해요', l: '4x', r: '20', out: 'x = 5', code: 'wrong-inverse',
        steps: [{ op: '÷4', l: 'x', r: '5' }], chips: ['÷4', '×4', '−4', '+4'] },
      { k: 'pick', ex: '지우개 x자루를 3명이 똑같이 나누면 한 명이 4자루다.', ask: '식으로 세우면?', out: 'x/3 = 4', code: 'div-order', wide: 1,
        opts: [{ t: 'x/3 = 4', ok: 1 }, { t: '3x = 4', c: 'div-order' }, { t: 'x/4 = 3', c: 'div-order' }, { t: 'x − 3 = 4', c: 'story-sign' }] },
      { k: 'scale', ex: 'x/3 = 4', ask: '식을 풀어 x를 구해요', l: 'x/3', r: '4', out: 'x = 12', code: 'wrong-inverse',
        steps: [{ op: '×3', l: 'x', r: '12' }], chips: ['×3', '÷3', '+3', '−3'] },
      { k: 'pick', ex: '어떤 수 x에서 5를 빼면 −2이다.', ask: '식으로 세우면?', out: 'x − 5 = −2', code: 'story-sign', wide: 1,
        opts: [{ t: 'x − 5 = −2', ok: 1 }, { t: 'x + 5 = −2', c: 'story-sign' }, { t: '−5x = −2', c: 'story-order' }, { t: '5 − x = −2', c: 'story-order' }] },
      { k: 'scale', ex: 'x − 5 = −2', ask: '식을 풀어 x를 구해요', l: 'x − 5', r: '−2', out: 'x = 3', code: 'sign-flip',
        steps: [{ op: '+5', l: 'x', r: '3' }], chips: ['+5', '−5', '×5', '÷5'] },
      { k: 'scale', ex: '5x − 2 = 3x + 6', ask: '양변에 x가 있어요. 세 번의 연산!', l: '5x − 2', r: '3x + 6', out: 'x = 4', code: 'wrong-op',
        steps: [{ op: '−3x', l: '2x − 2', r: '6' }, { op: '+2', l: '2x', r: '8' }, { op: '÷2', l: 'x', r: '4' }],
        paths: [[{ op: '−3x', l: '2x − 2', r: '6' }, { op: '+2', l: '2x', r: '8' }, { op: '÷2', l: 'x', r: '4' }], [{ op: '+2', l: '5x', r: '3x + 8' }, { op: '−3x', l: '2x', r: '8' }, { op: '÷2', l: 'x', r: '4' }]],
        chips: ['−3x', '+3x', '+2', '÷2'] },
      { k: 'pick', ex: '연속한 두 자연수가 있고, 작은 수가 x다. 두 수의 합은 27.', ask: '식으로 세우면?', out: '2x + 1 = 27', code: 'story-order', wide: 1,
        opts: [{ t: '2x + 1 = 27', ok: 1 }, { t: 'x + 1 = 27', c: 'story-order' }, { t: '2x = 27', c: 'story-order' }, { t: 'x + 2 = 27', c: 'story-order' }] },
      { k: 'scale', ex: '2x + 1 = 27', ask: '식을 풀어 x를 구해요', l: '2x + 1', r: '27', out: 'x = 13', code: 'sign-flip',
        steps: [{ op: '−1', l: '2x', r: '26' }, { op: '÷2', l: 'x', r: '13' }], paths: [[{op:'−1',l:'2x',r:'26'},{op:'÷2',l:'x',r:'13'}],[{op:'÷2',l:'x + 1/2',r:'27/2'},{op:'−1/2',l:'x',r:'13'}]], chips: ['−1', '+1', '÷2', '×2'] },
      { k: 'scale', ex: '6 − x = 2', ask: '−x를 +x로 뒤집어야 해요', l: '6 − x', r: '2', out: 'x = 4', code: 'sign-flip',
        steps: [{ op: '−6', l: '−x', r: '−4' }, { op: '×(−1)', l: 'x', r: '4' }], chips: ['−6', '+6', '×(−1)', '+1'] }
    ]
  };

  /* ====================================================== 1단계(쉬움) 전용 문항
     2단계(도전)는 위 STAGES 그대로이고, 1단계는 아래 EASY_ROUNDS로 주문만 갈아 끼운다.
     구성 규칙
       · 한 주문에 개념 하나만 묻는다(문자 곱셈 기호 생략 / 한 자리 대입 / 한 종류 동류항 /
         괄호 풀기 / 한세 단계 등식).
       · 수치를 암산으로 끝나게 — 한 자리 정수 대입, 계수 합이 한 자리, 분수·소수·이중 부호 없음.
       · 주문 수는 스테이지마다 2단계와 같다(12·13·14·12·12) — 보스 체력·진행 점·리포트 분모가
         난이도에 따라 달라지지 않는다.
       · 오답 보기(code)는 그대로 2단계와 같은 오개념 사전을 쓰되, 실제로 그 오답을 고르는
         이유가 맞는 코드만 단다(수 이어 붙이기는 'concat', 문자 순서는 'alpha-order').
     ========================================================================== */
  var EASY_ROUNDS = [
    /* ---- ① 기호 생략 · 식 세우기 (pick) ---- */
    [
      { k: 'pick', ex: '3 × a', ask: '곱셈 기호를 생략하면?', out: '3a', code: 'coef-order',
        opts: [{ t: '3a', ok: 1 }, { t: 'a3', c: 'coef-order' }, { t: '3 · a', c: 'sym-keep' }, { t: '3 + a', c: 'add-confuse' }] },
      { k: 'pick', ex: 'a × b', ask: '곱셈 기호를 생략하면?', out: 'ab', code: 'sym-keep',
        opts: [{ t: 'ab', ok: 1 }, { t: 'a + b', c: 'add-confuse' }, { t: 'a · b', c: 'sym-keep' }, { t: '2ab', c: 'extra-coef' }] },
      { k: 'pick', ex: 'x × 5', ask: '곱셈 기호를 생략하면?', out: '5x', code: 'coef-order',
        opts: [{ t: '5x', ok: 1 }, { t: 'x5', c: 'coef-order' }, { t: '5 + x', c: 'add-confuse' }, { t: '5 · x', c: 'sym-keep' }] },
      { k: 'pick', ex: '1 × x', ask: '곱셈 기호를 생략하면?', out: 'x', code: 'one-omit',
        opts: [{ t: 'x', ok: 1 }, { t: '1x', c: 'one-omit' }, { t: 'x²', c: 'pow-confuse' }, { t: '1 + x', c: 'add-confuse' }] },
      { k: 'pick', ex: 'a ÷ 2', ask: '나눗셈을 분수로 쓰면?', out: 'a/2', code: 'div-order',
        opts: [{ t: 'a/2', ok: 1 }, { t: '2/a', c: 'div-order' }, { t: 'a × 2', c: 'op-swap' }, { t: 'a − 2', c: 'op-swap' }] },
      { k: 'pick', ex: '2 × a', ask: '곱셈 기호를 생략하면?', out: '2a', code: 'coef-order',
        opts: [{ t: '2a', ok: 1 }, { t: 'a2', c: 'coef-order' }, { t: '2 + a', c: 'add-confuse' }, { t: 'a/2', c: 'op-swap' }] },
      { k: 'pick', ex: 'x × x', ask: '곱셈 기호를 생략하면?', out: 'x²', code: 'pow-confuse',
        opts: [{ t: 'x²', ok: 1 }, { t: '2x', c: 'pow-confuse' }, { t: 'x + x', c: 'pow-confuse' }, { t: '2x²', c: 'pow-confuse' }] },
      { k: 'pick', ex: 'a × 4', ask: '곱셈 기호를 생략하면?', out: '4a', code: 'coef-order',
        opts: [{ t: '4a', ok: 1 }, { t: 'a4', c: 'coef-order' }, { t: '4 + a', c: 'add-confuse' }, { t: '4 · a', c: 'sym-keep' }] },
      { k: 'pick', ex: 'b × a', ask: '곱셈 기호를 생략해 알파벳 순서로 쓰면?', out: 'ab', code: 'alpha-order',
        opts: [{ t: 'ab', ok: 1 }, { t: 'ba', c: 'alpha-order' }, { t: 'a + b', c: 'add-confuse' }, { t: '2ab', c: 'extra-coef' }] },
      { k: 'pick', ex: '2 × a × b', ask: '곱셈 기호를 생략하면?', out: '2ab', code: 'coef-order',
        opts: [{ t: '2ab', ok: 1 }, { t: 'ab2', c: 'coef-order' }, { t: '2a + b', c: 'add-confuse' }, { t: '2(a+b)', c: 'paren-miss' }] },
      { k: 'pick', ex: 'x ÷ 3', ask: '나눗셈을 분수로 쓰면?', out: 'x/3', code: 'div-order',
        opts: [{ t: 'x/3', ok: 1 }, { t: '3/x', c: 'div-order' }, { t: 'x × 3', c: 'op-swap' }, { t: 'x − 3', c: 'op-swap' }] },
      { k: 'pick', ex: '3 × x × y', ask: '곱셈 기호를 생략하면?', out: '3xy', code: 'coef-order',
        opts: [{ t: '3xy', ok: 1 }, { t: 'xy3', c: 'coef-order' }, { t: '3x + y', c: 'add-confuse' }, { t: '3(x+y)', c: 'paren-miss' }] }
    ],

    /* ---- ② 식의 값 · 대입 (pick) — 한 자리 정수 대입만 ---- */
    [
      { k: 'pick', ex: '2x', ask: 'x = 3 일 때의 값은?', out: '6', code: 'coef-drop',
        opts: [{ t: '6', ok: 1 }, { t: '5', c: 'coef-drop' }, { t: '23', c: 'concat' }, { t: '9', c: 'pow-confuse' }] },
      { k: 'pick', ex: '3x + 1', ask: 'x = 2 일 때의 값은?', out: '7', code: 'coef-drop',
        opts: [{ t: '7', ok: 1 }, { t: '6', c: 'op-drop' }, { t: '5', c: 'coef-drop' }, { t: '31', c: 'concat' }] },
      { k: 'pick', ex: 'x + 5', ask: 'x = 4 일 때의 값은?', out: '9', code: 'op-drop',
        opts: [{ t: '9', ok: 1 }, { t: '20', c: 'op-mul' }, { t: '45', c: 'concat' }, { t: '4', c: 'op-drop' }] },
      { k: 'pick', ex: '4x', ask: 'x = 2 일 때의 값은?', out: '8', code: 'coef-drop',
        opts: [{ t: '8', ok: 1 }, { t: '6', c: 'coef-drop' }, { t: '42', c: 'concat' }, { t: '24', c: 'concat' }] },
      { k: 'pick', ex: 'x − 2', ask: 'x = 6 일 때의 값은?', out: '4', code: 'op-drop',
        opts: [{ t: '4', ok: 1 }, { t: '8', c: 'sub-add' }, { t: '12', c: 'op-mul' }, { t: '62', c: 'concat' }] },
      { k: 'pick', ex: '5x', ask: 'x = 3 일 때의 값은?', out: '15', code: 'coef-drop',
        opts: [{ t: '15', ok: 1 }, { t: '8', c: 'coef-drop' }, { t: '53', c: 'concat' }, { t: '3', c: 'coef-drop' }] },
      { k: 'pick', ex: 'x + x', ask: 'x = 3 일 때의 값은?', out: '6', code: 'pow-confuse',
        opts: [{ t: '6', ok: 1 }, { t: '9', c: 'pow-confuse' }, { t: '33', c: 'concat' }, { t: '3', c: 'op-drop' }] },
      { k: 'pick', ex: 'x²', ask: 'x = 3 일 때의 값은?', out: '9', code: 'pow-confuse',
        opts: [{ t: '9', ok: 1 }, { t: '6', c: 'pow-confuse' }, { t: '33', c: 'concat' }, { t: '3', c: 'pow-omit' }] },
      { k: 'pick', ex: 'x/2', ask: 'x = 8 일 때의 값은?', out: '4', code: 'div-order',
        opts: [{ t: '4', ok: 1 }, { t: '16', c: 'mul-div' }, { t: '82', c: 'concat' }, { t: '6', c: 'op-swap' }] },
      { k: 'pick', ex: '2x + 3', ask: 'x = 4 일 때의 값은?', out: '11', code: 'coef-drop',
        opts: [{ t: '11', ok: 1 }, { t: '9', c: 'coef-drop' }, { t: '24', c: 'concat' }, { t: '7', c: 'coef-drop' }] },
      { k: 'pick', ex: '10 − x', ask: 'x = 4 일 때의 값은?', out: '6', code: 'op-drop',
        opts: [{ t: '6', ok: 1 }, { t: '14', c: 'sub-add' }, { t: '40', c: 'op-mul' }, { t: '104', c: 'concat' }] },
      { k: 'pick', ex: 'x² + 1', ask: 'x = 2 일 때의 값은?', out: '5', code: 'pow-confuse',
        opts: [{ t: '5', ok: 1 }, { t: '9', c: 'pow-confuse' }, { t: '3', c: 'pow-omit' }, { t: '21', c: 'concat' }] },
      { k: 'pick', ex: 'a + a + a', ask: 'a = 2 일 때의 값은?', out: '6', code: 'pow-confuse',
        opts: [{ t: '6', ok: 1 }, { t: '8', c: 'pow-count' }, { t: '222', c: 'concat' }, { t: '3', c: 'op-drop' }] }
    ],

    /* ---- ③ 동류항 · 일차식의 덧셈과 뺄셈 (merge) ---- */
    [
      { k: 'merge', ex: '2a + 5a', ask: '같은 항끼리 붙이면?', out: '7a', code: 'like-term',
        terms: ['2a', '5a'], pairs: [['2a', '5a', '7a']] },
      { k: 'merge', ex: '3x + 2x', ask: '같은 항끼리 붙이면?', out: '5x', code: 'like-term',
        terms: ['3x', '2x'], pairs: [['3x', '2x', '5x']] },
      { k: 'merge', ex: '7b − 2b', ask: '같은 항끼리 붙이면?', out: '5b', code: 'like-term',
        terms: ['7b', '−2b'], pairs: [['7b', '−2b', '5b']] },
      { k: 'merge', ex: 'x + x', ask: '같은 항끼리 붙이면?', out: '2x', code: 'pow-confuse',
        terms: ['x', 'x'], pairs: [['x', 'x', '2x']] },
      { k: 'merge', ex: 'a + 2a', ask: '같은 항끼리 붙이면?', out: '3a', code: 'like-term',
        terms: ['a', '2a'], pairs: [['a', '2a', '3a']] },
      { k: 'merge', ex: '9m − 4m', ask: '같은 항끼리 붙이면?', out: '5m', code: 'like-term',
        terms: ['9m', '−4m'], pairs: [['9m', '−4m', '5m']] },
      { k: 'merge', ex: '5a − 3a + 4', ask: '문자항끼리 붙여 정리하면?', out: '2a + 4', code: 'like-term',
        terms: ['5a', '−3a', '4'], pairs: [['5a', '−3a', '2a']] },
      { k: 'merge', ex: '4x + 3 − x', ask: '문자항끼리 붙여 정리하면?', out: '3x + 3', code: 'like-term',
        terms: ['4x', '3', '−x'], pairs: [['4x', '−x', '3x']] },
      { k: 'merge', ex: '6y + 2 − 2y', ask: '문자항끼리 붙여 정리하면?', out: '4y + 2', code: 'like-term',
        terms: ['6y', '2', '−2y'], pairs: [['6y', '−2y', '4y']] },
      { k: 'merge', ex: '2(x + 3)', ask: '괄호를 풀면?', out: '2x + 6', code: 'dist-miss',
        terms: ['2', '(x+3)'], pairs: [['2', '(x+3)', ['2x', '6']]] },
      { k: 'merge', ex: '3(x + 2)', ask: '괄호를 풀면?', out: '3x + 6', code: 'dist-miss',
        terms: ['3', '(x+2)'], pairs: [['3', '(x+2)', ['3x', '6']]] },
      { k: 'merge', ex: '4(x + 1)', ask: '괄호를 풀면?', out: '4x + 4', code: 'dist-miss',
        terms: ['4', '(x+1)'], pairs: [['4', '(x+1)', ['4x', '4']]] },
      { k: 'merge', ex: '2(x − 1)', ask: '괄호를 풀면?', out: '2x − 2', code: 'dist-miss',
        terms: ['2', '(x−1)'], pairs: [['2', '(x−1)', ['2x', '−2']]] },
      { k: 'merge', ex: '3(x + 1) + 2', ask: '괄호를 풀어 정리하면?', out: '3x + 5', code: 'dist-miss',
        terms: ['3', '(x+1)', '2'], pairs: [['3', '(x+1)', ['3x', '3']], ['3', '2', '5']] }
    ],

    /* ---- ④ 등식의 성질 · 이항 (scale) — 한 단계 등식 위주 ---- */
    [
      { k: 'scale', ex: 'x + 2 = 7', ask: '양변에 같은 연산을 해서 x를 구해요', l: 'x + 2', r: '7', out: 'x = 5', code: 'sign-flip',
        steps: [{ op: '−2', l: 'x', r: '5' }], chips: ['−2', '+2', '×2', '÷2'] },
      { k: 'scale', ex: 'x − 3 = 4', ask: '양변에 같은 연산을 해서 x를 구해요', l: 'x − 3', r: '4', out: 'x = 7', code: 'sign-flip',
        steps: [{ op: '+3', l: 'x', r: '7' }], chips: ['+3', '−3', '×3', '÷3'] },
      { k: 'scale', ex: '2x = 8', ask: '양변에 같은 연산을 해서 x를 구해요', l: '2x', r: '8', out: 'x = 4', code: 'wrong-inverse',
        steps: [{ op: '÷2', l: 'x', r: '4' }], chips: ['÷2', '×2', '−2', '+2'] },
      { k: 'scale', ex: '3x = 12', ask: '양변에 같은 연산을 해서 x를 구해요', l: '3x', r: '12', out: 'x = 4', code: 'wrong-inverse',
        steps: [{ op: '÷3', l: 'x', r: '4' }], chips: ['÷3', '×3', '+3', '−3'] },
      { k: 'scale', ex: 'x/2 = 5', ask: '양변에 같은 연산을 해서 x를 구해요', l: 'x/2', r: '5', out: 'x = 10', code: 'wrong-inverse',
        steps: [{ op: '×2', l: 'x', r: '10' }], chips: ['×2', '÷2', '+2', '−2'] },
      { k: 'scale', ex: 'x + 6 = 10', ask: '양변에 같은 연산을 해서 x를 구해요', l: 'x + 6', r: '10', out: 'x = 4', code: 'sign-flip',
        steps: [{ op: '−6', l: 'x', r: '4' }], chips: ['−6', '+6', '×6', '÷6'] },
      { k: 'scale', ex: 'x − 1 = 8', ask: '양변에 같은 연산을 해서 x를 구해요', l: 'x − 1', r: '8', out: 'x = 9', code: 'sign-flip',
        steps: [{ op: '+1', l: 'x', r: '9' }], chips: ['+1', '−1', '×1', '÷1'] },
      { k: 'scale', ex: '4x = 20', ask: '양변에 같은 연산을 해서 x를 구해요', l: '4x', r: '20', out: 'x = 5', code: 'wrong-inverse',
        steps: [{ op: '÷4', l: 'x', r: '5' }], chips: ['÷4', '×4', '−4', '+4'] },
      { k: 'scale', ex: '5x = 15', ask: '양변에 같은 연산을 해서 x를 구해요', l: '5x', r: '15', out: 'x = 3', code: 'wrong-inverse',
        steps: [{ op: '÷5', l: 'x', r: '3' }], chips: ['÷5', '×5', '+5', '−5'] },
      { k: 'scale', ex: 'x/3 = 4', ask: '양변에 같은 연산을 해서 x를 구해요', l: 'x/3', r: '4', out: 'x = 12', code: 'wrong-inverse',
        steps: [{ op: '×3', l: 'x', r: '12' }], chips: ['×3', '÷3', '+3', '−3'] },
      { k: 'scale', ex: '2x + 1 = 9', ask: '두 번의 연산으로 x를 구해요', l: '2x + 1', r: '9', out: 'x = 4', code: 'sign-flip',
        steps: [{ op: '−1', l: '2x', r: '8' }, { op: '÷2', l: 'x', r: '4' }], chips: ['−1', '+1', '÷2', '×2'] },
      { k: 'scale', ex: '3x − 2 = 7', ask: '두 번의 연산으로 x를 구해요', l: '3x − 2', r: '7', out: 'x = 3', code: 'sign-flip',
        steps: [{ op: '+2', l: '3x', r: '9' }, { op: '÷3', l: 'x', r: '3' }], chips: ['+2', '−2', '÷3', '×3'] }
    ],

    /* ---- ⑤ 일차방정식 · 활용 보스 — 문장 한 번, 저울 한 번씩 ---- */
    [
      { k: 'pick', ex: '어떤 수 x의 2배는 10이다.', ask: '식으로 세우면?', out: '2x = 10', code: 'story-order', wide: 1,
        opts: [{ t: '2x = 10', ok: 1 }, { t: 'x + 2 = 10', c: 'story-sign' }, { t: 'x/2 = 10', c: 'story-order' }, { t: '10x = 2', c: 'story-order' }] },
      { k: 'scale', ex: '2x = 10', ask: '식을 풀어 x를 구해요', l: '2x', r: '10', out: 'x = 5', code: 'wrong-inverse',
        steps: [{ op: '÷2', l: 'x', r: '5' }], chips: ['÷2', '×2', '−2', '+2'] },
      { k: 'pick', ex: '한 변이 x인 정사각형의 둘레는 8이다.', ask: '식으로 세우면?', out: '4x = 8', code: 'story-order', wide: 1,
        opts: [{ t: '4x = 8', ok: 1 }, { t: 'x + 4 = 8', c: 'story-order' }, { t: 'x² = 8', c: 'pow-confuse' }, { t: '2x = 8', c: 'story-order' }] },
      { k: 'scale', ex: '4x = 8', ask: '식을 풀어 x를 구해요', l: '4x', r: '8', out: 'x = 2', code: 'wrong-inverse',
        steps: [{ op: '÷4', l: 'x', r: '2' }], chips: ['÷4', '×4', '−4', '+4'] },
      { k: 'pick', ex: '어떤 수 x보다 3만큼 큰 수는 7이다.', ask: '식으로 세우면?', out: 'x + 3 = 7', code: 'story-sign', wide: 1,
        opts: [{ t: 'x + 3 = 7', ok: 1 }, { t: 'x − 3 = 7', c: 'story-sign' }, { t: '3x = 7', c: 'story-order' }, { t: '7x = 3', c: 'story-order' }] },
      { k: 'scale', ex: 'x + 3 = 7', ask: '식을 풀어 x를 구해요', l: 'x + 3', r: '7', out: 'x = 4', code: 'sign-flip',
        steps: [{ op: '−3', l: 'x', r: '4' }], chips: ['−3', '+3', '×3', '÷3'] },
      { k: 'pick', ex: '지우개 x자루를 3명이 똑같이 나누면 한 명이 2자루다.', ask: '식으로 세우면?', out: 'x/3 = 2', code: 'div-order', wide: 1,
        opts: [{ t: 'x/3 = 2', ok: 1 }, { t: '3x = 2', c: 'div-order' }, { t: 'x/2 = 3', c: 'div-order' }, { t: 'x − 3 = 2', c: 'story-sign' }] },
      { k: 'scale', ex: 'x/3 = 2', ask: '식을 풀어 x를 구해요', l: 'x/3', r: '2', out: 'x = 6', code: 'wrong-inverse',
        steps: [{ op: '×3', l: 'x', r: '6' }], chips: ['×3', '÷3', '+3', '−3'] },
      { k: 'pick', ex: '어떤 수 x의 3배에서 2를 빼면 7이다.', ask: '식으로 세우면?', out: '3x − 2 = 7', code: 'story-order', wide: 1,
        opts: [{ t: '3x − 2 = 7', ok: 1 }, { t: '3x + 2 = 7', c: 'story-sign' }, { t: '2x − 3 = 7', c: 'story-order' }, { t: '3(x − 2) = 7', c: 'story-order' }] },
      { k: 'scale', ex: '3x − 2 = 7', ask: '두 번의 연산으로 x를 구해요', l: '3x − 2', r: '7', out: 'x = 3', code: 'sign-flip',
        steps: [{ op: '+2', l: '3x', r: '9' }, { op: '÷3', l: 'x', r: '3' }], chips: ['+2', '−2', '÷3', '×3'] },
      { k: 'pick', ex: '어떤 수 x에서 4를 빼면 1이다.', ask: '식으로 세우면?', out: 'x − 4 = 1', code: 'story-sign', wide: 1,
        opts: [{ t: 'x − 4 = 1', ok: 1 }, { t: 'x + 4 = 1', c: 'story-sign' }, { t: '4x = 1', c: 'story-order' }, { t: '4 − x = 1', c: 'story-order' }] },
      { k: 'scale', ex: 'x − 4 = 1', ask: '식을 풀어 x를 구해요', l: 'x − 4', r: '1', out: 'x = 5', code: 'sign-flip',
        steps: [{ op: '+4', l: 'x', r: '5' }], chips: ['+4', '−4', '×4', '÷4'] }
    ]
  ];

  /* ------------------------------------------------------------- 게임 메타 */
  var STAGES = [S1, S2, S3, S4, S5];

  /* 1단계(쉬움) 스테이지 — 개념·안내 문구는 그대로 두고 rounds만 쉬운 주문으로 바꾼다 */
  function easyStage(st, i) {
    var out = {};
    Object.keys(st).forEach(function (k) { out[k] = st[k]; });
    out.rounds = EASY_ROUNDS[i] || st.rounds;
    out.easyOf = i + 1;
    return out;
  }
  var STAGES_EASY = STAGES.map(easyStage);
  function stagesFor(lv) { return lv === 1 ? STAGES_EASY : STAGES; }
  function levelInfo(lv) {
    return lv === 1
      ? { id: 1, name: '1단계', tag: '쉬움', note: '벨트 천천히 · 한 개념만 묻는 쉬운 주문 · 제한 시간 +40%' }
      : { id: 2, name: '2단계', tag: '도전', note: '원래 속도 · 기존 문항과 제한 시간 그대로' };
  }

  var DATA = {
    unit: 3,
    gameId: 'expr-workshop',
    title: '수식 레시피 · 컨베이어 공방',
    subtitle: '문자와 식',
    unitLabel: '3단원 · 문자와 식',
    stages: STAGES,
    stagesEasy: STAGES_EASY,
    stagesFor: stagesFor,
    levelInfo: levelInfo,
    codes: CODES,
    /* 끌어 붙일 때 튕기는 조합의 설명 — 오개념 코드 자동 판정용 */
    families: {
      x: /^[0-9]*[a-z]$|^[a-z]$|^−?[0-9]*[a-z]$/,     // 2x, −x, a
      const: /^−?[0-9]+$/,                              // 3, −2
      pow: /[a-z]²/                                     // x²
    }
  };

  global.ARC3 = DATA;
})(window);
