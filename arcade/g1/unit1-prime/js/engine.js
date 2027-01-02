/* ==========================================================================
   1단원 · 소인수분해 — 소수 칼날 · 슬라이스 (Prime Blade)
   engine.js — 실시간 슬라이스 액션. 수정이 공중으로 솟고, 소수 칼날로 직접 벤다.
   · 조작: 마우스/터치 스와이프 · 숫자키 1~5 로 칼날 교체 · 방향키+Enter 키보드 플레이
   · 규칙: 나누어떨어지는 소수로 베면 수정이 갈라지고 남은 수가 다시 솟는다
   · 함정: 금빛 소수 수정·1 수정은 베면 안 된다 (통과 보너스)
   · 보스: 거대 수정의 방패 코어를 제한 시간 안에 소수 칼날로 연달아 벤다
   ========================================================================== */
(function (global) {
  'use strict';

  var D = global.Unit1Data;
  /* [R5-E] 스크립트 하나가 캐시 불일치·네트워크로 빠지면 D.MISS 참조에서
     IIFE 전체가 죽어 버튼까지 무반응이 됐다. 문항 데이터(data.js)가 없으면
     플레이 자체가 불가능하니 이유를 화면에 남기고, 저장·소리만 빠졌으면
     무음·메모리 저장으로라도 게임은 계속되게 한다. */
  if (!D || !D.MISS || !D.STAGES || !D.STAGES.length) {
    try {
      var bootMsg = document.querySelector('#title-best');
      if (bootMsg) bootMsg.textContent = '게임 데이터를 불러오지 못했어요 — 새로고침해 주세요.';
    } catch (e) {}
    return;
  }
  var MISS = D.MISS;
  var SAVE = global.ArcadeSave;
  if (!SAVE || !SAVE.key || !SAVE.read || !SAVE.write) {
    var memSave = {};
    SAVE = {
      key: function (unit, id) { return 'arcade.' + unit + '.' + id + '.save'; },
      read: function (k, defaults) {
        return memSave[k] ? JSON.parse(JSON.stringify(memSave[k]))
          : (defaults === undefined ? null : JSON.parse(JSON.stringify(defaults)));
      },
      write: function (k, obj) { memSave[k] = JSON.parse(JSON.stringify(obj)); return true; },
      reset: function (k) { delete memSave[k]; return true; },
      nowIso: function () { return new Date().toISOString(); }
    };
  }
  var SFX = global.SFX;
  if (!SFX || !SFX.play) {
    SFX = {
      play: function () {}, unlock: function () {}, bgm: function () {},
      enabled: function () { return false; },
      setEnabled: function () { return false; },
      toggle: function () { return false; }
    };
  }
  var Art = global.Unit1Art;

  var SAVE_KEY = SAVE.key(1, 'prime-merge');
  /* 세이브 v3 — 1단계(쉬움)·2단계(도전)의 진행(stageLv)·완주(clearedLv)·
     스테이지 최고(bestLv)를 단계별로 나눠 저장한다. 1단계에서 깬 스테이지가
     2단계 '이어하기'로 넘어오거나 1단계 기록이 2단계 기록을 가리지 않게.
     타임어택·무한·챌린지 기록과 오개념 누적은 두 단계가 함께 쓴다.
     v2(평면 stage·cleared·best)는 골라 둔 단계 자리로 옮겨 온다.
     허브(arcade/g1)가 읽는 평면 stage·cleared·best는 두 단계를 합친 요약이다. */
  var SAVE_VERSION = 3;
  /* [R9] 손상 저장값 상한 — 1e15·'9e99'·'99999999999' 같은 값이 화면·저장에 그대로 남지 않게
     정상 플레이(최고 수만 점·콤보 수십·시간 6시간 미만)는 닿지 않는 선에서 자른다 */
  var SCORE_CAP = 9999999, COMBO_CAP = 9999, WAVES_CAP = 9999, MISS_CAP = 9999, ELAPSED_CAP = 21600000;
  /* [R9] 저장값은 자기 키(hasOwnProperty)만 읽는다 — '__proto__'·'constructor'·'hasOwnProperty'
     열쇠가 섞여도 진행·기록으로 새지 않게 */
  function own(o, k) { return !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k); }
  /* 키 순서와 무관한 비교용 문자열 — 정제 결과가 저장된 원본과 같은지(즉시 재저장 필요 여부) 판단 */
  function stableStr(v) {
    if (v === undefined) return 'null';
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(stableStr).join(',') + ']';
    return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + stableStr(v[k]); }).join(',') + '}';
  }
  function blankBest() { return { score: 0, grade: '', accuracy: 0, combo: 0, stage: 0 }; }
  var DEFAULTS = {
    version: SAVE_VERSION,
    level: 1,                 /* 기본 난이도는 1단계(쉬움) — 사용자가 직접 고른 값만 levelPicked로 기억한다 */
    levelPicked: false,       /* 타이틀 칩을 눌러 직접 고른 적이 있는지 */
    stageLv: { '1': 0, '2': 0 },
    clearedLv: { '1': false, '2': false },
    bestLv: { '1': blankBest(), '2': blankBest() },
    stage: 0,                 /* 허브 요약 — 두 단계 중 더 나아간 진행도 */
    cleared: false,           /* 허브 요약 — 둘 중 하나라도 완주하면 true */
    best: blankBest(),        /* 허브 요약 — 두 단계 중 높은 캠페인 최고 기록 */
    timeattack: { score: 0, grade: '', accuracy: 0, played: false },   /* [R9] played — 0점으로 끝난 한 판도 기록 */
    endless: { score: 0, grade: '', waves: 0, accuracy: 0, played: false },
    challenge: { score: 0, grade: '', rounds: 0 },
    misses: {},
    lastPrime: 2,
    updatedAt: '',
    elapsedLv: { '1': 0, '2': 0 }   /* [R9] 단계별 누적 걸린 시간(ms) — 이어하기로 돌아와도 리포트 '걸린 시간'이 이어진다 */
  };
  /* 원본 그대로 읽어 sanitizeSave가 v2(평면)·v3(단계별)를 구분하게 한다 —
     DEFAULTS와 합치면 빈 stageLv가 생겨 v2의 평면 stage를 못 알아본다 */
  var rawStoredSave = SAVE.read(SAVE_KEY, null);
  var save = sanitizeSave(rawStoredSave);
  /* [C4] 저장 복원 방어 — 공통 merge는 typeof만 검사하므로 stage=2.5(STAGES[2.5]=undefined로
     enterStage에서 예외), 음수·소수 점수, 문자열 misses(누적 시 문자열 결합→리포트 NaN)가
     옛 버전·손상된 저장값에서 그대로 들어올 수 있다. 읽을 때마다 범위를 강제한다. */
  /* [R5-E] 화이트리스트 재구성 — 공통 merge는 모르는 키를 그대로 살리므로,
     옛 버전·손상된 저장에 거대한 미지 필드가 있으면 매 saveNow가 용량 초과로
     실패해 기록이 영영 저장되지 않았다. 아는 필드만 골라 새 객체로 만든다. */
  function sanitizeBest(r, dst) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) return dst;
    function num(v, lo, hi) { return (typeof v === 'number' && isFinite(v)) ? Math.min(hi, Math.max(lo, v)) : lo; }
    dst.score = Math.floor(num(own(r, 'score') ? r.score : 0, 0, SCORE_CAP));
    dst.accuracy = num(own(r, 'accuracy') ? r.accuracy : 0, 0, 1);
    if (own(r, 'grade') && ['S', 'A', 'B', 'C'].indexOf(r.grade) >= 0) dst.grade = r.grade;
    dst.combo = Math.floor(num(own(r, 'combo') ? r.combo : 0, 0, COMBO_CAP));
    dst.stage = Math.floor(num(own(r, 'stage') ? r.stage : 0, 0, D.STAGES.length - 1));
    return dst;
  }
  function sanitizeSave(src) {
    var out = JSON.parse(JSON.stringify(DEFAULTS));
    if (!src || typeof src !== 'object' || Array.isArray(src)) return out;
    function num(v, lo, hi) { return (typeof v === 'number' && isFinite(v)) ? Math.min(hi, Math.max(lo, v)) : lo; }
    out.level = (own(src, 'level') && src.level === 2) ? 2 : 1;
    out.levelPicked = own(src, 'levelPicked') && src.levelPicked === true;
    var sl = own(src, 'stageLv') ? src.stageLv : null;
    if (sl && typeof sl === 'object' && !Array.isArray(sl)) {
      var cl = own(src, 'clearedLv') ? src.clearedLv : null;
      var bl = own(src, 'bestLv') ? src.bestLv : null;
      ['1', '2'].forEach(function (k) {
        out.stageLv[k] = Math.floor(num(own(sl, k) ? sl[k] : 0, 0, D.STAGES.length - 1));
        out.clearedLv[k] = !!(cl && own(cl, k) && cl[k] === true);
        out.bestLv[k] = sanitizeBest(bl && own(bl, k) ? bl[k] : null, blankBest());
      });
    } else {
      /* v2 이전 저장 — 골라 둔 단계(기본 1단계) 자리로 옮긴다 */
      var k0 = (out.levelPicked && out.level === 2) ? '2' : '1';
      out.stageLv[k0] = Math.floor(num(own(src, 'stage') ? src.stage : 0, 0, D.STAGES.length - 1));
      out.clearedLv[k0] = own(src, 'cleared') && src.cleared === true;
      out.bestLv[k0] = sanitizeBest(own(src, 'best') ? src.best : null, blankBest());
    }
    ['timeattack', 'endless', 'challenge'].forEach(function (k) {
      var r = own(src, k) ? src[k] : null;
      if (!r || typeof r !== 'object' || Array.isArray(r)) return;
      out[k].score = Math.floor(num(own(r, 'score') ? r.score : 0, 0, SCORE_CAP));
      if (k !== 'challenge') {
        out[k].accuracy = num(own(r, 'accuracy') ? r.accuracy : 0, 0, 1);
        /* [R9] played — 0점으로 끝난 한 판도 기록이다. 점수>0인 옛 저장값은 한 판 한 것으로 본다 */
        out[k].played = (own(r, 'played') && r.played === true) || out[k].score > 0;
      }
      /* [R9] 0점에는 등급 없음 — 점수 0 기록에 등급이 남아 배지로 보이지 않게 */
      if (out[k].score > 0 && own(r, 'grade') && ['S', 'A', 'B', 'C'].indexOf(r.grade) >= 0) out[k].grade = r.grade;
    });
    var endless = (own(src, 'endless') && src.endless && typeof src.endless === 'object' && !Array.isArray(src.endless)) ? src.endless : {};
    var challenge = (own(src, 'challenge') && src.challenge && typeof src.challenge === 'object' && !Array.isArray(src.challenge)) ? src.challenge : {};
    out.endless.waves = Math.floor(num(own(endless, 'waves') ? endless.waves : 0, 0, WAVES_CAP));
    out.challenge.rounds = Math.floor(num(own(challenge, 'rounds') ? challenge.rounds : 0, 0, 5));
    if (own(src, 'misses') && src.misses && typeof src.misses === 'object' && !Array.isArray(src.misses)) {
      Object.keys(src.misses).forEach(function (k) {
        /* [R2-E] 옛 버전·손상된 알 수 없는 코드는 리포트에 올리지 않는다.
           [R9] MISS의 자기 키만 — 'constructor'·'hasOwnProperty'·'__proto__'는 MISS[name]이
           함수로 truthy라 예전 검사를 통과해 기록 객체에 새어 들었다 */
        if (!own(MISS, k) || !own(src.misses, k)) return;
        var v = Math.floor(num(src.misses[k], 0, MISS_CAP));
        if (v > 0) out.misses[k] = v;
      });
    }
    if (own(src, 'lastPrime') && [2, 3, 5, 7, 11].indexOf(src.lastPrime) >= 0) out.lastPrime = src.lastPrime;
    if (own(src, 'updatedAt') && typeof src.updatedAt === 'string') {
      var ua = src.updatedAt.slice(0, 40);
      /* 기록실이 날짜만 잘라 쓰므로 ISO 날짜·시각 모양이고 실제로 읽히는 값만 남긴다 */
      out.updatedAt = (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?([+-]\d{2}:\d{2}|Z)?$/.test(ua) && isFinite(Date.parse(ua))) ? ua : '';
    }
    /* [R9] 단계별 누적 걸린 시간 — 0..6시간 정수만 */
    var el = own(src, 'elapsedLv') && src.elapsedLv && typeof src.elapsedLv === 'object' && !Array.isArray(src.elapsedLv) ? src.elapsedLv : null;
    ['1', '2'].forEach(function (k) {
      out.elapsedLv[k] = Math.floor(num(el && own(el, k) ? el[k] : 0, 0, ELAPSED_CAP));
    });
    /* 허브 요약은 항상 두 단계에서 다시 계산한다 */
    out.stage = Math.max(out.stageLv['1'] || 0, out.stageLv['2'] || 0);
    out.cleared = !!(out.clearedLv['1'] || out.clearedLv['2']);
    out.best = ((out.bestLv['2'].score || 0) > (out.bestLv['1'].score || 0)) ? out.bestLv['2'] : out.bestLv['1'];
    out.version = SAVE_VERSION;
    return out;
  }
  save = sanitizeSave(save);
  /* [R9] 정제한 결과가 저장된 원본과 다르면(상한 넘은 점수·거대 수·문자열·프로토타입 열쇠·범위 밖
     진행도·낡은 형식) 바로 다시 써 둔다 — 화면만 정리되고 저장·허브 요약에는 손상값이 남던 것.
     정상 저장은 키 순서와 무관하게 같으므로 다시 쓰지 않는다(updatedAt 유지) */
  try {
    if (rawStoredSave !== null && rawStoredSave !== undefined &&
        global.localStorage && global.localStorage.getItem(SAVE_KEY) !== null &&
        stableStr(rawStoredSave) !== stableStr(save)) {
      SAVE.write(SAVE_KEY, save);
    }
  } catch (e0) {}

  /* --------------------------------------------------- 난이도 1단계 / 2단계
     기본은 1단계(쉬움) — 칩을 눌러 2단계를 직접 고른 기기만 2단계를 기억한다
     (중1 2단원과 같은 규칙). 1단계는 data.js의 사본(STAGES_EASY)을 써서 문항과 보스 문항까지
     개념 확인 수준으로 낮추고, 2단계는 원본 문항 그대로 둔다. 칼날 판정·점수 배율은 두 단계가 같다. */
  var level = (save.levelPicked && save.level === 2) ? 2 : 1;
  function easyK() { return level === 1 ? 1 : 0; }
  function levelInfo() { return level === 1 ? { name: '1단계', tag: '쉬움' } : { name: '2단계', tag: '도전' }; }
  /* 지금 고른 단계의 진행·기록 — 1단계와 2단계는 따로 쌓인다 */
  function lvKey() { return level === 2 ? '2' : '1'; }
  function progStage() { return clamp(Math.floor(fin(save.stageLv[lvKey()], 0)), 0, D.STAGES.length - 1); }
  function progCleared() { return !!save.clearedLv[lvKey()]; }
  function curBest() { return save.bestLv[lvKey()]; }
  function syncSaveSummary() {
    save.stage = Math.max(save.stageLv['1'] || 0, save.stageLv['2'] || 0);
    save.cleared = !!(save.clearedLv['1'] || save.clearedLv['2']);
    save.best = ((save.bestLv['2'].score || 0) > (save.bestLv['1'].score || 0)) ? save.bestLv['2'] : save.bestLv['1'];
  }
  /* 난이도는 타이틀 칩에서만 바뀌므로, 스테이지 내용은 입장 시점에 고른 단계의 사본으로 집는다 */
  function stagesNow() { return (D.stagesFor ? D.stagesFor(level) : D.STAGES); }
  function stageAt(i) {
    var list = stagesNow();
    return list[clamp(Math.floor(fin(i, 0)), 0, list.length - 1)];
  }
  function stageFlight(st) { return (easyK() && st && st.easy) ? st.easy.flight : fin(st && st.flight, 1.9); }
  function stageGap(st) { return (easyK() && st && st.easy) ? st.easy.gap : fin(st && st.gap, 1.2); }
  function bossTimeOf(st) {
    var base = Math.max(1, fin(st && st.boss && st.boss.time, 18));
    return base + (easyK() && st && st.easy ? (st.easy.bossAdd || 0) : 0);
  }
  /* 인트로·타이틀에 보이는 소요 시간 — 1단계는 체공·간격이 길어 1단계 기준으로 적는다 */
  function stageMinutesText(st) {
    var base = parseInt(String((st && st.minutes) || '3'), 10) || 3;
    return Math.round(easyK() ? base * 1.5 : base) + '분';
  }
  function diffNoteText() {
    return easyK()
      ? '개념 확인 문항(작은 수 · 한 개념씩 보스) · 수정이 천천히 오르고 정점에서 머물러요 · 보스 +5~6초'
      : '원래 문항·속도 그대로 · 빠른 손맛과 도전 · 보스 기존 제한 시간';
  }

  /* --------------------------------------------------------------- helpers */
  function $(s) { return document.querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return !(v >= a) ? a : (v > b ? b : v); } /* NaN도 하한으로 — NaN 전파 차단 */
  function fin(v, d) { return (typeof v === 'number' && isFinite(v)) ? v : d; }
  /* [R6] 클래스 쓰기 단일 창구 — 브라우저는 값이 같아도(예: 없는 'show'를 remove)
     class 속성 변경 레코드를 남긴다. 그래서 MutationObserver가 감시하는 요소
     (토스트·body·화면·일시정지·도움말·오답 카드)에 값이 실제로 달라지지 않는데도
     class를 쓰면, 감시 콜백이 자기 변경을 다시 받아 끝없이 재예약되며 화면이
     멈춘다(2026-12-17 프리즈의 원인). 값이 다를 때만 쓴다. */
  function clsSet(node, name, on) {
    if (!node || !node.classList) return;
    if (node.classList.contains(name) === !!on) return;
    if (on) node.classList.add(name); else node.classList.remove(name);
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function disp(n) { return String(n).replace(/-/g, '−'); }
  /* 숫자 뒤 조사 — 끝자리 읽기의 받침으로 고른다(2=이·5=오 → 는/를/로, 3=삼 → 은/을/으로,
     7=칠·11=십일처럼 ㄹ 받침이면 으로가 아니라 로). 0=영·10=십·100=백은 모두 받침 쪽이라 끝자리로 충분하다. */
  var NUM_TAIL = [1, 2, 0, 1, 0, 0, 1, 2, 2, 0];   /* 0 없음 · 1 받침 · 2 ㄹ 받침 */
  function numTail(n) { var t = String(Math.abs(Math.round(n))); return NUM_TAIL[+t.charAt(t.length - 1)] || 0; }
  function josaEun(n) { return numTail(n) ? '은' : '는'; }
  function josaEul(n) { return numTail(n) ? '을' : '를'; }
  function josaIga(n) { return numTail(n) ? '이' : '가'; }
  function josaRo(n) { return numTail(n) === 1 ? '으로' : '로'; } /* ㄹ 받침(7·11)은 '로' */
  function josaGwa(n) { return numTail(n) ? '과' : '와'; }
  function comma(n) { return String(Math.round(fin(n, 0))).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  /* [A3] GCD/LCM 공통 언어 — 색만이 아니라 기호·한국어 이름·규칙을 모든 화면에서 같은 말로 쓴다.
     ∩(겹침)=최대공약수: 공통 소인수만, 적은 쪽 개수까지.
     ∪(합침)=최소공배수: 모든 소인수, 많은 쪽 개수까지. */
  /* [D5] 관계 메타는 상수 2개를 공유 — 수정 그리기마다 객체를 새로 만들지 않는다 */
  var REL_GCD = { en: 'GCD', ko: '최대공약수', mark: '∩', rule: '공통만 · 적은 쪽', pick: '적은 쪽', verb: '공통', col: '#9fe0ff', rgb: '96,208,255' };
  var REL_LCM = { en: 'LCM', ko: '최소공배수', mark: '∪', rule: '전부 · 많은 쪽', pick: '많은 쪽', verb: '전부 모으기', col: '#d8c9ff', rgb: '178,150,255' };
  function relMeta(kind) { return kind === 'gcd' ? REL_GCD : REL_LCM; }
  function relLabel(kind, a, b) { var m = relMeta(kind); return m.mark + ' ' + m.ko + ' ' + a + '·' + b; }
  function relFactorText(a, b) {
    return a + '=' + D.expo(D.factorize(a).f) + ' · ' + b + '=' + D.expo(D.factorize(b).f);
  }
  /* 지금 고른 소수의 개수를 두 수에서 나란히 비교 — 적은 쪽/많은 쪽 선택을 눈으로 확인한다 */
  function relCountText(kind, a, b, prime) {
    var ca = D.factorize(a).f[prime] || 0, cb = D.factorize(b).f[prime] || 0;
    var pickN = kind === 'gcd' ? Math.min(ca, cb) : Math.max(ca, cb);
    return '×' + prime + ' 개수 ' + ca + '/' + cb + ' → ' + relMeta(kind).pick + ' ' + pickN + '개';
  }
  var FONT = 'Pretendard, "Noto Sans KR", "Apple SD Gothic Neo", system-ui, -apple-system, sans-serif';
  var MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

  /* ------------------------------------------------------------------- dom */
  var el = {};
  function cacheDom() {
    el.screens = $$('.screen');
    el.app = $('.app');   /* [R2-C] 모달이 열린 동안 배경을 inert로 잠그는 대상 */
    el.start = $('#btn-start'); el.cont = $('#btn-continue');
    el.ta = $('#btn-timeattack'); el.end = $('#btn-endless'); el.ch = $('#btn-challenge');
    el.reset = $('#btn-reset'); el.titleBest = $('#title-best');
    el.diffPick = $('#diff-pick'); el.diffBtns = $$('#diff-pick .dp-chip'); el.diffNote = $('#diff-note');
    el.factMinutes = $('#fact-minutes'); /* [R5] 난이도별 실제 소요 시간 안내 */
    el.hudLv = $('#hud-lv');
    el.btnHow = $('#btn-how'); el.btnSound = $('#btn-sound'); el.btnSound2 = $('#btn-sound2');
    el.introScroll = $('#intro-scroll');   /* [R7-A] 인트로 본문 스크롤 영역 — 출격 바와 분리 */
    el.introStep = $('#intro-step'); el.introDots = $('#intro-dots'); el.introBadge = $('#intro-badge');
    el.introName = $('#intro-name'); el.introConcept = $('#intro-concept'); el.introText = $('#intro-text');
    el.introTip = $('#intro-tip'); el.introRounds = $('#intro-rounds');
    el.introGoal = $('#intro-goal'); el.introHow = $('#btn-intro-how'); /* [B4] */
    el.titleFirst = $('#title-first'); el.firstHelp = $('#btn-first-help'); /* [B4] */
    el.titleNext = $('#title-next'); /* [R5-A] */
    el.modeMeta = $$('[data-mode-meta]'); el.modeTag = $$('[data-mode-tag]'); /* [R5-A] */
    el.introBlades = $('#intro-blades'); el.introContext = $('#intro-context'); /* [R5-A] */
    el.helpJump = $$('[data-help-jump]'); el.helpBladeNote = $('#help-blade-note'); /* [R5-A] */
    el.introGo = $('#btn-intro-go'); el.introBack = $('#btn-intro-back');
    el.hudBadge = $('#hud-badge'); el.hudName = $('#hud-name');
    el.hudLeft = $('#hud-left'); el.hudLeftN = $('#hud-left-n'); el.hudLeftT = $('#hud-left-t');
    el.hudLeftEm = $('#hud-left-em');
    el.hearts = $('#hud-hearts');
    el.comboChip = $('#hud-combo'); el.comboChipN = $('#hud-combo-n'); el.comboChipBar = $('#hud-combo-bar');
    el.bladeChip = $('#hud-blade'); el.bladeChipN = $('#hud-blade-n');
    el.bladeChipName = $('#hud-blade-name'); el.bladeChipBar = $('#hud-blade-bar');
    el.hud = $('.screen[data-screen="play"] .hud');
    el.score = $('#hud-score'); el.hudTime = $('#hud-time');
    el.home = $('#btn-home');
    el.prompt = $('#prompt');
    el.playHead = $('.play-head');
    el.cabinet = $('#cabinet'); el.wrap = $('#wrap'); el.cv = $('#cv');
    el.feed = $('#feed');
    el.bladeBar = $('#blade-bar'); el.bblades = $$('.blade');
    el.bladeHint = $('#blade-hint');
    el.clearBadge = $('#clear-badge'); el.clearTitle = $('#clear-title'); el.clearConc = $('#clear-conc');
    el.clearRows = $('#clear-rows'); el.clearNext = $('#btn-clear-next');
    el.clearReport = $('#btn-clear-report'); el.clearHome = $('#btn-clear-home');
    /* [C2] 전환 와이프·타이틀 로드맵·인트로 보스 칩·클리어 연출 요소 */
    el.wipe = $('#wipe'); el.wipeLabel = $('#wipe-label'); el.titleRoad = $('#title-road');
    el.introBoss = $('#intro-boss'); el.clearNextInfo = $('#clear-next-info'); el.clearConfetti = $('#clear-confetti');
    el.reportMount = $('#report-mount'); el.reportCert = $('#report-cert'); el.ribbon = $('#record-ribbon');
    el.reportBest = $('#report-best'); el.reportAgain = $('#btn-report-again');
    el.reportGoal = $('#report-goal'); el.reportWeak = $('#btn-report-weak');   /* [R5-C] */
    el.reportStage = $('#btn-report-stage'); el.reportHome = $('#btn-report-home'); el.teacher = $('#btn-teacher');
    el.help = $('#help'); el.helpClose = $('#btn-help-close');
    el.btnGuide = $('#btn-guide'); el.pauseGuide = $('#btn-pause-guide');
    el.helpScroll = $('#help-scroll'); el.helpStageH = $('#help-stage-h');
    el.helpStageName = $('#help-stage-name');
    el.helpStageRows = $('#help-stage-rows'); el.helpBlades = $('#help-blades'); el.helpMiss = $('#help-miss');
    el.helpMissH = $('#help-miss-h'); /* [B4] */
    el.helpSub = $('#help-sub');
    el.pause = $('#pause'); el.pauseMeta = $('#pause-meta');
    el.pauseResume = $('#btn-pause-resume'); el.pauseRestart = $('#btn-pause-restart'); el.pauseQuit = $('#btn-pause-quit');
    el.wrong = $('#wrong'); el.wrongK = $('#wrong-k'); el.wrongTitle = $('#wrong-title');
    el.wrongQ = $('#wrong-q'); el.wrongNote = $('#wrong-note'); el.wrongWork = $('#wrong-work'); el.wrongNext = $('#wrong-next');
    el.wrongOk = $('#btn-wrong-ok'); el.wrongCount = $('#wrong-count');
    el.wrongScroll = $('#wrong-scroll'); el.wrongMore = $('#wrong-more'); /* [R2-B] */
    el.toast = $('#toast');
    el.qaVersion = $('#qa-version');
    el.cvTitle = $('#cv-title');
    el.sideGuide = $('#side-guide'); el.sideGuideStage = $('#side-guide-stage');
    el.sideProgress = $('#side-progress'); el.sideRun = $('#side-run'); el.sideBlades = $('#side-blades');
  }

  /* [E] QA 배지는 실제 로드된 engine.js 캐시 버전(?v=)을 그대로 보여 준다.
     통합 때 버전을 올려도 배지가 옛 숫자로 남지 않는다. */
  function syncVersionBadge() {
    if (!el.qaVersion) return;
    var script = document.querySelector('script[src*="/engine.js"]');
    var m = script && String(script.getAttribute('src') || '').match(/[?&]v=(\d+)/);
    if (m) el.qaVersion.textContent = 'engine v' + m[1];
  }

  var screen = 'title';
  /* [R4-E] 스테이지 동굴 테마 — 스테이지가 오를수록 동굴이 깊어진다.
     accent: 가장자리 빛·바위 림·와이프/인트로 색(CSS --st와 같은 값)
     tint: 배경 전체에 얹는 어두운 색조(깊을수록 진하게), dark: 추가 어둠
     shaft: 천장 빛줄기 세기(깊을수록 약하게), rock: 종유석 길이 배율
     ⑤는 ∩(하늘)·∪(보라) 두 색을 좌우로 나눠 관계 규칙을 배경에서도 읽게 한다.
     중앙 플레이 영역은 어느 테마에서도 어둡게 비워 수정 대비를 지킨다. */
  var STAGE_BG = [
    { accent: '64,224,208',  accent2: '',            tint: '8,64,72',   dark: 0.00, shaft: 1.00, rock: 0.82, mote: '190,245,240' },
    { accent: '110,235,160', accent2: '',            tint: '10,72,44',  dark: 0.03, shaft: 0.88, rock: 0.95, mote: '205,255,220' },
    { accent: '190,150,255', accent2: '',            tint: '52,28,104', dark: 0.06, shaft: 0.76, rock: 1.08, mote: '232,216,255' },
    { accent: '255,192,77',  accent2: '',            tint: '96,54,8',   dark: 0.09, shaft: 0.64, rock: 1.20, mote: '255,232,190' },
    { accent: '96,208,255',  accent2: '178,150,255', tint: '26,26,96',  dark: 0.12, shaft: 0.52, rock: 1.32, mote: '216,232,255' }
  ];
  var BG_NEUTRAL = { accent: '130,210,240', accent2: '', tint: '10,40,80', dark: 0.02, shaft: 0.90, rock: 1.00, mote: '190,235,255' };
  function stageBgTheme() {
    if (S && S.mode === 'campaign' && S.stage) return STAGE_BG[clamp(S.stageIdx, 0, STAGE_BG.length - 1)];
    return BG_NEUTRAL;
  }
  var bgBossK = 0;   /* [R4-E] 보스전 배경 심화도 0~1 — 갑자기 어두워지지 않게 서서히 */
  /* [C2] 화면 전환 와이프 — 새 화면이 이미 깔린 뒤 패널이 라벨을 보여주고 쓸려 나간다.
     pointer-events:none이라 조작을 막지 않고, 모션 축소 설정에서는 아예 띄우지 않는다. */
  var wipeTimer = null;
  function clearWipe() {
    clearTimeout(wipeTimer);
    wipeTimer = null;
    if (el.wipe) {
      el.wipe.classList.remove('on');
      el.wipe.removeAttribute('data-kind');
      el.wipe.removeAttribute('data-stage');   /* [R4-E] 다음 전환에 옛 스테이지 색이 남지 않게 */
    }
    if (el.wipeLabel) el.wipeLabel.textContent = '';
  }
  function playWipe(name) {
    /* [E] 라벨 없는 화면(play)으로 빠르게 넘어가도 이전 와이프가 남지 않게 먼저 취소한다. */
    clearWipe();
    if (!el.wipe || REDUCED) return;
    var label = '';
    if (name === 'intro' && S && S.stage) label = S.stage.badge + ' ' + S.stage.name;
    else if (name === 'clear') label = '스테이지 클리어!';
    else if (name === 'report') label = !S || S.mode === 'campaign' ? (S && S._interimReport ? '중간 리포트' : '수업 리포트') : modeLabel(S.mode) + ' 결과';
    else if (name === 'title') label = '소수 칼날 슬라이스';
    else return;
    el.wipe.setAttribute('data-kind', name);
    /* [R4-E] 인트로 와이프는 들어갈 스테이지 동굴 색으로 — CSS가 패널·부제(층·학습 큐)를 정한다 */
    if (name === 'intro' && S && S.stage) el.wipe.setAttribute('data-stage', String(clamp(S.stageIdx, 0, 4)));
    if (el.wipeLabel) el.wipeLabel.textContent = label;
    void el.wipe.offsetWidth;   /* 애니메이션 재시작 */
    el.wipe.classList.add('on');
    wipeTimer = setTimeout(clearWipe, 700);
  }
  /* [E] 화면 전환 때 이전 화면의 일시 UI를 한곳에서 걷어낸다.
     토스트·피드는 고정/오버레이 요소라 화면이 바뀌어도 남고, 모드 재시작처럼
     play→play로 바로 넘어가면 피드·칼날 선택·HUD 강조가 새 판에 잔상으로 뜬다. */
  function clearTransientUi(name) {
    clearTimeout(toastT);
    toastT = null;
    if (el.toast) {
      clsSet(el.toast, 'show', false);
      el.toast.textContent = '';
    }
    hideFeed();
    if (el.feed) {
      el.feed.className = 'feed';
      el.feed.innerHTML = '';
      el.feed._shiftH = 0;
    }
    stroke = null;
    if (el.cv) el.cv.classList.remove('grabbing');
    if (el.comboChip) el.comboChip.classList.remove('on', 'urgent', 'fever');
    if (el.bladeChip) {
      el.bladeChip.classList.remove('near', 'up', 'down');   /* [R4-B] 하락 애니메이션 잔상도 함께 */
      el.bladeChip._sig = '';   /* 다음 syncHUD가 티어 글로우까지 다시 맞추게 */
    }
    if (el.score) el.score.classList.remove('bump');
    if (el.hearts) {
      el.hearts.classList.remove('low');
      $$('.h', el.hearts).forEach(function (h) { h.classList.remove('pop'); });
    }
    if (el.hudTime) el.hudTime.classList.remove('on', 'hot');
    if (el.hudLeft) el.hudLeft.classList.remove('on');
    if (name !== 'play') {
      clsSet(document.body, 'fever', false); clsSet(document.body, 'fever2', false);
      clsSet(document.body, 'blade-t3', false); clsSet(document.body, 'blade-t4', false);
    }
    if (name !== 'clear' && el.clearConfetti) el.clearConfetti.innerHTML = '';
  }
  function blurInactiveFocus() {
    var ae = document.activeElement;
    if (!ae || ae === document.body || !ae.closest || !ae.blur) return;
    var owner = ae.closest('.screen, .help, .pause, .wrong');
    if (owner && !owner.classList.contains('on')) {
      try { ae.blur(); } catch (e) {}
    }
  }
  function show(name) {
    screen = name;
    if (helpOpen) closeHelp();
    clearTransientUi(name);
    el.screens.forEach(function (s) { clsSet(s, 'on', s.getAttribute('data-screen') === name); });
    clsSet(document.body, 'playing', name === 'play');
    /* [R4-E] body[data-stage]는 인트로·캠페인 플레이·클리어에서만 산다 —
       타이틀이나 다른 모드가 옛 스테이지 색을 물려받지 않게 */
    if (name === 'title' || (name === 'play' && (!S || S.mode !== 'campaign'))) {
      document.body.removeAttribute('data-stage');
    }
    if (name !== 'play') bgBossK = 0;   /* [R4-E] 보스 심화가 다음 판 시작을 어둡게 물들이지 않게 */
    if (wrongState) closeWrongCard();
    if (paused) last = 0;
    paused = false;
    pauseReturnFocus = null;
    clsSet(el.pause, 'on', false);
    syncModalFreeze();   /* [R2-C] 화면 전환으로 모달이 강제 종료돼도 inert·동결 시각이 남지 않게 */
    blurInactiveFocus();
    if (name === 'title') { resizeTitle(); refreshTitleBest(); refreshDiffUI(); }
    if (name === 'intro') {
      if (el.introScroll) el.introScroll.scrollTop = 0;   /* [R7-A] 이전 화면의 스크롤 위치가 남지 않게 */
      focusEl(el.introGo);   /* [A5] 키보드 사용자가 Enter로 바로 출격 */
    }
    if (name === 'play') {
      /* [E] 모드 시작은 syncBlades를 거치지 않아 이전 판 칼날 선택·잠금이 남았다. */
      if (S) { syncBlades(); syncHUD(); setPrompt(); }
      requestAnimationFrame(function () { sizeCabinet(); });
    }
    try {
      if (SFX.bgm) {
        if (name === 'title') SFX.bgm('title');
        else if (name === 'play') SFX.bgm(S && S.boss ? 'boss' : 'main');
        else if (name === 'intro') SFX.bgm('main');
        else SFX.bgm('result');
      }
    } catch (e) {}
    try { window.scrollTo(0, 0); } catch (e) {}
    playWipe(name);   /* [C2] 전환 연출 (조작 차단 없음) */
  }

  /* ---------------------------------------------------------------- pause */
  var paused = false;
  var helpOpen = false;
  /* [D] 모달(일시정지·도움말·오답 카드)을 열기 전 포커스 — 닫을 때 되돌린다.
     [R2-C] 오답 카드도 같은 규칙으로 통일한다(예전에는 blur만 해 포커스가 사라졌다) */
  var pauseReturnFocus = null, helpReturnFocus = null, wrongReturnFocus = null;
  function focusEl(elm) { if (elm) { try { elm.focus(); } catch (e) {} } }
  function restoreFocus(elm) {
    /* [R2-C] offsetParent는 position:fixed 요소에서 null이라 복원이 누락될 수 있다.
       실제로 그려지는지(getClientRects)로 판단한다 — display:none 화면·모달 안 요소는 제외 */
    if (elm && document.contains(elm) && elm.getClientRects && elm.getClientRects().length) focusEl(elm);
  }
  /* [R5-D] 플레이 화면 버튼으로 포커스를 되돌리면 다음 Enter가 베기가 아니라
     그 버튼(일시정지·도움말·소리) 재실행이 된다 — 모달을 닫고 게임으로
     돌아올 때는 포커스를 비워 Enter=베기로 복귀한다(Tab으로 다시 닿을 수 있다).
     타이틀·일시정지 위 도움말처럼 게임 밖으로 돌아갈 때는 원래 자리 복원 유지 */
  function restoreFocusToGame(elm) {
    if (screen === 'play' && elm && elm.closest &&
        elm.closest('.screen[data-screen="play"]')) {
      var ae = document.activeElement;
      if (ae && ae !== document.body && ae.blur) { try { ae.blur(); } catch (e) {} }
      return;
    }
    restoreFocus(elm);
  }
  function modalFocusables(box) {
    if (!box) return [];
    return $$('button, a[href], input, select, textarea, [tabindex]', box).filter(function (b) {
      return !b.disabled && b.getAttribute('tabindex') !== '-1' &&
        b.getClientRects && b.getClientRects().length > 0;
    });
  }
  function trapTab(e, box) {
    if (!box) return;
    var items = modalFocusables(box);
    if (!items.length) { e.preventDefault(); return; }
    var first = items[0], lastI = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); focusEl(lastI); }
    else if (!e.shiftKey && document.activeElement === lastI) { e.preventDefault(); focusEl(first); }
    else if (items.indexOf(document.activeElement) < 0) { e.preventDefault(); focusEl(first); }
  }
  /* 오답 카드 상태(영역 D): '' | 'card'(확인 대기) | 'count'(3·2·1 재개 카운트다운).
     paused와 별개로 둔다 — Esc/Enter로 카운트다운 없이 재개되는 우회를 막기 위해서다. */
  var wrongState = '';
  var wrongTimer = null;
  var windowBlurred = false;   /* [R5-E] 카운트다운 중 창 포커스 상실 추적 */
  var wrongCount = 0;

  /* ------------------------------------------------ [R2-C] 모달 동결·재개
     update() 동결만으로는 부족했던 것들을 한곳에서 맞춘다.
     · 배경 잠금: 모달이 하나라도 열려 있으면 .app에 inert를 걸어 포인터·Tab·
       스크린리더 가상 커서가 뒤 화면으로 새지 않게 한다(모달은 .app 밖).
       inert 미지원 환경은 focusin 가드(bindInput)가 대신 막는다.
     · 벽시계 마감 이동: 키보드 조준 보호(kbGuardUntil)·
       입력 간격(kbSlashAt 등)은 Date.now() 기준이라, 모달을 오래 읽으면
       동결 중에도 만료돼 재개 직후 보호가 사라졌다. 동결 시간만큼 뒤로 민다.
       (S.lastHurtAt은 게임 시간 S.elapsed 기준이라 모달 중 멈추므로 제외)
       (피드·토스트 수명은 각자 held 처리가 있어 여기서 건드리지 않는다)
     · 재개 보호: 동결이 풀리면 잠깐 슬로모 램프(0.30→1.0)로 되돌아온다.
       입력(베기·칼날 교체)은 즉시 받되 세계만 느리므로, 손이 확인 버튼에서
       캔버스로 돌아오는 사이 바닥 근처 수정이 그대로 떨어져 하트를 잃지 않는다.
       보스·타임어택·콤보 타이머도 같은 비율로 느려져 공정하다.
       자발적 일시정지·도움말은 0.9초 이상 멈췄을 때만, 게임 시간 5초에 한 번만
       램프를 줘서 일시정지 연타로 슬로모를 상시 유지하는 악용을 막는다.
       오답 카드(강제 동결)는 쿨다운 없이 항상 보호한다. */
  var freezeSince = 0;       /* 첫 오버레이가 열린 벽시계 시각(ms), 0이면 동결 아님 */
  var freezeForced = false;  /* 이번 동결에 오답 카드가 끼었는가 */
  function topModal() {
    if (wrongState === 'card') return el.wrong;
    if (helpOpen) return el.help;
    if (paused) return el.pause;
    return null;
  }
  function syncModalFreeze() {
    var open = !!(paused || helpOpen || wrongState);
    var modalLock = !!(paused || helpOpen || wrongState === 'card');
    if (el.app && 'inert' in el.app) el.app.inert = modalLock;
    if (open) {
      if (!freezeSince) { freezeSince = Date.now(); freezeForced = !!wrongState; }
      else if (wrongState) freezeForced = true;
      return;
    }
    if (!freezeSince) return;
    var heldMs = Date.now() - freezeSince;
    var forced = freezeForced;
    freezeSince = 0; freezeForced = false;
    if (!S || heldMs <= 0) return;
    if (S.kbGuardUntil) S.kbGuardUntil += heldMs;
    if (S.kbSlashAt) S.kbSlashAt += heldMs;
    if (S.kbMoveAt) S.kbMoveAt += heldMs;
    if (S.kbGuardFxAt) S.kbGuardFxAt += heldMs;
    if (S._resumeAt) S._resumeAt += heldMs;   /* 램프 도중 다시 멈췄으면 남은 램프도 보존 */
    armResumeGrace(heldMs, forced);
  }
  function armResumeGrace(heldMs, forced) {
    if (screen !== 'play' || !S || S.done || S.ending) return;
    if (!forced) {
      if (heldMs < 900) return;   /* 짧게 멈췄다 바로 재개하면 램프 없이 즉시 복귀 */
      if (S._graceElapsed !== undefined && S.elapsed - S._graceElapsed < 5) return;
    }
    S._graceElapsed = S.elapsed;
    S._resumeAt = Date.now();
    S._resumeMs = forced ? 950 : 650;
    /* 이미 바닥에 닿을 듯 떨어지던 합성수는 램프만으로 부족할 수 있다 —
       보이는 자리까지만 끌어올리고 낙하 속도를 눌러 벨 기회를 되돌려준다.
       소수·1 함정은 통과 보너스라 건드리지 않고, 솟아오르는 수정도 그대로 둔다. */
    if (H > 0) S.blocks.forEach(function (b) {
      if (b.state !== 'alive' || b.isPrime || b.isOne || !(b.vy > 0)) return;
      if (b.y > H - b.r * 0.9) {
        b.y = Math.min(b.y, H - b.r * 0.5);
        b.vy = Math.min(b.vy, Math.max(120, H * 0.22));
      }
    });
    /* 키보드 플레이어는 확인 Enter 직후 같은 칼날로 연타하기 쉽다 —
       칼날을 바꾸면(selectPrime) 즉시 풀리는 짧은 조준 보호를 건다 */
    if (forced && S.kbMode) S.kbGuardUntil = Math.max(S.kbGuardUntil || 0, Date.now() + 300);
  }
  function resumeFactor() {
    if (!S || !S._resumeAt) return 1;
    var t = (Date.now() - S._resumeAt) / (S._resumeMs || 650);
    if (t >= 1) { S._resumeAt = 0; return 1; }
    if (t <= 0) return 0.3;
    var s = t * t * (3 - 2 * t);   /* smoothstep — 시작·끝에서 속도가 튀지 않게 */
    return 0.3 + 0.7 * s;
  }
  /* [R2-C] 모달 중에도 칼날 교체(숫자키·Q/E)는 허용한다 — 베기만 막는다.
     일시정지·오답 카운트다운은 다음 베기를 준비하는 시간이라, 재개 후 첫 입력이
     칼날 교체에 쓰여 바닥 수정에 늦는 일이 없게 한다. 도움말(읽는 화면)과
     오답 카드 본문에서는 받지 않는다. 플레이 화면 키 입력도 이 함수를 공유한다. */
  var bladeCycleAt = 0;   /* [R3-C] Q/E 꾹 누르기 순환 스로틀 기준 시각 */
  function modalBladeKey(e) {
    if (screen !== 'play' || !S || S.done) return false;
    /* [R3-C] Ctrl/Cmd/Alt 조합(브라우저 탭 이동 등)은 가로채지 않는다 */
    if (e.ctrlKey || e.metaKey || e.altKey) return false;
    var k = e.key, code = e.code || '';
    var digit = /^[1-5]$/.test(k) ? +k - 1
      : (/^(Digit|Numpad)[1-5]$/.test(code) ? +code.slice(-1) - 1 : -1);
    if (digit >= 0) {
      e.preventDefault();
      if (!e.repeat) selectPrime([2, 3, 5, 7, 11][digit]);
      return true;
    }
    if (code === 'KeyQ' || code === 'KeyE' || k === 'q' || k === 'Q' || k === 'e' || k === 'E') {
      e.preventDefault();
      /* [R3-C] 꾹 누르면 0.15초 간격으로 계속 순환한다 — 두 칸 건너뛸 때
         탭-탭을 강요하지 않되, OS 키 반복(약 30회/초) 그대로는 너무 빨라
         원하는 칼날을 지나치므로 스로틀을 건다. 첫 입력은 즉시 반응. */
      var nowMs = Date.now();
      if (!e.repeat || nowMs - bladeCycleAt >= 150) {
        bladeCycleAt = nowMs;
        cycleBlade((code === 'KeyQ' || k === 'q' || k === 'Q') ? -1 : 1);
      }
      return true;
    }
    return false;
  }
  function modeLabel(m) {
    if (m === 'campaign') return '스테이지';
    if (m === 'timeattack') return '60초 타임어택';
    if (m === 'endless') return '무한 슬라이스';
    if (m === 'challenge') return '함정 챌린지';
    return '슬라이스';
  }
  function pauseText() {
    if (!S || !el.pauseMeta) return;
    var label = S.mode === 'campaign'
      ? (S.stage ? S.stage.badge + ' ' + S.stage.name : '스테이지 모드')
      : (S.mode === 'challenge' ? '함정 ' + (S.roundIdx + 1) + '/5' : modeLabel(S.mode));
    var bits = [label, '점수 ' + comma(S.score)];
    if (S.mode === 'campaign' || S.mode === 'endless') bits.push('하트 ' + Math.max(0, S.hearts));
    if (S.mode === 'endless') bits.push('웨이브 ' + S.wave + ' · 완성 ' + (S.completed || 0) + '개');
    if (S.mode === 'challenge') bits.push('실수 1회면 끝 · 완성 ' + (S.completed || 0) + '개');
    if (S.mode === 'timeattack') bits.push('남은 시간 ' + Math.ceil(S.taLeft) + '초 · 완성 ' + (S.completed || 0) + '개');
    el.pauseMeta.textContent = bits.join(' · ');
    /* [A5] 나가기 목적지가 모드마다 다르다 — 캠페인=타이틀, 그 외=결과 리포트 */
    if (el.pauseQuit) el.pauseQuit.textContent = S.mode === 'campaign' ? '타이틀로 나가기' : '결과 보고 나가기';
  }
  function setPaused(on) {
    if (on) {
      if (!S || S.done || screen !== 'play' || !el.pause || wrongState) return;
      pauseText();
      pauseReturnFocus = document.activeElement;
      clsSet(el.pause, 'on', true);
      paused = true;
      syncModalFreeze();   /* [R2-C] 배경 inert + 동결 시작 기록 */
      focusEl(el.pauseResume);
      if (stroke) strokeEnd(true);   /* [R2-C] 중단된 스와이프의 연속 베기 보너스는 정산하고 끊는다 */
      if (el.cv) el.cv.classList.remove('grabbing');
      SFX.play('click');
      if (SFX.bgm) SFX.bgm('pause');
    } else {
      if (!paused) return;
      paused = false;
      clsSet(el.pause, 'on', false);
      syncModalFreeze();   /* [R2-C] inert 해제·벽시계 마감 이동·재개 램프를 포커스 복원보다 먼저 */
      restoreFocusToGame(pauseReturnFocus); pauseReturnFocus = null;
      last = 0;
      if (SFX.bgm) SFX.bgm('resume');
    }
  }

  /* -------------------------------------------------------------- viewport */
  var cv, ctx, W = 0, H = 0, DPR = 1;
  var shadowK = 1;            /* 프레임이 느리면 0으로 내려 shadowBlur 비용을 끈다 (frame에서 조절) */
  var bgGrad = null, bgGradKey = '';
  var reducedMq = global.matchMedia ? global.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var REDUCED = !!(reducedMq && reducedMq.matches);
  /* [R5-D] OS 모션 축소 설정을 플레이 도중 바꿔도 CSS와 캔버스가 같은 값을 본다
     (예전에는 로드 시점 값에 고정돼, 설정을 켜도 흔들림·회전이 그대로였다) */
  function syncReducedMotion() {
    REDUCED = !!(reducedMq && reducedMq.matches);
    chainReduced = REDUCED;
  }
  if (reducedMq) {
    if (reducedMq.addEventListener) reducedMq.addEventListener('change', syncReducedMotion);
    else if (reducedMq.addListener) reducedMq.addListener(syncReducedMotion);
  }
  var TRAIL_LIFE = 0.3;       /* [C] 궤적 수명 — 이중 노화 제거 후 단일 기준(기존 실효 ~0.21초보다 길게) */
  var TC, TW = 0, TH = 0, TDPR = 1;
  var bgRect = { x: 0, y: 0, w: 0, h: 0 };
  var cvRect = null; /* [D] 포인터 이동마다 getBoundingClientRect(레이아웃 조회)를 피하려 눌렀을 때 캐시 */
  var cvRectAt = 0;  /* [C3] 캐시가 오래되면(스크롤·레이아웃 이동) 이동 중에도 다시 잰다 */
  var motes = [];

  function isWide() {
    var w = global.innerWidth || 0, h = global.innerHeight || 0;
    /* [R7-D] 가로 폰(예: 740×360, 667×375)도 와이드 캔버스로 — 예전에는 768미만이라
       세로 틀(AR 0.5~0.68)이 높이에 눌려 캔버스가 100px 폭까지 쪼그라들었다.
       [R7] 568×320(iPhone SE 1세대 가로)도 포함: 예전에는 540미만 경계 밖이라
       AR 1.35의 206×153 캔버스로 쪼그라들었다 → 266×153 와이드 캔버스.
       좁은 화면의 CSS(768px 이하 모바일 모드)는 그대로 둔다 */
    return (w >= 1024 && w > h) || (w >= 540 && w > h * 1.3);
  }
  function sizeCabinet() {
    if (!el.cabinet || screen !== 'play') return;
    var r = el.cabinet.getBoundingClientRect();
    var wide = isWide();
    var maxW = r.width, maxH = r.height;
    if (!(maxW > 40) || !(maxH > 40)) return;
    /* [R9] 모바일 세로(maxW<560) 상한을 0.68 → 1.35로 푼다. 예전에는 주소창·툴바로
       남은 높이(maxH)가 줄면 maxW/maxH가 0.68을 넘어 캔버스 폭이 maxH*0.68로
       묶여 화면 폭의 ~83%까지만 차고 좌우에 빈 여백이 생겼다. 이제 그 구간에서는
       AR = maxW/maxH라 w = maxW(화면 폭 100%), h = maxH(가용 높이 100%)다.
       상·하한은 비율이 극단인 작은 창(가로 폰 등)만 막는다. */
    var AR;
    if (wide) AR = clamp(maxW / maxH, 1.30, 1.74);
    else if (maxW >= 560) AR = clamp(maxW / maxH, 0.60, 0.84);
    else AR = clamp(maxW / maxH, 0.44, 1.35);
    var w = Math.min(maxW, maxH * AR);
    var h = w / AR;
    if (!(w > 40)) return;
    /* [R1-C] HUD·스테이지 안내 폭을 캔버스와 일치시킨다(기존 760/820 상한 +
       왼쪽 정렬이라 넓은 화면에서 양끝이 어긋났다). 폭 단계 클래스는
       캔버스 폭이 아니라 HUD 실제 폭 기준 — 모바일은 CSS가 HUD를 화면
       폭으로 넓히므로 clientWidth로 읽는다. 캔버스 크기가 그대로여도
       단계는 갱신해야 해 조기 반환보다 앞에 둔다. */
    if (el.playHead) el.playHead.style.width = w.toFixed(2) + 'px';
    if (el.hud) {
      el.hud.style.width = w.toFixed(2) + 'px';
      var hudW = el.hud.clientWidth || w;
      el.hud.classList.toggle('narrow', w < 400);
      /* [R9] 400 → 425: 모바일 풀블리드로 HUD 좌우 패딩 10px·테두리가 없어져
         같은 뷰포트라도 HUD 실제 폭이 ~13px 넓어졌다. 401~425px 구간에서
         스테이지명을 켜면 1행이 14px쯤 넘쳐 "? 🔊"만 3번째 줄로 떨어졌으므로
         (410~424 실측) 스테이지명을 접는 폭을 그만큼 올린다. */
      [760, 860, 460, 425, 350].forEach(function (t) {
        el.hud.classList.toggle('hud-c' + t, hudW <= t);
      });
    }
    if (Math.abs(w - (sizeCabinet._w || 0)) < 0.5 && Math.abs(h - (sizeCabinet._h || 0)) < 0.5) { resizePlay(w, h); return; }
    sizeCabinet._w = w; sizeCabinet._h = h;
    el.wrap.style.width = w.toFixed(2) + 'px';
    el.wrap.style.height = h.toFixed(2) + 'px';
    if (el.bladeBar) el.bladeBar.style.width = Math.min(w, 700).toFixed(2) + 'px';
    resizePlay(w, h);
  }
  function resizePlay(cw, ch) {
    var r = el.wrap.getBoundingClientRect();
    var w = cw || r.width, h = ch || r.height;
    if (!w || !h) return;
    var ndpr = Math.min(1.6, global.devicePixelRatio || 1);
    /* [D] 같은 크기면 캔버스 재할당(화면 지움+모트 재생성)을 건너뛴다 —
       resize·visualViewport·ResizeObserver가 겹쳐 울릴 때의 프레임 드랍 방지 */
    if (ctx && Math.round(w) === W && Math.round(h) === H && ndpr === DPR) return;
    DPR = ndpr;
    W = Math.round(w); H = Math.round(h);
    cvRect = null;
    el.cv.width = Math.round(W * DPR); el.cv.height = Math.round(H * DPR);
    ctx = el.cv.getContext('2d');
    if (!ctx) return;
    bgGrad = null;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    buildMotes();
    if (Art && Art.ready(W, H)) layoutBg();
    if (S) rescueBlocks();
  }
  function layoutBg() {
    var im = Art.pickBg(W, H);
    if (!im || !im.naturalWidth) { bgRect = { x: 0, y: 0, w: W, h: H, _src: im, _cw: W, _ch: H }; return; }
    var s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
    var w = im.naturalWidth * s, h = im.naturalHeight * s;
    /* [D5] 어느 이미지·캔버스 크기 기준인지 함께 적어, 늦게 로드되거나 방향이 바뀌면 다시 맞춘다 */
    bgRect = { x: (W - w) / 2, y: (H - h) / 2, w: w, h: h, _src: im, _cw: W, _ch: H };
  }
  function buildMotes() {
    motes = [];
    var n = Math.round(clamp(W * H / 16000, 26, 70));
    for (var i = 0; i < n; i++) {
      motes.push({
        x: rnd(0, W), y: rnd(0, H), r: rnd(0.7, 2.4),
        vy: rnd(-14, -3), vx: rnd(-6, 6), a: rnd(0.15, 0.6), ph: rnd(0, 6.28)
      });
    }
  }
  /* 창 크기가 바뀌어도 수정이 화면 밖에 남지 않게 */
  function rescueBlocks() {
    if (!S) return;
    S.blocks.forEach(function (b) {
      b.r = blockRadius(b);
      if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.6; }
      if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * 0.6; }
      if (b.y < b.r) b.y = b.r;
      /* [R5-E] 화면이 세로로 줄면(회전·창 축소) 떨어지던 수정이 새 바닥 아래로
         순간이동해 그 프레임에 이탈 판정으로 하트를 잃었다. 솟아오르는 수정은
         원래 화면 아래에서 시작하므로 건드리지 않고, 떨어지는 것만 보이는
         자리까지 끌어올리고 속도를 눌러 벨 기회를 되돌려준다. */
      if (H > 0 && b.state === 'alive' && b.vy > 0 && b.y > H - b.r * 0.5) {
        b.y = H - b.r * 0.5;
        b.vy = Math.min(b.vy, Math.max(120, H * 0.22));
      }
    });
  }

  /* ------------------------------------------------------------------ run */
  var MODES = {
    campaign: { label: '스테이지', tag: 'CAMPAIGN' },
    timeattack: { label: '60초 타임어택', tag: '60S ATTACK' },
    endless: { label: '무한 슬라이스', tag: 'ENDLESS' },
    challenge: { label: '함정 챌린지', tag: 'CHALLENGE' }
  };
  /* [D1] 바로 도전 모드의 1단계(쉬움) 체공·간격 — 캠페인(2.12~2.35 → 3.8~4.5초)만큼
     늘이지 않고 1.3~1.4배로 둔다. 60초 타임어택·무한은 점수 등급(S 15,000 / 20,000점)이
     걸려 있어 그 이상 늘리면 좋은 실력으로도 S가 불가능해진다 — 읽고 베는 여유만 준다. */
  var MODE_SPEED = {
    normal: {
      timeattack: { gap: 0.85, flight: 1.95 },
      endless: { gap: 1.25, flight: 2.05 },
      challenge: { gap: 1.3, flight: 2.15 }
    },
    easy: {
      timeattack: { gap: 1.10, flight: 2.55 },
      endless: { gap: 1.70, flight: 2.75 },
      challenge: { gap: 1.80, flight: 2.90 }
    }
  };
  /* [D1] 1단계 정점 체공 강도 — 0.30이면 정점에서 0.7배로 느려지고 출발·낙하에서 1.3배로 빨라진다 */
  var HOVER_A = 0.30;

  /* [R5-B] 안내의 등급 숫자는 gradeRule에서 파생한다 — 기준을 바꿀 때 안내만
     옛 숫자로 남는 어긋남(예전 TA 안내와 판정은 따로 적혀 있었다)을 막는다.
     gradeRule·comma는 함수 선언이라 이 시점에도 호출할 수 있다. */
  function gradeRowText(mode) {
    var steps = gradeRule(mode, true, true).steps.slice().reverse();
    return steps.map(function (st) { return st[0] + ' ' + comma(st[1]); }).join(' · ') + '점';
  }

  /* [A4] 모드 안내 단일 출처 — 타이틀 카드·시작 토스트·프롬프트·도움말·사이드 패널이
     같은 규칙을 말하게 한다(예전엔 도움말/패널이 캠페인 스테이지 가이드를 그대로 보여줬다) */
  var MODE_GUIDE = {
    timeattack: {
      concept: '60초 동안 합성수를 최대한 완성하세요. <b>틀린 칼날은 남은 시간 −2초</b>, 놓쳐도 하트는 줄지 않고 콤보만 끊깁니다. 금빛 소수·1 수정은 베지 말고 통과시키면 보너스!',
      rows: [['합성수', '완성 보너스까지 노리기'], ['소수 · 1', '베지 말고 통과 +보너스'], ['틀린 칼날', '남은 시간 −2초'], ['놓치면', '하트 없음 · 콤보 초기화'], ['등급', gradeRowText('timeattack')]],
      prompt: '합성수만 베고 소수·1은 통과'
    },
    endless: {
      concept: '하트 3개로 버티세요. 합성수를 놓치면 하트 1개가 줄고, <b>16초마다 웨이브</b>가 올라 동시 수정 수와 속도가 늘어납니다. 금빛 소수·1은 통과 보너스!',
      rows: [['놓치면', '하트 1개 감소'], ['웨이브', '약 16초마다 속도·동시 수 ↑ · 놓치면 늦춰져요'], ['소수 · 1', '베지 말고 통과 +보너스'], ['등급', gradeRowText('endless')]],
      prompt: '놓치면 하트 −1 · 소수·1은 통과'
    },
    challenge: {
      concept: '함정만 모은 5라운드. <b>틀린 칼날·함정 베기·합성수 놓침 중 하나라도 하면 바로 끝</b>입니다. 금빛 소수·1은 통과시키고, 제곱수(25·49) 같은 합성수는 베세요.',
      rows: [['실수 1회', '바로 종료'], ['소수 · 1', '베지 말고 통과'], ['25 · 49', '제곱수도 합성수'], ['등급', '실수 없이 완주하면 S']],
      prompt: '실수 1회면 끝 · 소수·1은 통과'
    }
  };
  var CHALLENGE_TIPS = [
    '금빛 소수와 1은 베지 말고 통과',
    '25·49 같은 제곱수도 합성수예요',
    '77처럼 두 소수의 곱을 조심하세요',
    '거듭제곱은 마지막 소수 하나 빼고 같은 칼날로',
    '∩는 공통만·적은 쪽, ∪는 전부·많은 쪽'
  ];

  /* [B4] 스테이지 학습 목표 — 인트로 카드와 도움말이 같은 문구를 쓴다.
     goal=이 구간을 마치면 할 수 있는 것, check=출격 전 스스로 확인하는 예,
     fresh=이전 구간과 달라진 점(첫 구간은 시작 칼날). */
  var STAGE_GOALS = [
    { goal: '<b>소수와 합성수를 구분</b>하고, 합성수를 소인수로 쪼갤 수 있다.',
      check: '12를 ×2로 두 번 베어 3을 남기고 완성한 뒤, 7과 1은 베지 않고 통과시키기',
      fresh: '칼날 ×2·×3·×5·×7로 시작해요. 수정 아래 점 색·모양이 소인수를 알려 주는 건 이 구간뿐이에요.' },
    { goal: '<b>2와 3으로 반복해서 나누어</b> 소인수분해를 끝까지 완성할 수 있다.',
      check: '24 → 12 → 6 → 3, 즉 24 = 2 × 2 × 2 × 3을 스스로 말해 보기',
      fresh: '점 색·모양 힌트가 사라져요. 짝수인지·자리합을 보고 칼날을 고르고, 점 <b>개수</b>로 남은 베기 횟수를 세세요.' },
    { goal: '<b>5·7·11도 소인수</b>임을 알고, 끝자리와 배수로 찾아낼 수 있다.',
      check: '77 = 7 × 11, 121 = 11 × 11을 칼날 한 번으로 완성하기 — 남은 소수는 확정',
      fresh: '새 칼날 <b>×11</b>이 해금돼요. 끝자리 0·5면 ×5부터 확인하세요.' },
    { goal: '<b>지수를 곱한 횟수</b>로 읽고, 소인수가 될 때까지 알맞은 칼날로 벨 수 있다.',
      check: '2³ = 2 × 2 × 2 = 8이라 ×2를 두 번(8 → 4 → 2) — 2³은 2 × 3이 아니에요',
      fresh: '수정 표기가 숫자가 아니라 <b>거듭제곱</b>으로 바뀌어요. 지수는 칼날 번호가 아니에요.' },
    { goal: '<b>최대공약수는 공통만·적은 쪽</b>, <b>최소공배수는 전부·많은 쪽</b>으로 구할 수 있다.',
      check: '12·18의 최대공약수 6 = 2 × 3, 4·6의 최소공배수 12 = 2² × 3',
      fresh: '두 수가 붙은 <b>관계 수정</b>이 나와요. ∩는 겹치는 것만, ∪는 합쳐서 전부예요.' }
  ];
  /* [B4] 스테이지 밖 모드의 목표·규칙 — 도움말이 엉뚱한 스테이지 가이드를 보여 주지 않게 */
  var MODE_GOALS = {
    timeattack: { goal: '60초 안에 <b>최대한 많은 수정을 완성</b>하기. 소수·1 통과도 점수예요.',
      rows: [['제한 시간', '60초 — 도움말을 여는 동안은 멈춰요'], ['틀린 칼날', '튕겨 나가고 남은 시간 −2초 (소수·1 베기도 포함)'],
             ['합성수를 놓쳐도', '하트·시간 없음 — 콤보만 끊기고 점수만 아쉬워요'], ['추천 순서', '스테이지 ①~⑤를 먼저 돈 뒤 도전']] },
    endless: { goal: '하트 3개로 <b>최대한 오래 버티기</b>. 웨이브마다 수정이 빨라져요.',
      rows: [['하트', '3개 — 합성수를 놓치면 1개 감소'], ['웨이브', '갈수록 빠르고 동시 수정이 늘어요'],
             ['소수·1 수정', '베지 말고 통과 — 보너스'], ['추천 순서', '스테이지 ①②를 먼저 익히고 도전']] },
    challenge: { goal: '함정만 모은 5라운드를 <b>실수 없이</b> 통과하기.',
      rows: [['실수 1회', '바로 종료 — 소수·1을 베는 것도 실수'], ['라운드', '5라운드 — 라운드가 바뀌어도 실수 1회 규칙은 그대로'],
             ['핵심 함정', '1은 소수가 아니고, 소수는 더 안 쪼개져요'], ['추천 순서', '전 스테이지 클리어 뒤 도전']] }
  };
  /* [B4] 이 기기에서 아직 아무 기록도 없는 첫 플레이인가 */
  function isFirstPlay() {
    return !save.cleared && !(save.stage > 0) &&
      !(save.best && save.best.score > 0) && !(save.timeattack && (save.timeattack.score > 0 || save.timeattack.played === true)) &&
      !(save.endless && (save.endless.score > 0 || save.endless.played === true)) && !(save.challenge && save.challenge.score > 0);
  }
  /* [B4] 첫 플레이 코칭 두 줄 — 첫 베기 → 칼날 교체까지 단계별로, 그 뒤엔 사라진다.
     판정·속도는 건드리지 않는 표시 전용. 숙련자의 모드 플레이에는 띄우지 않는다. */
  function coachLines() {
    if (!S || S.done || S.phase !== 'fly') return null;
    var tut = (S.mode === 'campaign' && S.stageIdx === 0) || isFirstPlay();
    if (!tut) return null;
    if (!S.firstCut) {
      if (S.stat.attempts > S.stat.good)
        return ['칼이 튕겼어요 — 먼저 나누어떨어지는지 확인', '예: 12는 ×2·×3, 25는 ×5로 나뉘어요'];
      return ['① 아래 칼날 ×' + S.prime + ' — 합성수 수정을 쓱 베세요', '금빛 소수·1은 베지 말고 그대로 통과!'];
    }
    if (!S.coachSwitched) {
      if (S.coachCutAt >= 0 && S.elapsed - S.coachCutAt > 14) return null;
      return ['좋아요! 남은 수도 계속 베세요', '안 나뉘면 아래 칼날을 바꿔 보세요 (숫자키 1~5)'];
    }
    if (S.coachSwitchAt >= 0 && S.elapsed - S.coachSwitchAt < 4.5)
      return ['칼날 교체 완료!', '수정 아래 점 개수가 남은 소인수 개수예요'];
    return null;
  }

  var S = null;
  var stroke = null;
  var strokeSeq = 0;

  function statRow() {
    if (!S) return { badge: '', name: '', total: 0, firstTry: 0 };
    if (!S.stat.row) S.stat.row = { badge: '', name: '', total: 0, firstTry: 0 };
    return S.stat.row;
  }
  function resetStageStat(idx) {
    if (!S) return;
    var label;
    if (S.mode === 'campaign') label = { badge: D.STAGES[idx].badge, name: D.STAGES[idx].name };
    else if (S.mode === 'challenge') label = { badge: '◆', name: '함정 ' + (idx + 1) };
    else label = { badge: '◆', name: MODES[S.mode].label };
    var row = { badge: label.badge, name: label.name, total: 0, firstTry: 0 };
    S.stat.row = row;
    var exists = false;
    for (var i = 0; i < S.stat.rows.length; i++) {
      if (S.stat.rows[i].badge === row.badge && S.stat.rows[i].name === row.name) { S.stat.rows[i] = row; exists = true; break; }
    }
    if (!exists) S.stat.rows.push(row);
  }

  function newRun(mode) {
    return {
      mode: mode,
      stageIdx: 0, stage: null, roundIdx: 0,
      score: 0, combo: 0, comboT: 0, comboMax: 2.6, maxCombo: 0, fever: 0,
      bladeCharge: 0, bladeTier: 0, bladeMax: 0, bladeGlow: 0, bladeDropAt: -9,
      bladePulse: 0, bladeUpFx: 0, bladeUpFrom: 0, bladeDropFx: 0, bladeDropFrom: 0,   /* [R4-B] 충전 펄스·각성 점등 파동·하락 소등 시계(1→0) */
      hearts: 3, maxHearts: 3, heartsDrawn: -1,
      blocks: [], queue: [], spawned: 0,
      stat: { total: 0, firstTry: 0, rows: [], misses: {}, missDetail: {}, leaks: 0, row: null, attempts: 0, good: 0 },   /* [R2-E] missDetail·leaks는 stat 안에 둬 캠페인 스테이지 이월(startCampaign prev.stat)을 그대로 탄다 */
      elapsed: 0, taLeft: 60, taGrace: 0, taPenalty: 0, wave: 1, waveT: 0, gapT: 0, gap: 1.2, flight: 1.9,
      wavePend: 0, wavePlan: [],
      phase: 'fly', boss: null, done: false, finishedAll: false, ending: false,
      campaignStart: 0,   /* [R5-B] 이번 판을 시작한 구간 — S등급은 ①부터 전 구간 완주에만 연다 */ /* [C4] 종료 연출(pending) 중 추가 판정 차단 */
      /* [B] 칼날 초기화 — 다시 플레이/새 모드/다음 스테이지 모두 ×2부터.
         이전 판에서 쓰던 칼날(save.lastPrime)을 이어받지 않는다 */
      prime: 2,
      blades: [2, 3, 5, 7, 11],
      pending: null,
      freeze: 0, freezeMax: 0, shake: 0, shakeAng: null, shakeT: 0,   /* [R3-D] 히트스톱 진행률·방향 흔들림 */
      flash: 0, flashCol: '255,255,255', comboPulse: 0, trailFlash: 0,
      shards: [], parts: [], floats: [], rings: [], orbs: [], pops: [], slashes: [], trail: [],
      chainFx: null,   /* 소인수 사슬 연출 — 가장 최근에 벤 수정의 누적 */
      kbMode: false, firstCut: false,
      coachSwitched: false, coachCutAt: -1, coachSwitchAt: -1,   /* [B4] 첫 플레이 코칭 단계 */
      kbTargetId: 0, kbTargetX: 0, kbGuardFxAt: 0,   /* [C3] 조준은 인덱스가 아니라 수정 id로 추적 */
      kbGuardUntil: 0, kbSlashAt: 0, kbMoveAt: 0,   /* [B] 조준 자동 이동 완화용 입력 시각(ms) */
      lastHurtAt: -9,   /* [R2-D] 하트 감소 보호 기준 — 벽시계가 아닌 게임 시간(S.elapsed) */
      lastMissAt: -9,   /* [R2-D] 놓친 직후 스폰 숨 고르기 기준(게임 시간) */
      ease: 0, easeT: 0,   /* [B2] 느린 학습자 완화 단계(0~2)와 남은 유지 시간(초) */
      adapt: { good: 0, bad: 0, surge: 0, surgeT: 0, firstRun: false, shield: false },   /* [R3-E] 적응 상태 — 연속 성공/실패, 템포 가속(surge 0~2), 첫 판 보호 */
      pace: 0, pullStreak: 0, lastSpawnAt: -9, _paceMissAt: -9,   /* [R3-A] 숙련 속도 적응·릴리스 최소 간격 */
      challengeFailed: false, roundTotal: 0,
      completed: 0, passedTraps: 0,   /* [A4] 모드 HUD·리포트용 완성/통과 수 */
      modeGen: 0, recentKeys: [], sinceTrap: 3, trapFlip: false, taMark: 60,
      wrongCardAt: {},  /* [R2-A] 오개념 코드 → 카드를 연 시점의 정답 베기 수(S.stat.good) */
      wrongSeen: {},    /* [R2-A] 오개념 코드 → 이번 스테이지/판 발생 횟수(반복 강도 정책의 단일 기준) */
      wrongCardSeen: {}, /* [R2-A] 오개념 코드 → 카드를 열었을 때의 발생 횟수 */
      practiceMarks: [], practiceStage: 0, practiceByCode: {}   /* [R2-E] 연습 재출제 큐 표시·스테이지 상한 */
    };
  }

  function startCampaign(idx, fresh) {
    stroke = null;   /* [C4] 이전 판 스와이프가 새 판으로 넘어가지 않게 */
    var prev = (!fresh && S && S.mode === 'campaign' && !S.done) ? S : null;
    var idx0 = clamp(Math.floor(fin(idx, 0)), 0, D.STAGES.length - 1);
    var lk0 = lvKey();
    var priorSec = 0, freshElapsed = false;
    if (!prev) {
      /* [R9] 이어하기 걸린 시간 누적 — ①을 깬 뒤 타이틀·새로고침을 거쳐 이어 가거나
         '이 스테이지 다시'로 다시 시작하면 이미 깬 구간들의 누적(elapsedLv)을 이어받는다.
         ①부터 새 판·전 구간 완주 뒤 복습은 0에서 새로 센다
         [P1-1] 0 초기화는 인트로 진입이 아니라 실제 출격(startFromIntro) 때 — 인트로만 열었다
         뒤로 나가도 쌓아 둔 누적 시간이 지워지지 않게 */
      if (idx0 > 0 && !progCleared()) priorSec = clamp(fin(save.elapsedLv[lk0], 0), 0, ELAPSED_CAP) / 1000;
      else freshElapsed = true;
    }
    S = newRun('campaign');
    S.elapsedFresh = freshElapsed;   /* [P1-1] 출격 때 elapsedLv를 0으로 — 인트로 진입만으로는 바꾸지 않는다 */
    /* [R5-B] 이어서 진행(prev 이월)이면 처음 시작한 구간을 그대로 들고 간다.
       중간 구간부터 새로 시작하면 그 구간만으로 S를 받을 수 없다. */
    S.campaignStart = prev ? (prev.campaignStart || 0) : idx0;
    S._carriedScore = prev ? (prev.score || 0) : 0; /* [R5-A] 인트로에서 누적/새 판을 구분 */
    /* [R3-E] 첫 판 보호는 ①단계 진입 시점에 한 번만 판정한다 — 스테이지를 넘기면
       (prev 이월) 워밍업·쉴드는 다시 생기지 않는다 */
    S.adapt.firstRun = !prev && isFirstPlay() && idx0 === 0;
    S.adapt.shield = S.adapt.firstRun;
    if (prev) {
      S.score = prev.score;
      S.maxCombo = prev.maxCombo;
      S.bladeCharge = prev.bladeCharge || 0;
      S.bladeTier = prev.bladeTier || 0;
      S.bladeMax = prev.bladeMax || 0;
      S.bladeGlow = prev.bladeGlow || 0;
      S.elapsed = prev.elapsed;
      S.completed = prev.completed || 0;   /* [B5] 완성·함정 통과는 누적 리포트 수치 — 스테이지마다 리셋되면 최종 리포트가 마지막 구간만 센다 */
      S.passedTraps = prev.passedTraps || 0;
      S.stat = prev.stat;
      S._missAccrued = prev._missAccrued || {};   /* [C4] 이미 저장에 합산한 오개념은 다음 스테이지에서 다시 세지 않는다 */
    } else {
      S.elapsed = priorSec;   /* [R9] 이어하기 누적 시간(초)에서 이어 시작 */
    }
    enterStage(idx);
    beginStageIntro(idx);
    show('intro');
  }
  function enterStage(idx) {
    S.stageIdx = clamp(Math.floor(fin(idx, 0)), 0, D.STAGES.length - 1);   /* [C4] 소수 인덱스 방어 */
    S.stage = stageAt(S.stageIdx);   /* 1단계면 개념 확인 사본, 2단계면 원본 */
    S.blades = S.stage.blades.slice();
    if (S.blades.indexOf(S.prime) < 0) S.prime = S.blades[0];
    resetStageStat(S.stageIdx);
    S.queue = stageQueue(S.stage.list);
    S.phase = 'fly';
    /* [B] 초보자 완화 — ①단계만 하트 6개(규칙·판정은 그대로, 실수 여유만 +1) */
    S.maxHearts = S.stageIdx === 0 ? 6 : 5;
    S.hearts = S.maxHearts;
    S.gap = stageGap(S.stage);
    S.flight = stageFlight(S.stage);
    S.blocks = [];
    S.boss = null;
    S.practiceMarks = []; S.practiceStage = 0; S.practiceByCode = {};   /* [R2-E] 연습 상한은 스테이지 단위 */
    S.spawned = 0;
    S.combo = 0; S.comboT = 0; S.comboMax = 2.6; S.fever = 0;
    S.wavePend = 0; S.wavePlan = []; S.gapT = 0.3;
    S.ease = 0; S.easeT = 0; S.lastHurtAt = -9; S.lastMissAt = -9;   /* [B2] 완화는 스테이지 안에서만 — 다음 스테이지는 원래 곡선부터 */
    if (S.adapt) { S.adapt.good = 0; S.adapt.bad = 0; S.adapt.surge = 0; S.adapt.surgeT = 0; }   /* [R3-E] 연속 기록·가속도 스테이지 단위(firstRun·shield는 유지) */
    S.pace = 0; S.pullStreak = 0; S.lastSpawnAt = -9; S._paceMissAt = -9;   /* [R3-A] 속도 적응도 스테이지 곡선부터 다시 */
    S.freeze = 0; S.shake = 0;
    syncFever();
  }
  function beginStageIntro(idx) {
    S.stageIdx = clamp(Math.floor(fin(idx, 0)), 0, D.STAGES.length - 1);
    S.stage = stageAt(S.stageIdx);   /* 1단계는 인트로의 문항 수·보스 층 수까지 사본 기준 */
    /* [R4-E] 인트로 카드·와이프·캔버스 액자가 같은 스테이지 색을 쓰게 body에 표시 */
    document.body.setAttribute('data-stage', String(S.stageIdx));
    var st = S.stage;
    el.introStep.textContent = (S.stageIdx + 1) + ' / ' + D.STAGES.length;
    /* [R5-A] 점은 실제 진행도 기준 — 완료 구간을 복습할 때 뒤 구간까지
       미완료로 되돌아간 것처럼 보이지 않게, 지금 구간만 on으로 덮는다 */
    el.introDots.innerHTML = D.STAGES.map(function (s, i) {
      var done = progCleared() || i < progStage();
      return '<i class="idot ' + (i === S.stageIdx ? 'on' : done ? 'done' : '') + '"></i>';
    }).join('');
    el.introBadge.textContent = st.badge;
    el.introName.textContent = st.name;
    el.introConcept.innerHTML = st.concept;
    el.introText.innerHTML = st.intro;
    /* [A] 사슬·거듭제곱 읽는 법은 인트로에서 한 번 짚어 준다(data.js 문항·문구는 유지) */
    el.introTip.innerHTML = st.tip +
      (S.stageIdx === 0 ? ' 베면 위쪽 <b>소인수 사슬</b>에 베어 낸 소인수가 쌓이고, <b>?</b>는 남은 개수예요.' +
        (S.adapt && S.adapt.firstRun ? ' <b>첫 판이라 처음 놓친 수정은 하트가 줄지 않고</b>, 처음엔 천천히 나와요.' : '')
        : (st.showExpo
          ? (easyK()
            ? ' 수정 아래 <b>펼친 곱</b>(2×2×2=8)을 보고, 펼친 소인수 개수보다 하나 적게(마지막 소수는 남기고) 같은 칼날로 베세요. 지수는 칼날 번호가 아니에요.'
            : ' 거듭제곱(2³=2×2×2)을 펼쳐 소인수 개수를 세고, <b>마지막 소수 하나는 남기고</b> 그보다 하나 적게 같은 칼날로 베세요. 지수는 칼날 번호가 아니에요.')
          : (st.relation ? ' <b>∩ 최대공약수</b>는 겹치는 <b>공통만·적은 쪽</b>, <b>∪ 최소공배수</b>는 합쳐서 <b>전부·많은 쪽</b>이에요.' : '')));
    /* [B4] 학습 목표 카드 — 목표·스스로 확인·달라진 점을 출격 전에 보여 준다 */
    if (el.introGoal) {
      var g = STAGE_GOALS[S.stageIdx] || STAGE_GOALS[0];
      var freshTxt = (S.stageIdx === 0 && !easyK())
        ? '칼날 ×2·×3·×5·×7로 시작해요. 2단계(도전)는 점 색·모양 힌트 없이 남은 <b>개수</b>만 보여요.'
        : g.fresh;
      el.introGoal.innerHTML = '<span class="ig-k">🎯 이 스테이지 학습 목표</span>' +
        '<p class="ig-goal">' + g.goal + '</p>' +
        '<p class="ig-check"><b>스스로 확인</b> · ' + g.check + '</p>' +
        '<p class="ig-fresh"><b>' + (S.stageIdx === 0 ? '시작 안내' : '이전 구간과 달라진 점') + '</b> · ' + freshTxt + '</p>';
    }
    /* [B4] 벨 수정과 통과 수정(소수·1)을 나눠 세야 전체 개수가 맞아 보인다 */
    var cutN = countComposites(S.queue), passN = S.queue.length - cutN;
    el.introRounds.innerHTML = '벨 수정 ' + cutN + (passN > 0 ? ' · 통과 수정 ' + passN : '') +
      ' · 보스 ' + st.boss.layers.length + '층 · 하트 ' + S.maxHearts + '개 · ' + stageMinutesText(st) +
      ' · ' + levelInfo().name + '(' + levelInfo().tag + ')';
    /* [C2] 보스 예고 — 누구와 몇 층을 싸우는지 출격 전에 보여준다 */
    if (el.introBoss) el.introBoss.innerHTML = '<span class="ib-ico">⚔</span><span>구간 끝에서 <b>' + st.boss.name + '</b> 대기 중 · 방패 ' + st.boss.layers.length + '층 · 층마다 ' + bossTimeOf(st) + '초 안에 베기</span>';
    /* [R5-A] 출격 전에 쓸 칼날(잠긴 ×11 포함)과 이번 판의 성격을 밝힌다.
       이어하기는 점수를 이어받지 않으므로 그 사실을 여기서도 숨기지 않는다 */
    if (el.introBlades) {
      el.introBlades.innerHTML = '<span>사용 칼날</span>' + D.PRIMES.map(function (p) {
        var has = st.blades.indexOf(p) >= 0;
        return '<span class="ib-chip' + (has ? '' : ' locked') + '"><i style="background:' + D.BLADES[p].col + '"></i>×' + p +
          (has ? '' : '<span class="ib-unlock"> · ③에서 해금</span>') + '</span>';
      }).join('');
    }
    if (el.introContext) {
      var replay = progCleared() || S.stageIdx < progStage();
      el.introContext.textContent = S._carriedScore > 0
        ? '누적 점수 ' + comma(S._carriedScore) + '점을 이어서 플레이해요 — 이 구간을 마치면 다음 구간으로 갑니다.'
        : replay
          ? (S.stageIdx === 0 && !progCleared()
              ? levelInfo().name + ' ①부터 새 판이에요 — 점수는 0부터 세고, 저장된 진행도(' + D.STAGES[progStage()].badge + '까지 열림)는 그대로 남아요.'
              : levelInfo().name + ' 복습 플레이예요 — 점수는 0부터 세고, 저장된 진행도는 줄지 않아요.')
          : (S.stageIdx > 0
              ? '이어하기예요 — 진행도는 이 구간부터, 점수는 0부터 새로 세요.'
              : (S.adapt && S.adapt.firstRun
                  ? '첫 판이에요 — 하트 ' + S.maxHearts + '개로 천천히 시작하고, 처음 놓친 수정은 하트가 줄지 않아요.'
                  : '새 판이에요 — 점수는 0부터, ①부터 차례로 올라갑니다.'));
    }
    if (el.introGo) el.introGo.textContent = S.stageIdx >= D.STAGES.length - 1 ? '최종 결전 출격' : st.badge + ' 출격';
  }

  function startMode(mode) {
    stroke = null;   /* [C4] 모드 전환 시 이전 스와이프 잔존 제거 */
    S = newRun(mode);
    /* [R3-E] 기록 없는 첫 판이면 모드에서도 워밍업(느린 비행·적은 동시 수·함정 늦게).
       쉴드는 하트가 있는 무한만 — 챌린지는 '실수 1회 종료' 규칙을 바꾸지 않는다 */
    S.adapt.firstRun = isFirstPlay();
    S.adapt.shield = S.adapt.firstRun && mode === 'endless';
    var spd = MODE_SPEED[easyK() ? 'easy' : 'normal'][mode];
    if (mode === 'timeattack') {
      S.taLeft = 60; S.gap = spd.gap; S.flight = spd.flight; S.hearts = 0; S.maxHearts = 0;
      /* [R10] 시작 배너 유예 — 모드 시작 안내("60초! 합성수만 베고 소수·1은 통과시키세요")를
         읽는 동안 60초가 빠지던 문제. 형제 단원(중1 3·5단원)과 같은 1.55초(감소된 동작 0.95초)를
         유예하고 첫 수정이 올라오는 시점부터 시계를 센다 */
      S.taGrace = REDUCED ? 0.95 : 1.55;
      resetStageStat(0);
      S.queue = [];
    } else if (mode === 'endless') {
      S.gap = spd.gap; S.flight = spd.flight; S.hearts = 3; S.maxHearts = 3;
      resetStageStat(0);
      S.queue = [];
    } else if (mode === 'challenge') {
      S.roundIdx = 0; S.gap = spd.gap; S.flight = spd.flight; /* [B2] 실수 1회 종료 모드라 판단 시간만 소폭 확보(규칙 유지) */
      /* [A4] 하트 3개 표시는 '세 번 틀려도 된다'로 읽힌다 — 규칙대로 1개만 보여준다 */
      S.hearts = 1; S.maxHearts = 1;
      resetStageStat(0);
      S.queue = challengeQueue(D.CHALLENGE[0].list);
      S.roundTotal = S.queue.length;
    }
    S.blocks = []; S.phase = 'fly';
    syncFever();
    show('play');
    sizeCabinet();
    setPrompt();
    syncHUD();   /* 하트 개수를 첫 프레임부터 이 모드 값으로 — 이전 판(캠페인 5개 등) 잔상 방지 */
    toast((S.adapt.firstRun ? '첫 판은 천천히 시작해요 — ' : '') +
      (mode === 'timeattack' ? '60초! 합성수만 베고 소수·1은 통과시키세요'
      : (mode === 'endless' ? '하트 3개 — 놓치면 하트 −1, 웨이브마다 빨라져요' +
          (S.adapt.shield ? ' · 처음 놓친 수정은 하트 그대로' : '')
        : '실수 1회면 끝 — ' + CHALLENGE_TIPS[0])), 2800);
  }

  /* [A4] 타임어택·무한 전용 출제기.
     예전 출제기는 소수 함정이 풀에 섞여 있고 1은 무한에 아예 없었으며,
     같은 수가 한 웨이브에 겹치거나 함정이 몰릴 수 있었다. 또 생성 24개째에
     GCD·LCM이 갑자기 섞였다. 이제는 (1) 함정을 간격을 두고 1·소수 번갈아,
     (2) 최근 8개·대기 큐와 같은 수는 제외, (3) 관계 수정은 큐에 1개까지,
     (4) 난이도 티어는 모드 길이에 맞춰 천천히 연다. */
  function entryKey(e) {
    return (e && typeof e === 'object') ? e.kind + e.a + ',' + e.b : 'n' + e;
  }
  function modeTier() {
    var g = S.modeGen || 0;
    if (S.mode === 'timeattack') return g < 6 ? 0 : (g < 16 ? 1 : (g < 30 ? 2 : 3));
    return g < 6 ? 0 : (g < 18 ? 1 : (g < 36 ? 2 : 3));   /* 무한은 더 천천히 */
  }
  function nextModeEntry() {
    var gen = S.modeGen || 0;
    S.modeGen = gen + 1;
    var queueHasTrap = S.queue.some(entryIsTrap);
    var queueHasRel = S.queue.some(function (e) { return e && typeof e === 'object'; });
    /* 함정: 처음 3개는 합성수로 조작을 익히게 하고, 이후 최소 2개 간격·큐에 1개까지
       (큐에 머무는 시간까지 감안하면 전체의 약 12%가 함정이 된다) */
    if (gen >= (adaptOf().firstRun ? 6 : 3) && !queueHasTrap && (S.sinceTrap || 0) >= 2 &&   /* [R3-E] 첫 판은 함정을 더 늦게 */
        Math.random() < (S.mode === 'timeattack' ? 0.50 : 0.42)) {
      S.sinceTrap = 0;
      S.trapFlip = !S.trapFlip;
      var trap = S.trapFlip ? 1 : pick(D.PRIMES);
      S.recentKeys.push(entryKey(trap));
      if (S.recentKeys.length > 8) S.recentKeys.shift();
      return trap;
    }
    S.sinceTrap = (S.sinceTrap || 0) + 1;
    var tier = modeTier();
    var recent = S.recentKeys || [];
    var queued = S.queue.map(entryKey);
    function usable(r, relax) {
      if (r.tier > tier || entryIsTrap(r.entry)) return false;
      if (r.entry && typeof r.entry === 'object' && queueHasRel) return false;
      if (!relax && (recent.indexOf(entryKey(r.entry)) >= 0 || queued.indexOf(entryKey(r.entry)) >= 0)) return false;
      return true;
    }
    /* 1단계(쉬움)는 무한·타임어택도 개념 확인용 사본 풀에서만 낸다(2단계는 원래 풀) */
    var pool = (easyK() && D.POOL_EASY && D.POOL_EASY.length) ? D.POOL_EASY : D.POOL;
    var cands = pool.filter(function (r) { return usable(r, false); });
    if (!cands.length) cands = pool.filter(function (r) { return usable(r, true); });
    if (!cands.length) cands = pool.filter(function (r) { return !entryIsTrap(r.entry); });
    var entry = pick(cands).entry;
    S.recentKeys.push(entryKey(entry));
    if (S.recentKeys.length > 8) S.recentKeys.shift();
    return entry;
  }
  /* [A4] 함정 라운드 순서 — 무작위 셔플이면 첫 웨이브가 함정만으로 비거나
     관계 수정 2개+105가 한 웨이브에 몰릴 수 있었다. 합성수와 함정을 번갈아
     놓고, 관계 수정은 라운드 양끝에 나눠 판단 부담을 분산한다(구성은 그대로). */
  function stageQueue(list) {
    var out = list.slice();
    for (var i = 2; i < out.length; i += 6) {   /* 도입 2개 고정, 이후 6개 구간 셔플로 암기 방지 */
      var chunk = shuffle(out.slice(i, i + 6));
      for (var j = 0; j < chunk.length; j++) out[i + j] = chunk[j];
    }
    return out;
  }
  function challengeQueue(list) {
    var comps = shuffle(list.filter(function (e) { return !entryIsTrap(e); }));
    var traps = shuffle(list.filter(entryIsTrap));
    var rel = comps.filter(function (e) { return e && typeof e === 'object'; });
    var plain = comps.filter(function (e) { return !(e && typeof e === 'object'); });
    if (rel.length >= 2 && plain.length) comps = [rel[0]].concat(plain, rel.slice(1));
    var out = [], ci = 0, ti = 0;
    while (ci < comps.length || ti < traps.length) {
      if (ci < comps.length) out.push(comps[ci++]);
      if (ti < traps.length) out.push(traps[ti++]);
    }
    return out;
  }
  function countComposites(list) {
    return list.filter(function (e) {
      if (e && typeof e === 'object') return true;
      return e > 1 && !D.isPrime(e);
    }).length;
  }

  /* ---------------------------------------------------------------- blocks */
  /* [R4-D] 크기는 읽을 양에 비례한다 — 예전에는 글자가 가장 많은 관계·거듭제곱
     수정이 오히려 0.92배로 줄었고, 121과 1이 같은 크기였다. 함정(소수·1)은
     살짝 작게 둬 '베는 것'과 실루엣으로도 갈리고 스침 오판정도 준다.
     상한은 좁은 화면에서 이웃 레인(간격 ~0.19W)을 침범하지 않는 선. */
  function blockRadius(b) {
    var base = clamp(Math.min(W, H) * 0.10, 27, 58);
    if (b.kind !== 'plain') base *= 1.12;                       /* 이름표+분해+규칙줄 */
    else if (S && S.stage && S.stage.showExpo) base *= 1.07;    /* 거듭제곱+펼친 곱 */
    else if (b.isOne) base *= 0.92;
    else if (b.isPrime) base *= 0.96;
    else if (b.n >= 100) base *= 1.08;
    else if (b.n >= 10) base *= 1.02;
    return clamp(base, 24, W > 0 ? Math.max(32, W * 0.17) : 66);
  }

  function makeBlock(entry) {
    var b;
    if (entry && typeof entry === 'object') {
      var t = entry.kind === 'gcd' ? D.gcd(entry.a, entry.b) : D.lcm(entry.a, entry.b);
      b = {
        kind: entry.kind, a: entry.a, b: entry.b, n: t,
        f: D.factorize(t).f, need: D.needOf(entry.kind, entry.a, entry.b)
      };
      b.isPrime = false; b.isOne = false;
      b.fa = D.factorize(entry.a).f; b.fb = D.factorize(entry.b).f;
    } else {
      b = { kind: 'plain', n: entry, f: D.factorize(entry).f, need: null };
      b.isPrime = D.isPrime(entry);
      b.isOne = entry === 1;
    }
    b.id = ++seq;
    b.orig = b.n;
    b.chain = [];   /* 지금까지 베어 낸 소인수 (벤 순서) */
    b.chainTotal = b.kind === 'plain' ? D.factorsOf(b.orig).length : needCount(b.need);
    b.attempted = false;
    b.stroke = 0;
    b.state = 'alive';
    b.remT = 0;
    b.flash = 0;
    b.hitT = 0;
    b.primeTouched = false;
    b.r = blockRadius(b);
    b.scale = 0.2;
    /* [R4-D] 회전은 누적 스핀이 아니라 진자 흔들림 — 예전에는 rotV가 비행 내내
       쌓여(베면 ×1.2까지) 팁·왕관이 30° 넘게 기울고 숫자만 똑바로 서서 어긋났다.
       rotV는 이제 흔들림 각속도, rotAmp가 최대 기울기(관계 수정은 글자가 많아 작게). */
    b.rot = 0;
    b.rotPh = rnd(0, 6.2832);
    b.rotV = rnd(0.9, 1.5);
    b.rotAmp = b.kind !== 'plain' ? rnd(0.05, 0.08) : rnd(0.10, 0.17);
    return b;
  }
  var seq = 0;

  function faceText(b) {
    /* [D5] ④ 지수 표기는 프레임마다 Object.keys·정렬을 반복하지 않게 수 기준 캐시 */
    var expo = !!(S && S.stage && S.stage.showExpo && b.kind === 'plain');
    if (b._faceN !== b.n || b._faceExpo !== expo) {
      b._faceN = b.n; b._faceExpo = expo;
      b._face = expo ? D.expo(b.f) : disp(b.n);
    }
    return b._face;
  }

  /* [R3-E] 난이도 적응 — 기존 ease(놓침→완화)만으로는 (1) 틀린 칼날을 반복하는
     느린 학습자가 완화를 못 받고, (2) 잘하는 학습자는 빈 화면을 기다리며,
     (3) 첫 판도 숙련자와 같은 속도로 시작했다. 세 축을 한 상태로 묶는다.
       ease 0~2  완화: 놓침(hurt) + 오답 베기 2연속부터. 동시 수↓·비행↑·등장 간격↑
       surge 0~2 가속: 정답 6연속/14연속. 동시 수·보충 속도↑, 점수 모드만 비행 소폭↓
                 (캠페인·챌린지는 판단 시간을 깎지 않고 밀도만 올린다)
       firstRun  워밍업: 스폰 12개에 걸쳐 비행 +18%→0, 동시 수 상한, 함정 지연,
                 첫 놓침 1회 하트 보호(챌린지 제외 — 규칙 불변)
     ease와 surge는 동시에 서지 않는다: 오답이면 surge 소멸, surge 진입 시 ease 1단계 해제.
     판정(validPrime)·문항·점수 배율은 건드리지 않는다. */
  function adaptOf() {
    if (!S.adapt) S.adapt = { good: 0, bad: 0, surge: 0, surgeT: 0, firstRun: false, shield: false };
    return S.adapt;
  }
  function warmupK() {
    var a = S && S.adapt;
    if (!a || !a.firstRun) return 0;
    return clamp(1 - (S.spawned || 0) / 12, 0, 1);
  }
  function adaptGood() {
    if (!S || S.done || S.ending) return;
    var a = adaptOf();
    a.bad = 0;
    if (S.phase === 'boss') return;   /* 보스전은 피버가 보상 — surge는 다음 스테이지에서 리셋되므로 쌓지 않는다 */
    a.good++;
    var want = a.good >= 14 ? 2 : (a.good >= 6 ? 1 : 0);
    if (want > a.surge) {
      a.surge = want;
      a.surgeT = 7;
      if ((S.ease || 0) > 0) {
        /* 완화 중이었다면 가속 대신 원래 곡선으로 복귀하는 것이 보상이다 */
        S.ease--;
        S.easeT = S.ease > 0 ? 10 : 0;
        toast('좋아요 — 원래 속도로 돌아왔어요', 1400);
      } else {
        toast(want >= 2 ? '템포 최대! 수정이 더 빨리·많이 와요' : '연속 성공 — 템포 업! 다음 수정이 빨리 와요', 1500);
      }
    } else if (a.surge > 0) {
      a.surgeT = 7;   /* 성공이 이어지는 동안 가속 유지 */
    }
  }
  function adaptBad(code, source) {
    if (!S || S.done) return;
    var a = adaptOf();
    a.good = 0;
    a.surge = 0;
    a.surgeT = 0;
    a.bad++;
    if (S.phase === 'boss') return;   /* 보스전 오답은 ease 대상이 아니다(다음 스테이지에서 리셋) */
    /* 놓침은 hurt()가 ease를 올린다 — 여기서 또 올리면 한 번에 2단계가 된다.
       단 타임어택은 hurt가 'none'이라 놓침도 여기서 세야 완화가 걸린다 */
    var leak = (code === 'missed' || code === 'left-composite' || code === 'lcm-missing') &&
      S.mode !== 'timeattack';
    if (leak || S.mode === 'challenge') return;
    if (a.bad >= 2 && (S.ease || 0) < 1) {
      S.ease = 1;
      S.easeT = S.mode === 'endless' ? 10 : 12;
      toast('천천히 가요 — 다음 수정은 느리고 적게 와요', 1700);
    } else if (a.bad >= 3 && (S.ease || 0) < 2) {
      S.ease = 2;
      S.easeT = S.mode === 'endless' ? 10 : 12;
    }
  }

  /* [C] 동시 수정 웨이브 — 큐 순서·함정 비율은 그대로, 등장 묶음과 자리만 바꾼다 */
  function waveTarget() {
    if (!S) return 3;
    if (S.mode === 'timeattack') {
      /* [R3-E] 5개 전환은 시계만이 아니라 실력으로 — surge면 앞당기고, ease면 늦추며,
         첫 판 워밍업 초반(spawned<6)은 3개 상한. 하한 3은 득점 밀도 보장 */
      var baseT = S.elapsed < 20 ? 4 : 5;
      if (adaptOf().surge >= 2 || (adaptOf().surge >= 1 && S.elapsed >= 12)) baseT = 5;
      baseT -= (S.ease || 0);
      if (warmupK() > 0.5) baseT = Math.min(baseT, 3);
      return clamp(baseT, 3, 5);
    }
    if (S.mode === 'endless') {
      var baseE = S.wave <= 2 ? 3 : (S.wave <= 4 ? 4 : 5); /* [B2] 동시 수 증가를 웨이브 2개마다로 완화 */
      if (adaptOf().surge >= 2) baseE = Math.min(5, baseE + 1);   /* [R3-E] 가속은 밀도로 */
      return Math.max(2, baseE - (S.ease || 0));   /* [A4] 하트를 잃은 직후엔 한 웨이브 숨 고르기 */
    }
    /* [R3-E] 챌린지는 surge로 밀도를 올리지 않는다(판단 모드). 첫 판은 3라운드까지 2개 */
    if (S.mode === 'challenge') return S.roundIdx < (adaptOf().firstRun ? 3 : 2) ? 2 : 3;
    var total = S.spawned + S.queue.length;
    var prog = total > 0 ? S.spawned / total : 0;
    /* [B2] 동시 수 증가 시점은 스테이지별 베기 부담에 맞춘다.
       ②는 평균 베기 2.6회로 가장 무거워 4개 전환을 45%로, ③의 5개는 후반 65%로 늦추고,
       ④ 거듭제곱 읽기·⑤ 관계 판단은 4개 상한을 유지하되 전환을 더 늦춘다 */
    var base;
    if (S.stageIdx === 0) base = prog < 0.60 ? 2 : 3;
    else if (S.stageIdx === 1) base = prog < 0.45 ? 3 : 4;
    else if (S.stageIdx === 2) base = prog < 0.30 ? 3 : (prog < 0.65 ? 4 : 5);
    else if (S.stageIdx === 3) base = prog < 0.45 ? 3 : 4;
    else base = prog < 0.50 ? 3 : 4;
    /* [R3-E] surge 2단계면 ①②③만 동시 +1(상한 5) — ④⑤는 판단 부담이라 밀도 고정 */
    if (adaptOf().surge >= 2 && S.stageIdx < 3) base = Math.min(5, base + 1);
    /* [D1] 1단계 — 체공이 길어 동시에 읽을 수 있는 수를 단원별로 묶어 둔다(① 2 · ② 3 · ③ 4 · ④ 3 · ⑤ 4) */
    if (easyK()) base = Math.min(base, [2, 3, 4, 3, 4][clamp(S.stageIdx, 0, 4)]);
    /* [B2] 최근에 놓친 학습자는 다음 웨이브부터 동시 수를 단계적으로 줄인다(최소 2개) */
    return Math.max(2, base - (S.ease || 0));
  }
  /* [B2] 이 수정을 완성하는 데 필요한 베기 횟수 — 함정(소수·1)은 0회 */
  function entryCuts(entry) {
    if (entry === undefined || entry === null) return 1;
    if (typeof entry === 'object') return needCount(D.needOf(entry.kind, entry.a, entry.b));
    if (entry === 1 || D.isPrime(entry)) return 0;
    return Math.max(1, D.factorsOf(entry).length - 1); /* 마지막 소수는 베지 않고 확정 */
  }
  function entryIsTrap(entry) {
    return typeof entry === 'number' && (entry === 1 || D.isPrime(entry));
  }
  /* [R3-A] 남은 작업량 — 동시 '개수'가 아니라 남은 베기 횟수가 판단 부담의 단위다.
     함정·완성 연출(remnant)은 0, 관계 수정은 남은 need, 일반 수정은 마지막 소수가
     자동 확정되기 전까지의 베기 횟수. 스폰 릴리스·청크 크기가 이 값을 기준으로 한다. */
  function blockWork(b) {
    if (!b || b.state !== 'alive') return 0;
    if (b.kind !== 'plain') return needCount(b.need);
    if (b.isPrime || b.isOne) return 0;
    return Math.max(0, D.factorsOf(b.n).length - 1);
  }
  function aliveWork() {
    var w = 0;
    for (var i = 0; i < S.blocks.length; i++) w += blockWork(S.blocks[i]);
    return w;
  }
  function easeVal() { return S.mode === 'challenge' ? 0 : (S.ease || 0); }   /* [R3-E] 타임어택도 오답 완화 */
  function paceVal() { return S.mode === 'challenge' ? 0 : (S.pace || 0); }   /* 실수 1회 모드는 숙련 가속을 걸지 않는다 */
  /* 스테이지 진행도 0~1 — 속도 곡선의 기준(청크 계획 중에는 큐에 청크가 포함돼 있다) */
  function tempoProg() {
    var total = S.spawned + S.queue.length + (S.wavePend || 0);
    return total > 0 ? clamp(S.spawned / total, 0, 1) : 0;
  }
  /* [R3-A] 한 번에 화면에 올릴 수 있는 총 작업량(남은 베기) 상한.
     개수 상한(waveTarget)과 함께 걸어, 베기 4회짜리 수정 4개(16회)가 한꺼번에
     뜨는 대신 무거운 청크는 나눠 릴레이로 들어온다. 완화 중에는 줄고 숙련 시 는다. */
  function workCap() {
    var base = S.mode === 'timeattack' ? 11
      : S.mode === 'endless' ? 9
      : S.mode === 'challenge' ? 5
      : [4, 8, 6, 7, 7][S.stageIdx];
    return Math.max(3, base - easeVal() * 2 + paceVal());
  }
  /* [R3-A] 다음 청크를 계획할 수 있는 남은 작업량 — 아직 벨 게 많이 남았으면
     새 수정을 얹지 않고, 함정만 남았으면(작업량 0) 꼬리를 기다리지 않는다. */
  function refillWork() {
    var base = S.mode === 'timeattack' ? 3
      : S.mode === 'endless' ? 2
      : S.mode === 'challenge' ? 0 : 1;
    return Math.max(0, base - easeVal() + (paceVal() >= 2 && !easeVal() ? 1 : 0));
  }
  /* [R3-A] 릴레이 스폰 간격 — 방금 뜬 수정의 베기 횟수만큼 다음 등장을 늦춰
     마감 간격이 '읽기+첫 베기' 시간에 비례하게 한다(기존 고정 0.24~0.36초는
     베기 1회짜리와 4회짜리의 마감 간격이 같았다). 빨리 비우면 updateSpawn의
     당겨오기(pull-forward)가 이 간격을 최소 0.16초까지 압축한다. */
  function spawnInterval(entry) {
    var cuts = entryCuts(entry);
    var read = S.mode === 'campaign' ? (S.stageIdx === 4 ? 0.14 : (S.stageIdx === 3 ? 0.07 : 0))
      : (S.mode === 'challenge' ? 0.10 : 0);
    var iv = (0.30 + 0.22 * cuts + read) * (S.mode === 'campaign' ? 1.06 - 0.12 * tempoProg() : 1);
    if (S.mode === 'timeattack') iv *= 0.62;
    else if (S.mode === 'endless') iv *= Math.max(0.72, 1 - (S.wave - 1) * 0.03);
    else if (S.mode === 'challenge') iv *= 1.10;
    iv *= (1 + easeVal() * 0.10 + warmupK() * 0.25) * (1 - paceVal() * 0.09);   /* [R3-E] 워밍업 간격 */
    /* [D1] 1단계 — 같은 청크 안에서도 다음 수정을 1.55배 늦게 내보낸다 */
    if (easyK()) iv *= 1.55;
    return clamp(iv, 0.16, easyK() ? 1.95 : 1.25);
  }
  /* 청크 사이 호흡 — data.js gap을 그대로 쓰면 0.7~0.8초로 길고 스테이지 차이도
     clamp에 눌려 사라졌다. 비례를 살리되 0.34~0.52초로 줄이고, 작업량이 비면
     당겨오기가 이 호흡도 건너뛴다(빈 화면·함정 꼬리 방지). */
  function breathGap() {
    /* [D1] 1단계 — data.js의 2.2~2.6초 간격을 그대로 쓰면 clamp에 눌리므로
       간격에 비례해 0.55~1.05초로 벌린다(2단계는 기존 0.34~0.52초) */
    if (easyK()) return clamp(fin(S.gap, 2.2) * 0.42, 0.55, 1.05) + easeVal() * 0.12;
    return clamp(fin(S.gap, 1.2) * 0.32, 0.34, 0.52) + easeVal() * 0.12;
  }
  /* [R3-A] 웨이브 비행 시간 — 동시 개수 배율을 낮춰(최대 1.58→1.30) 오래 둥둥
     뜨는 대신, 마감 분산은 스폰 간격이 맡는다. 대신 베기 횟수·읽기 부담에 따른
     하한(floor)을 보장해 어떤 곡선·가속에서도 첫 베기 판단 시간이 무너지지 않는다.
     스테이지 곡선은 절벽식 첫/마지막 웨이브 보너스 대신 진행도에 따라
     +5%→−5%로 매끄럽게 조인다. */
  function waveFlight(target, idx, entry) {
    var cuts = entryCuts(entry);
    var scale = target <= 2 ? 1.04 : (target === 3 ? 1.14 : (target === 4 ? 1.22 : 1.30));
    if (S.mode === 'campaign' && S.stageIdx === 3) scale *= 1.06; /* 거듭제곱 읽기 시간 */
    if (S.mode === 'campaign' && S.stageIdx === 4) scale *= 1.12; /* GCD·LCM 판단 시간 */
    scale *= cuts === 0 ? 0.88 : 1 + Math.min(0.24, Math.max(0, cuts - 1) * 0.06);
    if (S.mode === 'timeattack') scale *= (1.06 - 0.13 * clamp((S.elapsed - 10) / 45, 0, 1)) * (1 + easeVal() * 0.08);   /* [R3-E] 완만한 램프+완화 */
    if (S.mode === 'challenge') scale *= S.roundIdx >= 4 ? 1.14 : 1.05;
    if (S.mode === 'campaign') scale *= (1.05 - 0.10 * tempoProg()) * (1 + easeVal() * 0.12);
    if (S.mode === 'endless') scale *= 1 + easeVal() * 0.10;
    scale *= 1 - paceVal() * 0.035;
    var wk = warmupK(); if (wk > 0) scale *= 1 + 0.18 * wk;   /* [R3-E] 첫 판 워밍업 */
    var floor = (cuts === 0 ? 1.95 : 1.55 + 0.38 * cuts)
      + (S.mode === 'campaign' && S.stageIdx === 4 ? 0.35
        : (S.mode === 'campaign' && S.stageIdx === 3 ? 0.18 : 0));
    if (S.mode === 'timeattack') floor *= 0.85;
    if (S.mode === 'challenge') floor += 0.20;
    floor *= 1 + easeVal() * 0.08;
    var hi = easyK() ? 6.4 : 4.2;   /* [D1] 1단계는 3.8~4.5초 기준값이 상한에 눌리지 않게 */
    return clamp(Math.max(floor,
      clamp(fin(S.flight, 1.9), 0.6, easyK() ? 6.4 : 4) * scale * (1 + idx * 0.025)), 0.6, hi);
  }
  /* 자리 배정 — 소수·1 함정은 가장자리 슬롯, 합성수는 안쪽 슬롯 선호(한 붓에 함정까지
     긁는 억울함 방지). [R3-A] 청크가 겹쳐 들어오는 릴레이 구조라, 이미 떠 있는
     수정 자리와 겹치지 않는 슬롯을 골라 동시 수정이 한곳에 쌓이지 않게 한다. */
  function planWave(n, target) {
    var slotCount = clamp(Math.max(target || n, n), 1, 5);
    var slots = { 1: [0.5], 2: [0.30, 0.70], 3: [0.20, 0.50, 0.80],
      4: [0.16, 0.39, 0.61, 0.84], 5: [0.13, 0.32, 0.50, 0.68, 0.87] }[slotCount];
    var peakYs = [0.34, 0.22, 0.38, 0.24, 0.32];
    var entries = S.queue.slice(0, n);
    var taken = [];
    S.blocks.forEach(function (b) {
      if (b.state === 'alive' && W > 0) taken.push(clamp(b.x / W, 0, 1));
    });
    var plan = [];
    for (var i = 0; i < n; i++) {
      var trap = entryIsTrap(entries[i]);
      var best = null, bestScore = -1;
      slots.forEach(function (fx, si) {
        var edge = si === 0 || si === slots.length - 1;
        var minD = 1;
        taken.forEach(function (tx) { minD = Math.min(minD, Math.abs(fx - tx)); });
        var score = minD + (trap ? (edge ? 0.18 : -0.10) : (edge ? -0.04 : 0.06)) + rnd(0, 0.02);
        if (score > bestScore) { bestScore = score; best = { fx: fx, si: si }; }
      });
      taken.push(best.fx);
      plan.push({
        peakX: clamp(W * best.fx + rnd(-W * 0.03, W * 0.03), 30, Math.max(31, W - 30)),
        peakY: H * peakYs[best.si % peakYs.length],
        flightT: waveFlight(target || n, i, entries[i])
      });
    }
    return plan;
  }

  function spawnBlock(entry, opt) {
    var b = makeBlock(entry);
    /* [R2-E] 연습 재출제 표시 소비 — 웨이브 스폰(opt 있음)만 큐 순서와 일치한다.
       QA 직접 스폰(opt 없음)이 표시를 먹어 엉뚱한 수정이 연습으로 기록되지 않게 한다. */
    if (opt && S.practiceMarks && S.practiceMarks.length) {
      var restMarks = [];
      S.practiceMarks.forEach(function (mk) {
        if (mk.remaining <= 0 && !b.practiceCode) b.practiceCode = mk.code;
        else { mk.remaining--; restMarks.push(mk); }
      });
      S.practiceMarks = restMarks;
    }
    var peakX, peakY, T, x0;
    if (opt) {
      /* 웨이브 등장 — 자기 레인 아래에서 솟아 궤적이 서로 교차하지 않는다 */
      peakX = fin(opt.peakX, W / 2); peakY = fin(opt.peakY, H * 0.3);
      T = clamp(fin(opt.flightT, 1.9), 0.6, 6) * rnd(0.99, 1.01);   /* [R3-A] 비행 하한·마감 간격 보장이 흔들리지 않게 지터 축소 */
      x0 = clamp(peakX + rnd(-W * 0.10, W * 0.10), b.r, Math.max(b.r + 1, W - b.r));
    } else {
      var side = Math.random() < 0.5 ? -1 : 1;
      x0 = side < 0 ? -b.r * 0.8 : W + b.r * 0.8;
      peakX = rnd(W * 0.22, W * 0.78);
      if (Math.abs(peakX - W / 2) > W * 0.34) peakX = W / 2 + (peakX - W / 2) * 0.7;
      peakY = rnd(H * 0.16, H * 0.40);
      T = clamp(fin(S.flight, 1.9), 0.6, 4) * rnd(0.94, 1.08);
    }
    var peakH = Math.max(90, H + b.r - peakY);
    var tPeak = T / 2;
    var g = 8 * peakH / (T * T);
    b.x = x0; b.y = H + b.r;
    b.vx = (peakX - x0) / tPeak;
    b.vy = -g * tPeak;
    b.g = g;
    b.bornAt = S.elapsed;
    b.hoverBornAt = S.elapsed;                       /* [D1] 재도약 시 정점 체공만 초기화(연쇄 보호용 bornAt과 분리) */
    b.flightT = T;                                   /* [D1] 정점 체공 시간축의 기준 */
    b.hoverA = easyK() ? HOVER_A : 0;                /* [D1] 1단계만 정점 체공, 2단계는 기존 곡선 그대로 */
    b.spinSeed = rnd(0, 6.28);
    S.blocks.push(b);
    S.spawned++;
    return b;
  }

  function updateSpawn(dt) {
    if (!S || S.phase !== 'fly' || S.done || S.ending) return;   /* [C4] 챌린지 실패 연출 중 새 수정 스폰 금지 */
    /* [B2] 완화는 12초 유지 후 한 단계씩 원래 곡선으로 복귀 — 계속 놓치면 hurt()에서 다시 오른다 */
    if (S.ease > 0) {
      S.easeT = fin(S.easeT, 0) - dt;
      if (S.easeT <= 0) { S.ease--; S.easeT = S.ease > 0 ? 10 : 0; }
    }
    /* [R3-E] surge는 성공이 끊기면 7초 뒤 한 단계씩 식는다(콤보 타이머와 별개) */
    var ad = adaptOf();
    if (ad.surge > 0) {
      ad.surgeT = fin(ad.surgeT, 0) - dt;
      if (ad.surgeT <= 0) {
        ad.surge--;
        ad.good = ad.surge >= 1 ? 6 : 0;
        ad.surgeT = ad.surge > 0 ? 7 : 0;
      }
    }
    var target = waveTarget();
    if (S.mode === 'timeattack' || S.mode === 'endless') {
      while (S.queue.length < target + 2) S.queue.push(nextModeEntry());   /* [A4] 함정 간격·중복·관계 수 제어 */
    }
    var alive = aliveCount();   /* [D5] 스폰 판단 동안 블록 수는 변하지 않는다 */
    if (!S.queue.length) {
      if (alive === 0 && S.wavePend === 0) {
        if (S.mode === 'campaign') startBoss();
        else if (S.mode === 'challenge') nextChallengeRound();
      }
      return;
    }
    S.gapT -= dt;
    var work = aliveWork();
    /* [R2-D] 놓친 직후 2.2초 안에는 빈 화면 방지(0.25초)로 숨 고르기를 지우지 않는다 —
       피드·바닥 라벨을 읽는 동안 다음 웨이브가 바로 솟으면 읽기와 베기 중 하나를
       포기해야 하고, 그 포기가 다음 놓침으로 이어졌다. 타임어택은 스폰 지연이 곧
       득점 기회 손실이라 제외한다(하트 없는 모드라 연쇄 피해도 콤보뿐이다) */
    var missBreath = (S.mode === 'campaign' || S.mode === 'endless') &&
      S.elapsed - (S.lastMissAt === undefined ? -9 : S.lastMissAt) < 2.2;
    /* [R3-A] 놓치면 숙련 가속을 즉시 풀어 완화 곡선과 겹치지 않게 한다 */
    if (S._paceMissAt !== S.lastMissAt) {
      S._paceMissAt = S.lastMissAt;
      if (S.lastMissAt > -9) { S.pace = 0; S.pullStreak = 0; }
    }
      /* [R5-E] 병합 잔재 수정 — R3-A가 threshold 보충 방식을 작업량 방식으로
         교체하며 careful/threshold 선언을 지웠는데 R3-E의 surge 줄만 남아,
         surge가 켜지는 순간(연속 성공 6회) ReferenceError가 매 프레임 터져
         update가 중단되고 화면이 얼어붙었다(타임어택 시계만 계속 흐름).
         의도(surge면 한 개 더 남아 있을 때부터 보충)는 아래 청크 게이트의
         refillWork 가산으로 번역한다. 신중 구간(챌린지·④⑤)은 제외. */
      var surgeBoost = (ad.surge >= 1 && target > 2 &&
        S.mode !== 'challenge' && !(S.mode === 'campaign' && S.stageIdx >= 3)) ? 1 : 0;
    /* [R3-A] 당겨오기(pull-forward) — 남은 작업량이 1회 이하로 비면 예약된 다음
       수정을 간격 타이머보다 먼저 릴리스한다. 빨리 베는 학습자는 스폰을 스스로
       끌어당겨 빈 화면 없이 밀도가 오르고, 느린 학습자는 원래 간격대로 마감
       간격을 보장받는다. 당겨오기가 반복되면 pace가 올라 간격·비행이 조금씩
       조여지고 작업량 상한이 는다(놓치면 위에서 초기화). */
    if (S.wavePend > 0 && work <= 1 && !missBreath && !easyK() && S.gapT > 0.12 &&
        S.elapsed - (S.lastSpawnAt === undefined ? -9 : S.lastSpawnAt) >= 0.16) {
      S.gapT = 0.12;
      S.pullStreak = (S.pullStreak || 0) + 1;
      if (S.pullStreak >= 3) { S.pace = Math.min(2, (S.pace || 0) + 1); S.pullStreak = 0; }
    }
    if (alive === 0 && S.gapT > (missBreath ? 0.9 : (easyK() ? 0.45 : 0.18))) S.gapT = missBreath ? 0.9 : (easyK() ? 0.45 : 0.18); /* 빈 화면 방지(1단계는 숨 고르기를 길게) */
    else if (alive > 0 && work === 0 && S.wavePend === 0 && !missBreath && S.gapT > 0.30) {
      S.gapT = 0.30;   /* [R3-A] 함정만 남은 꼬리에서는 호흡을 다 기다리지 않는다 */
    }
    if (S.wavePend === 0) {
      /* [R3-A] 새 청크 조건 — 개수가 아니라 남은 작업량으로 판단한다. 아직 벨 게
         남았으면 얹지 않고(work > refillWork), 함정만 남았으면 동시 상한을 1개
         넘겨서라도 다음 수정을 들여보내 화면이 비지 않게 한다. 청크 크기는
         개수 상한과 작업량 상한(workCap)을 함께 만족하는 만큼만 자른다. */
      var overflow = work === 0 ? 1 : 0;
      if (S.gapT > 0 || alive >= target + overflow || work > refillWork() + surgeBoost) return;
      var maxSize = Math.min(S.queue.length, target + overflow - alive);
      var cap = workCap(), size = 0, chunkCuts = 0;
      while (size < maxSize) {
        var c = entryCuts(S.queue[size]);
        if (size > 0 && work + chunkCuts + c > cap) break;
        chunkCuts += c;
        size++;
      }
      if (size <= 0) return;
      S.wavePlan = planWave(size, target);
      S.wavePend = size;
      S.gapT = 0;
    }
    if (S.gapT <= 0 && alive < 7) {
      var entry = S.queue.shift();
      spawnBlock(entry, S.wavePlan.shift());
      S.lastSpawnAt = S.elapsed;
      S.wavePend--;
      /* [R3-A] 청크 안에서는 베기 횟수에 비례한 릴레이 간격, 청크 사이에는 짧은 호흡.
         둘 다 당겨오기로 압축될 수 있어 빠른 플레이에서는 리듬이 끊기지 않는다. */
      S.gapT = S.wavePend > 0 ? spawnInterval(entry) : breathGap();
    }
  }
  function aliveCount() {
    if (!S) return 0;
    var n = 0;
    for (var i = 0; i < S.blocks.length; i++) if (S.blocks[i].state === 'alive' || S.blocks[i].state === 'remnant') n++;
    return n;
  }

  function updateBlocks(dt) {
    var keep = [];
    /* [B5] 스냅샷 순회 — finishBlock이 S.blocks를 filter로 줄이면 인덱스가 밀려
       다음 수정이 keep에서 누락돼 조용히 사라졌다(완성 카운트·함정 통과 누락,
       살아 있는 합성수도 소실). settleRemnants가 먼저 정산한 remnant는
       state='dead' 가드로 이중 완성하지 않는다. */
    var list = S.blocks.slice();
    for (var i = 0; i < list.length; i++) {
      /* [C4] 같은 프레임에 하트가 다해 endRun이 됐으면 나머지 블록의 이탈·완성이
         저장 뒤에 점수·오개념을 더하지 않게 즉시 멈춘다 */
      if (S.done) return;
      var b = list[i];
      if (b.state === 'dead') continue;
      if (!isFinite(b.x + b.y + b.vx + b.vy + b.g + b.r)) continue; /* NaN 블록은 버린다 */
      b.flash = Math.max(0, b.flash - dt * 4);
      b.hitT = Math.max(0, b.hitT - dt);
      b.scale = lerp(b.scale, 1, Math.min(1, dt * 12));
      if (b.state === 'remnant') {
        b.remT = fin(b.remT, 0) - dt;
        if (b.x < b.r) b.x = b.r;
        if (b.x > W - b.r) b.x = W - b.r;
        if (b.remT <= 0) { if (!S.ending) finishBlock(b); continue; }   /* [C4] 실패 확정 뒤 완성 점수 금지 */
        keep.push(b);
        continue;
      }
      if (b.vy < 0 && b.y < H * 0.06) b.vy = Math.max(b.vy, 0); /* HUD 쪽으로 솟지 않게 */
      /* [D1] 1단계(쉬움) 정점 체공 — 궤적 모양·정점 높이·판정은 그대로 두고
         이 수정의 시간축만 비행 중간에서 느리게(1−a), 출발·낙하에서 빠르게(1+a)
         움직인다. 위에서 잠깐 머무는 동안 수를 읽고 칼날을 바꿀 수 있고,
         전체 체공 시간·낙하 종료 조건·히트박스는 바뀌지 않는다(hoverA=0이면 기존과 동일). */
      var dtb = dt;
      if (b.hoverA > 0 && b.flightT > 0) {
        var hp = clamp((S.elapsed - (b.hoverBornAt !== undefined ? b.hoverBornAt : b.bornAt)) / b.flightT, 0, 1);
        dtb = dt * (1 + b.hoverA * Math.cos(6.283185307179586 * hp));
      }
      b.vy += b.g * dtb;
      b.x += b.vx * dtb;
      b.y += b.vy * dtb;
      /* [R4-D] 진자 흔들림 + 진행 방향으로 살짝 기욺 — 기울기는 ±0.22rad 안에 갇힌다.
         벽에 닿으면 위상을 뒤집어 흔들림 방향만 바꾼다(각속도를 깎으면 얼어붙는다). */
      b.rotPh = (b.rotPh || 0) + dt * clamp(fin(b.rotV, 1.1), 0.4, 2.2);
      b.rot = Math.sin(b.rotPh) * (b.rotAmp === undefined ? 0.13 : b.rotAmp) * (REDUCED ? 0.3 : 1)
        + clamp(fin(b.vx, 0) * 0.00012, -0.05, 0.05);
      if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.55; b.rotPh += Math.PI; }
      if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * 0.55; b.rotPh += Math.PI; }
      if (b.y > H + b.r * 1.5 && b.vy > 0) { exitBlock(b); continue; }
      keep.push(b);
    }
    /* [B5] finishBlock이 filter한 완성 수정을 keep 대입으로 되살리지 않는다 */
    S.blocks = keep.filter(function (x) { return x.state !== 'dead'; });
  }

  /* [R9] 바닥 고정 알약(통과·놓침)의 Y — 보스 구간에는 사슬 패널이 캔버스
     바닥(H - pillH - 12)을 차지하므로 패널 바로 위 띠로 올려 겹침을 없앤다 */
  function bottomFloatY() {
    if (S && S.boss) return Math.max(70, H - chainPillH(S.chainFx || true) - 12 - 24);
    return H - 54;
  }

  function exitBlock(b) {
    /* [A4+C4] 종료·실패 확정 뒤 통과 보너스·추가 하트 감소·추가 실수 금지 */
    if (b.state !== 'alive' || S.done || S.ending || S.challengeFailed) return;
    if (b.isOne) {
      /* [R2-E] 통과한 함정도 첫 시도 정답으로 센다 — 예전에는 베어 본 수정만 분모에
         들어가 함정 통과·놓침이 정답률에서 통째로 빠졌다 */
      if (!b.attempted && noteAttempt(b)) { statRow().firstTry++; S.stat.firstTry++; }
      practiceResolve(b, true);
      noteRecovery(['one-not-prime']);
      S.passedTraps = (S.passedTraps || 0) + 1;
      adaptGood();   /* [R3-E] 함정 통과도 연속 성공으로 센다 */
      bladeGain(1);
      addScore(30 * bladeBonus());
      floatText(b.x, bottomFloatY(), '1은 소수가 아니에요 +30', '#bfe9ff', 13, { vy: -56 });   /* [R1-D] 수정은 이미 화면 아래 — 바닥 고정 행에서 레인 분리 */
      SFX.play('primePass');
      return;
    }
    if (b.isPrime) {
      if (!b.primeTouched && !b.attempted && noteAttempt(b)) { statRow().firstTry++; S.stat.firstTry++; }
      if (!b.primeTouched) { practiceResolve(b, true); noteRecovery(['prime-whole']); }
      if (!b.primeTouched) S.passedTraps = (S.passedTraps || 0) + 1;
      if (!b.primeTouched) adaptGood();   /* [R3-E] 함정 통과도 연속 성공으로 센다 */
      if (!b.primeTouched) {
        bladeGain(1);
        addScore(45 * bladeBonus());
        floatText(b.x, bottomFloatY(), '소수 그대로! +45', '#ffd873', 13, { vy: -56 });   /* [R1-D] 위와 같음 */
        SFX.play('primePass');
      }
      return;
    }
    var code = b.kind === 'lcm' ? 'lcm-missing' : (b.kind === 'gcd' ? 'left-composite' : 'missed');
    noteAttempt(b);   /* [R2-E] 놓친 합성수도 분모에 */
    S.stat.leaks = (S.stat.leaks || 0) + 1;
    practiceResolve(b, false);
    var leakEpisode = noteMiss(code, 'b' + b.id);
    S.combo = 0; S.comboT = 0;
    S.lastMissAt = S.elapsed;   /* [R2-D] 스폰 숨 고르기 기준 */
    SFX.play('leak');
    var res = hurt(b);   /* [R2-A/D] 하트·종료를 먼저 확정해 라벨에 함께 적는다 */
    var heartText = res === 'heart' ? ' · 하트 −1'
      : res === 'shield' ? ' · 첫 판 보호, 하트 그대로'
      : res === 'protected' ? ' · 하트 그대로'
      : res === 'challenge' ? ' · 실수 1회 종료'
      : ' · 콤보만 초기화';
    var bladeText = missBladeText(b);
    var head = b.kind === 'plain'
      ? (b.chain && b.chain.length ? '놓침 ' + b.orig + '→남은 ' + b.n : '놓침 ' + b.n)
      : relMeta(b.kind).mark + ' ' + b.a + '·' + b.b + ' 놓침';
    floatText(b.x, bottomFloatY(), head + (bladeText ? ' · ' + bladeText : '') + heartText,
      b.kind === 'plain' ? '#ff9db5' : relMeta(b.kind).col, 13,
      { vy: -22, drift: -5, life: 2.6 });   /* [R2-D] 읽을 시간 확보, 연쇄는 레인 분리 */
    if (res !== 'protected' && res !== 'shield') bladeDrop();   /* [R3-E] 첫 판 보호 때는 칼날도 그대로 */
    shake(res === 'protected' ? 5 : 9);
    if (!S.done) wrongFeedback(code, b);   /* [R2-A] 놓침도 통합 정책으로 */
    if (!S.done && maybeQueuePractice(code, b, leakEpisode) && S.practiceStage === 1) {
      toast('같은 유형 연습 수정이 뒤에 한 번 더 나와요', 1800);
    }
  }

  /* [R2-D] 놓친 수정에서 '어떤 칼날로 베어야 했는지' — 수정이 사라진 뒤라
     남은 소인수를 밝혀도 우회로가 되지 않는다. 일반 수정은 마지막 소수가
     자동 확정되므로 베기 목록은 소인수에서 마지막 하나를 뺀 것, 관계는 need 그대로 */
  function missCutList(b) {
    if (!b) return [];
    if (b.kind === 'plain') {
      var fac = D.factorsOf(b.n);
      return fac.length > 1 ? fac.slice(0, fac.length - 1) : fac;
    }
    return D.needList(b.need || {});
  }
  function missBladeText(b) {
    var cuts = missCutList(b), parts = [], i = 0;
    while (i < cuts.length) {
      var p = cuts[i], c = 0;
      while (i < cuts.length && cuts[i] === p) { c++; i++; }
      parts.push('×' + p + (c > 1 ? ' ' + c + '번' : ''));
    }
    return parts.length ? parts.join('→') + ' 칼날' : '';
  }

  /* 반환값: 'heart' · 'protected' · 'shield'(첫 판 보호) · 'none'(타임어택) · 'challenge' */
  function hurt(b) {
    if (S.mode === 'timeattack') return 'none';
    if (S.mode === 'challenge') { failChallenge('missed'); return 'challenge'; }
    /* [R2-D] 보호 판정은 게임 시간(S.elapsed)으로 — 동결 중 만료 방지.
       하트 감소 시점에 이미 공중에 있던 수정(bornAt)만 보호한다 */
    var win = S.mode === 'endless' ? 1.4 : (S.stageIdx === 0 ? 2.0 : 1.8);
    var lastHurt = S.lastHurtAt === undefined ? -9 : S.lastHurtAt;
    var chained = !!b && S.elapsed - lastHurt < win && (b.bornAt || 0) <= lastHurt + 0.01;
    S.ease = Math.min(2, (S.ease || 0) + 1);
    S.easeT = S.mode === 'endless' ? 10 : 12;
    S.gapT = Math.max(S.gapT || 0, 0.9);   /* [R2-D] 다음 스폰 숨 고르기 */
    if (chained) return 'protected';   /* 연쇄 보호가 먼저 — 첫 판 쉴드는 아껴 둔다 */
    /* [R3-E] 첫 판 첫 놓침 1회 보호 — lastHurtAt을 찍어 이미 공중에 있던
       다음 수정까지 연쇄 보호(chained)가 이어지게 한다 */
    if (adaptOf().shield) {
      adaptOf().shield = false;
      S.lastHurtAt = S.elapsed;
      return 'shield';
    }
    S.lastHurtAt = S.elapsed;
    S.hearts--;
    popHearts();
    if (S.hearts <= 0) {
      S.hearts = 0;
      settleRemnants();   /* [A4] 이미 완성한 수정의 보너스는 죽음과 함께 사라지지 않는다 */
      endRun(S.mode);
    }
    return 'heart';
  }

  /* --------------------------------------------------------------- slicing */
  /* 구간이 원에 닿으면 칼날이 원에 처음 들어가는 지점의 진행도 t(0~1), 아니면 -1.
     [R3-B] 예전에는 중심에 가장 가까운 지점의 t로 정렬해, 큰 수정의 가장자리를
     먼저 지나쳤는데도 중심 투영이 앞선 작은 함정이 먼저 처리될 수 있었다.
     진입 지점(entry)으로 정렬해야 실제로 지나온 순서와 판정 순서가 일치한다.
     구간 시작점이 이미 원 안이면 t=0이다. */
  function segCircleT(x1, y1, x2, y2, cx, cy, r) {
    var dx = x2 - x1, dy = y2 - y1;
    var fx = x1 - cx, fy = y1 - cy;
    var c = fx * fx + fy * fy - r * r;
    if (c <= 0) return 0;
    var a = dx * dx + dy * dy;
    if (!(a > 0)) return -1;
    var bq = 2 * (fx * dx + fy * dy);
    var disc = bq * bq - 4 * a * c;
    if (disc < 0) return -1;
    var t = (-bq - Math.sqrt(disc)) / (2 * a);
    return (t >= 0 && t <= 1) ? t : -1;
  }
  /* [C3] 수정 그림은 가로 반폭 0.78r·세로 1.12r인 세로 타원인데 원(0.95r)으로
     판정하면 양옆 빈 공간을 스쳐도 맞은 게 된다 — 특히 소수·1 함정을 옆으로
     비켜 갔는데 베어지는 억울함. 그림에 맞춘 타원으로 판정한다.
     합성수는 손가락 오차를 감안해 그림보다 조금 넓게(칼날 성장분 포함),
     함정은 그림 크기에 가깝게 좁힌다. 톡은 손가락 굵기만큼 더 넓게 본다. */
  function blockAxes(b, tap) {
    var trap = b.isPrime || b.isOne;
    var sc = clamp(fin(b.scale, 1), 0.8, 1);   /* 등장 직후 작게 그려지는 동안은 판정도 그만큼만 */
    if (tap) return [b.r * sc * (trap ? 0.88 : 1.0 + bladeReach()),
                     b.r * sc * (trap ? 1.06 : 1.18 + bladeReach())];
    return [b.r * sc * (trap ? 0.82 : 0.90 + bladeReach()),
            b.r * sc * (trap ? 1.02 : 1.10 + bladeReach() * 0.5)];
  }
  function blockLocal(x, y, b, tap) {
    var ax = blockAxes(b, tap);
    var rot = b.rot || 0;   /* [R4-D] drawBlock의 기울기와 같은 값(진자 흔들림, ±0.22rad) */
    var cos = Math.cos(-rot), sin = Math.sin(-rot);
    var dx = x - b.x, dy = y - b.y;
    return [(dx * cos - dy * sin) / ax[0], (dx * sin + dy * cos) / ax[1]];
  }
  /* 타원 기준 정규화 거리 — 1 이하면 닿은 것 */
  function blockNormDist(x, y, b, tap) {
    var l = blockLocal(x, y, b, tap);
    return Math.hypot(l[0], l[1]);
  }
  function blockHitT(x1, y1, x2, y2, b) {
    var a = blockLocal(x1, y1, b, false), c = blockLocal(x2, y2, b, false);
    return segCircleT(a[0], a[1], c[0], c[1], 0, 0, 1);
  }

  function noteAttempt(b) {
    if (b.attempted) return false;
    b.attempted = true;
    var row = statRow();
    row.total++; S.stat.total++;
    return true;
  }
  /* [R2-E] 오개념 기록 — 횟수만이 아니라 반복 양상을 함께 남긴다.
     · episode: 같은 수정을 연달아 틀린 것은 시도 횟수(count)로는 세되, 반복 판단은
       서로 다른 수정·보스 층에서 다시 틀린 episode 단위로 한다(한 수정 연타로
       "반복 오개념"이 되지 않게).
     · pending/streak: 오답 뒤 관련 정답(noteRecovery)이 나오기 전까지 미회복으로 두고,
       그 사이에 다른 수정에서 같은 코드가 또 나오면 연속 반복(streak)으로 센다.
     · stages/sources/practice: 어느 구간에서, 몇 개 수정에서, 연습 재출제를 몇 개
       성공했는지 리포트가 그대로 읽는다. stat 안에 있어 캠페인 구간을 넘어 이어진다. */
  function missDetailOf(code) {
    if (!S.stat.missDetail) S.stat.missDetail = {};
    var d = S.stat.missDetail[code];
    if (!d) {
      d = S.stat.missDetail[code] = {
        episodes: 0, streak: 0, maxStreak: 0, pending: false, recovered: 0,
        stages: {}, sources: {}, boss: 0, lastSource: '',
        practiceQueued: 0, practicePassed: 0, practiceFailed: 0
      };
    }
    return d;
  }
  function missStageLabel() {
    if (!S) return '';
    if (S.mode === 'campaign' && S.stage) return S.stage.badge;
    if (S.mode === 'challenge') return '함정 ' + (S.roundIdx + 1);
    return modeLabel(S.mode);
  }
  /* 새 episode면 true — 연습 재출제 트리거가 이 값을 쓴다 */
  function noteMiss(code, source) {
    if (!S || !MISS[code]) return false;
    S.stat.misses[code] = (S.stat.misses[code] || 0) + 1;
    if (!S.wrongSeen) S.wrongSeen = {};
    S.wrongSeen[code] = (S.wrongSeen[code] || 0) + 1;   /* 피드백 정책 단일 카운터 */
    /* [R12] 타임어택 오답 비용 — 틀린 칼날(소수·1 베기 포함)에만 남은 시간 −2초.
       놓침(R12: missed·left-composite·lcm-missing)은 규칙대로 하트·시간 없이 콤보만
       끊는다(모드 카드·도움말 "놓쳐도 하트 없음 · 콤보만 끊김"과 일치). 차감 사실을
       숨기지 않도록 토스트로 바로 알리고 S.taPenalty에 누적해 리포트에 남긴다. */
    if (S.mode === 'timeattack' && !WRONG_MISSED_CODES[code]) {
      var prevTa = fin(S.taLeft, 0);
      var cutTa = Math.min(2, prevTa);
      S.taLeft = Math.max(0, prevTa - 2);
      S.taPenalty = fin(S.taPenalty, 0) + cutTa;
      toast('⏱ 틀린 칼날 −2초 · 남은 시간 ' + Math.ceil(S.taLeft) + '초', 1300);
    }
    var d = missDetailOf(code);
    var src = source || '';
    var episode = !d.pending || d.lastSource !== src;
    if (episode) {
      d.episodes++;
      d.streak = d.pending ? d.streak + 1 : 1;
      if (d.streak > d.maxStreak) d.maxStreak = d.streak;
    }
    d.pending = true;
    d.lastSource = src;
    if (src) d.sources[src] = 1;
    if (src.indexOf('boss') === 0) d.boss++;
    var lab = missStageLabel();
    if (lab) d.stages[lab] = (d.stages[lab] || 0) + 1;
    /* [R3-E] 모든 오답 경로가 여기를 지난다 — 같은 수정 연타(episode 아님)는
       적응을 더 세게 걸지 않고, 서로 다른 수정에서의 반복만 센다 */
    if (episode) adaptBad(code, src);
    return episode;
  }
  /* 관련 정답이 나오면 미회복 오개념을 회복으로 닫는다 — 리포트 교사 문구가
     이미 고친 개념을 1순위로 지목하지 않게 하는 근거 */
  function noteRecovery(codes) {
    if (!S || !S.stat.missDetail) return;
    (codes || []).forEach(function (code) {
      var d = S.stat.missDetail[code];
      if (d && d.pending) { d.pending = false; d.streak = 0; d.recovered++; }
    });
  }
  var RECOVERY_CUT_CODES = ['not-divisor', 'exp-confuse', 'two-even-prime',
    'gcd-extra', 'gcd-duplicate', 'lcm-extra', 'missed', 'left-composite', 'lcm-missing'];
  function practiceResolve(b, passed) {
    if (!S || !b || !b.practiceCode || b.practiceResolved) return;
    b.practiceResolved = true;
    var d = missDetailOf(b.practiceCode);
    if (passed) d.practicePassed++; else d.practiceFailed++;
  }
  function cloneEntryOf(b) {
    if (b.kind === 'gcd' || b.kind === 'lcm') return { kind: b.kind, a: b.a, b: b.b };
    return b.orig;
  }
  /* 같은 유형의 다른 문항을 스테이지 목록에서 찾는다(data.js 문항 재사용만 — 새 수 창작 없음).
     못 찾으면 틀린 수정 자체를 다시 낸다. */
  function practiceEntry(code, b) {
    if (code === 'one-not-prime') return 1;
    if (code === 'prime-whole') return b.n;
    var list = (S.stage && S.stage.list) || [];
    function plainOk(e) { return typeof e === 'number' && e !== b.orig && e > 1 && !D.isPrime(e); }
    var found = null;
    var startAt = list.length ? Math.floor(Math.random() * list.length) : 0;
    for (var ii = 0; ii < list.length && found === null; ii++) {
      var e = list[(startAt + ii) % list.length];
      if (code === 'exp-confuse' && plainOk(e)) {
        var f = D.factorize(e).f;
        if (Object.keys(f).some(function (q) { return f[q] > 1; })) found = e;
      } else if (code === 'two-even-prime' && plainOk(e) && (e & (e - 1)) === 0) found = e;
      else if ((code === 'gcd-extra' || code === 'gcd-duplicate') &&
               e && typeof e === 'object' && e.kind === 'gcd' && !(e.a === b.a && e.b === b.b)) found = { kind: 'gcd', a: e.a, b: e.b };
      else if (code === 'lcm-extra' &&
               e && typeof e === 'object' && e.kind === 'lcm' && !(e.a === b.a && e.b === b.b)) found = { kind: 'lcm', a: e.a, b: e.b };
      else if (code === 'not-divisor' && b.kind === 'plain' && plainOk(e)) found = e;
      else if (code === 'not-divisor' && b.kind !== 'plain' &&
               e && typeof e === 'object' && e.kind === b.kind && !(e.a === b.a && e.b === b.b)) {
        found = { kind: e.kind, a: e.a, b: e.b };
      }
    }
    return found === null ? cloneEntryOf(b) : found;   /* 후보 탐색은 아래 무작위 오프셋으로 시작 */
  }
  /* [R2-E] 오답 후 같은 유형 재출제 — 캠페인만.
     · 사라지는 오답(1 베기·소수 베기·놓침)은 첫 episode부터, 수정이 남아 즉시
       다시 벨 수 있는 오답(틀린 칼날)은 두 번째 episode부터 낸다.
     · 타임어택·무한은 기록/압박 모드라 큐를 건드리지 않고, 함정 챌린지는 실수
       1회 종료 규칙이라 제외한다. 보스 층은 방패가 남아 그 자리에서 재시도한다.
     · 상한: 스테이지당 4개·코드당 2개 — 연습이 스테이지를 지배하거나 무한
       반복되지 않게. 위치는 계획된 웨이브(wavePend) 뒤, 최소 2개 뒤라 방금
       틀린 맥락과 붙지 않는다. */
  var PRACTICE_FIRST = { 'one-not-prime': 1, 'prime-whole': 1, 'missed': 1, 'left-composite': 1, 'lcm-missing': 1 };
  function maybeQueuePractice(code, b, episode) {
    if (!S || S.mode !== 'campaign' || S.phase !== 'fly' || S.done || S.ending || !b || !episode) return false;
    var d = missDetailOf(code);
    if (!PRACTICE_FIRST[code] && d.episodes < 2) return false;
    if ((S.practiceStage || 0) >= 4) return false;
    if (!S.practiceByCode) S.practiceByCode = {};
    if ((S.practiceByCode[code] || 0) >= 2) return false;
    var entry = practiceEntry(code, b);
    if (entry === undefined || entry === null) return false;
    var pos = Math.min(S.queue.length, Math.max(S.wavePend || 0, 2));
    if (!S.practiceMarks) S.practiceMarks = [];
    S.practiceMarks.forEach(function (mk) { if (mk.remaining >= pos) mk.remaining++; });
    S.queue.splice(pos, 0, entry);
    S.practiceMarks.push({ remaining: pos, code: code });
    S.practiceStage = (S.practiceStage || 0) + 1;
    S.practiceByCode[code] = (S.practiceByCode[code] || 0) + 1;
    d.practiceQueued++;
    return true;
  }

  function blade(p) { return D.BLADES[p] || D.BLADES[2] || { col: '#4fd7ff', rgb: '79,215,255' }; }
  /* [D2] 벤 위치를 -1~1 팬 값으로 — 소리가 수정이 있는 쪽에서 들린다 */
  function panX(x) { return W > 0 ? clamp((x / W) * 2 - 1, -1, 1) : 0; }

  /* 점(pip) 힌트 정책 — 색·모양 힌트는 ①(보스 포함)에서만 scaffolding으로 허용하고,
     ②부터는 개수만 보여 준다. 모양까지 ①에서만 가르는 이유: 색을 못 봐도 읽히게 하되,
     모양이 남으면 ② 이후에도 소인수가 그대로 새어 나가기 때문이다(중립 점은 전부 원). */
  function pipHint() { return !!(S && S.mode === 'campaign' && S.stageIdx === 0 && easyK()); }
  var PIP_NEUTRAL = '226,238,248';

  /* 소인수 사슬 — 베어 낸 소인수를 화면 위쪽 칩으로 쌓는다.
     색은 '이미 베어 낸' 소인수에만 입히므로 정답 누설이 아니다. */
  var chainReduced = REDUCED;   /* [R5-D] syncReducedMotion이 함께 갱신한다 */
  function expoOfFactors(factors) {
    var map = {};
    factors.forEach(function (p) { map[p] = (map[p] || 0) + 1; });
    return D.expo(map);
  }
  /* [A] 사슬 보조 표기 — 펼친 곱(벤 순서) · 같은 소수 묶기 · 나눗셈 사슬.
     이미 베어 낸 소인수만 쓰므로 남은 정답은 드러나지 않는다(? 칸은 개수만). */
  function expandFactors(list) { return list.length ? list.join('×') : '1'; }
  function groupNote(list) {
    var map = {}, parts = [];
    list.forEach(function (p) { map[p] = (map[p] || 0) + 1; });
    Object.keys(map).map(Number).sort(function (a, b) { return a - b; }).forEach(function (p) {
      if (map[p] > 1) parts.push(p + josaIga(p) + ' ' + map[p] + '번 → ' + p + D.sup(map[p]));
    });
    return parts.join(' · ');
  }
  function ladderText(orig, factors) {
    if (!(orig > 1)) return '';
    var v = orig, parts = [String(v)];
    for (var i = 0; i < factors.length; i++) {
      if (v % factors[i] !== 0) break;
      v /= factors[i]; parts.push(String(v));
    }
    return parts.join(' → ');
  }
  /* [R4-A] 사슬 패널 높이의 단일 출처 — 배너·플로트·콤보·토스트가 각자
     88/64를 하드코딩하면 패널이 바뀔 때 겹침 계산이 어긋난다. 행이 늘거나
     줄어도(보조줄 유무) 높이는 고정이라 패널이 베기마다 들썩이지 않는다.
     짧은 가로형 캔버스에서는 비율을 줄여 보스 분해 알약과 겹치지 않게 한다. */
  function chainPillH(fx) { return fx ? (H < 340 ? 70 : (H < 460 ? 80 : 92)) : 0; }
  /* 방정식 조각 — 역할(role)만 저장하고 색·강조는 그리는 쪽이 정한다.
     펼친 곱(dim)과 거듭제곱(gold)을 한 줄에서 눈으로 구분하기 위함이다. */
  function seg(t, role) { return { t: t, role: role || 'main' }; }
  function segText(segs) { return segs.map(function (g) { return g.t; }).join(''); }
  /* 개수 비교를 두 수 이름까지 붙여 쓴다 — '3/5'만으로는 어느 쪽 개수인지
     분해 줄을 다시 거슬러 읽어야 했다. 고른 쪽 개수는 gold로 강조한다. */
  function relCountSegs(kind, a, b, prime) {
    var ca = D.factorize(a).f[prime] || 0, cb = D.factorize(b).f[prime] || 0;
    var pickN = kind === 'gcd' ? Math.min(ca, cb) : Math.max(ca, cb);
    return [
      seg('×' + prime + ' 개수 · ' + a + '쪽 '), seg(ca + '개', ca === pickN ? 'gold' : 'dim'),
      seg(' / ' + b + '쪽 '), seg(cb + '개', cb === pickN ? 'gold' : 'dim'),
      seg(' → ' + relMeta(kind).pick + ' '), seg(pickN + '개', 'gold')
    ];
  }
  function chainShow(label, factors, total, done, finalPrime, result, meta) {
    if (!S) return;
    var list = factors.slice();
    var finalIdx = -1;
    /* 마지막에 남은 소수는 베지 않고 확정된다 — 사슬 마지막 칸으로 채운다 */
    if (done && finalPrime && list.length < total) { list.push(finalPrime); finalIdx = list.length - 1; }
    var left = Math.max(0, total - list.length);
    var rel = (meta && (meta.kind === 'gcd' || meta.kind === 'lcm') && meta.a && meta.b) ? meta : null;
    /* [R4-A] 패널 구조: 헤더(무엇을·상태) / 칩 행 / 방정식 / 보조줄.
       예전에는 라벨과 칩이 한 행을 나눠 써 관계 라벨이 길수록 칩이
       10px대까지 찌그러졌고, 규칙·남은 개수가 보조줄에 섞여 있었다. */
    var headText = rel ? relMeta(rel.kind).ko + ' ' + rel.a + '·' + rel.b : label + ' 소인수분해';
    var statusText = done ? '완성 ✓' : '남은 ? ' + left + '개';
    var ruleText = rel ? relMeta(rel.kind).rule : '';
    var subSegs = [], noteSegs = [];
    if (done && list.length) {
      var expo = expoOfFactors(list), expanded = expandFactors(list);
      /* 펼친 곱 → 거듭제곱: 2×2×2×3 = 2³×3 (머리말의 수·관계명은 반복하지 않는다) */
      if (expanded !== expo) {
        subSegs.push(seg((rel && result ? relMeta(rel.kind).ko + ' ' + result : label) + ' = ', 'main'));
        subSegs.push(seg(expanded, 'dim'), seg(' = ', 'dim'), seg(expo, 'gold'));
      } else if (rel && result) {
        /* 펼친 곱이 곧 거듭제곱 표기인 경우(6=2×3) 같은 식을 두 번 쓰지 않는다 */
        subSegs.push(seg(relMeta(rel.kind).ko + ' = ', 'main'), seg(String(result), 'gold'));
      } else {
        subSegs.push(seg(label + ' = ', 'main'), seg(expanded, 'gold'));
      }
      if (rel) {
        /* 완성 순간에도 왜 그 곱인지 — 두 분해를 나란히 (규칙은 헤더 알약에 있다) */
        noteSegs = [seg(rel.a + '=' + D.expo(D.factorize(rel.a).f), 'main'),
                    seg(' · ', 'dim'),
                    seg(rel.b + '=' + D.expo(D.factorize(rel.b).f), 'main')];
      } else {
        var gn = groupNote(list);
        if (gn) noteSegs.push(seg(gn, 'main'));
        if (finalIdx >= 0) {
          if (noteSegs.length) noteSegs.push(seg(' · ', 'dim'));
          noteSegs.push(seg('마지막 소수 ' + finalPrime + josaEun(finalPrime) + ' 베지 않고 확정', 'dim'));
        }
        if (!noteSegs.length) noteSegs.push(seg('소인수를 모두 모았어요', 'dim'));
      }
    } else if (rel) {
      /* [A3] 관계 수정은 개수 선택 과정으로 읽힌다: 분해 나란히(방정식 행) +
         방금 벤 소수의 개수 비교(보조줄). 규칙·남은 개수는 헤더가 맡는다. */
      subSegs = [seg(rel.a + '와 ' + rel.b + '를 각각 소인수분해해 보세요', 'main')];
      noteSegs = [seg(relMeta(rel.kind).rule + ' 규칙으로 베세요', 'dim')];
    } else {
      var ladder = meta ? ladderText(meta.orig, list) : '';
      var gatheredExpo = list.length ? expoOfFactors(list) : '';
      var gatheredExp = expandFactors(list);
      if (list.length > 1 && gatheredExp !== gatheredExpo) {
        /* [R4-A] 거듭제곱 전환을 완성 순간까지 미루지 않는다 — 같은 소수가
           모이는 즉시 '모은 곱 2×2×3 = 2²×3'으로 묶어 보여 준다. */
        subSegs = [seg('모은 곱 ', 'dim'), seg(gatheredExp, 'dim'),
                   seg(' = ', 'dim'), seg(gatheredExpo, 'gold')];
        noteSegs = ladder ? [seg('나눗셈 ' + ladder, 'dim')] : [seg(groupNote(list), 'main')];
      } else {
        subSegs = [seg(ladder || ('남은 소인수 ' + left + '개'), 'main')];
        noteSegs = [seg(list.length > 1
          ? '같은 소수가 모이면 거듭제곱으로 묶어요'
          : '베어 낸 소인수가 칩으로 쌓여요 · ?는 남은 개수', 'dim')];
      }
    }
    S.chainFx = {
      label: label, factors: list, total: Math.max(total, list.length),
      done: !!done, finalIdx: finalIdx,
      kind: rel ? rel.kind : 'plain',
      headText: headText, statusText: statusText, ruleText: ruleText,
      subSegs: subSegs, noteSegs: noteSegs,
      subText: segText(subSegs), noteText: segText(noteSegs),
      t: 0, life: done ? 2.6 : 3.0
    };
  }

  /* 수정을 벤다 — 결과 판정 전체 */
  function cutBlock(b, p, ang) {
    /* [C4] S.done·S.ending 가드 — 톡 베기(strokeEnd)는 checkSlices를 거치지 않아
       종료·저장 뒤에도 베기가 들어갈 수 있었다. [A4] 챌린지 실패 확정 뒤도 차단 */
    if (!S || S.done || S.ending || b.state !== 'alive' || wrongState || S.challengeFailed) return;
    var first = noteAttempt(b);
    S.stat.attempts++;
    if (b.isOne) {
      var oneEpisode = noteMiss('one-not-prime', 'b' + b.id);
      practiceResolve(b, false);
      mistakeFx(b, p, ang, 'one-not-prime');
      b.primeTouched = true;
      shatter(b, '#9fb4cc');
      removeBlock(b);
      var onePractice = maybeQueuePractice('one-not-prime', b, oneEpisode);
      /* [R2-A] 통합 정책 하나로만 알린다 */
      var oneTier = wrongFeedback('one-not-prime', b, p);
      if (onePractice && oneTier === 'modal' && el.wrongNext) el.wrongNext.textContent += ' 같은 유형 연습 수정이 뒤에 한 번 더 나옵니다.';
      else if (onePractice && S.practiceStage === 1) toast('같은 유형 연습 수정이 뒤에 한 번 더 나와요', 1800);
      if (S.mode === 'challenge') failChallenge('one-not-prime');
      return;
    }
    if (b.isPrime) {
      var primeEpisode = noteMiss('prime-whole', 'b' + b.id);
      practiceResolve(b, false);
      b.primeTouched = true;
      mistakeFx(b, p, ang, 'prime-whole');
      var primePractice = maybeQueuePractice('prime-whole', b, primeEpisode);
      var primeTier = wrongFeedback('prime-whole', b, p);
      if (primePractice && primeTier === 'modal' && el.wrongNext) el.wrongNext.textContent += ' 같은 유형 연습 수정이 뒤에 한 번 더 나옵니다.';
      else if (primePractice && S.practiceStage === 1) toast('같은 유형 연습 수정이 뒤에 한 번 더 나와요', 1800);
      if (S.mode === 'challenge') failChallenge('prime-whole');
      return;
    }
    var code = validPrime(b, p);
    if (code) {
      var cutEpisode = noteMiss(code, 'b' + b.id);
      /* [A4] 예전엔 첫 베기만 틀려야 종료돼, 한 번 맞힌 뒤 틀리면 계속할 수 있었다.
         안내대로 어떤 실수든 1회면 끝이다 */
      mistakeFx(b, p, ang, code);
      var cutPractice = maybeQueuePractice(code, b, cutEpisode);
      var cutTier = wrongFeedback(code, b, p);
      if (cutPractice && cutTier === 'modal' && el.wrongNext) el.wrongNext.textContent += ' 같은 유형 연습 수정이 뒤에 한 번 더 나옵니다.';
      else if (cutPractice && S.practiceStage === 1) toast('같은 유형 연습 수정이 뒤에 한 번 더 나와요', 1800);
      if (S.mode === 'challenge') failChallenge(code);
      return;
    }
    /* 정답 */
    S.stat.good++;
    noteRecovery(RECOVERY_CUT_CODES);   /* [R2-E] 오답 뒤 정답 베기 — 미회복 오개념을 닫는다 */
    if (!S.firstCut) S.coachCutAt = S.elapsed;   /* [B4] 코칭 2단계 시작 시각 */
    S.firstCut = true;
    if (first) { statRow().firstTry++; S.stat.firstTry++; }
    doSplit(b, p, ang);
  }

  /* [A] 나누어떨어지지 않을 때의 오개념 세분화 — data.js의 기존 코드만 쓴다.
     · ④ 거듭제곱 수정에서 지수와 같은 칼날로 벴으면 exp-confuse (2³을 ×3으로)
     · 2의 거듭제곱을 홀수 칼날로 벴으면 two-even-prime (8은 ×2로만) */
  function plainWrongCode(n, p, fmap) {
    if (n % p === 0) return null;
    if (S && S.stage && S.stage.showExpo && fmap) {
      var hit = Object.keys(fmap).some(function (q) { return fmap[q] > 1 && fmap[q] === p; });
      if (hit) return 'exp-confuse';
    }
    if (n > 2 && (n & (n - 1)) === 0 && p !== 2) return 'two-even-prime';
    return 'not-divisor';
  }
  /* 지금 이 수정에 쓸 수 있는 소수인가 — 아니면 오개념 코드 */
  function validPrime(b, p) {
    if (b.kind === 'plain') {
      return plainWrongCode(b.n, p, b.f);
    }
    var fa = b.fa || D.factorize(b.a).f, fb = b.fb || D.factorize(b.b).f;
    var need = b.need || {};
    if ((need[p] || 0) > 0) return null;
    if (b.kind === 'gcd') {
      if ((fa[p] || 0) > 0 && (fb[p] || 0) > 0) return 'gcd-duplicate';
      if ((fa[p] || 0) > 0 || (fb[p] || 0) > 0) return 'gcd-extra';
      return 'not-divisor';
    }
    if ((fa[p] || 0) > 0 || (fb[p] || 0) > 0) return 'lcm-extra';
    return 'not-divisor';
  }

  function doSplit(b, p, ang) {
    var before = b.n;
    /* [C] 이번 베기로 완성되는가 — 히트스톱 길이를 가르는 기준(판정 자체는 아래 기존 흐름 그대로) */
    var willFinish = b.kind === 'plain'
      ? (b.n / p === 1 || D.isPrime(b.n / p))
      : needCount(b.need) <= 1;
    var parts = splitShards(b, ang, blade(p).rgb);
    S.shards.push(parts[0], parts[1]);
    capFx(S.shards, 24);
    bladeGain(1);
    /* [R3-D] 한 베기의 싱크 설계 — 같은 프레임에 다 터뜨리지 않고 시간축으로 나눈다.
       0ms 절단선·파편·크랙음 → 히트스톱 중반 차임(hold) → 정지 해제 무렵 완성음
       → 그 뒤 피버/마일스톤음. 예전엔 완성·피버·절단음이 한 프레임에 겹쳐 뭉개졌고,
       차임 음정은 증가 전 콤보를 써서 화면 숫자보다 한 칸 뒤처졌다. */
    var hold = willFinish ? 0.08 : 0.038 + Math.min(10, S.combo) * 0.0012 + S.bladeTier * 0.0025;
    scatter(b.x, b.y, p, 9 + S.bladeTier * 2 + (willFinish ? 4 : 0), ang);
    ring(b.x, b.y, blade(p).rgb, b.r * 0.7, b.r * (1.65 + S.bladeTier * 0.15));
    /* [C] 베인 방향 그대로 절단선이 번쩍인다 — 스와이프 궤적과 겹쳐 '잘렸다'는 신호를 만든다.
       [R3-D] 길이는 1.3r→1.18r: 이웃 수정 숫자까지 선이 닿지 않게. 키보드 사전 스윙선은
       같은 중심이면 이 선으로 교체돼 이중으로 긋지 않는다. */
    slashLine(b.x - Math.cos(ang) * b.r * 1.18, b.y - Math.sin(ang) * b.r * 1.18,
      b.x + Math.cos(ang) * b.r * 1.18, b.y + Math.sin(ang) * b.r * 1.18, p, b);
    /* [C] 히트스톱 — 완성 베기는 길게, 연속 베기는 콤보·티어만큼 조금씩 무겁게.
       [R3-D] 일반 베기 상한(약 0.06)이 완성(0.08)에 닿지 않게 해 둘의 무게 차이를 지킨다 */
    hitstop(hold);
    S.trailFlash = 1;
    shake(willFinish ? 5.5 : 3.2 + (S.fever || 0) * 0.7, ang);
    SFX.play('cut', { p: p, n: S.combo + 1, finish: willFinish, hold: hold, x: panX(b.x) });
    S.comboSndDelay = willFinish ? 0.16 : 0.05;   /* [R3-D] 피버/마일스톤음을 절단·완성음 뒤로 */
    addCombo(1);
    registerStrokeCut(b.id, b.x, b.y, b.r);
    addOrb(b.x, b.y - b.r * 0.4, p);
    addScore((48 + 6 * Math.min(10, S.combo)) * comboMult() * bladeBonus());

    if (b.kind === 'plain') {
      var nn = b.n / p;
      b.n = nn;
      b.f = D.factorize(nn).f;
      b.chain.push(p);
      chainShow(String(b.orig), b.chain, b.chainTotal,
        nn === 1 || D.isPrime(nn), D.isPrime(nn) ? nn : 0, b.orig,
        { orig: b.orig, remaining: nn, kind: 'plain' });
      if (nn === 1 || D.isPrime(nn)) {
        b.state = 'remnant';
        b.remT = 0.42;
        finishBanner(b, 0.075);   /* 배너는 즉시, 완성음만 히트스톱 해제 무렵으로 [R3-D] */
        b.flash = 1;
        b.r = blockRadius(b);
        floatAbove(b,
          (S.stage && S.stage.showExpo)
            ? D.expo(D.factorize(before).f) + ' ÷' + p + ' → ' + (nn === 1 ? '1 완성!' : D.expo(D.factorize(nn).f) + ' 소수!')
            : (nn === 1 ? '1 — 완성!' : (disp(nn) + ' 소수!')), '#ffe08a', 14);   /* [R1-D] 팁 위 앵커 */
      } else {
        b.f = D.factorize(nn).f;
        b.r = blockRadius(b);
        b.flash = 1;
        b.vy = -Math.abs(b.g) * 0.46;     /* 한 번 베면 다시 떠올라 연쇄 베기 시간을 준다 */
        if (b.hoverA > 0) { b.hoverBornAt = S.elapsed; b.flightT = Math.max(0.45, (2 * Math.abs(b.vy)) / Math.max(1, Math.abs(b.g))); }
        b.vx *= 0.92;
        b.rotV *= 1.2;
        /* [A] ④에서는 거듭제곱이 한 칸씩 줄어드는 모습으로: 2³×3 ÷2 → 2²×3 */
        floatAbove(b,
          (S.stage && S.stage.showExpo)
            ? D.expo(D.factorize(before).f) + ' ÷' + p + ' → ' + D.expo(D.factorize(nn).f)
            : disp(before) + ' ÷' + p + ' = ' + disp(nn), '#bfeaff', 13);   /* [R1-D] 팁 위 앵커 + 래칫 추종 */
      }
    } else {
      /* 관계 수정 — 필요한 소인수 지도에서 하나 덜어 낸다 */
      var need = b.need || {};
      need[p] = (need[p] || 0) - 1;
      if (need[p] <= 0) delete need[p];
      b.need = need;
      b.n = productOf(need);
      b.f = D.factorize(b.n).f;
      b.chain.push(p);
      chainShow(relLabel(b.kind, b.a, b.b),
        b.chain, b.chainTotal, needCount(b.need) === 0, 0, b.orig,
        { orig: b.orig, remaining: b.n, kind: b.kind, a: b.a, b: b.b, prime: p });
      b.flash = 1;
      b.vy = -Math.abs(b.g) * 0.4;
      if (b.hoverA > 0) { b.hoverBornAt = S.elapsed; b.flightT = Math.max(0.45, (2 * Math.abs(b.vy)) / Math.max(1, Math.abs(b.g))); }
      /* [A3] 정답 베기마다 규칙을 되짚는다 — ∩ 공통을 골랐는지 ∪ 전부를 모았는지 */
      floatAbove(b,
        relMeta(b.kind).mark + ' ' + relMeta(b.kind).verb + ' ×' + p + ' ✓' +
          (needCount(b.need) === 0 ? ' 완성!' : ' · 남은 곱 ' + disp(b.n)),
        relMeta(b.kind).col, 13);   /* [R1-D] 이름표 알약 위까지 비켜서 */
      if (needCount(b.need) === 0) {
        b.state = 'remnant'; b.remT = 0.4;
        finishBanner(b, 0.075);
      }
    }
    S.blocks = S.blocks.filter(function (x) { return x !== b || x.state !== 'dead'; });
  }

  function needCount(need) {
    var n = 0;
    if (!need) return 0;
    Object.keys(need).forEach(function (k) { n += need[k]; });
    return n;
  }

  /* 완전 분해 배너 — 마지막 베기 순간(doSplit)에 띄우고, finishBlock에서는 중복 표시하지 않는다 */
  function finishBanner(b, sndDelay) {
    if (b.finishPopped) return;
    b.finishPopped = true;
    var label = b.orig, exp;
    if (b.kind === 'plain') {
      /* [A] 펼친 곱 → 거듭제곱을 한 줄로: 24 = 2×2×2×3 = 2³×3 */
      var ex1 = D.expand(D.factorize(label).f).replace(/ /g, ''), ep1 = D.expo(D.factorize(label).f);
      exp = label + ' = ' + (ex1 !== ep1 ? ex1 + ' = ' : '') + ep1;
    } else {
      var ex2 = D.expand(D.factorize(label).f).replace(/ /g, ''), ep2 = D.expo(D.factorize(label).f);
      exp = relLabel(b.kind, b.a, b.b) + ' = ' + label +
        (label > 1 && ep2 !== String(label) ? ' = ' + (ex2 !== ep2 ? ex2 + ' = ' : '') + ep2 : '') +
        ' · ' + relMeta(b.kind).rule;
    }
    pop(isPrimeOnlyText(b), exp, '#ffe6a6', 0.9, 2, 'finish');
    /* [D2] 완성음은 배너와 같은 순간에 — remnant 연출이 끝나는 finishBlock까지
       기다리면 마지막 베기와 소리가 어긋난다. finishPopped 가드가 중복 재생을 막는다.
       [R3-D] 단, 마지막 베기에서 온 경우엔 크랙음과 겹치지 않게 히트스톱 해제
       무렵(sndDelay)으로 미룬다 — 배너는 즉시 떠서 시각 싱크는 그대로다. */
    SFX.play('complete', { n: S.combo, factors: D.factorsOf(label).length, delay: sndDelay || 0 });
  }
  function finishBlock(b) {
    /* 사슬 완성 — 남은 소수까지 확정되어 1이 됨 */
    practiceResolve(b, true);   /* [R2-E] 연습 수정 완성 = 재출제 성공 */
    S.completed = (S.completed || 0) + 1;
    var label = b.orig;
    bladeGain(1);
    addScore((160 + 40 * D.factorsOf(label).length) * bladeBonus());
    /* [R3-D] remnant가 사라지는 순간은 이미 완성음·배너가 지난 뒤다. 예전엔 여기서
       두 번째 폭발(버스트+섬광+흔들림)이 무음으로 터져 소리와 어긋났다 — 잔광
       수준으로 줄이고 작은 반짝임 소리를 붙여 '식는' 마무리로 만든다. */
    burst(b.x, b.y, 16 + S.bladeTier * 4);
    ring(b.x, b.y, '255,232,160', b.r * 0.6, b.r * 2.2);
    flash('255,236,180', 0.12);
    shake(4);
    if (!S.ending && !S.done) SFX.play('remnant', { x: panX(b.x) });
    finishBanner(b, 0);   /* [D2] 완성음도 여기서(배너와 함께) — 보통 doSplit에서 이미 울렸다 */
    b.state = 'dead';
    S.blocks = S.blocks.filter(function (x) { return x !== b; });
  }
  /* [A4] 완성 연출(remnant 0.42초) 중에 판이 끝나도 완성 보너스를 먼저 정산한다 */
  function settleRemnants() {
    if (!S) return;
    S.blocks.slice().forEach(function (b) { if (b.state === 'remnant') finishBlock(b); });
  }
  function isPrimeOnlyText(b) {
    if (b.kind !== 'plain') return relMeta(b.kind).mark + ' ' + relMeta(b.kind).ko + ' 완성!';
    var fac = D.factorsOf(b.orig);
    return fac.length <= 1 ? '수정 완성!' : '완전 분해!';
  }

  function removeBlock(b) { b.state = 'dead'; S.blocks = S.blocks.filter(function (x) { return x !== b; }); }

  function mistakeFx(b, p, ang, code) {
    var col = blade(p).rgb;
    if (stroke) {
      stroke.bad = true; stroke.mistakeAt = Date.now();
      /* [R3-B] 튕김 구간을 빠져나왔는지 거리로도 판단할 수 있게 실수 지점을 남긴다.
         mistakeAtX는 보스 오답처럼 지점을 남기지 않는 경로와 구분하는 짝 표시다 */
      stroke.mistakeX = b.x; stroke.mistakeY = b.y; stroke.mistakeR = b.r;
      stroke.mistakeAtX = stroke.mistakeAt;
    }
    S.combo = 0; S.comboT = 0;
    bladeDrop();
    b.flash = 0;
    b.hitT = 0.25;
    deflectSparks(b.x, b.y, col, ang);
    ring(b.x, b.y, '255,120,140', b.r * 0.8, b.r * 1.6);
    /* [A3] 튕긴 순간 규칙만 짧게 — 자세한 개수 비교는 피드/오답 카드가 맡는다 */
    if (b.kind === 'gcd' || b.kind === 'lcm') {
      floatAbove(b, relMeta(b.kind).mark + ' ' + relMeta(b.kind).rule + '!', relMeta(b.kind).col, 13);   /* [R1-D] 예전 -1.25r는 이름표(-1.30r) 정중앙이었다 */
    }
    shake(5, ang);
    /* [D2] 오답 전용음 — 소수·1 베기(hard)와 나누어떨어지지 않는 칼날을 소리로 구분 */
    SFX.play('wrong', { p: p, hard: code === 'prime-whole' || code === 'one-not-prime', x: panX(b.x) });
    /* [R2-A] 피드/모달 표시는 호출 쪽 wrongFeedback가 정책으로 결정한다(여기서 그리면 이중 표시) */
    hitstop(0.028);   /* [C] 오답은 짧게 끊어 정답 베기와 손맛을 구분한다 */
  }

  /* --------------------------------------------------------------- input */
  function strokeBegin(x, y, id) {
    if (!isFinite(x + y)) return;
    strokeSeq++;
    /* [R3-B] 톡 후보를 누른 순간에 붙든다 — 뗄 때까지 수정이 움직여도
       처음 찍은 수정을 본다(빠른 수정일수록 릴리스 시점 판정만으로는 놓쳤다).
       스와이프로 이어지면 이 후보는 쓰지 않는다. */
    var tapB = (S && S.phase === 'fly' && !S.done) ? blockAt(x, y) : null;
    var tapBoss = !tapB && !!(S && S.phase === 'boss' && S.boss && S.boss.state === 'live' &&
      Math.hypot(x - S.boss.x, y - S.boss.y) < S.boss.r * 1.05);
    stroke = { id: id, sx: x, sy: y, lx: x, ly: y, moved: 0, maxDisp: 0, cuts: 0, t: 0, blocks: {},
      bad: false, mistakeAt: 0, mistakeAtX: 0, mistakeX: 0, mistakeY: 0, mistakeR: 0,
      ang: 0, startAt: Date.now(), lastAt: 0, cutIds: {}, lastX: x, lastY: y,
      hist: [{ x: x, y: y }], tapId: tapB ? tapB.id : 0, tapBoss: tapBoss };
  }
  function strokeMove(x, y, atMs) {
    if (!stroke || !isFinite(x + y)) return;
    var dx = x - stroke.lx, dy = y - stroke.ly;
    var len = Math.hypot(dx, dy);
    /* [C3] 이동 거리는 실제 거리로 — 맨해튼 합은 대각선 톡을 스와이프로 오인한다 */
    stroke.moved += len;
    stroke.maxDisp = Math.max(stroke.maxDisp || 0, Math.hypot(x - stroke.sx, y - stroke.sy));
    /* [D2] 긴 스와이프는 지나온 거리마다 휘익 소리가 따라붙는다(속도=밝기).
       [R3-B] 밝기는 구간 길이가 아니라 실제 속도(px/s)로 — 합쳐진(coalesced)
       짧은 구간이 이어져도 빠른 스와이프 소리가 작아지지 않는다.
       실제 재생 간격은 audio 쪽 스로틀(85ms)이 제한한다. */
    /* [R3-B] 카운트다운 중 움직임은 준비 동작 — 재개 시점부터 톡 시간·이동량을
       다시 센다. 안 그러면 미리 눌러 둔 톡이 재개 뒤에도 '오래 누름'으로 탈락했다 */
    if (wrongState === 'count') {
      stroke.sx = x; stroke.sy = y; stroke.moved = 0; stroke.maxDisp = 0;
      stroke.sndMoved = 0;
      stroke.startAt = Date.now();
      var tapNow = (S && S.phase === 'fly' && !S.done) ? blockAt(x, y) : null;
      stroke.tapId = tapNow ? tapNow.id : 0;
      stroke.hist = [{ x: x, y: y }];
      stroke.lx = x; stroke.ly = y;
      return;
    }
    if (stroke.moved - (stroke.sndMoved || 0) > 130) {
      stroke.sndMoved = stroke.moved;
      var spd = (atMs && stroke.lastAt && atMs > stroke.lastAt)
        ? len / ((atMs - stroke.lastAt) / 1000) : 0;
      SFX.play('slash', { p: S.prime, v: spd > 0 ? clamp(spd / 1600, 0.25, 1)
        : clamp(len / 55, 0.25, 1), x: panX(x) });
    }
    if (atMs) stroke.lastAt = atMs;
    /* [R3-B] 긴 구간은 최대 42px 조각으로 나눠 순서대로 판정한다.
       합쳐진 입력이 없는 환경(일부 브라우저·빠른 마우스 플릭)에서는 한 구간이
       200px를 넘기도 하는데, 통째로 판정하면 실수가 나온 뒤쪽 수정이 구간
       나머지와 함께 버려졌다. 조각으로 나누면 튕김 구간을 빠져나온 뒤쪽은
       같은 스와이프 안에서 다시 판정된다. */
    var steps = Math.min(10, Math.max(1, Math.ceil(len / 42)));
    var x0 = stroke.lx, y0 = stroke.ly;
    for (var s = 1; s <= steps; s++) {
      var px = x0 + dx * (s / steps), py = y0 + dy * (s / steps);
      /* [R3-B] 절단 방향은 최근 28px 궤적의 방향 — 합쳐진 입력의 1~3px
         미세 구간마다 방향이 떨리거나, 짧은 플릭이 초기값(수평)으로
         갈라지는 일을 막는다. 곡선에서는 지나온 방향을 따라간다 */
      var hist = stroke.hist;
      var tail = hist[hist.length - 1];
      if (!tail || Math.hypot(px - tail.x, py - tail.y) >= 4) hist.push({ x: px, y: py });
      while (hist.length > 2 && Math.hypot(px - hist[0].x, py - hist[0].y) > 28) hist.shift();
      if (Math.hypot(px - hist[0].x, py - hist[0].y) >= 7) {
        stroke.ang = Math.atan2(py - hist[0].y, px - hist[0].x);
      }
      checkSlices(stroke.lx, stroke.ly, px, py, stroke.ang);
      if (!stroke) return;   /* 오답 카드가 열리며 스와이프가 끊긴 경우 */
      stroke.lx = px; stroke.ly = py;
    }
  }
  /* cancelled=true면 시스템 취소(pointercancel·캡처 상실·일시정지) — 톡 베기는
     하지 않되, 이미 베어 둔 다중 보너스는 그대로 준다 */
  function strokeEnd(cancelled) {
    if (!stroke) return;
    var st = stroke;
    /* [C3] 이미 구간 판정으로 벤(또는 틀린) 스와이프는 톡으로 다시 베지 않는다 —
       살짝 움직이며 벤 수정이 뗄 때 한 번 더 베어지는 이중 판정 방지.
       [R3-B] 톡으로 보는 이동량은 캔버스 크기에 비례시킨다(고정 10px은 큰
       화면에서는 손가락 떨림보다 좁고, 작은 화면에서는 상대적으로 넓었다) */
    var tapR = clamp(Math.min(W || 360, H || 360) * 0.03, 10, 17);
    if (!cancelled && S && !S.done && !S.ending && (st.maxDisp || 0) < tapR && !st.cuts && !st.bad) {
      /* 톡 베기 — 짧게 찍은 경우만. 오래 누르고 있으면 그 사이 수정이 손가락
         아래로 들어와도 베어지지 않는다(의도 없는 베기 방지).
         [R3-B] 누른 순간 붙든 후보(st.tapId)를 먼저 본다 — 수정이 뗄 때까지
         움직였어도 처음 찍은 수정을 베되, 너무 멀어졌으면(2.3r 밖) 놓아준다.
         후보가 없으면 중간·누른 곳·뗀 곳 순으로 다시 찾는다 */
      var tx = (st.sx + st.lx) / 2, ty = (st.sy + st.ly) / 2;
      if (Date.now() - (st.startAt || 0) < 550) {
        var b = null;
        if (st.tapId) {
          for (var i = 0; i < S.blocks.length; i++) {
            var cand = S.blocks[i];
            if (cand.id === st.tapId && cand.state === 'alive' &&
                Math.hypot(tx - cand.x, ty - cand.y) < cand.r * 2.3) { b = cand; break; }
          }
        }
        if (!b) b = blockAt(tx, ty) || blockAt(st.sx, st.sy) || blockAt(st.lx, st.ly);
        if (b) { hitAt(b, rnd(-0.6, 0.6)); }
        else if (S.boss && S.boss.state === 'live' &&
                 ((st.tapBoss && Math.hypot(tx - S.boss.x, ty - S.boss.y) < S.boss.r * 1.7) ||
                  Math.hypot(tx - S.boss.x, ty - S.boss.y) < S.boss.r * 1.05)) {
          bossSlice(S.prime, rnd(-0.6, 0.6));
        } else {
          /* [R3-B] 빈 곳 톡도 입력이 닿았다는 신호를 남긴다 — 무반응으로 느껴지지 않게 */
          ring(tx, ty, blade(S.prime).rgb, 4, 20);
        }
      } else {
        var held = blockAt(tx, ty);
        if (held) floatAbove(held, '톡! 짧게 치면 베어져요', '#bfeaff', 13);   /* [R1-D] 왕관·이름표 위 */
      }
    } else if (st.cuts >= 2 && S && !S.done && !S.ending) {   /* [C4] 종료 확정 뒤 다중 보너스 금지 */
      /* [C] 다중 베기 — 서로 다른 수정 개수 기준, 개수가 늘수록 가파르게, 피버 배율 적용.
         [E] 충전(bladeGain)과 칼날 보너스(bladeBonus)도 함께 유지한다.
         [C3] 중간에 함정을 벴어도 이미 베어 둔 몫까지 전부 취소하지는 않는다 —
         콤보 초기화·칼날 하락으로 이미 벌을 받았으므로 보너스는 절반만 줄인다 */
      var n = st.cuts;
      /* [D4] 다중 보너스는 4중까지만 이차로 키운다 — 5·6중은 이미 개별 베기·완성
         점수를 따로 받으므로, 상한이 없으면 한 번의 스와이프가 스테이지 점수를 지배한다 */
      var bn = Math.min(n, 4);
      var bonus = Math.round((30 * bn * (bn - 1) + 20 * (bn - 1)) * comboMult() * bladeBonus());
      if (st.bad) bonus = Math.round(bonus * 0.5);
      else bladeGain(1);
      addScore(bonus);
      pop(n + '중 슬라이스!',
        '+' + bonus + (st.bad ? ' 함정을 베어 보너스 절반' : (S.fever ? ' 피버 보너스' : ' 연속 베기 보너스')),
        st.bad ? '#ffb3c2' : (S.fever ? '#ffe08a' : '#a8f0ff'), 0.95, 1, 'multi');
      if (n >= 3) burst(st.lastX, st.lastY, 8 + n * 3);
      if (n >= 4 && !st.bad) { flash('168,240,255', 0.14); shake(4.5); }
      SFX.play('multi', { n: n, combo: S.combo });   /* [R3-D] 시작 음정도 현재 콤보를 탄다 */
    }
    if (stroke === st) stroke = null;
  }

  /* 한 스와이프에서 서로 다른 수정을 몇 개 벴는지 — 같은 수정 재베기는 세지 않는다.
     cuts 증가는 여기 한 곳뿐이다(doSplit·bossSlice 모두 이 함수 경유 — 이중 카운트 방지). */
  function registerStrokeCut(id, x, y, r) {
    if (!stroke || stroke.cutIds[id]) return;
    stroke.cutIds[id] = true;
    stroke.cuts++;
    stroke.lastX = x; stroke.lastY = y;
    if (stroke.cuts >= 2) {   /* [C3] 함정을 벤 뒤에도 다중 카운트는 이어진다(보너스만 절반) */
      floatText(x, y + (r || 30) * 1.42, stroke.cuts + '중!', stroke.bad ? '#ffb3c2' : (S.fever ? '#ffe08a' : '#a8f0ff'), 15, { vy: -30, drift: -8, life: 0.9 });   /* [R1-D] 관계 규칙줄(+1.02r) 아래로, 천천히만 상승 */
      ring(x, y, S.fever ? '255,224,138' : '168,240,255', (r || 30) * 0.8, (r || 30) * 1.8);
    }
  }

  function checkSlices(x1, y1, x2, y2, ang) {
    if (!S || S.done || S.ending || wrongState) return;
    /* [C3] 실수 직후는 칼날이 튕긴 구간 — 겹쳐 있는 수정 무리를 한 번의
       제스처로 연달아 틀리거나, 함정 뒤의 정답까지 한꺼번에 베지 않는다.
       [R3-B] 회복 조건은 시간만이 아니다: 0.28초가 지나거나, 손가락이 실수
       지점에서 충분히 멀어지면(무리 밖으로 빠져나가면) 다시 판정한다.
       빠른 스와이프 전체가 0.28초 안에 끝나는데 시간만으로 막으면, 실수 뒤
       멀리 있는 수정까지 같은 스와이프에서 통째로 버려졌다 */
    if (stroke && stroke.mistakeAt && Date.now() - stroke.mistakeAt < 280) {
      var exited = stroke.mistakeAtX === stroke.mistakeAt &&
        Math.hypot(x1 - stroke.mistakeX, y1 - stroke.mistakeY) >
          Math.max(96, (stroke.mistakeR || 0) * 2.4);
      if (!exited) return;
    }
    /* [C3] 한 구간에 걸린 수정은 배열 순서가 아니라 칼날이 지나온 순서(t)대로
       처리한다 — 먼저 벤 합성수가 뒤쪽 함정보다 먼저 확정돼야 억울하지 않다.
       [R3-B] t는 진입 지점 기준(segCircleT). 진입 시점이 사실상 같으면
       (겹친 수정 안에서 스와이프를 시작한 경우 등) 톡 판정과 같은 기준으로
       합성수를 함정보다 먼저 본다 */
    var hits = [], i, b, t;
    if (S.phase === 'boss' && S.boss && S.boss.state === 'live' &&
        !(S.boss.stroke === strokeSeq && S.boss.strokeP === S.prime)) {
      t = segCircleT(x1, y1, x2, y2, S.boss.x, S.boss.y, S.boss.r * (0.98 + bladeReach()));
      if (t >= 0) hits.push({ t: t, boss: true, prio: 0 });
    }
    for (i = 0; i < S.blocks.length; i++) {
      b = S.blocks[i];
      if (b.state !== 'alive') continue;
      /* 같은 스와이프·같은 칼날로는 한 번만. [C3] 스와이프 중에 칼날을 바꿨으면
         (다른 손가락 버튼·숫자키) 같은 수정을 새 칼날로 다시 벨 수 있다 */
      if (b.stroke === strokeSeq && b.strokeP === S.prime) continue;
      t = blockHitT(x1, y1, x2, y2, b);
      if (t >= 0) hits.push({ t: t, b: b, prio: (b.isPrime || b.isOne) ? 1 : 0 });
    }
    hits.sort(function (a, c) {
      return Math.abs(a.t - c.t) > 0.001 ? a.t - c.t : a.prio - c.prio;
    });
    for (i = 0; i < hits.length; i++) {
      if (wrongState) return;   /* 오답 카드가 열렸으면 같은 스와이프의 나머지는 베지 않는다 */
      var badBefore = !!(stroke && stroke.bad);
      if (hits[i].boss) {
        if (!S.boss || S.boss.state !== 'live') continue;
        S.boss.stroke = strokeSeq; S.boss.strokeP = S.prime;
        bossSlice(S.prime, ang);
      } else {
        b = hits[i].b;
        if (b.state !== 'alive') continue;
        b.stroke = strokeSeq; b.strokeP = S.prime;
        hitAt(b, ang);
      }
      if (wrongState) return;
      /* [C3] 이 구간에서 실수가 나왔으면 구간 나머지는 베지 않는다(연쇄 처벌 방지) */
      if (stroke && stroke.bad && !badBefore) return;
    }
  }
  function hitAt(b, ang) {
    b.hitT = 0.18;
    cutBlock(b, S.prime, ang);
  }
  function blockAt(x, y) {
    var best = null, bs = 1e9;
    for (var i = 0; i < S.blocks.length; i++) {
      var b = S.blocks[i];
      if (b.state !== 'alive') continue;
      var nd = blockNormDist(x, y, b, true);
      if (nd > 1) continue;
      /* [C3] 합성수와 함정이 겹쳐 있으면 합성수를 우선한다 — 찍은 자리에 둘 다
         있을 때 함정 쪽이 중심에 조금 더 가깝다는 이유로 벌받지 않게.
         함정만 있을 때, 또는 함정을 확실히 더 정확히 찍었을 때는 그대로 함정이다 */
      var score = nd + ((b.isPrime || b.isOne) ? 0.35 : 0);
      if (score < bs) { bs = score; best = b; }
    }
    return best;
  }

  /* [R3-C] 이 칼날이 처음 열리는 캠페인 단계 배지(③ 등) — 잠금 안내용 */
  function bladeUnlockBadge(p) {
    for (var i = 0; i < D.STAGES.length; i++)
      if (D.STAGES[i].blades.indexOf(p) >= 0) return D.STAGES[i].badge;
    return '';
  }
  /* [R3-C] 교체·거부 반응 애니메이션 재시작 — 연타해도 매번 처음부터 튄다 */
  function pulseBlade(p, cls) {
    for (var i = 0; i < el.bblades.length; i++) {
      var b = el.bblades[i];
      if (+b.getAttribute('data-prime') !== p) continue;
      b.classList.remove('swap', 'deny');
      void b.offsetWidth;   /* 리플로우로 애니메이션을 확실히 재시작 */
      b.classList.add(cls);
      return;
    }
  }

  function selectPrime(p) {
    /* [R2-C] 오답 카드 본문·도움말에서는 막고, 카운트다운·일시정지에서는 교체를 허용한다 */
    if (!S || S.done || S.ending || helpOpen || wrongState === 'card') return;
    if (S.blades.indexOf(p) < 0) {
      /* [R3-C] 잠긴 칼날 — 버튼이 좌우로 흔들리고, 언제 열리는지까지 알린다.
         지금 쓸 수 있는 칼날을 함께 적어 다음 행동이 바로 보이게 한다 */
      SFX.play('locked');
      pulseBlade(p, 'deny');
      var badge = bladeUnlockBadge(p);
      toast(badge
        ? '×' + p + ' 칼날은 ' + badge + ' 단계에서 열려요 — 지금은 ×' + S.blades.join('·×') + '만 쓸 수 있어요'
        : '이 스테이지에서는 ×' + p + ' 칼날이 아직 잠겨 있어요', 1900);
      return;
    }
    if (S.prime === p) {
      /* [R3-C] 이미 든 칼날을 다시 눌러도 조용히 무시하지 않는다 —
         작은 팝+틱으로 '입력은 받았다, 이미 이 칼날이다'를 확인시킨다.
         코칭·조준 보호 등 상태는 건드리지 않는다 */
      pulseBlade(p, 'swap');
      SFX.play('tick');
      return;
    }
    S.prime = p;
    S.coachSwitched = true; S.coachSwitchAt = S.elapsed;   /* [B4] 코칭 마지막 단계 */
    /* [C] 칼날 교체 하이라이트 잔상 제거 — 옛 칼날 색 궤적·절단선을 즉시 비워
       새 칼날 움직임부터 새 색으로만 그어진다(버튼 하이라이트도 CSS transition 없이 즉시 전환).
       [R3-C] 단, 스와이프 도중 교체(다른 손가락·숫자키)에서는 궤적을 지우지 않는다 —
       궤적은 구간마다 칼날 색이 따로 기록돼 있어(drawTrail) 교체 지점이 색 경계로
       그대로 보이고, 지우면 칼끝 글로우까지 사라져 베기가 끊긴 것처럼 느껴진다 */
    if (!stroke) {
      S.trail.length = 0;
      S.slashes.length = 0;
      S.trailFlash = 0;
    }
    /* [B] 칼날을 실제로 바꾼 경우에만 자동 이동 보호를 푼다(의도한 베기).
       다음 판으로 칼날을 저장하지 않는다 — 시작 칼날은 항상 ×2 */
    S.kbGuardUntil = 0;
    SFX.play('blade', { p: p });   /* [D2] 칼날마다 다른 음정 */
    syncBlades();
    pulseBlade(p, 'swap');   /* [R3-C] 새 칼날 버튼이 한 번 튀어 교체가 눈에 박힌다 */
    setPrompt(); /* 프롬프트의 '칼날 ×N'도 교체 즉시 갱신 */
    if (stroke) {
      /* [R3-C] 교체 중 베기 — 틀린 칼날로 튕긴 직후의 0.28초 구간 소비(checkSlices)를
         교체가 풀어 준다. 일부러 칼날을 바꾼 것은 교정 의도이므로, 계속 긋는
         스와이프가 새 칼날로 즉시 다시 베어야 한다(다중 보너스 절반인 stroke.bad는 유지) */
      stroke.mistakeAt = 0;
      /* 손가락이 멈춘 채 교체한 경우 — 이 스와이프로 이미 닿았던(옛 칼날로
         튕겼거나 한 번 벤) 수정을 새 칼날로 바로 재판정한다. 아직 닿은 적
         없는 수정·함정은 교체만으로 베어지지 않고, 다음 움직임 구간에서
         평소대로 판정된다. 카운트다운·모달 중에는 checkSlices가 스스로 막는다 */
      if ((stroke.maxDisp || 0) >= 10 && !wrongState && !paused) {
        var engaged = !!(S.boss && S.boss.state === 'live' && S.boss.stroke === strokeSeq &&
          segCircleT(stroke.lx, stroke.ly, stroke.lx, stroke.ly, S.boss.x, S.boss.y, S.boss.r) >= 0);
        for (var bi = 0; !engaged && bi < S.blocks.length; bi++) {
          var bb = S.blocks[bi];
          engaged = bb.state === 'alive' && bb.stroke === strokeSeq &&
            blockHitT(stroke.lx, stroke.ly, stroke.lx, stroke.ly, bb) >= 0;
        }
        if (engaged) checkSlices(stroke.lx, stroke.ly, stroke.lx, stroke.ly, stroke.ang);
      }
    }
  }

  /* keyboard target */
  function targetList() {
    var list = S.blocks.filter(function (b) { return b.state === 'alive'; });
    list.sort(function (a, b) { return (a.x - b.x) || (a.y - b.y) || (a.id - b.id); });
    return list;
  }
  function setKbTarget(b) { S.kbTargetId = b.id; S.kbTargetX = b.x; }
  /* [C3] 조준은 인덱스가 아니라 수정 id로 붙든다 — 수정이 움직이거나 새 수정이
     끼어들어도 조준이 다른 수정으로 건너뛰지 않는다. 조준하던 수정이 사라지면
     가장 가까운 수정으로 옮기되, 자동 이동 보호(0.6초)를 걸어 연타 오답을 막는다 */
  function kbTarget(list) {
    list = list || targetList();
    if (!list.length) { S.kbTargetId = 0; return null; }
    var i, b = null;
    for (i = 0; i < list.length; i++) if (list[i].id === S.kbTargetId) { b = list[i]; break; }
    if (!b) {
      var had = !!S.kbTargetId, lx = fin(S.kbTargetX, list[0].x), bd = 1e9;
      b = list[0];
      for (i = 0; i < list.length; i++) {
        var d = Math.abs(list[i].x - lx);
        if (d < bd) { bd = d; b = list[i]; }
      }
      if (had && S.kbMode) S.kbGuardUntil = Math.max(S.kbGuardUntil || 0, Date.now() + 600);
    }
    setKbTarget(b);
    return b;
  }
  function moveTarget(dir) {
    var list = targetList();
    if (!list.length) return;
    S.kbMode = true;
    var cur = kbTarget(list);
    /* [B] 조준 이동 속도 완화 — 키를 누르고 있어도 0.1초에 한 칸씩만 이동.
       [C3] 스로틀에 걸린 입력은 자동 이동 보호를 풀지 않는다(실제로 옮겼을 때만) */
    var now = Date.now();
    if (now - (S.kbMoveAt || 0) < 100) return;
    S.kbMoveAt = now;
    /* [C3] 끝에서는 반대쪽 끝으로 감긴다 — 막다른 곳에서 키가 죽지 않는다 */
    var idx = (list.indexOf(cur) + dir + list.length) % list.length;
    setKbTarget(list[idx]);
    S.kbGuardUntil = 0;   /* [B] 방향키로 직접 조준을 옮긴 경우에만 자동 이동 보호 해제 */
    SFX.play('tick');
  }
  function moveTargetEdge(last) {
    var list = targetList();
    if (!list.length) return;
    S.kbMode = true;
    S.kbMoveAt = Date.now();
    setKbTarget(last ? list[list.length - 1] : list[0]);
    S.kbGuardUntil = 0;
    SFX.play('tick');
  }
  /* [C3] Q/E — 잠긴 칼날은 건너뛰고 쓸 수 있는 칼날만 순환한다 */
  function cycleBlade(dir) {
    if (!S || helpOpen || wrongState === 'card' || !S.blades.length) return;   /* [R2-C] selectPrime과 같은 기준 */
    var i = S.blades.indexOf(S.prime);
    selectPrime(S.blades[(i + dir + S.blades.length) % S.blades.length]);
  }
  /* [C3] 보호 시간에 Enter를 눌러도 조용히 무시하지 않는다 — 왜 안 베어지는지 알린다 */
  function kbGuardFeedback(now, b) {
    if (now - (S.kbGuardFxAt || 0) < 350) return;
    S.kbGuardFxAt = now;
    SFX.play('tick');
    if (b) floatAbove(b, '조준이 바뀌었어요 · 잠깐만요', '#bfeaff', 13);   /* [R1-D] 조준 링(1.42r) 안쪽에 겹치지 않게 */
    else floatText(W / 2, H * 0.42, '조준이 바뀌었어요 · 잠깐만요', '#bfeaff', 13);
  }
  function slashTarget() {
    if (wrongState || !S || S.done || S.ending) return;
    S.kbMode = true;
    var now = Date.now();
    /* [B] 조준 자동 이동 완화 — 베어 낸 수정이 사라지면 조준이 다음 수정으로
       넘어간다. 그 상태에서 칼날도 안 바꾸고 Enter를 연타하면 의도치 않은
       오답이 되므로:
       · 키보드 베기 사이 최소 0.3초(바뀐 남은 수를 읽을 시간)
       · 대상이 다음 수정으로 자동 이동한 뒤 0.6초는 Enter를 받지 않음
         (칼날 교체나 방향키 이동으로 의도를 보이면 즉시 해제)
       [C3] 보스전에도 같은 간격을 적용한다 — 예전에는 보스만 연타가 그대로
       들어가 틀린 칼날 연타로 시간만 깎였다 */
    if (S.phase === 'boss' && S.boss && S.boss.state === 'live') {
      if (now < (S.kbGuardUntil || 0)) { kbGuardFeedback(now, null); return; }
      if (now - (S.kbSlashAt || 0) < 300) return;
      var boss = S.boss, idx = boss.idx;
      /* [R3-D] 사전 스윙선과 실제 절단 각도를 하나로 — 예전엔 선은 고정 대각선,
         파편은 무작위 각도로 갈라져 보이는 방향과 갈라지는 방향이 달랐다 */
      var bang = rnd(-0.7, 0.7);
      slashLine(boss.x - Math.cos(bang) * boss.r * 1.05, boss.y - Math.sin(bang) * boss.r * 1.05,
        boss.x + Math.cos(bang) * boss.r * 1.05, boss.y + Math.sin(bang) * boss.r * 1.05);
      SFX.play('slash', { p: S.prime, v: 0.6, x: panX(boss.x) });
      bossSlice(S.prime, bang);
      S.kbSlashAt = now;
      if (!S.boss || S.boss.idx !== idx || S.boss.state !== 'live') S.kbGuardUntil = now + 500;
      return;
    }
    var b = kbTarget();
    if (!b) {
      /* [R5-D] 벨 수정이 없을 때 Enter가 무반응이면 키가 안 먹는 줄 안다 */
      if (now - (S.kbGuardFxAt || 0) >= 600) {
        S.kbGuardFxAt = now;
        SFX.play('tick');
        floatText(W / 2, H * 0.42, '아직 벨 수정이 없어요', '#bfeaff', 13);
      }
      return;
    }
    if (now < (S.kbGuardUntil || 0)) { kbGuardFeedback(now, b); return; }
    if (now - (S.kbSlashAt || 0) < 300) return;
    var kang = rnd(-0.8, 0.8);   /* [R3-D] 스윙선=절단 각도 (보스와 동일) */
    slashLine(b.x - Math.cos(kang) * b.r * 1.18, b.y - Math.sin(kang) * b.r * 1.18,
      b.x + Math.cos(kang) * b.r * 1.18, b.y + Math.sin(kang) * b.r * 1.18);
    SFX.play('slash', { p: S.prime, v: 0.6, x: panX(b.x) });   /* [D2] 키보드 베기도 같은 휘익 */
    hitAt(b, kang);
    S.kbSlashAt = now;
    if (b.state !== 'alive') S.kbGuardUntil = now + 600;
    else S.kbTargetX = b.x;
  }
  function slashLine(x1, y1, x2, y2, p, near) {
    if (!S || !isFinite(x1 + y1 + x2 + y2)) return;
    /* [R3-D] 키보드 사전 스윙선처럼 같은 중심에 방금 그은 선이 있으면 교체한다 —
       스윙선+절단선이 겹쳐 두 줄로 보이던 것을 막는다 */
    if (near && isFinite(near.x + near.y)) {
      for (var i = S.slashes.length - 1; i >= 0; i--) {
        var o = S.slashes[i];
        if (o.life > o.max * 0.45 &&
            Math.hypot((o.x1 + o.x2) / 2 - near.x, (o.y1 + o.y2) / 2 - near.y) < (near.r || 40) * 0.7) {
          S.slashes.splice(i, 1);
        }
      }
    }
    S.slashes.push({ x1: x1, y1: y1, x2: x2, y2: y2, life: 0.17, max: 0.17, p: p || S.prime });
    capFx(S.slashes, 12);
  }

  /* ------------------------------------------------------------------ fx */
  /* [R3-D] 방향 흔들림 — 베기 각도를 주면 절단면 법선 방향으로 감쇠 진동한다.
     예전엔 매 프레임 무작위 지터라 화면이 '떨리는' 느낌뿐, 벤 방향의 반동이 없었다.
     각도 없이 부르면(피버·보스 등장 등) 기존 무작위 흔들림 그대로다. */
  function shake(m, ang) {
    if (!S) return;
    var amp = REDUCED ? m * 0.25 : m;
    if (amp >= (S.shake || 0)) {
      S.shake = amp;
      S.shakeAng = isFinite(ang) ? ang + Math.PI / 2 : null;
      S.shakeT = 0;
    }
  }
  /* [C] 히트스톱 — 이미 걸린 더 긴 정지를 덮어쓰지 않고, 모션 축소 설정에서는 짧게.
     [R3-D] 전체 길이(freezeMax)도 함께 기록해 해제 가속 곡선(update)에 쓴다 */
  function hitstop(sec) {
    if (!S) return;
    var v = Math.min(0.12, REDUCED ? sec * 0.35 : sec);
    if (v > (S.freeze || 0)) { S.freeze = v; S.freezeMax = v; }
  }
  /* [R3-D] 약한 섬광이 강한 섬광의 색을 덮어쓰지 않게 — 피버 금빛이 보스 섬광을
     지우던 식의 색 튐을 막는다 */
  function flash(col, a) {
    if (!S) return;
    var v = REDUCED ? a * 0.4 : a;
    if (v >= (S.flash || 0)) { S.flashCol = col; S.flash = v; }
  }
  /* [R3-D] 파티클 예산 — 화면에 이미 많이 떠 있으면 새 파편을 줄여 정보 가림과
     프레임 저하를 함께 막는다. 상한(capParts)에서 오래된 파편이 갑자기 사라지는
     일도 그만큼 줄어든다 */
  function fxBudget() {
    if (!S) return 1;
    var load = S.parts.length + S.shards.length * 3;
    var k = load > 200 ? 0.45 : (load > 140 ? 0.7 : 1);
    return REDUCED ? k * 0.6 : k;
  }
  function fxCount(n) { return Math.max(3, Math.round(n * fxBudget())); }
  /* 파티클 상한 — 어떤 연출이 겹쳐도 배열이 무한히 자라지 않게 가장 오래된 것부터 버린다 */
  function capFx(arr, max) { if (arr.length > max) arr.splice(0, arr.length - max); }
  function capParts() { if (S) capFx(S.parts, 260); }

  function addScore(v) { if (S) S.score = fin(S.score, 0) + Math.round(fin(v, 0)); }

  /* [C] 콤보 피버 — 12콤보 피버(×1.3) · 24콤보 슈퍼 피버(×1.6), 점수 인플레 완화 */
  function feverTier() {
    if (!S) return 0;
    return S.combo >= 24 ? 2 : (S.combo >= 12 ? 1 : 0);
  }
  function syncFever() {
    if (!S) return;
    S.fever = feverTier();
    clsSet(document.body, 'fever', S.fever >= 1);
    clsSet(document.body, 'fever2', S.fever >= 2);
    if (el.comboChip) el.comboChip.classList.toggle('fever', S.fever >= 1);
  }
  /* [R8] 콤보 마일스톤('N 콤보!') 자리 — drawOverlay의 콤보 글자 배치와 같은 식으로
     실제 콤보 글자·게이지 바 아래를 돌려준다. 자리가 없으면 null(생략).
     예전 고정 앵커(H*0.17+60)는 짧은 가로 캔버스에서 보스 코어·요청 칩 한가운데
     (740×420·844×390·568×320)에, 세로 보스에서도 흔들리는 칩 위에 떨어졌다 */
  function comboMilestoneAnchor() {
    if (!S || !(W > 0) || !(H > 0)) return null;
    var compact = H < 460;
    var comboFs = clamp(W * 0.05, 20, 34);
    if (compact) comboFs = Math.min(comboFs, Math.max(13, H * 0.045));
    /* 높이<340 보스 구간은 캔버스 콤보 글자를 이미 접는다 — 마일스톤도 같이 접는다 */
    if (compact && H < 340 && S.phase === 'boss' && S.boss) return null;
    var comboY = H * 0.17;
    var chainBot = chainBottomY();
    if (chainBot) comboY = Math.min(Math.max(comboY, chainBot + comboFs * 0.95), H * 0.46);
    if (compact && S.phase === 'boss' && S.boss) {
      var barBot = 12 + feedShift() + 9 + 12 + clamp(W * 0.026, 11, 15) * 0.6 + 2;
      comboY = Math.max(comboY, barBot + comboFs * 0.72 + 2);
    }
    var fs = Math.max(16, W < 420 ? 12 : 13), h = fs + 11;
    var y = comboY + comboFs * 0.72 + 6 + h / 2;
    var tw = floatMeasure(S.combo + ' 콤보!', fs);
    var half = Math.min(W / 2, tw / 2 + 16);
    var x = Math.max(half, W - 16 - half);
    var box = { l: x - tw / 2 - 9, r: x + tw / 2 + 9, t: y - h / 2, b: y + h / 2 };
    /* 보스 요청 칩(흔들림 폭 포함)과 겹치면 생략 — 콤보 수는 콤보 글자가 계속 보여 준다 */
    if (S.boss && S.boss._chipBox) {
      var cbox = S.boss._chipBox;
      var bsway = W * Math.min(0.27, 0.19 + S.boss.idx * 0.035);
      if (box.r > cbox.l - bsway - 4 && box.l < cbox.r + bsway + 4 &&
          box.b > cbox.t - 4 && box.t < cbox.b + 4) return null;
    }
    /* 다른 플로트 알약과 겹치면 생략(레인 이동을 하지 않는 고정 앵커라서) */
    for (var i = 0; i < S.floats.length; i++) {
      var o = S.floats[i];
      if (Math.abs(o.x - x) < (o.w + tw) / 2 + 18 && Math.abs(o.y - y) < (o.h + h) / 2 + 4) return null;
    }
    return { x: x, y: y, ringX: x, ringY: comboY };
  }
  function addCombo(n) {
    if (!S) return;
    adaptGood();   /* [R3-E] 정답 베기(보스 포함)마다 연속 성공 적응 */
    var prevTier = feverTier();
    S.combo += n;
    S.comboPulse = 1;   /* [C] 콤보 숫자가 한 번 튀는 펀치 — drawOverlay에서 감쇠와 함께 쓴다 */
    var tier = feverTier();
    S.comboMax = tier >= 2 ? 3.8 : (tier ? 3.4 : 2.6); /* [D4] 피버·슈퍼 피버는 유지 시간도 단계 보상 */
    S.comboT = S.comboMax;
    var sndDelay = S.comboSndDelay || 0; S.comboSndDelay = 0;   /* [R3-D] 한 번만 소비 */
    if (S.combo > S.maxCombo) S.maxCombo = S.combo;
    if (tier > prevTier) {
      pop(tier >= 2 ? '슈퍼 피버!' : '피버!', S.combo + ' 콤보 · 베기 점수 ×' + comboMult().toFixed(1), '#ffe08a', 1.1, 1, 'fever'); /* [D4] 완성·통과 고정 보너스에는 배율이 붙지 않음을 문구로 구분 */
      /* [R3-D] 피버 진입 연출은 화면 중앙(수정·배너 자리)이 아니라 콤보 칩 쪽에서 —
         섬광·버스트가 읽어야 할 숫자를 덮지 않게 강도도 한 단계 낮춘다 */
      flash('255,214,110', tier >= 2 ? 0.3 : 0.22);
      shake(tier >= 2 ? 6.5 : 5);
      burst(W - 74, H * 0.17, tier >= 2 ? 20 : 14);
      SFX.play('fever', { n: S.combo, tier: tier, delay: sndDelay || 0 });
    } else if (S.combo > 1 && S.combo % 5 === 0) {
      /* [C] 5콤보마다 마일스톤 — 팝업 슬롯을 쓰지 않고 콤보 숫자 아래에 띄운다 */
      /* [R8] 고정 앵커 → 실제 콤보 글자 자리 기준(comboMilestoneAnchor), 자리가 없으면 생략 */
      var msAnchor = comboMilestoneAnchor();
      if (msAnchor) {
        floatText(msAnchor.x, msAnchor.y, S.combo + ' 콤보!', '#ffe08a', 16, { lane: false, life: 1.0, vy: -30, drift: -8 });   /* [R1-D] HUD 고정 앵커 — 레인 이동·콤보 알약 침범 금지 */
        ring(msAnchor.ringX, msAnchor.ringY, '255,214,110', 10, 40);
      }
      SFX.play('combo', { n: S.combo, delay: (sndDelay || 0) * 0.6 });   /* [D2] 실제 콤보 수 → audio가 5음계 음정으로 변환 */
    }
    syncFever();
  }

  /* ------------------------------------------------------------ 칼날 성장
     콤보(2.6초 타이머)와 분리된 누적 축. 정답 행동마다 충전이 쌓여 Lv.0~4로
     각성하고, 실패하면 1단계만 하락한다(전부 잃지 않음). 콤보 타이머가
     꺼져도 칼날은 그대로 — '잘한 만큼 남는다'가 이 시스템의 약속이다.
     효과는 연출·보너스·합성수 판정 폭뿐, 정답 판정(validPrime)은 불변. */
  var BLADE_TIERS = ['일반 칼날', '빛나는 칼날', '예리한 칼날', '수정 칼날', '전설 칼날'];
  var BLADE_AT = [0, 5, 12, 20, 30];   /* [D4] 각 티어 도달 충전량 — 예전 곡선은 ① 중반(12번째 수정)에 Lv.4가 끝나 성장이 사라졌다 */
  function bladeTierOf(charge) {
    var t = 0;
    for (var i = 1; i < BLADE_AT.length; i++) if (charge >= BLADE_AT[i]) t = i;
    return t;
  }
  function bladeBonus() { return 1 + (S ? (S.bladeTier || 0) : 0) * 0.08; }  /* 단계당 점수 +8% */
  function bladeReach() { return (S ? (S.bladeTier || 0) : 0) * 0.04; }       /* 합성수 판정 폭 +4%/단계 */
  function bladeGain(n) {
    if (!S || S.done) return;
    var before = S.bladeTier || 0, chargeBefore = S.bladeCharge || 0;
    S.bladeCharge = Math.min(34, chargeBefore + n); /* [D4] Lv.4 위 4칸은 하락 때 일부 보존되는 완충 */
    S.bladeTier = bladeTierOf(S.bladeCharge);
    if (S.bladeTier > (S.bladeMax || 0)) S.bladeMax = S.bladeTier;
    /* [R4-B] 충전이 실제로 늘어난 정답마다 펄스를 켠다 — 동굴 보석·궤적 머리가
       한 번 밝아져 '쌓였다'가 각성 순간만이 아니라 매 정답에 보인다.
       Lv.4 상한(34)에 닿아 더 못 쌓이는 정답도 펄스는 켜서 MAX 유지가 무반응이 아니게 한다 */
    if (S.bladeCharge > chargeBefore || S.bladeTier >= BLADE_AT.length - 1) S.bladePulse = 1;
    if (S.bladeTier > before) {
      /* [R4-B] 점등 파동은 새로 열린 티어 띠(보석 6개)를 순서대로 훑는다(drawBladeCave) */
      S.bladeUpFx = 1; S.bladeUpFrom = before; S.bladeDropFx = 0;
      pop('⚔ 칼날 각성 Lv.' + S.bladeTier,
        BLADE_TIERS[S.bladeTier] + ' — 궤적이 넓어지고 보너스 +' + (S.bladeTier * 8) + '%',
        '#ffe6a6', 1.1, 1, 'blade');
      SFX.play('item'); /* [D4] 각성은 피버와 다른 소리 — 두 보상이 같은 신호로 뭉개지지 않게 */
      flash(blade(S.prime).rgb, 0.18);
      if (el.bladeChip) {
        el.bladeChip.classList.remove('up', 'down');   /* [R4-B] 하락 흔들림과 겹치지 않게 */
        void el.bladeChip.offsetWidth;
        el.bladeChip.classList.add('up');
      }
    }
  }
  function bladeDrop() {
    if (!S || S.done) return;
    /* 한 번의 스와이프로 여러 개를 틀려도 하락은 1.2초에 한 번만 */
    if (S.elapsed - (S.bladeDropAt === undefined ? -9 : S.bladeDropAt) < 1.2) return;
    S.bladeDropAt = S.elapsed;
    var tier = S.bladeTier || 0;
    if (tier <= 0) {
      /* [R4-B] Lv.0에서도 충전 2칸이 조용히 사라지면 동굴 보석이 왜 어두워졌는지
         알 수 없다 — 토스트까지는 띄우지 않되(오답 피드와 중복) 칩 흔들림과
         부분 점등 보석의 깜빡임(drawBladeCave)으로 감소를 알린다 */
      var lost0 = Math.min(2, S.bladeCharge || 0);
      S.bladeCharge = Math.max(0, (S.bladeCharge || 0) - 2);
      if (lost0 > 0) { S.bladeDropFx = 0.65; S.bladeDropFrom = 0; S.bladePulse = 0; bladeChipDown(); }
      return;
    }
    /* 1단계 하락하되 그 단계 중간에서 시작 — 3~5번 정답이면 복구된다.
       [D4] 티어 위로 쌓아 둔 초과 충전은 최대 2칸까지 보존해, 오래 유지한 만큼 덜 억울하게 */
    var lo = BLADE_AT[tier - 1], hi = BLADE_AT[tier];
    S.bladeCharge = lo + Math.floor((hi - lo) / 2) +
      Math.min(2, Math.max(0, (S.bladeCharge || 0) - hi));
    S.bladeTier = tier - 1;
    /* [R4-B] 하락을 '잃었다'에서 끝내지 않고 복구까지 남은 정답 수를 함께 알린다 —
       중간 충전에서 시작하므로 보통 3~5번이면 되돌아온다는 약속이 숫자로 보인다 */
    S.bladeDropFx = 1; S.bladeDropFrom = tier; S.bladeUpFx = 0; S.bladePulse = 0;
    bladeChipDown();
    bladeDropEmbers(tier);
    toast('칼날이 무뎌졌어요 — Lv.' + S.bladeTier + ' ' + BLADE_TIERS[S.bladeTier] +
      ' · 정답 ' + (BLADE_AT[tier] - S.bladeCharge) + '번이면 Lv.' + tier + ' 복구', 1900);
  }
  /* [R4-B] 하락 칩 피드백 — 각성(up)의 거울상. 아래로 처지며 흔들리고 채도가 빠진다(park.css .down) */
  function bladeChipDown() {
    if (!el.bladeChip) return;
    el.bladeChip.classList.remove('down', 'up');
    void el.bladeChip.offsetWidth;
    el.bladeChip.classList.add('down');
    /* 애니메이션이 끝나면 클래스를 걷어낸다 — 남겨 두면 park.css 뒤 규칙인 .down이
       near 맥동·전설 흐름 애니메이션을 영구히 덮는다(모션 축소에서는 채도만 0.56초) */
    clearTimeout(el.bladeChip._downT);
    el.bladeChip._downT = setTimeout(function () {
      if (el.bladeChip) el.bladeChip.classList.remove('down');
    }, 560);
  }
  /* [R4-B] 잃은 티어 띠의 동굴 보석에서 재가 떨어진다 — 점등이 꺼지는 자리가
     화면 가장자리라 시선이 수정에 있어도 '축적이 줄었다'가 주변시로 잡힌다.
     보석 위치는 drawBladeCave와 같은 CAVE_GEMS 고정 시드를 공유한다 */
  function bladeDropEmbers(fromTier) {
    if (!S || REDUCED || !W || !H || typeof CAVE_GEMS === 'undefined') return;
    var base = (fromTier - 1) * 6;
    for (var i = 0; i < 6; i++) {
      var g = CAVE_GEMS[base + i];
      if (!g) continue;
      for (var j = 0; j < 2; j++) {
        var lf = rnd(0.45, 0.85);
        S.parts.push({
          kind: 'spark', x: g.fx * W + rnd(-4, 4), y: g.fy * H + rnd(-3, 3),
          vx: rnd(-16, 16), vy: rnd(18, 64), g: 300,
          life: lf, max: lf, r: rnd(1.1, 2.3),
          rgb: j ? '150,168,196' : '255,214,140'
        });
      }
    }
    capParts();
  }
  function bladeProgress() {
    /* 다음 티어까지 진행률 0~1 (최고 티어면 1) */
    if (!S) return 0;
    var tier = S.bladeTier || 0;
    if (tier >= BLADE_AT.length - 1) return 1;
    var lo = BLADE_AT[tier], hi = BLADE_AT[tier + 1];
    return clamp(((S.bladeCharge || 0) - lo) / (hi - lo), 0, 1);
  }

  /* [R1-D] 플로팅 라벨 레이어 — 수정 위 라벨이 숫자와 겹치던 원인 셋을 한곳에서 고친다.
     ① 앵커가 수정 안쪽이었다: 팁은 -1.12r(POLY)인데 라벨은 -0.8~-0.9r, 이름표는 -1.30r인데
        오답 라벨은 -1.25r로 이름표 정중앙이었다.
     ② 라벨이 거의 안 움직였다: vy -46에 감쇠 pow(0.013,dt)면 총 상승이 약 11px뿐이라,
        베기 뒤 -0.46g로 재도약해 50~120px 솟는 수정 숫자가 라벨을 그대로 관통했다.
     ③ 수명 1.1초 고정 + 처음부터 선형 페이드라 학습 문구(8÷2=4)가 절반쯤 지워진 채 읽혔고,
        동시 라벨끼리 겹침 방지(레인)가 없었다.
     대책: floatAbove/floatBelow가 팁·왕관·이름표·보스 칩을 피한 앵커를 계산하고 라벨이
     솟는 수정을 위로만 따라가는 래칫 추종을 걸며, floatText가 실측 폭·레인 스태킹·
     길이 비례 수명·알약 배경을 맡는다. */
  function floatMeasure(text, fs) {
    if (ctx) { ctx.font = '900 ' + fs + 'px ' + FONT; return ctx.measureText(text).width; }
    return String(text).length * fs * 0.72;   /* ctx 없는 극초기 폴백 */
  }
  function floatText(x, y, text, col, size, opt) {
    if (!S || !isFinite(x + y)) return;
    opt = opt || {};
    text = String(text);
    var fs = Math.max(size || 13, W < 420 ? 12 : 13);
    var w = floatMeasure(text, fs);
    /* [R1-D] 긴 관계 문구가 좁은 캔버스에서 잘리는 대신 글자를 줄여 한 줄에 넣는다 */
    if (w > W - 40 && W > 80) { fs = Math.max(10.5, fs * (W - 40) / w); w = floatMeasure(text, fs); }
    /* [R10] 좌우 여유 10→16 — 보스가 화면 오른쪽 끝까지 흔들릴 때 긴 결과 알약
       (∪ 전부 모으기 ×2 ✓ · 남은 곱 6)이 캔버스 가장자리·상태 링에 닿아 오려 보였다 */
    var half = Math.min(W / 2, w / 2 + 16);   /* 알약 패딩 포함 실측 절반 폭 */
    x = clamp(x, half, Math.max(half, W - half));
    var h = fs + 11;
    /* [R8] 허용 띠(opt.minY/opt.maxY) — 보스 라벨은 요청 칩 아래·코어 위 빈 띠에만
       머문다. 예전에는 레인 스태킹이 위로만 쌓아 칩 위(보스 바·최상단)까지 올라갔다 */
    var boundMin = (typeof opt.minY === 'number' && isFinite(opt.minY)) ? opt.minY : h / 2 + 4;
    boundMin = Math.max(boundMin, h / 2 + 4);
    var boundMax = (typeof opt.maxY === 'number' && isFinite(opt.maxY)) ? opt.maxY : H - h / 2 - 4;
    boundMax = Math.min(boundMax, H - h / 2 - 4);
    if (boundMax < boundMin) boundMax = boundMin;
    y = clamp(y, boundMin, Math.max(boundMin, boundMax));
    /* [R1-D] 같은 문구가 같은 자리에서 반복되면(톡!·조준 안내) 쌓지 않고 수명만 되살린다 */
    for (var d = 0; d < S.floats.length; d++) {
      var dup = S.floats[d];
      if (dup.text === text && Math.abs(dup.x - x) < 84 && Math.abs(dup.y - y) < 40) {
        dup.x = x; dup.y = y; dup.t = 0; dup.life = dup.max;
        if (opt.followX) { dup.followX = opt.followX; dup.fx0 = opt.followX.x; }
        if (opt.followY) { dup.followY = opt.followY; dup.dy = y - opt.followY.y; }
        return;
      }
    }
    /* [R1-D] 레인 스태킹 — 기존 라벨 알약과 겹치면 한 줄씩 위로, 위가 막히면 아래로 비킨다.
       다중 베기에서 이웃 수정 라벨(간격 ~0.19W)끼리 뭉개지던 것을 막는다. */
    if (opt.lane !== false) {
      var step = h + 5, cand = [y, y - step, y - step * 2, y - step * 3, y + step];   /* 아래로는 한 줄만 — 숫자 쪽으로 더 내려가지 않는다 */
      var placedFree = false;
      for (var ci = 0; ci < cand.length; ci++) {
        var cy = cand[ci];
        if (cy < boundMin - 0.01 || cy > boundMax + 0.01) continue;
        var hit = false;
        for (var j = 0; j < S.floats.length; j++) {
          var o = S.floats[j];
          if (Math.abs(o.x - x) < (o.w + w) / 2 + 18 && Math.abs(o.y - cy) < (o.h + h) / 2 + 4) { hit = true; break; }
        }
        if (!hit) { y = cy; placedFree = true; break; }
      }
      /* [R8] 띠 안에 빈 줄이 없으면(보스 라벨: 칩~코어 사이가 1~3줄뿐) 겹쳐 그리지 않고
         겹치는 옛 알약을 빠르게 지운다 — 새 결과가 가장 최근 정보이고, 보스 층 파괴
         순간 이전 라벨과 나란히 겹쳐 읽히지 않던 문제(R7 메모)를 막는다 */
      if (!placedFree && opt.evict) {
        for (var ei = 0; ei < S.floats.length; ei++) {
          var eo = S.floats[ei];
          if (Math.abs(eo.x - x) < (eo.w + w) / 2 + 18 && Math.abs(eo.y - y) < (eo.h + h) / 2 + 4) {
            eo.life = Math.min(eo.life, 0.06);   /* 남은 수명 0.06초 — 다음 프레임부터 거의 투명, 곷 사라진다 */
          }
        }
      }
    }
    /* [R1-D] 수명은 글자 수 비례 — 짧은 감탄은 짧게, 나눗셈·규칙 문구는 읽을 시간을 준다 */
    var life = opt.life || clamp(0.85 + text.length * 0.055, 1.0, 1.85);
    var vy = (typeof opt.vy === 'number' && isFinite(opt.vy)) ? opt.vy : -52;
    if (REDUCED) vy *= 0.35;
    S.floats.push({ x: x, y: y, vy: vy, t: 0, life: life, max: life, text: text, col: col,
      size: fs, w: w, h: h, followX: opt.followX || null, fx0: opt.followX ? opt.followX.x : 0,
      followY: opt.followY || null, dy: opt.followY ? y - opt.followY.y : 0,   /* dy는 레인 이동 뒤 실제 간격 */
      drift: (typeof opt.drift === 'number' && isFinite(opt.drift)) ? opt.drift : -16 });
    if (S.floats.length > 16) S.floats.shift();   /* [R1-D] 상한 26→16: 오래된 것부터 비워 화면을 비운다 */
  }
  /* [R9] 초저높이 가로 캔버스(높이 <200: 568×320, 캔버스 295×170) 보스 구간의 아래 띠 —
     남은 점 아래·하단 배너 위. 요청 칩과 코어 사이에는 자리가 없어(4~5px) 위 대신 이 띠에
     hit 라벨과 '방패가 흔들린다!'를 차례로 넣는다(한 줄만 들어가므로 새 문구가 옛 알약을
     밀어낸다 — hit 결과는 코어 숫자·남은 점이 계속 보여 주고, 옛 알약은 0.06초 페이드).
     배너는 캔버스 아래에 붙이고 제목 14px·보조 줄 간격 14px로 줄인다 — 이 상수는
     drawOverlay가 같은 값을 쓰는 단일 출처(바꾸면 양쪽이 함께 바뀐다) */
  var BOSS_LOW_BANNER_FS = 14, BOSS_LOW_BANNER_SUBSTEP = 14;
  function bossLowBannerH() { return BOSS_LOW_BANNER_FS * 1.44 + BOSS_LOW_BANNER_SUBSTEP; }
  /* [R10] 높이 200~340 보스 배너 — 보조 문구 최대 두 줄(넘치면 둘째 줄 말줄임). 그만큼 배너가
     위로 자라므로 플로트 띠의 바닥 한계도 두 줄 높이를 뺀다(한 줄 배너 높이 + 줄 하나 = 44.5px) */
  function bossLowBannerH2() { return bossLowBannerH() + BOSS_LOW_BANNER_SUBSTEP * 0.74; }
  function floatBossLow(b, text, col, size) {
    var fs = size || 13, h = fs + 11;
    var dotsR = Math.max(3, b.r * 0.07);
    /* [R10] 보스는 매 프레임 H*0.012만큼 위아래로 떠다닌다(bob) — 그 순간의 b.y로 띠를 잡으면
       보스가 위로 떠오를 때 남은 점이 라벨 윗면을 3~5px 덮었다(740×420 실측 5.4px·568 3.4px).
       흔들림의 중심(bossLayout().y)으로 자리를 잡아 가장 높이 올랐을 때도 점 아래로 비킨다 */
    var baseY = (S && S.boss === b && typeof bossLayout === 'function') ? bossLayout().y : b.y;
    var bobR = (S && S.boss === b) ? H * 0.012 : 0;   /* updateBoss의 상하 흔들림 폭 */
    var minY = baseY + bobR + b.r * 1.32 + dotsR + 1 + h / 2;
    var maxY = H - 1 - (H < 200 ? bossLowBannerH() : bossLowBannerH2()) - 1 - h / 2;
    if (maxY < minY) { var mid = (minY + maxY) / 2; minY = maxY = mid; }
    /* vy 0 — 띠가 좁아 위로 오르면 남은 점·코어를 덮는다. 자리 고정 */
    floatText(b.x, minY, text, col, size, { vy: 0, drift: 0, followX: b, minY: minY, maxY: maxY, evict: true });
  }
  /* 수정 위 앵커 — 팁(-1.12r)·소수 왕관(-1.44r)·관계 이름표(중심 -1.30r) 중 가장 높은
     장애물 위로 알약 아랫면을 띄운다. 이후 라벨은 솟는 수정을 위로만 따라가고
     (래칫, updateFx) 수정이 떨어질 때는 제자리에 머물러 숫자가 관통하지 않는다.
     위에 자리가 없으면(높이 벤 수정·사슬 패널 구간·예측 상승이 패널에 닿으면)
     아래로 뒤집는다 — 재도약한 수정이 위로 멀어지므로 아래 라벨이 오히려
     가장 오래 분리돼 있다. */
  function floatAbove(b, text, col, size) {
    if (!b || !isFinite(b.x + b.y + b.r)) return;
    var fs = size || 13, h = fs + 11;
    var boss = !!(S && S.boss === b);
    var clear = b.r * 1.12 + 8;                          /* 팁 + 여유 */
    if (b.isPrime) clear = b.r * 1.44 + 6;               /* 왕관 꼭대기 */
    else if (b.kind && b.kind !== 'plain') clear = b.r * 1.30 + Math.max(10, b.r * 0.27) * 0.72 + 6;   /* 이름표 알약 윗면 */
    var y = b.y - clear - h / 2;
    if (boss) {
      /* [R9] 초저높이(높이 <200: 568×320) — 칩~코어 사이 띠가 4~5px뿐이라 hit 라벨(높이 26px)이
         코어 숫자를 통째로 덮었다. 남은 점 아래·하단 배너 위 전용 띠에 배치한다
         [R10] 높이 200~340(667×375·844×390·915×412·740×420)도 칩~코어 띠가 19px 이하로
         hit 라벨(26px)이 안 들어가 코어 상단을 11~16.5px 덮었다 — 같은 전용 띠를 쓴다
         (보스 구간에서 사슬 패널을 접어 drawChain, 배너는 캔버스 아래에 붙인다) */
      if (H < 340) { floatBossLow(b, text, col, size); return; }
      /* 보스 요청 칩(윗면 -1.82r, 높이 tagFs*1.9) 아래 빈 띠에 넣는다. 작은 보스는
         띠가 좁아 팁을 살짝 덮을 수 있으나 코어 숫자(윗면 -0.45r)와는 멀다.
         [R8] 띠 경계를 floatText에 넘겨 레인 스태킹이 칩 위로 올라가거나 코어를
         더 덮지 않게 하고, 빈 줄이 없으면 옛 라벨을 지운다(evict) */
      var chipBot = b.y - b.r * 1.82 + clamp(b.r * 0.24, 11, 16) * 1.9;
      var bossMin = chipBot + 4 + h / 2;
      var bossMax = b.y - b.r * 0.45 - h / 2 - 2;
      if (bossMax < bossMin) bossMax = bossMin;
      if (y < bossMin) y = bossMin;
      if (y > bossMax) y = bossMax;
      floatText(b.x, y, text, col, size, { vy: -14, drift: -4, followX: b, minY: bossMin, maxY: bossMax, evict: true });   /* 칩 쪽으로 기어오르지 않게 거의 고정 */
      return;
    }
    var topLimit = (S && S.chainFx && Math.abs(b.x - W / 2) < W * 0.44)
      ? 18 + feedShift() + chainPillH(S.chainFx) + h / 2   /* [R4-A] 사슬 패널 아래로 */
      : h / 2 + 6;
    /* 재도약 상승량 예측(vy²/2g) — 라벨이 따라 올라가다 패널·천장에 닿을 자리면 아래로 */
    var rise = (fin(b.vy, 0) < 0 && fin(b.g, 0) > 0) ? b.vy * b.vy / (2 * b.g) : 0;
    if (y - rise - 18 < topLimit) { floatBelow(b, text, col, size); return; }   /* +18: 정점 뒤 표류 상승분 */
    floatText(b.x, y, text, col, size, { vy: -54, followX: b, followY: b });
  }
  /* 수정 아래 앵커 — 아랫면(+1.02r)·관계 규칙줄(+1.02r)·보스 점(+1.32r)과
     관계 분해 알약(+1.48r~)을 피한다. 상승은 느리게만 — 아래에서 수정 쪽으로
     파고들지 않게 한다. */
  function floatBelow(b, text, col, size) {
    if (!b || !isFinite(b.x + b.y + b.r)) return;
    var fs = size || 13, h = fs + 11;
    var boss = !!(S && S.boss === b);
    var clear = b.r * 1.02 + 8;
    if (b.kind && b.kind !== 'plain') clear = b.r * 1.26 + 8;        /* [R4-D] 규칙줄 알약 아랫면 */
    if (boss) clear = b.r * (b.cur && b.cur.kind !== 'factor' ? 1.86 : 1.48) + 6;   /* 분해 알약 / 점 아래 */
    var y = Math.min(b.y + clear + h / 2, H - h / 2 - 6);
    if (boss) {
      /* [R9] 초저높이 — 위 띠(칩~코어)가 없어 남은 점 아래 전용 띠에 넣는다. '방패가 흔들린다!'도
         여기로 들어와 같은 자리면 옛 hit 알약을 밀어낸다(한 줄만 들어간다)
         [R10] 높이 200~340도 같은 띠 — 예전에는 이 높이에서 '방패가 흔들린다!'·페널티 라벨을
         아예 생략했는데, 이제 전용 띠(최소 32px)에 뜬다 */
      if (H < 340) { floatBossLow(b, text, col, size); return; }
      /* [R8] 아래 라벨(방패가 흔들린다!)이 보스 구간 하단 사슬 패널에 반쯤 가려지던 것 —
         규칙 알약(각각 소인수분해해 보세요)/남은 점 아랫면과 사슬 패널 윗면 사이에
         자리가 있을 때만 그 사이에 그리고, 자리가 없으면 생략한다(흔들림·링·남은 점이
         같은 신호를 내고, 그 자리는 배너가 쓴다) — 1280×720·1024×600 */
      var panelTop = H - chainPillH(true) - 12;
      var pillShown = b.cur && b.cur.kind !== 'factor' && b.state === 'live';
      var topY = pillShown
        ? b.y + b.r * 1.48 + clamp(b.r * 0.20, 10, 15) * 1.8 + 6
        : b.y + b.r * 1.32 + 8;
      var wantY = Math.max(y, topY + h / 2);
      if (wantY > panelTop - 6 - h / 2) return;
      y = wantY;
    }
    floatText(b.x, y, text, col, size, { vy: -26, drift: -6, followX: b });   /* 수정 쪽으로 파고들지 않게 */
  }
  /* 배너(pops) — 종류별 고정 레인 + 최소 읽기 시간 + 신선도 대기열.
     예전 구조의 문제: 우선순위가 2단계뿐이라 완전 분해·보스·실수가, 피버·칼날·
     다중이 동순위였고, 새 배너가 올 때마다 정렬 순위가 바뀌어 떠 있던 배너가
     자리·크기를 순간이동했다. 같은 제목 병합은 소인수분해 보조 문구를 읽기도
     전에 덮어썼고, 3개가 차면 칼날 각성 같은 지속 정보가 조용히 버려졌다.
     새 규칙:
       레인  -1=피버(위) · 0=주 배너(완전 분해/보스/실수/스테이지, 중앙)
              +1=칼날 각성·다중(아래). 레인이 고정이라 자리 이동이 없다.
       순위  보스·실수 등 기존 prio2=40 > 완전 분해30 > 피버24 > 칼날22 > 다중14.
       같은 레인 충돌 시 점유 배너의 최소 읽기 시간(minRead)을 보장하고,
       나머지는 대기열로 보낸다. 대기열은 종류당 1개(최신만), 신선도(ttl)가
       지나면 버린다 — 늦게 뜬 낡은 배너가 현재 상황처럼 보이는 것을 막는다.
       동순위 이상이 기다리면 점유 배너 수명을 줄여 대기 배너가 늦지 않게 한다. */
  var BANNER_KIND = {
    finish: { lane: 0, rank: 30, minLife: 1.15, minRead: 0.55, ttl: 1.2 },
    fever: { lane: -1, rank: 24, minLife: 1.15, minRead: 0.4, ttl: 1.4 },
    blade: { lane: 1, rank: 22, minLife: 1.25, minRead: 0.45, ttl: 2.5 },
    multi: { lane: 1, rank: 14, minLife: 0.9, minRead: 0.3, ttl: 0.45 }
  };
  function bannerMeta(kind, prio) {
    if (kind && BANNER_KIND[kind]) return BANNER_KIND[kind];
    return prio >= 2
      ? { lane: 0, rank: 40, minLife: 0, minRead: 0.35, ttl: 0.8 }
      : { lane: 1, rank: 10, minLife: 0, minRead: 0.25, ttl: 0.5 };
  }
  function popQueue() { if (!S.popQ) S.popQ = []; return S.popQ; }
  /* 대기열 투입 — 종류당 최신 1개만 남긴다. 투입되면 true. */
  function queuePop(o) {
    var q = popQueue(), i;
    for (i = 0; i < q.length; i++) {
      if (o.kind && q[i].kind === o.kind) {
        if (o.kind === 'finish') o.count = (q[i].count || 1) + 1;
        q[i] = o;
        return true;
      }
    }
    if (q.length >= 3) {
      var vi = 0;
      for (i = 1; i < q.length; i++) if (q[i].rank < q[vi].rank) vi = i;
      if (o.rank <= q[vi].rank) return false;
      q.splice(vi, 1);
    }
    q.push(o);
    return true;
  }
  function pop(title, sub, col, life, prio, kind) {
    if (!S) return;
    var m = bannerMeta(kind, prio);
    life = Math.max(life || 0.9, m.minLife);
    /* 완전 분해 보조 문구는 학습 내용이라 길이에 비례해 읽을 시간을 준다
       (예전 0.9초 고정 + 마지막 25% 페이드 = 또렷한 시간 약 0.6초뿐이었다) */
    if (kind === 'finish') life = Math.max(life, Math.min(1.6, 1.05 + String(sub || '').length * 0.014));
    var o = {
      t: 0, life: life, title: title, sub: sub || '', col: col || '#ffe6a6',
      prio: prio || 1, kind: kind || '', lane: m.lane, rank: m.rank,
      minRead: m.minRead, ttl: m.ttl, count: 1, wait: 0
    };
    for (var i = 0; i < S.pops.length; i++) {
      var cur = S.pops[i];
      if ((cur.lane === undefined ? (cur.prio >= 2 ? 0 : 1) : cur.lane) !== o.lane) continue;
      if (cur.title === o.title && cur.sub === o.sub && (cur.kind || '') === o.kind) {
        cur.t = 0; cur.life = o.life; cur.count = (cur.count || 1) + 1;
        return;
      }
      /* 같은 종류의 새 상태(피버→슈퍼 피버, 칼날 Lv 상승, 다중 수 증가)는
         옛 상태를 즉시 대체한다. 완전 분해만 예외 — 보조 문구가 서로 달라
         읽을 시간을 보장해야 한다. */
      if (o.kind && cur.kind === o.kind && o.kind !== 'finish') { S.pops[i] = o; return; }
      if (o.rank >= 40 ||
          (o.rank > cur.rank && cur.t >= cur.minRead) ||
          (o.rank === cur.rank && cur.t >= Math.max(cur.minRead, 0.35))) {
        /* 밀려난 피버·칼날은 지속 정보라 남은 수명만큼 대기열로 되돌린다 */
        if ((cur.kind === 'blade' || cur.kind === 'fever') && o.kind !== cur.kind &&
            !popQueue().some(function (q) { return q.kind === cur.kind; })) {
          cur.life = Math.max(0.55, cur.life - cur.t);
          cur.t = 0; cur.wait = 0;
          queuePop(cur);
        }
        S.pops[i] = o;
        return;
      }
      /* 최소 읽기 시간 보장 후 교체 — 기다리는 쪽이 신선도를 넘길 만큼
         오래 기다려야 하면 아예 띄우지 않는다(다중 보너스가 대표적:
         칼날 배너 뒤에서 낡은 채 뜨는 것보다 floatText 'N중!'으로 족하다). */
      var waitNeeded = Math.min(cur.life - cur.t,
        Math.max(0.22, cur.minRead + 0.15 - cur.t));
      if (waitNeeded > o.ttl) return;
      if (queuePop(o) && o.rank >= cur.rank) {
        cur.life = Math.min(cur.life, Math.max(cur.t + 0.22, cur.minRead + 0.15));
      }
      return;
    }
    /* 레인이 비었으면 같은 종류의 낡은 대기 항목은 새 배너로 대체한다 */
    var q = popQueue();
    for (var j = q.length - 1; j >= 0; j--) {
      if (o.kind && q[j].kind === o.kind) {
        if (o.kind === 'finish') o.count = (q[j].count || 1) + 1;
        q.splice(j, 1);
      }
    }
    S.pops.push(o);
  }
  /* 대기열 노화·승격 — 빈 레인마다 가장 높은 순위를 올린다.
     updateFx의 배너 노화와 같은 시계(실시간)를 쓴다. */
  function promotePops(dt) {
    if (!S || !S.popQ || !S.popQ.length) return;
    var q = S.popQ, i, j, lane;
    for (i = q.length - 1; i >= 0; i--) {
      q[i].wait = (q[i].wait || 0) + dt;
      if (q[i].wait > q[i].ttl) q.splice(i, 1);
    }
    for (lane = -1; lane <= 1; lane++) {
      var occupied = false;
      for (i = 0; i < S.pops.length; i++) if (S.pops[i].lane === lane) occupied = true;
      if (occupied) continue;
      var bi = -1;
      for (j = 0; j < q.length; j++) {
        if (q[j].lane === lane && (bi < 0 || q[j].rank > q[bi].rank)) bi = j;
      }
      if (bi >= 0) {
        var o = q.splice(bi, 1)[0];
        o.t = 0; o.wait = 0;
        S.pops.push(o);
      }
    }
  }

  var POLY = [[0, -1.12], [0.6, -0.56], [0.78, 0.14], [0.36, 1.02], [-0.36, 1.02], [-0.78, 0.14], [-0.6, -0.56]];
  function deflectSparks(x, y, rgb, ang) {
    /* [R3-D] 칼날 색(rgb)을 실제로 쓴다 — 예전엔 인자를 무시하고 항상 주황이라
       어떤 칼날이 튕겼는지 색으로 이어지지 않았다. 경고 주황과 번갈아 섞는다.
       life=max로 맞춰 태어날 때부터 또렷하게(예전엔 무작위 투명도로 태어났다) */
    var n = fxCount(12);
    for (var i = 0; i < n; i++) {
      var a = ang + rnd(-1.4, 1.4), sp = rnd(120, 380), lf = rnd(0.2, 0.5);
      S.parts.push({
        kind: i % 2 ? 'streak' : 'spark', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        g: 700, life: lf, max: lf, r: rnd(1, 2.4), rgb: i % 2 ? '255,196,120' : (rgb || '255,196,120')
      });
    }
    capParts();
  }

  /* [C] 베기 파편 — 개수는 그대로, 절반은 절단면 법선 방향으로 길게 튀는 streak로 바꿔
     '베어 갈라졌다'는 방향감을 준다(ang 없으면 기존처럼 사방으로) */
  function scatter(x, y, p, n, ang) {
    var col = blade(p).rgb;
    var hasAng = isFinite(ang);
    n = fxCount(n);   /* [R3-D] 파티클 예산 */
    for (var i = 0; i < n; i++) {
      var streak = hasAng && i % 2 === 0;
      var a, sp;
      if (streak) {
        /* 법선 양쪽(±) + 베기 방향 성분을 섞어 절단면을 따라 흩어지게 */
        a = ang + (i % 4 === 0 ? 1.57 : -1.57) + rnd(-0.55, 0.55);
        sp = rnd(170, 420);
      } else {
        a = rnd(0, 6.28); sp = rnd(60, 300);
      }
      var lf2 = rnd(0.25, 0.6);
      S.parts.push({
        kind: streak ? 'streak' : 'spark', x: x, y: y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
        /* [R3-D] life=max — 태어날 때 무작위 투명도였던 것 수정. 네 개 중 하나는
           흰 심으로 섞어 칼날 색 파편이 배경에 묻히지 않게 한다 */
        g: 620, life: lf2, max: lf2, r: rnd(1.2, 3.2), rgb: i % 4 === 3 ? '255,255,255' : col
      });
    }
    capParts();
  }
  function splitShards(b, ang, rgb) {
    /* [R3-D] 두 반쪽의 속력·회전을 같은 크기로 거울처럼 맞춘다 — 예전엔 반쪽마다
       따로 굴려 한쪽만 멀리 날아가 '갈라졌다'보다 '터졌다'로 읽혔다. 절단 방향
       성분도 반대로 줘서 두 조각이 서로 비껴 나가게 한다 */
    var sp = rnd(165, 245), spin = rnd(2.4, 4.0), col = blockColors(b);
    return [-1, 1].map(function (side) {
      var nx = -Math.sin(ang) * side, ny = Math.cos(ang) * side;
      return {
        kind: 'shard', col: col, x: b.x + nx * 3.5, y: b.y + ny * 3.5,
        vx: nx * sp + Math.cos(ang) * side * 28 + b.vx * 0.25,
        vy: ny * sp + Math.sin(ang) * side * 28 + b.vy * 0.2 - 48,
        /* [C] 반쪽마다 바깥쪽으로 굴러 나가게 회전 방향을 갈라 준다 */
        g: 900, rot: b.rot, rotV: side * spin, r: b.r, cut: ang, side: side,
        life: 0.66, max: 0.66, rgb: rgb, alpha: 1
      };
    });
  }
  /* 1 수정이 부서지는 연출 */
  function shatter(b, rgb) {
    var n = fxCount(12);
    for (var i = 0; i < n; i++) {
      var a = rnd(0, 6.28), sp = rnd(50, 220), lf = rnd(0.2, 0.5);
      S.parts.push({
        kind: 'spark', x: b.x, y: b.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
        g: 620, life: lf, max: lf, r: rnd(1, 2.6), rgb: '170,200,230'
      });
    }
    capParts();
    ring(b.x, b.y, '190,215,245', b.r * 0.6, b.r * 1.8);
    shake(3);
  }
  function burst(x, y, n) {
    n = fxCount(n);   /* [R3-D] 파티클 예산 */
    for (var i = 0; i < n; i++) {
      var a = rnd(0, 6.28), sp = rnd(90, 420), lf = rnd(0.35, 0.85);
      S.parts.push({
        kind: i % 2 ? 'streak' : 'spark', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
        g: 680, life: lf, max: lf, r: rnd(1.4, 3.6), rgb: pick(['255,236,170', '168,240,255', '255,255,255'])
      });
    }
    capParts();
  }
  function ring(x, y, rgb, r0, r1) {
    if (!S || !isFinite(x + y + r0 + r1)) return;
    S.rings.push({ x: x, y: y, rgb: rgb, r0: r0, r1: r1, life: 0.36, max: 0.36 });   /* [R3-D] 링은 짧게 — 다음 베기 숫자를 오래 감싸지 않게 */
    capFx(S.rings, 24);
  }
  function addOrb(x, y, p) {
    if (!S || !isFinite(x + y)) return;
    S.orbs.push({ x: x, y: y, p: p, t: 0, life: 0.5, x0: x, y0: y });
    capFx(S.orbs, 24);
  }
  function popHearts() {
    if (!el.hearts) return;
    var hs = $$('.h', el.hearts);
    hs.forEach(function (h, i) { h.classList.toggle('off', i >= Math.max(0, S.hearts)); });
    var h = hs[Math.max(0, S.hearts)];
    if (h) { h.classList.remove('pop'); void h.offsetWidth; h.classList.add('pop'); }
  }

  function updateFx(dt, rawDt) {
    var popDt = rawDt === undefined ? dt : rawDt;   /* 배너 시계 — 히트스톱 슬로모(dt*0.22)에 묶이면 등장 페이드가 늘어져 늦게 뜨는 느낌이 난다 */
    /* [D5] 죽은 이펙트는 splice(뒤 원소 전체 이동) 대신 제자리 압축으로 걷어낸다.
       순회 순서·남는 순서는 기존과 같다. */
    var i, o, w;
    w = 0;
    for (i = 0; i < S.parts.length; i++) {
      o = S.parts[i];
      o.life -= dt;
      if (!(o.life > 0) || !isFinite(o.x + o.y)) continue;
      o.vy += o.g * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.vx *= Math.pow(0.55, dt); /* [C] 프레임률·슬로모와 무관한 감쇠 */
      S.parts[w++] = o;
    }
    S.parts.length = w;
    w = 0;
    for (i = 0; i < S.shards.length; i++) {
      o = S.shards[i];
      o.life -= dt;
      if (!(o.life > 0) || !isFinite(o.x + o.y)) continue;
      o.vy += (o.g || 900) * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.rotV * dt;
      o.alpha = clamp(o.life / o.max / 0.35, 0, 1);   /* [C] 반쪽은 또렷하게 날다 마지막 35%에서만 사라진다 */
      S.shards[w++] = o;
    }
    S.shards.length = w;
    w = 0;
    for (i = 0; i < S.rings.length; i++) {
      o = S.rings[i]; o.life -= dt;
      if (o.life > 0) S.rings[w++] = o;
    }
    S.rings.length = w;
    w = 0;
    for (i = 0; i < S.floats.length; i++) {
      o = S.floats[i]; o.life -= dt; o.t = (o.t || 0) + dt;
      if (!(o.life > 0) || !isFinite(o.x + o.y)) continue;
      /* [R1-D] 기본 상승은 지수 감쇠(τ≈0.35초)로 잦아들어 라벨별 표류 속도(drift)로 수렴한다 */
      o.y += o.vy * dt;
      o.vy = o.drift + (o.vy - o.drift) * Math.pow(0.055, dt);
      /* [R1-D] 래칫 추종 — 앵커 수정이 솟으면 간격(dy)을 유지하며 위로만 따라가고
         (속도 상한 520px/s: 재도약 초기 속도를 거의 다 받아 숫자와의 간격이 줄지 않는다),
         수정이 떨어질 때는 따라 내려가지 않아 라벨이 정점에서 읽힌다 */
      if (o.followY && isFinite(o.followY.y)) {
        var ty = o.followY.y + o.dy;
        if (ty < o.y) o.y = Math.max(ty, o.y - (REDUCED ? 260 : 520) * dt);
      }
      if (o.y < o.h / 2 + 4) { o.y = o.h / 2 + 4; o.vy = Math.max(o.vy, o.drift); }
      /* [R1-D] 가로 이동(수정 드리프트·보스 스웨이)은 앵커를 따라가 중심이 어긋나지 않게 */
      if (o.followX && isFinite(o.followX.x)) {
        o.x += o.followX.x - o.fx0; o.fx0 = o.followX.x;
        var fh = Math.min(W / 2, o.w / 2 + 16);
        o.x = clamp(o.x, fh, Math.max(fh, W - fh));
      }
      S.floats[w++] = o;
    }
    S.floats.length = w;
    w = 0;
    for (i = 0; i < S.orbs.length; i++) {
      o = S.orbs[i]; o.t += dt;
      if (o.t < o.life) S.orbs[w++] = o;
    }
    S.orbs.length = w;
    w = 0;
    for (i = 0; i < S.pops.length; i++) {
      o = S.pops[i]; o.t += popDt;
      if (o.t < o.life) S.pops[w++] = o;
    }
    S.pops.length = w;
    promotePops(popDt);
    w = 0;
    for (i = 0; i < S.slashes.length; i++) {
      o = S.slashes[i]; o.life -= dt;
      if (o.life > 0) S.slashes[w++] = o;
    }
    S.slashes.length = w;
    if (S.chainFx) {
      S.chainFx.t += dt;
      if (!(S.chainFx.t < S.chainFx.life)) S.chainFx = null;
    }
    /* 궤적 노화는 updateTrailOnly 한 곳에서만 — 여기서 또 늙히면 실효 수명이 절반이 된다 [C] */
  }

  /* ------------------------------------------------------------------ boss */
  /* [R7] 보스 캔버스 배치 — 짧은 가로 캔버스(높이 <340: 740×420 H=253 · 844×390 H=223 ·
     667×375 H=208 · 915×412 H=245 · 568×320 H=153)에서 반경·중심을 계산한다.
     예전에는 updateBoss가 반경을 52px 하한으로 매 프레임 덮어써, 요청 칩(-1.82r)이
     상단 보스 바 라벨·타이머와 겹치고 코어가 사슬 패널을 덮었다. 이제
     상단 라벨 아래(topLimit)와 하단 사슬 패널 위(bottomLimit) 사이에
     칩(-1.82r)부터 남은 소인수 점(+1.32r)까지 들어가는 반경·중심을 쓴다.
     높이 <200(568×320)은 사슬 패널을 보스 구간에서 접어(drawChain) 보스가 쓸
     자리를 확보한다. */
  function bossLayout() {
    /* [R9] 초저높이(높이 <200: 568×320, 캔버스 295×170) — 반경을 살짝 줄여(19.6→18.5)
       남은 점 아래·하단 배너 위에 hit 라벨·'방패가 흔들린다!' 띠(약 26px)를 만든다.
       요청 칩과 코어 사이 간격(1.37r−칩높이)은 3~4px 그대로라 칩↔코어는 겹치지 않는다 */
    var r = H < 200 ? clamp(H * 0.109, 16, 22)
      : (H < 340 ? clamp(H * 0.115, 16, 34) : clamp(Math.min(W, H) * 0.185, 52, 128));
    /* [R10] 높이 ≥340(1024×600 H=370·1280×720 H=510) — 기본 y=H*0.42로는 요청 칩 윗면
       (y−1.82r)이 상단 보스 바 라벨(베이스라인 y+h+12)과 겹쳤다(1024×600 실측 칩 28 vs
       라벨 25~41, 1280×720 칩 39 vs 바 여유 47). 칩이 보스 바 아래(topLimit)에 오도록
       y를 아래로 내리고, 남은 점이 사슬 패널 위에 들어가는지로 한 번 더 조인다 */
    if (H >= 340) {
      var barFs0 = clamp(W * 0.026, 11, 15);
      var topL0 = 12 + feedShift() + 9 + 12 + barFs0 * 0.55 + 3;
      var bob0 = H * 0.012;
      var yHi = topL0 + r * 1.82 + bob0;
      var yLo = Math.max(yHi, H * 0.42);
      /* 아래로 내려간 만큼 남은 점(+1.32r+r*0.07)이 하단 사슬 패널 위에 남는지 확인 */
      var botL0 = H - chainPillH(true) - 12;
      var yMax0 = botL0 - (r * 1.32 + r * 0.07) - bob0;
      if (yLo > yMax0) yLo = Math.max(H * 0.42, Math.min(yLo, yMax0));
      return { r: r, y: yLo };
    }
    var barFs = clamp(W * 0.026, 11, 15);
    var topLimit = 12 + feedShift() + 9 + 12 + barFs * 0.55 + 3;   /* 보스 바 라벨 아래 여유 */
    var bottomLimit = H - (H < 340 ? 0 : chainPillH(true)) - 12 - 5; /* 사슬 패널(있으면) 위 — 높이 <340은 보스 구간에서 접는다 */
    var bob = H * 0.012;   /* updateBoss의 상하 흔들림 폭 */
    var minY = topLimit + r * 1.82 + bob;
    var maxY = bottomLimit - r * 1.32 - bob;
    var y = maxY >= minY ? clamp(H * 0.42, minY, maxY) : (minY + maxY) / 2;
    return { r: r, y: y };
  }
  function startBoss() {
    if (!S.stage || !S.stage.boss) return;
    var floors = D.bossFloors(S.stage);
    if (!floors || !floors.length) { stageClear(); return; } /* 층이 없으면 매 프레임 재호출되는 소프트락 방지 */
    var bl = bossLayout();
    S.boss = {
      name: S.stage.boss.name, floors: floors, idx: 0, state: 'live',
      x: W / 2, y: bl.y, r: bl.r,
      t: 0, life: 1, maxLife: 1, hitT: 0, hurtT: 0, shieldFlash: 0, stroke: 0,
      crack: 0, entering: 1, enterT: 1, flash: 0,
      heat: 0, rage: 0, recoil: 0, recoilAng: 0, weak: false, halfWarned: false,
      needTotal: 0, beepSec: 0, emberT: 0, downT: 0, burstT: 0,
      penT: 0, penFrom: 0, barK: 1, wrongP: 0, wrongStreak: 0, clearT: 0, /* [R4-C] */
      movePh: fin(S.elapsed, 0) * 0.62
    };
    S.phase = 'boss';
    S.queue = [];
    S.wavePend = 0; S.wavePlan = [];
    loadBossFloor(0);
    SFX.play('bossWarn');
    if (SFX.bgm) SFX.bgm('boss');
    /* 등장 연출 — 경고 섬광·충격파·흔들림. 판정은 기존처럼 바로 live (연출이 조작을 막지 않음) */
    flash('255,130,80', 0.28);
    shake(11);
    ring(S.boss.x, S.boss.y, '255,170,90', S.boss.r * 0.4, S.boss.r * 3.4);
    burst(S.boss.x, S.boss.y + S.boss.r * 0.8, 26);
    var firstFloor = floors[0];
    /* [R4-C] 등장 목표 요약 — 싸우기 전에 '몇 층·총 몇 번·층마다 몇 초'를 한눈에.
       총 베기 수는 층별 필요 소인수 합이라 성장 목표(진행률 분모)로 읽힌다 */
    var totalCuts = 0;
    floors.forEach(function (fl) {
      totalCuts += needCount(fl.kind === 'factor' ? D.factorize(fl.n).f : D.needOf(fl.kind, fl.a, fl.b));
    });
    pop(S.stage.boss.name,
      S.stage.boss.intro + (firstFloor && firstFloor.kind !== 'factor'
        ? ' 첫 방패는 ' + relLabel(firstFloor.kind, firstFloor.a, firstFloor.b) + ' — ' + relMeta(firstFloor.kind).rule + '이에요.'
        : '') +
        ' 방패 ' + floors.length + '층 · 소인수 총 ' + totalCuts + '개 · 층마다 ' +
        bossTimeOf(S.stage) + '초',
      '#ffd0a6', 2.4, 2);
    setPrompt();
  }
  function loadBossFloor(i) {
    var b = S.boss;
    var f = b.floors[i];
    b.idx = i;
    b.cur = f;
    b.need = {};
    if (f.kind === 'factor') {
      var ff = D.factorize(f.n).f;
      Object.keys(ff).forEach(function (k) { b.need[k] = ff[k]; });
      b.remaining = f.n;
    } else {
      b.need = D.needOf(f.kind, f.a, f.b);
      b.remaining = f.target;
    }
    b.maxLife = Math.max(1, f.kind === 'factor' ? f.n : f.target);
    b.life = b.remaining;
    b.chain = [];
    b.floorAttempted = false;   /* [R2-E] 보스 층도 첫 베기 정답률 분모에 넣는다 */
    b.chainTotal = needCount(b.need);
    b.maxT = bossTimeOf(S.stage);
    b.t = b.maxT;
    b.state = 'live';
    b.crack = 0;
    b.shieldFlash = 0;
    b.needTotal = needCount(b.need);
    b.weak = false;
    b.halfWarned = false;
    b.beepSec = 0;
    b.recoil = 0;
    b.rage = 0;
    /* [R4-C] 새 층은 새 출발 — 같은 칼날 연속 오답 기록과 시간 패널티 잔상을 지우고,
       타이머 바는 0에서 차오르는 충전 스윕으로 '새 방패가 찼다'를 보여준다(첫 층은 등장 연출과 겹쳐 바로 표시) */
    b.wrongP = 0; b.wrongStreak = 0; b.penT = 0; b.penFrom = 0;
    b.barK = i === 0 ? 1 : 0;
    b.enterT = i === 0 ? 1 : 0.45; /* 새 방패가 차오르는 짧은 연출 (시간은 기존처럼 흐름) */
    /* [C2] 최종 층 — 결전 구간 표시. 판정·시간은 그대로, 연출만 달라진다 */
    b.final = i >= b.floors.length - 1;
    /* [A3] 층이 바뀔 때마다 프롬프트를 새 요청으로 교체한다(이전 층 GCD 문구가 남지 않게).
       관계 층 전환은 배너로도 알린다 — GCD↔LCM이 번갈아 나오는 최종 보스에서
       '규칙이 바뀌었다'는 신호가 없으면 직전 규칙으로 계속 베게 된다. */
    setPrompt();
    if (b.final && i > 0) {
      pop('최종 층!' + (f.kind !== 'factor' ? ' ' + relMeta(f.kind).mark + ' ' + relMeta(f.kind).ko : ''),
        f.kind !== 'factor'
          ? f.a + '·' + f.b + ' — ' + relMeta(f.kind).rule
          : b.name + ' — 마지막 방패를 깨세요',
        f.kind !== 'factor' ? relMeta(f.kind).col : '#ffb37a', 1.5, 2);
      flash('255,140,80', 0.24); shake(10);
      ring(b.x, b.y, f.kind !== 'factor' ? relMeta(f.kind).rgb : '255,150,90', b.r * 0.5, b.r * 2.8);
      SFX.play('bossWarn');
    } else if (i > 0 && f.kind !== 'factor') {
      var prevKind = b.floors[i - 1] && b.floors[i - 1].kind;
      pop(relMeta(f.kind).mark + ' ' + relMeta(f.kind).ko + ' 방패!',
        (prevKind && prevKind !== f.kind && prevKind !== 'factor' ? '규칙 전환! ' : '') +
          f.a + '·' + f.b + ' — ' + relMeta(f.kind).rule,
        relMeta(f.kind).col, 1.35, 2);
      ring(b.x, b.y, relMeta(f.kind).rgb, b.r * 0.45, b.r * 2.5);
    }
    b._needKey = '';
  }
  function bossSlice(p, ang) {
    var b = S.boss;
    if (!b || b.state !== 'live' || S.done || S.ending || wrongState) return;
    var f = b.cur;
    S.stat.attempts++;   /* [C4] 보스 베기도 시도·정답 통계에 포함 — 리포트 '벤 수정/틀린 베기' 과소집계 수정 */
    var bossFirstTry = !b.floorAttempted;
    if (bossFirstTry) { b.floorAttempted = true; statRow().total++; S.stat.total++; }
    if ((b.need[p] || 0) > 0) {
      b.wrongP = 0; b.wrongStreak = 0;   /* [R4-C] 정답이면 같은 칼날 연속 오답 기록 초기화 */
      S.stat.good++;
      if (bossFirstTry) { statRow().firstTry++; S.stat.firstTry++; }
      noteRecovery(RECOVERY_CUT_CODES);
      b.need[p]--;
      if (b.need[p] <= 0) delete b.need[p];
      b.remaining = productOf(b.need);
      b.life = b.remaining;
      b.hitT = 0.2; b.flash = 1; b.crack = clamp(1 - b.remaining / b.maxLife, 0, 1);
      b.recoil = 1; b.recoilAng = fin(ang, 0);
      registerStrokeCut('boss' + b.idx, b.x, b.y, b.r);
      bladeGain(1);
      addCombo(1);
      /* [D4] 예전 220+40×콤보는 상한이 없어 콤보 40이면 한 대가 2,400점(일반 베기 상한의
         8배)까지 부풀고 보스 구간이 스테이지 점수의 절반 이상을 차지했다.
         콤보 항을 16에서 캡하고 일반 베기와 같은 피버 배율을 적용해 최대 약 870점으로 묶는다 */
      addScore((170 + 10 * Math.min(16, S.combo)) * comboMult() * bladeBonus());
      /* [R3-D] 보스 베기도 일반 베기와 같은 싱크 규칙 — 방향 흔들림, 콤보 음정,
         절단선 중심에서 파편이 튀게(예전엔 무작위 위치에서 터져 선과 어긋났다) */
      shake(5, ang);
      hitstop(0.045);
      S.trailFlash = 1;
      SFX.play('bossHit', { n: S.combo, x: panX(b.x) });
      slashLine(b.x - Math.cos(ang) * b.r * 1.05, b.y - Math.sin(ang) * b.r * 1.05,
        b.x + Math.cos(ang) * b.r * 1.05, b.y + Math.sin(ang) * b.r * 1.05, p, b);
      scatter(b.x, b.y, p, 11, ang);
      ring(b.x, b.y, blade(p).rgb, b.r * 0.6, b.r * 1.5);
      floatAbove(b,
        f.kind !== 'factor'
          ? relMeta(f.kind).mark + ' ' + relMeta(f.kind).verb + ' ×' + p + ' ✓' +
              (needCount(b.need) === 0 ? ' 방패 파괴!' : ' · 남은 곱 ' + disp(b.remaining))
          : ((S.stage && S.stage.showExpo && b.remaining > 1)
              ? D.expo(D.factorize(b.remaining).f) + ' 남음'
              : (b.remaining > 1 ? disp(b.remaining) : '1')),
        f.kind !== 'factor' ? relMeta(f.kind).col : '#ffe9b8', 15);   /* [R1-D] 코어 숫자 위, 요청 칩 아래 빈 띠에 */
      b.chain.push(p);
      chainShow(f.kind === 'factor' ? String(f.target) : relLabel(f.kind, f.a, f.b),
        b.chain, b.chainTotal, needCount(b.need) === 0, 0, f.target,
        { orig: f.target, remaining: b.remaining, kind: f.kind, a: f.a, b: f.b, prime: p });
      var left = needCount(b.need);
      if (left > 1 && !b.halfWarned && b.needTotal > 2 && left <= Math.ceil(b.needTotal / 2)) {
        b.halfWarned = true;
        floatBelow(b, '방패가 흔들린다!', '#ffd0a6', 14);   /* [R1-D] 같은 베기의 정답 라벨(위)과 자리를 나눈다 */
        ring(b.x, b.y, '255,200,130', b.r * 0.8, b.r * 2.3);
        shake(9);
      }
      if (left === 1 && !b.weak) {
        /* 약점 노출 — 마지막 소인수 하나. 보스가 느려져 베기 쉬워진다 (필요한 소수는 알려주지 않음) */
        b.weak = true;
        /* [R4-C] 약점=남은 수 자체가 소수라는 개념 신호. 코어에 이미 보이는 수라 답을
           새로 알려 주는 게 아니라 '소수는 자기 칼날로 베면 1이 된다'를 연결한다 */
        pop('약점 노출!', '남은 수 자체가 소수 — 그 수의 칼날로 베면 1!', '#ffb37a', 1.0, 2);
        ring(b.x, b.y, '255,150,90', b.r * 0.7, b.r * 2.2);
        flash('255,160,90', 0.16);
        shake(8);
        hitstop(0.07);
        SFX.play('weak');   /* [R3-D] 약점 노출은 피버음이 아닌 전용 신호음 — 두 사건이 같은 소리로 뭉개지지 않게 */
      }
      if (left === 0) bossLayerBreak();
    } else {
      var code = plainWrongCode(b.remaining, p, b.need) || 'not-divisor';
      if (f.kind === 'gcd') {
        var fa = D.factorize(f.a).f, fb = D.factorize(f.b).f;
        /* [A] 공통인데 개수 초과면 gcd-duplicate, 한쪽에만 있으면 gcd-extra로 구분 */
        code = ((fa[p] || 0) > 0 && (fb[p] || 0) > 0) ? 'gcd-duplicate'
          : (((fa[p] || 0) > 0 || (fb[p] || 0) > 0) ? 'gcd-extra' : 'not-divisor');
      } else if (f.kind === 'lcm') {
        var fa2 = D.factorize(f.a).f, fb2 = D.factorize(f.b).f;
        code = ((fa2[p] || 0) > 0 || (fb2[p] || 0) > 0) ? 'lcm-extra' : 'not-divisor';
      }
      noteMiss(code, 'boss' + S.stageIdx + '-' + b.idx);
      if (stroke) { stroke.bad = true; stroke.mistakeAt = Date.now(); }
      S.combo = 0; S.comboT = 0;
      bladeDrop();
      b.shieldFlash = 0.5;
      b.rage = Math.min(1, fin(b.rage, 0) + 0.34);
      b.recoil = Math.max(fin(b.recoil, 0), 0.6); b.recoilAng = fin(ang, 0);
      /* [R4-C] 시간 패널티를 눈에 보이게 — 예전엔 조용히 1.6초가 깎여 왜 시간이
         줄었는지 알 수 없었다. 바에 붉은 잔상(penFrom→현재)을 남기고 아래 라벨로
         실제 깎인 초를 띄운다. 같은 칼날로 또 틀리면 '또 튕김'을 붙여 칼날 교체를 유도 */
      var tBefore = fin(b.t, b.maxT);
      b.t = Math.max(0.1, b.t - 1.6);
      var pen = tBefore - b.t;
      b.penFrom = b.maxT > 0 ? clamp(tBefore / b.maxT, 0, 1) : 0;
      b.penT = 0.7;
      b.wrongStreak = (b.wrongP === p) ? fin(b.wrongStreak, 0) + 1 : 1;
      b.wrongP = p;
      floatBelow(b,
        (b.wrongStreak >= 2 ? '×' + p + ' 또 튕김 · ' : '') +
          (pen >= 0.05 ? '−' + pen.toFixed(1) + '초' : '시간 바닥!'),
        '#ff9db0', 14);
      deflectSparks(b.x, b.y + b.r * 0.6, '255,140,150', ang);
      if (f.kind === 'gcd' || f.kind === 'lcm') {
        floatAbove(b, relMeta(f.kind).mark + ' ' + relMeta(f.kind).rule + '!', relMeta(f.kind).col, 14);   /* [R1-D] 코어 위 빈 띠 */
      }
      shake(6, ang);
      SFX.play('shieldHit', { x: panX(b.x) });
      wrongFeedback(code, null, p, 'boss');   /* [R2-A] 보스 오답도 일반 수정과 같은 정책 */
    }
  }
  function productOf(need) {
    var v = 1;
    Object.keys(need).forEach(function (k) { v *= Math.pow(Number(k), need[k]); });
    return v;
  }
  function bossLayerBreak() {
    var b = S.boss;
    var last = b.idx + 1 >= b.floors.length;
    b.clearT = Math.max(0, fin(b.t, 0));   /* [R4-C] 격파 문구에 쓸 마지막 층 잔여 시간 */
    b.state = 'break';
    b.t = 0;
    b.crack = 1;
    b.weak = false;
    addScore(700 + 200 * b.idx);
    burst(b.x, b.y, last ? 44 : 32);   /* [R3-D] 다음 방패 예고 문구를 가리지 않게 */
    /* [C2] 방패가 수정 반쪽으로 쪼개져 날아간다 — 일반 수정의 절단 연출 재사용 */
    var pseudo = { isPrime: !b.cur || b.cur.kind === 'factor', kind: b.cur && b.cur.kind,
      x: b.x, y: b.y, vx: 0, vy: 0, rot: 0, r: b.r * 0.92 };
    splitShards(pseudo, rnd(-0.7, 0.7), '255,214,130').forEach(function (sh) {
      sh.life = sh.max = 1.0; S.shards.push(sh);
    });
    capFx(S.shards, 24);
    ring(b.x, b.y, '255,232,170', b.r * 0.5, b.r * 2.8);
    ring(b.x, b.y, '255,160,90', b.r * 0.3, b.r * 1.9);
    flash('255,240,200', last ? 0.32 : 0.22);
    shake(last ? 13 : 10);
    hitstop(last ? 0.09 : 0.065);
    SFX.play('bossFloor');
    if (last) {
      pop('코어 붕괴!',
        b.cur && b.cur.kind !== 'factor'
          ? relLabel(b.cur.kind, b.cur.a, b.cur.b) + ' = ' + b.cur.target + ' · ' + relMeta(b.cur.kind).rule
          : '마지막 층까지 무너졌다',
        '#ffe9b8', 1.25, 2);
    } else {
      var nf = b.floors[b.idx + 1];
      var nxt = nf.kind === 'factor' ? String(nf.n) : relLabel(nf.kind, nf.a, nf.b);
      /* [A3] 다음 방패 예고에 규칙까지 — 전환 배너가 뜨기 전에 마음의 준비를 한다 */
      pop('방패 파괴!',
        (b.idx + 1) + ' / ' + b.floors.length + ' 층 · 다음 ' + nxt +
          (nf.kind !== 'factor' ? ' — ' + relMeta(nf.kind).rule : ''),
        '#ffe9b8', 1.1, 2);
    }
  }
  function updateBoss(dt) {
    var b = S.boss;
    if (!b) return;
    dt = Math.max(0, fin(dt, 0));
    b.hitT = Math.max(0, b.hitT - dt);
    b.flash = Math.max(0, b.flash - dt * 4);
    b.shieldFlash = Math.max(0, b.shieldFlash - dt);
    b.recoil = Math.max(0, fin(b.recoil, 0) - dt * 5);
    b.rage = Math.max(0, fin(b.rage, 0) - dt * 0.35);
    b.penT = Math.max(0, fin(b.penT, 0) - dt);   /* [R4-C] 시간 패널티 잔상 수명 */
    /* [R4-C] 타이머 바 충전 스윕 — 실제 시간보다 뒤처진 표시만 빠르게 따라잡고,
       줄어드는 쪽(패널티·경과)은 즉시 반영해 거짓 여유를 보여주지 않는다 */
    if (b.state === 'live' && b.maxT > 0) {
      var barTarget = clamp(fin(b.t, 0) / b.maxT, 0, 1);
      b.barK = fin(b.barK, barTarget) < barTarget
        ? Math.min(barTarget, fin(b.barK, 0) + dt * 2.6) : barTarget;
    }
    b.r = bossLayout().r;   /* [R7] 짧은 가로 캔버스에서도 상단 바·하단 사슬과 겹치지 않는 반경 */
    if (b.state === 'down') {
      /* 격파 붕괴 — 연쇄 폭발하며 가라앉는다 (pending이 끝나면 stageClear) */
      b.downT = fin(b.downT, 0) + dt;
      b.crack = 1; b.entering = 0; b.heat = 1;
      b.y += dt * H * 0.035;
      b.burstT = fin(b.burstT, 0) - dt;
      if (b.burstT <= 0 && b.downT < 1.05) {
        b.burstT = 0.16;
        burst(b.x + rnd(-0.7, 0.7) * b.r, b.y + rnd(-0.7, 0.7) * b.r, 16);
        ring(b.x, b.y, '255,190,120', b.r * 0.4, b.r * 1.9);
        shake(6);
      }
      return;
    }
    /* 과열도 — 시간 임박·약점 노출·마지막 층 막판에 차오른다 (판정에는 영향 없음) */
    var heatT = 0;
    if (b.state === 'live') {
      var tk = b.maxT > 0 ? b.t / b.maxT : 1;
      if (tk < 0.3) heatT = Math.max(heatT, 1 - tk / 0.3);
      if (b.weak) heatT = Math.max(heatT, 0.55);
      if (b.idx >= b.floors.length - 1 && needCount(b.need) <= 2) heatT = Math.max(heatT, 0.7);
    }
    b.heat = lerp(fin(b.heat, 0), heatT, Math.min(1, dt * 3));
    /* 이동 — 층이 깊고 과열될수록 빠르고 크게 흔들리고, 약점 노출 시 느려진다.
       위상 누적이라 속도 변화 시 위치가 튀지 않는다 */
    var sway = (0.62 + b.idx * 0.08 + b.heat * 0.55) * (b.weak ? 0.55 : 1);
    b.movePh = fin(b.movePh, fin(S.elapsed, 0) * 0.62) + dt * sway;
    b.x = W / 2 + Math.sin(b.movePh) * W * Math.min(0.27, 0.19 + b.idx * 0.035);
    var bossBaseY = bossLayout().y;   /* [R7] 높이 <340은 칩·코어·점이 모두 들어가는 중심으로 */
    b.y = bossBaseY + Math.sin(fin(S.elapsed, 0) * (1.15 + b.heat * 0.7)) * H * 0.012;
    if (b.enterT > 0) b.enterT = Math.max(0, b.enterT - dt);
    b.entering = clamp(fin(b.enterT, 0), 0, 1);
    if (b.state === 'break') {
      b.t += dt;
      if (b.t > 0.9) {
        if (b.idx + 1 >= b.floors.length) bossDown();
        else { loadBossFloor(b.idx + 1); b.state = 'live'; }
      }
      return;
    }
    if (b.state !== 'live') return;
    /* 과열 불티 — 상한 있는 파티클로만 */
    if (b.heat > 0.3 && !REDUCED) {
      b.emberT = fin(b.emberT, 0) - dt;
      if (b.emberT <= 0) {
        b.emberT = 0.12;
        S.parts.push({
          kind: 'spark', x: b.x + rnd(-0.8, 0.8) * b.r, y: b.y + rnd(0.2, 0.9) * b.r,
          vx: rnd(-24, 24), vy: rnd(-150, -80), g: -160,
          life: rnd(0.4, 0.8), max: 0.8, r: rnd(1.2, 2.6), rgb: '255,150,80'
        });
        capParts();
      }
    }
    /* [R4-C] 첫 층 등장 연출(배너를 읽는 시간) 동안은 타이머를 멈춘다 — 예전엔
       보스 이름·목표를 읽는 0.6초가 그대로 깎여 첫인상이 불공정했다. 조작은 기존처럼 가능 */
    if (!(b.idx === 0 && fin(b.enterT, 0) > 0.4)) b.t = fin(b.t, b.maxT) - dt;
    var sec = Math.ceil(b.t);
    if (sec <= 5 && sec > 0 && sec !== b.beepSec) { b.beepSec = sec; SFX.play('countdown', { n: 6 - sec }); }
    if (b.t <= 0) {
      b.t = b.maxT;
      b.beepSec = 0;
      b.barK = 0; b.penT = 0;   /* [R4-C] 시간 재충전도 바가 차오르는 스윕으로 보여준다 */
      if (!b.floorAttempted) { b.floorAttempted = true; statRow().total++; S.stat.total++; }
      S.stat.leaks = (S.stat.leaks || 0) + 1;   /* [R2-E] 보스 시간초과도 놓침으로 집계해 오답 총합과 맞춘다 */
      noteMiss('missed', 'boss' + S.stageIdx + '-' + b.idx);
      S.combo = 0; S.comboT = 0;   /* [C4] 콤보 타이머도 함께 초기화 */
      bladeDrop();   /* [E15] 시간 초과 시 칼날 1단계 하락 */
      shake(10);
      flash('255,90,120', 0.18);
      SFX.play('warn');
      /* [C4] 실제로는 타이머만 다시 차고 베어 둔 방패는 유지된다 — 문구를 실제 동작과 맞춘다 */
      toast('시간이 다시 찼어요 — 남은 방패를 마저 베세요', 2200);
      hurt();
      if (S.done) return;
      /* [R2-A] 예전엔 토스트뿐이라 왜 틀렸는지 남지 않았다 — 놓침 코드로 통합 정책에 합류 */
      wrongFeedback('missed', null, 0, 'boss-timeout');
    }
  }
  function bossDown() {
    var b = S.boss;
    b.state = 'down';
    b.downT = 0;
    b.burstT = 0.16;
    b.crack = 1;
    addScore(1200);
    burst(b.x, b.y, 60);
    ring(b.x, b.y, '255,240,200', b.r * 0.4, b.r * 3.8);
    flash('255,255,255', 0.5);
    shake(20);
    hitstop(0.12);
    SFX.play('bossBreak');
    /* [R4-C] 격파 복습 — 방금 완성한 소인수분해 식을 그대로 남겨 성취를 학습으로 굳힌다.
       관계 층은 요청식, factor 층은 원래 수 = 벤 소인수 곱. 잔여 시간은 마지막 층 기준 */
    var recapEq = b.cur && b.cur.kind !== 'factor'
      ? relLabel(b.cur.kind, b.cur.a, b.cur.b) + ' = ' + b.cur.target +
          (b.chain && b.chain.length ? ' = ' + b.chain.join('×') : '')
      : (b.cur ? b.cur.target + ' = ' + (b.chain || []).join('×') : b.name);
    pop('격파!',
      recapEq + ' · 코어가 1이 되었다' +
        (fin(b.clearT, 0) > 0.5 ? ' · 마지막 층 ' + Math.ceil(b.clearT) + '초 남기고 격파' : ''),
      '#ffe9b8', 1.2, 2);
    /* [C2] 승리 불티 — 코어에서 금빛 입자가 거꾸로 솟아오른다 (상한 있는 파티클) */
    if (!REDUCED) {
      for (var vi = 0; vi < 34; vi++) {
        S.parts.push({
          kind: 'spark', x: b.x + rnd(-1, 1) * b.r, y: b.y + rnd(-0.4, 0.8) * b.r,
          vx: rnd(-36, 36), vy: rnd(-260, -120), g: -140,
          life: rnd(0.7, 1.25), max: 1.25, r: rnd(1.6, 3.4),
          rgb: pick(['255,232,170', '255,200,96', '168,240,255'])
        });
      }
      capParts();
    }
    ring(b.x, b.y, '255,255,255', b.r * 0.2, b.r * 2.4);
    S.phase = 'done';
    S.ending = true;   /* [C4] 격파 연출 중 추가 판정 차단 */
    S.pending = { t: 1.25, fn: function () { S.boss = null; stageClear(); } };
  }

  /* ---------------------------------------------------------------- update */
  /* [R8-A] 60초 타임어택 시계 — 히트스톱·연출에 멈추지 않는 벽시계.
     예전에는 taLeft가 dt(히트스톱·재개 램프로 깎인 게임 시간)를 따라가,
     베기 166번이면 히트스톱만 10초 넘게 쌓여 실제로는 72초째에 끝났다.
     이제 프레임의 실제 경과(realDt)만큼만 줄고, 일시정지·도움말처럼
     update를 멈추는 동안에는 흐르지 않는다. */
  function taTick(rd) {
    /* [R10] 시작 배너 유예 — 배너를 읽는 동안은 60초를 재지 않는다(일시정지처럼 update가 멈춘
       동안에도 rd가 흐르지 않으므로 자연스럽게 함께 멈춘다) */
    if (S.taGrace > 0) {
      S.taGrace = Math.max(0, fin(S.taGrace, 0) - rd);
      return false;
    }
    S.taLeft -= rd;
    /* 타임어택 막판 5초 카운트 — 초가 줄수록 높은 틱 */
    var taSec = Math.ceil(S.taLeft);
    if (taSec <= 5 && taSec > 0 && taSec !== S.taBeep) { S.taBeep = taSec; SFX.play('countdown', { n: 6 - taSec }); }
    /* [A4] 중간 안내 — 절반·막판에 목표를 다시 짚어 준다 */
    if (taSec === 30 && S.taMark > 30) { S.taMark = 30; toast('30초 남았어요 — 콤보를 끊지 마세요', 1600); }
    if (taSec === 10 && S.taMark > 10) { S.taMark = 10; toast('10초! 완성 보너스까지 노리세요', 1600); }
    if (S.taLeft <= 0) {
      S.taLeft = 0;
      if (stroke) strokeEnd(true);   /* [A4] 진행 중이던 연속 베기 보너스 정산 */
      settleRemnants();
      endRun('timeattack');
      return true;
    }
    return false;
  }
  function update(dt, realDt) {
    if (!S || S.done) return;
    dt = Math.max(0, fin(dt, 0));
    var rd = Math.max(0, fin(realDt, dt));
    /* [D] NaN이 한 번 섞이면 타이머·점수가 영원히 멈추므로 핵심 수치를 매 프레임 되돌린다 */
    S.elapsed = fin(S.elapsed, 0); S.freeze = fin(S.freeze, 0);
    S.shake = fin(S.shake, 0); S.flash = fin(S.flash, 0);
    S.comboT = fin(S.comboT, 0); S.taLeft = fin(S.taLeft, 0); S.taGrace = fin(S.taGrace, 0); S.taPenalty = fin(S.taPenalty, 0);
    S.waveT = fin(S.waveT, 0); S.gapT = fin(S.gapT, 0);
    if (S.pending) S.pending.t = fin(S.pending.t, 0);
    /* 타임어택 시계는 히트스톱보다 먼저, 벽시계로 — 종료되면 아래 세계 갱신은 하지 않는다 */
    if (S.mode === 'timeattack' && taTick(rd)) return;
    if (S.freeze > 0) {
      /* [C] 히트스톱 — 세계는 멈추되 파편·궤적·흔들림은 슬로모로 흘러 '맞았다'는 여운을 남긴다.
         콤보 타이머·스폰·블록 이동은 기존처럼 정지한다.
         [R3-D] 두 가지를 고친다. ① 정지가 프레임 중간에 끝나면 남은 시간을 버리지
         않고 같은 프레임에서 세계를 이어 움직인다 — 예전엔 최대 한 프레임이 통째로
         사라져 해제 순간이 프레임 경계에 걸려 템포가 울컥거렸다. ② 파편 슬로모
         배율을 고정 0.22에서 '처음엔 꽉 잡고 끝으로 갈수록 풀리는' 곡선으로 —
         정지→해제가 계단이 아니라 가속으로 느껴진다. */
      var used = Math.min(dt, S.freeze);
      var prog = (S.freezeMax > 0) ? 1 - (S.freeze - used) / S.freezeMax : 1;
      var fxK = REDUCED ? 0.5 : 0.1 + 0.55 * prog * prog;
      S.freeze -= used;
      updateFx(used * fxK, used);
      S.shake *= Math.pow(0.0025, used / 0.35);
      if (S.shake < 0.2) S.shake = 0;
      S.shakeT = (S.shakeT || 0) + used;
      S.flash *= Math.pow(0.02, used / 0.2);
      updateTrailOnly(used * 0.55);
      dt -= used;
      if (S.freeze > 0 || dt <= 0) return;
      S.freezeMax = 0;
      /* 남은 dt로 아래 정상 업데이트를 이어서 실행한다 */
    }
    S.elapsed += dt;
    if (S.mode === 'endless') {
      /* [R3-E] 웨이브 상승도 적응 — ease 중에는 늦추고(완화와 속도 상승이 겹치지 않게),
         surge 2단계면 앞당기며, 첫 판 첫 웨이브는 20초로 길게 잡는다 */
      var waveSpan = (adaptOf().firstRun && S.wave === 1) ? 20 : 16;
      S.waveT += dt * ((S.ease || 0) >= 2 ? 0.5 : (S.ease || 0) === 1 ? 0.75
        : adaptOf().surge >= 2 ? 1.15 : 1);
      if (S.waveT > waveSpan) {
        S.waveT = 0; S.wave++;
        var g0 = Math.max(0.75, 1.25 - S.wave * 0.04);
        /* [B2] 동시 수·수정 난이도·속도가 겹쳐 오르지 않게 속도 하락을 완만하게.
           동시 5개 웨이브에서도 비행 하한을 지켜 판단 시간을 보장한다(실효 약 2.8초) */
        var f0 = Math.max(1.75, 2.05 - (S.wave - 1) * 0.04);
        /* [D1] 1단계(쉬움) — 웨이브마다 빨라지는 폭을 같은 비율로 옮겨,
           쉬운 단계도 5·6웨이브부터는 조금씩 조여진다(난이도 바닥은 1단계 값) */
        if (easyK()) {
          g0 = Math.max(MODE_SPEED.easy.endless.gap * 0.60, g0 * (MODE_SPEED.easy.endless.gap / MODE_SPEED.normal.endless.gap));
          f0 = Math.max(MODE_SPEED.easy.endless.flight * 0.80, f0 * (MODE_SPEED.easy.endless.flight / MODE_SPEED.normal.endless.flight));
        }
        S.gap = g0;
        S.flight = f0;
        /* [A4] 무엇이 어려워지는지 웨이브마다 구체적으로 알린다 */
        toast('웨이브 ' + S.wave + (S.wave === 3 ? ' — 동시 수정 최대 4개'
          : (S.wave === 5 ? ' — 동시 수정 최대 5개' : ' — 조금 빨라집니다')), 1500);   /* [R3-A] 작업량 상한 때문에 실제 동시 수는 그 이하일 수 있다 */
      }
    }
    if (S.pending) {
      S.pending.t -= dt;
      if (S.pending.t <= 0) {
        var fn = S.pending.fn;
        S.pending = null;
        if (fn) fn();
        return;
      }
    }
    if (S.comboT > 0) {
      S.comboT -= dt;
      if (S.comboT <= 0) {
        /* [D4] 피버(8콤보+)가 시간 만료로 꺼지면 한 번만 알린다 — 실수로 끊긴 경우와 구분 */
        if (S.combo >= 12) floatText(W - 74, H * 0.17 + 60 /* [C5] 콤보 글자+게이지 바 아래 */, '피버 종료', '#ffd0a6', 14, { lane: false, life: 1.0, vy: -30, drift: -8 });   /* [R1-D] 위와 같음 */
        S.combo = 0; S.comboMax = 2.6;
      }
    }
    /* 칼날 글로우는 티어를 향해 천천히 따라간다(배경 점등 연출용).
       [R4-B] 각성은 빠르게 번지고(2.6) 하락은 천천히 식는다(1.5) — 잃은 띠의
       보석이 깜빡이며 꺼지는 동안 잔상이 남아 하락이 한 프레임에 지워지지 않는다 */
    var glowRate = (S.bladeTier || 0) > (S.bladeGlow || 0) ? 2.6 : 1.5;
    S.bladeGlow = (S.bladeGlow || 0) + ((S.bladeTier || 0) - (S.bladeGlow || 0)) * Math.min(1, dt * glowRate);
    S.shakeT = (S.shakeT || 0) + dt;   /* [R3-D] 방향 흔들림 진동 시계 */
    S.shake *= Math.pow(0.0025, dt / 0.35);
    if (S.shake < 0.2) S.shake = 0;
    S.flash *= Math.pow(0.02, dt / 0.2);
    if (S.phase === 'fly') { updateSpawn(dt); updateBlocks(dt); }
    else if (S.phase === 'boss' || (S.boss && S.boss.state === 'down')) { updateBoss(dt); }
    updateFx(dt);
    updateTrailOnly(dt);
  }
  function updateTrailOnly(dt) {
    var w = 0;   /* [D5] splice 대신 제자리 압축 */
    for (var i = 0; i < S.trail.length; i++) {
      S.trail[i].age += dt;
      if (S.trail[i].age <= TRAIL_LIFE) S.trail[w++] = S.trail[i];
    }
    S.trail.length = w;
    /* [C] 베기 직후 펄스 감쇠 — 히트스톱 중에도 흘러야 해서 이 경로에 둔다 */
    if (S.trailFlash > 0) S.trailFlash = Math.max(0, S.trailFlash - dt * 5.5);
    /* [R4-B] 성장 연출 시계도 같은 이유로 여기 — 각성 파동 0.9초·소등 0.8초·충전 펄스 약 0.3초 */
    if (S.bladePulse > 0) S.bladePulse = Math.max(0, S.bladePulse - dt * 3.2);
    if (S.bladeUpFx > 0) S.bladeUpFx = Math.max(0, S.bladeUpFx - dt / 0.9);
    if (S.bladeDropFx > 0) S.bladeDropFx = Math.max(0, S.bladeDropFx - dt / 0.8);
    if (S.comboPulse > 0) S.comboPulse = Math.max(0, S.comboPulse - dt * 4.2);
  }

  function nextChallengeRound() {
    if (S.mode !== 'challenge') return;
    if (S.roundIdx + 1 >= D.CHALLENGE.length) { stageClear(); return; }
    S.roundIdx++;
    S.spawned = 0;   /* [C4] 라운드별 HUD 분모가 누적되지 않게 */
    resetStageStat(S.roundIdx);
    S.queue = challengeQueue(D.CHALLENGE[S.roundIdx].list);
    S.roundTotal = S.queue.length;
    S.wavePend = 0; S.wavePlan = [];
    /* [R3-E] 라운드 사이 팁 읽을 시간 — 연속 성공 중(surge)일 때만 짧게 */
    S.gapT = adaptOf().surge >= 1 ? 0.7 : 1.05;
    S.hearts = 1;   /* [A4] 실수 1회 규칙과 하트 표시 일치 */
    S.maxHearts = 1;
    pop('함정 ' + (S.roundIdx + 1) + ' 라운드', CHALLENGE_TIPS[S.roundIdx] + ' · 실수하면 끝!', '#ffd0a6', 1.6, 2);
    SFX.play('start');
  }
  function failChallenge(code) {
    /* [A4+C4] ending·challengeFailed 가드 — 실패 연출 0.5초 동안 다른 수정 이탈이
       pending을 계속 리셋해 종료가 미뤄지고 실패가 중복 처리되던 문제 방지.
       ending을 함께 세워야 스폰·베기·통과 등 C4 종료 가드가 챌린지 실패에도 걸린다 */
    if (S.mode !== 'challenge' || S.done || S.ending || S.challengeFailed) return;
    S.ending = true;
    S.challengeFailed = true;
    S.hearts = 0;
    pop('실수!', (MISS[code] || {}).label || '', '#ff9db5', 1.2, 2);
    flash('255,90,120', 0.4);
    shake(16);
    SFX.play('warn');
    S.pending = { t: 0.5, fn: function () { endRun('challenge'); } };
  }

  /* ------------------------------------------------------------------ draw */
  function drawPlay(t) {
    var c = ctx;
    if (!c) return;
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.clearRect(0, 0, W, H);
    drawBg(t);
    var sx = 0, sy = 0;
    if (S && S.shake > 0.2) {
      if (S.shakeAng !== null && isFinite(S.shakeAng)) {   /* isFinite(null)=true라 null을 먼저 가른다 */
        /* [R3-D] 절단면 법선 방향 감쇠 진동 + 작은 지터 — 벤 방향의 반동으로 읽힌다 */
        var osc = Math.cos((S.shakeT || 0) * 58) * S.shake;
        sx = Math.cos(S.shakeAng) * osc + rnd(-0.18, 0.18) * S.shake;
        sy = Math.sin(S.shakeAng) * osc + rnd(-0.18, 0.18) * S.shake;
      } else { sx = rnd(-S.shake, S.shake); sy = rnd(-S.shake, S.shake); }
    }
    c.save();
    c.translate(sx, sy);
    if (S) {
      drawBlocks(t);
      drawReticle(t);
      drawBoss(c, t);
      drawFx(c);
    }
    drawTrail(c);
    c.restore();
    if (S && S.flash > 0.01) {
      /* [R3-D] 섬광은 가장자리 비네트로 — 예전엔 화면 전체를 덮어 완성·피버 순간
         정작 읽어야 할 숫자와 라벨까지 하얗게 지워졌다. 중앙은 옅게만 밝힌다 */
      var fk2 = 'flash|' + S.flashCol + '|' + W + 'x' + H;
      var fg2 = gradCache[fk2];
      if (!fg2) {
        if (gradCacheN > 96) { gradCache = {}; gradCacheN = 0; }
        fg2 = c.createRadialGradient(W / 2, H * 0.5, Math.min(W, H) * 0.3, W / 2, H * 0.5, Math.max(W, H) * 0.72);
        fg2.addColorStop(0, 'rgba(' + S.flashCol + ',0)');
        fg2.addColorStop(0.58, 'rgba(' + S.flashCol + ',0.07)');
        fg2.addColorStop(1, 'rgba(' + S.flashCol + ',0.85)');
        gradCache[fk2] = fg2; gradCacheN++;
      }
      c.fillStyle = 'rgba(' + S.flashCol + ',' + (S.flash * 0.08).toFixed(3) + ')';
      c.fillRect(0, 0, W, H);
      c.save();
      c.globalAlpha = Math.min(1, S.flash * 0.85);
      c.fillStyle = fg2;
      c.fillRect(0, 0, W, H);
      c.restore();
    }
    if (S) drawOverlay(c);
  }

  /* [R4-E] 두 반투명 층을 한 그라디언트 스톱으로 합성 — 스테이지 틴트·가장자리
     빛을 기존 비네트에 구워 넣어 전면 채우기 횟수를 늘리지 않는다(모바일 프레임).
     top 색·알파가 bot 위에 얹힌 결과와 같은 rgba를 돌려준다. 빌드 때만 호출. */
  function overStop(topRgb, topA, botRgb, botA) {
    var a = topA + botA * (1 - topA);
    if (a <= 0) return 'rgba(0,0,0,0)';
    var r = Math.round((topRgb[0] * topA + botRgb[0] * botA * (1 - topA)) / a);
    var g = Math.round((topRgb[1] * topA + botRgb[1] * botA * (1 - topA)) / a);
    var b = Math.round((topRgb[2] * topA + botRgb[2] * botA * (1 - topA)) / a);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + a.toFixed(3) + ')';
  }
  function rgbArr(str) { return str.split(',').map(Number); }
  /* [R8-A] 정적 배경 합성 — 동굴 일러스트 + 비네트 두 층을 오프스크린 캔버스에
     한 번만 구워 둔다. 매 프레임 전체 화면 그라디언트를 두 번 채우던 비용을
     drawImage 1회로 줄인다(1920×945에서 가장 무거운 부분이었다). */
  var bgBase = null, bgBaseKey = '';
  function buildBgBase(im, th) {
    try {
      var cv2 = document.createElement('canvas');
      cv2.width = Math.max(1, Math.round(W * DPR)); cv2.height = Math.max(1, Math.round(H * DPR));
      var b = cv2.getContext('2d');
      if (!b) return null;
      b.setTransform(DPR, 0, 0, DPR, 0, 0);
      b.drawImage(im, bgRect.x, bgRect.y, bgRect.w, bgRect.h);
      var tintRgb = rgbArr(th.tint), tintA = 0.14 + th.dark;
      var vg = b.createLinearGradient(0, 0, 0, H);
      vg.addColorStop(0, overStop([4, 10, 24], 0.55, tintRgb, tintA));
      vg.addColorStop(0.42, overStop([4, 10, 24], 0.18, tintRgb, tintA));
      vg.addColorStop(1, overStop([3, 8, 20], 0.62, tintRgb, tintA));
      var rv = b.createRadialGradient(W / 2, H * 0.52, Math.min(W, H) * 0.16, W / 2, H * 0.52, Math.max(W, H) * 0.78);
      rv.addColorStop(0, 'rgba(2,8,18,.16)');
      rv.addColorStop(0.5, 'rgba(2,8,18,.06)');
      if (th.accent2) {
        rv.addColorStop(1, 'rgba(0,0,0,.42)');
      } else {
        var accRgb = rgbArr(th.accent);
        rv.addColorStop(0.78, overStop(accRgb, 0.056, [0, 0, 0], 0.26));
        rv.addColorStop(1, overStop(accRgb, 0.16, [0, 0, 0], 0.42));
      }
      b.fillStyle = vg; b.fillRect(0, 0, W, H);
      b.fillStyle = rv; b.fillRect(0, 0, W, H);
      return cv2;
    } catch (e) { return null; }
  }

  function drawBg(t) {
    var c = ctx;
    var th = stageBgTheme();   /* [R4-E] 지금 스테이지 동굴 테마(모드는 중립) */
    /* [R4-E] 보스전 심화는 시간 기반으로 서서히 — 프레임률과 무관하게 약 0.6초 */
    var bossTarget = (S && S.phase === 'boss') ? 1 : 0;
    var dtBg = clamp(t - (drawBg._lt === undefined ? t : drawBg._lt), 0, 0.05);
    drawBg._lt = t;
    bgBossK = REDUCED ? bossTarget : bgBossK + (bossTarget - bgBossK) * (1 - Math.exp(-dtBg * 3.4));
    if (Math.abs(bossTarget - bgBossK) < 0.004) bgBossK = bossTarget;
    var im = (Art && Art.ready(W, H)) ? Art.pickBg(W, H) : null;
    var baseDrawn = false;
    if (im && im.naturalWidth) {
      if (bgRect._src !== im || bgRect._cw !== W || bgRect._ch !== H) layoutBg();
      var bk = W + 'x' + H + '@' + DPR + '|' + STAGE_BG.indexOf(th) + '|' + im.naturalWidth + 'x' + im.naturalHeight;
      if (bk !== bgBaseKey || !bgBase) { bgBaseKey = bk; bgBase = buildBgBase(im, th); }
      var k = 1 + Math.sin(t * 0.25) * 0.008;
      c.save();
      c.translate(W / 2, H / 2);
      c.scale(k, k);
      c.translate(-W / 2, -H / 2);
      if (bgBase) { c.drawImage(bgBase, 0, 0, W, H); baseDrawn = true; }
      else c.drawImage(im, bgRect.x, bgRect.y, bgRect.w, bgRect.h);
      c.restore();
    } else {
      if (!bgGrad || !bgGrad.fb || bgGrad.fbKey !== W + 'x' + H) {
        var g = c.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#081428'); g.addColorStop(0.55, '#0d2340'); g.addColorStop(1, '#050b18');
        bgGrad = bgGrad || {}; bgGrad.fb = g; bgGrad.fbKey = W + 'x' + H;   /* [R4-E] 폴백 키를 비네트 키와 분리 */
      }
      c.fillStyle = bgGrad.fb; c.fillRect(0, 0, W, H);
    }
    /* 어두운 결 — 수정과 칼날이 떠 보이게. [R4-E] 스테이지 틴트(깊을수록 진한
       어두운 색조)와 가장자리 테마 빛을 이 비네트 그라디언트에 구워 넣는다 —
       스테이지·크기가 바뀔 때만 다시 만들고, 프레임당 채우기 횟수는 그대로다 */
    if (!baseDrawn) {
    var gk = W + 'x' + H + '|' + STAGE_BG.indexOf(th);
    if (!bgGrad || !bgGrad.vg || bgGradKey !== gk) {
      bgGradKey = gk;
      var tintRgb = rgbArr(th.tint), tintA = 0.14 + th.dark;
      var vg0 = c.createLinearGradient(0, 0, 0, H);
      vg0.addColorStop(0, overStop([4, 10, 24], 0.55, tintRgb, tintA));
      vg0.addColorStop(0.42, overStop([4, 10, 24], 0.18, tintRgb, tintA));
      vg0.addColorStop(1, overStop([3, 8, 20], 0.62, tintRgb, tintA));
      var rv0 = c.createRadialGradient(W / 2, H * 0.52, Math.min(W, H) * 0.16, W / 2, H * 0.52, Math.max(W, H) * 0.78);
      /* [R4-E] 예전엔 중앙을 파랗게 밝혀 수정이 날아다니는 자리만 배경이 밝았다.
         중앙 스크림으로 바꿔 밝은 수정 면·흰 숫자와의 대비를 세우고,
         빛은 가장자리로 옮긴다. ⑤(두 색)는 좌우 빛을 따로 그린다 */
      rv0.addColorStop(0, 'rgba(2,8,18,.16)');
      rv0.addColorStop(0.5, 'rgba(2,8,18,.06)');
      if (th.accent2) {
        rv0.addColorStop(1, 'rgba(0,0,0,.42)');
      } else {
        var accRgb = rgbArr(th.accent);
        rv0.addColorStop(0.78, overStop(accRgb, 0.056, [0, 0, 0], 0.26));
        rv0.addColorStop(1, overStop(accRgb, 0.16, [0, 0, 0], 0.42));
      }
      bgGrad = { vg: vg0, rv: rv0, fb: bgGrad && bgGrad.fb, fbKey: bgGrad && bgGrad.fbKey };
    }
    c.fillStyle = bgGrad.vg; c.fillRect(0, 0, W, H);
    c.fillStyle = bgGrad.rv; c.fillRect(0, 0, W, H);
    }
    drawCaveFrame(t, th);   /* [D3] 종유석·바위 테두리·빛줄기 — 중앙 플레이 영역은 비운다 */
    if (bgBossK > 0.01) {
      /* [R4-E] 보스전 — 동굴이 한 층 더 어두워져 보스 수정에 시선이 모인다 */
      c.fillStyle = 'rgba(2,6,16,' + (0.10 * bgBossK).toFixed(3) + ')';
      c.fillRect(0, 0, W, H);
    }
    drawStageEdgeGlow(th);   /* [R4-E] 가장자리 테마 빛 — 중앙은 비운다 */
    if (S && S.fever) {
      /* [D3] 피버 — 평면 금빛 위에 가장자리 비네트(캐시 그라디언트)와
         솟는 불씨 16개를 얹는다. 불씨는 결정적 위치라 배열·할당이 없고,
         모션 축소에서는 비네트만 정적으로 남는다. */
      /* [R3-D] 피버 강도 조절 — 평면 금빛·맥동·불씨를 모두 한 단계 낮추고 불씨는
         좌우 가장자리 띠로만 올려, 중앙 수정 숫자의 대비를 지킨다 */
      c.fillStyle = 'rgba(255,190,60,' + (0.015 + S.fever * 0.01 + (REDUCED ? 0 : 0.006 * Math.sin(t * 4))).toFixed(3) + ')';
      c.fillRect(0, 0, W, H);
      var fk = 'fever|' + W + 'x' + H;
      var fg = gradCache[fk];
      if (!fg) {
        if (gradCacheN > 96) { gradCache = {}; gradCacheN = 0; }
        fg = c.createRadialGradient(W / 2, H * 0.5, Math.min(W, H) * 0.34, W / 2, H * 0.5, Math.max(W, H) * 0.74);
        fg.addColorStop(0, 'rgba(255,150,40,0)');
        fg.addColorStop(0.72, 'rgba(255,150,40,.10)');
        fg.addColorStop(1, 'rgba(255,120,30,.34)');
        gradCache[fk] = fg; gradCacheN++;
      }
      c.save();
      c.globalAlpha = (S.fever >= 2 ? 0.8 : 0.5) * (REDUCED ? 0.8 : 0.85 + 0.15 * Math.sin(t * 3.4));
      c.fillStyle = fg; c.fillRect(0, 0, W, H);
      c.restore();
      if (!REDUCED) {
        c.save(); c.lineCap = 'round';
        for (var ei = 0; ei < 12; ei++) {
          var eph = (ei * 0.61803) % 1;
          var ey = H - (((t * (0.12 + (ei % 5) * 0.02) + eph) % 1) * H);
          var eband = ((ei * 0.38197) % 1) * 0.13 + 0.02;   /* 가장자리 2~15% 띠 */
          var ex = (ei % 2 ? 1 - eband : eband) * W + Math.sin(t * 2.4 + ei * 1.7) * 6;
          var ea = 0.12 + 0.22 * Math.abs(Math.sin(t * 3.1 + ei * 2.3));
          c.strokeStyle = 'rgba(255,' + (S.fever >= 2 ? '170,70' : '205,110') + ',' + ea.toFixed(3) + ')';
          c.lineWidth = 1.6 + (ei % 3) * 0.5;
          c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex - 2, ey + 7 + S.fever * 3); c.stroke();
        }
        c.restore();
      }
    }
    /* 떠다니는 먼지 */
    var mSpd = (S && S.fever && !REDUCED) ? 1 + S.fever * 0.45 : 1; /* [D3] 피버 중 먼지가 불씨처럼 빨리 솟는다 [R3-D] 속도 절반으로 */
    var moteGlow = 1 + (S ? (S.bladeGlow || 0) : 0) * 0.22;
    var moteCol = (S && S.fever) ? 'rgba(255,224,150,' : 'rgba(' + th.mote + ',';   /* [R4-E] 먼지도 스테이지 색 */
    var moteBoost = (S && S.fever) ? 1.12 : 1;
    for (var i = 0; i < motes.length; i++) {
      var m = motes[i];
      m.x += m.vx * 0.016; m.y += m.vy * 0.016 * mSpd;
      if (m.y < -10) { m.y = H + 10; m.x = rnd(0, W); }
      if (m.x < -10) m.x = W + 10; if (m.x > W + 10) m.x = -10;
      var a = m.a * (0.55 + 0.45 * Math.sin(t * 1.6 + m.ph)) * moteGlow;
      /* [R4-E] 중앙 먼지는 30%로 눌러 수정 숫자 뒤에서 반짝이지 않게, 가장자리는 그대로 */
      var mdx = m.x / W - 0.5, mdy = m.y / H - 0.52;
      a *= 0.30 + 0.70 * clamp((Math.sqrt(mdx * mdx + mdy * mdy) - 0.12) / 0.38, 0, 1);
      c.fillStyle = moteCol + Math.min(1, a * moteBoost).toFixed(3) + ')';
      c.beginPath(); c.arc(m.x, m.y, m.r, 0, 6.2832); c.fill();
    }
    drawBladeCave(t);
  }

  /* [R4-E] 스테이지 가장자리 빛의 추가분 — 평소 빛은 비네트에 구워져 있고,
     여기서는 ⑤ 좌우 두 색(왼쪽 ∩ 하늘·오른쪽 ∪ 보라)과 보스전 증분만 그린다.
     중앙(수정 궤도)은 건드리지 않는다. 그라디언트는 스테이지·크기별 캐시. */
  function drawStageEdgeGlow(th) {
    var c = ctx;
    var idx = STAGE_BG.indexOf(th);
    if (!th.accent2 && bgBossK <= 0.01) return;   /* 평소에는 추가 채우기 없음 */
    var boost = th.accent2 ? 0.8 + 0.55 * bgBossK : 0.55 * bgBossK;
    c.save();
    if (th.accent2) {
      var lk = 'edgeL|' + W, rk2 = 'edgeR|' + W;
      var lg = gradCache[lk], rg2 = gradCache[rk2];
      if (!lg || !rg2) {
        if (gradCacheN > 96) { gradCache = {}; gradCacheN = 0; }
        lg = c.createLinearGradient(0, 0, W * 0.4, 0);
        lg.addColorStop(0, 'rgba(' + th.accent + ',.20)');
        lg.addColorStop(1, 'rgba(' + th.accent + ',0)');
        rg2 = c.createLinearGradient(W, 0, W * 0.6, 0);
        rg2.addColorStop(0, 'rgba(' + th.accent2 + ',.20)');
        rg2.addColorStop(1, 'rgba(' + th.accent2 + ',0)');
        gradCache[lk] = lg; gradCache[rk2] = rg2; gradCacheN += 2;
      }
      c.globalAlpha = boost;
      c.fillStyle = lg; c.fillRect(0, 0, W * 0.4, H);
      c.fillStyle = rg2; c.fillRect(W * 0.6, 0, W * 0.4, H);
    } else {
      var ek = 'edge|' + idx + '|' + W + 'x' + H;
      var eg = gradCache[ek];
      if (!eg) {
        if (gradCacheN > 96) { gradCache = {}; gradCacheN = 0; }
        eg = c.createRadialGradient(W / 2, H * 0.52, Math.min(W, H) * 0.34, W / 2, H * 0.52, Math.max(W, H) * 0.74);
        eg.addColorStop(0, 'rgba(' + th.accent + ',0)');
        eg.addColorStop(0.78, 'rgba(' + th.accent + ',.07)');
        eg.addColorStop(1, 'rgba(' + th.accent + ',.20)');
        gradCache[ek] = eg; gradCacheN++;
      }
      c.globalAlpha = boost;
      c.fillStyle = eg; c.fillRect(0, 0, W, H);
    }
    c.restore();
  }

  /* [D3] 동굴 테두리 — 고정 시드 종유석 14개·좌우 바위·바닥 능선을
     한 붓(path 1개)으로 그어 배경 일러스트 위에 깊이를 만든다.
     플레이 중앙(가로 8~92%·세로 12~88%)은 건드리지 않고, 그림자는 쓰지 않는다.
     칼날 글로우·피버가 오르면 바위 가장자리 림 라이트만 밝아진다. */
  var CAVE_ROCKS = [];
  (function () {
    var seed = 31;
    function rndR() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < 14; i++) CAVE_ROCKS.push({ fx: (i + 0.15 + rndR() * 0.7) / 14, len: 0.035 + rndR() * 0.075, wid: 0.028 + rndR() * 0.03, lean: (rndR() - 0.5) * 0.02 });
    for (var j = 0; j < 12; j++) CAVE_ROCKS.push({ fx: j / 11, len: 0.02 + rndR() * 0.045, wid: 0, lean: 0 }); /* 바닥 능선 높이 */
  })();
  var SHAFT_X = [0.12, 0.47, 0.80], SHAFT_W = [0.055, 0.04, 0.06], SHAFT_K = [1, 0.45, 1];   /* [R4-E] 빛줄기 위치·폭·세기(중앙은 약하게) */
  function drawCaveFrame(t, th) {
    var c = ctx;
    th = th || BG_NEUTRAL;
    var glow = S ? (S.bladeGlow || 0) : 0;
    var fever = S ? (S.fever || 0) : 0;
    /* 빛줄기 3개 — 천장 틈에서 비스듬히. 그라디언트는 스테이지·높이별 캐시 재사용.
       [R4-E] 색은 스테이지 accent, 세기는 깊을수록·보스전일수록 약하게.
       위치도 가장자리로 밀고 중앙 줄기는 45%로 눌러 수정 궤도를 비운다 */
    var sk = 'shaft|' + STAGE_BG.indexOf(th) + '|' + H;
    var sg = gradCache[sk];
    if (!sg) {
      if (gradCacheN > 96) { gradCache = {}; gradCacheN = 0; }
      sg = c.createLinearGradient(0, 0, 0, H * 0.78);
      sg.addColorStop(0, 'rgba(' + th.accent + ',.11)');
      sg.addColorStop(1, 'rgba(' + th.accent + ',0)');
      gradCache[sk] = sg; gradCacheN++;
    }
    var shaftBase = clamp(0.55 + glow * 0.14 + fever * 0.22 + (REDUCED ? 0 : 0.1 * Math.sin(t * 0.7)), 0, 1.25)
      * th.shaft * (1 - 0.35 * bgBossK);
    c.save();
    c.fillStyle = sg;
    for (var si = 0; si < 3; si++) {
      var sx0 = W * SHAFT_X[si];
      var sw = W * SHAFT_W[si];
      c.globalAlpha = clamp(shaftBase * SHAFT_K[si], 0, 1);
      c.beginPath();
      c.moveTo(sx0, 0); c.lineTo(sx0 + sw, 0);
      c.lineTo(sx0 + sw + W * 0.10, H * 0.78); c.lineTo(sx0 + W * 0.10 - sw * 0.4, H * 0.78);
      c.closePath(); c.fill();
    }
    c.restore();
    /* 바위 실루엣 — 종유석+바닥+좌우 기둥을 한 path로 */
    c.beginPath();
    /* [R4-E] 깊을수록 종유석·바닥 능선이 길어지고 좌우 기둥이 두꺼워진다.
       다만 종유석 끝은 화면 높이 13%를 넘지 않게 잘라 플레이 영역을 침범하지 않는다 */
    for (var i = 0; i < 14; i++) {
      var rk = CAVE_ROCKS[i];
      var x = rk.fx * W, hw = rk.wid * W, tipY = Math.min(rk.len * th.rock, 0.13) * H;
      c.moveTo(x - hw, -2); c.lineTo(x + rk.lean * W, tipY); c.lineTo(x + hw, -2); c.closePath();
    }
    c.moveTo(0, H);
    for (var j = 0; j < 12; j++) c.lineTo(CAVE_ROCKS[14 + j].fx * W, H - Math.min(CAVE_ROCKS[14 + j].len * th.rock, 0.075) * H);
    c.lineTo(W, H); c.closePath();
    var pillar = 0.04 + (th.rock - 0.8) * 0.03;   /* ① 4.1% → ⑤ 5.6% */
    c.moveTo(0, 0); c.lineTo(W * pillar, H * 0.3); c.lineTo(W * pillar * 0.45, H * 0.62); c.lineTo(W * (pillar + 0.005), H); c.lineTo(0, H); c.closePath();
    c.moveTo(W, 0); c.lineTo(W * (1 - pillar), H * 0.34); c.lineTo(W * (1 - pillar * 0.45), H * 0.66); c.lineTo(W * (1 - pillar - 0.005), H); c.lineTo(W, H); c.closePath();
    c.fillStyle = 'rgba(3,10,22,' + (0.50 + th.dark + 0.08 * bgBossK).toFixed(3) + ')';
    c.fill();
    c.strokeStyle = fever ? 'rgba(255,205,120,' + (0.1 + fever * 0.05).toFixed(3) + ')'
      : 'rgba(' + th.accent + ',' + (0.10 + glow * 0.028 + 0.06 * bgBossK).toFixed(3) + ')';
    c.lineWidth = 1 + (th.rock - 0.8) * 0.4;
    c.stroke();
  }

  /* 칼날 성장의 시각 축적 — 동굴 벽 수정이 티어당 6개씩 점등되고
     중앙에 은은한 금빛이 번진다. 위치는 고정 시드(프레임마다 흔들리지 않음),
     최대 24개 다이아몬드라 모바일에서도 가볍다. */
  var CAVE_GEMS = [];
  (function () {
    var seed = 7;
    function rndS() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < 24; i++) {
      var edge = i % 3;   /* 0 아래 · 1 왼쪽 · 2 오른쪽 — 플레이 중앙은 비운다 */
      CAVE_GEMS.push({
        fx: edge === 1 ? 0.02 + rndS() * 0.07 : (edge === 2 ? 0.91 + rndS() * 0.07 : 0.04 + rndS() * 0.92),
        fy: edge === 0 ? 0.90 + rndS() * 0.08 : 0.10 + rndS() * 0.78,
        s: 3 + rndS() * 6, ph: rndS() * 6.28
      });
    }
  })();
  var CAVE_COLS = ['140,240,235', '255,222,140', '199,155,255', '125,255,176', '255,150,190'];
  function drawBladeCave(t) {
    var glow = S ? (S.bladeGlow || 0) : 0;
    if (glow < 0.03 && !(S && (S.bladeCharge > 0 || S.bladeDropFx > 0))) return;   /* [R4-B] Lv.0 소등 잔상도 그린다 */
    var c = ctx;
    var ck = 'cave|' + W + 'x' + H;
    var rg = gradCache[ck];
    if (!rg) {
      if (gradCacheN > 96) { gradCache = {}; gradCacheN = 0; }
      rg = c.createRadialGradient(W / 2, H * 0.5, Math.min(W, H) * 0.1, W / 2, H * 0.5, Math.max(W, H) * 0.72);
      rg.addColorStop(0, 'rgba(255,214,120,0.18)');
      rg.addColorStop(1, 'rgba(255,214,120,0)');
      gradCache[ck] = rg; gradCacheN++;
    }
    c.save(); c.globalAlpha = clamp(glow, 0, 4) / 4;
    c.fillStyle = rg; c.fillRect(0, 0, W, H);
    /* [D3] 바닥 빛 웅덩이 — 글로우만큼 넓어지는 타원(같은 그라디언트 재사용) */
    c.translate(W / 2, H * 0.985); c.scale(1, 0.16);
    c.beginPath(); c.arc(0, 0, W * (0.18 + glow * 0.055), 0, 6.2832); c.fill();
    c.restore();
    /* [D3] 수호 수정 — Lv.2를 넘으면 양쪽 바닥에서 큰 수정이 자라나
       티어가 오를수록 높아진다(최대 6개, 그림자 없이 면+테두리만).
       칼날이 무뎌지면 glow를 따라 함께 낮아져 축적이 눈에 보인다. */
    if (glow > 1.55) {
      var grow = clamp(glow - 1.55, 0, 2.45);
      for (var gi = 0; gi < 6; gi++) {
        var side = gi < 3 ? -1 : 1, rank = gi % 3;
        var gx = side < 0 ? W * (0.035 + rank * 0.038) : W * (0.965 - rank * 0.038);
        var gh = H * (0.045 + grow * 0.032) * (1 - rank * 0.24);
        var gw = gh * 0.34;
        var gcol = glow >= 3.5 ? '255,214,120' : CAVE_COLS[gi % CAVE_COLS.length];
        c.beginPath();
        c.moveTo(gx, H - gh); c.lineTo(gx + gw, H - gh * 0.32);
        c.lineTo(gx + gw * 0.55, H + 2); c.lineTo(gx - gw * 0.55, H + 2); c.lineTo(gx - gw, H - gh * 0.32);
        c.closePath();
        /* [R4-B] 하락 직후에는 수호 수정도 같은 박자로 떨며 낮아진다(높이는 glow 추종 그대로) */
        var gSput = (S && S.bladeDropFx > 0 && !REDUCED)
          ? 1 - S.bladeDropFx * (0.35 + 0.35 * Math.abs(Math.sin(t * 22 + gi * 1.7))) : 1;
        c.fillStyle = 'rgba(' + gcol + ',' + ((0.16 + grow * 0.07) * gSput).toFixed(3) + ')';
        c.fill();
        c.strokeStyle = 'rgba(' + gcol + ',' + ((0.4 + grow * 0.14) * gSput).toFixed(3) + ')';
        c.lineWidth = 1.2; c.stroke();
        c.beginPath(); c.moveTo(gx, H - gh); c.lineTo(gx, H); /* 능선 */
        c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1; c.stroke();
      }
    }
    /* 점등 개수: 티어당 6개 + 다음 티어 진행률만큼 최대 3개를 미리 은은하게
       밝혀, 각성 전에도 충전이 쌓이는 게 보인다. 마지막 1개는 부분 점등. */
    /* [R4-B] 각성 파동·소등·충전 펄스 — 셋 다 기존 점등 계산 위에 얹는 배율이라
       티어 판정·보석 개수는 그대로고, '켜지는 순서/꺼지는 떨림/쌓이는 순간'만 생긴다 */
    var upFx = S ? (S.bladeUpFx || 0) : 0, upBase = S ? (S.bladeUpFrom || 0) * 6 : -99;
    var dropFx = S ? (S.bladeDropFx || 0) : 0, dropBase = S ? ((S.bladeDropFrom || 0) - 1) * 6 : -99;
    var pulse = S ? (S.bladePulse || 0) : 0;
    var lit = clamp(glow * 6 + (S && (S.bladeTier || 0) < 4 ? bladeProgress() * 3 : 0), 0, CAVE_GEMS.length);
    /* [R4-B] Lv.0에서 충전이 0까지 떨어지면 lit도 0이라 꺼지는 모습 자체가 안 보인다 —
       소등 시계만큼 잔상 보석 1~2개를 떨며 지운다 */
    if (dropFx > 0 && dropBase < 0) lit = Math.max(lit, dropFx * 1.6);
    var n = Math.ceil(lit);
    for (var i = 0; i < n && i < CAVE_GEMS.length; i++) {
      var g = CAVE_GEMS[i];
      var x = g.fx * W, y = g.fy * H;
      var partial = clamp(lit - i, 0, 1);   /* 1=완전 점등, 그 미만=충전 중 */
      var wave = 0;
      if (upFx > 0 && i >= upBase && i < upBase + 6 && !REDUCED) {
        /* 파동 앞머리가 이 보석을 지나는 순간 가장 크게 — 6개가 차례로 켜진다 */
        var local = clamp((1 - upFx) * 8 - (i - upBase), 0, 1);
        wave = Math.sin(local * Math.PI);
      }
      var sputter = 1;
      if (dropFx > 0 && !REDUCED &&
          ((dropBase >= 0 && i >= dropBase && i < dropBase + 6) || partial < 1)) {
        /* 잃은 띠(와 Lv.0의 부분 점등 보석)는 촛불 꺼지듯 떨며 어두워진다 */
        sputter = 1 - dropFx * (0.45 + 0.4 * Math.abs(Math.sin(t * 24 + i * 2.1)));
      }
      var s = g.s * (0.7 + glow * 0.13) * (REDUCED ? 1 : 1 + 0.18 * Math.sin(t * 2.2 + g.ph));
      s *= 1 + wave * 0.85 + pulse * (partial < 1 ? 0.45 : 0.12);
      var a = (0.3 + 0.45 * Math.abs(Math.sin(t * 1.4 + g.ph))) * (0.25 + 0.75 * partial);
      a = Math.min(1, a * (1 + wave * 0.9 + pulse * (partial < 1 ? 0.7 : 0.22))) * sputter;
      var col = CAVE_COLS[i % CAVE_COLS.length];
      /* [D3] 후광은 shadowBlur(보석마다 비싼 그림자) 대신 큰 다이아몬드
         반투명 면으로 — 더 크게 빛나면서 프레임 비용은 오히려 준다 */
      c.fillStyle = 'rgba(' + col + ',' + (a * 0.16).toFixed(3) + ')';
      c.beginPath();
      c.moveTo(x, y - s * 3.4); c.lineTo(x + s * 1.7, y); c.lineTo(x, y + s * 3.4); c.lineTo(x - s * 1.7, y);
      c.closePath(); c.fill();
      c.fillStyle = 'rgba(' + col + ',' + a.toFixed(3) + ')';
      c.beginPath();
      c.moveTo(x, y - s * 1.5); c.lineTo(x + s * 0.7, y); c.lineTo(x, y + s * 1.5); c.lineTo(x - s * 0.7, y);
      c.closePath(); c.fill();
      /* 흰 심 — 완전 점등된 보석만 반짝인다 */
      if (partial >= 1) {
        c.fillStyle = 'rgba(255,255,255,' + (a * 0.75).toFixed(3) + ')';
        c.beginPath();
        c.moveTo(x, y - s * 0.62); c.lineTo(x + s * 0.28, y); c.lineTo(x, y + s * 0.62); c.lineTo(x - s * 0.28, y);
        c.closePath(); c.fill();
      }
    }
  }
  function crystalPath(c, r) {
    var pts = POLY;
    c.beginPath();
    for (var i = 0; i < pts.length; i++) {
      var x = pts[i][0] * r, y = pts[i][1] * r;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath();
  }

  /* [D5] 수정 색은 상수 공유 — 블록·프레임마다 객체를 새로 만들지 않는다 */
  /* [R4-D] 색상환에서 서로 떼어 놓는다 — 예전 합성수(청록)와 최대공약수(하늘)는
     거의 같은 색이었고, 1(청회색)도 최대공약수와 닮았다. 합성수=에메랄드,
     최대공약수=하늘, 최소공배수=보라, 소수=금, 1=무채색 슬레이트(채도 없음이 신호). */
  var COL_ONE = { top: '#c3c9d1', bot: '#333a44', rim: '205,214,224', glow: '150,160,175' };
  var COL_PRIME = { top: '#ffdd8a', bot: '#7a4a05', rim: '255,222,140', glow: '255,196,70' };
  var COL_GCD = { top: '#8fd8ff', bot: '#0d3d5e', rim: '150,232,255', glow: '80,200,255' };
  var COL_LCM = { top: '#c3b0ff', bot: '#2b1c5c', rim: '200,178,255', glow: '170,140,255' };
  var COL_PLAIN = { top: '#63e6c4', bot: '#06382f', rim: '130,245,205', glow: '70,225,180' };
  function blockColors(b) {
    if (b.isOne) return COL_ONE;
    if (b.isPrime) return COL_PRIME;
    if (b.kind === 'gcd') return COL_GCD;
    if (b.kind === 'lcm') return COL_LCM;
    return COL_PLAIN;
  }

  var gradCache = {}, gradCacheN = 0;
  function drawCrystalShape(c, r, col, flashv, alpha, polyScale, noGlow) {
    var s = polyScale === undefined ? 1 : polyScale;
    c.save();
    c.scale(s, s);
    /* [D] 그라디언트 캐시 — 수정마다 매 프레임 새로 만들지 않는다(반경 1px 단위) */
    var gk2 = col.top + '|' + col.bot + '|' + Math.round(r);
    var g = gradCache[gk2];
    if (!g) {
      if (gradCacheN > 96) { gradCache = {}; gradCacheN = 0; }
      g = c.createLinearGradient(0, -r * 1.1, 0, r * 1.1);
      g.addColorStop(0, col.top);
      g.addColorStop(0.45, mixHex(col.top, col.bot, 0.45));
      g.addColorStop(1, col.bot);
      gradCache[gk2] = g; gradCacheN++;
    }
    crystalPath(c, r);
    c.fillStyle = g;
    c.globalAlpha = alpha === undefined ? 1 : alpha;
    c.fill();
    /* 안쪽 면 */
    c.save();
    crystalPath(c, r * 0.99);
    c.clip();
    c.beginPath();
    c.moveTo(0, -r * 1.1); c.lineTo(r * 0.62, -r * 0.5); c.lineTo(r * 0.1, r * 1.02); c.lineTo(-r * 0.3, r * 1.02); c.lineTo(-r * 0.66, -r * 0.5);
    c.closePath();
    c.fillStyle = 'rgba(255,255,255,.16)';
    c.fill();
    c.beginPath();
    c.moveTo(-r * 0.2, -r * 1.1); c.lineTo(r * 0.3, r * 1.02); c.lineTo(-r * 0.1, r * 1.02);
    c.closePath();
    c.fillStyle = 'rgba(255,255,255,.10)';
    c.fill();
    /* [D3] 면 분할선·안쪽 코어·스펙큘러 — 선 몇 개로 입체감을 더한다.
       그림자·그라디언트 추가 없음. 숫자 가독성을 해치지 않게 중앙 코어는 옅게. */
    c.lineWidth = Math.max(1, r * 0.022);
    c.strokeStyle = 'rgba(255,255,255,.20)';
    c.beginPath();
    c.moveTo(0, -r * 1.12); c.lineTo(-r * 0.36, r * 1.02);
    c.moveTo(0, -r * 1.12); c.lineTo(r * 0.36, r * 1.02);
    c.moveTo(-r * 0.6, -r * 0.56); c.lineTo(r * 0.6, -r * 0.56);
    c.stroke();
    c.strokeStyle = 'rgba(2,18,36,.20)';
    c.beginPath(); c.moveTo(0, -r * 1.12); c.lineTo(0, r * 1.02); c.stroke();
    c.beginPath();
    c.moveTo(0, -r * 0.52); c.lineTo(r * 0.3, r * 0.05); c.lineTo(0, r * 0.62); c.lineTo(-r * 0.3, r * 0.05);
    c.closePath();
    c.fillStyle = 'rgba(255,255,255,.13)'; c.fill();
    c.strokeStyle = 'rgba(' + col.rim + ',.38)'; c.stroke();
    /* 왼쪽 위 반사광 — 빛 방향을 고정해 모든 수정이 같은 광원을 공유한다 */
    c.beginPath();
    c.moveTo(-r * 0.42, -r * 0.78); c.lineTo(-r * 0.2, -r * 0.9); c.lineTo(-r * 0.28, -r * 0.42); c.lineTo(-r * 0.48, -r * 0.34);
    c.closePath();
    c.fillStyle = 'rgba(255,255,255,.42)'; c.fill();
    c.beginPath(); c.arc(-r * 0.34, -r * 0.86, Math.max(1.1, r * 0.045), 0, 6.2832);
    c.fillStyle = 'rgba(255,255,255,.8)'; c.fill();
    /* 아래쪽 굴절 띠 */
    c.beginPath();
    c.moveTo(-r * 0.36, r * 1.02); c.lineTo(r * 0.36, r * 1.02); c.lineTo(r * 0.2, r * 0.66); c.lineTo(-r * 0.2, r * 0.66);
    c.closePath();
    c.fillStyle = 'rgba(255,255,255,.10)'; c.fill();
    if (flashv > 0) {
      c.globalAlpha = flashv * 0.85;
      c.fillStyle = 'rgba(255,255,255,1)';
      c.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
      c.globalAlpha = alpha === undefined ? 1 : alpha;
    }
    c.restore();
    /* 테두리 */
    crystalPath(c, r);
    c.lineWidth = Math.max(1.4, r * 0.055);
    c.strokeStyle = 'rgba(' + col.rim + ',0.95)';
    c.shadowColor = 'rgba(' + col.glow + ',0.95)';
    c.shadowBlur = noGlow ? 0 : r * 0.55 * shadowK;   /* 잘린 반쪽(파편)은 발광 테두리 생략 */
    c.stroke();
    c.shadowBlur = 0;
    /* 바깥 어두운 테 — 밝은 배경 구간에서도 수정 윤곽이 살아 있게 */
    crystalPath(c, r);
    c.lineWidth = Math.max(1.6, r * 0.07);
    c.strokeStyle = 'rgba(4,18,34,.42)';
    c.stroke();
    c.restore();
  }

  function mixHex(a, b, t) {
    var ca = hex(a), cb = hex(b);
    return 'rgb(' + Math.round(lerp(ca[0], cb[0], t)) + ',' + Math.round(lerp(ca[1], cb[1], t)) + ',' + Math.round(lerp(ca[2], cb[2], t)) + ')';
  }
  var hexCache = {};
  function hex(h) {
    if (hexCache[h]) return hexCache[h];
    var s = h.replace('#', '');
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    var v = [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
    hexCache[h] = v;
    return v;
  }

  /* [R4-D] 글자 실측 맞춤 — 길이 구간표만으로는 2³×3²(5자)와 121이 수정 폭(1.56r)을
     넘거나 갑자기 절반으로 줄었다. 목표 크기를 재 보고 폭을 넘으면 그만큼만 줄인다.
     측정은 (글자·크기·폭·폰트 상태) 키로 블록에 캐시해 프레임마다 재지 않는다. */
  function fitFs(c, b, slot, text, fs, maxW, weight) {
    var k = text + '|' + Math.round(fs * 2) + '|' + Math.round(maxW) + '|' +
      (document.fonts ? document.fonts.status : '');
    if (b[slot + 'K'] !== k) {
      b[slot + 'K'] = k;
      c.font = weight + ' ' + fs.toFixed(1) + 'px ' + FONT;
      var w = c.measureText(text).width;
      b[slot] = w > maxW ? Math.max(8, fs * maxW / w) : fs;
      b[slot + 'W'] = w * b[slot] / fs;
    }
    c.font = weight + ' ' + b[slot].toFixed(1) + 'px ' + FONT;
    return b[slot];
  }

  /* [R4-D] 점 모양 — ① 힌트에서만 소수마다 모양을 달리한다(×2 원·×3 삼각·×5 사각·
     ×7 마름모·×11 오각). 색약이어도 칼날과 짝지을 수 있고, 힌트가 꺼지면 전부
     같은 원이라 모양으로 소인수가 새지 않는다. */
  function pipPath(c, x, y, pr, p, hint) {
    c.beginPath();
    if (!hint || p === 2) { c.arc(x, y, pr, 0, 6.2832); return; }
    var n = p === 3 ? 3 : (p === 5 ? 4 : (p === 7 ? 4 : 5));
    var rot = p === 5 ? Math.PI / 4 : -Math.PI / 2;   /* 사각은 변이 서게, 마름모는 꼭짓점이 서게 */
    var rr2 = pr * (p === 3 ? 1.25 : 1.12);           /* 같은 면적으로 보이게 */
    for (var i = 0; i < n; i++) {
      var a = rot + i * 6.2832 / n, px = x + Math.cos(a) * rr2, py = y + Math.sin(a) * rr2;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
  }

  function drawBlocks(t) {
    var c = ctx;
    var i;
    /* 잘린 반쪽은 수정 뒤에 — 남은 수가 가려지지 않게 */
    for (i = 0; i < S.shards.length; i++) {
      var s = S.shards[i];
      c.save();
      c.globalAlpha = s.alpha;
      c.translate(s.x, s.y);
      c.rotate(s.rot);
      c.save();
      c.rotate(-s.cut);
      c.beginPath();
      if (s.side < 0) c.rect(-s.r * 2.2, -s.r * 2.2, s.r * 4.4, s.r * 2.2);
      else c.rect(-s.r * 2.2, 0, s.r * 4.4, s.r * 2.2);
      c.clip();
      c.rotate(s.cut);
      drawCrystalShape(c, s.r * 0.94, s.col || { top: '#c8f2ff', bot: '#12556b', rim: '150,240,245', glow: '90,220,235' }, 0, 1, 1, true);
      c.restore();
      /* [C] 절단면 — 베인 단면이 칼날 색으로 빛나며 식는다(선 1개, 그림자는 적응형 품질 따름) */
      var cutK = clamp(s.life / s.max, 0, 1);
      c.save();
      c.rotate(s.cut);
      c.strokeStyle = 'rgba(' + (s.rgb || '168,240,255') + ',' + (0.25 + 0.75 * cutK).toFixed(3) + ')';
      c.lineWidth = 1.5 + 2.2 * cutK;
      c.lineCap = 'round';
      c.shadowColor = 'rgba(' + (s.rgb || '168,240,255') + ',.9)';
      c.shadowBlur = 12 * cutK * shadowK;
      c.beginPath(); c.moveTo(-s.r * 0.82, 0); c.lineTo(s.r * 0.82, 0); c.stroke();
      c.restore();
      c.restore();
    }
    for (var k = 0; k < S.blocks.length; k++) drawBlock(c, S.blocks[k], t);
  }

  /* [R12] 캔버스 가장자리에서 잘리는 이름표 보정 — 중심(bx)이 오른쪽 끝에 가까운
     수정·보스의 관계 이름표는 폭의 절반까지 화면 밖으로 나가 글자가 오려 보였다.
     반환값은 라벨을 그릴 로컬 x 이동량(로컬 좌표 → 화면 좌표는 bx + dx). */
  function edgeLabelDx(bx, halfW, pad) {
    pad = pad === undefined ? 6 : pad;
    if (halfW * 2 > W - pad * 2) return W / 2 - bx;   /* 캔버스보다 넓으면 가운데로 */
    if (bx - halfW < pad) return pad - (bx - halfW);
    if (bx + halfW > W - pad) return (W - pad) - (bx + halfW);
    return 0;
  }

  function drawBlock(c, b, t) {
    var r = b.r * (b.state === 'remnant' ? (1 + (0.42 - b.remT) * 0.55) : b.scale);
    var col = blockColors(b);
    var wob = b.hitT > 0 ? Math.sin(t * 90) * 2.2 : 0;
    c.save();
    c.translate(b.x + wob, b.y);
    /* 바닥 그림자 느낌의 후광 */
    /* [R4-D] 후광 세기도 종류 신호 — 1은 옅게(비어 있음), 소수는 따뜻하게 진하게 */
    var haloA = b.isOne ? 0.15 : (b.isPrime ? 0.34 : 0.27);
    var hk = 'h|' + col.glow + '|' + Math.round(r) + '|' + haloA;
    var hg = gradCache[hk];
    if (!hg) {
      if (gradCacheN > 96) { gradCache = {}; gradCacheN = 0; }
      hg = c.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.1);
      hg.addColorStop(0, 'rgba(' + col.glow + ',' + haloA + ')');
      hg.addColorStop(1, 'rgba(' + col.glow + ',0)');
      gradCache[hk] = hg; gradCacheN++;
    }
    c.fillStyle = hg;
    c.beginPath(); c.arc(0, 0, r * 2.1, 0, 6.2832); c.fill();
    /* [D3] 피버 중 합성수에 금빛 맥동 링 — '지금 베면 보너스'가 수정 자체에서 읽힌다.
       함정(소수·1)에는 붙이지 않아 베지 말아야 할 것과 시각적으로 갈린다. */
    if (S.fever && !b.isPrime && !b.isOne) {
      var fa2 = REDUCED ? 0.24 : 0.16 + 0.1 * Math.sin(t * 6 + (b.id || 0) * 1.3);   /* [R3-D] 맥동 완화 */
      c.strokeStyle = 'rgba(255,214,110,' + fa2.toFixed(3) + ')';
      c.lineWidth = 1.6 + S.fever * 0.5;
      c.beginPath(); c.arc(0, 0, r * (1.3 + (REDUCED ? 0 : 0.03 * Math.sin(t * 8 + (b.id || 0)))), 0, 6.2832); c.stroke();
    }
    /* [D3] 금빛 소수 수정 주위를 도는 반짝이 3개 — 함정을 더 또렷하게(그림자 없음) */
    if (b.isPrime) {
      var pt = REDUCED ? 0.6 : t * 1.7;
      c.fillStyle = 'rgba(255,232,160,.9)';
      for (var pi = 0; pi < 3; pi++) {
        var pa = pt + pi * 2.094, px = Math.cos(pa) * r * 1.28, py = Math.sin(pa) * r * 1.28, ps = r * 0.085;
        c.beginPath();
        c.moveTo(px, py - ps * 1.7); c.lineTo(px + ps * 0.7, py); c.lineTo(px, py + ps * 1.7); c.lineTo(px - ps * 0.7, py);
        c.closePath(); c.fill();
      }
    }
    c.rotate(b.rot || 0);   /* [R4-D] 숫자는 똑바로, 몸통만 ±13° 안에서 흔들린다 */
    if (b.kind !== 'plain') {
      /* [A3] 관계 수정 모양으로 규칙을 구분한다 — 색을 못 봐도 읽힌다.
         ∩ 최대공약수: 두 조각이 깊이 겹치고 가운데 겹침 렌즈가 빛난다(공통만 남김).
         ∪ 최소공배수: 두 조각이 벌어져 서고 바깥을 점선 합집합 링이 감싼다(전부 모음). */
      var relOff = b.kind === 'gcd' ? 0.10 : 0.25;
      c.save(); c.translate(-r * relOff, 0); drawCrystalShape(c, r * 0.92, col, b.flash, 0.96); c.restore();
      c.save(); c.translate(r * relOff, 0); drawCrystalShape(c, r * 0.92, col, b.flash * 0.6, 0.8); c.restore();
      if (b.kind === 'gcd') {
        c.save();
        c.beginPath(); c.ellipse(0, 0, r * 0.30, r * 0.72, 0, 0, 6.2832);
        c.fillStyle = 'rgba(190,240,255,' + (0.20 + 0.10 * Math.sin(t * 3.2)).toFixed(3) + ')';
        c.fill();
        c.lineWidth = Math.max(1.4, r * 0.035);
        c.strokeStyle = 'rgba(210,248,255,.85)'; c.stroke();
        c.restore();
      } else {
        c.save();
        c.rotate(t * 0.55);
        c.setLineDash([r * 0.20, r * 0.13]);
        c.lineWidth = Math.max(1.6, r * 0.045);
        c.strokeStyle = 'rgba(216,201,255,.80)';
        c.beginPath(); c.arc(0, 0, r * 1.24, 0, 6.2832); c.stroke();
        c.setLineDash([]);
        c.restore();
      }
    } else {
      drawCrystalShape(c, r, col, b.flash, 1);
      if (b.state === 'remnant') {
        c.strokeStyle = 'rgba(255,236,170,' + (0.5 + 0.5 * Math.sin(t * 22)) + ')';
        c.lineWidth = 2;
        c.beginPath(); c.arc(0, 0, r * 1.24, 0, 6.2832); c.stroke();
      }
    }
    if (b.isPrime) drawCrown(c, r, t);
    c.restore();

    /* 글자 — [R4-D] 실측 맞춤 + 어두운 받침판. 면 분할선·코어·반사광이 숫자 뒤를
       지나가던 것을 받침판이 끊어 주고, 3자리·거듭제곱(2³×3²)도 수정 폭 안에 들어온다. */
    var face = faceText(b);
    c.save();
    c.translate(b.x + wob, b.y);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    /* [A] ④ 거듭제곱 수정은 길이와 상관없이 펼친 곱을 함께: 2³ 아래 2×2×2=8 */
    var expoSub = '';
    if (S.stage && S.stage.showExpo && easyK() && b.kind === 'plain' && b.n > 1 && !b.isPrime) {
      if (b._expoSubN !== b.n) {   /* [D5] 펼친 곱 문자열은 수가 바뀔 때만 다시 만든다 */
        b._expoSubN = b.n;
        var expandedFace = D.expand(b.f).replace(/ /g, '');
        b._expoSub = expandedFace !== face ? expandedFace + '=' + disp(b.n) : '';
      }
      expoSub = b._expoSub;
    }
    var fsT = face.length <= 1 ? r * 1.05 : (face.length === 2 ? r * 0.98 :
      (face.length === 3 ? r * 0.82 : (face.length === 4 ? r * 0.68 : r * 0.58)));
    var fs = fitFs(c, b, '_faceFs', face, fsT, r * (b.kind === 'plain' ? 1.30 : 1.18), '900');
    var subFs = expoSub ? fitFs(c, b, '_subFs', expoSub, r * 0.30, r * 1.24, '800') : 0;
    var faceY = expoSub ? -r * 0.16 : (face.length > 3 ? -r * 0.06 : 0);
    var plateW = Math.max(b._faceFsW, expoSub ? b._subFsW : 0) + fs * 0.5;
    var plateTop = faceY - fs * 0.62;
    var plateBot = expoSub ? r * 0.38 + subFs * 0.68 : faceY + fs * 0.62;
    rr(c, -plateW / 2, plateTop, plateW, plateBot - plateTop, fs * 0.34);
    c.fillStyle = b.isPrime ? 'rgba(58,34,0,.34)' : 'rgba(3,18,30,.40)';
    c.fill();
    c.lineWidth = 1;
    c.strokeStyle = 'rgba(' + col.rim + ',.35)';
    c.stroke();
    c.font = '900 ' + fs.toFixed(1) + 'px ' + FONT;
    c.lineWidth = Math.max(2.5, fs * 0.20);
    c.strokeStyle = 'rgba(3,14,26,.88)';
    c.strokeText(face, 0, faceY);
    c.fillStyle = b.isPrime ? '#fff6d8' : '#f2ffff';
    c.fillText(face, 0, faceY);
    if (expoSub) {
      c.font = '800 ' + subFs.toFixed(1) + 'px ' + FONT;
      c.fillStyle = 'rgba(210,245,255,.95)';
      c.fillText(expoSub, 0, r * 0.38);
    }
    /* [R4-D] 바닥 줄이 종류를 말한다 — 합성수: 남은 소인수 점 줄(개수, ①에서만 색·모양),
       소수: 꽉 찬 마름모 하나(자기 자신뿐), 1: 빈 점선 고리(소인수 없음).
       완성 잔상(remnant)도 남은 수가 소수/1이면 같은 엠블럼을 받아 '끝났다'가 읽힌다.
       관계 수정은 쌍둥이 모양+이름표가 이미 말하므로 바닥 줄을 비운다. */
    if (b._pipN !== b.n) { b._pipN = b.n; b._pips = (b.kind === 'plain' && !b.isPrime && !b.isOne && b.state !== 'remnant') ? D.factorsOf(b.n) : []; }
    var pips = b._pips;
    var py = r * ((face.length > 3 || expoSub) ? 0.70 : 0.64);
    if (pips.length) {
      /* 점이 많을수록(64=2⁶) 간격을 좁혀 줄이 수정 아래 폭(≈1.16r)을 넘지 않게 */
      var gap = pips.length > 1 ? Math.min(r * 0.26, r * 1.16 / (pips.length - 1)) : 0;
      var pr = clamp(r * 0.095, 3, 6);
      if (pips.length > 1) pr = Math.min(pr, gap * 0.42);
      var startX = -((pips.length - 1) * gap) / 2;
      var hint = pipHint();
      rr(c, startX - pr * 1.8, py - pr * 1.6, (pips.length - 1) * gap + pr * 3.6, pr * 3.2, pr * 1.6);
      c.fillStyle = 'rgba(3,18,30,.45)'; c.fill();
      for (var i = 0; i < pips.length; i++) {
        var rgb = hint ? blade(pips[i]).rgb : PIP_NEUTRAL;
        pipPath(c, startX + i * gap, py, pr, pips[i], hint);
        c.fillStyle = 'rgba(' + rgb + ',0.97)';
        c.shadowColor = 'rgba(' + rgb + ',1)';
        c.shadowBlur = hint ? pr * 2.2 * shadowK : 0;
        c.fill();
        c.shadowBlur = 0;
        c.lineWidth = Math.max(1, pr * 0.4);
        c.strokeStyle = 'rgba(8,30,48,.6)';
        c.stroke();
      }
    } else if (b.kind === 'plain' && (b.isPrime || b.isOne || b.state === 'remnant')) {
      var er = clamp(r * 0.11, 3.5, 7);
      rr(c, -er * 1.8, py - er * 1.6, er * 3.6, er * 3.2, er * 1.6);
      c.fillStyle = 'rgba(3,18,30,.45)'; c.fill();
      if (b.isOne || (b.state === 'remnant' && b.n === 1)) {
        c.setLineDash([er * 0.55, er * 0.42]);
        c.lineWidth = Math.max(1.4, er * 0.34);
        c.strokeStyle = 'rgba(220,228,238,.9)';
        c.beginPath(); c.arc(0, py, er, 0, 6.2832); c.stroke();
        c.setLineDash([]);
      } else {
        c.beginPath();
        c.moveTo(0, py - er * 1.25); c.lineTo(er * 0.8, py); c.lineTo(0, py + er * 1.25); c.lineTo(-er * 0.8, py);
        c.closePath();
        c.fillStyle = 'rgba(255,222,140,.97)';
        c.shadowColor = 'rgba(255,196,70,1)';
        c.shadowBlur = er * 1.8 * shadowK;
        c.fill();
        c.shadowBlur = 0;
        c.lineWidth = Math.max(1, er * 0.3);
        c.strokeStyle = 'rgba(90,52,0,.65)';
        c.stroke();
      }
    }
    if (b.kind !== 'plain') {
      /* [A3] 위쪽 이름표 알약: ∩/∪ + 한국어 이름 + 두 수. 아래: 두 수의 분해와
         규칙·남은 베기 수 — 수정 하나만 봐도 '무엇을 몇 개 골라야 하는지'가 읽힌다.
         [R4-D] 세 줄 모두 실측 맞춤+받침판 — 분해줄(36=2²×3² · 60=2²×3×5)은 예전에
         수정 폭의 두 배로 흘러넘쳐 이웃 수정·배경 위에서 읽어야 했다. */
      var rm = relMeta(b.kind);
      var tagTxt = rm.mark + ' ' + rm.ko + ' ' + b.a + '·' + b.b;
      var tagFs = fitFs(c, b, '_tagFs', tagTxt, Math.max(11, r * 0.28), Math.min(W * 0.88, r * 3.6), '900');
      var tagW = b._tagFsW + tagFs * 1.1;
      if (!b._relTxt) b._relTxt = '각각 소인수분해해 보세요';   /* 분해·결과값은 완성 후 공개 */
      var relFs = fitFs(c, b, '_relFs', b._relTxt, Math.max(10, r * 0.24), Math.min(W * 0.86, r * 3.4), '800');
      var relW = b._relFsW + relFs * 1.1;
      var leftCuts = needCount(b.need);
      var ruleTxt = rm.rule + (leftCuts > 0 ? ' · 남은 베기 ' + leftCuts + '개' : ' · 완성');
      var ruleFs = fitFs(c, b, '_ruleFs', ruleTxt, Math.max(10, r * 0.23), Math.min(W * 0.86, r * 3.2), '900');
      var ruleW = b._ruleFsW + ruleFs * 1.1;
      /* [R12] 세 줄 이름표가 수정 좌우로 캔버스 밖에 잘리지 않게 한 덩어리로 민다 */
      var lx = edgeLabelDx(b.x + wob, Math.max(tagW, relW, ruleW) / 2);
      rr(c, lx - tagW / 2, -r * 1.30 - tagFs * 0.72, tagW, tagFs * 1.44, 999);
      c.fillStyle = 'rgba(6,16,30,.78)'; c.fill();
      c.lineWidth = 1.6; c.strokeStyle = 'rgba(' + rm.rgb + ',.95)'; c.stroke();
      c.fillStyle = rm.col;
      c.fillText(tagTxt, lx, -r * 1.30);
      rr(c, lx - relW / 2, r * 0.70 - relFs * 0.72, relW, relFs * 1.44, 999);
      c.fillStyle = 'rgba(6,16,30,.66)'; c.fill();
      c.fillStyle = 'rgba(220,242,255,.97)';
      c.fillText(b._relTxt, lx, r * 0.70);
      rr(c, lx - ruleW / 2, r * 1.04 - ruleFs * 0.72, ruleW, ruleFs * 1.44, 999);
      c.fillStyle = 'rgba(6,16,30,.66)'; c.fill();
      c.lineWidth = 1.2; c.strokeStyle = 'rgba(' + rm.rgb + ',.55)'; c.stroke();
      c.fillStyle = rm.col;
      c.fillText(ruleTxt, lx, r * 1.04);
    }
    c.restore();
  }

  function drawCrown(c, r, t) {
    c.save();
    c.translate(0, -r * 1.2);
    var a = 0.75 + 0.25 * Math.sin(t * 3);
    c.globalAlpha = a;
    c.fillStyle = '#ffe9a8';
    c.shadowColor = 'rgba(255,214,120,.95)';
    c.shadowBlur = r * 0.5 * shadowK;
    c.beginPath();
    c.moveTo(-r * 0.34, 0); c.lineTo(-r * 0.22, -r * 0.2); c.lineTo(-r * 0.08, 0);
    c.lineTo(r * 0.06, -r * 0.24); c.lineTo(r * 0.2, 0); c.lineTo(r * 0.34, -r * 0.16);
    c.lineTo(r * 0.28, r * 0.08); c.lineTo(-r * 0.28, r * 0.08);
    c.closePath(); c.fill();
    c.restore();
  }

  function drawReticle(t) {
    if (!S.kbMode) return;
    var c = ctx;
    var col = blade(S.prime).rgb;
    /* [C3] 보스전에도 조준 표시 — 키보드 플레이 중임을 눈으로 확인할 수 있게 */
    if (S.phase === 'boss' && S.boss && S.boss.state === 'live') {
      S.reticleT = (S.reticleT || 0) + 0.016;
      c.save();
      if (Date.now() < (S.kbGuardUntil || 0)) c.globalAlpha = 0.55;
      c.translate(S.boss.x, S.boss.y);
      if (!REDUCED) c.rotate(S.reticleT * 1.4);   /* [R5-D] 모션 축소에서는 회전 정지 */
      /* [R5-D] 밝은 칼날색만으로는 동굴 배경에서 묻힌다 — 어두운 밑링+칼날색 이중 링 */
      c.setLineDash([7, 6]);
      c.strokeStyle = 'rgba(6,20,36,.85)'; c.lineWidth = 4.5;
      c.beginPath(); c.arc(0, 0, S.boss.r * 1.2, 0, 6.2832); c.stroke();
      c.strokeStyle = 'rgba(' + col + ',.95)'; c.lineWidth = 2;
      c.beginPath(); c.arc(0, 0, S.boss.r * 1.2, 0, 6.2832); c.stroke();
      c.restore();
      return;
    }
    var list = targetList();
    if (!list.length) { S.kbTargetId = 0; return; }
    var b = kbTarget(list);
    if (S.lastReticle !== b.id) S.reticleT = 0;
    S.lastReticle = b.id;
    S.reticleT = (S.reticleT || 0) + 0.016;
    c.save();
    /* [B] 자동 이동 직후 보호 시간에는 조준을 흐리게 — 아직 Enter가 안 먹는 상태 표시.
       [R5-D] 0.35는 배경에 묻혀 조준 자체를 잃었다 — 0.55로 올리고 이중 링으로 대비 확보 */
    if (Date.now() < (S.kbGuardUntil || 0)) c.globalAlpha = 0.55;
    c.translate(b.x, b.y);
    if (!REDUCED) c.rotate(S.reticleT * 1.4);
    c.setLineDash([7, 6]);
    c.strokeStyle = 'rgba(6,20,36,.85)'; c.lineWidth = 4.5;
    c.beginPath(); c.arc(0, 0, b.r * 1.42, 0, 6.2832); c.stroke();
    c.strokeStyle = 'rgba(' + col + ',.95)'; c.lineWidth = 2;
    c.beginPath(); c.arc(0, 0, b.r * 1.42, 0, 6.2832); c.stroke();
    c.restore();
  }

  function drawTrail(c) {
    var pts = S && S.trail;
    /* [R3-B] 점이 하나뿐이어도 칼끝 머리 글로우는 그린다 — 누른 순간 피드백 */
    if (!pts || pts.length < 1) return;
    var life = TRAIL_LIFE;
    var tier = S.bladeTier || 0;              /* [E19] 칼날 티어 강화 */
    var fw = S.fever ? 1 + S.fever * 0.18 : 1; /* [C] 피버 중 잔상 굵기 +18%/단계 */
    fw *= 1 + (S.trailFlash || 0) * 0.35;      /* [C] 벤 직후 궤적이 한 번 부풀어 오른다 */
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round';
    /* 구간 색은 도착점의 칼날 기준 — 칼날을 바꾼 뒤의 움직임부터 새 색 [A].
       [R4-B] 굵기도 그을 때의 티어 기준 — 칼날 색 경계처럼 티어 경계에서 구간을 나눈다 */
    var s = 1;
    while (s < pts.length) {
      var e = s;
      var runTier = pts[s].t === undefined ? tier : pts[s].t;
      while (e + 1 < pts.length && (pts[e + 1].p || S.prime) === (pts[s].p || S.prime) &&
             (pts[e + 1].t === undefined ? tier : pts[e + 1].t) === runTier) e++;
      drawTrailRun(c, pts, s - 1, e, life, runTier, 1 + runTier * 0.3, fw);
      s = e + 1;
    }
    /* [R4-B] 각성 경계 표시 — 궤적 안에서 티어가 오른 지점에 다이아몬드 고리가
       한 번 번져, 스와이프 도중의 성장이 궤적 자체에 새겨진다(최대 1~2곳) */
    if (!REDUCED) {
      for (var bi = 1; bi < pts.length; bi++) {
        var bt0 = pts[bi - 1].t, bt1 = pts[bi].t;
        if (bt0 === undefined || bt1 === undefined || bt1 <= bt0) continue;
        var bk = clamp(1 - pts[bi].age / life, 0, 1);
        if (bk <= 0.05) continue;
        var br = 7 + (1 - bk) * 17, bp = pts[bi];
        c.strokeStyle = 'rgba(255,230,160,' + (0.75 * bk).toFixed(3) + ')';
        c.lineWidth = 1.8;
        c.beginPath();
        c.moveTo(bp.x, bp.y - br); c.lineTo(bp.x + br * 0.62, bp.y);
        c.lineTo(bp.x, bp.y + br); c.lineTo(bp.x - br * 0.62, bp.y);
        c.closePath(); c.stroke();
      }
    }
    /* [C] 칼끝 머리 글로우 — 가장 최근 점에 원 2개(그림자 없음)로 현재 위치를 또렷하게 */
    var headPt = pts[pts.length - 1];
    var headK = clamp(1 - headPt.age / life, 0, 1);
    if (headK > 0.05) {
      var headCol = blade(headPt.p || S.prime).rgb;
      var headTier = headPt.t === undefined ? tier : headPt.t;   /* [R4-B] 머리도 그을 때의 티어 */
      /* [R4-B] 충전 펄스 때는 머리가 한 번 부풀고, 하락 직후에는 무뎌진 듯 옅어진다 */
      var headR = (9 + headTier * 2.2) * fw * headK *
        (1 + (S.bladePulse || 0) * 0.22) * (1 - (S.bladeDropFx || 0) * 0.3);
      c.shadowBlur = 0;
      c.fillStyle = 'rgba(' + headCol + ',' + (0.32 * headK).toFixed(3) + ')';
      c.beginPath(); c.arc(headPt.x, headPt.y, headR, 0, 6.2832); c.fill();
      c.fillStyle = 'rgba(255,255,255,' + (0.85 * headK).toFixed(3) + ')';
      c.beginPath(); c.arc(headPt.x, headPt.y, Math.max(1.6, headR * 0.32), 0, 6.2832); c.fill();
    }
    /* [E19d] Lv.3 수정 칼날부터 궤적에 수정 반짝이가 남는다(최대 9개, 할당 없음).
       구간(run)마다가 아니라 궤적 전체에서 한 번만 그어 중복을 막는다. */
    var hasSparkTier = tier >= 3;
    if (!hasSparkTier) for (var hi2 = 0; hi2 < pts.length; hi2++) if ((pts[hi2].t || 0) >= 3) { hasSparkTier = true; break; }
    if (hasSparkTier) {
      c.shadowBlur = 0;
      c.fillStyle = 'rgba(255,240,200,.85)';
      for (var q = 2; q < pts.length; q += 3) {
        var pq = pts[q];
        var pqTier = pq.t === undefined ? tier : pq.t;   /* [R4-B] 하락 뒤 구간에는 반짝이가 새로 남지 않는다 */
        if (pqTier < 3) continue;
        var kq = clamp(1 - pq.age / life, 0, 1);
        if (kq <= 0.05) continue;
        var sq = (2 + pqTier) * kq * (1 + (S.bladePulse || 0) * 0.3);
        c.beginPath();
        c.moveTo(pq.x, pq.y - sq * 1.6); c.lineTo(pq.x + sq * 0.7, pq.y);
        c.lineTo(pq.x, pq.y + sq * 1.6); c.lineTo(pq.x - sq * 0.7, pq.y);
        c.closePath(); c.fill();
      }
    }
    c.restore();
  }
  function drawTrailRun(c, pts, from, to, life, tier, wf, fw) {
    var col = blade(pts[from + 1].p || S.prime).rgb;
    var kNew = clamp(1 - pts[to].age / life, 0, 1);
    var i;
    /* 넓은 광 — 한 붓으로 */
    c.beginPath();
    c.moveTo(pts[from].x, pts[from].y);
    for (i = from + 1; i <= to; i++) c.lineTo(pts[i].x, pts[i].y);
    c.strokeStyle = 'rgba(' + col + ',' + Math.min(1, (0.22 + tier * 0.035 + (S.trailFlash || 0) * 0.16) * kNew).toFixed(3) + ')';
    c.lineWidth = 46 * wf * fw * kNew;
    c.shadowColor = 'rgba(' + col + ',.95)';
    c.shadowBlur = 26 * wf * kNew * shadowK;   /* [F-21] 적응형 그림자 품질 */
    c.stroke();
    /* 중간 광 */
    c.beginPath();
    c.moveTo(pts[from].x, pts[from].y);
    for (i = from + 1; i <= to; i++) c.lineTo(pts[i].x, pts[i].y);
    c.strokeStyle = 'rgba(' + col + ',' + Math.min(1, (0.52 + tier * 0.05 + (S.trailFlash || 0) * 0.22) * kNew).toFixed(3) + ')';
    c.lineWidth = 21 * wf * fw * kNew;
    c.shadowBlur = 10 * wf * kNew * shadowK;   /* [F-22] 적응형 그림자 품질 */
    c.stroke();
    /* 심 — 꼬리로 갈수록 가늘게 */
    c.shadowBlur = 0;
    for (var m = from + 1; m <= to; m++) {
      var a = pts[m], b = pts[m - 1];
      var age = (a.age + b.age) / 2;
      var k = clamp(1 - age / life, 0, 1);
      if (k <= 0.03) continue;
      var head = m / pts.length;
      /* [E19d] Lv.4 전설 칼날의 심은 금빛 */
      c.strokeStyle = (tier >= 4 ? 'rgba(255,232,170,' : 'rgba(255,255,255,') + (0.95 * k * head).toFixed(3) + ')';
      /* [C] 빠른 스와이프 구간일수록 심이 굵고 밝다 — pushTrail이 기록한 구간 속도(v) 사용 */
      c.lineWidth = Math.max(1.2, 7.5 * (1 + tier * 0.18) * k * (0.35 + head * 0.7) * (0.72 + 0.6 * (a.v || 0)));
      c.beginPath();
      c.moveTo(b.x, b.y);
      c.lineTo(a.x, a.y);
      c.stroke();
    }
  }

  function drawFx(c) {
    var i, o;
    for (i = 0; i < S.slashes.length; i++) {
      o = S.slashes[i];
      var kk2 = o.life / o.max;
      /* [R3-D] 절단선 테이퍼 — 양끝이 투명해지는 그라디언트 + 두께 상한.
         예전엔 티어4에서 두께 24px짜리 균일한 막대가 수정 숫자를 통째로 덮었다.
         이제 최대 약 9px, 끝으로 갈수록 사라져 '그은 궤적'으로 읽힌다 */
      var srgb = blade(o.p || S.prime).rgb;
      var sgrad = c.createLinearGradient(o.x1, o.y1, o.x2, o.y2);
      sgrad.addColorStop(0, 'rgba(' + srgb + ',0)');
      sgrad.addColorStop(0.2, 'rgba(' + srgb + ',' + (0.85 * kk2).toFixed(3) + ')');
      sgrad.addColorStop(0.5, 'rgba(' + srgb + ',' + kk2.toFixed(3) + ')');
      sgrad.addColorStop(0.8, 'rgba(' + srgb + ',' + (0.85 * kk2).toFixed(3) + ')');
      sgrad.addColorStop(1, 'rgba(' + srgb + ',0)');
      c.save();
      c.strokeStyle = sgrad;
      c.lineWidth = (2.2 + 4.2 * kk2) * (1 + (S.bladeTier || 0) * 0.16);
      c.lineCap = 'round';
      c.shadowColor = 'rgba(' + srgb + ',.9)';
      c.shadowBlur = 14 * kk2 * shadowK;
      c.beginPath(); c.moveTo(o.x1, o.y1); c.lineTo(o.x2, o.y2); c.stroke();
      /* [C] 흰 심 — 절단선이 칼날 색 광채 안에서 번쩍인다 */
      var wgrad = c.createLinearGradient(o.x1, o.y1, o.x2, o.y2);
      wgrad.addColorStop(0, 'rgba(255,255,255,0)');
      wgrad.addColorStop(0.5, 'rgba(255,255,255,' + (0.9 * kk2).toFixed(3) + ')');
      wgrad.addColorStop(1, 'rgba(255,255,255,0)');
      c.shadowBlur = 0;
      c.strokeStyle = wgrad;
      c.lineWidth = Math.max(1, (1 + 1.8 * kk2) * (1 + (S.bladeTier || 0) * 0.12));
      c.beginPath(); c.moveTo(o.x1, o.y1); c.lineTo(o.x2, o.y2); c.stroke();
      c.restore();
    }
    for (i = 0; i < S.rings.length; i++) {
      o = S.rings[i];
      var k = 1 - o.life / o.max;
      var r = lerp(o.r0, o.r1, k);
      c.save();
      c.globalAlpha = Math.pow(1 - k, 1.5) * 0.8;   /* [R3-D] 링 후반을 빨리 식힌다 */
      c.strokeStyle = 'rgba(' + o.rgb + ',1)';
      c.lineWidth = 2.6 * (1 - k) + 0.8;
      c.shadowColor = 'rgba(' + o.rgb + ',.9)';
      c.shadowBlur = 12 * shadowK;
      c.beginPath(); c.arc(o.x, o.y, r, 0, 6.2832); c.stroke();
      c.restore();
    }
    c.lineCap = 'round';
    for (i = 0; i < S.parts.length; i++) {
      o = S.parts[i];
      var a = clamp(o.life / o.max, 0, 1);
      c.globalAlpha = a;
      if (o.kind === 'streak') {
        /* [C] 속도 방향으로 늘어진 파편 — 꼬리는 속도 벡터 반대쪽 */
        c.strokeStyle = 'rgba(' + o.rgb + ',1)';
        c.lineWidth = Math.max(1, o.r * 1.5 * a);
        c.beginPath();
        c.moveTo(o.x - o.vx * 0.038 * a, o.y - o.vy * 0.038 * a);
        c.lineTo(o.x, o.y);
        c.stroke();
      } else {
        c.fillStyle = 'rgba(' + o.rgb + ',1)';
        c.beginPath(); c.arc(o.x, o.y, o.r * a, 0, 6.2832); c.fill();
      }
    }
    c.globalAlpha = 1; c.shadowBlur = 0;
    for (i = 0; i < S.orbs.length; i++) {
      o = S.orbs[i];
      var kk = o.t / o.life;
      var tx = W - 42, ty = 18;
      var orbChainBot = chainBottomY(); /* [R1-C] 사슬 알약이 떠 있으면 그 아래로 */
      if (orbChainBot) ty = Math.min(orbChainBot + 16, H * 0.4);
      var x = lerp(o.x0, tx, kk * kk), y = lerp(o.y0, ty, kk);
      var bc = blade(o.p);
      c.globalAlpha = 1 - kk * 0.4;
      c.fillStyle = 'rgba(' + bc.rgb + ',1)';
      c.shadowColor = 'rgba(' + bc.rgb + ',1)';
      c.shadowBlur = 16 * shadowK;
      c.beginPath(); c.arc(x, y, 7 * (1 - kk * 0.4), 0, 6.2832); c.fill();
      c.shadowBlur = 0;
      c.font = '900 10px ' + MONO;
      c.fillStyle = '#04202c';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(String(o.p), x, y + 0.5);
    }
    c.globalAlpha = 1;
    for (i = 0; i < S.floats.length; i++) {
      o = S.floats[i];
      /* [R1-D] 등장 0.07초 페이드인 → 수명 62%까지 또렷하게 유지 → 마지막 구간만 페이드아웃.
         예전 선형 페이드는 읽는 동안 계속 지워졌다. 알약 배경이 수정·배경 위에서도
         글자를 분리하고, 팝 스케일(0.9→1)은 어느 수정 라벨인지 눈이 잡게 한다. */
      var fk = o.max > 0 ? clamp(o.life / o.max, 0, 1) : 0;
      var fa = Math.min(clamp((o.t || 0) / 0.07, 0, 1), fk > 0.38 ? 1 : fk / 0.38);
      var fsc = REDUCED ? 1 : 0.9 + 0.1 * clamp((o.t || 0) / 0.12, 0, 1);
      c.save();
      c.translate(o.x, o.y);
      c.scale(fsc, fsc);
      c.globalAlpha = fa * 0.74;
      c.fillStyle = 'rgba(5,15,27,1)';
      rr(c, -o.w / 2 - 9, -o.h / 2, o.w + 18, o.h, o.h / 2);
      c.fill();
      c.globalAlpha = fa * 0.55;
      c.lineWidth = 1.2;
      c.strokeStyle = o.col;
      c.stroke();
      c.globalAlpha = fa;
      c.font = '900 ' + o.size + 'px ' + FONT;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 3;
      c.strokeStyle = 'rgba(4,12,26,.85)';
      c.strokeText(o.text, 0, 0.5);
      c.fillStyle = o.col;
      c.fillText(o.text, 0, 0.5);
      c.restore();
    }
    c.globalAlpha = 1;
  }

  function drawOverlay(c) {
    /* 단계 표시 · 콤보 · 팝업 */
    var i, o;
    drawChain(c);
    /* [R5] 첫 플레이 코칭 알약(아래쪽)이 보이면 아래 레인 배너의 바닥 한계를 그 위로 잡는다 —
       1280×720(H=510)처럼 낮은 가로 캔버스에서 '칼날 각성' 배너의 보조 문구가 코칭 알약 밑에 겹혔다 */
    /* [R6] 짧은 가로 캔버스(높이 <460: 1024×600 H=370·740×420 H=253·844×390 H=223) —
       배너 글자를 폭만이 아니라 높이에도 맞춰 줄이고, 첫 플레이 코칭 알약은
       사슬 패널·배너가 설 자리를 내어 주게 바닥 가까이 내린다(높이 <340). */
    var compactC = H > 0 && H < 460;
    var coach = coachLines();
    var coachChh = clamp(W * 0.042, 18, 26);
    var coachCy = (compactC && H < 340) ? (H * 0.65) : H * 0.62;
    var coachTopY = coach ? (coachCy - coachChh * 0.95) : H + 10;
    /* 배너 그리기 — 레인 고정(피버 위 · 주 배너 중앙 · 칼날/다중 아래)이라
       새 배너가 떠도 기존 배너가 자리·크기를 바꾸지 않는다. 예전 순위 정렬은
       배너가 추가·만료될 때마다 나머지를 순간이동시켜 뭉개져 보였다.
       1차 패스에서 각 배너의 실제 상자 크기를 재고(제목·보조 문구를 각자
       글자 크기로 측정·축소), 2차 패스에서 레인 간격을 실제 높이로 잡는다. */
    var fs2 = clamp(W * 0.052, 20, 40);
    var subFs = clamp(W * 0.026, 12, 18);
    var subStep = clamp(W * 0.05, 26, 42);
    if (compactC) {
      fs2 = Math.min(fs2, Math.max(15, H * 0.075));
      subFs = Math.min(subFs, Math.max(9.5, H * 0.04));
      subStep = Math.min(subStep, Math.max(20, H * 0.10));
    }
    /* [R9] 초저높이(568×320) 보스 배너 — 캔버스 아래에 붙이고 제목·보조 줄 간격을 줄여
       그 위에 hit 라벨·'방패가 흔들린다!' 띠를 확보한다(floatBossLow와 같은 값 — 단일 출처)
       [R10] 높이 200~340(667×375·844×390·915×412·740×420)도 같은 압축 배너를 캔버스 아래에
       붙인다 — 사슬 패널을 접고 그 자리를 배너·플로트 띠가 나눠 쓴다 */
    if (compactC && S.boss && H < 340) {
      fs2 = Math.min(fs2, BOSS_LOW_BANNER_FS);
      subStep = Math.min(subStep, BOSS_LOW_BANNER_SUBSTEP);
    }
    var bfsMin = compactC ? 12 : 15, sfsMin = compactC ? 8 : 10;
    var baseY;
    var mets = [], mainH = fs2 * 1.44 + subStep, mi, mo;
    for (mi = 0; mi < S.pops.length; mi++) {
      mo = S.pops[mi];
      var lane = mo.lane === undefined ? (mo.prio >= 2 ? 0 : 1) : mo.lane;
      var title = mo.title + (mo.count > 1 ? ' ×' + mo.count : '');
      var slotSc = lane === 0 ? 1 : 0.76;
      /* 폭 캐시 — 제목은 fs2, 보조 문구는 subFs 기준으로 각각 잰다.
         예전에는 보조 문구 폭을 제목 글자 크기 ×0.62로 어림해, 긴 보스
         소개 문구가 알약 밖·캔버스 밖으로 넘쳤다. */
      var twKey = title + '|' + (mo.sub || '') + '|' + fs2 + '|' + subFs + '|' + Math.round(W) + '|' + slotSc + '|' +
        (document.fonts ? document.fonts.status : '');
      if (mo._twKey !== twKey) {
        mo._twKey = twKey;
        c.font = '900 ' + fs2 + 'px ' + FONT;
        mo._titleW = c.measureText(title).width;
        c.font = '800 ' + subFs + 'px ' + FONT;
        /* [R9] 좁은 캔버스에서 긴 보조 문구(보스 소개 등)가 글자 축소 하한(10px)에도
           한 줄에 안 들어가 좌우로 잘렸다(390×844 실측). 공백 단위로 줄을 접어
           보조 문구를 2~3줄로 쌓는다 — 들어가는 문구는 예전처럼 한 줄이다. */
        mo._subLines = [];
        if (mo.sub) {
          var maxSubW = Math.max(80, (W - 52) / slotSc);
          /* 한 줄을 축소 하한(10px)까지 줄여도 안 들어갈 때만 접는다 —
             들어가는 화면(데스크톱 등)은 예전처럼 한 줄 + 약간 축소 그대로 */
          if (compactC && S.boss && H < 200) {
            /* [R9] 초저높이 보스 배너는 두 줄로 접으면 배너가 위로 자라 플로트 띠를 덮는다 —
               한 줄 유지(아래에서 말줄임) */
            mo._subLines = [String(mo.sub)];
          } else if (c.measureText(String(mo.sub)).width * (10 / subFs) > maxSubW) {
            var swords = String(mo.sub).split(' ');
            var sline = '', sout = [];
            for (var wi = 0; wi < swords.length; wi++) {
              var scnd = sline ? sline + ' ' + swords[wi] : swords[wi];
              if (sline && c.measureText(scnd).width > maxSubW) { sout.push(sline); sline = swords[wi]; }
              else sline = scnd;
            }
            if (sline) sout.push(sline);
            /* 줄 끝에 홀로 남은 '·'는 다음 줄 앞으로 옮겨 '· 항목'으로 읽히게 */
            for (var sj = 0; sj < sout.length - 1; sj++) {
              if (/(^|\s)·$/.test(sout[sj])) {
                sout[sj] = sout[sj].replace(/\s*·$/, '');
                sout[sj + 1] = '· ' + sout[sj + 1];
              }
            }
            /* [R10] 높이 200~340 보스 배너는 두 줄이 상한(그 위 플로트 띠 자리) — 셋째 줄부터는
               둘째 줄 끝에 말줄임으로 접어 넣는다(한 줄당 폭은 maxSubW 그대로) */
            if (compactC && S.boss && H < 340 && sout.length > 2) {
              var srest = sout.slice(1).join(' ');
              while (srest.length > 4 && c.measureText(srest + '…').width > maxSubW) srest = srest.slice(0, -1);
              sout = [sout[0], srest + '…'];
            }
            mo._subLines = sout.length ? sout : [''];
          } else {
            mo._subLines = [String(mo.sub)];
          }
        }
        mo._subW = 0;
        for (var sli = 0; sli < mo._subLines.length; sli++) {
          mo._subW = Math.max(mo._subW, c.measureText(mo._subLines[sli]).width);
        }
      }
      /* 제목·보조 문구를 따로 줄여 둘 다 캔버스 안에 들어오게 한다 */
      var bfs = fs2;
      while (bfs > bfsMin && mo._titleW * (bfs / fs2) * slotSc > W - 52) bfs -= 1;
      var sfs = subFs;
      while (sfs > sfsMin && mo._subW * (sfs / subFs) * slotSc > W - 52) sfs -= 0.5;
      if (compactC && S.boss && H < 200 && mo._subLines.length === 1 && mo._subW * (sfs / subFs) > W - 52) {
        /* [R9] 한 줄로 줄여도 넘치면 말줄임 — 배너 높이를 고정해 플로트 띠와 겹치지 않게.
           다음 프레임의 sfs 축소 루프가 같은 값을 고르도록 기준 크기(subFs)로 환산해 저장한다 */
        c.font = '800 ' + sfs + 'px ' + FONT;
        var subTxt = mo._subLines[0];
        while (subTxt.length > 4 && c.measureText(subTxt + '…').width > W - 52) subTxt = subTxt.slice(0, -1);
        mo._subLines[0] = subTxt + '…';
        mo._subW = c.measureText(mo._subLines[0]).width * (subFs / sfs);
      }
      var boxW = Math.max(mo._titleW * (bfs / fs2), mo._subW * (sfs / subFs)) + 36;
      /* 상자는 제목 중심 기준 위/아래 실제 extent — 보조 문구가 있으면
         아래로 길어지므로 레인 간격 계산에 그대로 반영한다 */
      var subLines = mo._subLines || [];
      var subLineH = subStep * 0.74;
      var subExtra = subLines.length > 1 ? (subLines.length - 1) * subLineH : 0;
      var boxTop = -bfs * 0.72 - (subLines.length ? subStep * 0.5 : 0);
      var boxBot = bfs * 0.72 + (subLines.length ? subStep * 0.5 + subExtra : 0);
      var met = {
        o: mo, lane: lane, title: title, bfs: bfs, sfs: sfs, slotSc: slotSc,
        boxW: boxW, boxTop: boxTop, boxBot: boxBot, subLines: subLines, subLineH: subLineH,
        boxH: (boxBot - boxTop) * slotSc
      };
      mets.push(met);
      if (lane === 0) mainH = met.boxH;
    }
    /* 안전 영역 — 위 레인은 사슬 패널(일반 구간 상단) 아래, 아래 레인은
       보스 구간 사슬 패널(최하단) 위를 침범하지 않게 축소·클램프한다 */
    var topLimit = (!S.boss && S.chainFx)
      ? 16 + feedShift() + chainPillH(S.chainFx) : 10;   /* [R4-A] 패널 높이 단일 출처 */
    /* [R7] 높이 <200(568×320) 보스 구간은 사슬 패널을 접으므로(drawChain) 바닥 한계도 그만큼 올린다 —
       예전에는 보이지도 않는 패널 자리를 비워 두느라 배너가 보스 바 라벨 위로 밀려 올라갔다
       [R9] 그 사슬 자리까지 써서 배너를 캔버스 아래에 붙인다(H−1) — 그 위에 플로트 띠 */
    var botLimit = S.boss ? ((compactC && H < 340) ? H - 1 : H - chainPillH(S.chainFx || true) - 18) : Math.min(H - 10, coachTopY);
    /* [R10] 높이 200~340 보스 배너는 두 줄이면 아래쪽(boxBot)이 위쪽보다 길어(H-1-mainH/2로 두면
       캔버스 아래로 4px 넘침) 실제 아랫면 boxBot 기준으로 바닥에 붙인다. 한 줄이면 boxBot=mainH/2 */
    var lowBoxBot = mainH / 2;
    for (mi = 0; mi < mets.length; mi++) { if (mets[mi].lane === 0) { lowBoxBot = mets[mi].boxBot; break; } }
    /* [R6] 주 배너 자리 — 짧은 가로 캔버스에서는 고정 비율(0.36H)이 사슬 패널 안으로
       들어가버려(740×420 H=253: 패널 10~80, 주 배너 64~118) 패널 바로 아래에서 시작한다 */
    if (S.boss) baseY = (compactC && H < 340) ? (H - 1 - lowBoxBot) : H * 0.70;
    else if (compactC && S.chainFx) baseY = topLimit + mainH / 2 + 2;
    else baseY = H * 0.36;
    for (mi = 0; mi < mets.length; mi++) {
      var mt = mets[mi];
      o = mt.o;
      /* 등장/퇴장은 비율이 아닌 고정 시간 — 긴 배너의 페이드가 늘어지지 않는다 */
      var a = Math.min(o.t / 0.07, (o.life - o.t) / 0.22, 1);
      if (a <= 0) continue;
      var inK = clamp(o.t / 0.14, 0, 1);
      var scIn = REDUCED ? 1 : 0.92 + 0.08 * (1 - (1 - inK) * (1 - inK));
      var sc = scIn * mt.slotSc;
      var cy = baseY;
      /* [R9] 보스 주 배너가 여러 줄이 되면 사슬 패널(botLimit) 위를 넘칠 수 있어
         패널을 침범하지 않게 위로 당긴다 */
      if (mt.lane === 0 && S.boss) {
        var halfM0 = (mt.boxH) / 2;
        if (cy + halfM0 > botLimit) cy = Math.max(topLimit + halfM0, botLimit - halfM0);
      }
      if (mt.lane === 0 && !S.boss && compactC) {
        var bandH = botLimit - topLimit;
        if (mt.boxH > bandH && bandH > 30) sc *= Math.max(0.55, bandH / mt.boxH);
        var halfM1 = mt.boxH * (sc / mt.slotSc) / 2;
        cy = clamp(cy, topLimit + halfM1, Math.max(topLimit + halfM1, botLimit - halfM1));
      }
      if (mt.lane !== 0) {
        var gap = (mainH + mt.boxH) / 2 + 12;
        cy = baseY + mt.lane * gap;
        /* 보스 구간 아래 레인은 사슬 패널(최하단)과 주 배너 사이 공간이
           모자라면(가로형 짧은 캔버스) 피버 레인 위로 쌓는다. 피버 유무와
           무관하게 그 자리를 예약해 배너가 도중에 이동하지 않게 한다. */
        var roomBelow = botLimit - (baseY + mainH / 2 + 12);
        if (mt.lane > 0 && S.boss && roomBelow < mt.boxH * 0.7) {
          var feverH = (fs2 * 1.44 + subStep) * 0.76;
          cy = baseY - mainH / 2 - 12 - feverH - 12 - mt.boxH / 2;
        }
        /* 안전 영역에 안 들어가면 먼저 줄이고, 그래도 안 되면 경계에 붙인다
           (주 배너와 살짝 겹치는 쪽이 학습 패널을 가리는 것보다 낫다) */
        var room = mt.lane < 0 ? (baseY - mainH / 2 - 12) - topLimit
                               : botLimit - (baseY + mainH / 2 + 12);
        /* [R6] 아주 짧은 가로 캔버스(높이 <340)에서 보조 레인 배너가 설 자리가 없으면
           주 배너·사슬 패널 위로 겹쳐 그리지 않고 건너뛴다 — 칼날 각성·피버는 HUD·콤보
           글자로, 다중 베기는 'N중!' 플로트로 이미 보인다 */
        if (H < 340 && room < mt.boxH * 0.55) continue;
        if (mt.boxH > room && room > 18) sc *= Math.max(0.42, room / mt.boxH);
        var halfH = mt.boxH * (sc / mt.slotSc) / 2;
        cy = clamp(cy, topLimit + halfH, Math.max(topLimit + halfH, botLimit - halfH));
      }
      c.save();
      c.globalAlpha = clamp(a, 0, 1) * (mt.lane === 0 ? 1 : 0.94);
      c.translate(W / 2, cy);
      c.scale(sc, sc);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      var titleY = o.sub ? -subStep * 0.5 : 0;
      c.fillStyle = 'rgba(6,16,30,.55)';
      rr(c, -mt.boxW / 2, mt.boxTop, mt.boxW, mt.boxBot - mt.boxTop, 14);
      c.fill();
      c.font = '900 ' + mt.bfs + 'px ' + FONT;
      c.lineWidth = 6; c.strokeStyle = 'rgba(4,12,26,.7)';
      c.strokeText(mt.title, 0, titleY);
      c.shadowColor = 'rgba(120,220,255,.8)';
      c.shadowBlur = (mt.lane === 0 ? 26 : 14) * shadowK;
      c.fillStyle = o.col;
      c.fillText(mt.title, 0, titleY);
      c.shadowBlur = 0;
      if (o.sub) {
        c.font = '800 ' + mt.sfs + 'px ' + FONT;
        c.lineWidth = 4;
        c.fillStyle = 'rgba(230,248,255,.95)';
        var sy0 = subStep * 0.5 + mt.bfs * 0.22;
        for (var slk = 0; slk < mt.subLines.length; slk++) {
          var syl = sy0 + slk * mt.subLineH;
          c.strokeText(mt.subLines[slk], 0, syl);
          c.fillText(mt.subLines[slk], 0, syl);
        }
      }
      c.restore();
    }
    /* 콤보 — [R7] 짧은 가로 캔버스 보스 구간(높이 <340)에서는 요청 칩·보스 바와
       겹쳐 캔버스 콤보 글자를 접는다(HUD 콤보 칩이 배율·피버를 계속 보여 준다).
       그 밖의 보스 구간에서도 요청 칩과 겹치면(보스 흔들림 폭까지 넓혀 판정)
       캔버스 콤보를 건너뛰고, 일반 구간에서는 예전처럼 그린다. */
    var compactBoss = compactC && H < 340 && S.phase === 'boss' && !!S.boss;
    if (S.combo >= 3 && !compactBoss) {
      c.save();
      /* [C] 벤 직후 펀치(comboPulse) + 피버 호흡 + 만료 임박 시 깜빡임 */
      var punch = (S.comboPulse || 0) * (REDUCED ? 0.06 : 0.22);   /* [R3-D] 펀치·호흡 완화 — 숫자 자체가 흔들리지 않게 */
      var pulse = 1 + punch + (S.fever && !REDUCED ? 0.035 * Math.sin(S.elapsed * 9) : 0);
      var urgent = S.comboT > 0 && S.comboT < 0.6;
      c.globalAlpha = urgent ? 0.55 + 0.45 * Math.abs(Math.sin(S.elapsed * 16)) : 1;
      var comboFs = clamp(W * 0.05, 20, 34);
      /* [R6] 짧은 가로 캔버스 — 콤보 글자가 폭(440~620px)만 보고 31px까지 커져
         오른쪽 콤보가 가운데 주 배너를 덮었다(1024×600·740×420 실측) */
      if (compactC) comboFs = Math.min(comboFs, Math.max(13, H * 0.045));
      var comboY = H * 0.17;
      var chainBot = chainBottomY();
      if (chainBot) comboY = Math.min(Math.max(comboY, chainBot + comboFs * 0.95), H * 0.46);
      if (compactC && S.phase === 'boss' && S.boss) {
        /* [R7] 보스 바 라벨·타이머(y≈33) 바로 밑으로 내려 겹침을 없앤다 */
        var barBot = 12 + feedShift() + 9 + 12 + clamp(W * 0.026, 11, 15) * 0.6 + 2;
        comboY = Math.max(comboY, barBot + comboFs * 0.72 + 2);
      }
      c.translate(W - 20, comboY);
      c.scale(pulse, pulse);
      c.textAlign = 'right'; c.textBaseline = 'middle';
      c.font = '900 ' + comboFs + 'px ' + MONO;
      var comboTxt = S.combo + ' COMBO' + (S.fever ? ' FEVER' : '');
      /* [D5] 콤보 폭 캐시 — 매 프레임 measureText 방지 ([C5] 알약 배경도 이 폭을 쓴다) */
      var comboKey = comboTxt + '|' + comboFs + '|' + (document.fonts ? document.fonts.status : '');
      if (drawOverlay._comboKey !== comboKey) {
        drawOverlay._comboKey = comboKey;
        drawOverlay._comboTw = c.measureText(comboTxt).width;
      }
      var comboTw = drawOverlay._comboTw;
      /* [R7] 보스 요청 칩과 겹치면 이 프레임은 콤보 글자를 그리지 않는다(HUD 칩이 대신) */
      var comboSkip = false;
      if (S.boss && S.boss._chipBox) {
        var cbox = S.boss._chipBox;
        var bsway = W * Math.min(0.27, 0.19 + S.boss.idx * 0.035);
        var cbl = W - 20 - comboTw - 12, cbr = W - 10;
        var cbt = comboY - comboFs * 0.72, cbb = comboY + comboFs * 0.9;
        comboSkip = cbr > cbox.l - bsway - 4 && cbl < cbox.r + bsway + 4 &&
                    cbb > cbox.t - 4 && cbt < cbox.b + 4;
      }
      if (!comboSkip) {
      /* [C5] 밝은 수정·사슬 패널 위에서도 읽히게 어두운 알약을 깐다 */
      c.fillStyle = 'rgba(6,16,30,.62)';
      rr(c, -comboTw - 12, -comboFs * 0.72, comboTw + 22, comboFs * 1.62, 12);
      c.fill();
      c.fillStyle = S.fever >= 2 ? 'rgba(255,170,80,.98)' : 'rgba(255,220,140,.95)';
      c.shadowColor = 'rgba(255,190,80,.9)'; c.shadowBlur = (10 + 10 * (S.comboPulse || 0)) * shadowK;
      c.lineWidth = 4; c.strokeStyle = 'rgba(4,12,26,.75)';
      c.strokeText(comboTxt, 0, 0);
      c.fillText(comboTxt, 0, 0);
      /* [C] 남은 콤보 시간 바 — 글자 폭만큼 오른쪽 정렬로 줄어든다 */
      c.shadowBlur = 0;
      var comboK = clamp(S.comboT / (S.comboMax || 2.6), 0, 1);
      c.fillStyle = 'rgba(255,220,140,.28)';
      c.fillRect(-comboTw, comboFs * 0.62, comboTw, 3);
      c.fillStyle = urgent ? 'rgba(255,120,120,.95)' : 'rgba(255,214,110,.95)';
      c.fillRect(-comboTw, comboFs * 0.62, comboTw * comboK, 3);
      }
      c.restore();
    }
    /* [B4] 첫 플레이 코칭 — 단계별 두 줄을 알약 배경 위에. 좁은 화면에서는 글자를 줄여 맞춘다 */
    if (coach) {
      c.save();
      c.textAlign = 'center'; c.textBaseline = 'middle';
      /* [D5] 코칭 문구·폭이 같으면 글자 크기를 매 프레임 다시 재지 않는다 */
      var coachKey = coach[0] + '|' + coach[1] + '|' + W + '|' + (document.fonts ? document.fonts.status : '');
      if (drawOverlay._coachKey !== coachKey) {
        drawOverlay._coachKey = coachKey;
        var cfs0 = clamp(W * 0.032, 13, 19);
        c.font = '800 ' + cfs0 + 'px ' + FONT;
        while (cfs0 > 11 && c.measureText(coach[0]).width > W - 44) {
          cfs0 -= 1; c.font = '800 ' + cfs0 + 'px ' + FONT;
        }
        drawOverlay._coachFs = cfs0;
        drawOverlay._coachW = Math.min(W - 16, Math.max(c.measureText(coach[0]).width, c.measureText(coach[1]).width * 0.92) + 34);
      }
      var cfs = drawOverlay._coachFs;
      c.font = '800 ' + cfs + 'px ' + FONT;
      var cw = drawOverlay._coachW;
      var cy = coachCy, chh = coachChh;
      c.globalAlpha = 0.88;
      c.fillStyle = 'rgba(7,24,44,.72)';
      rr(c, W / 2 - cw / 2, cy - chh * 0.95, cw, chh * 2.15, 14); c.fill();
      c.strokeStyle = 'rgba(255,197,61,.45)'; c.lineWidth = 1.2; c.stroke();
      c.globalAlpha = 0.92 + 0.08 * Math.sin(S.elapsed * 2.6);
      c.fillStyle = '#e8f8ff';
      c.fillText(coach[0], W / 2, cy);
      c.font = '800 ' + clamp(W * 0.024, 11, 14) + 'px ' + FONT;
      c.fillStyle = 'rgba(255,233,184,.95)';
      c.fillText(coach[1], W / 2, cy + chh);
      c.restore();
    }
    /* [R4-C] 방패 파괴(break) 중에도 바를 유지 — 예전엔 0.9초간 사라졌다가 가득 차서 나타나 층 전환이 끊겼다 */
    if (S.phase === 'boss' && S.boss && (S.boss.state === 'live' || S.boss.state === 'break')) drawBossBar(c);
  }

  function drawBoss(c, t) {
    var b = S && S.boss;
    if (!b) return;
    var r = b.r, x = b.x, y = b.y;
    var enter = clamp(fin(b.entering, 0), 0, 1);
    var gold = !b.cur || b.cur.kind === 'factor';
    var mainRgb = gold ? '255,200,96' : (b.cur.kind === 'gcd' ? '96,208,255' : '178,150,255');
    var heat = clamp(fin(b.heat, 0), 0, 1);
    var downK = b.state === 'down' ? clamp(fin(b.downT, 0) / 1.25, 0, 1) : 0;
    var breakK = b.state === 'break' ? clamp(fin(b.t, 0) / 0.9, 0, 1) : 0;
    /* 등장 경고 밴드 — 화면을 가로지르는 사선 줄무늬가 옅어지며 사라진다 */
    if (enter > 0.02 && b.idx === 0 && !REDUCED) {
      c.save();
      c.globalAlpha = 0.16 * enter;
      c.fillStyle = '#ff9a50';
      var bw = 26, off = (t * 90) % (bw * 2);
      for (var bx = -H; bx < W + H; bx += bw * 2) {
        c.beginPath();
        c.moveTo(bx + off, y - r * 1.9); c.lineTo(bx + off + bw, y - r * 1.9);
        c.lineTo(bx + off + bw - H * 0.12, y + r * 1.9); c.lineTo(bx + off - H * 0.12, y + r * 1.9);
        c.closePath(); c.fill();
      }
      c.restore();
    }
    /* [C2] 최종 층 결전 비네트 — 화면 가장자리가 붉게 맥동한다 (판정 무관) */
    if (b.final && b.state === 'live' && !REDUCED) {
      c.save();
      var vp = clamp(0.16 + 0.09 * Math.sin(t * 4.2) + heat * 0.1, 0, 1);
      var vk = 'bossfinal|' + W + 'x' + H;
      var vg2 = gradCache[vk];
      if (!vg2) {
        if (gradCacheN > 96) { gradCache = {}; gradCacheN = 0; }
        vg2 = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.34, W / 2, H / 2, Math.max(W, H) * 0.72);
        vg2.addColorStop(0, 'rgba(120,20,10,0)');
        vg2.addColorStop(1, 'rgba(140,26,12,1)');
        gradCache[vk] = vg2; gradCacheN++;
      }
      c.globalAlpha = vp;
      c.fillStyle = vg2; c.fillRect(0, 0, W, H);
      c.restore();
    }
    c.save();
    c.globalAlpha = (1 - enter * 0.85) * (1 - downK * 0.85) * (1 - breakK * 0.35);
    var rec = fin(b.recoil, 0);
    c.translate(x + Math.cos(fin(b.recoilAng, 0)) * rec * 9, y - enter * 40 + Math.sin(fin(b.recoilAng, 0)) * rec * 9);
    var bossScale = (1 + enter * 0.3) * (1 - downK * 0.35) * (1 - breakK * 0.18);
    c.scale(bossScale, bossScale);
    if (downK > 0) c.rotate(downK * 0.22);
    /* 등장 수렴 링 — 바깥에서 코어로 조여든다 */
    if (enter > 0.02) {
      c.save();
      c.globalAlpha = enter * 0.8;
      c.strokeStyle = 'rgba(255,170,90,1)';
      c.lineWidth = 3;
      c.beginPath(); c.arc(0, 0, r * (1.55 + enter * 1.9), 0, 6.2832); c.stroke();
      c.globalAlpha = enter * 0.45;
      c.beginPath(); c.arc(0, 0, r * (1.55 + enter * 2.7), 0, 6.2832); c.stroke();
      c.restore();
    }

    /* 후광 */
    var agk = 'bossag|' + mainRgb + '|' + Math.round(r);
    var ag = gradCache[agk];
    if (!ag) {
      if (gradCacheN > 96) { gradCache = {}; gradCacheN = 0; }
      ag = c.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.3);
      ag.addColorStop(0, 'rgba(' + mainRgb + ',.30)');
      ag.addColorStop(1, 'rgba(' + mainRgb + ',0)');
      gradCache[agk] = ag; gradCacheN++;
    }
    c.fillStyle = ag;
    c.beginPath(); c.arc(0, 0, r * 2.3, 0, 6.2832); c.fill();

    /* 실드 링 — [R4-C] 전체 칸(needTotal)을 고정해 두고 베어 낸 칸은 고스트로 남긴다.
       예전엔 남은 칸만 그려 링이 재배열돼 '얼마나 깎았는지'가 안 읽혔다. 이제 밝은 칸=남은
       소인수, 옅은 칸=이미 벤 소인수라 층 진행률이 링 자체로 보인다 */
    var need = needCount(b.need || {});
    var segs = Math.max(1, need, fin(b.needTotal, 0));
    c.save();
    c.rotate(t * (0.45 + heat * 1.5 + fin(b.rage, 0) * 0.8));
    var hot = b.shieldFlash > 0 || heat > 0.55 || fin(b.rage, 0) > 0.5;
    for (var i = 0; i < segs; i++) {
      var a0 = (i / segs) * 6.2832, a1 = a0 + 6.2832 / segs * 0.64;
      c.beginPath();
      c.arc(0, 0, r * 1.52, a0, a1);
      if (i < need) {
        c.strokeStyle = hot ? 'rgba(255,120,110,.95)' : 'rgba(' + mainRgb + ',.85)';
        c.lineWidth = 7 + heat * 2.5;
        c.shadowColor = hot ? 'rgba(255,90,90,.95)' : 'rgba(' + mainRgb + ',.9)';
        c.shadowBlur = 16 * shadowK;
      } else {
        c.strokeStyle = 'rgba(' + mainRgb + ',.16)';
        c.lineWidth = 3;
        c.shadowBlur = 0;
      }
      c.stroke();
    }
    c.restore();
    c.shadowBlur = 0;
    /* [C2] 최종 층 이중 링 — 안쪽 링이 반대 방향으로 돌아 결전감을 준다 */
    if (b.final && b.state === 'live') {
      c.save();
      c.rotate(-t * (0.9 + heat * 1.4));
      c.strokeStyle = 'rgba(255,120,90,.8)';
      c.lineWidth = 3.5;
      c.setLineDash([r * 0.34, r * 0.2]);
      c.beginPath(); c.arc(0, 0, r * 1.34, 0, 6.2832); c.stroke();
      c.setLineDash([]);
      c.restore();
    }
    c.strokeStyle = 'rgba(' + mainRgb + ',.32)';
    c.lineWidth = 2;
    c.beginPath(); c.arc(0, 0, r * 1.22, 0, 6.2832); c.stroke();
    /* [A3] 보스 관계 층 구분 — ∩는 안쪽으로 파고드는 삼각 표시(겹침만 남김),
       ∪는 바깥으로 뻗는 삼각 표시 + 점선 링(전부 모음). 색·이름표와 삼중으로 구분한다. */
    if (b.cur && b.cur.kind !== 'factor' && b.state === 'live') {
      var isGcd = b.cur.kind === 'gcd';
      c.save();
      if (!isGcd) {
        c.rotate(-t * 0.4);
        c.setLineDash([r * 0.22, r * 0.14]);
        c.lineWidth = 2.4;
        c.strokeStyle = 'rgba(' + mainRgb + ',.65)';
        c.beginPath(); c.arc(0, 0, r * 1.66, 0, 6.2832); c.stroke();
        c.setLineDash([]);
        c.rotate(t * 0.4);
      }
      c.fillStyle = 'rgba(' + mainRgb + ',.95)';
      for (var mi = 0; mi < 4; mi++) {
        var ma = mi * 1.5708 + (isGcd ? 0.7854 : 0) + Math.sin(t * 2) * 0.05;
        var mr = r * (isGcd ? 1.38 : 1.62);
        var mx = Math.cos(ma) * mr, my = Math.sin(ma) * mr;
        var dir = isGcd ? -1 : 1; /* ∩는 코어 쪽, ∪는 바깥쪽을 가리킨다 */
        var tx2 = Math.cos(ma) * dir, ty2 = Math.sin(ma) * dir;
        var px2 = -Math.sin(ma), py2 = Math.cos(ma), ms = r * 0.11;
        c.beginPath();
        c.moveTo(mx + tx2 * ms, my + ty2 * ms);
        c.lineTo(mx - tx2 * ms * 0.7 + px2 * ms * 0.75, my - ty2 * ms * 0.7 + py2 * ms * 0.75);
        c.lineTo(mx - tx2 * ms * 0.7 - px2 * ms * 0.75, my - ty2 * ms * 0.7 - py2 * ms * 0.75);
        c.closePath(); c.fill();
      }
      c.restore();
    }

    /* 바위 몸통 — 뒤에 깔리는 어두운 덩어리 */
    c.save();
    c.fillStyle = 'rgba(10,22,40,.55)';
    c.beginPath();
    c.ellipse(0, r * 0.55, r * 1.32, r * 0.95, 0, 0, 6.2832);
    c.fill();
    c.fillStyle = 'rgba(18,34,58,.85)';
    c.beginPath();
    c.moveTo(-r * 1.15, r * 1.1);
    c.lineTo(-r * 1.32, r * 0.2);
    c.lineTo(-r * 0.72, -r * 0.28);
    c.lineTo(r * 0.82, -r * 0.24);
    c.lineTo(r * 1.3, r * 0.3);
    c.lineTo(r * 1.08, r * 1.12);
    c.closePath();
    c.fill();
    c.restore();
    /* 코어 */
    var col = gold ? { top: '#ffd98a', bot: '#5a3205', rim: '255,214,130', glow: '255,168,60' }
      : (b.cur && b.cur.kind === 'gcd'
        ? { top: '#9fe0ff', bot: '#0b3352', rim: '150,232,255', glow: '80,200,255' }
        : { top: '#cdbcff', bot: '#241550', rim: '200,178,255', glow: '170,140,255' });
    c.save();
    c.rotate(Math.sin(t * 0.7) * 0.08);
    drawCrystalShape(c, r, col, b.flash, 1);
    if (heat > 0.05) {
      /* 과열 — 코어가 주황빛으로 달아오른다 */
      c.save();
      crystalPath(c, r * 0.98);
      c.clip();
      c.globalAlpha = heat * (0.22 + 0.1 * Math.sin(t * 9));
      c.fillStyle = 'rgb(255,110,40)';
      c.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
      c.restore();
    }
    if (b.weak && b.state === 'live') {
      c.save();
      c.strokeStyle = 'rgba(255,170,100,' + (0.55 + 0.4 * Math.sin(t * 10)).toFixed(3) + ')';
      c.lineWidth = 3;
      c.beginPath(); c.arc(0, 0, r * (1.14 + 0.05 * Math.sin(t * 10)), 0, 6.2832); c.stroke();
      c.restore();
    }
    if (b.crack > 0.05) {
      c.save();
      crystalPath(c, r * 0.98);
      c.clip();
      c.strokeStyle = 'rgba(10,20,40,' + (0.3 + b.crack * 0.5) + ')';
      c.lineWidth = 2.6;
      var cr = [[0, -r, 0.22, -r * 0.18], [0.22, -r * 0.18, -0.3, r * 0.3], [-0.3, r * 0.3, 0.14, r]];
      cr.forEach(function (seg, i2) {
        if (i2 / cr.length > b.crack) return;
        c.beginPath(); c.moveTo(seg[0] * r, seg[1]); c.lineTo(seg[2] * r, seg[3]); c.stroke();
      });
      c.restore();
    }
    c.restore();

    /* 코어 숫자 */
    var numTxt = b.remaining > 1 ? disp(b.remaining) : '1';
    c.save();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 ' + (r * 0.9).toFixed(1) + 'px ' + FONT;
    /* [R4-C] 약점 노출 시 코어 숫자 자체가 맥동 글로우 — 링만으로는 시선이 숫자로 안 갔다 */
    if (b.weak && b.state === 'live' && !REDUCED) {
      c.shadowColor = 'rgba(255,150,80,.95)';
      c.shadowBlur = (14 + 10 * Math.sin(t * 10)) * shadowK;
    }
    c.lineWidth = Math.max(2.5, r * 0.055);
    c.strokeStyle = gold ? 'rgba(255,250,232,.85)' : 'rgba(6,20,38,.9)';
    c.strokeText(numTxt, 0, 0);
    c.fillStyle = gold ? '#2a1600' : '#f4fbff';
    c.fillText(numTxt, 0, r * 0.02);
    c.restore();

    /* 위쪽 요청 칩 — [A3] 관계 층은 기호·이름·두 수·규칙을 한 줄로 */
    if (b.cur) {
      var txt = b.cur.kind === 'factor'
        ? '1로 만들기 · ' + b.cur.target
        : relLabel(b.cur.kind, b.cur.a, b.cur.b) + ' — ' + relMeta(b.cur.kind).rule;
      c.save();
      var tagFs2 = clamp(r * 0.24, 11, 16);
      c.font = '900 ' + tagFs2 + 'px ' + FONT;
      while (tagFs2 > 10 && c.measureText(txt).width > W * 0.88) {
        tagFs2 -= 0.5; c.font = '900 ' + tagFs2 + 'px ' + FONT;
      }
      var tw = c.measureText(txt).width;
      /* [R12] 보스가 좌우 끝으로 흔들릴 때 요청 칩이 캔버스 밖에서 오려 보이던 것 —
         칩 중심을 화면 안으로 민다(보스 좌표계는 bossScale만큼 확대돼 있어 나눠 보정) */
      var chipHalfS = (tw / 2 + 10) * bossScale;
      var chipLx = edgeLabelDx(x + Math.cos(fin(b.recoilAng, 0)) * rec * 9, chipHalfS) / bossScale;
      c.fillStyle = 'rgba(6,16,30,.68)';
      rr(c, chipLx - tw / 2 - 10, -r * 1.82, tw + 20, tagFs2 * 1.9, 999);
      c.fill();
      if (b.cur.kind !== 'factor') {
        c.lineWidth = 1.8; c.strokeStyle = 'rgba(' + mainRgb + ',.95)'; c.stroke();
      }
      c.fillStyle = b.cur.kind === 'factor' ? 'rgba(255,244,214,.98)' : relMeta(b.cur.kind).col;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(txt, chipLx, -r * 1.82 + tagFs2 * 0.95);
      /* [R7] 콤보 글자가 이 칩과 겹치는지 판정하도록 캔버스 좌표를 남긴다(drawOverlay) */
      var chipTx = x + Math.cos(fin(b.recoilAng, 0)) * rec * 9;
      var chipTy = y - enter * 40 + Math.sin(fin(b.recoilAng, 0)) * rec * 9;
      b._chipBox = {
        l: chipTx + (chipLx - tw / 2 - 10) * bossScale, r: chipTx + (chipLx + tw / 2 + 10) * bossScale,
        t: chipTy - r * 1.82 * bossScale, b: chipTy + (-r * 1.82 + tagFs2 * 1.9) * bossScale
      };
      c.restore();
    } else {
      b._chipBox = null;
    }
    /* 아래 — 남은 소인수 점 (개수만, 색 힌트는 ①에서만) */
    var needKey = b.remaining + '/' + needCount(b.need || {});
    if (b._needKey !== needKey) { b._needKey = needKey; b._needList = D.needList(b.need || {}); }
    var list = b._needList || [];
    if (list.length) {
      var pr = Math.max(3, r * 0.07), gap = pr * 2.6;
      var sx = -((list.length - 1) * gap) / 2;
      var hint = pipHint();
      for (var k = 0; k < list.length; k++) {
        var rgb = hint ? blade(list[k]).rgb : PIP_NEUTRAL;
        pipPath(c, sx + k * gap, r * 1.32, pr, list[k], hint);   /* [R4-D] 보스 점도 ①에서만 색·모양 */
        c.fillStyle = 'rgba(' + rgb + ',.95)';
        c.shadowColor = 'rgba(' + rgb + ',1)';
        c.shadowBlur = hint ? pr * 2.2 * shadowK : 0;
        c.fill();
        c.shadowBlur = 0;
        c.lineWidth = Math.max(1, pr * 0.4);
        c.strokeStyle = 'rgba(8,30,48,.55)';
        c.stroke();
      }
    }
    /* [R7] 짧은 가로 캔버스에서는 이 안내 알약이 하단 사슬 패널과 겹치면 생략한다
       (요청 칩에 규칙이 있고, 남은 소인수 점이 그 자리를 쓴다)
       [R9] 초저높이(높이 <200: 568×320)에서도 생략 — 그 자리를 hit 라벨·'방패가 흔들린다!' 띠가
       쓴다(안내는 요청 칩과 남은 소인수 점·코어 숫자가 대신한다)
       [R10] 높이 <340(667×375·844×390·915×412·740×420)도 보스 구간에서 사슬 패널을 접고
       그 자리를 hit 라벨 띠·배너가 쓰므로 알약을 생략한다(740×420에서는 점 아래 148~166px에
       그려져 hit 라벨 띠 148~206px와 겹쳤다) */
    if (b.cur && b.cur.kind !== 'factor' && b.state === 'live' && H >= 340) {
      var facTxt = '각각 소인수분해해 보세요';
      c.save();
      var facFs = clamp(r * 0.20, 10, 15);
      c.font = '800 ' + facFs + 'px ' + FONT;
      while (facFs > 9 && c.measureText(facTxt).width > W * 0.84) {
        facFs -= 0.5; c.font = '800 ' + facFs + 'px ' + FONT;
      }
      var facW = c.measureText(facTxt).width;
      var facLx = edgeLabelDx(x + Math.cos(fin(b.recoilAng, 0)) * rec * 9, (facW / 2 + 9) * bossScale) / bossScale;
      c.fillStyle = 'rgba(6,16,30,.62)';
      rr(c, facLx - facW / 2 - 9, r * 1.48, facW + 18, facFs * 1.8, 999);
      c.fill();
      c.lineWidth = 1.2; c.strokeStyle = 'rgba(' + mainRgb + ',.55)'; c.stroke();
      c.fillStyle = 'rgba(232,248,255,.97)';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(facTxt, facLx, r * 1.48 + facFs * 0.9);
      c.restore();
    }
    c.restore();
    /* [C2] 시네마틱 레터박스 — 보스 등장(첫 층)과 격파 붕괴 때만 위아래 바가 조여든다.
       오버레이(보스 바·배너·사슬)는 이 뒤에 그려져 가려지지 않는다. */
    if (!REDUCED) {
      var lbK = 0;
      if (b.idx === 0 && enter > 0.02) lbK = Math.sin(clamp(1 - enter, 0, 1) * Math.PI);
      else if (b.state === 'down') lbK = Math.sin(clamp(downK, 0, 1) * Math.PI);
      if (lbK > 0.02) {
        c.save();
        c.fillStyle = 'rgba(3,6,14,' + (0.88 * lbK).toFixed(3) + ')';
        var lbH = H * 0.075 * lbK;
        c.fillRect(0, 0, W, lbH);
        c.fillRect(0, H - lbH, W, lbH);
        c.restore();
      }
    }
  }

  /* 소인수 사슬 칩 — 빈 칸(?) = 아직 남은 소인수 개수, 채워진 칩 = 베어 낸 소인수.
     일반 구간은 화면 위쪽, 보스 구간은 아래쪽(보스 태그·코어와 겹치지 않게). */
  /* [C5] DOM 피드 카드(캔버스 상단 중앙)가 떠 있는 동안 캔버스 상단 패널이
     그 뒤에 완전히 가려지지 않게 피드 높이만큼 아래로 비킨다. */
  function feedShift() {
    /* 높이는 showFeed가 뜰 때 한 번만 재어 둔다 — 프레임마다 offsetHeight를 읽으면
       HUD 갱신과 겹쳐 강제 리플로가 된다 */
    return (el.feed && el.feed.classList.contains('on')) ? (el.feed._shiftH || 0) : 0;
  }
  /* [R1-C] 피드가 뜨고 질 때 사슬 알약이 순간이동하지 않게 이동량을
     프레임마다 목표값으로 수렴시킨다. 콤보 숫자·점수 오브가 알약
     아래로 비킬 수 있게 알약 하단 위치도 여기서 공유한다. */
  var chainShiftCur = 0;
  function chainBottomY() {
    var fx = S && S.chainFx;
    if (!fx || !fx.total || S.phase === 'boss') return 0;
    return 10 + chainShiftCur + chainPillH(fx);
  }
  function ellipsize(c, text, maxW) {
    if (c.measureText(text).width <= maxW) return text;
    var t = text;
    while (t.length > 4 && c.measureText(t + '…').width > maxW) t = t.slice(0, -1);
    return t + '…';
  }
  /* [R4-A] 방정식 조각들을 한 글자 크기로 맞춘다 — 조각마다 따로 줄이면
     '=' 양쪽 크기가 어긋나 식으로 읽히지 않는다. 최소 크기에서도 넘치면
     말줄임 한 줄로 떨어뜨린다(패널 밖으로 넘치는 것보다 낫다). */
  function fitSegs(c, segs, baseFs, weight, maxW, minFs) {
    var fs = baseFs, widths = [], total = 0, i;
    for (;;) {
      c.font = weight + ' ' + fs.toFixed(1) + 'px ' + FONT;
      widths = []; total = 0;
      for (i = 0; i < segs.length; i++) { widths.push(c.measureText(segs[i].t).width); total += widths[i]; }
      if (total <= maxW || fs <= minFs) break;
      fs = Math.max(minFs, fs - 0.5);
    }
    if (total > maxW) {
      var flat = ellipsize(c, segText(segs), maxW);
      return { fs: fs, segs: [seg(flat, 'main')], widths: [c.measureText(flat).width], total: c.measureText(flat).width };
    }
    return { fs: fs, segs: segs, widths: widths, total: total };
  }
  function drawSegs(c, fit, cx, y, weight, goldGlow) {
    c.font = weight + ' ' + fit.fs.toFixed(1) + 'px ' + FONT;
    c.textAlign = 'left'; c.textBaseline = 'middle';
    var x = cx - fit.total / 2;
    for (var i = 0; i < fit.segs.length; i++) {
      var role = fit.segs[i].role;
      c.fillStyle = role === 'gold' ? '#ffe08a'
        : (role === 'dim' ? 'rgba(172,202,228,.80)' : 'rgba(235,248,255,.97)');
      if (role === 'gold' && goldGlow) { c.shadowColor = 'rgba(255,196,80,.85)'; c.shadowBlur = 12 * shadowK; }
      c.fillText(fit.segs[i].t, x, y);
      c.shadowBlur = 0;
      x += fit.widths[i];
    }
  }
  function drawChain(c) {
    var fx = S && S.chainFx;
    if (!fx || !fx.total) return;
    /* [R7] 초소형 가로 캔버스(높이 <200: 568×320) 보스 구간 — 사슬 패널(70px)이
       캔버스 절반을 덮어 보스가 설 자리가 없다. 보스 구간에서만 접고,
       남은 소인수 점·코어 숫자·요청 칩이 같은 정보를 나른다.
       [R10] 높이 200~340(667×375·844×390·915×412·740×420)도 같은 이유로 보스 구간에서 접는다 —
       패널 내용(관계 이름·규칙)은 요청 칩이 그대로 보여 주고, 그 자리는 플로트 띠·압축 배너가 쓴다 */
    if (H < 340 && S.phase === 'boss') return;
    var alpha = Math.min(clamp(fx.t / 0.15, 0, 1), clamp((fx.life - fx.t) / 0.4, 0, 1));
    if (alpha <= 0) return;
    var pillH = chainPillH(fx), k = pillH / 92;   /* 짧은 캔버스 축소 비율 */
    var rel = (fx.kind === 'gcd' || fx.kind === 'lcm') ? relMeta(fx.kind) : null;
    c.save();
    c.globalAlpha = alpha;
    c.textBaseline = 'middle';
    /* 칩 행이 패널 폭 전체를 쓴다 — 라벨은 헤더 행으로 올라갔다.
       칩 최소폭을 지켜 두 자리 소수(11)도 읽히고, × 간격이 칩에 먹히지 않는다. */
    var maxPillW = Math.min(W - 16, 440);
    var sepW = fx.total >= 7 ? 12 : 15;
    var chipW = clamp((maxPillW - 28 - (fx.total - 1) * sepW) / fx.total, 20, 36);
    if (fx.total * chipW + (fx.total - 1) * sepW > maxPillW - 28 && fx.total > 1) {
      sepW = Math.max(9, (maxPillW - 28 - fx.total * chipW) / (fx.total - 1));
    }
    var chipH = 26 * k;
    var chipsRowW = fx.total * chipW + (fx.total - 1) * sepW;
    /* 헤더·방정식·보조줄 실측으로 패널 폭을 정한다(좁으면 글자가 줄어든다) */
    var headFs = 13.5 * k, pillFs = 11 * k;
    c.font = '900 ' + headFs.toFixed(1) + 'px ' + FONT;
    var headW = c.measureText(fx.headText || fx.label).width + (rel ? 24 * k : 0);
    c.font = '900 ' + pillFs.toFixed(1) + 'px ' + FONT;
    var statusW = c.measureText(fx.statusText || '').width + 16;
    var ruleW = fx.ruleText ? c.measureText(fx.ruleText).width + 16 : 0;
    var headerW = headW + 10 + statusW + (ruleW ? ruleW + 6 : 0);
    var subFit0 = fitSegs(c, fx.subSegs || [seg(fx.subText || '')],
      clamp(W * 0.042, 15, 18) * k, '900', maxPillW - 28, 11.5 * k);
    var noteFit0 = fitSegs(c, fx.noteSegs || [seg(fx.noteText || '')],
      12.5 * k, '800', maxPillW - 28, 10.5 * k);
    var contentW = Math.max(chipsRowW, headerW, subFit0.total, noteFit0.total);
    var pillW = clamp(contentW + 28, Math.min(maxPillW, 300), maxPillW);
    var px = (W - pillW) / 2;
    var shiftT = S.phase === 'boss' ? 0 : feedShift();
    chainShiftCur += (shiftT - chainShiftCur) * (chainReduced ? 1 : 0.22);
    if (Math.abs(shiftT - chainShiftCur) < 0.5) chainShiftCur = shiftT;
    var py = S.phase === 'boss' ? H - pillH - 12 : 10 + chainShiftCur;   /* [C5] 피드와 겹침 방지 */
    py = Math.min(py, Math.max(8, H - pillH - 8));   /* 피드가 커도 패널이 캔버스 밖으로 나가지 않는다 */
    rr(c, px, py, pillW, pillH, 14);
    c.fillStyle = 'rgba(6,16,30,.86)';
    c.fill();
    c.lineWidth = fx.done ? 2 : 1.4;
    c.strokeStyle = fx.done ? 'rgba(255,210,110,.95)'
      : (rel ? 'rgba(' + rel.rgb + ',.65)' : 'rgba(140,210,245,.42)');
    if (fx.done) { c.shadowColor = 'rgba(255,196,80,.85)'; c.shadowBlur = 18 * shadowK; }
    c.stroke();
    c.shadowBlur = 0;
    /* ---- 헤더: 관계 배지(∩/∪)+이름 왼쪽, 규칙·상태 알약 오른쪽 ---- */
    var headY = py + 14 * k, padX = px + 14;
    var hx = padX;
    if (rel) {
      c.beginPath(); c.arc(hx + 9 * k, headY, 9 * k, 0, 6.2832);
      c.fillStyle = 'rgba(' + rel.rgb + ',.95)'; c.fill();
      c.font = '900 ' + (13 * k).toFixed(1) + 'px ' + FONT;
      c.textAlign = 'center'; c.fillStyle = '#06202c';
      c.fillText(rel.mark, hx + 9 * k, headY + 0.5);
      hx += 24 * k;
    }
    var pillsW = statusW + (ruleW ? ruleW + 6 : 0);
    var headAvail = pillW - 28 - (hx - padX) - pillsW - 10;
    while (headFs > 11 * k) {
      c.font = '900 ' + headFs.toFixed(1) + 'px ' + FONT;
      if (c.measureText(fx.headText || fx.label).width <= headAvail) break;
      headFs -= 0.5;
    }
    c.font = '900 ' + headFs.toFixed(1) + 'px ' + FONT;
    c.textAlign = 'left';
    c.fillStyle = rel ? rel.col : 'rgba(235,248,255,.97)';
    c.fillText(ellipsize(c, fx.headText || fx.label, Math.max(30, headAvail)), hx, headY + 0.5);
    var pillX = px + pillW - 14;
    function headPill(text, w, bg, fg, border) {
      pillX -= w;
      rr(c, pillX, headY - 9 * k, w, 18 * k, 999);
      if (bg) { c.fillStyle = bg; c.fill(); }
      c.lineWidth = 1.2; c.strokeStyle = border; c.stroke();
      c.font = '900 ' + pillFs.toFixed(1) + 'px ' + FONT;
      c.textAlign = 'center'; c.fillStyle = fg;
      c.fillText(text, pillX + w / 2, headY + 0.5);
      pillX -= 6;
    }
    if (fx.done) headPill(fx.statusText, statusW, 'rgba(255,210,110,.95)', '#3a2500', 'rgba(255,224,138,1)');
    else headPill(fx.statusText, statusW, 'rgba(255,255,255,.08)', 'rgba(205,238,255,.95)', 'rgba(180,220,245,.45)');
    if (fx.ruleText && rel) {
      headPill(fx.ruleText, ruleW, 'rgba(' + rel.rgb + ',.16)', rel.col, 'rgba(' + rel.rgb + ',.7)');
    }
    /* ---- 칩 행 ---- */
    var rowY = py + 38 * k;
    var startX = px + (pillW - chipsRowW) / 2;
    var chipX = [], i;
    for (i = 0; i < fx.total; i++) chipX.push(startX + i * (chipW + sepW));
    /* [R4-A] 완성하면 칩이 같은 소수끼리 모인다 — 펼친 곱이 거듭제곱으로
       묶이는 과정을 방정식 글자만이 아니라 칩 자리로도 보여 준다.
       같은 소수 사이 ×는 사라지고, 다른 소수 사이 ×만 남는다. */
    var order = chipX.map(function (_, idx) { return idx; });
    var groupK = 0;
    if (fx.done && fx.factors.length === fx.total) {
      order.sort(function (a2, b2) {
        return (fx.factors[a2] - fx.factors[b2]) || (a2 - b2);
      });
      var gaps = [], groupRowW = fx.total * chipW;
      for (i = 0; i < fx.total - 1; i++) {
        var same = fx.factors[order[i]] === fx.factors[order[i + 1]];
        gaps.push(same ? 4 : sepW); groupRowW += gaps[i];
      }
      var gx = px + (pillW - groupRowW) / 2, groupX = [];
      for (i = 0; i < fx.total; i++) {
        groupX[order[i]] = gx;
        gx += chipW + (gaps[i] || 0);
      }
      var gt = chainReduced ? 1 : clamp((fx.t - 0.35) / 0.55, 0, 1);
      groupK = 1 - (1 - gt) * (1 - gt);
      for (i = 0; i < fx.total; i++) chipX[i] += (groupX[i] - chipX[i]) * groupK;
    }
    /* × 기호 — 표시 순서의 이웃 사이 중간점 */
    c.font = '900 ' + Math.min(13, sepW + 1).toFixed(1) + 'px ' + MONO;
    c.textAlign = 'center';
    for (i = 0; i < fx.total - 1; i++) {
      var aIdx = order[i], bIdx = order[i + 1];
      var samePair = fx.done && fx.factors[aIdx] === fx.factors[bIdx];
      var xAlpha = samePair ? 0.85 * (1 - groupK) : 0.85;
      if (xAlpha < 0.05) continue;
      c.fillStyle = 'rgba(200,230,250,' + xAlpha.toFixed(3) + ')';
      c.fillText('×', (chipX[aIdx] + chipW / 2 + chipX[bIdx] + chipW / 2) / 2, rowY + 0.5);
    }
    var newIdx = fx.factors.length - 1;
    var drawOrder = order.filter(function (idx) { return idx !== newIdx; });
    if (newIdx >= 0) drawOrder.push(newIdx);   /* 새 칩은 이웃 위에 그린다 */
    drawOrder.forEach(function (idx) {
      var filled = idx < fx.factors.length;
      var isNew = filled && idx === newIdx;
      var popK = (isNew && !chainReduced) ? 1 + 0.16 * Math.max(0, 1 - fx.t / 0.22) : 1;
      var cw = chipW * popK, ch = chipH * popK;
      var cx = chipX[idx] + chipW / 2;
      rr(c, cx - cw / 2, rowY - ch / 2, cw, ch, 7 * k);
      if (filled) {
        c.fillStyle = 'rgba(' + blade(fx.factors[idx]).rgb + ',.95)';
        c.fill();
        c.lineWidth = (idx === fx.finalIdx || isNew) ? 2 : 1;
        c.strokeStyle = idx === fx.finalIdx ? 'rgba(255,224,138,1)'
          : (isNew ? 'rgba(255,255,255,.95)' : 'rgba(6,32,44,.35)');
        c.stroke();
        var digits = String(fx.factors[idx]).length;
        c.font = '900 ' + Math.max(10.5, Math.min(15, chipW * (digits > 1 ? 0.52 : 0.58))).toFixed(1) + 'px ' + MONO;
        c.textAlign = 'center';
        c.fillStyle = '#06202c';
        c.fillText(String(fx.factors[idx]), cx, rowY + 0.5);
      } else {
        /* ? 칸 — 점선 테두리로 '아직 모름'을 색 없이도 구분하고,
           다음에 채워질 첫 ? 칸만 맥동해 시선이 갈 자리를 알려 준다 */
        var isNext = idx === fx.factors.length;
        c.fillStyle = 'rgba(255,255,255,.07)';
        c.fill();
        c.lineWidth = isNext ? 1.8 : 1.2;
        var pulse = chainReduced ? 0.85 : 0.6 + 0.35 * Math.sin(S.elapsed * 5);
        c.strokeStyle = isNext
          ? 'rgba(255,224,138,' + pulse.toFixed(3) + ')'
          : 'rgba(210,230,245,.45)';
        if (!isNext && c.setLineDash) c.setLineDash([4, 3]);
        c.stroke();
        if (c.setLineDash) c.setLineDash([]);
        c.font = '900 12px ' + MONO;
        c.textAlign = 'center';
        c.fillStyle = isNext ? 'rgba(255,230,170,.9)' : 'rgba(190,220,240,.65)';
        c.fillText('?', cx, rowY + 0.5);
      }
    });
    /* ---- 방정식 · 보조줄 ---- */
    /* 위에서 잰 fit을 그대로 쓴다 — pillW는 그 실측으로 정해졌으므로
       다시 재면 같은 결과가 나오고 프레임마다 measureText만 는다 */
    /* 완성 방정식은 칩이 모인 뒤에야 거듭제곱 쪽이 빛난다(전환 순서) */
    drawSegs(c, subFit0, W / 2, py + 63 * k, '900',
      fx.done && (chainReduced || fx.t > 0.8));
    drawSegs(c, noteFit0, W / 2, py + 82 * k, '800', false);
    c.restore();
  }

  function drawBossBar(c) {
    var b = S.boss;
    var w = W - 36, x = 18, y = 12 + feedShift(), h = 9;   /* [C5] 보스 피드가 타이머 바를 덮지 않게 */
    /* [R4-C] break 중에는 b.t가 경과 시간이라 그대로 쓰면 바가 비어 보인다 —
       다음 방패 충전 진행률(0.9초)로 바꿔 층 전환이 이어지게 한다 */
    var breaking = b.state === 'break';
    var k = breaking ? clamp(fin(b.t, 0) / 0.9, 0, 1)
      : clamp(b.maxT > 0 ? b.t / b.maxT : 0, 0, 1);
    var heat = clamp(fin(b.heat, 0), 0, 1);
    c.save();
    rr(c, x, y, w, h, 5);
    c.fillStyle = 'rgba(6,18,34,.65)';
    c.fill();
    if (!breaking) {
      /* [R4-C] 위험 구간(30% 이하) 배경 틴트+경계 눈금 — 붉어지기 전에 '여기부터 위험'을 미리 읽는다 */
      c.save();
      rr(c, x, y, w, h, 5); c.clip();
      c.fillStyle = 'rgba(255,80,110,.20)';
      c.fillRect(x, y, w * 0.3, h);
      c.fillStyle = 'rgba(255,150,170,.8)';
      c.fillRect(x + w * 0.3 - 1, y, 2, h);
      c.restore();
    }
    /* [R4-C] 충전 스윕(barK)이 실제보다 뒤처진 동안만 그 값으로 그리고, 오답 패널티로
       깎인 구간은 붉은 잔상으로 잠깐 남겨 '왜 줄었는지'를 바 위에서 보여준다 */
    var fillK = breaking ? k : Math.min(k, fin(b.barK, k));
    rr(c, x, y, Math.max(2, w * fillK), h, 5);
    c.fillStyle = breaking ? 'rgba(255,232,170,.95)'
      : (k < 0.3 ? 'rgba(255,110,130,.95)' : 'rgba(255,200,90,.95)');
    c.shadowColor = c.fillStyle; c.shadowBlur = (k < 0.3 && !breaking ? 10 + 8 * Math.sin(S.elapsed * 12) : 14) * shadowK;
    c.fill();
    c.shadowBlur = 0;
    if (!breaking && fin(b.penT, 0) > 0 && fin(b.penFrom, 0) > k) {
      c.save();
      c.globalAlpha = clamp(b.penT / 0.7, 0, 1) * 0.85;
      c.fillStyle = 'rgba(255,90,120,.9)';
      c.fillRect(x + w * k, y, Math.max(2, w * (b.penFrom - k)), h);
      c.restore();
    }
    var bossFs = clamp(W * 0.026, 11, 15);
    c.font = '900 ' + bossFs + 'px ' + FONT;
    c.fillStyle = 'rgba(232,248,255,.95)';
    c.textAlign = 'left'; c.textBaseline = 'middle';
    var label = b.name + '  ' + (b.idx + 1) + '/' + b.floors.length +
      (b.cur && b.cur.kind !== 'factor' ? '  · ' + relMeta(b.cur.kind).mark + ' ' + relMeta(b.cur.kind).ko : '') +
      (breaking
        ? (b.idx + 1 >= b.floors.length ? '  · 코어 붕괴 중' : '  · 다음 방패 충전 중')
        : (b.final ? '  · 최종 층' : '') + (b.weak ? '  · 약점!' : (heat > 0.55 ? '  · 과열!' : '')));
    /* [C5] 긴 라벨이 오른쪽 남은 시간·층 핍과 겹치지 않게 먼저 글자를 줄인다
       [R7] 좁은 캔버스(568×320 W≈266)에서 '보스 · '를 빼고, 남은 시간 폭을 뺀
       자리로 먼저 줄인 뒤 그래도 길면 말줄임한다 — 예전에는 최소 10px에서 멈춰
       라벨이 '26초'와 겹쳤다. */
    if (W < 300) label = label.replace(/^최종 보스 · /, '').replace(/^보스 · /, '');
    var timeReserve = bossFs * 3.6 + 12;   /* '26초' + 여백 */
    while (bossFs > 10 && c.measureText(label).width > w - timeReserve - 10) {
      bossFs -= 0.5; c.font = '900 ' + bossFs + 'px ' + FONT;
    }
    if (c.measureText(label).width > w - timeReserve - 10) {
      var lshort = label;
      while (lshort.length > 4 && c.measureText(lshort + '…').width > w - timeReserve - 10) lshort = lshort.slice(0, -1);
      label = lshort + '…';
    }
    c.lineWidth = 3.5; c.strokeStyle = 'rgba(4,12,26,.8)';
    c.strokeText(label, x, y + h + 12);
    c.fillText(label, x, y + h + 12);
    /* 층 핍 — 부순 층은 채워지고 남은 층은 비어 있다 */
    var pipR = 4, pipGap = 13;
    var pipX = x + c.measureText(label).width + 14;
    /* [C5] 남은 시간 글자와 겹칠 자리면 핍은 생략한다(층 수는 라벨에 이미 있다) */
    var pipN = (pipX + b.floors.length * pipGap < x + w - timeReserve) ? b.floors.length : 0;
    for (var i = 0; i < pipN; i++) {
      /* [A3] 층 핍 색 = 그 층의 규칙(∩ 파랑·∪ 보라·factor 금빛) — 다음 층 규칙을 미리 본다 */
      var fk = b.floors[i] && b.floors[i].kind;
      var pipRgb = fk === 'gcd' ? '96,208,255' : (fk === 'lcm' ? '178,150,255' : '255,200,96');
      /* [R4-C] 핍 상태 구분 강화 — 부순 층은 흰 코어 점(완료), 지금 층은 맥동 헤일로, 남은 층은 외곽선 */
      if (i === b.idx && !REDUCED) {
        c.beginPath();
        c.arc(pipX + i * pipGap, y + h + 12, pipR + 2.2 + Math.sin(S.elapsed * 6) * 0.9, 0, 6.2832);
        c.strokeStyle = 'rgba(' + pipRgb + ',.55)'; c.lineWidth = 1.6; c.stroke();
      }
      c.beginPath();
      c.arc(pipX + i * pipGap, y + h + 12, pipR, 0, 6.2832);
      if (i < b.idx || (breaking && i === b.idx)) {
        c.fillStyle = 'rgba(' + pipRgb + ',.75)'; c.fill();
        c.beginPath();
        c.arc(pipX + i * pipGap, y + h + 12, 1.5, 0, 6.2832);
        c.fillStyle = 'rgba(255,255,255,.95)'; c.fill();
      }
      else if (i === b.idx) { c.fillStyle = 'rgba(' + pipRgb + ',1)'; c.fill(); }
      else { c.strokeStyle = 'rgba(' + pipRgb + ',.85)'; c.lineWidth = 1.6; c.stroke(); }
    }
    c.textAlign = 'right';
    /* [R4-C] 5초 이하에서는 초 숫자가 커지며 맥동 — 카운트다운 비프와 같은 구간이라
       소리를 끈 교실에서도 시간 압박이 숫자로 읽힌다. break 중에는 초 대신 상태 문구 */
    var secTxt = breaking
      ? (b.idx + 1 >= b.floors.length ? '격파!' : '다음 층…')
      : Math.ceil(Math.max(0, b.t)) + '초';
    if (!breaking && b.t <= 5 && !REDUCED) {
      var secFs = bossFs * (1.3 + 0.14 * Math.sin(S.elapsed * 10));
      c.font = '900 ' + secFs.toFixed(1) + 'px ' + FONT;
    }
    c.fillStyle = !breaking && b.t < b.maxT * 0.3 ? 'rgba(255,150,170,.95)' : 'rgba(232,248,255,.95)';
    c.lineWidth = 3.5; c.strokeStyle = 'rgba(4,12,26,.8)';
    c.strokeText(secTxt, x + w, y + h + 12);
    c.fillText(secTxt, x + w, y + h + 12);
    c.restore();
  }

  /* ------------------------------------------------------------- title art */
  function resizeTitle() {
    if (!el.cvTitle) return;
    var r = el.cvTitle.getBoundingClientRect();
    if (!(r.width > 10)) return;
    var ndpr = Math.min(2, global.devicePixelRatio || 1);
    /* [D5] 같은 크기면 캔버스 재할당(화면 지움)을 건너뛴다 — resizePlay와 같은 규칙 */
    if (TC && Math.round(r.width) === TW && Math.round(r.height) === TH && ndpr === TDPR) return;
    TDPR = ndpr;
    TW = Math.round(r.width); TH = Math.round(r.height);
    el.cvTitle.width = Math.round(TW * TDPR);
    el.cvTitle.height = Math.round(TH * TDPR);
    TC = el.cvTitle.getContext('2d');
    TC.setTransform(TDPR, 0, 0, TDPR, 0, 0);
  }
  var titleBlocks = [
    { n: 24, x: 0.36, y: 0.40, r: 0.20, rot: -0.10 },
    { n: 18, x: 0.70, y: 0.27, r: 0.145, rot: 0.14 },
    { n: 35, x: 0.73, y: 0.66, r: 0.145, rot: -0.16 },
    { n: 7, x: 0.27, y: 0.72, r: 0.115, rot: 0.08 }
  ];

  var titleStaticKey = '';
  var TITLE_PASSES = [
    { w: 26, a: 0.16, col: '90,215,255' },
    { w: 11, a: 0.9, col: '150,240,255' },
    { w: 4, a: 1, col: '255,255,255' }
  ];
  function drawTitle(t) {
    if (!TC) return;
    if (REDUCED) t = 1.55;   /* [C2] 모션 축소 — 칼날 궤적이 보이는 베기 순간 정지 화면으로 고정 */
    var c = TC, w = TW, h = TH;
    if (!w) return;
    /* 배경 — 게임과 같은 수정 동굴 */
    var im = (Art && Art.bg) ? (Art.bg.tallOK ? Art.bg.tall : (Art.bg.wideOK ? Art.bg.wide : null)) : null;
    /* [D5] 모션 축소에서는 정지 화면이라 크기·배경·폰트가 같으면 다시 그리지 않는다 */
    if (REDUCED) {
      var staticKey = w + 'x' + h + '@' + TDPR + '|' + (im && im.naturalWidth ? im.naturalWidth : 0) +
        '|' + (document.fonts ? document.fonts.status : '');
      if (staticKey === titleStaticKey) return;
      titleStaticKey = staticKey;
    }
    c.setTransform(TDPR, 0, 0, TDPR, 0, 0);
    c.clearRect(0, 0, w, h);
    if (im && im.naturalWidth) {
      var sc = Math.max(w / im.naturalWidth, h / im.naturalHeight);
      var iw = im.naturalWidth * sc, ih = im.naturalHeight * sc;
      c.drawImage(im, (w - iw) / 2, (h - ih) / 2 - h * 0.04, iw, ih);
    } else {
      var gk = 'titleBg|' + w + 'x' + h;
      var g = gradCache[gk];
      if (!g) {
        if (gradCacheN > 96) { gradCache = {}; gradCacheN = 0; }
        g = c.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#0a1a33'); g.addColorStop(0.55, '#10294a'); g.addColorStop(1, '#050c1a');
        gradCache[gk] = g; gradCacheN++;
      }
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    }
    var vk = 'titleVg|' + h;
    var vg = gradCache[vk];
    if (!vg) {
      if (gradCacheN > 96) { gradCache = {}; gradCacheN = 0; }
      vg = c.createLinearGradient(0, 0, 0, h);
      vg.addColorStop(0, 'rgba(4,10,24,.62)');
      vg.addColorStop(0.5, 'rgba(4,10,24,.20)');
      vg.addColorStop(1, 'rgba(3,8,20,.72)');
      gradCache[vk] = vg; gradCacheN++;
    }
    c.fillStyle = vg; c.fillRect(0, 0, w, h);

    /* 떠 있는 수정 */
    var cycle = (t % 3.2) / 3.2;
    var cutT = clamp((cycle - 0.52) / 0.22, 0, 1);      /* 0.52 지점에서 베고 0.74 에 되돌아온다 */
    titleBlocks.forEach(function (b, idx) {
      var bob = Math.sin(t * 1.05 + b.n) * h * 0.012;
      var x = w * b.x, y = h * b.y + bob, r = Math.min(w, h) * b.r;
      var col = b.n === 7 ? COL_PRIME : COL_PLAIN;   /* [D5] 타이틀 수정 중 소수는 7뿐 */
      var isCut = (idx === 0) && cutT > 0 && cutT < 1;
      c.save();
      c.translate(x, y);
      c.rotate(b.rot + Math.sin(t * 0.7 + b.n) * 0.06);
      if (isCut) {
        var sep = cutT * r * 0.55;
        [-1, 1].forEach(function (side) {
          c.save();
          c.globalAlpha = 1 - clamp((cutT - 0.5) / 0.5, 0, 1);
          c.translate(side * sep * 0.7, side * sep);
          c.rotate(side * cutT * 0.24);
          c.save();
          c.rotate(-0.55);
          c.beginPath();
          if (side < 0) c.rect(-r * 2.4, -r * 2.4, r * 4.8, r * 2.4);
          else c.rect(-r * 2.4, 0, r * 4.8, r * 2.4);
          c.clip();
          c.rotate(0.55);
          drawCrystalShape(c, r, col, 0, 1);
          c.restore();
          c.restore();
        });
      } else {
        drawCrystalShape(c, r, col, 0, 1);
        if (b.n === 7) drawCrown(c, r, t);   /* [R4-D] 타이틀 소수도 본게임과 같은 왕관 */
      }
      c.restore();
      /* 숫자 */
      c.save();
      c.translate(x, y);
      c.globalAlpha = isCut ? (1 - clamp((cutT - 0.5) / 0.5, 0, 1)) : 1;
      c.font = '900 ' + (r * (String(b.n).length > 2 ? 0.72 : 0.92)).toFixed(1) + 'px ' + FONT;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = r * 0.2; c.strokeStyle = 'rgba(3,14,26,.9)';
      c.strokeText(String(b.n), 0, 0);
      c.fillStyle = b.n === 7 ? '#fff6d8' : '#f2ffff';
      c.fillText(String(b.n), 0, 0);
      c.restore();
    });

    /* 칼날 궤적 — 한 번 크게 베고 지나간다 */
    var p0 = { x: w * 0.06, y: h * 0.90 }, p1 = { x: w * 0.98, y: h * 0.12 };
    var head = clamp((cycle - 0.30) / 0.26, 0, 1);
    var tail = clamp((cycle - 0.60) / 0.34, 0, 1);
    if (head > 0 && tail < 1) {
      c.save();
      c.lineCap = 'round';
      for (var j = 0; j < TITLE_PASSES.length; j++) {
        var pass = TITLE_PASSES[j];
        c.strokeStyle = 'rgba(' + pass.col + ',' + (pass.a * (1 - tail * 0.95)).toFixed(3) + ')';
        c.lineWidth = pass.w * (1 - tail * 0.35);
        c.beginPath();
        var x0 = lerp(p0.x, p1.x, Math.max(0, head - 0.55));
        var y0 = lerp(p0.y, p1.y, Math.max(0, head - 0.55));
        var x1 = lerp(p0.x, p1.x, head);
        var y1 = lerp(p0.y, p1.y, head);
        c.moveTo(x0, y0);
        c.quadraticCurveTo(w * 0.5, h * 0.34, x1, y1);
        c.stroke();
      }
      c.restore();
    }
    /* 베인 자리 불꽃 */
    if (cutT > 0 && cutT < 0.75) {
      var bx = w * titleBlocks[0].x, by = h * titleBlocks[0].y;
      var k = cutT / 0.7;
      c.save();
      c.strokeStyle = 'rgba(255,255,255,' + (0.9 * (1 - k)).toFixed(2) + ')';
      c.lineWidth = 3 * (1 - k) + 1;
      c.beginPath();
      c.moveTo(bx - w * 0.09, by + w * 0.045);
      c.lineTo(bx + w * 0.09, by - w * 0.045);
      c.stroke();
      for (var i = 0; i < 10; i++) {
        var a = i * 0.7 + t * 0.4, rr2 = (18 + i * 3) * k * 1.6;
        c.fillStyle = 'rgba(200,245,255,' + (0.7 * (1 - k)).toFixed(2) + ')';
        c.beginPath(); c.arc(bx + Math.cos(a) * rr2, by + Math.sin(a) * rr2 * 0.6, 1.8, 0, 6.2832); c.fill();
      }
      c.restore();
    }

    /* [C2] 소인수분해 자막 알약 — 베기 전 질문, 벤 뒤 답(24 = 2³ × 3)으로 학습 고리를 닫는다 */
    var pillTxt = cycle < 0.52 ? '24를 ×2 칼날로 베면?' : '24 = 2 × 2 × 2 × 3 = 2³ × 3';
    var pillA = cycle < 0.52 ? clamp(cycle / 0.08, 0, 1) : clamp((cycle - 0.56) / 0.1, 0, 1) * clamp((1 - cycle) / 0.06, 0, 1);
    if (pillA > 0.02 && h > 120) {
      c.save();
      c.globalAlpha = pillA;
      c.font = '900 ' + clamp(w * 0.038, 12, 17) + 'px ' + FONT;
      var pillW = c.measureText(pillTxt).width + 30, pillH = clamp(h * 0.085, 26, 36);
      var pillX = (w - pillW) / 2, pillY = h - pillH - h * 0.045;
      rr(c, pillX, pillY, pillW, pillH, 999);
      c.fillStyle = 'rgba(6,16,30,.72)'; c.fill();
      c.lineWidth = 1.5;
      c.strokeStyle = cycle < 0.52 ? 'rgba(140,220,255,.55)' : 'rgba(255,214,110,.85)';
      c.stroke();
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = cycle < 0.52 ? '#dff4ff' : '#ffe9b8';
      c.fillText(pillTxt, w / 2, pillY + pillH / 2 + 0.5);
      c.restore();
    }

    /* 반짝임 */
    c.save();
    for (var s2 = 0; s2 < 20; s2++) {
      var sx = (Math.sin(s2 * 12.9 + t * 0.6) * 0.5 + 0.5) * w;
      var sy = (Math.cos(s2 * 7.3 + t * 0.4) * 0.5 + 0.5) * h;
      var al = 0.12 + 0.28 * Math.abs(Math.sin(t * 1.3 + s2));
      c.fillStyle = 'rgba(190,240,255,' + al.toFixed(2) + ')';
      c.beginPath(); c.arc(sx, sy, 1.4, 0, 6.2832); c.fill();
    }
    c.restore();
  }

  /* ------------------------------------------------------------------ hud */
  function syncHUD() {
    if (!S || !el.score) return;
    syncFever(); /* 콤보 리셋 지점이 여럿이라 HUD 동기화에서 피버 상태를 맞춘다 */
    /* [R1-C] 모드상 없는 칩(캠페인 시간·타임어택 하트)의 예약 자리를
       CSS가 접을 수 있게 모드를 HUD에 표시한다 */
    if (el.hud && el.hud._mode !== S.mode) {
      el.hud._mode = S.mode;
      el.hud.setAttribute('data-mode', S.mode);
    }
    var scTxt = comma(S.score);
    if (el.score.textContent !== scTxt) {
      var scPrev = el.score._v || 0;
      el.score.textContent = scTxt;
      el.score._v = S.score;
      el.score.setAttribute('aria-label', '점수 ' + scTxt + '점');
      /* [D2] 완성·다중 베기 같은 큰 획득(≥150)만 점수가 한 번 튄다 — 매 베기마다 튀면 산만하다 */
      if (S.score - scPrev >= 150 && scPrev > 0) {
        el.score.classList.remove('bump');
        void el.score.offsetWidth;
        el.score.classList.add('bump');
      }
    }
    if (el.hearts && S.heartsDrawn !== S.maxHearts) {
      var hh = '';
      for (var hi = 0; hi < S.maxHearts; hi++) hh += '<span class="h">♥</span>';
      el.hearts.innerHTML = hh;
      S.heartsDrawn = S.maxHearts;
      S._heartEls = $$('.h', el.hearts);
    }
    var hs = S._heartEls || $$('.h', el.hearts);
    hs.forEach(function (h, i) { h.classList.toggle('off', i >= Math.max(0, S.hearts)); });
    /* [D2] 하트 1개 — 색만이 아니라 맥동으로 알린다(모션 축소 시 CSS가 끈다) */
    if (el.hearts) el.hearts.classList.toggle('low', S.hearts === 1 && S.maxHearts > 1);
    if (el.hearts && S._heartsLabel !== S.hearts) {
      S._heartsLabel = S.hearts;
      el.hearts.setAttribute('role', 'img');
      el.hearts.setAttribute('aria-label', '하트 ' + Math.max(0, S.hearts) + '개');
    }
    if (el.comboChip) {
      var on = S.combo >= 2;
      el.comboChip.classList.toggle('on', on);
      if (on) {
        /* [D4] 배율이 ×1.0인 구간(2~7콤보)에는 숫자만 보여 주면 보상이 없어 보인다 —
           피버·슈퍼 피버까지 남은 베기를 보여 목표를 만든다 */
        var comboTxt = (S.combo >= 9 && S.combo < 12) ? '피버까지 ' + (12 - S.combo)
          : (S.combo >= 21 && S.combo < 24) ? '슈퍼까지 ' + (24 - S.combo)
          : (S.fever ? 'FEVER ' : '') + '×' + comboMult().toFixed(1);
        if (el.comboChipN.textContent !== comboTxt) el.comboChipN.textContent = comboTxt;
        if (el.comboChipBar) el.comboChipBar.style.transform = 'scaleX(' + clamp(S.comboT / (S.comboMax || 2.6), 0, 1).toFixed(3) + ')';
        /* [D2] 콤보 만료 임박(0.6초) — 칩이 붉어져 캔버스 콤보 숫자와 같은 신호를 준다 */
        el.comboChip.classList.toggle('urgent', S.comboT > 0 && S.comboT < 0.6);
      }
    }
    if (el.bladeChip) {
      var bt = S.bladeTier || 0;
      var sig = bt + ':' + (S.bladeCharge || 0);
      if (el.bladeChip._sig !== sig) {
        el.bladeChip._sig = sig;
        el.bladeChip.setAttribute('data-tier', String(bt));
        if (el.bladeChipN) el.bladeChipN.textContent = '⚔ Lv.' + bt;
        if (el.bladeChipName) el.bladeChipName.textContent = BLADE_TIERS[bt];
        /* [D4] 다음 각성까지 남은 충전 — 바만으로는 몇 번 더 맞혀야 하는지 알 수 없다 */
        var bladeLeft = bt >= BLADE_AT.length - 1 ? 0 : BLADE_AT[bt + 1] - (S.bladeCharge || 0);
        el.bladeChip.title = bladeLeft > 0
          ? '다음 각성(Lv.' + (bt + 1) + ')까지 정답 ' + bladeLeft + '번 · 틀리면 1단계 하락'
          : '전설 칼날 MAX · 틀리면 1단계 하락';
        /* [R4-B] title은 보조기술이 잘 읽지 못한다 — 같은 성장 정보를 aria-label로도 */
        el.bladeChip.setAttribute('aria-label', '칼날 Lv.' + bt + ' ' + BLADE_TIERS[bt] +
          (bladeLeft > 0 ? ', 다음 각성까지 정답 ' + bladeLeft + '번' : ', 최고 단계'));
        el.bladeChip.classList.toggle('near', bladeLeft === 1);
        clsSet(document.body, 'blade-t3', bt === 3);
        clsSet(document.body, 'blade-t4', bt >= 4);
      }
      if (el.bladeChipBar) el.bladeChipBar.style.transform = 'scaleX(' + bladeProgress().toFixed(3) + ')';
    }
    if (el.hudTime) {
      var showTime = S.mode === 'timeattack';
      el.hudTime.classList.toggle('on', showTime || S.mode === 'endless' || S.mode === 'challenge');
      if (showTime) {
        var taTxt = '⏱ ' + Math.ceil(S.taLeft) + '초';
        if (el.hudTime.textContent !== taTxt) el.hudTime.textContent = taTxt;
        el.hudTime.classList.toggle('hot', S.taLeft <= 10);
      } else if (S.mode === 'endless') {
        var waveTxt = '웨이브 ' + S.wave;
        if (el.hudTime.textContent !== waveTxt) el.hudTime.textContent = waveTxt;
        if (el.hudTime.title !== '16초마다 웨이브 상승') el.hudTime.title = '16초마다 웨이브 상승';
        el.hudTime.classList.remove('hot');
      } else if (S.mode === 'challenge') {
        var roundTxt = (S.roundIdx + 1) + '/5';
        if (el.hudTime.textContent !== roundTxt) el.hudTime.textContent = roundTxt;
        if (el.hudTime.title !== '함정 라운드') el.hudTime.title = '함정 라운드';
        el.hudTime.classList.remove('hot');
      } else if (el.hudTime.textContent !== '') {
        el.hudTime.textContent = '';
      }
      if (showTime && el.hudTime.title !== '남은 시간') el.hudTime.title = '남은 시간';
    }
    if (el.hudLeft) {
      var left = S.queue.length + aliveCount();
      var isFly = S.phase === 'fly';
      el.hudLeft.classList.toggle('on', isFly);
      if (isFly) {
        /* [A4+C4] 타임어택·무한은 큐가 계속 보충돼 '남은 수정' 개념이 없다 —
           대기 큐 길이를 남은 수처럼 보여주지 않고 완성 수를, 함정은 이번 라운드
           남은 수를 보여준다. 캠페인 분모는 큐+스폰 누적(살아 있는 수정은 spawned에
           이미 포함 — left+spawned는 이중 계산) */
        var emTxt, leftTxt, leftTTxt;
        if (S.mode === 'timeattack' || S.mode === 'endless') {
          emTxt = '완성'; leftTxt = String(S.completed || 0); leftTTxt = '개';
          if (el.hudLeft.title !== '완성한 수정 수') el.hudLeft.title = '완성한 수정 수';
        } else if (S.mode === 'challenge') {
          emTxt = '남은 수정'; leftTxt = String(left); leftTTxt = '/' + (S.roundTotal || left);
          if (el.hudLeft.title !== '이번 라운드 남은 수정 수') el.hudLeft.title = '이번 라운드 남은 수정 수';
        } else {
          emTxt = '수정'; leftTxt = String(left); leftTTxt = '/' + (S.queue.length + S.spawned);
          if (el.hudLeft.title !== '남은 수정 수') el.hudLeft.title = '남은 수정 수';
        }
        if (el.hudLeftN.textContent !== leftTxt) el.hudLeftN.textContent = leftTxt;
        if (el.hudLeftT.textContent !== leftTTxt) el.hudLeftT.textContent = leftTTxt;
        if (el.hudLeftEm.textContent !== emTxt) el.hudLeftEm.textContent = emTxt;
      }
    }
    if (el.hudBadge) {
      var badge = S.mode === 'campaign' ? (S.stage ? S.stage.badge : '①')
        : (S.mode === 'challenge' ? '◆' : (S.mode === 'timeattack' ? '⏱' : '∞'));
      if (el.hudBadge.textContent !== badge) el.hudBadge.textContent = badge;
      var nm = S.mode === 'campaign' ? (S.stage ? S.stage.name : '') :
        (S.mode === 'challenge' ? '함정 라운드' : modeLabel(S.mode));
      if (el.hudName.textContent !== nm) el.hudName.textContent = nm;
    }
  }
  function comboMult() {
    if (!S) return 1;
    return 1 + Math.min(0.6, Math.floor(S.combo / 12) * 0.3);
  }
  function setPrompt(text) {
    if (!el.prompt) return;
    var html;
    if (text) html = text;
    else if (!S) html = '';
    else if (S.phase === 'boss' && S.boss && S.boss.cur) {
      var c = S.boss.cur;
      html = '<span class="pl">보스</span><span class="pm">' +
        (c.kind === 'factor'
          ? c.target + josaEul(c.target) + ' 1로 — ' + (S.stage && S.stage.showExpo ? '지수만큼 같은 칼날을 반복하세요' : '방패는 마지막 소인수까지 베어 1로 (금빛 소수 수정과는 달라요)')
          : relLabel(c.kind, c.a, c.b) + ' — ' + relMeta(c.kind).rule) +
        '</span>';
    } else {
      var st = S.stage;
      html = '<span class="pl">' + (S.mode === 'campaign' && st ? st.badge : '◆') + '</span><span class="pm">' +
        (S.mode === 'campaign' && st ? st.name : modeLabel(S.mode)) + '</span>' +
        '<span class="sep">·</span><span class="pm">칼날 ×' + S.prime +
        (S.mode === 'campaign' && st && st.showExpo
          ? ' · 지수=곱한 횟수 (2³=2×2×2)</span>'
          : (S.mode === 'campaign' && st && st.relation
              ? ' · ∩ 공통만·적은 쪽 / ∪ 전부·많은 쪽</span>'
              : ' — ' + (MODE_GUIDE[S.mode] ? MODE_GUIDE[S.mode].prompt : '수정을 쓱 베세요') + '</span>'));
    }
    if (el.prompt._html !== html) { el.prompt._html = html; el.prompt.innerHTML = html; }
  }
  function syncBlades() {
    if (!S) return;
    el.bblades.forEach(function (b) {
      var p = +b.getAttribute('data-prime');
      var locked = S.blades.indexOf(p) < 0;
      b.classList.toggle('on', p === S.prime);
      b.classList.toggle('locked', locked);
      var pressed = p === S.prime ? 'true' : 'false';
      if (b.getAttribute('aria-pressed') !== pressed) b.setAttribute('aria-pressed', pressed);
      var disabled = locked ? 'true' : 'false';
      if (b.getAttribute('aria-disabled') !== disabled) b.setAttribute('aria-disabled', disabled);
      /* [R3-C] 잠긴 칼날은 평소 팁('121') 대신 자물쇠+해금 단계를 버튼에 직접 적는다 —
         눌러 보기 전에도 왜 안 되는지, 언제 열리는지 보인다. 위치·크기는 그대로라
         해금 뒤에도 엄지 기억이 어긋나지 않는다 */
      var bl = b.querySelector('.bl');
      if (bl) {
        if (!b.dataset.blabel) b.dataset.blabel = bl.textContent;
        var badge = locked ? bladeUnlockBadge(p) : '';
        var label = locked ? ('🔒' + (badge ? ' ' + badge + '에서' : ' 잠김')) : b.dataset.blabel;
        if (bl.textContent !== label) bl.textContent = label;
        var aria = locked
          ? p + ' 칼날 · 잠김' + (badge ? ' · ' + badge + ' 단계에서 열림' : '')
          : p + ' 칼날';
        if (b.getAttribute('aria-label') !== aria) b.setAttribute('aria-label', aria);
        if (locked) { if (b.title !== aria) b.title = aria; }
        else if (b.title) b.removeAttribute('title');
      }
    });
    if (el.bladeHint) {
      var tip = D.BLADES[S.prime] ? D.BLADES[S.prime].tip : '';
      /* [A] ④에서는 지금 칼날 기준으로 지수 읽기를 붙인다 */
      if (S.mode === 'campaign' && S.stage && S.stage.showExpo) {
        tip += ' · ' + S.prime + '²은 ×' + S.prime + ' 두 번, ' + S.prime + '³은 세 번';
      }
      if (el.bladeHint.textContent !== tip) el.bladeHint.textContent = tip;
    }
  }

  /* ------------------------------------------------------------ side panels */
  var panelSig = {};
  function syncPanels() {
    if (!el.sideGuide || !S) return;
    if ((global.innerWidth || 0) < 1024) return; /* [D] 사이드 패널은 PC 전용 — 모바일에서 문자열 조립 낭비 방지 */
    var st = S.stage || D.STAGES[clamp(S.stageIdx, 0, 4)];
    var label = S.mode === 'campaign' ? st.badge + ' ' + st.name : modeLabel(S.mode);
    if (el.sideGuideStage.textContent !== label) el.sideGuideStage.textContent = label;
    /* [D5] 가이드 행은 모드·스테이지가 바뀔 때만 다시 조립한다 */
    var guideKey = S.mode + '|' + S.stageIdx;
    if (panelSig.guideKey !== guideKey) {
      panelSig.guideKey = guideKey;
      el.sideGuide.innerHTML = (S.mode === 'campaign' ? st.guide : MODE_GUIDE[S.mode].rows).map(function (r) {   /* [A4] 모드 규칙 표시 */
        return '<div class="pk-f"><b>' + r[0] + '</b><span>' + r[1] + '</span></div>';
      }).join('');
    }

    /* [D5] 진행 패널은 저장 기록이 바뀔 때만 다시 조립한다 */
    var panelBest = curBest();
    var panelStage = progStage(), panelCleared = progCleared();
    var progKey = [level, panelCleared, panelStage, panelBest.score, save.timeattack.score,
      save.endless.score, save.challenge.score].join('|');
    if (panelSig.progKey !== progKey) {
    panelSig.progKey = progKey;
    var stars = panelCleared ? 3 : (panelStage >= 2 ? 2 : (panelBest.score > 0 ? 1 : 0));
    var prog = panelCleared ? '클리어' : (panelStage > 0 ? (panelStage + 1) + '/' + D.STAGES.length : '시작 전');
    var pHtml = '<div class="pk-prog-top"><b>★ ' + stars + '</b><span>' + prog + '</span></div>' +
      '<div class="pk-dots">' + D.STAGES.map(function (s, i) {
        return '<i class="' + (i < panelStage ? 'done' : i === panelStage && panelBest.score ? 'on' : '') + '"></i>';
      }).join('') + '</div>' +
      '<div class="pk-stat"><span>스테이지 최고</span><b>' + comma(panelBest.score || 0) + '<small>점</small></b></div>' +
      '<div class="pk-stat"><span>타임어택</span><b>' + comma(save.timeattack.score || 0) + '<small>점</small></b></div>' +
      '<div class="pk-stat"><span>무한</span><b>' + comma(save.endless.score || 0) + '<small>점</small></b></div>' +
      '<div class="pk-stat"><span>함정 챌린지</span><b>' + comma(save.challenge.score || 0) + '<small>점</small></b></div>';
    el.sideProgress.innerHTML = pHtml;
    }

    var rHtml =
      '<div class="pk-stat"><span>정답 베기</span><b>' + S.stat.good + '<small>번</small></b></div>' +
      '<div class="pk-stat"><span>완성 · 소수·1 통과</span><b>' + (S.completed || 0) + '<small>개 · ' + (S.passedTraps || 0) + '개</small></b></div>' +
      '<div class="pk-stat"><span>첫 베기 정답</span><b>' + S.stat.firstTry + '/' + S.stat.total + '</b></div>' +
      '<div class="pk-stat"><span>최대 콤보</span><b>' + S.maxCombo + '</b></div>' +
      '<div class="pk-stat"><span>최고 칼날</span><b>Lv.' + (S.bladeMax || 0) + '<small>' + BLADE_TIERS[S.bladeMax || 0] + '</small></b></div>' +
      '<div class="pk-stat"><span>점수</span><b>' + comma(S.score) + '</b></div>';
    if (panelSig.run !== rHtml) { panelSig.run = rHtml; el.sideRun.innerHTML = rHtml; }

    if (el.sideBlades && !el.sideBlades._filled) {
      el.sideBlades._filled = true;
      el.sideBlades.innerHTML = D.PRIMES.map(function (p) {
        var b = D.BLADES[p];
        return '<div class="pk-f pk-bl"><i style="background:' + b.col + '"></i><b>×' + p + '</b><span>' + b.tip + '</span></div>';
      }).join('');
    }
  }

  /* -------------------------------------------------------------- feedback */
  var feedT = null;
  /* [R1-A] 피드백 카드 큐 — 예전에는 showFeed가 단일 슬롯을 덮어써서, 연달아
     틀리면 읽던 카드가 예고 없이 다른 오개념으로 바뀌고 타이머만 리셋됐다.
     이제 현재 카드는 최소 표시 시간을 지키고, 그 사이 들어온 피드는 최신
     1개만 대기했다가 이어서 뜬다(중간 것은 낡은 맥락이라 버린다). */
  var FEED_MIN_MS = 1600, FEED_LIFE_MS = 3400, FEED_FRESH_MS = 3500;
  var feedCur = null, feedPend = null, feedQT = null, feedHeld = false;
  function hideFeed() {
    clearTimeout(feedT); feedT = null;
    clearTimeout(feedQT); feedQT = null;
    feedCur = null; feedPend = null; feedHeld = false;
    if (!el.feed) return;
    el.feed.classList.remove('on');
    el.feed._shiftH = 0;
  }
  /* [A] 판정법 한 줄 — 왜 안 나뉘는지 학생이 스스로 확인할 수 있게 */
  function divisibilityHint(n, p) {
    if (p === 2) return n + josaEun(n) + ' 홀수라 2로 나뉘지 않아요';
    if (p === 3) {
      var s = String(n).split('').reduce(function (a, c) { return a + (+c); }, 0);
      return '자리합 ' + s + josaEun(s) + ' 3의 배수가 아니에요';
    }
    if (p === 5) return '끝자리 ' + (n % 10) + ' — 0도 5도 아니에요';
    return n + '÷' + p + '=' + Math.floor(n / p) + ' 나머지 ' + (n % p);
  }
  function countIn(fmap, p) { return (fmap && fmap[p]) || 0; }
  /* 무엇이 틀렸는지 한 줄 — 한 줄 피드(feed)와 오답 카드가 같은 재료를 쓴다 */
  function feedContext(code, b, prime, kind) {
    var q = '';
    if (b && b.isOne) q = '1 → 소수도 합성수도 아니에요';
    else if (b && b.isPrime) q = b.n + josaEun(b.n) + ' 소수 — 더 쪼갤 수 없어요';
    else if (b && prime) {
      if (b.kind === 'plain') {
        /* 전체 소인수분해를 알려 주면 고의로 틀려 답을 얻는 우회로가 된다 — 남은 수와
           시도한 나눗셈의 나머지만 보여 준다 (영역 B B-14와 같은 정책) */
        if (code === 'exp-confuse') {
          q = D.expo(b.f) + ' = ' + D.expand(b.f).replace(/ /g, '') + ' = ' + b.n +
            ' · 지수 ' + prime + josaEun(prime) + ' 칼날이 아니에요';
        } else if (code === 'two-even-prime') {
          q = b.n + ' = ' + D.expo(b.f) + ' · ×2로만 나뉘어요 (×' + prime + ' 나머지 ' + (b.n % prime) + ')';
        } else {
          q = '남은 수 ' + b.n + ' · ' + b.n + '÷' + prime + '=' + Math.floor(b.n / prime) +
            ' 나머지 ' + (b.n % prime);
        }
      } else {
        q = relLabel(b.kind, b.a, b.b) + ' — ' + relCountText(b.kind, b.a, b.b, prime) +
          '까지만 써요 (이미 ' + (b.chain || []).filter(function (x) { return x === prime; }).length + '개 벴어요)';
      }
    } else if (kind === 'boss' && prime && S && S.boss && S.boss.cur) {
      var f = S.boss.cur;
      if (f.kind === 'factor') {
        var rem = S.boss.remaining;
        q = code === 'exp-confuse'
          ? D.expo(S.boss.need) + ' = ' + D.expand(S.boss.need).replace(/ /g, '') + ' = ' + rem + ' · 지수는 칼날이 아니에요'
          : '보스 방패 남은 수 ' + rem + ' · ' + rem + '÷' + prime + '=' + Math.floor(rem / prime) + ' 나머지 ' + (rem % prime);
      } else {
        q = relLabel(f.kind, f.a, f.b) + ' — ' + relCountText(f.kind, f.a, f.b, prime) +
          '까지만 써요 (이미 ' + (S.boss.chain || []).filter(function (x) { return x === prime; }).length + '개 벴어요)';
      }
    } else if (kind === 'boss-timeout' && S && S.boss && S.boss.cur) {
      /* [R2-A] 보스 시간 초과 — 남은 방패 상태만(필요한 소수 자체는 알려 주지 않는다) */
      var bf = S.boss.cur;
      q = bf.kind === 'factor'
        ? '보스 방패 남은 수 ' + S.boss.remaining + ', 소인수 ' + needCount(S.boss.need) + '개가 남았어요 — 시간 안에 베세요'
        : relLabel(bf.kind, bf.a, bf.b) + ' · ' + relMeta(bf.kind).rule +
          ' — 남은 소인수 ' + needCount(S.boss.need) + '개를 시간 안에 베지 못했어요';
    } else if (b) {
      /* [R2-D] 놓친 수정 — 이미 사라진 뒤라 남은 소인수를 밝혀도 우회로가 되지 않는다.
         예전에는 '소인수 N개가 남았어요'뿐이라 어떤 칼날을 골랐어야 했는지 알 수 없었다.
         분해식과 칼날 순서를 함께 보여 줘 다음 같은 수에서 바로 떠올리게 한다 */
      if (b.kind === 'plain') {
        var fac = D.factorsOf(b.n);
        q = (b.chain && b.chain.length ? b.orig + ' 수정 · 남은 수 ' + b.n : b.n + ' 수정') +
          ' = ' + D.expo(b.f) + ' · ' + missBladeText(b) + '로 베어야 했어요' +
          (fac.length > 1 ? ' (마지막 소수 ' + fac[fac.length - 1] + josaEun(fac[fac.length - 1]) + ' 자동 확정)' : '');
      } else {
        q = relLabel(b.kind, b.a, b.b) + ' (' + relFactorText(b.a, b.b) + ') · ' +
          relMeta(b.kind).rule + ' · 남은 ' + (missBladeText(b) || '칼날') + '을 베지 못했어요';
      }
    }
    return q;
  }
  /* [A] 오답 카드 계산 과정 — 세로 나눗셈 사슬 / 개수 비교 / 거듭제곱 펼치기.
     이미 벤 소인수와 시도한 칼날만 쓰며, 남은 소인수는 ?로 둔다(답 누설 방지). */
  function wwRow(k, v) { return '<div class="ww-row"><span>' + k + '</span><b>' + v + '</b></div>'; }
  /* [R2-B] 사슬을 '시작 수 → ÷p → 몫 → … → 지금 남은 수'로 읽히게 한다.
     예전 표기는 벤 소수와 나누기 전 수만 나열해, 몫이 다음 줄 수와 같은지
     학생이 머릿속으로 이어 붙여야 했다. 시도한 오답 칼날은 ✕ 줄로 붙인다. */
  function ladderHtml(orig, chain, remaining, badPrime) {
    var rows = [], v = orig, i, ch = chain || [];
    if (ch.length) {
      rows.push('<div class="ww-step ww-start"><i>시작</i><span>' + orig + '</span><em>원래 수</em></div>');
      for (i = 0; i < ch.length; i++) {
        rows.push('<div class="ww-step"><i>÷' + ch[i] + '</i><span>' + v + ' → ' + (v / ch[i]) + '</span></div>');
        v = v / ch[i];
      }
    }
    rows.push('<div class="ww-step ww-now"><i>지금</i><span>' + remaining + '</span><em>' +
      (ch.length ? '남은 수' : '원래 수 · 아직 벤 소인수 없음') + '</em></div>');
    if (badPrime && remaining % badPrime !== 0) {
      rows.push('<div class="ww-step ww-bad"><i>×' + badPrime + ' 시도</i><span>' + remaining + '÷' + badPrime +
        '=' + Math.floor(remaining / badPrime) + ' 나머지 ' + (remaining % badPrime) + ' ✕</span></div>');
    }
    return '<div class="ww-ladder" aria-label="나눗셈 사슬">' + rows.join('') + '</div>';
  }
  /* [R2-B] 지금까지의 분해 한 줄 — 원래 수 = 이미 벤 소인수 × 남은 수.
     남은 소인수 자체는 ?로 두지 않고 개수만 알려 준다(수정 위 점 개수와 같은 정보). */
  function progressRows(orig, chain, remaining, isBoss) {
    var ch = chain || [], left = D.factorsOf(remaining).length;
    var html = '';
    if (ch.length) {
      html += wwRow('지금까지의 분해', orig + ' = ' + ch.join('×') + '×' + remaining);
    }
    /* 일반 수정은 마지막 소수가 자동 확정되지만, 보스 방패는 마지막 소인수까지 베어야 깨진다 */
    html += wwRow('남은 소인수', left + '개' + (isBoss ? ' (마지막 소인수까지 베면 방패 파괴)' : ' (마지막 소수는 베지 않아도 확정)'));
    return html;
  }
  function wrongWork(code, b, prime, kind) {
    var boss = (kind === 'boss' && S && S.boss && S.boss.cur) ? S.boss : null;
    var f = boss ? boss.cur : null;
    if (code === 'one-not-prime') {
      return '<div class="ww-line"><i class="on">1<br><small>약수 1개</small></i>' +
        '<i>소수 2·3·5·7·11<br><small>약수 2개</small></i>' +
        '<i>합성수 4·6·8·9<br><small>약수 3개 이상</small></i></div>' +
        wwRow('1의 약수', '1 하나뿐') + wwRow('그래서', '소수도 합성수도 아님') +
        (prime ? wwRow('×' + prime + josaRo(prime) + ' 베면', '쪼갤 소인수가 없음 ✕') : '');
    }
    if (code === 'prime-whole' && b) {
      var tried = '';
      if (prime) {
        tried = prime === b.n
          ? wwRow('×' + prime + josaRo(prime) + ' 베면', b.n + '÷' + prime + '=1 — 그래도 소수 수정은 통과가 규칙 ✕')
          : wwRow('×' + prime + josaRo(prime) + ' 베면', b.n + '÷' + prime + ' 나머지 ' + (b.n % prime) + ' ✕');
      }
      return wwRow(b.n + '의 곱셈 쌍', '1×' + b.n + '뿐') +
        wwRow(b.n + '의 약수', '1과 ' + b.n + ' (2개)') +
        (b.n === 2 ? wwRow('2는', '유일한 짝수 소수') : wwRow('그래서', '더 쪼갤 수 없어요')) +
        tried;
    }
    if (kind === 'boss-timeout' && S && S.boss && S.boss.cur) {
      var tf = S.boss.cur;
      if (tf.kind !== 'factor') {
        return wwRow(tf.a + ' =', D.expo(D.factorize(tf.a).f)) +
          wwRow(tf.b + ' =', D.expo(D.factorize(tf.b).f)) +
          wwRow(relMeta(tf.kind).mark + ' ' + relMeta(tf.kind).ko + ' 규칙', relMeta(tf.kind).rule) +
          wwRow('남은 소인수', needCount(S.boss.need) + '개');
      }
      return ladderHtml(tf.target, S.boss.chain, S.boss.remaining, 0) +
        wwRow('남은 소인수', needCount(S.boss.need) + '개') +
        wwRow('베는 법', '나누어떨어지는 소수 칼날로 시간 안에');
    }
    /* 관계 수정(GCD·LCM) — 두 수의 소인수분해는 수정 표면에도 이미 보이는 재료 */
    var rel = null;
    if (b && b.kind !== 'plain') rel = { kind: b.kind, a: b.a, b: b.b, fa: b.fa, fb: b.fb, chain: b.chain, need: b.need };
    else if (boss && f.kind !== 'factor') {
      rel = { kind: f.kind, a: f.a, b: f.b, fa: D.factorize(f.a).f, fb: D.factorize(f.b).f, chain: boss.chain, need: boss.need };
    }
    if (rel && !prime) {
      /* [R2-A] 관계 수정을 놓친 경우 — 시도한 칼날이 없으므로 규칙과 남은 개수만 짚는다 */
      return wwRow(rel.a + ' =', D.expo(rel.fa)) + wwRow(rel.b + ' =', D.expo(rel.fb)) +
        wwRow(relMeta(rel.kind).mark + ' ' + relMeta(rel.kind).ko + ' 규칙', relMeta(rel.kind).rule) +
        wwRow('남은 소인수', needCount(b.need) + '개') +
        wwRow('이미 벤 소인수', (rel.chain || []).length + '개');
    }
    if (rel && prime) {
      var ca = countIn(rel.fa, prime), cb = countIn(rel.fb, prime);
      var cut = (rel.chain || []).filter(function (p) { return p === prime; }).length;
      var rm2 = relMeta(rel.kind), opp = relMeta(rel.kind === 'gcd' ? 'lcm' : 'gcd');
      var pickN = rel.kind === 'gcd' ? Math.min(ca, cb) : Math.max(ca, cb);
      var oppN = rel.kind === 'gcd' ? Math.max(ca, cb) : Math.min(ca, cb);
      /* [A3] 개수를 점으로 나란히 놓고, 반대 규칙이었다면 몇 개였는지까지 대비한다 —
         GCD/LCM 혼동은 '어느 쪽 개수를 고르는가'에서 갈리므로 그 선택을 직접 보여 준다. */
      function dots(n) { var d = ''; for (var di = 0; di < n; di++) d += '●'; return d || '○'; }
      /* [R2-B] 지금까지 모은 곱과 남은 개수를 붙여 '과정 중간'임을 보여 준다.
         목표값 자체는 알려 주지 않는다(답 누설 방지). */
      var gathered = (rel.chain || []).length
        ? rel.chain.join('×') + ' = ' + rel.chain.reduce(function (acc, q) { return acc * q; }, 1)
        : '아직 없음';
      var tail = wwRow('지금까지 모은 소인수', gathered) +
        wwRow('남은 소인수', needCount(rel.need) + '개 (어떤 소인수인지는 직접 찾기)');
      var head = wwRow(rel.a + ' =', D.expo(rel.fa)) + wwRow(rel.b + ' =', D.expo(rel.fb)) +
        wwRow('×' + prime + ' 개수', rel.a + ' ' + dots(ca) + ' ' + ca + '개 · ' + rel.b + ' ' + dots(cb) + ' ' + cb + '개');
      /* [R2-B] 두 수 어디에도 없는 소수(not-divisor)는 '0개까지·반대 규칙도 0개'
         대비가 오히려 헷갈린다 — 없음 자체를 결론으로 보여 준다. */
      if (ca === 0 && cb === 0) {
        return head +
          wwRow('그래서', '×' + prime + josaEun(prime) + ' ' + rel.a + '에도 ' + rel.b + '에도 없어 ' + rm2.ko + '에 못 넣어요 ✕') +
          tail;
      }
      return head +
        wwRow(rm2.mark + ' ' + rm2.ko + ' 규칙', rm2.rule + ' → ×' + prime + josaEun(prime) + ' ' + pickN + '개까지') +
        wwRow('반대인 ' + opp.mark + ' ' + opp.ko + '라면', opp.rule + ' → ' + oppN + '개 (지금은 아님)') +
        wwRow('이미 벤 ×' + prime, pickN === 0 ? cut + '개 — 고를 수 있는 개수가 0개예요'
          : cut + '개' + (cut >= pickN ? ' — 이미 다 골랐어요' : '')) +
        tail;
    }
    if (b && !prime && b.kind === 'plain') {
      /* [R2-A] 합성수를 놓친 경우 — 어디까지 베었고 무엇이 남았는지 사슬로 보여 준다 */
      return ladderHtml(b.orig, b.chain, b.n, 0) +
        wwRow('남은 소인수', D.factorsOf(b.n).length + '개') +
        wwRow('완성 조건', '남은 수가 소수가 될 때까지 베기');
    }
    /* 일반·보스 factor — 남은 수 기준 */
    var n = b ? b.n : (boss ? boss.remaining : 0);
    var orig = b ? b.orig : (boss ? f.target : n);
    var chain = b ? b.chain : (boss ? boss.chain : []);
    var fmap = b ? b.f : (boss ? boss.need : D.factorize(n).f);
    if (!n || !prime) return '';
    if (code === 'exp-confuse') {
      /* [R2-B] 지수가 같은 밑수가 둘 이상일 수 있다(2³×5³에서 ×3) — 전부 보여 준다.
         표기는 '지금 남은 수' 기준임을 명시한다(원래 수와 다를 수 있음). */
      var bases = Object.keys(fmap).map(Number).filter(function (q) { return fmap[q] === prime; });
      var html = wwRow('지금 남은 수 ' + n + '의 표기', D.expo(fmap) + ' = ' + D.expand(fmap).replace(/ /g, ''));
      bases.forEach(function (base) {
        html += wwRow(base + D.sup(prime) + ' 뜻', base + josaEul(base) + ' ' + prime + '번 곱하기 = ' + Math.pow(base, prime));
      });
      html += wwRow('×' + prime + josaRo(prime) + ' 베면', n + '÷' + prime + ' 나머지 ' + (n % prime) + ' ✕') +
        wwRow('베는 법', '지수가 아니라 밑수 ×' + bases.join('·×') + ' 칼날로 반복');
      return html + ladderHtml(orig, chain, n, 0) + progressRows(orig, chain, n, !!boss);
    }
    if (code === 'two-even-prime') {
      return wwRow('지금 남은 수 ' + n + ' =', D.expand(fmap).replace(/ /g, '') + ' = ' + D.expo(fmap)) +
        wwRow('2는', '유일한 짝수 소수 — 소인수는 2뿐') +
        ladderHtml(orig, chain, n, prime) + progressRows(orig, chain, n, !!boss);
    }
    return ladderHtml(orig, chain, n, prime) +
      (prime === 2 || prime === 3 || prime === 5 ? wwRow('판정법', divisibilityHint(n, prime)) : '') +
      wwRow('그래서', '×' + prime + josaEun(prime) + ' ' + n + '의 소인수가 아니에요 ✕') +
      progressRows(orig, chain, n, !!boss);
  }
  function feedSchedule(delay) {
    clearTimeout(feedQT);
    feedQT = setTimeout(feedAdvance, Math.max(0, delay));
  }
  function feedPaintItem(item) {
    feedCur = item;
    item.shownAt = Date.now();
    feedPaint(item.code, item.b, item.prime, item.kind, item);
    /* [R2-A] 수명은 항목 등급(일반/강한/놓침)이 정한다 — 놓친 카드는 읽을 시간을 보장 */
    feedSchedule(item.life || FEED_LIFE_MS);
    toastTickStart();   /* 토스트와 공유하는 레이어 틱 — 판 교체 시 잔류 스윕 */
  }
  function feedAdvance() {
    feedQT = null;
    if (!feedCur) { feedPend = null; return; }
    if (feedHeld || overlayOpen()) { feedHold(); return; }
    if (screen !== 'play' || feedCur.ownerRun !== S) { hideFeed(); return; }
    var now = Date.now();
    if (feedPend) {
      var pend = feedPend; feedPend = null;
      /* 대기 피드는 신선할 때만 — 이미 지나간 수정의 설명을 뒤늦게 띄우지 않는다 */
      if (pend.ownerRun === S && pend.ownerScreen === screen &&
          now - pend.at <= Math.max(FEED_FRESH_MS, pend.life || 0)) {
        feedPaintItem(pend);
        return;
      }
    }
    var remain = (feedCur.life || FEED_LIFE_MS) - (now - feedCur.shownAt);
    if (remain > 40) { feedSchedule(remain); return; }
    hideFeed();
  }
  /* 일시정지·도움말 뒤에서는 카드가 블러에 가려 읽을 수 없으므로 수명을 멈춘다.
     오답 카드는 maybeWrongCard가 hideFeed로 이미 걷어내므로 여기 오지 않는다. */
  function feedHold() {
    if (!feedCur || feedHeld) return;
    feedHeld = true;
    feedCur.heldAt = Date.now();
    clearTimeout(feedT); feedT = null;
    clearTimeout(feedQT); feedQT = null;
  }
  function feedResume() {
    if (!feedHeld) {
      /* 오버레이 중에 투입돼 대기만 있는 피드 — 닫힌 뒤에야 처음 뜬다 */
      if (feedPend && !feedCur && screen === 'play' && !overlayOpen()) {
        var pend = feedPend; feedPend = null;
        if (pend.ownerRun === S && pend.ownerScreen === screen &&
            Date.now() - pend.at <= Math.max(FEED_FRESH_MS, pend.life || 0)) feedPaintItem(pend);
      }
      return;
    }
    feedHeld = false;
    if (!feedCur) return;
    if (screen !== 'play' || feedCur.ownerRun !== S) { hideFeed(); return; }
    var heldMs = Date.now() - (feedCur.heldAt || Date.now());
    feedCur.shownAt += heldMs;
    if (feedPend) feedPend.at += heldMs;   /* 대기 신선도도 함께 멈춘다 */
    var age = Date.now() - feedCur.shownAt;
    var remain = Math.max(500, (feedCur.life || FEED_LIFE_MS) - age);
    clearTimeout(feedT);
    feedT = setTimeout(function () { if (el.feed) el.feed.classList.remove('on'); }, remain);
    feedSchedule(feedPend ? (feedCur.minMs || FEED_MIN_MS) - age : remain);
    if (el.feed && el.feed.classList.contains('on')) {
      el.feed._shiftH = (el.feed.offsetHeight || 0) + 10;   /* 회전 등으로 높이가 바뀌었을 수 있다 */
    }
  }
  function showFeed(code, b, prime, kind, opts) {
    if (!el.feed || screen !== 'play') return;
    if (feedCur && (feedCur.ownerRun !== S || feedCur.ownerScreen !== screen)) hideFeed();
    opts = opts || {};
    /* [R2-A] 등급별 읽을 시간 — 놓침(5.6초/최소 2.6초) > 강한 반복(4.6초/2.1초) > 일반(3.4초/1.6초).
       예전 놓침 카드는 일반과 같은 3.4초라 다음 수정이 오면 1.6초 만에 밀려났다. */
    var item = { code: code, b: b, prime: prime, kind: kind || '',
      at: Date.now(), ownerRun: S, ownerScreen: screen,
      strong: !!opts.strong, missed: !!opts.missed, seen: opts.seen || 0,
      life: opts.missed ? 5600 : (opts.strong ? 4600 : FEED_LIFE_MS),
      minMs: opts.missed ? 2600 : (opts.strong ? 2100 : FEED_MIN_MS) };
    if (feedHeld || overlayOpen()) { feedPend = item; return; }
    /* 같은 오개념 반복 — 새 수치로 갈아 끼우고 수명만 연장한다(대기 중이던
       다른 피드보다 지금 틀린 것이 최신이므로 대기는 버린다) */
    if (feedCur && feedCur.code === code && feedCur.kind === item.kind) {
      feedPend = null;
      feedPaintItem(item);
      return;
    }
    /* 강한 피드가 일반 피드를 밀어낼 때는 최소 표시를 0.9초로 줄여 최신 오답을 빨리 보여 준다.
       반대로 놓침·강한 피드는 자기 minMs를 지켜 읽던 카드가 예고 없이 바뀌지 않는다. */
    var effMin = !feedCur ? 0 : ((item.strong && !feedCur.strong)
      ? Math.min(feedCur.minMs || FEED_MIN_MS, 900) : (feedCur.minMs || FEED_MIN_MS));
    if (feedCur && Date.now() - feedCur.shownAt < effMin) {
      feedPend = item;   /* 최신 1개만 */
      feedSchedule(effMin - (Date.now() - feedCur.shownAt));
      return;
    }
    feedPend = null;
    feedPaintItem(item);
  }
  function feedPaint(code, b, prime, kind, item) {
    if (!el.feed) return;
    var m = MISS[code] || { label: code, note: '' };
    /* [R12] 보스 제한 시간 초과는 '합성수가 바닥에 떨어졌다'가 아니다 —
       'missed' 코드를 빌려 쓰지만 제목·설명은 시간 초과에 맞게 */
    var bto = kind === 'boss-timeout';
    var mLabel = bto ? '보스 제한 시간 초과' : m.label;
    var mNote = bto ? '제한 시간이 다 되면 시간만 다시 차고 방패는 그대로 남아요. 남은 소인수를 시간 안에 모두 베세요.' : m.note;
    var q = feedContext(code, b, prime, kind);
    item = item || {};
    /* [R2-A] 태그로 경로를, 배지로 반복 횟수를 알린다 — 같은 실수인지 한눈에 구분된다.
       피드는 pointer-events:none이라 베기를 막지 않는다(park.css에서 명시). */
    var tag = kind === 'boss' || bto ? '보스'
      : (item.missed ? '놓침' : '오개념');
    el.feed.className = 'feed on' + (tag === '보스' ? ' boss' : '') +
      (item.strong ? ' strong' : '') + (item.missed ? ' missed' : '');
    el.feed.innerHTML =
      '<div class="ft"><span class="tag">' + tag + '</span>' + mLabel +
      (item.seen >= 2 ? '<span class="rep">' + item.seen + '번째</span>' : '') + '</div>' +
      (q ? '<div class="fq">' + q + '</div>' : '') +
      '<p>' + mNote + '</p>';
    el.feed._shiftH = (el.feed.offsetHeight || 0) + 10;   /* [C5] 사슬·보스 바가 비킬 거리 */
    clearTimeout(feedT);
    feedT = setTimeout(function () {
      feedT = null;
      if (el.feed) { el.feed.className = 'feed'; el.feed.innerHTML = ''; el.feed._shiftH = 0; }
    }, item.life || FEED_LIFE_MS);
  }

  /* ------------------------------------------------- [R2-A] 오답 피드백 정책 (단일 출처)
     모든 오답 경로는 wrongFeedback 하나로 들어온다. 경로 전수:
       직접 베기(cutBlock)  1 베기 one-not-prime · 소수 베기 prime-whole ·
         틀린 칼날 not-divisor/exp-confuse/two-even-prime ·
         관계 오답 gcd-extra/gcd-duplicate/lcm-extra(+not-divisor)
       보스 베기(bossSlice) 위와 같은 코드, kind='boss'
       놓침(exitBlock)      missed · left-composite(GCD) · lcm-missing(LCM)
       보스 시간 초과       missed, kind='boss-timeout' (예전엔 토스트뿐이었다)
     오개념이 아닌 안내(잠긴 칼날·조준 보호·칼날 하락·하트 보호)는 토스트/플로팅
     그대로 둔다 — 개념 설명과 섞지 않는다.
     등급(tier) 정책 — 반복 횟수는 noteMiss가 센 S.wrongSeen이 단일 기준:
       캠페인 직접 오답  첫 회 모달(멈춰 읽기) → 반복은 강한 피드(4.6초·N번째 배지)
         → 카드 뒤 2회 더 틀리고 정답 2회 이상 쌓였거나, 3회 더 틀리거나,
           정답 5회 뒤 재발하면 다시 모달. (예전엔 반복이 토스트/짧은 피드로 약해졌다)
       캠페인 놓침       1~2회 긴 피드(5.6초·최소 2.6초 보장) → 3회째 모달,
         이후 카드 뒤 3회 더 놓치면 재모달. 하트 확정 뒤에 열어 벌을 되돌리지 않는다.
       타임어택·무한     모달 없음(기록 공정성·흐름) — 첫 회 일반 피드, 반복 강한 피드.
       함정 챌린지       모달 없음(실수 1회=종료 규칙) — 강한 피드 + 종료 팝.
     모달을 열 수 없는 상황(다른 오버레이·종료 중)이면 강한 피드로 강등해
     설명이 사라지지 않게 한다. */
  var WRONG_CARD_CODES = {
    'one-not-prime': 1, 'prime-whole': 1, 'two-even-prime': 1, 'not-divisor': 1,
    'exp-confuse': 1, 'gcd-extra': 1, 'gcd-duplicate': 1, 'lcm-extra': 1,
    'missed': 1, 'left-composite': 1, 'lcm-missing': 1
  };
  var WRONG_MISSED_CODES = { 'missed': 1, 'left-composite': 1, 'lcm-missing': 1 };
  function wrongSeenCount(code) {
    return (S && S.wrongSeen && S.wrongSeen[code]) || 0;
  }
  function wrongTier(code) {
    if (!S) return 'feed';
    var seen = wrongSeenCount(code);
    if (S.mode === 'challenge') return 'terminal';
    if (S.mode !== 'campaign') return seen >= 2 ? 'feed-strong' : 'feed';
    var cardSeen = S.wrongCardSeen ? S.wrongCardSeen[code] : undefined;
    var cardAt = S.wrongCardAt ? S.wrongCardAt[code] : undefined;
    if (WRONG_MISSED_CODES[code]) {
      if (seen >= 3 && (cardSeen === undefined || seen - cardSeen >= 3)) return 'modal';
      return 'feed-strong';
    }
    if (cardSeen === undefined) return 'modal';
    if (cardAt !== undefined && S.stat.good - cardAt >= 5) return 'modal';
    if (seen - cardSeen >= 3) return 'modal';
    if (seen - cardSeen >= 2 && cardAt !== undefined && S.stat.good - cardAt >= 2) return 'modal';
    return 'feed-strong';
  }
  /* 모든 오답 경로의 단일 입구. noteMiss 뒤에 불러야 반복 횟수가 맞다. */
  function wrongFeedback(code, b, prime, kind) {
    var tier = wrongTier(code);
    if (tier === 'modal' && maybeWrongCard(code, b, prime, kind)) return 'modal';
    var strong = tier !== 'feed';
    showFeed(code, b, prime, kind, {
      strong: strong, missed: !!WRONG_MISSED_CODES[code], seen: wrongSeenCount(code)
    });
    return strong ? 'feed-strong' : 'feed';
  }
  var WRONG_NEXT = {
    'one-not-prime': '다음엔 1 수정을 베지 말고 그대로 통과시키세요.',
    'prime-whole': '다음엔 금빛 소수 수정을 베지 말고 그대로 통과시키세요.',
    'two-even-prime': '다음엔 2의 거듭제곱을 ×2 칼날로만 베세요.',
    'not-divisor': '다음엔 나누어떨어지는 소수 칼날로 바꿔서 베세요.',
    'exp-confuse': '다음엔 마지막 소수 하나는 남기고, 지수를 펼친 개수보다 하나 적게 같은 칼날로 베세요.',
    'gcd-extra': '다음엔 두 수에 공통으로 들어 있는 소인수만 베세요.',
    'gcd-duplicate': '다음엔 공통 소인수를 더 적은 쪽 개수만큼만 베세요.',
    'lcm-extra': '다음엔 두 수에 나오는 소인수만, 가장 많은 개수까지 베세요.',
    'missed': '다음엔 남은 소인수 개수를 세면서, 바닥에 닿기 전에 베세요.',
    'left-composite': '다음엔 ∩ 공통 소인수를 적은 쪽 개수만큼, 끝까지 베세요.',
    'lcm-missing': '다음엔 ∪ 모든 소인수를 가장 많은 개수까지 모아 베세요.'
  };
  /* [R2-B] 카드 내용 품질 — 일반 문구만으로는 '내가 방금 뭘 틀렸는지'가 안 보인다.
     · wrongContext: 원래 수·이미 벤 소인수·지금 남은 수·시도한 칼날을 한 줄로.
     · wrongWhy: 지금 숫자로 왜 틀렸는지. data.js의 일반 규칙(note)은 그 아래에 둔다.
     · wrongNextText: 재개 직후 같은 수정/방패에 할 다음 행동(숫자 포함).
     피드(feedContext)와 달리 카드는 일시정지 상태라 이만큼 읽을 시간이 있다. */
  function wrongFacts(b, kind) {
    /* [R12] 보스 시간 초과(boss-timeout) 카드도 보스 방패 정보를 보여 준다 —
       예전에는 boss만 찾아 보스 정보가 비었고 맥락 줄이 '원래 수 0에 ×0'으로 나왔다 */
    var boss = ((kind === 'boss' || kind === 'boss-timeout') && S && S.boss && S.boss.cur) ? S.boss : null;
    var f = boss ? boss.cur : null;
    var relKind = (b && b.kind !== 'plain') ? b.kind : (f && f.kind !== 'factor' ? f.kind : '');
    return {
      boss: boss, f: f, relKind: relKind,
      a: relKind ? (b ? b.a : f.a) : 0,
      b2: relKind ? (b ? b.b : f.b) : 0,
      fa: relKind ? (b ? (b.fa || D.factorize(b.a).f) : D.factorize(f.a).f) : null,
      fb: relKind ? (b ? (b.fb || D.factorize(b.b).f) : D.factorize(f.b).f) : null,
      chain: b ? (b.chain || []) : (boss ? (boss.chain || []) : []),
      need: b ? b.need : (boss ? boss.need : null),
      n: b ? b.n : (boss ? boss.remaining : 0),
      orig: b ? b.orig : (f ? f.target : 0),
      fmap: b ? b.f : (boss ? boss.need : null)
    };
  }
  function wrongContext(code, b, prime, kind) {
    var t = wrongFacts(b, kind);
    if (code === 'one-not-prime') return '1 수정에 ×' + prime + ' 칼날로 벴어요';
    if (code === 'prime-whole' && b) return '금빛 소수 수정 ' + b.n + '에 ×' + prime + ' 칼날로 벴어요';
    /* [R12] 놓침·시간 초과 카드는 시도한 칼날이 없다 — 예전에는 prime이 비어
       '×undefined 칼날로 벴어요' / '원래 수 0'이 그대로 나왔다 */
    if (kind === 'boss-timeout' && t.boss) {
      var bf = t.boss.cur;
      return bf.kind === 'factor'
        ? '보스 방패 남은 수 ' + t.boss.remaining + josaEul(t.boss.remaining) + ' 제한 시간 안에 베지 못했어요'
        : relLabel(bf.kind, bf.a, bf.b) + ' 보스 방패 — 제한 시간 안에 남은 소인수 ' + needCount(t.boss.need) + '개를 베지 못했어요';
    }
    if (WRONG_MISSED_CODES[code] || !prime) {
      if (t.relKind) {
        return relLabel(t.relKind, t.a, t.b2) + (t.boss ? ' 보스 방패' : ' 수정') + ' · ' +
          (t.chain.length ? '이미 모은 소인수 ' + t.chain.join('×') : '아직 모은 소인수 없음') +
          ' · ' + (t.boss ? '시간 안에' : '바닥에 떨어뜨려') + ' 놓쳤어요';
      }
      var mhead = (t.boss ? '보스 방패' : '수정') + ' 원래 수 ' + t.orig;
      return t.chain.length
        ? mhead + ' · 이미 벤 소인수 ' + t.chain.join('×') + ' · 지금 남은 수 ' + t.n + josaEul(t.n) + ' 놓쳤어요'
        : mhead + josaEul(t.orig) + ' 끝까지 베지 못하고 놓쳤어요';
    }
    if (t.relKind) {
      return relLabel(t.relKind, t.a, t.b2) + (t.boss ? ' 보스 방패' : ' 수정') + ' · ' +
        (t.chain.length ? '이미 모은 소인수 ' + t.chain.join('×') : '아직 모은 소인수 없음') +
        ' · ×' + prime + ' 칼날로 벴어요';
    }
    var head = (t.boss ? '보스 방패' : '수정') + ' 원래 수 ' + t.orig;
    return t.chain.length
      ? head + ' · 이미 벤 소인수 ' + t.chain.join('×') + ' · 지금 남은 수 ' + t.n + '에 ×' + prime + ' 칼날로 벴어요'
      : head + '에 ×' + prime + ' 칼날로 벴어요 (아직 벤 소인수 없음)';
  }
  function wrongWhy(code, b, prime, kind) {
    var t = wrongFacts(b, kind), n = t.n;
    if (code === 'one-not-prime') {
      return '1의 약수는 1 하나뿐이라 소수(약수 2개)도 합성수(약수 3개 이상)도 아니에요. ×' + prime + ' 칼날로 베어도 쪼갤 소인수가 없어요.';
    }
    if (code === 'prime-whole' && b) {
      if (prime === b.n) {
        return b.n + josaEun(b.n) + ' 1과 ' + b.n + josaRo(b.n) + '만 나뉘는 소수예요. 자기 자신으로 나누면 1이 되지만, 소인수분해에서는 소수 자체가 소인수라 이 수정은 베지 않는 게 규칙이에요.';
      }
      return b.n + josaEun(b.n) + ' 1과 ' + b.n + josaRo(b.n) + '만 나뉘는 소수예요. ×' + prime + josaRo(prime) + '도 ' + b.n + '÷' + prime +
        ' 나머지 ' + (b.n % prime) + (numTail(b.n % prime) ? '이라' : '라') + ' 나누어떨어지지 않고, 어떤 칼날로도 더 쪼갤 수 없어요.';
    }
    if (t.relKind && prime) {
      var ca = countIn(t.fa, prime), cb = countIn(t.fb, prime);
      var cut = t.chain.filter(function (q) { return q === prime; }).length;
      var ko = relMeta(t.relKind).ko;
      if (ca === 0 && cb === 0) {
        return '×' + prime + josaEun(prime) + ' ' + t.a + '에도 ' + t.b2 + '에도 들어 있지 않아요(개수 0개·0개). ' + ko + '에 넣을 소인수가 아니에요.';
      }
      if (code === 'gcd-extra') {
        var only = ca > 0 ? t.a : t.b2, other = ca > 0 ? t.b2 : t.a;
        return '×' + prime + josaEun(prime) + ' ' + only + '에만 들어 있고 ' + other + '에는 없어요. 최대공약수는 두 수에 공통으로 들어 있는 소인수만 써요.';
      }
      if (code === 'gcd-duplicate') {
        return '×' + prime + josaEun(prime) + ' ' + t.a + '에 ' + ca + '개, ' + t.b2 + '에 ' + cb + '개라 공통으로는 더 적은 쪽인 ' +
          Math.min(ca, cb) + '개까지만 써요. 이미 ' + cut + '개를 모아서 더 베면 최대공약수를 넘어요.';
      }
      if (code === 'lcm-extra') {
        return '×' + prime + josaEun(prime) + ' ' + t.a + '에 ' + ca + '개, ' + t.b2 + '에 ' + cb + '개라 더 많은 쪽인 ' +
          Math.max(ca, cb) + '개까지만 써요. 이미 ' + cut + '개를 모아서 더 넣으면 최소공배수보다 커져요.';
      }
      return '×' + prime + josaEun(prime) + ' 지금 이 ' + ko + '에 더 쓸 수 없어요.';
    }
    if (code === 'exp-confuse' && t.fmap) {
      var bases = Object.keys(t.fmap).map(Number).filter(function (q) { return t.fmap[q] === prime; });
      var shown = bases.map(function (q) { return q + D.sup(prime); }).join('와 ');
      return (shown ? shown + '의 ' : '') + '지수 ' + prime + josaEun(prime) + ' "밑수를 ' + prime +
        '번 곱하기"라는 뜻이지 ×' + prime + ' 칼날이 아니에요. 지금 남은 수 ' + n + josaEun(n) + ' ×' + prime +
        josaRo(prime) + ' 나누면 나머지 ' + (n % prime) + (numTail(n % prime) ? '이라' : '라') + ' 나누어떨어지지도 않아요.';
    }
    if (code === 'two-even-prime') {
      return '지금 남은 수 ' + n + josaEun(n) + ' 2만 곱해서 만든 수라 소인수가 2뿐이에요. 홀수인 ×' + prime +
        josaRo(prime) + '는 ' + n + '÷' + prime + ' 나머지 ' + (n % prime) + (numTail(n % prime) ? '이라' : '라') + ' 나누어떨어지지 않아요.';
    }
    if (n && prime) {
      return '×' + prime + josaEun(prime) + ' 지금 남은 수 ' + n + '의 소인수가 아니에요. ' + n + '÷' + prime + '=' +
        Math.floor(n / prime) + ' 나머지 ' + (n % prime) + '로, 나머지가 생기면 소인수분해에 쓸 수 없어요.';
    }
    return '';
  }
  function wrongNextText(code, b, prime, kind) {
    var t = wrongFacts(b, kind), n = t.n;
    var stay = t.boss ? '보스 방패가' : '수정이';
    if (code === 'one-not-prime') {
      return '다음 1 수정은 어떤 칼날로도 베지 말고 그대로 통과시키세요. 칼날은 합성수 수정에만 써요.';
    }
    if (code === 'prime-whole' && b) {
      return '재개하면 소수 수정 ' + b.n + josaIga(b.n) + ' 그대로 남아 있어요. 칼날을 바꿔도 베지 말고 그대로 통과시키세요.';
    }
    /* [R12] 놓침·시간 초과는 시도한 칼날이 없다 — 예전에는 관계 수정 놓침 카드가
       '×undefined을 더 쓰지 말고'로 나왔다 */
    if (kind === 'boss-timeout' && t.boss) {
      return '제한 시간이 다시 찼어요 — 남은 소인수 ' + needCount(t.need) + '개를 시간 안에 모두 베세요.';
    }
    if (WRONG_MISSED_CODES[code] || !prime) return WRONG_NEXT[code] || '';
    if (t.relKind) {
      return '재개하면 같은 ' + relLabel(t.relKind, t.a, t.b2) + ' ' + stay + ' 남아 있어요. ×' + prime + josaEun(prime) + ' 더 쓰지 말고, ' +
        (t.relKind === 'gcd' ? '두 수에 공통으로 들어 있는 소인수만' : '두 수에 나오는 소인수를 많은 쪽 개수까지만') +
        ' 골라 베세요. 남은 소인수는 ' + needCount(t.need) + '개예요.';
    }
    if (code === 'exp-confuse' && t.fmap) {
      var bases = Object.keys(t.fmap).map(Number).filter(function (q) { return t.fmap[q] === prime; });
      return '재개하면 남은 수 ' + n + ' ' + stay + ' 그대로 있어요. 지수가 아니라 밑수 ×' + bases.join('·×') +
        ' 칼날로 반복해서 베세요. ' + (t.boss ? '마지막 소인수까지 베면 방패가 깨져요.' : '마지막 소수는 베지 않아도 확정돼요.');
    }
    if (code === 'two-even-prime') {
      return '재개하면 남은 수 ' + n + ' ' + stay + ' 그대로 있어요. ×2 칼날로만 반복해서 베세요. ' +
        (t.boss ? '마지막 소인수까지 베면 방패가 깨져요.' : '마지막 2는 베지 않아도 확정돼요.');
    }
    if (n && prime) {
      return '재개하면 남은 수 ' + n + ' ' + stay + ' 그대로 있어요. ×' + prime + josaEun(prime) +
        ' 빼고, 짝수인지·자리합이 3의 배수인지·끝자리가 0이나 5인지부터 확인해서 나누어떨어지는(나머지 0인) 칼날로만 베세요.';
    }
    return WRONG_NEXT[code] || '';
  }
  /* [R2-B] 스크롤 영역 아래에 설명이 더 있으면 힌트를 띄운다(버튼은 고정). */
  function updateWrongScroll() {
    if (!el.wrongScroll || !el.wrongMore) return;
    var sc = el.wrongScroll;
    var more = sc.scrollHeight - sc.scrollTop - sc.clientHeight > 8;
    el.wrongMore.classList.toggle('on', more);
  }
  function shouldWrongCard(code) {
    if (!S || S.done || screen !== 'play' || wrongState || paused || helpOpen) return false;
    if (S.mode !== 'campaign') return false;
    if (!WRONG_CARD_CODES[code]) return false;
    if (!el.wrong || !el.wrongOk) return false;
    return true;   /* [R2-A] 언제 여는지는 wrongTier가 정한다 */
  }
  /* 카드를 열었으면 true. 열지 않으면 호출 쪽이 기존 피드/토스트를 그대로 쓴다. */
  function maybeWrongCard(code, b, prime, kind) {
    if (!shouldWrongCard(code)) return false;
    var m = MISS[code] || { label: code, note: '' };
    var bto = kind === 'boss-timeout';   /* [R12] 시간 초과 카드는 제목·규칙을 시간 초과에 맞게 */
    var mLabel = bto ? '보스 제한 시간 초과' : m.label;
    var mNote = bto ? '제한 시간이 다 되면 시간만 다시 차고 방패는 그대로 남아요. 남은 소인수를 시간 안에 모두 베세요.' : m.note;
    if (!S.wrongCardAt) S.wrongCardAt = {};
    if (!S.wrongCardSeen) S.wrongCardSeen = {};
    S.wrongCardAt[code] = S.stat.good;
    S.wrongCardSeen[code] = wrongSeenCount(code);
    hideFeed();
    wrongReturnFocus = document.activeElement;   /* [R2-C] 재개 때 원래 자리로 포커스 복원 */
    if (stroke) strokeEnd(true);   /* [R2-C] 함정 전까지 벤 연속 베기 보너스(절반)는 정산하고 끊는다 */
    if (el.cv) el.cv.classList.remove('grabbing');
    /* [R2-A] 반복 모달은 같은 실수임을 먼저 알린다 — 처음 보는 카드처럼 읽히지 않게 */
    var seenN = wrongSeenCount(code);
    el.wrongK.textContent = (seenN >= 2 ? '잠깐 · 같은 실수 ' + seenN + '번째' : '잠깐 · 오개념 확인') +
      (kind === 'boss' || kind === 'boss-timeout' ? ' · 보스' : '');
    el.wrongTitle.textContent = mLabel;
    /* [R2-B] 맥락(내가 한 베기) → 왜 틀렸는지(지금 숫자) → 규칙(data.js) → 과정 → 다음 행동 */
    el.wrongQ.textContent = wrongContext(code, b, prime, kind);
    var hintOnly = seenN <= 1;   /* 1차: 힌트→재시도, 재발: 정답 과정 공개 */
    var why = wrongWhy(code, b, prime, kind);
    el.wrongNote.innerHTML = hintOnly
      ? '<span class="wn-rule"><b>힌트</b> ' + (mNote || '규칙을 떠올려 다시 베어 보세요.') + '</span>'
      : (why
        ? '<span class="wn-why"><b>왜 틀렸나요?</b> ' + why + '</span>' +
          (mNote ? '<span class="wn-rule"><b>규칙</b> ' + mNote + '</span>' : '')
        : mNote);
    if (el.wrongWork) el.wrongWork.innerHTML = hintOnly ? '' : wrongWork(code, b, prime, kind);
    el.wrongNext.textContent = hintOnly ? '확인하고 같은 수정을 다시 베어 보세요.' : wrongNextText(code, b, prime, kind);
    clsSet(el.wrong, 'counting', false);
    clsSet(el.wrong, 'on', true);
    /* [R2-B] 이전 카드의 스크롤 위치가 남지 않게 맨 위부터 읽힌다 */
    if (el.wrongScroll) {
      el.wrongScroll.scrollTop = 0;
      el.wrongScroll.onscroll = updateWrongScroll;
      updateWrongScroll();
    }
    wrongState = 'card';
    syncModalFreeze();   /* [R2-C] 배경 inert + 강제 동결 기록 */
    /* [D2] 오답음은 mistakeFx·shieldHit에서 이미 울렸다 — 카드가 열리며 warn을 겹치지 않는다 */
    if (SFX.bgm) SFX.bgm('pause');
    try { el.wrongOk.focus(); } catch (e) {}
    return true;
  }
  function confirmWrongCard() {
    if (wrongState !== 'card') return;   /* pointerdown+click·Enter 중복 호출은 여기서 걸러진다 */
    wrongState = 'count';
    wrongCount = 3;
    clsSet(el.wrong, 'counting', true);
    focusEl(el.wrongCount);   /* [R2-C] 숨겨진 확인 버튼에 포커스를 남기지 않는다(숫자는 aria-live) */
    showWrongCount();
    clearTimeout(wrongTimer);
    wrongTimer = setTimeout(tickWrongCount, 700);
  }
  function showWrongCount() {
    if (!el.wrongCount) return;
    el.wrongCount.textContent = String(wrongCount);
    el.wrongCount.classList.remove('tick');
    void el.wrongCount.offsetWidth;
    el.wrongCount.classList.add('tick');
    SFX.play('countdown', { n: wrongCount });   /* [R2-C] audio는 n이 작을수록 높은 음 — 3→2→1로 갈수록 높아지게 */
  }
  function tickWrongCount() {
    if (wrongState !== 'count') return;
    /* [R5-E] hidden만이 아니라 창 포커스 상실(Alt+Tab) 중에도 카운트다운을
       미룬다 — 예전에는 다른 창을 보는 사이 재개돼 수정이 떨어졌다 */
    if (document.hidden || windowBlurred) { wrongTimer = setTimeout(tickWrongCount, 300); return; }
    wrongCount--;
    if (wrongCount > 0) {
      showWrongCount();
      wrongTimer = setTimeout(tickWrongCount, 700);
      return;
    }
    closeWrongCard();
    last = 0;   /* 멈춘 동안의 dt가 한꺼번에 들어오지 않게 */
    if (SFX.bgm && screen === 'play' && !paused && !helpOpen) SFX.bgm('resume');
  }
  function closeWrongCard() {
    clearTimeout(wrongTimer);
    wrongTimer = null;
    wrongState = '';
    wrongCount = 0;
    clsSet(el.wrong, 'on', false); clsSet(el.wrong, 'counting', false);
    syncModalFreeze();   /* [R2-C] inert 해제·마감 이동·재개 램프(강제 동결이라 항상) */
    /* [R2-C] 플레이로 돌아갈 때만 원래 포커스로 복원한다. 화면 전환으로 닫힌 경우
       (show 경유)는 복원하지 않고, 숨겨진 카드 안에 남은 포커스만 걷어낸다 */
    var back = (screen === 'play' && wrongReturnFocus && wrongReturnFocus !== el.wrongOk &&
      document.contains(wrongReturnFocus) &&
      wrongReturnFocus.getClientRects && wrongReturnFocus.getClientRects().length)
      ? wrongReturnFocus : null;
    wrongReturnFocus = null;
    if (back) restoreFocusToGame(back);   /* [R5-D] Enter=베기로 복귀 */
    else if (el.wrong && document.activeElement && el.wrong.contains(document.activeElement)) {
      try { document.activeElement.blur(); } catch (e) {}
    }
  }
  /* [R1-A] 토스트 큐·레인 — 원인 셋을 한곳에서 고친다.
     (1) 단일 슬롯 덮어쓰기: 칼날 하락 토스트 직후 보스 시간 토스트가 오면
         앞 문구가 읽히기도 전에 사라졌다. 이제 FIFO 큐(대기 최대 2개)로
         순서대로 보여 주고, 같은 문구 반복(잠긴 칼날 연타 등)은 합친다.
     (2) 위치: 뷰포트 기준 고정값(bottom +108/92/56px 추측)이라 기기마다
         칼날 바·힌트 줄을 덮거나, 비플레이에서는 top:92px로 점프해 타이틀
         안내를 가렸다. 이제 플레이 중에는 캔버스(wrap) 하단 안쪽 레인에
         실측 앵커하고(프롬프트 안내줄·피드 카드·보스 사슬 패널과 겹치지
         않게 클램프), 그 외 화면에서는 하단 레인에 띄운다.
     (3) 잔류: 토스트는 화면 밖 고정 요소라 홈으로 나가도 타이머가 끝날
         때까지 남았다. 이제 항목마다 소유 화면·판(S)을 기록해, 화면이나
         판이 바뀌면 현재·대기 항목을 모두 버린다. 전환 정리 코드가 토스트
         요소를 직접 지운 경우(외부 정리)도 감지해 큐를 리셋하므로, 큐가
         영영 막히는 일이 없다. 일시정지·도움말·오답 카드 뒤에서는 수명을
         멈춰, 가려진 채 만료되지 않게 한다. */
  var TOAST_MAX_PEND = 2, TOAST_FRESH_MS = 6000;
  var toastQ = [], toastCur = null, toastQT = null, toastHeld = false;
  var toastWatch = false, toastTickT = null, toastAnchorKey = '';
  function overlayOpen() { return !!(paused || helpOpen || wrongState); }
  function toastOwnerOk(it) { return !!it && it.ownerScreen === screen && it.ownerRun === S; }
  function toastDuration(msg, ms) {
    var want = fin(ms, 1800) || 1800;
    var read = 900 + String(msg).length * 45;   /* 긴 안내문은 글자 수만큼 읽을 시간을 보장 */
    return clamp(Math.max(want, read), 1100, 3200);
  }
  function toastLaneClear() {
    toastAnchorKey = '';
    if (!el.toast) return;
    el.toast.removeAttribute('data-lane');
    el.toast.style.removeProperty('--toast-x');
    el.toast.style.removeProperty('--toast-bottom');
    el.toast.style.removeProperty('--toast-w');
  }
  function toastAnchor() {
    if (!el.toast || !toastCur) return;
    var vh = global.innerHeight || 0;
    if (toastCur.ownerScreen === 'play' && screen === 'play' && el.wrap && vh > 0) {
      var r = el.wrap.getBoundingClientRect();
      if (r.width > 40 && r.height > 40) {
        var x = Math.round(r.left + r.width / 2);
        var w = Math.round(Math.min(460, r.width - 16));
        var key0 = 'play|' + x + '|' + w;
        if (toastAnchorKey.indexOf(key0) !== 0) {
          el.toast.setAttribute('data-lane', 'play');
          el.toast.style.setProperty('--toast-x', x + 'px');
          el.toast.style.setProperty('--toast-w', w + 'px');
        }
        var lift = 10;   /* 캔버스 하단 안쪽 — 칼날 바·힌트 줄 위로 내려가지 않는다 */
        if (S && S.phase === 'boss' && S.chainFx && H >= 340) {
          lift += chainPillH(S.chainFx) + 10;   /* [R4-A] 보스 사슬 패널(하단) 위로 비킨다 — 높이<340은 접힘(R10) */
        }
        var bottom = vh - r.bottom + lift;
        var th = el.toast.offsetHeight || 40;
        /* 스테이지 안내줄(프롬프트)과 피드 카드 아래로만 — 윗변이 그 선을 넘지 않게 */
        if (el.prompt) {
          var pr = el.prompt.getBoundingClientRect();
          bottom = Math.min(bottom, vh - (pr.bottom + 6) - th);
        }
        if (el.feed && el.feed.classList.contains('on')) {
          var fr = el.feed.getBoundingClientRect();
          if (fr.height > 0) bottom = Math.min(bottom, vh - (fr.bottom + 6) - th);
        }
        bottom = Math.round(Math.max(8, bottom));
        var key = key0 + '|' + bottom;
        if (key !== toastAnchorKey) {
          toastAnchorKey = key;
          el.toast.style.setProperty('--toast-bottom', bottom + 'px');
        }
        return;
      }
    }
    if (toastAnchorKey !== 'global') {
      toastLaneClear();
      toastAnchorKey = 'global';
      el.toast.setAttribute('data-lane', 'global');
    }
  }
  function toastHide() {
    clearTimeout(toastT); toastT = null;
    clearTimeout(toastQT); toastQT = null;
    if (el.toast) { clsSet(el.toast, 'show', false); el.toast.textContent = ''; }
    toastLaneClear();
  }
  function toastTickStop() {
    if (toastTickT) { clearInterval(toastTickT); toastTickT = null; }
  }
  function toastReset() {
    toastCur = null; toastQ = []; toastHeld = false;
    toastHide();
    toastTickStop();
  }
  function toastSweep() {
    /* 외부 정리 감지 — 전환 코드가 요소를 직접 지웠으면 큐 상태도 함께 버린다 */
    if (toastCur && !toastHeld && el.toast &&
        !el.toast.classList.contains('show') && !el.toast.textContent) {
      toastReset();
      return;
    }
    toastQ = toastQ.filter(toastOwnerOk);
    if (toastCur && !toastOwnerOk(toastCur)) {
      toastCur = null; toastHeld = false;
      clearTimeout(toastQT); toastQT = null;
      if (el.toast) { clsSet(el.toast, 'show', false); el.toast.textContent = ''; }
      toastLaneClear();
      toastPromote();
    }
  }
  function toastExpire() {
    toastQT = null;
    toastCur = null;
    toastPromote();
  }
  function toastPromote() {
    /* 현재 토스트가 떠 있으면 만료 타이머를 건드리지 않는다 — 대기 투입 때마다
       승격을 시도하는데, 여기서 타이머를 지우면 현재 토스트가 영영 안 끝난다 */
    if (toastCur || toastHeld || overlayOpen()) return;
    clearTimeout(toastQT); toastQT = null;
    var now = Date.now();
    while (toastQ.length && (!toastOwnerOk(toastQ[0]) || now - toastQ[0].at > TOAST_FRESH_MS)) {
      toastQ.shift();   /* 화면·판이 바뀌었거나 너무 오래 기다린 항목은 버린다 */
    }
    if (!toastQ.length) { toastHide(); toastTickStop(); return; }
    toastCur = toastQ.shift();
    toastCur.shownAt = now;
    toastCur.endsAt = now + toastCur.ms;
    toastPaint(toastCur.msg, toastCur.ms + 140);   /* 숨김 타이머보다 큐 승격이 먼저 오게 */
    toastAnchor();
    toastQT = setTimeout(toastExpire, toastCur.ms);
    toastTickStart();
  }
  function toastReschedule(remaining) {
    if (!toastCur || toastHeld) return;
    remaining = Math.max(300, remaining);
    toastCur.endsAt = Date.now() + remaining;
    clearTimeout(toastQT);
    toastQT = setTimeout(toastExpire, remaining);
    clearTimeout(toastT);
    toastT = setTimeout(function () { clsSet(el.toast, 'show', false); }, remaining + 140);
  }
  function toastHold() {
    if (!toastCur || toastHeld) return;
    toastHeld = true;
    toastCur.remainMs = Math.max(600, (toastCur.endsAt || Date.now()) - Date.now());
    clearTimeout(toastQT); toastQT = null;
    clearTimeout(toastT); toastT = null;
    clsSet(el.toast, 'show', false);   /* 문구는 남겨 외부 정리와 구분한다 */
  }
  function toastResume() {
    if (!toastHeld) { toastPromote(); return; }   /* 오버레이 중 투입된 대기분 승격 */
    toastHeld = false;
    if (!toastCur) { toastPromote(); return; }
    if (!toastOwnerOk(toastCur)) { toastSweep(); return; }
    var remain = Math.max(600, toastCur.remainMs || 600);
    toastCur.shownAt = Date.now();
    toastCur.endsAt = Date.now() + remain;
    toastPaint(toastCur.msg, remain + 140);
    toastAnchor();
    clearTimeout(toastQT);
    toastQT = setTimeout(toastExpire, remain);
    toastTickStart();
  }
  /* [R6] 토스트·피드 상태 동기화의 단일 경로 — 300ms 틱·MutationObserver가 같은
     일을 한다. 이 함수는 관찰 대상(class)에 값이 같은 쓰기를 하지 않는다(clsSet). */
  function watchSync() {
    toastSweep();
    if (feedCur && (screen !== 'play' || feedCur.ownerRun !== S)) hideFeed();
    if (overlayOpen()) { toastHold(); feedHold(); }
    else { toastResume(); feedResume(); }
  }
  /* [R6] 되먹임 폭주 차단 — 감시 콜백은 마이크로태스크로 다시 예약되므로,
     어떤 경로로든 콜백이 관찰 대상 class를 다시 건드리면 그 자리에서 화면이
     멈춘다. 값 비교(clsSet)로 원인은 없앴고, 여기서는 초당 횟수를 제한해
     앞으로 같은 형태의 실수가 들어와도 프리즈 대신 '동기화 지연'으로 끝나게 한다. */
  var watchN = 0, watchSec = 0;
  function watchNotify() {
    var sec = Math.floor(Date.now() / 1000);
    if (sec !== watchSec) { watchSec = sec; watchN = 0; }
    if (++watchN > 30) return;   /* 같은 초 30회 초과 = 자기 되먹임 → 이번 초는 건너뛴다 */
    watchSync();
  }
  function toastTickStart() {
    if (toastTickT) return;
    toastTickT = setInterval(function () {
      watchSync();
      if (toastCur && !toastHeld) toastAnchor();   /* 보스 사슬 등장·회전 시 레인 재앵커 */
      if (!toastCur && !toastQ.length && !feedCur && !feedPend) toastTickStop();
    }, 300);
  }
  function toastEnsureWatch() {
    if (toastWatch || !el.toast) return;
    toastWatch = true;
    global.addEventListener('resize', toastAnchor);
    if (global.visualViewport) global.visualViewport.addEventListener('resize', toastAnchor);
    if (!global.MutationObserver) return;   /* 감시 불가 환경에서는 틱·투입 시점 스윕이 맡는다 */
    var obs = new global.MutationObserver(function () { watchNotify(); });
    obs.observe(el.toast, { attributes: true, attributeFilter: ['class'] });
    if (document.body) obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    (el.screens || []).forEach(function (sc) {
      obs.observe(sc, { attributes: true, attributeFilter: ['class'] });
    });
    [el.pause, el.help, el.wrong].forEach(function (ov) {
      if (ov) obs.observe(ov, { attributes: true, attributeFilter: ['class'] });
    });
  }
  function toast(msg, ms) {
    if (!el.toast || !msg) return;
    toastEnsureWatch();
    toastSweep();   /* 전환 직후 첫 투입이면 옛 큐부터 걷어낸다 */
    var item = { msg: String(msg), ms: toastDuration(msg, ms), at: Date.now(),
      ownerScreen: screen, ownerRun: S };
    if (toastCur && toastCur.msg === item.msg && toastOwnerOk(toastCur)) {
      var remain = toastHeld ? (toastCur.remainMs || 0) : (toastCur.endsAt - Date.now());
      if (item.ms > remain) {
        if (toastHeld) toastCur.remainMs = item.ms;
        else toastReschedule(item.ms);
      }
      return;   /* 같은 문구 반복은 새로 쌓지 않고 수명만 연장 */
    }
    for (var i = 0; i < toastQ.length; i++) {
      if (toastQ[i].msg === item.msg) { toastQ.splice(i, 1); break; }
    }
    toastQ.push(item);
    while (toastQ.length > TOAST_MAX_PEND) toastQ.shift();   /* 오래된 대기부터 버린다 */
    if (toastCur && !toastHeld) {
      var shown = Date.now() - toastCur.shownAt;
      var left = toastCur.endsAt - Date.now();
      if (shown >= 800 && left > 1500) toastReschedule(1500);   /* 대기가 있으면 현재를 조금 줄인다 */
    }
    toastTickStart();   /* 오버레이 중 투입이어도 닫힘을 틱이 잡아 승격한다 */
    toastPromote();
  }
  var toastT = null;
  function toastPaint(msg, ms) {
    if (!el.toast) return;
    el.toast.textContent = msg;
    clsSet(el.toast, 'show', true);
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastT = null; clsSet(el.toast, 'show', false); }, ms || 1800);
  }

  /* -------------------------------------------------------------- help 시트 */
  function helpRow(k, v) {
    return '<div class="help-row"><span>' + k + '</span><kbd>' + v + '</kbd></div>';
  }
  function fillHelp() {
    /* [B4] 여는 화면 기준으로 맥락을 정한다 — 타이틀에서 지난 판의 모드·오개념이
       그대로 보이거나, 타임어택 도움말에 스테이지 가이드가 섞이지 않게 */
    var inRun = screen === 'play' && !!S;
    var inIntro = screen === 'intro' && !!S && S.mode === 'campaign';
    var mode = inRun ? S.mode : 'campaign';
    var stIdx = (inRun || inIntro) && S.stage ? S.stageIdx : clamp(progStage() || 0, 0, 4);
    var st = (inRun || inIntro) && S.stage ? S.stage : D.STAGES[stIdx];
    if (el.helpSub) {
      el.helpSub.textContent = inRun
        ? (paused ? '일시정지 중이에요 — 도움말을 닫으면 일시정지 화면으로 돌아갑니다.'
                  : '게임이 멈춰 있어요 — 천천히 읽어도 수정이 떨어지지 않습니다.')
        : (inIntro ? '출격 전이에요 — 학습 목표와 조작을 확인하고 닫으면 인트로로 돌아갑니다.'
                   : (isFirstPlay()
                       ? '처음이라면 맨 위 30초 순서부터 보세요. 마우스·터치·키보드 모두 가능합니다.'
                       : '위 목차에서 필요한 절로 바로 이동할 수 있어요. 마우스·터치·키보드 모두 가능합니다.')); /* [R5-A] */
    }
    if (el.helpStageH) el.helpStageH.textContent =
      mode !== 'campaign' ? '지금 모드' : (inIntro ? '출격할 스테이지' : (inRun ? '지금 스테이지'
        /* [R5-A] 완주 뒤 타이틀 도움말이 ⑤를 '다음 스테이지'라 부르던 것 */
        : (progCleared() ? '복습 스테이지' : (stIdx > 0 ? '다음 스테이지' : '첫 스테이지'))));
    /* [R5-A] 닫기 버튼이 돌아갈 곳을 말하게 */
    if (el.helpClose) el.helpClose.textContent = inRun
      ? (paused ? '알겠어요 · 일시정지로' : '알겠어요 · 게임 계속하기')
      : (inIntro ? '알겠어요 · 인트로로'
        : (screen === 'clear' ? '알겠어요 · 클리어로'
          : (screen === 'report' ? '알겠어요 · 리포트로' : '알겠어요 · 타이틀로')));
    el.helpStageName.textContent = mode !== 'campaign' ? modeLabel(mode) : st.badge + ' ' + st.name;
    if (mode !== 'campaign') {
      /* [A4+B4] 목표는 MODE_GOALS(B4), 규칙·등급 기준은 MODE_GUIDE(A4) 단일 출처로
         보여준다. B4 행 중 A4 개념·행과 겹치는 규칙(놓침·웨이브·실수 등)은 빼고,
         A4에 없는 행(제한 시간·틀린 칼날·라운드·추천 순서)만 덧붙여 중복을 피한다 */
      var mg = MODE_GUIDE[mode], bg = MODE_GOALS[mode];
      var extra = bg.rows.filter(function (r) {
        if (mg.rows.some(function (x) { return x[0] === r[0]; })) return false;   /* [R12] mg.rows가 이미 말한 행은 중복 제거 */
        return ['제한 시간', '틀린 칼날', '라운드', '추천 순서'].indexOf(r[0]) >= 0;
      });
      el.helpStageRows.innerHTML = '<div class="help-goal"><b>목표</b> · ' + bg.goal + '</div>' +
        '<div class="help-concept">' + mg.concept + '</div>' +
        mg.rows.concat(extra).map(function (r) { return helpRow(r[0], r[1]); }).join('');
    } else {
      /* [B4] 캠페인만 학습 목표·스스로 확인 + 스테이지 가이드를 보여준다 */
      var g = STAGE_GOALS[stIdx] || STAGE_GOALS[0];
      el.helpStageRows.innerHTML =
        '<div class="help-goal"><b>🎯 학습 목표</b> · ' + g.goal +
        '<span><b>스스로 확인</b> · ' + g.check + '</span></div>' +
        '<div class="help-concept">' + st.concept + '</div>' +
        st.guide.map(function (r) { return helpRow(r[0], r[1]); }).join('');
    }

    if (el.helpBlades) {
      var allowed = inRun ? S.blades : st.blades;
      el.helpBlades.innerHTML = D.PRIMES.map(function (p) {
        var b = D.BLADES[p];
        var lock = allowed.indexOf(p) < 0
          ? ' <small class="locked">' + (p === 11 ? '③에서 해금' : '아직 잠김') + '</small>' : '';
        return helpRow('<i class="bl-dot" style="background:' + b.col + '"></i>×' + p + lock, b.tip);
      }).join('');
    }
    /* [R5-A] 스테이지에서 잠긴 ×11도 바로 도전 모드에서는 처음부터 쓴다 —
       타이틀 도움말만 보고 모드에 들어갔다가 처음 보는 칼날에 놀라지 않게 */
    if (el.helpBladeNote) {
      el.helpBladeNote.textContent = mode !== 'campaign'
        ? '이 모드에서는 칼날 5종(×2·×3·×5·×7·×11)을 모두 써요.'
        : '바로 도전 모드(타임어택·무한·함정)에서는 스테이지 해금과 상관없이 칼날 5종을 모두 써요.';
    }
    var missMap = inRun ? S.stat.misses : (save.misses || {});
    if (el.helpMissH) el.helpMissH.textContent = inRun
      ? '이번 판 오개념 — 놓쳤으면 여기서 다시' : '지금까지 놓친 개념 — 다시 짚어 보기';
    var misses = Object.keys(missMap).sort(function (a, b) { return missMap[b] - missMap[a]; });
    if (!el.helpMiss) return;
    if (!misses.length) {
      el.helpMiss.innerHTML = '<div class="help-row"><span>' +
        (inRun ? '아직 없어요 — 여기에 놓친 개념이 쌓입니다' : '아직 기록이 없어요 — 플레이하면 여기에 쌓입니다') +
        '</span></div>';
    } else {
      el.helpMiss.innerHTML = misses.slice(0, 4).map(function (code) {
        var m = MISS[code] || { label: code, note: '' };
        /* [R3] MISS 노트 일부는 <b>강조</b> 태그를 품는다 — escHtml만 하면 도움말에
           '&lt;b&gt;'가 글자로 보이므로(Phase B-2 회귀) 태그를 벗긴 뒤 이스케이프한다 */
        return '<div class="help-row"><span>' + escHtml(m.label) + '<br><small>' + escHtml(stripTags(m.note)) + '</small></span><kbd>' + escHtml(missMap[code]) + '회</kbd></div>';
      }).join('');
    }
  }
  function openHelp() {
    if (wrongState || helpOpen) return;
    helpOpen = true;
    helpReturnFocus = document.activeElement;
    fillHelp();
    clsSet(el.help, 'on', true);
    syncModalFreeze();   /* [R2-C] 배경 inert + 동결 시작(일시정지 위에 겹치면 시작 시각 유지) */
    focusEl(el.helpClose);
    if (el.helpScroll) el.helpScroll.scrollTop = 0;
    if (stroke) strokeEnd(true);   /* [R2-C] 중단된 스와이프 보너스 정산 */
    if (el.cv) el.cv.classList.remove('grabbing');
    SFX.play('click');
    if (SFX.bgm && screen === 'play') SFX.bgm('pause');
  }
  function closeHelp() {
    var wasOpen = helpOpen;
    helpOpen = false;
    clsSet(el.help, 'on', false);
    if (wasOpen) syncModalFreeze();   /* [R2-C] 일시정지가 남아 있으면 동결·inert 유지, 아니면 재개 램프 */
    if (wasOpen) { restoreFocusToGame(helpReturnFocus); helpReturnFocus = null; }
    if (SFX.bgm && screen === 'play' && !paused && !wrongState) SFX.bgm('resume');
  }

  /* -------------------------------------------------------------- progress */
  /* [C2] 클리어 콘페티 — 칼날 색 조각이 떨어진다. 모션 축소 시 생략, 조각 수 고정 상한. */
  function spawnClearConfetti() {
    if (!el.clearConfetti) return;
    el.clearConfetti.innerHTML = '';
    if (REDUCED) return;
    var cols = ['#4fd7ff', '#7dffb0', '#c79bff', '#ffc04d', '#ff7ba8', '#ffe681'];
    var html = '';
    for (var i = 0; i < 30; i++) {
      html += '<i style="left:' + rnd(1, 98).toFixed(1) + '%;background:' + cols[i % cols.length] +
        ';animation-delay:' + rnd(0, 0.55).toFixed(2) + 's;animation-duration:' + rnd(2.1, 3.1).toFixed(2) +
        's;transform:rotate(' + Math.round(rnd(0, 360)) + 'deg)"></i>';
    }
    el.clearConfetti.innerHTML = html;
  }
  function stageClear() {
    if (!S || S.done) return;
    addScore(600);
    SFX.play('clear');
    hideFeed();
    if (S.mode === 'campaign') {
      accrueNewMisses();   /* [C4] 클리어 화면에서 나가도 오개념 기록이 남게 */
      var lk = lvKey();
      save.stageLv[lk] = Math.max(save.stageLv[lk] || 0, Math.min(D.STAGES.length - 1, S.stageIdx + 1));
      /* [R9] 이어하기 걸린 시간 누적 — 이번 구간까지의 누적 시간(ms)을 단계별로 남긴다.
         클리어 화면 체류는 S.elapsed가 게임 시간이라 이미 빠지고, 다음 구간·이어하기가 이어받는다 */
      save.elapsedLv[lk] = clamp(Math.round(fin(S.elapsed, 0) * 1000), 0, ELAPSED_CAP);
      if (S.stageIdx >= D.STAGES.length - 1) { save.clearedLv[lk] = true; save.stageLv[lk] = D.STAGES.length - 1; S.finishedAll = true; }
      saveNow();
      if (S.stageIdx >= D.STAGES.length - 1) { endRun('campaign'); return; }
      var st = S.stage;
      el.clearBadge.textContent = st.badge;
      el.clearTitle.textContent = st.name + ' 클리어';
      el.clearConc.innerHTML = st.recap;
      /* [R9] 첫 베기 정답은 그 스테이지 한 판(row)이 아니라 판(run) 전체 기준 —
         바로 이어지는 중간 리포트·사이드 패널(② 1회 오답 뒤 클리어 21/21 vs 리포트 41/43)과 같은 값 */
      el.clearRows.innerHTML =
        '<div><span>누적 점수</span><b>' + comma(S.score) + '</b></div>' +
        '<div><span>첫 베기 정답</span><b>' + S.stat.firstTry + '<em>/' + S.stat.total + '</em></b></div>' +
        '<div><span>최대 콤보</span><b>' + S.maxCombo + '</b></div>' +
        '<div><span>남은 하트</span><b>' + Math.max(0, S.hearts) + '<em>/' + S.maxHearts + '</em></b></div>';
      el.clearNext.textContent = '다음 스테이지 →';
      /* [C2] 다음 스테이지 예고 — 새 칼날 해금이 있으면 그걸 먼저 알린다 */
      var nxtSt = (S.stageIdx + 1 < D.STAGES.length) ? stageAt(S.stageIdx + 1) : null;
      if (el.clearNextInfo && nxtSt) {
        var newBlades = nxtSt.blades.filter(function (p) { return st.blades.indexOf(p) < 0; });
        el.clearNextInfo.innerHTML = '다음 ' + nxtSt.badge + ' <b>' + nxtSt.name + '</b> · ' + nxtSt.boss.name +
          (newBlades.length ? ' · <b>새 칼날 ×' + newBlades.join('·×') + ' 해금!</b>' : ' · 방패 ' + nxtSt.boss.layers.length + '층');
      }
      spawnClearConfetti();
      S.phase = 'done';
      show('clear');
      focusEl(el.clearNext);   /* [C2] 키보드 사용자가 바로 Enter로 이어갈 수 있게 */
      return;
    }
    if (S.mode === 'challenge') {
      S.finishedAll = true;
      endRun('challenge');
      return;
    }
    endRun(S.mode);
  }
  function saveNow() {
    /* [R5-E] 다른 탭이 먼저 저장한 기록을 옛 탭이 통째로 덮어 진행도·최고
       점수가 되돌아가지 않게, 쓰기 직전 저장본과 항목별 최대값으로 합친다.
       오개념은 합산하면 이중 계산이라 큰 쪽을 택한다(되돌아가지만 않는다). */
    try {
      var ext = sanitizeSave(SAVE.read(SAVE_KEY, null));
      ['1', '2'].forEach(function (k) {
        save.stageLv[k] = Math.max(save.stageLv[k] || 0, ext.stageLv[k] || 0);
        save.clearedLv[k] = !!(save.clearedLv[k] || ext.clearedLv[k]);
        if ((ext.bestLv[k].score || 0) > (save.bestLv[k].score || 0)) save.bestLv[k] = ext.bestLv[k];
      });
      ['timeattack', 'endless', 'challenge'].forEach(function (k) {
        if (ext[k].score > save[k].score) save[k] = ext[k];
        /* [R9] 다른 탭이 0점으로 끝낸 한 판도 기록(played)은 합친다 */
        if (k !== 'challenge' && ext[k].played && !save[k].played) save[k].played = true;
        /* 같은 점수면 정확도가 높은 쪽을 남긴다 — 0%도 기록이다 */
        if (k !== 'challenge' && ext[k].score === save[k].score && ext[k].played && (ext[k].accuracy || 0) > (save[k].accuracy || 0)) save[k] = ext[k];
      });
      Object.keys(ext.misses).forEach(function (k) {
        save.misses[k] = Math.max(save.misses[k] || 0, ext.misses[k]);
      });
    } catch (e) { /* 합병 실패 시에도 내 기록은 그대로 쓴다 */ }
    save.version = SAVE_VERSION;
    syncSaveSummary();
    save.updatedAt = SAVE.nowIso();
    SAVE.write(SAVE_KEY, save);
  }
  function accrueMisses(map) {
    Object.keys(map).forEach(function (k) { save.misses[k] = (save.misses[k] || 0) + map[k]; });
  }
  /* [C4] 아직 저장에 합산하지 않은 오개념만 합산한다. 기존에는 클리어 화면에서
     홈으로 나가면 그 스테이지 오개념이 영영 저장되지 않았고, 반대로 중간에
     합산한 뒤 같은 판을 이어가면 endRun에서 이중 합산될 수 있었다. */
  function accrueNewMisses() {
    if (!S || !S.stat) return;
    var doneMap = S._missAccrued || (S._missAccrued = {});
    var diff = {};
    Object.keys(S.stat.misses).forEach(function (k) {
      var d = S.stat.misses[k] - (doneMap[k] || 0);
      if (d > 0) { diff[k] = d; doneMap[k] = S.stat.misses[k]; }
    });
    if (Object.keys(diff).length) accrueMisses(diff);
  }

  /* [B3] 점수·등급·기록 리포트 — 등급 기준을 한곳(GRADE_RULE)에서만 정의해
     gradeFor 판정과 리포트 안내(다음 등급까지)가 어긋나지 않게 한다. */
  function bestOf(mode) {
    return mode === 'timeattack' ? save.timeattack
      : (mode === 'endless' ? save.endless
      : (mode === 'challenge' ? save.challenge : curBest()));
  }
  /* steps: [등급, 기준값] 내림차순. kind 'acc'=첫 베기 정답률, 'score'=최종 점수,
     'clear'=완주 자체가 등급(챌린지).
     [R5-B] 점수 인플레이션 재검증 — 콤보 16+·칼날 Lv.4면 베기 1회가 기본 54점의
     약 5.3배(최대 285점)라, 옛 기준(TA S 9,000·무한 S 12,000)은 보통 실력
     시뮬레이션(베기 0.8초·오답 6%) 중앙값(TA 약 8,400점)과 겹쳐 S가 '보통의
     잘한 판'이 됐다. 숙련(0.55초·오답 2.5%) 중앙값 TA 약 21,500점·무한 약
     25,000점을 기준으로 B=보통이면 닿음, A=보통의 잘한 판/숙련의 기본,
     S=숙련이어야 닿음으로 다시 잡았다. 캠페인 정답률 기준은 분모 110개
     (수정 95+보스 층 15)에서 S=실수 8개 이하라 그대로 둔다. */
  function gradeRule(mode, full, challengeDone) {
    if (mode === 'campaign') {
      /* [R5-B] 미완주·중간 리포트도 같은 A·B 기준 — 예전 A 80%·B 65%는 일찍
         끝날수록 등급이 쉬워지는 역전이었다. S만 전 구간 완주로 잠근다. */
      return full
        ? { kind: 'acc', steps: [['S', 0.92], ['A', 0.82], ['B', 0.68]] }
        : { kind: 'acc', steps: [['A', 0.82], ['B', 0.68]], lockedS: true };
    }
    if (mode === 'timeattack') return { kind: 'score', steps: [['S', 15000], ['A', 8000], ['B', 4000]] };
    if (mode === 'endless') return { kind: 'score', steps: [['S', 20000], ['A', 10000], ['B', 5000]] };
    /* [R5-B] 챌린지는 실수 1회면 끝나므로 완주하면 정답률이 항상 100%다.
       예전 S 90%·A 75%·B 완주는 A·B에 도달할 방법이 없는 기준이었다.
       완주 자체를 S로 명시하고, 미완주는 C로 둔다(도달 라운드는 근거에 표시). */
    return challengeDone
      ? { kind: 'clear', steps: [['S', 0]] }
      : { kind: 'clear', steps: [], lockedAll: true };
  }
  /* [R5-B] 캠페인 '전 구간 완주' — ⑤를 깼고, ①부터 한 판으로 이어 온 경우만 */
  function campaignFull() {
    return !!(S && S.mode === 'campaign' && S.finishedAll && (S.campaignStart || 0) === 0);
  }

  function endRun(mode) {
    if (!S || S.done) return;
    S.done = true;
    stroke = null;   /* [C4] 종료 뒤 손 떼기가 점수를 바꾸지 않게 */
    S.phase = 'done';
    hideFeed();
    if (el.toast) { clsSet(el.toast, 'show', false); el.toast.textContent = ''; }
    var acc = S.stat.total ? S.stat.firstTry / S.stat.total : 0;
    var grade = gradeFor(mode, acc, S.score, campaignFull(), mode === 'challenge' && S.finishedAll);
    var prevBest = bestOf(mode).score || 0;   /* [B3] 갱신 전 최고를 잡아 둬야 "이전 최고보다 +N점"을 말할 수 있다 */
    var isNew = false;
    if (mode === 'campaign') {
      var cb = curBest();
      isNew = S.score > (cb.score || 0);
      if (isNew) { cb.score = S.score; cb.grade = grade; cb.accuracy = acc; cb.combo = S.maxCombo; cb.stage = S.stageIdx; }
      else if (!cb.grade) { cb.grade = grade; cb.accuracy = acc; }
    } else if (mode === 'timeattack') {
      /* [R9] 0점으로 끝난 첫 완주도 기록(played) — 종전에는 score>0일 때만 저장해
         60초를 끝내고도 타이틀·리포트·허브가 '기록 없음'이었다. 0점에는 등급 없음 */
      var ta0 = save.timeattack;
      isNew = S.score > (ta0.score || 0);
      if (isNew) save.timeattack = { score: S.score, grade: S.score > 0 ? grade : '', accuracy: acc, played: true };
      else if (!ta0.played) save.timeattack = { score: 0, grade: '', accuracy: acc, played: true };
      else if (S.score === (ta0.score || 0) && acc > (ta0.accuracy || 0)) ta0.accuracy = acc;   /* 0점 동점 — 0%도 보존 */
    } else if (mode === 'endless') {
      var en0 = save.endless;
      isNew = S.score > (en0.score || 0);
      if (isNew) save.endless = { score: S.score, grade: S.score > 0 ? grade : '', waves: S.wave, accuracy: acc, played: true };
      else if (!en0.played) save.endless = { score: 0, grade: '', waves: S.wave, accuracy: acc, played: true };
      else if (S.score === (en0.score || 0)) {
        if (acc > (en0.accuracy || 0)) en0.accuracy = acc;
        en0.waves = Math.max(en0.waves || 0, S.wave || 0);
      }
    } else if (mode === 'challenge') {
      isNew = S.score > (save.challenge.score || 0);
      if (isNew) save.challenge = { score: S.score, grade: grade, rounds: S.finishedAll ? 5 : S.roundIdx };
    }
    accrueNewMisses();   /* [C4] 이미 합산한 몫은 빼고 합산 */
    saveNow();
    renderReport(mode, acc, grade, isNew, { prevBest: prevBest, accrued: true, interim: false });
    if (mode === 'timeattack') SFX.play('timeup');
    show('report');
    focusReportHead();   /* [R5-C] 제목부터 읽고, Enter는 재도전으로 이어진다 */
  }

  function gradeFor(mode, acc, score, full, challengeDone) {
    var rule = gradeRule(mode, full, challengeDone);
    if (rule.kind === 'clear') return rule.steps.length ? 'S' : 'C';
    var v = rule.kind === 'score' ? score : acc;
    for (var i = 0; i < rule.steps.length; i++) {
      if (v >= rule.steps[i][1]) return rule.steps[i][0];
    }
    return 'C';
  }

  /* [B3] 등급 근거 + 다음 등급까지 + 기준 사다리. 판정과 같은 gradeRule을 읽는다. */
  function gradeGuide(mode, acc, score, grade) {
    var full = campaignFull();
    var done = mode === 'challenge' && !!(S && S.finishedAll);
    var rule = gradeRule(mode, full, done);
    var accPct = Math.round(acc * 100);
    /* [R5-B] 근거에는 판정값만이 아니라 분모·범위를 함께 적는다 — 정답률 92%가
       110개 중인지 20개(⑤만) 중인지, 점수 등급이 완성 몇 개로 만든 점수인지가
       보여야 등급을 믿을 수 있다. */
    var stat = (S && S.stat) || { firstTry: 0, total: 0 };
    var accText = '첫 베기 ' + stat.firstTry + '/' + stat.total + ' (' + accPct + '%)';
    var basis;
    if (rule.kind === 'score') {
      basis = '최종 점수 ' + comma(score) + '점 기준 · 완성 ' + ((S && S.completed) || 0) + '개 · ' + accText;
    } else if (mode === 'campaign') {
      var scope = full ? '①~⑤ 전 구간'
        : ((S && (S.campaignStart || 0) > 0)
          ? D.STAGES[S.campaignStart].badge + '부터 시작한 도전'
          : ((S && S.stage && S.stage.badge) ? S.stage.badge + ' 구간까지의 도전' : '아직 전 구간 완주 전'));
      basis = scope + ' · ' + accText + ' 기준';
    } else {
      basis = '첫 베기 정답률 ' + accPct + '% 기준';
    }
    var next = '';
    if (mode === 'challenge' && done) {
      basis = '실수 없이 함정 5라운드 완주 = S등급 · ' + accText;
      next = '최고 등급이에요 — 함정을 한 번도 베지 않은 완주예요';
    } else if (grade === 'S') {
      next = rule.kind === 'score'
        ? '최고 등급이에요 — 콤보를 끊지 않는 게 점수의 핵심이에요'
        : '최고 등급이에요 — 이 정확도를 유지해 보세요';
    } else if (rule.lockedAll) {
      basis = '함정 ' + (((S && S.roundIdx) || 0) + 1) + '라운드에서 종료 · ' + accText;
      next = '실수 없이 5라운드를 완주하면 바로 S등급이에요';
    } else if (rule.lockedS && grade === 'A') {
      next = (S && (S.campaignStart || 0) > 0)
        ? 'S등급은 ①부터 ⑤까지 한 판으로 완주하고 정답률 92%부터 열려요'
        : 'S등급은 ⑤ 최종 보스까지 완주하고 정답률 92%부터 열려요';
    } else {
      var idx = -1;
      for (var i = 0; i < rule.steps.length; i++) if (rule.steps[i][0] === grade) idx = i;
      var target = idx > 0 ? rule.steps[idx - 1] : (idx === -1 ? rule.steps[rule.steps.length - 1] : null);
      if (target) {
        next = rule.kind === 'score'
          ? target[0] + '등급까지 ' + comma(Math.max(0, target[1] - score)) + '점 더'
          : target[0] + '등급까지 정답률 ' + Math.max(1, Math.ceil((target[1] - acc) * 100)) + '%p 더 (' + Math.round(target[1] * 100) + '%부터)';
      }
    }
    /* 기준 사다리 칩 — 잠긴 등급도 조건을 보여줘 목표가 보이게 한다 */
    /* [R5-B] 챌린지는 도달할 수 없는 A·B 칩을 만들지 않는다: S=무실수 완주, C=미완주뿐 */
    var ladder;
    if (mode === 'challenge') {
      ladder = [
        { g: 'S', cond: '실수 없이 완주', on: grade === 'S' },
        { g: 'C', cond: '미완주', on: grade === 'C' }
      ];
    } else {
      ladder = rule.steps.map(function (st) {
        var cond = rule.kind === 'score' ? comma(st[1]) + '점↑' : Math.round(st[1] * 100) + '%↑';
        return { g: st[0], cond: cond, on: st[0] === grade };
      });
      if (rule.lockedS) ladder.unshift({ g: 'S', cond: '전 구간 완주+92%↑', on: false });
      ladder.push({ g: 'C', cond: '그 외', on: grade === 'C' });
    }
    return { basis: basis, next: next, ladder: ladder };
  }

  /* [B3] 최고 기록 대비 — 신기록/동점/부족분을 한 문구로. interim은 클리어 화면에서 여는 중간 리포트. */
  function recordDelta(mode, isNew, info) {
    var prev = info && typeof info.prevBest === 'number' ? info.prevBest : (bestOf(mode).score || 0);
    var diff = S.score - prev;
    if (info && info.interim) {
      if (prev <= 0) return { label: '기록', value: '첫 도전 중', short: '아직 저장된 최고 기록이 없어요' };
      if (diff > 0) return { label: '이전 최고보다', value: '+' + comma(diff) + '점', short: '이전 최고 ' + comma(prev) + '점을 이미 넘었어요 (끝나면 저장돼요)' };
      if (diff === 0) return { label: '최고 기록', value: '동점', short: '개인 최고 ' + comma(prev) + '점과 동점이에요' };
      return { label: '최고 기록까지', value: comma(-diff) + '점', short: '개인 최고 ' + comma(prev) + '점까지 ' + comma(-diff) + '점 남았어요' };
    }
    if (isNew && prev > 0) return { label: '이전 최고보다', value: '+' + comma(diff) + '점', short: '이전 최고 ' + comma(prev) + '점을 ' + comma(diff) + '점 경신했어요' };
    if (isNew) return { label: '기록', value: '첫 기록', short: '이 모드의 첫 기록이 저장됐어요' };
    /* [R3] 저장된 최고가 없는데 0점으로 끝난 첫 판(함정 1라운드에서 바로 종료 등) —
       예전에는 '최고 기록까지 0점'·'개인 최고 0점까지 0점 남았어요'가 떴다
       [R9] 타임어택·무한은 0점으로 끝난 첫 완주도 기록(played)이다 — '이 모드 최고 0점'.
       기록이 정말 없을 때(0점 챌린지 등)만 '아직 없음' */
    if (prev <= 0) {
      var recNow = bestOf(mode) || {};
      if (recNow.played === true || (recNow.score || 0) > 0) {
        return { label: '이 모드 최고', value: comma(recNow.score || 0) + '점', short: '이 모드 최고 ' + comma(recNow.score || 0) + '점' };
      }
      return { label: '기록', value: '아직 없음', short: '아직 저장된 최고 기록이 없어요' };
    }
    if (diff === 0 && prev > 0) return { label: '최고 기록', value: '동점', short: '개인 최고 ' + comma(prev) + '점과 동점이에요' };
    return { label: '최고 기록까지', value: comma(Math.max(0, -diff)) + '점', short: '개인 최고 ' + comma(prev) + '점까지 ' + comma(Math.max(0, -diff)) + '점 남았어요' };
  }

  function escHtml(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* accrued=true면 save.misses에 이번 판이 이미 합산된 상태(endRun), false면 중간 리포트라 이번 판을 더한다 */
  function missList(accrued) {
    var order = Object.keys(MISS);
    return Object.keys(S.stat.misses).filter(function (code) { return !!MISS[code]; }).map(function (code) {
      var m = MISS[code];
      var count = S.stat.misses[code];
      var d = (S.stat.missDetail && S.stat.missDetail[code]) || {};
      return {
        code: code, label: m.label,
        /* [B3] 공통 렌더러가 note를 이스케이프하므로 <b> 태그가 글자 그대로 보였다 — 태그만 벗겨 전달 */
        note: String(m.note || '').replace(/<[^>]+>/g, ''),
        count: count,
        total: Math.max(count, (save.misses[code] || 0) + (accrued ? 0 : count)),
        line: m.line,
        /* [R2-E] 반복 양상 — 카드 메타와 교사 문구 우선순위가 읽는다 */
        episodes: d.episodes || count,
        distinct: d.sources ? Object.keys(d.sources).length : count,
        stages: d.stages || {},
        pending: !!d.pending,
        maxStreak: d.maxStreak || 0,
        recovered: d.recovered || 0,
        boss: d.boss || 0,
        practiceQueued: d.practiceQueued || 0,
        practicePassed: d.practicePassed || 0,
        practiceFailed: d.practiceFailed || 0
      };
    }).sort(function (a, b) {
      return (b.count - a.count) || (b.episodes - a.episodes) ||
        (b.total - a.total) || (order.indexOf(a.code) - order.indexOf(b.code));
    });
  }
  /* [R2-E] 교사 문구 대상 — 단순 횟수 1위가 아니라, 아직 회복 못 한 반복 오개념을 먼저.
     전부 회복했으면 그 사실을 말하고 가장 많이 틀렸던 개념만 가볍게 확인한다. */
  function teacherMiss(misses) {
    var unresolved = misses.filter(function (m) { return m.pending; });
    var repeated = unresolved.filter(function (m) { return m.episodes >= 2; })
      .sort(function (a, b) { return (b.episodes - a.episodes) || (b.count - a.count); });
    return repeated[0] || unresolved[0] || null;
  }

  /* [R5-C] 가장 약한 캠페인 구간 — 행(badge·name)을 스테이지 인덱스로 되돌린다.
     모드 행(◆)은 스테이지가 아니므로 제외하고, 표본 2개 미만 구간은 우연으로 본다. */
  function weakStageOf(stageRows) {
    var best = null;
    (stageRows || []).forEach(function (r) {
      if (!r || !(r.total >= 2)) return;
      var idx = -1;
      for (var i = 0; i < D.STAGES.length; i++) {
        if (D.STAGES[i].badge === r.badge && D.STAGES[i].name === r.name) { idx = i; break; }
      }
      if (idx < 0) return;
      var rate = r.firstTry / r.total;
      if (!best || rate < best.rate) best = { idx: idx, row: r, rate: rate };
    });
    return best;
  }
  /* [R5-C] 약한 구간 연습 버튼을 보여 줄 조건 — 중간 리포트에서는 누적 진행을
     끊으므로 숨기고, 주 재도전과 같은 구간이면 중복이라 숨긴다. */
  function reportWeakIdx(mode, stageRows, info) {
    if (mode !== 'campaign' || (info && info.interim) || !S) return -1;
    var weak = weakStageOf(stageRows);
    if (!weak || weak.rate >= 0.85) return -1;
    var primary = S.finishedAll ? 0 : S.stageIdx;
    return weak.idx === primary ? -1 : weak.idx;
  }
  function stripTags(s) { return String(s === undefined || s === null ? '' : s).replace(/<[^>]+>/g, ''); }

  /* [R5-C] 다음 목표는 딱 하나, 달성 여부를 다음 판에서 확인할 수 있게.
     우선순위: 중간 리포트=다음 구간 학습 목표 → 아직 회복 못 한 오개념 →
     미완주 구간/라운드 → 약한 구간 → 다음 등급 → 개인 최고 → 깨끗한 판의 도전.
     예전에는 등급 안내·교사 문구·약한 구간 코멘트가 흩어져 있어 학생이
     '그래서 다음에 뭘 고치지?'를 스스로 합쳐야 했다. */
  function nextGoal(mode, acc, grade, misses, stageRows, info, guide, delta) {
    info = info || {};
    /* [R6] 이번 판에 오개념이 있었지만 모두 회복된 경우 — teacherMiss가 null이라
       아래 '오개념 오답 없이 마쳤어요'로 떨어지면 리포트의 오개념 카드와 모순된다 */
    var hadMiss = !!(misses && misses.length);
    if (info.interim) {
      var nIdx = S.stageIdx + 1;
      var ns = D.STAGES[nIdx];
      if (ns) {
        var g = STAGE_GOALS[nIdx] || STAGE_GOALS[0];
        return { k: '다음 스테이지 목표', title: ns.badge + ' ' + ns.name,
          body: stripTags(g.goal), check: '스스로 확인 · ' + g.check };
      }
    }
    var top = teacherMiss(misses);
    if (top) {
      return { k: '다음 판 목표 · 딱 하나', title: '‘' + top.label + '’ 0회로 줄이기',
        body: top.note,
        check: (top.episodes >= 2
          ? '서로 다른 ' + (top.boss && top.distinct <= top.boss ? '보스 층' : '수정') + ' ' + top.distinct + '개에서 반복됐어요. '
          : '') + '다음 판에서 이 실수 없이 마치면 달성!' };
    }
    if (mode === 'challenge' && !S.finishedAll) {
      return { k: '다음 판 목표 · 딱 하나', title: '함정 ' + (S.roundIdx + 1) + '라운드 통과하기',
        body: '이번에는 ' + (S.roundIdx + 1) + '라운드에서 끝났어요. 금빛 소수·1은 통과시키고, 25·49 같은 제곱수는 합성수라 베어야 해요.',
        check: '실수 1회면 종료 — 5라운드를 완주하면 등급이 열려요.' };
    }
    if (mode === 'campaign' && !S.finishedAll && S.stage) {
      return { k: '다음 판 목표 · 딱 하나',
        title: S.stage.badge + ' ' + S.stage.name + ' 클리어하기',
        body: stripTags(S.stage.recap),
        check: '합성수를 놓치지 않고 보스 방패까지 깨면 달성!' };
    }
    var weak = weakStageOf(stageRows);
    if (weak && weak.rate < 0.85) {
      var wst = D.STAGES[weak.idx];
      return { k: '다음 판 목표 · 딱 하나',
        title: wst.badge + ' ' + wst.name + ' 첫 베기 정답률 ' + Math.round(weak.rate * 100) + '% → 85% 넘기기',
        body: '가장 약한 구간이에요. 베기 전에 나누어떨어지는 소수인지 먼저 확인하세요.',
        check: reportWeakIdx(mode, stageRows, info) >= 0
          ? '아래 ‘약한 구간 다시 연습’으로 이 구간만 바로 연습할 수 있어요.'
          : '다음 판에서 이 구간 첫 베기를 천천히 확인하면 달성!' };
    }
    if (guide && guide.next && grade !== 'S') {
      return { k: '다음 판 목표 · 딱 하나', title: guide.next,
        body: '이번 등급은 ' + guide.basis + '로 정해졌어요.',
        check: '다음 판 리포트에서 등급이 오르면 달성!' };
    }
    if (delta && !info.interim && /남았어요$/.test(delta.short || '')) {
      return { k: '다음 판 목표 · 딱 하나', title: '개인 최고 기록 경신하기',
        body: delta.short, check: '다음 판 최종 점수가 개인 최고를 넘으면 달성!' };
    }
    if (mode === 'timeattack') {
      return { k: '다음 판 목표 · 딱 하나', title: '완성 수정 ' + ((S.completed || 0) + 2) + '개 넘기기',
        body: (hadMiss ? '이번 오개념은 오답 뒤 정답 베기로 회복했어요. 이제 속도예요 — 한 스와이프로 여러 개를 베면 연속 베기 보너스가 붙어요.'
          : '오개념 오답이 없었어요. 이제 속도예요 — 한 스와이프로 여러 개를 베면 연속 베기 보너스가 붙어요.'),
        check: '60초 안에 완성 개수가 늘면 달성!' };
    }
    if (mode === 'endless') {
      return { k: '다음 판 목표 · 딱 하나', title: '웨이브 ' + (S.wave + 1) + '까지 버티기',
        body: (hadMiss ? '이번 오개념은 오답 뒤 정답 베기로 회복했어요. 웨이브가 오르면 수정이 빨라지고 동시에 더 많이 나와요.'
          : '오개념 오답이 없었어요. 웨이브가 오르면 수정이 빨라지고 동시에 더 많이 나와요.'),
        check: '하트를 지키며 다음 웨이브에 닿으면 달성!' };
    }
    if (mode === 'challenge') {
      return { k: '다음 판 목표 · 딱 하나', title: '실수 없이 한 번 더 완주하기',
        body: '함정 5라운드를 통과했어요. 같은 함정을 다시 만나도 흔들리지 않는지 확인해 보세요.',
        check: '오개념 오답 0회로 완주하면 달성!' };
    }
    return { k: '다음 판 목표 · 딱 하나', title: '최대 콤보 ' + (S.maxCombo + 4) + ' 이어 가기',
      body: (hadMiss ? '이번 오개념은 오답 뒤 정답 베기로 회복했어요. 이제 콤보를 끊지 않는 정확도에 도전해 보세요.'
        : '오개념 오답 없이 마쳤어요. 이제 콤보를 끊지 않는 정확도에 도전해 보세요.'),
      check: '다음 판 최대 콤보가 이번보다 크면 달성!' };
  }

  /* [R5-C] 공통 렌더러가 없거나 실패해도 결과·오개념·교사 문구는 남긴다 —
     빈 화면에서 재도전 버튼만 덩그러니 있는 막다른 길을 없앤다. */
  function reportFallbackHtml(d, misses) {
    var list = misses.length
      ? '<h3>자주 틀린 오개념 · 상위 ' + Math.min(3, misses.length) + '개</h3><ul>' +
        misses.slice(0, 3).map(function (m) {
          return '<li><b>' + escHtml(m.label) + '</b> ' + m.count + '회 — ' + escHtml(m.note) + '</li>';
        }).join('') + '</ul>'
      : '<p>이번 판 오개념 오답이 없어요.</p>';
    return '<div class="report rep-fallback"><div class="rep-head"><h2>' + escHtml(d.title) + '</h2></div>' +
      '<p class="rf-sum">등급 <b>' + escHtml(d.grade) + '</b> · ' + escHtml(d.clearedLabel) +
      ' · 첫 베기 정답 ' + d.firstTry + '/' + d.totalRounds + ' (' + Math.round(d.accuracy * 100) + '%)</p>' +
      list + '<p class="rf-teacher">' + d.teacherLine + '</p></div>';
  }

  /* [R5-C] 리포트 진입 포커스는 제목에 — 스크린리더가 결과부터 읽고,
     Enter는 기존 핸들러가 재도전으로 이어 준다(버튼 포커스 강제 이동 방지).
     preventScroll로 화면은 맨 위(등급)를 그대로 보여 준다. */
  function focusReportHead() {
    var h = el.reportMount && el.reportMount.querySelector('.rep-head h2, h2');
    if (!h) { focusEl(el.reportAgain); return; }
    h.setAttribute('tabindex', '-1');
    try { h.focus({ preventScroll: true }); } catch (e) { focusEl(h); }
  }

  function renderReport(mode, acc, grade, isNew, info) {
    info = info || {};
    var misses = missList(!!info.accrued);
    var top = misses[0];
    var teacherTop = teacherMiss(misses);
    var delta = recordDelta(mode, isNew, info);
    var clearedLabel;
    if (mode === 'campaign') {
      clearedLabel = S.finishedAll
        ? '⑤ 최종 보스까지 · ' + String(S.stage && S.stage.recap || '').replace(/<[^>]+>/g, '')   /* [A5] 최종 구간은 클리어 화면을 거치지 않으므로 recap을 리포트에 남긴다 */
        : (S.stage ? S.stage.badge + ' ' + S.stage.name + (info.interim ? ' 클리어' : ' 도전') : '1단계');
    } else if (mode === 'timeattack') {
      clearedLabel = '60초 · 완성 ' + (S.completed || 0) + '개 · 소수·1 통과 ' + (S.passedTraps || 0) + '개' +
        (fin(S.taPenalty, 0) > 0 ? ' · 시간 차감 −' + Math.round(fin(S.taPenalty, 0)) + '초' : '');
    } else if (mode === 'endless') {
      clearedLabel = '웨이브 ' + S.wave + ' · 완성 ' + (S.completed || 0) + '개';
    } else {
      clearedLabel = S.finishedAll ? '함정 5라운드 완주' : '함정 ' + (S.roundIdx + 1) + '라운드에서 종료';
    }
    var d = {
      title: mode === 'campaign'
        ? (info.interim ? '중간 리포트' : (S.finishedAll ? '수업 마무리 리포트' : '스테이지 도전 리포트'))
        : (mode === 'timeattack' ? '타임어택 리포트' : (mode === 'endless' ? '무한 슬라이스 리포트' : '함정 챌린지 리포트')),
      unitLabel: '1단원 · 소인수분해',
      modeLabel: modeLabel(mode),
      grade: grade,
      accuracy: acc,
      clearedLabel: clearedLabel,
      firstTry: S.stat.firstTry,
      totalRounds: S.stat.total,
      /* [R12] 타임어택은 벽시계로 흐른 실제 경과를 적는다 — 오답 차감(S.taPenalty)을
         빼지 않으면 차감이 있어도 '걸린 시간'이 늘 1분 00초로 나왔다 */
      /* [R9] 이어하기 누적(elapsedLv)이 S.elapsed에 실려 있어 이어서 해도 전체 걸린 시간이 나온다 — 상한 6시간 */
      elapsedMs: (mode === 'timeattack' ? Math.max(0, 60 - S.taLeft - fin(S.taPenalty, 0)) : Math.min(ELAPSED_CAP / 1000, S.elapsed)) * 1000,
      stages: S.stat.rows.filter(function (r) { return r.total > 0; }),
      extra: [
        { label: '최종 점수', value: comma(S.score) + '<em>점</em>' },
        { label: delta.label, value: delta.value },
        { label: '최대 콤보', value: String(S.maxCombo) },
        { label: '정답 베기', value: S.stat.good + '<em>번</em>' },
        { label: '완성 · 소수·1 통과', value: (S.completed || 0) + '<em>개 · ' + (S.passedTraps || 0) + '개</em>' },
        { label: '틀린 베기', value: Math.max(0, S.stat.attempts - S.stat.good) + '<em>번</em>' },
        /* [R2-E] 틀린 베기 + 놓침·시간초과 = 오개념 총횟수와 맞아떨어지게 */
        { label: '놓침 · 시간초과', value: (S.stat.leaks || 0) + '<em>번</em>' }
      ],
      misses: misses,
      teacherLine: teacherTop ? teacherTop.line
        : (top
          ? '오답 뒤 정답 베기로 회복했어요. <b>' + escHtml(top.label) + '</b>만 한 번 더 확인해 주세요.'
          : (S.stat.total > 0
          ? '오늘은 오개념 오답이 없었어요. <b>소수·1 수정 통과</b>를 칭찬하고, 다음엔 콤보 유지에 도전해 보게 해 주세요.'
          : '오늘은 <b>소수로만 나누기</b>를 한 번 더 확인해 주세요.'))
    };
    /* [R5-C] 공통 렌더러 실패 시 폴백 — 결과 화면이 비는 막다른 길 제거 */
    var mounted = false;
    try {
      if (global.ArcadeReport && global.ArcadeReport.mount) {
        global.ArcadeReport.mount(el.reportMount, d);
        mounted = !!(el.reportMount && el.reportMount.firstChild);
      }
    } catch (e) { mounted = false; }
    if (!mounted && el.reportMount) el.reportMount.innerHTML = reportFallbackHtml(d, misses);
    el.ribbon.classList.toggle('on', !!isNew);
    el.ribbon.textContent = isNew && info.prevBest > 0
      ? '★ 신기록! 이전 최고보다 +' + comma(S.score - info.prevBest) + '점'
      : '★ 신기록!';
    var headEl = el.reportMount.querySelector('.rep-head');
    if (headEl) headEl.appendChild(el.ribbon);
    decorateReport(mode, acc, grade, misses, d.stages, info);
    el.reportCert.innerHTML = certHtml(mode, grade, acc, isNew, info, delta);
    renderBestChips(mode);
    /* [R5-C] 다음 목표 카드 — 오개념 요약과 재도전 사이에 '딱 하나'를 둔다 */
    if (el.reportGoal) {
      var goal = nextGoal(mode, acc, grade, misses, d.stages, info,
        gradeGuide(mode, acc, S.score, grade), delta);
      el.reportGoal.innerHTML = '<span class="rg-k">🎯 ' + escHtml(goal.k) + '</span>' +
        '<h3>' + escHtml(goal.title) + '</h3><p>' + escHtml(goal.body) + '</p>' +
        '<p class="rg-check">✓ ' + escHtml(goal.check) + '</p>';
      el.reportGoal.hidden = false;
    }
    /* [R5-C] 약한 구간 바로 연습 — 완주 뒤 ①부터 다시 도는 것만이 길이 아니게.
       진행도(save.stage)는 건드리지 않는 fresh 연습이라 기존 기록은 그대로다. */
    S._reportWeakIdx = reportWeakIdx(mode, d.stages, info);
    if (el.reportWeak) {
      var wst2 = S._reportWeakIdx >= 0 ? D.STAGES[S._reportWeakIdx] : null;
      el.reportWeak.hidden = !wst2;
      if (wst2) el.reportWeak.textContent = '약한 구간 ' + wst2.badge + ' ' + wst2.name + ' 다시 연습';
    }
    /* [A5] 중간 리포트에서는 진행이 끊기지 않게 다음 스테이지/클리어 복귀를 주 동선으로 둔다.
       예전에는 다시 플레이가 방금 깬 스테이지를 처음부터 열어 누적 점수·진행이 사라졌다.
       [R5-C] 버튼에 목적지를 적는다 — '다시 플레이'가 ①부터인지, 방금 구간인지,
       어느 모드인지 눌러 보기 전에는 알 수 없었다. */
    S._interimReport = !!info.interim;
    if (info.interim) {
      var ns2 = D.STAGES[S.stageIdx + 1];
      el.reportAgain.textContent = ns2 ? '다음 스테이지 ' + ns2.badge + ' ' + ns2.name + ' →' : '다음 스테이지 →';
    } else if (mode === 'campaign') {
      el.reportAgain.textContent = S.finishedAll ? '처음부터 다시 · ①부터'
        : (S.stage ? S.stage.badge + ' ' + S.stage.name + ' 다시 도전' : '다시 도전');
    } else {
      el.reportAgain.textContent = MODES[mode].label + ' 다시';
    }
    el.reportStage.textContent = info.interim ? '클리어로 돌아가기' : '타이틀로';
    if (el.teacher) {
      el.teacher.style.display = '';
      /* [R5-C] 교사용 토글 상태가 리포트를 다시 열어도 버튼과 어긋나지 않게 */
      var teacherOn = document.body.classList.contains('teacher');
      el.teacher.textContent = teacherOn ? '교사용 끄기' : '교사용 크게 보기';
      el.teacher.setAttribute('aria-pressed', teacherOn ? 'true' : 'false');
    }
  }

  /* [B3] 모드별 최고 기록 칩 — 한 줄 텍스트 대신 현재 모드를 강조해 한눈에 비교 */
  function renderBestChips(mode) {
    if (!el.reportBest) return;
    var rows = [
      ['campaign', '스테이지', curBest()],
      ['timeattack', '타임어택', save.timeattack],
      ['endless', '무한', save.endless],
      ['challenge', '챌린지', save.challenge]
    ];
    el.reportBest.innerHTML = '<span class="best-chips-label">이 기기 최고 기록</span>' + rows.map(function (r) {
      var rec = r[2] || {};
      /* [R9] 0점으로 끝난 한 판도 타임어택·무한은 기록(played) — '0점'으로 보이고 등급은 없다 */
      var hasRec = (rec.score || 0) > 0 || rec.played === true;
      var recGrade = (rec.score || 0) > 0 && rec.grade ? rec.grade : '';
      var cls = 'best-chip' + (r[0] === mode ? ' on' : '') + (hasRec ? '' : ' empty');
      var body = hasRec
        ? '<b>' + comma(rec.score || 0) + '점</b>' + (recGrade ? '<em>' + escHtml(recGrade) + '</em>' : '')
        : '<b>아직 없음</b>';
      return '<span class="' + cls + '"><span>' + r[1] + '</span>' + body + '</span>';
    }).join('');
  }

  /* [B3] 공통 렌더러 결과 위에 unit1 전용 안내를 얹는다 (공통 report.js는 건드리지 않음) */
  function decorateReport(mode, acc, grade, misses, stageRows, info) {
    var mount = el.reportMount;
    if (!mount) return;
    var guide = gradeGuide(mode, acc, S.score, grade);
    /* [R9] 0점으로 끝난 타임어택·무한에는 등급 배지 없음 — 등급 칩도 켜지 않는다 */
    var noGrade = (mode === 'timeattack' || mode === 'endless') && !(S.score > 0);

    var badge = mount.querySelector('.grade-badge');
    if (badge) {
      if (noGrade) {
        badge.style.display = 'none';
        badge.setAttribute('aria-hidden', 'true');
        badge.setAttribute('data-grade', '-');
        badge.textContent = '';
      } else {
        badge.setAttribute('aria-label', '등급 ' + grade);
        badge.setAttribute('title', guide.basis + (guide.next ? ' · ' + guide.next : ''));
      }
    }
    var head = mount.querySelector('.rep-head');
    if (head && !head.querySelector('.grade-guide')) {
      var g = document.createElement('p');
      g.className = 'grade-guide';
      g.innerHTML = '<b>' + escHtml(guide.basis) + '</b>' +
        (guide.next ? '<span>' + escHtml(guide.next) + '</span>' : '');
      head.appendChild(g);
      var ladder = document.createElement('div');
      ladder.className = 'grade-ladder';
      ladder.setAttribute('aria-label', '등급 기준');
      ladder.innerHTML = guide.ladder.map(function (st) {
        return '<span class="gl-chip' + (st.on && !noGrade ? ' on' : '') + '" data-grade="' + st.g + '">' +
          '<b>' + st.g + '</b><span>' + escHtml(st.cond) + '</span></span>';
      }).join('');
      head.appendChild(ladder);
    }

    /* 최종 점수·기록 대비 카드를 맨 앞으로 — 점수가 extra 뒤쪽에 묻히지 않게 */
    var grid = mount.querySelector('.rep-grid');
    if (grid) {
      var cards = Array.prototype.slice.call(grid.querySelectorAll('.rep-stat'));
      var scoreCard = null, deltaCard = null;
      cards.forEach(function (c) {
        var lab = c.querySelector('span');
        var t = lab ? lab.textContent : '';
        if (t === '최종 점수') scoreCard = c;
        else if (t === '이전 최고보다' || t === '최고 기록까지' || t === '최고 기록' || t === '기록') deltaCard = c;
      });
      if (scoreCard) { scoreCard.classList.add('is-score'); grid.insertBefore(scoreCard, grid.firstChild); }
      if (deltaCard) {
        deltaCard.classList.add('is-delta');
        if (scoreCard && scoreCard.nextSibling) grid.insertBefore(deltaCard, scoreCard.nextSibling);
        else grid.appendChild(deltaCard);
      }
    }

    var secs = mount.querySelectorAll('.rep-sec');

    /* 스테이지 바: % 병기 + 가장 약한 구간 한 줄 코멘트 */
    if (secs[0] && stageRows.length) {
      var bars = secs[0].querySelectorAll('.rep-bar');
      var weakIdx = -1, weakRate = 2;
      stageRows.forEach(function (r, i) {
        var rate = r.total > 0 ? r.firstTry / r.total : 0;
        if (rate < weakRate) { weakRate = rate; weakIdx = i; }
        var bar = bars[i];
        if (!bar) return;
        var v = bar.querySelector('.v');
        if (v) v.textContent = r.firstTry + '/' + r.total + ' · ' + Math.round(rate * 100) + '%';
        bar.setAttribute('aria-label', (r.badge + ' ' + r.name).trim() +
          ' 첫 베기 정답 ' + r.firstTry + '/' + r.total + ' (' + Math.round(rate * 100) + '%)');
      });
      if (stageRows.length >= 2 && weakIdx >= 0) {
        if (bars[weakIdx]) bars[weakIdx].classList.add('is-weak');
        var wr = stageRows[weakIdx];
        var note = document.createElement('p');
        note.className = 'rep-weak-note';
        note.innerHTML = weakRate >= 1
          ? '전 구간 첫 베기 정답 — 약한 구간이 없어요.'
          : '가장 약한 구간은 <b>' + escHtml((wr.badge + ' ' + wr.name).trim()) + ' (' + Math.round(weakRate * 100) + '%)</b> — 다음 판엔 이 구간 개념부터 다시 보세요.';
        secs[0].appendChild(note);
      }
    }

    /* 오개념 요약: 순위·비중 막대·누적 횟수·나머지 종류까지 */
    if (secs[1]) {
      var totalMiss = misses.reduce(function (a, m) { return a + m.count; }, 0);
      var h3 = secs[1].querySelector('h3');
      if (h3) {
        h3.textContent = misses.length
          ? (info && info.interim ? '지금까지 자주 틀린 오개념' : '자주 틀린 오개념') +
            ' · 상위 ' + Math.min(3, misses.length) + '개 (총 ' + misses.length + '종 · ' + totalMiss + '회)'
          : '자주 틀린 오개념';
      }
      if (!misses.length) {
        secs[1].classList.add('is-clean');
        var none = secs[1].querySelector('.rep-none');
        if (none) {
          none.textContent = S.stat.total > 0
            ? '이번 판 오개념 오답이 없어요. 소수·1 수정을 잘 통과시켰어요 — 다음엔 콤보 유지에 도전해 보세요.'
            : '아직 베어 본 수정이 없어요. 한 판을 마치면 여기에 오개념이 쌓입니다.';
        }
      } else {
        var topCount = misses[0].count || 1;
        var cards2 = secs[1].querySelectorAll('.miss-card');
        Array.prototype.forEach.call(cards2, function (card, i) {
          var m = misses[i];
          if (!m) return;
          if (i === 0) card.classList.add('is-top');
          var cnt = card.querySelector('.cnt');
          if (cnt) cnt.textContent = (i + 1) + '위 · ' + m.count + '회';
          var share = totalMiss > 0 ? Math.round(m.count / totalMiss * 100) : 0;
          /* [R2-E] 반복 양상 메타 — 서로 다른 수정에서 몇 번인지, 어느 구간인지,
             회복했는지, 연습 재출제를 성공했는지를 횟수와 함께 읽힌다 */
          var parts = ['전체 오답의 ' + share + '%'];
          if (m.total > m.count) parts.push('누적 ' + m.total + '회');
          if (m.episodes >= 2) {
            parts.push('서로 다른 ' + (m.boss && m.distinct <= m.boss ? '보스 층' : '수정') + ' ' +
              m.distinct + '개에서 반복' + (m.pending ? ' · 아직 회복 전' : ''));
          } else if (m.count > m.episodes) {
            parts.push('같은 수정에서 ' + m.count + '회 시도');
          }
          var stageTxt = Object.keys(m.stages).map(function (k) {
            return k + (m.stages[k] > 1 ? ' ' + m.stages[k] + '회' : '');
          }).join(' · ');
          if (stageTxt && Object.keys(m.stages).length > 1) parts.push(stageTxt);
          if (m.boss) parts.push('보스에서 ' + m.boss + '회');
          var practiceDone = m.practicePassed + m.practiceFailed;
          if (practiceDone > 0) parts.push('연습 재출제 ' + practiceDone + '개 중 ' + m.practicePassed + '개 성공');
          else if (m.practiceQueued > 0) parts.push('연습 재출제 ' + m.practiceQueued + '개 진행 중');
          if (!m.pending && m.recovered > 0) parts.push('오답 뒤 정답으로 회복');
          var meta = document.createElement('div');
          meta.className = 'miss-meta';
          meta.innerHTML =
            '<span class="miss-share" aria-hidden="true"><i style="width:' + Math.round(m.count / topCount * 100) + '%"></i></span>' +
            '<span>' + escHtml(parts.join(' · ')) + '</span>';
          card.appendChild(meta);
        });
        var rest = misses.slice(3);
        if (rest.length) {
          var restCount = rest.reduce(function (a, m) { return a + m.count; }, 0);
          var restEl = document.createElement('p');
          restEl.className = 'miss-rest';
          restEl.innerHTML = '그 밖에 <b>' + rest.length + '종 ' + restCount + '회</b> — ' +
            rest.map(function (m) { return escHtml(m.label) + ' ' + m.count + '회'; }).join(' · ') +
            '<span>1위부터 하나씩 잡으면 나머지도 줄어요.</span>';
          secs[1].appendChild(restEl);
        }
      }
    }
  }

  function certHtml(mode, grade, acc, isNew, info, delta) {
    var best = bestOf(mode);
    var tag = MODES[mode].tag;
    var guide = gradeGuide(mode, acc, S.score, grade);
    delta = delta || recordDelta(mode, isNew, info || {});
    /* [R9] 0점 타임어택·무한에는 등급 배지 없음 — 인증서에도 등급 글자를 띄우지 않는다 */
    var noGrade = (mode === 'timeattack' || mode === 'endless') && !(S.score > 0);
    return '' +
      '<div class="cert"' + (isNew ? ' data-new="1"' : '') + '>' + (isNew ? '<span class="cert-new">NEW</span>' : '') +
      '<div class="cert-top"><span>Pickle Arcade · Unit 01</span><span>' + tag + '</span></div>' +
      (noGrade ? '<div class="cert-grade" aria-label="등급 없음">–</div>'
        : '<div class="cert-grade" data-grade="' + grade + '" aria-label="등급 ' + grade + '">' + grade + '</div>') +
      '<div class="cert-score">' + comma(S.score) + '<span>점</span></div>' +
      '<p class="cert-grade-note">' + escHtml(guide.basis) +
      (guide.next ? ' · ' + escHtml(guide.next) : '') + '</p>' +
      '<div class="cert-rows">' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '%</b></div>' +
      '<div><span>최대 콤보</span><b>' + S.maxCombo + '</b></div>' +
      '<div><span>완성 수정</span><b>' + (S.completed || 0) + '</b></div>' +
      '<div><span>최고 점수</span><b>' + comma(best.score || 0) + '</b></div>' +
      '</div>' +
      '<div class="cert-best">' + escHtml(delta.short) +
      ((best.score || 0) > 0 && best.grade ? ' · 최고 등급 ' + escHtml(best.grade) : '') + '</div>' +
      '<div class="cert-foot">소인수분해 · 소수 칼날 슬라이스 · ' + new Date().toLocaleDateString('ko-KR') + '</div>' +
      '</div>';
  }

  /* ---------------------------------------------------------------- input */
  function bindInput() {
    el.cv.addEventListener('pointerdown', function (e) {
      /* [R2-C] 카운트다운 중에는 스와이프를 시작해 둘 수 있다 — 베기 판정은
         checkSlices가 wrongState 동안 막고, 재개 순간부터 이어서 베어진다.
         카드 본문·일시정지·도움말에서는 시작 자체를 막는다 */
      if (!S || S.done || paused || helpOpen || wrongState === 'card') return;
      /* [C3] 두 번째 손가락·우클릭·펜 배럴 버튼은 진행 중인 스와이프를 빼앗지 않는다
         (다른 손으로 칼날 버튼을 누르는 동안 궤적이 끊기던 문제) */
      if (stroke || e.isPrimary === false || e.button) return;
      e.preventDefault();
      SFX.unlock();
      var r = el.cv.getBoundingClientRect();
      cvRect = r; cvRectAt = Date.now();
      var x = (e.clientX - r.left) * (W / Math.max(1, r.width));
      var y = (e.clientY - r.top) * (H / Math.max(1, r.height));
      strokeBegin(x, y, e.pointerId);
      S.kbMode = false;
      try { el.cv.setPointerCapture(e.pointerId); } catch (err) {}
      el.cv.classList.add('grabbing');
      /* [R3-B] 누르는 순간 궤적 머리와 작은 링을 바로 찍는다 — 첫 pointermove와
         다음 프레임까지 화면이 무반응이면 입력이 늦게 닿은 것처럼 느껴진다.
         톡 후보를 붙든 경우 링이 그 수정 위에 겹쳐 '찍혔다'는 신호가 된다 */
      pushTrail(x, y, true);
      ring(x, y, blade(S.prime).rgb, 5, 24);
      SFX.play('slash', { p: S.prime, v: 0.35, x: panX(x) });   /* [D2] 누르는 순간은 작게, 속도는 스와이프가 만든다 */
    }, { passive: false });

    el.cv.addEventListener('pointermove', function (e) {
      if (!stroke || e.pointerId !== stroke.id || !S || paused || helpOpen || wrongState === 'card') return;
      /* [R5-E] 캡처가 실패한 채 창 밖에서 버튼을 떼고 돌아오면 버튼 없는
         이동이 계속 베고, 다음 pointerdown까지 막혔다 — 떼진 이동은 취소로 끊는다 */
      if (e.pointerType !== 'touch' && !(e.buttons & 1)) { endPtr(e, true); return; }
      e.preventDefault();
      /* [C3] 캐시한 위치가 오래됐으면 다시 잰다 — 스크롤·주소창 접힘으로 캔버스가
         움직인 뒤에도 손가락과 궤적이 어긋나지 않게 */
      if (!cvRect || Date.now() - cvRectAt > 200) {
        cvRect = el.cv.getBoundingClientRect(); cvRectAt = Date.now();
      }
      var r = cvRect;
      var x = (e.clientX - r.left) * (W / Math.max(1, r.width));
      var y = (e.clientY - r.top) * (H / Math.max(1, r.height));
      var evts = [];
      if (e.getCoalescedEvents) {
        try { evts = e.getCoalescedEvents() || []; } catch (err) { evts = []; }
      }
      if (evts.length > 1) {
        /* [R3-B] 합쳐진 중간 지점을 버리지 않고 모두 잇는다 — 예전에는 최근
           16개만 남기고 앞부분을 버려, 빠른 곡선 스와이프의 앞 구간이 직선으로
           잘리며 목표를 비끼거나 옆 함정을 긁었다. 2px 미만 미세 이동만
           건너뛰고(마지막 지점은 항상 처리), 비정상적으로 많을 때만 전체
           구간에 고르게 솎아 처음·마지막 지점을 지킨다.
           마지막 합쳐진 지점이 현재 지점과 같으면 중복 구간을 만들지 않는다 */
        var stride = evts.length > 72 ? Math.ceil(evts.length / 72) : 1;
        for (var i = 0; i < evts.length; i += stride) {
          var isLast = i + stride >= evts.length;
          var j = isLast ? evts.length - 1 : i;
          var ex = (evts[j].clientX - r.left) * (W / Math.max(1, r.width));
          var ey = (evts[j].clientY - r.top) * (H / Math.max(1, r.height));
          if (!isLast && Math.hypot(ex - stroke.lx, ey - stroke.ly) < 2) continue;
          strokeMove(ex, ey, evts[j].timeStamp);
          pushTrail(ex, ey);
          if (!stroke) return;   /* 오답 카드가 열리며 끊긴 경우 */
          if (isLast) break;
        }
        var lastEv = evts[evts.length - 1];
        if (lastEv.clientX === e.clientX && lastEv.clientY === e.clientY) return;
      }
      strokeMove(x, y, e.timeStamp);
      pushTrail(x, y);
    }, { passive: false });

    function endPtr(e, cancelled) {
      if (!stroke) return;
      if (e && e.pointerId !== undefined && e.pointerId !== stroke.id) return;
      /* [C3] 일시정지·도움말·오답 카드가 열린 채 손을 떼면 베지 않는다 */
      if (paused || helpOpen || wrongState) cancelled = true;
      if (!cancelled && e && isFinite(e.clientX + e.clientY)) {
        /* [C3] 뗀 지점까지의 마지막 구간도 판정한다 — 빠른 플릭은 마지막
           pointermove와 뗀 지점 사이가 길어, 그 구간에 있던 수정을 놓쳤다 */
        var r = el.cv.getBoundingClientRect();
        cvRect = r; cvRectAt = Date.now();
        var x = (e.clientX - r.left) * (W / Math.max(1, r.width));
        var y = (e.clientY - r.top) * (H / Math.max(1, r.height));
        if (Math.hypot(x - stroke.lx, y - stroke.ly) > 2) {
          strokeMove(x, y, e.timeStamp);
          pushTrail(x, y);
        } else {
          stroke.lx = x; stroke.ly = y;
          stroke.maxDisp = Math.max(stroke.maxDisp || 0,
            Math.hypot(x - stroke.sx, y - stroke.sy));
        }
      }
      strokeEnd(!!cancelled);
      el.cv.classList.remove('grabbing');
    }
    el.cv.addEventListener('pointerup', function (e) { endPtr(e, false); });
    /* [C3] 시스템 취소(알림·제스처)는 톡 베기로 치지 않는다 */
    el.cv.addEventListener('pointercancel', function (e) { endPtr(e, true); });
    el.cv.addEventListener('lostpointercapture', function () { if (stroke) endPtr({}, true); });
    el.cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    /* [R3-C] 칼날 바를 누른 채 옆으로 밀면 지나가는 버튼마다 교체된다(글리산도) —
       엄지를 떼었다 다시 누르는 왕복 없이 2→3→5로 훑어 바꿀 수 있다.
       칼날 바에서 시작한 포인터만 추적하므로, 캔버스 스와이프가 아래로
       넘쳐 바에 닿아도(캔버스 캡처 중이라 enter 자체가 안 오지만) 안전하다 */
    var bladeDragId = null;
    function bladeDragEnd(e) {
      if (bladeDragId !== null && e.pointerId === bladeDragId) bladeDragId = null;
    }
    global.addEventListener('pointerup', bladeDragEnd);
    global.addEventListener('pointercancel', bladeDragEnd);
    el.bblades.forEach(function (btn) {
      var downAt = 0;
      /* 누르는 순간 교체 — click(손을 뗄 때)을 기다리지 않는다 */
      btn.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault(); /* 포커스 이동·스크롤 방지 */
        downAt = Date.now();
        bladeDragId = e.pointerId;
        /* 터치 암묵 캡처를 풀어야 옆 버튼으로 밀 때 pointerenter가 온다 */
        try { btn.releasePointerCapture(e.pointerId); } catch (err) {}
        SFX.unlock();
        selectPrime(+btn.getAttribute('data-prime'));
      });
      btn.addEventListener('pointerenter', function (e) {
        if (bladeDragId === null || e.pointerId !== bladeDragId || !(e.buttons & 1)) return;
        downAt = Date.now();   /* 길게 밀다 같은 버튼에서 떼도 click이 중복 처리되지 않게 */
        selectPrime(+btn.getAttribute('data-prime'));
      });
      btn.addEventListener('click', function (e) {
        if (Date.now() - downAt < 1000) return; /* pointerdown에서 이미 처리 */
        SFX.unlock();
        selectPrime(+btn.getAttribute('data-prime'));
        /* [R5-D] 키보드·보조기술 클릭(detail 0) 뒤에는 포커스를 게임으로 돌려
           다음 Enter가 이 버튼 재실행이 아니라 베기가 되게 한다 */
        if (e.detail === 0 && btn.blur) btn.blur();
      });
    });

    document.addEventListener('keydown', function (e) {
      /* [P1-7] Ctrl·Cmd·Alt 조합(새로고침·복사·탭 전환 등 브라우저 단축키)은 가로채지 않는다 */
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.isComposing || e.keyCode === 229) return;   /* [C3] 한글 입력 조합 중 Enter는 베기가 아니다 */
      if (wrongState) {
        if (e.key === 'Tab') { trapTab(e, el.wrong); return; }
        if ((e.key === 'm' || e.key === 'M' || e.code === 'KeyM') && !e.repeat) { toggleSound(); return; }
        /* [R2-C] 카운트다운은 준비 시간 — 칼날 교체만 허용하고 베기·일시정지는 막는다.
           확인 키는 Enter·Esc·Space로 통일하되, 카운트다운을 건너뛰는 키는 없다 */
        if (wrongState === 'count' && modalBladeKey(e)) return;
        e.preventDefault();
        if (wrongState === 'card' && !e.repeat &&
            (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ')) confirmWrongCard();
        return;
      }
      if (el.help.classList.contains('on')) {
        if (e.key === 'Tab') { trapTab(e, el.help); return; }
        if ((e.key === 'm' || e.key === 'M' || e.code === 'KeyM') && !e.repeat) { toggleSound(); return; }
        var aeH = document.activeElement;
        var onHelpBtn = !!(aeH && (aeH.tagName === 'BUTTON' || aeH.tagName === 'A') && el.help.contains(aeH));
        if (e.key === 'Escape') { e.preventDefault(); if (!e.repeat) closeHelp(); }
        else if (e.key === 'Enter' && !onHelpBtn) { e.preventDefault(); closeHelp(); }
        else if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'PageDown' || e.key === 'PageUp') {
          /* [R2-C] 닫기 버튼에 포커스가 있어도 키보드로 도움말을 스크롤할 수 있게 */
          e.preventDefault();
          if (el.helpScroll) {
            var page = el.helpScroll.clientHeight * 0.85;
            el.helpScroll.scrollTop += e.key === 'ArrowDown' ? 56
              : e.key === 'ArrowUp' ? -56 : e.key === 'PageDown' ? page : -page;
          }
        }
        return;
      }
      var k = e.key;
      var code = e.code || '';
      /* [D1] 난이도 칩 radiogroup — 칩에 포커스가 있으면 ←→로 단계를 바꾼다 */
      if (screen === 'title' && el.diffPick && document.activeElement && el.diffPick.contains(document.activeElement) &&
          (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown' || k === 'Home' || k === 'End')) {
        e.preventDefault();
        if (e.repeat || !el.diffBtns || !el.diffBtns.length) return;
        var ci = el.diffBtns.indexOf(document.activeElement);
        if (ci < 0) ci = level === 2 ? 1 : 0;
        var ni = (k === 'ArrowLeft' || k === 'ArrowUp') ? (ci + el.diffBtns.length - 1) % el.diffBtns.length
          : (k === 'Home' ? 0 : (k === 'End' ? el.diffBtns.length - 1 : (ci + 1) % el.diffBtns.length));
        setLevel(+el.diffBtns[ni].getAttribute('data-level'));
        focusEl(el.diffBtns[ni]);
        return;
      }
      /* [R5-D] 도움말은 어느 화면에서든 H·? 로 — ? 버튼까지 Tab으로 가야만
         열 수 있으면 키보드 전용 플레이에서 사실상 없는 기능이다 */
      if (!e.ctrlKey && !e.metaKey && !e.altKey && (code === 'KeyH' || k === '?')) {
        e.preventDefault();
        if (!e.repeat) openHelp();
        return;
      }
      if (paused) {
        if (k === 'Tab') { trapTab(e, el.pause); return; }
        if ((k === 'm' || k === 'M' || code === 'KeyM') && !e.repeat) { toggleSound(); return; }
        if (modalBladeKey(e)) return;   /* [R2-C] 재개 전에 칼날을 바꿔 둘 수 있다 */
        /* [D] 포커스된 버튼(처음부터·나가기 등)은 Enter/Space 기본 동작으로 실행되게 둔다 */
        var onPauseBtn = document.activeElement && el.pause && el.pause.contains(document.activeElement);
        /* [R2-C] Esc/P를 누르고 있어도 일시정지가 토글 반복되지 않게 키 반복은 무시 */
        if (!e.repeat && (k === 'Escape' || code === 'KeyP' || ((k === 'Enter' || k === ' ') && !onPauseBtn))) { e.preventDefault(); setPaused(false); }
        return;
      }
      if (screen === 'play' && S && !S.done) {
        /* [C3] 물리 키 위치(code)로도 받는다 — 한글 자판·다른 배열에서도 1~5/Q/E/A/D가 동작.
           [R2-C] 숫자·Q/E 처리는 모달 분기와 공유하는 modalBladeKey로 모았다 */
        if (modalBladeKey(e)) return;
        if (k === 'Home' || k === 'End') {
          e.preventDefault();
          if (!e.repeat) moveTargetEdge(k === 'End');
          return;
        }
        /* [R5-D] Tab은 조준 이동이 아니라 표준 포커스 이동으로 돌려준다 —
           예전에는 Tab을 가로채 HUD 버튼(일시정지·도움말·소리)에 키보드로
           닿을 방법이 없었고, 닿아도 Enter가 베기로 가로채졌다(아래 참조).
           조준은 방향키·A/D·W/S, 처음·끝은 Home/End가 맡는다 */
        if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown' ||
            code === 'KeyA' || code === 'KeyD' || code === 'KeyW' || code === 'KeyS') {
          e.preventDefault();
          moveTarget((k === 'ArrowLeft' || k === 'ArrowUp' || code === 'KeyA' || code === 'KeyW') ? -1 : 1);
          return;
        }
        /* [B] Enter/Space를 누르고 있어도 연쇄 베기가 되지 않게 키 반복은 무시.
           [R5-D] Tab으로 포커스한 버튼이 있으면 그 버튼이 먼저다 — 칼날이면
           교체, HUD 버튼이면 그 동작을 실행하고 포커스를 게임으로 돌린다
           (일시정지·도움말은 모달이 포커스를 가져가므로 blur가 닿지 않는다) */
        if (k === 'Enter' || k === ' ') {
          e.preventDefault();
          if (e.repeat) return;
          var ae = document.activeElement;
          if (ae && (ae.tagName === 'BUTTON' || ae.tagName === 'A') &&
              ae.closest && ae.closest('.screen[data-screen="play"]')) {
            if (ae.classList && ae.classList.contains('blade')) {
              selectPrime(+ae.getAttribute('data-prime'));
            } else {
              ae.click();
            }
            if (document.activeElement === ae && ae.blur) ae.blur();
            return;
          }
          slashTarget();
          return;
        }
        if (code === 'KeyP') { e.preventDefault(); if (!e.repeat) setPaused(true); return; }
      }
      if ((k === 'm' || k === 'M' || code === 'KeyM') && !e.repeat) toggleSound();
      if (k === 'Escape' && !e.repeat) {   /* [R2-C] Esc를 누른 채 재개돼도 다시 멈추지 않게 */
        if (screen === 'play') setPaused(true);
        else if (screen === 'report' && S && S._interimReport) { show('clear'); focusEl(el.clearNext); }
        else if (screen === 'intro' || screen === 'clear' || screen === 'report') show('title');
      }
      if (k === 'Enter') {
        /* [C4] 버튼에 포커스가 있으면 기본 click(그 버튼의 동작)이 정답이다 —
           여기서 또 시작하면 이어하기/모드 버튼을 눌렀는데 스테이지 1이 먼저 열린다 */
        var ae = document.activeElement;
        if (ae && (ae.tagName === 'BUTTON' || ae.tagName === 'A')) return;
        /* [R7-C] 기본 동작을 막는다 — 여기서 화면을 넘기면 show('intro')가 새로 포커스한
           「출격」 버튼에 같은 Enter의 기본 클릭이 이어져, 타이틀·클리어·리포트에서 Enter로
           넘어가면 인트로를 건너뛰고 바로 플레이가 되어 버렸다 */
        e.preventDefault();
        /* [R5-A] Enter는 화면의 주 버튼과 같은 동작 — 진행도가 있으면
           이어하기가 주 버튼이므로 ①로 되돌아가지 않는다 */
        if (screen === 'title') {
          SFX.unlock();
          if (!progCleared() && progStage() > 0) startCampaign(progStage(), true);
          else startCampaign(0, true);
        }
        else if (screen === 'intro') startFromIntro();
        else if (screen === 'clear') nextStage();
        else if (screen === 'report') el.reportAgain.click();   /* [A5] 다른 화면과 같은 Enter 동선 */
      }
    });

    /* [C3] 플레이 중 Space를 떼는 동작이 포커스된 칼날 버튼을 눌러 버리지 않게.
       [R2-C] 오답 카드·카운트다운 중 누른 Space를 재개 뒤에 떼는 경우도 막는다.
       일시정지·도움말에서는 포커스된 버튼의 Space 실행이 의도된 동작이라 제외 */
    document.addEventListener('keyup', function (e) {
      if (screen === 'play' && S && !S.done && !paused && !helpOpen && e.key === ' ') e.preventDefault();
    });

    /* [R2-C] 포커스 트랩 보강 — Tab만이 아니라 프로그램적 포커스·스크린리더 이동으로
       모달 밖 요소에 포커스가 가면 최상위 모달 첫 요소로 되돌린다(inert 미지원 환경 대비) */
    document.addEventListener('focusin', function (e) {
      var box = topModal();
      if (!box || box.contains(e.target)) return;
      var items = modalFocusables(box);
      if (items.length) focusEl(items[0]);
      else if (e.target && e.target.blur) { try { e.target.blur(); } catch (err) {} }
    });

    /* [D] resize·visualViewport·ResizeObserver가 한 번에 울려도 프레임당 한 번만 재배치 */
    var resizeQueued = false;
    function onResize() {
      if (resizeQueued) return;
      resizeQueued = true;
      requestAnimationFrame(function () {
        resizeQueued = false;
        setAppHeight();
        if (screen === 'play') sizeCabinet();
        if (screen === 'title') resizeTitle();
      });
    }
    global.addEventListener('resize', onResize);
    global.addEventListener('orientationchange', function () { setTimeout(onResize, 220); });
    if (global.visualViewport) global.visualViewport.addEventListener('resize', onResize);
    if (global.ResizeObserver && el.cabinet) {
      new ResizeObserver(function () { if (screen === 'play') onResize(); }).observe(el.cabinet);
    }

    el.btnSound.addEventListener('click', toggleSound);
    el.btnSound2.addEventListener('click', toggleSound);
    el.btnHow.addEventListener('click', openHelp);
    if (el.introHow) el.introHow.addEventListener('click', openHelp);   /* [B4] 인트로에서 바로 도움말 */
    if (el.firstHelp) el.firstHelp.addEventListener('click', openHelp); /* [B4] 타이틀 첫 플레이 띠 */
    if (el.btnGuide) el.btnGuide.addEventListener('click', openHelp);
    if (el.pauseGuide) el.pauseGuide.addEventListener('click', openHelp);
    el.helpClose.addEventListener('click', closeHelp);
    el.help.addEventListener('click', function (e) { if (e.target === el.help) closeHelp(); });

    el.pauseResume.addEventListener('click', function () { setPaused(false); });
    el.pauseRestart.addEventListener('click', function () {
      setPaused(false);
      if (!S) return show('title');
      accrueNewMisses(); saveNow();   /* [C4] 다시 시작해도 지금까지의 오개념 기록은 남긴다(나가기와 동일) */
      SFX.play('start');
      if (S.mode === 'campaign') startCampaign(S.stageIdx, true);
      else startMode(S.mode);
    });
    el.pauseQuit.addEventListener('click', function () { setPaused(false); exitPlay(); });
    el.pause.addEventListener('click', function (e) { if (e.target === el.pause) setPaused(false); });
    if (el.wrongOk) {
      /* pointerdown·click 둘 다 받되 confirmWrongCard의 상태 가드가 중복 실행을 막는다.
         오버레이가 pointer-events:auto라 뒤 캔버스로 클릭이 통과하지 않는다. */
      el.wrongOk.addEventListener('pointerdown', function (e) { e.preventDefault(); confirmWrongCard(); });
      el.wrongOk.addEventListener('click', function () { confirmWrongCard(); });
    }
    document.addEventListener('visibilitychange', function () {
      /* [R2-C] 도움말이 열려 있으면 이미 동결 중 — 그 아래에 일시정지를 겹쳐 쌓으면
         도움말을 닫았을 때 포커스가 일시정지 뒤로 복원되는 문제가 생긴다 */
      if (document.hidden && screen === 'play' && S && !S.done && !paused && !helpOpen && !wrongState) setPaused(true);
    });
    /* [R2-C] 탭 전환(visibility)만이 아니라 창 포커스 상실(Alt+Tab·다른 창 클릭)에서도
       멈춘다 — 보이는 채로 수정만 떨어져 하트를 잃는 경우 방지 */
    global.addEventListener('blur', function () {
      windowBlurred = true;
      if (screen === 'play' && S && !S.done && !paused && !helpOpen && !wrongState) setPaused(true);
    });
    global.addEventListener('focus', function () { windowBlurred = false; });

    el.start.addEventListener('click', function () { SFX.unlock(); SFX.play('start'); startCampaign(0, true); });
    el.cont.addEventListener('click', function () { SFX.unlock(); SFX.play('click'); startCampaign(progStage() || 0, true); });
    el.ta.addEventListener('click', function () { SFX.unlock(); SFX.play('start'); startMode('timeattack'); });
    el.end.addEventListener('click', function () { SFX.unlock(); SFX.play('start'); startMode('endless'); });
    if (el.ch) el.ch.addEventListener('click', function () { SFX.unlock(); SFX.play('start'); startMode('challenge'); });
    /* [R5-A] 로드맵 복습 선택 — 완료·지금 구간만 눌리고 잠긴 구간은 disabled.
       복습으로 클리어해도 save.stage는 max로만 올라가 진행도가 줄지 않는다 */
    if (el.titleRoad) el.titleRoad.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('button[data-road-stage]') : null;
      if (!btn || btn.disabled) return;
      SFX.unlock(); SFX.play('click');
      startCampaign(+btn.getAttribute('data-road-stage'), true);
    });
    /* [R5-A] 도움말 목차 — 스크롤 컨테이너 안에서만 이동하고 포커스도 절로 옮긴다 */
    (el.helpJump || []).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var sec = document.getElementById(btn.getAttribute('data-help-jump'));
        if (!sec || !el.helpScroll) return;
        /* offsetTop은 기준 조상이 달라 어긋날 수 있어 화면 좌표로 계산 */
        el.helpScroll.scrollTop = Math.max(0, el.helpScroll.scrollTop +
          sec.getBoundingClientRect().top - el.helpScroll.getBoundingClientRect().top - 46);
        try { sec.focus({ preventScroll: true }); } catch (err) { sec.focus(); }
      });
    });
    el.reset.addEventListener('click', function () {
      /* [R5-A] 진행도까지 지워지는 사실을 확인 문구에 포함 */
      if (!confirm('이 기기의 스테이지 진행도·최고 점수·오개념 기록·난이도 선택을 모두 지울까요? 되돌릴 수 없어요.')) return;
      SAVE.reset(SAVE_KEY);
      save = sanitizeSave(SAVE.read(SAVE_KEY, null));
      level = 1;   /* [D1] 지운 기기는 기본값(1단계 쉬움)으로 돌아간다 */
      refreshTitleBest();
      refreshDiffUI();
      toast('기록을 지웠어요');
      focusEl(el.start); /* 지운 뒤 숨는 버튼에 포커스가 남지 않게 */
    });

    el.introGo.addEventListener('click', startFromIntro);
    if (el.diffBtns && el.diffBtns.length) el.diffBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        SFX.unlock();
        setLevel(+b.getAttribute('data-level'));
      });
    });
    el.introBack.addEventListener('click', function () { show('title'); });
    el.home.addEventListener('click', function () { setPaused(true); });
    el.clearNext.addEventListener('click', nextStage);
    el.clearReport.addEventListener('click', function () {
      if (S) {
        var acc = S.stat.total ? S.stat.firstTry / S.stat.total : 0;
        renderReport('campaign', acc, gradeFor('campaign', acc, S.score, false), false,
          { prevBest: curBest().score || 0, accrued: true, interim: true });   /* [C4] stageClear에서 이미 합산됨 — 표시에서 다시 더하지 않는다 */
        show('report');
        focusReportHead();   /* [R5-C] 중간 리포트도 제목부터 */
      }
    });
    el.clearHome.addEventListener('click', function () { show('title'); });
    el.reportAgain.addEventListener('click', function () {
      if (!S) return show('title');
      /* [A5] 중간 리포트에서는 누적 점수·통계를 이어서 다음 스테이지 인트로로 */
      if (S._interimReport && S.mode === 'campaign' && !S.done && !S.finishedAll) {
        startCampaign(S.stageIdx + 1, false);
      } else if (S.mode === 'campaign') startCampaign(S.finishedAll ? 0 : S.stageIdx, true);
      else startMode(S.mode);
    });
    /* [R5-C] 약한 구간 연습 — 인덱스를 다시 검증하고 fresh로 연다(진행도·기록 유지) */
    if (el.reportWeak) el.reportWeak.addEventListener('click', function () {
      if (!S || S._interimReport) return;
      var idx = S._reportWeakIdx;
      if (typeof idx !== 'number' || idx < 0 || idx >= D.STAGES.length) return;
      SFX.unlock(); SFX.play('start');
      startCampaign(idx, true);
    });
    el.reportStage.addEventListener('click', function () {
      if (S && S._interimReport) { show('clear'); focusEl(el.clearNext); }
      else show('title');
    });
    el.reportHome.addEventListener('click', function () { global.location.href = '../'; });
    if (el.teacher) el.teacher.addEventListener('click', function () {
      document.body.classList.toggle('teacher');
      var teacherOn = document.body.classList.contains('teacher');
      el.teacher.textContent = teacherOn ? '교사용 끄기' : '교사용 크게 보기';
      el.teacher.setAttribute('aria-pressed', teacherOn ? 'true' : 'false');   /* [R5-C] */
    });
  }

  function pushTrail(x, y, force) {
    if (!S || !isFinite(x + y)) return;
    var lastPt = S.trail[S.trail.length - 1];
    var v = 0;
    if (lastPt && !force) {
      var dx = x - lastPt.x, dy = y - lastPt.y;
      var d2 = dx * dx + dy * dy;
      /* [C] 제자리 떨림·과밀 점 제거 — 점 수가 줄어 궤적 그리기가 가벼워진다 */
      if (d2 < 9) return;
      v = clamp(Math.sqrt(d2) / 30, 0, 1);   /* 구간 속도 0~1 — 심 굵기에 쓴다 */
    }
    /* [R4-B] 그을 때의 티어를 점에 새긴다 — 각성/하락이 스와이프 중간에 일어나도
       이미 그은 궤적이 소급해 굵어지거나 얇아지지 않고, 경계가 성장의 증거로 남는다 */
    S.trail.push({ x: x, y: y, age: 0, p: S.prime, v: v, t: S.bladeTier || 0 });
    /* [R3-B] 상한 26→44 — 합쳐진 입력이 촘촘한 기기에서는 궤적 꼬리가
       수명(0.3초)이 다하기 전에 잘려 나가 스와이프 중간이 끊겨 보였다.
       점 간격 하한(3px)은 그대로라 느린 움직임의 점 수는 늘지 않는다 */
    if (S.trail.length > 44) S.trail.shift();
  }

  function syncSoundBtns() {
    var on = SFX.enabled();
    [el.btnSound, el.btnSound2].forEach(function (b) {
      if (!b) return;
      b.textContent = on ? '🔊' : '🔇';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', on ? '소리 끄기' : '소리 켜기');
    });
  }
  function toggleSound() {
    var on = SFX.toggle();
    syncSoundBtns();
    if (on) toast('소리 켜짐');
  }

  function startFromIntro() {
    /* [C4] 인트로 화면에서만 — Enter 키다운 핸들러와 포커스된 출격 버튼의
       기본 click이 겹치면 큐가 리셋돼 같은 수정이 중복 등장하던 문제 */
    if (screen !== 'intro' || !S || !S.stage) return;
    /* [P1-1] 0에서 새로 세는 판의 elapsedLv 초기화는 실제 출격 때 — 인트로 진입·뒤로 가기만으로 지우지 않는다 */
    if (S.mode === 'campaign' && S.elapsedFresh) { save.elapsedLv[lvKey()] = 0; S.elapsedFresh = false; }
    stroke = null;
    SFX.unlock(); SFX.play('start');
    S.queue = stageQueue(S.stage.list);
    show('play');
    sizeCabinet();
    syncBlades(); syncHUD(); setPrompt();
    S.pops.length = 0; S.popQ = [];   /* 이전 판·스테이지 배너가 인트로를 건너 잔류하지 않게 */
    /* [C2] 출격 배너 — 인트로에서 플레이로 넘어온 맥락을 한 번 더 찍어준다 (조작 차단 없음) */
    pop(S.stage.badge + ' ' + S.stage.name,
      '수정 ' + countComposites(S.queue) + '개 · 구간 끝에서 ' + S.stage.boss.name,
      '#ffe9b8', 1.5, 2);
  }

  function nextStage() {
    var on = document.querySelector('.screen.on');
    if (on && on.dataset.screen !== 'clear') return;
    if (!S) return show('title');
    var next = S.stageIdx + 1;
    if (next >= D.STAGES.length) return endRun('campaign');
    startCampaign(next, false);
  }

  function exitPlay() {
    if (!S) return show('title');
    /* [C4] 보스 격파·챌린지 실패 연출(pending) 중 나가면 pending이 영영 실행되지 않아
       클리어 진행도가 저장되지 않았다 — 나가기 전에 확정부터 실행한다 */
    if (S.pending && S.pending.fn) { var fn = S.pending.fn; S.pending = null; fn(); }
    /* [R5-E] pending 확정으로 이미 리포트가 떴으면(챌린지 실패·최종 클리어)
       나가기가 그 화면을 타이틀로 덮지 않는다 — '결과 보고 나가기' 약속 유지 */
    if (S.done && screen === 'report') return;
    if (S.mode === 'campaign') {
      accrueNewMisses(); saveNow();
      show('title');
    } else {
      if (!S.done) endRun(S.mode); else show('title');
    }
  }

  /* --------------------------------------------------------------- 난이도 칩
     타이틀의 1단계(쉬움)/2단계(도전) — 둘 다 잠금 없이 바로 고른다(중1 2단원과 같은 UX).
     기본값은 1단계이고, 사용자가 직접 고른 단계만 세이브(level·levelPicked)에 남긴다. */
  function refreshDiffUI() {
    if (el.hudLv) {
      el.hudLv.textContent = levelInfo().name;
      el.hudLv.title = levelInfo().name + ' · ' + levelInfo().tag + ' — ' + diffNoteText();
    }
    if (el.diffNote) el.diffNote.textContent = diffNoteText();
    /* [R5] 약 18~28분은 2단계 기준이었다 — 1단계는 체공·간격이 길어 각 스테이지 1.5배
       (합 31분)라, 현재 난이도의 스테이지 시간 합으로 같은 폭(−2~+8)의 안내를 만든다 */
    if (el.factMinutes) {
      var totMin = 0;
      stagesNow().forEach(function (st) { totMin += parseInt(stageMinutesText(st), 10) || 0; });
      el.factMinutes.textContent = '약 ' + Math.max(1, totMin - 2) + '~' + (totMin + 8) + '분';
    }
    if (el.diffPick) el.diffPick.setAttribute('data-level', String(level));
    if (!el.diffBtns || !el.diffBtns.length) return;
    el.diffBtns.forEach(function (b) {
      var on = +b.getAttribute('data-level') === level;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;   /* radiogroup 로빙 탭인덱스 */
    });
  }
  function setLevel(v, quiet) {
    var next = v === 2 ? 2 : 1;
    level = next;
    save.level = next;
    if (!quiet) { save.levelPicked = true; saveNow(); }   /* 직접 고른 단계만 다음에 열 때도 기억한다 */
    refreshDiffUI();
    refreshTitleBest();
    if (!quiet) {
      try { SFX.play('click'); } catch (e) {}
      toast(levelInfo().name + ' · ' + levelInfo().tag + ' — ' + diffNoteText(), 3400);
    }
  }

  function refreshTitleBest() {
    var parts = [];
    var best = curBest();
    var lvName = levelInfo().name;
    if (best.score > 0) parts.push(lvName + ' 스테이지 ' + comma(best.score) + '점' + (best.grade ? ' (' + escHtml(best.grade) + ')' : ''));
    /* [R9] 타임어택·무한은 0점으로 끝난 한 판도 기록(played) — 타이틀에 '0점'으로 보이고 등급은 없다 */
    if (save.timeattack.score > 0 || save.timeattack.played) parts.push('타임어택 ' + comma(save.timeattack.score || 0) + '점' + (save.timeattack.score > 0 && save.timeattack.grade ? ' (' + escHtml(save.timeattack.grade) + ')' : ''));
    if (save.endless.score > 0 || save.endless.played) parts.push('무한 ' + comma(save.endless.score || 0) + '점' + (save.endless.score > 0 && save.endless.grade ? ' (' + escHtml(save.endless.grade) + ')' : ''));
    if (save.challenge && save.challenge.score > 0) parts.push('챌린지 ' + comma(save.challenge.score) + '점' + (save.challenge.grade ? ' (' + escHtml(save.challenge.grade) + ')' : ''));
    /* [R7-E] ①~④까지만 깨고 멈춘 기기에도 진행도가 있는데 "아직 기록이 없어요"라고
       보이지 않게 — 점수 기록이 없어도 진행 중인 구간을 알려 준다 */
    var pCleared = progCleared(), pStage = progStage();
    var progHead = pCleared ? lvName + ' 전 구간 클리어'
      : (pStage > 0 ? lvName + ' 진행 중 — ' + D.STAGES[Math.min(pStage, D.STAGES.length - 1)].badge + ' ' +
          D.STAGES[Math.min(pStage, D.STAGES.length - 1)].name + '부터 이어서' : '');
    el.titleBest.innerHTML = parts.length ? '최고 기록 — ' + parts.join(' · ')
      : (progHead ? progHead + ' 완주하면 최고 기록이 남아요' : lvName + '는 아직 기록이 없어요 · 첫 판을 열어 보세요');
    if (el.titleFirst) el.titleFirst.hidden = !isFirstPlay();   /* [B4] 기록이 생기면 첫 플레이 띠는 접는다 */
    /* [R5-A] 지울 기록이 없을 때는 초기화 버튼을 숨긴다(눌러도 할 일이 없음) */
    if (el.reset) el.reset.style.display =
      (parts.length || pStage > 0 || pCleared || Object.keys(save.misses || {}).length) ? '' : 'none';

    var cur = pCleared ? D.STAGES.length : clamp(pStage || 0, 0, D.STAGES.length - 1);
    var hasProgress = !pCleared && pStage > 0;
    var nextSt = D.STAGES[cur];
    /* [R5-A] 첫 화면에서 '지금 무엇을 하면 되는지' 한 줄 — 상태마다 다음 행동이 다르다 */
    if (el.titleNext) {
      el.titleNext.innerHTML = '<span class="t-next-k">지금 할 일 · ' + lvName + '(' + levelInfo().tag + ')</span>' + (
        pCleared
          ? '<b>' + lvName + ' 전 스테이지 클리어!</b> 아래 로드맵에서 구간을 골라 복습하거나, 바로 도전 모드에서 기록을 노려 보세요.'
          : hasProgress
            ? '다음은 <b>' + nextSt.badge + ' ' + nextSt.name + '</b> (' + stageMinutesText(nextSt) + ') — <b>이어하기</b>를 누르면 그 구간 인트로로 가요. 점수는 그 구간부터 새로 세요.'
            : isFirstPlay()
              ? '<b>스테이지 ① 소수와 합성수</b>부터 시작하세요 (약 ' + stageMinutesText(nextSt) + '). 합성수 수정만 베고, 금빛 소수·1은 통과시키면 돼요.'
              : lvName + '에는 진행 중인 스테이지가 없어요 — <b>①부터 새 판</b>으로 시작하거나 아래 모드에 바로 도전해 보세요.');    }
    /* [R5-A] 주 버튼은 상태의 다음 행동과 일치시킨다. 진행도가 있으면 이어하기가
       주 버튼(Enter도 같은 동작)이고, ①부터는 보조 버튼으로 물러난다 */
    el.cont.style.display = (pStage > 0 || pCleared) ? '' : 'none';
    el.cont.textContent = pCleared ? '⑤ 최종 결전 복습' : nextSt.badge + '부터 이어하기';
    /* Enter 표시는 주 버튼에만 — 보조 버튼에 붙으면 Enter 동작과 어긋난다 */
    el.start.innerHTML = pCleared ? '처음부터 다시 도전 <span class="k">Enter</span>'
      : hasProgress ? '①부터 새 판' : '① 스테이지 시작하기 <span class="k">Enter</span>';
    el.start.classList.toggle('lime', !hasProgress);
    el.start.classList.toggle('ghost', hasProgress);
    el.cont.classList.toggle('lime', hasProgress);
    el.cont.classList.toggle('ghost', !hasProgress);
    el.cont.style.order = hasProgress ? '-1' : '';
    if (hasProgress) el.cont.innerHTML = nextSt.badge + '부터 이어하기 <span class="k">Enter</span>';
    el.start.setAttribute('aria-label', hasProgress
      ? '스테이지 1부터 새 판 시작 (저장된 진행도는 그대로 남아요)'
      : (pCleared ? '스테이지 1부터 처음부터 다시 도전' : '스테이지 1 소수와 합성수 시작하기'));
    el.cont.setAttribute('aria-label', pCleared
      ? '스테이지 5 최종 결전 복습하기'
      : '스테이지 ' + (cur + 1) + ' ' + nextSt.name + '부터 이어하기 (점수는 0부터 새로 셉니다)');

    /* [R5-A] 모드 카드에 최고 기록과 추천 시점을 카드 안에서 바로 읽게 */
    var modeRec = { timeattack: save.timeattack, endless: save.endless, challenge: save.challenge };
    var modeGoal = { timeattack: 'S등급 15,000점부터', endless: 'S등급 20,000점부터', challenge: '완주해야 등급이 열려요' };
    (el.modeMeta || []).forEach(function (m) {
      var rec = modeRec[m.getAttribute('data-mode-meta')];
      var has = rec && ((rec.score || 0) > 0 || rec.played === true);
      m.textContent = has
        ? '최고 ' + comma(rec.score || 0) + '점' + ((rec.score || 0) > 0 && rec.grade ? ' · ' + rec.grade + '등급' : '')
        : modeGoal[m.getAttribute('data-mode-meta')];
    });
    (el.modeTag || []).forEach(function (t) {
      var mode = t.getAttribute('data-mode-tag');
      var rec = modeRec[mode];
      var has = rec && ((rec.score || 0) > 0 || rec.played === true);
      var ready = mode === 'challenge' ? pCleared : (pCleared || pStage >= 2);
      t.textContent = has ? ((rec.score || 0) > 0 ? '기록 갱신' : '다시 도전')
        : ready ? (mode === 'challenge' ? '추천' : '지금 도전')
        : (mode === 'challenge' ? '완주 뒤 추천' : '①② 뒤 추천');
      t.classList.toggle('later', !has && !ready);
    });

    /* [C2+R5-A] 타이틀 로드맵 — 완료/지금/잠김을 글자로도 표시(색만으로 구분하지 않음)하고,
       완료·지금 구간은 눌러서 복습/이어하기, 잠긴 구간은 disabled로 이유를 말한다 */
    if (el.titleRoad) {
      var shortNames = ['소수·합성수', '2·3 분해', '5·7·11 확장', '거듭제곱', 'GCD·LCM'];
      el.titleRoad.innerHTML = D.STAGES.map(function (st, i) {
        var state = (pCleared || i < cur) ? 'done' : (i === cur ? 'now' : 'locked');
        var bossShort = st.boss.name.replace('최종 보스 · ', '').replace('보스 · ', '');
        var stateText = state === 'done' ? '완료 · 복습' : state === 'now' ? '지금 도전' : '잠김';
        var label = state === 'locked'
          ? st.badge + ' ' + st.name + ' — 잠김, ' + D.STAGES[i - 1].badge + '를 클리어하면 열려요'
          : st.badge + ' ' + st.name + (state === 'done' ? ' 복습하기' : (i === 0 ? ' 시작하기' : ' 이어하기')) + ' · 보스 ' + bossShort;
        return '<button type="button" class="road ' + (state === 'locked' ? '' : state) + '" data-road-stage="' + i + '"' +
          (state === 'locked' ? ' disabled' : '') + ' aria-label="' + lvName + ' ' + label + '">' +
          '<b>' + st.badge + '</b><span>' + (shortNames[i] || st.name) + '</span><em>' + bossShort + '</em>' +
          '<small class="road-state">' + stateText + '</small></button>';
      }).join('');
      el.titleRoad.setAttribute('aria-label', pCleared
        ? lvName + ' 스테이지 로드맵: 전 스테이지 클리어, 구간을 눌러 복습할 수 있어요'
        : lvName + ' 스테이지 로드맵: ' + (cur + 1) + '단계 ' + D.STAGES[cur].name + ' 도전 중, 완료 구간은 눌러서 복습할 수 있어요');
    }
  }

  /* ------------------------------------------------------------------ loop */
  var last = 0;
  var hudT = 0;
  var frameErr = 0, slowFrames = 0, fastFrames = 0, overlayDrawAt = 0;
  var frameErrRun = 0, frameBailed = false;   /* [R5-E] 연속 예외 복구 단계 */
  /* [R5-E] 연속 예외 복구 — 루프가 도는 것만으로는 부족하다. 같은 예외가
     매 프레임 반복되면(병합 잔재·손상된 상태) 화면이 얼어붙은 채 타이머만
     흐른다. 1단계: 연출 배열·깨진 수정을 걷어내고 보스 소프트락을 푼다.
     2단계: 그래도 계속되면 타이틀로 안전하게 빠져나와 다시 시작할 수 있게 한다. */
  function recoverFrameState() {
    if (!S) return;
    ['parts', 'shards', 'floats', 'rings', 'orbs', 'pops', 'slashes', 'trail'].forEach(function (k) {
      if (Array.isArray(S[k])) S[k].length = 0;
    });
    S.chainFx = null;
    if (Array.isArray(S.blocks)) {
      S.blocks = S.blocks.filter(function (b) {
        return b && typeof b === 'object' && isFinite(b.x + b.y + b.r) && b.state !== 'dead';
      });
    } else S.blocks = [];
    if (!Array.isArray(S.queue)) S.queue = [];
    if (S.phase === 'boss' && (!S.boss || !S.boss.cur || !S.boss.floors)) {
      S.boss = null;
      S.phase = 'fly';   /* 큐가 비어 있으면 updateSpawn이 보스를 다시 세운다 */
    }
    stroke = null;
  }
  function frameError(e) {
    try { if (ctx) { ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.globalAlpha = 1; ctx.shadowBlur = 0; } } catch (e2) {}
    try { if (TC) { TC.setTransform(TDPR, 0, 0, TDPR, 0, 0); TC.globalAlpha = 1; TC.shadowBlur = 0; } } catch (e3) {}
    if (frameErr < 3) { frameErr++; if (global.console) console.error('[unit1] frame error', e); }
    frameErrRun++;
    if (frameErrRun === 20) recoverFrameState();
    else if (frameErrRun >= 150 && !frameBailed) {
      frameBailed = true;
      frameErrRun = 0;
      try { show('title'); toast('일시적인 오류로 타이틀로 돌아왔어요', 2400); } catch (e4) {}
    }
  }
  function frame(t) {
    /* 다음 프레임을 먼저 예약 — 한 프레임에서 예외가 나도 게임이 영원히 멈추지 않게 [F-40] */
    requestAnimationFrame(frame);
    t = fin(t, last || 0);
    var rawDt = last ? clamp((t - last) / 1000, 0, 0.25) : 0.016;
    var dt = last ? clamp((t - last) / 1000, 0, 0.05) : 0.016;
    last = t;
    var work0 = (global.performance && performance.now) ? performance.now() : 0;
    var failed = false;
    if (screen === 'play' && S) {
      /* [R5-E] update와 draw를 따로 감싼다 — 예전에는 update 예외 한 번에
         그 프레임 그리기가 통째로 빠져, 반복 예외에서는 화면이 얼었다 */
      try {
        if (!bgRect.w && Art && Art.ready(W, H)) layoutBg();
        var gdt = dt * clamp(fin(S.timeScale, 1), 0, 8) * resumeFactor();   /* [R2-C] 재개 직후 슬로모 램프 */
        /* [D] 오답 카드·카운트다운 동안은 update 동결(그리기는 계속 — 카드 뒤 화면 유지) */
        if (!paused && !helpOpen && !wrongState) update(gdt, rawDt);
      } catch (e) { failed = true; frameError(e); }
      try {
        /* [D] 오버레이(일시정지·도움말·오답) 뒤에서는 장면이 멈춰 있으므로
           블러 배경 위 전체 캔버스를 매 프레임 다시 그리지 않는다(약 10fps) */
        if (paused || helpOpen || wrongState) {
          if (t - overlayDrawAt >= 100) { overlayDrawAt = t; drawPlay(t / 1000); }
        } else { overlayDrawAt = 0; drawPlay(t / 1000); }
        hudT += dt;
        if (hudT > 0.1) {
          hudT = 0;
          syncHUD(); syncPanels();
          if (S.lastPromptPhase !== S.phase) { S.lastPromptPhase = S.phase; setPrompt(); }
        }
      } catch (e) { failed = true; frameError(e); }
    } else if (screen === 'title') {
      try {
        if (!TW) resizeTitle();
        drawTitle(t / 1000);
      } catch (e) { failed = true; frameError(e); }
    }
    if (!failed) { frameErrRun = 0; frameBailed = false; }
    /* [R5-E] 적응형 품질은 프레임 간격이 아니라 실제 작업 시간으로 판단한다.
       간격 기준이면 30Hz 화면에서는 작업이 가벼워도 그림자가 영구히 꺼지고,
       120Hz에서는 무거워도 켜진 채 남았다. */
    if (work0) {
      var workMs = performance.now() - work0;
      if (workMs > 18) { slowFrames++; fastFrames = 0; }
      else if (workMs < 9) { fastFrames++; slowFrames = 0; }
      else { slowFrames = 0; fastFrames = 0; }
      if (slowFrames > 45 && shadowK > 0) { shadowK = 0; slowFrames = 0; }
      else if (fastFrames > 240 && shadowK < 1) { shadowK = 1; fastFrames = 0; }
    }
  }

  function setAppHeight() {
    var h = (global.visualViewport && global.visualViewport.height) || global.innerHeight;
    document.documentElement.style.setProperty('--app-h', h + 'px');
  }

  function init() {
    cacheDom();
    syncVersionBadge();
    refreshDiffUI();
    cv = el.cv;
    SFX.setEnabled(SFX.enabled());
    try { if (SFX.bgm) SFX.bgm('title'); } catch (e) {}
    syncSoundBtns();
    setAppHeight();
    bindInput();
    refreshTitleBest();
    resizeTitle();
    syncBlades();
    requestAnimationFrame(function (t) { last = t; requestAnimationFrame(frame); });
  }

  /* 개발·검증용 최소 핸들 (로컬·file: 환경 한정) */
  var isLocal = false;
  try { isLocal = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) || window.location.protocol === 'file:'; } catch (e) {}
  if (isLocal && /[?&]dev=1(?:&|$)/.test(window.location.search)) global.PickleUnit1 = {
    state: function () { return S; },
    data: D,
    start: function (mode, stage) {
      if (!mode || mode === 'campaign') startCampaign(stage || 0, true); else startMode(mode);
    },
    begin: function () { startFromIntro(); },
    blade: function (p) { selectPrime(p); },
    blocks: function () {
      return S ? S.blocks.map(function (b) {
        return { id: b.id, x: Math.round(b.x), y: Math.round(b.y), r: Math.round(b.r), n: b.n, kind: b.kind, prime: b.isPrime, one: b.isOne, need: b.need };
      }) : null;
    },
    sliceAt: function (x, y, p) {
      if (!S) return null;
      if (p) selectPrime(p);
      var b = blockAt(x, y);
      if (b) { hitAt(b, rnd(-0.7, 0.7)); return { n: b.n, kind: b.kind }; }
      if (S.boss && Math.hypot(x - S.boss.x, y - S.boss.y) < S.boss.r * 1.1) { bossSlice(S.prime, 0.4); return { boss: true }; }
      return null;
    },
    swipe: function (x1, y1, x2, y2) {
      if (!S) return;
      strokeBegin(x1, y1, -1);
      var steps = 8;
      for (var i = 1; i <= steps; i++) {
        var x = lerp(x1, x2, i / steps), y = lerp(y1, y2, i / steps);
        strokeMove(x, y);
        pushTrail(x, y);
      }
      var cuts = stroke ? stroke.cuts : 0;
      if (!stroke) return cuts;   /* 오답 카드가 열려 스와이프가 끊긴 경우 */
      stroke.moved = 40; stroke.maxDisp = 40;
      stroke.lx = x2; stroke.ly = y2;
      strokeEnd();
      return cuts;
    },
    spawn: function (n) { if (S) return spawnBlock(n === undefined ? 12 : n); },
    boss: function () { if (S && S.phase === 'fly') { S.queue = []; S.blocks.forEach(function (b) { b.state = 'dead'; }); S.blocks = []; startBoss(); } },
    bossInfo: function () {
      if (!S || !S.boss) return null;
      var b = S.boss;
      return { idx: b.idx, state: b.state, remain: b.remaining, need: b.need, t: Math.round(b.t * 10) / 10, x: Math.round(b.x), y: Math.round(b.y), r: Math.round(b.r) };
    },
    clearStage: function () { if (S && !S.done) stageClear(); },
    timeScale: function (v) { if (S) S.timeScale = v; },
    finish: function () { if (S && !S.done) endRun(S.mode); },
    hud: function () { return { score: S && S.score, combo: S && S.combo, hearts: S && S.hearts, phase: S && S.phase, bladeTier: S && S.bladeTier, bladeCharge: S && S.bladeCharge, bladeMax: S && S.bladeMax }; },
    wrong: function () { return wrongState; }
  };

  function startFromQuery() {
    var m = '', stage = 0, lvq = 0;
    try {
      var q = new URLSearchParams(window.location.search);
      m = (q.get('mode') || '').toLowerCase();
      stage = parseInt(q.get('stage') || '0', 10) || 0;
      lvq = parseInt(q.get('level') || '0', 10) || 0;
    } catch (e) { m = ''; }
    if (lvq === 1 || lvq === 2) setLevel(lvq, true);
    if (m === 'ta' || m === 'timeattack') startMode('timeattack');
    else if (m === 'endless') startMode('endless');
    else if (m === 'challenge') startMode('challenge');
    else if ((m === 'stage' || m === 'campaign') && stage > 0) startCampaign(clamp(stage - 1, 0, 4), true);
    else if (!m && stage > 0) startCampaign(clamp(stage - 1, 0, 4), true);
  }
  function bootAll() { init(); startFromQuery(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAll);
  else bootAll();
})(window);
