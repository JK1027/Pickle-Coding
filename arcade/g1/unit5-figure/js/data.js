/* ==========================================================================
   arcade/unit5-figure/js/data.js — 「레이저 작도 · 크리스탈 기하 공방」 데이터
   중1 수학 5단원 · 기본 도형과 작도
   · 스테이지 5단 / 미션(개념 질문) / 오개념 코드 / 도형 장면 정의
   · 엔진은 이 파일만 읽어 문제를 낸다. 문제 추가 = 이 파일만 고치기.

   장면(scene) 좌표계
     · 꼭짓점(발광기)은 언제나 장면의 원점 (0, 0) — 화면 가운데.
     · x 오른쪽 +, y 위쪽 +, 단위는 작도대 반지름(1 = 가장자리).
     · 각도 a는 +x축에서 시계 반대 방향으로 잰 값(0~359).
   크리스탈(crystals)
     · { a: 각도, r: 거리(0~0.9), code: 오개념 코드 | null(정답) }
     · 정답 크리스탈은 스테이지마다 정확히 1개.
   ========================================================================== */
(function (global) {
  'use strict';

  /* ---------------------------------------------------------------- 오개념 코드
     저장(misses) · 리포트 · 피드백 문구가 같은 코드를 공유한다. (설정집 §3.5)
     · label: 피드백 카드 제목 / note: 1~2줄 설명 / tag: 짧은 개념 이름(분류·요약용) */
  var CODES = {
    /* ① 점·선·면, 직선·반직선·선분 */
    'ray-direction': {
      tag: '반직선 방향', label: '반직선의 방향을 반대로 조준',
      note: '반직선 AB는 A에서 시작해 B를 지나 나아가요. 반직선 BA는 반대쪽으로 나아갑니다. 시작점이 먼저입니다.'
    },
    'line-name': {
      tag: '직선·반직선·선분', label: '직선·반직선·선분의 이름 혼동',
      note: '직선은 양쪽으로, 반직선은 한쪽으로 끝없이 이어져요. 선분만 두 점 사이에서 끝납니다.'
    },
    'segment-ray': {
      tag: '선분·반직선', label: '선분을 반직선·직선으로 착각',
      note: '선분 AB는 두 점 A, B 사이에서 끝나요. 양쪽으로 늘리면 직선, 한쪽으로만 늘리면 반직선입니다.'
    },
    'point-line-face': {
      tag: '점·선·면', label: '점·선·면의 뜻 혼동',
      note: '점이 움직인 자취가 선, 선이 움직인 자취가 면이에요. 점은 크기가 없습니다.'
    },
    'aim-off': {
      tag: '조준 방향', label: '방향을 놓쳐 빗나감',
      note: '시작점에서 목표 점까지 곧게 잇는 방향을 먼저 눈으로 그어 보세요.'
    },
    'midpoint': {
      tag: '중점', label: '중점·꼭짓점·교점 혼동',
      note: '선분의 한가운데를 똑같이 나누는 점이 중점이에요. 두 변이 만나는 점은 꼭짓점, 두 선이 만나는 점은 교점입니다.'
    },

    /* ② 각과 맞꼭지각 */
    'angle-type': {
      tag: '예각·직각·둔각', label: '예각·직각·둔각 구분 오류',
      note: '90°보다 작으면 예각, 90°면 직각, 90°보다 크고 180°보다 작으면 둔각이에요.'
    },
    'vertical-misid': {
      tag: '맞꼭지각', label: '맞꼭지각을 잘못 고름',
      note: '맞꼭지각은 두 직선이 만나서 마주 보는 각이에요. 빛나는 각 자체가 아니라 그 반대쪽입니다.'
    },
    'adjacent-as-vertical': {
      tag: '이웃각·맞꼭지각', label: '이웃각을 맞꼭지각으로 고름',
      note: '이웃각은 한 변을 함께 쓰는 각이라 크기가 다를 수 있어요. 맞꼭지각은 꼭짓점만 함께 씁니다.'
    },
    'vertical-sum': {
      tag: '맞꼭지각 크기', label: '맞꼭지각의 크기 계산 오류',
      note: '맞꼭지각은 크기가 서로 같아요. 180°에서 빼는 것은 이웃각(평각)일 때입니다.'
    },
    'adjacent-sum': {
      tag: '이웃각의 크기', label: '이웃각의 크기 계산 오류',
      note: '직선 위에서 한 변을 함께 쓰는 이웃한 두 각의 합은 180°예요. 180° − 60° = 120°입니다.'
    },
    'perpendicular': {
      tag: '수직·평행', label: '수직과 평행 혼동',
      note: '두 직선이 90°로 만나면 수직이에요. 아무리 늘여도 만나지 않을 때가 평행입니다.'
    },

    /* ③ 평행선과 동위각·엇각 */
    'corresponding-alternate': {
      tag: '동위각·엇각', label: '동위각과 엇각 혼동',
      note: '동위각은 두 직선에서 같은 쪽·같은 위치의 각, 엇각은 서로 반대쪽 안쪽에 있는 각이에요.'
    },
    'same-side-interior': {
      tag: '동측내각', label: '동측내각을 동위각으로 봄',
      note: '같은 쪽에 나란히 있는 안쪽 두 각은 크기가 같지 않아요. 합이 180°가 됩니다.'
    },
    'same-side-vs-alternate': {
      tag: '동측내각·엇각', label: '동측내각과 엇각·동위각 혼동',
      note: '동측내각은 두 교차점에서 같은 쪽 안쪽에 나란히 있는 두 각이에요. 반대쪽 안쪽(엇각)이나 바깥쪽(동위각) 자리와 헷갈리지 마세요.'
    },
    'vertical-instead': {
      tag: '맞꼭지각 자리', label: '맞꼭지각 자리를 잘못 고름',
      note: '빛나는 각의 맞꼭지각(반대쪽)이 아니라, 아래 교차점에서 질문한 관계(동측내각·엇각·동위각)의 자리를 찾으세요.'
    },
    'parallel-corresponding': {
      tag: '평행선의 동위각', label: '평행한데 동위각이 다르다고 봄',
      note: '두 직선이 평행하면 동위각과 엇각의 크기는 서로 같아요. 두 직선이 벌어질 때만 동위각이 달라집니다.'
    },
    'parallel-assumed': {
      tag: '평행 조건', label: '평행하지 않은데 동위각이 같다고 봄',
      note: '동위각이 같으려면 두 직선이 평행해야 해요. 두 직선이 벌어지면 동위각도 달라집니다.'
    },
    'parallel-condition': {
      tag: '평행 조건', label: '평행 조건 오해',
      note: '동위각(또는 엇각)의 크기가 같으면 두 직선은 평행해요. 이것이 평행을 확인하는 방법입니다.'
    },

    /* ④ 삼각형의 작도 */
    'triangle-inequality': {
      tag: '삼각형 성립 조건', label: '삼각형 성립 조건 위반',
      note: '가장 긴 변이 나머지 두 변의 길이의 합보다 짧아야 삼각형이 만들어져요.'
    },
    'triangle-inequality-equal': {
      tag: '삼각형 성립 조건', label: '합과 같은 길이도 삼각형이라 봄',
      note: '가장 긴 변이 나머지 두 변의 합과 같으면 두 변이 한 줄로 펴져요. 삼각형이 되지 않습니다.'
    },
    'compass-role': {
      tag: '자·컴퍼스', label: '자와 컴퍼스의 역할 혼동',
      note: '길이와 각을 그대로 옮기는 것은 컴퍼스예요. 눈금 없는 자는 곧은 선을 긋는 데 씁니다.'
    },
    'construct-order': {
      tag: '작도 순서', label: '작도 순서 오류',
      note: '세 변이 주어지면 한 변을 먼저 긋고, 컴퍼스로 나머지 두 변의 길이를 옮겨 만나는 점을 찾아요.'
    },

    /* ⑤ 삼각형의 합동 조건 */
    'ssa-congruent': {
      tag: 'SSA', label: 'SSA를 합동 조건으로 봄',
      note: '두 변과 끼인각이 아니면 삼각형이 두 가지로 만들어져요. 그래서 SSA로는 합동을 말할 수 없습니다.'
    },
    'aaa-congruent': {
      tag: 'AAA', label: 'AAA(세 각)를 합동 조건으로 봄',
      note: '세 각이 같아도 크기가 다른 삼각형이 있어요. 모양만 같고 합동은 아닙니다.'
    },
    'congruence-condition': {
      tag: '합동 조건', label: '합동 조건(SSS·SAS·ASA) 판정 오류',
      note: '주어진 부분이 세 변(SSS), 두 변과 끼인각(SAS), 한 변과 양 끝각(ASA)인지 확인하세요.'
    },
    'congruence-parts': {
      tag: '대응변·대응각', label: '대응하는 부분 표시를 잘못 읽음',
      note: '같은 표시(눈금·호)가 붙은 변과 각끼리 대응해요. 대응을 먼저 맞춰 보세요.'
    },

    /* 공통 */
    'timeout': {
      tag: '시간 초과', label: '시간 초과',
      note: '조준이 늦었어요. 주어진 각의 위치를 먼저 확인하면 빨라집니다.'
    }
  };

  /* ---------------------------------------------------------------- 헬퍼 */
  function A(a, r, code) { return { a: a, r: r, code: code || null }; }
  /* 정답 크리스탈은 code 를 주지 않는다 */
  function OK(a, r) { return { a: a, r: r === undefined ? 0.68 : r, code: null }; }

  function aim(ask, scene, crystals, opt) {
    return Object.assign({ kind: 'aim', ask: ask, scene: scene, crystals: crystals }, opt || {});
  }
  function pick(ask, scene, opts, code, opt) {
    return Object.assign({ kind: 'pick', ask: ask, scene: scene, opts: opts, code: code }, opt || {});
  }
  /* 칩 옵션 — ok 플래그가 붙은 하나가 정답 */
  function O(t, code) { return { t: t, code: code || null }; }
  function P(t, opt) { return Object.assign({ t: t, ok: true }, opt || {}); }

  /* 교차하는 두 직선 — phi: 비스듬한 직선의 각도 */
  function cross(phi, givenFrom, givenTo, label, extra) {
    /* adj: 직선 위에서 빛나는 각과 이웃한 각을 '?' 호로 함께 표시 */
    return Object.assign({ t: 'cross', phi: phi, given: [givenFrom, givenTo], label: label || ((givenTo - givenFrom) + '°') }, extra || {});
  }

  /* 평행선 두 개 + 횡단선 — phi: 횡단선이 위로 뻗는 각도(90~175) */
  var P_Y = 0.78, N_Y = 0;
  function parallel(phi, extra) {
    var given = 180 - phi;                 /* A에서 빛나는 각의 크기 */
    var sectors = [0, phi, 180, 360 - (180 - phi) ];  /* B 주변 네 방향(정렬) */
    /* B 주변 네 구역의 이등분 방향 */
    var dirs = {
      interiorRight: phi / 2,              /* 0 ~ phi : 횡단선 오른쪽, 두 평행선 사이 */
      altInterior: (phi + 180) / 2,        /* phi ~ 180 : 엇각 자리 */
      exteriorLeft: phi / 2 + 180,         /* 180 ~ phi+180 */
      corresponding: phi / 2 + 270         /* phi+180 ~ 360 : 동위각 자리 */
    };
    return Object.assign({
      t: 'parallel', phi: phi, givenLabel: given + '°', given: given,
      y: { m: P_Y, n: N_Y }, dirs: dirs
    }, extra || {});
  }

  var STAGES = [
    /* ================================================== ① 점·선·면 · 직선/반직선/선분 */
    {
      id: 's1', badge: '①', name: '점 · 선 · 면, 직선과 반직선', short: '직선·반직선',
      concept: '점이 움직인 자취가 선, 선이 움직인 자취가 면이에요. 직선은 양쪽으로, 반직선은 한쪽으로, 선분은 두 점 사이에서 끝납니다.',
      text: '수정 기하 공방의 <b>작도대</b>가 켜졌어요. 가운데 <b>발광기</b>에서 빛이 나갑니다. 화면을 <b>끌어 빛의 방향</b>을 돌리고, <b>탭해서 발사</b>해 크리스탈을 맞히세요. 먼저 <b>반직선 AB</b> — 점 A에서 B를 지나 계속 나아가는 방향입니다.',
      tip: '점 A와 B를 잇는 <b>점선</b>이 방향을 보여 줘요. <b>B 너머</b>와 <b>A 반대쪽</b> 중 어디로 나아가는지가 반직선의 이름을 정합니다.',
      guide: [
        ['점', '크기가 없고 위치만 있음'],
        ['선', '점이 움직인 자취'],
        ['면', '선이 움직인 자취'],
        ['직선 AB', 'A, B를 지나 양쪽으로 끝없이'],
        ['반직선 AB', 'A에서 시작해 B 쪽으로 끝없이'],
        ['선분 AB', 'A와 B 사이에서 끝남']
      ],
      goal: { kills: 9 }, clock: 9.5,
      missions: [
        aim('점 A에서 점 B를 지나 <b>그 너머</b>로 — <b>반직선 AB</b>를 조준하라',
          { t: 'points', ang: 55, len: 0.44, nameA: 'A', nameB: 'B' },
          [OK(55, 0.80), A(235, 0.62, 'ray-direction'), A(140, 0.60, 'ray-direction'), A(325, 0.60, 'ray-direction')]),

        aim('B에서 A 쪽으로 뻗는 빛 — <b>반직선 BA</b>를 조준하라',
          { t: 'points', ang: 55, len: 0.44, nameA: 'A', nameB: 'B' },
          [OK(235, 0.80), A(55, 0.62, 'ray-direction'), A(140, 0.60, 'ray-direction'), A(325, 0.60, 'ray-direction')]),

        pick('㉠처럼 A와 B를 지나 <b>양쪽으로 끝없이</b> 뻗는 빛의 이름은?',
          { t: 'beam', type: 'line', ang: 55 },
          [P('직선 AB'), O('반직선 AB', 'line-name'), O('반직선 BA', 'line-name'), O('선분 AB', 'segment-ray')], 'line-name'),

        pick('㉠처럼 A에서 시작해 B를 지나 <b>한쪽으로만</b> 뻗는 빛의 이름은?',
          { t: 'beam', type: 'rayAB', ang: 55 },
          [P('반직선 AB'), O('직선 AB', 'line-name'), O('반직선 BA', 'ray-direction'), O('선분 AB', 'segment-ray')], 'line-name'),

        pick('㉠처럼 A와 B <b>사이에서 끝나는</b> 빛의 이름은?',
          { t: 'beam', type: 'seg', ang: 55 },
          [P('선분 AB'), O('직선 AB', 'line-name'), O('반직선 AB', 'segment-ray'), O('반직선 BA', 'ray-direction')], 'segment-ray'),

        aim('점 A에서 점 B를 지나 <b>위쪽으로</b> 뻗는 반직선 AB를 조준하라',
          { t: 'points', ang: 125, len: 0.42, nameA: 'A', nameB: 'B' },
          [OK(125, 0.80), A(305, 0.62, 'ray-direction'), A(35, 0.60, 'ray-direction'), A(215, 0.60, 'ray-direction')]),

        aim('B에서 A를 지나 <b>왼쪽 아래</b>로 뻗는 반직선 BA를 조준하라',
          { t: 'points', ang: 30, len: 0.40, nameA: 'A', nameB: 'B' },
          [OK(210, 0.80), A(30, 0.62, 'ray-direction'), A(110, 0.60, 'ray-direction'), A(290, 0.60, 'ray-direction')]),

        pick('선분 AB를 <b>양쪽으로 끝없이</b> 늘인 것은?',
          { t: 'beam', type: 'seg', ang: 55 },
          [P('직선 AB'), O('반직선 AB', 'segment-ray'), O('반직선 BA', 'ray-direction'), O('선분 AB', 'line-name')], 'segment-ray'),

        pick('점이 움직인 자취는 무엇인가?',
          { t: 'points', ang: 55, len: 0.40, nameA: 'A', nameB: 'B', quiet: true },
          [P('선'), O('면', 'point-line-face'), O('점', 'point-line-face'), O('각', 'point-line-face')], 'point-line-face')
      ]
    },

    /* ============================================================ ② 각과 맞꼭지각 */
    {
      id: 's2', badge: '②', name: '각과 맞꼭지각', short: '맞꼭지각',
      concept: '각은 두 반직선이 벌어진 정도예요. 두 직선이 만나면 맞꼭지각이 두 쌍 생기고, 맞꼭지각의 크기는 서로 같습니다.',
      text: '수정 결정이 <b>두 직선</b>으로 갈라졌어요. 빛나는 각의 <b>맞꼭지각</b>을 찾아 조준하세요. 마주 보는 각은 크기가 같고, 이웃한 각은 180°를 이룹니다. 네 구역에 떠 있는 크리스탈 중 알맞은 것을 골라야 합니다.',
      tip: '<b>맞꼭지각 = 꼭짓점만 함께 쓰는 마주 보는 각</b>. 색이 다른 호가 빛나는 각이에요. 그 반대쪽 구역을 노리세요.',
      guide: [
        ['예각', '0° < 각 < 90°'],
        ['직각', '각 = 90°'],
        ['둔각', '90° < 각 < 180°'],
        ['평각', '각 = 180° (직선)'],
        ['맞꼭지각', '마주 보는 각 · 크기 같음'],
        ['이웃각', '한 변을 함께 씀 · 합 180°']
      ],
      goal: { kills: 9 }, clock: 9.0,
      missions: [
        aim('빛나는 <b>50°</b>의 맞꼭지각을 조준하라',
          cross(50, 0, 50, '50°'),
          [OK(205, 0.68), A(25, 0.68, 'vertical-misid'), A(115, 0.66, 'adjacent-as-vertical'), A(295, 0.66, 'adjacent-as-vertical')]),

        aim('빛나는 <b>115°</b>의 맞꼭지각을 조준하라',
          cross(115, 0, 115, '115°'),
          [OK(238, 0.68), A(58, 0.68, 'vertical-misid'), A(148, 0.66, 'adjacent-as-vertical'), A(328, 0.66, 'adjacent-as-vertical')]),

        pick('빛나는 각은 어떤 각인가?',
          { t: 'angle', a: 65, label: '65°' },
          [P('예각'), O('직각', 'angle-type'), O('둔각', 'angle-type'), O('평각', 'angle-type')], 'angle-type'),

        pick('빛나는 각은 어떤 각인가?',
          { t: 'angle', a: 90, label: '90°' },
          [P('직각'), O('예각', 'angle-type'), O('둔각', 'angle-type'), O('평각', 'angle-type')], 'angle-type'),

        pick('빛나는 각은 어떤 각인가?',
          { t: 'angle', a: 130, label: '130°' },
          [P('둔각'), O('예각', 'angle-type'), O('직각', 'angle-type'), O('평각', 'angle-type')], 'angle-type'),

        aim('빛나는 <b>40°</b>의 맞꼭지각을 조준하라',
          cross(40, 0, 40, '40°'),
          [OK(200, 0.68), A(20, 0.68, 'vertical-misid'), A(110, 0.66, 'adjacent-as-vertical'), A(290, 0.66, 'adjacent-as-vertical')]),

        aim('빛나는 <b>120°</b>의 맞꼭지각을 조준하라',
          cross(60, 60, 180, '120°'),
          /* 맞꼭지각 자리는 [240°, 360°] — 정답 크리스탈을 그 한가운데(300°)에 둔다 */
          [OK(300, 0.68), A(120, 0.68, 'vertical-misid'), A(30, 0.66, 'adjacent-as-vertical'), A(210, 0.66, 'adjacent-as-vertical')]),

        pick('각이 <b>90°</b>일 때 두 직선의 관계는?',
          { t: 'lines', a1: 0, a2: 90 },
          [P('수직이다'), O('평행이다', 'perpendicular'), O('만나지 않는다', 'perpendicular'), O('맞꼭지각이다', 'perpendicular')], 'perpendicular'),

        aim('빛나는 <b>70°</b>의 맞꼭지각을 조준하라',
          cross(70, 0, 70, '70°'),
          [OK(215, 0.68), A(35, 0.68, 'vertical-misid'), A(125, 0.66, 'adjacent-as-vertical'), A(305, 0.66, 'adjacent-as-vertical')])
      ]
    },

    /* ==================================================== ③ 평행선과 동위각·엇각 */
    {
      id: 's3', badge: '③', name: '평행선과 동위각 · 엇각', short: '동위각·엇각',
      concept: '평행한 두 직선에서 동위각과 엇각의 크기는 서로 같아요. 평행하지 않으면 같지 않습니다.',
      text: '수정 레일 <b>두 개(m, n)</b>가 나란히 있어요. 횡단선이 두 레일을 지나고, 위 교차점의 <b>빛나는 각</b>이 50°입니다. 아래 교차점에서 <b>동위각</b>과 <b>엇각</b>을 찾아 조준하세요.',
      tip: '<b>동위각</b>은 두 교차점에서 같은 쪽·같은 위치. <b>엇각</b>은 서로 반대쪽 안쪽에 있어요. 평행하면 둘 다 50°로 같습니다.',
      guide: [
        ['동위각', '같은 쪽 · 같은 위치'],
        ['엇각', '반대쪽 안쪽에 있는 각'],
        ['동측내각', '같은 쪽 안쪽 · 합 180°'],
        ['평행 조건', '동위각(엇각)이 같으면 평행'],
        ['평행하지 않으면', '동위각은 같지 않음'],
        ['평행 기호', 'm ∥ n']
      ],
      goal: { kills: 9 }, clock: 10.0,
      missions: [
        aim('빛나는 <b>50°</b>의 <b>동위각</b>을 조준하라',
          parallel(130),
          [OK(335, 0.55), A(155, 0.55, 'corresponding-alternate'), A(65, 0.52, 'same-side-interior'), A(245, 0.52, 'corresponding-alternate')]),

        aim('빛나는 <b>50°</b>의 <b>엇각</b>을 조준하라',
          parallel(130),
          [OK(155, 0.55), A(335, 0.55, 'corresponding-alternate'), A(65, 0.52, 'same-side-vs-alternate'), A(245, 0.52, 'vertical-instead')]),

        pick('평행한 두 직선에서 <b>동위각</b>의 크기는?',
          parallel(130),
          [P('서로 같다'), O('서로 다르다', 'parallel-corresponding'), O('합이 180°다', 'same-side-interior'), O('항상 90°다', 'parallel-condition')], 'parallel-condition'),

        aim('빛나는 <b>60°</b>의 <b>동위각</b>을 조준하라',
          parallel(120),
          [OK(330, 0.55), A(150, 0.55, 'corresponding-alternate'), A(60, 0.52, 'same-side-interior'), A(240, 0.52, 'corresponding-alternate')]),

        aim('빛나는 <b>50°</b>와 <b>같은 쪽</b>에 있는 동측내각을 조준하라',
          parallel(130),
          [OK(65, 0.54), A(335, 0.55, 'same-side-vs-alternate'), A(155, 0.55, 'same-side-vs-alternate'), A(245, 0.52, 'vertical-instead')]),

        pick('두 직선이 <b>평행하지 않을 때</b> 동위각의 크기는?',
          { t: 'parallel', phi: 124, givenLabel: '56°', given: 56, y: { m: P_Y, n: N_Y }, dirs: parallel(124).dirs, notParallel: true },
          [P('서로 다르다'), O('서로 같다', 'parallel-assumed'), O('항상 180°다', 'parallel-condition'), O('항상 90°다', 'parallel-condition')], 'parallel-assumed'),

        aim('빛나는 <b>70°</b>의 <b>동위각</b>을 조준하라',
          parallel(110),
          [OK(325, 0.55), A(145, 0.55, 'corresponding-alternate'), A(55, 0.52, 'same-side-interior'), A(235, 0.52, 'corresponding-alternate')]),

        pick('동위각의 크기가 서로 같으면 두 직선은?',
          parallel(130),
          [P('평행하다'), O('수직이다', 'parallel-condition'), O('한 점에서 만난다', 'parallel-assumed'), O('알 수 없다', 'parallel-condition')], 'parallel-condition'),

        aim('빛나는 <b>40°</b>의 <b>엇각</b>을 조준하라',
          parallel(140),
          [OK(160, 0.55), A(340, 0.55, 'corresponding-alternate'), A(70, 0.52, 'same-side-vs-alternate'), A(250, 0.52, 'vertical-instead')])
      ]
    },

    /* ============================================================ ④ 삼각형의 작도 */
    {
      id: 's4', badge: '④', name: '삼각형의 작도', short: '삼각형 작도',
      concept: '가장 긴 변이 나머지 두 변의 길이의 합보다 짧아야 삼각형이 만들어져요. 길이와 각은 컴퍼스로 옮깁니다.',
      text: '공방에 <b>수정 막대 세 개</b>가 날아왔어요. 이 막대로 삼각형을 만들 수 있는지 판정하세요. 만들 수 있으면 세 막대가 <b>찰칵</b>하고 삼각형으로 붙고, 만들 수 없으면 무너집니다.',
      tip: '<b>가장 긴 막대 < 나머지 두 막대의 합</b>이면 삼각형이 만들어져요. 합과 <b>같아도</b> 안 됩니다 — 한 줄로 펴지니까요.',
      guide: [
        ['삼각형 조건', '가장 긴 변 < 나머지 두 변의 합'],
        ['3, 4, 5', '3 + 4 > 5 → 만들어짐'],
        ['2, 3, 6', '2 + 3 < 6 → 안 됨'],
        ['1, 2, 3', '1 + 2 = 3 → 안 됨'],
        ['자', '곧은 선을 긋는다'],
        ['컴퍼스', '길이·각을 그대로 옮긴다']
      ],
      goal: { kills: 9 }, clock: 9.0,
      missions: [
        pick('세 막대 <b>3, 4, 5</b>로 삼각형이 만들어지는가?',
          { t: 'triangle', lens: [3, 4, 5] },
          [P('만들어진다'), O('만들어지지 않는다', 'triangle-inequality')], 'triangle-inequality', { assemble: true }),

        pick('세 막대 <b>2, 3, 6</b>으로 삼각형이 만들어지는가?',
          { t: 'triangle', lens: [2, 3, 6] },
          [O('만들어진다', 'triangle-inequality'), P('만들어지지 않는다')], 'triangle-inequality', { assemble: true }),

        pick('세 막대 <b>5, 5, 9</b>로 삼각형이 만들어지는가?',
          { t: 'triangle', lens: [5, 5, 9] },
          [P('만들어진다'), O('만들어지지 않는다', 'triangle-inequality')], 'triangle-inequality', { assemble: true }),

        pick('세 막대 <b>1, 2, 3</b>으로 삼각형이 만들어지는가?',
          { t: 'triangle', lens: [1, 2, 3] },
          [O('만들어진다', 'triangle-inequality-equal'), P('만들어지지 않는다')], 'triangle-inequality-equal', { assemble: true }),

        pick('세 막대 <b>4, 5, 6</b>으로 삼각형이 만들어지는가?',
          { t: 'triangle', lens: [4, 5, 6] },
          [P('만들어진다'), O('만들어지지 않는다', 'triangle-inequality')], 'triangle-inequality', { assemble: true }),

        pick('세 막대 <b>2, 8, 5</b>로 삼각형이 만들어지는가?',
          { t: 'triangle', lens: [2, 8, 5] },
          [O('만들어진다', 'triangle-inequality'), P('만들어지지 않는다')], 'triangle-inequality', { assemble: true }),

        pick('가장 긴 막대가 <b>9</b>일 때, 나머지 두 막대의 길이의 합은?',
          { t: 'triangle', lens: [9, '?', '?'] },
          [P('9보다 커야 한다'), O('9와 같아도 된다', 'triangle-inequality-equal'), O('9보다 작아도 된다', 'triangle-inequality')], 'triangle-inequality'),

        pick('길이나 각을 <b>그대로 옮길 때</b> 쓰는 도구는?',
          { t: 'tools' },
          [P('컴퍼스'), O('눈금 없는 자', 'compass-role'), O('각도기', 'compass-role')], 'compass-role'),

        pick('세 변이 주어졌을 때 <b>작도 순서</b>로 알맞은 것은?',
          { t: 'tools' },
          [P('한 변을 긋고 컴퍼스로 두 변을 옮긴다'),
            O('세 변을 눈대중으로 붙인다', 'construct-order'),
            O('각도기로 각을 재어 잇는다', 'construct-order')], 'construct-order')
      ]
    },

    /* ================================================= ⑤ 삼각형의 합동 조건 + 보스 */
    {
      id: 's5', badge: '⑤', name: '삼각형의 합동 조건 · 보스', short: '합동',
      concept: '두 삼각형은 세 변(SSS), 두 변과 끼인각(SAS), 한 변과 양 끝각(ASA)이 같으면 합동이에요.',
      text: '작도대를 삼킨 <b>기하 골렘</b>이 나타났습니다. 두 삼각형 결정의 표시를 읽고 <b>합동 조건</b>을 골라 결계를 부수세요. 끼인각이 아닌 SSA, 세 각만 같은 AAA는 합동이 아닙니다.',
      tip: '같은 <b>눈금</b>은 같은 변, 같은 <b>호</b>는 같은 각. 두 변이 주어졌다면 그 사이에 낀 각인지 먼저 확인하세요.',
      guide: [
        ['SSS', '세 변이 각각 같다'],
        ['SAS', '두 변과 그 끼인각'],
        ['ASA', '한 변과 그 양 끝각'],
        ['SSA', '끼인각이 아님 → 합동 아님'],
        ['AAA', '세 각만 같음 → 합동 아님'],
        ['합동 기호', '대응 순서대로 △ABC ≡ △EDF']
      ],
      goal: { kills: 9 }, clock: 9.5,
      boss: 3,
      missions: [
        pick('세 변이 각각 같을 때 — 어느 조건으로 합동인가?',
          { t: 'congruence', parts: 'SSS' },
          [P('SSS'), O('SAS', 'congruence-condition'), O('ASA', 'congruence-condition'), O('SSA', 'ssa-congruent')], 'congruence-condition'),

        pick('두 변과 <b>그 끼인각</b>이 같을 때 — 어느 조건인가?',
          { t: 'congruence', parts: 'SAS' },
          [P('SAS'), O('SSS', 'congruence-condition'), O('ASA', 'congruence-condition'), O('SSA', 'ssa-congruent')], 'congruence-condition'),

        pick('한 변과 <b>그 양 끝각</b>이 같을 때 — 어느 조건인가?',
          { t: 'congruence', parts: 'ASA' },
          [P('ASA'), O('SAS', 'congruence-condition'), O('SSS', 'congruence-condition'), O('SSA', 'ssa-congruent')], 'congruence-condition'),

        pick('두 변과 <b>끼인각이 아닌</b> 한 각이 같을 때 — 합동인가?',
          { t: 'congruence', parts: 'SSA' },
          [P('합동이라 말할 수 없다'), O('SAS이므로 합동', 'ssa-congruent'), O('SSS이므로 합동', 'congruence-condition'), O('ASA이므로 합동', 'congruence-condition')], 'ssa-congruent'),

        pick('<b>세 각</b>이 각각 같을 때 — 합동인가?',
          { t: 'congruence', parts: 'AAA' },
          [P('합동이라 말할 수 없다'), O('ASA이므로 합동', 'aaa-congruent'), O('SSS이므로 합동', 'congruence-condition'), O('SAS이므로 합동', 'congruence-condition')], 'aaa-congruent'),

        pick('그림처럼 뒤집힌 <b>△ABC ≡ △EDF</b>일 때, 변 <b>AB</b>에 대응하는 변은?',
          { t: 'congruence', parts: 'SSS' },
          [P('변 ED'), O('변 DF', 'congruence-parts'), O('변 FE', 'congruence-parts')], 'congruence-parts'),

        pick('그림처럼 뒤집힌 <b>△ABC ≡ △EDF</b>일 때, <b>∠B</b>에 대응하는 각은?',
          /* ∠B를 묻는데 SAS 표시(∠A 호)를 그리면 A의 각을 가리키는 것처럼 보여
             세 변 표시(SSS)로 둔다 — 대응은 변 표시와 꼭짓점 이름으로 읽는다 */
          { t: 'congruence', parts: 'SSS' },
          [P('∠D'), O('∠E', 'congruence-parts'), O('∠F', 'congruence-parts')], 'congruence-parts'),

        pick('한 변 <b>6</b>과 그 양 끝각 <b>40°, 60°</b>가 같다 — 어느 조건인가?',
          { t: 'congruence', parts: 'ASA', lens: [6] },
          [P('ASA'), O('SAS', 'congruence-condition'), O('SSS', 'congruence-condition'), O('SSA', 'congruence-parts')], 'congruence-condition'),

        pick('두 변 <b>5, 6</b>과 <b>끼인각이 아닌</b> 각 <b>40°</b>가 같다 — 합동인가?',
          { t: 'congruence', parts: 'SSA', lens: [5, 6] },
          [P('합동이라 말할 수 없다'), O('SAS이므로 합동', 'ssa-congruent'), O('ASA이므로 합동', 'congruence-condition'), O('SSS이므로 합동', 'congruence-condition')], 'ssa-congruent')
      ]
    }
  ];

  /* ================================================================ 1단계 · 쉬움
     개념 확인용 문항. 2~3단계 연쇄 계산(180°−60° 같은 것도 한 번만)과 복합 함정을
     걷어 내고, 한 문항에 개념 하나만 묻는다. 조준 문항은 정답 하나 + 함정 둘로 줄여
     도형을 보고 방향을 고르는 데 집중하게 한다.
     2단계(도전)는 위 STAGES 그대로이고, 1단계는 여기 EASY 블록이 있는 스테이지만
     갈아 끼운다(makeEasy). 정답 크리스탈은 스테이지마다 정확히 1개, 각도 중복 없음. */
  var EASY = {
    /* ============================================ ① 점·선·면 · 직선/반직선/선분 */
    s1: {
      missions: [
        pick('㉠처럼 A와 B를 지나 <b>양쪽으로 끝없이</b> 뻗는 빛의 이름은?',
          { t: 'beam', type: 'line', ang: 55 },
          [P('직선 AB'), O('반직선 AB', 'line-name'), O('선분 AB', 'segment-ray')], 'line-name'),

        pick('㉠처럼 A에서 시작해 B 쪽으로만 뻗는 빛의 이름은?',
          { t: 'beam', type: 'rayAB', ang: 55 },
          [P('반직선 AB'), O('직선 AB', 'line-name'), O('선분 AB', 'segment-ray')], 'line-name'),

        pick('㉠처럼 A와 B <b>사이에서 끝나는</b> 빛의 이름은?',
          { t: 'beam', type: 'seg', ang: 55 },
          [P('선분 AB'), O('직선 AB', 'line-name'), O('반직선 AB', 'segment-ray')], 'segment-ray'),

        pick('점이 움직인 자취는 무엇인가?',
          { t: 'points', ang: 55, len: 0.40, nameA: 'A', nameB: 'B', quiet: true },
          [P('선'), O('면', 'point-line-face'), O('점', 'point-line-face')], 'point-line-face'),

        pick('선이 움직인 자취는 무엇인가?',
          { t: 'points', ang: 55, len: 0.40, nameA: 'A', nameB: 'B', quiet: true },
          [P('면'), O('선', 'point-line-face'), O('각', 'point-line-face')], 'point-line-face'),

        pick('선분 AB의 <b>한가운데</b>를 똑같이 나누는 점 <b>M</b>의 이름은?',
          { t: 'points', ang: 30, len: 0.74, nameA: 'A', nameB: 'B', quiet: true, mid: true },
          [P('중점'), O('꼭짓점', 'midpoint'), O('교점', 'midpoint')], 'midpoint'),

        aim('점 A에서 점 B를 지나 <b>B 너머</b>로 — <b>반직선 AB</b>를 조준하라',
          { t: 'points', ang: 55, len: 0.44, nameA: 'A', nameB: 'B' },
          [OK(55, 0.80), A(235, 0.62, 'ray-direction'), A(140, 0.60, 'ray-direction')]),

        aim('B에서 A 쪽으로 뻗는 빛 — <b>반직선 BA</b>를 조준하라',
          { t: 'points', ang: 55, len: 0.44, nameA: 'A', nameB: 'B' },
          [OK(235, 0.80), A(55, 0.62, 'ray-direction'), A(325, 0.60, 'ray-direction')]),

        pick('선분 AB를 <b>양쪽으로 끝없이</b> 늘인 것은?',
          { t: 'beam', type: 'seg', ang: 55 },
          [P('직선 AB'), O('반직선 AB', 'segment-ray'), O('선분 AB', 'line-name')], 'segment-ray')
      ]
    },

    /* ================================================== ② 각과 맞꼭지각 */
    s2: {
      missions: [
        pick('빛나는 각은 어떤 각인가?',
          { t: 'angle', a: 65, label: '65°' },
          [P('예각'), O('직각', 'angle-type'), O('둔각', 'angle-type')], 'angle-type'),

        pick('빛나는 각은 어떤 각인가?',
          { t: 'angle', a: 90, label: '90°' },
          [P('직각'), O('예각', 'angle-type'), O('둔각', 'angle-type')], 'angle-type'),

        pick('빛나는 각은 어떤 각인가?',
          { t: 'angle', a: 130, label: '130°' },
          [P('둔각'), O('예각', 'angle-type'), O('직각', 'angle-type')], 'angle-type'),

        pick('직선처럼 곧게 펴진 <b>180°</b>의 각은?',
          { t: 'angle', a: 180, label: '180°' },
          [P('평각'), O('직각', 'angle-type'), O('둔각', 'angle-type')], 'angle-type'),

        pick('빛나는 <b>60°</b>와 직선 위에서 <b>이웃한 각</b>의 크기는?',
          cross(60, 0, 60, '60°', { adj: true }),
          [P('120°'), O('60°', 'adjacent-sum'), O('30°', 'adjacent-sum')], 'adjacent-sum'),

        aim('빛나는 <b>50°</b>의 맞꼭지각을 조준하라',
          cross(50, 0, 50, '50°'),
          [OK(205, 0.68), A(25, 0.68, 'vertical-misid'), A(115, 0.66, 'adjacent-as-vertical')]),

        aim('빛나는 <b>70°</b>의 맞꼭지각을 조준하라',
          cross(70, 0, 70, '70°'),
          [OK(215, 0.68), A(35, 0.68, 'vertical-misid'), A(125, 0.66, 'adjacent-as-vertical')]),

        pick('맞꼭지각의 크기는?',
          cross(50, 0, 50, '50°'),
          [P('서로 같다'), O('합이 180°다', 'vertical-sum'), O('서로 다르다', 'vertical-sum')], 'vertical-sum'),

        pick('각이 <b>90°</b>일 때 두 직선의 관계는?',
          { t: 'lines', a1: 0, a2: 90 },
          [P('수직이다'), O('평행이다', 'perpendicular'), O('만나지 않는다', 'perpendicular')], 'perpendicular')
      ]
    },

    /* ============================================ ③ 평행선과 동위각·엇각 */
    s3: {
      missions: [
        pick('평행한 두 직선에서 <b>동위각</b>의 크기는?',
          parallel(130),
          [P('서로 같다'), O('서로 다르다', 'parallel-corresponding'), O('합이 180°다', 'same-side-interior')], 'parallel-condition'),

        aim('빛나는 <b>50°</b>의 <b>동위각</b>을 조준하라',
          parallel(130),
          [OK(335, 0.55), A(155, 0.55, 'corresponding-alternate'), A(65, 0.52, 'same-side-interior')]),

        aim('빛나는 <b>50°</b>의 <b>엇각</b>을 조준하라',
          parallel(130),
          [OK(155, 0.55), A(335, 0.55, 'corresponding-alternate'), A(245, 0.52, 'vertical-instead')]),

        pick('동위각의 크기가 서로 같으면 두 직선은?',
          parallel(130),
          [P('평행하다'), O('수직이다', 'parallel-condition'), O('알 수 없다', 'parallel-condition')], 'parallel-condition'),

        aim('빛나는 <b>60°</b>의 <b>동위각</b>을 조준하라',
          parallel(120),
          [OK(330, 0.55), A(150, 0.55, 'corresponding-alternate'), A(60, 0.52, 'same-side-interior')]),

        aim('빛나는 <b>70°</b>의 <b>동위각</b>을 조준하라',
          parallel(110),
          [OK(325, 0.55), A(145, 0.55, 'corresponding-alternate'), A(55, 0.52, 'same-side-interior')]),

        pick('<b>엇각</b>은 어느 자리에 있는 두 각인가?',
          parallel(130),
          [P('서로 반대쪽 안쪽'), O('같은 쪽 같은 위치', 'corresponding-alternate'), O('같은 쪽 안쪽', 'same-side-vs-alternate')], 'corresponding-alternate'),

        aim('빛나는 <b>40°</b>의 <b>엇각</b>을 조준하라',
          parallel(140),
          [OK(160, 0.55), A(340, 0.55, 'corresponding-alternate'), A(250, 0.52, 'vertical-instead')]),

        pick('두 직선이 <b>평행하지 않을 때</b> 동위각의 크기는?',
          { t: 'parallel', phi: 124, givenLabel: '56°', given: 56, y: { m: P_Y, n: N_Y }, dirs: parallel(124).dirs, notParallel: true },
          [P('서로 다르다'), O('서로 같다', 'parallel-assumed'), O('항상 180°다', 'parallel-condition')], 'parallel-assumed')
      ]
    },

    /* ==================================================== ④ 삼각형의 작도 */
    s4: {
      missions: [
        pick('세 막대 <b>3, 4, 5</b>로 삼각형이 만들어지는가?',
          { t: 'triangle', lens: [3, 4, 5] },
          [P('만들어진다'), O('만들어지지 않는다', 'triangle-inequality')], 'triangle-inequality', { assemble: true }),

        pick('세 막대 <b>4, 5, 6</b>으로 삼각형이 만들어지는가?',
          { t: 'triangle', lens: [4, 5, 6] },
          [P('만들어진다'), O('만들어지지 않는다', 'triangle-inequality')], 'triangle-inequality', { assemble: true }),

        pick('세 막대 <b>5, 5, 9</b>로 삼각형이 만들어지는가?',
          { t: 'triangle', lens: [5, 5, 9] },
          [P('만들어진다'), O('만들어지지 않는다', 'triangle-inequality')], 'triangle-inequality', { assemble: true }),

        pick('세 막대 <b>2, 3, 6</b>으로 삼각형이 만들어지는가?',
          { t: 'triangle', lens: [2, 3, 6] },
          [O('만들어진다', 'triangle-inequality'), P('만들어지지 않는다')], 'triangle-inequality', { assemble: true }),

        pick('세 막대 <b>1, 2, 3</b>으로 삼각형이 만들어지는가?',
          { t: 'triangle', lens: [1, 2, 3] },
          [O('만들어진다', 'triangle-inequality-equal'), P('만들어지지 않는다')], 'triangle-inequality-equal', { assemble: true }),

        pick('세 막대 <b>2, 8, 5</b>로 삼각형이 만들어지는가?',
          { t: 'triangle', lens: [2, 8, 5] },
          [O('만들어진다', 'triangle-inequality'), P('만들어지지 않는다')], 'triangle-inequality', { assemble: true }),

        pick('가장 긴 막대가 <b>9</b>일 때, 나머지 두 막대의 길이의 합은?',
          { t: 'triangle', lens: [9, '?', '?'] },
          [P('9보다 커야 한다'), O('9와 같아도 된다', 'triangle-inequality-equal'), O('9보다 작아도 된다', 'triangle-inequality')], 'triangle-inequality'),

        pick('길이나 각을 <b>그대로 옮길 때</b> 쓰는 도구는?',
          { t: 'tools' },
          [P('컴퍼스'), O('눈금 없는 자', 'compass-role'), O('각도기', 'compass-role')], 'compass-role'),

        pick('<b>곧은 선을 긋는</b> 데 쓰는 도구는?',
          { t: 'tools' },
          [P('눈금 없는 자'), O('컴퍼스', 'compass-role'), O('각도기', 'compass-role')], 'compass-role')
      ]
    },

    /* ============================================= ⑤ 삼각형의 합동 조건 + 보스 */
    s5: {
      missions: [
        pick('세 변이 각각 같을 때 — 어느 조건으로 합동인가?',
          { t: 'congruence', parts: 'SSS' },
          [P('SSS'), O('SAS', 'congruence-condition'), O('ASA', 'congruence-condition')], 'congruence-condition'),

        pick('두 변과 <b>그 끼인각</b>이 같을 때 — 어느 조건인가?',
          { t: 'congruence', parts: 'SAS' },
          [P('SAS'), O('SSS', 'congruence-condition'), O('ASA', 'congruence-condition')], 'congruence-condition'),

        pick('한 변과 <b>그 양 끝각</b>이 같을 때 — 어느 조건인가?',
          { t: 'congruence', parts: 'ASA' },
          [P('ASA'), O('SAS', 'congruence-condition'), O('SSS', 'congruence-condition')], 'congruence-condition'),

        pick('두 변과 <b>끼인각이 아닌</b> 한 각이 같을 때 — 합동인가?',
          { t: 'congruence', parts: 'SSA' },
          [P('합동이라 말할 수 없다'), O('SAS이므로 합동', 'ssa-congruent'), O('SSS이므로 합동', 'congruence-condition')], 'ssa-congruent'),

        pick('<b>세 각</b>이 각각 같을 때 — 합동인가?',
          { t: 'congruence', parts: 'AAA' },
          [P('합동이라 말할 수 없다'), O('ASA이므로 합동', 'aaa-congruent'), O('SSS이므로 합동', 'congruence-condition')], 'aaa-congruent'),

        pick('그림처럼 뒤집힌 <b>△ABC ≡ △EDF</b>일 때, 변 <b>AB</b>에 대응하는 변은?',
          { t: 'congruence', parts: 'SSS' },
          [P('변 ED'), O('변 DF', 'congruence-parts'), O('변 FE', 'congruence-parts')], 'congruence-parts'),

        pick('그림처럼 뒤집힌 <b>△ABC ≡ △EDF</b>일 때, <b>∠B</b>에 대응하는 각은?',
          /* ∠B를 묻는데 SAS 표시(∠A 호)가 화면에 떠 있던 것 — 세 변 표시(SSS)로 */
          { t: 'congruence', parts: 'SSS' },
          [P('∠D'), O('∠E', 'congruence-parts'), O('∠F', 'congruence-parts')], 'congruence-parts'),

        pick('합동인 두 삼각형에 대한 설명으로 알맞은 것은?',
          { t: 'congruence', parts: 'SSS' },
          [P('모양과 크기가 모두 같다'), O('모양만 같다', 'aaa-congruent'), O('크기만 같다', 'congruence-condition')], 'congruence-condition'),

        pick('한 변 <b>6</b>과 그 양 끝각 <b>40°, 60°</b>가 같다 — 어느 조건인가?',
          { t: 'congruence', parts: 'ASA', lens: [6] },
          [P('ASA'), O('SAS', 'congruence-condition'), O('SSA', 'congruence-parts')], 'congruence-condition')
      ]
    }
  };

  /* ---------------------------------------------------------------- 난이도
     1단계(쉬움) / 2단계(도전). 2단계는 위 STAGES 그대로, 1단계는 EASY 블록을
     갈아 끼우고 제한 시간을 1.5배로 늘린다(문항·도형·오개념 코드는 그대로 공유). */
  var LEVELS = [
    { id: 1, name: '1단계', tag: '쉬움', note: '개념 확인 문항 · 제한 시간 1.5배 · 수정 +1' },
    { id: 2, name: '2단계', tag: '도전', note: '원래 문항 · 원래 제한 시간' }
  ];

  function makeEasy(st) {
    var out = {}, k;
    for (k in st) if (Object.prototype.hasOwnProperty.call(st, k)) out[k] = st[k];
    var e = EASY[st.id];
    if (e) {
      if (e.missions) out.missions = e.missions;
      if (e.text) out.text = e.text;
      if (e.tip) out.tip = e.tip;
    }
    out.clock = Math.round((st.clock || 9) * 1.5 * 10) / 10;  /* 한 문항을 보고 생각할 시간 */
    out.easyOf = st.id;
    return out;
  }

  var STAGES_EASY = STAGES.map(makeEasy);

  function stagesFor(lv) { return lv === 1 ? STAGES_EASY : STAGES; }
  function levelInfo(lv) { return LEVELS[lv === 1 ? 0 : 1]; }

  /* ---------------------------------------------------------------- 코스튬 */
  global.ARC5 = {
    unit: 5,
    gameId: 'laser-atelier',
    title: '레이저 작도',
    subtitle: '크리스탈 기하 공방',
    stages: STAGES,
    stagesEasy: STAGES_EASY,
    levels: LEVELS,
    stagesFor: stagesFor,
    levelInfo: levelInfo,
    codes: CODES
  };
})(window);
