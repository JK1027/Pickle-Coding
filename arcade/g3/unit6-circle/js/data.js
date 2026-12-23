/* ==========================================================================
   arcade/g3/unit6-circle/js/data.js — 「원의 성질 레이저 공방」
   중3 수학 Ⅵ단원 · 원의 성질
   --------------------------------------------------------------------------
   설계 원본: arcade/docs/grade3-plan.md §1장(공통 기준) · §3.6(Ⅵ단원)
   · 5스테이지 13문항(① 1~3 · ② 4~5 · ③ 6~8 · ④ 9~11 · ⑤ 12~13)
     §3.6 문제표의 문제·정답·대표 오답·오개념·피드백을 그대로 옮겼다.
   · 난이도: 2단계(도전)=아래 STAGES 원본 13문항 / 1단계(쉬움)=STAGES_EASY 11문항(개념 확인, 보스 1문항)
   · 오개념 코드 11종은 MISCONCEPTIONS(별칭 CODES)에 코드표 그대로 옮겼다.
   · 한 문제 = 한 라운드. 조작 유형(type)
       'perp'    수선 내리기(중심 O에서 현에 수직) → 길이/성질 보기 고르기
       'nail'    수직 못을 접점에 박기 → 길이 보기 고르기
       'reflect' 각도 리플렉터·접현각 게이지 — 광선을 돌려 목표 각도를 만들고 발사
       'pick'    원 위 도형을 보고 보기 고르기
   · scene 은 art.js 가 원 위 좌표를 계산하는 설계도다.
   ========================================================================== */
(function (global) {
  'use strict';

  var GAME = {
    id: 'circle-laser',
    unit: 6,
    title: '원의 성질 레이저 공방',
    subtitle: '중3 수학 Ⅵ단원 · 원의 성질',
    saveKey: 'arcade.g3.6.circle-laser.save'
  };

  /* ------------------------------------------------- 오개념 코드 11종 (3.6) */
  var MISCONCEPTIONS = {
    'chord-half-miss': {
      label: '현의 반쪽과 전체를 바꿈',
      note: '수선이 현을 이등분해요.',
      line: '오늘은 <b>수선이 현을 이등분해 반쪽을 두 배</b> 하는 것만 짚어 주세요.'
    },
    'chord-bisect-prop': {
      label: '수선이 현을 이등분함을 모름',
      note: '수선의 발은 현의 중점이에요.',
      line: '오늘은 <b>중심에서 현에 내린 수선의 발은 현의 중점</b>이라는 것만 짚어 주세요.'
    },
    'tangent-perp-miss': {
      label: '접선과 반지름의 관계를 모름',
      note: '접선은 반지름과 수직이에요.',
      line: '오늘은 <b>접선은 접점에서 반지름과 수직</b>이라는 것만 판서해 주세요.'
    },
    'tangent-length-miss': {
      label: '두 접선의 길이가 다르다고 봄',
      note: '한 점에서 그은 접선은 길이가 같아요.',
      line: '오늘은 <b>한 점에서 그은 두 접선의 길이가 같다</b>는 것만 짚어 주세요.'
    },
    'inscribed-half-miss': {
      label: '원주각과 중심각의 배수를 반대로',
      note: '원주각은 중심각의 절반이에요.',
      line: '오늘은 <b>원주각은 중심각의 절반</b>이라는 것만 다시 짚어 주세요.'
    },
    'same-arc-miss': {
      label: '같은 호의 원주각을 다르게 봄',
      note: '같은 호면 원주각이 같아요.',
      line: '오늘은 <b>같은 호에 대한 원주각은 크기가 같다</b>는 것만 확인해 주세요.'
    },
    'semicircle-miss': {
      label: '반원의 원주각을 180°로',
      note: '원주각은 90°예요.',
      line: '오늘은 <b>반원의 원주각은 90°</b>라는 것만 짚어 주세요.'
    },
    'cyclic-quad-miss': {
      label: '내접사각형의 마주 보는 각을 같다고 봄',
      note: '마주 보는 각의 합은 180°예요.',
      line: '오늘은 <b>내접사각형의 마주 보는 두 각의 합은 180°</b>만 판서해 주세요.'
    },
    'thales-miss': {
      label: '90° 원주각의 변을 지름으로 못 봄',
      note: '반원의 원주각이 90°이면 빗변은 지름이에요.',
      line: '오늘은 <b>90° 원주각의 빗변은 지름</b>이라는 것만 짚어 주세요.'
    },
    'tangent-chord-miss': {
      label: '접현각을 원주각의 절반으로 봄',
      note: '접현각은 그 현의 원주각과 같아요.',
      line: '오늘은 <b>접현각은 그 현이 만드는 원주각과 같다</b>는 것만 확인해 주세요.'
    },
    'tangent-quad-angle': {
      label: '접선 사각형의 각 합을 못 씀',
      note: '접점의 두 각이 90°씩이에요.',
      line: '오늘은 <b>접선 사각형에서 90°+90°+P+O=360°</b>만 함께 세어 보게 해 주세요.'
    }
  };
  var CODES = MISCONCEPTIONS;

  function ch(t, v) { return { t: t, v: v === undefined ? t : v }; }

  /* ------------------------------------------------------------ 스테이지 */
  var STAGES = [
    /* ================================================================ ① */
    {
      id: 's1', badge: '①', name: '원의 현', short: '현',
      concept: '중심에서 현에 내린 <b>수선은 현을 이등분</b>해요. 반지름 · 현의 반쪽 · 거리는 직각삼각형을 이뤄요(3 : 4 : 5).',
      text: '크림빛 천문대의 원형 경기장에 원이 떠 있습니다. 현 AB 위로 중심 O에서 수선을 내리면 현이 반으로 접히며 직각삼각형이 드러나요. 반지름과 거리를 보고 <b>현의 길이</b>를 구하세요.',
      tip: 'O에서 손가락으로 <b>수선</b>을 끌어 현에 수직으로 내리세요. 이어서 길이 보기를 고릅니다. ← → 로도 조준할 수 있어요.',
      recap: '수선은 현을 이등분. 반지름 5, 거리 3 → 반쪽 4, 현 8.',
      minutes: '3분',
      rounds: [
        {
          id: 1, q: '반지름 5 · 거리 3 → 현 AB',
          prompt: '<b>반지름 5</b>, 중심에서 현까지 <b>거리 3</b> — 현 AB의 길이는?',
          promptAfter: '수선이 현을 이등분! 반쪽 AH를 구해 <b>현 전체</b>의 길이를 고르세요.',
          type: 'perp',
          scene: { kind: 'chord', r: 5, d: 3, mode: 'chord' },
          choices: [ch('4'), ch('8'), ch('10')], answer: 1,
          code: 'chord-half-miss',
          feedback: '수선이 현을 <b>이등분</b>해요. 반쪽이 4이니 전체는 8.',
          hint: '5² − 3² = 16, 반쪽은 4. 전체는 그 두 배예요.',
          note: '수선이 현을 이등분 — 반쪽 4, 전체 8.'
        },
        {
          id: 2, q: '지름 10 · 현 8 → 중심까지 거리',
          prompt: '<b>지름 10</b>인 원에서 현이 <b>8</b> — 중심에서 현까지 거리는?',
          promptAfter: '반지름 5, 현의 반쪽 4 — <b>중심에서 현까지 거리</b>는?',
          type: 'perp',
          scene: { kind: 'chord', r: 5, d: 3, mode: 'distance', chordLabel: '8' },
          choices: [ch('3'), ch('4'), ch('5')], answer: 0,
          code: 'chord-half-miss',
          feedback: '반지름 5, 현의 반쪽 4 → 3 : 4 : 5.',
          hint: '지름 10 → 반지름 5. 현 8의 반쪽은 4예요.',
          note: '3 : 4 : 5 직각삼각형 — 거리 3.'
        },
        {
          id: 3, q: '수선은 현을?',
          prompt: '중심에서 현에 내린 <b>수선</b>은 현을 어떻게 할까요?',
          promptAfter: '수선의 발이 현의 어디에 닿았나요? 반쪽 두 개를 비교하세요.',
          type: 'perp',
          scene: { kind: 'chord', r: 5, d: 3, mode: 'bisect' },
          choices: [ch('이등분한다'), ch('이등분하지 않는다')], answer: 0,
          code: 'chord-bisect-prop',
          feedback: '수선의 발이 현의 중점이 돼요.',
          hint: '반쪽 두 개의 눈금이 같은지 비교해 보세요.',
          note: '수선의 발 = 현의 중점 → 이등분.'
        }
      ]
    },

    /* ================================================================ ② */
    {
      id: 's2', badge: '②', name: '원의 접선', short: '접선',
      concept: '접선은 접점을 지나는 <b>반지름과 수직</b>. 한 점에서 그은 <b>두 접선의 길이는 같아요</b>.',
      text: '접선 공방입니다. 원 위의 접점 A에 반지름 OA가 닿아 있고, 곧게 뻗은 접선이 지나갑니다. A에서 <b>수직 못</b>을 박아 각을 맞히고, 외부점 P에서 그은 두 접선의 길이를 재세요.',
      tip: '접점 A에서 광선을 돌려 <b>접선과 90°</b>가 되게 맞추고 [발사]. 두 번째 문제는 <b>못</b>을 접점 B로 끌어다 놓습니다.',
      recap: '접선 ⊥ 반지름, 외부점에서 그은 두 접선의 길이는 같아요.',
      minutes: '4분',
      rounds: [
        {
          id: 4, q: '접선과 반지름이 이루는 각',
          prompt: '접선과 접점을 지나는 <b>반지름</b>이 이루는 각은?',
          type: 'reflect',
          scene: { kind: 'tangentNail' },
          target: 90, tol: 4, fold: 'none',
          code: 'tangent-perp-miss',
          feedback: '접선은 접점에서 반지름과 <b>수직</b>이에요.',
          hint: '접선을 따라 반대쪽(180°)이 아니라, 반지름 쪽으로 수직인 90°예요.',
          note: '접선 ⊥ 반지름 — 90°. 수직 못이 박혔어요.'
        },
        {
          id: 5, q: 'PA = 6 → PB',
          prompt: '외부점 P에서 그은 두 접선 PA, PB — <b>PA = 6</b>일 때 PB는?',
          promptAfter: '한 점에서 그은 두 접선 — <b>PB</b>의 길이는?',
          type: 'nail',
          scene: { kind: 'twoTangents', ratio: 1.72, paLabel: '6' },
          choices: [ch('6'), ch('12'), ch('3')], answer: 0,
          code: 'tangent-length-miss',
          feedback: '한 점에서 그은 두 접선의 길이는 같아요.',
          hint: '직각삼각형 POA와 POB는 빗변 PO가 같고 다른 한 변이 반지름으로 같아 합동이에요.',
          note: '두 접선의 길이는 같아요 — PB = 6.'
        }
      ]
    },

    /* ================================================================ ③ */
    {
      id: 's3', badge: '③', name: '원주각의 성질', short: '원주각',
      concept: '원주각은 같은 호의 <b>중심각의 절반</b>. 같은 호에 대한 원주각은 크기가 모두 같아요.',
      text: '천문대 돔이 열리고 리플렉터가 켜집니다. 중심각 80° 광선이 원주 위의 점 C로 넘어가면 정확히 <b>절반 40°</b>로 접혀요. 손가락으로 광선을 돌려 접히는 각도를 맞히세요.',
      tip: '점에서 광선을 <b>끌어 돌려</b> 각도를 맞추고 [발사]·Enter. ← → 로 5°씩, Shift와 함께면 1°씩 움직여요.',
      recap: '원주각 = 중심각 ÷ 2. 같은 호의 원주각은 모두 같아요.',
      minutes: '4분',
      rounds: [
        {
          id: 6, q: '∠AOB = 80° → ∠ACB',
          prompt: '<b>∠AOB = 80°</b> — 호 AB에 대한 원주각 <b>∠ACB</b>는?',
          type: 'reflect',
          scene: { kind: 'half', central: 80 },
          target: 40, tol: 4, fold: 'half',
          code: 'inscribed-half-miss',
          feedback: '원주각은 중심각의 <b>절반</b>이에요.',
          hint: '80°를 정확히 반으로 접어요.',
          note: '중심각 80° → 원주각 40°. 광선이 절반으로 접혔어요.'
        },
        {
          id: 7, q: '원주각 35° → 중심각',
          prompt: '원주각이 <b>35°</b> — 같은 호의 <b>중심각</b>은?',
          type: 'reflect',
          scene: { kind: 'double', inscribed: 35 },
          target: 70, tol: 4, fold: 'double',
          code: 'inscribed-half-miss',
          feedback: '중심각은 원주각의 <b>두 배</b>예요.',
          hint: '중심각은 원주각의 두 배예요. 반으로 줄이지 말고요.',
          note: '원주각 35° → 중심각 70°. 광선이 두 배로 펼쳐졌어요.'
        },
        {
          id: 8, q: '같은 호의 두 원주각 40°와 x',
          prompt: '같은 호에 대한 두 원주각이 <b>40°</b>와 <b>x</b> — x는?',
          type: 'reflect',
          scene: { kind: 'sameArc', angle: 40 },
          target: 40, tol: 4, fold: 'same',
          code: 'same-arc-miss',
          feedback: '같은 호의 원주각은 크기가 모두 같아요.',
          hint: '두 원주각의 꼭짓점 C와 D가 같은 호 AB를 바라봐요.',
          note: '같은 호 → 원주각이 같아요 — x = 40°.'
        }
      ]
    },

    /* ================================================================ ④ */
    {
      id: 's4', badge: '④', name: '원주각의 활용', short: '활용',
      concept: '지름이 만드는 <b>반원의 원주각은 90°</b>. 원에 내접한 사각형은 <b>마주 보는 각의 합이 180°</b>. 90° 원주각의 빗변은 지름.',
      text: '원주각의 활용 구역입니다. 지름 위 반원, 원에 내접한 사각형, 90° 원주각 삼각형이 차례로 놓입니다. 각을 판정하고, 90°가 가리키는 변을 찾으세요.',
      tip: '점에서 점으로 광선을 돌려 각도를 맞추고 [발사]. 마지막 문제는 보기에서 고릅니다.',
      recap: '반원의 원주각 90°, 내접사각형의 마주 보는 각 합 180°, 90°의 빗변은 지름.',
      minutes: '4분',
      rounds: [
        {
          id: 9, q: '반원에 대한 원주각',
          prompt: '<b>반원</b>에 대한 원주각 <b>∠ACB</b>는?',
          type: 'reflect',
          scene: { kind: 'semicircle' },
          target: 90, tol: 4, fold: 'half',
          code: 'semicircle-miss',
          feedback: '지름이 만드는 중심각은 180°, 그 절반이 90°.',
          hint: '지름 AB가 만드는 중심각은 180°예요.',
          note: '반원의 원주각 = 90°. 180°의 절반이에요.'
        },
        {
          id: 10, q: '내접사각형 ∠A=110° → ∠C',
          prompt: '원에 내접한 사각형에서 <b>∠A = 110°</b> — 마주 보는 <b>∠C</b>는?',
          type: 'reflect',
          scene: { kind: 'cyclic', aAngle: 110 },
          target: 70, tol: 4, fold: 'supp',
          code: 'cyclic-quad-miss',
          feedback: '마주 보는 두 각의 합은 180°예요.',
          hint: '마주 보는 ∠A와 ∠C의 합은 180°예요.',
          note: '110° + 70° = 180°. 마주 보는 각의 합.'
        },
        {
          id: 11, q: '∠BAC = 90° → 변 BC',
          prompt: '<b>∠BAC = 90°</b>인 삼각형이 원에 내접 — 변 <b>BC</b>는?',
          type: 'pick',
          scene: { kind: 'thales' },
          choices: [ch('지름'), ch('반지름'), ch('현 (지름 아님)')], answer: 0,
          code: 'thales-miss',
          feedback: '반원의 원주각이 90°이니 BC는 지름이에요.',
          hint: '원주각 90°는 반원을 바라봐요. 빗변이 원의 중심을 지나요.',
          note: '90° 원주각의 빗변은 지름 — BC.'
        }
      ]
    },

    /* ================================================================ ⑤ */
    {
      id: 's5', badge: '⑤', name: '보스 · 접현각', short: '접현각',
      boss: true, bossName: '접현각 문지기',
      concept: '접선과 현이 이루는 <b>접현각</b>은 그 현이 만드는 <b>원주각과 같아요</b>. 접선 사각형의 각의 합은 360°.',
      text: '마지막 접현각 공방입니다. 접선 AT와 현 AB 사이의 각 50°가 그 현의 원주각 ∠ACB와 같아지는 순간 문이 열립니다. 두 접선이 60°를 이루는 사각형의 ∠AOB도 맞히세요.',
      tip: '접현각 게이지와 원주각이 <b>같은 값</b>이 되게 광선을 돌리세요. 두 값이 동시에 켜지면 문이 열립니다.',
      recap: '접현각 = 그 현의 원주각. 접선 사각형에서 90+90+P+O=360.',
      minutes: '5분',
      rounds: [
        {
          id: 12, q: '접현각 50° → 원주각 ∠ACB',
          prompt: '접선 AT와 현 AB의 각이 <b>50°</b> — 호 AB의 원주각 <b>∠ACB</b>는?',
          type: 'reflect',
          scene: { kind: 'tangentChord', angle: 50 },
          target: 50, tol: 4, fold: 'eq',
          code: 'tangent-chord-miss',
          feedback: '접현각은 그 현이 만드는 원주각과 같아요.',
          hint: '접현각만큼 원주각이 커요. 절반이 아니에요.',
          note: '접현각 50° = 원주각 50°. 두 값이 나란히 켜졌어요.'
        },
        {
          id: 13, q: '두 접선 60° → ∠AOB',
          prompt: '두 접선 PA, PB가 <b>60°</b>를 이룰 때 <b>∠AOB</b>는?',
          type: 'reflect',
          scene: { kind: 'tangentQuad', pAngle: 60 },
          target: 120, tol: 4, fold: 'quad',
          code: 'tangent-quad-angle',
          feedback: '사각형 PAOB에서 90+90+60+∠O=360.',
          hint: '접점 A, B의 각이 90°씩이에요.',
          note: '90+90+60+120 = 360. ∠AOB = 120°.'
        }
      ]
    }
  ];

  /* ==================================================== 1단계(쉬움) · 2단계(도전)
     2단계(도전)는 위 STAGES 원본 그대로 — 13문항(보스 2문항) · 원래 제한 시간.
     1단계(쉬움)는 P2님 기준("어려운 문제 보다는 쉽게 개념 확인하는 정도의 문제")대로
       · 중심에서 현에 내린 수선은 현을 이등분(3 : 4 : 5 직각삼각형) · 중심과 현의 거리
       · 접선은 접점에서 반지름과 수직(90°), 한 점에서 그은 두 접선의 길이가 같음
       · 원주각은 중심각의 절반 · 중심각은 원주각의 두 배(직관적 정수 각도), 같은 호의 원주각
       · 반원에 대한 원주각 90°, 90° 원주각의 빗변은 지름
     만 11문항(①~④ 각 3·2·3·2문항, ⑤ 보스 1문항)으로 묶는다.
     내접사각형(마주 보는 각의 합 180°), 접현각, 접선 사각형(90+90+P+O=360°)은 2단계에 그대로 남긴다.
     보스는 2문항 → 1문항(HP 1)이고, 원주각과 중심각의 2배 관계만 확인한다. */
  var LEVELS = [
    { id: 1, name: '1단계', tag: '쉬움', note: '개념 확인 11문항 · 제한 시간 1.5배 · 회전 관용 ±6° · 실수 3번까지 · 보스 1문항' },
    { id: 2, name: '2단계', tag: '도전', note: '기존 13문항 · 원래 제한 시간 · 회전 관용 ±4° · 실수 2번 · 보스 2문항' }
  ];

  var EASY = [
    /* ============================================================ ① 쉬움 · 원의 현 */
    {
      minutes: '3분',
      rounds: [
        {
          id: 1, q: '반지름 5 · 거리 3 → 현 AB',
          prompt: '<b>반지름 5</b>, 중심에서 현까지 <b>거리 3</b> — 현 AB의 길이는?',
          promptAfter: '수선이 현을 이등분! 반쪽 AH를 구해 <b>현 전체</b>의 길이를 고르세요.',
          type: 'perp',
          scene: { kind: 'chord', r: 5, d: 3, mode: 'chord' },
          choices: [ch('4'), ch('8'), ch('10')], answer: 1,
          code: 'chord-half-miss',
          feedback: '수선이 현을 <b>이등분</b>해요. 반쪽이 4이니 전체는 8.',
          hint: '5² − 3² = 16, 반쪽은 4. 전체는 그 두 배예요.',
          note: '수선이 현을 이등분 — 반쪽 4, 전체 8.'
        },
        {
          id: 2, q: '지름 10 · 현 8 → 중심까지 거리',
          prompt: '<b>지름 10</b>인 원에서 현이 <b>8</b> — 중심에서 현까지 거리는?',
          promptAfter: '반지름 5, 현의 반쪽 4 — <b>중심에서 현까지 거리</b>는?',
          type: 'perp',
          scene: { kind: 'chord', r: 5, d: 3, mode: 'distance', chordLabel: '8' },
          choices: [ch('3'), ch('4'), ch('5')], answer: 0,
          code: 'chord-half-miss',
          feedback: '반지름 5, 현의 반쪽 4 → 3 : 4 : 5.',
          hint: '지름 10 → 반지름 5. 현 8의 반쪽은 4예요.',
          note: '3 : 4 : 5 직각삼각형 — 거리 3.'
        },
        {
          id: 3, q: '수선은 현을?',
          prompt: '중심에서 현에 내린 <b>수선</b>은 현을 어떻게 할까요?',
          promptAfter: '수선의 발이 현의 어디에 닿았나요? 반쪽 두 개를 비교하세요.',
          type: 'perp',
          scene: { kind: 'chord', r: 5, d: 3, mode: 'bisect' },
          choices: [ch('이등분한다'), ch('이등분하지 않는다')], answer: 0,
          code: 'chord-bisect-prop',
          feedback: '수선의 발이 현의 중점이 돼요.',
          hint: '반쪽 두 개의 눈금이 같은지 비교해 보세요.',
          note: '수선의 발 = 현의 중점 → 이등분.'
        }
      ]
    },

    /* ============================================================ ② 쉬움 · 원의 접선 */
    {
      minutes: '3분',
      rounds: [
        {
          id: 4, q: '접선과 반지름이 이루는 각',
          prompt: '접선과 접점을 지나는 <b>반지름</b>이 이루는 각은?',
          type: 'reflect',
          scene: { kind: 'tangentNail' },
          target: 90, tol: 4, fold: 'none',
          code: 'tangent-perp-miss',
          feedback: '접선은 접점에서 반지름과 <b>수직</b>이에요.',
          hint: '접선을 따라 반대쪽(180°)이 아니라, 반지름 쪽으로 수직인 90°예요.',
          note: '접선 ⊥ 반지름 — 90°. 수직 못이 박혔어요.'
        },
        {
          id: 5, q: 'PA = 6 → PB',
          prompt: '외부점 P에서 그은 두 접선 PA, PB — <b>PA = 6</b>일 때 PB는?',
          promptAfter: '한 점에서 그은 두 접선 — <b>PB</b>의 길이는?',
          type: 'nail',
          scene: { kind: 'twoTangents', ratio: 1.72, paLabel: '6' },
          choices: [ch('6'), ch('12'), ch('3')], answer: 0,
          code: 'tangent-length-miss',
          feedback: '한 점에서 그은 두 접선의 길이는 같아요.',
          hint: '직각삼각형 POA와 POB는 빗변 PO가 같고 다른 한 변이 반지름으로 같아 합동이에요.',
          note: '두 접선의 길이는 같아요 — PB = 6.'
        }
      ]
    },

    /* ============================================================ ③ 쉬움 · 원주각의 성질 */
    {
      minutes: '3분',
      rounds: [
        {
          id: 6, q: '∠AOB = 80° → ∠ACB',
          prompt: '<b>∠AOB = 80°</b> — 호 AB에 대한 원주각 <b>∠ACB</b>는?',
          type: 'reflect',
          scene: { kind: 'half', central: 80 },
          target: 40, tol: 4, fold: 'half',
          code: 'inscribed-half-miss',
          feedback: '원주각은 중심각의 <b>절반</b>이에요.',
          hint: '80°를 정확히 반으로 접어요.',
          note: '중심각 80° → 원주각 40°. 광선이 절반으로 접혔어요.'
        },
        {
          id: 7, q: '원주각 30° → 중심각',
          prompt: '원주각이 <b>30°</b> — 같은 호의 <b>중심각</b>은?',
          type: 'reflect',
          scene: { kind: 'double', inscribed: 30 },
          target: 60, tol: 4, fold: 'double',
          code: 'inscribed-half-miss',
          feedback: '중심각은 원주각의 <b>두 배</b>예요.',
          hint: '중심각은 원주각의 두 배예요. 30°의 두 배!',
          note: '원주각 30° → 중심각 60°. 광선이 두 배로 펼쳐졌어요.'
        },
        {
          id: 8, q: '같은 호의 두 원주각 40°와 x',
          prompt: '같은 호에 대한 두 원주각이 <b>40°</b>와 <b>x</b> — x는?',
          type: 'reflect',
          scene: { kind: 'sameArc', angle: 40 },
          target: 40, tol: 4, fold: 'same',
          code: 'same-arc-miss',
          feedback: '같은 호의 원주각은 크기가 모두 같아요.',
          hint: '두 원주각의 꼭짓점 C와 D가 같은 호 AB를 바라봐요.',
          note: '같은 호 → 원주각이 같아요 — x = 40°.'
        }
      ]
    },

    /* ============================================================ ④ 쉬움 · 원주각의 활용 */
    {
      concept: '지름이 만드는 <b>반원의 원주각은 90°</b>. 90° 원주각의 빗변은 그 원의 <b>지름</b>이에요.',
      text: '원주각의 활용 구역입니다. 지름 위에 반원을 그리고, 90° 원주각이 가리키는 변을 찾아보세요. 한 개념씩 차근차근 확인합니다.',
      tip: '지름이 만드는 중심각은 180° — 그 절반이 반원의 원주각 90°예요. 90° 원주각의 빗변은 지름!',
      recap: '반원의 원주각 90°, 90°의 빗변은 지름.',
      minutes: '2분',
      rounds: [
        {
          id: 9, q: '반원에 대한 원주각',
          prompt: '<b>반원</b>에 대한 원주각 <b>∠ACB</b>는?',
          type: 'reflect',
          scene: { kind: 'semicircle' },
          target: 90, tol: 4, fold: 'half',
          code: 'semicircle-miss',
          feedback: '지름이 만드는 중심각은 180°, 그 절반이 90°.',
          hint: '지름 AB가 만드는 중심각은 180°예요.',
          note: '반원의 원주각 = 90°. 180°의 절반이에요.'
        },
        {
          id: 10, q: '∠BAC = 90° → 변 BC',
          prompt: '<b>∠BAC = 90°</b>인 삼각형이 원에 내접 — 변 <b>BC</b>는?',
          type: 'pick',
          scene: { kind: 'thales' },
          choices: [ch('지름'), ch('반지름'), ch('현 (지름 아님)')], answer: 0,
          code: 'thales-miss',
          feedback: '반원의 원주각이 90°이니 BC는 지름이에요.',
          hint: '원주각 90°는 반원을 바라봐요. 빗변이 원의 중심을 지나요.',
          note: '90° 원주각의 빗변은 지름 — BC.'
        }
      ]
    },

    /* ============================================================ ⑤ 쉬움 · 보스 (1문항) */
    {
      name: '보스 · 원주각 점검', short: '보스 점검', bossName: '원주각 문지기',
      concept: '원주각은 같은 호의 <b>중심각의 절반</b>, 중심각은 원주각의 <b>두 배</b>. 반원에 대한 원주각은 <b>90°</b>.',
      text: '마지막 관문입니다. 보스 문지기가 <b>원주각과 중심각</b>을 확인합니다. 원주각 40°의 두 배를 광선으로 펼쳐 문을 여세요.',
      tip: '점에서 광선을 <b>끌어 돌려</b> 각도를 맞추고 [발사]·Enter. 중심각은 원주각의 두 배예요.',
      recap: '원주각은 중심각의 절반, 중심각은 원주각의 두 배. 반원의 원주각은 90°.',
      minutes: '2분',
      rounds: [
        {
          id: 11, q: '원주각 40° → 중심각',
          prompt: '원주각이 <b>40°</b> — 같은 호의 <b>중심각</b>은?',
          type: 'reflect',
          scene: { kind: 'double', inscribed: 40 },
          target: 80, tol: 4, fold: 'double',
          code: 'inscribed-half-miss',
          feedback: '중심각은 원주각의 <b>두 배</b>예요.',
          hint: '40°의 두 배 — 80°를 펼쳐요.',
          note: '원주각 40° → 중심각 80°. 광선이 두 배로 펼쳐졌어요.'
        }
      ]
    }
  ];

  function makeEasy(st, i) {
    var e = EASY[i];
    var out = {};
    Object.keys(st).forEach(function (k) { out[k] = st[k]; });
    if (e) {
      ['rounds', 'minutes', 'tip', 'text', 'concept', 'recap', 'name', 'short', 'bossName'].forEach(function (k) {
        if (e[k] !== undefined) out[k] = e[k];
      });
    }
    out.easyOf = i;
    return out;
  }

  var STAGES_EASY = STAGES.map(makeEasy);
  function stagesFor(lv) { return lv === 1 ? STAGES_EASY : STAGES; }
  function tierInfo(lv) { return LEVELS[lv === 1 ? 0 : 1]; }

  /* --------------------------------------------------------------- 조회 */
  function allRounds() {
    var out = [];
    STAGES.forEach(function (st, si) {
      st.rounds.forEach(function (r) { r.stageIdx = si; out.push(r); });
    });
    return out;
  }
  function findRound(id) {
    var list = allRounds();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function taPool(easy) {
    var list = easy ? STAGES_EASY : STAGES;
    var out = [];
    list.forEach(function (st) {
      if (st.boss) return;
      st.rounds.forEach(function (r) { out.push(r); });
    });
    return out;
  }
  function challengePool(easy) {
    var ids = easy ? [1, 4, 7, 8, 9] : [1, 7, 8, 12, 13];
    var list = easy ? STAGES_EASY : STAGES;
    var out = [];
    ids.forEach(function (id) {
      list.forEach(function (st) {
        st.rounds.forEach(function (r) { if (r.id === id) out.push(r); });
      });
    });
    return out;
  }

  /* ------------------------------------------------------------ 생성기 */
  function rnd(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function pickOther(arr, val) {
    var opts = arr.filter(function (x) { return x !== val; });
    return rnd(opts);
  }

  function genAngleRound(lv) {
    var kinds = lv >= 2
      ? ['half', 'double', 'same', 'cyclic', 'tc', 'tq']
      : (lv >= 1 ? ['half', 'double', 'same', 'cyclic', 'tc'] : ['half', 'double']);
    var k = rnd(kinds);
    if (k === 'half') {
      var cen = rnd([20, 30, 40, 50, 60, 70, 80, 100, 110, 120, 130, 140, 150, 160]);
      var ans = cen / 2;
      return {
        id: 1000 + Math.floor(Math.random() * 9000), gen: true, q: '중심각 ' + cen + '° → 원주각',
        prompt: '<b>∠AOB = ' + cen + '°</b> — 호 AB에 대한 원주각 <b>∠ACB</b>는?',
        type: 'reflect', scene: { kind: 'half', central: cen },
        target: ans, tol: 4, fold: 'half', code: 'inscribed-half-miss',
        feedback: '원주각은 중심각의 <b>절반</b>이에요.',
        hint: cen + '°를 정확히 반으로 접어요.', note: '중심각 ' + cen + '° → 원주각 ' + ans + '°.'
      };
    }
    if (k === 'double') {
      var ins = rnd([10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 70]);
      var ans2 = ins * 2;
      return {
        id: 1000 + Math.floor(Math.random() * 9000), gen: true, q: '원주각 ' + ins + '° → 중심각',
        prompt: '원주각이 <b>' + ins + '°</b> — 같은 호의 <b>중심각</b>은?',
        type: 'reflect', scene: { kind: 'double', inscribed: ins },
        target: ans2, tol: 4, fold: 'double', code: 'inscribed-half-miss',
        feedback: '중심각은 원주각의 <b>두 배</b>예요.',
        hint: '중심각은 원주각의 두 배예요.', note: '원주각 ' + ins + '° → 중심각 ' + ans2 + '°.'
      };
    }
    if (k === 'same') {
      var a8 = rnd([20, 25, 30, 35, 40, 45, 50, 55, 60]);
      return {
        id: 1000 + Math.floor(Math.random() * 9000), gen: true, q: '같은 호의 두 원주각 ' + a8 + '°와 x',
        prompt: '같은 호에 대한 두 원주각이 <b>' + a8 + '°</b>와 <b>x</b> — x는?',
        type: 'reflect', scene: { kind: 'sameArc', angle: a8 },
        target: a8, tol: 4, fold: 'same', code: 'same-arc-miss',
        feedback: '같은 호의 원주각은 크기가 모두 같아요.',
        hint: '두 원주각이 같은 호 AB를 바라봐요.', note: '같은 호 → 원주각이 같아요 — x = ' + a8 + '°.'
      };
    }
    if (k === 'cyclic') {
      var a10 = rnd([100, 110, 120, 130, 140]);
      var ans10 = 180 - a10;
      return {
        id: 1000 + Math.floor(Math.random() * 9000), gen: true, q: '내접사각형 ∠A=' + a10 + '° → ∠C',
        prompt: '원에 내접한 사각형에서 <b>∠A = ' + a10 + '°</b> — 마주 보는 <b>∠C</b>는?',
        type: 'reflect', scene: { kind: 'cyclic', aAngle: a10 },
        target: ans10, tol: 4, fold: 'supp', code: 'cyclic-quad-miss',
        feedback: '마주 보는 두 각의 합은 180°예요.',
        hint: '마주 보는 ∠A와 ∠C의 합은 180°예요.', note: a10 + '° + ' + ans10 + '° = 180°.'
      };
    }
    if (k === 'tc') {
      var a12 = rnd([30, 35, 40, 45, 50, 55, 60, 65, 70]);
      return {
        id: 1000 + Math.floor(Math.random() * 9000), gen: true, q: '접현각 ' + a12 + '° → 원주각',
        prompt: '접선 AT와 현 AB의 각이 <b>' + a12 + '°</b> — 호 AB의 원주각 <b>∠ACB</b>는?',
        type: 'reflect', scene: { kind: 'tangentChord', angle: a12 },
        target: a12, tol: 4, fold: 'eq', code: 'tangent-chord-miss',
        feedback: '접현각은 그 현이 만드는 원주각과 같아요.',
        hint: '접현각과 그 현의 원주각은 같아요.', note: '접현각 ' + a12 + '° = 원주각 ' + a12 + '°.'
      };
    }
    var p13 = rnd([60, 70, 80, 90, 100]);
    var ans13 = 180 - p13;
    return {
      id: 1000 + Math.floor(Math.random() * 9000), gen: true, q: '두 접선 ' + p13 + '° → ∠AOB',
      prompt: '두 접선 PA, PB가 <b>' + p13 + '°</b>를 이룰 때 <b>∠AOB</b>는?',
      type: 'reflect', scene: { kind: 'tangentQuad', pAngle: p13 },
      target: ans13, tol: 4, fold: 'quad', code: 'tangent-quad-angle',
      feedback: '사각형 PAOB에서 90+90+' + p13 + '+∠O=360.',
      hint: '접점 A, B의 각이 90°씩이에요.', note: '90+90+' + p13 + '+' + ans13 + ' = 360.'
    };
  }

  function genChordRound() {
    var sets = [
      { r: 5, d: 3, chord: 8, half: 4 },
      { r: 5, d: 4, chord: 6, half: 3 },
      { r: 10, d: 6, chord: 16, half: 8 },
      { r: 10, d: 8, chord: 12, half: 6 }
    ];
    var s = rnd(sets);
    var askDist = Math.random() < 0.5;
    if (!askDist) {
      /* 오답 보기(반쪽·반지름·현+2)가 정답(현)이나 다른 보기(반쪽)와 겹치지 않게 —
         종전에는 반쪽을 오답으로 다시 뽑아 보기 두 개가 같은 값(4·4·8)으로 나왔다 */
      var distractPool = [s.half, s.r, s.chord + 2].filter(function (v) { return v !== s.chord && v !== s.half; });
      var distract = distractPool[Math.floor(Math.random() * distractPool.length)];
      var chs = shuffleVals([s.chord, s.half, distract]);
      return {
        id: 1000 + Math.floor(Math.random() * 9000), gen: true, q: '반지름 ' + s.r + ' · 거리 ' + s.d + ' → 현',
        prompt: '<b>반지름 ' + s.r + '</b>, 중심에서 현까지 <b>거리 ' + s.d + '</b> — 현의 길이는?',
        promptAfter: '수선이 현을 이등분! 반쪽을 구해 <b>현 전체</b>의 길이를 고르세요.',
        type: 'perp', scene: { kind: 'chord', r: s.r, d: s.d, mode: 'chord' },
        choices: chs.map(function (v) { return ch(String(v)); }), answer: chs.indexOf(s.chord),
        code: 'chord-half-miss',
        feedback: '수선이 현을 <b>이등분</b>해요. 반쪽이 ' + s.half + '이니 전체는 ' + s.chord + '.',
        hint: s.r + '² − ' + s.d + '² = ' + (s.half * s.half) + ', 반쪽은 ' + s.half + '. 전체는 그 두 배예요.',
        note: '수선이 현을 이등분 — 반쪽 ' + s.half + ', 전체 ' + s.chord + '.'
      };
    }
    var altPool = [s.chord, s.r].filter(function (v) { return v !== s.d && v !== s.half; });
    var alternate = altPool[Math.floor(Math.random() * altPool.length)];
    var chs2 = shuffleVals([s.d, s.half, alternate]);
    return {
      id: 1000 + Math.floor(Math.random() * 9000), gen: true, q: '지름 ' + (s.r * 2) + ' · 현 ' + s.chord + ' → 거리',
      prompt: '<b>지름 ' + (s.r * 2) + '</b>인 원에서 현이 <b>' + s.chord + '</b> — 중심에서 현까지 거리는?',
      promptAfter: '반지름 ' + s.r + ', 현의 반쪽 ' + s.half + ' — <b>중심에서 현까지 거리</b>는?',
      type: 'perp', scene: { kind: 'chord', r: s.r, d: s.d, mode: 'distance', chordLabel: String(s.chord) },
      choices: chs2.map(function (v) { return ch(String(v)); }), answer: chs2.indexOf(s.d),
      code: 'chord-half-miss',
      feedback: '반지름 ' + s.r + ', 현의 반쪽 ' + s.half + ' → ' + s.d + ' : ' + s.half + ' : ' + s.r + '.',
      hint: '지름 ' + (s.r * 2) + ' → 반지름 ' + s.r + '. 현 ' + s.chord + '의 반쪽은 ' + s.half + '예요.',
      note: s.d + ' : ' + s.half + ' : ' + s.r + ' 직각삼각형 — 거리 ' + s.d + '.'
    };
  }
  function shuffleVals(a) {
    var b = a.slice();
    for (var i = b.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = b[i]; b[i] = b[j]; b[j] = t;
    }
    return b;
  }

  /* ---- 1단계(쉬움) 생성 풀 — 개념 확인(중심각/원주각 2배 · 같은 호 · 반원 · 접선)만 ---- */
  function easyAngleRound(k) {
    if (k === 'half') {
      var cen = rnd([40, 60, 80, 100, 120, 140, 160]);
      var ans = cen / 2;
      return {
        id: 1000 + Math.floor(Math.random() * 9000), gen: true, q: '중심각 ' + cen + '° → 원주각',
        prompt: '<b>∠AOB = ' + cen + '°</b> — 호 AB에 대한 원주각 <b>∠ACB</b>는?',
        type: 'reflect', scene: { kind: 'half', central: cen },
        target: ans, tol: 4, fold: 'half', code: 'inscribed-half-miss',
        feedback: '원주각은 중심각의 <b>절반</b>이에요.',
        hint: cen + '°를 정확히 반으로 접어요.', note: '중심각 ' + cen + '° → 원주각 ' + ans + '°.'
      };
    }
    if (k === 'double') {
      var ins = rnd([20, 30, 40, 50, 60]);
      var ans2 = ins * 2;
      return {
        id: 1000 + Math.floor(Math.random() * 9000), gen: true, q: '원주각 ' + ins + '° → 중심각',
        prompt: '원주각이 <b>' + ins + '°</b> — 같은 호의 <b>중심각</b>은?',
        type: 'reflect', scene: { kind: 'double', inscribed: ins },
        target: ans2, tol: 4, fold: 'double', code: 'inscribed-half-miss',
        feedback: '중심각은 원주각의 <b>두 배</b>예요.',
        hint: '중심각은 원주각의 두 배예요.', note: '원주각 ' + ins + '° → 중심각 ' + ans2 + '°.'
      };
    }
    if (k === 'same') {
      var a8 = rnd([20, 30, 40, 50, 60]);
      return {
        id: 1000 + Math.floor(Math.random() * 9000), gen: true, q: '같은 호의 두 원주각 ' + a8 + '°와 x',
        prompt: '같은 호에 대한 두 원주각이 <b>' + a8 + '°</b>와 <b>x</b> — x는?',
        type: 'reflect', scene: { kind: 'sameArc', angle: a8 },
        target: a8, tol: 4, fold: 'same', code: 'same-arc-miss',
        feedback: '같은 호의 원주각은 크기가 모두 같아요.',
        hint: '두 원주각이 같은 호 AB를 바라봐요.', note: '같은 호 → 원주각이 같아요 — x = ' + a8 + '°.'
      };
    }
    if (k === 'semi') {
      return {
        id: 1000 + Math.floor(Math.random() * 9000), gen: true, q: '반원에 대한 원주각',
        prompt: '<b>반원</b>에 대한 원주각 <b>∠ACB</b>는?',
        type: 'reflect', scene: { kind: 'semicircle' },
        target: 90, tol: 4, fold: 'half', code: 'semicircle-miss',
        feedback: '지름이 만드는 중심각은 180°, 그 절반이 90°.',
        hint: '지름 AB가 만드는 중심각은 180°예요.', note: '반원의 원주각 = 90°.'
      };
    }
    if (k === 'tangent') {
      return {
        id: 1000 + Math.floor(Math.random() * 9000), gen: true, q: '접선과 반지름이 이루는 각',
        prompt: '접선과 접점을 지나는 <b>반지름</b>이 이루는 각은?',
        type: 'reflect', scene: { kind: 'tangentNail' },
        target: 90, tol: 4, fold: 'none', code: 'tangent-perp-miss',
        feedback: '접선은 접점에서 반지름과 <b>수직</b>이에요.',
        hint: '반지름 쪽으로 수직인 90°예요.', note: '접선 ⊥ 반지름 — 90°.'
      };
    }
    /* 두 접선의 길이 기본 — PA = n → PB = n */
    var n = rnd([4, 5, 6, 7, 8, 9, 10]);
    var chs = shuffleVals([n, n * 2, Math.max(2, Math.round(n / 2))]);
    return {
      id: 1000 + Math.floor(Math.random() * 9000), gen: true, q: 'PA = ' + n + ' → PB',
      prompt: '외부점 P에서 그은 두 접선 PA, PB — <b>PA = ' + n + '</b>일 때 PB는?',
      promptAfter: '한 점에서 그은 두 접선 — <b>PB</b>의 길이는?',
      type: 'nail', scene: { kind: 'twoTangents', ratio: 1.72, paLabel: String(n) },
      choices: chs.map(function (v) { return ch(String(v)); }), answer: chs.indexOf(n),
      code: 'tangent-length-miss',
      feedback: '한 점에서 그은 두 접선의 길이는 같아요.',
      hint: '두 직각삼각형 POA와 POB는 합동이에요.', note: '두 접선의 길이는 같아요 — PB = ' + n + '.'
    };
  }

  /* lv 0: 기본 / 1: 응용 / 2: 심화 — easy=true 이면 1단계(쉬움) 개념 확인 풀만 */
  function genRound(lv, easy) {
    lv = Math.max(0, Math.min(2, lv || 0));
    if (easy) {
      var t = Math.random();
      if (lv === 0) return t < 0.34 ? genChordRound() : easyAngleRound(t < 0.67 ? 'half' : 'double');
      if (lv === 1) {
        return t < 0.24 ? genChordRound()
          : easyAngleRound(t < 0.46 ? 'half' : (t < 0.68 ? 'double' : (t < 0.86 ? 'same' : 'semi')));
      }
      return t < 0.18 ? genChordRound()
        : easyAngleRound(t < 0.36 ? 'half' : (t < 0.54 ? 'double' : (t < 0.7 ? 'same' : (t < 0.84 ? 'semi' : (t < 0.93 ? 'tangent' : 'tlen')))));
    }
    var r = (lv === 0 && Math.random() < 0.35) ? genChordRound()
      : (Math.random() < 0.14 ? genChordRound() : genAngleRound(lv));
    return r;
  }

  global.CIRCLE = {
    GAME: GAME,
    CODES: CODES,
    MISCONCEPTIONS: MISCONCEPTIONS,
    STAGES: STAGES,
    STAGES_EASY: STAGES_EASY,
    TOTAL_EASY: STAGES_EASY.reduce(function (n, st) { return n + st.rounds.length; }, 0),
    stagesFor: stagesFor,
    tierInfo: tierInfo,
    tiers: LEVELS,
    allRounds: allRounds,
    findRound: findRound,
    taPool: taPool,
    challengePool: challengePool,
    genRound: genRound
  };
})(window);
