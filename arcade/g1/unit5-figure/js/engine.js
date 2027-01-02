/* ==========================================================================
   arcade/unit5-figure/js/engine.js — 「레이저 작도 · 크리스탈 기하 공방」 엔진
   중1 수학 5단원 · 기본 도형과 작도
   · 작도대 가운데 발광기를 끌어 돌리고 탭해서 빔을 쏜다 (각 = 조준)
   · 크리스탈은 오개념 함정이다 — 맞히면 파열, 틀리면 그 함정의 이름이 뜬다
   · 도구 칩(자·컴퍼스·합동 조건)은 캔버스 아래 칩으로 고른다
   ========================================================================== */
(function () {
  'use strict';

  var D = window.ARC5, A = window.Art5, SFX = window.SFX5;
  var KEY = window.ArcadeSave.key(D.unit, D.gameId);
  /* 세이브 v2 — 1단계(쉬움)·2단계(도전)의 진행(stageLv)·완주(clearedLv)·
     수업 최고(bestLv)를 단계별로 나눠 저장한다. 1단계에서 깬 스테이지가
     2단계 '이어하기'로 넘어오거나 1단계 기록이 2단계 기록을 가리지 않게.
     타임어택·무한 기록과 오개념 누적은 두 단계가 함께 쓴다.
     v1(평면 stage·cleared·best)은 골라 둔 단계 자리로 옮겨 온다.
     허브가 읽는 평면 stage·cleared·best는 두 단계를 합친 요약이다. */
  var SAVE_VERSION = 2;
  /* R9: 손상 저장값 상한 — 정상 플레이(최고 ~2만 점·누적 오개념 수십 회)는 닿지 않는 선 */
  var SCORE_CAP = 9999999, MISS_CAP = 9999, ELAPSED_CAP = 21600000; /* 6시간(ms) */
  var MONO = 'ui-monospace,SFMono-Regular,Menlo,monospace';
  var SANS = '"Pretendard","Noto Sans KR",sans-serif';

  /* ------------------------------------------------------------------ DOM */
  function $(id) { return document.getElementById(id); }
  var el = {};
  ['cv-title', 'btn-start', 'btn-continue', 'btn-timeattack', 'btn-endless', 'title-best', 'btn-reset',
    'btn-sound', 'btn-how', 'btn-intro-back', 'intro-step', 'intro-dots', 'intro-badge', 'intro-name',
    'intro-concept', 'intro-text', 'intro-tip', 'intro-rounds', 'btn-intro-go', 'cv', 'wrap', 'cabinet',
    'prompt', 'timerfill', 'hud-badge', 'hud-name', 'hud-dots', 'hud-time', 'res-kills',
    'res-combo', 'pill-combo', 'hud-energy', 'hud-score', 'feed', 'boss-tag', 'boss-hp', 'chips', 'padhint',
    'diff-pick', 'diff-note', 'hud-lv',
    'side-guide-stage', 'side-guide', 'side-progress', 'side-run', 'side-angle', 'side-codes',
    'clear-badge', 'clear-title', 'clear-conc', 'clear-rows', 'btn-clear-next', 'btn-clear-report',
    'btn-clear-home', 'combo-pop', 'toast', 'help', 'btn-help-close', 'btn-home', 'btn-how2',
    'pause', 'pause-meta', 'btn-pause-resume', 'btn-pause-help', 'btn-pause-restart', 'btn-pause-quit',
    'report-mount', 'report-cert', 'report-best', 'record-ribbon', 'btn-report-again', 'btn-report-stage', 'stage-banner',
    'btn-report-home', 'endless-sub'].forEach(function (k) { el[k.replace(/-/g, '_')] = $(k); });
  el.app = document.querySelector('.app');   /* 모달(도움말·일시정지)이 열린 동안 배경을 inert로 잠그는 대상 */

  var ctx = el.cv.getContext('2d');
  var tctx = el.cv_title ? el.cv_title.getContext('2d') : null;

  /* ------------------------------------------------------------------ 상태 */
  var screen = 'title';        // title | intro | play | clear | report
  var mode = 'campaign';       // campaign | timeattack | endless
  var S = null;
  var run = null;
  /* 저장값이 깨져 있어도 NaN·문자열이 점수/리포트로 흘러가지 않게 정제한다 */
  function plainObj(v) { return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; }
  /* R9: 저장값은 자기 키(hasOwnProperty)만 읽는다 — '__proto__'·'constructor'·'hasOwnProperty'
     같은 프로토타입 열쇠가 섞여도 진행·기록으로 새지 않게 */
  function own(o, k) { return !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k); }
  /* 키 순서와 무관한 비교용 문자열 — 정제 결과가 저장된 원본과 같은지(즉시 재저장 필요 여부) 판단 */
  function stableStr(v) {
    if (v === undefined) return 'null';
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(stableStr).join(',') + ']';
    return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + stableStr(v[k]); }).join(',') + '}';
  }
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
  function cleanSlot(v) {
    v = plainObj(v);
    var o = {}, sc = numOf(v.score), ac = numOf(v.accuracy);
    if (sc === sc) o.score = Math.min(SCORE_CAP, Math.max(0, sc));
    /* 점수 없는 등급은 버린다 — 0점 기록에는 등급을 남기지 않는다 */
    if (o.score > 0 && (v.grade === 'S' || v.grade === 'A' || v.grade === 'B' || v.grade === 'C')) o.grade = v.grade;
    if (ac === ac) o.accuracy = Math.max(0, Math.min(1, ac));
    return o;
  }
  function cleanMisses(v) {
    v = plainObj(v);
    var o = {}, ks = Object.keys(v);
    for (var i = 0; i < ks.length && i < 512; i++) {
      var k = ks[i];
      /* 코드표에 실제 있는 자기 키만 받는다 — '__proto__'·'constructor'·'hasOwnProperty'·
         'toString'·'valueOf' 같은 프로토타입 이름이 저장값에 끼어도 코드로 통과하지 않는다 */
      if (!own(D.codes, k) || !own(v, k)) continue;
      var n = capInt(v[k], MISS_CAP);
      if (n > 0) o[k] = n;
    }
    return o;
  }
  function blankSave() {
    return { version: SAVE_VERSION, level: 1, levelPicked: false,
      stageLv: { '1': 0, '2': 0 }, clearedLv: { '1': false, '2': false }, bestLv: { '1': {}, '2': {} },
      stage: 0, cleared: false, best: {},
      timeattack: {}, endless: {}, misses: {},
      /* R9: 단계별 누적 플레이 시간(ms) — 이어하기로 돌아와도 앞서 깬 스테이지의 걸린 시간까지 합친다 */
      elapsedLv: { '1': 0, '2': 0 }, updatedAt: '' };
  }
  var save = blankSave();
  var view = { w: 360, h: 640, dpr: 1, tall: true };
  var G = null;
  var lastTs = 0;
  var paused = false, helpPaused = false;
  var pausedDirty = false;
  var lastTitleTs = 0;
  var navAt = Date.now();      /* 마지막 화면 전환 시각 — Enter 연타 가드(전환 직후 420ms) */
  /* prefers-reduced-motion이면 타이틀·타임어택 시작 대기를 줄인다 */
  var RM = false;
  try { RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e0) {}

  function loadSave() {
    var raw = window.ArcadeSave.read(KEY, null);
    var rawStr = '';
    try { rawStr = localStorage.getItem(KEY) || ''; } catch (e0) { rawStr = ''; }
    /* 저장값이 없거나(기록 지우기) 읽었을 때는 빈 상태에서 다시 시작한다 —
       지운 직후에도 화면이 옛 진행·난이도를 들고 있지 않도록 */
    save = blankSave();
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      save.levelPicked = own(raw, 'levelPicked') && raw.levelPicked === true; /* 손상된 문자열·숫자 truthy는 인정하지 않는다 */
      save.level = (save.levelPicked && own(raw, 'level') && raw.level === 2) ? 2 : 1;
      var slMax = D.stages.length;
      var slRaw = own(raw, 'stageLv') && raw.stageLv && typeof raw.stageLv === 'object' && !Array.isArray(raw.stageLv) ? raw.stageLv : null;
      if (slRaw) {
        /* v2 — 단계별 진행·기록 */
        ['1', '2'].forEach(function (k) {
          save.stageLv[k] = clamp(capInt(own(slRaw, k) ? slRaw[k] : 0, slMax), 0, slMax);
          save.clearedLv[k] = !!(own(raw, 'clearedLv') && raw.clearedLv && typeof raw.clearedLv === 'object' && own(raw.clearedLv, k) && raw.clearedLv[k] === true);
          var blRaw = own(raw, 'bestLv') && raw.bestLv && typeof raw.bestLv === 'object' && !Array.isArray(raw.bestLv) ? raw.bestLv : null;
          save.bestLv[k] = cleanSlot(blRaw && own(blRaw, k) ? blRaw[k] : null);
        });
      } else {
        /* v1 이전 — 평면 stage·cleared·best를 골라 둔 단계 자리로 옮긴다 */
        var k0 = (save.levelPicked && save.level === 2) ? '2' : '1';
        save.stageLv[k0] = clamp(capInt(own(raw, 'stage') ? raw.stage : 0, slMax), 0, slMax);
        save.clearedLv[k0] = own(raw, 'cleared') && raw.cleared === true;
        save.bestLv[k0] = cleanSlot(own(raw, 'best') ? raw.best : null);
      }
      save.timeattack = cleanSlot(own(raw, 'timeattack') ? raw.timeattack : null);
      save.endless = cleanSlot(own(raw, 'endless') ? raw.endless : null);
      save.misses = cleanMisses(own(raw, 'misses') ? raw.misses : null);
      /* R9: 단계별 누적 걸린 시간 — 0..6시간 정수만 */
      var elRaw = own(raw, 'elapsedLv') && raw.elapsedLv && typeof raw.elapsedLv === 'object' && !Array.isArray(raw.elapsedLv) ? raw.elapsedLv : null;
      ['1', '2'].forEach(function (k) { save.elapsedLv[k] = elRaw ? capInt(own(elRaw, k) ? elRaw[k] : 0, ELAPSED_CAP) : 0; });
      /* 마지막 저장 시각은 ISO 형식만 — 손상된 숫자·태그 문자열이 그대로 남지 않게 */
      save.updatedAt = (own(raw, 'updatedAt') && typeof raw.updatedAt === 'string' && raw.updatedAt.length <= 40 &&
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/.test(raw.updatedAt)) ? raw.updatedAt : '';
    }
    syncSaveSummary();
    /* R9: 정제 결과가 저장된 원본과 다르면(상한 넘은 점수·프로토타입 열쇠·낡은 v1 형식·깨진 JSON)
       바로 다시 써 둔다 — 화면만 정리되고 저장·허브 요약에는 손상값이 남던 것.
       정상 저장은 키 순서와 무관하게 같으므로 다시 쓰지 않는다(updatedAt 유지) */
    if (rawStr && (raw === null || typeof raw !== 'object' || Array.isArray(raw) || stableStr(raw) !== stableStr(save))) writeSave();
  }
  function writeSave() {
    save.version = SAVE_VERSION;
    save.updatedAt = window.ArcadeSave.nowIso();
    syncSaveSummary();
    window.ArcadeSave.write(KEY, save);
  }

  /* ------------------------------------------------------- 난이도 1단계 / 2단계
     기본은 1단계(쉬움). 칩을 눌러 2단계를 직접 고른 기기만 2단계로 열린다
     (중1 1·2단원과 같은 규칙). 1단계는 data.js의 쉬운 문항 · 1.5배 제한 시간 ·
     수정 하나 더로 시작하고, 2단계는 기존 문항·속도 그대로다. */
  var level = (save.levelPicked && save.level === 2) ? 2 : 1;
  function stages() { return D.stagesFor ? D.stagesFor(level) : D.stages; }
  function levelInfo() {
    return D.levelInfo ? D.levelInfo(level) : (level === 1 ? { name: '1단계', tag: '쉬움' } : { name: '2단계', tag: '도전' });
  }
  function easyK() { return level === 1 ? 1 : 0; }
  /* 지금 고른 단계의 진행·기록 — 1단계와 2단계는 따로 쌓인다 */
  function lvKey() { return level === 2 ? '2' : '1'; }
  function progStage() { return clamp(parseInt(save.stageLv[lvKey()], 10) || 0, 0, stages().length); }
  function progCleared() { return !!save.clearedLv[lvKey()]; }
  function curBest() { return save.bestLv[lvKey()] || {}; }
  /* 허브·이전 버전이 읽는 평면 요약 — 두 단계를 합쳐 남긴다 */
  function syncSaveSummary() {
    var b1 = save.bestLv['1'] || {}, b2 = save.bestLv['2'] || {};
    save.stage = Math.max(save.stageLv['1'] || 0, save.stageLv['2'] || 0);
    save.cleared = !!(save.clearedLv['1'] || save.clearedLv['2']);
    save.best = ((b2.score || 0) > (b1.score || 0)) ? b2 : b1;
  }
  function diffNoteText() {
    return easyK()
      ? '개념 확인 문항 · 한 문항 1.5배 시간 · 수정 +1'
      : '원래 문항 · 원래 제한 시간 · 빠른 손맛';
  }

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
  function normDeg(d) { d = d % 360; return d < 0 ? d + 360 : d; }
  function angDiff(a, b) {
    var d = Math.abs(normDeg(a) - normDeg(b));
    return d > 180 ? 360 - d : d;
  }
  function ptOf(a, r) { return [Math.cos(A.rad(a)) * r, Math.sin(A.rad(a)) * r]; }

  /* --------------------------------------------------------------- 화면 전환 */
  function show(name) {
    screen = name;
    navAt = Date.now();
    var list = document.querySelectorAll('.screen');
    for (var i = 0; i < list.length; i++) list[i].classList.toggle('on', list[i].getAttribute('data-screen') === name);
    document.body.classList.toggle('playing', name === 'play');
    /* 새 판(play)을 열 때도 FEVER 연출을 거둔다 — 피버 중에 '이 스테이지 처음부터'나
       다음 스테이지로 넘어가면 콤보 0·feverT 0인 새 판 위에 금색 피버 프레임(class fever)만
       남아, 다음 오답이나 콤보 3까지 피버가 아닌 화면이 계속되던 문제 */
    document.body.classList.remove('fever');
    /* 화면에 맞춰 배경음악 전환 — 제목·인트로는 잔잔하게, 플레이는 경쾌하게 */
    if (SFX.music) SFX.music(name);
    if (name !== 'play') {
      /* 화면을 옮기면 멈춤·안내 창과 직전 피드백/토스트·콤보 잔상이 따라오지 않게 정리 */
      paused = false; helpPaused = false;
      if (el.pause) el.pause.classList.remove('on');
      if (el.help) el.help.classList.remove('on');
      syncModalInert();
      if (el.stage_banner) el.stage_banner.classList.remove('on');
      hideFeed();
      if (el.toast) { clearTimeout(el.toast._t); el.toast.classList.remove('show'); el.toast.textContent = ''; }
      if (el.combo_pop) { el.combo_pop.classList.remove('show'); el.combo_pop.textContent = ''; }
      popQueue.length = 0; clearTimeout(popTimer); popTimer = 0;
    }
    if (name === 'play') {
      /* 새 판이 일시정지·도움말 상태를 물려받지 않게 시작할 때 한 번 풀어 준다 */
      paused = false; helpPaused = false;
      if (el.pause) el.pause.classList.remove('on');
      syncModalInert();
      pausedDirty = true;
      layout();
    }
    try { window.scrollTo(0, 0); } catch (e0) {}
  }

  /* ---------------------------------------------------------------- 일시정지
     교실에서 잠깐 멈춰야 할 때 — ✕ · Esc · 다른 앱으로 전환(탭 숨김)에서 연다.
     멈추는 동안 미션 제한 시간·타임어택 시계·연출 타이머가 모두 멈춘다. */
  function pauseMeta() {
    if (!S || !el.pause_meta) return;
    var st = curStage();
    var label = mode === 'campaign' ? st.badge + ' ' + st.name
      : (mode === 'timeattack' ? '⏱ 60초 타임어택' : '∞ 무한 작도');
    var bits = [label, '점수 ' + S.score];
    if (mode === 'campaign') bits.push('결정 ' + S.kills + '/' + (st.goal.kills || 9));
    else if (mode === 'timeattack') bits.push('남은 시간 ' + Math.ceil(S.timeLeft) + '초');
    else bits.push('수정 ' + Math.max(0, S.energy) + '/' + S.maxEnergy);
    el.pause_meta.textContent = bits.join(' · ');
  }
  function focusEl(e) { if (!e) return; try { e.focus({ preventScroll: true }); } catch (err) { try { e.focus(); } catch (e2) {} } }
  function blurActive(within) {
    var ae = document.activeElement;
    if (ae && ae !== document.body && ae.blur && (!within || within.contains(ae))) { try { ae.blur(); } catch (e) {} }
  }
  /* 모달(도움말·일시정지)이 떠 있을 때 Tab 포커스가 그 안에서만 돌게 한다.
     예전에는 Tab이 뒤 화면의 도구 칩·HUD 버튼으로 빠져나가, 포커스가 칩에 간 채
     Enter를 누르면 일시정지·도움말 중인데도 답이 제출돼 판정·점수가 바뀌었다. */
  function trapTab(container, e) {
    if (!container) return;
    var all = container.querySelectorAll('button, a[href], input, select, textarea, [tabindex]');
    var list = [];
    for (var i = 0; i < all.length; i++) {
      var n = all[i];
      if (n.disabled || n.getAttribute('tabindex') === '-1') continue;
      if (!n.getClientRects().length) continue;
      list.push(n);
    }
    if (!list.length) return;
    var cur = list.indexOf(document.activeElement);
    e.preventDefault();
    var next = e.shiftKey ? (cur <= 0 ? list.length - 1 : cur - 1) : (cur < 0 || cur === list.length - 1 ? 0 : cur + 1);
    focusEl(list[next]);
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
    focusEl(target);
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
  function setPaused(on, silent) {
    if (!S || screen !== 'play' || !el.pause) return;
    if (on) {
      if (paused) return;
      if (!silent) pauseReturnFocus = document.activeElement;
      pauseMeta();
      /* 멈춤 버튼 이름은 모드에 맞게 — 타임어택·무한은 '스테이지'가 없다 */
      if (el.btn_pause_restart) el.btn_pause_restart.textContent = mode === 'campaign' ? '이 스테이지 처음부터' : '처음부터 다시';
      el.pause.classList.add('on');
      paused = true;
      S.drag = false; S.dragId = null;
      syncModalInert();
      if (SFX.pauseMusic) SFX.pauseMusic(true);
      if (!silent) SFX.play('click');
      pausedDirty = true;
      if (!silent) focusEl(el.btn_pause_resume);
    } else {
      if (!paused) return;
      paused = false;
      el.pause.classList.remove('on');
      syncModalInert();
      blurActive(el.pause);
      var back = pauseReturnFocus; pauseReturnFocus = null;
      restoreFocusToGame(back);
      if (SFX.pauseMusic) SFX.pauseMusic(false);
      lastTs = 0;            /* 멈춘 시간이 dt로 넘어오지 않게 */
    }
  }
  function openHelp() {
    if (el.help.classList.contains('on')) return;
    helpReturnFocus = document.activeElement;
    if (screen === 'play' && S && !paused) { helpPaused = true; setPaused(true); }
    el.help.classList.add('on');
    syncModalInert();
    SFX.play('click');
    focusEl(el.btn_help_close);
  }
  function closeHelp() {
    if (!el.help.classList.contains('on')) return;
    el.help.classList.remove('on');
    blurActive(el.help);
    SFX.play('click');
    if (helpPaused) { helpPaused = false; helpReturnFocus = null; setPaused(false); }
    else {
      syncModalInert();
      var back = helpReturnFocus; helpReturnFocus = null;
      restoreFocus(back);
    }
  }
  /* '이 스테이지 처음부터' — 버린 판의 시도는 리포트 집계에서 빼 준다.
     (누적 점수·오개념 진단은 그대로 이어 간다. 정답률만 실제로 센 판으로 남긴다) */
  function dropStageStats() {
    if (!S || !S.stageStats || !run) return;
    var s = S.stageStats;
    run.attempts = Math.max(0, run.attempts - s.attempts);
    run.correct = Math.max(0, run.correct - s.correct);
    run.firstTry = Math.max(0, run.firstTry - s.firstTry);
    run.total = Math.max(0, run.total - s.total);
  }

  function restartStage() {
    if (!S) { show('title'); return; }
    var idx = S.stageIdx, m = S.mode;
    setPaused(false);
    if (m === 'campaign') {
      dropStageStats();
      /* 버린 시도의 최고 콤보·수정 수리·걸린 시간은 리포트 집계에서 빼 준다(점수는 carry로 되돌아간다) */
      if (run && run.stageBase) { run.maxCombo = run.stageBase.maxCombo; run.repairs = run.stageBase.repairs; run.gameMs = run.stageBase.gameMs || 0; }
      startStage(idx);
    } else newRun(m, 0);
  }

  function hideFeed() {
    if (!el.feed) return;
    el.feed.className = 'feed';
    el.feed.innerHTML = '';
  }
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.toast.classList.remove('show'); }, 2400);
  }
  /* 콤보 팝은 한 자리에서만 뜬다 — 같은 순간에 두 문구가 오면(피버 + 결계 파괴)
     나중 것이 앞 것을 덮어써 한쪽이 사라지므로, 짧게 줄 세워 차례로 보여 준다. */
  var popQueue = [], popTimer = 0;
  function comboPop(txt) {
    if (popTimer) { if (popQueue[popQueue.length - 1] !== txt) popQueue.push(txt); return; }
    el.combo_pop.textContent = txt;
    el.combo_pop.classList.remove('show');
    void el.combo_pop.offsetWidth;
    el.combo_pop.classList.add('show');
    popTimer = setTimeout(function () {
      popTimer = 0;
      var next = popQueue.shift();
      if (next !== undefined && screen === 'play') comboPop(next);
    }, 680);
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

  function computeG(w, h) {
    var padX = w * 0.04, padY = h * 0.035;
    var availW = w - padX * 2, availH = h - padY * 2;
    var pw, ph;
    if (w / h > 1.05) {
      ph = availH;
      pw = Math.min(availW, ph * 1.06);
    } else {
      pw = availW;
      ph = Math.min(availH, pw * 1.22);
    }
    pw = Math.max(160, Math.round(pw));
    ph = Math.max(150, Math.round(ph));
    var px = Math.round((w - pw) / 2), py = Math.round((h - ph) / 2);
    return {
      px: px, py: py, pw: pw, ph: ph,
      R: Math.min(pw, ph) * 0.43,
      cx: px + pw / 2, cy: py + ph / 2
    };
  }

  function layout() {
    /* 무대 높이는 '남는 공간'으로 계산한다 — 캔버스가 자기 높이를 밀어내지 않도록 */
    var shell = document.querySelector('.play-shell');
    var hudEl = document.querySelector('.hud');
    var headEl = document.querySelector('.play-head');
    var ctlEl = document.querySelector('.controls');
    var cw = Math.max(300, el.cabinet.clientWidth || 360);
    var shellH = shell ? shell.clientHeight : 0;
    if (shellH < 200) shellH = window.innerHeight - 20;
    var vw = window.innerWidth, vh = window.innerHeight;
    /* v12 모바일 풀블리드: 600px 이하 세로 화면에서는 캔버스가 좌우 여백·흰 액자
       없이 화면 폭을 그대로 꽉 채우고, 높이는 cabinet의 남은 세로 공간을 모두
       쓴다. 종전 9:16 고정은 360×640에서 폭 258px(71.7%)로 줄고 390×844에서도
       좌우 9.5px+흰 링 5px이 남았다. HUD·프롬프트·하단 버튼만 좌우 6px씩
       안쪽으로 들여 가장자리 버튼이 화면 끝에 붙지 않게 한다.
       768 태블릿·PC 와이드 레이아웃은 그대로다(park.css 풀블리드 규칙과 같은 기준). */
    var fullBleed = vw <= 600 && vh >= vw;
    /* 풀블리드에서는 흰 링(9px×2) 예산이 사라지고 .stage gap(3px×3)+hud margin 4px만
       남는다. 그 밖의 화면은 종전 26px 예산(테두리·간격·여유)을 유지한다. */
    var used = (hudEl ? hudEl.offsetHeight : 44) + (headEl ? headEl.offsetHeight : 46) +
      (ctlEl ? ctlEl.offsetHeight : 18) + (fullBleed ? 14 : 26);
    /* 가로로 눕힌 작은 화면(740×420·844×390·667×375 등)은 0.5625 세로 틀에 가두지 않고 캔버스를 넓게 쓴다.
       667×375처럼 남은 높이가 220px도 안 되는 화면은 하한을 낮춰 캔버스가 도구 칩을 덮지 않게 한다.
       [R7] 568×320처럼 폭 640 미만의 아주 낮은 가로 폰도 wideLand로 본다 — 종전에는 0.5625 세로 틀에
       하한 220px이 걸려 240×220 캔버스가 남은 자리(175px)를 넘어 프롬프트·도구 칩 위로 22px 넘쳐 겹쳤다. */
    var wideLand = (vw >= 640 && vw > vh * 1.3) || (vh <= 360 && vw > vh * 1.3);
    var ch = Math.max(wideLand ? 160 : 220, shellH - used);
    var asp, w, h;
    if (fullBleed) {
      /* 문항이 바뀌어 프롬프트가 2줄이 돼도 캔버스가 칩을 덮지 않게 남은 cabinet 높이로
         한 번 더 막는다(레이아웃 전에 높이를 재면 flex가 이미 남은 공간을 계상한다). */
      if (el.cabinet && el.cabinet.clientHeight >= 160) ch = Math.min(ch, el.cabinet.clientHeight);
      w = Math.max(200, Math.floor(cw));
      h = Math.max(180, Math.floor(ch));
      asp = w / h;
    } else {
      if (vw >= 1024) asp = clamp(cw / ch, 1.30, 1.72);
      else if (wideLand) asp = clamp(cw / ch, 1.30, 1.90);
      else if (vw >= 768) asp = (cw / ch > 1.15) ? clamp(cw / ch, 1.45, 1.72) : 0.80;
      else asp = 0.5625;
      w = Math.min(cw, vw - 8); h = w / asp;
      if (h > ch) { h = ch; w = h * asp; }
      /* 가로로 눕힌 폰처럼 세로가 짧으면 300px 하한이 캔버스를 밀어내 프롬프트·칩을 덮는다 —
         남은 높이(ch) 안에서만 키우고 하한도 남은 높이를 넘지 않게 */
      var minH = Math.min(300, Math.max(120, Math.floor(ch)));
      w = Math.max(240, Math.round(w)); h = Math.max(minH, Math.round(h));
      if (h > ch && ch >= 120) { h = Math.floor(ch); w = Math.max(200, Math.round(h * asp)); }
      if (w > cw) { w = Math.round(cw); h = Math.max(120, Math.round(w / asp)); }
    }
    el.wrap.style.width = w + 'px';
    el.wrap.style.height = h + 'px';
    el.wrap.style.maxWidth = '100%';
    /* 풀블리드일 때만 HUD·프롬프트·하단 조작부를 캔버스 폭에서 좌우 6px씩 들인다.
       그 밖의 화면(태블릿·PC·가로 휴대폰)에서는 종전처럼 100% 폭을 쓴다. */
    var chromeW = fullBleed ? Math.max(0, w - 12) : '';
    var hudBox = document.querySelector('.stage .hud');
    var headBox = document.querySelector('.stage .play-head');
    var ctlBox = document.getElementById('controls');
    if (hudBox) hudBox.style.width = chromeW === '' ? '' : chromeW + 'px';
    if (headBox) headBox.style.width = chromeW === '' ? '' : chromeW + 'px';
    if (ctlBox) ctlBox.style.width = chromeW === '' ? '' : chromeW + 'px';

    var dpr = Math.min(2, window.devicePixelRatio || 1);
    /* 고해상도 기기에서 캔버스 픽셀 수가 지나치게 커지지 않게 상한(약 1.3M px) —
       소프트웨어 래스터화 환경(교실 태블릿·웹뷰)에서도 프레임을 지킨다 */
    var PX_CAP = 1300000;
    if (w * h * dpr * dpr > PX_CAP) dpr = Math.sqrt(PX_CAP / (w * h));
    el.cv.width = Math.round(w * dpr);
    el.cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view.w = w; view.h = h; view.dpr = dpr; view.tall = asp < 0.95; view.full = fullBleed;
    if (screen === 'play') pausedDirty = true;

    G = computeG(w, h);
    if (A.buildStatic) A.buildStatic(G, view);
    else if (A.buildPanelBg) A.buildPanelBg(G, view.tall);
    if (tctx) sizeTitle();
  }

  /* ------------------------------------------------------------------ 시작 */
  function newRun(m, stageIdx) {
    mode = m;
    /* R9: 이어하기·스테이지 선택으로 진행 중 스테이지에 들어가면 앞서 깬 스테이지들의
       누적 시간(elapsedLv)을 물려받는다 — 리포트 '걸린 시간'이 이어하기 이후만 세어졌다.
       ①부터 새로 시작하는 판은 0에서 새로 세고, 완주한 뒤 스테이지를 골라 여는 단독 판은
       앞 여정 시간을 물려받지도 elapsedLv를 덮어쓰지도 않는다 */
    var si0 = stageIdx || 0, priorMs = 0, priorOn = true;
    if (m === 'campaign') {
      if (si0 === 0) save.elapsedLv[lvKey()] = 0;
      else if (!progCleared()) priorMs = capInt(save.elapsedLv[lvKey()], ELAPSED_CAP);
      else priorOn = false;
    }
    run = {
      mode: m, startAt: Date.now(), elapsedMs: 0, gameMs: 0, priorMs: priorMs, priorOn: priorOn,
      stages: [], misses: {}, attempts: 0, correct: 0, firstTry: 0, total: 0, cleared: false,
      maxCombo: 0, repairs: 0, pool: null
    };
    startStage(si0);
  }

  /* 타임어택·무한 작도는 다섯 스테이지의 미션을 섞어 낸다 (한 스테이지 9문항만 돌던 문제) */
  function missionPool() {
    if (mode === 'campaign') return curStage().missions.slice();
    if (!run.pool) {
      var all = [];
      stages().forEach(function (s) { all = all.concat(s.missions); });
      run.pool = all;
    }
    return run.pool.slice();
  }

  function startStage(idx) {
    var st = stages()[idx];
    var energy = mode === 'campaign' ? (easyK() ? 7 : 6) : (easyK() ? 4 : 3);
    S = {
      mode: mode,
      stageIdx: mode === 'campaign' ? idx : 0,
      phase: 'run',
      t: 0, seq: 0,
      timeLeft: mode === 'timeattack' ? 60 : 0,
      /* 시작 배너(1.6초)가 걷힌 뒤에 첫 결정의 제한 시간·60초 시계를 시작한다 —
         배너를 읽는 동안 시간이 빠지면 출발부터 손해를 본다 */
      grace: RM ? 0.95 : 1.6,
      energy: energy, maxEnergy: energy,
      score: (mode === 'campaign' && run && run.carry) ? run.carry : 0,
      combo: 0, maxCombo: 0, feverT: 0, kills: 0,
      aim: 90,
      drag: false, dragId: null, dragX: 0, dragY: 0, moved: 0,
      mis: null, queue: [], lastCode: '', gap: 0.5, pendingClear: false,
      hint: null, whiffs: 0, lastSec: 99, graceHinted: false,
      shards: [], rings: [], texts: [], beams: [],
      flash: 0, flashColor: '#ffd166', shake: 0, hpFx: 0,
      boss: null, demo: null,
      stageStats: { attempts: 0, correct: 0, firstTry: 0, total: 0, misses: {} }
    };
    if (mode === 'campaign' && st.boss) {
      S.boss = { cores: st.boss, maxCores: st.boss, shield: 3, maxShield: 3, flash: 0, t: 0 };
      setTimeout(function () { SFX.play('bossSpawn'); }, 320);
    }
    /* '이 스테이지 처음부터'로 버리는 시도가 리포트의 최고 콤보·수리 횟수·걸린 시간을
       그대로 남기지 않게, 스테이지 시작 시점의 값을 찍어 둔다 */
    if (mode === 'campaign' && run) run.stageBase = { maxCombo: run.maxCombo || 0, repairs: run.repairs || 0, gameMs: run.gameMs || 0 };
    var pool0 = missionPool();
    if (pool0.length) S.queue = shuffle(pool0);
    layout();
    show('play');
    syncHud(); syncSide();
    nextMission();
    showBanner();
    SFX.play('start');
  }

  /* ------------------------------------------------------------ 스테이지 배너 */
  function showBanner() {
    if (!el.stage_banner) return;
    var st = curStage();
    var badge = mode === 'campaign' ? st.badge : (mode === 'timeattack' ? '⏱' : '∞');
    var name = mode === 'campaign' ? st.name : (mode === 'timeattack' ? '60초 타임어택' : '무한 작도');
    el.stage_banner.innerHTML = '<b>' + esc(badge) + '</b><span>' + esc(name) + '</span>';
    /* 배너는 시작 유예(grace)와 함께 걷힌다 — 예전에는 1.9~2.0초 남아 제한 시간이
       흐르기 시작한 첫 결정 위를 0.4초 더 덮고 있었다(감소된 동작에서는 1초). */
    var ms = RM ? 950 : 1600;
    el.stage_banner.style.animationDuration = Math.max(0.4, ms / 1000 - 0.06) + 's';
    el.stage_banner.classList.remove('on');
    void el.stage_banner.offsetWidth;
    el.stage_banner.classList.add('on');
    clearTimeout(showBanner._t);
    showBanner._t = setTimeout(function () { el.stage_banner.classList.remove('on'); }, ms);
  }

  /* ---------------------------------------------------------------- 미션 */
  function curStage() { var L = stages(); return L[S ? S.stageIdx : 0] || L[0]; }

  /* 1단계는 도형과 각도 표시를 충분히 보고 답하도록 제한 시간을 늘리고
     스테이지가 진행될수록 줄어드는 폭도 절반으로 줄인다(data.js의 clock 이 1.5배). */
  function clockFor() {
    var st = curStage();
    var base = st.clock || 9;
    var ramp = easyK() ? 0.07 : 0.14;
    if (mode !== 'campaign') {
      /* 여러 스테이지 미션을 섞으므로 제한 시간은 다섯 스테이지의 평균으로 */
      base = ((9.5 + 9 + 10 + 9 + 9.5) / 5) * (easyK() ? 1.5 : 1);
    }
    if (mode === 'campaign') return Math.max(easyK() ? 9 : 4.8, base - Math.min(easyK() ? 1.4 : 2.4, S.kills * ramp));
    /* 무한 작도의 속도 상승은 게임 시간(S.t)으로 잰다 — 벽시계(run.startAt)를 쓰면
       일시정지·탭 숨김으로 멈춰 둔 시간까지 흘러, 돌아왔을 때 제한 시간이 몰래 줄어든다 */
    var elapsed = (S && typeof S.t === 'number') ? S.t : 0;
    return Math.max(easyK() ? 7 : 4.2, base * (mode === 'endless' ? Math.max(easyK() ? 0.72 : 0.60, 1 - elapsed / 190) : 0.9) - Math.min(1.8, S.kills * (easyK() ? 0.035 : 0.07)));
  }


  /* 같은 문항을 숫자·순서만 바꾼 변형으로 다시 낸다(암기 방지·약점 재출제) */
  function variantOf(m) {
    var out = Object.assign({}, m, { _retry: true });
    if (m.scene) out.scene = Object.assign({}, m.scene);
    if (m.scene && m.scene.t === 'triangle' && Array.isArray(m.scene.lens) &&
        m.scene.lens.every(function (v) { return typeof v === 'number'; })) {
      var f = [0.5, 2, 3][Math.floor(Math.random() * 3)];
      var lens = shuffle(m.scene.lens.map(function (v) { return v * f; }));
      out.scene.lens = lens;
      out.ask = '세 막대 <b>' + lens.join(', ') + '</b>로 삼각형이 만들어지는가?';
    } else if (m.scene && m.scene.t === 'congruence' && Array.isArray(m.scene.lens) && m.scene.lens.length) {
      var f2 = [0.5, 2][Math.floor(Math.random() * 2)];
      out.scene.lens = m.scene.lens.map(function (v) { return v * f2; });
      out.ask = m.ask.replace(/(\d+(?:\.\d+)?)(°)?/g, function (all, n, deg) {
        return deg ? all : String(parseFloat(n) * f2);
      });
    }
    return out;
  }
  function requeueVariant(m) {
    if (!S || m._retry) return;
    var at = Math.min(S.queue.length, 2 + Math.floor(Math.random() * 2));
    S.queue.splice(at, 0, variantOf(m));
  }
  function constructNeed(m) {
    return (m.kind === 'pick' && m.scene && (m.scene.t === 'triangle' || m.scene.t === 'congruence')) ? 3 : 0;
  }
  function advanceConstruct() {
    var mis = S && S.mis;
    if (!mis || !mis.construct || mis.construct.step >= mis.construct.need || mis.res) return false;
    mis.construct.step++;
    SFX.play('lock');
    ringCenter(0.35, '#7fe3c4');
    var steps = mis.scene.t === 'triangle'
      ? ['가장 긴 막대를 짚었어요', '나머지 두 막대의 합을 떠올려요', '두 길이를 비교해 판정하세요']
      : ['같은 눈금끼리 짚었어요', '같은 호끼리 짚었어요', '끼인각인지 확인해 판정하세요'];
    renderFeed('good', '작도 확인 ' + mis.construct.step + '/' + mis.construct.need, steps[mis.construct.step - 1]);
    renderChips();
    return true;
  }

  function nextMission() {
    if (!S || S.phase !== 'run') return;
    if (S.queue.length === 0) S.queue = mode === 'campaign' ? shuffle(curStage().missions.slice()) : shuffle(missionPool());
    var m = S.queue.shift();
    if (m.code && m.code === S.lastCode && S.queue.length > 1) {
      var alt = null;
      for (var i = 0; i < S.queue.length; i++) if (S.queue[i].code !== S.lastCode) { alt = S.queue.splice(i, 1)[0]; break; }
      if (alt) { S.queue.push(m); m = alt; }
    }
    S.lastCode = m.code || '';

    var mis = {
      m: m, kind: m.kind, code: m.code || null,
      lockMax: clockFor(), lockT: 0,
      crystals: [], opts: [], scene: m.scene || null,
      res: false, wrong: false, chosen: -1, snapped: -1, retried: false, logged: null, age: 0,
      construct: constructNeed(m) ? { step: 0, need: constructNeed(m) } : null
    };
    mis.lockT = mis.lockMax;

    if (m.kind === 'aim') {
      /* 정답이 항상 첫 번째·청록·가장 멀던 패턴 제거: 순서·색·거리·위상을 문항마다 섞고
         거리는 한 문항 안에서는 모두 같게 둔다 */
      var commonR = 0.58 + Math.random() * 0.18;
      var roses = shuffle((m.crystals || []).map(function (_, i) { return i % 2 === 1; }));
      mis.crystals = shuffle((m.crystals || []).map(function (c, i) {
        return { a: c.a, r: commonR, code: c.code, i: i, hit: false, rose: roses[i], phase: Math.random() * 6.28 };
      }));
    } else {
      mis.opts = shuffle((m.opts || []).map(function (o, i) { return { t: o.t, ok: !!o.ok, code: o.code || null, i: i }; }));
    }
    /* 낸 문항 수 — '첫 시도 정답 n/m'의 분모. 오답·시간 초과로 끝난 문항도 여기 들어간다 */
    if (S.stageStats) S.stageStats.total++;
    if (run) run.total++;
    S.mis = mis;
    S.hint = null;
    S.whiffs = 0;
    S.demo = null;
    /* 반격 시계가 직전 문항의 피드백 사이에 임계를 넘었으면 새 문항에서 0부터 —
       문항을 읽기도 전에 반격으로 시간이 깎이지 않게 */
    if (S.boss) {
      var bossAtk = S.boss.cores >= 3 ? 14 : (S.boss.cores === 2 ? 11 : 8);
      if (S.boss.t >= bossAtk) S.boss.t = 0;
    }
    renderChips();
    renderFeed(null);
    setPrompt();
    syncHud();
    syncSide();
    SFX.play('ping');
  }

  /* ---------------------------------------------------------------- 판정 */
  /* 크리스탈에 ‘딱 붙는’ 각도 폭 — 예전 5.6°는 화면에 보이는 크리스탈(가로 0.30R)의
     절반에도 못 미쳤다. 360px 폰에서 0.62R 자리 크리스탈의 보이는 반폭은 약 13.6°인데
     판정은 5.6°(약 8.6px)라, 결정 몸통 가운데를 탭해도 빗나감(−20)이 났다.
     그림의 가로 반지름(0.15R)이 화면에서 차지하는 각도를 그대로 판정·스냅 폭으로 쓴다. */
  function snapThr(c) {
    if (!G || !c) return 5.6;
    return Math.max(5.6, Math.atan2(G.R * 0.155, c.r * G.R) * 180 / Math.PI);
  }
  function crystalUnder(deg) {
    var mis = S && S.mis;
    if (!mis || mis.kind !== 'aim') return null;
    var best = null, bs = 1e9;
    for (var i = 0; i < mis.crystals.length; i++) {
      var c = mis.crystals[i];
      if (c.hit) continue;
      var thr = snapThr(c), d = angDiff(deg, c.a);
      if (d < thr && d / thr < bs) { bs = d / thr; best = c; }
    }
    return best;
  }

  function snapAngle(deg) {
    var c = crystalUnder(deg);
    return c ? { a: c.a, c: c } : { a: deg, c: null };
  }

  /* 시작 배너(유예)가 떠 있는 동안 누른 입력은 판정하지 않되(오발사 −20·오답 방지),
     아무 반응이 없는 것처럼 보이지 않게 한 번만 알려 준다 */
  function graceHint(what) {
    if (!S || S.graceHinted) return;
    S.graceHinted = true;
    toast('곧 시작해요 — 배너가 걷힌 뒤에 ' + what + '할 수 있어요');
  }

  /* ---------------------------------------------------------------- 발사 */
  function fire() {
    if (!S || screen !== 'play' || S.phase !== 'run' || !S.mis) return;
    /* 시작 배너(유예)가 떠 있는 동안의 탭·Enter는 발사가 아니다 — 오발사 −20점·빗나감으로
       첫 문항을 잃지 않게. 칩 문항의 '작도 확인' 탭은 유예 중에도 받는다 */
    if (S.grace > 0) { graceHint('발사'); return; }
    var mis = S.mis;
    if (mis.kind !== 'aim' || mis.res) return;
    var c = crystalUnder(S.aim);
    SFX.play('fire');
    S.beams.push({ a: S.aim, life: 0.4, max: 0.4, hit: !!c });
    S.shake = Math.max(S.shake, c ? 3 : 2);
    if (!c) {
      S.whiffs++;
      S.combo = 0;
      S.score = Math.max(0, S.score - 20);
      SFX.play('whiff');
      addText(S.aim, 0.55, '빗나감 −20', '#7d8da6', 12);
      if (S.whiffs >= 2) {
        /* 정답 방향은 알려 주지 않는다 — 관계의 자리만 다시 보게 한다 */
        renderFeed('bad', '빈 곳을 쐈어요', '빛나는 각과 질문한 관계(맞꼭지각·동위각·엇각)의 자리를 다시 확인하세요.');
      }
      if (S.whiffs >= 3) { S.whiffs = 0; loseEnergy(); }
      syncHud();
      return;
    }
    if (c.code === null) {
      resolve(true, null, c);
    } else {
      resolve(false, c.code, c);
    }
  }

  function pickChip(i) {
    /* 일시정지·도움말 중에는 칩을 받지 않는다 — 배경으로 빠진 포커스의 Enter·Space가
       칩을 눌러 멈춘 판에 답이 제출되던 판정 구멍을 막는다 */
    if (!S || paused || S.phase !== 'run' || !S.mis || S.mis.kind !== 'pick' || S.mis.res) return;
    /* 시작 배너(유예) 동안의 칩 탭은 받지 않는다 — 빔 발사(fire)와 같은 규칙 */
    if (S.grace > 0) { graceHint('선택'); return; }
    var mis = S.mis;
    var o = mis.opts[i];
    if (!o || o.disabled) return;
    if (mis.construct && mis.construct.step < mis.construct.need) {
      renderFeed('bad', '먼저 작도 확인', '작도대를 탭해 표시를 세 번 짚은 뒤 칩을 고르세요. (키보드 C)');
      return;
    }
    mis.chosen = i;
    SFX.play('lock');
    if (o.ok) resolve(true, null, null, o);
    else resolve(false, o.code || mis.code, null, o);
  }

  /* -------------------------------------------------------------- 결과 처리 */
  /* 오개념 기록 — 한 문항 안에서 같은 코드를 두 번(재시도 오답 → 최종 오답) 세지 않는다 */
  function noteMiss(mis, code) {
    if (!code) return;
    mis.logged = mis.logged || {};
    if (mis.logged[code]) return;
    mis.logged[code] = true;
    if (run) run.misses[code] = (run.misses[code] || 0) + 1;
    if (S.stageStats) S.stageStats.misses[code] = (S.stageStats.misses[code] || 0) + 1;
  }

  function resolve(ok, code, crystal, opt) {
    var mis = S.mis;
    if (!mis || mis.res) return;
    /* 오답 1회차 — 정답을 공개하지 않고 한 번 더 기회를 준다(문항당 한 번, 시간 초과와 합쳐 한 번).
       재시도는 수정을 깎지 않고(최종 오답에서만 −1), 판정·정답률은 문항이 끝날 때 한 번만 센다 */
    if (!ok && !mis.retried) {
      mis.retried = true;
      mis.wrong = true;
      noteMiss(mis, code);
      S.combo = 0; document.body.classList.remove('fever'); S.feverT = 0;
      S.shake = 9; S.flash = 0.3; S.flashColor = '#ff8fa3';
      if (crystal) { crystal.hit = true; shatter(crystal, false); }
      if (opt) opt.disabled = true;
      SFX.play('wrong');
      var info1 = D.codes[code] || { label: '오답', note: '다시 확인해 보세요.' };
      renderFeed('bad', info1.label + ' — 한 번 더', info1.note);
      mis.lockT = Math.max(mis.lockT, mis.lockMax * 0.45);
      renderChips();
      syncHud(); syncSide();
      return;
    }
    mis.res = true;
    S.stageStats.attempts++; run.attempts++;

    if (ok) {
      S.stageStats.correct++; run.correct++;
      if (!mis.wrong) { S.stageStats.firstTry++; run.firstTry++; }
      S.combo++;
      S.maxCombo = Math.max(S.maxCombo, S.combo);
      if (run) run.maxCombo = Math.max(run.maxCombo || 0, S.maxCombo);
      S.kills++;
      var speed = clamp(mis.lockT / mis.lockMax, 0, 1);
      var mult = 1 + Math.min(S.combo, 5) * 0.15;
      if (S.feverT > 0) mult *= 1.5;
      var gain = Math.round((110 + 70 * speed) * mult);
      S.score += gain;

      if (crystal) {
        crystal.hit = true;
        shatter(crystal, true, gain);
        SFX.play('hit', { combo: S.combo });
      } else {
        /* 칩 정답 — 발광기에서 결계로 빔이 뻗는다 */
        S.beams.push({ a: S.aim, life: 0.45, max: 0.45, hit: true });
        addText(S.aim, 0.35, '+' + gain, '#0f7f6a', 14);
        SFX.play('hit', { combo: S.combo });
        if (mis.scene && (mis.scene.t === 'triangle' || mis.scene.t === 'congruence')) {
          S.demo = { t: 0, ok: true };
          setTimeout(function () { SFX.play('snap'); }, 180);
        }
        ringCenter(0.4, '#ffd166');
      }
      S.shake = 5; S.flash = 0.16; S.flashColor = '#c9ffef';
      if (S.combo > 0 && S.combo % 5 === 0) triggerFever();
      else if (S.combo >= 2) comboPop(S.combo + ' COMBO!');
      if (S.combo > 0 && S.combo % 5 === 0) SFX.play('milestone', { combo: S.combo });
      renderFeed('good', goodTitle(mis, crystal), goodNote(mis, crystal));
      bumpPill('pill-combo');

      if (S.boss) {
        S.boss.shield--;
        if (S.boss.shield <= 0) {
          S.boss.cores--; S.boss.shield = 3; S.boss.flash = 0.7;
          S.shake = 13; S.flash = 0.32; S.flashColor = '#ffd166';
          SFX.play('bossHit');
          comboPop(S.boss.cores > 0 ? '결계 파괴!' : '골렘 붕괴!');
          if (S.boss.cores <= 0) SFX.play('bossDown');
        }
      }
      var st = curStage();
      var done = S.boss ? (S.boss.cores <= 0) : (S.kills >= (st.goal.kills || 9));
      if (mode !== 'campaign') done = false;
      S.pendingClear = done;
      /* 1단계는 정답 문구를 읽을 시간을 조금 더 준다 */
      S.gap = mis.kind === 'pick' && S.demo ? 1.45 : (easyK() ? 0.85 : 0.48);
      renderChips(true);
      syncHud(); syncSide(); setPrompt();
      return;
    }

    /* 최종 오답 — 정답 공개·수정 −1·오개념 기록(문항당 한 번) */
    mis.wrong = true;
    noteMiss(mis, code);
    S.combo = 0;
    document.body.classList.remove('fever');
    S.feverT = 0;
    S.shake = 9; S.flash = 0.3; S.flashColor = '#ff8fa3';
    if (crystal) {
      shatter(crystal, false);
      S.hint = null;
    }
    if (mis.scene && (mis.scene.t === 'triangle' || mis.scene.t === 'congruence')) {
      S.demo = { t: 0, ok: false };
      setTimeout(function () { SFX.play('collapse'); }, 140);
    }
    SFX.play('wrong');
    var info = D.codes[code] || { label: code || '오답', note: '다시 한 번 확인해 보세요.' };
    renderFeed('bad', info.label, info.note);
    renderChips(true);
    requeueVariant(mis.m);
    if (S.boss) S.boss.shield = Math.min(S.boss.maxShield, S.boss.shield + 1);
    loseEnergy();
    if (!S || screen !== 'play') return;
    S.gap = mode === 'timeattack' ? 1.1 : (easyK() ? 3.6 : 3.2);
    syncHud(); syncSide(); setPrompt();
  }

  function loseEnergy() {
    if (!S) return;
    if (mode === 'timeattack') {
      /* 피드백을 읽는 gap 동안에도 60초가 흐르므로 추가 차감은 이중 처벌 — 하지 않는다 */
      return;
    }
    S.energy--;
    S.hpFx = 1;          /* syncHud 가 방금 잃은 하트에 lost 애니메이션을 붙인다 */
    if (S.energy <= 0) {
      if (mode === 'endless') { endRun(); return; }
      /* 이 스테이지에서 쓴 수리 횟수 — 스테이지 시작 시점(run.stageBase) 기준.
         버린 시도의 판정·정답률은 dropStageStats로 빼고, 수리 횟수는 리포트에 남긴다 */
      var usedRepairs = (run.repairs || 0) - (run.stageBase ? (run.stageBase.repairs || 0) : 0);
      if (usedRepairs >= 2) {
        /* 수리 무제한 제거: 세 번째 붕괴는 스테이지 재시작(점수 일부 차감) */
        toast('작도대 붕괴! 이 스테이지를 처음부터 다시 시작해요 (−300점)');
        run.carry = Math.max(0, S.score - 300);
        dropStageStats();
        /* 버린 시도의 최고 콤보·걸린 시간은 리포트 집계에서 빼 준다('이 스테이지 처음부터'와 같은 규칙) */
        if (run.stageBase) { run.maxCombo = run.stageBase.maxCombo || 0; run.gameMs = run.stageBase.gameMs || 0; }
        var idx = S.stageIdx;
        S.phase = 'clear';
        setTimeout(function () { if (screen === 'play' && S && S.phase === 'clear') startStage(idx); }, 650);
        return;
      }
      S.energy = 3;
      S.score = Math.max(0, S.score - 100);
      if (run) run.repairs = (run.repairs || 0) + 1;
      toast('수정 수리! 작도대가 다시 켜졌어요 (−100점)');
      ringCenter(0.5, '#8fd8ff');
      SFX.play('hurt');
    }
  }

  function timeout() {
    var mis = S.mis;
    if (!mis || mis.res) return;
    /* 시간 초과 첫 번째도 한 번 더 — 오답 재시도와 합쳐 문항당 한 번만 준다.
       재시도에는 수정을 깎지 않고, '첫 시도 정답'에도 넣지 않는다 */
    if (!mis.retried && mode !== 'timeattack') {
      mis.retried = true;
      mis.wrong = true;
      S.combo = 0; S.feverT = 0;
      document.body.classList.remove('fever');
      renderFeed('bad', '시간 초과 — 한 번 더', '정답은 아직 공개하지 않아요. 관계의 자리를 먼저 정하고 다시 조준·판정하세요.');
      mis.lockT = mis.lockMax * (easyK() ? 0.60 : 0.55);
      syncHud(); syncSide();
      return;
    }
    var sol = null;
    if (mis.kind === 'pick') {
      for (var i = 0; i < mis.opts.length; i++) if (mis.opts[i].ok) sol = mis.opts[i];
    } else {
      for (var j = 0; j < mis.crystals.length; j++) if (mis.crystals[j].code === null) sol = mis.crystals[j];
    }
    SFX.play('timeout');
    noteMiss(mis, 'timeout');
    S.stageStats.attempts++; run.attempts++;
    mis.res = true; mis.wrong = true;
    S.combo = 0; S.feverT = 0;
    document.body.classList.remove('fever');
    S.shake = 8; S.flash = 0.26; S.flashColor = '#ff8fa3';
    /* 타임어택은 피드백 간격이 1.1초라 '3초간'이라고 적으면 어긋난다 */
    renderFeed('bad', '시간 초과 — 결정이 닫혔다', mis.kind === 'pick'
      ? (mode === 'timeattack' ? '정답 칩을 잠깐 표시합니다.' : '정답 칩을 3초간 표시합니다.')
      : (mode === 'timeattack' ? '정답 방향을 잠깐 표시합니다.' : '정답 방향을 2초간 표시합니다.'));
    if (mis.kind === 'aim' && sol) { S.hint = { a: sol.a, t: 2.2 }; }
    else {
      for (var k = 0; k < mis.opts.length; k++) if (mis.opts[k].ok) mis.reveal = k;
      renderChips(true);
    }
    requeueVariant(mis.m);
    /* 도움말 — '최종 오답으로 수정을 잃으면 결계가 1칸 다시 차오릅니다'.
       최종 시간 초과도 수정을 잃는 최종 오답이라, 다시 틀린 경우(resolve)와
       똑같이 결계를 1칸 채운다(예전에는 오답에서만 차올랐다). */
    if (S.boss) S.boss.shield = Math.min(S.boss.maxShield, S.boss.shield + 1);
    loseEnergy();
    if (!S || screen !== 'play') return;
    S.gap = mode === 'timeattack' ? 1.1 : (easyK() ? 3.6 : 3.2);
    syncHud(); syncSide(); setPrompt();
  }

  function goodTitle(mis, crystal) {
    if (mis.kind === 'pick') {
      var o = null;
      for (var i = 0; i < mis.opts.length; i++) if (mis.opts[i].ok) o = mis.opts[i];
      return '정답 — ' + (o ? o.t : '');
    }
    /* 각 관계 문제는 조준한 '방향 각도' 숫자 대신 그 자리의 이름을 알려 준다 —
       각도 값(예: 50°의 엇각)과 조준 방향(155°)이 섞여 보이지 않도록 */
    var sc = mis.m.scene;
    if (sc && sc.t === 'cross') return '정답 — 맞꼭지각 자리';
    if (sc && sc.t === 'parallel' && typeof sc.phi === 'number' && sc.dirs) {
      var best = null, bd = 1e9;
      [['corresponding', '동위각 자리'], ['altInterior', '엇각 자리'], ['interiorRight', '동측내각 자리']].forEach(function (pair) {
        var dv = sc.dirs[pair[0]];
        if (typeof dv !== 'number') return;
        var dd = angDiff(crystal.a, dv);
        if (dd < bd) { bd = dd; best = pair[1]; }
      });
      if (best) return '정답 — ' + best;
    }
    return '정답 — ' + Math.round(crystal.a) + '° 방향';
  }
  function goodNote(mis, crystal) {
    if (mis.kind === 'pick') {
      var o = null;
      for (var i = 0; i < mis.opts.length; i++) if (mis.opts[i].ok) o = mis.opts[i];
      var m = mis.m;
      if (m.scene && m.scene.t === 'triangle') {
        /* 답이 아니라 세 막대가 정하는 사실을 적는다 */
        var lens = m.scene.lens || [];
        var nums = lens.filter(function (v) { return typeof v === 'number'; });
        if (nums.length < 3) {
          return '가장 긴 막대보다 나머지 두 막대의 길이의 합이 커야 삼각형이 만들어져요.';
        }
        var can = (function () {
          var s = nums.slice().sort(function (a, b) { return a - b; });
          return s[0] + s[1] > s[2];
        })();
        return can
          ? '가장 긴 막대 < 나머지 두 막대의 합 — 세 막대가 삼각형으로 붙었어요.'
          : '가장 긴 막대가 나머지 두 막대의 합보다 짧아야 삼각형이 돼요. 이 조합은 한 줄로 펴집니다.';
      }
      if (m.scene && m.scene.t === 'congruence') {
        if (m.code === 'congruence-parts') return '같은 표시(눈금·호)가 붙은 부분끼리 대응해요.';
        var parts = m.scene.parts || '';
        if (parts === 'SSA') return '두 변과 끼인각이 아니면 삼각형이 두 가지로 만들어질 수 있어 합동이라 말할 수 없어요.';
        if (parts === 'AAA') return '세 각만 같으면 크기만 다른 삼각형이 있어 합동이라 말할 수 없어요.';
        return '세 변·두 변과 끼인각·한 변과 양 끝각이 같으면 포개집니다.';
      }
      if (m.scene && m.scene.t === 'cross') {
        if (m.code === 'adjacent-sum') return '직선 위에서 한 변을 함께 쓰는 이웃한 두 각의 합은 180°예요 — 180° − 60° = 120°.';
        return '맞꼭지각은 두 직선이 만나 마주 보는 각 — 크기가 서로 같아요.';
      }
      if (m.scene && m.scene.t === 'tools') return (o && /자/.test(o.t) && !/컴퍼스/.test(o.t))
        ? '눈금 없는 자는 두 점을 곧게 잇는 선을 그을 때 써요.'
        : '컴퍼스는 길이나 각을 그대로 옮길 때 써요.';
      if (m.scene && m.scene.t === 'beam') return '직선은 양쪽으로, 반직선은 한쪽으로, 선분은 두 점 사이에서 끝나요.';
      if (m.scene && m.scene.t === 'angle') return (m.scene.a === 180)
        ? '직선처럼 곧게 펴진 각이 평각(180°)이에요.'
        : '90°보다 작으면 예각, 90°면 직각, 90°보다 크면 둔각이에요.';
      if (m.scene && m.scene.t === 'lines') return '두 직선이 90°로 만나면 수직이에요.';
      if (m.scene && m.scene.t === 'points') return m.scene.mid
        ? '선분의 한가운데를 똑같이 둘로 나누는 점이 중점이에요.'
        : '점이 움직인 자취가 선, 선이 움직인 자취가 면이에요.';
      if (m.scene && m.scene.t === 'parallel') {
        return m.scene.notParallel
          ? '평행하지 않은 두 직선에서는 동위각의 크기가 같지 않아요.'
          : '평행한 두 직선에서는 동위각·엇각의 크기가 같고, 동측내각은 합이 180°예요.';
      }
      return o ? o.t : '';
    }
    var sc = mis.m.scene;
    if (sc && sc.t === 'cross') return mis.m.code === 'adjacent-sum'
      ? '직선 위에서 한 변을 함께 쓰는 이웃한 두 각의 합은 180°예요 — 180° − 60° = 120°.'
      : '맞꼭지각은 마주 보는 각 — 크기가 같습니다.';
    if (sc && sc.t === 'parallel') {
      /* 동측내각을 조준한 경우(0~phi 구역)는 180° 보각 관계를 짚어 준다 */
      if (crystal && typeof sc.phi === 'number' && crystal.a > 0 && crystal.a < sc.phi) {
        return '동측내각은 같은 쪽 안쪽의 두 각 — 합이 180°예요. 180° − ' + sc.given + '° = ' + (180 - sc.given) + '°.';
      }
      return '평행한 두 직선에서는 동위각과 엇각이 같습니다.';
    }
    return '반직선의 방향은 시작점이 정합니다.';
  }

  /* ---------------------------------------------------------------- 피버 */
  function triggerFever() {
    S.feverT = 6.5;
    document.body.classList.add('fever');
    comboPop('FEVER ×1.5!');
    SFX.play('fever');
    for (var i = 0; i < 3; i++) ringCenter(0.3 + i * 0.3, '#ffd166');
  }

  /* ---------------------------------------------------------------- 효과 */
  function shatter(c, ok, gain) {
    var p = ptOf(c.a, c.r);
    var px = A.wx(G, p[0]), py = A.wy(G, p[1]);
    var colors = ok ? ['#7ef0d4', '#d6fff6', '#ffffff', '#8fd8ff'] : ['#ffb3c1', '#ffe0e6', '#ffffff'];
    var n = ok ? 26 : 16;
    for (var i = 0; i < n; i++) {
      var ang = rnd(0, Math.PI * 2), sp = rnd(0.3, 1) * G.R * 3.4;
      S.shards.push({
        x: px, y: py, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - G.R * 0.9,
        life: rnd(0.45, 0.95), max: 0.95, r: rnd(1.6, 4.2) * (G.R / 150),
        color: colors[Math.floor(Math.random() * colors.length)], rot: rnd(0, 6.28), vr: rnd(-9, 9)
      });
    }
    S.rings.push({ x: px, y: py, r0: G.R * 0.06, r1: G.R * 0.46, life: 0.55, max: 0.55, color: ok ? '#7ef0d4' : '#ff8fa3' });
    if (ok) {
      addText(c.a, c.r + 0.10, '+' + (gain || 100), '#0f7f6a', 14);
      S.rings.push({ x: px, y: py, r0: G.R * 0.1, r1: G.R * 0.7, life: 0.75, max: 0.75, color: '#ffd166' });
    }
  }

  function ringCenter(r, color) {
    S.rings.push({ x: G.cx, y: G.cy, r0: G.R * 0.05, r1: G.R * r, life: 0.6, max: 0.6, color: color || '#ffd166' });
  }

  function addText(a, r, txt, color, size) {
    var p = ptOf(a, r);
    S.texts.push({ x: A.wx(G, p[0]), y: A.wy(G, p[1]), txt: txt, color: color || '#0f7f6a', size: size || 13, life: 1.0, max: 1.0 });
  }

  /* ------------------------------------------------------------------ HUD */
  function bumpPill(id) {
    var p = $(id);
    if (!p) return;
    p.classList.remove('bump');
    void p.offsetWidth;
    p.classList.add('bump');
  }

  function syncHud() {
    if (!S) return;
    var st = curStage();
    var goal = S.mode === 'campaign' ? (st.goal.kills || 9) : S.kills;
    /* 수업 모드는 'n/9', 타임어택·무한은 목표가 없으니 'n개' */
    el.res_kills.textContent = S.mode === 'campaign' ? (S.kills + '/' + goal) : (S.kills + '개');
    el.res_combo.textContent = S.combo;
    el.hud_score.textContent = S.score;
    /* 하트(수정 에너지)는 작도·무한 작도 전용 — 타임어택은 시계로만 판정한다 */
    if (S.mode === 'timeattack') {
      el.hud_energy.innerHTML = '';
      el.hud_energy.style.display = 'none';
    } else {
      el.hud_energy.style.display = '';
      var hs = '';
      for (var i = 0; i < S.maxEnergy; i++) {
        hs += '<span class="h' + (i < S.energy ? '' : ' off') + (i === S.energy && S.hpFx > 0 ? ' lost' : '') + '">♥</span>';
      }
      el.hud_energy.innerHTML = hs;
    }
    var dots = '';
    for (var d = 0; d < stages().length; d++) {
      dots += '<span class="pdot' + (d < S.stageIdx ? ' done' : (d === S.stageIdx ? ' on' : '')) + '"></span>';
    }
    el.hud_dots.innerHTML = mode === 'campaign' ? dots : '';
    el.hud_badge.textContent = mode === 'campaign' ? st.badge : (mode === 'timeattack' ? '⏱' : '∞');
    el.hud_name.textContent = mode === 'campaign' ? st.name : (mode === 'timeattack' ? '60초 타임어택' : '무한 작도');
    if (el.hud_lv) {
      el.hud_lv.textContent = levelInfo().name;
      el.hud_lv.title = levelInfo().name + ' · ' + levelInfo().tag + ' — ' + diffNoteText();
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
      el.boss_hp.textContent = h + ' ' + S.boss.shield + '/3';
    } else {
      el.boss_tag.classList.remove('on');
    }
  }

  function syncSide() {
    if (!S) return;
    var st = curStage();
    el.side_guide_stage.textContent = levelInfo().name + ' · ' + (mode === 'campaign' ? st.badge + ' ' + st.name : (mode === 'timeattack' ? '⏱ 60초 타임어택' : '∞ 무한 작도'));
    var rows = (mode === 'campaign' ? st.guide : [
      ['직선', '양쪽으로 끝없이'],
      ['반직선 AB', 'A에서 B 쪽으로'],
      ['선분', '두 점 사이'],
      ['맞꼭지각', '마주 보는 각 · 크기 같음'],
      ['동위각', '평행하면 크기 같음']
    ]).slice(0, 6);
    el.side_guide.innerHTML = rows.map(function (g) {
      return '<div class="pk-f"><span>' + esc(g[0]) + '</span><b>' + esc(g[1]) + '</b></div>';
    }).join('');

    var goal = mode === 'campaign' ? (st.goal.kills || 9) : 45;
    var pct = clamp(S.kills / Math.max(1, goal), 0, 1);
    el.side_progress.innerHTML =
      '<div class="pk-prog-top"><b>' + S.kills + '</b><span>' + (mode === 'campaign' ? '/ ' + goal + ' 결정 파열' : '결정 파열') + '</span></div>' +
      '<div class="pk-dots">' + stages().map(function (s, i) {
        var c = i < S.stageIdx ? 'done' : (i === S.stageIdx ? 'on' : '');
        return '<i class="' + c + '"></i>';
      }).join('') + '</div>' +
      '<div class="pk-stat"><span>작도 진행</span><b>' + Math.round(pct * 100) + '<small>%</small></b></div>' +
      '<div class="pk-stat"><span>연속 정답</span><b>' + S.combo + '<small>연속</small></b></div>' +
      (S.boss ? '<div class="pk-stat"><span>결계</span><b>' + S.boss.cores + '<small>/' + S.boss.maxCores + '</small></b></div>' : '');
    /* '이번 판 기록' — 정답률도 리포트·인증 카드와 같은 판 전체(run) 기준으로 센다.
       예전에는 스테이지 통계(S.stageStats)만 보여 스테이지가 바뀔 때마다 0%에서 다시 쌓였다(R8) */
    /* R10: 아직 한 문항도 판정하지 않았을 때 '0%'로 보이지 않게 '—' — 첫 정답 뒤부터 비율을 보여 준다 */
    var accTxt = (run && run.attempts) ? (Math.round(run.correct / run.attempts * 100) + '<small>%</small>') : '—';
    var sideMaxCombo = Math.max((run && run.maxCombo) || 0, S.maxCombo || 0);
    el.side_run.innerHTML =
      '<div class="pk-kv"><span>정답률</span><b>' + accTxt + '</b></div>' +
      '<div class="pk-kv"><span>최고 콤보</span><b>' + sideMaxCombo + '</b></div>' +
      '<div class="pk-kv"><span>점수</span><b>' + S.score + '</b></div>' +
      '<div class="pk-kv"><span>' + (mode === 'timeattack' ? '남은 시간' : '남은 수정') + '</span><b>' + (mode === 'timeattack' ? Math.ceil(S.timeLeft) + '초' : S.energy + '/' + S.maxEnergy) + '</b></div>';

    var angleRows;
    if (st.id === 's3') angleRows = [['동위각', '같은 쪽 같은 위치'], ['엇각', '반대쪽 안쪽'], ['평행 조건', '동위각이 같으면'], ['평행하지 않으면', '동위각 다름']];
    else if (st.id === 's2') angleRows = [['맞꼭지각', '마주 보는 각'], ['이웃각', '합이 180°'], ['예각', '< 90°'], ['둔각', '90° ~ 180°']];
    else if (st.id === 's4') angleRows = [['삼각형 조건', '긴 변 < 합'], ['예) 2, 3, 4', '2+3 > 4 → 됨'], ['예) 2, 2, 5', '2+2 < 5 → 안 됨'], ['컴퍼스', '길이를 옮김']];
    else if (st.id === 's5') angleRows = [['대응', '같은 표시끼리'], ['끼인각', '두 변 사이인지 확인'], ['뒤집기', 'A↔E · B↔D · C↔F']];
    else angleRows = [['직선 AB', '양쪽으로 끝없이'], ['반직선 AB', 'A → B 방향'], ['선분 AB', 'A와 B 사이'], ['점', '크기가 없음']];
    el.side_angle.innerHTML = angleRows.map(function (g) {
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

  function setPrompt() {
    if (!S) return;
    var mis = S.mis;
    if (!mis) {
      el.prompt.innerHTML = '<span class="pm">다음 결정을 기다리는 중…</span>';
      return;
    }
    var ask = mis.m.ask;
    el.prompt.innerHTML = '<span class="pl">' + (mis.kind === 'aim' ? '조준' : '판정') + '</span>' + ask;
  }

  function renderFeed(kind, title, note) {
    if (!kind) {
      hideFeed();
      return;
    }
    el.feed.className = 'feed on' + (kind === 'good' ? ' good' : '');
    el.feed.innerHTML = '<span class="ft">' + esc(title) + '</span><span class="fb">' + esc(note || '') + '</span>' +
      '<button type="button" class="fd-x" aria-label="피드백 닫기">×</button>';
  }

  /* ---------------------------------------------------------------- 도구 칩 */
  function renderChips(done) {
    if (!S || !S.mis || S.mis.kind !== 'pick') {
      var had = el.chips.classList.contains('on');
      el.chips.className = 'chips';
      el.chips.innerHTML = '';
      el.padhint.style.display = '';
      if (had) requestAnimationFrame(function () { if (screen === 'play') layout(); });
      return;
    }
    var mis = S.mis;
    var wasOn = el.chips.classList.contains('on');
    el.padhint.style.display = 'none';
    var maxLen = 0;
    for (var q = 0; q < mis.opts.length; q++) maxLen = Math.max(maxLen, mis.opts[q].t.length);
    /* 짧은 보기(선·면·점·각)만 네 칸 한 줄 — '반직선 AB'처럼 긴 보기는 두 칸씩 두 줄로 */
    var lockC = !done && !!(mis.construct && mis.construct.step < mis.construct.need);
    el.chips.className = 'chips on' + (done ? ' done' : '') + (maxLen <= 4 ? ' short' : '') + (lockC ? ' locked' : '');
    if (!wasOn) requestAnimationFrame(function () { if (screen === 'play') layout(); });
    var html = '';
    for (var i = 0; i < mis.opts.length; i++) {
      var o = mis.opts[i];
      var cls = 'chip';
      if (done) {
        if (mis.chosen === i) cls += o.ok ? ' ok' : ' bad';
        if (o.ok) cls += ' right';
      }
      if (o.disabled) cls += ' bad';
      /* 작도 확인 전에도 칩은 눌리게 둔다 — 누르면 '먼저 작도 확인' 안내가 뜬다(조용히 무반응이던 것) */
      var locked = done || o.disabled;
      html += '<button type="button" class="' + cls + '" data-i="' + i + '"' + (locked ? ' disabled' : '') + '>' +
        '<b>' + (i + 1) + '</b><span>' + esc(o.t) + '</span></button>';
    }
    el.chips.innerHTML = html;
  }

  /* ------------------------------------------------------------------ 갱신 */
  function update(dt, realDt) {
    if (!S) return;
    if (!(dt > 0) || !isFinite(dt)) dt = 0;
    /* 실제 경과(rd) — 게임 dt는 0.05에서 잘리지만, 타임어택 60초 시계는
       프레임이 느린 기기에서도 벽시계처럼 흘러야 해서 따로 받는다 */
    var rd = (realDt > 0 && isFinite(realDt)) ? realDt : dt;
    /* 리포트 소요 시간용 게임 시간 — 일시정지·도움말·탭 전환에 머문 시간은 빠진다 */
    if (run) run.gameMs = (run.gameMs || 0) + Math.min(0.25, rd) * 1000;
    S.t += dt;
    if (S.flash > 0) S.flash -= dt * 2.8;
    /* 보스 결계 플래시 감쇠 — 예전에는 0.7으로 켜 두기만 하고 줄이지 않아
       첫 코어를 부순 뒤 보스 링이 마지막 코어까지 계속 밝게 남았다 */
    if (S.boss && S.boss.flash > 0) S.boss.flash = Math.max(0, S.boss.flash - dt * 2.4);
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 26);
    if (S.hpFx > 0) S.hpFx -= dt * 1.6;
    if (S.feverT > 0) {
      S.feverT -= dt;
      if (S.feverT <= 0) { S.feverT = 0; document.body.classList.remove('fever'); SFX.play('feverOff'); }
    }
    if (S.hint && S.hint.t > 0) {
      S.hint.t -= dt;
      if (S.hint.t <= 0) S.hint = null;
    }
    if (S.demo && S.demo.t < 1) S.demo.t = Math.min(1, S.demo.t + dt * 2.1);
    /* 보스 패턴: 코어가 줄수록 반격이 잦아지고, 반격은 남은 판정 시간을 깎는다 */
    if (S.boss && S.grace <= 0 && S.mis && !S.mis.res) {
      S.boss.t += dt;
      var atkEvery = S.boss.cores >= 3 ? 14 : (S.boss.cores === 2 ? 11 : 8);
      /* 새 문항이 막 뜬 순간에는 반격하지 않는다 — 문항을 읽을 틈도 없이 시간이 깎이지 않게 */
      var atkSafe = Math.min(2.4, S.mis.lockMax * 0.3);
      if (S.boss.t >= atkEvery && (S.mis.age || 0) >= atkSafe) {
        S.boss.t = 0; S.boss.flash = 0.7; S.shake = Math.max(S.shake, 10);
        S.mis.lockT = Math.max(0.5, S.mis.lockT - 2);
        toast('기하 골렘 반격! 판정 시간 −2초');
        SFX.play('hurt');
      }
    }
    /* 타이머 — 60초 타임어택은 벽시계(rd)로 고정한다.
       게임 dt는 0.05에서 잘려 프레임이 느리면 60초가 그만큼 늘어지던 문제를 막고,
       일시정지처럼 update가 멈춘 동안에는 흐르지 않는다. 시작 배너가 걷힐
       때까지(S.grace)는 60초와 첫 결정의 제한 시간을 재지 않는다. */
    if (S.grace > 0) S.grace = Math.max(0, S.grace - rd);
    if (mode === 'timeattack') {
      if (S.grace <= 0) {
        S.timeLeft -= rd;
        if (S.timeLeft <= 0) { S.timeLeft = 0; endRun(); return; }
        el.hud_time.textContent = Math.ceil(S.timeLeft) + '초';
        el.hud_time.classList.toggle('hot', S.timeLeft <= 10);
        /* 마지막 10초는 배경음에 긴장 레이어, 5초부터 초마다 틱, 3초부터는 더 쨍하게 */
        if (SFX.tension) SFX.tension(S.timeLeft <= 10);
        var secs = Math.ceil(S.timeLeft);
        if (secs !== S.lastSec) {
          S.lastSec = secs;
          if (secs <= 5 && secs > 0) SFX.play(secs <= 3 ? 'final' : 'urgent');
        }
      }
    }
    if (S.grace > 0) {
      /* 배너가 떠 있는 동안에는 첫 결정의 제한 시간도 흐르지 않는다 */
      if (S.mis) {
        var gf = clamp(S.mis.lockT / S.mis.lockMax, 0, 1);
        el.timerfill.style.transform = 'scaleX(' + gf + ')';
      }
    } else if (S.mis && !S.mis.res) {
      S.mis.age = (S.mis.age || 0) + dt;
      S.mis.lockT -= dt;
      var frac = clamp(S.mis.lockT / S.mis.lockMax, 0, 1);
      el.timerfill.style.transform = 'scaleX(' + frac + ')';
      el.timerfill.classList.toggle('low', frac < 0.32);
      if (S.mis.lockT <= 0) timeout();
    } else if (S.phase === 'run') {
      S.gap -= dt;
      if (S.mis) {
        var fr = clamp(S.mis.lockT / S.mis.lockMax, 0, 1);
        el.timerfill.style.transform = 'scaleX(' + fr + ')';
      }
      if (S.gap <= 0) {
        if (S.pendingClear) { S.pendingClear = false; stageClear(); }
        else nextMission();
      }
    }
    /* 효과 갱신 */
    var i;
    for (i = S.shards.length - 1; i >= 0; i--) {
      var p = S.shards[i];
      p.life -= dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += G.R * 5.4 * dt;
      p.vx *= 0.985;
      p.rot += p.vr * dt;
      if (p.life <= 0) S.shards.splice(i, 1);
    }
    for (i = S.rings.length - 1; i >= 0; i--) {
      S.rings[i].life -= dt;
      if (S.rings[i].life <= 0) S.rings.splice(i, 1);
    }
    for (i = S.texts.length - 1; i >= 0; i--) {
      var tx = S.texts[i];
      tx.life -= dt; tx.y -= G.R * 0.5 * dt;
      if (tx.life <= 0) S.texts.splice(i, 1);
    }
    for (i = S.beams.length - 1; i >= 0; i--) {
      S.beams[i].life -= dt;
      if (S.beams[i].life <= 0) S.beams.splice(i, 1);
    }
  }

  /* ------------------------------------------------------------------ 렌더 */
  function render() {
    var w = view.w, h = view.h;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    if (S && S.shake > 0.2) ctx.translate(rnd(-S.shake, S.shake) * 0.5, rnd(-S.shake, S.shake) * 0.5);

    /* 배경 + 작도대 패널은 layout 에서 캐시한 정적 레이어 한 장으로 그린다 */
    if (A.drawStatic && A.drawStatic(ctx, w, h)) {
      if (!S || !G) { ctx.restore(); return; }
    } else {
      A.drawBackground(ctx, w, h, view.tall);
      if (!S || !G) { ctx.restore(); return; }
      A.drawPanel(ctx, G, {});
    }

    var mis = S.mis;
    if (S.boss) drawBoss();
    if (mis && mis.scene) A.drawScene(ctx, G, mis.scene, S, S.demo);

    /* 크리스탈 */
    if (mis && mis.kind === 'aim') {
      for (var i = 0; i < mis.crystals.length; i++) {
        var c = mis.crystals[i];
        if (c.hit) continue;
        var p = ptOf(c.a, c.r);
        var bob = Math.sin(S.t * 2.4 + (c.phase || 0)) * G.R * 0.012;
        /* 받침 링 */
        ctx.save();
        ctx.beginPath();
        ctx.arc(A.wx(G, p[0]), A.wy(G, p[1]) + bob, G.R * 0.115, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(32,160,150,0.45)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
        A.drawCrystal(ctx, G, p[0], p[1] + bob / G.R, G.R * 0.30, { rose: !!c.rose });
        /* 반짝임 */
        var sp = Math.sin(S.t * 2.6 + (c.phase || 0) * 1.7);
        if (sp > 0.55) {
          var cxp = A.wx(G, p[0]) + G.R * 0.075, cyp = A.wy(G, p[1]) + bob - G.R * 0.10;
          var sl = Math.max(3, G.R * 0.030) * (sp - 0.55) / 0.45;
          ctx.save();
          ctx.strokeStyle = 'rgba(255,255,255,0.95)';
          ctx.lineWidth = 1.6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(cxp - sl, cyp); ctx.lineTo(cxp + sl, cyp);
          ctx.moveTo(cxp, cyp - sl); ctx.lineTo(cxp, cyp + sl);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    if (S.hint) drawHint();
    if (mis && mis.kind === 'aim') {
      drawAim();
      A.drawEmitter(ctx, G, S.aim, S);
      drawAimReadout();
    } else {
      drawPickCenter();
    }
    drawFx();

    ctx.restore();
    if (S.flash > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(S.flash, 0, 1) * 0.5;
      ctx.fillStyle = S.flashColor;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  /* 칩 미션 — 작도대 가운데의 작은 문장(문제 유형 표시) */
  function drawPickCenter() {
    if (!S || !S.mis) return;
    var t = S.t;
    var pulse = 0.5 + 0.5 * Math.sin(t * 2.2);
    ctx.save();
    A.roundRect(ctx, G.px, G.py, G.pw, G.ph, Math.min(G.pw, G.ph) * 0.09);
    ctx.clip();
    var fs = Math.max(10.5, Math.min(15, G.R * 0.062));
    var txt = (S.mis.construct && S.mis.construct.step < S.mis.construct.need)
      ? '작도대를 탭해 표시 확인 ' + S.mis.construct.step + '/' + S.mis.construct.need
      : '도구 칩에서 고르세요';
    ctx.font = '900 ' + fs.toFixed(1) + 'px ' + SANS;
    var tw = ctx.measureText(txt).width;
    var bw = tw + fs * 2.0, bh = fs * 1.9;
    var bx = G.cx - bw / 2, by = G.py + G.ph - bh - Math.max(10, G.R * 0.05);
    A.roundRect(ctx, bx, by, bw, bh, bh * 0.5);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(24,150,140,' + (0.35 + 0.30 * pulse) + ')';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = 'rgba(13,95,102,0.85)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, G.cx, by + bh / 2 + 0.5);
    ctx.restore();
  }

  function drawAim() {
    var a = A.rad(S.aim);
    var dx = Math.cos(a), dy = Math.sin(a);
    var t = S.t;
    var pulse = 0.62 + 0.38 * Math.sin(t * 7);
    /* 조준점 자리 — 빔 끝(1.45R)이 패널 밖으로 잘려 조준 고리·십자가 사실상 보이지 않던 것을
       패널 안쪽 가장자리까지만 뻗게 제한해 어떤 각도에서도 보이게 한다(폰에서는 1.45R가 늘 밖). */
    var tipR = Math.max(6, G.R * 0.042);
    var reach = G.R * 1.45;
    if (dx > 0.0001) reach = Math.min(reach, (G.px + G.pw - G.cx - tipR * 2.0) / dx);
    else if (dx < -0.0001) reach = Math.min(reach, (G.cx - G.px - tipR * 2.0) / -dx);
    if (dy > 0.0001) reach = Math.min(reach, (G.cy - G.py - tipR * 2.0) / dy);
    else if (dy < -0.0001) reach = Math.min(reach, (G.py + G.ph - G.cy - tipR * 2.0) / -dy);
    reach = Math.max(G.R * 0.5, reach);
    var ex = G.cx + dx * reach;
    var ey = G.cy - dy * reach;
    /* 지금 크리스탈에 딱 붙어 있는지 — 붙으면 조준 고리를 금색으로 바꿔 알려 준다 */
    var snapC = crystalUnder(S.aim);
    var locked = !!snapC && !snapC.hit;

    ctx.save();
    A.roundRect(ctx, G.px, G.py, G.pw, G.ph, Math.min(G.pw, G.ph) * 0.09);
    ctx.clip();

    /* 1) 넓은 빛 번짐 — 미리 구운 빔 스프라이트를 회전해 찍는다(매 프레임 그라데이션 제거) */
    var bs = A.beamSprite ? A.beamSprite(G) : null;
    if (bs) {
      ctx.save();
      ctx.translate(G.cx, G.cy);
      ctx.rotate(-a);
      ctx.drawImage(bs.cv, 0, -bs.h / 2);
      ctx.restore();
    }

    /* 2) 심 — 하얗고 가는 빛 */
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.55 + 0.35 * pulse) + ')';
    ctx.lineWidth = Math.max(1.6, G.R * 0.013);
    ctx.beginPath();
    ctx.moveTo(G.cx + dx * G.R * 0.06, G.cy - dy * G.R * 0.06);
    ctx.lineTo(ex, ey);
    ctx.stroke();

    /* 3) 빛알이 밖으로 흐른다 — 발광 스프라이트로 대체 */
    var ps = A.particleSprite ? A.particleSprite() : null;
    for (var i = 0; i < 3; i++) {
      var tt = ((t * 0.9 + i / 3) % 1);
      var px = G.cx + dx * G.R * 1.42 * tt;
      var py = G.cy - dy * G.R * 1.42 * tt;
      var rr = Math.max(2.5, G.R * (0.024 - 0.010 * tt));
      if (ps) {
        var pr = rr * 2.6;
        ctx.save();
        ctx.globalAlpha = 0.95 - tt * 0.5;
        ctx.drawImage(ps, px - pr, py - pr, pr * 2, pr * 2);
        ctx.restore();
      } else {
        var rg = ctx.createRadialGradient(px, py, 0, px, py, rr * 2.6);
        rg.addColorStop(0, 'rgba(255,255,255,' + (0.95 - tt * 0.5) + ')');
        rg.addColorStop(0.45, 'rgba(150,255,235,' + (0.55 - tt * 0.35) + ')');
        rg.addColorStop(1, 'rgba(150,255,235,0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(px, py, rr * 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    /* 4) 조준점 — 고리 + 십자 (크리스탈에 딱 붙으면 금색으로 커진다) */
    var ring = locked ? tipR * 1.16 : tipR;
    ctx.beginPath();
    ctx.arc(ex, ey, ring, 0, Math.PI * 2);
    ctx.strokeStyle = locked ? 'rgba(214,140,0,0.96)' : 'rgba(226,87,111,0.92)';
    ctx.lineWidth = Math.max(1.8, G.R * 0.010) * (locked ? 1.35 : 1);
    ctx.stroke();
    if (locked) {
      ctx.beginPath();
      ctx.arc(ex, ey, ring * 1.42, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,197,61,0.55)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(ex - ring * 1.6, ey); ctx.lineTo(ex - ring * 0.55, ey);
    ctx.moveTo(ex + ring * 0.55, ey); ctx.lineTo(ex + ring * 1.6, ey);
    ctx.moveTo(ex, ey - ring * 1.6); ctx.lineTo(ex, ey - ring * 0.55);
    ctx.moveTo(ex, ey + ring * 0.55); ctx.lineTo(ex, ey + ring * 1.6);
    ctx.strokeStyle = locked ? 'rgba(196,141,0,0.75)' : 'rgba(226,87,111,0.55)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    /* 5) 각도 호 */
    if (S.aim > 0.5 && S.aim < 359.5) {
      ctx.beginPath();
      /* 캔버스 각은 화면 y가 아래로 자라 시계 방향이 + — 수학 각(반시계 +)을 그대로 쓰면
         호가 빔과 x축을 기준으로 위아래 뒤집혀(90° 조준인데 오른쪽 아래로) 그려졌다. */
      ctx.arc(G.cx, G.cy, G.R * 0.20, 0, -A.rad(S.aim), true);
      ctx.strokeStyle = 'rgba(20,150,140,0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(G.cx, G.cy);
      ctx.lineTo(G.cx + G.R * 0.30, G.cy);
      ctx.strokeStyle = 'rgba(20,150,140,0.28)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawAimReadout() {
    var deg = Math.round(S.aim) % 360;
    var txt = deg + '°';
    var fs = Math.max(11, Math.min(16, G.R * 0.085));
    var bx = G.px + G.pw - Math.max(10, G.R * 0.05);
    var by = G.py + Math.max(10, G.R * 0.05);
    ctx.save();
    ctx.font = '900 ' + fs.toFixed(1) + 'px ' + MONO;
    var w = ctx.measureText(txt).width + fs * 1.1;
    A.roundRect(ctx, bx - w, by, w, fs * 1.8, fs * 0.5);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(32,160,150,0.5)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = '#0f7f6a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, bx - w / 2, by + fs * 0.92);
    ctx.restore();
  }

  function drawHint() {
    var h = S.hint;
    if (!h || h.a === undefined) return;
    var p = ptOf(h.a, 0.72);
    var px = A.wx(G, p[0]), py = A.wy(G, p[1]);
    var a = clamp(h.t / 2.4, 0.12, 1);
    ctx.save();
    A.roundRect(ctx, G.px, G.py, G.pw, G.ph, Math.min(G.pw, G.ph) * 0.09);
    ctx.clip();
    ctx.globalAlpha = a;            /* 사라질 때는 함께 옅어진다 */
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(G.cx, G.cy);
    ctx.lineTo(px, py);
    ctx.strokeStyle = 'rgba(226,140,60,' + (0.5 + 0.4 * Math.sin(S.t * 8)) + ')';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(px, py, G.R * 0.15 + Math.sin(S.t * 7) * G.R * 0.012, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,150,60,0.9)';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.restore();
  }

  function drawBoss() {
    var b = S.boss;
    if (!b) return;
    var cx = G.cx, cy = G.cy;
    var scale = 0.72 + 0.28 * (b.cores / b.maxCores);
    var size = Math.min(G.pw, G.ph) * 0.44 * scale;
    var s = A.spr.golem;
    if (s.ok) {
      ctx.save();
      ctx.globalAlpha = 0.15;
      var w = size, hh = size * (s.h / s.w);
      ctx.drawImage(s.im, cx - w / 2, cy - hh / 2, w, hh);
      ctx.restore();
    }
    var r = Math.min(G.pw, G.ph) * 0.40;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (b.shield / b.maxShield));
    ctx.strokeStyle = 'rgba(226,87,111,0.38)';
    ctx.lineWidth = Math.max(2.4, G.R * 0.030);
    ctx.lineCap = 'round';
    ctx.stroke();
    if (b.flash > 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * (1.06 + (1 - b.flash) * 0.2), 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,209,102,' + b.flash + ')';
      ctx.lineWidth = 5;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFx() {
    var i;
    ctx.save();
    A.roundRect(ctx, G.px, G.py, G.pw, G.ph, Math.min(G.pw, G.ph) * 0.09);
    ctx.clip();
    /* 빔 */
    for (i = 0; i < S.beams.length; i++) {
      var b = S.beams[i];
      var a = clamp(b.life / b.max, 0, 1);
      var x0 = G.cx, y0 = G.cy;
      var x1 = A.wx(G, Math.cos(A.rad(b.a)) * 1.35), y1 = A.wy(G, Math.sin(A.rad(b.a)) * 1.35);
      var grad = ctx.createLinearGradient(x0, y0, x1, y1);
      grad.addColorStop(0, 'rgba(190,255,240,' + (0.95 * a) + ')');
      grad.addColorStop(0.55, 'rgba(120,245,225,' + (0.85 * a) + ')');
      grad.addColorStop(1, 'rgba(255,255,255,' + (0.15 * a) + ')');
      ctx.strokeStyle = grad;
      ctx.lineWidth = Math.max(3, G.R * 0.05) * (0.4 + a * 0.6);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,' + (a * 0.9) + ')';
      ctx.lineWidth = Math.max(1.2, G.R * 0.014);
      ctx.stroke();
      /* 총구 섬광 */
      ctx.beginPath();
      ctx.arc(x0, y0, G.R * 0.12 * a + G.R * 0.03, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(210,255,245,' + (a * 0.8) + ')';
      ctx.fill();
    }
    /* 링 */
    for (i = 0; i < S.rings.length; i++) {
      var rg = S.rings[i];
      var ra = clamp(rg.life / rg.max, 0, 1);
      var rr = rg.r0 + (rg.r1 - rg.r0) * (1 - ra);
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rr, 0, Math.PI * 2);
      ctx.strokeStyle = rg.color;
      ctx.globalAlpha = ra * 0.85;
      ctx.lineWidth = 2 + 3 * ra;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    /* 파편 */
    for (i = 0; i < S.shards.length; i++) {
      var p = S.shards[i];
      var pa = clamp(p.life / p.max, 0, 1);
      ctx.globalAlpha = pa;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(0, -p.r);
      ctx.lineTo(p.r * 0.8, 0);
      ctx.lineTo(0, p.r);
      ctx.lineTo(-p.r * 0.8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    /* 점수 텍스트 */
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
    ctx.restore();
  }

  /* ---------------------------------------------------------------- 클리어 */
  function stageClear() {
    if (!S || S.phase === 'clear') return;
    S.phase = 'clear';
    SFX.play('clear');
    S.score += 260 + S.energy * 30;
    run.stages.push({
      badge: mode === 'campaign' ? curStage().badge : (mode === 'timeattack' ? '⏱' : '∞'),
      name: mode === 'campaign' ? curStage().name : (mode === 'timeattack' ? '60초 타임어택' : '무한 작도'),
      firstTry: S.stageStats.firstTry,
      total: S.stageStats.total || S.kills,
      attempts: S.stageStats.attempts,
      correct: S.stageStats.correct
    });
    if (mode === 'campaign') {
      var lk = lvKey(), lastIdx = stages().length;
      save.stageLv[lk] = Math.max(save.stageLv[lk] || 0, Math.min(lastIdx, S.stageIdx + 1));
      if (S.stageIdx + 1 >= stages().length) { save.clearedLv[lk] = true; run.cleared = true; }
      /* R9: 지금까지의 누적 걸린 시간을 단계별로 남긴다 — 클리어 화면·인트로 체류는 gameMs에
         들어가지 않으므로 여기서 멈춘다 */
      run.elapsedMs = runElapsedMs();
      if (run.priorOn !== false) save.elapsedLv[lk] = Math.min(ELAPSED_CAP, run.elapsedMs);
      syncSaveSummary();
      writeSave();
    }
    var last = mode === 'campaign' && S.stageIdx + 1 >= stages().length;
    if (run) run.carry = S.score;
    /* R9: 클리어 화면 정답률도 리포트·사이드 패널과 같은 판(run) 전체 기준 —
       이 스테이지만 세면 ②에서 한 번 놓치고 깬 판의 클리어 '89%'와 바로 이어지는
       리포트·사이드 '94%'가 서로 다른 숫자로 찍혔다 */
    var acc = run.attempts ? run.correct / run.attempts : (S.stageStats.attempts ? S.stageStats.correct / S.stageStats.attempts : 1);
    el.clear_badge.textContent = last ? '💎' : (mode === 'campaign' ? curStage().badge : '★');
    el.clear_title.textContent = last ? '작도 완성!' : '스테이지 클리어';
    el.clear_conc.innerHTML = last
      ? '다섯 스테이지를 모두 통과했어요. <b>점·선·면과 각</b>에서 <b>삼각형의 작도와 합동 조건</b>까지 손으로 확인했습니다.'
      : '결정 <b>' + S.kills + '개</b>를 파열하고 다음 구역이 열렸어요.<br><span style="font-size:12.5px;color:#7d8da6">방금 확인한 개념 — ' + esc(curStage().concept) + '</span>';
    /* 최고 콤보는 판 전체 기준(run.maxCombo) — 스테이지마다 S.maxCombo가 0에서 다시 시작해
       클리어 화면·사이드 패널은 이번 스테이지 값(예: 7), 바로 뒤 리포트는 판 전체 값(9)로
       어긋났다(R8). 리포트 extra와 같은 값으로 맞춘다 */
    var runMaxCombo = Math.max((run && run.maxCombo) || 0, S.maxCombo || 0);
    el.clear_rows.innerHTML =
      '<div><span>점수</span><b>' + S.score + '</b></div>' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '<em>%</em></b></div>' +
      '<div><span>최고 콤보</span><b>' + runMaxCombo + '</b></div>' +
      '<div><span>파열</span><b>' + S.kills + '<em>개</em></b></div>';
    el.btn_clear_next.textContent = last ? '수업 리포트 →' : '다음 스테이지 →';
    el.btn_clear_next.dataset.last = last ? '1' : '0';
    el.btn_clear_report.style.display = last ? 'none' : '';
    show('clear');
  }

  /* 리포트의 소요 시간 — 벽시계(Date.now())는 일시정지·도움말·탭 전환에 머문 시간까지
     포함하므로, 멈추지 않고 흐른 게임 시간(run.gameMs)만 센다 */
  function runElapsedMs() {
    if (!run) return 0;
    /* gameMs는 일시정지·도움말·탭 전환·클리어 화면·인트로에 머문 시간을 빼고 플레이 화면에서
       흐른 시간만 센다. 이어하기로 물려받은 priorMs(앞 스테이지 누적)를 더한다(R9) */
    var ms;
    if (typeof run.gameMs === 'number' && run.gameMs >= 0) ms = run.gameMs + (run.priorMs || 0);
    else ms = run.elapsedMs || Math.max(0, Date.now() - run.startAt);
    return Math.min(ELAPSED_CAP, Math.max(0, Math.round(ms)));
  }

  function endRun() {
    if (!S) return;
    S.phase = 'clear';
    SFX.play('clear');
    /* 60초 종료·수정 소진으로 판이 끝나는 순간 아직 판정하지 못한 문항은 분모에서 뺀다 —
       total만 세고 attempts는 세지 않으면 '정답률 100% · 첫 시도 정답 3/4'처럼 어긋난다 */
    if (S.mis && !S.mis.res) {
      if (run.total > 0) run.total--;
      if (S.stageStats && S.stageStats.total > 0) S.stageStats.total--;
    }
    run.stages.push({
      badge: mode === 'timeattack' ? '⏱' : '∞',
      name: mode === 'timeattack' ? '60초 타임어택' : '무한 작도',
      firstTry: S.stageStats.firstTry,
      total: S.stageStats.total || S.kills,
      attempts: S.stageStats.attempts,
      correct: S.stageStats.correct
    });
    run.elapsedMs = runElapsedMs();
    writeFinalBest();
    renderReport();
    show('report');
    if (run.newBest) setTimeout(function () { SFX.play('record'); }, 420);
  }

  function gradeOf(acc, score, m) {
    if ((m || mode) === 'campaign') {
      if (acc >= 0.93) return 'S';
      if (acc >= 0.80) return 'A';
      if (acc >= 0.62) return 'B';
      return 'C';
    }
    /* 타임어택·무한 등급 문턱 — 실측 보정(2026-12-19): 2단계 60초에서
       문항당 1.5초 페이스 12,800점 · 2.5초 7,200점 · 3.5초 4,500점 · 5초 2,900점
       (1단계는 같은 페이스로 6,100~11,100점) → S 9,000 · A 5,000 · B 3,000 */
    if (score >= 9000) return 'S';
    if (score >= 5000) return 'A';
    if (score >= 3000) return 'B';
    return 'C';
  }

  /* 모드마다 최고 기록을 따로 남긴다 — 타임어택 점수가 작도 모드 최고 기록을 덮지 않게 */
  function bestOf(m) {
    if (m === 'timeattack') return save.timeattack || {};
    if (m === 'endless') return save.endless || {};
    return curBest();
  }

  function writeFinalBest() {
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var score = S ? S.score : 0;
    var m = run.mode || mode;
    var grade = gradeOf(acc, score, m);
    var slot = bestOf(m);
    var hasPrev = typeof slot.score === 'number';
    var prev = slot.score || 0;
    /* 동점은 신기록이 아니다 — 'NEW BEST' 리본이 이유 없이 뜨지 않도록 */
    run.newBest = score > 0 && score > prev;
    if (score > prev) {
      /* 수업 최고는 지금 난이도(bestLv[lvKey()]) 슬롯에 쓴다 — 1단계와 2단계 기록이 섞이지 않게 */
      if (m === 'campaign') { save.bestLv[lvKey()] = { score: score, grade: grade, accuracy: acc }; syncSaveSummary(); }
      else if (m === 'timeattack') save.timeattack = { score: score, grade: grade, accuracy: acc };
      else save.endless = { score: score, grade: grade, accuracy: acc };
    } else if (!hasPrev && m !== 'campaign') {
      /* R9: 0점으로 끝난 타임어택·무한도 첫 기록으로 남긴다 — 타이틀·리포트가
         '아직 기록이 없어요' 대신 0점 기록을 보여 주게 (등급은 0점에 붙이지 않는다) */
      var rec = { score: 0, accuracy: acc };
      if (m === 'timeattack') save.timeattack = rec;
      else save.endless = rec;
    }
    /* 같은 판의 오개념을 두 번 더하지 않는다 (리포트를 두 번 열어도) */
    if (!run.missesSaved) {
      run.missesSaved = true;
      Object.keys(run.misses).forEach(function (k) {
        if (!own(D.codes, k)) return;
        save.misses[k] = Math.min(MISS_CAP, (save.misses[k] || 0) + run.misses[k]);
      });
    }
    writeSave();
  }

  /* ---------------------------------------------------------------- 리포트 */
  function renderReport() {
    if (!run) return;
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var score = S ? S.score : 0;
    var grade = gradeOf(acc, score, run.mode);
    /* [R10] 0점으로 끝난 타임어택·무한은 등급이 없다 — 저장 기록에는 R9부터 등급을 넣지 않았는데
       리포트 머리·인증 카드에만 'C'가 찍혀 서로 어긋났다(다른 단원 R10과 같은 규칙) */
    var noGrade = run.mode !== 'campaign' && score <= 0;
    var misses = Object.keys(run.misses).filter(function (k) { return k !== 'timeout'; }).map(function (k) {
      var c = D.codes[k] || { label: k, note: '', tag: '' };
      /* 공용 리포트가 code 칸을 찍더라도 개발용 키가 드러나지 않게 짧은 개념 이름을 넘긴다 */
      return { code: c.tag || '', count: run.misses[k], label: c.label, note: c.note };
    }).sort(function (a, b) { return b.count - a.count; }).slice(0, 3);
    var lastRow = run.stages.length ? run.stages[run.stages.length - 1] : null;
    var clearedLabel = run.cleared ? '⑤ 합동 조건 · 보스까지'
      : (run.mode !== 'campaign' ? (run.mode === 'timeattack' ? '⏱ 60초 타임어택' : '∞ 무한 작도')
        : (lastRow ? lastRow.badge + ' ' + lastRow.name + '까지' : '기록 없음'));
    var teacher;
    if (!run.attempts) {
      teacher = '이번 판에는 결정을 파열하지 못했어요. 발광기를 <b>끌어</b> 방향을 먼저 맞춰 보게 하세요.';
    } else if (misses.length) {
      /* ArcadeReport가 본문 전체를 한 번 이스케이프(rich)한 뒤 <b>만 되살린다 — 여기서 esc하면 두 번 이스케이프돼 &quot;가 그대로 보인다 */
      teacher = '오늘은 <b>' + misses[0].label + '</b> 하나만 다시 짚어 주세요. ' + (misses[0].note || '');
    } else if (run.firstTry < run.total) {
      /* 오개념 없이 시간 초과만으로 놓친 문항이 있을 때 — 정답률이 100%가 아닌데
         '모든 결정을 한 번에 맞혔어요'가 뜨던 문구 불일치(R8) */
      teacher = '시간 초과로 놓친 결정이 <b>' + (run.total - run.firstTry) + '개</b> 있어요. 관계의 자리를 먼저 정하고 조준하면 더 빨라집니다.';
    } else {
      teacher = '모든 결정을 한 번에 맞혔어요. <b>맞꼭지각·동위각</b>을 학생이 직접 그려 설명하게 해 보세요.';
    }
    window.ArcadeReport.mount(el.report_mount, {
      title: run.mode === 'campaign' ? '수업 마무리 리포트' : (run.mode === 'timeattack' ? '60초 타임어택 리포트' : '무한 작도 리포트'),
      unitLabel: '5단원 · 기본 도형과 작도',
      modeLabel: (run.mode === 'campaign' ? '작도 모드' : (run.mode === 'timeattack' ? '타임어택' : '무한 작도')) + ' · ' + levelInfo().name + '(' + levelInfo().tag + ')',
      grade: grade,
      accuracy: acc,
      clearedLabel: clearedLabel,
      firstTry: run.firstTry,
      totalRounds: run.total,
      elapsedMs: run.elapsedMs || runElapsedMs(),
      stages: run.stages,
      misses: misses,
      teacherLine: teacher,
      extra: [
        { label: '결정 파열', value: run.correct + '개' },
        { label: '최고 콤보', value: Math.max(run.maxCombo || 0, S ? S.maxCombo : 0) + '연속' },
        { label: '수정 수리', value: (run.repairs || 0) ? (run.repairs + '회') : '없음' }
      ]
    });
    /* [R10] 공용 report.js는 빈 등급을 'C'로 채우므로 마운트 뒤 해당 배지만 치운다(공용 파일은 그대로) */
    if (noGrade) {
      var gb = el.report_mount.querySelector('.grade-badge');
      if (gb) { gb.style.display = 'none'; gb.setAttribute('aria-hidden', 'true'); gb.setAttribute('data-grade', '-'); gb.textContent = ''; }
    }
    /* [R10] 한 문항도 판정하지 않은 판(0점 타임어택)은 '첫 시도 정답 0/0' 분모를 보여 주지 않는다 — '—'로 */
    if (!run.attempts) {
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
    var bestCombo = Math.max(run.maxCombo || 0, S ? S.maxCombo : 0);
    var isNew = !!run.newBest;
    var bestSlot = bestOf(run.mode);
    var hasBest = typeof bestSlot.score === 'number';
    var myBest = Math.max(bestSlot.score || 0, score);
    el.report_cert.innerHTML =
      '<div class="cert"' + (isNew ? ' data-new="1"' : '') + '>' +
        (isNew ? '<span class="cert-new">NEW BEST</span>' : '') +
        '<div class="cert-top"><span>PICKLE ARCADE · UNIT 5</span><span>레이저 작도</span></div>' +
        (noGrade
          ? '<div class="cert-grade" data-grade="-" aria-label="등급 없음">–</div>'
          : '<div class="cert-grade" data-grade="' + esc(grade) + '">' + esc(grade) + '</div>') +
        '<div class="cert-score">' + esc(score) + '<span>점</span></div>' +
        '<div class="cert-rows">' +
          '<div><span>정답률</span><b>' + Math.round(acc * 100) + '%</b></div>' +
          '<div><span>첫 시도 정답</span><b>' + (run.attempts ? (run.firstTry + '/' + run.total) : '—') + '</b></div>' +
          '<div><span>최고 콤보</span><b>' + bestCombo + '</b></div>' +
        '</div>' +
        '<div class="cert-foot">' + levelInfo().name + '(' + levelInfo().tag + ') · ' + new Date().toLocaleDateString('ko-KR') + ' · 이 기기에만 저장됨</div>' +
        '<div class="cert-best">개인 최고 ' + ((hasBest || score > 0) ? esc(myBest) + '점' : '—') + '</div>' +
      '</div>';
    el.record_ribbon.classList.toggle('on', !!isNew);
    var bm = bestOf(run.mode);
    /* R9: 0점 기록도 저장되어 있으면 '기록 없음'이 아니라 0점 기록으로 보여 준다 */
    el.report_best.textContent = (typeof bm.score === 'number')
      ? ('최고 기록 ' + bm.score + '점' + (bm.score > 0 && bm.grade ? ' · ' + bm.grade + '등급' : '') +
        (run.mode === 'campaign' ? (' · 진행 ' + Math.min(progStage(), stages().length) + '/' + stages().length) : ''))
      : '이 모드의 최고 기록은 아직 없어요';
  }

  /* ---------------------------------------------------------------- 타이틀 */
  function paintTitle() {
    var cb = curBest();
    var best = cb && cb.score ? cb : null;
    /* R9: 0점으로 끝난 판도 기록으로 남으므로 숫자 점수(0 포함)가 있으면 표시한다 */
    var ta = (save.timeattack && typeof save.timeattack.score === 'number') ? save.timeattack : null;
    var en = (save.endless && typeof save.endless.score === 'number') ? save.endless : null;
    var ps = progStage(), pcl = progCleared();
    var parts = [];
    /* R10: 등급이 비어 있으면(손상 저장값 정제 등) '-등급'을 찍지 않고 점수만 보여 준다 */
    if (best) parts.push('최고 <b>' + esc(best.score) + '점</b>' + (best.grade ? ' · ' + esc(best.grade) + '등급' : ''));
    if (pcl || ps > 0) parts.push('진행 <b>' + Math.min(ps, stages().length) + '/' + stages().length + '</b>' + (pcl ? ' (완주)' : ''));
    /* R10: 다른 단원과 같은 '점' 단위 — '타임어택 0'만으로는 점수인지 횟수인지 읽히지 않는다 */
    if (ta) parts.push('타임어택 <b>' + esc(ta.score) + '점</b>');
    if (en) parts.push('무한 <b>' + esc(en.score) + '점</b>');
    el.title_best.innerHTML = parts.length ? parts.join(' · ') : '아직 기록이 없어요 — 첫 결정을 파열해 보세요.';
    /* 이어하기는 '진행 중인 스테이지'가 있을 때만 — 시작(①)과 역할을 나눈다.
       아직 시작 전이거나 완주했으면 시작 버튼과 같은 곳으로 가므로 중복 노출하지 않는다 */
    var inProgress = ps > 0 && ps < stages().length && !pcl;
    el.btn_continue.style.display = inProgress ? '' : 'none';
    if (el.btn_continue) {
      var pst = inProgress ? stages()[ps] : null;
      el.btn_continue.textContent = pst ? pst.badge + ' ' + pst.short + ' 이어하기' : '이어하기';
    }
  }

  /* ---------------------------------------------------------------- 난이도 칩
     타이틀의 1단계/2단계 칩. 기본은 1단계(쉬움)이고, 칩을 눌러 직접 고른
     단계만 세이브(level · levelPicked)에 남아 다음에 열 때도 그대로다. */
  function diffBtns() { return el.diff_pick ? el.diff_pick.querySelectorAll('.dp-chip') : []; }
  function refreshDiffUI() {
    var btns = diffBtns();
    for (var i = 0; i < btns.length; i++) {
      var on = +btns[i].getAttribute('data-level') === level;
      btns[i].classList.toggle('on', on);
      btns[i].setAttribute('aria-checked', on ? 'true' : 'false');
      btns[i].tabIndex = on ? 0 : -1;   /* radiogroup 로빙 탭인덱스 */
    }
    if (el.diff_pick) el.diff_pick.setAttribute('data-level', String(level));
    if (el.diff_note) el.diff_note.textContent = diffNoteText();
    /* 무한 작도 카드의 수정 개수 안내 — 1단계는 수정 +1(4개), 2단계는 3개로 실제와 맞춘다 */
    if (el.endless_sub) el.endless_sub.textContent = '수정 ' + (easyK() ? 4 : 3) + '개 · 점점 짧아지는 제한 시간';
    if (el.hud_lv) {
      el.hud_lv.textContent = levelInfo().name;
      el.hud_lv.title = levelInfo().name + ' · ' + levelInfo().tag + ' — ' + diffNoteText();
    }
  }
  function setLevel(v, quiet) {
    var next = v === 1 ? 1 : 2;
    if (next === level) {
      if (!quiet) { save.level = next; save.levelPicked = true; writeSave(); }
      refreshDiffUI();
      /* 이미 고른 칩을 다시 눌러도 무반응이면 안 먹힌 줄 안다 */
      if (!quiet) { SFX.play('click'); toast('이미 ' + levelInfo().name + '(' + levelInfo().tag + ')예요 — ' + diffNoteText()); }
      return;
    }
    level = next;
    if (!quiet) { save.level = next; save.levelPicked = true; writeSave(); }
    refreshDiffUI();
    paintTitle();
    if (!quiet) {
      SFX.play('click');
      toast(levelInfo().name + ' · ' + levelInfo().tag + ' — ' + diffNoteText());
    }
  }

  /* ------------------------------------------------------------------ 인트로 */
  function openIntro(idx) {
    var st = stages()[idx];
    if (!st) return;
    el.intro_step.textContent = (idx + 1) + ' / ' + stages().length;
    el.intro_dots.innerHTML = stages().map(function (s, i) {
      return '<span class="idot' + (i < idx ? ' done' : (i === idx ? ' on' : '')) + '"></span>';
    }).join('');
    el.intro_badge.textContent = st.badge;
    el.intro_name.textContent = st.name;
    el.intro_concept.innerHTML = esc(st.concept);
    el.intro_text.innerHTML = st.text;
    el.intro_tip.innerHTML = st.tip;
    el.intro_rounds.textContent = levelInfo().name + ' · 결정 ' + (st.goal.kills || 9) + '개' + (st.boss ? ' · 결계 ' + st.boss : '') + ' · 약 ' + (easyK() ? '4' : '3') + '분';
    el.btn_intro_go.dataset.idx = String(idx);
    show('intro');
  }

  /* ------------------------------------------------------------------ 입력 */
  function pointerAngle(e) {
    var r = el.wrap.getBoundingClientRect();
    var x = (e.clientX - r.left) * (view.w / r.width);
    var y = (e.clientY - r.top) * (view.h / r.height);
    var dx = x - G.cx, dy = G.cy - y;
    return normDeg(Math.atan2(dy, dx) * 180 / Math.PI);
  }

  function setAim(deg, quiet) {
    if (!S) return;
    var snap = snapAngle(deg);
    if (!quiet && Math.abs(snap.a - S.aim) < 0.4 && !snap.c) return;
    var changed = Math.abs(normDeg(snap.a) - normDeg(S.aim)) > 0.4;
    S.aim = normDeg(snap.a);
    if (changed && !quiet) SFX.play('move');
  }

  function bindInput() {
    var wrap = el.wrap;
    /* 지금 조준·발사가 의미 있는 순간인가 — 문항이 떠 있고 피드백 대기(gap)·멈춤 중이 아닐 때.
       대기 중 누르기 시작한 손가락이 다음 문항이 뜬 뒤 떼어지면 그 문항에 발사되는 경합을 막는다 */
    function canAct() {
      return !!(S && screen === 'play' && S.phase === 'run' && !paused && !helpPaused && S.mis && !S.mis.res);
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
      if (e.target && e.target.closest && e.target.closest('.feed')) return;
      SFX.unlock();
      /* 캔버스를 잡으면 버튼 포커스는 놓는다 — 다음 Enter가 버튼을 다시 누르지 않게 */
      try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e0) {}
      S.drag = true; S.dragId = e.pointerId; S.moved = 0;
      S.dragX = e.clientX; S.dragY = e.clientY;
      setAim(pointerAngle(e), true);
      try { wrap.setPointerCapture(e.pointerId); } catch (err) {}
    });
    wrap.addEventListener('pointermove', function (e) {
      if (!S || screen !== 'play' || !S.phase || S.phase !== 'run' || paused) return;
      if (S.drag && e.pointerId === S.dragId) {
        S.moved = Math.max(S.moved, Math.hypot(e.clientX - S.dragX, e.clientY - S.dragY));
        setAim(pointerAngle(e));
      } else if (e.pointerType === 'mouse' && !S.drag) {
        setAim(pointerAngle(e), true);
      }
    });
    function endPointer(e) {
      if (!S || !S.drag) return;
      if (e.pointerId !== undefined && e.pointerId !== S.dragId) return;
      releasePointer(e);
      S.drag = false; S.dragId = null;
      if (S.moved < 12 && canAct()) {
        if (S.mis && S.mis.kind === 'pick') advanceConstruct();
        else { setAim(pointerAngle(e), true); fire(); }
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
    /* 폰에서 캔버스를 길게 눌러도 컨텍스트 메뉴·선택이 끼어들지 않게 */
    wrap.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    el.chips.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.chip') : null;
      if (!b) return;
      SFX.unlock();
      pickChip(parseInt(b.getAttribute('data-i'), 10));
    });

    /* 피드백 카드는 캔버스 위에 떠 있어도 드래그·탭을 막지 않는다 (닫기 버튼만 받는다) */
    el.feed.addEventListener('click', function (e) {
      if (e.target && e.target.classList && e.target.classList.contains('fd-x')) { hideFeed(); }
    });
    el.feed.addEventListener('pointerdown', function (e) {
      if (e.target && e.target.classList && e.target.classList.contains('fd-x')) e.stopPropagation();
    });
    el.feed.addEventListener('pointerup', function (e) {
      if (e.target && e.target.classList && e.target.classList.contains('fd-x')) e.stopPropagation();
    });

    function isInteractive(t) {
      return !!(t && t.closest && t.closest('button, a, input, select, textarea, [role="radio"]'));
    }
    document.addEventListener('keydown', function (e) {
      /* Ctrl/⌘/Alt 조합은 브라우저 단축키에 양보한다(Ctrl+M·Ctrl+H 등 가로채지 않게) */
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var k = e.key.toLowerCase();
      if (k === 'm') { if (!e.repeat) toggleSound(); return; }
      /* 도움말 창이 떠 있으면 Esc·?·H로 닫는 것 말고는 뒤 화면으로 새지 않게 */
      if (el.help.classList.contains('on')) {
        if (k === 'tab') { trapTab(el.help, e); return; }
        if (k === 'escape') { if (!e.repeat) closeHelp(); return; }
        if (k === '?' || k === 'h') { e.preventDefault(); if (!e.repeat) closeHelp(); return; }
        return;
      }
      /* 일시정지 창이 떠 있으면 Tab도 그 안의 버튼 사이에서만 돈다 */
      if (screen === 'play' && paused && el.pause && el.pause.classList.contains('on')) {
        if (k === 'tab') { trapTab(el.pause, e); return; }
      }
      if (k === 'escape') {
        if (e.repeat) return;   /* Esc를 누르고 있을 때 일시정지가 오가던 것 */
        if (screen === 'play') { setPaused(!paused); return; }
        if (screen === 'intro') show('title');
        return;
      }
      if (k === '?' || k === 'h') {
        e.preventDefault();
        if (!e.repeat) openHelp();
        return;
      }
      /* 화면 이동 Enter — 누른 채 자동 반복(repeat)·화면 전환 직후 연타(420ms)는 흘리지 않는다.
         포커스가 버튼(난이도 칩 등)에 있으면 그 버튼의 기본 동작에 양보한다. */
      var navOk = !e.repeat && (Date.now() - navAt >= 420);
      if (screen === 'title') {
        if (k === 'enter') {
          if (isInteractive(e.target)) return;
          e.preventDefault();
          if (navOk) { SFX.unlock(); openIntro(0); }
        }
        return;
      }
      if (screen === 'intro') {
        if (k === 'enter') {
          if (isInteractive(e.target)) return;
          e.preventDefault();
          if (navOk) { SFX.unlock(); newRun('campaign', parseInt(el.btn_intro_go.dataset.idx, 10) || 0); }
        }
        return;
      }
      if (screen === 'clear') {
        if (k === 'enter') {
          if (isInteractive(e.target)) return;
          e.preventDefault();
          if (navOk) el.btn_clear_next.click();
        }
        return;
      }
      if (screen === 'report') {
        if (k === 'enter') {
          if (isInteractive(e.target)) return;
          e.preventDefault();
          if (navOk) el.btn_report_again.click();
        }
        return;
      }
      if (screen !== 'play' || !S || S.phase !== 'run') return;
      if (paused) return;
      if (k === 'arrowleft' || k === 'a') { e.preventDefault(); setAim(S.aim + (e.shiftKey ? 1 : 5)); }
      else if (k === 'arrowright' || k === 'd') { e.preventDefault(); setAim(S.aim - (e.shiftKey ? 1 : 5)); }
      else if (k === 'arrowup' || k === 'w') { e.preventDefault(); setAim(S.aim + (e.shiftKey ? 1 : 15)); }
      else if (k === 'arrowdown' || k === 's') { e.preventDefault(); setAim(S.aim - (e.shiftKey ? 1 : 15)); }
      else if (k === 'enter' || k === ' ') {
        /* 포커스가 도구 칩처럼 버튼에 있으면 Enter·Space는 그 버튼에 양보한다 */
        if (isInteractive(e.target)) return;
        e.preventDefault();
        if (e.repeat) return;
        if (Date.now() - navAt < 420) return;   /* 판 시작 직후 Enter 연타로 인한 오발사 차단 */
        if (S.mis && S.mis.kind === 'aim') fire();
        else if (S.mis && S.mis.kind === 'pick') advanceConstruct();
      }
      else if (k === 'c') { if (!e.repeat) advanceConstruct(); }
      else if (/^[1-9]$/.test(k)) {
        if (e.repeat) return;
        var n = parseInt(k, 10) - 1;
        if (S.mis && S.mis.kind === 'pick' && S.mis.opts[n]) pickChip(n);
      }
    });
  }

  function toggleSound() {
    var on = SFX.toggle();
    el.btn_sound.textContent = on ? '🔊' : '🔇';
  }

  function exitToTitle() {
    S = null; G = null;
    el.feed.className = 'feed';
    el.chips.className = 'chips';
    el.chips.innerHTML = '';
    el.padhint.style.display = '';
    document.body.classList.remove('fever');
    paintTitle();
    show('title');
  }

  /* ------------------------------------------------------------------ 루프 */
  function frame(ts) {
    requestAnimationFrame(frame);
    var gap = lastTs ? (ts - lastTs) / 1000 : 0;
    if (!(gap > 0) || !isFinite(gap)) gap = 0;
    lastTs = ts;
    var dt = Math.min(0.05, gap);
    /* 실제 경과는 0.25초까지만 — 백그라운드 탭·긴 멈춤 뒤 한 프레임에 60초가
       통째로 빠지지 않게 상한을 둔다(타임어택 벽시계 전용) */
    var realDt = Math.min(0.25, gap);
    if (screen === 'play' && S) {
      if (!paused) {
        if (S.phase === 'run') update(dt, realDt);
        render();
        pausedDirty = true;
      } else if (pausedDirty) {
        /* 멈춘 화면은 한 번만 그린다 — 일시정지 중 헛된 매 프레임 렌더를 줄인다 */
        pausedDirty = false;
        render();
      }
    } else if (screen === 'title' && tctx && el.cv_title) {
      /* 타이틀 애니메이션은 30fps로 충분하다 — 놀고 있는 화면에서 CPU를 덜 쓴다 */
      if (ts - lastTitleTs >= 32) {
        lastTitleTs = ts;
        var w = el.cv_title._w || 320, h = el.cv_title._h || 320;
        A.drawTitle(tctx, w, h, ts / 1000);
      }
    }
  }

  /* ------------------------------------------------------------------ 부트 */
  function boot() {
    loadSave();
    level = (save.levelPicked && save.level === 2) ? 2 : 1;
    refreshDiffUI();
    paintTitle();
    bindInput();

    /* 시작은 언제나 ①스테이지부터, 이어하기는 진행 중인 스테이지로 — 예전에는
       두 버튼이 같은 곳(titleStartIdx)으로 가 진행 중에는 '시작'도 곧바로 이어하기였다 */
    el.btn_start.addEventListener('click', function () { SFX.unlock(); SFX.play('click'); openIntro(0); });
    el.btn_continue.addEventListener('click', function () {
      SFX.unlock(); SFX.play('click');
      var ps = progStage();
      openIntro((ps > 0 && ps < stages().length && !progCleared()) ? ps : 0);
    });
    el.btn_timeattack.addEventListener('click', function () { SFX.unlock(); newRun('timeattack', 0); });
    el.btn_endless.addEventListener('click', function () { SFX.unlock(); newRun('endless', 0); });
    el.btn_reset.addEventListener('click', function () {
      if (!window.confirm('이 기기의 기록(최고 점수·진행 단계·오개념)을 모두 지울까요? 되돌릴 수 없어요.')) return;
      SFX.unlock();
      if (!window.ArcadeSave.reset(KEY)) { toast('⚠ 기록을 지우지 못했어요 — 브라우저 저장 설정을 확인해 주세요'); return; }
      SFX.play('click');
      loadSave();
      level = (save.levelPicked && save.level === 2) ? 2 : 1;   /* 지운 기기는 1단계(기본)로 돌아간다 */
      refreshDiffUI(); paintTitle();
      toast('이 기기의 기록을 지웠어요');
    });
    el.btn_intro_back.addEventListener('click', function () { SFX.play('click'); show('title'); });
    el.btn_intro_go.addEventListener('click', function () {
      var i = parseInt(el.btn_intro_go.dataset.idx, 10) || 0;
      newRun('campaign', i);
    });
    el.btn_home.addEventListener('click', function () { setPaused(true); });
    el.btn_clear_next.addEventListener('click', function () {
      /* 클리어 화면에서만 동작 — '다음' 연타로 스테이지를 건너뛰지 않게 */
      var on = document.querySelector('.screen.on');
      if (on && on.dataset.screen !== 'clear') return;
      SFX.unlock();
      if (el.btn_clear_next.dataset.last === '1') {
        SFX.play('click');
        run.elapsedMs = runElapsedMs();
        writeFinalBest(); renderReport(); show('report');
      } else {
        mode = 'campaign';
        startStage(S.stageIdx + 1);
      }
    });
    el.btn_clear_report.addEventListener('click', function () {
      SFX.play('click');
      run.elapsedMs = runElapsedMs();
      writeFinalBest(); renderReport(); show('report');
    });
    el.btn_clear_home.addEventListener('click', function () { SFX.play('click'); window.location.href = '../'; });
    el.btn_report_again.addEventListener('click', function () { var m = run ? run.mode : 'campaign'; newRun(m, 0); });
    el.btn_report_stage.addEventListener('click', function () {
      SFX.play('click');
      /* '스테이지 선택'은 모드와 상관없이 지금 난이도의 진행 스테이지 인트로를 연다 */
      openIntro(Math.min(progStage(), stages().length - 1));
    });
    el.btn_report_home.addEventListener('click', function () { SFX.play('click'); window.location.href = '../'; });
    el.btn_sound.addEventListener('click', toggleSound);
    el.btn_how.addEventListener('click', openHelp);
    /* 난이도 칩 — 클릭과 방향키(radiogroup 표준) 모두 지원한다 */
    var dbs = Array.prototype.slice.call(diffBtns());
    dbs.forEach(function (b, i) {
      b.addEventListener('click', function () { SFX.unlock(); setLevel(+b.getAttribute('data-level')); });
      b.addEventListener('keydown', function (e) {
        var j = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % dbs.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i + dbs.length - 1) % dbs.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = dbs.length - 1;
        if (j === null) return;
        e.preventDefault();
        SFX.unlock();
        setLevel(+dbs[j].getAttribute('data-level'));
        dbs[j].focus();
      });
    });
    refreshDiffUI();
    if (el.btn_how2) el.btn_how2.addEventListener('click', openHelp);
    el.btn_help_close.addEventListener('click', closeHelp);
    el.help.addEventListener('click', function (e) { if (e.target === el.help) closeHelp(); });
    /* inert 미지원 환경용 가드 — 모달 밖으로 나간 포커스를 안으로 되돌린다 */
    document.addEventListener('focusin', function (e) {
      if (!e || !e.target) return;
      if (el.help && el.help.classList.contains('on')) focusInside(el.help, el.btn_help_close);
      else if (el.pause && el.pause.classList.contains('on')) focusInside(el.pause, el.btn_pause_resume);
    });
    if (el.btn_pause_resume) el.btn_pause_resume.addEventListener('click', function () { SFX.play('click'); setPaused(false); });
    if (el.btn_pause_help) el.btn_pause_help.addEventListener('click', openHelp);
    if (el.btn_pause_restart) el.btn_pause_restart.addEventListener('click', restartStage);
    if (el.btn_pause_quit) el.btn_pause_quit.addEventListener('click', function () { SFX.play('click'); setPaused(false); exitToTitle(); });
    /* 다른 앱·탭으로 넘어가면 자동으로 멈춘다 — 돌아왔을 때 제한 시간이 흘러 있지 않게 */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && screen === 'play' && S && !paused) setPaused(true, true);
    });
    el.btn_sound.textContent = SFX.enabled() ? '🔊' : '🔇';

    /* 도구 칩·HUD 높이가 바뀌면 캔버스를 다시 맞춘다 (폰트 로딩·줄바꿈 대응) */
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () {
        if (screen === 'play') layout();
      });
      var ctlEl = document.querySelector('.controls');
      var hudEl = document.querySelector('.hud');
      var headEl = document.querySelector('.play-head');
      [ctlEl, hudEl, headEl].forEach(function (n) { if (n) ro.observe(n); });
    }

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

    A.onReady = function () { if (S && G && A.buildStatic) A.buildStatic(G, view); };
    A.onSprite = function () { if (S && S.boss) layout(); };

    sizeTitle();
    requestAnimationFrame(frame);

    /* 테스트·검수용 디버그 API — 정답을 반환하므로 로컬(file:) + ?dev=1 일 때만 연다 */
    var isLocal = false;
    try { isLocal = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) || window.location.protocol === 'file:'; } catch (e) {}
    if (isLocal && /[?&]dev=1(?:&|$)/.test(window.location.search)) window.PickleUnit5 = {
      start: function (m, idx) { SFX.unlock(); newRun(m || 'campaign', idx || 0); },
      intro: openIntro,
      state: function () {
        if (!S) return null;
        var mis = S.mis;
        var ans = null, ask = null;
        if (mis) {
          ask = mis.m.ask;
          if (mis.kind === 'pick') {
            for (var i = 0; i < mis.opts.length; i++) if (mis.opts[i].ok) ans = { chip: mis.opts[i].t, index: i };
          } else {
            for (var j = 0; j < mis.crystals.length; j++) if (mis.crystals[j].code === null) ans = { a: mis.crystals[j].a, r: mis.crystals[j].r };
          }
        }
        return {
          screen: screen, mode: mode, phase: S.phase, stageIdx: S.stageIdx,
          kills: S.kills, goal: (curStage().goal.kills || 9), energy: S.energy, maxEnergy: S.maxEnergy,
          score: S.score, combo: S.combo, timeLeft: S.timeLeft,
          aim: S.aim, maxCombo: S.maxCombo, grace: S.grace || 0,
          run: run ? { maxCombo: run.maxCombo || 0, repairs: run.repairs || 0, attempts: run.attempts, correct: run.correct,
            firstTry: run.firstTry, total: run.total, mode: run.mode } : null,
          save: function () { return JSON.parse(JSON.stringify(save)); },
          pauseOn: paused,
          miss: mis ? {
            kind: mis.kind, ask: ask, code: mis.code, answer: ans, lockT: mis.lockT, lockMax: mis.lockMax,
            scene: mis.scene ? mis.scene.t : null,
            res: mis.res, wrong: mis.wrong,
            crystals: mis.kind === 'aim' ? mis.crystals.map(function (c) { return { a: c.a, ok: c.code === null }; }) : null,
            opts: mis.kind === 'pick' ? mis.opts.map(function (o) { return { t: o.t, ok: o.ok }; }) : null
          } : null,
          boss: S.boss ? { cores: S.boss.cores, shield: S.boss.shield } : null,
          G: G ? { cx: G.cx, cy: G.cy, R: G.R, px: G.px, py: G.py, pw: G.pw, ph: G.ph } : null,
          view: { w: view.w, h: view.h },
          stats: { a: S.stageStats.attempts, c: S.stageStats.correct, ft: S.stageStats.firstTry }
        };
      },
      aimAt: function (deg) { setAim(deg, true); },
      fire: function () { fire(); },
      paused: function () { return paused; },
      pause: function (on) { setPaused(on !== false); },
      answer: function () {
        var mis = S && S.mis;
        if (!mis) return false;
        if (mis.kind === 'pick') {
          for (var i = 0; i < mis.opts.length; i++) if (mis.opts[i].ok) { pickChip(i); return true; }
          return false;
        }
        for (var j = 0; j < mis.crystals.length; j++) if (mis.crystals[j].code === null) { setAim(mis.crystals[j].a, true); fire(); return true; }
        return false;
      },
      wrong: function () {
        var mis = S && S.mis;
        if (!mis) return false;
        if (mis.kind === 'pick') {
          for (var i = 0; i < mis.opts.length; i++) if (!mis.opts[i].ok) { pickChip(i); return true; }
          return false;
        }
        for (var j = 0; j < mis.crystals.length; j++) if (mis.crystals[j].code !== null) { setAim(mis.crystals[j].a, true); fire(); return true; }
        return false;
      },
      timeout: function () { if (S && S.mis) { S.mis.lockT = 0.01; } },
      drain: function () { if (S) S.timeLeft = 0.05; },
      level: function () { return level; },
      /* 변형 출제(fuzz 검산용) — 원본은 건드리지 않는 사본을 돌려준다 */
      variant: function (m) { return variantOf(m); },
      setLevel: function (v, quiet) { setLevel(v, quiet === true); },
      levelInfo: function () { return levelInfo(); },
      clockNow: function () { return clockFor(); },
      audit: function () {
        var bad = [];
        [1, 2].forEach(function (lv) {
          D.stagesFor(lv).forEach(function (st, si) {
            st.missions.forEach(function (m, mi) {
              var w = 'L' + lv + ' s' + (si + 1) + '#' + (mi + 1);
              if (m.kind === 'pick') {
                var ok = 0, codes = [];
                (m.opts || []).forEach(function (o) { if (o.ok) ok++; else codes.push(o.code); });
                if (ok !== 1) bad.push(w + ' ok=' + ok);
                if (!m.scene) bad.push(w + ' no scene');
                codes.forEach(function (c) { if (!D.codes[c]) bad.push(w + ' unknown code ' + c); });
                if (!D.codes[m.code]) bad.push(w + ' unknown mission code ' + m.code);
                return;
              }
              var okc = 0, seen = {};
              (m.crystals || []).forEach(function (c) {
                if (c.code === null) okc++;
                if (c.r > 0.92) bad.push(w + ' crystal r ' + c.r);
                if (seen[Math.round(c.a)]) bad.push(w + ' dup angle ' + c.a);
                seen[Math.round(c.a)] = 1;
                if (c.code !== null && !D.codes[c.code]) bad.push(w + ' unknown code ' + c.code);
              });
              if (okc !== 1) bad.push(w + ' ok=' + okc);
              if (!m.scene) bad.push(w + ' no scene');
            });
          });
        });
        return bad;
      },
      setSave: function (o) { save = Object.assign(save, o || {}); paintTitle(); },
      save: function () { return JSON.parse(JSON.stringify(save)); },
      prog: function () { return { stage: progStage(), cleared: progCleared(), best: curBest(), lv: lvKey() }; },
      clear: function () { if (S) { S.kills = (curStage().goal.kills || 9); if (S.boss) { S.boss.cores = 0; } stageClear(); } },
      layout: layout,
      view: function () { return view; },
      g: function () { return G; }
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
