/* ==========================================================================
   7단원 · 입체도형 — 「입체 공방 러시」
   data.js — 스테이지 6 · 주문 30 · 오개념 코드 · 평면도형↔회전체 표
   출제 원칙(설정집 §3.1): 한두 자리 정수, 분모 3·2 분수, π는 계수만.
   ========================================================================== */
(function (global) {
  'use strict';

  var GAME = {
    id: 'solid-slice',
    unit: 7,
    title: '입체 공방 러시',
    subtitle: '중1 수학 7단원 · 입체도형',
    tagline: '벨트 위 주문을 돌리고, 베고, 붓고, 접어 출고하는 30주문'
  };

  var SHAPES = {
    circle:      { name: '원' },
    bigCircle:   { name: '대원' },
    ellipse:     { name: '타원' },
    rect:        { name: '직사각형' },
    square:      { name: '정사각형' },
    triangle:    { name: '정삼각형' },
    isoTriangle: { name: '이등변삼각형' },
    trapezoid:   { name: '사다리꼴' },
    hexagon:     { name: '정육각형' }
  };

  /* 평면도형 → 회전체 (스핀 주문의 정답표) */
  var PLANES = {
    rect:       { name: '직사각형',   solid: 'cylinder', icon: 'rect' },
    rTriangle:  { name: '직각삼각형', solid: 'cone',     icon: 'rightTri' },
    halfCircle: { name: '반원',       solid: 'sphere',   icon: 'halfCircle' },
    rTrapezoid: { name: '직각사다리꼴', solid: 'frustum', icon: 'rTrap' }
  };
  var SOLID_NAME = { cylinder: '원기둥', cone: '원뿔', sphere: '구', frustum: '원뿔대' };

  var MISS = {
    'cut-direction': {
      label: '절단 방향 혼동',
      note: '축에 수직이면 원, 축을 포함하면 직사각형·삼각형·사다리꼴.',
      line: '오늘은 <b>축에 수직 = 원, 축을 포함 = 직사각형·삼각형</b>만 다시 짚어 주세요.'
    },
    'spin-plane': {
      label: '평면도형–회전체 혼동',
      note: '직사각형→원기둥, 직각삼각형→원뿔, 반원→구, 직각사다리꼴→원뿔대.',
      line: '오늘은 <b>직사각형→원기둥, 직각삼각형→원뿔, 반원→구</b> 세 짝만 다시 맞춰 보세요.'
    },
    'cone-third': {
      label: '뿔 부피 1/3 누락',
      note: '같은 밑면·높이에서 원뿔은 원기둥의 1/3입니다.',
      line: '오늘은 <b>원뿔 1 : 구 2 : 원기둥 3</b>을 칠판에 다시 써 주세요.'
    },
    'sphere-great': {
      label: '구의 가장 큰 단면',
      note: '구는 어느 방향으로 잘라도 원, 중심을 지나야 가장 큽니다.',
      line: '오늘은 <b>구는 어느 쪽으로 잘라도 원, 중심을 지나야 대원</b>만 확인해 주세요.'
    },
    'cube-section': {
      label: '다면체 단면 오인',
      note: '정육면체도 베는 방향에 따라 삼각형·사각형·육각형이 나옵니다.',
      line: '오늘은 <b>정육면체를 비스듬히 베면 삼각형·육각형</b>이 나온다는 것만 보여 주세요.'
    },
    'base-count': {
      label: '겉넓이 밑면 개수 누락',
      note: '원기둥·각기둥은 밑면 2개, 원뿔·각뿔은 밑면 1개입니다.',
      line: '오늘은 <b>원기둥 밑면 2개, 원뿔 밑면 1개</b>만 짚고 겉넓이 공식을 다시 써 주세요.'
    },
    'radius-diameter': {
      label: '지름과 반지름 혼동',
      note: '지름 4의 반지름은 2. 넓이·부피에는 반지름을 넣습니다.',
      line: '오늘은 <b>지름 4 → 반지름 2</b>로 바꿔 넣는 연습만 해 주세요.'
    },
    'slow': {
      label: '작업 시간 초과',
      note: '주문마다 작업 시간이 흐릅니다. 방향을 먼저 정하고 움직이면 빨라집니다.',
      line: '오늘은 <b>방향을 먼저 정하고 한 번에</b> 처리하는 연습을 해 보세요.'
    }
  };

  var CUBE_CUTS = [
    { id: 'flat',  name: '윗면에 평행' },
    { id: 'edge',  name: '두 모서리를 지나 세로로' },
    { id: 'corner',name: '세 꼭짓점을 지나 비스듬히' },
    { id: 'mid6',  name: '여섯 모서리 중점을 지나' }
  ];
  var ROUND_CUTS = [
    { id: 'perp', name: '축에 수직' },
    { id: 'axis', name: '축을 포함' },
    { id: 'tilt', name: '축에 기울여' }
  ];
  var SPHERE_CUTS = [
    { id: 'center', name: '중심을 지나게' },
    { id: 'off',    name: '중심을 비껴가게' }
  ];
  var PRISM_CUTS = [
    { id: 'vert', name: '옆면과 나란히 세로로' },
    { id: 'base', name: '밑면에 평행' }
  ];

  var SPIN3 = ['rect', 'rTriangle', 'halfCircle'];
  var SPIN3b = ['rTriangle', 'halfCircle', 'rTrapezoid'];
  var SPIN4 = ['rect', 'rTriangle', 'halfCircle', 'rTrapezoid'];

  var STAGES = [
    /* ------------------------------------------------------------------ ① */
    {
      id: 's1', badge: '①', name: '튜토리얼 · 공방 오픈',
      concept: '평면도형을 축 둘레로 한 바퀴 돌리면 <b>회전체</b>가 됩니다.',
      intro: '벨트 위로 주문이 올라옵니다. 주문서에 적힌 입체를 <b>평면도형을 돌려</b> 만들거나, 완성된 입체를 <b>쓸어 베어</b> 단면을 납품하세요.',
      tip: '도형을 좌우로 문질러 돌리기 · 도형 위를 쓸어 베기 — 둘 다 손가락으로!',
      minutes: '3분',
      tutorial: true,
      rounds: [
        {
          mode: 'spin', solid: 'cylinder', planes: SPIN3, label: '원기둥',
          prompt: '<b>원기둥</b> 주문 — 평면도형을 축 둘레로 돌려 납품하라',
          spinNeed: 0.98, miss: 'spin-plane',
          win: '직사각형을 축에 붙여 한 바퀴 돌리면 원기둥이 됩니다. 밑면은 원 2개.',
          notes: {
            cone: '직각삼각형을 돌리면 원뿔이 나와요. 원기둥은 <b>직사각형</b>을 돌립니다.',
            sphere: '반원을 돌리면 구가 나와요. 원기둥은 <b>직사각형</b>을 돌립니다.'
          }
        },
        {
          mode: 'spin', solid: 'cone', planes: SPIN3, label: '원뿔',
          prompt: '<b>원뿔</b> 주문 — 평면도형을 축 둘레로 돌려 납품하라',
          spinNeed: 0.98, miss: 'spin-plane',
          win: '직각삼각형을 세운 쪽(축)에 붙여 돌리면 원뿔이 됩니다. 꼭짓점이 위로.',
          notes: {
            cylinder: '직사각형을 돌리면 원기둥이에요. 원뿔은 <b>직각삼각형</b>을 돌립니다.',
            sphere: '반원을 돌리면 구. 원뿔은 <b>직각삼각형</b>을 돌립니다.'
          }
        },
        {
          mode: 'slice', solid: 'cylinder', target: 'circle', label: '원 단면',
          prompt: '원기둥에서 <b>밑면과 같은 원</b> 단면을 베어 납품하라',
          cuts: ROUND_CUTS, miss: 'cut-direction',
          win: '축에 수직인 칼날은 어느 높이에서 잘라도 밑면과 합동인 원을 남깁니다.',
          hint: '축(가운데 세로선)에 직각으로 칼날을 눕혀 보세요.',
          notes: {
            rect: '축을 포함해 자르면 직사각형이 나와요. 밑면과 나란한 칼날이 필요합니다.',
            ellipse: '비스듬히 지나가면 타원이 나와요. 칼날을 수평으로 눕혀 보세요.'
          }
        },
        {
          mode: 'slice', solid: 'cylinder', target: 'rect', label: '직사각형 단면',
          prompt: '이번엔 <b>가장 긴 직사각형</b> 단면을 베어 납품하라',
          cuts: ROUND_CUTS, miss: 'cut-direction',
          win: '축을 포함하는 평면으로 자르면 가로가 지름, 세로가 높이인 직사각형이 나옵니다.',
          hint: '칼날을 세로로 세워 축을 통과시켜 보세요.',
          notes: {
            circle: '수직으로 자르면 원이에요. 칼날을 세워 축을 따라가야 합니다.',
            ellipse: '비스듬히 자르면 타원. 축을 통과하는 세로 칼날이 직사각형을 만듭니다.'
          }
        }
      ]
    },

    /* ------------------------------------------------------------------ ② */
    {
      id: 's2', badge: '②', name: '기본 1 · 회전체의 단면',
      concept: '원뿔·원기둥·원뿔대·구 — 회전체는 <b>잘리는 방향</b>이 단면의 이름을 정합니다.',
      intro: '구는 반원을 돌려 만들고, 단면은 어느 쪽으로 잘라도 원입니다. 중심을 지날 때만 가장 큰 원(대원)이 나옵니다.',
      tip: '칼날 방향 3개. 구는 <b>중심을 지나는지</b>가 관건.',
      minutes: '6분',
      rounds: [
        {
          mode: 'spin', solid: 'sphere', planes: SPIN3, label: '구',
          prompt: '<b>구</b> 주문 — 평면도형을 축 둘레로 돌려 납품하라',
          spinNeed: 0.98, miss: 'spin-plane',
          win: '반원을 지름(축)에 붙여 돌리면 구가 됩니다. 어느 방향으로 잘라도 단면은 원.',
          notes: {
            cylinder: '직사각형을 돌리면 원기둥이에요. 구는 <b>반원</b>을 돌립니다.',
            cone: '직각삼각형을 돌리면 원뿔. 구는 <b>반원</b>을 돌립니다.'
          }
        },
        {
          mode: 'slice', solid: 'cone', target: 'isoTriangle', label: '삼각형 단면',
          prompt: '원뿔을 베어 <b>삼각형</b> 단면을 납품하라',
          cuts: ROUND_CUTS, miss: 'cut-direction',
          win: '축을 포함해 세로로 가르면 꼭짓점과 밑면의 지름이 만나 이등변삼각형이 됩니다.',
          notes: {
            circle: '축에 수직으로 자르면 원이에요. 뿔을 세로로 갈라야 삼각형이 보입니다.',
            ellipse: '밑면을 모두 지나는 비스듬한 절단이면 타원이에요(기울기가 크면 모양이 달라져요). 축을 통과하는 세로 칼날을 세워 보세요.'
          }
        },
        {
          mode: 'slice', solid: 'cylinder', target: 'ellipse', label: '타원 단면',
          prompt: '원기둥을 베어 <b>타원</b> 단면을 납품하라',
          cuts: ROUND_CUTS, miss: 'cut-direction',
          win: '비스듬히 지나가는 평면은 원을 길게 늘인 타원을 남깁니다.',
          notes: {
            circle: '수직이면 원이에요. 칼날을 살짝 기울여야 타원이 됩니다.',
            rect: '축을 포함하면 직사각형. 타원은 축을 비껴가게 기울여요.'
          }
        },
        {
          mode: 'slice', solid: 'frustum', target: 'trapezoid', label: '사다리꼴 단면',
          prompt: '원뿔대를 베어 <b>사다리꼴</b> 단면을 납품하라',
          cuts: ROUND_CUTS, miss: 'cut-direction',
          win: '원뿔대를 축을 포함해 자르면 위아래 밑면이 나란한 등변사다리꼴이 나옵니다.',
          notes: {
            circle: '수직이면 원. 두 밑면이 함께 보이려면 축을 포함해 세로로!',
            ellipse: '밑면을 모두 지나는 비스듬한 절단이면 타원이에요. 축을 통과하는 세로 칼날을 세워 보세요.'
          }
        },
        {
          mode: 'slice', solid: 'sphere', target: 'bigCircle', label: '대원 단면',
          prompt: '구를 베어 <b>가장 큰 원(대원)</b>을 납품하라',
          cuts: SPHERE_CUTS, miss: 'sphere-great',
          win: '구는 어느 방향으로 잘라도 원이지만, 중심을 지날 때 반지름이 가장 큽니다.',
          notes: {
            circle: '중심을 비껴가면 작은 원이에요. 칼날을 구의 한가운데로 올려 보세요.'
          }
        }
      ]
    },

    /* ------------------------------------------------------------------ ③ */
    {
      id: 's3', badge: '③', name: '기본 2 · 다면체를 베다',
      concept: '정육면체를 베면 <b>잘리는 면의 수만큼 변</b>이 생깁니다 — 삼각형·사각형·육각형까지.',
      intro: '정육면체는 면 6 · 모서리 12 · 꼭짓점 8. 칼날이 지나는 면을 세면 단면의 변의 수가 보입니다. 삼각기둥도 함께.',
      tip: '칼날 방향 4개. 마지막 두 주문은 삼각기둥입니다.',
      minutes: '7분',
      credit: '정육면체 — 면 6 · 모서리 12 · 꼭짓점 8',
      rounds: [
        {
          mode: 'slice', solid: 'cube', target: 'square', label: '정사각형 단면',
          prompt: '정육면체를 베어 <b>정사각형</b> 단면을 납품하라',
          cuts: CUBE_CUTS, miss: 'cube-section',
          win: '윗면에 평행하게 자르면 잘린 높이마다 정사각형이 나옵니다.',
          notes: {
            rect: '두 모서리를 지나 세로로 자르면 가로가 √2배인 직사각형이에요.',
            triangle: '세 꼭짓점을 지나면 정삼각형. 정사각형은 윗면과 나란히!',
            hexagon: '여섯 중점을 지나면 정육각형이에요.'
          }
        },
        {
          mode: 'slice', solid: 'cube', target: 'triangle', label: '정삼각형 단면',
          prompt: '정육면체를 베어 <b>정삼각형</b> 단면을 납품하라',
          cuts: CUBE_CUTS, miss: 'cube-section',
          win: '한 꼭짓점에서 만나는 세 모서리의 끝을 지나게 자르면 정삼각형이 나옵니다.',
          notes: {
            square: '윗면에 평행하면 정사각형. 꼭짓점 3개를 지나게 비스듬히 세워 보세요.',
            rect: '세로로 세우면 직사각형. 세 꼭짓점을 함께 지나야 삼각형이에요.',
            hexagon: '여섯 중점은 정육각형. 꼭짓점 3개만 지나게 줄여 보세요.'
          }
        },
        {
          mode: 'slice', solid: 'cube', target: 'rect', label: '직사각형 단면',
          prompt: '정육면체를 베어 <b>직사각형</b> 단면을 납품하라',
          cuts: CUBE_CUTS, miss: 'cube-section',
          win: '마주 보는 두 모서리를 지나게 세로로 자르면 가로가 √2배 긴 직사각형이 나옵니다.',
          notes: {
            square: '윗면에 평행하면 정사각형. 모서리를 따라 세로로 세워 보세요.',
            triangle: '비스듬히 세 꼭짓점을 지나면 정삼각형이에요.',
            hexagon: '여섯 중점을 지나면 정육각형. 두 모서리만 지나게 해 보세요.'
          }
        },
        {
          mode: 'slice', solid: 'cube', target: 'hexagon', label: '정육각형 단면',
          prompt: '정육면체를 베어 <b>정육각형</b> 단면을 납품하라',
          cuts: CUBE_CUTS, miss: 'cube-section',
          win: '여섯 모서리의 중점을 지나게 자르면 정육각형 — 정육면체 단면의 최대 변의 수입니다.',
          notes: {
            square: '수평으로 자르면 사각형. 여섯 면이 모두 잘리도록 비스듬히!',
            rect: '세로로 자르면 사각형이에요. 여섯 모서리를 반씩 지나게 해 보세요.',
            triangle: '세 꼭짓점은 삼각형. 칼날을 조금 옮겨 여섯 중점으로.'
          }
        },
        {
          mode: 'slice', solid: 'prism', target: 'rect', label: '직사각형 단면',
          prompt: '삼각기둥을 베어 <b>직사각형</b> 단면을 납품하라',
          cuts: PRISM_CUTS, miss: 'cube-section',
          credit: '삼각기둥 — 면 5 · 모서리 9 · 꼭짓점 6',
          win: '옆면과 나란히 세로로 자르면 직사각형 — 높이는 기둥의 높이입니다.',
          notes: {
            triangle: '밑면에 평행하면 밑면과 합동인 삼각형! 직사각형은 세로로 잘라야 합니다.'
          }
        },
        {
          mode: 'slice', solid: 'prism', target: 'triangle', label: '삼각형 단면',
          prompt: '삼각기둥을 베어 <b>밑면과 합동인 삼각형</b>을 납품하라',
          cuts: PRISM_CUTS, miss: 'cube-section',
          credit: '삼각기둥 — 면 5 · 모서리 9 · 꼭짓점 6',
          win: '밑면에 평행하게 자르면 어느 높이에서든 밑면과 합동인 삼각형이 나옵니다.',
          notes: {
            rect: '세로로 자르면 직사각형. 밑면과 나란한 칼날이 삼각형을 만듭니다.'
          }
        }
      ]
    },

    /* ------------------------------------------------------------------ ④ */
    {
      id: 's4', badge: '④', name: '기본 3 · 물을 부어라',
      concept: '같은 반지름, 높이 = 지름일 때 <b>원뿔 1 : 구 2 : 원기둥 3</b>.',
      intro: '원뿔 컵 하나가 부피 1이에요. 세 그릇은 같은 반지름을 쓰고, 원기둥의 높이는 지름과 같습니다. 물을 부어 직접 확인하세요.',
      tip: '화면을 꾹 눌러 물을 붓고, 목표 수위에서 [확인]. [한 컵] 버튼도 됩니다.',
      minutes: '5분',
      rounds: [
        {
          mode: 'pour', vessel: 'sphere', answer: 2, gauge: true, label: '구 2컵',
          prompt: '원뿔 컵으로 <b>구 그릇</b>을 가득 채워 납품하라',
          fillNote: '같은 반지름의 구',
          win: '구는 원뿔 2컵. 원뿔 1 : 구 2 : 원기둥 3의 가운데 값입니다.',
          under: '아직 덜 찼습니다. 물이 모자라요 — 한 컵 더.',
          over: '넘쳤어요! 구는 원뿔 2컵에서 가득 찹니다.',
          miss: 'cone-third'
        },
        {
          mode: 'pour', vessel: 'cylinder', answer: 3, label: '기둥 3컵',
          prompt: '원뿔 컵으로 <b>원기둥 그릇</b>을 가득 채워 납품하라',
          fillNote: '높이 = 지름인 원기둥',
          win: '원기둥은 원뿔 3컵. 원뿔의 세 배입니다.',
          under: '아직 덜 찼습니다. 원기둥은 3컵이에요.',
          over: '넘쳤어요! 원기둥은 원뿔 3컵에서 가득 찹니다.',
          miss: 'cone-third'
        },
        {
          mode: 'pour', vessel: 'cylinder', answer: 2, ghost: 'sphere', label: '구 분량',
          prompt: '원뿔 컵으로 <b>원기둥에 구 하나 분량</b>만 채워 납품하라',
          fillNote: '옆의 구(2컵)와 같은 양',
          win: '구 2컵 = 원기둥의 2/3. 높이가 지름과 같아서 구가 기둥의 2/3를 차지합니다.',
          under: '구 하나보다 적어요. 구는 원뿔 2컵입니다.',
          over: '구보다 많아요! 구 하나는 원뿔 2컵, 원기둥의 2/3입니다.',
          miss: 'cone-third'
        },
        {
          mode: 'pour', vessel: 'sphere', answer: 1, label: '구 절반',
          prompt: '원뿔 컵으로 <b>구 그릇의 절반</b>만 채워 납품하라',
          fillNote: '구 부피의 1/2',
          win: '구 절반 = 원뿔 1컵. 구 전체가 2컵이라 절반은 1컵입니다.',
          under: '절반보다 적어요. 구는 2컵이니 절반은 1컵.',
          over: '절반을 넘었어요! 구 전체가 2컵입니다.',
          miss: 'cone-third'
        }
      ]
    },

    /* ------------------------------------------------------------------ ⑤ */
    {
      id: 's5', badge: '⑤', name: '응용 · 전개도 공방',
      concept: '겉넓이 = <b>전개도를 펼친 넓이</b>. 밑면의 개수가 공식의 첫 항을 정합니다.',
      intro: '입체를 펼쳐 놓고 필요한 조각을 골라 붙여 보세요. 그다음 π가 몇 개인지 세면 겉넓이입니다.',
      tip: '조각 카드 −/+ 로 전개도 완성 → [접기] → 겉넓이 계수 맞추기',
      minutes: '6분',
      rounds: [
        {
          mode: 'net', solid: 'cylinder', label: '원기둥 전개도',
          prompt: '원기둥의 <b>전개도</b>를 만들고 겉넓이를 구하라',
          pieces: [
            { type: 'circle', label: '밑면 (원)', need: 2 },
            { type: 'rect', label: '옆면 (직사각형)', need: 1 },
            { type: 'sector', label: '부채꼴', need: 0 },
            { type: 'triangle', label: '삼각형', need: 0 }
          ],
          area: { answer: 8, given: '반지름 1 · 높이 3', eq: '2π×1² + 2π×1×3 = 2π + 6π' },
          win: '밑면 원 2개 + 옆면 직사각형 1개 → 겉넓이 8π.',
          miss: 'base-count'
        },
        {
          mode: 'net', solid: 'cone', label: '원뿔 전개도',
          prompt: '원뿔의 <b>전개도</b>를 만들고 겉넓이를 구하라',
          pieces: [
            { type: 'circle', label: '밑면 (원)', need: 1 },
            { type: 'sector', label: '옆면 (부채꼴)', need: 1 },
            { type: 'rect', label: '직사각형', need: 0 },
            { type: 'triangle', label: '삼각형', need: 0 }
          ],
          area: { answer: 4, given: '반지름 1 · 모선 3', eq: 'π×1² + π×1×3 = π + 3π' },
          win: '밑면 원 1개 + 옆면 부채꼴 1개 → 겉넓이 4π. 원뿔의 밑면은 하나입니다.',
          miss: 'base-count'
        },
        {
          mode: 'net', solid: 'tetra', label: '정사면체 전개도',
          prompt: '<b>정사면체</b>의 전개도를 만들어라',
          pieces: [
            { type: 'triangle', label: '정삼각형', need: 4 },
            { type: 'square', label: '정사각형', need: 0 },
            { type: 'circle', label: '원', need: 0 }
          ],
          credit: '정사면체 — 면 4 · 모서리 6 · 꼭짓점 4',
          win: '정사면체는 정삼각형 4장. 정다면체 중 면이 가장 적습니다.',
          miss: 'base-count'
        },
        {
          mode: 'net', solid: 'prism', label: '삼각기둥 전개도',
          prompt: '<b>삼각기둥</b>의 전개도를 만들어라',
          pieces: [
            { type: 'triangle', label: '삼각형 밑면', need: 2 },
            { type: 'rect', label: '직사각형 옆면', need: 3 },
            { type: 'circle', label: '원', need: 0 },
            { type: 'sector', label: '부채꼴', need: 0 }
          ],
          credit: '삼각기둥 — 면 5 · 모서리 9 · 꼭짓점 6',
          win: '삼각기둥은 삼각형 2장 + 직사각형 3장. 옆면이 세 개입니다.',
          miss: 'base-count'
        }
      ]
    },

    /* ------------------------------------------------------------------ ⑥ */
    {
      id: 's6', badge: '⑥', name: '보스 · 함정 러시 검문소',
      concept: '함정만 모았습니다. 단면 · 부피 비 · 겉넓이를 한 번씩 다시 씁니다.',
      intro: '벨트가 빨라집니다. 틀려도 괜찮아요 — 함정이 어디서 나를 잡았는지 확인하고 다음 주문을 처리하면 됩니다.',
      tip: '스테이지 1~5의 조작이 모두 나옵니다. 함정 7개, 작업 시간은 짧습니다.',
      minutes: '7분',
      boss: true,
      rounds: [
        {
          mode: 'spin', solid: 'frustum', planes: SPIN4, label: '원뿔대',
          prompt: '<b>원뿔대</b> 주문 — 평면도형을 축 둘레로 돌려 납품하라',
          spinNeed: 0.98, miss: 'spin-plane',
          win: '직각사다리꼴을 수직인 변(축)에 붙여 돌리면 원뿔대가 됩니다.',
          notes: {
            cylinder: '직사각형을 돌리면 원기둥. 위가 좁은 원뿔대는 <b>직각사다리꼴</b>을 돌립니다.',
            cone: '직각삼각형을 돌리면 꼭짓점이 있는 원뿔. 원뿔대는 위가 잘린 <b>직각사다리꼴</b>을 돌립니다.',
            sphere: '반원을 돌리면 구. 원뿔대는 <b>직각사다리꼴</b>을 돌립니다.'
          }
        },
        {
          mode: 'slice', solid: 'cone', target: 'circle', label: '원 단면',
          prompt: '원뿔을 베어 <b>원</b> 단면을 납품하라',
          cuts: ROUND_CUTS, miss: 'cut-direction',
          win: '축에 수직 = 원. 같은 원뿔도 세로로 가르면 삼각형이 됩니다.',
          notes: {
            isoTriangle: '축을 포함하면 이등변삼각형 — 그건 반대 방향이에요. 원은 축에 수직!',
            ellipse: '밑면을 모두 지나는 비스듬한 절단이면 타원. 축에 딱 맞춰 직각으로 눕혀 보세요.'
          }
        },
        {
          mode: 'pour', vessel: 'cylinder', answer: 1, label: '기둥 1/3',
          prompt: '원뿔 컵으로 <b>원기둥에 뿔 하나 분량</b>만 채워 납품하라',
          fillNote: '뿔 하나 = 원기둥의 1/3',
          win: '뿔 하나는 원기둥의 1/3. 세 번 부어야 가득 찹니다.',
          under: '뿔 하나는 원뿔 <b>1컵</b> — 원기둥의 1/3입니다.',
          over: '넘쳤어요! 뿔 하나는 원기둥의 1/3, 1컵이면 충분합니다.',
          miss: 'cone-third'
        },
        {
          mode: 'slice', solid: 'cube', target: 'triangle', label: '정삼각형 단면',
          prompt: '정육면체를 베어 <b>정삼각형</b> 단면을 납품하라',
          cuts: CUBE_CUTS, miss: 'cube-section',
          win: '꼭짓점 3개를 지나는 비스듬한 칼날 → 정삼각형.',
          notes: {
            square: '윗면에 평행하면 정사각형. 꼭짓점을 향해 비스듬한 칼날이 필요합니다.',
            rect: '세로로 세우면 직사각형. 칼날을 비스듬히 눕혀 세 꼭짓점을 지나게!',
            hexagon: '여섯 중점은 정육각형. 칼날을 조금만 덜 비스듬히.'
          }
        },
        {
          mode: 'slice', solid: 'sphere', target: 'bigCircle', label: '대원 단면',
          prompt: '구를 베어 <b>가장 큰 원(대원)</b>을 납품하라',
          cuts: SPHERE_CUTS, miss: 'sphere-great',
          win: '구는 어느 방향으로 잘라도 원이지만, 중심을 지날 때 반지름이 가장 큽니다.',
          notes: {
            circle: '중심을 비껴가면 작은 원이에요. 칼날을 구의 한가운데로 올려 보세요.'
          }
        },
        {
          mode: 'net', solid: 'cone', label: '원뿔 겉넓이',
          prompt: '원뿔의 <b>전개도</b>를 만들고 겉넓이를 구하라',
          pieces: [
            { type: 'circle', label: '밑면 (원)', need: 1 },
            { type: 'sector', label: '옆면 (부채꼴)', need: 1 },
            { type: 'rect', label: '직사각형', need: 0 },
            { type: 'triangle', label: '삼각형', need: 0 }
          ],
          area: { answer: 4, given: '반지름 1 · 모선 3', eq: 'π×1² + π×1×3 = π + 3π' },
          win: '원뿔은 밑면 1개. 겉넓이 = π + 3π = 4π.',
          miss: 'base-count'
        },
        {
          mode: 'slice', solid: 'cube', target: 'hexagon', label: '정육각형 단면',
          prompt: '마지막 — 정육면체를 베어 <b>정육각형</b> 단면을 납품하라',
          cuts: CUBE_CUTS, miss: 'cube-section',
          win: '여섯 모서리의 중점을 지나면 정육각형. 정육면체 단면의 최대 변의 수입니다.',
          notes: {
            square: '수평은 사각형. 여섯 면이 모두 잘리도록 비스듬히!',
            rect: '세로는 사각형. 여섯 모서리를 반씩 지나게 해 보세요.',
            triangle: '꼭짓점 셋은 삼각형. 칼날을 조금 옮겨 여섯 중점으로.'
          }
        }
      ]
    }
  ];

  /* 무한·타임어택 — 이미 배운 개념만, 새 개념 없음 (§2.3)
     hard: true 는 1단계(쉬움) 무한·타임어택에서 빠지는 주문(원뿔대·정육면체 육각형/삼각형). */
  var ENDLESS_POOL = [
    { mode: 'spin', solid: 'cylinder', planes: SPIN3, miss: 'spin-plane', win: '직사각형 → 원기둥',
      notes: { cone: '직각삼각형을 돌리면 원뿔이에요. 원기둥은 <b>직사각형</b>을 돌립니다.', sphere: '반원을 돌리면 구가 돼요. 원기둥은 <b>직사각형</b>을 돌립니다.' } },
    { mode: 'spin', solid: 'cone', planes: SPIN3, miss: 'spin-plane', win: '직각삼각형 → 원뿔',
      notes: { cylinder: '직사각형을 돌리면 원기둥이에요. 원뿔은 <b>직각삼각형</b>을 돌립니다.', sphere: '반원을 돌리면 구. 원뿔은 <b>직각삼각형</b>을 돌립니다.' } },
    { mode: 'spin', solid: 'sphere', planes: SPIN3, miss: 'spin-plane', win: '반원 → 구',
      notes: { cylinder: '직사각형을 돌리면 원기둥이에요. 구는 <b>반원</b>을 돌립니다.', cone: '직각삼각형을 돌리면 원뿔. 구는 <b>반원</b>을 돌립니다.' } },
    { mode: 'spin', solid: 'frustum', planes: SPIN4, miss: 'spin-plane', win: '직각사다리꼴 → 원뿔대', hard: true,
      notes: { cylinder: '직사각형을 돌리면 원기둥. 위가 좁은 원뿔대는 <b>직각사다리꼴</b>을 돌립니다.', cone: '직각삼각형을 돌리면 원뿔. 원뿔대는 위가 잘린 <b>직각사다리꼴</b>을 돌립니다.', sphere: '반원을 돌리면 구. 원뿔대는 <b>직각사다리꼴</b>을 돌립니다.' } },
    { mode: 'slice', solid: 'cylinder', target: 'circle', cuts: ROUND_CUTS, miss: 'cut-direction', win: '축에 수직 = 원', notes: {} },
    { mode: 'slice', solid: 'cylinder', target: 'rect', cuts: ROUND_CUTS, miss: 'cut-direction', win: '축을 포함 = 직사각형', notes: {} },
    { mode: 'slice', solid: 'cylinder', target: 'ellipse', cuts: ROUND_CUTS, miss: 'cut-direction', win: '비스듬히 = 타원', notes: {} },
    { mode: 'slice', solid: 'cone', target: 'isoTriangle', cuts: ROUND_CUTS, miss: 'cut-direction', win: '축을 포함 = 이등변삼각형', notes: {} },
    { mode: 'slice', solid: 'cone', target: 'circle', cuts: ROUND_CUTS, miss: 'cut-direction', win: '축에 수직 = 원', notes: {} },
    { mode: 'slice', solid: 'frustum', target: 'trapezoid', cuts: ROUND_CUTS, miss: 'cut-direction', win: '축을 포함 = 사다리꼴', notes: {}, hard: true },
    { mode: 'slice', solid: 'cube', target: 'square', cuts: CUBE_CUTS, miss: 'cube-section', win: '윗면에 평행 = 정사각형', notes: {} },
    { mode: 'slice', solid: 'cube', target: 'triangle', cuts: CUBE_CUTS, miss: 'cube-section', win: '세 꼭짓점 = 정삼각형', notes: {}, hard: true },
    { mode: 'slice', solid: 'cube', target: 'hexagon', cuts: CUBE_CUTS, miss: 'cube-section', win: '여섯 중점 = 정육각형', notes: {}, hard: true },
    { mode: 'slice', solid: 'sphere', target: 'bigCircle', cuts: SPHERE_CUTS, miss: 'sphere-great', win: '중심을 지나면 대원', notes: {} },
    { mode: 'slice', solid: 'prism', target: 'rect', cuts: PRISM_CUTS, miss: 'cube-section', win: '세로 = 직사각형', notes: {} },
    { mode: 'pour', vessel: 'sphere', answer: 2, miss: 'cone-third', win: '구 = 원뿔 2컵', under: '덜 찼어요', over: '넘쳤어요' },
    { mode: 'pour', vessel: 'cylinder', answer: 3, miss: 'cone-third', win: '원기둥 = 원뿔 3컵', under: '덜 찼어요', over: '넘쳤어요' },
    { mode: 'pour', vessel: 'cylinder', answer: 1, miss: 'cone-third', win: '뿔 하나 = 1/3', under: '덜 찼어요', over: '넘쳤어요' }
  ];

  var TOTAL = STAGES.reduce(function (a, s) { return a + s.rounds.length; }, 0);

  /* ------------------------------------------------------------------ 난이도
     1단계(쉬움) / 2단계(도전). 2단계는 위 STAGES 그대로이고,
     1단계는 EASY 블록의 주문으로 갈아 끼운 사본이다(스테이지 수·순서·배지 동일).
     1단계는 개념 확인만 남긴다 — 원뿔대·비스듬 타원·정육면체 육각형 같은
     겉도는 단면과 2/3 분량 붓기는 2단계로 미루고, 기본 3회전체·기본 단면·
     통째로 붓기·전개도 조각 세기로 구성한다. 제한 시간·판정 완화는 engine이 담당. */
  var LEVELS = [
    { id: 1, name: '1단계', tag: '쉬움', note: '개념 확인 주문 · 작업 시간 1.5배 · 돌리기 70%' },
    { id: 2, name: '2단계', tag: '도전', note: '기존 주문 · 원래 작업 시간 · 빠른 손맛' }
  ];

  var EASY = {
    /* ② 기본 1 — 회전체의 단면: 기본 3회전체와 축 수직·축 포함 단면만 */
    s2: {
      tip: '칼날 방향 3개. 축에 수직이면 원, 축을 포함하면 직사각형·삼각형.',
      rounds: [
        {
          mode: 'spin', solid: 'sphere', planes: SPIN3, label: '구',
          prompt: '<b>구</b> 주문 — 평면도형을 축 둘레로 돌려 납품하라',
          miss: 'spin-plane',
          win: '반원을 지름(축)에 붙여 돌리면 구가 됩니다. 어느 방향으로 잘라도 단면은 원.',
          notes: {
            cylinder: '직사각형을 돌리면 원기둥이에요. 구는 <b>반원</b>을 돌립니다.',
            cone: '직각삼각형을 돌리면 원뿔. 구는 <b>반원</b>을 돌립니다.'
          }
        },
        {
          mode: 'slice', solid: 'cylinder', target: 'circle', label: '원 단면',
          prompt: '원기둥을 베어 <b>밑면과 같은 원</b> 단면을 납품하라',
          cuts: ROUND_CUTS, miss: 'cut-direction',
          win: '축에 수직인 칼날은 밑면과 같은 모양의 원을 남깁니다.',
          hint: '축(가운데 세로선)에 직각으로 칼날을 눕혀 보세요.',
          notes: {
            rect: '축을 포함해 자르면 직사각형이 나와요. 밑면과 나란한 칼날이 필요합니다.',
            ellipse: '비스듬히 지나가면 타원이 나와요. 칼날을 수평으로 눕혀 보세요.'
          }
        },
        {
          mode: 'slice', solid: 'cylinder', target: 'rect', label: '직사각형 단면',
          prompt: '원기둥을 베어 <b>직사각형</b> 단면을 납품하라',
          cuts: ROUND_CUTS, miss: 'cut-direction',
          win: '축을 포함하는 평면으로 자르면 가로가 지름, 세로가 높이인 직사각형이 나옵니다.',
          hint: '칼날을 세로로 세워 축을 통과시켜 보세요.',
          notes: {
            circle: '수직으로 자르면 원이에요. 칼날을 세워 축을 따라가야 합니다.',
            ellipse: '비스듬히 자르면 타원. 축을 통과하는 세로 칼날이 직사각형을 만듭니다.'
          }
        },
        {
          mode: 'slice', solid: 'cone', target: 'isoTriangle', label: '삼각형 단면',
          prompt: '원뿔을 베어 <b>삼각형</b> 단면을 납품하라',
          cuts: ROUND_CUTS, miss: 'cut-direction',
          win: '축을 포함해 세로로 가르면 꼭짓점과 밑면의 지름이 만나 이등변삼각형이 됩니다.',
          hint: '축을 포함하는 세로 칼날 — 뿔을 반으로 갈라 보세요.',
          notes: {
            circle: '축에 수직으로 자르면 원이에요. 뿔을 세로로 갈라야 삼각형이 보입니다.',
            ellipse: '밑면을 모두 지나는 비스듬한 절단이면 타원이에요(기울기가 크면 모양이 달라져요). 축을 통과하는 세로 칼날을 세워 보세요.'
          }
        },
        {
          mode: 'slice', solid: 'sphere', target: 'bigCircle', label: '대원 단면',
          prompt: '구를 베어 <b>가장 큰 원(대원)</b>을 납품하라',
          cuts: SPHERE_CUTS, miss: 'sphere-great',
          win: '구는 어느 방향으로 잘라도 원이지만, 중심을 지날 때 반지름이 가장 큽니다.',
          hint: '칼날을 구의 한가운데로 올려 보세요.',
          notes: {
            circle: '중심을 비껴가면 작은 원이에요. 칼날을 구의 한가운데로 올려 보세요.'
          }
        }
      ]
    },

    /* ③ 기본 2 — 다면체: 윗면 평행(정사각형)과 삼각기둥 기본 단면만 */
    s3: {
      tip: '칼날 방향 4개. 정육면체는 윗면에 평행, 삼각기둥은 밑면 평행·세로만 나옵니다.',
      rounds: [
        {
          mode: 'slice', solid: 'cube', target: 'square', label: '정사각형 단면',
          prompt: '정육면체를 베어 <b>정사각형</b> 단면을 납품하라',
          cuts: CUBE_CUTS, miss: 'cube-section',
          credit: '정육면체 — 면 6 · 모서리 12 · 꼭짓점 8',
          win: '윗면에 평행하게 자르면 잘린 높이마다 정사각형이 나옵니다.',
          hint: '칼날을 수평으로 눕혀 윗면과 나란히!',
          notes: {
            rect: '두 모서리를 지나 세로로 자르면 가로가 √2배인 직사각형이에요.',
            triangle: '세 꼭짓점을 지나면 정삼각형. 정사각형은 윗면과 나란히!',
            hexagon: '여섯 중점을 지나면 정육각형이에요. 윗면과 나란히 자르면 정사각형.'
          }
        },
        {
          mode: 'slice', solid: 'prism', target: 'triangle', label: '삼각형 단면',
          prompt: '삼각기둥을 베어 <b>밑면과 합동인 삼각형</b>을 납품하라',
          cuts: PRISM_CUTS, miss: 'cube-section',
          credit: '삼각기둥 — 면 5 · 모서리 9 · 꼭짓점 6',
          win: '밑면에 평행하게 자르면 어느 높이에서든 밑면과 합동인 삼각형이 나옵니다.',
          hint: '밑면과 나란한 칼날을 눕혀 보세요.',
          notes: {
            rect: '세로로 자르면 직사각형. 밑면과 나란한 칼날이 삼각형을 만듭니다.'
          }
        },
        {
          mode: 'slice', solid: 'prism', target: 'rect', label: '직사각형 단면',
          prompt: '삼각기둥을 베어 <b>직사각형</b> 단면을 납품하라',
          cuts: PRISM_CUTS, miss: 'cube-section',
          credit: '삼각기둥 — 면 5 · 모서리 9 · 꼭짓점 6',
          win: '옆면과 나란히 세로로 자르면 직사각형 — 높이는 기둥의 높이입니다.',
          hint: '칼날을 세워 옆면을 따라 내려 보세요.',
          notes: {
            triangle: '밑면에 평행하면 밑면과 합동인 삼각형! 직사각형은 세로로 잘라야 합니다.'
          }
        },
        {
          mode: 'slice', solid: 'cube', target: 'rect', label: '직사각형 단면',
          prompt: '정육면체를 베어 <b>직사각형</b> 단면을 납품하라',
          cuts: CUBE_CUTS, miss: 'cube-section',
          credit: '정육면체 — 면 6 · 모서리 12 · 꼭짓점 8',
          win: '마주 보는 두 모서리를 지나게 세로로 자르면 가로가 √2배 긴 직사각형이 나옵니다.',
          hint: '칼날을 세워 모서리 하나를 통과시켜 보세요.',
          notes: {
            square: '윗면에 평행하면 정사각형. 모서리를 따라 세로로 세워 보세요.',
            triangle: '비스듬히 세 꼭짓점을 지나면 정삼각형이에요.',
            hexagon: '여섯 중점을 지나면 정육각형. 두 모서리만 지나게 해 보세요.'
          }
        }
      ]
    },

    /* ④ 기본 3 — 물 붓기: 통째로 채우는 3주문만 */
    s4: {
      tip: '통째로 채우는 주문만 나옵니다. [한 컵] 버튼으로도 붓습니다.',
      rounds: [
        {
          mode: 'pour', vessel: 'sphere', answer: 2, gauge: true, label: '구 2컵',
          prompt: '원뿔 컵으로 <b>구 그릇</b>을 가득 채워 납품하라',
          fillNote: '같은 반지름의 구',
          win: '구는 원뿔 2컵. 원뿔 1 : 구 2 : 원기둥 3의 가운데 값입니다.',
          under: '아직 덜 찼습니다. 물이 모자라요 — 한 컵 더.',
          over: '넘쳤어요! 구는 원뿔 2컵에서 가득 찹니다.',
          miss: 'cone-third'
        },
        {
          mode: 'pour', vessel: 'cylinder', answer: 3, label: '기둥 3컵',
          prompt: '원뿔 컵으로 <b>원기둥 그릇</b>을 가득 채워 납품하라',
          fillNote: '높이 = 지름인 원기둥',
          win: '원기둥은 원뿔 3컵. 원뿔의 세 배입니다.',
          under: '아직 덜 찼습니다. 원기둥은 3컵이에요.',
          over: '넘쳤어요! 원기둥은 원뿔 3컵에서 가득 찹니다.',
          miss: 'cone-third'
        },
        {
          mode: 'pour', vessel: 'sphere', answer: 1, label: '구 절반',
          prompt: '원뿔 컵으로 <b>구 그릇의 절반</b>만 채워 납품하라',
          fillNote: '구 부피의 1/2',
          win: '구 절반 = 원뿔 1컵. 구 전체가 2컵이라 절반은 1컵입니다.',
          under: '절반보다 적어요. 구는 2컵이니 절반은 1컵.',
          over: '절반을 넘었어요! 구 전체가 2컵입니다.',
          miss: 'cone-third'
        }
      ]
    },

    /* ⑤ 응용 — 전개도: 작은 수(반지름 1 · 높이 2 · 모선 2)로 암산되는 겉넓이 */
    s5: {
      tip: '조각 카드 −/+ 로 전개도 완성 → [접기] → π 계수 고르기. 수는 작습니다.',
      rounds: [
        {
          mode: 'net', solid: 'cylinder', label: '원기둥 전개도',
          prompt: '원기둥의 <b>전개도</b>를 만들고 겉넓이를 구하라',
          pieces: [
            { type: 'circle', label: '밑면 (원)', need: 2 },
            { type: 'rect', label: '옆면 (직사각형)', need: 1 },
            { type: 'sector', label: '부채꼴', need: 0 },
            { type: 'triangle', label: '삼각형', need: 0 }
          ],
          area: { answer: 6, given: '반지름 1 · 높이 2', eq: '2π×1² + 2π×1×2 = 2π + 4π' },
          win: '밑면 원 2개 + 옆면 직사각형 1개 → 겉넓이 6π.',
          miss: 'base-count'
        },
        {
          mode: 'net', solid: 'cone', label: '원뿔 전개도',
          prompt: '원뿔의 <b>전개도</b>를 만들고 겉넓이를 구하라',
          pieces: [
            { type: 'circle', label: '밑면 (원)', need: 1 },
            { type: 'sector', label: '옆면 (부채꼴)', need: 1 },
            { type: 'rect', label: '직사각형', need: 0 },
            { type: 'triangle', label: '삼각형', need: 0 }
          ],
          area: { answer: 3, given: '반지름 1 · 모선 2', eq: 'π×1² + π×1×2 = π + 2π' },
          win: '밑면 원 1개 + 옆면 부채꼴 1개 → 겉넓이 3π. 원뿔의 밑면은 하나입니다.',
          miss: 'base-count'
        },
        {
          mode: 'net', solid: 'tetra', label: '정사면체 전개도',
          prompt: '<b>정사면체</b>의 전개도를 만들어라',
          pieces: [
            { type: 'triangle', label: '정삼각형', need: 4 },
            { type: 'square', label: '정사각형', need: 0 },
            { type: 'circle', label: '원', need: 0 }
          ],
          credit: '정사면체 — 면 4 · 모서리 6 · 꼭짓점 4',
          win: '정사면체는 정삼각형 4장. 정다면체 중 면이 가장 적습니다.',
          miss: 'base-count'
        },
        {
          mode: 'net', solid: 'prism', label: '삼각기둥 전개도',
          prompt: '<b>삼각기둥</b>의 전개도를 만들어라',
          pieces: [
            { type: 'triangle', label: '삼각형 밑면', need: 2 },
            { type: 'rect', label: '직사각형 옆면', need: 3 },
            { type: 'circle', label: '원', need: 0 },
            { type: 'sector', label: '부채꼴', need: 0 }
          ],
          credit: '삼각기둥 — 면 5 · 모서리 9 · 꼭짓점 6',
          win: '삼각기둥은 삼각형 2장 + 직사각형 3장. 옆면이 세 개입니다.',
          miss: 'base-count'
        }
      ]
    },

    /* ⑥ 보스 — 기본 개념 7주문. 시간은 engine이 1.5배로 준다 */
    s6: {
      tip: '기본 개념만 모았습니다. 함정 7개, 작업 시간은 넉넉합니다.',
      rounds: [
        {
          mode: 'spin', solid: 'cylinder', planes: SPIN3, label: '원기둥',
          prompt: '<b>원기둥</b> 주문 — 평면도형을 축 둘레로 돌려 납품하라',
          miss: 'spin-plane',
          win: '직사각형을 축에 붙여 한 바퀴 돌리면 원기둥이 됩니다. 밑면은 원 2개.',
          notes: {
            cone: '직각삼각형을 돌리면 원뿔이 나와요. 원기둥은 <b>직사각형</b>을 돌립니다.',
            sphere: '반원을 돌리면 구가 나와요. 원기둥은 <b>직사각형</b>을 돌립니다.'
          }
        },
        {
          mode: 'slice', solid: 'cube', target: 'square', label: '정사각형 단면',
          prompt: '정육면체를 베어 <b>정사각형</b> 단면을 납품하라',
          cuts: CUBE_CUTS, miss: 'cube-section',
          win: '윗면에 평행 = 정사각형. 잘린 높이마다 정사각형이 나옵니다.',
          hint: '칼날을 윗면과 나란히 눕혀 보세요.',
          notes: {
            rect: '세로로 자르면 직사각형. 윗면과 나란한 칼날이 정사각형을 만듭니다.',
            triangle: '세 꼭짓점을 지나면 정삼각형이에요.',
            hexagon: '여섯 중점을 지나면 정육각형이에요.'
          }
        },
        {
          mode: 'pour', vessel: 'cylinder', answer: 3, label: '기둥 3컵',
          prompt: '원뿔 컵으로 <b>원기둥 그릇</b>을 가득 채워 납품하라',
          fillNote: '높이 = 지름인 원기둥',
          win: '원기둥은 원뿔 3컵 — 원뿔 1 : 구 2 : 원기둥 3.',
          under: '아직 덜 찼습니다. 원기둥은 3컵이에요.',
          over: '넘쳤어요! 원기둥은 원뿔 3컵에서 가득 찹니다.',
          miss: 'cone-third'
        },
        {
          mode: 'slice', solid: 'cone', target: 'isoTriangle', label: '삼각형 단면',
          prompt: '원뿔을 베어 <b>삼각형</b> 단면을 납품하라',
          cuts: ROUND_CUTS, miss: 'cut-direction',
          win: '축을 포함해 세로로 가르면 이등변삼각형. 원뿔도 세로로 가르면 삼각형입니다.',
          hint: '축을 통과하는 세로 칼날!',
          notes: {
            circle: '축에 수직으로 자르면 원이에요. 뿔을 세로로 갈라야 삼각형이 보입니다.',
            ellipse: '밑면을 모두 지나는 비스듬한 절단이면 타원이에요(기울기가 크면 모양이 달라져요). 축을 통과하는 세로 칼날을 세워 보세요.'
          }
        },
        {
          mode: 'slice', solid: 'sphere', target: 'bigCircle', label: '대원 단면',
          prompt: '구를 베어 <b>가장 큰 원(대원)</b>을 납품하라',
          cuts: SPHERE_CUTS, miss: 'sphere-great',
          win: '구는 어느 방향으로 잘라도 원이지만, 중심을 지날 때 반지름이 가장 큽니다.',
          hint: '칼날을 구의 한가운데로!',
          notes: {
            circle: '중심을 비껴가면 작은 원이에요. 칼날을 구의 한가운데로 올려 보세요.'
          }
        },
        {
          mode: 'net', solid: 'cone', label: '원뿔 겉넓이',
          prompt: '원뿔의 <b>전개도</b>를 만들고 겉넓이를 구하라',
          pieces: [
            { type: 'circle', label: '밑면 (원)', need: 1 },
            { type: 'sector', label: '옆면 (부채꼴)', need: 1 },
            { type: 'rect', label: '직사각형', need: 0 },
            { type: 'triangle', label: '삼각형', need: 0 }
          ],
          area: { answer: 3, given: '반지름 1 · 모선 2', eq: 'π×1² + π×1×2 = π + 2π' },
          win: '원뿔은 밑면 1개. 겉넓이 = π + 2π = 3π.',
          miss: 'base-count'
        },
        {
          mode: 'slice', solid: 'cylinder', target: 'circle', label: '원 단면',
          prompt: '마지막 — 원기둥을 베어 <b>원</b> 단면을 납품하라',
          cuts: ROUND_CUTS, miss: 'cut-direction',
          win: '축에 수직 = 원. 같은 원기둥도 세로로 가르면 직사각형이 됩니다.',
          hint: '칼날을 수평으로 눕혀 보세요.',
          notes: {
            rect: '축을 포함하면 직사각형 — 그건 반대 방향이에요. 원은 축에 수직!',
            ellipse: '밑면을 모두 지나는 비스듬한 절단이면 타원. 축에 딱 맞춰 직각으로 눕혀 보세요.'
          }
        }
      ]
    }
  };

  function makeEasy(st) {
    var out = {}, k;
    for (k in st) if (Object.prototype.hasOwnProperty.call(st, k)) out[k] = st[k];
    var e = EASY[st.id];
    if (e) {
      if (e.rounds) out.rounds = e.rounds;
      if (e.tip) out.tip = e.tip;
      if (e.intro) out.intro = e.intro;
    }
    out.easyOf = st.id;
    return out;
  }

  var STAGES_EASY = STAGES.map(makeEasy);

  function stagesFor(lv) { return lv === 1 ? STAGES_EASY : STAGES; }
  function levelInfo(lv) { return LEVELS[lv === 1 ? 0 : 1]; }

  global.UNIT6_DATA = {
    GAME: GAME,
    SHAPES: SHAPES,
    PLANES: PLANES,
    SOLID_NAME: SOLID_NAME,
    MISS: MISS,
    STAGES: STAGES,
    STAGES_EASY: STAGES_EASY,
    LEVELS: LEVELS,
    stagesFor: stagesFor,
    levelInfo: levelInfo,
    ENDLESS_POOL: ENDLESS_POOL,
    TOTAL_ROUNDS: TOTAL
  };
})(window);
