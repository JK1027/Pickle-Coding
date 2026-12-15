/* ==========================================================================
   arcade/g2/unit8-prob/js/data.js — 「사건 분기 터널 · 확률 팩트체크 관제소」
   중2 수학 Ⅷ단원 · 경우의 수와 확률
   --------------------------------------------------------------------------
   설계 원본: arcade/docs/grade2-plan.md §1장(공통 기준) · §3.8(Ⅷ단원)
   · 5스테이지 17문항 — §3.8 문제표의 수치·정답·대표 오답·오개념·피드백을 그대로 쓴다.
   · 스테이지 배분: ① 1~4 · ② 5~8 · ③ 9~11 · ④ 12~14 · ⑤ 15~17
   · 한 라운드 = 1~3개의 '스텝'. 스텝 다섯 가지:
       grid  — 사건 판의 칸을 빠짐없이 골라 센다                  (①)
       link  — 갈림길을 '이어 붙이기(또는)' / '직렬 연결(그리고)' (②⑤)
       ratio — 확률 카드를 분자·분모 슬롯으로 조립한다            (②③⑤)
       gauge — 0~1 확률 게이지를 밀어 여사건을 맞춘다             (③④)
       stamp — 보고서에 승인 / 적발 도장을 찍는다                 (④⑤)
   · 스텝 자료형
       { type:'grid',  ask, cols, rows, cells:[{label,ok}], bundle, code, note, steps }
       { type:'link',  ask, a:{n,label,items}, b:{n,label,items}, op:'+'|'×', result, code, note, steps }
       { type:'ratio', ask, total, hit, lanes:[{label,ok}], cols, answer:[n,d], pad:[..], code, note, steps }
       { type:'gauge', ask, p, target, code, note, steps }
       { type:'stamp', ask, claim:{line, sub, verdict:'forged'|'true'}, code, note, steps }
   ========================================================================== */
(function (global) {
  'use strict';

  var GAME = {
    id: 'prob-tunnel',
    unit: 8,
    title: '사건 분기 터널 · 확률 팩트체크 관제소',
    subtitle: '중2 수학 8단원 · 경우의 수와 확률',
    saveKey: 'arcade.g2.8.prob-tunnel.save'
  };

  /* ------------------------------------------------------------ 오개념 10종 */
  var CODES = {
    'prime-one': {
      label: '1을 소수로 셈',
      note: '1은 소수가 아니에요.',
      line: '오늘은 <b>1은 소수가 아니다</b>라는 것만 짚어 주세요.'
    },
    'coin-count': {
      label: '동전 2개를 3가지로 셈',
      note: '앞뒤 순서가 다르면 다른 경우예요.',
      line: '오늘은 <b>앞뒤와 뒤앞은 다른 경우</b>라는 것만 확인해 주세요.'
    },
    'total-cases-miss': {
      label: '전체 경우의 수를 잘못 셈',
      note: '주사위 두 개는 6×6=36이 전체예요.',
      line: '오늘은 <b>전체 경우 36가지</b>를 먼저 세우게 해 주세요.'
    },
    'or-and-mix': {
      label: "'또는'과 '그리고'를 바꿈",
      note: '또는은 더하기, 그리고는 곱하기예요.',
      line: '오늘은 <b>또는=더하기, 그리고=곱하기</b> 한 줄만 확인해 주세요.'
    },
    'prob-num-denom': {
      label: '확률의 분자·분모 혼동',
      note: '사건의 경우 ÷ 전체 경우예요.',
      line: '오늘은 <b>분모가 전체 경우</b>라는 것만 짚어 주세요.'
    },
    'independent-add': {
      label: '동시 사건을 더함',
      note: '동시에 일어나면 곱해서 세요.',
      line: '오늘은 <b>동시에 일어나는 일은 곱해서 센다</b>만 확인해 주세요.'
    },
    'complement-flip': {
      label: '여사건을 그대로 씀',
      note: '1에서 빼요.',
      line: '오늘은 <b>아닐 확률 = 1 − 확률</b> 하나만 짚어 주세요.'
    },
    'prob-range': {
      label: '1보다 큰 확률을 승인',
      note: '확률은 0 이상 1 이하예요.',
      line: '오늘은 <b>확률은 0과 1 사이</b>라는 경계만 확인해 주세요.'
    },
    'count-vs-rate': {
      label: '도수와 비율 혼동',
      note: '전체를 분모로 놓아요.',
      line: '오늘은 <b>분모는 전체 개수</b>라는 것만 짚어 주세요.'
    },
    'draw-order': {
      label: '뽑는 순서가 확률을 바꾼다고 봄',
      note: '순서를 바꿔도 확률은 같아요.',
      line: '오늘은 <b>뽑는 순서와 확률은 상관없다</b>는 것만 짚어 주세요.'
    },
    'sum-count': {
      label: '두 사건의 경우를 합쳐 세지 않음',
      note: '합이 7인 6가지와 8인 5가지를 더해요.',
      line: '오늘은 <b>두 사건의 경우를 더해 센다</b>만 확인해 주세요.'
    },
    /* 운영 코드 — 오개념이 아니라 시간 초과를 따로 센다 */
    'time-out': {
      label: '시간 초과로 판단 못 함',
      note: '시간이 다 되기 전에 갈림길을 골라야 해요.',
      line: '오늘은 <b>손이 늦은 학생</b>에게 또는·그리고 기준을 한 줄로 알려 주세요.'
    }
  };

  /* ------------------------------------------------------------- 표기 도구 */
  function cell(label, ok) { return { label: label, ok: !!ok }; }
  function lanesOf(n, okSet, labels) {
    var out = [];
    for (var i = 1; i <= n; i++) {
      out.push({ label: labels ? labels[i - 1] : String(i), ok: okSet.indexOf(i) >= 0 });
    }
    return out;
  }
  function diceCells(sumSet) {
    var out = [];
    for (var a = 1; a <= 6; a++) {
      for (var b = 1; b <= 6; b++) {
        out.push(cell(a + '·' + b, sumSet ? sumSet.indexOf(a + b) >= 0 : true));
      }
    }
    return out;
  }
  function diceLanes(sumSet) {
    var out = [];
    for (var a = 1; a <= 6; a++) {
      for (var b = 1; b <= 6; b++) {
        out.push({ label: a + '·' + b, ok: sumSet.indexOf(a + b) >= 0 });
      }
    }
    return out;
  }
  function multiples(N, k) {
    var out = [], i;
    for (i = k; i <= N; i += k) out.push(i);
    return out;
  }
  function primes(N) {
    var out = [], i, j, ok;
    for (i = 2; i <= N; i++) {
      ok = true;
      for (j = 2; j * j <= i; j++) if (i % j === 0) { ok = false; break; }
      if (ok) out.push(i);
    }
    return out;
  }

  /* -------------------------------------------------------------- 스테이지 */
  var STAGES = [
    /* ================================================================ ① */
    {
      id: 's1', badge: '①', name: '경우 세기', short: '경우 세기',
      concept: '경우의 수는 <b>빠짐없이, 겹치지 않게</b> 세는 것입니다. 빠뜨린 칸이 하나면 답이 흔들려요.',
      text: '터널 입구의 <b>사건 판</b>에 일어날 수 있는 경우가 칸으로 깔렸습니다. 물음에 맞는 칸을 <b>모두 골라</b> 세기 완료를 누르세요. 칸을 하나라도 빠뜨리면 터널이 열리지 않습니다.',
      tip: '칸을 탭하면 초록으로 켜집니다. 주사위 두 개처럼 칸이 많으면 <b>줄 머리</b>를 탭해 한 줄(6가지)씩 묶어 세세요.',
      recap: '경우의 수는 칸을 하나씩 짚어 세는 것. 동전은 앞뒤 순서까지 따로 셉니다.',
      minutes: '4분',
      rounds: [
        {
          q: '주사위 한 개를 던질 때 나오는 경우의 수',
          steps: [{
            type: 'grid', ask: '주사위 한 개를 던질 때 나오는 경우의 수 — 해당하는 칸을 모두 고르세요',
            cols: 6, rows: 1,
            cells: [cell('1', 1), cell('2', 1), cell('3', 1), cell('4', 1), cell('5', 1), cell('6', 1)],
            code: 'total-cases-miss',
            note: '1부터 6까지 여섯 가지예요.',
            steps: '1 · 2 · 3 · 4 · 5 · 6  →  6가지'
          }]
        },
        {
          q: '동전 두 개를 던질 때 나오는 경우의 수',
          steps: [{
            type: 'grid', ask: '동전 두 개를 던질 때 나오는 경우의 수 — 네 칸을 모두 고르세요',
            cols: 2, rows: 2,
            cells: [cell('앞앞', 1), cell('앞뒤', 1), cell('뒤앞', 1), cell('뒤뒤', 1)],
            code: 'coin-count',
            note: '(앞앞)(앞뒤)(뒤앞)(뒤뒤) 네 가지예요. 앞뒤와 뒤앞은 다른 경우예요.',
            steps: '앞앞 · 앞뒤 · 뒤앞 · 뒤뒤  →  4가지'
          }]
        },
        {
          q: '주사위 두 개를 던질 때 나오는 경우의 수',
          steps: [{
            type: 'grid', ask: '주사위 두 개를 던질 때 나오는 경우의 수 — 줄 머리를 눌러 여섯 줄을 채우세요',
            cols: 6, rows: 6, bundle: true,
            cells: diceCells(null),
            code: 'total-cases-miss',
            note: '6×6=36이에요. 한 줄에 6가지, 여섯 줄이면 36가지입니다.',
            steps: '6 × 6 = 36가지'
          }]
        },
        {
          q: '1~10 카드 중 소수가 나오는 경우의 수',
          steps: [{
            type: 'grid', ask: '1~10 카드 중 소수가 나오는 경우의 수 — 소수 칸만 고르세요',
            cols: 5, rows: 2,
            cells: [cell('1', 0), cell('2', 1), cell('3', 1), cell('4', 0), cell('5', 1),
              cell('6', 0), cell('7', 1), cell('8', 0), cell('9', 0), cell('10', 0)],
            code: 'prime-one',
            note: '1은 소수가 아니에요. 2·3·5·7 네 가지예요.',
            steps: '2 · 3 · 5 · 7  →  4가지'
          }]
        }
      ]
    },

    /* ================================================================ ② */
    {
      id: 's2', badge: '②', name: '분기 잇기', short: '분기 잇기',
      concept: "'또는'으로 갈라진 두 길은 <b>이어 붙여 더하고</b>, '그리고'로 이어지는 통로는 <b>직렬로 지나 곱합니다</b>.",
      text: '터널이 두 갈래로 갈라졌습니다. 문제의 <b>또는</b>과 <b>그리고</b>를 읽고, 두 길을 <b>이어 붙일지(합)</b> <b>직렬로 연결할지(곱)</b> 고르세요. 잘못 고르면 길이 끊기고 티켓이 떨어집니다.',
      tip: "'또는'이 보이면 이어 붙이기, '그리고'·'연속해서'가 보이면 직렬 연결이에요. 마지막 한 칸은 관제소 미리보기 — 센 경우가 확률의 분자가 됩니다.",
      recap: '또는은 더하기, 그리고는 곱하기. 두 규칙만 손에 남으면 이 단원의 절반입니다.',
      minutes: '4분',
      rounds: [
        {
          q: '1~10 중 3의 배수 또는 4의 배수',
          steps: [{
            type: 'link',
            ask: '1~10 중 3의 배수 <b>또는</b> 4의 배수가 나오는 경우의 수 — 두 갈림길을 어떻게 잇나요?',
            a: { n: 3, label: '3의 배수', items: '3 · 6 · 9' },
            b: { n: 2, label: '4의 배수', items: '4 · 8' },
            op: '+', result: '5가지',
            code: 'or-and-mix',
            note: "'또는'은 두 경우를 더해요. 3+2=5.",
            steps: '3 + 2 = 5가지 (3·6·9·4·8)'
          }]
        },
        {
          q: '상의 3벌, 하의 2벌로 만드는 옷차림',
          steps: [{
            type: 'link',
            ask: '상의 3벌 <b>그리고</b> 하의 2벌로 만들 수 있는 옷차림 — 두 통로를 어떻게 지나나요?',
            a: { n: 3, label: '상의 3벌', items: '티 · 셔츠 · 맨투맨' },
            b: { n: 2, label: '하의 2벌', items: '청바지 · 반바지' },
            op: '×', result: '6가지',
            code: 'or-and-mix',
            note: "'그리고'는 곱해요. 3×2=6.",
            steps: '3 × 2 = 6가지'
          }]
        },
        {
          q: 'A→B 3길, B→C 2길로 가는 방법',
          steps: [{
            type: 'link',
            ask: 'A에서 B까지 3길, B에서 C까지 2길 — A에서 C까지 가는 방법은?',
            a: { n: 3, label: 'A→B 3길', items: '숲길 · 다리 · 터널' },
            b: { n: 2, label: 'B→C 2길', items: '계단 · 골목' },
            op: '×', result: '6가지',
            code: 'or-and-mix',
            note: '연속해서 지나면 곱해요. 3×2=6.',
            steps: '3 × 2 = 6가지'
          }]
        },
        {
          q: '주사위에서 짝수가 나올 확률',
          steps: [{
            type: 'ratio',
            ask: '주사위에서 짝수가 나올 확률 — 짝수 갈래 3칸을 전체 6칸 위에 올리세요',
            total: 6, hit: 3, cols: 6,
            lanes: lanesOf(6, [2, 4, 6]),
            answer: [1, 2], pad: [1, 2, 3, 6],
            code: 'prob-num-denom',
            note: '짝수는 2·4·6 세 가지, 전체는 6가지예요. 3/6 = 1/2.',
            steps: '3 ÷ 6 = 1/2'
          }]
        }
      ]
    },

    /* ================================================================ ③ */
    {
      id: 's3', badge: '③', name: '확률의 뜻', short: '확률의 뜻',
      concept: '확률 = <b>(그 사건의 경우) ÷ (전체 경우)</b>. 분모는 언제나 전체 경우이고, 전체는 1입니다.',
      text: '관제소의 확률 카드가 비어 있습니다. 터널 칸을 보고 <b>사건의 칸 수</b>를 분자에, <b>전체 칸 수</b>를 분모에 올려 확률 카드를 완성하세요.',
      tip: '분자·분모 슬롯을 먼저 탭하고 숫자 카드를 탭하세요. 마지막 칸은 게이지 — 전체가 1이라는 것을 손으로 확인합니다.',
      recap: '확률은 사건의 경우를 전체 경우로 나눈 값. 0.3 + 0.7 = 1처럼 전체는 늘 1입니다.',
      minutes: '4분',
      rounds: [
        {
          q: '주사위에서 3 이상이 나올 확률',
          steps: [{
            type: 'ratio',
            ask: '주사위에서 3 이상이 나올 확률 — 3·4·5·6 네 칸을 전체 6칸 위에 올리세요',
            total: 6, hit: 4, cols: 6,
            lanes: lanesOf(6, [3, 4, 5, 6]),
            answer: [2, 3], pad: [2, 3, 4, 6],
            code: 'prob-num-denom',
            note: '3·4·5·6의 4가지를 6으로 나눠요. 4/6 = 2/3.',
            steps: '4 ÷ 6 = 2/3'
          }]
        },
        {
          q: '동전 두 개를 던져 모두 앞면일 확률',
          steps: [{
            type: 'ratio',
            ask: '동전 두 개를 던져 모두 앞면일 확률 — 네 칸 중 한 칸만 사건이에요',
            total: 4, hit: 1, cols: 4,
            lanes: lanesOf(4, [1], ['앞앞', '앞뒤', '뒤앞', '뒤뒤']),
            answer: [1, 4], pad: [1, 2, 3, 4],
            code: 'independent-add',
            note: '앞앞·앞뒤·뒤앞·뒤뒤 네 가지 중 한 가지예요. 동시에 일어나면 곱해서 세요.',
            steps: '1 ÷ 4 = 1/4'
          }]
        },
        {
          q: '비가 오지 않을 확률',
          steps: [{
            type: 'gauge',
            ask: '비가 올 확률이 0.3일 때, 비가 <b>오지 않을</b> 확률 — 게이지를 밀어 맞추세요',
            p: 0.3, target: 0.7,
            code: 'complement-flip',
            note: '여사건은 1 − 0.3 = 0.7이에요.',
            steps: '1 − 0.3 = 0.7'
          }]
        }
      ]
    },

    /* ================================================================ ④ */
    {
      id: 's4', badge: '④', name: '확률의 성질', short: '확률의 성질',
      concept: '확률은 <b>0 이상 1 이하</b>. 어떤 사건이 아닐 확률은 <b>1 − P(A)</b>입니다.',
      text: '관제소 게이지는 0에서 1까지만 열립니다. <b>아닐 확률</b>을 게이지로 맞추고, 올라온 보고서 중 확률이 될 수 없는 값을 <b>적발 도장</b>으로 찍으세요.',
      tip: '게이지 끝이 1이에요. 1을 넘는 확률이 적힌 보고서는 승인하면 안 됩니다.',
      recap: '확률은 0과 1 사이. 아닐 확률은 1에서 빼고, 1을 넘는 값은 확률이 아닙니다.',
      minutes: '4분',
      rounds: [
        {
          q: '1~10 카드에서 7이 아닌 카드가 나올 확률',
          steps: [{
            type: 'gauge',
            ask: '1~10 카드에서 7이 나올 확률은 0.1 — 7이 <b>아닌</b> 카드가 나올 확률은?',
            p: 0.1, target: 0.9,
            code: 'complement-flip',
            note: '아닐 확률은 1에서 빼요. 1 − 0.1 = 0.9.',
            steps: '1 − 0.1 = 0.9'
          }]
        },
        {
          q: '확률이 1.2인 보고서',
          steps: [{
            type: 'stamp',
            ask: '보고서의 확률이 될 수 있는 값인지 판정하고 도장을 찍으세요',
            claim: {
              head: '확률 보고서 · 제 13호',
              line: '어떤 사건이 일어날 확률은 1.2이다.',
              sub: '관제소 기준: 0 ≤ P(A) ≤ 1',
              verdict: 'forged'
            },
            code: 'prob-range',
            note: '확률은 0 이상 1 이하예요. 1.2는 있을 수 없어요.',
            steps: '0 ≤ P(A) ≤ 1  →  1.2는 확률이 아니다'
          }]
        },
        {
          q: '제비 5장 중 당첨 1장',
          steps: [
            {
              type: 'ratio',
              ask: '제비 5장 중 당첨 1장 — 첫 번째 뽑기에서 당첨될 확률을 카드로 만드세요',
              total: 5, hit: 1, cols: 5,
              lanes: lanesOf(5, [1], ['당첨', '꽝1', '꽝2', '꽝3', '꽝4']),
              answer: [1, 5], pad: [1, 2, 4, 5],
              code: 'draw-order',
              note: '전체 5장 중 당첨 1장. 순서를 바꿔도 확률은 같아요.',
              steps: '1 ÷ 5 = 1/5'
            },
            {
              type: 'stamp',
              ask: '이 보고서를 승인할까요, 적발할까요?',
              claim: {
                head: '확률 보고서 · 제 14호',
                line: '제비는 뒤에 뽑을수록 당첨 확률이 높아진다.',
                sub: '주장: 첫 번째 1/5 < 마지막 1/5 보다 낮다',
                verdict: 'forged'
              },
              code: 'draw-order',
              note: '순서를 바꿔도 확률은 1/5로 같아요.',
              steps: '첫 번째도 마지막도 1/5'
            }
          ]
        }
      ]
    },

    /* ================================================================ ⑤ */
    {
      id: 's5', badge: '⑤', name: '보스 · 팩트체크', short: '팩트체크',
      boss: true,
      concept: '전체 경우를 세고 분자·분모를 맞춘 보고서만 <b>승인</b>. 전체를 작게 세거나 분모를 바꾼 보고서는 <b>적발</b>입니다.',
      text: '터널 끝 <b>팩트체크 관제소</b>. 심사관이 확률 보고서를 밀어 넣습니다. 직접 확률을 만들어 보고, 보고서가 맞는지 <b>도장</b>으로 판정하세요.',
      tip: '주사위 두 개의 전체는 늘 36가지예요. 보고서의 분모가 12처럼 줄어 있으면 전체를 잘못 센 것입니다.',
      recap: '전체 36가지 · 사건의 경우를 더하고 · 분모는 전체. 보고서 검인은 이 세 가지로 판정합니다.',
      minutes: '5분',
      rounds: [
        {
          q: '주사위 두 개의 합이 7일 확률',
          steps: [
            {
              type: 'ratio',
              ask: '주사위 두 개의 합이 7일 확률 — 전체 36칸 중 합이 7인 칸을 세어 카드로 만드세요',
              total: 36, hit: 6, cols: 6,
              lanes: diceLanes([7]),
              answer: [1, 6], pad: [6, 12, 30, 36],
              code: 'total-cases-miss',
              note: '전체는 36가지, 합이 7인 경우는 6가지예요. 6/36 = 1/6.',
              steps: '6 ÷ 36 = 1/6'
            },
            {
              type: 'stamp',
              ask: '이 보고서를 승인할까요, 적발할까요?',
              claim: {
                head: '확률 보고서 · 제 15호',
                line: '주사위 두 개의 합이 7일 확률 = 6/12 = 1/2',
                sub: '주장: 전체 경우는 12가지',
                verdict: 'forged'
              },
              code: 'total-cases-miss',
              note: '전체 경우는 6×6=36가지예요. 12로 나누면 안 됩니다.',
              steps: '전체 36  →  6/36 = 1/6'
            }
          ]
        },
        {
          q: '주사위 두 개의 합이 7 또는 8일 확률',
          steps: [
            {
              type: 'link',
              ask: '합이 7인 경우 <b>또는</b> 8인 경우 — 두 갈림길을 어떻게 잇나요?',
              a: { n: 6, label: '합이 7인 경우', items: '1·6 2·5 3·4 4·3 5·2 6·1' },
              b: { n: 5, label: '합이 8인 경우', items: '2·6 3·5 4·4 5·3 6·2' },
              op: '+', result: '11가지',
              code: 'sum-count',
              note: "'또는'이니 두 경우를 더해요. 6+5=11.",
              steps: '6 + 5 = 11가지'
            },
            {
              type: 'ratio',
              ask: '합이 7 또는 8일 확률 — 11칸을 전체 36칸 위에 올리세요',
              total: 36, hit: 11, cols: 6,
              lanes: diceLanes([7, 8]),
              answer: [11, 36], pad: [5, 6, 11, 36],
              code: 'sum-count',
              note: '11가지를 전체 36가지로 나눠요. 11/36.',
              steps: '11 ÷ 36 = 11/36'
            },
            {
              type: 'stamp',
              ask: '이 보고서를 승인할까요, 적발할까요?',
              claim: {
                head: '확률 보고서 · 제 16호',
                line: '주사위 두 개의 합이 7 또는 8일 확률 = 11/36',
                sub: '주장: 전체 36가지 중 11가지',
                verdict: 'true'
              },
              code: 'sum-count',
              note: '6가지 + 5가지 = 11가지, 전체 36가지. 이 보고서는 맞습니다.',
              steps: '11 / 36  →  승인'
            }
          ]
        },
        {
          q: '흰 공 2개·검은 공 3개 중 흰 공이 나올 확률',
          steps: [
            {
              type: 'ratio',
              ask: '흰 공 2개 · 검은 공 3개 주머니 — 흰 공이 나올 확률을 카드로 만드세요',
              total: 5, hit: 2, cols: 5,
              lanes: lanesOf(5, [1, 2], ['흰1', '흰2', '검1', '검2', '검3']),
              answer: [2, 5], pad: [2, 3, 5, 8],
              code: 'count-vs-rate',
              note: '전체 5개 중 흰 공 2개예요. 2/5.',
              steps: '2 ÷ 5 = 2/5'
            },
            {
              type: 'stamp',
              ask: '이 보고서를 승인할까요, 적발할까요?',
              claim: {
                head: '확률 보고서 · 제 17호',
                line: '흰 공이 나올 확률 = 2/3',
                sub: '주장: 흰 2개 ÷ 검은 3개',
                verdict: 'forged'
              },
              code: 'count-vs-rate',
              note: '분모는 흰 공이 아니라 전체 공 5개예요.',
              steps: '2 / 5  ≠  2 / 3'
            }
          ]
        }
      ]
    }
  ];

  var TOTAL = 0;
  STAGES.forEach(function (st) { TOTAL += st.rounds.length; });

  /* ==================================================== 무한·타임어택 생성 */
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* grid — 빠짐없이 세기 */
  function genGrid(level) {
    var mode = ri(0, level >= 1 ? 3 : 1), N, okList, ask, code, note, steps, cells, cols, rows;
    if (mode === 0) {
      N = 6; okList = [1, 2, 3, 4, 5, 6];
      ask = '주사위 한 개를 던질 때 나오는 경우의 수 — 해당하는 칸을 모두 고르세요';
      code = 'total-cases-miss'; note = '1부터 6까지 여섯 가지예요.';
      steps = '1·2·3·4·5·6 → 6가지';
      cells = lanesOf(6, okList).map(function (l) { return cell(l.label, 1); });
      cols = 6; rows = 1;
    } else if (mode === 1) {
      ask = '동전 두 개를 던질 때 나오는 경우의 수 — 네 칸을 모두 고르세요';
      code = 'coin-count'; note = '앞뒤와 뒤앞은 다른 경우예요. 네 가지입니다.';
      steps = '앞앞·앞뒤·뒤앞·뒤뒤 → 4가지';
      cells = [cell('앞앞', 1), cell('앞뒤', 1), cell('뒤앞', 1), cell('뒤뒤', 1)];
      cols = 2; rows = 2;
    } else if (mode === 2) {
      N = 10; okList = primes(N);
      ask = '1~10 카드 중 소수가 나오는 경우의 수 — 소수 칸만 고르세요';
      code = 'prime-one'; note = '1은 소수가 아니에요. 2·3·5·7 네 가지예요.';
      steps = '2·3·5·7 → 4가지';
      cells = lanesOf(N, okList).map(function (l, i) { return cell(l.label, l.ok); });
      cols = 5; rows = 2;
    } else {
      N = ri(0, 1) ? 10 : 12;
      var k = pick([2, 3, 4]);
      okList = multiples(N, k);
      ask = '1~' + N + ' 카드 중 ' + k + '의 배수가 나오는 경우의 수 — 해당하는 칸만 고르세요';
      code = 'total-cases-miss'; note = k + '의 배수는 ' + okList.join('·') + ' 로 ' + okList.length + '가지예요.';
      steps = okList.length + '가지';
      cells = lanesOf(N, okList).map(function (l) { return cell(l.label, l.ok); });
      cols = N === 10 ? 5 : 6; rows = 2;
    }
    return {
      q: ask.replace(/ —.*$/, ''),
      steps: [{
        type: 'grid', ask: ask, cols: cols, rows: rows, cells: cells,
        code: code, note: note, steps: steps
      }]
    };
  }

  /* link — 또는 / 그리고 */
  function genLink(level) {
    var t = ri(0, 2);
    if (t === 0) {
      var a = ri(2, 4), b = ri(2, 3);
      return {
        q: '상의 ' + a + '벌, 하의 ' + b + '벌',
        steps: [{
          type: 'link', ask: '상의 ' + a + '벌 <b>그리고</b> 하의 ' + b + '벌로 만드는 옷차림 — 두 통로를 어떻게 지나나요?',
          a: { n: a, label: '상의 ' + a + '벌', items: '티 · 셔츠 · 맨투맨' },
          b: { n: b, label: '하의 ' + b + '벌', items: '청바지 · 반바지' },
          op: '×', result: (a * b) + '가지', code: 'or-and-mix',
          note: "'그리고'는 곱해요. " + a + '×' + b + '=' + (a * b) + '.',
          steps: a + ' × ' + b + ' = ' + (a * b) + '가지'
        }]
      };
    }
    if (t === 1) {
      var p = pick([[3, 4, 10], [3, 5, 10], [2, 7, 10], [4, 5, 10]]);
      var A = multiples(p[2], p[0]), B = multiples(p[2], p[1]);
      return {
        q: '1~' + p[2] + ' 중 ' + p[0] + '의 배수 또는 ' + p[1] + '의 배수',
        steps: [{
          type: 'link', ask: '1~' + p[2] + ' 중 ' + p[0] + '의 배수 <b>또는</b> ' + p[1] + '의 배수 — 두 갈림길을 어떻게 잇나요?',
          a: { n: A.length, label: p[0] + '의 배수', items: A.join(' · ') },
          b: { n: B.length, label: p[1] + '의 배수', items: B.join(' · ') },
          op: '+', result: (A.length + B.length) + '가지', code: 'or-and-mix',
          note: "'또는'은 두 경우를 더해요. " + A.length + '+' + B.length + '=' + (A.length + B.length) + '.',
          steps: A.length + ' + ' + B.length + ' = ' + (A.length + B.length) + '가지'
        }]
      };
    }
    var x = ri(2, 4), y = ri(2, 3);
    return {
      q: 'A→B ' + x + '길, B→C ' + y + '길',
      steps: [{
        type: 'link', ask: 'A에서 B까지 ' + x + '길, B에서 C까지 ' + y + '길 — A에서 C까지 가는 방법은?',
        a: { n: x, label: 'A→B ' + x + '길', items: '숲길 · 다리 · 터널' },
        b: { n: y, label: 'B→C ' + y + '길', items: '계단 · 골목' },
        op: '×', result: (x * y) + '가지', code: 'or-and-mix',
        note: '연속해서 지나면 곱해요. ' + x + '×' + y + '=' + (x * y) + '.',
        steps: x + ' × ' + y + ' = ' + (x * y) + '가지'
      }]
    };
  }

  /* ratio — 확률 카드 */
  function genRatio(level) {
    var t = ri(0, 2);
    if (t === 0) {
      var k = pick([3, 4, 5]), ok = [], i;
      for (i = k; i <= 6; i++) ok.push(i);
      return {
        q: '주사위에서 ' + k + ' 이상이 나올 확률',
        steps: [{
          type: 'ratio', ask: '주사위에서 ' + k + ' 이상이 나올 확률 — 사건 칸을 분자에 올리세요',
          total: 6, hit: ok.length, cols: 6, lanes: lanesOf(6, ok),
          answer: [ok.length, 6], pad: [ok.length, 6, Math.max(1, ok.length - 1), 12],
          code: 'prob-num-denom',
          note: k + ' 이상은 ' + ok.join('·') + ' 로 ' + ok.length + '가지, 전체 6가지예요.',
          steps: ok.length + ' ÷ 6'
        }]
      };
    }
    if (t === 1) {
      var c = pick([1, 2, 3]);
      var lab = ['앞앞', '앞뒤', '뒤앞', '뒤뒤'];
      return {
        q: '동전 두 개 — ' + lab[c - 1] + '이 나올 확률',
        steps: [{
          type: 'ratio', ask: '동전 두 개를 던져 ' + lab[c - 1] + '이 나올 확률 — 네 칸 중 한 칸이에요',
          total: 4, hit: 1, cols: 4, lanes: lanesOf(4, [c], lab),
          answer: [1, 4], pad: [1, 2, 3, 4],
          code: 'independent-add',
          note: '네 가지 중 한 가지예요. 1/4.',
          steps: '1 ÷ 4 = 1/4'
        }]
      };
    }
    var N = pick([5, 8, 10]);
    var hit = ri(1, N - 1);
    return {
      q: '카드 ' + N + '장 중 ' + hit + '장이 당첨',
      steps: [{
        type: 'ratio', ask: '카드 ' + N + '장 중 ' + hit + '장이 당첨 — 당첨될 확률을 카드로 만드세요',
        total: N, hit: hit, cols: N > 6 ? 5 : N,
        lanes: lanesOf(N, (function () { var o = []; for (var j = 1; j <= hit; j++) o.push(j); return o; })()),
        answer: [hit, N], pad: [hit, N, N - hit, N + hit],
        code: 'count-vs-rate',
        note: '전체 ' + N + '장 중 ' + hit + '장이에요. ' + hit + '/' + N + '.',
        steps: hit + ' ÷ ' + N + ' = ' + hit + '/' + N
      }]
    };
  }

  /* gauge — 여사건 */
  function genGauge(level) {
    var p = ri(1, 4) / 10;
    return {
      q: '어떤 일이 일어날 확률 ' + p.toFixed(1) + ' — 아닐 확률',
      steps: [{
        type: 'gauge', ask: '어떤 일이 일어날 확률이 ' + p.toFixed(1) + '일 때, <b>일어나지 않을</b> 확률은?',
        p: p, target: Math.round((1 - p) * 10) / 10,
        code: 'complement-flip',
        note: '여사건은 1 − ' + p.toFixed(1) + ' = ' + (1 - p).toFixed(1) + '이에요.',
        steps: '1 − ' + p.toFixed(1) + ' = ' + (1 - p).toFixed(1)
      }]
    };
  }

  function genRound(level) {
    var bag = level >= 2 ? [0, 0, 1, 1, 2, 2, 3] : level === 1 ? [0, 1, 1, 2, 3] : [0, 1, 2];
    var t = pick(bag);
    if (t === 0) return genGrid(level);
    if (t === 1) return genLink(level);
    if (t === 2) return genRatio(level);
    return genGauge(level);
  }

  /* 타임어택 — 캠페인 ①~④에서 함정 문제를 뺀 14문항을 무작위로 */
  function taPool() {
    var out = [];
    STAGES.slice(0, 4).forEach(function (st) {
      st.rounds.forEach(function (r) {
        if (r.steps.length === 1 && r.steps[0].type !== 'stamp') out.push(r);
      });
    });
    return shuffle(out);
  }

  global.PROB = {
    GAME: GAME, CODES: CODES, STAGES: STAGES, TOTAL: TOTAL,
    lanesOf: lanesOf, diceCells: diceCells, diceLanes: diceLanes,
    genRound: genRound, taPool: taPool, shuffle: shuffle
  };
})(window);
