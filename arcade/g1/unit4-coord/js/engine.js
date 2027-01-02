/* ==========================================================================
   arcade/unit4-coord/js/engine.js — 「좌표 레이더 · 드론 관제」 엔진
   중1 수학 4단원 · 좌표평면과 그래프
   · 레이더 격자 위를 직접 끌어 조준하고 탭해서 발사한다 (좌표 = 위치)
   · 사분면·상황 그래프·정비례·반비례는 표적의 규칙으로 판정한다
   · 정답이면 그 점을 지나는 궤도가 그려지고, 오답이면 오개념 카드가 뜬다
   ========================================================================== */
(function () {
  'use strict';

  var D = window.ARC4, A = window.Art4, SFX = window.SFX4;
  var KEY = window.ArcadeSave.key(D.unit, D.gameId);
  /* 세이브 v2 — 1단계(쉬움)·2단계(도전)의 진행(stageLv)·완주(clearedLv)·
     스테이지 최고(bestLv)를 단계별로 나눠 저장한다. 1단계에서 깬 스테이지가
     2단계 '이어하기'로 넘어오거나 1단계 기록이 2단계 기록을 가리지 않게.
     타임어택·무한 기록과 오개념 누적은 두 단계가 함께 쓴다.
     v1(평면 stage·cleared·best)은 골라 둔 단계 자리로 옮겨 온다.
     허브(arcade/g1)가 읽는 평면 stage·cleared·best는 두 단계를 합친 요약이다. */
  var SAVE_VERSION = 2;
  var N_STAGES = 5;

  /* ------------------------------------------------------------------ DOM */
  function $(id) { return document.getElementById(id); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  var el = {};
  ['cv-title', 'btn-start', 'btn-continue', 'btn-timeattack', 'btn-endless', 'title-best', 'btn-reset',
    'diff-pick', 'diff-note', 'hud-lv', 'help-level',
    'btn-sound', 'btn-how', 'btn-intro-back', 'intro-step', 'intro-dots', 'intro-badge', 'intro-name',
    'intro-concept', 'intro-text', 'intro-tip', 'intro-rounds', 'btn-intro-go', 'cv', 'wrap', 'cabinet',
    'prompt', 'timerfill', 'hud-badge', 'hud-name', 'hud-dots', 'hud-time', 'res-kills', 'res-combo',
    'pill-combo', 'hud-energy', 'hud-score', 'feed', 'boss-tag', 'boss-hp',
    'side-guide-stage', 'side-guide', 'side-progress', 'side-run', 'side-axis', 'side-codes',
    'clear-badge', 'clear-title', 'clear-conc', 'clear-rows', 'btn-clear-next', 'btn-clear-report',
    'btn-clear-home', 'combo-pop', 'toast', 'help', 'btn-help-close', 'btn-home',
    'report-mount', 'report-cert', 'report-best', 'record-ribbon', 'btn-report-again', 'btn-report-stage',
    'btn-report-home', 'pause', 'pause-meta', 'btn-pause-resume', 'btn-pause-guide', 'btn-pause-restart',
    'btn-pause-quit', 'btn-pause-sound', 'help-scroll', 'help-stage-name', 'help-concept', 'help-stage-rows', 'help-miss',
    'btn-guide'].forEach(function (k) { el[k.replace(/-/g, '_')] = $(k); });
  el.app = document.querySelector('.app');   /* 모달(도움말·일시정지)이 열린 동안 배경을 inert로 잠그는 대상 */

  var ctx = el.cv.getContext('2d');
  var tctx = el.cv_title ? el.cv_title.getContext('2d') : null;

  /* ------------------------------------------------------------------ 상태 */
  var screen = 'title';        // title | intro | play | clear | report
  var mode = 'campaign';       // campaign | timeattack | endless
  var S = null;
  var run = null;
  var save = defaultSave();   /* 기본 난이도는 1단계(쉬움) — 사용자가 직접 고른 값만 levelPicked로 기억한다 */
  var level = 1;             /* 지금 판의 난이도 — 1단계(쉬움) / 2단계(도전) */
  var view = { w: 360, h: 640, dpr: 1, tall: true };
  var G = null;
  var lastTs = 0;
  /* 교실에서 잠깐 멈추는 상태 — 멈추는 동안 조준 타이머·타임어택 시계가 모두 멈춘다 */
  var paused = false;
  var helpOpen = false;
  /* Enter·Space 연타 가드 — 화면이 바뀐 직후의 같은 키 반복(꾹 누름 포함)이
     다음 화면을 건너뛰거나 조준점 (0,0)을 곧바로 발사하지 않게 */
  var keyLockUntil = 0;
  function keyLock(ms) { keyLockUntil = Math.max(keyLockUntil, nowMs() + (ms || 0)); }
  function nowMs() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
  /* 모션 줄이기 설정이면 타임어택 시작 유예를 0.95초로 짧게 (형제 단원과 같은 기준) */
  var REDUCED = false;
  try { REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (eRm) {}
  var TA_GRACE_MS = REDUCED ? 950 : 1550;

  /* [R9] 손상 저장값 상한 — 1e15·'9e99'·'99999999999' 같은 값이 화면·저장에 그대로 남지 않게
     정상 플레이(최고 수만 점·오답 수백·시간 6시간 미만)는 닿지 않는 선에서 자른다 */
  var SCORE_CAP = 9999999, MISS_CAP = 9999, ELAPSED_CAP = 21600000;
  /* [R9] Object.prototype에 이미 있는 이름(hasOwnProperty·toString·valueOf·constructor…)은
     오개념 코드 모양(/^[a-z][a-z0-9-]*$/)을 통과해 저장에 남는다 — 프로토타입 이름을 막는다 */
  var PROTO_KEYS = {
    'constructor': 1, 'hasownproperty': 1, 'isprototypeof': 1, 'propertyisenumerable': 1,
    'tolocalestring': 1, 'tostring': 1, 'valueof': 1,
    '__definegetter__': 1, '__definesetter__': 1, '__lookupgetter__': 1, '__lookupsetter__': 1
  };
  function own(o, k) { return !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k); }
  function badMissKey(k) {
    k = String(k).toLowerCase();
    return k === '__proto__' || k === 'prototype' || !!PROTO_KEYS[k];
  }
  /* [R9] 키 순서와 무관한 비교용 문자열 — 정제 결과가 저장된 원본과 같은지(즉시 재저장 필요 여부) 판단 */
  function stableStr(v) {
    if (v === undefined) return 'null';
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(stableStr).join(',') + ']';
    return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + stableStr(v[k]); }).join(',') + '}';
  }
  function blankBest() { return { score: 0, grade: '', accuracy: 0 }; }
  function defaultSave() {
    return {
      version: SAVE_VERSION,
      level: 1, levelPicked: false,
      stageLv: { '1': 0, '2': 0 },
      clearedLv: { '1': false, '2': false },
      bestLv: { '1': blankBest(), '2': blankBest() },
      stage: 0, cleared: false, best: blankBest(),   /* 허브 요약 */
      timeattack: { score: 0, grade: '', accuracy: 0 },
      endless: { score: 0, grade: '', accuracy: 0 },
      misses: {},
      elapsedLv: { '1': 0, '2': 0 },   /* [R9] 단계별 누적 걸린 시간(ms) — 이어하기로 돌아와도 리포트 '걸린 시간'이 이어진다 */
      updatedAt: ''
    };
  }
  function numOr(v, lo, hi, d) {
    var n = typeof v === 'number' ? v : parseFloat(v);
    return (typeof n === 'number' && isFinite(n)) ? Math.min(hi, Math.max(lo, n)) : d;
  }
  function sanitizeBest(r) {
    var b = blankBest();
    if (!r || typeof r !== 'object' || Array.isArray(r)) return b;
    b.score = Math.floor(numOr(own(r, 'score') ? r.score : 0, 0, SCORE_CAP, 0));
    b.accuracy = numOr(own(r, 'accuracy') ? r.accuracy : 0, 0, 1, 0);
    if (own(r, 'grade') && ['S', 'A', 'B', 'C'].indexOf(r.grade) >= 0) b.grade = r.grade;
    /* R9: 타임어택·무한의 0점 첫 완주 기록 표시 — 점수 0과 '아직 안 함'을 가른다 */
    if (own(r, 'played') && r.played === true) b.played = true;
    return b;
  }
  function syncSummary(o) {
    o.stage = Math.max(o.stageLv['1'] || 0, o.stageLv['2'] || 0);
    o.cleared = !!(o.clearedLv['1'] || o.clearedLv['2']);
    o.best = ((o.bestLv['2'].score || 0) > (o.bestLv['1'].score || 0)) ? o.bestLv['2'] : o.bestLv['1'];
    o.version = SAVE_VERSION;
    return o;
  }
  function sanitizeSave(src) {
    var out = defaultSave();
    if (!src || typeof src !== 'object' || Array.isArray(src)) return out;
    out.level = (own(src, 'level') && src.level === 2) ? 2 : 1;
    /* 손상된 문자열·숫자 truthy('yes'·1)를 인정하지 않는다 — === true만 */
    out.levelPicked = own(src, 'levelPicked') && src.levelPicked === true;
    var sl = own(src, 'stageLv') ? src.stageLv : null;
    if (sl && typeof sl === 'object' && !Array.isArray(sl)) {
      var cl = own(src, 'clearedLv') ? src.clearedLv : null;
      var bl = own(src, 'bestLv') ? src.bestLv : null;
      ['1', '2'].forEach(function (k) {
        out.stageLv[k] = Math.floor(numOr(own(sl, k) ? sl[k] : 0, 0, N_STAGES, 0));
        out.clearedLv[k] = !!(cl && own(cl, k) && cl[k] === true);
        out.bestLv[k] = sanitizeBest(bl && own(bl, k) ? bl[k] : null);
      });
    } else {
      /* v1 저장 — 골라 둔 단계(기본 1단계) 자리로 옮긴다 */
      var k0 = (out.levelPicked && out.level === 2) ? '2' : '1';
      out.stageLv[k0] = Math.floor(numOr(own(src, 'stage') ? src.stage : 0, 0, N_STAGES, 0));
      out.clearedLv[k0] = own(src, 'cleared') && src.cleared === true;
      out.bestLv[k0] = sanitizeBest(own(src, 'best') ? src.best : null);
    }
    out.timeattack = sanitizeBest(own(src, 'timeattack') ? src.timeattack : null);
    out.endless = sanitizeBest(own(src, 'endless') ? src.endless : null);
    if (own(src, 'misses') && src.misses && typeof src.misses === 'object' && !Array.isArray(src.misses)) {
      Object.keys(src.misses).forEach(function (k) {
        /* [R9] 이 단원 오개념 코드(D.codes의 자기 키)만 — 프로토타입 이름(hasOwnProperty·toString…)
           · 모르는 코드·__proto__가 저장에 새지 않게 */
        if (!own(src.misses, k) || badMissKey(k) || !own(D.codes, k)) return;
        var n = Math.floor(numOr(src.misses[k], 0, MISS_CAP, 0));
        if (n > 0) out.misses[k] = n;
      });
    }
    /* 마지막 저장 시각은 ISO 형식(YYYY-MM-DDTHH:MM…)만 — 손상된 숫자·태그 문자열이 그대로 남지 않게 */
    if (own(src, 'updatedAt') && typeof src.updatedAt === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(src.updatedAt)) out.updatedAt = src.updatedAt.slice(0, 40);
    /* [R9] 단계별 누적 걸린 시간 — 0..6시간 정수만 */
    var elv = own(src, 'elapsedLv') && src.elapsedLv && typeof src.elapsedLv === 'object' && !Array.isArray(src.elapsedLv) ? src.elapsedLv : null;
    ['1', '2'].forEach(function (k) {
      out.elapsedLv[k] = Math.floor(numOr(elv && own(elv, k) ? elv[k] : 0, 0, ELAPSED_CAP, 0));
    });
    return syncSummary(out);
  }

  function loadSave() {
    level = 1;   /* 기록을 지우면 기본값(1단계 쉬움)으로 돌아간다 */
    var raw = window.ArcadeSave.read(KEY, null);
    save = sanitizeSave(raw);
    level = levelFromSave(save);
    /* [R9] 정제 결과가 저장 원본과 다르면(상한 넘은 점수·거대 수·문자열·프로토타입 열쇠·
       낡은 v2 형식·허브 요약 누락·elapsedLv 없음) 바로 다시 써 둔다 — 화면만 정리되고
       저장·허브 요약에는 손상값이 남던 것. 정상 저장은 키 순서와 무관하게 같으므로
       다시 쓰지 않는다(updatedAt 유지) */
    if (raw !== null && raw !== undefined && stableStr(raw) !== stableStr(save)) writeSave();
  }
  function writeSave() {
    syncSummary(save);
    save.version = SAVE_VERSION;
    save.updatedAt = window.ArcadeSave.nowIso();
    window.ArcadeSave.write(KEY, save);
  }

  /* 난이도 — 예전 세이브(level 키 없음)는 1단계로 열린다. 사용자가 타이틀에서
     2단계를 직접 고른 기록(levelPicked)이 있을 때만 2단계로 기억한다. */
  function levelFromSave(sv) { return (sv && sv.levelPicked && sv.level === 2) ? 2 : 1; }
  function levelInfo() { return D.levelInfo(level); }
  function stageList() { return D.stagesFor(level); }
  /* 지금 고른 단계의 진행·기록 — 1단계와 2단계는 따로 쌓인다 */
  function lvKey() { return level === 2 ? '2' : '1'; }
  function progStage() { return clamp(Math.floor(numOr(save.stageLv[lvKey()], 0, N_STAGES, 0)), 0, N_STAGES); }
  function progCleared() { return !!save.clearedLv[lvKey()]; }
  function curBest() { return save.bestLv[lvKey()]; }

  /* ------------------------------------------------------------------ util */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function sgnTxt(n) { return n < 0 ? '−' + Math.abs(n) : String(n); }
  function ptTxt(x, y) { return '(' + sgnTxt(x) + ', ' + sgnTxt(y) + ')'; }
  /* y = ax의 식 표기 — 계수 1·−1은 'y = x'·'y = −x'로 (y = 1x처럼 쓰지 않는다) */
  function linTxt(a) { return (a === 1 ? '' : (a === -1 ? '−' : sgnTxt(a))) + 'x'; }
  /* 힌트에 찍히는 음수(소수 포함)도 수학 표기의 − 를 쓴다 */
  function numTxt(n) { return String(n).replace('-', '−'); }

  /* --------------------------------------------------------------- 화면 전환 */
  function show(name) {
    var prev = screen;
    screen = name;
    if (helpOpen) closeHelp(true);
    setPaused(false);
    paused = false;
    if (el.pause) el.pause.classList.remove('on');
    /* 화면을 옮길 때 남아 있던 버튼 포커스를 걷어 낸다 — 방금 누른 버튼이
       숨은 채 포커스를 쥐고 있으면 다음 Enter가 그 버튼을 다시 누른다 */
    try { var ae0 = document.activeElement; if (ae0 && ae0 !== document.body && ae0.blur) ae0.blur(); } catch (e0) {}
    if (name !== prev && (name === 'intro' || name === 'play')) keyLock(320);
    /* 판 단위 연출(피버 테두리·토스트·콤보 팝)은 화면을 옮길 때 함께 걷는다.
       남겨 두면 '이 스테이지 처음부터'로 새로 연 판이 피버 중인 것처럼 보인다. */
    document.body.classList.remove('fever');
    if (el.toast) el.toast.classList.remove('show');
    if (el.combo_pop) el.combo_pop.classList.remove('show');
    var list = document.querySelectorAll('.screen');
    for (var i = 0; i < list.length; i++) list[i].classList.toggle('on', list[i].getAttribute('data-screen') === name);
    document.body.classList.toggle('playing', name === 'play');
    if (name === 'play') layout();
    try {
      if (SFX.bgm) {
        if (name === 'title') SFX.bgm('title');
        else if (name === 'play') SFX.bgm(S && S.boss ? 'boss' : 'main');
        else if (name === 'intro') SFX.bgm('main');
        else SFX.bgm('result');
      }
    } catch (e) {}

    /* 타이틀로 돌아오는 길은 여럿이다(인트로 '← 나가기', 인트로에서 Esc, 일시정지 나가기).
       기록·이어하기 버튼은 paintTitle이 칠하므로, 화면을 바꾸는 이 한곳에서 다시 칠해
       어떤 길로 돌아와도 방금 깬 기록과 '이어하기'가 바로 보이게 한다. */
    /* 타이틀 미리보기 캔버스는 화면이 보일 때만 크기를 잴 수 있다 — 플레이 중
       회전했다가 돌아오면 이전 백킹 크기(또는 기본 300×150)로 늘어나 흐려지므로
       타이틀을 켤 때마다 지금 상자 크기로 다시 잡는다 */
    if (name === 'title') { sizeTitle(); paintTitle(); }
    syncModalInert();
    window.scrollTo(0, 0);
  }
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.toast.classList.remove('show'); }, 2400);
  }
  function comboPop(txt) {
    el.combo_pop.textContent = txt;
    el.combo_pop.classList.remove('show');
    void el.combo_pop.offsetWidth;
    el.combo_pop.classList.add('show');
  }

  /* ------------------------------------------------------------- 일시정지 */
  function pauseMeta() {
    if (!el.pause_meta) return;
    if (!S) { el.pause_meta.textContent = '점수 0'; return; }
    var st = curStage();
    var where = mode === 'campaign' ? st.badge + ' ' + st.name : (mode === 'timeattack' ? '⏱ 60초 타임어택' : '∞ 무한 관제');
    /* 보스 스테이지는 격추 수가 아니라 코어로 진행을 센다(HUD·진행도와 같은 기준) */
    var prog = (mode === 'campaign' && S.boss)
      ? '코어 ' + (S.boss.maxCores - S.boss.cores) + '/' + S.boss.maxCores + ' 파괴'
      : S.kills + '기 격추';
    el.pause_meta.textContent = where + ' · 점수 ' + S.score + ' · ' + prog;
  }
  /* 일시정지 진입·해제를 한곳으로 모은다 — 타임어택 벽시계(taEndAt)가
     멈춰 있던 시간만큼 뒤로 밀려야 일시정지 중에 시간이 흐르지 않는다 */
  function setPaused(v) {
    v = !!v;
    if (v === paused) return;
    if (v) {
      if (S) S.taPauseAt = nowMs();
    } else if (S && S.taPauseAt) {
      if (S.mode === 'timeattack' && S.taEndAt) S.taEndAt += nowMs() - S.taPauseAt;
      S.taPauseAt = 0;
      S.taLastNow = nowMs();
    }
    paused = v;
  }
  function focusSoft(node) {
    try { if (node && node.focus) node.focus({ preventScroll: true }); } catch (e) {}
  }
  /* 모달(도움말·일시정지)이 열려 있는 동안 배경 .app을 inert로 잠그고(포인터·Tab·스크린리더가
     뒤 화면으로 새지 않게), inert 미지원 환경은 focusin 가드가 창 밖으로 나간 포커스를 돌려놓는다.
     창을 닫으면 열기 전 포커스로 복귀한다. 단, 플레이 화면 버튼으로 되돌아가면 다음 Enter가
     그 버튼을 다시 누르므로 게임으로 돌아올 때는 포커스를 비워 Enter=게임 입력으로 돌린다. */
  var pauseReturnFocus = null, helpReturnFocus = null;
  function setInert(node, on) {
    if (node && 'inert' in node) { try { node.inert = !!on; } catch (e) {} }
  }
  function syncModalInert() {
    var helpOn = !!(el.help && el.help.classList.contains('on'));
    var pauseOn = !!(el.pause && el.pause.classList.contains('on'));
    setInert(el.app, helpOn || pauseOn);
  }
  function focusInside(scope, target) {
    if (!scope || !target) return;
    var ae = document.activeElement;
    if (ae && scope.contains(ae)) return;
    try { target.focus({ preventScroll: true }); } catch (e) { try { target.focus(); } catch (e2) {} }
  }
  function restoreFocus(elm) {
    if (elm && elm !== document.body && document.contains(elm) && elm.getClientRects && elm.getClientRects().length) {
      try { elm.focus({ preventScroll: true }); } catch (e) {}
    }
  }
  function restoreFocusToGame(elm) {
    if (elm && elm.closest && elm.closest('.screen[data-screen="play"]')) {
      var ae = document.activeElement;
      if (ae && ae !== document.body && ae.blur) { try { ae.blur(); } catch (e) {} }
      return;
    }
    restoreFocus(elm);
  }
  /* 모달 안에서 Tab이 창 밖으로 나가지 않게 */
  function trapTab(scope, e) {
    if (!scope) return;
    var raw = scope.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    var list = [];
    for (var i = 0; i < raw.length; i++) {
      var n = raw[i];
      if (n.disabled) continue;
      if (n.getClientRects && !n.getClientRects().length) continue;
      list.push(n);
    }
    if (!list.length) { e.preventDefault(); return; }
    var first = list[0], last = list[list.length - 1];
    var ae = document.activeElement;
    if (e.shiftKey) {
      if (ae === first || !scope.contains(ae)) { e.preventDefault(); try { last.focus(); } catch (er) {} }
    } else if (ae === last || !scope.contains(ae)) {
      e.preventDefault(); try { first.focus(); } catch (er) {}
    }
  }
  function openPause() {
    if (screen !== 'play' || !S || S.phase !== 'run') return;
    var already = el.pause.classList.contains('on');
    setPaused(true);
    if (!already) pauseReturnFocus = document.activeElement;
    if (S) { S.drag = false; S.dragId = null; }
    /* 타임어택·무한은 스테이지가 한 판 전체라 '이 스테이지'가 없다 */
    if (el.btn_pause_restart) el.btn_pause_restart.textContent = mode === 'campaign' ? '이 스테이지 처음부터' : '이 판 처음부터';
    pauseMeta();
    syncSoundBtn();
    el.pause.classList.add('on');
    syncModalInert();
    SFX.play('click');
    if (SFX.bgm) SFX.bgm('pause');
    focusSoft(el.btn_pause_resume);
  }
  function closePause() {
    if (!el.pause.classList.contains('on')) { setPaused(false); return; }
    setPaused(false);
    el.pause.classList.remove('on');
    syncModalInert();
    try { if (document.activeElement && el.pause.contains(document.activeElement) && document.activeElement.blur) document.activeElement.blur(); } catch (e) {}
    var back = pauseReturnFocus; pauseReturnFocus = null;
    restoreFocusToGame(back);
    keyLock(300);
    if (SFX.bgm && screen === 'play') SFX.bgm(S && S.boss ? 'boss' : 'main');
  }

  /* --------------------------------------------------------------- 가이드 시트
     플레이 중에는 좌우 사이드 카드가 숨겨지므로(모바일·태블릿), 같은 내용을
     HUD ?/일시정지에서 다시 볼 수 있게 시트로 띄운다. 열린 동안 게임은 멈춘다. */
  function fillHelp() {
    if (!el.help_stage_name) return;
    var st = curStage();
    var playing = screen === 'play' && !!S;
    /* 타임어택·무한 관제는 다섯 스테이지 문항이 섞여 나온다 — curStage()가 늘 ①이라
       그대로 두면 '⏱ 60초 타임어택' 아래에 ① 순서쌍 개념·안내만 보였다 */
    var camp = playing && mode === 'campaign';
    el.help_stage_name.textContent = playing
      ? (mode === 'campaign' ? st.badge + ' ' + st.name : (mode === 'timeattack' ? '⏱ 60초 타임어택' : '∞ 무한 관제'))
      : '아직 출격 전 — 스테이지 ①';
    el.help_concept.innerHTML = esc(camp
      ? st.concept
      : (playing
        ? '5개 스테이지 문항이 섞여 나와요. 좌표는 순서가 있는 두 수 (x, y) — x는 가로, y는 세로입니다.'
        : '좌표는 순서가 있는 두 수 (x, y). x는 가로, y는 세로 — 순서를 바꾸면 다른 점입니다.'));
    var rows = camp ? st.guide : [
      ['좌표', '(x, y) — 가로 x, 세로 y'],
      ['사분면', '제1(+,+) 제2(−,+) 제3(−,−) 제4(+,−)'],
      ['정비례', 'y = ax (원점 지나는 직선)'],
      ['반비례', 'y = a/x (곱 xy가 일정)'],
      ['상황 그래프', '가파름 = 빨리 변함']
    ];
    el.help_stage_rows.innerHTML = rows.map(function (g) {
      return '<div class="help-row"><span>' + esc(g[0]) + '</span><kbd>' + esc(g[1]) + '</kbd></div>';
    }).join('');
    var codes = (playing && run) ? Object.keys(run.misses).filter(function (k) { return k !== 'timeout'; })
      .map(function (k) { return { k: k, n: run.misses[k] }; })
      .sort(function (a, b) { return b.n - a.n; }).slice(0, 3) : [];
    el.help_miss.innerHTML = codes.length ? codes.map(function (c) {
      var info = D.codes[c.k] || { label: c.k, note: '' };
      return '<div class="help-row"><span>' + esc(info.label) + '</span><kbd>' + c.n + '회</kbd></div>';
    }).join('') : '<div class="help-row"><span>아직 걸린 함정이 없어요</span><kbd>—</kbd></div>';
    if (el.help_level) el.help_level.textContent = levelInfo().name + '(' + levelInfo().tag + ')';
    if (el.help_scroll) el.help_scroll.scrollTop = 0;
  }
  function openHelp() {
    fillHelp();
    helpReturnFocus = document.activeElement;
    helpOpen = true;
    if (screen === 'play' && S && S.phase === 'run') {
      if (!paused) pauseReturnFocus = document.activeElement;
      setPaused(true);
      if (S) { S.drag = false; S.dragId = null; }
      pauseMeta();
      el.pause.classList.add('on');
    }
    el.help.classList.add('on');
    syncModalInert();
    SFX.play('click');
    if (SFX.bgm && screen === 'play') SFX.bgm('pause');
    focusSoft(el.btn_help_close);
  }
  function closeHelp(quiet) {
    if (!el.help.classList.contains('on')) { helpOpen = false; return; }
    helpOpen = false;
    el.help.classList.remove('on');
    /* 도움말을 닫으면 일시정지 메뉴로 돌아간다 — 다시 paused 상태로 열리므로
       타임어택 시계는 그대로 멈춰 있고, 버터 누른 '계속하기'로 이어진다 */
    if (!quiet && screen === 'play' && S && S.phase === 'run') { helpReturnFocus = null; openPause(); return; }
    syncModalInert();
    try { if (document.activeElement && el.help.contains(document.activeElement) && document.activeElement.blur) document.activeElement.blur(); } catch (e) {}
    if (!quiet) { var back = helpReturnFocus; helpReturnFocus = null; restoreFocus(back); }
    if (SFX.bgm && screen === 'play' && !paused) SFX.bgm(S && S.boss ? 'boss' : 'main');
  }

  /* ---------------------------------------------------------------- 레이아웃 */
  function sizeTitle() {
    if (!el.cv_title) return;
    var box = el.cv_title.parentNode.getBoundingClientRect();
    var w = Math.round(box.width || 320), h = Math.round(box.height || 320);
    if (!w || !h) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    el.cv_title.width = Math.round(w * dpr);
    el.cv_title.height = Math.round(h * dpr);
    tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    el.cv_title._w = w; el.cv_title._h = h;
  }

  /* 무대 좌표계 — G.ox/G.oy(원점), G.u(한 칸 픽셀), xMin..xMax / yMin..yMax */
  function computeG(w, h, graphObj) {
    var padX = w * 0.052, padY = h * 0.048;
    var availW = w - padX * 2, availH = h - padY * 2;
    var asp = w / h;
    if (graphObj) {
      var xm = graphObj.xMax, ym = graphObj.yMax;
      var u = Math.min(availW / (xm + 1.3), availH / (ym + 1.3));
      var pw = (xm + 1.2) * u, ph = (ym + 1.2) * u;
      var px = (w - pw) / 2, py = (h - ph) / 2;
      return {
        px: px, py: py, pw: pw, ph: ph, u: u,
        ox: px + 0.62 * u, oy: py + ph - 0.62 * u,
        xMin: 0, xMax: xm, yMin: 0, yMax: ym, graph: true
      };
    }
    var MX = asp < 0.9 ? 4 : (asp < 1.16 ? 5 : 6);
    var uu = Math.min(availW / (2 * MX + 1.2), availH / 9.2);
    var MY = clamp(Math.floor((availH / uu - 1.2) / 2), 4, 6);
    var pw2 = (2 * MX + 1.2) * uu, ph2 = (2 * MY + 1.2) * uu;
    var px2 = (w - pw2) / 2, py2 = (h - ph2) / 2;
    return {
      px: px2, py: py2, pw: pw2, ph: ph2, u: uu,
      ox: px2 + pw2 / 2, oy: py2 + ph2 / 2,
      xMin: -MX, xMax: MX, yMin: -MY, yMax: MY, graph: false
    };
  }

  function layout() {
    var cw = Math.max(300, el.cabinet.clientWidth || 360);
    var ch = Math.max(110, (el.cabinet.clientHeight || 480) - 2);
    var vw = window.innerWidth, vh = window.innerHeight;
    /* 가로 휴대폰(높이 520 이하) — 세로 9:16 틀을 버리고 화면 비율을 따라간다 */
    var land = vw > vh && vh <= 520;
    /* v36 모바일 풀블리드: 600px 이하 세로 화면에서는 캔버스가 좌우 여백·흰 액자
       없이 화면 폭을 그대로 꽉 채우고, 높이는 cabinet의 남은 세로 공간을 모두
       쓴다. 종전 9:16 고정은 360×640에서 폭 300px(83%)로 줄고 390×844에서도
       좌우 4px+흰 테두리 6px이 남았다. HUD·프롬프트·하단 버튼만 좌우 6px씩
       안쪽으로 들여 가장자리 버튼이 화면 끝에 붙지 않게 한다.
       768 태블릿·PC 와이드 레이아웃은 그대로다(park.css 풀블리드 규칙과 같은 기준). */
    var fullBleed = vw <= 600 && vh >= vw;
    var asp, w, h;
    if (fullBleed) {
      w = Math.floor(cw); h = Math.floor(ch);
      asp = w / h;
    } else {
      /* 가로로 눕힌 작은 화면(740×420·844×390 등)은 1.45 세로 틀에 가두지 않고 캔버스를 넓게 쓴다 */
      var wideLand = vw >= 640 && vw > vh * 1.3;
      if (vw >= 1024) asp = clamp(cw / ch, 1.30, 1.70);
      else if (wideLand) asp = clamp(cw / ch, 1.30, 1.90);
      else if (vw >= 768) asp = (cw / ch > 1.15) ? 1.45 : 0.80;
      else asp = land ? clamp(cw / ch, 1.10, 1.80) : 0.5625;
      w = Math.min(cw, vw - 8); h = w / asp;
      if (h > ch) { h = ch; w = h * asp; }
      /* 최소 크기는 '지금 들어갈 수 있는 높이'를 넘지 않는 선에서만 — 예전에는 300px을
         강제해 가로 화면에서 캔버스가 cabinet 밖으로 삐져나와 프롬프트를 덮었다. */
      w = Math.round(w); h = Math.round(h);
      if (h > ch) h = Math.max(110, Math.floor(ch));
      if (w > cw) w = Math.max(160, Math.floor(cw));
      w = Math.max(160, w);
      h = Math.max(land ? 110 : 180, h);
      if (h > ch) h = Math.max(100, Math.floor(ch));
    }
    el.wrap.style.width = w + 'px';
    el.wrap.style.height = h + 'px';
    el.wrap.style.maxWidth = '100%';
    /* 풀블리드일 때만 HUD·프롬프트·하단 안내를 캔버스 폭에서 좌우 6px씩 들인다.
       그 밖의 화면(태블릿·PC·가로 휴대폰)에서는 종전처럼 100% 폭을 쓴다. */
    var chromeW = fullBleed ? Math.max(0, w - 12) : '';
    var hudBox = document.querySelector('.stage .hud');
    var headBox = document.querySelector('.stage .play-head');
    var ctrlBox = document.getElementById('controls');
    if (hudBox) hudBox.style.width = chromeW === '' ? '' : chromeW + 'px';
    if (headBox) headBox.style.width = chromeW === '' ? '' : chromeW + 'px';
    if (ctrlBox) ctrlBox.style.width = chromeW === '' ? '' : chromeW + 'px';

    var dpr = Math.min(2, window.devicePixelRatio || 1);
    el.cv.width = Math.round(w * dpr);
    el.cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view.w = w; view.h = h; view.dpr = dpr; view.tall = asp < 0.95;

    var g = null;
    if (S && S.miss && S.miss.graphObj) g = S.miss.graphObj;
    else if (S && S.graph) g = S.lastGraph || D.graphs.run;
    G = computeG(w, h, g);
    if (A.buildPanelBg) A.buildPanelBg(G, view.tall, dpr);
    if (S) {
      S.aimX = clamp(S.aimX, Math.ceil(G.xMin), Math.floor(G.xMax));
      S.aimY = clamp(S.aimY, Math.ceil(G.yMin), Math.floor(G.yMax));
    }
    if (tctx) sizeTitle();
    if (el.boss_tag) placeBossTag();
  }

  /* ------------------------------------------------------------------ 시작 */
  function newRun(m, stageIdx) {
    mode = m;
    /* [R9] 이어하기 걸린 시간 누적 — ①을 깬 뒤 타이틀·새로고침을 거쳐 '이어하기'로
       이어 가면 이미 깬 구간들의 누적(elapsedLv)을 이어받는다. ①부터 새 판·
       전 구간 완주 뒤 복습은 0에서 새로 센다 */
    var prior = 0;
    if (m === 'campaign') {
      var lk0 = lvKey();
      var i0 = clamp(Math.floor(numOr(stageIdx || 0, 0, N_STAGES - 1, 0)), 0, N_STAGES - 1);
      if (i0 > 0 && !progCleared()) prior = clamp(Math.floor(numOr(save.elapsedLv[lk0], 0, ELAPSED_CAP, 0)), 0, ELAPSED_CAP);
      else save.elapsedLv[lk0] = 0;
    }
    run = {
      mode: m, startAt: Date.now(), elapsedMs: prior,
      stages: [], misses: {}, attempts: 0, correct: 0, firstTry: 0, total: 0, cleared: false,
      /* 판 전체의 최고 콤보 — 스테이지마다 S.maxCombo가 0으로 새로 시작하므로
         리포트·인증서의 '최고 콤보'는 이 판 전체 값을 따로 쌓아야 어긋나지 않는다 */
      maxCombo: 0
    };
    startStage(stageIdx || 0);
  }

  function startStage(idx) {
    var st = stageList()[idx];
    /* 캠페인 체력 압박 — 2단계는 하트 5개·긴급 수리 1회, 1단계는 6개·2회.
       수리가 떨어지면 스테이지 실패(처음부터 재시작)라 오답이 누적되면 대가가 있다. */
    var energy = mode === 'campaign' ? (level === 1 ? 6 : 5) : 3;
    /* 이 판을 시작할 시점의 누적 집계를 적어 둔다 — '이 스테이지 처음부터'로
       버린 판의 시도·오답이 리포트에 남지 않게 되돌릴 기준점 */
    if (run) run.mark = snapshotRun();
    var grace = mode === 'timeattack' ? TA_GRACE_MS : 0;
    S = {
      mode: mode,
      stageIdx: mode === 'campaign' ? idx : 0,
      phase: 'run',
      t: 0,
      timeLeft: mode === 'timeattack' ? 60 : 0,
      /* 타임어택은 프레임 시간(dt)이 아니라 벽시계로 60초를 잡는다 —
         탭 전환·긴 작업·낮은 fps에서도 실제 60초가 흐르고, 일시정지 중에는
         setPaused가 taEndAt을 밀어 멈퇀다.
         시작 안내를 읽는 동안 60초가 깎이던 문제 — 형제 단원처럼 유예(1.55초,
         모션 줄이기 0.95초)를 두고 그 뒤부터 벽시계가 줄어든다. taEndAt에 유예를
         더해 두었으므로 일시정지하면 유예와 시계가 함께 멈추고, 유예 동안은
         taRemain이 60초로 자른다. */
      taEndAt: mode === 'timeattack' ? nowMs() + grace + 60000 : 0, taPauseAt: 0, taBeep: 0, taLastNow: nowMs(),
      taGrace: grace / 1000,
      energy: energy, maxEnergy: energy,
      score: (mode === 'campaign' && run && run.carry) ? run.carry : 0, combo: 0, maxCombo: 0, feverT: 0, kills: 0,
      aimX: 0, aimY: 0,
      drag: false, dragId: null, moved: 0,
      miss: null, queue: [], mix: null, lastCode: '', gap: 0.5, pendingClear: false,
      hint: null, lastGraph: null, graph: false, wrongMark: null,
      repairs: mode === 'campaign' ? (level === 1 ? 2 : 1) : 0, pendingFail: false,
      quadPeekT: 0, quadPeeks: level === 1 ? 3 : 2, lastWasQuad: false,
      requeueCount: {}, bossPulse: false,
      reveals: [], parts: [], rings: [], texts: [], beams: [],
      flash: 0, flashColor: '#ffd166', shake: 0, hpFx: 0,
      boss: null,
      stageStats: { attempts: 0, correct: 0, firstTry: 0, total: 0 }
    };
    if (mode === 'campaign' && st.boss) {
      /* 보스 패턴 — 맞히지 못하고 시간을 끌면 방어막이 재생되고(코어당 최대 2회),
         최종 오답에는 반격으로 방어막이 차오른다. 코어를 깨면 다음 표적 시간이 짧아진다. */
      S.boss = { cores: st.boss, maxCores: st.boss, shield: 3, maxShield: 3, flash: 0, t: 0,
        regenT: level === 1 ? 20 : 14, regens: 0 };
    }
    /* 문항 순서 셔플 — 첫 문항만 앞쪽 절반에서 골라 난이도 램프를 유지한다 */
    S.queue = (mode === 'campaign' && st.missions.length) ? shuffle(st.missions.slice()) : [];
    if (S.queue.length > 2 && st.missions.indexOf(S.queue[0]) >= Math.ceil(st.missions.length / 2)) {
      for (var qi = 1; qi < S.queue.length; qi++) {
        if (st.missions.indexOf(S.queue[qi]) < Math.ceil(st.missions.length / 2)) {
          var qt = S.queue[0]; S.queue[0] = S.queue[qi]; S.queue[qi] = qt; break;
        }
      }
    }
    S.mix = mode === 'campaign' ? null : shuffle(mixPool());
    layout();
    show('play');
    keyLock(450);   /* 출격 직후 Enter 연타가 (0,0)을 발사하지 않도록 */
    syncHud(); syncSide();
    nextMission();
    SFX.play('start');
    if (mode === 'timeattack') toast('⏱ 60초 타임어택 — 최종 오답 −3초 (피드백 중엔 시간 정지)');
    if (S.boss) {
      SFX.play('bossSpawn');
      if (SFX.bgm) SFX.bgm('boss');
      toast('감시 코어 등장 — 코어 ' + st.boss + '개를 차례로 부수세요');
    }
  }

  /* ---------------------------------------------------------------- 미션 */
  function snapshotRun() {
    var m = {};
    Object.keys(run.misses).forEach(function (k) { m[k] = run.misses[k]; });
    return { attempts: run.attempts, correct: run.correct, firstTry: run.firstTry, total: run.total, misses: m, maxCombo: run.maxCombo || 0,
      elapsedMs: run.elapsedMs || 0 };
  }
  function rollbackRun() {
    var mk = run && run.mark;
    if (!mk) return;
    run.attempts = mk.attempts;
    run.correct = mk.correct;
    run.firstTry = mk.firstTry;
    run.total = mk.total;
    run.maxCombo = mk.maxCombo || 0;
    /* [R9] '이 스테이지 처음부터'·레이더 다운으로 버린 도전의 시간은 빼고 그 스테이지 시작 시점으로 되돌린다 */
    run.elapsedMs = mk.elapsedMs || 0;
    run.misses = {};
    Object.keys(mk.misses).forEach(function (k) { run.misses[k] = mk.misses[k]; });
  }

  function curStage() { var arr = stageList(); return arr[S ? S.stageIdx : 0] || arr[0]; }

  /* 타임어택·무한 관제는 캠페인 한 스테이지에 묶이지 않는다 — 5개 스테이지 문항을
     섞어 내고, 문항마다 원래 스테이지의 제한 시간을 쓴다(그래프 문항은 더 길게). */
  function mixPool() {
    var pool = [];
    stageList().forEach(function (st) {
      (st.missions || []).forEach(function (m) { pool.push({ m: m, clock: st.clock || 8 }); });
    });
    return pool;
  }

  function clockFor(baseClock) {
    var st = curStage();
    var base = baseClock || st.clock || 8;
    /* 1단계(쉬움) — 같은 문항을 읽고 짚을 시간을 넉넉하게 주고, 격추가 쌓여도
       제한 시간을 덜 깎는다. 2단계는 기존 계산 그대로. */
    if (mode === 'campaign') {
      if (level === 1) return Math.max(8.0, base - Math.min(1.8, S.kills * 0.08));
      return Math.max(4.6, base - Math.min(2.2, S.kills * 0.13));
    }
    /* 게임 시간(run.elapsedMs)만 센다 — 벽시계(Date.now())는 일시정지·탭 전환 시간까지
       포함해, 오래 멈췄다 돌아오면 표적 제한 시간이 이유 없이 짧아졌다 */
    var elapsed = (run && run.elapsedMs ? run.elapsedMs : 0) / 1000;
    var decay = mode === 'endless' ? Math.max(0.60, 1 - elapsed / 190) : 0.9;
    if (level === 1) return Math.max(6.5, base * Math.max(0.70, decay) - Math.min(1.2, S.kills * 0.04));
    return Math.max(4.0, base * decay - Math.min(1.6, S.kills * 0.06));
  }

  /* ------------------------------------------------------ 변형 출제·재출제
     같은 문항을 그대로 다시 내면 위치를 외워 맞힌다. 숫자·부호·좌우를 바꾼
     변형본을 만들어 낸다(원본 데이터는 건드리지 않는다). */
  function cloneMission(m) { return JSON.parse(JSON.stringify(m)); }
  function variantMission(src) {
    var m = cloneMission(src);
    var mx = Math.random() < 0.5 ? -1 : 1, my = Math.random() < 0.5 ? -1 : 1;
    if (mx === 1 && my === 1) mx = -1;
    function mirrorPt(p) {
      var q = [p[0] * mx, p[1] * my];
      if (q[0] === p[0] && q[1] === p[1]) { if (p[0] !== 0) q[0] = -p[0]; else if (p[1] !== 0) q[1] = -p[1]; }
      return q;
    }
    function swapCoordInAsk(p) {
      m.ask = m.ask.replace(/\((?:−|-)?\d+,\s*(?:−|-)?\d+\)/, ptTxt(p[0], p[1]));
    }
    if (m.kind === 'lock' && m.rule) {
      var r = m.rule;
      if (r.type === 'point' && /좌표\s*\(/.test(m.ask)) {
        r.p = mirrorPt(r.p); swapCoordInAsk(r.p);
      } else if (r.type === 'reflect') {
        r.from = mirrorPt(r.from);
        if (m.ghost) m.ghost = r.from.slice();
        swapCoordInAsk(r.from);
      } else if (r.type === 'quad' && /제\d사분면/.test(m.ask)) {
        r.q = 1 + Math.floor(Math.random() * 4);
        m.ask = m.ask.replace(/제\d사분면/, '제' + r.q + '사분면');
      } else if (r.type === 'line' && /y = /.test(m.ask)) {
        var na = r.a;
        if (level === 2 && Math.random() < 0.4) na = -r.a;
        else na = (r.a < 0 ? -1 : 1) * (1 + Math.floor(Math.random() * 3));
        r.a = na; if (m.line) m.line.a = na;
        /* 계수 1·−1은 'y = x'·'y = −x'로 쓰므로 숫자 계수(\d*x)만 찾던 예전 정규식에는
           걸리지 않아, 문구는 'y = x'인 채 판정만 y = 2x로 바뀌는 일이 있었다 */
        m.ask = m.ask.replace(/y = (?:−|-)?(?:\d*x|x)/, 'y = ' + linTxt(na));
      } else if (r.type === 'inverse') {
        var mags = [3, 4, 6, 8, 12];
        var nv = mags[Math.floor(Math.random() * mags.length)];
        if (r.a < 0 || (level === 2 && Math.random() < 0.3)) nv = -nv;
        r.a = nv; if (m.curve) m.curve.a = nv;
        m.ask = m.ask.replace(/(xy = |y = )(?:−|-)?\d+/, function (w, pre) { return pre + sgnTxt(nv); });
      }
    } else if (m.kind === 'pick' && /\((?:−|-)?\d+,\s*(?:−|-)?\d+\)/.test(m.ask)) {
      /* 좌표가 지시에 적힌 pick만 뒤집는다 — 사분면·식 문항은
         뒤집으면 지시와 정답이 어긋나므로 후보 순서 셔플만으로 충분하다.
         이때 한 축만 뒤집으면 'x와 y를 바꾼 오답'(swap-xy) 같은 좌표 관계가 깨져, 그 후보를
         골랐을 때 엉뚱한 진단('x와 y의 순서 뒤바뀜')이 나온다 — 두 축을 함께 뒤집는
         원점 대칭만 써서 점 사이의 관계를 그대로 보존한다 */
      var mcoord = m.ask.match(/\(((?:−|-)?\d+),\s*((?:−|-)?\d+)\)/);
      m.cands.forEach(function (c) { c.p = [-c.p[0], -c.p[1]]; });
      if (mcoord) {
        var mp = [-parseInt(mcoord[1].replace('−', '-'), 10), -parseInt(mcoord[2].replace('−', '-'), 10)];
        m.ask = m.ask.replace(mcoord[0], ptTxt(mp[0], mp[1]));
      }
    }
    return m;
  }

  /* 틀린 오개념은 2문항 뒤에 변형본으로 다시 낸다(코드당 스테이지 2회까지).
     목표 격추 수는 그대로라 판이 길어지지 않고, upcoming 문항과 자리를 바꾼다. */
  function maybeRequeue(mis, code) {
    if (!S || !mis || mis.requeued || S.pendingClear || S.pendingFail) return;
    var key = code || mis.code || 'etc';
    if ((S.requeueCount[key] || 0) >= 2) return;
    mis.requeued = true;
    S.requeueCount[key] = (S.requeueCount[key] || 0) + 1;
    if (mode === 'campaign') {
      S.queue.splice(Math.min(2, S.queue.length), 0, mis.m);
    } else if (S.mix) {
      S.mix.splice(Math.min(2, S.mix.length), 0, { m: mis.m, clock: mis.baseClock || 8 });
    }
  }

  function nextMission() {
    if (!S || S.phase !== 'run') return;
    var st = curStage();
    var m, baseClock = st.clock;
    if (mode === 'campaign') {
      if (S.queue.length === 0) S.queue = shuffle(st.missions.slice());
      m = S.queue.shift();
      if (m.code === S.lastCode && S.queue.length > 1) {
        var alt = null;
        for (var i = 0; i < S.queue.length; i++) if (S.queue[i].code !== S.lastCode) { alt = S.queue.splice(i, 1)[0]; break; }
        if (alt) { S.queue.push(m); m = alt; }
      }
    } else {
      if (!S.mix || !S.mix.length) S.mix = shuffle(mixPool());
      var item = S.mix.shift();
      /* 같은 오개념 코드가 연달아 나오지 않게 한 번 엇갈어 준다 */
      if (item.m.code === S.lastCode && S.mix.length > 1) {
        for (var k = 0; k < S.mix.length; k++) {
          if (S.mix[k].m.code !== S.lastCode) {
            var swap = S.mix.splice(k, 1)[0];
            S.mix.push(item);
            item = swap;
            break;
          }
        }
      }
      m = item.m; baseClock = item.clock;
    }
    S.lastCode = m.code;
    m = variantMission(m);   /* 숫자·부호 변형본으로 출제 */
    /* 앞 문항에서 그은 궤도·점은 다음 문항으로 넘어가면 따라짚기 힌트가 된다 — 지운다 */
    S.reveals = [];
    S.wrongMark = null;
    S.lastWasQuad = !!(m.rule && m.rule.type === 'quad') || (mode === 'campaign' && !!st.showQuads);

    var mis = { m: m, kind: m.kind, code: m.code, lockMax: clockFor(baseClock), lockT: 0, cands: [], segs: [], graphObj: null, res: false, baseClock: baseClock, retried: false, wrong: false };
    if (S.bossPulse) {   /* 코어 파괴 직후 반격 펄스 — 이번 표적만 시간 압박 */
      S.bossPulse = false;
      mis.lockMax = Math.max(3.5, mis.lockMax * 0.85);
      toast('코어 반격 펄스 — 이번 표적은 시간이 짧아요');
    }
    mis.lockT = mis.lockMax;

    if (m.kind === 'pick') {
      mis.cands = shuffle(m.cands.map(function (c) { return { p: c.p.slice(), ok: !!c.ok, code: c.code || null }; }));
    }
    if (m.kind === 'graph') {
      var g = D.graphs[m.graph];
      mis.graphObj = g;
      S.lastGraph = g;
      mis.segs = g.segs.map(function (s) {
        var a = g.pts[s.a], b = g.pts[s.b];
        return { label: s.label, i: s.a, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], note: s.note };
      });
    }
    var wantGraph = m.kind === 'graph';
    var layoutSwitch = wantGraph !== !!S.graph;
    S.graph = wantGraph;
    S.miss = mis;
    S.hint = null;
    S.aimX = 0; S.aimY = 0;
    /* 표적 수 집계는 '실제로 저격한 문항'만 센다(nextMission의 아래 주석 참고) */
    if (layoutSwitch) layout();
    renderFeed(null);
    setPrompt();
    syncHud();
    syncSide();
    SFX.play('ping');
  }

  /* ---------------------------------------------------------------- 판정 */
  function solutionOf(rule) {
    if (rule.type === 'point') return { x: rule.p[0], y: rule.p[1] };
    if (rule.type === 'reflect') {
      var f = rule.from;
      if (rule.axis === 'x') return { x: f[0], y: -f[1] };
      if (rule.axis === 'y') return { x: -f[0], y: f[1] };
      return { x: -f[0], y: -f[1] };
    }
    if (rule.type === 'quad') {
      var q = { 1: [2, 3], 2: [-2, 3], 3: [-2, -3], 4: [2, -3] }[rule.q];
      return { x: q[0], y: q[1] };
    }
    if (rule.type === 'line') {
      var a = rule.a;
      for (var x = 1; x <= 4; x++) if (Math.abs(a * x) <= 4) return { x: x, y: a * x };
      for (var x2 = -1; x2 >= -4; x2--) if (Math.abs(a * x2) <= 4) return { x: x2, y: a * x2 };
      return { x: 1, y: a };
    }
    if (rule.type === 'inverse') {
      var av = rule.a;
      for (var k = 1; k <= 4; k++) if (av % k === 0 && Math.abs(av / k) <= 4) return { x: k, y: av / k };
      for (var k2 = -1; k2 >= -4; k2--) if (av % k2 === 0 && Math.abs(av / k2) <= 4) return { x: k2, y: av / k2 };
      return { x: 1, y: av };
    }
    return { x: 0, y: 0 };
  }

  function judge(rule, x, y) {
    switch (rule.type) {
      case 'point': return x === rule.p[0] && y === rule.p[1];
      case 'reflect': {
        var s = solutionOf(rule);
        return x === s.x && y === s.y;
      }
      case 'quad':
        if (x === 0 || y === 0) return false;
        if (rule.q === 1) return x > 0 && y > 0;
        if (rule.q === 2) return x < 0 && y > 0;
        if (rule.q === 3) return x < 0 && y < 0;
        return x > 0 && y < 0;
      case 'line': return x !== 0 && y === rule.a * x;
      case 'inverse': return x !== 0 && y !== 0 && x * y === rule.a;
      default: return false;
    }
  }

  function classify(m, x, y) {
    var r = m.rule;
    if (judge(r, x, y)) return 'ok';
    if (r.type === 'point') {
      var p = r.p;
      if (x === p[1] && y === p[0]) return 'swap-xy';
      if (x === p[0] && y === -p[1]) return 'sign-flip';
      if (x === -p[0] && y === p[1]) return 'sign-flip';
      if (x === -p[0] && y === -p[1]) return 'sign-flip';
      if ((x === 0 || y === 0) && p[0] !== 0 && p[1] !== 0) return 'axis-quadrant';
      if (p[0] === 0 && y === 0) return 'axis-quadrant';
      if (p[1] === 0 && x === 0) return 'axis-quadrant';
      return 'off-target';
    }
    if (r.type === 'reflect') {
      var f = r.from;
      if (x === f[0] && y === f[1]) return 'reflect-same';
      if (x === f[0] && y === -f[1]) return 'reflect-axis';
      if (x === -f[0] && y === f[1]) return 'reflect-axis';
      if (x === -f[0] && y === -f[1]) return 'reflect-axis';
      if (x === f[1] && y === f[0]) return 'swap-xy';
      return 'off-target';
    }
    if (r.type === 'quad') {
      if (x === 0 || y === 0) return 'axis-quadrant';
      return 'quadrant-swap';
    }
    if (r.type === 'line') {
      if (x === 0 && y === 0) return 'origin-trivial';
      if (x !== 0 && y === r.a * x) return 'ok';
      if (x !== 0 && Math.abs(y * r.a - x) < 1e-9) return 'swap-xy';
      if (x !== 0 && y === -r.a * x) return 'sign-flip';
      return 'off-line';
    }
    if (r.type === 'inverse') {
      /* 반비례 곡선도 원점을 지나지 않는다 — 원점을 찍으면 정비례·반비례를 함께 짚는
         'origin-trivial' 안내(첫 1회 무료 경고)를 준다. 종전에는 일반 off-curve로 나왔다 */
      if (x === 0 && y === 0) return 'origin-trivial';
      if (x === 0 || y === 0) return 'off-curve';
      if (x * y === r.a) return 'ok';
      if (x + y === r.a) return 'sum-instead-product';
      if (y === r.a * x) return 'prop-vs-inverse';
      return 'off-curve';
    }
    return 'off-target';
  }

  function classifyPick(m, cand) {
    if (cand.code) return cand.code;
    var good = null;
    for (var i = 0; i < m.cands.length; i++) if (m.cands[i].ok) { good = m.cands[i]; break; }
    var x = cand.p[0], y = cand.p[1];
    if (good) {
      var gx = good.p[0], gy = good.p[1];
      if (x === gy && y === gx) return 'swap-xy';
      if (x === gx && y === -gy) return 'sign-flip';
      if (x === -gx && y === gy) return 'sign-flip';
      /* 사분면 부호 비교는 사분면·축을 묻는 문항에서만 쓴다 — 정비례·반비례 문항에서
         '정답과 부호가 다르다'는 이유만으로 '사분면 번호 혼동'을 띄우면 엉뚱한 개념을
         짚어 준다(예: y = −8/x 문항에서 (4, 2)를 고르면 곡선 밖이라는 말 대신 사분면 설명).
         그런 문항은 데이터가 정한 오개념 코드(m.code)를 그대로 쓴다. */
      if (m.code === 'quadrant-swap' || m.code === 'axis-quadrant') {
        if ((x === 0 || y === 0) && gx !== 0 && gy !== 0) return 'axis-quadrant';
        if (gx * gy !== 0 && ((x > 0) !== (gx > 0) || (y > 0) !== (gy > 0))) return 'quadrant-swap';
      }
      /* 'x + y로 계산함'은 고른 점의 합이 실제로 a(=xy)일 때만 맞는 진단이다.
         합이 a가 아니면 그냥 곡선 밖 — 오개념을 잘못 짚어 주지 않는다 */
      if (m.code === 'sum-instead-product') {
        return (x + y === gx * gy) ? 'sum-instead-product' : 'off-curve';
      }
    }
    return m.code;
  }

  /* ---------------------------------------------------------------- 발사 */
  function latticeAt(px, py) {
    if (!G) return { x: 0, y: 0 };
    var x = Math.round((px - G.ox) / G.u);
    var y = Math.round((G.oy - py) / G.u);
    return { x: clamp(x, Math.ceil(G.xMin), Math.floor(G.xMax)), y: clamp(y, Math.ceil(G.yMin), Math.floor(G.yMax)) };
  }

  function candAt(x, y) {
    var mis = S && S.miss;
    if (!mis) return -1;
    var reach = 0.62, best = -1, bd = 1e9;
    if (mis.kind === 'pick') {
      for (var i = 0; i < mis.cands.length; i++) {
        var c = mis.cands[i];
        var d = Math.hypot(c.p[0] - x, c.p[1] - y);
        if (d <= reach && d < bd) { bd = d; best = i; }
      }
      return best;
    }
    if (mis.kind === 'graph') {
      for (var j = 0; j < mis.segs.length; j++) {
        var s = mis.segs[j];
        var d2 = Math.hypot(s.mid[0] - x, s.mid[1] - y);
        if (d2 <= reach && d2 < bd) { bd = d2; best = j; }
      }
      return best;
    }
    return -1;
  }

  function addBeam(x1, y1, color, width) {
    S.beams.push({ x0: 0, y0: 0, x1: x1, y1: y1, life: 0.34, max: 0.34, color: color || '#7de8d0', w: width || 3 });
  }

  function fireAt(x, y) {
    if (!S || S.phase !== 'run' || !S.miss || S.miss.res) return;
    if (paused || helpOpen) return;   /* 일시정지·도움말 뒤에서 판정되지 않게 */
    var mis = S.miss;
    var cx = Math.round(x), cy = Math.round(y);
    S.aimX = clamp(cx, Math.ceil(G.xMin), Math.floor(G.xMax));
    S.aimY = clamp(cy, Math.ceil(G.yMin), Math.floor(G.yMax));
    SFX.play('fire');

    if (mis.kind === 'pick' || mis.kind === 'graph') {
      var ci = candAt(S.aimX, S.aimY);
      if (ci < 0) {
        /* 빈 곳을 짚었을 때 — 예전에는 소리만 나고 아무 안내가 없었다 */
        SFX.play('lock');
        toast(mis.kind === 'pick' ? '드론 옆 번호 표식(1~' + mis.cands.length + ')을 탭하세요'
          : '구간 표식 ①②③을 탭하세요');
        return;
      }
      if (mis.dead && mis.dead[ci]) {   /* 재시도 중 이미 틀린 후보를 다시 찍음 */
        SFX.play('lock');
        toast('이미 틀린 후보예요 — 다른 곳을 보세요');
        return;
      }
      addBeam(A.wx(G, S.aimX), A.wy(G, S.aimY), '#7de8d0', 2.4);
      if (mis.kind === 'pick') {
        var cand = mis.cands[ci];
        if (cand.ok) resolve(true, null, { x: cand.p[0], y: cand.p[1] }, null, null, ci);
        else {
          var good = null;
          for (var ci2 = 0; ci2 < mis.cands.length; ci2++) if (mis.cands[ci2].ok) good = mis.cands[ci2];
          resolve(false, classifyPick(mis.m, cand), { x: cand.p[0], y: cand.p[1] }, good ? { x: good.p[0], y: good.p[1] } : null, null, ci);
        }
      } else {
        var seg = mis.segs[ci];
        /* 4번째 인자는 sol, 5번째가 seg — 정답 카드에 구간 설명이 붙도록 자리를 맞춘다 */
        if (seg.i === mis.m.seg) resolve(true, null, { x: seg.mid[0], y: seg.mid[1] }, null, seg, ci);
        else resolve(false, mis.m.code, { x: seg.mid[0], y: seg.mid[1] }, null, seg, ci);
      }
      return;
    }

    addBeam(A.wx(G, S.aimX), A.wy(G, S.aimY), '#7de8d0', 3);
    if (judge(mis.m.rule, S.aimX, S.aimY)) {
      resolve(true, null, { x: S.aimX, y: S.aimY });
    } else {
      var code = classify(mis.m, S.aimX, S.aimY);
      /* 원점 경고는 한 번만 공짜 — 반복하면 오답으로 처리해 시간 벌이를 막는다 */
      if (code === 'origin-trivial' && !mis.originWarned) { mis.originWarned = true; originTrivial(); return; }
      var sol = solutionOf(mis.m.rule);
      resolve(false, code, { x: S.aimX, y: S.aimY }, sol);
    }
  }

  function originTrivial() {
    var mis = S.miss;
    mis.lockT = Math.max(mis.lockT, mis.lockMax * 0.45);
    S.flash = 0.2; S.flashColor = '#ffd166';
    renderFeed('warn', '원점은 모든 그래프가 지나요?', D.codes['origin-trivial'].note);
    SFX.play('lock');
  }

  /* 오답 1회차 힌트 — 정답 위치는 말하지 않고, 어디를 다시 봐야 하는지만 짚는다 */
  function hintFor(mis, code, pt) {
    var info = D.codes[code] || { note: '다시 한 번 확인해 보세요.' };
    if (mis.kind !== 'lock' || !mis.m.rule) return info.note;
    var r = mis.m.rule;
    if (r.type === 'point' && pt) {
      if (pt.x === r.p[0]) return '가로 x는 맞았어요. 세로 y의 칸 수와 부호(위 +, 아래 −)를 다시 세어 보세요.';
      if (pt.y === r.p[1]) return '세로 y는 맞았어요. 가로 x의 칸 수와 부호(오른쪽 +, 왼쪽 −)를 다시 세어 보세요.';
      return info.note;
    }
    if (r.type === 'reflect') {
      return (r.axis === 'x' ? 'x축 대칭은 y의 부호만' : (r.axis === 'y' ? 'y축 대칭은 x의 부호만' : '원점 대칭은 x, y 둘 다'))
        + ' 바뀝니다. 빛나는 점에서 축까지 칸 수를 세어 반대쪽으로 옮겨 보세요.';
    }
    if (r.type === 'quad') {
      var sign = { 1: 'x > 0, y > 0', 2: 'x < 0, y > 0', 3: 'x < 0, y < 0', 4: 'x > 0, y < 0' }[r.q];
      return '제' + r.q + '사분면은 ' + sign + '인 영역이에요. 축 위는 어느 사분면도 아닙니다.';
    }
    if (r.type === 'line' && pt && pt.x !== 0) {
      return '고른 점은 y ÷ x = ' + numTxt(Math.round((pt.y / pt.x) * 100) / 100)
        + '예요. 목표는 y ÷ x = ' + sgnTxt(r.a) + '인 점입니다.';
    }
    if (r.type === 'inverse' && pt) {
      return '고른 점은 x × y = ' + numTxt(pt.x * pt.y) + '예요. 목표는 곱이 ' + sgnTxt(r.a) + '인 점입니다.';
    }
    return info.note;
  }

  function noteMissOnce(mis, code) {
    if (!code) return;
    mis.missedCodes = mis.missedCodes || {};
    if (mis.missedCodes[code]) return;
    mis.missedCodes[code] = true;
    noteMiss(code);
  }

  /* 오답 1회차 — 정답을 공개하지 않고 힌트와 재시도 1회를 준다.
     에너지·타임어택 차감은 최종 오답에서만 한다(콤보는 끊긴다). */
  function retryChance(mis, code, pt, ci, timedOut) {
    if (mis.retried) return false;
    mis.retried = true;
    mis.wrong = true;
    mis.res = false;
    if (!timedOut) noteMissOnce(mis, code);
    if (typeof ci === 'number' && ci >= 0) {
      mis.dead = mis.dead || {};
      mis.dead[ci] = true;
    }
    S.combo = 0;
    document.body.classList.remove('fever');
    S.feverT = 0;
    S.shake = 7; S.flash = 0.22; S.flashColor = '#ffd166';
    if (pt) {
      S.wrongMark = { x: pt.x, y: pt.y, t: 2.2 };
      burst(pt.x, pt.y, 10, ['#ffb3c1', '#ffe0e6', '#ffffff'], 0.9);
    }
    SFX.play('wrong');
    var info = D.codes[code] || { label: code, note: '' };
    renderFeed('warn',
      (timedOut ? '시간 초과 — 힌트 보고 한 번 더!' : '아쉬워요 — 한 번 더! (' + info.label + ')'),
      hintFor(mis, code, pt));
    /* 재시도 시간은 넉넉히 다시 준다 — 힌트를 읽는 동안 표적이 도주하지 않게 */
    mis.lockT = Math.max(mis.lockT, mis.lockMax * (level === 1 ? 0.7 : 0.55));
    maybeRequeue(mis, code);
    syncHud(); syncSide(); setPrompt();
    return true;
  }

  /* 보스 반격 — 최종 오답이면 방어막이 한 칸 재생된다(코어당 재생 상한 공유) */
  function bossCounter() {
    var b = S.boss;
    if (!b || b.cores <= 0) return;
    if (b.shield < b.maxShield && b.regens < 2) {
      b.shield++; b.regens++;
      toast('감시 코어 반격 — 방어막 재생 (' + b.shield + '/' + b.maxShield + ')');
      ringAt(0, 0, 0.2, 1.1, '#ff8fa3');
      SFX.play('bossHit');
    }
  }

  /* -------------------------------------------------------------- 결과 처리 */
  /* 한 문항이 끝난 순간(정답·최종 오답·최종 시간 초과)에만 한 번 집계한다 —
     오답 1회차의 '한 번 더 재시도'는 별도 시도로 세지 않는다(재시도 성공을 정답 1 +
     오답 1로 두 번 세면 정답률이 이중으로 깎였다). 표적 수도 같은 순간에 센다. */
  function countFinal(mis) {
    if (!mis.counted) { mis.counted = true; if (run) { run.total++; S.stageStats.total++; } }
    S.stageStats.attempts++; if (run) run.attempts++;
  }

  function resolve(ok, code, pt, sol, seg, ci) {
    var mis = S.miss;
    if (!mis || mis.res) return;
    mis.res = true;
    /* 오답 1회차는 힌트+재시도 — 정답 공개·에너지 차감·집계는 최종 판정에서만 */
    if (!ok && retryChance(mis, code, pt, ci, false)) return;
    countFinal(mis);

    if (ok) {
      S.stageStats.correct++; run.correct++;
      if (!mis.wrong) { S.stageStats.firstTry++; run.firstTry++; }
      S.combo++;
      S.maxCombo = Math.max(S.maxCombo, S.combo);
      run.maxCombo = Math.max(run.maxCombo || 0, S.combo);
      S.kills++;
      var speed = clamp(mis.lockT / mis.lockMax, 0, 1);
      var mult = 1 + Math.min(S.combo, 5) * 0.15;
      if (S.feverT > 0) mult *= 2;
      if (mis.retried) mult *= 0.6;   /* 재시도 정답은 점수를 깎아 첫 시도를 보상한다 */
      var gain = Math.round((100 + 70 * speed) * mult);
      S.score += gain;

      /* 궤도 흔적 남기기 — 정답을 맞히면 그래프가 그려진다 */
      remember(pt, mis);
      burst(pt.x, pt.y, 22, ['#7de8d0', '#ffe9a8', '#ffffff', '#8fd8ff'], 1.3);
      ringAt(pt.x, pt.y, 0.12, 0.72, '#7de8d0');
      addText(pt.x, pt.y, '+' + gain, '#0f7f6a', 13);
      S.shake = 5; S.flash = 0.16; S.flashColor = '#b9ffe9';
      SFX.play('hit');
      if (S.combo > 0 && S.combo % 3 === 0) triggerFever();
      else if (S.combo >= 2) { comboPop(S.combo + ' COMBO!'); SFX.play('combo', { n: Math.min(9, S.combo) }); }
      renderFeed('good', goodTitle(mis, pt), goodNote(mis, pt, seg));
      bumpPill(el.pill_combo);

      if (S.boss) {
        S.boss.shield--;
        S.boss.regenT = level === 1 ? 20 : 14;   /* 계속 맞히면 재생이 오지 않는다 */
        if (S.boss.shield <= 0) {
          S.boss.cores--; S.boss.shield = S.boss.maxShield; S.boss.flash = 0.6; S.boss.regens = 0;
          if (S.boss.cores > 0) S.bossPulse = true;
          S.shake = 12; S.flash = 0.3; S.flashColor = '#ffd166';
          ringAt(pt.x, pt.y, 0.2, 1.2, '#ffd166');
          SFX.play(S.boss.cores > 0 ? 'bossHit' : 'bossDown');
          comboPop(S.boss.cores > 0 ? '코어 파괴!' : '코어 전멸!');
        }
      }
      var st = curStage();
      var done = S.boss ? (S.boss.cores <= 0) : (S.kills >= (st.goal.kills || 9));
      if (mode !== 'campaign') done = false;
      S.pendingClear = done;
      S.miss = null;
      /* 정답 카드도 두 줄을 읽을 틈을 준다 (0.42초는 첫 줄에서 끝났다) */
      S.gap = 0.7;
      syncHud(); syncSide(); setPrompt();
      return;
    }

    /* 최종 오답 */
    noteMissOnce(mis, code);
    maybeRequeue(mis, code);
    S.combo = 0;
    document.body.classList.remove('fever');
    S.feverT = 0;
    S.shake = 9; S.flash = 0.3; S.flashColor = '#ff8fa3';
    burst(pt.x, pt.y, 14, ['#ffb3c1', '#ffe0e6', '#ffffff'], 1.0);
    SFX.play('wrong');
    var info = D.codes[code] || { label: code, note: '다시 한 번 확인해 보세요.' };
    renderFeed('bad', info.label, info.note);
    /* 그래프 문항의 힌트는 '내가 누른 구간'이 아니라 '정답 구간'을 짚어야 한다 —
       누른 곳을 표시하면 그 구간이 답인 것처럼 읽힌다. */
    var hintSeg = seg ? seg.i : null;
    if (mis.kind === 'graph') hintSeg = mis.m.seg;
    /* 사분면 문항은 그 영역의 점이면 어디든 정답 — 한 점을 '정답'이라 표시하면
       유일한 답으로 오해하게 되므로 '예'로 안내한다 */
    var ex = !!(mis.m && mis.m.rule && mis.m.rule.type === 'quad');
    S.hint = { x: sol ? sol.x : null, y: sol ? sol.y : null, seg: hintSeg, t: 2.6, max: 2.6, example: ex };
    bossCounter();
    loseEnergy();
    if (!S || S.phase !== 'run') return;
    if (S.pendingFail) renderFeed('bad', '레이더 다운!', '에너지가 떨어졌어요. 이 스테이지를 처음부터 다시 시작합니다.');
    S.miss = null;
    /* 카드의 두 줄을 읽고 다음 표적으로 넘어갈 시간 — 타임어택 시계는 이 동안 멈춘다 */
    S.gap = 2.8;
    syncHud(); syncSide(); setPrompt();
  }

  function noteMiss(code) {
    if (!code) return;
    run.misses[code] = (run.misses[code] || 0) + 1;
    S.stageStats.misses = S.stageStats.misses || {};
    S.stageStats.misses[code] = (S.stageStats.misses[code] || 0) + 1;
  }

  function taRemain() {
    if (!S || !S.taEndAt) return 0;
    /* 시작 유예 동안에는 taEndAt이 60초보다 뒤에 있으므로 60초로 자른다 */
    return clamp((S.taEndAt - (S.taPauseAt || nowMs())) / 1000, 0, 60);
  }
  function loseEnergy() {
    if (!S) return;
    if (mode === 'timeattack') {
      /* 벽시계를 3초 앞당긴다 — 표시 시간과 실제 종료 시각이 함께 움직인다.
         남은 시간보다 큰 벌점은 0에서 멈춘다(음수로 넘어가 지난 펄스와 섞이지 않게).
         시작 유예 중이면 차감이 유예에 흡수되지 않게 유예를 끝내고 57초부터 센다 */
      var taNow0 = nowMs();
      S.taEndAt = Math.max(taNow0, S.taEndAt - 3000);
      if (S.taGrace > 0) { S.taGrace = 0; S.taEndAt = Math.min(S.taEndAt, taNow0 + 57000); }
      S.timeLeft = taRemain();
      if (S.timeLeft <= 0) { S.timeLeft = 0; endRun(); return; }
      return;
    }
    S.energy--;
    S.hpFx = 1;
    S.lostAt = S.energy;
    if (S.energy <= 0) {
      if (mode === 'endless') { endRun(); return; }
      if (S.repairs > 0) {
        /* 긴급 수리는 횟수가 정해져 있다 — 무한 수리면 실패 압박이 없다 */
        S.repairs--;
        S.energy = 3;
        S.score = Math.max(0, S.score - 150);
        toast('긴급 수리! 레이더 재가동 (−150점 · 남은 수리 ' + S.repairs + '회)');
        ringAt(0, 0, 0.2, 1.4, '#8fd8ff');
        SFX.play('hurt');
      } else {
        /* 캠페인 실패 — 리포트로 내보내지 않고 스테이지만 처음부터 (수업 흐름 유지) */
        S.energy = 0;
        S.pendingFail = true;
        SFX.play('bossDown');
      }
    }
  }

  function timeout() {
    var mis = S.miss;
    if (!mis || mis.res) return;
    var sol = null, seg = null;
    if (mis.kind === 'pick') {
      for (var i = 0; i < mis.cands.length; i++) if (mis.cands[i].ok) sol = { x: mis.cands[i].p[0], y: mis.cands[i].p[1] };
    } else if (mis.kind === 'graph') {
      for (var j = 0; j < mis.segs.length; j++) if (mis.segs[j].i === mis.m.seg) { sol = { x: mis.segs[j].mid[0], y: mis.segs[j].mid[1] }; seg = mis.segs[j]; }
    } else {
      sol = solutionOf(mis.m.rule);
    }
    SFX.play('timeout');
    /* 시간 초과도 1회차는 힌트+재시도 — 정답 위치는 아직 보여 주지 않는다.
       집계는 최종 시간 초과에서 한 번만, 이미 오개념을 기록한 문항이면 timeout을 또 더하지 않는다 */
    if (retryChance(mis, mis.code || 'timeout', null, -1, true)) return;
    countFinal(mis);
    noteMissOnce(mis, 'timeout');
    maybeRequeue(mis, 'timeout');
    S.combo = 0; S.feverT = 0;
    document.body.classList.remove('fever');
    S.shake = 8; S.flash = 0.26; S.flashColor = '#ff8fa3';
    var exT = (mis.m && mis.m.rule && mis.m.rule.type === 'quad');
    renderFeed('bad', '시간 초과 — 표적이 도주', exT ? '조준이 늦었어요. 예시 점을 잠시 표시합니다.' : '조준이 늦었어요. 정답 위치를 잠시 표시합니다.');
    S.hint = { x: sol ? sol.x : null, y: sol ? sol.y : null, seg: seg ? seg.i : null, t: 2.6, max: 2.6, example: exT };
    bossCounter();
    loseEnergy();
    if (!S || S.phase !== 'run') return;
    if (S.pendingFail) renderFeed('bad', '레이더 다운!', '에너지가 떨어졌어요. 이 스테이지를 처음부터 다시 시작합니다.');
    S.miss = null;
    S.gap = 2.4;
    syncHud(); syncSide(); setPrompt();
  }

  function goodTitle(mis, pt) {
    if (mis.retried) return '재시도 성공 — ' + (mis.kind === 'graph' ? '그래프 구간을 읽었습니다' : ptTxt(pt.x, pt.y));
    if (mis.kind === 'graph') return '정답 — 그래프 구간을 읽었습니다';
    if (mis.kind === 'pick') return '정답 — ' + ptTxt(pt.x, pt.y);
    return '정답 — ' + ptTxt(pt.x, pt.y);
  }
  function goodNote(mis, pt, seg) {
    if (mis.kind === 'graph') return seg ? seg.label + ' 구간 · ' + seg.note : '';
    if (mis.kind === 'pick') {
      /* 코드의 note는 '틀렸을 때' 설명이라, 맞힌 판에는 함정 이름만 긍정문으로 쓴다 */
      var info = D.codes[mis.m.code];
      return info ? '‘' + info.label + '’ 함정을 피했습니다.' : '';
    }
    var r = mis.m.rule;
    if (r.type === 'point') return 'x가 가로, y가 세로 — 순서를 지켰습니다.';
    if (r.type === 'reflect') {
      if (r.axis === 'x') return 'x축 대칭은 y의 부호만 바뀝니다.';
      if (r.axis === 'y') return 'y축 대칭은 x의 부호만 바뀝니다.';
      return '원점 대칭은 x, y의 부호가 모두 바뀝니다.';
    }
    if (r.type === 'quad') return '제' + r.q + '사분면의 부호 조건을 만족합니다.';
    if (r.type === 'line') return 'y = ' + linTxt(r.a) + ' — y ÷ x = ' + sgnTxt(r.a) + '입니다.';
    if (r.type === 'inverse') return 'xy = ' + sgnTxt(r.a) + ' — 곱이 일정한 점입니다.';
    return '';
  }

  function remember(pt, mis) {
    var kind = null, a = null;
    if (mis.kind === 'lock') {
      var r = mis.m.rule;
      if (r.type === 'line') { kind = 'line'; a = r.a; }
      else if (r.type === 'inverse') { kind = 'curve'; a = r.a; }
    }
    for (var i = 0; i < S.reveals.length; i++) {
      if (S.reveals[i].x === pt.x && S.reveals[i].y === pt.y && S.reveals[i].kind === kind) return;
    }
    S.reveals.push({ x: pt.x, y: pt.y, kind: kind, a: a, t: 0 });
    if (S.reveals.length > 12) S.reveals.shift();
  }

  /* ---------------------------------------------------------------- 피버 */
  function triggerFever() {
    S.feverT = 6.5;
    document.body.classList.add('fever');
    comboPop('FEVER ×2!');
    SFX.play('fever');
    for (var i = 0; i < 3; i++) ringAt(0, 0, 0.15, 1.4 + i * 0.5, '#ffd166');
  }

  /* ---------------------------------------------------------------- 효과 */
  function burst(x, y, n, colors, power) {
    power = power || 1;
    var px = A.wx(G, x), py = A.wy(G, y);
    for (var i = 0; i < n; i++) {
      var a = rnd(0, Math.PI * 2), sp = rnd(0.3, 1) * G.u * 3.2 * power;
      S.parts.push({
        x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - G.u * 1.0,
        life: rnd(0.4, 0.9), max: 0.9, r: rnd(1.2, 3.2) * (G.u / 46),
        color: colors[Math.floor(Math.random() * colors.length)], g: 1
      });
    }
  }
  function ringAt(x, y, r0, r1, color) {
    S.rings.push({ x: A.wx(G, x), y: A.wy(G, y), r0: r0 * G.u, r1: r1 * G.u, life: 0.55, max: 0.55, color: color });
  }
  function addText(x, y, txt, color, size) {
    S.texts.push({ x: A.wx(G, x), y: A.wy(G, y), txt: txt, color: color, size: size || 12, life: 1.0, max: 1.0 });
  }

  /* ------------------------------------------------------------------ HUD */
  function bumpPill(idOrNode) {
    /* 예전에는 bumpPill('combo')를 불러 $('combo')가 null이었다 — 실제 칩( pill-combo )을
       넘겨야 콤보 칩 바운스가 재생된다 */
    var p = (typeof idOrNode === 'string') ? $(idOrNode) : idOrNode;
    if (!p) return;
    p.classList.remove('bump');
    void p.offsetWidth;
    p.classList.add('bump');
  }

  /* 보스 표식은 캔버스 위 하늘에 떠 있으면 패널과 따로 노는 것처럼 보인다 —
     레이더 패널 안쪽 오른쪽 위 모서리에 붙인다(문제 카드는 왼쪽 위). */
  function placeBossTag() {
    if (!el.boss_tag || !G || !S || !S.boss) return;
    var w = el.boss_tag.offsetWidth || 118;
    el.boss_tag.style.right = 'auto';
    el.boss_tag.style.left = Math.max(6, Math.round(G.px + G.pw - w - 10)) + 'px';
    el.boss_tag.style.top = Math.round(G.py + 10) + 'px';
  }

  function syncHud() {
    if (!S) return;
    var st = curStage();
    var goal = st.goal.kills || 9;
    /* 타임어택·무한은 목표 기수가 없는 모드 — 숫자만 보여 준다.
       보스 스테이지는 '9기 격추'까지만에 코어가 깨져 목표가 어긋나
       코어 격파 수를 보여 준다(1단계 코어 2개는 6기에서 깰이 꺾임) */
    var bossDone = S.boss ? (S.boss.maxCores - S.boss.cores) : 0;
    el.res_kills.textContent = mode !== 'campaign' ? String(S.kills)
      : (S.boss ? bossDone + '/' + S.boss.maxCores : S.kills + '/' + goal);
    if (el.res_kills.parentNode) el.res_kills.parentNode.title = S.boss ? '격파한 감시 코어' : '격추한 표적';
    el.res_combo.textContent = S.combo;
    el.hud_score.textContent = S.score;
    var hs = '';
    /* 방금 꺼진 하트만 한 번 두근이게 — syncHud가 innerHTML을 다시 쓰므로 여기서 붙인다 */
    var justLost = (S.hpFx > 0.55 && typeof S.lostAt === 'number' && S.lostAt >= S.energy) ? S.lostAt : -1;
    for (var i = 0; i < S.maxEnergy; i++) {
      hs += '<span class="h' + (i < S.energy ? '' : ' off') + (i === justLost ? ' lost' : '') + '">♥</span>';
    }
    el.hud_energy.innerHTML = hs;
    /* 타임어택은 에너지 대신 제한 시간이 자원 — 하트가 늘 가득해서 오해를 준다 */
    el.hud_energy.style.display = mode === 'timeattack' ? 'none' : '';
    var dots = '';
    for (var d = 0; d < stageList().length; d++) {
      dots += '<span class="pdot' + (d < S.stageIdx ? ' done' : (d === S.stageIdx ? ' on' : '')) + '"></span>';
    }
    el.hud_dots.innerHTML = mode === 'campaign' ? dots : '';
    el.hud_badge.textContent = mode === 'campaign' ? st.badge : (mode === 'timeattack' ? '⏱' : '∞');
    el.hud_name.textContent = mode === 'campaign' ? st.name : (mode === 'timeattack' ? '60초 타임어택' : '무한 관제');
    if (el.hud_lv) {
      el.hud_lv.textContent = levelInfo().name;
      el.hud_lv.title = levelInfo().name + '(' + levelInfo().tag + ') — ' + diffNoteText();
      el.hud_lv.className = 'hud-lv lv' + level;
    }
    if (mode === 'timeattack') {
      el.hud_time.classList.add('on');
      el.hud_time.textContent = Math.ceil(S.timeLeft) + '초';
      el.hud_time.classList.toggle('hot', S.timeLeft <= 10);
    } else {
      el.hud_time.classList.remove('on');
    }
    if (S.boss) {
      el.boss_tag.classList.add('on');
      var h = '';
      for (var b = 0; b < S.boss.maxCores; b++) h += (b < S.boss.cores ? '◆' : '◇');
      el.boss_hp.textContent = h + ' 방어 ' + S.boss.shield + '/' + S.boss.maxShield;
      placeBossTag();
    } else {
      el.boss_tag.classList.remove('on');
    }
  }

  function syncSide() {    if (!S) return;
    var st = curStage();
    el.side_guide_stage.textContent = (mode === 'campaign' ? st.badge + ' ' + st.name : (mode === 'timeattack' ? '⏱ 60초 타임어택' : '∞ 무한 관제'));
    var rows = (mode === 'campaign' ? st.guide : [
      ['좌표', '(x, y) — 가로 x, 세로 y'],
      ['사분면', '제1(+,+) 제2(−,+) 제3(−,−) 제4(+,−)'],
      ['정비례', 'y = ax (원점 지나는 직선)'],
      ['반비례', 'y = a/x (곱 xy가 일정)'],
      ['상황 그래프', '가파름 = 빨리 변함']
    ]).slice(0, 6);
    el.side_guide.innerHTML = rows.map(function (g) {
      return '<div class="pk-f"><span>' + esc(g[0]) + '</span><b>' + esc(g[1]) + '</b></div>';
    }).join('');

    var goal = st.goal.kills || 9;
    var bossDone = S.boss ? (S.boss.maxCores - S.boss.cores) : 0;
    var pct = S.boss ? clamp(bossDone / Math.max(1, S.boss.maxCores), 0, 1) : clamp(S.kills / Math.max(1, goal), 0, 1);
    var top = mode === 'campaign'
      ? (S.boss ? '<div class="pk-prog-top"><b>' + bossDone + '</b><span>/ ' + S.boss.maxCores + ' 코어 격파</span></div>'
        : '<div class="pk-prog-top"><b>' + S.kills + '</b><span>/ ' + goal + ' 기 격추</span></div>')
      : '<div class="pk-prog-top"><b>' + S.kills + '</b><span>기 격추</span></div>';
    var dotRow = mode === 'campaign'
      ? '<div class="pk-dots">' + stageList().map(function (s, i) {
        var c = i < S.stageIdx ? 'done' : (i === S.stageIdx ? 'on' : '');
        return '<i class="' + c + '"></i>';
      }).join('') + '</div>'
      : '';
    var midStat = mode === 'campaign'
      ? '<div class="pk-stat"><span>관제 진행</span><b>' + Math.round(pct * 100) + '<small>%</small></b></div>'
      : (mode === 'timeattack'
        ? '<div class="pk-stat"><span>남은 시간</span><b id="side-ta-prog">' + Math.ceil(S.timeLeft) + '<small>초</small></b></div>'
        : '<div class="pk-stat"><span>레이더 에너지</span><b>' + S.energy + '<small>/' + S.maxEnergy + '</small></b></div>');
    el.side_progress.innerHTML =
      top + dotRow + midStat +
      '<div class="pk-stat"><span>연속 정답</span><b>' + S.combo + '<small>연속</small></b></div>' +
      (S.boss ? '<div class="pk-stat"><span>남은 코어</span><b>' + S.boss.cores + '<small>/' + S.boss.maxCores + '</small></b></div>' : '');
    /* '이번 판 기록'은 판(run) 전체 기준 — 리포트의 정답률·최고 콤보와 같은 값이어야 한다.
       종전에는 스테이지 통계(S.stageStats·S.maxCombo)를 읽어, ② 스테이지에 들어가면
       ①에서 세운 최고 콤보가 사이드 카드에서 사라지고 정답률도 판 전체와 달랐다 */
    var rAcc = (run && run.attempts) ? Math.round(run.correct / run.attempts * 100) : 0;
    var rCombo = Math.max((run && run.maxCombo) || 0, S.maxCombo);
    el.side_run.innerHTML =
      '<div class="pk-kv"><span>정답률</span><b>' + rAcc + '<small>%</small></b></div>' +
      '<div class="pk-kv"><span>최고 콤보</span><b>' + rCombo + '</b></div>' +
      '<div class="pk-kv"><span>점수</span><b>' + S.score + '</b></div>' +
      '<div class="pk-kv"><span>' + (mode === 'timeattack' ? '남은 시간' : '남은 에너지') + '</span><b' + (mode === 'timeattack' ? ' id="side-ta-run"' : '') + '>' + (mode === 'timeattack' ? Math.ceil(S.timeLeft) + '<small>초</small>' : S.energy + '/' + S.maxEnergy) + '</b></div>';

    /* 타임어택·무한 관제는 스테이지가 하나가 아니라 지금 문항 종류에 맞는 읽기 카드를 보여 준다 —
       종전에는 curStage()가 늘 ①이라 정비례·반비례 문항에서도 순서쌍 카드만 떴다 */
    var aKey = st.id;
    if (mode !== 'campaign') {
      var am = S.miss && S.miss.m;
      if (am) {
        if (am.kind === 'graph') aKey = 's3';
        else if (am.rule && am.rule.type === 'line') aKey = 's4';
        else if (am.rule && am.rule.type === 'inverse') aKey = 's5';
        else aKey = 's1';
        S.axisKey = aKey;
      } else aKey = S.axisKey || 's1';
    }
    var axisRows;
    if (aKey === 's4') axisRows = [['정비례', 'y = ax'], ['판정', 'y ÷ x = a'], ['a > 0', '제1·3사분면'], ['a < 0', '제2·4사분면']];
    else if (aKey === 's5') axisRows = [['반비례', 'y = a/x'], ['판정', 'x × y = a'], ['a > 0', '제1·3사분면'], ['a < 0', '제2·4사분면']];
    else if (aKey === 's3') axisRows = [['가로축', '시간(분)'], ['세로축', '값'], ['평평', '변화 없음'], ['가파름', '빨리 변함']];
    else axisRows = [['순서쌍', '(x, y)'], ['x축 위', 'y = 0'], ['y축 위', 'x = 0'], ['원점', '(0, 0)']];
    el.side_axis.innerHTML = axisRows.map(function (g) {
      return '<div class="pk-f"><span>' + esc(g[0]) + '</span><b>' + esc(g[1]) + '</b></div>';
    }).join('');

    var codes = Object.keys(run.misses).filter(function (k) { return k !== 'timeout'; })
      .map(function (k) { return { k: k, n: run.misses[k] }; })
      .sort(function (a, b) { return b.n - a.n; }).slice(0, 3);
    el.side_codes.innerHTML = codes.length ? codes.map(function (c) {
      var info = D.codes[c.k] || { label: c.k };
      return '<div class="pk-f cur"><span>' + esc(info.label) + '</span><b>' + c.n + '회</b></div>';
    }).join('') : '<div class="pk-f"><span>아직 걸린 함정이 없어요</span><b>—</b></div>';
  }

  function quadPeekAvail() {
    if (!S || !S.miss) return false;
    return !!((S.miss.m.rule && S.miss.m.rule.type === 'quad') || (mode === 'campaign' && curStage().showQuads));
  }
  /* 사분면 이름 잠깐 보기 — 키보드 Q와 문구 안의 버튼(터치) 둘 다 이 함수를 부른다 */
  function doQuadPeek() {
    if (!quadPeekAvail()) return;
    if (!S || screen !== 'play' || paused || helpOpen || !S.miss) return;
    if (S.quadPeekT > 0) return;
    if (S.quadPeeks <= 0) { toast('사분면 이름 보기는 이번 스테이지에서 다 썼어요'); return; }
    S.quadPeeks--; S.quadPeekT = 1.6;
    SFX.play('ping'); setPrompt();
  }
  function setPrompt() {
    if (!S) return;
    var mis = S.miss;
    if (!mis) {
      el.prompt.innerHTML = '<span class="pm">다음 표적 신호를 기다리는 중…</span>';
      return;
    }
    var ask = mis.m.ask;
    if (mis.retried) ask += ' <span class="pl">재시도 — 힌트를 보고 다시</span>';
    else if (mis.kind === 'pick') ask += ' <span class="pl">후보 1~' + mis.cands.length + ' 중 탭</span>';
    else if (mis.kind === 'graph') ask += ' <span class="pl">표식 ①②③ 중 탭</span>';
    if (quadPeekAvail()) {
      ask += ' <button type="button" class="pl peek-q" id="btn-peek-q"' + (S.quadPeeks <= 0 ? ' disabled' : '') + '>' +
        (S.quadPeeks > 0 ? 'Q: 사분면 이름 잠깐 보기(' + S.quadPeeks + '회)' : '사분면 이름 보기 사용됨') + '</button>';
    }
    el.prompt.innerHTML = '<span class="pl">표적</span>' + ask;
  }

  function renderFeed(kind, title, note) {
    if (!kind) {
      el.feed.className = 'feed';
      el.feed.innerHTML = '';
      return;
    }
    el.feed.className = 'feed on' + (kind === 'good' ? ' good' : (kind === 'warn' ? ' warn' : ''));
    el.feed.innerHTML = '<span class="ft">' + esc(title) + '</span><span class="fb">' + esc(note || '') + '</span>';
  }

  /* ------------------------------------------------------------------ 갱신 */
  function update(dtReal) {
    if (!S) return;
    S.t += dtReal;
    if (S.quadPeekT > 0) S.quadPeekT -= dtReal;
    if (S.wrongMark) { S.wrongMark.t -= dtReal; if (S.wrongMark.t <= 0) S.wrongMark = null; }
    /* 보스 방어막 재생 패턴 — 표적을 오래 끌면 방어막이 차오른다(코어당 2회 상한) */
    if (S.boss && S.phase === 'run') {
      var bb = S.boss;
      bb.t += dtReal;
      if (bb.flash > 0) bb.flash -= dtReal;
      if (S.miss && bb.cores > 0 && bb.shield < bb.maxShield && bb.regens < 2) {
        bb.regenT -= dtReal;
        if (bb.regenT <= 0) {
          bb.shield++; bb.regens++;
          bb.regenT = level === 1 ? 20 : 14;
          toast('감시 코어 방어막 재생 (' + bb.shield + '/' + bb.maxShield + ') — 빨리 맞히세요');
          ringAt(0, 0, 0.2, 1.1, '#ff8fa3');
          SFX.play('lock');
          syncHud();
        }
      }
    }
    /* 실제로 판이 돈 시간만 센다 — 일시정지·가이드 시트 때문에 늘어난 시간은
       리포트의 '걸린 시간'에 넣지 않는다 */
    if (run && S.phase === 'run' && !(mode === 'timeattack' && S.taGrace > 0)) run.elapsedMs += dtReal * 1000;
    if (S.flash > 0) S.flash -= dtReal * 2.8;
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dtReal * 26);
    if (S.hpFx > 0) S.hpFx -= dtReal * 1.6;
    if (S.feverT > 0) {
      S.feverT -= dtReal;
      if (S.feverT <= 0) { S.feverT = 0; document.body.classList.remove('fever'); }
    }
    if (S.hint && S.hint.t > 0) {
      S.hint.t -= dtReal;
      if (S.hint.t <= 0) S.hint = null;
    }
    if (mode === 'timeattack') {
      /* 피드백 카드(정답·오답)를 읽는 gap 동안은 60초 시계를 멈춘다 —
         −3초 차감과 피드백 대기가 겹치는 이중 처벌 제거. 프레임 dt가 아니라
         벽시계 경과만큼 밀어야 낮은 fps에서도 새지 않는다 */
      var taNow = nowMs();
      if (!S.miss && S.phase === 'run' && S.taEndAt && S.taLastNow) S.taEndAt += taNow - S.taLastNow;
      S.taLastNow = taNow;
      if (S.taGrace > 0) S.taGrace = Math.max(0, S.taGrace - dtReal);
      S.timeLeft = taRemain();
      if (S.timeLeft <= 5 && S.timeLeft > 0) {
        var t4sec = Math.ceil(S.timeLeft);
        if (t4sec !== S.taBeep) { S.taBeep = t4sec; SFX.play('countdown', { n: 6 - t4sec }); }
      }
      if (S.timeLeft <= 0) { S.timeLeft = 0; endRun(); return; }
      /* 남은 시간 표시는 초가 바뀔 때만 쓴다 — HUD뿐 아니라 PC 사이드 카드('관제 진도'·
         '이번 판 기록')의 남은 시간도 같은 값으로 맞춘다. 종전에는 사이드 카드가
         syncSide가 불릴 때(문항이 바뀔 때)만 갱신돼 몇 초씩 낡은 시간을 보여 줬다 */
      var secNow = Math.ceil(S.timeLeft);
      if (secNow !== S.taShown) {
        S.taShown = secNow;
        el.hud_time.textContent = secNow + '초';
        var st1 = document.getElementById('side-ta-prog'), st2 = document.getElementById('side-ta-run');
        if (st1) st1.innerHTML = secNow + '<small>초</small>';
        if (st2) st2.innerHTML = secNow + '<small>초</small>';
      }
      el.hud_time.classList.toggle('hot', S.timeLeft <= 10);
    }
    if (S.miss) {
      /* 타임어택 시작 배너(유예 1.55초) 동안은 표적 제한 시간도 멈춘다 — 60초 시계만 멈추고
         첫 표적의 lockT는 흘러 첫 문항만 1.55초(약 12%) 불리했다 */
      if (!(mode === 'timeattack' && S.taGrace > 0)) S.miss.lockT -= dtReal;
      var frac = clamp(S.miss.lockT / S.miss.lockMax, 0, 1);
      el.timerfill.style.transform = 'scaleX(' + frac + ')';
      el.timerfill.classList.toggle('low', frac < 0.32);
      if (S.miss.lockT <= 0) timeout();
    } else if (S.phase === 'run') {
      S.gap -= dtReal;
      el.timerfill.style.transform = 'scaleX(0)';
      if (S.gap <= 0) {
        if (S.pendingFail) {
          S.pendingFail = false;
          toast('레이더 다운 — 이 스테이지를 처음부터 다시 시작해요');
          if (mode === 'campaign') { rollbackRun(); startStage(S.stageIdx); }
          return;
        }
        if (S.pendingClear) { S.pendingClear = false; stageClear(); }
        else nextMission();
      }
    }
    /* 효과 갱신 */
    var i;
    for (i = S.parts.length - 1; i >= 0; i--) {
      var p = S.parts[i];
      p.life -= dtReal;
      p.x += p.vx * dtReal; p.y += p.vy * dtReal;
      p.vy += G.u * 5.2 * dtReal;
      p.vx *= 0.985;
      if (p.life <= 0) S.parts.splice(i, 1);
    }
    for (i = S.rings.length - 1; i >= 0; i--) {
      S.rings[i].life -= dtReal;
      if (S.rings[i].life <= 0) S.rings.splice(i, 1);
    }
    for (i = S.texts.length - 1; i >= 0; i--) {
      var tx = S.texts[i];
      tx.life -= dtReal; tx.y -= G.u * 0.5 * dtReal;
      if (tx.life <= 0) S.texts.splice(i, 1);
    }
    for (i = S.beams.length - 1; i >= 0; i--) {
      S.beams[i].life -= dtReal;
      if (S.beams[i].life <= 0) S.beams.splice(i, 1);
    }
    for (i = 0; i < S.reveals.length; i++) S.reveals[i].t += dtReal;
  }

  /* ------------------------------------------------------------------ 렌더 */
  function render() {
    var w = view.w, h = view.h;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    if (S && S.shake > 0.2) ctx.translate(rnd(-S.shake, S.shake) * 0.5, rnd(-S.shake, S.shake) * 0.5);

    A.drawBackground(ctx, w, h, view.tall);
    if (!S || !G) { ctx.restore(); return; }

    var mis = S.miss;
    var stage = curStage();
    /* 그래프는 표적과 표적 사이(정답 0.7초·오답 2.8초)에도 그대로 남긴다.
       미션 객체에만 매달아 두면 그 틈에 격자만 덩그러니 남아, 어느 구간을
       짚어야 했는지 보여 주는 오답 힌트가 맥락을 잃는다. */
    var gObj = (mis && mis.graphObj) || (S.graph ? (S.lastGraph || D.graphs.run) : null);
    var isGraph = !!(gObj && G.graph);

    A.drawPanel(ctx, G, { graph: isGraph });
    A.drawSweep(ctx, G, S.t);
    /* 사분면 이름 상시 표시는 답을 그대로 읽어 주는 셈이라 단계별로 걷는다 —
       1단계 초반(격추 3기 미만)에만 학습용으로 보이고, 그 뒤·2단계에서는
       Q 키로 잠깐 보기(횟수 제한)나 피드백 시간에만 보인다. */
    var quadMission = !!(mis && mis.m && mis.m.rule && mis.m.rule.type === 'quad');
    var quadHint = S.quadPeekT > 0
      || (!mis && S.lastWasQuad)
      || (level === 1 && mode === 'campaign' && S.kills < 3 && (quadMission || !!stage.showQuads));
    if (isGraph) {
      A.drawBoard(ctx, G, { graph: true, yLabel: gObj.yLabel, graphObj: gObj, gname: gObj.title || '' }, w, h, view.dpr);
    } else {
      A.drawBoard(ctx, G, { quads: quadHint }, w, h, view.dpr);
    }

    /* 보스는 격자·축보다 위에 — 예전에는 격자와 축이 코어를 뚫고 지나가
       반투명 유령처럼 보였다 */
    if (S.boss) drawBoss();

    drawReveals();
    if (mis && mis.m.ghost) drawGhost(mis.m.ghost);
    drawTargetPlate();
    if (mis && mis.kind === 'pick') drawCands(mis);
    if (mis && mis.kind === 'graph') drawSegMarks(mis);
    if (S.hint) drawHint();
    if (S.wrongMark) drawWrongMark();
    drawAim();
    drawFx();
    drawThreat();

    ctx.restore();
    if (S.flash > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(S.flash, 0, 1) * 0.5;
      ctx.fillStyle = S.flashColor;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  function drawReveals() {
    if (!S.reveals.length) return;
    var i, r, px, py;
    ctx.save();
    A.roundRect(ctx, G.px, G.py, G.pw, G.ph, Math.min(26, G.pw * 0.06));
    ctx.clip();
    for (i = 0; i < S.reveals.length; i++) {
      r = S.reveals[i];
      /* 그은 선은 피드백 동안만 진하고 곧 흐려진다 — 다음 문항에서는 아예 지운다(nextMission) */
      ctx.globalAlpha = clamp(1 - r.t / 1.6, 0.18, 1);
      if (r.kind === 'line') {
        var ext = 14;
        var x2 = ext, y2 = r.a * ext;
        /* 패널 밖으로 나가도 clip이 잘라 준다 */
        ctx.beginPath();
        ctx.moveTo(A.wx(G, -ext), A.wy(G, -r.a * ext));
        ctx.lineTo(A.wx(G, x2), A.wy(G, y2));
        ctx.strokeStyle = 'rgba(16,150,150,0.40)';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      } else if (r.kind === 'curve') {
        drawCurvePath(r.a, 'rgba(24,140,190,0.30)', 2.2);
      }
      px = A.wx(G, r.x); py = A.wy(G, r.y);
      ctx.beginPath();
      ctx.arc(px, py, Math.max(2.4, G.u * 0.07), 0, Math.PI * 2);
      ctx.fillStyle = '#12988f';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(px, py, Math.max(4.5, G.u * 0.13), 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(18,150,150,0.45)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawCurvePath(a, color, lw) {
    if (!a) return;
    var step = 0.02;
    ctx.beginPath();
    var started = false;
    for (var x = G.xMin; x <= G.xMax; x += step) {
      if (Math.abs(x) < 0.001) { started = false; continue; }
      var y = a / x;
      if (y > G.yMax * 3 || y < G.yMin * 3) { started = false; continue; }
      var px = A.wx(G, x), py = A.wy(G, y);
      if (!started) { ctx.moveTo(px, py); started = true; }
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.stroke();
  }

  function drawGhost(g) {
    var px = A.wx(G, g[0]), py = A.wy(G, g[1]);
    ctx.save();
    ctx.beginPath();
    ctx.arc(px, py, G.u * 0.34, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,197,61,0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(px, py, G.u * 0.1, 0, Math.PI * 2);
    ctx.fillStyle = '#ffc53d';
    ctx.fill();
    chip(ctx, px + G.u * 0.42, py - G.u * 0.52, ptTxt(g[0], g[1]), '#fff6dd', '#a97500');
    ctx.restore();
  }

  function drawCands(mis) {
    for (var i = 0; i < mis.cands.length; i++) {
      var c = mis.cands[i];
      var px = A.wx(G, c.p[0]), py = A.wy(G, c.p[1]);
      var bob = Math.sin(S.t * 2.6 + i * 1.3) * G.u * 0.045;
      var size = G.u * 0.74;
      var dead = !!(mis.dead && mis.dead[i]);
      if (dead) { ctx.save(); ctx.globalAlpha = 0.35; }
      A.drawDrone(ctx, 'raider', px, py + bob, size, { shadow: false });
      if (dead) {
        ctx.restore();
        ctx.save();
        ctx.strokeStyle = 'rgba(194,58,85,0.9)';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        var xr = G.u * 0.22;
        ctx.beginPath();
        ctx.moveTo(px - xr, py - xr); ctx.lineTo(px + xr, py + xr);
        ctx.moveTo(px + xr, py - xr); ctx.lineTo(px - xr, py + xr);
        ctx.stroke();
        ctx.restore();
      }
      /* 좌표 핀 — 격자점을 정확히 표시 */
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1.8, G.u * 0.045), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(226,87,111,0.85)';
      ctx.fill();
      /* 표식 번호 — 축 위에 놓인 후보는 번호를 축 바깥쪽으로 밀어
         눈금 숫자(x축)와 축 이름(y축)을 가리지 않게 한다 */
      var bx = px + G.u * 0.34, by = py + G.u * 0.30 + bob;
      if (c.p[1] === 0) by = py - G.u * 0.34 + bob;
      if (c.p[0] === 0) bx = px - G.u * 0.46;
      ctx.beginPath();
      ctx.arc(bx, by, G.u * 0.17, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.strokeStyle = '#ff8fa3';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#c23a55';
      ctx.font = '900 ' + (G.u * 0.19).toFixed(1) + 'px ' + MONO;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), bx, by + 0.5);
    }
  }

  function drawSegMarks(mis) {
    for (var i = 0; i < mis.segs.length; i++) {
      var s = mis.segs[i];
      var px = A.wx(G, s.mid[0]), py = A.wy(G, s.mid[1]);
      var pulse = 1 + Math.sin(S.t * 3 + i) * 0.06;
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, G.u * 0.30 * pulse, 0, Math.PI * 2);
      var deadSeg = !!(mis.dead && mis.dead[i]);
      ctx.fillStyle = deadSeg ? 'rgba(255,220,228,0.55)' : 'rgba(255,255,255,0.92)';
      ctx.fill();
      ctx.strokeStyle = deadSeg ? '#c23a55' : '#7de8d0';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = '#0b3a58';
      ctx.font = '900 ' + (G.u * 0.30).toFixed(1) + 'px ' + SANS;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.label, px, py + 0.5);
      ctx.restore();
    }
  }

  function drawHint() {
    var h = S.hint;
    if (!h) return;
    var a = clamp(h.t / (h.max || 2.4), 0, 1);
    if (h.seg !== null && h.seg !== undefined && S.miss === null && S.lastGraph) {
      /* 그래프 구간 힌트 */
      var g = S.lastGraph;
      var s = null;
      for (var i = 0; i < g.segs.length; i++) if (g.segs[i].a === h.seg) s = g.segs[i];
      if (!s) return;
      var p1 = g.pts[s.a], p2 = g.pts[s.b];
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(A.wx(G, p1[0]), A.wy(G, p1[1]));
      ctx.lineTo(A.wx(G, p2[0]), A.wy(G, p2[1]));
      ctx.strokeStyle = 'rgba(255,197,61,' + (0.5 + 0.4 * Math.sin(S.t * 8)) + ')';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
      return;
    }
    if (h.x === null || h.y === null) return;
    /* 픽 후보 힌트 */
    if (S.miss && S.miss.kind === 'pick') return;
    var px = A.wx(G, h.x), py = A.wy(G, h.y);
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(px, py, G.u * 0.40 + Math.sin(S.t * 7) * G.u * 0.04, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,140,60,' + (0.55 + 0.35 * Math.sin(S.t * 7)) + ')';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = a;
    chip(ctx, px + G.u * 0.46, py - G.u * 0.62, (h.example ? '예: ' : '정답 ') + ptTxt(h.x, h.y), '#fff1e0', '#b35a00');
    ctx.restore();
  }

  function drawWrongMark() {
    var wm = S.wrongMark;
    var px = A.wx(G, wm.x), py = A.wy(G, wm.y);
    ctx.save();
    ctx.globalAlpha = clamp(wm.t / 2.2, 0, 1);
    ctx.strokeStyle = 'rgba(194,58,85,0.95)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    var r = G.u * 0.26;
    ctx.beginPath();
    ctx.moveTo(px - r, py - r); ctx.lineTo(px + r, py + r);
    ctx.moveTo(px + r, py - r); ctx.lineTo(px - r, py + r);
    ctx.stroke();
    ctx.restore();
  }

  /* 화면 안 표적 명세 — 문제의 핵심 값만 크게 */
  function targetSpec(mis) {
    if (!mis) return null;
    if (mis.kind === 'pick') return { tag: 'SCAN', val: '후보 1~' + mis.cands.length };
    if (mis.kind === 'graph') return null;   /* 그래프는 제목·표식이 이미 안내한다 */
    var r = mis.m.rule;
    if (!r) return null;
    if (r.type === 'point') {
      /* [R10] 목표 판은 문제가 좌표를 그대로 말해 주는 문항(①·② '좌표 (2, 3)에 착륙')에만
         띄운다. ④·⑤의 'y = 2x에서 x = 2일 때의 점'처럼 식에서 좌표를 구해야 하는 문항은
         판의 '(2, 4)'가 정답을 그대로 알려 주는 셈이라 판을 띄우지 않는다 */
      var coordTxt = ptTxt(r.p[0], r.p[1]);
      var askTxt = String((mis.m && mis.m.ask) || '').replace(/\s+/g, ' ');
      return askTxt.indexOf(coordTxt) >= 0 ? { tag: '좌표', val: coordTxt } : null;
    }
    if (r.type === 'reflect') {
      var ax = r.axis === 'x' ? 'x축' : (r.axis === 'y' ? 'y축' : '원점');
      return { tag: ax + ' 대칭', val: ptTxt(r.from[0], r.from[1]) };
    }
    if (r.type === 'quad') {
      /* 지시가 사분면 번호를 말하면 그 번호를, 'x도 y도 음수'처럼 부호 조건으로만
         물으면 번호 대신 그 부호 조건을 판에 적는다 — 판에 '제3사분면'을 적으면
         조건을 사분면으로 바꾸는 생각을 대신 해 주는 셈이 된다 */
      if (/제\s*[1-4]\s*사분면/.test(mis.m.ask)) return { tag: '영역', val: '제' + r.q + '사분면' };
      var qsign = { 1: 'x > 0, y > 0', 2: 'x < 0, y > 0', 3: 'x < 0, y < 0', 4: 'x > 0, y < 0' }[r.q];
      return { tag: '영역', val: qsign || '' };
    }
    if (r.type === 'line') return { tag: '그래프', val: 'y = ' + linTxt(r.a) };
    if (r.type === 'inverse') return { tag: '그래프', val: 'xy = ' + sgnTxt(r.a) };
    return null;
  }

  function drawTargetPlate() {
    if (!S || !S.miss || !G) return;
    var spec = targetSpec(S.miss);
    if (!spec) return;
    var fs1 = Math.max(8.5, Math.min(11, G.u * 0.12));
    var fs2 = Math.max(14, Math.min(24, G.u * 0.25));
    var pad = fs2 * 0.55;
    ctx.save();
    ctx.font = '900 ' + fs2.toFixed(1) + 'px ' + MONO;
    var vw = ctx.measureText(spec.val).width;
    ctx.font = '800 ' + fs1.toFixed(1) + 'px ' + MONO;
    var tw = ctx.measureText(spec.tag).width;
    var w = Math.max(vw, tw) + pad * 2 + 5;
    var h = fs1 * 1.5 + fs2 * 1.15 + pad * 1.15;
    var x = G.px + Math.max(26, G.u * 0.34);
    var y = G.py + Math.max(30, G.u * 0.46);

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    /* 부드러운 그림자 대신 한 겹 아래에 반투명 판을 깔아 shadowBlur 비용을 던다 */
    ctx.fillStyle = 'rgba(8,50,74,0.13)';
    A.roundRect(ctx, x, y + 2.5, w, h, Math.min(12, h * 0.34));
    ctx.fill();
    A.roundRect(ctx, x, y, w, h, Math.min(12, h * 0.34));
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(47,159,224,0.45)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    /* 왼쪽 시안 띠 */
    ctx.beginPath();
    ctx.moveTo(x + 4, y + h * 0.24);
    ctx.lineTo(x + 4, y + h * 0.76);
    ctx.strokeStyle = '#2fbfa0';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(16,86,120,0.60)';
    ctx.font = '800 ' + fs1.toFixed(1) + 'px ' + MONO;
    ctx.fillText(spec.tag, x + pad + 3, y + pad * 0.55);
    ctx.fillStyle = '#0e4f74';
    ctx.font = '900 ' + fs2.toFixed(1) + 'px ' + MONO;
    ctx.fillText(spec.val, x + pad + 3, y + pad * 0.55 + fs1 * 1.45);
    ctx.restore();
  }

  function drawAim() {
    if (!G) return;
    /* 상황 그래프 문항은 좌표를 조준하는 게 아니라 ①②③ 구간 표식 중 하나를 탭으로 고른다.
       그런데도 조준점(십자선·남은 시간 링·'구간 표식' 칩)을 원점에 그려, 문항이 시작될
       때마다 원점 'O' 라벨과 x축 눈금 1을 덮었다(R7 후속 메모). 그래프 판에서는 조준 표시를
       모두 걷고 표식만 보여 준다 — 남은 시간은 위쪽 타이머 막대와 판 테두리 경고가 알린다. */
    if (S && S.graph) return;
    var ax = clamp(S.aimX, Math.ceil(G.xMin), Math.floor(G.xMax));
    var ay = clamp(S.aimY, Math.ceil(G.yMin), Math.floor(G.yMax));
    var px = A.wx(G, ax), py = A.wy(G, ay);
    /* [R9] 축 위 조준 회피 규칙(전반) — 눈금 숫자는 x축 아래, y축 눈금은 y축 오른쪽,
       원점 'O'는 원점 왼쪽 아래에 있다. R8에서는 원점만 칩을 옮겼으나, 조준점이
       축 위((3,0)·(0,3) 등)에 있을 때도 반지름 0.52u 시간 링·십자 팔·칩(오른쪽 아래)이
       가까운 눈금 숫자를 덮었다. 라벨이 없는 쪽(위·왼쪽·원점은 왼쪽 위)으로만 그린다. */
    var onX = ay === 0, onY = ax === 0, atO = onX && onY;

    /* 축까지 안내선 */
    ctx.save();
    ctx.setLineDash([3, 4]);
    ctx.strokeStyle = 'rgba(18,96,130,0.30)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, py); ctx.lineTo(px, A.wy(G, 0));
    ctx.moveTo(px, py); ctx.lineTo(A.wx(G, 0), py);
    ctx.stroke();
    ctx.restore();

    var pulse = 1 + Math.sin(S.t * 5) * 0.05;
    ctx.save();
    ctx.translate(px, py);
    /* 바깥 링 — 축 위에서는 라벨이 없는 반원(원점은 왼쪽 위 사분원)만 */
    ctx.beginPath();
    if (atO) ctx.arc(0, 0, G.u * 0.30 * pulse, Math.PI, Math.PI * 1.5);
    else if (onX) ctx.arc(0, 0, G.u * 0.30 * pulse, Math.PI, Math.PI * 2);
    else if (onY) ctx.arc(0, 0, G.u * 0.30 * pulse, Math.PI / 2, Math.PI * 1.5);
    else ctx.arc(0, 0, G.u * 0.30 * pulse, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(14,95,131,0.92)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    /* 조준 십자 — x축 위면 아래 팔, y축 위면 오른쪽 팔을 빼고(원점은 왼쪽·위 팔만) */
    ctx.beginPath();
    ctx.moveTo(-G.u * 0.46, 0); ctx.lineTo(-G.u * 0.16, 0);
    if (!onY) { ctx.moveTo(G.u * 0.16, 0); ctx.lineTo(G.u * 0.46, 0); }
    ctx.moveTo(0, -G.u * 0.46); ctx.lineTo(0, -G.u * 0.16);
    if (!onX) { ctx.moveTo(0, G.u * 0.16); ctx.lineTo(0, G.u * 0.46); }
    ctx.strokeStyle = 'rgba(14,95,131,0.75)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, G.u * 0.055, 0, Math.PI * 2);
    ctx.fillStyle = '#ff8fa3';
    ctx.fill();
    ctx.restore();

    /* 남은 시간 링 — 조준점 둘레에서 줄어든다. 축 위면 라벨 없는 반원을 채워 나간다 */
    if (S.miss) {
      var frac = clamp(S.miss.lockT / S.miss.lockMax, 0, 1);
      var ta0, tspan;
      if (atO) { ta0 = Math.PI; tspan = Math.PI * 0.5; }
      else if (onX) { ta0 = Math.PI; tspan = Math.PI; }
      else if (onY) { ta0 = Math.PI / 2; tspan = Math.PI; }
      else { ta0 = -Math.PI / 2; tspan = Math.PI * 2; }
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, G.u * 0.52, ta0, ta0 + tspan * frac);
      ctx.strokeStyle = frac < 0.32 ? 'rgba(226,87,111,0.95)' : 'rgba(47,190,170,0.8)';
      ctx.lineWidth = Math.max(2, G.u * 0.055);
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }

    /* 조준 칩 — 현재 좌표를 상시 보여 주면 눈금을 세지 않고 칩 숫자만 맞춰
       답을 찾을 수 있다. 조준 중에는 부호 방향(대략 위치)만 보여 주고,
       정확한 좌표는 제출 뒤 피드백에서 확인한다. 1단계 ① 초반 끌기 중에만
       학습용으로 정확한 좌표를 잠깐 보여 준다. */
    if (!S.hint) {
      var chipX = px + G.u * 0.34;
      var chipY = py + G.u * 0.40;
      var chipRight = false;
      if (S.drag) { chipX = px + G.u * 0.40; chipY = py - G.u * 0.60; }
      if (atO) {
        /* 원점: x축 눈금(아래)·y축 눈금(오른쪽)·'O'(왼쪽 아래)을 피해 왼쪽 위 빈 격자로 */
        chipX = px - G.u * 0.34; chipY = py - G.u * 0.50; chipRight = true;
      } else if (onX) {
        /* x축 위: 축 위쪽으로, y축에서 먼 쪽으로. 오른쪽 끝 열은 오른쪽에 자리가 없어 왼쪽 위로.
           높이 -0.62u는 축 이름 'x'(오른쪽 위 ya-7)까지 덮지 않는 선 */
        chipY = py - G.u * 0.62;
        if (ax > 0 && ax < G.xMax) { chipX = px + G.u * 0.34; chipRight = false; }
        else { chipX = px - G.u * 0.34; chipRight = true; }
      } else if (onY) {
        /* y축 위: 눈금이 세로축 오른쪽에 있으니 칩은 왼쪽 빈 격자로 (링 바깥 0.56u) */
        chipX = px - G.u * 0.56; chipY = py + G.u * 0.40; chipRight = true;
      }
      chip(ctx, chipX, chipY, aimLabel(ax, ay), 'rgba(255,255,255,0.96)', '#0e5f83', true, chipRight);
    }
  }

  function aimLabel(ax, ay) {
    if (!S.miss) return ptTxt(ax, ay);          /* 제출 뒤에는 정확한 좌표 확인 */
    if (S.miss.kind === 'graph') return '구간 표식';
    if (level === 1 && mode === 'campaign' && S.stageIdx === 0 && S.kills < 2 && S.drag) {
      return ptTxt(ax, ay);                     /* 1단계 첫 스테이지 초반 학습용 */
    }
    if (ax === 0 && ay === 0) return '원점';
    if (ay === 0) return 'x축 위';
    if (ax === 0) return 'y축 위';
    return '(' + (ax > 0 ? '+' : '−') + ', ' + (ay > 0 ? '+' : '−') + ') 쪽';
  }

  var MONO = 'ui-monospace,SFMono-Regular,Menlo,monospace';
  var SANS = '"Pretendard","Noto Sans KR",sans-serif';

  function chip(ctx, x, y, text, bg, fg, bold, right) {
    var fs = Math.max(9.5, Math.min(14, G.u * 0.26));
    var font = (bold ? '900 ' : '800 ') + fs.toFixed(1) + 'px ' + MONO;
    if (ctx.font !== font) ctx.font = font;
    /* 문자 폭은 같은 글자·폰트면 바뀌지 않는다 — measureText를 매 프레임 부르지 않게 캐시 */
    var ck = font + '|' + text;
    var tw = chip._w[ck];
    if (tw === undefined) { tw = chip._w[ck] = ctx.measureText(text).width; }
    var w = tw + fs * 1.1, h = fs * 1.75;
    /* right: x를 칩의 왼쪽 끝이 아니라 오른쪽 끝으로 본다(조준점 왼쪽에 붙일 때) */
    var cx = right ? x - w : x, cy = y;
    if (cx + w > G.px + G.pw - 4) cx = G.px + G.pw - 4 - w;
    if (cx < G.px + 4) cx = G.px + 4;
    if (cy - h < G.py + 4) cy = G.py + 4 + h;
    if (cy > G.py + G.ph - 4) cy = G.py + G.ph - 4;
    ctx.save();
    A.roundRect(ctx, cx, cy - h, w, h, h * 0.34);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = fg;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx + w / 2, cy - h / 2 + 0.5);
    ctx.restore();
  }
  chip._w = {};

  function drawBoss() {
    var b = S.boss;
    if (!b) return;
    var cx = G.ox, cy = G.oy;
    var scale = 0.72 + 0.28 * (b.cores / b.maxCores);
    var size = Math.min(G.pw, G.ph) * 0.32 * scale;
    /* 코어 뒤 어두운 원반 — 유리·격자가 비쳐 코어가 허옇게 뜨던 것을 잡는다.
       매 프레임 라디얼 그라디언트를 만들지 않고 반투명 원을 세 겹으로 쌓는다 */
    ctx.save();
    ctx.fillStyle = 'rgba(10,34,52,0.14)';
    ctx.beginPath(); ctx.arc(cx, cy, size * 0.92, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(10,34,52,0.20)';
    ctx.beginPath(); ctx.arc(cx, cy, size * 0.70, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(10,34,52,0.24)';
    ctx.beginPath(); ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = 0.97;
    A.drawDrone(ctx, 'core', cx, cy, size, { shadow: false });
    ctx.restore();
    /* 방어막 링 */
    var r = size * 0.66;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (b.shield / b.maxShield));
    ctx.strokeStyle = 'rgba(226,87,111,0.55)';
    ctx.lineWidth = Math.max(3, G.u * 0.08);
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
    /* 방어막 재생이 임박하면 바깥 링이 차오른다 — 패턴을 눈으로 읽을 수 있게 */
    if (b.shield < b.maxShield && b.regens < 2 && S.miss) {
      var regenMax = level === 1 ? 20 : 14;
      var rf = clamp(1 - b.regenT / regenMax, 0, 1);
      if (rf > 0.55) {
        ctx.beginPath();
        ctx.arc(cx, cy, r * 1.16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * rf);
        ctx.strokeStyle = 'rgba(255,140,60,0.75)';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
    }
    if (b.flash > 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * (1.1 + b.flash), 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,209,102,' + b.flash + ')';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawThreat() {
    if (!S.miss) return;
    var frac = clamp(S.miss.lockT / S.miss.lockMax, 0, 1);
    if (frac > 0.34) return;
    var a = (0.34 - frac) / 0.34;
    ctx.save();
    A.roundRect(ctx, G.px, G.py, G.pw, G.ph, Math.min(26, G.pw * 0.06));
    ctx.strokeStyle = 'rgba(226,87,111,' + (0.25 + 0.45 * a * (0.6 + 0.4 * Math.sin(S.t * 9))) + ')';
    ctx.lineWidth = 4 + a * 4;
    ctx.stroke();
    ctx.restore();
  }

  function drawFx() {
    var i;
    for (i = 0; i < S.beams.length; i++) {
      var b = S.beams[i];
      var a = clamp(b.life / b.max, 0, 1);
      var x0 = A.wx(G, b.x0), y0 = A.wy(G, b.y0);
      /* 그라디언트 대신 두 번의 반투명 스트로크(발광 껍질 + 밝은 심) */
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(b.x1, b.y1);
      ctx.strokeStyle = 'rgba(125,232,208,' + (0.42 * a) + ')';
      ctx.lineWidth = b.w + 3.5 * a;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.85 * a) + ')';
      ctx.lineWidth = Math.max(1, b.w * 0.55);
      ctx.stroke();
    }
    for (i = 0; i < S.rings.length; i++) {
      var rg = S.rings[i];
      var ra = clamp(rg.life / rg.max, 0, 1);
      var rr = rg.r0 + (rg.r1 - rg.r0) * (1 - ra);
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rr, 0, Math.PI * 2);
      ctx.strokeStyle = rg.color;
      ctx.globalAlpha = ra * 0.8;
      ctx.lineWidth = 2 + 3 * ra;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    for (i = 0; i < S.parts.length; i++) {
      var p = S.parts[i];
      var pa = clamp(p.life / p.max, 0, 1);
      ctx.globalAlpha = pa;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.5 + pa), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (i = 0; i < S.texts.length; i++) {
      var t = S.texts[i];
      var ta = clamp(t.life / t.max, 0, 1);
      ctx.globalAlpha = ta;
      ctx.font = '900 ' + t.size + 'px ' + MONO;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.strokeText(t.txt, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.txt, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------------------------------------------------------------- 클리어 */
  function stageClear() {
    if (!S || S.phase === 'clear') return;
    S.phase = 'clear';
    SFX.play('clear');
    S.score += 260 + S.energy * 30;
    run.stages.push({
      badge: mode === 'campaign' ? curStage().badge : (mode === 'timeattack' ? '⏱' : '∞'),
      name: mode === 'campaign' ? curStage().name : (mode === 'timeattack' ? '60초 타임어택' : '무한 관제'),
      firstTry: S.stageStats.firstTry,
      total: S.stageStats.total || S.kills,
      attempts: S.stageStats.attempts,
      correct: S.stageStats.correct
    });
    if (mode === 'campaign') {
      /* 지금 고른 단계(lvKey)의 진행 자리에만 쌓는다 — 1단계에서 깬 스테이지가
         2단계 '이어하기'로 넘어오지 않게 */
      var lk = lvKey();
      save.stageLv[lk] = Math.max(save.stageLv[lk] || 0, Math.min(N_STAGES, S.stageIdx + 1));
      if (S.stageIdx + 1 >= D.stages.length) { save.clearedLv[lk] = true; run.cleared = true; }
      /* 이 스테이지에서 걸린 함정만 더한다 — run.misses는 판 전체 누적이라
         그대로 더하면 앞 스테이지 오답이 매 스테이지 다시 쌓인다 */
      var sm = S.stageStats.misses || {};
      Object.keys(sm).forEach(function (k) {
        if (badMissKey(k) || !own(D.codes, k)) return;
        save.misses[k] = Math.min(MISS_CAP, (save.misses[k] || 0) + sm[k]);
      });
      /* [R9] 지금까지 이 단계에서 판을 돌린 누적 시간 — 타이틀·새로고침을 거쳐
         '이어하기'로 이어 가도 리포트 '걸린 시간'이 전체 시간으로 나온다 */
      save.elapsedLv[lk] = clamp(Math.round(numOr(run.elapsedMs, 0, ELAPSED_CAP, 0)), 0, ELAPSED_CAP);
      writeSave();
      /* 마지막 스테이지 클리어 순간 캠페인 최고 기록을 확정한다 — '수업 리포트'를 열지 않고
         '아케이드 홈'으로 나가거나 탭을 닫아도 최고 점수·등급이 남게(종전에는 리포트 화면을
         거쳐야만 writeFinalBest가 불려서, 완주 직후 홈으로 나가면 bestLv가 0점 그대로였다) */
      if (run.cleared) writeFinalBest();
    }
    var last = mode === 'campaign' && S.stageIdx + 1 >= D.stages.length;
    if (run) run.carry = S.score;
    /* [R9] 정답률은 그 스테이지 한 판(S.stageStats)이 아니라 판(run) 전체 기준 —
       바로 이어지는 사이드 패널 '이번 판 기록'·리포트와 같은 값이어야 한다
       (실측 R8: ①에서 최종 오답 1회 뒤 ② 클리어 100% vs 사이드·리포트 95%) */
    var acc = run.attempts ? run.correct / run.attempts : 1;
    el.clear_badge.textContent = last ? '🛰️' : (mode === 'campaign' ? curStage().badge : '★');
    el.clear_title.textContent = last ? '관제 완료!' : '스테이지 클리어';
    el.clear_conc.innerHTML = last
      ? '다섯 스테이지를 모두 통과했어요. <b>순서쌍·사분면·상황 그래프</b>와 <b>정비례·반비례</b>를 손으로 확인했습니다.'
      : (curStage().boss
        ? '감시 코어 <b>' + curStage().boss + '개</b>를 모두 파괴하고 다음 구역이 열렸어요.<br><span style="font-size:12.5px;color:#7d8da6">방금 확인한 개념 — ' + esc(curStage().concept) + '</span>'
        : '표적 <b>' + S.kills + '기</b>를 격추하고 다음 구역이 열렸어요.<br><span style="font-size:12.5px;color:#7d8da6">방금 확인한 개념 — ' + esc(curStage().concept) + '</span>');
    el.clear_rows.innerHTML =
      '<div><span>점수</span><b>' + S.score + '</b></div>' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '<em>%</em></b></div>' +
      /* 최고 콤보는 판 전체 기준 — 스테이지마다 S.maxCombo가 새로 시작하므로
         여기서 S.maxCombo만 쓰면 사이드 패널·리포트의 판 전체 최고 콤보와 어긋났다
         (R8 실플레이: ③ 클리어 8 vs 리포트 9, ⑤ 클리어 6 vs 리포트 9) */
      '<div><span>최고 콤보</span><b>' + Math.max((run && run.maxCombo) || 0, S.maxCombo || 0) + '</b></div>' +
      '<div><span>격추</span><b>' + S.kills + '<em>기</em></b></div>';
    el.btn_clear_next.textContent = last ? '수업 리포트 →' : '다음 스테이지 →';
    el.btn_clear_next.dataset.last = last ? '1' : '0';
    el.btn_clear_report.style.display = last ? 'none' : '';
    show('clear');
  }

  function endRun() {
    if (!S) return;
    /* 타임어택 60초가 '한 번 더' 재시도 중에 끝나면 이미 한 번 오답을 낸 문항인데도
       countFinal을 타지 않아, 리포트가 '첫 시도 정답 0/0 · 정답률 0%'인데 오개념 카드만
       '1회'로 남는 분모 누락이 생겼다 — 시도한 문항으로 집계해 분모와 맞춘다.
       정답·최종 오답 뒤 피드백(gap) 중에는 이미 counted라 중복 집계되지 않는다 */
    if (S.mode === 'timeattack' && S.miss && S.miss.retried && !S.miss.counted) {
      countFinal(S.miss);
      /* 문제 제한 시간 초과 뒤 '한 번 더' 힌트 중에 60초가 끝난 경우에는 오개념 코드가
         아직 없으니 timeout을 남긴다 — 리포트 한 줄 피드백이 시간 초과를 짚게 */
      if (!S.miss.missedCodes) noteMissOnce(S.miss, 'timeout');
    }
    S.phase = 'clear';
    SFX.play('clear');
    run.stages.push({
      badge: mode === 'timeattack' ? '⏱' : '∞',
      name: mode === 'timeattack' ? '60초 타임어택' : '무한 관제',
      firstTry: S.stageStats.firstTry,
      total: S.stageStats.total || S.kills,
      attempts: S.stageStats.attempts,
      correct: S.stageStats.correct
    });
    run.elapsedMs = run.elapsedMs || (Date.now() - run.startAt);
    var acc = run.attempts ? run.correct / run.attempts : 0;
    /* 어느 모드든 writeFinalBest가 그 모드의 기록과 비교해 갱신한다 */
    writeFinalBest();
    renderReport();
    show('report');
  }

  function gradeOf(acc, score) {
    if (mode === 'campaign') {
      if (acc >= 0.93) return 'S';
      if (acc >= 0.80) return 'A';
      if (acc >= 0.62) return 'B';
      return 'C';
    }
    /* 60초 타임어택·무한 등급 — 실측 기준: 2.5초/문장(24문항) 약 10,300점,
       3.5초(17문항) 약 5,700점, 5초(12문항) 약 3,600점.
       S는 빠른 정답 + 노미스, A는 15문항 이상, B는 8문항 이상 */
    if (score >= 7000) return 'S';
    if (score >= 4000) return 'A';
    if (score >= 1800) return 'B';
    return 'C';
  }

  /* 지금 모드의 최고 기록 객체 — 캠페인은 고른 단계의 bestLv, 타임어택·무한은 각자
     기록. 예전에는 모든 모드가 save.best 하나를 덮어써 타임어택 점수가 캠페인
     최고 기록을 갈아치우고 등급 기준도 서로 섞였다. */
  function bestOfMode(m) {
    m = m || (run ? run.mode : mode);
    return m === 'timeattack' ? save.timeattack
      : (m === 'endless' ? save.endless : curBest());
  }
  function writeFinalBest() {
    /* 마지막 스테이지 클리어(stageClear)에서 이미 확정했으면 그대로 둔다 — 다시 계산하면
       같은 점수라 run.newBest가 꺼져 리포트의 '★ 신기록!' 인증이 사라진다.
       캠페인 중간 리포트(완주 전)의 부분 점수는 최고 기록으로 저장하지 않는다 */
    if (run.bestDone) return;
    if (run.mode === 'campaign' && !run.cleared) return;
    run.bestDone = true;
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var score = S ? S.score : 0;
    var grade = gradeOf(acc, score);
    var target = bestOfMode(run.mode);
    /* 동점은 신기록이 아니다 — 최고점을 넘었을 때만 NEW BEST.
       0점은 NEW BEST도 등급도 없다 */
    run.newBest = score > 0 && score > (target.score || 0);
    if (run.newBest) {
      target.score = score; target.grade = grade; target.accuracy = acc;
      if (run.mode !== 'campaign') target.played = true;
    } else if (run.mode !== 'campaign' && !(target.played || target.score > 0)) {
      /* R9: 기록이 아직 없을 때 0점으로 끝난 타임어택·무한도 첫 완주 기록으로 남긴다 —
         타이틀·리포트가 '아직 기록이 없어요' 대신 0점 기록을 보여 주게(등급 없음) */
      target.score = 0; target.grade = ''; target.accuracy = acc; target.played = true;
    }
    /* 캠페인은 스테이지 클리어 때마다 이미 누적했다 — 여기서 또 더하면 두 배가 된다.
       타임어택·무한은 클리어 단계가 없으니 종료 시점에 한 번만 누적한다. */
    if (run.mode !== 'campaign') {
      Object.keys(run.misses).forEach(function (k) {
        if (badMissKey(k) || !own(D.codes, k)) return;
        save.misses[k] = Math.min(MISS_CAP, (save.misses[k] || 0) + run.misses[k]);
      });
    }
    writeSave();
  }

  /* ---------------------------------------------------------------- 리포트 */
  function renderReport() {
    if (!run) return;
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S ? S.score : 0);
    var misses = Object.keys(run.misses).filter(function (k) { return k !== 'timeout'; }).map(function (k) {
      var c = D.codes[k] || { label: k, note: '' };
      return { code: k, count: run.misses[k], label: c.label, note: c.note };
    }).sort(function (a, b) { return b.count - a.count; }).slice(0, 3);
    var lastRow = run.stages.length ? run.stages[run.stages.length - 1] : null;
    var clearedLabel = run.cleared ? '⑤ 반비례 · 보스까지'
      : (run.mode !== 'campaign' ? (run.mode === 'timeattack' ? '⏱ 60초 타임어택' : '∞ 무한 관제')
        : (lastRow ? lastRow.badge + ' ' + lastRow.name + '까지' : '기록 없음'));
    /* 캠페인을 완주하기 전에 클리어 화면의 '수업 리포트'로 들어온 중간 리포트인가 */
    var midCampaign = run.mode === 'campaign' && !run.cleared;
    var toCnt = run.misses.timeout || 0;
    var teacher;
    if (!run.attempts) {
      teacher = '이번 판에는 표적을 맞히지 않았어요. 조준점을 <b>끌어</b> 좌표 칸을 세며 다시 도전해 보세요.';
    } else if (misses.length) {
      var first = D.codes[misses[0].code];
      teacher = '오늘 가장 많이 걸린 함정은 <b>' + esc(misses[0].label) + '</b> 유형이에요. ' + esc(first ? first.note : '');
    } else if (toCnt > 0 || run.attempts > run.correct) {
      /* 함정 코드 없이 정답률이 깎인 경우는 시간 초과뿐 — 예전에는 이때도 "모든 표적을 한 번에
         격추했어요"가 떠서 정답률 50%·첫 시도 1/2와 문구가 서로 모순됐다 */
      teacher = (toCnt > 0 ? '시간 초과로 놓친 표적이 <b>' + toCnt + '번</b> 있었어요. ' : '다시 확인한 답이 있었어요. ')
        + '좌표를 찾는 순서를 먼저 정하게 해 보세요.';
    } else {
      teacher = (midCampaign ? '지금까지 모든 표적을 한 번에 격추했어요.' : '모든 표적을 한 번에 격추했어요.')
        + ' <b>(x, y)의 순서</b>를 학생에게 설명해 보게 하면 좋습니다.';
    }
    /* 최고 콤보는 이 판 전체의 기록 — 마지막 스테이지의 S.maxCombo만 보면
       앞 스테이지에서 세운 연속 정답이 리포트에서 더 작게 보인다 */
    var runCombo = Math.max(run.maxCombo || 0, S ? S.maxCombo : 0);
    window.ArcadeReport.mount(el.report_mount, {
      title: run.mode === 'campaign' ? (midCampaign ? '수업 중간 리포트' : '수업 마무리 리포트') : (run.mode === 'timeattack' ? '60초 타임어택 리포트' : '무한 관제 리포트'),
      unitLabel: '4단원 · 좌표평면과 그래프',
      modeLabel: run.mode === 'campaign' ? ('관제 모드 · ' + levelInfo().name + '(' + levelInfo().tag + ')') : (run.mode === 'timeattack' ? '타임어택' : '무한 관제'),
      grade: grade,
      accuracy: acc,
      clearedLabel: clearedLabel,
      firstTry: run.firstTry,
      totalRounds: run.total,
      elapsedMs: Math.min(ELAPSED_CAP, run.elapsedMs || (Date.now() - run.startAt)),
      stages: run.stages,
      misses: misses,
      teacherLine: teacher,
      extra: (run.mode === 'timeattack' ? [
        { label: '격추', value: run.correct + '기' },
        { label: '최고 콤보', value: runCombo + '연속' }
      ] : [
        { label: '격추', value: run.correct + '기' },
        { label: '최고 콤보', value: runCombo + '연속' },
        { label: '남은 에너지', value: (S ? S.energy : 0) + '/' + (S ? S.maxEnergy : 0) }
      ])
    });
    /* [R9] 공용 report.js의 빈 오개념 문구('아직 걸린 함정이 없어요. 스테이지를 끝까지 밀면…')는
       이 단원 용어(오개념)와 타임어택·무한 모드에 맞지 않는다 — 리포트를 낸 뒤 이 단원 말로 바꿔 준다 */
    if (!misses.length && el.report_mount) {
      var noneMsg = el.report_mount.querySelector('.rep-misses .rep-none');
      if (noneMsg) noneMsg.textContent = run.mode === 'campaign'
        ? '이번 판에는 걸린 오개념이 없었어요. 이 감각 그대로 다음 스테이지에도 도전해 보세요.'
        : '이번 판에는 걸린 오개념이 없었어요.';
    }
    var score = S ? S.score : 0;
    var isNew = !!run.newBest;
    /* 인증서의 최고 기록 줄 — 중간 리포트에서는 저장되지 않은 이번 판 부분 점수를
       '개인 최고'라고 부르지 않는다(타이틀·허브 기록에는 그 점수가 없다) */
    var mbNow = bestOfMode();
    var bestShown = Math.max(mbNow.score || 0, score);
    var hasRecNow = !!(mbNow && (mbNow.played || mbNow.score > 0));
    var certBest;
    if (midCampaign) {
      certBest = mbNow.score > 0
        ? '이번 판 ' + esc(score) + '점 · 최고 기록 ' + esc(mbNow.score) + '점'
        : (score > 0 ? '이번 판 ' + esc(score) + '점 · 5스테이지를 모두 마치면 최고 기록으로 저장돼요' : '아직 개인 최고 기록이 없어요');
    } else {
      certBest = (hasRecNow || score > 0) ? '개인 최고 ' + esc(bestShown) + '점' : '아직 개인 최고 기록이 없어요';
    }
    /* 0점으로 끝난 타임어택·무한은 등급 배지를 달지 않는다(NEW BEST도 없음) */
    var noGrade = run.mode !== 'campaign' && score <= 0;
    /* [R10] 공용 리포트 머리의 등급 배지도 같은 규칙으로 지운다 — 인증서에는 등급이 없는데
       리포트만 'C'를 그려 서로 어긋났다(1·2단원 처리와 같은 모양) */
    if (noGrade && el.report_mount) {
      var gb0 = el.report_mount.querySelector('.grade-badge');
      if (gb0) { gb0.style.display = 'none'; gb0.setAttribute('aria-hidden', 'true'); gb0.setAttribute('data-grade', '-'); gb0.textContent = ''; }
    }
    /* [R10] 한 번도 쏘지 않은 판(0점 타임어택 등)은 '0/0' 분모를 보여 주지 않는다 — '—'로 */
    if (!run.attempts && el.report_mount) {
      var statCards = el.report_mount.querySelectorAll('.rep-stat');
      for (var cI = 0; cI < statCards.length; cI++) {
        var lab = statCards[cI].querySelector('span');
        if (lab && lab.textContent === '첫 시도 정답') {
          var bEl = statCards[cI].querySelector('b');
          if (bEl) bEl.textContent = '—';
          break;
        }
      }
      var barVs = el.report_mount.querySelectorAll('.rep-bar .v');
      for (var bI = 0; bI < barVs.length; bI++) barVs[bI].textContent = '—';
    }
    el.report_cert.innerHTML =
      '<div class="cert"' + (isNew ? ' data-new="1"' : '') + '>' +
        (isNew ? '<span class="cert-new">NEW BEST</span>' : '') +
        '<div class="cert-top"><span>PICKLE ARCADE · UNIT 4</span><span>좌표 레이더</span></div>' +
        (noGrade ? '' : '<div class="cert-grade" data-grade="' + esc(grade) + '">' + esc(grade) + '</div>') +
        '<div class="cert-score">' + esc(score) + '<span>점</span></div>' +
        '<div class="cert-rows">' +
          '<div><span>정답률</span><b>' + Math.round(acc * 100) + '%</b></div>' +
          '<div><span>첫 시도 정답</span><b>' + (run.attempts ? run.firstTry + '/' + run.total : '—') + '</b></div>' +
          '<div><span>최고 콤보</span><b>' + runCombo + '</b></div>' +
        '</div>' +
        '<div class="cert-foot">' + new Date().toLocaleDateString('ko-KR') + ' · 이 기기에만 저장됨</div>' +
        '<div class="cert-best">' + certBest + '</div>' +
      '</div>';
    el.record_ribbon.classList.toggle('on', !!isNew);
    /* 타임어택·무한 관제 리포트에는 스테이지가 없다 — 버튼 동작(타이틀로)에 맞춰 문구를 바꾼다 */
    if (el.btn_report_stage) el.btn_report_stage.textContent = run.mode === 'campaign' ? '스테이지 선택' : '타이틀로';
    var mb = mbNow;
    /* R9: 0점 완주도 타임어택·무한은 첫 기록으로 남는다(played) — 기록이 저장돼
       있으면 '최고 기록 0점'을 보여 주고(0점에는 등급 없음), 아직 한 판도 안 했을
       때만 '아직 기록이 없어요'라고 적는다 */
    var noRec = !(mb && (mb.played || mb.score > 0));
    el.report_best.textContent = run.mode === 'campaign'
      ? (midCampaign
        ? ('진행 ' + progStage() + '/' + stageList().length + ' · ' + levelInfo().name + '(' + levelInfo().tag + ')'
          + (mb.score > 0 ? ' · 최고 기록 ' + mb.score + '점' + (mb.grade ? ' · ' + mb.grade + '등급' : '') : ' · 5스테이지를 모두 마치면 최고 기록으로 저장돼요'))
        : (levelInfo().name + ' 최고 기록 ' + (mb.score || 0) + '점' + (mb.grade ? ' · ' + mb.grade + '등급' : '') + ' · 진행 ' + progStage() + '/' + stageList().length))
      : ((run.mode === 'timeattack' ? '타임어택' : '무한 관제') + (noRec ? ' 아직 기록이 없어요'
        : ' 최고 기록 ' + mb.score + '점' + (mb.score > 0 && mb.grade ? ' · ' + mb.grade + '등급' : '')));
  }

  /* ---------------------------------------------------------------- 타이틀 */
  /* 난이도 칩 — 타이틀에서만 바꾼다. 직접 고른 단계는 세이브(level·levelPicked)에 남는다. */
  function diffNoteText() {
    return level === 1
      ? '제한 시간 넉넉 · 개념 확인 문항 · 보스 코어 2개'
      : '기존 난이도 · 원래 문항·제한 시간 · 보스 코어 3개';
  }
  function refreshDiffUI() {
    if (el.diff_pick) el.diff_pick.setAttribute('data-level', String(level));
    if (el.diff_btns) {
      el.diff_btns.forEach(function (b) {
        var on = +b.getAttribute('data-level') === level;
        b.classList.toggle('on', on);
        b.setAttribute('aria-checked', on ? 'true' : 'false');
        b.setAttribute('tabindex', on ? '0' : '-1');
      });
    }
    if (el.diff_note) el.diff_note.textContent = diffNoteText();
    if (el.hud_lv) {
      el.hud_lv.textContent = levelInfo().name;
      el.hud_lv.title = levelInfo().name + '(' + levelInfo().tag + ') — ' + diffNoteText();
      el.hud_lv.className = 'hud-lv lv' + level;
    }
  }
  function setLevel(next, quiet) {
    next = next === 2 ? 2 : 1;
    if (!quiet) { save.level = next; save.levelPicked = true; writeSave(); SFX.play('click'); }
    if (next === level) { refreshDiffUI(); return; }
    level = next;
    refreshDiffUI();
    paintTitle();
    if (!quiet) toast(levelInfo().name + ' · ' + levelInfo().tag + ' — ' + diffNoteText());
  }

  function paintTitle() {
    /* 현재 고른 단계의 기록만 보여 준다 — 1단계와 2단계는 진행·최고 기록이 따로다 */
    var cb = curBest();
    var best = cb && cb.score ? cb : null;
    /* R9: 0점으로 끝난 타임어택·무한도 첫 완주 기록으로 남는다(played) —
       0점 기록도 '타임어택 0점'·'무한 0점'으로 보여 준다 */
    var ta = save.timeattack && (save.timeattack.played || save.timeattack.score > 0) ? save.timeattack : null;
    var en = save.endless && (save.endless.played || save.endless.score > 0) ? save.endless : null;
    var parts = [];
    /* [R10] 등급이 비어 있으면(손상 저장값 정제 등) '-등급'을 찍지 않고 점수만 보여 준다 */
    if (best) parts.push(levelInfo().name + ' 최고 <b>' + esc(best.score) + '점</b>' + (best.grade ? ' · ' + esc(best.grade) + '등급' : ''));
    if (progStage() > 0) parts.push('진행 <b>' + progStage() + '/' + stageList().length + '</b>' + (progCleared() ? ' (완주)' : ''));
    if (ta) parts.push('타임어택 <b>' + esc(ta.score) + '점</b>');
    if (en) parts.push('무한 <b>' + esc(en.score) + '점</b>');
    el.title_best.innerHTML = parts.length ? parts.join(' · ') : '아직 기록이 없어요 — 첫 표적을 격추해 보세요.';
    /* 이어하기는 '진행 중인 스테이지'가 있을 때만 — 시작(①)과 역할을 나눈다.
       아직 시작 전이거나 다섯 스테이지를 완주했으면 시작 버튼과 같은 곳으로
       가므로 중복 노출하지 않는다 */
    var inProgress = progStage() > 0 && progStage() < stageList().length;
    el.btn_continue.style.display = inProgress ? '' : 'none';
    el.btn_continue.textContent = inProgress && stageList()[progStage()]
      ? stageList()[progStage()].badge + ' ' + stageList()[progStage()].short + ' 이어하기' : '이어하기';
    refreshDiffUI();
  }

  /* ------------------------------------------------------------------ 인트로 */
  function openIntro(idx) {
    var st = stageList()[idx];
    if (!st) return;
    el.intro_step.textContent = (idx + 1) + ' / ' + stageList().length;
    el.intro_dots.innerHTML = stageList().map(function (s, i) {
      return '<span class="idot' + (i < idx ? ' done' : (i === idx ? ' on' : '')) + '"></span>';
    }).join('');
    el.intro_badge.textContent = st.badge;
    el.intro_name.textContent = st.name;
    el.intro_concept.innerHTML = esc(st.concept);
    el.intro_text.innerHTML = st.text;
    el.intro_tip.innerHTML = st.tip;
    el.intro_rounds.textContent = levelInfo().name + '(' + levelInfo().tag + ') · '
      + (st.boss ? '보스 코어 ' + st.boss + '개' : '표적 ' + (st.goal.kills || 9) + '기') + ' · 약 3분';
    el.btn_intro_go.dataset.idx = String(idx);
    show('intro');
  }

  /* ------------------------------------------------------------------ 입력 */
  function pointerLattice(e) {
    var r = el.wrap.getBoundingClientRect();
    var x = (e.clientX - r.left) * (view.w / r.width);
    var y = (e.clientY - r.top) * (view.h / r.height);
    return latticeAt(x, y);
  }

  function moveAim(x, y, quiet) {
    if (!S || !G) return;
    var nx = clamp(x, Math.ceil(G.xMin), Math.floor(G.xMax));
    var ny = clamp(y, Math.ceil(G.yMin), Math.floor(G.yMax));
    if (nx === S.aimX && ny === S.aimY) return;
    S.aimX = nx; S.aimY = ny;
    if (!quiet) moveSfx();
  }

  /* 끌기 중에는 칸이 1초에 수십 번 바뀌어 이동음이 깨져 들린다 — 55ms 간격 */
  var lastMoveSfx = 0;
  function moveSfx() {
    var now = Date.now();
    if (now - lastMoveSfx < 55) return;
    lastMoveSfx = now;
    SFX.play('move');
  }

  function fireAim() {
    if (!S || !S.miss) return;
    fireAt(S.aimX, S.aimY);
  }

  function bindInput() {
    var wrap = el.wrap;
    /* 지금 조준·발사가 의미 있는 순간인가 — 표적이 떠 있고, 피드백 대기(gap)·연출 중이 아닐 때.
       대기 중 시작한 탭이 다음 표적이 뜨는 순간 발사되는 일을 막는다 */
    function canAct() {
      return !!(S && screen === 'play' && S.phase === 'run' && !paused && !helpOpen && S.miss && !S.miss.res);
    }
    function releasePointer(e) {
      try {
        if (e && e.pointerId !== undefined && wrap.releasePointerCapture && wrap.hasPointerCapture && wrap.hasPointerCapture(e.pointerId)) wrap.releasePointerCapture(e.pointerId);
      } catch (err) {}
    }
    wrap.addEventListener('pointerdown', function (e) {
      if (!canAct()) return;
      /* 이미 다른 손가락이 조준을 끌고 있으면 새 포인터는 무시한다(멀티터치에서 조준이 튀지 않게) */
      if (S.drag && S.dragId !== null && e.pointerId !== undefined && e.pointerId !== S.dragId) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      SFX.unlock();
      /* 캔버스를 잡으면 버튼 포커스는 놓는다 — 다음 Enter가 버튼을 다시 누르지 않게 */
      try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e0) {}
      var p = pointerLattice(e);
      S.drag = true; S.dragId = e.pointerId; S.moved = 0;
      S.dragX = e.clientX; S.dragY = e.clientY;
      moveAim(p.x, p.y, true);
      try { wrap.setPointerCapture(e.pointerId); } catch (err) {}
    });
    wrap.addEventListener('pointermove', function (e) {
      if (!S || !S.drag || e.pointerId !== S.dragId) return;
      S.moved = Math.max(S.moved, Math.hypot(e.clientX - S.dragX, e.clientY - S.dragY));
      var p = pointerLattice(e);
      moveAim(p.x, p.y);
    });
    function endPointer(e) {
      if (!S || !S.drag) return;
      if (e.pointerId !== undefined && e.pointerId !== S.dragId) return;
      releasePointer(e);
      S.drag = false; S.dragId = null;
      if (S.moved < 12 && canAct()) {
        var p = pointerLattice(e);
        moveAim(p.x, p.y, true);
        fireAim();
      }
    }
    wrap.addEventListener('pointerup', endPointer);
    /* pointercancel은 따로 받는다 — 브라우저가 포인터를 가져가거나 스크롤 제스처로 취소하면
       클릭으로 오인해 발사하지 않고 끌기만 정리한다 */
    function cancelPointer(e) {
      if (!S) return;
      if (e && e.pointerId !== undefined && S.dragId !== null && e.pointerId !== S.dragId) return;
      releasePointer(e);
      S.drag = false; S.dragId = null;
    }
    wrap.addEventListener('pointercancel', cancelPointer);
    wrap.addEventListener('lostpointercapture', function (e) { if (S && e.pointerId === S.dragId) { S.drag = false; S.dragId = null; } });
    /* 우클릭 메뉴·모바일 길게 누르기 메뉴가 조준 드래그를 끊지 않게 (형제 단원과 같은 처리) */
    wrap.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    function isControl(t) {
      if (!t || !t.tagName) return false;
      var tag = t.tagName;
      return tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || t.getAttribute('role') === 'radio';
    }
    document.addEventListener('keydown', function (e) {
      /* Ctrl/⌘/Alt 조합은 브라우저 단축키에 양보한다(Ctrl+M·Ctrl+H 등 가로채지 않게) */
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var k = e.key.toLowerCase();
      var isEnter = (k === 'enter' || k === ' ');
      var onCtrl = isControl(e.target);
      if (k === 'm') { if (!e.repeat) toggleSound(); return; }
      /* 도움말 시트가 열려 있으면 그 안의 조작만 받는다 — 예전에는 Enter가
         일시정지 창지막 닫고 도움말 뒤에서 게임이 그대로 흘러갔다 */
      if (helpOpen) {
        if (k === 'tab') { trapTab(el.help, e); return; }
        if (k === 'escape') { e.preventDefault(); closeHelp(); return; }
        if (isEnter) {
          if (onCtrl && !e.repeat) return;        /* '알았어요' 버튼 기본 클릭에 양보 */
          e.preventDefault();
          if (!e.repeat && nowMs() >= keyLockUntil) closeHelp();
          return;
        }
        if (k === 'arrowdown' || k === 'arrowup' || k === 'pagedown' || k === 'pageup') {
          /* 닫기 버튼에 포커스가 있어도 키보드로 도움말을 스크롤할 수 있게 */
          if (el.help_scroll) {
            e.preventDefault();
            var hStep = Math.max(48, Math.round(el.help_scroll.clientHeight * 0.82));
            var hTop = k === 'arrowdown' ? 40 : (k === 'arrowup' ? -40 : (k === 'pagedown' ? hStep : -hStep));
            el.help_scroll.scrollTop = Math.max(0, el.help_scroll.scrollTop + hTop);
          }
        }
        return;
      }
      if (k === 'escape') {
        if (screen === 'play') { if (paused) closePause(); else openPause(); }
        else if (screen === 'intro') show('title');
        return;
      }
      /* 연타·꾹 누름 반복(repeat)은 화면 전환·발사에 쓰지 않는다 */
      if (isEnter && e.repeat) { if (screen === 'play') e.preventDefault(); return; }
      if (screen === 'title' && k === 'enter') {
        if (onCtrl) return;                      /* 포커스된 버튼(난이도 칩·모드 카드)의 기본 클릭에 양보 */
        e.preventDefault();
        if (nowMs() < keyLockUntil) return;
        openIntro(0);
        return;
      }
      if (screen === 'intro' && k === 'enter') {
        if (onCtrl) return;
        e.preventDefault();
        if (nowMs() < keyLockUntil) return;
        var i = parseInt(el.btn_intro_go.dataset.idx, 10) || 0;
        newRun('campaign', i);
        return;
      }
      if (screen !== 'play' || !S || S.phase !== 'run') return;
      if (paused) {
        if (k === 'tab') { trapTab(el.pause, e); return; }
        if (isEnter) {
          if (onCtrl) return;                    /* '계속하기' 등 포커스된 버튼에 양보 */
          e.preventDefault();
          if (nowMs() >= keyLockUntil) closePause();
        }
        return;
      }
      /* Tab으로 포커스한 플레이 화면 버튼(일시정지·도움말·사분면 보기)은 Enter·Space가 그 버튼을 실행한다 —
         예전에는 Enter가 베기로 가로채, 키보드만으로는 HUD 버튼을 누를 수 없었다 */
      if (isEnter && !e.repeat) {
        var aeP = document.activeElement;
        if (aeP && (aeP.tagName === 'BUTTON' || aeP.tagName === 'A') && aeP.closest && aeP.closest('.screen[data-screen="play"]')) {
          e.preventDefault();
          aeP.click();
          if (document.activeElement === aeP && aeP.blur) aeP.blur();
          return;
        }
      }
      if (!canAct()) { if (isEnter) e.preventDefault(); return; }
      if (k === 'q') {
        if (!e.repeat) doQuadPeek();
        e.preventDefault();
      }
      else if (k === 'arrowleft' || k === 'a') { S.aimX = clamp(S.aimX - 1, Math.ceil(G.xMin), Math.floor(G.xMax)); SFX.play('move'); e.preventDefault(); }
      else if (k === 'arrowright' || k === 'd') { S.aimX = clamp(S.aimX + 1, Math.ceil(G.xMin), Math.floor(G.xMax)); SFX.play('move'); e.preventDefault(); }
      else if (k === 'arrowup' || k === 'w') { S.aimY = clamp(S.aimY + 1, Math.ceil(G.yMin), Math.floor(G.yMax)); SFX.play('move'); e.preventDefault(); }
      else if (k === 'arrowdown' || k === 's') { S.aimY = clamp(S.aimY - 1, Math.ceil(G.yMin), Math.floor(G.yMax)); SFX.play('move'); e.preventDefault(); }
      else if (k === 'enter' || k === ' ') {
        e.preventDefault();
        if (nowMs() < keyLockUntil) return;      /* 화면이 바뀐 직후의 같은 키 반복이 (0,0)을 발사하지 않게 */
        fireAim();
      }
      else if (/^[1-4]$/.test(k)) {
        var n = parseInt(k, 10) - 1;
        if (!S.miss) return;
        if (S.miss.kind === 'pick' && S.miss.cands[n]) { moveAim(S.miss.cands[n].p[0], S.miss.cands[n].p[1], true); fireAim(); }
        else if (S.miss.kind === 'graph' && S.miss.segs[n]) { moveAim(Math.round(S.miss.segs[n].mid[0]), Math.round(S.miss.segs[n].mid[1]), true); fireAim(); }
      }
    });
  }

  function toggleSound() {
    SFX.toggle();
    syncSoundBtn();
  }

  function syncSoundBtn() {
    var on = SFX.enabled();
    if (el.btn_sound) el.btn_sound.textContent = on ? '🔊' : '🔇';
    if (el.btn_pause_sound) el.btn_pause_sound.textContent = on ? '🔊 소리 켜짐' : '🔇 소리 꺼짐';
  }

  function exitToTitle() {
    S = null; G = null;
    el.feed.className = 'feed';
    document.body.classList.remove('fever');
    paintTitle();
    show('title');
  }

  /* ------------------------------------------------------------------ 루프 */
  var lastTitleTs = 0;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    if (screen === 'play' && S) {
      if (S.phase === 'run' && !paused) update(dt);
      render();
    } else if (screen === 'title' && tctx && el.cv_title) {
      /* 타이틀 미리보기는 장식 — 40fps면 충분하고, 앱을 열어 둔 동안의 발열을 줄인다 */
      if (ts - lastTitleTs < 25) return;
      lastTitleTs = ts;
      var w = el.cv_title._w || 320, h = el.cv_title._h || 320;
      A.drawTitle(tctx, w, h, ts / 1000);
    }
  }

  /* ------------------------------------------------------------------ 부트 */
  function boot() {
    loadSave();
    paintTitle();
    bindInput();
    try { if (SFX.bgm) SFX.bgm('title'); } catch (e) {}

    /* 시작은 언제나 ①스테이지부터, 이어하기는 진행 중인 스테이지로 — 예전에는
       두 버튼이 같은 곳(progStage())으로 가 진행 중에는 '시작'도 곧바로 이어하기였다 */
    el.btn_start.addEventListener('click', function () { SFX.unlock(); SFX.play('click'); openIntro(0); });
    el.btn_continue.addEventListener('click', function () {
      SFX.unlock(); SFX.play('click');
      var ps = progStage();
      openIntro((ps > 0 && ps < stageList().length) ? ps : 0);
    });
    el.btn_timeattack.addEventListener('click', function () { SFX.unlock(); SFX.play('click'); newRun('timeattack', 0); });
    el.btn_endless.addEventListener('click', function () { SFX.unlock(); SFX.play('click'); newRun('endless', 0); });
    el.btn_reset.addEventListener('click', function () {
      if (!window.confirm('이 기기의 기록(최고 점수·진행 단계·오개념)을 모두 지울까요? 되돌릴 수 없어요.')) return;
      if (!window.ArcadeSave.reset(KEY)) { toast('⚠ 기록을 지우지 못했어요 — 브라우저 저장 설정을 확인해 주세요'); return; }
      loadSave(); paintTitle();
      SFX.play('click');
      toast('이 기기의 기록을 지웠어요');
    });
    /* 난이도 칩 — 클릭·키보드(←→/Home/End) 둘 다 지원 */
    el.diff_btns = $$('#diff-pick .dp-chip');
    el.diff_btns.forEach(function (b, i) {
      b.addEventListener('click', function () { SFX.unlock(); setLevel(+b.getAttribute('data-level')); });
      b.addEventListener('keydown', function (e) {
        var j = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % el.diff_btns.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i + el.diff_btns.length - 1) % el.diff_btns.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = el.diff_btns.length - 1;
        if (j >= 0) {
          e.preventDefault();
          setLevel(+el.diff_btns[j].getAttribute('data-level'));
          el.diff_btns[j].focus();
        }
      });
    });
    refreshDiffUI();
    el.btn_intro_back.addEventListener('click', function () { SFX.play('click'); show('title'); });
    el.btn_intro_go.addEventListener('click', function () {
      var i = parseInt(el.btn_intro_go.dataset.idx, 10) || 0;
      newRun('campaign', i);
    });
    el.btn_home.addEventListener('click', openPause);
    el.btn_clear_next.addEventListener('click', function () {
      /* 클리어 화면에서만 동작 — '다음' 연타로 스테이지를 건너뛰지 않게 */
      var on = document.querySelector('.screen.on');
      if (on && on.dataset.screen !== 'clear') return;
      SFX.play('click');
      if (el.btn_clear_next.dataset.last === '1') {
        writeFinalBest(); renderReport(); show('report');
      } else {
        mode = 'campaign';
        startStage(S.stageIdx + 1);
      }
    });
    el.btn_clear_report.addEventListener('click', function () {
      SFX.play('click'); writeFinalBest(); renderReport(); show('report');
    });
    el.btn_clear_home.addEventListener('click', function () { SFX.play('click'); window.location.href = '../'; });
    el.btn_report_again.addEventListener('click', function () { SFX.play('click'); var m = run ? run.mode : 'campaign'; newRun(m, 0); });
    el.btn_report_stage.addEventListener('click', function () {
      SFX.play('click');
      if (mode === 'campaign') openIntro(Math.min(progStage(), stageList().length - 1));
      else { paintTitle(); show('title'); }
    });
    el.btn_report_home.addEventListener('click', function () { window.location.href = '../'; });
    el.btn_pause_resume.addEventListener('click', function () { SFX.play('click'); closePause(); });
    el.btn_pause_guide.addEventListener('click', openHelp);
    el.btn_pause_restart.addEventListener('click', function () {
      SFX.play('click');
      closePause();
      if (!S) return;
      if (mode === 'campaign') {
        /* 버린 판의 시도·오답은 집계에서 되돌린 뒤 같은 스테이지를 다시 연다 */
        rollbackRun();
        startStage(S.stageIdx);
      } else newRun(mode, 0);
    });
    el.btn_pause_quit.addEventListener('click', function () { SFX.play('click'); closePause(); exitToTitle(); });
    if (el.btn_pause_sound) el.btn_pause_sound.addEventListener('click', toggleSound);
    el.pause.addEventListener('click', function (e) { if (e.target === el.pause) closePause(); });
    el.btn_sound.addEventListener('click', toggleSound);
    el.btn_how.addEventListener('click', openHelp);
    el.btn_guide.addEventListener('click', openHelp);
    /* 문구 안의 'Q: 사분면 이름 잠깐 보기' 버튼 — 터치 화면에서도 쓸 수 있게 */
    el.prompt.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.id === 'btn-peek-q') {
        e.preventDefault();
        doQuadPeek();
        try { t.blur(); } catch (e0) {}
      }
    });
    el.btn_help_close.addEventListener('click', function () { SFX.play('click'); closeHelp(); });
    el.help.addEventListener('click', function (e) { if (e.target === el.help) closeHelp(); });
    /* inert 미지원 환경용 가드 — 모달 밖으로 나간 포커스를 안으로 되돌린다 */
    document.addEventListener('focusin', function (e) {
      if (!e || !e.target) return;
      if (el.help && el.help.classList.contains('on')) focusInside(el.help, el.btn_help_close);
      else if (el.pause && el.pause.classList.contains('on')) focusInside(el.pause, el.btn_pause_resume);
    });
    syncSoundBtn();

    var rt = null;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () {
        if (screen === 'play') layout();
        else if (screen === 'title') sizeTitle();
      }, 80);
    });
    window.addEventListener('orientationchange', function () {
      setTimeout(function () { if (screen === 'play') layout(); }, 260);
    });
    /* 탭 전환·화면 잠금 — 다른 22개 게임처럼 숨겨지면 자동 일시정지한다.
       타임어택 60초 벽시계도 setPaused가 멈춰 둔 시간만큼 뒤로 민다 */
    document.addEventListener('visibilitychange', function () {
      lastTs = 0;
      if (document.hidden && screen === 'play' && S && S.phase === 'run' && !paused) openPause();
    });

    A.onReady = function () { if (S && G && A.buildPanelBg) A.buildPanelBg(G, view.tall, view.dpr); };

    sizeTitle();
    requestAnimationFrame(frame);

    /* 테스트·검수용 디버그 API — 정답을 반환하므로 로컬(file:) + ?dev=1 일 때만 연다 */
    var isLocal = false;
    try { isLocal = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) || window.location.protocol === 'file:'; } catch (e) {}
    if (isLocal && /[?&]dev=1(?:&|$)/.test(window.location.search)) window.PickleUnit4 = {
      start: function (m, idx) { SFX.unlock(); newRun(m || 'campaign', idx || 0); },
      intro: openIntro,
      state: function () {
        if (!S) return null;
        var mis = S.miss;
        var ans = null, ask = null;
        if (mis) {
          ask = mis.m.ask;
          if (mis.kind === 'pick') {
            for (var i = 0; i < mis.cands.length; i++) if (mis.cands[i].ok) ans = { x: mis.cands[i].p[0], y: mis.cands[i].p[1] };
          } else if (mis.kind === 'graph') {
            for (var j = 0; j < mis.segs.length; j++) if (mis.segs[j].i === mis.m.seg) ans = { x: Math.round(mis.segs[j].mid[0]), y: Math.round(mis.segs[j].mid[1]) };
          } else {
            ans = solutionOf(mis.m.rule);
          }
        }
        return {
          screen: screen, mode: mode, phase: S.phase, stageIdx: S.stageIdx, level: level,
          kills: S.kills, goal: (curStage().goal.kills || 9), energy: S.energy, maxEnergy: S.maxEnergy,
          score: S.score, combo: S.combo, timeLeft: S.timeLeft, graph: !!S.graph,
          aim: { x: S.aimX, y: S.aimY },
          miss: mis ? { kind: mis.kind, ask: ask, code: mis.code, answer: ans, lockT: mis.lockT, lockMax: mis.lockMax,
            cands: mis.kind === 'pick' ? mis.cands.map(function (c) { return { x: c.p[0], y: c.p[1], ok: c.ok }; }) : null } : null,
          boss: S.boss ? { cores: S.boss.cores, shield: S.boss.shield } : null,
          G: G ? { ox: G.ox, oy: G.oy, u: G.u, px: G.px, py: G.py, pw: G.pw, ph: G.ph, graph: !!G.graph } : null,
          view: { w: view.w, h: view.h },
          stats: { a: S.stageStats.attempts, c: S.stageStats.correct, ft: S.stageStats.firstTry }
        };
      },
      tap: function (x, y) { fireAt(x, y); },
      answer: function () {
        var mis = S && S.miss;
        if (!mis) return false;
        if (mis.kind === 'pick') { for (var i = 0; i < mis.cands.length; i++) if (mis.cands[i].ok) { fireAt(mis.cands[i].p[0], mis.cands[i].p[1]); return true; } }
        if (mis.kind === 'graph') { for (var j = 0; j < mis.segs.length; j++) if (mis.segs[j].i === mis.m.seg) { fireAt(mis.segs[j].mid[0], mis.segs[j].mid[1]); return true; } }
        var s = solutionOf(mis.m.rule);
        fireAt(s.x, s.y);
        return true;
      },
      wrong: function () {
        var mis = S && S.miss;
        if (!mis) return false;
        if (mis.kind === 'pick') { for (var i = 0; i < mis.cands.length; i++) if (!mis.cands[i].ok && !(mis.dead && mis.dead[i])) { fireAt(mis.cands[i].p[0], mis.cands[i].p[1]); return true; } }
        if (mis.kind === 'graph') { for (var j = 0; j < mis.segs.length; j++) if (mis.segs[j].i !== mis.m.seg && !(mis.dead && mis.dead[j])) { fireAt(mis.segs[j].mid[0], mis.segs[j].mid[1]); return true; } }
        var s = solutionOf(mis.m.rule);
        var cand = [[s.x + 2, s.y + 1], [s.x + 1, s.y + 2], [s.x - 3, s.y + 1], [s.x + 1, s.y - 2]];
        for (var k = 0; k < cand.length; k++) {
          var p = cand[k];
          if (p[0] >= G.xMin && p[0] <= G.xMax && p[1] >= G.yMin && p[1] <= G.yMax && !judge(mis.m.rule, p[0], p[1])) { fireAt(p[0], p[1]); return true; }
        }
        return false;
      },
      timeout: function () { if (S && S.miss) { S.miss.lockT = 0.01; } },
      drain: function () { if (S) { S.timeLeft = 0.05; if (S.taEndAt) S.taEndAt = nowMs() + 50; } },
      audit: function () {
        var bad = [];
        [1, 2].forEach(function (lv) {
          D.stagesFor(lv).forEach(function (st, si) {
            st.missions.forEach(function (m, mi) {
              var w = 'L' + lv + ' s' + (si + 1) + '#' + (mi + 1);
              if (m.kind === 'graph') {
                var g = D.graphs[m.graph];
                if (!g) { bad.push(w + ' no graph ' + m.graph); return; }
                var has = false;
                g.segs.forEach(function (s) { if (s.a === m.seg) has = true; });
                if (!has) bad.push(w + ' seg ' + m.seg + ' missing');
                if (g.xMax < 4 || g.yMax < 4) bad.push(w + ' graph too small');
                return;
              }
              if (m.kind === 'pick') {
                var ok = 0;
                m.cands.forEach(function (c) { if (c.ok) ok++; });
                if (ok !== 1) bad.push(w + ' ok=' + ok);
                m.cands.forEach(function (c) {
                  if (Math.abs(c.p[0]) > 4 || Math.abs(c.p[1]) > 4) bad.push(w + ' cand out of grid ' + JSON.stringify(c.p));
                });
                return;
              }
              var sol = solutionOf(m.rule);
              if (!judge(m.rule, sol.x, sol.y)) bad.push(w + ' solution fails judge ' + JSON.stringify(sol));
              var cls = classify(m, sol.x, sol.y);
              if (cls !== 'ok' && m.rule.type !== 'quad') bad.push(w + ' classify ' + cls);
              if (m.rule.type === 'point' && (Math.abs(sol.x) > 4 || Math.abs(sol.y) > 4)) bad.push(w + ' point out of grid ' + JSON.stringify(sol));
            });
          });
        });
        return bad;
      },
      level: function () { return level; },
      levelInfo: function () { return levelInfo(); },
      /* 변형 출제(fuzz 검산용) — 원본은 건드리지 않는 사본을 돌려준다 */
      variant: function (m) { return variantMission(cloneMission(m)); },
      setLevel: setLevel,
      missions: function (lv) {
        return D.stagesFor(lv === 2 ? 2 : 1).map(function (st) {
          return { id: st.id, clock: st.clock, boss: st.boss || 0, n: st.missions.length };
        });
      },
      setSave: function (o) { save = sanitizeSave(Object.assign({}, save, o || {})); paintTitle(); },
      clear: function () { if (S) { S.kills = (curStage().goal.kills || 9); if (S.boss) { S.boss.cores = 0; } stageClear(); } },
      layout: layout,
      view: function () { return view; },
      g: function () { return G; },
      toPx: function (x, y) { return { x: A.wx(G, x), y: A.wy(G, y) }; }
    };
  }

  /* 허브의 '바로 도전' 카드: ?mode=ta / ?mode=endless 로 들어오면 그 모드로 바로 시작 */
  function startFromQuery() {
    var m = '';
    try { m = (new URLSearchParams(window.location.search).get('mode') || '').toLowerCase(); } catch (e) { m = ''; }
    if (m === 'ta' || m === 'timeattack') { newRun('timeattack', 0); }
    else if (m === 'endless') { newRun('endless', 0); }
  }
  function bootAll() { boot(); startFromQuery(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAll);
  else bootAll();
})();
