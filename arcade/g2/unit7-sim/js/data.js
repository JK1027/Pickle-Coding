/* ==========================================================================
   arcade/g2/unit7-sim/js/data.js — 「닮음 스케일 슬라이스 · 피타고라스 직각 브리지」
   중2 수학 Ⅶ단원 · 도형의 닮음과 피타고라스 정리
   --------------------------------------------------------------------------
   설계 원본: arcade/docs/grade2-plan.md §1장(공통 기준) · §3.7(Ⅶ단원)
   · 5스테이지 18문항 — §3.7 문제표의 수치·정답·대표 오답·오개념·피드백을 그대로 쓴다.
   · 난이도: 2단계(도전)=아래 STAGES 원본 18문항 / 1단계(쉬움)=STAGES_EASY 16문항(개념 확인)
   · 스테이지 배분: ① 1~3 · ② 4~6 · ③ 7~9 · ④ 10~14 · ⑤ 15~18
   · 한 라운드 = 1개의 '스텝'. 스텝 일곱 가지:
       scale   — 슬라이더로 도형을 m배로 늘려 넓이 게이지·부피 탱크를 움직인다   (①⑤)
       verdict — 참/거짓(합동·닮음)을 고른다                                     (①)
       judge   — 닮음 조건(SSS·SAS·AA)을 판정한다                                (②)
       gauge   — 넓이비·부피비를 게이지·탱크에 맞춘다                             (③)
       bridge  — 세 변 카드로 직각 브리지를 조립한다 (a²+b²=c²)                   (④⑤)
       fill    — 평행선 비의 빈칸을 숫자 카드로 채운다                             (⑤)
       value   — 길이·둘레 값을 고른다                                           (①⑤)
   ========================================================================== */
(function (global) {
  'use strict';

  var GAME = {
    id: 'sim-bridge',
    unit: 7,
    title: '닮음 스케일 슬라이스 · 피타고라스 직각 브리지',
    subtitle: '중2 수학 7단원 · 도형의 닮음과 피타고라스 정리',
    saveKey: 'arcade.g2.7.sim-bridge.save'
  };

  /* ------------------------------------------------------------ 오개념 9종 */
  var CODES = {
    'ratio-scale': {
      label: '닮음비 적용 위치 오류',
      note: '대응하는 변에 같은 비를 써요. 2:3이면 4는 6이 돼요.',
      line: '오늘은 <b>대응하는 변끼리 같은 비</b>만 짚어 주세요.'
    },
    'perimeter-ratio': {
      label: '둘레를 넓이비로 계산',
      note: '둘레는 길이의 비 그대로예요. 3:5면 둘레도 3:5.',
      line: '오늘은 <b>둘레는 길이비 그대로</b>라는 것만 확인해 주세요.'
    },
    'congruent-vs-similar': {
      label: '합동과 닮음을 분리해서 봄',
      note: '닮음비 1:1은 곧 합동이에요.',
      line: '오늘은 <b>닮음비 1:1 = 합동</b> 한 줄만 짚어 주세요.'
    },
    'similar-condition': {
      label: '닮음 조건 판별 실패',
      note: '세 변(SSS), 두 변+끼인각(SAS), 두 각(AA)을 확인해요.',
      line: '오늘은 <b>SSS·SAS·AA 세 조건</b>을 나란히 보여 주세요.'
    },
    'area-ratio-linear': {
      label: '넓이비를 길이비로 씀',
      note: '넓이는 길이의 제곱배예요. 2:3이면 넓이는 4:9.',
      line: '오늘은 <b>넓이는 제곱배</b>라는 것만 짚어 주세요.'
    },
    'volume-ratio-square': {
      label: '부피비를 넓이비로 씀',
      note: '부피는 길이의 세제곱배예요. 1:2면 1:8.',
      line: '오늘은 <b>부피는 세제곱배</b>만 확인해 주세요.'
    },
    'pyth-add': {
      label: '두 변의 제곱의 합을 못 구함',
      note: '두 변을 각각 제곱해 더하면 9+16=25, 제곱해서 25가 되는 수는 5예요.',
      line: '오늘은 <b>a²+b²=c²</b>를 수 하나로만 확인해 주세요.'
    },
    'pyth-sub': {
      label: '빗변과 변의 관계를 뒤집음',
      note: '빗변의 제곱에서 변의 제곱을 빼요. 169−144=25 → 5.',
      line: '오늘은 <b>빗변에서 빼기</b>만 짚어 주세요.'
    },
    'converse-miss': {
      label: '직각삼각형 판별을 못 함',
      note: '가장 긴 변의 제곱과 나머지 두 변의 제곱의 합을 비교해요.',
      line: '오늘은 <b>가장 긴 변의 제곱부터</b> 확인하게 해 주세요.'
    },
    'midpoint-half': {
      label: '중점연결선을 밑변과 같게 봄',
      note: '중점을 이은 선분은 밑변의 절반이에요.',
      line: '오늘은 <b>중점연결선은 절반</b>만 짚어 주세요.'
    },
    'parallel-ratio': {
      label: '평행선 비의 대응을 못 찾음',
      note: '2가 4가 됐으니 3도 같은 배수만큼 커져요.',
      line: '오늘은 <b>같은 배수</b>를 손으로 세게 해 주세요.'
    },
    /* 운영 코드 — 오개념이 아니라 시간 초과를 따로 센다 */
    'time-out': {
      label: '시간 초과로 판단 못 함',
      note: '시간이 다 되기 전에 슬라이더나 카드를 움직여야 해요.',
      line: '오늘은 <b>손이 늦은 학생</b>에게 판단 기준을 한 줄로 알려 주세요.'
    }
  };

  /* 카드 만들기 — code 가 있으면 오답, 없으면 정답 */
  function C(v, code, label, extra) {
    var o = { v: v, label: label === undefined || label === null ? String(v) : label, ok: !code, code: code || '' };
    if (extra) { for (var k in extra) o[k] = extra[k]; }
    return o;
  }

  /* 슬라이더가 고를 수 있는 배수 — 0.5 단위 */
  var M_LIST = [0.5, 1, 1.5, 2, 2.5, 3];

  /* -------------------------------------------------------------- 스테이지 */
  var STAGES = [
    /* ================================================================ ① */
    {
      id: 's1', badge: '①', name: '닮음과 닮음비', short: '닮음비',
      concept: '닮은 도형은 <b>대응하는 변의 비</b>가 모두 같습니다. 그 비를 <b>닮음비</b>라고 해요.',
      text: '수정 계곡의 <b>스케일 작업장</b>에 도착했습니다. 작업대 옆 큰 슬라이더를 밀면 도형이 통째로 커지고, 넓이 게이지가 함께 뛰어요. 먼저 <b>같은 모양</b>을 만드는 감각부터 잡습니다.',
      tip: '슬라이더를 밀면 도형이 m배로 늘어나고 오른쪽 게이지가 m²배로 움직입니다. 손을 떼면 판정돼요. 1~6 키나 배수 칩으로도 맞출 수 있어요.',
      recap: '닮음비는 대응하는 변의 비. 2:3이면 모든 변이 1.5배, 둘레도 1.5배예요.',
      minutes: '3분',
      rounds: [
        {
          q: '△ABC ∽ △DEF, 닮음비 2:3, AB = 4일 때 DE',
          steps: [{
            type: 'scale', ask: 'AB = 4를 2:3으로 늘리면 DE는 몇일까요? 슬라이더를 맞추세요',
            m: 1.5, ratio: '2:3', from: 4, unit: 'cm', target: 6, mode: 'length',
            code: 'ratio-scale',
            note: '2:3이면 4는 6이 돼요. 같은 배수로 늘려요.',
            steps: '4 × 3/2 = 6  →  DE = 6cm'
          }]
        },
        {
          q: '닮음비 3:5, 작은 삼각형 둘레 12일 때 큰 둘레',
          steps: [{
            type: 'value', ask: '작은 삼각형 둘레가 12 — 큰 삼각형 둘레는?',
            visual: 'perimeter', ratio: '3:5', smallP: 12,
            cards: [C(20, null, '20'), C(36, 'perimeter-ratio', '36'), C(15, 'perimeter-ratio', '15')],
            code: 'perimeter-ratio',
            note: '둘레는 길이의 비 그대로예요. 12 × 5/3 = 20.',
            steps: '12 × 5/3 = 20  →  둘레 20'
          }]
        },
        {
          q: '닮음비가 1:1이면 두 도형은',
          steps: [{
            type: 'verdict', ask: '닮음비가 1:1 — 두 도형은 어떤 관계일까요?',
            visual: 'congruent',
            cards: [C('합동', null, '합동 — 크기까지 같다'), C('닮음이 아님', 'congruent-vs-similar', '닮음이 아님')],
            code: 'congruent-vs-similar',
            note: '닮음비 1:1이 곧 합동이에요.',
            steps: '닮음비 1:1  →  모든 변이 같은 길이  →  합동'
          }]
        }
      ]
    },

    /* ================================================================ ② */
    {
      id: 's2', badge: '②', name: '닮음 조건', short: '닮음 조건',
      concept: '두 삼각형은 <b>세 변의 비(SSS)</b>, <b>두 변의 비와 끼인각(SAS)</b>, <b>두 각(AA)</b> 중 하나만 같아도 닮음입니다.',
      text: '작업대 위에 삼각형 조각 두 개가 놓입니다. 조각에 찍힌 표시(변의 눈금·각의 호)를 읽고 <b>닮음인지, 어떤 조건인지</b> 판정해 브리지 도면을 고르세요.',
      tip: '같은 비의 변에는 같은 눈금, 같은 각에는 호가 그려집니다. 조건 카드를 탭하거나 1~3 키로 고르세요.',
      recap: 'SSS·SAS·AA. 끼인각이 아니면 SAS가 아니에요.',
      minutes: '4분',
      rounds: [
        {
          q: '세 변 3·4·5와 6·8·10인 두 삼각형',
          steps: [{
            type: 'judge', ask: '세 변이 3·4·5와 6·8·10 — 두 삼각형은 닮음일까요?',
            cond: 'sss', sides: [[3, 4, 5], [6, 8, 10]],
            cards: [C('닮음 — SSS', null, '닮음 — SSS (세 변의 비)'),
              C('닮음 — SAS', 'similar-condition', '닮음 — SAS (두 변+끼인각)'),
              C('닮음이 아님', 'similar-condition', '닮음이 아님')],
            code: 'similar-condition',
            note: '세 변의 비가 모두 1:2로 같아요. SSS 닮음.',
            steps: '3:6 = 4:8 = 5:10 = 1:2  →  SSS 닮음'
          }]
        },
        {
          q: '두 변의 비가 같고 끼인각이 같은 두 삼각형',
          steps: [{
            type: 'judge', ask: '두 변의 비가 같고 그 사이 각이 같아요 — 닮음일까요?',
            cond: 'sas', sides: [[3, 4], [6, 8]], angle: 50,
            cards: [C('닮음 — SAS', null, '닮음 — SAS (두 변+끼인각)'),
              C('닮음 — SSS', 'similar-condition', '닮음 — SSS (세 변의 비)'),
              C('닮음이 아님', 'similar-condition', '닮음이 아님')],
            code: 'similar-condition',
            note: '두 변과 끼인각이면 충분해요. SAS 닮음.',
            steps: '3:6 = 4:8, 끼인각 50° 같음  →  SAS 닮음'
          }]
        },
        {
          q: '두 각이 같은 두 삼각형',
          steps: [{
            type: 'judge', ask: '두 각이 50°·60°로 같아요 — 닮음일까요?',
            cond: 'aa', angles: [50, 60],
            cards: [C('닮음 — AA', null, '닮음 — AA (두 각)'),
              C('닮음 — SAS', 'similar-condition', '닮음 — SAS (두 변+끼인각)'),
              C('닮음이 아님', 'similar-condition', '닮음이 아님')],
            code: 'similar-condition',
            note: '각 두 개가 같으면 나머지 각도 정해져요. AA 닮음.',
            steps: '50°·60°가 같음  →  나머지 70°도 같음  →  AA 닮음'
          }]
        }
      ]
    },

    /* ================================================================ ③ */
    {
      id: 's3', badge: '③', name: '넓이비·부피비', short: '넓이·부피',
      concept: '닮음비 <b>m:n</b>이면 넓이비는 <b>m²:n²</b>, 부피비는 <b>m³:n³</b>입니다.',
      text: '작업장의 <b>넓이 게이지</b>와 <b>부피 탱크</b>가 시험대에 올라갑니다. 같은 모양 크리스털 두 개의 비를 보고, 게이지가 몇 배에서 멈춰야 하는지 맞히세요.',
      tip: '게이지에 마우스를 올리면 왜 제곱·세제곱이 되는지 눈금이 보입니다. 1~3 키로 비 카드를 고르세요.',
      recap: '길이 m배 → 넓이 m²배 → 부피 m³배.',
      minutes: '4분',
      rounds: [
        {
          q: '닮음비 2:3일 때 넓이비',
          steps: [{
            type: 'gauge', ask: '닮음비 2:3 — 넓이 게이지는 몇 대 몇에서 멈출까요?',
            mode: 'area', ratio: '2:3', m: 1.5,
            cards: [C('4 : 9', null, '4 : 9'), C('2 : 3', 'area-ratio-linear', '2 : 3'), C('4 : 6', 'area-ratio-linear', '4 : 6')],
            code: 'area-ratio-linear',
            note: '넓이는 길이의 제곱배예요. 2²:3² = 4:9.',
            steps: '2² : 3² = 4 : 9  →  넓이는 2.25배'
          }]
        },
        {
          q: '닮음비 1:2일 때 부피비',
          steps: [{
            type: 'gauge', ask: '닮음비 1:2 — 부피 탱크는 몇 대 몇까지 찰까요?',
            mode: 'volume', ratio: '1:2', m: 2,
            cards: [C('1 : 8', null, '1 : 8'), C('1 : 4', 'volume-ratio-square', '1 : 4'), C('1 : 2', 'volume-ratio-square', '1 : 2')],
            code: 'volume-ratio-square',
            note: '부피는 길이의 세제곱배예요. 1³:2³ = 1:8.',
            steps: '1³ : 2³ = 1 : 8  →  부피는 8배'
          }]
        },
        {
          q: '넓이비 25:36일 때 닮음비',
          steps: [{
            type: 'gauge', ask: '넓이비가 25:36 — 닮음비(길이비)는 몇 대 몇일까요?',
            mode: 'area-rev', ratio: '25:36', m: 1.2,
            cards: [C('5 : 6', null, '5 : 6'), C('25 : 36', 'area-ratio-linear', '25 : 36'), C('6 : 5', 'area-ratio-linear', '6 : 5')],
            code: 'area-ratio-linear',
            note: '넓이비 25:36 — 5²=25, 6²=36이니 닮음비는 5 : 6이에요.',
            steps: '25 = 5², 36 = 6²  →  닮음비 5 : 6'
          }]
        }
      ]
    },

    /* ================================================================ ④ */
    {
      id: 's4', badge: '④', name: '피타고라스', short: '직각 브리지',
      concept: '직각삼각형에서 <b>a² + b² = c²</b>(c는 빗변)입니다. 세 변 카드를 맞춰 다리를 곧게 세우세요.',
      text: '계곡을 잇는 <b>직각 브리지</b> 공사가 시작됩니다. 세 변 카드(3·4·5, 5·12·13, 6·8·10)로 다리 조각을 조립해, 빗변 자리에 가장 긴 변을 넣고 다리를 <b>일직선으로</b> 세우세요. 틀리면 다리가 가운데서 꺾입니다.',
      tip: '빈 자리에 들어갈 변 카드를 탭하세요. 가장 긴 변이 빗변이에요. 1~3 키로도 고를 수 있어요.',
      recap: 'a²+b²=c². 빗변은 가장 긴 변, 빗변이 아닌 변을 구할 땐 빼기.',
      minutes: '5분',
      rounds: [
        {
          q: '두 변 3, 4인 직각삼각형의 빗변',
          steps: [{
            type: 'bridge', ask: '다리 조각 3과 4 — 빗변 자리에 들어갈 변은?',
            sides: [3, 4, null],
            cards: [C(5, null, '5'), C(7, 'pyth-add', '7'), C(6, 'pyth-add', '6')],
            code: 'pyth-add',
            note: '9+16=25, 제곱해서 25인 수는 5예요.',
            steps: '3² + 4² = 9 + 16 = 25  →  빗변 5'
          }]
        },
        {
          q: '두 변 6, 8의 빗변',
          steps: [{
            type: 'bridge', ask: '다리 조각 6과 8 — 빗변 자리에 들어갈 변은?',
            sides: [6, 8, null],
            cards: [C(10, null, '10'), C(14, 'pyth-add', '14'), C(12, 'pyth-add', '12')],
            code: 'pyth-add',
            note: '36+64=100. 빗변은 10.',
            steps: '6² + 8² = 36 + 64 = 100  →  빗변 10'
          }]
        },
        {
          q: '두 변 5, 12의 빗변',
          steps: [{
            type: 'bridge', ask: '다리 조각 5와 12 — 빗변 자리에 들어갈 변은?',
            sides: [5, 12, null],
            cards: [C(13, null, '13'), C(17, 'pyth-add', '17'), C(15, 'pyth-add', '15')],
            code: 'pyth-add',
            note: '25+144=169. 빗변은 13.',
            steps: '5² + 12² = 25 + 144 = 169  →  빗변 13'
          }]
        },
        {
          q: '빗변 13, 한 변 12일 때 다른 변',
          steps: [{
            type: 'bridge', ask: '빗변이 13, 한 변이 12 — 남은 다리 조각은?',
            sides: [12, null, 13],
            cards: [C(5, null, '5'), C(1, 'pyth-sub', '1'), C(7, 'pyth-sub', '7')],
            code: 'pyth-sub',
            note: '169−144=25, 제곱해서 25가 되는 수는 5예요.',
            steps: '13² − 12² = 169 − 144 = 25  →  다른 변 5'
          }]
        },
        {
          q: '세 변 4, 5, 6인 삼각형은 직각삼각형인가',
          steps: [{
            type: 'bridge', ask: '세 변 4·5·6 — 빗변 자리에 놓을 변을 고르세요', classify: true,
            sides: [4, 5, 6],
            cards: [C(6, null, '6'), C(5, 'converse-miss', '5'), C(4, 'converse-miss', '4')],
            code: 'converse-miss',
            note: '4²+5²=41, 6²=36 — 41≠36이니 직각삼각형이 아니에요.',
            steps: '가장 긴 변 6²=36  vs  4²+5²=41  →  36 ≠ 41  →  직각삼각형 아님'
          }]
        }
      ]
    },

    /* ================================================================ ⑤ */
    {
      id: 's5', badge: '⑤', name: '보스 · 비와 직각 판별', short: '보스',
      boss: true,
      concept: '중점연결선은 밑변의 <b>절반</b>, 평행선 사이의 비는 <b>같은 배수</b>, 닮은 도형의 넓이는 <b>제곱배</b>입니다.',
      text: '계곡 끝, 수정 골렘이 브리지를 막고 있습니다. 지금까지 익힌 비와 직각 판별을 <b>네 번 연속</b>으로 통과하면 다리가 완성됩니다. 실수할 때마다 골렘의 균열이 한 칸씩 메워져요.',
      tip: '한 문제에 판단은 하나입니다. 슬라이더·카드·조립 중 그 문제에 맞는 조작 하나만 하면 돼요.',
      recap: '중점연결선 = 절반, 평행선 비 = 같은 배수, 넓이 = 제곱배, 직각 = a²+b²=c².',
      minutes: '5분',
      rounds: [
        {
          q: '중점을 이은 선분의 길이 (BC = 10)',
          steps: [{
            type: 'value', ask: 'BC = 10, 두 변의 중점을 이었어요 — 선분의 길이는?',
            visual: 'midline', base: 10,
            cards: [C(5, null, '5'), C(10, 'midpoint-half', '10'), C(20, 'midpoint-half', '20')],
            code: 'midpoint-half',
            note: '중점연결선은 밑변의 절반이에요.',
            steps: '10 ÷ 2 = 5  →  중점연결선 5'
          }]
        },
        {
          q: '평행선에서 2:3 = 4:x일 때 x',
          steps: [{
            type: 'fill', ask: '평행선 사이의 비 2:3 = 4:x — 빈칸에 들어갈 수는?',
            ratio: '2:3', known: [2, 3, 4], answer: 6,
            cards: [C(6, null, '6'), C(8, 'parallel-ratio', '8'), C(2, 'parallel-ratio', '2')],
            code: 'parallel-ratio',
            note: '2가 4가 됐으니 3도 두 배, 6이에요.',
            steps: '2 → 4 (×2)  →  3 → 6 (×2)  →  x = 6'
          }]
        },
        {
          q: '닮음비 2:3, 작은 도형의 넓이 8일 때 큰 도형의 넓이',
          steps: [{
            type: 'scale', ask: '작은 도형 넓이 8 — 2:3으로 늘리면 큰 도형의 넓이는?',
            m: 1.5, ratio: '2:3', smallArea: 8, mode: 'area', target: 18,
            code: 'area-ratio-linear',
            note: '넓이는 4:9. 8은 4의 2배이니 18.',
            steps: '넓이비 4:9  →  8 × 9/4 = 18'
          }]
        },
        {
          q: '사다리 6m·8m로 벽에 기댈 때 사다리 길이',
          steps: [{
            type: 'bridge', ask: '벽 6m, 바닥 8m — 사다리 길이를 맞추세요',
            sides: [6, 8, null], unit: 'm',
            cards: [C(10, null, '10m'), C(14, 'pyth-add', '14m'), C(12, 'pyth-add', '12m')],
            code: 'pyth-add',
            note: '6²+8²=100, 사다리는 빗변이에요.',
            steps: '6² + 8² = 36 + 64 = 100  →  사다리 10m'
          }]
        }
      ]
    }
  ];

  var TOTAL = 0;
  STAGES.forEach(function (st) { TOTAL += st.rounds.length; });

  /* ==================================================== 1단계(쉬움) · 2단계(도전)
     2단계(도전)는 위 STAGES 원본 그대로 — 18문항 · 원래 제한 시간 · 보스 4문항.
     1단계(쉬움)는 P2님 기준("어려운 문제 보다는 쉽게 개념 확인하는 정도의 문제")대로
       · 닮음비 기본(1:2, 2:3 등 정수비)만으로 스케일·둘레·넓이비·부피비 확인
       · 삼각형 닮음 조건(SSS·SAS·AA) 개념 확인
       · 피타고라스 수 기본(3-4-5, 5-12-13, 6-8-10)과 빗변에서 빼기(10²−8²)
     만 16문항으로 묶는다. 복잡한 비례식 연쇄·평행선 비 복합(2:3=4:x)·
     넓이비에서 닮음비 되돌리기(25:36 → 5:6)·직각삼각형 판별(4·5·6)은 2단계에 남긴다.
     보스는 4문항 → 3문항(골렘 균열 3칸). */
  var LEVELS = [
    { id: 1, name: '1단계', tag: '쉬움', note: '개념 확인 16문항 · 제한 시간 1.5배 · 판재 한 칸 더 · 보스 3문항' },
    { id: 2, name: '2단계', tag: '도전', note: '기존 18문항 · 원래 제한 시간 · 판재 4칸 · 보스 4문항' }
  ];

  var EASY = [
    /* ============================================================ ① 쉬움 */
    {
      minutes: '2분',
      tip: '슬라이더를 밀면 도형이 m배로 늘어나요. 닮음비 1:2는 2배! 손을 떼면 판정돼요. 1~6 키나 배수 칩으로도 맞출 수 있어요.',
      rounds: [
        {
          q: '△ABC ∽ △DEF, 닮음비 1:2, AB = 4일 때 DE',
          steps: [{
            type: 'scale', ask: 'AB = 4를 1:2로 늘리면 DE는 몇일까요? 슬라이더를 맞추세요',
            m: 2, ratio: '1:2', from: 4, unit: 'cm', target: 8, mode: 'length',
            code: 'ratio-scale',
            note: '1:2면 2배예요. 4를 2배 하면 8이 돼요.',
            steps: '4 × 2 = 8  →  DE = 8cm'
          }]
        },
        {
          q: '닮음비 1:2, 작은 삼각형 둘레 6일 때 큰 둘레',
          steps: [{
            type: 'value', ask: '작은 삼각형 둘레가 6 — 큰 삼각형 둘레는?',
            visual: 'perimeter', ratio: '1:2', smallP: 6,
            cards: [C(12, null, '12'), C(24, 'perimeter-ratio', '24'), C(36, 'perimeter-ratio', '36')],
            code: 'perimeter-ratio',
            note: '둘레는 길이의 비 그대로예요. 6 × 2 = 12.',
            steps: '6 × 2 = 12  →  둘레 12'
          }]
        },
        {
          q: '닮음비가 1:1이면 두 도형은',
          steps: [{
            type: 'verdict', ask: '닮음비가 1:1 — 두 도형은 어떤 관계일까요?',
            visual: 'congruent',
            cards: [C('합동', null, '합동 — 크기까지 같다'), C('닮음이 아님', 'congruent-vs-similar', '닮음이 아님')],
            code: 'congruent-vs-similar',
            note: '닮음비 1:1이 곧 합동이에요.',
            steps: '닮음비 1:1  →  모든 변이 같은 길이  →  합동'
          }]
        }
      ]
    },
    /* ============================================================ ② 쉬움 */
    {
      minutes: '3분',
      tip: '같은 비의 변에는 같은 눈금, 같은 각에는 호가 그려집니다. 조건 카드를 탭하거나 1~3 키로 고르세요.',
      rounds: [
        {
          q: '세 변 3·4·5와 6·8·10인 두 삼각형',
          steps: [{
            type: 'judge', ask: '세 변이 3·4·5와 6·8·10 — 두 삼각형은 닮음일까요?',
            cond: 'sss', sides: [[3, 4, 5], [6, 8, 10]],
            cards: [C('닮음 — SSS', null, '닮음 — SSS (세 변의 비)'),
              C('닮음 — SAS', 'similar-condition', '닮음 — SAS (두 변+끼인각)'),
              C('닮음이 아님', 'similar-condition', '닮음이 아님')],
            code: 'similar-condition',
            note: '세 변의 비가 모두 1:2로 같아요. SSS 닮음.',
            steps: '3:6 = 4:8 = 5:10 = 1:2  →  SSS 닮음'
          }]
        },
        {
          q: '두 변의 비가 같고 끼인각이 같은 두 삼각형',
          steps: [{
            type: 'judge', ask: '두 변의 비가 같고 그 사이 각이 같아요 — 닮음일까요?',
            cond: 'sas', sides: [[3, 4], [6, 8]], angle: 50,
            cards: [C('닮음 — SAS', null, '닮음 — SAS (두 변+끼인각)'),
              C('닮음 — SSS', 'similar-condition', '닮음 — SSS (세 변의 비)'),
              C('닮음이 아님', 'similar-condition', '닮음이 아님')],
            code: 'similar-condition',
            note: '두 변과 끼인각이면 충분해요. SAS 닮음.',
            steps: '3:6 = 4:8, 끼인각 50° 같음  →  SAS 닮음'
          }]
        },
        {
          q: '두 각이 같은 두 삼각형',
          steps: [{
            type: 'judge', ask: '두 각이 50°·60°로 같아요 — 닮음일까요?',
            cond: 'aa', angles: [50, 60],
            cards: [C('닮음 — AA', null, '닮음 — AA (두 각)'),
              C('닮음 — SAS', 'similar-condition', '닮음 — SAS (두 변+끼인각)'),
              C('닮음이 아님', 'similar-condition', '닮음이 아님')],
            code: 'similar-condition',
            note: '각 두 개가 같으면 나머지 각도 정해져요. AA 닮음.',
            steps: '50°·60°가 같음  →  나머지 70°도 같음  →  AA 닮음'
          }]
        }
      ]
    },
    /* ============================================================ ③ 쉬움 */
    {
      minutes: '3분',
      tip: '닮음비 1:2 → 넓이는 1:4, 부피는 1:8. 길이비를 제곱·세제곱하는 것만 기억하세요. 1~3 키로 비 카드를 고르세요.',
      rounds: [
        {
          q: '닮음비 1:2일 때 넓이비',
          steps: [{
            type: 'gauge', ask: '닮음비 1:2 — 넓이 게이지는 몇 대 몇에서 멈출까요?',
            mode: 'area', ratio: '1:2', m: 2,
            cards: [C('1 : 4', null, '1 : 4'), C('1 : 2', 'area-ratio-linear', '1 : 2'), C('2 : 4', 'area-ratio-linear', '2 : 4')],
            code: 'area-ratio-linear',
            note: '넓이는 길이의 제곱배예요. 1²:2² = 1:4.',
            steps: '1² : 2² = 1 : 4  →  넓이는 4배'
          }]
        },
        {
          q: '닮음비 1:2일 때 부피비',
          steps: [{
            type: 'gauge', ask: '닮음비 1:2 — 부피 탱크는 몇 대 몇까지 찰까요?',
            mode: 'volume', ratio: '1:2', m: 2,
            cards: [C('1 : 8', null, '1 : 8'), C('1 : 4', 'volume-ratio-square', '1 : 4'), C('1 : 2', 'volume-ratio-square', '1 : 2')],
            code: 'volume-ratio-square',
            note: '부피는 길이의 세제곱배예요. 1³:2³ = 1:8.',
            steps: '1³ : 2³ = 1 : 8  →  부피는 8배'
          }]
        },
        {
          q: '닮음비 2:3일 때 넓이비',
          steps: [{
            type: 'gauge', ask: '닮음비 2:3 — 넓이 게이지는 몇 대 몇에서 멈출까요?',
            mode: 'area', ratio: '2:3', m: 1.5,
            cards: [C('4 : 9', null, '4 : 9'), C('2 : 3', 'area-ratio-linear', '2 : 3'), C('4 : 6', 'area-ratio-linear', '4 : 6')],
            code: 'area-ratio-linear',
            note: '넓이는 길이의 제곱배예요. 2²:3² = 4:9.',
            steps: '2² : 3² = 4 : 9  →  넓이는 2.25배'
          }]
        }
      ]
    },
    /* ============================================================ ④ 쉬움 */
    {
      minutes: '4분',
      tip: '빈 자리에 들어갈 변 카드를 탭하세요. 가장 긴 변이 빗변이에요. 1~3 키로도 고를 수 있어요.',
      rounds: [
        {
          q: '두 변 3, 4인 직각삼각형의 빗변',
          steps: [{
            type: 'bridge', ask: '다리 조각 3과 4 — 빗변 자리에 들어갈 변은?',
            sides: [3, 4, null],
            cards: [C(5, null, '5'), C(7, 'pyth-add', '7'), C(6, 'pyth-add', '6')],
            code: 'pyth-add',
            note: '9+16=25, 제곱해서 25인 수는 5예요.',
            steps: '3² + 4² = 9 + 16 = 25  →  빗변 5'
          }]
        },
        {
          q: '두 변 6, 8의 빗변',
          steps: [{
            type: 'bridge', ask: '다리 조각 6과 8 — 빗변 자리에 들어갈 변은?',
            sides: [6, 8, null],
            cards: [C(10, null, '10'), C(14, 'pyth-add', '14'), C(12, 'pyth-add', '12')],
            code: 'pyth-add',
            note: '36+64=100. 빗변은 10.',
            steps: '6² + 8² = 36 + 64 = 100  →  빗변 10'
          }]
        },
        {
          q: '두 변 5, 12의 빗변',
          steps: [{
            type: 'bridge', ask: '다리 조각 5와 12 — 빗변 자리에 들어갈 변은?',
            sides: [5, 12, null],
            cards: [C(13, null, '13'), C(17, 'pyth-add', '17'), C(15, 'pyth-add', '15')],
            code: 'pyth-add',
            note: '25+144=169. 빗변은 13.',
            steps: '5² + 12² = 25 + 144 = 169  →  빗변 13'
          }]
        },
        {
          q: '빗변 10, 한 변 8일 때 다른 변',
          steps: [{
            type: 'bridge', ask: '빗변이 10, 한 변이 8 — 남은 다리 조각은?',
            sides: [8, null, 10],
            cards: [C(6, null, '6'), C(2, 'pyth-sub', '2'), C(36, 'pyth-sub', '36')],
            code: 'pyth-sub',
            note: '100−64=36, 제곱해서 36인 수는 6이에요.',
            steps: '10² − 8² = 100 − 64 = 36  →  다른 변 6'
          }]
        }
      ]
    },
    /* ============================================================ ⑤ 쉬움 */
    {
      minutes: '4분',
      concept: '중점연결선은 밑변의 <b>절반</b>, 평행선 사이의 비는 <b>같은 배수</b>, 직각삼각형은 <b>a² + b² = c²</b>입니다.',
      text: '계곡 끝, 수정 골렘이 브리지를 막고 있습니다. 지금까지 익힌 비와 직각 판별을 <b>세 번</b> 통과하면 다리가 완성됩니다. 실수할 때마다 골렘의 균열이 한 칸씩 메워져요.',
      tip: '한 문제에 판단은 하나입니다. 슬라이더·카드·조립 중 그 문제에 맞는 조작 하나만 하면 돼요.',
      recap: '중점연결선 = 절반, 평행선 비 = 같은 배수, 직각 = a²+b²=c².',
      rounds: [
        {
          q: '중점을 이은 선분의 길이 (BC = 8)',
          steps: [{
            type: 'value', ask: 'BC = 8, 두 변의 중점을 이었어요 — 선분의 길이는?',
            visual: 'midline', base: 8,
            cards: [C(4, null, '4'), C(8, 'midpoint-half', '8'), C(16, 'midpoint-half', '16')],
            code: 'midpoint-half',
            note: '중점연결선은 밑변의 절반이에요. 8 ÷ 2 = 4.',
            steps: '8 ÷ 2 = 4  →  중점연결선 4'
          }]
        },
        {
          q: '평행선에서 1:2 = 3:x일 때 x',
          steps: [{
            type: 'fill', ask: '평행선 사이의 비 1:2 = 3:x — 빈칸에 들어갈 수는?',
            ratio: '1:2', known: [1, 2, 3], answer: 6,
            cards: [C(6, null, '6'), C(4, 'parallel-ratio', '4'), C(9, 'parallel-ratio', '9')],
            code: 'parallel-ratio',
            note: '1이 3이 됐으니 2도 3배, 6이에요.',
            steps: '1 → 3 (×3)  →  2 → 6 (×3)  →  x = 6'
          }]
        },
        {
          q: '사다리 6m·8m로 벽에 기댈 때 사다리 길이',
          steps: [{
            type: 'bridge', ask: '벽 6m, 바닥 8m — 사다리 길이를 맞추세요',
            sides: [6, 8, null], unit: 'm',
            cards: [C(10, null, '10m'), C(14, 'pyth-add', '14m'), C(12, 'pyth-add', '12m')],
            code: 'pyth-add',
            note: '6²+8²=100, 사다리는 빗변이에요.',
            steps: '6² + 8² = 36 + 64 = 100  →  사다리 10m'
          }]
        }
      ]
    }
  ];

  function makeEasy(st, i) {
    var e = EASY[i];
    var out = {};
    Object.keys(st).forEach(function (k) { out[k] = st[k]; });
    if (e) {
      ['rounds', 'minutes', 'tip', 'text', 'concept', 'recap'].forEach(function (k) {
        if (e[k] !== undefined) out[k] = e[k];
      });
    }
    out.easyOf = i;
    return out;
  }

  var STAGES_EASY = STAGES.map(makeEasy);
  function stagesFor(lv) { return lv === 1 ? STAGES_EASY : STAGES; }
  function levelInfo(lv) { return LEVELS[lv === 1 ? 0 : 1]; }

  var TOTAL_EASY = 0;
  STAGES_EASY.forEach(function (st) { TOTAL_EASY += st.rounds.length; });

  /* ==================================================== 무한·타임어택 생성 */
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  /* 숫자를 한국어로 읽었을 때 받침이 있는지 — 1(일)·3(삼)·6(육)·7(칠)·8(팔)과
     10, 20처럼 끝자리가 0인 수(십·이십)는 받침 있음, 2(이)·4(사)·5(오)·9(구)는 없음.
     "4은"·"2이에요"·"1:3로" 같은 조사 오류를 만들지 않기 위해 조사를 받침에 맞춘다. */
  function hasB(n) {
    n = Math.abs(Math.round(n));
    var d = n % 10;
    if (n !== 0 && d === 0) return true;
    return [0, 1, 3, 6, 7, 8].indexOf(d) >= 0;
  }
  function jn(n, withB, withoutB) { return String(n) + (hasB(n) ? withB : withoutB); }
  function ratioJ(a, b, withB, withoutB) { return a + ':' + b + (hasB(b) ? withB : withoutB); }

  /* ① 닮음비 — 슬라이더 배수 m 이 0.5 단위가 되는 쌍만 쓴다(2:4·3:3 처럼 약분 안 된 비는 쓰지 않는다) */
  function genScale() {
    var pairs = [[1, 2], [2, 3], [1, 3]];
    var pr = pick(pairs), a = pr[0], b = pr[1];
    var m = Math.round((b / a) * 2) / 2;
    if (m < 0.5 || m > 3) m = 2;
    var from = pick([2, 3, 4, 5, 6, 8]);
    var target = Math.round(from * m * 100) / 100;
    if (target !== Math.floor(target)) { from = 4; m = 1.5; target = 6; }
    return {
      q: '닮음비 ' + a + ':' + b + ', 한 변이 ' + from + '일 때 대응하는 변',
      steps: [{
        type: 'scale', ask: '한 변 ' + from + ' — 대응하는 변을 ' + ratioJ(a, b, '으로', '로') + ' 늘리세요',
        m: m, ratio: a + ':' + b, from: from, unit: '', target: target, mode: 'length',
        code: 'ratio-scale',
        note: ratioJ(a, b, '이면', '면') + ' ' + jn(from, '은', '는') + ' ' + jn(target, '이', '가') + ' 돼요. 같은 배수로 늘려요.',
        steps: from + ' × ' + b + '/' + a + ' = ' + target
      }]
    };
  }

  /* ② 닮음 조건 */
  function genJudge() {
    var kind = pick(['sss', 'sas', 'aa']);
    var triple = pick([[3, 4, 5, 2], [6, 8, 10, 2], [5, 12, 13, 2], [3, 4, 5, 3], [4, 5, 6, 2]]);
    var s1 = [triple[0], triple[1], triple[2]], k = triple[3];
    var s2 = [s1[0] * k, s1[1] * k, s1[2] * k];
    if (kind === 'sss') {
      return {
        q: '세 변 ' + s1.join('·') + jn(s1[2], '과', '와') + ' ' + s2.join('·') + '인 두 삼각형',
        steps: [{
          type: 'judge', ask: '세 변이 ' + s1.join('·') + jn(s1[2], '과', '와') + ' ' + s2.join('·') + ' — 닮음일까요?',
          cond: 'sss', sides: [s1, s2],
          cards: [C('닮음 — SSS', null, '닮음 — SSS (세 변의 비)'),
            C('닮음 — SAS', 'similar-condition', '닮음 — SAS (두 변+끼인각)'),
            C('닮음이 아님', 'similar-condition', '닮음이 아님')],
          code: 'similar-condition',
          note: '세 변의 비가 모두 1:' + k + (hasB(k) ? '으로' : '로') + ' 같아요. SSS 닮음.',
          steps: s1.join(':') + ' = ' + s2.join(':') + '  →  SSS 닮음'
        }]
      };
    }
    if (kind === 'sas') {
      var ang = pick([40, 50, 60, 70]);
      return {
        q: '두 변의 비가 같고 끼인각이 ' + ang + '°인 두 삼각형',
        steps: [{
          type: 'judge', ask: '두 변의 비가 같고 끼인각이 ' + ang + '° — 닮음일까요?',
          cond: 'sas', sides: [s1.slice(0, 2), s2.slice(0, 2)], angle: ang,
          cards: [C('닮음 — SAS', null, '닮음 — SAS (두 변+끼인각)'),
            C('닮음 — SSS', 'similar-condition', '닮음 — SSS (세 변의 비)'),
            C('닮음이 아님', 'similar-condition', '닮음이 아님')],
          code: 'similar-condition',
          note: '두 변과 끼인각이면 충분해요. SAS 닮음.',
          steps: s1[0] + ':' + s2[0] + ' = ' + s1[1] + ':' + s2[1] + ', 끼인각 ' + ang + '°  →  SAS'
        }]
      };
    }
    var a1 = pick([40, 50, 60]);
    var a2 = pick([50, 60, 70].filter(function (v) { return v !== a1; }));
    return {
      q: '두 각이 ' + a1 + '°·' + a2 + '°로 같은 두 삼각형',
      steps: [{
        type: 'judge', ask: '두 각이 ' + a1 + '°·' + a2 + '°로 같아요 — 닮음일까요?',
        cond: 'aa', angles: [a1, a2],
        cards: [C('닮음 — AA', null, '닮음 — AA (두 각)'),
          C('닮음 — SAS', 'similar-condition', '닮음 — SAS (두 변+끼인각)'),
          C('닮음이 아님', 'similar-condition', '닮음이 아님')],
        code: 'similar-condition',
        note: '각 두 개가 같으면 나머지 각도 정해져요. AA 닮음.',
        steps: a1 + '°·' + a2 + '° 같음  →  나머지 ' + (180 - a1 - a2) + '°도 같음  →  AA'
      }]
    };
  }

  /* ③ 넓이비·부피비 */
  function genGauge() {
    var pr = pick([[1, 2], [2, 3], [1, 3], [3, 4]]);
    var a = pr[0], b = pr[1];
    var m = Math.round((b / a) * 100) / 100;
    if (Math.random() < 0.6) {
      return {
        q: '닮음비 ' + a + ':' + b + '일 때 넓이비',
        steps: [{
          type: 'gauge', ask: '닮음비 ' + a + ':' + b + ' — 넓이 게이지는 몇 대 몇에서 멈출까요?',
          mode: 'area', ratio: a + ':' + b, m: m,
          cards: [C(a * a + ' : ' + b * b, null, a * a + ' : ' + b * b),
            C(a + ' : ' + b, 'area-ratio-linear', a + ' : ' + b),
            C(a * 2 + ' : ' + b * 2, 'area-ratio-linear', a * 2 + ' : ' + b * 2)],
          code: 'area-ratio-linear',
          note: '넓이는 길이의 제곱배예요. ' + a + '²:' + b + '² = ' + (a * a) + ':' + (b * b) + '.',
          steps: a + '² : ' + b + '² = ' + (a * a) + ' : ' + (b * b)
        }]
      };
    }
    return {
      q: '닮음비 ' + a + ':' + b + '일 때 부피비',
      steps: [{
        type: 'gauge', ask: '닮음비 ' + a + ':' + b + ' — 부피 탱크는 몇 대 몇까지 찰까요?',
        mode: 'volume', ratio: a + ':' + b, m: m,
        cards: [C(a * a * a + ' : ' + b * b * b, null, a * a * a + ' : ' + b * b * b),
          C(a * a + ' : ' + b * b, 'volume-ratio-square', a * a + ' : ' + b * b),
          C(a + ' : ' + b, 'volume-ratio-square', a + ' : ' + b)],
        code: 'volume-ratio-square',
        note: '부피는 길이의 세제곱배예요. ' + a + '³:' + b + '³ = ' + (a * a * a) + ':' + (b * b * b) + '.',
        steps: a + '³ : ' + b + '³ = ' + (a * a * a) + ' : ' + (b * b * b)
      }]
    };
  }

  /* ④ 피타고라스 브리지 */
  var TRIPLES = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [7, 24, 25]];
  /* 오답 카드 고르기 — 문제에 이미 보이는 변(a·b·c)과 같은 수는 오답으로도 쓰지 않는다
     (예: 3·4 빗변 문제의 오답이 3이나 4면 문제를 읽은 학생이 헷갈린다) */
  function wrongPick(cands, avoid) {
    for (var i = 0; i < cands.length; i++) {
      if (cands[i] > 0 && avoid.indexOf(cands[i]) < 0) return cands[i];
    }
    return cands[cands.length - 1];
  }
  function genBridge() {
    var tr = pick(TRIPLES);
    var a = tr[0], b = tr[1], c = tr[2];
    if (Math.random() < 0.7) {
      var wrong1 = wrongPick([c + 2, c + 1, c + 3, c + 4], [a, b, c]);
      var wrong2 = wrongPick([c - 2, c - 1, c - 3, c - 4], [a, b, c, wrong1]);
      return {
        q: '두 변 ' + a + ', ' + b + '인 직각삼각형의 빗변',
        steps: [{
          type: 'bridge', ask: '다리 조각 ' + jn(a, '과', '와') + ' ' + b + ' — 빗변 자리에 들어갈 변은?',
          sides: [a, b, null],
          cards: [C(c, null, String(c)), C(wrong1, 'pyth-add', String(wrong1)), C(wrong2, 'pyth-add', String(wrong2))],
          code: 'pyth-add',
          note: a + '²+' + b + '²=' + (a * a + b * b) + ', 제곱해서 ' + (a * a + b * b) + '인 수는 ' + jn(c, '이에요', '예요') + '.',
          steps: a + '² + ' + b + '² = ' + (a * a) + ' + ' + (b * b) + ' = ' + (a * a + b * b) + '  →  빗변 ' + c
        }]
      };
    }
    var wx1 = wrongPick([b + 2, b + 1, b + 3, b + 4], [a, b, c]);
    var wx2 = wrongPick([b - 3, b - 2, b - 1, b + 5], [a, b, c, wx1]);
    return {
      q: '빗변 ' + c + ', 한 변 ' + a + '일 때 다른 변',
      steps: [{
        type: 'bridge', ask: '빗변이 ' + c + ', 한 변이 ' + a + ' — 남은 다리 조각은?',
        sides: [a, null, c],
        cards: [C(b, null, String(b)), C(wx1, 'pyth-sub', String(wx1)), C(wx2, 'pyth-sub', String(wx2))],
        code: 'pyth-sub',
        note: c + '²−' + a + '²=' + (c * c - a * a) + ', 제곱해서 ' + jn(c * c - a * a, '이', '가') + ' 되는 수는 ' + jn(b, '이에요', '예요') + '.',
        steps: c + '² − ' + a + '² = ' + (c * c) + ' − ' + (a * a) + ' = ' + (c * c - a * a) + '  →  ' + b
      }]
    };
  }

  /* ⑤ 비·직각 판별 */
  function genRatio() {
    var kind = pick(['midline', 'parallel', 'scale-area']);
    if (kind === 'midline') {
      var base = pick([6, 8, 10, 12, 14]);
      return {
        q: '중점을 이은 선분의 길이 (BC = ' + base + ')',
        steps: [{
          type: 'value', ask: 'BC = ' + base + ', 두 변의 중점을 이었어요 — 선분의 길이는?',
          visual: 'midline', base: base,
          cards: [C(base / 2, null, String(base / 2)), C(base, 'midpoint-half', String(base)), C(base * 2, 'midpoint-half', String(base * 2))],
          code: 'midpoint-half',
          note: '중점연결선은 밑변의 절반이에요.',
          steps: base + ' ÷ 2 = ' + (base / 2)
        }]
      };
    }
    if (kind === 'parallel') {
      var k = pick([2, 3]);
      /* 약분 안 된 3:3, 답이 문제에 이미 보이는 4:2=8:x 같은 조합을 쓰지 않는다 */
      var XY = pick([[2, 3], [3, 2], [3, 4], [4, 3], [3, 5], [5, 3], [2, 5], [5, 2], [4, 5], [5, 4]]);
      var x = XY[0], y = XY[1];
      var w1 = y * k + 2;
      if (w1 === x || w1 === y || w1 === x * k) w1 = y * k + 3;
      if (w1 === x || w1 === y || w1 === x * k) w1 = y * k + 1;
      return {
        q: '평행선에서 ' + x + ':' + y + ' = ' + (x * k) + ':x일 때 x',
        steps: [{
          type: 'fill', ask: '평행선 사이의 비 ' + x + ':' + y + ' = ' + (x * k) + ':x — 빈칸에 들어갈 수는?',
          ratio: x + ':' + y, known: [x, y, x * k], answer: y * k,
          cards: [C(y * k, null, String(y * k)), C(w1, 'parallel-ratio', String(w1)), C(y, 'parallel-ratio', String(y))],
          code: 'parallel-ratio',
          note: jn(x, '이', '가') + ' ' + jn(x * k, '이', '가') + ' 됐으니 ' + y + '도 ' + k + '배, ' + jn(y * k, '이에요', '예요') + '.',
          steps: x + ' → ' + (x * k) + ' (×' + k + ')  →  ' + y + ' → ' + (y * k)
        }]
      };
    }
    var pr = pick([[1, 2], [2, 3], [1, 3]]);
    var a = pr[0], b = pr[1], small = pick([2, 4, 6, 8, 12]);
    var big = small * b * b / (a * a);
    if (big !== Math.floor(big)) { a = 2; b = 3; small = 8; big = 18; }
    return {
      q: '닮음비 ' + a + ':' + b + ', 작은 도형의 넓이 ' + small + '일 때 큰 도형의 넓이',
      steps: [{
        type: 'scale', ask: '작은 도형 넓이 ' + small + ' — ' + ratioJ(a, b, '으로', '로') + ' 늘리면 큰 넓이는?',
        m: Math.round(b / a * 2) / 2, ratio: a + ':' + b, smallArea: small, mode: 'area', target: big,
        code: 'area-ratio-linear',
        note: '넓이는 ' + (a * a) + ':' + (b * b) + '. ' + small + ' × ' + (b * b / (a * a)) + ' = ' + big + '.',
        steps: '넓이비 ' + (a * a) + ':' + (b * b) + '  →  ' + small + ' × ' + (b * b) + '/' + (a * a) + ' = ' + big
      }]
    };
  }

  /* ---- 1단계(쉬움) 생성 풀 — 1:2·2:3 정수비와 기본 피타고라스 수만 ---- */
  function genScaleEasy() {
    var pr = pick([[1, 2], [2, 3]]);
    var a = pr[0], b = pr[1], m = b / a;
    var from = m === 2 ? pick([2, 3, 4, 5]) : pick([2, 4, 6, 8]);
    var target = Math.round(from * m * 100) / 100;
    return {
      q: '닮음비 ' + a + ':' + b + ', 한 변이 ' + from + '일 때 대응하는 변',
      steps: [{
        type: 'scale', ask: '한 변 ' + from + ' — 대응하는 변을 ' + ratioJ(a, b, '으로', '로') + ' 늘리세요',
        m: m, ratio: a + ':' + b, from: from, unit: '', target: target, mode: 'length',
        code: 'ratio-scale',
        note: ratioJ(a, b, '이면', '면') + ' ' + jn(from, '은', '는') + ' ' + jn(target, '이', '가') + ' 돼요. 같은 배수로 늘려요.',
        steps: from + ' × ' + b + '/' + a + ' = ' + target
      }]
    };
  }

  function genGaugeEasy() {
    var area = Math.random() < 0.6;
    var pr = area ? pick([[1, 2], [2, 3]]) : [1, 2];
    var a = pr[0], b = pr[1], m = Math.round(b / a * 100) / 100;
    if (area) {
      return {
        q: '닮음비 ' + a + ':' + b + '일 때 넓이비',
        steps: [{
          type: 'gauge', ask: '닮음비 ' + a + ':' + b + ' — 넓이 게이지는 몇 대 몇에서 멈출까요?',
          mode: 'area', ratio: a + ':' + b, m: m,
          cards: [C(a * a + ' : ' + b * b, null, a * a + ' : ' + b * b),
            C(a + ' : ' + b, 'area-ratio-linear', a + ' : ' + b),
            C(a * 2 + ' : ' + b * 2, 'area-ratio-linear', a * 2 + ' : ' + b * 2)],
          code: 'area-ratio-linear',
          note: '넓이는 길이의 제곱배예요. ' + a + '²:' + b + '² = ' + (a * a) + ':' + (b * b) + '.',
          steps: a + '² : ' + b + '² = ' + (a * a) + ' : ' + (b * b)
        }]
      };
    }
    return {
      q: '닮음비 1:2일 때 부피비',
      steps: [{
        type: 'gauge', ask: '닮음비 1:2 — 부피 탱크는 몇 대 몇까지 찰까요?',
        mode: 'volume', ratio: '1:2', m: 2,
        cards: [C('1 : 8', null, '1 : 8'), C('1 : 4', 'volume-ratio-square', '1 : 4'), C('1 : 2', 'volume-ratio-square', '1 : 2')],
        code: 'volume-ratio-square',
        note: '부피는 길이의 세제곱배예요. 1³:2³ = 1:8.',
        steps: '1³ : 2³ = 1 : 8'
      }]
    };
  }

  var TRIPLES_EASY = [[3, 4, 5], [6, 8, 10], [5, 12, 13]];
  function genBridgeEasy() {
    var tr = pick(TRIPLES_EASY);
    var a = tr[0], b = tr[1], c = tr[2];
    if (Math.random() < 0.7) {
      var e1 = wrongPick([c + 2, c + 1, c + 3, c + 4], [a, b, c]);
      var e2 = wrongPick([c - 2, c - 1, c - 3, c - 4], [a, b, c, e1]);
      return {
        q: '두 변 ' + a + ', ' + b + '인 직각삼각형의 빗변',
        steps: [{
          type: 'bridge', ask: '다리 조각 ' + jn(a, '과', '와') + ' ' + b + ' — 빗변 자리에 들어갈 변은?',
          sides: [a, b, null],
          cards: [C(c, null, String(c)), C(e1, 'pyth-add', String(e1)), C(e2, 'pyth-add', String(e2))],
          code: 'pyth-add',
          note: a + '²+' + b + '²=' + (a * a + b * b) + ', 제곱해서 ' + (a * a + b * b) + '인 수는 ' + jn(c, '이에요', '예요') + '.',
          steps: a + '² + ' + b + '² = ' + (a * a) + ' + ' + (b * b) + ' = ' + (a * a + b * b) + '  →  빗변 ' + c
        }]
      };
    }
    var ex1 = wrongPick([c - a, b + 2, b + 1, b + 3], [a, b, c]);
    var ex2 = wrongPick([b + 4, b + 5, b - 2, b - 3], [a, b, c, ex1]);
    return {
      q: '빗변 ' + c + ', 한 변 ' + a + '일 때 다른 변',
      steps: [{
        type: 'bridge', ask: '빗변이 ' + c + ', 한 변이 ' + a + ' — 남은 다리 조각은?',
        sides: [a, null, c],
        cards: [C(b, null, String(b)), C(ex1, 'pyth-sub', String(ex1)), C(ex2, 'pyth-sub', String(ex2))],
        code: 'pyth-sub',
        note: c + '²−' + a + '²=' + (c * c - a * a) + ', 제곱해서 ' + jn(c * c - a * a, '이', '가') + ' 되는 수는 ' + jn(b, '이에요', '예요') + '.',
        steps: c + '² − ' + a + '² = ' + (c * c) + ' − ' + (a * a) + ' = ' + (c * c - a * a) + '  →  ' + b
      }]
    };
  }

  function genRatioEasy() {
    var kind = pick(['midline', 'parallel', 'scale-area']);
    if (kind === 'midline') {
      var base = pick([6, 8, 10, 12]);
      return {
        q: '중점을 이은 선분의 길이 (BC = ' + base + ')',
        steps: [{
          type: 'value', ask: 'BC = ' + base + ', 두 변의 중점을 이었어요 — 선분의 길이는?',
          visual: 'midline', base: base,
          cards: [C(base / 2, null, String(base / 2)), C(base, 'midpoint-half', String(base)), C(base * 2, 'midpoint-half', String(base * 2))],
          code: 'midpoint-half',
          note: '중점연결선은 밑변의 절반이에요.',
          steps: base + ' ÷ 2 = ' + (base / 2)
        }]
      };
    }
    if (kind === 'parallel') {
      var ex = pick([
        { ratio: '1:2', known: [1, 2, 3], ans: 6 },
        { ratio: '1:3', known: [1, 3, 2], ans: 6 },
        { ratio: '2:3', known: [2, 3, 4], ans: 6 }
      ]);
      var kk = ex.ans / ex.known[1];
      return {
        q: '평행선에서 ' + ex.known[0] + ':' + ex.known[1] + ' = ' + ex.known[2] + ':x일 때 x',
        steps: [{
          type: 'fill', ask: '평행선 사이의 비 ' + ex.known[0] + ':' + ex.known[1] + ' = ' + ex.known[2] + ':x — 빈칸에 들어갈 수는?',
          ratio: ex.ratio, known: ex.known.slice(), answer: ex.ans,
          cards: [C(ex.ans, null, String(ex.ans)), C(ex.ans + 2, 'parallel-ratio', String(ex.ans + 2)), C(ex.known[1], 'parallel-ratio', String(ex.known[1]))],
          code: 'parallel-ratio',
          note: jn(ex.known[0], '이', '가') + ' ' + jn(ex.known[2], '이', '가') + ' 됐으니 ' + ex.known[1] + '도 ' + kk + '배, ' + jn(ex.ans, '이에요', '예요') + '.',
          steps: ex.known[0] + ' → ' + ex.known[2] + ' (×' + kk + ')  →  ' + ex.known[1] + ' → ' + ex.ans
        }]
      };
    }
    var pr = pick([[1, 2], [2, 3]]);
    var a = pr[0], b = pr[1];
    var small = pick(a === 1 ? [2, 4, 6, 8] : [4, 8, 12]);
    var big = small * b * b / (a * a);
    return {
      q: '닮음비 ' + a + ':' + b + ', 작은 도형의 넓이 ' + small + '일 때 큰 도형의 넓이',
      steps: [{
        type: 'scale', ask: '작은 도형 넓이 ' + small + ' — ' + ratioJ(a, b, '으로', '로') + ' 늘리면 큰 넓이는?',
        m: Math.round(b / a * 2) / 2, ratio: a + ':' + b, smallArea: small, mode: 'area', target: big,
        code: 'area-ratio-linear',
        note: '넓이는 ' + (a * a) + ':' + (b * b) + '. ' + small + ' × ' + (b * b / (a * a)) + ' = ' + big + '.',
        steps: '넓이비 ' + (a * a) + ':' + (b * b) + '  →  ' + small + ' × ' + (b * b) + '/' + (a * a) + ' = ' + big
      }]
    };
  }

  /* level 0~2 — easy=true 이면 1단계(쉬움) 생성 풀(정수비 · 기본 피타고라스 수만) */
  function genRound(level, easy) {
    var bag;
    if (easy) {
      if (level <= 0) bag = [genScaleEasy, genScaleEasy, genBridgeEasy];
      else if (level === 1) bag = [genScaleEasy, genJudge, genGaugeEasy, genBridgeEasy];
      else bag = [genGaugeEasy, genBridgeEasy, genJudge, genRatioEasy];
    } else if (level <= 0) bag = [genScale, genScale, genBridge];
    else if (level === 1) bag = [genScale, genJudge, genGauge, genBridge];
    else bag = [genGauge, genBridge, genJudge, genRatio];
    var bak = pick(bag);
    return bak();
  }

  global.SIM = {
    GAME: GAME, CODES: CODES, STAGES: STAGES, TOTAL: TOTAL, M_LIST: M_LIST,
    STAGES_EASY: STAGES_EASY, TOTAL_EASY: TOTAL_EASY, stagesFor: stagesFor, levelInfo: levelInfo, levels: LEVELS,
    genRound: genRound
  };
})(window);
