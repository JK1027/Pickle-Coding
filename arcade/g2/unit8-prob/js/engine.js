/* ==========================================================================
   arcade/g2/unit8-prob/js/engine.js — 「사건 분기 터널 · 확률 팩트체크 관제소」 엔진
   중2 수학 Ⅷ단원 · 경우의 수와 확률
   · 경우 세기: 사건 판의 칸을 빠짐없이 골라 센다
   · 분기 잇기: '또는'은 이어 붙이기(+), '그리고'는 직렬 연결(×)
   · 확률 카드: 전체 칸 중 사건 칸을 분자·분모 슬롯에 올린다
   · 확률 게이지: 0~1 사이에서 여사건을 맞춘다
   · 적발 도장: 위조 보고서를 판정해 승인 / 적발을 찍는다
   · 모드: 수업(캠페인 5스테이지 17문항, 1단계 쉬움 15문항) · 60초 타임어택 · 무한 · 챌린지 · 기록실
   · 난이도: 타이틀에서 1단계(쉬움, 기본) / 2단계(도전, 기존) 잠금 없이 선택(중2 다른 단원과 같은 .dp-chip)
     1단계는 data.js의 사본(STAGES_EASY)과 쉬운 생성 풀, 제한 시간 1.5배, 터널 한 칸 더.
   ========================================================================== */
(function () {
  'use strict';

  var D = window.PROB, A = window.Art8, SFX = window.SFX8;
  var KEY = 'arcade.g2.8.prob-tunnel.save';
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
    'chips', 'padhint', 'stage-banner', 'pause', 'pause-stage', 'pause-score', 'pause-rows',
    'btn-resume', 'btn-pause-restart', 'btn-pause-sound', 'btn-pause-exit',
    'report-mount', 'report-cert', 'report-best', 'record-ribbon', 'btn-report-again', 'btn-report-stage',
    'btn-report-home', 'records-mount', 'btn-records-back', 'btn-records-campaign', 'btn-records-ta',
    'btn-records-clear', 'diff-pick', 'diff-note', 'hud-lv', 'help-level'].forEach(function (k) { el[k.replace(/-/g, '_')] = $(k); });

  var ctx = el.cv.getContext('2d');
  var tctx = el.cv_title ? el.cv_title.getContext('2d') : null;

  var screen = 'title';
  var mode = 'campaign';
  var level = 1;   /* 지금 고른 난이도 — 1단계(쉬움, 기본) / 2단계(도전, 기존) */
  var navAt = 0;   /* 화면 전환 시각 — 전환 직후 Enter 연타로 답이 제출되지 않게 */
  /* 60초 타임어택 시작 유예 — 시작하자마자 60초가 깎이면 2초 배너와 첫 문제를 읽는
     동안 손해를 본다. 형제 단원과 같은 1.55초(모션 줄이기 0.95초) 동안 60초로
     고정해 두고, 그 뒤부터 시계가 줄어든다. */
  var TA_GRACE = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 0.95 : 1.55;
  var S = null, run = null;
  var save = null;
  var view = { w: 360, h: 620, dpr: 1, tall: true };
  var B = { x: 0, y: 0, w: 360, h: 620 };
  var lastTs = 0;

  /* ------------------------------------------------------------------ save
     1단계(쉬움)와 2단계(도전)는 진행·최고 기록을 따로 쌓는다 — 1단계에서 깬
     스테이지가 2단계 이어하기로 넘어오지 않게. 오개념·타임어택 등 공통 기록은 하나.
     예전 세이브(v1: stage·cleared·best·stageBest)는 골라 둔 단계의 기록으로 옮긴다. */
  function defaultSave() {
    return {
      version: SAVE_VERSION, level: 1, levelPicked: false,
      stage: 0, cleared: false, best: {},
      stageLv: { 1: 0, 2: 0 }, clearedLv: { 1: false, 2: false },
      bestLv: { 1: {}, 2: {} }, stageBestLv: { 1: {}, 2: {} },
      plays: 0, ta: {}, endless: {}, challenge: {}, misses: {},
      /* R8: 단계별 누적 걸린 시간(ms) — 이어하기로 돌아와도 앞서 깬 스테이지의 시간까지 합친다 */
      elapsedLv: { 1: 0, 2: 0 }, updatedAt: ''
    };
  }
  function lvKey() { return level === 2 ? '2' : '1'; }
  function progStage() { return Math.max(0, Math.min(D.STAGES.length, parseInt(save.stageLv[lvKey()], 10) || 0)); }
  function progCleared() { return !!save.clearedLv[lvKey()]; }
  function curBest() { return save.bestLv[lvKey()] || {}; }
  function otherBest() { return save.bestLv[lvKey() === '1' ? '2' : '1'] || {}; }
  function curStageBest() { return save.stageBestLv[lvKey()] || {}; }
  /* 이어서 시작할 스테이지 — 다 돌았으면 첫 스테이지 */
  function startIdx() { var p = progStage(); return p >= stageList().length ? 0 : p; }

  /* 저장값 방어 — 이 단원은 공용 merge를 쓰지 않고 원본 JSON을 직접 읽는다(기본값 안에 null 체크포인트가 없다).
     그래서 저장값이 배열·문자열·숫자처럼 모양이 어긋나거나 안쪽 칸이 깨져 있어도(예: updatedAt이 수,
     bestLv['1']·stageBestLv['1']이 문자열·배열, misses가 문자열) 타이틀·기록실이 깨지거나
     기록실이 save.updatedAt.slice 크래시로 아예 열리지 않게 여기서 모양을 다진다. */
  function isPlain(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  function safeKey(k) { return k !== '__proto__' && k !== 'constructor' && k !== 'prototype'; }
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
  var SCORE_CAP = 9999999, SOLVED_CAP = 9999, PLAYS_CAP = 99999, ELAPSED_CAP = 21600000;
  function clampInt(v, cap) { return Math.floor(numOr0(v, cap)); }
  /* 손상 저장값 정제 — 숫자로 읽히는 값(숫자·숫자 문자열)만 양의 정수로 클램프한다.
     true/배열/객체는 Number()가 1이 되기 쉬워 버리고, 거대 수(1e15)·소수·음수는 상한·0으로 다진다 자정 R5. */
  function numOr0(v, cap) {
    if (typeof v !== 'number' && typeof v !== 'string') return 0;
    var n = Number(v);
    if (!isFinite(n) || n <= 0) return 0;
    return cap === undefined ? n : Math.min(cap, n);
  }
  /* 등급은 실제로 나오는 네 글자만 — 손상 저장값의 긴 HTML·문자가 '등급' 자리에 그대로 찍히는 것 방지 */
  function cleanGrade(g) { return (g === 'S' || g === 'A' || g === 'B' || g === 'C') ? g : ''; }
  /* R9: 숫자로 읽히는 값(유한한 숫자·숫자 문자열)만 수로 본다 — true/배열/객체/'12abc' 같은
     오독을 막고, 음수·문자 점수가 0점으로 깎여 '0점 기록'으로 둔갑하지 않게 한다 */
  function numOnly(v) {
    if (typeof v === 'number') return isFinite(v) ? v : NaN;
    if (typeof v === 'string' && v.replace(/\s+/g, '') !== '') { var n = Number(v); return isFinite(n) ? n : NaN; }
    return NaN;
  }
  function cleanStat(v, nums) {
    if (!isPlain(v)) return {};
    var o = {};
    /* R8: 아는 수치 열쇠만 — 모르는 열쇠·hasOwnProperty·HTML 문자열이 기록 객체에 남지 않게 */
    (nums || []).forEach(function (k) {
      if (!own(v, k) || v[k] === undefined) return;
      /* R9: 0 이상의 유한한 수만 남긴다 — 음수·문자 점수는 그 칸을 버린다(0점 완주 기록은 살림) */
      var n = numOnly(v[k]);
      if (n !== n || n < 0) return;
      o[k] = Math.min(k === 'score' ? SCORE_CAP : SOLVED_CAP, Math.round(n));
    });
    if (own(v, 'accuracy') && v.accuracy !== undefined) {
      var av = numOnly(v.accuracy);
      if (av === av) o.accuracy = Math.min(1, Math.max(0, av));
    }
    if (own(v, 'grade') && v.grade !== undefined) {
      var g0 = cleanGrade(v.grade);
      /* R9: 점수가 양수인 기록에만 등급을 붙인다 — 점수 없는 등급('{grade:"S"}')은 버린다 */
      if (g0 && o.score !== undefined && o.score > 0) o.grade = g0;
    }
    return o;
  }
  function cleanBest(v) {
    if (!isPlain(v)) return {};
    var o = cleanStat(v, ['score']);
    return o.score ? o : {};
  }
  function cleanMisses(v) {
    if (!isPlain(v)) return {};
    var o = {};
    Object.keys(v).forEach(function (k) {
      /* 아는 오개념 코드(D.CODES의 자기 열쇠)만 — 낯선 열쇠가 기록실·오개념 경보에 원시 코드로 새지 않게 */
      if (!Object.prototype.hasOwnProperty.call(D.CODES, k) || !own(v, k)) return;
      var n = clampInt(v[k], 9999);
      if (n > 0) o[k] = n;
    });
    return o;
  }
  function cleanStageBest(v, maxN) {
    if (!isPlain(v)) return {};
    var o = {};
    var lim = maxN || D.STAGES.length;
    Object.keys(v).forEach(function (k) {
      if (!/^\d{1,2}$/.test(k) || !own(v, k)) return;
      var idx = parseInt(k, 10);
      if (!(idx >= 0 && idx < lim)) return;   /* 0..스테이지 수-1 만 */
      var b = cleanBest(v[k]);
      if (b.score) o[String(idx)] = b;
    });
    return o;
  }
  /* 하위 호환 요약값 — 중2 허브(hub.js)와 옛 기록이 읽는 최상위 stage·cleared·best 를
     난이도별 값(stageLv·clearedLv·bestLv)에서 항상 다시 계산해 채운다.
     진행도는 두 단계 중 최대, 클리어는 둘 중 하나라도 true, best 는 score 가 더 높은 객체.
     1단계로 바꿔도 2단계의 높은 진행·기록이 요약값에서 사라지지 않는다. */
  function syncSummary() {
    var n = D.STAGES.length;
    var s1 = Math.max(0, Math.min(n, parseInt(save.stageLv && save.stageLv['1'], 10) || 0));
    var s2 = Math.max(0, Math.min(n, parseInt(save.stageLv && save.stageLv['2'], 10) || 0));
    save.stage = Math.max(s1, s2);
    save.cleared = !!(save.clearedLv && (save.clearedLv['1'] || save.clearedLv['2']));
    var b1 = (save.bestLv && save.bestLv['1']) || {}, b2 = (save.bestLv && save.bestLv['2']) || {};
    var top = numOr0(b2.score) > numOr0(b1.score) ? b2 : b1;
    save.best = numOr0(top.score)
      ? { score: Math.min(SCORE_CAP, numOr0(top.score)), grade: cleanGrade(top.grade), accuracy: Math.min(1, numOr0(top.accuracy)) }
      : {};
  }
  function loadSave() {
    /* R9: 원본 문자열이 아예 없는 첫 방문과, 깨진 JSON·빈 문자열·'null'처럼 ArcadeSave.read가
       null을 돌려주는 손상값을 구분한다 — 종전에는 둘 다 raw===null 이라 손상값이 저장소에
       그대로 남았다(읽기만 실패하고 다시 쓰지 않음) */
    var rawStr0 = null;
    try { rawStr0 = localStorage.getItem(KEY); } catch (e00) { rawStr0 = null; }
    var raw = window.ArcadeSave.read(KEY, null);
    save = defaultSave();
    if (isPlain(raw)) {
      save.version = SAVE_VERSION;
      save.levelPicked = own(raw, 'levelPicked') && raw.levelPicked === true;   /* 문자열 'yes' 같은 값은 선택으로 치지 않는다 */
      save.level = (save.levelPicked && own(raw, 'level') && raw.level === 2) ? 2 : 1;
      save.plays = clampInt(own(raw, 'plays') ? raw.plays : 0, PLAYS_CAP);
      save.ta = cleanStat(own(raw, 'ta') ? raw.ta : (own(raw, 'timeattack') ? raw.timeattack : null), ['score', 'solved']);
      save.endless = cleanStat(own(raw, 'endless') ? raw.endless : null, ['score', 'solved']);
      save.challenge = cleanStat(own(raw, 'challenge') ? raw.challenge : null, ['score', 'solved']);
      save.misses = cleanMisses(own(raw, 'misses') ? raw.misses : null);
      /* R8: 단계별 누적 걸린 시간 — 0..6시간 정수만 */
      var elRaw = own(raw, 'elapsedLv') && isPlain(raw.elapsedLv) ? raw.elapsedLv : null;
      ['1', '2'].forEach(function (k) { save.elapsedLv[k] = elRaw ? clampInt(own(elRaw, k) ? elRaw[k] : 0, ELAPSED_CAP) : 0; });
      /* updatedAt은 기록실에서 slice(5,16)로 날짜를 잘라 쓴다 — nowIso()와 같은 ISO 형식만 남긴다.
         '2026-12-27<script>…'처럼 날짜 뒤에 다른 글자가 붙은 값은 버린다 */
      save.updatedAt = (own(raw, 'updatedAt') && typeof raw.updatedAt === 'string' && raw.updatedAt.length <= 40 &&
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/.test(raw.updatedAt)) ? raw.updatedAt : '';
      if (isPlain(raw.stageLv)) {
        ['1', '2'].forEach(function (k) {
          var stLen = D.stagesFor(k === '1' ? 1 : 2).length;
          save.stageLv[k] = clampInt(own(raw.stageLv, k) ? raw.stageLv[k] : 0, stLen);
          /* 클리어 여부는 진짜 true 일 때만 — 문자열 'yes' 같은 값이 '0/5 (완주)'로 보이던 것 방지 */
          save.clearedLv[k] = !!(isPlain(raw.clearedLv) && own(raw.clearedLv, k) && raw.clearedLv[k] === true);
          save.bestLv[k] = cleanBest(isPlain(raw.bestLv) && own(raw.bestLv, k) ? raw.bestLv[k] : null);
          save.stageBestLv[k] = cleanStageBest(isPlain(raw.stageBestLv) && own(raw.stageBestLv, k) ? raw.stageBestLv[k] : null, stLen);
          /* 클리어했는데 진행도가 덜 찬 옛·손상 저장은 '진행 2/5 (완주)'처럼 어긋나 보이지 않게 진행도를 끝까지 맞춘다 */
          if (save.clearedLv[k] && save.stageLv[k] < stLen) save.stageLv[k] = stLen;
        });
        /* 난이도별 값과 어긋난 옛 최상위 요약값(stage·cleared·best)이 더 크면 그때 고른 단계에 합친다 */
        var kLeg = (save.levelPicked && save.level === 2) ? '2' : '1';
        var legStage = clampInt(own(raw, 'stage') ? raw.stage : 0, D.STAGES.length);
        if (legStage > Math.max(save.stageLv['1'], save.stageLv['2'])) save.stageLv[kLeg] = legStage;
        if (own(raw, 'cleared') && raw.cleared === true && !save.clearedLv['1'] && !save.clearedLv['2']) save.clearedLv[kLeg] = true;
        var legBest = cleanBest(own(raw, 'best') ? raw.best : null);
        if (legBest.score && !save.bestLv['1'].score && !save.bestLv['2'].score) save.bestLv[kLeg] = legBest;
      } else {
        var k0 = save.level === 2 ? '2' : '1';
        var sLen0 = D.stagesFor(k0 === '1' ? 1 : 2).length;
        save.stageLv[k0] = clampInt(own(raw, 'stage') ? raw.stage : 0, sLen0);
        save.clearedLv[k0] = own(raw, 'cleared') && raw.cleared === true;
        if (save.clearedLv[k0] && save.stageLv[k0] < sLen0) save.stageLv[k0] = sLen0;
        save.bestLv[k0] = cleanBest(own(raw, 'best') ? raw.best : null);
        save.stageBestLv[k0] = cleanStageBest(own(raw, 'stageBest') ? raw.stageBest : null, sLen0);
      }
      /* R9: 완주 표시와 진행도를 양방향으로 맞춘다 — 클리어인데 진행이 덜 찼으면 끝까지 채우고,
         진행도가 단계 수만큼 찼는데(>= lenC) 완주가 아니면 완주로 — '5/5'인데 '이어하기'가 남는 어긋남 방지 */
      ['1', '2'].forEach(function (k) {
        var lenC = D.stagesFor(k === '1' ? 1 : 2).length;
        if (save.clearedLv[k] && save.stageLv[k] < lenC) save.stageLv[k] = lenC;
        if (save.stageLv[k] >= lenC) save.clearedLv[k] = true;
      });
    }
    syncSummary();
    /* 기본은 1단계(쉬움) — 타이틀에서 2단계를 직접 고른 기록(levelPicked)이 있을 때만 2단계로 기억한다. */
    level = (save.levelPicked && save.level === 2) ? 2 : 1;
    /* R8: 정제한 결과가 저장된 원본과 다르면(범위 밖 진행도·상한 넘은 점수·프로토타입 열쇠·낡은 형식)
       바로 다시 써 둔다 — 화면만 정리되고 저장·허브 요약에는 손상값이 남던 것.
       정상 저장은 키 순서와 무관하게 같으므로 다시 쓰지 않는다(updatedAt 유지) */
    if (rawStr0 !== null && stableStr(raw) !== stableStr(save)) writeSave();
  }
  function writeSave() {
    save.version = SAVE_VERSION;
    syncSummary();                       /* 최상위 stage·cleared·best는 항상 두 단계 통합 요약값으로 */
    save.updatedAt = window.ArcadeSave.nowIso();
    window.ArcadeSave.write(KEY, save);
  }

  /* --------------------------------------------------- 난이도 1단계 / 2단계
     1단계(쉬움)는 data.js의 사본(STAGES_EASY)과 쉬운 생성 풀을 쓰고,
     제한 시간은 1.5배, 터널은 한 칸 더(일반 5 · 보스 6)이다.
     2단계(도전)는 원본 STAGES·생성 풀·제한 시간·터널(4 · 보스 5) 그대로(기존 난이도). */
  function levelInfo() { return D.levelInfo(level); }
  function stageList() { return D.stagesFor ? D.stagesFor(level) : D.STAGES; }

  /* ------------------------------------------------------------------ util */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function stripTags(s) { return String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); }
  /* 화면의 버튼·링크에 포커스가 있는지 — 있으면 Enter/Space는 그 버튼의 기본 클릭에 맡긴다.
     종전에는 타이틀에서 '기록실'·모드 카드에 포커스를 두고 Enter를 눌러도 캠페인 인트로가 열렸고,
     인트로의 '← 나가기'는 게임을 시작했으며, 클리어의 '아케이드 홈'·'수업 리포트'는 '다음 스테이지'를,
     일시정지의 '이 스테이지 다시'·'나가기'는 '계속하기'를 눌렀다. scope 안의 컨트롤만 해당한다. */
  function focusedControl(scope) {
    var ae = document.activeElement;
    if (!ae || ae === document.body || ae === document.documentElement) return null;
    if (!(ae.closest && ae.closest('button, a[href], input, select, textarea, [role="radio"]'))) return null;
    if (scope && !(scope.contains && scope.contains(ae))) return null;
    return ae;
  }
  function now() { return Date.now(); }
  function elapsed() {
    if (!run) return 0;
    var p = run.pauseStart ? now() - run.pauseStart : 0;
    /* R8: 이어하기로 돌아온 판은 앞서 깬 스테이지들의 누적 시간(priorMs)을 더한다 */
    return Math.max(0, now() - run.startAt - run.pauseMs - p + (run.priorMs || 0));
  }
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a || 1; }

  /* --------------------------------------------------------------- 화면 전환 */
  function show(name) {
    screen = name;
    var list = document.querySelectorAll('.screen');
    for (var i = 0; i < list.length; i++) {
      list[i].classList.toggle('on', list[i].getAttribute('data-screen') === name);
    }
    document.body.classList.toggle('playing', name === 'play');
    navAt = now();
    if (name === 'play') layout();
    else {
      document.body.classList.remove('fever');
      /* [R6] 타이틀 미리보기 캔버스는 화면이 보일 때만 실제 상자를 잴 수 있다 — 플레이·기록실에서
         창을 회전·확대한 뒤 타이틀로 돌아오면 숨은 상태에서 잡힌 320×320 기본 크기로 그려져
         그림이 찌그러졌다. 타이틀을 보여 준 직후 실제 크기로 다시 맞춘다. */
      if (name === 'title') sizeTitle();
    }
    window.scrollTo(0, 0);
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
  function later(fn, ms) {
    var owner = S, seq = S ? S.seq : -1;
    function fire() {
      /* 예약을 건 판(owner)이 그대로일 때만 실행한다 — 종전에는 S.seq 만 비교해서,
         정답 직후 Esc→나가기 또는 터널 소진 뒤 700ms 안에 새 판을 시작하면 새 S도 seq가 1부터
         시작해 옛 예약(다음 스텝·판 종료)이 새 판의 첫 문항을 건너뛰거나 새 판을 바로 끝냈다. */
      if (!S || S !== owner || S.seq !== seq) return;
      if (S.phase !== 'run' || screen !== 'play') return;   /* R9: 판이 끝났거나(타임어택 종료·챌린지 실패) 플레이 화면을 벗어난 뒤의 지연 콜백 차단 */
      if (S.sub && S.sub.phase !== 'run') return;
      if (S.paused) { setTimeout(fire, 140); return; }
      fn();
    }
    setTimeout(fire, ms);
  }
  /* 피드백 띠 내리기 */
  function clearFeed() {
    if (!el.feed) return;
    clearTimeout(renderFeed._t);
    el.feed.className = 'feed';
  }

  /* ---------------------------------------------------------------- 레이아웃 */
  function sizeTitle() {
    if (!el.cv_title) return;
    var box = el.cv_title.parentNode.getBoundingClientRect();
    /* [R6] 숨은 화면에서는 상자가 0이라 320×320 기본값으로 굳었다 — 실제로 보일 때
       (show('title')) 다시 재고, 0이면 그대로 둔다. */
    var w = Math.round(box.width), h = Math.round(box.height);
    if (!w || !h) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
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
    var shell = document.querySelector('.play-shell');
    var hudEl = document.querySelector('.hud');
    var headEl = document.querySelector('.play-head');
    var ctlEl = document.querySelector('.controls');
    var vw = window.innerWidth, vh = window.innerHeight;
    /* 모바일 풀블리드: 600px 이하 세로 화면에서는 캔버스가 좌우 여백·흰 액자 없이
       화면 폭을 그대로 꽉 채우고, 높이는 cabinet의 남은 세로 공간을 모두 쓴다.
       종전 0.575 고정 비율은 360×640에서 폭 267px(74.2%)로 줄고 360×740·390×844
       에서도 좌우 여백과 액자 테두리가 남았다. park.css 풀블리드 규칙과 같은 기준.
       768 태블릿·PC 와이드(1280×720·1920×945) 레이아웃은 그대로 둔다. */
    var fullBleed = vw <= 600 && vh >= vw;
    var cw = Math.max(300, el.cabinet.clientWidth || 360);
    var w, h, asp;
    if (fullBleed) {
      /* CSS(@media ≤600px 세로)에서 cabinet 패딩·화면 좌우 패딩이 0이므로
         cabinet의 client 크기가 곧 화면에 꽉 찬 캔버스 크기다 */
      w = Math.floor(el.cabinet.clientWidth || vw);
      var cabH = el.cabinet.clientHeight;
      if (!cabH || cabH < 120) {
        /* 아직 화면이 열리기 전(숨김 상태)이면 남은 높이로 어림한다 */
        var shFallback = shell ? shell.clientHeight : 0;
        if (shFallback < 200) shFallback = vh - 20;
        var usedFb = (hudEl ? hudEl.offsetHeight : 44) + (headEl ? headEl.offsetHeight : 46) +
          (ctlEl ? ctlEl.offsetHeight : 18) + 26;
        cabH = Math.max(220, shFallback - usedFb);
      }
      h = Math.floor(cabH);
      asp = w / h;
    } else {
      var shellH = shell ? shell.clientHeight : 0;
      if (shellH < 200) shellH = window.innerHeight - 20;
      var used = (hudEl ? hudEl.offsetHeight : 44) + (headEl ? headEl.offsetHeight : 46) +
        (ctlEl ? ctlEl.offsetHeight : 18) + 26;
      /* [R6] 가로로 눕힌 작은 화면(740×420·844×390·667×375·568×320)은 세로 0.575 틀과 300px 최소
         높이 때문에 캔버스가 cabinet 밖으로 삐져나와 프롬프트·칩을 덮었다 — 비율을 화면에 맞추고
         최소 높이는 들어갈 수 있는 높이(ch)를 넘지 않는 선에서만 지킨다 */
      var land = vw > vh && vh <= 520;
      var wideLand = vw >= 640 && vw > vh * 1.3;
      var ch = Math.max(land ? 110 : 220, shellH - used);
      if (vw >= 1024) asp = clamp(cw / ch, 1.26, 1.72);
      else if (wideLand) asp = clamp(cw / ch, 1.26, 1.90);
      else if (vw >= 768) asp = (cw / ch > 1.15) ? 1.40 : 0.82;
      else asp = land ? clamp(cw / ch, 1.10, 1.80) : 0.575;
      w = Math.min(cw, vw - 8); h = w / asp;
      if (h > ch) { h = ch; w = h * asp; }
      w = Math.round(w); h = Math.round(h);
      if (land) {
        if (h > ch) h = Math.max(100, Math.floor(ch));
        if (w > cw) w = Math.max(160, Math.floor(cw));
        w = Math.max(160, w); h = Math.max(110, h);
        if (h > ch) h = Math.max(100, Math.floor(ch));
      } else {
        w = Math.max(240, w); h = Math.max(300, h);
      }
    }
    el.wrap.style.width = w + 'px';
    el.wrap.style.height = h + 'px';
    el.wrap.style.maxWidth = '100%';

    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var pxW = Math.round(w * dpr), pxH = Math.round(h * dpr);
    /* 크기가 그대로면 캔버스를 다시 잡지 않는다(다시 잡으면 캔버스가 지워져 한 프레임 깜빡임) */
    if (el.cv.width !== pxW) el.cv.width = pxW;
    if (el.cv.height !== pxH) el.cv.height = pxH;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view.w = w; view.h = h; view.dpr = dpr; view.tall = h > w * 1.08;
    B = boardRect(w, h);
    if (tctx) sizeTitle();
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
      attempts: 0, correct: 0, firstTry: 0, total: 0, cleared: false, carry: 0, elapsedMs: 0, newRecord: false,
      maxCombo: 0,   /* 판 전체 최고 콤보 — S.maxCombo는 스테이지마다 0으로 돌아가 마지막 스테이지 값만 남던 것 */
      missMark: {}
    };
    save.plays = Math.min(PLAYS_CAP, (save.plays || 0) + 1);
    writeSave();
    startStage(si);
  }

  function startStage(idx) {
    var list = stageList();
    var st = list[clamp(idx, 0, list.length - 1)];
    var energy = level === 1 ? 5 : 4;
    if (mode === 'endless') energy = 3;
    else if (mode === 'challenge') energy = 1;
    else if (mode === 'timeattack') energy = 0;
    if (mode === 'campaign' && st.boss) energy = level === 1 ? 6 : 5;

    var rounds = [];
    if (mode === 'campaign') rounds = st.rounds.slice();
    /* 타임어택·챌린지 문항은 nextGenerated()가 그때그때 만들어 S.rounds에 쌓는다 —
       종전처럼 문항 풀을 미리 채워 두어도 시작(nextGenerated)이 새 문항을 뒤에 붙이고
       그 문항부터 소비해 미리 채운 배열은 한 번도 쓰이지 않았다(미사용 taPool 제거) */

    S = {
      mode: mode,
      stageIdx: mode === 'campaign' ? clamp(idx, 0, list.length - 1) : 0,
      phase: 'run',
      paused: false,
      t: 0,
      roundIdx: 0,
      rounds: rounds,
      round: null, step: null, stepIdx: 0,
      energy: energy, maxEnergy: Math.max(energy, 1),
      score: (mode === 'campaign' && run && run.carry) ? run.carry : 0,
      scoreBase: (mode === 'campaign' && run && run.carry) ? run.carry : 0,
      combo: 0, maxCombo: 0, feverT: 0,
      /* 이 스테이지에 들어올 때의 판 전체 최고 콤보 — '이 스테이지 다시'로 버린 시도의
         콤보가 판 최고 콤보로 남지 않게 되돌릴 기준값 */
      runMaxBase: (mode === 'campaign' && run) ? (run.maxCombo || 0) : 0,
      solved: 0, totalRounds: mode === 'campaign' ? st.rounds.length : 0,
      shake: 0, flash: 0, flashColor: '#ffd166',
      sub: { phase: 'run', wrongs: 0, doneT: 0 },
      gridCols: 0, gridRows: 0,
      stageStats: { attempts: 0, correct: 0, firstTry: 0, total: 0, misses: {} },
      timeLeft: 0, clock: 0, limitT: mode === 'timeattack' ? -TA_GRACE : 0, readyT: 0,
      dust: [], hit: [],
      in: null,
      boss: mode === 'campaign' && st.boss ? { hp: st.rounds.length, max: st.rounds.length, hit: 0, line: energy, maxLine: Math.max(energy, 1) } : null,
      chipsSig: '',
      seq: 0
    };
    layout();
    show('play');
    /* 새 스테이지·재시작으로 새 판이 시작되면 피버 테두리(body.fever)도 내린다 — 종전에는
       피버 중 일시정지→다시 하기로 새 판을 시작하면 S.feverT는 0인데 body.fever가 남아
       초록 테두리가 판 내내(틀 제목으로 나갈 때까지) 붙어 있었다 */
    document.body.classList.remove('fever');
    if (el.feed) el.feed.className = 'feed';
    syncHud(); syncSide(); syncChips();
    if (mode === 'campaign') startRound(0);
    else nextGenerated();
    showBanner();
    SFX.play(S.boss ? 'bossSpawn' : 'start');
    if (mode === 'timeattack') {
      /* 시작 유예(1.55초)는 플레이 시간에도 넣지 않는다 — 리포트 '걸린 시간'이 60초로 남게 */
      if (run) run.startAt = now() + Math.round(TA_GRACE * 1000);
      toast('⏱ 60초 타임어택 — 오답 1회 −30점');
    }
  }

  function curStage() { var list = stageList(); return list[S ? S.stageIdx : 0] || list[0]; }
  function stageName() {
    if (mode === 'campaign') return curStage().name;
    if (mode === 'timeattack') return '60초 타임어택';
    if (mode === 'endless') return '무한 터널';
    return '챌린지 터널';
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

  /* -------------------------------------------------------------- 라운드/스텝 */
  function setPrompt(html) { el.prompt.innerHTML = html || ''; }

  function startRound(i) {
    S.roundIdx = i;
    S.round = S.rounds[i];
    if (!S.round) return;
    S.stepIdx = 0;
    S.roundRevealed = false;
    S.sub = { phase: 'run', wrongs: 0, doneT: 0 };
    S.dust = [];
    beginStep();
  }

  function nextGenerated() {
    var lv = Math.min(2, Math.floor(S.solved / 3));
    var r = D.genRound(lv, level === 1);
    S.rounds.push(r);
    S.roundIdx = S.rounds.length - 1;
    S.round = r;
    S.stepIdx = 0;
    S.roundRevealed = false;
    S.sub = { phase: 'run', wrongs: 0, doneT: 0 };
    S.dust = [];
    beginStep();
  }

  function clockFor(step) {
    var base = { grid: 26, link: 22, ratio: 28, gauge: 24, stamp: 18 }[step.type] || 20;
    if (step.type === 'grid' && step.bundle) base = 34;
    var out;
    if (mode === 'timeattack') out = base * 0.60;
    else if (mode === 'challenge') out = base * 0.78;
    else if (mode === 'endless') {
      var d = Math.floor(S.solved / 3) * 1.2;
      out = Math.max(6.5, base - d);
    } else out = base;
    /* 1단계(쉬움)는 제한 시간을 1.5배로 넉넉하게 — 2단계는 기존 그대로 */
    if (level === 1) out = Math.round(out * 1.5 * 10) / 10;
    return out;
  }

  function beginStep() {
    S.step = S.round.steps[S.stepIdx] || S.round.steps[0];
    S.seq = (S.seq || 0) + 1;
    S.gridCols = 0; S.gridRows = 0;
    /* 앞 스텝에서 눌러 포커스가 남은 조작 칩은 새 문항에서 Enter·Space의 기본 클릭으로
       다시 눌린다(연속 분기 잇기에서 Enter가 이전에 누른 칩을 눌러 오답이 되던 것) → 포커스를 비운다 */
    if (document.activeElement && el.chips && el.chips.contains(document.activeElement)) {
      try { document.activeElement.blur(); } catch (e0) { /* 무시 */ }
    }
    var st = S.step;
    /* 숫자 카드 패드 순서는 스텝이 시작될 때마다 새로 섞는다 — 정답 숫자가 늘 같은 자리에 남지 않게 */
    if (st.type === 'ratio' && D.shuffle && st.pad) {
      if (!st._pad0) st._pad0 = st.pad.slice();
      st.pad = D.shuffle(st._pad0);
    }
    /* 분기 잇기 두 버튼도 스텝마다 좌우를 새로 섞는다 — 늘 오른쪽(×)만 누르는 자리 찍기가 통하지 않게 */
    if (st.type === 'link') st._linkOrder = Math.random() < 0.5 ? [0, 1] : [1, 0];
    S.clock = clockFor(st);
    S.timeLeft = S.clock;
    S.readyT = 0.35;
    S.sub.phase = 'run';
    S.sub.wrongs = 0;
    S.stepT = 0;

    var inState = { state: 'idle', t: 0, stampT: 0, okT: 0 };
    if (st.type === 'grid') {
      inState.marks = st.cells.map(function () { return false; });
      inState.cursor = 0;
    } else if (st.type === 'link') {
      inState.pick = -1;
    } else if (st.type === 'ratio') {
      inState.pick = { num: '', den: '' };
      inState.slot = 'num';
      inState.keyBuf = '';
      inState.keySlot = '';
    } else if (st.type === 'gauge') {
      inState.val = 0;
    } else if (st.type === 'stamp') {
      inState.pick = -1;
    }
    S.in = inState;

    setPrompt(st.ask || '');
    clearFeed();
    syncHud(); syncSide(); syncChips(); syncPadHint();
    if (screen === 'play') {
      requestAnimationFrame(layout);
      /* 상태 칩·하트 수처럼 동기화 직후에 높이가 정해지는 DOM을 반영해 한 번 더 맞춘다 */
      setTimeout(function () { if (screen === 'play') layout(); }, 160);
    }
  }

  function nextStep() {
    if (S.stepIdx + 1 < S.round.steps.length) {
      S.stepIdx++;
      beginStep();
      return;
    }
    roundSolved();
  }

  function roundSolved() {
    if (!S || S.phase !== 'run' || S.sub.phase === 'done') return;
    S.sub.phase = 'done';
    S.sub.doneT = 0.85;
    S.solved++;
    var st = S.stageStats;
    if (!S.roundRevealed) {
      st.total++;
      st.correct++;
      st.attempts += 1;
      if (S.sub.wrongs === 0) st.firstTry++;
      if (run) {
        run.total++; run.correct++; run.attempts += 1;
        if (S.sub.wrongs === 0) run.firstTry++;
      }
    }
    if (S.boss) {
      S.boss.hp = Math.max(0, S.boss.hp - 1);
      S.boss.hit = 0.35;
      SFX.play('bossHit');
      if (S.boss.hp === 0) setTimeout(function () { if (S && S.boss && S.phase === 'run' && S.sub.phase === 'done') SFX.play('bossDown'); }, 220);
    }
    syncHud(); syncSide();
  }

  function nextRound() {
    if (mode !== 'campaign') {
      if (mode === 'challenge' && S.solved >= 15) { endRun(); return; }
      if (mode === 'endless' || mode === 'challenge') S.stageIdx = Math.min(4, Math.floor(S.solved / 3));
      nextGenerated();
      return;
    }
    var nxt = S.roundIdx + 1;
    if (nxt >= S.rounds.length) { stageClear(); return; }
    startRound(nxt);
  }

  /* ------------------------------------------------------------------ 판정 */
  function addMiss(code, title, note, snd) {
    if (!S) return;
    S.sub.wrongs++;
    S.stageStats.attempts++;
    if (run) { run.attempts++; run.misses[code] = (run.misses[code] || 0) + 1; }
    S.stageStats.misses[code] = (S.stageStats.misses[code] || 0) + 1;
    loseEnergy();
    S.combo = 0;
    S.shake = 0.42;
    S.flash = 0.5; S.flashColor = '#ffb3c1';
    renderFeed('bad', title, note, D.CODES[code] ? D.CODES[code].label : '');
    SFX.play(snd || 'wrong');
    syncHud(); syncSide();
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
        toast('터널 재가동 — 칸 2');
        renderHearts();
      } else if (mode === 'endless' || mode === 'challenge') {
        later(function () { endRun('line'); }, 700);
      }
    }
  }
  function renderFeed(kind, title, note, code) {
    var f = el.feed;
    if (!f) return;
    f.className = 'feed on' + (kind === 'good' ? ' good' : '');
    /* 피드 문구는 전부 글자로 — 데이터·문자열에 태그가 섞여도 실행되지 않게 */
    f.innerHTML = '<span class="ft">' + esc(title) + (code ? ' · ' + esc(code) : '') + '</span><span class="fb">' + esc(note) + '</span>';
    clearTimeout(renderFeed._t);
    renderFeed._t = setTimeout(function () { f.className = 'feed'; }, 3800);
  }
  function bumpCombo() {
    S.combo++;
    S.maxCombo = Math.max(S.maxCombo, S.combo);
    if (run) run.maxCombo = Math.max(run.maxCombo || 0, S.combo);
    if (S.combo >= 3 && S.feverT <= 0) triggerFever();
  }
  function goodScore(base, n) {
    addScore(base + comboBonus(n));
    bumpCombo();
    S.flash = 0.26; S.flashColor = '#c9f7ff';
    bumpPill();
  }
  function spawnDust(color) {
    if (!S) return;
    for (var i = 0; i < 24; i++) {
      S.dust.push({
        x: B.x + B.w * (0.2 + Math.random() * 0.6),
        y: B.y + B.h * (0.35 + Math.random() * 0.3),
        vx: (Math.random() - 0.5) * 70,
        vy: -20 - Math.random() * 70,
        r: 1.4 + Math.random() * 2.6,
        t: 0, dur: 0.55 + Math.random() * 0.4,
        color: color || '#ffd166'
      });
    }
  }

  /* ----------------------------------------------------------- ① 경우 세기 */
  function tapCell(i) {
    if (!S || !S.step || S.step.type !== 'grid' || S.sub.phase !== 'run') return;
    if (S.in.state !== 'idle') return;
    S.in.marks[i] = !S.in.marks[i];
    S.in.cursor = i;
    SFX.play(S.in.marks[i] ? 'count' : 'tick');
    syncSide();
  }
  function tapRow(r) {
    if (!S || !S.step || S.step.type !== 'grid' || S.sub.phase !== 'run') return;
    if (S.in.state !== 'idle') return;
    var st = S.step, all = true, i;
    for (i = 0; i < st.cols; i++) if (!S.in.marks[r * st.cols + i]) all = false;
    for (i = 0; i < st.cols; i++) S.in.marks[r * st.cols + i] = !all;
    SFX.play(all ? 'tick' : 'count');
    syncSide();
  }
  function clearGrid() {
    if (!S || !S.step || S.step.type !== 'grid' || S.in.state !== 'idle') return;
    S.in.marks = S.step.cells.map(function () { return false; });
    SFX.play('erase');
    syncSide();
  }
  function confirmGrid() {
    if (!S || !S.step || S.step.type !== 'grid' || S.sub.phase !== 'run') return;
    if (S.in.state !== 'idle') return;
    var st = S.step, ok = true, marked = 0, need = 0;
    for (var i = 0; i < st.cells.length; i++) {
      if (!!S.in.marks[i] !== !!st.cells[i].ok) ok = false;
      if (S.in.marks[i]) marked++;
      if (st.cells[i].ok) need++;
    }
    if (ok) {
      S.in.state = 'ok';
      addScore(100);
      bumpCombo();
      bumpPill();
      S.flash = 0.26; S.flashColor = '#c9f7ff';
      spawnDust('#6fe0c4');
      SFX.play('clack');
      renderFeed('good', '빠짐없이 셌어요 — ' + marked + '가지', (st.note || '') + (st.steps ? '  ' + st.steps : ''), '');
      syncHud(); syncSide();   /* [R6] 정답 직후 점수·콤보를 HUD·사이드에 바로 반영(다음 스텝까지 옛 값으로 남던 것) */
      later(nextStep, 760);
    } else {
      var lack = marked < need;
      /* 판정 중에는 state='bad'로 잠가 연타·중복 집계를 막고, 빠진 칸·더 센 칸을
         drawGrid의 bad 표시로 바로 보여 준다(다른 4유형과 같은 흐름). */
      S.in.state = 'bad';
      addMiss(st.code || 'total-cases-miss',
        lack ? '빠뜨린 칸이 있어요' : '세지 말아야 할 칸이 섞였어요',
        (lack ? '조건에 맞는 칸을 모두 골라야 해요. ' : '조건에 맞는 칸만 골라야 해요. ') + (st.note || ''));
      later(function () {
        if (S.sub.wrongs >= 2) revealAndAdvance(st);
        else { S.in.state = 'idle'; S.timeLeft = Math.max(6, S.clock * 0.7); }
      }, 1000);
    }
  }

  /* ------------------------------------------------------------ ② 분기 잇기 */
  function pickLink(i) {
    if (!S || !S.step || S.step.type !== 'link' || S.sub.phase !== 'run') return;
    if (S.in.state !== 'idle') return;
    var st = S.step;
    var want = st.op === '+' ? 0 : 1;
    S.in.pick = i;
    if (i === want) {
      S.in.state = 'ok';
      S.in.okT = 0;
      addScore(110);
      bumpCombo();
      bumpPill();
      S.flash = 0.26; S.flashColor = '#c9f7ff';
      spawnDust('#6fe0c4');
      SFX.play('link');
      setTimeout(function () { if (S && S.phase === 'run' && S.sub.phase === 'run' && !S.paused) SFX.play('clack'); }, 260);
      renderFeed('good', (st.op === '+' ? '갈림길을 이어 붙였어요 — ' : '통로를 직렬로 이었어요 — ') + st.result,
        (st.note || '') + (st.steps ? '  ' + st.steps : ''), '');
      syncHud(); syncSide();
      later(nextStep, 980);
    } else {
      S.in.state = 'bad';
      addMiss(st.code || 'or-and-mix', '길이 끊겼어요',
        /* 앞 문장이 규칙을 다시 말해 같은 말이 두 번 나오고 모바일 한 줄을 넘겼다 → 누를 버튼 이름 + 규칙 + 식 */
        (st.op === '+' ? '이어 붙이기(+)를 골라야 해요. ' : '직렬 연결(×)을 골라야 해요. ')
        + (st.note || ''));
      later(function () {
        if (S.sub.wrongs >= 2) revealAndAdvance(st);
        else { S.in.state = 'idle'; S.in.pick = -1; S.timeLeft = Math.max(5, S.clock * 0.62); }
      }, 1000);
    }
  }

  /* ----------------------------------------------------------- ③ 확률 카드 */
  function tapSlot(v) {
    if (!S || !S.step || S.step.type !== 'ratio' || S.sub.phase !== 'run') return;
    if (S.in.state !== 'idle') return;
    S.in.slot = v;
    S.in.keyBuf = ''; S.in.keySlot = '';
    SFX.play('tick');
  }
  function tapNum(v) {
    if (!S || !S.step || S.step.type !== 'ratio' || S.sub.phase !== 'run') return;
    if (S.in.state !== 'idle') return;
    S.in.keyBuf = ''; S.in.keySlot = '';
    if (S.in.slot === 'num') {
      S.in.pick.num = String(v);
      S.in.slot = S.in.pick.den === '' ? 'den' : 'num';
    } else {
      S.in.pick.den = String(v);
      S.in.slot = S.in.pick.num === '' ? 'num' : 'den';
    }
    SFX.play('slide');
  }
  function confirmRatio() {
    if (!S || !S.step || S.step.type !== 'ratio' || S.sub.phase !== 'run') return;
    if (S.in.state !== 'idle') return;
    var st = S.step;
    var n = parseInt(S.in.pick.num, 10), d = parseInt(S.in.pick.den, 10);
    if (!n || !d) { toast('분자와 분모를 먼저 채우세요'); return; }
    var good = (n * st.answer[1] === st.answer[0] * d);
    if (good) {
      S.in.state = 'ok';
      var g = gcd(n, d);
      /* 이미 기약분수면 카드에 쓴 분수와 같은 `= a/b`가 겉에 한 번 더 붙으므로 약분했을 때만 보여 준다 */
      S.in.simplified = (g > 1) ? ((d / g === 1) ? String(n / g) : (n / g) + '/' + (d / g)) : '';
      addScore(130);
      bumpCombo();
      bumpPill();
      S.flash = 0.26; S.flashColor = '#c9f7ff';
      spawnDust('#6fe0c4');
      SFX.play('clack');
      renderFeed('good', '확률 카드 완성 — ' + n + '/' + d,
        (st.note || '') + (st.steps ? '  ' + st.steps : ''), '');
      syncHud(); syncSide();
      later(nextStep, 820);
    } else {
      S.in.state = 'bad';
      var swapped = (n * st.answer[0] === st.answer[1] * d);
      var tiny = (st.answer[0] * st.answer[1] === n * d);
      addMiss(swapped ? 'prob-num-denom' : (tiny ? 'independent-add' : (st.code || 'prob-num-denom')),
        swapped ? '분자와 분모가 뒤집혔어요' : '확률 카드가 맞지 않아요',
        (swapped ? '분자는 사건의 경우, 분모는 전체 경우예요. ' : '') + (st.note || '') +
        (st.steps ? '  ' + st.steps : ''));
      later(function () {
        if (S.sub.wrongs >= 2) revealAndAdvance(st);
        else { S.in.state = 'idle'; S.timeLeft = Math.max(6, S.clock * 0.68); }
      }, 1000);
    }
  }

  /* ----------------------------------------------------------- ④ 확률 게이지 */
  function setGauge(x) {
    if (!S || !S.step || S.step.type !== 'gauge' || S.sub.phase !== 'run') return;
    if (S.in.state !== 'idle') return;
    var v = Math.round(clamp(x, 0, 1) * 20) / 20;
    if (v !== S.in.val) {
      S.in.val = v;
      SFX.play('tick');
    }
  }
  function nudgeGauge(d) {
    if (!S || !S.step || S.step.type !== 'gauge' || S.sub.phase !== 'run') return;
    if (S.in.state !== 'idle') return;
    S.in.val = clamp(Math.round((S.in.val + d) * 20) / 20, 0, 1);
    SFX.play('move');
  }
  function confirmGauge() {
    if (!S || !S.step || S.step.type !== 'gauge' || S.sub.phase !== 'run') return;
    if (S.in.state !== 'idle') return;
    var st = S.step;
    if (Math.abs(S.in.val - st.p) < 0.001) { toast('일어날 확률이 아니라 아닐 확률이에요'); return; }
    if (Math.abs(S.in.val - st.target) < 0.001) {
      S.in.state = 'ok';
      addScore(115);
      bumpCombo();
      bumpPill();
      S.flash = 0.26; S.flashColor = '#c9f7ff';
      spawnDust('#6fe0c4');
      SFX.play('clack');
      renderFeed('good', '여사건 게이지 ' + st.target.toFixed(1), (st.note || '') + (st.steps ? '  ' + st.steps : ''), '');
      syncHud(); syncSide();
      later(nextStep, 760);
    } else {
      S.in.state = 'bad';
      addMiss(st.code || 'complement-flip', '게이지가 어긋났어요',
        '아닐 확률은 1에서 빼요. ' + (st.note || ''));
      later(function () {
        if (S.sub.wrongs >= 2) revealAndAdvance(st);
        else { S.in.state = 'idle'; S.timeLeft = Math.max(6, S.clock * 0.68); }
      }, 1000);
    }
  }

  /* ------------------------------------------------------------- ⑤ 적발 도장 */
  function pickStamp(i) {
    if (!S || !S.step || S.step.type !== 'stamp' || S.sub.phase !== 'run') return;
    if (S.in.state !== 'idle') return;
    var st = S.step;
    var claimTrue = st.claim.verdict === 'true';
    var saidTrue = (i === 0);
    S.in.pick = i;
    S.in.stampT = 0;
    S.in.verdict = saidTrue ? 'true' : 'forged';
    if (saidTrue === claimTrue) {
      S.in.state = 'ok';
      S.in.correct = true;
      addScore(120);
      bumpCombo();
      bumpPill();
      S.flash = 0.26; S.flashColor = claimTrue ? '#c9f7ff' : '#ffd9e0';
      spawnDust(claimTrue ? '#6fe0c4' : '#ffb3c1');
      S.shake = claimTrue ? 0 : 0.3;
      SFX.play('seal');
      renderFeed('good', claimTrue ? '승인 — 맞는 보고서였어요' : '적발 — 위조 보고서였어요',
        (st.note || '') + (st.steps ? '  ' + st.steps : ''), '');
      syncHud(); syncSide();
      later(nextStep, 1000);
    } else {
      S.in.state = 'bad';
      S.in.correct = false;
      addMiss(st.code || 'prob-range', claimTrue ? '맞는 보고서를 적발했어요' : '위조 보고서를 승인했어요',
        (st.note || '') + (st.steps ? '  ' + st.steps : ''));
      later(function () {
        if (S.sub.wrongs >= 2) revealAndAdvance(st);
        else { S.in.state = 'idle'; S.in.pick = -1; S.timeLeft = Math.max(6, S.clock * 0.66); }
      }, 1100);
    }
  }

  function hintOf(step) {
    if (!step) return '';
    if (step.type === 'grid') {
      var okc = step.cells.filter(function (c) { return c.ok; }).length;
      return '정답은 ' + okc + '가지. ' + (step.steps || '');
    }
    if (step.type === 'link') return (step.op === '+' ? '이어 붙이기 — ' : '직렬 연결 — ') + (step.steps || '');
    if (step.type === 'ratio') return '정답은 ' + step.answer[0] + '/' + step.answer[1] + '. ' + (step.steps || '');
    if (step.type === 'gauge') return '정답은 ' + step.target.toFixed(1) + '. ' + (step.steps || '');
    return (step.claim.verdict === 'true' ? '정답은 승인. ' : '정답은 적발. ') + (step.steps || '');
  }

  function revealAndAdvance(step) {
    if (!S || S.phase !== 'run' || S.sub.phase !== 'run') return;
    S.sub.phase = 'done';
    S.sub.doneT = 1.5;
    var stt = S.stageStats;
    if (!S.roundRevealed) {
      S.roundRevealed = true;
      stt.total++;
      if (run) run.total++;
    }
    /* 보스 체력은 라운드의 마지막 스텝에서 한 번만 깎는다 — 정답(roundSolved)으로 깎은 회차와
       합쳐 보스 체력이 문항 수만큼 정확히 0이 된다(여러 스텝 라운드에서 스텝마다 깎이던 버그) */
    if (S.boss && S.stepIdx + 1 >= S.round.steps.length) {
      S.boss.hp = Math.max(0, S.boss.hp - 1);
      S.boss.hit = 0.35;
      if (S.boss.hp === 0) setTimeout(function () { if (S && S.boss && S.phase === 'run') SFX.play('bossDown'); }, 220);
    }
    S.in.state = 'ok';
    if (step.type === 'grid') {
      S.in.marks = step.cells.map(function (c) { return !!c.ok; });
    } else if (step.type === 'link') {
      S.in.pick = step.op === '+' ? 0 : 1;
      S.in.okT = 0;
    } else if (step.type === 'ratio') {
      S.in.pick = { num: String(step.answer[0]), den: String(step.answer[1]) };
      S.in.slot = '';
      var g = gcd(step.answer[0], step.answer[1]);
      S.in.simplified = (g > 1) ? ((step.answer[1] / g === 1) ? String(step.answer[0] / g) : (step.answer[0] / g) + '/' + (step.answer[1] / g)) : '';
    } else if (step.type === 'gauge') {
      S.in.val = step.target;
    } else if (step.type === 'stamp') {
      S.in.correct = true;
      S.in.verdict = step.claim.verdict;
      S.in.pick = step.claim.verdict === 'true' ? 0 : 1;
      S.in.stampT = 0;
    }
    renderFeed('good', '정답 확인', hintOf(step), '');
    syncHud(); syncSide();
  }

  /* --------------------------------------------------------------- 업데이트 */
  function phaseOf() { return S && S.in ? S.in.state : 'idle'; }

  function update(dt) {
    if (!S || S.paused) return;
    S.t += dt;
    if (S.stepT !== undefined) S.stepT += dt;
    if (S.feverT > 0) { S.feverT -= dt; if (S.feverT <= 0) document.body.classList.remove('fever'); }
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 1.7);
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 1.9);
    if (S.boss && S.boss.hit > 0) S.boss.hit = Math.max(0, S.boss.hit - dt * 2);
    if (S.in) {
      if (S.in.state === 'ok' && S.in.okT !== undefined) S.in.okT += dt;
      if (S.in.stampT !== undefined) S.in.stampT += dt;
    }
    S.dust.forEach(function (p) { p.t += dt; });
    S.dust = S.dust.filter(function (p) { return p.t < p.dur; });

    /* 타임어택 60초 — 판정 연출·대기 중에도 흘러가야 한다(빨리 답할수록 멈춰 버리던 문제) */
    if (mode === 'timeattack' && S.phase === 'run') {
      S.limitT += dt;
      if (S.limitT >= 60) { endRun('time'); return; }
      /* [R6] 시작 유예(limitT < 0, 1.55초) 동안에는 첫 문제의 제한 시간·전환(정답 카드)도
         멈춘다 — 전에는 준비 유예(0.35초)가 끝나자마자 첫 문제 시계가 유예가 남은 1.2초
         동안 흘러, 유예를 다 읽기 전에 첫 문제 시간이 줄었다. 준비 유예 카운트만 줄인다 */
      if (S.limitT < 0) {
        if (S.sub.phase === 'run' && S.readyT > 0) S.readyT -= dt;
        return;
      }
    }

    if (S.sub.phase === 'done') {
      S.sub.doneT -= dt;
      if (S.sub.doneT <= 0) {
        if (S.round && S.stepIdx + 1 < S.round.steps.length) { S.stepIdx++; beginStep(); }
        else nextRound();
      }
      return;
    }
    if (!S.step) return;
    if (S.readyT > 0) { S.readyT -= dt; return; }

    var ph = phaseOf();
    if (ph !== 'idle') return;   /* 판정 연출 중에는 타이머를 세지 않는다 */
    S.timeLeft -= dt;
    if (S.timeLeft <= 0) { S.timeLeft = 0; timeOut(); }
  }

  function timeOut() {
    var step = S.step;
    if (!S || S.phase !== 'run' || S.sub.phase !== 'run') return;
    addMiss('time-out', '시간 초과 — 터널이 닫혔어요', hintOf(step), 'timeout');
    S.in.state = 'bad';
    later(function () { revealAndAdvance(step); }, 850);
  }

  /* ------------------------------------------------------------------ 렌더 */
  function render() {
    var w = view.w, h = view.h;
    A.drawBackdrop(ctx, w, h, view.tall, S ? S.t : 0);
    if (!S) return;
    ctx.save();
    if (S.shake > 0 && S.sub.phase !== 'done') {
      var m = S.shake * 6;
      ctx.translate(Math.sin(S.t * 70) * m, Math.cos(S.t * 63) * m * 0.6);
    }
    A.drawBoard(ctx, B);
    S.hit = [];

    var strip = null;
    var topY = B.y + 6;
    if (S.boss) {
      strip = { x: B.x + B.w * 0.012, y: B.y + B.h * 0.006, w: B.w * 0.976, h: Math.min(60, B.h * 0.098) };
      A.drawBossStrip(ctx, strip, S.boss, S.t);
      topY = B.y + strip.h + 8;
    } else {
      A.deckHeader(ctx, { x: B.x + 6, y: B.y + 4, w: B.w - 12, h: Math.min(26, B.h * 0.08) },
        'BRANCH TUNNEL · DECK ' + stageBadge(),
        mode === 'timeattack' ? Math.ceil(Math.max(0, Math.min(60, 60 - S.limitT))) + 's' : Math.ceil(Math.max(0, S.timeLeft)) + 's');
      topY = B.y + Math.min(26, B.h * 0.08) + 8;
    }
    if (!S.step) { ctx.restore(); return; }

    /* 좁은 화면에서는 위쪽 안내문과 겹치지 않게 문제 카드를 캔버스에 다시 쓰지 않는다 */
    var narrow = view.w < 520;
    var probH = narrow ? 0 : clamp(B.h * (view.tall ? 0.135 : 0.155), 40, 92);
    var prob = { x: B.x + B.w * 0.02, y: topY, w: B.w * 0.96, h: probH };
    if (!narrow) {
      var tag = { grid: 'COUNT THE CASES', link: 'JOIN THE BRANCH', ratio: 'PROBABILITY CARD', gauge: 'COMPLEMENT GAUGE', stamp: 'FACT CHECK' }[S.step.type] || 'ASK';
      A.drawProblemCard(ctx, prob, S.step.ask, { tag: tag });
    }

    var area = {
      x: B.x + B.w * 0.012,
      y: narrow ? topY : prob.y + probH + 6,
      w: B.w * 0.976,
      h: B.y + B.h - (narrow ? topY : (prob.y + probH + 6)) - 8
    };

    var gOut = { cols: 0, rows: 0 };
    var opts = { hits: S.hit, t: S.t, out: gOut };
    if (S.step.type === 'grid') {
      A.drawGrid(ctx, area, {
        cells: S.step.cells, cols: S.step.cols, rows: S.step.rows, bundle: !!S.step.bundle,
        marks: S.in.marks, cursor: S.in.cursor, state: S.in.state
      }, opts);
      /* 화면에 실제로 그려진 그리드 열·줄 — 좁은 화면에서는 타일을 키우려고 열 수를 줄인다 */
      if (gOut.cols) { S.gridCols = gOut.cols; S.gridRows = gOut.rows; }
    } else if (S.step.type === 'link') {
      A.drawLink(ctx, area, {
        a: S.step.a, b: S.step.b, op: S.step.op, result: S.step.result,
        pick: S.in.pick, state: S.in.state, okT: S.in.okT,
        order: S.step._linkOrder || [0, 1]
      }, opts);
    } else if (S.step.type === 'ratio') {
      A.drawRatio(ctx, area, {
        total: S.step.total, hit: S.step.hit, lanes: S.step.lanes, cols: S.step.cols,
        pad: S.step.pad, pick: S.in.pick, slot: S.in.slot, state: S.in.state,
        simplified: S.in.simplified
      }, opts);
    } else if (S.step.type === 'gauge') {
      A.drawGauge(ctx, area, {
        p: S.step.p, target: S.step.target, value: S.in.val, state: S.in.state
      }, opts);
    } else {
      A.drawStamp(ctx, area, {
        claim: S.step.claim, verdict: S.in.verdict, pick: S.in.pick,
        state: S.in.state, correct: S.in.correct, stampT: S.in.stampT
      }, opts);
    }

    A.drawDust(ctx, S.dust, S.t);
    ctx.restore();

    if (S.flash > 0) {
      ctx.save();
      ctx.globalAlpha = S.flash * 0.28;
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

  /* ------------------------------------------------------------------ HUD */
  function syncHud() {
    if (!el.hud_badge || !S) return;
    el.hud_badge.textContent = stageBadge();
    el.hud_name.textContent = stageName();
    if (el.hud_time) el.hud_time.classList.add('on');
    var dots = stageList().map(function (s, i) {
      var on = mode === 'campaign' && i <= S.stageIdx;
      return '<i class="' + (on ? 'on' : '') + '"></i>';
    }).join('');
    if (dots !== S._dotsHtml) { S._dotsHtml = dots; el.hud_dots.innerHTML = dots; }
    syncHudNumbers();
    renderHearts();
    syncTimer();
    updateHudTime();
  }
  function syncHudNumbers() {
    if (!S) return;
    var kills = S.solved + (mode === 'campaign' ? '/' + S.totalRounds : '');
    if (el.res_kills && el.res_kills.textContent !== kills) el.res_kills.textContent = kills;
    if (el.res_combo && el.res_combo.textContent !== String(S.combo)) el.res_combo.textContent = S.combo;
    if (el.hud_score && el.hud_score.textContent !== String(S.score)) el.hud_score.textContent = S.score;
  }
  function updateHudTime() {
    if (!S || !el.hud_time) return;
    var txt, hot;
    if (mode === 'timeattack') {
      var left = Math.max(0, Math.min(60, 60 - S.limitT));
      txt = Math.ceil(left) + '초'; hot = left < 11;
    } else {
      txt = Math.ceil(Math.max(0, S.timeLeft)) + '초'; hot = S.timeLeft < 3.2;
    }
    if (el.hud_time.textContent !== txt) el.hud_time.textContent = txt;
    el.hud_time.classList.toggle('hot', hot);
  }
  function syncTimer() {
    if (!S || !el.timerfill) return;
    var pct;
    if (mode === 'timeattack') pct = clamp(1 - S.limitT / 60, 0, 1);
    else pct = clamp(S.timeLeft / (S.clock || 1), 0, 1);
    el.timerfill.style.width = Math.round(pct * 100) + '%';
    el.timerfill.style.background = pct < 0.3
      ? 'linear-gradient(90deg,#e0704e,#ffb08a)'
      : 'linear-gradient(90deg,#93f0d3,#25b591)';
  }
  function renderHearts(lost) {
    if (!el.hud_energy) return;
    if (mode === 'timeattack') { if (S._heartsHtml !== '') { S._heartsHtml = ''; el.hud_energy.innerHTML = ''; } return; }
    var out = '';
    for (var i = 0; i < S.maxEnergy; i++) {
      var on = i < S.energy;
      var cls = 'h' + (on ? '' : ' off') + (lost && i === S.energy ? ' lost' : '');
      out += '<span class="' + cls + '">▮</span>';
    }
    if (lost || out !== S._heartsHtml) { S._heartsHtml = out; el.hud_energy.innerHTML = out; }
  }

  function syncSide() {
    if (!el.side_guide_stage || !S) return;
    var st = curStage();
    el.side_guide_stage.textContent = (mode === 'campaign' ? st.badge + ' ' + st.name : stageName());
    var round = S.round;
    el.side_guide.innerHTML =
      '<div class="pk-kv"><span>문항</span><b>' + (mode === 'campaign' ? (S.roundIdx + 1) + '/' + S.totalRounds : S.solved + 1) + '</b></div>' +
      '<div class="pk-kv"><span>스텝</span><b>' + (S.stepIdx + 1) + '/' + (round ? round.steps.length : 1) + '</b></div>';
    /* R8: 사이드 패널도 리포트·클리어 카드와 같은 판(run) 전체 기준 — 이번 스테이지만의 값이면
       앞 스테이지에서 틀린 뒤 다음 스테이지에서 100%로 보이는 등 서로 어긋났다(정답률·최고 콤보 모두) */
    var acc0 = (run && run.attempts) ? Math.round(run.correct / run.attempts * 100) : 100;
    var prog = '';
    stageList().forEach(function (s, i) {
      var cls = '';
      if (mode === 'campaign') cls = i < S.stageIdx ? 'done' : (i === S.stageIdx ? 'on' : '');
      prog += '<i class="' + cls + '"></i>';
    });
    el.side_progress.innerHTML = '<div class="pk-dots">' + prog + '</div>' +
      '<div class="pk-prog-top"><b>' + (mode === 'campaign' ? S.solved + '/' + S.totalRounds : S.solved) + '</b><span>지난 갈림길</span></div>';
    el.side_run.innerHTML =
      '<div class="pk-stat"><span>점수</span><b>' + S.score + '</b></div>' +
      '<div class="pk-stat"><span>정답률</span><b>' + acc0 + '%</b></div>' +
      '<div class="pk-stat"><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
      '<div class="pk-stat"><span>터널</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
    el.side_concept.innerHTML =
      '<div class="pk-f pk-con"><b>' + (st.concept || '') + '</b></div>' +
      '<div class="pk-f"><b>이번 문제</b><em>' + esc(round ? round.q : '') + '</em></div>';
    var codes = Object.keys(S.stageStats.misses).map(function (k) { return { k: k, c: S.stageStats.misses[k] }; })
      .sort(function (a, b) { return b.c - a.c; }).slice(0, 3);
    el.side_codes.innerHTML = codes.length
      ? codes.map(function (x) {
        var c = D.CODES[x.k] || { label: x.k };
        return '<div class="pk-f"><b>' + esc(c.label) + '</b><em>' + x.c + '회</em></div>';
      }).join('')
      : '<div class="pk-f"><b>아직 없음</b><em>터널이 깨끗해요</em></div>';
  }

  /* ------------------------------------------------------------------ 칩 */
  function syncChips() {
    if (!el.chips || !S) return;
    var st = S.step;
    var html = '', cls = 'chips';
    if (!st) html = '';
    else if (st.type === 'grid') {
      cls = 'chips on two';
      html = '<button class="chip" data-act="clear" type="button"><b>↺</b><span>전체 지우기</span></button>' +
        '<button class="chip scan" data-act="confirm" type="button"><b>✓</b><span>세기 완료</span></button>';
    } else if (st.type === 'link') {
      cls = 'chips on two';
      html = '<button class="chip" data-act="link0" type="button"><b>+</b><span>이어 붙이기 (또는)</span></button>' +
        '<button class="chip" data-act="link1" type="button"><b>×</b><span>직렬 연결 (그리고)</span></button>';
    } else if (st.type === 'ratio') {
      cls = 'chips on three';
      html = '<button class="chip" data-act="slotnum" type="button"><b>분자</b><span>사건의 경우</span></button>' +
        '<button class="chip" data-act="slotden" type="button"><b>분모</b><span>전체 경우</span></button>' +
        '<button class="chip scan" data-act="confirm" type="button"><b>✓</b><span>확인</span></button>';
    } else if (st.type === 'gauge') {
      cls = 'chips on three';
      html = '<button class="chip" data-act="gleft" type="button"><b>◀</b><span>−0.05</span></button>' +
        '<button class="chip" data-act="gright" type="button"><b>▶</b><span>+0.05</span></button>' +
        '<button class="chip scan" data-act="confirm" type="button"><b>✓</b><span>확인</span></button>';
    } else {
      cls = 'chips on two';
      html = '<button class="chip" data-act="stamp0" type="button"><b>승인</b><span>맞는 보고서</span></button>' +
        '<button class="chip stamp" data-act="stamp1" type="button"><b>적발</b><span>위조 보고서</span></button>';
    }
    var sig = st ? st.type + '|' + (st.pad ? st.pad.length : '') + '|' + (st.cells ? st.cells.length : '') : '';
    if (sig !== S.chipsSig) {
      S.chipsSig = sig;
      el.chips.className = cls;
      el.chips.innerHTML = html;
    }
  }

  /* 하단 키 안내 — 스텝 유형마다 실제로 쓰는 키·조작만 보여 준다(종전에는 경우 세기 안내 하나가 고정) */
  function syncPadHint() {
    if (!el.padhint || !S || !S.step) return;
    var t = S.step.type, ph;
    if (t === 'grid') {
      ph = '<b>칸을 탭</b><i>·</i><kbd>← ↑ ↓ →</kbd> 이동 <i>·</i><kbd>Space</kbd> 칸 고르기 <i>·</i><kbd>Enter</kbd> 세기 완료 <i>·</i><kbd>Esc</kbd> 일시정지';
    } else if (t === 'link') {
      ph = '<b>이어 붙이기 / 직렬 연결 탭</b><i>·</i><kbd>1</kbd> <kbd>2</kbd> 또는 <kbd>←</kbd> <kbd>→</kbd> <i>·</i><kbd>Esc</kbd> 일시정지';
    } else if (t === 'ratio') {
      ph = '<b>슬롯 탭 → 숫자 카드 탭</b><i>·</i><kbd>Tab</kbd> 슬롯 <i>·</i><kbd>숫자키</kbd> 카드 <i>·</i><kbd>Enter</kbd> 확인 <i>·</i><kbd>Esc</kbd> 일시정지';
    } else if (t === 'gauge') {
      ph = '<b>게이지를 탭하거나 끌어 밀기</b><i>·</i><kbd>←</kbd> <kbd>→</kbd> <i>·</i><kbd>Enter</kbd> 확인 <i>·</i><kbd>Esc</kbd> 일시정지';
    } else {
      ph = '<b>승인 / 적발 도장 탭</b><i>·</i><kbd>1</kbd> <kbd>2</kbd> 또는 <kbd>A</kbd> <kbd>F</kbd> <i>·</i><kbd>Esc</kbd> 일시정지';
    }
    if (el.padhint._sig !== ph) { el.padhint._sig = ph; el.padhint.innerHTML = ph; }
  }

  function chipAct(act) {
    if (!S || S.paused || S.sub.phase !== 'run' || S.readyT > 0) return;
    SFX.unlock();
    if (!S.step) return;
    if (S.in && S.in.state === 'idle') clearFeed();
    if (act === 'clear') { clearGrid(); return; }
    if (act === 'confirm') {
      if (S.step.type === 'grid') confirmGrid();
      else if (S.step.type === 'ratio') confirmRatio();
      else if (S.step.type === 'gauge') confirmGauge();
      return;
    }
    if (act === 'link0') { pickLink(0); return; }
    if (act === 'link1') { pickLink(1); return; }
    if (act === 'slotnum') { tapSlot('num'); return; }
    if (act === 'slotden') { tapSlot('den'); return; }
    if (act === 'gleft') { nudgeGauge(-0.05); return; }
    if (act === 'gright') { nudgeGauge(0.05); return; }
    if (act === 'stamp0') { pickStamp(0); return; }
    if (act === 'stamp1') { pickStamp(1); return; }
  }

  /* ------------------------------------------------------------------ 클리어 */
  function accNow() {
    return S && S.stageStats.attempts ? S.stageStats.correct / S.stageStats.attempts : 1;
  }
  /* R8: 정답률은 판 전체(이어하기로 물려받은 시도 포함) 기준 — 클리어 화면·사이드 패널이
     스테이지 한 판만의 정답률을 보여, 마지막 스테이지 클리어 100% 와 리포트 94%가
     서로 다른 값으로 찍히던 것 통일 */
  function runAcc() { return (run && run.attempts) ? run.correct / run.attempts : 0; }
  /* 판 전체 기준 최고 콤보 — 스테이지가 바뀌어도 이어 세고, 클리어 카드·사이드 패널·리포트가
     모두 같은 값을 쓴다 */
  function comboBest() { return Math.max((run && run.maxCombo) || 0, (S && S.maxCombo) || 0); }

  function stageClear() {
    if (!S || S.phase === 'clear') return;
    S.phase = 'clear';
    SFX.play('clear');
    S.score += 180 + Math.max(0, S.energy) * 25;
    run.stages.push({
      badge: curStage().badge, name: curStage().name,
      firstTry: S.stageStats.firstTry, total: S.stageStats.total,
      attempts: S.stageStats.attempts, correct: S.stageStats.correct
    });
    var lastIdx = stageList().length - 1;
    var lk = lvKey();
    save.stageLv = save.stageLv || {}; save.clearedLv = save.clearedLv || {};
    save.stageLv[lk] = Math.max(save.stageLv[lk] || 0, S.stageIdx + 1);
    /* R8: 클리어 화면·사이드 패널과 이어지는 리포트가 모두 같은 판 전체(run) 기준 정답률을 쓴다 */
    var acc = run.attempts ? runAcc() : accNow();
    /* R8: 지금까지의 누적 걸린 시간을 단계별로 남기고, 클리어 화면 체류 시간은 빼고 여기서 멈춘다 */
    run.elapsedMs = Math.round(Math.min(ELAPSED_CAP, elapsed()));
    save.elapsedLv[lk] = run.elapsedMs;
    if (S.stageIdx >= lastIdx) { save.clearedLv[lk] = true; run.cleared = true; writeFinalBest(); }
    var sb = save.stageBestLv[lk] || (save.stageBestLv[lk] = {});
    var prev = sb[S.stageIdx];
    if (!prev || S.score > prev.score) sb[S.stageIdx] = { score: S.score, grade: gradeOf(acc, S.score) };
    /* 스테이지 클리어 화면에서도 그때까지 틀린 오개념을 저장한다 — 종전에는 리포트·완주까지
       가야만 저장해서, 클리어 화면의 '아케이드 홈'으로 나가거나 창을 닫으면 오개념이 사라졌다 */
    flushMisses();
    writeSave();
    var last = S.stageIdx >= lastIdx;
    run.carry = S.score;
    el.clear_badge.textContent = last ? '★' : curStage().badge;
    el.clear_title.textContent = last ? '8단원 클리어 — 터널 완전 개통!' : '스테이지 클리어';
    el.clear_conc.innerHTML = last
      ? (level === 1
        ? '다섯 스테이지를 모두 통과했어요. <b>경우 세기</b>부터 <b>분기 잇기</b>, <b>확률 카드</b>, <b>여사건 게이지</b>, <b>적발 도장</b>까지 차근차근 확인했습니다.'
        : '다섯 스테이지를 모두 통과했어요. <b>경우 세기</b>부터 <b>분기 잇기</b>, <b>확률 카드</b>, <b>여사건 게이지</b>, <b>적발 도장</b>까지 손으로 확인했습니다.')
      : '갈림길 <b>' + S.solved + '개</b>를 지나 다음 통로가 열렸어요.<br><span style="font-size:12.5px;color:#7d8da6">방금 확인한 개념 — ' + esc(stripTags(curStage().concept)) + '</span>';
    el.clear_rows.innerHTML =
      '<div><span>점수</span><b>' + S.score + '</b></div>' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '<em>%</em></b></div>' +
      '<div><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
      '<div><span>지난 갈림길</span><b>' + S.solved + '<em>개</em></b></div>';
    el.btn_clear_next.textContent = last ? '수업 리포트 →' : '다음 스테이지 →';
    el.btn_clear_next.dataset.last = last ? '1' : '0';
    el.btn_clear_report.style.display = last ? 'none' : '';
    show('clear');
  }

  function endRun(reason) {
    if (!S || S.phase === 'clear') return;
    /* 터널 소진 예약(700ms)이 일시정지 중에 닿더라도 멈춘 판 위로 리포트가 뜨며 일시정지 창이
       남지 않도록 먼저 닫는다 */
    if (S.paused) closePause(true);
    if (reason === 'time' && S.in && S.in.state === 'ok' && S.sub.phase === 'run' && S.round && !S.roundRevealed) {
      /* 60초 종료 직전에 맞힌 답은 이미 판정됐으므로 지난 갈림길에 포함한다 */
      S.roundRevealed = true;
      S.solved++;
      var stt0 = S.stageStats;
      stt0.total++; stt0.correct++; stt0.attempts += 1; if (S.sub.wrongs === 0) stt0.firstTry++;
      if (run) { run.total++; run.correct++; run.attempts += 1; if (S.sub.wrongs === 0) run.firstTry++; }
      S.sub.phase = 'done';
    }
    /* R9: 오답으로 시도(attempts·오개념)는 셌는데 아직 정답 확인 전인 라운드가 60초와 함께 끝나면
       total에서 빠졌다 — 「정답률 33%」인데 「첫 시도 정답 2/4」로 분모가 어긋나지 않게 한 번 포함한다
       (시도 수는 addMiss가 이미 셌다) */
    if (reason === 'time' && S.sub && S.sub.phase === 'run' && S.round && !S.roundRevealed && S.sub.wrongs > 0) {
      S.roundRevealed = true;
      S.sub.phase = 'done';
      S.stageStats.total++;
      if (run) run.total++;
    }
    S.phase = 'clear';
    SFX.play(reason === 'line' ? 'hurt' : 'clear');
    /* 무한·챌린지에서 남은 터널이 다해 끝난 판은, 판을 멈춘 마지막 오답이 아직 total에 들어가지 않았다 —
       정답률 시도(attempts)와 오개념에는 남는데 리포트 '첫 시도 정답'은 0/0, '지난 갈림길'은 0개로 보였다. */
    if (reason === 'line' && S.sub && S.sub.phase === 'run' && S.step && !S.roundRevealed) {
      S.roundRevealed = true;
      S.stageStats.total++; run.total++;
    }
    run.stages.push({
      badge: stageBadge(), name: stageName(),
      /* 막대(첫 시도 정답 firstTry/total)와 리포트 합계(run.total)가 0/1·0/0처럼 어긋나지 않게
         실제로 센 0건이면 0을 그대로 넘긴다(타임어택은 문항 클럭이 60초보다 짧아 보통 time-out이 먼저 센다) */
      firstTry: S.stageStats.firstTry, total: S.stageStats.total,
      attempts: S.stageStats.attempts, correct: S.stageStats.correct
    });
    run.elapsedMs = mode === 'timeattack' ? S.limitT * 1000 : elapsed();
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S.score);
    /* 최고 점수를 '실제로 경신했을 때'만 run.newRecord — 같은 점수(동점)로 다시 하면
       신기록 배지가 뜨지 않는다. */
    /* R9: 0점으로 끝난 첫 판도 타임어택·무한은 기록으로 남긴다 — 종전에는 solved>0 인 0점만
       남아, 한 문제도 못 맞히고 끝난 첫 판은 기록실·타이틀·리포트가 모두 '아직 기록 없음'이었고
       같은 0점인데 저장 여부가 갈렸다(0점에는 등급 없음·신기록 리본 없음) */
    var taRec = own(save.ta, 'score') || own(save.ta, 'solved') || (save.ta.score || 0) > 0 || (save.ta.solved || 0) > 0;
    var enRec = own(save.endless, 'score') || own(save.endless, 'solved') || (save.endless.score || 0) > 0 || (save.endless.solved || 0) > 0;
    if (mode === 'timeattack') {
      var prevTa = save.ta.score || 0, prevTaS = save.ta.solved || 0;
      /* score 를 경신했을 때만 grade·accuracy 를 이번 판 값으로 바꾸고, 점수는 그대로인데
         통과 문항 수만 늘었으면 solved 만 올린다(점수가 낮은 판의 등급·정답률로 최고 기록을 덮지 않게) */
      if (S.score > prevTa) {
        save.ta = { score: S.score, grade: grade, accuracy: acc, solved: Math.max(S.solved, prevTaS) };
      } else if (!taRec) {
        save.ta = { score: 0, solved: S.solved || 0 };
      } else if (S.solved > prevTaS) {
        save.ta.solved = S.solved;
      }
      if (S.score > prevTa && S.score > 0) run.newRecord = true;
    } else if (mode === 'endless') {
      var prevEn = save.endless.score || 0, prevEnS = save.endless.solved || 0;
      if (S.score > prevEn || S.solved > prevEnS) {
        save.endless = { score: Math.max(S.score, prevEn), solved: Math.max(S.solved, prevEnS) };
      } else if (!enRec) {
        save.endless = { score: 0, solved: S.solved || 0 };
      }
      if (S.score > prevEn && S.score > 0) run.newRecord = true;
    } else if (mode === 'challenge') {
      var prevCh = save.challenge.score || 0, prevChS = save.challenge.solved || 0;
      if (S.solved > prevChS || S.score > prevCh) {
        save.challenge = {
          score: Math.max(S.score, prevCh),
          solved: Math.max(S.solved, prevChS)
        };
      }
      if (S.score > prevCh && S.score > 0) run.newRecord = true;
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
        run.newRecord = true;
      }
      run.bestSaved = true;
    }
    if (!run.missSaved) {
      flushMisses();
      run.missSaved = true;
    }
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
  function renderReport() {
    if (!run) return;
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S ? S.score : 0);
    var misses = Object.keys(run.misses).map(function (k) {
      var c = D.CODES[k] || { label: k, note: '' };
      return { code: k, count: run.misses[k], label: c.label, note: c.note };
    }).sort(function (a, b) { return b.count - a.count; }).slice(0, 3);
    var lastRow = run.stages.length ? run.stages[run.stages.length - 1] : null;
    var list = stageList();
    var clearedLabel = run.cleared ? (list[list.length - 1].badge + ' ' + list[list.length - 1].name + '까지')
      : (run.mode !== 'campaign'
        ? (run.mode === 'timeattack' ? '⏱ 60초 타임어택' : (run.mode === 'endless' ? '∞ 무한 터널' : '★ 챌린지'))
        : (lastRow ? lastRow.badge + ' ' + lastRow.name + '까지' : '기록 없음'));
    var teacher;
    /* 지도교사 한 줄은 미리 esc하지 않는다 — 공용 리포트 모듈(ArcadeReport의 rich 정제)이
       본문 전체를 한 번 이스케이프한 뒤 <b>·<em>·<small>만 되살린다. 여기서 esc까지 하면
       라벨·노트의 기호가 두 번 이스케이프된다(c37b9b5 정제 회귀).
       또 한 문제도 맞히지 못한 판(타임어택 0점·챌린지 첫 실수·무한 터널 소진)은
       시간 초과 오개념 하나를 지목하기 전에 판을 통째로 못 풀었다고 먼저 짚는다. */
    if (!run.attempts || run.correct === 0) {
      teacher = '이번 판에는 갈림길을 하나도 맞히지 못했어요. <b>또는은 더하기, 그리고는 곱하기</b>부터 다시 짚어 주세요.';
    } else if (misses.length && misses[0].code === 'time-out') {
      teacher = '시간 초과가 가장 많았어요. <b>문제를 읽고 바로 갈림길을 고르는</b> 연습부터 시켜 주세요.';
    } else if (misses.length) {
      teacher = '오늘은 <b>' + misses[0].label + '</b> 하나만 다시 짚어 주세요. ' + ((D.CODES[misses[0].code] || {}).note || '');
    } else {
      teacher = '모든 갈림길을 한 번에 지났어요. <b>전체 경우를 먼저 세우고 분자·분모를 맞추는</b> 순서를 학생이 직접 설명하게 해 보세요.';
    }
    window.ArcadeReport.mount(el.report_mount, {
      title: run.mode === 'campaign' ? (run.cleared ? '수업 마무리 리포트' : '수업 중간 리포트')
        : (run.mode === 'timeattack' ? '60초 타임어택 리포트' : (run.mode === 'endless' ? '무한 터널 리포트' : '챌린지 리포트')),
      unitLabel: '중2 8단원 · 경우의 수와 확률',
      modeLabel: (run.mode === 'campaign' ? '수업 모드' : (run.mode === 'timeattack' ? '타임어택' : (run.mode === 'endless' ? '무한 터널' : '챌린지')))
        + ' · ' + levelInfo().name + '(' + levelInfo().tag + ')',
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
        { label: '난이도', value: levelInfo().name + ' ' + levelInfo().tag },
        { label: '지난 갈림길', value: run.correct + '개' },
        { label: '최고 콤보', value: comboBest() + '연속' },
        { label: '남은 터널', value: (S && mode !== 'timeattack' ? S.energy + '/' + S.maxEnergy : '—') }
      ]
    });
    var score = S ? S.score : 0;
    var modeBest = bestOf(run.mode);
    /* R8: 점수 0점이어도 통과 문항이 있으면 기록이다(타임어택: 1문항 맞힘 + 감점으로 최종 0점 →
       기록실에는 '0점 · 갈림길 1개 통과'가 저장되는데 리포트는 '한 문제라도 맞히면 기록돼요'라고
       했다). 기록 유무를 점수·통과 문항 수 둘 다로 판단한다 */
    var modeSolved = run.mode === 'timeattack' ? (save.ta.solved || 0)
      : (run.mode === 'endless' ? (save.endless.solved || 0) : (save.challenge.solved || 0));
    /* R9: 타임어택·무한은 0점 첫 판도 score 키가 있는 기록으로 남는다(챌린지 0점은 기록 없음) */
    var hasModeRec = modeBest > 0 || modeSolved > 0 ||
      (run.mode === 'timeattack' && (own(save.ta, 'score') || own(save.ta, 'solved'))) ||
      (run.mode === 'endless' && (own(save.endless, 'score') || own(save.endless, 'solved')));
    var solvedLabel = (run.mode === 'challenge' ? modeSolved + '문항' : '갈림길 ' + modeSolved + '개') + ' 통과';
    var isNew = !!run.newRecord && score > 0;   /* 동점은 신기록이 아니다 */
    var bestShown = Math.max(modeBest, score);
    /* 캠페인은 5스테이지를 다 돌아야 최고 기록(bestLv)으로 저장된다 — 스테이지 중간 리포트에서는
       아직 저장되지 않은 부분 점수를 '이 모드 최고'라고 부르지 않는다(타이틀·기록실에는 기록이 없다) */
    var midCampaign = (run.mode === 'campaign' && !run.cleared);
    var certBest = midCampaign
      ? (score > 0 ? '이번 판 ' + score + '점 · 5스테이지를 완주하면 최고 기록으로 저장돼요' : '아직 이 모드 기록이 없어요')
      : (modeBest > 0 ? '이 모드 최고 ' + bestShown + '점'
        : (modeSolved > 0 ? '이 모드 최고 0점 · ' + solvedLabel
          : (hasModeRec ? '이 모드 최고 0점' : '아직 이 모드 기록이 없어요')));
    var modeName = run.mode === 'timeattack' ? '타임어택' : (run.mode === 'endless' ? '무한 터널' : '챌린지');
    var comboShown = comboBest();
    el.report_cert.innerHTML =
      '<div class="cert">' +
        (isNew ? '<span class="cert-new">NEW BEST</span>' : '') +
        '<div class="cert-top"><span>PICKLE ARCADE · G2 UNIT 8</span><span>사건 분기 터널 · ' + levelInfo().name + '</span></div>' +
        '<div class="cert-grade" data-grade="' + esc(grade) + '">' + esc(grade) + '</div>' +
        '<div class="cert-score">' + score + '<span>점</span></div>' +
        '<div class="cert-rows">' +
          '<div><span>정답률</span><b>' + Math.round(acc * 100) + '%</b></div>' +
          '<div><span>첫 시도 정답</span><b>' + run.firstTry + '/' + run.total + '</b></div>' +
          '<div><span>최고 콤보</span><b>' + comboShown + '</b></div>' +
        '</div>' +
        '<div class="cert-foot">' + esc(new Date().toLocaleDateString('ko-KR')) + ' · 이 기기에만 저장됨</div>' +
        '<div class="cert-best">' + certBest + '</div>' +
      '</div>';
    el.record_ribbon.classList.toggle('on', !!isNew);
    /* [R6] 타임어택·무한·챌린지 리포트에는 스테이지가 없다 — 버튼 문구를 실제 동작(타이틀로)에 맞춘다 */
    if (el.btn_report_stage) el.btn_report_stage.textContent = run.mode === 'campaign' ? '스테이지 선택' : '타이틀로';
    if (run.mode === 'campaign') {
      if (midCampaign) {
        el.report_best.textContent = levelInfo().name + ' 진행 ' + progStage() + '/' + list.length + ' · '
          + (curBest().score ? levelInfo().name + ' 수업 최고 ' + curBest().score + '점 · ' + (curBest().grade || '-') + '등급' : '5스테이지를 완주하면 수업 최고 기록이 저장돼요');
      } else {
        el.report_best.textContent = levelInfo().name + ' 수업 최고 ' + bestShown + '점 · ' + (curBest().grade || grade) + '등급 · ' + levelInfo().name + ' 진행 ' + progStage() + '/' + list.length;
      }
    } else if (!hasModeRec) {
      el.report_best.textContent = modeName + ' 아직 기록이 없어요 — 한 문제라도 맞히면 기록돼요.';
    } else if (modeBest <= 0) {
      el.report_best.textContent = modeName + ' 0점' + (modeSolved > 0 ? ' · ' + solvedLabel : '') + ' · 진행 ' + progStage() + '/' + list.length;
    } else {
      el.report_best.textContent = modeName + ' 최고 ' + modeBest + '점 · 진행 ' + progStage() + '/' + list.length
        + (curBest().score ? ' · 수업 모드 최고 ' + curBest().score + '점' : '');
    }
  }

  /* ---------------------------------------------------------------- 난이도 선택
     타이틀의 1단계(쉬움)/2단계(도전) — 잠금 없이 둘 다 바로 고른다(중1 단원·중2 다른 단원과 같은 UX).
     기본값은 1단계이고, 사용자가 직접 고른 단계만 세이브(level·levelPicked)에 남는다. */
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
      el.hud_lv.title = levelInfo().name + ' · ' + levelInfo().tag + ' — ' + levelInfo().note;
      el.hud_lv.className = 'hud-lv lv' + level;
    }
    if (el.help_level) el.help_level.textContent = levelInfo().name + '(' + levelInfo().tag + ')';
  }
  function setLevel(next, quiet) {
    next = next === 2 ? 2 : 1;
    if (!quiet) { save.level = next; save.levelPicked = true; writeSave(); }
    if (next === level) { refreshDiffUI(); return; }
    level = next;
    refreshDiffUI();
    paintTitle();
    if (!quiet) toast(levelInfo().name + '(' + levelInfo().tag + ') 선택');
  }

  /* ---------------------------------------------------------------- 타이틀 */
  function paintTitle() {
    var parts = [];
    var cb = curBest(), ob = otherBest();
    var otherLv = level === 1 ? D.levelInfo(2) : D.levelInfo(1);
    /* R9: 가득 찬 기록(양 단계 9,999,999 + 0점 타임어택 등)이 320×568·390×844에서 3줄이 되어
       문서가 8~15px 넘쳤다 — 같은 정보를 짧게(등급 앞 '· '와 진행 앞 단계 이름 반복 제거) */
    var cbTop = !!(cb && cb.score);
    if (cbTop) parts.push(levelInfo().name + ' 최고 <b>' + esc(cb.score) + '점</b> ' + esc(cb.grade || '-') + '등급');
    if (progStage() > 0) parts.push((cbTop ? '' : levelInfo().name + ' ') + '진행 <b>' + progStage() + '/' + stageList().length + '</b>' + (progCleared() ? ' (완주)' : ''));
    if (ob && ob.score) parts.push(otherLv.name + ' 최고 <b>' + esc(ob.score) + '점</b>' + (ob.grade ? ' ' + esc(ob.grade) + '등급' : ''));
    /* R9: 타임어택·무한은 0점 첫 판도 기록이다(기록실 '갈림길 N개 통과'와 같은 문구) —
       종전 타이틀만 '(N문항)'으로 달라 R8 메모의 잔여 결함이었다. 무한 기록은 0점도 표시 */
    var taScore = save.ta ? (save.ta.score || 0) : 0, taSolved = save.ta ? (save.ta.solved || 0) : 0;
    if (save.ta && (own(save.ta, 'score') || taScore > 0 || taSolved > 0)) {
      parts.push('타임어택 <b>' + esc(taScore) + '점</b>' + (taScore > 0 ? '' : (taSolved > 0 ? ' · 갈림길 ' + esc(taSolved) + '개 통과' : '')));
    }
    var enScore = save.endless ? (save.endless.score || 0) : 0, enSolved = save.endless ? (save.endless.solved || 0) : 0;
    if (save.endless && (own(save.endless, 'score') || enScore > 0 || enSolved > 0)) {
      parts.push('무한 <b>' + esc(enScore) + '점</b>' + (enScore > 0 ? '' : (enSolved > 0 ? ' · 갈림길 ' + esc(enSolved) + '개 통과' : '')));
    }
    if (save.challenge && save.challenge.solved) parts.push('챌린지 <b>' + esc(save.challenge.solved) + '문항</b>');
    el.title_best.innerHTML = parts.length ? parts.join(' · ') : '아직 기록이 없어요 — 첫 갈림길을 지나 보세요.';
    /* 완주한 뒤에는 이어할 스테이지가 없으므로 '이어하기'를 내린다(둘 다 첫 스테이지로 열림).
       [R6] 진행이 5/5까지 찼는데 완주 표시만 빠진 손상·옛 저장값에서도 숨긴다(startIdx가 ①로 돌아가므로) */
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
    el.intro_rounds.textContent = levelInfo().name + '(' + levelInfo().tag + ') · 문항 ' + st.rounds.length + ' · 약 ' + st.minutes;
    el.btn_intro_go.dataset.idx = String(idx);
    show('intro');
  }

  /* ---------------------------------------------------------------- 기록실 */
  function openRecords() {
    var m = save.misses || {};
    var top = Object.keys(m).sort(function (a, b) { return m[b] - m[a]; }).slice(0, 3);
    var maxStage = 1;
    var list = stageList();
    var sbNow = curStageBest();
    list.forEach(function (st, i) { var bb = sbNow[i]; if (bb && bb.score > maxStage) maxStage = bb.score; });
    var stageBars = list.map(function (st, i) {
      var b = sbNow[i];
      var r = b ? clamp((b.score || 0) / maxStage, 0, 1) : 0;
      var cls = r >= 0.8 ? 'fill' : (r >= 0.55 ? 'fill mid' : 'fill low');
      return '<div class="rec-bar"><span class="nm">' + st.badge + ' ' + esc(st.short || st.name) + '</span>' +
        '<span class="track"><span class="' + cls + '" style="width:' + Math.round(r * 100) + '%"></span></span>' +
        '<span class="v">' + (b ? esc(b.score) + '점' : '—') + '</span></div>';
    }).join('');
    var cb = curBest(), ob = otherBest();
    var otherLv = level === 1 ? D.levelInfo(2) : D.levelInfo(1);
    var otherLine = ob && ob.score ? ('<p class="rec-other">' + otherLv.name + ' 최고 ' + esc(ob.score) + '점 · ' + esc(ob.grade || '-') + '등급</p>') : '';
    el.records_mount.innerHTML =
      '<div class="rec-grid">' +
        '<div class="rec-card"><h4>🎓 수업 모드 최고 · ' + levelInfo().name + '</h4><div class="big"><b>' + esc(cb.score || 0) + '</b><span>점</span>' +
          '<span class="grade">' + esc(cb.grade || '-') + '</span></div>' +
          '<p>' + (cb.score ? '정답률 ' + Math.round((cb.accuracy || 0) * 100) + '% · ' : '') + '진행 ' + progStage() + '/' + list.length + (progCleared() ? ' (완주)' : '') + '</p>' + otherLine + '</div>' +
        '<div class="rec-card"><h4>⏱ 60초 타임어택</h4><div class="big"><b>' + esc(save.ta.score || 0) + '</b><span>점</span>' +
          '<span class="grade">' + esc(save.ta.grade || '-') + '</span></div>' +
          '<p>갈림길 ' + esc(save.ta.solved || 0) + '개 통과</p></div>' +
        '<div class="rec-card"><h4>∞ 무한 터널</h4><div class="big"><b>' + esc(save.endless.score || 0) + '</b><span>점</span></div>' +
          '<p>갈림길 ' + esc(save.endless.solved || 0) + '개 통과</p></div>' +
        '<div class="rec-card"><h4>★ 챌린지</h4><div class="big"><b>' + esc(save.challenge.solved || 0) + '</b><span>문항</span></div>' +
          '<p>최고 ' + esc(save.challenge.score || 0) + '점 · 실수 1회면 종료</p></div>' +
        '<div class="rec-card rec-wide"><h4>🚩 스테이지별 최고 · ' + levelInfo().name + '</h4><div class="rec-bars">' + stageBars + '</div></div>' +
        '<div class="rec-card rec-wide"><h4>🚨 누적 오개념</h4>' +
          (top.length ? '<div class="rec-miss">' + top.map(function (k) {
            var c = D.CODES[k] || { label: '기타 오답' };
            /* 내부 코드(total-cases-miss 등)는 학생 화면에 찍지 않고 한국어 라벨만 보인다 */
            return '<div><b>' + esc(c.label) + '</b><em>' + m[k] + '회</em></div>';
          }).join('') + '</div>' : '<p>아직 쌓인 오개념이 없어요. 한 판 끝내면 여기에 기록됩니다.</p>') +
        '</div>' +
        '<div class="rec-card rec-wide"><h4>🎮 플레이</h4><p>이 기기에서 ' + esc(save.plays || 0) + '판 플레이 · ' +
          (save.updatedAt ? '마지막 ' + esc(save.updatedAt.slice(5, 16).replace('T', ' ')) : '기록 없음') + '</p></div>' +
      '</div>';
    show('records');
  }

  /* ------------------------------------------------------------------ 일시정지 */
  function openPause() {
    if (screen !== 'play' || !S || S.phase !== 'run' || S.paused) return;
    rememberFocus();
    S.paused = true;
    endDrag();   /* 게이지를 끌던 중에 멈췄으면 끌기 상태를 놓아 준다 */
    run.pauseStart = now();
    el.pause.classList.add('on');
    syncModalInert();
    /* 키보드 사용자가 카드 안 버튼(계속하기·다시·나가기)을 바로 쓸 수 있게 초점을 옮긴다 */
    if (el.btn_resume && el.btn_resume.focus) { try { el.btn_resume.focus({ preventScroll: true }); } catch (e1) { /* 구형 브라우저 */ } }
    el.pause_stage.textContent = levelInfo().name + ' · ' + stageBadge() + ' ' + stageName();
    el.pause_score.textContent = S.score + '점';
    /* R9: 일시정지 카드도 클리어·사이드·리포트와 같은 판(run) 전체 기준 — 종전에는 지금 콤보
       S.combo만 보여 스테이지가 바뀌면 0으로, 리포트 '최고 콤보 4연속'과 어긋나 보였다 */
    var pauseAcc = Math.round((run && run.attempts ? run.correct / run.attempts : 1) * 100);
    el.pause_rows.innerHTML =
      '<div><span>정답률</span><b>' + pauseAcc + '%</b></div>' +
      '<div><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
      '<div><span>터널</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
    el.btn_pause_sound.textContent = SFX.enabled() ? '소리 끄기' : '소리 켜기';
    /* 타임어택·무한·챌린지는 스테이지가 하나뿐이라 다시 시작 = 처음부터 다시 */
    if (el.btn_pause_restart) el.btn_pause_restart.textContent = mode === 'campaign' ? '이 스테이지 다시' : '처음부터 다시';
    SFX.play('pause');
  }

  function closePause(noFlush) {
    if (!S || !S.paused) return;
    S.paused = false;
    if (run.pauseStart) { run.pauseMs += now() - run.pauseStart; run.pauseStart = 0; }
    el.pause.classList.remove('on');
    syncModalInert();
    /* 일시정지 창 안에 있던 포커스가 사라진 버튼에 남아 엉뚱한 곳이 눌리지 않게 내려놓는다 */
    try { if (document.activeElement && el.pause.contains(document.activeElement)) document.activeElement.blur(); } catch (e) {}
    lastTs = 0;
    /* 다시 시작·나가기·리포트 전환(noFlush)에서는 모달을 열기 전 포커스로 돌아가지 않는다 */
    if (!noFlush) restoreFocus();
  }

  /* ------------------------------------------------------------------ 모달 포커스
     모달(도움말·일시정지)을 열기 전 포커스를 기억해 두었다가 닫힐 때 그 자리로 돌려놓는다 —
     키보드 사용자가 모달을 닫은 뒤 다시 그 버튼에서 이어서 조작할 수 있게 */
  var modalFocus = null;
  function rememberFocus() {
    var a = document.activeElement;
    modalFocus = (a && a !== document.body && a !== document.documentElement) ? a : null;
  }
  function restoreFocus() {
    var f = modalFocus;
    modalFocus = null;
    if (!f || !f.focus || !document.contains(f)) return;
    /* 플레이 화면 버튼으로 포커스를 되돌리면 다음 Enter·Space가 게임 조작이 아니라 그 버튼(일시정지·소리)
       재실행이 된다 — 모달을 닫고 게임으로 돌아올 때는 포커스를 비워 Enter=게임 조작으로 복귀한다
       (g1 9dbee7c R5-D 규칙). 타이틀의 도움말처럼 게임 밖으로 돌아갈 때는 원래 자리를 되돌린다. */
    if (screen === 'play' && f.closest && f.closest('.screen[data-screen="play"]')) {
      try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) {}
      return;
    }
    try { if (f.getClientRects().length || f === document.activeElement) f.focus(); } catch (e) {}
  }
  /* 모달(도움말·일시정지)이 떠 있을 때 Tab 포커스가 그 안에서만 돌게 한다.
     예전에는 도움말에서 Tab이 뒤의 난이도 칩·출발·모드 카드로 빠져 포커스가 가려졌고,
     일시정지에서 Tab이 HUD의 ✕·⏸와 보드 칩까지 빠져나가 Enter가 일시정지를 닫거나
     보이지 않는 곳에 포커스가 남았다. */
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

  /* 모달(도움말·일시정지)이 열려 있는 동안 배경을 inert로 잠근다 — 포인터·Tab·
     스크린리더가 뒤 화면으로 새지 않게. 도움말은 .app 밖(형제)이라 .app을 잠그고,
     일시정지(play 화면 안, .play-shell의 형제)는 .play-shell만 잠근다.
     inert를 지원하지 않는 환경은 trapTab이 그대로 막는다. */
  function setInert(node, on) { if (node && 'inert' in node) { try { node.inert = !!on; } catch (e) {} } }
  function syncModalInert() {
    var app = document.querySelector('.app');
    var shell = document.querySelector('.play-shell');
    var helpOn = !!(el.help && el.help.classList.contains('on'));
    var pauseOn = !!(el.pause && el.pause.classList.contains('on'));
    setInert(app, helpOn);
    setInert(shell, !helpOn && pauseOn);
  }

  function restartStage() {
    if (!S) return;
    /* 무한·챌린지·타임어택 '처음부터 다시' — 버린 판에서 틀린 오개념은 기록실에 남긴다.
       캠페인 '이 스테이지 다시'는 아래에서 이번 스테이지 몫을 되돌린다. */
    if (mode !== 'campaign') {
      flushMisses();
      var m0 = mode;
      closePause(true);
      el.feed.className = 'feed';
      newRun(m0, 0);   /* 새 판(시계·콤보·오개념까지 처음부터) */
      return;
    }
    var st = S.stageStats;
    if (run) {
      run.attempts = Math.max(0, run.attempts - st.attempts);
      run.correct = Math.max(0, run.correct - st.correct);
      run.firstTry = Math.max(0, run.firstTry - st.firstTry);
      run.total = Math.max(0, run.total - st.total);
      Object.keys(st.misses).forEach(function (k) {
        run.misses[k] = (run.misses[k] || 0) - st.misses[k];
        if (run.misses[k] <= 0) delete run.misses[k];
      });
      run.maxCombo = S.runMaxBase || 0;   /* 버린 시도의 최고 콤보가 판 최고 콤보로 남지 않게 */
    }
    var idx = S.stageIdx;
    var carry = S.scoreBase;
    closePause(true);
    el.feed.className = 'feed';
    run.carry = carry;
    /* R8: 버린 시도의 시간은 세지 않는다 — 앞서 깬 스테이지들의 누적만 이어받는다 */
    run.priorMs = clampInt(save.elapsedLv[lvKey()], ELAPSED_CAP);
    run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0;
    startStage(idx);
  }

  /* 오개념 집계 — 아직 세이브에 넣지 않은 몫(run.missMark 기준)만 더한다.
     리포트(endRun·writeFinalBest)까지 가야만 오개념이 저장되던 것 때문에 판 도중
     일시정지→나가기, 무한·챌린지·타임어택의 '처음부터 다시', 스테이지 클리어 화면, 창 닫기·새로고침에서
     그때까지 틀린 오개념이 사라졌다. 나갈 때·다시 시작할 때·스테이지 클리어·pagehide에서도
     불러 주고, 바뀐 것이 있을 때만 저장한다(이중 집계 없음 — 캠페인 '이 스테이지 다시'의
     rollback으로 run.misses가 줄어들면 missMark도 따라 줄어 다시 틀린 만큼만 센다). */
  function flushMisses() {
    if (!run) return false;
    run.missMark = run.missMark || {};
    var changed = false;
    Object.keys(run.misses || {}).forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(D.CODES, k)) return;
      var n = parseInt(run.misses[k], 10) || 0;
      var d = n - (run.missMark[k] || 0);
      if (d > 0) { save.misses[k] = (save.misses[k] || 0) + d; changed = true; }
      run.missMark[k] = n;
    });
    if (changed) writeSave();
    return changed;
  }

  function exitToTitle() {
    if (run) flushMisses();   /* 일시정지→나가기로 판을 버려도 그때까지 틀린 오개념은 기록실에 남긴다(모든 모드) */
    closePause(true);
    S = null;
    el.feed.className = 'feed';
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
    /* 문제가 바뀌고 준비되는 0.35초(S.readyT) 동안은 탭도 받지 않는다 — 키보드와 같은 기준.
       연타로 새 문제의 칸·카드가 읽기도 전에 골라지던 것 막음 */
    if (screen !== 'play' || !S || S.paused || S.phase !== 'run' || S.sub.phase !== 'run' || S.readyT > 0) return;
    var pid = (e.pointerId === undefined) ? null : e.pointerId;
    /* 다른 손가락이 게이지를 끌고 있는 동안 두 번째 손가락의 탭은 무시 — 끌기가 끊기거나 값이 튀지 않게 */
    if (S.in && S.in.drag && S.in.dragId !== null && S.in.dragId !== undefined && pid !== null && pid !== S.in.dragId) return;
    SFX.unlock();
    var p = canvasPoint(e);
    var h = hitAt(p.x, p.y);
    if (!h || !S.step) return;
    if (S.in) { S.in.drag = false; S.in.dragId = null; }
    if (S.in && S.in.state === 'idle') clearFeed();   /* 다시 시도할 땐 이전 피드백을 내린다 */
    if (h.id === 'cell') tapCell(h.i);
    else if (h.id === 'row') tapRow(h.i);
    else if (h.id === 'link') pickLink(h.i);
    else if (h.id === 'slot') tapSlot(h.v);
    else if (h.id === 'num') tapNum(h.v);
    else if (h.id === 'gauge') {
      var g = S.hit.filter(function (x) { return x.id === 'gauge'; })[0];
      if (g && S.in && S.in.state === 'idle') {
        /* 누른 채 좌우로 끌어 값을 맞추도록 끌기 시작 — 캔버스 밖으로 나가도 끊기지 않게 포인터를 붙잡는다 */
        S.in.drag = true;
        S.in.dragId = pid;
        if (e.pointerId !== undefined) { try { el.wrap.setPointerCapture(e.pointerId); } catch (err) {} }
        setGauge((p.x - g.x) / g.w);
      }
    } else if (h.id === 'stamp') pickStamp(h.i);
  }
  function pointerMove(e) {
    if (screen !== 'play' || !S || S.paused) return;
    var p = canvasPoint(e);
    if (S.in && S.in.drag && S.step && S.step.type === 'gauge' && S.phase === 'run' && S.sub.phase === 'run') {
      var pidm = (e.pointerId === undefined) ? null : e.pointerId;
      /* 끌기 시작한 손가락만 움직임을 반영 — 다른 손가락의 이동은 버린다 */
      if (pidm === null || S.in.dragId === null || S.in.dragId === undefined || pidm === S.in.dragId) {
        var g = S.hit ? S.hit.filter(function (x) { return x.id === 'gauge'; })[0] : null;
        if (g) { setGauge((p.x - g.x) / g.w); return; }
      }
    }
    var h = hitAt(p.x, p.y);
    if (el.wrap) el.wrap.style.cursor = h ? 'pointer' : 'default';
  }
  function releaseCapture(e) {
    if (e && e.pointerId !== undefined) { try { el.wrap.releasePointerCapture(e.pointerId); } catch (err) {} }
  }
  /* 게이지 끌기 종료 — 끌고 있던 그 손가락(pointerId)만 끌기를 끝낼 수 있다.
     다른 손가락이 떨어지거나 취소돼도 끌기는 그대로 이어지게. */
  function endDrag(e) {
    if (!S || !S.in) return;
    if (e && e.pointerId !== undefined && S.in.dragId !== null && S.in.dragId !== undefined && e.pointerId !== S.in.dragId) return;
    S.in.drag = false; S.in.dragId = null;
  }
  function pointerUp(e) {
    releaseCapture(e);
    endDrag(e);
  }
  /* pointercancel — 손가락이 끊기거나 창 전환으로 포인터가 취소되면 끌기만 놓는다(값 변경·판정 없음) */
  function pointerCancel(e) {
    releaseCapture(e);
    endDrag(e);
  }

  function bindInput() {
    var wrap = el.wrap;
    wrap.addEventListener('pointerdown', pointerDown);
    wrap.addEventListener('pointermove', pointerMove);
    window.addEventListener('pointerup', pointerUp);
    window.addEventListener('pointercancel', pointerCancel);
    /* 캡처를 뺏기거나 잃어도 끌기 상태가 남지 않게 — pointercancel 없이 캡처만 풀리면
       누르지 않은 채 움직여도 게이지가 따라왔다 */
    wrap.addEventListener('lostpointercapture', function (e) { endDrag(e); });
    /* 우클릭·모바일 길게 누르기로 브라우저 메뉴·선택이 게임 조작에 끼어들지 않게 */
    wrap.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    if (el.chips) {
      el.chips.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      el.chips.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-act]') : null;
        if (b) { SFX.unlock(); chipAct(b.getAttribute('data-act')); }
      });
    }
    document.addEventListener('keydown', function (e) {
      var k = e.key, lk = k.toLowerCase();
      if (e.repeat && (k === 'Enter' || k === ' ')) { e.preventDefault(); return; }   /* Enter·Space 꾱 누름 무시 */
      if (lk === 'm') { toggleSound(); return; }
      /* 도움말 모달이 열려 있으면 다른 화면 키를 먹지 않는다 — Tab은 모달 안에서 돌고, Esc·Enter·Space만 닫는다 */
      if (el.help && el.help.classList.contains('on')) {
        if (k === 'Tab') { trapTab(el.help, e); return; }
        if (k === 'Escape' || k === 'Enter' || k === ' ') { e.preventDefault(); closeHelp(); }
        return;
      }
      if (k === 'Escape') {
        if (screen === 'play') { if (S && S.paused) closePause(); else openPause(); return; }
        if (screen === 'intro') { show('title'); return; }
        if (screen === 'records') { show('title'); return; }
        return;
      }
      if (el.pause.classList.contains('on')) {
        if (k === 'Tab') { trapTab(el.pause, e); return; }
        if (k === 'Enter' || k === ' ') {
          /* 일시정지 카드 안 버튼(이 스테이지 다시·나가기·소리)에 포커스가 있으면 그 버튼의 기본 클릭에 맡긴다 */
          if (focusedControl(el.pause)) return;
          e.preventDefault(); closePause();
        }
        return;
      }
      if (screen === 'title' && k === 'Enter') {
        var aeT = document.activeElement;
        /* 난이도 칩에 포커스가 있으면: 아직 안 고른 단계면 그 단계만 고르고, 이미 고른 단계면 출발한다 */
        if (aeT && aeT.closest && aeT.closest('#diff-pick')) {
          e.preventDefault(); SFX.unlock();
          var want = +(aeT.getAttribute('data-level') || el.diff_pick.getAttribute('data-level') || 1);
          if (want !== level) { setLevel(want); return; }
          openIntro(0);   /* 출발 = 첫 스테이지부터 (이어하기는 startIdx) */
          return;
        }
        /* 모드 카드·기록실·기록 지우기·소리·도움말에 포커스가 있으면 그 버튼의 기본 클릭에 맡긴다 */
        if (focusedControl(document.querySelector('.screen.on'))) return;
        e.preventDefault(); SFX.unlock();
        openIntro(0);   /* 출발 = 첫 스테이지부터 (이어하기는 startIdx) */
        return;
      }
      if (screen === 'intro' && k === 'Enter') {
        if (focusedControl(document.querySelector('.screen.on'))) return;   /* '← 나가기'·'출발' 버튼에 포커스가 있으면 그 버튼을 누른다 */
        e.preventDefault();
        if (now() - navAt < 320) return;   /* 전환 직후 Enter 연타로 바로 시작하지 않게 */
        newRun('campaign', parseInt(el.btn_intro_go.dataset.idx, 10) || 0);
        return;
      }
      /* 클리어 화면에서 키보드만으로 플레이하면 막혔다 — Enter·Space로 주 버튼(다음 스테이지/수업 리포트) */
      if (screen === 'clear' && (k === 'Enter' || k === ' ') && now() - navAt >= 320) {
        if (focusedControl(document.querySelector('.screen.on'))) return;   /* '아케이드 홈'·'수업 리포트'에 포커스가 있으면 그 버튼을 누른다 */
        e.preventDefault();
        el.btn_clear_next.click();
        return;
      }
      if (screen !== 'play' || !S || S.paused || !S.step || S.sub.phase !== 'run') return;
      SFX.unlock();   /* 플레이 중 키보드 첫 입력에서도 오디오 잠금을 연다 */
      if (now() - navAt < 320) { if (k === 'Enter' || k === ' ') e.preventDefault(); return; }   /* 화면 전환 직후 Enter 연타 무시 */
      /* 문제가 바뀐 직후 준비 시간(S.readyT 0.35초)에는 키보드 입력도 받지 않는다 — 앞 문제의 Enter·Space가
         새 문제의 칸을 건너뛰거나 빈 칸을 "세기 완료"로 넣어 오답이 되던 것 막음(캔버스 탭·칩과 같은 기준) */
      if (S.readyT > 0) { if (k === 'Enter' || k === ' ') e.preventDefault(); return; }
      /* 하단 조작 칩 등 지금 보이는 플레이 화면의 버튼에 포커스가 있으면 Enter·Space는 그 버튼의 기본 클릭에 양보한다
         (시작 버튼처럼 앞 화면에 남아 숨은 버튼의 포커스는 세지 않는다) */
      if ((k === 'Enter' || k === ' ') && focusedControl(document.querySelector('.screen.on'))) return;
      var st = S.step;
      if (st.type === 'grid') {
        /* 커서 이동은 화면에 실제로 그려진 열·줄을 따라야 한다 — 좁은 화면에서는 타일을 키우려고
           열 수를 줄여 배치하므로(예: 6칸 → 3열 2줄, 10칸 → 2열 5줄, 12칸 → 4열 3줄) 원래 cols 를
           쓰면 ↓가 먹지 않거나 커서가 다른 줄로 건너뛴다. */
        var cols = S.gridCols || st.cols, rows = S.gridRows || st.rows, c = S.in.cursor % cols, r0 = Math.floor(S.in.cursor / cols);
        if (k === 'ArrowLeft') { e.preventDefault(); S.in.cursor = r0 * cols + Math.max(0, c - 1); SFX.play('move'); return; }
        if (k === 'ArrowRight') { e.preventDefault(); S.in.cursor = r0 * cols + Math.min(cols - 1, c + 1); SFX.play('move'); return; }
        if (k === 'ArrowUp') { e.preventDefault(); S.in.cursor = Math.max(0, r0 - 1) * cols + c; SFX.play('move'); return; }
        if (k === 'ArrowDown') { e.preventDefault(); S.in.cursor = Math.min(rows - 1, r0 + 1) * cols + c; SFX.play('move'); return; }
        if (k === ' ' || k === 'Spacebar') { e.preventDefault(); tapCell(S.in.cursor); return; }
        if (k === 'Enter') { e.preventDefault(); confirmGrid(); return; }
        if (lk === 'c') { e.preventDefault(); clearGrid(); return; }
        return;
      }
      if (st.type === 'link') {
        /* 두 버튼 좌우는 스텝마다 섞이므로(linkOrder) 방향키는 눈에 보이는 좌/우 자리를 따른다.
           1·2(+·×)는 붙이는 방식 이름이 기준 */
        var lorder = st._linkOrder || [0, 1];
        if (k === '1' || k === '+' || k === '=') { e.preventDefault(); pickLink(0); return; }
        if (k === '2' || k === '*' || lk === 'x') { e.preventDefault(); pickLink(1); return; }
        if (k === 'ArrowLeft') { e.preventDefault(); pickLink(lorder[0]); return; }
        if (k === 'ArrowRight') { e.preventDefault(); pickLink(lorder[1]); return; }
        return;
      }
      if (st.type === 'ratio') {
        if (k === 'Tab') { e.preventDefault(); S.in.keyBuf = ''; S.in.keySlot = ''; S.in.slot = S.in.slot === 'num' ? 'den' : 'num'; return; }
        if (k === 'Backspace') { e.preventDefault(); S.in.pick[S.in.slot] = ''; S.in.keyBuf = ''; S.in.keySlot = ''; return; }
        if (k === 'Enter') {
          e.preventDefault();
          /* R9: 숫자 카드는 친 즉시 슬롯에 올라가고 keyBuf는 두 자리 카드 교체용 기억일 뿐이다 —
             여기서 다시 tapNum하면 같은 값이 반대쪽 슬롯에 또 들어가 1/1처럼 둔갑한다. 기억만 지우고 확인 */
          S.in.keyBuf = ''; S.in.keySlot = '';
          confirmRatio(); return;
        }
        if (/^[0-9]$/.test(k)) {
          e.preventDefault();
          /* 두 자리 숫자 카드(12·36 등)도 키보드로 고를 수 있게 숫자를 이어 받는다.
             R9: 한 자리 카드와 두 자리 카드가 함께 있을 때(1·12) 1을 보류만 두면 다음 6에서 1이
             증발했다 — 1은 즉시 현재 슬롯에 올리고(keySlot에 기억), 1.2초 안에 이어 친 숫자가
             두 자리 카드와 맞으면 직전 슬롯을 그 두 자리 값으로 바꾼다. */
          var tnow = now();
          var fresh = !!S.in.keyBuf && (tnow - (S.in.keyAt || 0) < 1200);
          var prevBuf = fresh ? S.in.keyBuf : '';
          var buf = prevBuf + k;
          var padStrs = st.pad.map(function (v) { return String(v); });
          var exact = padStrs.indexOf(buf) >= 0, more = false, pi;
          for (pi = 0; pi < padStrs.length; pi++) {
            if (padStrs[pi].length > buf.length && padStrs[pi].indexOf(buf) === 0) more = true;
          }
          /* 직전에 올린 한 자리 값을 두 자리 카드로 교체 */
          if (fresh && S.in.keySlot && exact) {
            S.in.pick[S.in.keySlot] = buf;
            var replMore = more, replSlot = S.in.keySlot;
            S.in.keyBuf = ''; S.in.keySlot = '';
            if (replMore) { S.in.keyBuf = buf; S.in.keyAt = tnow; S.in.keySlot = replSlot; }
            SFX.play('slide');
            return;
          }
          S.in.keyAt = tnow;
          S.in.keyBuf = ''; S.in.keySlot = '';
          if (exact) {
            /* 한 자리만으로 카드가 정해지거나(exact && !more) 더 긴 카드의 앞자리이기도 하면(exact && more)
               지금 슬롯에 올린다 — 겹칠 때는 keySlot에 기억해 두고 다음 숫자를 기다린다 */
            var slotNow = S.in.slot;
            tapNum(buf);
            if (more) { S.in.keyBuf = buf; S.in.keyAt = tnow; S.in.keySlot = slotNow; }
            return;
          }
          if (more) { S.in.keyBuf = buf; S.in.keyAt = tnow; return; }   /* 아직 카드가 아님 — 기억만 */
          if (padStrs.indexOf(k) >= 0) { tapNum(k); return; }
          for (pi = 0; pi < padStrs.length; pi++) {
            if (padStrs[pi].length > 1 && padStrs[pi].indexOf(k) === 0) { S.in.keyBuf = k; S.in.keyAt = tnow; break; }
          }
          return;
        }
        return;
      }
      if (st.type === 'gauge') {
        if (k === 'ArrowLeft') { e.preventDefault(); nudgeGauge(-0.05); return; }
        if (k === 'ArrowRight') { e.preventDefault(); nudgeGauge(0.05); return; }
        if (k === 'Enter') { e.preventDefault(); confirmGauge(); return; }
        return;
      }
      if (st.type === 'stamp') {
        /* Enter·Space는 도장을 찍지 않는다 — 앞 스텝의 Enter 확인이 새 보고서에 승인으로 찍히면 안 된다 */
        if (k === '1' || lk === 'a') { e.preventDefault(); pickStamp(0); return; }
        if (k === '2' || lk === 'f') { e.preventDefault(); pickStamp(1); return; }
        return;
      }
    });
    el.btn_help_close && el.btn_help_close.addEventListener('click', closeHelp);
    el.btn_how && el.btn_how.addEventListener('click', openHelp);
    el.help && el.help.addEventListener('click', function (e) { if (e.target === el.help) closeHelp(); });
    el.btn_sound && el.btn_sound.addEventListener('click', toggleSound);
  }

  function openHelp() {
    if (!el.help) return;
    rememberFocus();
    el.help.classList.add('on');
    syncModalInert();
    /* 모달 안으로 초점을 옮겨 Tab·Enter가 뒤의 타이틀 버튼으로 새지 않게 */
    if (el.btn_help_close) { try { el.btn_help_close.focus({ preventScroll: true }); } catch (err) {} }
  }
  function closeHelp() {
    if (!el.help) return;
    el.help.classList.remove('on');
    syncModalInert();   /* inert를 먼저 풀어야 아래 포커스 복귀가 배경 버튼에 먹는다 */
    /* 닫힌 모달 안 버튼에 초점이 남지 않게 내려놓는다(뒤의 타이틀 버튼이 Enter로 눌리지 않게) */
    try { if (document.activeElement && el.help.contains(document.activeElement)) document.activeElement.blur(); } catch (err) {}
    restoreFocus();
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
    try {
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
    } catch (err) {
      window.__frameErr = (err && err.stack) || String(err);
    }
  }

  var hudTick = 0;
  function syncHudLight() {
    hudTick++;
    if (hudTick % 10 !== 0 || !S) return;
    updateHudTime();
    syncHudNumbers();
    syncTimer();
  }

  /* ------------------------------------------------------------------ 부트 */
  function boot() {
    loadSave();
    /* 난이도 칩 — 클릭·키보드(←→ / Home / End) 둘 다 지원 */
    el.diff_btns = [].slice.call(document.querySelectorAll('#diff-pick .dp-chip'));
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
    paintTitle();
    bindInput();
    A.load(function () {});

    el.btn_start.addEventListener('click', function () {
      SFX.unlock();
      openIntro(0);   /* 출발 = 첫 스테이지부터 (이어하기는 startIdx) */
    });
    el.btn_continue.addEventListener('click', function () {
      SFX.unlock();
      openIntro(startIdx());   /* 이어하기 — 진행 중인 다음 스테이지부터 */
    });
    el.btn_timeattack.addEventListener('click', function () { SFX.unlock(); newRun('timeattack', 0); });
    el.btn_endless.addEventListener('click', function () { SFX.unlock(); newRun('endless', 0); });
    el.btn_challenge.addEventListener('click', function () { SFX.unlock(); newRun('challenge', 0); });
    el.btn_records.addEventListener('click', function () { SFX.unlock(); openRecords(); });
    el.btn_records_back.addEventListener('click', function () { show('title'); });
    el.btn_records_campaign.addEventListener('click', function () { SFX.unlock(); openIntro(startIdx()); });
    el.btn_records_ta.addEventListener('click', function () { SFX.unlock(); newRun('timeattack', 0); });
    el.btn_records_clear.addEventListener('click', function () {
      if (!window.confirm('이 기기의 기록(최고 점수·오개념)을 지울까요? 되돌릴 수 없어요.')) return;
      window.ArcadeSave.reset(KEY);
      loadSave(); refreshDiffUI(); paintTitle(); openRecords();
      toast('이 기기의 기록을 지웠어요');
    });
    el.btn_reset.addEventListener('click', function () {
      if (!window.confirm('이 기기의 기록(최고 점수·오개념)을 지울까요? 되돌릴 수 없어요.')) return;
      window.ArcadeSave.reset(KEY);
      loadSave(); refreshDiffUI(); paintTitle();
      toast('이 기기의 기록을 지웠어요');
    });
    el.btn_intro_back.addEventListener('click', function () { show('title'); });
    el.btn_intro_go.addEventListener('click', function () {
      var i = parseInt(el.btn_intro_go.dataset.idx, 10) || 0;
      newRun('campaign', i);
    });
    el.btn_home.addEventListener('click', openPause);
    el.btn_pause.addEventListener('click', openPause);
    el.btn_resume.addEventListener('click', function () { closePause(); });
    el.btn_pause_restart.addEventListener('click', restartStage);
    el.btn_pause_sound.addEventListener('click', toggleSound);
    el.btn_pause_exit.addEventListener('click', exitToTitle);
    el.pause.addEventListener('click', function (e) { if (e.target === el.pause) closePause(); });

    el.btn_clear_next.addEventListener('click', function () {
      var on = document.querySelector('.screen.on');
      if (on && on.dataset.screen !== 'clear') return;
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
      writeFinalBest(); renderReport(); show('report');
    });
    el.btn_clear_home.addEventListener('click', function () { flushMisses(); window.location.href = '../'; });
    el.btn_report_again.addEventListener('click', function () { SFX.unlock(); newRun(run && run.mode ? run.mode : 'campaign', 0); });
    el.btn_report_stage.addEventListener('click', function () { paintTitle(); show('title'); });
    el.btn_report_home.addEventListener('click', function () { window.location.href = '../'; });
    if (el.btn_sound) el.btn_sound.textContent = SFX.enabled() ? '🔊' : '🔇';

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
      if (document.hidden && screen === 'play' && S && S.phase === 'run' && !S.paused) openPause();
    });
    /* 창을 닫거나 새로고침·다른 곳으로 떠날 때도 아직 저장하지 않은 오개념은 남긴다 */
    window.addEventListener('pagehide', function () {
      if (run) flushMisses();
    });

    requestAnimationFrame(frame);
  }

  /* 테스트·검수용 최소 상태 훅 (게임 진행에 영향 없음) */
  window.__arcade8 = {
    snap: function () {
      if (!S) return { screen: screen, save: save };
      return {
        screen: screen, mode: mode, level: level, stage: S.stageIdx, round: S.roundIdx, stepIdx: S.stepIdx,
        kind: S.step ? S.step.type : '', q: S.round ? S.round.q : '',
        solved: S.solved, total: S.totalRounds, energy: S.energy, maxEnergy: S.maxEnergy,
        score: S.score, combo: S.combo, timeLeft: +S.timeLeft.toFixed(2), clock: S.clock,
        phase: S.sub ? S.sub.phase : '', paused: S.paused, wrongs: S.sub ? S.sub.wrongs : 0,
        stepPhase: phaseOf(),
        in: S.in ? JSON.parse(JSON.stringify({
          marks: S.in.marks, cursor: S.in.cursor, pick: S.in.pick, slot: S.in.slot,
          val: S.in.val, state: S.in.state, simplified: S.in.simplified, drag: !!S.in.drag
        })) : null,
        boss: S.boss ? { hp: S.boss.hp, line: S.boss.line } : null,
        hit: (S.hit || []).map(function (h) { return { id: h.id, i: h.i, v: h.v, x: Math.round(h.x), y: Math.round(h.y), w: Math.round(h.w), h: Math.round(h.h) }; }),
        view: { w: view.w, h: view.h }, board: B,
        step: S.step || null
      };
    },
    answer: function () {
      if (!S || !S.step || S.sub.phase !== 'run') return 'no-step';
      var st = S.step;
      if (st.type === 'grid') {
        S.in.marks = st.cells.map(function (c) { return !!c.ok; });
        confirmGrid(); return 'grid';
      }
      if (st.type === 'link') { pickLink(st.op === '+' ? 0 : 1); return 'link-' + st.op; }
      if (st.type === 'ratio') {
        S.in.pick = { num: String(st.answer[0]), den: String(st.answer[1]) };
        confirmRatio(); return 'ratio';
      }
      if (st.type === 'gauge') { S.in.val = st.target; confirmGauge(); return 'gauge'; }
      pickStamp(st.claim.verdict === 'true' ? 0 : 1); return 'stamp';
    },
    wrong: function () {
      if (!S || !S.step || S.sub.phase !== 'run') return 'no-step';
      var st = S.step;
      if (st.type === 'grid') {
        S.in.marks = st.cells.map(function (c, i) { return c.ok && i !== st.cells.length - 1 ? true : false; });
        var okIdx = -1;
        for (var i = st.cells.length - 1; i >= 0; i--) if (st.cells[i].ok) { okIdx = i; break; }
        if (okIdx >= 0) S.in.marks[okIdx] = false;
        confirmGrid(); return 'grid-wrong';
      }
      if (st.type === 'link') { pickLink(st.op === '+' ? 1 : 0); return 'link-wrong'; }
      if (st.type === 'ratio') {
        S.in.pick = { num: String(st.answer[0]), den: String(st.answer[1] + 1) };
        confirmRatio(); return 'ratio-wrong';
      }
      if (st.type === 'gauge') {
        S.in.val = clamp(st.target - 0.2, 0, 1);
        if (Math.abs(S.in.val - st.target) < 0.001) S.in.val = clamp(st.target + 0.2, 0, 1);
        confirmGauge(); return 'gauge-wrong';
      }
      pickStamp(st.claim.verdict === 'true' ? 1 : 0); return 'stamp-wrong';
    },
    tap: function (x, y) {
      var r = el.wrap.getBoundingClientRect();
      pointerDown({
        clientX: r.left + x * r.width / view.w,
        clientY: r.top + y * r.height / view.h,
        pointerType: 'mouse', pointerId: 1
      });
    },
    tapEl: function (sel) { var b = document.querySelector(sel); if (b) b.click(); },
    jump: function (stage, round) { newRun('campaign', stage || 0); if (round) { S.roundIdx = round; startRound(round); } },
    setLevel: function (n) { setLevel(n, true); },
    pause: function () { openPause(); },
    resume: function () { closePause(); },
    elapsed: function () { return run ? elapsed() : 0; },
    run: function () { return run; },
    err: function () { return window.__frameErr || ''; }
  };

  function startFromQuery() {
    var m = '';
    try { m = (new URLSearchParams(window.location.search).get('mode') || '').toLowerCase(); } catch (e) { m = ''; }
    if (m === 'ta' || m === 'timeattack') newRun('timeattack', 0);
    else if (m === 'endless') newRun('endless', 0);
    else if (m === 'challenge') newRun('challenge', 0);
    var s = '';
    try { s = new URLSearchParams(window.location.search).get('stage') || ''; } catch (e2) { s = ''; }
    if (s && mode === 'campaign') { var n = parseInt(s, 10); if (n >= 1 && n <= D.STAGES.length) openIntro(n - 1); }
  }
  function bootAll() { boot(); startFromQuery(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAll);
  else bootAll();
})();
