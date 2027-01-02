/* ==========================================================================
   arcade/g3/unit3-quadeq/js/engine.js — 「근의 게이트 러너 · 판별 신호등」 엔진
   중3 수학 Ⅲ단원 · 이차방정식
   · 해 러너 판정   : 게이트의 이차방정식에 대입해 0이 되는 값만 게이트로 보낸다
   · 판별 신호등    : 초록(2문) · 노랑(1문) · 빨강(0문) — ⑤에서는 문 개수를 먼저 고른다
   · 근의 공식 레버 : ④에서 레버를 당겨 공식 차선을 열고 값을 완성한 카드를 보낸다
   · 모드: 수업(캠페인 5스테이지 16문항) · 60초 타임어택 · 무한 · 챌린지 · 기록실
   · 난이도: 타이틀에서 1단계(쉬움, 기본) / 2단계(도전, 기존) 잠금 없이 선택(.dp-chip)
   ========================================================================== */
(function () {
  'use strict';

  var D = window.QUAD, A = window.ArtQ, SFX = window.SFXQ;
  var KEY = 'arcade.g3.3.quad-gate.save';
  var SAVE_VERSION = 2;

  function $(id) { return document.getElementById(id); }
  var el = {};
  ['cv-title', 'btn-start', 'btn-continue', 'btn-timeattack', 'btn-endless', 'btn-challenge', 'btn-records',
    'title-best', 'btn-reset', 'btn-sound', 'btn-how', 'btn-intro-back', 'intro-step', 'intro-dots',
    'intro-badge', 'intro-name', 'intro-concept', 'intro-text', 'intro-tip', 'intro-rounds', 'btn-intro-go',
    'cv', 'wrap', 'cabinet', 'prompt', 'timerbar', 'timerfill', 'hud-badge', 'hud-name', 'hud-dots', 'hud-time',
    'res-kills', 'res-combo', 'pill-combo', 'hud-energy', 'hud-score', 'feed',
    'side-guide-stage', 'side-guide', 'side-progress', 'side-run', 'side-concept', 'side-codes',
    'clear-badge', 'clear-title', 'clear-conc', 'clear-rows', 'btn-clear-next', 'btn-clear-report',
    'btn-clear-home', 'combo-pop', 'toast', 'help', 'btn-help-close', 'btn-home', 'btn-pause',
    'confirm-bar', 'btn-confirm',
    'chips', 'padhint', 'stage-banner', 'pause', 'pause-stage', 'pause-score', 'pause-rows',
    'btn-resume', 'btn-pause-restart', 'btn-pause-sound', 'btn-pause-exit',
    'report-mount', 'report-cert', 'report-best', 'record-ribbon', 'btn-report-again', 'btn-report-stage',
    'btn-report-home', 'records-mount', 'btn-records-back', 'btn-records-campaign', 'btn-records-ta',
    'btn-records-clear', 'diff-pick', 'diff-note', 'hud-lv', 'help-level', 'fact-count', 'play-head'].forEach(function (k) { el[k.replace(/-/g, '_')] = $(k); });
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
  var view = { w: 360, h: 620, dpr: 1, tall: true };
  var B = { x: 0, y: 0, w: 360, h: 620 };
  var lastTs = 0;
  /* 일시정지 중에 불리면 재개 때로 미룰 마무리 처리(정답 공개·확정) */
  var pauseQ = [];
  function deferIfPaused(fn) {
    if (S && S.paused) pauseQ.push(fn); else fn();
  }

  /* ------------------------------------------------------------------ save
     1단계(쉬움)와 2단계(도전)는 진행·최고 기록을 따로 쌓는다 — 1단계에서
     깬 스테이지가 2단계 이어하기로 넘어오지 않게. 오개념·타임어택 등 공통 기록은 하나.
     예전 세이브(v1: stage·cleared·best·stageBest)는 골라 둔 단계의 기록으로 옮긴다. */
  function defaultSave() {
    return {
      version: SAVE_VERSION, tier: 1, tierPicked: false,
      stage: 0, cleared: false, best: {},   /* 하위 호환 요약 — 난이도별 값에서 syncSummary()가 다시 계산한다 */
      stageLv: { 1: 0, 2: 0 }, clearedLv: { 1: false, 2: false },
      bestLv: { 1: {}, 2: {} }, stageBestLv: { 1: {}, 2: {} },
      /* R8: 단계별 누적 걸린 시간(ms) — 이어하기로 돌아와도 '걸린 시간'이 이어진다 */
      elapsedLv: { 1: 0, 2: 0 },
      plays: 0, ta: {}, endless: {}, challenge: {}, misses: {}, updatedAt: ''
    };
  }
  /* 하위 호환 요약값 — 중3 허브(hub.js)와 옛 기록이 읽는 최상위 stage·cleared·best를
     난이도별 값(stageLv·clearedLv·bestLv)에서 항상 다시 계산해 채운다(예전에는 stageLv만 써서
     허브가 이 단원을 '시작 전'으로 봤다). 진행도는 두 단계 중 최대, 클리어는 둘 중 하나라도 true,
     best는 score가 더 높은 객체. */
  function syncSummary() {
    var n = D.STAGES.length;
    var s1 = Math.max(0, Math.min(n, parseInt(save.stageLv && save.stageLv['1'], 10) || 0));
    var s2 = Math.max(0, Math.min(n, parseInt(save.stageLv && save.stageLv['2'], 10) || 0));
    save.stage = Math.max(s1, s2);
    save.cleared = !!(save.clearedLv && (save.clearedLv['1'] === true || save.clearedLv['2'] === true));
    var b1 = (save.bestLv && save.bestLv['1']) || {}, b2 = (save.bestLv && save.bestLv['2']) || {};
    var top = numOf(b2.score, SCORE_CAP) > numOf(b1.score, SCORE_CAP) ? b2 : b1;
    save.best = numOf(top.score, SCORE_CAP)
      ? { score: numOf(top.score, SCORE_CAP), grade: cleanGrade(top.grade), accuracy: Math.min(1, (typeof top.accuracy === 'number' && isFinite(top.accuracy)) ? top.accuracy : 0) }
      : {};
  }
  function lvKey() { return tier === 2 ? '2' : '1'; }
  function progStage() { return Math.max(0, Math.min(D.STAGES.length, parseInt(save.stageLv[lvKey()], 10) || 0)); }
  function progCleared() { return !!save.clearedLv[lvKey()]; }
  function curBest() { return save.bestLv[lvKey()] || {}; }
  function curStageBest() { return save.stageBestLv[lvKey()] || {}; }
  /* 이어서 시작할 스테이지 — 다 돌았으면 첫 스테이지 */
  function startIdx() { var p = progStage(); return p >= stageList().length ? 0 : p; }
  /* 손상·구버전 저장값 방어 — 배열·null·문자열·숫자가 들어와도 읽는 쪽(기록실·리포트)이
     깨지지 않게 모양을 맞춘다. 예전에는 updatedAt이 숫자면 기록실이 slice에서 멈췄다. */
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
  /* R8: 손상 저장값 상한 — 1e15·'9e99' 같은 점수·문항 수·판 수·시간이 그대로 화면에
     찍히던 것. 정상 플레이(최고 ~수천 점·타임어택 ~20문항)는 닿지 않는 선에서 자른다 */
  var SCORE_CAP = 9999999, SOLVED_CAP = 9999, PLAYS_CAP = 99999, MISS_CAP = 9999, ELAPSED_CAP = 21600000;
  function clampInt(v, cap) { return Math.floor(numOf(v, cap)); }
  /* 숫자로 읽히는 값(숫자·숫자 문자열)만 남긴다 — true·배열·객체가 숫자로 둔갑하지 않게.
     거대 수(1e15)·소수·음수는 상한·0으로 다진다(자정 R5 — 손상 저장값의 1e15점·1e12문항이 기록실에 그대로 찍혔다) */
  function numOf(v, cap) {
    var max = cap === undefined ? SOLVED_CAP : cap;
    if (typeof v === 'number') return (isFinite(v) && v > 0) ? Math.min(max, Math.floor(v)) : 0;
    if (typeof v === 'string') {
      if (!/^\d+$/.test(v.trim())) return 0;
      var n = parseInt(v.trim(), 10);
      return (isFinite(n) && n > 0) ? Math.min(max, n) : 0;
    }
    return 0;
  }
  /* 스테이지 진행도(0~5) — 배열·true·문자열 잡값이 숫자로 읽히지 않게 숫자·숫자 문자열만 */
  function lvlOf(v) {
    var n = (typeof v === 'number') ? v : (typeof v === 'string' && /^\d+$/.test(v.trim()) ? parseInt(v.trim(), 10) : NaN);
    if (!isFinite(n)) return 0;
    return Math.max(0, Math.min(D.STAGES.length, Math.floor(n)));
  }
  function strOf(v) { return typeof v === 'string' ? v : ''; }
  /* 등급은 실제로 나오는 S/A/B/C만 — 손상 저장값의 HTML·문자가 등급 자리에 찍히지 않게 */
  function cleanGradeOpt(g) { return (g === 'S' || g === 'A' || g === 'B' || g === 'C') ? g : ''; }
  function cleanGrade(g) { return cleanGradeOpt(g) || '-'; }
  function cleanAcc(v) { return (typeof v === 'number' && isFinite(v)) ? Math.max(0, Math.min(1, v)) : 0; }
  /* 숫자로 읽히는 진짜 값인가 — '9e99'·-5·true 같은 잡값은 0으로 둔갑시키지 않는다(0점 기록으로 오인 방지) */
  function numOk(v) {
    if (typeof v === 'number') return isFinite(v) && v >= 0;
    return typeof v === 'string' && /^\d+$/.test(v.trim());
  }
  /* R9: 타임어택·무한·챌린지 기록 정제 — 아는 칸(score·solved·accuracy·grade)만 자기 키로 옮긴다.
     0점으로 끝난 타임어택·무한도 첫 기록으로 남으므로(own 'score' 또는 'solved' 키 존재)
     점수 0 기록을 빈 기록({})으로 버리지 않는다. 0점 기록에는 등급이 없다(grade 없음). */
  function cleanStat(v, kind) {
    var o = plainObj(v);
    if (!o) return {};
    var hasScore = own(o, 'score') && numOk(o.score), hasSolved = own(o, 'solved') && numOk(o.solved);
    var sc = hasScore ? numOf(o.score, SCORE_CAP) : 0;
    var sv = hasSolved ? numOf(o.solved, SOLVED_CAP) : 0;
    if (kind === 'challenge') {
      if (sc <= 0 && sv <= 0) return {};
      return { score: sc, solved: sv };
    }
    if (!hasScore && !hasSolved) return {};
    var out = { score: sc, solved: sv };
    if (kind === 'timeattack') out.accuracy = own(o, 'accuracy') ? cleanAcc(o.accuracy) : 0;
    if (own(o, 'grade')) {
      var g = cleanGradeOpt(o.grade);
      if (g && sc > 0) out.grade = g;
    }
    return out;
  }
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
    var acc = (own(o, 'accuracy') && typeof o.accuracy === 'number' && isFinite(o.accuracy)) ? Math.max(0, Math.min(1, o.accuracy)) : 0;
    var sc = numOf(own(o, 'score') ? o.score : 0, SCORE_CAP);
    /* R8: 점수가 없으면 빈 기록({})으로 둔다 — 예전에는 {score:0,grade:'-',accuracy:0,tier:1}을 남겨
       정상 저장과 매번 달라져 재저장(updatedAt 갱신)이 반복됐다 */
    if (sc <= 0) return {};
    /* 점수 0에 등급만 'S'인 손상 저장값이 기록실에 '0점 S'로 찍히지 않게 — 점수가 있을 때만 등급 */
    return { score: sc, grade: cleanGrade(own(o, 'grade') ? o.grade : ''), accuracy: acc, tier: own(o, 'tier') && o.tier === 2 ? 2 : 1 };
  }
  function stageBestMap(v) {
    var out = {}, o = plainObj(v);
    if (!o) return out;
    Object.keys(o).forEach(function (k) {
      if (!/^\d{1,2}$/.test(k) || !own(o, k)) return;
      var idx = parseInt(k, 10);
      if (idx >= D.STAGES.length) return;   /* 0..스테이지 수-1 만 */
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
      save.tierPicked = own(raw, 'tierPicked') && raw.tierPicked === true;
      save.tier = (save.tierPicked && own(raw, 'tier') && raw.tier === 2) ? 2 : 1;
      save.plays = clampInt(own(raw, 'plays') ? raw.plays : 0, PLAYS_CAP);
      save.ta = cleanStat(own(raw, 'ta') ? raw.ta : (own(raw, 'timeattack') ? raw.timeattack : null), 'timeattack');
      save.endless = cleanStat(own(raw, 'endless') ? raw.endless : null, 'endless');
      save.challenge = cleanStat(own(raw, 'challenge') ? raw.challenge : null, 'challenge');
      save.misses = missMap(own(raw, 'misses') ? raw.misses : null);
      /* R8: 단계별 누적 걸린 시간 — 0..6시간 정수만 */
      var elRaw = own(raw, 'elapsedLv') ? plainObj(raw.elapsedLv) : null;
      ['1', '2'].forEach(function (k) {
        save.elapsedLv[k] = elRaw ? clampInt(own(elRaw, k) ? elRaw[k] : 0, ELAPSED_CAP) : 0;
      });
      /* updatedAt은 기록실에서 날짜만 잘라 쓴다 — nowIso()와 같은 ISO 형식만 남긴다.
         '2026-12-27<script>…'처럼 날짜 뒤에 다른 글자가 붙은 값은 버린다 */
      save.updatedAt = (own(raw, 'updatedAt') && typeof raw.updatedAt === 'string' && raw.updatedAt.length <= 40 &&
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/.test(raw.updatedAt) &&
        isFinite(Date.parse(raw.updatedAt))) ? raw.updatedAt : '';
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
        var legStage = clampInt(own(raw, 'stage') ? raw.stage : 0, D.STAGES.length);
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
    /* 기본은 1단계(쉬움) — 타이틀에서 2단계를 직접 고른 기록(tierPicked)이 있을 때만 2단계로 기억한다. */
    tier = (save.tierPicked && save.tier === 2) ? 2 : 1;
    syncSummary();
    /* R8: 정제한 결과가 저장된 원본과 다르면(범위 밖 진행도·상한 넘은 점수·프로토타입 열쇠·낡은 형식)
       바로 다시 써 둔다 — 화면만 정리되고 저장·허브 요약에는 손상값이 남던 것.
       정상 저장은 키 순서와 무관하게 같으므로 다시 쓰지 않는다(updatedAt 유지) */
    if (rawStr !== null && (!rawStr || rawOrig === null || typeof rawOrig !== 'object' || Array.isArray(rawOrig) || stableStr(rawOrig) !== stableStr(save))) writeSave();
  }
  function writeSave() {
    save.version = SAVE_VERSION;
    save.tier = tier;
    syncSummary();                       /* 최상위 stage·cleared·best는 항상 두 단계 통합 요약값으로 */
    save.updatedAt = window.ArcadeSave.nowIso();
    window.ArcadeSave.write(KEY, save);
  }

  /* --------------------------------------------------- 난이도 1단계 / 2단계
     1단계(쉬움)는 data.js의 사본(STAGES_EASY, 15문항)과 개념 확인 생성 풀을 쓰고,
     제한 시간 1.5배, 도로 한 칸 더, 러너 출발 1.24배 느리게, 보스 3문항(HP 3)이다.
     2단계(도전)는 원본 STAGES(16문항)·생성 풀·제한 시간·보스 4문항 그대로(기존 난이도). */
  function tierInfo() { return D.tierInfo(tier); }
  function stageList() { return D.stagesFor ? D.stagesFor(tier) : D.STAGES; }
  function tierTotal() {
    var list = stageList(), n = 0;
    for (var i = 0; i < list.length; i++) n += list[i].rounds.length;
    return n;
  }
  function flyDur() { return tier === 1 ? 0.42 : 0.34; }   /* 러너가 게이트로 날아가는 시간 — 1단계는 1.24배 느리게 */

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
  /* 지금은 입력·클릭을 받을 수 없는 순간인가 — 일시정지·화면 전환, 스테이지 배너·스텝 준비
     시간(제한 시간이 흐르기 전), 도로 정지 연출 중에는 러너를 보내거나 게이트를 확정하지 않는다 */
  function inputBusy() {
    return !S || S.paused || S.phase !== 'run' || S.readyT > 0 || S.bannerT > 0 || S.lineOut;
  }
  function elapsed() {
    if (!run) return 0;
    var p = run.pauseStart ? now() - run.pauseStart : 0;
    /* R8: 이어하기로 돌아온 판은 앞서 깬 스테이지들의 누적 시간(priorMs)을 더한다 */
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
  function colorOfDoors(n) { return n >= 2 ? 'green' : (n === 1 ? 'amber' : 'red'); }

  /* --------------------------------------------------------------- 화면 전환 */
  var navAt = 0;
  function show(name) {
    screen = name;
    navAt = now();
    var list = document.querySelectorAll('.screen');
    for (var i = 0; i < list.length; i++) {
      list[i].classList.toggle('on', list[i].getAttribute('data-screen') === name);
    }
    document.body.classList.toggle('playing', name === 'play');
    if (name === 'play') layout();
    else document.body.classList.remove('fever');
    /* R6: 타이틀로 돌아올 때 미리보기 캔버스를 실제 상자 크기로 다시 잰다 — 플레이 레이아웃이
       숨은 타이틀의 상자 0을 320×320으로 읽어 굳힌 뒤 돌아오면 상자(440×440·338×96 등)와
       어긋나 그림이 찌그러지고 흐려졌다(sizeTitle이 0이면 아무것도 하지 않게 바꿈) */
    if (name === 'title') { sizeTitle(); requestAnimationFrame(function () { if (screen === 'title') sizeTitle(); }); }
    syncModalLock();   /* 화면을 옴기면 모달 배경 잠금도 다시 맞춘다 */
    /* 화면을 옮기면 이전 화면의 토스트가 남지 않게 */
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
    /* 숨은 화면에서는 상자가 0 — 320×320 기본값으로 굳히지 말고 그대로 둔다(보일 때 show('title')이 다시 잰다) */
    var w = Math.round(box.width), h = Math.round(box.height);
    if (!w || !h) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (A.setDpr) A.setDpr(dpr);
    el.cv_title.width = Math.round(w * dpr);
    el.cv_title.height = Math.round(h * dpr);
    tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    el.cv_title._w = w; el.cv_title._h = h;
  }

  function boardRect(w, h) {
    if (w / h > 1.12) return { x: w * 0.10, y: h * 0.045, w: w * 0.80, h: h * 0.912 };
    return { x: w * 0.030, y: h * 0.014, w: w * 0.94, h: h * 0.972 };
  }

  function layout() {
    if (!cv) return;
    var shell = document.querySelector('.play-shell');
    var hudEl = document.querySelector('.hud');
    var headEl = document.querySelector('.play-head');
    var ctlEl = document.querySelector('.controls');
    var cw = Math.max(300, el.cabinet.clientWidth || 360);
    var vw = window.innerWidth, vh = window.innerHeight;
    /* 모바일 풀블리드(2026-12-22): 600px 이하 세로 화면에서는 캔버스가 좌우 여백·흰 액자 없이
       화면 폭을 그대로 꽉 채우고, 높이는 cabinet의 남은 세로 공간을 모두 쓴다.
       종전 0.575 고정 비율은 360×640에서 폭 267px(75.8%)로 줄고 360×740·390×844
       에서도 좌우 여백과 액자 테두리가 남았다. park.css 풀블리드 규칙과 같은 기준.
       768 태블릿·PC 와이드(1280×720·1920×945)와 가로로 눕힌 휴대폰은 그대로 둔다. */
    var fullBleed = vw <= 600 && vh >= vw;
    var w, h, asp;
    if (fullBleed) {
      /* CSS(@media ≤600px 세로)에서 cabinet 패딩·화면 좌우 패딩이 0이므로
         cabinet의 client 크기가 곧 화면에 꽉 찬 캔버스 크기다 */
      w = Math.floor(el.cabinet.clientWidth || vw);
      var cabH = el.cabinet.clientHeight;
      if (!cabH || cabH < 120) {
        /* 아직 화면이 열리기 전(숨김 상태)이면 남은 높이로 어림한다 */
        var shFb = shell ? shell.clientHeight : 0;
        if (shFb < 200) shFb = vh - 20;
        var usedFb = (hudEl ? hudEl.offsetHeight : 44) + (headEl ? headEl.offsetHeight : 46) +
          (ctlEl ? ctlEl.offsetHeight : 18) + 26;
        cabH = Math.max(220, shFb - usedFb);
      }
      h = Math.floor(cabH);
      w = Math.max(240, w); h = Math.max(220, h);
      asp = w / h;
    } else {
      var shellH = shell ? shell.clientHeight : 0;
      if (shellH < 200) shellH = window.innerHeight - 20;
      var used = (hudEl ? hudEl.offsetHeight : 44) + (headEl ? headEl.offsetHeight : 46) +
        (ctlEl ? ctlEl.offsetHeight : 18) + 26;
      var ch = Math.max(200, shellH - used);
      /* 짧은 가로 화면(740×420·844×390 등)은 높이가 250~300px뿐이다 — 세로 비율(0.575)을 그대로
         쓰면 캔버스가 150px 폭으로 좁아지거나 최소 높이 300px에 걸려 확정 바를 덮었다.
         가로 폭을 살린 와이드 비율(최대 2.6)로 잡고, 최소 크기도 남은 높이 안으로 맞춘다. */
      var shortWide = (vw > vh * 1.25 && ch < 460);
      if (vw >= 1024) asp = clamp(cw / ch, 1.26, 1.72);
      else if (shortWide) asp = clamp(cw / Math.max(120, ch), 1.26, 2.6);
      else if (vw >= 768) asp = (cw / ch > 1.15) ? 1.40 : 0.82;
      else asp = 0.575;
      w = Math.min(cw, vw - 8); h = w / asp;
      if (h > ch) { h = ch; w = h * asp; }
      w = Math.max(shortWide ? 220 : 240, Math.round(w));
      h = Math.max(shortWide ? Math.min(ch, 240) : 300, Math.round(h));
    }
    el.wrap.style.width = w + 'px';
    el.wrap.style.height = h + 'px';
    el.wrap.style.maxWidth = '100%';

    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (A.setDpr) A.setDpr(dpr);
    var pxW = Math.round(w * dpr), pxH = Math.round(h * dpr);
    /* 크기가 그대로면 캔버스를 다시 잡지 않는다(다시 잡으면 캔버스가 지워져 한 프레임 깜빡임) */
    if (cv.width !== pxW) cv.width = pxW;
    if (cv.height !== pxH) cv.height = pxH;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view.w = w; view.h = h; view.dpr = dpr; view.tall = h > w * 1.08;
    B = boardRect(w, h);
    if (tctx) sizeTitle();
    if (S) refreshRects();
  }

  /* 현재 스텝의 레이아웃 사각형 */
  function curLayout() {
    var bb = B;
    if (S && S.boss) {
      var sh = clamp(B.h * 0.092, 26, 48);
      bb = { x: B.x, y: B.y + sh + 5, w: B.w, h: B.h - sh - 5 };
    }
    var L = A.layout(bb, view.tall, S && S.step ? (S.step.type || 'run') : 'run');
    L.board = bb;
    return L;
  }

  function refreshRects() {
    var L = curLayout();
    S.L = L;
    if (S.step && S.step.type === 'run') {
      var rects = A.cardRects(L.lanes, S.runners.length, view.tall);
      S.runners.forEach(function (r, i) { r.rect = rects[i] || { x: 0, y: 0, w: 1, h: 1 }; });
    }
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
      mode: m, startAt: now(), pauseMs: 0, pauseStart: 0, priorMs: prior, stages: [], misses: {},
      attempts: 0, correct: 0, firstTry: 0, total: 0, cleared: false, carry: 0, elapsedMs: 0, maxCombo: 0
    };
    save.plays = Math.min(PLAYS_CAP, (save.plays || 0) + 1);
    writeSave();
    startStage(si);
  }

  function startStage(idx) {
    var list = stageList();
    var st = list[clamp(idx, 0, list.length - 1)];
    var energy = tier === 1 ? 5 : 4;
    if (mode === 'endless') energy = tier === 1 ? 4 : 3;
    else if (mode === 'challenge') energy = 1;
    else if (mode === 'timeattack') energy = 0;

    S = {
      mode: mode,
      stageIdx: mode === 'campaign' ? clamp(idx, 0, list.length - 1) : 0,
      phase: 'run',
      paused: false,
      t: 0,
      roundIdx: 0,
      rounds: mode === 'campaign' ? st.rounds.slice() : [],
      round: null, step: null, stepIdx: 0,
      energy: energy, maxEnergy: Math.max(energy, 1),
      score: (mode === 'campaign' && run && run.carry) ? run.carry : 0,
      scoreBase: (mode === 'campaign' && run && run.carry) ? run.carry : 0,
      combo: 0, maxCombo: 0, feverT: 0,
      /* 이 스테이지에 들어올 때의 판 전체 최고 콤보 — '이 스테이지 다시'로 버린 시도의
         콤보가 판 최고 콤보(run.maxCombo)로 남지 않게 되돌릴 기준값 */
      runMaxBase: (mode === 'campaign' && run) ? (run.maxCombo || 0) : 0,
      solved: 0, asked: 0, totalRounds: mode === 'campaign' ? st.rounds.length : 0,
      shake: 0, flash: 0, flashColor: '#ffd166',
      sub: { phase: 'run', wrongs: 0, doneT: 0, closed: false },
      lineOut: false,
      stageStats: { attempts: 0, correct: 0, firstTry: 0, total: 0, misses: {} },
      timeLeft: 0, clock: 0, limitT: 0, readyT: 0, bannerT: 0, pendingAdvance: 0,
      hit: [], texts: [], sparks: [],
      runners: [], doorsNeeded: 0, doorsOpen: 0, doorAnim: [0, 0], doorFlash: 0,
      signalLit: null, signalPending: false, signalChosen: false,
      lever: 0, leverTarget: 0, formulaOn: false, formulaK: 0,
      seal: false, ghost: null, confirmFlash: 0,
      boss: mode === 'campaign' && st.boss ? { hp: st.rounds.length, max: st.rounds.length, hit: 0, line: energy, maxLine: Math.max(energy, 1) } : null,
      chipsSig: '', L: null, stageGuide: []
    };
    syncHud(); syncSide(); syncChips();
    layout();
    /* 이전 판의 일시정지 카드가 남아 새 판 입력을 막지 않게 */
    if (el.pause) el.pause.classList.remove('on');
    /* 피버 중 일시정지→다시 시작으로 새 판을 시작하면 S.feverT는 0인데 body.fever 테두리가 판 내내 남는다 */
    document.body.classList.remove('fever');
    show('play');
    if (mode === 'campaign') startRound(0);
    else nextGenerated();
    showBanner();
    /* 상태 칩·하트 수처럼 동기화 직후에 높이가 정해지는 DOM을 반영해 한 번 더 맞춘다 */
    setTimeout(function () { if (screen === 'play') layout(); }, 160);
    /* 배너가 떠 있는 동안에는 시계가 흐르지 않게 — 식을 볼 수 있기 전에 시간을 뺏기지 않도록 */
    S.bannerT = 1.7;
    SFX.play(S.boss ? 'bossSpawn' : 'start');
  }

  function curStage() { var list = stageList(); return list[S ? S.stageIdx : 0] || list[0]; }
  function stageName() {
    if (mode === 'campaign') return curStage().name;
    if (mode === 'timeattack') return '60초 타임어택';
    if (mode === 'endless') return '무한 러너';
    return '챌린지 러너';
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
    if (el.play_head) el.play_head.classList.add('banner-on');
    clearTimeout(showBanner._t);
    showBanner._t = setTimeout(function () {
      if (el.stage_banner) el.stage_banner.classList.remove('on');
      if (el.play_head) el.play_head.classList.remove('banner-on');
    }, 1900);
  }

  /* -------------------------------------------------------------- 라운드/스텝 */
  function setPrompt(html) { if (el.prompt) el.prompt.innerHTML = html || ''; }

  function hideFeed() {
    if (!el.feed) return;
    clearTimeout(renderFeed._t);
    el.feed.className = 'feed';
  }
  function startRound(i) {
    S.roundIdx = i;
    S.round = S.rounds[i];
    if (!S.round) return;
    S.stepIdx = 0;
    S.sub = { phase: 'run', wrongs: 0, doneT: 0, closed: false, lock: false };
    S.texts = []; S.sparks = []; S.ghost = null;
    hideFeed();
    if (el.toast) el.toast.classList.remove('show');
    beginStep();
  }

  function clockFor(step) {
    var t = step.type, base;
    if (mode === 'timeattack') base = t === 'run' ? 7.6 : (t === 'signal' ? 6.4 : 6.6);
    else if (mode === 'challenge') base = t === 'run' ? 6.8 : (t === 'signal' ? 6.0 : 6.4);
    else if (mode === 'endless') {
      var d = Math.floor(S.solved / 4) * (tier === 1 ? 0.3 : 0.5);
      base = Math.max(tier === 1 ? 7.2 : 4.6, (t === 'run' ? 10.2 : 6.6) - d);
    } else if (t === 'signal') base = 8.0;
    else if (t === 'lever') base = 8.5;
    else if (S.stageIdx >= 4) base = 13.0;
    else if (S.stageIdx >= 2) base = 12.5;
    else base = 12.0;
    /* 1단계(쉬움)는 제한 시간 1.5배 — 2단계는 기존 그대로 */
    return tier === 1 ? Math.round(base * 1.5 * 10) / 10 : base;
  }

  var stepAt = 0;
  function beginStep(carry) {
    stepAt = now();
    S.step = S.round.steps[S.stepIdx] || S.round.steps[0];
    S.clock = clockFor(S.step);
    S.timeLeft = S.clock;
    S.readyT = tier === 1 ? 0.55 : 0.4;
    S.pendingAdvance = 0;
    S.confirmQueued = false;
    S.sub.phase = 'run';
    S.sub.closed = false;
    S.sub.ok = false;
    S.sub.lock = false;
    S.hit = [];
    S.texts = []; S.sparks = [];
    /* 앞 스텝의 피드백 카드(신호등 결과 등)가 새 스텝의 게이트를 덮은 채 남지 않게 */
    hideFeed();

    if (S.step.type === 'run') {
      S.runners = shuffle(S.step.runners).map(function (r, i) {
        return {
          v: r.v, ok: !!r.ok, opens: r.opens === undefined ? (r.ok ? 1 : 0) : r.opens,
          code: r.code || '', note: r.note || '', key: String(i + 1), state: 'idle', flyT: 0, flyFrom: null, flyTo: null,
          bounceT: 0, rect: { x: 0, y: 0, w: 1, h: 1 }, seed: i * 1.7
        };
      });
      S.doorsNeeded = S.step.doors;
      S.doorsOpen = carry && carry.doorsOpen ? carry.doorsOpen : 0;
      S.signalLit = carry && carry.lit ? carry.lit : colorOfDoors(S.doorsNeeded);
      S.signalPending = false;
      S.seal = S.doorsNeeded === 0;
      setPrompt(S.round.ask || '해가 되는 러너만 게이트로 보내세요');
    } else if (S.step.type === 'signal') {
      S.runners = [];
      S.doorsNeeded = 2;
      S.doorsOpen = 0;
      S.signalLit = null;
      S.signalPending = true;
      S.signalChosen = false;
      S.seal = false;
      setPrompt('판별식 <b>b² − 4ac</b>를 계산해 <b>문의 개수</b>를 먼저 정하세요');
    } else {
      S.runners = [];
      S.doorsNeeded = carry && carry.doorsNeeded ? carry.doorsNeeded : 2;
      S.doorsOpen = 0;
      S.signalLit = colorOfDoors(S.doorsNeeded);
      S.signalPending = false;
      S.lever = carry && carry.lever ? carry.lever : 0;
      S.leverTarget = S.lever;
      S.formulaOn = false;
      S.formulaK = 0;
      setPrompt('도로 아래 <b>근의 공식 레버</b>를 당겨 차선을 여세요 · <b>F</b>');
    }
    S.doorAnim = [S.doorsOpen > 0 ? 1 : 0, S.doorsOpen > 1 ? 1 : 0];
    refreshRects();
    syncHud(); syncSide(); syncChips();
    if (screen === 'play') requestAnimationFrame(function () { if (screen === 'play') { layout(); } });
  }

  function nextGenerated() {
    var lv = mode === 'campaign' ? Math.min(2, S.stageIdx) : Math.min(2, Math.floor(S.solved / 4));
    var r = D.genRound(lv, undefined, tier === 1);
    if (!r || !r.steps || !r.steps.length) {
      r = {
        q: 'x² − 3x + 2 = 0', ask: '해가 되는 러너만 보내세요',
        steps: [{ type: 'run', doors: 2, runners: [{ v: '1', ok: true, opens: 1 }, { v: '2', ok: true, opens: 1 }, { v: '3', code: 'sign-root' }], note: '곱 2, 합 3 → 1과 2.' }]
      };
    }
    S.rounds.push(r);
    S.roundIdx = S.rounds.length - 1;
    S.round = r;
    S.stepIdx = 0;
    S.sub = { phase: 'run', wrongs: 0, doneT: 0, closed: false, lock: false };
    S.texts = []; S.sparks = []; S.ghost = null;
    hideFeed();
    beginStep();
  }

  /* ------------------------------------------------------------------ 판정 */
  function addMiss(code, title, note) {
    if (!S) return;
    if (!Object.prototype.hasOwnProperty.call(D.CODES, code)) code = 'solution-check';   /* 모르는 코드가 기록실에 원시 코드로 새지 않게 */
    S.sub.wrongs++;
    S.stageStats.attempts++;
    if (run) { run.attempts++; run.misses[code] = (run.misses[code] || 0) + 1; }
    S.stageStats.misses[code] = (S.stageStats.misses[code] || 0) + 1;
    loseEnergy();
    S.combo = 0;
    S.shake = 0.42;
    S.flash = 0.5; S.flashColor = '#ff8fa3';
    renderFeed('bad', title, note, code);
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
    if (mode === 'timeattack') { S.score = Math.max(0, S.score - 30); return; }
    S.energy = Math.max(0, S.energy - 1);
    if (S.boss) S.boss.line = S.energy;
    renderHearts(true);
    if (S.energy <= 0) {
      if (mode === 'campaign') {
        S.energy = 2;
        S.score = Math.max(S.scoreBase, S.score - 60);
        if (S.boss) S.boss.line = S.energy;
        toast('도로 재가동 — 칸 2');
        renderHearts();
      } else if (mode === 'endless' || mode === 'challenge') {
        /* 도로 정지 — 0.7초 뒤 결과로 넘어간다. 그 사이 일시정지를 눌렀다면
           (openPause가 S.lineOut을 보고 바로 결과로 보낸다) 타이머는 아무것도 하지 않는다. */
        var curS = S;
        S.lineOut = true;
        setTimeout(function () { if (S === curS && S.phase === 'run' && !S.paused) endRun('line'); }, 700);
      }
    }
  }
  function renderFeed(kind, title, note, code) {
    var f = el.feed;
    if (!f) return;
    f.className = 'feed on' + (kind === 'good' ? ' good' : '');
    /* 원시 오개념 코드(solution-check 등)는 학생 화면에 내보내지 않는다 — 설명은 note가 맡는다.
       문구는 전부 글자로 넣는다 — 수식의 '< 0'은 &lt;로, 강조용 <b></b>만 되살린다 */
    f.innerHTML = '<span class="ft">' + esc(title) + '</span><span class="fb">' + escKeepB(note) + '</span>';
    clearTimeout(renderFeed._t);
    renderFeed._t = setTimeout(function () { f.className = 'feed'; }, 3400);
  }
  function popText(s, color) {
    if (!S) return;
    var L = S.L || curLayout();
    S.texts.push({ s: s, x: L.gate.x + L.gate.w / 2, y: L.gate.y + L.gate.h * 0.35, t: 0, color: color || '#1f8f78', size: 18 });
  }

  /* ---------------------------------------------------------- 러너 → 게이트 */
  function doorCenter() {
    var L = S.L || curLayout();
    var arch = L.arch || A.gateRect(L.gate);
    var doors = Math.max(1, S.doorsNeeded);
    var list = A.doorCenters(arch, doors);
    var idx = Math.min(doors - 1, S.doorsOpen);
    return list[idx] || { x: arch.x + arch.w / 2, y: arch.y + arch.h * 0.55 };
  }

  function sendRunner(i) {
    if (inputBusy() || screen !== 'play' || S.sub.phase !== 'run') return;
    if (S.sub.lock) return;   /* 두 번 틀려 정답 공개가 예약된 뒤에는 입력을 받지 않는다(연타 중복 감점 방지) */
    if (!S.step || S.step.type !== 'run') return;
    if (S.signalPending) { toast('먼저 신호등으로 문 개수를 정해요'); return; }
    var r = S.runners[i];
    if (!r || r.state !== 'idle') return;
    r.state = 'fly';
    r.flyT = 0;
    r.flyFrom = { x: r.rect.x + r.rect.w / 2, y: r.rect.y + r.rect.h / 2 };
    r.flyTo = doorCenter();
    SFX.play('dash');
    syncSide();
  }

  function resolveRunner(r) {
    if (!r) return;
    /* 라운드가 이미 끝난 뒤(시간 초과·정답 공개·게이트 확정)에 도착한 러너는 판정하지 않는다 */
    if (!S || S.sub.phase !== 'run') { r.state = r.ok ? 'pass' : 'gone'; return; }
    /* R8: 도로 정지 연출 중(무한·챌린지 도로 0)에 도착한 러너는 판정하지 않는다 —
       오답 러너와 맞은 러너를 거의 동시에 보내면 정지 연출 0.7초 사이에 맞은 러너가
       점수(+90)·콤보를 올려 챌린지 실패 판이 '정답률 0% · 90점 · 최고 콤보 1'로 찍혔다 */
    if (S.lineOut || S.sub.lock) { r.state = r.ok ? 'pass' : 'gone'; return; }
    if (r.ok) {
      var before = S.doorsOpen;
      r.state = 'pass';
      S.doorsOpen = Math.min(S.doorsNeeded, S.doorsOpen + (r.opens || 1));
      if (S.doorsOpen > before) {
        S.doorFlash = 0.6;
        for (var k = before; k < S.doorsOpen; k++) S.doorAnim[k] = 0.001;
      }
      addScore(90 + comboBonus(8));
      S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
      if (run && S.maxCombo > (run.maxCombo || 0)) run.maxCombo = S.maxCombo;
      if (S.combo >= 3 && S.feverT <= 0) triggerFever();
      S.flash = 0.26; S.flashColor = '#c9f7d6';
      SFX.play('gate');
      bumpPill();
      popText('+' + (90 + comboBonus(8)), '#1f8f78');
      var allOpen = S.doorsOpen >= S.doorsNeeded && S.doorsNeeded > 0;
      /* 문이 아직 남았으면 풀이를 다 공개하지 않는다 — 나머지 해를 스스로 찾게 */
      renderFeed('good', '문이 열렸어요 — ' + stripTags(r.v),
        allOpen ? (S.step.note || '') : ('남은 문 ' + Math.max(0, S.doorsNeeded - S.doorsOpen) + '개 — 해가 되는 나머지 러너를 보내세요.'), '');
      if (allOpen) {
        toast('문이 다 열렸어요 — 게이트 확정!');
        SFX.play('confirm');
      }
    } else {
      r.state = 'bounce';
      r.bounceT = 0.75;
      if ((r.opens || 0) > 0) {
        var b0 = S.doorsOpen;
        S.doorsOpen = Math.min(S.doorsNeeded, S.doorsOpen + r.opens);
        for (var m = b0; m < S.doorsOpen; m++) S.doorAnim[m] = 0.001;
      }
      var c = D.CODES[r.code] || { note: '' };
      addMiss(r.code || 'solution-check', '러너가 튕겨 나갔어요 — ' + stripTags(r.v), r.note || c.note || '');
      if (S.sub.wrongs >= 2 && !S.sub.lock) {
        var sR = S, rdR = S.round, stR = S.stepIdx;
        S.sub.lock = true;
        setTimeout(function () {
          if (!(S === sR && S && S.sub.lock && S.round === rdR && S.stepIdx === stR && S.sub.phase === 'run')) return;
          deferIfPaused(function () {
            if (S === sR && S && S.sub.lock && S.round === rdR && S.stepIdx === stR && S.sub.phase === 'run') revealRun();
          });
        }, 750);
      }
    }
    syncHud(); syncSide(); syncChips();
    /* 달려가던 러너가 도착했을 때 문이 다 열렸을 때만 대기 중인 확정을 실행한다 — 오답·미완성 러너라면 확정을 버린다(이중 감점 방지) */
    if (S.confirmQueued) {
      S.confirmQueued = false;
      if (S.doorsOpen >= S.doorsNeeded && S.doorsNeeded > 0) {
        /* 이 스텝(같은 판·같은 라운드)에 대한 예약인지 확인 — 일시정지→다시 시작으로 판이 바뀌면 버린다 */
        var cS = S, cRd = S.round, cSt = S.stepIdx;
        setTimeout(function () {
          if (S !== cS || !S || S.sub.phase !== 'run' || S.round !== cRd || S.stepIdx !== cSt) return;
          deferIfPaused(function () {
            if (S === cS && S.sub.phase === 'run' && S.round === cRd && S.stepIdx === cSt) confirmGate();
          });
        }, 150);
      }
    }
  }

  function confirmGate() {
    if (inputBusy() || screen !== 'play' || S.sub.phase !== 'run') return;
    if (S.sub.lock) return;
    if (!S.step || S.step.type !== 'run') return;
    SFX.unlock();
    if (S.signalPending) { toast('먼저 문 개수를 정해요'); return; }
    /* 아직 게이트로 달려가는 러너가 있으면 확정을 미룬다 */
    if (S.runners.some(function (r) { return r.state === 'fly'; })) {
      S.confirmQueued = true;
      return;
    }
    if (S.doorsNeeded === 0) { finishStep(true, 0.8); return; }
    if (S.doorsOpen >= S.doorsNeeded) {
      S.confirmFlash = 0.7;
      addScore(120 + comboBonus(10));
      S.flash = 0.34; S.flashColor = '#ffe9a8';
      SFX.play('confirm');
      var curS = S;
      setTimeout(function () { if (screen === 'play' && S === curS && !S.paused) SFX.play('gate'); }, 90);
      finishStep(true, 0.85);
      /* R6: 확정 점수(+120)를 HUD·사이드에 바로 반영(다음 스텝으로 이어지는 라운드에서 다음 동기화까지 옛 값으로 남던 것) */
      syncHud(); syncSide();
      return;
    }
    /* 문이 덜 열린 채 확정 — 사라진 러너가 유령으로 남는다 */
    var missing = S.runners.filter(function (r) { return r.ok && r.state !== 'pass'; })[0];
    var code = S.step.missCode || 'gate-early';
    addMiss(code, '문이 덜 열렸어요',
      (missing ? '아직 통과하지 못한 해가 있어요 — <b>' + esc(stripTags(missing.v)) + '</b>. ' : '') +
      (D.CODES[code] ? D.CODES[code].note : ''));
    if (missing) {
      S.ghost = { v: missing.v, t: 0, ok: true };
      missing.state = 'gone';
      SFX.play('ghost');
    } else {
      S.ghost = { v: '해 하나', t: 0, ok: true };
    }
    if (S.sub.wrongs >= 2 && !S.sub.lock) {
      var sE = S, rdE = S.round, stE = S.stepIdx;
      S.sub.lock = true;
      setTimeout(function () {
        if (!(S === sE && S && S.sub.lock && S.round === rdE && S.stepIdx === stE && S.sub.phase === 'run')) return;
        deferIfPaused(function () {
          if (S === sE && S && S.sub.lock && S.round === rdE && S.stepIdx === stE && S.sub.phase === 'run') revealRun();
        });
      }, 900);
    }
  }

  /* 판별 신호등 — 문 개수 고르기 */
  function chooseDoors(n) {
    if (inputBusy() || screen !== 'play' || S.sub.phase !== 'run') return;
    if (S.sub.lock) return;
    if (!S.step || S.step.type !== 'signal' || S.signalChosen) return;
    SFX.unlock();
    var ans = S.step.answer;
    if (n === ans) {
      S.signalChosen = true;
      S.signalPending = false;
      S.signalLit = colorOfDoors(n);
      S.doorsNeeded = n;
      S.doorsOpen = 0;            /* 문은 값이 통과할 때 하나씩 열린다 */
      S.doorAnim = [0, 0];
      S.doorFlash = 0.6;
      addScore(80 + comboBonus(8));
      S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
      if (run && S.maxCombo > (run.maxCombo || 0)) run.maxCombo = S.maxCombo;
      if (S.combo >= 3 && S.feverT <= 0) triggerFever();
      SFX.play('signal');
      bumpPill();
      if (n === 0) {
        S.seal = true;
        SFX.play('seal');
        renderFeed('good', '문이 닫혔어요 — 실수 해가 없습니다', S.step.note || '', '');
        finishStep(true, 1.15);
      } else {
        renderFeed('good', '신호등 ' + (n === 2 ? '초록' : '노랑') + ' — 문 ' + n + '개', S.step.note || '', '');
        S.sub.lock = true;          /* 다음 스텝으로 넘어가기 전까지 입력을 막는다 */
        S.pendingAdvance = 0.8;
      }
    } else {
      var c = D.CODES[S.step.code] || { note: '' };
      addMiss(S.step.code || 'discriminant-negative', '문 개수가 틀렸어요', c.note || '');
      SFX.play('signalBad');
      S.shake = 0.5;
      if (S.sub.wrongs >= 2 && !S.sub.lock) {
        /* 두 번 틀리면 정답 공개 — 그 사이 더 고르거나(정답 포함) 다른 입력이 끼어들지 못하게 잠근다.
           잠금이 없으면 정답을 골라 둔 뒤 공개 타이머가 덮쳐 라운드가 실패로 이중 집계됐다. */
        var sS = S, rdS = S.round, stS = S.stepIdx;
        S.sub.lock = true;
        setTimeout(function () {
          if (!(S === sS && S && S.sub.lock && S.round === rdS && S.stepIdx === stS && S.sub.phase === 'run')) return;
          deferIfPaused(function () {
            if (S === sS && S && S.sub.lock && S.round === rdS && S.stepIdx === stS && S.sub.phase === 'run') revealSignal();
          });
        }, 700);
      }
    }
    syncHud(); syncSide(); syncChips();
  }

  function pullLever(force) {
    if (inputBusy() || screen !== 'play' || S.sub.phase !== 'run') return;
    if (S.sub.lock) return;
    if (!S.step || S.step.type !== 'lever') return;
    if (S.leverTarget > 0 && !force) return;
    SFX.unlock();
    S.leverTarget = 1;
    SFX.play('lever');
    var levS = S, levStep = S.step;
    setTimeout(function () {
      if (S !== levS || S.step !== levStep || !S.step || S.step.type !== 'lever') return;
      if (S.paused) { deferIfPaused(function () { if (S === levS && S.step === levStep && S.sub.phase === 'run') SFX.play('formula'); }); return; }
      if (S.sub.phase === 'run') SFX.play('formula');
    }, 240);
    setPrompt('근의 공식이 도로에 그려졌습니다 — <b>값을 완성한 러너</b>를 보내세요');
    S.sub.lock = true;              /* 차선이 열리고 다음 스텝으로 넘어가기 전까지 입력을 막는다 */
    S.pendingAdvance = 1.0;
    addScore(50);
    /* R6: 레버 점수(+50)를 HUD·사이드에 바로 반영 — 전에는 다음 hudTick(최대 133ms)까지 0점으로 남았다 */
    syncHud(); syncSide(); syncChips();
  }

  /* ------------------------------------------------------- 스텝·라운드 마감 */
  /* 스텝 성공 → 다음 스텝(있으면) 또는 라운드 마감. 실패는 바로 라운드 마감(정답을 보여 주고 넘어간다) */
  function finishStep(ok, delay) {
    if (!S || S.sub.phase !== 'run') return;
    var d = delay === undefined ? 0.9 : delay;
    if (ok && S.stepIdx + 1 < S.round.steps.length) {
      S.sub.lock = true;            /* 다음 스텝으로 넘어가기 전 중복 확정·추가 감점을 막는다 */
      S.pendingAdvance = d;
      return;
    }
    roundSolved(!!ok, d);
  }

  function stepResolved() {
    if (!S) return;
    var carry = {
      doorsOpen: 0, lit: S.signalLit, doorsNeeded: S.doorsNeeded,
      lever: S.leverTarget, formula: S.formulaOn
    };
    S.stepIdx++;
    /* 마지막 스텝이었으면(한 스텝짜리 신호등 문항 등) 같은 스텝을 다시 열지 않고 라운드를 마친다 */
    if (S.stepIdx >= S.round.steps.length) { finishStep(true, 0.85); return; }
    beginStep(carry);
  }

  function roundSolved(ok, delay) {
    if (!S || S.sub.closed) return;
    S.sub.closed = true;
    S.asked++;
    /* '통과한 게이트'는 맞혀서 넘어간 라운드만 센다 — 두 번 틀려 정답이 공개된 라운드(ok=false)는
       시도·오답에는 남지만 통과 수에 넣지 않는다(리포트의 run.correct와 같은 수). */
    if (ok) S.solved++;
    var st = S.stageStats;
    st.total++;
    if (run) run.total++;
    /* 시도 횟수는 이미 addMiss가 오답마다 하나씩 쌓았다 — 맞힌 풀이 | 실패한 라운드는 그 횟수만큼만 더한다(이중 집계 방지) */
    if (ok) {
      st.attempts++; st.correct++;
      if (run) { run.attempts++; run.correct++; }
      if (S.sub.wrongs === 0) {
        st.firstTry++;
        if (run) run.firstTry++;
      }
    } else if (S.sub.wrongs === 0) {
      st.attempts++;
      if (run) run.attempts++;
    }
    if (ok && S.boss) {
      S.boss.hp = Math.max(0, S.boss.hp - 1);
      S.boss.hit = 0.35;
      SFX.play('bossHit');
      if (S.boss.hp === 0) { var curB = S; setTimeout(function () { if (screen === 'play' && S === curB && S.boss && !S.paused) SFX.play('bossDown'); }, 200); }
    }
    S.sub.phase = 'done';
    S.sub.ok = !!ok;
    S.sub.doneT = delay === undefined ? (ok ? 0.85 : 1.5) : delay;
    syncHud(); syncSide();
  }

  function nextRound() {
    if (mode !== 'campaign') {
      if (mode === 'challenge' && S.solved >= 15) { endRun(); return; }
      nextGenerated();
      return;
    }
    var nxt = S.roundIdx + 1;
    if (nxt >= S.rounds.length) { stageClear(); return; }
    startRound(nxt);
  }

  function revealRun() {
    if (!S || S.phase !== 'run' || S.sub.phase !== 'run') return;
    S.sub.lock = false;
    S.runners.forEach(function (r) { if (r.ok && r.state !== 'pass') { r.state = 'pass'; } });
    S.doorsOpen = S.doorsNeeded;
    S.doorAnim = [S.doorsNeeded > 0 ? 1 : 0, S.doorsNeeded > 1 ? 1 : 0];
    renderFeed('good', '정답 확인', (S.step.note || '') + '  ' + (S.step.hint || ''), '');
    finishStep(false, 1.65);
  }

  function revealSignal() {
    if (!S || S.phase !== 'run' || S.sub.phase !== 'run') return;
    S.sub.lock = false;
    var ans = S.step.answer;
    S.signalChosen = true;
    S.signalPending = false;
    S.signalLit = colorOfDoors(ans);
    S.doorsNeeded = ans;
    S.doorsOpen = ans;
    S.doorAnim = [ans > 0 ? 1 : 0, ans > 1 ? 1 : 0];
    S.seal = ans === 0;
    renderFeed('good', '정답 확인 — 문 ' + ans + '개', S.step.note || '', '');
    finishStep(false, 1.7);
  }

  /* ------------------------------------------------------------------ 업데이트 */
  function update(dt) {
    if (!S || S.paused) return;
    /* 스테이지 배너가 떠 있는 동안에는 시계를 흘리지 않는다 */
    if (S.bannerT > 0) {
      S.bannerT = Math.max(0, S.bannerT - dt);
    } else if (mode === 'timeattack' && S.phase === 'run') {
      /* 60초 타임어택의 60초는 벽시계 그대로 — 라운드 전환·연출 중에도 흐른다(일시정지만 멈춤) */
      S.limitT += dt;
      if (S.limitT >= 60) { endRun('time'); return; }
    }
    S.t += dt;
    if (S.feverT > 0) { S.feverT -= dt; if (S.feverT <= 0) document.body.classList.remove('fever'); }
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 1.7);
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 1.9);
    if (S.doorFlash > 0) S.doorFlash = Math.max(0, S.doorFlash - dt * 1.6);
    if (S.confirmFlash > 0) S.confirmFlash = Math.max(0, S.confirmFlash - dt * 1.8);
    if (S.boss && S.boss.hit > 0) S.boss.hit = Math.max(0, S.boss.hit - dt * 2);
    if (S.ghost) S.ghost.t += dt;

    /* 문 애니메이션 */
    for (var i = 0; i < 2; i++) {
      var target = i < S.doorsOpen ? 1 : 0;
      S.doorAnim[i] += (target - S.doorAnim[i]) * Math.min(1, dt * 7);
      if (Math.abs(target - S.doorAnim[i]) < 0.01) S.doorAnim[i] = target;
    }
    /* 레버·공식 */
    if (S.leverTarget !== S.lever) {
      S.lever += (S.leverTarget - S.lever) * Math.min(1, dt * 6);
      if (Math.abs(S.leverTarget - S.lever) < 0.01) S.lever = S.leverTarget;
    }
    if (S.lever > 0.5 && !S.formulaOn) { S.formulaOn = true; }
    if (S.formulaOn && S.formulaK < 1) S.formulaK = Math.min(1, S.formulaK + dt * 1.4);

    /* 날아가는 러너 */
    S.runners.forEach(function (r) {
      if (r.state === 'fly') {
        r.flyT += dt;
        if (r.flyT >= flyDur()) { r.flyT = flyDur(); resolveRunner(r); }
      } else if (r.state === 'bounce') {
        r.bounceT -= dt;
        if (r.bounceT <= 0) r.state = 'gone';
      }
    });

    S.texts.forEach(function (x) { x.t += dt; x.y -= dt * 30; });
    S.texts = S.texts.filter(function (x) { return x.t < 1.0; });
    S.sparks.forEach(function (x) { x.t += dt; });
    S.sparks = S.sparks.filter(function (x) { return x.t < 0.7; });

    if (S.pendingAdvance > 0) {
      S.pendingAdvance -= dt;
      if (S.pendingAdvance <= 0) { S.pendingAdvance = 0; stepResolved(); }
      return;
    }

    if (S.sub.phase === 'done') {
      S.sub.doneT -= dt;
      if (S.sub.doneT <= 0) nextRound();
      return;
    }

    if (S.readyT > 0) { S.readyT -= dt; return; }
    if (S.bannerT > 0) return;
    /* 두 번 틀려 정답 공개를 기다리는 동안·도로 정지 연출 중에는 문항 시계를 멈췄다
       — 기다리는 사이 시간 초과 오답이 또 얹혀 도로를 두 번 잃고 사운드도 겹치지 않게 */
    if (S.sub.lock || S.lineOut) return;

    S.timeLeft -= dt;
    if (S.timeLeft <= 0) {
      S.timeLeft = 0;
      var hint = S.step.hint || (S.step.note || '');
      addMiss('time-out', '시간 초과 — 게이트가 닫혔어요', hint);
      if (S.step.type === 'run') revealRun();
      else if (S.step.type === 'signal') revealSignal();
      else {
        /* R7: 레버 시간 초과도 러너·신호등처럼 라운드를 실패로 닫는다 — 종전에는 레버를 자동으로
           당긴 뒤 pendingAdvance로 다음 러너 스텝을 열어, 시간 초과로 도로를 잃고도 러너 스텝을
           풀면 그 라운드가 '통과한 게이트'로 집계됐다(같은 시간 초과인데 러너·신호등은 실패 처리) */
        S.leverTarget = 1; S.formulaOn = true;   /* 정답 공개 — 공식 차선이 열린다 */
        var nxtStep = S.round && S.round.steps ? S.round.steps[S.stepIdx + 1] : null;
        renderFeed('good', '정답 확인', (S.step.note || '') + '  ' + ((nxtStep && nxtStep.note) || ''), '');
        finishStep(false, 1.9);
      }
    } else if (S.timeLeft < 3.2) {
      var tick = Math.floor(S.timeLeft * 2);
      if (tick !== S._lastTick) { S._lastTick = tick; SFX.play(S.timeLeft < 1.6 ? 'urgent' : 'tick'); }
    }
  }

  /* ------------------------------------------------------------------ 렌더 */
  function render() {
    var w = view.w, h = view.h;
    A.drawBackdrop(ctx, w, h, view.tall, S ? S.t : 0);
    if (!S) return;
    ctx.save();
    if (S.shake > 0 && S.sub.phase !== 'done') {
      var m = S.shake * 7;
      ctx.translate(Math.sin(S.t * 70) * m, Math.cos(S.t * 63) * m * 0.6);
    }
    var L = S.L || curLayout();
    S.L = L;
    var bb = L.board;
    A.drawBoard(ctx, bb);
    S.hit = [];

    A.deckHeader(ctx, bb, 'GATE RUNNER · ROAD ' + stageBadge(),
      mode === 'timeattack' ? Math.ceil(Math.max(0, 60 - S.limitT)) + 's' : Math.ceil(Math.max(0, S.timeLeft)) + 's');

    if (S.boss) {
      var strip = { x: B.x + B.w * 0.015, y: B.y + B.h * 0.010, w: B.w * 0.97, h: clamp(B.h * 0.092, 26, 48) };
      A.drawBossStrip(ctx, strip, S.boss, S.t);
    }

    A.drawRoad(ctx, L.field, S.t);

    /* 게이트 판 — 이차방정식 */
    var bad = S.step && S.step.type === 'run' && S.sub.phase === 'run' && S.sub.wrongs > 0 && S.sub.wrongs % 2 === 1;
    A.drawSign(ctx, L.sign, S.round.q, {
      doors: S.step && S.step.type === 'signal' && S.signalPending ? undefined : S.doorsNeeded,
      tag: 'GATE ' + stageBadge(), t: S.t, bad: bad,
      good: S.sub.phase === 'done' && S.sub.ok,
      pulse: S.sub.phase === 'run' && S.step && S.step.type === 'run' && S.doorsOpen >= S.doorsNeeded && S.doorsNeeded > 0
    });

    /* 게이트 아치 — 신호등보다 먼저 그려 신호등이 위에 얹히게 */
    A.drawGateArch(ctx, L.arch || L.gate, {
      doors: Math.max(1, S.doorsNeeded), open: S.doorAnim, t: S.t,
      sealed: S.seal, state: S.sub.wrongs > 0 && S.sub.phase === 'run' ? 'bad' : 'idle'
    });

    /* 판별 신호등 */
    A.drawSignal(ctx, L.signal, { lit: S.signalLit, pending: S.signalPending, t: S.t });

    drawDoorPill(L);

    /* 통과한 값 표시 */
    drawPassedTray(L);

    /* 근의 공식 띠 */
    if (S.formulaOn && S.round) {
      var fs = formulaOf(S.round);
      A.drawFormula(ctx, L.formula, { k: S.formulaK, formula: fs });
    }

    if (!S.step) { ctx.restore(); return; }

    if (S.step.type === 'run') renderRunStep(L);
    else if (S.step.type === 'signal') renderSignalStep(L);
    else renderLeverStep(L);

    /* 확정 버튼 */
    if (S.step.type === 'run') {
      syncConfirm();
    }

    drawGhost(L);
    drawFX();
    ctx.restore();

    if (S.flash > 0) {
      ctx.save();
      ctx.globalAlpha = S.flash * 0.32;
      ctx.fillStyle = S.flashColor;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
    if (S.paused) {
      ctx.save();
      ctx.fillStyle = 'rgba(24,42,66,.10)';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  function formulaOf(round) {
    for (var i = 0; i < round.steps.length; i++) {
      if (round.steps[i].type === 'lever') return round.steps[i].formula;
    }
    return '';
  }

  function renderRunStep(L) {
    var multiRow = S.runners.length > 2 && S.runners[1] && S.runners[0].rect &&
      (S.runners[1].rect.y > S.runners[0].rect.y + 4);
    S.runners.forEach(function (r, i) {
      if (r.state === 'idle') {
        A.drawRunnerCard(ctx, r.rect, { v: r.v, t: S.t, seed: r.seed, key: r.key, sprite: !multiRow || i < 2, state: 'idle' });
        S.hit.push({ id: 'runner', i: i, x: r.rect.x, y: r.rect.y, w: r.rect.w, h: r.rect.h });
      } else if (r.state === 'fly') {
        var k = clamp(r.flyT / flyDur(), 0, 1);
        var e = k * k * (3 - 2 * k);
        var cx = A.lerp(r.flyFrom.x, r.flyTo.x, e);
        var cy = A.lerp(r.flyFrom.y, r.flyTo.y, e);
        var s = A.lerp(1, 0.42, e);
        var rw = r.rect.w * s, rh = r.rect.h * s;
        A.drawRunnerCard(ctx, { x: cx - rw / 2, y: cy - rh / 2, w: rw, h: rh },
          { v: r.v, t: S.t, state: 'idle', sprite: false, key: '' });
      } else if (r.state === 'bounce') {
        var k2 = 1 - clamp(r.bounceT / 0.75, 0, 1);
        var bx = r.rect.x + Math.sin(k2 * Math.PI * 2) * r.rect.w * 0.16;
        var by = r.rect.y - Math.sin(k2 * Math.PI) * r.rect.h * 0.28 + k2 * r.rect.h * 0.1;
        ctx.save();
        ctx.globalAlpha = 1 - k2 * 0.75;
        ctx.translate(bx + r.rect.w / 2, by + r.rect.h / 2);
        ctx.rotate(Math.sin(k2 * 9) * 0.18);
        A.drawRunnerCard(ctx, { x: -r.rect.w / 2, y: -r.rect.h / 2, w: r.rect.w, h: r.rect.h },
          { v: r.v, t: S.t, state: 'bounce', sprite: false });
        ctx.restore();
      }
    });
  }

  function renderSignalStep(L) {
    var ans = S.step.answer;
    var labels = [['2', '문 2개', '서로 다른 두 해'], ['1', '문 1개', '중근 하나'], ['0', '문 0개', '실수 해 없음']];
    var order = [2, 1, 0];
    var gap = Math.max(6, L.lanes.w * 0.02);
    var cw = Math.min((L.lanes.w - gap * 2) / 3, 150);
    var ch = Math.min(L.lanes.h * 0.86, cw * 0.92);
    var total = cw * 3 + gap * 2;
    var x0 = L.lanes.x + (L.lanes.w - total) / 2;
    var y0 = L.lanes.y + (L.lanes.h - ch) / 2;
    for (var i = 0; i < 3; i++) {
      var n = order[i];
      var r = { x: x0 + i * (cw + gap), y: y0, w: cw, h: ch };
      var on = S.signalChosen && ans === n;
      var wrongPick = S.signalChosen && ans !== n;
      S.hit.push({ id: 'door', n: n, x: r.x, y: r.y, w: r.w, h: r.h });
      drawDoorCard(r, n, labels[i], on, wrongPick);
    }
  }

  function drawDoorCard(r, n, lab, on, dim) {
    ctx.save();
    ctx.globalAlpha = dim ? 0.42 : 1;
    var col = n === 2 ? A.GREEN : (n === 1 ? A.AMBER : A.RED);
    A.shadow(ctx, 'rgba(31,71,110,.14)', 12, 4);
    ctx.fillStyle = on ? (n === 0 ? '#fff2f4' : '#f4fff9') : '#ffffff';
    A.rr(ctx, r.x, r.y, r.w, r.h, Math.min(16, r.h * 0.22));
    ctx.fill();
    A.noShadow(ctx);
    ctx.strokeStyle = on ? col : 'rgba(210,224,238,.95)';
    ctx.lineWidth = on ? 3 : 2;
    A.rr(ctx, r.x, r.y, r.w, r.h, Math.min(16, r.h * 0.22));
    ctx.stroke();

    /* 램프 */
    var lr = Math.min(r.w * 0.16, r.h * 0.18);
    ctx.beginPath();
    ctx.fillStyle = col;
    ctx.arc(r.x + r.w / 2, r.y + r.h * 0.30, lr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.9)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(r.x + r.w / 2, r.y + r.h * 0.30, lr, 0, Math.PI * 2);
    ctx.stroke();

    A.mtx(ctx, lab[0], r.x + r.w / 2, r.y + r.h * 0.58, Math.min(r.h * 0.26, r.w * 0.24, 26), A.INK, 900, 'center');
    A.mtx(ctx, lab[1], r.x + r.w / 2, r.y + r.h * 0.76, Math.min(r.h * 0.115, r.w * 0.10, 12), A.SOFT, 800, 'center');
    A.mtx(ctx, lab[2], r.x + r.w / 2, r.y + r.h * 0.90, Math.min(r.h * 0.10, r.w * 0.085, 10.5), A.DIM, 700, 'center');
    ctx.restore();
  }

  function renderLeverStep(L) {
    var st = S.step;
    var sub = 'a=' + st.a + ', b=' + (st.b < 0 ? '−' + Math.abs(st.b) : st.b) + ', c=' + st.c + '  →  D=' + st.D;
    A.drawLever(ctx, L.lever, { pull: S.lever, t: S.t, sub: sub });
    S.hit.push({ id: 'lever', x: L.lever.x, y: L.lever.y, w: L.lever.w, h: L.lever.h });
    A.drawFormula(ctx, L.formula, { k: S.formulaK, formula: S.step.formula || '' });
  }

  function drawDoorPill(L) {
    var size = Math.max(9, Math.min(12, L.sign.h * 0.19));
    var pending = !!(S.step && S.step.type === 'signal' && S.signalPending);
    var n = S.doorsNeeded;
    var label = pending ? '문 ?개' : (n === 0 ? '문 0 · 실수 해 없음' : '문 ' + n + '개');
    var col = pending ? '#b08a2e' : (n === 0 ? '#c23a55' : (n === 1 ? '#b87900' : '#1f7a45'));
    var bg = pending ? 'rgba(255,248,224,.9)' : (n === 0 ? 'rgba(255,242,245,.95)' : 'rgba(244,255,249,.95)');
    var bd = pending ? 'rgba(224,163,0,.5)' : (n === 0 ? 'rgba(226,87,111,.55)' : 'rgba(47,191,106,.5)');
    var w = A.mathWidth(ctx, label, size, 900) + 16;
    var x = L.sign.x + 8, y = L.sign.y + L.sign.h + 6, h = size + 8;
    ctx.save();
    ctx.fillStyle = bg;
    A.rr(ctx, x, y, w, h, 8); ctx.fill();
    ctx.strokeStyle = bd; ctx.lineWidth = 1.3;
    A.rr(ctx, x, y, w, h, 8); ctx.stroke();
    A.drawMath(ctx, label, x + w / 2, y + h / 2, size, { maxW: w - 10, color: col });
    ctx.restore();
  }

  function drawPassedTray(L) {
    var passed = S.runners.filter(function (r) { return r.state === 'pass'; }).slice(0, 2);
    if (!passed.length) return;
    var size = Math.max(9, Math.min(12, L.sign.h * 0.19));
    var items = passed.map(function (r) {
      return Math.min(A.mathWidth(ctx, r.v, size, 900) + 14, L.sign.w * 0.26);
    });
    var total = items.reduce(function (a, b) { return a + b; }, 0) + 5 * (items.length - 1);
    var x = L.sign.x + L.sign.w - 8 - total;
    var y = L.sign.y + L.sign.h + 6;
    passed.forEach(function (r, i) {
      var w = items[i];
      ctx.save();
      ctx.fillStyle = 'rgba(47,191,106,.16)';
      A.rr(ctx, x, y, w, size + 8, 8); ctx.fill();
      ctx.strokeStyle = 'rgba(47,191,106,.55)';
      ctx.lineWidth = 1.2; A.rr(ctx, x, y, w, size + 8, 8); ctx.stroke();
      A.drawMath(ctx, r.v, x + w / 2, y + (size + 8) / 2, size, { maxW: w - 8, color: '#1f7a45' });
      ctx.restore();
      x += w + 5;
    });
  }

  function drawGhost(L) {
    if (!S.ghost) return;
    var k = clamp(S.ghost.t / 1.8, 0, 1);
    var arch = L.arch || L.gate;
    var h = Math.min(arch.h * 0.26, 92);
    var w = Math.min(h / 0.8, arch.w * 0.40);
    var x = arch.x + arch.w / 2 - w / 2;
    var y = arch.y + arch.h * 0.30 - k * 30;
    ctx.save();
    ctx.globalAlpha = (1 - k) * 0.8 + 0.2;
    A.drawRunnerCard(ctx, { x: x, y: y, w: w, h: h }, { v: S.ghost.v, t: S.t, state: 'ghost', sprite: true });
    A.mtx(ctx, '버려진 해', x + w / 2, y - 10, Math.max(9, Math.min(11, w * 0.1)), '#7d8da6', 800, 'center');
    ctx.restore();
  }

  function drawFX() {
    S.texts.forEach(function (x) {
      ctx.save();
      ctx.globalAlpha = clamp(1 - x.t, 0, 1);
      A.txt(ctx, x.s, x.x, x.y, x.size || 18, x.color || '#1f8f78', 900, 'center');
      ctx.restore();
    });
  }

  /* ------------------------------------------------------------------ HUD */
  function syncConfirm() {
    if (!el.confirm_bar) return;
    var live = !!(S && S.step && S.phase === 'run' && S.sub.phase === 'run' && !S.sub.lock &&
      !S.lineOut && !(S.readyT > 0) && !(S.bannerT > 0));
    var isRun = live && S.step.type === 'run';
    var ready = isRun && S.doorsNeeded > 0 && S.doorsOpen >= S.doorsNeeded;
    el.confirm_bar.classList.add('on');
    el.confirm_bar.classList.toggle('ready', ready);
    el.confirm_bar.classList.toggle('dim', !isRun);
    if (el.btn_confirm) {
      el.btn_confirm.disabled = !isRun;
      var type = (S && S.step) ? S.step.type : '';
      var label = ready ? '게이트 확정 — 문이 다 열렸어요 <span class="k">Enter</span>'
        : (type === 'signal' ? '먼저 문 개수를 고르세요'
          : (type === 'lever' ? '먼저 근의 공식 레버를 당기세요' : '게이트 확정 <span class="k">Enter</span>'));
      if (el.btn_confirm._label !== label) { el.btn_confirm._label = label; el.btn_confirm.innerHTML = label; }
    }
  }

  function syncHud() {
    if (!el.hud_badge) return;
    el.hud_badge.textContent = stageBadge();
    el.hud_name.textContent = stageName();
    if (el.hud_lv) {
      el.hud_lv.textContent = tierInfo().name;
      el.hud_lv.title = tierInfo().name + ' · ' + tierInfo().tag + ' — ' + tierInfo().note;
      el.hud_lv.className = 'hud-lv lv' + tier;
    }
    if (el.hud_time) el.hud_time.classList.add('on');
    if (el.hud_time) {
      el.hud_time.textContent = mode === 'timeattack' ? Math.ceil(Math.max(0, 60 - (S.limitT || 0))) + '초' : Math.ceil(Math.max(0, S.timeLeft || 0)) + '초';
    }
    el.hud_dots.innerHTML = stageList().map(function (s, i) {
      var on = mode === 'campaign' && i <= S.stageIdx;
      return '<i class="' + (on ? 'on' : '') + '"></i>';
    }).join('');
    if (el.res_kills) {
      var need = S.step && S.step.type === 'signal' && S.signalPending ? '?' : S.doorsNeeded;
      el.res_kills.textContent = S.doorsOpen + '/' + need;
    }
    if (el.res_combo) el.res_combo.textContent = S.combo;
    if (el.hud_score) el.hud_score.textContent = S.score;
    renderHearts();
    syncTimer();
    syncConfirm();
  }
  function syncTimer() {
    if (!S || !el.timerfill) return;
    var pct;
    if (mode === 'timeattack') pct = clamp(1 - S.limitT / 60, 0, 1);
    else pct = clamp(S.timeLeft / (S.clock || 1), 0, 1);
    el.timerfill.style.width = Math.round(pct * 100) + '%';
    el.timerfill.style.background = pct < 0.3
      ? 'linear-gradient(90deg,#e0704e,#ffb08a)'
      : 'linear-gradient(90deg,#8fe0ff,#2f9fe0)';
  }
  function renderHearts(lost) {
    if (!el.hud_energy) return;
    if (mode === 'timeattack') { el.hud_energy.innerHTML = ''; return; }
    var out = '';
    for (var i = 0; i < S.maxEnergy; i++) {
      var on = i < S.energy;
      var cls = 'h' + (on ? '' : ' off') + (lost && i === S.energy ? ' lost' : '');
      out += '<span class="' + cls + '">▮</span>';
    }
    el.hud_energy.innerHTML = out;
  }

  function syncSide() {
    if (!el.side_guide_stage || !S) return;
    var st = curStage();
    el.side_guide_stage.textContent = (mode === 'campaign' ? st.badge + ' ' + st.name : stageName());
    var round = S.round;
    el.side_guide.innerHTML =
      '<div class="pk-kv"><span>문항</span><b>' + (mode === 'campaign' ? (S.roundIdx + 1) + '/' + S.totalRounds : S.asked + 1) + '</b></div>' +
      '<div class="pk-kv"><span>스텝</span><b>' + (S.stepIdx + 1) + '/' + (round ? round.steps.length : 1) + '</b></div>' +
      '<div class="pk-kv"><span>문</span><b>' + S.doorsOpen + '/' + (S.step && S.step.type === 'signal' && S.signalPending ? '?' : S.doorsNeeded) + '</b></div>';
    var prog = '';
    stageList().forEach(function (s, i) {
      var cls = '';
      if (mode === 'campaign') cls = i < S.stageIdx ? 'done' : (i === S.stageIdx ? 'on' : '');
      prog += '<i class="' + cls + '"></i>';
    });
    el.side_progress.innerHTML = '<div class="pk-dots">' + prog + '</div>' +
      '<div class="pk-prog-top"><b>' + (mode === 'campaign' ? S.solved + '/' + S.totalRounds : S.solved) + '</b><span>통과한 게이트</span></div>';
    var acc0 = (run && run.attempts) ? Math.round(run.correct / run.attempts * 100) : null;
    el.side_run.innerHTML =
      '<div class="pk-stat"><span>점수</span><b>' + S.score + '</b></div>' +
      '<div class="pk-stat"><span>정답률</span><b>' + (acc0 === null ? '—' : acc0 + '%') + '</b></div>' +
      /* R6: '이번 판 기록'의 최고 콤보는 판 전체(run.maxCombo) 기준 — 스테이지가 바뀌면
         S.maxCombo가 0으로 새로 시작해 클리어 화면(4연속) 뒤 ② 시작에서 0으로 보였다.
         R8: 정답률도 리포트·클리어 카드와 같은 판(run) 전체 기준으로 통일 */
      '<div class="pk-stat"><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
      '<div class="pk-stat"><span>도로</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
    el.side_concept.innerHTML =
      '<div class="pk-f"><b>' + (st.concept || '') + '</b></div>' +
      '<div class="pk-f"><b>이번 게이트</b><em>' + esc(round ? round.q : '') + '</em></div>';
    var codes = Object.keys(S.stageStats.misses).map(function (k) { return { k: k, c: S.stageStats.misses[k] }; })
      .sort(function (a, b) { return b.c - a.c; }).slice(0, 3);
    el.side_codes.innerHTML = codes.length
      ? codes.map(function (x) {
        var c = D.CODES[x.k] || { label: x.k };
        return '<div class="pk-f"><b>' + esc(c.label) + '</b><em>' + x.c + '회</em></div>';
      }).join('')
      : '<div class="pk-f"><b>아직 없음</b><em>잘 달리고 있어요</em></div>';
  }

  /* ------------------------------------------------------------------ 칩 */
  function syncChips() {
    if (!el.chips || !S || !S.step) return;
    var st = S.step;
    var html = '', cls = 'chips';
    /* 안내 칩은 쓰지 않는다 — 문 개수·레버 모두 캔버스 안에서 직접 조작 */
    if (st.type === 'signal' || st.type === 'lever') { html = ''; cls = 'chips'; }
    var sig = st.type + '|' + (st.type === 'lever' ? (S.leverTarget > 0 ? 1 : 0) : (S.signalChosen ? S.step.answer : -1));
    if (sig !== S.chipsSig) {
      S.chipsSig = sig;
      el.chips.className = cls;
      el.chips.innerHTML = html;
    }
  }

  function chipAct(act) {
    if (inputBusy() || S.sub.phase !== 'run') return;
    SFX.unlock();
    if (act === 'lever') { pullLever(); return; }
    if (act.indexOf('door') === 0) { chooseDoors(parseInt(act.slice(4), 10)); return; }
  }

  /* ------------------------------------------------------------------ 클리어 */
  function accNow() { return S && S.stageStats.attempts ? S.stageStats.correct / S.stageStats.attempts : 1; }
  /* R8: 정답률은 판 전체(run, 이어하기로 물려받은 시도 포함) 기준 — 클리어 화면·사이드 패널이
     스테이지 한 판만의 정답률을 보여, ②에서 한 번 틀린 뒤 ②를 깨면 클리어 100% vs 리포트 88%처럼
     서로 다른 값으로 찍히던 것 통일 */
  function runAcc() { return (run && run.attempts) ? run.correct / run.attempts : 0; }
  /* 판 전체 기준 최고 콤보 — 클리어 카드·사이드 패널·리포트가 모두 같은 값을 쓴다 */
  function comboBest() { return Math.max((run && run.maxCombo) || 0, (S && S.maxCombo) || 0); }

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
    run.elapsedMs = Math.round(Math.min(ELAPSED_CAP, elapsed()));
    save.elapsedLv[lv] = run.elapsedMs;
    if (S.stageIdx + 1 >= stageList().length) { save.clearedLv[lv] = true; run.cleared = true; writeFinalBest(); }
    var prev = save.stageBestLv[lv][S.stageIdx];
    if (!prev || S.score > prev.score) save.stageBestLv[lv][S.stageIdx] = { score: S.score, grade: gradeOf(acc, S.score) };
    flushMisses();   /* 스테이지 클리어 화면에서 창을 닫거나 이탈해도 그때까지 틀린 오개념은 기록실에 남긴다 */
    writeSave();
    var last = S.stageIdx + 1 >= stageList().length;
    run.carry = S.score;
    el.clear_badge.textContent = last ? '★' : curStage().badge;
    el.clear_title.textContent = last ? '3단원 클리어 — 게이트 러너 완주!' : '스테이지 클리어';
    el.clear_conc.innerHTML = last
      ? '다섯 스테이지를 모두 통과했어요. <b>해 러너 판정</b>부터 <b>판별 신호등</b>, <b>근의 공식 레버</b>까지 손으로 확인했습니다.'
      : '게이트 <b>' + S.solved + '개</b>를 통과하고 다음 구간이 열렸어요.<br><span style="font-size:12.5px;color:#7d8da6">방금 확인한 개념 — ' + esc(stripTags(curStage().concept)) + '</span>';
    el.clear_rows.innerHTML =
      '<div><span>점수</span><b>' + S.score + '</b></div>' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '<em>%</em></b></div>' +
      /* R7: '최고 콤보'는 이어지는 리포트·사이드 패널과 같은 판 전체 최고(run.maxCombo) 기준 —
         종전에는 그 스테이지의 S.maxCombo만 보여 2단계 ③·④ 클리어 4 vs 리포트 5처럼 어긋났다 */
      '<div><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
      '<div><span>게이트</span><b>' + S.solved + '<em>개</em></b></div>';
    el.btn_clear_next.textContent = last ? '수업 리포트 →' : '다음 스테이지 →';
    el.btn_clear_next.dataset.last = last ? '1' : '0';
    el.btn_clear_report.style.display = last ? 'none' : '';
    show('clear');
  }

  function endRun(reason) {
    if (!S || S.phase === 'clear') return;
    S.phase = 'clear';
    SFX.play(reason === 'line' ? 'hurt' : 'clear');
    /* 시간 종료·도로 정지로 판이 끊길 때, 아직 라운드로 마감되지 않은 문항을 total에 한 번만 넣는다 —
       '정답률 33%'인데 '첫 시도 정답 2/5'처럼 분모가 어긋나지 않게. 아무 입력 없이 끝난 판도
       문항 하나를 못 통과한 것으로 세서 '첫 시도 정답 0/0'이 보이지 않게 한다(자정 R5). */
    if (S.round && !S.sub.closed && S.sub.phase === 'run') {
      S.stageStats.total++;
      run.total++;
    }
    /* 챌린지 15문항 돌파는 실패('line')와 리포트 문구를 구분한다 */
    if (mode === 'challenge' && reason !== 'line') run.win = true;
    run.stages.push({
      badge: stageBadge(), name: stageName(),
      firstTry: S.stageStats.firstTry, total: S.stageStats.total,
      attempts: S.stageStats.attempts, correct: S.stageStats.correct
    });
    run.elapsedMs = mode === 'timeattack' ? Math.round(S.limitT * 1000) : Math.round(Math.min(ELAPSED_CAP, elapsed()));
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S.score);
    if (mode === 'timeattack') {
      /* R9: 기록이 아직 없으면 0점으로 끝난 판도 첫 기록으로 남긴다(0점에는 등급 없음 —
         리포트·타이틀이 '아직 기록 없음' 대신 0점 기록을 보여 주게). 0점 첫 기록에는 NEW BEST 없음 */
      var prevTa = own(save.ta, 'score') ? save.ta.score : -1;
      if (prevTa < 0 || S.score > prevTa) {
        save.ta = S.score > 0 ? { score: S.score, grade: grade, accuracy: acc, solved: Math.max(S.solved, save.ta.solved || 0) }
          : { score: 0, accuracy: acc, solved: S.solved };
        run.newBest = S.score > 0;
      } else if (S.solved > (save.ta.solved || 0)) save.ta.solved = S.solved;   /* 점수는 예전 최고, 통과 문항만 늘었다 */
    } else if (mode === 'endless') {
      /* R9: 무한도 0점 첫 기록을 남긴다 — 도로를 다 잃고 0점으로 끝난 첫 판 */
      var prevEn = own(save.endless, 'score') ? save.endless.score : -1;
      if (prevEn < 0 || S.score > prevEn) {
        save.endless = { score: S.score, solved: S.solved };
        run.newBest = S.score > 0;
      } else if (S.solved > (save.endless.solved || 0)) save.endless.solved = S.solved;
    } else if (mode === 'challenge') {
      if (S.solved > (save.challenge.solved || 0) || S.score > (save.challenge.score || 0)) {
        if (S.score > (save.challenge.score || 0) || S.solved > (save.challenge.solved || 0)) run.newBest = true;
        save.challenge = {
          score: Math.max(S.score, save.challenge.score || 0),
          solved: Math.max(S.solved, save.challenge.solved || 0)
        };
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
    if (score >= 2600) return 'S';
    if (score >= 1700) return 'A';
    if (score >= 900) return 'B';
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
    return run.mode === 'timeattack' ? '60초 타임어택 리포트' : (run.mode === 'endless' ? '무한 러너 리포트' : '챌린지 리포트');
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
    var clearedLabel = run.cleared ? '⑤ 판별식과 활용까지'
      : (run.mode !== 'campaign'
        ? (run.mode === 'timeattack' ? '⏱ 60초 타임어택' : (run.mode === 'endless' ? '∞ 무한 러너' : (run.win ? '★ 챌린지 · 15문항 돌파' : '★ 챌린지')))
        : (lastRow ? lastRow.badge + ' ' + lastRow.name + '까지' : '기록 없음'));
    var teacher;
    if (!run.attempts) {
      teacher = '이번 판에는 게이트를 통과하지 못했어요. <b>해를 대입해 0이 되는지</b>부터 다시 짚어 주세요.';
    } else if (misses.length) {
      /* 코드별로 준비한 교사 한 줄(CODES.line)을 그대로 쓴다 — '해를 판정 하나만'처럼 조사가 어색해지지 않게 */
      var c0 = D.CODES[misses[0].code] || {};
      teacher = c0.line || ('오늘은 <b>' + esc(misses[0].label) + '</b> 하나만 다시 짚어 주세요. ' + esc(c0.note || ''));
    } else {
      teacher = '모든 게이트를 한 번에 통과했어요. <b>판별식이 해의 개수를 정하는 까닭</b>을 학생이 직접 설명하게 해 보세요.';
    }
    try {
      if (!(window.ArcadeReport && window.ArcadeReport.mount)) throw new Error('ArcadeReport unavailable');
      window.ArcadeReport.mount(el.report_mount, {
      title: repTitle(),
      unitLabel: '중3 Ⅲ단원 · 이차방정식',
      modeLabel: (run.mode === 'campaign' ? '수업 모드' : (run.mode === 'timeattack' ? '타임어택' : (run.mode === 'endless' ? '무한 러너' : '챌린지')))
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
        { label: '통과한 게이트', value: (run.correct || 0) + '개' },
        { label: '최고 콤보', value: comboBest() + '연속' },
        { label: '남은 도로', value: (S && mode !== 'timeattack' ? S.energy + '/' + S.maxEnergy : '—') }
      ]
      });
    } catch (e) {
      /* 리포트 모듈을 못 불러도 결과 화면은 남는다 */
      el.report_mount.innerHTML = '<div class="report"><div class="rep-head"><h2>' + esc(repTitle()) + '</h2></div>' +
        '<p>등급 <b>' + grade + '</b> · 정답률 <b>' + Math.round(acc * 100) + '%</b> · 점수 <b>' + (S ? S.score : 0) + '점</b></p></div>';
    }
    var score = S ? S.score : 0;
    var modeBest = bestOf(run.mode);
    /* 오답이 하나도 없던 판은 함정 카드 대신 그 판에 한 일을 남긴다.
       R9: 시간만 흘러보내 마치지 못한 게이트가 있으면(firstTry < total) '함정에 걸리지 않았어요'라고
       단정하지 않는다 — 0/1을 '함정에 걸리지 않았어요'라고 쓸 수 없어 실제 수만 적는다 */
    if (!misses.length) {
      var mm = el.report_mount.querySelector('.rep-misses');
      if (mm) {
        mm.innerHTML = '<p class="rep-none">' + (!run.total
          ? '이번 판에는 게이트를 통과하지 못했어요. 해를 대입해 확인하는 것부터 다시 시작해요.'
          : (run.firstTry >= run.total
            ? '이번 판에는 함정에 걸리지 않았어요 — 게이트 ' + run.total + '개를 모두 첫 시도에 통과했습니다.'
            : '이번 판에는 게이트 ' + run.total + '개 중 ' + run.firstTry + '개를 첫 시도에 통과했어요.')) + '</p>';
      }
    }
    var isNew = !!run.newBest && score > 0;   /* 0점 첫 기록에는 NEW BEST 배지를 달지 않는다 */
    /* 첫 0점 판에서 '이 모드 최고 0점'으로 보이지 않게 — 기록이 없으면 없다고 쓴다.
       캠페인은 5스테이지를 다 돌아야 최고 기록(bestLv)으로 저장되므로, 스테이지 중간 리포트의
       아직 저장되지 않은 부분 점수를 '이 모드 최고'라고 부르지 않는다.
       R8: 점수 0점이어도 통과 문항이 있으면 기록이다(타임어택: 1문항 맞힘 + 감점으로 최종 0점 →
       기록실에는 '0점 · 게이트 1개 통과'가 저장되는데 리포트는 '아직 기록이 없어요'라고 했다).
       R9: 0점 완주도 타임어택·무한은 첫 기록으로 남으므로(own 'score' 키 존재) 기록 유무를 따로 본다.
       기록이 정말 없는 판(챌린지 첫 실수 등)만 '아직 기록 없음'으로 보여 준다 */
    var midCampaign = (run.mode === 'campaign' && !run.cleared);
    var modeSolved = run.mode === 'timeattack' ? (save.ta.solved || 0)
      : (run.mode === 'endless' ? (save.endless.solved || 0) : (save.challenge.solved || 0));
    var hasModeRec = run.mode === 'timeattack' ? own(save.ta, 'score')
      : (run.mode === 'endless' ? own(save.endless, 'score')
        : ((save.challenge.solved || 0) > 0 || (save.challenge.score || 0) > 0));
    var solvedLabel = (run.mode === 'challenge' ? modeSolved + '문항' : '게이트 ' + modeSolved + '개') + ' 통과';
    var bestShow = Math.max(modeBest, score);
    var bestTxt = midCampaign
      ? (score > 0 ? '이번 판 ' + score + '점 · 5스테이지를 완주하면 최고 기록으로 저장돼요' : '아직 이 모드 기록이 없어요')
      : ((hasModeRec || score > 0) ? '이 모드 최고 ' + bestShow + '점' : '아직 이 모드 기록이 없어요');
    var comboShown = comboBest();
    el.report_cert.innerHTML =
      '<div class="cert">' +
        (isNew ? '<span class="cert-new">NEW BEST</span>' : '') +
        '<div class="cert-top"><span>PICKLE ARCADE · G3 UNIT 3</span><span>근의 게이트 러너 · ' + tierInfo().name + '</span></div>' +
        '<div class="cert-grade" data-grade="' + grade + '">' + grade + '</div>' +
        '<div class="cert-score">' + score + '<span>점</span></div>' +
        '<div class="cert-rows">' +
          '<div><span>정답률</span><b>' + Math.round(acc * 100) + '%</b></div>' +
          '<div><span>첫 시도 정답</span><b>' + run.firstTry + '/' + run.total + '</b></div>' +
          '<div><span>최고 콤보</span><b>' + comboShown + '</b></div>' +
        '</div>' +
        '<div class="cert-foot">' + new Date().toLocaleDateString('ko-KR') + ' · ' + tierInfo().name + '(' + tierInfo().tag + ') · 이 기기에만 저장됨</div>' +
        '<div class="cert-best">' + bestTxt + '</div>' +
      '</div>';
    el.record_ribbon.classList.toggle('on', !!isNew);
    if (el.btn_report_stage) el.btn_report_stage.textContent = run.mode === 'campaign' ? '스테이지 선택' : '타이틀로';
    var bestParts = [];
    var modeName = run.mode === 'timeattack' ? '타임어택' : (run.mode === 'endless' ? '무한 러너' : '챌린지');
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
      bestParts.push(modeName + ' 최고 0점 · ' + solvedLabel + ' · 진행 ' + progStage() + '/' + stageList().length);
    } else {
      bestParts.push(modeName + ' 최고 ' + modeBest + '점 · 진행 ' + progStage() + '/' + stageList().length
        + (curBest().score ? ' · 수업 모드 최고 ' + curBest().score + '점' : ''));
    }
    bestParts.push(tierInfo().name + '(' + tierInfo().tag + ')');
    el.report_best.textContent = bestParts.join(' · ');
  }

  /* ---------------------------------------------------------------- 난이도 선택
     타이틀의 1단계(쉬움)/2단계(도전) — 잠금 없이 둘 다 바로 고른다(중1·중2·중3 1단원과 같은 UX).
     기본값은 1단계이고, 사용자가 직접 고른 단계만 세이브(tier·tierPicked)에 남긴다.
     난이도 선택에는 토스트를 띄우지 않는다 — 모드 카드를 가리지 않게. */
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

  /* ---------------------------------------------------------------- 타이틀 */
  function paintTitle() {
    var parts = [];
    var b = curBest();
    if (b && b.score) parts.push('최고 <b>' + b.score + '점</b> · ' + esc(b.grade || '-') + '등급');
    if (progStage() > 0) parts.push('진행 <b>' + progStage() + '/' + stageList().length + '</b>' + (progCleared() ? ' (완주)' : ''));
    /* R9: 0점 완주도 타임어택·무한은 기록으로 남는다(own 'score' 키 존재) — 타이틀에 그대로 표시하고,
       빠져 있던 무한 기록도 함께 보여 준다 */
    if (save.ta && own(save.ta, 'score')) parts.push('타임어택 <b>' + esc(save.ta.score) + '점</b>');
    if (save.endless && own(save.endless, 'score')) parts.push('무한 <b>' + esc(save.endless.score) + '점</b>');
    if (save.challenge && save.challenge.solved) parts.push('챌린지 <b>' + save.challenge.solved + '문항</b>');
    el.title_best.innerHTML = parts.length ? parts.join(' · ') : '아직 기록이 없어요 — 첫 게이트로 달려 보세요.';
    /* 완주한 뒤에는 이어하기를 숨긴다 — 누르면 첫 스테이지가 열려 '이어하기'가 오해를 산다.
       R6: 진행이 5/5까지 찼는데 완주 표시만 빠진 손상·옛 저장값(레거시 stage=5 포함)에서도 숨긴다
       — 그 상태에서 startIdx()가 ①로 돌아가 '이어하기'를 눌러도 1스테이지 인트로가 열렸다 */
    var pg = progStage();
    el.btn_continue.style.display = (pg > 0 && pg < stageList().length && !progCleared()) ? '' : 'none';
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
    var stageBars = stageList().map(function (st, i) {
      var b = curStageBest()[i];
      var r = b ? clamp((b.score || 0) / 2400, 0, 1) : 0;
      var cls = r >= 0.8 ? 'fill' : (r >= 0.55 ? 'fill mid' : 'fill low');
      return '<div class="rec-bar"><span class="nm">' + st.badge + ' ' + esc(st.short || st.name) + '</span>' +
        '<span class="track"><span class="' + cls + '" style="width:' + Math.round(r * 100) + '%"></span></span>' +
        '<span class="v">' + (b ? b.score + '점' : '—') + '</span></div>';
    }).join('');
    var cb = curBest();
    el.records_mount.innerHTML =
      '<div class="rec-grid">' +
        '<div class="rec-card"><h4>🎓 수업 모드 최고</h4><div class="big"><b>' + (cb.score || 0) + '</b><span>점</span>' +
          '<span class="grade">' + esc(cb.grade || '-') + '</span></div>' +
          '<p>' + tierInfo().name + '(' + tierInfo().tag + ') · 정답률 ' + (cb.accuracy ? Math.round(cb.accuracy * 100) : 0) + '% · 진행 ' + progStage() + '/' + stageList().length + (progCleared() ? ' (완주)' : '') + '</p></div>' +
        '<div class="rec-card"><h4>⏱ 60초 타임어택</h4><div class="big"><b>' + (save.ta.score || 0) + '</b><span>점</span>' +
          (save.ta.grade ? '<span class="grade">' + esc(save.ta.grade) + '</span>' : '') + '</div>' +
          '<p>게이트 ' + (save.ta.solved || 0) + '개 통과</p></div>' +
        '<div class="rec-card"><h4>∞ 무한 러너</h4><div class="big"><b>' + (save.endless.score || 0) + '</b><span>점</span></div>' +
          '<p>게이트 ' + (save.endless.solved || 0) + '개 통과</p></div>' +
        '<div class="rec-card"><h4>★ 챌린지</h4><div class="big"><b>' + (save.challenge.solved || 0) + '</b><span>문항</span></div>' +
          '<p>최고 ' + (save.challenge.score || 0) + '점 · 실수 1회면 종료 · 15문항 돌파</p></div>' +
        '<div class="rec-card rec-wide"><h4>🚩 스테이지별 최고</h4><div class="rec-bars">' + stageBars + '</div></div>' +
        '<div class="rec-card rec-wide"><h4>🚨 누적 오개념</h4>' +
          (top.length ? '<div class="rec-miss">' + top.map(function (k) {
            var c = D.CODES[k] || { label: k };
            return '<div><b>' + esc(c.label) + '</b><em>' + m[k] + '회</em></div>';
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
    /* 무한·챌린지에서 도로가 0이 된 뒤(0.7초 연출 중)에 일시정지를 누르면
       일시정지 카드를 남긴 채 결과 화면으로 넘어가 다음 판이 잠기던 것 → 바로 결과로 보낸다 */
    if (S.lineOut) { endRun('line'); return; }
    S.paused = true;
    pauseReturnFocus = document.activeElement;
    run.pauseStart = now();
    el.pause.classList.add('on');
    syncModalLock();
    el.pause_stage.textContent = tierInfo().name + ' · ' + stageBadge() + ' ' + stageName();
    el.pause_score.textContent = S.score + '점';
    if (el.btn_pause_restart) el.btn_pause_restart.textContent = mode === 'campaign' ? '이 스테이지 다시' : '처음부터 다시';
    el.pause_rows.innerHTML =
      '<div><span>게이트</span><b>' + S.solved + (mode === 'campaign' ? '/' + S.totalRounds : '') + '</b></div>' +
      /* R9: 일시정지 카드도 클리어·사이드·리포트와 같은 판(run) 전체 기준 — 정답률·최고 콤보를
         판 전체 값으로 보여 준다(전에는 지금 콤보 S.combo만 있어 화면마다 달라 보였다) */
      '<div><span>정답률</span><b>' + ((run && run.attempts) ? Math.round(runAcc() * 100) + '%' : '—') + '</b></div>' +
      '<div><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
      '<div><span>도로</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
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
      if (ae && (el.pause.contains(ae) || ae === el.btn_home || ae === el.btn_pause)) { if (ae.blur) ae.blur(); }
    } catch (e) {}
    /* 일시정지를 연 버튼이 있던 자리로 — 플레이 화면 안이면 포커스를 비우기만 한다(Enter=게이트 확정 유지) */
    if (noFlush) pauseReturnFocus = null;
    else { restoreFocusToGame(pauseReturnFocus); pauseReturnFocus = null; }
    lastTs = 0;
    /* 일시정지 중에 미룬 정답 공개·확정을 재개와 함께 실행 — 다시 시작·나가기 때는 버린다 */
    var q = pauseQ.slice(); pauseQ = [];
    if (!noFlush) q.forEach(function (fn) { try { fn(); } catch (e) {} });
  }

  function restartStage() {
    if (!S) return;
    var st = S.stageStats;
    if (run) {
      /* 비캠페인 '처음부터 다시'로 버린 판에서 틀린 오개념은 기록실에 남긴다(종전에는 run.misses를 0으로
         되돌리며 그대로 사라졌다). 캠페인 '이 스테이지 다시'는 아래 rollback으로 이번 스테이지 몫만 줄어든다. */
      if (mode !== 'campaign') flushMisses();
      run.attempts = Math.max(0, run.attempts - st.attempts);
      run.correct = Math.max(0, run.correct - st.correct);
      run.firstTry = Math.max(0, run.firstTry - st.firstTry);
      run.total = Math.max(0, run.total - st.total);
      Object.keys(st.misses).forEach(function (k) {
        run.misses[k] = (run.misses[k] || 0) - st.misses[k];
        if (run.misses[k] <= 0) delete run.misses[k];
      });
      /* 이미 저장한 몫(run.missMark)도 줄어든 run.misses 안으로 맞춘다 — 다시 틀린 만큼만 새로 센다 */
      Object.keys(run.missMark || {}).forEach(function (k) {
        if (!run.misses[k]) delete run.missMark[k];
        else if (run.missMark[k] > run.misses[k]) run.missMark[k] = run.misses[k];
      });
      /* 버린 시도의 최고 콤보가 판 최고 콤보(run.maxCombo)로 남지 않게 */
      run.maxCombo = S.runMaxBase || 0;
      /* R8: 버린 시도의 시간은 세지 않는다 — 캠페인 '이 스테이지 다시'는 앞서 깬 스테이지들의
         누적만 이어받고, 비캠페인 '처음부터 다시'는 걸린 시간도 처음으로 */
      if (mode === 'campaign') {
        run.priorMs = clampInt(save.elapsedLv[lvKey()], ELAPSED_CAP);
        run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0;
      } else {
        run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0; run.elapsedMs = 0;
      }
    }
    var idx = S.stageIdx;
    var carry = S.scoreBase;
    closePause(true);
    if (el.feed) el.feed.className = 'feed';
    if (mode === 'campaign') { run.carry = carry; startStage(idx); }
    else startStage(0);
  }

  /* 오개념 집계 — 아직 세이브에 넣지 않은 몫(run.missMark 기준 차분)만 더한다.
     종전에는 리포트까지 가야만 저장돼서, 일시정지→나가기·비캠페인 '처음부터 다시'·스테이지 클리어 화면·
     새로고침/창 닫기(pagehide)에서 그때까지 틀린 오개념이 사라졌다. 차분 방식이라 여러 번 불러도
     이중 집계되지 않고, 캠페인 '이 스테이지 다시'로 run.misses가 줄면 missMark도 함께 내려간다. */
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
    if (el.chips) el.chips.innerHTML = '';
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
  function hitAt(x, y) {
    if (!S || !S.hit) return null;
    for (var i = S.hit.length - 1; i >= 0; i--) {
      var h = S.hit[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }

  function pointerDown(e) {
    /* 보조 버튼(우클릭 등)은 선택하지 않는다 — 왼쪽 버튼·터치·펜(button 0)만 */
    if (e.button !== undefined && e.button !== 0) return;
    if (screen !== 'play' || inputBusy() || S.sub.phase !== 'run' || S.sub.lock) return;
    SFX.unlock();
    var p = canvasPoint(e);
    var h = hitAt(p.x, p.y);
    if (!h) return;
    if (h.id === 'runner') { sendRunner(h.i); return; }
    if (h.id === 'door') { chooseDoors(h.n); return; }
    if (h.id === 'lever') {
      if (S.step && S.step.type === 'lever' && S.leverTarget === 0) pullLever();
      return;
    }
  }
  function pointerUp(e) {
    if (screen !== 'play' || !S || S.paused) return;
    if (e && e.pointerType === 'mouse') el.wrap.style.cursor = 'default';
  }
  function pointerMove(e) {
    if (screen !== 'play' || !S || S.paused || !S.hit) return;
    if (e.pointerType !== 'mouse') return;
    var p = canvasPoint(e);
    var h = hitAt(p.x, p.y);
    el.wrap.style.cursor = h ? 'pointer' : 'default';
  }

  function bindInput() {
    var wrap = el.wrap;
    wrap.addEventListener('pointerdown', function (e) { e.preventDefault(); pointerDown(e); });
    wrap.addEventListener('contextmenu', function (e) { e.preventDefault(); });   /* 길게 눌러도 메뉴·우클릭 판정 없음 */
    wrap.addEventListener('pointerup', pointerUp);
    wrap.addEventListener('pointercancel', pointerUp);
    wrap.addEventListener('pointermove', pointerMove);
    if (el.chips) {
      el.chips.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-act]') : null;
        if (b) { SFX.unlock(); chipAct(b.getAttribute('data-act')); }
      });
    }
    document.addEventListener('keydown', function (e) {
      var k = e.key, lk = k.toLowerCase();
      /* 도움말이 열려 있으면 Tab은 도움말 안에서만 돌고, Esc·Enter·Space는 닫기만 한다. 게임 키·뒤 버튼은 먹지 않는다 */
      if (el.help && el.help.classList.contains('on')) {
        if (k === 'Tab') { trapTab(el.help, e); return; }
        if (lk === 'm') { toggleSound(); return; }
        if (k === 'Escape' || k === 'Enter' || k === ' ' || k === 'Spacebar') { e.preventDefault(); closeHelp(); }
        return;
      }
      if (lk === 'm') { toggleSound(); return; }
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
          if (focusedControl(el.pause)) return;   /* 포커스된 창 안 버튼이 눌리게 양보 */
          e.preventDefault(); closePause();
        }
        return;
      }
      /* Enter·Space 연타 가드 — 화면이 바뀌거나 새 문항·새 스텝이 빈 직후의 연타는
         다음 화면의 버튼이나 안 연 게이트를 그냥 넘지 못하게 */
      /* 플레이 중 HUD 버튼(일시정지·홈 등)에 포커스가 있을 때 Enter/Space는 기본 클릭에 양보한다 */
      if (screen === 'play' && S && !S.paused && (k === 'Enter' || k === ' ' || k === 'Spacebar')) {
        var hudF = document.activeElement;
        if (hudF && hudF.closest && hudF.closest('.hud')) return;
      }
      if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
        if (now() - navAt < 420 || (screen === 'play' && now() - stepAt < 300)) { e.preventDefault(); return; }
      }
      /* 화면 안의 버튼·링크에 포커스가 있으면 Enter는 그 버튼의 기본 클릭에 맡긴다
         (난이도 칩·모드 카드·나가기 버튼을 Enter로 눌렀을 때 다른 화면으로 새지 않게) */
      if (screen === 'title' && k === 'Enter') {
        var aeT = document.activeElement;
        if (aeT && aeT.closest && aeT.closest('#diff-pick')) {
          /* 난이도 칩에 포커스가 있을 때: 아직 안 고른 단계면 그 단계만 고르고, 이미 고른 단계면 출발 */
          var want = +(aeT.getAttribute('data-level') || tier);
          if (want !== tier) { e.preventDefault(); setTier(want); return; }
        } else if (focusedControl()) {
          /* 모드 카드·사운드·도움말 등 포커스된 버튼은 그 버튼이 눌리게 양보 */
          return;
        }
        e.preventDefault(); SFX.unlock();
        openIntro(0);
        return;
      }
      if (screen === 'intro' && k === 'Enter') {
        if (focusedControl() && document.activeElement !== el.btn_intro_go) return;
        e.preventDefault(); SFX.unlock();
        newRun('campaign', parseInt(el.btn_intro_go.dataset.idx, 10) || 0);
        return;
      }
      /* 클리어 화면에서도 Enter로 다음 스테이지(마지막이면 리포트)로 이어 간다 */
      if (screen === 'clear' && k === 'Enter') {
        if (focusedControl() && document.activeElement !== el.btn_clear_next) return;
        e.preventDefault(); SFX.unlock();
        if (el.btn_clear_next) el.btn_clear_next.click();
        return;
      }
      if (screen !== 'play' || !S || S.paused || !S.step || S.sub.phase !== 'run') return;
      /* 배너·준비 시간·도로 정지 연출 중에는 게임 키를 받지 않는다(제한 시간이 흐르기 전 입력 방지) */
      if (S.readyT > 0 || S.bannerT > 0 || S.lineOut) {
        if (k === 'Enter' || k === ' ' || k === 'Spacebar') e.preventDefault();
        return;
      }
      var st = S.step;
      if (st.type === 'run') {
        if (k >= '1' && k <= '4') { e.preventDefault(); sendRunner(parseInt(k, 10) - 1); return; }
        if (k === 'Enter' || k === ' ') { e.preventDefault(); confirmGate(); return; }
      } else if (st.type === 'signal') {
        if (k === '0' || k === '1' || k === '2') { e.preventDefault(); chooseDoors(parseInt(k, 10)); return; }
      } else if (st.type === 'lever') {
        if (lk === 'f' || k === 'Enter' || k === ' ') { e.preventDefault(); pullLever(); return; }
      }
    });
    el.btn_help_close && el.btn_help_close.addEventListener('click', function () { SFX.play('click'); closeHelp(); });
    el.btn_how && el.btn_how.addEventListener('click', function () { SFX.unlock(); SFX.play('click'); openHelp(); });
    if (el.help) el.help.addEventListener('click', function (e) { if (e.target === el.help) closeHelp(); });
    el.btn_sound && el.btn_sound.addEventListener('click', toggleSound);
    /* inert 미지원 환경 대비 — 모달 밖으로 포커스가 새면 창 안으로 되돌린다 */
    document.addEventListener('focusin', function (e) {
      if (el.help && el.help.classList.contains('on') && !el.help.contains(e.target)) {
        try { if (el.btn_help_close) el.btn_help_close.focus({ preventScroll: true }); } catch (er) {}
        return;
      }
      if (screen === 'play' && S && S.paused && el.pause && !el.pause.contains(e.target)) {
        try { if (el.btn_resume) el.btn_resume.focus({ preventScroll: true }); } catch (er2) {}
      }
    });
  }

  /* ------------------------------------------------------------------ 모달 포커스
     모달(도움말·일시정지)이 떠 있을 때 Tab 포커스가 그 안에서만 돌게 한다.
     예전에는 Tab이 뒤 화면의 버튼·HUD로 빠져나가 일시정지 중 포커스된 버튼을 Enter로 누르거나
     도움말 뒤 버튼이 눌렸다. 모달을 닫으면 열기 전 포커스로 돌아간다. */
  var helpReturnFocus = null, pauseReturnFocus = null;
  function restoreFocus(elm) {
    /* offsetParent는 position:fixed 요소에서 null이라 getClientRects로 실제 표시를 판단한다 */
    if (elm && elm !== document.body && document.contains(elm) && elm.getClientRects && elm.getClientRects().length) {
      try { elm.focus({ preventScroll: true }); } catch (e) {}
    }
  }
  /* 플레이 화면 버튼으로 포커스를 되돌리면 다음 Enter가 게이트 확정 대신 그 버튼을 누른다 —
     플레이 안에서 모달을 닫을 때는 포커스를 비워 Enter=게이트 확정으로 복귀한다 */
  function restoreFocusToGame(elm) {
    if (screen === 'play' && elm && elm.closest && elm.closest('.screen[data-screen="play"]')) {
      var ae = document.activeElement;
      if (ae && ae !== document.body && ae.blur) { try { ae.blur(); } catch (e) {} }
      return;
    }
    restoreFocus(elm);
  }
  /* 모달 배경 잠금(inert) — 도움말은 .app 밖이라 .app 전체를, 일시정지는 플레이 화면 안에 있어
     창 뒤의 .play-shell만 잠근다(창 자신은 잠그지 않는다) */
  function syncModalLock() {
    var helpOn = !!(el.help && el.help.classList.contains('on'));
    var pauseOn = !!(screen === 'play' && S && S.paused);
    try { if (el.app && 'inert' in el.app) el.app.inert = helpOn; } catch (e) {}
    try { if (el.play_shell && 'inert' in el.play_shell) el.play_shell.inert = pauseOn; } catch (e2) {}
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
  /* 탭·클릭으로 보이는 버튼·링크에 포커스가 있으면 Enter를 그 버튼에 양보한다.
     화면이 바뀌며 숨은 버튼에 남은 포커스는 offsetParent가 null이라 걸러진다. */
  function focusedControl(scope) {
    var a = document.activeElement;
    if (!a || a === document.body || a.offsetParent === null) return false;
    if (a.tagName !== 'BUTTON' && a.tagName !== 'A') return false;
    if (scope && !scope.contains(a)) return false;
    return true;
  }
  function openHelp() {
    if (!el.help) return;
    helpReturnFocus = document.activeElement;
    el.help.classList.add('on');
    syncModalLock();
    try { if (el.btn_help_close) el.btn_help_close.focus({ preventScroll: true }); } catch (e) {}
  }
  function closeHelp() {
    if (!el.help) return;
    var wasOpen = el.help.classList.contains('on');
    el.help.classList.remove('on');
    syncModalLock();
    try { if (document.activeElement && el.help.contains(document.activeElement)) document.activeElement.blur(); } catch (e) {}
    if (wasOpen) { restoreFocusToGame(helpReturnFocus); helpReturnFocus = null; }
  }

  function toggleSound() {
    var on = SFX.toggle();
    if (el.btn_sound) el.btn_sound.textContent = on ? '🔊' : '🔇';
    if (el.btn_pause_sound) el.btn_pause_sound.textContent = on ? '소리 끄기' : '소리 켜기';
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
      b.addEventListener('click', function () { SFX.unlock(); setTier(+b.getAttribute('data-level')); });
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

    el.btn_start.addEventListener('click', function () {
      SFX.unlock(); SFX.play('click');
      openIntro(0);
    });
    el.btn_continue.addEventListener('click', function () {
      SFX.unlock(); SFX.play('click');
      openIntro(startIdx());
    });
    el.btn_timeattack.addEventListener('click', function () { SFX.unlock(); SFX.play('click'); newRun('timeattack', 0); });
    el.btn_endless.addEventListener('click', function () { SFX.unlock(); SFX.play('click'); newRun('endless', 0); });
    el.btn_challenge.addEventListener('click', function () { SFX.unlock(); SFX.play('click'); newRun('challenge', 0); });
    el.btn_records.addEventListener('click', function () { SFX.unlock(); SFX.play('click'); openRecords(); });
    el.btn_records_back.addEventListener('click', function () { SFX.play('click'); show('title'); });
    el.btn_records_campaign.addEventListener('click', function () { SFX.unlock(); SFX.play('click'); openIntro(0); });
    el.btn_records_ta.addEventListener('click', function () { SFX.unlock(); SFX.play('click'); newRun('timeattack', 0); });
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
    el.btn_intro_back.addEventListener('click', function () { SFX.play('click'); show('title'); });
    el.btn_intro_go.addEventListener('click', function () {
      var i = parseInt(el.btn_intro_go.dataset.idx, 10) || 0;
      SFX.unlock(); SFX.play('click');
      newRun('campaign', i);
    });
    el.btn_home.addEventListener('click', openPause);
    el.btn_pause.addEventListener('click', openPause);
    if (el.btn_confirm) el.btn_confirm.addEventListener('click', function () { SFX.unlock(); confirmGate(); });
    el.btn_resume.addEventListener('click', function () { SFX.play('click'); closePause(); });
    el.btn_pause_restart.addEventListener('click', function () { SFX.play('click'); restartStage(); });
    el.btn_pause_sound.addEventListener('click', toggleSound);
    el.btn_pause_exit.addEventListener('click', function () { SFX.play('click'); exitToTitle(); });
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
    /* 다시 플레이 — 방금 끝난 모드를 그대로 다시 시작한다(타임어택 리포트 뒤에 수업 모드가 열리지 않게) */
    el.btn_report_again.addEventListener('click', function () {
      var mm = (run && run.mode) || 'campaign';
      SFX.unlock(); SFX.play('click');
      if (mm === 'campaign') openIntro(0); else newRun(mm, 0);
    });
    el.btn_report_stage.addEventListener('click', function () { SFX.play('click'); paintTitle(); show('title'); });
    el.btn_report_home.addEventListener('click', function () { window.location.href = '../'; });
    if (el.btn_sound) el.btn_sound.textContent = SFX.enabled() ? '🔊' : '🔇';
    /* 휴대폰(≤600px 터치)에서는 키보드 키 안내가 필요 없고, 풀블리드 360px 폭에서는
       긴 키보드 안내가 두 줄로 넘쳐 잘린다 — 손가락 조작만 짧게 한 줄로. 768 태블릿은 그대로 */
    if (el.padhint && window.innerWidth <= 600 && window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
      el.padhint.innerHTML = '<b>러너 탭</b><i>·</i><b>게이트 확정</b><i>·</i><b>문 카드 탭</b><i>·</i><b>레버 탭</b>';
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
    window.addEventListener('resize', function () {
      if (screen === 'play') relayoutSoon();
      else if (screen === 'title') { sizeTitle(); requestAnimationFrame(sizeTitle); }
      else sizeTitle();
    });
    window.addEventListener('orientationchange', function () {
      setTimeout(function () {
        if (screen === 'play') relayoutSoon();
        else if (screen === 'title') sizeTitle();
      }, 160);
    });
    /* 전체 화면 캔버스는 cabinet의 남은 높이를 그대로 쓰므로, HUD·프롬프트·하단 조작
       줄의 높이가 바뀌면(하트 수, 프롬프트 줄 수, 칩 구성) 그 즉시 캔버스를 다시 맞춘다. */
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
      if (document.hidden && screen === 'play' && S && S.phase === 'run' && !S.paused) { flushMisses(); openPause(); }
    });
    /* 새로고침·창 닫기·다른 주소로 이동할 때도 아직 세이브에 넣지 않은 오개념을 남긴다 */
    window.addEventListener('pagehide', function () { if (run) flushMisses(); });

    requestAnimationFrame(frame);
  }

  /* 테스트·검수용 최소 상태 훅 (게임 진행에 영향 없음) */
  window.__arcadeQ = {
    snap: function () {
      if (!S) return { screen: screen, save: save, tier: tier };
      return {
        screen: screen, mode: mode, tier: tier, stage: S.stageIdx, round: S.roundIdx, stepIdx: S.stepIdx,
        kind: S.step ? S.step.type : '', q: S.round ? S.round.q : '',
        solved: S.solved, asked: S.asked, total: S.totalRounds, energy: S.energy, maxEnergy: S.maxEnergy,
        misses: run ? run.misses : {},
        score: S.score, combo: S.combo, timeLeft: +S.timeLeft.toFixed(2), clock: S.clock,
        phase: S.sub ? S.sub.phase : '', paused: S.paused, wrongs: S.sub ? S.sub.wrongs : 0, lock: S.sub ? !!S.sub.lock : false, lineOut: !!S.lineOut,
        doorsOpen: S.doorsOpen, doorsNeeded: S.doorsNeeded, signalLit: S.signalLit,
        signalPending: S.signalPending, lever: +S.lever.toFixed(2),
        runners: S.runners.map(function (r) {
          return { v: r.v, ok: r.ok, opens: r.opens, state: r.state, rect: r.rect };
        }),
        ghost: S.ghost ? S.ghost.v : null,
        boss: S.boss ? { hp: S.boss.hp, line: S.boss.line } : null,
        hit: (S.hit || []).map(function (h) { return { id: h.id, i: h.i, n: h.n, x: Math.round(h.x), y: Math.round(h.y), w: Math.round(h.w), h: Math.round(h.h) }; }),
        view: { w: view.w, h: view.h }, board: B,
        step: S.step || null, roundObj: S.round
      };
    },
    tap: function (x, y) {
      pointerDown({ clientX: x, clientY: y, pointerType: 'mouse', pointerId: 1, preventDefault: function () {} });
      pointerUp({ clientX: x, clientY: y, pointerType: 'mouse', pointerId: 1 });
    },
    tapEl: function (sel) { var b = document.querySelector(sel); if (b) b.click(); },
    send: function (i) { sendRunner(i); },
    confirm: function () { confirmGate(); },
    doors: function (n) { chooseDoors(n); },
    lever: function () { pullLever(); },
    /* 정답 경로 자동 수행(검수용) */
    answer: function () {
      if (!S || !S.step || S.sub.phase !== 'run') return 'no-step';
      var st = S.step;
      if (st.type === 'signal') { chooseDoors(st.answer); return 'signal-' + st.answer; }
      if (st.type === 'lever') { pullLever(); return 'lever'; }
      var idx = -1;
      for (var i = 0; i < S.runners.length; i++) if (S.runners[i].ok && S.runners[i].state === 'idle') { idx = i; break; }
      if (idx >= 0) { sendRunner(idx); return 'runner-' + idx; }
      confirmGate();
      return 'confirm';
    },
    state: function () { return S; },
    elapsed: function () { return elapsed(); },
    setTier: function (n, quiet) { setTier(n, quiet !== false); return tier; },
    tierInfo: function () { return tierInfo(); },
    stageList: function () { return stageList().map(function (st) { return { name: st.name, rounds: st.rounds.length }; }); }
  };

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
