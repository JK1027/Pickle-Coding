/* ==========================================================================
   arcade/g3/unit3-quadeq/js/data.js — 「근의 게이트 러너 · 판별 신호등」
   중3 수학 Ⅲ단원 · 이차방정식
   --------------------------------------------------------------------------
   설계 원본: arcade/docs/grade3-plan.md §1장(공통 기준) · §3.3(Ⅲ단원)
   · 5스테이지 16문항(① 1~3 · ② 4~6 · ③ 7~9 · ④ 10~12 · ⑤ 13~16),
     §3.3 문제표의 수치·정답·대표 오답·오개념·피드백을 그대로 옮겼다.
   · 난이도: 2단계(도전)=아래 STAGES 원본 16문항 / 1단계(쉬움)=STAGES_EASY 15문항(개념 확인)
   · 한 라운드 = 한 문항. 라운드는 1~2개의 '스텝'으로 이루어진다.
       { type:'signal', answer:0|1|2, code, note }   판별 신호등 — 문의 개수를 먼저 고른다
       { type:'lever',  note, a, b, c, D }           근의 공식 레버 — 당기면 공식 차선이 열린다
       { type:'run',    doors, runners:[...], note, missCode }
                                                     해 러너 통과 — 해가 되는 값만 게이트로
   · 러너(runner): { v:'±√5', ok:true, opens:2 }  ok면 문을 연다. opens는 한 카드가 여는 문 수.
                   { v:'√5', ok:false, opens:1, code:'sqrt-root-omit' } 은 반쯤 맞는 함정 카드.
   ========================================================================== */
(function (global) {
  'use strict';

  var GAME = {
    id: 'quad-gate',
    unit: 3,
    title: '근의 게이트 러너 · 판별 신호등',
    subtitle: '중3 수학 Ⅲ단원 · 이차방정식',
    saveKey: 'arcade.g3.3.quad-gate.save'
  };

  /* ---------------------------------------------------- 오개념 코드 19종 */
  /* §3.3 오개념 코드표 14종 + discriminant-positive(D>0을 중근·해 없음으로 봄)·
     sqrt-square-value(x²=k에서 k를 그대로 씀)·discriminant-sign-error(b²+4ac로 계산) 3종,
     운영 코드(time-out·gate-early) 2종 */
  var CODES = {
    'solution-check': {
      label: '대입 확인 없이 해를 판정',
      note: '대입해서 0이 되는지 봐요. 4−6+2=0이니 x=2는 해예요.',
      line: '오늘은 <b>해를 식에 대입해 0이 되는지</b> 확인하는 습관만 짚어 주세요.'
    },
    'sign-root': {
      label: '인수 괄호의 부호를 그대로 씀',
      note: '괄호가 0이 되는 값은 부호를 바꾼 수예요. (x−1)이면 1.',
      line: '오늘은 <b>괄호가 0이 되는 값은 부호를 바꾼다</b>는 것만 판서해 주세요.'
    },
    'quadratic-form-miss': {
      label: '일차방정식을 이차로 봄',
      note: 'x²항이 있어야 이차방정식이에요. 2x=4는 일차예요.',
      line: '오늘은 <b>x²항이 있어야 이차방정식</b>이라는 것만 확인해 주세요.'
    },
    'factor-sum-product': {
      label: '곱과 합이 맞는 두 수를 못 찾음',
      note: '곱이 끝 항, 합이 가운데 항이에요. 곱 6, 합 5 → 2와 3.',
      line: '오늘은 <b>곱이 끝 항, 합이 가운데 항</b>인 두 수 찾기만 연습시켜 주세요.'
    },
    'divide-by-x': {
      label: '양변을 x로 나눠 해를 잃음',
      note: '문자로 나누면 0인 해가 사라져요. x(x−3)=0으로 풀어요.',
      line: '오늘은 <b>양변을 문자로 나누면 0인 해가 사라진다</b>는 것만 짚어 주세요.'
    },
    'double-root-miss': {
      label: '중근을 ±로 씀',
      note: '같은 해 두 개는 중근 하나예요. (x+2)²=0의 해는 −2 하나.',
      line: '오늘은 <b>중근은 해가 하나</b>라는 것만 확인해 주세요.'
    },
    'sqrt-root-omit': {
      label: '제곱을 벗기며 ±를 빠뜨림',
      note: '제곱을 벗기면 ±가 붙어요. √5만으로는 문 하나만 열려요.',
      line: '오늘은 <b>제곱을 벗기면 ±</b>라는 것만 소리 내어 확인해 주세요.'
    },
    'sqrt-square-value': {
      label: '제곱근 대신 제곱한 수를 씀',
      note: 'x² = k의 해는 k가 아니라 ±√k예요. √를 빼먹으면 제곱하기 전의 수 k가 그대로 나와요.',
      line: '오늘은 <b>x²=k의 해는 ±√k</b>라는 것만 확인해 주세요.'
    },
    'complete-square-sign': {
      label: '완전제곱식에서 상수를 반대로 옮김',
      note: '더한 수를 반대편에서 빼요. x²+2x=8 → (x+1)²=9 → x+1=±3.',
      line: '오늘은 <b>(x+1)²=9에서 1을 빼는 방향</b>만 짚어 주세요.'
    },
    'quad-formula-half': {
      label: '근의 공식에서 분모 2a 누락',
      note: '분모 2a를 꼭 써요. (4±√12)/2 → 2±√3.',
      line: '오늘은 <b>근의 공식의 분모 2a</b>만 크게 써 주세요.'
    },
    'discriminant-sign-error': {
      label: '판별식에서 −4ac의 부호를 놓침',
      note: 'b²−4ac예요. 3²−4×1×1 = 9−4 = 5. 13이 아니에요.',
      line: '오늘은 <b>판별식 b²−4ac에서 빼는 항</b>만 짚어 주세요.'
    },
    'discriminant-zero': {
      label: 'D=0을 해 없음으로 봄',
      note: 'D=0은 중근 하나예요. 해가 없는 게 아니에요.',
      line: '오늘은 <b>D=0은 중근 하나</b>라는 것만 신호등으로 확인해 주세요.'
    },
    'discriminant-negative': {
      label: 'D<0에서도 해가 있다고 봄',
      note: 'D가 음수면 실수 해가 없어요. 문이 닫혀요.',
      line: '오늘은 <b>D가 음수면 실수 해가 없다</b>는 것만 짚어 주세요.'
    },
    'discriminant-positive': {
      label: 'D>0을 중근이나 해 없음으로 봄',
      note: 'D = b²−4ac가 0보다 크면 서로 다른 두 해, 문 두 개예요.',
      line: '오늘은 <b>D>0이면 서로 다른 두 해</b>라는 것만 신호등으로 확인해 주세요.'
    },
    'discriminant-param': {
      label: '중근 조건식을 못 세움',
      note: 'D=0으로 놓고 미지수를 풀어요. 4−4k=0 → k=1.',
      line: '오늘은 <b>중근 조건 D=0으로 식 세우기</b>만 확인해 주세요.'
    },
    'sum-product-eq': {
      label: '두 수 문제를 방정식으로 못 옮김',
      note: 'x²−(합)x+(곱)=0을 세워요. 합 7, 곱 12 → x²−7x+12=0.',
      line: '오늘은 <b>합·곱을 x²−(합)x+(곱)=0</b>으로 옮기는 것만 짚어 주세요.'
    },
    'word-eq-miss': {
      label: '문장을 식으로 못 옮김',
      note: '한 변을 x로 두고 다른 변을 x+2로 나타내요. x(x+2)=15.',
      line: '오늘은 <b>한 변을 x, 다른 변을 x+2</b>로 두는 것만 확인해 주세요.'
    },
    'time-out': {
      label: '시간 초과로 판정 못 함',
      note: '문이 닫히기 전에 러너를 보내야 해요.',
      line: '오늘은 <b>대입 판단을 3초 안에</b> 해 보게 해 주세요.'
    },
    'gate-early': {
      label: '문이 덜 열린 채 확정',
      note: '해가 되는 러너를 모두 보내야 문이 열려요.',
      line: '오늘은 <b>해의 개수만큼 문을 열어야 확정</b>이라는 것만 짚어 주세요.'
    }
  };

  /* ------------------------------------------------------------- 스텝 헬퍼 */
  function run(o) {
    return {
      type: 'run', doors: o.doors, runners: o.runners,
      note: o.note || '', hint: o.hint || '', missCode: o.missCode || ''
    };
  }
  function sig(o) {
    return { type: 'signal', answer: o.answer, code: o.code, note: o.note || '', hint: o.hint || '' };
  }
  function lev(o) {
    return { type: 'lever', a: o.a, b: o.b, c: o.c, D: o.D, formula: o.formula, note: o.note || '' };
  }

  /* -------------------------------------------------------------- 스테이지 */
  var STAGES = [
    /* ================================================================ ① */
    {
      id: 's1', badge: '①', name: '이차방정식과 그 해', short: '해의 뜻',
      concept: '이차방정식은 x²항이 있는 방정식. 해는 <b>대입해서 0이 되는 값</b>입니다.',
      text: '크림색 고가도로의 첫 게이트입니다. 게이트에는 x² − 3x + 2 = 0 이 적혀 있고, 러너 셋이 각자 값을 들고 달려옵니다. <b>대입해서 0이 되는 러너만</b> 게이트로 보내세요.',
      tip: '러너를 탭해 게이트로 보내고, 문이 다 열리면 <b>게이트 확정</b>. 확정은 Enter.',
      recap: '해 = 대입해서 0이 되는 값. x²항이 있어야 이차방정식.',
      minutes: '3분',
      rounds: [
        {
          id: 1, q: 'x² − 3x + 2 = 0', ask: 'x = 2 는 이 방정식의 해인가? 대입해서 확인하세요',
          steps: [run({
            doors: 1,
            runners: [
              { v: 'x = 2', ok: true, opens: 1 },
              { v: 'x = 3', code: 'solution-check' },
              { v: 'x = −2', code: 'solution-check' }
            ],
            note: 'x = 2를 넣으면 4 − 6 + 2 = 0. 해예요.',
            hint: '식을 그대로 계산해 보세요 — 4 − 6 + 2.'
          })]
        },
        {
          id: 2, q: '(x − 1)(x − 4) = 0', ask: '괄호를 0으로 만드는 값을 모두 보내세요',
          steps: [run({
            doors: 2,
            runners: [
              { v: '1', ok: true, opens: 1 },
              { v: '4', ok: true, opens: 1 },
              { v: '−1', code: 'sign-root' },
              { v: '−4', code: 'sign-root' }
            ],
            note: '괄호가 0이 되는 값은 부호를 바꾼 1과 4예요.',
            hint: '(x−1)=0이면 x는 1. 부호를 바꿔요.'
          })]
        },
        {
          id: 3, q: '이차방정식은?', ask: '다음 중 이차방정식인 것만 게이트로 통과시키세요',
          steps: [run({
            doors: 1,
            runners: [
              { v: 'x² = 4x', ok: true, opens: 1 },
              { v: '2x = 4', code: 'quadratic-form-miss' },
              { v: 'x + 3 = 7', code: 'quadratic-form-miss' }
            ],
            note: 'x²항이 있어야 이차방정식. x² = 4x는 x² − 4x = 0이에요.',
            hint: 'x의 제곱 항이 보이는가?'
          })]
        }
      ]
    },

    /* ================================================================ ② */
    {
      id: 's2', badge: '②', name: '인수분해를 이용한 풀이', short: '인수분해',
      concept: '곱이 0이면 둘 중 하나는 0. <b>(x−a)(x−b)=0 → x=a 또는 x=b</b>. 문자로 나누면 해를 잃습니다.',
      text: '게이트가 두 개로 늘어섰습니다. 인수분해해서 나온 두 값을 동시에 통과시켜야 문 두 개가 열립니다. <b>양변을 x로 나누고 싶은 유혹</b>이 오는 게이트도 있어요.',
      tip: '문 개수는 신호등이 알려 줍니다. 초록이면 두 개, 노랑이면 하나.',
      recap: '인수분해 → 각 괄호가 0이 되는 값. 0인 해를 버리지 않기.',
      minutes: '4분',
      rounds: [
        {
          id: 4, q: 'x² − 5x + 6 = 0', ask: '곱이 6, 합이 5인 두 수를 찾아 모두 보내세요',
          steps: [run({
            doors: 2,
            runners: [
              { v: '2', ok: true, opens: 1 },
              { v: '3', ok: true, opens: 1 },
              { v: '−2', code: 'factor-sum-product' },
              { v: '−3', code: 'factor-sum-product' }
            ],
            note: '곱 6, 합 5인 두 수는 2와 3 → (x−2)(x−3)=0.',
            hint: '2×3=6, 2+3=5.'
          })]
        },
        {
          id: 5, q: 'x² = 3x', ask: '이 방정식의 해를 모두 통과시키세요',
          steps: [run({
            doors: 2, missCode: 'divide-by-x',
            runners: [
              { v: '3', ok: true, opens: 1 },
              { v: '0', ok: true, opens: 1 },
              { v: '−3', code: 'sign-root' }
            ],
            note: 'x² − 3x = 0 → x(x−3)=0 → 0과 3. x로 나누면 0이 사라져요.',
            hint: '양변을 x로 나누면 0인 해가 사라져요. 이항해서 인수분해!'
          })]
        },
        {
          id: 6, q: 'x² + 4x + 4 = 0', ask: '중근 게이트 — 문은 하나뿐입니다',
          steps: [run({
            doors: 1,
            runners: [
              { v: '−2', ok: true, opens: 1 },
              { v: '±2', code: 'double-root-miss' },
              { v: '2', code: 'double-root-miss' }
            ],
            note: '(x+2)²=0이라 해는 −2 하나(중근)예요.',
            hint: '(x+2)² 모양인지 보세요.'
          })]
        }
      ]
    },

    /* ================================================================ ③ */
    {
      id: 's3', badge: '③', name: '제곱근을 이용한 풀이', short: '제곱근',
      concept: 'x² = k (k>0)이면 <b>x = ±√k</b>. (x−p)² = q면 <b>x = p ± √q</b>.',
      text: '게이트의 문이 <b>± 두 갈래</b>로 갈라집니다. 왼쪽 문은 +, 오른쪽 문은 −. 제곱을 벗길 때 잃어버린 쪽이 없는지 보세요.',
      tip: '± 카드 하나가 두 문을 한 번에 엽니다. √5 하나는 문 하나만 열어요.',
      recap: '제곱을 벗기면 ±. 두 문이에요.',
      minutes: '4분',
      rounds: [
        {
          id: 7, q: 'x² = 5', ask: '제곱을 벗기면 값이 몇 개일까요?',
          steps: [run({
            doors: 2,
            runners: [
              { v: '±√5', ok: true, opens: 2 },
              { v: '√5', code: 'sqrt-root-omit', opens: 1 },
              { v: '±5', code: 'sqrt-square-value' }
            ],
            note: '제곱을 벗기면 ±가 붙어요. √5와 −√5.',
            hint: '2²=4도, (−2)²=4도 된다는 걸 기억해요.'
          })]
        },
        {
          id: 8, q: '(x − 1)² = 3', ask: '제곱을 벗긴 다음 1을 어떻게 할까요?',
          steps: [run({
            doors: 2,
            runners: [
              { v: '1 ± √3', ok: true, opens: 2 },
              { v: '1 + √3', code: 'sqrt-root-omit', opens: 1 },
              { v: '−1 ± √3', code: 'complete-square-sign' }
            ],
            note: 'x − 1 = ±√3이니 1을 더해 1 ± √3.',
            hint: 'x − 1 = ±√3 → x = 1 ± √3.'
          })]
        },
        {
          id: 9, q: 'x² + 2x = 8', ask: '완전제곱식으로 고쳐서 두 해를 모두 보내세요',
          steps: [run({
            doors: 2,
            runners: [
              { v: '2', ok: true, opens: 1 },
              { v: '−4', ok: true, opens: 1 },
              { v: '4', code: 'complete-square-sign' },
              { v: '−2', code: 'complete-square-sign' }
            ],
            note: '양변에 1을 더해 (x+1)²=9 → x+1=±3 → 2와 −4.',
            hint: 'x²+2x+1 = 9. 1을 더했으면 반대편에서도 1.'
          })]
        }
      ]
    },

    /* ================================================================ ④ */
    {
      id: 's4', badge: '④', name: '근의 공식', short: '근의 공식',
      concept: '인수분해가 안 되면 <b>x = (−b ± √(b²−4ac)) / 2a</b>. 분모 2a를 잊지 않습니다.',
      text: '이번 게이트는 인수분해로 열리지 않습니다. 도로 아래 <b>근의 공식 레버</b>를 당기면 차선이 열리고 공식이 도로에 그려집니다. 그 위로 값을 완성한 러너를 보내세요.',
      tip: '레버를 먼저 당겨야 러너가 출발해요. 레버는 탭 또는 F.',
      recap: '근의 공식 — 분모 2a까지. √12는 2√3으로 정리.',
      minutes: '4분',
      rounds: [
        {
          id: 10, q: 'x² − 4x + 1 = 0',
          ask: '근의 공식 레버를 당기고, 값을 완성한 러너를 보내세요',
          steps: [
            lev({ a: 1, b: -4, c: 1, D: 12, formula: 'x = (4 ± √12) / 2', note: 'a=1, b=−4, c=1. b²−4ac = 16−4 = 12.' }),
            run({
              doors: 2,
              runners: [
                { v: '2 ± √3', ok: true, opens: 2 },
                { v: '4 ± 2√3', code: 'quad-formula-half' },
                { v: '±√3', code: 'quad-formula-half' }
              ],
              note: '√12 = 2√3, 분모 2로 나누면 2 ± √3이에요.',
              hint: '분자 4±2√3을 분모 2로 나눠요.'
            })
          ]
        },
        {
          id: 11, q: 'x² + 3x + 1 = 0',
          ask: '레버를 당기고 분모를 확인하세요',
          steps: [
            lev({ a: 1, b: 3, c: 1, D: 5, formula: 'x = (−3 ± √5) / 2', note: 'a=1, b=3, c=1. b²−4ac = 9−4 = 5.' }),
            run({
              doors: 2,
              runners: [
                { v: '(−3 ± √5)/2', ok: true, opens: 2 },
                { v: '−3 ± √5', code: 'quad-formula-half' },
                { v: '(−3 ± √13)/2', code: 'discriminant-sign-error' }
              ],
              note: '분모 2a = 2를 빠뜨리지 않아요.',
              hint: '분모 2a. a=1이니 2예요.'
            })
          ]
        },
        {
          id: 12, q: 'x² − 6x + 9 = 0', ask: '이 게이트, 문이 몇 개일까요?',
          steps: [
            sig({ answer: 1, code: 'discriminant-zero', note: 'D = 36 − 36 = 0. 문 하나(중근)예요.' }),
            run({
              doors: 1,
              runners: [
                { v: '3', ok: true, opens: 1 },
                { v: '±3', code: 'double-root-miss' },
                { v: '0', code: 'double-root-miss' }
              ],
              note: '(x−3)²=0. 해는 3 하나예요.',
              hint: 'D=0이면 중근 하나.'
            })
          ]
        }
      ]
    },

    /* ================================================================ ⑤ */
    {
      id: 's5', badge: '⑤', name: '판별식과 활용', short: '판별식', boss: true,
      concept: 'D = b² − 4ac. <b>D>0 두 해 · D=0 중근 하나 · D<0 실수 해 없음</b>.',
      text: '보스 구간입니다. 게이트 네 개가 이어지고, <b>신호등의 문 개수를 먼저 정해야</b> 문이 움직입니다. 빨강이면 문이 아예 닫혀 도로 끝이 안개로 막힙니다.',
      tip: '문 개수를 고르면 신호등이 켜져요. 0 · 1 · 2 키로도 고를 수 있습니다.',
      recap: '판별식이 해의 개수를 정한다. 실수 해가 없으면 문도 없다.',
      minutes: '5분',
      rounds: [
        {
          id: 13, q: 'x² − 2x + 5 = 0', ask: '판별식을 계산해 문 개수를 먼저 정하세요',
          steps: [sig({
            answer: 0, code: 'discriminant-negative',
            note: 'D = 4 − 20 = −16 < 0. 실수 해가 없어 문이 닫혀요.'
          })]
        },
        {
          id: 14, q: 'x² − 2x + k = 0 이 중근', ask: '중근이면 문이 몇 개일까요? 그다음 k를 찾으세요',
          steps: [
            sig({ answer: 1, code: 'discriminant-zero', note: '중근이면 D=0, 문 하나예요.' }),
            run({
              doors: 1,
              runners: [
                { v: 'k = 1', ok: true, opens: 1 },
                { v: 'k = 2', code: 'discriminant-param' },
                { v: 'k = 4', code: 'discriminant-param' }
              ],
              note: 'D = 4 − 4k = 0 → k = 1.',
              hint: 'D=4−4k를 0으로 놓아요.'
            })
          ]
        },
        {
          id: 15, q: '합 = 7, 곱 = 12', ask: '합이 7, 곱이 12인 두 수 — 두 수를 함께 든 러너를 보내세요',
          steps: [run({
            doors: 2,
            runners: [
              { v: '3과 4', ok: true, opens: 2 },
              { v: '2와 6', code: 'sum-product-eq' },
              { v: '−3과 −4', code: 'sum-product-eq' }
            ],
            note: 'x² − 7x + 12 = 0을 풀면 3과 4예요.',
            hint: 'x² − (합)x + (곱) = 0.'
          })]
        },
        {
          id: 16, q: '가로 = 세로 + 2, 넓이 = 15', ask: '가로가 세로보다 2 긴 직사각형의 넓이가 15 — 세로의 길이를 보내세요',
          steps: [run({
            doors: 1,
            runners: [
              { v: '3', ok: true, opens: 1 },
              { v: '5', code: 'word-eq-miss' },
              { v: '−5', code: 'word-eq-miss' }
            ],
            note: 'x(x+2)=15 → x²+2x−15=0 → (x+5)(x−3)=0. 길이는 3.',
            hint: '세로를 x, 가로를 x+2로 두세요.'
          })]
        }
      ]
    }
  ];

  /* ==================================================== 1단계(쉬움) · 2단계(도전)
     2단계(도전)는 위 STAGES 원본 그대로 — 16문항 · 원래 제한 시간 · 보스 4문항.
     1단계(쉬움)는 P2님 기준("어려운 문제 보다는 쉽게 개념 확인하는 정도의 문제")대로
       · 이차방정식 판별·대입해 해 확인(x²+2x−3=0, (x−2)(x−5)=0)
       · 곱·합이 작은 인수분해(x²−4x+3=0)와 0인 해(x²=2x), 중근(x²−2x+1=0)
       · 제곱수로 떨어지는 제곱근 풀이(x²=9, (x−1)²=4)와 완전제곱식(x²+4x+4=0)
       · 판별식이 0·1이라 √가 정수로 벗겨지는 간단한 근의 공식 레버
         (x²−3x+2=0, x²+3x+2=0, x²−4x+4=0)
       · 판별식 부호·중근 k·합과 곱 확인(보스 3문항)
     만 15문항으로 묶는다. 큰 판별식·무리수 근(x²+3x+1=0)·문장제(넓이 15)는 2단계에 그대로 남긴다.
     보스는 4문항 → 3문항(문지기 HP 3). */
  var LEVELS = [
    { id: 1, name: '1단계', tag: '쉬움', note: '개념 확인 15문항 · 제한 시간 1.5배 · 도로 한 칸 더 · 보스 3문항' },
    { id: 2, name: '2단계', tag: '도전', note: '기존 16문항 · 원래 제한 시간 · 도로 4칸 · 보스 4문항' }
  ];

  var EASY = [
    /* ============================================================ ① 쉬움 */
    {
      minutes: '2분',
      concept: '이차방정식은 x²항이 있는 방정식. 해는 <b>대입해서 0이 되는 값</b>입니다.',
      text: '크림색 고가도로의 첫 게이트입니다. 게이트에는 x² − 3x + 2 = 0 이 적혀 있고, 러너 셋이 각자 값을 들고 달려옵니다. <b>대입해서 0이 되는 러너만</b> 게이트로 보내세요.',
      tip: '러너를 탭해 게이트로 보내고, 문이 다 열리면 <b>게이트 확정</b>. 확정은 Enter.',
      recap: '해 = 대입해서 0이 되는 값. x²항이 있어야 이차방정식.',
      rounds: [
        {
          id: 1, q: 'x² − 3x + 2 = 0', ask: 'x = 2 는 이 방정식의 해인가? 대입해서 확인하세요',
          steps: [run({
            doors: 1,
            runners: [
              { v: 'x = 2', ok: true, opens: 1 },
              { v: 'x = 3', code: 'solution-check' },
              { v: 'x = −2', code: 'solution-check' }
            ],
            note: 'x = 2를 넣으면 4 − 6 + 2 = 0. 해예요.',
            hint: '식을 그대로 계산해 보세요 — 4 − 6 + 2.'
          })]
        },
        {
          id: 2, q: '(x − 2)(x − 5) = 0', ask: '괄호를 0으로 만드는 값을 모두 보내세요',
          steps: [run({
            doors: 2,
            runners: [
              { v: '2', ok: true, opens: 1 },
              { v: '5', ok: true, opens: 1 },
              { v: '−2', code: 'sign-root' },
              { v: '−5', code: 'sign-root' }
            ],
            note: '괄호가 0이 되는 값은 부호를 바꾼 2와 5예요.',
            hint: '(x−2)=0이면 x는 2. 부호를 바꿔요.'
          })]
        },
        {
          id: 3, q: '이차방정식은?', ask: '다음 중 이차방정식인 것만 게이트로 통과시키세요',
          steps: [run({
            doors: 1,
            runners: [
              { v: 'x² = 9', ok: true, opens: 1 },
              { v: '2x = 4', code: 'quadratic-form-miss' },
              { v: 'x + 3 = 7', code: 'quadratic-form-miss' }
            ],
            note: 'x²항이 있어야 이차방정식. x² = 9는 x² − 9 = 0이에요.',
            hint: 'x의 제곱 항이 보이는가?'
          })]
        }
      ]
    },
    /* ============================================================ ② 쉬움 */
    {
      minutes: '3분',
      concept: '곱이 0이면 둘 중 하나는 0. <b>(x−a)(x−b)=0 → x=a 또는 x=b</b>. 문자로 나누면 해를 잃습니다.',
      text: '게이트가 두 개로 늘어섰습니다. 곱해서 끝 항, 더해서 가운데 항이 되는 두 수를 찾으면 문 두 개가 열립니다. <b>양변을 x로 나누고 싶은 유혹</b>이 오는 게이트도 있어요.',
      tip: '문 개수는 신호등이 알려 줍니다. 초록이면 두 개, 노랑이면 하나.',
      recap: '인수분해 → 각 괄호가 0이 되는 값. 0인 해를 버리지 않기.',
      rounds: [
        {
          id: 4, q: 'x² − 5x + 6 = 0', ask: '곱이 6, 합이 5인 두 수를 찾아 모두 보내세요',
          steps: [run({
            doors: 2,
            runners: [
              { v: '2', ok: true, opens: 1 },
              { v: '3', ok: true, opens: 1 },
              { v: '−2', code: 'factor-sum-product' },
              { v: '−3', code: 'factor-sum-product' }
            ],
            note: '곱 6, 합 5인 두 수는 2와 3 → (x−2)(x−3)=0.',
            hint: '2×3=6, 2+3=5.'
          })]
        },
        {
          id: 5, q: 'x² = 3x', ask: '이 방정식의 해를 모두 통과시키세요',
          steps: [run({
            doors: 2, missCode: 'divide-by-x',
            runners: [
              { v: '3', ok: true, opens: 1 },
              { v: '0', ok: true, opens: 1 },
              { v: '−3', code: 'sign-root' }
            ],
            note: 'x² − 3x = 0 → x(x−3)=0 → 0과 3. x로 나누면 0이 사라져요.',
            hint: '양변을 x로 나누면 0인 해가 사라져요. 이항해서 인수분해!'
          })]
        },
        {
          id: 6, q: 'x² + 4x + 4 = 0', ask: '중근 게이트 — 문은 하나뿐입니다',
          steps: [run({
            doors: 1,
            runners: [
              { v: '−2', ok: true, opens: 1 },
              { v: '±2', code: 'double-root-miss' },
              { v: '2', code: 'double-root-miss' }
            ],
            note: '(x+2)²=0이라 해는 −2 하나(중근)예요.',
            hint: '(x+2)² 모양인지 보세요.'
          })]
        }
      ]
    },
    /* ============================================================ ③ 쉬움 */
    {
      minutes: '3분',
      concept: 'x² = k (k>0)이면 <b>x = ±√k</b>. (x−p)² = q면 <b>x = p ± √q</b>.',
      text: '게이트의 문이 <b>± 두 갈래</b>로 갈라집니다. 왼쪽 문은 +, 오른쪽 문은 −. 이번에는 √ 안이 <b>제곱수</b>라 정수로 깔끔하게 벗겨집니다.',
      tip: '± 카드 하나가 두 문을 한 번에 엽니다. 3 하나는 문 하나만 열어요.',
      recap: '제곱을 벗기면 ±. 두 문이에요.',
      rounds: [
        {
          id: 7, q: 'x² = 9', ask: '제곱을 벗긴 값을 통과시키세요',
          steps: [run({
            doors: 2,
            runners: [
              { v: '±3', ok: true, opens: 2 },
              { v: '3', code: 'sqrt-root-omit', opens: 1, note: '3만 보내면 문 하나만 열려요. (−3)²=9도 되니 ±3으로 두 문을 열어요.' },
              { v: '±9', code: 'sqrt-square-value', note: '±9를 제곱하면 81이에요. 9의 제곱근은 ±3이에요.' }
            ],
            note: '제곱을 벗기면 ±가 붙어요. 3과 −3.',
            hint: '3²=9도, (−3)²=9도 된다는 걸 기억해요.'
          })]
        },
        {
          id: 8, q: '(x − 1)² = 4', ask: '제곱을 벗긴 다음 1을 어떻게 할까요?',
          steps: [run({
            doors: 2,
            runners: [
              { v: '3', ok: true, opens: 1 },
              { v: '−1', ok: true, opens: 1 },
              { v: '±2', code: 'complete-square-sign', note: 'x = ±2로 끝내면 1을 더하지 않은 거예요. x − 1 = ±2 → x = 1 ± 2.' },
              { v: '−3', code: 'complete-square-sign', note: 'x − 1 = −2에서 1을 더하면 −1이에요. −3이 아니에요.' }
            ],
            note: 'x − 1 = ±2이니 1을 더해 3과 −1.',
            hint: 'x − 1 = ±2 → x = 1 ± 2.'
          })]
        },
        {
          id: 9, q: 'x² − 2x + 1 = 0', ask: '완전제곱식으로 고쳐서 해를 보내세요',
          steps: [run({
            doors: 1,
            runners: [
              { v: '1', ok: true, opens: 1 },
              { v: '±1', code: 'double-root-miss', note: '(x−1)²=0이라 해는 1 하나(중근)예요. ±1이 아니에요.' },
              { v: '−1', code: 'double-root-miss', note: '(x−1)²=0 → x − 1 = 0 → x = 1. 부호를 바꾸는 게 아니라 1을 넘겨요.' }
            ],
            note: '(x−1)²=0 → x−1=0. 해는 1 하나(중근)예요.',
            hint: 'x²−2x+1 = (x−1)².'
          })]
        }
      ]
    },
    /* ============================================================ ④ 쉬움 */
    {
      minutes: '3분',
      concept: '근의 공식 <b>x = (−b ± √(b²−4ac)) / 2a</b>. 판별식이 제곱수면 √가 정수로 벗겨져요.',
      text: '이번 게이트는 인수분해로 열리지 않습니다. 도로 아래 <b>근의 공식 레버</b>를 당기면 차선이 열리고 공식이 도로에 그려집니다. 이번에는 판별식이 <b>0이나 1, 4</b>라 √가 정수로 깔끔하게 벗겨집니다.',
      tip: '레버를 먼저 당겨야 러너가 출발해요. 레버는 탭 또는 F.',
      recap: '근의 공식 — 분모 2a까지. D가 제곱수면 정수 해로.',
      rounds: [
        {
          id: 10, q: 'x² − 4x + 3 = 0',
          ask: '근의 공식 레버를 당기고, 값을 완성한 러너를 보내세요',
          steps: [
            lev({ a: 1, b: -4, c: 3, D: 4, formula: 'x = (4 ± √4) / 2', note: 'a=1, b=−4, c=3. b²−4ac = 16−12 = 4.' }),
            run({
              doors: 2,
              runners: [
                { v: '1', ok: true, opens: 1 },
                { v: '3', ok: true, opens: 1 },
                { v: '−1', code: 'sign-root' },
                { v: '−3', code: 'sign-root' }
              ],
              note: '√4 = 2이니 (4+2)/2 = 3, (4−2)/2 = 1이에요.',
              hint: '분자 4±2를 분모 2로 나눠요.'
            })
          ]
        },
        {
          id: 11, q: 'x² + 3x + 2 = 0',
          ask: '레버를 당기고 부호를 확인하세요',
          steps: [
            lev({ a: 1, b: 3, c: 2, D: 1, formula: 'x = (−3 ± √1) / 2', note: 'a=1, b=3, c=2. b²−4ac = 9−8 = 1.' }),
            run({
              doors: 2,
              runners: [
                { v: '−1', ok: true, opens: 1 },
                { v: '−2', ok: true, opens: 1 },
                { v: '1', code: 'sign-root' },
                { v: '2', code: 'sign-root' }
              ],
              note: '√1 = 1이니 (−3+1)/2 = −1, (−3−1)/2 = −2예요.',
              hint: '분모 2a. a=1이니 2예요.'
            })
          ]
        },
        {
          id: 12, q: 'x² − 4x + 4 = 0', ask: '레버를 당기고, 문이 몇 개일지 따져 보세요',
          steps: [
            lev({ a: 1, b: -4, c: 4, D: 0, formula: 'x = (4 ± √0) / 2', note: 'a=1, b=−4, c=4. b²−4ac = 16−16 = 0.' }),
            run({
              doors: 1,
              runners: [
                { v: '2', ok: true, opens: 1 },
                { v: '±2', code: 'double-root-miss', note: '(x−2)²=0이라 해는 2 하나(중근)예요. ±2가 아니에요.' },
                { v: '−2', code: 'double-root-miss', note: '(x−2)²=0 → x − 2 = 0 → x = 2. 부호를 바꾸는 게 아니라 2를 넘겨요.' }
              ],
              note: 'D = 0이면 √0 = 0. 해는 2 하나(중근)예요.',
              hint: 'D=0이면 중근 하나.'
            })
          ]
        }
      ]
    },
    /* ============================================================ ⑤ 쉬움 */
    {
      minutes: '4분',
      concept: 'D = b² − 4ac. <b>D>0 두 해 · D=0 중근 하나 · D<0 실수 해 없음</b>.',
      text: '보스 구간입니다. 게이트 세 개가 이어지고, <b>신호등의 문 개수를 먼저 정해야</b> 문이 움직입니다. 판별식의 부호만 보고 문 개수를 고르세요.',
      tip: '문 개수를 고르면 신호등이 켜져요. 0 · 1 · 2 키로도 고를 수 있습니다.',
      recap: '판별식이 해의 개수를 정한다. 실수 해가 없으면 문도 없다.',
      rounds: [
        {
          id: 13, q: 'x² − 2x + 3 = 0', ask: '판별식을 계산해 문 개수를 먼저 정하세요',
          steps: [sig({
            answer: 0, code: 'discriminant-negative',
            note: 'D = 4 − 12 = −8 < 0. 실수 해가 없어 문이 닫혀요.'
          })]
        },
        {
          id: 14, q: 'x² − 2x + k = 0 이 중근', ask: '중근이면 문이 몇 개일까요? 그다음 k를 찾으세요',
          steps: [
            sig({ answer: 1, code: 'discriminant-zero', note: '중근이면 D=0, 문 하나예요.' }),
            run({
              doors: 1,
              runners: [
                { v: 'k = 1', ok: true, opens: 1 },
                { v: 'k = 2', code: 'discriminant-param' },
                { v: 'k = 4', code: 'discriminant-param' }
              ],
              note: 'D = 4 − 4k = 0 → k = 1.',
              hint: 'D=4−4k를 0으로 놓아요.'
            })
          ]
        },
        {
          id: 15, q: '합 = 6, 곱 = 8', ask: '합이 6, 곱이 8인 두 수 — 두 수를 함께 든 러너를 보내세요',
          steps: [run({
            doors: 2,
            runners: [
              { v: '2와 4', ok: true, opens: 2 },
              { v: '1과 8', code: 'sum-product-eq', note: '1×8=8은 맞지만 1+8=9예요. 합이 6이 되는 두 수를 찾아요.' },
              { v: '−2와 −4', code: 'sum-product-eq', note: '(−2)×(−4)=8은 맞지만 (−2)+(−4)=−6이에요. 합이 6이 되려면 둘 다 양수예요.' }
            ],
            note: 'x² − 6x + 8 = 0을 풀면 2와 4예요.',
            hint: 'x² − (합)x + (곱) = 0.'
          })]
        }
      ]
    }
  ];

  function makeEasy(st, i) {
    var e = EASY[i];
    var out = {};
    Object.keys(st).forEach(function (k) { out[k] = st[k]; });
    if (e) {
      ['rounds', 'minutes', 'tip', 'guide', 'text', 'concept', 'recap'].forEach(function (k) {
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

  /* ------------------------------------------------- 무한·타임어택 생성기 */
  /* 캠페인 16문항의 수치 규칙만 바꿔 같은 조작으로 계속 풀 수 있게 한다. */
  var SUM = [[2, 3], [1, 4], [2, 5], [3, 4], [1, 6], [2, 6], [3, 5], [1, 7], [4, 5], [2, 7]];
  var DBL = [1, 2, 3, 4, 5];
  /* 중근 조건 k 문제 — 계수 2d를 주고 k = d² (D = (2d)² − 4k = 0).
     (2026-12-24 정정: 예전에는 (A+B)를 계수, A·B를 k로 지어 D=0이 되지 않았다 —
      x² − 9x + k에 k=20(실제 20.25), x² − 3x + k에 k=2(실제 2.25).) */
  var PARAM_D = [4, 5, 6, 7, 8];

  function pick(a, rnd) { return a[Math.floor(rnd() * a.length) % a.length]; }
  function rint(n, rnd) { return Math.floor(rnd() * n); }

  function mstr(n) { return n < 0 ? '−' + Math.abs(n) : String(n); }
  /* 숫자·기호 끝말에 맞는 조사 — '2을'·'±3로'·'1예요' 같은 조사 오류를 막는다.
     숫자는 읽는 소리대로(영 일 삼 육 칠 팔=받침 있음, 1·7·8은 ㄹ받침) 고른다. */
  function jong(s) {
    s = String(s);
    if (!s) return 0;
    var ch = s.charAt(s.length - 1), c = s.charCodeAt(s.length - 1);
    if (c >= 0x30 && c <= 0x39) {
      if ('178'.indexOf(ch) >= 0) return 8;   /* 일·칠·팔 — ㄹ받침 */
      return '036'.indexOf(ch) >= 0 ? 1 : 0;   /* 영·삼·육 — 받침 있음, 나머지(이·사·오·구)는 없음 */
    }
    if (c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28;
    return 0;
  }
  function jos(s, afterC, afterV) { return s + (jong(s) ? afterC : afterV); }
  function josRo(s) { var j = jong(s); return s + (j && j !== 8 ? '으로' : '로'); }
  function eq2(p, q) {
    /* x² − (p+q)x + pq = 0 을 기호로 */
    var s = p + q, pr = p * q;
    var mid = (s === 0) ? '' : (s === 1 ? ' − x' : ' − ' + mstr(s) + 'x');
    if (s < 0) mid = ' + ' + mstr(-s) + 'x';
    var last = pr === 0 ? '' : (pr > 0 ? ' + ' + pr : ' − ' + Math.abs(pr));
    return 'x²' + mid + last + ' = 0';
  }

  /* ---- 1단계(쉬움) 생성 풀 — 작은 정수 해·제곱수 근·간단한 판별식만 ---- */
  var ESUM = [[2, 3], [1, 4], [2, 4], [3, 4], [1, 5], [2, 5], [1, 6], [3, 5]];
  var ESQ = [[1, 2], [2, 3], [3, 2], [4, 3], [2, 2], [3, 3]];
  var EPARAM_D = [3, 4, 5];

  function genEasyRound(level, rnd) {
    var pool = ['product', 'paren', 'sqrt', 'square', 'double'];
    if (level >= 1) pool.push('double', 'nodisc', 'positive');
    if (level >= 2) pool.push('param', 'square');
    var kind = pick(pool, rnd);

    if (kind === 'product' || kind === 'paren') {
      var pr = pick(ESUM, rnd), p = pr[0], q = pr[1];
      if (rnd() < 0.5) { var t = p; p = q; q = t; }
      var qq = kind === 'paren' ? '(x − ' + p + ')(x − ' + q + ') = 0' : 'x² − ' + (p + q) + 'x + ' + (p * q) + ' = 0';
      return {
        q: qq,
        ask: '곱과 합을 보고 두 해를 모두 보내세요',
        steps: [run({
          doors: 2,
          runners: [
            { v: mstr(p), ok: true, opens: 1 },
            { v: mstr(q), ok: true, opens: 1 },
            { v: mstr(-p), code: 'sign-root' },
            { v: mstr(-q), code: 'sign-root' }
          ],
          note: '곱 ' + (p * q) + ', 합 ' + (p + q) + '인 두 수는 ' + jos(p, '과', '와') + ' ' + q + '.',
          hint: '곱이 끝 항, 합이 가운데 항.'
        })]
      };
    }

    if (kind === 'sqrt') {
      /* x² = k — 제곱수만: 해는 ±정수 */
      var ks = pick([4, 9, 16, 25], rnd), rt = Math.round(Math.sqrt(ks));
      return {
        q: 'x² = ' + ks,
        ask: '제곱을 벗긴 값을 통과시키세요',
        steps: [run({
          doors: 2,
          runners: [
            { v: '±' + rt, ok: true, opens: 2 },
            { v: String(rt), code: 'sqrt-root-omit', opens: 1, note: rt + '만 보내면 문 하나만 열려요. (−' + rt + ')²=' + ks + '도 되니 ' + josRo('±' + rt) + ' 두 문을 열어요.' },
            { v: '±' + ks, code: 'sqrt-square-value', note: josRo('±' + ks) + ' 제곱하면 ' + jos(ks * ks, '이에요', '예요') + '. ' + ks + '의 제곱근은 ' + jos('±' + rt, '이에요', '예요') + '.' }
          ],
          note: '제곱을 벗기면 ±' + rt + '.',
          hint: '(−)를 제곱해도 같은 수예요.'
        })]
      };
    }

    if (kind === 'square') {
      var sq = pick(ESQ, rnd), pa = sq[0], s = sq[1], r = s * s;
      var hi = pa + s, lo = pa - s;
      return {
        q: '(x − ' + pa + ')² = ' + r,
        ask: 'p를 더해 두 해를 완성하세요',
        steps: [run({
          doors: 2,
          runners: [
            { v: mstr(hi), ok: true, opens: 1 },
            { v: mstr(lo), ok: true, opens: 1 },
            { v: '±' + s, code: 'complete-square-sign', note: 'x = ' + josRo('±' + s) + ' 끝내면 ' + jos(pa, '을', '를') + ' 더하지 않은 거예요. x − ' + pa + ' = ±' + s + ' → x = ' + pa + ' ± ' + s + '.' },
            { v: mstr(-hi), code: 'complete-square-sign', note: 'x − ' + pa + ' = ±' + s + '에서 두 해는 ' + mstr(hi) + ', ' + jos(mstr(lo), '이에요', '예요') + '.' }
          ],
          note: 'x − ' + pa + ' = ±' + s + ' → x = ' + mstr(hi) + ', ' + jos(mstr(lo), '이에요', '예요') + '.',
          hint: 'x − ' + pa + ' = ±' + s + '.'
        })]
      };
    }

    if (kind === 'double') {
      var d = pick([1, 2, 3, 4], rnd);
      return {
        q: 'x² + ' + (2 * d) + 'x + ' + (d * d) + ' = 0',
        ask: '중근 게이트 — 문은 하나입니다',
        steps: [run({
          doors: 1,
          runners: [
            { v: mstr(-d), ok: true, opens: 1 },
            { v: '±' + d, code: 'double-root-miss', note: '(x + ' + d + ')² = 0이라 해는 ' + mstr(-d) + ' 하나(중근)예요.' },
            { v: mstr(d), code: 'double-root-miss', note: '(x + ' + d + ')² = 0 → x = ' + mstr(-d) + '. 부호를 바꿔요.' }
          ],
          note: '(x + ' + d + ')² = 0. 해는 ' + mstr(-d) + ' 하나.',
          hint: '완전제곱식인지 보세요.'
        })]
      };
    }

    if (kind === 'nodisc') {
      var c = pick([2, 3], rnd);
      return {
        q: 'x² − 2x + ' + c + ' = 0',
        ask: '판별식을 보고 문 개수를 정하세요',
        steps: [sig({
          answer: 0, code: 'discriminant-negative',
          note: 'D = 4 − ' + (4 * c) + ' < 0. 실수 해가 없어요.'
        })]
      };
    }

    if (kind === 'positive') {
      /* D = (p−q)² > 0 — 서로 다른 두 해, 문 두 개(초록) */
      var pr3 = pick(ESUM, rnd), A3 = pr3[0], B3 = pr3[1];
      var D3 = (A3 - B3) * (A3 - B3);
      return {
        q: 'x² − ' + (A3 + B3) + 'x + ' + (A3 * B3) + ' = 0',
        ask: '판별식을 보고 문 개수를 정하세요',
        steps: [sig({
          answer: 2, code: 'discriminant-positive',
          note: 'D = ' + (A3 + B3) + '² − 4×' + (A3 * B3) + ' = ' + D3 + ' > 0. 서로 다른 두 해, 문 두 개예요.'
        })]
      };
    }

    /* 중근 조건: x² − 2d x + k = 0 → D = 4d² − 4k = 0 → k = d² */
    var dE = pick(EPARAM_D, rnd), bE = 2 * dE, kE = dE * dE;
    return {
      q: 'x² − ' + bE + 'x + k = 0 이 중근',
      ask: '중근이면 문이 몇 개? 그다음 k를 찾으세요',
      steps: [
        sig({ answer: 1, code: 'discriminant-zero', note: 'D=0이면 문 하나(중근).' }),
        run({
          doors: 1,
          runners: [
            { v: 'k = ' + kE, ok: true, opens: 1 },
            { v: 'k = ' + bE, code: 'discriminant-param', note: 'D = ' + bE + '² − 4k = 0 → 4k = ' + (bE * bE) + ' → k = ' + jos(kE, '이에요', '예요') + '.' },
            { v: 'k = ' + dE, code: 'discriminant-param', note: 'D = ' + bE + '² − 4k = 0 → k = ' + jos(kE, '이에요', '예요') + '. 중근의 값과 k를 헷갈리지 마세요.' }
          ],
          note: 'D = ' + bE + '² − 4k = 0 → k = ' + kE + '.',
          hint: 'D를 0으로 놓고 k를 풀어요.'
        })
      ]
    };
  }

  /* level 0~2 — easy=true 이면 1단계(쉬움) 생성 풀(작은 정수 해·제곱수·간단한 판별식) */
  function genRound(level, rnd, easy) {
    rnd = rnd || Math.random;
    level = Math.max(0, Math.min(2, level | 0));
    if (easy) return genEasyRound(level, rnd);
    var pool = ['product', 'paren', 'sqrt', 'square', 'double'];
    if (level >= 1) pool.push('square', 'sqrt', 'positive');
    if (level >= 2) pool.push('nodisc', 'param');
    var kind = pick(pool, rnd);

    if (kind === 'product' || kind === 'paren') {
      var pr = pick(SUM, rnd), p = pr[0], q = pr[1];
      if (rnd() < 0.5) { var t = p; p = q; q = t; }
      var qq = kind === 'paren' ? '(' + (p < 0 ? 'x + ' + Math.abs(p) : 'x − ' + p) + ')(' + (q < 0 ? 'x + ' + Math.abs(q) : 'x − ' + q) + ') = 0' : eq2(p, q);
      return {
        q: qq,
        ask: '곱과 합을 보고 두 해를 모두 보내세요',
        steps: [run({
          doors: 2,
          runners: [
            { v: mstr(p), ok: true, opens: 1 },
            { v: mstr(q), ok: true, opens: 1 },
            { v: mstr(-p), code: 'sign-root' },
            { v: mstr(-q), code: 'sign-root' }
          ],
          note: '곱 ' + (p * q) + ', 합 ' + (p + q) + '인 두 수는 ' + jos(p, '과', '와') + ' ' + q + '.',
          hint: '곱이 끝 항, 합이 가운데 항.'
        })]
      };
    }

    if (kind === 'sqrt') {
      /* x² = k — 답은 ±√k, √k는 가장 간단한 꼴로 적는다(√8=2√2, √12=2√3) */
      var ks = pick([5, 6, 8, 10, 12], rnd);
      var simp = ks === 8 ? '2√2' : (ks === 12 ? '2√3' : '√' + ks);
      return {
        q: 'x² = ' + ks,
        ask: '제곱을 벗긴 값을 통과시키세요',
        steps: [run({
          doors: 2,
          runners: [
            { v: '±' + simp, ok: true, opens: 2 },
            { v: simp, code: 'sqrt-root-omit', opens: 1 },
            { v: '±' + ks, code: 'sqrt-square-value' }
          ],
          note: '제곱을 벗기면 ±' + simp + '.',
          hint: '(−)를 제곱해도 같은 수예요.'
        })]
      };
    }

    if (kind === 'square') {
      var pa = pick(DBL, rnd), r = pick([2, 3, 5, 6], rnd);
      var rs = r === 6 ? '√6' : '√' + r;
      return {
        q: '(x − ' + pa + ')² = ' + r,
        ask: 'p를 더해 두 해를 완성하세요',
        steps: [run({
          doors: 2,
          runners: [
            { v: pa + ' ± ' + rs, ok: true, opens: 2 },
            { v: pa + ' + ' + rs, code: 'sqrt-root-omit', opens: 1, note: 'x − ' + pa + ' = ±' + rs + '이니 ' + jos(pa + ' ± ' + rs, '이에요', '예요') + '. +만 보내면 문 하나만 열려요.' },
            { v: '−' + pa + ' ± ' + rs, code: 'complete-square-sign', note: '(x − ' + pa + ')² = ' + r + ' → x = ' + pa + ' ± ' + rs + '. ' + jos(pa, '을', '를') + ' 빼는 게 아니라 더해요.' }
          ],
          note: 'x = ' + pa + ' ± ' + rs + '.',
          hint: 'x − ' + pa + ' = ±' + rs + '.'
        })]
      };
    }

    if (kind === 'double') {
      var d = pick(DBL, rnd);
      return {
        q: 'x² + ' + (2 * d) + 'x + ' + (d * d) + ' = 0',
        ask: '중근 게이트 — 문은 하나입니다',
        steps: [run({
          doors: 1,
          runners: [
            { v: mstr(-d), ok: true, opens: 1 },
            { v: '±' + d, code: 'double-root-miss' },
            { v: mstr(d), code: 'double-root-miss', note: '(x + ' + d + ')² = 0 → x = ' + mstr(-d) + '. 부호를 바꿔요.' }
          ],
          note: '(x ' + (d > 0 ? '+ ' + d : '− ' + Math.abs(d)) + ')² = 0. 해는 ' + mstr(-d) + ' 하나.',
          hint: '완전제곱식인지 보세요.'
        })]
      };
    }

    if (kind === 'nodisc') {
      var c = pick([2, 3, 4, 5], rnd);
      return {
        q: 'x² − 2x + ' + c + ' = 0',
        ask: '판별식을 보고 문 개수를 정하세요',
        steps: [sig({
          answer: 0, code: 'discriminant-negative',
          note: 'D = 4 − ' + (4 * c) + ' < 0. 실수 해가 없어요.'
        })]
      };
    }

    if (kind === 'positive') {
      /* D = (p−q)² > 0 — 서로 다른 두 해, 문 두 개(초록) */
      var pr4 = pick(SUM, rnd), A4 = pr4[0], B4 = pr4[1];
      var D4 = (A4 - B4) * (A4 - B4);
      return {
        q: 'x² − ' + (A4 + B4) + 'x + ' + (A4 * B4) + ' = 0',
        ask: '판별식을 보고 문 개수를 정하세요',
        steps: [sig({
          answer: 2, code: 'discriminant-positive',
          note: 'D = ' + (A4 + B4) + '² − 4×' + (A4 * B4) + ' = ' + D4 + ' > 0. 서로 다른 두 해, 문 두 개예요.'
        })]
      };
    }

    /* 중근 조건: x² − 2d x + k = 0 → D = 4d² − 4k = 0 → k = d² */
    var dN = pick(PARAM_D, rnd), bN = 2 * dN, kN = dN * dN;
    return {
      q: 'x² − ' + bN + 'x + k = 0 이 중근',
      ask: '중근이면 문이 몇 개? 그다음 k를 찾으세요',
      steps: [
        sig({ answer: 1, code: 'discriminant-zero', note: 'D=0이면 문 하나(중근).' }),
        run({
          doors: 1,
          runners: [
            { v: 'k = ' + kN, ok: true, opens: 1 },
            { v: 'k = ' + bN, code: 'discriminant-param' },
            { v: 'k = ' + dN, code: 'discriminant-param' }
          ],
          note: 'D = ' + bN + '² − 4k = 0 → k = ' + kN + '.',
          hint: 'D를 0으로 놓고 k를 풀어요.'
        })
      ]
    };
  }

  global.QUAD = {
    GAME: GAME, CODES: CODES, STAGES: STAGES, genRound: genRound,
    STAGES_EASY: STAGES_EASY, TOTAL_EASY: TOTAL_EASY, stagesFor: stagesFor, tierInfo: tierInfo, tiers: LEVELS,
    TOTAL: STAGES.reduce(function (n, s) { return n + s.rounds.length; }, 0)
  };
})(window);
