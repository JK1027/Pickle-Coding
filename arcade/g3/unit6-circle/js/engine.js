/* ==========================================================================
   arcade/g3/unit6-circle/js/engine.js — 「원의 성질 레이저 공방」 엔진
   중3 수학 Ⅵ단원 · 원의 성질
   · 수선 내리기  : 중심 O에서 현 AB에 수직인 수선을 내려 직각삼각형을 만든다
   · 수직 못      : 접점 B에 못을 박아 접선 ⊥ 반지름을 확인한다
   · 각도 리플렉터: 원 위의 점에서 광선을 돌려 원주각·접현각을 맞히고 발사한다
   · 모드: 수업(캠페인 5스테이지 13문항) · 60초 타임어택 · 무한 · 챌린지 · 기록실
   · 난이도: 타이틀에서 1단계(쉬움, 기본) / 2단계(도전, 기존) 잠금 없이 선택(.dp-chip)
   ========================================================================== */
(function () {
  'use strict';

  var D = window.CIRCLE, A = window.ArtCircle, SFX = window.SFXC;
  var KEY = D.GAME.saveKey;
  var SAVE_VERSION = 2;

  function $(id) { return document.getElementById(id); }
  var el = {};
  ['cv-title', 'btn-start', 'btn-continue', 'btn-timeattack', 'btn-endless', 'btn-challenge', 'btn-records',
    'title-best', 'btn-reset', 'btn-sound', 'btn-how', 'btn-intro-back', 'intro-step', 'intro-dots',
    'intro-badge', 'intro-name', 'intro-concept', 'intro-text', 'intro-tip', 'intro-rounds', 'btn-intro-go',
    'cv', 'wrap', 'cabinet', 'prompt', 'timerbar', 'timerfill', 'hud-badge', 'hud-name', 'hud-dots', 'hud-time',
    'res-kills', 'res-combo', 'pill-combo', 'hud-energy', 'hud-score', 'feed', 'boss-tag', 'boss-hp',
    'side-guide-stage', 'side-guide', 'side-progress', 'side-run', 'side-concept', 'side-codes',
    'clear-badge', 'clear-title', 'clear-conc', 'clear-rows', 'btn-clear-next', 'btn-clear-report',
    'btn-clear-home', 'combo-pop', 'toast', 'help', 'btn-help-close', 'btn-home', 'btn-pause',
    'confirm-bar', 'btn-confirm', 'chips', 'padhint', 'stage-banner', 'pause', 'pause-stage', 'pause-score',
    'pause-rows', 'btn-resume', 'btn-pause-restart', 'btn-pause-sound', 'btn-pause-exit',
    'report-mount', 'report-cert', 'report-best', 'record-ribbon', 'btn-report-again', 'btn-report-stage',
    'btn-report-home', 'records-mount', 'btn-records-back', 'btn-records-campaign', 'btn-records-ta',
    'btn-records-clear', 'diff-pick', 'diff-note', 'hud-lv', 'help-level', 'fact-count', 'fact-min', 'boss-name'].forEach(function (k) { el[k.replace(/-/g, '_')] = $(k); });
  el.app = document.querySelector('.app');            /* 모달 배경 잠금(inert) 대상 — 도움말이 .app 밖 */
  el.play_shell = document.querySelector('.play-shell');

  var cv = el.cv;
  var ctx = cv ? cv.getContext('2d') : null;
  var tctx = el.cv_title ? el.cv_title.getContext('2d') : null;

  var screen = 'title';
  var mode = 'campaign';
  var tier = 1;   /* 지금 고른 단계 — 1단계(쉬움, 기본) / 2단계(도전, 기존) */
  var S = null, run = null;
  var save = null;
  var view = { w: 360, h: 520, dpr: 1, tall: true };
  var lastTs = 0;
  var drag = null;

  /* ------------------------------------------------------------------ save
     v2: 1단계(쉬움)·2단계(도전)의 진행·최고 기록을 단계별로 나눠 저장한다 —
     1단계에서 깬 스테이지가 2단계 이어하기로 넘어오지 않게.
     오개념·타임어택·무한·챌린지 기록은 두 단계가 함께 쓴다.
     v1(평면 stage·cleared·best·stageBest)은 골라 둔 단계 자리로 옮겨 온다.
     허브(arcade/g3)가 읽는 평면 stage·cleared·best·timeattack는 두 단계를 합친 요약을 남긴다. */
  function defaultSave() {
    return {
      version: SAVE_VERSION, tier: 1, tierPicked: false, plays: 0,
      stage: 0, cleared: false, best: {}, timeattack: {},
      stageLv: { '1': 0, '2': 0 }, clearedLv: { '1': false, '2': false },
      bestLv: { '1': {}, '2': {} }, stageBestLv: { '1': {}, '2': {} },
      /* R8: 단계별 누적 걸린 시간(ms) — 이어하기로 돌아와도 수업 리포트의 '걸린 시간'이 이어진다 */
      elapsedLv: { '1': 0, '2': 0 },
      ta: {}, endless: {}, challenge: {}, misses: {}, updatedAt: ''
    };
  }
  /* 하위 호환 요약값 — 중3 허브(hub.js)와 옛 기록이 읽는 최상위 stage·cleared·best 를
     난이도별 값(stageLv·clearedLv·bestLv)에서 항상 다시 계산해 채운다(예전에는 loadSave 뒤
     writeSave 전까지 비어 있었고, 최상위 값이 난이도별 값과 어긋나면 그 값을 그대로 썼다).
     진행도는 두 단계 중 최대, 클리어는 둘 중 하나라도 true, best 는 score 가 더 높은 객체. */
  function syncSummary() {
    var n = D.STAGES.length;
    var s1 = Math.max(0, Math.min(n, parseInt(save.stageLv && save.stageLv['1'], 10) || 0));
    var s2 = Math.max(0, Math.min(n, parseInt(save.stageLv && save.stageLv['2'], 10) || 0));
    save.stage = Math.max(s1, s2);
    save.cleared = !!(save.clearedLv && (save.clearedLv['1'] === true || save.clearedLv['2'] === true));
    var b1 = (save.bestLv && save.bestLv['1']) || {}, b2 = (save.bestLv && save.bestLv['2']) || {};
    var top = (numOf(b2.score, SCORE_CAP) > numOf(b1.score, SCORE_CAP)) ? b2 : b1;
    var acc = (typeof top.accuracy === 'number' && isFinite(top.accuracy)) ? Math.max(0, Math.min(1, top.accuracy)) : 0;
    save.best = numOf(top.score, SCORE_CAP)
      ? { score: numOf(top.score, SCORE_CAP), grade: cleanGrade(top.grade), accuracy: acc, tier: top.tier === 2 ? 2 : 1 }
      : {};
    save.timeattack = save.ta;      /* 2.6 허브 규격(timeattack)과 게임 내부 키(ta)를 함께 유지 */
  }
  function lvKey() { return tier === 2 ? '2' : '1'; }
  function progStage() { return Math.max(0, Math.min(stageList().length, parseInt(save.stageLv[lvKey()], 10) || 0)); }
  function progCleared() { return !!save.clearedLv[lvKey()]; }
  function curBest() { return save.bestLv[lvKey()] || {}; }
  function curStageBest() { return save.stageBestLv[lvKey()] || {}; }
  /* 이어서 시작할 스테이지 — 다 돌았으면 첫 스테이지 */
  function startIdx() { var p = progStage(); return p >= stageList().length ? 0 : p; }
  /* 손상·구버전 저장값 방어 — 배열·null·문자열·숫자가 들어와도 읽는 쪽(기록실·리포트·타이틀)이
     멈추지 않게 모양을 맞춘다. 종전에는 updatedAt이 숫자면 기록실이 slice에서 멈췄고,
     배열·문자열이 섞이면 기록실에 원시 오개념 코드가 그대로 나왔다. */
  function plainObj(v) { return (v && typeof v === 'object' && !Array.isArray(v)) ? v : null; }
  /* R8: 저장값은 자기 키(hasOwnProperty)만 읽는다 — '__proto__'·'constructor'·'hasOwnProperty'
     같은 열쇠가 섞여도 진행·기록으로 새지 않게 */
  function own(o, k) { return !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k); }
  /* 키 순서와 무관하게 비교용 문자열 — 정제 결과가 저장된 원본과 같은지(즉시 재저장 필요 여부) 판단 */
  function stableStr(v) {
    if (v === undefined) return 'null';
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(stableStr).join(',') + ']';
    return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + stableStr(v[k]); }).join(',') + '}';
  }
  /* R8: 손상 저장값 상한 — 1e15·'9e99'·'99999999999' 같은 점수·문항 수·판 수·시간이 그대로 화면에
     찍히던 것. 정상 플레이(최고 ~수천 점·타임어택 ~20문항)는 닿지 않는 선에서 자른다 */
  var SCORE_CAP = 9999999, SOLVED_CAP = 9999, PLAYS_CAP = 99999, MISS_CAP = 9999, ELAPSED_CAP = 21600000;
  function clampInt(v, cap) { return Math.floor(numOf(v, cap)); }
  /* 숫자로 읽히는 값(숫자·숫자 문자열)만 남긴다 — true·배열·객체가 숫자로 둔갑하지 않게.
     '12abc' 같은 잡문자열·거대 수(1e15)·소수·음수는 버리거나 상한 안으로 다진다(자정 R5). */
  function numOf(v, cap) {
    var max = cap === undefined ? SOLVED_CAP : cap;
    if (typeof v === 'number') return (isFinite(v) && v > 0) ? Math.min(max, Math.floor(v)) : 0;
    if (typeof v === 'string') {
      var s = v.trim();
      if (!/^\d+$/.test(s)) return 0;
      var n = parseInt(s, 10);
      return (isFinite(n) && n > 0) ? Math.min(max, n) : 0;
    }
    return 0;
  }
  /* 스테이지 진행도 0~5 — 배열 [3]·true 같은 값이 parseInt로 3이 되지 않게 숫자·숫자 문자열만 */
  function lvlOf(v) {
    var n = (typeof v === 'number') ? v : (typeof v === 'string' && /^\d+$/.test(v.trim()) ? parseInt(v.trim(), 10) : NaN);
    if (!isFinite(n)) return 0;
    return Math.max(0, Math.min(D.STAGES.length, Math.floor(n)));
  }
  function strOf(v) { return typeof v === 'string' ? v : ''; }
  /* 등급은 실제로 나오는 S/A/B/C 한 글자만 — 손상 저장값의 'S+'·'SSS'·HTML·문자가
     등급 자리에 찍히지 않게 */
  function cleanGrade(g) { return (g === 'S' || g === 'A' || g === 'B' || g === 'C') ? g : ''; }
  function missMap(v) {
    var out = {}, o = plainObj(v);
    if (!o) return out;
    Object.keys(o).forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(D.CODES, k) || !own(o, k)) return;
      var n = numOf(o[k], MISS_CAP);
      if (n > 0) out[k] = n;
    });
    return out;
  }
  function bestOfRaw(v) {
    var o = plainObj(v);
    if (!o) return {};
    var sc = numOf(own(o, 'score') ? o.score : 0, SCORE_CAP);
    if (!sc) return {};   /* 점수 없는 등급만 든 항목은 버린다 — 0점인데 등급만 붙어 보이지 않게 */
    var acc = (own(o, 'accuracy') && typeof o.accuracy === 'number' && isFinite(o.accuracy)) ? Math.max(0, Math.min(1, o.accuracy)) : 0;
    return { score: sc, grade: cleanGrade(own(o, 'grade') ? o.grade : ''), accuracy: acc, tier: (own(o, 'tier') && o.tier === 2) ? 2 : 1 };
  }
  function stageBestMap(v) {
    var out = {}, o = plainObj(v);
    if (!o) return out;
    Object.keys(o).forEach(function (k) {
      if (!/^\d{1,2}$/.test(k) || !own(o, k)) return;
      var idx = parseInt(k, 10);
      if (idx >= D.STAGES.length) return;   /* 스테이지 수 밖의 열쇠('9')·프로토타입 열쇠는 버린다 */
      var e = plainObj(o[k]);
      if (!e) return;
      var sc = numOf(own(e, 'score') ? e.score : 0, SCORE_CAP);
      if (sc <= 0) return;
      out[String(idx)] = { score: sc, grade: cleanGrade(own(e, 'grade') ? e.grade : '') };
    });
    return out;
  }
  function loadSave() {
    var rawStr = null;
    try { rawStr = window.localStorage.getItem(KEY); } catch (e0) { rawStr = null; }
    var rawOrig = null;
    if (rawStr) { try { rawOrig = JSON.parse(rawStr); } catch (e1) { rawOrig = null; } }
    var raw = plainObj(window.ArcadeSave.clone(rawOrig));
    save = defaultSave();
    if (raw) {
      save.version = SAVE_VERSION;
      /* R8: 직접 고른 기록(tierPicked===true)일 때만 2단계를 기억한다 */
      save.tierPicked = own(raw, 'tierPicked') && raw.tierPicked === true;
      save.tier = (save.tierPicked && own(raw, 'tier') && raw.tier === 2) ? 2 : 1;
      save.plays = clampInt(own(raw, 'plays') ? raw.plays : 0, PLAYS_CAP);
      var taO = plainObj(own(raw, 'ta') ? raw.ta : (own(raw, 'timeattack') ? raw.timeattack : null));
      var taScRaw = (taO && own(taO, 'score') && (typeof taO.score === 'number' || (typeof taO.score === 'string' && taO.score.trim() !== ''))) ? Number(taO.score) : NaN;
      var taScOk = isFinite(taScRaw) && taScRaw >= 0;
      var taScore = taScOk ? numOf(taO.score, SCORE_CAP) : 0;
      var taSolved = taO ? numOf(own(taO, 'solved') ? taO.solved : 0, SOLVED_CAP) : 0;
      /* R9: 유효한 0 이상 숫자 score 열쇠 또는 solved > 0 이 있으면 0점 첫 판도 기록으로 남긴다 */
      var taRec = !!(taO && (taScOk || taSolved > 0));
      save.ta = taRec ? {
        score: taScore, grade: taScore ? cleanGrade(own(taO, 'grade') ? taO.grade : '') : '',
        accuracy: (own(taO, 'accuracy') && typeof taO.accuracy === 'number' && isFinite(taO.accuracy)) ? Math.max(0, Math.min(1, taO.accuracy)) : 0,
        solved: taSolved
      } : {};
      var enO = plainObj(own(raw, 'endless') ? raw.endless : null);
      var enScRaw = (enO && own(enO, 'score') && (typeof enO.score === 'number' || (typeof enO.score === 'string' && enO.score.trim() !== ''))) ? Number(enO.score) : NaN;
      var enScOk = isFinite(enScRaw) && enScRaw >= 0;
      var enScore = enScOk ? numOf(enO.score, SCORE_CAP) : 0;
      var enSolved = enO ? numOf(own(enO, 'solved') ? enO.solved : 0, SOLVED_CAP) : 0;
      var enRec = !!(enO && (enScOk || enSolved > 0));
      save.endless = enRec ? { score: enScore, solved: enSolved } : {};
      var chO = plainObj(own(raw, 'challenge') ? raw.challenge : null);
      var chScore = chO ? numOf(own(chO, 'score') ? chO.score : 0, SCORE_CAP) : 0;
      var chSolved = chO ? numOf(own(chO, 'solved') ? chO.solved : 0, SOLVED_CAP) : 0;
      save.challenge = (chO && (chScore > 0 || chSolved > 0)) ? { score: chScore, solved: Math.min(5, chSolved) } : {};
      save.misses = missMap(own(raw, 'misses') ? raw.misses : null);
      /* R8: 단계별 누적 걸린 시간 — 0..6시간 정수만 */
      var elRaw = own(raw, 'elapsedLv') ? plainObj(raw.elapsedLv) : null;
      ['1', '2'].forEach(function (k) {
        save.elapsedLv[k] = elRaw ? clampInt(own(elRaw, k) ? elRaw[k] : 0, ELAPSED_CAP) : 0;
      });
      /* updatedAt은 기록실에서 날짜만 잘라 쓴다 — ISO 날짜·시각 모양이고 실제로 읽히는 값만 남긴다 */
      var ua = own(raw, 'updatedAt') ? strOf(raw.updatedAt) : '';
      save.updatedAt = (ua.length <= 40 && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?([+-]\d{2}:\d{2}|Z)?$/.test(ua) && isFinite(Date.parse(ua))) ? ua : '';
      var sl = own(raw, 'stageLv') ? plainObj(raw.stageLv) : null;
      var cl = own(raw, 'clearedLv') ? plainObj(raw.clearedLv) : null;
      var bl = own(raw, 'bestLv') ? plainObj(raw.bestLv) : null;
      var sbl = own(raw, 'stageBestLv') ? plainObj(raw.stageBestLv) : null;
      if (sl) {
        ['1', '2'].forEach(function (k) {
          save.stageLv[k] = lvlOf(own(sl, k) ? sl[k] : 0);
          /* 클리어 여부는 진짜 true일 때만 — 'yes'·1 같은 값이 '진행 2/5 (완주)'로 어긋나지 않게 */
          save.clearedLv[k] = !!(cl && own(cl, k) && cl[k] === true);
          save.bestLv[k] = bestOfRaw(bl && own(bl, k) ? bl[k] : null);
          save.stageBestLv[k] = stageBestMap(sbl && own(sbl, k) ? sbl[k] : null);
        });
        /* 난이도별 값과 어긋난 옛 최상위 요약값(stage·cleared·best)이 더 크면 그때 고른 단계에 합친다 */
        var kLeg = save.tier === 2 ? '2' : '1';
        var legStage = lvlOf(own(raw, 'stage') ? raw.stage : 0);
        if (legStage > Math.max(save.stageLv['1'], save.stageLv['2'])) save.stageLv[kLeg] = legStage;
        if (own(raw, 'cleared') && raw.cleared === true && !save.clearedLv['1'] && !save.clearedLv['2']) save.clearedLv[kLeg] = true;
        var legBest = bestOfRaw(own(raw, 'best') ? raw.best : null);
        if (legBest.score && !save.bestLv['1'].score && !save.bestLv['2'].score) save.bestLv[kLeg] = legBest;
      } else {
        var k0 = save.tier === 2 ? '2' : '1';
        save.stageLv[k0] = lvlOf(own(raw, 'stage') ? raw.stage : 0);
        save.clearedLv[k0] = own(raw, 'cleared') && raw.cleared === true;
        save.bestLv[k0] = bestOfRaw(own(raw, 'best') ? raw.best : null);
        save.stageBestLv[k0] = stageBestMap(own(raw, 'stageBest') ? raw.stageBest : null);
      }
      /* 클리어했는데 진행도가 덜 찬 저장은 '진행 2/5 (완주)'처럼 어긋나 보이지 않게 끝까지 맞춘다 */
      ['1', '2'].forEach(function (k) {
        if (save.clearedLv[k] && save.stageLv[k] < D.STAGES.length) save.stageLv[k] = D.STAGES.length;
      });
    }
    syncSummary();
    /* 기본은 1단계(쉬움) — 타이틀에서 2단계를 직접 고른 기록(tierPicked)이 있을 때만 2단계로 기억한다. */
    tier = (save.tierPicked === true && save.tier === 2) ? 2 : 1;
    /* R8: 정제한 결과가 저장된 원본과 다르면(상한 넘은 점수·거대 수·문자열·프로토타입 열쇠·범위 밖 진행도·낡은 형식)
       바로 다시 써 둔다 — 화면만 정리되고 저장·허브 요약에는 손상값이 남던 것.
       정상 저장은 키 순서와 무관하게 같으므로 다시 쓰지 않는다(updatedAt 유지) */
    if (rawStr !== null && (!rawStr || rawOrig === null || typeof rawOrig !== 'object' || Array.isArray(rawOrig) || stableStr(rawOrig) !== stableStr(save))) writeSave();
  }

  function writeSave() {
    save.version = SAVE_VERSION;
    save.tier = tier;
    syncSummary();                  /* 최상위 stage·cleared·best·timeattack은 항상 두 단계 통합 요약값으로 */
    save.updatedAt = window.ArcadeSave.nowIso();
    window.ArcadeSave.write(KEY, save);
  }

  /* ----------------------------------------------- 난이도 1단계 / 2단계
     1단계(쉬움)는 data.js의 사본(STAGES_EASY, 11문항)과 개념 확인 생성 풀을 쓰고,
     제한 시간 1.5배, 리플렉터 회전 관용 ±6°·시작각 근접(15~20°), 접기·마감 연출 1.3배 천천히,
     원 5개(무한 4개)·실수 3번까지, 보스 1문항(HP 1)이다.
     2단계(도전)는 원본 STAGES(13문항)·생성 풀·제한 시간·보스 2문항 그대로(기존 난이도). */
  function tierInfo() { return D.tierInfo(tier); }
  function stageList() { return D.stagesFor ? D.stagesFor(tier) : D.STAGES; }
  function tierTotal() {
    var list = stageList(), n = 0;
    for (var i = 0; i < list.length; i++) n += list[i].rounds.length;
    return n;
  }
  function maxWrongs() { return tier === 1 ? 3 : 2; }
  function pace(k) { return tier === 1 ? k * 1.3 : k; }   /* 1단계는 연출·마감 템포 1.3배 천천히 */
  var PADHINT = {
    reflect: '<b>광선을 끌어 돌리기</b><i>·</i><kbd>←</kbd><kbd>→</kbd> 각도 <i>·</i><kbd>Enter</kbd> 발사 <i>·</i><kbd>Esc</kbd> 일시정지',
    perp: '<b>O에서 수선 끌기</b><i>·</i><kbd>←</kbd><kbd>→</kbd> 조준 <i>·</i><kbd>Enter</kbd> 내리기 <i>·</i><kbd>Esc</kbd> 일시정지',
    nail: '<b>못을 접점 B로 끌기</b><i>·</i><kbd>Enter</kbd> 못 박기 <i>·</i><kbd>Esc</kbd> 일시정지',
    pick: '<b>보기 탭</b><i>·</i><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd> 고르기 <i>·</i><kbd>Esc</kbd> 일시정지'
  };

  /* ------------------------------------------------------------------ util */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function stripTags(s) { return String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); }
  /* 피드백 문구용 — 전부 글자로 이스케이프하고 강조 <b></b>만 되살린다 */
  function escKeepB(s) { return esc(s).replace(/&lt;b&gt;/g, '<b>').replace(/&lt;\/b&gt;/g, '</b>'); }
  function now() { return Date.now(); }
  /* 지금은 입력을 받을 수 없는 순간인가 — 일시정지·화면 전환, 스테이지 배너·준비 시간
     (제한 시간이 흐르기 전), 정답 공개 대기, 판 종료 연출 중에는 발사·선택·끌기를 받지 않는다 */
  function inputBusy() {
    return !S || S.paused || S.phase !== 'run' || S.sub.phase !== 'run' || S.readyT > 0 || S.bannerT > 0 || S.endT > 0 || !!S.sub.lock;
  }
  function elapsed() {
    if (!run) return 0;
    var p = run.pauseStart ? now() - run.pauseStart : 0;
    /* R8: 이어하기로 돌아온 판·다음 스테이지는 앞서 깬 스테이지들의 누적 시간(priorMs)을 더한다 */
    return Math.max(0, now() - run.startAt - run.pauseMs - p + (run.priorMs || 0));
  }
  function shuffle(a) {
    var b = a.slice();
    for (var i = b.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = b[i]; b[i] = b[j]; b[j] = t;
    }
    return b;
  }
  function fmtAng(v) {
    v = Math.round(v * 2) / 2;
    return (v % 1 === 0 ? String(v) : v.toFixed(1)) + '°';
  }

  /* 보기 순서 섞기 — 고정 문항의 정답이 늘 1번 자리에 오지 않도록 문항 사본을 만들어 섞는다 */
  function prepRound(r) {
    if (!r || !r.choices || r.choices.length < 2) return r;
    var order = shuffle(r.choices.map(function (_, i) { return i; }));
    var o = {};
    Object.keys(r).forEach(function (k) { o[k] = r[k]; });
    o.choices = order.map(function (i) { return r.choices[i]; });
    o.answer = order.indexOf(r.answer);
    return o;
  }
  var navAt = 0, stepAt = 0;   /* 화면 전환·새 문항 시각 — Enter·Space 연타 가드 */

  /* --------------------------------------------------------------- 화면 전환 */
  function show(name) {
    screen = name;
    navAt = now();
    var list = document.querySelectorAll('.screen');
    for (var i = 0; i < list.length; i++) {
      list[i].classList.toggle('on', list[i].getAttribute('data-screen') === name);
    }
    document.body.classList.toggle('playing', name === 'play');
    if (name === 'play') { layout(); SFX.startBgm(); }
    else {
      document.body.classList.remove('fever');
      if (el.combo_pop) el.combo_pop.classList.remove('show');
      SFX.stopBgm();
      if (name === 'title') {
        /* 타이틀로 돌아오면 숨은 사이 바뀐 상자 크기에 미리보기 캔버스를 다시 맞춘다 */
        sizeTitle();
        requestAnimationFrame(function () { if (screen === 'title') sizeTitle(); });
      }
    }
    syncModalLock();   /* 화면을 옮기면 모달 배경 잠금도 다시 맞춘다 */
    if (el.toast) { clearTimeout(toast._t); el.toast.classList.remove('show'); }
    window.scrollTo(0, 0);
  }
  function toast(msg) {
    if (!el.toast) return;
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.toast.classList.remove('show'); }, 2200);
  }
  function comboPop(txt) {
    if (!el.combo_pop) return;
    el.combo_pop.textContent = txt;
    el.combo_pop.classList.remove('show');
    void el.combo_pop.offsetWidth;
    el.combo_pop.classList.add('show');
  }

  /* ---------------------------------------------------------------- 레이아웃 */
  function sizeTitle() {
    if (!el.cv_title) return;
    var box = el.cv_title.parentNode.getBoundingClientRect();
    var w = Math.round(box.width), h = Math.round(box.height);
    /* 숨은 화면(다른 탭이 켜져 타이틀 상자가 0)에서는 크기를 바꾸지 않는다 —
       종전에는 0을 320 기본값으로 굳혀 플레이 중 layout()이 미리보기 캔버스를 320×320으로 덮었다 */
    if (!w || !h) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    el.cv_title.width = Math.round(w * dpr);
    el.cv_title.height = Math.round(h * dpr);
    tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    el.cv_title._w = w; el.cv_title._h = h;
  }

  function layout() {
    if (!cv) return;
    var shell = document.querySelector('.play-shell');
    var hudEl = document.querySelector('.hud');
    var headEl = document.querySelector('.play-head');
    var ctlEl = document.querySelector('.controls');
    var cw = Math.max(280, el.cabinet.clientWidth || 360);
    var shellH = shell ? shell.clientHeight : 0;
    if (shellH < 200) shellH = window.innerHeight - 20;
    var used = (hudEl ? hudEl.offsetHeight : 44) + (headEl ? headEl.offsetHeight : 46) +
      (ctlEl ? ctlEl.offsetHeight : 18) + 22 + 44;
    var vw = window.innerWidth, vh = window.innerHeight;
    /* 모바일 풀블리드: 600px 이하 세로 화면에서는 캔버스가 좌우 여백·흰 액자 없이
       화면 폭을 그대로 꽉 채우고, 높이는 cabinet의 남은 세로 공간을 모두 쓴다.
       종전 0.66 고정 비율은 360×640에서 폭 287px(79.7%), 390×844에서 좌우 4px+
       흰 테두리가 남았다. park.css 풀블리드 규칙과 같은 기준. 768 태블릿·PC
       와이드(1280×720·1920×945)와 가로로 눕힌 휴대폰 레이아웃은 기존 그대로 둔다. */
    var fullBleed = vw <= 600 && vh >= vw;
    var asp, w, h;
    if (fullBleed) {
      /* CSS(@media ≤600px 세로)에서 screen 좌우 패딩·cabinet 패딩이 0이고
         cabinet이 flex:1 1 0이므로, cabinet의 client 크기가 곧 화면에 꽉 찬
         캔버스 크기다 */
      w = Math.floor(el.cabinet.clientWidth || vw);
      h = Math.floor(el.cabinet.clientHeight || 400);
      asp = w / Math.max(1, h);
    } else {
      var ch = Math.max(180, shellH - used);
      /* 짧은 가로 화면(740×420·844×390 등)은 남은 높이가 200~300px뿐이다 — 세로 비율(0.66)을
         그대로 쓰면 캔버스가 150px 폭으로 좁아지거나 최소 높이 300px에 걸려 확정 바를 덮었다.
         가로 폭을 살린 와이드 비율(최대 2.6)로 잡고, 최소 크기도 남은 높이 안으로 맞춘다. */
      var shortWide = (vw > vh * 1.25 && ch < 460);
      if (vw >= 1024) asp = clamp(cw / ch, 1.26, 1.72);
      else if (shortWide) asp = clamp(cw / Math.max(120, ch), 1.26, 2.6);
      else if (vw >= 768) asp = (cw / ch > 1.15) ? 1.40 : 0.86;
      else asp = 0.66;
      w = Math.min(cw, vw - 8), h = w / asp;
      if (h > ch) { h = ch; w = h * asp; }
      w = Math.max(shortWide ? 220 : 240, Math.round(w));
      h = Math.max(shortWide ? Math.min(ch, 240) : 300, Math.round(h));
      if (h > ch) h = Math.floor(ch);
      if (w > Math.round(h * asp)) w = Math.round(h * asp);
      if (w > vw - 8) w = vw - 8;
    }
    el.wrap.style.width = w + 'px';
    el.wrap.style.height = h + 'px';
    el.wrap.style.maxWidth = '100%';

    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var bw = Math.round(w * dpr), bh = Math.round(h * dpr);
    /* 같은 크기로 다시 부를 때(relayoutSoon·매 문항 layout) bitmap을 새로 잡지 않는다 */
    if (cv.width !== bw || cv.height !== bh) { cv.width = bw; cv.height = bh; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view.w = w; view.h = h; view.dpr = dpr; view.tall = h > w * 1.08;
    view.full = fullBleed;
    if (tctx) sizeTitle();
    if (S && S.round) {
      S.geom = A.geomOf(view, S.round.scene);
      if (S.round.type === 'reflect') S.hinge = A.hingeAt(S.round.scene, view);
      if (S.round.type === 'nail') S.nailHome = { x: S.geom.area.x + 29, y: S.geom.area.y + S.geom.area.h - 25 };
    }
  }

  /* 화면 회전·창 크기 변경 직후에는 미디어쿼리·flex 높이가 몇 프레임에 걸쳐
     정해져 캔버스가 몇 px 작게 잡힐 수 있다 — 다음 프레임과 잠시 뒤에 한 번 더
     맞춰 캔버스가 남은 공간을 정확히 채우게 한다. */
  function relayoutSoon() {
    if (screen !== 'play') return;
    layout();
    requestAnimationFrame(function () { if (screen === 'play') layout(); });
    [120, 360].forEach(function (ms) {
      setTimeout(function () { if (screen === 'play') layout(); }, ms);
    });
  }

  /* ------------------------------------------------------------------ 시작 */
  function newRun(m, stageIdx) {
    mode = m;
    /* R8: 이어하기(진행 중인 다음 스테이지부터)는 앞서 깬 스테이지들의 누적 시간을 물려받는다.
       1스테이지부터 새로 시작하는 판('출발'·'다시 플레이')은 누적을 0에서 새로 센다. */
    var prior = 0, si = stageIdx || 0;
    if (m === 'campaign') {
      if (si > 0) prior = clampInt(save.elapsedLv[lvKey()], ELAPSED_CAP);
      else save.elapsedLv[lvKey()] = 0;
    }
    run = {
      mode: m, startAt: now(), pauseMs: 0, pauseStart: 0, priorMs: prior, stages: [], misses: {}, drawn: [],
      attempts: 0, correct: 0, firstTry: 0, total: 0, timeouts: 0, maxCombo: 0, cleared: false, win: false,
      carry: 0, elapsedMs: 0, newBest: false, bestSaved: false, missMark: {}
    };
    /* 타임어택은 시작 배너가 걷힐 때까지가 유예 — 60초 벽시계를 그 뒤에 시작한다 */
    if (m === 'timeattack') run.startAt += 1900;
    save.plays = Math.min(PLAYS_CAP, (save.plays || 0) + 1);
    writeSave();
    startStage(si);
  }

  function startStage(idx) {
    var list = stageList();
    idx = clamp(idx, 0, list.length - 1);
    var st = list[idx];
    var energy = tier === 1 ? 5 : 4;
    if (mode === 'endless') energy = tier === 1 ? 4 : 3;
    else if (mode === 'challenge') energy = 1;
    else if (mode === 'timeattack') energy = 0;

    var rounds = [];
    if (mode === 'campaign') rounds = st.rounds.map(prepRound);
    else if (mode === 'challenge') rounds = shuffle(D.challengePool(tier === 1)).map(prepRound);

    S = {
      mode: mode,
      stageIdx: mode === 'campaign' ? idx : 0,
      phase: 'run', paused: false, t: 0, token: 0,
      roundIdx: 0, rounds: rounds, round: null,
      queue: null,
      energy: energy, maxEnergy: Math.max(energy, 1),
      score: (mode === 'campaign' && run && run.carry) ? run.carry : 0,
      scoreBase: (mode === 'campaign' && run && run.carry) ? run.carry : 0,
      combo: 0, maxCombo: 0, feverT: 0,
      /* 이 스테이지에 들어올 때의 판 전체 최고 콤보 — '이 스테이지 다시'로 버린 시도의
         콤보가 판 최고 콤보(run.maxCombo)로 남지 않게 되돌릴 기준값 */
      runMaxBase: (mode === 'campaign' && run) ? (run.maxCombo || 0) : 0,
      solved: 0, totalRounds: mode === 'campaign' ? st.rounds.length : (mode === 'challenge' ? 5 : 0),
      shake: 0, flash: 0, flashColor: '#ffd166',
      sub: { phase: 'run', locked: false, wrongs: 0, solved: false, reveal: false, doneT: 0, closed: false, lock: false, revealT: 0, timedOut: false, badChips: {} },
      stageStats: { attempts: 0, correct: 0, firstTry: 0, total: 0, timeouts: 0, misses: {} },
      timeLeft: 0, clock: 0, limitT: 0, readyT: 0,
      /* 시작 배너가 걷힐 때까지는 모든 모드에서 입력·제한 시간을 멈춘다 — 종전에는 무한·챌린지에
         유예가 없어 배너가 덮인 채 첫 문항 제한 시간이 흐르고 탭이 먹혔다. 타임어택은 60초
         벽시계와 같은 유예를 써서 배너가 걷히는 1.9초에 맞춘다 */
      bannerT: mode === 'timeattack' ? Math.max(0, 1.9 - pace(0.35)) : 1.6,
      pendingAdvance: 0, endT: 0,
      drawnStart: (run && run.drawn) ? run.drawn.length : 0,
      texts: [], sparks: [], fold: null,
      ang: 0, target: 0, tol: 4, plumb: -38, nail: { x: 0, y: 0, drag: false }, geom: null, hinge: null,
      boss: (mode === 'campaign' && st.boss) ? { hp: st.rounds.length, max: st.rounds.length, hit: 0 } : null,
      chipsSig: '', stageBadge: '', stageLabel: ''
    };
    if (mode === 'timeattack') { S.queue = shuffle(D.taPool(tier === 1)).map(prepRound); }
    /* 새 스테이지·새 판은 피버 0부터 — 피버 중에 '이 스테이지 다시'·'처음부터 다시'를 누르면
       새 S의 feverT는 0인데 body.fever 금빛 테두리가 지워지지 않고 판 내내 남았다 */
    document.body.classList.remove('fever');
    syncHud(); syncSide(); syncChips(); syncConfirm();
    layout();
    show('play');
    if (S.rounds.length) startRound(0);
    else nextGenerated();
    showBanner();
    SFX.play(S.boss ? 'bossSpawn' : 'start');
  }

  function curStage() { var list = stageList(); return list[S ? S.stageIdx : 0] || list[0]; }
  function stageName() {
    if (mode === 'campaign') return curStage().name;
    if (mode === 'timeattack') return '60초 타임어택';
    if (mode === 'endless') return '무한 공방';
    return '챌린지';
  }
  function stageBadge() {
    if (mode === 'campaign') return curStage().badge;
    if (mode === 'timeattack') return '⏱';
    if (mode === 'endless') return '∞';
    return '★';
  }
  function showBanner() {
    if (!el.stage_banner) return;
    el.stage_banner.innerHTML = '<b>' + esc(stageBadge()) + '</b><span>' + esc(stageName()) + '</span>';
    el.stage_banner.classList.remove('on');
    void el.stage_banner.offsetWidth;
    el.stage_banner.classList.add('on');
    clearTimeout(showBanner._t);
    showBanner._t = setTimeout(function () { el.stage_banner.classList.remove('on'); }, 2000);
  }

  /* -------------------------------------------------------------- 라운드 시작 */
  function setPrompt(html) { if (el.prompt) el.prompt.innerHTML = html || ''; }

  function clockFor(r) {
    var c;
    if (mode === 'timeattack') c = r.type === 'reflect' ? 9.5 : (r.type === 'pick' ? 7.0 : 9.0);
    else if (mode === 'challenge') c = r.type === 'reflect' ? 13.0 : (r.type === 'pick' ? 9.0 : 12.0);
    else if (mode === 'endless') {
      var d = Math.floor(S.solved / 4) * 0.8 + Math.floor(S.t / 30) * 0.7;
      c = Math.max(5.4, (r.type === 'reflect' ? 12.5 : 11.0) - d);
    } else if (r.type === 'reflect') c = S.stageIdx >= 4 ? 24 : 22;
    else if (r.type === 'pick') c = 16;
    else c = S.stageIdx >= 4 ? 24 : 21;
    if (tier === 1) c = Math.round(c * 1.5 * 10) / 10;   /* 1단계(쉬움)는 제한 시간 1.5배 — 2단계는 기존 그대로 */
    return c;
  }

  function defaultStartAngle(r, h) {
    var t = h.target;
    var s;
    if (tier === 1) {
      /* 1단계(쉬움)는 정답 각도 가까이(15~20°)에서 시작해 돌리는 거리를 줄인다 */
      s = Math.round((t > 60 ? t - 20 : t + 15) / 5) * 5;
      if (s < 5) s = 5; if (s > 175) s = 175;
      return s;
    }
    s = Math.round(t * 0.45 / 5) * 5;
    if (Math.abs(s - t) < 12) s = t > 60 ? t - 30 : t + 25;
    if (s < 5) s = 5; if (s > 175) s = 175;
    return s;
  }

  function startRound(i) {
    S.roundIdx = i;
    S.round = S.rounds[i];
    if (!S.round) return;
    initRound();
  }

  function initRound() {
    var r = S.round;
    if (!r) return;
    S.token = (S.token || 0) + 1;
    stepAt = now();
    S.sub = {
      phase: 'run', locked: false, wrongs: 0, solved: false, reveal: false,
      doneT: 0, closed: false, picked: -1, chipDone: false, badChips: {}, ok: false,
      lock: false, revealT: 0, timedOut: false
    };
    S.texts = []; S.sparks = []; S.fold = null;
    clearTimeout(S._revealTimer);
    S.clock = clockFor(r);
    S.timeLeft = S.clock;
    S.readyT = pace(0.35);
    S.pendingAdvance = 0;
    S.geom = A.geomOf(view, r.scene);
    S.chipsSig = '';
    if (el.toast) el.toast.classList.remove('show');
    if (el.feed) { el.feed.className = 'feed'; el.feed._sig = ''; }
    if (r.type === 'reflect') {
      var h = A.hingeAt(r.scene, view);
      S.hinge = h;
      S.target = r.target;
      S.tol = (r.tol || 4) + (tier === 1 ? 2 : 0);   /* 1단계(쉬움)는 회전 관용 ±6° — 2단계는 ±4° 그대로 */
      S.ang = defaultStartAngle(r, h);
    } else if (r.type === 'perp') {
      S.plumb = -38;
      S.sub.locked = false;
    } else if (r.type === 'nail') {
      S.nail = { x: 0, y: 0, drag: false };
      S.nailHome = { x: S.geom.area.x + 29, y: S.geom.area.y + S.geom.area.h - 25 };
    }
    setPrompt(r.prompt);
    if (el.padhint) el.padhint.innerHTML = PADHINT[r.type] || PADHINT.reflect;
    syncAll();
    /* 안내 문장 줄 수가 바뀌면 cabinet 높이도 같이 바뀐다 — 풀블리드에서는 캔버스가
       cabinet 높이를 그대로 쓰므로 문항 시작 시점에 한 번 맞춰 둔다(다음 프레임에
       ResizeObserver/rAF로 늦게 맞춰지면 그사이 좌표가 어긋난다). */
    if (screen === 'play') layout();
  }

  function nextGenerated() {
    var r;
    if (mode === 'timeattack') {
      if (!S.queue || !S.queue.length) S.queue = shuffle(D.taPool(tier === 1)).map(prepRound);
      r = S.queue.pop();
    } else {
      var lv = Math.min(2, Math.floor(S.solved / 4));
      r = D.genRound(lv, tier === 1);
    }
    S.rounds.push(r);
    S.roundIdx = S.rounds.length - 1;
    S.round = r;
    initRound();
  }

  /* ------------------------------------------------------------------ 판정 */
  function addMiss(code, title, note) {
    if (!S) return;
    if (code && !Object.prototype.hasOwnProperty.call(D.CODES, code)) code = null;   /* 모르는 코드는 기록실에 원시 코드로 새지 않게 */
    S.sub.wrongs++;
    S.sub.reveal = true;
    S.stageStats.attempts++;
    if (run) {
      run.attempts++;
      if (code) run.misses[code] = (run.misses[code] || 0) + 1;
    }
    if (code) S.stageStats.misses[code] = (S.stageStats.misses[code] || 0) + 1;
    loseEnergy();
    S.combo = 0;
    S.shake = 0.42;
    S.flash = 0.5; S.flashColor = '#ff8fa3';
    renderFeed('bad', title, note || '', '');
    SFX.play('wrong');
    syncHud(); syncSide(); syncChips();
  }
  function addScore(base) {
    var mult = S.feverT > 0 ? 2 : 1;
    S.score += Math.round(base * mult);
  }
  function comboBonus(per) { return Math.min(S.combo, 12) * per; }
  function triggerFever() {
    S.feverT = 6.0;
    document.body.classList.add('fever');
    comboPop('FEVER ×2');
    SFX.play('fever');
  }
  function bumpPill() {
    var p = el.pill_combo;
    if (!p) return;
    p.classList.remove('bump');
    void p.offsetWidth;
    p.classList.add('bump');
  }
  function loseEnergy() {
    if (!S) return;
    if (mode === 'timeattack') { S.score = Math.max(0, S.score - 60); return; }
    S.energy = Math.max(0, S.energy - 1);
    renderHearts(true);
    if (S.energy <= 0) {
      if (mode === 'campaign') {
        S.energy = tier === 1 ? 3 : 2;
        S.score = Math.max(S.scoreBase, S.score - 60);
        toast('긴급 수리 — 원 ' + S.energy + '개로 계속');
        renderHearts();
      } else if (mode === 'endless' || mode === 'challenge') {
        /* 원이 다 떨어지면 0.75초 뒤 판 종료 — setTimeout은 일시정지 중에도 흩러 일시정지
           화면이 남은 채 결과로 넘어갔고, 그 사이 다시 맞히면 판정이 겹쳤다.
           상태 타이머(S.endT)는 update에서만 흘러 일시정지 중 멈추고 종료 중 판정을 막는다. */
        if (!S.endT) S.endT = 0.75;
      }
    }
  }
  function renderFeed(kind, title, note, code) {
    var f = el.feed;
    if (!f) return;
    /* 피드백이 뜨면 같은 자리(캔버스 위)의 스테이지 배너는 걷어 겹치지 않게 */
    if (el.stage_banner) el.stage_banner.classList.remove('on');
    f.className = 'feed on' + (kind === 'good' ? ' good' : '');
    f._sig = '';
    f.innerHTML = '<span class="ft">' + esc(title) + '</span><span class="fb">' + escKeepB(note) + '</span>';
    clearTimeout(renderFeed._t);
    renderFeed._t = setTimeout(function () { f.className = 'feed'; }, 3600);
  }
  function popText(s, color) {
    if (!S) return;
    var g = S.geom || A.geomOf(view, S.round.scene);
    S.texts.push({ s: s, x: g.cx + (Math.random() * 30 - 15), y: g.cy - g.R * 0.35, t: 0, color: color || '#12836c', size: 18 });
  }
  function sparksAt(p, color, n) {
    if (!S || !p) return;
    n = n || 10;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 110;
      S.sparks.push({
        x: p.x, y: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        t: 0, r: 1.6 + Math.random() * 2.2, color: color || '#ffc53d'
      });
    }
  }

  /* ------------------------------------------------------- 리플렉터 (각도) */
  function updateReflectFromPoint(p) {
    if (!S || !S.hinge) return;
    var h = S.hinge;
    var dir = Math.atan2(-(p.y - h.y), p.x - h.x) * 180 / Math.PI;
    var d = dir - h.baseDir;
    while (d <= -180) d += 360; while (d > 180) d -= 360;
    var ang = h.sweep * d;
    ang = clamp(ang, 0, 180);
    ang = Math.round(ang * 2) / 2;
    if (Math.abs(ang - S.ang) > 0.9) {
      var tnow = now();
      if (!S._lastMoveSfx || tnow - S._lastMoveSfx > 90) { S._lastMoveSfx = tnow; SFX.play('move'); }
    }
    S.ang = ang;
  }
  function nudgeAngle(delta) {
    if (!S || S.round.type !== 'reflect' || inputBusy()) return;
    S.ang = clamp(Math.round((S.ang + delta) * 2) / 2, 0, 180);
    SFX.play('move');
  }

  function commitAngle() {
    if (!S || screen !== 'play' || inputBusy() || S.sub.phase !== 'run') return;
    var r = S.round;
    if (!r || r.type !== 'reflect' || S.sub.solved) return;
    SFX.unlock();
    var diff = Math.abs(S.ang - S.target);
    if (diff <= S.tol) {
      S.sub.solved = true;
      S.ang = S.target;
      S.committed = S.target;
      addScore(100 + comboBonus(8));
      var gained = Math.round((100 + comboBonus(8)) * (S.feverT > 0 ? 2 : 1));
      S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
      if (run) run.maxCombo = Math.max(run.maxCombo || 0, S.combo);
      if (S.combo >= 3 && S.feverT <= 0) triggerFever();
      S.fold = { t: 0, dur: pace(0.62), mode: r.fold || 'none' };
      SFX.play('laser');
      var token = S.token, ownS = S;
      setTimeout(function () { if (screen === 'play' && S === ownS && S.token === token && S.sub.solved && !S.paused) SFX.play('fold'); }, 110);
      S.flash = 0.30; S.flashColor = '#ffe9a8';
      bumpPill();
      popText('+' + gained, '#12836c');
      if (S.hinge) {
        var mid = S.hinge.baseDir + S.hinge.sweep * S.target / 2;
        var a = mid * Math.PI / 180;
        sparksAt({ x: S.hinge.x + Math.cos(a) * 60, y: S.hinge.y - Math.sin(a) * 60 }, '#ffd166', 12);
      }
      renderFeed('good', stripTags(r.note), '', '');
      finishRound(true, 1.8);
    } else {
      addMiss(r.code, '각도가 맞지 않아요 — ' + fmtAng(S.ang), r.feedback);
      if (S.sub.wrongs >= maxWrongs()) scheduleReveal();
    }
    syncHud(); syncSide(); syncChips(); syncConfirm();
  }

  /* ----------------------------------------------------------- 수선 (perp) */
  function updatePlumbFromPoint(p) {
    if (!S || !S.geom) return;
    var g = S.geom;
    var dir = Math.atan2(-(p.y - g.cy), p.x - g.cx) * 180 / Math.PI;
    var d = dir - g.perpDir;
    while (d <= -180) d += 360; while (d > 180) d -= 360;
    S.plumb = clamp(Math.round(d), -80, 80);
  }
  function nudgePlumb(delta) {
    if (!S || S.round.type !== 'perp' || S.sub.locked || inputBusy()) return;
    S.plumb = clamp(S.plumb + delta, -80, 80);
    SFX.play('move');
  }
  function tryLockPerp() {
    if (!S || S.round.type !== 'perp' || S.sub.locked || inputBusy()) return false;
    if (Math.abs(S.plumb) <= 7) { lockPerp(); return true; }
    toast('수선이 수직이 아니에요 — 다시 조준하세요');
    SFX.play('tick');
    return false;
  }
  function lockPerp() {
    if (!S || S.sub.locked) return;
    S.sub.locked = true;
    S.plumb = 0;
    S.score += 20;   /* 잠금 보너스는 도움말대로 늘 +20 — 피버의 '정답 점수 ×2'를 따르지 않는다 */
    S.flash = 0.22; S.flashColor = '#c9f7d6'; S.shake = 0.22;
    SFX.play('lock');
    sparksAt(S.geom.pts.H, '#ffd166', 10);
    setPrompt(S.round.promptAfter || S.round.prompt);
    syncAll();
  }

  /* ------------------------------------------------------------ 수직 못 (nail) */
  function tryPlaceNail() {
    if (!S || S.round.type !== 'nail' || S.sub.locked || inputBusy()) return;
    lockNail();
  }
  function lockNail() {
    if (!S || S.sub.locked) return;
    S.sub.locked = true;
    S.score += 20;   /* 잠금 보너스는 도움말대로 늘 +20 — 피버의 '정답 점수 ×2'를 따르지 않는다 */
    S.flash = 0.22; S.flashColor = '#c9f7d6'; S.shake = 0.28;
    SFX.play('nail');
    sparksAt(S.geom.pts.B, '#ffd166', 12);
    setPrompt(S.round.promptAfter || S.round.prompt);
    syncAll();
  }

  /* ------------------------------------------------------------------ 보기 칩 */
  function syncChips() {
    if (!el.chips) return;
    if (!S || !S.round || !S.round.choices) {
      el.chips.className = 'chips';
      el.chips.innerHTML = '';
      S && (S.chipsSig = '');
      return;
    }
    var r = S.round;
    var isPerpNail = r.type === 'perp' || r.type === 'nail';
    var visible = r.type === 'pick' || (isPerpNail && S.sub.locked);
    if (!visible) {
      if (S.chipsSig !== 'hidden') { S.chipsSig = 'hidden'; el.chips.className = 'chips'; el.chips.innerHTML = ''; }
      return;
    }
    var n = r.choices.length;
    var shortest = r.choices.every(function (c) { return String(c.t).length <= 8; });
    var sig = [r.id, n, S.sub.solved ? 1 : 0, S.sub.phase, Object.keys(S.sub.badChips).join(','), S.sub.picked, S.sub.lock ? 1 : 0, shortest ? 1 : 0].join('|');
    if (sig === S.chipsSig) return;
    S.chipsSig = sig;
    var cls = 'chips on' + (shortest && n <= 3 ? ' short' : '');
    el.chips.className = cls;
    var html = '';
    for (var i = 0; i < n; i++) {
      var st = '';
      if (S.sub.phase === 'done' && i === r.answer) st = ' right';
      else if (S.sub.solved && i === r.answer) st = ' right';
      else if (S.sub.phase === 'run' && S.sub.badChips[i]) st = ' bad';
      /* 이미 고른 오답 보기·정답 공개를 기다리는 동안의 모든 보기는 다시 눌리지 않는다(연타 중복 감점 방지) */
      var dis = (S.sub.phase !== 'run' || S.sub.chipDone || S.sub.lock || S.sub.badChips[i]) ? ' disabled' : '';
      html += '<button class="chip' + st + '" type="button" data-i="' + i + '"' + dis + '>' +
        '<b>' + (i + 1) + '</b><span>' + esc(r.choices[i].t) + '</span></button>';
    }
    el.chips.innerHTML = html;
  }

  function chooseChip(i) {
    if (!S || screen !== 'play' || inputBusy() || S.sub.phase !== 'run') return;
    var r = S.round;
    if (!r || !r.choices) return;
    var ready = r.type === 'pick' || ((r.type === 'perp' || r.type === 'nail') && S.sub.locked);
    if (!ready || S.sub.chipDone) return;
    if (i < 0 || i >= r.choices.length) return;
    if (S.sub.badChips[i]) return;   /* 이미 오답으로 고른 보기는 다시 고르지 않는다 */
    SFX.unlock();
    S.sub.picked = i;
    if (i === r.answer) {
      S.sub.chipDone = true;
      S.sub.solved = true;
      S.committed = i;
      var base = 90 + comboBonus(8);
      addScore(base);
      var gained = Math.round(base * (S.feverT > 0 ? 2 : 1));
      S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
      if (run) run.maxCombo = Math.max(run.maxCombo || 0, S.combo);
      if (S.combo >= 3 && S.feverT <= 0) triggerFever();
      S.flash = 0.26; S.flashColor = '#c9f7d6';
      SFX.play('fold');
      bumpPill();
      popText('+' + gained, '#12836c');
      if (S.geom && S.geom.pts) {
        var tp = S.geom.pts.H || S.geom.pts.B || S.geom.pts.O || { x: S.geom.cx, y: S.geom.cy };
        sparksAt(tp, '#ffd166', 12);
      }
      renderFeed('good', stripTags(r.note), '', '');
      finishRound(true, 1.65);
    } else {
      S.sub.badChips[i] = true;
      addMiss(r.code, '보기가 맞지 않아요', r.feedback);
      if (S.sub.wrongs >= maxWrongs()) scheduleReveal();
    }
    syncHud(); syncSide(); syncChips(); syncConfirm();
  }

  /* ------------------------------------------------------------ 라운드 마감 */
  /* 마지막 실수 뒤 정답 공개까지의 1.15초 — 상태 타이머(S.sub.revealT)로만 흐른다.
     일시정지 중에는 멈추고(update가 paused를 먼저 걸러 낸다), 그 사이에는 정답을 포함한
     어떤 입력도 받지 않는다(S.sub.lock). 종전 setTimeout은 일시정지 카드가 떠 있는 채로
     정답을 공개하고 라운드를 닫았고, 그 1.15초 사이 정답을 고르면 실패 라운드가 정답으로
     이중 집계됐다. */
  function scheduleReveal() {
    if (!S || S.sub.phase !== 'run' || S.sub.lock) return;
    if (S.sub.wrongs < maxWrongs()) return;
    S.sub.lock = true;
    S.sub.revealT = 1.15;
    syncChips(); syncConfirm();
  }

  function autoReveal() {
    if (!S || S.sub.phase !== 'run') return;
    S.sub.lock = false;
    S.sub.revealT = 0;
    S.sub.reveal = true;
    if (S.round.type === 'perp' || S.round.type === 'nail') S.sub.locked = true;
    if (S.round.type === 'reflect') S.ang = S.target;
    SFX.play('reveal');
    renderFeed('good', '정답 확인', (S.round.hint || '') + ' ' + (S.round.note || ''), '');
    finishRound(false, 2.0);
  }

  function timeoutRound() {
    if (!S || S.sub.phase !== 'run' || S.sub.closed) return;
    /* 시간 초과도 이번 문항의 실수로 센다 — 원을 한 개 잃고(캠페인은 긴급 수리, 챌린지는 종료),
       오답과 똑같이 시도 횟수를 한 번 더하지 않는다 */
    S.sub.wrongs++;
    S.stageStats.attempts++;
    S.stageStats.timeouts++;
    if (run) { run.attempts++; run.timeouts++; }
    S.combo = 0;
    S.shake = 0.42; S.flash = 0.5; S.flashColor = '#ff8fa3';
    S.sub.reveal = true;
    S.sub.timedOut = true;
    if (S.round.type === 'perp' || S.round.type === 'nail') S.sub.locked = true;
    if (S.round.type === 'reflect') S.ang = S.target;
    loseEnergy();
    var token = S.token, ownS = S;
    SFX.play('wrong');
    setTimeout(function () { if (screen === 'play' && S === ownS && S.token === token && !S.paused) SFX.play('reveal'); }, 170);
    renderFeed('bad', '시간 초과 — 정답을 보여 드려요', (S.round.hint || S.round.note || ''), '');
    finishRound(false, 2.0);
    syncHud(); syncSide(); syncChips(); syncConfirm();
  }

  function finishRound(ok, delay) {
    if (!S || S.sub.closed) return;
    S.sub.closed = true;
    S.sub.phase = 'done';
    S.sub.ok = !!ok;
    S.sub.doneT = pace(delay === undefined ? (ok ? 1.2 : 1.8) : delay);
    if (ok) S.sub.solved = true;
    S.solved++;
    var st = S.stageStats;
    st.total++;
    if (run) run.total++;
    /* 시도 횟수는 이미 addMiss·timeoutRound가 실수마다 하나씩 쌓았다 —
       맞힌 풀이 | 실패한 라운드는 그 횟수만큼만 더한다(이중 집계 방지) */
    if (ok) {
      st.attempts++; st.correct++;
      if (S.sub.wrongs === 0) st.firstTry++;
      if (run) {
        run.attempts++; run.correct++;
        if (S.sub.wrongs === 0) run.firstTry++;
      }
    } else if (S.sub.wrongs === 0) {
      st.attempts++;
      if (run) run.attempts++;
    }
    if (S.round.type === 'reflect') {
      var drawn = ok ? (S.committed !== undefined ? S.committed : S.ang) : S.target;
      /* 시간 초과는 wrongs를 1 올린 뒤 마감되므로 timedOut 표시로 따로 구분한다(종전에는 '고쳐서'로 나왔다) */
      var timedOut = !ok && !!S.sub.timedOut;
      run.drawn = run.drawn || [];
      run.drawn.push({ deg: Math.round(drawn * 2) / 2, target: S.target, ok: !!(ok && S.sub.wrongs === 0 && !timedOut), timeout: timedOut });
      if (run.drawn.length > 12) run.drawn = run.drawn.slice(-12);
    }
    if (ok && S.boss) {
      S.boss.hp = Math.max(0, S.boss.hp - 1);
      S.boss.hit = 0.35;
      SFX.play('bossHit');
      if (S.boss.hp === 0) { var bossS = S; setTimeout(function () { if (screen === 'play' && S === bossS && S.boss && !S.paused) SFX.play('bossDown'); }, 200); }
    }
    syncHud(); syncSide(); syncChips(); syncConfirm();
  }

  function nextRound() {
    if (mode === 'campaign') {
      var nxt = S.roundIdx + 1;
      if (nxt >= S.rounds.length) { stageClear(); return; }
      startRound(nxt);
      return;
    }
    if (mode === 'challenge') {
      var n2 = S.roundIdx + 1;
      if (n2 >= S.rounds.length) { if (run) run.win = true; endRun('clear'); return; }
      startRound(n2);
      return;
    }
    nextGenerated();
  }

  /* ------------------------------------------------------------------ 업데이트 */
  function update(dt) {
    if (!S || S.paused) return;
    /* 60초 타임어택의 60초는 벽시계 그대로 — 라운드 전환·연출·준비 중에도 흐른다(일시정지만 멈춤).
       일시정지 시간은 elapsed()가 빼 주고, 프레임이 끊겨도 60초를 넘기지 않는다. */
    if (mode === 'timeattack' && S.phase === 'run') {
      S.limitT = Math.max(0, Math.min(60, elapsed() / 1000));
      if (S.limitT >= 60) { endRun('time'); return; }
    }
    S.t += dt;
    if (S.feverT > 0) { S.feverT -= dt; if (S.feverT <= 0) document.body.classList.remove('fever'); }
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 1.7);
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 1.9);
    if (S.fold) S.fold.t += dt;
    if (S.boss && S.boss.hit > 0) S.boss.hit = Math.max(0, S.boss.hit - dt * 2);

    S.texts.forEach(function (x) { x.t += dt; x.y -= dt * 30; });
    S.texts = S.texts.filter(function (x) { return x.t < 1.0; });
    S.sparks.forEach(function (sp) {
      sp.t += dt; sp.x += (sp.vx || 0) * dt; sp.y += (sp.vy || 0) * dt;
      sp.vx = (sp.vx || 0) * (1 - dt * 2.2); sp.vy = (sp.vy || 0) * (1 - dt * 2.2);
    });
    S.sparks = S.sparks.filter(function (sp) { return sp.t < 0.7; });

    /* 무한·챌린지: 원이 다 떨어져 판을 닫는 0.75초 — 일시정지 중에는 멈추고 그 사이는 판정하지 않는다 */
    if (S.endT > 0) {
      S.endT -= dt;
      if (S.endT <= 0) { S.endT = 0; endRun('line'); }
      return;
    }
    if (S.sub.phase === 'done') {
      S.sub.doneT -= dt;
      if (S.sub.doneT <= 0) nextRound();
      return;
    }
    /* 마지막 실수 뒤 정답 공개를 기다리는 동안 — 공개 시계는 상태 타이머로만 흐르고(일시정지 중 정지),
       문항 제한 시간은 더 줄이지 않는다(공개 직전 시간 초과로 이중 감점되지 않게) */
    if (S.sub.lock) {
      if (S.sub.revealT > 0) {
        S.sub.revealT -= dt;
        if (S.sub.revealT <= 0) { S.sub.revealT = 0; autoReveal(); }
      }
      return;
    }
    if (S.readyT > 0) { S.readyT -= dt; return; }
    /* 스테이지 배너가 떠 있는 동안에는 문항 제한 시간을 흘리지 않는다 */
    if (S.bannerT > 0) { S.bannerT = Math.max(0, S.bannerT - dt); return; }

    S.timeLeft -= dt;
    if (S.timeLeft <= 0) {
      S.timeLeft = 0;
      timeoutRound();
      return;
    } else if (S.timeLeft < 3.2) {
      var tick = Math.floor(S.timeLeft * 2);
      if (tick !== S._lastTick) { S._lastTick = tick; SFX.play(S.timeLeft < 1.6 ? 'urgent' : 'tick'); }
    }
  }

  /* ------------------------------------------------------------------ 렌더 */
  function render() {
    if (!ctx) return;
    var w = view.w, h = view.h;
    ctx.save();
    ctx.clearRect(0, 0, w, h);
    if (S && S.shake > 0 && S.sub.phase !== 'done') {
      var m = S.shake * 6;
      ctx.translate(Math.sin(S.t * 70) * m, Math.cos(S.t * 63) * m * 0.6);
    }
    if (S) { S.stageBadge = stageBadge(); S.stageLabel = stageName(); }
    A.drawGame(ctx, view, S);
    ctx.restore();
    syncFeedSpot();
  }

  /* 피드백 카드는 기본 캔버스 위쪽 — 그 자리가 꼭짓점·각도 라벨이나 원을 가리면
     아래쪽(하단 게이지 자리)으로 내린다. 그린 직후의 라벨 상자(A.labels)로 한 번만 따진다. */
  function syncFeedSpot() {
    var f = el.feed;
    if (!f || !S || !S.round || !f.classList.contains('on')) return;
    var sig = S.token + '|' + (S.sub.reveal ? 1 : 0) + '|' + (S.sub.solved ? 1 : 0) + '|' + S.sub.phase;
    if (f._sig === sig) return;
    f._sig = sig;
    var wrapR = el.wrap.getBoundingClientRect();
    if (!wrapR.width) return;
    var sc = wrapR.width / view.w;
    f.classList.remove('bot');
    var fr = f.getBoundingClientRect();
    var hC = fr.height / sc;
    var l = (fr.left - wrapR.left) / sc, r = (fr.right - wrapR.left) / sc;
    var topR = { l: l, r: r, t: (fr.top - wrapR.top) / sc, b: (fr.bottom - wrapR.top) / sc };
    var botR = { l: l, r: r, t: view.h - 6 - hC, b: view.h - 6 };
    var g = S.geom;
    var cb = g ? { l: g.cx - g.R, r: g.cx + g.R, t: g.cy - g.R, b: g.cy + g.R } : null;
    var labs = A.labels ? A.labels() : [];
    function hits(rc) {
      if (cb && Math.min(rc.r, cb.r) - Math.max(rc.l, cb.l) > 0.5 && Math.min(rc.b, cb.b) - Math.max(rc.t, cb.t) > 0.5) return true;
      for (var i = 0; i < labs.length; i++) {
        var L = labs[i];
        if (Math.min(rc.r, L.x + L.w) - Math.max(rc.l, L.x) > 0.5 && Math.min(rc.b, L.y + L.h) - Math.max(rc.t, L.y) > 0.5) return true;
      }
      return false;
    }
    if (hits(topR) && !hits(botR)) f.classList.add('bot');
  }

  /* ------------------------------------------------------------------ HUD */
  function syncConfirm() {
    if (!el.confirm_bar) return;
    var live = !!(S && S.round && S.phase === 'run' && S.sub.phase === 'run' && !S.sub.lock &&
      !(S.readyT > 0) && !(S.bannerT > 0) && !(S.endT > 0));
    var r = S ? S.round : null;
    var ending = !!(S && S.endT > 0);
    var isReflect = live && r && r.type === 'reflect' && !S.sub.solved;
    el.confirm_bar.classList.add('on');
    el.confirm_bar.classList.toggle('ready', !!isReflect);
    el.confirm_bar.classList.toggle('dim', !isReflect);
    if (el.btn_confirm) {
      el.btn_confirm.disabled = !isReflect;
      var label;
      if (ending) label = '원이 모두 떨어졌어요';
      else if (S && S.sub.lock) label = '정답을 확인하고 있어요';
      else if (S && (S.bannerT > 0 || S.readyT > 0)) label = '잠시 후 시작해요';
      else if (!r) label = '레이저 발사 <span class="k">Enter</span>';
      else if (r.type === 'reflect') label = S.sub.solved ? '정답을 맞혔어요' : (S.sub.reveal ? '정답에 맞춰 다시 발사 <span class="k">Enter</span>' : '레이저 발사 <span class="k">Enter</span>');
      else if (r.type === 'perp') label = S.sub.locked ? '아래 보기에서 고르세요' : '화면에서 수선을 내리세요';
      else if (r.type === 'nail') label = S.sub.locked ? '아래 보기에서 고르세요' : '못을 접점 B로 끌어다 놓으세요';
      else label = '아래 보기에서 고르세요';
      el.btn_confirm.innerHTML = label;
    }
  }

  function syncHud() {
    if (!el.hud_badge || !S) return;
    el.hud_badge.textContent = stageBadge();
    el.hud_name.textContent = stageName();
    if (el.hud_lv) {
      el.hud_lv.textContent = tierInfo().name;
      el.hud_lv.title = tierInfo().name + ' · ' + tierInfo().tag + ' — ' + tierInfo().note;
      el.hud_lv.className = 'hud-lv lv' + tier;
    }
    if (el.hud_time) el.hud_time.classList.add('on');
    el.hud_dots.innerHTML = stageList().map(function (s, i) {
      var on = mode === 'campaign' && i <= S.stageIdx;
      return '<i class="' + (on ? 'on' : '') + '"></i>';
    }).join('');
    if (el.res_kills) {
      var hitN = S.stageStats.correct;
      if (mode === 'campaign' || mode === 'challenge') el.res_kills.textContent = hitN + '/' + S.rounds.length;
      else el.res_kills.textContent = String(hitN);
    }
    if (el.res_combo) el.res_combo.textContent = S.combo;
    if (el.hud_score) el.hud_score.textContent = S.score;
    renderHearts();
    syncTimer();
    syncConfirm();
    if (el.boss_tag) {
      var isBoss = !!(S.boss && mode === 'campaign');
      el.boss_tag.classList.toggle('on', isBoss);
      if (isBoss && el.boss_name) el.boss_name.textContent = curStage().bossName || '접현각 문지기';
      if (isBoss && el.boss_hp) {
        var s = '';
        for (var i = 0; i < S.boss.max; i++) s += i < S.boss.hp ? '◆' : '◇';
        el.boss_hp.textContent = s;
      }
    }
  }
  function syncTimer() {
    if (!S || !el.timerfill) return;
    var pct;
    if (mode === 'timeattack') pct = clamp(1 - S.limitT / 60, 0, 1);
    else pct = clamp(S.timeLeft / (S.clock || 1), 0, 1);
    el.timerfill.style.width = Math.round(pct * 100) + '%';
    el.timerfill.style.background = pct < 0.3
      ? 'linear-gradient(90deg,#e0704e,#ffb08a)'
      : 'linear-gradient(90deg,#8fe0ff,#1e9bd6)';
    if (el.hud_time) {
      if (mode === 'timeattack') {
        var left = Math.max(0, 60 - (S.limitT || 0));
        el.hud_time.textContent = Math.ceil(left) + '초';
        el.hud_time.classList.toggle('hot', left < 11);
      } else {
        el.hud_time.textContent = Math.ceil(Math.max(0, S.timeLeft)) + '초';
        el.hud_time.classList.toggle('hot', S.timeLeft < 3.2);
      }
    }
  }
  function renderHearts(lost) {
    if (!el.hud_energy || !S) return;
    if (mode === 'timeattack') { el.hud_energy.innerHTML = ''; return; }
    var out = '';
    for (var i = 0; i < S.maxEnergy; i++) {
      var on = i < S.energy;
      var cls = 'h' + (on ? '' : ' off') + (lost && i === S.energy ? ' lost' : '');
      out += '<span class="' + cls + '">●</span>';
    }
    el.hud_energy.innerHTML = out;
  }

  function syncSide() {
    if (!el.side_guide_stage || !S) return;
    var st = curStage();
    el.side_guide_stage.textContent = (mode === 'campaign' ? st.badge + ' ' + st.name : stageName());
    var r = S.round;
    var typeLabel = !r ? '—' : (r.type === 'reflect' ? (r.scene && r.scene.kind === 'tangentChord' ? '접현각 리플렉터' : '원주각 리플렉터') : (r.type === 'perp' ? '수선 내리기' : (r.type === 'nail' ? '수직 못' : '보기 판정')));
    el.side_guide.innerHTML =
      '<div class="pk-kv"><span>문항</span><b>' + (S.roundIdx + 1) + (mode === 'campaign' || mode === 'challenge' ? '/' + S.rounds.length : '') + '</b></div>' +
      '<div class="pk-kv"><span>조작</span><b>' + esc(typeLabel) + '</b></div>' +
      '<div class="pk-kv"><span>실수</span><b>' + S.sub.wrongs + '</b></div>' +
      '<div class="pk-kv"><span>남은 시간</span><b>' + Math.ceil(Math.max(0, S.timeLeft)) + '초</b></div>';
    var prog = '';
    stageList().forEach(function (s, i) {
      var cls = '';
      if (mode === 'campaign') cls = i < S.stageIdx ? 'done' : (i === S.stageIdx ? 'on' : '');
      prog += '<i class="' + cls + '"></i>';
    });
    el.side_progress.innerHTML = '<div class="pk-dots">' + prog + '</div>' +
      '<div class="pk-prog-top"><b>' + S.stageStats.correct + (mode === 'campaign' || mode === 'challenge' ? '/' + S.rounds.length : '') + '</b><span>맞힌 문제</span></div>';
    /* R8: 정답률도 리포트·클리어 카드와 같은 판(run) 전체 기준으로 통일 — ②에서 한 번 틀린 뒤
       그 스테이지 정답률만 보여 클리어 100% vs 리포트 86%처럼 어긋나던 것 */
    var acc0 = (run && run.attempts) ? Math.round(run.correct / run.attempts * 100) : null;
    el.side_run.innerHTML =
      '<div class="pk-stat"><span>점수</span><b>' + S.score + '</b></div>' +
      '<div class="pk-stat"><span>정답률</span><b>' + (acc0 === null ? '—' : acc0 + '%') + '</b></div>' +
      '<div class="pk-stat"><span>최고 콤보</span><b>' + runMaxCombo() + '</b></div>' +
      '<div class="pk-stat"><span>남은 원</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
    el.side_concept.innerHTML =
      '<div class="pk-f"><b>' + (st.concept || '') + '</b></div>' +
      '<div class="pk-f"><b>이번 문제</b><em>' + esc(r ? r.q : '') + '</em></div>';
    var codes = Object.keys(S.stageStats.misses).map(function (k) { return { k: k, c: S.stageStats.misses[k] }; })
      .sort(function (a, b) { return b.c - a.c; }).slice(0, 3);
    el.side_codes.innerHTML = codes.length
      ? codes.map(function (x) {
        var c = D.CODES[x.k] || { label: x.k };
        return '<div class="pk-f"><b>' + esc(c.label) + '</b><em>' + x.c + '회</em></div>';
      }).join('')
      : '<div class="pk-f"><b>아직 없음</b><em>잘하고 있어요</em></div>';
  }
  function syncAll() { syncHud(); syncSide(); syncChips(); syncConfirm(); }

  /* ------------------------------------------------------------------ 클리어 */
  function accNow() { return S && S.stageStats.attempts ? S.stageStats.correct / S.stageStats.attempts : 1; }
  /* R8: 정답률은 판 전체(run, 이어하기로 물려받은 시도 포함) 기준 — 클리어 화면·사이드 패널이
     스테이지 한 판만의 정답률을 보여, ②에서 한 번 틀린 뒤 ②를 깨면 클리어 100% vs 리포트 86%처럼
     서로 다른 값으로 찍히던 것 통일 */
  function runAcc() { return (run && run.attempts) ? run.correct / run.attempts : 0; }

  function stageClear() {
    if (!S || S.phase === 'clear') return;
    if (mode === 'campaign' && (!S.stageStats || S.stageStats.correct <= 0)) {
      SFX.play('wrong');
      restartStage();
      toast('한 문제도 맞히지 못했어요 — 이 스테이지를 다시 시작해요');
      return;
    }
    S.phase = 'clear';
    SFX.play('clear');
    S.score += 180 + Math.max(0, S.energy) * 25;
    run.stages.push({
      badge: curStage().badge, name: curStage().name,
      firstTry: S.stageStats.firstTry, total: S.stageStats.total,
      attempts: S.stageStats.attempts, correct: S.stageStats.correct
    });
    var lv = lvKey();
    save.stageLv[lv] = Math.max(progStage(), S.stageIdx + 1);
    /* R8: 클리어 화면·사이드 패널·이어지는 리포트가 모두 같은 판 전체(run) 정답률을 쓴다 */
    var acc = run.attempts ? runAcc() : accNow();
    /* R8: 지금까지의 누적 걸린 시간을 단계별로 남기고, 클리어 화면 체류 시간은 빼고 여기서 멈춘다 */
    run.elapsedMs = Math.min(ELAPSED_CAP, Math.round(elapsed()));
    save.elapsedLv[lv] = run.elapsedMs;
    var last = S.stageIdx + 1 >= stageList().length;
    if (last) { save.clearedLv[lv] = true; run.cleared = true; }
    var sb = curStageBest();
    var prev = sb[S.stageIdx];
    if (!prev || S.score > prev.score) sb[S.stageIdx] = { score: S.score, grade: gradeOf(acc, S.score) };
    /* 스테이지 클리어 화면에서도 그때까지 틀린 오개념을 저장하고, 마지막 스테이지라면
       완주 최고 기록까지 이 자리에서 확정한다 — 종전에는 리포트를 열어야만 writeFinalBest가
       불려, 클리어 화면에서 홈으로 나가거나 탭을 닫으면 그 뒤 스테이지의 오개념이 사라졌다 */
    flushMisses();
    if (last) writeFinalBest(); else writeSave();
    run.carry = S.score;
    el.clear_badge.textContent = last ? '★' : curStage().badge;
    el.clear_title.textContent = last ? '6단원 클리어 — 레이저 공방 완주!' : '스테이지 클리어';
    el.clear_conc.innerHTML = last
      ? '다섯 스테이지를 모두 통과했어요. <b>수선</b>부터 <b>수직 못</b>, <b>원주각 리플렉터</b>, <b>접현각 게이지</b>까지 손으로 확인했습니다.'
      : '문제 <b>' + S.stageStats.correct + '개</b>를 맞히고 다음 구간이 열렸어요.<br><span style="font-size:12.5px;color:#7d8da6">방금 확인한 개념 — ' + esc(stripTags(curStage().concept)) + '</span>';
    el.clear_rows.innerHTML =
      '<div><span>난이도</span><b>' + tierInfo().name + '<em>' + tierInfo().tag + '</em></b></div>' +
      '<div><span>점수</span><b>' + S.score + '</b></div>' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '<em>%</em></b></div>' +
      /* 최고 콤보는 판 전체(run.maxCombo) 기준 — S.maxCombo는 스테이지마다 0에서 다시 시작해
         클리어 화면이 그 스테이지 값만 보이면 바로 이어지는 리포트·사이드 패널·인증서의
         판 전체 최고 콤보(runMaxCombo)와 숫자가 어긋났다(1단계 ②③④ 클리어 2·3·3 vs 리포트 3) */
      '<div><span>최고 콤보</span><b>' + runMaxCombo() + '</b></div>' +
      '<div><span>맞힌 문제</span><b>' + S.stageStats.correct + '<em>개</em></b></div>';
    el.btn_clear_next.textContent = last ? '수업 리포트 →' : '다음 스테이지 →';
    el.btn_clear_next.dataset.last = last ? '1' : '0';
    el.btn_clear_report.style.display = last ? 'none' : '';
    show('clear');
  }

  function endRun(reason) {
    if (!S || S.phase === 'clear') return;
    S.phase = 'clear';
    SFX.play(reason === 'line' ? 'hurt' : 'clear');
    /* 시간 종료·도로 정지로 판이 끊길 때, 오답(시도)은 이미 쌓였는데 아직 라운드로 마감되지 않은
       문항을 total에 한 번만 넣는다 — '정답률 33%'인데 '첫 시도 정답 2/5'처럼 분모가 어긋나지 않게 */
    if (S.round && !S.sub.closed && S.sub.phase === 'run' && S.sub.wrongs > 0) {
      S.stageStats.total++;
      run.total++;
    }
    run.stages.push({
      badge: stageBadge(), name: stageName(),
      firstTry: S.stageStats.firstTry, total: S.stageStats.total,
      attempts: S.stageStats.attempts, correct: S.stageStats.correct
    });
    run.elapsedMs = mode === 'timeattack' ? Math.min(60000, Math.round(S.limitT * 1000)) : Math.min(ELAPSED_CAP, Math.round(elapsed()));
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S.score);
    var solvedNow = S.stageStats.correct;
    if (mode === 'timeattack') {
      /* R9: 0점으로 끝난 첫 판도 기록으로 남긴다 — 종전에는 맞힌 문항이 있는 0점만 저장하고 0문항은
         버려 리포트·타이틀이 '아직 기록 없음'이었다. 0점 레코드에는 등급을 넣지 않고 NEW BEST도 띄우지 않는다 */
      var taHas = own(save.ta, 'score') || own(save.ta, 'solved');
      if (!taHas || S.score > (save.ta.score || 0)) {
        save.ta = { score: S.score, grade: S.score ? grade : '', accuracy: acc, solved: run.correct };
        run.newBest = S.score > 0;
      } else if (S.score === (save.ta.score || 0) && run.correct > (save.ta.solved || 0)) {
        save.ta.solved = run.correct;   /* 점수는 예전 최고, 맞힌 문항만 늘었다 — 점수 0이면 정답률도 갱신 */
        if (!S.score) save.ta.accuracy = acc;
      }
    } else if (mode === 'endless') {
      /* R9: 무한도 0점 첫 판을 기록으로 남기고, 점수 최고가 그대로면 맞힌 문항만 늘린다 */
      var enHas = own(save.endless, 'score') || own(save.endless, 'solved');
      if (!enHas || S.score > (save.endless.score || 0)) {
        save.endless = { score: S.score, solved: run.correct };
        run.newBest = S.score > 0;
      } else if (S.score === (save.endless.score || 0) && run.correct > (save.endless.solved || 0)) {
        save.endless.solved = run.correct;
      }
    } else if (mode === 'challenge') {
      if (solvedNow > (save.challenge.solved || 0) || S.score > (save.challenge.score || 0)) {
        save.challenge = {
          score: Math.max(S.score, save.challenge.score || 0),
          solved: Math.max(solvedNow, save.challenge.solved || 0)
        };
        run.newBest = true;
      }
    }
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
    if (score >= 1200) return 'S';
    if (score >= 800) return 'A';
    if (score >= 450) return 'B';
    return 'C';
  }

  function writeFinalBest() {
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var score = S ? S.score : 0;
    if (!run.bestSaved && (run.mode !== 'campaign' || run.cleared)) {
      if (run.mode === 'campaign' && score > (curBest().score || 0)) {
        save.bestLv[lvKey()] = { score: score, grade: gradeOf(acc, score), accuracy: acc, tier: tier };
        run.newBest = true;
      }
      run.bestSaved = true;
    }
    flushMisses();
    writeSave();
  }

  function bestOf(m) {
    m = m || (run ? run.mode : mode);
    if (m === 'timeattack') return save.ta.score || 0;
    if (m === 'endless') return save.endless.score || 0;
    if (m === 'challenge') return save.challenge.score || 0;
    return curBest().score || 0;
  }

  /* ------------------------------------------------------------------ 리포트 */
  function repTitle() {
    if (run.mode === 'campaign') return run.cleared ? '수업 마무리 리포트' : '수업 중간 리포트';
    return run.mode === 'timeattack' ? '60초 타임어택 리포트' : (run.mode === 'endless' ? '무한 공방 리포트' : '챌린지 리포트');
  }
  function miniAngleSvg(d) {
    var deg = clamp(d.deg || 0, 1, 180);
    var a1 = (90 - deg / 2) * Math.PI / 180, a2 = (90 + deg / 2) * Math.PI / 180;
    var cx = 34, cy = 34, R = 21;
    var pts = [];
    for (var i = 0; i <= 14; i++) {
      var a = a1 + (a2 - a1) * i / 14;
      pts.push((cx + R * Math.cos(a)).toFixed(1) + ',' + (cy - R * Math.sin(a)).toFixed(1));
    }
    var x0 = (cx + R * Math.cos(a1)).toFixed(1), y0 = (cy - R * Math.sin(a1)).toFixed(1);
    var x1 = (cx + R * Math.cos(a2)).toFixed(1), y1 = (cy - R * Math.sin(a2)).toFixed(1);
    var col = d.ok ? '#12836c' : '#c48d00';
    return '<div class="drawn-item">' +
      '<svg viewBox="0 0 68 68" aria-hidden="true">' +
        '<circle cx="34" cy="34" r="21" fill="#fffaf0" stroke="#2b4666" stroke-width="1.8"/>' +
        '<path d="M34,34 L' + pts.join(' L') + ' Z" fill="rgba(255,197,61,.28)" stroke="' + col + '" stroke-width="1.7" stroke-linejoin="round"/>' +
        '<line x1="34" y1="34" x2="' + x0 + '" y2="' + y0 + '" stroke="' + col + '" stroke-width="1.9" stroke-linecap="round"/>' +
        '<line x1="34" y1="34" x2="' + x1 + '" y2="' + y1 + '" stroke="' + col + '" stroke-width="1.9" stroke-linecap="round"/>' +
        '<circle cx="34" cy="34" r="2" fill="#22314a"/>' +
      '</svg>' +
      '<span class="dt">' + (deg % 1 === 0 ? deg : deg.toFixed(1)) + '°</span>' +
      '<span class="tag' + (d.ok ? '' : ' redo') + '">' + (d.timeout ? '시간 초과' : (d.ok ? '한 번에' : '고쳐서')) + '</span>' +
    '</div>';
  }

  function renderDrawnSection() {
    var rep = el.report_mount ? el.report_mount.querySelector('.report') : null;
    if (!rep) return;
    var old = rep.querySelector('.drawn-sec');
    if (old) old.parentNode.removeChild(old);
    var list = (run.drawn || []).slice(-8);
    var sec = document.createElement('section');
    sec.className = 'rep-sec drawn-sec';
    if (list.length) {
      sec.innerHTML = '<h3>이번 판에 그린 각도</h3><div class="drawn-grid">' + list.map(miniAngleSvg).join('') + '</div>';
    } else {
      /* 수업 모드에서 그린 각도가 없다는 건 ①처럼 수선·길이 문제만 푼 스테이지 리포트라는 뜻.
         타임어택·무한·챌린지에서는 각도 문제를 풀다 끝났어도 기록이 없을 수 있어 문구를 나눈다. */
      sec.innerHTML = '<h3>이번 판에 그린 각도</h3><p class="drawn-none">' + (run.mode === 'campaign'
        ? '이번 판에는 각도 문제를 그리지 않았어요 — 수선·길이 문제만 풀었어요.'
        : '이번 판에는 그린 각도가 없어요 — 각도 문제를 끝까지 풀면 여기에 남아요.') + '</p>';
    }
    var line = rep.querySelector('.rep-line');
    if (line && line.parentNode) line.parentNode.insertBefore(sec, line);
    else rep.appendChild(sec);
  }

  function renderReport() {
    if (!run) return;
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S ? S.score : 0);
    var misses = Object.keys(run.misses).map(function (k) {
      var c = D.CODES[k] || { label: k, note: '' };
      return { code: k, count: run.misses[k], label: c.label, note: c.note };
    }).sort(function (a, b) { return b.count - a.count; }).slice(0, 3);
    var lastRow = run.stages.length ? run.stages[run.stages.length - 1] : null;
    var lastStg = stageList()[stageList().length - 1];
    var clearedLabel = run.cleared ? lastStg.badge + ' ' + lastStg.name + '까지'
      : (run.mode !== 'campaign'
        ? (run.mode === 'timeattack' ? '⏱ 60초 타임어택' : (run.mode === 'endless' ? '∞ 무한 공방' : (run.win ? '★ 챌린지 · 5문항 돌파' : '★ 챌린지')))
        : (lastRow ? lastRow.badge + ' ' + lastRow.name + '까지' : '기록 없음'));
    var timeouts = run.timeouts || 0;
    var missedN = Math.max(0, (run.total || 0) - (run.firstTry || 0));
    var teacher;
    if (!run.correct) {
      /* 0점 판이지만 틀린 오개념 없이 제한 시간만 넘긴 판 — 시간 초과 원인을 짚어 준다 */
      teacher = (!misses.length && timeouts > 0)
        ? '제한 시간 안에 풀지 못했어요. 시간 초과로 놓친 문제가 ' + timeouts + '개 있어요. 오늘은 <b>문항 제한 시간을 함께 보며</b> 원의 성질을 다시 짚어 주세요.'
        : '이번 판에는 문제를 맞히지 못했어요. <b>원주각이 중심각의 절반</b>이라는 것부터 다시 짚어 주세요.';
    } else if (misses.length) {
      var mc = D.CODES[misses[0].code] || {};
      /* report.js의 rich()가 HTML을 이스케이프한 뒤 <b>·<em>·<small>만 되살리므로
         여기서 esc()를 또 씌우면 따옴표가 &amp;quot;로 이중 이스케이프된다 */
      teacher = mc.line ? mc.line : ('오늘은 <b>' + misses[0].label + '</b> 하나만 다시 짚어 주세요. ' + (mc.note || ''));
    } else if (missedN > 0 || timeouts > 0) {
      /* 오답 없이 제한 시간만 넘긴 문항이 있는 판 — 시간 초과 원인을 짚어 준다 */
      teacher = '시간 초과로 놓친 문제가 ' + (timeouts || missedN) + '개 있어요. 오늘은 <b>문항 제한 시간을 함께 보며</b> 원의 성질을 다시 짚어 주세요.';
    } else {
      teacher = '모든 문제를 한 번에 맞혔어요. <b>원주각이 중심각의 절반인 까닭</b>을 학생이 직접 설명하게 해 보세요.';
    }
    try {
      if (!(window.ArcadeReport && window.ArcadeReport.mount)) throw new Error('ArcadeReport unavailable');
      window.ArcadeReport.mount(el.report_mount, {
      title: repTitle(),
      unitLabel: '중3 Ⅵ단원 · 원의 성질',
      modeLabel: (run.mode === 'campaign' ? '수업 모드' : (run.mode === 'timeattack' ? '타임어택' : (run.mode === 'endless' ? '무한 공방' : '챌린지')))
        + ' · ' + tierInfo().name + '(' + tierInfo().tag + ')',
      grade: grade,
      accuracy: acc,
      clearedLabel: clearedLabel,
      firstTry: run.firstTry,
      totalRounds: run.total,
      elapsedMs: run.elapsedMs || elapsed(),
      stages: run.stages,
      misses: misses,
      teacherLine: teacher,
      extra: [
        { label: '난이도', value: tierInfo().name + ' ' + tierInfo().tag },
        { label: '맞힌 문제', value: (run.correct || 0) + '개' },
        { label: '최고 콤보', value: runMaxCombo() + '연속' },
        { label: '그린 각도', value: (run.drawn ? run.drawn.length : 0) + '개' }
      ]
      });
    } catch (e) {
      /* 리포트 모듈을 못 불러도 결과 화면은 남는다 */
      el.report_mount.innerHTML = '<div class="report"><div class="rep-head"><h2>' + esc(repTitle()) + '</h2></div>' +
        '<p>등급 <b>' + grade + '</b> · 정답률 <b>' + Math.round(acc * 100) + '%</b> · 점수 <b>' + (S ? S.score : 0) + '점</b></p></div>';
    }
    renderDrawnSection();
    var score = S ? S.score : 0;
    var modeBest = bestOf(run.mode);
    /* 첫 0점 판에서 '이 모드 최고 0점'으로 보이지 않게 — 기록이 없으면 없다고 쓴다.
       캠페인은 5스테이지를 다 돌아야 최고 기록(bestLv)으로 저장되므로, 스테이지 중간 리포트의
       아직 저장되지 않은 부분 점수를 '이 모드 최고'라고 부르지 않는다 */
    var midCampaign = (run.mode === 'campaign' && !run.cleared);
    /* R8: 점수 0점이어도 맞힌 문항이 있으면 기록이다(타임어택: 감점으로 최종 0점 → 기록실엔
       '0점 · 문제 1개 맞힘'이 저장되는데 리포트는 '아직 기록이 없어요'라고 했다).
       기록 유무를 점수·맞힌 문항 수 둘 다로 판단한다 */
    var modeSolved = run.mode === 'timeattack' ? (save.ta.solved || 0)
      : (run.mode === 'endless' ? (save.endless.solved || 0) : (save.challenge.solved || 0));
    /* R9: 타임어택·무한은 0점 첫 판도 기록이다(score·solved 열쇠 존재) — 점수 0이어도 기록 있음으로 본다.
       챌린지는 한 문제도 못 맞히면 기록이 없다 */
    var hasModeRec = run.mode === 'timeattack' ? (own(save.ta, 'score') || own(save.ta, 'solved') || modeBest > 0 || modeSolved > 0)
      : (run.mode === 'endless' ? (own(save.endless, 'score') || own(save.endless, 'solved') || modeBest > 0 || modeSolved > 0)
        : (modeBest > 0 || modeSolved > 0));
    var solvedLabel = (run.mode === 'challenge' ? modeSolved + '문항' : '문제 ' + modeSolved + '개') + ' 맞힘';
    var bestShow = Math.max(modeBest, score);
    var bestTxt = midCampaign
      ? (score > 0 ? '이번 판 ' + score + '점 · 5스테이지를 완주하면 최고 기록으로 저장돼요' : '아직 이 모드 기록이 없어요')
      : (modeBest > 0 ? '이 모드 최고 ' + bestShow + '점'
        : (hasModeRec ? ('이 모드 최고 0점' + (modeSolved > 0 ? ' · ' + solvedLabel : '')) : '아직 이 모드 기록이 없어요'));
    if (!misses.length) {
      var mm = el.report_mount.querySelector('.rep-misses');
      if (mm) {
        mm.innerHTML = '<p class="rep-none">' + (run.correct
          ? (missedN > 0
              ? '시간 초과로 놓친 문제가 ' + missedN + '개 있어요 — ' + run.total + '문제 중 ' + run.firstTry + '문제를 첫 시도에 맞혔습니다.'
              : '이번 판에는 함정에 걸리지 않았어요 — ' + run.total + '문제 중 ' + run.firstTry + '문제를 첫 시도에 맞혔습니다.')
          : '이번 판에는 맞힌 문제가 없어요 — 원 위의 광선을 돌려 각도를 맞히는 것부터 시작해요.') + '</p>';
      }
    }
    var isNew = !!run.newBest && score > 0 && !midCampaign;
    el.report_cert.innerHTML =
      '<div class="cert">' +
        (isNew ? '<span class="cert-new">NEW BEST</span>' : '') +
        '<div class="cert-top"><span>PICKLE ARCADE · G3 UNIT 6</span><span>원의 성질 레이저 공방 · ' + tierInfo().name + '</span></div>' +
        '<div class="cert-grade" data-grade="' + grade + '">' + grade + '</div>' +
        '<div class="cert-score">' + score + '<span>점</span></div>' +
        '<div class="cert-rows">' +
          '<div><span>정답률</span><b>' + Math.round(acc * 100) + '%</b></div>' +
          '<div><span>첫 시도 정답</span><b>' + run.firstTry + '/' + run.total + '</b></div>' +
          '<div><span>최고 콤보</span><b>' + runMaxCombo() + '</b></div>' +
        '</div>' +
        '<div class="cert-foot">' + new Date().toLocaleDateString('ko-KR') + ' · ' + tierInfo().name + '(' + tierInfo().tag + ') · 이 기기에만 저장됨</div>' +
        '<div class="cert-best">' + bestTxt + '</div>' +
      '</div>';
    el.record_ribbon.classList.toggle('on', !!isNew);
    if (el.btn_report_stage) el.btn_report_stage.textContent = run.mode === 'campaign' ? '스테이지 선택' : '타이틀로';
    var bestParts = [];
    var modeName = run.mode === 'timeattack' ? '타임어택' : (run.mode === 'endless' ? '무한 공방' : '챌린지');
    if (run.mode === 'campaign') {
      if (midCampaign) {
        bestParts.push('진행 ' + progStage() + '/' + stageList().length);
        bestParts.push(curBest().score ? tierInfo().name + ' 수업 최고 ' + curBest().score + '점' : '5스테이지를 완주하면 수업 최고 기록이 저장돼요');
      } else {
        bestParts.push(bestTxt, '진행 ' + progStage() + '/' + stageList().length);
      }
    } else if (!hasModeRec) {
      bestParts.push(modeName + ' 아직 기록이 없어요 — 한 문제라도 맞히면 기록돼요');
    } else if (modeBest <= 0) {
      bestParts.push(modeName + ' 0점' + (modeSolved > 0 ? ' · ' + solvedLabel : '') + ' · 진행 ' + progStage() + '/' + stageList().length);
    } else {
      bestParts.push(modeName + ' 최고 ' + modeBest + '점 · 진행 ' + progStage() + '/' + stageList().length
        + (curBest().score ? ' · 수업 모드 최고 ' + curBest().score + '점' : ''));
    }
    bestParts.push(tierInfo().name + '(' + tierInfo().tag + ')');
    el.report_best.textContent = bestParts.join(' · ');
  }
  /* 판 전체(여러 스테이지 캠페인 포함)의 최고 콤보 — S.maxCombo는 스테이지마다 0에서 다시 시작한다 */
  function runMaxCombo() { return Math.max((run && run.maxCombo) || 0, S ? (S.maxCombo || 0) : 0); }

  /* ---------------------------------------------------------------- 타이틀 */
  /* ---------------------------------------------------------------- 난이도 선택
     타이틀의 1단계(쉬움)/2단계(도전) — 잠금 없이 둘 다 바로 고른다(중3 1·2·4단원과 같은 UX).
     기본값은 1단계이고, 사용자가 직접 고른 단계만 세이브(tier·tierPicked)에 남는다.
     모드 카드를 가리지 않도록 선택 토스트는 띄우지 않는다. */
  function refreshTierUI() {
    if (el.diff_pick) el.diff_pick.setAttribute('data-level', String(tier));
    if (el.diff_btns) {
      el.diff_btns.forEach(function (b) {
        var on = +b.getAttribute('data-level') === tier;
        b.classList.toggle('on', on);
        b.setAttribute('aria-checked', on ? 'true' : 'false');
        b.setAttribute('tabindex', on ? '0' : '-1');
      });
    }
    if (el.diff_note) el.diff_note.textContent = tierInfo().note;
    if (el.hud_lv) {
      el.hud_lv.textContent = tierInfo().name;
      el.hud_lv.title = tierInfo().name + ' · ' + tierInfo().tag + ' — ' + tierInfo().note;
      el.hud_lv.className = 'hud-lv lv' + tier;
    }
    if (el.help_level) el.help_level.textContent = tierInfo().name + '(' + tierInfo().tag + ')';
    if (el.fact_count) el.fact_count.textContent = '5스테이지 · ' + tierTotal() + '문항';
    /* 예상 시간 — 지금 단계 스테이지별 minutes 합(1단계 3+3+3+2+2=13분 · 2단계 3+4+4+4+5=20분) */
    if (el.fact_min) {
      var mins = 0;
      stageList().forEach(function (st) { mins += parseInt(st.minutes, 10) || 0; });
      el.fact_min.textContent = '약 ' + (mins || (tier === 1 ? 13 : 20)) + '분';
    }
  }
  function setTier(next, quiet) {
    next = next === 2 ? 2 : 1;
    if (next === tier) { refreshTierUI(); return; }
    tier = next;
    refreshTierUI();
    paintTitle();
    if (!quiet) {
      save.tier = tier; save.tierPicked = true; writeSave();
    }
  }

  function paintTitle() {
    var parts = [];
    var cb = curBest();
    if (cb && cb.score) parts.push(tierInfo().name + ' 최고 <b>' + cb.score + '점</b>' + (cb.grade ? ' · ' + esc(cb.grade) + '등급' : ''));
    if (progStage() > 0) parts.push('진행 <b>' + progStage() + '/' + stageList().length + '</b>' + (progCleared() ? ' (완주)' : ''));
    /* R9: 타임어택·무한은 0점 첫 판도 기록(score·solved 열쇠 존재) — 타이틀에서 빠뜨리지 않고
       0점으로 표시하며, 0점이라도 맞힌 문항이 있으면 기록실처럼 문제 수를 덧붙인다 */
    if (save.ta && (own(save.ta, 'score') || own(save.ta, 'solved'))) parts.push('타임어택 <b>' + esc(save.ta.score || 0) + '점</b>' + (save.ta.score ? '' : (save.ta.solved > 0 ? ' (문제 ' + esc(save.ta.solved) + '개)' : '')));
    if (save.endless && (own(save.endless, 'score') || own(save.endless, 'solved'))) parts.push('무한 <b>' + esc(save.endless.score || 0) + '점</b>' + (save.endless.score ? '' : (save.endless.solved > 0 ? ' (문제 ' + esc(save.endless.solved) + '개)' : '')));
    if (save.challenge && save.challenge.solved) parts.push('챌린지 <b>' + save.challenge.solved + '문제</b>');
    el.title_best.innerHTML = parts.length ? parts.join(' · ') : '아직 기록이 없어요 — 첫 레이저를 쏘아 보세요.';
    /* 완주한 뒤에는 이어하기를 숨긴다 — 누르면 첫 스테이지가 열려 '이어하기'가 오해를 산다 */
    /* 진행 5/5인데 완주 표시(clearedLv)만 빠진 손상·레거시 저장값에서도 '이어하기'를 숨긴다 */
    el.btn_continue.style.display = (progStage() > 0 && progStage() < stageList().length && !progCleared()) ? '' : 'none';
    sizeTitle();
  }

  /* ------------------------------------------------------------------ 인트로 */
  function openIntro(idx) {
    var list = stageList();
    idx = clamp(idx || 0, 0, list.length - 1);
    var st = list[idx];
    el.intro_step.textContent = (idx + 1) + ' / ' + list.length;
    el.intro_dots.innerHTML = list.map(function (s, i) {
      return '<span class="idot' + (i < idx ? ' done' : (i === idx ? ' on' : '')) + '"></span>';
    }).join('');
    el.intro_badge.textContent = st.badge;
    el.intro_name.textContent = st.name;
    el.intro_concept.innerHTML = st.concept;
    el.intro_text.innerHTML = st.text;
    el.intro_tip.innerHTML = st.tip;
    el.intro_rounds.textContent = tierInfo().name + '(' + tierInfo().tag + ') · 문항 ' + st.rounds.length + ' · 약 ' + st.minutes;
    el.btn_intro_go.dataset.idx = String(idx);
    show('intro');
  }

  /* ---------------------------------------------------------------- 기록실 */
  function openRecords() {
    var m = save.misses || {};
    var top = Object.keys(m).sort(function (a, b) { return m[b] - m[a]; }).slice(0, 3);
    var sbMap = curStageBest();
    var stageBars = stageList().map(function (st, i) {
      var b = sbMap[i];
      var r = b ? clamp((b.score || 0) / 2400, 0, 1) : 0;
      var cls = r >= 0.8 ? 'fill' : (r >= 0.55 ? 'fill mid' : 'fill low');
      return '<div class="rec-bar"><span class="nm">' + st.badge + ' ' + esc(st.short || st.name) + '</span>' +
        '<span class="track"><span class="' + cls + '" style="width:' + Math.max(4, Math.round(r * 100)) + '%"></span></span>' +
        '<span class="v">' + (b ? b.score + '점' : '—') + '</span></div>';
    }).join('');
    var cb = curBest();
    el.records_mount.innerHTML =
      '<div class="rec-grid">' +
        '<div class="rec-card"><h4>🎓 수업 모드 최고 · ' + tierInfo().name + '</h4><div class="big"><b>' + (cb.score || 0) + '</b><span>점</span>' +
          '<span class="grade">' + esc(cb.grade || '-') + '</span></div>' +
          '<p>' + tierInfo().name + '(' + tierInfo().tag + ') · 정답률 ' + (cb.accuracy ? Math.round(cb.accuracy * 100) : 0) + '% · 진행 ' + progStage() + '/' + stageList().length + (progCleared() ? ' (완주)' : '') + '</p></div>' +
        '<div class="rec-card"><h4>⏱ 60초 타임어택</h4><div class="big"><b>' + (save.ta.score || 0) + '</b><span>점</span>' +
          '<span class="grade">' + esc(save.ta.grade || '-') + '</span></div>' +
          '<p>문제 ' + (save.ta.solved || 0) + '개 맞힘</p></div>' +
        '<div class="rec-card"><h4>∞ 무한 공방</h4><div class="big"><b>' + (save.endless.score || 0) + '</b><span>점</span></div>' +
          '<p>문제 ' + (save.endless.solved || 0) + '개 맞힘</p></div>' +
        '<div class="rec-card"><h4>★ 챌린지</h4><div class="big"><b>' + (save.challenge.solved || 0) + '</b><span>문제</span></div>' +
          '<p>최고 ' + (save.challenge.score || 0) + '점 · 실수 1회면 종료</p></div>' +
        '<div class="rec-card rec-wide"><h4>🚩 스테이지별 최고</h4><div class="rec-bars">' + stageBars + '</div></div>' +
        '<div class="rec-card rec-wide"><h4>🚨 누적 오개념</h4>' +
          (top.length ? '<div class="rec-miss">' + top.map(function (k) {
            var c = D.CODES[k] || { label: k };
            return '<div><span>' + esc(c.label) + '</span><em>' + m[k] + '회</em></div>';
          }).join('') + '</div>' : '<p>아직 쌓인 오개념이 없어요. 한 판 끝내면 여기에 기록됩니다.</p>') +
        '</div>' +
        '<div class="rec-card rec-wide"><h4>🎮 플레이</h4><p>이 기기에서 ' + (save.plays || 0) + '판 플레이 · ' +
          (save.updatedAt ? '마지막 ' + esc(save.updatedAt.slice(5, 16).replace('T', ' ')) : '기록 없음') + '</p></div>' +
      '</div>';
    show('records');
  }

  /* ------------------------------------------------------------------ 일시정지 */
  function openPause() {
    if (screen !== 'play' || !S || S.phase !== 'run' || S.paused) return;
    S.paused = true;
    pauseReturnFocus = document.activeElement;
    run.pauseStart = now();
    /* 드래그 중에 일시정지해도 손을 뗀 것으로 본다 — 종전에는 끌던 못이 놓인 자리에
       drag 상태로 멈춰 남아 재개 뒤에도 제자리(트레이)로 돌아가지 않았다 */
    drag = null;
    if (S.nail && S.nail.drag) S.nail.drag = false;
    SFX.stopBgm();
    el.pause.classList.add('on');
    syncModalLock();
    el.pause_stage.textContent = tierInfo().name + ' · ' + stageBadge() + ' ' + stageName();
    el.pause_score.textContent = S.score + '점';
    if (el.btn_pause_restart) el.btn_pause_restart.textContent = mode === 'campaign' ? '이 스테이지 다시' : '처음부터 다시';
    /* R9: 일시정지 카드도 클리어·사이드·리포트와 같은 판(run) 전체 기준 — 정답률·최고 콤보를
       판 전체 값으로 보여 준다(전에는 지금 콤보 S.combo만 있어 화면마다 달라 보였다) */
    el.pause_rows.innerHTML =
      '<div><span>맞힌 문제</span><b>' + S.stageStats.correct + (mode === 'campaign' || mode === 'challenge' ? '/' + S.rounds.length : '') + '</b></div>' +
      '<div><span>정답률</span><b>' + ((run && run.attempts) ? Math.round(runAcc() * 100) + '%' : '—') + '</b></div>' +
      '<div><span>최고 콤보</span><b>' + runMaxCombo() + '</b></div>' +
      '<div><span>남은 원</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
    el.btn_pause_sound.textContent = SFX.enabled() ? '소리 끄기' : '소리 켜기';
    /* 키보드 사용자가 일시정지 창 안에서 바로 조작하게 '계속하기'로 포커스를 옮긴다 */
    try { if (el.btn_resume) el.btn_resume.focus({ preventScroll: true }); } catch (e) {}
    SFX.play('pause');
  }

  function closePause(noFlush) {
    if (!S || !S.paused) return;
    S.paused = false;
    if (run.pauseStart) { run.pauseMs += now() - run.pauseStart; run.pauseStart = 0; }
    el.pause.classList.remove('on');
    syncModalLock();
    /* 창 안에 남은 포커스를 내려놓아 재개 뒤 엉뚱한 버튼이 눌리지 않게 */
    try {
      var ae = document.activeElement;
      if (ae && (el.pause.contains(ae) || ae === el.btn_home || ae === el.btn_pause)) ae.blur();
    } catch (e) {}
    /* 일시정지를 연 버튼 자리로 — 플레이 화면 안이면 포커스만 비운다(Enter=발사 유지) */
    var back = pauseReturnFocus; pauseReturnFocus = null;
    if (!noFlush) restoreFocusToGame(back);
    SFX.startBgm();
    lastTs = 0;
  }

  function restartStage() {
    if (!S) return;
    var st = S.stageStats;
    if (mode !== 'campaign') {
      /* 비캠페인 '처음부터 다시' — 버린 판에서 틀린 오개념은 기록실에 남긴다 */
      flushMisses();
    }
    if (run && mode === 'campaign') {
      run.attempts = Math.max(0, run.attempts - st.attempts);
      run.correct = Math.max(0, run.correct - st.correct);
      run.firstTry = Math.max(0, run.firstTry - st.firstTry);
      run.total = Math.max(0, run.total - st.total);
      run.timeouts = Math.max(0, (run.timeouts || 0) - (st.timeouts || 0));
      Object.keys(st.misses).forEach(function (k) {
        run.misses[k] = (run.misses[k] || 0) - st.misses[k];
        if (run.misses[k] <= 0) delete run.misses[k];
      });
      /* 이미 세이브에 넣은 몫(missMark)이 되돌린 몫보다 크면 기준도 내린다 —
         다음에 다시 틀린 만큼이 이중·누락 없이 집계된다 */
      if (run.missMark) {
        Object.keys(run.missMark).forEach(function (k) {
          if (!run.misses[k]) delete run.missMark[k];
          else if (run.missMark[k] > run.misses[k]) run.missMark[k] = run.misses[k];
        });
      }
      /* 버린 시도의 최고 콤보가 판 최고 콤보(run.maxCombo)로 남지 않게 */
      run.maxCombo = S.runMaxBase || 0;
      /* R8: 버린 시도의 시간은 세지 않는다 — 캠페인 '이 스테이지 다시'는 앞서 깬 스테이지들의
         누적만 이어받고(클리어 때 저장한 elapsedLv), 그 스테이지에서 흘려보낸 시간은 버린다 */
      run.priorMs = clampInt(save.elapsedLv[lvKey()], ELAPSED_CAP);
      run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0; run.elapsedMs = 0;
    }
    var idx = S.stageIdx;
    var carry = S.scoreBase;
    if (run && run.drawn) run.drawn.length = Math.min(run.drawn.length, S.drawnStart || 0);   /* 다시 한 스테이지의 각도 기록은 버린다 */
    closePause(true);
    if (el.feed) el.feed.className = 'feed';
    if (mode === 'campaign') { run.carry = carry; startStage(idx); }
    else { var m = mode; newRun(m, 0); }   /* 타임어택·무한·챌린지는 60초·점수·기록을 처음부터 다시 */
  }

  /* 오개념 집계 — 아직 세이브에 넣지 않은 몫(run.missMark 기준 차분)만 더한다.
     종전에는 writeFinalBest까지 가야만 저장돼, 일시정지→나가기(모든 모드), 비캠페인
     '처음부터 다시', 중간 스테이지 클리어 화면에서의 이탈, 새로고침·창 닫기(pagehide)에서
     그때까지 틀린 오개념이 사라졌다. 차분 방식이라 여러 번 불러도 이중 집계되지 않고,
     캠페인 '이 스테이지 다시'로 run.misses가 줄면 missMark도 함께 내려간다. */
  function flushMisses() {
    if (!run) return false;
    run.missMark = run.missMark || {};
    var changed = false;
    Object.keys(run.misses || {}).forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(D.CODES, k)) return;
      var n = numOf(run.misses[k], MISS_CAP);
      var d = n - (run.missMark[k] || 0);
      if (d > 0) { save.misses[k] = Math.min(MISS_CAP, (save.misses[k] || 0) + d); changed = true; }
      if (n > 0) run.missMark[k] = n; else delete run.missMark[k];
    });
    if (changed) writeSave();
    return changed;
  }

  function exitToTitle() {
    flushMisses();
    closePause(true);
    S = null;
    if (el.feed) el.feed.className = 'feed';
    if (el.chips) { el.chips.className = 'chips'; el.chips.innerHTML = ''; }
    document.body.classList.remove('fever');
    paintTitle();
    show('title');
  }

  /* ------------------------------------------------------------------ 입력 */
  function canvasPoint(e) {
    var r = el.wrap.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (view.w / r.width),
      y: (e.clientY - r.top) * (view.h / r.height)
    };
  }

  function pointerDown(e) {
    /* 보조 버튼(우클릭 등)은 선택하지 않는다 — 왼쪽 버튼·터치·펜(button 0)만 */
    if (e.button !== undefined && e.button !== 0) return;
    if (!S || screen !== 'play' || inputBusy() || !S.round || S.sub.phase !== 'run') return;
    if (drag) return;              /* 멀티터치: 먼저 누른 손가락이 끌고 있으면 두 번째 손가락은 무시 */
    SFX.unlock();
    var p = canvasPoint(e);
    var r = S.round;
    if (r.type === 'reflect') {
      if (S.sub.solved) return;
      drag = { kind: 'reflect', id: e.pointerId };
      updateReflectFromPoint(p);
    } else if (r.type === 'perp') {
      if (S.sub.locked) return;
      drag = { kind: 'perp', id: e.pointerId };
      updatePlumbFromPoint(p);
    } else if (r.type === 'nail') {
      if (S.sub.locked) return;
      drag = { kind: 'nail', id: e.pointerId };
      S.nail = { x: p.x, y: p.y, drag: true };
      SFX.play('select');
    }
    if (drag && e.pointerId !== undefined && el.wrap.setPointerCapture) {
      try { el.wrap.setPointerCapture(e.pointerId); } catch (e0) {}
    }
  }
  function pointerMove(e) {
    if (!drag || screen !== 'play' || inputBusy()) return;
    if (e && drag.id !== undefined && e.pointerId !== undefined && e.pointerId !== drag.id) return;
    var p = canvasPoint(e);
    if (drag.kind === 'reflect') updateReflectFromPoint(p);
    else if (drag.kind === 'perp') updatePlumbFromPoint(p);
    else if (drag.kind === 'nail') { S.nail.x = p.x; S.nail.y = p.y; S.nail.drag = true; }
  }
  function releaseCapture(id) {
    if (id === undefined || !el.wrap) return;
    try { if (el.wrap.hasPointerCapture && el.wrap.hasPointerCapture(id)) el.wrap.releasePointerCapture(id); } catch (e0) {}
  }
  function pointerUp(e) {
    if (!drag) return;
    if (e && drag.id !== undefined && e.pointerId !== undefined && e.pointerId !== drag.id) return;
    var d = drag; drag = null;
    releaseCapture(d.id);
    if (!S) { return; }
    /* 손을 뗀 못은 늘 트레이로 돌아간다(일시정지·터치 취소로 pointerup이 끊겨도 drag 표시가 남지 않게) */
    if (d.kind === 'nail' && S.nail) S.nail.drag = false;
    if (screen !== 'play' || inputBusy()) return;
    if (d.kind === 'perp' && !S.sub.locked) {
      if (Math.abs(S.plumb) <= 7) lockPerp();
      else { toast('수선이 수직이 아니에요 — 다시 조준하세요'); SFX.play('tick'); }
    } else if (d.kind === 'nail' && !S.sub.locked) {
      var g = S.geom;
      var target = g && g.pts ? g.pts.B : null;
      if (target && S.nail) {
        var dd = Math.hypot(S.nail.x - target.x, S.nail.y - target.y);
        if (dd <= Math.max(30, g.R * 0.42)) lockNail();
        else { S.nail.drag = false; toast('접점 B에 닿지 않았어요'); SFX.play('tick'); }
      }
    }
  }

  /* 터치 취소·시스템 제스처(스크롤·알림창 등)로 pointerup이 대신 오면 손을 뗀 것이 아니므로
     수선·못을 확정하지 않고 끌기만 놓는다. 종전에는 pointercancel이 pointerUp에 묶여 있어
     수직에 가깝게 끌던 중 취소돼도 수선이 잠기거나 못이 박혔다. */
  function pointerCancel(e) {
    if (!drag) return;
    if (e && drag.id !== undefined && e.pointerId !== undefined && e.pointerId !== drag.id) return;
    var d = drag; drag = null;
    releaseCapture(d.id);
    if (S && d.kind === 'nail' && S.nail) S.nail.drag = false;
  }

  /* 화면 전환 단축키(Enter·Space)가 포커스된 버튼의 기본 클릭을 가로채지 않게 — 타이틀의 모드 카드·
     도움말·기록실, 인트로 '나가기', 클리어 '수업 리포트·홈', 일시정지 버튼은 기본 동작을 그대로 둔다 */
  function focusedControl(scope) {
    var a = document.activeElement;
    if (!a || a === document.body || a.offsetParent === null) return false;
    if (a.tagName !== 'BUTTON' && a.tagName !== 'A') return false;
    if (a.disabled) return false;
    if (scope && !scope.contains(a)) return false;
    return true;
  }

  /* 모달(도움말·일시정지)이 떠 있을 때 Tab 포커스가 그 안에서만 돌게 한다.
     예전에는 Tab이 뒤 화면의 HUD·타이틀 버튼으로 빠져나가 일시정지 중 포커스된 버튼을
     Enter·Space로 누르거나 도움말 뒤의 버튼이 눌렸다. */
  /* 모달 포커스 — 일시정지·도움말 창이 떠 있으면 배경을 inert로 잠그고(스크린리더·Tab이 뒤 화면으로
     새지 않게), inert를 지원하지 않는 브라우저는 focusin 가드가 창 밖 포커스를 되돌린다.
     창을 닫으면 열기 전 포커스로 돌아간다. 단, 플레이 화면 버튼으로 되돌리면 다음 Enter가 그 버튼을
     누르므로, 게임으로 돌아올 때는 포커스를 비워 Enter=발사로 돌린다. */
  var helpReturnFocus = null, pauseReturnFocus = null;
  function setInert(node, on) {
    if (node && 'inert' in node) { try { node.inert = !!on; } catch (e) {} }
  }
  /* 도움말은 .app 밖(body)에 있다 — .app 전체를 잠근다. 일시정지 창은 .screen[data-screen="play"] 안에
     있어 형제(.play-shell)만 잠근다(창 자신은 잠그지 않는다). */
  function syncModalLock() {
    var helpOn = !!(el.help && el.help.classList.contains('on'));
    var pauseOn = !!(screen === 'play' && S && S.paused);
    setInert(el.app, helpOn);
    setInert(el.play_shell, pauseOn);
  }
  function restoreFocus(elm) {
    /* offsetParent는 position:fixed 요소에서 null이라 getClientRects로 실제 표시를 판단한다 */
    if (elm && elm !== document.body && document.contains(elm) && elm.getClientRects && elm.getClientRects().length) {
      try { elm.focus({ preventScroll: true }); } catch (e) {}
    }
  }
  function restoreFocusToGame(elm) {
    if (screen === 'play' && elm && elm.closest && elm.closest('.screen[data-screen="play"]')) {
      var ae = document.activeElement;
      if (ae && ae !== document.body && ae.blur) { try { ae.blur(); } catch (e) {} }
      return;
    }
    restoreFocus(elm);
  }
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
  /* 도움말 본문이 카드 높이를 넘치면 아래쪽을 흐리게 가리고 '아래로 스크롤해 더 보기' 안내를 보여 준다 */
  function syncHelpMore() {
    if (!el.help || !el.help.classList.contains('on')) return;
    var hb = el.help.querySelector('.help-body'), hint = el.help.querySelector('.help-more'), card = el.help.querySelector('.help-card');
    if (!hb || !hint || !card) return;
    var more = hb.scrollHeight - hb.clientHeight - hb.scrollTop > 4;
    hint.hidden = !more;
    card.classList.toggle('more', more);
  }
  function openHelp() {
    if (!el.help) return;
    helpReturnFocus = document.activeElement;
    el.help.classList.add('on');
    syncModalLock();
    try { if (el.btn_help_close) el.btn_help_close.focus({ preventScroll: true }); } catch (e) {}
    syncHelpMore();
    requestAnimationFrame(syncHelpMore);
  }
  function closeHelp() {
    if (!el.help || !el.help.classList.contains('on')) return;
    el.help.classList.remove('on');
    syncModalLock();
    try { if (document.activeElement && el.help.contains(document.activeElement)) document.activeElement.blur(); } catch (e) {}
    restoreFocusToGame(helpReturnFocus); helpReturnFocus = null;
  }

  function bindInput() {
    var wrap = el.wrap;
    wrap.addEventListener('pointerdown', function (e) { e.preventDefault(); pointerDown(e); });
    wrap.addEventListener('contextmenu', function (e) { e.preventDefault(); });   /* 길게 눌러도 메뉴·우클릭 판정 없음 */
    /* 캡처를 뺄겼거나 잃어도 끌기 상태가 남지 않게 — pointercancel 없이 캡처만 풀리면
       drag가 참으로 남아 다음 손가락·클릭의 pointerdown을 전부 무시해 판이 잠겼다 */
    wrap.addEventListener('lostpointercapture', function (e) {
      if (!drag) return;
      if (e && drag.id !== undefined && e.pointerId !== undefined && e.pointerId !== drag.id) return;
      var d = drag; drag = null;
      if (S && d.kind === 'nail' && S.nail) S.nail.drag = false;
    });
    window.addEventListener('pointermove', pointerMove);
    window.addEventListener('pointerup', pointerUp);
    window.addEventListener('pointercancel', pointerCancel);
    if (el.chips) {
      el.chips.addEventListener('contextmenu', function (e) { e.preventDefault(); });   /* 보기 칩 길게 누르기 메뉴 차단 */
      el.chips.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-i]') : null;
        if (b) { SFX.unlock(); chooseChip(parseInt(b.getAttribute('data-i'), 10)); }
      });
    }
    document.addEventListener('keydown', function (e) {
      var k = e.key, lk = k.toLowerCase();
      /* 도움말이 열려 있으면 Tab은 도움말 안에서만 돌고, Esc·Enter·Space는 닫기만 한다. 게임 키·뒤 버튼은 먹지 않는다.
         닫기 버튼에 포커스가 있을 때의 Enter·Space는 버튼 기본 클릭에 양보한다 */
      if (el.help && el.help.classList.contains('on')) {
        if (k === 'Tab') { trapTab(el.help, e); return; }
        if (lk === 'm' && !e.ctrlKey && !e.metaKey) { toggleSound(); return; }
        var aeH = document.activeElement;
        var onHelpBtn = !!(aeH && (aeH.tagName === 'BUTTON' || aeH.tagName === 'A') && el.help.contains(aeH));
        if (k === 'Escape') { e.preventDefault(); closeHelp(); }
        else if ((k === 'Enter' || k === ' ' || k === 'Spacebar') && !onHelpBtn) { e.preventDefault(); closeHelp(); }
        else if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'PageDown' || k === 'PageUp') {
          var hb = el.help.querySelector('.help-body');
          if (hb) {
            e.preventDefault();
            var step = Math.max(48, Math.round(hb.clientHeight * 0.82));
            var top = k === 'ArrowDown' ? 40 : (k === 'ArrowUp' ? -40 : (k === 'PageDown' ? step : -step));
            hb.scrollTop = Math.max(0, hb.scrollTop + top);
          }
        }
        return;
      }
      if (lk === 'm' && !e.ctrlKey && !e.metaKey) { toggleSound(); return; }
      if (k === 'Escape') {
        if (screen === 'play') { if (S && S.paused) closePause(); else openPause(); return; }
        if (screen === 'intro' || screen === 'records') { show('title'); return; }
        return;
      }
      /* Enter·Space를 누르고 있으면(e.repeat) 다음 화면·다음 문항에 반복 키가 들어가지 않게 */
      if (e.repeat && (k === 'Enter' || k === ' ' || k === 'Spacebar')) { e.preventDefault(); return; }
      /* 일시정지 창이 열려 있으면 Tab은 창 안에서만 돈다. 포커스된 창 안 버튼의 Enter·Space는 그 버튼에
         양보하고, 포커스가 버튼에 없을 때만 Enter·Space=계속하기. 예전에는 Tab이 HUD 버튼까지 빠져나가
         멈춘 판에서 Enter가 포커스된 '이 스테이지 다시' 대신 계속하기로 동작했다. */
      if (screen === 'play' && S && S.paused) {
        if (k === 'Tab') { trapTab(el.pause, e); return; }
        if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
          if (focusedControl(el.pause)) return;   /* 계속하기·다시·소리·나가기 버튼은 기본 클릭으로 */
          e.preventDefault(); closePause();
        }
        return;
      }
      /* Enter·Space 연타 가드 — 화면이 바뀌거나 새 문항이 빈 직후의 연타로
         다음 화면을 건너뛰거나 안 연 수선·못을 확정하지 않게. */
      /* 플레이 중 HUD 버튼(일시정지·홈 등)에 포커스가 있을 때 Enter/Space는 기본 클릭에 양보한다 */
      if (screen === 'play' && S && !S.paused && (k === 'Enter' || k === ' ' || k === 'Spacebar')) {
        var hudF = document.activeElement;
        if (hudF && hudF.closest && hudF.closest('.hud')) return;
      }
      if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
        if (now() - navAt < 420 || (screen === 'play' && now() - stepAt < 300)) { e.preventDefault(); return; }
      }
      if (screen === 'title' && k === 'Enter') {
        var aeT = document.activeElement;
        if (aeT && aeT.closest && aeT.closest('#diff-pick')) {
          /* 이미 고른 칩에 포커스가 있으면 출발, 아직 안 고른 칩이면 기본 클릭으로 단계만 바꾼다 */
          if (+aeT.getAttribute('data-level') !== tier) return;
        } else if (focusedControl()) {
          return;   /* 포커스된 버튼(모드 카드·도움말·기록실·출발 등)은 기본 클릭으로 실행 */
        }
        e.preventDefault(); SFX.unlock();
        openIntro(0);
        return;
      }
      if (screen === 'intro' && (k === 'Enter' || k === ' ' || k === 'Spacebar')) {
        if (focusedControl() && document.activeElement !== el.btn_intro_go) return;   /* ← 나가기 버튼은 기본 클릭으로 */
        e.preventDefault(); SFX.unlock();
        newRun('campaign', parseInt(el.btn_intro_go.dataset.idx, 10) || 0);
        return;
      }
      if (screen === 'clear' && (k === 'Enter' || k === ' ' || k === 'Spacebar')) {
        /* 클리어 화면에서도 Enter/Space로 주 버튼(다음 스테이지 · 수업 리포트) — 다른 포커스된 버튼은 기본 클릭으로 */
        if (focusedControl() && document.activeElement !== el.btn_clear_next) return;
        e.preventDefault(); SFX.unlock();
        if (el.btn_clear_next) el.btn_clear_next.click();
        return;
      }
      if (screen !== 'play' || !S || !S.round || S.sub.phase !== 'run') return;
      /* 배너·준비 시간·정답 공개 대기·판 종료 연출 중에는 게임 키를 받지 않는다 */
      if (inputBusy()) {
        if (k === 'Enter' || k === ' ' || k === 'Spacebar') e.preventDefault();
        return;
      }
      var r = S.round;
      if (r.type === 'reflect') {
        if (k === 'ArrowLeft') { e.preventDefault(); nudgeAngle(e.shiftKey ? -1 : -5); return; }
        if (k === 'ArrowRight') { e.preventDefault(); nudgeAngle(e.shiftKey ? 1 : 5); return; }
        if (k === 'Enter' || k === ' ') { e.preventDefault(); commitAngle(); return; }
      } else if (r.type === 'perp') {
        if (!S.sub.locked) {
          if (k === 'ArrowLeft') { e.preventDefault(); nudgePlumb(e.shiftKey ? -1 : -5); return; }
          if (k === 'ArrowRight') { e.preventDefault(); nudgePlumb(e.shiftKey ? 1 : 5); return; }
          if (k === 'Enter' || k === ' ') { e.preventDefault(); tryLockPerp(); return; }
        } else if (k >= '1' && k <= '9') {
          e.preventDefault(); chooseChip(parseInt(k, 10) - 1); return;
        }
      } else if (r.type === 'nail') {
        if (!S.sub.locked) {
          if (k === 'Enter' || k === ' ') { e.preventDefault(); tryPlaceNail(); return; }
        } else if (k >= '1' && k <= '9') {
          e.preventDefault(); chooseChip(parseInt(k, 10) - 1); return;
        }
      } else if (r.type === 'pick') {
        if (k >= '1' && k <= '9') { e.preventDefault(); chooseChip(parseInt(k, 10) - 1); return; }
      }
    });
    el.btn_help_close && el.btn_help_close.addEventListener('click', function () { closeHelp(); });
    el.btn_how && el.btn_how.addEventListener('click', function () { openHelp(); });
    if (el.help) {
      el.help.addEventListener('click', function (e) { if (e.target === el.help) closeHelp(); });
      var hb = el.help.querySelector('.help-body');
      if (hb) hb.addEventListener('scroll', syncHelpMore, { passive: true });
    }
    el.btn_sound && el.btn_sound.addEventListener('click', toggleSound);
    /* inert 미지원 환경 대비 — 모달 밖으로 포커스가 새면 창 안으로 되돌린다 */
    document.addEventListener('focusin', function (e) {
      if (!e || !e.target) return;
      if (el.help && el.help.classList.contains('on')) {
        if (!el.help.contains(e.target)) { try { if (el.btn_help_close) el.btn_help_close.focus({ preventScroll: true }); } catch (er) {} }
        return;
      }
      if (screen === 'play' && S && S.paused && el.pause && !el.pause.contains(e.target)) {
        try { if (el.btn_resume) el.btn_resume.focus({ preventScroll: true }); } catch (er2) {}
      }
    });
  }

  function toggleSound() {
    var on = SFX.toggle();
    if (el.btn_sound) el.btn_sound.textContent = on ? '🔊' : '🔇';
    if (el.btn_pause_sound) el.btn_pause_sound.textContent = on ? '소리 끄기' : '소리 켜기';
    if (on && screen === 'play' && S && !S.paused) SFX.startBgm();
    toast(on ? '소리 켜짐' : '소리 꺼짐');
  }

  /* ------------------------------------------------------------------ 루프 */
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    if (screen === 'play' && S && ctx) {
      if (S.phase === 'run' && !S.paused) update(dt);
      render();
      syncTimer();
      syncHudLight();
    } else if (screen === 'title' && tctx && el.cv_title) {
      if (!el.cv_title._w) sizeTitle();
      var w = el.cv_title._w || 320, h = el.cv_title._h || 320;
      A.drawTitle(tctx, w, h, ts / 1000);
    }
  }

  var hudTick = 0;
  function syncHudLight() {
    hudTick++;
    if (hudTick % 8 !== 0 || !S) return;
    if (el.hud_time) {
      if (mode === 'timeattack') {
        var left = Math.max(0, 60 - S.limitT);
        el.hud_time.textContent = Math.ceil(left) + '초';
        el.hud_time.classList.toggle('hot', left < 11);
      } else {
        el.hud_time.textContent = Math.ceil(Math.max(0, S.timeLeft)) + '초';
        el.hud_time.classList.toggle('hot', S.timeLeft < 3.2);
      }
    }
    syncHud();
    syncSide();
  }

  /* ------------------------------------------------------------------ 부트 */
  function boot() {
    loadSave();
    /* 난이도 칩 — 클릭·키보드(←→ / Home / End) 둘 다 지원 */
    el.diff_btns = [].slice.call(document.querySelectorAll('#diff-pick .dp-chip'));
    el.diff_btns.forEach(function (b, i) {
      b.addEventListener('click', function () {
        SFX.unlock(); setTier(+b.getAttribute('data-level'));
        b.blur();   /* 마우스로 고른 뒤에도 Enter로 바로 출발할 수 있게 포커스를 돌려준다 */
      });
      b.addEventListener('keydown', function (e) {
        var j = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % el.diff_btns.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i + el.diff_btns.length - 1) % el.diff_btns.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = el.diff_btns.length - 1;
        if (j >= 0) {
          e.preventDefault();
          setTier(+el.diff_btns[j].getAttribute('data-level'));
          el.diff_btns[j].focus();
        }
      });
    });
    refreshTierUI();
    paintTitle();
    bindInput();
    A.load(function () {});

    /* 버튼 클릭 효과음 — 자체 효과음이 있는 버튼(보기 칩·발사·일시정지·소리·클리어 이동)은 건너뛴다 */
    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!b) return;
      if (b.closest('#chips') || b.id === 'btn-confirm' || b.id === 'btn-pause' || b.id === 'btn-home' ||
        b.id === 'btn-sound' || b.id === 'btn-pause-sound' || b.id === 'btn-clear-next' || b.id === 'btn-clear-report') return;
      SFX.unlock();
      SFX.play('click');
    });

    el.btn_start.addEventListener('click', function () {
      SFX.unlock();
      openIntro(0);
    });
    el.btn_continue.addEventListener('click', function () {
      SFX.unlock();
      openIntro(startIdx());
    });
    el.btn_timeattack.addEventListener('click', function () { SFX.unlock(); newRun('timeattack', 0); });
    el.btn_endless.addEventListener('click', function () { SFX.unlock(); newRun('endless', 0); });
    el.btn_challenge.addEventListener('click', function () { SFX.unlock(); newRun('challenge', 0); });
    el.btn_records.addEventListener('click', function () { SFX.unlock(); openRecords(); });
    el.btn_records_back.addEventListener('click', function () { show('title'); });
    el.btn_records_campaign.addEventListener('click', function () { SFX.unlock(); openIntro(0); });
    el.btn_records_ta.addEventListener('click', function () { SFX.unlock(); newRun('timeattack', 0); });
    el.btn_records_clear.addEventListener('click', function () {
      if (!window.confirm('이 기기의 기록(최고 점수·진행·이어하기·오개념·난이도 선택)을 모두 지울까요?')) return;
      if (!window.ArcadeSave.reset(KEY)) { toast('⚠ 기록을 지우지 못했어요 — 브라우저 저장 설정을 확인해 주세요'); return; }
      loadSave(); refreshTierUI(); paintTitle(); openRecords();
      toast('이 기기의 기록을 지웠어요');
    });
    el.btn_reset.addEventListener('click', function () {
      if (!window.confirm('이 기기의 기록(최고 점수·진행·이어하기·오개념·난이도 선택)을 모두 지울까요?')) return;
      if (!window.ArcadeSave.reset(KEY)) { toast('⚠ 기록을 지우지 못했어요 — 브라우저 저장 설정을 확인해 주세요'); return; }
      loadSave(); refreshTierUI(); paintTitle();
      toast('이 기기의 기록을 지웠어요');
    });
    el.btn_intro_back.addEventListener('click', function () { show('title'); });
    el.btn_intro_go.addEventListener('click', function () {
      var i = parseInt(el.btn_intro_go.dataset.idx, 10) || 0;
      newRun('campaign', i);
    });
    el.btn_home.addEventListener('click', openPause);
    el.btn_pause.addEventListener('click', openPause);
    if (el.btn_confirm) el.btn_confirm.addEventListener('click', function () { SFX.unlock(); commitAngle(); });
    el.btn_resume.addEventListener('click', closePause);
    el.btn_pause_restart.addEventListener('click', restartStage);
    el.btn_pause_sound.addEventListener('click', toggleSound);
    el.btn_pause_exit.addEventListener('click', exitToTitle);
    el.pause.addEventListener('click', function (e) { if (e.target === el.pause) closePause(); });

    el.btn_clear_next.addEventListener('click', function () {
      var on = document.querySelector('.screen.on');
      if (on && on.dataset.screen !== 'clear') return;
      SFX.unlock(); SFX.play('click');
      if (el.btn_clear_next.dataset.last === '1') {
        writeFinalBest(); renderReport(); show('report');
      } else {
        mode = 'campaign';
        /* R8: 스테이지가 바뀌는 순간부터 다음 구간의 시간을 재고, 앞 구간 누적은 priorMs로
           이어받는다 — 클리어 화면을 읽는 동안의 시간이 '걸린 시간'에 섞이지 않게 */
        run.priorMs = clampInt(save.elapsedLv[lvKey()], ELAPSED_CAP);
        run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0;
        startStage(S.stageIdx + 1);
      }
    });
    el.btn_clear_report.addEventListener('click', function () {
      SFX.unlock(); SFX.play('click');
      writeFinalBest(); renderReport(); show('report');
    });
    el.btn_clear_home.addEventListener('click', function () { flushMisses(); window.location.href = '../'; });
    el.btn_report_again.addEventListener('click', function () {
      /* 끝난 모드를 그대로 다시 — 수업 모드는 이어서 할 스테이지의 인트로부터, 나머지는 바로 */
      var mm = (run && run.mode) || 'campaign';
      SFX.unlock();
      if (mm === 'campaign') openIntro(0);
      else newRun(mm, 0);
    });
    el.btn_report_stage.addEventListener('click', function () { paintTitle(); show('title'); });
    el.btn_report_home.addEventListener('click', function () { flushMisses(); window.location.href = '../'; });
    if (el.btn_sound) el.btn_sound.textContent = SFX.enabled() ? '🔊' : '🔇';

    /* 화면 회전·창 크기 변경 직후 캔버스 크기를 몇 프레임에 걸쳐 다시 맞춘다 */
    window.addEventListener('resize', function () {
      if (screen === 'play') relayoutSoon();
      else if (screen === 'title') { sizeTitle(); requestAnimationFrame(sizeTitle); }
      else sizeTitle();
      syncHelpMore();
    });
    window.addEventListener('orientationchange', function () {
      setTimeout(function () {
        if (screen === 'play') relayoutSoon();
        else if (screen === 'title') sizeTitle();
      }, 180);
    });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', function () {
        if (screen === 'play') relayoutSoon();
        else if (screen === 'title') sizeTitle();
      });
    }
    /* 전체 화면 캔버스는 cabinet의 남은 높이를 그대로 쓰므로, HUD·프롬프트·하단 조작
       줄의 높이가 바뀌면(안내 문장 줄 수, 보기 칩 등장, 하트 수) 그 즉시 캔버스를 다시
       맞춘다 — 안 맞추면 캔버스가 칩 줄 위를 덮거나 아래에 빈틈이 생긴다. */
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () {
        if (screen !== 'play') return;
        if (ro._q) return;
        ro._q = requestAnimationFrame(function () {
          ro._q = 0;
          if (screen === 'play') layout();
        });
      });
      [document.querySelector('.hud'), document.querySelector('.play-head'),
        document.querySelector('.controls'), el.cabinet].forEach(function (n) { if (n) ro.observe(n); });
    }
    document.addEventListener('visibilitychange', function () {
      lastTs = 0;
      if (document.hidden && screen === 'play' && S && S.phase === 'run' && !S.paused) openPause();
    });
    /* 새로고침·창 닫기·다른 주소로 이동할 때도 아직 세이브에 넣지 않은 오개념은 남긴다 */
    window.addEventListener('pagehide', function () { if (run) flushMisses(); });

    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------- 테스트·검수용 상태 훅 */
  var api = {
    snap: function () {
      if (!S) return { screen: screen, tier: tier, save: save };
      return {
        screen: screen, mode: mode, tier: tier, stage: S.stageIdx, round: S.roundIdx, roundId: S.round ? S.round.id : null,
        type: S.round ? S.round.type : '', scene: S.round ? S.round.scene.kind : '',
        q: S.round ? S.round.q : '', target: S.target, ang: +(+S.ang).toFixed(2), tol: S.tol,
        geomTarget: S.hinge ? +S.hinge.target.toFixed(2) : null,
        locked: S.sub.locked, phase: S.sub.phase, wrongs: S.sub.wrongs, solved: S.sub.solved,
        lock: !!S.sub.lock, revealT: +(S.sub.revealT || 0).toFixed(2), timedOut: !!S.sub.timedOut,
        reveal: S.sub.reveal, solvedCount: S.solved, totalRounds: S.totalRounds, score: S.score,
        correct: S.stageStats.correct, attempts: S.stageStats.attempts, firstTry: S.stageStats.firstTry,
        newBest: run ? !!run.newBest : false, runMode: run ? run.mode : null,
        combo: S.combo, energy: S.energy, maxEnergy: S.maxEnergy, timeLeft: +S.timeLeft.toFixed(2),
        clock: S.clock, paused: S.paused, plumb: S.plumb, chips: S.round && S.round.choices ? S.round.choices.map(function (c) { return c.t; }) : [],
        boss: S.boss ? { hp: S.boss.hp, max: S.boss.max } : null,
        view: { w: view.w, h: view.h, full: !!view.full }
      };
    },
    state: function () { return S; },
    run: function () { return run; },
    answer: function () {
      if (!S || !S.round || S.sub.phase !== 'run' || inputBusy()) return 'no-step';
      var r = S.round;
      if (r.type === 'reflect') { S.ang = S.target; commitAngle(); return 'reflect-' + S.target; }
      if (r.type === 'perp') { if (!S.sub.locked) lockPerp(); chooseChip(r.answer); return 'perp'; }
      if (r.type === 'nail') { if (!S.sub.locked) lockNail(); chooseChip(r.answer); return 'nail'; }
      if (r.type === 'pick') { chooseChip(r.answer); return 'pick'; }
      return 'none';
    },
    wrong: function () {
      if (!S || !S.round || S.sub.phase !== 'run' || inputBusy()) return 'no-step';
      var r = S.round;
      if (r.type === 'reflect') {
        var w = (r.target > 90) ? r.target - 20 : r.target + 20;
        S.ang = clamp(w, 1, 179); commitAngle(); return 'wrong-' + S.ang;
      }
      if (r.type === 'perp') { if (!S.sub.locked) lockPerp(); }
      if (r.type === 'nail') { if (!S.sub.locked) lockNail(); }
      for (var i = 0; i < r.choices.length; i++) if (i !== r.answer) { chooseChip(i); return 'wrong-' + i; }
      return 'none';
    },
    lock: function () {
      if (!S || !S.round || inputBusy()) return;
      if (S.round.type === 'perp') { S.plumb = 0; lockPerp(); }
      else if (S.round.type === 'nail') lockNail();
    },
    start: function (m, idx) { newRun(m || 'campaign', idx || 0); return mode; },
    setTier: function (n, quiet) { setTier(n, quiet !== false); return tier; },
    tierInfo: function () { return tierInfo(); },
    stageList: function () { return stageList().map(function (st) { return { name: st.name, rounds: st.rounds.length }; }); },
    totalRounds: function () { return tierTotal(); },
    setAng: function (d) { if (S) S.ang = clamp(+d, 0, 180); return S ? S.ang : null; },
    commit: function () { commitAngle(); },
    choose: function (i) { chooseChip(i); },
    tapEl: function (sel) { var b = document.querySelector(sel); if (b) b.click(); },
    labels: function () { return A.labels(); },
    geom: function () {
      if (!S || !S.geom) return null;
      var g = S.geom;
      return { cx: g.cx, cy: g.cy, R: g.R, pts: g.pts, strip: g.V.strip, area: g.area, hinge: S.hinge || null };
    },
    view: function () { return { w: view.w, h: view.h }; },
    elapsed: function () { return elapsed(); },
    /* 검수용 — rAF 없이 게임 시간만 진행(배너·준비 시간 건너기) */
    tick: function (n) { for (var i = 0; i < (n || 1); i++) { if (S && S.phase === 'run' && !S.paused) update(0.016); } if (S) { syncTimer(); syncConfirm(); } return S ? +S.timeLeft.toFixed(2) : 0; }
  };
  /* 개발·검증용 최소 핸들 (로컬·file: 환경 한정 + ?dev=1) — 라이브에서는 노출하지 않는다 */
  var isLocal = false;
  try { isLocal = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) || window.location.protocol === 'file:'; } catch (e) {}
  if (isLocal && /[?&]dev=1(?:&|$)/.test(window.location.search)) window.__arcade6 = api;

  function startFromQuery() {
    var m = '', lvq = 0, stq = 0;
    try {
      var q = new URLSearchParams(window.location.search);
      m = (q.get('mode') || '').toLowerCase();
      lvq = parseInt(q.get('level') || '0', 10) || 0;
      stq = parseInt(q.get('stage') || '0', 10) || 0;
    } catch (e) { m = ''; lvq = 0; stq = 0; }
    if (lvq === 1 || lvq === 2) setTier(lvq, true);
    if (m === 'ta' || m === 'timeattack') newRun('timeattack', 0);
    else if (m === 'endless') newRun('endless', 0);
    else if (m === 'challenge') newRun('challenge', 0);
    else if ((m === 'stage' || m === 'campaign' || !m) && stq >= 1 && stq <= stageList().length) newRun('campaign', stq - 1);
  }
  function bootAll() { boot(); startFromQuery(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAll);
  else bootAll();
})();
