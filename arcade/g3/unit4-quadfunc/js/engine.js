/* ==========================================================================
   arcade/g3/unit4-quadfunc/js/engine.js — 「포물선 레이저 조준 · 이동 콘솔」 엔진
   중3 수학 Ⅳ단원 · 이차함수
   · 손잡이: a(폭·방향) · p(좌우) · q(위아래) 세 손잡이를 밀면 포물선이 실시간으로 움직인다 (시그니처)
   · 이동 콘솔: 포물선을 잡아 끌면 통째로 평행이동하고 식이 반 박자 늦게 따라온다
   · 발사: 표적이 모두 궤적 위에 오를 때만 레이저가 통과, 아니면 빨간 빔이 옆으로 흘러 나간다
   · 오답: 정답 포물선이 화면에 함께 남아 비교된다
   · 변환 레버: 일반형 카드를 표준형으로 접는 애니메이션 (⑤ 보스)
   · 모드: 수업(캠페인 5스테이지 16문항) · 60초 타임어택 · 무한 · 챌린지 · 기록실
   · 난이도: 타이틀에서 1단계(쉬움, 기본) / 2단계(도전, 기존) 잠금 없이 선택(.dp-chip)
   ========================================================================== */
(function () {
  'use strict';

  var D = window.QuadData, A = window.Art4, SFX = window.SFX4;
  var KEY = D.GAME.saveKey;
  var SAVE_VERSION = 2;
  /* R8: 손상 저장값 상한 — '9e99'·1e15 같은 점수·문항 수·판 수·시간이 그대로 화면에
     찍히던 것. 정상 플레이(최고 ~5000점·타임어택 ~60문항)는 닿지 않는 선에서 자른다 */
  var SCORE_CAP = 9999999, SOLVED_CAP = 9999, PLAYS_CAP = 99999, ELAPSED_CAP = 21600000, MISS_CAP = 9999;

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
    'report-mount', 'report-parabolas', 'report-cert', 'report-best', 'record-ribbon', 'btn-report-again', 'btn-report-stage',
    'btn-report-home', 'records-mount', 'btn-records-back', 'btn-records-campaign', 'btn-records-ta',
    'btn-records-clear', 'diff-pick', 'diff-note', 'hud-lv', 'help-level', 'fact-count', 'fact-time', 'play-head'].forEach(function (k) { el[k.replace(/-/g, '_')] = $(k); });

  var ctx = el.cv.getContext('2d');
  var tctx = el.cv_title ? el.cv_title.getContext('2d') : null;

  var screen = 'title';
  var mode = 'campaign';
  var tier = 1;   /* 지금 고른 단계 — 1단계(쉬움, 기본) / 2단계(도전, 기존) */
  var S = null, run = null;
  var save = null;
  var view = { w: 360, h: 620, dpr: 1, tall: true };
  var B = { x: 0, y: 0, w: 360, h: 620 };
  var lastTs = 0;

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
      plays: 0, ta: {}, endless: {}, challenge: {}, misses: {},
      /* R8: 단계별 누적 걸린 시간(ms) — 이어하기로 돌아와도 앞서 깬 스테이지의 시간까지 합친다 */
      elapsedLv: { 1: 0, 2: 0 }, updatedAt: ''
    };
  }
  function lvKey() { return tier === 2 ? '2' : '1'; }
  function progStage() { return Math.max(0, Math.min(D.STAGES.length, parseInt(save.stageLv[lvKey()], 10) || 0)); }
  function progCleared() { return !!save.clearedLv[lvKey()] && progStage() >= stageList().length; }
  function curBest() { return save.bestLv[lvKey()] || {}; }
  function curStageBest() { return save.stageBestLv[lvKey()] || {}; }
  /* 이어서 시작할 스테이지 — 다 돌았으면 첫 스테이지 */
  function startIdx() { var p = progStage(); return p >= stageList().length ? 0 : p; }

  /* 저장값 방어 — 이 단원은 공용 merge를 쓰지 않고 원본 JSON을 직접 읽는다(기본값 안에 null인
     이어하기 체크포인트가 없어 Phase B merge 회귀의 영향을 받지 않는다 — 진행·기록은 그대로 남는다).
     그래도 저장값이 배열·문자열·숫자처럼 모양이 어긋나거나 안쪽 칸이 깨져 있으면(updatedAt이 수,
     bestLv['1']·stageBestLv['1']이 문자열, misses가 배열 등) 타이틀·기록실·클리어 저장이 깨지지
     않도록 모양을 다진다. */
  function isPlain(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  function safeKey(k) { return k !== '__proto__' && k !== 'constructor' && k !== 'prototype' && k !== 'hasOwnProperty' && k !== 'toString' && k !== 'valueOf'; }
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
  /* 숫자 칸 정제 — 숫자(또는 숫자 문자열)만, 양의 정수로 내림, 상한 있게. 불리언·배열·태그 문자열·거대 수는 버린다 */
  function numOr0(v, cap) {
    if (v === null || v === undefined || typeof v === 'boolean' || typeof v === 'object') return 0;
    var n = (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')) ? Number(v) : NaN;
    if (!isFinite(n) || n <= 0) return 0;
    return Math.min(cap || SCORE_CAP, Math.floor(n));
  }
  function cleanAcc(v) {
    if (v === null || v === undefined || typeof v === 'boolean' || typeof v === 'object') return 0;
    var n = (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '')) ? Number(v) : NaN;
    return (isFinite(n) && n > 0) ? Math.min(1, n) : 0;
  }
  /* 등급은 S·A·B·C 넷만 인정 — 손상된 태그 문자열·다른 글자는 버린다 */
  function cleanGrade(v) { return (typeof v === 'string' && /^[SABC]$/.test(v)) ? v : ''; }
  function hasCode(k) { return !!(D.CODES && Object.prototype.hasOwnProperty.call(D.CODES, k)); }
  function isNonNegNum(v) {
    if (v === null || v === undefined || typeof v === 'boolean' || typeof v === 'object') return false;
    if (typeof v !== 'number' && !(typeof v === 'string' && v.trim() !== '')) return false;
    var n = Number(v);
    return isFinite(n) && n >= 0;
  }
  function cleanStat(v) {
    if (!isPlain(v)) return {};
    var o = {};
    /* 아는 칸만, 자기 키만 옮긴다 — 정상 저장값의 score·solved·grade·accuracy는 그대로 보존 */
    if (own(v, 'score') && isNonNegNum(v.score)) o.score = numOr0(v.score, SCORE_CAP);
    if (own(v, 'solved')) o.solved = numOr0(v.solved, SOLVED_CAP);
    if (own(v, 'grade')) { var g = cleanGrade(v.grade); if (g && o.score > 0) o.grade = g; }
    if (own(v, 'accuracy')) o.accuracy = cleanAcc(v.accuracy);
    return o;
  }
  function cleanBest(v) {
    if (!isPlain(v)) return {};
    var o = cleanStat(v), n = numOr0(o.score, SCORE_CAP);
    if (!n) return {};
    var out = { score: n };
    if (o.grade) out.grade = o.grade;
    if (o.accuracy !== undefined) out.accuracy = o.accuracy;
    return out;
  }
  function cleanStageBest(v, maxN) {
    if (!isPlain(v)) return {};
    var o = {};
    var lim = maxN || D.STAGES.length;
    Object.keys(v).forEach(function (k) {
      /* 단계 자리는 0..스테이지 수-1 숫자만 */
      if (!safeKey(k) || !/^\d{1,2}$/.test(k) || !own(v, k)) return;
      var idx = parseInt(k, 10);
      if (!(idx >= 0 && idx < lim)) return;
      var b = cleanBest(v[k]);
      if (b.score) o[String(idx)] = b;
    });
    return o;
  }
  function cleanMisses(v) {
    if (!isPlain(v)) return {};
    var o = {};
    Object.keys(v).forEach(function (k) {
      if (!safeKey(k) || !own(v, k) || !hasCode(k)) return;   /* 모르는 코드는 기록실에 원시 코드가 새지 않게 버린다 */
      var raw = v[k];
      if (typeof raw !== 'number' && typeof raw !== 'string') return;
      var n = numOr0(raw, MISS_CAP);
      if (n > 0) o[k] = n;
    });
    return o;
  }

  function loadSave() {
    /* R9: 저장된 원문을 그대로 읽어 파싱한다 — 깨진 JSON·'null'·배열·문자열도 '손상'으로 알아채
       즉시 다시 쓴다(전에는 read()가 null로 돌려줘 재저장 조건을 빠져나갔다).
       위험한 열쇠(__proto__·constructor·prototype)는 clone으로 한 번 씻어 내고, 정제 결과는
       아래에서 자기 키만 읽어(own) 새 객체로 만든다. */
    var rawHad = false, rawStr0 = '';
    try { var s0 = window.localStorage.getItem(KEY); rawHad = s0 !== null; rawStr0 = s0 || ''; } catch (e0) { rawHad = false; rawStr0 = ''; }
    var rawOrig = null;
    if (rawStr0) { try { rawOrig = JSON.parse(rawStr0); } catch (e1) { rawOrig = null; } }
    var raw = window.ArcadeSave.clone(rawOrig);
    save = defaultSave();
    if (isPlain(raw)) {
      save.version = SAVE_VERSION;
      save.tierPicked = own(raw, 'tierPicked') && raw.tierPicked === true;   /* 문자열 'yes' 같은 참 같은 값은 2단계 선택으로 치지 않는다 */
      save.tier = (save.tierPicked && own(raw, 'tier') && raw.tier === 2) ? 2 : 1;
      save.plays = numOr0(own(raw, 'plays') ? raw.plays : 0, PLAYS_CAP);   /* 음수·NaN·거대 수 판 수 정리 */
      save.ta = cleanStat(own(raw, 'ta') ? raw.ta : (own(raw, 'timeattack') ? raw.timeattack : null));
      save.endless = cleanStat(own(raw, 'endless') ? raw.endless : null);
      save.challenge = cleanStat(own(raw, 'challenge') ? raw.challenge : null);
      save.misses = cleanMisses(own(raw, 'misses') ? raw.misses : null);
      /* R8: 단계별 누적 걸린 시간 — 0..6시간 정수만 */
      var elRaw = own(raw, 'elapsedLv') && isPlain(raw.elapsedLv) ? raw.elapsedLv : null;
      ['1', '2'].forEach(function (k) { save.elapsedLv[k] = elRaw ? numOr0(own(elRaw, k) ? elRaw[k] : 0, ELAPSED_CAP) : 0; });
      /* 마지막 저장 시각은 ISO 형식만 보관 — 숫자·태그 문자열이 기록실에 그대로 남지 않게 */
      save.updatedAt = (own(raw, 'updatedAt') && typeof raw.updatedAt === 'string' && raw.updatedAt.length <= 40 &&
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/.test(raw.updatedAt) &&
        isFinite(Date.parse(raw.updatedAt))) ? raw.updatedAt : '';
      if (isPlain(raw.stageLv)) {
        ['1', '2'].forEach(function (k) {
          var stLen = stageListLen(k);
          save.stageLv[k] = Math.min(stLen, numOr0(own(raw.stageLv, k) ? raw.stageLv[k] : 0, stLen));
          save.clearedLv[k] = !!(isPlain(raw.clearedLv) && own(raw.clearedLv, k) && raw.clearedLv[k] === true);
          /* 완주 표시가 있으면 진행도도 5/5로 맞춘다 — '진행 2/5 (완주)'·이어하기 노출처럼 어긋나 보이지 않게 */
          if (save.clearedLv[k]) save.stageLv[k] = stLen;
          save.bestLv[k] = cleanBest(isPlain(raw.bestLv) && own(raw.bestLv, k) ? raw.bestLv[k] : null);
          save.stageBestLv[k] = cleanStageBest(isPlain(raw.stageBestLv) && own(raw.stageBestLv, k) ? raw.stageBestLv[k] : null, stLen);
        });
        /* 난이도별 값과 어긋난 옛 최상위 요약값(stage·cleared·best)이 더 크면 그때 고른 단계에 합친다 */
        var kLeg = (save.tierPicked && save.tier === 2) ? '2' : '1';
        var legStage = Math.min(D.STAGES.length, numOr0(own(raw, 'stage') ? raw.stage : 0, D.STAGES.length));
        if (legStage > Math.max(save.stageLv['1'], save.stageLv['2'])) save.stageLv[kLeg] = legStage;
        if (own(raw, 'cleared') && raw.cleared === true && !save.clearedLv['1'] && !save.clearedLv['2']) { save.clearedLv[kLeg] = true; save.stageLv[kLeg] = D.STAGES.length; }
        var legBest = cleanBest(own(raw, 'best') ? raw.best : null);
        if (legBest.score && !save.bestLv['1'].score && !save.bestLv['2'].score) save.bestLv[kLeg] = legBest;
      } else {
        var k0 = (save.tierPicked && save.tier === 2) ? '2' : '1';
        var sLen0 = stageListLen(k0);
        save.stageLv[k0] = Math.min(sLen0, numOr0(own(raw, 'stage') ? raw.stage : 0, sLen0));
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
    if (rawHad && (!rawStr0 || rawOrig === null || typeof rawOrig !== 'object' || Array.isArray(rawOrig) || stableStr(rawOrig) !== stableStr(save))) writeSave();
  }
  /* 단계별 스테이지 수 — 1·2단계 모두 5스테이지라 같지만 난이도별 목록에서 잡는다 */
  function stageListLen(k) {
    try { return D.stagesFor(k === '1' ? 1 : 2).length; } catch (e) { return D.STAGES.length; }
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
     제한 시간 1.5배, 코어 5칸(보스 4칸), 실수 3회에 정답 공개, 보스 2문항이다.
     2단계(도전)는 원본 STAGES(16문항)·생성 풀·제한 시간·코어 4칸(보스 3칸)·실수 2회에 정답 공개·보스 4문항 그대로(기존 난이도). */
  function tierInfo() { return D.tierInfo(tier); }
  function stageList() { return D.stagesFor ? D.stagesFor(tier) : D.STAGES; }
  function tierTotal() {
    var list = stageList(), n = 0;
    for (var i = 0; i < list.length; i++) n += list[i].rounds.length;
    return n;
  }
  function maxWrongs() { return tier === 1 ? 3 : 2; }   /* 이만큼 틀리면 정답을 공개하고 넘어간다 */
  function missTime(base, floor) {
    return tier === 1 ? Math.max(Math.max(floor, 8), S.clock * 0.8) : Math.max(floor, S.clock * base);
  }

  /* 판의 오개념을 세이브에 반영한다 — 아직 저장하지 않은 몫(run.misses - 저장분)만 더한다.
     캠페인은 스테이지를 마칠 때(stageClear)·나갈 때(exitToTitle·클리어 화면 홈) 불러서
     중간에 나가도 그때까지 틀린 오개념이 기록실에 남게 한다.
     예전에는 리포트까지 열어야 writeFinalBest가 저장해서, 클리어 화면에서 바로 홈으로 가거나
     일시정지→나가기로 끝내면 그 판의 오개념이 통째로 사라졌다. */
  function flushMisses() {
    if (!run) return false;
    var saved = run.missSavedCounts || (run.missSavedCounts = {});
    var changed = false;
    Object.keys(run.misses || {}).forEach(function (k) {
      if (!hasCode(k)) return;
      var cur = Math.max(0, parseInt(run.misses[k], 10) || 0);
      var d = cur - (saved[k] || 0);
      if (d > 0) {
        save.misses[k] = Math.min(MISS_CAP, (save.misses[k] || 0) + d);   /* R9: 로드 정제(cleanMisses)와 같은 9,999 상한 */
        saved[k] = cur;
        changed = true;
      }
    });
    if (changed) writeSave();
    return changed;
  }

  /* ------------------------------------------------------------------ util */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function escKeepB(s) { return esc(s).replace(/&lt;b&gt;/g, '<b>').replace(/&lt;\/b&gt;/g, '</b>'); }
  function stripTags(s) { return String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); }
  function now() { return Date.now(); }
  function elapsed() {
    if (!run) return 0;
    var p = run.pauseStart ? now() - run.pauseStart : 0;
    /* R8: 이어하기로 돌아온 판은 앞서 깬 스테이지들의 누적 시간(priorMs)을 더한다 */
    return Math.max(0, now() - run.startAt - run.pauseMs - p + (run.priorMs || 0));
  }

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
    /* 화면을 옮기면 이전 화면의 토스트가 남지 않게 */
    if (el.toast) { clearTimeout(toast._t); el.toast.classList.remove('show'); }
    document.body.classList.remove('feed-on');
    /* 타이틀로 돌아올 때 미리보기 캔버스를 실제 상자 크기로 다시 잰다 — 인트로·기록실·
       플레이에서 돌아오거나 그 사이 화면을 회전하면, 화면이 숨겨진 동안 paintTitle()의
       sizeTitle()이 상자 0을 읽어 _w가 옛 크기(또는 320×320 기본값)로 굳어 그림이
       찌그러졌다(실측: 390×844→844×390 회전 뒤 복귀 시 상자 354.6에 142 고정) */
    if (name === 'title') { sizeTitle(); requestAnimationFrame(function () { if (screen === 'title') sizeTitle(); }); }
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
    if (!w || !h) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    if (A.setDpr) A.setDpr(dpr);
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
    var vw = window.innerWidth, vh = window.innerHeight;
    /* 모바일 풀블리드: 600px 이하 세로 화면에서는 캔버스가 좌우 여백·흰 액자
       없이 화면 폭을 그대로 꽉 채우고, 높이는 cabinet의 남은 세로 공간을 모두
       쓴다. 종전 0.60 고정 비율은 360×640에서 폭 292px(81.1%)로 줄고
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
      var ctlEl = document.querySelector('.controls');
      var cw = Math.max(200, el.cabinet.clientWidth || 360);
      var ctlH = ctlEl ? ctlEl.offsetHeight : 40;
      var cabTop = el.cabinet.getBoundingClientRect().top + (window.scrollY || 0);
      var avail = Math.max(220, window.innerHeight - cabTop - ctlH - 10);
      var ch = avail;
      /* 가로로 눕힌 작은 화면(740×420·844×390 등)도 캔버스를 넓게 쓴다 — 0.60 세로 틀로
         가두면 폭 240px 상자에 갇혀 좌우가 비었다.
         568×320처럼 좁은 가로 휴대폰도 가로가 세로보다 1.3배 이상 길면 넓은 가로 틀을 쓴다 —
         vw>=640에 걸려 0.60 틀로 떨어지면 캔버스가 132×220 기둥이 됐다 */
      var wideLand = vw >= 480 && vw > vh * 1.3;
      if (vw >= 1024) asp = clamp(cw / ch, 1.08, 1.52);
      else if (wideLand) asp = clamp(cw / ch, 1.30, 1.90);
      else if (vw >= 768) asp = (cw / ch > 1.15) ? 1.38 : 0.82;
      else asp = 0.60;
      w = Math.min(cw, vw - 8); h = w / asp;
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
    if (A.setDpr) A.setDpr(dpr);
    var bw = Math.round(w * dpr), bh = Math.round(h * dpr);
    /* 같은 크기로 다시 부를 때(relayoutSoon·매 문항 layout) bitmap을 새로 잡지 않는다 */
    if (el.cv.width !== bw || el.cv.height !== bh) { el.cv.width = bw; el.cv.height = bh; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view.w = w; view.h = h; view.dpr = dpr; view.tall = h > w * 1.08;
    B = boardRect(w, h);
    if (tctx) sizeTitle();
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
       1스테이지부터 새로 시작하는 판은 누적을 0에서 새로 센다. */
    var prior = 0, si = stageIdx || 0;
    if (mode === 'campaign') {
      if (si > 0) prior = numOr0(save.elapsedLv[lvKey()], ELAPSED_CAP);
      else save.elapsedLv[lvKey()] = 0;
    }
    run = {
      mode: m, startAt: now(), pauseMs: 0, pauseStart: 0, priorMs: prior, stages: [], misses: {}, drawn: [],
      attempts: 0, correct: 0, firstTry: 0, total: 0, cleared: false, carry: 0, elapsedMs: 0,
      bestSaved: false, missSaved: false, newBest: false,
      maxCombo: 0   /* 판 전체 최고 콤보 — 캠페인은 스테이지마다 S.maxCombo가 0으로 시작해 리포트에 마지막 스테이지 콤보만 남던 것 */
    };
    save.plays = Math.min(PLAYS_CAP, (save.plays || 0) + 1);
    writeSave();
    startStage(si);
  }

  function startStage(idx) {
    var list = stageList();
    var st = list[clamp(idx, 0, list.length - 1)];
    var energy = tier === 1 ? 5 : 4;
    if (mode === 'endless') energy = 3;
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
      round: null, step: null,
      energy: energy, maxEnergy: Math.max(energy, 1),
      score: (mode === 'campaign' && run && run.carry) ? run.carry : 0,
      scoreBase: (mode === 'campaign' && run && run.carry) ? run.carry : 0,
      combo: 0, maxCombo: 0, feverT: 0,
      comboBase: run ? (run.maxCombo || 0) : 0,   /* '이 스테이지 다시'로 되돌릴 때 쓸, 이 스테이지 시작 시점의 판 최고 콤보 */
      solved: 0, totalRounds: mode === 'campaign' ? st.rounds.length : 0,
      shake: 0, flash: 0, flashColor: '#ffd166',
      sub: { phase: 'run', wrongs: 0, doneT: 0, timedOut: false, lockT: 0, lockKind: '', revealT: 0 },
      stageStats: { attempts: 0, correct: 0, firstTry: 0, total: 0, misses: {} },
      timeLeft: 0, clock: 0, limitT: 0, readyT: 0.4, bannerT: 0,
      hits: [], sparks: [], beam: null,
      aim: null, multi: null, pick: null, tap: null, compare: null,
      boss: mode === 'campaign' && st.boss ? { hp: st.rounds.length, max: st.rounds.length, hit: 0 } : null,
      chipsSig: '', allOn: false,
      drawnBase: (run && run.drawn) ? run.drawn.length : 0,   /* '이 스테이지 다시'로 되돌릴 때 이번 스테이지에 그린 포물선만 지우려는 기준 */
      trapOrder: mode === 'challenge' ? D.trapOrder(tier === 1) : null
    };
    layout();
    show('play');
    /* 새 스테이지·새 판은 피버 0부터 — 피버 중 '이 스테이지 다시'·'처음부터 다시'를 누르면
       새 S의 feverT는 0인데 body.fever 금빛 테두리가 남았다 */
    document.body.classList.remove('fever');
    syncHud(); syncSide(); syncChips();
    requestAnimationFrame(layout);
    if (mode === 'campaign' || mode === 'timeattack') beginRound(0);
    else nextGenerated();
    showBanner();
    SFX.play(S.boss ? 'bossSpawn' : 'start');
    if (SFX.bgmStart) SFX.bgmStart();
  }

  function curStage() { var list = stageList(); return list[S ? S.stageIdx : 0] || list[0]; }
  function stageName() {
    if (mode === 'campaign') return curStage().name;
    if (mode === 'timeattack') return '60초 타임어택';
    if (mode === 'endless') return '무한 조준';
    return '챌린지 조준';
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
    if (el.play_head) el.play_head.classList.add('banner-on');
    if (S) S.bannerT = (ms || 1900) / 1000;
    clearTimeout(showBanner._t);
    showBanner._t = setTimeout(function () {
      if (el.stage_banner) el.stage_banner.classList.remove('on');
      if (el.play_head) el.play_head.classList.remove('banner-on');
    }, ms || 1900);
  }

  /* -------------------------------------------------------------- 라운드/스텝 */
  function setPrompt(html) { el.prompt.innerHTML = html || ''; }

  function clockFor(st) {
    var type = st && st.type ? st.type : 'aim';
    var base;
    if (type === 'aim') base = st.lever ? 42 : (st.dragMove ? 30 : 24);
    else if (type === 'pick') base = (st.opts && st.opts.length >= 3) ? 22 : 16;
    else if (type === 'multi') base = 22;
    else base = 20;
    if (tier === 1) base = Math.round(base * 1.5 * 10) / 10;   /* 1단계(쉬움)는 제한 시간 1.5배 — 2단계는 기존 그대로 */
    if (mode === 'timeattack') return Math.max(11, base * 0.64);
    if (mode === 'challenge') return Math.max(12, base * 0.7);
    if (mode === 'endless') return Math.max(9, base * 0.8 - Math.floor(S.solved / 3) * 1.2);
    return base;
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
    if (mode === 'challenge') r = D.genTrap(S.trapOrder ? S.trapOrder[S.solved % 5] : S.solved, tier === 1);
    else r = D.genRound(lv, tier === 1);
    S.rounds.push(r);
    S.roundIdx = S.rounds.length - 1;
    S.round = r;
    beginStep(r.step);
  }

  function startVal(key, st) {
    var ans = st[key];
    if (key === 'a') {
      var opts = [1, 0.5, -1, 2, -2, 3];
      for (var i = 0; i < opts.length; i++) if (Math.abs(opts[i] - ans) > 1e-9) return opts[i];
      return 1;
    }
    return ans === 0 ? 1 : 0;
  }

  function shuffled(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  /* 선택지·후보 점의 자리가 늘 1번이 되지 않게 문항마다 한 번 섞는다 — 원본 data는 건드리지 않는다 */
  function freshStep(st) {
    if (!st) return st;
    if (st.type === 'pick' || st.type === 'multi') {
      if (!st.opts || st.opts.length < 2) return st;
      var c = {}; Object.keys(st).forEach(function (k) { c[k] = st[k]; });
      c.opts = shuffled(st.opts);
      return c;
    }
    if (st.type === 'tapdot' && st.dots && st.dots.length > 1) {
      var c2 = {}; Object.keys(st).forEach(function (k) { c2[k] = st[k]; });
      var okDot = st.dots[st.ok] || st.dots[0];
      c2.dots = shuffled(st.dots);
      c2.ok = Math.max(0, c2.dots.indexOf(okDot));
      return c2;
    }
    return st;
  }

  var stepAt = 0;
  /* 아래 조작 안내 문장 — 문항 종류에 맞는 키만 보여준다 */
  function setPadhint() {
    if (!el.padhint || !S || !S.step) return;
    var st = S.step, ph;
    if (st.type === 'aim') {
      ph = (st.lever && S.aim && !S.aim.leverOn)
        ? '<b>변환 레버를 먼저 당기세요</b><i>·</i><kbd>T</kbd> 또는 레버 탭'
        : '<b>손잡이를 밀어 조준</b><i>·</i><kbd>← →</kbd> a <i>·</i><kbd>Shift+← →</kbd> p <i>·</i><kbd>↑ ↓</kbd> q <i>·</i><kbd>Enter</kbd> 발사';
    } else if (st.type === 'pick') {
      var npk = (st.opts && st.opts.length) || 3;
      ph = '<b>카드를 고르세요</b><i>·</i>' + (function () {
        var ks = '';
        for (var pi = 1; pi <= Math.min(3, npk); pi++) ks += '<kbd>' + pi + '</kbd> ';
        return ks;
      })() + '또는 카드 탭';
    } else if (st.type === 'multi') {
      ph = '<b>해당하는 카드를 모두 고른 뒤 발사</b><i>·</i><kbd>1</kbd>~<kbd>4</kbd> <i>·</i><kbd>Enter</kbd> 발사';
    } else {
      ph = '<b>점 A · B 중 포물선 위의 점을 탭</b><i>·</i><kbd>1</kbd> <kbd>2</kbd>';
    }
    if (el.padhint._h !== ph) { el.padhint._h = ph; el.padhint.innerHTML = ph; }
  }
  function beginStep(st) {
    st = freshStep(st);
    stepAt = now();
    S.step = st;
    S.clock = clockFor(st);
    S.timeLeft = S.clock;
    S.readyT = 0.35;
    S.sub = { phase: 'run', wrongs: 0, doneT: 0, settled: false, timedOut: false, lockT: 0, lockKind: '', revealT: 0 };
    S.baseAsk = st.ask || '';
    if (el.feed) el.feed.className = 'feed';
    document.body.classList.remove('feed-on');
    S.sparks = []; S.beam = null; S.allOn = false; S.compare = null;
    S.aim = null; S.multi = null; S.pick = null; S.tap = null;

    if (st.type === 'aim') {
      S.aim = {
        a: st.aLock ? st.a : startVal('a', st),
        p: st.pLock ? st.p : startVal('p', st),
        q: st.qLock ? st.q : startVal('q', st),
        drag: null, done: false,
        leverOn: !st.lever, leverK: st.lever ? 0 : 1,
        eqCur: '', eqPrev: '', eqAt: -9, dragStart: null
      };
      S.aim.eqCur = A.eqString(S.aim.a, S.aim.p, S.aim.q);
      S.aim.eqPrev = S.aim.eqCur;
      setPrompt(st.lever
        ? (st.leverAsk || '아래 <b>변환 레버(T)</b>를 당겨 일반형을 표준형으로 접으세요')
        : (st.ask || '세 손잡이로 표적을 꿰뚫으세요'));
    } else if (st.type === 'multi') {
      S.multi = { sel: st.opts.map(function () { return false; }), phase: 'idle' };
      setPrompt(st.ask || '해당하는 카드를 모두 고르고 발사하세요');
    } else if (st.type === 'pick') {
      S.pick = { pick: -1, phase: 'idle' };
      setPrompt(st.ask || '카드를 고르세요');
    } else {
      S.tap = { pick: -1, phase: 'idle' };
      setPrompt(st.ask || '포물선이 지나는 점을 레이더에서 탭하세요');
    }
    syncHud(); syncSide(); syncChips(); setPadhint();
    if (screen === 'play') requestAnimationFrame(layout);
  }

  function nextRound() {
    if (mode !== 'campaign') {
      if (mode === 'challenge' && S.solved >= 5) { endRun('done'); return; }
      if (mode === 'endless' || mode === 'challenge') S.stageIdx = Math.min(4, Math.floor(S.solved / 3));
      if (mode === 'timeattack') {
        var nxt = S.roundIdx + 1;
        if (nxt >= S.rounds.length) {
          S.rounds = S.rounds.concat(D.timeAttackPool(tier === 1));
        }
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
    syncHud(); syncSide();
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
        toast('레이더 코어 재충전 — 칸 ' + S.energy);
        renderHearts();
      } else if (mode === 'endless' || mode === 'challenge') {
        /* 일시정지·오답 연출 중이면 미루고, 판이 바뀌면 끊는다 */
        var curS = S;
        (function waitEnd() {
          setTimeout(function () {
            if (S !== curS || S.phase !== 'run') return;
            if (S.paused || S.sub.lockT > 0) { waitEnd(); return; }
            endRun('line');
          }, 700);
        })();
      }
    }
  }
  function renderFeed(kind, title, note, code) {
    var f = el.feed;
    if (!f) return;
    /* 피드백 배너가 떠 있는 동안에는 토스트가 배너 글자 위로 겹치지 않게 위로 비켜 둔다(body.feed-on) */
    f.className = 'feed on' + (kind === 'good' ? ' good' : '');
    document.body.classList.add('feed-on');
    f.innerHTML = '<span class="ft">' + esc(title) + (code ? ' · ' + esc(code) : '') + '</span><span class="fb">' + escKeepB(note) + '</span>';
    clearTimeout(renderFeed._t);
    renderFeed._t = setTimeout(function () { f.className = 'feed'; document.body.classList.remove('feed-on'); }, 3600);
  }

  /* --- 표적 상태: 포물선 위에 있는가 ------------------------------------- */
  function onCurve(tp) {
    var aim = S.aim;
    var dx = tp.x - aim.p;
    return Math.abs(aim.a * dx * dx + aim.q - tp.y) < 1e-6;
  }
  function allOn() {
    var st = S.step;
    if (!st || st.type !== 'aim' || !S.aim || !S.aim.leverOn) return false;
    for (var i = 0; i < st.targets.length; i++) if (!onCurve(st.targets[i])) return false;
    return true;
  }

  function parabOf(st) {
    if (!st) return null;
    if (st.type === 'aim') return { a: st.a, p: st.p, q: st.q };
    if (st.type === 'tapdot' && st.parab) return st.parab;
    if (st.type === 'pick') {
      for (var i = 0; i < st.opts.length; i++) {
        if (st.opts[i].ok && st.opts[i].plot && st.opts[i].plot.kind === 'parab') return st.opts[i].plot;
      }
    }
    if (st.type === 'multi') {
      for (var j = 0; j < st.opts.length; j++) {
        if (st.opts[j].ok && st.opts[j].plot && st.opts[j].plot.kind === 'parab') return st.opts[j].plot;
      }
    }
    return null;
  }

  /* --- 레버 ------------------------------------------------------------ */
  function pullLever() {
    if (!S || S.paused || S.sub.phase !== 'run' || !S.step || !S.step.lever || !S.aim) return;
    if (S.aim.leverOn || S.aim.leverK > 0) return;
    S.aim.leverK = 0.0001;
    SFX.play('lever');
  }

  /* --- 발사 ------------------------------------------------------------ */
  function fire() {
    if (!S || S.paused || S.sub.phase !== 'run' || !S.step) return;
    if (S.sub.lockT > 0 || S.sub.revealT > 0) return;
    SFX.unlock();
    var st = S.step;
    if (st.type === 'aim') fireAim(st);
    else if (st.type === 'multi') fireMulti(st);
    else if (st.type === 'pick') { if (S.pick.pick >= 0) judgePick(S.pick.pick); else toast('카드를 먼저 고르세요'); }
    else if (st.type === 'tapdot') {
      /* 점은 레이다에서 바로 탭해 판정한다 — 발사 키는 고른 점이 있을 때만 */
      if (S.tap && S.tap.pick >= 0) judgeTapDot(S.tap.pick);
      else toast('레이더의 점 A · B 중 하나를 탭하세요');
    }
  }

  function fireAim(st) {
    if (S.aim.done) return;
    if (S.sub.lockT > 0) return;
    if (st.lever && !S.aim.leverOn) { toast('먼저 변환 레버를 당기세요'); return; }
    if (allOn()) {
      S.aim.done = true;
      S.allOn = true;
      S.compare = null;
      st.targets.forEach(function (tp) { burst(tp); });
      addScore(110 + 25 * st.targets.length);
      S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
      if (run && S.combo > (run.maxCombo || 0)) run.maxCombo = S.combo;
      if (S.combo >= 3 && S.feverT <= 0) triggerFever();
      bumpPill();
      S.flash = 0.3; S.flashColor = '#ffe9a8';
      SFX.play('fire');
      var curS = S;
      setTimeout(function () { if (screen === 'play' && S === curS && !S.paused) SFX.play('pierce'); }, 90);
      var eqNow = A.eqString(S.aim.a, S.aim.p, S.aim.q);
      renderFeed('good', '명중 — ' + eqNow, (st.note || '') + (st.steps ? '  ' + st.steps : ''), '');
      S.sub.phase = 'done';
      S.sub.doneT = 0.95;
      settleRound(true);
    } else {
      var eqNow2 = A.eqString(S.aim.a, S.aim.p, S.aim.q);
      S.beam = { t: 0, atY: S.aim.q, atX: S.aim.p, dir: st.targets[0].y > S.aim.q ? 1 : -1 };
      S.compare = { a: st.a, p: st.p, q: st.q };
      SFX.play('fire');
      var curS = S;
      setTimeout(function () { if (screen === 'play' && S === curS && !S.paused) SFX.play('beamMiss'); }, 60);
      var near = st.targets[0];
      var advice = (st.aLock && st.pLock) ? 'q 손잡이를 1칸씩 움직여 보세요.'
        : (st.aLock && st.qLock) ? 'p 손잡이를 1칸씩 움직여 보세요.'
          : st.aLock ? 'p를 먼저 맞추고, q로 높이를 맞춰 보세요.'
            : 'a로 폭을 맞추고, p·q로 꼭짓점을 옮겨 보세요.';
      addMiss(st.code || 'square-value-miss', '빔이 표적을 비껴갔어요',
        advice + ' 지금 식은 ' + eqNow2 + ' — 표적 ' + D.fmtPt(near) + '이 궤적 위에 없어요. ' + (st.note || ''));
      /* 빔이 흘러가는 동안은 제한 시간을 멈추고 재발사를 막는다(연출 뒤 update가 afterWrong으로 잇는다) */
      S.sub.lockT = 0.95; S.sub.lockKind = 'aim';
    }
  }

  function fireMulti(st) {
    if (S.multi.phase !== 'idle') return;
    var bad = -1, missing = false;
    for (var i = 0; i < st.opts.length; i++) {
      if (S.multi.sel[i] && !st.opts[i].ok) bad = i;
      if (!S.multi.sel[i] && st.opts[i].ok) missing = true;
    }
    if (bad < 0 && !missing) {
      S.multi.phase = 'ok';
      addScore(140 + comboBonus(9));
      S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
      if (run && S.combo > (run.maxCombo || 0)) run.maxCombo = S.combo;
      if (S.combo >= 3 && S.feverT <= 0) triggerFever();
      SFX.play('pierce');
      S.flash = 0.26; S.flashColor = '#fff0c9';
      renderFeed('good', '판정 통과', (st.note || '') + (st.steps ? '  ' + st.steps : ''), '');
      S.sub.phase = 'done'; S.sub.doneT = 0.85;
      settleRound(true);
    } else {
      S.multi.phase = 'bad';
      var code = bad >= 0 ? (st.opts[bad].code || st.code) : (st.code || 'quadratic-vs-linear');
      addMiss(code, bad >= 0 ? '해당하지 않는 카드가 섞였어요' : '맞는 카드를 하나 놓쳤어요',
        (st.note || '') + (st.steps ? '  ' + st.steps : ''));
      S.sub.lockT = 1.0; S.sub.lockKind = 'multi';
    }
  }

  function judgePick(i) {
    var st = S.step;
    if (!st || st.type !== 'pick' || !S.pick || S.pick.phase !== 'idle' || S.sub.phase !== 'run') return;
    /* 시간 초과 뒤 정답 공개(0.8초) 중에 탭한 카드는 받지 않는다 */
    if (S.sub.revealT > 0) return;
    if (!st.opts[i]) return;
    S.pick.pick = i;
    var opt = st.opts[i];
    if (opt.ok) {
      S.pick.phase = 'ok';
      addScore(100 + comboBonus(9));
      S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
      if (run && S.combo > (run.maxCombo || 0)) run.maxCombo = S.combo;
      if (S.combo >= 3 && S.feverT <= 0) triggerFever();
      SFX.play('pierce');
      S.flash = 0.26; S.flashColor = '#fff0c9';
      renderFeed('good', '정답 — ' + stripTags(opt.label), (st.note || '') + (st.steps ? '  ' + st.steps : ''), '');
      S.sub.phase = 'done'; S.sub.doneT = 0.9;
      settleRound(true);
    } else {
      S.pick.phase = 'bad';
      addMiss(opt.code || st.code || 'quadratic-vs-linear', '다른 카드를 골랐어요',
        (st.note || '') + (st.steps ? '  ' + st.steps : ''));
      S.sub.lockT = 1.0; S.sub.lockKind = 'pick';
    }
  }

  function judgeTapDot(i) {
    var st = S.step;
    if (!st || st.type !== 'tapdot' || !S.tap || S.tap.phase !== 'idle' || S.sub.phase !== 'run') return;
    /* 시간 초과 뒤 정답 공개(0.8초) 중에 탭한 점은 받지 않는다 */
    if (S.sub.revealT > 0) return;
    if (!st.dots[i]) return;
    S.tap.pick = i;
    if (i === st.ok) {
      S.tap.phase = 'ok';
      addScore(130 + comboBonus(9));
      S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
      if (run && S.combo > (run.maxCombo || 0)) run.maxCombo = S.combo;
      if (S.combo >= 3 && S.feverT <= 0) triggerFever();
      SFX.play('pierce');
      S.flash = 0.3; S.flashColor = '#ffe9a8';
      burst(st.dots[i]);
      renderFeed('good', '정답 — ' + D.fmtPt(st.dots[i]), (st.note || '') + (st.steps ? '  ' + st.steps : ''), '');
      S.sub.phase = 'done'; S.sub.doneT = 0.9;
      settleRound(true);
    } else {
      S.tap.phase = 'bad';
      addMiss(st.code || 'sign-a', '그 점은 포물선 위에 없어요',
        '식을 확인해 보세요. ' + (st.note || '') + (st.steps ? '  ' + st.steps : ''));
      SFX.play('beamMiss');
      S.sub.lockT = 0.95; S.sub.lockKind = 'tapdot';
    }
  }

  function burst(tp) {
    var g = S && S._radar;
    if (!g || !tp) return;
    var cx = g.px(tp.x), cy = g.py(tp.y);
    for (var i = 0; i < 18; i++) {
      var ang = Math.random() * Math.PI * 2;
      var sp = 50 + Math.random() * 90;
      S.sparks.push({
        x: cx, y: cy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 30,
        r: 1.2 + Math.random() * 2.2, t: 0, dur: 0.5 + Math.random() * 0.4
      });
    }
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
      var pv = parabOf(S.step);
      if (pv && run.drawn && run.drawn.length < 40) {
        run.drawn.push({ a: pv.a, p: Math.round(pv.p), q: Math.round(pv.q), label: S.round ? S.round.q : '' });
      }
    }
    if (ok) {
      S.solved++;
    }
    if (S.boss) {
      /* 보스 띠는 문항을 하나 끝낼 때마다 한 칸씩 준다(정답 공개로 넘어간 문항도 포함) */
      S.boss.hp = Math.max(0, S.boss.hp - 1);
      if (ok) {
        S.boss.hit = 0.35;
        SFX.play('bossHit');
        var curS = S;
        if (S.boss.hp === 0) setTimeout(function () { if (S === curS && S.boss && screen === 'play' && !S.paused) SFX.play('bossDown'); }, 220);
      }
    }
    syncHud(); syncSide();
  }

  function hintOf(st) {
    if (!st) return '';
    if (st.type === 'aim') return '정답은 ' + D.fmtQuad(st.a, st.p, st.q) + ' · ' + (st.steps || '');
    if (st.type === 'multi') {
      var okL = st.opts.filter(function (o) { return o.ok; }).map(function (o) { return o.label; }).join(' , ');
      return '정답은 ' + okL + '. ' + (st.steps || '');
    }
    if (st.type === 'pick') {
      var p = st.opts.filter(function (o) { return o.ok; })[0];
      return '정답은 ' + stripTags(p ? p.label : '') + '. ' + (st.steps || '');
    }
    if (st.type === 'tapdot') return '정답은 ' + D.fmtPt(st.dots[st.ok]) + '. ' + (st.steps || '');
    return '';
  }

  function revealAndAdvance(st) {
    if (!S || S.sub.phase !== 'run') return;
    S.sub.phase = 'done';
    S.sub.lockT = 0; S.sub.lockKind = '';
    S.sub.doneT = 1.8;
    if (st.type === 'aim') {
      S.aim.a = st.a; S.aim.p = st.p; S.aim.q = st.q;
      S.aim.done = true; S.aim.leverOn = true; S.aim.leverK = 1;
      S.aim.eqCur = A.eqString(st.a, st.p, st.q); S.aim.eqPrev = S.aim.eqCur; S.aim.eqAt = -9;
      S.allOn = true;
      S.compare = null;
      st.targets.forEach(function (tp) { burst(tp); });
    }
    if (st.type === 'tapdot') { S.tap.pick = st.ok; S.tap.phase = 'ok'; }
    if (st.type === 'pick') { S.pick.pick = st.opts.findIndex(function (o) { return o.ok; }); S.pick.phase = 'ok'; }
    if (st.type === 'multi') { S.multi.sel = st.opts.map(function (o) { return !!o.ok; }); S.multi.phase = 'ok'; }
    settleRound(false);
    renderFeed('good', '정답 확인', hintOf(st), '');
    syncHud(); syncSide(); syncChips();
  }

  /* 오답 연출이 끝났을 때 — 정답 공개로 넘어가거나 남은 기회를 주고 다시 연다 */
  function afterWrong() {
    var st = S && S.step;
    if (!st || S.sub.phase !== 'run' || S.phase !== 'run') return;
    S.sub.lockT = 0;
    if (S.sub.wrongs >= maxWrongs()) { revealAndAdvance(st); return; }
    /* 코어가 다 닳은 무한·챌린지는 다음 기회를 주지 않고 판을 끝낸다 —
       예전에는 loseEnergy의 waitEnd(700ms 재확인)가 끝나기 전 약 0.4초 동안 다시 답할 수 있어,
       챌린지에서 실수 1회 뒤 정답을 맞혀 살아남고 'NEW BEST'가 찍혔다 */
    if ((mode === 'endless' || mode === 'challenge') && S.energy <= 0) { endRun('line'); return; }
    if (S.sub.lockKind === 'multi' && S.multi) S.multi.phase = 'idle';
    else if (S.sub.lockKind === 'pick' && S.pick) { S.pick.phase = 'idle'; S.pick.pick = -1; }
    else if (S.sub.lockKind === 'tapdot' && S.tap) { S.tap.phase = 'idle'; S.tap.pick = -1; }
    S.timeLeft = S.sub.lockKind === 'pick' ? missTime(0.6, 5) : missTime(0.62, 6);
    S.sub.lockKind = '';
    syncChips(); syncSide();
  }

  /* ------------------------------------------------------------------ 업데이트 */
  function update(dt) {
    if (!S || S.paused) return;
    S.t += dt;
    if (S.bannerT > 0) S.bannerT = Math.max(0, S.bannerT - dt);
    if (S.feverT > 0) { S.feverT -= dt; if (S.feverT <= 0) document.body.classList.remove('fever'); }
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 1.7);
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 1.9);
    if (S.boss && S.boss.hit > 0) S.boss.hit = Math.max(0, S.boss.hit - dt * 2);
    if (S.beam) { S.beam.t += dt; if (S.beam.t > 0.7) S.beam = null; }
    S.sparks.forEach(function (p) { p.t += dt; });
    S.sparks = S.sparks.filter(function (p) { return p.t < p.dur; });

    /* 변환 레버 당김 애니메이션 */
    if (S.aim && !S.aim.leverOn && S.aim.leverK > 0) {
      S.aim.leverK += dt / 0.9;
      if (S.aim.leverK >= 1) {
        S.aim.leverK = 1;
        S.aim.leverOn = true;
        SFX.play('formula');
        setPrompt(S.baseAsk);
        toast('표준형으로 접혔어요 — 이제 손잡이로 맞추세요');
        syncChips(); setPadhint();
        requestAnimationFrame(layout);
      }
    }
    /* 식은 반 박자 늦게 갱신 — 포물선이 먼저 움직인다 */
    if (S.aim && S.aim.leverOn) {
      var eqNow = A.eqString(S.aim.a, S.aim.p, S.aim.q);
      if (eqNow !== S.aim.eqCur) {
        S.aim.eqPrev = S.aim.eqCur;
        S.aim.eqCur = eqNow;
        S.aim.eqAt = S.t;
      }
    }

    /* 60초 타임어택 — 판이 시작된 뒤 실제로 흐른 시간으로 센다(배너·일시정지 동안만 멈춤) */
    if (mode === 'timeattack' && S.phase === 'run' && S.bannerT <= 0) {
      S.limitT += dt;
      if (S.limitT >= 60) { endRun('time'); return; }
    }

    if (S.sub.phase === 'done') {
      S.sub.doneT -= dt;
      if (S.sub.doneT <= 0) nextRound();
      return;
    }
    if (S.sub.revealT > 0) {
      S.sub.revealT -= dt;
      if (S.sub.revealT <= 0) revealAndAdvance(S.step);
      return;
    }
    if (!S.step) return;
    if (S.readyT > 0) { S.readyT -= dt; return; }
    /* 오답 연출 중에는 제한 시간이 흐르지 않는다 — 시간 초과가 겹쳐 이중 감점되지 않게 */
    if (S.sub.lockT > 0) {
      S.sub.lockT = Math.max(0, S.sub.lockT - dt);
      if (S.sub.lockT > 0) return;
      afterWrong();
      return;
    }

    var wasOn = S.allOn;
    S.allOn = (S.step.type === 'aim') ? allOn() : false;
    if (S.step.type === 'aim' && S.allOn !== wasOn) {
      setPrompt(S.allOn ? (S.baseAsk + ' &nbsp;<b>— 발사!</b>') : S.baseAsk);
      if (S.allOn) SFX.play('select');
    }

    if (S.step.type === 'pick' && S.pick && S.pick.phase !== 'idle') return;
    if (S.step.type === 'tapdot' && S.tap && S.tap.phase !== 'idle') return;
    /* 스테이지 배너가 떠 있는 1.9초 동안은 문제 제한 시간을 세지 않는다 */
    if (S.bannerT > 0) return;
    S.timeLeft -= dt;
    if (S.timeLeft <= 0) { S.timeLeft = 0; timeOut(); }
  }

  function timeOut() {
    var st = S.step;
    if (!st || S.sub.phase !== 'run' || S.sub.timedOut) return;
    S.sub.timedOut = true;
    addMiss('time-out', '시간 초과 — 레이더가 식었어요', hintOf(st));
    SFX.play('timeout');
    /* 정답 공개까지의 0.8초도 update가 센다 — 일시정지·다시 시작에 끌려가지 않게 */
    S.sub.revealT = 0.8;
  }

  /* ------------------------------------------------------------------ 렌더 */
  function render() {
    var w = view.w, h = view.h;
    A.drawBackdrop(ctx, w, h, view.tall, S ? S.t : 0, {});
    if (!S) return;
    ctx.save();
    if (S.shake > 0 && S.sub.phase !== 'done') {
      var m = S.shake * 7;
      ctx.translate(Math.sin(S.t * 70) * m, Math.cos(S.t * 63) * m * 0.6);
    }
    var bb = B;
    if (S.boss) {
      var sh = clamp(B.h * 0.096, 28, 48);
      bb = { x: B.x, y: B.y + sh + 4, w: B.w, h: B.h - sh - 4 };
    }
    A.drawBoard(ctx, bb, {});
    S.hits = [];

    var st = S.step;
    var kind = !st ? 'aim' : (st.type === 'pick' || st.type === 'multi') ? st.type : (st.type === 'aim' ? 'aim' : 'tap');
    var L = A.layout(bb, view.tall, kind, { n: st && st.opts ? st.opts.length : 2 });
    A.deckHeader(ctx, bb, 'SKY ARCHERY · RADAR ' + stageBadge(),
      mode === 'timeattack' ? Math.ceil(Math.max(0, 60 - S.limitT)) + 's' : Math.ceil(Math.max(0, S.timeLeft)) + 's');

    if (S.boss) {
      var strip = { x: B.x + B.w * 0.015, y: B.y + B.h * 0.012, w: B.w * 0.97, h: clamp(B.h * 0.092, 28, 48) };
      A.drawBossStrip(ctx, strip, S.boss, S.t);
    }
    if (!st || !S.round) { ctx.restore(); return; }

    A.drawProblemCard(ctx, L.problem, S.round.q, {
      tag: st.lever ? 'BOSS · 변환 레버' : st.type === 'aim' ? (st.dragMove ? 'MOVE CONSOLE' : 'PARABOLA RADAR') : 'PARABOLA RADAR'
    });

    if (kind === 'aim') renderAim(L, st);
    else if (kind === 'tap') renderTap(L, st);
    else renderPlates(L, st);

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
      ctx.fillStyle = 'rgba(24,42,66,.10)';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  function renderAim(L, st) {
    var on = !!(S.aim && S.aim.leverOn && !S.aim.done);
    var done = !!(S.aim && S.aim.done);
    var targets = st.targets.map(function (tp) {
      var hot = on && onCurve(tp);
      /* 숨김 표적은 정답을 낸 뒤(done)에만 실제 좌표를 드러낸다 — 예전에는 표적이 금빛으로 켜지는
         순간(hot) 숨김을 풀어 발사 전에 '(2, ?)' 대신 '(2, 8)' 정답을 라벨로 보여 줬다. */
      var hide = (done || !tp.hide) ? undefined : tp.hide;
      return { x: tp.x, y: tp.y, on: hot, hit: done ? 1 : 0, label: hide };
    });
    var showTargets = !(st.lever && !S.aim.leverOn);
    var eqShow = (S.t - S.aim.eqAt < 0.16) ? S.aim.eqPrev : S.aim.eqCur;

    var g = A.drawRadar(ctx, L.radar, {
      gx: st.gx, gy: st.gy, t: S.t, hits: S.hits,
      parab: S.aim.leverOn ? { a: S.aim.a, p: S.aim.p, q: S.aim.q } : null,
      compare: S.compare,
      ghost: st.ghost,
      targets: showTargets ? targets : [],
      axis: !!(st.showAxis && S.aim.leverOn),
      glow: S.allOn,
      beam: S.beam,
      dragHint: !!(st.dragMove && S.aim.leverOn && !S.aim.done && S.sub.phase === 'run')
    });
    S._radar = g;
    A.drawKnobs(ctx, L.console, {
      a: S.aim.a, p: S.aim.p, q: S.aim.q,
      aLock: st.aLock, pLock: st.pLock, qLock: st.qLock,
      aRange: st.aRange, pRange: st.pRange, qRange: st.qRange,
      dragging: S.aim.drag, t: S.t, hits: S.hits, hitAll: S.allOn,
      eq: eqShow,
      /* R8 — 보스 ⑤ 변환 레버 노출 설계: 레버를 당기면 일반형이 접히긴 하지만, 그 순간 정답
         표준형(예: y = (x − 2)² − 3)을 그대로 보여 주어 '…꼴로 고치면?'의 답이 조작 없이 드러났다.
         이제 접힘 카드는 지금 손잡이로 만든 내 포물선의 표준형(라이브 식과 같음)만 보여 주고,
         '접힘 ✓ 정답 표준형'은 표적을 모두 맞춰 발사했을 때(또는 정답 공개 때) 확인으로 띄운다. */
      folded: (st.lever && S.aim.leverOn && S.aim.done) ? st.lever.std : '',
      lever: st.lever ? { on: S.aim.leverOn, k: S.aim.leverK, general: st.lever.general,
        /* 접힘 애니메이션의 도착 식도 정답이 아닌 현재 내 표준형 */
        std: S.aim.done ? st.lever.std : A.eqString(S.aim.a, S.aim.p, S.aim.q) } : null
    });
  }

  function renderTap(L, st) {
    var o = {
      gx: st.gx, gy: st.gy, t: S.t, hits: S.hits,
      parab: st.parab, targets: [],
      dots: st.dots, dotSel: S.tap.pick,
      /* 첫 오답에서는 고른 점만 붉게 — 아직 남은 기회가 있으니 정답 점은 알려 주지 않는다 */
      dotState: S.tap.phase === 'idle' ? null : st.dots.map(function (d, i) {
        return S.tap.phase === 'ok' ? i === st.ok : (i === S.tap.pick ? false : undefined);
      })
    };
    S._radar = A.drawRadar(ctx, L.radar, o);
    var msg = '점 A · B 중 포물선 위의 점을 탭하세요  ·  1 2';
    A.txt(ctx, msg, L.radar.x + L.radar.w / 2, L.radar.y + L.radar.h - 4, Math.min(10.5, L.radar.h * 0.035), '#5b7089', 700, 'center');
  }

  function renderPlates(L, st) {
    var i;
    if (st.type === 'pick') {
      for (i = 0; i < st.opts.length; i++) {
        var state = 'idle';
        if (S.pick.pick === i) state = S.pick.phase === 'ok' ? 'ok' : (S.pick.phase === 'bad' ? 'bad' : 'idle');
        /* 정답 카드는 맞혔거나 정답 공개일 때만 초록으로 — 첫 오답에 답이 새지 않게 */
        if (S.pick.phase === 'ok' && st.opts[i].ok) state = 'ok';
        A.drawPlate(ctx, L.plates[i], st.opts[i].label, {
          state: state, i: i, key: String(i + 1), line: st.opts[i].line, hits: S.hits, plot: st.opts[i].plot
        });
      }
    } else {
      for (i = 0; i < st.opts.length; i++) {
        var sel = S.multi.sel[i];
        var stt2 = 'idle';
        if (S.multi.phase === 'ok') stt2 = st.opts[i].ok ? 'ok' : 'idle';
        else if (S.multi.phase === 'bad' && sel) stt2 = st.opts[i].ok ? 'ok' : 'bad';
        A.drawPlate(ctx, L.plates[i], st.opts[i].label, {
          state: stt2, i: i, sel: sel, key: String(i + 1), hits: S.hits, plot: st.opts[i].plot
        });
      }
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
    if (el.hud_time) {
      el.hud_time.classList.add('on');
      /* 타임어택은 60초 전체 기준 — 화면을 열자마자 HTML 기본값(22)이 잠깐 보이지 않게 여기서도 맞춘다 */
      el.hud_time.textContent = Math.ceil(mode === 'timeattack' ? Math.max(0, 60 - S.limitT) : Math.max(0, S.timeLeft)) + '초';
      el.hud_time.classList.toggle('hot', mode === 'timeattack' ? (60 - S.limitT) < 11 : S.timeLeft < 3.2);
    }
    if (el.boss_tag) el.boss_tag.classList.remove('on');
    var dotsHtml = stageList().map(function (s, i) {
      var on = mode === 'campaign' && i <= S.stageIdx;
      return '<i class="' + (on ? 'on' : '') + '"></i>';
    }).join('');
    if (S._dotsHtml !== dotsHtml) { S._dotsHtml = dotsHtml; el.hud_dots.innerHTML = dotsHtml; }
    if (el.res_kills) el.res_kills.textContent = S.solved + (mode === 'campaign' ? '/' + S.totalRounds : '');
    if (el.res_combo) el.res_combo.textContent = S.combo;
    if (el.hud_score) el.hud_score.textContent = S.score;
    renderHearts();
    syncTimer();
  }
  function syncTimer() {
    if (!S || !el.timerfill) return;
    var pct;
    if (mode === 'timeattack') pct = clamp(1 - S.limitT / 60, 0, 1);
    else pct = clamp(S.timeLeft / (S.clock || 1), 0, 1);
    /* 매 프레임 같은 값을 다시 쓰지 않게 — 바뀔 때만 스타일을 건드린다 */
    var w = Math.round(pct * 100);
    if (el.timerfill._w !== w) { el.timerfill._w = w; el.timerfill.style.width = w + '%'; }
    var low = pct < 0.3;
    if (el.timerfill._low !== low) {
      el.timerfill._low = low;
      el.timerfill.style.background = low
        ? 'linear-gradient(90deg,#e0704e,#ffb08a)'
        : 'linear-gradient(90deg,#ffe08a,#e0a300)';
    }
  }
  function renderHearts(lost) {
    if (!el.hud_energy) return;
    if (mode === 'timeattack') { if (el.hud_energy._h !== '') { el.hud_energy._h = ''; el.hud_energy.innerHTML = ''; } return; }
    var out = '';
    for (var i = 0; i < S.maxEnergy; i++) {
      var on = i < S.energy;
      var cls = 'h' + (on ? '' : ' off') + (lost && i === S.energy ? ' lost' : '');
      out += '<span class="' + cls + '">▮</span>';
    }
    if (lost || el.hud_energy._h !== out) { el.hud_energy._h = out; el.hud_energy.innerHTML = out; }
  }

  function targetLabelForSide() {
    var st = S && S.step;
    if (!st) return '—';
    if (st.type === 'aim') return st.lever && !S.aim.leverOn ? '변환 레버' : st.dragMove ? '이동 콘솔' : '세 손잡이 조준';
    if (st.type === 'pick') return '카드 판정';
    if (st.type === 'multi') return '분류';
    return '지나는 점 찍기';
  }

  function syncSide() {
    if (!el.side_guide_stage || !S) return;
    var stg = curStage();
    el.side_guide_stage.textContent = (mode === 'campaign' ? stg.badge + ' ' + stg.name : stageName());
    el.side_guide.innerHTML =
      '<div class="pk-kv"><span>문항</span><b>' + (mode === 'campaign' ? (S.roundIdx + 1) + '/' + S.totalRounds : S.solved + 1) + '</b></div>' +
      '<div class="pk-kv"><span>목표</span><b>' + targetLabelForSide() + '</b></div>';
    var acc0 = S.stageStats.attempts ? Math.round(S.stageStats.correct / S.stageStats.attempts * 100) : 0;
    /* R8: 사이드 패널도 리포트·클리어 카드와 같은 판(run) 전체 기준 — 이번 스테이지만의 값이면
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
      '<div class="pk-prog-top"><b>' + (mode === 'campaign' ? S.solved + '/' + S.totalRounds : S.solved) + '</b><span>꿰뚫은 표적</span></div>';
    el.side_run.innerHTML =
      '<div class="pk-stat"><span>점수</span><b>' + S.score + '</b></div>' +
      '<div class="pk-stat"><span>정답률</span><b>' + (hasRun ? acc0 + '%' : '—') + '</b></div>' +
      '<div class="pk-stat"><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
      '<div class="pk-stat"><span>코어</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
    el.side_concept.innerHTML =
      '<div class="pk-f pk-conc-row">' + (stg.concept || '') + '</div>' +
      '<div class="pk-f"><b>이번 문제</b><em>' + esc(S.round ? S.round.q : '') + '</em></div>';
    var codes = Object.keys(S.stageStats.misses).map(function (k) { return { k: k, c: S.stageStats.misses[k] }; })
      .sort(function (a, b) { return b.c - a.c; }).slice(0, 3);
    el.side_codes.innerHTML = codes.length
      ? codes.map(function (x) {
        var c = D.CODES[x.k] || { label: x.k };
        return '<div class="pk-f"><b>' + esc(c.label) + '</b><em>' + x.c + '회</em></div>';
      }).join('')
      : '<div class="pk-f"><b>아직 없음</b><em>레이더가 깨끗해요</em></div>';
  }

  /* ------------------------------------------------------------------ 칩 */
  function syncChips() {
    if (!el.chips || !S) return;
    var st = S.step;
    var html = '', cls = 'chips';
    if (!st) html = '';
    else if (st.type === 'aim') {
      if (st.lever && !S.aim.leverOn) {
        cls = 'chips on one';
        html = '<button class="chip scan" id="chip-lever" data-act="lever" type="button"><b>T</b><span>표준형 변환 레버 당기기</span></button>';
      } else {
        cls = 'chips on seven';
        html = '<button class="chip" data-act="aMinus" type="button"><b>−</b><span>a</span></button>' +
          '<button class="chip" data-act="aPlus" type="button"><b>+</b><span>a</span></button>' +
          '<button class="chip" data-act="pMinus" type="button"><b>−</b><span>p</span></button>' +
          '<button class="chip" data-act="pPlus" type="button"><b>+</b><span>p</span></button>' +
          '<button class="chip" data-act="qMinus" type="button"><b>−</b><span>q</span></button>' +
          '<button class="chip" data-act="qPlus" type="button"><b>+</b><span>q</span></button>' +
          '<button class="chip scan" id="chip-fire" data-act="fire" type="button"><b>◉</b><span>발사</span></button>';
      }
    } else if (st.type === 'multi') {
      cls = 'chips on twoo';
      html = '<button class="chip scan" id="chip-fire" data-act="fire" type="button"><b>◉</b><span>발사</span></button>' +
        '<button class="chip" data-act="clear" type="button"><b>↺</b><span>다시 고르기</span></button>';
    } else if (st.type === 'pick') {
      cls = 'chips on ' + (st.opts.length === 3 ? 'three' : 'twoo');
      html = st.opts.map(function (o, i) {
        return '<button class="chip" data-act="opt' + i + '" type="button"><b>' + (i + 1) + '</b><span>' + esc(stripTags(o.label)) + '</span></button>';
      }).join('');
    } else {
      cls = 'chips on one';
      html = '<button class="chip scan" id="chip-fire" data-act="tap" type="button"><b>◉</b><span>점 A · B 중 하나를 탭</span></button>';
    }
    /* 카드 문항은 선택지 낱말까지 서명에 넣는다 — 같은 장수 pick 문항이 연달아 와도 칩 라벨이 이전 문항 것으로 남지 않게 */
    var optSig = (st && st.opts) ? st.opts.map(function (o) { return stripTags(o.label); }).join(',') : '';
    var sig = st ? st.type + '|' + (st.opts ? st.opts.length : '') + '|' + optSig + '|' + (st.targets ? st.targets.length : '') +
      '|' + (st.lever ? (S.aim && S.aim.leverOn ? 'on' : 'off') : '') : '';
    if (sig !== S.chipsSig) {
      S.chipsSig = sig;
      el.chips.className = cls;
      el.chips.innerHTML = html;
    }
    var f = document.getElementById('chip-fire');
    if (f) {
      var ready = (st && st.type === 'aim' && S.allOn) || (st && st.type === 'tapdot' && S.tap && S.tap.pick >= 0) || (st && st.type !== 'aim' && st.type !== 'tapdot');
      f.classList.toggle('hot', !!ready);
    }
  }

  function chipAct(act) {
    /* 준비 시간(S.readyT 0.35초)·스테이지 배너 유예(S.bannerT 1.9초) 중에는 칩으로도 답을 받지 않는다 —
       키보드·캔버스 탭과 같은 기준. 전에는 배너가 문제 안내를 가린 채로 탭이 들어가 오답이 났다 */
    if (!S || S.paused || S.phase !== 'run' || S.sub.phase !== 'run' || S.readyT > 0 || S.bannerT > 0) return;
    SFX.unlock();
    var st = S.step;
    if (!st) return;
    if (act === 'lever') { pullLever(); return; }
    if (act === 'fire') { fire(); return; }
    if (act === 'tap') { toast('레이더의 점 A · B 중 하나를 탭하세요'); return; }
    if (act === 'clear') { if (st.type === 'multi') { S.multi.sel = S.multi.sel.map(function () { return false; }); S.multi.phase = 'idle'; } return; }
    if (act === 'aMinus') { nudge('a', -0.5); return; }
    if (act === 'aPlus') { nudge('a', 0.5); return; }
    if (act === 'pMinus') { nudge('p', -1); return; }
    if (act === 'pPlus') { nudge('p', 1); return; }
    if (act === 'qMinus') { nudge('q', -1); return; }
    if (act === 'qPlus') { nudge('q', 1); return; }
    if (act.indexOf('opt') === 0) { judgePick(parseInt(act.slice(3), 10)); return; }
  }

  function nudge(key, dv) {
    var st = S.step;
    if (!st || st.type !== 'aim' || !S.aim || S.aim.done) return;
    if (st.lever && !S.aim.leverOn) { toast('먼저 변환 레버를 당기세요'); return; }
    var lockKey = key + 'Lock';
    if (st[lockKey]) {
      toast(key === 'a' ? '이번 문제는 a가 고정되어 있어요' : key === 'p' ? '이번 문제는 좌우(p)가 고정되어 있어요' : '이번 문제는 위아래(q)가 고정되어 있어요');
      return;
    }
    var range = st[key + 'Range'] || (key === 'a' ? [-3, 3] : [-4, 4]);
    var step = key === 'a' ? 0.5 : 1;
    var v = clamp(Math.round((S.aim[key] + dv) / step) * step, range[0], range[1]);
    if (Math.abs(v - S.aim[key]) > 1e-9) { S.aim[key] = v; SFX.play('tick'); }
  }

  /* ------------------------------------------------------------------ 클리어 */
  function accNow() { return S && S.stageStats.attempts ? S.stageStats.correct / S.stageStats.attempts : 1; }
  /* R8: 정답률은 판 전체(이어하기로 물려받은 판 포함) 기준 — 클리어 화면·사이드 패널이
     이번 스테이지 한 판만의 정답률을 보여 마지막 스테이지 클리어 100% 와 리포트 86%가
     서로 다른 값으로 찍히던 것 통일 */
  function runAcc() { return (run && run.attempts) ? run.correct / run.attempts : 0; }
  /* 판 전체 기준 최고 콤보 — 스테이지가 바뀌어도 이어 세고, 클리어 카드·사이드 패널·
     일시정지·리포트가 모두 같은 값을 쓴다 */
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
    S.sub.lockT = 0;
    if (SFX.bgmStop) SFX.bgmStop();
    SFX.play('clear');
    S.score += 180 + Math.max(0, S.energy) * 25;
    run.stages.push({
      badge: curStage().badge, name: curStage().name,
      firstTry: S.stageStats.firstTry, total: S.stageStats.total,
      attempts: S.stageStats.attempts, correct: S.stageStats.correct
    });
    var lv = lvKey();
    save.stageLv[lv] = Math.max(progStage(), S.stageIdx + 1);
    if (S.stageIdx + 1 >= stageList().length) { save.clearedLv[lv] = true; run.cleared = true; writeFinalBest(); }
    var prev = save.stageBestLv[lv][S.stageIdx];
    /* R8: 클리어 카드·스테이지별 최고 등급·이어지는 리포트가 모두 같은 판 전체(run) 기준 정답률 */
    var acc = run.attempts ? runAcc() : accNow();
    /* R8: 지금까지의 누적 걸린 시간을 단계별로 남기고, 클리어 화면 체류 시간은 빼고 여기서 멈춘다 */
    run.elapsedMs = Math.round(Math.min(ELAPSED_CAP, elapsed()));
    save.elapsedLv[lv] = run.elapsedMs;
    if (!prev || S.score > prev.score) save.stageBestLv[lv][S.stageIdx] = { score: S.score, grade: gradeOf(acc, S.score) };
    flushMisses();   /* 클리어 화면에서 바로 나가도 이 스테이지까지의 오개념이 기록실에 남게 */
    writeSave();
    var last = S.stageIdx + 1 >= stageList().length;
    run.carry = S.score;
    el.clear_badge.textContent = last ? '★' : curStage().badge;
    el.clear_title.textContent = last ? 'Ⅳ단원 클리어 — 하늘 사격장 개방!' : '스테이지 클리어';
    el.clear_conc.innerHTML = last
      ? '다섯 스테이지를 모두 통과했어요. <b>이차함수</b>부터 <b>a·p·q 손잡이</b>, <b>평행이동 콘솔</b>, <b>꼭짓점·축</b>, <b>표준형 변환</b>까지 손으로 조준했습니다.'
      : '표적 <b>' + S.solved + '개</b>를 꿰뚫고 다음 레이더가 열렸어요.<br><span style="font-size:12.5px;color:#7d8da6">방금 확인한 개념 — ' + esc(stripTags(curStage().concept)) + '</span>';
    el.clear_rows.innerHTML =
      '<div><span>난이도</span><b>' + tierInfo().name + '<em>' + tierInfo().tag + '</em></b></div>' +
      '<div><span>점수</span><b>' + S.score + '</b></div>' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '<em>%</em></b></div>' +
      '<div><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
      '<div><span>꿰뚫음</span><b>' + S.solved + '<em>개</em></b></div>';
    el.btn_clear_next.textContent = last ? '수업 리포트 →' : '다음 스테이지 →';
    el.btn_clear_next.dataset.last = last ? '1' : '0';
    el.btn_clear_report.style.display = last ? 'none' : '';
    show('clear');
  }

  function endRun(reason) {
    if (!S || S.phase === 'clear') return;
    /* 실수로 판이 끝난 경우 그 문항도 기록에 남긴다(0/0 대신 0/1).
       타임어택 60초 종료 순간에도 오답·시간 초과를 이미 겪어 시도(attempts)에 들어간 문항이
       아직 정산 전이면 문항 수(total)에도 함께 센다 — 빠지면 '첫 시도 정답 X/Y'의 분모가
       정답률(시도 기준)과 어긋났다. 한 번도 시도하지 않은 문항(wrongs === 0)은 세지 않는다. */
    if (S.sub.phase === 'run' && !S.sub.settled && (reason === 'line' || (reason === 'time' && S.sub.wrongs > 0))) settleRound(false);
    S.phase = 'clear';
    S.sub.lockT = 0;
    if (SFX.bgmStop) SFX.bgmStop();
    SFX.play(reason === 'line' ? 'hurt' : 'clear');
    run.stages.push({
      badge: stageBadge(), name: stageName(),
      firstTry: S.stageStats.firstTry,
      total: S.stageStats.total,   /* 0건으로 끝난 판(타임어택 60초 종료 등)은 0/0 — 예전 Math.max(1,·)는 0/1로 보였다 */
      attempts: S.stageStats.attempts, correct: S.stageStats.correct
    });
    run.elapsedMs = mode === 'timeattack' ? S.limitT * 1000 : elapsed();
    /* R8: 캠페인은 stageClear에서 누적 시간을 확정해 두었다 — 클리어 화면을 읽는 동안의
       시간이 '걸린 시간'에 섞이지 않게 그 값을 그대로 쓴다 */
    if (mode === 'campaign' && run.elapsedMs) run.elapsedMs = Math.round(Math.min(ELAPSED_CAP, run.elapsedMs));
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
      /* R9: 무한도 0점 첫 기록을 남긴다 — 코어를 다 잃고 0점으로 끝난 첫 판 */
      var prevEn = own(save.endless, 'score') ? save.endless.score : -1;
      if (prevEn < 0 || S.score > prevEn) {
        save.endless = S.score > 0 ? { score: S.score, solved: S.solved }
          : { score: 0, solved: S.solved };
        run.newBest = S.score > 0;
      }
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
        save.bestLv[lvKey()] = { score: score, grade: gradeOf(acc, score), accuracy: acc };
        run.newBest = true;
      }
      run.bestSaved = true;
    }
    flushMisses();   /* 아직 저장하지 않은 오개념 몫만 더한다(차분 방식 — 이중 집계 없음) */
    writeSave();
  }

  function bestOf(m) {
    m = m || (run ? run.mode : mode);
    if (m === 'timeattack') return save.ta.score || 0;
    if (m === 'endless') return save.endless.score || 0;
    if (m === 'challenge') return save.challenge.score || 0;
    return curBest().score || 0;
  }

  /* ------------------------------------------------- 이번 판에 그린 포물선 SVG */
  function miniParabSVG(pv, idx) {
    var a = pv.a, p = Math.round(pv.p), q = Math.round(pv.q);
    if (Math.abs(a) < 1e-9) a = 0.0001;
    var half = 2.4;
    var yedge = q + a * half * half;
    var ymin = Math.min(q, yedge), ymax = Math.max(q, yedge);
    var span = Math.max(1.2, ymax - ymin);
    ymin -= span * 0.14; ymax += span * 0.14;
    var xmin = p - half, xmax = p + half;
    function SX(x) { return 8 + (x - xmin) / (xmax - xmin) * 84; }
    function SY(y) { return 92 - (y - ymin) / (ymax - ymin) * 84; }
    var pts = [];
    for (var i = 0; i <= 36; i++) {
      var x = xmin + (i / 36) * (xmax - xmin);
      var y = a * (x - p) * (x - p) + q;
      pts.push(SX(x).toFixed(1) + ',' + SY(Math.max(ymin, Math.min(ymax, y))).toFixed(1));
    }
    var dstr = 'M' + pts.join(' L');
    var zeroLine = (ymin < 0 && ymax > 0)
      ? '<line x1="4" y1="' + SY(0).toFixed(1) + '" x2="96" y2="' + SY(0).toFixed(1) + '" stroke="#b9d2e8" stroke-width="1"/>' : '';
    var axis = '<line x1="' + SX(p).toFixed(1) + '" y1="6" x2="' + SX(p).toFixed(1) + '" y2="94" stroke="#dbe8f4" stroke-width="1" stroke-dasharray="2 2"/>';
    var cid = 'pc' + idx;
    var eq = D.fmtQuad(a === 0.0001 ? 0 : a, p, q).replace('y = ', '');
    return '<div class="rep-parab-item">' +
      '<svg viewBox="0 0 100 100" aria-hidden="true">' +
        '<defs><clipPath id="' + cid + '"><rect x="4" y="4" width="92" height="92" rx="9"/></clipPath></defs>' +
        '<rect x="2" y="2" width="96" height="96" rx="10" fill="#f7fcff" stroke="#e3ecf5" stroke-width="1"/>' +
        '<g clip-path="url(#' + cid + ')">' + axis + zeroLine +
          '<path d="' + dstr + '" fill="none" stroke="#ff9d2e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
          '<circle cx="' + SX(p).toFixed(1) + '" cy="' + SY(q).toFixed(1) + '" r="3.4" fill="#ffc53d" stroke="#8a6100" stroke-width="1.2"/>' +
        '</g>' +
      '</svg>' +
      '<span class="rq">' + esc(eq) + '</span>' +
      '<span class="rn">' + (idx + 1) + '번째</span>' +
    '</div>';
  }

  function renderParabolas() {
    if (!el.report_parabolas) return;
    var list = (run && run.drawn) ? run.drawn.slice(-16) : [];
    if (!list.length) { el.report_parabolas.innerHTML = ''; return; }
    el.report_parabolas.innerHTML =
      '<div class="rep-parab-block">' +
        '<h3>이번 판에 그린 포물선</h3>' +
        '<p class="rp-sub">표적을 꿰뚫은 포물선을 모았어요. 식과 모양을 다시 떠올려 보세요.</p>' +
        '<div class="rep-parab-grid">' + list.map(miniParabSVG).join('') + '</div>' +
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
    var lastStg = stageList()[stageList().length - 1];
    var clearedLabel = run.cleared ? lastStg.badge + ' ' + lastStg.name + '까지'
      : (run.mode !== 'campaign'
        ? (run.mode === 'timeattack' ? '⏱ 60초 타임어택' : (run.mode === 'endless' ? '∞ 무한 조준' : '★ 챌린지'))
        : (lastRow ? lastRow.badge + ' ' + lastRow.name + '까지' : '기록 없음'));
    /* 지도교사 한 줄은 미리 esc하지 않는다 — 공용 리포트 모듈(ArcadeReport의 rich)이 본문 전체를
       한 번 이스케이프한 뒤 <b>·<em>·<small>만 되살린다. 여기서 esc까지 하면 노트의 '>'·'<'가
       &gt; → &amp;gt;처럼 두 번 이스케이프돼 글자 그대로 보인다(c37b9b5 rich 정제 회귀 —
       'a < 0'·'|3| > |1/3|' 노트가 그랬다).
       한 문제도 꿰뚫지 못한 판(타임어택 0점·무한 코어 소진·챌린지 첫 실수)은 시간 초과·오답
       오개념만 있어도 "하나만 다시 짚어 주세요"보다 통과하지 못한 판임을 먼저 짚는다. */
    var teacher;
    var midCampaign = (run.mode === 'campaign' && !run.cleared);   /* 5스테이지 완주 전 중간 리포트 */
    var topCode = misses[0] ? misses[0].code : '';
    var topNote = (D.CODES[topCode] || {}).note || '';
    /* 시간 초과만 남은 판(챌린지 방치·타임어택 0문항 등)은 '시간 초과로 판정 못 함 하나만 다시 짚어 주세요'처럼
       어색하지 않게, 조준을 마치고 발사하는 순서를 짚는 한 줄로 따로 쓴다 */
    if (!run.attempts) {
      teacher = '이번 판에는 조준하지 못했어요. <b>a·p·q 세 손잡이</b>부터 다시 짚어 주세요.';
    } else if (run.correct === 0 && misses.length) {
      teacher = topCode === 'time-out'
        ? '이번 판은 제한 시간 안에 조준을 끝내지 못했어요. <b>손잡이를 표적에 맞춘 뒤 곧바로 발사</b>하는 순서를 연습해 보세요.'
        : '이번 판에는 표적을 하나도 꿰뚫지 못했어요. <b>' + misses[0].label + '</b>부터 다시 짚어 주세요. ' + topNote;
    } else if (misses.length && topCode === 'time-out') {
      teacher = '오늘은 <b>제한 시간 안에 조준을 마치고 발사하는 것</b>만 다시 짚어 주세요. ' + topNote;
    } else if (misses.length) {
      teacher = '오늘은 <b>' + misses[0].label + '</b> 하나만 다시 짚어 주세요. ' + topNote;
    } else {
      teacher = (midCampaign ? '지금까지는 표적을 모두 한 번에 꿰뚫었어요. ' : '한 번에 표적을 다 꿰뚫었어요. ') + '<b>a는 폭과 방향, p는 좌우, q는 위아래</b>를 학생이 직접 설명하게 해 보세요.';
    }
    window.ArcadeReport.mount(el.report_mount, {
      title: run.mode === 'campaign' ? (midCampaign ? '수업 중간 리포트' : '수업 마무리 리포트')
        : (run.mode === 'timeattack' ? '60초 타임어택 리포트' : (run.mode === 'endless' ? '무한 조준 리포트' : '챌린지 리포트')),
      unitLabel: '중3 Ⅳ단원 · 이차함수',
      modeLabel: (run.mode === 'campaign' ? '수업 모드' : (run.mode === 'timeattack' ? '타임어택' : (run.mode === 'endless' ? '무한 조준' : '챌린지')))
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
        { label: '꿰뚫은 표적', value: run.correct + '개' },
        { label: '최고 콤보', value: comboBest() + '연속' },
        { label: '남은 코어', value: (S && run.mode !== 'timeattack' ? S.energy + '/' + S.maxEnergy : '—') }
      ]
    });
    renderParabolas();
    var score = S ? S.score : 0;
    var modeBest = bestOf(run.mode);
    var isNew = !!run.newBest && score > 0;   /* 0점 첫 기록에는 NEW BEST 배지를 달지 않는다 */
    var maxCombo = comboBest();
    /* R9: 0점 완주도 타임어택·무한은 첫 기록으로 남는다(own 'score' 키 존재) — 기록 유무를 따로 본다.
       기록이 정말 없는 판(챌린지 첫 실수)과 완주 전 캠페인 중간 리포트만 '아직 기록 없음'으로 보여 준다 */
    var hasRec = run.mode === 'campaign' ? (curBest().score || 0) > 0
      : run.mode === 'timeattack' ? own(save.ta, 'score')
        : run.mode === 'endless' ? own(save.endless, 'score')
          : ((save.challenge.solved || 0) > 0 || (save.challenge.score || 0) > 0);
    var bestShown = run.mode === 'campaign' ? modeBest : Math.max(modeBest, score);
    var certBest = run.mode === 'campaign'
      ? (bestShown > 0 ? '이 모드 최고 ' + bestShown + '점' : '아직 완주 기록이 없어요 — 5스테이지를 모두 마치면 기록돼요')
      : ((hasRec || score > 0) ? '이 모드 최고 ' + bestShown + '점' : '아직 이 모드 기록이 없어요');
    el.report_cert.innerHTML =
      '<div class="cert">' +
        (isNew ? '<span class="cert-new">NEW BEST</span>' : '') +
        '<div class="cert-top"><span>PICKLE ARCADE · G3 UNIT 4</span><span>포물선 레이저 조준 · ' + tierInfo().name + '</span></div>' +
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
    } else if (!hasRec && score <= 0) {
      el.report_best.textContent = (run.mode === 'timeattack' ? '타임어택' : (run.mode === 'endless' ? '무한 조준' : '챌린지')) + ' 아직 기록이 없어요 — 한 문제라도 맞히면 기록돼요.';
    } else if (run.mode === 'timeattack') {
      el.report_best.textContent = '타임어택 최고 ' + modeBest + '점' + (modeBest > 0 ? ' · ' + (save.ta.grade || '-') + '등급' : '') + ' · 이번 판 정답률 ' + Math.round(acc * 100) + '% · ' + tname;
    } else if (run.mode === 'endless') {
      el.report_best.textContent = '무한 조준 최고 ' + modeBest + '점 · 표적 ' + (save.endless.solved || 0) + '개 꿰뚫음 · ' + tname;
    } else {
      el.report_best.textContent = '챌린지 최고 ' + (save.challenge.solved || 0) + '문제 · ' + (save.challenge.score || 0) + '점 · ' + tname;
    }
  }

  /* ---------------------------------------------------------------- 타이틀 */
  /* ---------------------------------------------------------------- 난이도 선택
     타이틀의 1단계(쉬움)/2단계(도전) — 잠금 없이 둘 다 바로 고른다(중1·중2·중3 1단원과 같은 UX).
     기본값은 1단계이고, 사용자가 직접 고른 단계만 세이브(tier·tierPicked)에 남는다.
     모드 카드를 가리지 않도록 선택 토스트는 띄우지 않는다(중3 1단원 df4bb78). */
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
    /* 예상 시간 — 1단계는 스테이지별 minutes 합(15분), 2단계는 원래 문항 기준 18~20분 */
    if (el.fact_time) {
      var mins = 0;
      stageList().forEach(function (st) { mins += parseInt(st.minutes, 10) || 0; });
      el.fact_time.textContent = (tier === 1 && mins) ? '약 ' + mins + '분' : '약 18~20분';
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
    var b = curBest();
    if (b && b.score) parts.push('최고 <b>' + b.score + '점</b> · ' + esc(b.grade || '-') + '등급');
    if (progStage() > 0) parts.push('진행 <b>' + progStage() + '/' + stageList().length + '</b>' + (progCleared() ? ' (완주)' : ''));
    /* R9: 0점 완주도 타임어택·무한은 기록으로 남는다(own 'score' 키 존재) — 0점 기록까지 타이틀에 그대로 표시 */
    if (save.ta && own(save.ta, 'score')) parts.push('타임어택 <b>' + save.ta.score + '점</b>');
    if (save.endless && own(save.endless, 'score')) parts.push('무한 <b>' + save.endless.score + '점</b>');
    if (save.challenge && save.challenge.solved) parts.push('챌린지 <b>' + save.challenge.solved + '문항</b>');
    el.title_best.innerHTML = parts.length ? parts.join(' · ') : '아직 기록이 없어요 — 첫 표적을 꿰뚫어 보세요.';
    /* 완주한 뒤에는 이어할 스테이지가 없으므로 '이어하기'를 내린다(누르면 첫 스테이지로 열림).
       완주 표시가 없는 저장값(레거시 stage 5·손상 저장값)에서도 stageLv가 5면 이어할 스테이지가
       없으므로 내린다 — 예전에는 '진행 5/5'+이어하기가 떠서 누르면 1/5 인트로가 열렸다 */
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
    var stageBars = stageList().map(function (st, i) {
      var b = curStageBest()[i];
      var r = b ? clamp((b.score || 0) / 2600, 0, 1) : 0;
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
          '<span class="grade">' + esc(save.ta.grade || '-') + '</span></div>' +
          '<p>표적 ' + (save.ta.solved || 0) + '개 꿰뚫음</p></div>' +
        '<div class="rec-card"><h4>∞ 무한 조준</h4><div class="big"><b>' + (save.endless.score || 0) + '</b><span>점</span></div>' +
          '<p>표적 ' + (save.endless.solved || 0) + '개 꿰뚫음</p></div>' +
        '<div class="rec-card"><h4>★ 챌린지</h4><div class="big"><b>' + (save.challenge.solved || 0) + '</b><span>문항</span></div>' +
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
    el.pause.classList.add('on');
    syncModalInert();
    el.pause_stage.textContent = tierInfo().name + ' · ' + stageBadge() + ' ' + stageName();
    el.pause_score.textContent = S.score + '점';
    el.pause_rows.innerHTML =
      '<div><span>꿰뚫음</span><b>' + S.solved + (mode === 'campaign' ? '/' + S.totalRounds : '') + '</b></div>' +
      '<div><span>정답률</span><b>' + (run && run.attempts ? Math.round(runAcc() * 100) + '%' : '—') + '</b></div>' +
      '<div><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
      '<div><span>코어</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
    el.btn_pause_sound.textContent = SFX.enabled() ? '소리 끄기' : '소리 켜기';
    /* 캠페인은 이 스테이지 다시, 타임어택·무한·챌린지는 판 전체를 처음부터 다시 */
    if (el.btn_pause_restart) el.btn_pause_restart.textContent = mode === 'campaign' ? '이 스테이지 다시' : '처음부터 다시';
    /* 끌던 손잡이·포물선이 일시정지 중에 손에 묶인 채 남지 않게 놓아 둔다 —
       재개 뒤 버튼을 누르지 않아도 마우스를 움직이면 따라오던 것 */
    if (S.aim) { S.aim.drag = null; S.aim.dragStart = null; }
    /* 키보드 사용자가 일시정지 창 안에서 바로 조작하게 '계속하기'로 포커스를 옮긴다 */
    try { if (el.btn_resume) el.btn_resume.focus({ preventScroll: true }); } catch (e) {}
    if (SFX.bgmStop) SFX.bgmStop();
    SFX.play('pause');
  }

  function closePause(noRestore) {
    if (!S || !S.paused) return;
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
    if (!noRestore) restoreFocusToGame(back);   /* 다시 시작·나가기 때는 되돌리지 않는다 */
    /* 시작 배너가 떠 있는 동안 일시정지했다가 돌아오면 남은 유예 시간만큼 배너를 다시 보여 준다 —
       배너 없이 입력만 막힌 채로 남지 않게 */
    if (screen === 'play' && S.bannerT > 0 && el.stage_banner) {
      el.stage_banner.classList.add('on');
      if (el.play_head) el.play_head.classList.add('banner-on');
      clearTimeout(showBanner._t);
      showBanner._t = setTimeout(function () {
        if (el.stage_banner) el.stage_banner.classList.remove('on');
        if (el.play_head) el.play_head.classList.remove('banner-on');
      }, Math.max(0, Math.round(S.bannerT * 1000)));
    }
    lastTs = 0;
    if (screen === 'play' && SFX.bgmStart) SFX.bgmStart();
  }

  function restartStage() {
    if (!S) return;
    var curMode = mode;
    var stt = S.stageStats;
    var idx = S.stageIdx;
    var carry = S.scoreBase;
    closePause(true);
    if (el.feed) el.feed.className = 'feed';
    document.body.classList.remove('feed-on');
    if (curMode === 'campaign') {
      /* '이 스테이지 다시' — 이번 스테이지에서 쌓은 판 기록은 되돌리고, 이미 저장한 오개념 기준도
         되돌린 몫만큼 낮춘다(다음 오답부터 다시 차분에 잡히게) */
      if (run) {
        run.attempts = Math.max(0, run.attempts - stt.attempts);
        run.correct = Math.max(0, run.correct - stt.correct);
        run.firstTry = Math.max(0, run.firstTry - stt.firstTry);
        run.total = Math.max(0, run.total - stt.total);
        Object.keys(stt.misses).forEach(function (k) {
          run.misses[k] = (run.misses[k] || 0) - stt.misses[k];
          if (run.misses[k] <= 0) delete run.misses[k];
          if (run.missSavedCounts && run.missSavedCounts[k]) run.missSavedCounts[k] = Math.max(0, run.missSavedCounts[k] - stt.misses[k]);
        });
        if (run.drawn) run.drawn = run.drawn.slice(0, S.drawnBase || 0);
        run.maxCombo = S.comboBase || 0;   /* 이 스테이지에서 올린 최고 콤보는 다시 시작과 함께 되돌린다 */
        run.carry = carry;
        /* R8: 버린 시도의 시간은 세지 않는다 — 앞서 깬 스테이지들의 누적만 이어받는다 */
        run.priorMs = numOr0(save.elapsedLv[lvKey()], ELAPSED_CAP);
        run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0; run.elapsedMs = 0;
      }
      startStage(idx);
    } else {
      /* '처음부터 다시' — 버려지는 판에서 틀린 오개념은 기록실에 남긴 뒤, 새 판으로 깨끗하게 시작한다
         (전에는 run.misses만 지워 일시정지→처음부터 다시로 버린 오답이 통째로 사라졌다) */
      flushMisses();
      newRun(curMode, 0);
    }
  }

  function exitToTitle() {
    flushMisses();   /* 중간에 나가도 그때까지 틀린 오개념은 저장 */
    closePause(true);
    if (SFX.bgmStop) SFX.bgmStop();
    S = null;
    el.feed.className = 'feed';
    document.body.classList.remove('feed-on');
    el.chips.innerHTML = '';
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

  function setKnobFromY(h, y) {
    var key = h.key || (h.id === 'knobA' ? 'a' : h.id === 'knobP' ? 'p' : 'q');
    if (!S.aim || h.lock || !S.aim.leverOn || S.aim.done) return;
    var usable = Math.max(1, h.bot - h.top);
    var k = clamp((h.bot - y) / usable, 0, 1);
    var v = h.range[0] + k * (h.range[1] - h.range[0]);
    var step = h.step || (key === 'a' ? 0.5 : 1);
    v = clamp(Math.round(v / step) * step, h.range[0], h.range[1]);
    if (Math.abs(v - S.aim[key]) > 1e-9) { S.aim[key] = v; SFX.play('tick'); }
  }

  function moveDrag(p) {
    var g = S._radar;
    if (!g || !S.aim || !S.aim.dragStart || S.aim.done) return;
    var ds = S.aim.dragStart;
    var st = S.step;
    var dp = Math.round((p.x - ds.x) / g.cell);
    var dq = Math.round(-(p.y - ds.y) / g.cell);
    var pr = st.pRange || [-4, 4], qr = st.qRange || [-4, 4];
    var np = st.pLock ? S.aim.p : clamp(ds.p + dp, pr[0], pr[1]);
    var nq = st.qLock ? S.aim.q : clamp(ds.q + dq, qr[0], qr[1]);
    if (Math.abs(np - S.aim.p) > 1e-9 || Math.abs(nq - S.aim.q) > 1e-9) {
      S.aim.p = np; S.aim.q = nq; SFX.play('tick');
    }
  }

  function radarTap(p) {
    var g = S._radar;
    if (!g || !S.step) return;
    var st = S.step;
    if (st.type !== 'tapdot' || !S.tap || S.tap.phase !== 'idle') return;
    var best = -1, bd = 1e18;
    st.dots.forEach(function (d, i) {
      var dx = g.px(d.x) - p.x, dy = g.py(d.y) - p.y, dd = dx * dx + dy * dy;
      if (dd < bd) { bd = dd; best = i; }
    });
    if (Math.sqrt(bd) < Math.max(26, g.cell * 1.0)) {
      SFX.play('move');
      judgeTapDot(best);
    }
  }

  /* 멀티터치 가드 — 첫 손가락이 끌던 손잡이·포물선을 두 번째 손가락 움직임이 끌고 가지 않게,
     포인터 하나만 추적한다(pointerId가 다르면 무시). */
  var activePid = null;
  function samePid(e) {
    return !e || e.pointerId === undefined || e.pointerId === null || activePid === null || e.pointerId === activePid;
  }
  function releaseDrag() { if (S && S.aim) { S.aim.drag = null; S.aim.dragStart = null; } }

  function pointerDown(e) {
    /* 보조 버튼(우클릭·휠 클릭)은 받지 않는다 — 왼쪽 버튼·터치·펜(button 0)만.
       전에는 우클릭에도 카드가 판정되고 손잡이가 그 자리로 튀었다 */
    if (e && e.button !== undefined && e.button !== null && e.button !== 0) return;
    /* 키보드와 같은 기준 — 준비 시간·스테이지 배너 유예 동안의 캔버스 탭은 받지 않는다 */
    if (screen !== 'play' || !S || S.paused || S.phase !== 'run' || S.sub.phase !== 'run' || S.readyT > 0 || S.bannerT > 0) return;
    if (S.sub.lockT > 0 || S.sub.revealT > 0) return;   /* 오답 연출·정답 공개 중에는 손잡이·카드를 받지 않는다 */
    if (!samePid(e)) return;
    if (e && e.pointerId !== undefined && e.pointerId !== null) activePid = e.pointerId;
    SFX.unlock();
    /* 마우스로 손잡이·포물선을 끌다 포인터가 캔버스 밖으로 나가도 끌기가 끊기지
       않게 포인터를 캡처한다(터치는 브라우저가 암묵 캡처하지만 마우스는 아니다 —
       밖으로 나간 순간부터 손잡이가 멈춰 오탐 발사가 났다). pointerup에서 자동 해제. */
    try {
      if (el.wrap.setPointerCapture && e && e.pointerId !== undefined && e.pointerId !== null) el.wrap.setPointerCapture(e.pointerId);
    } catch (err) {}
    var p = canvasPoint(e);
    var h = hitAt(p.x, p.y);
    if (!h || !S.step) return;
    var st = S.step;
    if (h.id === 'lever') { pullLever(); return; }
    if (h.id === 'knobA' || h.id === 'knobP' || h.id === 'knobQ') {
      if (st.lever && !S.aim.leverOn) { toast('먼저 변환 레버를 당기세요'); return; }
      if (h.lock) { toast('이번 문제는 이 손잡이가 고정되어 있어요'); return; }
      S.aim.drag = h.key;
      setKnobFromY(h, p.y);
      return;
    }
    if (h.id === 'plate') {
      if (st.type === 'pick') { judgePick(h.i); return; }
      if (st.type === 'multi' && S.multi.phase === 'idle') {
        S.multi.sel[h.i] = !S.multi.sel[h.i];
        SFX.play('select');
        return;
      }
      return;
    }
    if (h.id === 'radar') {
      if (st.type === 'aim' && st.dragMove && S.aim.leverOn && !S.aim.done) {
        S.aim.drag = 'move';
        S.aim.dragStart = { x: p.x, y: p.y, p: S.aim.p, q: S.aim.q };
        SFX.play('move');
        return;
      }
      if (st.type === 'tapdot') { radarTap(p); return; }
    }
  }
  function pointerMove(e) {
    if (screen !== 'play' || !S || S.paused) return;
    if (!samePid(e)) return;
    var p = canvasPoint(e);
    if (S.aim && S.aim.drag === 'move') { moveDrag(p); return; }
    if (S.aim && S.aim.drag) {
      var h = null;
      for (var i = 0; i < S.hits.length; i++) {
        var x = S.hits[i];
        if (x.id === 'knob' + S.aim.drag.toUpperCase()) { h = x; break; }
      }
      if (h) setKnobFromY(h, p.y);
      return;
    }
    var hh = hitAt(p.x, p.y);
    if (el.wrap) el.wrap.style.cursor = hh ? 'pointer' : 'default';
  }
  function pointerUp(e) {
    if (!samePid(e)) return;
    activePid = null;
    releaseDrag();
  }
  /* pointercancel — 브라우저가 포인터를 뺏은 경우 취소만 한다(끌던 값을 확정하지 않음) */
  function pointerCancel(e) {
    if (!samePid(e)) return;
    activePid = null;
    releaseDrag();
    try { if (el.wrap.releasePointerCapture && e && e.pointerId !== undefined && e.pointerId !== null) el.wrap.releasePointerCapture(e.pointerId); } catch (err) {}
  }

  /* 지금 포커스가 올라가 있는 보이는 버튼·링크 — Enter·Space를 가로채지 않고
     그 버튼의 기본 클릭이 일어나게 둘지 판단할 때 쓴다. 숨은 화면의 버튼은
     getClientRects()가 비어 걸러진다(화면을 바로 바꾼 뒤 포커스가 남은 경우). */
  function focusedBtn(scope) {
    var ae = document.activeElement;
    if (!ae || ae === document.body) return null;
    var tag = ae.tagName;
    if (tag !== 'BUTTON' && tag !== 'A') return null;
    if (ae.disabled) return null;
    if (!ae.getClientRects || !ae.getClientRects().length) return null;
    if (scope && !scope.contains(ae)) return null;
    return ae;
  }

  /* ------------------------------------------------------------------ 모달 포커스
     모달(도움말·일시정지)이 떠 있을 때 Tab 포커스가 그 안에서만 돌게 한다.
     예전에는 Tab이 뒤 화면의 타이틀 버튼·HUD ✕/⏸·도구 칩으로 빠져나가, 일시정지 중
     칩이 포커스를 받고 Enter/Space가 엉뚱한 버튼을 눌렀다. */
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

  function bindInput() {
    var wrap = el.wrap;
    wrap.addEventListener('pointerdown', pointerDown);
    wrap.addEventListener('pointermove', pointerMove);
    window.addEventListener('pointerup', pointerUp);
    window.addEventListener('pointercancel', pointerCancel);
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
      el.chips.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    }
    /* 탭 닫기·새로고침으로 판을 버려도 그때까지 틀린 오개념이 기록실에 남게 */
    window.addEventListener('pagehide', function () { flushMisses(); });
    document.addEventListener('keydown', function (e) {
      var k = e.key, lk = k.toLowerCase();
      if (k === 'Escape') {
        if (screen === 'play') { if (S && S.paused) closePause(); else openPause(); return; }
        if (el.help.classList.contains('on')) { closeHelp(); return; }
        if (screen === 'intro' || screen === 'records') { show('title'); return; }
        return;
      }
      /* 도움말이 열려 있으면 Tab은 도움말 안에서만 돌고, Esc·Enter·Space는 닫기만 한다. 게임 키·뒤 버튼은 먹지 않는다.
         닫기 버튼에 포커스가 있을 때의 Enter·Space는 버튼 기본 클릭에 양보한다 */
      if (el.help.classList.contains('on')) {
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
      /* Enter·Space 연타 가드 — 화면이 바뀌거나 새 문항이 열린 직후의 연타가
         인트로를 건너뛰거나 아직 안 맞춘 발사를 눌러 버리지 않게 */
      if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
        if (e.repeat || now() - navAt < 420 || (screen === 'play' && now() - stepAt < 300)) { e.preventDefault(); return; }
      }
      if (lk === 'm') { toggleSound(); return; }
      /* 일시정지 창이 열려 있으면 Tab은 창 안에서만 돈다. 포커스된 일시정지 버튼의 Enter·Space는 그 버튼에
         양보하고(계속하기·이 스테이지 다시·소리·나가기), 포커스가 창 안에 없을 때만 Enter·Space=계속하기.
         예전에는 Tab이 HUD ✕·⏸·도구 칩까지 빠져나가 멈춘 판에서 포커스가 엉뚱한 곳에 남았다 */
      if (screen === 'play' && S && S.paused) {
        if (k === 'Tab') { trapTab(el.pause, e); return; }
        if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
          if (focusedBtn(el.pause)) return;   /* 포커스된 창 안 버튼이 눌리게 양보 */
          e.preventDefault(); closePause();
        }
        return;
      }
      /* 포커스된 버튼이 있으면 Enter·Space는 그 버튼의 기본 클릭에 맡긴다 —
         타이틀 모드 카드·도움말·소리·기록 지우기, 인트로 나가기, 클리어의 아케이드 홈·수업 리포트,
         카드 고르기 칩이 제 동작을 하게.
         (전에는 포커스가 어디 있든 캠페인 인트로를 열거나 '계속하기'·'다음 스테이지'를 눌렀고,
          카드 선택 칩에서 Enter는 '카드를 먼저 고르세요' 토스트만 띄웠다) */
      var ab = (k === 'Enter' || k === ' ' || k === 'Spacebar') ? focusedBtn() : null;
      if (ab) {
        if (screen === 'title' && ab.closest && ab.closest('#diff-pick')) {
          /* 이미 고른 칩이면 출발, 아직 안 고른 칩이면 기본 클릭으로 단계만 바꾼다 */
          if (k === 'Enter' && +ab.getAttribute('data-level') === tier) { e.preventDefault(); SFX.unlock(); openIntro(0); }
          return;
        } else if (screen === 'play') {
          /* 카드 고르기 칩이나 HUD 버튼(일시정지·홈 등)에 포커스가 있으면 기본 클릭에 양보한다 */
          if (ab.closest && ab.closest('.hud')) return;
          if (ab.closest && ab.closest('#chips') && (ab.getAttribute('data-act') || '').indexOf('opt') === 0) return;
        } else {
          return;   /* 타이틀 모드 카드·도움말·소리·기록 지우기, 인트로 나가기, 클리어·기록실·리포트 버튼 */
        }
      }
      if (screen === 'title' && k === 'Enter') {
        e.preventDefault(); SFX.unlock();
        openIntro(0);
        return;
      }
      if (screen === 'intro' && (k === 'Enter' || k === ' ' || k === 'Spacebar')) {
        e.preventDefault(); SFX.unlock();
        newRun('campaign', parseInt(el.btn_intro_go.dataset.idx, 10) || 0);
        return;
      }
      if (screen === 'clear' && (k === 'Enter' || k === ' ' || k === 'Spacebar')) {
        /* 클리어 화면에서도 Enter/Space로 주 버튼(다음 스테이지 · 수업 리포트) */
        e.preventDefault(); SFX.unlock();
        if (el.btn_clear_next) el.btn_clear_next.click();
        return;
      }
      if (screen !== 'play' || !S || S.paused || !S.step || S.sub.phase !== 'run') return;
      var st = S.step;
      /* 준비 시간·스테이지 배너 유예 중에는 방향키·숫자키·발사 키도 받지 않는다(연타로 새 문항을 읽기 전에
         손잡이가 움직이거나 카드가 골라지던 것) — Enter·Space는 기본 동작도 막는다 */
      if (S.readyT > 0 || S.bannerT > 0) {
        if (k === 'Enter' || k === ' ' || k === 'Spacebar') e.preventDefault();
        return;
      }
      /* 오답 연출·정답 공개 중에는 게임 키를 받지 않는다 — 손잡이 이동·카드 선택이 소리나 상태를 바꾸지 않게 */
      if (S.sub.lockT > 0 || S.sub.revealT > 0) {
        if (k === 'Enter' || k === ' ' || k === 'Spacebar') e.preventDefault();
        return;
      }
      if (st.type === 'pick') {
        if (k >= '1' && k <= '9') {
          e.preventDefault();
          var pi = parseInt(k, 10) - 1;
          if (st.opts[pi]) judgePick(pi);
          return;
        }
        if (k === 'Enter' || k === ' ') { e.preventDefault(); fire(); return; }
      } else if (st.type === 'multi') {
        if (k >= '1' && k <= '4') {
          e.preventDefault();
          var mi = parseInt(k, 10) - 1;
          if (S.multi.phase === 'idle' && st.opts[mi]) { S.multi.sel[mi] = !S.multi.sel[mi]; SFX.play('select'); }
          return;
        }
        if (k === 'Enter' || k === ' ') { e.preventDefault(); fire(); return; }
      } else if (st.type === 'aim') {
        if (k === 'ArrowLeft') { e.preventDefault(); if (e.shiftKey) nudge('p', -1); else nudge('a', -0.5); return; }
        if (k === 'ArrowRight') { e.preventDefault(); if (e.shiftKey) nudge('p', 1); else nudge('a', 0.5); return; }
        if (k === 'ArrowUp') { e.preventDefault(); nudge('q', 1); return; }
        if (k === 'ArrowDown') { e.preventDefault(); nudge('q', -1); return; }
        if (lk === 't') { e.preventDefault(); pullLever(); return; }
        if (k === 'Enter' || k === ' ') { e.preventDefault(); fire(); return; }
      } else {
        if (k === '1') { e.preventDefault(); judgeTapDot(0); return; }
        if (k === '2') { e.preventDefault(); judgeTapDot(1); return; }
        if (k === 'Enter' || k === ' ') { e.preventDefault(); fire(); return; }
      }
    });
    el.btn_help_close && el.btn_help_close.addEventListener('click', closeHelp);
    el.btn_how && el.btn_how.addEventListener('click', openHelp);
    el.help && el.help.addEventListener('click', function (e) { if (e.target === el.help) closeHelp(); });
    el.btn_sound && el.btn_sound.addEventListener('click', toggleSound);
    /* HTML 버튼 클릭 효과음 — 칩·카드·단계 칩까지 한 곳에서 울린다(소리 토글 버튼은 자체 처리) */
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('.btn, .mode-card, .dp-chip, .chip, .icon-btn') : null;
      if (!t || t.id === 'btn-sound' || t.id === 'btn-pause-sound') return;
      SFX.unlock();
      SFX.play('click');
    });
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
    if (hudTick % 10 !== 0 || !S) return;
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
    syncChips();
    var f = document.getElementById('chip-fire');
    if (f) {
      var st = S.step;
      var ready = (st && st.type === 'aim' && S.allOn) || (st && st.type === 'tapdot' && S.tap && S.tap.pick >= 0) || (st && st.type !== 'aim' && st.type !== 'tapdot');
      f.classList.toggle('hot', !!ready);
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
    A.load(function () {});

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
      if (!window.confirm('이 기기의 조준 기록을 지울까요?')) return;
      if (!window.ArcadeSave.reset(KEY)) { toast('⚠ 기록을 지우지 못했어요 — 브라우저 저장 설정을 확인해 주세요'); return; }
      loadSave(); refreshTierUI(); paintTitle(); openRecords();
      toast('이 기기의 기록을 지웠어요');
    });
    el.btn_reset.addEventListener('click', function () {
      if (!window.confirm('이 기기의 조준 기록을 지울까요?')) return;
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
      var on = document.querySelector('.screen.on');
      if (on && on.dataset.screen !== 'clear') return;
      if (el.btn_clear_next.dataset.last === '1') {
        /* R8: 캠페인 완주 리포트의 걸린 시간은 stageClear에서 확정한 누적값을 그대로 쓴다 */
        if (!run.elapsedMs) run.elapsedMs = elapsed();
        writeFinalBest(); renderReport(); show('report');
      } else {
        mode = 'campaign';
        /* R8: 스테이지가 바뀌는 순간부터 다음 구간의 시간을 재고, 앞 구간 누적은 priorMs로
           이어받는다 — 클리어 화면을 읽는 동안의 시간이 '걸린 시간'에 섞이지 않게 */
        run.priorMs = numOr0(save.elapsedLv[lvKey()], ELAPSED_CAP);
        run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0;
        run.elapsedMs = 0;
        startStage(S.stageIdx + 1);
      }
    });
    el.btn_clear_report.addEventListener('click', function () {
      if (!run.elapsedMs) run.elapsedMs = elapsed();
      writeFinalBest(); renderReport(); show('report');
    });
    el.btn_clear_home.addEventListener('click', function () { flushMisses(); window.location.href = '../'; });
    /* 다시 플레이 — 방금 끝난 모드를 그대로 다시 시작한다(타임어택 리포트 뒤에 수업 모드가 열리지 않게) */
    el.btn_report_again.addEventListener('click', function () {
      var mm = (run && run.mode) || 'campaign';
      SFX.unlock();
      if (mm === 'campaign') openIntro(0); else newRun(mm, 0);
    });
    el.btn_report_stage.addEventListener('click', function () { paintTitle(); show('title'); });
    el.btn_report_home.addEventListener('click', function () { flushMisses(); window.location.href = '../'; });
    if (el.btn_sound) el.btn_sound.textContent = SFX.enabled() ? '🔊' : '🔇';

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
      lastTs = 0;
      if (document.hidden) {
        flushMisses();   /* 앱이 백그라운드에서 종료돼도 그때까지의 오개념은 남긴다(차분 방식) */
        if (screen === 'play' && S && S.phase === 'run' && !S.paused) openPause();
      }
    });

    requestAnimationFrame(frame);
  }

  /* 테스트·검수용 최소 상태 훅 (게임 진행에 영향 없음) — 로컬·file: 환경의 ?dev=1 에서만 노출 */
  var devApi = {
    snap: function () {
      if (!S) return { screen: screen, tier: tier, save: save };
      return {
        screen: screen, mode: mode, tier: tier, stage: S.stageIdx, round: S.roundIdx,
        kind: S.step ? S.step.type : '', q: S.round ? S.round.q : '',
        solved: S.solved, total: S.totalRounds, energy: S.energy, maxEnergy: S.maxEnergy,
        score: S.score, combo: S.combo, timeLeft: +S.timeLeft.toFixed(2), clock: S.clock,
        phase: S.sub.phase, gamePhase: S.phase, paused: S.paused, wrongs: S.sub.wrongs,
        aim: S.aim ? {
          a: S.aim.a, p: S.aim.p, q: S.aim.q, drag: S.aim.drag, done: S.aim.done,
          leverOn: S.aim.leverOn, leverK: S.aim.leverK, allOn: S.allOn
        } : null,
        compare: S.compare ? { a: S.compare.a, p: S.compare.p, q: S.compare.q } : null,
        pick: S.pick ? { pick: S.pick.pick, phase: S.pick.phase } : null,
        tap: S.tap ? { pick: S.tap.pick, phase: S.tap.phase } : null,
        multi: S.multi ? { sel: S.multi.sel.slice(), phase: S.multi.phase } : null,
        boss: S.boss ? { hp: S.boss.hp } : null,
        drawn: run && run.drawn ? run.drawn.length : 0,
        hit: (S.hits || []).map(function (h) {
          return {
            id: h.id, key: h.key, i: h.i, x: Math.round(h.x), y: Math.round(h.y),
            w: Math.round(h.w), h: Math.round(h.h), top: h.top, bot: h.bot, range: h.range, lock: h.lock
          };
        }),
        view: { w: view.w, h: view.h }, board: B,
        geom: S._radar ? { plot: S._radar.plot, gx: S._radar.gx, gy: S._radar.gy, cell: S._radar.cell, rect: S._radar.rect } : null,
        step: S.step || null
      };
    },
    answer: function () {
      if (!S || !S.step || S.sub.phase !== 'run') return 'no-step';
      var st = S.step;
      if (st.type === 'aim') {
        if (st.lever && !S.aim.leverOn) { S.aim.leverK = 1; S.aim.leverOn = true; }
        S.aim.a = st.a; S.aim.p = st.p; S.aim.q = st.q;
        S.aim.eqCur = A.eqString(st.a, st.p, st.q); S.aim.eqPrev = S.aim.eqCur; S.aim.eqAt = -9;
        fire(); return 'aim';
      }
      if (st.type === 'multi') { S.multi.sel = st.opts.map(function (o) { return !!o.ok; }); fire(); return 'multi'; }
      if (st.type === 'pick') { judgePick(st.opts.findIndex(function (o) { return o.ok; })); return 'pick'; }
      judgeTapDot(st.ok); return 'tapdot';
    },
    wrong: function () {
      if (!S || !S.step || S.sub.phase !== 'run') return 'no-step';
      var st = S.step;
      if (st.type === 'aim') {
        if (st.lever && !S.aim.leverOn) { S.aim.leverK = 1; S.aim.leverOn = true; }
        var moved = false;
        ['q', 'p', 'a'].forEach(function (key) {
          if (moved) return;
          if (st[key + 'Lock']) return;
          var range = st[key + 'Range'] || [-4, 4];
          var stepv = key === 'a' ? 0.5 : 1;
          var v = clamp(S.aim[key] + (key === 'a' ? stepv : 1), range[0], range[1]);
          if (v === S.aim[key]) v = clamp(S.aim[key] - (key === 'a' ? stepv : 1), range[0], range[1]);
          S.aim[key] = v;
          moved = true;
        });
        if (!moved) S.aim.q = clamp(S.aim.q + 1, -4, 4);
        if (allOn()) S.aim.q = clamp(S.aim.q - 2, -4, 4);
        fire(); return 'aim-wrong';
      }
      if (st.type === 'multi') {
        S.multi.sel = st.opts.map(function (o) { return !o.ok; });
        fire(); return 'multi-wrong';
      }
      if (st.type === 'pick') { judgePick(st.opts.findIndex(function (o) { return !o.ok; })); return 'pick-wrong'; }
      judgeTapDot(st.ok === 0 ? 1 : 0); return 'tapdot-wrong';
    },
    lever: function () { pullLever(); return 'pull'; },
    setAim: function (a, p, q) {
      if (S && S.aim) {
        if (a !== null && a !== undefined) S.aim.a = a;
        if (p !== null && p !== undefined) S.aim.p = p;
        if (q !== null && q !== undefined) S.aim.q = q;
      }
    },
    tap: function (x, y) { pointerDown({ clientX: x, clientY: y, pointerType: 'mouse', pointerId: 1 }); },
    tapEl: function (sel) { var b = document.querySelector(sel); if (b) b.click(); },
    jump: function (stage, round) {
      newRun('campaign', stage || 0);
      if (round !== undefined && S && S.rounds[round]) beginRound(round);
    },
    start: function (m, stage) { newRun(m || 'campaign', stage || 0); return mode; },
    setTier: function (n, quiet) { setTier(n, quiet !== false); return tier; },
    tierInfo: function () { return tierInfo(); },
    stageList: function () { return stageList().map(function (st) { return { name: st.name, rounds: st.rounds.length }; }); },
    elapsed: function () { return elapsed(); },
    /* 테스트용 시간 진행 — 실제 프레임 루프와 같은 조건으로 update(0.016)·render 반복 */
    frame: function (n) {
      for (var i = 0; i < (n || 1); i++) {
        if (screen === 'play' && S) { if (S.phase === 'run' && !S.paused) update(0.016); render(); }
      }
    },
    run: function () { return run; }
  };
  devApi.state = devApi.snap;
  var isLocal = false;
  try { isLocal = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) || window.location.protocol === 'file:'; } catch (e) {}
  if (isLocal && /[?&]dev=1(?:&|$)/.test(window.location.search)) window.__arcade4 = devApi;

  /* 허브의 '바로 도전' 카드(?mode=ta·?mode=endless)·스테이지 딥링크(?stage=1~5)·난이도(?level=1|2) */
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
    else {
      var n = parseInt(q.get('stage') || '0', 10) || 0;
      if (n >= 1 && n <= stageList().length) openIntro(n - 1);
    }
  }
  function bootAll() { boot(); startFromQuery(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAll);
  else bootAll();
})();
