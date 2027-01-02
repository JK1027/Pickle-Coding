/* ==========================================================================
   arcade/unit3-expr/js/engine.js — 「수식 레시피 · 컨베이어 공방」 엔진
   중1 수학 3단원 · 문자와 식
   · pick  : 벨트 속도전 — 후보가 한 번만 지나간다. 정답만 담고, 오답은 보내고,
             오답을 담으면 최대 −40점(0점 바닥), 정답이 벨트를 떠나면 그 주문은 실패로 누적된다
   · merge : 조리대의 항을 끌어다 붙여 동류항을 합친다 (순서 자유 · 계수 직접 합산)
   · scale : 연산 칩을 끌어 양쪽 접시에 얹는다 (탭도 가능)
   ========================================================================== */
(function () {
  'use strict';

  var D = window.ARC3, A = window.Art3, SFX = window.SFX3;
  /* 영역 E(안정성): 공유 스크립트(save.js·audio.js)가 하나라도 못 실리면
     예전엔 여기서 던져 게임 전체가 죽었다. 소리는 무음 스텁으로, 저장은
     localStorage 직접 구현으로 떨어져 플레이 자체는 계속되게 한다. */
  if (!SFX || !SFX.play) {
    SFX = { play: function () {}, bgm: function () {}, unlock: function () {},
      enabled: function () { return false; }, toggle: function () { return false; } };
  }
  var SaveApi = window.ArcadeSave;
  if (!SaveApi || !SaveApi.key || !SaveApi.read || !SaveApi.write) {
    SaveApi = {
      /* 공유 save.js와 같은 키 규칙 — 다르면 save.js 로드 실패 때 쓴 기록이
         다음 접속에서 통째로 사라진 것처럼 보인다 */
      key: function (u, g) { return 'arcade.' + u + '.' + g + '.save'; },
      read: function (k, fb) {
        try { var rawS = localStorage.getItem(k); return rawS ? JSON.parse(rawS) : fb; }
        catch (e) { return fb; }
      },
      write: function (k, v) { localStorage.setItem(k, JSON.stringify(v)); },
      reset: function (k) { try { localStorage.removeItem(k); } catch (e) {} },
      nowIso: function () { return new Date().toISOString(); }
    };
  }
  var KEY = SaveApi.key(D.unit, D.gameId);
  /* 예전 폴백이 .save 없이 쓴 고아 저장 — 본 키가 비어 있을 때만 이어받는다 */
  var LEGACY_KEY = 'arcade.' + D.unit + '.' + D.gameId;
  /* 세이브 v2 — 1단계(쉬움)·2단계(도전)의 진행(stageLv)·완주(clearedLv)·
     수업 최고(bestLv)를 단계별로 나눠 저장한다. 1단계에서 깬 스테이지가
     2단계 '이어하기'로 넘어오거나 1단계 기록이 2단계 기록을 가리지 않게.
     타임어택·무한 기록과 오개념 누적은 두 단계가 함께 쓴다.
     v1(평면 stage·cleared·best)은 골라 둔 단계 자리로 옮겨 온다.
     허브(arcade/g1)가 읽는 평면 stage·cleared·best는 두 단계를 합친 요약이다. */
  var VER = 2;

  /* ------------------------------------------------------------------ DOM */
  function $(id) { return document.getElementById(id); }
  var el = {};
  ['cv-title', 'btn-start', 'btn-continue', 'btn-timeattack', 'btn-endless', 'title-best', 'btn-reset',
    'diff-pick', 'diff-note', 'hud-lv', 'fact-time',
    'btn-sound', 'btn-how', 'btn-intro-back', 'intro-step', 'stage', 'intro-dots', 'intro-badge', 'intro-name',
    'intro-concept', 'intro-goal', 'intro-text', 'intro-tip', 'intro-plan', 'intro-next', 'intro-rounds', 'btn-intro-go', 'cv', 'wrap', 'cabinet',
    'prompt', 'coach', 'coach-step', 'coach-text', 'coach-skip', 'timerbar', 'timerfill', 'hud-badge', 'hud-name', 'hud-dots', 'hud-prog', 'hud-time', 'hud-time-wrap', 'hud-time-lab', 'hud-hearts', 'hud-hearts-wrap',
    'hud-score', 'hud-fever', 'hud-combo', 'feed', 'order', 'o-tag', 'o-ask2', 'o-ex', 'o-aim',
    'shop-box', 'shop-lv', 'shop-coins', 'shop-prog', 'shop-prog-fill', 'shop-next', 'shop-ladder', 'shop-gain', 'cust-queue',
    'side-guide-stage', 'side-guide', 'side-progress', 'side-run', 'side-facil',
    'clear-badge', 'clear-title', 'clear-conc', 'clear-rows', 'clear-miss', 'clear-next', 'btn-clear-next', 'btn-clear-report',
    'btn-clear-home', 'combo-pop', 'toast', 'help', 'btn-help-close', 'btn-home', 'help-formula', 'help-diff',
    'pause', 'pause-meta', 'btn-pause-resume', 'btn-pause-help', 'btn-pause-restart', 'btn-pause-quit', 'btn-pause-sound',
    'wrong-pause', 'wrong-card', 'wrong-title', 'wrong-repeat', 'wrong-q', 'wrong-row-bad', 'wrong-row-good',
    'wrong-chosen-lab', 'wrong-chosen', 'wrong-chosen-sub', 'wrong-correct', 'wrong-correct-sub', 'wrong-diff-hint',
    'wrong-code', 'wrong-note', 'wrong-extra', 'wrong-rule', 'wrong-next', 'wrong-meta', 'wrong-ok', 'wrong-ok-label',
    'wrong-count', 'wrong-count-n', 'wrong-count-lab',
    'report-summary', 'report-mount', 'report-cert', 'report-best', 'record-ribbon', 'btn-report-again', 'btn-report-stage',
    'title-journey', 'title-next', 'mode-ta-best', 'mode-endless-best', 'intro-trap', 'clear-stars', 'clear-goal', 'report-head', 'report-next-text', 'btn-report-focus', 'btn-report-home'].forEach(function (k) { el[k.replace(/-/g, '_')] = $(k); });

  var ctx = el.cv.getContext('2d');
  var tctx = el.cv_title ? el.cv_title.getContext('2d') : null;
  var appEl = document.querySelector('.app'); /* 모달 inert 대상 — #help·#pause·#wrong-pause는 .app 밖 */

  /* ---------------------------------------------------------------- 저장 */
  function freshSave() {
    return { version: VER, level: 1, levelPicked: false,
      stageLv: { '1': 0, '2': 0 }, clearedLv: { '1': false, '2': false }, bestLv: { '1': {}, '2': {} },
      stage: 0, cleared: false, best: {},
      timeattack: {}, endless: {}, misses: {}, shopBest: { coins: 0, level: 1 }, onboard: { pick: 0, merge: 0, scale: 0 },
      /* R9: 단계별 누적 플레이 시간(ms) — 이어하기로 돌아와도 앞서 깬 스테이지의 걸린 시간까지 합친다 */
      elapsedLv: { '1': 0, '2': 0 }, updatedAt: '' };
  }
  var save = freshSave();
  /* R9: 저장값은 자기 키(hasOwnProperty)만 읽는다 — '__proto__'·'constructor'·'hasOwnProperty'
     같은 열쇠가 섞여도 진행·기록으로 새지 않게 */
  function own(o, k) { return !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k); }
  /* 키 순서와 무관한 비교용 문자열 — 정제 결과가 저장된 원본과 같은지(즉시 재저장 필요 여부) 판단 */
  function stableStr(v) {
    if (v === undefined) return 'null';
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(stableStr).join(',') + ']';
    return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + stableStr(v[k]); }).join(',') + '}';
  }
  /* R9: 손상 저장값 상한 — '9e99'·1e15 같은 점수·서빙 수·시간이 그대로 화면에 찍히던 것.
     정상 플레이(최고 ~수천 점·타임어택 ~20서빙)는 닿지 않는 선에서 자른다 */
  var SCORE_CAP = 9999999, SERVED_CAP = 9999, WAVE_CAP = 999, TIME_CAP = 21600; /* TIME_CAP = 6시간(초) */
  var ELAPSED_CAP = 21600000; /* 6시간(ms) */
  /* 숫자로 읽히는 값(숫자·숫자 문자열)만 수로 본다 — true/배열/객체/빈 문자열은 버린다 */
  function numOf(v) {
    if (typeof v === 'number') return isFinite(v) ? v : NaN;
    if (typeof v === 'string' && v.replace(/\s+/g, '') !== '') { var n = Number(v); return isFinite(n) ? n : NaN; }
    return NaN;
  }
  function capInt(v, cap) {
    var n = numOf(v);
    if (n !== n || n <= 0) return 0;
    return Math.min(cap, Math.floor(n));
  }
  /* 저장값이 깨져 있어도 NaN·문자열이 점수/리포트로 흘러가지 않게 정제한다 */
  function plainObj(v) { return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; }
  function cleanSlot(v) {
    v = plainObj(v);
    var o = {}, sc = numOf(v.score), ac = numOf(v.accuracy);
    /* 상한이 없으면 손상된 거대 점수·등급 문자열이 표시와 재저장을 계속 부풀린다 */
    if (sc === sc) o.score = Math.min(SCORE_CAP, Math.max(0, sc));
    /* 점수 없는 등급은 버린다(writeBest도 0점에는 등급을 남기지 않는다) */
    if (o.score > 0 && (v.grade === 'S' || v.grade === 'A' || v.grade === 'B' || v.grade === 'C')) o.grade = v.grade;
    if (ac === ac) o.accuracy = Math.max(0, Math.min(1, ac));
    /* 영역 C(r5): 모드마다 자랑할 기록이 다르다 — 타임어택은 서빙 수,
       무한은 도달 웨이브·생존 초를 점수와 따로 남긴다(각 차원의 개인 최고) */
    var sv = capInt(v.served, SERVED_CAP), wv = capInt(v.wave, WAVE_CAP), sr = capInt(v.survive, TIME_CAP);
    if (sv > 0) o.served = sv;
    if (wv > 0) o.wave = wv;
    if (sr > 0) o.survive = sr;
    return o;
  }
  function cleanMisses(v) {
    v = plainObj(v);
    var o = {};
    /* 아는 오개념 코드만 남긴다 — 손상된 저장의 임의 키(거대 문자열·__proto__ 등)가
       타이틀 목표 문구와 재저장 용량을 오염시키지 않게. 스캔도 512개에서 끊는다. */
    var ks = Object.keys(v);
    for (var i = 0; i < ks.length && i < 512; i++) {
      var k = ks[i];
      if (!D.codes || !Object.prototype.hasOwnProperty.call(D.codes, k) || !own(v, k)) continue;
      var n = capInt(v[k], 9999);
      if (n > 0) o[k] = n;
    }
    return o;
  }
  function loadSave() {
    var raw = null, rawStr = '';
    try { rawStr = localStorage.getItem(KEY) || ''; } catch (e0) { rawStr = ''; }
    try { raw = SaveApi.read(KEY, null); } catch (e) { raw = null; } /* 저장소가 깨져도 부트는 계속 */
    if (!raw || typeof raw !== 'object' || !Object.keys(raw).length) {
      try {
        var legacy = SaveApi.read(LEGACY_KEY, null);
        if (legacy && typeof legacy === 'object' && Object.keys(legacy).length) raw = legacy;
      } catch (e) {}
    }
    save = freshSave();
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      /* 난이도 — 예전 세이브에는 level 키가 없다. 없는 기기는 기본값 1단계(쉬움)로 연다. */
      save.levelPicked = own(raw, 'levelPicked') && raw.levelPicked === true; /* 손상된 문자열·숫자 truthy는 인정하지 않는다 */
      save.level = (save.levelPicked && own(raw, 'level') && raw.level === 2) ? 2 : 1;
      var slMax = STG().length - 1;
      if (own(raw, 'stageLv') && raw.stageLv && typeof raw.stageLv === 'object' && !Array.isArray(raw.stageLv)) {
        /* v2 — 단계별 진행·기록 */
        ['1', '2'].forEach(function (k) {
          save.stageLv[k] = Math.min(slMax, capInt(own(raw.stageLv, k) ? raw.stageLv[k] : 0, slMax));
          save.clearedLv[k] = !!(own(raw, 'clearedLv') && raw.clearedLv && typeof raw.clearedLv === 'object' && own(raw.clearedLv, k) && raw.clearedLv[k] === true);
          save.bestLv[k] = cleanSlot(own(raw, 'bestLv') && raw.bestLv && typeof raw.bestLv === 'object' ? raw.bestLv[k] : null);
        });
      } else {
        /* v1 이전 — 평면 stage·cleared·best를 골라 둔 단계 자리로 옮긴다 */
        var k0 = (save.levelPicked && save.level === 2) ? '2' : '1';
        save.stageLv[k0] = Math.min(slMax, capInt(own(raw, 'stage') ? raw.stage : 0, slMax));
        save.clearedLv[k0] = own(raw, 'cleared') && raw.cleared === true;
        save.bestLv[k0] = cleanSlot(own(raw, 'best') ? raw.best : null);
      }
      save.timeattack = cleanSlot(own(raw, 'timeattack') ? raw.timeattack : null);
      save.endless = cleanSlot(own(raw, 'endless') ? raw.endless : null);
      save.misses = cleanMisses(own(raw, 'misses') ? raw.misses : null);
      /* R9: 단계별 누적 걸린 시간 — 0..6시간 정수만 */
      var elRaw = own(raw, 'elapsedLv') && raw.elapsedLv && typeof raw.elapsedLv === 'object' && !Array.isArray(raw.elapsedLv) ? raw.elapsedLv : null;
      ['1', '2'].forEach(function (k) { save.elapsedLv[k] = elRaw ? capInt(own(elRaw, k) ? elRaw[k] : 0, ELAPSED_CAP) : 0; });
      /* 첫 플레이 코치 완료 여부(주문 종류별). onboard가 없는 옛 저장은
         캠페인 진행으로 추정한다 — ①을 깼으면 pick, ③을 깼으면 merge,
         ④를 깼으면 scale를 이미 플레이한 것이다. 아직 닿지 않은 종류는
         처음 만날 때 코치가 붙는다. */
      var rawStage = capInt(own(raw, 'stage') ? raw.stage : 0, 99);
      save.onboard = (own(raw, 'onboard') && raw.onboard && typeof raw.onboard === 'object' && !Array.isArray(raw.onboard))
        ? { pick: raw.onboard.pick ? 1 : 0, merge: raw.onboard.merge ? 1 : 0, scale: raw.onboard.scale ? 1 : 0 }
        : { pick: (raw.cleared === true || rawStage >= 1) ? 1 : 0,
            merge: (raw.cleared === true || rawStage >= 3) ? 1 : 0,
            scale: (raw.cleared === true || rawStage >= 4) ? 1 : 0 };
      var sbRaw = own(raw, 'shopBest') && raw.shopBest && typeof raw.shopBest === 'object' && !Array.isArray(raw.shopBest) ? raw.shopBest : null;
      save.shopBest = sbRaw
        ? { coins: capInt(sbRaw.coins, 999999), level: clamp(capInt(sbRaw.level, 5) || 1, 1, 5) }
        : { coins: 0, level: 1 };
      /* 마지막 저장 시각은 ISO 형식만 — 날짜 뒤에 다른 글자가 붙은 손상 문자열은 버린다 */
      save.updatedAt = (own(raw, 'updatedAt') && typeof raw.updatedAt === 'string' && raw.updatedAt.length <= 40 &&
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/.test(raw.updatedAt)) ? raw.updatedAt : '';
      syncSaveSummary();
    }
    syncSaveSummary(); /* 저장값이 비어 있어도 요약은 항상 맞춰 둔다 */
    /* 1단계는 기본값 — 사용자가 직접 2단계를 고른 기기만 2단계로 연다 */
    level = (save.levelPicked && save.level === 2) ? 2 : 1;
    /* R9: 정제 결과가 저장된 원본과 다르면(상한 넘은 점수·프로토타입 열쇠·낡은 v1 형식·깨진 JSON)
       바로 다시 써 둔다 — 화면만 정리되고 저장·허브 요약에는 손상값이 남던 것.
       정상 저장은 키 순서와 무관하게 같으므로 다시 쓰지 않는다(updatedAt 유지) */
    if (rawStr && (raw === null || typeof raw !== 'object' || stableStr(raw) !== stableStr(save))) writeSave();
  }
  function writeSave() {
    save.version = VER;
    try {
      syncSaveSummary(); /* 최상위 stage·cleared·best는 항상 두 단계 통합 요약값으로(허브 호환) */
      save.updatedAt = SaveApi.nowIso();
      SaveApi.write(KEY, save);
    } catch (e) { /* 저장 실패(용량·프라이빗 모드)가 서빙·클리어 전환을 막지 않게 */ }
  }

  /* ------------------------------------------------------- 난이도 1단계 / 2단계
     기본은 1단계(쉬움)이고, 타이틀 칩으로 2단계(도전)를 직접 고른 기기만 2단계로 연다.
     · 1단계 : data.js의 EASY_ROUNDS(한 개념만 묻는 쉬운 주문) + 벨트 0.78배 + 붙이기·저울 제한 시간 1.4배
     · 2단계 : 기존 문항·속도·제한 시간 그대로
     점수 배율·등급 문턱은 난이도와 무관하게 같다 — 같은 기준으로 기록을 견주기 위해서.
     고른 단계는 세이브에 남기고(level·levelPicked), 아래 STG()가 그 단계의 주문록을 준다. */
  var level = 1;
  function STG() { return (D.stagesFor ? D.stagesFor(level) : D.stages); }
  function easyK() { return level === 1 ? 1 : 0; }
  /* 지금 고른 단계의 진행·기록 — 1단계와 2단계는 따로 쌓인다 */
  function lvKey() { return level === 2 ? '2' : '1'; }
  function progStage() { return clamp(Math.floor(fin(save.stageLv[lvKey()], 0)), 0, STG().length - 1); }
  function progCleared() { return !!save.clearedLv[lvKey()]; }
  function curBest() { return save.bestLv[lvKey()] || {}; }
  function syncSaveSummary() {
    save.stage = Math.max(save.stageLv['1'] || 0, save.stageLv['2'] || 0);
    save.cleared = !!(save.clearedLv['1'] || save.clearedLv['2']);
    var b1 = save.bestLv['1'] || {}, b2 = save.bestLv['2'] || {};
    save.best = ((b2.score || 0) > (b1.score || 0)) ? b2 : b1;
  }
  function levelInfo() {
    return D.levelInfo ? D.levelInfo(level)
      : { id: level, name: level === 1 ? '1단계' : '2단계', tag: level === 1 ? '쉬움' : '도전', note: '' };
  }
  function diffNoteText() {
    return level === 1
      ? '벨트 천천히 · 한 개념만 묻는 쉬운 주문 · 붙이기/저울 제한 시간 +40%'
      : '원래 속도 · 기존 문항과 제한 시간 그대로';
  }

  /* ------------------------------------------------------------------ util */
  /* NaN은 비교가 전부 거짓이라 그대로 흘러가던 것을 하한으로 막는다(Infinity는 기존대로 상한) */
  function clamp(v, a, b) { return v !== v ? a : (v < a ? a : (v > b ? b : v)); }
  function fin(v, fb) { return isFinite(v) ? v : fb; }
  /* 루프·예약 콜백 예외를 기록만 하고 삼킨다 — 같은 메시지는 한 번만(QA __errs 폭주 방지) */
  var lastErrMsg = '';
  function reportErr(e) {
    var msg = String((e && e.message) || e);
    if (msg === lastErrMsg) return;
    lastErrMsg = msg;
    
    try { if (window.console && console.error) console.error(e); } catch (e3) {}
  }
  /* 파티클 상한을 '쌓인 뒤 update에서 자르기'가 아니라 넣는 순간에 건다 —
     한 이벤트에서 burst가 겹쳐도 상한을 넘는 프레임이 없고, 오래된 것부터
     버리되 코인 비행(homing)은 도착 연출이라 마지막까지 지킨다. */
  var PART_CAP = 420;
  function pushPart(pt) {
    if (!S || !S.parts) return;
    if (S.parts.length >= PART_CAP) {
      var drop = 0;
      for (var i = 0; i < S.parts.length; i++) if (!S.parts[i].homing) { drop = i; break; }
      S.parts.splice(drop, 1);
    }
    S.parts.push(pt);
  }
  /* 입력 핸들러 예외 복구 — 판정 도중 던져도 드래그 상태가 굳어 라운드가
     막히지 않게, 잡고 있던 칩·항을 제자리로 돌리고 드래그를 푼다. */
  function safeInput(fn) {
    return function (e) {
      try { fn(e); } catch (err) {
        reportErr(err);
        try {
          if (R && R.drag && R.drag.t) {
            var t = R.drag.t;
            if (R.d.k === 'merge') { t.state = 'bench'; t.x = t.hx; t.y = t.hy; }
            else if (R.d.k === 'scale') { t.state = 'belt'; }
          }
          if (R) { R.drag = null; R.sel = null; }
        } catch (e2) {}
      }
    };
  }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  /* 조사 맞춤 — 수·문자·수식 라벨 끝소리에 따라 은/는·을/를·과/와·이/가를 고른다.
     예전에는 '은(는)'을 그대로 찍어 학생이 읽기 어려웠다(예: '내 칩 +2은(는)').
     받침을 알 수 없는 기호로 끝나면 기존처럼 '은(는)' 꼴로 둔다. */
  function josaBatchim(word) {
    var s = String(word === null || word === undefined ? '' : word).trim();
    /* 괄호·따옴표로 끝나면 안쪽 마지막 글자로 판정한다: '(x+2)' → 2, "'3 × a'" → a */
    while (s.length && /[)）\]」』”’"']/.test(s.charAt(s.length - 1))) s = s.slice(0, -1);
    if (!s.length) return null;
    var ch = s.charAt(s.length - 1), code = ch.charCodeAt(0);
    if (code >= 0xAC00 && code <= 0xD7A3) return ((code - 0xAC00) % 28) !== 0;
    /* 숫자 읽기: 0 영·1 일·3 삼·6 육·7 칠·8 팔은 받침 있음, 2 이·4 사·5 오·9 구는 없음 */
    if (ch >= '0' && ch <= '9') return '013678'.indexOf(ch) >= 0;
    /* 영문자 이름: 엘(l)·엠(m)·엔(n)·알(r)만 받침 있음 */
    var lat = ch.toLowerCase();
    if (lat >= 'a' && lat <= 'z') return 'lmnr'.indexOf(lat) >= 0;
    if (ch === '²' || ch === '³') return true; /* 제곱·세제곱 */
    return null;
  }
  function josa(word, kind) {
    var b = josaBatchim(word);
    var yes = kind === 'eul' ? '을' : (kind === 'gwa' ? '과' : (kind === 'i' ? '이' : '은'));
    var no = kind === 'eul' ? '를' : (kind === 'gwa' ? '와' : (kind === 'i' ? '가' : '는'));
    if (b === null) return yes + '(' + no + ')';
    return b ? yes : no;
  }
  /* '로/으로' — 받침이 없거나 ㄹ 받침이면 '로', 그 밖의 받침이면 '으로'
     (등식의 성질→로, 식의 값→으로). */
  function josaRo(word) {
    var s = String(word === null || word === undefined ? '' : word).trim();
    while (s.length && /[)）\]」』”’"']/.test(s.charAt(s.length - 1))) s = s.slice(0, -1);
    if (!s.length) return '로(으로)';
    var code = s.charCodeAt(s.length - 1);
    if (code >= 0xAC00 && code <= 0xD7A3) {
      var jong = (code - 0xAC00) % 28;
      return (jong === 0 || jong === 8) ? '로' : '으로';
    }
    var b = josaBatchim(s);
    if (b === null) return '로(으로)';
    return b ? '으로' : '로';
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) {
    var b = a.slice();
    for (var i = b.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = b[i]; b[i] = b[j]; b[j] = t; }
    return b;
  }
  function codeInfo(c) { return D.codes[c] || { label: c || '오답', note: '' }; }

  /* =====================================================================
     영역 D (r5) — 첫 플레이 온보딩 재구축
     예전에는 조작·목표·실패 규칙이 인트로 글과 도움말 모달에만 있어,
     처음 하는 학생은 벨트가 움직이는 중에 규칙을 몸으로 부딪혀 배웠다.
     이제 주문 종류(pick·merge·scale)를 처음 만나는 동안만, 캔버스
     아래 흐름 안의 코치 띠가 한 번에 한 가지만 말한다.
       · 가리지 않는다 — 오버레이가 아니라 controls 안의 고정 높이 띠라
         칩·항·접시(판단 대상) 위에 겹치지 않고, 단계 문구가 바뀌어도
         높이가 같아 캔버스가 리사이즈되지 않는다. 졸업·건너뛰기도
         그 라운드 안에서는 띠 자리를 유지하고 다음 주문에서 접힌다.
       · 읽기가 아니라 행동으로 넘어간다 — 담기/흘려보내기/붙이기/
         얹기/실패 같은 실제 플레이 사건이 다음 단계를 연다. 아무것도
         못 해도 주문이 바뀌면 한 단계씩 진행해 최대 3주문 안에 끝난다.
       · 종류마다 한 번만 — 완료는 save.onboard에 남아 다시 뜨지 않고,
         merge(③)·scale(④)처럼 뒤에 처음 나오는 조작은 그때 가르친다.
       · 코치가 떠 있는 동안 중복되는 prompt(pick 벌점·merge 조작)는
         접어 읽을 것을 하나로 줄인다(scale의 남은 단계 표시는 유지).
     ===================================================================== */
  var COACH_STEPS = {
    pick: [
      { tag: '목표·조작', text: '정답 칩만 탭해 담아요. 오답 칩은 그냥 흘려보내요.' },
      { tag: '실패 규칙', text: '칩은 한 번만 지나가요. 정답이 왼쪽 출구를 나가면 주문 실패·하트 −1이에요.' },
      { tag: '벌점·복구', text: '오답을 담으면 최대 −40점·하트 −1이고, 멈춰서 이유를 보여줘요. 칩 위 숫자 배지는 숫자 키와 같아요.' }
    ],
    merge: [
      { tag: '목표·조작', text: '같은 문자끼리 항을 끌어다 붙여요. 두 항을 차례로 탭하거나 숫자 키 두 번도 돼요.' },
      { tag: '안전한 시도', text: '붙이는 순서는 자유예요. 빈 곳에 놓으면 벌점 없이 제자리로 돌아와요.' },
      { tag: '실패 규칙', text: '종류가 다른 항을 붙이면 최대 −20점·하트 −1이에요. 제한 시간이 끝나도 주문 실패예요.' }
    ],
    scale: [
      { tag: '목표·조작', text: '연산 칩을 한쪽 접시에 끌어 얹거나 탭해요. 양쪽 접시에 똑같이 적용돼요.' },
      { tag: '목표', text: 'x만 남기는 게 목표예요. 칩은 벨트를 돌아오니 놓쳐도 다시 와요.' },
      { tag: '실패 규칙', text: '틀린 칩은 최대 −20점·하트 −1이고 잠깐 식어요. 접시 밖에 놓으면 벌점이 없어요.' }
    ]
  };
  var COACH_DONE = {
    pick: '벨트 고르기 완료! 틀리면 멈춰서 이유를 보여줘요 · ❙❙에서 도움말을 열 수 있어요.',
    merge: '항 붙이기 완료! 이제 같은 항끼리 척척 합쳐 봐요.',
    scale: '저울 연산 완료! 양변에 똑같이, x만 남기면 돼요.'
  };
  var COACH_MIN_SHOW = 2.0; /* 단계를 읽을 최소 노출(초) — 행동이 빨라도 문구가 번쩍이며 사라지지 않게 */
  var coach = {
    step: { pick: 0, merge: 0, scale: 0 }, /* 종류별 현재 단계(모드 오가도 이어짐) */
    kind: null,      /* 지금 라운드에서 코치가 붙은 종류 */
    round: null,     /* 띠 자리를 예약한 라운드 객체 */
    t: 0,            /* 현재 단계 노출 시간(일시정지 중에는 멈춤) */
    pending: false,  /* 행동은 했지만 최소 노출 전이라 전이를 미룬 상태 */
    advanced: false, /* 이번 라운드에 행동으로 전이했는가 */
    doneRound: false /* 이번 라운드에 졸업/건너뛰어 완료 문구를 띄운 상태 */
  };
  function coachPending(kind) {
    return !!(COACH_STEPS[kind] && save.onboard && !save.onboard[kind]);
  }
  function coachRender() {
    if (!el.coach) return;
    if (!coach.kind || coach.round !== R) { el.coach.hidden = true; return; }
    el.coach.hidden = false;
    if (coach.doneRound) {
      if (el.coach_step) el.coach_step.textContent = '완료';
      if (el.coach_text) { el.coach_text._html = ''; el.coach_text.textContent = COACH_DONE[coach.kind] || ''; }
      if (el.coach_skip) el.coach_skip.hidden = true;
      return;
    }
    var steps = COACH_STEPS[coach.kind];
    var i = clamp(coach.step[coach.kind] || 0, 0, steps.length - 1);
    if (el.coach_step) el.coach_step.textContent = (i + 1) + '/' + steps.length;
    if (el.coach_text) {
      var html = '<b>' + esc(steps[i].tag) + '</b> ' + esc(steps[i].text);
      if (el.coach_text._html !== html) {
        el.coach_text._html = html;
        el.coach_text.innerHTML = html;
        /* 단계가 바뀐 순간만 살짝 강조 — 계속 깜빡이면 판단에서 눈을 뺏는다 */
        el.coach.classList.remove('coach-pop'); void el.coach.offsetWidth;
        el.coach.classList.add('coach-pop');
      }
    }
    if (el.coach_skip) el.coach_skip.hidden = false;
  }
  function coachGraduate(kind, skipped) {
    if (!save.onboard) save.onboard = { pick: 0, merge: 0, scale: 0 };
    save.onboard[kind] = 1;
    writeSave();
    coach.doneRound = true;
    coach.pending = false;
    coachRender(); /* 완료 문구는 띠가 그대로 보여 준다 — 토스트까지 겹치지 않는다 */
  }
  function coachAdvance() {
    var kind = coach.kind;
    if (!kind || coach.doneRound) return;
    coach.advanced = true;
    coach.pending = false;
    coach.t = 0;
    coach.step[kind] = (coach.step[kind] || 0) + 1;
    if (coach.step[kind] >= COACH_STEPS[kind].length) coachGraduate(kind, false);
    else coachRender();
  }
  /* 플레이 사건 — 현재 라운드 종류의 코치가 붙어 있을 때만 단계를 연다.
     사건 이름은 종류를 가리지 않는다(담기·흘려보내기·붙이기·얹기·실패
     모두 '그 종류를 실제로 해 봤다'는 신호다). */
  function coachEvent() {
    if (!coach.kind || coach.doneRound || !R || R.d.k !== coach.kind) return;
    /* 잡기→얹기, 담기→서빙처럼 한 행동이 만든 연속 사건은 한 단계만 연다 */
    if (coach.t < 0.9) return;
    if (coach.t >= COACH_MIN_SHOW) coachAdvance();
    else coach.pending = true; /* 읽을 시간을 채우면 coachUpdate가 넘긴다 */
  }
  function coachUpdate(dt) {
    if (!coach.kind || coach.doneRound || coach.round !== R) return;
    coach.t += dt;
    if (coach.pending && coach.t >= COACH_MIN_SHOW) coachAdvance();
  }
  /* 라운드 시작 — 띠 표시/접힘과 prompt 중복 접기는 여기서만 바꿔,
     layout()이 같은 프레임에 캔버스 크기를 확정하게 한다(라운드 중
     리사이즈 없음). 지난 라운드에 행동 전이가 없었으면(아무것도 못
     했거나 전이가 미뤄졌으면) 여기서 한 단계 진행시켜 코치가
     최대 3주문 안에 끝나게 한다. */
  function coachRoundStart() {
    var prevKind = coach.kind, prevRound = coach.round;
    var prevAdvanced = coach.advanced, prevPending = coach.pending, prevDone = coach.doneRound;
    var prevShown = coach.t;
    coach.kind = null; coach.round = null; coach.doneRound = false;
    coach.advanced = false; coach.pending = false; coach.t = 0;
    if (prevKind && prevRound && prevRound !== R && prevRound.done && !prevDone && coachPending(prevKind)
        && (!prevAdvanced || prevPending || prevShown >= COACH_MIN_SHOW)) {
      coach.step[prevKind] = (coach.step[prevKind] || 0) + 1;
      if (coach.step[prevKind] >= COACH_STEPS[prevKind].length) {
        if (!save.onboard) save.onboard = { pick: 0, merge: 0, scale: 0 };
        save.onboard[prevKind] = 1;
        writeSave();
        toast(COACH_DONE[prevKind] || '조작을 익혔어요!');
      }
    }
    if (R && coachPending(R.d.k)) {
      coach.kind = R.d.k;
      coach.round = R;
    }
    if (document.body) {
      document.body.classList.toggle('coach-hide-prompt',
        !!(coach.kind && coach.kind !== 'scale'));
    }
    coachRender();
  }
  function coachSkip() {
    if (!coach.kind || coach.doneRound) return;
    coachGraduate(coach.kind, true);
    focusStage(); /* 건너뛰기 버튼에 포커스가 남아 Enter가 다시 누르지 않게 */
  }

  /* =====================================================================
     영역 B — 손님 주문 큐 · 인내심 게이지 · 돈/업그레이드 성장
     · 손님 4명이 줄을 서고, 앞 손님의 주문이 지금 푸는 라운드다.
     · 인내심 시계(R.pT)는 캠페인 제한시간과 공유하지만 분모는 분리한다.
       제한시간(S.roundLimit: merge 24+7×쌍·scale 30+8×단계)은 탈락 판정용으로
       넉넉히 두고, 게이지·팁·빠른 서빙 분모(patienceLimit)는 실제로 손쓸
       수 있는 시간에 맞춘다. 예전엔 pick 분모가 26/34초라 정답이 벨트를
       다 건너 퇴장 직전에 담아도 인내심이 64~77% 남아 팁 13~15·보너스
       +20~30이 사실상 확정이었다(팁 인플레이션). 게이지가 먼저 비면
       팁만 0이 되고, 제한시간 안이면 서빙 자체는 계속 가능하다.
     · 서빙하면 주문값 + 팁(남은 인내심 비례)을 받고, 누적 코인이 기준을
       넘으면 공방이 Lv.2~5로 자동 업그레이드된다(코인 차감 없음).
     · 영역 A(인내심 공정성): 인내심 시계(R.pT)는 실제 경과(R.t)와 분리해,
       정답 칩이 아직 벨트 뒤에 있거나 화면 밖에 있어 손쓸 수 없는 구간과
       오답 카드 재개 직후 유예 구간에는 멈춘다. 답을 알아도 후보 순서
       때문에 팁·제한 시간이 깎이는 불가피한 손해를 없애기 위해서다.
       캠페인 제한 시간 HUD·타임아웃도 같은 R.pT(멈춤 공유)를 쓰며,
       벨트 속도·출발 램프는 기존대로 R.t(실시간)를 쓴다.
     ===================================================================== */
  /* 업그레이드 임계값 — 4회차 A 밸런스 재점검(몬테카를로 4,000판×3프로필,
     아래 팁·주문값 조정 반영). 도달 라운드 중앙값 보통 Lv.2@7·Lv.3@18·
     Lv.4@32·Lv.5@47, 느린 학습자도 8·23·38·55로 캠페인 안에 Lv.5에 닿고,
     빠른 학생은 6·17·29·43이라 후반에도 성장 구간이 남는다.
     예전 120/320/620/980은 merge 주문값 인상 뒤 보통도 37라운드에 Lv.5라
     마지막 26라운드가 성장 없는 구간이었다. */
  /* unlock = 그 레벨에 '화면에 새로 생기는 것'. 다음 목표 문구와 업그레이드
     공개 라벨이 같은 말을 쓰도록 한곳에서 관리한다(영역 C). */
  var SHOP_LEVELS = [
    { lv: 1, need: 0,   name: '작은 공방',       icon: '🛖', unlock: '재료 선반' },
    { lv: 2, need: 150, name: '전구 장식 공방',  icon: '💡', unlock: '전구 가랜드' },
    { lv: 3, need: 430, name: '간판 공방',       icon: '🪧', unlock: '나무 간판·차양' },
    { lv: 4, need: 800, name: '황금 오븐 공방',  icon: '✨', unlock: '황금 오븐 장식' },
    { lv: 5, need: 1250, name: '전설의 수식 공방', icon: '👑', unlock: '왕관·무지개 가랜드' }
  ];
  var CUST_FACES = [
    { face: '🦊', bg: '#ffe3c2' }, { face: '🐰', bg: '#ffe0ec' },
    { face: '🐼', bg: '#e8f0e4' }, { face: '🐱', bg: '#fff3c4' },
    { face: '🐸', bg: '#d9f5d0' }, { face: '🐻', bg: '#f0e2d0' },
    { face: '🐧', bg: '#d9ecff' }, { face: '🐥', bg: '#fff7bf' }
  ];
  function freshShop() {
    return { coins: 0, level: 1, served: 0, tips: 0, flash: null, annoyedUntil: 0,
      castKeys: null, castFx: {}, shown: null, shownT: 0, pendingUp: 0 };
  }
  function shownCoins(shop) {
    return (shop && shop.shown !== null && shop.shown !== undefined) ? shop.shown : (shop ? shop.coins : 0);
  }
  /* 영역 B(3회차) — 손님 대사. 같은 상황이라도 매번 같은 말만 하지 않게
     서빙 횟수로 돌려 쓰고, 상황(빠름·실수 만회·팁)이 대사를 정한다. */
  var CUST_SAY = {
    greet: { pick: '이 재료로 부탁해요!', merge: '같은 항끼리 합쳐 주세요!', scale: '저울을 맞춰 주세요!' },
    fast: ['와, 번개처럼 빨라요! ⚡', '벌써 나왔어요?! 최고예요!', '기다릴 틈도 없었어요!'],
    comeback: ['괜찮아요, 맛있어요! 😋', '끝까지 해내셨네요!', '기다린 보람이 있어요!'],
    tip: ['팁 듬뿍 드릴게요! 🪙', '이 맛이면 팁 아깝지 않아요!'],
    plain: ['감사해요, 맛있어요! 😋', '딱 제가 주문한 거예요!', '다음에 또 올게요!'],
    slow: ['기다린 보람이 있네요…', '다음엔 조금만 빨리요!'],
    missed: '앗, 제 주문이 지나갔어요…',
    timeout: '너무 오래 기다렸어요…'
  };
  function custSayFor(flash, shop) {
    var n = shop ? (shop.served || 0) : 0;
    var arr = flash.speedPts >= 30 ? CUST_SAY.fast
      : flash.mistakes > 0 ? CUST_SAY.comeback
      : flash.tip >= 14 ? CUST_SAY.tip
      : flash.tip <= 2 ? CUST_SAY.slow : CUST_SAY.plain;
    return arr[n % arr.length];
  }
  function shopLevelOf(coins) {
    var lv = 1;
    SHOP_LEVELS.forEach(function (l) { if (coins >= l.need) lv = l.lv; });
    return lv;
  }
  /* 인내심(팁) 기준 시간 — 유형별 '손쓸 수 있는 시간'에 맞춘 분모.
     · pick : 횡단 시간(1/f)의 1.05배
     · merge: 13+7×쌍 (1쌍 20초·2쌍 27초·3쌍 34초)
     · scale: 17+6×단계 (1단계 23초·2단계 29초·3단계 35초)
     타임어택은 18% 빨리, 무한은 웨이브가 오를수록 조금씩 조인다.
     (845f1d1에서 이 함수가 통째로 빠져 startRound가 던졌다 — 복구) */
  function patienceLimit() {
    if (!R) return 20;
    var base;
    if (R.d.k === 'pick') base = clamp(1.05 / pickSpeedFrac(), 4.5, 11);
    else if (R.d.k === 'scale') base = 17 + (scaleSteps().length) * 6;
    else base = 13 + (R.d.pairs ? R.d.pairs.length : 2) * 7; /* merge */
    if (mode === 'timeattack') return base * 0.82;
    if (mode === 'endless') return base * Math.max(0.72, 1 - (endlessWave() - 1) * 0.045);
    return base;
  }
  /* 인내심 시계 — 멈춤 구간을 뺀 '손쓸 수 있었던 시간'만 센다 */
  function patienceElapsed() { return R ? (R.pT || 0) : 0; }
  function patienceFrac() {
    if (!R || QA_FREEZE) return 1;
    return clamp(1 - patienceElapsed() / patienceLimit(), 0, 1);
  }
  /* 오답 카드 확인·카운트다운 뒤 재개 유예(초) — 벨트가 비어 있거나
     정답이 아직 안 왔으면 유예가 끝나도 아래 'wait' 멈춤이 이어진다 */
  var WRONG_GRACE = 1.2;
  /* 지금 인내심을 멈춰야 하는 이유. null이면 정상적으로 줄어든다.
     · grace: 오답 재개 직후 다시 둘러볼 시간
     · wait : 정답 칩이 아직 손쓸 수 있는 자리에 없음
       - pick : 한 번만 지나가므로 처음 온전히 화면에 들어올 때까지
                (부분만 보인 채로는 라벨을 읽을 수 없다. 일찍 담으면
                 그만큼 팁을 더 받는 반응 보너스는 그대로 남는다)
       - scale: 칩이 벨트를 돌며 반복되므로 완전히 화면 밖에 있을 때만
                (가장자리에서 부분만 보여도 이미 본 칩이라 읽을 수 있다)
     · fly  : 정답을 이미 골라 날아가는 중 — 팁은 고른 순간 값으로 고정
       (scale 탄환 비행·마지막 단계 서빙 대기 포함. 칩을 끌고 있는
        drag/return은 학생이 쥔 상태라 멈추지 않는다 — 시간 끌기 방지) */
  function patienceHold() {
    if (!R || R.done) return null;
    if (R.grace > 0) return 'grace';
    var ok = null, i;
    if (R.d.k === 'pick') {
      if (R.pickReject) return 'reject'; /* 오답 반동 중 — 벨트와 함께 인내심도 멈춘다 */
      for (i = 0; i < R.belt.length; i++) if (R.belt[i].ok) { ok = R.belt[i]; break; }
      if (!ok) return null;
      if (ok.state === 'fly') return 'fly';
      if (ok.state === 'belt' && ok.x + ok.w / 2 > view.w) return 'wait';
      return null;
    }
    if (R.d.k === 'scale') {
      if (R.bullets.length) return 'fly';
      for (i = 0; i < R.chips.length; i++) if (R.chips[i].ok) { ok = R.chips[i]; break; }
      if (!ok) return 'fly'; /* 마지막 단계 명중 후 서빙 대기 */
      if (ok.state === 'belt' && (ok.x + ok.w / 2 <= 0 || ok.x - ok.w / 2 >= view.w)) return 'wait';
      return null;
    }
    /* merge: 항이 처음부터 작업대에 다 있다. 단, 완성 후 서빙 대기(260ms)는
       pick 비행·scale 균형 대기와 같이 멈춘다 — 다 푼 뒤 팁이 깎이지 않게 */
    return R.mergeDoneScheduled ? 'fly' : null;
  }
  /* 영역 D(손님 카드): 앞 손님 상태 문구는 머리말+이유 두 조각으로 나눈다.
     예전 한 줄 라벨('인내심 멈춤 · 재료 오는 중')은 좁은 카드에서 말줄임돼
     이유가 안 보였다. 이제 카드 폭을 앞 손님 쪽으로 몰아 주고(park.css
     영역 D), 문구는 말줄임 없이 그대로 보인다. 멈춤 중에도 팁 배지는
     따로 남아 있어 멈춘 팁 값이 계속 보인다.
     · hold가 있으면 게이지가 왜 안 줄어드는지 이유까지 알린다
     · 멈춤이 아니고 인내심이 30% 미만이면 서두르라고 알린다 */
  function frontStatus() {
    var hold = patienceHold();
    if (hold === 'wait') return { hold: hold, head: '⏸ 인내심 멈춤', reason: '재료 오는 중' };
    if (hold === 'grace') return { hold: hold, head: '⏸ 인내심 멈춤', reason: '잠깐 유예 중' };
    if (hold === 'fly') return { hold: hold, head: '⏸ 인내심 멈춤', reason: '마무리 중' };
    if (hold === 'reject') return { hold: hold, head: '⏸ 인내심 멈춤', reason: '오답 확인 중' };
    if (patienceFrac() < 0.3) return { hold: null, head: '⚠ 서둘러요!', reason: '인내심 부족' };
    return { hold: null, head: '서빙 중', reason: '팁이 줄고 있어요' };
  }
  /* 주문값 — 작업량 비례. merge도 scale과 같은 14+4×단계로 맞췄다
     (예전 merge 고정 18은 3쌍 문제와 1쌍 문제가 같은 값이었다). */
  function orderPrice() {
    if (!R) return 12;
    if (R.d.k === 'merge') return 14 + (R.d.pairs ? R.d.pairs.length : 2) * 4;
    if (R.d.k === 'scale') return 14 + R.d.steps.length * 4;
    return 12;
  }
  /* 팁 — 남은 인내심 비례(최대 18)에 실수 차감을 겹친다. 오답 카드·유예
     동안 pT가 멈춰 있어 시간으로는 팁이 안 깎이므로, 찍어서 맞히는
     brute-force는 실수 1회당 팁 −25%(최대 −50%)로 값을 치르게 한다.
     라벨에 실시간 반영돼 오답 직후 팁이 줄어드는 게 보인다. */
  function currentTip() {
    var mf = Math.max(0.5, 1 - 0.25 * (R ? (R.mistakes || 0) : 0));
    return Math.round(18 * patienceFrac() * mf);
  }
  /* 빠른 서빙 점수 보너스 — 팁과 같은 인내심 시계를 쓰되 구간제로 단순하게.
     남은 인내심 75%↑ +30 / 55%↑ +20 / 35%↑ +10 / 그 아래 0.
     서빙 기본 120점의 최대 25%까지만, 콤보·피버 배율을 타지 않는 고정점이라
     배율이 겹쳐도 점수가 부풀지 않는다(serve에서 bonus() 밖으로 더한다). */
  function speedBonusPts() {
    var pf = patienceFrac();
    var pts = pf >= 0.75 ? 30 : (pf >= 0.55 ? 20 : (pf >= 0.35 ? 10 : 0));
    /* 실수가 있었던 주문은 '빠른 서빙'으로 치지 않는다 — 최대 +10 */
    if (R && R.mistakes > 0) pts = Math.min(pts, 10);
    /* 영역 C(r5): 타임어택 마지막 10초 '라스트 러시' — 빠른 서빙 보너스 ×2.
       끝이 보일 때 한 주문을 더 밀어 넣을 이유를 점수로 만든다 */
    if (mode === 'timeattack' && S && S.timeLeft <= 10) pts *= 2;
    return pts;
  }
  /* 지금 라운드부터 손님 4명 — 캠페인 끝에서는 빈 자리로 채워 줄 길이를 지킨다 */
  function queueRounds() {
    var out = [];
    if (!S || !S.rounds.length) return out;
    for (var pos = 0; pos < 4; pos++) {
      var idx = S.roundIdx + pos;
      if (mode === 'campaign') out.push(idx < S.rounds.length ? { rd: S.rounds[idx], idx: idx } : null);
      else out.push({ rd: S.rounds[idx % S.rounds.length], idx: idx });
    }
    return out;
  }
  var shopEls = { front: null, bar: null, barWrap: null, status: null, reason: null,
    pct: null, tipPrice: null, tipVal: null, mood: null, say: null };
  var shopQueueHtml = null; /* 마지막으로 그린 손님 줄 HTML — 같으면 innerHTML 재작성 생략 */
  function syncShop() {
    if (!S || !S.shop || !el.cust_queue) return;
    var shop = S.shop;
    /* 표시 코인 카운트업 — 코인 비행(약 0.6~1.1초)과 같은 박자로 오른다.
       되돌리기(판 버리기)로 진짜 코인이 줄면 표시는 즉시 맞춘다. */
    var nowMs = (window.performance && performance.now) ? performance.now() : Date.now();
    if (shop.shown === null || shop.shown === undefined || shop.shown > shop.coins || RM) {
      shop.shown = shop.coins;
    } else if (shop.shown < shop.coins) {
      var dtS = shop.shownT ? clamp((nowMs - shop.shownT) / 1000, 0, 0.05) : 0.016;
      var gap = shop.coins - shop.shown;
      shop.shown = Math.min(shop.coins, shop.shown + Math.max(30, gap * 3.4) * dtS);
      if (shop.coins - shop.shown < 0.6) shop.shown = shop.coins;
    }
    shop.shownT = nowMs;
    var filling = shop.shown < shop.coins;
    /* 업그레이드 공개는 표시 코인이 임계값을 넘는 순간 — 코인이 도착하기도
       전에 축하가 터지던 순서를 바로잡는다. */
    if (shop.pendingUp && shop.shown >= SHOP_LEVELS[shop.pendingUp - 1].need) {
      var upLv = shop.pendingUp;
      shop.pendingUp = 0;
      fireUpgradeFx(upLv);
    }
    /* 레벨·진행도 표시 기준은 표시 코인 — 카운트업이 끝나기 전엔 이전 레벨로
       남아 있다가 코인이 닿는 순간 함께 바뀐다. */
    var dispLv = shopLevelOf(shop.shown);
    var info = SHOP_LEVELS[dispLv - 1];
    var next = SHOP_LEVELS[info.lv] || null; /* lv는 1부터 — 다음 단계는 같은 인덱스 */
    if (el.shop_box && el.shop_box.getAttribute('data-level') !== String(info.lv)) {
      el.shop_box.setAttribute('data-level', String(info.lv));
    }
    if (el.shop_box) el.shop_box.classList.toggle('filling', filling);
    /* 360·390처럼 좁은 화면에서는 공방 박스가 90px 남짓이라 이름까지 넣으면
       'Lv.1 작은 공방'이 세 줄로 쪼개지고 다음 성장 문구는 잘린다.
       좁을 때는 아이콘+레벨만, 다음 성장은 '아이콘 남은주문'으로 줄인다. */
    var narrowShop = fin(view.w, 0) > 0 && view.w <= 440;
    var lvTxt = narrowShop ? (info.icon + ' Lv.' + info.lv)
      : (info.icon + ' Lv.' + info.lv + ' ' + info.name);
    if (el.shop_lv && el.shop_lv.textContent !== lvTxt) el.shop_lv.textContent = lvTxt;
    if (el.shop_lv) {
      var lvTitle = info.icon + ' Lv.' + info.lv + ' ' + info.name;
      if (el.shop_lv.title !== lvTitle) el.shop_lv.title = lvTitle;
    }
    var coinTxt = (narrowShop ? '🪙' : '🪙 ') + Math.floor(fin(shop.shown, 0));
    if (el.shop_coins && el.shop_coins.textContent !== coinTxt) el.shop_coins.textContent = coinTxt;
    var progFrac = next ? clamp((shop.shown - info.need) / (next.need - info.need), 0, 1) : 1;
    if (el.shop_prog_fill) {
      var progW = (Math.round(progFrac * 1000) / 10) + '%';
      if (el.shop_prog_fill.style.width !== progW) el.shop_prog_fill.style.width = progW;
    }
    if (el.shop_prog) {
      var ariaPct = Math.round(progFrac * 100);
      if (el.shop_prog.getAttribute('aria-valuenow') !== String(ariaPct)) {
        el.shop_prog.setAttribute('aria-valuenow', String(ariaPct));
        el.shop_prog.setAttribute('aria-valuetext', next
          ? ('Lv.' + next.lv + ' ' + next.unlock + '까지 ' + ariaPct + '%')
          : '최고 등급');
      }
    }
    /* Lv.1~5 사다리 — 지난 단계는 채워지고, 다음 단계 아이콘이 목표로 남는다.
       서명이 바뀔 때만 DOM을 만진다(매 프레임 syncShop). */
    if (el.shop_ladder) {
      var ladSig = dispLv + '|' + (progFrac >= 0.8 ? 'near' : '') + (filling ? '|fill' : '');
      if (shop._ladSig !== ladSig) {
        shop._ladSig = ladSig;
        var pips = el.shop_ladder.children;
        for (var pi = 0; pi < pips.length; pi++) {
          var plv = pi + 1;
          pips[pi].className = 'shop-pip' + (plv < dispLv ? ' done' : (plv === dispLv ? ' cur' : (plv === dispLv + 1 ? ' goal' + (progFrac >= 0.8 ? ' near' : '') : '')));
        }
      }
    }
    /* 다음 목표 — '무엇이 생기는지 + 몇 코인 + 대략 몇 주문'까지. 남은 코인만
       있으면 추상적이라, 지금까지 평균 획득으로 주문 수로 번역해 준다. */
    if (el.shop_box) el.shop_box.classList.toggle('near', !!next && progFrac >= 0.8);
    if (el.shop_next) {
      var remain = next ? Math.max(0, next.need - fin(shop.coins, 0)) : 0;
      var avgGain = shop.served > 0 ? clamp(shop.coins / shop.served, 16, 34) : 24;
      var ordersLeft = next ? Math.max(1, Math.ceil(remain / avgGain)) : 0;
      var nextTxt = !next
        ? (narrowShop ? '👑 완성!' : '👑 최고 등급 · 왕관 공방 완성!')
        : (narrowShop
          ? (progFrac >= 0.8 ? ('✨ 🪙' + remain + '만 더!') : (next.icon + ' ' + ordersLeft + '주문'))
          : (progFrac >= 0.8
            ? ('✨ 🪙' + remain + '만 더! ' + next.icon + ' ' + next.unlock + josa(next.unlock, 'i') + ' 생겨요')
            : ('Lv.' + next.lv + ' ' + next.icon + ' ' + next.unlock + '까지 🪙' + remain + '·약' + ordersLeft + '주문')));
      if (el.shop_next.textContent !== nextTxt) el.shop_next.textContent = nextTxt;
    }
    var flash = (shop.flash && R && shop.flash.round === R) ? shop.flash : null;
    var pf = patienceFrac();
    /* 영역 B(3회차) — 손님 정체성 추적. 줄이 한 칸 전진하면 기존 손님은
       advance/promoted, 새 손님은 enter 연출을 받는다. 연출 클래스는
       만료 시각과 함께 보관해, 카드 HTML이 다시 만들어져도 같은 연출이
       처음부터 재생되지 않는다(아래 동적값 플레이스홀더와 한 쌍). */
    var qItems = queueRounds();
    var qKeys = qItems.map(function (item, pos) {
      return item ? ((S.stageIdx >= 0 ? S.stageIdx : 'x') + ':' + item.idx) : ('empty:' + pos);
    });
    if (!shop.castFx) shop.castFx = {};
    var castNow = Date.now();
    if (!shop.castKeys || shop.castKeys.join('|') !== qKeys.join('|')) {
      var prevKeys = shop.castKeys || [];
      qKeys.forEach(function (key, pos) {
        var prevPos = prevKeys.indexOf(key);
        var fxCls = prevPos < 0 ? 'cast-enter'
          : (pos === 0 && prevPos > 0 ? 'cast-promoted' : (prevPos !== pos ? 'cast-advance' : ''));
        if (fxCls) shop.castFx[key] = { cls: fxCls, until: castNow + 850, delay: pos * 0.07 };
      });
      shop.castKeys = qKeys;
    }
    Object.keys(shop.castFx).forEach(function (key) {
      if (shop.castFx[key].until < castNow - 4000) delete shop.castFx[key];
    });
    function castFxOf(pos) {
      var fx = shop.castFx[qKeys[pos]];
      return (fx && fx.until >= castNow) ? fx : null;
    }
    /* 영역 D 카드 구조 — 앞 손님만 넓게: 윗줄(주문·인내심 %·팁 배지),
       인내심 막대, 상태 문구(머리말+이유, 말줄임 없음). 대기 손님은
       얼굴+순번 배지+주문 미리보기만 남기고, 차례가 아닌데 가득 찬 것처럼
       보이던 가짜 인내심 막대는 없앴다(인내심은 앞 손님 것만 줄어든다). */
    var queueHtml = qItems.map(function (item, pos) {
      if (!item) {
        var efx = castFxOf(pos);
        return '<li class="cust wait empty' + (efx ? ' ' + efx.cls : '') + '"' +
          (efx ? ' style="--d:' + efx.delay.toFixed(2) + 's"' : '') +
          ' aria-label="빈 자리, 줄이 곧 끝나요">' +
          '<span class="cust-face">·</span><span class="cust-main">' +
          '<b class="cust-order">마지막 주문</b></span></li>';
      }
      var seed = (S.stageIdx >= 0 ? S.stageIdx * 13 : 0) + item.idx;
      var c = CUST_FACES[((seed % CUST_FACES.length) + CUST_FACES.length) % CUST_FACES.length];
      var front = pos === 0;
      var cls = 'cust' + (front ? ' front' : ' wait' + (pos === 1 ? ' next' : ''));
      var mood = '', extraStyle = '';
      var annoyed = S.t < shop.annoyedUntil;
      var faceHtml = '<span class="cust-face" style="--face-bg:' + c.bg + '">' + c.face;
      if (!front) {
        /* 뒤 손님들도 반응한다 — 서빙/업그레이드엔 차례로 환호, 오답엔 움찔.
           일회성 애니메이션이라 클래스가 남아도 다음 syncShop에서 갈린다. */
        if (flash && flash.kind === 'served') cls += ' cheer';
        else if (annoyed) cls += ' flinch';
        var wfx = castFxOf(pos);
        if (wfx) cls += ' ' + wfx.cls;
        if (cls.indexOf('cheer') >= 0 || cls.indexOf('flinch') >= 0 || wfx) {
          extraStyle = ' style="--d:' + ((wfx ? wfx.delay : pos * 0.09)).toFixed(2) + 's"';
        }
        return '<li class="' + cls + '"' + extraStyle + ' data-key="' + qKeys[pos] + '" aria-label="' + (pos + 1) + '번째 손님' +
          (pos === 1 ? ', 다음 차례' : ', 대기 중') + ' 주문 ' + esc(item.rd.ex) + '">' +
          faceHtml + '<i class="cust-pos" aria-hidden="true">' + (pos + 1) + '</i></span>' +
          '<span class="cust-main"><b class="cust-order">' + esc(item.rd.ex) + '</b></span></li>';
      }
      var head, reason, width, pctWord = '인내심 ', pctNum, tipPrice, tipVal;
      if (flash && flash.kind === 'served') {
        cls += ' served';
        head = flash.upgraded ? '공방이 커졌어요! 🎉' : '감사해요!';
        reason = flash.upgraded ? '' : '맛있게 드세요';
        width = 100;
        pctWord = ''; pctNum = '완료!';
        tipPrice = ''; tipVal = '+' + flash.gain + '🪙';
        mood = '😋';
      } else if (flash && flash.kind === 'timeout') {
        cls += ' timeout';
        head = '인내심이 다했어요…';
        reason = '';
        width = 0;
        pctNum = '0%';
        tipPrice = ''; tipVal = '팁 +0';
        mood = '😢';
      } else if (flash && flash.kind === 'missed') {
        cls += ' missed';
        head = '정답을 놓쳤어요…';
        reason = '';
        width = Math.round(pf * 100);
        pctNum = width + '%';
        tipPrice = ''; tipVal = '팁 +0';
        mood = '😢';
      } else {
        /* 동적값(너비·%·팁·상태·표정)은 HTML에 박지 않는다 — %가 바뀔 때마다
           innerHTML을 다시 만들면 입장/환호 애니메이션이 매번 처음부터
           재생돼 손님이 장식처럼 떨기만 했다. 자리표시자만 두고 실제 값은
           syncPatience가 DOM에 직접 쓴다. */
        head = ''; reason = ''; width = 100; pctNum = '100%';
        tipPrice = ''; tipVal = ''; mood = '';
      }
      var ffx = castFxOf(pos);
      if (ffx) cls += ' ' + ffx.cls;
      if (flash) cls += ' cast-leaving';
      var sayTxt = flash ? (flash.say || '') : '';
      return '<li class="' + cls + '"' + (ffx ? ' style="--d:' + ffx.delay.toFixed(2) + 's"' : '') +
        ' data-key="' + qKeys[pos] + '" aria-label="서빙 중인 손님 주문 ' + esc(item.rd.ex) + '">' +
        '<span class="cust-say' + (sayTxt ? ' on' : '') + '" aria-hidden="true">' + esc(sayTxt) + '</span>' +
        faceHtml + '<i class="cust-mood" aria-hidden="true">' + mood + '</i></span>' +
        '<span class="cust-main">' +
        '<span class="cust-top"><b class="cust-order">' + esc(item.rd.ex) + '</b>' +
        '<span class="cust-pct" aria-hidden="true"><span class="pct-word">' + pctWord + '</span>' +
        '<b class="pct-num">' + pctNum + '</b></span>' +
        '<span class="cust-tip"><span class="tip-price">' + tipPrice + '</span>' +
        '<b class="tip-val">' + tipVal + '</b></span></span>' +
        '<span class="patience" role="progressbar" aria-label="인내심" aria-valuemin="0" aria-valuemax="100" ' +
        'aria-valuenow="' + width + '" aria-valuetext="' + width + '%">' +
        '<i style="width:' + width + '%"></i></span>' +
        '<span class="cust-label"><b class="cust-status">' + esc(head) + '</b>' +
        '<span class="cust-reason">' + esc(reason) + '</span></span>' +
        '</span></li>';
    }).join('');
    /* syncHud가 한 이벤트에서 두 번 불리는 경로(보스 서빙·긴급 수리 등)에서
       같은 줄을 다시 그리며 애니메이션을 재시작하던 것을 막는다. 건너뛸 때는
       syncPatience가 게이지·라벨만 현재값으로 다시 맞춘다. */
    if (queueHtml === shopQueueHtml && shopEls.front) { syncPatience(); return; }
    shopQueueHtml = queueHtml;
    el.cust_queue.innerHTML = queueHtml;
    shopEls.front = el.cust_queue.querySelector('.cust.front');
    shopEls.bar = shopEls.front ? shopEls.front.querySelector('.patience i') : null;
    shopEls.barWrap = shopEls.front ? shopEls.front.querySelector('.patience') : null;
    shopEls.status = shopEls.front ? shopEls.front.querySelector('.cust-status') : null;
    shopEls.reason = shopEls.front ? shopEls.front.querySelector('.cust-reason') : null;
    shopEls.pct = shopEls.front ? shopEls.front.querySelector('.pct-num') : null;
    shopEls.tipPrice = shopEls.front ? shopEls.front.querySelector('.tip-price') : null;
    shopEls.tipVal = shopEls.front ? shopEls.front.querySelector('.tip-val') : null;
    shopEls.mood = shopEls.front ? shopEls.front.querySelector('.cust-mood') : null;
    shopEls.say = shopEls.front ? shopEls.front.querySelector('.cust-say') : null;
    /* 입장/전진 클래스는 연출이 끝나면 떼어 낸다 — fill both 애니메이션이
       남아 있으면 인내심 임박 맥동(patiencePulse)이 계속 가려진다 */
    clearTimeout(el.cust_queue._castT);
    el.cust_queue._castT = setTimeout(function () {
      if (!el.cust_queue) return;
      var nodes = el.cust_queue.querySelectorAll('.cast-enter,.cast-advance,.cast-promoted');
      for (var ni = 0; ni < nodes.length; ni++) {
        nodes[ni].classList.remove('cast-enter', 'cast-advance', 'cast-promoted');
      }
    }, 980);
    syncPatience(); /* 자리표시자를 실제 인내심·상태·대사로 채운다 */
  }
  /* 매 프레임 앞 손님 카드만 갱신 — 제한시간과 같은 pT 시계(멈춤 공유)를
     쓰되 분모는 팁 기준이라, 게이지는 HUD 남은 초보다 먼저 빌 수 있다.
     막대 너비 외의 글자는 값이 바뀔 때만 써서 레이아웃 흔들림을 막는다. */
  function syncPatience() {
    if (!S || !S.shop || !R || R.done || !shopEls.front || !shopEls.bar) return;
    var pf = patienceFrac();
    /* 너비는 0.5% 단위로 양자화해 같은 값이면 style을 다시 쓰지 않는다
       (전환 .12s가 사이를 메워 눈에는 그대로 부드럽다) */
    var barW = (Math.round(pf * 200) / 2).toFixed(1) + '%';
    if (shopEls.bar._w !== barW) { shopEls.bar._w = barW; shopEls.bar.style.width = barW; }
    var av = Math.round(pf * 100);
    if (shopEls.barWrap && shopEls.barWrap._av !== av) {
      shopEls.barWrap._av = av;
      shopEls.barWrap.setAttribute('aria-valuenow', String(av));
      shopEls.barWrap.setAttribute('aria-valuetext', av + '%');
    }
    if (shopEls.pct) {
      var pctTxt = av + '%';
      if (shopEls.pct.textContent !== pctTxt) shopEls.pct.textContent = pctTxt;
    }
    if (shopEls.tipPrice) {
      var priceTxt = '🪙' + orderPrice();
      if (shopEls.tipPrice.textContent !== priceTxt) shopEls.tipPrice.textContent = priceTxt;
    }
    if (shopEls.tipVal) {
      var tipTxt = '팁 +' + currentTip();
      if (shopEls.tipVal.textContent !== tipTxt) shopEls.tipVal.textContent = tipTxt;
    }
    var st = frontStatus();
    var annoyedNow = S.t < S.shop.annoyedUntil;
    var wasAnnoyed = shopEls.front.classList.contains('annoyed');
    /* 클래스 5종을 매 프레임 토글하던 것을 상태 서명이 바뀔 때만 만진다 */
    var clsSig = (st.hold ? 'h' : '') + (pf < 0.3 ? 'l' : (pf < 0.6 ? 'm' : ''))
      + (annoyedNow ? 'a' : '') + (pf < 0.15 ? 'u' : '');
    if (shopEls.front._clsSig !== clsSig) {
      shopEls.front._clsSig = clsSig;
      shopEls.front.classList.toggle('hold', !!st.hold);
      shopEls.front.classList.toggle('low', pf < 0.3);
      shopEls.front.classList.toggle('mid', pf >= 0.3 && pf < 0.6);
      shopEls.front.classList.toggle('annoyed', annoyedNow);
      shopEls.front.classList.toggle('urgent', pf < 0.15);
    }
    if (wasAnnoyed && !annoyedNow) { syncShop(); return; } /* 대기 손님 움찔 해제·idle 복귀 */
    if (shopEls.mood) {
      /* 표정 단계 — 여유 ✨ · 인사 😊 · 임박 💦 · 한계 😖 · 오답 💢 */
      var moodNow = annoyedNow ? '💢'
        : pf < 0.15 ? '😖' : pf < 0.3 ? '💦'
        : (R.t < 1.7 ? '😊' : (pf > 0.8 ? '✨' : ''));
      if (shopEls.mood.textContent !== moodNow) {
        shopEls.mood.textContent = moodNow;
        if (moodNow && !RM) { /* 표정이 바뀌는 순간만 톡 튄다 */
          shopEls.mood.classList.remove('pop'); void shopEls.mood.offsetWidth;
          shopEls.mood.classList.add('pop');
        }
      }
    }
    /* 손님 말풍선 — 인사 → (오답 항의) → 인내심 임박 순으로 말이 바뀐다.
       상시 떠 있지 않고 상황 변화 때만 나타나 소음이 되지 않는다. */
    if (shopEls.say) {
      var sayNow = annoyedNow ? '앗, 그건 아닌 것 같아요!'
        : pf < 0.15 ? '배고파요… 조금만 서둘러요! 💦'
        : pf < 0.3 ? '조금만 서둘러 주세요…'
        : (R.t < 1.7 ? (CUST_SAY.greet[R.d.k] || '주문할게요!') : '');
      if (shopEls.say.textContent !== sayNow) shopEls.say.textContent = sayNow;
      var saySig = (sayNow ? 'on' : '') + (pf < 0.3 && !annoyedNow ? 'u' : '');
      if (shopEls.say._sig !== saySig) {
        shopEls.say._sig = saySig;
        shopEls.say.classList.toggle('on', !!sayNow);
        shopEls.say.classList.toggle('urgent', pf < 0.3 && !annoyedNow);
      }
    }
    if (shopEls.status && shopEls.status.textContent !== st.head) shopEls.status.textContent = st.head;
    if (shopEls.reason && shopEls.reason.textContent !== st.reason) shopEls.reason.textContent = st.reason;
  }
  function rememberShopBest() {
    if (!run || !run.shop) return;
    var b = save.shopBest || { coins: 0, level: 1 };
    if (run.shop.coins > b.coins || run.shop.level > b.level) {
      save.shopBest = { coins: Math.max(b.coins, run.shop.coins), level: Math.max(b.level, run.shop.level) };
      writeSave();
    }
  }

  /* ----------------------------------------------------------------- state */
  var screen = 'title';
  var mode = 'campaign';
  var S = null;       /* 현재 판 */
  var R = null;       /* 현재 라운드 */
  var run = null;     /* 세션 기록 */
  var lastTs = 0, rafId = 0;

  var view = { w: 360, h: 640, dpr: 1, tall: true, fill: false };
  /* 검수용 — ?qa=freeze 로 벨트와 라운드 타이머를 멈춘다 (학생 화면에서는 영향 없음) */
  var QA_OK = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || location.protocol === 'file:';
  var QA_FREEZE = QA_OK && /[?&]qa=freeze/.test(location.search);
  var QA_SLOW = QA_OK && /[?&]qa=slow/.test(location.search);
  var QA_AUTO = QA_OK && /[?&]qaAuto=1/.test(location.search);
  var QA_STAGE = (function () {
    var m = /[?&]stage=(\d+)/.exec(location.search);
    return (QA_OK && m) ? Math.max(0, Math.min(STG().length - 1, parseInt(m[1], 10) - 1)) : 2;
  })();

  /* --------------------------------------------------------------- 화면 전환 */
  /* 영역 C — 키보드 흐름: 화면이 바뀌면 포커스를 새 화면의 주 동작으로 옮긴다.
     숨은 화면의 버튼에 포커스가 남아 Enter가 그 버튼을 다시 누르는 일을 막고,
     플레이 화면에서는 게임 영역(stage, tabindex=-1)에 포커스를 둬 숫자·Enter
     조작이 바로 먹게 한다. 첫 타이틀 표시(부트)에서는 포커스를 빼앗지 않는다. */
  var showCount = 0;
  var screenEls = document.querySelectorAll('.screen'); /* 정적 DOM — 전환마다 다시 찾지 않는다 */
  function focusEl(elm) {
    if (!elm || !elm.focus) return;
    try { elm.focus({ preventScroll: true }); } catch (e) { try { elm.focus(); } catch (e2) {} }
  }
  function focusStage() { focusEl(el.stage); }
  function show(name) {
    showCount++;
    screen = name;
    for (var i = 0; i < screenEls.length; i++) screenEls[i].classList.toggle('on', screenEls[i].getAttribute('data-screen') === name);
    document.body.classList.toggle('playing', name === 'play');
    if (name !== 'play') {
      document.body.classList.remove('fever');
      document.body.classList.remove('coach-hide-prompt');
      /* 화면을 옮기면 남은 연출(토스트·콤보·피드백·일시정지)을 지운다 — 다음 화면에 잔상이 남지 않게 */
      if (el.toast) { clearTimeout(toast._t); clearTimeout(toast._wait); el.toast.classList.remove('show'); el.toast.textContent = ''; }
      if (el.combo_pop) { el.combo_pop.className = 'combo-pop'; el.combo_pop.textContent = ''; el.combo_pop.style.top = ''; }
      clearTimeout(fbTimer);
      if (el.feed) { el.feed.className = 'feed'; el.feed.innerHTML = ''; el.feed._until = 0; }
      if (el.pause) el.pause.classList.remove('on');
      clearWrongPause();
      if (el.help) el.help.classList.remove('on');
      resetFeverBadge();
      clearComboGhost();
      document.body.classList.remove('fever-ending', 'fever-out');
      if (el.hud_combo) { el.hud_combo.className = 'combo-pill'; el.hud_combo.textContent = ''; }
      if (S) { S.banner = null; S.upFx = null; S.startBan = false; } /* 배너·업그레이드 연출이 다음 화면으로 넘어가지 않게 */
      /* 업그레이드 팝·점수/코인 bump·주문 카드 진입 클래스가 남아 있으면
         돌아왔을 때 display 복원과 함께 애니메이션이 재생된다 — 타이머까지 정리 */
      if (el.shop_box) { clearTimeout(el.shop_box._upT); el.shop_box.classList.remove('upgraded'); }
      if (el.shop_coins) el.shop_coins.classList.remove('bump', 'catch', 'catch-big');
      if (el.shop_box) el.shop_box.classList.remove('catch', 'filling');
      if (el.shop_gain) el.shop_gain.classList.remove('show');
      if (S && S.shop) S.shop.pendingUp = 0;
      if (el.hud_score) el.hud_score.classList.remove('bump');
      if (el.order) el.order.classList.remove('in');
      helpReturnFocus = null;
      tickLast = -1;
      /* 드래그 중 화면을 떠나면 칩이 drag 상태로 굳는다 — 일시정지와 같은 자리로 되돌린다 */
      if (R && R.drag && R.drag.t) {
        var dragT = R.drag.t;
        if (R.d.k === 'merge') { dragT.state = 'bench'; dragT.x = dragT.hx; dragT.y = dragT.hy; }
        else if (R.d.k === 'scale') { dragT.state = 'belt'; }
      }
      if (R) { R.sel = null; R.drag = null; }
      pauseClockOff();
      paused = false; helpPaused = false;
    }
    if (name === 'play') { layout(); }
    else {
      /* 이전 화면이 스크롤된 상태(타이틀·클리어·리포트)였다면 새 화면도 그만큼
         내려간 자리에서 열려 제목이 위로 잘렸다 — 화면을 옮기면 맨 위로 되돌린다 */
      try { window.scrollTo(0, 0); } catch (e0) {}
      if (name === 'title') sizeTitle();
    }
    syncModalInert();
    if (showCount > 1) {
      if (name === 'play') focusStage();
      else if (name === 'intro') focusEl(el.btn_intro_go);
      else if (name === 'clear') focusEl(el.btn_clear_next);
      else if (name === 'report') focusEl(el.btn_report_again);
      else if (name === 'title') focusEl(el.btn_start);
    }
    try {
      if (SFX.bgm) {
        if (name === 'title') SFX.bgm('title');
        else if (name === 'play') SFX.bgm(S && S.boss ? ((S.boss.enraged && !S.boss.dead) ? 'bossEnrage' : 'boss') : 'main');
        else if (name === 'intro') SFX.bgm('main');
        else SFX.bgm('result');
      }
    } catch (e) {}

  }

  /* 팝업 차선 정리 (영역 C) — 결과 피드(캔버스 위)·콤보 팝(중앙)·토스트(아래)는
     서로 다른 차선이라 동시에 떠도 겹치지 않는다(park.css). 단, 오답 카드·
     일시정지·도움말 같은 모달 뒤에서는 토스트가 가려진 채 만료되므로 닫힐
     때까지 미루고, 콤보 팝은 모달이 설명을 대신하므로 아예 생략한다. */
  function modalOpen() {
    return !!((el.wrong_pause && el.wrong_pause.classList.contains('on')) ||
      (el.pause && el.pause.classList.contains('on')) ||
      (el.help && el.help.classList.contains('on')));
  }
  /* 모달이 열려 있는 동안 뒤 화면(.app)에 inert를 걸어 포인터·Tab·스크린리더
     가상 커서가 뒤로 새지 않게 한다(모달은 .app 밖). inert를 모르는
     브라우저는 bind()의 focusin 가드가 대신 막는다. */
  function syncModalInert() {
    var open = modalOpen();
    if (appEl && 'inert' in appEl) appEl.inert = open;
  }
  function toast(msg) {
    clearTimeout(toast._wait);
    var waited = 0;
    (function tryShow() {
      if (modalOpen() && waited < 10000) {
        waited += 350;
        toast._wait = setTimeout(tryShow, 350);
        return;
      }
      el.toast.textContent = msg;
      el.toast.classList.add('show');
      clearTimeout(toast._t);
      toast._t = setTimeout(function () { el.toast.classList.remove('show'); }, 2600);
    })();
  }
  /* =====================================================================
     영역 B (r4) — 콤보·피버 연출 재구축
     예전 구조의 문제:
       ① 피버 진입 팝을 같은 프레임 뒤의 콤보 팝이 덮어써서
          진입 순간이 화면에 한 번도 보이지 않았다.
       ② 피버 점화 조건이 팝·배지·HUD마다 달라, 언제 켜지고 언제 다시
          켜지는지가 한눈에 안 들어왔다. (4회차 병합: 점화는 A안대로
          콤보 3·6·9… 도달 순간만, 12초·×1.5, 서빙 연장 없음)
       ③ 1연속은 HUD·팝 어디에도 없어 '쌓기 시작'과 피버까지의 거리가 안 보였다.
       ④ 끊김 처리가 오답·놓침·시간초과 세 곳에 복붙돼 문구·표시가 갈렸고,
          HUD 필은 즉시 사라져 무엇을 잃었는지 남지 않았다.
     그래서 진입/유지/종료/끊김을 아래 한곳에서 결정하고, 팝은 한 번만 띄운다.
     ===================================================================== */
  var FEVER_DUR = 12;       /* 피버 한 번의 길이(초) — 게이지 분모와 같다 (A안) */
  var FEVER_MULT = 1.5;     /* 피버 중 기본 점수 배율 (A안) */
  var FEVER_WARN = 1.5;     /* 이 아래로 남으면 배지·액자가 깜빡이며 예고한다 */
  /* 좁은 폰(캔버스 폭 ≤440) — HUD 배지 문구를 짧게 쓰는 기준.
     같은 화면 폭이라도 태블릿·PC에서는 배지가 다 들어간다. */
  function narrowHud() { return fin(view.w, 0) > 0 && view.w <= 440; }
  function comboPct(n) { return Math.min(10, Math.max(0, n)) * 4; } /* bonus()와 같은 규칙: 1콤보당 +4%, 상한 +40% */
  function comboTier(n) { return n >= 8 ? 3 : (n >= 5 ? 2 : 1); }

  /* 팝은 제목 + 작은 부제로 두 줄까지 — 부제가 '왜 좋은지/무엇을 잃었는지'를 말한다.
     _until을 남겨 startRound가 아직 살아 있는 팝(피버 진입 등)을 지우지 않게 한다. */
  /* 콤보 팝 차선 — 결과 피드(캔버스 위쪽)와 동시 표시될 때 고정 top:31%가
     짧은 화면·긴 주문 카드에서 피드와 겹쳤다. 피드가 떠 있으면 실측 위치
     아래로 내리고, 없으면 CSS 기본 위치로 되돌린다. 피드가 콤보보다 늦게
     뜨는 서빙 흐름이라 fbCard에서도 다시 맞춘다. */
  function placeComboLane() {
    if (!el.combo_pop) return;
    if (el.feed && el.feed.classList.contains('on')) {
      var fb = el.feed.getBoundingClientRect().bottom;
      var cap = Math.max(120, (window.innerHeight || 800) - 180);
      el.combo_pop.style.top = Math.min(fb + 10, cap) + 'px';
    } else {
      el.combo_pop.style.top = '';
    }
  }
  function comboPop(txt, cls, sub, holdMs) {
    if (!el.combo_pop || modalOpen()) return;
    el.combo_pop.innerHTML = '';
    var main = document.createElement('span');
    main.className = 'combo-main';
    main.textContent = txt;
    el.combo_pop.appendChild(main);
    if (sub) {
      var sm = document.createElement('small');
      sm.className = 'combo-sub';
      sm.textContent = sub;
      el.combo_pop.appendChild(sm);
    }
    el.combo_pop.className = 'combo-pop' + (cls ? ' ' + cls : '');
    void el.combo_pop.offsetWidth;
    el.combo_pop.classList.add('show');
    placeComboLane();
    el.combo_pop._until = Date.now() + (holdMs || 950);
  }
  function clearComboGhost() {
    if (!el.hud_combo) return;
    el.hud_combo._ghost = false;
    clearTimeout(el.hud_combo._ghostT);
  }
  function resetFeverBadge() {
    if (!el.hud_fever) return;
    el.hud_fever.classList.remove('on', 'ending', 'enter');
    el.hud_fever._sec = null;
    el.hud_fever.textContent = 'FEVER ×1.5';
    el.hud_fever.style.setProperty('--ff', '0');
    el.hud_fever.setAttribute('aria-label', '피버 꺼짐');
  }
  /* 끊김 단일 경로 — 오답·놓침·시간초과가 모두 여기를 지난다.
     HUD 필을 곧바로 지우지 않고 '끊김' 잔상으로 1.25초 남겨 잃은 것을 보여 준 뒤
     접는다(syncHud가 잔상을 존중한다). 반환값으로 호출부가 대사만 고른다. */
  function breakCombo(opts) { /* opts.suppressPop: 오답 카드가 설명을 대신할 때 */
    var prev = S ? (S.combo || 0) : 0;
    var wasFever = !!(S && S.fever > 0);
    if (S) { S.combo = 0; S.fever = 0; S._feverEnding = false; S._ff = 0; }
    document.body.classList.remove('fever', 'fever-ending', 'fever-out');
    resetFeverBadge();
    if (prev >= 1 && el.hud_combo) {
      clearTimeout(el.hud_combo._ghostT);
      el.hud_combo._ghost = true;
      el.hud_combo._c = 0;
      el.hud_combo.textContent = (wasFever ? '🔥 꺼짐 · ' : '💔 ') + prev + '연속 끊김';
      el.hud_combo.className = 'combo-pill on broken' + (wasFever ? ' was-fever' : '');
      el.hud_combo.setAttribute('aria-label',
        (wasFever ? '피버가 꺼지고 ' : '') + prev + '연속 콤보가 끊겼어요');
      el.hud_combo._ghostT = setTimeout(function () {
        if (el.hud_combo._ghost && (!S || S.combo === 0)) {
          el.hud_combo._ghost = false;
          el.hud_combo.className = 'combo-pill';
          el.hud_combo.textContent = '';
        }
      }, 1250);
    }
    if (!(opts && opts.suppressPop)) {
      if (wasFever) {
        comboPop('피버 꺼짐!', 'break tier' + comboTier(prev),
          prev + '연속이 끊겼어요 — 3연속부터 다시 피버', 1200);
      } else if (prev >= 2) {
        comboPop(prev + ' 콤보 끊김…', 'break tier' + comboTier(prev),
          '다음 서빙부터 다시 쌓아요', 1100);
      } else if (prev === 1) {
        comboPop('연속 끊김', 'break small', '다음 서빙부터 다시 쌓아요', 900);
      }
    }
    return { prev: prev, wasFever: wasFever };
  }

  /* =====================================================================
     영역 E — 셰프봇·보스 반응 연출 + 피버·콤보 체감
     기존 스프라이트는 그대로 두고 절차적 연출(점프·스쿼시·흔들림·말풍선·
     하트/땀/불꽃 파티클·배너)만 얹는다. prefers-reduced-motion이면
     움직임·파티클을 줄이고 말풍선·텍스트만 남긴다.
     ===================================================================== */
  var RM = false;
  try {
    var rmMq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    RM = !!(rmMq && rmMq.matches);
    if (rmMq && rmMq.addEventListener) rmMq.addEventListener('change', function (ev) {
      RM = !!ev.matches;
      if (RM && S) { S.shake = 0; S.flash = 0; S.parts.length = 0; }
    });
  } catch (e) {}
  var CHEF_HAPPY = ['좋아! 딱 맞아!', '완벽한 서빙이야!', '그렇지! 바로 그거야!', '맛있게 완성!', '손님이 좋아하겠다!'];
  var CHEF_OOPS = ['앗, 다시 보자!', '괜찮아, 한 번 더!', '음… 어디가 달랐을까?', '침착하게 다시!', '부호부터 확인해 보자!'];
  var CHEF_WELCOME = ['다음 손님, 어서 오세요!', '주문 접수! 바로 만들게요!', '어서 오세요! 뭐로 드릴까요?'];
  /* 반응 우선순위 — 작은 끄덕임이 서빙 환호·업그레이드 대사를 덮지 않고,
     중요한 대사는 큐에 들어가 차례로 나온다(예전엔 마지막 호출이 무조건 이겼다) */
  var RX_PRIO = { think: 1, welcome: 1, nod: 1, worry: 2, happy: 3, serve: 3,
    oops: 4, sad: 4, fever: 5, cheer: 5, upgrade: 6, idle: 0 };
  function pickFresh(arr, key) {
    var rx = rxState();
    if (!rx || arr.length < 2) return pick(arr);
    if (!rx.lastLines) rx.lastLines = {};
    var v = pick(arr), guard = 0;
    while (v === rx.lastLines[key] && guard++ < 6) v = pick(arr);
    rx.lastLines[key] = v;
    return v;
  }
  var BOSS_TAUNT = ['흥, 그 정도로는 안 돼!', '내 믹서는 멈추지 않아!', '거품이 더 필요하겠군!', '후후, 아깝네!'];
  var BOSS_HURT = ['아야!', '윽, 정확하군…', '내 거품이…!', '으윽!'];
  var BOSS_HALF = ['절반이나…?! 내 거품이 줄고 있어!', '윽, 믹서에 균열이…!'];
  var BOSS_LAST = ['마지막 하나는 안 돼…!', '으으, 한 접시만은…!'];

  function rxState() {
    if (!S) return null;
    if (!S.rx) S.rx = { mood: 'idle', t: 0, dur: 0, bubble: '', bubbleT: 0, emit: 0 };
    var rx = S.rx;
    if (rx.bubbleAge === undefined) {
      rx.bubbleAge = 0; rx.bubbleDur = 0; rx.queue = []; rx.gaze = 0;
      rx.idleT = 0; rx.lastLines = {};
    }
    return rx;
  }
  function chefPoint() {
    var g = geom();
    var ch = view.h * (view.tall ? 0.17 : 0.34);
    return { x: g.chef.x, y: g.chef.y + ch * 0.10, ch: ch };
  }
  /* 모양 파티클 — burst()(다이아)와 별도로 하트·땀방울·불꽃·스파크를 뿌린다 */
  function emitFx(x, y, n, shape, colors) {
    if (!S || RM) return;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 26 + Math.random() * 90;
      pushPart({
        x: x + (Math.random() - 0.5) * 26, y: y + (Math.random() - 0.5) * 14,
        vx: Math.cos(a) * sp * 0.7,
        vy: shape === 'drop' ? (-24 - Math.random() * 60) : (-58 - Math.random() * 104),
        life: 0, max: 0.65 + Math.random() * 0.6,
        color: colors[Math.floor(Math.random() * colors.length)],
        r: shape === 'heart' ? 5 + Math.random() * 4 : 3 + Math.random() * 4,
        spin: Math.random() * 6, shape: shape,
        g: shape === 'heart' ? -0.10 : (shape === 'flame' ? -0.22 : (shape === 'drop' ? 0.55 : 0.30))
      });
    }
  }
  /* 서빙 코인 비행 (영역 C 재구축) — 주문값 코인(금색 ★)과 팁 코인(분홍 ♥)을
     갈라 날린다. '빨리 서빙하면 분홍 코인이 더 온다'가 비행만 봐도 읽힌다.
     직선 호밍 대신 제어점을 위로 띄운 2차 베지어 호를 타고, 도착 순간
     coinCatchFx로 카운터가 코인을 받아먹는 펄스를 낸다. 입력은 막지 않는다. */
  function coinFlyFx(x, y, price, tip) {
    if (!S || RM) return;
    var tx = 34, ty = -14; /* 카운터 위치를 못 재면 왼쪽 위로 */
    try {
      var cr = el.cv.getBoundingClientRect(), sr = el.shop_coins.getBoundingClientRect();
      if (cr.width > 0 && sr.width > 0) {
        tx = (sr.left + sr.width / 2 - cr.left) * (view.w / cr.width);
        ty = (sr.top + sr.height / 2 - cr.top) * (view.h / cr.height);
      }
    } catch (e) {}
    var nPrice = 4 + (price >= 18 ? 1 : 0);
    var nTip = tip >= 12 ? 4 : (tip >= 6 ? 3 : (tip > 0 ? 2 : 0));
    var total = nPrice + nTip, idx = 0;
    function launch(isTip) {
      var sx = x + (Math.random() - 0.5) * 34, sy = y - 8 + (Math.random() - 0.5) * 12;
      /* 제어점: 출발점에서 위로 솟았다가 카운터로 빨려 들어가는 호 */
      var cxp = sx + (tx - sx) * (0.18 + Math.random() * 0.2);
      var cyp = Math.min(sy, ty) - view.h * (0.16 + Math.random() * 0.10);
      pushPart({
        x: sx, y: sy, sx: sx, sy: sy, cxp: cxp, cyp: cyp, tx: tx, ty: ty,
        vx: 0, vy: 0, life: 0, max: 0.62 + Math.random() * 0.20,
        delay: idx * 0.055, color: isTip ? '#ff8fa3' : '#ffc53d',
        r: (isTip ? 5.2 : 6.4) + Math.random() * 2.2,
        spin: Math.random() * 6, shape: 'coin', g: 0,
        homing: true, tipCoin: !!isTip, last: idx === total - 1, trail: []
      });
      idx++;
    }
    for (var i = 0; i < nPrice; i++) launch(false);
    for (var j = 0; j < nTip; j++) launch(true);
  }
  /* 코인이 카운터에 닿는 순간 — 작은 펄스가 코인마다, 마지막 코인에 큰 펄스.
     카운트업 숫자와 맞물려 '도착해서 쌓인다'는 감각을 만든다. */
  function coinCatchFx(last) {
    if (!el.shop_coins) return;
    el.shop_coins.classList.remove('catch', 'catch-big');
    void el.shop_coins.offsetWidth;
    el.shop_coins.classList.add(last ? 'catch-big' : 'catch');
    if (last && el.shop_box) {
      el.shop_box.classList.remove('catch');
      void el.shop_box.offsetWidth;
      el.shop_box.classList.add('catch');
      clearTimeout(el.shop_box._catchT);
      el.shop_box._catchT = setTimeout(function () { el.shop_box.classList.remove('catch'); }, 520);
    }
  }
  /* 업그레이드 공개 (영역 C) — 표시 코인이 임계값을 넘는 순간 syncShop이 부른다.
     새 장식 팝인(upFx)·색종이·셰프 환호·공방 박스 팝·토스트를 한 박자에 모은다. */
  function fireUpgradeFx(lv) {
    if (!S || !S.shop) return;
    var up = SHOP_LEVELS[clamp(lv, 1, 5) - 1];
    if (S.shop.flash) S.shop.flash.upgraded = true;
    S.upFx = { t: 0, dur: RM ? 0.9 : 2.3, lv: up.lv };
    if (!RM) confettiFx(26);
    chefReact('upgrade', '공방 업그레이드! ' + up.icon + ' ' + up.unlock + ' 완성!', 1.8);
    if (el.shop_box) {
      el.shop_box.classList.remove('upgraded');
      void el.shop_box.offsetWidth;
      el.shop_box.classList.add('upgraded');
      clearTimeout(el.shop_box._upT);
      el.shop_box._upT = setTimeout(function () { el.shop_box.classList.remove('upgraded'); }, 1900);
    }
    toast('🎉 Lv.' + up.lv + ' ' + up.name + ' · ' + up.icon + ' ' + up.unlock + josa(up.unlock, 'i') + ' 생겼어요!');
    SFX.play('upgrade');
    rememberShopBest();
    syncShop();
  }
  /* 업그레이드 색종이 — 천장 가랜드에서 천천히 떨어진다(플레이 영역을 가리지 않게 옅고 짧게) */
  function confettiFx(n) {
    if (!S || RM) return;
    var cols = ['#ffc53d', '#ff8fa3', '#8fd8c9', '#7ec8ff', '#c9a7ff', '#ff9f43'];
    for (var i = 0; i < n; i++) {
      pushPart({
        x: Math.random() * view.w, y: -8 - Math.random() * view.h * 0.10,
        vx: (Math.random() - 0.5) * 46, vy: 34 + Math.random() * 62,
        life: 0, max: 1.5 + Math.random() * 0.7, delay: Math.random() * 0.25,
        color: cols[Math.floor(Math.random() * cols.length)],
        r: 3.4 + Math.random() * 3, spin: Math.random() * 6,
        shape: 'confetti', g: 0.16
      });
    }
  }
  /* mood: happy·serve(트레이 서빙) · oops · sad(실패 처짐) · worry(손님 임박)
     · think/welcome/nod(대기 연출) · fever · cheer · upgrade.
     opts.force면 같은 우선순위 대사도 즉시 교체한다(서빙 상황 대사). */
  function chefReact(mood, bubble, dur, opts) {
    var rx = rxState();
    if (!rx) return false;
    var prio = RX_PRIO[mood] || 2;
    var curPrio = RX_PRIO[rx.mood] || 0;
    var bubbleBusy = rx.bubble && rx.bubbleT > 0.35;
    if (!opts || !opts.force) {
      if (bubble && bubbleBusy && prio <= curPrio) {
        if (rx.queue.length < 2) rx.queue.push({ mood: mood, bubble: bubble, dur: dur || 0.9 });
        return false;
      }
      /* 대사 없는 작은 반응은 진행 중인 큰 반응을 끊지 않는다 */
      if (!bubble && rx.t > 0.15 && prio < curPrio) return false;
    }
    rx.mood = mood;
    rx.dur = dur || 0.9;
    rx.t = rx.dur;
    rx.idleT = 0;
    if (bubble) {
      rx.bubble = bubble;
      rx.bubbleKind = mood === 'sad' ? 'sad' : 'chef';
      rx.bubbleAge = 0;
      rx.bubbleDur = Math.min(2.7, Math.max(1.15, rx.dur + 0.35, bubble.length * 0.085));
      rx.bubbleT = rx.bubbleDur;
    }
    var cp = chefPoint();
    if (mood === 'happy' || mood === 'cheer' || mood === 'upgrade' || mood === 'serve') {
      emitFx(cp.x, cp.y - cp.ch * 0.74, mood === 'happy' || mood === 'serve' ? 7 : 14, 'heart', ['#ff8fa3', '#ffd166', '#8fd8c9']);
      if (mood === 'upgrade') emitFx(cp.x, cp.y - cp.ch * 0.55, 10, 'spark', ['#ffc53d', '#ffe681', '#ff8fa3']);
    } else if (mood === 'oops' || mood === 'worry') {
      emitFx(cp.x, cp.y - cp.ch * 0.88, mood === 'worry' ? 4 : 6, 'drop', ['#7cc7ff', '#bfe6ff']);
    } else if (mood === 'sad') {
      emitFx(cp.x, cp.y - cp.ch * 0.80, 3, 'drop', ['#a8c8e8', '#d6e8f8']);
    } else if (mood === 'fever') {
      emitFx(cp.x, cp.y - cp.ch * 0.45, 16, 'flame', ['#ffc53d', '#ff9f43', '#e0539a']);
    }
    return true;
  }
  function bossSay(txt, dur) {
    if (S && S.boss) { S.boss.speech = txt; S.boss.speechT = dur || 1.6; }
  }
  /* 스테이지 전환 배너 — 캔버스 리본(기본 1.55초).
     보스 계열(kind boss·enrage·bossDown)은 drawBanner에서 레터박스+전용
     킥커로 본편 스테이지 배너와 결을 달리한다. dur로 길이를 조절한다.
     시작 배너(startBan) 동안은 startBanActive()가 입력과 첫 주문 시계를 멈춘다. */
  function stageBanner(title, sub, kind, dur) {
    if (!S) return;
    S.banner = { t: 0, dur: RM ? Math.min(0.95, dur || 0.95) : (dur || 1.55), title: title, sub: sub || '', kind: kind || 'stage' };
    if (!RM) {
      var g = geom();
      var cols = kind === 'boss' ? ['#c86bd8', '#ff8fa3', '#ffd166']
        : kind === 'enrage' ? ['#ff5f7a', '#e2576f', '#ffd166']
        : kind === 'bossDown' ? ['#ffd166', '#fff3c4', '#8fd8c9', '#ff8fa3']
        : ['#ffd166', '#8fd8c9', '#7cc7ff', '#ff9f43'];
      burst(g.cx, view.h * 0.30, kind === 'bossDown' ? 36 : (kind === 'boss' || kind === 'enrage' ? 26 : 18), cols, 1.15);
    }
  }
  /* 스테이지 시작 배너가 떠 있는 '준비 시간'인가.
     시작 배너(캠페인 1.55초·보스 1.7초·타임어택/무한 1.55초) 동안에는
       · 캔버스 탭·칩·키 입력을 받지 않는다 — 배너 뒤에서 연타·Enter로 문제를 읽기 전에
         답이 제출되던 것(첫 주문 오답·합체)을 막는다.
       · 첫 주문의 인내심·제한 시간(R.pT)이 흐르지 않는다 — 배너를 읽는 1.5초 동안
         인내심 100%→93%, 제한 43초→41초로 깎여 시작하던 것.
     무한 웨이브 배너는 이때 벨트가 계속 도는 중이라 startBan을 걸지 않는다(입력을 막으면
     지나가는 정답 칩을 놓친다). enrage·bossDown 배너도 마찬가지로 걸지 않는다. */
  function startBanActive() { return !!(S && S.startBan && S.banner); }
  function bossAnchor() { var an = A.anchor(); return A.iu(an.boss[0], an.boss[1]); }
  function bossBh() { return view.h * (view.tall ? 0.205 : 0.30); }

  /* ---------------------------------------------------------------- 일시정지
     교실에서 잠깐 멈추고 싶을 때 — ✕ · Esc · 앱 전환으로 연다.
     멈추는 동안 라운드 제한 시간·타임어택 카운트다운·벨트가 모두 멈춘다. */
  var paused = false, helpPaused = false;
  /* 리포트 '플레이 시간'은 run.startAt→Date.now() 벽시계로 재는데, 일시정지·도움말·
     오답 카드로 멈춘 동안까지 들어가 게임 시간(S.t·타임어택 시계)과 어긋났다.
     멈춘 구간을 pauseMs로 따로 모아 끝에서 빼 준다 */
  function pauseClockOn() { if (run && !run.pauseStart) run.pauseStart = Date.now(); }
  function pauseClockOff() {
    if (run && run.pauseStart) {
      run.pauseMs = (run.pauseMs || 0) + Math.max(0, Date.now() - run.pauseStart);
      run.pauseStart = 0;
    }
  }
  /* R9: 지금까지 걸린 플레이 시간(ms) — 이어하기·다음 스테이지로 물려받은 priorMs를 더하고
     일시정지·도움말·오답 카드로 멈춘 동안(pauseMs·pauseStart)은 뺀다.
     타임어택은 시작 배너 유예(taGraceMs)도 플레이 시간이 아니다 */
  function runElapsedMs() {
    if (!run) return 0;
    var now = Date.now();
    var v = now - (run.startAt || now) - (run.pauseMs || 0) -
      (run.pauseStart ? Math.max(0, now - run.pauseStart) : 0) + (run.priorMs || 0);
    if (mode === 'timeattack') v -= (run.taGraceMs || 0);
    return Math.max(0, Math.round(v));
  }
  function pauseText() {
    if (!el.pause_meta) return;
    var st = STG()[S && S.stageIdx >= 0 ? S.stageIdx : 0];
    var bits = [];
    if (S && mode === 'campaign') bits.push((st.badge || '') + ' ' + st.name);
    else bits.push(mode === 'timeattack' ? '60초 타임어택' : '무한 웨이브');
    if (S && S.rounds.length) bits.push(mode === 'campaign'
      ? ('주문 ' + Math.min(S.roundIdx + 1, S.rounds.length) + ' / ' + S.rounds.length)
      /* 타임어택·무한은 roundIdx가 풀 안에서 순환하므로 끝낸 주문 수로 센다 */
      : ('주문 ' + ((run ? run.total : 0) + (R && R.done ? 0 : 1)) + '번째'));
    if (S) bits.push('점수 ' + S.score);
    if (S && S.shop) bits.push('🪙 ' + S.shop.coins + ' · 공방 Lv.' + S.shop.level);
    if (S && mode === 'timeattack') {
      bits.push('남은 시간 ' + Math.ceil(S.timeLeft) + '초');
      var pn = taTierNext(run ? run.correct : 0);
      bits.push('서빙 ' + (run ? run.correct : 0) + '개' +
        (pn ? ' · 목표 ' + pn.label + ' ' + pn.n + '개' : ' · 플래티넘 달성'));
    } else if (S && mode === 'endless') {
      bits.push('웨이브 ' + endlessWave() + ' · 생존 ' + fmtClock(S.t));
      bits.push('하트 ' + Math.max(0, S.hp));
    }
    el.pause_meta.textContent = bits.join(' · ');
  }
  function setPaused(on) {
    if (wrongHold) return; /* 오답 카드·카운트다운 중에는 확인 버튼으로만 재개 */
    if (on) {
      if (!S || !R || screen !== 'play' || !el.pause) return;
      pauseText();
      syncPauseSound();
      /* 멈춤 버튼 이름은 모드에 맞게 — 타임어택·무한은 '스테이지'가 없다 */
      if (el.btn_pause_restart) el.btn_pause_restart.textContent = mode === 'campaign' ? '이 스테이지 처음부터' : '처음부터 다시';
      el.pause.classList.add('on');
      paused = true;
      pauseClockOn();
      syncModalInert();
      if (R.drag && R.drag.t) {
        var dt0 = R.drag.t;
        if (R.d.k === 'merge') { dt0.state = 'bench'; dt0.x = dt0.hx; dt0.y = dt0.hy; }
        else if (R.d.k === 'scale') { dt0.state = 'belt'; }
      }
      R.sel = null; R.drag = null;
      SFX.play('click');
      if (SFX.bgm) SFX.bgm('pause');
      focusEl(el.btn_pause_resume);
    } else {
      if (!paused) return;
      paused = false;
      pauseClockOff();
      if (el.pause) el.pause.classList.remove('on');
      syncModalInert();
      lastTs = 0; /* 멈춘 동안 흐른 실제 시각이 dt로 넘어오지 않게 */
      if (SFX.bgm) SFX.bgm('resume');
      if (screen === 'play') focusStage(); /* 숫자·Enter 조작이 바로 이어지게 */
    }
  }
  /* ------------------------------------------------------- 오답 일시정지 카드 (D)
     틀리면 벨트·타이머를 멈추고(기존 paused 재사용) 고른 답 vs 정답 + 오개념 설명을
     보여준다. 확인 → 3·2·1 카운트다운 → 재개. 전용 클래스만 쓰고(.feed 재활용 금지)
     오버레이·카드·버튼에 pointer-events:auto를 명시했다(index.html). */
  var wrongHold = false, wrongCounting = false, wrongTimer = 0, wrongResumeFn = null;
  var wrongReadyAt = 0, wrongCountAt = 0, wrongLockTimer = 0, wrongOkLabel = '확인했어요';
  var WRONG_READ_LOCK = 650; /* 연타·Enter 연타로 카드를 못 읽고 넘기지 않게 하는 최소 읽기 시간 */
  function clearWrongPause() {
    clearTimeout(wrongTimer); wrongTimer = 0;
    clearTimeout(wrongLockTimer); wrongLockTimer = 0;
    var was = wrongHold;
    wrongHold = false; wrongCounting = false; wrongResumeFn = null;
    wrongReadyAt = 0; wrongCountAt = 0;
    if (el.wrong_pause) el.wrong_pause.classList.remove('on');
    if (el.wrong_card) { el.wrong_card.style.display = ''; el.wrong_card.scrollTop = 0; }
    if (el.wrong_count) el.wrong_count.classList.remove('on');
    if (el.wrong_count_n) el.wrong_count_n.textContent = '';
    if (el.wrong_ok) { el.wrong_ok.classList.remove('locking', 'nudge'); el.wrong_ok.removeAttribute('aria-disabled'); }
    if (was) { paused = false; lastTs = 0; pauseClockOff(); }
    syncModalInert();
  }
  /* 오답 설명 맥락화 — data.js의 오개념 note는 일반 원칙이라 예시 숫자가 지금
     주문과 다를 수 있다(예: 주문 a×b인데 note는 3×a). note 문구는 그대로 두고,
     그 앞에 지금 주문의 식·숫자로 조합한 '왜 틀렸는지' 한 줄 비교를 붙인다. */
  function wrongShortEx(rd) {
    return (rd && rd.ex && rd.ex.length <= 20 && !/[가-힣]/.test(rd.ex)) ? rd.ex : null;
  }
  function wrongAssign(rd) { /* 'x = 4 일 때의 값은?' → 'x = 4' */
    var m = rd && rd.ask ? /^(.+?) 일 때/.exec(rd.ask) : null;
    return m ? m[1] : null;
  }
  function wrongWhy(code, chosen, correct) {
    var rd = R && R.d ? R.d : null;
    if (!rd) return '내 답 ' + chosen + josa(chosen, 'gwa') + ' 정답 ' + correct + josa(correct, 'eul') + ' 비교해 보세요.';
    var ex = wrongShortEx(rd), exRef = ex ? "'" + ex + "'" : '이번 주문';
    if (/^시간 초과/.test(chosen || '')) {
      return '시간 안에 고르지 못했어요. ' + exRef + '의 정답은 ' + correct + '예요.';
    }
    if (rd.k === 'scale') {
      var eq = R.cur ? R.cur.l + ' = ' + R.cur.r : rd.ex;
      var step = scaleSteps()[R.step];
      var next = step ? ' → ' + step.l + ' = ' + step.r : '';
      if (code === 'sign-flip') {
        return '지금 저울 ' + eq + '에서 내 칩 ' + chosen + josa(chosen, 'un') + ' 부호가 달라 붙은 수를 없애지 못해요. '
          + correct + josa(correct, 'eul') + ' 양변에 해야 해요' + next + '.';
      }
      if (code === 'wrong-inverse') {
        return '지금 저울 ' + eq + '에서 내 칩 ' + chosen + josa(chosen, 'un') + ' 거꾸로예요. '
          + correct + josa(correct, 'eul') + ' 양변에 해야 x만 남아요' + next + '.';
      }
      return '지금 저울 ' + eq + '에서는 ' + chosen + ' 차례가 아니에요. 먼저 '
        + correct + josa(correct, 'eul') + ' 양변에 해요' + next + '.';
    }
    if (rd.k === 'merge') {
      var alt = String(correct || '').replace(/^예: /, '');
      /* correct는 붙일 짝 예시(↔ 포함)일 수도, 최종 정리 결과일 수도 있다 */
      return /↔/.test(alt)
        ? '내가 붙인 ' + chosen + josa(chosen, 'un') + ' 합쳐지지 않아요. 대신 ' + alt + ' 쪽을 붙여 보세요.'
        : "'" + rd.ex + "'에서 내가 붙인 " + chosen + josa(chosen, 'un') + ' 합쳐지지 않아요. 최종 정리는 ' + alt + '예요.';
    }
    /* pick */
    var assign = wrongAssign(rd);
    if (assign && ex) {
      var hint = {
        'coef-drop': '계수는 문자와 곱해요. 더하는 게 아니에요',
        'op-drop': '대입한 뒤의 +, − 계산까지 마저 해요',
        'sign-drop': '음수는 괄호째 넣고 부호를 챙겨요',
        'square-sign': '제곱은 괄호 안 부호까지, 괄호 밖 −는 그대로예요',
        'div-sign': '나눗셈 결과의 부호를 챙겨요',
        'pow-confuse': '제곱은 같은 수를 두 번 곱하는 거예요',
        'pow-omit': 'x²은 x를 두 번 곱하는 거예요',
        'op-mul': '덧셈·뺄셈은 그대로 계산해요',
        'sub-add': '빼기는 빼는 수를 더하지 말고 그대로 빼요',
        'mul-div': '나눗셈은 곱하지 말고 그대로 나눠요',
        'pow-count': '같은 수를 더한 것과 곱한 것은 달라요',
        'op-swap': '÷ 기호는 그대로 분수로 옮겨요',
        'extra-coef': '없는 계수는 붙이지 않아요',
        'sign-lost': '음수 부호를 그대로 남겨요',
        'concat': '문자 자리에 수를 이어 붙이지 말고 곱해서 계산해요'
      }[code] || '대입한 식을 순서대로 계산해요';
      return exRef + '에 ' + assign + josa(assign, 'eul') + ' 넣은 값은 ' + correct + '예요. 내 답 ' + chosen
        + josa(chosen, 'gwa') + ' 비교해 보세요 — ' + hint + '.';
    }
    switch (code) {
      case 'add-confuse':
        return exRef + josa(exRef, 'un') + ' 곱셈이에요. 내 답 ' + chosen + '처럼 더하면 안 되고, ×를 생략한 ' + correct + josa(correct, 'i') + ' 돼요.';
      case 'coef-order':
        return exRef + '에서 수는 문자 앞에 써요. 내 답 ' + chosen + josa(chosen, 'i') + ' 아니라 ' + correct + '예요.';
      case 'sym-keep':
        return exRef + josa(exRef, 'eul') + ' 기호 없이 쓰면 ' + correct + '예요. 내 답 ' + chosen + josa(chosen, 'gwa') + ' 달라요.';
      case 'div-order':
        return ex
          ? exRef + '에서 나누는 수가 분모(아래)로 내려가요. 내 답 ' + chosen + josa(chosen, 'i') + ' 아니라 ' + correct + '예요.'
          : '문장을 그대로 옮기면 ' + correct + '예요. 내 답 ' + chosen + josa(chosen, 'un') + ' 나누는 쪽이 뒤집혔어요.';
      case 'one-omit':
        return exRef + '에서 계수 1은 쓰지 않아요(부호는 남아요). 내 답 ' + chosen + josa(chosen, 'i') + ' 아니라 ' + correct + '예요.';
      case 'sign-lost':
        return exRef + '의 − 부호를 그대로 남기면 ' + correct + '예요. 내 답 ' + chosen + josa(chosen, 'un') + ' − 부호가 빠졌어요.';
      case 'pow-confuse':
        return ex
          ? exRef + josa(exRef, 'un') + ' 같은 문자를 곱한 거예요. 내 답 ' + chosen + josa(chosen, 'i') + ' 아니라 ' + correct + '예요.'
          : '문장을 그대로 옮기면 ' + correct + '예요. 내 답 ' + chosen + josa(chosen, 'gwa') + ' 달라요.';
      case 'paren-miss':
        return exRef + '에서 나누는 대상은 괄호 전체예요. 내 답 ' + chosen + '처럼 한 항만 나누면 안 돼요. 정답은 ' + correct + '예요.';
      case 'story-sign':
        return '문장의 부호를 그대로 옮기면 ' + correct + '예요. 내 답 ' + chosen + josa(chosen, 'un') + ' 부호가 반대예요.';
      case 'story-order':
        return '문장의 순서를 그대로 옮기면 ' + correct + '예요. 내 답 ' + chosen + josa(chosen, 'un') + ' 순서가 달라요.';
      default:
        return exRef + '의 정답은 ' + correct + '예요. 내 답 ' + chosen + josa(chosen, 'gwa') + ' 어디가 다른지 비교해 보세요.';
    }
  }
  /* 설명을 층으로 나눈다 — 지금 주문의 이유 / 맥락 보충 / 일반 원칙 / 벌점.
     예전에는 한 문단에 이어 붙여 벌점 문구가 학습 설명과 같은 무게로 읽혔다. */
  function wrongSplitNote(noteOverride) {
    var extra = String(noteOverride || ''), penalty = '';
    var m = /(점수가 0점이라 깎인 점수는 없어요(?: \(−0점\))?\.?|−\d+점(?:만)? 깎였어요(?: \([^)]*\))?\.?)/.exec(extra);
    if (m) { penalty = m[1]; extra = extra.replace(m[1], ' '); }
    extra = extra.replace(/어요\s+—\s+/g, '어요. ').replace(/\s+—\s*\./g, '.').replace(/\s{2,}/g, ' ')
      .replace(/^\s*[.—]\s*/, '').replace(/\s+\./g, '.').trim();
    return { extra: extra, penalty: penalty };
  }
  function wrongParts(code, chosen, correct, noteOverride) {
    var ci = codeInfo(code), split = wrongSplitNote(noteOverride);
    var rule = '';
    /* merge의 plan.note는 이미 지금 항으로 쓴 설명이라 일반 원칙을 겹치지 않는다 */
    if (ci.note && !(noteOverride && R && R.d && R.d.k === 'merge')) rule = ci.note;
    return {
      why: wrongWhy(code, chosen, correct),
      extra: (split.extra && split.extra !== ci.note) ? split.extra : '',
      rule: rule,
      penalty: split.penalty
    };
  }
  function wrongNoteText(code, chosen, correct, noteOverride) {
    var pt = wrongParts(code, chosen, correct, noteOverride);
    return [pt.why, pt.extra, pt.rule ? '원칙: ' + pt.rule : '', pt.penalty]
      .filter(function (x) { return !!x; }).join('\n');
  }
  /* 카드만 봐도 무슨 문제였는지 — 주문 식·조건(또는 지금 저울 식)을 그대로 적는다 */
  function wrongContext() {
    var rd = R && R.d ? R.d : null;
    if (!rd) return '';
    if (rd.k === 'scale') return '지금 저울 · ' + (R.cur ? R.cur.l + ' = ' + R.cur.r : rd.ex);
    return '주문 · ' + rd.ex + (rd.ask ? ' — ' + rd.ask : '');
  }
  /* 비교 행은 순수한 값만 — 주문 식은 위 맥락 줄이 맡아 차이 색칠이 깨끗해진다 */
  function wrongValues(chosen, correct) {
    var rd = R && R.d ? R.d : null;
    if (/^시간 초과/.test(chosen || '')) {
      return { chosen: '고르지 못함', correct: correct, chosenLab: '내 답',
        chosenSub: '시간 안에 고르지 못했어요', correctSub: '' };
    }
    if (rd && rd.k === 'scale') {
      var step = scaleSteps()[R.step];
      return { chosen: chosen, correct: correct, chosenLab: '내가 고른 칩',
        chosenSub: '양변에 하면 x만 남지 않아요',
        correctSub: step ? '양변에 하면 → ' + step.l + ' = ' + step.r : '양변에 해요' };
    }
    if (rd && rd.k === 'merge') {
      var alt = String(correct || '').replace(/^예: /, '');
      var seg = alt.split(' → ');
      return { chosen: chosen, correct: seg[0], chosenLab: '내가 붙인 짝',
        chosenSub: '합쳐지지 않아요',
        correctSub: seg[1] ? '붙이면 ' + seg.slice(1).join(' → ') + josa(seg.slice(1).join(' → '), 'i') + ' 돼요' : '' };
    }
    return { chosen: chosen, correct: correct, chosenLab: '내가 고른 답', chosenSub: '', correctSub: '' };
  }
  /* 달라진 부분만 색칠 — 공통 앞·뒤를 빼고 가운데를 <mark>로 감싼다.
     전부 다르면(예: 2/a vs a/2) 전체가 색칠되고 힌트 줄은 숨긴다. */
  function wrongDiff(a, b) {
    a = String(a || ''); b = String(b || '');
    var pre = 0, suf = 0, lim = Math.min(a.length, b.length);
    while (pre < lim && a.charAt(pre) === b.charAt(pre)) pre++;
    while (suf < lim - pre && a.charAt(a.length - 1 - suf) === b.charAt(b.length - 1 - suf)) suf++;
    function paint(t) {
      var mid = t.slice(pre, t.length - suf);
      return esc(t.slice(0, pre)) + (mid ? '<mark>' + esc(mid) + '</mark>' : '') + esc(t.slice(t.length - suf));
    }
    return { aHtml: paint(a), bHtml: paint(b), partial: (pre + suf) > 0 && pre + suf < Math.max(a.length, b.length) };
  }
  function wrongValClass(t) {
    t = String(t || '');
    if (/[가-힣]/.test(t) && t.length > 8) return 'kr';
    return t.length > 26 ? 'long2' : (t.length > 14 ? 'long1' : '');
  }
  /* 재개하면 무엇을 해야 하는지 — 카드를 닫는 순간 행동이 정해져 있게 */
  function wrongNextText(chosen, correct, resumeFn) {
    var rd = R && R.d ? R.d : null;
    if (/^시간 초과/.test(chosen || '') || resumeFn) return '3·2·1 뒤 다음 주문으로 넘어가요. 정답을 한 번 더 눈으로 짚어 두세요.';
    if (rd && rd.k === 'scale') return '‘' + correct + '’ 칩을 양쪽 접시에 얹으세요. 틀린 칩은 잠깐 식어서 바로 다시 잡을 수 없어요.';
    if (rd && rd.k === 'merge') {
      var core = String(correct || '').replace(/^예: /, '').split(' → ')[0];
      return /↔/.test(core)
        ? '조리대로 돌아가요 — ‘' + core + '’ 짝부터 붙여 보세요.'
        : '조리대로 돌아가요 — 문자 부분이 같은 항끼리 붙여 ‘' + core + '’를 향해 정리하세요.';
    }
    return '벨트가 다시 움직여요 — 정답 칩 ‘' + correct + '’만 담고, 오답은 그냥 보내세요.';
  }
  function showWrongCard(code, chosen, correct, resumeFn, noteOverride) {
    if (!el.wrong_pause || screen !== 'play') return;
    clearTimeout(wrongLockTimer); clearTimeout(wrongTimer); wrongTimer = 0;
    var ci = codeInfo(code);
    var vals = wrongValues(chosen, correct);
    var diff = wrongDiff(vals.chosen, vals.correct);
    var timedOut = /^시간 초과/.test(chosen || '');
    var hintKey = R && R.d ? R.d.k + ':' + (R.step || 0) + ':' + ((R.tokens || []).filter(function(t){return t.state!=='gone';}).length) : '';
    if (R && R.hintKey !== hintKey) { R.hintKey = hintKey; R.hintWrong = 0; }
    if (R && !timedOut && !resumeFn) R.hintWrong = (R.hintWrong || 0) + 1;
    var reveal = timedOut || !!resumeFn || !R || (R.hintWrong || 0) >= 2;
    if (R) R.revealed = reveal;
    /* 반복은 시도 횟수가 아니라 '걸린 주문 수'로 말한다 — 한 주문에서
       같은 칩을 세 번 고른 것과 세 주문에서 반복한 것은 다른 신호다.
       시간 초과는 개념 실수가 아니므로 반복 배지를 붙이지 않는다. */
    var repeatOrders = (!timedOut && run && run.missOrders && run.missOrders[code]) || 0;
    var repeatThis = (!timedOut && R && R.missCodes && R.missCodes[code]) || 0;
    if (el.wrong_title) el.wrong_title.textContent = !reveal ? '힌트를 보고 다시 해보세요' : (timedOut
      ? '시간이 다 됐어요, 정답을 확인해요'
      : (repeatOrders >= 3 || repeatThis >= 3 ? '같은 실수가 반복돼요, 천천히 봐요' : '아쉬워요, 여기서 짚고 가요'));
    if (el.wrong_repeat) {
      var repTxt = '';
      if (repeatOrders >= 2) {
        repTxt = '이번 판 주문 ' + repeatOrders + '개에서 같은 실수'
          + (repeatThis >= 2 ? ' · 이번 주문 ' + repeatThis + '번째' : '');
      } else if (repeatThis >= 2) {
        repTxt = '이번 주문에서 ' + repeatThis + '번째 같은 실수';
      }
      el.wrong_repeat.hidden = !repTxt;
      el.wrong_repeat.textContent = repTxt;
    }
    if (el.wrong_q) {
      var q = wrongContext();
      el.wrong_q.hidden = !q;
      el.wrong_q.textContent = q;
    }
    if (el.wrong_chosen_lab) el.wrong_chosen_lab.textContent = vals.chosenLab;
    /* 합치기 오답은 '틀린 짝'과 '최종 정리 식'을 글자 단위로 비교하는 것이 아니라
       짝 자체가 틀린 것 — 글자 색칠(달라진 부분)은 빼고 값만 보여 준다 */
    var mergeWrong = !!(timedOut === false && R && R.d && R.d.k === 'merge');
    el.wrong_chosen.innerHTML = (!reveal || mergeWrong ? esc(vals.chosen) : diff.aHtml) || '—';
    el.wrong_chosen.className = wrongValClass(vals.chosen);
    if (el.wrong_row_good) el.wrong_row_good.hidden = !reveal;
    el.wrong_correct.innerHTML = reveal ? ((mergeWrong ? esc(vals.correct) : diff.bHtml) || '—') : '—';
    el.wrong_correct.className = wrongValClass(vals.correct);
    if (el.wrong_chosen_sub) el.wrong_chosen_sub.textContent = vals.chosenSub || '';
    if (el.wrong_correct_sub) el.wrong_correct_sub.textContent = reveal ? (vals.correctSub || '') : '';
    if (el.wrong_row_bad) el.wrong_row_bad.setAttribute('aria-label', vals.chosenLab + ': ' + vals.chosen);
    if (el.wrong_row_good) el.wrong_row_good.setAttribute('aria-label', reveal ? '정답: ' + vals.correct : '정답 숨김');
    if (el.wrong_diff_hint) {
      /* 합치기 오답은 '정답 식'과 글자 차이를 비교하는 문제가 아니라 짝이 틀린 것이라
         '그 부분만 바꿔 보세요'가 맞지 않는다 — 붙일 짝을 다시 고르라고 안내한다.
         첫 오답(힌트 단계, reveal=false)에는 정답을 색칠해 보여 주지 않으므로
         '색칠한 부분이 정답과 달라요' 줄도 숨긴다(합치기 힌트만 남긴다). */
      el.wrong_diff_hint.hidden = reveal ? (mergeWrong ? false : !diff.partial) : !mergeWrong;
      el.wrong_diff_hint.textContent = mergeWrong
        ? '붙인 짝이 정답과 달라요 — 같은 문자 부분끼리 다시 붙여 보세요.'
        : '색칠한 부분이 정답과 달라요 — 그 부분만 바꿔 보세요.';
    }
    /* 시간 초과 카드에 대표 오개념 이름을 붙이면 '그 개념을 틀렸다'로 읽힌다 */
    el.wrong_code.textContent = timedOut ? '시간 안에 못 골랐어요' : ci.label;
    var pt = wrongParts(code, chosen, correct, noteOverride);
    el.wrong_note.textContent = reveal ? pt.why : (ci.note || '규칙을 다시 떠올려 보세요.');
    if (el.wrong_extra) { el.wrong_extra.hidden = !reveal || !pt.extra; el.wrong_extra.textContent = reveal ? pt.extra : ''; }
    /* 첫 오답 힌트 단계에서는 note가 이미 일반 원칙(ci.note)과 같은 말이라
       '원칙 ·' 줄을 한 번 더 적지 않는다(같은 문장 두 번 표시되던 것) */
    if (el.wrong_rule) {
      el.wrong_rule.hidden = !pt.rule || (!reveal && pt.rule === el.wrong_note.textContent);
      el.wrong_rule.textContent = pt.rule;
    }
    if (el.wrong_next) {
      el.wrong_next.hidden = false;
      el.wrong_next.textContent = reveal ? wrongNextText(chosen, correct, resumeFn) : '정답은 아직 숨겨둘게요 — 힌트를 보고 한 번 더 해보세요.';
    }
    if (el.wrong_meta) { el.wrong_meta.hidden = !pt.penalty; el.wrong_meta.textContent = pt.penalty; }
    /* 작은 피드백 배지와 겹치지 않게 지운다 */
    clearTimeout(fbTimer);
    if (el.feed) { el.feed.className = 'feed'; el.feed.innerHTML = ''; el.feed._until = 0; }
    wrongHold = true; wrongCounting = false; wrongResumeFn = resumeFn || null;
    paused = true;
    pauseClockOn();
    if (R) {
      /* 끌고 있던 칩·항이 drag 상태로 굳지 않게 제자리로 되돌린다
         (scale 칩을 끄는 중 키보드 오답이 나면 정답 칩이 영영 사라져
         시간초과까지 라운드가 막혔다 — 일시정지·화면전환과 같은 복원) */
      if (R.drag && R.drag.t) {
        var dragT = R.drag.t;
        if (R.d.k === 'merge') { dragT.state = 'bench'; dragT.x = dragT.hx; dragT.y = dragT.hy; }
        else if (R.d.k === 'scale') { dragT.state = 'belt'; }
      }
      R.sel = null; R.drag = null;
    }
    el.wrong_card.style.display = '';
    el.wrong_card.scrollTop = 0;
    el.wrong_count.classList.remove('on');
    if (el.wrong_count_n) el.wrong_count_n.textContent = '';
    /* 읽기 잠금 — 버튼 문구·채움 막대로 남은 시간을 보여 주고, 끝나면 재개 목적지를 적는다 */
    wrongOkLabel = (timedOut || resumeFn) ? '알겠어요 — 다음 주문으로' : '알겠어요 — 3·2·1 뒤 다시 시작';
    wrongReadyAt = Date.now() + WRONG_READ_LOCK;
    if (el.wrong_ok) {
      el.wrong_ok.classList.remove('locking', 'nudge');
      void el.wrong_ok.offsetWidth; /* 채움 애니메이션 재시작 */
      el.wrong_ok.classList.add('locking');
      el.wrong_ok.setAttribute('aria-disabled', 'true');
    }
    if (el.wrong_ok_label) el.wrong_ok_label.textContent = '천천히 읽어 보세요…';
    wrongLockTimer = setTimeout(function () {
      if (!wrongHold || wrongCounting) return;
      if (el.wrong_ok) { el.wrong_ok.classList.remove('locking'); el.wrong_ok.removeAttribute('aria-disabled'); }
      if (el.wrong_ok_label) el.wrong_ok_label.textContent = wrongOkLabel;
    }, WRONG_READ_LOCK);
    el.wrong_pause.classList.add('on');
    syncModalInert();
    SFX.play('wrongCard'); /* 카드 넘기는 소리 — 실패음 뒤에 작게 이어진다 */
    try { if (SFX.bgm) SFX.bgm('pause'); } catch (e) {}
    focusEl(el.wrong_ok); /* preventScroll — 확인 버튼으로 카드가 스크롤 점프하지 않게 */
  }
  function finishWrong() {
    if (!wrongHold) return;
    var fn = wrongResumeFn;
    clearWrongPause(); /* paused 해제 + 오버레이 제거 */
    /* 영역 A: 재개 직후 인내심 유예 — 오답 벌점에 더해 빈 벨트를
       기다리는 동안까지 팁이 깎이는 이중 손해를 막는다 */
    if (R && !R.done) R.grace = WRONG_GRACE;
    if (fn) fn();
    /* 카운트다운이 앱을 벗어난 동안 끝나면(setTimeout은 배경에서도 돈다)
       벨트·제한시간·타임어택 시계가 보이지 않는 곳에서 흘러 주문을
       놓치거나 판이 끝나 버린다 — 돌아왔을 때 일시정지로 맞이한다.
       visibilitychange는 오답 카드 중 setPaused가 막혀 있어 못 잡는다. */
    if (document.hidden && screen === 'play' && S && R) { setPaused(true); return; }
    try { if (SFX.bgm) SFX.bgm('resume'); } catch (e) {}
    focusStage();
  }
  function confirmWrong() {
    if (!wrongHold || wrongCounting) return; /* pointerdown+click 중복 방지 */
    if (Date.now() < wrongReadyAt) { /* 읽기 잠금 중 — 흔들어 이유를 알린다 */
      if (el.wrong_ok) {
        el.wrong_ok.classList.remove('nudge');
        void el.wrong_ok.offsetWidth;
        el.wrong_ok.classList.add('nudge');
      }
      return;
    }
    wrongCounting = true;
    wrongCountAt = Date.now();
    clearTimeout(wrongLockTimer);
    SFX.play('click');
    el.wrong_card.style.display = 'none';
    if (el.wrong_count_lab) {
      el.wrong_count_lab.textContent = wrongResumeFn ? '다음 주문 준비' : '다시 시작 준비';
    }
    var n = 3;
    (function stepCount() {
      if (!wrongHold || !wrongCounting) return; /* 화면 전환·건너뛰기로 정리됐으면 중단 */
      if (n <= 0) { finishWrong(); return; }
      if (el.wrong_count_n) el.wrong_count_n.textContent = String(n);
      el.wrong_count.classList.remove('on');
      void el.wrong_count.offsetWidth;
      el.wrong_count.classList.add('on');
      SFX.play('countdown', { n: n });
      n--;
      wrongTimer = setTimeout(stepCount, RM ? 420 : 700);
    })();
  }
  /* 카운트다운 탭으로 건너뛰기 — 확인 직후의 같은 탭이 버블링돼 바로 스킵되지
     않게 400ms 가드를 둔다(확인 pointerdown이 오버레이까지 올라온다). */
  function skipWrongCount() {
    if (!wrongHold || !wrongCounting) return;
    if (Date.now() - wrongCountAt < 400) return;
    clearTimeout(wrongTimer); wrongTimer = 0;
    finishWrong();
  }
  function syncPauseSound() {
    if (!el.btn_pause_sound) return;
    var on = SFX.enabled();
    el.btn_pause_sound.textContent = on ? '🔊 켜짐' : '🔇 꺼짐';
    el.btn_pause_sound.classList.toggle('ghost', !on);
  }
  function syncSoundBtn() {
    var on = SFX.enabled();
    if (el.btn_sound) {
      el.btn_sound.textContent = on ? '🔊' : '🔇';
      el.btn_sound.setAttribute('aria-pressed', on ? 'true' : 'false');
      el.btn_sound.setAttribute('aria-label', on ? '소리 켜짐, 눌러서 끄기' : '소리 꺼짐, 눌러서 켜기');
    }
    return on;
  }
  function toggleSound() {
    SFX.toggle();
    return syncSoundBtn();
  }
  function helpStageIdx() {
    if (S && S.stageIdx >= 0) return S.stageIdx;
    return progStage();
  }
  function fillHelp() {
    if (!el.help_formula) return;
    var st = STG()[helpStageIdx()];
    el.help_formula.innerHTML =
      '<span class="hf-k">' + esc('지금 스테이지 · ' + (st.badge || '') + ' ' + st.short) + '</span>' +
      '<b>' + esc(st.concept) + '</b><br>' + st.tip;
    if (el.help_diff) {
      el.help_diff.innerHTML = level === 1
        ? '지금은 <b>1단계(쉬움)</b> — 한 개념만 묻는 쉬운 주문, 느린 벨트, 붙이기·저울 제한 시간 +40%.'
        : '지금은 <b>2단계(도전)</b> — 원래 문항·속도·제한 시간 그대로예요.';
    }
  }
  var helpReturnFocus = null;
  function openHelp() {
    fillHelp();
    helpReturnFocus = document.activeElement;
    if (screen === 'play' && S && R && !paused) { helpPaused = true; setPaused(true); }
    el.help.classList.add('on');
    syncModalInert();
    SFX.play('click');
    focusEl(el.btn_help_close);
  }
  function closeHelp() {
    el.help.classList.remove('on');
    syncModalInert();
    if (helpPaused) { helpPaused = false; setPaused(false); return; } /* setPaused가 게임 영역으로 포커스 */
    if (el.pause && el.pause.classList.contains('on')) focusEl(el.btn_pause_help);
    else if (helpReturnFocus && helpReturnFocus.focus && document.contains(helpReturnFocus)) focusEl(helpReturnFocus);
    helpReturnFocus = null;
  }
  function restartStage() {
    setPaused(false);
    el.help.classList.remove('on');
    helpPaused = false;
    syncModalInert();
    if (!S) { show('title'); paintTitleBest(); return; }
    SFX.play('click');
    if (mode === 'campaign' && run && run.mode === 'campaign') {
      /* 다시 시작한 판만 새로 센다 — 버린 판의 라운드 수는 리포트 분모에서 뺀다 */
      var ss = run && run.stageStats ? run.stageStats['s' + S.stageIdx] : null;
      if (ss) {
        run.firstTry = Math.max(0, run.firstTry - ss.firstTry);
        run.total = Math.max(0, run.total - ss.total);
        /* 서빙 수도 같이 빼야 한다 — 버린 판의 서빙이 남으면 리포트의 '서빙 5 / 정답 2/2'처럼 어긋난다 */
        run.correct = Math.max(0, run.correct - (ss.correct || 0));
        delete run.stageStats['s' + S.stageIdx];
      }
      /* 버린 판의 오개념·시도·최대 콤보도 같이 되돌린다 — 분모(total)만 빼고
         오개념이 남으면 리포트의 실수 횟수가 주문 수와 어긋난다 */
      if (S.missStart) { run.misses = {}; Object.keys(S.missStart).forEach(function (c) { run.misses[c] = S.missStart[c]; }); }
      trackRestore(S.trackStart); /* 주문 수·스테이지별 약점·극복·놓침도 버린 판만큼 되돌린다 */
      run.attempts = S.attemptStart || 0;
      run.maxCombo = S.maxComboStart || 0;
      run.carry = S.scoreStart || 0;
      /* 버린 판에서 번 코인도 같이 되돌린다 — 점수(run.carry)와 같은 규칙 */
      if (S.shopStart && run.shop) {
        run.shop.coins = S.shopStart.coins;
        run.shop.level = S.shopStart.level;
        run.shop.served = S.shopStart.served;
        run.shop.tips = S.shopStart.tips;
        run.shop.flash = null;
        run.shop.shown = run.shop.coins;
        run.shop.pendingUp = 0;
      }
      startStage(S.stageIdx);
    } else { flushMisses(); newRun(mode, 0); } /* 타임어택·무한 '처음부터 다시' — 버린 판의 오개념은 남긴다 */
  }

  /* ---------------------------------------------------------------- 레이아웃 */
  /* 리사이즈·회전으로 캔버스 크기가 바뀌면 절대좌표로 굳은 연출(파티클·코인
     비행·플로팅 텍스트·링·드래그·비행/복귀 시작점)을 새 크기 비율로 옮긴다.
     예전엔 옛 좌표 그대로라 코인이 엉뚱한 곳으로 날아가고 텍스트가 화면 밖에
     남았다. 벨트·작업대 본체는 layoutRound가 비율(off)·hx로 다시 잡는다. */
  function rescaleFx(ow, oh, nw, nh) {
    if (!S || !(ow > 0) || !(oh > 0) || (ow === nw && oh === nh)) return;
    var rx = nw / ow, ry = nh / oh;
    function pt(o, xk, yk) {
      if (!o) return;
      if (isFinite(o[xk])) o[xk] *= rx;
      if (isFinite(o[yk])) o[yk] *= ry;
    }
    S.parts.forEach(function (ptc) {
      pt(ptc, 'x', 'y'); pt(ptc, 'sx', 'sy'); pt(ptc, 'cxp', 'cyp'); pt(ptc, 'tx', 'ty');
      if (isFinite(ptc.vx)) ptc.vx *= rx;
      if (isFinite(ptc.vy)) ptc.vy *= ry;
      if (ptc.trail) ptc.trail.forEach(function (t) { pt(t, 'x', 'y'); });
    });
    S.texts.forEach(function (t) { pt(t, 'x', 'y'); });
    S.rings.forEach(function (rg) {
      pt(rg, 'x', 'y');
      if (isFinite(rg.r0)) rg.r0 *= rx;
      if (isFinite(rg.r1)) rg.r1 *= rx;
    });
    if (!R) return;
    if (R.drag) {
      var d = R.drag;
      pt(d, 'x', 'y'); pt(d, 'px', 'py'); pt(d, 'ox', 'oy');
      pt(d, 'tx', 'ty'); pt(d, 'rawX', 'rawY');
      if (d.trail) d.trail.forEach(function (t) { pt(t, 'x', 'y'); });
      if (d.alt) pt(d.alt, 'x', 'y');
    }
    R.belt.concat(R.chips).forEach(function (it) {
      pt(it, 'sx', 'sy'); pt(it, 'rejX', 'rejY');
      if (it.ret) pt(it.ret, 'fx', 'fy'); /* tx·ty는 layoutRound가 새 벨트로 갱신 */
      if (it.flyTrail) it.flyTrail.forEach(function (t) { pt(t, 'x', 'y'); });
      if (it.state === 'drag' || it.state === 'fly' || it.state === 'return') pt(it, 'x', 'y');
    });
    R.tokens.forEach(function (t) {
      if (t.bounce) pt(t.bounce, 'fx', 'fy');
      pt(t, 'px', 'py');
      if (t.state === 'drag' || t.state === 'bounce' || t.state === 'pop') pt(t, 'x', 'y');
    });
    if (R.mergeFx) {
      pt(R.mergeFx, 'mx', 'my');
      (R.mergeFx.parts || []).forEach(function (mp) { pt(mp, 'x', 'y'); });
    }
    if (R.pickGhost) pt(R.pickGhost, 'x', 'y');
  }
  /* 백킹 픽셀 상한 — 큰 데스크톱 창에서 dpr 2 풀스크린 재그리기가
     저사양 기기 프레임을 갉아먹지 않게, 면적이 크면 dpr을 낮춘다 */
  function cappedDpr(w, h, pxCap) {
    var dpr = Math.min(2, fin(window.devicePixelRatio, 0) || 1);
    if (w * h * dpr * dpr > pxCap) dpr = Math.max(1, Math.sqrt(pxCap / Math.max(1, w * h)));
    return dpr;
  }
  function layout() {
    pausedDirty = true; /* 멈춘 화면이라도 크기가 바뀌면 한 번은 다시 그린다 */
    var vw = fin(window.innerWidth, 372);
    var vh = fin(window.innerHeight, 0);
    /* 모바일 세로 풀화면 — 767px 이하 세로 화면에서는 9:16 틀을 풀고
       남은 가로·세로를 그대로 캔버스로 채운다(좌우 여백 0). 내부 배치는
       view.fill 모드로 캔버스 비율에 맞는 앵커(ANCH.fill)를 쓴다. */
    var portrait = fin(document.documentElement.clientHeight, 0) >= vw;
    var fill = vw < 768 && portrait;
    var maxW = Math.max(280, fin(document.documentElement.clientWidth, 372) - (fill ? 0 : 12));
    var cw = Math.min(fin(el.cabinet.clientWidth, 0) || 360, maxW);
    /* 캔버스 높이 상한은 실제로 남은 가용 높이 — 예전 240px 하한이 가로로 짧은 화면
       (740×420 등)의 cabinet(169px)보다 커서 캔버스가 조작 안내·버튼 밖으로 밀렸다 */
    var chRaw = (fin(el.cabinet.clientHeight, 0) || 520) - (fill ? 0 : 6);
    var ch = Math.max(fill ? 240 : 140, chRaw);
    var asp;
    /* 가로로 눕힌 작은 화면(740×420·844×390·568×320 등)은 0.5625 세로 틀에 가두지 않고
       캔버스를 넓게 쓴다 — 1280×720 같은 짧은 가로 PC와 같은 wide 배치. R7에서 폭 하한을
       640→480으로 넓혀 568×320(구형 가로폰)도 wide 배치·압축 CSS와 짝을 이루게 했다 */
    var wideLand = !fill && vw >= 480 && vw > vh * 1.3;
    if (fill) asp = clamp(cw / ch, 0.45, 1.6);
    else if (vw >= 1024) asp = clamp(cw / ch, 1.28, 1.72);
    else if (wideLand) asp = clamp(cw / ch, 1.30, 1.90);
    else if (vw >= 768) asp = (cw / ch > 1.15) ? 1.42 : 0.78;
    else asp = 0.5625;
    var w, h;
    if (fill) { w = Math.round(cw); h = Math.round(ch); }
    else {
      var w0 = cw, h0 = w0 / asp;
      if (h0 > ch) { h0 = ch; w0 = h0 * asp; }
      /* 최소 크기는 가용 공간을 넘지 않게 — 짧은 화면에서 하한이 캔버스를 화면 밖으로 밀었다 */
      w = Math.max(Math.min(240, cw, vw - 8), Math.round(fin(w0, 360)));
      h = Math.max(Math.min(300, ch), Math.round(fin(h0, 520)));
      if (h > ch) h = Math.floor(ch);
      if (w > Math.round(h * asp)) w = Math.round(h * asp);
      if (w > vw - 8) w = vw - 8;
    }
    /* 같은 크기로 다시 부르면(전환·라운드 시작마다 layout이 겹친다) 캔버스
       재할당·스타일 쓰기를 건너뛴다 — width 대입은 같은 값이어도 캔버스를 지운다 */
    if (el.wrap.style.width !== w + 'px') el.wrap.style.width = w + 'px';
    if (el.wrap.style.height !== h + 'px') el.wrap.style.height = h + 'px';

    var dpr = cappedDpr(w, h, 2400000);
    var pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (el.cv.width !== pw || el.cv.height !== ph) {
      el.cv.width = pw;
      el.cv.height = ph;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    var oldW = view.w, oldH = view.h;
    view.w = w; view.h = h; view.dpr = dpr;
    rescaleFx(oldW, oldH, w, h);
    view.fill = fill;
    view.tall = fill ? true : (asp < 0.95);
    /* 배경 매핑을 먼저 확정 — geom()이 그리기 전에도 정확한 좌표를 얻도록 */
    A.fillMode = fill;
    A.tallMode = view.tall;
    A.map = fill ? A.mapFill(w, h) : A.mapFor(w, h, view.tall);

    if (R) layoutRound();
  }

  function sizeTitle() {
    if (!tctx || !el.cv_title || !el.cv_title.parentNode) return;
    var box = el.cv_title.parentNode.getBoundingClientRect();
    var w = Math.round(fin(box.width, 0)), h = Math.round(fin(box.height, 0));
    if (!w || !h) return; /* 숨은 화면(0×0)에서는 기존 크기를 건드리지 않는다 */
    var dpr = cappedDpr(w, h, 1600000);
    var pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (el.cv_title.width !== pw || el.cv_title.height !== ph) {
      el.cv_title.width = pw;
      el.cv_title.height = ph;
      tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    el.cv_title._w = w; el.cv_title._h = h;
  }

  /* ------------------------------------------------------------- 좌표 계산 */
  function geom() {
    var W = view.w, H = view.h, an = A.anchor();
    var counter = A.iu(0.5, an.counter);
    var belt = A.iu(0.5, an.belt);
    var oven = A.iu(an.oven[0], an.oven[1]);
    var chef = A.iu(an.chef[0], an.chef[1]);
    var g = {
      W: W, H: H, an: an,
      cx: W / 2,
      benchY: counter.y - H * 0.012,
      beltY: belt.y,
      oven: oven,
      chef: chef,
      chipH: clamp(H * (view.tall ? 0.070 : 0.088), 44, 74),
      tokenH: clamp(H * (view.tall ? 0.082 : 0.094), 48, 76)
    };
    g.chipH = Math.min(g.chipH, W * 0.20);
    g.tokenH = Math.min(g.tokenH, W * 0.21);
    return g;
  }

  /* =====================================================================
     세션 · 라운드
     ===================================================================== */

  /* =====================================================================
     영역 B (r5) — 학습 피드백 추적 모델
     예전에는 오답 시도·정답 놓침·시간 초과가 전부 run.misses[대표 코드]에
     한 덩어리로 쌓였다. 그래서 ① 한 주문에서 같은 칩을 세 번 틀리면
     '3회 실수'로 부풀고 ② 속도 때문에 놓친 주문까지 그 주문의 대표
     오개념으로 기록돼 리포트·다음 목표가 엉뚱한 개념을 가리켰다.
     이제 셋을 가른다:
       · misses      = 오답 시도 횟수 (누적 저장·상세 리포트 호환용)
       · missOrders  = 그 함정에 걸린 '주문 수' (약점 판단의 기준)
       · lost        = 놓침·시간 초과 (개념이 아니라 속도·마무리 문제)
     여기에 실제 발생 스테이지(stageMisses)와 극복(recovered)을 붙여
     인트로 예고·클리어·리포트·다음 목표가 같은 근거를 쓰게 한다. */
  function cloneMap(m) { var o = {}; Object.keys(m || {}).forEach(function (k) { o[k] = m[k]; }); return o; }
  function cloneNested(m) { var o = {}; Object.keys(m || {}).forEach(function (k) { o[k] = cloneMap(m[k]); }); return o; }
  /* 주문이 원래 어느 스테이지 것인가 — 무한·타임어택은 전 단원 풀을 섞으므로
     S.stageIdx(-1)로는 약점을 스테이지에 붙일 수 없다. 라운드 객체는
     data.js 원본 참조 그대로라 동일성으로 찾을 수 있다. */
  function roundStageIdx(rd) { if (rd && rd._stage != null) return rd._stage;
    if (S && S.stageIdx >= 0) return S.stageIdx;
    if (!rd) return -1;
    for (var i = 0; i < STG().length; i++) {
      if (STG()[i].rounds.indexOf(rd) >= 0) return i;
    }
    return -1;
  }
  function ensureTrack() {
    if (!run) return false;
    if (!run.missOrders) {
      run.missOrders = {}; run.stageMisses = {}; run.stageMissOrderTotal = {};
      run.missOrderTotal = 0; run.recovered = {};
      run.lost = { timeout: 0, missed: 0 }; run.lostStage = {};
    }
    return true;
  }
  /* 오답 1회 기록 — 시도는 매번, 주문 수는 코드당 주문마다 한 번만 센다 */
  function noteMiss(code) {
    if (!ensureTrack() || !code) return;
    run.misses[code] = (run.misses[code] || 0) + 1;
    if (!R) return;
    R.missCodes = R.missCodes || {};
    if (!R.missFirstCode) R.missFirstCode = code;
    var firstAny = Object.keys(R.missCodes).length === 0;
    if (!R.missCodes[code]) {
      run.missOrders[code] = (run.missOrders[code] || 0) + 1;
      var si = roundStageIdx(R.d);
      if (si >= 0) {
        if (!run.stageMisses[si]) run.stageMisses[si] = {};
        run.stageMisses[si][code] = (run.stageMisses[si][code] || 0) + 1;
      }
    }
    R.missCodes[code] = (R.missCodes[code] || 0) + 1;
    if (firstAny) {
      run.missOrderTotal++;
      var sj = roundStageIdx(R.d);
      if (sj >= 0) run.stageMissOrderTotal[sj] = (run.stageMissOrderTotal[sj] || 0) + 1;
    }
  }
  /* 놓침·시간 초과 — 오개념이 아니므로 misses에 넣지 않는다 */
  function noteLost(kind) {
    if (!ensureTrack()) return;
    run.lost[kind] = (run.lost[kind] || 0) + 1;
    var si = R ? roundStageIdx(R.d) : -1;
    if (si >= 0) run.lostStage[si] = (run.lostStage[si] || 0) + 1;
  }
  function lostTotal() {
    return (run && run.lost) ? (run.lost.timeout || 0) + (run.lost.missed || 0) : 0;
  }
  /* 극복 — 전에 걸렸던 함정의 주문을 이번엔 첫 시도에 맞혔을 때 한 번만 인정.
     대표 코드가 같은 주문끼리만 비교하므로 '극복' 선언이 과장되지 않는다. */
  function noteRecovery() {
    if (!ensureTrack() || !R || R.mistakes > 0) return null;
    var code = R.d && R.d.code;
    if (code && run.missOrders[code] > 0 && !run.recovered[code]) {
      run.recovered[code] = 1;
      return code;
    }
    return null;
  }
  /* 이 코드가 실제로 가장 많이 걸린 스테이지 (없으면 -1) */
  function topStageOfCode(code) {
    if (!run || !run.stageMisses) return -1;
    var best = -1, bestN = 0;
    Object.keys(run.stageMisses).forEach(function (k) {
      var n = run.stageMisses[k][code] || 0;
      if (n > bestN) { bestN = n; best = parseInt(k, 10); }
    });
    return best;
  }
  function trackSnapshot() {
    ensureTrack();
    return {
      missOrders: cloneMap(run.missOrders), stageMisses: cloneNested(run.stageMisses),
      stageMissOrderTotal: cloneMap(run.stageMissOrderTotal),
      missOrderTotal: run.missOrderTotal || 0, recovered: cloneMap(run.recovered),
      lost: cloneMap(run.lost), lostStage: cloneMap(run.lostStage)
    };
  }
  function trackRestore(snap) {
    if (!run || !snap) return;
    run.missOrders = cloneMap(snap.missOrders);
    run.stageMisses = cloneNested(snap.stageMisses);
    run.stageMissOrderTotal = cloneMap(snap.stageMissOrderTotal);
    run.missOrderTotal = snap.missOrderTotal || 0;
    run.recovered = cloneMap(snap.recovered);
    run.lost = cloneMap(snap.lost);
    run.lostStage = cloneMap(snap.lostStage);
  }

  function stageStat() {
    /* 무한·타임어택에서도 주문의 원래 스테이지에 쌓는다 — 리포트의
       스테이지별 행과 약점 안내가 '연습' 한 줄로 뭉개지지 않게 */
    var idx = (S && S.stageIdx >= 0) ? S.stageIdx : (R ? roundStageIdx(R.d) : -1);
    var key = idx >= 0 ? 's' + idx : 'all';
    if (!run.stageStats[key]) {
      var st = idx >= 0 ? STG()[idx] : null;
      run.stageStats[key] = {
        badge: st ? st.badge : '', name: st ? st.short : '연습',
        firstTry: 0, total: 0, correct: 0, order: idx >= 0 ? idx : 99
      };
    }
    return run.stageStats[key];
  }

  /* =====================================================================
     영역 C(r5) — 타임어택·무한 모드 차별화
     예전 두 모드는 같은 63개 풀을 같은 순서 규칙으로 섞고, 속도 곡선도
     사실상 같아서 '60초냐 하트냐'만 달랐다. 이제 정체성을 가른다:
     · 타임어택 = 스프린트. 종류 비율을 고정한 템포 덱(pick 위주, merge는
       6주문에 1번)으로 60초 안에 리듬이 끊기지 않게 하고, 서빙 수 목표
       단계(6·9·12·15개)와 개인 최고 페이스를 쫓는다. 오답은 하트가 아니라
       시간(−1초, 정답 놓침 −3초)으로 값을 치르고, 마지막 10초 라스트
       러시에서는 벨트 가속 + 빠른 서빙 보너스 ×2가 붙는다.
     · 무한 = 웨이브 생존. 5개 서빙마다 웨이브가 오르고(보너스 점수),
       웨이브마다 벨트·인내심이 단계로 조이며, 덱 자체가 초반 웨이브는
       ①② 스테이지 위주에서 후반 웨이브 전 단원으로 넓어진다.
     ===================================================================== */
  var TA_TIERS = [
    { n: 6, label: '동메달' }, { n: 9, label: '은메달' },
    { n: 12, label: '금메달' }, { n: 15, label: '플래티넘' }
  ];
  function endlessWave() { return 1 + Math.floor(((run && run.correct) || 0) / 5); }
  function taTierNext(served) {
    for (var i = 0; i < TA_TIERS.length; i++) if (served < TA_TIERS[i].n) return TA_TIERS[i];
    return null;
  }
  function taTierReached(served) {
    var got = null;
    TA_TIERS.forEach(function (t) { if (served >= t.n) got = t; });
    return got;
  }
  function fmtClock(sec) {
    sec = Math.max(0, Math.round(fin(sec, 0)));
    return Math.floor(sec / 60) + ':' + ('0' + (sec % 60)).slice(-2);
  }
  /* 지금 페이스대로면 60초에 몇 점인가 — 초반 몇 초의 요행으로 출렁이지
     않게 8초가 지나야 보여 준다. S.t는 멈춤(오답 카드·일시정지)을 뺀
     실제 플레이 시간이라 페이스 분모로 맞다 */
  function taPace() {
    if (!S || mode !== 'timeattack' || S.t < 8) return null;
    return Math.round(S.score / S.t * 60);
  }
  function modeDeck(m) {
    var deck = [], i;
    if (m === 'timeattack') {
      var byKind = { pick: [], merge: [], scale: [] };
      STG().forEach(function (st) {
        st.rounds.forEach(function (rd) { if (byKind[rd.k]) byKind[rd.k].push(rd); });
      });
      Object.keys(byKind).forEach(function (k) { byKind[k] = shuffle(byKind[k]); });
      /* 템포 패턴 pick·pick·scale·pick·merge·scale — merge 3연속이
         60초를 통째로 먹는 운을 없애고, 종류가 번갈아 와 지루하지 않다 */
      var pat = ['pick', 'pick', 'scale', 'pick', 'merge', 'scale'], pi = 0;
      while (byKind.pick.length || byKind.merge.length || byKind.scale.length) {
        var k = pat[pi++ % pat.length];
        if (!byKind[k].length) {
          k = byKind.pick.length ? 'pick' : (byKind.scale.length ? 'scale' : 'merge');
        }
        deck.push(byKind[k].pop());
      }
      return deck;
    }
    /* 무한: 스테이지별 풀에서 웨이브(5주문) 단위로 뽑는다. 웨이브 1~2는
       ①②만, 3~4는 ③까지, 5~6은 ④까지, 7부터 전 단원 — 속도만이 아니라
       문제 자체가 단계로 어려워지는 생존 곡선 */
    var byStage = STG().map(function (st) { return shuffle(st.rounds.slice()); });
    var left = byStage.reduce(function (a, q) { return a + q.length; }, 0);
    var wave = 1;
    while (left > 0) {
      var maxStage = Math.min(STG().length - 1, 1 + Math.floor((wave - 1) / 2));
      for (i = 0; i < 5 && left > 0; i++) {
        var cands = [];
        for (var si = 0; si <= maxStage; si++) if (byStage[si].length) cands.push(si);
        if (!cands.length) { /* 허용 구간이 비면 남은 스테이지로 넓힌다 */
          for (si = 0; si < byStage.length; si++) if (byStage[si].length) cands.push(si);
        }
        var pickSi = cands[Math.floor(Math.random() * cands.length)];
        deck.push(byStage[pickSi].pop());
        left--;
      }
      wave++;
    }
    return deck;
  }

  function newRun(m, stageIdx, inheritTime) {
    mode = m;
    /* R9: 이어하기로 돌아온 판은 앞서 깬 스테이지들의 누적 시간(elapsedLv)을 물려받는다.
       ①부터 새로 시작하는 판('공방 열기'·'처음부터 복습하기'·'다시 도전')은 0에서 새로 세고,
       리포트의 '집중 복습'처럼 한 스테이지만 따로 여는 판(priorOn=false)은 앞 여정 시간을 물려받지도,
       elapsedLv를 덮어쓰지도 않는다 — 예전에는 리포트 '플레이 시간'이 이어하기 이후만 세어졌다 */
    var priorMs = 0, si0 = stageIdx || 0, priorOn = true;
    if (m === 'campaign') {
      if (si0 === 0) save.elapsedLv[lvKey()] = 0;
      else if (inheritTime) priorMs = capInt(save.elapsedLv && save.elapsedLv[lvKey()], ELAPSED_CAP);
      else priorOn = false;
    }
    /* 4회차 B: 판을 시작하기 전 개인 최고를 찍어 둔다 — 클리어마다 best가
       중간 누적 점수로 덮여서, 리포트 시점에는 신기록 여부를 알 수 없기 때문 */
    var prevSlot = m === 'timeattack' ? save.timeattack : (m === 'endless' ? save.endless : curBest());
    run = {
      mode: m, startAt: Date.now(), elapsedMs: 0, pauseMs: 0, pauseStart: 0, priorMs: priorMs, priorOn: priorOn, prevBest: prevSlot.score || 0,
      prevServed: prevSlot.served || 0, prevWave: prevSlot.wave || 0, prevSurvive: prevSlot.survive || 0,
      stages: [], stageStats: {}, misses: {}, savedMisses: {}, attempts: 0, correct: 0, firstTry: 0, total: 0,
      missOrders: {}, stageMisses: {}, stageMissOrderTotal: {}, missOrderTotal: 0,
      recovered: {}, lost: { timeout: 0, missed: 0 }, lostStage: {},
      cleared: false, maxCombo: 0, shop: freshShop()
    };
    if (m === 'campaign') {
      startStage(stageIdx || 0);
    } else {
      S = {
        mode: m, stageIdx: -1,
        rounds: modeDeck(m), roundIdx: -1,
        hp: 3, maxHp: 3, speed: 1, t: 0,
        score: 0, combo: 0, maxCombo: 0, fever: 0,
        parts: [], texts: [], rings: [], shake: 0, flash: 0,
        rx: { mood: 'idle', t: 0, dur: 0, bubble: '', bubbleT: 0, emit: 0 }, banner: null,
        timeLeft: m === 'timeattack' ? 60 : 0,
        /* 시작 배너(1.55초)가 걷힌 뒤에 60초를 재기 시작한다 — 배너를 읽는 동안
           시간이 빠지면 출발부터 1.5초를 손해 본다 */
        taGrace: m === 'timeattack' ? (RM ? 0.95 : 1.55) : 0,
        wave: 1, taHalf: false, taRush: false, taPenalty: 0,
        boss: null, ovenHot: 0, shop: run.shop
      };
      S.roundIdx = 0;
      show('play');
      layout();
      startRound(0);
      syncHud();
      SFX.play('start');
      document.body.classList.toggle('mode-ta', m === 'timeattack');
      document.body.classList.toggle('mode-endless', m === 'endless');
      document.body.classList.remove('ta-rush');
      stageBanner(m === 'timeattack' ? '⏱ 60초 타임어택' : '∞ 무한 웨이브',
        m === 'timeattack'
          ? '목표 서빙 6개부터 · 오답 −1초 · 정답 놓침 −3초'
          : '하트 3개 · 5개 서빙마다 웨이브 상승 · 벨트 가속', 'stage');
      S.startBan = true; /* 시작 배너가 걷힐 때까지 입력·첫 주문 시계를 멈춘다 */
      chefReact('cheer', '', 1.0);
    }
  }

  function campaignDeck(rounds){var a=rounds.slice();if(a.length<4)return a;var head=a.slice(0,1),rest=a.slice(1);for(var i=0;i<rest.length;i+=3){var blk=rest.slice(i,i+3);shuffle(blk);rest.splice.apply(rest,[i,blk.length].concat(blk));}return head.concat(rest);}
  function scheduleVariant(code){ if(!S||S.mode==='timeattack'||!R||R.d._variant)return; if((S.variantCount||0)>=3)return; var pool=[]; STG().forEach(function(st,si){st.rounds.forEach(function(rd){if(rd.code===code&&rd!==R.d)pool.push({rd:rd,si:si});});}); if(!pool.length)return; var pickV=pool[Math.floor(Math.random()*pool.length)];
    /* 캠페인에서 다시 내는 문제는 다른 스테이지의 함정이더라도 지금 이 스테이지에서
       학생이 만난 것이라, 오개념 약점·'이번 스테이지 돌아보기' 귀속도 현재 스테이지로
       둔다(예전엔 원래 스테이지 번호가 붙어 ①에서 틀린 것이 ③ 약점으로 잡혔다) */
    var vStage = (S.mode==='campaign' && S.stageIdx>=0) ? S.stageIdx : pickV.si;
    var v=Object.assign({},pickV.rd,{_variant:1,_code:code,_stage:vStage}); S.variantCount=(S.variantCount||0)+1; S.rounds.splice(Math.min(S.rounds.length,S.roundIdx+3),0,v); if(S.boss&&!S.boss.dead){S.boss.hp++;S.boss.max++;} }
  function startStage(idx) {
    document.body.classList.remove('mode-ta', 'mode-endless', 'ta-rush');
    /* R9: 스테이지가 바뀌는 순간부터 다음 구간의 시간을 재고, 앞 구간 누적(elapsedLv)은
       priorMs로 이어받는다 — 클리어 화면·인트로를 읽는 동안이나 '이 스테이지 처음부터'로
       버린 시도의 시간이 '걸린 시간'에 섞이지 않게 */
    if (run && run.mode === 'campaign') {
      run.priorMs = run.priorOn === false ? 0 : capInt(save.elapsedLv && save.elapsedLv[lvKey()], ELAPSED_CAP);
      run.startAt = Date.now(); run.pauseMs = 0; run.pauseStart = 0;
    }
    var st = STG()[idx];
    S = {
      mode: 'campaign', stageIdx: idx,
      rounds: campaignDeck(st.rounds), roundIdx: 0,
      hp: 5, maxHp: 5, speed: 1, t: 0,
      score: (run && run.carry) ? run.carry : 0, combo: 0, maxCombo: 0, fever: 0,
      parts: [], texts: [], rings: [], shake: 0, flash: 0,
      rx: { mood: 'idle', t: 0, dur: 0, bubble: '', bubbleT: 0, emit: 0 }, banner: null,
      timeLeft: 0,
      boss: st.boss ? { hp: st.rounds.length, max: st.rounds.length, hpShow: st.rounds.length,
        hit: 0, dead: 0, deadT: 0, intro: RM ? 0 : 1, landed: RM ? 1 : 0, landT: 0,
        taunt: 0, enraged: false, enrageT: 0, hpPulse: 0, foamT: 1.2,
        speech: '', speechT: 0, emit: 0 } : null,
      ovenHot: 0,
      roundLimit: 0,
      /* 코인·공방 레벨은 스테이지를 넘어 이어진다(점수 carry와 같은 흐름) */
      shop: (run && run.shop) ? run.shop : freshShop()
    };
    if (run && !run.shop) run.shop = S.shop;
    S.shop.flash = null;
    S.shop.castKeys = null; S.shop.castFx = {}; /* 새 스테이지 — 손님 줄 전체가 입장한다 */
    /* S.t는 스테이지마다 0으로 돌아가므로, 이전 스테이지 시각으로 찍힌
       annoyedUntil을 지우지 않으면 새 스테이지 내내 손님이 찡그린다 */
    S.shop.annoyedUntil = 0;
    S.shopStart = { coins: S.shop.coins, level: S.shop.level, served: S.shop.served, tips: S.shop.tips };
    /* 4회차 B: 점수는 스테이지를 넘어 누적되므로, 클리어 화면에서 이번 스테이지
       몫과 누적 몫을 갈라 보여 주려면 시작값을 찍어 둬야 한다 (오개념도 마찬가지) */
    S.scoreStart = S.score;
    S.missStart = {};
    if (run && run.misses) Object.keys(run.misses).forEach(function (c) { S.missStart[c] = run.misses[c]; });
    S.trackStart = run ? trackSnapshot() : null;
    S.attemptStart = run ? (run.attempts || 0) : 0;
    S.maxComboStart = run ? (run.maxCombo || 0) : 0;
    show('play');
    layout();
    startRound(0);
    syncHud();
    if (st.boss) { SFX.play('bossSpawn'); if (SFX.bgm) SFX.bgm('boss'); }
    else SFX.play('start');
    /* 스테이지 전환 연출 — 배너 리본 + 셰프 환호. 보스는 그림자 예고 →
       가속 낙하 → 착지 충격(update) 순서로 등장하고, 위협 대사와 HP
       플레이트는 착지한 뒤에야 나온다(떨어지는 동안 읽을 게 없다).
       배너 부제는 규칙 안내를 겸한다: 남은 주문 = 보스 체력. */
    stageBanner((st.badge ? st.badge + ' ' : '') + st.name,
      st.boss ? '정답 접시 ' + st.rounds.length + '개로 밀어내세요 — 남은 주문이 곧 체력!' : st.concept,
      st.boss ? 'boss' : 'stage', st.boss ? 1.7 : undefined);
    S.startBan = true; /* 시작 배너가 걷힐 때까지 입력·첫 주문 시계를 멈춘다 */
    if (st.boss) {
      if (RM) bossSay('내 믹서를 멈출 수 있을까?', 2.1);
      chefReact('cheer', '믹서 골렘이다! 접시로 밀어내자!', 1.4);
    } else {
      chefReact('cheer', '', 1.0);
    }
  }

  function startRound(idx) {
    clearWrongPause();
    S.roundIdx = idx;
    var rd = S.rounds[idx];
    R = {
      d: rd, t: 0, pT: 0, grace: 0, done: false, served: false, mistakes: 0, tries: 0,
      missCodes: {}, missFirstCode: null,
      belt: [], tokens: [], chips: [], bullets: [],
      cur: null, step: 0,
      flyT: 0, drag: null, sel: null, flashT: 0
    };
    S.roundLimit = 0;
    /* pick은 별도 제한 시간을 두지 않는다 — 정답 칩이 벨트를 떠나는 순간이 곧 마감이다 */
    /* merge 제한시간은 쌍 수 비례(1쌍 31초·2쌍 38초·3쌍 45초). 예전 고정
       26초는 느린 학습자가 캠페인당 평균 3.2회 타임아웃했고, 그 대부분이
       2~3쌍 merge였다(scale 3단계 54초와 비교하면 절반 수준이었다).
       조정 뒤 느린 학습자 타임아웃 0.2회/판, 서빙 58.8→62.0/63. */
    if (mode === 'campaign' && rd.k !== 'pick') S.roundLimit = Math.round((rd.k === 'scale'
      ? 30 + rd.steps.length * 8
      : 24 + (rd.pairs ? rd.pairs.length : 2) * 7) * (easyK() ? 1.4 : 1)); /* 1단계: +40% */
    if (QA_FREEZE) S.roundLimit = 0;

    if (rd.k === 'pick') setupPick();
    else if (rd.k === 'merge') setupMerge();
    else setupScale();

    /* 지난 라운드의 피드백·콤보는 새 라운드로 넘어오지 않게 여기서 지운다.
       토스트(업그레이드·긴급 수리 공지)는 아래 차선에서 다음 주문과 겹치지
       않으므로 만료까지 남긴다 — 예전엔 서빙 직후 공지가 전환에 잘렸다. */
    /* 정답 한 줄 정리는 서빙 900ms 뒤 다음 주문이 시작돼도 만료까지 남긴다 —
       예전엔 여기서 무조건 지워져 정리 문장이 0.9초만 보이고 사라졌다.
       오답 카드가 뜨면 그쪽이 피드를 지우므로 겹침은 없다. */
    if (el.feed && Date.now() >= (el.feed._until || 0)) {
      clearTimeout(fbTimer);
      el.feed.className = 'feed'; el.feed.innerHTML = '';
    }
    /* 살아 있는 팝(피버 진입 1.35초 등)은 다음 주문이 시작돼도 끝까지 보여 준다 —
       서빙 900ms 뒤 startRound가 무조건 지우던 탓에 진입 연출이 잘렸다 */
    if (el.combo_pop && Date.now() >= (el.combo_pop._until || 0)) {
      el.combo_pop.className = 'combo-pop'; el.combo_pop.textContent = ''; el.combo_pop.style.top = '';
    }
    tickLast = -1;

    layoutRound();
    syncOrder();
    coachRoundStart(); /* 코치 띠 표시를 layout 전에 확정 — 라운드 중 캔버스 리사이즈 방지 */
    syncHud();
    /* 새 주문 카드가 톡 튀어 들어온다 (라운드 전환 체감) */
    if (el.order) { el.order.classList.remove('in'); void el.order.offsetWidth; el.order.classList.add('in'); }
    /* 손님 입장 인사 — 매 라운드 말하면 소음이라 3라운드마다 한 번만 대사로,
       나머지는 고개 숙여 맞는 몸짓만. 스테이지 첫 라운드는 시작 환호가 맡는다. */
    if (idx > 0) {
      if (idx % 3 === 0) chefReact('welcome', pickFresh(CHEF_WELCOME, 'welcome'), 0.95);
      else chefReact('welcome', '', 0.7);
    }
    /* 타이머바·시간 표시가 붙었다 빠지면 캐비닛 높이가 달라진다 — 캔버스 크기를 한 번 더 맞춘다 */
    layout();
    document.body.classList.remove('fever');
    if (S.fever > 0) document.body.classList.add('fever');
  }

  /* ------------------------------------------------------------------ pick
     벨트 속도전: 후보 칩이 오른쪽에서 한 번만 지나가 왼쪽 출구로 사라진다.
     정답만 담고 오답은 그냥 보내야 한다. 오답을 담으면 최대 −40점(0점 바닥),
     정답이 출구를 빠져나가면 그 주문은 실패로 누적된다(missPick). */
  function setupPick() {
    var rd = R.d;
    var opts = shuffle(rd.opts);
    R.beltSpeedNow = 0;
    /* 영역 A pick 손맛 상태 — 전부 위치·순서·판정 뒤에만 정해진다.
       passStreak/passFx: 오답을 담지 않고 흘려보낸 연속 횟수와 출구
       ✓ 스탬프. gateFlash: 오답 통과 순간 출구 초록 잔상(초).
       pickGhost: 정답을 집어 올린 빈자리 잔상. pickReject: 오답을
       담은 칩의 반동(떨림→버려짐)이 끝나면 오답 카드가 열린다.
       판정 전에는 정답 칩을 따로 표시하지 않으므로 답이 새지 않고,
       인내심 시계(R.pT)·팁·제한 시간은 건드리지 않는다. */
    R.passStreak = 0;
    R.gateFlash = 0;
    R.passFx = null;
    R.pickGhost = null;
    R.pickReject = null;
    R.belt = opts.map(function (o, i) {
      return {
        id: 'b' + i, label: o.t, ok: !!o.ok, code: o.c || rd.code,
        /* seq = 벨트에 실리는 순서. off = 칩 중심의 가로 위치(화면 너비 비율) */
        seq: i, off: 0, lane: 0, x: 0, y: 0, w: 80, h: 44, size: 22,
        cool: 0, alpha: 1, state: 'belt', pop: 0, hit: 0, passed: false,
        warnN: 0 /* 출구 임박 심박 틱 단계(eta 1.05·0.62·0.22초) */
      };
    });
  }

  /* 칩이 왼쪽 출구를 완전히 빠져나가기까지 남은 시간(초) — 위치와 현재
     벨트 속도만으로 계산한다. 정답·오답을 가리지 않으므로, 출구 임박
     경고가 곧 정답 표시가 되는 일이 없다. 속도가 0(검수 freeze 등)이면
     Infinity가 되어 시간 기준 경고만 꺼지고 위치 기준은 남는다. */
  function pickExitEta(it, G) {
    var sp = (R && R.beltSpeedNow > 0) ? R.beltSpeedNow : pickBeltSpeed(G);
    if (!(sp > 1)) return Infinity;
    return Math.max(0, (it.x + it.w / 2) / sp);
  }
  /* 출구 임박도 0~1 — 시간(2.2초 전부터)과 위치(화면 왼쪽 24%부터) 중
     먼저 차오르는 쪽을 쓴다. 느린 초반 벨트에서는 시간만 보면 칩이
     반쯤 빠져나간 뒤에야 경고가 뜨고, 빠른 후반에서는 위치만 보면
     반응할 시간이 모자라기 때문이다. */
  function pickExitUrg(it, G, eta) {
    return clamp(Math.max(1 - eta / 2.2, 1 - it.x / (G.W * 0.24)), 0, 1);
  }
  function pickExitCritical(it, G, eta) {
    return eta <= 1.0 || it.x <= G.W * 0.11;
  }
  /* 아직 화면에 얼굴을 내밀지 않은 다음 칩과 그 도착까지의 시간.
     라벨·정답 여부는 보지 않는다 — 진입 예고는 개수와 거리만 알린다.
     (라벨을 미리 보여 주면 인내심이 멈춘 구간에 답을 읽어 팁이 부풀므로
     예고는 '몇 개가, 얼마나 곧 오는가'까지만 한다.) */
  function pickNextWaiting(G) {
    var next = null, count = 0, entering = false, enteringChip = null;
    R.belt.forEach(function (c) {
      if (c.state !== 'belt') return;
      if (c.x - c.w / 2 > G.W) { count++; if (!next || c.x < next.x) next = c; }
      else if (c.x + c.w / 2 > G.W) {
        entering = true;
        if (!enteringChip || c.x < enteringChip.x) enteringChip = c;
      }
    });
    var eta = Infinity;
    if (next) {
      var sp = (R.beltSpeedNow > 0) ? R.beltSpeedNow : pickBeltSpeed(G);
      if (sp > 1) eta = Math.max(0, (next.x - next.w / 2 - G.W) / sp);
    }
    return { next: next, count: count, entering: entering, enteringChip: enteringChip, eta: eta };
  }

  /* 영역 A(초반 벨트 템포): 캠페인 ①② pick만 따로 본다. 예전 곡선은
     속도보다 칩 간격(중심 0.38W)이 병목이라 칩이 3.5→2.5초에 하나씩
     와서 벨트가 비어 있는 시간이 길었다(정답이 마지막 순서면 온전히
     보이기까지 평균 6.6초·최악 11.9초, S1 첫 주문 기준). 템포는
     간격을 좁혀 올리고(layoutRound의 early 간격), 속도는 읽을 시간을
     지키는 선에서만 조금 올린다 — 출발 램프(1.7초·30%에서 가속)는
     그대로라 주문서를 먼저 읽을 틈은 줄지 않는다.
     · 간격(초) = 중심 간격/속도: S1 3.52→1.84(첫 주문)~1.52(마지막),
       S2 3.06→1.79~1.47로 약 절반. 4칩 스트림이 1.14W→0.68~0.72W로
       짧아져 정답이 마지막이어도 앞 칩이 아직 화면에 있어 보기끼리
       견줄 수 있다(예전엔 첫 칩이 이미 퇴장한 뒤였다).
     · 판단 창(횡단 1/f)은 S1 8.2→6.7초, S2 7.5→6.1초로 여전히
       넉넉하다. 칩이 온전히 보인 뒤 출구까지는 약 5.4초 이상 남는다.
     수치 시뮬레이션(정답 순서 균일, 탭=진입+0.7초, 비행 0.42+전환 0.9):
     서빙 사이클 평균 S1 첫 주문 8.9→6.3초, S2 첫 주문 8.5→6.7초. */
  function pickEarlyCampaign() {
    return mode === 'campaign' && S && S.stageIdx >= 0 && S.stageIdx <= 1 && !(R && R.d.wide);
  }

  /* 벨트 속도(화면 너비/초, 램프 제외 명목값). 캠페인 초반은 읽을 시간을
     주고 천천히, 후반 스테이지·후반 주문일수록, 타임어택·무한은 시간이
     갈수록 빨라진다. 횡단 시간 = 1/f초가 반응 창이다.
     · 캠페인 ①: 0.124→0.150(횡단 8.1→6.7초). ② 식의 값은 음수 대입이라는
       새 개념 + 계산이 겹치는데 예전 곡선(0.134→0.163, 횡단 6.1초)은
       보스 문장제(횡단 6.7초)보다도 빨라 캠페인에서 가장 빠른 pick이었다.
       0.130→0.154(횡단 7.7→6.5초)로 낮춰 개념 난이도와 속도 난이도가
       같은 스테이지에 겹치지 않게 했다(느린 학습자 놓침 1.04→0.84회/판).
     · 캠페인 ③~⑤: S5 문장제(wide ×0.80) 횡단 약 7.5→6.7초 유지.
     · 타임어택: 0.145에서 시작해 상한 0.265(횡단 3.8초). 예전 상한
       0.285(3.5초)는 보통 실력 판단 시간(평균 2.2초·표준편차 0.9)으로도
       놓침이 급증하는 구간이었다.
     · 무한: 상한 0.255(횡단 3.9초). 하트 3개가 전부인 모드라 상한 구간에서
       판단 시간만으로 죽는 일이 없게 타임어택보다 낮게 캡을 둔다.
     patienceLimit(pick 팁 분모)가 이 명목값을 그대로 쓴다. */
  function pickSpeedFrac() {
    var f;
    if (mode === 'campaign') {
      if (pickEarlyCampaign()) {
        /* ① 기호 생략은 조금 빠르게, ② 식의 값은 완만하게 — 스테이지별 곡선 */
        var earlyBase = [0.124, 0.130], earlyStep = [0.0022, 0.0020], earlyCap = [0.026, 0.024];
        f = earlyBase[S.stageIdx] + Math.min(earlyCap[S.stageIdx], (S.roundIdx || 0) * earlyStep[S.stageIdx]);
      } else {
        var base = [0.108, 0.124, 0.140, 0.152, 0.166];
        f = base[clamp(S.stageIdx, 0, base.length - 1)] + Math.min(0.026, (S.roundIdx || 0) * 0.0022);
      }
    } else if (mode === 'timeattack') {
      /* 스프린트 곡선: 앞부분은 리듬을 잡게 완만히, 뒤로 갈수록 가파르게.
         마지막 10초 라스트 러시 구간에서 한 번 더 조인다(상한 0.27) */
      f = 0.150 + Math.min(0.085, S.t * 0.0019)
        + Math.min(0.020, (run ? run.correct : 0) * 0.0020);
      if (S.timeLeft <= 10) f += (10 - Math.max(0, S.timeLeft)) * 0.0018;
      f = Math.min(0.270, f);
    } else { /* endless: 시간 비례가 아니라 웨이브 단계로 오른다 — 웨이브가
                오르는 순간 '빨라졌다'가 몸으로 느껴져야 한다(상한 0.255) */
      f = 0.132 + Math.min(0.100, (endlessWave() - 1) * 0.011)
        + Math.min(0.023, S.t * 0.00035);
      f = Math.min(0.255, f);
    }
    if (R && R.d.wide) f *= 0.80; /* 문장제 보기는 읽을 시간을 더 준다 */
    /* 1단계(쉬움): 횡단 시간을 약 1.28배로 — 식을 읽고 생각할 시간을 준다.
       인내심 계산(pick 팁 분모)도 같은 값을 쓰므로 팁도 자연히 늘어난다. */
    if (easyK()) f *= 0.78;
    return f;
  }
  function pickBeltSpeed(G) {
    var f = pickSpeedFrac();
    /* 매 주문 출발 램프(첫 1.7초 가속)로 주문서를 먼저 읽을 틈을 준다 */
    var k = clamp(R.t / 1.7, 0, 1);
    f *= 0.30 + 0.70 * (k * k * (3 - 2 * k)); /* 출발 램프: 30%에서 부드럽게 가속 */
    if (QA_FREEZE) return 0;
    if (QA_SLOW) f *= 0.25;
    return G.W * f;
  }

  /* 정답 칩이 출구를 빠져나감 — 주문 실패로 누적하고 다음 주문으로 */
  function missPick(it) {
    if (!R || R.done) return;
    coachEvent(); /* 정답을 놓친 경험 뒤에 실패 규칙 단계가 열린다 */
    R.done = true;
    R.missed = true;
    var brM = breakCombo(), wasFeverM = brM.wasFever;
    noteLost('missed'); /* 놓침은 속도 문제 — 대표 오개념으로 기록하지 않는다 */
    run.total++;
    var st = stageStat();
    if (st) st.total++;
    S.shake = Math.max(S.shake, 0.7);
    S.flash = 0.5; S.flashColor = 'rgba(255,120,140,0.22)';
    /* 다른 실패(오답·시간초과)와 같은 반응 — 셰프 당황, 보스 도발, 손님 실망.
       콤보 끊김 팝·잔상은 breakCombo가 이미 띄웠다 */
    chefReact('sad', wasFeverM ? '피버가 꺼졌어… 정답이 지나갔어!' : '앗, 정답이 지나갔어! 다음엔 잡자!', 1.15);
    if (S.boss && !S.boss.dead) { S.boss.taunt = 1; bossSay('놓쳤군, 후후!', 1.5); }
    if (S.shop) S.shop.flash = { round: R, kind: 'missed', say: CUST_SAY.missed };
    SFX.play('miss'); /* 오답 선율과 구분 — 정답이 스쳐 지나간 소리 */
    fbCard(false, '정답을 놓쳤어요', '정답은 ' + R.d.out + ' — 벨트를 떠나기 전에 담아야 해요.',
      '놓친 주문 정리 · ' + recapLine(), 2300);
    hurt();
    syncOrder();
    syncHud();
    /* 놓침 안내(정답·한 줄 정리 두 줄)를 읽을 시간 — 1.4초는 문장이 길어
       3줄 피드백을 다 읽기 전에 다음 주문이 시작됐다 */
    later(1900, function () { nextRound(); });
  }

  /* ----------------------------------------------------------------- merge */
  function setupMerge() {
    var rd = R.d;
    R.tokens = rd.terms.map(function (t, i) {
      return { id: 'm' + i, label: t, kind: 'term', link: null, x: 0, y: 0, hx: 0, hy: 0, w: 80, h: 46, size: 22, state: 'bench', pop: 0, shake: 0, alpha: 1, landT: 0, rejectT: 0, reject: null };
    });
    /* data.pairs는 합체 순서표가 아니다. 괄호를 푸는 짝(결과가 배열)만 골라
       '괄호 앞 수는 더하는 항이 아니라 곱하는 수'임을 표시하는 데 쓴다.
       동류항 합체는 tryMerge가 항을 파싱해 계수를 직접 더하므로 순서가 자유롭다. */
    (rd.pairs || []).forEach(function (pr, gi) {
      if (!Array.isArray(pr[2])) return;
      var fac = null, par = null;
      R.tokens.forEach(function (tk) {
        if (!fac && !tk.link && tk.label === pr[0]) fac = tk;
        else if (!par && !tk.link && tk.label === pr[1]) par = tk;
      });
      if (fac && par) {
        fac.kind = 'factor'; par.kind = 'paren';
        fac.link = par.link = 'g' + gi;
      }
    });
    /* 영역 A(merge 손맛): 연속 합체·합체 연출·오답 잠금·진행 총량.
       mergeTotal은 첫 합체 전 최소 횟수 — 쟁반 진행 점의 분모다. */
    R.mergeChain = 0; R.mergeFx = null; R.mergeLock = false; R.mergeRejectFx = null;
    R.mergeTotal = mergeStepsLeft(); shuffle(R.tokens);
  }

  /* ----------------------------------------------------------------- scale */
  function setupScale() {
    var rd = R.d;
    R.cur = { l: rd.l, r: rd.r };
    R.step = 0; R.pathIdx = null; R.scaleHistory = [];
    R.lastOp = null; /* 방금 양변에 적용한 연산 — 진행 안내 문구에 남긴다 */
    R.chips = shuffle(rd.chips).map(function (c, i) {
      return { id: 'c' + i, label: c, ok: false, off: 0, lane: 0, x: 0, y: 0, w: 80, h: 44, size: 20, cool: 0, alpha: 1, state: 'belt', hit: 0, wrongT: 0, landT: 0 };
    });
    markChips();
  }
  function scalePaths() { return R.d.paths || [R.d.steps]; }
  function scaleSteps() { return scalePaths()[R.pathIdx == null ? 0 : R.pathIdx] || R.d.steps; }
  function scaleNext() {
    var out = [];
    scalePaths().forEach(function (p, i) {
      if (R.pathIdx != null && i !== R.pathIdx) return;
      if (p[R.step]) out.push({ pathIdx: i, step: p[R.step] });
    });
    return out;
  }
  function markChips() {
    if (!R || R.d.k !== 'scale') return;
    var ops = scaleNext().map(function (n) { return n.step.op; });
    R.chips.forEach(function (c) { c.ok = ops.indexOf(c.label) >= 0; });
  }

  /* ------------------------------------------------------------- 배치/크기 */
  function layoutRound() {
    if (!R) return;
    var G = geom();
    var i;

    if (R.d.k === 'pick') {
      /* 한 줄 스트림: 오른쪽 밖에서 순서대로 실려 한 번만 지나간다.
         영역 A(3회차): 예전엔 가장 넓은 칩 하나로 모든 간격을 정해 짧은
         칩 사이가 텅 비고(기다림), 긴 칩 사이는 오히려 좁았다. 이제
         ① 글자를 조금 키우고(0.52→0.55·칩 높이) 칩 폭은 실제 글자
            크기로 재서 여백만 얹는다 — 긴 문장 칩이 덜 넓어진다.
         ② 간격은 이웃 두 칩 폭의 평균 + 가장자리 여백으로 칩마다 따로
            정하되, 중심 간격 하한(화면 폭 비례)을 둔다. 벨트 속도가
            화면 폭에 비례하므로 하한이 있어야 넓은 화면에서도 칩이
            몰려오지 않고 읽을 간격(초)이 유지된다.
         ③ 영역 A(초반 템포): 캠페인 ①②는 하한을 0.38W→①0.225W·
            ②0.24W로, 가장자리 여백을 clamp(0.11W,36,64)→
            clamp(0.05W,20,38)로 좁힌다. 좁은 화면에서는 칩 폭+여백이
            하한보다 커서 그쪽이 간격을 정하므로(360px·칩 69px면
            간격 89px·칩 사이 빈틈 20px) 칩끼리 겹치거나 탭 영역이
            뭉개지지 않고, 넓은 화면에서는 하한이 간격(초)을 지킨다.
            긴 분수 칩((a+b)/3 등)도 폭 기준 간격이 그대로 적용돼
            그 쌍만 자연히 넓어진다. 속도 곡선은 pickSpeedFrac 참고. */
      R.belt.forEach(function (it) {
        it.h = G.chipH;
        it.size = it.h * (A.fracOf(it.label) ? 0.60 : 0.55);
        var m = A.measure(ctx, it.label, it.size);
        it.w = clamp(m.w + 28, 58, G.W * 0.78);
        it.lane = 0;
      });
      var earlyBelt = pickEarlyCampaign();
      var edgeGap = earlyBelt ? clamp(G.W * 0.05, 20, 38) : clamp(G.W * 0.11, 36, 64);
      var minCenter = G.W * (R.d.wide ? 0.40
        : (earlyBelt ? (S.stageIdx === 0 ? 0.225 : 0.24) : 0.38));
      var cursor = 0; /* 첫 칩 중심에서 잰 누적 거리(px) */
      var gapSum = 0;
      R.belt.forEach(function (it, i) {
        if (i > 0) {
          var prev = R.belt[i - 1];
          var gap = Math.max((prev.w + it.w) / 2 + edgeGap, minCenter);
          cursor += gap;
          gapSum += gap;
        }
        if (!it.init) {
          /* 첫 칩은 오른쪽 끝에서 살짝 얼굴을 내밀고, 나머지는 간격을 두고 대기.
             검수용 freeze에서는 한눈에 보이게 펼쳐 놓는다. */
          it.off = QA_FREEZE
            ? (it.seq + 0.5) / R.belt.length
            : (G.W + R.belt[0].w * 0.18 + cursor) / G.W;
          it.init = true;
        }
        /* 날아가는·사라진 칩은 리사이즈로 벨트 자리로 되돌리지 않는다 */
        if (it.state === 'belt') { it.x = it.off * G.W; it.y = G.beltY; }
      });
      R.beltGap = R.belt.length > 1 ? gapSum / (R.belt.length - 1) : minCenter;
      G.lanes = 1;
      G.laneGap = 0;
      R.G = G;
    }

    if (R.d.k === 'scale') {
      var items = R.chips;
      if (!items.length) return;
      /* 라벨 폭을 재서 한 줄에 다 들어가는지 확인 */
      var base = G.chipH * 0.62;
      var maxW = 0;
      items.forEach(function (it) {
        var m = A.measure(ctx, it.label, base);
        maxW = Math.max(maxW, m.w);
        it.size = base;
      });
      var need = (maxW + 26) * items.length;
      var lanes = need > G.W * 0.96 ? 2 : 1;
      var per = Math.ceil(items.length / lanes);
      var laneGap = lanes === 2 ? G.chipH * 0.52 : 0;
      items.forEach(function (it, ix) {
        it.lane = Math.floor(ix / per);
        var k = ix % per;
        var cnt = Math.min(per, items.length - it.lane * per);
        /* 칩 폭은 그 줄의 칸 너비보다 좁게 — 이웃 칩과 겹치지 않게 */
        var slotW = (G.W - (cnt + 1) * 9) / cnt;
        it.w = Math.min(G.W * (lanes === 2 ? 0.46 : 0.94), maxW + (G.tall ? 26 : 34), slotW);
        it.h = G.chipH;
        it.size = Math.min(base, it.h * (A.fracOf(it.label) ? 0.60 : 0.52));
        /* 오프셋은 비율로 유지 — 처음 한 번만 자리를 잡는다 */
        /* 두 줄 배치에서 줄마다 어긋나게 두면 어떤 순간에도 절반이 화면 밖으로 잘린다.
           두 줄을 같은 자리에 놓아, 한 순간에 네 보기가 모두 온전히 보이게 한다. */
        var slot = (k + 0.5) / cnt;
        if (!it.init) { it.off = slot % 1; it.init = true; }
        var homeX = it.off * G.W + it.w * 0.5;
        var homeY = G.beltY + (lanes === 2 && it.lane ? laneGap : (lanes === 2 ? -laneGap : 0));
        if (it.state === 'return' && it.ret) { it.ret.tx = homeX; it.ret.ty = homeY; }
        else if (!(R.drag && R.drag.t === it)) { it.x = homeX; it.y = homeY; }
      });
      G.laneGap = laneGap;
      G.lanes = lanes;
      R.G = G;
    }

    if (R.d.k === 'merge') {
      /* 합체 트레이는 벨트 위에 — 공방의 유일한 작업면 */
      G.benchY = G.beltY - G.H * 0.006;
      /* 사라진(gone) 항이 자리를 차지하면 리사이즈 뒤 살아 있는 항이 빈칸을
         두고 흩어진다 — 배치 대상은 살아 있는 항만으로 센다 */
      var liveTokens = R.tokens.filter(function (t) { return t.state !== 'gone'; });
      var n = liveTokens.length;
      var rows = n <= 3 || !G.tall ? 1 : (n <= 6 ? 2 : 3);
      if (G.tall && n > 4) rows = 2;
      if (!G.tall && n > 5) rows = 2;
      var perRow = Math.ceil(n / rows);
      var maxW2 = 0;
      liveTokens.forEach(function (tk) {
        var m = A.measure(ctx, tk.label, G.tokenH * 0.56);
        maxW2 = Math.max(maxW2, m.w);
      });
      var tw = Math.min(G.W * (perRow >= 4 ? 0.235 : 0.30), maxW2 + 30);
      tw = Math.min(tw, (G.W - (perRow + 1) * 10) / perRow);
      liveTokens.forEach(function (tk, ix) {
        var row = Math.floor(ix / perRow);
        var k = ix % perRow;
        var cnt = Math.min(perRow, n - row * perRow);
        var span = Math.min(G.W - tw - 14, cnt * (tw + 12));
        var step = cnt > 1 ? span / (cnt - 1) : 0;
        var x0 = G.cx - (cnt > 1 ? span / 2 : 0);
        tk.w = tw; tk.h = G.tokenH;
        tk.size = Math.min(G.tokenH * 0.56, tk.h * 0.52);
        tk.hx = x0 + step * k;
        tk.hy = G.benchY - (rows - 1) * G.tokenH * 0.62 + row * G.tokenH * 1.26;
        if (tk.state === 'bench') { tk.x = tk.hx; tk.y = tk.hy; }
      });
      R.G = G;
    }

    if (R.d.k === 'scale') {
      /* fill(모바일 풀화면)에서는 세로가 짧은 캔버스(360×640 등)에서도
         저울이 작아지지 않게 가용 폭·높이에 맞춰 키운다 */
      var scW = view.fill ? Math.min(G.W * 0.62, G.H * 0.62)
        : Math.min(G.W * (view.tall ? 0.62 : 0.72), G.H * (view.tall ? 0.46 : 0.52));
      /* 리사이즈로 기울기·균형 회복 연출이 중간에 끊기지 않게 상태를 이어받는다 */
      var prevSc = R.scale || {};
      R.scale = {
        x: G.cx + G.W * (view.fill ? -0.02 : (view.tall ? 0.005 : 0.01)),
        y: G.benchY + G.H * 0.03 - scW * 0.30,
        w: scW,
        tilt: prevSc.tilt || 0, tiltV: prevSc.tiltV || 0, flash: prevSc.flash || 0,
        dipT: prevSc.dipT === undefined ? 1 : prevSc.dipT, dipY: prevSc.dipY || 0,
        eqPop: prevSc.eqPop || 0, reject: prevSc.reject || 0,
        applied: prevSc.applied || null,
        morph: prevSc.morph || null, reveal: prevSc.reveal || null,
        settleT: prevSc.settleT || 0, wasTilt: !!prevSc.wasTilt,
        quietSettle: !!prevSc.quietSettle
      };
      R.G = G;
    }
  }

  /* --------------------------------------------------------------- 주문 카드 */
  /* 주문 카드 한눈 구조 (영역 C): [종류/상태 태그] 질문 / 식(가장 큼) /
     목표 한 줄. 태그는 HUD의 스테이지 배지를 반복하지 않고 주문 종류를,
     목표 줄은 서빙 뒤에만 나타나 카드 높이를 출렁이게 하던 것을 상시
     표시로 바꿔(목표 → 결과) 높이와 '뭘 만들면 되는지'를 고정한다.
     아래 prompt는 목표를 반복하지 않고 조작·벌점만 맡는다. */
  var ORDER_KIND = { pick: '벨트에서 고르기', merge: '항 붙이기', scale: '양팔저울' };
  var ORDER_GOAL = {
    pick: '목표 · 정답 칩만 담아 서빙하기',
    merge: '목표 · 같은 항끼리 합쳐 한 식으로 정리하기',
    scale: '목표 · 양변에 똑같이 연산해 x만 남기기'
  };
  function syncOrder() {
    if (!R) return;
    var rd = R.d;
    var failed = !!(R.missed || R.timeout);
    el.o_tag.textContent = failed ? '주문 실패' : R.done ? '서빙 완료' : (ORDER_KIND[rd.k] || '주문');
    if (el.order) el.order.setAttribute('data-state', failed ? 'missed' : R.done ? 'done' : 'play');
    el.o_ask2.textContent = rd.ask || '';
    el.o_ex.textContent = rd.ex || '';
    /* 긴 식은 말줄임으로 자르지 않고 단계별로 줄여 전부 보인다 */
    var exLen = String(rd.ex || '').length;
    el.o_ex.className = 'o-ex' + (rd.wide ? ' small' : (exLen > 26 ? ' len-l' : (exLen > 17 ? ' len-m' : '')));
    el.o_aim.className = 'o-aim on' + (failed ? ' missed' : R.done ? ' done' : '');
    el.o_aim.innerHTML = R.done
      ? '<i>→</i><b>' + esc(rd.out) + '</b>'
      : failed
        ? '<i>정답은</i><b>' + esc(rd.out) + '</b>'
        : esc(ORDER_GOAL[rd.k] || '');
    var hint = rd.k === 'pick'
      ? '오답 담으면 최대 −40점 · 정답 놓치면 주문 실패'
      : (rd.k === 'merge' ? '끌어다 붙이기 · 순서는 자유 · 탭 두 번·숫자키도 돼요' : scaleHint());
    el.prompt.textContent = hint;
    syncCanvasLabel();
  }

  /* scale 진행 안내 — x만 남기기까지 몇 단계인지 항상 숫자로 보여준다 */
  function scaleRemain() {
    if (!R || R.d.k !== 'scale') return 0;
    return Math.max(0, scaleSteps().length - R.step);
  }
  function scaleHint() {
    var left = scaleRemain();
    if (left <= 0) return '균형 회복! x만 남았어요';
    /* 방금 한 연산을 문구에 남겨 '양변에 뭘 했는지'와 남은 단계를 함께 읽는다 */
    var did = R.lastOp ? ('양변에 ' + R.lastOp + ' 완료 · ') : '양쪽 접시에 똑같이 얹어요 · ';
    if (left === 1) return did + '마지막 1단계!';
    return did + 'x까지 ' + left + '단계 남음';
  }
  function syncScalePrompt() {
    if (R && R.d.k === 'scale' && el.prompt) el.prompt.textContent = scaleHint();
    syncCanvasLabel();
  }
  /* 캔버스 그림 대신 읽어 줄 설명 — 주문과 지금 고를 수 있는 보기를 함께 알린다.
     merge·scale은 숫자 키 순서(mergeKeyList·beltKeyList)와 같은 순서로 나열하고,
     pick은 벨트 순서가 계속 바뀌므로 보기 목록만 알린다. */
  function syncCanvasLabel() {
    if (!el.cv || !R) return;
    var rd = R.d, opts = '';
    if (rd.k === 'merge') {
      opts = ' 항: ' + mergeKeyList().map(function (t, i) { return (i + 1) + '번 ' + t.label; }).join(', ')
        + '. 숫자 키 두 번으로 같은 항끼리 붙여요.';
    } else if (rd.k === 'scale') {
      opts = ' 연산 칩: ' + beltKeyList().map(function (t, i) { return (i + 1) + '번 ' + t.label; }).join(', ')
        + '. 숫자 키로 양변에 얹어요.';
    } else {
      opts = ' 보기: ' + R.belt.map(function (t) { return t.label; }).join(', ')
        + '. 벨트를 지나는 정답 칩만 탭하거나, 보이는 칩 왼쪽부터 숫자 키로 담아요.';
    }
    var label = '수식 공방 게임 화면. 주문: ' + (rd.ask || '') + ' ' + (rd.ex || '') + '.' + opts;
    if (el.cv.getAttribute('aria-label') !== label) el.cv.setAttribute('aria-label', label);
  }

  /* =====================================================================
     입력
     ===================================================================== */
  function canvasPoint(e) {
    var r = el.cv.getBoundingClientRect();
    if (!r.width || !r.height) {
      /* 크기를 못 재는 순간(화면 전환 중)에 NaN 좌표가 칩 위치를 오염시키지 않게 */
      return (R && R.drag) ? { x: R.drag.px, y: R.drag.py } : { x: -9999, y: -9999 };
    }
    return { x: (e.clientX - r.left) * (view.w / r.width), y: (e.clientY - r.top) * (view.h / r.height) };
  }

  /* 히트 판정 — 확장 영역이 겹치면 중심이 가장 가까운 칩을 고른다.
     pad는 터치에서 넓혀 손가락 오차를 흡수한다(보이는 칩 크기는 그대로).
     pick 칩은 움직이는 표적이라 탭 여유를 조금 더 준다.
     벨트 칩은 chipActionable인 것만 잡힌다 — 진입 예고로 살짝 내민
     칩은 pad가 화면 가장자리까지 닿아도 잡히지 않고, 퇴장 꼬리는
     보이는 부분만큼 마지막 탭이 먹는다(배지·키와 같은 기준). */
  function hit(px, py, pad) {
    if (!R) return null;
    var slop = pad === undefined ? 4 : pad;
    var list = [];
    if (R.d.k === 'merge') list = R.tokens.filter(function (t) { return t.state === 'bench'; });
    else list = R.belt.concat(R.chips).filter(function (c) { return chipActionable(c, view.w); });
    var best = null, bestD = Infinity;
    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      var padX = Math.max(slop, (R.d.k === 'pick') ? 7 : 4);
      var padY = Math.max(slop, (R.d.k === 'pick') ? 9 : 4);
      var dx = Math.abs(px - t.x), dy = Math.abs(py - t.y);
      if (dx <= t.w / 2 + padX && dy <= t.h / 2 + padY) {
        var d = (dx / Math.max(1, t.w)) * (dx / Math.max(1, t.w))
              + (dy / Math.max(1, t.h)) * (dy / Math.max(1, t.h));
        if (d < bestD) { bestD = d; best = t; }
      }
    }
    return best;
  }

  function onDown(e) {
    if (screen !== 'play' || !R || R.done || paused || startBanActive()) return; /* 시작 배너 준비 시간에는 입력을 받지 않는다 */
    if (e.pointerType === 'mouse' && e.button !== 0) return; /* 우클릭·가운데 클릭으로 칩을 담지 않는다 */
    if (e.pointerType === 'touch' && ((e.width || 0) > 52 || (e.height || 0) > 52)) return; /* 손바닥 접촉 무시 */
    if (R.mergeDoneScheduled || R.mergeLock) return; /* 완성 대기·틀린 합체 반동 중에는 입력 잠금 */
    if (R.drag) {
      /* 멀티터치: 한 손으로 항을 잡은 채 다른 손가락으로 짝 항을 탭하면 합체.
         드래그를 빼앗지는 않고, 탭이 짧고 제자리일 때만 onUp에서 확정한다. */
      if (R.d.k === 'merge' && e.pointerId !== R.drag.pid && !R.drag.alt) {
        var ap = canvasPoint(e);
        var at = hit(ap.x, ap.y, e.pointerType === 'touch' ? 12 : 6);
        if (at && at !== R.drag.t && at.state === 'bench') {
          R.drag.alt = { pid: e.pointerId, t: at, x: ap.x, y: ap.y, at: e.timeStamp || 0 };
          try { el.cv.setPointerCapture(e.pointerId); } catch (err) {}
          e.preventDefault();
        }
      }
      return;
    }
    SFX.unlock();
    var p = canvasPoint(e);
    var t = hit(p.x, p.y, e.pointerType === 'touch' ? 12 : (e.pointerType === 'pen' ? 8 : 6));
    if (!t) { R.sel = null; return; }
    if (R.d.k === 'merge' || R.d.k === 'scale') {
      /* scale 칩도 직접 끌어 양쪽 접시에 얹을 수 있다. 거의 안 움직이고 놓으면 탭으로 판정한다.
         식는 중(cool)이거나 칩이 접시로 날아가는 중이면 새로 잡지 않는다. */
      if (R.d.k === 'scale' && (t.cool > 0 || R.bullets.length || R.step >= R.d.steps.length)) return;
      /* merge는 tx/ty(목표)로 스프링 추종한다 — onMove가 항을 순간이동시키면
         속도·기울기·잔상이 없어 '붙어 다니는 종이'로 느껴진다(updateMergeDrag). */
      coachEvent(); /* 항·칩을 잡아 본 것 자체가 조작 단계의 실습이다 */
      R.drag = { t: t, pid: e.pointerId, x: p.x, y: p.y, px: p.x, py: p.y, moved: 0, ox: t.x, oy: t.y, dx: t.x - p.x, dy: t.y - p.y, overPan: null, near: 0,
        tx: t.x, ty: t.y, vx: 0, vy: 0, rawX: t.x, rawY: t.y, lastT: e.timeStamp || 0, snapT: 0, lift: 0, tilt: 0, nearK: 0, targetId: null, armedT: 0, trail: [], trailT: 0, alt: null, tapSlop: e.pointerType === 'touch' ? 17 : 10 };
      t.state = 'drag';
      t.alpha = 1;
      SFX.play('grab');
      try { el.cv.setPointerCapture(e.pointerId); } catch (err) {}
    } else {
      act(t);
    }
    e.preventDefault();
  }

  function onMove(e) {
    if (!R || !R.drag || e.pointerId !== R.drag.pid) return;
    var p = canvasPoint(e);
    var d = R.drag;
    d.moved = Math.max(d.moved, Math.abs(p.x - d.x) + Math.abs(p.y - d.y));
    d.px = p.x; d.py = p.y;
    if (R.d.k === 'scale') {
      /* 잡은 지점 오프셋을 이동하며 서서히 없앤다 — 접시에 닿을 즈음엔
         칩 중심 = 손가락이라 하이라이트와 실제 판정이 어긋나지 않는다.
         rawX/rawY가 판정용 실제 위치, 칩 본체는 refreshDragPan의 자석
         흡착만큼 접시 쪽으로 끌려가 보인다(판정은 raw 기준이라 흡착이
         판정을 스스로 강화하지 않는다). 속도(vx·vy)는 칩 기울기(lean)에 쓴다. */
      var grip = clamp(1 - d.moved / 110, 0, 1);
      var nrx = p.x + (d.dx || 0) * grip, nry = p.y + (d.dy || 0) * grip;
      var nowT = e.timeStamp || 0;
      if (d.lastT && nowT > d.lastT) {
        var idt = Math.max(1, nowT - d.lastT) / 1000;
        d.vx = (d.vx || 0) * 0.55 + ((nrx - d.rawX) / idt) * 0.45;
        d.vy = (d.vy || 0) * 0.55 + ((nry - d.rawY) / idt) * 0.45;
      }
      d.lastT = nowT;
      d.rawX = nrx; d.rawY = nry;
      d.t.x = nrx; d.t.y = nry;
      refreshDragPan();
    } else {
      /* merge: 잡은 오프셋을 이동하며 없애 항 중심이 손가락으로 모인다(scale과 동일).
         실제 위치는 update의 스프링이 따라오고, 여기서는 목표만 갱신한다.
         화면 밖으로 끌고 나가 항을 잃지 않게 목표를 캔버스 안에 가둔다. */
      var gripM = clamp(1 - d.moved / 95, 0, 1);
      d.tx = clamp(p.x + (d.dx || 0) * gripM, d.t.w * 0.32, Math.max(d.t.w * 0.32, view.w - d.t.w * 0.32));
      d.ty = clamp(p.y + (d.dy || 0) * gripM, d.t.h * 0.45, Math.max(d.t.h * 0.45, view.h - d.t.h * 0.45));
      if (RM) { d.t.x = d.tx; d.t.y = d.ty; }
    }
    e.preventDefault();
  }

  function onUp(e) {
    if (!R || !R.drag) return;
    /* pointercancel·lostpointercapture 경로에서도 캡처가 남지 않게 직접 해제한다 */
    try { if (el.cv.hasPointerCapture && el.cv.hasPointerCapture(e.pointerId)) el.cv.releasePointerCapture(e.pointerId); } catch (err) {}
    if (R.drag.alt && e.pointerId === R.drag.alt.pid) {
      var alt = R.drag.alt; R.drag.alt = null;
      var ap2 = canvasPoint(e);
      var altMoved = Math.abs(ap2.x - alt.x) + Math.abs(ap2.y - alt.y);
      var altDur = (e.timeStamp || 0) - alt.at;
      if (e.type !== 'pointercancel' && e.type !== 'lostpointercapture' && altMoved <= 17 && altDur <= 450
          && alt.t.state === 'bench' && R.drag.t.state === 'drag') {
        var dragT = R.drag.t; R.drag = null; R.sel = null;
        tryMerge(dragT, alt.t);
      }
      e.preventDefault();
      return;
    }
    if (e.pointerId !== R.drag.pid) return;
    var d = R.drag;
    R.drag = null;
    var t = d.t;
    var cancelled = (e.type === 'pointercancel' || e.type === 'lostpointercapture');

    if (R.d.k === 'scale') {
      if (cancelled) { returnScaleChip(t, 'cancel'); e.preventDefault(); return; }
      if (d.moved <= (d.tapSlop || 10)) {
        /* 탭 유지 — 벨트 자리로 되돌린 뒤 기존 탭 판정을 그대로 쓴다 */
        t.state = 'belt'; t.x = d.ox; t.y = d.oy;
        act(t);
      } else {
        /* 놓는 순간 마지막으로 한 번 더 재되, 하이라이트와 같은 함수·같은
           히스테리시스를 써서 '켜졌는데 안 들어감'이 없게 한다 */
        refreshDragPan(d);
        if (d.overPan !== null && d.overPan !== undefined) {
          dropScaleChip(t, d.overPan);
        } else {
          /* 접시 밖 — 벌점 없이 벨트로 튕겨 돌아간다 */
          coachEvent(); /* 접시 밖에 놓아 벌점 없이 돌아오는 것도 배울 규칙이다 */
          addText(t.x, t.y - t.h * 0.8, '양쪽 접시에 얹어 보세요', '#4e637e', 14);
          ringFx(t.x, t.y, 8, 36, 'rgba(125,141,166,0.8)');
          returnScaleChip(t, 'miss');
        }
      }
      e.preventDefault();
      return;
    }

    if (cancelled) { startBounce(t, 0, 0, 'cancel'); e.preventDefault(); return; }
    /* 스프링이 뒤처진 만큼은 손가락 의도 쪽으로 당겨 판정한다 —
       빠르게 끌어다 놓았는데 항이 아직 안 와서 빗나가는 일이 없게. */
    if (!RM && d.tx !== undefined) { t.x += (d.tx - t.x) * 0.88; t.y += (d.ty - t.y) * 0.88; }
    /* 놓은 자리에 다른 항이 있는가 — 드래그 중 미리보기와 같은 판정·히스테리시스를 쓴다 */
    var other = mergeTarget(t, d.targetId);
    if (other) { tryMerge(t, other); e.preventDefault(); return; }
    if (d.moved <= (d.tapSlop || 10)) {
      t.state = 'bench'; t.x = t.hx; t.y = t.hy;
      /* 탭 두 번 폴백 */
      if (R.sel && R.sel !== t) { tryMerge(R.sel, t); R.sel = null; }
      else { R.sel = (R.sel === t ? null : t); if (R.sel) { SFX.play('grab'); coachEvent(); } }
    } else {
      /* 빈 곳에 놓으면 제자리로 튕겨 돌아간다 (벌점 없음) */
      coachEvent();
      R.sel = null;
      startBounce(t, 0, 0, 'miss');
    }
    e.preventDefault();
  }

  /* --- scale 접시 좌표 (art.js A.scale와 같은 기하) ---
     판정 타원과 하이라이트 타원은 panRadii() 하나를 공유한다 —
     보이는 초록 테두리가 곧 들어가는 범위다(켜진 뒤에는 경계
     깜빡임을 막는 히스테리시스만큼만 살짝 더 버틴다).
     예전엔 판정(rx .216w·ry .17w)이 그림보다 훨씬 커서 접시에서
     한참 떨어져도 들어가고, 반대로 잡은 오프셋 때문에 손가락은
     접시 위인데 칩 중심이 벗어나 안 들어가는 일이 있었다. */
  function panCenters() {
    if (!R || !R.scale) return null;
    var sc = R.scale, beam = sc.w * 0.46, tilt = sc.tilt || 0;
    var chain = sc.w * 0.115, dipY = sc.dipY || 0;
    return [
      { x: sc.x - beam * Math.cos(tilt), y: sc.y - beam * Math.sin(tilt) + chain + dipY, side: -1 },
      { x: sc.x + beam * Math.cos(tilt), y: sc.y + beam * Math.sin(tilt) + chain + dipY, side: 1 }
    ];
  }
  function panRadii() {
    var w = R && R.scale ? R.scale.w : 240;
    return { rx: Math.max(48, w * 0.185), ry: Math.max(40, w * 0.115) };
  }
  /* 가장 가까운 접시까지의 정규화 거리(1 = 테두리) */
  function panNear(x, y) {
    var pans = panCenters();
    if (!pans) return null;
    var r = panRadii(), best = null;
    for (var i = 0; i < pans.length; i++) {
      var dx = (x - pans[i].x) / r.rx, dy = (y - pans[i].y) / r.ry;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (!best || d < best.d) best = { side: pans[i].side, d: d };
    }
    return best;
  }
  /* stickySide: 이미 켜진 접시는 18% 더 벗어나야 꺼진다(경계 깜빡임 방지) */
  function panAt(x, y, stickySide) {
    var near = panNear(x, y);
    if (!near) return null;
    var lim = (stickySide !== null && stickySide !== undefined && near.side === stickySide) ? 1.18 : 1;
    return near.d <= lim ? near.side : null;
  }
  /* 드래그 하이라이트·근접도를 한곳에서 갱신 — onMove뿐 아니라 매 프레임
     불러서, 손가락을 멈춘 채 저울이 기울어 접시가 움직여도 따라간다 */
  function refreshDragPan(drag) {
    var d = drag || (R && R.drag);
    if (!d || !R || R.d.k !== 'scale') return;
    var rx = d.rawX !== undefined ? d.rawX : d.t.x;
    var ry = d.rawY !== undefined ? d.rawY : d.t.y;
    var near = panNear(rx, ry);
    var prevOver = d.overPan;
    d.overPan = panAt(rx, ry, d.overPan);
    d.near = near ? clamp(1.7 - near.d, 0, 1) : 0;
    d.nearSide = near ? near.side : null;
    /* 접시에 올라타는 순간 한 번만 '톡' — 소리·링·고스트 팝(snapT)이
       같은 프레임에 터져 착지 자리가 손에 느껴진다. 빠져나갈 때는
       조용히(경계에서 소리가 반복되지 않게 히스테리시스가 지킨다). */
    if (d.overPan !== null && d.overPan !== undefined && prevOver !== d.overPan) {
      d.snapT = RM ? 0 : 1; /* RM에서는 팝 없이 소리·링만 */
      var pans0 = panCenters() || [];
      for (var pi = 0; pi < pans0.length; pi++) {
        if (pans0[pi].side === d.overPan) {
          ringFx(pans0[pi].x, pans0[pi].y, 8, panRadii().rx * 1.05, 'rgba(31,157,99,0.85)');
        }
      }
      SFX.play('panHover'); /* 합체 스냅과 구분되는 작은 톡 */
    }
    /* 자석 흡착 — 올라타면 칩 본체가 고스트 자리 쪽으로 45% 끌려가고,
       가까워지는 동안에도 살짝 당겨져 '빨려 들어간다'는 손맛을 준다 */
    var pans = panCenters();
    if (pans && R.scale) {
      var target = null, mag = 0;
      if (d.overPan !== null && d.overPan !== undefined) {
        target = pans[d.overPan < 0 ? 0 : 1]; mag = RM ? 0.25 : 0.45;
      } else if (d.near > 0.55 && d.nearSide !== null && d.nearSide !== undefined) {
        target = pans[d.nearSide < 0 ? 0 : 1];
        mag = RM ? 0 : (d.near - 0.55) * 0.38;
      }
      if (target && mag > 0) {
        d.t.x = rx + (target.x - rx) * mag;
        d.t.y = ry + ((target.y - R.scale.w * 0.055) - ry) * mag;
      } else { d.t.x = rx; d.t.y = ry; }
    }
  }
  /* 정답 칩 발사 공통(드래그 착지·탭·키보드) — 한 칩이 양쪽으로 갈라져
     날아가는 3박자(분리→비행→호버 후 착지) 타임라인을 탄다.
     인내심은 비행 중 멈추므로(patienceHold 'fly') 길어져도 팁은 안 깎인다. */
  function launchScaleChip(it, side) {
    coachEvent();
    run.attempts++;
    it.sx = it.x; it.sy = it.y;
    it.state = 'gone';
    var nx = scaleNext().filter(function(n){return n.step.op===it.label;})[0] || {pathIdx:0, step:R.d.steps[R.step]}; R.pathIdx = nx.pathIdx; R.bullets.push({ chip: it, t: 0, pan: true, side: side || 0, step: nx.step, dur: RM ? 0.20 : 0.46 });
    SFX.play('bullet', { dur: RM ? 0.20 : 0.46 }); /* 분리→비행→호버 타임라인 동기 */
  }
  /* 칩 복귀 — 종류별로 다르게: wrong은 흔들리며 튕겨 돌아가고,
     miss는 부드럽게, cancel은 빠르게. 거리 비례 시간이라 먼 곳에서
     놓아도 순간이동처럼 보이지 않는다 */
  function returnScaleChip(it, kind) {
    var G = R.G || geom();
    kind = kind || 'miss';
    var tx = it.off * G.W + it.w * 0.5;
    var ty = G.beltY + (G.lanes === 2 && it.lane ? G.laneGap : (G.lanes === 2 ? -G.laneGap : 0));
    var dist = Math.hypot(tx - it.x, ty - it.y);
    it.state = 'return';
    it.alpha = it.cool > 0 ? 0.55 : 1;
    it.ret = {
      fx: it.x, fy: it.y, t: 0, tx: tx, ty: ty, kind: kind,
      dur: kind === 'cancel' ? 0.30 : clamp(dist / 850, 0.34, 0.60),
      hop: kind === 'wrong' ? 10 : (kind === 'miss' ? 24 : 14)
    };
  }
  /* 틀린 칩 공통 처리(드래그·탭·키보드) — 양쪽 접시가 거부하듯
     붉게 깜빡이고 저울이 반대쪽으로 살짝 밀렸다가 균형을 되찾는다.
     오답 카드가 떠 있는 동안은 paused라 연출이 멈춰 있다가,
     재개되는 순간 칩 복귀와 함께 재생된다 */
  function wrongScaleChip(it, side, fromDrag) {
    coachEvent();
    run.attempts++;
    it.cool = 1.4;
    it.wrongT = 0.95;
    if (R.scale) {
      R.scale.reject = 1;
      R.scale.quietSettle = true; /* 거부 후 균형 회복은 축하 소리 없이 조용히 */
      R.scale.wasTilt = true;
      if (!RM) R.scale.tiltV = (R.scale.tiltV || 0) - (side || (it.x < R.scale.x ? -1 : 1)) * 0.65;
      if (side) {
        var rp = (panCenters() || [])[side < 0 ? 0 : 1];
        if (rp) ringFx(rp.x, rp.y, 8, panRadii().rx * 1.05, 'rgba(226,87,111,0.85)');
      }
    }
    var need = scaleNext().map(function(n){return n.step.op;}).join(' 또는 ');
    /* 저울 오답은 칩이 남아 재시도할 수 있어 pick(최대 −40)의 절반인 최대 −20점.
       예전엔 점수 페널티가 없어 보기 4개를 차례로 찍어도 공짜였다.
       카드 문구도 명목 −20이 아니라 실제 차감액으로 쓴다(0점 바닥). */
    var cutS = scorePenalty(it.x, it.y - it.h * 0.78, 20);
    badHit(scaleCode(it.label, need), it.label, need, penaltyClause(cutS, 20) + '.');
    if (fromDrag) returnScaleChip(it, 'wrong');
  }
  function dropScaleChip(it, side) {
    if (R.bullets.length || R.step >= R.d.steps.length) { returnScaleChip(it, 'cancel'); return; }
    if (it.ok) {
      /* 한 칩이 양쪽 접시에 똑같이 얹힌다 — 어느 쪽에 놓았는지는
         착지 때 저울이 미는 방향으로만 남는다 */
      launchScaleChip(it, side || 0);
    } else {
      wrongScaleChip(it, side, true);
    }
  }

  /* ------------------------------------------------------------- 키보드 */
  /* 영역 E — 칩 진입/퇴장과 배지·키·터치의 동기.
     예전에는 칩이 1px만 걸쳐도 번호를 받았고, 배지는 화면 안쪽으로
     clamp돼 본체가 거의 안 보이는데 숫자만 가장자리에 떠 있었다
     (진입 예고 알약과도 겹쳤다). 이제 하나의 판정을 공유한다.
     · 진입(오른쪽): 본체의 45% 이상 들어와 라벨 앞부분을 읽을 수
       있을 때부터 배지·숫자 키·터치가 함께 켜진다. 그전의 살짝
       내민 모습은 예고일 뿐이라, 가장자리를 눌러 읽지 못한 칩을
       찍어 −40점을 맞는 일도 없다.
     · 퇴장(왼쪽): 이미 읽은 칩이라 꼬리 22%가 남아 있는 동안은
       마지막 기회로 키·터치를 유지한다. 배지는 clamp하지 않고
       칩 모서리에 붙은 채 본체와 함께 화면 밖으로 미끄러져 나간다.
     배지 위치도 본체에 고정한다(drawKeyBadge) — 배지만 따로
     화면 안에 붙잡아 두지 않는다. */
  var CHIP_ENTER_FRAC = 0.45;
  var CHIP_EXIT_FRAC = 0.22;
  function chipVisibleFrac(it, W) {
    if (!it || !(it.w > 0) || !(W > 0)) return 0;
    var l = Math.max(0, it.x - it.w / 2);
    var r = Math.min(W, it.x + it.w / 2);
    return clamp((r - l) / it.w, 0, 1);
  }
  function chipEntering(it, W) { return !!it && it.x + it.w / 2 > W; }
  function chipActionable(it, W) {
    if (!it || it.state !== 'belt') return false;
    var f = chipVisibleFrac(it, W) + 1e-9; /* 경계값 부동소수 오차 흡수 */
    return chipEntering(it, W) ? f >= CHIP_ENTER_FRAC : f >= CHIP_EXIT_FRAC;
  }
  /* 배지 등장 진행도 0~1 — 켜지는 순간(45%)부터 60%까지 본체 위에서
     자라난다. 키·터치는 45%부터 이미 먹으므로, 배지가 작게 시작해도
     '눌리는데 배지가 없다'는 구간은 한 프레임뿐이다. 퇴장 쪽은 1
     (모서리와 함께 그대로 빠져나간다). */
  function chipBadgeReveal(it, W) {
    if (RM || !chipEntering(it, W)) return 1;
    var p = clamp((chipVisibleFrac(it, W) - CHIP_ENTER_FRAC) / 0.15, 0, 1);
    return p * p * (3 - 2 * p);
  }

  /* 숫자 키 1~4가 가리키는 벨트 칩 — 지금 실제로 고를 수 있는 칩만
     왼쪽부터 센다(chipActionable). keyAct와 drawBelt의 숫자 배지가
     이 목록 하나를 공유하므로, 칩이 움직여 순서가 바뀌어도 배지
     숫자와 실제 키 대응이 항상 일치한다. */
  function beltKeyList() {
    if (!R || (R.d.k !== 'pick' && R.d.k !== 'scale')) return [];
    var src = R.d.k === 'pick' ? R.belt : R.chips;
    return src.filter(function (c) { return chipActionable(c, view.w); })
      .sort(function (a, b) { return a.x - b.x; });
  }
  function keyAct(n) {
    if (!R || R.done || paused || R.mergeDoneScheduled || startBanActive()) return;
    if (R.d.k === 'merge') {
      if (R.drag || R.mergeLock) return; /* 끌어다 놓는·반동 중에는 키로 끼어들지 않는다 */
      var tk = mergeKeyList()[n];
      if (!tk || tk.state !== 'bench') return; /* 튕겨 돌아가는·막 생긴 항은 잠깐 뒤에 */
      if (R.sel && R.sel !== tk) { tryMerge(R.sel, tk); R.sel = null; }
      else { R.sel = (R.sel === tk ? null : tk); if (R.sel) { SFX.play('grab'); coachEvent(); } }
    } else {
      var it = beltKeyList()[n];
      if (it) act(it);
    }
  }

  /* =====================================================================
     판정
     ===================================================================== */

  /* --- pick/scale 칩 누르기 --- */
  function act(it) {
    if (R.d.k === 'pick') {
      if (it.state !== 'belt' || R.pickReject) return;
      /* 정답이 이미 날아가는 중이면 라운드는 결정됐다 — 그 사이 오답을 담아
         하트·콤보·팁이 깎이는 일이 없게 한다(scale 탄환 중 잠금과 동일) */
      for (var fi = 0; fi < R.belt.length; fi++) if (R.belt[fi].state === 'fly') return;
      /* 아직 읽을 만큼 들어오지 않았거나 꼬리까지 떠난 칩은 담을 수 없다
         (배지·키·터치와 같은 chipActionable 기준) */
      if (!chipActionable(it, view.w)) return;
      R.tries++;
      run.attempts++;
      coachEvent(); /* 정답이든 오답이든 담아 본 순간이 실습이다 */
      if (it.ok) {
        /* 담는 순간 — 집어 올린 빈자리 잔상을 남기고, 링·반짝임·'담기 ✓'가
           같은 프레임에 터져 손끝 판정이 몸으로 느껴진다. 비행 시간은
           거리 비례(가까우면 짧고 멀면 길게)라 출구 직전 담기는 빠르고,
           오른쪽 끝에서 담으면 포물선이 길게 그려진다. 인내심은 비행 중
           멈추므로(patienceHold 'fly') 길어져도 팁은 안 깎인다. */
        it.state = 'fly';
        it.flyT = 0;
        it.sx = it.x; it.sy = it.y;
        var tg0 = S.boss ? bossAnchor() : geom().oven;
        var dist0 = Math.hypot(tg0.x - it.x, tg0.y - it.y);
        it.flyDur = RM ? 0.22 : clamp(dist0 / 1500, 0.40, 0.60);
        it.flyTrail = []; it.trailT = 0; it.ovenPlayed = false;
        it.flyRot = 0; it.flySx = 1; it.flySy = 1; it.flyK = 0;
        R.pickGhost = { x: it.x, y: it.y, w: it.w, h: it.h, label: it.label, size: it.size, t: 0 };
        ringFx(it.x, it.y, it.h * 0.35, it.w * 0.74, 'rgba(31,157,99,0.85)');
        if (!RM) burst(it.x, it.y, 10, ['#ffd166', '#8fd8c9', '#fff3c4'], 0.75);
        addText(it.x, it.y - it.h * 0.98, '담기 ✓', '#1f9d63', 16);
        SFX.play('grab', { n: 2, fly: 0.42 }); /* 정답 담기는 한 음 높게 — 집기 소리와 구분 */
        /* 콤보는 '한 주문을 정확히 서빙했을 때' 오른다 — serve()에서 센다 */
      } else {
        /* 오답을 담으면 그 칩은 바로 사라지지 않는다 — 벨트·인내심·타임어택
           시계를 0.44초 멈춘 채 칩이 떨며 붉은 ✕가 찍히고 아래로 버려진
           뒤에야 오답 카드가 열린다(update의 pickReject). 예전엔 칩이 같은
           프레임에 사라지고 카드 뒤 연출이 얼어붙어 '무엇을 잘못 담았는지'가
           손에 남지 않았다. 차감액은 담은 순간 확정해 카드 문구와 맞춘다. */
        R.passStreak = 0; /* 흘려보내기 연속은 여기서 끊긴다 */
        R.passFx = null;
        it.state = 'reject';
        it.passed = true;
        it.rejT = 0; it.rejK = 0; it.rejX = it.x; it.rejY = it.y;
        var cutP = scorePenalty(it.x, it.y - it.h * 0.78, 40);
        burst(it.x, it.y, 8, ['#ff8fa3', '#ffd0d9'], 0.8);
        ringFx(it.x, it.y, it.h * 0.35, it.w * 0.70, 'rgba(226,87,111,0.85)');
        R.pickReject = { it: it, t: 0, dur: RM ? 0.18 : 0.44, code: it.code, label: it.label, cut: cutP };
        SFX.play('bounce'); /* 거절 반동 — 오답 선율은 카드와 함께 badHit에서 */
        syncHud();
      }
    } else if (R.d.k === 'scale') {
      if (it.cool > 0 || R.bullets.length || R.step >= R.d.steps.length) return;
      /* 벨트 자리에서 고르는 경우만 진입/퇴장 기준을 적용한다.
         탭으로 되돌린 칩은 잡을 때 이미 기준을 통과한 자리다. */
      if (it.state === 'belt' && !chipActionable(it, view.w)) return;
      if (it.ok) {
        launchScaleChip(it, R.scale && it.x < R.scale.x ? -1 : 1);
      } else {
        wrongScaleChip(it, 0, false);
      }
    }
  }

  function scaleCode(chip, need) {
    /* 칩과 필요한 연산을 비교해 오개념 코드를 고른다.
       예전에는 앞에 붙은 '−'를 rest에서만 찾아(−2가 neg=false로 읽힘)
       x+2=7에 +2를 고른 '부호 실수'가 늘 '역연산이 아닌 연산'으로,
       ×·÷ 대신 +·−를 고른 경우까지 '역연산'으로 묶였다. 이제는
         · 같은 수의 부호만 반대(+2 ↔ −2, ÷2 ↔ ÷(−2)) → sign-flip(이항할 때 부호)
         · 같은 계산의 방향이 반대(×2 ↔ ÷2)            → wrong-inverse(역연산)
         · 더하기·빼기와 곱하기·나누기를 섞어 고른 경우 → wrong-op(x를 남기는 연산이 아님)
       로 나눈다. */
    function info(s) {
      s = String(s);
      var sym = s.charAt(0);
      var rest = s.slice(1);
      var neg = /[−-]/.test(s); /* 앞 부호까지 포함해 −를 찾는다 */
      var num = (rest.match(/\d+/) || [null])[0];
      var hasX = /x/.test(rest);
      var addsub = /^[+−-]/.test(s);
      var muldiv = /^[×÷*\/]/.test(s);
      return { sym: sym, neg: neg, num: num, hasX: hasX, addsub: addsub, muldiv: muldiv };
    }
    var a = info(chip), b = info(need);
    if (a.hasX || b.hasX) {
      /* 문자항에 +x 대신 −x 를 쓴 경우는 '이항할 때 부호를 바꾸지 않음'으로 읽는다
         (예: 4x+1=x+10 에서 −x 대신 +x) */
      if (a.hasX && b.hasX && a.addsub && b.addsub && a.sym !== b.sym) return 'sign-flip';
      return 'wrong-op';
    }
    if (a.addsub && b.addsub) {
      if (a.num && b.num && a.num === b.num) return a.neg !== b.neg ? 'sign-flip' : 'wrong-op';
      return 'wrong-op';
    }
    if (a.muldiv && b.muldiv) {
      if (a.sym !== b.sym) return 'wrong-inverse';
      if (a.num && b.num && a.num === b.num && a.neg !== b.neg) return 'sign-flip';
      return 'wrong-op';
    }
    return 'wrong-op';
  }

  /* --- merge 시도 ---
     자유 합체: 정해진 짝/순서가 없다. 항을 파싱해 문자 부분이 같으면 계수를
     직접 더하고, 괄호는 앞의 수(곱하는 수)와 붙을 때만 분배해 푼다.
     틀린 합체는 두 항이 튕겨 돌아가며 오개념 피드백을 받는다. */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function rat(n, d) {
    d = d || 1;
    if (d < 0) { n = -n; d = -d; }
    var g = gcd(n, d);
    return { n: n / g, d: d / g };
  }
  function ratAdd(a, b) { return rat(a.n * b.d + b.n * a.d, a.d * b.d); }
  function ratMul(a, b) { return rat(a.n * b.n, a.d * b.d); }

  /* 항 하나 파싱 → {coef:{n,d}, v:'x'|''} · 괄호 → {paren:[항...]} · x² → {pow:'x', coef} */
  function parseTerm(label) {
    var s = String(label).replace(/\s+/g, '').replace(/−/g, '-');
    if (s === '-' || s === '+') return { coef: rat(s === '-' ? -1 : 1), v: '' };
    if (s.charAt(0) === '(' && s.charAt(s.length - 1) === ')') {
      var inner = s.slice(1, -1).match(/[+-]?[^+-]+/g) || [];
      return { paren: inner.map(parseTerm) };
    }
    var m;
    if ((m = /^([+-]?\d*)([a-z])²$/.exec(s))) {
      return { pow: m[2], coef: rat(m[1] === '' || m[1] === '+' ? 1 : (m[1] === '-' ? -1 : parseInt(m[1], 10))) };
    }
    if ((m = /^([+-]?)([a-z])\/(\d+)$/.exec(s))) {          /* x/2, -x/2 */
      return { coef: rat(m[1] === '-' ? -1 : 1, parseInt(m[3], 10)), v: m[2] };
    }
    if ((m = /^([+-]?\d+)\/(\d+)([a-z])?$/.exec(s))) {      /* 1/2, 3/2x */
      return { coef: rat(parseInt(m[1], 10), parseInt(m[2], 10)), v: m[3] || '' };
    }
    if ((m = /^([+-]?\d*)([a-z])?$/.exec(s)) && s !== '') { /* 2x, -x, 3, -2 */
      var c = m[1] === '' || m[1] === '+' ? 1 : (m[1] === '-' ? -1 : parseInt(m[1], 10));
      return { coef: rat(c), v: m[2] || '' };
    }
    return null;
  }

  function formatTerm(coef, v) {
    if (coef.n === 0) return '0';
    var sign = coef.n < 0 ? '−' : '';
    var an = Math.abs(coef.n);
    if (!v) return coef.d === 1 ? sign + an : sign + an + '/' + coef.d;
    if (coef.d === 1) {
      if (an === 1) return sign + v;
      return sign + an + v;
    }
    /* 분수 계수는 x/2 꼴로 — 1/2x로 쓰면 분모가 2x로 읽힌다 */
    return sign + (an === 1 ? v : an + v) + '/' + coef.d;
  }

  /* 합체 계획: 가능하면 {ok:true, outs:[라벨...]} (outs가 비면 0이 되어 사라짐),
     불가능하면 {ok:false, code, note} 오개념 피드백 */
  function mergePlan(a, b) {
    var pa = parseTerm(a.label), pb = parseTerm(b.label);
    if (!pa || !pb) return { ok: false, code: 'diff-term', note: '문자 부분이 같은 항끼리만 합칠 수 있어요.' };

    /* 괄호·곱하는 수 */
    var aPar = !!pa.paren, bPar = !!pb.paren;
    var aFac = a.kind === 'factor', bFac = b.kind === 'factor';
    if (aPar || bPar || aFac || bFac) {
      var fac = aFac ? a : (bFac ? b : null);
      var par = aPar ? a : (bPar ? b : null);
      if (fac && par && fac.link && fac.link === par.link) {
        var fc = parseTerm(fac.label).coef;
        var outs = parseTerm(par.label).paren.map(function (t) {
          return formatTerm(ratMul(fc, t.coef), t.v);
        }).filter(function (lab) { return lab !== '0'; });
        return { ok: true, outs: outs };
      }
      if ((a.label === '−' || a.label === '-') || (b.label === '−' || b.label === '-')) {
        return { ok: false, code: 'minus-paren', note: '괄호 앞 −는 괄호 전체의 부호를 뒤집는 수예요. 괄호에 붙여 풀어 보세요.' };
      }
      if (fac && !par) {
        return { ok: false, code: 'dist-miss', note: fac.label + josa(fac.label, 'un') + ' 더하는 항이 아니라 괄호 전체에 곱하는 수예요. 먼저 괄호에 붙여 풀어요.' };
      }
      return { ok: false, code: 'dist-miss', note: '괄호는 앞의 수와 먼저 풀어야 해요. 괄호 안 항을 바로 합칠 수는 없어요.' };
    }

    /* 거듭제곱 */
    if (pa.pow || pb.pow) {
      return { ok: false, code: 'pow-confuse', note: 'x²와 x는 문자 부분이 달라요. x+x=2x, x×x=x²예요.' };
    }

    /* 동류항인가 */
    if (pa.v !== pb.v) {
      if (!pa.v || !pb.v) {
        return { ok: false, code: 'diff-term', note: a.label + josa(a.label, 'gwa') + ' ' + b.label + josa(b.label, 'un') + ' 종류가 달라서 합쳐지지 않아요. 문자항은 문자항끼리, 상수항은 상수항끼리예요.' };
      }
      return { ok: false, code: 'diff-term', note: a.label + josa(a.label, 'gwa') + ' ' + b.label + josa(b.label, 'un') + ' 문자 부분이 달라요. 같은 문자끼리만 계수를 더해요.' };
    }

    var sum = ratAdd(pa.coef, pb.coef);
    return { ok: true, outs: sum.n === 0 ? [] : [formatTerm(sum, pa.v)] };
  }


  /* 합체 결과 라벨들을 식으로 잇는다: ['3x','−6'] → '3x − 6' */
  function joinExpr(outs) {
    return outs.map(function (lab, i) {
      if (i === 0) return lab;
      return lab.charAt(0) === '−' ? ' − ' + lab.slice(1) : ' + ' + lab;
    }).join('');
  }

  /* 틀린 합체의 짧은 이유 — 미리보기 알약과 튕김 알약에 쓴다.
     긴 설명은 기존 오답 카드(plan.note)가 맡고, 여기는 한눈에 읽히는 한 줄만. */
  function shortMergeReason(plan, a, b) {
    if (plan.code === 'pow-confuse') return 'x²와 x는 문자 부분이 달라요';
    if (plan.code === 'minus-paren') return '−는 괄호 전체의 부호를 뒤집어요';
    if (plan.code === 'dist-miss') {
      return (a.kind === 'factor' || b.kind === 'factor')
        ? '곱하는 수예요 — 괄호에 먼저 붙여요' : '괄호를 먼저 풀어야 해요';
    }
    var pa = parseTerm(a.label), pb = parseTerm(b.label);
    if (pa && pb && (!pa.v !== !pb.v)) return '문자항과 상수항은 못 합쳐요';
    return '문자 부분이 달라요';
  }

  /* 끌어다 놓으면 붙을 상대 — 범위 안 후보 중 가장 가까운 항.
     onUp 판정과 드래그 미리보기가 이 함수 하나를 공유하므로,
     미리보기가 보인 상대와 실제로 합쳐지는 상대가 어긋나지 않는다. */
  function mergeTarget(t, stickyId) {
    var best = null, bestD = 1e9;
    R.tokens.forEach(function (o) {
      if (o === t || o.state !== 'bench') return;
      /* 이미 붙은 상대는 20% 더 벗어나야 떨어진다 — 경계에서 미리보기
         알약·윤곽이 깜빡이며 켜졌다 꺼졌다 하던 것을 막는다(scale 접시와 동일). */
      var f = (stickyId && o.id === stickyId) ? 1.20 : 1;
      var dx = Math.abs(o.x - t.x), dy = Math.abs(o.y - t.y);
      if (dx < (o.w + t.w) * 0.38 * f && dy < (o.h + t.h) * 0.48 * f) {
        var d = dx / Math.max(1, o.w) + dy / Math.max(1, o.h);
        if (d < bestD) { bestD = d; best = o; }
      }
    });
    return best;
  }

  /* 붙기 전 '가까워지는 중' — 확정 범위보다 넓은 타원에서 0~1로 잰다.
     예전엔 확정 경계를 넘는 순간에만 윤곽·알약이 뿅 나타나, 끌어가는
     동안에는 아무 반응이 없어 손맛이 이진(on/off)이었다. 이제 연결선·
     상대 기울기·윤곽 진하기가 nearK에 비례해 서서히 차오른다. */
  function mergeNear(t) {
    var best = null, bestK = 0;
    R.tokens.forEach(function (o) {
      if (o === t || o.state !== 'bench') return;
      var dx = (o.x - t.x) / Math.max(1, (o.w + t.w) * 0.66);
      var dy = (o.y - t.y) / Math.max(1, (o.h + t.h) * 0.86);
      var k = clamp(1 - Math.sqrt(dx * dx + dy * dy), 0, 1);
      if (k > bestK) { bestK = k; best = o; }
    });
    return best ? { o: best, k: bestK } : null;
  }

  /* 드래그 스프링 추종 — 목표(tx/ty)를 임계감쇠 스프링으로 따라간다.
     · 빠르게 끌면 살짝 뒤처졌다가 따라붙고, 멈추면 제자리에서 잦아든다.
     · 속도에서 기울기(tilt)·잔상(trail)·들어올림(lift)을 뽑아 그린다.
     · 붙을 수 있는 상대에 닿으면 스프링을 조여(omega↑) 자석처럼 앉고,
       기울기가 풀리며 '딱 걸린' 느낌을 준다. 진입 순간 틱 소리 한 번. */
  function updateMergeDrag(dt) {
    var d = R && R.drag;
    if (!d || R.d.k !== 'merge' || !d.t || d.t.state !== 'drag') return;
    var t = d.t;
    var target = mergeTarget(t, d.targetId);
    var plan = target ? mergePlan(t, target) : null;
    var armed = !!target;
    if ((target ? target.id : null) !== d.targetId) {
      d.targetId = target ? target.id : null;
      d.armedT = 0;
      if (armed) SFX.play('tick', { arm: 1 }); /* 붙을 수 있는 상대에 걸린 순간만(높은 틱) — 틀린 상대는 소리로 벌주지 않는다 */
    } else d.armedT = (d.armedT || 0) + dt;
    var near = mergeNear(t);
    var nearGoal = near ? near.k : 0;
    d.nearK += (nearGoal - (d.nearK || 0)) * Math.min(1, dt * 14);
    d.lift += (1 - (d.lift || 0)) * Math.min(1, dt * 11);
    if (RM) { t.x = d.tx; t.y = d.ty; d.vx = 0; d.vy = 0; d.tilt = 0; return; }
    var omega = armed ? 46 : 34;
    var steps = Math.max(1, Math.ceil(dt / 0.008)), h = dt / steps;
    for (var i = 0; i < steps; i++) {
      d.vx += (omega * omega * (d.tx - t.x) - 2 * omega * d.vx) * h;
      d.vy += (omega * omega * (d.ty - t.y) - 2 * omega * d.vy) * h;
      t.x += d.vx * h; t.y += d.vy * h;
    }
    var tiltGoal = armed ? 0 : clamp(d.vx * 0.00030, -0.13, 0.13);
    d.tilt += (tiltGoal - (d.tilt || 0)) * Math.min(1, dt * 12);
    /* 잔상 — 빠르게 끌 때만, 항 뒤에 옅은 윤곽이 남는다 */
    d.trailT = (d.trailT || 0) - dt;
    var speed = Math.hypot(d.vx, d.vy);
    if (speed > 300 && d.trailT <= 0) {
      d.trailT = 0.018;
      d.trail.push({ x: t.x, y: t.y, life: 1 });
      if (d.trail.length > 9) d.trail.shift();
    }
    for (var j = d.trail.length - 1; j >= 0; j--) {
      d.trail[j].life -= dt * 5.5;
      if (d.trail[j].life <= 0) d.trail.splice(j, 1);
    }
  }

  /* 조리대 숫자 키 1~6 목록 — keyAct와 drawBench 배지가 공유한다.
     자리(hy→hx) 순서라 화면 왼쪽부터 1,2,3…이고, 드래그·팝·튕김 중인 항도
     자리를 지켜 번호가 출렁이지 않는다(그 항의 키는 제자리로 온 뒤에 먹는다). */
  function mergeKeyList() {
    if (!R || R.d.k !== 'merge') return [];
    return R.tokens.filter(function (t) { return t.state !== 'gone'; })
      .sort(function (a, b) {
        return (Math.abs(a.hy - b.hy) > 4 ? a.hy - b.hy : a.hx - b.hx);
      });
  }

  /* 완성까지 최소 몇 번 더 붙여야 하는가 — 항이 최대 다섯 개라 전수 탐색이 싸다.
     분배로 항이 늘었다 줄기도 해서 '남은 짝 수'로는 셀 수 없다(예: 3(x−2)+4는 2번).
     라벨 구성이 바뀔 때만 다시 계산하고 캐시한다. */
  function mergeStepsLeft() {
    if (!R || R.d.k !== 'merge') return null;
    var live = R.tokens.filter(function (t) { return t.state !== 'gone'; })
      .map(function (t) { return { label: t.label, kind: t.kind, link: t.link }; });
    var sig = live.map(function (t) { return t.label + '|' + t.kind + '|' + t.link; }).sort().join(',');
    if (R._stepsSig === sig) return R._stepsLeft;
    var memo = {};
    function search(state, depth) {
      var key = state.map(function (t) { return t.label + '|' + t.kind + '|' + t.link; }).sort().join(',');
      if (memo[key] !== undefined) return memo[key];
      var best = 99, any = false;
      for (var i = 0; i < state.length && best > 1; i++) {
        for (var j = i + 1; j < state.length && best > 1; j++) {
          var plan = mergePlan(state[i], state[j]);
          if (!plan.ok) continue;
          any = true;
          if (depth >= 8) continue;
          var next = state.filter(function (_, k) { return k !== i && k !== j; })
            .concat(plan.outs.map(function (lab) { return { label: lab, kind: 'term', link: null }; }));
          best = Math.min(best, 1 + search(next, depth + 1));
        }
      }
      var out = any ? best : 0;
      memo[key] = out;
      return out;
    }
    var steps = search(live, 0);
    R._stepsSig = sig;
    R._stepsLeft = steps > 8 ? null : steps;
    return R._stepsLeft;
  }

  /* 틀린 합체·빈 곳에 놓은 항이 제자리로 튕겨 돌아간다 */
  function startBounce(t, kickX, kickY, kind) {
    var dist = Math.abs(t.x - t.hx) + Math.abs(t.y - t.hy);
    t.state = 'bounce';
    /* 틀린 합체에서는 상대 반대쪽으로 살짝 튕겨 나갔다가 제자리로 앉는다.
       kind: miss(빈 곳·착지음) · wrong(반동) · cancel(조용히 복귀) */
    t.bounce = {
      fx: t.x + (kickX || 0), fy: t.y + (kickY || 0), t: 0, kind: kind || 'miss',
      hop: RM ? 0 : ((kickX || kickY) ? 34 : (dist > 24 ? 30 : 16)),
      dur: RM ? 0.18 : ((kickX || kickY) ? 0.52 : 0.42)
    };
  }

  function tryMerge(a, b) {
    if (!a || !b || a === b || !R || R.done || R.mergeDoneScheduled || R.mergeLock || paused || startBanActive()) return;
    coachEvent();
    if (run) run.attempts++;
    R.tries++;
    var plan = mergePlan(a, b);
    if (plan.ok) {
      R.mergeReject = null; R.mergeRejectFx = null;
      doMerge(a, b, plan.outs);
    } else {
      R.mergeChain = 0;
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      /* 이유 알약은 오답 카드를 닫고 돌아온 뒤에도 잠깐 남아, 튕기는 두 항 곁에서 다시 읽힌다
         (일시정지 중에는 update가 멈춰 타이머가 닳지 않는다) */
      R.mergeReject = { x: mx, y: my - Math.max(a.h, b.h) * 0.95, text: '✕ ' + shortMergeReason(plan, a, b), t: 0 };
      /* 두 항 사이 붉은 ✕ 다리 — 어느 쌍이 거부됐는지 한눈에 보인다 */
      R.mergeRejectFx = { x1: a.x, y1: a.y, x2: b.x, y2: b.y, t: 0 };
      ringFx(mx, my, 8, 44, 'rgba(226,87,111,0.85)');
      burst(mx, my, 6, ['#ff8fa3', '#ffd0d9'], 0.65);
      SFX.play('wrong');
      /* 틀린 합체 최대 −20점 (scale과 동일, 0점 바닥) — 카드에도 실제 차감액을 붙인다 */
      var cutM = scorePenalty(mx, my - Math.max(a.h, b.h) * 1.25, 20);
      /* 반동 연출: 끌던 항은 상대 반대쪽으로 튕겨 제자리로, 제자리에 있던
         상대는 끌려오듯 살짝 다가갔다가 밀려난다(lunge). 탭·키보드 합체는
         둘 다 제자리라 서로 다가갔다 튕기는 모습으로 거부감을 만든다.
         예전엔 둘 다 bounce라 제자리 항까지 허공에서 튀어 어색했다. */
      [a, b].forEach(function (t, ix) {
        var o = ix === 0 ? b : a;
        var dx = t.x - o.x, dy = t.y - o.y, len = Math.hypot(dx, dy) || 1;
        t.shake = 1; t.rejectT = 1;
        var awayFromHome = Math.hypot(t.x - t.hx, t.y - t.hy) > 14;
        if (t.state === 'drag' || awayFromHome) {
          startBounce(t, (dx / len) * 22, (dy / len) * 12 - 5, 'wrong');
        } else {
          t.reject = { t: 0, dx: (o.x - t.x) * 0.17, dy: (o.y - t.y) * 0.17 };
        }
      });
      R.sel = null;
      /* 오답 카드는 반동이 눈에 들어온 뒤에 연다. 예전엔 badHit이 같은
         프레임에 paused를 걸어 흔들림·튕김·이유 알약이 카드 뒤에 얼어붙었고,
         학생은 '왜 거부됐는지'를 카드 글자로만 읽어야 했다. 280ms 동안은
         mergeLock으로 추가 입력을 막아 벌점을 피하는 합체가 끼지 않는다.
         (wrong 효과음 쿨다운 300ms 안이라 badHit의 재재생은 겹치지 않는다) */
      R.mergeLock = true;
      var codeM = plan.code, detailM = a.label + ' ↔ ' + b.label;
      var noteM = plan.note + ' ' + penaltyClause(cutM, 20) + '.';
      later(RM ? 40 : 280, function () {
        R.mergeLock = false;
        if (!R.done) badHit(codeM, detailM, null, noteM);
      });
    }
  }

  function doMerge(a, b, outs) {
    var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    /* 합체 순간 연출의 재료 — 두 항이 중심으로 빨려 들어가는 고스트.
       예전엔 두 항이 그 자리에서 옅어지고 결과 항이 가운데서 선형으로
       미끄러져 나와 '사라지고 생기는' 교체로 보였다. 이제 두 항이
       가속하며 모이고, 닿는 순간 섬광이 터진 뒤 결과 항이 튀어 오른다. */
    R.mergeFx = {
      t: 0, dur: RM ? 0.16 : 0.44, mx: mx, my: my, outs: outs.slice(), final: false,
      parts: [a, b].map(function (t, ix) {
        return { label: t.label, x: t.x, y: t.y, w: t.w, h: t.h, size: t.size, side: ix ? 1 : -1 };
      })
    };
    a.state = 'gone'; b.state = 'gone';
    a.goneT = 0; b.goneT = 0;
    R.mergeChain = (R.mergeChain || 0) + 1;
    outs.forEach(function (lab, oi) {
      var ref = R.tokens.filter(function (q) { return q.state !== 'gone'; })[0];
      var t = {
        id: 'n' + (R.uid = (R.uid || 0) + 1), label: lab, kind: 'term', link: null,
        x: mx, y: my, px: mx + (oi - (outs.length - 1) / 2) * 12, py: my, hx: mx, hy: my,
        w: ref ? ref.w : 100, h: ref ? ref.h : 74, size: ref ? ref.size : 36,
        state: 'pop', pop: 0, shake: 0, alpha: 0, fresh: 1, landT: 0, rejectT: 0, reject: null,
        popDelay: oi * 0.07, popHop: outs.length > 1 ? 30 : 16
      };
      R.tokens.push(t);
    });
    R.sel = null;
    relayoutBenchOnly();
    var stepsAfter = mergeStepsLeft();
    var isFinal = stepsAfter === 0;
    R.mergeFx.final = isFinal;
    ringFx(mx, my, 8, isFinal ? 72 : 46, 'rgba(255,214,120,0.9)');
    if (isFinal) ringFx(mx, my, 4, 104, 'rgba(255,197,61,0.65)');
    burst(mx, my, isFinal ? 22 : 11, ['#ffd166', '#ffe9a8', '#8fd8c9'], isFinal ? 1.35 : 1.0);
    if (S.fever <= 0) chefReact('nod', '', 0.4); /* 합체 성공에 작게 끄덕인다 */
    /* 마지막 합체는 아르페지오(merge), 중간 합체는 스냅 — 귀로도 완성을 안다 */
    /* 접촉음은 고스트가 만나는 순간에 — 수렴 시간(RM 0.05/일반 0.15초)을 넘긴다 */
    SFX.play(isFinal ? 'merge' : 'snap', { contact: RM ? 0.05 : 0.15, chain: R.mergeChain });
    /* 합체 1회 +25(역연산 성공 +25와 같다) — 예전 +50은 평균 1.79회 합체하는 merge 라운드가
       pick·scale보다 약 270점 더 받는 불균형이었다. 표시도 실제 획득액으로. */
    addText(mx, my - 18, '+' + bonus(25) + '점', '#8f6200', 14);
    if (R.mergeChain >= 2 && !isFinal) addText(mx, my + Math.max(a.h, b.h) * 0.72, R.mergeChain + '연속 합체!', '#8f6200', 14);
    if (!outs.length) addText(mx, my, '0 — 사라짐!', '#4e637e', 15);
    else addText(mx, my - Math.max(a.h, b.h) * 0.88, (isFinal ? '✦ 완성! = ' : '= ') + joinExpr(outs), '#1f7a3d', isFinal ? 20 : 18);
    syncCanvasLabel();
    syncHud();
    checkMergeDone();
  }

  function relayoutBenchOnly() {
    if (!R || !R.G) return;
    var G = R.G;
    var live = R.tokens.filter(function (t) { return t.state !== 'gone'; });
    var n = live.length;
    if (!n) return;
    var rows = (G.tall && n > 4) ? 2 : (!G.tall && n > 5 ? 2 : 1);
    var perRow = Math.ceil(n / rows);
    var tw = live.reduce(function (m, t) { return Math.max(m, t.w); }, 0);
    live.forEach(function (tk, ix) {
      var row = Math.floor(ix / perRow);
      var k = ix % perRow;
      var cnt = Math.min(perRow, n - row * perRow);
      var span = Math.min(G.W - tw - 14, cnt * (tw + 12));
      var step = cnt > 1 ? span / (cnt - 1) : 0;
      var x0 = G.cx - (cnt > 1 ? span / 2 : 0);
      tk.hx = x0 + step * k;
      tk.hy = G.benchY - (rows - 1) * G.tokenH * 0.62 + row * G.tokenH * 1.26;
      /* bench 항은 순간이동시키지 않는다 — update의 lerp가 새 자리로
         미끄러져 가, 합체 뒤 쟁반이 다시 짜이는 모습이 보인다.
         (예전엔 나머지 항이 한 프레임에 점프해 눈이 따라가지 못했다) */
    });
  }

  /* 더 합칠 수 있는 짝이 하나도 없으면 정리 끝 — 어떤 순서로 합쳤든 같은 식이 된다 */
  function checkMergeDone() {
    if (!R || R.done || R.mergeDoneScheduled) return;
    var live = R.tokens.filter(function (t) { return t.state !== 'gone'; });
    for (var i = 0; i < live.length; i++) {
      for (var j = i + 1; j < live.length; j++) {
        if (mergePlan(live[i], live[j]).ok) return;
      }
    }
    R.mergeDoneScheduled = true;
    /* 완성된 식을 눈으로 확인할 틈 — 260ms는 결과 항이 튀어 오르기도 전에
       서빙 비행이 시작됐다. 인내심은 patienceHold('fly')가 멈춰 세우므로
       이 대기가 팁을 깎지 않는다. */
    later(RM ? 300 : 580, function () { if (R && !R.done) serve('merge'); });
  }

  /* ------------------------------------------------------------- 점수 · 콤보 */
  /* 오답 점수 차감 — 점수는 0점 아래로 안 내려가므로 실제 차감액은
     min(pts, 현재 점수)다. 플로팅·오답 카드·안내문 모두 명목값이 아니라
     이 실제 차감액으로 표기해 서로 어긋나지 않게 한다(영역 C).
     반환값이 실제 차감액이라 호출부가 카드 문구를 같은 값으로 쓴다. */
  function scorePenalty(x, y, pts) {
    var before = fin(S.score, 0);
    S.score = Math.max(0, before - pts);
    var cut = before - S.score;
    addText(x, y, cut > 0
      ? ('−' + cut + '점' + (cut < pts ? ' · 0점까지만' : ''))
      : '0점이라 안 깎여요', '#e2576f', 20);
    return cut;
  }
  /* 오답 카드용 차감 문구 — scorePenalty가 돌려준 실제 차감액 전용 */
  function penaltyClause(cut, pts) {
    if (cut <= 0) return '점수가 0점이라 깎인 점수는 없어요';
    if (cut < pts) return '−' + cut + '점만 깎였어요 (점수는 0점 아래로 안 내려가요)';
    return '−' + cut + '점 깎였어요';
  }
  /* 피버 — 4회차 A 재설계. 예전엔 지속 5.5초가 끝나도 서빙 순간 콤보 3
     이상이면 goodHit이 재점화해, 타이머는 장식이고 사실상 3연속부터
     매 서빙 기본점이 두 배였다(보통 실력 서빙의 74%가 피버, 총점 약 20,000).
     반대로 merge·scale 중간 점수는 다음 서빙까지 10초 이상 걸려 피버를
     거의 못 받았다. 이제:
     · 점화는 콤보 3·6·9… 도달 순간만(그 서빙부터 적용, 이미 켜져 있으면
       시간만 새로 채운다). 만료 뒤에는 다음 3의 배수까지 기다린다.
     · 지속 12초이되 '손쓸 수 없는 구간'(정답 칩 대기·오답 유예·서빙
       전환)에는 타이머가 멈춘다(update) — 칩 순서 운으로 피버가 식지
       않는다. 느린 학습자도 merge 한 문제를 피버 안에 풀 수 있다.
     · 배율은 ×1.5, 콤보 배율은 1회당 +4%(상한 +40%). 시뮬레이션 총점
       보통 20,041→14,417, 피버 서빙 비율 74%→56%로 '특별한 구간'이 된다. */
  function bonus(base) { /* FEVER_DUR·FEVER_MULT는 콤보·피버 블록(영역 B) 상수 */
    var mult = 1 + Math.min(10, S.combo) * 0.04;
    var gain = Math.round(base * mult * (S.fever > 0 ? FEVER_MULT : 1));
    S.score += gain;
    return gain;
  }

  function goodHit(silent) {
    var wasFever = S.fever > 0;
    S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
    if (run) run.maxCombo = Math.max(run.maxCombo || 0, S.combo); /* 리포트용 판 전체 최대 콤보 */
    clearComboGhost(); /* 끊김 잔상이 남아 있어도 새 연속이 시작되면 바로 교체 */
    var entered = false;
    if (S.combo % 3 === 0) {
      /* 점화·갱신은 콤보 3·6·9… 도달 순간만 (A안). 이미 켜져 있으면
         12초로 새로 채우고, 꺼진 뒤면 다음 3의 배수에서 재점화된다.
         피버 중 일반 서빙으로는 시간이 늘지 않는다. */
      entered = true;
      S.fever = wasFever ? Math.min(FEVER_DUR, S.fever + 6) : FEVER_DUR; S._feverEnding = false; S._ff = 1;
      document.body.classList.add('fever');
      document.body.classList.remove('fever-ending', 'fever-out');
      if (el.hud_fever) {
        el.hud_fever.classList.add('on', 'enter');
        el.hud_fever.classList.remove('ending');
        el.hud_fever.style.setProperty('--ff', '1');
        /* 좁은 폰(≤440)에서는 'FEVER ×1.5 12.0s'가 HUD 한 줄을 넘겨
           '1단계' 칩을 덮었다 — 이름을 줄이고 초는 정수로 적는다 */
        el.hud_fever.textContent = narrowHud() ? ('FEVER ' + Math.ceil(FEVER_DUR) + 's')
          : ('FEVER ×1.5 ' + FEVER_DUR.toFixed(1) + 's');
        el.hud_fever._sec = Math.ceil(FEVER_DUR);
        el.hud_fever.setAttribute('aria-label',
          '피버 중, 기본 점수 1.5배, 약 ' + el.hud_fever._sec + '초 남음');
        clearTimeout(el.hud_fever._enterT);
        el.hud_fever._enterT = setTimeout(function () {
          if (el.hud_fever) el.hud_fever.classList.remove('enter');
        }, 550);
      }
      SFX.play('fever');
      if (!RM) { S.flash = Math.max(S.flash, 0.45); S.flashColor = 'rgba(255,197,61,0.28)'; }
      var cp = chefPoint();
      ringFx(cp.x, cp.y - cp.ch * 0.45, 12, 88, 'rgba(255,170,40,0.95)');
      ringFx(view.w / 2, view.h * 0.42, 20, Math.min(view.w, view.h) * 0.55, 'rgba(255,214,120,0.75)');
      if (!RM) emitFx(cp.x, cp.y - cp.ch * 0.55, 10, 'flame', ['#ffc53d', '#ff9f43', '#ffe681']);
      chefReact('fever', S.combo === 3 ? '피버! 기본 점수 1.5배야!'
        : (wasFever ? '피버 갱신! 12초 다시 채웠어!' : '피버 재점화! 다시 1.5배야!'), 1.5);
    } else if (wasFever) {
      chefReact('fever', '', 1.0);
    } else {
      chefReact('happy', S.combo === 2 ? '한 번만 더! 피버가 보여!'
        : S.combo === 1 ? '좋아, 연속 시작!'
        : S.combo >= 5 ? '멈출 수 없어! 최고야!' : pickFresh(CHEF_HAPPY, 'happy'), 0.95);
    }
    /* 팝은 여기서 딱 한 번만 결정한다 — 진입이 콤보 팝에 덮이던 문제의 핵심 수정.
       1연속부터 띄워 쌓는 맛과 다음 점화까지의 거리를 처음부터 보여 준다 */
    var pct = comboPct(S.combo), tier = comboTier(S.combo);
    var nextIn = 3 - (S.combo % 3); /* 다음 점화(3의 배수)까지 남은 서빙 수 */
    if (entered) {
      comboPop(S.combo === 3 ? '🔥 FEVER ×1.5'
          : (wasFever ? '🔥 피버 갱신 ×1.5' : '🔥 피버 재점화 ×1.5'),
        'fever tier' + tier,
        S.combo + '연속 달성 · 기본 점수 1.5배 · 배율 +' + pct + '%', 1350);
    } else if (S.combo === 1) {
      comboPop('1연속!', 'tier1', '피버까지 2번 더 · 배율 +' + pct + '%', 900);
    } else if (S.combo === 2) {
      comboPop('2연속!', 'tier1 near', '다음 서빙이면 피버 🔥 · 배율 +' + pct + '%', 1050);
    } else {
      var mile = S.combo === 5 ? ' 멈출 수 없어!'
        : S.combo === 8 ? ' 불타오른다!'
        : S.combo === 10 ? ' 배율 최대!'
        : (S.combo % 5 === 0 ? ' 전설의 연속!' : '');
      var sub = wasFever ? '피버 유지 중 · 배율 +' + pct + '%'
        : (nextIn === 1 ? '다음 서빙이면 피버 재점화 🔥 · 배율 +' + pct + '%'
          : '피버까지 ' + nextIn + '번 · 배율 +' + pct + '%');
      comboPop(S.combo + '연속!' + mile,
        (S.fever > 0 ? 'fever-on ' : '') + 'tier' + tier +
          (!wasFever && nextIn === 1 ? ' near' : ''), sub, mile ? 1250 : 950);
    }
    /* 진입 팡파레가 콤보 상승음을 품고 있어 진입 때는 생략 */
    if (S.combo > 1 && !entered) SFX.play('combo', { n: Math.min(9, S.combo) });
    if (!silent) SFX.play('correct');
  }

  function badHit(code, detail, need, noteOverride) {
    var ci = codeInfo(code);
    /* 끊김 팝·HUD 잔상·피버 해제는 breakCombo 단일 경로가 맡는다.
       단, 오답 카드가 바로 뜨는 경우엔 카드가 설명을 대신하므로 팝만
       생략한다(카드 뒤에서 만료됨) — 잔상은 카드 아래 HUD에 남는다 */
    var br = breakCombo({ suppressPop: !!(screen === 'play' && R && !R.done) });
    var prevCombo = br.prev, wasFever = br.wasFever;
    chefReact('oops', wasFever ? '피버가 꺼졌어… 다시 쌓자!'
      : prevCombo >= 5 ? '콤보가 끊겼어… 다시 쌓자!'
      : (R.mistakes >= 1 ? '천천히, 한 단계씩 보자!' : pickFresh(CHEF_OOPS, 'oops')), 1.05);
    if (S.boss && !S.boss.dead) { S.boss.taunt = 1; bossSay(pick(BOSS_TAUNT), 1.5); }
    noteMiss(code); scheduleVariant(code);
    R.mistakes++;
    S.shake = 1;
    S.flash = 0.5; S.flashColor = 'rgba(255,120,140,0.22)';
    SFX.play('wrong');
    if (S.shop) S.shop.annoyedUntil = S.t + (R.mistakes >= 2 ? 1.5 : 0.9); /* 실수가 쌓일수록 손님 항의가 길어진다 */
    var correct = need || (R.d.k === 'merge' ? mergeCorrectText() : R.d.out);
    hurt();
    /* 맥락 설명(noteOverride: merge plan.note · 실제 차감액 안내)을 카드까지 전달한다.
       예전에는 여기서 만든 note가 버려지고 일반 원칙 note만 표시됐다. */
    if (screen === 'play' && R && !R.done) showWrongCard(code, detail, correct, null, noteOverride);
    else if (screen === 'play') fbCard(false, ci.label, wrongNoteText(code, detail, correct, noteOverride));
    /* hurt()가 무한 모드를 끝내 리포트로 넘어간 경우 피드백 배지를 남기지 않는다 */
  }
  /* merge 정답 표기 — 아직 붙일 수 있는 짝 하나를 예로 든다 */
  function mergeCorrectText() {
    var live = (R.tokens || []).filter(function (t) { return t.state !== 'gone'; });
    var found = [];
    for (var i = 0; i < live.length; i++) for (var j = i + 1; j < live.length; j++) {
      var plan = mergePlan(live[i], live[j]);
      if (plan.ok) found.push({ a: live[i], b: live[j], plan: plan });
    }
    if (!found.length) return R.d.out;
    var f = found[0];
    return (found.length > 1 ? '예: ' : '') + f.a.label + ' ↔ ' + f.b.label + ' → ' + (f.plan.outs.length ? joinExpr(f.plan.outs) : '0');
  }

  function hurt() {
    /* 하트는 캠페인·무한 모드의 판정 — 60초 타임어택은 타이머로만 끝난다(아케이드 공통 규약).
       캠페인은 하트가 비어도 탈락 없이 3개로 긴급 수리한다(수업용: 실패
       누적은 misses·등급·콤보 끊김·팁 차감으로 남기고, 진행은 막지 않는다).
       대신 5연속 서빙마다 하트 +1(serve)이라 하트 관리 자체는 의미를 갖는다. */
    if (S.mode === 'timeattack') {
      /* 영역 C(r5): 타임어택의 실수 값은 하트가 아니라 시간이다.
         오답 −1초, 정답을 흘려보내면 −3초(타이틀 카드·도움말·시작 배너와 같은 규칙).
         단 차감만으로 판이 끝나지는 않게 1초는 남긴다 — 오답 카드 설명을
         읽을 기회까지 빼앗지 않는다 */
      var cut = (R && R.missed) ? 3 : 1;
      /* 1초 바닥 클램프 — 바닥에 막혀 실제로 못 깎은 몫은 taPenalty 집계에서도
         빼, 토스트·리포트의 시간 차감이 실제 남은 시간과 어긋나지 않게 한다 */
      var taBefore = Math.min(fin(S.timeLeft, 60), 60);
      /* 바닥은 1초 — 단, 이미 자연 경과로 1초 아래로 흘러가 있으면 그 값보다
         시계를 되돌리지 않는다(오답이 시간을 더해 주면 안 된다) */
      var taFloor = Math.min(1, taBefore);
      var taAfter = Math.max(taFloor, taBefore - cut);
      var cutReal = Math.max(0, Math.round((taBefore - taAfter) * 100) / 100);
      S.timeLeft = taAfter;
      S.taPenalty = Math.round(((S.taPenalty || 0) + cutReal) * 100) / 100;
      syncHud();
      SFX.play('hurt');
      toast('⏱ ' + (cut === 3 ? '정답 놓침' : '오답') + (cutReal > 0 ? ' −' + cutReal + '초' : '') +
        ' · 남은 시간 ' + Math.ceil(S.timeLeft) + '초');
      return;
    }
    S.hp--;
    syncHud();
    SFX.play('hurt');
    if (S.mode === 'endless' && S.hp === 1) {
      toast('💔 하트 1개! 5연속 서빙하면 하트 +1로 회복돼요');
    }
    if (S.hp <= 0) {
      if (S.mode === 'campaign') {
        S.hp = 3;
        syncHud();
        S.repaired = (S.repaired || 0) + 1; toast('긴급 수리! 하트를 3개로 채웠어요');
      } else {
        endRun();
      }
    }
  }

  /* ------------------------------------------------------------- 서빙 */
  function serve(kind) {
    if (!R || R.done) return;
    coachEvent();
    R.done = true;
    run.correct++;
    run.total++;
    if (R.mistakes === 0) run.firstTry++;
    var st = stageStat();
    st.total++;
    st.correct++;
    if (R.mistakes === 0) st.firstTry++;
    /* 정확히 서빙한 주문마다 콤보 — pick·merge·scale 어느 라운드든 같다 */
    if (R.mistakes === 0) goodHit(true);
    /* 영역 C(r5): 모드 마일스톤은 콤보 팝보다 뒤에 띄워 덮이지 않게 한다 */
    if (S.mode === 'endless' && run.correct > 0 && run.correct % 5 === 0) {
      var wv = endlessWave();
      var waveBonus = Math.min(90, 30 + (wv - 1) * 10);
      S.wave = wv;
      S.score += waveBonus;
      stageBanner('∞ 웨이브 ' + wv,
        '벨트 가속 · 웨이브 보너스 +' + waveBonus + '점 · 하트 ' + Math.max(0, S.hp) + '개',
        'stage', 1.35);
      SFX.play('fever');
    } else if (S.mode === 'timeattack') {
      var tierHit = null;
      TA_TIERS.forEach(function (t) { if (run.correct === t.n) tierHit = t; });
      if (tierHit) {
        var nx = taTierNext(run.correct);
        comboPop('🎯 ' + tierHit.label + ' 목표 달성!', 'fever tier2',
          run.correct + '개 서빙' + (nx ? ' · 다음 목표 ' + nx.label + ' ' + nx.n + '개' : ' · 최고 단계!'),
          1300);
        SFX.play('fever');
      }
    }

    var g = geom();
    var target = S.boss ? A.iu(A.anchor().boss[0], A.anchor().boss[1]) : g.oven;
    /* 5연속 서빙마다 하트 +1(최대치까지) — 무한 모드는 하트 3개가 전부라
       회복 기회가 생존을 가른다. 6연속은 실수율 25%인 느린 학습자에게
       도달 확률이 낮아(0.75^6≈18%) 사실상 없는 규칙이었다. 5연속이면
       약 24%로, 캠페인도 긴급 수리 전에 스스로 회복할 길이 생긴다.
       타임어택은 하트 없음. */
    if (S.mode !== 'timeattack' && S.combo > 0 && S.combo % 5 === 0 && S.hp < S.maxHp) {
      S.hp++;
      addText(target.x, target.y - 96, '💚 하트 +1', '#1f9d63', 18);
      ringFx(target.x, target.y - 40, 8, 56, 'rgba(31,157,99,0.8)');
    }
    S.ovenHot = 1;
    burst(target.x, target.y, 16, ['#ffd166', '#fff3c4', '#8fd8c9', '#ff9f43'], 1.3);
    ringFx(target.x, target.y, 10, 70, 'rgba(255,214,120,0.9)');
    if (!S.boss) emitFx(target.x, target.y - 8, 6, 'flame', ['#ffc53d', '#ff9f43', '#ffe681']);
    addText(target.x, target.y - 40, '+' + bonus(R.mistakes === 0 ? 120 : (R.revealed ? 50 : 80)) + '점', '#8f6200', 22);
    /* 빠른 서빙 보너스 — 배율 밖 고정점(speedBonusPts 참고). 점수 텍스트 위에
       따로 띄워 '속도 때문에 더 받았다'는 게 한눈에 보이게 한다 */
    var speedPts = speedBonusPts();
    if (speedPts > 0) {
      S.score += speedPts;
      addText(target.x, target.y - 68, '⚡ 빠른 서빙 +' + speedPts + '점', '#e07b00', speedPts >= 30 ? 20 : 17);
      if (speedPts >= 20) {
        ringFx(target.x, target.y - 24, 8, 54, 'rgba(255,170,40,0.9)');
        burst(target.x, target.y - 24, 8, ['#ffc53d', '#ff9f43', '#ffe681'], 0.8);
      }
    }
    SFX.play('serve');

    /* 주문값 + 팁 — 팁은 서빙 순간 남은 인내심에 비례한다 */
    var shop = S.shop || (S.shop = freshShop());
    var price = orderPrice(), tip = currentTip(), gain = price + tip;
    var prevLv = shop.level;
    shop.coins += gain;
    shop.tips += tip;
    shop.served++;
    shop.level = shopLevelOf(shop.coins);
    shop.flash = { round: R, kind: 'served', gain: gain, price: price, tip: tip,
      speedPts: speedPts, mistakes: R.mistakes || 0 };
    shop.flash.say = custSayFor(shop.flash, shop);
    /* 서빙 몸짓 + 상황 대사 — 피버/업그레이드 환호는 덮지 않는다.
       예외 상황(번개 서빙·실수 만회·두둑한 팁)만 대사를 교체한다. */
    if (S.fever <= 0 && shop.level <= prevLv) {
      var serveLine = speedPts >= 30 ? '번개 서빙! ⚡'
        : (R.mistakes > 0 ? '해냈어! 끝까지 잘했어!'
        : (tip >= 15 ? '팁도 두둑해! 고마워요!' : ''));
      chefReact('serve', serveLine, 0.95, serveLine ? { force: true } : null);
    }
    addText(target.x, target.y - 14, '+' + gain + '🪙', '#b97a00', 18);
    burst(target.x, target.y - 8, 10, ['#ffc53d', '#ffe681', '#fff3c4'], 0.9);
    coinFlyFx(target.x, target.y - 10, price, tip);
    /* 공방 박스 +N 영수증 — 코인이 도착할 즈음(지연 애니메이션) 떠오른다 */
    if (el.shop_gain) {
      el.shop_gain.textContent = '+' + gain + '🪙' + (tip > 0 ? ' (팁 ' + tip + ')' : '');
      el.shop_gain.classList.remove('show');
      void el.shop_gain.offsetWidth;
      el.shop_gain.classList.add('show');
    }
    var upgradedNow = shop.level > prevLv;
    if (upgradedNow) {
      /* 축하 본편은 코인이 카운터에 닿아 표시 코인이 임계값을 넘는 순간
         (fireUpgradeFx)으로 미룬다. 여기서는 '뭔가 온다'는 예고 링만. */
      shop.pendingUp = shop.level;
      ringFx(target.x, target.y, 14, 96, 'rgba(255,197,61,0.95)');
      burst(target.x, target.y - 20, 18, ['#ffc53d', '#ff9f43', '#8fd8c9', '#ff8fa3'], 1.3);
    }

    /* 보스 격파만 다음 화면까지 길게 잡는다 — 예전엔 900ms 뒤 클리어
       화면으로 넘어가 가라앉는 격파 연출(1초)이 중간에 잘렸다. */
    /* 업그레이드 공개(코인 도착 ~0.7초 + 장식 팝인)를 다음 주문이 덮지 않게
       그 서빙만 전환을 늦춘다. 보스 격파 지연이 더 길면 그쪽이 이긴다. */
    var nextDelay = upgradedNow ? 1650 : 900;
    if (S.boss && !S.boss.dead) {
      S.boss.hp = Math.max(0, S.boss.hp - 1);
      S.boss.hit = 1;
      S.boss.hpPulse = 1; /* HP 플레이트가 톡 커지며 방금 닳은 칸을 가리킨다 */
      /* 남은 체력이 줄수록 피격음이 낮고 무거워진다(audio.js bossHit) */
      SFX.play('bossHit', { n: S.boss.max ? S.boss.hp / S.boss.max : 0 });
      /* 피격 체감 — 스프라이트 중심(앵커는 발밑)에서 터지는 스파크·거품·
         충격 링 + 화면 흔들림/보라 플래시. 본편 서빙(금색 반짝)과 색을
         갈라 '맞혔다'가 아니라 '때렸다'로 읽히게 한다. HP 잔상(hpShow)은
         잠깐 머물다 뒤따라 닳는다(update). */
      var impactY = target.y - bossBh() * 0.46;
      emitFx(target.x, impactY, 14, 'spark', ['#c86bd8', '#ffd166', '#ffffff']);
      emitFx(target.x, impactY - 6, 8, 'drop', ['#e9d5ff', '#ffffff', '#ffb3c6']);
      burst(target.x, impactY, 10, ['#c86bd8', '#8a3ffc', '#ffd166'], 1.05);
      ringFx(target.x, impactY, 8, 72, 'rgba(200,107,216,0.9)');
      addText(target.x + view.w * 0.11, impactY - 30, '쿵! −1', '#8a3ffc', 24);
      if (!RM) {
        S.shake = Math.max(S.shake, 0.38);
        S.flash = Math.max(S.flash, 0.30); S.flashColor = 'rgba(180,110,230,0.20)';
      }
      if (S.boss.hp === 0) {
        S.boss.dead = 1;
        S.boss.deadT = 0;
        nextDelay = Math.max(nextDelay, RM ? 1100 : 1950);
        SFX.play('bossDown');
        if (SFX.bgm) SFX.bgm('result'); /* 보스 BGM을 끊고 승리 쪽으로 */
        /* 격파 연출 — 전용 배너(레터박스) + 큰 폭발·이중 링·색종이,
           보스는 기울며 가라앉고 HP 플레이트는 '격파!'로 남는다(drawBoss) */
        stageBanner('믹서 골렘 격파!', '모든 주문을 먹여서 밀어냈어요!', 'bossDown', 1.9);
        burst(target.x, impactY, 40, ['#c86bd8', '#ffd166', '#ff8fa3', '#8fd8c9'], 1.8);
        ringFx(target.x, impactY, 14, 132, 'rgba(255,214,120,0.95)');
        ringFx(target.x, impactY, 6, 84, 'rgba(200,107,216,0.9)');
        confettiFx(26);
        if (!RM) { S.shake = Math.max(S.shake, 0.9); S.flash = Math.max(S.flash, 0.55); S.flashColor = 'rgba(255,240,200,0.35)'; }
        bossSay('으악… 내 믹서가…!', 1.8);
        chefReact('cheer', '해냈다! 보스 격파!', 1.8);
      } else if (S.boss.hp <= Math.ceil(S.boss.max / 3) && !S.boss.enraged) {
        /* 분노 구간 진입(마지막 1/3) — 배너·포효·붉은 플래시·증기 폭발로
           구간이 바뀌었음을 선언하고, BGM도 빠른 분노 트랙으로 올린다.
           난이도(벨트 속도·제한 시간)는 건드리지 않는다 — 긴장만 올린다. */
        S.boss.enraged = true;
        S.boss.enrageT = 1;
        SFX.play('bossEnrage');
        if (SFX.bgm) SFX.bgm('bossEnrage');
        stageBanner('믹서 골렘 분노!', '남은 주문 ' + S.boss.hp + '개 — 조금만 더 밀어내요!', 'enrage', 1.45);
        emitFx(target.x, impactY - 10, 18, 'drop', ['#ffffff', '#ffd0d9', '#cfd8e6']);
        ringFx(target.x, impactY, 12, 110, 'rgba(226,87,111,0.9)');
        if (!RM) {
          S.shake = Math.max(S.shake, 0.65);
          S.flash = Math.max(S.flash, 0.45); S.flashColor = 'rgba(255,90,120,0.22)';
        }
        bossSay('으르렁… 아직 안 끝났다!', 2.0);
        chefReact('cheer', '조금만 더! 흔들리고 있어!', 1.3);
      } else if (S.boss.hp === 1) {
        /* 마지막 접시 — 결전의 끝을 숫자로 못 박는다 */
        comboPop('마지막 접시!');
        ringFx(target.x, impactY, 10, 92, 'rgba(255,197,61,0.95)');
        bossSay(pick(BOSS_LAST), 1.7);
        chefReact('cheer', '마지막 접시야, 집중!', 1.4);
      } else if (S.boss.hp === Math.ceil(S.boss.max / 2)) {
        /* 절반 지점 — 균열(drawBoss)이 생기는 순간을 말로도 짚어 준다 */
        addText(target.x + view.w * 0.12, impactY - 58, '균열이 생겼다!', '#c22e4d', 17);
        bossSay(pick(BOSS_HALF), 1.8);
        chefReact('cheer', '절반이다! 균열이 보여!', 1.3);
      } else {
        bossSay(pick(BOSS_HURT), 1.1);
      }
      syncHud();
    }

    syncOrder();
    syncHud();
    /* 정답 후 한 줄 정리 — 영수증(코인)과 학습 정리를 줄을 갈라 보여 준다.
       실수했던 주문은 '무엇을 만회했는지', 전에 걸렸던 함정을 첫 시도에
       맞힌 주문은 '극복'을 선언해 오답 카드와 피드백 고리를 닫는다.
       정리 문장은 다음 주문이 시작돼도 만료까지 남아 읽을 시간을 준다. */
    var recoveredNow = noteRecovery();
    var serveTitle = recoveredNow ? '함정 극복! 🎉'
      : (R.mistakes > 0 ? '만회 서빙 완료!' : '서빙 완료!');
    var recap = recapLine();
    if (recoveredNow) {
      recap = '전에 걸렸던 「' + codeInfo(recoveredNow).label + '」 함정을 첫 시도에 넘겼어요. ' + recap;
    } else if (R.mistakes > 0 && R.missFirstCode) {
      recap = '「' + codeInfo(R.missFirstCode).label + '」' + josa(codeInfo(R.missFirstCode).label, 'eul') + ' 바로잡았어요. ' + recap;
    }
    fbCard(true, serveTitle,
      '🪙 주문값 ' + price + ' + 팁 ' + tip + ' = ' + gain + '코인' +
      (speedPts > 0 ? ' · ⚡ 빠른 서빙 +' + speedPts + '점' : ''),
      '한 줄 정리 · ' + recap,
      (recoveredNow || R.mistakes > 0) ? 3000 : 2100);

    later(nextDelay, function () { nextRound(); });
  }

  function nextRound() {
    if (mode === 'campaign') {
      /* 보스전은 '정답 접시 수 = 보스 체력'이다. 주문을 실패(놓침·시간 초과)하면
         보스 HP가 줄지 않은 채 그대로 다음 주문으로 넘어가, 실패가 있어도 마지막
         주문 뒤에 HP가 남은 상태로 stageClear()가 불렸다. 실패한 주문 수만큼 같은
         주문을 보충 주문으로 뒤에 붙여, 보스 HP가 0이 된(모든 주문을 정답으로
         서빙한) 뒤에만 격파 연출과 함께 클리어되게 한다. */
      if (S.boss && !S.boss.dead && R && R.done && (R.missed || R.timeout)) {
        var re = {}, rk;
        for (rk in R.d) if (Object.prototype.hasOwnProperty.call(R.d, rk)) re[rk] = R.d[rk];
        re._retry = 1;
        S.rounds.push(re);
      }
      if (S.roundIdx + 1 >= S.rounds.length) { stageClear(); return; }
      startRound(S.roundIdx + 1);
    } else {
      S.roundIdx = (S.roundIdx + 1) % S.rounds.length;
      startRound(S.roundIdx);
    }
  }

  /* ------------------------------------------------------------- 피드백 */
  var fbTimer = 0;
  /* note = 영수증·상태 줄, recap = 학습 정리 줄 (색을 갈라 읽는 순서를 만든다) */
  function fbCard(good, title, note, recap, holdMs) {
    if (!el.feed) return;
    el.feed.className = 'feed on' + (good ? ' good' : '');
    el.feed.innerHTML = '<b>' + esc(title) + '</b>'
      + (note ? '<span>' + esc(note) + '</span>' : '')
      + (recap ? '<span class="feed-recap">' + esc(recap) + '</span>' : '');
    if (el.combo_pop && el.combo_pop.classList.contains('show')) placeComboLane();
    var hold = holdMs || (good ? 2100 : 2600);
    el.feed._until = Date.now() + hold;
    clearTimeout(fbTimer);
    fbTimer = setTimeout(function () {
      el.feed.className = 'feed' + (good ? ' good' : '');
      el.feed._until = 0;
    }, hold);
  }
  /* 코드별 한 줄 원칙 — data.js note는 예시 숫자가 지금 주문과 다를 수 있어
     정리 줄에서는 숫자 없는 원칙만 쓴다 (예시 숫자는 식 변환이 맡는다) */
  var RECAP_RULE = {
    'coef-order': '수는 문자 앞에 써요',
    'sym-keep': '곱셈 기호 ×는 생략해요',
    'add-confuse': '곱셈은 더하는 게 아니에요',
    'div-order': '나누는 수가 분모(아래)로 가요',
    'one-omit': '계수 1은 쓰지 않아요(부호는 남아요)',
    'pow-confuse': 'x×x는 x², x+x는 2x예요',
    'paren-miss': '괄호 전체가 대상이에요',
    'coef-drop': '계수는 문자와 곱해요',
    'op-drop': '대입 뒤 +, − 계산까지 마저 해요',
    'sign-drop': '음수는 괄호째 넣고 부호를 챙겨요',
    'square-sign': '괄호 안 부호까지 제곱, 괄호 밖 −는 그대로예요',
    'div-sign': '나눗셈 결과의 부호를 챙겨요',
    'like-term': '문자 부분이 같은 항끼리만 합쳐요',
    'diff-term': '문자항과 상수항은 합쳐지지 않아요',
    'dist-miss': '괄호 안 모든 항에 곱해요',
    'minus-paren': '괄호를 풀면 부호가 모두 바뀌어요',
    'eq-both': '양변에 같은 연산을 해요',
    'sign-flip': '붙은 수는 반대 부호로 없애요',
    'wrong-inverse': '곱해진 수는 나누고, 나눠진 수는 곱해요',
    'wrong-op': '붙은 수부터 없애고 마지막에 계수로 나눠요',
    'story-sign': '문장의 부호를 그대로 옮겨요',
    'story-order': '문장의 순서를 그대로 옮겨요'
  };
  /* 지금 주문의 식 변환 + 원칙 한 줄.
     예전 서빙 문구는 merge면 무조건 '같은 항끼리 합쳤어요'라 분배법칙
     주문에서도 틀린 정리를 했고, pick·scale은 정답만 반복했다. */
  function recapLine() {
    var rd = R && R.d ? R.d : null;
    if (!rd) return '정답이에요.';
    var rule = RECAP_RULE[rd.code] || '';
    var core;
    if (rd.k === 'scale') {
      /* R10: 대체 풀이 경로(paths[1])로 풀었으면 그 경로의 연산을 적는다 —
         예전엔 기본 경로(rd.steps)를 읽어, ÷2를 먼저 한 학생의 한 줄 정리에
         하지 않은 '−3 → ÷2'가 남았다(87812bd8이 진행 이름표만 고치고 여기를 빠뜨림) */
      var ops = scaleSteps().map(function (st) { return st.op; }).join(' → ');
      core = rd.ex + ' → ' + rd.out + (ops ? ' (양변에 ' + ops + ')' : '');
      rule = '양변에 같은 연산을 하면 등식이 유지돼요';
    } else if (rd.k === 'merge') {
      core = rd.ex + ' = ' + rd.out;
    } else if (/[가-힣]/.test(rd.ex || '')) {
      core = '식으로 세우면 ' + rd.out; /* 문장 주문은 문장을 되풀이하지 않는다 */
    } else {
      var assign = wrongAssign(rd);
      core = assign ? rd.ex + '에 ' + assign + ' 대입 → ' + rd.out
        : rd.ex + ' = ' + rd.out;
    }
    return core + (rule ? ' · ' + rule + '.' : '.');
  }

  /* --------------------------------------------------------------- fx */
  function burst(x, y, n, colors, power) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = (60 + Math.random() * 180) * (power || 1);
      pushPart({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
        life: 0, max: 0.5 + Math.random() * 0.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        r: 2 + Math.random() * 4, spin: Math.random() * 6
      });
    }
  }
  function addText(x, y, txt, color, size) {
    if (!S) return;
    if (S.texts.length >= 60) S.texts.splice(0, S.texts.length - 59);
    S.texts.push({ x: x, y: y, txt: txt, color: color, size: size || 16, life: 0, max: 1.1 });
  }
  function ringFx(x, y, r0, r1, color) {
    if (!S) return;
    if (S.rings.length >= 80) S.rings.splice(0, S.rings.length - 79);
    S.rings.push({ x: x, y: y, r0: r0, r1: r1, color: color, life: 0, max: 0.5 });
  }

  /* =====================================================================
     업데이트
     ===================================================================== */
  function update(dt, realDt) {
    if (!S || screen !== 'play') return;
    if (!(dt > 0) || !isFinite(dt)) dt = 0; /* NaN·음수 dt가 전 상태를 오염시키지 않게 */
    /* 실제 경과(rd) — 게임 dt는 0.05에서 잘리지만, 타임어택 60초 시계는
       프레임이 느린 기기에서도 벽시계처럼 흘러야 해서 따로 받는다 */
    var rd = (realDt > 0 && isFinite(realDt)) ? realDt : dt;
    coachUpdate(dt); /* 코치 단계 노출 시간 — 일시정지·오답 카드 동안은 update가 멈춰 함께 멈춘다 */
    /* 한 번 NaN이 된 수치(점수·하트·타이머)는 스스로 회복하지 못하므로 여기서 되돌린다 */
    S.t = fin(S.t, 0); S.score = fin(S.score, 0); S.combo = fin(S.combo, 0);
    S.maxCombo = fin(S.maxCombo, 0); S.fever = fin(S.fever, 0);
    S.hp = fin(S.hp, S.maxHp || 3); S.shake = fin(S.shake, 0);
    S.flash = fin(S.flash, 0); S.ovenHot = fin(S.ovenHot, 0);
    if (mode === 'timeattack') S.timeLeft = fin(S.timeLeft, 0);
    /* 공방 수치도 같은 규칙 — coins가 NaN이면 표시·레벨·업그레이드가 영영 멈춘다 */
    if (S.shop) {
      var shp = S.shop;
      shp.coins = Math.max(0, fin(shp.coins, 0));
      if (shp.shown !== null && shp.shown !== undefined) shp.shown = clamp(fin(shp.shown, shp.coins), 0, shp.coins);
      shp.level = shopLevelOf(shp.coins);
      shp.served = Math.max(0, fin(shp.served, 0));
      shp.tips = Math.max(0, fin(shp.tips, 0));
      shp.annoyedUntil = fin(shp.annoyedUntil, 0);
      shp.pendingUp = clamp(Math.round(fin(shp.pendingUp, 0)), 0, 5);
    }
    if (S.boss) {
      S.boss.hp = clamp(fin(S.boss.hp, S.boss.max || 0), 0, S.boss.max || 0);
      S.boss.hit = fin(S.boss.hit, 0); S.boss.intro = fin(S.boss.intro, 0);
      S.boss.speechT = fin(S.boss.speechT, 0); S.boss.deadT = fin(S.boss.deadT, 0);
    }
    if (R) {
      R.t = fin(R.t, 0); R.pT = fin(R.pT, 0); R.mistakes = fin(R.mistakes, 0);
      R.grace = Math.max(0, fin(R.grace, 0));
      /* 칩·항·탄환 좌표/타이머가 NaN이면 출구·명중 판정이 전부 거짓이 돼
         라운드가 소프트락된다(pick은 제한시간도 없다) — 자리로 되돌린다 */
      R.belt.concat(R.chips).forEach(function (it, ix) {
        it.w = fin(it.w, 80); if (!(it.w > 0)) it.w = 80;
        it.h = fin(it.h, 44); if (!(it.h > 0)) it.h = 44;
        it.cool = Math.max(0, fin(it.cool, 0));
        it.wrongT = Math.max(0, fin(it.wrongT, 0));
        it.landT = Math.max(0, fin(it.landT, 0));
        if (!isFinite(it.off)) it.off = 1.15 + ix * 0.38; /* 오른쪽에서 다시 실려 온다 */
        if (it.state === 'belt' && (!isFinite(it.x) || !isFinite(it.y))) {
          it.x = it.off * view.w; it.y = view.h * 0.77;
        }
        if (it.state === 'fly' && (!isFinite(it.sx) || !isFinite(it.sy) || !isFinite(it.flyT))) {
          it.sx = fin(it.x, view.w / 2); it.sy = fin(it.y, view.h / 2);
          it.flyT = fin(it.flyT, 0);
          it.flyDur = fin(it.flyDur, 0.42); if (!(it.flyDur > 0)) it.flyDur = 0.42;
        }
        if (it.state === 'return' && (!it.ret || !isFinite(it.ret.fx) || !isFinite(it.ret.t))) {
          it.state = 'belt'; it.ret = null;
        }
      });
      var needLayout = false;
      R.tokens.forEach(function (t) {
        t.w = fin(t.w, 80); if (!(t.w > 0)) t.w = 80;
        t.h = fin(t.h, 46); if (!(t.h > 0)) t.h = 46;
        if (!isFinite(t.hx) || !isFinite(t.hy)) needLayout = true;
        if (!isFinite(t.x) || !isFinite(t.y)) { t.x = fin(t.hx, view.w / 2); t.y = fin(t.hy, view.h / 2); }
        if (t.state === 'pop' && (!isFinite(t.px) || !isFinite(t.py) || !isFinite(t.pop))) {
          t.state = 'bench'; t.alpha = 1; t.x = fin(t.hx, t.x); t.y = fin(t.hy, t.y);
        }
        if (t.state === 'bounce' && (!t.bounce || !isFinite(t.bounce.t))) {
          t.state = 'bench'; t.bounce = null; t.x = fin(t.hx, t.x); t.y = fin(t.hy, t.y);
        }
      });
      if (needLayout) layoutRound();
      R.bullets.forEach(function (b) {
        if (!isFinite(b.t)) b.t = fin(b.dur, 0.34); /* 명중을 앞당겨 입력 잠금을 푼다 */
      });
      if (R.scale) {
        R.scale.tilt = fin(R.scale.tilt, 0); R.scale.tiltV = fin(R.scale.tiltV, 0);
        R.scale.flash = fin(R.scale.flash, 0); R.scale.dipY = fin(R.scale.dipY, 0);
      }
      if (R.mergeFx && !isFinite(R.mergeFx.t)) R.mergeFx = null;
      if (R.drag && (!isFinite(R.drag.tx) || !isFinite(R.drag.ty))) {
        var dt9 = R.drag.t;
        if (R.d.k === 'merge') { dt9.state = 'bench'; dt9.x = dt9.hx; dt9.y = dt9.hy; }
        else if (R.d.k === 'scale') dt9.state = 'belt';
        R.drag = null; R.sel = null;
      }
    }
    /* 파티클 상한 — 정상 플레이에서는 닿지 않는 값이라 연출은 그대로고,
       비정상 누적(연속 서빙·재시작 겹침) 때만 오래된 것부터 버린다 */
    if (S.parts.length > PART_CAP) S.parts.splice(0, S.parts.length - PART_CAP);
    if (S.texts.length > 60) S.texts.splice(0, S.texts.length - 60);
    if (S.rings.length > 80) S.rings.splice(0, S.rings.length - 80);
    S.t += dt;
    if (S.fever > 0) {
      /* 피버 타이머는 손쓸 수 있는 시간에만 흐른다 — 정답 칩 대기·오답
         유예·서빙 전환(R.done) 동안은 멈춰 칩 순서 운으로 식지 않는다 */
      if (!(R && (R.done || patienceHold()))) S.fever -= dt;
      if (S.fever <= 0) {
        S.fever = 0; S._feverEnding = false; S._ff = 0;
        document.body.classList.remove('fever', 'fever-ending');
        /* 꺼지는 순간 액자가 한 번 식는 연출 — 끊김(실패)과 달리 부드럽게 */
        document.body.classList.add('fever-out');
        clearTimeout(update._feverOutT);
        update._feverOutT = setTimeout(function () {
          document.body.classList.remove('fever-out');
        }, 700);
        resetFeverBadge();
        /* 자연 종료는 실패가 아니다 — 콤보는 남아 있고 다음 3의 배수에서
           재점화된다는 것까지 말해 줘야 '점수가 왜 줄었지'가 아니라
           '조금만 더 쌓자'가 된다 */
        var nextInF = 3 - (S.combo % 3);
        comboPop('피버 종료', 'fever-end',
          S.combo >= 3 ? S.combo + '연속 유지 중 — ' +
              (nextInF === 1 ? '다음 서빙에 재점화'
                : nextInF + '번 더 서빙하면 재점화 (' + (S.combo + nextInF) + '연속)')
            : '3연속부터 다시 피버', 1150);
        SFX.play('feverEnd'); /* 피버가 꺼진 걸 귀로도 알린다 — 아주 작게 */
        syncHud(); /* 콤보 필의 🔥·fever 표시도 같이 끈다(다음 이벤트까지 남던 것) */
        var rxF = rxState();
        if (rxF && (rxF.mood === 'idle' || rxF.mood === 'nod' || rxF.mood === 'fever')) {
          chefReact('nod', '피버 끝! 콤보 다시 쌓자', 0.8);
        }
      } else if (el.hud_fever) {
        /* 남은 시간을 게이지(--ff)와 숫자(0.1초 단위)로 함께 보여 준다 —
           게이지만으로는 다음 점화까지 버틸 수 있는지가 안 읽힌다 */
        var ffr = clamp(S.fever / FEVER_DUR, 0, 1);
        if (Math.abs(ffr - (S._ff || 0)) > 0.015) {
          S._ff = ffr;
          el.hud_fever.style.setProperty('--ff', ffr.toFixed(3));
        }
        var feverTxt = narrowHud() ? ('FEVER ' + (S.fever > 0 ? Math.ceil(S.fever) : 0) + 's')
          : ('FEVER ×1.5 ' + S.fever.toFixed(1) + 's');
        if (el.hud_fever.textContent !== feverTxt) el.hud_fever.textContent = feverTxt;
        var feverSec = Math.ceil(S.fever);
        if (el.hud_fever._sec !== feverSec) {
          el.hud_fever._sec = feverSec;
          el.hud_fever.setAttribute('aria-label',
            '피버 중, 기본 점수 1.5배, 약 ' + feverSec + '초 남음');
        }
        var feverEnding = S.fever <= FEVER_WARN;
        if (S._feverEnding !== feverEnding) {
          S._feverEnding = feverEnding;
          el.hud_fever.classList.toggle('ending', feverEnding);
          document.body.classList.toggle('fever-ending', feverEnding);
          if (feverEnding) SFX.play('feverWarn'); /* 깜빡임 시작(남은 1.5초)과 같은 순간 */
        }
      }
    }
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 3);
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 2.2);
    if (S.ovenHot > 0) S.ovenHot = Math.max(0, S.ovenHot - dt * 1.4);
    if (S.boss && S.boss.hit > 0) S.boss.hit = Math.max(0, S.boss.hit - dt * 2);

    /* 영역 E — 반응 타이머 · 배너 · 보스 상태 */
    /* 배너(반투명 띠)가 떠 있는 동안에는 말풍선 시계를 멈춘다 — 보스 등장·분노·격파
       배너 뒤로 셰프·보스 말풍선이 비쳐 배너 문장과 글자가 겹쳐 보였다(실플레이).
       배너가 걷힌 뒤 처음부터 다시 읽히도록 타이머를 얼려 두고, 그리는 쪽에서도 숨긴다. */
    var banUp = !!(S && S.banner);
    var rx = rxState();
    if (rx) {
      if (rx.t > 0) { rx.t -= dt; if (rx.t <= 0) rx.mood = 'idle'; }
      if (rx.bubbleT > 0 && !banUp) { rx.bubbleT -= dt; rx.bubbleAge = (rx.bubbleAge || 0) + dt; }
      /* 대사 큐 — 앞 대사가 끝나면 다음 대사가 이어진다 */
      if (rx.bubbleT <= 0 && rx.queue && rx.queue.length && R && !R.done) {
        var q = rx.queue.shift();
        chefReact(q.mood, q.bubble, q.dur, { force: true });
      }
      /* 손님 인내심 임박을 셰프가 먼저 알아챈다 — 라운드당 구간마다 한 번 */
      if (R && !R.done && !patienceHold()) {
        var pfNow = patienceFrac();
        if (pfNow < 0.3 && !R.warned30) {
          R.warned30 = true;
          chefReact('worry', '손님이 기다리고 있어, 서두르자!', 1.0);
        } else if (pfNow < 0.15 && !R.warned15) {
          R.warned15 = true;
          chefReact('worry', '인내심이 얼마 안 남았어!', 1.0);
        }
      }
      /* 대기 연출 — 오래 조용하면 셰프가 생각에 잠긴다(대사 없음, 입력 무관) */
      if (!RM && R && !R.done && rx.mood === 'idle' && rx.bubbleT <= 0 && S.fever <= 0) {
        rx.idleT = (rx.idleT || 0) + dt;
        if (rx.idleT > 5.5) { rx.idleT = 0; chefReact('think', '', 1.15); }
      } else if (rx.mood !== 'idle') rx.idleT = 0;
      if (S.fever > 0 && !RM) { /* 피버 동안 셰프 발밑에서 불꽃이 계속 오른다 */
        rx.emit -= dt;
        if (rx.emit <= 0) {
          rx.emit = 0.14;
          var fcp = chefPoint();
          emitFx(fcp.x + (Math.random() - 0.5) * fcp.ch * 0.55, fcp.y - fcp.ch * 0.12, 2, 'flame', ['#ffc53d', '#ff9f43', '#ffe681']);
        }
      }
    }
    if (S.banner) { S.banner.t += dt; if (S.banner.t >= S.banner.dur) { S.banner = null; S.startBan = false; } }
    if (S.upFx) { S.upFx.t += dt; if (S.upFx.t >= S.upFx.dur) S.upFx = null; }
    if (S.boss) {
      var bo = S.boss;
      if (bo.intro > 0) {
        bo.intro = Math.max(0, bo.intro - dt * 0.87); /* 약 1.15초 낙하 */
        if (bo.intro === 0 && !bo.landed) {
          /* 착지 순간 — 흔들림·먼지 링·쿵 소리·위협 대사가 여기서 터진다.
             등장 배너가 사라지는 시점과 맞물려 보스가 화면을 차지한다. */
          bo.landed = 1;
          bo.landT = 1;
          bo.hpPulse = 1;
          var lp = bossAnchor();
          ringFx(lp.x, lp.y + 2, 10, bossBh() * 0.85, 'rgba(160,110,200,0.85)');
          burst(lp.x, lp.y - 4, 18, ['#d8c8f0', '#c86bd8', '#ffd166'], 1.0);
          emitFx(lp.x, lp.y - bossBh() * 0.30, 8, 'drop', ['#e9d5ff', '#ffffff']);
          if (!RM) S.shake = Math.max(S.shake, 0.72);
          SFX.play('bossLand');
          bossSay('내 믹서를 멈출 수 있을까?', 2.1);
        }
      }
      if (bo.landT > 0) bo.landT = Math.max(0, bo.landT - dt * 2.4);
      if (bo.enrageT > 0) bo.enrageT = Math.max(0, bo.enrageT - dt * 0.85);
      if (bo.hpPulse > 0) bo.hpPulse = Math.max(0, bo.hpPulse - dt * 1.9);
      if (bo.taunt > 0) bo.taunt = Math.max(0, bo.taunt - dt * 1.6);
      if (bo.speechT > 0 && !banUp) bo.speechT -= dt; /* 배너 위 말풍선 겹침 방지 — 배너가 걷힌 뒤부터 말한다 */
      if (bo.dead) bo.deadT = (bo.deadT || 0) + dt;
      if (bo.hpShow === undefined) bo.hpShow = bo.hp;
      /* HP 잔상 — 피격 직후(hpPulse 높을 때)는 방금 잃은 칸을 붙들고 있다가
         뒤늦게 닳는다. 바로 줄면 어느 칸이 사라졌는지 눈이 못 따라간다. */
      if ((bo.hpPulse || 0) < 0.55) bo.hpShow += (bo.hp - bo.hpShow) * Math.min(1, dt * 3.2);
      if (!RM && bo.landed) {
        var bp = bossAnchor(), bhB = bossBh();
        if (bo.dead && (bo.deadT || 0) < 1.25) { /* 격파 연기 */
          bo.emit = (bo.emit || 0) - dt;
          if (bo.emit <= 0) {
            bo.emit = 0.16;
            emitFx(bp.x + (Math.random() - 0.5) * bhB * 0.7, bp.y - bhB * 0.55, 2, 'drop', ['#cfd8e6', '#e9d5ff']);
          }
        } else if (bo.enraged && !bo.dead) { /* 분노 증기 — 더 잦고 뜨겁게 */
          bo.emit = (bo.emit || 0) - dt;
          if (bo.emit <= 0) {
            bo.emit = 0.15;
            emitFx(bp.x + (Math.random() - 0.5) * bhB * 0.75, bp.y - bhB * 0.82, 2, 'drop', ['#ffffff', '#ffd0d9']);
            if (Math.random() < 0.4) emitFx(bp.x + (Math.random() - 0.5) * bhB * 0.6, bp.y - bhB * 0.5, 1, 'spark', ['#ff8fa3', '#ffd166']);
          }
        } else if (!bo.dead) { /* 평소에도 믹서가 거품을 뿜는다 — 살아 있는 상대 */
          bo.foamT = (bo.foamT === undefined ? 1.2 : bo.foamT) - dt;
          if (bo.foamT <= 0) {
            bo.foamT = 1.1 + Math.random() * 0.9;
            emitFx(bp.x + (Math.random() - 0.5) * bhB * 0.5, bp.y - bhB * 0.86, 2, 'drop', ['#e9d5ff', '#ffffff']);
          }
        }
      }
    }

    /* 타이머 — 60초 타임어택은 벽시계(rd)로 고정한다.
       게임 dt는 0.05에서 잘려 프레임이 느리면 60초가 그만큼 늘어지고, 예전에는
       오답 반동(pickReject) 동안 시계를 함께 멈춰 실제 경과가 60초를 넘겼다.
       이제 실제 경과만큼만 줄고, 일시정지·오답 카드처럼 update가 멈춘 동안에는
       흐르지 않는다. 시작 배너가 걷혀질 때까지(S.taGrace)는 60초를 재지 않는다. */
    if (mode === 'timeattack') {
      if (S.taGrace > 0) {
        /* 시작 배너를 읽는 시간(S.taGrace)은 60초 밖이다 — 리포트 '걸린 시간'에서도
           빼도록 실제 경과를 run.taGraceMs에 모아 둔다(예전엔 60초 판이 1분 02초로 적혔다) */
        var tg0 = S.taGrace;
        S.taGrace = Math.max(0, fin(S.taGrace, 0) - rd);
        if (run) run.taGraceMs = (run.taGraceMs || 0) + Math.max(0, tg0 - S.taGrace) * 1000;
      } else {
      S.timeLeft -= rd;
      /* 영역 C(r5): 절반 지점에서 개인 최고와 견준 페이스를 한 번만 알리고,
         마지막 10초는 라스트 러시로 선언한다(보너스 ×2·벨트 가속은
         speedBonusPts·pickSpeedFrac가 같은 timeLeft 조건으로 적용) */
      if (!S.taHalf && S.timeLeft <= 30 && S.timeLeft > 10) {
        S.taHalf = true;
        var pace = taPace(), pb = (run && run.prevBest) || 0;
        comboPop('⏱ 절반 지났어요', 'tier1',
          '서빙 ' + (run ? run.correct : 0) + '개' +
          (pace !== null ? ' · 지금 페이스 예상 ' + fmtNum(pace) + '점' : '') +
          (pb ? ' · 최고 ' + fmtNum(pb) + '점' : ''), 1250);
      }
      if (!S.taRush && S.timeLeft <= 10 && S.timeLeft > 0) {
        S.taRush = true;
        document.body.classList.add('ta-rush');
        comboPop('🔥 라스트 러시!', 'fever tier3',
          '마지막 10초 · 빠른 서빙 보너스 ×2 · 벨트 가속', 1300);
        SFX.play('fever');
        syncHud();
      }
      if (S.timeLeft <= 5 && S.timeLeft > 0) {
        var t3sec = Math.ceil(S.timeLeft);
        if (t3sec !== S.taBeep) { S.taBeep = t3sec; SFX.play('countdown', { n: t3sec }); /* 남은 초 — 줄수록 높게(audio.js) */ }
      }
      if (S.timeLeft <= 0) { S.timeLeft = 0; endRun(); return; }
      }
    }
    /* 무한 모드 scale 벨트 가속은 아래 beltSpeed 식 하나로만 한다.
       예전엔 S.speed(30초마다 +16%, 무상한)를 겹쳐 곱해 3분이면
       0.67W/초(칩 루프 1.5초), 10분이면 1.43W/초까지 폭주했다. */

    if (!R) return;
    R.t += dt;

    /* 영역 A: 인내심 시계는 손쓸 수 있는 구간에만 전진한다.
       유예는 실시간으로 소모되고, 그 뒤에도 정답이 아직 안 왔으면
       patienceHold()의 'wait'가 멈춤을 이어받는다. 벨트 자체는
       아래에서 실시간으로 계속 움직인다. */
    if (R.grace > 0) R.grace = Math.max(0, R.grace - dt);
    else if (!R.done && !patienceHold() && !startBanActive()) R.pT = (R.pT || 0) + dt;

    /* 라운드 제한 시간 — 인내심 게이지와 같은 시계(R.pT) */
    if (S.roundLimit > 0 && !R.done && !QA_FREEZE) {
      var left = S.roundLimit - patienceElapsed();
      if (left <= 0 && !R.timeout) {
        R.timeout = true;
        timeoutRound();
      }
    }

    var G = R.G || geom();
    /* scale 칩 벨트 속도. 캠페인은 ④ 등식의 성질 첫 등장이라 0.185
       (칩 루프 5.4초·칩 간격 1.35초)로 늦추고 보스 ⑤만 0.20(루프 5초).
       타임어택·무한은 0.175에서 초당 0.0018씩 올라 0.30(루프 3.3초·
       칩 간격 0.83초)에서 캡 — 예전 상한 0.34는 칩이 0.73초 간격으로
       지나가 정답 칩을 잡는 것 자체가 반응 속도 시험이 됐다.
       pick은 pickBeltSpeed 곡선을 쓴다. */
    var beltSpeed = G.W * (S.stageIdx === 3 ? 0.185 : 0.20);
    /* 영역 C(r5): 저울 칩 속도도 모드 곡선을 따른다 — 타임어택은 시간으로
       가파르게(상한 0.31), 무한은 웨이브 단계로(상한 0.29, 하트 3개 보호) */
    if (mode === 'timeattack') {
      beltSpeed = G.W * Math.min(0.31, 0.185 + S.t * 0.0022 +
        (S.timeLeft <= 10 ? (10 - Math.max(0, S.timeLeft)) * 0.0015 : 0));
    } else if (mode === 'endless') {
      beltSpeed = G.W * Math.min(0.29, 0.170 + (endlessWave() - 1) * 0.012 + S.t * 0.0003);
    }
    if (QA_FREEZE) beltSpeed = 0;
    else if (QA_SLOW) beltSpeed *= 0.25;
    else if (easyK()) beltSpeed *= 0.78; /* 1단계: 저울 칩도 천천히 — 붙이기·저울에 쓸 시간 확보 */
    var pickSpeed = R.d.k === 'pick' ? pickBeltSpeed(G) : 0;
    var pickMove = pickSpeed, pickDecided = false;
    if (R.d.k === 'pick') {
      R.beltSpeedNow = pickSpeed;
      if (R.gateFlash > 0) R.gateFlash = Math.max(0, R.gateFlash - dt / 0.55);
      if (R.passFx) { R.passFx.t += dt; if (R.passFx.t > 1.05) R.passFx = null; }
      if (R.pickGhost) { R.pickGhost.t += dt; if (R.pickGhost.t > 0.45) R.pickGhost = null; }
      if (R.pickReject) {
        /* 오답 반동 — 벨트를 멈춘 채(아래 pickMove=0) 칩이 떨다 버려진다.
           벨트가 계속 가면 반동 중 정답이 출구를 빠져나가 이중 처벌이
           되므로, 인내심(patienceHold 'reject')·타임어택 시계와 함께
           전부 멈춘다. 끝나면 그제야 badHit이 카드·콤보·하트를 처리한다. */
        var rj = R.pickReject;
        rj.t += dt;
        var rk2 = clamp(rj.t / rj.dur, 0, 1);
        var toss = clamp((rk2 - 0.55) / 0.45, 0, 1);
        rj.it.x = rj.it.rejX + (RM ? 0 : Math.sin(rj.t * 46) * 4.5 * (1 - rk2));
        rj.it.y = rj.it.rejY + (RM ? 0 : toss * toss * G.chipH * 1.15);
        rj.it.alpha = 1 - toss * 0.85;
        rj.it.rejK = rk2;
        pickMove = 0;
        if (rk2 >= 1) {
          R.pickReject = null;
          rj.it.state = 'gone';
          rj.it.alpha = 1;
          badHit(rj.code, rj.label, null,
            '오답을 담았어요 — ' + penaltyClause(rj.cut, 40) + '. 오답은 그냥 보내세요.');
          syncHud();
          if (screen !== 'play') return; /* 무한 모드 종료 등으로 화면이 바뀌었으면 여기서 끝 */
        }
      }
      /* 정답 비행 중이면 라운드는 결정됐다 — 출구 경고·흘려보내기 보상·
         심박 틱을 끄고 게이트를 초록으로 가라앉힌다(drawBelt와 공유) */
      pickDecided = R.belt.some(function (c) { return c.state === 'fly'; });
    }

    /* 벨트 이동 */
    if (R.d.k === 'pick' || R.d.k === 'scale') {
      R.belt.concat(R.chips).forEach(function (it) {
        if (it.wrongT > 0) it.wrongT = Math.max(0, it.wrongT - dt);
        if (it.landT > 0) it.landT = Math.max(0, it.landT - dt);
        if (it.cool > 0) {
          it.cool = Math.max(0, it.cool - dt);
          /* 식은 칩이 다시 잡을 수 있게 되는 순간을 링으로 알린다 */
          if (it.cool === 0 && R.d.k === 'scale' && (it.state === 'belt' || it.state === 'return')) {
            ringFx(it.x, it.y, 6, Math.max(30, it.w * 0.55), 'rgba(31,157,99,0.75)');
          }
        }
        if (it.state === 'fly') {
          /* 서빙 비행 3박자 — ① 집어 올리기(앞 18% 제자리 팝) ② 포물선
             비행(easeInOut + 속도 방향 스트레치·기울기·궤적 잔상·반짝임)
             ③ 오븐으로 빨려듦(도착 전 오븐 불빛 예열 + whoosh, 착지 스쿼시).
             예전 선형 활공은 담은 칩이 종이처럼 미끄러져 서빙 순간과
             이어지지 않았다. */
          it.flyT = (it.flyT || 0) + dt;
          var dur = it.flyDur || 0.42;
          var k = Math.min(1, it.flyT / dur);
          var tg = S.boss ? A.iu(A.anchor().boss[0], A.anchor().boss[1]) : G.oven;
          var lift = clamp(k / 0.18, 0, 1);
          var fk = clamp((k - 0.14) / 0.86, 0, 1);
          var fe = RM ? fk : (fk < 0.5 ? 4 * fk * fk * fk : 1 - Math.pow(-2 * fk + 2, 3) / 2);
          var arcH = RM ? 0 : Math.min(G.H * 0.16, Math.hypot(tg.x - it.sx, tg.y - it.sy) * 0.22);
          var px0 = it.x;
          it.x = it.sx + (tg.x - it.sx) * fe;
          it.y = it.sy + (tg.y - it.sy) * fe - Math.sin(fe * Math.PI) * arcH
            - Math.sin(lift * Math.PI * 0.5) * (RM ? 0 : 12) * (1 - fe);
          var pop = RM ? 1 : 1 + 0.14 * Math.sin(lift * Math.PI) * (1 - fk);
          var dive = clamp((fk - 0.82) / 0.18, 0, 1);
          it.scale = (1 - fe * 0.42) * pop;
          it.flySx = 1 + (RM ? 0 : 0.16 * Math.sin(fe * Math.PI)) - dive * 0.10;
          it.flySy = 1 - (RM ? 0 : 0.10 * Math.sin(fe * Math.PI))
            + (RM ? 0 : 0.22 * Math.sin(dive * Math.PI));
          it.flyRot = RM ? 0 : clamp((it.x - px0) * 0.004, -0.16, 0.16)
            + Math.sin(fe * Math.PI) * clamp((tg.x - it.sx) * 0.00012, -0.10, 0.10);
          it.flyK = k;
          if (!RM) {
            it.trailT = (it.trailT || 0) - dt;
            if (it.trailT <= 0 && fk > 0 && fk < 1) {
              it.trailT = 0.028;
              (it.flyTrail = it.flyTrail || []).push({ x: it.x, y: it.y, s: it.scale });
              if (it.flyTrail.length > 14) it.flyTrail.shift();
            }
            if (fk > 0.1 && fk < 0.95 && Math.random() < 0.55) {
              emitFx(it.x, it.y, 1, 'spark', ['#ffd166', '#fff3c4', '#8fd8c9']);
            }
          }
          if (!S.boss) S.ovenHot = Math.max(S.ovenHot, fe * 0.85); /* 도착 전 예열 */
          if (!it.ovenPlayed && fk >= 0.80) {
            it.ovenPlayed = true;
            if (!S.boss) SFX.play('oven'); /* 빨려드는 whoosh — 서빙 종 직전 */
          }
          if (k >= 1 && it.state === 'fly') {
            it.state = 'gone';
            it.flyTrail = null;
            if (R.d.k === 'pick' && !R.done) {
              if (!RM) S.shake = Math.max(S.shake, 0.16); /* 착지 톡 */
              serve('pick');
            }
          }
          return;
        }
        if (it.state === 'return' && it.ret) {
          var rk = Math.min(1, (it.ret.t += dt / (it.ret.dur || 0.38)));
          /* easeOutBack — 제자리를 살짝 지나쳤다가 튕겨 앉는다(merge와 같은 감각) */
          var re = RM ? rk : 1 + 2.0 * Math.pow(rk - 1, 3) + 1.0 * Math.pow(rk - 1, 2);
          it.x = it.ret.fx + (it.ret.tx - it.ret.fx) * re;
          it.y = it.ret.fy + (it.ret.ty - it.ret.fy) * re - Math.sin(rk * Math.PI) * (it.ret.hop || 22);
          it.alpha = it.cool > 0 ? 0.55 : 1;
          if (rk >= 1) {
            var rkind = it.ret.kind;
            it.state = 'belt'; it.x = it.ret.tx; it.y = it.ret.ty; it.ret = null;
            it.landT = 0.20;
            if (rkind === 'wrong') ringFx(it.x, it.y, 6, Math.max(30, it.w * 0.55), 'rgba(226,87,111,0.8)');
            else if (rkind === 'miss') ringFx(it.x, it.y, 6, Math.max(26, it.w * 0.48), 'rgba(125,141,166,0.7)');
          }
          return;
        }
        if (it.state !== 'belt') return;
        if (R.d.k === 'pick') {
          /* 한 번만 지나간다 — 왼쪽 출구를 빠져나가면 돌아오지 않는다.
             오답 반동 중에는 pickMove=0이라 벨트 전체가 멈춰 선다. */
          it.off -= (pickMove * dt) / G.W;
          it.x = it.off * G.W;
          it.y = G.beltY;
          it.alpha = 1;
          /* 출구 심박 틱 — eta 1.05·0.62·0.22초에 한 번씩, 어느 칩이든
             같은 규칙이라 정답 표시가 아니다. 간격(0.43·0.40초)은 오디오
             틱 쿨다운(380ms)보다 넓어 세 번 다 들리고, 출구가 가까울수록
             박동이 조여드는 긴장이 귀로도 온다. 느린 기기에서 한 프레임에
             여러 단계를 건너뛰면 지난 단계는 소리 없이 넘긴다. */
          if (!R.done && !pickDecided && pickMove > 1 && (it.warnN || 0) < 3) {
            var warnAt = [1.05, 0.62, 0.22];
            var etaNow = pickExitEta(it, G);
            if (etaNow <= warnAt[it.warnN || 0]) {
              it.warnN = (it.warnN || 0) + 1;
              while (it.warnN < 3 && etaNow <= warnAt[it.warnN]) it.warnN++;
              SFX.play('tick');
            }
          }
          if (it.x + it.w / 2 < -4) {
            it.state = 'gone';
            it.passed = true;
            if (it.ok) missPick(it);
            else if (!R.done && !pickDecided) {
              /* 오답 흘려보내기 — 칩이 완전히 나간 뒤에야 보상한다(담을 수
                 있는 동안 초록 신호를 주면 그게 곧 답 누설이다). 출구가
                 초록으로 번쩍이고 ✓ 스탬프가 연속 횟수·점과 함께 찍혀
                 '보내는 것도 실력'이 눈에 남는다(점수는 그대로). */
              coachEvent(); /* 오답을 흘려보낸 것도 pick의 핵심 조작이다 */
              R.passStreak = (R.passStreak || 0) + 1;
              R.gateFlash = 1;
              R.passFx = { t: 0, streak: R.passStreak };
              ringFx(16, G.beltY, 8, Math.max(30, G.chipH * 0.72), 'rgba(31,157,99,0.8)');
              if (!RM) burst(18, G.beltY, 6, ['#8fd8c9', '#c8f2df', '#ffd166'], 0.55);
              SFX.play('pass', { n: R.passStreak }); /* 연속으로 보낼수록 음이 오른다 */
              if (R.passStreak === 3 && S.fever <= 0) chefReact('nod', '보내는 것도 실력이야!', 1.0);
            }
          }
          return;
        }
        it.off -= (beltSpeed * dt) / G.W;
        if (it.off * G.W + it.w * 0.5 < -it.w) it.off += 1;
        it.x = it.off * G.W + it.w * 0.5;
        it.y = G.beltY + (G.lanes === 2 && it.lane ? G.laneGap : (G.lanes === 2 ? -G.laneGap : 0));
        it.alpha = it.cool > 0 ? 0.55 : 1;
      });
    }

    /* 탄환 */
    if (R.bullets.length) {
      var sc = R.scale;
      for (var bi = R.bullets.length - 1; bi >= 0; bi--) {
        var b = R.bullets[bi];
        b.t += dt;
        if (b.t >= (b.pan ? (b.dur || 0.34) : 0.24)) {
          /* 명중 — 같은 칩이 양쪽 접시에 동시에 얹힌다.
             양쪽이 똑같이 내려앉고(dip) 같은 연산 배지가 양쪽에 남으며,
             저울은 놓은 쪽으로 살짝 밀렸다가 스프링으로 균형을 되찾는다.
             무작위 기울기가 아니라 '양변에 똑같이 했으니 균형 유지'가
             몸으로 읽히는 순서다 */
          var chip = b.chip;
          var step = b.step || scaleSteps()[R.step];
          var lastStep = R.step + 1 >= scaleSteps().length;
          /* 식 모핑 — 옛 식이 가라앉으며 사라지고 새 식이 팝하며 올라온다.
             순간 교체라 '뭐가 바뀌었지?'였던 착지 프레임을 읽을 수 있게. */
          sc.morph = { fl: R.cur.l, fr: R.cur.r, tl: step.l, tr: step.r, t: 0, last: lastStep };
          R.cur = { l: step.l, r: step.r };
          R.lastOp = step.op; (R.scaleHistory = R.scaleHistory || []).push(step.op);
          R.step++;
          /* 역연산 명중 1회 +25 — merge 합체와 같은 중간 점수. 피버가
             실제로 닿게 된 뒤로는 중간 점수가 서빙 기본점을 넘지 않게
             30→25로 낮췄다(3단계 전부 피버여도 중간 합계 < 서빙 120×1.5). */
          addText(sc.x, sc.y - sc.w * 0.20, '+' + bonus(25) + '점', '#8f6200', 14);
          sc.flash = 1;
          sc.dipT = 0;
          sc.eqPop = 1;
          sc.applied = { label: step.op, t: 0 };
          sc.wasTilt = true; sc.quietSettle = false; sc.settleT = 0;
          if (lastStep) sc.reveal = { t: 0 };
          /* 양쪽 동시 착지라 기울기는 '놓은 쪽으로 살짝'만 — 예전 0.85는
             한쪽에만 얹은 것처럼 크게 출렁여 등식 유지와 어긋났다 */
          if (!RM) sc.tiltV = (sc.tiltV || 0) + (b.side || 1) * (lastStep ? 0.36 : 0.58);
          else { sc.tilt = 0; sc.tiltV = 0; }
          S.shake = Math.max(S.shake, RM ? 0 : 0.35);
          (panCenters() || []).forEach(function (pan) {
            burst(pan.x, pan.y - sc.w * 0.04, lastStep ? 13 : 7,
              ['#ffd166', '#fff3c4', '#8fd8c9'], lastStep ? 1.05 : 0.8);
            ringFx(pan.x, pan.y - sc.w * 0.03, 8, sc.w * (lastStep ? 0.27 : 0.20), 'rgba(255,214,120,0.9)');
          });
          /* 등호 스탬프 — 양변에 똑같이 했으니 = 는 그대로라는 표시가
             저울 중심에서 한 번 찍힌다 */
          ringFx(sc.x, sc.y + sc.w * 0.115, 6, sc.w * 0.13, 'rgba(31,157,99,0.9)');
          if (S.fever <= 0) chefReact('nod', '', 0.4); /* 역연산 명중에 작게 끄덕인다 */
          SFX.play('pan', { n: R.step }); /* 단계마다 반음씩 — 진행이 들린다 */
          markChips();
          if (!lastStep && !R.chips.some(function(c){return c.ok && c.state!=='gone';})) {
            var needOp = scaleSteps()[R.step] && scaleSteps()[R.step].op;
            var spare = R.chips.filter(function(c){return c.state!=='gone' && c!==chip;})[0];
            if (spare && needOp) { spare.label = needOp; spare.cool = 0; spare.wrongT = 0; spare.alpha = 1; spare.state='belt'; markChips(); layoutRound(); }
          }
          R.bullets.splice(bi, 1);
          chip.state = 'gone';
          syncHud();
          syncScalePrompt(); /* 사라진 칩을 뺀 목록으로 aria-label 갱신 */
          if (lastStep) {
            SFX.play('balance');
            if (!RM) later(420, function () { SFX.play('correct'); }); /* 식 모핑(0.42초)이 끝나 새 식이 다 보일 때 */
            /* x 공개 배너와 균형 회복을 다 보고 서빙 — 인내심은 멈춰 있다 */
            later(RM ? 420 : 1020, function () { if (R && !R.done) serve('scale'); });
          }
        }
      }
    }

    /* 저울 흔들림 — 감쇠 스프링이라 0을 지나쳐 반대쪽으로 살짝 갔다가
       잦아들며 수평으로 돌아온다(균형 회복). tiltV는 착지·거부 때만 준다 */
    if (R.d.k === 'scale' && R.scale) {
      var s2 = R.scale;
      if (RM) { s2.tilt = 0; s2.tiltV = 0; s2.dipY = 0; s2.wasTilt = false; }
      else {
        /* 감쇠 스프링 — 0을 지나쳐 반대쪽으로 살짝 갔다가 수평으로 잦아든다.
           예전(k90·c9)보다 주기를 늘려(k72) '흔들리다 멈추는' 과정이 읽힌다 */
        s2.tiltV = (s2.tiltV || 0) + (-s2.tilt * 72 - (s2.tiltV || 0) * 8.2) * dt;
        s2.tilt += s2.tiltV * dt;
        if (Math.abs(s2.tilt) < 0.0004 && Math.abs(s2.tiltV) < 0.004) { s2.tilt = 0; s2.tiltV = 0; }
        /* 균형 회복 순간 — 수평에 닿아 멈추는 프레임을 한 번만 축하한다.
           수평계 버블이 초록으로 바뀌는 것과 같은 순간이라 눈·귀가 맞는다.
           단계가 쌓일수록 음이 올라가고(pass n), 거부 후 회복은 조용히. */
        if (s2.wasTilt && Math.abs(s2.tilt) < 0.005 && Math.abs(s2.tiltV) < 0.035) {
          s2.wasTilt = false;
          s2.settleT = 1;
          if (!s2.quietSettle) {
            ringFx(s2.x, s2.y - s2.w * 0.045, 6, s2.w * 0.16, 'rgba(31,157,99,0.8)');
            if (R.step < R.d.steps.length) SFX.play('settle', { n: Math.max(1, R.step) }); /* pass 바람결과 구분 */
          }
          s2.quietSettle = false;
        }
        /* 양쪽 접시가 똑같이 내려앉았다 올라오는 dip — 빠르게 눌리고
           천천히 돌아와 무게감이 남는다(대칭 sin은 기계적으로 보였다) */
        if (s2.dipT < 1) s2.dipT = Math.min(1, s2.dipT + dt / 0.62);
        var dk = s2.dipT || 0;
        s2.dipY = s2.w * 0.020 * (dk < 0.2
          ? (1 - Math.pow(1 - dk / 0.2, 2))
          : Math.pow(Math.cos((dk - 0.2) / 0.8 * Math.PI / 2), 1.35));
      }
      if (s2.flash > 0) s2.flash = Math.max(0, s2.flash - dt * 1.8);
      if (s2.eqPop > 0) s2.eqPop = Math.max(0, s2.eqPop - dt * 1.7);
      if (s2.reject > 0) s2.reject = Math.max(0, s2.reject - dt * 1.5);
      if (s2.settleT > 0) s2.settleT = Math.max(0, s2.settleT - dt * 1.4);
      if (s2.morph) {
        s2.morph.t += dt;
        if (s2.morph.t > (RM ? 0.05 : 0.42)) s2.morph = null;
      }
      if (s2.reveal) s2.reveal.t += dt;
      if (s2.applied) {
        s2.applied.t += dt;
        if (s2.applied.t > 1.05) s2.applied = null;
      }
      /* 손가락이 멈춰 있어도 기울어지는 접시를 하이라이트가 따라간다.
         속도·스냅 팝은 프레임마다 감쇠해 멈춘 칩이 곧바로 곧게 선다 */
      if (R.drag) {
        var vd = Math.exp(-dt * 7);
        R.drag.vx = (R.drag.vx || 0) * vd;
        R.drag.vy = (R.drag.vy || 0) * vd;
        if (R.drag.snapT > 0) R.drag.snapT = Math.max(0, R.drag.snapT - dt * 4.5);
        refreshDragPan();
      }
    }

    /* 항 애니메이션 */
    if (R.d.k === 'merge') {
      if (R.mergeReject) {
        R.mergeReject.t += dt;
        if (R.mergeReject.t > 1.7) R.mergeReject = null;
      }
      if (R.mergeRejectFx) {
        R.mergeRejectFx.t += dt;
        if (R.mergeRejectFx.t > 0.55) R.mergeRejectFx = null;
      }
      if (R.mergeFx) {
        R.mergeFx.t += dt;
        if (R.mergeFx.t > R.mergeFx.dur) R.mergeFx = null;
      }
      updateMergeDrag(dt);
      R.tokens.forEach(function (t) {
        if (t.shake > 0) t.shake = Math.max(0, t.shake - dt * 3);
        if (t.fresh > 0) t.fresh = Math.max(0, t.fresh - dt * 1.05);
        if (t.landT > 0) t.landT = Math.max(0, t.landT - dt * 4.5);
        if (t.rejectT > 0) t.rejectT = Math.max(0, t.rejectT - dt * 2.2);
        if (t.reject) {
          t.reject.t += dt;
          if (t.reject.t > 0.42) t.reject = null;
        }
        if (t.state === 'bench') {
          /* 새 자리로 미끄러진다 — 합체 뒤 재배치가 눈에 보인다 */
          var glide = Math.min(1, dt * (RM ? 30 : 11));
          t.x += (t.hx - t.x) * glide;
          t.y += (t.hy - t.y) * glide;
          if (Math.abs(t.hx - t.x) < 0.4 && Math.abs(t.hy - t.y) < 0.4) { t.x = t.hx; t.y = t.hy; }
        }
        if (t.state === 'bounce' && t.bounce) {
          var bk = Math.min(1, (t.bounce.t += dt / (t.bounce.dur || 0.42)));
          /* easeOutBack — 제자리를 살짝 지나쳤다가 튕겨 앉는다 */
          var be = RM ? bk : 1 + 2.2 * Math.pow(bk - 1, 3) + 1.2 * Math.pow(bk - 1, 2);
          t.x = t.bounce.fx + (t.hx - t.bounce.fx) * be;
          t.y = t.bounce.fy + (t.hy - t.bounce.fy) * be - Math.sin(bk * Math.PI) * t.bounce.hop;
          if (bk >= 1) {
            var bkind = t.bounce.kind;
            t.state = 'bench'; t.x = t.hx; t.y = t.hy; t.bounce = null;
            t.landT = RM ? 0 : 1; /* 착지 스쿼시 */
            if (bkind === 'miss') SFX.play('bounce');
          }
        }
        if (t.state === 'pop') {
          if (t.popDelay > 0) { t.popDelay -= dt; t.alpha = 0; }
          else {
            /* 두 항이 모이는 동안(앞 30%)은 숨어 있다가 섬광 뒤에 튀어 오른다.
               분배로 두 항이 생기면 시차를 두고 포물선으로 갈라진다. */
            t.pop += dt / (RM ? 0.22 : 0.46);
            var k2 = Math.min(1, t.pop);
            var ke = 1 - Math.pow(1 - k2, 3); /* easeOutCubic */
            t.alpha = clamp((k2 - 0.20) / 0.28, 0, 1);
            t.x = t.px + (t.hx - t.px) * ke;
            t.y = t.py + (t.hy - t.py) * ke - (RM ? 0 : Math.sin(k2 * Math.PI) * (t.popHop || 16));
            if (k2 >= 1) { t.state = 'bench'; t.alpha = 1; t.x = t.hx; t.y = t.hy; t.landT = RM ? 0 : 0.8; }
          }
        }
        if (t.state === 'gone') {
          t.goneT = (t.goneT || 0) + dt;
          t.alpha = Math.max(0, 1 - t.goneT * 4.5); /* 고스트가 대신 모이므로 본체는 빨리 비운다 */
        }
      });
    }

    /* 파티클 */
    for (var i = S.parts.length - 1; i >= 0; i--) {
      var p = S.parts[i];
      /* NaN 파티클은 life>max가 영영 거짓이라 상한까지 쌓인 채 매 프레임 그려진다 */
      if (!isFinite(p.life) || !isFinite(p.max) || !isFinite(p.x) || !isFinite(p.y)) {
        S.parts.splice(i, 1); continue;
      }
      if (p.delay > 0) { p.delay -= dt; continue; } /* 코인·색종이 시차 출발 */
      p.life += dt;
      if (p.homing) { /* 코인 — 2차 베지어 호를 타고 카운터로. 끝에서 가속(easeIn)해 빨려 들어간다 */
        var hk = clamp(p.life / p.max, 0, 1);
        var he = hk * hk * (3 - 2 * hk); /* smoothstep — 출발은 튀고 도착은 흡입 */
        he = Math.pow(he, 1.25);
        var hu = 1 - he;
        p.x = hu * hu * p.sx + 2 * hu * he * p.cxp + he * he * p.tx;
        p.y = hu * hu * p.sy + 2 * hu * he * p.cyp + he * he * p.ty;
        if (p.trail) {
          p.trail.push({ x: p.x, y: p.y });
          if (p.trail.length > 7) p.trail.shift();
        }
        if (hk >= 1) { coinCatchFx(!!p.last); p.life = p.max + 1; }
      } else {
        p.vy += 620 * (p.g === undefined ? 1 : p.g) * dt; /* 하트·불꽃은 떠오른다 */
        if (p.shape === 'confetti') p.vx += Math.sin(p.spin * 2.2) * 26 * dt; /* 팔랑임 */
      }
      if (!p.homing) { p.x += p.vx * dt; p.y += p.vy * dt; }
      p.spin += dt * (p.homing ? 11 : 8);
      if (p.life > p.max) S.parts.splice(i, 1);
    }
    for (var j = S.texts.length - 1; j >= 0; j--) {
      var tx = S.texts[j];
      if (!isFinite(tx.life) || !isFinite(tx.x) || !isFinite(tx.y)) { S.texts.splice(j, 1); continue; }
      tx.life += dt; tx.y -= 26 * dt;
      if (tx.life > tx.max) S.texts.splice(j, 1);
    }
    for (var k = S.rings.length - 1; k >= 0; k--) {
      var rg = S.rings[k];
      if (!isFinite(rg.life) || !isFinite(rg.x) || !isFinite(rg.y)) { S.rings.splice(k, 1); continue; }
      rg.life += dt;
      if (rg.life > rg.max) S.rings.splice(k, 1);
    }
  }

  /* 라운드 넘김 예약 — 멈춘 동안에는 넘기지 않는다(멈춘 화면 뒤에서 다음 주문이 시작되던 문제).
     재시작으로 라운드 객체가 바뀌면 예약은 버린다. */
  function later(ms, fn) {
    var rid = R, tries = 0;
    function step() {
      if (screen !== 'play' || R !== rid) return;
      if (paused) { setTimeout(step, 120); return; }
      try { fn(); } catch (e) {
        /* 예약 콜백(다음 라운드·서빙)이 한 번 던졌다고 판이 멈추지 않게 두 번까지 재시도.
           대상 콜백은 R.done·라운드 객체 검사로 중복 실행에 안전하다. */
        reportErr(e);
        if (++tries <= 2 && screen === 'play' && R === rid) setTimeout(step, 120);
      }
    }
    return setTimeout(step, ms);
  }

  function timeoutRound() {
    if (!R || R.done) return;
    coachEvent();
    /* 시간 초과는 실패한 주문 — 연속 콤보도 여기서 끊는다(팝·잔상은 breakCombo) */
    var brT = breakCombo({ suppressPop: screen === 'play' }); /* 오답 카드가 설명을 대신한다 */
    chefReact('sad', brT.wasFever ? '피버가 꺼졌어… 시간 초과야!'
      : '시간 초과! 다음 손님께는 빨리 드리자!', 1.15);
    if (S.boss && !S.boss.dead) { S.boss.taunt = 1; bossSay('시간이 다 됐군, 후후!', 1.5); }
    noteLost('timeout'); /* 시간 초과도 오개념이 아니다 — 리포트에서 따로 센다 */
    run.total++;
    var st = stageStat();
    if (st) st.total++;
    if (S.shop) S.shop.flash = { round: R, kind: 'timeout', say: CUST_SAY.timeout };
    R.done = true;
    syncOrder();
    syncShop();
    SFX.play('timeout');
    hurt();
    if (screen === 'play') {
      showWrongCard(R.d.code, '시간 초과 — 고르지 못함', R.d.out, function () { nextRound(); });
    } else {
      later(1400, function () { nextRound(); });
    }
  }

  /* =====================================================================
     렌더
     ===================================================================== */
  function render() {
    var W = view.w, H = view.h;
    var G = (R && R.G) ? R.G : geom();
    ctx.save();
    if (S && S.shake > 0 && !RM) {
      var sh = S.shake * 7;
      ctx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
    }
    /* 영역 D(4회차): 스테이지 무드·공방 표면(벨트/작업대/오븐)을 실제
       판정 좌표에 맞춰 그린다 — 좌표 자체는 바꾸지 않는다 */
    A.drawBg(ctx, W, H, view.tall, {
      stage: S ? S.stageIdx : -1, t: S ? S.t : 0,
      kind: R ? R.d.k : 'pick',
      beltY: G.beltY, benchY: G.benchY, chipH: G.chipH,
      lanes: G.lanes, laneGap: G.laneGap, oven: G.oven,
      hot: 0.45 + (S ? S.ovenHot : 0) * 0.9,
      fever: !!(S && S.fever > 0), boss: !!(S && S.boss), rm: RM
    });
    drawShopGrowth(G);

    /* 오븐 불빛 */
    var an = A.anchor();
    var ov = A.iu(an.oven[0], an.oven[1]);
    var hot = 0.45 + (S ? S.ovenHot : 0) * 0.9;
    if (!(S && S.boss)) A.ovenGlow(ctx, ov.x, ov.y, Math.min(W, H) * (view.tall ? 0.17 : 0.20), hot, S ? S.t : 0);

    /* 보스전 분위기 — 본편과 다른 보라 비네트(분노 시 붉게 맥동).
       칩·벨트보다 먼저 그려 플레이 요소를 가리지 않는다. */
    if (S && S.boss) drawBossVignette(W, H);
    /* 보스 */
    if (S && S.boss && (!S.boss.dead || (S.boss.deadT || 0) < 1.75)) drawBoss(); /* 격파 후 가라앉는 잔상(전환 1.95초와 맞춤) */

    /* 셰프 */
    drawChef(G);

    /* 조리대 물체 */
    if (R) {
      if (R.d.k === 'merge') drawBench(G);
      if (R.d.k === 'scale') drawScale(G);
    }

    /* 벨트 칩 */
    if (R && (R.d.k === 'pick' || R.d.k === 'scale')) drawBelt(G);

    /* 탄환 */
    if (R && R.bullets.length) drawBullets();

    /* 파티클 */
    drawFx();

    /* 플래시 */
    if (S && S.flash > 0 && !RM) {
      ctx.fillStyle = S.flashColor || 'rgba(255,255,255,0.2)';
      ctx.fillRect(-20, -20, W + 40, H + 40);
    }
    /* 피버 테두리 — 이중 프레임 + 가장자리 비네트 + 모서리 불꽃 점 */
    if (S && S.fever > 0) {
      ctx.save();
      var pulse = RM ? 0.5 : 0.5 + 0.5 * Math.sin(S.t * 8);
      var vg = A.cachedGrad(ctx, 'feverVig|' + W + '|' + H, function () {
        var g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.34, W / 2, H / 2, Math.max(W, H) * 0.72);
        g.addColorStop(0, 'rgba(255,170,40,0)');
        g.addColorStop(1, 'rgba(255,140,30,1)');
        return g;
      });
      ctx.globalAlpha = 0.10 + 0.10 * pulse;
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(255,197,61,' + (0.45 + 0.35 * pulse) + ')';
      ctx.lineWidth = 7;
      ctx.strokeRect(3.5, 3.5, W - 7, H - 7);
      ctx.strokeStyle = 'rgba(224,83,154,' + (0.28 + 0.28 * (1 - pulse)) + ')';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(10, 10, W - 20, H - 20);
      if (!RM) {
        ctx.fillStyle = 'rgba(255,220,140,0.95)';
        for (var ci = 0; ci < 14; ci++) {
          var cph = (S.t * 0.55 + ci / 14) % 1; /* 테두리를 도는 불꽃 점 */
          var per = 2 * (W + H), dd = cph * per, fx2, fy2;
          if (dd < W) { fx2 = dd; fy2 = 4; }
          else if (dd < W + H) { fx2 = W - 4; fy2 = dd - W; }
          else if (dd < 2 * W + H) { fx2 = W - (dd - W - H); fy2 = H - 4; }
          else { fx2 = 4; fy2 = H - (dd - 2 * W - H); }
          ctx.beginPath();
          ctx.arc(fx2, fy2, 2.6 + 1.6 * Math.sin(S.t * 10 + ci * 2.1), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    /* 스테이지 전환 배너 — 가장 위에 */
    if (S && S.banner) drawBanner();
    ctx.restore();
  }

  /* 말풍선 — (cx, topY)는 말풍선 아래쪽 중심, 꼬리는 (tailX, tailY)를 가리킨다.
     영역 B(3회차): 긴 대사는 두 줄로 접고(예전엔 한 줄로 화면 폭까지 늘어났다),
     나타날 때 톡 튀고 사라질 때 옅어지며, 셰프 대사는 타자처럼 한 글자씩
     드러난다(age/dur 전달 시). 보스 대사는 age 없이 전체를 바로 보여 준다. */
  function bubbleLines(text, maxW) {
    if (ctx.measureText(text).width <= maxW) return [text];
    var words = text.split(' '), lines = [], cur = '';
    if (words.length > 1) {
      words.forEach(function (w) {
        var trial = cur ? cur + ' ' + w : w;
        if (ctx.measureText(trial).width > maxW && cur) { lines.push(cur); cur = w; }
        else cur = trial;
      });
      if (cur) lines.push(cur);
    } else {
      var half = Math.ceil(text.length / 2);
      lines = [text.slice(0, half), text.slice(half)];
    }
    if (lines.length > 2) lines = [lines[0], lines.slice(1).join(' ')];
    return lines;
  }
  function drawBubble(cx, topY, text, kind, tailX, tailY, age, dur) {
    if (!text) return;
    var fs = clamp(view.w * 0.033, 11, 15);
    ctx.save();
    ctx.font = A.fontStr(fs, 900);
    var maxTextW = Math.min(view.w * 0.60, 300);
    var lines = bubbleLines(text, maxTextW);
    var tw = 0;
    lines.forEach(function (l) { tw = Math.max(tw, ctx.measureText(l).width); });
    var bw2 = tw + fs * 1.7;
    var lineH = fs * 1.28;
    var bh2 = lineH * lines.length + 13;
    var x = clamp(cx - bw2 / 2, 6, Math.max(6, view.w - bw2 - 6));
    var y = Math.max(6, topY - bh2);
    var border = kind === 'boss' ? 'rgba(160,80,200,0.65)'
      : kind === 'sad' ? 'rgba(120,150,190,0.75)' : 'rgba(224,163,0,0.7)';
    /* 등장 팝 + 퇴장 페이드 (RM이면 즉시 전체 표시) */
    var alpha = 1, scale = 1;
    if (!RM && age !== undefined && dur) {
      var remain = dur - age;
      if (age < 0.18) { var pk = age / 0.18; scale = 0.72 + 0.28 * (1 + 2.2 * Math.pow(pk - 1, 3) + 1.2 * Math.pow(pk - 1, 2)); }
      if (remain < 0.25) alpha = clamp(remain / 0.25, 0, 1);
      if (alpha <= 0) { ctx.restore(); return; }
    }
    ctx.globalAlpha = alpha;
    ctx.translate(x + bw2 / 2, y + bh2);
    ctx.scale(scale, scale);
    ctx.translate(-(x + bw2 / 2), -(y + bh2));
    /* 꼬리 */
    var txp = clamp(tailX === undefined ? cx : tailX, x + 12, x + bw2 - 12);
    ctx.beginPath();
    ctx.moveTo(txp - 7, y + bh2 - 2);
    ctx.lineTo(txp + 7, y + bh2 - 2);
    ctx.lineTo(tailX === undefined ? cx : tailX, tailY === undefined ? topY + 8 : tailY);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.stroke();
    /* 몸통 */
    A.roundRect(ctx, x, y, bw2, bh2, Math.min(bh2 * 0.42, 18));
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.stroke();
    ctx.fillStyle = kind === 'boss' ? '#6b2d8f' : kind === 'sad' ? '#44607e' : '#8a6100';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    /* 타자 효과 — 드러난 글자 수만큼만, 줄 경계를 넘어 이어진다 */
    var reveal = (!RM && age !== undefined) ? Math.floor(age * 30) + 2 : Infinity;
    var shown = 0;
    lines.forEach(function (l, li) {
      var part = reveal === Infinity ? l : l.slice(0, Math.max(0, reveal - shown));
      shown += l.length + 1;
      if (part) ctx.fillText(part, x + bw2 / 2, y + bh2 / 2 + (li - (lines.length - 1) / 2) * lineH + 1);
    });
    ctx.restore();
  }

  /* 스테이지 전환 배너 — 슬라이드인 리본 + 킥커/제목/부제. 시작 배너(startBan) 동안은
     startBanActive()가 입력과 첫 주문 시계를 멈춘다(웨이브·분노·격파 배너는 입력을 막지 않는다) */
  function drawBanner() {
    var b = S.banner, W = view.w, H = view.h;
    var k = clamp(b.t / b.dur, 0, 1);
    var alpha = k < 0.14 ? k / 0.14 : (k > 0.76 ? Math.max(0, (1 - k) / 0.24) : 1);
    var slide = RM ? 0 : (1 - Math.min(1, k / 0.20)) * -W * 0.07;
    var bossKind = b.kind === 'boss' || b.kind === 'enrage' || b.kind === 'bossDown';
    var bh3 = clamp(H * 0.135, 66, 108);
    var cy = b.kind === 'bossDown' ? H * 0.24 : (b.kind === 'enrage' ? H * 0.27 : H * 0.30);
    ctx.save();
    /* 보스 계열 배너는 레터박스 바를 함께 깔아 결전 장면으로 전환한다 */
    if (bossKind) {
      ctx.globalAlpha = alpha * 0.5;
      ctx.fillStyle = '#160a26';
      var barH = clamp(H * 0.055, 22, 44);
      ctx.fillRect(0, 0, W, barH);
      ctx.fillRect(0, H - barH, W, barH);
    }
    ctx.globalAlpha = alpha;
    ctx.translate(slide, 0);
    var g = ctx.createLinearGradient(0, 0, W, 0);
    if (b.kind === 'enrage') {
      g.addColorStop(0, 'rgba(120,20,50,0)');
      g.addColorStop(0.18, 'rgba(120,20,50,0.92)');
      g.addColorStop(0.82, 'rgba(170,35,70,0.92)');
      g.addColorStop(1, 'rgba(170,35,70,0)');
    } else if (b.kind === 'bossDown') {
      g.addColorStop(0, 'rgba(96,64,16,0)');
      g.addColorStop(0.18, 'rgba(96,64,16,0.92)');
      g.addColorStop(0.82, 'rgba(140,96,20,0.92)');
      g.addColorStop(1, 'rgba(140,96,20,0)');
    } else if (bossKind) {
      g.addColorStop(0, 'rgba(90,30,120,0)');
      g.addColorStop(0.18, 'rgba(90,30,120,0.88)');
      g.addColorStop(0.82, 'rgba(140,40,110,0.88)');
      g.addColorStop(1, 'rgba(140,40,110,0)');
    } else {
      g.addColorStop(0, 'rgba(255,248,230,0)');
      g.addColorStop(0.18, 'rgba(255,248,230,0.94)');
      g.addColorStop(0.82, 'rgba(255,240,205,0.94)');
      g.addColorStop(1, 'rgba(255,240,205,0)');
    }
    ctx.fillStyle = g;
    ctx.fillRect(-W * 0.08, cy - bh3 / 2, W * 1.16, bh3);
    ctx.fillStyle = b.kind === 'bossDown' ? 'rgba(255,209,102,0.95)' : (bossKind ? 'rgba(255,143,163,0.9)' : 'rgba(224,163,0,0.75)');
    ctx.fillRect(-W * 0.08, cy - bh3 / 2, W * 1.16, 2.5);
    ctx.fillRect(-W * 0.08, cy + bh3 / 2 - 2.5, W * 1.16, 2.5);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var kickFs = clamp(W * 0.028, 10, 13);
    ctx.font = A.fontStr(kickFs, 900);
    ctx.fillStyle = b.kind === 'bossDown' ? '#ffe9b0' : (bossKind ? '#ffd0d9' : '#8f6200');
    ctx.fillText(b.kind === 'boss' ? '⚠ 최종 보스 등장' : b.kind === 'enrage' ? '💢 분노 구간' : b.kind === 'bossDown' ? '🏆 보스 격파' : '스테이지 시작', W / 2, cy - bh3 * 0.30);
    var titleFs = clamp(W * 0.058, 20, 36);
    ctx.font = A.fontStr(titleFs, 900);
    while (ctx.measureText(b.title).width > W * 0.92 && titleFs > 14) {
      titleFs -= 2;
      ctx.font = A.fontStr(titleFs, 900);
    }
    ctx.fillStyle = bossKind ? '#ffffff' : '#22314a';
    ctx.fillText(b.title, W / 2, cy + bh3 * 0.02);
    if (b.sub) {
      var subFs = clamp(W * 0.031, 11, 15);
      ctx.font = A.fontStr(subFs, 700);
      while (ctx.measureText(b.sub).width > W * 0.92 && subFs > 9) {
        subFs -= 1;
        ctx.font = A.fontStr(subFs, 700);
      }
      ctx.fillStyle = bossKind ? 'rgba(255,230,240,0.92)' : '#4f6484';
      ctx.fillText(b.sub, W / 2, cy + bh3 * 0.33);
    }
    ctx.restore();
  }

  /* 공방 성장 시각화 (영역 C 재구축) — 눈덩이의 핵심: 임계값에서만 바뀌는 게
     아니라, 다음 장식이 진행률만큼 조금씩 '공사'되어 자란다.
       Lv.1 재료 선반(병이 찬다) → Lv.2 전구 가랜드(하나씩 켜진다)
       → Lv.3 나무 간판·차양(옅게 붙었다 진해진다)
       → Lv.4 황금 오븐 장식(금테가 둘러진다)+화분 → Lv.5 왕관·무지개 가랜드
     완성 직전에도 75%까지만 지어 둬서 업그레이드 순간의 '완성' 도약이 남는다.
     칩·조리대·저울보다 먼저 그려 플레이 요소를 가리지 않는다. */
  function drawShopGrowth(G) {
    if (!S || !S.shop) return;
    var W = G.W, H = G.H, t = S.t;
    var shown = shownCoins(S.shop);
    var lv = shopLevelOf(shown);
    var infoG = SHOP_LEVELS[lv - 1], nextG = SHOP_LEVELS[lv] || null;
    var frac = nextG ? clamp((shown - infoG.need) / (nextG.need - infoG.need), 0, 1) : 1;
    var build = frac * 0.75; /* 공사 진행 — 완성 도약분 25%를 남긴다 */
    var popK = 1, upK = -1;
    if (S.upFx && S.upFx.lv === lv) {
      upK = clamp(S.upFx.t / S.upFx.dur, 0, 1);
      if (!RM) {
        var pk = clamp(S.upFx.t / (S.upFx.dur * 0.38), 0, 1);
        popK = 1 + 2.2 * Math.pow(pk - 1, 3) + 1.2 * Math.pow(pk - 1, 2); /* easeOutBack */
      }
    }
    ctx.save();

    /* 전체 온기 — 레벨+진행률이 오를수록 화면이 은은히 따뜻해진다(상시 체감) */
    var warmth = ((lv - 1) + frac) / 4;
    if (warmth > 0.02) {
      var wg = A.cachedGrad(ctx, 'shopWarm|' + W + '|' + H, function () {
        var g = ctx.createRadialGradient(W / 2, -H * 0.25, H * 0.1, W / 2, -H * 0.25, H * 1.15);
        g.addColorStop(0, 'rgba(255,190,80,1)');
        g.addColorStop(1, 'rgba(255,190,80,0)');
        return g;
      });
      ctx.save(); ctx.globalAlpha = 0.05 + warmth * 0.11; ctx.fillStyle = wg; ctx.fillRect(0, 0, W, H); ctx.restore();
    }

    /* --- 재료 선반 (Lv.1부터, 오른쪽 위 벽) — 병이 진행률만큼 찬다 --- */
    var shelfW = clamp(W * 0.17, 62, 118), shelfX = W - shelfW - Math.max(8, W * 0.02);
    var shelfY = Math.max(34, H * 0.085), jarH = clamp(H * 0.045, 16, 26);
    ctx.fillStyle = 'rgba(150,100,50,0.85)';
    A.roundRect(ctx, shelfX - 3, shelfY, shelfW + 6, 5, 2.5); ctx.fill();
    ctx.fillStyle = 'rgba(120,78,38,0.85)';
    ctx.fillRect(shelfX + 4, shelfY + 5, 4, 7);
    ctx.fillRect(shelfX + shelfW - 8, shelfY + 5, 4, 7);
    var jarCols = ['#ff8fa3', '#8fd8c9', '#7ec8ff', '#ffc53d', '#c9a7ff'];
    var jarsFull = lv >= 2 ? 5 : 1 + Math.round(frac * 4);
    for (var ji = 0; ji < 5; ji++) {
      var jw = shelfW / 5 * 0.72, jx = shelfX + shelfW / 5 * (ji + 0.5) - jw / 2;
      var jy = shelfY - jarH;
      ctx.save();
      if (ji >= jarsFull) ctx.globalAlpha = 0.22; /* 아직 안 찬 병 자리 */
      A.roundRect(ctx, jx, jy, jw, jarH, 4);
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fill();
      ctx.fillStyle = jarCols[ji];
      A.roundRect(ctx, jx + 2, jy + jarH * 0.38, jw - 4, jarH * 0.58, 3); ctx.fill();
      ctx.fillStyle = 'rgba(150,100,50,0.9)';
      ctx.fillRect(jx + jw * 0.18, jy - 3, jw * 0.64, 4);
      ctx.restore();
    }

    /* --- 전구 가랜드 (Lv.2) — Lv.1 동안 하나씩 켜지며 공사된다 --- */
    var bulbCols = ['#ffc53d', '#ff8fa3', '#8fd8c9', '#7ec8ff', '#c9a7ff'];
    var rows = lv >= 5 ? 2 : 1;
    for (var row = 0; row < rows; row++) {
      var y0 = 4 + row * Math.max(14, H * 0.028);
      var sag = Math.max(12, H * (row ? 0.030 : 0.040));
      var constructing = (lv === 1 && row === 0);
      ctx.save();
      ctx.strokeStyle = constructing ? 'rgba(150,110,50,0.45)' : 'rgba(120,90,40,0.35)';
      ctx.lineWidth = 1.4;
      if (constructing) ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(-4, y0);
      ctx.quadraticCurveTo(W / 2, y0 + sag * 2, W + 4, y0);
      ctx.stroke();
      ctx.setLineDash([]);
      var n = Math.max(7, Math.round(W / 46));
      var litN = constructing ? Math.floor(build * (n + 1)) : n + 1;
      for (var i = 0; i <= n; i++) {
        var u = i / n, bx = u * W, by = y0 + 4 * u * (1 - u) * sag + 3;
        var br = Math.max(2.6, W * 0.006);
        if ((lv === 2 && row === 0) || (lv === 5 && row === 1)) br *= Math.max(0.15, popK);
        if (i >= litN) { /* 아직 안 켜진 전구 — 빈 동그라미 */
          ctx.globalAlpha = 0.4;
          ctx.strokeStyle = 'rgba(160,120,50,0.8)';
          ctx.lineWidth = 1.3;
          ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.stroke();
          continue;
        }
        var tw = RM ? 0.9 : 0.72 + 0.28 * Math.sin(t * 3 + i * 1.7 + row * 2);
        if (lv >= 4 || (lv === 5 && row === 1)) {
          ctx.globalAlpha = tw * 0.30;
          ctx.fillStyle = bulbCols[(i + row * 2) % bulbCols.length];
          ctx.beginPath(); ctx.arc(bx, by, br * 2.6, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = constructing ? 0.85 : tw;
        ctx.fillStyle = bulbCols[(i + row * 2) % bulbCols.length];
        ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    /* --- 간판·차양 (Lv.3) — Lv.2 동안 옅게 붙었다가 진해진다 --- */
    if (lv >= 2) {
      var sw = clamp(W * 0.24, 84, 150), sh = clamp(H * 0.052, 24, 36);
      var sx = Math.max(8, W * 0.035), sy = Math.max(26, H * 0.055);
      var signA = lv >= 3 ? 1 : 0.30 + build * 0.75;
      var sScale = lv === 3 ? Math.max(0.2, popK) : (lv === 2 ? 0.84 + build * 0.2 : 1);
      var dcx = sx + sw / 2, dcy = sy + sh / 2;
      ctx.save();
      ctx.globalAlpha = signA;
      ctx.translate(dcx, dcy); ctx.scale(sScale, sScale); ctx.translate(-dcx, -dcy);
      A.softShadow(ctx, sx + sw / 2, sy + sh + 4, sw * 0.46, 5, 0.18);
      A.roundRect(ctx, sx, sy, sw, sh, 9);
      var sg = A.cachedGrad(ctx, 'shopSign|' + W + '|' + sy.toFixed(1) + '|' + sh.toFixed(1) + '|' + lv, function () {
        var g = ctx.createLinearGradient(0, sy, 0, sy + sh);
        g.addColorStop(0, lv >= 5 ? '#ffe9a8' : '#fff6dd');
        g.addColorStop(1, lv >= 4 ? '#ffd98a' : '#ffe9bd');
        return g;
      });
      ctx.fillStyle = sg; ctx.fill();
      ctx.lineWidth = lv >= 4 ? 2.6 : 1.8;
      ctx.strokeStyle = lv >= 4 ? 'rgba(196,141,0,0.85)' : 'rgba(180,130,50,0.55)';
      if (lv === 2) ctx.setLineDash([5, 4]);
      ctx.stroke(); ctx.setLineDash([]);
      ctx.font = A.fontStr(clamp(sh * 0.44, 11, 16), 900);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#8a6100';
      ctx.fillText(lv >= 3 ? ((lv >= 5 ? '👑 ' : '') + '수식 공방 Lv.' + lv) : '곧 간판! 🪧',
        sx + sw / 2, sy + sh * 0.54);
      /* 차양 — 줄무늬가 진행률만큼 늘어난다 */
      var awN = 7, awOn = lv >= 3 ? awN : Math.floor(build * awN);
      var awY = sy + sh + 3, awH = clamp(H * 0.028, 10, 18);
      for (var ai = 0; ai < awOn; ai++) {
        ctx.fillStyle = ai % 2 ? '#fff3d6' : (lv >= 5 ? '#e0539a' : '#ff8fa3');
        var ax = sx + sw * ai / awN;
        ctx.beginPath();
        ctx.moveTo(ax, awY); ctx.lineTo(ax + sw / awN, awY);
        ctx.lineTo(ax + sw / awN - 2, awY + awH); ctx.lineTo(ax + 2, awY + awH);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      /* 왕관 (Lv.5) — Lv.4 동안 간판 위로 옅게 떠오른다 */
      if (lv >= 4) {
        ctx.save();
        ctx.globalAlpha = lv >= 5 ? 1 : 0.25 + build * 0.8;
        ctx.font = A.fontStr(clamp(H * 0.045, 18, 30) * (lv === 5 ? Math.max(0.3, popK) : 1), 900);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        var crownBob = RM ? 0 : Math.sin(t * 2.2) * 2.5;
        ctx.fillText('👑', dcx, sy - clamp(H * 0.026, 12, 20) + crownBob - (lv === 4 ? (1 - build) * 8 : 0));
        ctx.restore();
      }
    }

    /* --- 황금 오븐 장식 (Lv.4) — Lv.3 동안 금테가 오븐을 둘러 간다 --- */
    if (lv >= 3 && !S.boss) {
      var ov = G.oven, ovR = clamp(Math.min(W, H) * 0.155, 44, 96);
      ctx.save();
      if (lv >= 4) {
        var pulse = RM ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.6);
        var og = A.cachedGrad(ctx, 'shopOvenGlow|' + ov.x.toFixed(1) + '|' + ov.y.toFixed(1) + '|' + ovR.toFixed(1), function () {
          var g = ctx.createRadialGradient(ov.x, ov.y, ovR * 0.3, ov.x, ov.y, ovR * 1.5);
          g.addColorStop(0, 'rgba(255,205,80,1)');
          g.addColorStop(1, 'rgba(255,205,80,0)');
          return g;
        });
        ctx.save();
        ctx.globalAlpha = 0.16 + pulse * 0.08;
        ctx.fillStyle = og;
        ctx.beginPath(); ctx.arc(ov.x, ov.y, ovR * 1.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.strokeStyle = 'rgba(224,163,0,0.85)';
      ctx.lineWidth = lv >= 4 ? 3.2 : 2.4;
      if (lv === 3) ctx.setLineDash([6, 5]);
      ctx.beginPath();
      var sweep = lv >= 4 ? Math.PI * 2 : build * Math.PI * 2;
      ctx.arc(ov.x, ov.y, ovR, -Math.PI / 2, -Math.PI / 2 + sweep);
      ctx.stroke();
      ctx.setLineDash([]);
      /* 금테 위 보석 점 — 레벨이 오를수록 촘촘해진다 */
      var gemN = lv >= 5 ? 12 : (lv >= 4 ? 8 : Math.floor(build * 8));
      for (var gi2 = 0; gi2 < gemN; gi2++) {
        var ga2 = -Math.PI / 2 + (gi2 / Math.max(1, gemN)) * (lv >= 4 ? Math.PI * 2 : sweep);
        ctx.fillStyle = gi2 % 2 ? '#ff8fa3' : '#ffe681';
        ctx.beginPath();
        ctx.arc(ov.x + Math.cos(ga2) * ovR, ov.y + Math.sin(ga2) * ovR, lv >= 4 ? 3.2 : 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    /* --- 화분 (Lv.4) — Lv.3 동안 새싹이 자란다 --- */
    if (lv >= 3) {
      [W * 0.045, W * 0.955].forEach(function (px) {
        var grow = lv >= 4 ? 1 : 0.35 + build * 0.8;
        var pw = clamp(W * 0.055, 22, 40) * (lv === 4 ? Math.max(0.2, popK) : 1);
        var ph = pw * 0.78, py = H - 4;
        ctx.save();
        if (lv === 3) ctx.globalAlpha = 0.55 + build * 0.6;
        ctx.fillStyle = '#5fae5f';
        [[-0.30, -1.15, 0.34], [0, -1.45, 0.40], [0.30, -1.15, 0.34]].forEach(function (leaf) {
          ctx.beginPath();
          ctx.arc(px + leaf[0] * pw * grow, py - ph + leaf[1] * pw * 0.55 * grow,
            pw * leaf[2] * grow, 0, Math.PI * 2);
          ctx.fill();
        });
        if (lv >= 5) { /* 전설 공방 화분엔 꽃 */
          ctx.fillStyle = '#ff8fa3';
          [[-0.3, -1.5], [0.28, -1.55]].forEach(function (fl) {
            ctx.beginPath();
            ctx.arc(px + fl[0] * pw, py - ph + fl[1] * pw * 0.55, pw * 0.13, 0, Math.PI * 2);
            ctx.fill();
          });
        }
        ctx.fillStyle = '#d97b4f';
        ctx.beginPath();
        ctx.moveTo(px - pw / 2, py - ph); ctx.lineTo(px + pw / 2, py - ph);
        ctx.lineTo(px + pw * 0.36, py); ctx.lineTo(px - pw * 0.36, py);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#b95f36';
        ctx.fillRect(px - pw / 2, py - ph, pw, Math.max(3, ph * 0.18));
        ctx.restore();
      });
    }

    /* --- 무지개 가랜드 + 반짝이 (Lv.5) — Lv.4 동안 조각이 붙는다 --- */
    if (lv >= 4) {
      var rbCols = ['#ff8fa3', '#ffb84d', '#ffe681', '#8fd8c9', '#7ec8ff', '#c9a7ff'];
      var segN = 12, segOn = lv >= 5 ? segN : Math.floor(build * segN);
      var rbY = Math.max(16, H * 0.045), rbSag = Math.max(14, H * 0.045);
      for (var si = 0; si < segOn; si++) {
        var u1 = si / segN, u2 = (si + 0.82) / segN;
        ctx.save();
        ctx.globalAlpha = lv >= 5 ? 0.9 : 0.45 + build * 0.6;
        ctx.fillStyle = rbCols[si % rbCols.length];
        ctx.beginPath();
        ctx.moveTo(u1 * W, rbY + 4 * u1 * (1 - u1) * rbSag);
        ctx.lineTo(u2 * W, rbY + 4 * u2 * (1 - u2) * rbSag);
        ctx.lineTo((u1 + u2) / 2 * W, rbY + 4 * ((u1 + u2) / 2) * (1 - (u1 + u2) / 2) * rbSag + clamp(H * 0.035, 12, 22));
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }
    if (lv >= 5) {
      for (var s2 = 0; s2 < 10; s2++) {
        var ph2 = t * 1.6 + s2 * 2.39;
        var gx = W * (0.06 + 0.88 * ((s2 * 0.37) % 1));
        var gy = H * (0.08 + 0.30 * ((s2 * 0.53) % 1)) + (RM ? 0 : Math.sin(ph2) * 4);
        ctx.save();
        ctx.globalAlpha = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(ph2 * 2));
        ctx.fillStyle = '#ffd166';
        var r2 = Math.max(2.4, W * 0.005) * Math.max(0.2, popK);
        ctx.beginPath();
        ctx.moveTo(gx, gy - r2 * 1.8); ctx.lineTo(gx + r2 * 0.55, gy);
        ctx.lineTo(gx, gy + r2 * 1.8); ctx.lineTo(gx - r2 * 0.55, gy);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }

    /* 공사 중 표시 — 다음 장식이 자라는 자리에 작은 렌치 (진행 15%부터) */
    if (nextG && frac >= 0.15 && upK < 0 && !(S.boss && lv === 3)) {
      var toolPos = lv === 1 ? { x: W * 0.5, y: Math.max(20, H * 0.075) }
        : lv === 2 ? { x: Math.max(8, W * 0.035) + clamp(W * 0.24, 84, 150) + 12, y: Math.max(26, H * 0.055) + 8 }
        : lv === 3 ? { x: G.oven.x + clamp(Math.min(W, H) * 0.155, 44, 96) * 0.72, y: G.oven.y - clamp(Math.min(W, H) * 0.155, 44, 96) * 0.72 }
        : { x: W * 0.5, y: Math.max(24, H * 0.09) };
      ctx.save();
      ctx.globalAlpha = 0.55 + 0.3 * frac;
      ctx.font = A.fontStr(clamp(H * 0.032, 13, 19), 900);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var toolBob = RM ? 0 : Math.sin(t * 3.4) * 2;
      ctx.fillText('🔧', toolPos.x, toolPos.y + toolBob);
      ctx.restore();
    }

    /* 업그레이드 공개 라벨 — 새 장식이 생긴 자리를 짚어 준다 */
    if (upK >= 0) {
      var labA = upK < 0.12 ? upK / 0.12 : (upK > 0.72 ? Math.max(0, (1 - upK) / 0.28) : 1);
      var labTxt = '✨ 새 장식 · ' + infoG.unlock + '!';
      var labFs = clamp(W * 0.036, 13, 19);
      ctx.save();
      ctx.globalAlpha = labA;
      ctx.font = A.fontStr(labFs, 900);
      var labW = ctx.measureText(labTxt).width + labFs * 1.6, labH = labFs + 16;
      var labX = clamp(W / 2 - labW / 2, 6, Math.max(6, W - labW - 6));
      var labY = H * 0.16 - (RM ? 0 : (1 - Math.min(1, upK / 0.2)) * 14);
      A.softShadow(ctx, labX + labW / 2, labY + labH + 3, labW * 0.42, 5, 0.22);
      A.roundRect(ctx, labX, labY, labW, labH, labH / 2);
      var lg = ctx.createLinearGradient(labX, labY, labX + labW, labY);
      lg.addColorStop(0, '#fff3d6'); lg.addColorStop(1, '#ffe0ec');
      ctx.fillStyle = lg; ctx.fill();
      ctx.lineWidth = 2.2; ctx.strokeStyle = 'rgba(224,163,0,0.9)'; ctx.stroke();
      ctx.fillStyle = '#8a6100';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(labTxt, labX + labW / 2, labY + labH / 2 + 1);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawChef(G) {
    var ch = G.H * (view.tall ? 0.17 : 0.34);
    var cw = A.spr.chef.ok ? ch * A.spr.chef.w / A.spr.chef.h : ch * 0.78;
    var rx = S ? rxState() : null;
    var mood = rx ? rx.mood : 'idle';
    var k = (rx && rx.dur > 0) ? clamp(rx.t / rx.dur, 0, 1) : 0; /* 1→0 */
    var prog = 1 - k; /* 반응 진행도 0→1 */
    var feverOn = !!(S && S.fever > 0);
    var tNow = S ? S.t : 0;
    /* 시선 — 끌고 있는 칩/저울/벨트 쪽으로 몸이 기운다. 정답 칩을 골라
       보지는 않는다(답이 새지 않게 작업 영역 중심만 본다). */
    var gazeTarget = 0;
    if (!RM && R && !R.done) {
      var lookX = null;
      if (R.drag && R.drag.t) lookX = R.drag.t.x;
      else if (R.sel) lookX = R.sel.x;
      else if (R.d.k === 'scale' && R.scale) lookX = R.scale.x;
      else if (R.d.k === 'merge') lookX = G.W * 0.42;
      else if (R.d.k === 'pick') lookX = G.W * 0.45;
      if (lookX !== null && lookX !== undefined) {
        gazeTarget = clamp((lookX - G.chef.x) / (G.W * 0.55), -1, 1);
      }
    }
    if (rx) rx.gaze = (rx.gaze || 0) + (gazeTarget - (rx.gaze || 0)) * 0.07;
    var gaze = rx ? (rx.gaze || 0) : 0;
    var pop = (mood === 'happy' || mood === 'cheer' || mood === 'upgrade')
      ? Math.sin(prog * Math.PI) * (mood === 'upgrade' ? 1.35 : 1) : 0;
    var serveBow = mood === 'serve' ? Math.sin(prog * Math.PI) : 0;
    var sadDroop = mood === 'sad' ? Math.sin(Math.min(1, prog * 1.4) * Math.PI * 0.5) * (k > 0.25 ? 1 : k / 0.25) : 0;
    var bob = RM ? 0 : Math.sin(tNow * (feverOn ? 7 : 2.2)) * ch * (feverOn ? 0.020 : 0.012);
    var jump = RM ? 0 : pop * ch * 0.14;
    var shakeX = (!RM && mood === 'oops' && rx) ? Math.sin(rx.t * 46) * ch * 0.035 * k : 0;
    if (!RM && mood === 'worry') shakeX += Math.sin(tNow * 26) * ch * 0.008;
    var tilt = gaze * 0.045;
    if (!RM) {
      if (mood === 'oops' && rx) tilt += Math.sin(rx.t * 30) * 0.07 * k;
      else if (mood === 'happy' || mood === 'cheer' || mood === 'upgrade') tilt += Math.sin(prog * Math.PI * 2) * 0.05;
      else if (mood === 'nod' || mood === 'welcome') tilt += Math.sin(prog * Math.PI) * (mood === 'welcome' ? 0.10 : 0.06);
      else if (mood === 'serve') tilt += serveBow * 0.09; /* 손님 쪽으로 숙여 서빙 */
      else if (mood === 'sad') tilt += sadDroop * 0.07;
      else if (mood === 'think') tilt += Math.sin(prog * Math.PI) * -0.06;
      else if (mood === 'worry') tilt += Math.sin(tNow * 13) * 0.025;
      else if (feverOn) tilt += Math.sin(tNow * 7) * 0.03;
    }
    var breathe = RM ? 0 : Math.sin(tNow * 2.2) * 0.008;
    var sq = breathe + (RM ? 0 : pop * 0.10
      + (mood === 'nod' || mood === 'welcome' ? Math.sin(prog * Math.PI) * 0.05 : 0)
      - sadDroop * 0.07 - serveBow * 0.03);
    var px = G.chef.x + shakeX + gaze * ch * 0.05;
    var py = G.chef.y + ch * 0.10 + sadDroop * ch * 0.03;
    ctx.save();
    if (feverOn) { /* 피버 오라 */
      var aura = A.cachedGrad(ctx, 'chefAura|' + ch.toFixed(1), function () {
        var g = ctx.createRadialGradient(0, 0, ch * 0.08, 0, 0, ch * 0.78);
        g.addColorStop(0, 'rgba(255,220,140,1)');
        g.addColorStop(1, 'rgba(255,170,40,0)');
        return g;
      });
      ctx.save();
      ctx.globalAlpha = RM ? 0.35 : 0.34 + 0.16 * Math.sin(tNow * 9);
      ctx.translate(px, py - ch * 0.45);
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, ch * 0.78, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    A.softShadow(ctx, px, py, cw * 0.30 * (1 - pop * 0.28), ch * 0.045, 0.20);
    /* 공방이 클수록 셰프 발밑 링이 화려해진다 — 성장의 상시 표시 */
    var shopLvC = (S && S.shop) ? S.shop.level : 1;
    if (shopLvC >= 3) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = shopLvC >= 5 ? '#e0539a' : (shopLvC >= 4 ? '#e0a300' : '#33d1bb');
      ctx.lineWidth = 3;
      if (shopLvC >= 5) { ctx.setLineDash([7, 6]); ctx.lineDashOffset = RM ? 0 : -tNow * 22; }
      ctx.beginPath();
      ctx.ellipse(px, py + 2, cw * 0.44, ch * 0.052, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (A.spr.chef.ok) {
      ctx.save();
      ctx.translate(px, py - jump + bob);
      ctx.rotate(tilt);
      ctx.scale(1 - sq * 0.6, 1 + sq); /* 스쿼시-스트레치, 발밑 기준 */
      /* 슬픔 표현은 기울임·처짐·💧 기호로 충분하다. 예전에는 칩/스프라이트에
         ctx.filter를 걸었는데 모바일 GPU에서 프레임을 크게 잡아먹었다. */
      ctx.drawImage(A.spr.chef.im, -cw / 2, -ch, cw, ch);
      ctx.restore();
    }
    /* 서빙 트레이 — 접시와 김이 셰프 옆에서 떠올랐다 가라앉는다 */
    if (mood === 'serve' && serveBow > 0.05) {
      var trayX = px - cw * 0.52, trayY = py - ch * 0.52 - serveBow * ch * 0.10 + bob;
      ctx.save();
      ctx.globalAlpha = clamp(serveBow * 1.6, 0, 1);
      ctx.fillStyle = '#e8eef6';
      ctx.beginPath();
      ctx.ellipse(trayX, trayY, cw * 0.30, ch * 0.045, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(140,160,190,0.8)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.ellipse(trayX, trayY - ch * 0.035, cw * 0.17, ch * 0.05, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      if (!RM) { /* 김 — 물결 두 줄이 위로 */
        ctx.strokeStyle = 'rgba(160,190,220,0.85)';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        [-0.09, 0.09].forEach(function (off, si) {
          ctx.beginPath();
          for (var wi = 0; wi <= 8; wi++) {
            var wy = trayY - ch * (0.10 + wi * 0.028);
            var wx = trayX + cw * off + Math.sin(tNow * 6 + wi * 0.9 + si * 2) * 3;
            if (wi === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
          }
          ctx.stroke();
        });
      }
      ctx.restore();
    }
    /* 생각 중 — 머리 옆으로 커지는 생각 점 */
    if (mood === 'think' && !RM) {
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.strokeStyle = 'rgba(150,170,200,0.7)';
      ctx.lineWidth = 1.4;
      for (var di = 0; di < 3; di++) {
        var dk2 = clamp(prog * 1.6 - di * 0.28, 0, 1);
        if (dk2 <= 0) continue;
        var dr = ch * (0.028 + di * 0.022) * dk2;
        ctx.beginPath();
        ctx.arc(px + cw * (0.34 + di * 0.17), py - ch * (0.92 + di * 0.13) + bob, dr, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
    /* 머리 위 표정 기호 — 스프라이트를 건드리지 않는 절차적 표정 */
    if (rx && rx.t > 0 && mood !== 'idle' && mood !== 'nod' && mood !== 'welcome') {
      var glyph = mood === 'oops' ? '!' : mood === 'sad' ? '💧' : mood === 'worry' ? '💦'
        : mood === 'think' ? '?' : (mood === 'fever' ? '★' : (mood === 'upgrade' ? '🎉' : '♥'));
      var gcol = mood === 'oops' ? '#e2576f' : (mood === 'fever' ? '#e0539a' : '#ff8fa3');
      var gfs = ch * (0.20 + 0.10 * Math.sin(prog * Math.PI));
      ctx.save();
      ctx.font = A.fontStr(Math.max(15, gfs), 900);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 4;
      var gy = py - ch - jump + bob - ch * 0.10;
      if (glyph.length === 1) ctx.strokeText(glyph, px + cw * 0.34, gy); /* 이모지는 외곽선 없이 */
      ctx.fillStyle = gcol;
      ctx.fillText(glyph, px + cw * 0.34, gy);
      ctx.restore();
    }
    if (rx && rx.bubble && rx.bubbleT > 0 && !(S && S.banner)) { /* 배너 뒤로 말풍선이 비쳐 겹치지 않게 배너 중에는 숨긴다 */
      drawBubble(px, py - ch - jump + bob - ch * 0.16, rx.bubble,
        rx.bubbleKind || 'chef', px, py - ch - jump + bob - 2,
        rx.bubbleAge || 0, rx.bubbleDur || rx.bubbleT);
    }
  }

  function drawBossVignette(W, H) {
    var bo = S.boss;
    var fade = bo.dead ? Math.max(0, 1 - (bo.deadT || 0) / 1.4) : 1;
    if (fade <= 0) return;
    var pulse = (bo.enraged && !bo.dead && !RM) ? 0.5 + 0.5 * Math.sin(S.t * 5.5) : 0;
    var warn = (!bo.landed && !RM) ? 0.10 : 0; /* 낙하 중엔 더 어둡게 — 예고 */
    var edge = (bo.enraged && !bo.dead ? 0.20 + 0.10 * pulse : 0.15) + warn;
    ctx.save();
    var vcol = (bo.enraged && !bo.dead) ? '120,20,55' : '60,25,95';
    var vg = A.cachedGrad(ctx, 'bossVig|' + W + '|' + H + '|' + vcol, function () {
      var g = ctx.createRadialGradient(W / 2, H * 0.42, Math.min(W, H) * 0.36, W / 2, H * 0.46, Math.max(W, H) * 0.74);
      g.addColorStop(0, 'rgba(' + vcol + ',0)');
      g.addColorStop(1, 'rgba(' + vcol + ',1)');
      return g;
    });
    ctx.globalAlpha = edge * fade;
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawBoss() {
    var bo = S.boss;
    var p = bossAnchor();
    var bh = bossBh();
    var bw = A.spr.boss.ok ? bh * A.spr.boss.w / A.spr.boss.h : bh * 1.11;
    var hit = bo.hit || 0;
    /* 등장: 그림자 예고 뒤 가속 낙하(intro^0.55 — 처음엔 머물고 끝에서
       빠르게 떨어진다) · 착지 스쿼시 · 도발 런지+팽창 · 피격 넉백 ·
       분노 빠른 흔들림+맥동 · 격파 기울며 가라앉음 */
    var introY = (!RM && bo.intro > 0) ? -Math.pow(bo.intro, 0.55) * bh * 1.12 : 0;
    var lungeK = (!RM && bo.taunt > 0) ? Math.sin((1 - bo.taunt) * Math.PI) : 0;
    var sway = RM ? 0 : Math.sin(S.t * (bo.enraged ? 5.2 : 1.8)) * bh * (bo.enraged ? 0.016 : 0.008);
    var shake = RM ? 0 : hit * 7;
    var knock = RM ? 0 : Math.pow(hit, 1.4) * bw * 0.09; /* 접시가 오른쪽에서 오므로 왼쪽으로 밀린다 */
    var dx = (Math.random() - 0.5) * shake + lungeK * view.w * 0.030 - knock;
    var hopY = RM ? 0 : -hit * bh * 0.028;
    var deadK = bo.dead ? clamp((bo.deadT || 0) / 1.55, 0, 1) : 0;
    var sinkY = deadK * deadK * bh * 0.34;
    var landSq = (!RM && bo.landT > 0) ? Math.sin((1 - bo.landT) * Math.PI) * 0.15 : 0;
    var sq = (RM ? 0 : hit * 0.12) + landSq;
    var menace = 1 + lungeK * 0.05 + ((bo.enraged && !bo.dead && !RM) ? 0.018 * Math.sin(S.t * 7) : 0)
      + (bo.enrageT > 0 && !RM ? Math.sin((1 - bo.enrageT) * Math.PI) * 0.07 : 0);
    ctx.save();
    if (bo.dead) ctx.globalAlpha = Math.max(0, 1 - deadK * deadK);
    /* 착지 예고 그림자 — 떨어질수록 커지고 진해지며 조준 링이 조여든다 */
    if (!RM && bo.intro > 0) {
      var shK = 1 - bo.intro;
      A.softShadow(ctx, p.x, p.y + bh * 0.02, bw * (0.16 + 0.26 * shK), bh * 0.05, 0.14 + 0.30 * shK);
      ctx.save();
      ctx.strokeStyle = 'rgba(160,80,200,' + (0.35 + 0.45 * shK).toFixed(3) + ')';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + bh * 0.02, bw * (0.52 - 0.20 * shK), bh * 0.085, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else {
      A.softShadow(ctx, p.x, p.y + bh * 0.02, bw * 0.34, bh * 0.05, 0.24);
    }
    if (bo.enraged && !bo.dead) { /* 분노 오라 + 퍼져 나가는 링 */
      var aura = A.cachedGrad(ctx, 'bossAura|' + p.x.toFixed(1) + '|' + p.y.toFixed(1) + '|' + bh.toFixed(1), function () {
        var g = ctx.createRadialGradient(p.x, p.y - bh * 0.45, bh * 0.10, p.x, p.y - bh * 0.45, bh * 0.88);
        g.addColorStop(0, 'rgba(255,110,130,1)');
        g.addColorStop(1, 'rgba(200,60,110,0)');
        return g;
      });
      ctx.save();
      ctx.globalAlpha = RM ? 0.30 : 0.28 + 0.15 * Math.sin(S.t * 7);
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(p.x, p.y - bh * 0.45, bh * 0.88, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (!RM) {
        for (var ri = 0; ri < 2; ri++) {
          var rk = (S.t * 0.55 + ri * 0.5) % 1;
          ctx.strokeStyle = 'rgba(255,110,140,' + (0.38 * (1 - rk)).toFixed(3) + ')';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y - bh * 0.42, bw * (0.42 + 0.34 * rk), bh * (0.40 + 0.32 * rk), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }
    if (A.spr.boss.ok) {
      ctx.save();
      ctx.translate(p.x + dx, p.y + introY + sway + sinkY + hopY);
      ctx.rotate((RM ? 0 : hit * Math.sin(S.t * 60) * 0.03 - hit * 0.05) + deadK * 0.42);
      ctx.scale((1 + sq) * menace * (1 - deadK * 0.16), (1 - sq) * menace * (1 - deadK * 0.16));
      /* 피격 표현은 흔들림·넉백·팝·💫 — filter는 모바일에서 비싸 제거 */
      ctx.drawImage(A.spr.boss.im, -bw / 2, -bh * 0.92, bw, bh);
      /* 누적 손상 균열 — 체력이 닳을수록 금이 늘어난다(1/4·1/2·3/4 지점).
         스프라이트와 같은 변환 안에서 그려 넉백·기울기를 함께 탄다. */
      var dmg = bo.max ? 1 - bo.hp / bo.max : 0;
      if (dmg >= 0.25 && bo.intro <= 0) {
        var cracks = [
          [[-0.10, -0.84], [-0.03, -0.72], [-0.09, -0.62], [-0.02, -0.52]],
          [[0.16, -0.78], [0.09, -0.66], [0.17, -0.56], [0.11, -0.46]],
          [[-0.24, -0.66], [-0.15, -0.58], [-0.20, -0.46], [-0.12, -0.36]]
        ];
        var nCrack = dmg >= 0.75 ? 3 : (dmg >= 0.5 ? 2 : 1);
        ctx.lineCap = 'round';
        for (var ci2 = 0; ci2 < nCrack; ci2++) {
          var pts = cracks[ci2];
          for (var pass = 0; pass < 2; pass++) {
            ctx.strokeStyle = pass === 0 ? 'rgba(255,255,255,0.55)' : (bo.enraged ? 'rgba(150,30,60,0.75)' : 'rgba(60,30,85,0.70)');
            ctx.lineWidth = pass === 0 ? 3.4 : 2;
            ctx.beginPath();
            for (var pi = 0; pi < pts.length; pi++) {
              var px2 = pts[pi][0] * bw + (pass === 0 ? 1.2 : 0), py2 = pts[pi][1] * bh + (pass === 0 ? 1.2 : 0);
              if (pi === 0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2);
            }
            /* 가지 금 */
            ctx.moveTo(pts[1][0] * bw, pts[1][1] * bh);
            ctx.lineTo((pts[1][0] + (ci2 % 2 ? -0.09 : 0.09)) * bw, (pts[1][1] + 0.05) * bh);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }
    /* 상태 표정 — 피격 💫 · 분노 💢 · 도발 😏 · 격파 💫 (스프라이트는 그대로) */
    var bossGlyph = bo.dead ? '💫' : (bo.enraged ? '💢' : (hit > 0.35 ? '💫' : (bo.taunt > 0.3 ? '😏' : '')));
    if (bossGlyph && bo.intro <= 0) {
      ctx.save();
      var gScale = bo.enrageT > 0 && !RM ? 1 + Math.sin((1 - bo.enrageT) * Math.PI) * 0.55 : 1;
      ctx.font = A.fontStr(Math.max(16, bh * 0.17 * gScale), 900);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(bossGlyph, p.x + dx + bw * 0.44,
        p.y - bh * 0.84 + introY + sway + sinkY + (RM ? 0 : Math.sin(S.t * 9) * 2));
      ctx.restore();
    }
    ctx.restore();
    /* ---- HP 플레이트 — 이름·남은 주문 수·칸(segment) 게이지 ----
       예전 바는 높이 ~6px·라벨 10px라 교실 화면에서 읽히지 않았고,
       등장/격파 때 보스와 함께 움직이거나 사라졌다. 플레이트는 착지 후
       제자리에 고정돼 나타나고, 격파 뒤에도 '격파!'로 남아 결과를
       확정한다. 칸 하나 = 주문 하나라 피격마다 어느 칸이 닳는지 보인다.
       마지막 1/3 칸은 붉은 바탕(분노 구간)이라 진입이 예고된다. */
    var plateK = bo.landed ? clamp((1 - (bo.landT || 0)) * 1.7, 0, 1) : 0;
    if (plateK > 0) {
      var lastOne = !bo.dead && bo.hp === 1;
      var plateW = clamp(bw * 1.42, 204, Math.min(view.w - 12, 320));
      var plateH = clamp(bh * 0.36, 42, 56);
      var pcx = clamp(p.x, plateW / 2 + 6, Math.max(plateW / 2 + 6, view.w - plateW / 2 - 6));
      var pTop = Math.max(6, p.y - bh * 0.98 - plateH - 4);
      var pScale = 1 + (RM ? 0 : (bo.hpPulse || 0) * 0.045);
      ctx.save();
      ctx.globalAlpha = plateK * (bo.dead ? Math.max(0, 1 - Math.max(0, (bo.deadT || 0) - 1.25) / 0.5) : 1);
      ctx.translate(pcx, pTop + plateH / 2 + (1 - plateK) * -10);
      ctx.scale(pScale, pScale);
      ctx.translate(-plateW / 2, -plateH / 2);
      A.roundRect(ctx, 0, 3, plateW, plateH, 12);
      ctx.fillStyle = 'rgba(30,16,50,0.35)';
      ctx.fill();
      A.roundRect(ctx, 0, 0, plateW, plateH, 12);
      var pstate = bo.dead ? 'dead' : (bo.enraged ? 'enraged' : 'normal');
      var pg = A.cachedGrad(ctx, 'bossPlate|' + pstate + '|' + plateH.toFixed(1), function () {
        var g = ctx.createLinearGradient(0, 0, 0, plateH);
        if (pstate === 'dead') { g.addColorStop(0, 'rgba(90,64,20,0.94)'); g.addColorStop(1, 'rgba(58,40,12,0.94)'); }
        else if (pstate === 'enraged') { g.addColorStop(0, 'rgba(94,24,48,0.94)'); g.addColorStop(1, 'rgba(56,16,40,0.94)'); }
        else { g.addColorStop(0, 'rgba(58,32,92,0.94)'); g.addColorStop(1, 'rgba(38,22,66,0.94)'); }
        return g;
      });
      ctx.fillStyle = pg;
      ctx.fill();
      ctx.strokeStyle = bo.dead ? '#ffd166' : (lastOne ? 'rgba(255,197,61,' + (RM ? 0.95 : 0.65 + 0.35 * Math.sin(S.t * 8)) + ')'
        : bo.enraged ? 'rgba(255,110,140,0.9)' : 'rgba(200,150,240,0.75)');
      ctx.lineWidth = 2;
      ctx.stroke();
      /* 머리글: 이름(왼쪽) · 남은 주문(오른쪽) */
      ctx.textBaseline = 'middle';
      ctx.font = A.fontStr(clamp(plateH * 0.28, 11.5, 14), 900);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('⚙ 믹서 골렘', 11, plateH * 0.30);
      ctx.textAlign = 'right';
      var headTxt = bo.dead ? '🏆 격파!' : lastOne ? '마지막 1개!' : ('남은 주문 ' + bo.hp + '/' + bo.max + (bo.enraged ? ' 💢' : ''));
      ctx.font = A.fontStr(clamp(plateH * 0.32, 12.5, 16) * (1 + (bo.hpPulse || 0) * 0.10), 900);
      ctx.fillStyle = bo.dead || lastOne ? '#ffd166' : (bo.enraged ? '#ffb3c6' : '#e9d5ff');
      ctx.fillText(headTxt, plateW - 11, plateH * 0.30);
      /* 칸 게이지 */
      var segN = Math.max(1, bo.max || 1);
      var segAreaX = 10, segAreaW = plateW - 20, segGap = 2;
      var segW = (segAreaW - segGap * (segN - 1)) / segN;
      var segY = plateH * 0.55, segH = clamp(plateH * 0.30, 11, 15);
      var enrageFrom = Math.ceil(segN / 3); /* 남은 칸이 이 수 이하 = 분노 구간 */
      var ghost = bo.hpShow === undefined ? bo.hp : bo.hpShow;
      for (var si = 0; si < segN; si++) {
        var sx = segAreaX + si * (segW + segGap);
        var remainIdx = segN - si; /* 이 칸이 살아 있으면 남은 주문 수 */
        var inEnrageZone = remainIdx <= enrageFrom;
        A.roundRect(ctx, sx, segY, segW, segH, 3.5);
        ctx.fillStyle = inEnrageZone ? 'rgba(255,90,120,0.30)' : 'rgba(255,255,255,0.15)';
        ctx.fill();
        if (si < bo.hp) {
          A.roundRect(ctx, sx, segY, segW, segH, 3.5);
          var sgm = (bo.enraged || inEnrageZone) ? 'e' : 'n';
          var sg = A.cachedGrad(ctx, 'bossSeg|' + sgm + '|' + sx.toFixed(1) + '|' + segY.toFixed(1) + '|' + segW.toFixed(1) + '|' + segH.toFixed(1), function () {
            var g = ctx.createLinearGradient(sx, segY, sx, segY + segH);
            if (sgm === 'e') { g.addColorStop(0, '#ff9db1'); g.addColorStop(1, '#e2576f'); }
            else { g.addColorStop(0, '#d99bf0'); g.addColorStop(1, '#8a3ffc'); }
            return g;
          });
          ctx.fillStyle = sg;
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.fillRect(sx + 1.5, segY + 1.5, Math.max(0, segW - 3), 2.5);
        } else if (si < ghost) {
          /* 방금 잃은 칸의 잔상 — 깜빡이며 닳는다 */
          A.roundRect(ctx, sx, segY, segW * clamp(ghost - si, 0, 1), segH, 3.5);
          ctx.fillStyle = 'rgba(255,205,220,' + (RM ? 0.85 : 0.55 + 0.40 * Math.sin(S.t * 16)) + ')';
          ctx.fill();
        }
        if (remainIdx === enrageFrom + 1 && segN > 3) { /* 분노 경계 눈금 */
          ctx.fillStyle = 'rgba(255,180,195,0.95)';
          ctx.fillRect(sx + segW + segGap / 2 - 1, segY - 3, 2, segH + 6);
        }
      }
      ctx.restore();
    }
    /* 보스 말풍선 — 착지 뒤에만, 스프라이트 오른쪽 옆(HP 플레이트와 분리) */
    if (bo.speech && bo.speechT > 0 && (bo.landed || bo.dead) && !(S && S.banner)) {
      drawBubble(p.x + bw * 0.78, p.y - bh * 0.58 + introY + sinkY, bo.speech, 'boss',
        p.x + bw * 0.30, p.y - bh * 0.52 + introY + sinkY);
    }
  }

  function drawBelt(G) {
    var pickDecidedD = R.d.k === 'pick' && R.belt.some(function (c) { return c.state === 'fly'; });
    if (R.d.k === 'pick' && !R.done) {
      /* 왼쪽 출구 — 정답이 여기를 빠져나가면 주문 실패.
         경고는 '가장 먼저 빠져나갈 칩까지 남은 시간'만으로 정한다.
         어느 칩이든 출구가 가까우면 위험 구역이 붉어지고 속도선이
         빨라지며 게이트가 심장처럼 뛰고 라벨이 단계별로 조여든다 —
         정답 칩만 골라 표시하면 답이 새므로, 담을지 보낼지는 끝까지
         학생 몫이다. 정답을 이미 담은 뒤(비행 중)에는 경고를 끄고
         게이트를 초록으로 가라앉혀 결정이 끝났음을 알린다. */
      var urg = 0, critical = false;
      if (!pickDecidedD) {
        R.belt.forEach(function (c) {
          if (c.state !== 'belt') return;
          var eta = pickExitEta(c, G);
          urg = Math.max(urg, pickExitUrg(c, G, eta));
          if (pickExitCritical(c, G, eta)) critical = true;
        });
      }
      ctx.save();
      /* 위험 구역 — 출구 쪽으로 갈수록 붉은(결정 뒤엔 초록) 그라데이션.
         칩보다 먼저 그려 라벨을 가리지 않는다 */
      var dzW = clamp(G.W * 0.20, 64, 150);
      var dzA = 0.14, dzKey = 'beltDzOk|', dzCol = '31,157,99';
      if (!pickDecidedD) {
        var breathe = RM ? 1 : 0.85 + 0.15 * Math.sin((S ? S.t : 0) * (4 + 7 * urg));
        dzA = (0.06 + 0.18 * urg) * breathe; dzKey = 'beltDzWarn|'; dzCol = '226,87,111';
      }
      var dz = A.cachedGrad(ctx, dzKey + dzW.toFixed(1), function () {
        var g = ctx.createLinearGradient(0, 0, dzW, 0);
        g.addColorStop(0, 'rgba(' + dzCol + ',1)');
        g.addColorStop(1, 'rgba(' + dzCol + ',0)');
        return g;
      });
      ctx.save();
      ctx.globalAlpha = dzA;
      ctx.fillStyle = dz;
      ctx.fillRect(0, G.beltY - G.chipH * 0.80, dzW, G.chipH * 1.60);
      ctx.restore();
      /* 속도선 — 임박할수록 빠르고 짙게 왼쪽으로 흘러 벨트 속도가 눈에
         보인다. 칩 뒤에 깔리는 짧은 선이라 라벨 읽기를 방해하지 않는다 */
      if (urg > 0.05 && !RM) {
        ctx.strokeStyle = 'rgba(226,87,111,' + (0.10 + 0.26 * urg).toFixed(3) + ')';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        var spd = 240 + 460 * urg;
        for (var sli = 0; sli < 7; sli++) {
          var slx = dzW + 26 - (((S ? S.t : 0) * spd + sli * 67) % (dzW + 56));
          var sly = G.beltY + (sli - 3) * G.chipH * 0.21;
          var sllen = 16 + 30 * urg;
          ctx.beginPath();
          ctx.moveTo(slx, sly);
          ctx.lineTo(slx + sllen, sly);
          ctx.stroke();
        }
      }
      /* 출구 게이트 — 임박할수록 굵고, critical에서는 심박처럼 뛰며,
         오답 통과 직후엔 초록 잔상, 결정 뒤엔 초록으로 가라앉는다 */
      var beat = (critical && !RM)
        ? Math.pow(Math.max(0, Math.sin((S ? S.t : 0) * 9)), 3) : 0;
      var pulse = RM ? (0.55 + 0.30 * urg)
        : 0.38 + 0.22 * urg + 0.20 * Math.sin((S ? S.t : 0) * (5 + 8 * urg));
      ctx.fillStyle = pickDecidedD
        ? 'rgba(31,157,99,0.55)'
        : 'rgba(226,87,111,' + clamp(pulse + 0.25 * beat, 0, 0.92).toFixed(3) + ')';
      ctx.fillRect(0, G.beltY - G.chipH * 0.72, 7 + 4 * urg + 5 * beat, G.chipH * 1.44);
      if (R.gateFlash > 0) {
        ctx.fillStyle = 'rgba(31,157,99,' + (0.55 * R.gateFlash).toFixed(3) + ')';
        ctx.fillRect(0, G.beltY - G.chipH * 0.72, 13, G.chipH * 1.44);
      }
      /* 게이트 라벨 3단계 — 평소 규칙 안내 → 곧 출구 → 지금 결정.
         글자도 임박도와 함께 커져 시선이 출구로 끌린다 */
      var gateFs = pickDecidedD ? 11 : 10.5 + 2.2 * urg;
      ctx.font = A.fontStr(gateFs, 900);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      var gateTxt = pickDecidedD ? '✓ 담기 완료'
        : (critical ? '◀ 지금 결정!' : (urg > 0.45 ? '◀ 곧 출구!' : '◀ 놓치면 실패'));
      ctx.strokeText(gateTxt, 13, G.beltY - G.chipH * 0.98);
      ctx.fillStyle = pickDecidedD ? '#1f9d63'
        : (critical ? '#c22e4d' : 'rgba(194,67,94,0.92)');
      ctx.fillText(gateTxt, 13, G.beltY - G.chipH * 0.98);
      ctx.restore();
      /* 오른쪽 진입 예고 — 남은 재료 개수(●)와 도착 임박(‹ 개수·금색)만
         알린다. 라벨을 미리 보여 주지 않으므로 인내심이 멈춘 구간에
         답을 읽는 일은 없고, 빈 벨트를 기다리는 답답함만 줄어든다.
         영역 E: 들어오는 칩이 이미 고를 수 있는 만큼 들어왔고 뒤에
         남은 재료도 없으면 알약은 물러난다(칩 본체·배지가 그 자리를
         대신한다). 남은 재료가 있어 알약을 유지할 때도, 알약 아래쪽이
         진입 게이트 위끝보다 8px 위에 오게 올려 칩 왼쪽 위 배지와
         겹치지 않게 한다(작은 화면일수록 예전 자리는 배지와 겹쳤다). */
      var nw = pickNextWaiting(G);
      var enteringReady = !!(nw.enteringChip && chipActionable(nw.enteringChip, G.W));
      if (!pickDecidedD && (nw.count > 0 || (nw.entering && !enteringReady))) {
        ctx.save();
        ctx.fillStyle = (nw.count > 0 && nw.eta <= 1.1)
          ? 'rgba(224,168,0,0.75)' : 'rgba(125,141,166,0.45)';
        ctx.fillRect(G.W - 5, G.beltY - G.chipH * 0.72, 5, G.chipH * 1.44);
        ctx.restore();
        var chev = nw.eta <= 1.1 ? '‹‹‹' : (nw.eta <= 2.4 ? '‹‹' : '‹');
        var dots = '';
        for (var di = 0; di < nw.count; di++) dots += '●';
        var pillFs = clamp(G.W * 0.037, 12, 16); /* drawMergePill과 같은 글자 크기 */
        var pillY = G.beltY - G.chipH * 0.72 - (pillFs + 15) / 2 - 8;
        drawMergePill(G.W - 72, pillY,
          nw.count > 0 ? ('다음 재료 ' + dots + ' ' + chev) : '재료 들어오는 중 ‹',
          (nw.count > 0 && nw.eta <= 1.1) ? 'gold' : 'info', G, 0.96);
      }
    }
    /* 집어 올린 빈자리 잔상 — 정답 칩이 있던 자리가 옅게 가라앉으며
       사라져 '여기서 담았다'가 남는다(비행 칩과 같은 라벨이라 읽기 쉽다) */
    if (R.d.k === 'pick' && R.pickGhost) {
      var gh = R.pickGhost, gk = clamp(gh.t / 0.45, 0, 1);
      A.chip(ctx, {
        x: gh.x, y: gh.y + (RM ? 0 : gk * 10), w: gh.w, h: gh.h,
        label: gh.label, size: gh.size, alpha: 0.34 * (1 - gk), glow: 0
      });
    }
    /* 숫자 키 배지 순위 — keyAct와 같은 목록이라 배지=실제 키다.
       서빙이 끝난 라운드(R.done)는 키가 막히므로 배지도 숨긴다 */
    var keyList = R.done ? [] : beltKeyList();
    var badges = [];
    var items = R.belt.concat(R.chips);
    items.forEach(function (it) {
      if (it.state === 'gone' || it.state === 'fly') {
        if (it.state === 'fly') {
          var fsc = it.scale || 1;
          /* 궤적 잔상 — 지나온 자리가 금빛으로 옅어지며 포물선을 그린다 */
          if (it.flyTrail && it.flyTrail.length) {
            ctx.save();
            it.flyTrail.forEach(function (tp, ti) {
              var ta = (ti + 1) / it.flyTrail.length;
              ctx.globalAlpha = 0.20 * ta;
              ctx.fillStyle = '#ffc53d';
              A.roundRect(ctx, tp.x - it.w * tp.s * 0.5, tp.y - it.h * tp.s * 0.5,
                it.w * tp.s, it.h * tp.s, Math.min(it.h * tp.s * 0.42, 26));
              ctx.fill();
            });
            ctx.restore();
          }
          /* 벨트 위 그림자 — 칩이 높이 뜰수록 작고 옅어져 높이가 읽힌다 */
          var liftH = clamp((G.beltY - (it.y || it.sy)) / Math.max(1, G.H * 0.30), 0, 1);
          A.softShadow(ctx, it.x || it.sx, G.beltY + it.h * 0.56,
            it.w * 0.42 * (1 - liftH * 0.45), it.h * 0.16, 0.20 * (1 - liftH * 0.65));
          /* 목표 링 — 오븐(보스)이 도착을 기다리며 조여든다 */
          var tgD = S.boss ? A.iu(A.anchor().boss[0], A.anchor().boss[1]) : G.oven;
          var ringR = (1 - (it.flyK || 0)) * Math.max(34, it.w * 0.55) + 14;
          ctx.save();
          ctx.globalAlpha = 0.35 + 0.45 * (it.flyK || 0);
          ctx.strokeStyle = 'rgba(255,170,40,0.9)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(tgD.x, tgD.y, ringR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          ctx.save();
          ctx.translate(it.x || it.sx, it.y || it.sy);
          if (it.flyRot) ctx.rotate(it.flyRot);
          A.chip(ctx, {
            x: 0, y: 0, w: it.w * fsc * (it.flySx || 1), h: it.h * fsc * (it.flySy || 1),
            label: it.label, size: it.size * fsc, alpha: 1, glow: 1.15
          });
          ctx.restore();
        }
        return;
      }
      if (it.x < -it.w || it.x > G.W + it.w) return;
      /* 영역 E: 아직 고를 수 없는 가장자리 칩(진입 예고·퇴장 꼬리 끝)은
         옅고 글로우 없이 그려 '보이지만 아직/이제 못 고른다'를 알린다.
         배지·키·터치가 켜지는 기준(chipActionable)과 같은 경계에서
         본체가 또렷해지므로, 연출과 판정이 어긋나지 않는다. */
      var visFrac = chipVisibleFrac(it, G.W);
      var edgeAlpha = 1, edgeReady = true;
      if (it.state === 'belt' && chipEntering(it, G.W) && visFrac < CHIP_ENTER_FRAC) {
        edgeReady = false;
        edgeAlpha = 0.55 + 0.45 * (visFrac / CHIP_ENTER_FRAC);
      } else if (it.state === 'belt' && !chipEntering(it, G.W) && visFrac < CHIP_EXIT_FRAC) {
        edgeReady = false;
        edgeAlpha = 0.45 + 0.55 * (visFrac / CHIP_EXIT_FRAC);
      }
      A.softShadow(ctx, it.x, it.y + it.h * 0.56, it.w * 0.42, it.h * 0.16, 0.20 * edgeAlpha);
      var dragging = !!(R.drag && R.drag.t === it);
      var isScale = R.d.k === 'scale';
      /* 접시 위에 올라탄 순간 손에 든 칩은 옅어지고 양쪽 고스트가 주인공이 된다 */
      var snapped = isScale && dragging && R.drag.overPan !== null && R.drag.overPan !== undefined;
      var shakeX = (isScale && it.wrongT > 0 && !RM)
        ? Math.sin((S ? S.t : 0) * 55) * 4 * Math.min(1, it.wrongT * 2) : 0;
      var landPop = (isScale && it.landT > 0 && !RM)
        ? 1 + 0.09 * Math.sin((1 - it.landT / 0.20) * Math.PI) : 1;
      /* pick 출구 임박도 — 어느 칩이든 같은 규칙으로 밝아지고 살짝
         커진다(라벨 가독성·탭 표적). 속도가 0인 freeze에서도 위치
         기준 임박도는 그대로 보인다. */
      var exitEta = (R.d.k === 'pick' && !R.done && it.state === 'belt')
        ? pickExitEta(it, G) : Infinity;
      var exitUrg = (R.d.k === 'pick' && !R.done && it.state === 'belt')
        ? pickExitUrg(it, G, exitEta) : 0;
      var exitCrit = exitUrg > 0 && pickExitCritical(it, G, exitEta);
      var exitGlow = exitCrit ? 1.35 : (exitUrg > 0 ? 1.0 : 0.55);
      var exitPop = (exitUrg > 0 && !RM) ? 1 + 0.05 * exitUrg : 1;
      /* 결정 뒤(비행 중) 남은 칩의 출구 경고는 끈다 — 이미 끝난 결정이다 */
      if (pickDecidedD) { exitUrg = 0; exitCrit = false; exitGlow = 0.55; exitPop = 1; }
      /* 오답 반동 포커스 — 반동 칩만 또렷하고 나머지는 가라앉는다 */
      var isReject = it.state === 'reject';
      var rejectDim = (R.pickReject && !isReject) ? 0.5 : 1;
      /* 출구 빨려듦 — 게이트를 넘는 동안 가로로 늘어나며 빠져나가는
         느낌(어느 칩이든 같은 규칙이라 답 신호가 아니다) */
      var suck = (R.d.k === 'pick' && it.state === 'belt' && !RM)
        ? clamp((it.w / 2 - it.x) / Math.max(1, it.w), 0, 1) : 0;
      var suckSx = 1 + 0.20 * Math.sin(suck * Math.PI);
      /* critical 떨림 — 그리기만 ±1px, 판정 위치는 그대로다 */
      var critJx = (exitCrit && !RM) ? Math.sin((S ? S.t : 0) * 40 + (it.seq || 0) * 2.1) * 1.1 : 0;
      /* 드래그 lean — 움직이는 방향으로 칩이 기울고 속도가 붙으면 살짝
         커진다. 멈추면 속도 감쇠로 곧게 서서 착지 판정과 모습이 맞는다 */
      var lean = (isScale && dragging && !RM)
        ? clamp((R.drag.vx || 0) * 0.00013, -0.17, 0.17) : 0;
      var speedPop = (isScale && dragging && !RM)
        ? 1 + Math.min(0.06, Math.hypot(R.drag.vx || 0, R.drag.vy || 0) * 0.000035) : 1;
      if (lean) {
        ctx.save();
        ctx.translate(it.x + shakeX, it.y);
        ctx.rotate(lean);
        ctx.translate(-(it.x + shakeX), -it.y);
      }
      A.chip(ctx, {
        x: it.x + shakeX + critJx, y: it.y, w: it.w * suckSx, h: it.h, label: it.label, size: it.size,
        tone: (isScale ? A.toneOf('×') : undefined),
        alpha: (snapped ? 0.30 : it.alpha * edgeAlpha) * rejectDim,
        glow: dragging ? 1.5 : (it.cool > 0 || !edgeReady ? 0 : exitGlow),
        pressed: dragging, scale: (dragging ? (snapped ? 0.94 : 1.07) : 1) * landPop * exitPop * speedPop
      });
      if (lean) ctx.restore();
      if (exitUrg > 0) {
        /* 마감 바 — 칩 아래에서 줄어드는 막대가 '빠져나가기까지 남은
           여유'다. 임박 구간에서는 붉어지고 칩 테두리가 맥동한다.
           인내심 게이지와는 다른, 이 칩 하나의 마감 표시다. */
        ctx.save();
        if (exitCrit) {
          var ringA = RM ? 0.85
            : 0.55 + 0.35 * Math.sin((S ? S.t : 0) * (11 + 12 * (1 - clamp(exitEta, 0, 1))));
          A.roundRect(ctx, it.x - it.w / 2 - 3.5, it.y - it.h / 2 - 3.5,
            it.w + 7, it.h + 7, Math.min(it.h * 0.46, 24));
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = 'rgba(226,87,111,' + clamp(ringA, 0, 0.95).toFixed(3) + ')';
          ctx.stroke();
        }
        var dbW = it.w * 0.78, dbH = exitCrit ? 6 : 5;
        /* 배지와 같은 원칙 — 화면 안으로 clamp해 본체와 따로 떠 있게
           하지 않고, 칩 아래에 붙은 채 함께 빠져나간다 */
        var dbX = it.x + critJx - dbW / 2;
        var dbY = it.y + it.h / 2 + 7;
        A.roundRect(ctx, dbX, dbY, dbW, dbH, dbH / 2);
        ctx.fillStyle = 'rgba(34,49,74,0.20)';
        ctx.fill();
        var dbFill = Math.max(dbH, dbW * (1 - exitUrg));
        A.roundRect(ctx, dbX, dbY, dbFill, dbH, dbH / 2);
        ctx.fillStyle = exitCrit
          ? (RM ? '#e2576f' : 'rgba(226,87,111,' + (0.72 + 0.28 * Math.sin((S ? S.t : 0) * 14)).toFixed(3) + ')')
          : '#f0b93f';
        ctx.fill();
        /* 눈금 — 남은 여유가 칸으로 읽힌다(심박 틱 단계와 같은 호흡) */
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        for (var dbi = 1; dbi < 4; dbi++) {
          var dbtx = dbX + dbW * dbi / 4;
          if (dbtx < dbX + dbFill - 1) ctx.fillRect(dbtx, dbY + 1, 1.6, dbH - 2);
        }
        ctx.restore();
      }
      if (isReject) {
        /* 오답 반동 스탬프 — 붉은 테두리와 ✕가 오버슈트로 찍히고,
           칩이 버려지는 동안 함께 옅어진다. 카드가 열리기 전 0.44초가
           '잘못 담았다'는 몸의 기억이 된다 */
        var rjK = clamp(it.rejK || 0, 0, 1);
        var stampIn = clamp(rjK / 0.35, 0, 1);
        var stampSc = RM ? 1 : 1 + 2.2 * Math.pow(stampIn - 1, 3) + 1.2 * Math.pow(stampIn - 1, 2);
        ctx.save();
        ctx.globalAlpha = it.alpha;
        A.roundRect(ctx, it.x - it.w / 2 - 3.5, it.y - it.h / 2 - 3.5,
          it.w + 7, it.h + 7, Math.min(it.h * 0.46, 24));
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(226,87,111,' + (RM ? 0.9 : 0.65 + 0.3 * Math.sin((S ? S.t : 0) * 18)).toFixed(3) + ')';
        ctx.stroke();
        var xr2 = clamp(it.h * 0.34, 13, 20) * stampSc;
        var xx2 = it.x + it.w / 2 - xr2 * 0.25;
        var xy2 = it.y - it.h / 2 + xr2 * 0.25;
        ctx.beginPath();
        ctx.arc(xx2, xy2, xr2, 0, Math.PI * 2);
        ctx.fillStyle = '#e2576f';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        ctx.font = A.fontStr(xr2 * 1.05, 900);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('✕', xx2, xy2 + 0.5);
        ctx.restore();
      }
      if (isScale && it.wrongT > 0) {
        /* 틀린 칩 표시 — 복귀하는 동안 따라다니는 붉은 ✕ */
        var xr = clamp(it.h * 0.26, 10, 15);
        /* ✕도 칩 모서리에 고정 — 가장자리에서 본체와 따로 떠 보이지 않게 */
        var xx = it.x + shakeX + it.w / 2 - xr * 0.3;
        var xy = it.y - it.h / 2 + xr * 0.3;
        ctx.save();
        ctx.globalAlpha = Math.min(1, it.wrongT * 2.5);
        ctx.beginPath();
        ctx.arc(xx, xy, xr, 0, Math.PI * 2);
        ctx.fillStyle = '#e2576f';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        ctx.font = A.fontStr(xr * 1.05, 900);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('✕', xx, xy + 0.5);
        ctx.restore();
      }
      if (isScale && it.cool > 0 && (it.state === 'belt' || it.state === 'return')) {
        /* 쿨다운 바 — 얼마나 식어야 다시 잡을 수 있는지 보인다 */
        var cw2 = it.w * 0.72, ch2 = 5;
        var cx2 = it.x + shakeX - cw2 / 2, cy2 = it.y + it.h / 2 - ch2 - 3;
        ctx.save();
        A.roundRect(ctx, cx2, cy2, cw2, ch2, ch2 / 2);
        ctx.fillStyle = 'rgba(34,49,74,0.22)';
        ctx.fill();
        A.roundRect(ctx, cx2, cy2, cw2 * clamp(1 - it.cool / 1.4, 0, 1), ch2, ch2 / 2);
        ctx.fillStyle = '#f0b93f';
        ctx.fill();
        ctx.restore();
      }
      /* 숫자 키 배지(1~4) — 칩 왼쪽 위 모서리에 붙어 칩과 함께 움직인다.
         가장자리에 걸려도 배지만 안쪽으로 당기지 않는다(본체보다 먼저
         떠 보이던 원인). 흔들림(shakeX)·착지/출구 팝까지 같은 값을
         넘겨 배지가 본체 연출을 그대로 따라간다. */
      var keyIdx = keyList.indexOf(it);
      if (keyIdx >= 0 && keyIdx < 4) {
        badges.push([it, keyIdx + 1, {
          reveal: chipBadgeReveal(it, G.W), dx: shakeX, pop: landPop * exitPop
        }]);
      }
    });
    /* 배지는 칩을 다 그린 뒤에 — 이웃 칩의 글로우·그림자에 가려지지 않게 */
    badges.forEach(function (b) { drawKeyBadge(b[0], b[1], G, false, b[2]); });
    /* 흘려보내기 ✓ 스탬프 — 오답이 완전히 나간 뒤 출구 위에 찍혀
       연속 횟수와 점(●)으로 쌓인다. 오버슈트로 찍히고 떠오르며 사라져
       작은 회색 글씨였던 보상이 손맛으로 남는다 */
    if (R.d.k === 'pick' && R.passFx) {
      var pf = R.passFx;
      var pk = clamp(pf.t / 1.05, 0, 1);
      var pin = clamp(pf.t / 0.22, 0, 1);
      var psc = RM ? 1 : 1 + 2.2 * Math.pow(pin - 1, 3) + 1.2 * Math.pow(pin - 1, 2);
      var palpha = pk < 0.7 ? 1 : 1 - (pk - 0.7) / 0.3;
      var pcx = 40, pcy = G.beltY - G.chipH * 1.52 - (RM ? 0 : pk * 16);
      var pr = Math.max(0.01, 16 * psc); /* t=0에서 psc가 0 — 부동소수 −2e-15가 arc()를 던지지 않게 */
      ctx.save();
      ctx.globalAlpha = palpha;
      ctx.beginPath();
      ctx.arc(pcx, pcy + 2, pr, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(31,120,80,0.30)';
      ctx.fill();
      ctx.globalAlpha = palpha;
      ctx.beginPath();
      ctx.arc(pcx, pcy, pr, 0, Math.PI * 2);
      ctx.fillStyle = '#1f9d63';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.font = A.fontStr(pr * 1.05, 900);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('✓', pcx, pcy + 1);
      ctx.textAlign = 'left';
      ctx.font = A.fontStr(15, 900);
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      var ptxt = pf.streak >= 2 ? ('잘 보냈어요 ×' + pf.streak) : '잘 보냈어요';
      ctx.strokeText(ptxt, pcx + pr + 7, pcy - 4);
      ctx.fillStyle = '#1f9d63';
      ctx.fillText(ptxt, pcx + pr + 7, pcy - 4);
      /* 연속 점 — 최대 5개까지 차오른다 */
      var pips = Math.min(5, Math.max(3, pf.streak));
      for (var ppi = 0; ppi < pips; ppi++) {
        ctx.beginPath();
        ctx.arc(pcx + pr + 11 + ppi * 13, pcy + 13, 4, 0, Math.PI * 2);
        ctx.fillStyle = ppi < pf.streak ? '#1f9d63' : 'rgba(31,157,99,0.25)';
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /* opts가 있으면 벨트 칩 배지: 위치를 화면 안으로 clamp하지 않고
     칩 모서리에 고정한다. 진입 때는 reveal만큼 본체 위에서 자라나고,
     퇴장 때는 모서리와 함께 화면 밖으로 나간다 — 배지가 본체보다
     먼저/늦게 가장자리에 떠 있는 일이 없다.
     opts가 없으면 조리대(merge) 항 배지: 항은 작업대 안에 머무르므로
     기존처럼 가장자리에서만 살짝 안쪽으로 당겨 숫자를 지킨다. */
  function drawKeyBadge(it, n, G, active, opts) {
    var r0 = clamp(it.h * 0.30, 11, 16);
    var reveal = opts ? clamp(opts.reveal === undefined ? 1 : opts.reveal, 0, 1) : 1;
    var pop = opts && opts.pop ? opts.pop : 1;
    var r = r0 * pop * (opts ? 0.55 + 0.45 * reveal : 1);
    var bx = it.x + (opts && opts.dx ? opts.dx : 0) + (-it.w / 2 + r0 * 0.35) * pop;
    var by = it.y + (-it.h / 2 + r0 * 0.35) * pop;
    if (!opts) bx = clamp(bx, r + 2, Math.max(r + 2, G.W - r - 2));
    /* 모서리가 화면 밖으로 나간 배지는 캔버스가 알아서 잘라 준다.
       완전히 나갔으면 그리지 않는다. */
    if (bx + r < 0 || bx - r > G.W) return;
    ctx.save();
    /* 쿨다운 중인 칩은 눌러도 반응이 없으니 배지도 흐리게 */
    ctx.globalAlpha = (it.cool > 0 ? 0.45 : (it.alpha === undefined ? 1 : it.alpha))
      * (opts ? 0.25 + 0.75 * reveal : 1);
    /* shadowBlur 대신 값싼 아래 그림자 원 — 배지 4개가 프레임마다 블러를 쓰던 것 */
    ctx.beginPath();
    ctx.arc(bx, by + 1.5, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(60,40,10,0.30)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fillStyle = active ? '#c48d00' : '#22314a';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.font = A.fontStr(r * 1.08, 900);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(n), bx, by + 0.5);
    ctx.restore();
  }

  /* 조리대 위 한 줄 알약 — 미리보기(초록)·불가 이유(붉음)·안내(남색)·완성 임박(금색) */
  function drawMergePill(x, y, text, kind, G, alpha, pillScale) {
    var fs = clamp(G.W * 0.037, 12, 16);
    ctx.save();
    ctx.font = A.fontStr(fs, 900);
    var tw = ctx.measureText(text).width;
    if (tw > G.W - 44) { /* 좁은 화면에서는 글자를 줄여서라도 한 줄로 */
      fs = Math.max(10.5, fs * (G.W - 44) / tw);
      ctx.font = A.fontStr(fs, 900);
      tw = ctx.measureText(text).width;
    }
    var w = tw + 24, h = fs + 15;
    var px = clamp(x, w / 2 + 4, Math.max(w / 2 + 4, G.W - w / 2 - 4));
    var py = Math.max(h / 2 + 4, y);
    var skin = {
      ok:   ['rgba(232,250,240,0.97)', '#1f9d63', '#14532d'],
      bad:  ['rgba(255,240,243,0.97)', '#e2576f', '#7c2338'],
      info: ['rgba(240,246,255,0.95)', '#7cc2ea', '#22314a'],
      gold: ['rgba(255,248,225,0.97)', '#e0a800', '#6d4a06']
    }[kind] || ['rgba(255,255,255,0.95)', '#cfdfef', '#22314a'];
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    if (pillScale && pillScale !== 1) { /* 등장 팝 — 중심에서 자라난다 */
      ctx.translate(px, py);
      ctx.scale(pillScale, pillScale);
      ctx.translate(-px, -py);
    }
    A.roundRect(ctx, px - w / 2, py - h / 2 + 2, w, h, h / 2);
    ctx.fillStyle = 'rgba(60,40,10,0.28)';
    ctx.fill();
    A.roundRect(ctx, px - w / 2, py - h / 2, w, h, h / 2);
    ctx.fillStyle = skin[0];
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = skin[1];
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = skin[2];
    ctx.fillText(text, px, py + 0.5);
    ctx.restore();
  }

  function drawBench(G) {
    /* 접시 */
    var live = R.tokens.filter(function (t) { return t.state !== 'gone'; });
    var steps = R.done ? null : mergeStepsLeft();
    var almost = steps === 1 && live.length > 1;
    var finished = steps === 0 && !!R.mergeDoneScheduled;
    var tray = null;
    if (live.length) {
      var x0 = 1e9, x1 = -1e9;
      live.forEach(function (t) {
        var hx = t.hx !== undefined ? t.hx : t.x;
        x0 = Math.min(x0, hx - t.w * 0.5);
        x1 = Math.max(x1, hx + t.w * 0.5);
      });
      x0 = Math.max(G.W * 0.03, x0 - 22);
      x1 = Math.min(G.W * 0.97, x1 + 22);
      var th = G.tokenH * 1.10;
      var ty = G.benchY - th * 0.50;
      tray = { x0: x0, x1: x1, y: ty, h: th };
      ctx.save();
      A.softShadow(ctx, (x0 + x1) / 2, ty + th * 0.94, (x1 - x0) * 0.52, th * 0.20, 0.22);
      A.roundRect(ctx, x0, ty, x1 - x0, th, th * 0.24);
      var tg = A.cachedGrad(ctx, 'benchTray|' + ty.toFixed(1) + '|' + th.toFixed(1), function () {
        var g = ctx.createLinearGradient(0, ty, 0, ty + th);
        g.addColorStop(0, '#f7dfb2');
        g.addColorStop(0.55, '#eec98d');
        g.addColorStop(1, '#dcae6c');
        return g;
      });
      ctx.fillStyle = tg;
      ctx.fill();
      /* 마지막 한 번·완성 직후면 쟁반 테두리가 금빛으로 숨 쉰다 */
      ctx.lineWidth = (almost || finished) ? 3.2 : 2;
      ctx.strokeStyle = (almost || finished)
        ? 'rgba(224,168,0,' + (RM ? 0.85 : 0.62 + 0.33 * Math.sin(S.t * 5)).toFixed(3) + ')'
        : 'rgba(160,116,54,0.45)';
      ctx.stroke();
      /* 나무 결 */
      ctx.save();
      A.roundRect(ctx, x0 + 3, ty + 3, x1 - x0 - 6, th - 6, th * 0.20);
      ctx.clip();
      ctx.strokeStyle = 'rgba(150,104,44,0.14)';
      ctx.lineWidth = 1.4;
      for (var wl = 1; wl < 4; wl++) {
        var wy = ty + (th * wl) / 4;
        ctx.beginPath();
        ctx.moveTo(x0, wy);
        ctx.bezierCurveTo(x0 + (x1 - x0) * 0.3, wy - 3, x0 + (x1 - x0) * 0.7, wy + 3, x1, wy);
        ctx.stroke();
      }
      ctx.restore();
      /* 진행 점 — 처음 최소 횟수(mergeTotal) 중 몇 번 붙였는지 쟁반 아래쪽에.
         완성까지 남은 횟수가 알약(1·2번 남음)보다 먼저부터 눈에 쌓인다. */
      var totalSeg = R.mergeTotal;
      if (!R.done && totalSeg >= 1 && steps !== null && totalSeg <= 8) {
        var segW = 16, segGap = 4, segsW = totalSeg * segW + (totalSeg - 1) * segGap;
        var segX = (x0 + x1) / 2 - segsW / 2, segY = ty + th - 9;
        var doneSeg = clamp(totalSeg - steps, 0, totalSeg);
        for (var si = 0; si < totalSeg; si++) {
          var isNext = si === doneSeg && steps > 0;
          ctx.save();
          ctx.globalAlpha = si < doneSeg ? 0.95 : (isNext && !RM ? 0.55 + 0.35 * Math.sin(S.t * 5) : 0.38);
          A.roundRect(ctx, segX + si * (segW + segGap), segY, segW, 5, 2.5);
          ctx.fillStyle = si < doneSeg ? '#1f9d63' : (almost || finished ? '#e0a800' : '#a07436');
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();
    }

    /* 드래그 미리보기 — 놓으면 붙을 상대와 그 결과를 미리 보여 준다.
       판정은 onUp과 같은 mergeTarget(히스테리시스 포함)이라 미리보기와
       실제 결과가 어긋나지 않는다. near는 붙기 전부터 차오르는 근접도. */
    var drag = (R.drag && R.d.k === 'merge') ? R.drag : null;
    var dragT = drag ? drag.t : null;
    var target = dragT ? mergeTarget(dragT, drag.targetId) : null;
    var plan = target ? mergePlan(dragT, target) : null;
    var near = dragT ? mergeNear(dragT) : null;
    var nearO = near ? near.o : null;
    var nearPlan = (nearO && nearO !== target) ? mergePlan(dragT, nearO) : plan;
    var nearK = drag ? clamp(drag.nearK || 0, 0, 1) : 0;

    /* 끌고 있는 항의 빈 자리 — 놓으면 돌아갈 곳이 보인다 */
    if (dragT && drag.moved > 10) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(160,116,54,0.75)';
      A.roundRect(ctx, dragT.hx - dragT.w / 2, dragT.hy - dragT.h / 2, dragT.w, dragT.h, dragT.h * 0.42);
      ctx.stroke();
      ctx.restore();
    }

    /* 잔상 — 빠르게 끌 때 항 뒤에 남는 옅은 윤곽 */
    if (drag && drag.trail && drag.trail.length && !RM) {
      var tone = A.toneOf(dragT.label);
      drag.trail.forEach(function (g) {
        ctx.save();
        ctx.globalAlpha = 0.20 * g.life;
        A.roundRect(ctx, g.x - dragT.w / 2, g.y - dragT.h / 2, dragT.w, dragT.h, dragT.h * 0.42);
        ctx.fillStyle = tone.b;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = tone.line;
        ctx.stroke();
        ctx.restore();
      });
    }

    /* 근접 연결선 — 가까워질수록 진하고 굵어지며, 확정되면 실선+배지가 된다.
       가능하면 초록(+), 불가능하면 붉은 점선(✕)이라 놓기 전에 안다. */
    if (dragT && nearO && nearK > 0.04) {
      var linkOk = !!(nearPlan && nearPlan.ok);
      var linkCol = '53,86,201';
      ctx.save();
      ctx.globalAlpha = target ? 0.95 : 0.25 + nearK * 0.6;
      if (!target) ctx.setLineDash([7, 5]);
      if (!RM && ctx.lineDashOffset !== undefined) ctx.lineDashOffset = -S.t * 30;
      ctx.lineWidth = target ? 3.5 : 1.5 + nearK * 2.5;
      ctx.strokeStyle = 'rgba(' + linkCol + ',0.9)';
      ctx.beginPath();
      ctx.moveTo(dragT.x, dragT.y);
      ctx.lineTo(nearO.x, nearO.y);
      ctx.stroke();
      ctx.restore();
      if (target) {
        var bx = (dragT.x + target.x) / 2, by = (dragT.y + target.y) / 2;
        var popK = RM ? 1 : clamp((drag.armedT || 0) / 0.16, 0, 1);
        var br = (11 + 0) * (0.5 + 0.5 * popK);
        ctx.save();
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fillStyle = '#3556c9';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        ctx.font = A.fontStr(br * 1.15, 900);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffffff';
        ctx.fillText('↔', bx, by + 0.5);
        ctx.restore();
      }
    }

    /* 틀린 합체 ✕ 다리 — 거부된 쌍을 붉은 점선으로 잇는다 */
    if (R.mergeRejectFx) {
      var rf = R.mergeRejectFx, rk2 = clamp(rf.t / 0.55, 0, 1);
      ctx.save();
      ctx.globalAlpha = 1 - rk2 * 0.55;
      ctx.setLineDash([7, 5]);
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#e2576f';
      ctx.beginPath();
      ctx.moveTo(rf.x1, rf.y1);
      ctx.lineTo(rf.x2, rf.y2);
      ctx.stroke();
      ctx.setLineDash([]);
      var rmx = (rf.x1 + rf.x2) / 2, rmy = (rf.y1 + rf.y2) / 2;
      var rr = 13 * (RM ? 1 : 0.6 + 0.4 * Math.min(1, rf.t / 0.12));
      ctx.beginPath();
      ctx.arc(rmx, rmy, rr, 0, Math.PI * 2);
      ctx.fillStyle = '#e2576f';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.font = A.fontStr(rr * 1.15, 900);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('✕', rmx, rmy + 0.5);
      ctx.restore();
    }

    /* 합체 수렴 고스트 — 두 항이 중심으로 가속하며 모이고 작아진다 */
    var mfx = R.mergeFx;
    if (mfx) {
      var mk = clamp(mfx.t / mfx.dur, 0, 1);
      var conv = clamp(mk / 0.42, 0, 1);
      if (conv < 1) {
        var ce = conv * conv; /* easeInQuad — 빨려 들어간다 */
        mfx.parts.forEach(function (pt) {
          var gx = pt.x + (mfx.mx - pt.x) * ce;
          var gy = pt.y + (mfx.my - pt.y) * ce - Math.sin(conv * Math.PI) * 6;
          ctx.save();
          ctx.translate(gx, gy);
          ctx.rotate(RM ? 0 : pt.side * 0.09 * conv);
          ctx.translate(-gx, -gy);
          A.chip(ctx, {
            x: gx, y: gy, w: pt.w, h: pt.h, label: pt.label, size: pt.size,
            alpha: 1 - conv * 0.30, glow: 1.3,
            scale: 1 - (mfx.outs.length ? 0.34 : 0.62) * ce
          });
          ctx.restore();
        });
      }
    }

    /* 끄는 항은 맨 위에 — 상대 항에 가려지지 않게 */
    var ordered = R.tokens.filter(function (t) { return t !== dragT; });
    if (dragT) ordered.push(dragT);
    ordered.forEach(function (t) {
      if (t.state === 'gone' && t.alpha <= 0) return;
      if (t.state === 'pop' && t.alpha <= 0) return;
      var sel = (R.sel === t || dragT === t);
      var shakeX = t.shake > 0 && !RM ? Math.sin(t.shake * 40) * 6 * t.shake : 0;
      var dx = t.x + shakeX, dy = t.y;
      /* 틀린 합체 lunge — 상대 쪽으로 다가갔다가 sin 곡선으로 돌아온다 */
      if (t.reject && !RM) {
        var rj = Math.sin(clamp(t.reject.t / 0.42, 0, 1) * Math.PI);
        dx += t.reject.dx * rj; dy += t.reject.dy * rj;
      }
      var rot = 0, sqx = 1, sqy = 1, scale = 1;
      if (t === dragT) {
        var lift = drag.lift || 0;
        dy -= 7 * lift; /* 들어올림 — 그림자와 함께 떠 보인다 */
        rot = RM ? 0 : (drag.tilt || 0);
        scale = 1 + 0.11 * lift;
        if (target && !RM) {
          /* 자석 — 보이는 위치만 상대 쪽으로 살짝 더 끌려가고 맥동한다 */
          dx += (target.x - t.x) * 0.07;
          dy += (target.y - t.y) * 0.07;
          scale += 0.025 * Math.sin(S.t * 10);
        }
        if (!RM) { /* 속도 스쿼시&스트레치 */
          sqx = 1 + Math.min(0.08, Math.abs(drag.vx || 0) / 6000) - Math.min(0.05, Math.abs(drag.vy || 0) / 9000);
          sqy = 1 + Math.min(0.08, Math.abs(drag.vy || 0) / 6000) - Math.min(0.05, Math.abs(drag.vx || 0) / 9000);
        }
      } else if (R.sel === t) {
        dy -= RM ? 3 : 4 + Math.sin(S.t * 6) * 1.6; /* 선택된 항은 떠서 맥동 */
        scale = 1.06;
      } else if (t === target) {
          dx += (dragT.x - t.x) * 0.06; dy += (dragT.y - t.y) * 0.06; scale = 1.05;
        } else if (t === nearO && nearPlan && !RM) {
        dx += (dragT.x - t.x) * 0.05 * nearK; /* 가까워질수록 마중이 커진다 */
        dy += (dragT.y - t.y) * 0.05 * nearK;
        scale = 1 + 0.04 * nearK;
      }
      if (t.state === 'pop' && !RM) {
        /* 섬광 뒤에 easeOutBack으로 튀어 오른다 */
        var pk = clamp((Math.min(1, t.pop) - 0.28) / 0.72, 0, 1);
        var pb = 1 + 2.2 * Math.pow(pk - 1, 3) + 1.2 * Math.pow(pk - 1, 2);
        scale = 0.55 + 0.45 * pb;
      }
      if (t.landT > 0 && !RM) { /* 착지 스쿼시 */
        var ls = t.landT * t.landT;
        sqx *= 1 + 0.07 * ls; sqy *= 1 - 0.09 * ls;
        dy += t.h * 0.04 * ls;
      }
      var isDrag = t === dragT;
      A.softShadow(ctx, dx, dy + t.h * (isDrag ? 0.62 : 0.52),
        t.w * (isDrag ? 0.46 : 0.40), t.h * 0.15, isDrag ? 0.15 : 0.22);
      ctx.save();
      if (rot || sqx !== 1 || sqy !== 1) {
        ctx.translate(dx, dy);
        ctx.rotate(rot);
        ctx.scale(sqx, sqy);
        ctx.translate(-dx, -dy);
      }
      A.chip(ctx, {
        x: dx, y: dy, w: t.w, h: t.h, label: t.label, size: t.size,
        alpha: t.alpha === undefined ? 1 : t.alpha,
        glow: sel ? 1.4 : (t === target ? 1.2
          : (t.state === 'pop' || t.fresh > 0 ? 1.2 : (almost || finished ? 0.95 : 0.5))),
        pressed: !!sel,
        scale: scale
      });
      ctx.restore();
      /* 결과 항 강조 링 — 퍼지면서 옅어진다 */
      if (t.fresh > 0 && t.state !== 'gone' && t.alpha > 0) {
        var pad = 5 + (1 - t.fresh) * 12;
        ctx.save();
        ctx.globalAlpha = t.fresh * 0.9;
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#e0a800';
        A.roundRect(ctx, dx - t.w / 2 - pad, dy - t.h / 2 - pad, t.w + pad * 2, t.h + pad * 2, t.h * 0.42 + pad);
        ctx.stroke();
        ctx.restore();
      }
      /* 완성 임박 — 남은 항 전부가 금빛으로 숨 쉰다(어느 쌍인지는 알려주지 않는다) */
      if ((almost || finished) && t.state !== 'gone' && t !== target && t.alpha > 0.4) {
        ctx.save();
        ctx.globalAlpha = RM ? 0.8 : 0.55 + 0.35 * Math.sin(S.t * 5);
        ctx.lineWidth = 2.6;
        ctx.strokeStyle = '#e0a800';
        A.roundRect(ctx, dx - t.w / 2 - 4, dy - t.h / 2 - 4, t.w + 8, t.h + 8, t.h * 0.42 + 4);
        ctx.stroke();
        ctx.restore();
      }
      /* 붙을 상대 윤곽 — 가능하면 초록 실선, 불가능하면 붉은 점선.
         확정 전 근접 상대는 nearK만큼 옅게 먼저 켜진다. */
      if (t === target && plan) {
        ctx.save();
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = '#3556c9';
        A.roundRect(ctx, dx - t.w / 2 - 4, dy - t.h / 2 - 4, t.w + 8, t.h + 8, t.h * 0.42 + 4);
        ctx.stroke();
        ctx.restore();
      } else if (t === nearO && nearPlan && nearK > 0.04) {
        ctx.save();
        ctx.globalAlpha = 0.25 + nearK * 0.65;
        
        ctx.lineWidth = 2 + nearK * 1.4;
        ctx.strokeStyle = '#3556c9';
        A.roundRect(ctx, dx - t.w / 2 - 4, dy - t.h / 2 - 4, t.w + 8, t.h + 8, t.h * 0.42 + 4);
        ctx.stroke();
        ctx.restore();
      }
      /* 거부된 항 붉은 윤곽 — 반동 동안 남는다 */
      if (t.rejectT > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, t.rejectT) * 0.9;
        ctx.setLineDash([7, 5]);
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#e2576f';
        A.roundRect(ctx, dx - t.w / 2 - 5, dy - t.h / 2 - 5, t.w + 10, t.h + 10, t.h * 0.42 + 5);
        ctx.stroke();
        ctx.restore();
      }
    });

    /* 합체 섬광 — 두 항이 닿은 뒤 중심에서 퍼진다 */
    if (mfx) {
      var fk = clamp((clamp(mfx.t / mfx.dur, 0, 1) - 0.42) / 0.58, 0, 1);
      if (fk > 0 && fk < 1) {
        var fe = 1 - Math.pow(1 - fk, 3);
        ctx.save();
        ctx.globalAlpha = (1 - fk) * (mfx.final ? 0.65 : 0.5);
        ctx.beginPath();
        ctx.arc(mfx.mx, mfx.my, 12 + (mfx.final ? 86 : 58) * fe, 0, Math.PI * 2);
        ctx.fillStyle = mfx.outs.length ? 'rgba(255,214,120,0.55)' : 'rgba(160,175,195,0.5)';
        ctx.fill();
        ctx.globalAlpha = (1 - fk) * 0.9;
        ctx.lineWidth = 3;
        ctx.strokeStyle = mfx.final ? '#e0a800' : '#ffd166';
        ctx.stroke();
        ctx.restore();
      }
    }

    /* 숫자 키 배지(1~6) — 벨트 칩과 같은 모양, 선택 중인 항은 금색.
       서빙이 끝난 라운드는 키가 막히므로 배지도 숨긴다 */
    if (!R.done) {
      mergeKeyList().slice(0, 6).forEach(function (t, i) {
        if ((t.alpha === undefined ? 1 : t.alpha) < 0.4) return; /* 아직 안 나타난 결과 항 배지 숨김 */
        drawKeyBadge(t, i + 1, G, R.sel === t || dragT === t);
      });
    }

    /* 알약은 한 번에 하나만 — 미리보기 > 틀린 이유 > 선택 안내 > 완성/임박 */
    if (target && plan) {
      var py2 = Math.min(dragT.y, target.y) - Math.max(dragT.h, target.h) * 0.98;
      var pillPop = RM ? 1 : 0.72 + 0.28 * Math.min(1, (drag.armedT || 0) / 0.16);
      if (plan.ok) {
        drawMergePill((dragT.x + target.x) / 2, py2,
          dragT.label + ' ↔ ' + target.label + ' · 놓으면 붙여 봐요', 'ok', G, 1, pillPop);
      } else {
        drawMergePill((dragT.x + target.x) / 2, py2,
          dragT.label + ' ↔ ' + target.label + ' · 놓으면 붙여 봐요', 'info', G, 1, pillPop);
      }
    } else if (R.mergeReject) {
      var rk = R.mergeReject.t;
      drawMergePill(R.mergeReject.x, R.mergeReject.y, R.mergeReject.text, 'bad', G,
        rk > 1.3 ? Math.max(0, 1 - (rk - 1.3) / 0.4) : 1,
        RM ? 1 : 0.72 + 0.28 * Math.min(1, rk / 0.16));
    } else if (R.sel && !R.done) {
      drawMergePill(R.sel.x, R.sel.y - R.sel.h * 0.98, '붙일 항을 골라요 · 탭/숫자키', 'info', G);
    } else if (!R.done && live.length && steps !== null && steps <= 2) {
      var topY = Math.min.apply(null, live.map(function (t) { return t.hy - t.h / 2; }));
      drawMergePill(G.cx, topY - 17,
        steps === 0 ? '✦ 완성! 서빙해요'
          : (steps === 1 ? '✦ 마지막 한 번 — 붙이면 완성!' : '완성까지 2번 남았어요'),
        steps <= 1 ? 'gold' : 'info', G);
    }
  }
  /* 등호 배지 — '양변에 똑같이 했으니 = 는 그대로'를 찍는 도장.
     드래그 중(양쪽 고스트 연결)·착지·적용 배지에서 같은 모양으로 반복된다 */
  function drawEqBadge(x, y, r, alpha, pop) {
    if (alpha <= 0.01 || r <= 0) return;
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.translate(x, y);
    var sc2 = pop || 1;
    ctx.scale(sc2, sc2);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = '#1f9d63';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.font = A.fontStr(r * 1.15, 900);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('=', 0, 0.5);
    ctx.restore();
  }
  /* 접시 위 식 라벨 — art.js A.scale와 같은 크기·맞춤 규칙.
     모핑(옛 식→새 식)과 x 공개 때 엔진이 직접 그린다 */
  function drawPanLabel(text, pan, sc, alpha, mul, color, dy) {
    if (!text || alpha <= 0.01) return;
    var panW = sc.w * 0.30;
    var fs = sc.w * 0.115 * (mul || 1);
    var m = A.measure(ctx, text, fs);
    var fit = Math.min(1, (panW * 0.82) / Math.max(1, m.w));
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    A.label(ctx, text, pan.x, pan.y + (dy || 0), fs * fit, color || '#3a2c12');
    ctx.restore();
  }

  function drawScale(G) {
    var sc = R.scale;
    if (!sc) return;
    var morph = sc.morph;
    A.scale(ctx, {
      x: sc.x, y: sc.y + (sc.dipY || 0), w: sc.w, tilt: sc.tilt,
      /* 모핑 중에는 접시 라벨을 엔진이 겹쳐 그린다(옛 식 가라앉음+새 식 팝) */
      left: morph ? '' : R.cur.l, right: morph ? '' : R.cur.r,
      flash: sc.flash, t: S.t
    });
    var pans = panCenters() || [];
    var radii = panRadii();
    var panW = sc.w * 0.30;
    var done = R.step >= scaleSteps().length;
    var xSide = R.cur.l === 'x' ? -1 : (R.cur.r === 'x' ? 1 : 0);

    if (morph && pans.length === 2) {
      var mk = RM ? 1 : clamp(morph.t / 0.42, 0, 1);
      var me = 1 - Math.pow(1 - mk, 3);
      [morph.fl, morph.fr].forEach(function (txt, i) {
        drawPanLabel(txt, pans[i], sc, (1 - me) * 0.85, 1 - 0.16 * me, '#8a7a5c', me * 11);
      });
      [morph.tl, morph.tr].forEach(function (txt, i) {
        var isX = morph.last && txt === 'x';
        drawPanLabel(txt, pans[i], sc, me,
          (1 + 0.24 * Math.sin(mk * Math.PI)) * (isX ? 1.22 : 1),
          isX ? '#1f7a3d' : '#3a2c12', (1 - me) * 9);
      });
    }

    /* x 고립 완성 — x 접시에 금빛 후광·반짝임이 돌고 라벨이 커진다.
       어느 쪽이 x인지, 답이 어느 접시에서 나왔는지 한눈에 남는다 */
    if (sc.reveal && xSide && pans.length === 2) {
      var rk2 = RM ? 1 : clamp(sc.reveal.t / 0.5, 0, 1);
      var xPan = pans[xSide < 0 ? 0 : 1];
      ctx.save();
      var haloPulse = RM ? 1 : 1 + 0.05 * Math.sin(S.t * 5);
      ctx.beginPath();
      ctx.ellipse(xPan.x, xPan.y, radii.rx * 1.06 * haloPulse, radii.ry * 1.18 * haloPulse, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,209,102,' + (0.20 * rk2).toFixed(3) + ')';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(240,169,31,' + (0.85 * rk2).toFixed(3) + ')';
      ctx.stroke();
      if (!RM) {
        for (var si = 0; si < 8; si++) {
          var ang = si / 8 * Math.PI * 2 + S.t * 0.8;
          var sr = radii.rx * (1.12 + 0.07 * Math.sin(S.t * 3.2 + si * 1.7));
          ctx.beginPath();
          ctx.arc(xPan.x + Math.cos(ang) * sr, xPan.y + Math.sin(ang) * sr * 0.45,
            2.2 + 1.1 * Math.sin(S.t * 4 + si), 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(240,169,31,' + (0.75 * rk2).toFixed(3) + ')';
          ctx.fill();
        }
      }
      ctx.restore();
      if (!morph) drawPanLabel('x', xPan, sc, rk2, 1.22, '#1f7a3d', 0);
    }

    /* 수평계 — 빔과 함께 기울고 버블은 높은 쪽으로 흐른다. 수평이면
       초록. 균형 회복(settleT) 순간 후광이 번져 '멈췄다'가 보인다 */
    (function () {
      var vw = sc.w * 0.21, vh = Math.max(11, sc.w * 0.040);
      var level = Math.abs(sc.tilt || 0) < 0.012;
      ctx.save();
      ctx.translate(sc.x, sc.y - sc.w * 0.048 + (sc.dipY || 0));
      ctx.rotate(sc.tilt || 0);
      if (sc.settleT > 0) {
        ctx.beginPath();
        ctx.ellipse(0, 0, vw * 0.62, vh * 1.15, 0, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(31,157,99,' + (0.8 * sc.settleT).toFixed(3) + ')';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      A.roundRect(ctx, -vw / 2, -vh / 2, vw, vh, vh / 2);
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = level ? 'rgba(31,157,99,0.75)' : 'rgba(160,116,54,0.55)';
      ctx.stroke();
      ctx.strokeStyle = 'rgba(34,49,74,0.35)';
      ctx.lineWidth = 1.2;
      [-0.16, 0.16].forEach(function (f) {
        ctx.beginPath();
        ctx.moveTo(vw * f, -vh * 0.30);
        ctx.lineTo(vw * f, vh * 0.30);
        ctx.stroke();
      });
      var bx = clamp(-(sc.tilt || 0) * sc.w * 0.9, -(vw / 2 - vh * 0.42), vw / 2 - vh * 0.42);
      ctx.beginPath();
      ctx.arc(bx, 0, vh * 0.34, 0, Math.PI * 2);
      ctx.fillStyle = level ? '#1f9d63' : '#f0a91f';
      ctx.fill();
      ctx.restore();
      if (sc.settleT > 0.35 && !R.drag) {
        ctx.save();
        ctx.globalAlpha = clamp((sc.settleT - 0.35) / 0.65, 0, 1);
        ctx.font = A.fontStr(Math.max(11, sc.w * 0.045), 900);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#1f7a3d';
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 3;
        var ly = sc.y - sc.w * 0.048 - vh - 8;
        ctx.strokeText('수평 ✓', sc.x + vw * 0.72, ly);
        ctx.fillText('수평 ✓', sc.x + vw * 0.72, ly);
        ctx.restore();
      }
    })();

    /* 틀린 칩 거부 — 양쪽 접시가 붉은 점선으로 깜빡인다 */
    if (sc.reject > 0) {
      pans.forEach(function (pan) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, sc.reject) * (RM ? 0.8 : 0.55 + 0.45 * Math.sin(S.t * 26));
        ctx.setLineDash([6, 5]);
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#e2576f';
        ctx.beginPath();
        ctx.ellipse(pan.x, pan.y, radii.rx, radii.ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
    }

    /* 방금 양변에 적용한 연산 배지 — 양쪽 접시 아래에 똑같이 찍혔다가
       (팝→유지→페이드) 등호 배지로 연결돼 사라진다 */
    if (sc.applied && pans.length === 2) {
      var ak = clamp(sc.applied.t / 1.05, 0, 1);
      var aAlpha = ak < 0.14 ? ak / 0.14 : (ak > 0.72 ? 1 - (ak - 0.72) / 0.28 : 1);
      var badgeY = pans[0].y + radii.ry * 0.78;
      ctx.save();
      ctx.globalAlpha = aAlpha * 0.55;
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#1f9d63';
      ctx.beginPath();
      ctx.moveTo(pans[0].x, badgeY);
      ctx.lineTo(pans[1].x, badgeY);
      ctx.stroke();
      ctx.restore();
      pans.forEach(function (pan) {
        A.chip(ctx, {
          x: pan.x, y: pan.y + radii.ry * 0.78 + Math.max(0, ak - 0.72) * 16,
          w: Math.min(panW * 0.62, 76), h: Math.max(24, sc.w * 0.085),
          label: sc.applied.label, size: Math.max(13, sc.w * 0.052),
          tone: A.toneOf('×'), alpha: aAlpha * 0.97, glow: 0.9,
          scale: RM ? 1 : 1 + 0.20 * Math.sin(Math.min(1, ak / 0.22) * Math.PI)
        });
      });
      drawEqBadge(sc.x, badgeY, Math.max(10, sc.w * 0.038), aAlpha,
        RM ? 1 : 1 + 0.3 * Math.sin(Math.min(1, ak / 0.25) * Math.PI));
    }

    /* 칩을 끄는 동안 양쪽 접시에 같은 칩이 미리 얹힌 모습으로 보인다.
       테두리 타원 = 실제 판정 타원(panRadii)이라 켜진 대로 들어간다.
       가까워질수록 고스트가 진해지고 타원이 부풀며, 올라타는 순간
       snapT 팝과 함께 양쪽 고스트가 등호 배지로 연결된다 */
    if (R.drag && R.d.k === 'scale') {
      var over = R.drag.overPan !== null && R.drag.overPan !== undefined;
      var near = R.drag.near || 0;
      var snapT = R.drag.snapT || 0;
      if (over && pans.length === 2) {
        ctx.save();
        ctx.setLineDash([6, 6]);
        if (!RM && ctx.lineDashOffset !== undefined) ctx.lineDashOffset = -S.t * 30;
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = 'rgba(31,157,99,0.65)';
        ctx.beginPath();
        ctx.moveTo(pans[0].x, pans[0].y - sc.w * 0.055);
        ctx.lineTo(pans[1].x, pans[1].y - sc.w * 0.055);
        ctx.stroke();
        ctx.restore();
      }
      pans.forEach(function (pan) {
        var hot = over && pan.side === R.drag.overPan;
        var grow = 1 + near * 0.035 + snapT * 0.05;
        ctx.save();
        if (over) {
          ctx.beginPath();
          ctx.ellipse(pan.x, pan.y, radii.rx * grow, radii.ry * grow, 0, 0, Math.PI * 2);
          ctx.fillStyle = hot ? 'rgba(31,157,99,0.20)' : 'rgba(31,157,99,0.12)';
          ctx.fill();
        }
        if (!hot) ctx.setLineDash([6, 5]);
        if (!RM && ctx.lineDashOffset !== undefined) ctx.lineDashOffset = -S.t * 26;
        ctx.lineWidth = hot ? 4 : (over ? 3 : 2 + near * 1.5);
        ctx.strokeStyle = over ? '#1f9d63' : 'rgba(31,157,99,' + (0.35 + near * 0.45).toFixed(3) + ')';
        ctx.beginPath();
        ctx.ellipse(pan.x, pan.y, radii.rx * grow, radii.ry * grow, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        /* 양쪽 고스트는 같은 박자로 bob — 동시성이 몸으로 읽힌다 */
        var bob = (over && !RM) ? Math.sin(S.t * 9) * 2.2 : 0;
        A.chip(ctx, {
          x: pan.x, y: pan.y - sc.w * 0.055 + bob - near * 3,
          w: Math.min(panW * 0.78, R.drag.t.w), h: R.drag.t.h * 0.80,
          label: R.drag.t.label, size: R.drag.t.size * 0.9,
          tone: A.toneOf('×'),
          alpha: over ? 0.97 : 0.38 + near * 0.42,
          glow: over ? 1.35 : 0.5 + near * 0.6,
          scale: (over ? 1.05 : 0.92 + near * 0.08) * (1 + snapT * 0.13)
        });
      });
      if (over && pans.length === 2) {
        drawEqBadge(sc.x, (pans[0].y + pans[1].y) / 2 - sc.w * 0.055,
          Math.max(11, sc.w * 0.042), 0.95, 1 + snapT * 0.35);
      }
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (over) {
        ctx.font = A.fontStr(Math.max(15, sc.w * 0.070), 900);
        ctx.fillStyle = '#1f7a3d';
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 4;
        ctx.strokeText('✓ 양쪽에 똑같이!', sc.x, sc.y - sc.w * 0.135);
        ctx.fillText('✓ 양쪽에 똑같이!', sc.x, sc.y - sc.w * 0.135);
      } else {
        ctx.font = A.fontStr(Math.max(12.5, sc.w * 0.055), 800);
        ctx.fillStyle = 'rgba(31,122,61,' + (0.55 + near * 0.4).toFixed(3) + ')';
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 3;
        ctx.strokeText('접시에 얹으면 양쪽에 똑같이', sc.x, sc.y - sc.w * 0.135);
        ctx.fillText('접시에 얹으면 양쪽에 똑같이', sc.x, sc.y - sc.w * 0.135);
      }
      ctx.restore();
    }

    /* x 공개 배너 — 답(x = n)이 저울 위에서 도장처럼 찍힌다.
       서빙까지의 대기(1020ms) 동안 균형 회복과 함께 읽힌다 */
    if ((sc.reveal || done) && !R.drag) {
      var rt = sc.reveal ? sc.reveal.t : 1;
      var rk = RM ? 1 : clamp(rt / 0.45, 0, 1);
      var back = 1 + 2.4 * Math.pow(rk - 1, 3) + 1.4 * Math.pow(rk - 1, 2);
      var bfs = clamp(sc.w * 0.115, 19, 32);
      ctx.save();
      ctx.font = A.fontStr(bfs, 900);
      var bw2 = ctx.measureText(R.d.out).width + bfs * 1.5;
      var bh2 = bfs * 1.95;
      var bx2 = clamp(sc.x - bw2 / 2, 7, Math.max(7, G.W - bw2 - 7));
      var by2 = sc.y - sc.w * 0.205 - bh2 / 2;
      ctx.translate(bx2 + bw2 / 2, by2 + bh2 / 2);
      ctx.scale(Math.max(0.2, back), Math.max(0.2, back));
      ctx.translate(-(bx2 + bw2 / 2), -(by2 + bh2 / 2));
      ctx.globalAlpha = clamp(rk * 1.6, 0, 1);
      A.softShadow(ctx, bx2 + bw2 / 2, by2 + bh2 * 0.96, bw2 * 0.48, bh2 * 0.30, 0.25);
      A.roundRect(ctx, bx2, by2, bw2, bh2, bh2 * 0.32);
      ctx.fillStyle = 'rgba(234,250,240,0.97)';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#1f9d63';
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#1f7a3d';
      ctx.font = A.fontStr(bfs * 0.44, 900);
      ctx.fillText('균형 회복 ✓ · x만 남았어요', bx2 + bw2 / 2, by2 + bh2 * 0.26);
      ctx.fillStyle = '#14532d';
      ctx.font = A.fontStr(bfs, 900);
      ctx.fillText(R.d.out, bx2 + bw2 / 2, by2 + bh2 * 0.66);
      ctx.restore();
    }

    /* 단계 진행 표시 — 완료한 연산은 이름표로 남고(양변에 뭘 했는지
       복습), 지금·남은 단계는 번호로. 남은 수는 문구로도 숫자로 */
    /* 대체 풀이 경로(paths[1])로 풀고 있으면 그 경로의 단계 이름표를 보여 준다 —
       예전엔 기본 경로(R.d.steps)의 op를 읽어, ÷2를 먼저 한 학생에게 '−3 ✓'처럼
       실제로 하지 않은 연산이 완료 이름표로 남았다 */
    var pathSteps = scaleSteps();
    var total = pathSteps.length;
    var left = scaleRemain();
    var progTxt = done ? 'x만 남았어요 ✓'
      : (left === 1 ? '마지막 1단계!' : 'x까지 ' + left + '단계');
    var fs = clamp(sc.w * 0.058, 12, 15);
    var segGap = 4;
    ctx.save();
    ctx.font = A.fontStr(fs * 0.92, 900);
    var segW = [];
    var segsW = 0;
    for (var i = 0; i < total; i++) {
      var lbl = i < R.step ? (pathSteps[i].op + ' ✓') : String(i + 1);
      var wSeg = i < R.step ? Math.max(30, ctx.measureText(lbl).width + 16) : 22;
      segW.push(wSeg);
      segsW += wSeg + (i ? segGap : 0);
    }
    ctx.font = A.fontStr(fs, 900);
    var txtW = ctx.measureText(progTxt).width;
    var pillW = Math.min(G.W - 14, segsW + 12 + txtW + 22);
    var pillH = Math.max(26, fs + 14);
    var pillX = clamp(sc.x - pillW / 2, 7, Math.max(7, G.W - pillW - 7));
    var pillY = sc.y + sc.w * 0.30 + 12;
    A.softShadow(ctx, pillX + pillW / 2, pillY + pillH * 0.92, pillW * 0.48, pillH * 0.34, 0.20);
    A.roundRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fillStyle = done ? 'rgba(232,248,238,0.95)' : 'rgba(255,251,240,0.94)';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = done ? 'rgba(31,157,99,0.55)' : 'rgba(160,116,54,0.40)';
    ctx.stroke();
    var segH = pillH - 11;
    var sx0 = pillX + 13, sy0 = pillY + (pillH - segH) / 2;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (var j = 0; j < total; j++) {
      A.roundRect(ctx, sx0, sy0, segW[j], segH, segH / 2);
      if (j < R.step) ctx.fillStyle = '#1f9d63';
      else if (j === R.step) {
        var pulse2 = RM ? 0.9 : 0.65 + 0.35 * Math.sin(S.t * 6);
        ctx.fillStyle = 'rgba(240,169,31,' + pulse2.toFixed(3) + ')';
      } else ctx.fillStyle = 'rgba(125,141,166,0.35)';
      ctx.fill();
      ctx.font = A.fontStr(fs * 0.92, 900);
      ctx.fillStyle = j < R.step ? '#ffffff' : (j === R.step ? '#5a3d00' : '#5d6b82');
      ctx.fillText(j < R.step ? (pathSteps[j].op + ' ✓') : String(j + 1),
        sx0 + segW[j] / 2, sy0 + segH / 2 + 0.5);
      sx0 += segW[j] + segGap;
    }
    ctx.font = A.fontStr(fs, 900);
    ctx.textAlign = 'left';
    ctx.fillStyle = done ? '#1f7a3d' : '#5a4517';
    ctx.fillText(progTxt, sx0 + 7, pillY + pillH / 2 + 0.5);
    ctx.restore();
  }

  function drawBullets() {
    var sc = R.scale;
    R.bullets.forEach(function (b) {
      if (b.pan) {
        /* 3박자 — ①분리: 한 칩이 양쪽으로 갈라진다 ②비행: 잔상을 끌며
           양쪽 접시 위로 ③호버→착지: 잠깐 멈췄다 중력처럼 내려앉는다.
           양쪽이 같은 타임라인이라 착지는 정확히 동시다 */
        var dur = b.dur || 0.34;
        var pk = Math.min(1, b.t / dur);
        var psx = b.chip.sx !== undefined ? b.chip.sx : b.chip.x;
        var psy = b.chip.sy !== undefined ? b.chip.sy : b.chip.y;
        var radii2 = panRadii();
        var pans2 = panCenters() || [];
        var ghostW = Math.min(sc.w * 0.30 * 0.78, b.chip.w);
        var ghostH = b.chip.h * 0.80;
        if (RM) {
          pans2.forEach(function (pan) {
            A.chip(ctx, {
              x: pan.x, y: pan.y - sc.w * 0.055, w: ghostW, h: ghostH,
              label: b.chip.label, size: b.chip.size * 0.9, tone: A.toneOf('×'),
              alpha: pk, glow: 1.1
            });
          });
          return;
        }
        var splitK = clamp(pk / 0.22, 0, 1);
        var flyK = clamp((pk - 0.22) / 0.56, 0, 1);
        var landK = clamp((pk - 0.78) / 0.22, 0, 1);
        var fe = flyK < 0.5 ? 2 * flyK * flyK : 1 - Math.pow(-2 * flyK + 2, 2) / 2;
        var se = 1 - Math.pow(1 - splitK, 2);
        /* 분리 지점의 등호 — 갈라져도 = 는 그대로 */
        if (splitK > 0 && flyK < 0.6) {
          drawEqBadge(psx, psy - b.chip.h * 0.85, Math.max(10, sc.w * 0.036),
            Math.sin(Math.min(1, splitK) * Math.PI) * (1 - flyK / 0.6), 1);
        }
        var pos = pans2.map(function (pan) {
          var startX = psx + pan.side * se * b.chip.w * 0.38;
          var startY = psy - Math.sin(splitK * Math.PI) * 9;
          var hoverX = pan.x, hoverY = pan.y - sc.w * 0.108;
          var landY = pan.y - sc.w * 0.055;
          var x = startX + (hoverX - startX) * fe;
          var dist = Math.hypot(hoverX - startX, hoverY - startY);
          var arc = Math.sin(fe * Math.PI) * clamp(dist * 0.16, 24, 58);
          var y = startY + (hoverY - startY) * fe - arc;
          if (landK > 0) { x = hoverX; y = hoverY + (landY - hoverY) * landK * landK; }
          return { pan: pan, x: x, y: y, startX: startX, startY: startY,
                   hoverX: hoverX, hoverY: hoverY, arc: arc };
        });
        /* 양쪽 칩을 잇는 점선 — 비행 내내 '한 쌍'으로 읽힌다 */
        if (pos.length === 2 && flyK > 0) {
          ctx.save();
          ctx.globalAlpha = 0.30 + landK * 0.40;
          ctx.setLineDash([6, 6]);
          if (ctx.lineDashOffset !== undefined) ctx.lineDashOffset = -S.t * 34;
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = '#1f9d63';
          ctx.beginPath();
          ctx.moveTo(pos[0].x, pos[0].y);
          ctx.lineTo(pos[1].x, pos[1].y);
          ctx.stroke();
          ctx.restore();
          if (landK > 0) {
            drawEqBadge(sc.x, (pos[0].y + pos[1].y) / 2, Math.max(11, sc.w * 0.042),
              landK, 1 + 0.35 * Math.sin(landK * Math.PI));
          }
        }
        pos.forEach(function (pp) {
          var pan = pp.pan;
          /* 착지 지점이 수축하며 기다린다 — 양쪽이 같은 박자로 닫힌다 */
          ctx.save();
          ctx.globalAlpha = 0.25 + pk * 0.65;
          if (landK > 0) {
            ctx.beginPath();
            ctx.ellipse(pan.x, pan.y, radii2.rx, radii2.ry, 0, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(31,157,99,' + (landK * 0.18).toFixed(3) + ')';
            ctx.fill();
          }
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = '#1f9d63';
          ctx.beginPath();
          var shrink = 1.30 - 0.30 * Math.max(flyK, landK);
          ctx.ellipse(pan.x, pan.y, radii2.rx * shrink, radii2.ry * shrink, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          /* 잔상 — 갈라져 날아가는 궤적이 읽힌다 */
          if (flyK > 0.05 && flyK < 1) {
            for (var ti = 1; ti <= 3; ti++) {
              var q = fe - ti * 0.10;
              if (q <= 0) continue;
              A.chip(ctx, {
                x: pp.startX + (pp.hoverX - pp.startX) * q,
                y: pp.startY + (pp.hoverY - pp.startY) * q - Math.sin(q * Math.PI) * pp.arc,
                w: b.chip.w + (ghostW - b.chip.w) * q,
                h: b.chip.h + (ghostH - b.chip.h) * q,
                label: b.chip.label, size: b.chip.size * 0.9, tone: A.toneOf('×'),
                alpha: 0.20 / ti, glow: 0.5
              });
            }
          }
          var cw = b.chip.w + (ghostW - b.chip.w) * Math.max(se * 0.4, fe);
          var chh = b.chip.h + (ghostH - b.chip.h) * Math.max(se * 0.4, fe);
          var leanB = pan.side * 0.10 * Math.sin(fe * Math.PI) * (1 - landK);
          ctx.save();
          ctx.translate(pp.x, pp.y);
          ctx.rotate(leanB);
          ctx.translate(-pp.x, -pp.y);
          A.chip(ctx, {
            x: pp.x, y: pp.y, w: cw, h: chh,
            label: b.chip.label, size: b.chip.size * 0.95, tone: A.toneOf('×'),
            alpha: 1, glow: 1.25,
            scale: (1 - 0.06 * Math.sin(splitK * Math.PI) * (1 - flyK))
              * (1 + 0.07 * Math.sin(landK * Math.PI))
          });
          ctx.restore();
        });
        return;
      }
      var k = Math.min(1, b.t / 0.24);
      var sx = b.chip.sx !== undefined ? b.chip.sx : b.chip.x;
      var sy = b.chip.sy !== undefined ? b.chip.sy : b.chip.y;
      var tx = sc.x, ty = sc.y + sc.w * 0.05;
      var x = sx + (tx - sx) * k, y = sy + (ty - sy) * k - Math.sin(k * Math.PI) * 40;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var g = A.cachedGrad(ctx, 'bulletGlow', function () {
        var g2 = ctx.createRadialGradient(0, 0, 0, 0, 0, 22);
        g2.addColorStop(0, 'rgba(255,240,180,0.95)');
        g2.addColorStop(0.5, 'rgba(255,197,61,0.55)');
        g2.addColorStop(1, 'rgba(255,197,61,0)');
        return g2;
      });
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,220,140,0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(sx + (tx - sx) * Math.max(0, k - 0.16), sy + (ty - sy) * Math.max(0, k - 0.16) - Math.sin(Math.max(0, k - 0.16) * Math.PI) * 40);
      ctx.stroke();
      ctx.restore();
    });
  }

  function drawFx() {
    if (!S) return;
    S.rings.forEach(function (rg) {
      var k = rg.life / rg.max;
      ctx.save();
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = 3 * (1 - k) + 1;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r0 + (rg.r1 - rg.r0) * k, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });
    S.texts.forEach(function (t) {
      var k = t.life / t.max;
      ctx.save();
      ctx.globalAlpha = 1 - k;
      ctx.font = A.fontStr(t.size * (1 + k * 0.12), 900);
      ctx.textAlign = 'center';
      ctx.fillStyle = t.color;
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 3;
      /* 플로팅 텍스트 가장자리 잘림 방지 — 칩이 왼쪽 출구 근처에서 오답이면
         중심 x가 0 부근이라 '−40점' 왼쪽이 화면 밖으로 나갔다. 실제 글자 폭
         (커지는 배율·획 포함)을 재서 화면 안으로 밀어 넣는다(drawMergePill과
         같은 방식). 여백 5는 화면 흔들림(±3.5)까지 흡수한다. 위쪽도 같이 막는다. */
      var half = ctx.measureText(t.txt).width / 2 + 5;
      var dx = half * 2 >= view.w ? view.w / 2 : clamp(t.x, half, view.w - half);
      var top = t.size * 1.12 + 4;
      var dy = clamp(t.y, top, Math.max(top, view.h - 4));
      ctx.strokeText(t.txt, dx, dy);
      ctx.fillText(t.txt, dx, dy);
      ctx.restore();
    });
    for (var i = 0; i < S.parts.length; i++) {
      var p = S.parts[i];
      if (p.delay > 0) continue;
      var k2 = p.life / p.max;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - k2 * k2);
      ctx.translate(p.x, p.y);
      ctx.fillStyle = p.color;
      var r = p.r * (0.5 + (1 - k2) * 0.7);
      if (p.shape === 'heart') { /* 셰프 기쁨 하트 */
        ctx.rotate(Math.sin(p.spin) * 0.35);
        ctx.beginPath();
        ctx.moveTo(0, r * 0.95);
        ctx.bezierCurveTo(-r * 1.45, -r * 0.05, -r * 0.72, -r * 1.15, 0, -r * 0.38);
        ctx.bezierCurveTo(r * 0.72, -r * 1.15, r * 1.45, -r * 0.05, 0, r * 0.95);
        ctx.fill();
      } else if (p.shape === 'drop') { /* 당황 땀방울 · 분노 증기 */
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.35);
        ctx.quadraticCurveTo(r * 0.95, r * 0.15, 0, r * 0.95);
        ctx.quadraticCurveTo(-r * 0.95, r * 0.15, 0, -r * 1.35);
        ctx.fill();
      } else if (p.shape === 'flame') { /* 피버 불꽃 */
        var fl = 1 + Math.sin(p.spin * 3) * 0.22;
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.7 * fl);
        ctx.quadraticCurveTo(r * 0.95, -r * 0.2, r * 0.55, r * 0.75);
        ctx.quadraticCurveTo(0, r * 1.15, -r * 0.55, r * 0.75);
        ctx.quadraticCurveTo(-r * 0.95, -r * 0.2, 0, -r * 1.7 * fl);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,243,196,0.9)';
        ctx.beginPath();
        ctx.arc(0, r * 0.35, r * 0.42, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'coin') { /* 서빙 코인 — 주문값 금색 ★ / 팁 분홍 ♥ */
        /* 궤적 잔상 — 지나온 자리에 옅어지는 점 */
        if (p.trail && p.trail.length > 1) {
          ctx.save();
          ctx.translate(-p.x, -p.y);
          for (var ti = 0; ti < p.trail.length; ti++) {
            var tf = ti / p.trail.length;
            ctx.globalAlpha = 0.05 + tf * 0.20;
            ctx.fillStyle = p.tipCoin ? '#ff8fa3' : '#ffc53d';
            ctx.beginPath();
            ctx.arc(p.trail[ti].x, p.trail[ti].y, r * (0.25 + tf * 0.45), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        ctx.globalAlpha = 1;
        /* 동전 뒤집힘 — 가로로 눌렸다 펴지며 날아간다 */
        var flip = 0.28 + 0.72 * Math.abs(Math.cos(p.spin));
        ctx.scale(flip, 1);
        var cg = A.cachedGrad(ctx, 'coinGrad|' + (p.tipCoin ? 't' : 'c') + '|' + r.toFixed(1), function () {
          var g2 = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.15, 0, 0, r);
          if (p.tipCoin) { g2.addColorStop(0, '#ffd6e0'); g2.addColorStop(0.55, '#ff8fa3'); g2.addColorStop(1, '#e0539a'); }
          else { g2.addColorStop(0, '#fff3c4'); g2.addColorStop(0.55, '#ffc53d'); g2.addColorStop(1, '#e09a00'); }
          return g2;
        });
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fillStyle = cg;
        ctx.fill();
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = p.tipCoin ? '#c23a6e' : '#b97a00';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
        ctx.strokeStyle = p.tipCoin ? 'rgba(255,255,255,0.75)' : 'rgba(185,122,0,0.85)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        if (flip > 0.45) {
          ctx.fillStyle = p.tipCoin ? '#fff' : '#b97a00';
          ctx.font = A.fontStr(Math.max(7, r * 0.95), 900);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(p.tipCoin ? '♥' : '★', 0, 0.5);
        }
      } else if (p.shape === 'confetti') { /* 업그레이드 색종이 */
        ctx.globalAlpha = Math.max(0, 0.7 * (1 - k2));
        ctx.rotate(p.spin);
        ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(p.spin * 1.7))); /* 뒤집힘 */
        ctx.fillRect(-r * 0.85, -r * 0.5, r * 1.7, r);
      } else if (p.shape === 'spark') { /* 보스 피격 스파크 */
        ctx.rotate(p.spin);
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.9); ctx.lineTo(r * 0.38, 0); ctx.lineTo(0, r * 1.9); ctx.lineTo(-r * 0.38, 0);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.rotate(p.spin);
        ctx.beginPath();
        ctx.moveTo(0, -r); ctx.lineTo(r * 0.7, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.7, 0);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /* =====================================================================
     HUD · 사이드 패널
     ===================================================================== */
  function setText(elm, txt) { if (elm && elm.textContent !== txt) elm.textContent = txt; }
  function setHtml(elm, html) { if (elm && elm._html !== html) { elm._html = html; elm.innerHTML = html; } }
  function syncHud() {
    if (!S) return;
    S.score = fin(S.score, 0); S.hp = fin(S.hp, S.maxHp || 3);
    if (el.hud_lv) {
      setText(el.hud_lv, levelInfo().name);
      var lvNote = levelInfo().name + ' · ' + levelInfo().tag + ' — ' + diffNoteText();
      if (el.hud_lv.title !== lvNote) el.hud_lv.title = lvNote;
      el.hud_lv.classList.toggle('easy', level === 1);
    }
    var st = STG()[S.stageIdx >= 0 ? S.stageIdx : 0];
    setText(el.hud_badge, mode === 'campaign' ? (st.badge || '') : (mode === 'timeattack' ? '⏱' : '∞'));
    setText(el.hud_name, mode === 'campaign' ? st.name
      : (mode === 'timeattack' ? (S.taRush ? '🔥 라스트 러시' : '60초 타임어택')
        : '무한 웨이브 ' + endlessWave()));
    /* 타임어택·무한은 라운드가 끝없이 늘어 점을 그리면 HUD를 넘친다 — 캠페인에서만 점을 그린다 */
    el.hud_dots.style.display = (mode === 'campaign') ? '' : 'none';
    if (mode === 'campaign' && (!el.hud_dots._built || el.hud_dots._n !== S.rounds.length)) {
      el.hud_dots.innerHTML = '';
      for (var i = 0; i < S.rounds.length; i++) {
        var d = document.createElement('i');
        d.className = 'pdot';
        el.hud_dots.appendChild(d);
      }
      el.hud_dots._built = true;
      el.hud_dots._n = S.rounds.length;
    }
    var dots = el.hud_dots.children;
    var doneCount = S.roundIdx + (R && R.done ? 1 : 0); /* 서빙·실패가 확정된 현재 주문도 완료로 센다 */
    for (var k = 0; k < dots.length; k++) {
      var dotCls = 'pdot' + (k < doneCount ? ' done' : (k === S.roundIdx ? ' on' : ''));
      if (dots[k].className !== dotCls) dots[k].className = dotCls;
    }
    /* 진행 숫자를 점 옆에 못 박는다 — 모바일에서 점·스테이지명이 숨겨져도
       '몇 번째 주문인지'가 남고, 점만으로 세지 않아도 된다 */
    if (el.hud_prog) {
      /* 영역 C(r5): 비캠페인 HUD 진행 칸은 '끝낸 주문 수'가 아니라 모드
         목표를 보여 준다 — 타임어택은 다음 메달까지, 무한은 웨이브 진행 */
      var servedN = run ? run.correct : 0, progTxt, progLab;
      if (mode === 'campaign') {
        progTxt = Math.min(doneCount + (R && R.done ? 0 : 1), S.rounds.length) + '/' + S.rounds.length;
        progLab = '주문 ' + progTxt;
      } else if (mode === 'timeattack') {
        var tn = taTierNext(servedN);
        progTxt = tn ? ('🎯 ' + servedN + '/' + tn.n) : ('🏆 ' + servedN + '개');
        progLab = '서빙 ' + servedN + '개' + (tn
          ? ', 다음 목표 ' + tn.label + ' ' + tn.n + '개까지 ' + (tn.n - servedN) + '개'
          : ', 플래티넘 목표 달성');
      } else {
        progTxt = '∞ ' + endlessWave() + ' · ' + (servedN % 5) + '/5';
        progLab = '웨이브 ' + endlessWave() + ', 다음 웨이브까지 ' +
          (5 - (servedN % 5)) + '개 서빙, 생존 ' + fmtClock(S.t) + ', 하트 ' + Math.max(0, S.hp) + '개';
      }
      setText(el.hud_prog, progTxt);
      if (el.hud_prog.getAttribute('aria-label') !== progLab) el.hud_prog.setAttribute('aria-label', progLab);
    }
    setHtml(el.hud_hearts, hearts(S.hp, S.maxHp));
    var heartsLabel = '하트 ' + Math.max(0, S.hp) + ' / ' + S.maxHp;
    if (el.hud_hearts.getAttribute('aria-label') !== heartsLabel) el.hud_hearts.setAttribute('aria-label', heartsLabel);
    /* 60초 타임어택은 하트로 끝나지 않는다 — 라벨까지 함께 감춘다 */
    var hideHearts = mode === 'timeattack';
    if (el.hud_hearts_wrap && el.hud_hearts_wrap.style.display !== (hideHearts ? 'none' : '')) {
      el.hud_hearts_wrap.style.display = hideHearts ? 'none' : '';
    }
    /* 하트 1개면 칩이 맥동해 위험이 한눈에 들어온다 */
    if (el.hud_hearts_wrap) el.hud_hearts_wrap.classList.toggle('low', !hideHearts && S.hp <= 1);
    /* 점수는 천 단위 쉼표로 — 코인(🪙)과 라벨로도 구분된다 */
    setText(el.hud_score, fmtNum(S.score));
    var scoreLabel = '점수 ' + S.score;
    if (el.hud_score.getAttribute('aria-label') !== scoreLabel) el.hud_score.setAttribute('aria-label', scoreLabel);
    if (el.hud_score._v !== undefined && S.score > el.hud_score._v) {
      el.hud_score.classList.remove('bump'); void el.hud_score.offsetWidth; el.hud_score.classList.add('bump');
    }
    el.hud_score._v = S.score;
    el.hud_fever.classList.toggle('on', S.fever > 0);
    el.hud_fever.classList.toggle('ending', S.fever > 0 && S.fever <= FEVER_WARN);
    if (S.fever <= 0 && el.hud_fever.textContent !== 'FEVER ×1.5') resetFeverBadge();
    /* 콤보 필 — 1연속부터 보인다. 다음 점화(3의 배수)까지의 거리는
       점(●●○)으로, 실제 배율은 +4% 단위 숫자로 갈라 적는다('×N'은 피버
       ×1.5와 헷갈린다). 좁은 화면에서 말줄임이 나도 aria-label에는 전체
       문장이 남는다 */
    if (el.hud_combo) {
      if (S.combo >= 1) {
        clearComboGhost();
        var prog = S.combo % 3; /* 다음 점화까지 쌓인 칸 수 */
        var pips = S.fever > 0 ? '🔥'
          : ('●'.repeat(prog) + '○'.repeat(3 - prog));
        setText(el.hud_combo, pips + ' ' + S.combo + '연속' +
          ((window.innerWidth || 999) <= 380 ? '' : ' +' + comboPct(S.combo) + '%'));
        var comboCls = 'combo-pill on tier' + comboTier(S.combo) +
          (S.fever > 0 ? ' fever' : (prog === 2 ? ' near' : ''));
        /* bump 애니메이션을 className 덮어쓰기로 죽이지 않는다 (영역 E) */
        if (el.hud_combo.className.replace(' bump', '') !== comboCls) {
          el.hud_combo.className = comboCls +
            (el.hud_combo._c === S.combo && el.hud_combo.classList.contains('bump') ? ' bump' : '');
        }
        var comboLab = S.combo + '연속 콤보, 점수 배율 +' + comboPct(S.combo) + '%' +
          (S.fever > 0 ? ', 피버 중'
            : ', 피버까지 ' + (3 - prog) + '번');
        if (el.hud_combo.getAttribute('aria-label') !== comboLab) {
          el.hud_combo.setAttribute('aria-label', comboLab);
        }
        if (el.hud_combo._c !== S.combo) {
          el.hud_combo._c = S.combo;
          el.hud_combo.classList.remove('bump'); void el.hud_combo.offsetWidth; el.hud_combo.classList.add('bump');
        }
      } else if (!el.hud_combo._ghost) {
        /* 끊김 잔상(_ghost)이 떠 있는 동안은 syncHud가 지우지 않는다 */
        if (el.hud_combo.className !== 'combo-pill') el.hud_combo.className = 'combo-pill';
        setText(el.hud_combo, '');
        el.hud_combo.setAttribute('aria-label', '콤보 없음');
        el.hud_combo._c = S.combo;
      }
    }

    /* 시간 칩 라벨로 두 시계를 구분한다: 타임어택 '전체'(60초) vs 캠페인
       '제한'(주문 마감). 앞 손님 카드의 인내심 %와 분모가 다르므로
       라벨 없는 '26초'만으로는 어느 시계인지 알 수 없었다. */
    var showTime = mode === 'timeattack' || (S.roundLimit > 0 && R && !R.done);
    if (el.hud_time_wrap) el.hud_time_wrap.style.display = showTime ? '' : 'none';
    /* 타임어택 시계는 60초에서 줄어드는 '남은' 시간이다 — '전체 29초'는
       총 시간으로 읽혀 헷갈렸다 */
    if (el.hud_time_lab) setText(el.hud_time_lab, mode === 'timeattack' ? '남은' : '제한');
    if (mode === 'timeattack') {
      setText(el.hud_time, Math.ceil(fin(S.timeLeft, 0)) + '초');
      el.hud_time.classList.add('on');
      el.hud_time.classList.toggle('hot', S.timeLeft <= 10);
      el.timerbar.classList.add('on');
      if (el.timerfill) el.timerfill.classList.toggle('low', S.timeLeft <= 10);
      var tfW2 = (Math.round(Math.max(0, (fin(S.timeLeft, 0) / 60) * 100) * 2) / 2).toFixed(1) + '%';
      if (el.timerfill._w !== tfW2) { el.timerfill._w = tfW2; el.timerfill.style.width = tfW2; }
      el.timerbar.setAttribute('aria-valuenow', String(Math.max(0, Math.ceil(S.timeLeft))));
    } else if (S.roundLimit > 0 && R && !R.done) {
      var frac = clamp((S.roundLimit - patienceElapsed()) / S.roundLimit, 0, 1);
      el.timerbar.classList.toggle('on', false);
      el.hud_time.classList.add('on');
      setText(el.hud_time, Math.ceil(S.roundLimit - patienceElapsed()) + '초');
      el.hud_time.classList.toggle('hot', frac < 0.3);
    } else {
      el.hud_time.classList.remove('on');
      el.timerbar.classList.remove('on');
    }

    syncShop();
    syncSide();
  }

  function hearts(n, m) {
    n = fin(n, 0); m = Math.max(0, Math.min(10, Math.round(fin(m, 0))));
    var s = '';
    for (var i = 0; i < m; i++) s += '<i class="h' + (i < n ? '' : ' off') + '">♥</i>';
    return s;
  }

  /* 영역 C(r5): 사이드 패널 모드 목표 카드 — HUD 한 칸에 못 담는
     페이스·개인 최고·생존 시간을 여기서 보여 준다 */
  function modeProgressHtml() {
    var servedN = run ? run.correct : 0;
    if (mode === 'timeattack') {
      var tn = taTierNext(servedN), got = taTierReached(servedN), pace = taPace();
      var sub = tn
        ? '다음 목표 <b>' + tn.label + ' ' + tn.n + '개</b>까지 ' + (tn.n - servedN) + '개' +
          (got ? ' · ' + got.label + ' 달성' : '')
        : '플래티넘 목표 달성 🏆 — 기록을 더 늘려 봐요';
      sub += '<br>남은 시간 ' + Math.ceil(Math.max(0, S.timeLeft)) + '초' +
        (S.taPenalty ? ' · 시간 차감 −' + S.taPenalty + '초' : '') +
        (pace !== null ? '<br>지금 페이스 예상 <b>' + fmtNum(pace) + '점</b>' : '') +
        (run && run.prevBest ? ' · 개인 최고 ' + fmtNum(run.prevBest) + '점' : '');
      return '<div class="pk-prog-top"><b>⏱</b><span>서빙 ' + servedN + '개 · 60초 스프린트</span></div>' +
        '<div class="pk-prog-sub">' + sub + '</div>';
    }
    var wv = endlessWave();
    return '<div class="pk-prog-top"><b>∞</b><span>웨이브 ' + wv + ' · 서빙 ' + servedN + '개</span></div>' +
      '<div class="pk-prog-sub">다음 웨이브까지 <b>' + (5 - (servedN % 5)) + '개</b> 서빙 · 생존 ' +
      fmtClock(S.t) + ' · 하트 ' + Math.max(0, S.hp) + '개' +
      (run && run.prevWave ? '<br>개인 최고 웨이브 ' + run.prevWave +
        (run.prevSurvive ? ' · 최장 생존 ' + fmtClock(run.prevSurvive) : '') : '') +
      '</div>';
  }

  function syncSide() {
    if (!S) return;
    var st = STG()[S.stageIdx >= 0 ? S.stageIdx : 0];
    if (el.side_guide_stage) {
      setText(el.side_guide_stage, S.stageIdx >= 0
        ? ((st.badge || '') + ' ' + st.name)
        : '전 단원 · ' + (mode === 'timeattack' ? '60초 타임어택' : '무한 웨이브'));
    }
    if (el.side_guide) {
      var rows = '';
      if (R) {
        /* 식은 주문 카드가 맡는다 — 여기서는 질문과 지금 상태만 */
        rows += '<div class="pk-f cur"><b>' + esc(R.d.ask || '') + '</b></div>';
        if (R.d.k === 'scale' && R.cur && R.step > 0) rows += '<div class="pk-f"><b>' + esc(R.cur.l) + ' = ' + esc(R.cur.r) + '</b><em>지금 저울</em></div>';
        if (R.d.k === 'merge') {
          var left = R.tokens.filter(function (t) { return t.state !== 'gone'; }).length;
          rows += '<div class="pk-f"><b>' + left + '개</b><em>남은 항 · 순서 자유</em></div>';
        }
      }
      setHtml(el.side_guide, rows || '<div class="pk-f">주문을 기다려요</div>');
    }
    if (el.side_progress) {
      var done = S.roundIdx + (R && R.done ? 1 : 0);
      var totalR = S.rounds.length;
      /* 타임어택·무한은 전 단원 풀(63개)을 순환하므로 스테이지 배지·/63 표시는
         실제 진행과 어긋난다 — 끝낸 주문 수만 보여 준다 */
      var progTop = mode === 'campaign'
        ? '<div class="pk-prog-top"><b>' + (st.badge || '') + '</b><span>' + done + ' / ' + totalR + ' 주문</span></div>' +
          '<div class="pk-dots">' + S.rounds.map(function (_, i) {
            return '<i class="' + (i < done ? 'done' : (i === S.roundIdx ? 'on' : '')) + '"></i>';
          }).join('') + '</div>'
        : modeProgressHtml();
      /* 점수·콤보는 HUD 칩이 맡는다 — 사이드는 진행만 */
      setHtml(el.side_progress, progTop);
    }
    if (el.side_run) {
      /* R10: 아직 마무리한 주문이 없으면 0%가 아니라 '—' — 풀기 전 '첫 시도 정답 0%'는
         0점을 받은 것처럼 읽혔다 */
      var accTxt = run && run.total ? pctOf(run.firstTry / run.total) + '<small>%</small>' : '—';
      setHtml(el.side_run,
        '<div class="pk-stat"><span>서빙</span><b>' + (run ? run.correct : 0) + '</b></div>' +
        '<div class="pk-stat"><span>첫 시도 정답</span><b>' + accTxt + '</b></div>' +
        '<div class="pk-stat"><span>현재 콤보</span><b>' + S.combo + '<small>연속</small></b></div>' +
        '<div class="pk-stat"><span>최대 콤보</span><b>' + Math.max(S.maxCombo || 0, run ? (run.maxCombo || 0) : 0) + '</b></div>');
      /* 공방 레벨·누적 코인은 공방 박스가 맡는다 — 여기서 반복하지 않는다 */
    }
    if (el.side_facil) {
      /* 리포트와 같은 기준(걸린 주문 수)으로 정렬해 화면마다 1순위가 같게 한다.
         극복한 함정은 표시를 붙여 '줄고 있다'는 신호를 준다. */
      var missTop = '';
      if (run) {
        missTop = missList(run.misses).slice(0, 2).map(function (m) {
          var done = run.recovered && run.recovered[m.code];
          return '<div class="pk-f"><b>' + (done ? '🌱 ' : '') + esc(m.label) + '</b><em>주문 '
            + m.orders + '개' + (done ? ' · 극복' : '') + '</em></div>';
        }).join('');
        if (!missTop && lostTotal() > 0) {
          missTop = '<div class="pk-f"><b>놓침·시간 초과</b><em>' + lostTotal() + '개 주문</em></div>';
        }
      }
      setHtml(el.side_facil, missTop || '<div class="pk-f">함정에 걸리면 여기에 쌓여요</div>');
    }
  }

  /* =====================================================================
     인트로 · 클리어 · 리포트
     ===================================================================== */
  /* --- 4회차 B: 인트로·클리어·리포트 공통 도우미 --- */
  /* 점수는 어느 화면에서든 천 단위 쉼표 + '점'으로 같은 모양으로 쓴다 */
  function fmtNum(n) {
    n = Math.round(Number(n) || 0);
    return String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',').replace(/^/, n < 0 ? '−' : '');
  }
  /* 스테이지별 학습 목표 (data.js 무변경 — 인트로 안내 문구는 여기서 관리) */
  var STAGE_GOALS = [
    '곱셈·나눗셈 기호를 생략해 식을 간단히 쓰고, 계수 1과 분수 표기 규칙을 익혀요.',
    '문자 자리에 수를 대입해 식의 값을 구하고, 음수·제곱의 부호를 정확히 처리해요.',
    '문자 부분이 같은 항끼리 합치고, 분배법칙으로 괄호를 풀어 일차식을 정리해요.',
    '등식의 성질로 양변에 같은 연산을 하고, 이항할 때 부호가 바뀌는 이유를 익혀요.',
    '문장을 일차방정식으로 세우고 풀어, 해를 구하는 전 과정을 하나로 연결해요.'
  ];
  var KIND_LABEL = { pick: '벨트에서 고르기', merge: '항 붙이기', scale: '저울 연산' };
  /* 주문 구성 칩 — 함정 예고는 아래 전용 카드로 분리했다 (라벨만으론 회피법을 모른다) */
  function introPlanHtml(st) {
    var kinds = {};
    st.rounds.forEach(function (r) { kinds[r.k] = (kinds[r.k] || 0) + 1; });
    return ['pick', 'merge', 'scale'].filter(function (k) { return kinds[k]; })
      .map(function (k) { return '<i>' + KIND_LABEL[k] + ' ' + kinds[k] + '개</i>'; }).join('');
  }
  /* 이 스테이지의 함정 빈도 (라운드 대표 code + 보기 code) */
  function stageTrapCounts(st) {
    var traps = {};
    st.rounds.forEach(function (r) {
      if (r.code) traps[r.code] = (traps[r.code] || 0) + 1;
      (r.opts || []).forEach(function (o) { if (o.c) traps[o.c] = (traps[o.c] || 0) + 1; });
    });
    return traps;
  }
  function stageTraps(st) {
    var traps = stageTrapCounts(st);
    return Object.keys(traps)
      .sort(function (a, b) { return traps[b] - traps[a] || codeInfo(a).label.localeCompare(codeInfo(b).label, 'ko'); });
  }
  /* 함정 예고 카드 — 내 약점이 먼저다.
     예전엔 문제 데이터에서 자주 나오는 함정 2개만 보여 줘서, 정작 내가
     반복해서 걸리는 함정이 3순위면 예고에 아예 없었다. 이제 이 스테이지에
     등장하는 함정 중 내 누적 기록이 가장 많은 것을 첫째로 올리고,
     둘째는 자주 나오는 함정으로 채운다. 목표도 '합계 0회'가 아니라
     내 약점 하나를 지목해 이번 스테이지에서 잴 수 있게 한다. */
  function introTrapHtml(st) {
    var counts = stageTrapCounts(st);
    var codes = Object.keys(counts);
    if (!codes.length) return '';
    var mineOf = function (c) { return (save.misses && save.misses[c]) || 0; };
    var byMine = codes.slice().sort(function (a, b) {
      return mineOf(b) - mineOf(a) || counts[b] - counts[a]
        || codeInfo(a).label.localeCompare(codeInfo(b).label, 'ko');
    });
    var byFreq = stageTraps(st);
    var top = [];
    if (mineOf(byMine[0]) > 0) top.push(byMine[0]);
    byFreq.forEach(function (c) { if (top.length < 2 && top.indexOf(c) < 0) top.push(c); });
    var myTop = mineOf(byMine[0]) > 0 ? byMine[0] : null;
    var mineTotal = codes.reduce(function (a, c) { return a + mineOf(c); }, 0);
    return '<h3>⚠ 이 스테이지의 함정 예고</h3><ul>' + top.map(function (c) {
      var ci = codeInfo(c), mine = mineOf(c);
      var tag = mine > 0
        ? '<span class="it-tag mine">내 기록 ' + mine + '회</span>'
        : '<span class="it-tag">자주 나오는 함정</span>';
      return '<li>' + tag + '<b>' + esc(ci.label) + '</b>' + (ci.note ? ' — ' + esc(ci.note) : '') + '</li>';
    }).join('') + '</ul>' + (myTop
      ? '<p class="it-mine">지난 기록에서 이 스테이지 함정에 모두 ' + mineTotal + '회 걸렸어요. '
        + '이번 목표는 <b>' + esc(codeInfo(myTop).label) + '</b> 0회예요.</p>'
      : '<p class="it-mine">아직 이 스테이지 함정에 걸린 기록이 없어요. 위 두 가지만 조심하면 돼요.</p>');
  }
  /* 오개념 코드가 가장 많이 나오는 스테이지 (복습 동선용) */
  function stageOfCode(code) {
    var best = 0, bestN = -1;
    function scan(list) {
      list.forEach(function (st, i) {
        var n = 0;
        st.rounds.forEach(function (r) {
          if (r.code === code) n += 2;
          (r.opts || []).forEach(function (o) { if (o.c === code) n += 1; });
        });
        if (n > bestN) { bestN = n; best = i; }
      });
    }
    scan(STG());
    /* 지금 난이도 주문록에 없는 오개념은 다른 난이도 주문록에서 찾는다 —
       누적 기록(save.misses)은 난이도를 넘나들며 쌓이므로, 한쪽에만 나오는
       코드(예: 1단계 전용 pow-omit·op-mul·pow-count·alpha-order, 2단계 전용
       sign-lost·square-sign)를 못 찾으면 모든 코드가 ①로 동률이 돼
       타이틀·리포트의 복습 스테이지가 엉뚱해진다 */
    if (bestN <= 0) {
      if (D.stages !== STG()) scan(D.stages);
      if (D.stagesEasy && D.stagesEasy !== STG()) scan(D.stagesEasy);
    }
    return best;
  }
  /* 첫 시도 정확도 → 별 1~3개 (등급 기준과 같은 문턱, 최소 1개는 보장) */
  function starsFor(acc) { var p = pctOf(acc); return p >= 92 ? 3 : (p >= 78 ? 2 : 1); }
  /* 표시 %와 별·등급 문턱을 같은 자로 잰다 — 11/12(91.67%)를 '92%'로 적어
     놓고 별 2개를 주면 '92%인데 왜 2개지?'가 된다. 화면에 적는 %(반올림,
     공용 리포트 모듈과 같은 규칙)로 문턱을 판정해 숫자와 판정이 어긋나지
     않게 한다. */
  function pctOf(acc) {
    var v = (isFinite(acc) ? acc : 0) * 100;
    return Math.max(0, Math.min(100, Math.round(v)));
  }
  function starsHtml(acc) {
    var n = starsFor(acc), out = '';
    for (var i = 0; i < 3; i++) out += i < n ? '★' : '<span class="off">★</span>';
    return out;
  }
  /* 오개념 막대 — '걸린 주문 수' 기준 (클리어·리포트 공용).
     예전 %는 전체 실수 시도 중 비중이라 기준이 안 적혀 있었고, 막대도
     그 %라 1회짜리 함정이 최소 6%로 부풀어 보였다. 이제 막대 길이는
     가장 많은 함정과의 상대 비교이고, 숫자는 주문 수(+시도가 다르면 시도)로 적는다. */
  function missBarsHtml(list) {
    var maxOrders = list.reduce(function (a, m) { return Math.max(a, m.orders || m.count || 0); }, 0);
    return '<div class="miss-bars">' + list.map(function (m) {
      var orders = m.orders || m.count || 0;
      var w = maxOrders ? Math.round(orders / maxOrders * 100) : 0;
      var em = '주문 ' + orders + '개'
        + (m.count && m.count !== orders ? ' · 시도 ' + m.count + '회' : '')
        + (m.stageBadge ? ' · ' + m.stageBadge : '');
      return '<div class="miss-bar"><b>' + esc(m.label) + '</b><em>' + esc(em) + '</em>' +
        '<span class="mb-track"><span class="mb-fill" style="width:' + Math.max(8, w) + '%"></span></span>' +
        (m.note ? '<small>💡 ' + esc(m.note) + '</small>' : '') + '</div>';
    }).join('') + '</div>';
  }
  /* 다음 스테이지 예고 한 줄 (인트로·클리어 공용) */
  function nextPreviewHtml(idx, clearedNow) {
    if (idx >= STG().length - 1) return clearedNow
      ? '마지막 스테이지까지 클리어했어요. <b>수업 리포트</b>에서 오개념과 다음 목표를 정리해요.'
      : '마지막 스테이지예요. 클리어하면 <b>수업 리포트</b>에서 오개념과 다음 목표를 정리해요.';
    var nx = STG()[idx + 1];
    return '다음 목표 · <b>' + esc(nx.badge + ' ' + nx.short) + '</b> — ' + esc(STAGE_GOALS[idx + 1] || nx.concept);
  }
  /* 오개념 맵 → 약점순 배열. 순서는 걸린 주문 수 → 시도 횟수 → 이름순으로
     고정해 사이드·클리어·리포트·다음 목표가 같은 1순위를 가리킨다.
     count는 시도 횟수 그대로 둔다(공유 리포트 모듈 호환), orders가 판단 기준. */
  function missList(map, ordersMap) {
    /* 누적 기록(save.misses)은 주문 수 분리가 없어 시도 횟수가 곧 기준이다 —
       지난 판 run.missOrders를 끌어다 쓰면 타이틀 목표 순위가 오염된다 */
    var orders = ordersMap || ((run && map === run.misses) ? run.missOrders : map) || {};
    return Object.keys(map || {}).filter(function (c) { return map[c] > 0; }).map(function (c) {
      var ci = codeInfo(c);
      var si = topStageOfCode(c);
      return {
        code: c, label: ci.label, note: ci.note, count: map[c],
        orders: orders[c] || 0,
        stageIdx: si,
        stageBadge: si >= 0 ? STG()[si].badge + ' ' + STG()[si].short : ''
      };
    }).sort(function (a, b) {
      return b.orders - a.orders || b.count - a.count || a.label.localeCompare(b.label, 'ko');
    });
  }
  /* 스테이지별 약점 한 줄씩 — 어느 스테이지에서 무엇에 걸렸는지.
     stageStats(주문 수)와 stageMisses(함정)를 같은 스테이지 인덱스로 맞춘다. */
  function stageWeaknessHtml() {
    if (!run || !run.stageStats) return '';
    var rows = Object.keys(run.stageStats).map(function (k) { return run.stageStats[k]; })
      .filter(function (st) { return st.total > 0 && st.order >= 0 && st.order < STG().length; })
      .sort(function (a, b) { return a.order - b.order; })
      .map(function (st) {
        var per = (run.stageMisses && run.stageMisses[st.order]) || {};
        var codes = Object.keys(per).filter(function (c) { return per[c] > 0; })
          .sort(function (a, b) { return per[b] - per[a] || codeInfo(a).label.localeCompare(codeInfo(b).label, 'ko'); });
        var lostN = (run.lostStage && run.lostStage[st.order]) || 0;
        var body;
        if (codes.length) {
          body = '<b>' + esc(codeInfo(codes[0]).label) + '</b> 주문 ' + per[codes[0]] + '개'
            + (codes.length > 1 ? ' 외 ' + (codes.length - 1) + '가지' : '');
        } else if (lostN > 0) {
          body = '개념 실수 없음 · 놓침·시간 초과 ' + lostN + '개';
        } else {
          body = '함정 없이 통과 🎉';
        }
        return '<li><span class="rs-badge">' + esc(st.badge) + '</span><span class="rs-name">'
          + esc(st.name) + '</span><span class="rs-weak">' + body + '</span></li>';
      });
    if (!rows.length) return '';
    return '<h4 class="rs-sub">스테이지별 약점</h4><ul class="rs-stages">' + rows.join('') + '</ul>';
  }

  function openIntro(idx, cont, contTime) {
    var wantPrior = !!contTime; /* R9: '이어하기'로 연 판 — 앞서 깬 스테이지들의 누적 시간(elapsedLv)을 물려받는다 */
    var st = STG()[idx];
    el.intro_step.textContent = '스테이지 ' + (idx + 1) + ' / ' + STG().length;
    el.intro_dots.innerHTML = STG().map(function (s2, i) {
      return '<i class="idot' + (i < idx ? ' done' : (i === idx ? ' on' : '')) + '" title="' +
        esc(s2.badge + ' ' + s2.short) + '"></i>';
    }).join('');
    el.intro_dots.setAttribute('aria-label',
      STG().map(function (s2, i) { return (i === idx ? '지금 ' : '') + s2.badge + ' ' + s2.short; }).join(', '));
    el.intro_badge.textContent = st.badge;
    el.intro_name.textContent = st.name;
    el.intro_concept.textContent = st.concept;
    if (el.intro_goal) el.intro_goal.textContent = STAGE_GOALS[idx] || st.concept;
    el.intro_text.innerHTML = st.text;
    el.intro_tip.innerHTML = st.tip;
    if (el.intro_plan) el.intro_plan.innerHTML = introPlanHtml(st);
    if (el.intro_trap) el.intro_trap.innerHTML = introTrapHtml(st);
    if (el.intro_next) el.intro_next.innerHTML = nextPreviewHtml(idx);
    /* 이미 깬 스테이지를 다시 여는 경우와 처음 여는 경우를 구분해 알려 준다 */
    var doneBefore = progCleared() || idx < progStage();
    /* 1단계는 쉽고 느린 만큼 같은 주문 수에 시간이 조금 더 걸린다 */
    var estMin = Math.max(2, Math.round(st.rounds.length * 0.3 * (easyK() ? 1.3 : 1)));
    el.intro_rounds.textContent = '주문 ' + st.rounds.length + '개 · 약 ' + estMin + '분 · ' +
      levelInfo().name + '(' + levelInfo().tag + ') · 첫 시도 ' +
      Math.ceil(st.rounds.length * 0.78) + '개 이상 맞히면 A등급 페이스' +
      (doneBefore && !cont ? ' · 이미 클리어한 스테이지예요' : '');
    /* 처음 만나는 조작이면 '출격' 대신 플레이하며 배우는 판임을 알린다 */
    el.btn_intro_go.textContent = st.boss ? st.badge + ' 보스전 출격'
      : (st.rounds[0] && coachPending(st.rounds[0].k) ? st.badge + ' 플레이하며 배우기' : st.badge + ' 출격');
    el.btn_intro_go.onclick = function () {
      SFX.play('click');
      /* 새 판이면 run 을 새로 만들고, 다음 스테이지로 이어가면 같은 판 기록에 쌓는다 */
      if (cont && run && run.mode === 'campaign') { show('play'); startStage(idx); }
      else newRun('campaign', idx, wantPrior);
    };
    show('intro');
  }

  function stageClear() {
    var st = STG()[S.stageIdx];
    var ss = stageStat();
    run.cleared = S.stageIdx >= STG().length - 1;
    /* R9: 클리어 카드·별·목표 판정도 리포트·사이드와 같은 판(run) 전체 기준 정답률을 쓴다 —
       예전에는 이 스테이지만의 정답률이라 ②에서 한 번 틀리고 깨면 클리어 '12/13 92%'·★3개인데
       바로 이어지는 리포트·사이드는 '24/25 96%'로 서로 다른 숫자가 찍혔다 */
    var acc = run.total ? (run.firstTry / run.total) : (ss.total ? ss.firstTry / ss.total : 0);
    S.fever = 0;
    SFX.play('clear');
    /* R9: 지금까지의 누적 걸린 시간을 단계별로 남기고, 클리어 화면 체류·인트로 시간은 빼고 여기서 멈춘다 */
    run.elapsedMs = Math.min(ELAPSED_CAP, runElapsedMs());
    if (run.priorOn !== false) save.elapsedLv[lvKey()] = run.elapsedMs;
    /* best의 등급·정확도는 누적 점수와 같은 기준(판 전체)으로 저장한다 —
       예전엔 스테이지 등급을 누적 점수 옆에 붙여 타이틀·인증 카드와 어긋났다 */
    var runAcc = acc;
    writeBest('best', S.score, gradeOf(runAcc), runAcc);

    var last = S.stageIdx >= STG().length - 1;
    el.clear_badge.textContent = st.badge;
    el.clear_title.textContent = st.badge + ' ' + st.short + ' 클리어!' + (last ? ' 모든 주문 완료' : '');
    if (el.clear_stars) {
      el.clear_stars.innerHTML = starsHtml(acc);
      el.clear_stars.setAttribute('aria-label', '별 ' + starsFor(acc) + '개 (첫 시도 정답률 ' + pctOf(acc) + '%)');
    }
    if (el.clear_goal) {
      var cg = gradeOf(acc);
      el.clear_goal.innerHTML = (cg === 'S' ? '🏆 완벽에 가까워요! ' : (cg === 'A' ? '🎉 목표 달성! ' : '✓ 클리어했어요. '))
        + '학습 목표 — <b>' + esc(STAGE_GOALS[S.stageIdx] || st.concept) + '</b>'
        + (cg === 'B' || cg === 'C' ? '<span class="cg-hint">첫 시도 정답률을 78%까지 올리면 별 2개예요. 아래 함정부터 줄여 봐요.</span>' : '');
    }
    /* tip의 <b> 강조를 살린다 (인트로와 같은 원본이라 안전) */
    el.clear_conc.innerHTML = '<b>' + esc(st.concept) + '</b><br>' + st.tip;
    /* 이번 스테이지 몫과 누적 몫을 갈라 표시 — 점수·코인은 누적, 나머지는 스테이지 기준 */
    var stageScore = S.score - (S.scoreStart || 0);
    el.clear_rows.innerHTML =
      '<div><span>이번 스테이지 점수</span><b>' + (stageScore > 0 ? '+' : '') + fmtNum(stageScore) + '<em>점</em></b></div>' +
      '<div><span>누적 점수</span><b>' + fmtNum(S.score) + '<em>점</em></b></div>' +
      '<div><span>첫 시도 정답 (누적)</span><b>' + run.firstTry + '/' + run.total + '<em>' + pctOf(acc) + '%</em></b></div>' +
      '<div><span>서빙 완료</span><b>' + ss.correct + '/' + ss.total + '</b></div>' +
      /* 최대 콤보는 판 전체 기준 — S.maxCombo는 스테이지마다 0에서 다시 시작해
         ①에서 12연속을 이어도 ② 클리어에는 그 스테이지의 11연속만 찍혀,
         바로 이어지는 리포트·일시정지(run.maxCombo)와 숫자가 어긋났다 */
      '<div><span>최대 콤보</span><b>' + Math.max(S.maxCombo || 0, run ? (run.maxCombo || 0) : 0) + '<em>연속</em></b></div>' +
      '<div><span>공방 성장 (누적)</span><b>Lv.' + (S.shop ? S.shop.level : 1) + '<em>🪙' + fmtNum(S.shop ? S.shop.coins : 0) + '</em></b></div>';
    /* 이번 스테이지 돌아보기 — 걸린 주문 수·극복·놓침을 갈라 보여 준다.
       예전엔 시도 횟수 합계만 있어 한 주문에서 세 번 틀린 것과 세 주문에서
       반복한 것이 같아 보였고, 마지막 스테이지에서도 '다음 스테이지가
       쉬워져요'라고 했다. */
    if (el.clear_miss) {
      ensureTrack();
      var delta = {};
      Object.keys(run.misses).forEach(function (c) {
        var d = run.misses[c] - ((S.missStart && S.missStart[c]) || 0);
        if (d > 0) delta[c] = d;
      });
      var stageOrders = (run.stageMisses && run.stageMisses[S.stageIdx]) || {};
      var dm = missList(delta, stageOrders);
      dm.forEach(function (m) { m.stageBadge = ''; }); /* 이번 스테이지 막대에 다른 스테이지 배지는 혼란 */
      var dmOrders = (run.stageMissOrderTotal && run.stageMissOrderTotal[S.stageIdx]) || 0;
      var snap = S.trackStart || {};
      var recNow = Object.keys(run.recovered || {}).filter(function (c) {
        return !(snap.recovered && snap.recovered[c]);
      });
      var lostNow = lostTotal() - (((snap.lost || {}).timeout || 0) + ((snap.lost || {}).missed || 0));
      var clearHtml = '<h3>이번 스테이지 돌아보기</h3>';
      if (dm.length) {
        clearHtml += '<p>주문 <b>' + ss.total + '개 중 ' + dmOrders + '개</b>에서 함정에 걸렸어요. '
          + (last ? '막대가 긴 것부터 복습하면 리포트의 다음 목표가 쉬워져요.'
                  : '막대가 긴 것부터 줄이면 다음 스테이지가 쉬워져요.') + '</p>'
          + missBarsHtml(dm.slice(0, 3))
          + (dm.length > 3 ? '<p class="cm-note">그 밖에 ' + (dm.length - 3) + '가지 함정은 수업 리포트에서 볼 수 있어요.</p>' : '');
      } else if (lostNow > 0) {
        clearHtml += '<p>개념 함정에는 걸리지 않았어요. 🎉 대신 <b>놓침·시간 초과가 ' + lostNow
          + '개</b> 주문에서 있었어요 — 개념보다 마무리 속도가 과제예요.</p>';
      } else {
        clearHtml += '<p>이번 스테이지에서는 함정에 걸리지 않았어요. 🎉 '
          + (last ? '이 감각 그대로 리포트에서 다음 목표를 확인해요.' : '이 감각 그대로 다음 스테이지로 가요.') + '</p>';
      }
      if (recNow.length) {
        clearHtml += '<p class="cm-good">🌱 극복 · ' + recNow.map(function (c) {
          return '<b>' + esc(codeInfo(c).label) + '</b>';
        }).join(', ') + ' — 전에 걸렸던 함정을 첫 시도에 넘겼어요.</p>';
      }
      if (dm.length && lostNow > 0) {
        clearHtml += '<p class="cm-note">놓침·시간 초과 ' + lostNow + '개 주문은 개념 실수와 따로 셌어요.</p>';
      }
      el.clear_miss.innerHTML = clearHtml;
    }
    if (el.clear_next) el.clear_next.innerHTML = nextPreviewHtml(S.stageIdx, true);
    el.btn_clear_next.textContent = last ? '수업 리포트 보기' : STG()[S.stageIdx + 1].badge + ' ' + STG()[S.stageIdx + 1].short + josaRo(STG()[S.stageIdx + 1].short) + ' →';
    if (el.btn_clear_report) el.btn_clear_report.style.display = last ? 'none' : '';
    show('clear');
    /* R9: 클리어 화면에 머무는 동안은 플레이 시간이 아니다 — show('clear')가 화면을
       옮기며 시계를 풀어 주므로 그 뒤에 멈춰 둔다(여기서 멈추지 않으면 이 화면에서
       '수업 리포트 보기'를 누르는 순간 endRun()이 체류 시간까지 '플레이 시간'에
       더했다). 다음 스테이지 startStage()는 startAt·pauseMs를 새로 잡아 무관하다 */
    pauseClockOn();
  }

  function gradeOf(acc) {
    var p = pctOf(acc);
    if (p >= 92) return 'S';
    if (p >= 78) return 'A';
    if (p >= 60) return 'B';
    return 'C';
  }

  function writeBest(slot, score, grade, acc, extra) {
    /* 수업 최고('best')는 지금 난이도(bestLv[lvKey()])의 슬롯에 쓴다.
       타임어택·무한은 두 단계가 함께 쓰는 슬롯 그대로다. */
    var box = save, key = slot;
    if (slot === 'best') { box = save.bestLv; key = lvKey(); }
    var b = box[key];
    if (!b || typeof b !== 'object') b = box[key] = {};
    /* 0점 판을 최고 기록으로 저장하지 않는다 — 타이틀은 빈 기록으로
       보이는데 저장에는 C등급 0점이 남아 서로 어긋났다 */
    if (score > 0 && (!b.score || score > b.score)) {
      var nb = { score: score, grade: grade, accuracy: acc };
      /* 점수 기록을 갈아치워도 서빙·웨이브·생존 최고는 별개 차원이라 남긴다 */
      ['served', 'wave', 'survive'].forEach(function (k) {
        if (b[k]) nb[k] = b[k];
      });
      b = box[key] = nb;
    }
    /* 영역 C(r5): 서빙 수·웨이브·생존 초는 점수와 별개 차원의 개인 최고로
       남긴다 — 점수는 낮아도 더 오래 버틴 판의 기록이 사라지지 않게 */
    if (extra) {
      ['served', 'wave', 'survive'].forEach(function (k) {
        if (extra[k] > 0 && (!b[k] || extra[k] > b[k])) b[k] = Math.round(extra[k]);
      });
    }
    /* 오개념은 이번 판에서 아직 저장하지 않은 몫만 더한다 — 스테이지마다 누적분을 다시 더하지 않게 */
    if (run) run.savedMisses = run.savedMisses || {};
    if (S && S.stageIdx >= 0) {
      var lk = lvKey(), lastIdx = STG().length - 1;
      save.stageLv[lk] = Math.max(save.stageLv[lk] || 0, Math.min(lastIdx, S.stageIdx + 1)); /* loadSave의 클램프와 같은 범위 */
      if (S.stageIdx === lastIdx) save.clearedLv[lk] = true;
    }
    if (slot === 'best') syncSaveSummary(); /* 허브·이전 버전이 읽는 평면 요약 */
    if (run) run.carry = S.score;
    rememberShopBest();
    if (run) Object.keys(run.misses).forEach(function (c) {
      var delta = run.misses[c] - (run.savedMisses[c] || 0);
      if (delta > 0) save.misses[c] = (save.misses[c] || 0) + delta;
      run.savedMisses[c] = run.misses[c];
    });
    writeSave();
  }

  /* 아직 세이브에 저장하지 않은 오개념 몫만 더한다 — writeBest의 savedMisses 기준과 같다.
     캠페인은 스테이지를 마칠 때(stageClear→writeBest) 저장되지만, 판 도중 일시정지→나가기나
     타임어택·무한의 '처음부터 다시'로 판을 버리면 그때까지 틀린 오개념이 통째로 사라졌다
     (실플레이: 오답 뒤 나가기 → 저장된 misses 없음). 중간에 나가도 기록실의 다음 목표가
     그 판의 실수를 반영하도록 나갈 때·다시 시작할 때 불러 준다. 이중 집계 없음. */
  function flushMisses() {
    if (!run) return false;
    run.savedMisses = run.savedMisses || {};
    var changed = false;
    Object.keys(run.misses || {}).forEach(function (c) {
      if (D.codes && !Object.prototype.hasOwnProperty.call(D.codes, c)) return;
      var delta = run.misses[c] - (run.savedMisses[c] || 0);
      if (delta > 0) { save.misses[c] = (save.misses[c] || 0) + delta; changed = true; }
      run.savedMisses[c] = run.misses[c];
    });
    if (changed) writeSave();
    return changed;
  }

  function endRun() {
    if (!run || screen === 'report') return; /* 연타·hurt 경유 중복 호출로 리포트를 다시 쓰지 않는다 */
    /* 무한 사망·타임어택 만료로 끝나지 못한 라운드라도 실수가 있었으면
       분모에 넣는다 — 예전엔 서빙 2개 뒤 오답 3회로 죽어도 첫 시도
       2/2·100%·S등급으로 저장됐다(오개념 목록과 등급이 모순).
       손대지 않은 라운드는 세지 않는다. */
    if (R && !R.done && R.mistakes > 0 && !R.countedInTotal) {
      R.countedInTotal = true;
      run.total++;
      stageStat().total++;
    }
    /* 끝까지 푼 라운드가 없어도 시도가 있으면 그 수를 분모로 쓴다 (0/0 표시 방지) */
    var denom = run.total || (run.attempts ? 1 : 0);
    var acc = denom ? run.firstTry / denom : 0;
    run.elapsedMs = runElapsedMs();
    var grade = gradeOf(acc);
    document.body.classList.remove('ta-rush');
    if (mode === 'timeattack') {
      writeBest('timeattack', S.score, grade, acc, { served: run.correct });
    } else if (mode === 'endless') {
      writeBest('endless', S.score, grade, acc,
        { served: run.correct, wave: endlessWave(), survive: S.t });
    }
    /* 수업 모드는 스테이지마다 best 에 이미 기록된다 */
    S.fever = 0;
    renderReport(acc, grade);
    show('report');
    SFX.play('clear');
  }

  var reportFocus = null; /* 리포트 '다음 목표' 버튼의 목적지 */
  function renderReport(acc, grade) {
    var stages = Object.keys(run.stageStats).map(function (k) { return run.stageStats[k]; })
      .sort(function (a, b) { return a.order - b.order; });
    if (!stages.length) stages = [{ badge: '', name: '연습', firstTry: run.firstTry || 0, total: run.total || (run.attempts ? 1 : 0) }];
    ensureTrack();
    var missArr = missList(run.misses);
    var lostN = lostTotal();
    var recCodes = Object.keys(run.recovered || {});

    /* 실제로 돈 스테이지만 적는다 — ③부터 시작한 판을 '③까지'로 적으면
       ①②를 끝낸 것처럼 읽힌다 */
    var playedStages = stages.filter(function (st) { return st.total > 0 && st.order < STG().length; });
    var clearedLabel;
    if (mode !== 'campaign') {
      clearedLabel = mode === 'timeattack' ? '60초 타임어택' : '무한 웨이브';
    } else if (playedStages.length > 1) {
      var pFirst = playedStages[0], pLast = playedStages[playedStages.length - 1];
      clearedLabel = pFirst.badge + ' ' + pFirst.name + ' ~ ' + pLast.badge + ' ' + pLast.name;
    } else if (playedStages.length === 1) {
      clearedLabel = playedStages[0].badge + ' ' + playedStages[0].name;
    } else {
      clearedLabel = STG()[S.stageIdx].badge + ' ' + STG()[S.stageIdx].short;
    }

    var top = missArr[0];
    /* 5스테이지 완주 전의 캠페인 리포트는 '수업 중간 리포트' — 클리어 화면의 '수업 리포트 보기'로
       연 중간 리포트까지 '수업 마무리 리포트'라고 적어 완주한 것처럼 보였음 */
    var midReport = (mode === 'campaign' && !run.cleared);
    var teacher;
    /* merge·scale만 돈 판은 시도 수(attempts)가 0이 아니다 — '주문을 하나도 받지 않았다'는 안내가
       서빙 기록과 모순되지 않도록 끝낸 주문(total)까지 함께 본다 */
    if (!run.total && !run.attempts) {
      teacher = mode === 'timeattack'
        ? '60초 동안 주문을 하나도 받지 않았어요. 벨트의 칩을 <b>탭</b>해 오븐에 넣는 것부터 다시 연습해 보세요.'
        : '이번 판에는 주문을 마무리하지 못했어요. 벨트 칩을 <b>탭</b>해 오븐에 넣는 것부터 다시 연습해 보세요.';
    } else if (top) {
      /* 비중은 시도 횟수가 아니라 '함정에 걸린 주문' 기준으로, 표본이
         작으면 %를 붙이지 않는다 (1개 중 1개 = 100%는 과장이다) */
      var share = run.missOrderTotal >= 4
        ? ' · 함정에 걸린 주문 ' + run.missOrderTotal + '개 중 ' + top.orders + '개' : '';
      /* 여기는 글자를 미리 esc하지 않는다 — 공용 리포트 모듈(ArcadeReport.rich)이
         본문 전체를 한 번 이스케이프한 뒤 <b>·<em>·<small>만 되살린다.
         여기서 esc까지 하면 따옴표가 &quot;로 두 번 이스케이프돼 리포트에 그대로 보인다. */
      teacher = '오늘은 <b>' + top.label + '</b>(주문 ' + top.orders + '개' + share
        + (top.stageBadge ? ' · 주로 ' + top.stageBadge : '') + ')부터 다시 짚어 주세요. '
        + top.note
        + (missArr[1] ? ' 그다음은 <b>' + missArr[1].label + '</b>(주문 ' + missArr[1].orders + '개)예요.' : '')
        + (lostN > 0 ? ' 놓침·시간 초과 ' + lostN + '개는 개념이 아니라 속도 문제로 따로 봐 주세요.' : '');
    } else if (lostN > 0) {
      teacher = '개념 함정에는 걸리지 않았어요. 대신 <b>놓침·시간 초과가 ' + lostN
        + '개</b> 주문에서 있었으니, 개념 설명보다 <b>주문을 끝까지 마무리하는 속도</b>를 봐 주세요.';
    } else {
      /* 모드별 다음 한 걸음 — 타임어택 리포트에서 '타임어택에 도전해 보세요'는
         이미 그 모드 안에 있는 학생에게 빈말이었다 */
      teacher = mode === 'timeattack'
        ? '오늘은 서빙이 모두 정확했어요. 다음 목표는 <b>60초 안에 더 많이 서빙</b>하기예요 — 오답 −1초를 줄이면 같은 실력으로도 한두 접시가 더 나옵니다.'
        : (mode === 'endless'
          ? '오늘은 서빙이 모두 정확했어요. 다음 목표는 <b>더 높은 웨이브</b>예요 — 이 정확도를 유지한 채 속도만 올려 보세요.'
          : (S.stageIdx < STG().length - 1
            ? ((midReport ? '지금까지는' : '오늘은') + ' 서빙이 모두 정확했어요. <b>다음 스테이지</b>로 넘어가면 됩니다.')
            : '오늘은 서빙이 모두 정확했어요. <b>속도 도전(타임어택·무한)</b>으로 정확도를 유지해 보세요.'));
    }

    try {
    window.ArcadeReport.mount(el.report_mount, {
      title: mode === 'campaign' ? (midReport ? '수업 중간 리포트' : '수업 마무리 리포트') : (mode === 'timeattack' ? '60초 타임어택 리포트' : '무한 웨이브 리포트'),
      unitLabel: D.unitLabel,
      modeLabel: mode === 'campaign' ? '수업 모드 · ' + levelInfo().name : (mode === 'timeattack' ? '60초 타임어택' : '무한 웨이브'),
      grade: grade,
      accuracy: acc,
      clearedLabel: clearedLabel,
      firstTry: run.firstTry,
      totalRounds: run.total || (run.attempts ? 1 : 0),
      elapsedMs: run.elapsedMs,
      stages: stages.map(function (s) {
        return { badge: s.badge || '', name: s.name || '', firstTry: s.firstTry, total: s.total };
      }),
      misses: missArr,
      teacherLine: teacher
    });
    } catch (e) { reportErr(e); /* 리포트 모듈이 던져도 인증서·전환은 계속 */ }

    var best = mode === 'timeattack' ? save.timeattack : (mode === 'endless' ? save.endless : curBest());
    var modeLabel = mode === 'campaign' ? '수업 모드 · ' + levelInfo().name : (mode === 'timeattack' ? '60초 타임어택' : '무한 웨이브');
    var denom = run.total || (run.attempts ? 1 : 0);
    var elapsedSec = Math.round((run.elapsedMs || 0) / 1000);
    var elapsedLabel = Math.floor(elapsedSec / 60) + '분 ' + ('0' + (elapsedSec % 60)).slice(-2) + '초';
    if (el.report_head) {
      /* 영역 C(r5): 모드 리포트 머리는 그 모드의 언어로 — 서빙 수·목표 단계·
         시간 차감(타임어택), 웨이브·생존 시간(무한). 캠페인은 실제로 돈
         스테이지 표기(clearedLabel)를 그대로 쓴다 */
      var modeSummary = mode === 'timeattack'
        ? '60초 종료 · 서빙 ' + run.correct + '개' +
          (taTierReached(run.correct) ? ' · ' + taTierReached(run.correct).label + ' 목표 달성' : '') +
          (S.taPenalty ? ' · 시간 차감 −' + S.taPenalty + '초' : '')
        : (mode === 'endless'
          ? '하트 소진 · 웨이브 ' + endlessWave() + ' 도달 · 생존 ' + fmtClock(S.t) +
            ' · 서빙 ' + run.correct + '개'
          : esc(clearedLabel) + ' · ' + elapsedLabel);
      el.report_head.innerHTML = esc(mode === 'campaign' ? (midReport ? '수업 중간 리포트' : '수업 마무리 리포트')
        : (mode === 'timeattack' ? '60초 타임어택 리포트' : '무한 웨이브 리포트')) +
        '<small>' + esc(D.unitLabel) + ' · ' + modeSummary +
        ' · 첫 시도 ' + run.firstTry + '/' + denom + ' (' + pctOf(acc) + '%)</small>';
    }
    /* 다음 목표 — 실제 발생 스테이지로 연결하고, 잴 수 있는 단위(주문 수)로 적는다.
       예전에는 데이터 빈도로 추정한 스테이지로 보냈고(보스에서 틀려도 ①로),
       캠페인 중간 리포트에서는 다음 스테이지로 이어 갈 길도 끊겼다. */
    reportFocus = null;
    if (el.report_next_text && el.btn_report_focus) {
      var campaignMid = mode === 'campaign' && S.stageIdx < STG().length - 1;
      if (mode !== 'campaign' && denom) {
        /* 영역 C(r5): 방금 끝낸 모드의 다음 목표를 바로 재도전으로 잇는다.
           예전엔 무한 판 뒤에도 '타임어택 도전'이 떴다. 함정·놓침 정보는
           영역 B의 주문 수 기준으로 곁들인다 */
        reportFocus = { mode: mode };
        var trapBit = (top
          ? ' 곁들여 <b>' + esc(top.label) + '</b>(주문 ' + top.orders + '개) 함정도 줄여 봐요.' : '') +
          (lostN > 0 ? ' 놓침·시간 초과 ' + lostN + '개도 함께 줄여 봐요.' : '');
        if (mode === 'timeattack') {
          var tn2 = taTierNext(run.correct);
          el.report_next_text.innerHTML = (tn2
            ? '다음 목표는 <b>' + tn2.label + ' ' + tn2.n + '개 서빙</b> — 이번 판보다 ' +
              (tn2.n - run.correct) + '개만 더 서빙하면 돼요. 오답 −1초를 줄이는 게 가장 빨라요.'
            : '플래티넘 목표를 넘었어요. 🏆 다음은 개인 최고 점수를 페이스로 갈아치우는 거예요.') + trapBit;
          el.btn_report_focus.textContent = '⏱ 타임어택 다시 도전 →';
        } else {
          el.report_next_text.innerHTML = '다음 목표는 <b>웨이브 ' + (endlessWave() + 1) +
            ' 도달</b> — 5연속 서빙마다 하트 1개가 돌아와요. 한 번 틀려도 연속 서빙을 다시 이어 가면 다시 채워져요.' + trapBit;
          el.btn_report_focus.textContent = '∞ 무한 웨이브 다시 도전 →';
        }
        el.btn_report_focus.style.display = '';
      } else if (top && denom && campaignMid && top.orders < 2 && lostN === 0) {
        /* 가벼운 실수 한 번이면 복습으로 되돌리기보다 진행을 잇고, 조심할 함정만 지목한다 */
        var nIdx = S.stageIdx + 1, nSt = STG()[nIdx];
        reportFocus = { stage: nIdx, cont: true };
        el.report_next_text.innerHTML = '<b>' + esc(nSt.badge + ' ' + nSt.short) + '</b>' + josaRo(nSt.short) + ' 이어 가기. '
          + '가는 길에 <b>' + esc(top.label) + '</b> 함정만 조심해요 — ' + esc(top.note);
        el.btn_report_focus.textContent = nSt.badge + ' ' + nSt.short + ' 이어서 →';
        el.btn_report_focus.style.display = '';
      } else if (top && denom) {
        var fIdx = top.stageIdx >= 0 ? top.stageIdx : stageOfCode(top.code), fSt = STG()[fIdx];
        reportFocus = { stage: fIdx };
        /* R10: 라벨이 '…를 혼동' 같은 서술형이라 '…에 걸린'을 붙이면 '혼동에 걸린'이 된다 —
           라벨과 '이 함정'을 갈라 적는다 */
        el.report_next_text.innerHTML = '<b>' + esc(top.label) + '</b> — 이 함정에 걸린 주문을 ' + top.orders
          + '개 → <b>0개</b>로 줄이기. ' + esc(top.note) + ' 실제로 걸렸던 <b>'
          + esc(fSt.badge + ' ' + fSt.short) + '</b> 스테이지에서 집중 복습하면 돼요.'
          + (run.recovered && run.recovered[top.code]
            ? ' 이미 한 번 극복했으니, 이번엔 처음부터 0개로 유지해 봐요.' : '');
        el.btn_report_focus.textContent = fSt.badge + ' ' + fSt.short + ' 집중 복습 →';
        el.btn_report_focus.style.display = '';
      } else if (denom && lostN > 0) {
        var lIdx = -1, lBest = 0;
        Object.keys(run.lostStage || {}).forEach(function (k) {
          if (run.lostStage[k] > lBest) { lBest = run.lostStage[k]; lIdx = parseInt(k, 10); }
        });
        if (lIdx < 0) lIdx = mode === 'campaign' ? S.stageIdx : 0;
        var lSt = STG()[lIdx];
        reportFocus = { stage: lIdx };
        el.report_next_text.innerHTML = '개념은 잡혔어요. 다음 목표는 <b>놓침·시간 초과 ' + lostN
          + '개 → 0개</b> — <b>' + esc(lSt.badge + ' ' + lSt.short)
          + '</b>에서 주문을 끝까지 마무리하는 연습을 해요.';
        el.btn_report_focus.textContent = lSt.badge + ' ' + lSt.short + ' 마무리 연습 →';
        el.btn_report_focus.style.display = '';
      } else if (denom) {
        if (mode === 'campaign' && campaignMid) {
          /* 캠페인 도중에 '수업 리포트'를 연 경우 — 실수가 없었어도 다음 목표는
             타임어택이 아니라 다음 스테이지다(예전에는 60초 타임어택으로 보냈다) */
          var cIdx = S.stageIdx + 1, cSt = STG()[cIdx];
          reportFocus = { stage: cIdx, cont: true };
          el.report_next_text.innerHTML = '함정 없이 서빙했어요. 🎉 다음 목표는 <b>' + esc(cSt.badge + ' ' + cSt.short)
            + '</b>' + josaRo(cSt.short) + ' 이어 가는 거예요.';
          el.btn_report_focus.textContent = cSt.badge + ' ' + cSt.short + ' 이어서 →';
        } else if (mode === 'timeattack') {
          reportFocus = { mode: 'endless' };
          el.report_next_text.innerHTML = '함정 없이 서빙했어요. 🎉 다음 목표는 <b>무한 웨이브</b>에서 벨트가 빨라져도 같은 정확도를 유지하는 거예요.';
          el.btn_report_focus.textContent = '∞ 무한 웨이브 도전 →';
        } else {
          reportFocus = { mode: 'timeattack' };
          el.report_next_text.innerHTML = '함정 없이 서빙했어요. 🎉 다음 목표는 <b>60초 타임어택</b>에서 같은 정확도로 속도까지 잡는 거예요.';
          el.btn_report_focus.textContent = '⏱ 타임어택 도전 →';
        }
        el.btn_report_focus.style.display = '';
      } else {
        el.report_next_text.innerHTML = '아직 마무리한 주문이 없어요. <b>① 기호 생략</b>부터 한 스테이지 끝까지 서빙해 보세요.';
        reportFocus = { stage: 0 };
        el.btn_report_focus.textContent = '① 기호 생략부터 시작 →';
        el.btn_report_focus.style.display = '';
      }
    }

    /* 오개념 한눈에 — 상세 카드(아래 리포트 본문)를 읽기 전 목차 역할.
       총 횟수·종류·상위 3개와 복습 순서를 한 화면에 모은다 */
    if (el.report_summary) {
      var recHtml = recCodes.length
        ? '<p class="rs-good">🌱 극복한 함정 · ' + recCodes.map(function (c) {
            return '<b>' + esc(codeInfo(c).label) + '</b>';
          }).join(', ') + ' — 걸렸던 함정을 뒤 주문에서 첫 시도에 넘겼어요.</p>'
        : '';
      var lostHtml = lostN > 0
        ? '<p class="rs-order">놓침·시간 초과 <b>' + lostN + '개</b> 주문은 개념 실수와 따로 셌어요'
          + (run.lost.missed ? ' (놓침 ' + run.lost.missed + '개' : '')
          + (run.lost.timeout ? (run.lost.missed ? ' · ' : ' (') + '시간 초과 ' + run.lost.timeout + '개' : '')
          + (lostN ? ')' : '') + '.</p>'
        : '';
      if (!missArr.length) {
        el.report_summary.innerHTML = '<h3>오개념 한눈에</h3><p>' +
          (!denom ? '아직 마무리한 주문이 없어서 오개념 기록이 없어요. 한 판 끝까지 서빙해 보세요.'
            : lostN > 0 ? '개념 함정에는 걸리지 않았어요. 🎉 과제는 개념이 아니라 주문 마무리 속도예요.'
            : '이번 판에서는 함정에 걸리지 않았어요. 🎉 개념이 단단히 잡혔어요.') + '</p>'
          + lostHtml + stageWeaknessHtml();
      } else {
        el.report_summary.innerHTML = '<h3>오개념 한눈에</h3>' +
          /* 진행 중 주문에서 걸린 함정도 세므로 '끝낸 주문 중'으로 적지 않는다 */
          '<p>함정에 걸린 주문은 <b>' + run.missOrderTotal + '개</b>이고, '
          + '종류는 <b>' + missArr.length + '가지</b>예요. 막대는 걸린 주문 수 기준이에요.</p>' +
          missBarsHtml(missArr.slice(0, 3)) +
          (missArr.length > 1
            ? '<p class="rs-order">복습 순서 · ' + missArr.slice(0, 3).map(function (m) { return esc(m.label); }).join(' → ') +
              (missArr.length > 3 ? ' → 나머지 ' + (missArr.length - 3) + '가지는 아래 상세 카드에서' : '') + '</p>'
            : '')
          + recHtml + lostHtml + stageWeaknessHtml();
      }
    }

    /* 신기록 판정 — 판 시작 전 최고(prevBest)와 비교한다. 첫 기록도 리본으로 알린다 */
    var prevBest = (run && run.prevBest) || 0;
    var isRecord = S.score > prevBest && denom > 0;
    if (el.record_ribbon) {
      el.record_ribbon.textContent = prevBest > 0 ? '★ 신기록!' : '★ 첫 기록!';
      el.record_ribbon.classList.toggle('on', isRecord);
    }
    var bestLine;
    /* R9: 점수는 0점이어도 서빙 수·웨이브·생존은 기록으로 저장된다 — 리포트가 그걸 빼고
       '기록 없음'처럼 비어 보이던 것(무한 서빙 0 하트 소진 → {wave:1, survive:12}, 타임어택 0점 서빙 1개) */
    var dimBest = '';
    if (mode === 'timeattack') { if (best.served > 0) dimBest = '서빙 ' + best.served + '개'; }
    else if (mode === 'endless') {
      if (best.wave > 0) dimBest = '웨이브 ' + best.wave + (best.survive > 0 ? ' · 생존 ' + fmtClock(best.survive) : '');
      else if (best.survive > 0) dimBest = '생존 ' + fmtClock(best.survive);
    }
    var zeroBest = !best.score && !!dimBest;
    if (isRecord && prevBest > 0) {
      bestLine = '★ 신기록! 이전 최고 ' + fmtNum(prevBest) + '점 → ' + fmtNum(S.score) + '점 (+' + fmtNum(S.score - prevBest) + '점)';
    } else if (isRecord) {
      bestLine = '첫 기록이에요 · ' + fmtNum(S.score) + '점';
    } else if (best.score && S.score === best.score) {
      bestLine = '개인 최고와 같은 점수예요 · ' + fmtNum(best.score) + '점';
    } else if (best.score) {
      bestLine = '개인 최고 ' + fmtNum(best.score) + '점 · 이번 판 ' + fmtNum(S.score) + '점 (최고까지 ' + fmtNum(best.score - S.score) + '점)';
    } else if (zeroBest) {
      bestLine = '이 모드 최고 0점 · ' + dimBest;
    } else {
      bestLine = '';
    }

    el.report_cert.innerHTML =
      '<div class="cert">' +
        '<div class="cert-top"><span>MATH ARCADE · UNIT 3</span><span>문자와 식</span></div>' +
        '<div class="cert-grade" data-grade="' + grade + '">' + grade + '</div>' +
        '<div class="cert-score">' + fmtNum(S.score) + '<span>점</span></div>' +
        '<div class="cert-rows">' +
          '<div><span>첫 시도 정답 ' + run.firstTry + '/' + denom + '</span><b>' + pctOf(acc) + '%</b></div>' +
          (mode === 'timeattack'
            ? '<div><span>60초 서빙</span><b>' + run.correct + '<em style="font-style:normal;font-size:11.5px;color:var(--pk-soft);margin-left:2px">개</em></b></div>'
            : '<div><span>서빙 완료</span><b>' + run.correct + '/' + denom + '</b></div>') +
          '<div><span>최대 콤보</span><b>' + Math.max(S.maxCombo || 0, run.maxCombo || 0) + '<em style="font-style:normal;font-size:11.5px;color:var(--pk-soft);margin-left:2px">연속</em></b></div>' +
          (mode === 'timeattack'
            ? '<div><span>목표 단계</span><b>' + (taTierReached(run.correct)
                ? taTierReached(run.correct).label : '도전 중') + '</b></div>'
            : (mode === 'endless'
              ? '<div><span>웨이브 · 생존</span><b>' + endlessWave() + ' · ' + fmtClock(S.t) + '</b></div>'
              : '<div><span>플레이 시간</span><b>' + elapsedLabel + '</b></div>')) +
        '</div>' +
        '<div class="cert-foot">수식 레시피 · 컨베이어 공방 · ' + modeLabel + '</div>' +
        (bestLine ? '<div class="cert-best">' + esc(bestLine) + '</div>' : '') +
      '</div>';
    /* 기록 문구도 실제 최고 기록(점수·등급·정확도)을 같은 모양으로 보여 준다 */
    el.report_best.textContent = (best.score
      ? modeLabel + ' 개인 최고 ' + fmtNum(best.score) + '점' +
        (best.grade ? ' · ' + best.grade + '등급' : '') +
        (typeof best.accuracy === 'number' ? ' · 첫 시도 ' + pctOf(best.accuracy) + '%' : '') + ' — '
      : (zeroBest ? modeLabel + ' 최고 0점 · ' + dimBest + ' — ' : '')) +
      '기록은 이 기기에만 저장돼요. 점수는 나 자신의 최고 기록과만 비교해요.';
  }

  /* =====================================================================
     타이틀
     ===================================================================== */
  var titleSig = '', titlePaintBroken = false;
  function paintTitle() {
    if (!tctx || !el.cv_title || titlePaintBroken) return;
    if (!el.cv_title._w || !el.cv_title._h) sizeTitle();
    if (!el.cv_title._w || !el.cv_title._h) return;
    var w = el.cv_title._w, h = el.cv_title._h;
    /* reduced-motion에서는 타이틀 칩·반짝임 애니메이션을 멈추고 정지 화면
       한 장만 그린다 — 크기·이미지 로드 상태가 바뀔 때만 다시 그린다 */
    var sig = w + 'x' + h + '|' + (RM ? 'rm' : 'anim')
      + '|' + (A.bg.okW ? 1 : 0) + (A.bg.okT ? 1 : 0) + (A.spr.chef.ok ? 1 : 0);
    if (RM && sig === titleSig) return;
    titleSig = sig;
    A.drawTitle(tctx, w, h, RM ? 0 : (S ? S.t : performance.now() / 1000));
  }

  function paintTitleBest() {
    /* 예상 소요 시간 — 스테이지별 추정 합(openIntro의 estMin과 같은 식). 1·2단계 주문 수는 같고
       1단계는 더 천천히 풀어 분이 늘어난다(2단계 약 20분·1단계 약 25분) */
    if (el.fact_time) {
      var estSum = 0;
      STG().forEach(function (st) { estSum += Math.max(2, Math.round(st.rounds.length * 0.3 * (easyK() ? 1.3 : 1))); });
      el.fact_time.textContent = '약 ' + estSum + '분';
    }
    /* 여정 지도 — 어디까지 왔고 지금 어디인지 한눈에 */
    if (el.title_journey) {
      var jStage = progStage(), jCleared = progCleared();
      /* 여정은 지금 고른 난이도의 진행이다 — 제목에 단계를 붙여 오해를 막는다 */
      if (el.title_journey.previousElementSibling) el.title_journey.previousElementSibling.textContent =
        '공방 여정 · 5스테이지 · ' + levelInfo().name + '(' + levelInfo().tag + ')';
      el.title_journey.innerHTML = STG().map(function (st, i) {
        var cls = jCleared || i < jStage ? 'done'
          : (i === jStage ? 'now' : '');
        return '<li class="' + cls + '" title="' + esc(st.name) + '"><b>' + esc(st.badge) + '</b><span>' +
          esc(st.short) + (st.boss ? ' 👑' : '') + '</span></li>';
      }).join('');
    }
    /* 다음 목표 — 누적 오개념이 있으면 그 함정 줄이기, 없으면 진행 단계 */
    if (el.title_next) {
      var weak = missList(save.misses)[0];
      var goalHtml;
      if (weak) {
        var wSt = STG()[stageOfCode(weak.code)];
        goalHtml = '<span>다음 목표</span><div>다음 판에서 <b>' + esc(weak.label) + '</b> 0회 — 지금까지 '
          + weak.count + '회 걸렸어요. 주로 <b>' + esc(wSt.badge + ' ' + wSt.short)
          + '</b>에서 나오는 함정이라 그 스테이지 복습을 추천해요. ' + esc(weak.note) + '</div>';
      } else if (progCleared()) {
        goalHtml = '<span>다음 목표</span><div>5스테이지를 모두 클리어했어요. 🎉 <b>60초 타임어택</b>에서 S등급(첫 시도 92% 이상)에 도전해 봐요.</div>';
      } else if (progStage() > 0) {
        var nSt = STG()[progStage()];
        goalHtml = '<span>다음 목표</span><div><b>' + esc(nSt.badge + ' ' + nSt.short) + '</b> 클리어 — ' +
          esc(STAGE_GOALS[progStage()] || nSt.concept) + '</div>';
      } else {
        goalHtml = '<span>첫 목표</span><div><b>① 기호 생략</b> 클리어 — ' + esc(STAGE_GOALS[0]) + '</div>';
      }
      el.title_next.innerHTML = goalHtml;
    }
    /* 기록 카드 — 모드마다 같은 모양, 없는 기록은 빈 칸으로 보여 준다 */
    function recCard(label, slot, kind) {
      var score = (slot && slot.score) || 0;
      /* R9: 점수는 0점이어도 서빙 수·웨이브·생존이 저장된 판은 기록이다 — 무한에서 서빙 없이
         하트가 소진되면 {wave:1, survive:12}가 남는데도 '아직 기록 없음'으로 보였다 */
      var hasDim = !!slot && (kind === 'timeattack' ? (slot.served > 0)
        : (kind === 'endless' ? (slot.wave > 0 || slot.survive > 0) : false));
      if (!slot || (!score && !hasDim)) return '<div class="empty"><span>' + label + '</span><b>—</b><small>아직 기록 없음</small></div>';
      /* 영역 C(r5): 카드 아래줄은 모드마다 다른 자랑을 적는다 */
      var small = kind === 'timeattack' && slot.served
        ? '최고 서빙 ' + slot.served + '개' +
          (taTierReached(slot.served) ? ' · ' + taTierReached(slot.served).label : '')
        : (kind === 'endless' && slot.wave
          ? '최고 웨이브 ' + slot.wave + (slot.survive ? ' · 생존 ' + fmtClock(slot.survive) : '')
          : (typeof slot.accuracy === 'number' ? (kind === 'campaign' ? levelInfo().name + ' · ' : '') + '첫 시도 ' + pctOf(slot.accuracy) + '%' : '기록 있음'));
      return '<div><span>' + label + ' 최고</span><b>' + fmtNum(score) + '점' +
        (score && slot.grade ? '<em>' + esc(slot.grade) + '등급</em>' : '') + '</b><small>' + small + '</small></div>';
    }
    var shopCard = (save.shopBest && (save.shopBest.level > 1 || save.shopBest.coins > 0))
      ? '<div><span>공방 최고</span><b>Lv.' + save.shopBest.level + '</b><small>🪙 ' + fmtNum(save.shopBest.coins) + '</small></div>'
      : '<div class="empty"><span>공방 최고</span><b>—</b><small>코인으로 성장해요</small></div>';
    el.title_best.innerHTML = recCard('수업', curBest(), 'campaign') + recCard('타임어택', save.timeattack, 'timeattack') +
      recCard('무한', save.endless, 'endless') + shopCard;
    if (el.mode_ta_best) {
      var taB = save.timeattack || {};
      el.mode_ta_best.textContent = taB.score
        ? '최고 ' + fmtNum(taB.score) + '점' +
          (taB.served ? ' · 서빙 ' + taB.served + '개' : '') +
          (taB.grade ? ' · ' + taB.grade + '등급' : '')
        : (taB.served ? '최고 0점 · 서빙 ' + taB.served + '개' : '목표 서빙 6개부터 도전'); /* R9: 0점도 서빙 기록은 보인다 */
    }
    if (el.mode_endless_best) {
      var enB = save.endless || {};
      el.mode_endless_best.textContent = enB.score
        ? '최고 ' + fmtNum(enB.score) + '점' +
          (enB.wave ? ' · 웨이브 ' + enB.wave : '') +
          (enB.survive ? ' · 생존 ' + fmtClock(enB.survive) : '')
        : ((enB.wave || enB.survive)
          ? '최고 0점' + (enB.wave ? ' · 웨이브 ' + enB.wave : '') + (enB.survive ? ' · 생존 ' + fmtClock(enB.survive) : '')
          : '웨이브 2부터 벨트 가속');
    }
    /* 이어하기는 진행이 있을 때만 — 처음이면 '공방 열기'와 중복이라 숨긴다.
       진행은 지금 고른 난이도(1단계/2단계)의 것을 따로 본다 */
    var hasProgress = progCleared() || progStage() > 0;
    el.btn_continue.style.display = hasProgress ? '' : 'none';
    el.btn_continue.textContent = progCleared() ? '처음부터 복습하기'
      : (hasProgress ? STG()[progStage()].badge + ' ' + STG()[progStage()].short + '부터 이어하기' : '이어하기');
  }

  /* =====================================================================
     난이도 UI — 타이틀 칩·HUD 배지·도움말 안내
     ===================================================================== */
  var diffBtns = [];
  function refreshDiffUI() {
    var info = levelInfo();
    if (el.diff_pick) el.diff_pick.setAttribute('data-level', String(level));
    diffBtns.forEach(function (b) {
      var on = +b.getAttribute('data-level') === level;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1; /* radiogroup 로빙 탭인덱스 */
    });
    if (el.diff_note) el.diff_note.textContent = info.name + ' · ' + info.tag + ' — ' + diffNoteText();
    if (el.hud_lv) {
      el.hud_lv.textContent = info.name;
      el.hud_lv.title = info.name + ' · ' + info.tag + ' — ' + diffNoteText();
      el.hud_lv.setAttribute('aria-label', '난이도 ' + info.name + ' ' + info.tag);
      el.hud_lv.classList.toggle('easy', level === 1);
    }
  }
  /* 칩을 눌러 고른 단계만 세이브에 남긴다 — 기본 진입은 항상 1단계 */
  function setLevel(v, quiet) {
    var next = v === 2 ? 2 : 1;
    if (screen === 'play' || screen === 'intro') {
      if (!quiet) toast('난이도는 타이틀에서 바꿀 수 있어요', 2600);
      refreshDiffUI();
      return;
    }
    if (next === level) {
      if (!quiet) { try { SFX.play('click'); } catch (e) {} toast('이미 ' + levelInfo().name + '(' + levelInfo().tag + ')예요 — ' + diffNoteText(), 3200); }
      refreshDiffUI();
      return;
    }
    level = next;
    save.level = next;
    if (!quiet) save.levelPicked = true;
    if (!quiet) writeSave();
    refreshDiffUI();
    try { paintTitleBest(); } catch (e) { reportErr(e); }
    if (!quiet) {
      try { SFX.play('click'); } catch (e) {}
      toast(levelInfo().name + ' · ' + levelInfo().tag + ' — ' + diffNoteText(), 3400);
    }
  }

  /* =====================================================================
     부트
     ===================================================================== */
  function bind() {
    el.btn_start.onclick = function () { SFX.play('click'); openIntro(0); };
    /* 난이도 칩 — 잠금 없이 둘 다 바로 고른다. 칩 안에서 ←→로도 바꿀 수 있다. */
    diffBtns = Array.prototype.slice.call(document.querySelectorAll('#diff-pick .dp-chip'));
    diffBtns.forEach(function (b, bi) {
      b.addEventListener('click', function () { try { SFX.unlock(); } catch (e) {} setLevel(+b.getAttribute('data-level')); });
      b.addEventListener('keydown', function (e) {
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].indexOf(e.key) < 0) return;
        var ni;
        if (e.key === 'Home') ni = 0;
        else if (e.key === 'End') ni = diffBtns.length - 1;
        else ni = (e.key === 'ArrowRight' || e.key === 'ArrowDown')
          ? (bi + 1) % diffBtns.length : (bi + diffBtns.length - 1) % diffBtns.length;
        setLevel(+diffBtns[ni].getAttribute('data-level'));
        try { diffBtns[ni].focus(); } catch (e2) {}
        e.preventDefault();
      });
    });
    refreshDiffUI();
    el.btn_continue.onclick = function () {
      SFX.play('click');
      openIntro(progCleared() ? 0 : Math.min(progStage(), STG().length - 1), false, true);
    };
    el.btn_timeattack.onclick = function () { SFX.play('click'); newRun('timeattack', 0); };
    el.btn_endless.onclick = function () { SFX.play('click'); newRun('endless', 0); };
    el.btn_reset.onclick = function () {
      if (!window.confirm('이 기기의 기록(최고 점수·오개념)을 지울까요?')) return;
      try { SFX.play('click'); } catch (e3) {}
      try { SaveApi.reset(KEY); SaveApi.reset(LEGACY_KEY); } catch (e) {} /* 고아 저장까지 지워야 초기화 뒤 되살아나지 않는다 */
      save = freshSave();
      level = 1; /* 기록을 지우면 난이도도 기본값(1단계 쉬움)으로 돌아간다 */
      refreshDiffUI();
      coach.step = { pick: 0, merge: 0, scale: 0 }; coach.kind = null; coach.round = null;
      coach.t = 0; coach.pending = false; coach.advanced = false; coach.doneRound = false;
      if (el.coach) el.coach.hidden = true;
      paintTitleBest();
      toast('이 기기 기록을 지웠어요');
    };
    el.btn_sound.onclick = function () { toggleSound(); };
    el.btn_how.onclick = function () { openHelp(); };
    el.btn_help_close.onclick = function () { SFX.play('click'); closeHelp(); };
    el.help.onclick = function (e) { if (e.target === el.help) { SFX.play('click'); closeHelp(); } };
    el.btn_intro_back.onclick = function () { SFX.play('click'); show('title'); paintTitleBest(); };
    /* ✕ 는 바로 나가지 않고 일시정지 — 교실에서 판을 날리지 않게 */
    el.btn_home.onclick = function () { setPaused(true); };
    if (el.coach_skip) el.coach_skip.onclick = function () { SFX.play('click'); coachSkip(); };
    if (el.btn_pause_resume) el.btn_pause_resume.onclick = function () { SFX.play('click'); setPaused(false); };
    if (el.btn_pause_help) el.btn_pause_help.onclick = function () { openHelp(); };
    if (el.btn_pause_restart) el.btn_pause_restart.onclick = function () { restartStage(); };
    if (el.btn_pause_quit) el.btn_pause_quit.onclick = function () {
      SFX.play('click'); rememberShopBest(); /* 판 기록은 버려도 공방 최고는 남긴다 */
      flushMisses(); /* 중간에 나가도 그때까지 틀린 오개념은 기록실에 남긴다 */
      setPaused(false); show('title'); paintTitleBest();
    };
    if (el.btn_pause_sound) el.btn_pause_sound.onclick = function () { toggleSound(); syncPauseSound(); if (SFX.enabled()) SFX.play('click'); };
    if (el.pause) el.pause.onclick = function (e) { if (e.target === el.pause) setPaused(false); };
    if (el.wrong_ok) {
      el.wrong_ok.addEventListener('pointerdown', function (e) { e.preventDefault(); confirmWrong(); });
      el.wrong_ok.addEventListener('click', function () { confirmWrong(); });
    }
    /* 카운트다운 중 오버레이(원 포함)를 누르면 바로 재개 — 카드가 떠 있을 때는
       아무 일도 하지 않아 배경 탭으로 오답 확인을 건너뛸 수 없다 */
    if (el.wrong_pause) {
      el.wrong_pause.addEventListener('pointerdown', function () { skipWrongCount(); });
    }
    /* 모달 inert 미지원 환경의 대체 가드 — 모달이 열려 있으면 포커스가 뒤 화면으로
       새지 않게 모달 안 첫 버튼으로 돌려보낸다 */
    document.addEventListener('focusin', function (e) {
      if (!modalOpen()) return;
      var ov = el.help.classList.contains('on') ? el.help
        : (wrongHold ? el.wrong_pause
        : (el.pause && el.pause.classList.contains('on') ? el.pause : null));
      if (!ov || ov.contains(e.target)) return;
      var f = ov.querySelector('button:not([disabled])');
      if (f && f.focus && f.getClientRects().length) { try { f.focus(); } catch (e2) {} }
    }, true);
    /* 앱을 벗어나면 자동으로 멈춤 — 화면이 꺼져도 판이 흘러가며 끝나지 않게 */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && screen === 'play' && S && R && !paused) setPaused(true);
    });
    el.btn_clear_next.onclick = function () {
      // 클리어 화면에서만 동작 — '다음' 연타로 스테이지를 건너뛰지 않게
      var on = document.querySelector('.screen.on');
      if (on && on.dataset.screen !== 'clear') return;
      SFX.play('click');
      if (S.stageIdx >= STG().length - 1) { endRun(); }
      else { openIntro(S.stageIdx + 1, true); }
    };
    el.btn_clear_report.onclick = function () { SFX.play('click'); endRun(); };
    /* '아케이드 홈'은 글자 그대로 아케이드 허브(g1)로 나간다 — 예전에는 게임 타이틀로
       돌아가, 같은 이름의 리포트 버튼(../)과 가는 곳이 달랐다. 타이틀로는 인트로·리포트의
       다른 버튼으로 간다. */
    el.btn_clear_home.onclick = function () { SFX.play('click'); window.location.href = '../'; };
    el.btn_report_again.onclick = function () { SFX.play('click'); if (mode === 'campaign') openIntro(0); else newRun(mode, 0); };
    if (el.btn_report_focus) el.btn_report_focus.onclick = function () {
      SFX.play('click');
      if (reportFocus && reportFocus.mode) newRun(reportFocus.mode, 0);
      else openIntro(reportFocus && typeof reportFocus.stage === 'number' ? reportFocus.stage : 0,
        !!(reportFocus && reportFocus.cont)); /* 캠페인 이어 가기는 같은 판 기록을 유지한다 */
    };
    el.btn_report_stage.onclick = function () { SFX.play('click'); show('title'); paintTitleBest(); };
    el.btn_report_home.onclick = function () { SFX.play('click'); location.href = '../'; };

    /* 캔버스 입력 */
    el.cv.addEventListener('pointerdown', safeInput(onDown));
    el.cv.addEventListener('pointermove', safeInput(onMove));
    el.cv.addEventListener('pointerup', safeInput(onUp));
    el.cv.addEventListener('pointercancel', safeInput(onUp));
    el.cv.addEventListener('lostpointercapture', safeInput(onUp)); /* 캡처를 잃으면 드래그가 굳지 않게 취소로 처리 */
    el.cv.addEventListener('contextmenu', function (e) { e.preventDefault(); }); /* 길게 눌러도 메뉴가 드래그를 끊지 않게 */

    document.addEventListener('keydown', safeInput(function (e) {
      /* 영역 C — 키보드 흐름 보정:
         · Ctrl/⌘/Alt 조합은 브라우저 단축키에 양보한다.
         · 버튼·링크에 포커스가 있으면 Enter/Space는 그 버튼의 기본 동작에
           맡긴다(예전엔 타이틀에서 '타임어택'에 포커스하고 Enter를 눌러도
           캠페인 인트로가 열리고, 플레이 중 ✕에 포커스가 있으면 칩이 담겼다).
         · 모달(도움말·오답·일시정지)에서는 Tab이 뒤 화면으로 새지 않게 가둔다.
         · 키를 길게 눌러 반복 입력으로 칩을 연달아 담지 않게 한다. */
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var overlay = el.help.classList.contains('on') ? el.help
        : (wrongHold ? el.wrong_pause
        : (el.pause && el.pause.classList.contains('on') ? el.pause : null));
      if (e.key === 'Tab' && overlay) {
        var btns = overlay.querySelectorAll('button:not([disabled])');
        var visible = [];
        for (var bi = 0; bi < btns.length; bi++) {
          if (btns[bi].getClientRects().length) visible.push(btns[bi]); /* display:none 카드 제외 */
        }
        if (!visible.length) { e.preventDefault(); return; } /* 오답 카운트다운 중 */
        if (visible.length) {
          var first = visible[0], last = visible[visible.length - 1];
          if (e.shiftKey && (document.activeElement === first || !overlay.contains(document.activeElement))) {
            last.focus(); e.preventDefault();
          } else if (!e.shiftKey && (document.activeElement === last || !overlay.contains(document.activeElement))) {
            first.focus(); e.preventDefault();
          }
        }
        return;
      }
      if (e.key === 'Escape') {
        if (e.repeat) return; /* Esc를 누르고 있을 때 멈춤↔재개가 오가던 것 */
        if (el.help.classList.contains('on')) { closeHelp(); return; }
        if (wrongHold) return; /* 오답 카드는 확인 버튼으로만 닫는다 */
        if (screen === 'play') { if (paused) { SFX.play('click'); setPaused(false); } else setPaused(true); }
        return;
      }
      if (e.repeat) return;
      var onControl = e.target && e.target.closest
        && e.target.closest('button, a, input, select, textarea, [contenteditable]');
      if (screen === 'title' && (e.key === 'Enter' || e.key === ' ') && !onControl) {
        openIntro(0); e.preventDefault(); return;
      }
      if (screen === 'intro' && (e.key === 'Enter' || e.key === ' ') && !onControl) {
        if (el.btn_intro_go) el.btn_intro_go.click(); e.preventDefault(); return;
      }
      if (screen === 'clear' && (e.key === 'Enter' || e.key === ' ') && !onControl) {
        if (el.btn_clear_next) el.btn_clear_next.click(); e.preventDefault(); return;
      }
      if ((e.key === 'h' || e.key === 'H' || e.key === '?') && !wrongHold) {
        if (el.help.classList.contains('on')) closeHelp(); else openHelp();
        e.preventDefault(); return;
      }
      if (e.key === 'm' || e.key === 'M') {
        if (wrongHold || el.help.classList.contains('on')) return; /* 모달 뒤에서 소리가 바뀌지 않게 */
        toggleSound(); syncPauseSound(); return;
      }
      if (screen !== 'play' || paused) return;
      var n = parseInt(e.key, 10);
      if (n >= 1 && n <= 6) { keyAct(n - 1); e.preventDefault(); }
      if ((e.key === 'Enter' || e.key === ' ') && !onControl) {
        if (R && R.d.k === 'pick') keyAct(0);
        e.preventDefault();
      }
    }));

    /* resize·visualViewport는 주소창 접힘 등으로 한 번에 수십 번 온다 —
       프레임당 한 번으로 합쳐 layout(리플로+캔버스 재할당) 폭주를 막는다 */
    var layoutQueued = false, orientTimer = 0;
    function queueLayout() {
      if (layoutQueued) return;
      layoutQueued = true;
      requestAnimationFrame(function () {
        layoutQueued = false;
        try {
          if (screen === 'play') layout();
          else if (screen === 'title') sizeTitle(); /* 타이틀 그림은 loop가 매 프레임 다시 그린다 */
        } catch (e) { reportErr(e); }
      });
    }
    window.addEventListener('resize', queueLayout);
    window.addEventListener('orientationchange', function () {
      clearTimeout(orientTimer); /* 연속 회전 시 예약이 쌓이지 않게 */
      orientTimer = setTimeout(queueLayout, 160);
    });
    /* 주소창이 접히고 펴질 때(dvh 변화)도 캔버스가 화면에 맞게 다시 잡히도록 */
    if (window.visualViewport && window.visualViewport.addEventListener) {
      window.visualViewport.addEventListener('resize', queueLayout);
    }
  }

  var tickLast = -1;
  function tick() {
    if (!S || !R || !el.hud_time || paused || screen !== 'play') return;
    /* 영역 E(실버그): 코인 카운트업·업그레이드 공개는 syncShop이 매 프레임
       불린다는 전제로 짜여 있었는데, 실제로는 이벤트 때만 불려 표시 코인이
       이벤트마다 0.05초분씩만 오르고 업그레이드 축하가 여러 라운드 늦었다.
       채우는 중일 때만 프레임마다 syncShop을 부른다(syncPatience 포함). */
    var shopBusy = S.shop && (S.shop.pendingUp
      || (S.shop.shown !== null && S.shop.shown !== undefined
        && isFinite(S.shop.shown) && S.shop.shown < S.shop.coins));
    if (shopBusy) syncShop(); else syncPatience();
    if (mode === 'timeattack') {
      var taSec = Math.max(0, Math.ceil(fin(S.timeLeft, 0)));
      if (taSec !== tickLast) {
        tickLast = taSec;
        el.hud_time.textContent = taSec + '초';
        el.hud_time.classList.toggle('hot', S.timeLeft <= 10);
      }
      var tfW = (Math.round(Math.max(0, (fin(S.timeLeft, 0) / 60) * 100) * 2) / 2).toFixed(1) + '%';
      if (el.timerfill._w !== tfW) { el.timerfill._w = tfW; el.timerfill.style.width = tfW; }
      el.timerfill.classList.toggle('low', S.timeLeft <= 10);
      if (el.timerbar) el.timerbar.setAttribute('aria-valuenow', String(taSec));
      return;
    }
    if (S.roundLimit > 0 && !R.done) {
      var sec = Math.max(0, Math.ceil(S.roundLimit - patienceElapsed()));
      if (sec !== tickLast) {
        tickLast = sec;
        el.hud_time.textContent = sec + '초';
        el.hud_time.classList.toggle('hot', sec <= 6);
      }
    }
  }

  var pausedDirty = true; /* 멈춘 동안에는 마지막 한 프레임만 그리고 캔버스를 쉬게 한다 */
  function resetCtx() {
    /* 예외로 save/restore 짝이 깨져도 다음 프레임이 오염된 상태로 시작하지 않게 */
    try {
      var dpr = fin(view.dpr, 1) || 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.shadowBlur = 0;
      ctx.setLineDash([]);
      ctx.filter = 'none';
    } catch (e) {}
  }
  /* 프레임 예외 복구 단계 — 한 번 던지는 것과 같은 자리에서 계속 던지는 것은
     다르다. 연속 실패가 쌓이면 ① 연출 상태를 비우고 ② 그래도 안 되면 현재
     주문만 다시 시작하고(점수·코인 유지) ③ 반복되면 타이틀로 물러난다.
     예전엔 루프만 살아 있고 화면은 영영 얼어 있었다. */
  var frameErrStreak = 0, frameRecoveries = 0, lastRecoveryAt = 0;
  function loop(ts) {
    /* 다음 프레임을 먼저 예약한다 — update/render가 던져도 루프가 죽지 않는다 */
    requestAnimationFrame(loop);
    if (!isFinite(ts)) ts = lastTs || 0;
    var gap = lastTs ? (ts - lastTs) / 1000 : 0;
    lastTs = ts;
    var dt = (gap > 0 && isFinite(gap)) ? Math.min(0.05, gap) : 0;
    /* 실제 경과는 0.25초까지만 — 백그라운드 탭·긴 멈춤 뒤 한 프레임에 60초가
       통째로 빠지지 않게 상한을 둔다(타임어택 벽시계 전용) */
    var realDt = (gap > 0 && isFinite(gap)) ? Math.min(0.25, gap) : 0;
    try {
      if (screen === 'play') {
        if (!paused) { update(dt, realDt); tick(); render(); pausedDirty = true; }
        else if (pausedDirty) { pausedDirty = false; render(); }
        /* 일시정지·도움말·오답 카드 동안은 정지 화면이라 매 프레임 다시 그릴
           필요가 없다(흔들림 랜덤 지터도 함께 멈춘다). 크기 변경은 layout이
           pausedDirty를 세워 한 번 다시 그린다. */
      } else if (screen === 'title') {
        paintTitle();
      }
      frameErrStreak = 0;
    } catch (e) {
      resetCtx();
      reportErr(e);
      frameErrStreak++;
      if (paused) pausedDirty = true; /* 멈춘 화면 렌더 실패도 복구 단계까지 재시도 */
      if (frameErrStreak === 3) {
        try {
          if (S) {
            S.parts.length = 0; S.texts.length = 0; S.rings.length = 0;
            S.banner = null; S.upFx = null; S.shake = 0; S.flash = 0;
          }
          if (screen === 'play') layout();
          pausedDirty = true;
        } catch (e2) {}
      } else if (frameErrStreak >= 12) {
        frameErrStreak = 0;
        var nowR = Date.now();
        if (nowR - lastRecoveryAt > 10000) frameRecoveries = 0;
        lastRecoveryAt = nowR;
        frameRecoveries++;
        try {
          if (screen === 'title') { titlePaintBroken = true; }
          else if (screen === 'play' && S && R && frameRecoveries <= 3) {
            clearWrongPause();
            paused = false;
            pauseClockOff();
            if (el.pause) el.pause.classList.remove('on');
            syncModalInert();
            startRound(S.roundIdx);
            toast('화면을 복구했어요 — 이 주문부터 다시 시작해요');
          } else {
            show('title'); paintTitleBest();
          }
        } catch (e3) {
          reportErr(e3);
          try { show('title'); paintTitleBest(); } catch (e4) {}
        }
      }
    }
  }

  var loopStarted = false;
  function boot() {
    /* 부트 단계 하나가 던져도 루프는 반드시 시작한다 — 예전엔 paintTitleBest
       등에서 던지면 rAF가 영영 안 돌아 타이틀이 얼어 있었다 */
    try { loadSave(); } catch (e) { reportErr(e); }
    try { bind(); } catch (e) { reportErr(e); }
    /* 저장된 소리 설정을 아이콘에도 반영 (이어서 열었을 때 실제 상태와 아이콘이 같도록) */
    try { syncSoundBtn(); } catch (e) {}
    try { if (SFX.bgm) SFX.bgm('title'); } catch (e) {}
    try { paintTitleBest(); } catch (e) { reportErr(e); }
    try { sizeTitle(); } catch (e) { reportErr(e); }
    try { show('title'); } catch (e) { reportErr(e); }
    if (!loopStarted) { loopStarted = true; requestAnimationFrame(loop); }
    if (QA_AUTO) setTimeout(function () {
      try { newRun('campaign', QA_STAGE); } catch (e) { reportErr(e); }
    }, 150);
  }

  /* QA 훅 — 상태를 읽기만 한다 (검수용, 로컬 호스트에서만 노출) */
  if (QA_OK) {
    window.__arc = function () {
      return { screen: screen, mode: mode, level: level, stages: STG(), view: view, S: S, R: R, coach: coach, onboard: save.onboard, map: A.map, tall: A.tallMode, mergePlan: mergePlan, panAt: panAt, panCenters: panCenters, panRadii: panRadii, panNear: panNear, scaleHint: scaleHint };
    };
    window.__arcJump = function (stageIdx) { newRun('campaign', stageIdx || 0); };
    window.__arcRound = function (i) { if (S && S.rounds[i]) { S.roundIdx = i; startRound(i); } };
  }

  /* 허브의 '바로 도전' 카드: ?mode=ta / ?mode=endless 로 들어오면 그 모드로 바로 시작 */
  function startFromQuery() {
    var m = '';
    try { m = (new URLSearchParams(window.location.search).get('mode') || '').toLowerCase(); } catch (e) { m = ''; }
    if (m === 'ta' || m === 'timeattack') { newRun('timeattack', 0); }
    else if (m === 'endless') { newRun('endless', 0); }
  }
  function bootAll() {
    boot();
    try { startFromQuery(); } catch (e) { reportErr(e); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAll);
  else bootAll();
})();
