/* ==========================================================================
   arcade/g3/unit7-stat/js/engine.js — 「통계 관제소 Ⅲ · 상자그림 팩트체크」 엔진
   중3 수학 Ⅶ단원 · 통계
   · 평균선(balance): 평균선을 움직여 편차 막대의 합이 0이 되는 곳을 찾는다 (①)
   · 편차 막대(devsum): 자료 점을 탭해 막대를 세우고 합 손잡이를 맞힌다 (①)
   · 제곱 탑(tower): 편차 막대를 탭해 (편차)² 블록 탑을 쌓고 ÷·√로 분산·표준편차 (②⑤)
   · 상자 작업대(five): 다섯 수 카드를 자리에 꽂아 상자그림을 완성한다 (③)
   · 사분위범위 자(iqr): 자의 양 끝을 Q1·Q3로 옮긴다 (③)
   · 판정 도장(corr/verdict/pick/compare): 상관관계·보고서·상자그림·두 집단 비교 (③④⑤)
   · 오답이면 정답 상자그림·점 구름·평균선이 화면에 남고, 리포트에 미니 그림이 남는다
   · 모드: 수업(캠페인 5스테이지 14문항) · 60초 타임어택 · 무한 · 챌린지 · 기록실
   · 난이도: 타이틀에서 1단계(쉬움, 기본) / 2단계(도전, 기존) 잠금 없이 선택(.dp-chip)
   ========================================================================== */
(function () {
  'use strict';

  var D = window.StatData, A = window.Art7, SFX = window.SFX7;
  var KEY = D.GAME.saveKey;
  var SAVE_VERSION = 2;
  var navAt = 0;   /* 화면을 막 넘긴 직후 Enter 연타로 다음 화면까지 건너뛰지 않게 하는 시각 */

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
    'chips', 'padhint', 'stage-banner', 'pause', 'pause-stage', 'pause-score', 'pause-rows',
    'btn-resume', 'btn-pause-restart', 'btn-pause-sound', 'btn-pause-exit',
    'report-mount', 'report-charts', 'report-cert', 'report-best', 'record-ribbon', 'btn-report-again', 'btn-report-stage',
    'btn-report-home', 'records-mount', 'btn-records-back', 'btn-records-campaign', 'btn-records-ta',
    'btn-records-clear', 'diff-pick', 'diff-note', 'hud-lv', 'help-level', 'fact-count', 'fact-time', 'mode-endless-sub', 'mode-ta-sub',
    'play-head', 'records-sub'].forEach(function (k) { el[k.replace(/-/g, '_')] = $(k); });

  var ctx = el.cv.getContext('2d');
  var tctx = el.cv_title ? el.cv_title.getContext('2d') : null;

  var screen = 'title';
  var mode = 'campaign';
  var tier = 1;   /* 지금 고른 단계 — 1단계(쉬움, 기본) / 2단계(도전, 기존) */
  var S = null, run = null;
  var save = null;
  var view = { w: 360, h: 620, dpr: 1, tall: true, full: false };
  var B = { x: 0, y: 0, w: 360, h: 620 };
  var lastTs = 0;

  var FIVE_KEYS = ['min', 'q1', 'med', 'q3', 'max'];

  /* ------------------------------------------------------------------ save
     세이브 v2 — 1단계(쉬움)와 2단계(도전)의 진행(stageLv)·완주(clearedLv)·
     최고 점수(bestLv)·스테이지별 최고(stageBestLv)를 단계별로 따로 저장한다.
     v1 평면 세이브(stage·cleared·best·stageBest)는 그 기록이 있던 단계 자리로 옮긴다. */
  function defaultSave() {
    return {
      version: SAVE_VERSION, tier: 1, tierPicked: false, plays: 0,
      stage: 0, cleared: false, best: {},   /* 하위 호환 요약 — 난이도별 값에서 syncSummary()가 다시 계산한다 */
      stageLv: { '1': 0, '2': 0 }, clearedLv: { '1': false, '2': false },
      bestLv: { '1': {}, '2': {} }, stageBestLv: { '1': {}, '2': {} },
      ta: {}, endless: {}, challenge: {}, misses: {},
      /* R8: 단계별 누적 걸린 시간(ms) — 이어하기로 돌아와도 앞서 깬 스테이지의 시간까지 합친다 */
      elapsedLv: { '1': 0, '2': 0 }, updatedAt: ''
    };
  }
  /* 손상·구버전 저장값 방어 — 배열·null·문자열·숫자가 들어와도 읽는 쪽(기록실·리포트)이
     깨지지 않게 모양을 맞춘다. 예전에는 updatedAt이 숫자면 기록실이 slice에서 멈췄고,
     stageLv가 배열이면 다음 저장에서 진행이 []로 사라졌다.
     이 단원은 공용 ArcadeSave.read(KEY, null)로 원본 JSON을 그대로 읽는다 — 기본값에 null
     체크포인트가 없어 Phase B(c37b9b5) merge 회귀(null 기본값이 저장 객체를 덮어 null로 되돌림)의
     영향을 받지 않는다. */
  function plainObj(v) { return (v && typeof v === 'object' && !Array.isArray(v)) ? v : null; }
  /* R8: 저장값은 자기 키(hasOwnProperty)만 읽는다 — '__proto__'·'constructor'·'hasOwnProperty'
     같은 열쇠가 섞여도 진행·기록으로 새지 않게 */
  function own(o, k) { return !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k); }
  function safeKey(k) { return k !== '__proto__' && k !== 'constructor' && k !== 'prototype' && k !== 'hasOwnProperty' && k !== 'toString' && k !== 'valueOf'; }
  function hasCode(k) { return !!D.CODES && Object.prototype.hasOwnProperty.call(D.CODES, k); }
  /* 키 순서와 무관하게 비교용 문자열 — 정제 결과가 저장된 원본과 같은지(즉시 재저장 필요 여부) 판단 */
  function stableStr(v) {
    if (v === undefined) return 'null';
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(stableStr).join(',') + ']';
    return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + stableStr(v[k]); }).join(',') + '}';
  }
  /* 숫자 칸 정제 — 숫자(또는 숫자 문자열)만, 양의 정수로 내림, 상한 있게. 불리언·배열·태그 문자열·거대 수는 버린다 */
  var MAX_SCORE = 9999999, MAX_COUNT = 9999, MAX_PLAYS = 99999, MAX_MISS = 9999, MAX_ELAPSED = 21600000;   /* 거대 수(1e15·'9e99')가 점수·문항 수로 그대로 보이지 않게. 시간은 6시간 상한 */
  function numOf(v, cap) {
    if (v === null || v === undefined || typeof v === 'boolean' || typeof v === 'object') return 0;
    var n = (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')) ? Number(v) : NaN;
    if (!isFinite(n) || n <= 0) return 0;
    var max = cap === undefined ? MAX_COUNT : cap;
    return Math.min(max, Math.floor(n));
  }
  function capNum(v, max) { return Math.min(max, numOf(v, max)); }
  function strOf(v) { return typeof v === 'string' ? v : ''; }
  /* 등급은 S·A·B·C 넷 중 하나만 — 손상된 저장값의 임의 문자열이 등급 자리에 그대로 보이지 않게 */
  function gradeOfRaw(v) { return (typeof v === 'string' && /^[SABC]$/.test(v)) ? v : '-'; }
  function gradeOpt(v) { return (typeof v === 'string' && /^[SABC]$/.test(v)) ? v : ''; }
  function cleanAcc(v) { return (typeof v === 'number' && isFinite(v)) ? Math.max(0, Math.min(1, v)) : 0; }
  /* 숫자로 읽히는 진짜 값인가 — '9e99'·-5·true 같은 잡값은 0으로 둔갑시키지 않는다(0점 기록으로 오인 방지) */
  function numOk(v) {
    if (typeof v === 'number') return isFinite(v) && v >= 0;
    return typeof v === 'string' && /^\d+$/.test(v.trim());
  }
  /* R9: 타임어택·무한·챌린지 기록 정제 — 아는 칸(score·solved·accuracy·grade)만 자기 키로 옮긴다.
     0점으로 끝난 타임어택·무한도 첫 기록으로 남으므로(own 'score'/'solved' 키 존재) 점수 0 기록을
     빈 기록({})으로 버리지 않는다. 0점 기록에는 등급이 없다(grade 없음). */
  function cleanStat(v, kind) {
    var o = plainObj(v);
    if (!o) return {};
    var hasScore = own(o, 'score') && numOk(o.score), hasSolved = own(o, 'solved') && numOk(o.solved);
    var sc = hasScore ? numOf(o.score, MAX_SCORE) : 0;
    var sv = hasSolved ? numOf(o.solved, MAX_COUNT) : 0;
    if (kind === 'challenge') {
      if (sc <= 0 && sv <= 0) return {};
      return { score: sc, solved: sv };
    }
    if (!hasScore && !hasSolved) return {};
    var out = { score: sc, solved: sv };
    if (kind === 'timeattack') out.accuracy = own(o, 'accuracy') ? cleanAcc(o.accuracy) : 0;
    if (own(o, 'grade')) {
      var g = gradeOpt(o.grade);
      if (g && sc > 0) out.grade = g;
    }
    return out;
  }
  /* 마지막 저장 시각은 nowIso()와 같은 ISO 형식만 받는다 */
  function isoOf(v) { return (typeof v === 'string' && v.length <= 40 && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/.test(v)) ? v : ''; }
  function missMap(v) {
    var out = {}, o = plainObj(v);
    if (o) {
      Object.keys(o).forEach(function (k) {
        if (!safeKey(k) || !own(o, k) || !hasCode(k)) return;   /* 모르는 코드·악의 문자열이 기록실에 원시 코드로 새지 않게 버린다 */
        var n = numOf(o[k], MAX_MISS);
        if (n > 0) out[k] = n;
      });
    }
    return out;
  }
  function bestOfRaw(v) {
    var o = plainObj(v);
    if (!o) return {};
    var sc = numOf(own(o, 'score') ? o.score : 0, MAX_SCORE);
    /* 점수가 없으면 빈 기록으로 둔다 — 예전에는 점수 0에 등급만 'S'인 손상 저장값이 '0점 S'로 찍혔다 */
    if (sc <= 0) return {};
    var acc = (own(o, 'accuracy') && typeof o.accuracy === 'number' && isFinite(o.accuracy)) ? Math.max(0, Math.min(1, o.accuracy)) : 0;
    return { score: sc, grade: gradeOfRaw(own(o, 'grade') ? o.grade : ''), accuracy: acc, tier: own(o, 'tier') && o.tier === 2 ? 2 : 1 };
  }
  function stageBestMap(v) {
    var out = {}, o = plainObj(v);
    if (!o) return out;
    Object.keys(o).forEach(function (k) {
      if (!safeKey(k) || !own(o, k) || !/^\d{1,2}$/.test(k)) return;   /* 단계 자리는 1~5(0~4) 숫자만 */
      var idx = parseInt(k, 10);
      if (!(idx >= 0 && idx < D.STAGES.length)) return;
      var e = plainObj(o[k]);
      if (!e) return;
      var sc = numOf(own(e, 'score') ? e.score : 0, MAX_SCORE);
      if (sc > 0) out[String(idx)] = { score: sc, grade: gradeOfRaw(own(e, 'grade') ? e.grade : '') };
    });
    return out;
  }
  function loadSave() {
    var stored = window.ArcadeSave.read(KEY, null);
    var raw = plainObj(stored);
    save = defaultSave();
    if (raw) {
      save.version = SAVE_VERSION;
      save.tierPicked = own(raw, 'tierPicked') && raw.tierPicked === true;   /* 문자열 'yes' 같은 참 같은 값은 2단계 선택으로 치지 않는다 */
      save.tier = (save.tierPicked && own(raw, 'tier') && raw.tier === 2) ? 2 : 1;
      save.plays = numOf(own(raw, 'plays') ? raw.plays : 0, MAX_PLAYS);   /* 손상된 저장값의 1e12 같은 판 수가 그대로 보이지 않게 */
      var sl = own(raw, 'stageLv') ? plainObj(raw.stageLv) : null;
      var cl = own(raw, 'clearedLv') ? plainObj(raw.clearedLv) : null;
      var bl = own(raw, 'bestLv') ? plainObj(raw.bestLv) : null;
      var sbl = own(raw, 'stageBestLv') ? plainObj(raw.stageBestLv) : null;
      if (sl) {
        ['1', '2'].forEach(function (k) {
          save.stageLv[k] = numOf(own(sl, k) ? sl[k] : 0, D.STAGES.length);
          save.clearedLv[k] = !!(cl && own(cl, k) && cl[k] === true);
          /* 완주 표시가 있으면 진행도도 5/5로 — '진행 1/5 (완주)'처럼 어긋나 보이지 않게 */
          if (save.clearedLv[k]) save.stageLv[k] = D.STAGES.length;
          save.bestLv[k] = bestOfRaw(bl && own(bl, k) ? bl[k] : null);
          save.stageBestLv[k] = stageBestMap(sbl && own(sbl, k) ? sbl[k] : null);
        });
        /* 난이도별 값과 어긋난 옛 최상위 요약값(stage·cleared·best)이 더 크면 그때 고른 단계에 합친다 */
        var kLeg = save.tier === 2 ? '2' : '1';
        var legStage = numOf(own(raw, 'stage') ? raw.stage : 0, D.STAGES.length);
        if (legStage > Math.max(save.stageLv['1'], save.stageLv['2'])) save.stageLv[kLeg] = legStage;
        if (own(raw, 'cleared') && raw.cleared === true && !save.clearedLv['1'] && !save.clearedLv['2']) { save.clearedLv[kLeg] = true; save.stageLv[kLeg] = D.STAGES.length; }
        var legBest = bestOfRaw(own(raw, 'best') ? raw.best : null);
        if (legBest.score && !save.bestLv['1'].score && !save.bestLv['2'].score) save.bestLv[kLeg] = legBest;
      } else if (raw.version !== SAVE_VERSION) {
        /* v1 → v2: 저장돼 있던 단계 자리로 옮긴다 */
        var k0 = save.tier === 2 ? '2' : '1';
        save.stageLv[k0] = numOf(own(raw, 'stage') ? raw.stage : 0, D.STAGES.length);
        save.clearedLv[k0] = own(raw, 'cleared') && raw.cleared === true;
        if (save.clearedLv[k0]) save.stageLv[k0] = D.STAGES.length;
        save.bestLv[k0] = bestOfRaw(own(raw, 'best') ? raw.best : null);
        save.stageBestLv[k0] = stageBestMap(own(raw, 'stageBest') ? raw.stageBest : null);
      }
      /* R9: 0점으로 끝난 타임어택·무한도 첫 기록이므로 cleanStat이 0점 기록을 보존한다 */
      save.ta = cleanStat(own(raw, 'ta') ? raw.ta : (own(raw, 'timeattack') ? raw.timeattack : null), 'timeattack');
      save.endless = cleanStat(own(raw, 'endless') ? raw.endless : null, 'endless');
      save.challenge = cleanStat(own(raw, 'challenge') ? raw.challenge : null, 'challenge');
      save.misses = missMap(own(raw, 'misses') ? raw.misses : null);
      /* R8: 단계별 누적 걸린 시간 — 0..6시간 정수만 */
      var elRaw = own(raw, 'elapsedLv') ? plainObj(raw.elapsedLv) : null;
      ['1', '2'].forEach(function (k) { save.elapsedLv[k] = elRaw ? numOf(own(elRaw, k) ? elRaw[k] : 0, MAX_ELAPSED) : 0; });
      save.updatedAt = own(raw, 'updatedAt') ? isoOf(raw.updatedAt) : '';
    }
    syncSummary();
    /* 기본은 1단계(쉬움) — 타이틀에서 2단계를 직접 고른 기록(tierPicked)이 있을 때만 2단계로 기억한다. */
    tier = (save.tierPicked && save.tier === 2) ? 2 : 1;
    /* R8: 정제한 결과가 저장된 원본과 다르면(상한 넘은 점수·거대 수·프로토타입 열쇠·잘못된 모양)
       바로 다시 써 둔다 — 화면만 정리되고 저장·허브 요약에는 손상값이 남던 것.
       정상 저장은 키 순서와 무관하게 같으므로 다시 쓰지 않는다(updatedAt 유지) */
    var hasStored = false;
    try { hasStored = window.localStorage.getItem(KEY) !== null; } catch (e0) { hasStored = false; }
    if (hasStored && stableStr(stored) !== stableStr(save)) writeSave();
  }
  /* 하위 호환 요약값 — 중3 허브(hub.js)와 옛 기록이 읽는 최상위 stage·cleared·best 를
     난이도별 값(stageLv·clearedLv·bestLv)에서 항상 다시 계산해 채운다(예전에는 stageLv만 써서
     허브가 이 단원을 '시작 전'으로 봤다). 진행도는 두 단계 중 최대, 클리어는 둘 중 하나라도 true,
     best 는 score 가 더 높은 객체. 1단계로 바꿔도 2단계의 높은 진행·기록이 요약값에서 사라지지 않는다. */
  function syncSummary() {
    var n = D.STAGES.length;
    var s1 = Math.max(0, Math.min(n, parseInt(save.stageLv && save.stageLv['1'], 10) || 0));
    var s2 = Math.max(0, Math.min(n, parseInt(save.stageLv && save.stageLv['2'], 10) || 0));
    save.stage = Math.max(s1, s2);
    save.cleared = !!(save.clearedLv && (save.clearedLv['1'] || save.clearedLv['2']));
    var b1 = (save.bestLv && save.bestLv['1']) || {}, b2 = (save.bestLv && save.bestLv['2']) || {};
    var top = numOf(b2.score, MAX_SCORE) > numOf(b1.score, MAX_SCORE) ? b2 : b1;
    var accT = (typeof top.accuracy === 'number' && isFinite(top.accuracy)) ? Math.max(0, Math.min(1, top.accuracy)) : 0;
    save.best = numOf(top.score, MAX_SCORE)
      ? { score: numOf(top.score, MAX_SCORE), grade: top.grade ? gradeOfRaw(top.grade) : '', accuracy: accT, tier: top.tier === 2 ? 2 : 1 }
      : {};
  }
  function lvKey() { return tier === 2 ? '2' : '1'; }
  function progStage() { return Math.max(0, Math.min(stageList().length, parseInt(save.stageLv[lvKey()], 10) || 0)); }
  function progCleared() { return !!save.clearedLv[lvKey()]; }
  function curBest() { return save.bestLv[lvKey()] || {}; }
  function curStageBest() { return save.stageBestLv[lvKey()] || {}; }
  function writeSave() {
    save.version = SAVE_VERSION;
    save.tier = tier;
    syncSummary();                       /* 최상위 stage·cleared·best는 항상 두 단계 통합 요약값으로 */
    save.updatedAt = window.ArcadeSave.nowIso();
    window.ArcadeSave.write(KEY, save);
  }

  /* --------------------------------------------------- 난이도 1단계 / 2단계
     1단계(쉬움)는 data.js의 사본(STAGES_EASY, 13문항)과 개념 확인 생성 풀을 쓰고,
     제한 시간 1.5배, 전원 한 칸 더, 실수 3번까지, 준비 시간 0.42초, 보스 2문항(HP 2)이다.
     2단계(도전)는 원본 STAGES(14문항)·생성 풀·제한 시간·실수 2번·보스 3문항 그대로(기존 난이도). */
  function tierInfo() { return D.tierInfo(tier); }
  function stageList() { return D.stagesFor ? D.stagesFor(tier) : D.STAGES; }
  function tierTotal() {
    var list = stageList(), n = 0;
    for (var i = 0; i < list.length; i++) n += list[i].rounds.length;
    return n;
  }
  function maxWrongs() { return tier === 1 ? 3 : 2; }   /* 이만큼 틀리면 정답을 공개하고 넘어간다 */
  function easeClock(base) { return tier === 1 ? Math.round(base * 1.5 * 10) / 10 : base; }

  /* ------------------------------------------------------------------ util */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function escKeepB(s) { return esc(s).replace(/&lt;b&gt;/g, '<b>').replace(/&lt;\/b&gt;/g, '</b>'); }
  function stripTags(s) { return String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); }
  /* 숫자 뒤 조사 — 마지막 자리 수의 읽기(영·일·삼·육·칠·팔에 받침)로 고른다.
     2 예요, 4 예요, 8 이에요, 10 이에요 처럼 숫자마다 달라지는 '이에요/예요', '을/를', '과/와'를 고른다 */
  function numJosa(v, withB, noB) {
    var s = String(typeof v === 'number' ? Math.round(v * 100) / 100 : v);
    return /[013678]/.test(s.charAt(s.length - 1)) ? withB : noB;
  }
  /* 한글 낱말 뒤 조사 — 마지막 글자에 받침이 있으면 withB(이·은·을…), 없으면 noB(가·는·를…) */
  function korJosa(word, withB, noB) {
    var s = String(word || ''), c = s.charCodeAt(s.length - 1);
    if (!(c >= 0xAC00 && c <= 0xD7A3)) return noB;
    return ((c - 0xAC00) % 28) ? withB : noB;
  }
  function now() { return Date.now(); }
  function elapsed() {
    if (!run) return 0;
    var p = run.pauseStart ? now() - run.pauseStart : 0;
    /* R8: 이어하기로 돌아온 판은 앞서 깬 스테이지들의 누적 시간(priorMs)을 더한다 */
    return Math.max(0, now() - run.startAt - run.pauseMs - p + (run.priorMs || 0));
  }

  /* --------------------------------------------------------------- 화면 전환 */
  function show(name) {
    screen = name;
    var list = document.querySelectorAll('.screen');
    for (var i = 0; i < list.length; i++) {
      list[i].classList.toggle('on', list[i].getAttribute('data-screen') === name);
    }
    document.body.classList.toggle('playing', name === 'play');
    if (name === 'play') layout();
    else document.body.classList.remove('fever');
    /* R6: 타이틀로 돌아올 때 미리보기 캔버스를 실제 상자 크기로 다시 잰다 — 숨은 타이틀의
       상자 0을 320×320 기본값으로 굳히거나 회전 전 크기를 그대로 두어 그림이 찌그러졌다 */
    if (name === 'title') { sizeTitle(); requestAnimationFrame(function () { if (screen === 'title') sizeTitle(); }); }
    placeToast();
    window.scrollTo(0, 0);
  }
  /* 화면을 막 넘긴 직후 Enter 연타로 다음 화면까지 건너뛰지 않게 잠깐 막는다 */
  function guardNav(ms) {
    var t = now();
    if (t - navAt < (ms || 320)) return false;
    navAt = t;
    return true;
  }
  /* 플레이 중 토스트는 캔버스 아래 안내 자리(피드백 카드와 같은 자리)에 앉히고,
     피드백 카드가 떠 있으면 그 카드 위로 비켜 둔다 — 두 문장이 겹쳐 읽히지 않게. */
  function placeToast() {
    var t = el.toast;
    if (!t) return;
    if (!t.classList.contains('show') || screen !== 'play' || !el.wrap) { t.style.bottom = ''; return; }
    var wr = el.wrap.getBoundingClientRect();
    var bottomPx = Math.max(12, window.innerHeight - wr.bottom + 10);
    if (el.feed && el.feed.classList.contains('on')) {
      var fr = el.feed.getBoundingClientRect();
      bottomPx = Math.max(bottomPx, window.innerHeight - fr.top + 8);
    }
    t.style.bottom = Math.round(bottomPx) + 'px';
  }
  function toast(msg) {
    if (!el.toast) return;
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    placeToast();
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.toast.classList.remove('show'); }, 2300);
  }
  function comboPop(txt) {
    el.combo_pop.textContent = txt;
    el.combo_pop.classList.remove('show');
    void el.combo_pop.offsetWidth;
    el.combo_pop.classList.add('show');
  }

  /* ---------------------------------------------------------------- 레이아웃 */
  function sizeTitle() {
    if (!el.cv_title || !tctx) return;
    var box = el.cv_title.parentNode.getBoundingClientRect();
    /* 숨은 화면에서는 상자가 0 — 320×320 기본값으로 굳히지 말고 그대로 둔다(보일 때 show('title')이 다시 잰다) */
    var w = Math.round(box.width), h = Math.round(box.height);
    if (!w || !h) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    el.cv_title.width = Math.round(w * dpr);
    el.cv_title.height = Math.round(h * dpr);
    tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    el.cv_title._w = w; el.cv_title._h = h;
  }

  function boardRect(w, h) {
    if (w / h > 1.12) return { x: w * 0.09, y: h * 0.040, w: w * 0.82, h: h * 0.920 };
    return { x: w * 0.026, y: h * 0.012, w: w * 0.948, h: h * 0.976 };
  }

  function layout() {
    var ctlEl = document.querySelector('.controls');
    var cw = Math.max(200, el.cabinet.clientWidth || 360);
    var ctlH = ctlEl ? ctlEl.offsetHeight : 40;
    var cabTop = el.cabinet.getBoundingClientRect().top + (window.scrollY || 0);
    /* 최소 가용 높이 하한 220은 568×320 가로(실제 남는 높이 188)에서 캔버스를 552×220으로
       부풀려 캐비닛(194) 밖으로 13px씩 삐져나오게 했다 — 하한을 낮춰 실제 남는 높이를 쓴다 */
    var avail = Math.max(120, window.innerHeight - cabTop - ctlH - 10);
    var vw = window.innerWidth, vh = window.innerHeight;
    /* 모바일 풀블리드: 600px 이하 세로 화면에서는 캔버스가 좌우 여백·흰 액자 없이
       화면 폭을 그대로 꽉 채우고, 높이는 cabinet의 남은 세로 공간을 모두 쓴다.
       종전 0.60 고정 비율은 360×640에서 폭 291px(80.8%), 360×740·390×844에서도
       좌우 여백과 액자 테두리가 남았다. park.css 풀블리드 규칙과 같은 기준.
       768 태블릿·PC 와이드(1280×720·1920×945)와 가로로 눕힌 휴대폰은 기존 그대로 둔다. */
    var fullBleed = vw <= 600 && vh >= vw;
    var asp, w, h;
    if (fullBleed) {
      /* CSS(@media ≤600px 세로)에서 screen 좌우 패딩·cabinet 패딩이 0이고
         cabinet이 flex:1 1 0이므로, cabinet의 client 크기가 곧 화면에 꽉 찬
         캔버스 크기다 */
      w = Math.floor(el.cabinet.clientWidth || vw);
      var cabH = el.cabinet.clientHeight;
      if (!cabH || cabH < 120) cabH = avail;
      h = Math.floor(cabH);
      w = Math.max(240, w); h = Math.max(220, h);
      asp = w / h;
    } else {
      var ch = avail;
      /* 가로로 눕힌 작은 화면(740×420·844×390 등)도 캔버스를 넓게 쓴다 — 0.60 세로 틀로
         가두면 폭 240px 상자에 갇혀 좌우가 비었다 */
      var wideLand = vw >= 520 && vw > vh * 1.3;
      if (vw >= 1024) asp = clamp(cw / ch, 1.08, 1.52);
      else if (wideLand) asp = clamp(cw / ch, 1.30, 2.60);
      else if (vw >= 768) asp = (cw / ch > 1.15) ? 1.38 : 0.82;
      else asp = 0.60;
      w = Math.min(cw, vw - 8), h = w / asp;
      if (h > ch) { h = ch; w = h * asp; }
      /* 최소 크기는 가용 공간을 넘지 않게 — 짧은 화면에서 300px 하한이 카드를 화면 밖으로 밀었다 */
      w = Math.max(Math.min(240, vw - 8), Math.round(w));
      h = Math.max(Math.min(300, ch), Math.round(h));
      if (h > ch) h = Math.floor(ch);
      if (w > Math.round(h * asp)) w = Math.round(h * asp);
      if (w > vw - 8) w = vw - 8;
    }
    el.wrap.style.width = w + 'px';
    el.wrap.style.height = h + 'px';
    el.wrap.style.maxWidth = '100%';

    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var pxW = Math.round(w * dpr), pxH = Math.round(h * dpr);
    /* 캔버스 픽셀 크기가 그대로면 bitmap을 다시 잡지 않는다 — relayoutSoon·ResizeObserver가
       여러 번 불려도 같은 크기로 canvas.width를 되돌리면 그때마다 bitmap을 비워 깜빡인다 */
    if (el.cv.width !== pxW || el.cv.height !== pxH) {
      el.cv.width = pxW;
      el.cv.height = pxH;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    view.w = w; view.h = h; view.dpr = dpr; view.tall = h > w * 1.08; view.full = fullBleed;
    B = boardRect(w, h);
    if (tctx) sizeTitle();
  }

  /* ------------------------------------------------------------------ 시작 */
  function newRun(m, stageIdx) {
    mode = m;
    /* R8: 이어하기(진행 중인 다음 스테이지부터)는 앞서 깬 스테이지들의 누적 시간을 물려받는다.
       1스테이지부터 새로 시작하는 판('관측 시작'·'다시 플레이')은 누적을 0에서 새로 센다. */
    var si = stageIdx || 0, prior = 0;
    if (mode === 'campaign') {
      if (si > 0) prior = numOf(save.elapsedLv[lvKey()], MAX_ELAPSED);
      else save.elapsedLv[lvKey()] = 0;
    }
    run = {
      mode: m, startAt: now(), pauseMs: 0, pauseStart: 0, priorMs: prior, stages: [], misses: {}, drawn: [],
      attempts: 0, correct: 0, firstTry: 0, total: 0, cleared: false, carry: 0, elapsedMs: 0,
      newBest: false, bestSaved: false, missSaved: false
    };
    save.plays = Math.min(MAX_PLAYS, (save.plays || 0) + 1);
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
    if (mode === 'campaign' && st.boss) energy = tier === 1 ? 4 : 3;

    S = {
      mode: mode,
      stageIdx: mode === 'campaign' ? clamp(idx, 0, list.length - 1) : 0,
      phase: 'run',
      paused: false,
      t: 0,
      roundIdx: 0,
      rounds: mode === 'campaign' ? st.rounds.slice()
        : (mode === 'timeattack' ? D.timeAttackPool(tier === 1) : []),
      round: null, step: null, sv: null,
      energy: energy, maxEnergy: Math.max(energy, 1),
      score: (mode === 'campaign' && run && run.carry) ? run.carry : 0,
      scoreBase: (mode === 'campaign' && run && run.carry) ? run.carry : 0,
      combo: 0, maxCombo: 0, feverT: 0,
      solved: 0, totalRounds: mode === 'campaign' ? st.rounds.length : 0,
      shake: 0, flash: 0, flashColor: '#ffd166',
      sub: { phase: 'run', wrongs: 0, doneT: 0, settled: false, timedOut: false, waitT: 0, waitKind: '', waitReset: null, timeoutT: 0 },
      stageStats: { attempts: 0, correct: 0, firstTry: 0, total: 0, misses: {} },
      timeLeft: 0, clock: 0, limitT: 0, readyT: 0.35, bannerT: 1.9, endT: 0, lastWall: 0,
      drawnBase: (run && run.drawn) ? run.drawn.length : 0,   /* '이 스테이지 다시'로 되돌릴 때 이번 스테이지에 그린 그림만 지우는 기준 */
      hits: [], labels: [], sparks: [],
      boss: mode === 'campaign' && st.boss ? { hp: st.rounds.length, max: st.rounds.length, hit: 0 } : null,
      chipsSig: ''
    };
    layout();
    show('play');
    /* 새 스테이지·새 판은 피버 0부터 — 피버 중 '이 스테이지 다시'·'처음부터 다시'를 누르면
       새 S의 feverT는 0인데 body.fever 금빛 테두리가 판 내내 남았다 */
    document.body.classList.remove('fever');
    syncHud(); syncSide(); syncChips();
    requestAnimationFrame(layout);
    if (mode === 'campaign' || mode === 'timeattack') beginRound(0);
    else nextGenerated();
    showBanner();
    /* 상태 칩·하트 수처럼 동기화 직후에 높이가 정해지는 DOM을 반영해 한 번 더 맞춘다 */
    setTimeout(function () { if (screen === 'play') layout(); }, 160);
    SFX.play(S.boss ? 'bossSpawn' : 'start');
    if (SFX.bgmStart) SFX.bgmStart();
  }

  function curStage() { var list = stageList(); return list[S ? S.stageIdx : 0] || list[0]; }
  function stageName() {
    if (mode === 'campaign') return curStage().name;
    if (mode === 'timeattack') return '60초 타임어택';
    if (mode === 'endless') return '무한 관측';
    return '챌린지 팩트체크';
  }
  function stageBadge() {
    if (mode === 'campaign') return curStage().badge;
    if (mode === 'timeattack') return '⏱';
    if (mode === 'endless') return '∞';
    return '★';
  }
  function showBanner(ms) {
    if (!el.stage_banner) return;
    el.stage_banner.innerHTML = '<b>' + esc(stageBadge()) + '</b><span>' + esc(stageName()) + '</span>';
    el.stage_banner.classList.remove('on');
    void el.stage_banner.offsetWidth;
    el.stage_banner.classList.add('on');
    var dur = (ms && ms > 0) ? ms : 1900;
    if (S) S.bannerT = dur / 1000;   /* 배너가 안내 문장 자리를 막는 동안에는 제한 시간·60초 시계·입력을 멈춘다 */
    if (el.play_head) el.play_head.classList.add('banner-on');
    clearTimeout(showBanner._t);
    showBanner._t = setTimeout(function () {
      if (el.stage_banner) el.stage_banner.classList.remove('on');
      if (el.play_head) el.play_head.classList.remove('banner-on');
    }, dur);
  }

  /* -------------------------------------------------------------- 라운드/스텝 */
  function setPrompt(html) { el.prompt.innerHTML = html || ''; }

  function clockFor(st) {
    var type = st && st.type ? st.type : 'pick';
    var base;
    if (type === 'balance') base = 28;
    else if (type === 'devsum') base = 32;
    else if (type === 'tower') base = (st.data && st.data.length <= 4) ? 44 : 48;
    else if (type === 'five') base = 48;
    else if (type === 'iqr') base = 36;
    else if (type === 'corr') base = 20;
    else if (type === 'verdict') base = 24;
    else if (type === 'compare') base = 26;
    else base = 20;
    if (mode === 'timeattack') base = Math.max(11, base * 0.64);
    else if (mode === 'challenge') base = Math.max(12, base * 0.7);
    else if (mode === 'endless') base = Math.max(tier === 1 ? 12 : 9, base * 0.8 - Math.floor(S.solved / 3) * (tier === 1 ? 0.6 : 1.2));
    /* 1단계(쉬움)는 제한 시간 1.5배 — 2단계는 기존 그대로 */
    return easeClock(base);
  }

  function beginRound(i) {
    S.roundIdx = i;
    S.round = S.rounds[i];
    if (!S.round) return;
    beginStep(S.round.step);
  }

  function nextGenerated() {
    var lv = Math.min(2, Math.floor(S.solved / 3));
    var r;
    if (mode === 'challenge') r = D.genTrap(S.solved, tier === 1);
    else r = D.genRound(lv, tier === 1);
    S.rounds.push(r);
    S.roundIdx = S.rounds.length - 1;
    S.round = r;
    beginStep(r.step);
  }

  /* 선택지·판·카드 자리를 매번 섞는다 — 정답이 늘 1번(또는 같은 자리)에 고정되지 않게.
     원본 문항(STAGES·생성 문항)은 그대로 두고 이번 라운드용 사본만 섞는다. */
  function shuffleArr(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function cloneStep(st) {
    var out = {};
    Object.keys(st).forEach(function (k) { out[k] = st[k]; });
    return out;
  }
  function prepareStep(st) {
    if (!st) return st;
    if (st.type === 'pick' || st.type === 'corr' || st.type === 'verdict') {
      if (!st.opts || st.opts.length < 2) return st;
      var o1 = cloneStep(st);
      o1.opts = shuffleArr(st.opts);
      return o1;
    }
    if (st.type === 'compare') {
      if (!st.groups || st.groups.length < 2) return st;
      var order = shuffleArr(st.groups.map(function (_, i) { return i; }));
      var o2 = cloneStep(st);
      o2.groups = order.map(function (i) { return st.groups[i]; });
      o2.answer = order.indexOf(st.answer);
      return o2;
    }
    if (st.type === 'five') {
      if (!st.cards || st.cards.length < 2) return st;
      var o3 = cloneStep(st);
      o3.cards = shuffleArr(st.cards);
      return o3;
    }
    return st;
  }

  function beginStep(st) {
    st = prepareStep(st);
    S.step = st;
    S.clock = clockFor(st);
    S.timeLeft = S.clock;
    S.readyT = tier === 1 ? 0.42 : 0.3;
    S.sub = { phase: 'run', wrongs: 0, doneT: 0, settled: false, timedOut: false, waitT: 0, waitKind: '', waitReset: null, timeoutT: 0 };
    S.baseAsk = st.ask || '';
    if (el.feed) el.feed.className = 'feed';
    placeToast();
    S.sparks = [];
    S.hits = []; S.labels = [];
    S.chipsSig = '';
    S.stamp = null;

    if (st.type === 'balance') {
      S.sv = { type: 'balance', mean: st.start !== undefined ? st.start : st.data[0], dragging: null, revealed: false, t: 0 };
    } else if (st.type === 'devsum') {
      S.sv = {
        type: 'devsum', built: st.data.map(function () { return false; }),
        dial: st.start !== undefined ? st.start : 0, dragging: null, revealed: false, t: 0
      };
    } else if (st.type === 'tower') {
      var sq = st.data.map(function (v) { return Math.abs(v - st.mean) < 1e-9; });
      S.sv = {
        type: 'tower', sq: sq, sqAt: st.data.map(function () { return -1; }),
        blocksTotal: 0, divided: false, sqrted: false, divAt: -1, sqrtAt: -1,
        revealed: false, t: 0
      };
    } else if (st.type === 'five') {
      S.sv = {
        type: 'five', placed: [null, null, null, null, null], sel: null, shakeSlot: -1, shakeAt: -9,
        revealed: false, t: 0, slotRects: [], cardRects: []
      };
    } else if (st.type === 'iqr') {
      S.sv = { type: 'iqr', l: 0, r: 4, drag: null, revealed: false, t: 0 };
    } else {
      S.sv = { type: st.type, pick: -1, phase: 'idle', revealed: false, stamp: null, reveal: false, revealLabel: '', t: 0 };
    }
    setPrompt(S.baseAsk);
    syncHud(); syncSide(); syncChips();
    if (screen === 'play') requestAnimationFrame(layout);
  }

  function nextRound() {
    if (mode !== 'campaign') {
      if (mode === 'challenge' && S.solved >= 5) { endRun('done'); return; }
      if (mode === 'endless' || mode === 'challenge') S.stageIdx = Math.min(4, Math.floor(S.solved / 3));
      if (mode === 'timeattack') {
        var nxt = S.roundIdx + 1;
        if (nxt >= S.rounds.length) S.rounds = S.rounds.concat(D.timeAttackPool(tier === 1));
        S.roundIdx = nxt;
        S.round = S.rounds[nxt];
        beginStep(S.round.step);
        return;
      }
      nextGenerated();
      return;
    }
    var n = S.roundIdx + 1;
    if (n >= S.rounds.length) { stageClear(); return; }
    beginRound(n);
  }

  /* ------------------------------------------------------------------ 판정 */
  function addMiss(code, title, note) {
    if (!S) return;
    S.sub.wrongs++;
    if (run) { run.misses[code] = (run.misses[code] || 0) + 1; }
    S.stageStats.misses[code] = (S.stageStats.misses[code] || 0) + 1;
    loseEnergy();
    S.combo = 0;
    S.shake = 0.42;
    S.flash = 0.5; S.flashColor = '#ff8fa3';
    renderFeed('bad', title, note, D.CODES[code] ? D.CODES[code].label : '');
    SFX.play('wrong');
    syncHud(); syncSide(); syncChips();
  }
  function addScore(base) { S.score += Math.round(base * (S.feverT > 0 ? 2 : 1)); }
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
    renderHearts(true);
    if (S.energy <= 0) {
      if (mode === 'campaign') {
        S.energy = tier === 1 ? 3 : 2;
        S.score = Math.max(S.scoreBase, S.score - 60);
        toast('관측 전원 재충전 — 칸 ' + S.energy);
        renderHearts();
      } else if (mode === 'endless' || mode === 'challenge') {
        /* 0.7초 뒤 판 종료 — setTimeout 대신 상태 타이머(재시작·다음 판으로 새지 않는다), 그동안 입력 잠금 */
        if (!S.endT) S.endT = 0.7;
        if (S.sub && S.sub.phase === 'run') S.sub.phase = 'locked';
      }
    }
  }
  function renderFeed(kind, title, note, code) {
    var f = el.feed;
    if (!f) return;
    f.className = 'feed on' + (kind === 'good' ? ' good' : '');
    f.innerHTML = '<span class="ft">' + esc(title) + (code ? ' · ' + esc(code) : '') + '</span><span class="fb">' + escKeepB(note) + '</span>';
    placeToast();
    clearTimeout(renderFeed._t);
    renderFeed._t = setTimeout(function () { f.className = 'feed'; placeToast(); }, 3600);
  }

  function sparkAt(x, y, n, color) {
    for (var i = 0; i < n; i++) {
      var ang = Math.random() * Math.PI * 2;
      var sp = 40 + Math.random() * 90;
      S.sparks.push({
        x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 30,
        r: 1.2 + Math.random() * 2.2, t: 0, dur: 0.45 + Math.random() * 0.35, color: color || '#ffc53d'
      });
    }
  }

  /* --------------------------- 공통: 정답 처리 · 오답 뒤 처리 --------------------------- */
  function stepBaseScore(st) {
    switch (st.type) {
      case 'balance': return 110;
      case 'devsum': return 130;
      case 'tower': return 180;
      case 'five': return 160;
      case 'iqr': return 130;
      case 'corr': return 125;
      case 'verdict': return 125;
      case 'compare': return 125;
      default: return 100;
    }
  }

  function successRound(goodTitle) {
    if (!S || S.sub.phase !== 'run') return;
    var st = S.step;
    S.sub.phase = 'done';
    S.sub.doneT = 1.05;
    S.sv.revealed = true;
    addScore(stepBaseScore(st) + comboBonus(9));
    S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
    if (S.combo >= 3 && S.feverT <= 0) triggerFever();
    bumpPill();
    S.flash = 0.26; S.flashColor = '#fff0c9';
    renderFeed('good', goodTitle || '정답', (st.note || '') + (st.steps ? '  <b>' + st.steps + '</b>' : ''), '');
    settleRound(true);
    syncChips();
  }

  /* 오답 연출(0.98~1.02초)은 update가 세는 상태 타이머로 — 그동안 입력과 제한 시간을 멈춘다(시간 초과 이중 감점 방지).
     한도에 닿으면 그 자리에서 정답을 공개하고, 아니면 timeLeft를 다시 채우고 이어간다. */
  function afterWrong(st, resetFn) {
    if (!S) return;
    S.sub.phase = 'wait';
    S.sub.waitT = 1.0;
    S.sub.waitKind = 'reset';
    S.sub.waitReset = resetFn || null;
    syncChips();
  }
  function scheduleRetry() {
    if (!S) return;
    S.sub.phase = 'wait';
    S.sub.waitT = 1.02;
    S.sub.waitKind = 'retry';
    S.sub.waitReset = null;
    syncChips();
  }

  function hintOf(st) {
    if (!st) return '';
    return '정답 — ' + (st.steps || stripTags(st.note || ''));
  }

  function applyReveal(st) {
    var sv = S.sv;
    sv.revealed = true;
    sv.reveal = true;
    if (st.type === 'balance') {
      sv.mean = st.answer;
    } else if (st.type === 'devsum') {
      sv.built = st.data.map(function () { return true; });
      sv.dial = st.answer;
    } else if (st.type === 'tower') {
      sqFill();
      sv.divided = true;
      if (st.target === 'sd') sv.sqrted = true;
    } else if (st.type === 'five') {
      sv.placed = correctPlacement(st);
      sv.sel = null;
    } else if (st.type === 'iqr') {
      sv.l = 1; sv.r = 3;
    } else if (st.type === 'corr' || st.type === 'verdict') {
      var okOpt = null;
      var olist = optsOf(st);
      for (var i = 0; i < olist.length; i++) if (optOk(st, i, olist[i])) okOpt = olist[i];
      if (sv.stamp && !sv.stamp.ok && okOpt) {
        sv.revealLabel = optLabel(st, olist.indexOf(okOpt), okOpt);
      } else if (okOpt) {
        sv.stamp = { label: optLabel(st, olist.indexOf(okOpt), okOpt), ok: true, at: S.t };
      }
    } else {
      var okI = -1;
      var olist2 = optsOf(st);
      for (var j = 0; j < olist2.length; j++) if (optOk(st, j, olist2[j])) okI = j;
      sv.pick = okI; sv.phase = 'ok';
    }
  }

  function revealAndAdvance(st) {
    if (!S || S.sub.phase !== 'run') return;
    S.sub.phase = 'done';
    S.sub.doneT = 1.85;
    applyReveal(st);
    settleRound(false);
    renderFeed('good', '정답 확인', hintOf(st), '');
    syncHud(); syncSide(); syncChips();
  }

  function settleRound(ok) {
    if (!S || S.sub.settled) return;
    S.sub.settled = true;
    var stt = S.stageStats;
    stt.total++;
    stt.attempts += S.sub.wrongs + (ok ? 1 : 0);
    if (ok) stt.correct++;
    if (ok && S.sub.wrongs === 0) stt.firstTry++;
    if (run) {
      run.total++;
      run.attempts += S.sub.wrongs + (ok ? 1 : 0);
      if (ok) { run.correct++; if (S.sub.wrongs === 0) run.firstTry++; }
      var dr = S.round && S.round.draw;
      if (dr && run.drawn && run.drawn.length < 40) {
        var item = JSON.parse(JSON.stringify(dr));
        item.stage = mode === 'campaign' ? curStage().badge : '★';
        run.drawn.push(item);
      }
    }
    if (ok) {
      S.solved++;
      if (S.boss) {
        S.boss.hp = Math.max(0, S.boss.hp - 1);
        S.boss.hit = 0.35;
        SFX.play('bossHit');
        if (S.boss.hp === 0) { var curB = S; setTimeout(function () { if (S === curB && S.boss && screen === 'play' && !S.paused) SFX.play('bossDown'); }, 220); }
      }
    }
    syncHud(); syncSide();
  }

  /* ================================================================ STEPS */
  /* ---- balance ------------------------------------------------------- */
  function setMean(v) {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'balance' || sv.revealed || S.sub.phase !== 'run') return;
    v = clamp(v, st.axis[0], st.axis[1]);
    if (Math.abs(v - sv.mean) > 1e-9) { sv.mean = v; SFX.play('tick'); syncChips(); }
  }
  function confirmBalance() {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'balance' || S.sub.phase !== 'run') return;
    if (Math.abs(sv.mean - st.answer) < 1e-9) {
      SFX.play('pierce');
      successRound('평균선 완성 — 평균 ' + D.fmtNum(st.answer));
    } else {
      var sum = 0;
      st.data.forEach(function (v) { sum += v - sv.mean; });
      addMiss(st.code, '평균선이 아직 균형이 아니에요',
        '지금 편차의 합은 ' + (sum > 0 ? '+' : (sum < 0 ? '−' : '')) + D.fmtNum(Math.abs(sum)) + numJosa(sum, '이에요', '예요') + '. ' + (st.note || ''));
      afterWrong(st, function () { synchronize(); });
    }
  }
  function synchronize() { /* balance: 자세 유지 */ }

  /* ---- devsum -------------------------------------------------------- */
  function pinTap(i) {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'devsum' || sv.revealed || S.sub.phase !== 'run') return;
    if (sv.built[i]) return;
    sv.built[i] = true;
    SFX.play('slot');
    var all = sv.built.every(function (b) { return b; });
    if (all) SFX.play('select');
    syncChips(); syncSide();
  }
  function buildNextPin() {
    var sv = S.sv;
    for (var i = 0; i < sv.built.length; i++) if (!sv.built[i]) { pinTap(i); return; }
  }
  function setDial(v) {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'devsum' || sv.revealed || S.sub.phase !== 'run') return;
    var lo = st.gauge[0], hi = st.gauge[1], unit = st.unit || 1;
    v = clamp(Math.round(v / unit) * unit, lo, hi);
    if (v !== sv.dial) { sv.dial = v; SFX.play('tick'); }
  }
  function confirmDevsum() {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'devsum' || S.sub.phase !== 'run') return;
    if (!sv.built.every(function (b) { return b; })) { toast('자료 점을 모두 탭해 편차 막대를 세우세요'); return; }
    if (sv.dial === st.answer) {
      SFX.play('pierce');
      successRound('편차의 합 = 0');
    } else {
      addMiss(st.code, '편차의 합이 ' + (sv.dial > 0 ? '+' : (sv.dial < 0 ? '−' : '')) + D.fmtNum(Math.abs(sv.dial)) + numJosa(sv.dial, '이라는', '라는') + ' 판정',
        (st.note || '') + '  ' + (st.steps || ''));
      afterWrong(st, null);
    }
  }

  /* ---- tower --------------------------------------------------------- */
  function sqFill() {
    var st = S.step, sv = S.sv;
    for (var i = 0; i < st.data.length; i++) {
      var d = st.data[i] - st.mean;
      if (Math.abs(d) < 1e-9 || sv.sq[i]) continue;
      sv.sq[i] = true;
      sv.sqAt[i] = -1;
      sv.blocksTotal += d * d;
    }
  }
  function allSquared() {
    var st = S.step, sv = S.sv;
    for (var i = 0; i < st.data.length; i++) {
      if (Math.abs(st.data[i] - st.mean) > 1e-9 && !sv.sq[i]) return false;
    }
    return true;
  }
  function barTap(i) {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'tower' || sv.revealed || S.sub.phase !== 'run') return;
    if (sv.sq[i] || Math.abs(st.data[i] - st.mean) < 1e-9) return;
    var d = st.data[i] - st.mean;
    sv.sq[i] = true;
    sv.sqAt[i] = S.t;
    sv.blocksTotal += d * d;
    SFX.play(d * d >= 4 ? 'blocks' : 'block');
    if (allSquared()) SFX.play('select');
    syncChips(); syncSide();
  }
  function squareNext() {
    var st = S.step, sv = S.sv;
    for (var i = 0; i < st.data.length; i++) {
      if (Math.abs(st.data[i] - st.mean) > 1e-9 && !sv.sq[i]) { barTap(i); return; }
    }
  }
  function divide() {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'tower' || sv.revealed || S.sub.phase !== 'run') return;
    if (sv.divided) return;
    if (!allSquared()) { toast('편차 막대를 모두 탭해 제곱하세요'); return; }
    sv.divided = true; sv.divAt = S.t;
    SFX.play('div');
    syncChips(); syncSide();
  }
  function sqrtAct() {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'tower' || sv.revealed || S.sub.phase !== 'run') return;
    if (st.target !== 'sd') return;   /* 분산 문항에는 √ 버튼이 없다 — 키보드 R로 표준편차가 되지 않게 */
    if (sv.sqrted) return;
    if (!sv.divided) { toast('먼저 ÷ ' + st.div + ' 로 나누세요'); return; }
    sv.sqrted = true; sv.sqrtAt = S.t;
    SFX.play('sqrtf');
    syncChips(); syncSide();
  }
  function confirmTower() {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'tower' || S.sub.phase !== 'run') return;
    if (!allSquared()) { toast('편차 막대를 모두 탭해 제곱하세요'); return; }
    if (!sv.divided) {
      if (st.target === 'sd') { toast('먼저 ÷ ' + st.div + ' 로 나누어 분산을 구하세요'); return; }
      addMiss(st.code, '나누기 전 제곱 합 ' + D.fmtNum(sv.blocksTotal) + numJosa(sv.blocksTotal, '을', '를') + ' 답으로 했어요',
        (st.note || '') + '  ' + (st.steps || ''));
      afterWrong(st, null);
      return;
    }
    if (st.target === 'sd' && !sv.sqrted) {
      addMiss(st.code, '분산 ' + D.fmtNum(sv.blocksTotal / st.div) + numJosa(sv.blocksTotal / st.div, '을', '를') + ' 표준편차로 했어요',
        (st.note || '') + '  ' + (st.steps || ''));
      afterWrong(st, null);
      return;
    }
    SFX.play('pierce');
    successRound(st.target === 'sd' ? ('표준편차 ' + st.answer) : ('분산 ' + st.answer));
  }

  /* ---- five ---------------------------------------------------------- */
  function cardIndex(st, val) {
    for (var i = 0; i < st.cards.length; i++) if (Math.abs(st.cards[i] - val) < 1e-9) return i;
    return -1;
  }
  function correctPlacement(st) {
    return FIVE_KEYS.map(function (k) { return cardIndex(st, st.five[k]); });
  }
  function fiveMatches() {
    var st = S.step, sv = S.sv;
    for (var s = 0; s < 5; s++) {
      var ci = sv.placed[s];
      if (ci === null || ci === undefined) return false;
      if (Math.abs(st.cards[ci] - st.five[FIVE_KEYS[s]]) > 1e-9) return false;
    }
    return true;
  }
  function cardTap(i) {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'five' || sv.revealed || S.sub.phase !== 'run') return;
    if (sv.placed.indexOf(i) >= 0) return;
    sv.sel = i;
    SFX.play('cardpick');
    syncChips();
  }
  function cycleCard(dir) {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'five' || sv.revealed) return;
    var avail = [];
    for (var i = 0; i < st.cards.length; i++) if (sv.placed.indexOf(i) < 0) avail.push(i);
    if (!avail.length) return;
    var pos = avail.indexOf(sv.sel);
    pos = pos < 0 ? (dir > 0 ? 0 : avail.length - 1) : (pos + dir + avail.length) % avail.length;
    sv.sel = avail[pos];
    SFX.play('cardpick');
    syncChips();
  }
  function slotTap(s) {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'five' || sv.revealed || S.sub.phase !== 'run') return;
    var filled = sv.placed[s] !== null && sv.placed[s] !== undefined;
    if (filled && (sv.sel === null || sv.sel === undefined)) {
      /* 카드를 고르지 않은 채 채워진 자리를 탭하면 카드를 되돌린다 */
      sv.placed[s] = null;
      SFX.play('slot');
      syncChips(); syncSide();
      return;
    }
    if (sv.sel === null || sv.sel === undefined) { toast('먼저 아래 카드를 고르세요'); return; }
    if (!A.canPlace(st, sv, s, st.cards[sv.sel])) {
      sv.shakeSlot = s; sv.shakeAt = S.t;
      toast('순서가 맞지 않아 들어가지 않아요 — 왼쪽에서 오른쪽으로 점점 커져야 해요');
      SFX.play('move');
      return;
    }
    sv.placed[s] = sv.sel;
    sv.sel = null;
    SFX.play('slot');
    if (sv.placed.every(function (c) { return c !== null && c !== undefined; })) {
      if (fiveMatches()) {
        SFX.play('boxclose');
        successRound('상자그림 완성 — 중앙값 ' + D.fmtNum(st.five.med));
      } else {
        toast('상자가 삐뚤어요 — 값을 다시 확인하고 확정하세요');
      }
    }
    syncChips(); syncSide();
  }
  function confirmFive() {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'five' || S.sub.phase !== 'run') return;
    if (!sv.placed.every(function (c) { return c !== null && c !== undefined; })) { toast('다섯 자리를 모두 채우세요'); return; }
    if (fiveMatches()) {
      SFX.play('boxclose');
      successRound('상자그림 완성 — 중앙값 ' + D.fmtNum(st.five.med));
    } else {
      addMiss(st.code, '상자그림의 다섯 수가 맞지 않아요',
        (st.note || '') + '  ' + (st.steps || ''));
      afterWrong(st, null);
    }
  }

  /* ---- iqr ----------------------------------------------------------- */
  function setIqrHandle(which, idx) {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'iqr' || sv.revealed || S.sub.phase !== 'run') return;
    idx = clamp(idx, 0, 4);
    if (which === 'l') {
      idx = Math.min(idx, sv.r - 1);
      if (idx !== sv.l) { sv.l = idx; SFX.play('tick'); }
    } else {
      idx = Math.max(idx, sv.l + 1);
      if (idx !== sv.r) { sv.r = idx; SFX.play('tick'); }
    }
    syncChips();
  }
  function confirmIqr() {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'iqr' || S.sub.phase !== 'run') return;
    if (sv.l === 1 && sv.r === 3) {
      SFX.play('pierce');
      successRound('사분위범위 ' + D.fmtNum(st.answer));
    } else {
      var len = Math.round(([st.five.min, st.five.q1, st.five.med, st.five.q3, st.five.max][sv.r] -
        [st.five.min, st.five.q1, st.five.med, st.five.q3, st.five.max][sv.l]) * 100) / 100;
      addMiss(st.code, '자 길이 ' + D.fmtNum(len) + numJosa(len, '을', '를') + ' 사분위범위로 했어요',
        (st.note || '') + '  ' + (st.steps || ''));
      afterWrong(st, null);
    }
  }

  /* ---- pick / corr / verdict / compare ------------------------------- */
  function optsOf(st) { return st.opts || (st.type === 'compare' ? st.groups : []); }
  function optOk(st, i, o) { return st.type === 'compare' ? i === st.answer : !!o.ok; }
  function optLabel(st, i, o) { return stripTags(st.type === 'compare' ? o.name : (o.label || '')); }
  function judgeChoice(i) {
    var st = S.step, sv = S.sv;
    if (!st || !sv || sv.revealed || sv.phase !== 'idle' || S.sub.phase !== 'run') return;
    var opt = optsOf(st)[i];
    if (!opt) return;
    var isOk = optOk(st, i, opt);
    sv.pick = i;
    if (st.type === 'corr' || st.type === 'verdict') {
      sv.stamp = { label: optLabel(st, i, opt), ok: isOk, at: S.t };
      SFX.play('stamp');
      S.shake = 0.38;
      if (!isOk) {
        sv.phase = 'bad';
        addMiss(opt.code || st.code, '판정이 달라요 — ' + optLabel(st, i, opt) + ' 도장',
          (st.note || '') + (st.steps ? '  ' + st.steps : ''));
        scheduleRetry();
        return;
      }
      sv.phase = 'ok';
      if (st.type === 'verdict') SFX.play('pierce');
      /* 참인 보고서를 승인했을 때도 '적발!'이 붙던 것 — 상관 판정과 같은 '판정 통과' 문구로 */
      successRound('판정 통과 — ' + optLabel(st, i, opt));
      return;
    }
    /* pick / compare */
    if (isOk) {
      sv.phase = 'ok';
      SFX.play('pierce');
      successRound(st.type === 'compare' ? optLabel(st, i, opt) + korJosa(optLabel(st, i, opt), '이', '가') + ' 더 흩어짐' : '정답 — ' + optLabel(st, i, opt));
    } else {
      sv.phase = 'bad';
      addMiss(opt.code || st.code,
        st.type === 'compare' ? optLabel(st, i, opt) + korJosa(optLabel(st, i, opt), '이', '가') + ' 더 흩어졌다고 했어요' : '다른 카드를 골랐어요',
        (st.note || '') + (st.steps ? '  ' + st.steps : ''));
      scheduleRetry();
    }
  }

  /* ------------------------------------------------------------------ 시간 초과 */
  function timeOut() {
    var st = S.step;
    if (!st || S.sub.phase !== 'run' || S.sub.timedOut) return;
    S.sub.timedOut = true;
    S.sub.phase = 'timeout';   /* 즉시 입력 잠금 — 정답 공개 전에 답을 고쳐 맞힐 수 없게 */
    S.sub.timeoutT = 0.82;
    if (st.type === 'corr' || st.type === 'verdict') {
      S.sv.stamp = null;
    }
    addMiss('time-out', '시간 초과 — 관제 보드가 식었어요', hintOf(st));
    SFX.play('timeout');
    syncChips();
  }

  /* ------------------------------------------------------------------ 업데이트 */
  function canAct() {
    /* 준비 시간(S.readyT 0.42/0.3초)·스테이지 배너 유예(S.bannerT 1.9초) 동안에는 캔버스 탭·칩·키 입력을
       모두 받지 않는다 — 배너가 걷히자마자 남은 연타로 문제를 읽기 전에 답이 제출되던 것을 막는다 */
    return !!(S && S.step && !S.paused && screen === 'play' && S.phase === 'run' && S.sub.phase === 'run'
      && !S.sv.revealed && !(S.endT > 0) && !(S.bannerT > 0) && !(S.readyT > 0));
  }

  function update(dt) {
    if (!S || S.paused) return;
    /* 60초 타임어택의 60초는 벽시계 그대로 — 프레임이 드문드문해도, 라운드 전환·오답·연출 중에도 흐른다.
       일시정지는 update가 멈추므로 제외되고, 다시 시작할 때 closePause가 lastWall을 지금 시각으로 되돌린다. */
    var wNow = now();
    var wdt = S.lastWall ? Math.min(1.5, Math.max(0, (wNow - S.lastWall) / 1000)) : dt;
    S.lastWall = wNow;
    S.t += dt;
    if (S.sv) S.sv.t = S.t;
    if (S.feverT > 0) { S.feverT -= dt; if (S.feverT <= 0) document.body.classList.remove('fever'); }
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 1.7);
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 1.9);
    if (S.boss && S.boss.hit > 0) S.boss.hit = Math.max(0, S.boss.hit - dt * 2);
    S.sparks.forEach(function (p) { p.t += dt; p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; p.vy = (p.vy || 0) + 220 * dt; });
    S.sparks = S.sparks.filter(function (p) { return p.t < p.dur; });

    /* 스테이지 배너가 안내 문장 자리를 막는 동안(1.9초)에는 라운드 제한 시간·60초 시계·입력을 멈춘다 */
    if (S.bannerT > 0) {
      S.bannerT = Math.max(0, S.bannerT - dt);
      if (S.bannerT === 0) syncChips();
      return;
    }
    if (mode === 'timeattack' && S.phase === 'run') {
      S.limitT += wdt;
      if (S.limitT >= 60) { S.limitT = 60; endRun('time'); return; }
    }
    /* 무한·챌린지: 전원이 다 돼 판을 닫는 0.7초 — 더 이상 판정하지 않는다 */
    if (S.endT > 0) {
      S.endT -= dt;
      if (S.endT <= 0) { S.endT = 0; endRun('line'); }
      return;
    }
    /* 오답 연출 1초 — 입력·제한 시간 정지. 끝나면 한도 확인 후 정답 공개 또는 재시도 */
    if (S.sub.phase === 'wait') {
      S.sub.waitT -= dt;
      if (S.sub.waitT <= 0) {
        S.sub.waitT = 0;
        if (S.sub.wrongs >= maxWrongs()) {
          S.sub.phase = 'run';
          revealAndAdvance(S.step);
        } else {
          if (S.sub.waitKind === 'retry' && S.sv) { S.sv.phase = 'idle'; S.sv.pick = -1; S.sv.stamp = null; }
          if (S.sub.waitReset) S.sub.waitReset();
          S.timeLeft = tier === 1 ? Math.max(8, S.clock * 0.8) : Math.max(6, S.clock * 0.62);
          S.sub.phase = 'run';
          syncChips();
        }
      }
      return;
    }
    /* 시간 초과 0.82초 — 입력은 잠긴 채 정답만 공개한다 */
    if (S.sub.phase === 'timeout') {
      S.sub.timeoutT -= dt;
      if (S.sub.timeoutT <= 0) {
        S.sub.timeoutT = 0;
        S.sub.phase = 'run';
        revealAndAdvance(S.step);
      }
      return;
    }
    if (S.sub.phase === 'done') {
      S.sub.doneT -= dt;
      if (S.sub.doneT <= 0) nextRound();
      return;
    }
    if (!S.step || S.sub.phase !== 'run') return;
    if (S.readyT > 0) { S.readyT = Math.max(0, S.readyT - dt); return; }
    S.timeLeft -= dt;
    if (S.timeLeft <= 0) { S.timeLeft = 0; timeOut(); }
  }

  /* ------------------------------------------------------------------ 렌더 */
  function kindFor(st) {
    if (!st) return 'plates';
    if (st.type === 'balance' || st.type === 'devsum' || st.type === 'tower') return 'chart';
    if (st.type === 'five') return 'five';
    if (st.type === 'iqr') return 'iqr';
    return 'plates';
  }
  function layoutOpt(st) {
    if (!st) return {};
    if (st.type === 'pick') return { n: st.opts.length, hasPlot: !!(st.plot) };
    if (st.type === 'corr') return { n: st.opts.length, hasPlot: true, cols: 3 };
    if (st.type === 'verdict') return { n: st.opts.length, hasPlot: true, cols: 2 };
    if (st.type === 'compare') return { n: st.groups.length, hasPlot: false, stack: true, cols: 2, big: true };
    return {};
  }
  function stepTag(st) {
    if (!st) return 'STAT OBSERVATORY';
    if (S.boss) return 'BOSS · FACT CHECK';
    switch (st.type) {
      case 'balance': return 'MEAN LINE';
      case 'devsum': return 'DEVIATION BARS';
      case 'tower': return 'SQUARE TOWER';
      case 'five': return 'FIVE-NUMBER BOX';
      case 'iqr': return 'IQR RULER';
      case 'corr': return 'CORRELATION STAMP';
      case 'verdict': return 'REPORT CHECK';
      case 'compare': return 'SPREAD COMPARE';
      default: return 'OBSERVATION CARD';
    }
  }

  function render() {
    var w = view.w, h = view.h;
    A.drawBackdrop(ctx, w, h, view.tall, S ? S.t : 0, {});
    if (!S) return;
    ctx.save();
    if (S.shake > 0 && S.sub.phase !== 'done') {
      var m = S.shake * 7;
      ctx.translate(Math.sin(S.t * 70) * m, Math.cos(S.t * 63) * m * 0.6);
    }
    var bb = B, bossStripH = 0;
    if (S.boss) {
      /* R7: 아주 낮은 판(568×320, B.h 184)에서 보스 띠 28px이 판을 먹어 비교 판 33px·고르기 카드 14px로 눌렸다 —
         B.h 190 미만은 띠를 22px로 줄인다(안의 9px 글씨는 그대로 들어간다) */
      bossStripH = clamp(B.h * 0.096, B.h < 190 ? 22 : 28, 48);
      bb = { x: B.x, y: B.y + bossStripH + 4, w: B.w, h: B.h - bossStripH - 4 };
    }
    A.drawBoard(ctx, bb, {});
    S.hits = []; S.labels = [];

    var st = S.step;
    var kind = kindFor(st);
    var L = A.layout(bb, view.tall, kind, layoutOpt(st));
    A.deckHeader(ctx, bb, 'STAT OBSERVATORY · CONSOLE Ⅲ ' + stageBadge(),
      mode === 'timeattack' ? Math.ceil(Math.max(0, 60 - S.limitT)) + 's' : Math.ceil(Math.max(0, S.timeLeft)) + 's');

    if (S.boss) {
      var strip = { x: B.x + B.w * 0.015, y: B.y + B.h * 0.012, w: B.w * 0.97, h: bossStripH };
      A.drawBossStrip(ctx, strip, S.boss, S.t);
    }
    if (!st || !S.round) { ctx.restore(); return; }

    A.drawProblemCard(ctx, L.problem, S.round.q, { tag: stepTag(st) });

    if (st.type === 'balance') A.drawBalance(ctx, L, st, S.sv, S, S.hits, S.labels);
    else if (st.type === 'devsum') A.drawDevsum(ctx, L, st, S.sv, S, S.hits, S.labels);
    else if (st.type === 'tower') A.drawTower(ctx, L, st, S.sv, S, S.hits, S.labels);
    else if (st.type === 'five') A.drawFive(ctx, L, st, S.sv, S, S.hits, S.labels);
    else if (st.type === 'iqr') A.drawIqr(ctx, L, st, S.sv, S, S.hits, S.labels);
    else A.drawPlates(ctx, L, st, S.sv, S, S.hits, S.labels);

    A.drawSparks(ctx, S.sparks);
    ctx.restore();

    if (S.flash > 0) {
      ctx.save();
      ctx.globalAlpha = S.flash * 0.3;
      ctx.fillStyle = S.flashColor;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
    if (S.paused) {
      ctx.save();
      ctx.fillStyle = 'rgba(30,36,24,.10)';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------ HUD */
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
    if (el.boss_tag) el.boss_tag.classList.remove('on');
    el.hud_dots.innerHTML = stageList().map(function (s, i) {
      var on = mode === 'campaign' && i <= S.stageIdx;
      return '<i class="' + (on ? 'on' : '') + '"></i>';
    }).join('');
    if (el.res_kills) el.res_kills.textContent = S.solved + (mode === 'campaign' ? '/' + S.totalRounds : '');
    if (el.res_combo) el.res_combo.textContent = S.combo;
    if (el.hud_score) el.hud_score.textContent = S.score;
    renderHearts();
    syncTimer();
  }
  var timerSig = '';
  function syncTimer() {
    if (!S || !el.timerfill) return;
    var pct;
    if (mode === 'timeattack') pct = clamp(1 - S.limitT / 60, 0, 1);
    else pct = clamp(S.timeLeft / (S.clock || 1), 0, 1);
    var pctI = Math.round(pct * 100);
    var sig = mode + '|' + pctI + '|' + (pct < 0.3 ? 1 : 0);
    if (sig === timerSig) return;   /* 매 프레임 같은 스타일을 다시 쓰지 않는다 */
    timerSig = sig;
    el.timerfill.style.width = pctI + '%';
    el.timerfill.style.background = pct < 0.3
      ? 'linear-gradient(90deg,#e0704e,#ffb08a)'
      : 'linear-gradient(90deg,#ffe08a,#e0a300)';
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

  function targetLabelForSide() {
    var st = S && S.step;
    if (!st) return '—';
    var m = {
      balance: '평균선 찾기', devsum: '편차 막대 · 합', tower: '제곱 탑 · 분산',
      five: '다섯 수 카드 조립', iqr: '사분위범위 자', pick: '그림 보고 고르기',
      corr: '상관 판정 도장', verdict: '보고서 적발 도장', compare: '두 집단 비교'
    };
    return m[st.type] || '—';
  }

  function syncSide() {
    if (!el.side_guide_stage || !S) return;
    var stg = curStage();
    el.side_guide_stage.textContent = (mode === 'campaign' ? stg.badge + ' ' + stg.name : stageName());
    el.side_guide.innerHTML =
      '<div class="pk-kv"><span>문항</span><b>' + (mode === 'campaign' ? (S.roundIdx + 1) + '/' + S.totalRounds : (S.solved + 1)) + '</b></div>' +
      '<div class="pk-kv"><span>조작</span><b>' + targetLabelForSide() + '</b></div>';
    var acc0 = S.stageStats.attempts ? Math.round(S.stageStats.correct / S.stageStats.attempts * 100) : 0;
    /* R8: 사이드 패널 정답률도 리포트·클리어 카드와 같은 판(run) 전체 기준 — 이번 스테이지만의 값이면
       앞 스테이지에서 틀린 뒤 다음 스테이지에서 100%로 보이는 등 서로 어긋났다 */
    var hasRun = !!(run && run.attempts);
    if (hasRun) acc0 = Math.round(runAcc() * 100);
    var prog = '';
    stageList().forEach(function (s, i) {
      var cls = '';
      if (mode === 'campaign') cls = i < S.stageIdx ? 'done' : (i === S.stageIdx ? 'on' : '');
      prog += '<i class="' + cls + '"></i>';
    });
    el.side_progress.innerHTML = '<div class="pk-dots">' + prog + '</div>' +
      '<div class="pk-prog-top"><b>' + (mode === 'campaign' ? S.solved + '/' + S.totalRounds : S.solved) + '</b><span>통과한 문항</span></div>';
    el.side_run.innerHTML =
      '<div class="pk-stat"><span>점수</span><b>' + S.score + '</b></div>' +
      '<div class="pk-stat"><span>정답률</span><b>' + (hasRun ? acc0 + '%' : '—') + '</b></div>' +
      '<div class="pk-stat"><span>최고 콤보</span><b>' + runMaxCombo() + '</b></div>' +
      '<div class="pk-stat"><span>전원</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
    el.side_concept.innerHTML =
      '<div class="pk-f pk-conc-row">' + (mode === 'campaign' ? (stg.concept || '') : '평균과 편차 · 분산과 표준편차 · 상자그림 · 산점도와 상관관계') + '</div>' +
      '<div class="pk-f pk-q"><b>이번 문제</b><em>' + esc(S.round ? S.round.q : '') + '</em></div>';
    var codes = Object.keys(S.stageStats.misses).map(function (k) { return { k: k, c: S.stageStats.misses[k] }; })
      .sort(function (a, b) { return b.c - a.c; }).slice(0, 3);
    el.side_codes.innerHTML = codes.length
      ? codes.map(function (x) {
        var c = D.CODES[x.k] || { label: x.k };
        return '<div class="pk-f pk-code"><b>' + esc(c.label) + '</b><em>' + x.c + '회</em></div>';
      }).join('')
      : '<div class="pk-f pk-code"><b>아직 없음</b><em>관제 보드가 깨끗해요</em></div>';
  }

  /* ------------------------------------------------------------------ 칩 */
  function chipState(sv, st, i, o) {
    var ok = optOk(st, i, o);
    if (sv.revealed && ok) return ' ok';
    if (sv.phase !== 'idle' && sv.pick === i) return ok ? ' ok' : ' bad';
    return '';
  }
  function chip(label, act, key, extra) {
    return '<button class="chip' + (extra || '') + '" data-act="' + act + '" type="button"><b>' + key + '</b><span>' + label + '</span></button>';
  }
  function syncChips() {
    if (!el.chips || !S || !S.step) return;
    var st = S.step, sv = S.sv;
    var html = '', cls = 'chips', sig = '';
    if (st.type === 'balance') {
      cls = 'chips on three';
      sig = 'bal|' + S.roundIdx + '|' + sv.revealed;
      html = chip('평균선 내리기', 'meanDown', '↓') + chip('평균선 올리기', 'meanUp', '↑') +
        chip('평균 확정', 'confirm', '✓', ' scan');
    } else if (st.type === 'devsum') {
      cls = 'chips on three';
      sig = 'dev|' + S.roundIdx + '|' + sv.revealed;
      html = chip('합 줄이기', 'dialDown', '−') + chip('합 늘리기', 'dialUp', '+') +
        chip('합 확정', 'confirm', '✓', ' scan');
    } else if (st.type === 'tower') {
      var needSqrt = st.target === 'sd';
      cls = 'chips on ' + (needSqrt ? 'three' : 'twoo');
      sig = 'tow|' + S.roundIdx + '|' + sv.revealed + '|' + sv.divided + '|' + sv.sqrted;
      html = chip('÷ ' + st.div + ' 로 나누기', 'div', '÷') +
        (needSqrt ? chip('√ 제곱근', 'sqrt', '√') : '') +
        chip('답 확정', 'confirm', '✓', ' scan');
    } else if (st.type === 'five') {
      var allFilled = sv.placed.every(function (c) { return c !== null && c !== undefined; });
      var showConfirm = allFilled && !sv.revealed;
      cls = 'chips on ' + (showConfirm ? 'five wrapc' : 'five');
      sig = 'five|' + S.roundIdx + '|' + sv.revealed + '|' + sv.placed.join(',') + '|' + sv.sel;
      var names = ['최솟값', 'Q1', '중앙값', 'Q3', '최댓값'];
      html = names.map(function (nm, i) {
        var filled = sv.placed[i] !== null && sv.placed[i] !== undefined;
        return '<button class="chip' + (filled ? ' ok' : '') + '" data-act="slot' + i + '" type="button"><b>' + (i + 1) + '</b><span>' + nm + '</span></button>';
      }).join('') + (showConfirm ? chip('상자 확정', 'confirm', '✓', ' scan') : '');
    } else if (st.type === 'iqr') {
      cls = 'chips on five';
      sig = 'iqr|' + S.roundIdx + '|' + sv.revealed;
      html = chip('왼쪽 끝', 'iqrLm', '◀') + chip('왼쪽 끝', 'iqrLp', '▶') +
        chip('오른쪽 끝', 'iqrRm', '◀') + chip('오른쪽 끝', 'iqrRp', '▶') +
        chip('확정', 'confirm', '✓', ' scan');
    } else if (st.type === 'corr') {
      cls = 'chips on three wrapc';
      sig = 'corr|' + S.roundIdx + '|' + sv.phase + '|' + sv.pick;
      html = st.opts.map(function (o, i) {
        return '<button class="chip' + chipState(sv, st, i, o) + '" data-act="opt' + i + '" type="button"><b>' + (i + 1) + '</b><span>' + esc(stripTags(o.label)) + '</span></button>';
      }).join('');
    } else if (st.type === 'verdict') {
      cls = 'chips on twoo';
      sig = 'verd|' + S.roundIdx + '|' + sv.phase + '|' + sv.pick;
      html = st.opts.map(function (o, i) {
        return '<button class="chip' + chipState(sv, st, i, o) + '" data-act="opt' + i + '" type="button"><b>' + (i + 1) + '</b><span>' + esc(stripTags(o.label)) + '</span></button>';
      }).join('');
    } else if (st.type === 'compare') {
      cls = 'chips on twoo';
      sig = 'cmp|' + S.roundIdx + '|' + sv.phase + '|' + sv.pick;
      html = st.groups.map(function (grp, i) {
        return '<button class="chip' + (sv.phase !== 'idle' && sv.pick === i ? ((st.answer === i) ? ' ok' : ' bad') : '') + '" data-act="opt' + i + '" type="button"><b>' + (i + 1) + '</b><span>' + esc(grp.name) + korJosa(grp.name, '이', '가') + ' 더 흩어짐</span></button>';
      }).join('');
    } else {
      var olistC = optsOf(st);
      cls = 'chips on ' + (olistC.length === 2 ? 'twoo' : 'three');
      sig = 'pick|' + S.roundIdx + '|' + sv.phase + '|' + sv.pick;
      html = olistC.map(function (o, i) {
        return '<button class="chip' + chipState(sv, st, i, o) + '" data-act="opt' + i + '" type="button"><b>' + (i + 1) + '</b><span>' + esc(optLabel(st, i, o)) + '</span></button>';
      }).join('');
    }
    if (sig !== S.chipsSig) {
      S.chipsSig = sig;
      el.chips.className = cls;
      el.chips.innerHTML = html;
    }
    /* 정답 공개·오답 연출·시간 초과 동안에는 누를 수 없는 칩을 흐리게 */
    el.chips.classList.toggle('done', !!(sv.revealed || S.sub.phase !== 'run'));
    var cf = el.chips.querySelector('[data-act="confirm"]');
    if (cf) {
      var hot = false;
      if (st.type === 'balance') hot = Math.abs(sv.mean - st.answer) < 1e-9;
      else if (st.type === 'devsum') hot = sv.built.every(function (b) { return b; });
      else if (st.type === 'tower') hot = sv.divided && (st.target !== 'sd' || sv.sqrted);
      else if (st.type === 'five') hot = sv.placed.every(function (c) { return c !== null && c !== undefined; });
      else if (st.type === 'iqr') hot = (sv.l === 1 && sv.r === 3);
      cf.classList.toggle('hot', !!hot);
    }
  }

  function chipAct(act) {
    if (!canAct()) return;
    SFX.unlock();
    var st = S.step, sv = S.sv;
    if (!st) return;
    if (act === 'meanDown') { setMean(sv.mean - (st.unit || 1)); return; }
    if (act === 'meanUp') { setMean(sv.mean + (st.unit || 1)); return; }
    if (act === 'dialDown') { setDial(sv.dial - (st.unit || 1)); return; }
    if (act === 'dialUp') { setDial(sv.dial + (st.unit || 1)); return; }
    if (act === 'div') { divide(); return; }
    if (act === 'sqrt') { sqrtAct(); return; }
    if (act === 'iqrLm') { setIqrHandle('l', sv.l - 1); return; }
    if (act === 'iqrLp') { setIqrHandle('l', sv.l + 1); return; }
    if (act === 'iqrRm') { setIqrHandle('r', sv.r - 1); return; }
    if (act === 'iqrRp') { setIqrHandle('r', sv.r + 1); return; }
    if (act.indexOf('slot') === 0) { slotTap(parseInt(act.slice(4), 10)); return; }
    if (act.indexOf('opt') === 0) { judgeChoice(parseInt(act.slice(3), 10)); return; }
    if (act === 'confirm') {
      if (st.type === 'balance') confirmBalance();
      else if (st.type === 'devsum') confirmDevsum();
      else if (st.type === 'tower') confirmTower();
      else if (st.type === 'five') confirmFive();
      else if (st.type === 'iqr') confirmIqr();
      return;
    }
  }

  /* ------------------------------------------------------------------ 클리어 */
  function accNow() { return S && S.stageStats.attempts ? S.stageStats.correct / S.stageStats.attempts : 1; }
  /* R8: 정답률은 판 전체(run, 이어하기·앞 스테이지 포함) 기준 — 클리어 화면·사이드 패널·스테이지 최고 등급이
     이번 스테이지 한 판만의 정답률을 보여 바로 이어지는 리포트와 값이 달랐다 */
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
    if (SFX.bgmStop) SFX.bgmStop();
    SFX.play('clear');
    S.score += 180 + Math.max(0, S.energy) * 25;
    /* R8: 지금까지의 누적 걸린 시간을 단계별로 남기고, 클리어 화면 체류 시간은 빼고 여기서 멈춘다 */
    run.elapsedMs = Math.round(Math.min(MAX_ELAPSED, elapsed()));
    save.elapsedLv[lvKey()] = run.elapsedMs;
    run.stages.push({
      badge: curStage().badge, name: curStage().name,
      firstTry: S.stageStats.firstTry, total: S.stageStats.total,
      attempts: S.stageStats.attempts, correct: S.stageStats.correct,
      maxCombo: S.maxCombo
    });
    save.stageLv[lvKey()] = Math.max(progStage(), S.stageIdx + 1);
    if (S.stageIdx + 1 >= stageList().length) { save.clearedLv[lvKey()] = true; run.cleared = true; writeFinalBest(); }
    var prev = curStageBest()[S.stageIdx];
    var acc = run.attempts ? runAcc() : accNow();
    if (!prev || S.score > prev.score) save.stageBestLv[lvKey()][S.stageIdx] = { score: S.score, grade: gradeOf(acc, S.score) };
    flushMisses();   /* 클리어 화면에서 바로 홈으로 가도 이 스테이지까지의 오개념이 기록실에 남게 */
    writeSave();
    var last = S.stageIdx + 1 >= stageList().length;
    run.carry = S.score;
    el.clear_badge.textContent = last ? '★' : curStage().badge;
    el.clear_title.textContent = last ? 'Ⅶ단원 클리어 — 통계 관제소 통과!' : '스테이지 클리어';
    el.clear_conc.innerHTML = last
      ? '다섯 스테이지를 모두 통과했어요. <b>편차 막대</b>부터 <b>제곱 탑(분산·표준편차)</b>, <b>다섯 수 상자그림</b>, <b>상관 판정 도장</b>까지 손으로 확인했습니다.'
      : '문항 <b>' + S.solved + '개</b>를 통과하고 다음 관제실이 열렸어요.<br><span style="font-size:12.5px;color:#7d8da6">방금 확인한 개념 — ' + esc(stripTags(curStage().concept)) + '</span>';
    el.clear_rows.innerHTML =
      '<div><span>난이도</span><b>' + tierInfo().name + '<em>' + tierInfo().tag + '</em></b></div>' +
      '<div><span>점수</span><b>' + S.score + '</b></div>' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '<em>%</em></b></div>' +
      '<div><span>최고 콤보</span><b>' + runMaxCombo() + '</b></div>' +
      '<div><span>통과 문항</span><b>' + S.solved + '<em>개</em></b></div>';
    el.btn_clear_next.textContent = last ? '수업 리포트 →' : '다음 스테이지 →';
    el.btn_clear_next.dataset.last = last ? '1' : '0';
    el.btn_clear_report.style.display = last ? 'none' : '';
    show('clear');
  }

  function endRun(reason) {
    if (!S || S.phase === 'clear') return;
    /* 실수로 판이 끝났을 때(무한·챌린지 전원 소진) 그 문항도 기록에 남긴다 — 마지막 오답이 빠져 정답률이 100%로 부풀지 않게.
       타임어택은 60초가 오답 연출·시간 초과 공개 도중에 끝나면 그 오답 시도도 남긴다. */
    if (!S.sub.settled && (reason === 'line' || (reason === 'time' && S.sub.wrongs > 0))) settleRound(false);
    S.phase = 'clear';
    if (SFX.bgmStop) SFX.bgmStop();
    SFX.play(reason === 'line' ? 'hurt' : 'clear');
    run.stages.push({
      badge: stageBadge(), name: stageName(),
      firstTry: S.stageStats.firstTry,
      total: S.stageStats.total,   /* 0건으로 끝난 판(타임어택 60초 종료 등)은 0/0 — 예전 Math.max(1,·)는 0/1로 보였다 */
      attempts: S.stageStats.attempts, correct: S.stageStats.correct,
      maxCombo: S.maxCombo
    });
    run.elapsedMs = mode === 'timeattack' ? S.limitT * 1000 : elapsed();
    /* R8: 캠페인은 stageClear에서 누적 시간을 확정해 두었다 — 클리어 화면을 읽는 동안의
       시간이 '걸린 시간'에 섞이지 않게 그 값을 그대로 쓴다 */
    if (mode === 'campaign' && run.elapsedMs) run.elapsedMs = Math.round(Math.min(MAX_ELAPSED, run.elapsedMs));
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S.score);
    if (mode === 'timeattack') {
      /* R9: 기록이 아직 없으면 0점으로 끝난 판도 첫 기록으로 남긴다(타임어택 {score:0,accuracy,solved},
         0점에는 등급 없음). 0점 첫 기록에는 NEW BEST 배지를 달지 않는다 */
      var prevTa = own(save.ta, 'score') ? save.ta.score : -1;
      if (prevTa < 0 || S.score > prevTa) {
        save.ta = S.score > 0 ? { score: S.score, grade: grade, accuracy: acc, solved: Math.max(S.solved, save.ta.solved || 0) }
          : { score: 0, accuracy: acc, solved: S.solved };
        run.newBest = S.score > 0;
      } else if (S.solved > (save.ta.solved || 0)) save.ta.solved = S.solved;   /* 점수는 예전 최고, 통과 문항만 늘었다 */
    } else if (mode === 'endless') {
      /* R9: 무한도 0점 첫 기록을 남긴다 — 전원을 다 잃고 0점으로 끝난 첫 판 */
      var prevEn = own(save.endless, 'score') ? save.endless.score : -1;
      if (prevEn < 0 || S.score > prevEn) {
        save.endless = { score: S.score, solved: S.solved };
        run.newBest = S.score > 0;
      } else if (S.solved > (save.endless.solved || 0)) save.endless.solved = S.solved;
    } else if (mode === 'challenge') {
      if (S.solved > (save.challenge.solved || 0) || S.score > (save.challenge.score || 0)) {
        run.newBest = true;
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

  /* 판의 오개념을 세이브에 반영한다 — 아직 저장하지 않은 몫(run.misses − 저장분)만 더한다.
     캠페인은 스테이지를 마칠 때(stageClear)·나갈 때(exitToTitle·클리어 화면 홈) 불러서
     중간에 나가도 그때까지 틀린 오개념이 기록실에 남게 한다.
     예전에는 리포트까지 열어야 writeFinalBest가 저장해서, 클리어 화면에서 바로 홈으로 가거나
     일시정지→나가기로 끝내면 그 판의 오개념이 통째로 사라졌다. */
  function flushMisses() {
    if (!run) return false;
    var saved = run.missSavedCounts || (run.missSavedCounts = {});
    var changed = false;
    Object.keys(run.misses || {}).forEach(function (k) {
      if (D.CODES && !own(D.CODES, k)) return;
      var cur = Math.max(0, parseInt(run.misses[k], 10) || 0);
      var d = cur - (saved[k] || 0);
      if (d > 0) {
        save.misses[k] = Math.min(MAX_MISS, (save.misses[k] || 0) + d);
        saved[k] = cur;
        changed = true;
      }
    });
    if (changed) writeSave();
    return changed;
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
    flushMisses();   /* 이미 저장한 몫은 빼고 남은 것만 더한다(차분 방식 — 이중 집계 없음) */
    run.missSaved = true;
    writeSave();
  }

  function bestOf(m) {
    m = m || (run ? run.mode : mode);
    if (m === 'timeattack') return save.ta.score || 0;
    if (m === 'endless') return save.endless.score || 0;
    if (m === 'challenge') return save.challenge.score || 0;
    return curBest().score || 0;
  }

  /* 이번 판 전체의 최고 콤보 — 스테이지마다 S.maxCombo가 새로 시작하므로 끝난 스테이지들의 값을 함께 본다 */
  function runMaxCombo() {
    var mx = S ? (S.maxCombo || 0) : 0;
    if (run && run.stages) run.stages.forEach(function (st) { mx = Math.max(mx, st.maxCombo || 0); });
    return mx;
  }

  /* ------------------------------------------------- 이번 판에 만든 상자그림·산점도 */
  function renderCharts() {
    if (!el.report_charts) return;
    var list = (run && run.drawn) ? run.drawn.slice(-16) : [];
    if (!list.length) { el.report_charts.innerHTML = ''; return; }
    el.report_charts.innerHTML =
      '<div class="rep-chart-block">' +
        '<h3>이번 판에 만든 상자그림 · 산점도</h3>' +
        '<p class="rc-sub">다섯 수 상자그림과 점 구름을 모았어요. 다섯 수와 상관의 방향을 다시 떠올려 보세요.</p>' +
        '<div class="rep-chart-grid">' + list.map(A.miniChartSVG).join('') + '</div>' +
      '</div>';
  }

  /* ------------------------------------------------------------------ 리포트 */
  function renderReport() {
    if (!run) return;
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S ? S.score : 0);
    var misses = Object.keys(run.misses).map(function (k) {
      var c = D.CODES[k] || { label: k, note: '' };
      return { code: k, count: run.misses[k], label: c.label, note: c.note };
    }).sort(function (a, b) { return b.count - a.count; }).slice(0, 3);
    var lastRow = run.stages.length ? run.stages[run.stages.length - 1] : null;
    var maxCombo = runMaxCombo();
    var clearedLabel = run.cleared ? '⑤ 보스 · 팩트체크까지'
      : (run.mode !== 'campaign'
        ? (run.mode === 'timeattack' ? '⏱ 60초 타임어택' : (run.mode === 'endless' ? '∞ 무한 관측' : '★ 챌린지'))
        : (lastRow ? lastRow.badge + ' ' + lastRow.name + '까지' : '기록 없음'));
    /* 지도교사 한 줄 — 공용 ArcadeReport.mount의 rich()가 한 번만 이스케이프하므로(c37b9b5)
       여기서 미리 esc하지 않는다. 미리 esc하면 "·&·'가 &amp;quot;·&amp;#39;처럼 두 번 이스케이프돼
       글자 그대로 보인다(rich 정제 회귀). CODES.line·label·note는 모두 원문 텍스트에 <b>만 허용된다. */
    var midCampaign = (run.mode === 'campaign' && !run.cleared);   /* 5스테이지 완주 전 중간 리포트 */
    var topCode = misses.length ? misses[0].code : '';
    var topNote = (D.CODES[topCode] || {}).note || '';
    var topLabel = misses.length ? stripTags(misses[0].label) : '';
    var teacher;
    if (topCode === 'time-out') {
      /* 시간 초과만 남은 판(챌린지 방치·타임어택 0문항)은 '시간 초과로 판단 못 함 개념부터'처럼
         어색하지 않게, 제한 시간 안에 답을 확정하는 순서를 짚는 한 줄로 따로 쓴다 */
      teacher = run.correct === 0
        ? '이번 판은 제한 시간 안에 답을 확정하지 못했어요. <b>문제를 읽고 답을 고르는 시간</b>을 먼저 연습해 보세요.'
        : '오늘은 <b>제한 시간 안에 답을 확정하는 것</b>만 다시 짚어 주세요. ' + topNote;
    } else if (!run.attempts) {
      teacher = '이번 판에는 답을 확정하지 못했어요. <b>평균선·편차 막대</b>부터 다시 짚어 주세요.';
    } else if (run.correct === 0 && misses.length) {
      /* 한 문항도 통과하지 못한 판(타임어택 0점·무한 전원 소진·챌린지 첫 실수)은 '하나만 다시 짚어'보다
         통과하지 못한 판임을 먼저 짚는다 */
      teacher = '이번 판에는 한 문항도 통과하지 못했어요. <b>' + topLabel + '</b> 개념부터 다시 짚어 주세요. ' + topNote;
    } else if (misses.length) {
      /* 코드별로 준비한 교사 한 줄(CODES.line)을 그대로 쓴다 — '못 함 하나만'처럼 조사가 어색해지지 않게 */
      var c0 = D.CODES[topCode] || {};
      teacher = c0.line || ('오늘은 <b>' + topLabel + '</b> 하나만 다시 짚어 주세요. ' + topNote);
    } else {
      teacher = (midCampaign ? '지금까지는 한 번에 모두 통과했어요. ' : '한 번에 모두 통과했어요. ') + '<b>상자는 Q1~Q3, 상자 안 선은 중앙값</b>을 학생이 직접 설명하게 해 보세요.';
    }
    window.ArcadeReport.mount(el.report_mount, {
      title: run.mode === 'campaign' ? (midCampaign ? '수업 중간 리포트' : '수업 마무리 리포트')
        : (run.mode === 'timeattack' ? '60초 타임어택 리포트' : (run.mode === 'endless' ? '무한 관측 리포트' : '챌린지 리포트')),
      unitLabel: '중3 Ⅶ단원 · 통계',
      modeLabel: (run.mode === 'campaign' ? '수업 모드' : (run.mode === 'timeattack' ? '타임어택' : (run.mode === 'endless' ? '무한 관측' : '챌린지')))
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
        { label: '통과 문항', value: (run.correct || 0) + '개' },
        { label: '최고 콤보', value: maxCombo + '연속' },
        { label: '남은 전원', value: (S && run.mode !== 'timeattack' ? S.energy + '/' + S.maxEnergy : '—') }
      ]
    });
    renderCharts();
    var score = S ? S.score : 0;
    var modeBest = bestOf(run.mode);
    /* R9: 0점 완주도 타임어택·무한은 첫 기록으로 남는다(own 'score' 키 존재) — 리포트 인증에
       '이 모드 최고 0점'을 보여 주고, 0점 첫 기록에는 NEW BEST 배지를 달지 않는다.
       기록이 정말 없는 판(챌린지 첫 실수 등)·완주 전 캠페인 중간 리포트만 '기록 없음'으로 보여 준다 */
    var hasModeRec = run.mode === 'timeattack' ? own(save.ta, 'score')
      : (run.mode === 'endless' ? own(save.endless, 'score')
        : ((save.challenge.solved || 0) > 0 || (save.challenge.score || 0) > 0));
    var isNew = !!run.newBest && score > 0;
    var bestShown = run.mode === 'campaign' ? modeBest : Math.max(modeBest, score);
    var certBest = run.mode === 'campaign'
      ? (bestShown > 0 ? '이 모드 최고 ' + bestShown + '점' : '아직 완주 기록이 없어요 — 5스테이지를 모두 마치면 기록돼요')
      : ((hasModeRec || score > 0) ? '이 모드 최고 ' + bestShown + '점' : '아직 이 모드 기록이 없어요');
    el.report_cert.innerHTML =
      '<div class="cert">' +
        (isNew ? '<span class="cert-new">NEW BEST</span>' : '') +
        '<div class="cert-top"><span>PICKLE ARCADE · G3 UNIT 7</span><span>통계 관제소 Ⅲ · ' + tierInfo().name + '</span></div>' +
        '<div class="cert-grade" data-grade="' + grade + '">' + grade + '</div>' +
        '<div class="cert-score">' + score + '<span>점</span></div>' +
        '<div class="cert-rows">' +
          '<div><span>정답률</span><b>' + Math.round(acc * 100) + '%</b></div>' +
          '<div><span>첫 시도 정답</span><b>' + run.firstTry + '/' + run.total + '</b></div>' +
          '<div><span>최고 콤보</span><b>' + maxCombo + '</b></div>' +
        '</div>' +
        '<div class="cert-foot">' + new Date().toLocaleDateString('ko-KR') + ' · ' + tierInfo().name + '(' + tierInfo().tag + ') · 이 기기에만 저장됨</div>' +
        '<div class="cert-best">' + certBest + '</div>' +
      '</div>';
    el.record_ribbon.classList.toggle('on', !!isNew);
    if (el.btn_report_stage) el.btn_report_stage.textContent = run.mode === 'campaign' ? '스테이지 선택' : '타이틀로';
    var tname = tierInfo().name + '(' + tierInfo().tag + ')';
    if (run.mode === 'campaign') {
      el.report_best.textContent = curBest().score
        ? '수업 모드 최고 ' + curBest().score + '점 · ' + (curBest().grade || '-') + '등급 · 진행 ' + progStage() + '/' + stageList().length + ' · ' + tname
        : '아직 수업 모드 최고 기록이 없어요 — 5스테이지를 모두 마치면 기록돼요. 진행 ' + progStage() + '/' + stageList().length + ' · ' + tname;
    } else if (!hasModeRec) {
      el.report_best.textContent = (run.mode === 'timeattack' ? '타임어택' : (run.mode === 'endless' ? '무한 관측' : '챌린지')) + ' 아직 기록이 없어요 — 한 문제라도 맞히면 기록돼요.';
    } else if (modeBest <= 0) {
      el.report_best.textContent = (run.mode === 'timeattack' ? '타임어택 최고 0점 · 문항 ' + (save.ta.solved || 0) + '개 통과 · ' + tname
        : '무한 관측 최고 0점 · 문항 ' + (save.endless.solved || 0) + '개 통과 · ' + tname);
    } else if (run.mode === 'timeattack') {
      el.report_best.textContent = '타임어택 최고 ' + modeBest + '점 · ' + (save.ta.grade ? save.ta.grade + '등급 · ' : '') + '이번 판 정답률 ' + Math.round(acc * 100) + '% · ' + tname;
    } else if (run.mode === 'endless') {
      el.report_best.textContent = '무한 관측 최고 ' + modeBest + '점 · 문항 ' + (save.endless.solved || 0) + '개 통과 · ' + tname;
    } else {
      el.report_best.textContent = '챌린지 최고 ' + (save.challenge.solved || 0) + '문항 · ' + (save.challenge.score || 0) + '점 · ' + tname;
    }
  }

  /* ---------------------------------------------------------------- 난이도 선택
     타이틀의 1단계(쉬움)/2단계(도전) — 잠금 없이 둘 다 바로 고른다.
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
    /* 소요 시간 — 지금 고른 단계의 스테이지별 minutes 합(1단계 약 14분 / 2단계 약 20분) */
    if (el.fact_time) {
      var mins = 0;
      stageList().forEach(function (st) { mins += parseInt(st.minutes, 10) || 0; });
      if (mins) el.fact_time.textContent = '약 ' + mins + '분';
    }
    /* 60초 타임어택에 쓰는 문항 수 — ①~④ 스테이지 문항 합(단계마다 다르다) */
    if (el.mode_ta_sub) {
      var list0 = stageList(), poolN = 0;
      for (var pi = 0; pi < Math.min(4, list0.length); pi++) poolN += list0[pi].rounds.length;
      el.mode_ta_sub.textContent = '60초 동안 ' + poolN + '문항이 쏟아짐 · 점수 등급';
    }
    if (el.mode_endless_sub) el.mode_endless_sub.textContent = '전원 ' + (tier === 1 ? 4 : 3) + ' · 점점 빨라짐';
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
    var cb = curBest(), ps = progStage(), pc = progCleared();
    if (cb && cb.score) parts.push('최고 <b>' + cb.score + '점</b> · ' + esc(cb.grade || '-') + '등급');
    if (ps > 0) parts.push('진행 <b>' + ps + '/' + stageList().length + '</b>' + (pc ? ' (완주)' : ''));
    /* R9: 0점 완주도 타임어택·무한은 기록이다(own 'score' 키 존재) — '타임어택 0점'·'무한 0점' 그대로 표시 */
    if (save.ta && own(save.ta, 'score')) parts.push('타임어택 <b>' + esc(save.ta.score) + '점</b>');
    if (save.endless && own(save.endless, 'score')) parts.push('무한 <b>' + esc(save.endless.score) + '점</b>');
    if (save.challenge && save.challenge.solved) parts.push('챌린지 <b>' + save.challenge.solved + '문항</b>');
    el.title_best.innerHTML = parts.length ? parts.join(' · ') : '아직 기록이 없어요 — 첫 관측 보드를 켜 보세요.';
    /* 이어하기는 이어 갈 스테이지가 있을 때만 — 완주 뒤(clearedLv)나 완주 표시만 빠진
       5/5 저장값(레거시 stage=5 포함)에서는 누르면 ① 인트로가 열려 '이어하기'가 오해를 샀다 */
    var canCont = ps > 0 && ps < stageList().length && !pc;
    el.btn_continue.style.display = canCont ? '' : 'none';
    el.btn_continue.textContent = '이어하기';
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
      var r = b ? clamp((b.score || 0) / 2600, 0, 1) : 0;
      var cls = r >= 0.8 ? 'fill' : (r >= 0.55 ? 'fill mid' : 'fill low');
      return '<div class="rec-bar"><span class="nm">' + st.badge + ' ' + esc(st.short || st.name) + '</span>' +
        '<span class="track"><span class="' + cls + '" style="width:' + Math.round(r * 100) + '%"></span></span>' +
        '<span class="v">' + (b ? b.score + '점' : '—') + '</span></div>';
    }).join('');
    var cbR = curBest(), lvSum = stageList().length;
    var bothProg = '1단계 ' + (save.stageLv['1'] || 0) + '/' + lvSum + (save.clearedLv['1'] ? '(완주)' : '') +
      ' · 2단계 ' + (save.stageLv['2'] || 0) + '/' + lvSum + (save.clearedLv['2'] ? '(완주)' : '');
    var playLine = '이 기기에만 저장됩니다';
    if (save.plays) playLine += ' · ' + save.plays + '판 플레이';
    if (save.updatedAt) playLine += ' · 마지막 ' + save.updatedAt.slice(5, 16).replace('T', ' ');
    if (el.records_sub) el.records_sub.textContent = playLine;
    el.records_mount.innerHTML =
      '<div class="rec-grid">' +
        '<div class="rec-card"><h4>🎓 수업 모드 최고</h4><div class="big"><b>' + (cbR.score || 0) + '</b><span>점</span>' +
          '<span class="grade">' + esc(cbR.grade || '-') + '</span></div>' +
          '<p>정답률 ' + (cbR.accuracy ? Math.round(cbR.accuracy * 100) : 0) + '% · ' + bothProg + '</p></div>' +
        '<div class="rec-card"><h4>⏱ 60초 타임어택</h4><div class="big"><b>' + (save.ta.score || 0) + '</b><span>점</span>' +
          (save.ta.grade ? '<span class="grade">' + esc(save.ta.grade) + '</span>' : '') + '</div>' +
          '<p>문항 ' + (save.ta.solved || 0) + '개 통과</p></div>' +
        '<div class="rec-card"><h4>∞ 무한 관측</h4><div class="big"><b>' + (save.endless.score || 0) + '</b><span>점</span></div>' +
          '<p>문항 ' + (save.endless.solved || 0) + '개 통과</p></div>' +
        '<div class="rec-card"><h4>★ 챌린지</h4><div class="big"><b>' + (save.challenge.solved || 0) + '</b><span>문항</span></div>' +
          '<p>최고 ' + (save.challenge.score || 0) + '점 · 실수 1회면 종료</p></div>' +
        '<div class="rec-card rec-wide"><h4>🚩 스테이지별 최고 · ' + tierInfo().name + '</h4><div class="rec-bars">' + stageBars + '</div></div>' +
        '<div class="rec-card rec-wide"><h4>🚨 누적 오개념</h4>' +
          (top.length ? '<div class="rec-miss">' + top.map(function (k) {
            var c = D.CODES[k] || { label: k };
            return '<div><span>' + esc(c.label) + '</span><em>' + m[k] + '회</em></div>';
          }).join('') + '</div>' : '<p>아직 쌓인 오개념이 없어요. 한 판 끝내면 여기에 기록됩니다.</p>') +
        '</div>' +
      '</div>';
    show('records');
  }

  /* ------------------------------------------------------------------ 일시정지 */
  function openPause() {
    if (screen !== 'play' || !S || S.phase !== 'run' || S.paused) return;
    pauseReturnFocus = document.activeElement;
    S.paused = true;
    run.pauseStart = now();
    /* 일시정지하는 순간 배너가 아직 떠 있었으면 배너 CSS와 예약 타이머만 거둔다 —
       남은 유예 시간(S.bannerT)은 그대로 두었다가 복귀할 때 그만큼 배너를 다시 보여 준다(입력·시계는 계속 정지) */
    if (S.bannerT > 0) {
      clearTimeout(showBanner._t);
      if (el.stage_banner) el.stage_banner.classList.remove('on');
      if (el.play_head) el.play_head.classList.remove('banner-on');
    }
    el.pause.classList.add('on');
    syncModalInert();
    el.pause_stage.textContent = tierInfo().name + ' · ' + stageBadge() + ' ' + stageName();
    el.pause_score.textContent = S.score + '점';
    /* R9: 일시정지 카드도 클리어·사이드·리포트와 같은 판(run) 전체 기준 — 정답률·최고 콤보를
       판 전체 값으로 넣어 네 칸 한 줄(통과·정답률·최고 콤보·전원)로 보여 준다 */
    el.pause_rows.innerHTML =
      '<div><span>통과</span><b>' + S.solved + (mode === 'campaign' ? '/' + S.totalRounds : '') + '</b></div>' +
      '<div><span>정답률</span><b>' + ((run && run.attempts) ? Math.round(runAcc() * 100) + '%' : '—') + '</b></div>' +
      '<div><span>최고 콤보</span><b>' + runMaxCombo() + '</b></div>' +
      '<div><span>전원</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
    el.btn_pause_sound.textContent = SFX.enabled() ? '소리 끄기' : '소리 켜기';
    el.btn_pause_restart.textContent = mode === 'campaign' ? '이 스테이지 다시' : '처음부터 다시';
    /* 일시정지하는 순간 끌던 손잡이(평균선·편차 합·사분위범위 자)를 놓아 둔다 —
       재개 뒤 버튼을 누르지 않아도 마우스만 움직이면 따라오던 것을 막는다 */
    if (S.sv) { S.sv.dragging = null; S.sv.drag = null; }
    if (SFX.bgmStop) SFX.bgmStop();
    SFX.play('pause');
    /* 키보드 사용자 — Enter·Space가 바로 '계속하기'로 가도록 포커스를 옮긴다 */
    if (el.btn_resume && el.btn_resume.focus) { try { el.btn_resume.focus({ preventScroll: true }); } catch (e) { el.btn_resume.focus(); } }
  }

  function closePause(noRestore) {
    if (!S || !S.paused) return;
    S.paused = false;
    if (run.pauseStart) { run.pauseMs += now() - run.pauseStart; run.pauseStart = 0; }
    S.lastWall = now();   /* 60초 타임어택 벽시계 — 멈춰 있던 시간을 빼고 지금부터 다시 센다 */
    el.pause.classList.remove('on');
    syncModalInert();
    /* 일시정지 창 안에 있던 포커스가 사라진 버튼·HUD 버튼에 남아 엉뚱한 곳이 눌리지 않게 먼저 내려놓는다 */
    try {
      var ae = document.activeElement;
      if (ae && el.pause.contains(ae)) ae.blur();
    } catch (e) {}
    var back = pauseReturnFocus; pauseReturnFocus = null;
    if (!noRestore) restoreFocusToGame(back);   /* 다시 시작·나가기 때는 되돌리지 않는다 */
    /* 시작 배너가 떠 있는 동안 일시정지했다가 돌아오면 남은 유예 시간만큼 배너를 다시 보여 준다 —
       배너 없이 입력만 막힌 채 남지 않게 */
    if (!noRestore && screen === 'play' && S.bannerT > 0 && el.stage_banner) {
      el.stage_banner.classList.add('on');
      if (el.play_head) el.play_head.classList.add('banner-on');
      clearTimeout(showBanner._t);
      showBanner._t = setTimeout(function () {
        if (el.stage_banner) el.stage_banner.classList.remove('on');
        if (el.play_head) el.play_head.classList.remove('banner-on');
      }, Math.max(80, Math.round(S.bannerT * 1000)));
    }
    lastTs = 0;
    if (screen === 'play' && SFX.bgmStart) SFX.bgmStart();
  }

  function restartStage() {
    if (!S) return;
    var idx = S.stageIdx;
    var carry = S.scoreBase;
    var wasMode = mode;
    var drawnBase = (S.drawnBase !== undefined) ? S.drawnBase : null;
    if (run && wasMode === 'campaign') {
      var stt = S.stageStats;
      run.attempts = Math.max(0, run.attempts - stt.attempts);
      run.correct = Math.max(0, run.correct - stt.correct);
      run.firstTry = Math.max(0, run.firstTry - stt.firstTry);
      run.total = Math.max(0, run.total - stt.total);
      var ms = run.missSavedCounts || (run.missSavedCounts = {});
      Object.keys(stt.misses).forEach(function (k) {
        run.misses[k] = (run.misses[k] || 0) - stt.misses[k];
        if (run.misses[k] <= 0) delete run.misses[k];
        /* 이미 저장한 몫이 남은 오답 수보다 크면 그만큼 낮춰 — 다시 틀린 오답이 차분에 잡히게 */
        if (ms[k]) { ms[k] = Math.min(ms[k], run.misses[k] || 0); if (!ms[k]) delete ms[k]; }
      });
      /* 이번 스테이지에 그린 그림만 지운다 — 문항 수와 그린 수가 달라도 지난 스테이지는 건드리지 않게 */
      if (run.drawn) run.drawn = run.drawn.slice(0, drawnBase !== null ? Math.min(drawnBase, run.drawn.length) : Math.max(0, run.drawn.length - stt.total));
    } else if (run) {
      /* 무한·타임어택·챌린지를 "처음부터 다시" 하면 판 전체를 그 자리에서 다시 시작한다.
         그 전에 그때까지 틀린 오개념은 기록실에 저장한다 — 예전에는 run.misses만 지워서 사라졌다 */
      flushMisses();
      run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0; run.elapsedMs = 0;
      run.stages = []; run.misses = {}; run.drawn = [];
      run.attempts = 0; run.correct = 0; run.firstTry = 0; run.total = 0;
      run.newBest = false; run.bestSaved = false; run.missSaved = false; run.missSavedCounts = {};
    }
    closePause(true);
    if (el.feed) el.feed.className = 'feed';
    placeToast();
    if (wasMode === 'campaign') {
      run.carry = carry;
      /* R8: 버린 시도의 시간은 세지 않는다 — 앞서 깬 스테이지들의 누적만 이어받는다 */
      run.priorMs = numOf(save.elapsedLv[lvKey()], MAX_ELAPSED);
      run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0; run.elapsedMs = 0;
      startStage(idx);
    } else {
      startStage(0);
    }
  }

  function exitToTitle() {
    flushMisses();   /* 중간에 나가도 그때까지 틀린 오개념은 저장 */
    closePause(true);
    if (SFX.bgmStop) SFX.bgmStop();
    S = null;
    if (el.feed) el.feed.className = 'feed';
    if (el.chips) el.chips.innerHTML = '';
    if (el.stage_banner) el.stage_banner.classList.remove('on');
    if (el.play_head) el.play_head.classList.remove('banner-on');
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
    if (!S || !S.hits) return null;
    for (var i = S.hits.length - 1; i >= 0; i--) {
      var h = S.hits[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }

  /* 멀티터치 가드 — 첫 손가락이 끌던 손잡이·평균선을 두 번째 손가락 움직임이 끌고 가지 않게,
     포인터 하나만 추적한다(pointerId가 다르면 무시). */
  var activePid = null;
  function samePid(e) {
    return !e || e.pointerId === undefined || e.pointerId === null || activePid === null || e.pointerId === activePid;
  }
  function capturePointer(e) {
    try { if (e && e.pointerId !== undefined && e.pointerId !== null && el.wrap.setPointerCapture) el.wrap.setPointerCapture(e.pointerId); } catch (err) {}
  }
  function releaseDrag() { if (S && S.sv) { S.sv.dragging = null; S.sv.drag = null; } }

  function pointerDown(e) {
    /* 보조 버튼(우클릭·휠 클릭)은 받지 않는다 — 왼쪽 버튼·터치·펜(button 0)만.
       전에는 우클릭에도 카드가 판정되고 평균선·손잡이가 그 자리로 튀었다 */
    if (e && e.button !== undefined && e.button !== null && e.button !== 0) return;
    if (!canAct()) return;
    if (!samePid(e)) return;
    if (e && e.pointerId !== undefined && e.pointerId !== null) activePid = e.pointerId;
    SFX.unlock();
    var p = canvasPoint(e);
    var h = hitAt(p.x, p.y);
    if (!h || !S.step) return;
    var st = S.step, sv = S.sv;
    if (h.id === 'meanline') {
      sv.dragging = 'mean';
      capturePointer(e);
      setMean(A.valueFromY(p.y));
      return;
    }
    if (h.id === 'dial') {
      sv.dragging = 'dial';
      capturePointer(e);
      setDial(A.dialFromX(p.x));
      return;
    }
    if (h.id === 'pin') { pinTap(h.i); return; }
    if (h.id === 'bar') { barTap(h.i); return; }
    if (h.id === 'card') { cardTap(h.i); return; }
    if (h.id === 'slot') { slotTap(h.i); return; }
    if (h.id === 'iqrL' || h.id === 'iqrR') {
      sv.drag = h.id === 'iqrL' ? 'l' : 'r';
      capturePointer(e);
      setIqrHandle(sv.drag, A.iqrSnapAt(p.x));
      return;
    }
    if (h.id === 'plate') { judgeChoice(h.i); return; }
    if (h.id === 'btnDiv') { divide(); return; }
    if (h.id === 'btnSqrt') { sqrtAct(); return; }
    if (h.id === 'btnConfirm') { confirmTower(); return; }
  }
  function pointerMove(e) {
    if (screen !== 'play' || !S || S.paused) return;
    if (!samePid(e)) return;
    var sv = S.sv;
    if (!sv) return;
    if (sv.dragging === 'mean') {
      setMean(A.valueFromY(canvasPoint(e).y));
      return;
    }
    if (sv.dragging === 'dial') {
      setDial(A.dialFromX(canvasPoint(e).x));
      return;
    }
    if (sv.drag === 'l' || sv.drag === 'r') {
      setIqrHandle(sv.drag, A.iqrSnapAt(canvasPoint(e).x));
      return;
    }
    var p = canvasPoint(e);
    var hh = hitAt(p.x, p.y);
    if (el.wrap) el.wrap.style.cursor = hh ? 'pointer' : 'default';
  }
  function pointerUp(e) {
    if (!samePid(e)) return;
    activePid = null;
    releaseDrag();
  }
  /* pointercancel — 브라우저가 포인터를 뺏은 경우 끌기만 취소한다(포인터 캐처 해제) */
  function pointerCancel(e) {
    if (!samePid(e)) return;
    activePid = null;
    releaseDrag();
    try { if (el.wrap && el.wrap.releasePointerCapture && e && e.pointerId !== undefined && e.pointerId !== null) el.wrap.releasePointerCapture(e.pointerId); } catch (err) {}
  }

  function bindInput() {
    var wrap = el.wrap;
    wrap.addEventListener('pointerdown', pointerDown);
    wrap.addEventListener('pointermove', pointerMove);
    window.addEventListener('pointerup', pointerUp);
    window.addEventListener('pointercancel', pointerCancel);
    window.addEventListener('resize', pointerUp);
    /* 포인터 캡처가 도중에 끊긴 경우에도 손을 뗀 것으로 본다 — pointerup을 못 받아 activePid가
       묶여 다음 터치가 통째로 무시되는 일 방지. 정상 pointerup 뒤에는 activePid가 이미 null이다 */
    wrap.addEventListener('lostpointercapture', function (e) {
      if (activePid === null || !e || e.pointerId !== activePid) return;
      activePid = null; releaseDrag();
    });
    /* 우클릭·길게 누르기가 브라우저 메뉴를 띄우지 않게 */
    wrap.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    if (el.chips) {
      el.chips.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-act]') : null;
        if (b) { SFX.unlock(); chipAct(b.getAttribute('data-act')); }
      });
      /* 칩 우클릭·모바일 길게 누르기가 브라우저 메뉴를 띄우지 않게 */
      el.chips.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    }
    document.addEventListener('keydown', function (e) {
      var k = e.key, lk = k.toLowerCase();
      /* Enter·Space 연타 가드 — 키를 누르고 있어 생기는 반복(repeat)은 확정·전환으로 세지 않는다 */
      if (e.repeat && (k === 'Enter' || k === ' ' || k === 'Spacebar')) { e.preventDefault(); return; }
      /* 도움말이 열려 있으면 Tab은 도움말 안에서만 돌고, Esc·Enter·Space는 닫기만 한다.
         게임 키·뒤 버튼은 먹지 않는다. 닫기 버튼에 포커스가 있을 때의 Enter·Space는 버튼 기본 클릭에 양보한다 */
      if (el.help && el.help.classList.contains('on')) {
        if (k === 'Tab') { trapTab(el.help, e); return; }
        if ((k === 'm' || k === 'M' || e.code === 'KeyM') && !e.repeat) { toggleSound(); return; }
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
      if (lk === 'm') { if (!e.repeat) toggleSound(); return; }
      if (k === 'Escape') {
        if (screen === 'play') { if (S && S.paused) closePause(); else openPause(); return; }
        if (screen === 'intro') { show('title'); return; }
        if (screen === 'records') { paintTitle(); show('title'); return; }
        return;
      }
      /* 일시정지 창이 열려 있으면 Tab은 창 안에서만 돈다. 포커스된 창 안 버튼의 Enter·Space는 그 버튼에
         양보하고(계속하기·이 스테이지 다시·소리·나가기), 포커스가 버튼에 없을 때만 Enter·Space=계속하기.
         예전에는 Tab이 HUD ✕·⏸·칩까지 빠져나가 멈춘 판에서 포커스가 엉뚱한 곳에 남았다 */
      if (screen === 'play' && S && S.paused) {
        if (k === 'Tab') { trapTab(el.pause, e); return; }
        if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
          if (focusedControl(el.pause)) return;   /* 포커스된 창 안 버튼이 눌리게 양보 */
          e.preventDefault(); if (guardNav(220)) closePause();
        }
        return;
      }
      if (screen === 'title' && k === 'Enter') {
        var aeT = document.activeElement;
        if (aeT && aeT.closest && aeT.closest('#diff-pick')) {
          /* 이미 고른 칩에 포커스가 있으면 출발, 아직 안 고른 칩이면 기본 클릭으로 단계만 바꾼다 */
          if (+aeT.getAttribute('data-level') !== tier) return;
        } else if (focusedControl()) {
          /* 모드 카드·기록실·도움말·관측 시작처럼 포커스된 버튼의 기본 클릭을 가로채지 않는다 */
          return;
        }
        e.preventDefault(); SFX.unlock();
        if (!guardNav(320)) return;
        openIntro(0);
        return;
      }
      if (screen === 'intro' && (k === 'Enter' || k === ' ' || k === 'Spacebar')) {
        /* '← 나가기'에 포커스가 있으면 그 버튼의 기본 클릭(나가기)을 살린다 */
        var ib = focusedControl();
        if (ib && ib.id !== 'btn-intro-go') return;
        e.preventDefault(); SFX.unlock();
        if (!guardNav(320)) return;
        newRun('campaign', parseInt(el.btn_intro_go.dataset.idx, 10) || 0);
        return;
      }
      if (screen === 'clear' && (k === 'Enter' || k === ' ' || k === 'Spacebar')) {
        /* 클리어 화면에서도 Enter/Space로 주 버튼(다음 스테이지 · 수업 리포트).
           다른 버튼('아케이드 홈' 등)에 포커스가 있으면 그 버튼의 기본 클릭을 살린다 */
        var cb = focusedControl();
        if (cb && cb.id !== 'btn-clear-next') return;
        e.preventDefault(); SFX.unlock();
        if (!guardNav(320)) return;
        if (el.btn_clear_next) el.btn_clear_next.click();
        return;
      }
      if (screen !== 'play' || !canAct()) return;
      /* 플레이 중 HUD 버튼(일시정지·홈 등)에 포커스가 있을 때 Enter/Space는 기본 클릭에 양보한다 */
      if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
        var hudF = document.activeElement;
        if (hudF && hudF.closest && hudF.closest('.hud')) return;
      }
      var st = S.step, sv = S.sv;
      if (st.type === 'balance') {
        if (k === 'ArrowUp') { e.preventDefault(); setMean(sv.mean + (st.unit || 1)); return; }
        if (k === 'ArrowDown') { e.preventDefault(); setMean(sv.mean - (st.unit || 1)); return; }
        if (k === 'Enter' || k === ' ') { e.preventDefault(); confirmBalance(); return; }
        if (k === 'ArrowRight') { e.preventDefault(); setMean(sv.mean + (st.unit || 1)); return; }
        if (k === 'ArrowLeft') { e.preventDefault(); setMean(sv.mean - (st.unit || 1)); return; }
      } else if (st.type === 'devsum') {
        if (k === ' ' || lk === 's') { e.preventDefault(); buildNextPin(); return; }
        if (k === 'ArrowUp' || k === 'ArrowRight') { e.preventDefault(); setDial(sv.dial + (st.unit || 1)); return; }
        if (k === 'ArrowDown' || k === 'ArrowLeft') { e.preventDefault(); setDial(sv.dial - (st.unit || 1)); return; }
        if (k === 'Enter') { e.preventDefault(); confirmDevsum(); return; }
      } else if (st.type === 'tower') {
        if (k === ' ' || lk === 's') { e.preventDefault(); squareNext(); return; }
        if (lk === 'd') { e.preventDefault(); divide(); return; }
        if (lk === 'r') { e.preventDefault(); sqrtAct(); return; }
        if (k === 'Enter') { e.preventDefault(); confirmTower(); return; }
      } else if (st.type === 'five') {
        if (k === 'ArrowLeft') { e.preventDefault(); cycleCard(-1); return; }
        if (k === 'ArrowRight') { e.preventDefault(); cycleCard(1); return; }
        if (k >= '1' && k <= '5') { e.preventDefault(); slotTap(parseInt(k, 10) - 1); return; }
        if (k === 'Enter') { e.preventDefault(); confirmFive(); return; }
      } else if (st.type === 'iqr') {
        if (k === 'ArrowLeft') { e.preventDefault(); if (e.shiftKey) setIqrHandle('r', sv.r - 1); else setIqrHandle('l', sv.l - 1); return; }
        if (k === 'ArrowRight') { e.preventDefault(); if (e.shiftKey) setIqrHandle('r', sv.r + 1); else setIqrHandle('l', sv.l + 1); return; }
        if (k === 'Enter') { e.preventDefault(); confirmIqr(); return; }
      } else {
        if (k >= '1' && k <= '9') {
          e.preventDefault();
          var pi = parseInt(k, 10) - 1;
          if (optsOf(st)[pi]) judgeChoice(pi);
          return;
        }
        if (k === 'Enter' || k === ' ') { e.preventDefault(); /* 판단 카드는 번호로 고른다 */ }
      }
    });
    el.btn_help_close && el.btn_help_close.addEventListener('click', closeHelp);
    el.btn_how && el.btn_how.addEventListener('click', openHelp);
    if (el.help) el.help.addEventListener('click', function (e) { if (e.target === el.help) closeHelp(); });
    el.btn_sound && el.btn_sound.addEventListener('click', toggleSound);
    /* HTML 버튼·모드 카드·단계 칩·뒤로 가기 클릭 효과음 (조작 칩은 각 동작이 자기 소리를 낸다) */
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var b = t.closest('button, .mode-card, a.back');
      if (!b) return;
      if (b.closest('#chips') || b.id === 'btn-sound' || b.id === 'btn-pause-sound') return;
      SFX.unlock();
      SFX.play('click');
    }, true);
  }

  /* ------------------------------------------------------------------ 모달 포커스
     모달(도움말·일시정지)이 떠 있을 때 Tab 포커스가 그 안에서만 돌게 한다.
     예전에는 Tab이 뒤 화면의 타이틀 버튼·HUD ✕/⏸·조작 칩으로 빠져나갔다. */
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
  /* 지금 포커스가 올라가 있는 보이는 버튼·링크 — Enter·Space를 가로채지 않고 그 버튼의
     기본 클릭이 일어나게 둘지 판단할 때 쓴다. 숨은 화면의 버튼은 getClientRects()가 비어 걸러진다 */
  function focusedControl(scope) {
    var a = document.activeElement;
    if (!a || a === document.body) return null;
    var tag = a.tagName;
    if (tag !== 'BUTTON' && tag !== 'A') return null;
    if (a.disabled) return null;
    if (!a.getClientRects || !a.getClientRects().length) return null;
    if (scope && !scope.contains(a)) return null;
    return a;
  }

  /* 일시정지·도움말 창이 떠 있으면 배경을 inert로 잠그고(스크린리더·Tab이 뒤 화면으로 새지 않게),
     inert를 지원하지 않는 브라우저는 focusin 가드가 창 밖으로 나간 포커스를 되돌린다.
     창을 닫으면 열기 전 포커스로 되돌린다. 단, 플레이 화면 버튼으로 되돌리면 다음 Enter가
     그 버튼(일시정지·사운드)을 다시 누르므로, 게임으로 돌아올 때는 포커스를 비워 Enter=게임 입력으로 돌린다. */
  var pauseReturnFocus = null, helpReturnFocus = null;
  function setInert(node, on) {
    if (node && 'inert' in node) { try { node.inert = !!on; } catch (e) {} }
  }
  function syncModalInert() {
    var app = document.querySelector('.app');
    var helpOn = !!(el.help && el.help.classList.contains('on'));
    var pauseOn = !!(screen === 'play' && S && S.paused);
    setInert(app, helpOn);   /* 도움말은 .app 밖(body)에 있다 — .app 전체를 잠근다 */
    /* 일시정지 창은 .screen[data-screen="play"] 안에 있어 그 화면은 두고 형제(.play-shell)만 잠근다 */
    setInert(document.querySelector('.play-shell'), pauseOn);
  }
  function focusInside(scope, target) {
    if (!scope || !target) return;
    var ae = document.activeElement;
    if (ae && scope.contains(ae)) return;
    try { target.focus({ preventScroll: true }); } catch (e) { try { target.focus(); } catch (e2) {} }
  }
  function restoreFocus(elm) {
    /* offsetParent는 position:fixed 요소에서 null이라 복원이 누락될 수 있다 — 실제로 그려지는지로 판단 */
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
  function openHelp() {
    if (!el.help) return;
    helpReturnFocus = document.activeElement;
    el.help.classList.add('on');
    syncModalInert();
    try { if (el.btn_help_close) el.btn_help_close.focus({ preventScroll: true }); } catch (e) {}
  }
  function closeHelp() {
    if (!el.help || !el.help.classList.contains('on')) return;
    el.help.classList.remove('on');
    syncModalInert();
    var back = helpReturnFocus; helpReturnFocus = null;
    try {
      var ae = document.activeElement;
      if (ae && el.help.contains(ae)) ae.blur();
    } catch (e) {}
    restoreFocus(back);   /* 도움말은 타이틀에서만 열립니다 — 열기 전 버튼(?)으로 포커스 복귀 */
  }

  function toggleSound() {
    var on = SFX.toggle();
    if (el.btn_sound) el.btn_sound.textContent = on ? '🔊' : '🔇';
    if (el.btn_pause_sound) el.btn_pause_sound.textContent = on ? '소리 끄기' : '소리 켜기';
    if (on && screen === 'play' && S && S.phase === 'run' && !S.paused && SFX.bgmStart) SFX.bgmStart();
    if (!on && SFX.bgmStop) SFX.bgmStop();
    toast(on ? '소리 켜짐' : '소리 꺼짐');
  }

  /* ------------------------------------------------------------------ 루프 */
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    if (screen === 'play' && S) {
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
    if (!S) return;
    /* 시간 표시만 6프레임(≈0.1초)마다 — HUD·하트·칩 innerHTML은 점수·상태가 바뀔 때만 다시 그린다 */
    if (el.hud_time && hudTick % 6 === 0) {
      if (mode === 'timeattack') {
        var left = Math.max(0, 60 - S.limitT);
        el.hud_time.textContent = Math.ceil(left) + '초';
        el.hud_time.classList.toggle('hot', left < 11);
      } else {
        el.hud_time.textContent = Math.ceil(Math.max(0, S.timeLeft)) + '초';
        el.hud_time.classList.toggle('hot', S.timeLeft < 3.2);
      }
    }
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
    /* inert 미지원 환경용 가드 — 창 밖으로 나간 포커스를 창 안으로 되돌린다 */
    document.addEventListener('focusin', function (e) {
      if (!e || !e.target) return;
      if (el.help && el.help.classList.contains('on')) focusInside(el.help, el.btn_help_close);
      else if (screen === 'play' && S && S.paused && el.pause && el.pause.classList.contains('on')) focusInside(el.pause, el.btn_resume);
    });
    A.load(function () { });

    el.btn_start.addEventListener('click', function () {
      SFX.unlock();
      openIntro(0);
    });
    el.btn_continue.addEventListener('click', function () {
      SFX.unlock();
      openIntro(progStage() >= stageList().length ? 0 : progStage());
    });
    el.btn_timeattack.addEventListener('click', function () { SFX.unlock(); newRun('timeattack', 0); });
    el.btn_endless.addEventListener('click', function () { SFX.unlock(); newRun('endless', 0); });
    el.btn_challenge.addEventListener('click', function () { SFX.unlock(); newRun('challenge', 0); });
    el.btn_records.addEventListener('click', function () { SFX.unlock(); openRecords(); });
    el.btn_records_back.addEventListener('click', function () { paintTitle(); show('title'); });
    el.btn_records_campaign.addEventListener('click', function () { SFX.unlock(); openIntro(0); });
    el.btn_records_ta.addEventListener('click', function () { SFX.unlock(); newRun('timeattack', 0); });
    el.btn_records_clear.addEventListener('click', function () {
      if (!window.confirm('이 기기의 관측 기록을 지울까요?')) return;
      if (!window.ArcadeSave.reset(KEY)) { toast('⚠ 기록을 지우지 못했어요 — 브라우저 저장 설정을 확인해 주세요'); return; }
      loadSave(); refreshTierUI(); paintTitle(); openRecords();
      toast('이 기기의 기록을 지웠어요');
    });
    el.btn_reset.addEventListener('click', function () {
      if (!window.confirm('이 기기의 관측 기록을 지울까요?')) return;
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
    el.btn_resume.addEventListener('click', closePause);
    el.btn_pause_restart.addEventListener('click', restartStage);
    el.btn_pause_sound.addEventListener('click', toggleSound);
    el.btn_pause_exit.addEventListener('click', exitToTitle);
    el.pause.addEventListener('click', function (e) { if (e.target === el.pause) closePause(); });

    el.btn_clear_next.addEventListener('click', function () {
      var onEl = document.querySelector('.screen.on');
      if (onEl && onEl.dataset.screen !== 'clear') return;
      if (el.btn_clear_next.dataset.last === '1') {
        /* R8: 캠페인 완주 리포트의 걸린 시간은 stageClear에서 확정한 누적값을 그대로 쓴다 */
        if (!run.elapsedMs) run.elapsedMs = Math.round(Math.min(MAX_ELAPSED, elapsed()));
        writeFinalBest(); renderReport(); show('report');
      } else {
        mode = 'campaign';
        /* R8: 스테이지가 바뀌는 순간부터 다음 구간의 시간을 재고, 앞 구간 누적은 priorMs로
           이어받는다 — 클리어 화면을 읽는 동안의 시간이 '걸린 시간'에 섞이지 않게 */
        run.priorMs = numOf(save.elapsedLv[lvKey()], MAX_ELAPSED);
        run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0;
        run.elapsedMs = 0;
        startStage(S.stageIdx + 1);
      }
    });
    el.btn_clear_report.addEventListener('click', function () {
      if (!run.elapsedMs) run.elapsedMs = Math.round(Math.min(MAX_ELAPSED, elapsed()));
      writeFinalBest(); renderReport(); show('report');
    });
    el.btn_clear_home.addEventListener('click', function () { flushMisses(); window.location.href = '../'; });
    el.btn_report_again.addEventListener('click', function () {
      SFX.unlock();
      var m = (run && run.mode) || 'campaign';
      newRun(m, 0);   /* 끝난 모드를 그대로 다시 시작 — 타임어택 리포트면 타임어택, 무한이면 무한, 챌린지면 챌린지 */
    });
    el.btn_report_stage.addEventListener('click', function () { paintTitle(); show('title'); });
    el.btn_report_home.addEventListener('click', function () { flushMisses(); window.location.href = '../'; });
    if (el.btn_sound) el.btn_sound.textContent = SFX.enabled() ? '🔊' : '🔇';

    /* 휴대폰(≤600px 터치)에서는 키보드 키 안내 대신 손가락 조작만 짧게 한 줄로.
       768 태블릿·PC는 키보드 안내를 그대로 둔다 */
    if (el.padhint && window.innerWidth <= 600 && window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
      el.padhint.innerHTML = '<b>막대·카드를 탭</b><i>·</i><b>끌어 옮기기</b><i>·</i><b>칩으로 확정</b>';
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
      if (screen === 'play') { relayoutSoon(); placeToast(); }
      else if (screen === 'title') { sizeTitle(); requestAnimationFrame(sizeTitle); }
      else sizeTitle();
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
       줄의 높이가 바뀌면(하트 수, 프롬프트 줄 수, 칩 구성) 그 즉시 캔버스를 다시 맞춘다 */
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
      if (document.hidden) {
        if (run) flushMisses();   /* 탭을 숨기거나 벗어날 때까지 틀린 오개념은 저장 */
        if (screen === 'play' && S && S.phase === 'run' && !S.paused) openPause();
      }
    });
    /* 새로고침·탭 닫기·다른 페이지로 이동할 때도 아직 저장하지 않은 오개념을 남긴다 */
    window.addEventListener('pagehide', function () { if (run) flushMisses(); });

    requestAnimationFrame(frame);
  }

  /* ============================================================ 검수용 훅
     로컬·file: 환경의 ?dev=1 에서만 노출한다(공개 사이트에는 남기지 않는다) */
  var devApi = {
    snap: function () {
      if (!S) return { screen: screen, save: save, tier: tier };
      return {
        screen: screen, mode: mode, tier: tier, stage: S.stageIdx, round: S.roundIdx,
        roundId: S.round ? (S.round.id !== undefined ? S.round.id : ('g' + (S.roundIdx + 1))) : null,
        type: S.step ? S.step.type : '', q: S.round ? S.round.q : '',
        solved: S.solved, total: S.totalRounds, energy: S.energy, maxEnergy: S.maxEnergy,
        misses: run ? run.misses : {},
        score: S.score, combo: S.combo, timeLeft: +S.timeLeft.toFixed(2), clock: S.clock,
        limitT: +(S.limitT || 0).toFixed(2), bannerT: +(S.bannerT || 0).toFixed(2), readyT: +(S.readyT || 0).toFixed(2), endT: +(S.endT || 0).toFixed(2),
        waitT: +(S.sub.waitT || 0).toFixed(2), waitKind: S.sub.waitKind || '', timeoutT: +(S.sub.timeoutT || 0).toFixed(2),
        newBest: !!(run && run.newBest),
        phase: S.sub.phase, paused: S.paused, wrongs: S.sub.wrongs, cleared: S.phase === 'clear',
        sv: S.sv ? JSON.parse(JSON.stringify({
          mean: S.sv.mean, built: S.sv.built, dial: S.sv.dial, sq: S.sv.sq, blocksTotal: S.sv.blocksTotal,
          divided: S.sv.divided, sqrted: S.sv.sqrted, placed: S.sv.placed, sel: S.sv.sel,
          l: S.sv.l, r: S.sv.r, pick: S.sv.pick, pickPhase: S.sv.phase, revealed: S.sv.revealed,
          stamp: S.sv.stamp ? { label: S.sv.stamp.label, ok: S.sv.stamp.ok } : null,
          revealLabel: S.sv.revealLabel || ''
        })) : null,
        step: S.step || null,
        boss: S.boss ? { hp: S.boss.hp } : null,
        drawn: run && run.drawn ? run.drawn.length : 0,
        hits: (S.hits || []).map(function (h) {
          return { id: h.id, i: h.i, x: Math.round(h.x), y: Math.round(h.y), w: Math.round(h.w), h: Math.round(h.h) };
        }),
        view: { w: view.w, h: view.h, tall: view.tall, full: !!view.full }, board: B,
        time: +S.t.toFixed(2)
      };
    },
    view: function () { return { w: view.w, h: view.h, tall: view.tall, full: !!view.full }; },
    labels: function () { return (S && S.labels) ? S.labels.slice() : []; },
    save: function () { return save; },
    start: function (m, stage) { newRun(m || 'campaign', stage || 0); return 'ok'; },
    jump: function (stage, round) {
      newRun('campaign', stage || 0);
      if (round !== undefined && S && S.rounds[round]) beginRound(round);
      return 'ok';
    },
    enterIntro: function (i) { openIntro(i || 0); return 'ok'; },
    records: function () { openRecords(); return 'ok'; },
    pause: function () { openPause(); return 'ok'; },
    resume: function () { closePause(); return 'ok'; },
    answer: function () {
      if (!S || !S.step || S.sub.phase !== 'run') return 'no-step';
      var st = S.step, sv = S.sv;
      if (st.type === 'balance') { sv.mean = st.answer; confirmBalance(); return 'balance'; }
      if (st.type === 'devsum') {
        sv.built = st.data.map(function () { return true; });
        sv.dial = st.answer; confirmDevsum(); return 'devsum';
      }
      if (st.type === 'tower') {
        sqFill();
        divide();
        if (st.target === 'sd') sqrtAct();
        confirmTower(); return 'tower';
      }
      if (st.type === 'five') {
        sv.placed = correctPlacement(st); sv.sel = null;
        confirmFive(); return 'five';
      }
      if (st.type === 'iqr') { sv.l = 1; sv.r = 3; confirmIqr(); return 'iqr'; }
      var al = optsOf(st);
      for (var i = 0; i < al.length; i++) if (optOk(st, i, al[i])) { judgeChoice(i); return st.type + ':' + i; }
      return 'none';
    },
    wrong: function () {
      if (!S || !S.step || S.sub.phase !== 'run') return 'no-step';
      var st = S.step, sv = S.sv;
      if (st.type === 'balance') {
        sv.mean = (st.answer + 1 <= st.axis[1]) ? st.answer + 1 : st.answer - 1;
        confirmBalance(); return 'balance-wrong';
      }
      if (st.type === 'devsum') {
        sv.built = st.data.map(function () { return true; });
        sv.dial = st.answer === 0 ? Math.min(st.gauge[1], 5) : 0;
        confirmDevsum(); return 'devsum-wrong';
      }
      if (st.type === 'tower') {
        sqFill();
        if (st.target === 'sd') { sv.divided = true; sv.divAt = S.t; }
        confirmTower(); return 'tower-wrong';
      }
      if (st.type === 'five') {
        var cor = correctPlacement(st);
        var decoy = -1;
        for (var ci = 0; ci < st.cards.length; ci++) if (cor.indexOf(ci) < 0) { decoy = ci; break; }
        sv.placed = [cor[0], cor[1], decoy >= 0 ? decoy : cor[2], cor[3], cor[4]];
        sv.sel = null; sv.revealed = false; sv.phase = 'idle';
        confirmFive(); return 'five-wrong';
      }
      if (st.type === 'iqr') { sv.l = 0; sv.r = 4; confirmIqr(); return 'iqr-wrong'; }
      var wl = optsOf(st);
      for (var i = 0; i < wl.length; i++) if (!optOk(st, i, wl[i])) { judgeChoice(i); return st.type + '-wrong:' + i; }
      return 'none';
    },
    tapHit: function (id, idx) {
      if (!S) return 'no-s';
      var list = S.hits || [];
      for (var i = list.length - 1; i >= 0; i--) {
        var h = list[i];
        if (h.id === id && (idx === undefined || h.i === idx)) {
          var r = el.wrap.getBoundingClientRect();
          var cx = r.left + (h.x + h.w / 2) * (r.width / view.w);
          var cy = r.top + (h.y + h.h / 2) * (r.height / view.h);
          pointerDown({ clientX: cx, clientY: cy });
          window.dispatchEvent(new PointerEvent('pointerup'));
          return 'tapped:' + id;
        }
      }
      return 'no-hit:' + id;
    },
    dragHit: function (id, fx, fy) {
      if (!S) return 'no-s';
      var list = S.hits || [];
      for (var i = list.length - 1; i >= 0; i--) {
        var h = list[i];
        if (h.id === id) {
          var r = el.wrap.getBoundingClientRect();
          var sx = r.left + (h.x + h.w / 2) * (r.width / view.w);
          var sy = r.top + (h.y + h.h / 2) * (r.height / view.h);
          var tx = r.left + (fx || (h.x + h.w / 2)) * (r.width / view.w);
          var ty = r.top + (fy || (h.y + h.h / 2)) * (r.height / view.h);
          pointerDown({ clientX: sx, clientY: sy });
          pointerMove({ clientX: tx, clientY: ty });
          window.dispatchEvent(new PointerEvent('pointerup'));
          return 'dragged:' + id;
        }
      }
      return 'no-hit:' + id;
    },
    hitAt: function (x, y) { return hitAt(x, y); },
    elapsed: function () { return elapsed(); },
    run: function () { return run; },
    setTier: function (n, quiet) { setTier(n, quiet !== false); return tier; },
    tierInfo: function () { return tierInfo(); },
    stageList: function () { return stageList().map(function (st) { return { name: st.name, rounds: st.rounds.length }; }); },
    /* 테스트용 시간 진행 — 실제 프레임 루프와 같은 조건으로 update(0.016)·render 반복 */
    frame: function (n) {
      for (var i = 0; i < (n || 1); i++) {
        if (screen === 'play' && S) { if (S.phase === 'run' && !S.paused) update(0.016); render(); }
      }
    }
  };
  devApi.state = devApi.snap;
  var isLocal = false;
  try { isLocal = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) || window.location.protocol === 'file:'; } catch (e) {}
  if (isLocal && /[?&]dev=1(?:&|$)/.test(window.location.search)) window.__arcade7 = devApi;

  /* 허브의 '바로 도전' 카드(?mode=ta·?mode=endless)·스테이지·난이도 딥링크(?stage=1~5·?level=1|2) */
  function startFromQuery() {
    var q = null;
    try { q = new URLSearchParams(window.location.search || ''); } catch (e) { q = null; }
    if (!q) return;
    var m = (q.get('mode') || '').toLowerCase();
    var lvq = parseInt(q.get('level') || '0', 10) || 0;
    if (lvq === 1 || lvq === 2) setTier(lvq, true);
    if (m === 'ta' || m === 'timeattack') newRun('timeattack', 0);
    else if (m === 'endless') newRun('endless', 0);
    else if (m === 'challenge') newRun('challenge', 0);
    var n = parseInt(q.get('stage') || '0', 10) || 0;
    if (n >= 1 && n <= stageList().length && mode === 'campaign') openIntro(n - 1);
  }
  function bootAll() { boot(); startFromQuery(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAll);
  else bootAll();
})();
