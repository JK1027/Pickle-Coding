/* ==========================================================================
   arcade/g3/unit1-real/js/engine.js — 「근호 채굴장 · √ 컨베이어」 엔진
   중3 수학 Ⅰ단원 · 실수와 그 계산
   · ① 값 카드 선별(제곱근) ② 수직선 대소 + 두 칸 분류 ③ 탄도 사격
   · ④ √ 드릴 채굴 + 광차 연결 ⑤ 유리화 밸브(보스)
   · 난이도: 타이틀에서 1단계(쉬움, 기본) / 2단계(도전, 기존) 잠금 없이 선택(.dp-chip)
   ========================================================================== */
(function () {
  'use strict';

  var D = window.ARCG1, A = window.ArtG3, SFX = window.SFXG3;
  var KEY = window.ArcadeSave.key(D.unit, D.gameId);
  var SAVE_VERSION = 2;
  /* R8: 손상 저장값 상한 — 1e15·'9e99' 같은 점수·문항 수·판 수·시간이 그대로 화면에
     찍히던 것. 정상 플레이(최고 ~5000점·타임어택 ~60문항)는 닿지 않는 선에서 자른다 */
  var SCORE_CAP = 9999999, SOLVED_CAP = 9999, PLAYS_CAP = 99999, ELAPSED_CAP = 21600000;
  var navAt = 0;    /* 화면 전환 시각 — 전환 직후 Enter 연타가 다음 화면의 답을 제출하지 않게 */
  var taskAt = 0;   /* 새 문항이 뜬 시각 — 문항이 뜨자마자 Enter 연타로 제출되지 않게 */
  /* 60초 타임어택 시작 유예 — 시작하자마자 60초가 깎이면 배너와 첫 문제를 읽는 동안
     손해를 본다. 형제 단원과 같은 1.55초(모션 줄이기 0.95초) 동안 60초로 고정해 두고,
     그 뒤부터 시계가 줄어든다. */
  var TA_GRACE = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 0.95 : 1.55;
  /* 스테이지 시작 배너가 떠 있는 동안의 준비 유예(1.9초, CSS bannerIn 과 같은 길이).
     이 동안 첫 문항의 제한 시간이 흐르거나 탭·키 답이 들어가면 배너를 읽기도 전에 오답·시간 손해를 본다.
     모션 줄이기에서는 배너가 그려지지 않으므로 0. */
  var BAN_MS = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 0 : 1900;
  /* 식 끝 숫자에 맞춘 조사 — '2√2로', '2√3으로', '√3/3으로'처럼 마지막 수를 읽는다 */
  function josaEnd(s, withB, noB) {
    var m = String(s === null || s === undefined ? '' : s).match(/(\d+)\s*$/);
    return m ? D.josa(Number(m[1]), withB, noB) : noB;
  }

  function $(id) { return document.getElementById(id); }
  var el = {};
  ['cv-title', 'btn-start', 'btn-continue', 'btn-timeattack', 'btn-endless', 'btn-challenge', 'btn-records',
    'title-best', 'btn-reset', 'btn-sound', 'btn-how', 'btn-intro-back', 'intro-step', 'intro-dots',
    'intro-badge', 'intro-name', 'intro-concept', 'intro-text', 'intro-tip', 'intro-rounds', 'btn-intro-go',
    'cv', 'wrap', 'cabinet', 'prompt', 'timerbar', 'timerfill', 'hud-badge', 'hud-name', 'hud-dots', 'hud-time',
    'res-solved', 'res-combo', 'pill-combo', 'hud-energy', 'hud-score', 'feed',
    'side-guide-stage', 'side-guide', 'side-progress', 'side-run', 'side-concept', 'side-codes',
    'side-keys', 'side-note',
    'clear-badge', 'clear-title', 'clear-conc', 'clear-rows', 'btn-clear-next', 'btn-clear-report',
    'btn-clear-home', 'combo-pop', 'toast', 'help', 'btn-help-close', 'btn-home', 'btn-pause',
    'chips', 'padhint', 'stage-banner', 'pause', 'pause-stage', 'pause-score', 'pause-rows',
    'btn-resume', 'btn-pause-restart', 'btn-pause-sound', 'btn-pause-exit',
    'report-mount', 'report-cert', 'report-best', 'report-carts', 'record-ribbon', 'btn-report-again',
    'btn-report-stage', 'btn-report-home', 'records-mount', 'btn-records-back', 'btn-records-campaign',
    'btn-records-ta', 'btn-records-clear', 'diff-pick', 'diff-note', 'hud-lv', 'help-level', 'fact-count', 'fact-time'].forEach(function (k) { el[k.replace(/-/g, '_')] = $(k); });

  var ctx = el.cv.getContext('2d');
  var tctx = el.cv_title ? el.cv_title.getContext('2d') : null;

  var screen = 'title';
  var mode = 'campaign';
  var tier = 1;   /* 지금 고른 단계 — 1단계(쉬움, 기본) / 2단계(도전, 기존) */
  var S = null, run = null;
  var view = { w: 344, h: 574, dpr: 1, wide: false, u: 1 };
  var B = {};
  var bgCanvas = null, bgKey = '';
  var lastTs = 0, titleT = 0;
  var bgImg = null;
  try { bgImg = new Image(); bgImg.src = './assets/bg-wide.jpg'; } catch (e) { bgImg = null; }

  /* ------------------------------------------------------------------ save
     1단계(쉬움)와 2단계(도전)는 진행·최고 기록을 따로 쌓는다 — 1단계에서
     깬 스테이지가 2단계 이어하기로 넘어오지 않게. 오개념·타임어택 등 공통 기록은 하나.
     예전 세이브(v1: stage·cleared·best·stageBest)는 골라 둔 단계의 기록으로 옮긴다. */
  function defaultSave() {
    return {
      version: SAVE_VERSION, tier: 1, tierPicked: false,
      stageLv: { 1: 0, 2: 0 }, clearedLv: { 1: false, 2: false },
      bestLv: { 1: {}, 2: {} }, stageBestLv: { 1: {}, 2: {} },
      plays: 0, ta: {}, endless: {}, challenge: {}, misses: {},
      /* R8: 단계별 누적 걸린 시간(ms) — 이어하기로 돌아와도 앞서 깬 스테이지의 시간까지 합친다 */
      elapsedLv: { 1: 0, 2: 0 }, updatedAt: ''
    };
  }
  function lvKey() { return tier === 2 ? '2' : '1'; }
  function progStage() { return Math.max(0, Math.min(D.stages.length, parseInt(save.stageLv[lvKey()], 10) || 0)); }
  function progCleared() { return !!save.clearedLv[lvKey()]; }
  function curBest() { return save.bestLv[lvKey()] || {}; }
  function curStageBest() { return save.stageBestLv[lvKey()] || {}; }
  /* 이어서 시작할 스테이지 — 다 돌았으면 첫 스테이지 */
  function startIdx() { var p = progStage(); return p >= stageList().length ? 0 : p; }
  var save = defaultSave();
  var pauseQ = [];   /* 일시정지 중에 미뤄 둔 마무리 처리(광차 잇기 완료 등) — 재개할 때 실행 */

  /* 저장값 방어 — 이 단원은 공용 merge를 쓰지 않고 원본 JSON을 직접 읽는다(기본값 안에 null인
     이어하기 체크포인트가 없어 Phase B merge 회귀의 영향을 받지 않는다 — 진행·기록은 그대로 남는다).
     그래도 저장값이 배열·문자열·숫자처럼 모양이 어긋나거나 안쪽 칸이 깨져 있으면(updatedAt이 수,
     bestLv['1']이 문자열, stageBestLv['1']이 빈 문자열, misses가 배열 등) 타이틀·기록실·클리어 저장이
     깨지지 않도록 모양을 다진다. */
  function isPlain(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  function safeKey(k) { return k !== '__proto__' && k !== 'constructor' && k !== 'prototype' && k !== 'hasOwnProperty'; }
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
  /* 손상 저장값 정제 — 숫자(또는 숫자 문자열)만, 상한 있게. 불리언·배열·태그 문자열·거대 수는 버린다 */
  function numOr0(v, cap) {
    if (v === null || v === undefined || typeof v === 'boolean' || typeof v === 'object') return 0;
    var n = (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')) ? Number(v) : NaN;
    if (!isFinite(n) || n <= 0) return 0;
    return Math.min(cap || SCORE_CAP, Math.floor(n));
  }
  function clampInt(v, cap) { return numOr0(v, cap || SCORE_CAP); }
  function cleanAcc(v) {
    if (v === null || v === undefined || typeof v === 'boolean' || typeof v === 'object') return 0;
    var n = (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')) ? Number(v) : NaN;
    return (isFinite(n) && n > 0) ? Math.min(1, n) : 0;
  }
  /* 등급은 S/A/B/C 넷만 인정 — 손상된 태그 문자열·다른 글자는 버린다 */
  function cleanGrade(v) { return (typeof v === 'string' && /^[SABC]$/.test(v)) ? v : ''; }
  function isNonNegNum(v) {
    if (v === null || v === undefined || typeof v === 'boolean' || typeof v === 'object') return false;
    if (typeof v !== 'number' && !(typeof v === 'string' && v.trim() !== '')) return false;
    var n = Number(v);
    return isFinite(n) && n >= 0;
  }
  function cleanStat(v) {
    if (!isPlain(v)) return {};
    var o = {};
    /* 아는 칸만, 자기 키만 옮긴다 — 임의의 열쇠(hasOwnProperty 등)·태그 문자열은 버린다 */
    if (own(v, 'score') && isNonNegNum(v.score)) o.score = numOr0(v.score, SCORE_CAP);
    if (own(v, 'solved')) o.solved = numOr0(v.solved, SOLVED_CAP);
    if (own(v, 'grade')) { var g = cleanGrade(v.grade); if (g && o.score > 0) o.grade = g; }
    if (own(v, 'accuracy')) o.accuracy = cleanAcc(v.accuracy);
    if (own(v, 'cleared')) o.cleared = v.cleared === true;   /* 'yes' 같은 참 같은 값은 완주로 치지 않는다 */
    return o;
  }
  function cleanBest(v) {
    if (!isPlain(v)) return {};
    var o = cleanStat(v), n = numOr0(o.score, SCORE_CAP);
    if (!n) return {};
    var out = { score: n };
    if (cleanGrade(o.grade)) out.grade = o.grade;
    if (o.accuracy !== undefined) out.accuracy = o.accuracy;
    return out;
  }
  function cleanStageBest(v, maxN) {
    if (!isPlain(v)) return {};
    var o = {};
    var lim = maxN || 99;
    Object.keys(v).forEach(function (k) {
      if (!safeKey(k) || !/^\d{1,2}$/.test(k) || !own(v, k)) return;
      var idx = parseInt(k, 10);
      if (!(idx >= 0 && idx < lim)) return;   /* 0..스테이지 수-1 만 */
      var b = cleanBest(v[k]);
      if (b.score) o[String(idx)] = b;
    });
    return o;
  }
  function cleanMisses(v) {
    if (!isPlain(v)) return {};
    var o = {};
    Object.keys(v).forEach(function (k) {
      if (!safeKey(k) || !own(v, k) || !D.codes || !Object.prototype.hasOwnProperty.call(D.codes, k)) return;
      var raw = v[k];
      if (typeof raw !== 'number' && typeof raw !== 'string') return;
      var n = parseInt(raw, 10);
      if (isFinite(n) && n > 0) o[k] = Math.min(9999, n);   /* 모르는 코드는 기록실에 원시 코드가 새지 않게 버린다 */
    });
    return o;
  }

  function loadSave() {
    /* R9: 저장된 원문을 그대로 읽어 파싱한다 — 깨진 JSON·'null'·문자열·배열도 '손상'으로 알아채
       즉시 다시 쓴다(전에는 read()가 null로 돌려줘 재저장 조건을 빠져나갔다).
       위험한 열쇠(__proto__·constructor·prototype)는 clone으로 한 번 씻어 내고, 정제 결과는
       아래에서 자기 키만 읽어(own) 새 객체로 만든다. */
    var rawHad = false, rawStr = '';
    try { var s0 = window.localStorage.getItem(KEY); rawHad = s0 !== null; rawStr = s0 || ''; } catch (e0) { rawHad = false; rawStr = ''; }
    var rawOrig = null;
    if (rawStr) { try { rawOrig = JSON.parse(rawStr); } catch (e1) { rawOrig = null; } }
    var raw = window.ArcadeSave.clone(rawOrig);
    save = defaultSave();
    if (isPlain(raw)) {
      save.version = SAVE_VERSION;
      save.tierPicked = own(raw, 'tierPicked') && raw.tierPicked === true;   /* 문자열 'yes' 같은 참 같은 값은 2단계 선택으로 치지 않는다 */
      save.tier = (save.tierPicked && own(raw, 'tier') && raw.tier === 2) ? 2 : 1;
      save.plays = clampInt(own(raw, 'plays') ? raw.plays : 0, PLAYS_CAP);
      save.ta = cleanStat(own(raw, 'ta') ? raw.ta : (own(raw, 'timeattack') ? raw.timeattack : null));
      save.endless = cleanStat(own(raw, 'endless') ? raw.endless : null);
      save.challenge = cleanStat(own(raw, 'challenge') ? raw.challenge : null);
      save.misses = cleanMisses(own(raw, 'misses') ? raw.misses : null);
      /* R8: 단계별 누적 걸린 시간 — 0..6시간 정수만 */
      var elRaw = own(raw, 'elapsedLv') && isPlain(raw.elapsedLv) ? raw.elapsedLv : null;
      ['1', '2'].forEach(function (k) { save.elapsedLv[k] = elRaw ? clampInt(own(elRaw, k) ? elRaw[k] : 0, ELAPSED_CAP) : 0; });
      /* 마지막 저장 시각은 ISO 형식만 보관 — 숫자·태그 문자열이 그대로 남지 않게 */
      save.updatedAt = (own(raw, 'updatedAt') && typeof raw.updatedAt === 'string' && raw.updatedAt.length <= 40 &&
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/.test(raw.updatedAt) &&
        isFinite(Date.parse(raw.updatedAt))) ? raw.updatedAt : '';
      if (isPlain(raw.stageLv)) {
        ['1', '2'].forEach(function (k) {
          var stLen = D.stagesFor ? D.stagesFor(k === '1' ? 1 : 2).length : D.stages.length;
          save.stageLv[k] = Math.min(stLen, Math.floor(numOr0(own(raw.stageLv, k) ? raw.stageLv[k] : 0, stLen)));
          save.clearedLv[k] = !!(isPlain(raw.clearedLv) && own(raw.clearedLv, k) && raw.clearedLv[k] === true);
          /* 완주 표시가 있으면 진행도도 5/5로 맞춘다 — '진행 2/5 (완주)'처럼 어긋나 보이지 않게 */
          if (save.clearedLv[k]) save.stageLv[k] = stLen;
          save.bestLv[k] = cleanBest(isPlain(raw.bestLv) && own(raw.bestLv, k) ? raw.bestLv[k] : null);
          save.stageBestLv[k] = cleanStageBest(isPlain(raw.stageBestLv) && own(raw.stageBestLv, k) ? raw.stageBestLv[k] : null, stLen);
        });
        /* 난이도별 값과 어긋난 옛 최상위 요약값(stage·cleared·best)이 더 크면 그때 고른 단계에 합친다 */
        var kLeg = (save.tierPicked && save.tier === 2) ? '2' : '1';
        var legStage = Math.min(D.stages.length, Math.floor(numOr0(own(raw, 'stage') ? raw.stage : 0, D.stages.length)));
        if (legStage > Math.max(save.stageLv['1'], save.stageLv['2'])) save.stageLv[kLeg] = legStage;
        if (own(raw, 'cleared') && raw.cleared === true && !save.clearedLv['1'] && !save.clearedLv['2']) { save.clearedLv[kLeg] = true; save.stageLv[kLeg] = D.stages.length; }
        var legBest = cleanBest(own(raw, 'best') ? raw.best : null);
        if (legBest.score && !save.bestLv['1'].score && !save.bestLv['2'].score) save.bestLv[kLeg] = legBest;
      } else {
        var k0 = (save.tierPicked && save.tier === 2) ? '2' : '1';
        var sLen0 = D.stagesFor ? D.stagesFor(k0 === '1' ? 1 : 2).length : D.stages.length;
        save.stageLv[k0] = Math.min(sLen0, Math.floor(numOr0(own(raw, 'stage') ? raw.stage : 0, sLen0)));
        save.clearedLv[k0] = own(raw, 'cleared') && raw.cleared === true;
        if (save.clearedLv[k0]) save.stageLv[k0] = sLen0;
        save.bestLv[k0] = cleanBest(own(raw, 'best') ? raw.best : null);
        save.stageBestLv[k0] = cleanStageBest(own(raw, 'stageBest') ? raw.stageBest : null, sLen0);
      }
    }
    syncSummary();
    /* 기본은 1단계(쉬움) — 타이틀에서 2단계를 직접 고른 기록(tierPicked)이 있을 때만 2단계로 기억한다. */
    tier = (save.tierPicked && save.tier === 2) ? 2 : 1;
    /* R8/R9: 정제한 결과가 저장된 원본과 다르면(범위 밖 진행도·상한 넘은 점수·프로토타입 열쇠·낡은 형식·
       깨진 JSON·'null'·배열·문자열) 바로 다시 써 둔다 — 화면만 정리되고 저장·허브 요약에는 손상값이 남던 것.
       정상 저장은 키 순서와 무관하게 같으므로 다시 쓰지 않는다(updatedAt 유지) */
    if (rawHad && (!rawStr || rawOrig === null || typeof rawOrig !== 'object' || Array.isArray(rawOrig) || stableStr(rawOrig) !== stableStr(save))) writeSave();
  }
  /* 하위 호환 요약값 — 중3 허브(hub.js)와 옛 기록이 읽는 최상위 stage·cleared·best 를
     난이도별 값(stageLv·clearedLv·bestLv)에서 항상 다시 계산해 채운다(예전에는 stageLv만 써서
     허브가 이 단원을 '시작 전'으로 봤다). 진행도는 두 단계 중 최대, 클리어는 둘 중 하나라도 true,
     best 는 score 가 더 높은 객체. 1단계로 바꿔도 2단계의 높은 진행·기록이 요약값에서 사라지지 않는다. */
  function syncSummary() {
    var n = D.stages.length;
    var s1 = Math.max(0, Math.min(n, parseInt(save.stageLv && save.stageLv['1'], 10) || 0));
    var s2 = Math.max(0, Math.min(n, parseInt(save.stageLv && save.stageLv['2'], 10) || 0));
    save.stage = Math.max(s1, s2);
    save.cleared = !!(save.clearedLv && (save.clearedLv['1'] || save.clearedLv['2']));
    var b1 = (save.bestLv && save.bestLv['1']) || {}, b2 = (save.bestLv && save.bestLv['2']) || {};
    var top = numOr0(b2.score) > numOr0(b1.score) ? b2 : b1;
    save.best = numOr0(top.score)
      ? { score: numOr0(top.score), grade: cleanGrade(top.grade), accuracy: cleanAcc(top.accuracy) }
      : {};
  }
  function writeSave() {
    save.version = SAVE_VERSION;
    save.tier = tier;
    syncSummary();                       /* 최상위 stage·cleared·best는 항상 두 단계 통합 요약값으로 */
    save.updatedAt = window.ArcadeSave.nowIso();
    window.ArcadeSave.write(KEY, save);
  }

  /* --------------------------------------------------- 난이도 1단계 / 2단계
     1단계(쉬움)는 data.js의 사본(STAGES_EASY, 14문항)과 개념 확인 생성 풀을 쓰고,
     제한 시간 1.5배, 드릴 한 칸 더, 보스 2문항이다.
     2단계(도전)는 원본 STAGES(15문항)·생성 풀·제한 시간·보스 3문항 그대로(기존 난이도). */
  function tierInfo() { return D.tierInfo(tier); }
  function stageList() { return D.stagesFor ? D.stagesFor(tier) : D.stages; }
  function tierTotal() {
    var list = stageList(), n = 0;
    for (var i = 0; i < list.length; i++) n += list[i].rounds.length;
    return n;
  }

  /* ------------------------------------------------------------------ util */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function now() { return Date.now(); }
  function elapsed() {
    if (!run) return 0;
    var p = run.pauseStart ? now() - run.pauseStart : 0;
    /* R8: 이어하기로 돌아온 판은 앞서 깬 스테이지들의 누적 시간(priorMs)을 더한다 */
    return Math.max(0, now() - run.startAt - run.pauseMs - p + (run.priorMs || 0));
  }
  function hitRect(r, x, y) {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }
  function hitCircle(c, x, y, pad) {
    var dx = x - c.x, dy = y - c.y;
    return dx * dx + dy * dy <= (c.r + (pad || 0)) * (c.r + (pad || 0));
  }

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
    else { SFX.stopBgm(); document.body.classList.remove('fever'); if (el.toast) el.toast.classList.remove('show'); }
    /* 타이틀로 돌아올 때 미리보기 캔버스를 실제 상자 크기로 다시 잰다 — 인트로·기록실·
       플레이에서 돌아오면 화면이 숨겨진 동안 paintTitle()의 sizeTitle()이 상자 0을
       읽어 320×320 기본값으로 굳었고, 세로 390×844·낮은 가로 등에서는 그림이 찌그러졌다 */
    if (name === 'title') { sizeTitle(); requestAnimationFrame(function () { if (screen === 'title') sizeTitle(); }); }
    window.scrollTo(0, 0);
  }
  function toast(msg) {
    if (!el.toast) return;
    el.toast.textContent = msg;
    el.toast.classList.add('show');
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
  function layout() {
    var shell = document.querySelector('.play-shell');
    var hudEl = document.querySelector('.hud');
    var headEl = document.querySelector('.play-head');
    var ctlEl = document.querySelector('.controls');
    var cw = Math.max(300, el.cabinet ? el.cabinet.clientWidth : 360);
    var shellH = shell ? shell.clientHeight : 0;
    if (shellH < 200) shellH = window.innerHeight - 20;
    var vw = window.innerWidth, vh = window.innerHeight;
    /* 모바일 풀블리드: 600px 이하 세로 화면에서는 캔버스가 좌우 여백·흰 액자
       없이 화면 폭을 그대로 꽉 채우고, 높이는 cabinet의 남은 세로 공간을 모두
       쓴다. 종전 0.60 고정 비율은 360×640에서 폭 288px(80.0%)로 줄고
       390×844·412×915에서도 좌우 4px+흰 테두리가 남았다. park.css 풀블리드
       규칙과 같은 기준. 768 태블릿·PC 와이드(1280×720·1920×945)와 가로로 눕힌
       휴대폰 레이아웃은 기존 그대로 둔다. */
    var fullBleed = vw <= 600 && vh >= vw;
    var asp, w, h;
    if (fullBleed) {
      /* CSS(@media ≤600px 세로)에서 cabinet 패딩·화면 좌우 패딩이 0이고
         cabinet이 flex:1 1 0이므로, cabinet의 client 크기가 곧 화면에 꽉 찬
         캔버스 크기다 */
      w = Math.floor(el.cabinet.clientWidth || vw);
      h = Math.floor(el.cabinet.clientHeight || 400);
      asp = w / Math.max(1, h);
    } else {
      /* 도구 칩이 없는 문항(값 카드 등)과 있는 문항 사이에 캔버스 높이가 울퉁풍 날지 않게
         조작 영역은 칩 한 줄 높이를 늘 비워 둔다 */
      var ctlMin = vw >= 768 ? 67 : 57;
      var clH = ctlEl ? ctlEl.offsetHeight : 18;
      var used = (hudEl ? hudEl.offsetHeight : 44) + (headEl ? headEl.offsetHeight : 46) +
        Math.max(clH, ctlMin) + 26;
      var ch = Math.max(150, shellH - used);
      /* 가로로 눕힌 작은 화면(740×420·844×390 등)도 캔버스를 넓게 쓴다 — 0.60 세로 틀로
         가두면 폭 238px 상자에 갇혀 좌우가 비었다 */
      /* 568×320처럼 좁은 가로 휴대폰도 0.60 세로 틀에 갇히면 캔버스가 91px 기둥이 됐다 —
         가로가 세로보다 1.3배 이상 길면 넓은 가로 틀(1.3~1.9)을 쓴다 */
      var wideLand = vw >= 480 && vw > vh * 1.3;
      if (vw >= 1024) asp = clamp(cw / ch, 1.45, 1.90);
      else if (wideLand) asp = clamp(cw / ch, 1.30, 1.90);
      else if (vw >= 768) asp = (cw / ch > 1.12) ? 1.42 : 0.84;
      else asp = 0.60;
      w = Math.min(cw, vw - 6); h = w / asp;
      if (h > ch) { h = ch; w = h * asp; }
      /* 최소 크기는 가용 공간을 넘지 않게 — 짧은 화면에서 300px 하한이 카드를 화면 밖으로 밀었다 */
      w = Math.max(Math.min(238, vw - 6), Math.round(w));
      h = Math.max(Math.min(300, ch), Math.round(h));
      if (h > ch) h = Math.floor(ch);
      if (w > Math.round(h * asp)) w = Math.round(h * asp);
      if (w > vw - 6) w = vw - 6;
    }

    el.wrap.style.width = w + 'px';
    el.wrap.style.height = h + 'px';
    el.wrap.style.maxWidth = '100%';

    var dpr = Math.min(2, window.devicePixelRatio || 1);
    el.cv.width = Math.round(w * dpr);
    el.cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var prevW = view.w, prevH = view.h;
    view.w = w; view.h = h; view.dpr = dpr;
    view.wide = w / h > 1.12;
    view.full = fullBleed;
    var u = Math.min(w / 360, h / 560);
    if (view.wide) u *= 1.16;
    view.u = clamp(u, 0.72, 2.2);

    B = {
      belt: { x: w * 0.04, y: h * 0.555, w: w * 0.92, h: Math.max(16, 23 * view.u) },
      cardW: view.wide ? Math.min(300 * view.u, w * 0.36) : Math.min(168 * view.u, w * 0.46),
      cardH: view.wide ? Math.min(180 * view.u, h * 0.25) : Math.min(124 * view.u, h * 0.205),
      cartS: 46 * view.u,
      cartY: h * 0.885
    };
    B.cardY = B.belt.y - 8 * view.u - B.cardH / 2;

    var key = w + 'x' + h;
    if (bgKey !== key) {
      bgCanvas = A.paintBackground(w, h); bgKey = key;
      /* 크기가 실제로 바뀐 경우에만 지형을 새 크기로 다시 만든다 — 같은 크기로
         여러 번 불리는 relayoutSoon이 진행 중인 선택·파편 상태를 지우지 않게 */
      if (S && S.phase) rebuildGeo(prevW, prevH);
    }
    if (screen === 'title') sizeTitle();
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

  /* ------------------------------------------------------------------ 시작 */
  function newRun(m, stageIdx) {
    mode = m || 'campaign';
    /* R8: 이어하기(진행 중인 다음 스테이지부터)는 앞서 깬 스테이지들의 누적 시간을 물려받는다.
       1스테이지부터 새로 시작하는 판('채굴 시작'·'다시 플레이')은 누적을 0에서 새로 센다. */
    var prior = 0, si = stageIdx || 0;
    if (mode === 'campaign') {
      if (si > 0) prior = clampInt(save.elapsedLv[lvKey()], ELAPSED_CAP);
      else save.elapsedLv[lvKey()] = 0;
    }
    run = {
      mode: mode, startAt: now(), pauseMs: 0, pauseStart: 0, priorMs: prior, stages: [], misses: {},
      attempts: 0, correct: 0, firstTry: 0, total: 0, cleared: false, carry: 0,
      answers: [], bestDone: false, elapsedMs: 0, newBest: false, stageSnap: null,
      maxCombo: 0,  /* 판 전체 최고 콤보 — 캠페인은 스테이지마다 S.maxCombo가 0으로 시작해 리포트에 마지막 스테이지 콤보만 남던 것 */
      missMark: {}  /* 이미 save.misses에 넣은 몫 — flushMisses()가 차이만 더한다 */
    };
    pauseQ = [];
    save.plays = Math.min(PLAYS_CAP, (save.plays || 0) + 1);
    writeSave();
    startStage(si);
  }

  /* 고정 문항은 정답이 첫 번째 선택지에 늘 놓여 있다 — 빈출 순서를 외우지 않게
     스테이지에 들어갈 때마다 선택지·파편 순서를 섞는다(원본 데이터는 그대로 둔다). */
  function shuffleA(a) { return D.shuffle ? D.shuffle(a) : a.slice(); }
  function cloneRounds(rounds) {
    return rounds.map(function (r) {
      var o = {};
      Object.keys(r).forEach(function (k) { o[k] = r[k]; });
      if (r.plates) o.plates = shuffleA(r.plates);
      if (r.targets) o.targets = shuffleA(r.targets);
      if (r.items) o.items = shuffleA(r.items);
      if (r.shards) o.shards = shuffleA(r.shards);
      if (r.cards) o.cards = r.cards.map(function (c) {
        var cc = {}; Object.keys(c).forEach(function (k) { cc[k] = c[k]; });
        if (c.shards) cc.shards = shuffleA(c.shards);
        return cc;
      });
      return o;
    });
  }

  function startStage(idx) {
    var list = stageList();
    var st = list[Math.min(idx, list.length - 1)];
    var energy = tier === 1 ? 6 : 5;
    if (mode === 'endless') energy = 3;
    else if (mode === 'challenge') energy = 1;
    else if (mode === 'timeattack') energy = 0;
    if (mode === 'campaign' && st.boss) energy = tier === 1 ? 5 : 4;

    S = {
      mode: mode,
      stageIdx: mode === 'campaign' ? idx : 0,
      phase: 'run',
      paused: false,
      t: 0,
      roundIdx: 0,
      rounds: mode === 'campaign' ? cloneRounds(st.rounds) : [],
      task: null,
      energy: energy, maxEnergy: Math.max(energy, 1),
      score: (mode === 'campaign' && run && run.carry) ? run.carry : 0,
      combo: 0, maxCombo: 0, feverT: 0,
      solved: 0,
      leftMs: 0, limitMs: 1,
      clock: mode === 'timeattack' ? 60000 : 0,
      graceT: mode === 'timeattack' ? TA_GRACE : 0,
      banT: (mode === 'timeattack' ? TA_GRACE : BAN_MS / 1000),   /* 시작 배너 준비 유예 — 이 동안 입력·제한 시간 정지 */
      cardIn: 0, shipT: 0, revealT: 0, shipLabel: '',
      shake: 0, flash: 0, flashCol: '#ffd166',
      sub: { wrongs: 0, first: true },
      stageStats: { attempts: 0, correct: 0, firstTry: 0, total: 0 },
      particles: [], texts: [], shots: [],
      geo: null, focus: 0, boss: null,
      chipsSig: null
    };
    if (mode === 'campaign' && st.boss) S.boss = { hp: st.rounds.length, max: st.rounds.length, hit: 0 };
    /* 이 스테이지에 들어올 때의 판 기록 — '이 스테이지 다시' 때 시도 수·오개념·꺼낸 광차·최고 콤보를
       그 상태로 되돌려 버린 시도의 오답·답이 리포트에 남지 않게 */
    if (mode === 'campaign' && run) run.stageSnap = {
      attempts: run.attempts, correct: run.correct, firstTry: run.firstTry, total: run.total,
      maxCombo: run.maxCombo || 0, answersLen: run.answers.length, misses: copyCounts(run.misses)
    };
    show('play');
    /* 새 스테이지·새 판은 피버 0부터 — 피버 중에 '이 스테이지 다시'·'처음부터 다시'를 누르면
       새 S의 feverT는 0인데 body.fever 금빛 테두리가 지워지지 않고 남았다 */
    document.body.classList.remove('fever');
    syncHud(); syncSide();
    if (mode === 'campaign') startRound(0);
    else { S.rounds = []; nextTask(); }
    showBanner(mode === 'timeattack' ? Math.round(TA_GRACE * 1000) : BAN_MS);
    SFX.play(mode === 'campaign' && st.boss ? 'bossSpawn' : 'start');
    if (mode === 'timeattack') {
      /* 시작 유예(1.55초)는 리포트 '걸린 시간'에도 넣지 않는다 — 1분 00초로 남게 */
      if (run) run.startAt = now() + Math.round(TA_GRACE * 1000);
      toast('⏱ 60초 타임어택 — 오답 1회 −30점');
    }
  }

  function copyCounts(o) { var n = {}; Object.keys(o || {}).forEach(function (k) { n[k] = o[k]; }); return n; }

  function curStage() { var list = stageList(); return list[S ? S.stageIdx : 0] || list[0]; }

  function stageName() {
    if (mode === 'campaign') return curStage().name;
    if (mode === 'timeattack') return '60초 타임어택';
    if (mode === 'endless') return '무한 채굴';
    return '챌린지';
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
    if (ms > 0) el.stage_banner.classList.add('on');
    clearTimeout(showBanner._t);
    showBanner._t = setTimeout(function () { el.stage_banner.classList.remove('on'); }, ms || 0);
  }

  /* 시작 배너 준비 유예 중인가 — 캠퍼스·타임어택·무한·챌린지 모두 시작 직후 잠시 입력을 막고
     제한 시간(타임어택은 graceT)을 멈춘다. 첫 문제를 읽기 전의 오탭·오답·시간 손해를 막는다 */
  function inStartGrace() {
    return !!(S && ((S.banT || 0) > 0 || (mode === 'timeattack' && (S.graceT || 0) > 0)));
  }

  /* --------------------------------------------------------------- 라운드 */
  function limitFor(task) {
    var base = { root: 20, line: 22, bin: 30, shoot: 16, mine: 24, mine2: 36, valve: 30 };
    var t = base[task.kind] || 22;
    if (mode === 'campaign' && S.stageIdx === 0) t += 6;
    if (mode === 'timeattack') return 1e9;
    if (tier === 1) t = Math.round(t * 1.5 * 10) / 10;   /* 1단계(쉬움)는 제한 시간 1.5배 — 2단계는 기존 그대로 */
    if (mode === 'challenge') return t * 0.95;
    if (mode === 'endless') {
      var k = 1 - Math.min(0.42, S.t / 150);
      return Math.max(9, t * k);
    }
    return t;
  }

  function startRound(i) {
    S.roundIdx = i;
    var task = S.rounds[i];
    if (!task) { stageClear(); return; }
    beginTask(task);
  }

  function nextTask() {
    if (mode === 'challenge') {
      if (S.rounds.length >= 5) { endRun('challenge'); return; }
    }
    var level = mode === 'campaign' ? (S.stageIdx + 1) : clamp(Math.floor(S.t / 30) + (S.solved > 4 ? 2 : 0) + 1, 1, 5);
    var t = D.genTask(level, tier === 1);
    S.rounds.push(t);
    beginTask(t);
  }

  function beginTask(task) {
    S.task = task;
    S.phase = 'run';
    taskAt = now();
    S.sub = { wrongs: 0, first: true };
    S.shipT = 0; S.revealT = 0; S.shipLabel = '';
    S.cardIn = 0;
    S.particles = []; S.texts = []; S.shots = [];
    S.drillT = 0; S.drillCard = 0; S.wrongLock = 0; S.shipAnim = null;
    S.leftMs = limitFor(task) * 1000;
    S.limitMs = S.leftMs;
    S.focus = 0;
    S.line = null; S.valve = null; S.drill = { spin: 0, active: false, len: 0.36, t: 0 };
    S.chipsSig = null;   /* null이면 빈 칩(값 카드)도 반드시 다시 그린다 */
    buildTask(task);
    /* 도구 칩·안내 줄이 먼저 자리를 잡아야 캔버스 높이가 그만큼을 빼고 맞춰진다 */
    syncChips(); syncPadHint();
    layout();
    syncHud(); syncSide(); syncPrompt();
    if (el.feed) {
      clearTimeout(feed._t);   /* 지난 문항의 3.2초 피드백 타이머가 새 문항 피드백을 일찍 끄지 않게 */
      el.feed.classList.remove('on'); el.feed.innerHTML = '';
    }
    SFX.play(task.kind === 'valve' ? 'water' : 'click');
  }

  /* 태스크별 런타임 객체 만들기 */
  function buildTask(task) {
    var w = view.w, h = view.h, u = view.u;
    var st = {
      cards: [], shards: [], plates: [], targets: [], items: [], carts: [],
      bins: [], launcher: null, line: null, valve: null, hopper: null, drilled: []
    };
    S.st = st;

    if (task.kind === 'root') {
      var n = task.plates.length;
      var gap = Math.max(5, 7 * u);
      var totalW = w * 0.92 - gap * (n - 1);
      var pw = totalW / n;
      var ph = Math.min(70 * u, h * 0.125);
      var py = h * 0.685;
      for (var i = 0; i < n; i++) {
        st.plates.push({
          label: task.plates[i].label, ok: !!task.plates[i].ok,
          code: task.plates[i].code || null, note: task.plates[i].note || '',
          x: w * 0.04 + i * (pw + gap), y: py, w: pw, h: ph,
          state: 'idle', flyT: 0, shake: 0
        });
      }
      st.cards.push({ x: w * 0.5, y: B.cardY, w: B.cardW, h: B.cardH, expr: task.expr, state: 'idle' });
      st.carts.push({ x: w * 0.5, y: h * 0.905, s: B.cartS, label: '', state: 'idle', t: 0 });
      st.sign = { x: w * 0.5, y: h * 0.165, w: Math.min(w * 0.78, 280 * u), h: 30 * u, text: '값 카드를 골라 광차에' };
    } else if (task.kind === 'line') {
      st.line = {
        x0: w * 0.13, x1: w * 0.87, y: h * 0.52,
        lo: task.lo, hi: task.hi, pin: task.pin,
        val: task.lo, placed: false, dragging: false,
        tokenX: w * 0.13 + 24 * u, pinned: false
      };
      st.cards.push({ x: w * 0.5, y: h * 0.235, w: Math.min(150 * u, w * 0.40), h: Math.min(76 * u, h * 0.13), expr: task.expr, state: 'idle' });
      st.carts.push({ x: w * 0.5, y: h * 0.815, s: B.cartS * 0.92, label: '', state: 'idle', t: 0 });
      st.railY = h * 0.86;
    } else if (task.kind === 'bin') {
      var cw = Math.min(140 * u, w * 0.36), chh = Math.min(80 * u, h * 0.135);
      var xs = [w * 0.28, w * 0.72], ys = [h * 0.295, h * 0.45];
      for (var k = 0; k < task.items.length; k++) {
        st.items.push({
          label: task.items[k].label, bin: task.items[k].bin, note: task.items[k].note || '',
          x: xs[k % 2], y: ys[Math.floor(k / 2)], ox: xs[k % 2], oy: ys[Math.floor(k / 2)], w: cw, h: chh,
          state: 'idle', drag: false, dx: 0, dy: 0, flyT: 0
        });
      }
      st.bins = [
        { id: 'rat', label: '유리수', x: w * 0.05, y: h * 0.66, w: w * 0.40, h: h * 0.26 },
        { id: 'irr', label: '무리수', x: w * 0.55, y: h * 0.66, w: w * 0.40, h: h * 0.26 }
      ];
    } else if (task.kind === 'shoot') {
      st.launcher = { x: w * 0.5, y: h * 0.935, r: 24 * u };
      st.aim = { x: w * 0.5, y: h * 0.34 };
      var spots = [
        [0.25, 0.325], [0.50, 0.225], [0.76, 0.335], [0.33, 0.465], [0.66, 0.475]
      ];
      for (var t2 = 0; t2 < task.targets.length; t2++) {
        var sp = spots[t2 % spots.length];
        st.targets.push({
          label: task.targets[t2].label, ok: !!task.targets[t2].ok,
          code: task.targets[t2].code || null, note: task.targets[t2].note || '',
          x: w * sp[0], y: h * sp[1], r: Math.min(38 * u, w * 0.092),
          ph: Math.random() * 6.28, amp: 4 + Math.random() * 5, state: 'idle', t: 0
        });
      }
      st.console = { x: w * 0.5, y: h * 0.105, w: Math.min(w * 0.74, 280 * u), h: 32 * u };
    } else if (task.kind === 'mine') {
      st.cards.push({
        x: w * 0.5, y: B.cardY, w: B.cardW, h: B.cardH, expr: task.expr,
        state: 'idle', hold: 0, mined: false, n: task.n
      });
      st.carts.push({ x: w * 0.5, y: h * 0.735, s: B.cartS, label: '', state: 'idle', t: 0 });
      st.railY = h * 0.785;
    } else if (task.kind === 'mine2') {
      var cw2 = Math.min(142 * u, w * 0.36);
      var xs2 = [w * 0.28, w * 0.72];
      for (var c2 = 0; c2 < 2; c2++) {
        st.cards.push({
          x: xs2[c2], y: B.cardY, w: cw2, h: B.cardH,
          expr: task.cards[c2].expr, n: task.cards[c2].n, shardsAvail: task.cards[c2].shards,
          state: 'idle', hold: 0, mined: false, coef: 0, rad: 0, label: ''
        });
        st.carts.push({
          x: xs2[c2], y: h * 0.735, s: B.cartS * 0.92, label: '', state: 'idle', t: 0, mined: false
        });
      }
      st.railY = h * 0.785;
    } else if (task.kind === 'valve') {
      st.cards.push({
        x: w * 0.40, y: B.cardY, w: Math.min(148 * u, w * 0.42), h: B.cardH,
        expr: task.expr, state: 'idle', sprayed: false, reduced: false, showExpr: task.expr
      });
      st.valve = {
        x: w * 0.76, y: h * 0.50, s: 26 * u, turn: 0, turnTo: 0, spin: 0,
        spraying: 0, leaking: true, rotated: 0
      };
      st.pipe = { x: w * 0.76, top: h * 0.10, bottom: h*0.60, gauge: { x: w * 0.76, y: h * 0.155, r: 17 * u } };
      st.carts.push({ x: w * 0.5, y: h * 0.80, s: B.cartS, label: '', state: 'idle', t: 0 });
      st.railY = h * 0.85;
      st.lever = { x: w * 0.76, y: h * 0.70, w: Math.min(150 * u, w * 0.42), h: 34 * u };
    }
  }

  /* 리사이즈 시 위치 다시 계산 (상태 유지) */
  function rebuildGeo(prevW, prevH) {
    if (!S || !S.task) return;
    var oldSt = S.st;
    var keep = { wrongs: S.sub ? S.sub.wrongs : 0 };
    var phase = S.phase, left = S.leftMs, lim = S.limitMs;
    S.phase = 'geo';
    buildTask(S.task);
    S.phase = phase; S.leftMs = left; S.limitMs = lim;
    if (S.sub) S.sub.wrongs = keep.wrongs;
    /* 좌표만 새 크기로 다시 잡고, 문항 진행(끌고 있던 수직선 손잡이·채굴한 카드·꺼낸 파편·
       넣은 카드·뿌린 √·고른 표적)은 이전 상태에서 그대로 옮긴다 — 회전할 때마다 문항이
       새로 시작되던 것 */
    carryGeo(oldSt, prevW, prevH);
  }

  /* rebuildGeo()가 새 좌표계로 다시 만든 실행 객체에 이전 진행 상태를 옮긴다.
     한 번 지나간 연출(틀린 카드의 붉은 표시·흔들림·조종 불가한 'hit' 탄 등)은 옮기지
     않고, 남아 있는 진행(채굴·선택·유리화·위치)만 이어 준다. */
  function carryGeo(old, prevW, prevH) {
    if (!old || !S || !S.st || !S.task) return;
    var st = S.st, k = S.task.kind;
    var rx = (prevW > 0 && view.w > 0) ? view.w / prevW : 1;
    var ry = (prevH > 0 && view.h > 0) ? view.h / prevH : 1;
    var i;
    function carryShards() {
      var osh = old.shards || [];
      if (!osh.length) return;
      var rMine = shardR('mine');
      var rTwo = shardR('mine2');
      var out = [];
      for (i = 0; i < osh.length; i++) {
        var sh = osh[i], ci = sh.card || 0;
        /* 이미 채굴을 끝낸 카드의 파편(날아가거나 흐려지는 중)은 다시 그리지 않는다 */
        if (k === 'mine2' && old.cards[ci] && old.cards[ci].mined) continue;
        if (k === 'mine' && old.cards[0] && old.cards[0].mined && sh.state !== 'fly' && sh.state !== 'fade') continue;
        var rr = (k === 'mine' ? rMine : rTwo);
        out.push({
          v: sh.v, x: sh.x * rx,
          y: (k === 'mine' ? shardRowY('mine', rr, st.cards[0].y - st.cards[0].h / 2)
            : shardRowY('mine2', rr, st.cards[ci].y - st.cards[ci].h / 2)),
          r: rr,
          state: sh.state === 'crumble' ? 'crumble' : (sh.state === 'fly' || sh.state === 'fade' ? sh.state : 'idle'),
          card: ci, born: sh.born, sel: false
        });
      }
      st.shards = out;
    }
    if (k === 'root') {
      if (old.plates) for (i = 0; i < st.plates.length && i < old.plates.length; i++) {
        var op = old.plates[i], np = st.plates[i];
        if (op.state === 'ok' || op.state === 'flying') { np.state = op.state; np.flyT = op.flyT || 0; }
      }
      if (st.cards[0] && old.cards[0] && old.cards[0].state === 'ok') st.cards[0].state = 'ok';
      if (st.carts[0] && old.carts[0]) { st.carts[0].label = old.carts[0].label || ''; st.carts[0].state = old.carts[0].state || 'idle'; }
    } else if (k === 'line') {
      var oL = old.line, nL = st.line;
      if (oL && nL) {
        var frac = (oL.x1 > oL.x0) ? clamp((oL.tokenX - oL.x0) / (oL.x1 - oL.x0), 0, 1) : 0;
        nL.tokenX = nL.x0 + (nL.x1 - nL.x0) * frac;
        nL.val = oL.val;
        nL.placed = !!oL.placed;
        nL.pinned = !!oL.pinned;
        nL.dragging = false;
      }
      if (st.cards[0] && old.cards[0] && old.cards[0].state === 'ok') st.cards[0].state = 'ok';
      if (st.carts[0] && old.carts[0]) { st.carts[0].label = old.carts[0].label || ''; st.carts[0].state = old.carts[0].state || 'idle'; }
    } else if (k === 'bin') {
      for (i = 0; i < st.items.length && i < old.items.length; i++) {
        var oit = old.items[i], nit = st.items[i];
        if (oit.state === 'done') { nit.state = 'done'; }
        else if (oit.state === 'flying') {
          nit.state = 'flying'; nit.flyT = oit.flyT || 0; nit.flyBin = oit.flyBin;
          nit.fx = nit.x; nit.fy = nit.y;
        } else if (oit.state === 'sel') {
          nit.state = 'sel'; nit.drag = false; nit.x = nit.ox; nit.y = nit.oy;
        } else {
          nit.state = 'idle'; nit.x = nit.ox; nit.y = nit.oy;
        }
      }
    } else if (k === 'shoot') {
      if (st.aim && old.aim) { st.aim.x = old.aim.x * rx; st.aim.y = old.aim.y * ry; }
      for (i = 0; i < st.targets.length && i < old.targets.length; i++) {
        var ot = old.targets[i], nt = st.targets[i];
        /* 공중에 뜬 탄('hit')은 옛 표적이 그대로 판정하므로 새 표적은 idle로 둔다 */
        if (ot.state === 'bad' && (ot.t || 0) < 0.6) { nt.state = 'bad'; nt.t = ot.t || 0; }
        else if (ot.state === 'pop') { nt.state = 'pop'; nt.t = ot.t || 0; }
      }
    } else if (k === 'mine') {
      if (st.cards[0] && old.cards[0]) {
        var oc = old.cards[0], nc = st.cards[0];
        nc.mined = !!oc.mined; nc.hold = oc.hold || 0;
        if (oc.mined) { nc.state = 'ok'; nc.label = oc.label || ''; } else { nc.state = 'idle'; }
      }
      if (st.carts[0] && old.carts[0]) {
        var oct = old.carts[0], nct = st.carts[0];
        nct.mined = !!oct.mined;
        if (oct.mined) { nct.label = oct.label || ''; nct.state = oct.state === 'roll' ? 'roll' : 'idle'; nct.coef = oct.coef || 0; nct.rad = oct.rad || 0; }
      }
      carryShards();
    } else if (k === 'mine2') {
      for (i = 0; i < st.cards.length && i < old.cards.length; i++) {
        var occ = old.cards[i], ncc = st.cards[i];
        ncc.mined = !!occ.mined; ncc.hold = occ.hold || 0;
        if (occ.mined) { ncc.state = 'ok'; ncc.coef = occ.coef || 0; ncc.rad = occ.rad || 0; ncc.label = occ.label || ''; }
        else { ncc.state = 'idle'; }
      }
      for (i = 0; i < st.carts.length && i < old.carts.length; i++) {
        var oc2 = old.carts[i], nc2 = st.carts[i];
        nc2.mined = !!oc2.mined;
        if (oc2.mined) {
          nc2.label = oc2.label || ''; nc2.coef = oc2.coef || 0; nc2.rad = oc2.rad || 0;
          nc2.state = (oc2.state === 'roll' || oc2.state === 'couple' || oc2.state === 'gone') ? oc2.state : 'idle';
        }
      }
      carryShards();
    } else if (k === 'valve') {
      if (st.cards[0] && old.cards[0]) {
        var ovc = old.cards[0], nvc = st.cards[0];
        nvc.sprayed = !!ovc.sprayed; nvc.reduced = !!ovc.reduced;
        if (ovc.showExpr) nvc.showExpr = ovc.showExpr;
        if (ovc.state === 'ok') nvc.state = 'ok';
      }
      if (st.valve && old.valve) {
        st.valve.turn = old.valve.turn || 0; st.valve.turnTo = old.valve.turnTo || 0;
        st.valve.spin = old.valve.spin || 0; st.valve.spraying = old.valve.spraying || 0;
        st.valve.leaking = old.valve.leaking; st.valve.rotated = old.valve.rotated || 0;
      }
      if (st.carts[0] && old.carts[0]) { st.carts[0].label = old.carts[0].label || ''; st.carts[0].state = old.carts[0].state || 'idle'; }
    }
  }

  /* --------------------------------------------------------------- 진행 */
  function syncPrompt() {
    if (!el.prompt) return;
    el.prompt.innerHTML = S && S.task ? S.task.prompt : '';
  }

  function addScore(base) {
    var gain = Math.round(base);
    S.score += gain;
    S.texts.push({ x: view.w * 0.5, y: view.h * 0.30, txt: '+' + gain, life: 0.9, col: '#e09a00', size: 16 * view.u });
    return gain;
  }

  function comboBonus(per) { return Math.min(S.combo, 12) * per; }

  function bumpFever() {
    if (S.combo >= 3 && S.feverT <= 0) {
      S.feverT = 5.0;
      document.body.classList.add('fever');
      SFX.play('fever');
      comboPop('피버 ×2');
    }
  }

  function addMiss(code, noteOverride) {
    if (!run) return;
    var c = code || 'timeout';
    run.misses[c] = (run.misses[c] || 0) + 1;
    if (S) S.sub.wrongs++;
    return c;
  }

  function feed(kind, title, body) {
    if (!el.feed) return;
    el.feed.className = 'feed on' + (kind === 'good' ? ' good' : '');
    el.feed.innerHTML = '<span class="ft">' + esc(title) + '</span><span class="fb">' + body + '</span>';
    clearTimeout(feed._t);
    feed._t = setTimeout(function () { el.feed.classList.remove('on'); }, 3200);
  }

  function wrongOutcome(o, cardLabel) {
    if (S.phase !== 'run') return;
    /* 치고 빠르게 연달아 낸 오답은 한 번만 센다 — 아직 채굴 전 광차 잇기(Enter)를
       연타하거나 밸브를 돌리기 전 출하(Enter)·두 칸 화살표를 연타하면 드릴이
       한꺼번에 빠지고 정답 공개까지 갔다. 정답은 잠금과 상관없이 그대로 인정된다. */
    if (S.t < (S.wrongLock || 0)) return;
    S.wrongLock = S.t + 0.75;
    run.attempts++; S.stageStats.attempts++;
    if (o && o.code) addMiss(o.code, o.note); else S.sub.wrongs++;
    S.combo = 0;
    S.shake = 1; S.flash = 0.8; S.flashCol = '#ef6f86';
    SFX.play('wrong');
    var c = o && o.code ? D.codes[o.code] : null;
    var body = (o && o.note) || (c ? c.note : '다시 한 번 확인해 보세요.');
    feed('bad', (c ? c.label : '다시 확인'), esc(body));
    if (mode === 'timeattack') {
      /* 타임어택은 실수해도 끝나지 않는다 — 점수만 작게 깎고 60초를 계속 달린다 */
      S.score = Math.max(0, S.score - 30);
      syncHud();
      if (S.sub.wrongs >= 3) { revealAnswer(); return; }
      return;
    }
    S.energy = Math.max(0, S.energy - 1);
    syncHud();
    /* 남은 드릴이 0이면 정답 공개보다 먼저 판을 끝낸다(무한·챌린지) */
    if (mode !== 'campaign' && S.energy <= 0) { endRun('energy'); return; }
    if (mode === 'campaign' && S.energy <= 0) repair();
    if (S.sub.wrongs >= 3) { revealAnswer(); return; }
  }

  function repair() {
    S.energy = 2;
    S.score = Math.max(0, S.score - 60);
    toast('긴급 수리 — 드릴을 다시 세웠어요');
    SFX.play('repair');
    syncHud();
  }

  function timeout() {
    if (S.phase !== 'run') return;
    run.attempts++; S.stageStats.attempts++;
    addMiss('timeout');
    S.combo = 0;
    S.shake = 0.8; S.flash = 0.7; S.flashCol = '#ef6f86';
    SFX.play('timeout');
    feed('bad', '시간 초과', esc(D.codes.timeout.note));
    if (mode === 'timeattack') {
      S.score = Math.max(0, S.score - 30);
      syncHud();
      revealAnswer();
      return;
    }
    S.energy = Math.max(0, S.energy - 1);
    syncHud();
    if (mode !== 'campaign' && S.energy <= 0) { endRun('energy'); return; }
    if (mode === 'campaign' && S.energy <= 0) repair();
    revealAnswer();
  }

  function revealAnswer() {
    if (S.phase !== 'run') return;
    S.phase = 'reveal';
    S.revealT = 0;
    run.total++; S.stageStats.total++;
    if (S.task && S.task.answer) feed('bad', '정답은 ' + S.task.answer, esc(S.task.good || ''));
    syncSide();   /* 정답 공개 뒤에는 개념 카드에 이 문항의 풀이를 보여 준다 */
  }

  function roundWon() {
    if (S.phase !== 'run') return;
    S.phase = 'ship';
    S.shipT = 0;
    run.attempts++; S.stageStats.attempts++;
    run.correct++; S.stageStats.correct++;
    run.total++; S.stageStats.total++;
    if (S.sub.wrongs === 0) { run.firstTry++; S.stageStats.firstTry++; }
    S.combo++;
    S.maxCombo = Math.max(S.maxCombo, S.combo);
    if (run && S.combo > (run.maxCombo || 0)) run.maxCombo = S.combo;
    if (el.pill_combo) { el.pill_combo.classList.remove('bump'); void el.pill_combo.offsetWidth; el.pill_combo.classList.add('bump'); }
    var base = 120 + Math.round(70 * (S.leftMs / Math.max(1, S.limitMs))) + comboBonus(10);
    if (S.feverT > 0) base *= 2;
    addScore(base);
    S.solved++;
    S.flash = 0.5; S.flashCol = '#ffd166';
    if (S.boss && S.boss.hp > 0) {
      S.boss.hp--; S.boss.hit = 1;
      if (S.boss.hp === 0) { SFX.play('bossDown'); } else { SFX.play('bossHit'); }
    }
    SFX.play('good');
    setTimeout(function () { if (screen === 'play' && S && !S.paused) SFX.play('cartRoll'); }, 90);
    bumpFever();
    if (S.combo >= 3) comboPop('COMBO ' + S.combo);
    else if (S.combo > 0) SFX.play('combo');
    feed('good', '정답', esc(S.task.good || ''));
    run.answers.push(S.task.answer || '');
    syncHud(); syncSide();
  }

  function advance() {
    if (!S) return;
    if (mode === 'campaign') {
      var next = S.roundIdx + 1;
      if (next < S.rounds.length) startRound(next);
      else stageClear();
    } else if (mode === 'challenge') {
      if (S.rounds.length >= 5) endRun('challenge');
      else nextTask();
    } else {
      nextTask();
    }
  }

  function stageClear() {
    if (!S || S.phase === 'cleared') return;
    if (mode === 'campaign' && (!S.stageStats || S.stageStats.correct <= 0)) {
      SFX.play('wrong');
      restartStage();
      toast('한 문제도 맞히지 못했어요 — 이 스테이지를 다시 시작해요');
      return;
    }
    if (S.paused) closePause(true);
    S.phase = 'cleared';
    SFX.play('clear');
    S.score += 180 + Math.max(0, S.energy) * 25;
    run.stages.push({
      badge: curStage().badge, name: curStage().name,
      firstTry: S.stageStats.firstTry,
      total: S.stageStats.total,   /* 0건으로 끝난 판은 0/0 — 예전 Math.max(1,·)는 해결 0건인데 0/1로 보였다 */
      attempts: S.stageStats.attempts, correct: S.stageStats.correct
    });
    save.stageLv[lvKey()] = Math.max(save.stageLv[lvKey()] || 0, S.stageIdx + 1);
    var last = S.stageIdx + 1 >= stageList().length;
    if (last) { save.clearedLv[lvKey()] = true; run.cleared = true; }
    var prev = curStageBest()[S.stageIdx];
    /* R8: 클리어 화면·사이드 패널과 이어지는 리포트가 모두 같은 판 전체(run) 기준 정답률을 쓴다 */
    var acc = run.attempts ? runAcc() : stageAcc();
    /* R8: 지금까지의 누적 걸린 시간을 단계별로 남기고, 클리어 화면 체류 시간은 빼고 여기서 멈춘다 */
    run.elapsedMs = Math.round(Math.min(ELAPSED_CAP, elapsed()));
    save.elapsedLv[lvKey()] = run.elapsedMs;
    if (!prev || S.score > prev.score) save.stageBestLv[lvKey()][S.stageIdx] = { score: S.score, grade: gradeOf(acc, S.score) };
    /* 스테이지 클리어 시점에도 틀린 오개념을 기록실에 남긴다 — 전에는 마무리 리포트까지
       가야 저장돼, 클리어 화면의 '아케이드 홈'으로 나가면 그때까지 틀린 오개념이 사라졌다 */
    flushMisses();
    /* 마지막 스테이지 클리어 순간 캠페인 최고 기록을 확정한다 — '수업 리포트'를 열지 않고
       '아케이드 홈'으로 나가거나 탭을 닫아도 최고 점수·등급이 남게. 종전에는 리포트 화면을
       거쳐야만 writeFinalBest가 불려, 완주 직후 홈으로 나가면 bestLv·best가 빈 채였다 */
    if (last) writeFinalBest(); else writeSave();
    run.carry = S.score;
    el.clear_badge.textContent = last ? '★' : curStage().badge;
    el.clear_title.textContent = last ? 'Ⅰ단원 채굴 완료!' : '스테이지 클리어';
    el.clear_conc.innerHTML = last
      ? '다섯 구역을 모두 지나왔어요. <b>제곱근</b>부터 <b>무리수</b>, <b>근호의 곱셈·나눗셈</b>, <b>a√b 정리</b>, <b>유리화</b>까지 손으로 확인했습니다.'
      : '광차 <b>' + S.solved + '대</b>를 갱도 밖으로 내보냈어요.<br><span style="font-size:12.5px;color:#7d8da6">방금 확인한 개념 — ' + esc(curStage().concept) + '</span>';
    el.clear_rows.innerHTML =
      '<div><span>점수</span><b>' + S.score + '</b></div>' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '<em>%</em></b></div>' +
      /* 최고 콤보는 판 전체(run.maxCombo) 기준 — 스테이지마다 S.maxCombo가 0으로
         시작해 마지막 스테이지 값만 보이면 바로 이어지는 리포트·일시정지 창
         (run.maxCombo)과 숫자가 어긋났다(1단계 완주 클리어 2 vs 리포트 4) */
      '<div><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
      '<div><span>출하</span><b>' + S.solved + '<em>대</em></b></div>';
    el.btn_clear_next.textContent = last ? '수업 리포트 →' : '다음 스테이지 →';
    el.btn_clear_next.dataset.last = last ? '1' : '0';
    el.btn_clear_report.style.display = last ? 'none' : '';
    show('clear');
  }

  function stageAcc() {
    return S && S.stageStats.attempts ? S.stageStats.correct / S.stageStats.attempts : 1;
  }
  /* R8: 정답률은 판 전체(이어하기로 물려받은 시도 포함) 기준 — 클리어 화면·사이드 패널이
     스테이지 한 판만의 정답률을 보여, 마지막 스테이지 클리어 100% 와 리포트 87%가
     서로 다른 값으로 찍히던 것 통일 */
  function runAcc() { return (run && run.attempts) ? run.correct / run.attempts : 0; }
  /* 판 전체 기준 최고 콤보 — 스테이지가 바뀌어도 이어 세고, 클리어 카드·사이드 패널·리포트가
     모두 같은 값을 쓴다 */
  function comboBest() { return Math.max((run && run.maxCombo) || 0, (S && S.maxCombo) || 0); }

  function endRun(reason) {
    if (!S || !run || run.ended) return;
    run.ended = true;
    /* 일시정지 창이 열린 채 리포트로 넘어가 창이 남지 않도록 먼저 닫는다(방어) */
    if (S.paused) closePause(true);
    /* 60초 종료 순간 문항이 이미 정산됐는지 — 출하 연출(ship)·정답 공개(reveal) 중에 시간이
       끝났는데 S.sub.wrongs만 보고 한 번 더 세면, 이미 run.total에 들어간 문항이 두 번 세어졌다
       (오답 1회 뒤 맞힌 문항의 출하 중 60초 종료 → 첫 시도 정답 0/2). 진행 중(run)일 때만 센다 */
    var wasRun = S.phase === 'run';
    S.phase = 'cleared';
    /* 오답을 겪고 아직 다음 시도·정답 공개 전인 문항(타임어택 60초 종료·무한/챌린지 드릴 소진)도
       시도한 문항으로 센다 — 정답률(시도 기준)과 '첫 시도 정답 X/Y'의 분모가 어긋나지 않게.
       reason: 'time'(60초 종료)·'energy'(드릴 소진)일 때만 — 'challenge'(5문항 완주)·'clear'·'report'는 이미 셈 */
    if ((reason === 'time' || reason === 'energy') && wasRun && S.sub && S.sub.wrongs > 0) {
      run.total++; S.stageStats.total++;
    }
    SFX.play(reason === 'energy' ? 'hurt' : 'clear');
    if (mode !== 'campaign') {
      run.stages.push({
        badge: stageBadge(), name: stageName(),
        firstTry: S.stageStats.firstTry,
        total: S.stageStats.total,   /* 0건으로 끝난 판(타임어택 0점·챌린지 첫 실수 등)은 0/0 */
        attempts: S.stageStats.attempts, correct: S.stageStats.correct
      });
    }
    /* R8: 캠페인은 stageClear에서 누적 시간을 확정해 두었다 — 클리어 화면을 읽는
       동안의 시간이 '걸린 시간'에 섞이지 않게 그 값을 그대로 쓴다 */
    if (!(mode === 'campaign' && run.elapsedMs)) run.elapsedMs = elapsed();
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S.score);
    if (mode === 'timeattack') {
      /* R9: 기록이 아직 없으면 0점으로 끝난 판도 첫 기록으로 남긴다(0점에는 등급 없음 —
         리포트·타이틀이 '아직 기록 없음' 대신 0점 기록을 보여 주게) */
      var prevTa = own(save.ta, 'score') ? save.ta.score : -1;
      if (prevTa < 0 || S.score > prevTa) {
        save.ta = S.score > 0 ? { score: S.score, grade: grade, accuracy: acc, solved: S.solved }
          : { score: 0, accuracy: acc, solved: S.solved };
        run.newBest = S.score > 0;
      }
    } else if (mode === 'endless') {
      /* R9: 무한도 0점 첫 기록을 남긴다 — 하트를 다 잃고 0점으로 끝난 첫 판 */
      var prevEn = own(save.endless, 'score') ? save.endless.score : -1;
      if (prevEn < 0 || S.score > prevEn) {
        save.endless = S.score > 0 ? { score: S.score, grade: grade, solved: S.solved }
          : { score: 0, solved: S.solved };
        run.newBest = S.score > 0;
      }
    } else if (mode === 'challenge') {
      var cleared = S.rounds.length >= 5 && reason !== 'energy';
      if ((save.challenge.score || 0) < S.score || (save.challenge.solved || 0) < S.solved || (cleared && !save.challenge.cleared)) run.newBest = true;
      if ((save.challenge.score || 0) < S.score || (save.challenge.solved || 0) < S.solved) {
        save.challenge = {
          score: Math.max(S.score, save.challenge.score || 0),
          solved: Math.max(S.solved, save.challenge.solved || 0),
          cleared: !!(save.challenge.cleared || cleared)
        };
      } else if (cleared && !save.challenge.cleared) {
        save.challenge.cleared = true;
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
    if (score >= 2000) return 'S';
    if (score >= 1300) return 'A';
    if (score >= 700) return 'B';
    return 'C';
  }

  function writeFinalBest() {
    if (!run || run.bestDone) return;
    run.bestDone = true;
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S ? S.score : 0);
    var score = S ? S.score : 0;
    /* 수업 모드 최고 기록은 완주했을 때만 갱신 — 타임어택 점수가 수업 모드 최고를 덮지 않는다 */
    if (run.mode === 'campaign' && run.cleared && score > (curBest().score || 0)) {
      save.bestLv[lvKey()] = { score: score, grade: grade, accuracy: acc };
      run.newBest = true;
    }
    /* 오개념은 아직 save.misses에 넣지 않은 몫만 더한다(flushMisses) — 스테이지 클리어마다
       이미 누적한 몫을 또 더하지 않는다 */
    flushMisses();
    writeSave();
  }

  /* 오개념 집계 저장 — 아직 세이브에 넣지 않은 몫(run.missMark 기준)만 더한다.
     리포트를 열 때만 저장하면, 판 도중 일시정지→나가기·무한/챌린지/타임어택의 '이 판 다시'·
     스테이지 클리어 화면의 '아케이드 홈' 이탈·탭 닫기로 판을 버릴 때 그때까지 틀린 오개념이
     통째로 사라졌다. 스테이지 클리어·나가기·다시 시작·페이지 이탈에서 불러 주고,
     바뀐 몫이 있을 때만 writeSave한다(이중 집계 없음) */
  function flushMisses() {
    if (!run) return false;
    run.missMark = run.missMark || {};
    var changed = false;
    Object.keys(run.misses || {}).forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(D.codes, k)) return;
      var n = Math.max(0, parseInt(run.misses[k], 10) || 0);
      var d = n - (run.missMark[k] || 0);
      if (d > 0) { save.misses[k] = Math.min(9999, (save.misses[k] || 0) + d); changed = true; }
      run.missMark[k] = n;
    });
    if (changed) writeSave();
    return changed;
  }

  /* ---------------------------------------------------------------- 리포트 */
  function renderReport() {
    if (!run) return;
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S ? S.score : 0);
    var misses = Object.keys(run.misses).map(function (k) {
      var c = D.codes[k] || { label: k, note: '' };
      return { code: k, count: run.misses[k], label: c.label, note: c.note };
    }).sort(function (a, b) { return b.count - a.count; }).slice(0, 3);
    var lastRow = run.stages.length ? run.stages[run.stages.length - 1] : null;
    var clearedLabel = run.cleared ? '⑤ 보스 · 유리화까지'
      : (run.mode !== 'campaign'
        ? (run.mode === 'timeattack' ? '⏱ 60초 타임어택' : (run.mode === 'endless' ? '∞ 무한 채굴' : '★ 챌린지'))
        : (lastRow ? lastRow.badge + ' ' + lastRow.name + '까지' : '기록 없음'));
    var teacher;
    var conceptMiss = misses.filter(function (m) { return m.code !== 'timeout'; })[0];
    /* 오개념 코드가 없는 오답(값 카드·캡슐의 일반 함정)도 맞은 것으로 세지 않는다 —
       정답률과 달리 '모든 광차를 한 번에'라고 말하면 안 된다 */
    var hadWrong = run.attempts > run.correct;
    /* 캠페인은 5스테이지를 다 돌아야 최고 기록(bestLv)으로 저장된다 — 스테이지 중간 리포트에서는
       아직 저장되지 않은 부분 점수를 '개인 최고'라고 부르지 않는다(타이틀·기록실에는 그 기록이 없다) */
    var midCampaign = (run.mode === 'campaign' && !run.cleared);
    /* 지도교사 한 줄은 미리 esc하지 않는다 — 공용 리포트 모듈(ArcadeReport의 rich)이 본문 전체를
       한 번 이스케이프한 뒤 <b>·<em>·<small>만 되살린다. 여기서 esc까지 하면 라벨·노트의 따옴표·
       기호가 &quot; → &amp;quot;처럼 두 번 이스케이프돼 글자 그대로 보인다(c37b9b5 rich 정제 회귀).
       한 문제도 맞히지 못한 판(타임어택 0점·무한 드릴 소진·챌린지 첫 실수)은 시간 초과만 있어도
       '답은 맞았지만 시간에 쫓겼어요'가 나오지 않게 통과하지 못한 판으로 먼저 짚는다. */
    if (!run.attempts) {
      teacher = '이번 판에는 카드를 통과하지 못했어요. <b>근호 안 제곱수</b>를 먼저 찾는 것부터 다시 해 보게 하세요.';
    } else if (conceptMiss) {
      teacher = '오늘은 <b>' + conceptMiss.label + '</b> 하나만 다시 짚어 주세요. ' + ((D.codes[conceptMiss.code] || {}).note || '');
    } else if (run.correct === 0) {
      teacher = '이번 판에는 광차를 하나도 출하하지 못했어요. <b>근호 안 제곱수</b>를 먼저 찾는 것부터 다시 해 보게 하세요.';
    } else if (misses.length) {
      teacher = '답은 맞혔지만 <b>시간에 쫓겼어요</b>. 카드를 보고 손이 먼저 움직이도록 한 판 더 해 보게 하세요.';
    } else if (hadWrong) {
      teacher = '정답은 맞혔지만 <b>다시 확인한 답</b>이 있었어요. 어떤 값이 왜 아닌지 말로 설명하게 해 보세요.';
    } else {
      teacher = (midCampaign ? '지금까지 광차를 모두 한 번에 내보냈어요. ' : '모든 광차를 한 번에 내보냈어요. ') + '<b>가장 큰 제곱수를 꺼낸다</b>는 규칙을 학생이 직접 설명하게 해 보세요.';
    }
    window.ArcadeReport.mount(el.report_mount, {
      title: run.mode === 'campaign' ? (midCampaign ? '수업 중간 리포트' : '수업 마무리 리포트')
        : (run.mode === 'timeattack' ? '60초 타임어택 리포트' : (run.mode === 'endless' ? '무한 채굴 리포트' : '챌린지 리포트')),
      unitLabel: D.unitLabel,
      modeLabel: (run.mode === 'campaign' ? '수업 모드' : (run.mode === 'timeattack' ? '타임어택' : (run.mode === 'endless' ? '무한 채굴' : '챌린지')))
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
        { label: '출하한 광차', value: run.correct + '대' },
        { label: '최고 콤보', value: comboBest() + '연속' },
        { label: '남은 드릴', value: (S && mode !== 'timeattack' ? S.energy + '/' + S.maxEnergy : '—') }
      ]
    });

    /* 오답이 없던 판에는 '아직 걸린 함정이 없어요' 대신 그 판에 한 일을 남긴다 */
    if (!misses.length && run.total > 0) {
      var none = el.report_mount.querySelector('.rep-none');
      if (none) none.textContent = hadWrong
        ? '이번 판에는 오개념 함정에 걸리지는 않았고, 다시 확인한 답이 있었어요 — 광차 ' + run.correct + '대를 갱도 밖으로 내보냈습니다.'
        : '이번 판에는 함정에 한 번도 걸리지 않았어요 — 광차 ' + run.correct + '대를 모두 갱도 밖으로 내보냈습니다.';
    }

    /* 그 판에 남은 그림 — 꺼낸 광차 */
    if (el.report_carts) {
      var list = (run.answers || []).slice(-12);
      el.report_carts.innerHTML = list.length
        ? '<div class="rep-carts"><h3>이번 판에 꺼낸 광차</h3><div class="rc-row">' +
          list.map(function (a) { return '<span class="rc">' + esc(a) + '</span>'; }).join('') +
          '</div></div>'
        : '';
    }

    var score = S ? S.score : 0;
    var isNew = !!run.newBest && score > 0;   /* 0점 첫 기록에는 NEW BEST 배지를 달지 않는다 */
    var modeBest = run.mode === 'campaign' ? (curBest().score || 0)
      : (run.mode === 'timeattack' ? (save.ta.score || 0)
        : (run.mode === 'endless' ? (save.endless.score || 0) : (save.challenge.score || 0)));
    /* R9: 0점 완주도 타임어택·무한은 첫 기록으로 남는다(own 'score' 키 존재) — 기록 유무를 따로 본다.
       기록이 정말 없는 판(챌린지 첫 실수)만 '아직 기록 없음'으로 보여 준다 */
    var hasRec = run.mode === 'campaign' ? (curBest().score || 0) > 0
      : run.mode === 'timeattack' ? own(save.ta, 'score')
        : run.mode === 'endless' ? own(save.endless, 'score')
          : ((save.challenge.solved || 0) > 0 || (save.challenge.score || 0) > 0);
    var bestShown = Math.max(modeBest, score);
    /* 중간 캠페인 리포트는 저장되지 않은 부분 점수를 최고 기록처럼 보여 주지 않는다 */
    var certBest = midCampaign
      ? (score > 0 ? '이번 판 ' + score + '점 · 5스테이지 완주하면 최고 기록으로 저장돼요' : '아직 개인 최고 기록이 없어요')
      : ((hasRec || score > 0) ? '개인 최고 ' + bestShown + '점' : '아직 개인 최고 기록이 없어요');
    var modeName = run.mode === 'timeattack' ? '타임어택' : (run.mode === 'endless' ? '무한 채굴' : '챌린지');
    el.report_cert.innerHTML =
      '<div class="cert">' +
        (isNew ? '<span class="cert-new">NEW BEST</span>' : '') +
        '<div class="cert-top"><span>' + esc(D.certLabel) + '</span><span>실수와 그 계산 · ' + tierInfo().name + '</span></div>' +
        '<div class="cert-grade" data-grade="' + grade + '">' + grade + '</div>' +
        '<div class="cert-score">' + score + '<span>점</span></div>' +
        '<div class="cert-rows">' +
          '<div><span>정답률</span><b>' + Math.round(acc * 100) + '%</b></div>' +
          '<div><span>첫 시도 정답</span><b>' + run.firstTry + '/' + run.total + '</b></div>' +
          '<div><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
        '</div>' +
        '<div class="cert-foot">' + new Date().toLocaleDateString('ko-KR') + ' · ' + tierInfo().name + '(' + tierInfo().tag + ') · 이 기기에만 저장됨</div>' +
        '<div class="cert-best">' + certBest + '</div>' +
      '</div>';
    el.record_ribbon.classList.toggle('on', !!isNew);
    if (run.mode === 'campaign') {
      el.report_best.textContent = midCampaign
        ? '진행 ' + progStage() + '/' + stageList().length + ' · ' + tierInfo().name + '(' + tierInfo().tag + ')' +
          (curBest().score ? ' · 최고 기록 ' + curBest().score + '점 · ' + (curBest().grade || '-') + '등급' : ' · 5스테이지를 모두 마치면 기록돼요')
        : curBest().score
          ? '최고 기록 ' + curBest().score + '점 · ' + (curBest().grade || '-') + '등급 · 진행 ' + progStage() + '/' + stageList().length + ' · ' + tierInfo().name + '(' + tierInfo().tag + ')'
          : '아직 수업 모드 최고 기록이 없어요 — 5스테이지를 모두 마치면 기록돼요. 진행 ' + progStage() + '/' + stageList().length + ' · ' + tierInfo().name + '(' + tierInfo().tag + ')';
    } else if (!hasRec && score <= 0) {
      el.report_best.textContent = modeName + ' 아직 기록이 없어요 — 한 문제라도 맞히면 기록돼요.';
    } else if (run.mode === 'timeattack') {
      el.report_best.textContent = '타임어택 최고 ' + modeBest + '점' + (modeBest > 0 ? ' · ' + (save.ta.grade || '-') + '등급' : '') + ' · 이번 판 정답률 ' + Math.round(acc * 100) + '%';
    } else if (run.mode === 'endless') {
      el.report_best.textContent = '무한 채굴 최고 ' + modeBest + '점 · 출하 ' + (save.endless.solved || 0) + '대';
    } else {
      el.report_best.textContent = '챌린지 최고 ' + (save.challenge.solved || 0) + '문제' + (save.challenge.cleared ? ' · 5문제 완주' : ' · 실수 1회면 종료');
    }
  }

  /* --------------------------------------------------------------- 입력 처리 */
  function toView(e) {
    var r = el.cv.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (view.w / r.width),
      y: (e.clientY - r.top) * (view.h / r.height)
    };
  }

  function pointerDown(p) {
    if (!S || S.phase !== 'run' || S.paused || inStartGrace()) return;
    var task = S.task, st = S.st;
    if (!task) return;

    if (task.kind === 'root') {
      for (var i = 0; i < st.plates.length; i++) {
        if (hitRect(st.plates[i], p.x, p.y)) { pickPlate(i); return; }
      }
      return;
    }
    if (task.kind === 'line') {
      var L = st.line;
      if (p.y > L.y - 70 * view.u && p.y < L.y + 50 * view.u) {
        L.dragging = true; moveLine(p.x); return;
      }
      return;
    }
    if (task.kind === 'bin') {
      for (var b = 0; b < st.items.length; b++) {
        var it = st.items[b];
        if (it.state === 'done' || it.state === 'flying') continue;
        if (hitRect({ x: it.x - it.w / 2, y: it.y - it.h / 2, w: it.w, h: it.h }, p.x, p.y)) {
          st.items.forEach(function (o) { if (o !== it && o.state === 'sel') o.state = 'idle'; });
          it.state = 'sel';
          it.drag = true;
          it.dx = p.x - it.x; it.dy = p.y - it.y;
          SFX.play('shardPop');
          return;
        }
      }
      var sel = st.items.filter(function (o) { return o.state === 'sel'; })[0];
      for (var bn = 0; bn < st.bins.length; bn++) {
        if (hitRect(st.bins[bn], p.x, p.y)) { placeItem(sel, st.bins[bn].id); return; }
      }
      return;
    }
    if (task.kind === 'shoot') {
      st.aim.x = p.x; st.aim.y = p.y;
      fireAt(p.x, p.y);
      return;
    }
    if (task.kind === 'mine') {
      var c = st.cards[0];
      /* 파편이 카드 위에 그려지므로 탭 판정도 파편을 먼저 본다 — 카드가 먼저 잡으면
         카드와 겹친 파편을 눌러도 아무 일도 일어나지 않는다 */
      for (var s2 = 0; s2 < st.shards.length; s2++) {
        if (hitCircle(st.shards[s2], p.x, p.y, 6)) { pickShard(s2); return; }
      }
      if (hitRect({ x: c.x - c.w / 2, y: c.y - c.h / 2, w: c.w, h: c.h }, p.x, p.y)) {
        /* 파편이 이미 보이는데 카드를 다시 누르면 드릴이 다시 돌아 파편을 새로 만든다 — 키보드·칩과 같이 막는다 */
        if (!c.mined && !st.shards.length) startDrill(0);
        return;
      }
      return;
    }
    if (task.kind === 'mine2') {
      for (var s3 = 0; s3 < st.shards.length; s3++) {
        if (hitCircle(st.shards[s3], p.x, p.y, 6)) { pickShard(s3); return; }
      }
      for (var ci = 0; ci < st.cards.length; ci++) {
        var cc = st.cards[ci];
        if (hitRect({ x: cc.x - cc.w / 2, y: cc.y - cc.h / 2, w: cc.w, h: cc.h }, p.x, p.y)) {
          if (!cc.mined) { S.focus = ci; startDrill(ci); }
          return;
        }
      }
      for (var k3 = 0; k3 < st.carts.length; k3++) {
        var ct = st.carts[k3];
        if (hitRect({ x: ct.x - ct.s * 1.15, y: ct.y - ct.s * 0.8, w: ct.s * 2.3, h: ct.s * 1.7 }, p.x, p.y)) {
          couple(k3); return;
        }
      }
      return;
    }
    if (task.kind === 'valve') {
      var V = st.valve;
      if (hitCircle({ x: V.x, y: V.y, r: V.s * 1.25 }, p.x, p.y, 8)) { turnValve(); return; }
      var cart = st.carts[0];
      if (hitRect({ x: cart.x - cart.s * 1.2, y: cart.y - cart.s * 0.9, w: cart.s * 2.4, h: cart.s * 1.8 }, p.x, p.y)) { shipCart(); return; }
      var lv = st.lever;
      if (hitRect(lv, p.x, p.y)) { doReduce(); return; }
      return;
    }
  }

  function pointerMove(p) {
    if (!S || S.phase !== 'run' || S.paused) return;
    var task = S.task, st = S.st;
    if (task.kind === 'line' && st.line.dragging) { moveLine(p.x); return; }
    if (task.kind === 'shoot') { st.aim.x = p.x; st.aim.y = p.y; return; }
    if (task.kind === 'bin') {
      var sel = st.items.filter(function (o) { return o.state === 'sel'; })[0];
      if (sel && sel.drag) { sel.x = p.x - sel.dx; sel.y = p.y - sel.dy; }
      return;
    }
    if (task.kind === 'mine' && st.cards[0] && !st.cards[0].mined) {
      var c = st.cards[0];
      var on = hitRect({ x: c.x - c.w / 2, y: c.y - c.h / 2, w: c.w, h: c.h }, p.x, p.y);
      c.hold = on ? Math.min(1, c.hold + 0.08) : 0;
    }
  }

  function pointerUp(p) {
    if (!S || S.paused) return;
    var task = S.task, st = S.st;
    if (!task) return;
    if (task.kind === 'line') {
      if (st.line.dragging) { st.line.dragging = false; if (S.phase === 'run') commitLine(); }
      return;
    }
    if (task.kind === 'bin') {
      var sel = st.items.filter(function (o) { return o.state === 'sel'; })[0];
      if (sel && sel.drag) {
        sel.drag = false;
        for (var b = 0; b < st.bins.length; b++) {
          if (hitRect(st.bins[b], p.x, p.y)) { placeItem(sel, st.bins[b].id); return; }
        }
        /* 칸 밖에 놓았으면 제자리로 돌리고 선택은 남긴다 — 카드 탭 → 칸 탭으로도 넣을 수 있게 */
        sel.x = sel.ox; sel.y = sel.oy;
      }
      return;
    }
  }

  /* ------------------------------------------------------------ ① 값 카드 */
  function pickPlate(i) {
    var st = S.st, p = st.plates[i];
    if (!p || S.phase !== 'run') return;
    if (p.state === 'bad' || p.state === 'flying') return;   /* 틀려 붉게 흔들리는 동안 다시 눌러도 중복 감점·중복 집계 없음 */
    var task = S.task;
    if (p.ok) {
      p.state = 'flying'; p.flyT = 0;
      st.cards[0].state = 'ok';
      SFX.play('shardGrab');
      roundWon();
      S.shipLabel = task.answer;
      st.carts[0].label = task.answer;
      st.carts[0].state = 'roll';
      S.shipAnim = { from: { x: st.plates[i].x + st.plates[i].w / 2, y: st.plates[i].y + st.plates[i].h / 2 }, t: 0 };
    } else {
      p.state = 'bad'; p.shake = 1;
      wrongOutcome(p);
      SFX.play('cartBack');
      (function (pl) {
        setTimeout(function () { if (pl.state === 'bad') pl.state = 'idle'; }, 1100);
      })(p);
      if (S.sub.wrongs >= 3 && S.task.answer) st.cards[0].state = 'reveal';
    }
  }

  /* ------------------------------------------------------------- ② 수직선 */
  function moveLine(x) {
    var L = S.st.line;
    L.tokenX = clamp(x, L.x0, L.x1);
    L.val = L.lo + (L.hi - L.lo) * (L.tokenX - L.x0) / (L.x1 - L.x0);
  }
  function commitLine() {
    var L = S.st.line;
    if (L.placed || S.phase !== 'run') return;
    L.dragging = false;
    if (L.val <= L.pin + 0.004) {
      wrongOutcome({ code: 'radical-compare', note: (S.task && S.task.miss) || undefined });
      L.tokenX = L.x0 + 6;
      L.val = L.lo;
      return;
    }
    L.placed = true;
    L.tokenX = L.x0 + (L.x1 - L.x0) * ((Math.sqrt(Number(String(S.task.expr).replace('√', ''))) || 1.414) - L.lo) / (L.hi - L.lo);
    L.val = Math.sqrt(Number(String(S.task.expr).replace('√', ''))) || 1.414;
    roundWon();
    S.st.carts[0].label = S.task.answer;
    S.st.carts[0].state = 'roll';
  }

  /* ------------------------------------------------------------- ② 두 칸 */
  function placeItem(it, binId) {
    if (!it || it.state === 'done' || it.state === 'flying' || S.phase !== 'run') return;
    if (it.bin === binId) {
      it.state = 'flying'; it.flyT = 0; it.flyBin = binId;
      SFX.play('shardGrab');
      feed('good', '정답', esc(it.note || ''));
      var left = S.st.items.filter(function (o) { return o.state !== 'done' && o.state !== 'flying'; }).length;
      if (left === 0) roundWon();
    } else {
      it.state = 'sel';
      it.drag = false;
      /* 잘못 넣은 카드는 제자리로 돌아온다 — 그대로 두면 틀린 칸 위에
         남아 다음 카드를 넣으려고 칸을 탭할 때 그 카드가 먼저 잡혀
         같은 오답이 반복된다 */
      it.x = it.ox; it.y = it.oy;
      var where = it.bin === 'irr' ? '무리수' : '유리수';
      wrongOutcome({ code: 'irrational-misclass', note: '이 카드는 ' + where + ' 칸이에요. ' + (it.note || '') }, it.label);
      SFX.play('cartBack');
    }
  }

  /* --------------------------------------------------------- ③ 탄도 사격 */
  function fireAt(x, y) {
    if (S.phase !== 'run' || !S.st.targets) return;
    var st = S.st;
    var best = null, bestD = 1e9;
    st.targets.forEach(function (t) {
      if (t.state !== 'idle') return;
      var d = Math.hypot(t.x - x, t.y - y);
      if (d < t.r * 1.25 && d < bestD) { bestD = d; best = t; }
    });
    S.shots.push({
      x0: st.launcher.x, y0: st.launcher.y - st.launcher.r,
      x1: x, y1: y, t: 0, dur: 0.14,
      target: best || null
    });
    SFX.play('shoot');
    if (!best) { SFX.play('hover'); return; }
    best.state = 'hit'; best.hitT = 0;
  }

  function resolveShot(target) {
    if (!target || S.phase !== 'run') return;
    if (target.ok) {
      target.state = 'pop'; target.t = 0;
      SFX.play('pop');
      roundWon();
      if (S.st.carts[0]) { S.st.carts[0].label = S.task.answer; S.st.carts[0].state = 'roll'; }
      for (var i = 0; i < 10; i++) {
        var a = Math.random() * 6.28;
        S.particles.push({
          x: target.x, y: target.y, vx: Math.cos(a) * (60 + Math.random() * 90),
          vy: Math.sin(a) * (60 + Math.random() * 90), life: 0.7, r: 2 + Math.random() * 3, col: '#ffe08a'
        });
      }
    } else {
      target.state = 'bad'; target.t = 0;
      wrongOutcome(target, target.label);
      S.shake = 1;
    }
  }

  /* ------------------------------------------------------------- ④ 채굴 */
  function startDrill(ci) {
    var st = S.st, c = st.cards[ci];
    if (!c || c.mined || S.phase !== 'run') return;
    if (S.drillT > 0) return;
    S.drillT = 0.5;
    S.drillCard = ci;
    c.hold = 1;
    SFX.play('drill');
  }

  function popShards(ci) {
    var st = S.st, c = st.cards[ci];
    var task = S.task;
    var list = ci === 0 && task.kind === 'mine' ? task.shards : (c.shardsAvail || [4, 9, 16]);
    st.shards = [];
    var n = list.length;
    var spread = task.kind === 'mine'
      ? Math.min(view.w * 0.74, n * 72 * view.u)
      : Math.min(view.w * 0.42, n * 58 * view.u);
    var r = shardR(task.kind);
    var y = shardRowY(task.kind, r, c.y - c.h / 2);
    var x0 = c.x - spread / 2;
    for (var i = 0; i < n; i++) {
      st.shards.push({
        v: list[i],
        x: x0 + (spread / (n - 1 || 1)) * i + (n === 1 ? spread / 2 : 0),
        y: y, r: r,
        state: 'idle', card: ci, born: S.t, sel: false
      });
    }
    SFX.play('drillDone');
  }

  /* 제곱수 파편의 크기·줄 위치 — 낮은 가로 캔버스(568×320·640×360·844×390 등)에서
     파편이 카드 위쪽을 덮어 카드 문구·식을 가리고 탭이 카드에 먼저 먹히던 것 :
     파편 줄을 카드 위쪽 경계에 맞춰 올리고, 좁은 높이에서는 반지름을 줄인다 */
  function shardR(kind) {
    var r = kind === 'mine' ? Math.min(36 * view.u, view.w * 0.086) : Math.min(28 * view.u, view.w * 0.068);
    if (view.wide && view.h < 300) r = Math.min(r, view.h * (kind === 'mine' ? 0.115 : 0.105));
    return r;
  }
  function shardRowY(kind, r, cardTop) {
    var base = view.h * (kind === 'mine' ? 0.278 : 0.268);
    var fit = cardTop - r * 0.92 - 1;
    return Math.max(r * 1.05 + 1, Math.min(base, fit));
  }

  function pickShard(i) {
    var st = S.st, sh = st.shards[i];
    if (!sh || sh.state !== 'idle' || S.phase !== 'run') return;
    var task = S.task;
    var cardIdx = sh.card || 0;
    var n = task.kind === 'mine' ? task.n : st.cards[cardIdx].n;
    var v = sh.v;
    if (n % v !== 0) {
      sh.state = 'crumble';
      sh.t = 0;
      SFX.play('crumble');
      toast(v + D.josa(v, '은', '는') + ' ' + n + D.josa(n, '을', '를') + ' 나누지 못해요');
      return;
    }
    var q = n / v;
    var coef = Math.round(Math.sqrt(v));
    var rest = D.simplify(q);
    var label = D.radLabel(coef, q);

    if (rest.coef > 1) {
      /* 아직 꺼낼 제곱수가 남았다 */
      sh.state = 'fly';
      sh.t = 0;
      st.cards[cardIdx].state = 'bad';
      st.carts[cardIdx].label = label;
      st.carts[cardIdx].state = 'jolt';
      st.carts[cardIdx].t = 0;
      wrongOutcome({ code: 'pull-out-incomplete', note: '√' + n + ' = √(' + v + '×' + q + ') = ' + label + ' — 근호 안 ' + q + '에 제곱수 ' + (rest.coef * rest.coef) + D.josa(rest.coef * rest.coef, '이', '가') + ' 아직 남아 있어요. 가장 큰 제곱수를 꺼내야 한 번에 끝나요.' }, label);
      SFX.play('cartBack');
      setTimeout(function () {
        /* 그 사이 정답 파편을 꺼내 채굴을 끝냈으면 건드리지 않는다 — 900ms 안에
           바로잡은 판에서 광차 이름표·완료 표시를 지워 버렸다 */
        if (!st.cards[cardIdx] || st.cards[cardIdx].mined) return;
        if (st.carts[cardIdx]) { st.carts[cardIdx].label = ''; st.carts[cardIdx].state = 'idle'; }
        if (st.cards[cardIdx]) st.cards[cardIdx].state = 'idle';
        st.shards.forEach(function (o) { if (o.state === 'fly') o.state = 'idle'; });
      }, 900);
      return;
    }
    /* 정답 */
    sh.state = 'fly'; sh.t = 0;
    st.cards[cardIdx].state = 'ok';
    st.cards[cardIdx].mined = true;
    st.cards[cardIdx].label = label;
    st.carts[cardIdx].label = label;
    st.carts[cardIdx].state = 'roll';
    st.carts[cardIdx].mined = true;
    st.carts[cardIdx].coef = coef;
    st.carts[cardIdx].rad = q;
    SFX.play('shardGrab');

    if (task.kind === 'mine') {
      roundWon();
      st.shards.forEach(function (o) { if (o !== sh) o.state = 'fade'; });
    } else {
      /* mine2: 남은 카드가 있으면 그쪽으로 시선 이동 */
      S.focus = cardIdx === 0 ? 1 : 0;
      syncPrompt();
      var doneAll = st.cards.every(function (c) { return c.mined; });
      if (doneAll) {
        feed('good', '채굴 완료', esc('두 광차를 이어 붙이세요 — 같은 근호끼리 계수를 ' + (task.op === '+' ? '더해요' : '빼요') + '.'));
      } else {
        toast('다음 카드를 드릴로 채굴하세요');
      }
      /* 남은 파편은 바로 흐려지게 해 다른 카드를 채굴하는 사이 잔여 파편을
         잘못 탭하지 않게 하고, 700ms 뒤 정리도 그 사이 새로 뜬 파편 목록을
         지우지 않도록 목록 참조를 확인한다(빠른 연속 채굴 시 다음 카드의
         파편이 곧바로 사라지던 문제). */
      st.shards.forEach(function (o) { if (o !== sh) o.state = 'fade'; });
      var shardArr = st.shards;
      setTimeout(function () { if (st.shards === shardArr) st.shards = []; }, 700);
    }
  }

  function couple(which) {
    var st = S.st, task = S.task;
    if (S.phase !== 'run') return;
    var a = st.carts[0], b = st.carts[1];
    if (!a || !b) return;
    if (!a.mined || !b.mined) {
      /* 근호 안 수끼리 계산하는 함정 */
      var n1 = st.cards[0].n, n2 = st.cards[1].n;
      var raw = task.op === '+' ? n1 + n2 : n1 - n2;
      S.shake = 1; S.flash = 0.9; S.flashCol = '#ef6f86';
      SFX.play('clank');
      wrongOutcome({ code: 'add-radicand', note: '근호 안 수끼리 ' + (task.op === '+' ? '더하면' : '빼면') + ' √' + n1 + ' ' + task.op + ' √' + n2 + ' = √' + raw + D.josa(raw, '이', '가') + ' 되어 버려요. 각각 a√b로 채굴한 뒤 계수만 ' + (task.op === '+' ? '더해요' : '빼요') + '.' }, '√' + raw);
      return;
    }
    if (a.rad !== b.rad) {
      SFX.play('cartBack');
      toast('근호가 달라요 — 광차를 이을 수 없어요');
      S.shake = 0.5;
      return;
    }
    var coef = task.op === '+' ? a.coef + b.coef : a.coef - b.coef;
    var label = D.radLabel(coef, a.rad);
    SFX.play('clank');
    a.state = 'couple'; b.state = 'couple';
    a.label = label;
    /* 잇는 260ms 사이에 '이 스테이지 다시'·'이 판 다시'로 판이 새로 시작되면 S가 새 객체가 된다 —
       그때 이 예약이 새 판의 첫 문항에 roundWon()을 걸어 정답 없이 통과·점수 200점이 됐다.
       시작할 때의 S와 같은지 비교해 새 판·종료된 판에는 아무 일도 하지 않는다 */
    var coupleS = S;
    setTimeout(function () {
      if (!S || S !== coupleS || S.phase !== 'run') return;
      var finish = function () {
        if (!S || S !== coupleS || S.phase !== 'run') return;
        a.state = 'roll';
        b.state = 'gone';
        b.label = '';
        /* 잇는 260ms 사이에 화면을 돌려 실행 객체가 새로 만들어졌으면 새 광차에도 반영한다 */
        if (S.st && S.st.carts && S.st.carts[0] && S.st.carts[0] !== a) {
          S.st.carts[0].state = 'roll'; S.st.carts[0].label = a.label;
          S.st.carts[1].state = 'gone'; S.st.carts[1].label = '';
        }
        roundWon();
      };
      /* 잇는 260ms 사이에 일시정지를 눌러도 멈춘 판의 점수가 오르지 않게 — 재개할 때 마무리한다 */
      if (S.paused) pauseQ.push(finish); else finish();
    }, 260);
  }

  /* ------------------------------------------------------------- ⑤ 밸브 */
  function turnValve() {
    var st = S.st, V = st.valve, task = S.task;
    if (S.phase !== 'run') return;
    if (V.spraying > 0) return;
    if (st.cards[0].sprayed) { toast('이미 √를 뿌렸어요 — 정리 레버로 약분하세요'); return; }
    V.spraying = 0.75;
    V.turnTo = V.turn + Math.PI * 2;
    SFX.play('valve');
  }

  function sprayLabel(task) {
    return (task.num === 1 ? '' : task.num) + '√' + task.rad + '/' + task.rad;
  }

  function afterSpray() {
    /* 시간 초과로 정답 공개(reveal)에 들어간 뒤에는 뿌리기가 끝나도 판을 바꾸지
       않는다 — 정답 안내 피드백을 '유리화' 메시지로 덮어썼다 */
    if (S.phase !== 'run') return;
    var st = S.st, task = S.task, card = st.cards[0];
    card.sprayed = true;
    card.showExpr = sprayLabel(task);
    SFX.play('reduce');
    feed('good', '유리화', '분모·분자에 √' + task.rad + D.josa(task.rad, '을', '를') + ' 곱했어요 — 분모가 ' + task.rad + D.josa(task.rad, '으로', '로') + ' 바뀌었습니다.');
    if (!task.reduce) {
      card.showExpr = task.answer;
      card.reduced = true;
      toast('이미 정리됐어요 — 광차를 출하하세요');
    } else {
      toast('정리 레버로 약분하세요');
    }
    syncChips();
  }

  function doReduce() {
    var st = S.st, task = S.task, card = st.cards[0];
    if (S.phase !== 'run') return;
    if (!card.sprayed) { toast('먼저 밸브로 √를 뿌려야 해요'); return; }
    if (card.reduced) { toast('이미 약분했어요'); return; }
    if (!task.reduce) { toast('약분할 것이 없어요 — 출하하세요'); return; }
    card.reduced = true;
    card.showExpr = task.answer;
    SFX.play('lever');
    SFX.play('reduce');
    feed('good', '약분', esc(sprayLabel(task) + ' = ' + task.answer));
    syncChips();
  }

  function shipCart() {
    var st = S.st, task = S.task, card = st.cards[0];
    if (S.phase !== 'run') return;
    if (!card.sprayed) {
      wrongOutcome({ code: 'rationalize-miss', note: '분모에 √가 그대로 있어요. 밸브를 돌려 분모·분자에 √' + task.rad + D.josa(task.rad, '을', '를') + ' 곱하세요.' });
      SFX.play('cartBack');
      return;
    }
    if (task.reduce && !card.reduced) {
      wrongOutcome({ code: 'rationalize-miss', note: task.num + '√' + task.rad + '/' + task.rad + D.josa(task.rad, '은', '는') + ' 아직 약분할 수 있어요. 정리 레버를 내려 ' + task.answer + josaEnd(task.answer, '으로', '로') + ' 만드세요.' });
      SFX.play('cartBack');
      return;
    }
    st.carts[0].label = task.answer;
    st.carts[0].state = 'roll';
    card.state = 'ok';
    roundWon();
  }

  /* ---------------------------------------------------------------- 키보드 */
  function onKey(e) {
    var k = e.key;
    /* Enter·Space를 누르고 있으면(e.repeat) 다음 화면·다음 문항에 반복 키가 답으로 들어가지 않게 */
    if (e.repeat && (k === 'Enter' || k === ' ' || k === 'Spacebar')) { e.preventDefault(); return; }
    if (el.help.classList.contains('on')) {
      /* 도움말이 열려 있으면 Tab은 도움말 안에서만 돌고, Esc·Enter·Space는 닫기만 한다. 게임 키·뒤 버튼은 먹지 않는다.
         닫기 버튼에 포커스가 있을 때의 Enter·Space는 버튼 기본 클릭에 양보한다 */
      if (k === 'Tab') { trapTab(el.help, e); return; }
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
    if (k === 'Escape') {
      if (screen === 'play') togglePause();
      else if (screen === 'intro' || screen === 'records') { paintTitle(); show('title'); }
      e.preventDefault();
      return;
    }
    if (k === 'm' || k === 'M') { toggleSound(); return; }
    /* 일시정지 창이 열려 있으면 Tab은 창 안에서만 돈다. 포커스된 일시정지 버튼의 Enter·Space는 그 버튼에
       양보하고, 포커스가 버튼에 없을 때만 Enter·Space=계속하기. 예전에는 Tab이 HUD·도구 칩까지
       빠져나가 멈춘 판에서 칩이 눌리거나(밸브 돌리기·광차 잇기), Enter가 엉뚱한 곳을 눌렀다. */
    if (screen === 'play' && S && S.paused) {
      if (k === 'Tab') { trapTab(el.pause, e); return; }
      if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
        if (focusedControl(el.pause)) return;   /* 포커스된 창 안 버튼이 눌리게 양보 */
        e.preventDefault(); closePause();
      }
      return;
    }
    if (screen === 'title') {
      if (k === 'Enter') {
        var aeT = document.activeElement;
        if (aeT && aeT.closest && aeT.closest('#diff-pick')) {
          /* 난이도 칩에 포커스가 있을 때: 아직 안 고른 단계면 그 단계만 고르고, 이미 고른 단계면 출발 */
          var want = +(aeT.getAttribute('data-level') || el.diff_pick.getAttribute('data-level') || tier);
          if (want !== tier) { e.preventDefault(); setTier(want); return; }
        } else if (focusedControl()) {
          /* 모드 카드·사운드·도움말 등 포커스된 버튼은 그 버튼이 눌리게 양보 */
          return;
        }
        e.preventDefault(); el.btn_start.click();
      }
      return;
    }
    if (screen === 'intro') {
      /* 페이지 Enter가 인트로에서 멈추지 않게 — 채굴 시작 버튼. 포커스된 '← 나가기' 등 다른 버튼에는 양보 */
      if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
        if (focusedControl() && document.activeElement !== el.btn_intro_go) return;
        e.preventDefault();
        if (now() - navAt >= 320) el.btn_intro_go.click();
      }
      return;
    }
    /* 클리어 화면에서 키보드만으로 플레이하면 막혔다 — Enter·Space로 주 버튼(다음 스테이지/수업 리포트).
       포커스된 '수업 리포트'·'아케이드 홈' 버튼에는 양보한다 */
    if (screen === 'clear') {
      if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
        if (focusedControl() && document.activeElement !== el.btn_clear_next) return;
        e.preventDefault();
        if (now() - navAt >= 320) el.btn_clear_next.click();
      }
      return;
    }
    if (screen !== 'play' || !S) return;
    if (S.paused) return;
    /* 플레이 중 HUD 버튼(일시정지·홈 등)에 포커스가 있을 때 Enter/Space는 기본 클릭에 양보한다 */
    if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
      var hudF = document.activeElement;
      if (hudF && hudF.closest && hudF.closest('.hud')) return;
    }
    /* 시작 배너 준비 유예 중에는 게임 키를 받지 않는다 — 배너를 읽기 전에 오답·시간 손해를 보지 않게 */
    if (inStartGrace()) {
      var gk = (typeof k === 'string') ? k.toLowerCase() : '';
      if (gk === 'enter' || gk === ' ' || gk === 'spacebar' || gk === 'arrowleft' || gk === 'arrowright' ||
          gk === 'arrowup' || gk === 'arrowdown' || gk === 'r' || gk === 'd' || (k >= '1' && k <= '9')) {
        e.preventDefault();
      }
      return;
    }

    /* Enter·Space 연타 가드 — 화면이 바뀌거나 새 문항이 빈 직후의 연타는
       다음 화면·다음 문항의 버튼이나 답을 그냥 넘지 못하게 */
    if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
      if (now() - navAt < 420 || now() - taskAt < 260) { e.preventDefault(); return; }
    }

    var task = S.task, st = S.st;
    if (!task) return;
    /* 정답 공개·출하 연출 중에는 게임 키를 받지 않는다 — 빈 카드 선택·수직선 이동으로 소리나 상태가 바뀌지 않게 */
    if (S.phase !== 'run') {
      if (k === 'Enter' || k === ' ' || k === 'Spacebar') e.preventDefault();
      return;
    }

    if (task.kind === 'root') {
      if (k >= '1' && k <= '9') { var i = parseInt(k, 10) - 1; if (st.plates[i]) pickPlate(i); e.preventDefault(); }
      return;
    }
    if (task.kind === 'line') {
      var L = st.line;
      if (k === 'ArrowLeft') { moveLine(L.tokenX - 10 * view.u); e.preventDefault(); }
      else if (k === 'ArrowRight') { moveLine(L.tokenX + 10 * view.u); e.preventDefault(); }
      else if (k === 'Enter' || k === ' ') { commitLine(); e.preventDefault(); }
      return;
    }
    if (task.kind === 'bin') {
      if (k >= '1' && k <= '4') {
        var idx = parseInt(k, 10) - 1;
        var it = st.items[idx];
        if (it && it.state !== 'done') {
          st.items.forEach(function (o) { if (o.state === 'sel') o.state = 'idle'; });
          it.state = 'sel';
          SFX.play('shardPop');
        }
        e.preventDefault();
      } else if (k === 'ArrowLeft' || k === 'ArrowRight') {
        var sel = st.items.filter(function (o) { return o.state === 'sel'; })[0];
        if (sel) placeItem(sel, k === 'ArrowLeft' ? 'rat' : 'irr');
        e.preventDefault();
      }
      return;
    }
    if (task.kind === 'shoot') {
      if (k >= '1' && k <= '5') {
        var ti = parseInt(k, 10) - 1;
        var tg = st.targets[ti];
        if (tg && tg.state === 'idle') { st.aim.x = tg.x; st.aim.y = tg.y; fireAt(tg.x, tg.y); }
        e.preventDefault();
      } else if (k === 'Enter' || k === ' ') { fireAt(st.aim.x, st.aim.y); e.preventDefault(); }
      else if (k === 'ArrowLeft') { st.aim.x = clamp(st.aim.x - 12, 0, view.w); e.preventDefault(); }
      else if (k === 'ArrowRight') { st.aim.x = clamp(st.aim.x + 12, 0, view.w); e.preventDefault(); }
      else if (k === 'ArrowUp') { st.aim.y = clamp(st.aim.y - 12, 0, view.h); e.preventDefault(); }
      else if (k === 'ArrowDown') { st.aim.y = clamp(st.aim.y + 12, 0, view.h); e.preventDefault(); }
      return;
    }
    if (task.kind === 'mine') {
      if (k === ' ' || k === 'Spacebar') {
        if (!st.cards[0].mined && st.shards.length === 0) startDrill(0);
        e.preventDefault();
      } else if (k >= '1' && k <= '6') {
        var si = parseInt(k, 10) - 1;
        if (st.shards[si]) pickShard(si);
        e.preventDefault();
      }
      return;
    }
    if (task.kind === 'mine2') {
      if (k === ' ' || k === 'Spacebar') {
        var ci = st.cards[0].mined ? (st.cards[1].mined ? -1 : 1) : 0;
        if (ci >= 0) { S.focus = ci; startDrill(ci); }
        e.preventDefault();
      } else if (k === 'Tab' || k === 'ArrowLeft' || k === 'ArrowRight') {
        e.preventDefault();
      } else if (k >= '1' && k <= '6') {
        var s2i = parseInt(k, 10) - 1;
        if (st.shards[s2i]) pickShard(s2i);
        e.preventDefault();
      } else if (k === 'Enter') {
        if (st.cards.every(function (c) { return c.mined; })) couple(0); else couple(0);
        e.preventDefault();
      }
      return;
    }
    if (task.kind === 'valve') {
      if (k === 'r' || k === 'R') { turnValve(); e.preventDefault(); }
      else if (k === 'd' || k === 'D') { doReduce(); e.preventDefault(); }
      else if (k === 'Enter' || k === ' ') { shipCart(); e.preventDefault(); }
      return;
    }
  }

  /* ---------------------------------------------------------------- 갱신 */
  function update(dt) {
    if (!S) return;
    if (S.paused) return;   /* 일시정지 중에는 S.t도 멈춘다 — 무한 채굴 버틴 시간·속도 상승이 흐르지 않게 */
    S.t += dt;
    if (S.banT > 0) S.banT = Math.max(0, S.banT - dt);   /* 시작 배너 준비 유예 끝 */

    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 2.6);
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 3.2);
    if (S.feverT > 0) {
      S.feverT -= dt;
      if (S.feverT <= 0) { document.body.classList.remove('fever'); S.feverT = 0; }
    }
    S.cardIn = Math.min(1, S.cardIn + dt * 3.4);

    /* 파티클 */
    for (var i = S.particles.length - 1; i >= 0; i--) {
      var p = S.particles[i];
      p.life -= dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += 240 * dt;
      if (p.life <= 0) S.particles.splice(i, 1);
    }
    for (var j = S.texts.length - 1; j >= 0; j--) {
      var tx = S.texts[j];
      tx.life -= dt; tx.y -= 26 * dt;
      if (tx.life <= 0) S.texts.splice(j, 1);
    }

    var st = S.st, task = S.task;
    if (!task || !st) return;

    /* 카드 등장 */
    if (st.cards) st.cards.forEach(function (c) { if (c.hold > 0 && !c.mined && c.state === 'idle') c.hold = Math.max(0, c.hold - dt * 0.6); });
    if (st.plates) st.plates.forEach(function (p) {
      if (p.state === 'flying') p.flyT = Math.min(1, p.flyT + dt * 2.2);
      if (p.shake > 0) p.shake = Math.max(0, p.shake - dt * 2.2);
    });

    /* 드릴 */
    if (S.drillT > 0 && S.phase === 'run') {
      S.drillT -= dt;
      if (S.drillT <= 0) { S.drillT = 0; popShards(S.drillCard || 0); }
    }

    if (task.kind === 'shoot') {
      st.targets.forEach(function (t) {
        t.t = (t.t || 0) + dt;
        if (t.state === 'idle') {
          t.dy = Math.sin(S.t * 1.4 + t.ph) * t.amp;
          t.dx = Math.cos(S.t * 1.1 + t.ph) * t.amp * 0.7;
        } else if (t.state === 'bad') {
          /* t.t는 위에서 이미 dt만큼 늘었다 — 여기서 또 늘리면 연출이 절반 속도로 끝났다 */
          if (t.t > 0.75) { t.state = 'idle'; t.t = 0; }
        }
      });
      for (var s = S.shots.length - 1; s >= 0; s--) {
        var sh = S.shots[s];
        sh.t += dt;
        if (sh.t >= sh.dur) {
          if (sh.target) resolveShot(sh.target);
          S.shots.splice(s, 1);
        }
      }
    }

    if (task.kind === 'valve') {
      var V = st.valve;
      if (S.phase === 'run' && V.spraying > 0) {
        V.spraying -= dt;
        V.turn += (V.turnTo - V.turn) * Math.min(1, dt * 8);
        if (Math.random() < 0.7) {
          S.particles.push({
            x: st.cards[0].x + (Math.random() - 0.5) * 40, y: st.cards[0].y + (Math.random() - 0.5) * 30,
            vx: (Math.random() - 0.5) * 60, vy: -40 - Math.random() * 60,
            life: 0.6, r: 2 + Math.random() * 2, col: 'rgba(120,200,255,.95)'
          });
        }
        if (V.spraying <= 0) { V.spraying = 0; afterSpray(); }
      }
    }

    if (task.kind === 'bin') {
      st.items.forEach(function (it) {
        if (it.state === 'flying') {
          it.flyT += dt * 3.2;
          if (it.flyT >= 1) { it.state = 'done'; }
        }
      });
    }

    /* 타이머 */
    if (mode === 'timeattack') {
      if (S.graceT > 0) S.graceT = Math.max(0, S.graceT - dt);   /* 배너·첫 문제를 읽는 동안 60초 고정 */
      else {
        S.clock = Math.max(0, S.clock - dt * 1000);
        if (S.clock <= 0) { endRun('time'); return; }
      }
    }
    if (S.phase === 'run') {
      if (mode !== 'timeattack') {
        /* 시작 배너가 떠 있는 동안에는 첫 문항의 제한 시간을 흘리지 않는다 —
           배너를 읽는 1.9초가 그대로 손해가 되던 것 */
        if (!(S.banT > 0)) {
          S.leftMs -= dt * 1000;
          if (S.leftMs <= 0) { S.leftMs = 0; timeout(); }
        }
      }
    } else if (S.phase === 'ship') {
      S.shipT += dt;
      if (S.shipT > 1.05) advance();
    } else if (S.phase === 'reveal') {
      S.revealT += dt;
      if (S.revealT > 1.9) advance();
    }
    syncTimerLight();
  }

  var hudAcc = 0;
  function syncTimerLight() {
    if (!el.timerfill) return;
    var frac;
    if (mode === 'timeattack') frac = S.clock / 60000;
    else frac = S.limitMs ? S.leftMs / S.limitMs : 1;
    frac = clamp(frac, 0, 1);
    el.timerfill.style.transform = 'scaleX(' + frac.toFixed(3) + ')';
    if (S.phase !== 'run') el.timerfill.classList.remove('low');
    else el.timerfill.classList.toggle('low', frac < 0.28);
    hudAcc += 1;
    if (hudAcc % 6 === 0) {
      if (el.hud_time) {
        if (mode === 'timeattack') {
          el.hud_time.classList.add('on');
          el.hud_time.textContent = Math.ceil(S.clock / 1000) + '초';
          el.hud_time.classList.toggle('hot', S.clock < 11000);
        } else {
          el.hud_time.classList.remove('on');
        }
      }
      if (el.res_combo) el.res_combo.textContent = String(S.combo);
      if (el.hud_score) el.hud_score.textContent = String(S.score);
      var spTime = document.getElementById('sp-time');
      if (spTime) spTime.innerHTML = (mode === 'timeattack' ? Math.ceil(S.clock / 1000) : Math.floor(S.t)) + '<small>초</small>';
      syncSideRun();
    }
  }

  /* ---------------------------------------------------------------- 그리기 */
  function render() {
    var w = view.w, h = view.h, u = view.u;
    ctx.clearRect(0, 0, w, h);
    if (bgCanvas) ctx.drawImage(bgCanvas, 0, 0, w, h);

    if (!S || !S.task) return;
    var st = S.st, task = S.task;
    var sx = 0, sy = 0;
    if (S.shake > 0) {
      sx = (Math.random() - 0.5) * 9 * S.shake * u;
      sy = (Math.random() - 0.5) * 9 * S.shake * u;
    }
    ctx.save();
    ctx.translate(sx, sy);

    /* 벨트 */
    A.belt(ctx, B.belt.x, B.belt.y, B.belt.w, B.belt.h, S.t, 46);

    /* 보스 실드 */
    if (S.boss) drawBoss();

    /* 카드 → 드릴 → 파편 순으로 그린다 — 파편이 뜬 뒤에는 드릴이 물러나 있고,
       파편이 드릴에 가리지 않으면서 탭 판정(파편 먼저)과도 순서가 같다 */
    if (task.kind === 'root') drawRoot();
    else if (task.kind === 'line') drawLine();
    else if (task.kind === 'bin') drawBin();
    else if (task.kind === 'shoot') drawShoot();
    else if (task.kind === 'mine') drawMine();
    else if (task.kind === 'mine2') drawMine2();
    else if (task.kind === 'valve') drawValve();


    /* 파티클 */
    S.particles.forEach(function (p) {
      A.spark(ctx, p.x, p.y, p.r, p.col, clamp(p.life * 1.6, 0, 1));
    });
    /* 점수 텍스트 */
    S.texts.forEach(function (t) {
      ctx.save();
      ctx.globalAlpha = clamp(t.life * 1.4, 0, 1);
      ctx.fillStyle = t.col;
      ctx.font = '900 ' + (t.size || 15) + 'px "Pretendard","Noto Sans KR",system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t.txt, t.x, t.y);
      ctx.restore();
    });

    /* 정답 공개 */
    if (S.phase === 'reveal' && task.answer) {
      var a = clamp(S.revealT * 1.6, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      var bw = Math.min(w * 0.82, 300 * u), bh = 46 * u;
      ctx.fillStyle = 'rgba(255,255,255,.95)';
      A.rr(ctx, w / 2 - bw / 2, h * 0.135, bw, bh, 14 * u); ctx.fill();
      ctx.strokeStyle = '#7fd9c2'; ctx.lineWidth = 2;
      A.rr(ctx, w / 2 - bw / 2, h * 0.135, bw, bh, 14 * u); ctx.stroke();
      ctx.fillStyle = C_dark; ctx.font = '800 ' + (11 * u) + 'px "Pretendard","Noto Sans KR",system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('정답', w / 2, h * 0.135 + 15 * u);
      A.math(ctx, task.answer, w / 2, h * 0.135 + 26 * u, Math.min(22 * u, bh * 0.52), '#22314a', 900, 'center');
      ctx.restore();
    }

    ctx.restore();

    /* 피버 테두리 */
    if (S.feverT > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,197,61,' + (0.35 + 0.2 * Math.sin(S.t * 8)) + ')';
      ctx.lineWidth = 6;
      A.rr(ctx, 3, 3, w - 6, h - 6, 16);
      ctx.stroke();
      ctx.restore();
    }
    if (S.flash > 0) {
      ctx.save();
      ctx.globalAlpha = S.flash * 0.35;
      ctx.fillStyle = S.flashCol;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }
  var C_dark = '#4f6484';

  function cardX(c) {
    /* 등장: 오른쪽에서 작업대로 */
    var ent = 1 - S.cardIn;
    return c.x + ent * view.w * 0.55;
  }

  function drawRoot() {
    var st = S.st, task = S.task, u = view.u;
    var c = st.cards[0];
    if (st.sign) A.sign(ctx, st.sign.x, st.sign.y, st.sign.w, st.sign.h, st.sign.text);
    A.card(ctx, cardX(c), c.y, c.w, c.h,
      S.phase === 'reveal' ? (task.answer || c.expr) : c.expr,
      { tag: '벨트 위 카드', stamp: c.state === 'ok' ? 'ok' : null, glow: c.state === 'ok' });
    var cart = st.carts[0];
    A.cart(ctx, cart.x, cart.y, cart.s, cart.label, { load: cart.state !== 'idle' });
    st.plates.forEach(function (p, i) {
      var py = p.y;
      if (p.state === 'bad' && p.shake > 0) py += Math.sin(S.t * 40) * 5 * p.shake;
      var sc = p.state === 'flying' ? 1 - Math.min(0.4, p.flyT * 1.1) : 1;
      var dy = p.state === 'flying' ? Math.min(1, p.flyT) * (st.carts[0].y - p.y - p.h / 2) : 0;
      A.card(ctx, p.x + p.w / 2, py + p.h / 2 + dy, p.w, p.h, p.label, {
        stroke: p.state === 'bad' ? '#ef6f86' : (p.state === 'flying' ? '#7fd9c2' : '#e6b96a'),
        color: p.state === 'bad' ? '#b8445c' : '#22314a',
        scale: sc,
        tag: null
      });
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,.94)';
      ctx.beginPath(); ctx.arc(p.x + 11 * u, p.y + 11 * u, 9 * u, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7d8da6';
      ctx.font = '900 ' + (10 * u) + 'px "Pretendard",system-ui,sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), p.x + 11 * u, p.y + 11.5 * u);
      ctx.restore();
    });
    if (S.phase === 'ship' && S.shipAnim) {
      S.shipAnim.t += 0.05;
      var t2 = Math.min(1, S.shipAnim.t);
      st.carts[0].x = view.w * 0.5 + t2 * view.w * 0.75;
    }
  }

  function drawLine() {
    var st = S.st, L = st.line, u = view.u, task = S.task;
    var c = st.cards[0];
    A.card(ctx, c.x, c.y, c.w, c.h, S.phase === 'reveal' ? task.answer : task.expr,
      { tag: '수직선에 놓을 수', glow: L.placed, stamp: L.placed ? 'ok' : null });
    A.numberLine(ctx, L.x0, L.x1, L.y, L.lo, L.hi, { fs: Math.max(11, 12 * u) });
    /* 고정된 기준 눈금(pin) — √2는 1.4, √5는 2.2처럼 문항마다 다르다 */
    var px = L.x0 + (L.x1 - L.x0) * (L.pin - L.lo) / (L.hi - L.lo);
    var pinSq = Math.round(L.pin * L.pin * 100) / 100;
    ctx.save();
    ctx.strokeStyle = '#ef6f86'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(px, L.y - 62 * u); ctx.lineTo(px, L.y + 10 * u); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ef6f86';
    ctx.beginPath(); ctx.arc(px, L.y, 5 * u, 0, Math.PI * 2); ctx.fill();
    ctx.font = '900 ' + (13 * u) + 'px "Pretendard","Noto Sans KR",system-ui,sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText(L.pin + '² = ' + pinSq, px, L.y - 66 * u);
    ctx.restore();
    /* 토큰 */
    var tx = L.tokenX, ty = L.y - 26 * u;
    ctx.save();
    ctx.shadowColor = 'rgba(60,40,20,.3)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
    ctx.fillStyle = L.placed ? '#eafff6' : '#fff6e2';
    A.rr(ctx, tx - 30 * u, ty - 18 * u, 60 * u, 34 * u, 13 * u); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = L.placed ? '#37c08a' : '#e6b96a'; ctx.lineWidth = 2.4;
    A.rr(ctx, tx - 30 * u, ty - 18 * u, 60 * u, 34 * u, 13 * u); ctx.stroke();
    A.math(ctx, task.expr, tx, ty - 1 * u, 16 * u, '#22314a', 900, 'center');
    /* 아래로 내려오는 지시선 */
    ctx.strokeStyle = L.placed ? '#37c08a' : 'rgba(125,141,166,.5)';
    ctx.lineWidth = 1.6; ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.moveTo(tx, ty + 18 * u); ctx.lineTo(tx, L.y - 6 * u); ctx.stroke();
    ctx.setLineDash([]);
    if (L.dragging) {
      ctx.fillStyle = '#4f6484';
      ctx.font = '800 ' + (12 * u) + 'px "Pretendard",system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(L.val.toFixed(2) + ' 자리', tx, L.y + 42 * u);
    }
    if (L.placed) {
      ctx.fillStyle = '#2f9e6f';
      ctx.font = '900 ' + (14 * u) + 'px "Pretendard","Noto Sans KR",system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(task.answer + ' — ' + L.pin + '의 오른쪽', view.w / 2, view.h * 0.70);
    }
    if (st.railY) A.rail(ctx, 0, view.w, st.railY, u);
    A.cart(ctx, st.carts[0].x, st.carts[0].y, st.carts[0].s, st.carts[0].label, { load: !!st.carts[0].label });
  }

  function drawBin() {
    var st = S.st, u = view.u;
    /* 칸 */
    st.bins.forEach(function (b) {
      var g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
      if (b.id === 'rat') { g.addColorStop(0, '#e8fbff'); g.addColorStop(1, '#c9eefd'); }
      else { g.addColorStop(0, '#f4f0ff'); g.addColorStop(1, '#ddd4ff'); }
      ctx.save();
      ctx.shadowColor = 'rgba(60,40,20,.18)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 5;
      ctx.fillStyle = g;
      A.rr(ctx, b.x, b.y, b.w, b.h, 16 * u); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = b.id === 'rat' ? '#7cc9ea' : '#a58cf5'; ctx.lineWidth = 2.4;
      A.rr(ctx, b.x, b.y, b.w, b.h, 16 * u); ctx.stroke();
      /* 깔때기 테두리 */
      ctx.fillStyle = b.id === 'rat' ? 'rgba(77,171,247,.20)' : 'rgba(143,124,240,.20)';
      A.rr(ctx, b.x + 6, b.y - 8 * u, b.w - 12, 14 * u, 7 * u); ctx.fill();
      ctx.fillStyle = b.id === 'rat' ? '#1668a8' : '#5a4bc4';
      ctx.font = '900 ' + (14 * u) + 'px "Pretendard","Noto Sans KR",system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h * 0.62);
      ctx.font = '700 ' + (9.5 * u) + 'px "Pretendard","Noto Sans KR",system-ui,sans-serif';
      ctx.fillStyle = b.id === 'rat' ? 'rgba(22,104,168,.75)' : 'rgba(90,75,196,.75)';
      ctx.fillText(b.id === 'rat' ? '분수로 쓸 수 있는 수' : '근호가 남는 수', b.x + b.w / 2, b.y + b.h * 0.80);
    });
    /* 카드 */
    st.items.forEach(function (it) {
      if (it.state === 'done') return;
      var sc = 1, al = 1;
      if (it.state === 'flying') {
        var f = Math.min(1, it.flyT);
        var b = st.bins.filter(function (x) { return x.id === it.flyBin; })[0];
        it.fx = it.fx === undefined ? it.x : it.fx;
        it.fy = it.fy === undefined ? it.y : it.fy;
        var tx = b.x + b.w / 2, ty = b.y + b.h / 2;
        it.ax = it.fx + (tx - it.fx) * f;
        it.ay = it.fy + (ty - it.fy) * f;
        sc = 1 - f * 0.6; al = 1 - f * 0.5;
      }
      var x = it.state === 'flying' ? it.ax : it.x;
      var y = it.state === 'flying' ? it.ay : it.y;
      if (it.state === 'flying') al = 1 - Math.min(0.85, it.flyT);
      ctx.save();
      if (al < 1) ctx.globalAlpha = Math.max(0.15, al);
      A.card(ctx, x, y, it.w, it.h, it.label, {
        scale: sc,
        stroke: it.state === 'sel' ? '#ffc53d' : (it.state === 'flying' ? '#7fd9c2' : '#e6b96a'),
        glow: it.state === 'sel'
      });
      ctx.restore();
    });
  }

  function drawShoot() {
    var st = S.st, u = view.u, task = S.task;
    /* 식 콘솔 */
    var co = st.console;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    A.rr(ctx, co.x - co.w / 2, co.y - co.h / 2, co.w, co.h, co.h * 0.4); ctx.fill();
    ctx.strokeStyle = '#e6b96a'; ctx.lineWidth = 2;
    A.rr(ctx, co.x - co.w / 2, co.y - co.h / 2, co.w, co.h, co.h * 0.4); ctx.stroke();
    A.math(ctx, task.expr, co.x, co.y, Math.min(co.h * 0.62, 20 * u), '#22314a', 900, 'center');
    ctx.restore();

    /* 표적 */
    st.targets.forEach(function (t) {
      var x = t.x + (t.dx || 0), y = t.y + (t.dy || 0);
      if (t.state === 'pop') {
        var f = Math.min(1, t.t / 0.45);
        ctx.save(); ctx.globalAlpha = 1 - f;
        A.capsule(ctx, x, y, t.r * (1 + f * 0.8), t.label, { ok: true, color: '#2f9e6f' });
        ctx.restore();
        return;
      }
      if (t.state === 'hit') {
        A.capsule(ctx, x, y, t.r * (1 + Math.sin(S.t * 30) * 0.05), t.label, {});
        return;
      }
      A.capsule(ctx, x, y, t.r, t.label, {
        bad: t.state === 'bad',
        color: t.state === 'bad' ? '#b8445c' : '#22314a'
      });
      /* 번호 */
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.beginPath(); ctx.arc(x + t.r * 0.85, y - t.r * 0.85, t.r * 0.30, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7d8da6';
      ctx.font = '900 ' + (t.r * 0.34) + 'px "Pretendard",system-ui,sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(st.targets.indexOf(t) + 1), x + t.r * 0.85, y - t.r * 0.82);
      ctx.restore();
    });

    /* 발사대 */
    var L = st.launcher;
    ctx.save();
    /* 받침 */
    ctx.fillStyle = '#8d5423';
    A.rr(ctx, L.x - 36 * u, L.y - 6 * u, 72 * u, 24 * u, 9 * u); ctx.fill();
    ctx.fillStyle = '#b97a3c';
    A.rr(ctx, L.x - 30 * u, L.y - 12 * u, 60 * u, 16 * u, 7 * u); ctx.fill();
    /* 포신 */
    var bg2 = ctx.createLinearGradient(L.x - 14 * u, 0, L.x + 14 * u, 0);
    bg2.addColorStop(0, '#6f7d90'); bg2.addColorStop(0.4, '#dfe9f5'); bg2.addColorStop(1, '#6f7d90');
    ctx.fillStyle = bg2;
    A.rr(ctx, L.x - 12 * u, L.y - 48 * u, 24 * u, 40 * u, 8 * u); ctx.fill();
    ctx.fillStyle = '#ffc53d';
    A.rr(ctx, L.x - 15 * u, L.y - 54 * u, 30 * u, 10 * u, 5 * u); ctx.fill();
    /* 조준 표시 */
    ctx.strokeStyle = 'rgba(239,111,134,.55)'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 5]);
    ctx.beginPath(); ctx.moveTo(L.x, L.y - 58 * u); ctx.lineTo(st.aim.x, st.aim.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    /* 탄 */
    S.shots.forEach(function (sh) {
      var f = Math.min(1, sh.t / sh.dur);
      var x = sh.x0 + (sh.x1 - sh.x0) * f, y = sh.y0 + (sh.y1 - sh.y0) * f;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,197,61,.7)'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sh.x0, sh.y0);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.fillStyle = '#fff3c9'; ctx.strokeStyle = '#e09a00'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 6 * u, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    });

    /* 조준 */
    A.crosshair(ctx, st.aim.x, st.aim.y, 17 * u, S.t);
  }

  function drawDrillGantry() {
    var st = S.st, u = view.u;
    var active = S.drillT > 0;
    var ci = S.drillCard || 0;
    var c = st.cards[ci] || st.cards[0];
    var cx = c ? c.x : view.w * 0.5;
    var top = view.h * 0.085;
    var hasShards = !!(st.shards && st.shards.length);
    var tip;
    if (active) tip = c ? c.y + 4 * u : top + 120;
    else if (hasShards) tip = view.h * 0.205;
    else tip = c ? c.y - c.h / 2 - 5 * u : top + 100;
    A.drill(ctx, cx, top, tip, Math.min(30 * u, view.w * 0.075), active ? S.t * 20 : S.t * 0.4, active);
  }

  function drawMine() {
    var st = S.st, task = S.task, u = view.u;
    var c = st.cards[0];
    if (st.railY) A.rail(ctx, 0, view.w, st.railY, u);
    var drilled = !!(st.shards && st.shards.length);
    A.card(ctx, cardX(c), c.y, c.w, c.h,
      S.phase === 'reveal' ? (task.answer || c.expr) : c.expr,
      { tag: c.mined ? '채굴 완료' : (drilled ? '제곱수를 고르세요' : '카드를 눌러 드릴'), stamp: c.state === 'ok' ? 'ok' : (c.state === 'bad' ? 'bad' : null), glow: c.state === 'ok' });
    drawDrillGantry();
    /* 파편 */
    st.shards.forEach(function (sh, i) {
      var y = sh.y, sc = 1, al = 1;
      if (sh.state === 'fly') {
        var f = Math.min(1, (S.t - sh.born) * 2);
        y = sh.y + (st.cards[0].y - sh.y) * f;
        sc = 1 - f * 0.5;
        al = 1 - f * 0.4;
      } else if (sh.state === 'crumble') {
        sc = 0.7; al = 0.5;
      } else if (sh.state === 'fade') {
        al = 0.35;
      }
      ctx.save();
      ctx.globalAlpha = al;
      A.shard(ctx, sh.x, y, sh.r * sc, sh.v, {
        bad: sh.state === 'crumble',
        rot: Math.sin(S.t * 2 + sh.x) * 0.07
      });
      ctx.restore();
      if (sh.state === 'idle') {
        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,.95)';
        ctx.beginPath(); ctx.arc(sh.x - sh.r * 0.52, sh.y - sh.r * 0.66, 6.5 * u, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(224,163,0,.5)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(sh.x - sh.r * 0.52, sh.y - sh.r * 0.66, 6.5 * u, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#a97500';
        ctx.font = '900 ' + (9.5 * u) + 'px "Pretendard",system-ui,sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(i + 1), sh.x - sh.r * 0.52, sh.y - sh.r * 0.645);
        ctx.restore();
      }
    });
    /* 광차 */
    var cart = st.carts[0];
    A.cart(ctx, cart.x, cart.y, cart.s, cart.label, { load: !!cart.label });
  }

  function drawMine2() {
    var st = S.st, task = S.task, u = view.u;
    if (st.railY) A.rail(ctx, 0, view.w, st.railY, u);
    st.cards.forEach(function (c, i) {
      var focus = (!c.mined && (i === S.focus || st.cards[0].mined));
      if (focus && st.shards.length === 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255,197,61,.85)'; ctx.lineWidth = 3;
        ctx.setLineDash([6, 5]); ctx.lineDashOffset = -S.t * 18;
        A.rr(ctx, c.x - c.w / 2 - 4, c.y - c.h / 2 - 4, c.w + 8, c.h + 8, 20);
        ctx.stroke();
        ctx.restore();
      }
      A.card(ctx, cardX(c), c.y, c.w, c.h,
        S.phase === 'reveal'
          ? (i === 0 ? (task.answer || '') : D.radLabel(D.simplify(c.n).coef, D.simplify(c.n).rad))
          : (c.label || c.expr),
        { tag: c.mined ? '채굴 완료' : '드릴로 채굴', stamp: c.state === 'ok' ? 'ok' : null, glow: c.state === 'ok' && !c.mined });
    });
    /* 광차 두 대 */
    st.carts.forEach(function (ct, i) {
      if (ct.state === 'gone') return;
      A.cart(ctx, ct.x, ct.y, ct.s, ct.label, { load: !!ct.label });
      if (ct.mined && ct.state === 'idle') {
        ctx.save();
        ctx.strokeStyle = 'rgba(255,197,61,.9)'; ctx.lineWidth = 2.5;
        ctx.setLineDash([5, 5]); ctx.lineDashOffset = -S.t * 22;
        A.rr(ctx, ct.x - ct.s * 1.15, ct.y - ct.s * 0.8, ct.s * 2.3, ct.s * 1.65, 12);
        ctx.stroke();
        ctx.restore();
      }
    });
    /* 잇기 안내 */
    if (st.carts.every(function (c) { return c.mined; })) {
      var mid1 = st.carts[0].x + st.carts[0].s * 1.15, mid2 = st.carts[1].x - st.carts[1].s * 1.15;
      var ay = st.carts[0].y;
      ctx.save();
      ctx.strokeStyle = '#37c08a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(mid1 + 4, ay); ctx.lineTo(mid2 - 10, ay); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mid2 - 14, ay - 6); ctx.lineTo(mid2 - 4, ay); ctx.lineTo(mid2 - 14, ay + 6);
      ctx.stroke();
      var bw = Math.min(view.w * 0.72, 250 * u);
      ctx.fillStyle = 'rgba(255,255,255,.95)';
      A.rr(ctx, view.w / 2 - bw / 2, view.h * 0.615, bw, 28 * u, 12 * u); ctx.fill();
      ctx.strokeStyle = '#7fd9c2'; ctx.lineWidth = 2;
      A.rr(ctx, view.w / 2 - bw / 2, view.h * 0.615, bw, 28 * u, 12 * u); ctx.stroke();
      ctx.fillStyle = '#1f7a3d';
      ctx.font = '900 ' + (11 * u) + 'px "Pretendard","Noto Sans KR",system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('같은 근호 — 광차를 이어 붙이세요', view.w / 2, view.h * 0.615 + 19 * u);
      ctx.restore();
    }
    /* 드릴 (파편은 그 위에 그린다) */
    drawDrillGantry();
    /* 파편 */
    st.shards.forEach(function (sh) {
      var f = sh.state === 'fly' ? Math.min(1, (S.t - sh.born) * 2) : 0;
      var cy = st.cards[sh.card || 0] ? st.cards[sh.card || 0].y : sh.y;
      A.shard(ctx, sh.x, sh.y + (cy - sh.y) * f, sh.r, sh.v, { rot: Math.sin(S.t * 2 + sh.x) * 0.07 });
    });
  }

  function drawValve() {
    var st = S.st, task = S.task, u = view.u, card = st.cards[0], V = st.valve, P = st.pipe;
    if (st.railY) A.rail(ctx, 0, view.w, st.railY, u);
    /* 파이프 + 압력계 */
    ctx.save();
    var pg = ctx.createLinearGradient(P.x - 14 * u, 0, P.x + 14 * u, 0);
    pg.addColorStop(0, '#7f8ea3'); pg.addColorStop(0.35, '#e2ecf7'); pg.addColorStop(0.7, '#a9b9cb'); pg.addColorStop(1, '#5f6d80');
    ctx.fillStyle = pg;
    A.rr(ctx, P.x - 13 * u, P.top, 26 * u, P.bottom - P.top, 12 * u); ctx.fill();
    ctx.strokeStyle = 'rgba(90,105,125,.35)'; ctx.lineWidth = 1.4;
    A.rr(ctx, P.x - 13 * u, P.top, 26 * u, P.bottom - P.top, 12 * u); ctx.stroke();
    /* 압력계 */
    var G = P.gauge;
    ctx.fillStyle = '#fffdf6';
    ctx.beginPath(); ctx.arc(G.x, G.y, G.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c2823f'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(G.x, G.y, G.r, 0, Math.PI * 2); ctx.stroke();
    var danger = !card.sprayed;
    ctx.strokeStyle = danger ? '#ef6f86' : '#37c08a'; ctx.lineWidth = 2.2;
    var ang = danger ? -0.9 + Math.sin(S.t * 4) * 0.08 : 0.7;
    ctx.beginPath(); ctx.moveTo(G.x, G.y); ctx.lineTo(G.x + Math.cos(ang + Math.PI) * G.r * 0.7, G.y + Math.sin(ang + Math.PI) * G.r * 0.7); ctx.stroke();
    ctx.fillStyle = '#7d8da6'; ctx.font = '800 ' + (8 * u) + 'px "Pretendard",system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('분모 √', G.x, G.y + G.r + 9 * u);
    ctx.restore();

    A.card(ctx, cardX(card), card.y, card.w, card.h, card.showExpr,
      { tag: card.sprayed ? (card.reduced ? '정리 완료' : '분모가 정수') : '분모에 √ 있음', stamp: card.state === 'ok' ? 'ok' : null });
    A.valve(ctx, V.x, V.y, V.s, V.turn, !card.sprayed || (task.reduce && !card.reduced));
    /* 물방울은 분모에 √가 남아 있는 동안만 샌다 — √를 뿌린 뒤에는 멈춘다 */
    if (!card.sprayed) {
      ctx.save();
      ctx.fillStyle = 'rgba(120,200,255,.8)';
      for (var i = 0; i < 3; i++) {
        var dy = ((S.t * 70 + i * 24) % 56);
        ctx.beginPath();
        ctx.ellipse(V.x + V.s * 0.95, V.y + V.s * 0.8 + dy, 2.6 * u, 4.4 * u, 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (V.spraying > 0) {
      ctx.save();
      ctx.fillStyle = '#1668a8';
      ctx.font = '900 ' + (12 * u) + 'px "Pretendard","Noto Sans KR",system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('√' + task.rad + '를 위아래에 뿌리는 중…', view.w / 2, view.h * 0.645);
      ctx.restore();
    }
    /* 정리 레버 */
    var lv = st.lever;
    var on = card.sprayed && !card.reduced && task.reduce;
    ctx.save();
    ctx.shadowColor = on ? 'rgba(224,163,0,.4)' : 'transparent'; ctx.shadowBlur = on ? 14 : 0;
    ctx.fillStyle = on ? '#fff3c9' : 'rgba(255,255,255,.66)';
    A.rr(ctx, lv.x - lv.w / 2, lv.y - lv.h / 2, lv.w, lv.h, lv.h / 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = on ? '#e0a300' : 'rgba(125,141,166,.5)'; ctx.lineWidth = 2;
    A.rr(ctx, lv.x - lv.w / 2, lv.y - lv.h / 2, lv.w, lv.h, lv.h / 2); ctx.stroke();
    ctx.fillStyle = on ? '#8a6100' : '#9aa8bd';
    ctx.font = '900 ' + (12 * u) + 'px "Pretendard","Noto Sans KR",system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('정리 레버 · 약분', lv.x, lv.y + 4.5 * u);
    var cart = st.carts[0];
    A.cart(ctx, cart.x, cart.y, cart.s, cart.label, { load: !!cart.label });
  }

  function drawBoss() {
    var w = view.w, h = view.h, u = view.u;
    var bw = Math.min(w * 0.62, 230 * u), bh = 26 * u;
    var x = w / 2 - bw / 2, y = h * 0.045;
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    A.rr(ctx, x, y, bw, bh, bh / 2); ctx.fill();
    ctx.strokeStyle = '#e0a300'; ctx.lineWidth = 2;
    A.rr(ctx, x, y, bw, bh, bh / 2); ctx.stroke();
    ctx.fillStyle = '#8a6100';
    ctx.font = '900 ' + (10 * u) + 'px "Pretendard","Noto Sans KR",system-ui,sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('유리화 밸브 · 보스', x + 10 * u, y + bh / 2);
    for (var i = 0; i < S.boss.max; i++) {
      var px = x + bw - 14 * u - i * 18 * u;
      ctx.beginPath();
      ctx.fillStyle = i < S.boss.hp ? '#ffc53d' : '#dfe8f2';
      ctx.arc(px, y + bh / 2, 6 * u, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ---------------------------------------------------------------- HUD 등 */
  function syncHud() {
    if (!S) return;
    if (el.hud_badge) el.hud_badge.textContent = stageBadge();
    if (el.hud_name) el.hud_name.textContent = stageName();
    if (el.hud_lv) {
      el.hud_lv.textContent = tierInfo().name;
      el.hud_lv.title = tierInfo().name + ' · ' + tierInfo().tag + ' — ' + tierInfo().note;
      el.hud_lv.className = 'hud-lv lv' + tier;
    }
    if (el.res_solved) {
      el.res_solved.textContent = mode === 'campaign'
        ? S.solved + '/' + (S.rounds ? S.rounds.length : 0)
        : String(S.solved);
    }
    if (el.res_combo) el.res_combo.textContent = String(S.combo);
    if (el.hud_score) el.hud_score.textContent = String(S.score);
    if (el.hud_dots) {
      el.hud_dots.innerHTML = (mode === 'campaign' && S.rounds ? S.rounds : []).map(function (r, i) {
        return '<span class="pdot' + (i < S.roundIdx ? ' done' : (i === S.roundIdx ? ' on' : '')) + '"></span>';
      }).join('');
    }
    if (el.hud_energy) {
      if (mode === 'timeattack') el.hud_energy.innerHTML = '';
      else {
        var out = '';
        for (var i = 0; i < S.maxEnergy; i++) out += '<span class="h' + (i < S.energy ? '' : ' off') + '">◆</span>';
        el.hud_energy.innerHTML = out;
      }
    }
    if (el.pill_combo) el.pill_combo.classList.toggle('bump', S.combo > 0);
  }

  function syncSide() {
    if (!S) return;
    var st = curStage();
    if (el.side_guide_stage) el.side_guide_stage.textContent = stageBadge() + ' ' + stageName();
    if (el.side_guide) {
      var g = (mode === 'campaign' && st.guide) ? st.guide : ['카드를 읽고', '도구를 움직이고', '광차를 출하'];
      el.side_guide.innerHTML = g.map(function (t, i) {
        return '<div class="pk-f' + (i === 0 ? ' cur' : '') + '"><b>' + esc(t) + '</b></div>';
      }).join('');
    }
    if (el.side_progress) {
      var total = stageList().length;
      var cur = mode === 'campaign' ? S.stageIdx : 0;
      if (mode === 'campaign') {
        el.side_progress.innerHTML =
          '<div class="pk-prog-top"><b>' + stageBadge() + '</b><span>' + esc(curStage().name) + '</span></div>' +
          '<div class="pk-dots">' + stageList().map(function (s, i) {
            return '<i class="' + (i < cur ? 'done' : (i === cur ? 'on' : '')) + '"></i>';
          }).join('') + '</div>' +
          '<div class="pk-stat"><span>스테이지</span><b>' + (cur + 1) + '<small>/' + total + '</small></b></div>' +
          '<div class="pk-stat"><span>출하한 광차</span><b>' + S.solved + '</b></div>';
      } else {
        /* 타임어택·무한·챌린지에서는 수업 모드의 스테이지 진행 바를 보여 주지 않는다 */
        el.side_progress.innerHTML =
          '<div class="pk-prog-top"><b>' + stageBadge() + '</b><span>' + esc(stageName()) + '</span></div>' +
          (mode === 'timeattack' ? '<div class="pk-stat"><span>남은 시간</span><b id="sp-time">' + Math.ceil(S.clock / 1000) + '<small>초</small></b></div>' : '') +
          (mode === 'endless' ? '<div class="pk-stat"><span>버틴 시간</span><b id="sp-time">' + Math.floor(S.t) + '<small>초</small></b></div>' : '') +
          (mode === 'challenge' ? '<div class="pk-stat"><span>도전 문항</span><b>' + Math.min(S.rounds.length, 5) + '<small>/5</small></b></div>' : '') +
          '<div class="pk-stat"><span>출하한 광차</span><b>' + S.solved + '</b></div>';
      }
    }
    if (el.side_concept) {
      var kindCpt = {
        root: '√a는 양의 제곱근 하나, a의 제곱근은 ± 두 개',
        line: '근호는 제곱해서 비교한다 — 제곱이 크면 그 수가 크다',
        bin: '유리수·무리수를 가르고, 근호를 벗기면 정수인지 본다',
        shoot: '√a×√b=√(ab), 나눗셈도 근호 안에서',
        mine: '근호 안 가장 큰 제곱수를 꺼내 a√b로 정리한다',
        mine2: '근호 안 가장 큰 제곱수를 꺼내고, 같은 근호끼리 계수를 더한다',
        valve: '분모의 √를 지우고, 같은 근호끼리만 합친다'
      }[S.task ? S.task.kind : 'root'];
      var cpt = mode === 'campaign' ? curStage().concept : (kindCpt || curStage().concept);
      var kindHint = {
        root: '양의 제곱근 √a와 a의 제곱근 ±을 구분해요',
        line: '제곱해서 비교하면 어느 쪽이 큰지 보여요',
        bin: '근호를 벗겨 정수가 되면 유리수예요',
        shoot: '곱하면 근호 안끼리 곱하고 남은 제곱수는 정리해요',
        mine: '가장 큰 제곱수를 꺼내야 한 번에 끝나요',
        mine2: '같은 근호가 된 광차끼리만 계수를 더하고 빼요',
        valve: '분모·분자에 같은 √를 곱하고 약분까지 해야 끝이에요'
      };
      var k2 = S.task ? S.task.kind : 'root';
      /* 문항을 푸는 중(run)에는 그 문항의 풀이(good)를 띄우지 않는다 — 전에는 개념 카드에
         '√9 = 3 — …'처럼 현재 문항의 정답이 그대로 보였다. 출하·정답 공개 뒤에만 보여 준다 */
      var conceptLine = (S.phase && S.phase !== 'run' && S.task && S.task.good)
        ? S.task.good : (kindHint[k2] || curStage().guide[0]);
      el.side_concept.innerHTML =
        '<div class="pk-f cur"><b>' + esc(cpt) + '</b></div>' +
        '<div class="pk-f"><b>' + esc(conceptLine) + '</b></div>';
    }
    if (el.side_codes) {
      var keys = Object.keys(run && run.misses ? run.misses : {}).sort(function (a, b) { return run.misses[b] - run.misses[a]; }).slice(0, 3);
      el.side_codes.innerHTML = keys.length
        ? keys.map(function (k) {
          var c = D.codes[k] || { label: k };
          return '<div class="pk-f"><b>' + esc(c.label) + '</b><em>' + run.misses[k] + '회</em></div>';
        }).join('')
        : '<div class="pk-f"><b>아직 걸린 함정이 없어요</b></div>';
    }
    syncSideRun();
    syncSideKeys();
  }

  function syncSideRun() {
    if (!S || !el.side_run) return;
    /* R8: 사이드 패널도 리포트·클리어 카드와 같은 판(run) 전체 기준 — 이번 스테이지만의 값이면
       앞 스테이지에서 틀린 뒤 다음 스테이지에서 100%로 보이는 등 서로 어긋났다(정답률·최고 콤보 모두) */
    var acc = (run && run.attempts) ? run.correct / run.attempts : 1;
    el.side_run.innerHTML =
      '<div class="pk-stat"><span>점수</span><b>' + S.score + '</b></div>' +
      '<div class="pk-stat"><span>최고 콤보</span><b>' + comboBest() + '<small>연속</small></b></div>' +
      '<div class="pk-stat"><span>정답률</span><b>' + Math.round(acc * 100) + '<small>%</small></b></div>' +
      '<div class="pk-stat"><span>남은 드릴</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
  }

  function syncSideKeys() {
    if (!S || !el.side_keys) return;
    var k = S.task ? S.task.kind : 'root';
    var rows = {
      root: [['1~4', '값 카드 선택'], ['Esc', '일시정지']],
      line: [['← →', '수직선 이동'], ['Enter', '놓기'], ['Esc', '일시정지']],
      bin: [['1~4', '카드 선택'], ['← →', '유리수·무리수'], ['Esc', '일시정지']],
      shoot: [['탭', '조준·발사'], ['1~4', '캡슐 직접'], ['Esc', '일시정지']],
      mine: [['카드 탭', '드릴 (Space)'], ['1~5', '제곱수 선택'], ['Esc', '일시정지']],
      mine2: [['Space', '드릴'], ['1~5', '제곱수 선택'], ['Enter', '광차 잇기']],
      valve: [['R', '밸브 돌리기'], ['D', '정리·약분'], ['Enter', '광차 출하']]
    }[k] || [];
    el.side_keys.innerHTML = rows.map(function (r) {
      return '<div class="pk-key"><kbd>' + esc(r[0]) + '</kbd><span>' + esc(r[1]) + '</span></div>';
    }).join('');
    if (el.side_note) {
      var notes = {
        root: '근호는 <b>양의 제곱근 하나</b>예요. ±는 "제곱근"을 물을 때만 붙어요.',
        line: '제곱해서 비교해 보세요 — 제곱이 큰 쪽이 더 큰 수예요.',
        bin: '근호를 벗겨 <b>정수</b>가 되면 유리수예요.',
        shoot: '곱하면 <b>근호 안끼리 곱하고</b>, 안에 제곱수가 남으면 정리해요.',
        mine: '<b>가장 큰 제곱수</b>를 꺼내야 광차가 한 번에 나가요.',
        mine2: '채굴한 뒤 <b>같은 근호</b>끼리만 계수를 더할 수 있어요.',
        valve: '분모·분자에 같은 √를 곱하고, <b>약분까지</b> 해야 끝이에요.'
      };
      el.side_note.innerHTML = notes[k] || '';
    }
  }

  function chipsDef() {
    if (!S || !S.task) return [];
    var k = S.task.kind;
    if (k === 'mine') {
      return [
        { key: 'Space', label: '⛏ 드릴 돌리기', act: function () { if (!S.st.cards[0].mined && S.st.shards.length === 0) startDrill(0); } },
        { key: '1~5', label: '제곱수 꺼내기', act: null, hint: true }
      ];
    }
    if (k === 'mine2') {
      return [
        { key: 'Space', label: '⛏ 드릴 돌리기', act: function () { var ci = S.st.cards[0].mined ? (S.st.cards[1].mined ? -1 : 1) : 0; if (ci >= 0) { S.focus = ci; startDrill(ci); } } },
        { key: 'Enter', label: '🔗 광차 잇기', act: function () { couple(0); } }
      ];
    }
    if (k === 'valve') {
      var out = [];
      var card = S.st.cards[0];
      if (!card.sprayed) out.push({ key: 'R', label: '🔧 밸브 돌리기', act: turnValve });
      if (S.task.reduce && !card.reduced) out.push({ key: 'D', label: '✂ 정리·약분', act: doReduce });
      out.push({ key: 'Enter', label: '🚃 광차 출하', act: shipCart });
      return out;
    }
    if (k === 'shoot') {
      return [{ key: 'Enter', label: '🎯 조준한 곳 발사', act: function () { fireAt(S.st.aim.x, S.st.aim.y); } }];
    }
    if (k === 'line') {
      return [{ key: 'Enter', label: '📍 여기에 놓기', act: function () { commitLine(); } }];
    }
    if (k === 'bin') {
      return [
        { key: '←', label: '유리수 칸', act: function () { var s = S.st.items.filter(function (o) { return o.state === 'sel'; })[0]; placeItem(s, 'rat'); } },
        { key: '→', label: '무리수 칸', act: function () { var s = S.st.items.filter(function (o) { return o.state === 'sel'; })[0]; placeItem(s, 'irr'); } }
      ];
    }
    return [];
  }

  function syncChips() {
    if (!el.chips) return;
    var defs = chipsDef();
    var sig = defs.map(function (d) { return d.label; }).join('|');
    if (sig === S.chipsSig) return;
    S.chipsSig = sig;
    el.chips.className = 'chips' + (defs.length ? ' on' : '');
    el.chips.innerHTML = defs.map(function (d, i) {
      return '<button class="chip" data-i="' + i + '" type="button"' + (d.act ? '' : ' disabled') + '>' +
        '<b>' + esc(d.key) + '</b><span>' + esc(d.label) + '</span></button>';
    }).join('');
    Array.prototype.forEach.call(el.chips.querySelectorAll('.chip'), function (btn) {
      btn.addEventListener('click', function () {
        /* 일시정지·판 종료·시작 준비 유예 중에는 칩이 눌려도 아무 일도 하지 않는다(포커스가 빠져나가 눌리면
           멈춘 판의 밸브가 돌거나 광차 잇기가 오답 처리되지 않게) */
        if (!S || S.paused || S.phase !== 'run' || inStartGrace()) { btn.blur(); return; }
        var d = defs[parseInt(btn.dataset.i, 10)];
        if (d && d.act) { SFX.play('click'); d.act(); }
        btn.blur();   /* 포커스가 남으면 다음 Enter가 이 칩을 한 번 더 누른다 */
      });
    });
  }

  function syncPadHint() {
    if (!el.padhint || !S || !S.task) return;
    var hints = {
      root: '<b>값 카드를 눌러 광차에 싣기</b><i>·</i><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd><kbd>4</kbd>',
      line: '<b>' + esc(S.task.expr) + '를 끌어 수직선에 놓기</b><i>·</i><kbd>←</kbd><kbd>→</kbd><kbd>Enter</kbd>',
      bin: '<b>카드를 끌어 칸에 넣기</b><i>·</i><kbd>1~4</kbd><i>·</i><kbd>←</kbd><kbd>→</kbd>',
      shoot: '<b>맞는 결과 캡슐을 탭해 쏘기</b><i>·</i><kbd>Enter</kbd>',
      mine: '<b>카드를 눌러 드릴</b><i>·</i><b>제곱수를 골라 위로</b><i>·</i><kbd>Space</kbd>',
      mine2: '<b>두 카드를 각각 채굴한 뒤 광차를 잇기</b><i>·</i><kbd>Space</kbd><kbd>Enter</kbd>',
      valve: '<b>밸브를 돌려 √를 뿌리고 정리한 뒤 출하</b><i>·</i><kbd>R</kbd><kbd>D</kbd><kbd>Enter</kbd>'
    };
    el.padhint.innerHTML = hints[S.task.kind] || '';
  }

  /* ---------------------------------------------------------------- 인트로 */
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
    el.intro_concept.innerHTML = esc(st.concept);
    el.intro_text.innerHTML = st.text;
    el.intro_tip.innerHTML = st.tip;
    el.intro_rounds.textContent = tierInfo().name + '(' + tierInfo().tag + ') · 카드 ' + st.rounds.length + '장 · 약 ' + (st.minutes || '3~4분');
    el.btn_intro_go.dataset.idx = String(idx);
    el.btn_intro_go.textContent = idx === 0 ? '채굴 시작' : '이어서 채굴';
    show('intro');
  }

  /* --------------------------------------------------------------- 기록실 */
  function openRecords() {
    var b = curBest(), ta = save.ta || {}, en = save.endless || {}, ch = save.challenge || {};
    var missKeys = Object.keys(save.misses || {}).sort(function (a, c) { return save.misses[c] - save.misses[a]; }).slice(0, 4);
    el.records_mount.innerHTML =
      '<div class="rec-grid">' +
        '<div class="rec-card"><h4>수업 모드 최고</h4><div class="big"><b>' + (b.score || 0) + '</b><span>점</span>' +
          (b.grade ? '<span class="grade">' + esc(b.grade) + '</span>' : '') + '</div>' +
          '<p>' + tierInfo().name + '(' + tierInfo().tag + ') · 진행 ' + progStage() + '/' + stageList().length + (progCleared() ? ' · 완주' : '') +
          '<br>1단계 진행 ' + (save.stageLv['1'] || 0) + '/' + stageList().length + (save.clearedLv['1'] ? ' (완주)' : '') +
          ' · 2단계 진행 ' + (save.stageLv['2'] || 0) + '/' + stageList().length + (save.clearedLv['2'] ? ' (완주)' : '') + '</p></div>' +
        '<div class="rec-card"><h4>60초 타임어택</h4><div class="big"><b>' + (ta.score || 0) + '</b><span>점</span>' +
          (ta.grade ? '<span class="grade">' + esc(ta.grade) + '</span>' : '') + '</div>' +
          '<p>' + (typeof ta.accuracy === 'number' ? '정답률 ' + Math.round(ta.accuracy * 100) + '%' : '정답률 —') + '</p></div>' +
        '<div class="rec-card"><h4>무한 채굴</h4><div class="big"><b>' + (en.score || 0) + '</b><span>점</span></div>' +
          '<p>출하 ' + (en.solved || 0) + '대</p></div>' +
        '<div class="rec-card"><h4>챌린지</h4><div class="big"><b>' + (ch.solved || 0) + '</b><span>문제</span></div>' +
          '<p>' + (ch.cleared ? '5문제 완주' : '함정 5문제 · 실수 1회 종료') + '</p></div>' +
        '<div class="rec-card rec-wide"><h4>스테이지별 최고 · ' + tierInfo().name + '</h4><div class="rec-bars">' +
          stageList().map(function (s, i) {
            var sb = curStageBest()[i] || {};
            var pctv = Math.min(100, Math.round((sb.score || 0) / 18));
            return '<div class="rec-bar"><span class="nm">' + esc(s.badge) + '</span>' +
              '<span class="track"><span class="fill' + (pctv < 55 ? ' low' : (pctv < 80 ? ' mid' : '')) + '" style="width:' + pctv + '%"></span></span>' +
              '<span class="v">' + (sb.score || 0) + '점</span></div>';
          }).join('') + '</div></div>' +
        '<div class="rec-card rec-wide"><h4>자주 걸린 함정</h4><div class="rec-miss">' +
          (missKeys.length ? missKeys.map(function (k) {
            var c = D.codes[k] || { label: k };
            return '<div><b>' + esc(c.label) + '</b><em>' + save.misses[k] + '회</em></div>';
          }).join('') : '<div>아직 기록이 없어요</div>') + '</div></div>' +
      '</div>';
    show('records');
  }

  /* ------------------------------------------------------------------ 모달 포커스
     일시정지·도움말 창이 떠 있으면 배경을 inert로 잠그고(스크린리더·Tab이 뒤 화면으로 새지 않게),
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
    if (app) {
      var kids = app.children;
      for (var i = 0; i < kids.length; i++) {
        var k = kids[i];
        if (k.classList && k.classList.contains('screen') && k.getAttribute('data-screen') === 'play') continue;
        setInert(k, pauseOn);
      }
    }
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
    if (elm && document.contains(elm) && elm.getClientRects && elm.getClientRects().length) {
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

  /* ------------------------------------------------------------------ 일시정지 */
  function togglePause() {
    if (screen !== 'play' || !S) return;
    if (S.paused) closePause(); else openPause();
  }
  function openPause() {
    if (!S || S.phase === 'cleared') return;
    S.paused = true;
    pauseReturnFocus = document.activeElement;
    run.pauseStart = now();
    el.pause.classList.add('on');
    syncModalInert();
    el.pause_stage.textContent = tierInfo().name + ' · ' + stageBadge() + ' ' + stageName();
    el.pause_score.textContent = S.score + '점';
    if (el.btn_pause_restart) el.btn_pause_restart.textContent = mode === 'campaign' ? '이 스테이지 다시' : '이 판 다시';
    var acc = (run && run.attempts) ? Math.round(run.correct / run.attempts * 100) + '%' : '—';
    el.pause_rows.innerHTML =
      '<div><span>출하</span><b>' + S.solved + '</b></div>' +
      '<div><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
      '<div><span>정답률</span><b>' + acc + '</b></div>';
    el.btn_pause_sound.textContent = SFX.enabled() ? '소리 끄기' : '소리 켜기';
    /* 끌던 수직선 손잡이·카드가 일시정지 중에 손에 묶인 채 남지 않게 놓아 둔다 —
       재개 뒤 버튼을 누르지 않아도 따라오던 것 */
    if (S.st) {
      if (S.st.line) S.st.line.dragging = false;
      if (S.st.items) S.st.items.forEach(function (o) { if (o.drag) { o.drag = false; o.x = o.ox; o.y = o.oy; } });
    }
    /* 키보드 사용자가 일시정지 창 안에서 바로 조작하게 '계속하기'로 포커스를 옮긴다 */
    try { if (el.btn_resume) el.btn_resume.focus({ preventScroll: true }); } catch (e) {}
    SFX.stopBgm();
    SFX.play('pause');
  }
  function closePause(noFlush) {
    if (!S) return;
    S.paused = false;
    if (run.pauseStart) { run.pauseMs += now() - run.pauseStart; run.pauseStart = 0; }
    el.pause.classList.remove('on');
    syncModalInert();
    /* 일시정지 창 안에 있던 포커스가 사라진 버튼·HUD 버튼에 남아 엉뚱한 곳이 눌리지 않게 먼저 내려놓는다 */
    try {
      var ae = document.activeElement;
      if (ae && el.pause.contains(ae)) ae.blur();
    } catch (e) {}
    var back = pauseReturnFocus; pauseReturnFocus = null;
    if (!noFlush) restoreFocusToGame(back);   /* 다시 시작·나가기 때는 되돌리지 않는다 */
    if (screen === 'play' && SFX.startBgm) SFX.startBgm();
    /* 일시정지 중에 미룬 마무리 처리(광차 잇기 완료 등)를 재개와 함께 실행 — 다시 시작·나가기 때는 버린다 */
    var q = pauseQ.slice(); pauseQ = [];
    if (!noFlush) q.forEach(function (fn) { try { fn(); } catch (e) {} });
  }

  function restartStage() {
    closePause(true);
    if (!S) return;
    var si = S.stageIdx;
    /* 타임어택·무한·챌린지 '이 판 다시' — 버린 판에서 틀린 오개념은 기록실에 남긴다.
       캠페인 '이 스테이지 다시'는 아래에서 이번 스테이지 몫을 되돌린다 */
    if (mode !== 'campaign') flushMisses();
    run.stageStats = { attempts: 0, correct: 0, firstTry: 0, total: 0 };
    if (mode === 'campaign') {
      /* 이 스테이지에 들어올 때의 누적 기록으로 되돌린 뒤 다시 시작 — 중간의 시도가 정답률에 남지 않게 */
      if (run.stageSnap) {
        run.attempts = run.stageSnap.attempts; run.correct = run.stageSnap.correct;
        run.firstTry = run.stageSnap.firstTry; run.total = run.stageSnap.total;
        run.maxCombo = run.stageSnap.maxCombo || 0;
        if (run.answers.length > run.stageSnap.answersLen) run.answers.length = run.stageSnap.answersLen;
        run.misses = copyCounts(run.stageSnap.misses);
      }
      /* 되돌린 뒤 기준(missMark)를 남은 run.misses로 맞춘다 — 이미 flushMisses로 저장한 몫은
         save.misses에 남아 있고, 다음 오답이 이중·누락 없이 그만큼 더해진다 */
      run.missMark = copyCounts(run.misses || {});
      /* R8: 버린 시도의 시간은 세지 않는다 — 앞서 깬 스테이지들의 누적만 이어받는다 */
      run.priorMs = clampInt(save.elapsedLv[lvKey()], ELAPSED_CAP);
      run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0;
      startStage(si);
    } else {
      newRun(mode);
    }
  }

  function exitToTitle() {
    closePause(true);
    /* 일시정지→나가기로 판을 버려도 그때까지 틀린 오개념은 기록실에 남긴다 */
    if (run) flushMisses();
    S = null;
    paintTitle();
    show('title');
  }

  /* ---------------------------------------------------------------- 난이도 선택
     타이틀의 1단계(쉬움)/2단계(도전) — 잠금 없이 둘 다 바로 고른다(중1·중2 단원과 같은 UX).
     기본값은 1단계이고, 사용자가 직접 고른 단계만 세이브(tier·tierPicked)에 남는다. */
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
    /* 예상 시간 — 1단계는 스테이지별 minutes 합(13분), 2단계는 원래 문항 기준 15~20분 */
    if (el.fact_time) {
      var mins = 0;
      stageList().forEach(function (st) { mins += parseInt(st.minutes, 10) || 0; });
      el.fact_time.textContent = (tier === 1 && mins) ? '약 ' + mins + '분' : '약 15~20분';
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

  /* ------------------------------------------------------------------ 타이틀 */
  function paintTitle() {
    var parts = [];
    var b = curBest();
    if (b.score) parts.push('최고 <b>' + b.score + '점</b> · ' + esc(b.grade || '-') + '등급');
    if (progStage() > 0) parts.push('진행 <b>' + progStage() + '/' + stageList().length + '</b>' + (progCleared() ? ' (완주)' : ''));
    /* R9: 0점 완주도 타임어택·무한은 기록으로 남는다(own 'score' 키 존재) — 타이틀에 그대로 표시하고,
       빠져 있던 무한 기록도 함께 보여 준다 */
    if (save.ta && own(save.ta, 'score')) parts.push('타임어택 <b>' + save.ta.score + '점</b>');
    if (save.endless && own(save.endless, 'score')) parts.push('무한 <b>' + save.endless.score + '점</b>');
    if (save.challenge && save.challenge.solved) parts.push('챌린지 <b>' + save.challenge.solved + '문제</b>');
    el.title_best.innerHTML = parts.length ? parts.join(' · ') : '아직 기록이 없어요 — 첫 카드를 채굴해 보세요.';
    /* 완주한 뒤에는 이어할 스테이지가 없으므로 '이어하기'를 내린다(둘 다 첫 스테이지로 열림) */
    /* 완주했거나 마지막 스테이지까지 진행(stageLv 5)했는데 완주 표시가 없는 저장값에서는 내린다 —
       그 상태에서 '이어하기'는 어차피 1스테이지 인트로를 열었다 */
    el.btn_continue.style.display = (progStage() > 0 && progStage() < stageList().length && !progCleared()) ? '' : 'none';
    sizeTitle();
  }

  /* ------------------------------------------------------------------ 사운드 */
  function toggleSound() {
    var on = SFX.toggle();
    if (on && screen === 'play' && !(S && S.paused)) SFX.startBgm();
    el.btn_sound.textContent = on ? '🔊' : '🔇';
    if (el.btn_pause_sound) el.btn_pause_sound.textContent = on ? '소리 끄기' : '소리 켜기';
    toast(on ? '소리 켜짐' : '소리 꺼짐');
  }
  /* ------------------------------------------------------------------ 모달 포커스
     모달(도움말·일시정지)이 떠 있을 때 Tab 포커스가 그 안에서만 돌게 한다.
     예전에는 Tab이 뒤 화면의 난이도 칩·모드 카드·HUD 버튼·도구 칩으로 빠져나가,
     일시정지 중 포커스된 칩을 Space/Enter로 누르면 멈춘 판인데도 밸브가 돌거나
     광차 잇기가 오답 처리되었고, 일시정지 Enter는 포커스된 '나가기'가 아니라 계속하기가 됐다. */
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
  /* 탭·클릭으로 보이는 버튼·링크에 포커스가 있으면 Enter를 그 버튼에 양보한다 —
     타이틀의 모드 카드·사운드·도움말 버튼, 인트로의 '← 나가기', 클리어의 '수업 리포트'·'아케이드 홈'을
     Enter가 기본 동작(출발·이어서 채굴·다음 스테이지)으로 가로채지 않게. 화면이 바뀌며 숨은
     버튼에 남은 포커스는 offsetParent가 null이라 걸러진다. */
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

  /* ------------------------------------------------------------------ 루프 */
  function frame(ts) {
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    if (screen === 'title' && tctx) {
      titleT += dt;
      var w = el.cv_title._w || 320, h = el.cv_title._h || 320;
      A.titleScene(tctx, w, h, titleT, bgImg);
    }
    if (screen === 'play' && S) {
      update(dt);
      render();
    }
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------ 부팅 */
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
    show('title');
    el.btn_sound.textContent = SFX.enabled() ? '🔊' : '🔇';

    el.btn_start.addEventListener('click', function () {
      SFX.unlock(); SFX.play('click');
      openIntro(0);
    });
    el.btn_continue.addEventListener('click', function () {
      SFX.unlock(); SFX.play('click');
      openIntro(startIdx());
    });
    el.btn_intro_back.addEventListener('click', function () { SFX.play('click'); paintTitle(); show('title'); });
    el.btn_intro_go.addEventListener('click', function () {
      if (now() - navAt < 350) return;
      var idx = parseInt(el.btn_intro_go.dataset.idx, 10) || 0;
      SFX.unlock(); SFX.play('click');
      newRun('campaign', idx);
    });
    el.btn_timeattack.addEventListener('click', function () { SFX.unlock(); newRun('timeattack'); });
    el.btn_endless.addEventListener('click', function () { SFX.unlock(); newRun('endless'); });
    el.btn_challenge.addEventListener('click', function () { SFX.unlock(); newRun('challenge'); });
    el.btn_records.addEventListener('click', function () { SFX.play('click'); openRecords(); });
    el.btn_records_back.addEventListener('click', function () { SFX.play('click'); paintTitle(); show('title'); });
    el.btn_records_campaign.addEventListener('click', function () { openIntro(0); });
    el.btn_records_ta.addEventListener('click', function () { newRun('timeattack'); });
    el.btn_records_clear.addEventListener('click', function () {
      if (!window.confirm('이 기기의 채굴 기록을 지울까요?')) return;
      if (!window.ArcadeSave.reset(KEY)) { toast('⚠ 기록을 지우지 못했어요 — 브라우저 저장 설정을 확인해 주세요'); return; }
      loadSave(); refreshTierUI(); paintTitle(); openRecords();
    });
    el.btn_reset.addEventListener('click', function () {
      if (!window.confirm('이 기기의 채굴 기록을 지울까요?')) return;
      if (!window.ArcadeSave.reset(KEY)) { toast('⚠ 기록을 지우지 못했어요 — 브라우저 저장 설정을 확인해 주세요'); return; }
      loadSave(); refreshTierUI(); paintTitle(); toast('기록을 지웠어요');
    });
    el.btn_sound.addEventListener('click', toggleSound);
    el.btn_how.addEventListener('click', function () { SFX.play('click'); openHelp(); });
    el.btn_help_close.addEventListener('click', closeHelp);
    el.help.addEventListener('click', function (e) { if (e.target === el.help) closeHelp(); });

    el.btn_home.addEventListener('click', togglePause);
    el.btn_pause.addEventListener('click', togglePause);
    el.btn_resume.addEventListener('click', function () { SFX.play('click'); closePause(); });
    el.btn_pause_restart.addEventListener('click', function () { SFX.play('click'); restartStage(); });
    el.btn_pause_sound.addEventListener('click', toggleSound);
    el.btn_pause_exit.addEventListener('click', function () { SFX.play('click'); exitToTitle(); });

    el.btn_clear_next.addEventListener('click', function () {
      if (screen !== 'clear') return;
      SFX.play('click');
      if (el.btn_clear_next.dataset.last === '1') { endRun('clear'); return; }
      var next = (S ? S.stageIdx : 0) + 1;
      if (next >= stageList().length) { endRun('clear'); return; }
      run.stageStats = { attempts: 0, correct: 0, firstTry: 0, total: 0 };
      /* R8: 스테이지가 바뀌는 순간부터 다음 구간의 시간을 재고, 앞 구간 누적은 priorMs로
         이어받는다 — 클리어 화면을 읽는 동안의 시간이 '걸린 시간'에 섞이지 않게 */
      run.priorMs = clampInt(save.elapsedLv[lvKey()], ELAPSED_CAP);
      run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0;
      startStage(next);
    });
    el.btn_clear_report.addEventListener('click', function () { if (screen !== 'clear') return; SFX.play('click'); endRun('report'); });
    el.btn_clear_home.addEventListener('click', function () { SFX.play('click'); window.location.href = '../'; });

    el.btn_report_again.addEventListener('click', function () {
      var mm = (run && run.mode) || 'campaign';
      if (mm === 'campaign') openIntro(0); else newRun(mm);
    });
    el.btn_report_stage.addEventListener('click', function () { paintTitle(); show('title'); });
    el.btn_report_home.addEventListener('click', function () { SFX.play('click'); window.location.href = '../'; });

    /* 캔버스 입력 — 한 번에 한 손가락(포인터)만 받는다. 두 번째 손가락이 닿으면 끌던 수직선 손잡이가
       그 자리로 튀어 오답으로 놓이거나 끌던 카드 선택이 바뀌었다(멀티터치). 첫 포인터가 놓일
       (pointerup·pointercancel·캡처 해제) 때까지 다른 포인터의 down/move/up을 무시한다. */
    var down = false, activePid = null;
    function releaseCanvasDrag() {
      if (!S || !S.st) return;
      if (S.st.line) S.st.line.dragging = false;
      (S.st.items || []).forEach(function (o) { if (o.drag) { o.drag = false; o.x = o.ox; o.y = o.oy; } });
    }
    el.cv.addEventListener('pointerdown', function (e) {
      /* 우클릭·중클릭·펜 옆버튼은 무시한다 — 전에는 우클릭에도 카드가 확정돼 정답이면 통과했다.
         button이 없는 합성 탭은 그대로 받는다 */
      if (e.button !== undefined && e.button !== null && e.button !== 0) return;
      e.preventDefault();
      if (activePid !== null && e.pointerId !== activePid) return;
      activePid = e.pointerId;
      down = true;
      if (el.cv.setPointerCapture) { try { el.cv.setPointerCapture(e.pointerId); } catch (err) {} }
      pointerDown(toView(e));
    });
    el.cv.addEventListener('pointermove', function (e) {
      if (activePid !== null && e.pointerId !== activePid) return;
      if (e.pointerType === 'mouse' || down) pointerMove(toView(e));
    });
    el.cv.addEventListener('pointerup', function (e) {
      if (activePid !== null && e.pointerId !== activePid) return;
      activePid = null; down = false;
      pointerUp(toView(e));
    });
    el.cv.addEventListener('pointercancel', function (e) {
      if (activePid !== null && e.pointerId !== activePid) return;
      activePid = null; down = false;
      /* 취소된 끌기는 답을 제출하지 않고 놓아 둔다 — 선이 그 자리에 놓인 것으로 처리되거나
         끌던 카드가 손가락·마우스에 묶여 따라오지 않게 */
      releaseCanvasDrag();
    });
    /* 포인터 캡처가 도중에 끊긴 경우에도 손을 뗀 것으로 본다(pointerup을 못 받아 첫 포인터 가드가
       묶이는 일 방지). 정상 pointerup 뒤에는 activePid가 이미 null이라 아무 일도 하지 않는다. */
    el.cv.addEventListener('lostpointercapture', function (e) {
      if (activePid === null || e.pointerId !== activePid) return;
      activePid = null; down = false;
      releaseCanvasDrag();
    });
    el.cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    /* 우클릭·모바일 길게 누르기 메뉴가 캔버스와 도구 칩 탭을 가로채지 않게 */
    if (el.wrap) el.wrap.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    if (el.chips) el.chips.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    window.addEventListener('keydown', onKey);
    /* inert 미지원 환경용 가드 — 창 밖으로 나간 포커스를 창 안으로 되돌린다 */
    document.addEventListener('focusin', function (e) {
      if (!e || !e.target) return;
      if (el.help && el.help.classList.contains('on')) focusInside(el.help, el.btn_help_close);
      else if (screen === 'play' && S && S.paused && el.pause && el.pause.classList.contains('on')) focusInside(el.pause, el.btn_resume);
    });
    /* 화면 회전·창 크기 변경 직후 캔버스 크기를 몇 프레임에 걸쳐 다시 맞춘다 */
    window.addEventListener('resize', function () {
      if (screen === 'play') relayoutSoon();
      else if (screen === 'title') { sizeTitle(); requestAnimationFrame(sizeTitle); }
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
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && S && screen === 'play' && !S.paused && S.phase === 'run') openPause();
    });
    /* 탭을 닫거나 다른 곳으로 떠날 때도 아직 저장하지 않은 오개념은 남긴다 */
    window.addEventListener('pagehide', function () { if (run) flushMisses(); });

    var _q = readQuery();
    if (_q.level === 1 || _q.level === 2) setTier(_q.level, true);
    if (_q.mode === 'ta' || _q.mode === 'timeattack') {
      el.help.classList.remove('on'); newRun('timeattack');
    } else if (_q.mode === 'endless') {
      el.help.classList.remove('on'); newRun('endless');
    } else if (_q.mode === 'challenge') {
      el.help.classList.remove('on'); newRun('challenge');
    } else if (_q.stage >= 1 && _q.stage <= D.stages.length) {
      /* ?stage=1~5 딥링크 — 스테이지 입장 */
      newRun('campaign', _q.stage - 1);
    }
    requestAnimationFrame(frame);
  }

  /* 허브의 '바로 도전' 카드(?mode=ta·?mode=endless)·스테이지 딥링크(?stage=1~5)·난이도(?level=1|2) */
  function readQuery() {
    var o = { mode: '', level: 0, stage: 0 };
    try {
      var q = new URLSearchParams(location.search);
      o.mode = (q.get('mode') || '').toLowerCase();
      o.level = parseInt(q.get('level') || '0', 10) || 0;
      o.stage = parseInt(q.get('stage') || '0', 10) || 0;
    } catch (e) {}
    return o;
  }

  /* ------------------------------------------------------------ 디버그 API */
  var api = {
    state: function () {
      if (!S) return { screen: screen };
      return {
        screen: screen, mode: mode, tier: tier, stageIdx: S.stageIdx, roundIdx: S.roundIdx,
        phase: S.phase, kind: S.task ? S.task.kind : null, answer: S.task ? S.task.answer : null,
        score: S.score, combo: S.combo, energy: S.energy, maxEnergy: S.maxEnergy, solved: S.solved,
        leftMs: S.leftMs, limitMs: S.limitMs, rounds: S.rounds ? S.rounds.length : 0, clock: S.clock, grace: S.graceT || 0, paused: S.paused,
        misses: run ? run.misses : {}, answers: run ? run.answers.slice() : [],
        geo: S.st ? {
          shards: (S.st.shards || []).map(function (s) { return { v: s.v, x: s.x, y: s.y, r: s.r, state: s.state }; }),
          plates: (S.st.plates || []).map(function (p) { return { label: p.label, x: p.x + p.w / 2, y: p.y + p.h / 2, ok: p.ok }; }),
          targets: (S.st.targets || []).map(function (t) { return { label: t.label, x: t.x, y: t.y, r: t.r, ok: t.ok, state: t.state }; }),
          items: (S.st.items || []).map(function (i) { return { label: i.label, x: i.x, y: i.y, w: i.w, h: i.h, bin: i.bin, state: i.state }; }),
          bins: S.st.bins, line: S.st.line, valve: S.st.valve, carts: S.st.carts,
          cards: S.st.cards, lever: S.st.lever
        } : null
      };
    },
    view: function () { return { w: view.w, h: view.h, u: view.u, wide: view.wide }; },
    start: function (m, i) { newRun(m || 'campaign', i || 0); },
    answer: function () {
      if (!S || S.phase !== 'run') return false;
      var t = S.task, st = S.st;
      if (t.kind === 'root') {
        var i = st.plates.map(function (p) { return p.ok; }).indexOf(true);
        pickPlate(i); return true;
      }
      if (t.kind === 'line') {
        moveLine(st.line.x1 - 4); commitLine(); return true;
      }
      if (t.kind === 'bin') {
        st.items.forEach(function (it) {
          if (it.state !== 'done') { it.state = 'idle'; placeItem(it, it.bin); }
        });
        return true;
      }
      if (t.kind === 'shoot') {
        var tg = st.targets.filter(function (x) { return x.ok; })[0];
        fireAt(tg.x + (tg.dx || 0), tg.y + (tg.dy || 0)); return true;
      }
      if (t.kind === 'mine') {
        var n = t.n;
        if (!st.shards.length && !st.cards[0].mined) { S.drillCard = 0; popShards(0); }
        var best = -1, bestV = -1;
        st.shards.forEach(function (sh, i2) {
          if (n % sh.v === 0) {
            var q = n / sh.v;
            var rest = D.simplify(q);
            if (rest.coef === 1 && sh.v > bestV) { bestV = sh.v; best = i2; }
          }
        });
        if (best < 0) return false;
        pickShard(best); return true;
      }
      if (t.kind === 'mine2') {
        if (st.shards && st.shards.length) {
          var pickIdx = -1, pickV = -1;
          st.shards.forEach(function (sh, i2) {
            var card = st.cards[sh.card || 0];
            if (!card || card.mined) return;
            if (card.n % sh.v !== 0) return;
            if (D.simplify(card.n / sh.v).coef !== 1) return;
            if (sh.v > pickV) { pickV = sh.v; pickIdx = i2; }
          });
          if (pickIdx >= 0) { pickShard(pickIdx); return true; }
        }
        if (!st.cards[0].mined) { S.focus = 0; S.drillCard = 0; popShards(0); return true; }
        if (!st.cards[1].mined) { S.focus = 1; S.drillCard = 1; popShards(1); return true; }
        couple(0); return true;
      }
      if (t.kind === 'valve') {
        if (!st.cards[0].sprayed) { turnValve(); S.st.valve.spraying = 0.0001; return true; }
        if (t.reduce && !st.cards[0].reduced) { doReduce(); return true; }
        shipCart(); return true;
      }
      return false;
    },
    wrong: function () {
      if (!S || S.phase !== 'run') return false;
      var st = S.st, t = S.task;
      if (t.kind === 'root') {
        var cand = [];
        st.plates.forEach(function (p, i2) { if (!p.ok) cand.push(i2); });
        if (!cand.length) return false;
        var fresh = cand.filter(function (i3) { return st.plates[i3].state !== 'bad'; });
        pickPlate((fresh.length ? fresh : cand)[0]); return true;
      }
      if (t.kind === 'shoot') {
        var tg = st.targets.filter(function (x) { return !x.ok; })[0];
        if (tg) { fireAt(tg.x + (tg.dx || 0), tg.y + (tg.dy || 0)); return true; }
      }
      if (t.kind === 'valve') { shipCart(); return true; }
      if (t.kind === 'mine') {
        if (!st.shards.length && !st.cards[0].mined) { S.drillCard = 0; popShards(0); }
        var small = st.shards.filter(function (s) {
          if (t.n % s.v !== 0) return false;
          return D.simplify(t.n / s.v).coef > 1;   /* 나눌 수는 있지만 제곱수가 남는 선택 */
        })[0];
        if (small) { pickShard(st.shards.indexOf(small)); return true; }
        var bad = st.shards.filter(function (s) { return t.n % s.v !== 0; })[0];
        if (bad) { pickShard(st.shards.indexOf(bad)); return true; }
      }
      if (t.kind === 'mine2') { couple(0); return true; }
      if (t.kind === 'bin') {
        var it = st.items.filter(function (o) { return o.state !== 'done'; })[0];
        placeItem(it, it.bin === 'rat' ? 'irr' : 'rat'); return true;
      }
      return false;
    },
    tap: function (x, y) { pointerDown({ x: x, y: y }); },
    setTier: function (n, quiet) { setTier(n, quiet !== false); return tier; },
    tierInfo: function () { return tierInfo(); },
    stageList: function () { return stageList().map(function (st) { return { name: st.name, rounds: st.rounds.length }; }); },
    frame: function (n) { for (var i = 0; i < (n || 1); i++) update(0.016); render(); }
  };
  /* 개발·검증용 최소 핸들 (로컬·file: 환경 한정 + ?dev=1) */
  var isLocal = false;
  try { isLocal = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) || window.location.protocol === 'file:'; } catch (e) {}
  if (isLocal && /[?&]dev=1(?:&|$)/.test(window.location.search)) window.PickleG3U1 = api;

  var booted = false;
  function bootOnce() { if (booted) return; booted = true; boot(); }
  window.addEventListener('load', bootOnce);
  if (document.readyState === 'complete' || document.readyState === 'interactive') bootOnce();
})();
