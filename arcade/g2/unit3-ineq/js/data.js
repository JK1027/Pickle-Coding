/* ==========================================================================
   arcade/g2/unit3-ineq/js/data.js — 「부등호 게이트 러너 · 수직선 착지」
   중2 수학 Ⅲ단원 · 일차부등식
   --------------------------------------------------------------------------
   설계 원본: arcade/docs/grade2-plan.md §1장(공통 기준) · §3.3(Ⅲ단원)
   · 5스테이지 16문항, §3.3 문제표의 수치·정답·대표 오답·오개념·피드백을 그대로 쓴다.
   · 한 라운드 = 1~2개의 '스텝'. 스텝은 게이트(gate) / 부등호 레버(lever) /
     수직선 착지(land) 세 가지뿐이다.
   · 스텝 자료형
       { type:'gate', ask, opts:[{label,plain,ok,code}], note, steps }
       { type:'lever', op, sign0, sign1, rhs, note, code, steps, slow }
       { type:'land', boundary, include, dir, range:[lo,hi], note, code }
   ========================================================================== */
(function (global) {
  'use strict';

  var GAME = {
    id: 'ineq-gate',
    unit: 3,
    title: '부등호 게이트 러너 · 수직선 착지',
    subtitle: '중2 수학 3단원 · 일차부등식',
    saveKey: 'arcade.g2.3.ineq-gate.save'
  };

  /* ------------------------------------------------------------ 오개념 9종 */
  var CODES = {
    'ineq-flip-miss': {
      label: '뒤집지 않아도 될 때 뒤집음',
      note: '양수를 더하고 빼는 동안 방향은 그대로예요.',
      line: '오늘은 <b>양수를 더하고 빼는 동안 방향은 그대로</b>라는 것만 짚어 주세요.'
    },
    'div-neg-no-flip': {
      label: '음수 곱·나눗셈에서 반전 누락',
      note: '음수를 곱하거나 나누면 부등호가 뒤집혀요.',
      line: '오늘은 <b>음수로 나누면 부등호가 뒤집힌다</b>만 수직선으로 확인해 주세요.'
    },
    'move-no-inverse': {
      label: '이항하며 부호를 안 바꿈',
      note: '옮기면 부호가 바뀌어요.',
      line: '오늘은 <b>이항하면 부호가 바뀐다</b>만 한 문제로 짚어 주세요.'
    },
    'boundary-include': {
      label: '●와 ○를 바꿔 표시',
      note: '포함이면 ●, 제외면 ○예요.',
      line: '오늘은 <b>이상·이하는 ●, 초과·미만은 ○</b>만 확인해 주세요.'
    },
    'ineq-word-reverse': {
      label: '이상·이하 방향 반대',
      note: '이하는 작은 쪽, 이상은 큰 쪽이에요.',
      line: '오늘은 <b>이하는 작은 쪽</b>이라는 말의 방향만 짚어 주세요.'
    },
    'frac-div-mul': {
      label: '분수 나눗셈을 곱셈으로 착각',
      note: '2로 나눈 것을 되돌리려면 곱해요.',
      line: '오늘은 <b>나누기를 되돌리면 곱하기</b>라는 것만 확인해 주세요.'
    },
    'dist-miss': {
      label: '괄호 배분 누락',
      note: '괄호 안 모든 항에 곱해요.',
      line: '오늘은 <b>괄호 안 모든 항에 곱한다</b>만 짚어 주세요.'
    },
    'minus-paren': {
      label: '음수 괄호 부호 처리',
      note: '−2×(−3)=+6, 부호가 두 번 바뀌어요.',
      line: '오늘은 <b>−2×(−3)=+6</b>처럼 부호가 두 번 바뀐다는 것만 확인해 주세요.'
    },
    'natural-zero': {
      label: '자연수에 0을 포함',
      note: '자연수는 1부터예요.',
      line: '오늘은 <b>자연수는 1부터</b>라는 것만 짚어 주세요.'
    },
    'solution-check': {
      label: '대입 없이 해를 판정',
      note: '값을 넣어 참·거짓을 확인하면 바로 보여요.',
      line: '오늘은 <b>대입해서 확인하기</b>를 한 번 시켜 보세요.'
    },
    /* 아래 둘은 오개념이 아니라 운영 코드 — 시간 초과·경계 오지정을 따로 센다 */
    'time-out': {
      label: '시간 초과로 판단 못 함',
      note: '시간이 다 되기 전에 게이트를 골라야 해요.',
      line: '오늘은 <b>손이 늦은 학생</b>에게 게이트 판단 기준을 한 줄로 알려 주세요.'
    },
    'boundary-pos': {
      label: '경계 위치를 잘못 짚음',
      note: '부등식을 풀어 나온 경계값에 착지해야 해요.',
      line: '오늘은 <b>풀이의 마지막 수</b>가 수직선의 어디인지 짚어 주세요.'
    }
  };

  function G(ask, a) {
    /* 게이트 스텝 만들기 — opts[0]이 정답, opts[1]이 함정 */
    return {
      type: 'gate', ask: ask,
      opts: [
        { label: a.ok, plain: a.okP || stripTags(a.ok), ok: true },
        { label: a.bad, plain: a.badP || stripTags(a.bad), code: a.code }
      ],
      note: a.note, steps: a.steps || ''
    };
  }
  function L(o) {
    return {
      type: 'lever', op: o.op, sign0: o.sign0, sign1: o.sign1, rhs: o.rhs,
      note: o.note, code: o.code, steps: o.steps || '', slow: !!o.slow
    };
  }
  function LD(o) {
    return {
      type: 'land', boundary: o.boundary, include: o.include, dir: o.dir,
      range: o.range, note: o.note, code: o.code || 'boundary-include'
    };
  }
  function stripTags(s) { return String(s || '').replace(/<[^>]*>/g, ''); }

  /* -------------------------------------------------------------- 스테이지 */
  var STAGES = [
    /* ================================================================ ① */
    {
      id: 's1', badge: '①', name: '해 찾기', short: '해 찾기',
      concept: '부등식의 해는 값 하나가 아니라 <b>구간</b>입니다. x > 4는 4보다 큰 모든 수.',
      text: '하늘 다리 위에 두 개의 홀로그램 게이트가 서 있습니다. 게이트마다 다른 해가 적혀 있어요. <b>이 부등식을 참으로 만드는</b> 게이트로 달려 들어가세요.',
      tip: '게이트를 탭 · ← → 강조 후 Enter · 1 2 — 시간이 다 되면 그냥 지나가 버려요.',
      recap: '해는 값 하나가 아니라 구간. 대입해서 확인하면 방향이 보입니다.',
      minutes: '3분',
      rounds: [
        {
          q: 'x + 3 > 7',
          steps: [G('이 부등식의 해는?', {
            ok: 'x > 4', bad: 'x < 4', code: 'ineq-flip-miss',
            note: '3을 빼면 x > 4예요. 여기서 방향은 그대로입니다.',
            steps: 'x + 3 > 7  →  x > 7 − 3  →  x > 4'
          })]
        },
        {
          q: 'x − 2 ≤ 5',
          steps: [G('이 부등식의 해는?', {
            ok: 'x ≤ 7', bad: 'x ≤ 3', code: 'move-no-inverse',
            note: '−2를 옮기면 +2. 2를 더해야 해요.',
            steps: 'x − 2 ≤ 5  →  x ≤ 5 + 2  →  x ≤ 7'
          })]
        },
        {
          q: 'x = 4 는  2x − 1 < 8 의 해인가?',
          steps: [G('대입해서 확인!', {
            ok: '참 — 7 < 8', bad: '거짓', code: 'solution-check',
            note: '대입해서 확인: 2×4−1 = 7, 7은 8보다 작아요.',
            steps: '2×4 − 1 = 7  ,  7 < 8  →  참'
          })]
        }
      ]
    },

    /* ================================================================ ② */
    {
      id: 's2', badge: '②', name: '성질과 이항', short: '성질·이항',
      concept: '양변에 같은 수를 더하고 빼도 해는 그대로. 다만 <b>이항하면 부호가 바뀝니다</b>.',
      text: '게이트 앞에서 길이 갈라집니다. 한쪽은 해가 그대로인 길, 다른 쪽은 부호를 잘못 옮긴 길. <b>해가 맞는</b> 쪽으로 달리세요.',
      tip: '옮기면 부호가 바뀌어요. 양수로 나누는 동안 방향은 그대로!',
      recap: '양변에 같은 연산 → 해 그대로. 이항 → 부호 반대.',
      minutes: '4분',
      rounds: [
        {
          q: '3x < 12',
          steps: [G('이 부등식의 해는?', {
            ok: 'x < 4', bad: 'x > 4', code: 'ineq-flip-miss',
            note: '양수 3으로 나누면 방향은 그대로예요.',
            steps: '3x < 12  →  x < 12 ÷ 3  →  x < 4'
          })]
        },
        {
          q: '2x + 3 < 11',
          steps: [G('이 부등식의 해는?', {
            ok: 'x < 4', bad: 'x < 7', code: 'move-no-inverse',
            note: '3을 먼저 빼고 2로 나눠요.',
            steps: '2x + 3 < 11  →  2x < 8  →  x < 4'
          })]
        },
        {
          q: '5x − 2 ≥ 3x + 4',
          steps: [G('이 부등식의 해는?', {
            ok: 'x ≥ 3', bad: 'x ≥ 1', code: 'move-no-inverse',
            note: 'x를 왼쪽으로 모으면 2x ≥ 6, x ≥ 3.',
            steps: '5x − 3x ≥ 4 + 2  →  2x ≥ 6  →  x ≥ 3'
          })]
        }
      ]
    },

    /* ================================================================ ③ */
    {
      id: 's3', badge: '③', name: '음수 게이트', short: '음수 게이트',
      concept: '<b>음수를 곱하거나 나누면 부등호 방향이 뒤집힙니다.</b>',
      text: '게이트에 마이너스가 금색으로 크게 붙어 있으면 다리 아래에서 <b>부등호 레버</b>가 올라옵니다. 아래로 스와이프해 부등호를 뒤집지 않으면 게이트가 역류해 러너가 밀려나요.',
      tip: '게이트의 − 를 보면 레버를 아래로! 뒤집히면 세상이 잠깐 거꾸로 흐릅니다.',
      recap: '음수로 나누면 방향 반전. 이 한 줄이 이 단원의 전부입니다.',
      minutes: '4분',
      rounds: [
        {
          q: '−3x < 12',
          steps: [L({
            op: '÷(−3)', sign0: '<', sign1: '>', rhs: '−4',
            code: 'div-neg-no-flip', slow: true,
            note: '음수로 나누면 방향이 뒤집혀요.',
            steps: '−3x < 12  →  x > 12 ÷ (−3)  →  x > −4'
          })]
        },
        {
          q: '−x ≤ 5',
          steps: [L({
            op: '÷(−1)', sign0: '≤', sign1: '≥', rhs: '−5',
            code: 'div-neg-no-flip',
            note: '−1로 나누면 부등호가 뒤집힙니다.',
            steps: '−x ≤ 5  →  x ≥ 5 ÷ (−1)  →  x ≥ −5'
          })]
        },
        {
          q: '−2x + 1 > 9',
          steps: [L({
            op: '÷(−2)', sign0: '>', sign1: '<', rhs: '−4',
            code: 'div-neg-no-flip',
            note: '−2x > 8까지 온 뒤, 나눌 때 뒤집어요.',
            steps: '−2x + 1 > 9  →  −2x > 8  →  x < −4'
          })]
        }
      ]
    },

    /* ================================================================ ④ */
    {
      id: 's4', badge: '④', name: '괄호·분수', short: '괄호·분수',
      concept: '괄호를 풀고 분수를 정리한 뒤 풀이. <b>게이트 두 개를 연달아</b> 통과합니다.',
      text: '이제 게이트가 <b>두 개 연속</b>입니다. 첫 게이트에서 괄호·분수를 정리하고, 두 번째 게이트에서 나누기와 부등호를 확인하세요.',
      tip: '괄호 안 모든 항에 곱하기 → 이항 → 나누기. 부호가 두 번 바뀔 수 있어요.',
      recap: '괄호 먼저, 그다음 나누기. 음수 나눗셈에서만 방향이 뒤집힙니다.',
      minutes: '4분',
      rounds: [
        {
          q: 'x/2 ≥ 3',
          steps: [G('양변을 정리하면?', {
            ok: 'x ≥ 6', bad: 'x ≥ 1.5', code: 'frac-div-mul',
            note: '2로 나눈 걸 되돌리려면 2를 곱해요.',
            steps: 'x/2 ≥ 3  →  x ≥ 3 × 2  →  x ≥ 6'
          })]
        },
        {
          q: '3(x − 1) < x + 5',
          steps: [
            G('괄호를 풀면?', {
              ok: '3x − 3 < x + 5', bad: '3x − 1 < x + 5', code: 'dist-miss',
              note: '3을 괄호 안 두 항에 모두 곱해요.',
              steps: '3(x − 1) = 3x − 3'
            }),
            L({
              op: '÷2', sign0: '<', sign1: '<', rhs: '4',
              code: 'ineq-flip-miss',
              note: '양수 2로 나누니 방향은 그대로예요.',
              steps: '3x − 3 < x + 5  →  2x < 8  →  x < 4'
            })
          ]
        },
        {
          q: '−2(x − 3) ≥ 4',
          steps: [
            G('괄호를 풀면?', {
              ok: '−2x + 6 ≥ 4', bad: '−2x − 6 ≥ 4', code: 'minus-paren',
              note: '−2×(−3) = +6. 부호가 두 번 바뀌어요.',
              steps: '−2(x − 3) = −2x + 6'
            }),
            L({
              op: '÷(−2)', sign0: '≥', sign1: '≤', rhs: '1',
              code: 'div-neg-no-flip',
              note: '음수로 나누면 방향이 뒤집혀요.',
              steps: '−2x + 6 ≥ 4  →  −2x ≥ −2  →  x ≤ 1'
            })
          ]
        }
      ]
    },

    /* ================================================================ ⑤ */
    {
      id: 's5', badge: '⑤', name: '보스 · 수직선 착지', short: '수직선 착지',
      boss: true,
      concept: '경계를 <b>포함하면 ●</b>, <b>제외하면 ○</b>. 착지대에 정확히 떨어져 못을 박으세요.',
      text: '다리 끝은 <b>수직선 착지대</b>입니다. 목표 지점에 정확히 떨어져 <b>●</b>(포함) 또는 <b>○</b>(제외)로 못을 박으세요. 못의 모양이 틀리면 수직선이 흔들립니다.',
      tip: '← → 로 이동 · 짧게 탭 = ○ · 길게 눌러 ● · 문제에 적힌 해를 그대로 옮기면 됩니다.',
      recap: '해를 수직선 위에 옮겨 그릴 수 있으면 부등식을 이해한 것입니다.',
      minutes: '5분',
      rounds: [
        {
          q: '수직선에  x ≥ 2  표시',
          steps: [LD({
            boundary: 2, include: true, dir: 'right', range: [-3, 7],
            code: 'boundary-include',
            note: '2를 포함하니 검은 점(●)이에요.'
          })]
        },
        {
          q: '"x는 5 이하"',
          steps: [
            G('부등호로 쓰면?', {
              ok: 'x ≤ 5', bad: 'x ≥ 5', code: 'ineq-word-reverse',
              note: "'이하'는 5를 포함해 작은 쪽이에요.",
              steps: 'x는 5 이하  →  x ≤ 5'
            }),
            LD({
              boundary: 5, include: true, dir: 'left', range: [0, 10],
              code: 'boundary-include',
              note: '5를 포함하고 작은 쪽 — 5에 ●, 왼쪽으로.'
            })
          ]
        },
        {
          q: '3x − 1 < 2x + 2 를 만족하는 자연수는 몇 개?',
          steps: [G('자연수의 개수는?', {
            ok: '2개 (1, 2)', bad: '3개 (0, 1, 2)', code: 'natural-zero',
            note: 'x < 3인 자연수는 1, 2. 0은 자연수가 아니에요.',
            steps: '3x − 1 < 2x + 2  →  x < 3  →  자연수 1, 2'
          })]
        },
        {
          q: '연속하는 세 자연수의 합이 30 미만일 때, 가장 큰 자연수는?',
          steps: [G('가장 큰 자연수는?', {
            ok: '10', bad: '11', code: 'ineq-word-reverse',
            note: '11+10+9=30은 30 미만이 아니에요. 10+9+8=27.',
            steps: 'n + (n−1) + (n−2) < 30  →  3n < 33  →  n < 11  →  n = 10'
          })]
        }
      ]
    }
  ];

  /* ==========================================================================
     1단계(쉬움) 문항 — 스테이지 id별로 2단계 rounds를 갈아 끼운다.
     · 원칙: 한 문제에 개념 하나. P2님 지침("어려운 문제보다 쉽게 개념 확인하는
       정도")에 맞춰 부등식의 성질(음수 곱·나눗셈의 방향 전환 포함), 한두 단계
       일차부등식 풀이, 수직선 표현만 확인한다.
     · 뺀 것: 분수·소수 계수 부등식의 통분, 괄호+이항+나누기의 3단계 문항,
       연속하는 자연수 합 같은 활용 문항 — 모두 2단계에 그대로 남긴다.
     · 남긴 것: 대입으로 해 확인, 이항, 양수·음수 나눗셈의 방향, 간단한 괄호
       한 번, x/2 꼴 한 번, ●·○ 수직선 표시 — 2단계와 같은 오개념 코드를 쓴다.
     · clocks: 스테이지별 제한 시간(초). 2단계보다 넉넉하게 잡는다.
     ========================================================================== */
  var EASY = {
    /* ① 해 찾기 — 이항 한 번과 대입 확인만 */
    s1: {
      minutes: '3분',
      clocks: { gate: 15.0, lever: 15.0, land: 24.0 },
      rounds: [
        {
          q: 'x + 2 > 5',
          steps: [G('이 부등식의 해는?', {
            ok: 'x > 3', bad: 'x > 7', code: 'move-no-inverse',
            note: '2를 빼면 x > 3이에요. 방향은 그대로.',
            steps: 'x + 2 > 5  →  x > 5 − 2  →  x > 3'
          })]
        },
        {
          q: 'x − 1 ≤ 4',
          steps: [G('이 부등식의 해는?', {
            ok: 'x ≤ 5', bad: 'x ≤ 3', code: 'move-no-inverse',
            note: '−1을 옮기면 +1. 1을 더해요.',
            steps: 'x − 1 ≤ 4  →  x ≤ 4 + 1  →  x ≤ 5'
          })]
        },
        {
          q: 'x = 3 은  x + 1 > 3 의 해인가?',
          steps: [G('대입해서 확인!', {
            ok: '참 — 4 > 3', bad: '거짓', code: 'solution-check',
            note: '3 + 1 = 4, 4는 3보다 커요.',
            steps: '3 + 1 = 4  ,  4 > 3  →  참'
          })]
        }
      ]
    },

    /* ② 성질과 이항 — 양수 나눗셈과 이항만. 두 단계는 마지막 한 문항뿐 */
    s2: {
      minutes: '3분',
      clocks: { gate: 15.0, lever: 15.0, land: 24.0 },
      rounds: [
        {
          q: '2x < 8',
          steps: [G('이 부등식의 해는?', {
            ok: 'x < 4', bad: 'x > 4', code: 'ineq-flip-miss',
            note: '양수 2로 나누면 방향은 그대로예요.',
            steps: '2x < 8  →  x < 8 ÷ 2  →  x < 4'
          })]
        },
        {
          q: 'x + 4 < 10',
          steps: [G('이 부등식의 해는?', {
            ok: 'x < 6', bad: 'x < 14', code: 'move-no-inverse',
            note: '4를 옮기면 −4. 10에서 4를 빼요.',
            steps: 'x + 4 < 10  →  x < 10 − 4  →  x < 6'
          })]
        },
        {
          q: '2x + 1 < 9',
          steps: [G('이 부등식의 해는?', {
            ok: 'x < 4', bad: 'x < 5', code: 'move-no-inverse',
            note: '1을 먼저 빼고 2로 나눠요.',
            steps: '2x + 1 < 9  →  2x < 8  →  x < 4'
          })]
        }
      ]
    },

    /* ③ 음수 게이트 — 음수로 나누면 방향이 뒤집힌다는 것만 */
    s3: {
      minutes: '3분',
      clocks: { gate: 15.0, lever: 18.0, land: 24.0 },
      rounds: [
        {
          q: '−2x < 6',
          steps: [L({
            op: '÷(−2)', sign0: '<', sign1: '>', rhs: '−3',
            code: 'div-neg-no-flip', slow: true,
            note: '음수로 나누면 방향이 뒤집혀요.',
            steps: '−2x < 6  →  x > 6 ÷ (−2)  →  x > −3'
          })]
        },
        {
          q: '−x ≥ 2',
          steps: [L({
            op: '÷(−1)', sign0: '≥', sign1: '≤', rhs: '−2',
            code: 'div-neg-no-flip',
            note: '−1로 나누면 부등호가 뒤집힙니다.',
            steps: '−x ≥ 2  →  x ≤ 2 ÷ (−1)  →  x ≤ −2'
          })]
        },
        {
          q: '−3x > 9',
          steps: [L({
            op: '÷(−3)', sign0: '>', sign1: '<', rhs: '−3',
            code: 'div-neg-no-flip',
            note: '음수로 나누면 방향이 뒤집혀요.',
            steps: '−3x > 9  →  x < 9 ÷ (−3)  →  x < −3'
          })]
        }
      ]
    },

    /* ④ 괄호·분수 — 괄호 한 번, x/2 한 번, 성질 확인 한 번 (두 게이트 연속 없음) */
    s4: {
      minutes: '3분',
      clocks: { gate: 15.0, lever: 15.0, land: 24.0 },
      text: '괄호를 <b>한 번</b> 풀고, 나누기로 마무리합니다. <b>양변에 같은 수를 더해도 방향은 그대로</b>라는 것도 함께 확인해요.',
      tip: '괄호 안 모든 항에 곱하기 → 정리 → 나누기. 양수로 나누면 방향은 그대로!',
      rounds: [
        {
          q: '2(x + 1) > 6',
          steps: [G('괄호를 풀면?', {
            ok: '2x + 2 > 6', bad: '2x + 1 > 6', code: 'dist-miss',
            note: '2를 괄호 안 두 항에 모두 곱해요.',
            steps: '2(x + 1) = 2x + 2'
          })]
        },
        {
          q: 'x/2 ≤ 4',
          steps: [G('이 부등식의 해는?', {
            ok: 'x ≤ 8', bad: 'x ≤ 2', code: 'frac-div-mul',
            note: '2로 나눈 걸 되돌리려면 2를 곱해요.',
            steps: 'x/2 ≤ 4  →  x ≤ 4 × 2  →  x ≤ 8'
          })]
        },
        {
          q: '3x < 12 의 양변에 2를 더하면?',
          steps: [G('부등호 방향은?', {
            ok: '3x + 2 < 14', bad: '3x + 2 > 14', code: 'ineq-flip-miss',
            note: '양수를 더하는 동안 방향은 그대로예요.',
            steps: '3x < 12  →  3x + 2 < 12 + 2  →  3x + 2 < 14'
          })]
        }
      ]
    },

    /* ⑤ 보스 · 수직선 착지 — ●·○와 방향만. 보스 코어는 3개 */
    s5: {
      minutes: '4분',
      clocks: { gate: 15.0, lever: 18.0, land: 24.0 },
      text: '다리 끝은 <b>수직선 착지대</b>입니다. 목표 지점에 정확히 떨어져 <b>●</b>(포함) 또는 <b>○</b>(제외)로 못을 박으세요.',
      tip: '← → 로 이동 · 짧게 탭 = ○ · 길게 눌러 ● · 문제에 적힌 해를 그대로 옮기면 됩니다.',
      rounds: [
        {
          q: '수직선에  x ≥ 1  표시',
          steps: [LD({
            boundary: 1, include: true, dir: 'right', range: [-4, 6],
            code: 'boundary-include',
            note: '1을 포함하니 검은 점(●)이고, 오른쪽으로 칠해요.'
          })]
        },
        {
          q: '수직선에  x < 4  표시',
          steps: [LD({
            boundary: 4, include: false, dir: 'left', range: [-1, 9],
            code: 'boundary-include',
            note: '4는 제외라 빈 점(○)이고, 왼쪽으로 칠해요.'
          })]
        },
        {
          q: '"x는 3 이하"',
          steps: [
            G('부등호로 쓰면?', {
              ok: 'x ≤ 3', bad: 'x ≥ 3', code: 'ineq-word-reverse',
              note: "'이하'는 3을 포함해 작은 쪽이에요.",
              steps: 'x는 3 이하  →  x ≤ 3'
            }),
            LD({
              boundary: 3, include: true, dir: 'left', range: [-2, 8],
              code: 'boundary-include',
              note: '3을 포함하고 작은 쪽 — 3에 ●, 왼쪽으로.'
            })
          ]
        }
      ]
    }
  };

  /* ---------------------------------------------------------------- 난이도
     1단계(쉬움) / 2단계(도전). 2단계는 위 STAGES 그대로이고,
     1단계는 EASY 블록이 있는 스테이지의 문항·제한 시간·안내 문구만 바꾼 사본이다.
     보스 코어는 스테이지 문항 수를 그대로 쓴다(1단계 3개 · 2단계 4개). */
  var LEVELS = [
    { id: 1, name: '1단계', tag: '쉬움', note: '제한 시간 넉넉 · 개념 확인 문항 · 보스 코어 3개' },
    { id: 2, name: '2단계', tag: '도전', note: '기존 난이도 · 원래 문항·제한 시간 · 보스 코어 4개' }
  ];

  function makeEasy(st) {
    var e = EASY[st.id];
    if (!e) return st;
    var out = {};
    Object.keys(st).forEach(function (k) { out[k] = st[k]; });
    out.rounds = e.rounds;
    if (e.text) out.text = e.text;
    if (e.tip) out.tip = e.tip;
    if (e.minutes) out.minutes = e.minutes;
    if (e.clocks) out.clocks = e.clocks;
    out.easyOf = st.id;
    return out;
  }

  var STAGES_EASY = STAGES.map(makeEasy);

  function stagesFor(lv) { return lv === 1 ? STAGES_EASY : STAGES; }
  function levelInfo(lv) { return LEVELS[lv === 1 ? 0 : 1]; }

  /* ------------------------------------------------------- 무한·타임어택 생성 */
  var SIGN = ['<', '≤', '>', '≥'];
  var OPP = { '<': '>', '≤': '≥', '>': '<', '≥': '≤' };
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function neg(n) { return n < 0 ? '−' + Math.abs(n) : String(n); }
  /* 받침에 맞는 조사 — 2로 / 3으로 */
  function ro(n) { return [1, 2, 4, 5, 7, 8].indexOf(Math.abs(n) % 10) >= 0 ? '로' : '으로'; }
  /* 숫자 읽기에 받침이 있으면(1 일·3 삼·6 육·7 칠·8 팔·0 영) 첫째, 없으면 둘째 조사.
     10(십)·20(이십)처럼 10 단위는 받침이 있다. */
  function josa(n, withB, withoutB) {
    var m = Math.abs(Math.round(n));
    if (m === 10 || m % 100 === 10) return withB;
    return [0, 1, 3, 6, 7, 8].indexOf(m % 10) >= 0 ? withB : withoutB;
  }
  function coeff(a) { return a === 1 ? 'x' : a === -1 ? '−x' : neg(a) + 'x'; }

  function mkLever(op, sign0, sign1, rhs, code, note, steps, slow) {
    return L({ op: op, sign0: sign0, sign1: sign1, rhs: rhs, code: code, note: note, steps: steps, slow: !!slow });
  }

  function genGate(level) {
    var kind = ri(0, level >= 1 ? 2 : 1);
    var a, b, c, sg, ans, bad, code, note, steps, q;
    if (kind === 0) {
      /* x + b ⋈ c */
      b = ri(1, 9) * (Math.random() < 0.5 ? 1 : -1);
      c = ri(2, 14) * (Math.random() < 0.5 ? 1 : -1);
      sg = pick(SIGN);
      ans = c - b;
      q = 'x ' + (b < 0 ? '− ' + Math.abs(b) : '+ ' + b) + ' ' + sg + ' ' + neg(c);
      bad = c + b; code = 'move-no-inverse';
      note = '옮기면 부호가 바뀌어요. ' + neg(b) + josa(b, '을', '를') + ' 옮기면 ' + neg(-b) + josa(-b, '이', '가') + ' 돼요.';
      steps = q + '  →  x ' + sg + ' ' + neg(ans);
      return { q: q, steps: [G('이 부등식의 해는?', { ok: 'x ' + sg + ' ' + neg(ans), bad: 'x ' + sg + ' ' + neg(bad), code: code, note: note, steps: steps })] };
    } else if (kind === 1) {
      /* ax ⋈ c (a > 0) */
      a = ri(2, 5); ans = ri(-4, 5); if (ans === 0) ans = 2; c = a * ans; sg = pick(SIGN);
      q = a + 'x ' + sg + ' ' + neg(c);
      code = 'ineq-flip-miss';
      note = '양수 ' + a + ro(a) + ' 나누면 방향은 그대로예요.';
      steps = q + '  →  x ' + sg + ' ' + neg(ans);
      return { q: q, steps: [G('이 부등식의 해는?', { ok: 'x ' + sg + ' ' + neg(ans), bad: 'x ' + OPP[sg] + ' ' + neg(ans), code: code, note: note, steps: steps })] };
    } else if (kind === 2) {
      /* −ax ⋈ c */
      a = ri(2, 4); ans = ri(-4, 4); if (ans === 0) ans = 2;
      c = -a * ans; sg = pick(SIGN);
      q = '−' + a + 'x ' + sg + ' ' + neg(c);
      code = 'div-neg-no-flip';
      note = '음수로 나누면 부등호가 뒤집혀요.';
      steps = q + '  →  x ' + OPP[sg] + ' ' + neg(ans);
      return { q: q, steps: [G('이 부등식의 해는?', { ok: 'x ' + OPP[sg] + ' ' + neg(ans), bad: 'x ' + sg + ' ' + neg(ans), code: code, note: note, steps: steps })] };
    }
  }

  /* 괄호 → 나누기 두 게이트 (④ 스테이지 생성용) */
  function genSeq(level) {
    var s = ri(-2, 4), d = ri(1, 4), a = ri(2, 3), sg = pick(SIGN);
    var minus = Math.random() < 0.5;
    var k = minus ? -a : a;
    var c = k * (s - d);
    var q = (minus ? '−' + a : a) + '(x − ' + d + ') ' + sg + ' ' + neg(c);
    var okL = coeff(k) + ' ' + (minus ? '+ ' : '− ') + (a * d) + ' ' + sg + ' ' + neg(c);
    var badL = minus
      ? (coeff(k) + ' − ' + (a * d) + ' ' + sg + ' ' + neg(c))
      : (coeff(k) + ' − ' + d + ' ' + sg + ' ' + neg(c));
    var sg1 = minus ? OPP[sg] : sg;
    return {
      q: q,
      steps: [
        G('괄호를 풀면?', {
          ok: okL, bad: badL, code: minus ? 'minus-paren' : 'dist-miss',
          note: minus ? ('−' + a + '×(−' + d + ') = +' + (a * d) + '. 부호가 두 번 바뀌어요.') : ('괄호 안 모든 항에 ' + a + josa(a, '을', '를') + ' 곱해요.'),
          steps: q + '  →  ' + okL
        }),
        mkLever(minus ? '÷(−' + a + ')' : '÷' + a, sg, sg1, neg(s),
          minus ? 'div-neg-no-flip' : 'ineq-flip-miss',
          minus ? '음수로 나누면 방향이 뒤집혀요.' : '양수 ' + a + ro(a) + ' 나누면 방향은 그대로예요.',
          okL + '  →  x ' + sg1 + ' ' + neg(s))
      ]
    };
  }

  /* 레버 생성 — 음수 게이트(뒤집어야 함)와 양수 게이트(그대로)를 섞는다 */
  function genLever(level, needFlip) {
    var a = ri(2, 5), ans = ri(-4, 4), sg = pick(SIGN), c;
    if (ans === 0) ans = 3;
    if (needFlip) {
      c = -a * ans;
      return {
        q: '−' + a + 'x ' + sg + ' ' + neg(c),
        steps: [mkLever('÷(−' + a + ')', sg, OPP[sg], neg(ans), 'div-neg-no-flip',
          '음수로 나누면 부등호가 뒤집혀요.', '−' + a + 'x ' + sg + ' ' + neg(c) + '  →  x ' + OPP[sg] + ' ' + neg(ans), level === 0)]
      };
    }
    c = a * ans;
    return {
      q: a + 'x ' + sg + ' ' + neg(c),
      steps: [mkLever('÷' + a, sg, sg, neg(ans), 'ineq-flip-miss',
        '양수 ' + a + ro(a) + ' 나누면 방향은 그대로예요.', a + 'x ' + sg + ' ' + neg(c) + '  →  x ' + sg + ' ' + neg(ans))]
    };
  }

  function genLand(level) {
    var bd = ri(-3, 6), inc = Math.random() < 0.5, sg;
    if (inc) sg = pick(['≤', '≥']); else sg = pick(['<', '>']);
    var dir = sg === '≤' || sg === '<' ? 'left' : 'right';
    return {
      q: '수직선에  x ' + sg + ' ' + neg(bd) + '  표시',
      steps: [LD({
        boundary: bd, include: inc, dir: dir,
        range: [bd - 5, bd + 5],
        code: inc ? 'boundary-include' : 'boundary-include',
        note: inc ? (neg(bd) + josa(bd, '을', '를') + ' 포함하니 검은 점(●)이에요.') : (neg(bd) + josa(bd, '은', '는') + ' 제외라 빈 점(○)이에요.')
      })]
    };
  }

  /* level 0~2 · easy = 1단계(쉬움): 난이도 단계와 상관없이 개념 확인용 작은 수 문항만 낸다 */
  function genRound(level, easy) {
    var r = Math.random();
    if (easy || level === 0) {
      if (r < 0.62) return genGate(0);
      if (r < 0.86) return genLever(0, true);
      return genLand(0);
    }
    if (r < 0.44) return genGate(level);
    if (r < 0.66) return genLever(level, Math.random() < (level >= 1 ? 0.55 : 0.8));
    if (r < 0.84) return genLand(level);
    return genSeq(level);
  }

  /* 문항 수 세기 */
  var TOTAL = 0;
  STAGES.forEach(function (st) { TOTAL += st.rounds.length; });

  global.INEQ = {
    GAME: GAME,
    CODES: CODES,
    STAGES: STAGES,
    STAGES_EASY: STAGES_EASY,
    stagesFor: stagesFor,
    levelInfo: levelInfo,
    levels: LEVELS,
    TOTAL: TOTAL,
    OPP: OPP,
    genRound: genRound,
    genGate: genGate,
    genLever: genLever,
    genLand: genLand,
    genSeq: genSeq,
    neg: neg,
    josa: josa
  };
})(window);
