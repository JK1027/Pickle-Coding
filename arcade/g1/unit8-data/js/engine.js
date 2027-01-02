/* ==========================================================================
   arcade/unit8-data/js/engine.js — 「데이터 팩트체크 · 통계 관제소」 엔진
   중1 수학 8단원 · 자료의 정리와 해석
   · 내려오는 원자료를 계급 칸에 넣어 히스토그램을 키운다 (분류)
   · 위조된 보고서의 틀린 칸·막대를 탭해 '적발!' 도장을 찍는다 (팩트체크)
   ========================================================================== */
(function () {
  'use strict';

  var D = window.ARC8, A = window.Art8, SFX = window.SFX8;
  var KEY = window.ArcadeSave.key(D.unit, D.gameId);
  /* 세이브 v3 — 1단계(쉬움)·2단계(도전)의 진행(stageLv)·완주(clearedLv)·교실 최고(bestLv)를
     단계별로 나눠 저장한다. 1단계에서 깬 스테이지·점수가 2단계 기록·진행과 섞이지 않게.
     허브 요약이 읽는 평면 stage·cleared·best 는 두 단계 중 더 나은 값으로 맞춰 둔다. */
  var SAVE_VERSION = 3;

  function $(id) { return document.getElementById(id); }
  var el = {};
  ['cv-title', 'btn-start', 'btn-continue', 'btn-timeattack', 'btn-endless', 'title-best', 'btn-reset',
    'diff-pick', 'diff-note', 'hud-lv', 'help-level', 'fact-count',
    'btn-sound', 'btn-how', 'btn-intro-back', 'intro-step', 'intro-dots', 'intro-badge', 'intro-name',
    'intro-concept', 'intro-text', 'intro-tip', 'intro-rounds', 'btn-intro-go', 'cv', 'wrap', 'cabinet',
    'prompt', 'timerfill', 'hud-badge', 'hud-name', 'hud-dots', 'hud-time', 'res-kills',
    'res-combo', 'pill-combo', 'hud-energy', 'hud-score', 'feed',
    'side-guide-stage', 'side-guide', 'side-progress', 'side-run', 'side-concept', 'side-codes',
    'clear-badge', 'clear-title', 'clear-conc', 'clear-rows', 'btn-clear-next', 'btn-clear-report',
    'btn-clear-home', 'combo-pop', 'toast', 'help', 'btn-help-close', 'btn-home',
    'report-mount', 'report-cert', 'report-best', 'record-ribbon', 'btn-report-again', 'btn-report-stage',
    'stage-banner', 'btn-report-home', 'pause', 'pause-meta', 'btn-pause-resume', 'btn-pause-help',
    'btn-pause-restart', 'btn-pause-quit', 'btn-pause-sound', 'help-guide', 'help-guide-name'].forEach(function (k) { el[k.replace(/-/g, '_')] = $(k); });
  el.app = document.querySelector('.app');   /* 모달(도움말·일시정지)이 열린 동안 배경을 inert로 잠그는 대상 */

  var ctx = el.cv.getContext('2d');
  var tctx = el.cv_title ? el.cv_title.getContext('2d') : null;

  var screen = 'title';
  var mode = 'campaign';
  var S = null, run = null, B = null;
  var paused = false;
  var navAt = 0;             /* 화면 전환 직후 Enter 연타·키 반동으로 다음 화면까지 건너뛰지 않게 */
  var taskSeq = 0;           /* 카드 정적 레이어 캐시 키 — 문항마다 새 id */
  function defaultSave() {
    return {
      version: SAVE_VERSION, stage: 0, cleared: false, best: {},
      stageLv: { '1': 0, '2': 0 }, clearedLv: { '1': false, '2': false },
      bestLv: { '1': blankBest(), '2': blankBest() },
      timeattack: {}, endless: {}, misses: {},
      /* [R9] 단계별 누적 플레이 시간(ms) — 이어하기로 돌아와도 앞서 깬 스테이지의 걸린 시간까지 합친다 */
      elapsedLv: { '1': 0, '2': 0 }, level: 1, levelPicked: false, updatedAt: ''
    };
  }
  var save = defaultSave();
  var level = 1;   /* 지금 판의 난이도 — 1단계(쉬움, 기본) / 2단계(도전, 기존) */
  var view = { w: 360, h: 640, dpr: 1, tall: true };
  var lastTs = 0, titleAt = 0;
  var kbModeGlobal = false;   /* 키보드를 한 번 쓰면 번호 배지·포커스 링을 계속 보여 준다 */
  /* 멈춘 시간·연출 시간은 플레이 타임에서 뺀 게임 시간(run.gameMs)만 센다.
     예전 벽시계 계산은 스테이지 클리어 화면을 읽는 시간까지 포함했다. */
  function blankBest() { return {}; }
  /* 타임어택 시작 유예 — 시작 배너(⏱ 60초 타임어택)를 읽는 동안 60초가 깎이지 않게.
     형제 단원과 같은 기준(1.55초, 모션 줄이기 0.95초). taStart·taEnd 를 유예만큼 뒤로 밀어 두어
     일시정지하면 유예와 시계가 함께 멈춘다(setPaused 가 둘 다 민다). */
  var REDUCED = false;
  try { REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (eRm) {}
  var TA_GRACE_MS = REDUCED ? 950 : 1550;
  function taInGrace() { return mode === 'timeattack' && !!S && !!S.taStart && performance.now() < S.taStart; }
  function gameElapsed() { return (run && run.gameMs) ? Math.round(run.gameMs) : 0; }
  /* [R10] 타임어택 '걸린 시간'은 벽시계 — update의 dt가 0.05에서 잘려 저프레임 기기(10fps)에서는
     gameMs가 실제의 절반만 쌓였다(실측 10fps: 벽시계 60초 → 리포트 30초). 60초 마감(taEnd)과 같은
     벽시계 기준(S.taStart, 일시정지 동안 미룬 몫 포함)으로 잰다. 시작 유예·일시정지·오답 벌점은
     taStart·taEnd 가 이미 반영하므로 60초를 넘기지 않는다 */
  function taElapsedMs() {
    if (!S || !S.taStart) return 0;
    return Math.max(0, Math.min(60000, Math.round(performance.now() - S.taStart)));
  }
  /* [R9] 이어하기로 돌아온 판의 걸린 시간 = 앞서 깬 스테이지들의 누적(elapsedLv) + 이번 구간의 게임 시간 */
  function runElapsedMs() {
    if (run && run.mode === 'timeattack') return taElapsedMs();
    return (run && run.priorMs ? run.priorMs : 0) + gameElapsed();
  }

  /* ------------------------------------------------------------------ save */
  var SCORE_CAP = 9999999, MISS_CAP = 9999, ELAPSED_CAP = 21600000;   /* [R9] 점수 999만·누적 6시간 */
  var ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})$/;
  function lvKey() { return level === 2 ? '2' : '1'; }
  /* [R8] 저장값은 자기 키(hasOwnProperty)만 읽는다 — 프로토타입 이름이 섞여도 코드·진행으로 새지 않게 */
  function own(o, k) { return !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k); }
  /* [R9] 숫자로 읽히는 값(숫자·숫자 문자열)만 수로 본다 — true/배열/객체/빈 문자열은 버린다 */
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
  /* [R9] 정제 결과가 저장된 원본과 같은지 비교용 — 키 순서와 무관하게 문자열로 만든다.
     다르면(상한 넘은 값·프로토타입 열쇠·낡은 형식·깨진 저장) loadSave에서 바로 다시 쓴다 */
  function stableStr(v) {
    if (v === undefined) return 'null';
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(stableStr).join(',') + ']';
    return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + stableStr(v[k]); }).join(',') + '}';
  }
  function stagesCountFor(k) { return D.stagesFor(k === '2' ? 2 : 1).length; }
  /* [R8] 손상 저장값 상한 정제 — stageLv["1"]=999 같은 값이 진행 5/5 로 잘려 보여도
     저장·허브 요약에는 999 가 그대로 남았다. 0..그 단계의 스테이지 수로 잘라 저장한다.
     [R9] 1e30 같은 거대 수도 parseInt('1e+30')=1 로 남기지 않고 수로 읽어 상한(5)까지 자른다 */
  function cleanStage(v, k) {
    return capInt(v, stagesCountFor(k));
  }
  function cleanBest(b) {
    /* [R4] 손상 저장값의 문자열 점수('9999')·배열은 기록으로 받지 않는다 — 숫자만 통과 */
    if (!b || typeof b !== 'object' || Array.isArray(b)) return blankBest();
    var out = {};
    var sc = own(b, 'score') ? b.score : NaN;
    /* [R9] 0점 완주(타임어택·무한)도 첫 기록으로 저장된다 — 0 이상 숫자만, 음수·거대 수는 상한으로 */
    if (typeof sc === 'number' && isFinite(sc) && sc >= 0) out.score = Math.min(SCORE_CAP, Math.floor(sc));
    /* [R5] 등급은 점수가 있을 때만 S/A/B/C, 정답률은 0~1 숫자만 보관 */
    if (out.score > 0 && typeof b.grade === 'string' && /^[SABC]$/.test(b.grade)) out.grade = b.grade;
    var ac = own(b, 'accuracy') ? b.accuracy : NaN;
    if (out.score !== undefined && typeof ac === 'number' && isFinite(ac)) out.accuracy = Math.max(0, Math.min(1, ac));
    return out;
  }
  /* [R5] 손상된 오개념 집계 정리 — 아는 코드의 양의 정수만 남긴다('abc'·음수·프로토타입 이름 차단) */
  function cleanMisses(m) {
    if (!m || typeof m !== 'object' || Array.isArray(m)) return {};
    var out = {};
    Object.keys(m).forEach(function (k) {
      if (!own(D.codes, k) || !own(m, k)) return;
      var n = numOf(m[k]);
      if (n === n && n > 0) out[k] = Math.min(MISS_CAP, Math.floor(n));
    });
    return out;
  }
  /* 지금 단계의 진행 — 단계별 배열에서 바로 읽는다 (평면 stage·cleared 는 허브 요약용) */
  function progStage() { return Math.max(0, Math.min(stageCount(), parseInt(save.stageLv[lvKey()], 10) || 0)); }
  function progCleared() { return !!save.clearedLv[lvKey()]; }
  function curBest() { return save.bestLv[lvKey()] || {}; }
  /* 허브가 읽는 평면 stage·cleared·best 를 두 단계 중 더 나은 값으로 맞춘다 */
  function syncFlat() {
    save.stage = Math.max(cleanStage(save.stageLv['1'], '1'), cleanStage(save.stageLv['2'], '2'));
    save.cleared = !!(save.clearedLv['1'] || save.clearedLv['2']);
    var a = save.bestLv['1'] || {}, b = save.bestLv['2'] || {};
    save.best = ((b.score || 0) > (a.score || 0)) ? b : a;
  }
  function loadSave() {
    var raw = window.ArcadeSave.read(KEY, null);
    var rawStr = '';
    try { rawStr = localStorage.getItem(KEY) || ''; } catch (e0) { rawStr = ''; }
    /* 기본값으로 시작한다 — '기록 지우기' 뒤에는 저장값이 없어도 메모리의 옛 기록까지 비운다 */
    save = defaultSave();
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      save.levelPicked = own(raw, 'levelPicked') && raw.levelPicked === true;   /* [R5] 문자열 'yes' 같은 참 같은 값은 2단계 선택으로 치지 않는다 */
      save.level = (save.levelPicked && own(raw, 'level') && raw.level === 2) ? 2 : 1;
      save.timeattack = cleanBest(own(raw, 'timeattack') ? raw.timeattack : null);
      save.endless = cleanBest(own(raw, 'endless') ? raw.endless : null);
      save.misses = cleanMisses(own(raw, 'misses') ? raw.misses : null);
      /* [R5] 마지막 저장 시각은 ISO 형식만 보관 — 숫자·태그 문자열이 그대로 남지 않게 */
      save.updatedAt = (own(raw, 'updatedAt') && typeof raw.updatedAt === 'string' && raw.updatedAt.length <= 40 && ISO_RE.test(raw.updatedAt)) ? raw.updatedAt : '';
      var oldBest = cleanBest(own(raw, 'best') ? raw.best : null);
      var slRaw = own(raw, 'stageLv') && raw.stageLv && typeof raw.stageLv === 'object' && !Array.isArray(raw.stageLv) ? raw.stageLv : null;
      if (slRaw) {
        /* v3 — 단계별 저장을 그대로 읽는다 (자기 키만, 진행은 0..스테이지 수로 자른다).
           [R9] clearedLv·bestLv 도 평범한 객체일 때만 읽는다 — 배열 [false,true,...] 이 완주·기록으로 새지 않게 */
        var clRaw = own(raw, 'clearedLv') && raw.clearedLv && typeof raw.clearedLv === 'object' && !Array.isArray(raw.clearedLv) ? raw.clearedLv : null;
        var blRaw = own(raw, 'bestLv') && raw.bestLv && typeof raw.bestLv === 'object' && !Array.isArray(raw.bestLv) ? raw.bestLv : null;
        ['1', '2'].forEach(function (k) {
          save.stageLv[k] = cleanStage(own(slRaw, k) ? slRaw[k] : 0, k);
          save.clearedLv[k] = !!(clRaw && own(clRaw, k) && clRaw[k] === true);   /* [R4] 'yes' 같은 참 같은 값은 완주로 치지 않는다 */
          save.bestLv[k] = cleanBest(blRaw && own(blRaw, k) ? blRaw[k] : null);
        });
      } else if (own(raw, 'prog') && raw.prog && typeof raw.prog === 'object' && !Array.isArray(raw.prog)) {
        /* v2(prog) → 진행은 단계별로 옮기고, 공용 best 는 지금 단계 것으로 */
        ['1', '2'].forEach(function (k) {
          if (!own(raw.prog, k)) return;
          var p = raw.prog[k];
          if (p && typeof p === 'object' && !Array.isArray(p)) {
            save.stageLv[k] = cleanStage(own(p, 'stage') ? p.stage : 0, k);
            save.clearedLv[k] = own(p, 'cleared') && p.cleared === true;
          }
        });
        var kb = save.level === 2 ? '2' : '1';
        if (oldBest.score > 0) save.bestLv[kb] = oldBest;
      } else {
        /* v1(평면) → 지금 단계의 진행·기록으로 옮겨 받는다 */
        var k1 = save.level === 2 ? '2' : '1';
        save.stageLv[k1] = cleanStage(own(raw, 'stage') ? raw.stage : 0, k1);
        save.clearedLv[k1] = own(raw, 'cleared') && raw.cleared === true;
        if (oldBest.score > 0) save.bestLv[k1] = oldBest;
      }
      /* [R9] 단계별 누적 걸린 시간 — 0..6시간 정수만 */
      var elRaw = own(raw, 'elapsedLv') && raw.elapsedLv && typeof raw.elapsedLv === 'object' && !Array.isArray(raw.elapsedLv) ? raw.elapsedLv : null;
      ['1', '2'].forEach(function (k) {
        save.elapsedLv[k] = elRaw ? capInt(own(elRaw, k) ? elRaw[k] : 0, ELAPSED_CAP) : 0;
        /* 완주 기록이 있으면 진행도 끝까지 — 손상값 때문에 '진행 2/5 (완주)'처럼 어긋나 보이지 않게 */
        if (save.clearedLv[k] && save.stageLv[k] < stagesCountFor(k)) save.stageLv[k] = stagesCountFor(k);
      });
    }
    level = levelFromSave(save);
    syncFlat();
    /* [R9] 정제 결과가 저장된 원본과 다르면(상한 넘은 값·프로토타입 열쇠·모르는 키·낡은 형식·깨진 JSON)
       바로 다시 써 둔다 — 화면만 정리되고 저장·허브 요약에는 손상값이 남던 것.
       정상 저장은 키 순서와 무관하게 같으므로 다시 쓰지 않는다(updatedAt 유지) */
    if (rawStr && (raw === null || typeof raw !== 'object' || Array.isArray(raw) || stableStr(raw) !== stableStr(save))) writeSave();
  }
  function writeSave() {
    save.version = SAVE_VERSION;
    syncFlat();
    save.updatedAt = window.ArcadeSave.nowIso();
    window.ArcadeSave.write(KEY, save);
  }

  /* ------------------------------------------------------------------ 난이도
     예전 세이브(level 키 없음)는 1단계로 열리고 기존 진행(stage)은 그대로 쓴다.
     사용자가 타이틀에서 2단계를 직접 고른 기록(levelPicked)이 있을 때만 2단계로 기억한다. */
  function levelFromSave(sv) { return (sv && sv.levelPicked && sv.level === 2) ? 2 : 1; }
  function levelInfo() { return D.levelInfo(level); }
  function stageList() { return D.stagesFor(level); }
  function stageCount() { return stageList().length; }
  function totalRounds() {
    return stageList().reduce(function (a, st) { return a + (st.rounds ? st.rounds.length : 0); }, 0);
  }

  /* ------------------------------------------------------------------ util */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  /* 받침에 맞는 조사 — '은(는)' 대신 자연스러운 한국어로 */
  function josa(s, withB, withoutB) {
    var t = String(s === null || s === undefined ? '' : s).trim().replace(/[\)\]\.!,?"'”’]+$/, '');
    var ch = t.charAt(t.length - 1), c = ch.charCodeAt(0);
    if (c >= 0xAC00 && c <= 0xD7A3) return ((c - 0xAC00) % 28) ? withB : withoutB;
    if (ch >= '0' && ch <= '9') return '013678'.indexOf(ch) >= 0 ? withB : withoutB;
    return withoutB;
  }

  /* --------------------------------------------------------------- 화면 전환 */
  function show(name) {
    screen = name;
    var list = document.querySelectorAll('.screen');
    for (var i = 0; i < list.length; i++) list[i].classList.toggle('on', list[i].getAttribute('data-screen') === name);
    document.body.classList.toggle('playing', name === 'play');
    if (name === 'play') layout();
    else {
      document.body.classList.remove('fever');
      /* 정답 표시·도장·피드백이 클리어/리포트 화면 뒤에 잔존하지 않게 */
      clearFeed();
      if (S) { S.marks = {}; S.guideSpot = -1; S.stamp = null; S.feverT = 0; }
    }
    /* 화면을 옮기면 지난 화면의 안내 토스트를 지운다 (제목의 난이도 안내가 인트로 버튼을 덮지 않게) */
    if (el.toast) { clearTimeout(toast._t); el.toast.classList.remove('show'); }
    /* 숨은 화면에 남은 포커스를 풀어 준다 — 다음 화면에서 Enter가 엉뚱한 버튼을 누르지 않게 */
    var ae = document.activeElement;
    if (ae && ae !== document.body && ae.blur && ae.offsetParent === null) { try { ae.blur(); } catch (e0) {} }
    /* 화면에 맞춰 배경음악 전환 — 제목·인트로는 잔잔하게, 플레이는 또각이게 */
    if (SFX.music) SFX.music(name);
    syncModalInert();
    /* [R6] 타이틀 캔버스는 화면이 보일 때만 실제 상자를 잴 수 있다 — 플레이 중 창을 회전·확대한 뒤
       타이틀로 돌아오면 숨은 상태에서 잡힌 320×320 기본 크기로 그려져 그림이 찌그러졌다.
       타이틀을 보여 준 직후 실제 크기로 다시 맞춘다. */
    if (name === 'title') sizeTitle();
    window.scrollTo(0, 0);
  }
  function navGo(ms) {
    var t = performance.now();
    if (t - navAt < (ms || 420)) return false;
    navAt = t; return true;
  }
  function focusedButton() {
    var ae = document.activeElement;
    return !!(ae && ae !== document.body && ae.offsetParent !== null && (ae.tagName === 'BUTTON' || ae.tagName === 'A'));
  }
  /* 모달(도움말·일시정지)이 열려 있는 동안 배경 .app을 inert로 잠그고(포인터·Tab·스크린리더가
     뒤 화면으로 새지 않게), inert 미지원 환경은 focusin 가드가 밖으로 나간 포커스를 돌려놓는다.
     창을 닫으면 열기 전 포커스로 복귀한다 — 단 플레이 화면 버튼은 blur만 한다
     (다시 포커스가 남아 다음 Enter가 그 버튼을 누르지 않게). */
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
  /* 모달(도움말·일시정지)이 떠 있을 때 Tab 포커스가 그 안에서만 돌게 한다.
     [R3] 예전에는 Tab이 뒤 화면 버튼으로 빠져나가서
     · 타이틀 도움말에서 '관제 시작'에 포커스가 간 채 Enter를 누르면 도움말 뒤에서 인트로가 열렸고,
     · 일시정지에서 연 도움말에서 '계속하기'에 포커스가 간 채 Enter를 누르면
       도움말을 보는 동안 판이 다시 흐르거나 '나가기'로 타이틀까지 튕겼다. */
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
    try { list[next].focus(); } catch (ef) {}
  }
  function toast(msg) {
    if (!el.toast) return;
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

  /* ------------------------------------------------------------------ 멈춤
     ✕·Esc는 바로 나가지 않고 멈춤 카드를 연다. 교실에서 잘못 눌러 판을 날리지 않게. */
  function canPause() { return screen === 'play' && !!S && S.phase !== 'clear' && !S.dying; }
  function pauseMeta() {
    if (!el.pause_meta) return;
    if (!S) { el.pause_meta.textContent = ''; return; }
    var bits = [];
    var st2 = curStage();
    bits.push(mode === 'campaign' ? (st2.badge + ' ' + st2.name) : (mode === 'timeattack' ? '⏱ 60초 타임어택' : '∞ 무한 감찰'));
    bits.push('검사 ' + S.solved + '/' + (mode === 'campaign' ? S.totalRounds : '∞'));
    bits.push('점수 ' + S.score);
    el.pause_meta.textContent = bits.join(' · ');
  }
  function syncPauseSound() {
    if (!el.btn_pause_sound) return;
    var on = SFX.enabled();
    el.btn_pause_sound.textContent = on ? '🔊 켜짐' : '🔇 꺼짐';
    el.btn_pause_sound.classList.toggle('ghost', !on);
  }
  function setPaused(v) {
    var was = paused;
    paused = !!v;
    /* 타임어택은 벽시계로 재므로 멈춘 동안의 시간만큼 시작·마감 시각을 미룬다 */
    if (S && mode === 'timeattack' && S.taEnd) {
      if (paused && !was) S.taPauseAt = performance.now();
      else if (!paused && was && S.taPauseAt) {
        var hold = performance.now() - S.taPauseAt;
        S.taStart += hold; S.taEnd += hold; S.taPauseAt = 0;
      }
    }
    if (paused && !was) pauseReturnFocus = document.activeElement;
    if (el.pause) el.pause.classList.toggle('on', paused);
    if (SFX.pauseMusic) SFX.pauseMusic(paused);
    syncModalInert();
    if (!paused) {
      lastTs = 0;
      /* 멈춤 카드 안에 있던 포커스를 풀어 준다 */
      if (el.pause && document.activeElement && el.pause.contains(document.activeElement)) { try { document.activeElement.blur(); } catch (e0) {} }
      var back = pauseReturnFocus; pauseReturnFocus = null;
      if (was) restoreFocusToGame(back);
      return;
    }
    /* 멈춤 버튼 이름은 모드에 맞게 — 타임어택·무한은 '스테이지'가 없다 */
    if (el.btn_pause_restart) el.btn_pause_restart.textContent = mode === 'campaign' ? '이 스테이지 처음부터' : '처음부터 다시';
    /* 키보드 사용자가 Enter로 바로 계속하기 — 포커스를 멈춤 카드로 옮긴다 */
    if (el.btn_pause_resume) { try { el.btn_pause_resume.focus(); } catch (e1) {} }
    syncModalInert();
    pauseMeta();
    syncPauseSound();
    SFX.play('click');
  }
  /* '이 스테이지 처음부터' — 버린 판의 시도·오개념·최고 콤보는 이 판 집계에서 되돌린다.
     (다른 스테이지에서 쌓은 점수·진행은 그대로 이어 간다) */
  function rollbackRunMark() {
    var mk = S && S.runMark;
    if (!mk || !run) return;
    run.attempts = mk.attempts; run.correct = mk.correct;
    run.firstTry = mk.firstTry; run.total = mk.total;
    run.maxCombo = mk.maxCombo || 0;
    run.gameMs = mk.gameMs || 0;   /* [R9] 버린 시도의 걸린 시간은 리포트에서 빼 준다 */
    run.misses = JSON.parse(JSON.stringify(mk.misses));
  }
  function restartStage() {
    if (!S) return;
    var idx = S.stageIdx, m0 = mode;
    setPaused(false);
    SFX.play('click');
    if (m0 === 'campaign') { rollbackRunMark(); startStage(idx); toast('이 스테이지를 처음부터 시작해요'); }
    else { flushMisses(); newRun(m0, 0); toast('처음부터 다시 시작해요'); }   /* [R5] 버린 판에서 틀린 오개념은 기록에 남긴다 */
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

  function boardRect(w, h) {
    /* 아주 낮은 가로 화면(누운 휴대폰)은 여백을 두면 보드가 너무 작아진다 → 꽉 채운다 */
    if (w / h > 1.12 && h > 430) return { x: w * 0.135, y: h * 0.075, w: w * 0.73, h: h * 0.85 };
    return { x: w * 0.045, y: h * 0.035, w: w * 0.91, h: h * 0.93 };
  }

  function layout() {
    var shell = document.querySelector('.play-shell');
    var hudEl = document.querySelector('.hud');
    var headEl = document.querySelector('.play-head');
    var ctlEl = document.querySelector('.controls');
    var vw = window.innerWidth, vh = window.innerHeight;
    /* v16 모바일 풀블리드: 600px 이하 세로 화면에서는 캔버스가 좌우 여백·흰 액자
       없이 화면 폭을 그대로 꽉 채우고, 높이는 cabinet의 남은 세로 공간을 모두 쓴다.
       종전 9:16 고정은 360×640에서 폭 285px(79.2%)로 줄고 390×844에서도 좌우 4px+흰 링
       6px이 남았다. HUD·프롬프트·하단 안내만 좌우 6px씩 안쪽으로 들인다.
       768 태블릿·PC 와이드·가로 휴대폰 레이아웃은 그대로다(park.css 풀블리드 규칙과 같은 기준). */
    var fullBleed = vw <= 600 && vh >= vw;
    var cabW = el.cabinet ? el.cabinet.clientWidth : 0;
    var cabH = el.cabinet ? el.cabinet.clientHeight : 0;
    var cw = Math.max(300, cabW || 360);
    var shellH = shell ? shell.clientHeight : 0;
    if (shellH < 200) shellH = window.innerHeight - 20;
    var used = (hudEl ? hudEl.offsetHeight : 44) + (headEl ? headEl.offsetHeight : 46) +
      (ctlEl ? ctlEl.offsetHeight : 18) + 26;
    var ch = Math.max(220, shellH - used);
    var asp, w, h;
    if (fullBleed) {
      /* CSS(park.css ≤600px 세로)에서 cabinet 패딩·화면 좌우 패딩이 0이므로
         cabinet의 client 크기가 곧 화면에 꽉 찬 캔버스 크기다. 문항이 바뀌어 프롬프트가
         2줄이 돼도 캔버스가 하단 안내를 덮지 않게 cabinet 높이로 한 번 더 막는다. */
      w = Math.max(200, Math.floor(Math.min(cabW || vw, vw)));
      h = Math.max(180, Math.floor(cabH || ch));
      if (h > ch + 40) h = Math.floor(ch + 40);
      asp = w / h;
    } else {
      if (vw >= 1024) asp = clamp(cw / ch, 1.28, 1.74);
      else if (vw >= 768) asp = (cw / ch > 1.15) ? 1.42 : 0.80;
      else asp = 0.5625;
      /* 가로로 눕힌 휴대폰(높이 520 이하)은 세로가 모자라 세로 틀·태블릿 비율이 넘친다 → 와이드 틀 */
      if (vw > vh && vh <= 520) asp = clamp(cw / ch, 1.6, 2.3);
      w = Math.min(cw, vw - 8); h = w / asp;
      if (h > ch) { h = ch; w = h * asp; }
      w = Math.max(240, Math.round(w));
      h = Math.round(h);
      /* 높이가 모자란 화면에서 300px을 억지로 채우면 프롬프트·조작 안내를 덮는다 → 남은 높이 안에서만 */
      if (h < 300) h = Math.max(h, Math.min(300, Math.floor(ch)));
    }
    el.wrap.style.width = w + 'px';
    el.wrap.style.height = h + 'px';
    el.wrap.style.maxWidth = '100%';
    /* 풀블리드일 때만 HUD·프롬프트·하단 안내를 캔버스 폭에서 좌우 6px씩 들인다.
       그 밖의 화면(태블릿·PC·가로 휴대폰)에서는 종전처럼 100% 폭을 쓴다. */
    var chromeW = fullBleed ? Math.max(0, w - 12) : '';
    if (hudEl) hudEl.style.width = chromeW === '' ? '' : chromeW + 'px';
    if (headEl) headEl.style.width = chromeW === '' ? '' : chromeW + 'px';
    if (ctlEl) ctlEl.style.width = chromeW === '' ? '' : chromeW + 'px';

    var oldB = B, oldW = view.w, oldH = view.h, oldTall = view.tall;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    el.cv.width = Math.round(w * dpr);
    el.cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view.w = w; view.h = h; view.dpr = dpr; view.tall = h > w * 1.08; view.full = fullBleed;
    B = boardRect(w, h);
    /* [R8] 보드 크기가 바뀌면(회전·창 크기 변경) 낙하 중인 자료 위치를 새 보드로 옮긴다 */
    if (S && oldB && (oldW !== w || oldH !== h)) remapFileChip(oldB, oldTall);
    if (A.buildStatic) A.buildStatic(w, h, view.tall, B, dpr);   /* 배경+보드 정적 레이어 */
    if (tctx) sizeTitle();
    if (S) S.redraw = true;   /* 멈춘 중에 창 크기가 바뀌어도 화면이 비지 않게 */
  }

  /* ------------------------------------------------------------------ 시작 */
  function newRun(m, stageIdx) {
    mode = m;
    /* [R9] 이어하기·스테이지 선택으로 진행 중 스테이지에 들어가면 앞서 깬 스테이지들의
       누적 시간(elapsedLv)을 물려받는다 — 리포트 '걸린 시간'이 이어하기 이후만 세어졌다.
       ①부터 새로 시작하는 판은 0에서 새로 세고, 완주한 뒤 스테이지를 골라 여는 단독 판은
       앞 여정 시간을 물려받지도 elapsedLv를 덮어쓰지도 않는다 */
    var si0 = stageIdx || 0, priorMs = 0, priorOn = true;
    if (m === 'campaign') {
      if (si0 === 0) save.elapsedLv[lvKey()] = 0;
      else if (!progCleared()) priorMs = capInt(save.elapsedLv[lvKey()], ELAPSED_CAP);
      else priorOn = false;
    }
    run = { mode: m, level: level, gameMs: 0, elapsedMs: 0, priorMs: priorMs, priorOn: priorOn, stages: [], misses: {}, missMark: {}, attempts: 0, correct: 0, firstTry: 0, total: 0, maxCombo: 0, cleared: false, carry: 0 };
    startStage(si0);
  }

  function startStage(idx) {
    var st = stageList()[idx] || stageList()[0];
    var energy = mode === 'campaign' ? 5 : (mode === 'endless' ? 3 : 4);
    var cards = st.rounds.filter(function (r) { return r.kind === 'card'; }).length;
    S = {
      mode: mode,
      stageIdx: mode === 'campaign' ? idx : 0,
      phase: 'run',
      t: 0,
      roundIdx: 0,
      rounds: mode === 'campaign' ? st.rounds.slice() : [],
      task: null,
      counts: [], leaves: [], bins: [],
      chip: null, flies: [], texts: [],
      queue: [], spawnDelay: 0,
      marks: {}, guideSpot: -1, kbFocus: -1, kbMode: kbModeGlobal, fileGuide: -1,
      repairs: 0, stageStartScore: 0, retryQueue: [], retryUsed: {}, retryCount: 0, dying: false,
      timeLeft: 0, clock: 0, limitT: 0, lastSec: 99,
      /* 60초 타임어택 벽시계 — 실제 경과로 60초를 잰다 (dt 합산은 느린 기기에서 60초가 더 길어졌다).
         시작 배너를 읽는 유예(TA_GRACE_MS) 뒤부터 시계가 줄어든다 — 예전에는 배너 2초 동안
         이미 60초가 깎여 출발부터 손해였다. limitT 는 0에서 잘리므로 유예 동안 HUD 는 60초. */
      taStart: mode === 'timeattack' ? performance.now() + TA_GRACE_MS : 0,
      taEnd: mode === 'timeattack' ? performance.now() + TA_GRACE_MS + 60000 : 0,
      taPauseAt: 0,
      /* 스테이지 시작 배너(2초)가 카드 머리·안내를 덮는 동안에는 카드 제한 시간도 줄지 않는다.
         예전에는 '다음 스테이지' 직후 첫 카드가 배너에 가린 2초를 그대로 잃었다. */
      bannerT: 2.0,
      energy: energy, maxEnergy: energy,
      score: (mode === 'campaign' && run && run.carry) ? run.carry : 0,
      combo: 0, maxCombo: (mode === 'campaign' && run) ? (run.maxCombo || 0) : 0, feverT: 0, feverCd: 0,
      solved: 0, totalRounds: mode === 'campaign' ? st.rounds.length : 0,
      shake: 0, flash: 0, flashColor: '#ffd166',
      sub: blankSub(),
      boss: (mode === 'campaign' && st.boss) ? { layers: st.boss, hp: cards, max: cards, hit: 0 } : null,
      stageStats: { attempts: 0, correct: 0, firstTry: 0, total: 0, misses: {} },
      /* 이 스테이지를 시작할 때의 판 집계 — 재시작하면 여기로 되돌린다 */
      runMark: (mode === 'campaign' && run) ? {
        attempts: run.attempts, correct: run.correct, firstTry: run.firstTry, total: run.total,
        maxCombo: run.maxCombo || 0, gameMs: run.gameMs || 0,
        misses: JSON.parse(JSON.stringify(run.misses))
      } : null
    };
    S.stageStartScore = S.score;
    if (mode !== 'campaign') {
      S.rounds = [procTask()];
      S.totalRounds = 0;
    }
    /* 타임어택은 시작 유예 동안의 시간을 리포트 '걸린 시간'에 넣지 않는다 — 실제로 60초를 산다 */
    if (S.boss) setTimeout(function () { SFX.play('bossSpawn'); }, 260);
    layout();
    show('play');
    syncHud();
    syncSide();
    startRound(0);
    showBanner();
    SFX.play('start');
  }

  function curStage() {
    var arr = stageList();
    return arr[S ? S.stageIdx : 0] || arr[0];
  }

  function procTask() {
    if (Math.random() < 0.26) {
      var base = (mode === 'timeattack' ? 4.0 : 5.0) + (level === 1 ? 2.4 : 0);
      return D.genFile(Math.max(level === 1 ? 5.4 : 3.2, base - Math.min(1.6, (S ? S.solved : 0) * 0.06)), level);
    }
    return D.genCard(level === 2 ? 2 : 1);
  }

  function showBanner() {
    if (!el.stage_banner) return;
    var st = curStage();
    var badge = mode === 'campaign' ? st.badge : (mode === 'timeattack' ? '⏱' : '∞');
    var name = mode === 'campaign' ? st.name : (mode === 'timeattack' ? '60초 타임어택' : '무한 감찰');
    el.stage_banner.innerHTML = '<b>' + esc(badge) + '</b><span>' + esc(name) + '</span>';
    el.stage_banner.classList.remove('on');
    void el.stage_banner.offsetWidth;
    el.stage_banner.classList.add('on');
    clearTimeout(showBanner._t);
    showBanner._t = setTimeout(function () { el.stage_banner.classList.remove('on'); }, 2000);
  }

  /* ------------------------------------------------- 문항 준비(랜덤화·누설 차단)
     data.js 문항은 answer=0 편중이 심하고 보기 순서가 고정이라, 엔진이 사본을 만들어
     ① 보기(claims) 순서 ② spots 순서 ③ 두 집단 좌우 ④ 파일 자료 순서를 섞고 answer를 다시 맞춘다.
     원본(data) 객체는 건드리지 않는다 — 재시작하면 새로 섞인다. */
  function blankSub() {
    return { phase: 'run', wrongs: 0, timeouts: 0, doneT: 0, hinted: false, revealed: false, tried: {}, bossRegen: false };
  }
  function shuffleArr(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function cloneTask(t) { return JSON.parse(JSON.stringify(t)); }
  function prepareTask(raw) {
    var task = cloneTask(raw);
    delete task._id;
    if (task.kind === 'file') {
      shuffleArr(task.nums || []);
    } else if (task.card) {
      var c = task.card;
      if (c.type === 'claim' && c.claims && c.claims.length > 1) {
        var order = shuffleArr(c.claims.map(function (_, i) { return i; }));
        var remap = {};
        order.forEach(function (oldIdx, newIdx) { remap[oldIdx] = newIdx; });
        c.claims = order.map(function (oldIdx) { return c.claims[oldIdx]; });
        (task.spots || []).forEach(function (sp) { if (sp.c !== undefined) sp.c = remap[sp.c]; });
      }
      if (c.groups && c.groups.length === 2 && Math.random() < 0.5) c.groups.reverse();
      if (task.reveal && task.reveal.groups && task.reveal.groups.length === 2 && Math.random() < 0.5) task.reveal.groups.reverse();
      if (task.spots && task.spots.length > 1) {
        var idx = shuffleArr(task.spots.map(function (_, i) { return i; }));
        var oldSpots = task.spots;
        task.spots = idx.map(function (i) { return oldSpots[i]; });
        var ansSpot = task.spots[idx.indexOf(task.answer)];
        /* 다각형 'end' 스팟은 마지막 막대와 영역이 겹친다 — 탭은 spots 순서로 먼저 맞는 곳을 고르므로
           end 가 마지막 막대보다 앞에 있어야 열린 끝을 탭했을 때 막대로 새지 않는다
           (data.js fixEndPriority 와 같은 규칙을 prepareTask 의 무작위 섞기 뒤에도 적용). */
        if (c.type === 'bars') {
          var lastI = (c.values || []).length - 1, endIdx = -1, barIdx = -1;
          task.spots.forEach(function (sp, i2) { if (sp.end) endIdx = i2; if (sp.i === lastI) barIdx = i2; });
          if (endIdx >= 0 && barIdx >= 0 && endIdx > barIdx) {
            var endSpot = task.spots.splice(endIdx, 1)[0];
            task.spots.splice(barIdx, 0, endSpot);
          }
        }
        task.answer = ansSpot ? task.spots.indexOf(ansSpot) : task.answer;
      }
    }
    task._id = ++taskSeq;
    return task;
  }
  /* 틀린 오개념 변형 재출제 — 캠페인: 같은 문항을 보기·좌우를 다시 섞어 2검사 뒤에,
     타임어택·무한: 같은 코드의 생성 문항을 찾아 진짜 변형으로. 코드당 1회, 스테이지당 최대 2건. */
  function queueRetry(task) {
    if (!S || !task || task._retry || task.kind !== 'card') return;
    var code = task.code || 'wrong-spot';
    if (S.retryUsed[code] || S.retryCount >= 2) return;
    S.retryUsed[code] = 1; S.retryCount++;
    var copy = null;
    if (D.genRetry) { try { copy = D.genRetry(code, level === 2 ? 2 : 1); } catch (err) { copy = null; } }
    if (!copy && mode !== 'campaign') {
      for (var t = 0; t < 14 && !copy; t++) {
        var g = D.genCard(level === 2 ? 2 : 1);
        if (g.code === code) copy = g;
      }
    }
    if (!copy) copy = cloneTask(task);
    copy._retry = true; delete copy._id;
    copy.prompt = '복습 검사 — ' + copy.prompt;
    if (mode === 'campaign') {
      var at = Math.min(S.roundIdx + 3, S.rounds.length);
      S.rounds.splice(at, 0, copy);
      S.totalRounds = S.rounds.length;
      if (S.boss) { S.boss.max++; S.boss.hp++; }
    } else {
      S.retryQueue.push({ task: copy, after: 2 });
    }
  }
  /* 보스 패턴 — 결계가 깨질수록 패턴이 바뀐다 (체력바만 있는 구조 탈피) */
  function bossPhase() {
    if (!S || !S.boss) return 0;
    /* [R3] 결계 채력 비율로 나눈다 — 예전에는 ceil(max/layers) 기준이라
       1단계 보스(카드 3장 · 결계 2겹)는 시작부터 2단계('결계 재생')로 떠서
       '왜곡 파동'이 한 번도 나오지 않았다. 2단계(6장·3겹)의 진행(6·5→1, 4·3→2, 2·1→3)은 그대로다. */
    var ratio = S.boss.hp / Math.max(1, S.boss.max);
    if (ratio > 2 / 3) return 1;
    if (ratio > 1 / 3) return 2;
    return 3;
  }
  function bossPatternLabel() {
    return ['', '왜곡 파동 · 오답 시 시간 −2초', '결계 재생 · 2번 틀리면 결계 +1', '시간 압박 · 제한 시간 −20%'][bossPhase()] || '';
  }
  function isRevealed() { return !!(S && (S.sub.phase === 'done' || S.sub.revealed || S.guideSpot >= 0)); }
  /* 제출 전 표시용 사본 — 두 집단 백분율 보기·잘린 축/다각형 각주처럼 답을 그대로 알려 주는
     글자를 가린다. 비율 막대·백분율 숫자는 art가 그리므로 render에서 덮개로 가리고,
     정답/공개 뒤(isRevealed)에는 원본을 그대로 보여 계산 결과를 확인하게 한다. */
  function displayTask() {
    var task = S.task;
    if (!task || task.kind !== 'card') return task;
    var rev = isRevealed();
    if (displayTask._src === task && displayTask._rev === rev && displayTask._t) return displayTask._t;
    var t = {}, c = {}, k;
    for (k in task) t[k] = task[k];
    for (k in task.card) c[k] = task.card[k];
    t.card = c;
    /* 두 집단 비율 막대·백분율은 data.js 에서 reveal.groups 로 분리돼 있다 — 판정 전에도 그려 두고
       render 의 덮개(drawLeakCover)가 막대와 %를 가리고, 공개 뒤에는 원본 그대로 보여 준다. */
    if (!c.groups && task.reveal && task.reveal.groups) c.groups = task.reveal.groups;
    if (!rev) {
      t._id = task._id + ':h';   /* art 정적 캐시가 가린 판/공개 판을 구분하게 */
      if (c.foot && (c.type === 'bars' || /=|평균|양 끝|세로축|백분율/.test(c.foot))) {
        c.foot = c.type === 'bars' ? '그래프를 직접 살펴보세요' : '표의 수치를 직접 계산해 보세요';
      }
      if (c.claims) c.claims = c.claims.map(function (s2) { return String(s2).replace(/\s*\([^)]*%[^)]*\)/g, ''); });
    }
    displayTask._src = task; displayTask._rev = rev; displayTask._t = t;
    return t;
  }
  function clearFeed() {
    if (!el.feed) return;
    clearTimeout(renderFeed._t);
    el.feed.className = 'feed';
    el.feed.innerHTML = '';
  }
  function endFever(cd) {
    if (!S) return;
    if (S.feverT > 0) { S.feverT = 0; document.body.classList.remove('fever'); }
    S.feverCd = Math.max(S.feverCd || 0, cd || 0);
  }

  /* ------------------------------------------------------------------ 라운드 */
  function startRound(i) {
    var st = curStage();
    S.roundIdx = i;
    S.sub = blankSub();
    S.marks = {}; S.guideSpot = -1; S.kbFocus = -1; S.fileGuide = -1;
    S.texts = []; S.flies = []; S.chip = null;
    S.cardL = null; S.stamp = null; S.cardSecShown = -1;
    /* 지난 검사의 정답 표시·도장·피드백이 다음 검사 위에 남지 않게 */
    clearFeed();
    var raw = S.rounds[i];
    if (!raw) raw = procTask();
    var task = prepareTask(raw);
    S.rounds[i] = task;
    S.task = task;

    if (task.kind === 'file') {
      S.bins = task.bins || st.bins;
      S.counts = S.bins.map(function () { return 0; });
      S.leaves = S.bins.map(function () { return []; });
      S.queue = task.nums.slice();
      S.spawnDelay = 0.55;
      S.clock = 0;
      S.timeLeft = 0;
      S.stem = /줄기/.test(S.bins[0].label);
      setPrompt(task.prompt);
    } else {
      S.bins = task.bins || st.bins;
      if (!S.counts.length) { S.counts = S.bins.map(function () { return 0; }); S.leaves = S.bins.map(function () { return []; }); }
      S.stem = /줄기/.test(S.bins[0].label);
      S.clock = st.cardClock || (mode === 'campaign' ? 14 : 12);
      /* 무한 감찰은 자료 낙하뿐 아니라 카드 제한 시간도 푼 검사 수에 따라 짧아진다
         ('점점 빨라지는 검사' — 최대로 지금 제한 시간의 절반까지 줄어든다) */
      if (mode === 'endless') S.clock = Math.max(6, Math.round(S.clock - Math.min(S.clock * 0.5, S.solved * 0.18)));
      if (bossPhase() === 3) S.clock = Math.max(8, S.clock * 0.8);   /* 보스 시간 압박 패턴 */
      S.timeLeft = S.clock;
      setPrompt(task.prompt);
      SFX.play('paper');
    }
    syncHud(); syncSide();
  }

  function setPrompt(html) {
    el.prompt.innerHTML = html || '';
    syncPromptLayout();
  }
  /* 문항 안내가 두 줄로 늘면 캔버스 높이가 그만큼 줄어야 한다 —
     예전에는 첫 배치 높이로 굳어 두 줄 문항에서 카드 아래쪽이 조작 안내에 가렸다. */
  function syncPromptLayout() {
    var head = document.querySelector('.play-head');
    if (!head) return;
    var hh = head.offsetHeight;
    if (syncPromptLayout._h !== hh) {
      syncPromptLayout._h = hh;
      if (screen === 'play' && el.wrap) layout();
    }
  }

  function roundSolved() {
    if (!S || S.sub.phase === 'done') return;
    S.sub.phase = 'done';
    /* 공개된 비율·각주를 읽을 시간을 준다 */
    var c0 = S.task && S.task.card;
    var hasGroups = !!(c0 && ((c0.groups && c0.groups.length) || (S.task.reveal && S.task.reveal.groups && S.task.reveal.groups.length)));
    S.sub.doneT = (c0 && (hasGroups || c0.clipped || c0.line)) ? 1.45 : 0.85;
    S.solved++;
    var st = S.stageStats;
    st.total++;
    st.correct++;
    /* 한 검사의 시도 횟수 = 오답·놓침 횟수 + 성공 1회.
       오답·놓침은 그 자리에서 이미 셌으므로 예전처럼 wrongs+1 을 더하면 이중 집계가 됐다. */
    st.attempts++;
    var cleanTry = (S.sub.wrongs === 0 && S.sub.timeouts === 0);
    if (cleanTry) st.firstTry++;
    if (mode !== 'campaign' && S.solved % 8 === 0) { S.retryUsed = {}; S.retryCount = 0; }
    if (run) { run.total++; run.correct++; run.attempts++; if (cleanTry) run.firstTry++; }
    syncHud(); syncSide();
  }

  function nextRound() {
    if (mode !== 'campaign') {
      var t = null;
      S.retryQueue.forEach(function (r) { r.after--; });
      if (S.retryQueue.length && S.retryQueue[0].after <= 0) t = S.retryQueue.shift().task;
      if (!t) t = procTask();
      S.rounds.push(t);
      startRound(S.rounds.length - 1);
      return;
    }
    var nxt = S.roundIdx + 1;
    if (nxt >= S.rounds.length) { stageClear(); return; }
    startRound(nxt);
  }

  /* ------------------------------------------------------------------ 분류 */
  function spawnChip() {
    if (!S.queue.length) return;
    S.fileGuide = -1;   /* 지난 자료의 '정답 칸 공개' 강조가 다음 자료로 이어지지 않게 */
    S.kbFocus = -1;     /* [R9] 지난 자료의 키보드 점선 포커스가 낙하 중인 다음 자료로 이어지지 않게 */
    var v = S.queue.shift();
    var active = activeRect();
    var size = Math.min(active.w * 0.12, active.h * 0.1, 62);
    S.chip = {
      v: v, x: active.x + active.w / 2, y: active.y + active.h * 0.225,
      size: Math.max(30, size), state: 'run', vy: 0, rot: 0
    };
    SFX.play('drop');
  }

  function activeFor(bx) {
    /* 보스 띠가 있으면 그 아래가 무대 */
    if (!S || !S.boss) return bx;
    var sh = bx.h * 0.125;
    return { x: bx.x, y: bx.y + sh, w: bx.w, h: bx.h - sh };
  }
  function activeRect() { return activeFor(B); }
  function fileFloorY(act, tall) {
    if (S.stem) return act.y + act.h * 0.86;
    return A.layoutBins(act, S.bins, 'cols', tall).baseY - 4;
  }
  /* [R8] 회전·창 크기 변경 때 내려오는 자료를 새 보드에 비율로 옮긴다 —
     예전에는 옛 좌표가 그대로 남아, 세로(390×844)에서 가로(844×390)로 돌리면
     아직 바닥에 닿지 않은 자료가 새 바닥보다 아래에 있어 그 자리에서 '놓침'으로 처리됐다 */
  function remapFileChip(oldB, oldTall) {
    if (!S || S.phase !== 'run' || !S.task || S.task.kind !== 'file' || !S.chip || !S.bins || !S.bins.length) return;
    var oa = activeFor(oldB), na = activeFor(B);
    if (!(oa.w > 0 && oa.h > 0 && na.w > 0 && na.h > 0)) return;
    var otop = oa.y + oa.h * 0.19, ntop = na.y + na.h * 0.19;
    var ofloor = fileFloorY(oa, oldTall), nfloor = fileFloorY(na, view.tall);
    if (ofloor > otop && nfloor > ntop) {
      var p = clamp((S.chip.y - otop) / (ofloor - otop), 0, 0.97);
      S.chip.y = ntop + p * (nfloor - ntop);
    } else {
      S.chip.y = ntop;
    }
    S.chip.x = na.x + na.w / 2;
    S.chip.size = Math.max(30, Math.min(na.w * 0.12, na.h * 0.1, 62));
    var sx = na.w / oa.w, sy = na.h / oa.h;
    (S.flies || []).forEach(function (f) {
      f.x = na.x + (f.x - oa.x) * sx; f.tx = na.x + (f.tx - oa.x) * sx;
      f.y = na.y + (f.y - oa.y) * sy; f.ty = na.y + (f.ty - oa.y) * sy;
    });
    S.texts = (S.texts || []).map(function (t) {
      return { x: na.x + (t.x - oa.x) * sx, y: na.y + (t.y - oa.y) * sy, s: t.s, color: t.color, size: t.size, t: t.t };
    });
  }

  function binLayout() {
    return A.layoutBins(activeRect(), S.bins, S.stem ? 'rows' : 'cols', view.tall);
  }

  function tapPoint(cx, cy) {
    if (!S || S.phase !== 'run' || S.sub.phase !== 'run' || S.dying) return;
    SFX.unlock();
    if (S.task.kind === 'file') {
      var L = binLayout();
      for (var i = 0; i < L.rects.length; i++) {
        var r = L.rects[i];
        if (cx >= r.x && cx <= r.x + r.w && cy >= r.y && cy <= r.y + r.h) { tryFile(i, L); return; }
      }
      return;
    }
    var cardL = S.cardL;
    if (!cardL) return;
    for (var k = 0; k < cardL.spots.length; k++) {
      var s = cardL.spots[k];
      if (cx >= s.x && cx <= s.x + s.w && cy >= s.y && cy <= s.y + s.h) { tryCard(k, s); return; }
    }
  }

  function tryFile(i, L) {
    if (!S.chip || S.chip.state !== 'run') {
      S.kbFocus = -1;   /* [R9] 자료가 없거나 오답 반동 중 누른 번호는 포커스 점선도 남기지 않는다 */
      SFX.play('tick');
      return;
    }
    var c = S.chip, bin = S.bins[i];
    var ok = c.v >= bin.from && c.v < bin.to;
    if (ok) {
      S.counts[i] = (S.counts[i] || 0) + 1;
      if (S.stem) S.leaves[i].push(c.v % 10);
      /* 비행 연출 — 칸으로 빨려 들어간다 */
      S.flies.push({ x: c.x, y: c.y, tx: L.rects[i].x + L.rects[i].w / 2, ty: L.rects[i].y + L.rects[i].h * 0.4, t: 0, dur: 0.22, size: c.size, text: c.v });
      S.chip = null;
      S.spawnDelay = S.feverT > 0 ? 0.38 : 0.52;
      addScore((S.fileGuide >= 0 ? 20 : 55) + comboBonus(3));
      S.fileGuide = -1;   /* 공개한 정답 칸 표시는 이 자료에만 — 다음 자료는 새로 찾게 */
      S.kbFocus = -1;     /* [R9] 정답 칸을 넣은 뒤 파란 점선 포커스가 남지 않게 */
      clearFeed();        /* [R9] 이 자료의 '정답 공개' 안내가 다음 자료 위에 남지 않게 */
      S.combo++;
      S.maxCombo = Math.max(S.maxCombo, S.combo);
      if (run && S.maxCombo > run.maxCombo) run.maxCombo = S.maxCombo;
      maybeFever();
      addText(L.rects[i].x + L.rects[i].w / 2, L.rects[i].y - 8, '적재!', '#1b6ea8', 13);
      SFX.play('file', { combo: S.combo });
      if (S.combo > 0 && S.combo % 5 === 0) SFX.play('milestone', { combo: S.combo });
      bumpPill();
      if (!S.queue.length) roundSolved();
    } else {
      fileMiss(c.v, i);
    }
    syncHud();
    /* [R3] 파일 라운드에서도 사이드 패널(점수·최고 콤보·에너지·오개념 경보)이 바로 갱신되게 —
       예전에는 라운드가 끝나야 syncSide 가 불려 자료를 넣는 동안 점수 0·콤보 0으로 남아 있었다 */
    syncSide();
  }

  function fileMiss(v, i) {
    var bin = S.bins[i];
    if (S.chip && S.chip.triedBins && S.chip.triedBins[i]) { S.kbFocus = -1; SFX.play('tick'); return; }
    var code = 'class-misplace';
    var home = -1;
    S.bins.forEach(function (b, k) { if (v >= b.from && v < b.to) home = k; });
    if (S.stem) code = 'stem-leaf-swap';
    else if (v === bin.to || v === bin.from || (home > 0 && v === S.bins[home].from)) code = 'boundary-eq';
    S.sub.wrongs++;
    S.stageStats.attempts++;
    if (run) { run.attempts++; run.misses[code] = (run.misses[code] || 0) + 1; }
    S.stageStats.misses[code] = (S.stageStats.misses[code] || 0) + 1;
    if (S.chip) {
      S.chip.misses = (S.chip.misses || 0) + 1;
      S.chip.triedBins = S.chip.triedBins || {};
      S.chip.triedBins[i] = 1;
    }
    S.combo = 0;
    endFever(5);
    S.shake = 0.4;
    S.flash = 0.5; S.flashColor = '#ff8fa3';
    if (S.chip) {
      S.chip.y -= S.chip.size * 0.5;
      S.chip.state = 'bad';
      setTimeout(function () { if (S && S.chip) S.chip.state = 'run'; }, 240);
    }
    /* 힌트 → 재시도 → 정답 공개: 첫 오답은 힌트만(에너지 무손실), 같은 자료 두 번째 오답에서 칸 공개+에너지 */
    if (S.chip && S.chip.misses >= 2 && S.fileGuide < 0) {
      S.fileGuide = home;
      S.kbFocus = -1;   /* [R9] 정답 칸 공개 뒤에는 틀린 칸의 파란 점선 포커스를 지운다 */
      loseEnergy();
      renderFeed('bad', '정답 공개 — 표시된 칸에 넣어 보세요', D.codes[code].note);
    } else if (S.fileGuide >= 0) {
      S.kbFocus = -1;   /* [R9] 공개된 뒤 다른 칸을 눌러도 파란 점선 포커스가 돌아오지 않게 */
      renderFeed('bad', '표시된 칸이에요 — ' + (S.bins[S.fileGuide].label || ''), D.codes[code].note);
    } else {
      /* [R6] 타임어택 도움말 '오답 −3초·−30점 · 힌트 −2초' — 카드 첫 오답과 같은 힌트 벌점을
         자료 분류 첫 힌트에도 적용(예전에는 카드만 −2초, 자료 분류 힌트는 무벌점이었다) */
      if (mode === 'timeattack') {
        var cutF = taPenalty(2000);
        comboPop(cutF > 0 ? '힌트 · −' + secTxt(cutF) + '초' : '힌트');
      }
      renderFeed('bad', '힌트 — 여기는 ' + (bin.label || '') + ' ' + (bin.sub || '') + ' 칸이에요. 다시 골라 보세요',
        D.codes[code].note);
    }
    SFX.play('wrong');
    syncHud(); syncSide();
  }

  /* ------------------------------------------------------------------ 카드 */
  function tryCard(i, spotRect) {
    var task = S.task;
    if (i !== task.answer && S.sub.tried[i]) { S.kbFocus = -1; SFX.play('tick'); return; }   /* 이미 틀린 곳 재탭은 무벌점 */
    if (i === task.answer) {
      S.marks = { ok: i };
      S.guideSpot = -1;
      S.kbFocus = -1;   /* [R9] 정답 뒤 파란 점선 포커스 정리 */
      addScore((S.sub.revealed ? 40 : (S.sub.hinted ? 80 : 120)) + comboBonus(4));
      S.combo++;
      S.maxCombo = Math.max(S.maxCombo, S.combo);
      if (run && S.maxCombo > run.maxCombo) run.maxCombo = S.maxCombo;
      maybeFever();
      S.shake = 0.5;
      S.flash = 0.42; S.flashColor = '#7ee0ff';
      /* '위조 적발' 문항은 적발!, '정답 칸' 문항은 정답! — 도장 문구가 문제와 맞게 */
      var okWord = task.ask === 'right' ? '정답!' : '적발!';
      S.stamp = {
        x: spotRect.x + spotRect.w / 2, y: spotRect.y + spotRect.h / 2, t: 0,
        w: Math.min(spotRect.w * 1.5, 190), text: okWord,
        color: task.ask === 'right' ? '#1b8a66' : '#d63a56',
        ring: task.ask === 'right' ? 'rgba(27,138,102,.92)' : 'rgba(226,87,111,.92)'
      };
      SFX.play('stamp', { combo: S.combo });
      if (S.combo > 0 && S.combo % 5 === 0) SFX.play('milestone', { combo: S.combo });
      if (S.boss) {
        var phaseBefore = bossPhase();
        S.boss.hp = Math.max(0, S.boss.hp - 1);
        S.boss.hit = 0.35;
        SFX.play('bossHit');
        if (S.boss.hp === 0) setTimeout(function () { SFX.play('bossDown'); }, 240);
        else if (bossPhase() !== phaseBefore) comboPop('결계 파괴! ' + bossPatternLabel());
      }
      if (task.code && D.codes[task.code]) {
        renderFeed('good', okWord + ' ' + D.codes[task.code].label.replace(/ 오류$| 혼동$/, ''), ((task.reveal && task.reveal.text) ? task.reveal.text + ' ' : '') + D.codes[task.code].note);
      }
      addText(spotRect.x + spotRect.w / 2, spotRect.y, okWord, task.ask === 'right' ? '#17805f' : '#e2576f', 20);
      bumpPill();
      roundSolved();
    } else {
      cardWrong(i);
    }
    syncHud(); syncSide();
  }

  /* [R6] 보스 '결계 재생' — 정답이 공개될 때(두 번째 실패가 오답이든 시간 초과든) 결계 +1, 문항당 한 번.
     [R4] 재생한 결계만큼 검사도 한 장 뒤에 붙여 '결계 = 남은 카드 수'를 지킨다
     (결계 숫자만 +1 하면 마지막 검사를 통과해도 결계가 0이 되지 않아 보스 격파가 나지 않았다).
     예전에는 오답 공개에만 이 처리가 있어, 시간 초과로 정답이 공개되면 도움말 규칙과 달리 결계가 재생되지 않았다. */
  function regenBossBarrier(task) {
    if (!S || !S.boss || !task || S.sub.bossRegen) return;
    if (bossPhase() !== 2 || !(S.boss.hp < S.boss.max)) return;
    S.sub.bossRegen = true;
    S.boss.hp++;
    var regenCard = cloneTask(task);
    regenCard._retry = true; delete regenCard._id;
    regenCard.prompt = '결계 재생 — ' + String(regenCard.prompt || '').replace(/^복습 검사 — /, '');
    var atRegen = Math.min(S.roundIdx + 3, S.rounds.length);
    S.rounds.splice(atRegen, 0, regenCard);
    S.totalRounds = S.rounds.length;
    S.boss.max++;
    toast('왜곡 코어 결계 재생 +1');
  }
  function cardWrong(i) {
    var task = S.task;
    var code = (task && task.code && D.codes[task.code]) ? task.code : 'wrong-spot';
    if (S.sub.revealed) {
      /* 정답 공개 뒤 다른 곳을 누른 것은 추가 벌점 없이 안내만 — 시도·오답 집계에 넣지 않는다 */
      S.kbFocus = -1;   /* [R9] 공개된 뒤 다른 곳을 눌러도 파란 점선 포커스가 돌아오지 않게 */
      SFX.play('tick');
      renderFeed('bad', '표시된 곳이 정답이에요 — 눌러서 확인하세요', (D.codes[code] || D.codes['wrong-spot']).note || '');
      return;
    }
    S.sub.wrongs++;
    S.sub.tried[i] = 1;
    S.stageStats.attempts++;
    if (run) { run.attempts++; run.misses[code] = (run.misses[code] || 0) + 1; }
    S.stageStats.misses[code] = (S.stageStats.misses[code] || 0) + 1;
    S.marks = { bad: i };
    S.combo = 0;
    endFever(5);
    S.shake = 0.35;
    S.flash = 0.4; S.flashColor = '#ff8fa3';
    var lbl = spotLabel(i);
    var note = (D.codes[code] || D.codes['wrong-spot']).note || '';
    var failures = S.sub.wrongs + S.sub.timeouts;
    queueRetry(task);
    if (failures >= 2) {
      /* 2단계: 정답 공개 + 에너지/시간 비용 */
      S.sub.revealed = true;
      S.guideSpot = task.answer;
      S.kbFocus = -1;   /* [R9] 정답 공개 점선과 겹치는 파란 점선 포커스 정리 */
      loseEnergy();
      regenBossBarrier(task);
      renderFeed('bad', '정답 공개 — 표시된 곳을 눌러 확인하세요', ((task.reveal && task.reveal.text) ? task.reveal.text + ' ' : '') + note);
    } else {
      /* 1단계: 힌트만 주고 재시도 (에너지 무손실, 시간 조금 보충) */
      S.sub.hinted = true;
      if (bossPhase() === 1) S.timeLeft = Math.max(3, S.timeLeft - 2);   /* 왜곡 파동 패턴 */
      else S.timeLeft = Math.min(S.clock, S.timeLeft + 4);
      if (mode === 'timeattack') { var cutH = taPenalty(2000); comboPop(cutH > 0 ? '힌트 · −' + secTxt(cutH) + '초' : '힌트'); }
      renderFeed('bad', '힌트 — ' + lbl + josa(lbl, '은', '는') + (task.ask === 'right' ? ' 아니에요' : ' 정상이에요') + '. 다시 골라 보세요', note);
    }
    SFX.play('wrong');
    syncHud(); syncSide();
  }

  function spotLabel(i) {
    var t = S.task, c = t.card || {}, sp = (t.spots || [])[i] || {};
    if (c.type === 'table') {
      if (sp.foot) return '합계 칸';
      if (sp.r !== undefined && sp.c !== undefined) {
        return c.head[sp.c] + ' ' + c.rows[sp.r][sp.c];
      }
      return '표의 칸';
    }
    if (c.type === 'bars') {
      if (sp.axis) return '세로축';
      if (sp.end) return '다각형 오른쪽 끝';
      if (sp.i !== undefined) return c.labels[sp.i] + ' 막대(도수 ' + c.values[sp.i] + ')';
      return '막대';
    }
    if (c.type === 'leaf') {
      if (sp.r !== undefined && sp.k !== undefined) return c.rows[sp.r].stem + '줄기 잎 ' + c.rows[sp.r].leaves[sp.k];
      return '잎';
    }
    if (c.type === 'claim') {
      if (sp.c !== undefined) return '"' + c.claims[sp.c] + '"';
      return '보기';
    }
    return '이 칸';
  }

  /* ------------------------------------------------------------------ 점수
     피버 상시화·배율 중첩 완화: 콤보 5부터 4초 ×1.5, 끝나면 10초 쿨다운, 오답이면 즉시 종료.
     콤보 보너스도 상한을 낮춰 한 문항 점수가 폭주하지 않게 한다. */
  function addScore(base) {
    var mult = S.feverT > 0 ? 1.5 : 1;
    S.score += Math.round(base * mult);
  }
  function comboBonus(per) { return Math.min(S.combo, 8) * per; }
  function maybeFever() {
    if (S.combo >= 5 && S.feverT <= 0 && (S.feverCd || 0) <= 0) triggerFever();
  }
  function triggerFever() {
    S.feverT = 4.0;
    document.body.classList.add('fever');
    comboPop('FEVER ×1.5');
    SFX.play('fever');
  }
  /* 타임어택 시간 벌점 — 남은 시간을 0 밑으로 넘기지 않는다(실제로 깎인 몫만 돌려준다) */
  function taPenalty(ms) {
    if (!S || !S.taEnd) return 0;
    var avail = Math.max(0, S.taEnd - performance.now());
    var cut = Math.min(ms, avail);
    S.taEnd -= cut;
    return cut;
  }
  function secTxt(ms) { var v = Math.round(ms / 100) / 10; return (v % 1 === 0 ? String(v) : v.toFixed(1)); }
  function loseEnergy() {
    if (S.dying) return;
    /* 타임어택 오답 비용은 하나로 통일: 숨은 에너지 대신 시간 −3초·30점 (힌트 단계는 −2초만) */
    if (mode === 'timeattack') {
      var cutL = taPenalty(3000);
      S.score = Math.max(0, S.score - 30);
      comboPop(cutL > 0 ? '−' + secTxt(cutL) + '초 · −30점' : '−30점');
      renderHearts();
      return;
    }
    S.energy--;
    SFX.play('hurt');
    renderHearts(true);
    if (S.energy > 0) return;
    if (mode === 'endless') {
      S.dying = true;
      S.phase = 'clear';
      S.energy = 0;
      S.shake = 0.5;
      renderHearts();
      setTimeout(endRun, 700);
      return;
    }
    /* 캠페인: 긴급 재수사는 스테이지당 2회까지, 비용은 점점 커진다.
       세 번째로 에너지가 바닥나면 게임오버 대신 이 스테이지만 처음부터 다시 검사한다
       (이전 스테이지 점수·진행은 유지 — 학습 게임이라 과하지 않게). */
    S.repairs++;
    if (S.repairs <= 2) {
      S.energy = 2;
      var penalty = 60 * S.repairs;
      S.score = Math.max(S.stageStartScore, S.score - penalty);
      toast('긴급 재수사 ' + S.repairs + '/2 — 에너지 2 · ' + penalty + '점 감점');
      renderHearts();
    } else {
      S.dying = true;
      S.energy = 0;
      S.shake = 0.5;
      renderHearts();
      toast('에너지가 바닥났어요 — 이 스테이지를 처음부터 다시 검사해요');
      var idx = S.stageIdx, carry = S.stageStartScore, oldS = S;
      rollbackRunMark();
      if (run) run.carry = carry;
      setTimeout(function () {
        if (screen === 'play' && S === oldS) { if (paused) setPaused(false); startStage(idx); }
      }, 950);
    }
  }

  /* ------------------------------------------------------------------ FX */
  function addText(x, y, s, color, size) {
    S.texts.push({ x: x, y: y, s: s, color: color, size: size || 14, t: 0 });
  }
  function bumpPill() {
    var p = el.pill_combo;
    if (!p) return;
    p.classList.remove('bump');
    void p.offsetWidth;
    p.classList.add('bump');
  }

  /* ------------------------------------------------------------------ 루프 */
  function update(dt) {
    if (!S) return;
    S.t += dt;
    if (S.dying) return;   /* 스테이지 재시작·종료 대기 중에는 타이머·낙하가 더 진행되지 않게 */
    /* 리포트 소요 시간은 게임 시간만 센다 — 일시정지·도움말·탭 전환·클리어 화면·시작 유예 제외 */
    if (run && !taInGrace()) run.gameMs = (run.gameMs || 0) + dt * 1000;
    if (S.bannerT > 0) S.bannerT = Math.max(0, S.bannerT - dt);
    /* 60초 타임어택은 벽시계 60초 — 게임 dt 는 0.05 에서 잘려 프레임이 느린 기기에서는 60초가 그보다
       길어졌다. 실제 경과(performance.now)로 마감을 재고, 잠깐 멈춤·탭 전환 동안은 setPaused 가 미룬다. */
    if (mode === 'timeattack') {
      /* 마감 시각(taEnd) 기준으로 남은 시간을 잰다 — 유예 동안은 0으로 잘리고, 일시정지는 taEnd 를 미루며,
         오답(−3초)·힌트(−2초) 벌점은 taEnd 를 앞당겨 실제로 시계를 줄인다. */
      if (S.taEnd) S.limitT = Math.min(60, Math.max(0, 60 - (S.taEnd - performance.now()) / 1000));
      /* 막판 10초는 배경음에 긴장 레이어, 5초부터 초읽기, 3초부터는 더 쨍하게 */
      if (SFX.tension) SFX.tension(S.limitT >= 50);
      var tsec = Math.ceil(60 - S.limitT);
      if (tsec !== S.lastSec) {
        S.lastSec = tsec;
        if (tsec <= 5 && tsec > 0) SFX.play(tsec <= 3 ? 'final' : 'tick');
      }
      if (el.hud_time) {
        el.hud_time.textContent = Math.max(0, tsec) + '초';
        el.hud_time.classList.toggle('hot', (60 - S.limitT) < 11);
      }
      if (S.limitT >= 60) { S.phase = 'clear'; S.limitT = 60; endRun(); return; }
    }
    if (S.feverT > 0) {
      S.feverT -= dt;
      if (S.feverT <= 0) { document.body.classList.remove('fever'); S.feverCd = 10; SFX.play('feverOff'); }
    } else if (S.feverCd > 0) S.feverCd = Math.max(0, S.feverCd - dt);
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 1.6);
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 1.8);
    if (S.boss && S.boss.hit > 0) S.boss.hit = Math.max(0, S.boss.hit - dt * 2);

    /* FX */
    S.texts.forEach(function (t) { t.t += dt; t.y -= dt * 26; });
    S.texts = S.texts.filter(function (t) { return t.t < 1.0; });
    S.flies.forEach(function (f) { f.t += dt; });
    S.flies = S.flies.filter(function (f) { return f.t < f.dur; });
    if (S.stamp) { S.stamp.t += dt; if (S.stamp.t > 1.4) S.stamp = null; }

    if (S.sub.phase === 'done') {
      S.sub.doneT -= dt;
      if (S.sub.doneT <= 0) nextRound();
      return;
    }

    if (S.task && S.task.kind === 'file') {
      /* [R4] 시작 배너(2초)·타임어택 유예(1.55초) 동안은 첫 자료도 띄우지 않는다.
         카드 제한 시간은 그동안 멈추는데 자료 낙하만 그 전에 시작해서,
         캠페인 첫 자료는 배너를 읽는 1.45초를, 타임어택은 유예 1초를 이미 잃고 출발했다. */
      if (!taInGrace() && !(S.bannerT > 0)) {
        var rect = activeRect();
        var L = binLayout();
        var floorY = (S.stem ? rect.y + rect.h * 0.86 : L.baseY - 4);
        if (!S.chip) {
          S.spawnDelay -= dt;
          if (S.spawnDelay <= 0 && S.queue.length) spawnChip();
        } else {
          var fall = (S.task.fall || curStage().clock || 5.5);
          var top = rect.y + rect.h * 0.19;
          var sp = (floorY - top) / fall;
          S.chip.y += sp * dt;
          S.chip.rot = Math.sin(S.t * 3) * 0.03;
          if (S.chip.y >= floorY) {
            /* 바닥 — 놓침 */
            var lostV = S.chip.v;
            S.chip = null;
            S.fileGuide = -1; S.kbFocus = -1;   /* [R9] 놓친 자료의 공개 강조·점선 포커스 정리 */
            S.sub.wrongs++;
            S.stageStats.attempts++;
            if (run) { run.attempts++; run.misses['file-timeout'] = (run.misses['file-timeout'] || 0) + 1; }
            S.stageStats.misses['file-timeout'] = (S.stageStats.misses['file-timeout'] || 0) + 1;
            loseEnergy();
            S.combo = 0;
            endFever(5);   /* [R5] 놓침도 피버를 끊는다 — 콤보만 0으로 두어 ×1.5가 남아 있던 것 */
            renderFeed('bad', '놓쳤어요 — ' + lostV + josa(lostV, '은', '는') + ' 어느 계급?', D.codes['file-timeout'].note);
            SFX.play('timeout');
            S.spawnDelay = 0.45;
            /* [R6] 마지막 자료를 놓쳐 에너지가 0이 됐으면(무한 감찰 종료·캠페인 3회차 재시작)
               그 검사를 '해결'로 세지 않는다 — 예전에는 실패한 판이 해결한 검사·정답률에 +1 됐다 */
            if (!S.dying && !S.queue.length) roundSolved();
            syncHud();
            syncSide();
          }
        }
      }
    } else if (S.task) {
      /* 유예·시작 배너 동안은 카드 제한 시간도 흐르지 않는다
         (타임어택 첫 카드가 배너에 가린 채 줄지 않게) */
      if (!taInGrace() && !(S.bannerT > 0) && !S.sub.revealed) S.timeLeft -= dt;
      /* 남은 초 표시는 매 초 갱신 — 예전에는 누를 때만 바뀌어 숫자가 멈춰 있었다.
         타임어택의 HUD 시계는 60초 벽시계 하나뿐이라 카드 남은 초로 덮지 않는다 —
         예전에는 이 줄이 매 초 한 프레임씩 HUD 를 '14초·12초'로 튀게 했다. */
      if (el.hud_time && S.guideSpot < 0 && mode !== 'timeattack') {
        var cardSec = Math.ceil(Math.max(0, S.timeLeft));
        if (cardSec !== S.cardSecShown) {
          S.cardSecShown = cardSec;
          el.hud_time.textContent = cardSec + '초';
          el.hud_time.classList.toggle('hot', S.timeLeft < 3);
        }
      }
      if (S.timeLeft <= 0 && S.guideSpot < 0 && !S.sub.revealed) {
        S.timeLeft = 0;
        S.sub.timeouts++;
        S.stageStats.attempts++;
        if (run) { run.attempts++; run.misses['timeout'] = (run.misses['timeout'] || 0) + 1; }
        S.combo = 0;
        endFever(5);
        queueRetry(S.task);
        if (S.sub.wrongs + S.sub.timeouts >= 2) {
          /* 두 번째 실패에서야 정답 공개 */
          S.sub.revealed = true;
          S.guideSpot = S.task.answer;
          S.kbFocus = -1;   /* [R9] 정답 공개 점선과 겹치는 파란 점선 포커스 정리 */
          loseEnergy();
          regenBossBarrier(S.task);   /* [R6] 시간 초과로 정답이 공개돼도 보스 결계 재생 */
          renderFeed('bad', '시간 초과 — 정답 위치를 표시했어요. 눌러서 확인하세요',
            (D.codes[S.task.code] || D.codes['timeout']).note);
          S.timeLeft = Math.max(8, S.clock * 0.6);
        } else {
          /* 첫 시간 초과는 힌트 + 시간 보충으로 재시도 */
          S.sub.hinted = true;
          renderFeed('bad', '시간 초과 — 힌트를 보고 다시 골라 보세요',
            (D.codes[S.task.code] || D.codes['timeout']).note);
          S.timeLeft = Math.max(8, S.clock * 0.6);
        }
        SFX.play('timeout');
        syncHud();
        syncSide();
      }
    }
  }

  /* ------------------------------------------------------------------ 렌더 */
  function render() {
    var w = view.w, h = view.h;
    var staticOk = !!(S && A.drawStatic && A.drawStatic(ctx, w, h));
    if (!staticOk) A.drawBackdrop(ctx, w, h, view.tall, S ? S.t : 0);
    if (!S) return;

    ctx.save();
    if (S.shake > 0) {
      var m = S.shake * 7;
      ctx.translate(Math.sin(S.t * 70) * m, Math.cos(S.t * 63) * m * 0.6);
    }
    var isCard = S.task && S.task.kind === 'card';
    if (!staticOk) A.drawBoard(ctx, B, { dim: false });
    drawBossStrip();

    if (isCard) {
      var pad = Math.max(8, B.w * 0.02);
      var top = B.y + (S.boss ? B.h * 0.125 : 0) + pad;
      var availH = B.y + B.h - pad - top;
      var cardH = view.tall ? availH : Math.min(availH, 620);
      var rect = { x: B.x + pad, y: top + (availH - cardH) / 2, w: B.w - pad * 2, h: cardH };
      S.cardL = A.drawCard(ctx, rect, displayTask(), {
        marks: mergeMarks(),
        ask: S.task.ask,
        seq: (S.roundIdx + 1),
        docNo: 'DATA-' + String(100 + S.solved)
      });
      drawLeakCover();
      drawTriedMarks();
      drawKbOverlay();
    } else {
      var L = binLayout();
      A.drawBins(ctx, L, S.bins, S.counts, S.leaves, { flash: S.fileGuide, hint: curStage().rule, board: activeRect() });
      drawRemain();
      drawChips(L);
      drawKbOverlay(L);
    }
    drawFX();
    ctx.restore();
    if (S.flash > 0) {
      ctx.save();
      ctx.globalAlpha = S.flash * 0.36;
      ctx.fillStyle = S.flashColor;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  /* 제출 전 누설 덮개 — art가 그리는 두 집단 비율 막대·백분율, 잘린 축 각주·끊김 표시를 가린다.
     정답/공개 뒤에는 덮지 않아 계산 결과를 그대로 확인한다. */
  function drawLeakCover() {
    if (isRevealed() || !S.cardL) return;
    var L = S.cardL, c = S.task.card || {};
    ctx.save();
    if (L.groups && L.groups.length) {
      L.groups.forEach(function (gr) {
        var y = gr.y + gr.h * 0.60;
        ctx.fillStyle = '#ffffff';
        A.rr(ctx, gr.x + 4, y, gr.w - 8, gr.y + gr.h - y - 4, 8); ctx.fill();
        A.txt(ctx, '비율 = ?', gr.x + gr.w / 2, y + (gr.y + gr.h - y) * 0.58,
          Math.max(9, Math.min(13, gr.h * 0.16)), '#8aa0b8', 900, 'center');
      });
    }
    if (c.type === 'bars' && c.clipped) {
      if (L.foot) {
        ctx.fillStyle = '#fff8ea';
        ctx.fillRect(L.foot.x, L.foot.y, L.foot.w, L.foot.h);
        A.txt(ctx, '세로축 눈금을 직접 확인하세요', L.x + L.w / 2, L.foot.y + L.foot.h * 0.68,
          Math.max(8, Math.min(12, L.foot.h * 0.6)), '#a97500', 800, 'center');
      }
      if (L.chartX !== undefined && L.baseY !== undefined) {
        /* 축 끊김 표시(빨간 지그재그)도 제출 전에는 가린다 — 눈금 숫자만 보고 판단하게 */
        ctx.fillStyle = '#fffaf0';
        ctx.fillRect(L.chartX - 9, L.baseY - 15, 18, 22);
        ctx.strokeStyle = 'rgba(120,148,176,.65)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(L.chartX, L.baseY - 15); ctx.lineTo(L.chartX, L.baseY); ctx.stroke();
      }
    }
    ctx.restore();
  }
  /* 이미 틀린 곳에 ✕ 표시 — 같은 곳을 다시 누르지 않게 */
  function drawTriedMarks() {
    if (!S.cardL || !S.sub.tried) return;
    ctx.save();
    ctx.strokeStyle = 'rgba(226,87,111,.85)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    Object.keys(S.sub.tried).forEach(function (k) {
      var r = S.cardL.spots[+k];
      if (!r || !(r.w > 0)) return;
      var m = Math.min(r.w, r.h) * 0.22, cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      if (S.marks.ok === +k) return;
      ctx.beginPath();
      ctx.moveTo(cx - m, cy - m); ctx.lineTo(cx + m, cy + m);
      ctx.moveTo(cx + m, cy - m); ctx.lineTo(cx - m, cy + m);
      ctx.stroke();
    });
    ctx.restore();
  }
  var KB_LABELS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='];
  function drawKbOverlay(binL) {
    if (!S.kbMode || S.sub.phase !== 'run') return;
    /* [R9] 정답이 공개된 동안(노란 공개 테두리·점선)에는 파란 점선 포커스 테두리를 그리지 않는다 —
       공개 뒤 틀린 번호를 다시 누르면 공개 점선 옆에 파란 점선이 남아 보이던 것 */
    var guided = (S.fileGuide >= 0) || (S.guideSpot >= 0) || !!S.sub.revealed;
    var rects = [];
    if (S.task && S.task.kind === 'file') {
      var L = binL || binLayout();
      rects = L.rects;
    } else if (S.cardL) {
      rects = orderedCardSpots().map(function (o) { return o.sp; });
    }
    ctx.save();
    rects.forEach(function (r, i) {
      if (!r || !(r.w > 0) || i >= KB_LABELS.length) return;
      var bs = Math.max(14, Math.min(20, r.h * 0.4));
      ctx.fillStyle = i === S.kbFocus ? '#1b6ea8' : 'rgba(27,110,168,.82)';
      A.rr(ctx, r.x + 2, r.y + 2, bs, bs, 5); ctx.fill();
      A.txt(ctx, KB_LABELS[i], r.x + 2 + bs / 2, r.y + 2 + bs * 0.72, bs * 0.68, '#ffffff', 900, 'center');
      if (i === S.kbFocus && !guided) {
        ctx.strokeStyle = '#1b6ea8'; ctx.lineWidth = 3;
        if (ctx.setLineDash) ctx.setLineDash([6, 4]);
        A.rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 9); ctx.stroke();
        if (ctx.setLineDash) ctx.setLineDash([]);
      }
    });
    ctx.restore();
  }

  function mergeMarks() {
    var m = {};
    if (S.marks.ok !== undefined) m.ok = S.marks.ok;
    if (S.marks.bad !== undefined) m.bad = S.marks.bad;
    if (S.guideSpot >= 0) m.guide = S.guideSpot;
    return m;
  }

  function drawBossStrip() {
    if (!S.boss) return;
    var st = { x: B.x + B.w * 0.02, y: B.y + B.h * 0.015, w: B.w * 0.96, h: B.h * 0.1 };
    ctx.save();
    /* 보스 띠는 크기가 그대로라 그라데이션 객체를 한 번만 만들어 재사용한다 */
    var gk = st.x + ',' + st.y + ',' + st.w + ',' + st.h;
    if (!S.bossGrad || S.bossStripKey !== gk) {
      var g = ctx.createLinearGradient(st.x, st.y, st.x + st.w, st.y);
      g.addColorStop(0, 'rgba(244,240,255,.96)');
      g.addColorStop(1, 'rgba(255,241,246,.96)');
      S.bossGrad = g; S.bossStripKey = gk;
    }
    ctx.fillStyle = S.bossGrad;
    A.rr(ctx, st.x, st.y, st.w, st.h, st.h * 0.4); ctx.fill();
    ctx.strokeStyle = '#d8cfff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    var bh = st.h * 0.94;
    A.drawBoss(ctx, st.x + st.w - bh * 0.86, st.y + st.h * 0.05, bh, { hit: S.boss.hit > 0 });
    /* 왼쪽 위에 이름, 그 아래 줄에 결계 조각과 숫자를 나란히 — 좁은 화면에서 글자와 조각이 겹치지 않게 */
    var tx = st.x + st.w * 0.03;
    A.txt(ctx, '왜곡 코어', tx, st.y + st.h * 0.43, Math.min(st.h * 0.3, 15), '#5b4bc4', 900);
    /* 결계 */
    var s = Math.min(st.h * 0.19, 11);
    var py = st.y + st.h * 0.76;
    for (var i = 0; i < S.boss.layers; i++) {
      /* [R5] 결계 조각은 남은 비율(hp/max)로 켠다 — 예전에는 ceil(max/layers)칸씩 나눠
         복습 검사로 max가 늘면(6→7) 6/7에서도 조각이 2개만 켜졌다.
         max 6·3겹의 6·5→3개, 4·3→2개, 2·1→1개는 그대로다 */
      var alive = S.boss.hp * S.boss.layers > i * S.boss.max;
      ctx.save();
      ctx.fillStyle = alive ? '#8b7cf0' : '#e3ddfb';
      var cx = tx + i * s * 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, py - s * 0.9);
      ctx.lineTo(cx + s * 0.55, py + s * 0.15);
      ctx.lineTo(cx + s * 1.1, py + s * 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    A.txt(ctx, '결계 ' + S.boss.hp + '/' + S.boss.max, tx + S.boss.layers * s * 1.5 + 2, py + s * 0.12, Math.min(st.h * 0.22, 11), '#8b7cf0', 800);
    if (S.boss.hp > 0) {
      A.txt(ctx, bossPatternLabel(), tx + st.w * 0.34, st.y + st.h * 0.43, Math.min(st.h * 0.24, 12), '#c23a55', 800);
    }
  }

  function drawRemain() {
    var remain = S.queue.length + (S.chip ? 1 : 0);
    var act = activeRect();
    var label = '남은 자료 ' + remain;
    var fs = Math.max(9, Math.min(13, act.w * 0.032));
    var w = A.measure(ctx, label, fs, 900) + fs * 2.2, h = fs * 2.1;
    var x = act.x + act.w - w - act.w * 0.03, y = act.y + act.h * 0.012;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.94)';
    A.rr(ctx, x, y, w, h, h / 2); ctx.fill();
    ctx.strokeStyle = '#ffe0a0'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
    A.txt(ctx, label, x + w / 2, y + h * 0.64, fs, '#a97500', 900, 'center');
  }

  function drawChips(L) {
    /* 칸으로 빨려 들어가는 자료 */
    S.flies.forEach(function (f) {
      var k = clamp(f.t / f.dur, 0, 1);
      var e = 1 - Math.pow(1 - k, 3);
      var x = f.x + (f.tx - f.x) * e;
      var y = f.y + (f.ty - f.y) * e;
      A.drawChip(ctx, { x: x, y: y, size: f.size * (1 - 0.55 * e), text: f.text, scale: 1, alpha: 1 - k * 0.25, state: 'ok' });
    });
    if (S.chip) {
      var c = S.chip;
      A.drawChip(ctx, { x: c.x, y: c.y, size: c.size, text: c.v, scale: 1, alpha: 1, state: c.state, rot: c.rot });
      /* 아래로 향하는 스캔 빔 — 작은 그라데이션 판을 늘려 그린다 */
      ctx.save();
      ctx.globalAlpha = 0.35;
      var beam = A.beamSprite ? A.beamSprite() : null;
      if (beam) ctx.drawImage(beam, 0, 0, 8, 64, c.x - c.size * 0.16, c.y + c.size * 0.5, c.size * 0.32, c.size * 2.4);
      ctx.restore();
    }
  }

  function drawFX() {
    /* 적발 도장 */
    if (S.stamp) {
      var k = clamp(S.stamp.t / 0.28, 0, 1);
      var s = 2.4 - 1.4 * (1 - Math.pow(1 - k, 3));
      var alpha = S.stamp.t > 0.95 ? clamp((1.4 - S.stamp.t) / 0.45, 0, 1) : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(S.stamp.x, S.stamp.y);
      ctx.rotate(-0.14);
      ctx.scale(s, s);
      var sring = S.stamp.ring || 'rgba(226,87,111,.92)';
      ctx.strokeStyle = sring;
      ctx.lineWidth = 4;
      A.rr(ctx, -S.stamp.w / 2, -S.stamp.w * 0.2, S.stamp.w, S.stamp.w * 0.4, 8);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,246,248,.92)';
      A.rr(ctx, -S.stamp.w / 2, -S.stamp.w * 0.2, S.stamp.w, S.stamp.w * 0.4, 8);
      ctx.fill();
      ctx.strokeStyle = sring; ctx.lineWidth = 3;
      A.rr(ctx, -S.stamp.w / 2, -S.stamp.w * 0.2, S.stamp.w, S.stamp.w * 0.4, 8);
      ctx.stroke();
      ctx.fillStyle = S.stamp.color || '#d63a56';
      ctx.font = '900 ' + (S.stamp.w * 0.19) + 'px "Pretendard","Noto Sans KR",sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(S.stamp.text || '적발!', 0, 2);
      ctx.restore();
    }
    S.texts.forEach(function (t) {
      var a = 1 - clamp(t.t / 1.0, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      A.txt(ctx, t.s, t.x, t.y, t.size, t.color, 900, 'center');
      ctx.restore();
    });
  }

  /* ------------------------------------------------------------------ HUD */
  function syncHud() {
    if (!S) return;
    var st = curStage();
    el.hud_badge.textContent = mode === 'campaign' ? st.badge : (mode === 'timeattack' ? '⏱' : '∞');
    el.hud_name.textContent = mode === 'campaign' ? st.name : (mode === 'timeattack' ? '60초 타임어택' : '무한 감찰');
    if (el.hud_lv) {
      el.hud_lv.textContent = levelInfo().name;
      el.hud_lv.title = levelInfo().name + '(' + levelInfo().tag + ') — ' + levelInfo().note;
      el.hud_lv.className = 'hud-lv lv' + level;
    }
    el.hud_score.textContent = String(S.score);
    el.res_combo.textContent = String(S.combo);
    el.res_kills.textContent = mode === 'campaign' ? (S.solved + '/' + S.totalRounds) : String(S.solved);
    renderHearts();
    /* 진행 점 */
    if (el.hud_dots) {
      var n = mode === 'campaign' ? S.totalRounds : 5;
      var html = '';
      for (var i = 0; i < n; i++) {
        var cls = i < S.solved ? 'pdot done' : (i === S.solved ? 'pdot on' : 'pdot');
        html += '<span class="' + cls + '"></span>';
      }
      el.hud_dots.innerHTML = html;
    }
    /* 시간 — 정답 위치가 드러난 뒤에는 남은 초를 고정 표시하지 않는다 */
    if (el.hud_time) {
      var showTime = mode === 'timeattack' || (S.task && S.task.kind === 'card' && S.guideSpot < 0);
      el.hud_time.classList.toggle('on', !!showTime);
      if (mode === 'timeattack') {
        var left = Math.max(0, 60 - S.limitT);
        el.hud_time.textContent = Math.ceil(left) + '초';
        el.hud_time.classList.toggle('hot', left < 11);
      } else if (S.task && S.task.kind === 'card') {
        el.hud_time.textContent = Math.ceil(Math.max(0, S.timeLeft)) + '초';
        el.hud_time.classList.toggle('hot', S.timeLeft < 3 && S.guideSpot < 0);
      }
    }
    syncTimer();
  }

  function syncTimer() {
    if (!el.timerfill) return;
    var p = 1;
    if (S.task && S.task.kind === 'card') p = clamp(S.timeLeft / S.clock, 0, 1);
    else if (S.chip) {
      var rect = activeRect(), L = binLayout();
      var floorY = (S.stem ? rect.y + rect.h * 0.86 : L.baseY - 4);
      var top = rect.y + rect.h * 0.19;
      p = clamp((floorY - S.chip.y) / (floorY - top), 0, 1);
    } else p = 1;
    el.timerfill.style.transform = 'scaleX(' + p + ')';
    el.timerfill.classList.toggle('low', p < 0.32);
  }

  function renderHearts(lost) {
    if (!el.hud_energy || !S) return;
    /* 하트는 캠페인·무한 전용 — 타임어택은 60초 타이머로만 판정한다 */
    el.hud_energy.style.display = (mode === 'timeattack') ? 'none' : '';
    if (mode === 'timeattack') { el.hud_energy.innerHTML = ''; return; }
    var html = '';
    for (var i = 0; i < S.maxEnergy; i++) {
      var on = i < S.energy;
      html += '<span class="h' + (on ? '' : ' off') + (lost && i === S.energy ? ' lost' : '') + '">♥</span>';
    }
    el.hud_energy.innerHTML = html;
  }

  /* 타임어택·무한 감찰은 스테이지가 없어 문항이 8단원 전체에서 섞인다 — 사이드 패널과 도움말이
     1스테이지(줄기와 잎) 안내를 그대로 보여 주면 상대도수·왜곡 그래프 문항과 어긋나므로 공통 핵심 6줄을 쓴다 */
  var MODE_GUIDE = [
    '줄기 = 앞자리, 잎 = 일의 자리',
    '계급은 시작 이상 ~ 끝 미만',
    '계급값 = 양 끝값의 평균',
    '히스토그램 넓이 합 = 계급의 크기 × 도수 합',
    '상대도수 = 도수 ÷ 총도수 · 합은 1',
    '총도수가 다르면 상대도수로 비교'
  ];

  function syncSide() {
    if (!S) return;
    var st = curStage();
    var isCamp = mode === 'campaign';
    el.side_guide_stage.textContent = isCamp ? (st.badge + ' ' + st.name) : (mode === 'timeattack' ? '⏱ 타임어택 · 8단원 핵심' : '∞ 무한 감찰 · 8단원 핵심');
    var guide = isCamp ? (st.guide || []) : MODE_GUIDE;
    el.side_guide.innerHTML = guide.map(function (g) { return '<div class="pk-f">' + g + '</div>'; }).join('');
    el.side_progress.innerHTML =
      '<div class="pk-prog-top"><b>' + S.solved + '</b><span>/ ' + (mode === 'campaign' ? S.totalRounds : '∞') + ' 검사</span></div>' +
      '<div class="pk-dots">' + new Array(mode === 'campaign' ? S.totalRounds : 5).fill(0).map(function (_, i) {
        return '<i class="' + (i < S.solved ? 'done' : (i === S.solved ? 'on' : '')) + '"></i>';
      }).join('') + '</div>' +
      /* [R10] 아직 답하지 않은 판에 '정답률 100%'를 띄우지 않는다 — '—'로 */
      '<div class="pk-stat"><span>정답률</span><b>' + (run && run.attempts ? Math.round(run.correct / run.attempts * 100) + '<small>%</small>' : '—') + '</b></div>';
    el.side_run.innerHTML =
      '<div class="pk-stat"><span>최고 콤보</span><b>' + S.maxCombo + '<small>연속</small></b></div>' +
      '<div class="pk-stat"><span>점수</span><b>' + S.score + '<small>점</small></b></div>' +
      /* 타임어택은 에너지를 쓰지 않는다(오답 −3초·−30점) — 쓰지 않는 하트 4/4 를 기록처럼 보여 주지 않는다 */
      (mode === 'timeattack' ? '' : '<div class="pk-stat"><span>에너지</span><b>' + S.energy + '<small>/' + S.maxEnergy + '</small></b></div>');
    el.side_concept.innerHTML =
      '<div class="pk-f cur"><b>' + (isCamp ? curRule() : '문항마다 개념이 달라요') + '</b></div>' +
      '<div class="pk-f">' + (isCamp ? '도수 = 개수 · 상대도수 = 비율' : '세로축 0에서 시작 · 다각형 끝은 0') + '</div>';
    var ms = Object.keys(S.stageStats.misses).sort(function (a, b) { return S.stageStats.misses[b] - S.stageStats.misses[a]; }).slice(0, 3);
    el.side_codes.innerHTML = ms.length ? ms.map(function (k) {
      var c = D.codes[k] || { label: k };
      return '<div class="pk-f"><b>' + esc(c.label) + '</b><em>' + S.stageStats.misses[k] + '회</em></div>';
    }).join('') : '<div class="pk-f">아직 함정이 없어요</div>';
  }

  function curRule() {
    var st = curStage();
    return st.rule || st.concept || '';
  }

  function renderFeed(kind, title, note) {
    var f = el.feed;
    f.className = 'feed on' + (kind === 'good' ? ' good' : '');
    f.innerHTML = '<span class="ft">' + title + '</span><span class="fb">' + note + '</span>';
    clearTimeout(renderFeed._t);
    renderFeed._t = setTimeout(function () { f.className = 'feed'; }, 2800);
  }

  /* ------------------------------------------------------------------ 클리어 */
  function stageClear() {
    if (!S || S.phase === 'clear') return;
    S.phase = 'clear';
    SFX.play('clear');
    S.score += 180 + S.energy * 25;
    run.stages.push({
      badge: curStage().badge,
      name: curStage().name,
      firstTry: S.stageStats.firstTry,
      total: S.stageStats.total,
      attempts: S.stageStats.attempts,
      correct: S.stageStats.correct
    });
    /* 단계별 진행 — 1단계 완주가 2단계 진행으로 섞이지 않게 (writeSave 가 허브 요약 평면 값도 맞춘다) */
    var bk = lvKey();
    save.stageLv[bk] = Math.max(parseInt(save.stageLv[bk], 10) || 0, S.stageIdx + 1);
    if (S.stageIdx + 1 >= stageCount()) { save.clearedLv[bk] = true; run.cleared = true; }
    /* [R9] 지금까지의 누적 걸린 시간을 단계별로 남긴다 — 클리어 화면·인트로 체류는 gameMs에
       들어가지 않으므로 여기서 멈춘다 */
    if (run.priorOn !== false) save.elapsedLv[bk] = Math.min(ELAPSED_CAP, runElapsedMs());
    writeSave();
    /* [R5] 오개념은 스테이지마다 바로 기록에 누적한다 — 중간에 나가거나 탭을 닫아도 남게 */
    flushMisses();
    /* [R5] 마지막 스테이지 클리어 순간 캠페인 최고 기록을 확정한다 — '수업 리포트'를 열지 않고
       '아케이드 홈'으로 나가거나 탭을 닫아도 최고 점수·등급이 남게. 종전에는 리포트 화면을
       거쳐야만 writeFinalBest가 불려, 완주 직후 홈으로 나가면 bestLv·best 가 빈 채였다 */
    if (run.cleared) writeFinalBest();
    var last = S.stageIdx + 1 >= stageCount();
    run.carry = S.score;
    /* [R9] 클리어 카드 정답률도 판(run) 전체 기준 — 사이드·리포트와 같은 값(이전 스테이지 오답 포함) */
    var acc = run.attempts ? run.correct / run.attempts : 1;
    el.clear_badge.textContent = last ? '★' : curStage().badge;
    el.clear_title.textContent = last ? '관제 완료 — 8단원 클리어!' : '스테이지 클리어';
    el.clear_conc.innerHTML = last
      ? '다섯 스테이지를 모두 통과했어요. <b>줄기와 잎 그림</b>부터 <b>상대도수</b>, <b>왜곡 그래프 적발</b>까지 손으로 확인했습니다.'
      : '검사 <b>' + S.solved + '건</b>을 통과하고 다음 구역이 열렸어요.<br><span style="font-size:12.5px;color:#7d8da6">방금 확인한 개념 — ' + esc(curStage().concept) + '</span>';
    el.clear_rows.innerHTML =
      '<div><span>점수</span><b>' + S.score + '</b></div>' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '<em>%</em></b></div>' +
      '<div><span>최고 콤보</span><b>' + S.maxCombo + '</b></div>' +
      '<div><span>검사</span><b>' + S.solved + '<em>건</em></b></div>';
    el.btn_clear_next.textContent = last ? '수업 리포트 →' : '다음 스테이지 →';
    el.btn_clear_next.dataset.last = last ? '1' : '0';
    el.btn_clear_report.style.display = last ? 'none' : '';
    show('clear');
  }

  function endRun() {
    if (!S || !run || run.ended) return;
    run.ended = true;
    S.phase = 'clear';
    SFX.play('clear');
    run.stages.push({
      badge: mode === 'timeattack' ? '⏱' : '∞',
      name: mode === 'timeattack' ? '60초 타임어택' : '무한 감찰',
      firstTry: S.stageStats.firstTry,
      total: S.stageStats.total,   /* 0건으로 끝난 판은 0/0 — 예전 Math.max(1,..) 는 해결 0건인데 0/1 로 보였다 */
      attempts: S.stageStats.attempts,
      correct: S.stageStats.correct
    });
    run.elapsedMs = runElapsedMs();
    var isNew = writeFinalBest();
    renderReport();
    show('report');
    if (isNew) setTimeout(function () { SFX.play('record'); }, 420);
  }

  function gradeOf(acc, score) {
    if (mode === 'campaign') {
      if (acc >= 0.93) return 'S';
      if (acc >= 0.80) return 'A';
      if (acc >= 0.62) return 'B';
      return 'C';
    }
    /* 피버 ×1.5·쿨다운으로 점수 인플레를 줄인 뒤의 문턱 — 좋은 페이스 S 7,000 · A 4,000 · B 2,000 */
    if (score >= 7000) return 'S';
    if (score >= 4000) return 'A';
    if (score >= 2000) return 'B';
    return 'C';
  }

  /* 모드별 최고 기록 — 캠페인·타임어택·무한은 서로 섞이지 않고, 교실 캠페인은 1·2단계가 따로 쌓인다 */
  function modeBest(m, lv) {
    if (m === 'timeattack') return save.timeattack || {};
    if (m === 'endless') return save.endless || {};
    return save.bestLv[(lv === 2 ? '2' : '1')] || {};
  }
  function writeFinalBest() {
    /* [R5] 마지막 스테이지 클리어(stageClear)에서 이미 확정했으면 그대로 둔다 — 다시 계산하면
       같은 점수라 run.newBest가 꺼져 리포트의 '★ 신기록!' 인증이 사라진다.
       캠페인 중간 리포트(완주 전)의 부분 점수는 최고 기록으로 저장하지 않는다 */
    if (run.bestDone) return run.newBest;
    if (run.mode === 'campaign' && !run.cleared) return false;
    run.bestDone = true;
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var score = S ? S.score : 0;
    var grade = gradeOf(acc, score);
    var isNew = false;
    if (run.mode === 'timeattack') {
      var hasTa = own(save.timeattack, 'score');
      if (!hasTa || score > (save.timeattack.score || 0)) {
        /* [R9] 0점 완주도 첫 기록으로 남긴다 — 타이틀·리포트가 '아직 기록 없음' 대신 0점 기록을 보여 주게(0점에는 등급 없음) */
        save.timeattack = (score > 0) ? { score: score, grade: grade, accuracy: acc } : { score: 0, accuracy: acc };
        isNew = score > 0;
      }
    } else if (run.mode === 'endless') {
      var hasEn = own(save.endless, 'score');
      if (!hasEn || score > (save.endless.score || 0)) {
        save.endless = (score > 0) ? { score: score, grade: grade, accuracy: acc } : { score: 0, accuracy: acc };
        isNew = score > 0;
      }
    } else {
      var bk = run.level === 2 ? '2' : '1';
      if (score > ((save.bestLv[bk] || {}).score || 0)) {
        save.bestLv[bk] = { score: score, grade: grade, accuracy: acc };
        isNew = score > 0;
      }
    }
    /* [R5] 오개념은 아직 저장하지 않은 몫만 더한다(flushMisses) — 스테이지 클리어마다 이미 누적한
       몫을 또 더하지 않게. 나가기·다시 시작 뒤에도 남는 것도 같은 함수가 맡는다 */
    flushMisses();
    writeSave();
    /* [R3] 신기록 여부는 '이전 최고를 넘었는지'로만 판단한다 — 리포트가 mb.score === score 로
       다시 계산하던 예전 방식은 이전 최고와 동점일 때도 '신기록'·NEW BEST 를 띄웠다 */
    run.newBest = isNew;
    return isNew;
  }
  /* [R5] 오개념 집계 저장 — 아직 세이브에 넣지 않은 몫(run.missMark 기준)만 더한다.
     예전에는 리포트를 열 때(writeFinalBest)만 저장해서, 중간에 일시정지→나가기·
     타임어택/무한 '처음부터 다시'·탭 닫기로 판을 버리면 그때까지 틀린 오개념이 통째로 사라졌다.
     스테이지 클리어·나가기·다시 시작·pagehide 에서 불러 주고, 바뀐 것이 있을 때만 저장한다(이중 집계 없음) */
  function flushMisses() {
    if (!run) return false;
    run.missMark = run.missMark || {};
    var changed = false;
    Object.keys(run.misses || {}).forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(D.codes, k)) return;
      var n = Math.max(0, Math.floor(run.misses[k] || 0));
      var d = n - (run.missMark[k] || 0);
      if (d > 0) { save.misses[k] = Math.min(9999, (save.misses[k] || 0) + d); changed = true; }
      run.missMark[k] = n;
    });
    if (changed) writeSave();
    return changed;
  }

  /* ------------------------------------------------------------------ 리포트 */
  function renderReport() {
    if (!run) return;
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S ? S.score : 0);
    var misses = Object.keys(run.misses).filter(function (k) { return k !== 'timeout'; }).map(function (k) {
      var c = D.codes[k] || { label: k, note: '' };
      return { code: k, count: run.misses[k], label: c.label, note: c.note };
    }).sort(function (a, b) { return b.count - a.count; }).slice(0, 3);
    var lastRow = run.stages.length ? run.stages[run.stages.length - 1] : null;
    var clearedLabel = run.cleared ? '⑤ 왜곡 보스까지'
      : (run.mode !== 'campaign' ? (run.mode === 'timeattack' ? '⏱ 60초 타임어택' : '∞ 무한 감찰')
        : (lastRow ? lastRow.badge + ' ' + lastRow.name + '까지' : '기록 없음'));
    /* 캠페인을 완주하기 전에 클리어 화면의 '수업 리포트'로 들어온 중간 리포트인가 */
    var midCampaign = run.mode === 'campaign' && !run.cleared;
    var toCnt = run.misses.timeout || 0;
    var teacher;
    if (!run.attempts) {
      teacher = '이번 판에는 검사를 통과하지 못했어요. 자료를 <b>계급 칸</b>에 넣는 것부터 다시 해 보게 하세요.';
    } else if (misses.length) {
      teacher = '오늘은 <b>' + esc(misses[0].label) + '</b> 하나만 다시 짚어 주세요. ' + esc((D.codes[misses[0].code] || {}).note || '');
    } else if (toCnt > 0 || run.attempts > run.correct) {
      /* [R5] 함정 코드(misses)는 timeout을 빼고 세기 때문에 시간 초과만 있으면 misses가 비어,
         정답률이 0~50%인데도 '모든 검사를 한 번에 통과했어요'가 떠 정답률과 모순됐다 */
      teacher = (toCnt > 0 ? '시간 초과로 놓친 검사가 <b>' + toCnt + '번</b> 있었어요. ' : '다시 확인한 답이 있었어요. ')
        + '제한 시간 안에 위조된 곳을 먼저 찾는 연습을 해 보게 하세요.';
    } else {
      teacher = (midCampaign ? '지금까지 모든 검사를 한 번에 통과했어요.' : '모든 검사를 한 번에 통과했어요.')
        + ' <b>상대도수의 합은 1</b>이라는 점을 학생이 직접 설명하게 해 보세요.';
    }
    var score = S ? S.score : 0;
    /* [R10] 0점으로 끝난 타임어택·무한은 등급이 없다 — 점수가 없는데 리포트 머리·인증 카드에
       'C' 등급이 찍혔다(저장 기록에는 R9부터 등급을 넣지 않았는데 화면만 남아 있었음) */
    var noGrade = run.mode !== 'campaign' && score <= 0;
    window.ArcadeReport.mount(el.report_mount, {
      title: run.mode === 'campaign' ? (midCampaign ? '수업 중간 리포트' : '수업 마무리 리포트') : (run.mode === 'timeattack' ? '60초 타임어택 리포트' : '무한 감찰 리포트'),
      unitLabel: D.unitLabel,
      modeLabel: run.mode === 'campaign'
        ? ('관제 모드 · ' + D.levelInfo(run.level || level).name + '(' + D.levelInfo(run.level || level).tag + ')')
        : ((run.mode === 'timeattack' ? '타임어택' : '무한 감찰') + ' · ' + D.levelInfo(run.level || level).name),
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
        { label: '해결한 검사', value: run.total + '건' },
        { label: '최고 콤보', value: (run.maxCombo || 0) + '연속' }
      ].concat(run.mode === 'timeattack' ? [] : [
        { label: '남은 에너지', value: (S ? S.energy : 0) + '/' + (S ? S.maxEnergy : 0) }
      ])
    });
    if (noGrade) {
      /* 공용 report.js는 등급을 못 받으면 'C'로 채우므로, 마운트 뒤 배지를 치운다(공용 파일은 그대로) */
      var gb = el.report_mount.querySelector('.grade-badge');
      if (gb) { gb.style.display = 'none'; gb.setAttribute('aria-hidden', 'true'); gb.setAttribute('data-grade', '-'); gb.textContent = ''; }
    }
    /* [R10] 한 번도 통과하지 못한 판(0점 타임어택 등)의 '첫 시도 정답 0/0'은 '—'로 — 분모 0을 보여 주지 않는다 */
    if (!run.total) {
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
    var rlv = run.level === 2 ? 2 : 1;
    var mb = modeBest(run.mode, rlv);
    var isNew = !!run.newBest;
    /* 저장된 최고가 없는데 0점으로 끝난 첫 판(타임어택 0점 등) — 예전에는
       '타임어택 최고 0점 · -등급'·'개인 최고 0점'이 떴다 */
    /* [R9] 0점 완주도 타임어택·무한 첫 기록으로 저장되므로 숫자 점수(0 포함)가 있으면 기록이 있다 */
    var hasRec = own(mb, 'score');
    var bestShown = Math.max(mb.score || 0, score);
    /* [R5] 중간 리포트의 부분 점수는 최고 기록으로 저장되지 않으므로 '개인 최고'라고 부르지 않는다 */
    var certBest;
    if (midCampaign) {
      certBest = mb.score > 0
        ? '이번 판 ' + score + '점 · 최고 기록 ' + mb.score + '점'
        : (score > 0 ? '이번 판 ' + score + '점 · 5스테이지를 모두 마치면 최고 기록으로 저장돼요' : '아직 기록 없음');
    } else {
      certBest = (hasRec || bestShown > 0)
        ? (run.mode === 'campaign' ? '개인 최고 ' : (run.mode === 'timeattack' ? '타임어택 최고 ' : '무한 최고 ')) + bestShown + '점'
        : '아직 기록 없음';
    }
    el.report_cert.innerHTML =
      '<div class="cert">' +
        (isNew ? '<span class="cert-new">NEW BEST</span>' : '') +
        '<div class="cert-top"><span>PICKLE ARCADE · UNIT 8</span><span>데이터 팩트체크</span></div>' +
        (noGrade
          ? '<div class="cert-grade" data-grade="-" aria-label="등급 없음">–</div>'
          : '<div class="cert-grade" data-grade="' + esc(grade) + '">' + esc(grade) + '</div>') +
        '<div class="cert-score">' + esc(score) + '<span>점</span></div>' +
        '<div class="cert-rows">' +
          '<div><span>정답률</span><b>' + Math.round(acc * 100) + '%</b></div>' +
          '<div><span>첫 시도 정답</span><b>' + (run.total ? run.firstTry + '/' + run.total : '—') + '</b></div>' +
          '<div><span>최고 콤보</span><b>' + (run.maxCombo || 0) + '</b></div>' +
        '</div>' +
        '<div class="cert-foot">' + new Date().toLocaleDateString('ko-KR') + ' · 이 기기에만 저장됨</div>' +
        '<div class="cert-best">' + certBest + '</div>' +
      '</div>';
    el.record_ribbon.classList.toggle('on', !!isNew);
    var doneStages = Math.min(D.stagesFor(rlv).length, parseInt(save.stageLv[String(rlv)], 10) || 0);
    var bestLine;
    if (run.mode === 'campaign') {
      var lvi = D.levelInfo(run.level || level);
      /* [R10] 등급이 비어 있으면(손상 저장값 정제 등) '-등급'을 찍지 않고 점수만 보여 준다 */
      bestLine = midCampaign
        ? ('진행 ' + doneStages + '/' + D.stagesFor(rlv).length + ' · ' + lvi.name + '(' + lvi.tag + ')' +
          (mb.score > 0 ? ' · 최고 기록 ' + mb.score + '점' + (mb.grade ? ' · ' + mb.grade + '등급' : '') : ' · 5스테이지를 모두 마치면 최고 기록으로 저장돼요'))
        : ('최고 기록 ' + (mb.score || 0) + '점' + (mb.grade ? ' · ' + mb.grade + '등급' : '') + ' · 진행 ' + doneStages + '/' + D.stagesFor(rlv).length);
    } else if (run.mode === 'timeattack') {
      bestLine = '타임어택 최고 ' + (mb.score || 0) + '점' + (mb.grade ? ' · ' + mb.grade + '등급' : '');
    } else {
      bestLine = '무한 감찰 최고 ' + (mb.score || 0) + '점';
    }
    el.report_best.textContent = (run.mode === 'campaign' || hasRec || bestShown > 0) ? bestLine : '아직 저장된 기록이 없어요 — 검사를 통과하면 점수가 기록돼요.';
    /* [R6] 타임어택·무한 리포트에는 스테이지가 없다 — 버튼 문구를 실제 동작(타이틀로)에 맞춘다 */
    if (el.btn_report_stage) el.btn_report_stage.textContent = run.mode === 'campaign' ? '스테이지 선택' : '타이틀로';
  }

  /* ---------------------------------------------------------------- 난이도 선택
     타이틀 칩에서만 바꿔요. 직접 고른 단계는 세이브(level·levelPicked)에 남고,
     기본 진입은 언제나 1단계(쉬움). */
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
    if (el.diff_note) el.diff_note.textContent = levelInfo().note;
    if (el.hud_lv) {
      el.hud_lv.textContent = levelInfo().name;
      el.hud_lv.title = levelInfo().name + '(' + levelInfo().tag + ') — ' + levelInfo().note;
      el.hud_lv.className = 'hud-lv lv' + level;
    }
  }
  function setLevel(next, quiet) {
    next = next === 2 ? 2 : 1;
    if (!quiet) { save.level = next; save.levelPicked = true; }
    if (next === level) { if (!quiet) writeSave(); refreshDiffUI(); return; }
    level = next;        /* 진행·기록은 stageLv·clearedLv·bestLv 에서 단계별로 바로 읽는다 */
    if (!quiet) writeSave();
    refreshDiffUI();
    paintTitle();
    if (!quiet) toast(levelInfo().name + ' · ' + levelInfo().tag + ' — ' + levelInfo().note);
  }

  /* ---------------------------------------------------------------- 타이틀 */
  function paintTitle() {
    var cb = curBest();
    var best = cb && cb.score ? cb : null;
    /* [R9] 0점으로 끝난 판도 기록으로 남으므로 숫자 점수(0 포함)가 있으면 표시한다 */
    var ta = (save.timeattack && own(save.timeattack, 'score')) ? save.timeattack : null;
    var en = (save.endless && own(save.endless, 'score')) ? save.endless : null;
    var stp = progStage(), clr = progCleared();
    var parts = [];
    /* [R10] 등급이 비어 있으면(손상 저장값 정제 등) '-등급'을 찍지 않고 점수만 보여 준다 */
    if (best) parts.push('최고 <b>' + esc(best.score) + '점</b>' + (best.grade ? ' · ' + esc(best.grade) + '등급' : ''));
    if (stp > 0) parts.push('진행 <b>' + stp + '/' + stageCount() + '</b>' + ((clr && stp >= stageCount()) ? ' (완주)' : ''));
    if (ta) parts.push('타임어택 <b>' + esc(ta.score) + '점</b>');
    if (en) parts.push('무한 <b>' + esc(en.score) + '점</b>');
    el.title_best.innerHTML = parts.length ? parts.join(' · ') : '아직 기록이 없어요 — 첫 보고서를 적발해 보세요.';
    /* 완주했거나 아직 시작 전이면 '이어하기'가 갈 곳이 없다 — 숨긴다 */
    el.btn_continue.style.display = (stp > 0 && stp < stageCount()) ? '' : 'none';
    if (el.fact_count) el.fact_count.textContent = '5스테이지 · 검사 ' + totalRounds() + '건';
    refreshDiffUI();
    sizeTitle();
  }

  /* ------------------------------------------------------------------ 인트로 */
  function openIntro(idx) {
    var arr = stageList();
    idx = Math.max(0, Math.min(arr.length - 1, idx || 0));
    var st = arr[idx];
    if (!st) return;
    el.intro_step.textContent = (idx + 1) + ' / ' + arr.length;
    el.intro_dots.innerHTML = arr.map(function (s, i) {
      return '<span class="idot' + (i < idx ? ' done' : (i === idx ? ' on' : '')) + '"></span>';
    }).join('');
    el.intro_badge.textContent = st.badge;
    el.intro_name.textContent = st.name;
    el.intro_concept.innerHTML = esc(st.concept);
    el.intro_text.innerHTML = st.text;
    el.intro_tip.innerHTML = st.tip;
    el.intro_rounds.textContent = levelInfo().name + '(' + levelInfo().tag + ') · 검사 ' + st.rounds.length + '건 · ' + (level === 1 ? '약 2~3분' : '약 3~4분');
    el.btn_intro_go.dataset.idx = String(idx);
    show('intro');
  }

  /* ------------------------------------------------------------------ 입력 */
  function canvasPoint(e) {
    var r = el.wrap.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (view.w / r.width),
      y: (e.clientY - r.top) * (view.h / r.height)
    };
  }

  function bindInput() {
    var wrap = el.wrap;
    wrap.addEventListener('pointerdown', function (e) {
      if (screen !== 'play') return;
      /* 멀티터치에서 두 번째 손가락·우클릭은 무시 — 한 번에 두 곳이 찍히지 않게 */
      if (e.isPrimary === false) return;
      if (e.pointerType === 'mouse' && e.button > 0) return;
      /* 캔버스를 누르면 버튼 포커스는 놓는다 — 다음 Enter가 버튼을 다시 누르지 않게 */
      try { if (document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur(); } catch (e0) {}
      SFX.unlock();
      var p = canvasPoint(e);
      tapPoint(p.x, p.y);
    });
    wrap.addEventListener('pointermove', function (e) {
      if (screen !== 'play' || e.pointerType !== 'mouse') return;
      var p = canvasPoint(e);
      var hover = -1;
      if (S && S.task && S.task.kind === 'card' && S.cardL) {
        S.cardL.spots.forEach(function (s, i) {
          if (p.x >= s.x && p.x <= s.x + s.w && p.y >= s.y && p.y <= s.y + s.h) hover = i;
        });
      }
      el.wrap.style.cursor = hover >= 0 ? 'pointer' : 'default';
    });
    function clearHover() { if (el.wrap) el.wrap.style.cursor = 'default'; }
    wrap.addEventListener('pointercancel', clearHover);
    wrap.addEventListener('lostpointercapture', clearHover);
    wrap.addEventListener('pointerleave', clearHover);
    /* [R5] 우클릭 메뉴·모바일 길게 누르기 메뉴가 캔버스 탭을 가로채지 않게 (형제 단원과 같은 처리) */
    wrap.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    document.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;   /* Ctrl+R 새로고침 등 브라우저 단축키를 가로채지 않는다 */
      if (e.repeat) return;   /* 키를 누르고 있을 때 Esc 일시정지가 오가거나 Enter가 화면을 건너뛰지 않게 */
      var k = e.key.toLowerCase();
      if (k === 'm') { toggleSound(); return; }
      if (el.help && el.help.classList.contains('on')) {
        if (k === 'tab') { trapTab(el.help, e); return; }
        if (k === 'arrowdown' || k === 'arrowup' || k === 'pagedown' || k === 'pageup') {
          /* 닫기 버튼에 포커스가 있어도 키보드로 도움말 본문을 스크롤할 수 있게 */
          var hb = el.help.querySelector('.help-body');
          if (hb) {
            e.preventDefault();
            var hStep = Math.max(48, Math.round(hb.clientHeight * 0.82));
            var hTop = k === 'arrowdown' ? 40 : (k === 'arrowup' ? -40 : (k === 'pagedown' ? hStep : -hStep));
            hb.scrollTop = Math.max(0, hb.scrollTop + hTop);
          }
          return;
        }
        if (k === 'escape' || (k === 'enter' && !focusedButton())) { e.preventDefault(); closeHelp(); }
        return;
      }
      if (k === 'escape') {
        if (screen === 'play') {
          e.preventDefault();
          if (paused) setPaused(false);
          else if (canPause()) setPaused(true);
        } else if (screen === 'intro') { navAt = performance.now(); show('title'); }
        else if (screen === 'report' || screen === 'clear') { paintTitle(); show('title'); }
        return;
      }
      /* 타이틀: ←→ 난이도, C 이어하기, T 타임어택, E 무한, H 도움말, Enter 시작 */
      if (screen === 'title') {
        if (k === 'arrowleft' || k === 'arrowright') {
          if (focusedButton() && document.activeElement.classList.contains('dp-chip')) return; /* 칩 자체 핸들러 */
          e.preventDefault(); SFX.unlock(); setLevel(level === 2 ? 1 : 2); return;
        }
        if (k === 'h') { openHelp(); return; }
        if (k === 'c' && el.btn_continue.style.display !== 'none') { SFX.unlock(); openIntro(progStage()); return; }
        if (k === 't') { SFX.unlock(); newRun('timeattack', 0); return; }
        if (k === 'e') { SFX.unlock(); newRun('endless', 0); return; }
        if (k === 'enter') {
          if (focusedButton()) return;
          e.preventDefault();
          if (!navGo()) return;
          SFX.unlock(); openIntro(0);
        }
        return;
      }
      if (screen === 'intro' && k === 'enter') {
        if (focusedButton()) return;
        e.preventDefault();
        if (!navGo()) return;
        SFX.unlock();
        newRun('campaign', parseInt(el.btn_intro_go.dataset.idx, 10) || 0);
        return;
      }
      if (screen === 'clear' && k === 'enter') {
        if (focusedButton()) return;
        e.preventDefault();
        if (!navGo(220)) return;
        if (el.btn_clear_next) el.btn_clear_next.click();
        return;
      }
      if (screen === 'report' && k === 'enter') {
        if (focusedButton()) return;
        e.preventDefault();
        if (!navGo(220)) return;
        if (el.btn_report_again) el.btn_report_again.click();
        return;
      }
      if (screen !== 'play' || !S) return;
      if (paused) {
        if (k === 'tab') { trapTab(el.pause, e); return; }
        if (k === 'r') { e.preventDefault(); restartStage(); }
        else if (k === 'h') { e.preventDefault(); openHelp(); }
        else if (k === 'arrowdown' || k === 'arrowup') {
          e.preventDefault();
          /* [R6] 화면·Tab 순서와 같은 순서(계속하기 → 안내 → 처음부터 → 나가기 → 효과음)로 옮긴다 —
             예전에는 효과음이 나가기보다 앞에 있어 ↓가 '나가기'를 건너뛰고 소리로 갔다 */
          var btns = [el.btn_pause_resume, el.btn_pause_help, el.btn_pause_restart, el.btn_pause_quit, el.btn_pause_sound]
            .filter(function (b) { return b && b.offsetParent !== null; });
          var cur = btns.indexOf(document.activeElement);
          var nxt = k === 'arrowdown' ? (cur + 1) % btns.length : (cur + btns.length - 1) % btns.length;
          if (btns[nxt]) btns[nxt].focus();
        }
        return;
      }
      if (k === 'h') { e.preventDefault(); if (paused) { openHelp(); return; } if (!canPause()) return; setPaused(true); openHelp(); return; }
      /* Tab으로 포커스한 플레이 화면 버튼(나가기 등)은 Enter·Space가 그 버튼을 실행한다 — 기본 클릭에 양보 */
      if ((k === 'enter' || k === ' ') && focusedButton()) {
        var aeP = document.activeElement;
        if (aeP && aeP.closest && aeP.closest('.screen[data-screen="play"]')) {
          e.preventDefault();
          aeP.click();
          if (document.activeElement === aeP && aeP.blur) aeP.blur();
          return;
        }
      }
      /* 라운드를 마친 직후 Enter — 다음 검사로 넘어간다 */
      if ((k === 'enter' || k === ' ') && S.sub.phase === 'done') { e.preventDefault(); if (!navGo(180)) return; nextRound(); return; }
      if (S.sub.phase !== 'run' || S.dying) return;
      /* 방향키 포커스 이동 + Enter/Space 선택 — 잎 10개 이상이어도 전부 도달 가능 */
      if (k.indexOf('arrow') === 0) {
        e.preventDefault();
        /* [R9] 정답 공개 뒤에는 방향키 포커스를 움직이지 않는다(공개된 칸을 번호키로 바로 고르게) */
        if (S.guideSpot >= 0 || S.fileGuide >= 0 || S.sub.revealed) { S.kbFocus = -1; return; }
        kbModeGlobal = true; S.kbMode = true;
        moveKbFocus(k.slice(5));
        return;
      }
      if (k === 'enter' || k === ' ') {
        if (S.kbFocus >= 0) { e.preventDefault(); kbModeGlobal = true; S.kbMode = true; pickKbFocus(); }
        return;
      }
      /* 숫자 1~9, 0=10번째, -=11번째, ==12번째 (화면 순서) */
      var n = -1;
      if (/^[1-9]$/.test(k)) n = parseInt(k, 10) - 1;
      else if (k === '0') n = 9;
      else if (k === '-') n = 10;
      else if (k === '=') n = 11;
      if (n >= 0) {
        e.preventDefault();
        kbModeGlobal = true; S.kbMode = true; S.kbFocus = n;
        pickKbFocus();
      }
    });
    el.btn_help_close && el.btn_help_close.addEventListener('click', function () { SFX.play('click'); closeHelp(); });
    /* 시트 바깥을 눌러도 닫힌다 — 작은 휴대폰에서 닫기 버튼이 스크롤 아래로 밀려도 탈출할 수 있게 */
    el.help && el.help.addEventListener('click', function (e) { if (e.target === el.help) closeHelp(); });
    /* inert 미지원 환경용 가드 — 모달 밖으로 나간 포커스를 안으로 되돌린다 */
    document.addEventListener('focusin', function (e) {
      if (!e || !e.target) return;
      if (el.help && el.help.classList.contains('on')) focusInside(el.help, el.btn_help_close);
      else if (el.pause && el.pause.classList.contains('on')) focusInside(el.pause, el.btn_pause_resume);
    });
    el.btn_how && el.btn_how.addEventListener('click', function () { openHelp(); });
    el.btn_sound && el.btn_sound.addEventListener('click', toggleSound);
  }

  /* 화면에 보이는 순서의 탭 대상 목록 — 숫자 키·방향키·배지가 모두 이 순서를 쓴다.
     막대 그래프는 왼쪽부터 막대, 그 뒤 축/끝. 그 밖(보기·표·잎)은 위→아래·왼→오른 순.
     잎이 10~11개여도 0·- 키와 방향키로 전부 선택할 수 있다. */
  function orderedCardSpots() {
    if (!S || !S.cardL) return [];
    var spots = S.cardL.spots, descs = (S.task && S.task.spots) || [];
    var list = [];
    for (var i = 0; i < spots.length; i++) {
      var sp = spots[i];
      if (!sp || !(sp.w > 0) || !(sp.h > 0)) continue;
      list.push({ i: i, sp: sp, d: descs[i] || {} });
    }
    var card = (S.task && S.task.card) || {};
    if (card.type === 'bars') {
      var bars = list.filter(function (o) { return o.d.i !== undefined; })
        .sort(function (a, b) { return a.d.i - b.d.i; });
      var extra = list.filter(function (o) { return o.d.i === undefined; })
        .sort(function (a, b) { return a.sp.x - b.sp.x; });
      return bars.concat(extra);
    }
    list.sort(function (a, b) {
      var dy = a.sp.y - b.sp.y;
      if (Math.abs(dy) > Math.max(6, Math.min(a.sp.h, b.sp.h) * 0.25)) return dy;
      return a.sp.x - b.sp.x;
    });
    return list;
  }
  function kbRects() {
    if (!S || !S.task) return [];
    if (S.task.kind === 'file') return binLayout().rects;
    return orderedCardSpots().map(function (o) { return o.sp; });
  }
  function pickKbFocus() {
    if (!S || S.kbFocus < 0) return;
    if (S.task.kind === 'file') {
      var L = binLayout();
      if (L.rects[S.kbFocus]) tryFile(S.kbFocus, L);
    } else {
      var pick = orderedCardSpots()[S.kbFocus];
      if (pick) tryCard(pick.i, pick.sp);
    }
  }
  function moveKbFocus(dir) {
    var rects = kbRects();
    if (!rects.length) return;
    if (S.kbFocus < 0 || S.kbFocus >= rects.length) { S.kbFocus = 0; return; }
    var cur = rects[S.kbFocus];
    var cx = cur.x + cur.w / 2, cy = cur.y + cur.h / 2;
    var best = -1, bestScore = Infinity;
    rects.forEach(function (r, i) {
      if (i === S.kbFocus || !r || !(r.w > 0)) return;
      var dx = (r.x + r.w / 2) - cx, dy = (r.y + r.h / 2) - cy;
      var primary = dir === 'left' ? -dx : dir === 'right' ? dx : dir === 'up' ? -dy : dy;
      if (primary <= 2) return;
      var cross = (dir === 'left' || dir === 'right') ? Math.abs(dy) : Math.abs(dx);
      var score = primary + cross * 2.2;
      if (score < bestScore) { bestScore = score; best = i; }
    });
    if (best >= 0) S.kbFocus = best;
    else if (dir === 'right' || dir === 'down') S.kbFocus = (S.kbFocus + 1) % rects.length;
    else S.kbFocus = (S.kbFocus + rects.length - 1) % rects.length;
    SFX.play('tick');
  }

  /* 도움말 시트 — 터치 조작과 이번 단원 공식을 함께 보여준다 */
  function closeHelp() {
    if (!el.help || !el.help.classList.contains('on')) return;
    el.help.classList.remove('on');
    syncModalInert();
    /* 닫은 뒤 포커스를 풀어 준다 — Enter가 '알겠어요'를 다시 누르지 않게 */
    if (document.activeElement && el.help.contains(document.activeElement)) { try { document.activeElement.blur(); } catch (e0) {} }
    /* 일시정지에서 연 도움말을 닫으면 '계속하기'로 포커스를 돌려준다 — Enter·방향키로 바로 이어 가게 */
    if (paused && el.pause && el.pause.classList.contains('on') && el.btn_pause_resume) { helpReturnFocus = null; try { el.btn_pause_resume.focus(); } catch (e1) {} }
    else { var back = helpReturnFocus; helpReturnFocus = null; restoreFocusToGame(back); }
  }
  function openHelp() {
    /* 캠페인에서는 그 스테이지 공식, 타임어택·무한은 여러 단원이 섞이므로 8단원 핵심 6줄 */
    helpReturnFocus = document.activeElement;
    var inCamp = !!(S && screen === 'play' && mode === 'campaign');
    if (el.help_guide_name) {
      el.help_guide_name.textContent = inCamp
        ? (curStage().badge + ' ' + curStage().name + ' — ' + curStage().concept)
        : ((S && screen === 'play' && mode === 'timeattack') ? '⏱ 60초 타임어택 · 8단원 핵심'
          : ((S && screen === 'play' && mode === 'endless') ? '∞ 무한 감찰 · 8단원 핵심' : '8단원 핵심 정리'));
    }
    if (el.help_guide) {
      var guide = inCamp ? (curStage().guide || []) : MODE_GUIDE;
      el.help_guide.innerHTML = guide.map(function (g) {
        return '<div class="hg"><span>' + esc(g) + '</span></div>';
      }).join('');
    }
    /* 지금 단계는 짧게 — 긴 설명은 아래 도움말 문장이 이미 두 단계를 안내한다 (좀은 화면에서 칸이 잘리지 않게) */
    if (el.help_level) el.help_level.textContent = levelInfo().name + '(' + levelInfo().tag + ')';
    if (el.help) el.help.classList.add('on');
    syncModalInert();
    /* 키보드 사용자가 Enter·Esc로 바로 닫기 — 포커스를 '알겠어요'로 옮긴다 */
    if (el.btn_help_close) { try { el.btn_help_close.focus(); } catch (e1) {} }
    if (SFX.play) SFX.play('click');
  }

  function toggleSound() {
    var on = SFX.toggle();
    el.btn_sound.textContent = on ? '🔊' : '🔇';
    syncPauseSound();   /* 일시정지 카드의 소리 버튼 이름도 함께 — M 키로 끈 뒤 '켜짐'으로 남아 있던 것 */
  }

  function exitToTitle() {
    /* [R5] 일시정지→나가기로 판을 버려도 그때까지 틀린 오개념은 기록에 남긴다 */
    if (run) flushMisses();
    setPaused(false);
    S = null; B = null; mode = 'campaign';
    clearFeed();
    document.body.classList.remove('fever');
    paintTitle();
    show('title');
  }

  /* ------------------------------------------------------------------ 루프 */
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    if (screen === 'play' && S) {
      if (!paused && S.phase === 'run') update(dt);
      if (!paused) { render(); syncTimer(); }
      else if (S.redraw) { S.redraw = false; render(); }
    } else if (screen === 'title' && tctx && el.cv_title) {
      if (!el.cv_title._w) sizeTitle();
      /* 타이틀 미리보기는 30fps 면 충분하다 — 부드러운 움직임은 유지하고 배터리·GPU 부하는 절반으로 */
      if (ts - titleAt >= 30) {
        titleAt = ts;
        var w = el.cv_title._w || 320, h = el.cv_title._h || 320;
        A.drawTitle(tctx, w, h, ts / 1000);
      }
    }
  }

  /* ------------------------------------------------------------------ 부트 */
  function boot() {
    loadSave();
    paintTitle();
    bindInput();
    /* 그림(배경·캐릭터)이 도착하면 정적 레이어를 다시 만든다 — 느린 회선에서 배경 없는 판이 굳지 않게 */
    A.load(function () { if (A.invalidate) A.invalidate(); if (screen === 'play') layout(); });

    el.btn_start.addEventListener('click', function () { SFX.unlock(); openIntro(0); });
    el.btn_continue.addEventListener('click', function () { SFX.unlock(); openIntro(progStage() >= stageCount() ? 0 : progStage()); });
    el.btn_timeattack.addEventListener('click', function () { SFX.unlock(); newRun('timeattack', 0); });
    el.btn_endless.addEventListener('click', function () { SFX.unlock(); newRun('endless', 0); });
    el.btn_reset.addEventListener('click', function () {
      if (!window.confirm('이 기기의 기록(최고 점수·진행 단계·오개념 기록)을 모두 지울까요? 되돌릴 수 없어요.')) return;
      window.ArcadeSave.reset(KEY);
      loadSave(); paintTitle();
      toast('이 기기의 기록을 지웠어요');
    });
    /* 난이도 칩 — 클릭·키보드(←→ / Home / End) 둘 다 지원 */
    el.diff_btns = [].slice.call(document.querySelectorAll('#diff-pick .dp-chip'));
    el.diff_btns.forEach(function (b, i) {
      b.addEventListener('click', function (ev) { SFX.unlock(); setLevel(+b.getAttribute('data-level')); if (ev && ev.detail > 0) { try { b.blur(); } catch (e0) {} } });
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
    el.btn_intro_back.addEventListener('click', function () { show('title'); });
    el.btn_intro_go.addEventListener('click', function () {
      var i = parseInt(el.btn_intro_go.dataset.idx, 10) || 0;
      newRun('campaign', i);
    });
    el.btn_home.addEventListener('click', function () { if (canPause()) setPaused(true); });
    if (el.btn_pause_resume) el.btn_pause_resume.addEventListener('click', function () { setPaused(false); });
    if (el.btn_pause_help) el.btn_pause_help.addEventListener('click', openHelp);
    if (el.btn_pause_restart) el.btn_pause_restart.addEventListener('click', restartStage);
    if (el.btn_pause_quit) el.btn_pause_quit.addEventListener('click', function () { setPaused(false); exitToTitle(); });
    if (el.btn_pause_sound) el.btn_pause_sound.addEventListener('click', function () {
      toggleSound(); syncPauseSound(); if (SFX.enabled()) SFX.play('click');
    });
    if (el.pause) el.pause.addEventListener('click', function (e) { if (e.target === el.pause) setPaused(false); });
    el.btn_clear_next.addEventListener('click', function () {
      /* 클리어 화면에서만 동작 — '다음' 연타로 스테이지를 건너뛰지 않게 */
      var on = document.querySelector('.screen.on');
      if (on && on.dataset.screen !== 'clear') return;
      if (el.btn_clear_next.dataset.last === '1') {
        run.elapsedMs = runElapsedMs();
        writeFinalBest(); renderReport(); show('report');
      } else {
        mode = 'campaign';
        startStage(S.stageIdx + 1);
      }
    });
    el.btn_clear_report.addEventListener('click', function () {
      run.elapsedMs = runElapsedMs();
      writeFinalBest(); renderReport(); show('report');
    });
    el.btn_clear_home.addEventListener('click', function () { window.location.href = '../'; });
    el.btn_report_again.addEventListener('click', function () {
      /* 보던 리포트와 같은 모드로 다시 — 타임어택 리포트에서 캠페인으로 튀지 않게 */
      var m = run ? run.mode : 'campaign';
      newRun(m, 0);
    });
    el.btn_report_stage.addEventListener('click', function () { paintTitle(); show('title'); });
    el.btn_report_home.addEventListener('click', function () { window.location.href = '../'; });
    el.btn_sound.textContent = SFX.enabled() ? '🔊' : '🔇';

    /* HTML 버튼 클릭 효과음 — 캔버스 밖 버튼도 누른 느낌이 나게
       (openHelp·restartStage·setPaused·pause_sound 는 자기 처리를 하며 직접 소리를 낸다) */
    ['btn_start', 'btn_continue', 'btn_timeattack', 'btn_endless', 'btn_intro_go', 'btn_intro_back',
      'btn_clear_next', 'btn_clear_report', 'btn_clear_home', 'btn_report_again', 'btn_report_stage', 'btn_report_home',
      'btn_pause_resume', 'btn_pause_quit', 'btn_reset'].forEach(function (k2) {
      var b2 = el[k2];
      if (b2) b2.addEventListener('click', function () { SFX.unlock(); SFX.play('click'); });
    });

    /* 화면 회전·창 크기 변경 직후에는 미디어쿼리·flex 높이가 몇 프레임에 걸쳐
       정해져 캔버스가 몇 px 작게 잡힐 수 있다 — 다음 프레임과 잠시 뒤에 한 번 더 맞춰
       캔버스가 남은 공간을 정확히 채우게 한다. */
    function relayoutSoon() {
      if (screen !== 'play') return;
      layout();
      requestAnimationFrame(function () { if (screen === 'play') layout(); });
      [120, 360].forEach(function (ms) {
        setTimeout(function () { if (screen === 'play') layout(); }, ms);
      });
    }
    window.addEventListener('resize', function () {
      if (screen === 'play') relayoutSoon();
      else {
        sizeTitle();
        requestAnimationFrame(sizeTitle);
      }
    });
    window.addEventListener('orientationchange', function () {
      setTimeout(function () { if (screen === 'play') relayoutSoon(); }, 220);
    });
    document.addEventListener('visibilitychange', function () {
      lastTs = 0;
      if (document.hidden && canPause() && !paused && !(el.help && el.help.classList.contains('on'))) setPaused(true);
    });
    /* [R5] 탭을 닫거나 이동할 때도 그때까지 틀린 오개념을 남긴다(바뀐 몫이 있을 때만 저장) */
    window.addEventListener('pagehide', function () { if (run) flushMisses(); });

    requestAnimationFrame(frame);
  }

  /* 테스트·검수용 상태 훅 — 정답이 들어 있어 로컬(localhost·file:) + ?dev=1 일 때만 노출한다.
     (?debug=1 도 같은 뜻으로 받아 준다) */
  var DEBUG = false;
  try {
    var isLocalDev = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) || window.location.protocol === 'file:';
    DEBUG = isLocalDev && /[?&](?:dev|debug)=1\b/.test(window.location.search);
  } catch (eDbg) {}
  if (DEBUG) window.__arcade8 = {
    snap: function () {
      if (!S) return { screen: screen };
      var L = null;
      try { if (S.task && S.task.kind === 'file') L = binLayout(); } catch (e) {}
      return {
        screen: screen, stage: S.stageIdx, round: S.roundIdx, kind: S.task ? S.task.kind : '',
        solved: S.solved, energy: S.energy, score: S.score, combo: S.combo,
        timeLeft: S.timeLeft, limitT: S.limitT || 0, maxCombo: S.maxCombo || 0,
        runMaxCombo: run ? (run.maxCombo || 0) : 0, gameMs: run ? Math.round(run.gameMs || 0) : 0,
        attempts: run ? run.attempts : 0, correct: run ? run.correct : 0,
        fileLeft: S.queue ? S.queue.length : 0,
        mode: mode, level: level,
        taskCode: (S.task && S.task.code) || '', taskType: (S.task && S.task.card && S.task.card.type) || '',
        timeLeftHud: el.hud_time ? el.hud_time.textContent : '',
        phase: S.sub ? S.sub.phase : '', guide: S.guideSpot, revealed: !!(S.sub && S.sub.revealed),
        repairs: S.repairs || 0, feverT: S.feverT || 0, feverCd: S.feverCd || 0, kbFocus: S.kbFocus,
        totalRounds: S.totalRounds, retryCount: S.retryCount || 0,
        chip: S.chip ? S.chip.v : null,
        answer: S.task ? S.task.answer : null,
        binRects: L ? L.rects : [],
        bins: (S.bins || []).map(function (b) { return { from: b.from, to: b.to }; }),
        spots: S.cardL ? S.cardL.spots.map(function (r) { return { x: r.x, y: r.y, w: r.w, h: r.h }; }) : [],
        view: { w: view.w, h: view.h },
        boss: S.boss ? { hp: S.boss.hp, max: S.boss.max, phase: bossPhase(), pattern: bossPatternLabel() } : null
      };
    },
    tap: function (x, y) { tapPoint(x, y); },
    next: function () { if (S && S.sub && S.sub.phase === 'done') nextRound(); },
    pause: function (v) { setPaused(v); },
    paused: function () { return paused; },
    level: function () { return level; },
    levelInfo: function () { return levelInfo(); },
    setLevel: setLevel,
    stages: function () { return stageList(); },
    save: function () { return JSON.parse(JSON.stringify(save)); },
    runInfo: function () { return run ? JSON.parse(JSON.stringify({ mode: run.mode, level: run.level, attempts: run.attempts, correct: run.correct, maxCombo: run.maxCombo, total: run.total, firstTry: run.firstTry, cleared: run.cleared, stages: run.stages.length, gameMs: gameElapsed(), priorMs: run.priorMs || 0, elapsedMs: runElapsedMs() })) : null; }
  };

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
