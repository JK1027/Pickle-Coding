/* ==========================================================================
   arcade/unit4-coord/js/data.js — 「좌표 레이더 · 드론 관제」 데이터
   중1 수학 4단원 · 좌표평면과 그래프
   · 스테이지 5단 / 관제 미션(개념 질문) / 오개념 코드 / 그래프 정의
   · 엔진은 이 파일만 읽어 문제를 낸다. 문제 추가 = 이 파일만 고치기.
   · 미션 좌표는 |x| ≤ 4, |y| ≤ 4 안에서만 쓴다(가장 좁은 9:16 화면 기준).
   ========================================================================== */
(function (global) {
  'use strict';

  /* ---------------------------------------------------------------- 오개념 코드
     저장(misses) · 리포트 · 피드백 문구가 같은 코드를 공유한다. (설정집 §3.5) */
  var CODES = {
    'swap-xy': {
      label: 'x와 y의 순서 뒤바뀜',
      note: '가로가 x, 세로가 y예요. (2, 3)은 오른쪽으로 2, 위로 3 — 레이더가 옆으로 어긋났습니다.'
    },
    'sign-flip': {
      label: '부호 방향 반전',
      note: '음수 x는 왼쪽, 음수 y는 아래쪽이에요. 부호가 방향을 정합니다.'
    },
    'axis-quadrant': {
      label: '축 위의 점을 사분면에 넣음',
      note: 'x축·y축 위의 점은 어느 사분면에도 속하지 않아요. (0, 3)은 y축, (3, 0)은 x축입니다.'
    },
    'quadrant-swap': {
      label: '사분면 번호 혼동',
      note: '제1사분면(+,+)에서 반시계로 제2(−,+), 제3(−,−), 제4(+,−)예요.'
    },
    'reflect-same': {
      label: '대칭점 대신 원래 점을 찍음',
      note: '대칭점은 축을 기준으로 접었을 때 겹치는 점이에요. 원래 점은 그대로 있습니다.'
    },
    'reflect-axis': {
      label: '대칭축을 잘못 고름',
      note: 'x축 대칭은 y의 부호만, y축 대칭은 x의 부호만 바뀝니다. 원점 대칭은 둘 다 바뀝니다.'
    },
    'off-target': {
      label: '격자 위치를 잘못 짚음',
      note: '눈금을 한 칸씩 세어 보세요. x는 오른쪽, y는 위쪽 칸 수입니다.'
    },
    'origin-trivial': {
      label: '원점을 골랐음',
      note: '원점 (0, 0)은 정비례 y = ax 그래프는 지나지만, 반비례 y = a/x 그래프는 지나지 않아요. 원점만으로는 그래프 위의 점을 짚은 게 아닙니다.'
    },
    'prop-vs-inverse': {
      label: '정비례 직선과 반비례 곡선 혼동',
      note: 'y = ax는 원점을 지나는 직선, y = a/x는 원점을 지나지 않는 두 갈래 곡선이에요.'
    },
    'sum-instead-product': {
      label: 'x + y로 계산함 (xy = a 자리에)',
      note: '반비례는 곱이 일정해요. xy = 12라면 3+4가 아니라 3×4를 봐야 합니다.'
    },
    'off-line': {
      label: '정비례 그래프를 벗어남',
      note: 'y = ax 위의 점은 y ÷ x = a가 됩니다. y = 3x면 (1, 3), (2, 6)처럼 y가 x의 3배예요.'
    },
    'on-line': {
      label: '정비례 그래프 위의 점을 골랐음',
      note: 'y = ax 위의 점은 y ÷ x = a를 만족해요. "위에 없는 점"을 고를 때도 고른 점의 y ÷ x를 먼저 계산해 보세요.'
    },
    'off-curve': {
      label: '반비례 그래프를 벗어남',
      note: 'y = a/x 위의 점은 x × y = a가 됩니다. y = 12/x면 (3, 4), (4, 3)처럼 곱이 12예요.'
    },
    'graph-steep': {
      label: '그래프 기울기(빠르기) 해석 오류',
      note: '그래프가 가파를수록 짧은 시간에 많이 변해요. 가장 빠른 구간은 가장 가파른 곳입니다.'
    },
    'graph-flat': {
      label: '평평한 구간(멈춤) 해석 오류',
      note: '가로로 평평한 구간은 시간만 흐르고 값이 변하지 않았어요 — 멈춰 있던 구간입니다.'
    },
    'timeout': {
      label: '시간 초과',
      note: '조준이 늦었어요. 좌표를 찾는 순서를 먼저 정하면 빨라집니다.'
    },
    'graph-misread': {
      label: '그래프 구간 선택 오류',
      note: '물음이 묻는 값을 세로축에서 읽으세요. 축 이름을 먼저 확인하면 헷갈리지 않습니다.'
    }
  };

  /* ---------------------------------------------------------------- 그래프 정의
     상황 그래프(제1사분면) — pts는 꼭짓점, segs는 구간 라벨 */
  var GRAPHS = {
    run: {
      xLabel: '시간(분)', yLabel: '거리(km)', xMax: 8, yMax: 8,
      pts: [[0, 0], [2, 6], [4, 6], [6, 8]],
      segs: [
        { label: '①', a: 0, b: 1, note: '2분에 6km — 가장 가파름' },
        { label: '②', a: 1, b: 2, note: '2분 동안 거리 변화 없음' },
        { label: '③', a: 2, b: 3, note: '2분에 2km — 완만함' }
      ],
      title: '달리기 거리 기록'
    },
    water: {
      xLabel: '시간(분)', yLabel: '물 높이(cm)', xMax: 8, yMax: 8,
      pts: [[0, 2], [2, 6], [5, 6], [8, 8]],
      segs: [
        { label: '①', a: 0, b: 1, note: '2분에 4cm' },
        { label: '②', a: 1, b: 2, note: '3분 동안 높이 그대로' },
        { label: '③', a: 2, b: 3, note: '3분에 2cm — 가장 느림' }
      ],
      title: '수조의 물 높이'
    },
    walk: {
      xLabel: '시간(분)', yLabel: '거리(km)', xMax: 8, yMax: 8,
      pts: [[0, 0], [3, 6], [5, 6], [8, 2]],
      segs: [
        { label: '①', a: 0, b: 1, note: '3분에 6km — 멀어짐' },
        { label: '②', a: 1, b: 2, note: '2분 동안 거리 그대로' },
        { label: '③', a: 2, b: 3, note: '3분에 4km — 가까워짐' }
      ],
      title: '집에서의 거리'
    }
  };

  /* ---------------------------------------------------------------- 미션 헬퍼 */
  /* lock  : 좌표 격자 위 한 점을 직접 짚는다 (rule로 판정)
     pick  : 화면에 떠 있는 드론 후보 중에서 고른다
     graph : 상황 그래프의 구간 중 하나를 고른다 */
  function lock(ask, rule, code, opt) {
    return Object.assign({ kind: 'lock', ask: ask, rule: rule, code: code }, opt || {});
  }
  function pick(ask, cands, code, opt) {
    return Object.assign({ kind: 'pick', ask: ask, cands: cands, code: code }, opt || {});
  }
  function graph(ask, g, seg, code) {
    return { kind: 'graph', ask: ask, graph: g, seg: seg, code: code };
  }
  function P(x, y) { return [x, y]; }

  var STAGES = [
    /* ============================================================ ① 순서쌍 */
    {
      id: 's1', badge: '①', name: '순서쌍과 좌표', short: '순서쌍',
      concept: '좌표는 순서가 있는 두 수 (x, y)예요. x는 가로, y는 세로 — 순서를 바꾸면 다른 점입니다.',
      text: '관제탑에 도착했어요. 레이더 위 <b>격자 한 칸이 1</b>입니다. 레이더의 <b>끌어서 조준점</b>을 옮기고, 목표 좌표에 <b>탭해서 드론을 착륙</b>시키세요. 눈금을 세어 조준하세요.',
      tip: '먼저 <b>(2, 3)</b>부터. 오른쪽으로 2칸, 위로 3칸 — 순서를 바꾸면 (3, 2)로 전혀 다른 자리예요.',
      guide: [
        ['순서쌍', '(x, y) — 가로 x, 세로 y'],
        ['x축 대칭', '(a, b) → (a, −b)'],
        ['y축 대칭', '(a, b) → (−a, b)'],
        ['원점 대칭', '(a, b) → (−a, −b)'],
        ['x축 위의 점', '(a, 0)'],
        ['y축 위의 점', '(0, b)'],
        ['원점', '(0, 0)']
      ],
      goal: { kills: 9 }, clock: 9.0,
      missions: [
        lock('좌표 (2, 3)에 드론을 착륙시켜라', { type: 'point', p: P(2, 3) }, 'swap-xy'),
        lock('좌표 (−3, 1)에 착륙시켜라', { type: 'point', p: P(-3, 1) }, 'sign-flip'),
        lock('좌표 (4, −2)에 착륙시켜라', { type: 'point', p: P(4, -2) }, 'sign-flip'),
        lock('좌표 (−2, −3)에 착륙시켜라', { type: 'point', p: P(-2, -3) }, 'sign-flip'),
        lock('빛나는 점 (3, 2)의 <b>x축 대칭점</b>에 착륙시켜라', { type: 'reflect', from: P(3, 2), axis: 'x' }, 'reflect-axis', { ghost: P(3, 2) }),
        lock('빛나는 점 (−1, 4)의 <b>y축 대칭점</b>에 착륙시켜라', { type: 'reflect', from: P(-1, 4), axis: 'y' }, 'reflect-axis', { ghost: P(-1, 4) }),
        lock('빛나는 점 (2, −4)의 <b>원점 대칭점</b>에 착륙시켜라', { type: 'reflect', from: P(2, -4), axis: 'o' }, 'reflect-axis', { ghost: P(2, -4) }),
        lock('좌표 (0, 3)에 착륙시켜라', { type: 'point', p: P(0, 3) }, 'axis-quadrant'),
        lock('좌표 (3, 0)에 착륙시켜라', { type: 'point', p: P(3, 0) }, 'axis-quadrant'),
        pick('관제 신호 — 좌표가 <b>(3, 2)</b>인 드론을 격추하라',
          [{ p: P(3, 2), ok: true }, { p: P(2, 3), ok: false }, { p: P(-3, 2), ok: false }, { p: P(3, -2), ok: false }], 'swap-xy')
      ]
    },

    /* ====================================================== ② 사분면·축 */
    {
      id: 's2', badge: '②', name: '사분면과 축 위의 점', short: '사분면',
      concept: 'x축과 y축이 평면을 네 사분면으로 나눠요. 축 위의 점은 어느 사분면에도 속하지 않습니다.',
      text: '침입 신호가 사분면을 넘나듭니다. <b>축</b>을 먼저 찾아 몸을 세우세요. 격자 <b>아무 곳이나</b> 짚어도 되는 미션이 있으니, 지시가 말하는 영역을 정확히 골라야 합니다.',
      tip: '제1사분면은 (+, +). 시계 반대 방향으로 <b>제2(−, +) → 제3(−, −) → 제4(+, −)</b>. 축 위는 어느 쪽도 아니에요.',
      guide: [
        ['제1사분면', 'x > 0, y > 0'],
        ['제2사분면', 'x < 0, y > 0'],
        ['제3사분면', 'x < 0, y < 0'],
        ['제4사분면', 'x > 0, y < 0'],
        ['x축 위', 'y = 0 (사분면 아님)'],
        ['y축 위', 'x = 0 (사분면 아님)']
      ],
      goal: { kills: 9 }, clock: 8.5,
      showQuads: true,
      missions: [
        lock('<b>제1사분면</b>에 있는 점을 하나 짚어라', { type: 'quad', q: 1 }, 'quadrant-swap'),
        lock('<b>제2사분면</b>에 있는 점을 하나 짚어라', { type: 'quad', q: 2 }, 'quadrant-swap'),
        pick('제3사분면으로 침입한 드론을 격추하라',
          [{ p: P(-2, -3), ok: true }, { p: P(2, 3), ok: false }, { p: P(-3, 2), ok: false }, { p: P(2, -3), ok: false }], 'quadrant-swap'),
        pick('x축 위에 떠 있는 드론을 격추하라',
          [{ p: P(3, 0), ok: true }, { p: P(0, 3), ok: false }, { p: P(2, -2), ok: false }, { p: P(-3, 3), ok: false }], 'axis-quadrant'),
        pick('어느 사분면에도 속하지 않는 드론을 격추하라',
          [{ p: P(0, -4), ok: true }, { p: P(-3, -2), ok: false }, { p: P(2, 2), ok: false }, { p: P(-1, 3), ok: false }], 'axis-quadrant'),
        lock('<b>제4사분면</b>에 있는 점을 하나 짚어라', { type: 'quad', q: 4 }, 'quadrant-swap'),
        pick('점 (2, 3)과 <b>같은 사분면</b>에 있는 드론을 격추하라',
          [{ p: P(1, 4), ok: true }, { p: P(-1, 4), ok: false }, { p: P(1, -4), ok: false }, { p: P(3, 0), ok: false }], 'quadrant-swap'),
        pick('y축 위에 떠 있는 드론을 격추하라',
          [{ p: P(0, 2), ok: true }, { p: P(2, 0), ok: false }, { p: P(-3, -3), ok: false }, { p: P(3, 3), ok: false }], 'axis-quadrant'),
        lock('<b>x도 y도 음수</b>인 점을 하나 짚어라', { type: 'quad', q: 3 }, 'quadrant-swap'),
        pick('점 (−4, 2)와 <b>같은 사분면</b>에 있는 드론을 격추하라',
          [{ p: P(-2, 1), ok: true }, { p: P(2, -1), ok: false }, { p: P(-2, -1), ok: false }, { p: P(0, 4), ok: false }], 'quadrant-swap')
      ]
    },

    /* ================================================== ③ 상황 그래프 해석 */
    {
      id: 's3', badge: '③', name: '상황 그래프 해석', short: '그래프',
      concept: '그래프는 두 양의 관계를 보여 줘요. 가로는 시간, 세로는 값 — 가파르면 빨리 변하고, 평평하면 멈춘 것입니다.',
      text: '정찰 위성이 보낸 <b>비행 기록 그래프</b>가 떴습니다. 가로축·세로축 이름을 먼저 읽고, 물음에 맞는 <b>구간 표식(① ② ③)</b>을 격추하세요. 그래프 위 표식은 구간의 중앙에 떠 있습니다.',
      tip: '가파른 구간 = 빨리 변함, <b>평평한 구간 = 멈춤</b>, 아래로 내려가면 값이 줄어든 구간이에요.',
      guide: [
        ['가로축', '시간(분)'],
        ['세로축', '거리·높이'],
        ['가파른 구간', '짧은 시간에 많이 변함'],
        ['평평한 구간', '값이 변하지 않음(멈춤)'],
        ['내려가는 구간', '값이 줄어듦'],
        ['구간 표식', '① ② ③을 직접 격추']
      ],
      goal: { kills: 8 }, clock: 12.0,
      graphMode: true,
      missions: [
        graph('가장 <b>빠르게</b> 달린 구간을 격추하라', 'run', 0, 'graph-steep'),
        graph('달리다가 <b>멈춰서 쉰</b> 구간을 격추하라', 'run', 1, 'graph-flat'),
        graph('<b>움직이는 구간 중</b> 가장 <b>천천히</b> 달린 구간을 격추하라', 'run', 2, 'graph-steep'),
        graph('물을 <b>붓지 않은</b> 구간을 격추하라', 'water', 1, 'graph-flat'),
        graph('<b>높이가 늘어나는 구간 중</b> 가장 <b>천천히</b> 늘어난 구간을 격추하라', 'water', 2, 'graph-steep'),
        graph('집에서 가장 <b>빨리 멀어진</b> 구간을 격추하라', 'walk', 0, 'graph-steep'),
        graph('집 쪽으로 <b>돌아온</b> 구간을 격추하라', 'walk', 2, 'graph-misread'),
        graph('거리가 <b>변하지 않은</b> 구간을 격추하라', 'walk', 1, 'graph-flat')
      ]
    },

    /* ======================================================= ④ 정비례 */
    {
      id: 's4', badge: '④', name: '정비례 y = ax', short: '정비례',
      concept: '정비례는 y = ax. 원점을 지나는 직선이고, y ÷ x = a가 늘 같아요.',
      text: '보급선이 <b>정비례 궤도</b>를 따라 들어옵니다. 궤도 식을 읽고, <b>그 직선 위의 점</b>을 짚어 레이저를 발사하세요. 직선 위가 아니면 레이저가 빗나갑니다.',
      tip: 'y = 3x는 x의 <b>3배</b>가 y. (1, 3), (2, 6)은 위, (3, 1)은 아래 — 순서를 바꾸면 안 돼요.',
      guide: [
        ['정비례', 'y = ax (a ≠ 0)'],
        ['그래프', '원점을 지나는 직선'],
        ['a > 0', '제1·제3사분면'],
        ['a < 0', '제2·제4사분면'],
        ['점 판정', 'y ÷ x = a 인가'],
        ['a 구하기', '지나는 점 (x, y)에서 a = y ÷ x']
      ],
      goal: { kills: 9 }, clock: 9.0,
      missions: [
        lock('정비례 <b>y = 2x</b> 그래프 위의 점을 짚어 발사하라', { type: 'line', a: 2 }, 'off-line', { line: { a: 2 } }),
        lock('정비례 <b>y = 3x</b> 그래프 위의 점을 짚어 발사하라', { type: 'line', a: 3 }, 'off-line', { line: { a: 3 } }),
        lock('정비례 <b>y = −2x</b> 그래프 위의 점을 짚어 발사하라', { type: 'line', a: -2 }, 'off-line', { line: { a: -2 } }),
        pick('다음 중 <b>y = 3x</b> 위에 있는 드론은?',
          [{ p: P(1, 3), ok: true }, { p: P(3, 1), ok: false }, { p: P(1, -3), ok: false }, { p: P(3, 2), ok: false }], 'off-line'),
        lock('정비례 <b>y = x</b> 그래프 위의 점을 짚어 발사하라', { type: 'line', a: 1 }, 'off-line', { line: { a: 1 } }),
        lock('<b>y = 2x</b>에서 x = 2일 때의 점에 착륙시켜라', { type: 'point', p: P(2, 4) }, 'off-line'),
        lock('그래프가 <b>원점과 (2, 4)</b>를 지나는 정비례 — 그 직선 위의 점을 짚어라', { type: 'line', a: 2 }, 'off-line', { line: { a: 2 } }),
        lock('정비례 <b>y = −x</b> 그래프 위의 점을 짚어 발사하라', { type: 'line', a: -1 }, 'off-line', { line: { a: -1 } }),
        pick('다음 중 <b>y = 2x</b> 위에 <b>없는</b> 드론은?',
          [{ p: P(2, 3), ok: true }, { p: P(1, 2), ok: false }, { p: P(2, 4), ok: false }, { p: P(-1, -2), ok: false }], 'on-line'),
        lock('<b>y = 3x</b>에서 x = 1일 때의 점에 착륙시켜라', { type: 'point', p: P(1, 3) }, 'off-line')
      ]
    },

    /* ======================================================= ⑤ 반비례·보스 */
    {
      id: 's5', badge: '⑤', name: '반비례 xy = a · 보스', short: '반비례',
      concept: '반비례는 y = a/x. 곱 xy가 늘 a로 일정하고, 원점을 지나지 않는 두 갈래 곡선이에요.',
      text: '레이더를 삼킨 <b>감시 코어</b>가 등장했습니다. 정비례 직선과 반비례 곡선을 헷갈리면 레이저가 빗나갑니다. <b>xy가 일정한 점</b>을 짚어 코어 3개를 차례로 부수세요.',
      tip: 'xy = 12는 곱이 12. (3, 4)는 위, (4, 2)는 곱이 8이라 아래. a < 0이면 제2·제4사분면에 걸쳐 있어요.',
      guide: [
        ['반비례', 'y = a/x (a ≠ 0)'],
        ['그래프', '원점을 지나지 않는 곡선 2갈래'],
        ['a > 0', '제1·제3사분면'],
        ['a < 0', '제2·제4사분면'],
        ['점 판정', 'x × y = a 인가'],
        ['정비례와 차이', '직선 vs 곡선']
      ],
      goal: { kills: 9 }, clock: 8.5,
      boss: 3,
      missions: [
        lock('반비례 <b>xy = 12</b> 그래프 위의 점을 짚어 발사하라', { type: 'inverse', a: 12 }, 'off-curve', { curve: { a: 12 } }),
        lock('반비례 <b>xy = −12</b> 그래프 위의 점을 짚어 발사하라', { type: 'inverse', a: -12 }, 'off-curve', { curve: { a: -12 } }),
        pick('다음 중 <b>y = 12/x</b> 위에 있는 드론은?',
          [{ p: P(3, 4), ok: true }, { p: P(4, 2), ok: false }, { p: P(4, 4), ok: false }, { p: P(3, -4), ok: false }], 'sum-instead-product'),
        lock('반비례 <b>xy = 8</b> 그래프 위의 점을 짚어 발사하라', { type: 'inverse', a: 8 }, 'off-curve', { curve: { a: 8 } }),
        pick('다음 중 <b>y = −8/x</b> 위에 있는 드론은?',
          [{ p: P(-2, 4), ok: true }, { p: P(2, 4), ok: false }, { p: P(4, 2), ok: false }, { p: P(4, 4), ok: false }], 'off-curve'),
        pick('다음 중 <b>xy = 6</b> 위에 있는 드론은?',
          [{ p: P(2, 3), ok: true }, { p: P(3, 3), ok: false }, { p: P(1, 4), ok: false }, { p: P(2, 4), ok: false }], 'sum-instead-product'),
        lock('반비례 <b>xy = 4</b> 그래프 위의 점을 짚어 발사하라', { type: 'inverse', a: 4 }, 'off-curve', { curve: { a: 4 } }),
        pick('다음 중 <b>y = 2x</b>(정비례) 위에 있는 드론은?',
          [{ p: P(2, 4), ok: true }, { p: P(4, 2), ok: false }, { p: P(3, 4), ok: false }, { p: P(1, 3), ok: false }], 'prop-vs-inverse'),
        lock('반비례 <b>xy = 6</b> 그래프 위의 점을 짚어 발사하라', { type: 'inverse', a: 6 }, 'off-curve', { curve: { a: 6 } }),
        lock('반비례 <b>xy = −6</b> 그래프 위의 점을 짚어 발사하라', { type: 'inverse', a: -6 }, 'off-curve', { curve: { a: -6 } })
      ]
    }
  ];

  /* ==========================================================================
     1단계(쉬움) 문항 — 스테이지 id별로 2단계 문항을 갈아 끼운다.
     · 원칙: 한 문제에 개념 하나. |x| ≤ 4, |y| ≤ 4 안의 작은 정수 좌표만 쓴다.
     · 뺀 것: x축·y축·원점 대칭(①), 두 조건을 겹친 문항(②), 그래프에서 a를 역산하는
       문항(④), 음수 a의 반비례(⑤)처럼 개념을 두 번 접어야 하는 것.
     · 남긴 것: 순서쌍 순서, 부호 방향, 축 위의 점, 사분면 부호, 가파름·평평함,
       y = ax 위의 점, xy = a 위의 점 — 2단계와 같은 오개념 코드를 그대로 쓴다.
     · 제한 시간(clock)은 초 단위로 넉넉하게. 목표 격추 수는 2단계와 같다(9기).
     ========================================================================== */
  var EASY = {
    /* ① 순서쌍 — 대칭점 없이 "오른쪽·왼쪽·위·아래 몇 칸"만 확인한다 */
    s1: {
      clock: 13.5,
      /* 1단계 안내판 — 정답 대칭을 묻지 않으므로 대칭 행을 빼고 부호 규칙을 넣는다.
         안내 카드는 앞 5행만 보여 주므로 두 부호 행을 앞에 둔다 */
      guide: [
        ['순서쌍', '(x, y) — 가로 x, 세로 y'],
        ['x의 부호', '오른쪽 +, 왼쪽 −'],
        ['y의 부호', '위 +, 아래 −'],
        ['x축 위의 점', '(a, 0)'],
        ['y축 위의 점', '(0, b)'],
        ['원점', '(0, 0)']
      ],
      missions: [
        lock('좌표 (2, 3)에 드론을 착륙시켜라', { type: 'point', p: P(2, 3) }, 'swap-xy'),
        lock('좌표 (3, 1)에 착륙시켜라', { type: 'point', p: P(3, 1) }, 'swap-xy'),
        lock('좌표 (−2, 3)에 착륙시켜라', { type: 'point', p: P(-2, 3) }, 'sign-flip'),
        lock('좌표 (4, −2)에 착륙시켜라', { type: 'point', p: P(4, -2) }, 'sign-flip'),
        lock('좌표 (0, 2)에 착륙시켜라', { type: 'point', p: P(0, 2) }, 'axis-quadrant'),
        lock('좌표 (3, 0)에 착륙시켜라', { type: 'point', p: P(3, 0) }, 'axis-quadrant'),
        pick('관제 신호 — 좌표가 <b>(2, 3)</b>인 드론을 격추하라',
          [{ p: P(2, 3), ok: true }, { p: P(3, 2), ok: false }, { p: P(-2, 3), ok: false }, { p: P(2, -3), ok: false }], 'swap-xy'),
        lock('좌표 (−1, −2)에 착륙시켜라', { type: 'point', p: P(-1, -2) }, 'sign-flip'),
        lock('좌표 (−3, −1)에 착륙시켜라', { type: 'point', p: P(-3, -1) }, 'sign-flip'),
        pick('좌표가 <b>(1, −3)</b>인 드론을 격추하라',
          [{ p: P(1, -3), ok: true }, { p: P(-1, 3), ok: false }, { p: P(3, -1), ok: false }, { p: P(1, 3), ok: false }], 'sign-flip')
      ]
    },

    /* ② 사분면 — 영역 하나만 묻는다("같은 사분면", "x도 y도 음수" 같은 겹친 조건은 뺌) */
    s2: {
      clock: 13.0,
      missions: [
        lock('<b>제1사분면</b>에 있는 점을 하나 짚어라', { type: 'quad', q: 1 }, 'quadrant-swap'),
        pick('x축 위에 떠 있는 드론을 격추하라',
          [{ p: P(3, 0), ok: true }, { p: P(0, 3), ok: false }, { p: P(2, -2), ok: false }, { p: P(-3, 3), ok: false }], 'axis-quadrant'),
        lock('<b>제2사분면</b>에 있는 점을 하나 짚어라', { type: 'quad', q: 2 }, 'quadrant-swap'),
        pick('어느 사분면에도 속하지 않는 드론을 격추하라',
          [{ p: P(0, -4), ok: true }, { p: P(-3, -2), ok: false }, { p: P(2, 2), ok: false }, { p: P(-1, 3), ok: false }], 'axis-quadrant'),
        lock('<b>제3사분면</b>에 있는 점을 하나 짚어라', { type: 'quad', q: 3 }, 'quadrant-swap'),
        pick('제4사분면으로 침입한 드론을 격추하라',
          [{ p: P(2, -3), ok: true }, { p: P(-2, -3), ok: false }, { p: P(2, 3), ok: false }, { p: P(-3, 2), ok: false }], 'quadrant-swap'),
        lock('<b>제4사분면</b>에 있는 점을 하나 짚어라', { type: 'quad', q: 4 }, 'quadrant-swap'),
        pick('y축 위에 떠 있는 드론을 격추하라',
          [{ p: P(0, 2), ok: true }, { p: P(2, 0), ok: false }, { p: P(-3, -3), ok: false }, { p: P(3, 3), ok: false }], 'axis-quadrant'),
        pick('제1사분면에 있는 드론을 격추하라',
          [{ p: P(2, 1), ok: true }, { p: P(-2, 1), ok: false }, { p: P(1, -2), ok: false }, { p: P(0, 0), ok: false }], 'quadrant-swap'),
        pick('제3사분면에 있는 드론을 격추하라',
          [{ p: P(-2, -1), ok: true }, { p: P(2, -1), ok: false }, { p: P(-2, 1), ok: false }, { p: P(1, 2), ok: false }], 'quadrant-swap')
      ]
    },

    /* ③ 상황 그래프 — 2단계와 같은 구간 8개. 축 읽기·가파름·평평함만 확인한다 */
    s3: {
      clock: 17.0,
      missions: [
        graph('가장 <b>빠르게</b> 달린 구간을 격추하라', 'run', 0, 'graph-steep'),
        graph('달리다가 <b>멈춰서 쉰</b> 구간을 격추하라', 'run', 1, 'graph-flat'),
        graph('물을 <b>붓지 않은</b> 구간을 격추하라', 'water', 1, 'graph-flat'),
        graph('집에서 가장 <b>빨리 멀어진</b> 구간을 격추하라', 'walk', 0, 'graph-steep'),
        graph('집 쪽으로 <b>돌아온</b> 구간을 격추하라', 'walk', 2, 'graph-misread'),
        graph('거리가 <b>변하지 않은</b> 구간을 격추하라', 'walk', 1, 'graph-flat'),
        graph('<b>움직이는 구간 중</b> 가장 <b>천천히</b> 달린 구간을 격추하라', 'run', 2, 'graph-steep'),
        graph('<b>높이가 늘어나는 구간 중</b> 가장 <b>천천히</b> 늘어난 구간을 격추하라', 'water', 2, 'graph-steep')
      ]
    },

    /* ④ 정비례 — a가 작은 양수만. y = −2x·−x와 a를 역산하는 문항은 뺐다 */
    s4: {
      clock: 13.5,
      missions: [
        lock('정비례 <b>y = 2x</b> 그래프 위의 점을 짚어 발사하라', { type: 'line', a: 2 }, 'off-line', { line: { a: 2 } }),
        lock('<b>y = 2x</b>에서 x = 2일 때의 점에 착륙시켜라', { type: 'point', p: P(2, 4) }, 'off-line'),
        lock('정비례 <b>y = x</b> 그래프 위의 점을 짚어 발사하라', { type: 'line', a: 1 }, 'off-line', { line: { a: 1 } }),
        pick('다음 중 <b>y = 2x</b> 위에 있는 드론은?',
          [{ p: P(2, 4), ok: true }, { p: P(4, 2), ok: false }, { p: P(1, 3), ok: false }, { p: P(3, 2), ok: false }], 'off-line'),
        lock('정비례 <b>y = 3x</b> 그래프 위의 점을 짚어 발사하라', { type: 'line', a: 3 }, 'off-line', { line: { a: 3 } }),
        lock('<b>y = 3x</b>에서 x = 1일 때의 점에 착륙시켜라', { type: 'point', p: P(1, 3) }, 'off-line'),
        pick('다음 중 <b>y = 3x</b> 위에 있는 드론은?',
          [{ p: P(1, 3), ok: true }, { p: P(3, 1), ok: false }, { p: P(1, -3), ok: false }, { p: P(3, 2), ok: false }], 'off-line'),
        lock('<b>y = x</b>에서 x = 3일 때의 점에 착륙시켜라', { type: 'point', p: P(3, 3) }, 'off-line'),
        lock('<b>y = 2x</b>에서 x = −1일 때의 점에 착륙시켜라', { type: 'point', p: P(-1, -2) }, 'off-line'),
        pick('다음 중 <b>y = x</b> 위에 있는 드론은?',
          [{ p: P(2, 2), ok: true }, { p: P(2, 4), ok: false }, { p: P(4, 2), ok: false }, { p: P(1, 3), ok: false }], 'off-line')
      ]
    },

    /* ⑤ 반비례·보스 — xy가 작은 양수인 곡선만. 음수 a는 뺐고 보스 코어도 3 → 2 */
    s5: {
      clock: 12.5,
      boss: 2,
      /* 1단계는 보스 코어가 2개 — 스테이지 설명의 '코어 3개'가 어긋나지 않게 */
      text: '레이더를 삼킨 <b>감시 코어</b>가 등장했습니다. 정비례 직선과 반비례 곡선을 헷갈리면 레이저가 빗나갑니다. <b>xy가 일정한 점</b>을 짚어 코어 2개를 차례로 부수세요.',
      /* 1단계에는 음수 a 문항이 없다 — 2단계용 'a < 0 제2·제4사분면' 안내는 빼고 양수 a만 짚는다 */
      tip: 'xy = 12는 곱이 12. (3, 4)는 곱이 12라 위, (4, 2)는 곱이 8이라 위가 아니에요. xy = 6이면 (2, 3)처럼 곱이 6인 점을 찾습니다.',
      guide: [
        ['반비례', 'y = a/x (a ≠ 0)'],
        ['그래프', '원점을 지나지 않는 곡선 2갈래'],
        ['a > 0', '제1·제3사분면'],
        ['점 판정', 'x × y = a 인가'],
        ['정비례와 차이', '직선 vs 곡선'],
        ['예: xy = 12', '(3, 4) · (4, 3)']
      ],
      missions: [
        lock('반비례 <b>xy = 6</b> 그래프 위의 점을 짚어 발사하라', { type: 'inverse', a: 6 }, 'off-curve', { curve: { a: 6 } }),
        pick('다음 중 <b>y = 6/x</b> 위에 있는 드론은?',
          [{ p: P(2, 3), ok: true }, { p: P(3, 3), ok: false }, { p: P(1, 4), ok: false }, { p: P(2, 4), ok: false }], 'sum-instead-product'),
        lock('반비례 <b>xy = 8</b> 그래프 위의 점을 짚어 발사하라', { type: 'inverse', a: 8 }, 'off-curve', { curve: { a: 8 } }),
        lock('반비례 <b>xy = 4</b> 그래프 위의 점을 짚어 발사하라', { type: 'inverse', a: 4 }, 'off-curve', { curve: { a: 4 } }),
        pick('다음 중 <b>y = 12/x</b> 위에 있는 드론은?',
          [{ p: P(3, 4), ok: true }, { p: P(4, 2), ok: false }, { p: P(4, 4), ok: false }, { p: P(2, 4), ok: false }], 'sum-instead-product'),
        lock('반비례 <b>xy = 12</b> 그래프 위의 점을 짚어 발사하라', { type: 'inverse', a: 12 }, 'off-curve', { curve: { a: 12 } }),
        lock('반비례 <b>xy = 3</b> 그래프 위의 점을 짚어 발사하라', { type: 'inverse', a: 3 }, 'off-curve', { curve: { a: 3 } }),
        pick('다음 중 <b>y = 2x</b>(정비례) 위에 있는 드론은?',
          [{ p: P(2, 4), ok: true }, { p: P(4, 2), ok: false }, { p: P(3, 4), ok: false }, { p: P(1, 3), ok: false }], 'prop-vs-inverse'),
        pick('다음 중 <b>xy = 6</b> 위에 있는 드론은?',
          [{ p: P(3, 2), ok: true }, { p: P(2, 2), ok: false }, { p: P(1, 4), ok: false }, { p: P(3, 3), ok: false }], 'sum-instead-product'),
        pick('다음 중 <b>xy = 8</b> 위에 있는 드론은?',
          [{ p: P(2, 4), ok: true }, { p: P(4, 4), ok: false }, { p: P(2, 2), ok: false }, { p: P(1, 4), ok: false }], 'sum-instead-product')
      ]
    }
  };

  /* ---------------------------------------------------------------- 난이도
     1단계(쉬움) / 2단계(도전). 2단계는 위 STAGES 그대로이고,
     1단계는 EASY 블록이 있는 스테이지의 문항·제한 시간·보스 코어만 바꾼 사본이다. */
  var LEVELS = [
    { id: 1, name: '1단계', tag: '쉬움', note: '제한 시간 넉넉 · 개념 확인 문항 · 보스 코어 2개' },
    { id: 2, name: '2단계', tag: '도전', note: '기존 난이도 · 원래 문항·제한 시간 · 보스 코어 3개' }
  ];

  function makeEasy(st) {
    var e = EASY[st.id];
    if (!e) return st;
    var out = {};
    Object.keys(st).forEach(function (k) { out[k] = st[k]; });
    out.missions = e.missions;
    if (e.guide) out.guide = e.guide;
    if (e.text) out.text = e.text;
    if (e.tip) out.tip = e.tip;
    if (e.clock) out.clock = e.clock;
    if (e.boss) out.boss = e.boss;
    out.easyOf = st.id;
    return out;
  }

  var STAGES_EASY = STAGES.map(makeEasy);

  function stagesFor(lv) { return lv === 1 ? STAGES_EASY : STAGES; }
  function levelInfo(lv) { return LEVELS[lv === 1 ? 0 : 1]; }

  /* ---------------------------------------------------------------- 코스튬 */
  global.ARC4 = {
    unit: 4,
    gameId: 'coord-radar',
    title: '좌표 레이더',
    subtitle: '드론 관제',
    stages: STAGES,
    stagesEasy: STAGES_EASY,
    stagesFor: stagesFor,
    levelInfo: levelInfo,
    levels: LEVELS,
    codes: CODES,
    graphs: GRAPHS
  };
})(window);
