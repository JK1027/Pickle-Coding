/* ==========================================================================
   arcade/g2/unit6-geom/js/data.js — 「기하 성질 쉘터 · 작도 공방」
   중2 수학 Ⅵ단원 · 삼각형과 사각형의 성질
   --------------------------------------------------------------------------
   설계 원본: arcade/docs/grade2-plan.md §1장(공통 기준) · §3.6(Ⅵ단원)
   · 5스테이지 17문항 — §3.6 문제표의 수치·정답·대표 오답·오개념·피드백을 그대로 쓴다(2단계 도전).
   · 1단계(쉬움)는 EASY 사본 16문항(⑤ 보스 4문항) — 이등변삼각형 성질·RHA/RHS·외심·내심·
     사각형 조건을 한 번씩만 확인하는 기본 개념 문항.
   · 스테이지 배분: ① 1~3 · ② 4~6 · ③ 7~9 · ④ 10~12 · ⑤ 13~17
   · 한 라운드 = 1개의 '스텝'. 스텝 여섯 가지:
       fold    — 이등변삼각형 조각을 접어 밑각을 확인하고 각도를 고른다   (①)
       verdict — 성질이 참인지 판정한다 (참/거짓 · 그렇다/아니다)          (①③④)
       piece   — 직각삼각형 조각을 다리에 끼워 합동 조건을 판정한다        (②)
       compass — 컴퍼스로 외심·내심을 찾아 원을 그린다                     (③④)
       value   — 거리·각도 카드를 고른다                                   (③④⑤)
       stamp   — 성질 카드를 찍어 평행사변형을 진화시킨다                  (⑤)
   ========================================================================== */
(function (global) {
  'use strict';

  var GAME = {
    id: 'geom-shelter',
    unit: 6,
    title: '기하 성질 쉘터 · 작도 공방',
    subtitle: '중2 수학 6단원 · 삼각형과 사각형의 성질',
    saveKey: 'arcade.g2.6.geom-shelter.save'
  };

  /* ------------------------------------------------------------ 오개념 11종 */
  var CODES = {
    'isosceles-sum': {
      label: '꼭지각·밑각 계산 오류',
      note: '밑각 두 개는 남은 각을 반으로 나눈 값이에요.',
      line: '오늘은 <b>밑각 두 개가 같다</b>는 것만 짚어 주세요.'
    },
    'isosceles-prop': {
      label: '성질 방향을 반대로 앎',
      note: '꼭지각을 반으로 나누면 밑변도 반으로, 수직으로 만나요.',
      line: '오늘은 <b>꼭지각의 이등분선</b> 하나만 접어 보여 주세요.'
    },
    'ssa-congruent': {
      label: 'SSA를 합동으로 봄',
      note: '끼인각이 아니면 삼각형이 두 가지로 생겨요.',
      line: '오늘은 <b>끼인각이 아니면 합동이 아니다</b>만 확인해 주세요.'
    },
    'right-congruence-miss': {
      label: 'RHA·RHS를 모름',
      note: '직각이 있으면 빗변+예각, 빗변+한 변으로 충분해요.',
      line: '오늘은 <b>RHA·RHS 두 조건</b>만 이름 붙여 주세요.'
    },
    'circumcenter-position': {
      label: '외심의 위치를 잘못 앎',
      note: '외심은 둔각삼각형에서 밖으로 나가요.',
      line: '오늘은 <b>둔각삼각형의 외심은 밖</b>이라는 것만 짚어 주세요.'
    },
    'circumcenter-distance': {
      label: '꼭짓점까지 거리를 다르게 봄',
      note: '외심은 세 꼭짓점에서 같은 거리예요.',
      line: '오늘은 <b>OA = OB = OC</b> 한 줄만 확인해 주세요.'
    },
    'incenter-prop': {
      label: '내심을 수직이등분선 교점으로 착각',
      note: '내심은 각의 이등분선 교점이에요.',
      line: '오늘은 <b>내심 = 각의 이등분선 교점</b>만 짚어 주세요.'
    },
    'incenter-distance': {
      label: '변까지 거리를 다르게 봄',
      note: '내심은 세 변에서 같은 거리예요.',
      line: '오늘은 <b>내심은 세 변에서 같은 거리</b>만 확인해 주세요.'
    },
    'center-confuse': {
      label: '외심과 내심의 위치를 혼동',
      note: '외심은 밖으로 나갈 수 있지만 내심은 늘 안에 있어요.',
      line: '오늘은 <b>외심은 밖, 내심은 안</b>을 나란히 보여 주세요.'
    },
    'adjacent-angle': {
      label: '평행사변형 이웃각을 같다고 봄',
      note: '이웃한 각은 180°에서 빼요.',
      line: '오늘은 <b>이웃한 두 각의 합 180°</b>만 짚어 주세요.'
    },
    'quad-condition-miss': {
      label: '평행사변형 조건 판별 실패',
      note: '대각선이 서로를 이등분하면 평행사변형이에요.',
      line: '오늘은 <b>대각선이 서로를 이등분</b>만 확인해 주세요.'
    },
    'rhombus-condition': {
      label: '마름모 조건과 이름 혼동',
      note: '이웃한 두 변이 같아지면 네 변이 모두 같아져요.',
      line: '오늘은 <b>네 변이 같으면 마름모</b>만 짚어 주세요.'
    },
    'rect-condition': {
      label: '직사각형 조건과 이름 혼동',
      note: '한 각이 90°이면 나머지도 모두 90°가 돼요.',
      line: '오늘은 <b>한 각 90° → 직사각형</b>만 확인해 주세요.'
    },
    'diag-perp': {
      label: '대각선 조건과 사각형 이름 혼동',
      note: '수직이면 마름모, 길이가 같으면 직사각형이에요.',
      line: '오늘은 <b>수직은 마름모, 같은 길이는 직사각형</b>만 짚어 주세요.'
    },
    /* 운영 코드 — 오개념이 아니라 시간 초과를 따로 센다 */
    'time-out': {
      label: '시간 초과로 판단 못 함',
      note: '시간이 다 되기 전에 조각을 움직여야 해요.',
      line: '오늘은 <b>손이 늦은 학생</b>에게 판정 기준을 한 줄로 알려 주세요.'
    }
  };

  function C(v, code, label) { return { v: v, label: label || (v + '°'), ok: !code, code: code || '' }; }
  function O(label, code, extra) {
    var o = { label: label, ok: !code, code: code || '' };
    if (extra) { for (var k in extra) o[k] = extra[k]; }
    return o;
  }

  /* -------------------------------------------------------------- 스테이지 */
  var STAGES = [
    /* ================================================================ ① */
    {
      id: 's1', badge: '①', name: '이등변삼각형', short: '이등변',
      concept: '이등변삼각형은 <b>두 밑각이 같고</b>, 꼭지각의 이등분선이 밑변을 <b>수직이등분</b>합니다.',
      text: '구름 위 작도 공방의 첫 작업대입니다. 이등변삼각형 조각을 <b>반으로 접으면</b> 두 밑각이 정확히 겹칩니다. 접힌 자리에서 각도를 읽어 다리의 첫 버팀대를 박으세요.',
      tip: '각도 카드를 탭하면 조각이 접히며 두 밑각이 겹쳐 보입니다. 1 2 3 키로도 고를 수 있어요.',
      recap: '밑각 두 개는 같고, 꼭지각의 이등분선은 밑변을 수직으로 반 나눠요.',
      minutes: '4분',
      rounds: [
        {
          q: '이등변삼각형의 꼭지각이 40°일 때 한 밑각',
          tri: { apex: 40, base: 70 },
          steps: [{
            type: 'fold', ask: '꼭지각이 40° — 한 밑각은 몇 도일까요?',
            given: 'apex', tri: { apex: 40, base: 70 },
            cards: [C(70), C(40, 'isosceles-sum'), C(100, 'isosceles-sum')],
            code: 'isosceles-sum',
            note: '(180° − 40°) ÷ 2 = 70°. 두 밑각이 같아요.',
            steps: '180° − 40° = 140°  →  140° ÷ 2 = 70°'
          }]
        },
        {
          q: '이등변삼각형의 한 밑각이 65°일 때 꼭지각',
          tri: { apex: 50, base: 65 },
          steps: [{
            type: 'fold', ask: '한 밑각이 65° — 꼭지각은 몇 도일까요?',
            given: 'base', tri: { apex: 50, base: 65 },
            cards: [C(50), C(115, 'isosceles-sum'), C(65, 'isosceles-sum')],
            code: 'isosceles-sum',
            note: '밑각 두 개가 130°, 남은 것이 꼭지각이에요.',
            steps: '65° × 2 = 130°  →  180° − 130° = 50°'
          }]
        },
        {
          q: '꼭지각의 이등분선은 밑변을 수직이등분한다',
          steps: [{
            type: 'verdict', ask: '꼭지각의 이등분선은 밑변을 수직이등분한다 — 참일까요?',
            visual: 'iso-bisector', tri: { apex: 40, base: 70 },
            opts: [O('참 — 접으면 밑변이 정확히 반으로 겹쳐요'), O('거짓 — 각만 반으로 나눠요', 'isosceles-prop')],
            code: 'isosceles-prop',
            note: '접으면 밑변이 정확히 반으로 겹쳐요.',
            steps: '꼭지각 이등분선 = 밑변의 수직이등분선'
          }]
        }
      ]
    },

    /* ================================================================ ② */
    {
      id: 's2', badge: '②', name: '직각삼각형 합동', short: '합동',
      concept: '직각삼각형은 <b>빗변 + 한 예각(RHA)</b> 또는 <b>빗변 + 한 변(RHS)</b>만 같아도 합동입니다. 일반 삼각형은 끼인각이 아닌 두 변·한 각(SSA)만으로는 합동이라고 할 수 없어요.',
      text: '다리 조인트에 직각삼각형 조각을 끼웁니다. 조각에 표시된 부품(빗변·변·각)을 보고 <b>어떤 조건이면 들어가는지</b> 판정하세요. 조건이 맞지 않는 조각은 <b>구멍에서 흔들리기만</b> 합니다.',
      tip: '빗변에는 이중선, 같은 변에는 눈금, 같은 각에는 호가 표시됩니다. 1 2 3 키로 판정 카드를 고르세요.',
      recap: '직각 + 빗변 + 예각(RHA), 직각 + 빗변 + 한 변(RHS). SSA는 끼인각이 아니면 합동 조건이 아니에요.',
      minutes: '4분',
      rounds: [
        {
          q: '빗변과 한 예각이 같으면 두 직각삼각형은',
          steps: [{
            type: 'piece', ask: '빗변과 한 예각이 같은 조각 — 다리에 끼울 수 있을까요?',
            parts: 'hyp-angle',
            opts: [O('합동 — RHA'), O('합동 — RHS', 'right-congruence-miss'), O('합동이 아님', 'right-congruence-miss')],
            code: 'right-congruence-miss',
            note: '직각 + 빗변 + 예각, 세 조건이면 합동이에요.',
            steps: '직각 · 빗변 · 예각 같음  →  RHA 합동'
          }]
        },
        {
          q: '빗변과 다른 한 변이 같으면',
          steps: [{
            type: 'piece', ask: '빗변과 다른 한 변이 같은 조각 — 다리에 끼울 수 있을까요?',
            parts: 'hyp-side',
            opts: [O('합동 — RHS'), O('합동 — RHA', 'right-congruence-miss'), O('합동이 아님', 'right-congruence-miss')],
            code: 'right-congruence-miss',
            note: '직각 + 빗변 + 한 변은 RHS예요.',
            steps: '직각 · 빗변 · 한 변 같음  →  RHS 합동'
          }]
        },
        {
          q: '두 변과 그 끼인각이 아닌 한 각이 같으면 합동인가',
          steps: [{
            type: 'verdict', ask: '두 변과 그 끼인각이 아닌 한 각이 같으면 합동일까요?',
            visual: 'ssa-ambig',
            opts: [O('아니다 — 같은 조건으로도 두 가지 삼각형이 생길 수 있어요'), O('그렇다 — 두 변과 한 각이 같으면 합동이에요', 'ssa-congruent')],
            code: 'ssa-congruent',
            note: '끼인각이 아니면 같은 두 변·한 각으로도 두 가지 삼각형이 만들어져요.',
            steps: 'SSA는 합동 조건이 아님  →  끼인각이어야 SAS'
          }]
        }
      ]
    },

    /* ================================================================ ③ */
    {
      id: 's3', badge: '③', name: '외심', short: '외심',
      concept: '<b>외심</b>은 세 꼭짓점에서 거리가 같은 점 — 세 변의 수직이등분선이 만나는 곳입니다.',
      text: '매달린 컴퍼스가 내려옵니다. 컴퍼스를 <b>못(pin)에 대고</b> 원을 그려 보세요. 세 꼭짓점을 한 번에 지나는 원이 그려지면 그 점이 외심입니다. 지붕을 얹을 중심을 찾는 작업이에요.',
      tip: '못을 탭하면 그 점에서 세 꼭짓점까지 원이 그려집니다. 세 원이 딱 겹치는 곳이 외심이에요.',
      recap: '외심 = 세 꼭짓점에서 같은 거리. 직각삼각형은 빗변의 중점, 둔각삼각형은 밖.',
      minutes: '4분',
      rounds: [
        {
          q: '직각삼각형의 외심의 위치',
          steps: [{
            type: 'compass', ask: '직각삼각형의 외심 — 어느 못에 컴퍼스를 대야 할까요?',
            tri: 'right', center: 'circum',
            spots: [
              { key: 'mid-hyp', label: '빗변의 중점', ok: true },
              { key: 'vertex-right', label: '직각 꼭짓점' },
              { key: 'inside', label: '삼각형 안쪽 점' }
            ],
            code: 'circumcenter-position',
            note: '직각삼각형의 외심은 늘 빗변 위에 있어요.',
            steps: '빗변의 중점에서 세 꼭짓점까지 거리가 같음  →  외심'
          }]
        },
        {
          q: '외심 O에서 OA = 5일 때 OB, OC',
          steps: [{
            type: 'value', ask: 'OA = 5일 때, OB와 OC는 얼마일까요?',
            visual: 'circum-dist',
            cards: [C('5', '', '둘 다 5'), C('2.5', 'circumcenter-distance', '둘 다 2.5'), C('10', 'circumcenter-distance', '둘 다 10')],
            code: 'circumcenter-distance',
            note: '외심은 세 꼭짓점에서 거리가 같아요.',
            steps: 'OA = OB = OC = 5'
          }]
        },
        {
          q: '둔각삼각형의 외심의 위치',
          steps: [{
            type: 'compass', ask: '둔각삼각형의 외심 — 어느 못에 컴퍼스를 대야 할까요?',
            tri: 'obtuse', center: 'circum',
            spots: [
              { key: 'outside', label: '삼각형 바깥 아래', ok: true },
              { key: 'inside', label: '삼각형 안쪽 점' },
              { key: 'edge', label: '가장 긴 변 위' }
            ],
            code: 'circumcenter-position',
            note: '둔각이 크면 외심이 밖으로 밀려나요.',
            steps: '둔각삼각형  →  외심은 삼각형 외부'
          }]
        }
      ]
    },

    /* ================================================================ ④ */
    {
      id: 's4', badge: '④', name: '내심', short: '내심',
      concept: '<b>내심</b>은 세 변에서 거리가 같은 점 — 세 각의 이등분선이 만나는 곳이고, 늘 삼각형 안에 있습니다.',
      text: '이번엔 지붕 안쪽에 원을 넣습니다. 세 각을 반으로 나누는 선을 따라 컴퍼스를 대면 <b>세 변에 동시에 닿는 원</b>이 그려집니다. 그 중심이 내심이에요.',
      tip: '못을 탭하면 그 점에서 세 변까지의 거리가 선으로 표시됩니다. 세 거리가 같아야 내심이에요.',
      recap: '내심 = 세 변에서 같은 거리, 세 각의 이등분선 교점, 항상 삼각형 안.',
      minutes: '4분',
      rounds: [
        {
          q: '내심은 세 각의 이등분선의 교점인가',
          steps: [{
            type: 'verdict', ask: '내심은 세 각의 이등분선이 만나는 점일까요?',
            visual: 'incent-bisectors',
            opts: [O('그렇다 — 세 각을 반으로 나눈 선의 교점'), O('아니다 — 세 변의 수직이등분선 교점', 'incenter-prop')],
            code: 'incenter-prop',
            note: '내심은 세 각을 반으로 나누는 선의 교점이에요.',
            steps: '내심 = 세 각의 이등분선 교점'
          }]
        },
        {
          q: '내심에서 한 변까지 거리가 2일 때 다른 두 변까지 거리',
          steps: [{
            type: 'value', ask: '한 변까지 거리가 2 — 다른 두 변까지는 얼마일까요?',
            visual: 'incent-dist',
            cards: [C('2', '', '둘 다 2'), C('4', 'incenter-distance', '둘 다 4'), C('1', 'incenter-distance', '둘 다 1')],
            code: 'incenter-distance',
            note: '내심은 세 변에서 거리가 같아요.',
            steps: '세 변까지 거리 = 2, 2, 2'
          }]
        },
        {
          q: '내심의 위치',
          steps: [{
            type: 'verdict', ask: '내심의 위치로 맞는 것은?',
            visual: 'incent-inside',
            opts: [O('항상 삼각형 내부'), O('삼각형 외부일 수 있다', 'center-confuse')],
            code: 'center-confuse',
            note: '외심은 밖으로 나갈 수 있지만 내심은 늘 안에 있어요.',
            steps: '내심  →  언제나 삼각형 내부'
          }]
        }
      ]
    },

    /* ================================================================ ⑤ */
    {
      id: 's5', badge: '⑤', name: '보스 · 사각형 진화', short: '사각형 진화',
      boss: true,
      concept: '평행사변형에 조건 하나가 더해지면 <b>마름모 · 직사각형 · 정사각형</b>으로 진화합니다.',
      text: '다리 끝에 사각형 골렘이 버티고 있습니다. 평행사변형 다리에 <b>성질 카드를 찍어</b> 더 단단한 도형으로 진화시키면 무거운 화물을 견딥니다. 골렘의 균열이 다섯 번이면 다리가 완성됩니다.',
      tip: '성질 카드에는 조건과 도형 이름이 함께 있습니다. 1~3 키로 찍을 수 있어요.',
      recap: '이웃한 두 변이 같으면 마름모, 한 각이 90°이면 직사각형, 대각선이 수직이면 마름모.',
      minutes: '5분',
      rounds: [
        {
          q: '평행사변형에서 ∠A = 70°일 때 ∠B',
          steps: [{
            type: 'value', ask: '∠A = 70° — 이웃한 ∠B는 몇 도일까요?',
            visual: 'quad-angle', a: 70,
            cards: [C(110), C(70, 'adjacent-angle'), C(140, 'adjacent-angle')],
            code: 'adjacent-angle',
            note: '이웃한 두 각의 합은 180°예요.',
            steps: '180° − 70° = 110°'
          }]
        },
        {
          q: '두 대각선이 서로 다른 것을 이등분하는 사각형',
          steps: [{
            type: 'stamp', ask: '대각선이 서로를 이등분하는 사각형은?',
            from: '사각형', condition: '두 대각선이 서로 다른 것을 이등분한다',
            morph: 'para',
            cards: [O('평행사변형'), O('사다리꼴', 'quad-condition-miss'), O('마름모만 된다', 'quad-condition-miss')],
            code: 'quad-condition-miss',
            note: '그 성질이 바로 평행사변형의 조건이에요.',
            steps: '대각선이 서로를 이등분  →  평행사변형'
          }]
        },
        {
          q: '평행사변형에서 이웃한 두 변의 길이가 같으면',
          steps: [{
            type: 'stamp', ask: '이웃한 두 변이 같아지면 어떤 도형이 될까요?',
            from: '평행사변형', condition: '이웃한 두 변의 길이가 같다',
            morph: 'rhombus',
            cards: [
              O('마름모 — 네 변이 모두 같다'),
              O('직사각형 — 네 각이 직각이다', 'rhombus-condition'),
              O('사다리꼴 — 한 쌍만 평행', 'quad-condition-miss')
            ],
            code: 'rhombus-condition',
            note: '네 변이 모두 같아지는 순간 마름모예요.',
            steps: '평행사변형 + 이웃한 두 변 같음  →  마름모'
          }]
        },
        {
          q: '평행사변형에서 한 각이 90°이면',
          steps: [{
            type: 'stamp', ask: '한 각이 90°가 되면 어떤 도형이 될까요?',
            from: '평행사변형', condition: '한 각이 90°이다',
            morph: 'rect',
            cards: [
              O('직사각형 — 네 각이 모두 직각'),
              O('마름모 — 네 변이 모두 같다', 'rect-condition'),
              O('정사각형 — 네 변도 같아진다', 'rect-condition')
            ],
            code: 'rect-condition',
            note: '직각이 하나 생기면 나머지도 모두 직각이 돼요.',
            steps: '평행사변형 + 한 각 90°  →  직사각형'
          }]
        },
        {
          q: '평행사변형에서 두 대각선이 서로 수직이면',
          steps: [{
            type: 'stamp', ask: '두 대각선이 서로 수직이면 어떤 도형이 될까요?',
            from: '평행사변형', condition: '두 대각선이 서로 수직이다',
            morph: 'rhombus',
            cards: [
              O('마름모 — 대각선이 수직'),
              O('직사각형 — 대각선 길이가 같다', 'diag-perp'),
              O('정사각형 — 두 조건이 모두 필요', 'diag-perp')
            ],
            code: 'diag-perp',
            note: '대각선이 수직이면 마름모, 길이가 같으면 직사각형이에요.',
            steps: '평행사변형 + 대각선 수직  →  마름모'
          }]
        }
      ]
    }
  ];

  /* ================================================== 1단계(쉬움) — 개념 확인
     P2님 기준 "어려운 문제보다 쉽게 개념 확인하는 정도"에 맞춘 사본.
     · ① 이등변삼각형: 80°·70° 같은 한 번에 나눠떨어지는 각 + "두 밑각은 같다" 판정
     · ② 합동: RHA·RHS 이름 붙이기만 (SSA 함정은 2단계에 남긴다)
     · ③ 외심: 직각삼각형 빗변의 중점 · OA=OB=OC · 예각삼각형은 안쪽(둔각은 2단계)
     · ④ 내심: 각의 이등분선 교점 · 세 변까지 같은 거리 · 항상 안쪽
     · ⑤ 보스: 이웃각 180° · 대각선 이등분 · 이웃한 두 변 · 한 각 90° (대각선 수직은 2단계) */
  var EASY = [
    /* ================================================================ ① */
    {
      minutes: '3분',
      rounds: [
        {
          q: '이등변삼각형의 꼭지각이 80°일 때 한 밑각',
          tri: { apex: 80, base: 50 },
          steps: [{
            type: 'fold', ask: '꼭지각이 80° — 한 밑각은 몇 도일까요?',
            given: 'apex', tri: { apex: 80, base: 50 },
            cards: [C(50), C(80, 'isosceles-sum'), C(100, 'isosceles-sum')],
            code: 'isosceles-sum',
            note: '(180° − 80°) ÷ 2 = 50°. 두 밑각은 늘 같아요.',
            steps: '180° − 80° = 100°  →  100° ÷ 2 = 50°'
          }]
        },
        {
          q: '이등변삼각형의 한 밑각이 70°일 때 꼭지각',
          tri: { apex: 40, base: 70 },
          steps: [{
            type: 'fold', ask: '한 밑각이 70° — 꼭지각은 몇 도일까요?',
            given: 'base', tri: { apex: 40, base: 70 },
            cards: [C(40), C(70, 'isosceles-sum'), C(110, 'isosceles-sum')],
            code: 'isosceles-sum',
            note: '밑각 두 개가 140°, 남은 것이 꼭지각이에요.',
            steps: '70° × 2 = 140°  →  180° − 140° = 40°'
          }]
        },
        {
          q: '이등변삼각형의 두 밑각의 크기는 같다',
          steps: [{
            type: 'verdict', ask: '이등변삼각형의 두 밑각의 크기는 같다 — 참일까요?',
            visual: 'iso-bisector', tri: { apex: 40, base: 70 },
            opts: [O('참 — 접으면 두 밑각이 겹쳐요'), O('거짓 — 꼭지각만 커요', 'isosceles-sum')],
            code: 'isosceles-sum',
            note: '이등변삼각형은 두 밑각이 늘 같아요.',
            steps: '이등변삼각형  →  두 밑각이 같음'
          }]
        }
      ]
    },
    /* ================================================================ ② */
    {
      rounds: [
        {
          q: '직각과 빗변, 한 예각이 같으면 두 직각삼각형은',
          steps: [{
            type: 'piece', ask: '직각 · 빗변 · 한 예각이 같은 조각 — 다리에 끼울까요?',
            parts: 'hyp-angle',
            opts: [O('합동 — RHA'), O('합동이 아님', 'right-congruence-miss'), O('합동 — RHS', 'right-congruence-miss')],
            code: 'right-congruence-miss',
            note: '직각 + 빗변 + 예각이면 RHA 합동이에요.',
            steps: '직각 · 빗변 · 예각 같음  →  RHA'
          }]
        },
        {
          q: '직각과 빗변, 한 변이 같으면 두 직각삼각형은',
          steps: [{
            type: 'piece', ask: '직각 · 빗변 · 한 변이 같은 조각 — 다리에 끼울까요?',
            parts: 'hyp-side',
            opts: [O('합동 — RHS'), O('합동이 아님', 'right-congruence-miss'), O('합동 — RHA', 'right-congruence-miss')],
            code: 'right-congruence-miss',
            note: '직각 + 빗변 + 한 변이면 RHS 합동이에요.',
            steps: '직각 · 빗변 · 한 변 같음  →  RHS'
          }]
        },
        {
          q: '빗변과 예각이 같을 때의 합동 이름',
          steps: [{
            type: 'piece', ask: '직각 · 빗변 · 예각 — 이 합동의 이름은?',
            parts: 'hyp-angle', hideCap: true,
            opts: [O('RHA'), O('RHS', 'right-congruence-miss'), O('SAS', 'right-congruence-miss')],
            code: 'right-congruence-miss',
            note: 'R은 직각, H는 빗변, A는 각이에요.',
            steps: 'Right angle · Hypotenuse · Angle  →  RHA'
          }]
        }
      ]
    },
    /* ================================================================ ③ */
    {
      rounds: [
        {
          q: '직각삼각형의 외심의 위치',
          steps: [{
            type: 'compass', ask: '직각삼각형의 외심 — 어느 못에 컴퍼스를 대야 할까요?',
            tri: 'right', center: 'circum',
            spots: [
              { key: 'mid-hyp', label: '빗변의 중점', ok: true },
              { key: 'vertex-right', label: '직각 꼭짓점' },
              { key: 'inside', label: '삼각형 안쪽 점' }
            ],
            code: 'circumcenter-position',
            note: '직각삼각형의 외심은 늘 빗변의 중점이에요.',
            steps: '빗변의 중점  →  외심'
          }]
        },
        {
          q: '외심 O에서 OA = 5일 때 OB, OC',
          steps: [{
            type: 'value', ask: 'OA = 5일 때, OB와 OC는 얼마일까요?',
            visual: 'circum-dist',
            cards: [C('5', '', '둘 다 5'), C('2.5', 'circumcenter-distance', '둘 다 2.5'), C('10', 'circumcenter-distance', '둘 다 10')],
            code: 'circumcenter-distance',
            note: '외심은 세 꼭짓점에서 거리가 같아요.',
            steps: 'OA = OB = OC = 5'
          }]
        },
        {
          q: '예각삼각형의 외심의 위치',
          steps: [{
            type: 'compass', ask: '예각삼각형의 외심 — 어느 못에 컴퍼스를 대야 할까요?',
            tri: 'acute', center: 'circum',
            spots: [
              { key: 'circum', label: '삼각형 안쪽 중심', ok: true },
              { key: 'outside', label: '삼각형 바깥 아래' },
              { key: 'vertex-left', label: '한 꼭짓점' }
            ],
            code: 'circumcenter-position',
            note: '예각삼각형의 외심은 삼각형 안에 있어요.',
            steps: '예각삼각형  →  외심은 안쪽'
          }]
        }
      ]
    },
    /* ================================================================ ④ */
    {
      rounds: [
        {
          q: '내심은 세 각의 이등분선의 교점인가',
          steps: [{
            type: 'verdict', ask: '내심은 세 각의 이등분선이 만나는 점일까요?',
            visual: 'incent-bisectors',
            opts: [O('그렇다 — 세 각을 반으로 나눈 선의 교점'), O('아니다 — 세 변의 수직이등분선 교점', 'incenter-prop')],
            code: 'incenter-prop',
            note: '내심은 세 각을 반으로 나누는 선의 교점이에요.',
            steps: '내심 = 세 각의 이등분선 교점'
          }]
        },
        {
          q: '내심에서 한 변까지 거리가 2일 때 다른 두 변까지 거리',
          steps: [{
            type: 'value', ask: '한 변까지 거리가 2 — 다른 두 변까지는 얼마일까요?',
            visual: 'incent-dist',
            cards: [C('2', '', '둘 다 2'), C('4', 'incenter-distance', '둘 다 4'), C('1', 'incenter-distance', '둘 다 1')],
            code: 'incenter-distance',
            note: '내심은 세 변에서 거리가 같아요.',
            steps: '세 변까지 거리 = 2, 2, 2'
          }]
        },
        {
          q: '내심의 위치',
          steps: [{
            type: 'verdict', ask: '내심은 어디에 있을까요?',
            visual: 'incent-inside',
            opts: [O('항상 삼각형 안쪽'), O('삼각형 바깥일 수 있다', 'center-confuse')],
            code: 'center-confuse',
            note: '내심은 늘 삼각형 안에 있어요.',
            steps: '내심  →  언제나 삼각형 내부'
          }]
        }
      ]
    },
    /* ================================================================ ⑤ 보스 */
    {
      minutes: '4분',
      text: '다리 끝에 사각형 골렘이 버티고 있습니다. 평행사변형 다리에 <b>성질 카드를 찍어</b> 더 단단한 도형으로 진화시키면 무거운 화물을 견딥니다. 골렘의 균열이 네 번이면 다리가 완성됩니다.',
      rounds: [
        {
          q: '평행사변형에서 ∠A = 60°일 때 ∠B',
          steps: [{
            type: 'value', ask: '∠A = 60° — 이웃한 ∠B는 몇 도일까요?',
            visual: 'quad-angle', a: 60,
            cards: [C(120), C(60, 'adjacent-angle'), C(140, 'adjacent-angle')],
            code: 'adjacent-angle',
            note: '이웃한 두 각의 합은 180°예요.',
            steps: '180° − 60° = 120°'
          }]
        },
        {
          q: '두 대각선이 서로 다른 것을 이등분하는 사각형',
          steps: [{
            type: 'stamp', ask: '대각선이 서로를 이등분하는 사각형은?',
            from: '사각형', condition: '두 대각선이 서로 다른 것을 이등분한다',
            morph: 'para',
            cards: [O('평행사변형'), O('사다리꼴', 'quad-condition-miss'), O('마름모만 된다', 'quad-condition-miss')],
            code: 'quad-condition-miss',
            note: '그 성질이 바로 평행사변형의 조건이에요.',
            steps: '대각선이 서로를 이등분  →  평행사변형'
          }]
        },
        {
          q: '평행사변형에서 이웃한 두 변의 길이가 같으면',
          steps: [{
            type: 'stamp', ask: '이웃한 두 변이 같아지면 어떤 도형이 될까요?',
            from: '평행사변형', condition: '이웃한 두 변의 길이가 같다',
            morph: 'rhombus',
            cards: [
              O('마름모 — 네 변이 모두 같다'),
              O('직사각형 — 네 각이 직각이다', 'rhombus-condition'),
              O('사다리꼴 — 한 쌍만 평행', 'quad-condition-miss')
            ],
            code: 'rhombus-condition',
            note: '네 변이 모두 같아지는 순간 마름모예요.',
            steps: '평행사변형 + 이웃한 두 변 같음  →  마름모'
          }]
        },
        {
          q: '평행사변형에서 한 각이 90°이면',
          steps: [{
            type: 'stamp', ask: '한 각이 90°가 되면 어떤 도형이 될까요?',
            from: '평행사변형', condition: '한 각이 90°이다',
            morph: 'rect',
            cards: [
              O('직사각형 — 네 각이 모두 직각'),
              O('마름모 — 네 변이 모두 같다', 'rect-condition'),
              O('정사각형 — 네 변도 같아진다', 'rect-condition')
            ],
            code: 'rect-condition',
            note: '직각이 하나 생기면 나머지도 모두 직각이 돼요.',
            steps: '평행사변형 + 한 각 90°  →  직사각형'
          }]
        }
      ]
    }
  ];

  var LEVELS = [
    { id: 1, name: '1단계', tag: '쉬움', note: '개념 확인 문항 · 제한 시간 1.4배 · 목재 한 칸 더 · 보스 4문항' },
    { id: 2, name: '2단계', tag: '도전', note: '기존 문항 · 원래 제한 시간 · 목재 4칸 · 보스 5문항' }
  ];

  function makeEasy(st, i) {
    var e = EASY[i];
    if (!e) return st;
    var out = {};
    Object.keys(st).forEach(function (k) { out[k] = st[k]; });
    if (e.rounds) out.rounds = e.rounds;
    if (e.minutes) out.minutes = e.minutes;
    if (e.tip) out.tip = e.tip;
    if (e.text) out.text = e.text;
    out.easyOf = i;
    return out;
  }

  var STAGES_EASY = STAGES.map(makeEasy);
  function stagesFor(lv) { return lv === 1 ? STAGES_EASY : STAGES; }
  function levelInfo(lv) { return LEVELS[lv === 1 ? 0 : 1]; }

  var TOTAL = 0;
  STAGES.forEach(function (st) { TOTAL += st.rounds.length; });
  var TOTAL_EASY = 0;
  STAGES_EASY.forEach(function (st) { TOTAL_EASY += st.rounds.length; });
  function totalFor(lv) { return lv === 1 ? TOTAL_EASY : TOTAL; }

  /* ==================================================== 무한·타임어택 생성 */
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  /* ① 이등변삼각형 — 꼭지각/밑각 계산
     꼭지각·밑각이 60°이면 정삼각형이라 정답과 오답 카드가 같은 수(60°)가 되어 겹친다 — 목록에서 뺀다. */
  function genFold() {
    if (Math.random() < 0.5) {
      var apex = pick([20, 30, 40, 50, 70, 80]);
      var base = (180 - apex) / 2;
      return {
        q: '이등변삼각형의 꼭지각이 ' + apex + '°일 때 한 밑각',
        tri: { apex: apex, base: base },
        steps: [{
          type: 'fold', ask: '꼭지각이 ' + apex + '° — 한 밑각은 몇 도일까요?',
          given: 'apex', tri: { apex: apex, base: base },
          cards: [C(base), C(apex, 'isosceles-sum'), C(180 - apex, 'isosceles-sum')],
          code: 'isosceles-sum',
          note: '(180° − ' + apex + '°) ÷ 2 = ' + base + '°. 두 밑각이 같아요.',
          steps: '180° − ' + apex + '° = ' + (180 - apex) + '°  →  ÷ 2 = ' + base + '°'
        }]
      };
    }
    var b2 = pick([50, 55, 65, 70, 75]);
    var ap2 = 180 - 2 * b2;
    return {
      q: '이등변삼각형의 한 밑각이 ' + b2 + '°일 때 꼭지각',
      tri: { apex: ap2, base: b2 },
      steps: [{
        type: 'fold', ask: '한 밑각이 ' + b2 + '° — 꼭지각은 몇 도일까요?',
        given: 'base', tri: { apex: ap2, base: b2 },
        cards: [C(ap2), C(180 - b2, 'isosceles-sum'), C(b2, 'isosceles-sum')],
        code: 'isosceles-sum',
        note: '밑각 두 개가 ' + (2 * b2) + '°, 남은 것이 꼭지각이에요.',
        steps: b2 + '° × 2 = ' + (2 * b2) + '°  →  180° − ' + (2 * b2) + '° = ' + ap2 + '°'
      }]
    };
  }

  /* ② 직각삼각형 합동 — only 를 주면 그 종류만 (1단계(쉬움) 생성 풀용)
     직각삼각형은 빗변과 한 변(+끼인각이 아닌 각)이 같아도 RHS로 합동이므로 SSA 함정은 일반 삼각형 판정(genSsa)으로 낸다. */
  function genPiece(only) {
    var kind = only ? (only === 'hyp-angle' ? 'hyp-angle' : 'hyp-side') : (Math.random() < 0.5 ? 'hyp-angle' : 'hyp-side');
    if (kind === 'hyp-angle') {
      return {
        q: '빗변과 한 예각이 같으면 두 직각삼각형은',
        steps: [{
          type: 'piece', ask: '빗변과 한 예각이 같은 조각 — 다리에 끼울 수 있을까요?', parts: kind,
          opts: [O('합동 — RHA'), O('합동 — RHS', 'right-congruence-miss'), O('합동이 아님', 'right-congruence-miss')],
          code: 'right-congruence-miss',
          note: '직각 + 빗변 + 예각, 세 조건이면 합동이에요.',
          steps: '직각 · 빗변 · 예각  →  RHA 합동'
        }]
      };
    }
    return {
      q: '빗변과 다른 한 변이 같으면',
      steps: [{
        type: 'piece', ask: '빗변과 다른 한 변이 같은 조각 — 다리에 끼울 수 있을까요?', parts: 'hyp-side',
        opts: [O('합동 — RHS'), O('합동 — RHA', 'right-congruence-miss'), O('합동이 아님', 'right-congruence-miss')],
        code: 'right-congruence-miss',
        note: '직각 + 빗변 + 한 변은 RHS예요.',
        steps: '직각 · 빗변 · 한 변  →  RHS 합동'
      }]
    };
  }

  /* ② SSA 함정 — 일반 삼각형에서 두 변과 끼인각이 아닌 한 각이 같으면 두 가지로 갈라진다 */
  function genSsa() {
    return {
      q: '두 변과 그 끼인각이 아닌 한 각이 같으면 합동인가',
      steps: [{
        type: 'verdict', ask: '두 변과 그 끼인각이 아닌 한 각이 같으면 합동일까요?',
        visual: 'ssa-ambig',
        opts: [O('아니다 — 같은 조건으로도 두 가지 삼각형이 생길 수 있어요'), O('그렇다 — 두 변과 한 각이 같으면 합동이에요', 'ssa-congruent')],
        code: 'ssa-congruent',
        note: '끼인각이 아니면 같은 두 변·한 각으로도 두 가지 삼각형이 만들어져요.',
        steps: 'SSA는 합동 조건이 아님  →  끼인각이어야 SAS'
      }]
    };
  }

  /* ③④ 외심·내심 — only 를 주면 그 종류만 (1단계(쉬움) 생성 풀용) */
  function genCompass(only) {
    var which = only || pick(['circum-right', 'circum-obtuse', 'circum-acute', 'incent']);
    if (which === 'incent') {
      return {
        q: '내심의 위치 — 세 변에서 같은 거리인 점',
        steps: [{
          type: 'compass', ask: '세 변에서 거리가 같은 점 — 어느 못에 컴퍼스를 댈까요?',
          tri: pick(['acute', 'right']), center: 'incent',
          spots: [
            { key: 'incent', label: '세 각의 이등분선 교점', ok: true },
            { key: 'vertex-left', label: '한 꼭짓점' },
            { key: 'edge', label: '한 변의 중점' }
          ],
          code: 'incenter-prop',
          note: '내심은 세 변에서 같은 거리예요.',
          steps: '세 변까지 거리가 같음  →  내심'
        }]
      };
    }
    if (which === 'circum-obtuse') {
      return {
        q: '둔각삼각형의 외심의 위치',
        steps: [{
          type: 'compass', ask: '둔각삼각형의 외심 — 어느 못에 컴퍼스를 댈까요?',
          tri: 'obtuse', center: 'circum',
          spots: [
            { key: 'outside', label: '삼각형 바깥 아래', ok: true },
            { key: 'inside', label: '삼각형 안쪽 점' },
            { key: 'edge', label: '가장 긴 변 위' }
          ],
          code: 'circumcenter-position',
          note: '둔각이 크면 외심이 밖으로 밀려나요.',
          steps: '둔각삼각형  →  외심은 바깥'
        }]
      };
    }
    if (which === 'circum-acute') {
      return {
        q: '예각삼각형의 외심의 위치',
        steps: [{
          type: 'compass', ask: '예각삼각형의 외심 — 어느 못에 컴퍼스를 댈까요?',
          tri: 'acute', center: 'circum',
          spots: [
            { key: 'circum', label: '삼각형 안쪽 중심', ok: true },
            { key: 'outside', label: '삼각형 바깥 아래' },
            { key: 'vertex-left', label: '한 꼭짓점' }
          ],
          code: 'circumcenter-position',
          note: '예각삼각형의 외심은 삼각형 안에 있어요.',
          steps: '예각삼각형  →  외심은 내부'
        }]
      };
    }
    return {
      q: '직각삼각형의 외심의 위치',
      steps: [{
        type: 'compass', ask: '직각삼각형의 외심 — 어느 못에 컴퍼스를 댈까요?',
        tri: 'right', center: 'circum',
        spots: [
          { key: 'mid-hyp', label: '빗변의 중점', ok: true },
          { key: 'vertex-right', label: '직각 꼭짓점' },
          { key: 'inside', label: '삼각형 안쪽 점' }
        ],
        code: 'circumcenter-position',
        note: '직각삼각형의 외심은 늘 빗변 위에 있어요.',
        steps: '빗변의 중점  →  외심'
      }]
    };
  }

  /* ⑤ 사각형 진화
     only 를 주면 그 종류만 (1단계(쉬움) 생성 풀은 '대각선 수직'(perp)을 빼고 준다 —
     정적 EASY ⑤가 '대각선 수직은 2단계에 남긴다'고 한 것과 맞춘다). */
  function genStamp(only) {
    var kind = only || pick(['rhombus', 'rect', 'perp', 'diag', 'angle']);
    if (kind === 'angle') {
      var a = pick([60, 65, 70, 75, 80, 100, 110]);
      return {
        q: '평행사변형에서 ∠A = ' + a + '°일 때 ∠B',
        steps: [{
          type: 'value', ask: '∠A = ' + a + '° — 이웃한 ∠B는 몇 도일까요?',
          visual: 'quad-angle', a: a,
          cards: [C(180 - a), C(a, 'adjacent-angle'), C(90, 'adjacent-angle')],
          code: 'adjacent-angle',
          note: '이웃한 두 각의 합은 180°예요.',
          steps: '180° − ' + a + '° = ' + (180 - a) + '°'
        }]
      };
    }
    if (kind === 'rect') {
      return {
        q: '평행사변형에서 한 각이 90°이면',
        steps: [{
          type: 'stamp', ask: '한 각이 90°가 되면 어떤 도형이 될까요?',
          from: '평행사변형', condition: '한 각이 90°이다', morph: 'rect',
          cards: [O('직사각형 — 네 각이 모두 직각'), O('마름모 — 네 변이 모두 같다', 'rect-condition'), O('정사각형 — 네 변도 같아진다', 'rect-condition')],
          code: 'rect-condition',
          note: '직각이 하나 생기면 나머지도 모두 직각이 돼요.',
          steps: '한 각 90°  →  직사각형'
        }]
      };
    }
    if (kind === 'perp') {
      return {
        q: '평행사변형에서 두 대각선이 서로 수직이면',
        steps: [{
          type: 'stamp', ask: '두 대각선이 서로 수직이면 어떤 도형이 될까요?',
          from: '평행사변형', condition: '두 대각선이 서로 수직이다', morph: 'rhombus',
          cards: [O('마름모 — 대각선이 수직'), O('직사각형 — 대각선 길이가 같다', 'diag-perp'), O('정사각형 — 두 조건이 모두 필요', 'diag-perp')],
          code: 'diag-perp',
          note: '대각선이 수직이면 마름모예요.',
          steps: '대각선 수직  →  마름모'
        }]
      };
    }
    if (kind === 'diag') {
      return {
        q: '두 대각선이 서로 다른 것을 이등분하는 사각형',
        steps: [{
          type: 'stamp', ask: '대각선이 서로를 이등분하는 사각형은?',
          from: '사각형', condition: '두 대각선이 서로 다른 것을 이등분한다', morph: 'para',
          cards: [O('평행사변형'), O('사다리꼴', 'quad-condition-miss'), O('마름모만 된다', 'quad-condition-miss')],
          code: 'quad-condition-miss',
          note: '그 성질이 바로 평행사변형의 조건이에요.',
          steps: '대각선이 서로를 이등분  →  평행사변형'
        }]
      };
    }
    return {
      q: '평행사변형에서 이웃한 두 변의 길이가 같으면',
      steps: [{
        type: 'stamp', ask: '이웃한 두 변이 같아지면 어떤 도형이 될까요?',
        from: '평행사변형', condition: '이웃한 두 변의 길이가 같다', morph: 'rhombus',
        cards: [O('마름모 — 네 변이 모두 같다'), O('직사각형 — 네 각이 직각이다', 'rhombus-condition'), O('사다리꼴 — 한 쌍만 평행', 'quad-condition-miss')],
        code: 'rhombus-condition',
        note: '네 변이 모두 같아지는 순간 마름모예요.',
        steps: '이웃한 두 변 같음  →  마름모'
      }]
    };
  }

  /* 1단계(쉬움) 생성 풀 — 둔각삼각형 외심·SSA 함정·대각선 수직처럼 헷갈리는 종류는 2단계에 남긴다 */
  function genEasyRound() {
    var bag = [
      genFold,
      genFold,
      function () { return genCompass(pick(['circum-right', 'incent'])); },
      function () { return genPiece(pick(['hyp-angle', 'hyp-side'])); },
      function () { return genStamp(pick(['rhombus', 'rect', 'diag', 'angle'])); }
    ];
    return pick(bag)();
  }

  /* level 0~2 — easy=true 이면 1단계(쉬움) 생성 풀(개념 확인 종류만) */
  function genRound(level, easy) {
    if (easy) return genEasyRound();
    var bag;
    if (level <= 0) bag = [genFold, genFold, genPiece];
    else if (level === 1) bag = [genPiece, genCompass, genFold, genStamp, genSsa];
    else bag = [genCompass, genStamp, genStamp, genPiece, genSsa];
    return pick(bag)();
  }

  global.GEOM = {
    GAME: GAME, CODES: CODES, STAGES: STAGES, STAGES_EASY: STAGES_EASY, TOTAL: TOTAL, TOTAL_EASY: TOTAL_EASY,
    stagesFor: stagesFor, levelInfo: levelInfo, totalFor: totalFor, levels: LEVELS,
    genRound: genRound
  };
})(window);
