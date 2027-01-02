/* ==========================================================================
   arcade/g2/unit8-prob/js/data.js — 「사건 분기 터널 · 확률 팩트체크 관제소」
   중2 수학 Ⅷ단원 · 경우의 수와 확률
   --------------------------------------------------------------------------
   설계 원본: arcade/docs/grade2-plan.md §1장(공통 기준) · §3.8(Ⅷ단원)
   · 5스테이지 17문항 — §3.8 문제표의 수치·정답·대표 오답·오개념·피드백을 그대로 쓴다(2단계 도전).
   · 1단계(쉬움)는 EASY 사본 15문항(⑤ 보스 2문항) — 합의 법칙·곱의 법칙 기본(겹치지 않는 배수),
     주사위/동전/카드 한 번 뽑기 확률, 확률 0과 1의 경계·간단한 1−p 개념 확인 위주입니다.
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
    'case-miss': {
      label: '경우를 빠뜨리거나 겹쳐 셈',
      note: '조건에 맞는 칸을 빠짐없이, 겹치지 않게 세요.',
      line: '오늘은 <b>조건에 맞는 칸만 빠짐없이 센다</b>는 것만 확인해 주세요.'
    },
    'prob-boundary': {
      label: '확률 0과 1의 경계를 헷갈림',
      note: '확률은 0 이상 1 이하예요. 0도 1도 확률이에요.',
      line: '오늘은 <b>확률은 0 이상 1 이하, 0도 1도 확률</b>이라는 것만 짚어 주세요.'
    },
    /* 운영 코드 — 오개념이 아니라 시간 초과를 따로 센다 */
    'time-out': {
      label: '시간 초과로 판단 못 함',
      note: '시간이 다 되기 전에 갈림길을 골라야 해요.',
      line: '오늘은 <b>손이 늦은 학생</b>에게 또는·그리고 기준을 한 줄로 알려 주세요.'
    }
  };

  /* ------------------------------------------------------------- 표기 도구 */
  /* 숫자 뒤 '로/으로' — 끝자리 읽기 기준. '일'(ㄹ)→1로, '칠'(ㄹ)→7로, '팔'(ㄹ)→8로처럼
     받침 ㄹ 뒤에는 '로', '삼'(ㅁ)→3으로 · '육'(ㄱ)→6으로 · '십'(ㅂ)→10으로처럼 그 밖의
     받침 뒤에만 '으로'를 붙인다. */
  function euroP(n) {
    var d = Math.abs(parseInt(n, 10)) % 10;
    return [0, 3, 6].indexOf(d) >= 0 ? '으로' : '로';
  }
  /* 한글 말 뒤 주격 조사 '이/가' — 마지막 글자에 받침이 없으면 '가' */
  function subj(s) {
    s = String(s);
    var code = s.charCodeAt(s.length - 1);
    if (code < 0xAC00 || code > 0xD7A3) return '이';
    return ((code - 0xAC00) % 28 === 0) ? '가' : '이';
  }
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
                sub: '주장: 첫 번째 1/5 < 마지막 1/5',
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

  /* ================================================== 1단계(쉬움) — 개념 확인
     P2님 기준 "어려운 문제보다 쉽게 개념 확인하는 정도의 문제"에 맞춘 사본.
     · ① 경우 세기: 주사위 한 개·동전 한 개·1~6 카드 중 짝수/3의 배수 (36칸 묶음·소수 판별은 2단계)
     · ② 분기 잇기: 겹치지 않는 배수 '또는'(3+2=5), 2×3 곱셈 두 문제 — 기본 숫자만
     · ③ 확률의 뜻: 주사위 짝수 1/2 · 동전 앞면 1/2 · 1~5 카드 중 짝수 2/5
     · ④ 확률의 성질: 1−0.2=0.8 게이지, 확률 0(일어날 수 없음) 승인, 1.2 적발 — 0과 1의 경계
     · ⑤ 보스: 2문항 — 주사위 3의 배수 1/3 승인 · 흰 공 2/5와 2/3 적발 (보스 체력 2) */
  var EASY = {
    /* ================================================================ ① */
    0: {
      minutes: '3분',
      tip: '칸을 탭하면 초록으로 켜집니다. 조건에 맞는 칸만 빠짐없이 고르고 <b>세기 완료</b>를 누르세요.',
      recap: '경우의 수는 칸을 하나씩 짚어 세는 것. 조건에 맞는 칸만 빠뜨리지 않게 셉니다.',
      rounds: [
        {
          q: '주사위 한 개를 던질 때 나오는 경우의 수',
          steps: [{
            type: 'grid', ask: '주사위 한 개를 던질 때 나오는 경우의 수 — 해당하는 칸을 모두 고르세요',
            cols: 6, rows: 1,
            cells: [cell('1', 1), cell('2', 1), cell('3', 1), cell('4', 1), cell('5', 1), cell('6', 1)],
            code: 'case-miss',
            note: '1부터 6까지 여섯 가지예요.',
            steps: '1 · 2 · 3 · 4 · 5 · 6  →  6가지'
          }]
        },
        {
          q: '동전 한 개를 던질 때 나오는 경우의 수',
          steps: [{
            type: 'grid', ask: '동전 한 개를 던질 때 나오는 경우의 수 — 두 칸을 모두 고르세요',
            cols: 2, rows: 1,
            cells: [cell('앞면', 1), cell('뒷면', 1)],
            code: 'case-miss',
            note: '동전 한 개는 앞면·뒷면, 두 가지예요.',
            steps: '앞면 · 뒷면  →  2가지'
          }]
        },
        {
          q: '1~6 카드 중 짝수가 나오는 경우의 수',
          steps: [{
            type: 'grid', ask: '1~6 카드 중 짝수가 나오는 경우의 수 — 짝수 칸만 고르세요',
            cols: 3, rows: 2,
            cells: [cell('1', 0), cell('2', 1), cell('3', 0), cell('4', 1), cell('5', 0), cell('6', 1)],
            code: 'case-miss',
            note: '짝수는 2·4·6 세 가지예요.',
            steps: '2 · 4 · 6  →  3가지'
          }]
        },
        {
          q: '1~6 카드 중 3의 배수가 나오는 경우의 수',
          steps: [{
            type: 'grid', ask: '1~6 카드 중 3의 배수가 나오는 경우의 수 — 3의 배수 칸만 고르세요',
            cols: 3, rows: 2,
            cells: [cell('1', 0), cell('2', 0), cell('3', 1), cell('4', 0), cell('5', 0), cell('6', 1)],
            code: 'case-miss',
            note: '3의 배수는 3·6 두 가지예요.',
            steps: '3 · 6  →  2가지'
          }]
        }
      ]
    },

    /* ================================================================ ② */
    1: {
      minutes: '3분',
      text: '터널이 두 갈래로 갈라졌습니다. 문제의 <b>또는</b>과 <b>그리고</b>를 읽고, 두 길을 <b>이어 붙일지(합)</b> <b>직렬로 연결할지(곱)</b> 고르세요. 잘못 고르면 길이 끊기고 티켓이 떨어집니다.',
      tip: "'또는'이 보이면 이어 붙이기, '그리고'·'연속해서'가 보이면 직렬 연결이에요.",
      recap: '또는은 더하기, 그리고는 곱하기. 두 규칙만 손에 남으면 이 단원의 절반입니다.',
      rounds: [
        {
          q: '1~10 중 3의 배수 또는 5의 배수',
          steps: [{
            type: 'link',
            ask: '1~10 중 3의 배수 <b>또는</b> 5의 배수가 나오는 경우의 수 — 두 갈림길을 어떻게 잇나요?',
            a: { n: 3, label: '3의 배수', items: '3 · 6 · 9' },
            b: { n: 2, label: '5의 배수', items: '5 · 10' },
            op: '+', result: '5가지',
            code: 'or-and-mix',
            note: "'또는'은 두 경우를 더해요. 3+2=5.",
            steps: '3 + 2 = 5가지 (3·6·9·5·10)'
          }]
        },
        {
          q: '상의 2벌, 하의 3벌로 만드는 옷차림',
          steps: [{
            type: 'link',
            ask: '상의 2벌 <b>그리고</b> 하의 3벌로 만들 수 있는 옷차림 — 두 통로를 어떻게 지나나요?',
            a: { n: 2, label: '상의 2벌', items: '티 · 셔츠' },
            b: { n: 3, label: '하의 3벌', items: '청바지 · 반바지 · 치마' },
            op: '×', result: '6가지',
            code: 'or-and-mix',
            note: "'그리고'는 곱해요. 2×3=6.",
            steps: '2 × 3 = 6가지'
          }]
        },
        {
          q: 'A→B 2길, B→C 3길로 가는 방법',
          steps: [{
            type: 'link',
            ask: 'A에서 B까지 2길, B에서 C까지 3길 — A에서 C까지 가는 방법은?',
            a: { n: 2, label: 'A→B 2길', items: '숲길 · 다리' },
            b: { n: 3, label: 'B→C 3길', items: '계단 · 골목 · 엘리베이터' },
            op: '×', result: '6가지',
            code: 'or-and-mix',
            note: '연속해서 지나면 곱해요. 2×3=6.',
            steps: '2 × 3 = 6가지'
          }]
        }
      ]
    },

    /* ================================================================ ③ */
    2: {
      minutes: '3분',
      tip: '분자·분모 슬롯을 먼저 탭하고 숫자 카드를 탭하세요. 분자에는 사건의 경우, 분모에는 전체 경우를 올려요.',
      rounds: [
        {
          q: '주사위에서 짝수가 나올 확률',
          steps: [{
            type: 'ratio',
            ask: '주사위에서 짝수가 나올 확률 — 짝수 칸 3개를 전체 6칸 위에 올리세요',
            total: 6, hit: 3, cols: 6,
            lanes: lanesOf(6, [2, 4, 6]),
            answer: [1, 2], pad: [1, 2, 3, 6],
            code: 'prob-num-denom',
            note: '짝수는 2·4·6 세 가지, 전체는 6가지예요. 3/6 = 1/2.',
            steps: '3 ÷ 6 = 1/2'
          }]
        },
        {
          q: '동전 한 개를 던져 앞면이 나올 확률',
          steps: [{
            type: 'ratio',
            ask: '동전 한 개를 던져 앞면이 나올 확률 — 앞면 한 칸을 전체 2칸 위에 올리세요',
            total: 2, hit: 1, cols: 2,
            lanes: lanesOf(2, [1], ['앞면', '뒷면']),
            answer: [1, 2], pad: [1, 2, 3, 4],
            code: 'prob-num-denom',
            note: '전체는 앞면·뒷면 두 가지, 앞면은 한 가지예요. 1/2.',
            steps: '1 ÷ 2 = 1/2'
          }]
        },
        {
          q: '1~5 카드 중 짝수가 나올 확률',
          steps: [{
            type: 'ratio',
            ask: '1~5 카드 중 짝수가 나올 확률 — 짝수 칸 2개를 전체 5칸 위에 올리세요',
            total: 5, hit: 2, cols: 5,
            lanes: lanesOf(5, [2, 4]),
            answer: [2, 5], pad: [1, 2, 3, 5],
            code: 'prob-num-denom',
            note: '짝수는 2·4 두 가지, 전체는 5가지예요. 2/5.',
            steps: '2 ÷ 5 = 2/5'
          }]
        }
      ]
    },

    /* ================================================================ ④ */
    3: {
      minutes: '4분',
      rounds: [
        {
          q: '어떤 일이 일어날 확률이 0.2일 때, 일어나지 않을 확률',
          steps: [{
            type: 'gauge',
            ask: '어떤 일이 일어날 확률이 0.2일 때, <b>일어나지 않을</b> 확률 — 게이지를 밀어 맞추세요',
            p: 0.2, target: 0.8,
            code: 'complement-flip',
            note: '여사건은 1 − 0.2 = 0.8이에요.',
            steps: '1 − 0.2 = 0.8'
          }]
        },
        {
          q: '확률이 0인 보고서',
          steps: [{
            type: 'stamp',
            ask: '보고서의 확률이 될 수 있는 값인지 판정하고 도장을 찍으세요',
            claim: {
              head: '확률 보고서 · 제 13호',
              line: '주사위 한 개에서 7이 나올 확률은 0이다.',
              sub: '관제소 기준: 0 ≤ P(A) ≤ 1',
              verdict: 'true'
            },
            code: 'prob-boundary',
            note: '7은 나올 수 없으니 경우가 0가지예요. 0도 확률입니다.',
            steps: '7은 나올 수 없음  →  0가지 ÷ 6가지 = 0  →  승인'
          }]
        },
        {
          q: '확률이 1.2인 보고서',
          steps: [{
            type: 'stamp',
            ask: '보고서의 확률이 될 수 있는 값인지 판정하고 도장을 찍으세요',
            claim: {
              head: '확률 보고서 · 제 14호',
              line: '어떤 사건이 일어날 확률은 1.2이다.',
              sub: '관제소 기준: 0 ≤ P(A) ≤ 1',
              verdict: 'forged'
            },
            code: 'prob-range',
            note: '확률은 0 이상 1 이하예요. 1.2는 있을 수 없어요.',
            steps: '0 ≤ P(A) ≤ 1  →  1.2는 확률이 아니다'
          }]
        }
      ]
    },

    /* ================================================================ ⑤ */
    4: {
      name: '보스 · 팩트체크', short: '팩트체크',
      concept: '전체 경우를 세고 <b>(사건의 경우) ÷ (전체 경우)</b>로 확률을 만든 보고서만 <b>승인</b>이에요.',
      text: '터널 끝 <b>팩트체크 관제소</b>. 심사관이 확률 보고서 두 장을 밀어 넣습니다. 확률을 직접 만들어 보고, 보고서가 맞는지 <b>도장</b>으로 판정하세요.',
      tip: '확률은 (사건의 경우) ÷ (전체 경우). 전체를 먼저 세는 것이 먼저예요.',
      recap: '전체 경우를 세고, 사건의 경우를 분자에, 전체를 분모에. 이 순서면 보고서 검인은 어렵지 않아요.',
      minutes: '3분',
      rounds: [
        {
          q: '주사위 한 개에서 3의 배수가 나올 확률',
          steps: [
            {
              type: 'ratio',
              ask: '주사위 한 개에서 3의 배수가 나올 확률 — 3·6 두 칸을 전체 6칸 위에 올리세요',
              total: 6, hit: 2, cols: 6,
              lanes: lanesOf(6, [3, 6]),
              answer: [1, 3], pad: [1, 2, 3, 6],
              code: 'prob-num-denom',
              note: '3의 배수는 3·6 두 가지, 전체는 6가지예요. 2/6 = 1/3.',
              steps: '2 ÷ 6 = 1/3'
            },
            {
              type: 'stamp',
              ask: '이 보고서를 승인할까요, 적발할까요?',
              claim: {
                head: '확률 보고서 · 제 15호',
                line: '주사위 한 개에서 3의 배수가 나올 확률 = 2/6 = 1/3',
                sub: '주장: 전체 6가지 중 2가지',
                verdict: 'true'
              },
              code: 'prob-num-denom',
              note: '2가지 ÷ 6가지 = 1/3. 이 보고서는 맞습니다.',
              steps: '2 / 6 = 1/3  →  승인'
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
                head: '확률 보고서 · 제 16호',
                line: '흰 공이 나올 확률 = 2/3',
                sub: '주장: 흰 2개 ÷ 검은 3개',
                verdict: 'forged'
              },
              code: 'count-vs-rate',
              note: '분모는 흰 공이 아니라 전체 공 5개예요.',
              steps: '2 / 5  ≠  2 / 3  →  적발'
            }
          ]
        }
      ]
    }
  };

  var LEVELS = [
    { id: 1, name: '1단계', tag: '쉬움', note: '개념 확인 문항 · 제한 시간 1.5배 · 터널 한 칸 더 · 보스 2문항' },
    { id: 2, name: '2단계', tag: '도전', note: '기존 문항 · 원래 제한 시간 · 터널 4칸 · 보스 3문항' }
  ];

  function makeEasy(st, i) {
    var e = EASY[i];
    if (!e) return st;
    var out = {};
    Object.keys(st).forEach(function (k) { out[k] = st[k]; });
    ['name', 'short', 'concept', 'text', 'tip', 'recap', 'minutes', 'rounds'].forEach(function (k) {
      if (e[k] !== undefined) out[k] = e[k];
    });
    out.easyOf = i;
    return out;
  }

  var STAGES_EASY = STAGES.map(makeEasy);
  function stagesFor(lv) { return lv === 1 ? STAGES_EASY : STAGES; }
  function levelInfo(lv) { return LEVELS[lv === 1 ? 0 : 1]; }

  var TOTAL = 0;
  STAGES.forEach(function (st) { TOTAL += st.rounds.length; });

  /* ==================================================== 무한·타임어택 생성 */
  function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  /* 숫자 카드 네 장 — 겹치지 않는 양수로 채운다(예: 8장 중 4장에서 4가 두 번 들어가던 문제) */
  function pad4(base, extras) {
    var out = [], i;
    for (i = 0; i < base.length; i++) if (base[i] > 0 && out.indexOf(base[i]) < 0) out.push(base[i]);
    for (i = 0; i < extras.length && out.length < 4; i++) if (extras[i] > 0 && out.indexOf(extras[i]) < 0) out.push(extras[i]);
    var k = 1;
    while (out.length < 4) { if (out.indexOf(k) < 0) out.push(k); k++; }
    return out;
  }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  /* R9: 확률의 답은 기약분수로 통일한다 — 2/4·4/6·4/10을 그대로 두지 않고 gcd로 약분 */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a || 1; }

  /* grid — 빠짐없이 세기 (easy=true 이면 1단계용: 주사위 한 개·동전 한 개·1~6 짝수/3의 배수) */
  function genGrid(level, easy) {
    var mode = easy ? ri(0, 3) : ri(0, level >= 1 ? 3 : 1), N, okList, ask, code, note, steps, cells, cols, rows;
    if (easy) {
      if (mode === 0) {
        ask = '주사위 한 개를 던질 때 나오는 경우의 수 — 해당하는 칸을 모두 고르세요';
        code = 'case-miss'; note = '1부터 6까지 여섯 가지예요.';
        steps = '1·2·3·4·5·6 → 6가지';
        cells = lanesOf(6, [1, 2, 3, 4, 5, 6]).map(function (l) { return cell(l.label, 1); });
        cols = 6; rows = 1;
      } else if (mode === 1) {
        ask = '동전 한 개를 던질 때 나오는 경우의 수 — 두 칸을 모두 고르세요';
        code = 'case-miss'; note = '동전 한 개는 앞면·뒷면, 두 가지예요.';
        steps = '앞면·뒷면 → 2가지';
        cells = [cell('앞면', 1), cell('뒷면', 1)];
        cols = 2; rows = 1;
      } else if (mode === 2) {
        ask = '1~6 카드 중 짝수가 나오는 경우의 수 — 짝수 칸만 고르세요';
        code = 'case-miss'; note = '짝수는 2·4·6 세 가지예요.';
        steps = '2·4·6 → 3가지';
        cells = lanesOf(6, [2, 4, 6]).map(function (l) { return cell(l.label, l.ok); });
        cols = 3; rows = 2;
      } else {
        ask = '1~6 카드 중 3의 배수가 나오는 경우의 수 — 3의 배수 칸만 고르세요';
        code = 'case-miss'; note = '3의 배수는 3·6 두 가지예요.';
        steps = '3·6 → 2가지';
        cells = lanesOf(6, [3, 6]).map(function (l) { return cell(l.label, l.ok); });
        cols = 3; rows = 2;
      }
      return {
        q: ask.replace(/ —.*$/, ''),
        steps: [{ type: 'grid', ask: ask, cols: cols, rows: rows, cells: cells, code: code, note: note, steps: steps }]
      };
    }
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
      code = 'total-cases-miss'; note = k + '의 배수는 ' + okList.join('·') + euroP(okList[okList.length - 1]) + ' ' + okList.length + '가지예요.';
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

  /* link — 또는 / 그리고 (easy=true 이면 1단계용: 작은 수 2×3·3+2) */
  function genLink(level, easy) {
    var t = ri(0, 2);
    if (easy) {
      if (t === 0) {
        var ea = ri(2, 3), eb = ri(2, 3);
        return {
          q: '상의 ' + ea + '벌, 하의 ' + eb + '벌',
          steps: [{
            type: 'link', ask: '상의 ' + ea + '벌 <b>그리고</b> 하의 ' + eb + '벌로 만드는 옷차림 — 두 통로를 어떻게 지나나요?',
            a: { n: ea, label: '상의 ' + ea + '벌', items: ['티', '셔츠', '맨투맨'].slice(0, ea).join(' · ') },
            b: { n: eb, label: '하의 ' + eb + '벌', items: ['청바지', '반바지', '치마'].slice(0, eb).join(' · ') },
            op: '×', result: (ea * eb) + '가지', code: 'or-and-mix',
            note: "'그리고'는 곱해요. " + ea + '×' + eb + '=' + (ea * eb) + '.',
            steps: ea + ' × ' + eb + ' = ' + (ea * eb) + '가지'
          }]
        };
      }
      if (t === 1) {
        var ep = pick([[3, 5, 10], [3, 4, 10], [4, 5, 10], [2, 5, 9]]);
        var EA = multiples(ep[2], ep[0]), EB = multiples(ep[2], ep[1]);
        return {
          q: '1~' + ep[2] + ' 중 ' + ep[0] + '의 배수 또는 ' + ep[1] + '의 배수',
          steps: [{
            type: 'link', ask: '1~' + ep[2] + ' 중 ' + ep[0] + '의 배수 <b>또는</b> ' + ep[1] + '의 배수 — 두 갈림길을 어떻게 잇나요?',
            a: { n: EA.length, label: ep[0] + '의 배수', items: EA.join(' · ') },
            b: { n: EB.length, label: ep[1] + '의 배수', items: EB.join(' · ') },
            op: '+', result: (EA.length + EB.length) + '가지', code: 'or-and-mix',
            note: "'또는'은 두 경우를 더해요. " + EA.length + '+' + EB.length + '=' + (EA.length + EB.length) + '.',
            steps: EA.length + ' + ' + EB.length + ' = ' + (EA.length + EB.length) + '가지'
          }]
        };
      }
      var ex = ri(2, 3), ey = ri(2, 3);
      return {
        q: 'A→B ' + ex + '길, B→C ' + ey + '길',
        steps: [{
          type: 'link', ask: 'A에서 B까지 ' + ex + '길, B에서 C까지 ' + ey + '길 — A에서 C까지 가는 방법은?',
          a: { n: ex, label: 'A→B ' + ex + '길', items: ['숲길', '다리', '터널'].slice(0, ex).join(' · ') },
          b: { n: ey, label: 'B→C ' + ey + '길', items: ['계단', '골목', '엘리베이터'].slice(0, ey).join(' · ') },
          op: '×', result: (ex * ey) + '가지', code: 'or-and-mix',
          note: '연속해서 지나면 곱해요. ' + ex + '×' + ey + '=' + (ex * ey) + '.',
          steps: ex + ' × ' + ey + ' = ' + (ex * ey) + '가지'
        }]
      };
    }
    if (t === 0) {
      var a = ri(2, 4), b = ri(2, 3);
      return {
        q: '상의 ' + a + '벌, 하의 ' + b + '벌',
        steps: [{
          type: 'link', ask: '상의 ' + a + '벌 <b>그리고</b> 하의 ' + b + '벌로 만드는 옷차림 — 두 통로를 어떻게 지나나요?',
          a: { n: a, label: '상의 ' + a + '벌', items: ['티', '셔츠', '맨투맨', '가디건'].slice(0, a).join(' · ') },
          b: { n: b, label: '하의 ' + b + '벌', items: ['청바지', '반바지', '치마'].slice(0, b).join(' · ') },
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
        a: { n: x, label: 'A→B ' + x + '길', items: ['숲길', '다리', '터널', '강변길'].slice(0, x).join(' · ') },
        b: { n: y, label: 'B→C ' + y + '길', items: ['계단', '골목', '엘리베이터'].slice(0, y).join(' · ') },
        op: '×', result: (x * y) + '가지', code: 'or-and-mix',
        note: '연속해서 지나면 곱해요. ' + x + '×' + y + '=' + (x * y) + '.',
        steps: x + ' × ' + y + ' = ' + (x * y) + '가지'
      }]
    };
  }

  /* ratio — 확률 카드 (easy=true 이면 1단계용: 주사위 짝수·동전 앞면·1~5 카드 짝수) */
  function genRatio(level, easy) {
    var t = ri(0, 2);
    if (easy) {
      if (t === 0) {
        return {
          q: '주사위에서 짝수가 나올 확률',
          steps: [{
            type: 'ratio', ask: '주사위에서 짝수가 나올 확률 — 짝수 칸 3개를 전체 6칸 위에 올리세요',
            total: 6, hit: 3, cols: 6, lanes: lanesOf(6, [2, 4, 6]),
            answer: [1, 2], pad: [1, 2, 3, 6],
            code: 'prob-num-denom',
            note: '짝수는 2·4·6 세 가지, 전체는 6가지예요. 3/6 = 1/2.',
            steps: '3 ÷ 6 = 1/2'
          }]
        };
      }
      if (t === 1) {
        return {
          q: '동전 한 개를 던져 앞면이 나올 확률',
          steps: [{
            type: 'ratio', ask: '동전 한 개를 던져 앞면이 나올 확률 — 앞면 한 칸을 전체 2칸 위에 올리세요',
            total: 2, hit: 1, cols: 2, lanes: lanesOf(2, [1], ['앞면', '뒷면']),
            answer: [1, 2], pad: [1, 2, 3, 4],
            code: 'prob-num-denom',
            note: '전체는 앞면·뒷면 두 가지, 앞면은 한 가지예요. 1/2.',
            steps: '1 ÷ 2 = 1/2'
          }]
        };
      }
      var eN = pick([4, 5]);
      var eOk = [];
      for (var ei = 2; ei <= eN; ei += 2) eOk.push(ei);
      /* R9: 2/4를 그대로 두지 않고 기약분수(1/2)로 — 패드에도 약분 전·후 숫자를 모두 둔다 */
      var eG = gcd(eOk.length, eN), eRn = eOk.length / eG, eRd = eN / eG;
      return {
        q: '1~' + eN + ' 카드 중 짝수가 나올 확률',
        steps: [{
          type: 'ratio', ask: '1~' + eN + ' 카드 중 짝수가 나올 확률 — 짝수 칸 ' + eOk.length + '개를 전체 ' + eN + '칸 위에 올리세요',
          total: eN, hit: eOk.length, cols: eN, lanes: lanesOf(eN, eOk),
          answer: [eRn, eRd], pad: pad4([eRn, eRd], [eOk.length, eN, 3]),
          code: 'prob-num-denom',
          note: '짝수는 ' + eOk.join('·') + ' ' + eOk.length + '가지, 전체는 ' + eN + '가지예요.' + (eG > 1 ? ' ' + eOk.length + '/' + eN + ' = ' + eRn + '/' + eRd + '.' : ''),
          steps: eOk.length + ' ÷ ' + eN + ' = ' + eRn + '/' + eRd
        }]
      };
    }
    if (t === 0) {
      var k = pick([3, 4, 5]), ok = [], i;
      for (i = k; i <= 6; i++) ok.push(i);
      /* R9: 4/6·3/6·2/6을 기약분수(2/3·1/2·1/3)로 통일하고, 패드에는 약분 전 숫자도 남긴다 */
      var g0 = gcd(ok.length, 6), r0n = ok.length / g0, r0d = 6 / g0;
      return {
        q: '주사위에서 ' + k + ' 이상이 나올 확률',
        steps: [{
          type: 'ratio', ask: '주사위에서 ' + k + ' 이상이 나올 확률 — 사건 칸을 분자에 올리세요',
          total: 6, hit: ok.length, cols: 6, lanes: lanesOf(6, ok),
          answer: [r0n, r0d], pad: pad4([r0n, r0d], [ok.length, 6, r0d + 1, 12]),
          code: 'prob-num-denom',
          note: k + ' 이상은 ' + ok.join('·') + euroP(ok[ok.length - 1]) + ' ' + ok.length + '가지, 전체 6가지예요. ' + ok.length + '/6 = ' + r0n + '/' + r0d + '.',
          steps: ok.length + ' ÷ 6 = ' + r0n + '/' + r0d
        }]
      };
    }
    if (t === 1) {
      var c = pick([1, 2, 3]);
      var lab = ['앞앞', '앞뒤', '뒤앞', '뒤뒤'];
      return {
        q: '동전 두 개 — ' + lab[c - 1] + subj(lab[c - 1]) + ' 나올 확률',
        steps: [{
          type: 'ratio', ask: '동전 두 개를 던져 ' + lab[c - 1] + subj(lab[c - 1]) + ' 나올 확률 — 네 칸 중 한 칸이에요',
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
    /* R9: 2/8·4/10 같은 미약분 분수를 기약분수(1/4·2/5)로 통일 — 패드에 약분 전 숫자도 남긴다 */
    var nG = gcd(hit, N), nR = hit / nG, nD = N / nG;
    var cardFrac = nR + '/' + nD;
    return {
      q: '카드 ' + N + '장 중 ' + hit + '장이 당첨',
      steps: [{
        type: 'ratio', ask: '카드 ' + N + '장 중 ' + hit + '장이 당첨 — 당첨될 확률을 카드로 만드세요',
        total: N, hit: hit, cols: N > 6 ? 5 : N,
        lanes: lanesOf(N, (function () { var o = []; for (var j = 1; j <= hit; j++) o.push(j); return o; })()),
        answer: [nR, nD], pad: pad4([nR, nD], [hit, N, N - hit, hit + 1, N - 1, hit * 2, N + 2]),
        code: 'count-vs-rate',
        note: '전체 ' + N + '장 중 ' + hit + '장이에요. ' + hit + '/' + N + (nG > 1 ? ' = ' + cardFrac : '') + '.',
        steps: hit + ' ÷ ' + N + ' = ' + cardFrac
      }]
    };
  }

  /* gauge — 여사건 (easy=true 이면 1단계용: 0.1~0.3만) */
  function genGauge(level, easy) {
    var p = easy ? ri(1, 3) / 10 : ri(1, 4) / 10;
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

  function genRound(level, easy) {
    if (easy) {
      var eb = [0, 1, 1, 2, 3];
      var et = pick(eb);
      if (et === 0) return genGrid(0, true);
      if (et === 1) return genLink(0, true);
      if (et === 2) return genRatio(0, true);
      return genGauge(0, true);
    }
    var bag = level >= 2 ? [0, 0, 1, 1, 2, 2, 3] : level === 1 ? [0, 1, 1, 2, 3] : [0, 1, 2];
    var t = pick(bag);
    if (t === 0) return genGrid(level);
    if (t === 1) return genLink(level);
    if (t === 2) return genRatio(level);
    return genGauge(level);
  }

  global.PROB = {
    GAME: GAME, CODES: CODES, STAGES: STAGES, STAGES_EASY: STAGES_EASY, TOTAL: TOTAL,
    stagesFor: stagesFor, levelInfo: levelInfo, levels: LEVELS,
    lanesOf: lanesOf, diceCells: diceCells, diceLanes: diceLanes,
    genRound: genRound, shuffle: shuffle
  };
})(window);
