/* ==========================================================================
   arcade/g2/unit6-geom/js/engine.js — 「기하 성질 쉘터 · 작도 공방」 엔진
   중2 수학 Ⅵ단원 · 삼각형과 사각형의 성질
   · fold    : 이등변삼각형 조각을 접어 밑각을 확인하고 각도를 고른다
   · piece   : 직각삼각형 조각을 다리에 끼워 합동 조건을 판정한다
   · compass : 컴퍼스로 외심·내심을 찾아 원을 그린다
   · stamp   : 성질 카드를 찍어 평행사변형을 진화시킨다
   · 성질을 맞힐 때마다 다리 버팀대가 박히고 건물이 자란다 (쉘터)
   · 모드: 수업(캠페인 5스테이지 17문항, 1단계 쉬움 16문항) · 60초 타임어택 · 무한 · 챌린지 · 기록실
   · 난이도: 타이틀에서 1단계(쉬움, 기본) / 2단계(도전, 기존) 잠금 없이 선택(중2 다른 단원과 같은 .dp-chip)
   ========================================================================== */
(function () {
  'use strict';

  var D = window.GEOM, A = window.Art6, SFX = window.SFX6;
  var KEY = 'arcade.g2.6.geom-shelter.save';
  var SAVE_VERSION = 2;
  /* R8: 손상 저장값 상한 — 1e15·'9e99' 같은 점수·문항 수·판 수·시간이 그대로 화면에
     찍히던 것. 정상 플레이(최고 ~5000점·타임어택 ~60문항)는 닿지 않는 선에서 자른다 */
  var SCORE_CAP = 9999999, SOLVED_CAP = 9999, PLAYS_CAP = 99999, ELAPSED_CAP = 21600000;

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
  var S = null, run = null;
  var save = null;
  var view = { w: 360, h: 620, dpr: 1, tall: true };
  var B = { x: 0, y: 0, w: 360, h: 620 };
  var lastTs = 0;
  var navAt = 0;   /* 화면이 바뀐 시각 — 전환 직후 Enter 연타로 답이 제출되지 않게 */
  /* 60초 타임어택 시작 유예 — 스테이지 배너(1.9초)가 캔버스를 덮는 동안 시계가 흘러
     플레이어가 읽기도 전에 1.5초 남짓을 잃던 문제를 막는다. 형제 단원과 같은 1.55초
     (모션 줄이기 0.95초). limitT는 -TA_GRACE에서 시작해 0이 될 때부터 60초가 줄어든다. */
  var TA_GRACE = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 0.95 : 1.55;

  /* ------------------------------------------------------------------ save
     1단계(쉬움)와 2단계(도전)의 진행(stage·cleared)·최고 점수·스테이지별 최고는
     단계별로 따로 쌓는다 — 1단계에서 진행한 스테이지가 2단계 이어하기로 넘어오지 않게.
     오개념·타임어택·무한·챌린지 기록은 두 단계가 함께 쓴다. */
  function defaultSave() {
    return {
      version: SAVE_VERSION, level: 1, levelPicked: false,
      stage: 0, cleared: false, best: {},   /* 하위 호환 요약값 — writeSave의 syncSummary가 항상 다시 쓴다 */
      stageLv: { 1: 0, 2: 0 }, clearedLv: { 1: false, 2: false },
      bestLv: { 1: {}, 2: {} }, stageBestLv: { 1: {}, 2: {} },
      plays: 0, ta: {}, endless: {}, challenge: {}, misses: {},
      /* R8: 단계별 누적 걸린 시간(ms) — 이어하기로 돌아와도 앞서 깬 스테이지의 시간까지 합친다 */
      elapsedLv: { 1: 0, 2: 0 }, updatedAt: ''
    };
  }
  function lvKey() { return level === 2 ? '2' : '1'; }
  function progStage() { return Math.max(0, Math.min(stageList().length, parseInt(save.stageLv[lvKey()], 10) || 0)); }
  function progCleared() { return !!save.clearedLv[lvKey()]; }
  function curBest() { return save.bestLv[lvKey()] || {}; }
  function otherBest() { return save.bestLv[lvKey() === '1' ? '2' : '1'] || {}; }
  function curStageBest() { return save.stageBestLv[lvKey()] || {}; }
  /* 이어서 시작할 스테이지 — 다 돌았으면 첫 스테이지 */
  function startIdx() { var p = progStage(); return p >= stageList().length ? 0 : p; }

  /* 저장값 방어 — 이 단원은 공용 merge를 쓰지 않고 원본 JSON을 직접 읽는다(기본값 안에 null 체크포인트가 없다).
     그래서 저장값이 배열·문자열·숫자처럼 모양이 어긋나거나 안쪽 칸이 깨져 있어도(예: updatedAt이 수,
     misses가 문자열, bestLv['1']이 문자열·배열) 기록실·타이틀이 깨지지 않게 여기서 모양을 다진다. */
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
  /* 숫자로 읽히는 값(유한한 숫자·숫자 문자열)만 수로 본다 — true/배열/객체/'12abc'/1e21의 parseInt=1 같은 오독을 막는다 */
  function numVal(v) {
    if (typeof v === 'number') return isFinite(v) ? v : NaN;
    if (typeof v === 'string' && v.replace(/\s+/g, '') !== '') { var n = Number(v); return isFinite(n) ? n : NaN; }
    return NaN;
  }
  function numOr0(v) { var n = numVal(v); return (n === n && n > 0) ? n : 0; }
  /* 등급은 실제로 나오는 네 글자만 남긴다 — 손상 저장값의 긴 HTML·문자가 '등급' 자리에 그대로 찍히던 것 방지 */
  function cleanGrade(g) { return (g === 'S' || g === 'A' || g === 'B' || g === 'C') ? g : ''; }
  /* 숫자 칸은 유한한 양의 정수로만, 상한을 둔다 — 1e308 같은 거대 수가 '1e+308점'으로
     기록실·타이틀에 찍히고 plays가 1e+308판처럼 남던 것 방지 */
  function clampInt(v, max) { var n = numOr0(v); return Math.min(max, Math.max(0, Math.round(n))); }
  /* 아는 칸(score·solved·accuracy·grade)만 남긴다 — 손상 저장값의 임의 문자열 열쇠가
     기록실 내부까지 끌려 들어오지 않게 */
  function cleanStat(v, nums) {
    if (!isPlain(v)) return {};
    var o = {};
    (nums || []).forEach(function (k) {
      if (!own(v, k) || v[k] === undefined) return;
      var cap = k === 'solved' ? SOLVED_CAP : SCORE_CAP;
      /* R9: 점수는 0 이상의 유한한 수만 — 음수·문자 점수는 손상값으로 버린다(0점 완주 기록은 살림) */
      if (k === 'score') {
        var sn = numVal(v[k]);
        if (sn !== sn || sn < 0) return;
        o.score = Math.min(cap, Math.round(sn));
      } else o[k] = clampInt(v[k], cap);
    });
    if (own(v, 'accuracy') && v.accuracy !== undefined) o.accuracy = Math.min(1, numOr0(v.accuracy));
    if (own(v, 'grade') && v.grade !== undefined) {
      var g0 = cleanGrade(v.grade);
      /* R9: 점수가 있는 양수 기록에만 등급을 붙인다 — 점수 없는 등급('{grade:"S"}')은 버린다 */
      if (g0 && o.score !== undefined && o.score > 0) o.grade = g0;
    }
    return o;
  }
  function cleanBest(v) {
    if (!isPlain(v)) return {};
    var o = cleanStat(v, ['score']);
    return o.score ? o : {};
  }
  /* 누적 오개념 — 아는 코드(D.CODES)만, 양의 정수만 남긴다. 손상 저장값의 임의 열쇠가
     기록실에 '<img …>' 글자로 찍히거나 음수·거대 수로 남던 것 방지 */
  function cleanMisses(v) {
    if (!isPlain(v)) return {};
    var o = {};
    Object.keys(v).forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(D.CODES, k)) return;
      if (!own(v, k)) return;
      var n = clampInt(v[k], 9999);
      if (n > 0) o[k] = n;
    });
    return o;
  }
  function cleanStageBest(v, maxN) {
    if (!isPlain(v)) return {};
    var o = {};
    var lim = maxN || 99;
    Object.keys(v).forEach(function (k) {
      if (!/^\d{1,2}$/.test(k) || !own(v, k)) return;
      var idx = parseInt(k, 10);
      if (!(idx >= 0 && idx < lim)) return;   /* 0..스테이지 수-1 만 */
      var b = cleanBest(v[k]);
      if (b.score) o[String(idx)] = b;
    });
    return o;
  }
  function loadSave() {
    /* R9: 저장된 원문을 그대로 읽어 파싱한다 — 깨진 JSON·'null'도 '손상'으로 알아채 즉시 다시 쓴다.
       위험한 열쇠(__proto__·constructor·prototype)는 아래에서 자기 키(own)만 읽어 걸러 낸다. */
    var rawStr = null;
    try { rawStr = window.localStorage.getItem(KEY); } catch (e0) { rawStr = null; }
    var raw = null;
    if (rawStr) { try { raw = JSON.parse(rawStr); } catch (e1) { raw = null; } }
    save = defaultSave();
    if (isPlain(raw)) {
      save.version = SAVE_VERSION;
      save.levelPicked = own(raw, 'levelPicked') && raw.levelPicked === true;   /* 문자열 'yes' 같은 값은 선택으로 치지 않는다 */
      save.level = (save.levelPicked && own(raw, 'level') && raw.level === 2) ? 2 : 1;
      save.plays = clampInt(own(raw, 'plays') ? raw.plays : 0, PLAYS_CAP);
      save.ta = cleanStat(own(raw, 'ta') ? raw.ta : null, ['score', 'solved']);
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
          var lvN = k === '1' ? 1 : 2;
          var stLen = D.stagesFor(lvN).length;
          save.stageLv[k] = Math.min(stLen, Math.floor(numOr0(own(raw.stageLv, k) ? raw.stageLv[k] : 0)));
          save.clearedLv[k] = !!(isPlain(raw.clearedLv) && own(raw.clearedLv, k) && raw.clearedLv[k] === true);
          save.bestLv[k] = cleanBest(isPlain(raw.bestLv) && own(raw.bestLv, k) ? raw.bestLv[k] : null);
          save.stageBestLv[k] = cleanStageBest(isPlain(raw.stageBestLv) && own(raw.stageBestLv, k) ? raw.stageBestLv[k] : null, stLen);
          /* 클리어했는데 진행도가 덜 찬 옛·손상 저장은 '진행 2/5 (완주)'처럼 어긋나 보이지 않게
             진행도를 끝까지 맞춘다(이어하기도 이미 숨겨지므로 시작 위치도 처음으로 돌아간다) */
          if (save.clearedLv[k] && save.stageLv[k] < stLen) save.stageLv[k] = stLen;
        });
      } else {
        /* 예전 세이브(난이도 구분 없는 stage·cleared·best·stageBest)는
           그때 골라 둔 단계의 기록으로 옮긴다. */
        var k0 = save.level === 2 ? '2' : '1';
        var lv0 = k0 === '1' ? 1 : 2;
        var sLen0 = D.stagesFor(lv0).length;
        save.stageLv[k0] = Math.min(sLen0, Math.floor(numOr0(own(raw, 'stage') ? raw.stage : 0)));
        save.clearedLv[k0] = own(raw, 'cleared') && raw.cleared === true;
        if (save.clearedLv[k0] && save.stageLv[k0] < sLen0) save.stageLv[k0] = sLen0;
        save.bestLv[k0] = cleanBest(own(raw, 'best') ? raw.best : null);
        save.stageBestLv[k0] = cleanStageBest(own(raw, 'stageBest') ? raw.stageBest : null, sLen0);
      }
    }
    /* 기본은 1단계(쉬움) — 타이틀에서 2단계를 직접 고른 기록(levelPicked)이 있을 때만 2단계로 기억한다. */
    level = (save.levelPicked && save.level === 2) ? 2 : 1;
    syncSummary();
    /* R8/R9: 정제한 결과가 저장된 원본과 다르면(범위 밖 진행도·상한 넘은 점수·프로토타입 열쇠·낡은 형식·
       깨진 JSON·null·배열·문자열) 바로 다시 써 둔다 — 화면만 정리되고 저장·허브 요약에는 손상값이 남던 것.
       정상 저장은 키 순서와 무관하게 같으므로 다시 쓰지 않는다(updatedAt 유지).
       빈 문자열("") 저장값도 손상이다 — getItem 결과가 null(첫 방문)일 때만 건너뛴다 */
    if (rawStr !== null && (raw === null || typeof raw !== 'object' || Array.isArray(raw) || stableStr(raw) !== stableStr(save))) writeSave();
  }
  /* 하위 호환 요약값 — 최상위 stage·cleared·best만 읽는 예전 허브·버전을 위해
     난이도별 저장(stageLv·clearedLv·bestLv)에서 항상 다시 합쳐 쓴다:
     진행도는 양 난이도 최대, 클리어는 OR, 최고 기록은 score가 더 높은 객체.
     (종전에는 난이도를 바꿔 writeSave할 때 최상위 요약이 없거나 옛 값으로 덮였다) */
  function bestSummary() {
    var b1 = (save.bestLv && save.bestLv['1']) || {}, b2 = (save.bestLv && save.bestLv['2']) || {};
    var s1 = parseInt(b1.score, 10) || 0, s2 = parseInt(b2.score, 10) || 0;
    if (s1 <= 0 && s2 <= 0) return {};
    return s1 >= s2 ? b1 : b2;
  }
  function syncSummary() {
    save.stage = Math.max(parseInt(save.stageLv['1'], 10) || 0, parseInt(save.stageLv['2'], 10) || 0);
    save.cleared = !!(save.clearedLv['1'] || save.clearedLv['2']);
    save.best = bestSummary();
  }
  function writeSave() {
    save.version = SAVE_VERSION;
    save.updatedAt = window.ArcadeSave.nowIso();
    syncSummary();
    window.ArcadeSave.write(KEY, save);
  }

  /* --------------------------------------------------- 난이도 1단계 / 2단계
     1단계(쉬움)는 data.js의 사본(STAGES_EASY)과 개념 확인 생성 풀을 쓰고,
     제한 시간은 1.4배, 목재는 한 칸 더, 보스는 4문항이다.
     2단계(도전)는 원본 STAGES·생성 풀·제한 시간·목재 4칸·보스 5문항 그대로(기존 난이도). */
  function levelInfo() { return D.levelInfo(level); }
  function stageList() { return D.stagesFor ? D.stagesFor(level) : D.STAGES; }
  function stageTotal() { return D.totalFor ? D.totalFor(level) : D.TOTAL; }

  /* ------------------------------------------------------------------ util */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function stripTags(s) { return String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); }
  /* 화면의 버튼·링크에 포커스가 있는지 — 있으면 Enter/Space는 그 버튼의 기본 클릭에 맡긴다.
     종전에는 타이틀에서 '60초 타임어택'에 포커스를 두고 Enter를 눌러도 인트로가 열렸고,
     인트로의 '← 나가기'는 게임을 시작했으며, 클리어의 '아케이드 홈'은 '다음 스테이지'를,
     일시정지의 '이 스테이지 다시'는 '계속하기'를 눌렀다. scope 안의 컨트롤만 해당한다. */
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
  function optsOf(st) { return st ? (st.opts || st.cards || []) : []; }
  function okIdxOf(st) {
    var list = optsOf(st);
    for (var i = 0; i < list.length; i++) if (list[i].ok) return i;
    return 0;
  }

  /* 선택지 순서 섞기 — 정답이 늘 1번 자리에 오지 않게 매 스텝 새로 섞는다.
     data.js의 원본 문제(STAGES·STAGES_EASY)는 건드리지 않도록 스텝과 배열을 복사한다. */
  function shuffled(a) {
    var o = a.slice();
    for (var i = o.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = o[i]; o[i] = o[j]; o[j] = t;
    }
    return o;
  }
  function shuffledStep(step) {
    if (!step) return step;
    var out = {};
    Object.keys(step).forEach(function (k) { out[k] = step[k]; });
    if (step.opts) out.opts = shuffled(step.opts);
    if (step.cards) out.cards = shuffled(step.cards);
    if (step.spots) out.spots = shuffled(step.spots);
    return out;
  }

  /* 판정 뒤따르는 전환·연출 타이머 — 그 사이에 스테이지를 다시 시작하거나 나가면
     끊기고, 일시정지 중이면 재개할 때까지 기다렸다가 실행한다. */
  function stepLater(ms, fn) {
    if (!S) return;
    var s0 = S, st0 = S.step;
    setTimeout(function () {
      if (S !== s0 || S.phase !== 'run' || S.sub.phase !== 'run' || S.step !== st0) return;
      if (S.paused) {
        (s0._defer = s0._defer || []).push(function () {
          if (S === s0 && S.phase === 'run' && S.sub.phase === 'run' && S.step === st0) fn();
        });
        return;
      }
      fn();
    }, ms);
  }
  function runLater(ms, fn) {
    if (!S) return;
    var s0 = S;
    setTimeout(function () {
      if (S !== s0 || S.phase !== 'run') return;
      if (S.paused) {
        (s0._defer = s0._defer || []).push(function () { if (S === s0 && S.phase === 'run') fn(); });
        return;
      }
      fn();
    }, ms);
  }
  function sfxLater(ms, name) {
    if (!S) return;
    var s0 = S, st0 = S.step;
    setTimeout(function () { if (S === s0 && S.phase === 'run' && S.sub.phase === 'run' && S.step === st0) SFX.play(name); }, ms);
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
    if (name === 'play') layout();
    else document.body.classList.remove('fever');
    /* 타이틀 미리보기 캔버스 — 화면이 숨겨져 있을 때 paintTitle()이 sizeTitle()을 불러도
       부모 상자가 0×0이라 옛 크기를 그대로 둔다. 화면을 보인 뒤 다시 재도록 한다
       (플레이 중 회전 → 나가기/리포트 → 타이틀로 오면 미리보기가 옛 비율로 찌그러졌다) */
    if (name === 'title') sizeTitle();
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

  function layout() {
    var shell = document.querySelector('.play-shell');
    var hudEl = document.querySelector('.hud');
    var headEl = document.querySelector('.play-head');
    var ctlEl = document.querySelector('.controls');
    var cw = Math.max(300, el.cabinet.clientWidth || 360);
    var shellH = shell ? shell.clientHeight : 0;
    if (shellH < 200) shellH = window.innerHeight - 20;
    var used = (hudEl ? hudEl.offsetHeight : 44) + (headEl ? headEl.offsetHeight : 46) +
      (ctlEl ? ctlEl.offsetHeight : 18) + 26;
    /* 종횡비 계산용 ch는 220 밑값을 두고, 실제 높이 상한은 가용 높이 availH —
       가로로 짧은 화면에서 220 밑값이 실제 자리보다 커서 캔버스가 cabinet 밖으로 나갔다. */
    var availH = Math.max(110, shellH - used);
    var ch = Math.max(110, availH);
    var vw = window.innerWidth, vh = window.innerHeight;
    /* 가로로 눕힌 작은 화면(740×420·844×390·667×375)은 세로 0.575 틀·300px 최소 높이
       때문에 캔버스가 240px 남짓한 좁은 기둥이 되어 넓은 작업대를 버렸다 — 화면 비율에
       맞춘 넓은 틀을 쓰고, 최소 높이는 들어갈 수 있는 높이(ch)를 넘지 않는 선에서만 지킨다 */
    var land = vw > vh && vh <= 520;
    var wideLand = vw >= 640 && vw > vh * 1.3;
    /* 모바일 풀블리드: 600px 이하 세로 화면에서는 캔버스가 좌우 여백·흰 액자
       없이 화면 폭을 그대로 꽉 채우고, 높이는 cabinet의 남은 세로 공간을 모두
       쓴다. 종전 0.575 고정 비율은 360×640에서 폭 277px(76.9%)로 줄고
       390×844·412×915에서도 좌우 4px+흰 테두리 6px이 남았다. park.css 풀블리드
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
      if (vw >= 1024) asp = clamp(cw / ch, 1.26, 1.72);
      else if (wideLand) asp = clamp(cw / ch, 1.26, 1.90);
      else if (vw >= 768) asp = (cw / ch > 1.15) ? 1.40 : 0.86;
      else asp = land ? clamp(cw / ch, 1.10, 1.80) : 0.575;
      w = Math.min(cw, vw - 8); h = w / asp;
      if (h > ch) { h = ch; w = h * asp; }
      w = Math.round(w); h = Math.round(h);
      if (h > ch) h = Math.max(100, Math.floor(ch));
      if (w > cw) w = Math.max(160, Math.floor(cw));
      w = Math.max(160, w);
      /* 하한 300px을 고정으로 두면 가로로 짧은 화면(낮은 와이드·눕힌 휴대폰)에서
         캔버스가 cabinet 밖으로 넘쳐 조작 버튼을 가린다 — h를 가용 높이 안쪽으로 묶는다 */
      h = Math.max(land ? 110 : 300, h);
      if (h > ch) h = Math.max(100, Math.floor(ch));
    }
    el.wrap.style.width = w + 'px';
    el.wrap.style.height = h + 'px';
    el.wrap.style.maxWidth = '100%';

    var dpr = Math.min(2, window.devicePixelRatio || 1);
    el.cv.width = Math.round(w * dpr);
    el.cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view.w = w; view.h = h; view.dpr = dpr; view.tall = h > w * 1.08;
    view.full = fullBleed;
    B = A.boardRect(w, h);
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
       1스테이지부터 새로 시작하는 판('출발'·'다시 플레이')은 누적을 0에서 새로 센다. */
    var prior = 0, si = stageIdx || 0;
    if (m === 'campaign') {
      if (si > 0) prior = clampInt(save.elapsedLv[lvKey()], ELAPSED_CAP);
      else save.elapsedLv[lvKey()] = 0;
    }
    run = {
      mode: m, startAt: now(), pauseMs: 0, pauseStart: 0, priorMs: prior, stages: [], misses: {},
      attempts: 0, correct: 0, firstTry: 0, total: 0, cleared: false, carry: 0, elapsedMs: 0,
      solvedBefore: 0, newRecord: false, maxCombo: 0, missMark: {}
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
         콤보가 판 최고 콤보로 남지 않게 되돌릴 기준값 */
      runMaxBase: (mode === 'campaign' && run) ? (run.maxCombo || 0) : 0,
      solved: 0, totalRounds: mode === 'campaign' ? st.rounds.length : 0,
      shake: 0, flash: 0, flashColor: '#ffd166',
      sub: { phase: 'run', wrongs: 0, doneT: 0 },
      stageStats: { attempts: 0, correct: 0, firstTry: 0, total: 0, misses: {} },
      timeLeft: 0, clock: 0, limitT: mode === 'timeattack' ? -TA_GRACE : 0, readyT: 0,
      dust: [], notes: [], hit: [], pins: [], optBoxes: [],
      sel: { pick: -1, phase: 'idle', animT: 0, anim: 0, foldT: 0, morphT: 0 },
      pickPin: '', keyIdx: 0,
      braces: (mode === 'campaign' && run ? run.solvedBefore : 0),
      bracesTotal: stageTotal(),
      nailT: 0, sag: 0,
      boss: mode === 'campaign' && st.boss ? { hp: st.rounds.length, max: st.rounds.length, hit: 0, line: energy, maxLine: Math.max(energy, 1) } : null,
      chipsSig: ''
    };
    layout();
    /* 새 스테이지·새 판은 피버 0부터 — 피버 중에 '이 스테이지 다시'·'처음부터 다시'를 누르면
       새 S의 feverT는 0인데 body.fever 금빛 테두리가 지워지지 않고 남았다 */
    document.body.classList.remove('fever');
    show('play');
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
  /* 개념 카드 — 캠페인은 그 스테이지의 개념 그대로. 비캠페인(타임어택·무한·챌린지)은
     문항을 매번 새로 생성하므로 S.stageIdx가 늘 0이라, 푸는 동안 1스테이지(이등변삼각형)
     개념만 고정으로 보였다. 지금 문항의 유형에 맞는 개념을 골라 보여준다. */
  function roundConcept() {
    if (mode === 'campaign') return curStage().concept || '';
    var round = S && S.round;
    var stp = (round && round.steps && round.steps[0]) || (S && S.step) || null;
    if (!stp) return '';
    var list = D.STAGES || [];
    if (stp.type === 'fold') return list[0] ? list[0].concept : '';
    if (stp.type === 'verdict' || stp.type === 'piece') return list[1] ? list[1].concept : '';
    if (stp.type === 'compass') return stp.center === 'incent' ? (list[3] ? list[3].concept : '') : (list[2] ? list[2].concept : '');
    if (stp.type === 'stamp') return list[4] ? list[4].concept : '';
    if (stp.type === 'value') return '평행사변형에서 <b>이웃한 두 각의 합은 180°</b>입니다.';
    return curStage().concept || '';
  }
  function stageName() {
    if (mode === 'campaign') return curStage().name;
    if (mode === 'timeattack') return '60초 타임어택';
    if (mode === 'endless') return '무한 공방';
    return '챌린지 작도';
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
    S.sub = { phase: 'run', wrongs: 0, doneT: 0 };
    S.dust = []; S.notes = [];
    beginStep();
  }

  function clockFor(step) {
    var t = step.type, base;
    if (mode === 'timeattack' || mode === 'challenge') {
      base = t === 'fold' ? 9 : t === 'verdict' ? 8.4 : t === 'piece' ? 9 : t === 'compass' ? 11 : t === 'stamp' ? 9 : 9;
    } else if (mode === 'endless') {
      var d = Math.floor(S.solved / 3) * 0.4;
      base = Math.max(5, (t === 'fold' ? 11 : t === 'verdict' ? 10 : t === 'piece' ? 11 : t === 'compass' ? 13.5 : t === 'stamp' ? 11 : 11) - d);
    } else {
      base = t === 'fold' ? 16 : t === 'verdict' ? 15 : t === 'piece' ? 16 : t === 'compass' ? 22 : t === 'stamp' ? 16 : 16;
    }
    /* 1단계(쉬움)는 제한 시간을 1.4배로 넉넉하게 — 2단계는 기존 그대로 */
    if (level === 1) base = Math.round(base * 1.4 * 10) / 10;
    return base;
  }

  function beginStep() {
    S.step = shuffledStep(S.round.steps[S.stepIdx] || S.round.steps[0]);
    S.chipsSig = '';   /* 스텝마다 보기 순서가 바뀌므로 아래 칩도 매번 새로 그린다 */
    var st = S.step;
    S.clock = clockFor(st);
    S.timeLeft = S.clock;
    S.readyT = 0.45;
    S.sub.phase = 'run';
    S.sel = { pick: -1, phase: 'idle', animT: 0, anim: 0, foldT: 0, morphT: 0 };
    S.pickPin = '';
    S.keyIdx = 0;
    S.hit = []; S.pins = []; S.optBoxes = [];
    if (el.feed) el.feed.className = 'feed';
    var PROMPT = {
      fold: '조각을 접어 두 밑각을 확인하고 <b>각도 카드</b>를 고르세요',
      verdict: '성질이 맞는지 <b>판정 카드</b>를 고르세요',
      piece: '조각의 표시를 보고 <b>다리에 끼울 수 있는지</b> 판정하세요',
      compass: '못(pin)을 탭해 <b>세 꼭짓점을 지나는 원</b>을 그리세요',
      value: '그림의 표시를 보고 <b>값 카드</b>를 고르세요',
      stamp: '<b>성질 도장</b>을 찍어 도형을 진화시키세요'
    };
    /* 컴퍼스 안내는 찾는 중심에 맞춰야 한다 — 내심(세 변에서 같은 거리) 문제에 '세 꼭짓점을
       지나는 원을 그리세요'가 그대로 떠서 안내와 질문이 어긋났다(무한·타임어택·챌린지의
       내심 생성 문항). */
    var promptHtml = PROMPT[st.type] || (st.ask || '조각을 움직여 성질을 확인하세요');
    if (st.type === 'compass') {
      promptHtml = st.center === 'incent'
        ? '못(pin)을 탭해 <b>세 변에 똑같이 닿는 원</b>을 그리세요'
        : '못(pin)을 탭해 <b>세 꼭짓점을 지나는 원</b>을 그리세요';
    }
    setPrompt(promptHtml);
    syncHud(); syncSide(); syncChips();
    /* 칩 줄 높이가 바뀌면 캔버스 높이를 다시 맞춘다 */
    if (screen === 'play') relayoutSoon();
  }

  function nextGenerated() {
    var lv = Math.min(2, Math.floor(S.solved / 3));
    var r = D.genRound(lv, level === 1);
    S.rounds.push(r);
    S.roundIdx = S.rounds.length - 1;
    S.round = r;
    S.stepIdx = 0;
    S.sub = { phase: 'run', wrongs: 0, doneT: 0 };
    S.dust = []; S.notes = [];
    beginStep();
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
    if (!S || S.sub.phase === 'done') return;
    S.sub.phase = 'done';
    S.sub.doneT = 0.85;
    S.solved++;
    var stt = S.stageStats;
    stt.total++; stt.correct++; stt.attempts += S.sub.wrongs + 1;
    if (S.sub.wrongs === 0) stt.firstTry++;
    if (run) {
      run.total++; run.correct++; run.attempts += S.sub.wrongs + 1;
      if (S.sub.wrongs === 0) run.firstTry++;
    }
    /* 보스의 균열 — 한 문항을 통과할 때마다 골렘 체력 핍이 하나씩 꺼진다 */
    if (S.boss) {
      S.boss.hp = Math.max(0, S.boss.hp - 1);
      S.boss.hit = 1;
      SFX.play('bossHit');
    }
    syncHud(); syncSide();
  }

  function nextRound() {
    if (mode !== 'campaign') {
      if (mode === 'challenge' && S.solved >= 15) { endRun('win'); return; }
      nextGenerated();
      return;
    }
    var nxt = S.roundIdx + 1;
    if (nxt >= S.rounds.length) { stageClear(); return; }
    startRound(nxt);
  }

  /* ------------------------------------------------------------------ 판정 */
  /* 오답 횟수(attempts)는 스텝이 끝날 때(roundSolved·revealAndAdvance) 한 번만 누적한다.
     여기서도 더하면 한 번 틀린 것이 두 번으로 세어져 정답률·등급이 깎인다. */
  function addMiss(code, title, note, sfx) {
    if (!S) return;
    S.sub.wrongs++;
    if (run) { run.misses[code] = (run.misses[code] || 0) + 1; }
    S.stageStats.misses[code] = (S.stageStats.misses[code] || 0) + 1;
    loseEnergy();
    S.combo = 0;
    S.shake = 0.42;
    S.sag = 0.7;
    S.flash = 0.45; S.flashColor = '#ff8fa3';
    renderFeed('bad', title, note, D.CODES[code] ? D.CODES[code].label : '');
    SFX.play(sfx || 'wrong');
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
    comboPop('햇빛 ×2');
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
        toast('목재 보충 — 2칸');
        renderHearts();
      } else if (mode === 'endless' || mode === 'challenge') {
        runLater(700, function () { endRun('line'); });
      }
    }
  }
  function renderFeed(kind, title, note, code) {
    var f = el.feed;
    if (!f) return;
    f.className = 'feed on' + (kind === 'good' ? ' good' : '');
    /* 피드 문구는 전부 글자로 — 저장·데이터에서 온 문자열에 태그가 섞여도 실행되지 않게 */
    f.innerHTML = '<span class="ft">' + esc(title) + (code ? ' · ' + esc(code) : '') + '</span><span class="fb">' + esc(note) + '</span>';
    clearTimeout(renderFeed._t);
    renderFeed._t = setTimeout(function () { f.className = 'feed'; }, 3600);
  }
  function goodScore(base, n) {
    addScore(base + comboBonus(n));
    S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
    /* 리포트의 '최고 콤보'는 판 전체 기준 — 스테이지마다 새로 0에서 시작하는 S.maxCombo만
       보면 ⑤의 짧은 콤보만 남아 앞 스테이지의 연속 정답이 사라진다 */
    if (run) run.maxCombo = Math.max(run.maxCombo || 0, S.maxCombo);
    if (S.combo >= 3 && S.feverT <= 0) triggerFever();
    S.flash = 0.26; S.flashColor = '#c9f7ff';
    bumpPill();
  }
  function nailIt() {
    if (!S) return;
    S.braces = Math.min(S.bracesTotal, S.braces + 1);
    S.nailT = 1;
    SFX.play('nail');
    A.spark(S, B.x + B.w * (0.1 + 0.8 * S.braces / S.bracesTotal), B.y + B.h * 0.16, 14, '#ffd166');
  }

  /* ------------------------------------------------- 인덱스 선택(공통) */
  function pickOption(i) {
    if (!S || S.phase !== 'run' || !S.step || S.sub.phase !== 'run') return;
    var st = S.step;
    if (S.sel.phase !== 'idle' || S.readyT > 0) return;
    var list = optsOf(st);
    if (i < 0 || i >= list.length) return;
    var o = list[i];
    S.sel.pick = i;
    S.sel.animT = 0;
    var good = !!o.ok;
    if (good) {
      S.sel.phase = 'ok';
      S.sel.anim = 0;
      if (st.type === 'fold') {
        SFX.play('fold');
        sfxLater(380, 'clack');
      } else if (st.type === 'piece') {
        SFX.play('slide');
        sfxLater(420, 'clack');
      } else if (st.type === 'stamp') {
        sfxLater(120, 'stamp');
        sfxLater(460, 'evolve');
      } else {
        SFX.play('seal');
      }
      goodScore(st.type === 'stamp' ? 130 : (st.type === 'piece' ? 120 : 110), 9);
      nailIt();
      var label = stripTags(o.label);
      renderFeed('good', '정답 — ' + label, (st.note || ''), '');
      S.notes.push(st.steps || st.note || '');
      stepLater(st.type === 'stamp' ? 1250 : 900, nextStep);
    } else {
      S.sel.phase = 'bad';
      var code = o.code || st.code || 'time-out';
      addMiss(code, badTitle(st), (st.note || ''));
      stepLater(1100, function () {
        if (S.sub.wrongs >= 2) revealAndAdvance(st);
        else { S.sel.phase = 'idle'; S.sel.pick = -1; S.timeLeft = Math.max(5, S.clock * 0.62); syncChips(); }
      });
    }
    syncHud(); syncSide(); syncChips();
  }

  function badTitle(st) {
    if (st.type === 'fold') return '접힌 각이 맞지 않아요';
    if (st.type === 'piece') return '조각이 끼워지지 않아요';
    if (st.type === 'stamp') return '도장이 맞지 않아요';
    if (st.type === 'compass') return '세 거리가 맞지 않아요';
    if (st.type === 'value') return '값이 맞지 않아요';
    return '판정이 반대예요';
  }

  /* ------------------------------------------------------- 컴퍼스 핀 선택 */
  function pickPin(key) {
    if (!S || S.phase !== 'run' || !S.step || S.step.type !== 'compass' || S.sub.phase !== 'run') return;
    var st = S.step;
    if (S.sel.phase !== 'idle' || S.readyT > 0) return;
    var spots = st.spots || [], picked = null;
    for (var i = 0; i < spots.length; i++) if (spots[i].key === key) picked = spots[i];
    if (!picked) return;
    S.pickPin = key;
    S.sel.pick = key;
    S.sel.animT = 0;
    if (picked.ok) {
      S.sel.phase = 'ok';
      SFX.play('draw');
      sfxLater(520, 'seal');
      goodScore(150, 9);
      nailIt();
      renderFeed('good', '중심을 찾았어요 — ' + stripTags(picked.label), (st.note || ''), '');
      S.notes.push(st.steps || '');
      stepLater(1000, nextStep);
    } else {
      S.sel.phase = 'bad';
      addMiss(st.code || 'circumcenter-position', '세 거리가 맞지 않아요',
        (st.note || '') + (st.steps ? '  ' + st.steps : ''));
      stepLater(1200, function () {
        if (S.sub.wrongs >= 2) revealAndAdvance(st);
        else { S.sel.phase = 'idle'; S.sel.pick = -1; S.pickPin = ''; S.timeLeft = Math.max(6, S.clock * 0.64); syncChips(); }
      });
    }
    syncHud(); syncSide(); syncChips();
  }

  function hintOf(step) {
    if (!step) return '';
    if (step.type === 'compass') {
      var s = null;
      (step.spots || []).forEach(function (p) { if (p.ok) s = p; });
      return (s ? '중심은 ' + s.label + '. ' : '') + (step.steps || '');
    }
    var list = optsOf(step);
    var ok = list[okIdxOf(step)];
    return (ok ? '정답은 ' + stripTags(ok.label) + '. ' : '') + (step.steps || '');
  }

  function revealAndAdvance(step) {
    if (!S || S.sub.phase !== 'run') return;
    S.sub.phase = 'done';
    S.sub.doneT = 1.7;
    var stt = S.stageStats;
    stt.total++; stt.attempts += Math.max(1, S.sub.wrongs);
    if (run) { run.total++; run.attempts += Math.max(1, S.sub.wrongs); }
    if (S.boss) { S.boss.hp = Math.max(0, S.boss.hp - 1); S.boss.hit = 1; }
    /* 정답을 화면에 남긴다 */
    var list = optsOf(step);
    S.sel.pick = okIdxOf(step);
    S.sel.phase = 'ok';
    S.sel.anim = 1; S.sel.foldT = 1; S.sel.morphT = 1;
    if (step.type === 'compass') {
      (step.spots || []).forEach(function (p) { if (p.ok) S.pickPin = p.key; });
    }
    S.notes.push(step.steps || '');
    renderFeed('good', '정답 확인', hintOf(step), '');
    syncHud(); syncSide(); syncChips();
  }

  /* ------------------------------------------------------------------ 업데이트 */
  function update(dt) {
    if (!S || S.paused) return;
    S.t += dt;
    /* 타임어택은 벽시계 기준 — 연출 중에도 줄어든다 */
    var taGrace = false;
    if (mode === 'timeattack' && S.phase === 'run') {
      S.limitT += dt;
      if (S.limitT >= 60) { endRun('time'); return; }
      taGrace = S.limitT < 0;
    }
    if (S.feverT > 0) { S.feverT -= dt; if (S.feverT <= 0) document.body.classList.remove('fever'); }
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 1.7);
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 1.9);
    if (S.nailT > 0) S.nailT = Math.max(0, S.nailT - dt * 1.4);
    if (S.sag > 0) S.sag = Math.max(0, S.sag - dt * 1.5);
    if (S.boss && S.boss.hit > 0) S.boss.hit = Math.max(0, S.boss.hit - dt * 2);
    if (S.sel) {
      S.sel.animT += dt;
      if (S.sel.phase === 'ok') {
        S.sel.anim = Math.min(1, S.sel.anim + dt * 2.2);
        if (S.step && S.step.type === 'fold') S.sel.foldT = Math.min(1, S.sel.foldT + dt * 1.9);
        if (S.step && S.step.type === 'stamp') S.sel.morphT = Math.min(1, S.sel.morphT + dt * 1.4);
      }
    }
    S.dust.forEach(function (p) { p.t += dt; });
    S.dust = S.dust.filter(function (p) { return p.t < p.dur; });

    /* 타임어택 시작 유예(1.55초) — 60초 시계뿐 아니라 첫 문제의 제한 시간도 멈춘다.
       예전에는 준비 시간(0.45초)이 끝나는 유예 1.1초 전부터 첫 문제 시계가 흘러
       첫 문제만 불리했다. 유예 동안에는 준비 시간만 풀린다. */
    if (taGrace) {
      if (S.readyT > 0) S.readyT = Math.max(0, S.readyT - dt);
      return;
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

    if (S.sel.phase !== 'idle') return;
    S.timeLeft -= dt;
    if (S.timeLeft <= 0) { S.timeLeft = 0; timeOut(); }
  }

  function timeOut() {
    var step = S.step;
    if (S.sub.phase !== 'run') return;
    addMiss('time-out', '시간 초과 — 조각이 멈췄어요', hintOf(step), 'timeout');
    S.sel.phase = 'bad';
    stepLater(900, function () { revealAndAdvance(step); });
  }

  /* ------------------------------------------------------------------ 렌더 */
  function qIndex() {
    if (!S) return 1;
    if (mode !== 'campaign') return S.solved + 1;
    var list = stageList();
    var n = 0;
    for (var i = 0; i < S.stageIdx; i++) n += list[i].rounds.length;
    return n + S.roundIdx + 1;
  }

  function render() {
    var w = view.w, h = view.h, t = S ? S.t : 0;
    A.drawBackdrop(ctx, w, h, view.tall, t, { fever: S && S.feverT > 0 });
    if (!S) return;
    ctx.save();
    if (S.shake > 0 && S.sub.phase !== 'done') {
      var m = S.shake * 6;
      ctx.translate(Math.sin(t * 70) * m, Math.cos(t * 63) * m * 0.6);
    }
    A.drawBoard(ctx, B, {});
    var L = A.layout(B, view.tall, S.step ? S.step.type : 'fold');
    A.deckHeader(ctx, B, 'GEOMETRY WORKSHOP · UNIT 6', mode === 'timeattack'
      ? Math.ceil(Math.max(0, Math.min(60, 60 - S.limitT))) + 's' : Math.ceil(Math.max(0, S.timeLeft)) + 's');

    A.drawShelter(ctx, L.shelter, {
      braces: S.braces, total: S.bracesTotal, t: t, hit: S.nailT, sag: S.sag,
      golem: S.boss ? { hp: S.boss.hp, max: S.boss.max, hit: S.boss.hit } : null
    });

    if (!S.round || !S.step) { ctx.restore(); return; }
    A.drawProblemCard(ctx, L.prob, S.round.q, { tag: 'Q' + qIndex() + (mode === 'campaign' ? '/' + stageTotal() : '') });

    A.drawBlueprint(ctx, L.fig, t);
    var st = S.step;
    var state = {
      t: t, phase: S.sel.phase, pick: S.sel.pick, pickPin: S.pickPin,
      anim: S.sel.anim, animT: S.sel.animT, foldT: S.sel.foldT, morphT: S.sel.morphT,
      focus: S.keyIdx
    };
    S.optBoxes = []; S.pins = [];
    if (st.type === 'fold') {
      A.drawFold(ctx, L.fig, st, state);
    } else if (st.type === 'verdict' || st.type === 'value') {
      if (st.visual === 'iso-bisector') { state.showAll = true; A.drawFold(ctx, L.fig, { tri: st.tri || { apex: 40, base: 70 }, given: 'apex' }, state); }
      else if (st.visual === 'incent-bisectors' || st.visual === 'incent-inside') {
        /* 판단 카드 문항 — state.pick은 카드 인덱스(0·1…)라 그대로 넘기면 drawCompass가
           그 숫자를 못 key로 보고 centroid에 내접원·I를 그렸다. 맞힌 뒤에는 내심('incent')에만
           원과 I를 그리게 고쳐 넘긴다. */
        var cstate = {};
        Object.keys(state).forEach(function (k) { cstate[k] = state[k]; });
        cstate.pick = S.sel.phase === 'ok' ? 'incent' : '';
        A.drawCompass(ctx, L.fig, { tri: 'acute', center: 'incent', spots: [] }, cstate);
      } else if (st.type === 'value') {
        A.drawValueVisual(ctx, L.fig, st, state);
      } else {
        A.drawValueVisual(ctx, L.fig, st, state);
      }
      if (st.type === 'verdict' && st.visual === 'iso-bisector') {
        /* 접힌 밑각을 함께 보여 준다 */
      }
    } else if (st.type === 'piece') {
      A.drawPiece(ctx, L.fig, st, state);
    } else if (st.type === 'compass') {
      S.pins = A.drawCompass(ctx, L.fig, st, state) || [];
    } else if (st.type === 'stamp') {
      A.drawStamp(ctx, L.fig, st, state);
    }

    /* 선택 카드 */
    var list = optsOf(st);
    if (st.type === 'compass') {
      /* 핀 라벨을 카드 대신 사용 — 아래쪽에 안내 */
      A.drawNotes(ctx, L.notes, S.notes.length ? S.notes.slice(-2) : ['못을 탭하면 그 점에서 원이 그려집니다'], { t: t });
    } else if (list.length) {
      S.optBoxes = A.drawOptions(ctx, L.tool, list, state) || [];
      A.drawNotes(ctx, L.notes, S.notes.length ? S.notes.slice(-2) : ['카드를 탭하거나 키보드 1~' + list.length], { t: t });
    } else {
      A.drawNotes(ctx, L.notes, S.notes, { t: t });
    }

    S.hit = S.optBoxes.concat(S.pins);
    A.drawDust(ctx, S.dust, t);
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
    syncClockText();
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
  /* HUD 시계 글자 — 스테이지가 시작될 때 바로 맞춘다(초기 HTML '16'이 잠깐 보이던 깜빡임 방지).
     타임어택은 시작 유예 동안 60초로 고정하고 60 아래로만 내려가게 한다. */
  function syncClockText() {
    if (!S || !el.hud_time) return;
    if (mode === 'timeattack') {
      var left = Math.max(0, Math.min(60, 60 - S.limitT));
      el.hud_time.textContent = Math.ceil(left) + '초';
      el.hud_time.classList.toggle('hot', left < 11);
    } else {
      el.hud_time.textContent = Math.ceil(Math.max(0, S.timeLeft)) + '초';
      el.hud_time.classList.toggle('hot', S.timeLeft < 3.2);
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

  function syncSide() {
    if (!el.side_guide_stage || !S) return;
    var st = curStage();
    el.side_guide_stage.textContent = (mode === 'campaign' ? st.badge + ' ' + st.name : stageName());
    var round = S.round;
    el.side_guide.innerHTML =
      '<div class="pk-kv"><span>문항</span><b>' + (mode === 'campaign' ? (S.roundIdx + 1) + '/' + S.totalRounds : S.solved + 1) + '</b></div>' +
      '<div class="pk-kv"><span>조각</span><b>' + (S.stepIdx + 1) + '/' + (round ? round.steps.length : 1) + '</b></div>';
    /* R8: 사이드 패널도 리포트·클리어 카드와 같은 판(run) 전체 기준 — 이번 스테이지만의 값이면
       앞 스테이지에서 틀린 뒤 다음 스테이지에서 100%로 보이는 등 서로 어긋났다(정답률·최고 콤보 모두) */
    var acc0 = (run && run.attempts) ? Math.round(run.correct / run.attempts * 100) : 100;
    var prog = '';
    stageList().forEach(function (s, i) {
      var cls = '';
      if (mode === 'campaign') cls = i < S.stageIdx ? 'done' : (i === S.stageIdx ? 'on' : '');
      else cls = (S.solved / 3 > i) ? 'done' : '';
      prog += '<i class="' + cls + '"></i>';
    });
    el.side_progress.innerHTML = '<div class="pk-dots">' + prog + '</div>' +
      '<div class="pk-prog-top"><b>' + (mode === 'campaign' ? S.solved + '/' + S.totalRounds : S.solved) + '</b><span>박은 버팀대</span></div>' +
      '<div class="pk-stat"><span>다리 진척</span><b>' + S.braces + '/' + S.bracesTotal + '</b></div>';
    el.side_run.innerHTML =
      '<div class="pk-stat"><span>점수</span><b>' + S.score + '</b></div>' +
      '<div class="pk-stat"><span>정답률</span><b>' + acc0 + '%</b></div>' +
      '<div class="pk-stat"><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
      '<div class="pk-stat"><span>목재</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
    el.side_concept.innerHTML =
      '<div class="pk-f"><b>' + roundConcept() + '</b></div>' +
      '<div class="pk-f"><b>이번 작업 · ' + esc(round ? round.q : '') + '</b></div>';
    var codes = Object.keys(S.stageStats.misses).map(function (k) { return { k: k, c: S.stageStats.misses[k] }; })
      .sort(function (a, b) { return b.c - a.c; }).slice(0, 3);
    el.side_codes.innerHTML = codes.length
      ? codes.map(function (x) {
        var c = D.CODES[x.k] || { label: x.k };
        return '<div class="pk-f"><b>' + esc(c.label) + '</b><em>' + x.c + '회</em></div>';
      }).join('')
      : '<div class="pk-f"><b>아직 없음</b><em>다리가 곧아요</em></div>';
  }

  /* ------------------------------------------------------------------ 칩
     아래 칩은 캔버스 카드의 보조 탭 대상 — 모바일에서 한 줄에 들어가도록
     '마름모 — 네 변이 모두 같다' 같은 설명 꼬리는 빼고 이름만 보인다.
     ('합동 — RHA'·'합동 — RHS'처럼 앞머리가 겹치는 보기는 줄이지 않는다.) */
  function chipShort(label) {
    return String(label || '')
      .replace('세 각의 이등분선 교점', '이등분선 교점')
      .replace('삼각형 안쪽 중심', '안쪽 중심')
      .replace('삼각형 안쪽 점', '안쪽 점')
      .replace('삼각형 바깥 아래', '바깥 아래')
      .replace('가장 긴 변 위', '긴 변 위')
      .replace('빗변의 중점', '빗변 중점');
  }
  function syncChips() {
    if (!el.chips || !S) return;
    var st = S.step;
    var html = '', cls = 'chips';
    if (!st) html = '';
    else if (st.type === 'compass') {
      var spots = st.spots || [];
      cls = 'chips on' + (spots.length >= 3 ? ' three' : '');
      html = spots.map(function (p, i) {
        return '<button class="chip" data-act="pin:' + esc(p.key) + '" type="button"><b>' + (i + 1) + '</b><span>' + esc(chipShort(p.label)) + '</span></button>';
      }).join('');
    } else {
      var list = optsOf(st);
      cls = 'chips on' + (list.length >= 3 ? ' three' : '');
      var full = list.map(function (o) { return stripTags(o.label); });
      var heads = full.map(function (s) { var k = s.indexOf(' — '); return k > -1 ? s.slice(0, k) : s; });
      var headN = {};
      heads.forEach(function (h) { headN[h] = (headN[h] || 0) + 1; });
      html = list.map(function (o, i) {
        var lab = (full[i].indexOf(' — ') > -1 && headN[heads[i]] === 1) ? heads[i] : full[i];
        return '<button class="chip" data-act="opt:' + i + '" type="button"><b>' + (i + 1) + '</b><span>' + esc(lab) + '</span></button>';
      }).join('');
    }
    var sig = st ? st.type + '|' + (st.opts ? st.opts.length : '') + '|' + (st.cards ? st.cards.length : '') + '|' + (st.spots ? st.spots.length : '') : '';
    if (sig !== S.chipsSig) {
      S.chipsSig = sig;
      el.chips.className = cls;
      el.chips.innerHTML = html;
    }
    /* 선택 상태 반영 */
    var kids = el.chips.children;
    for (var i = 0; i < kids.length; i++) {
      kids[i].classList.remove('ok', 'bad', 'focus');
      if (i === S.keyIdx) kids[i].classList.add('focus');
    }
    if (S.sel.phase !== 'idle') {
      var idx = st.type === 'compass'
        ? (st.spots || []).map(function (p) { return p.key; }).indexOf(S.pickPin)
        : S.sel.pick;
      if (kids[idx]) kids[idx].classList.add(S.sel.phase === 'ok' ? 'ok' : 'bad');
      el.chips.classList.add('done');
    } else {
      el.chips.classList.remove('done');
    }
  }

  function chipAct(act) {
    if (!S || S.paused || S.phase !== 'run' || S.sub.phase !== 'run' || S.readyT > 0) return;
    SFX.unlock();
    if (!S.step) return;
    if (act.indexOf('opt:') === 0) { pickOption(parseInt(act.slice(4), 10)); return; }
    if (act.indexOf('pin:') === 0) { pickPin(act.slice(4)); return; }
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
    SFX.play(S.boss ? 'bossDown' : 'clear');
    if (S.boss) { S.boss.hp = 0; S.boss.hit = 1; }
    S.score += 180 + Math.max(0, S.energy) * 25;
    run.stages.push({
      badge: curStage().badge, name: curStage().name,
      firstTry: S.stageStats.firstTry, total: S.stageStats.total,
      attempts: S.stageStats.attempts, correct: S.stageStats.correct
    });
    run.solvedBefore = Math.min(stageTotal(), S.braces);
    var lk = lvKey();
    save.stageLv[lk] = Math.max(save.stageLv[lk] || 0, S.stageIdx + 1);
    /* R8: 클리어 화면·사이드 패널과 이어지는 리포트가 모두 같은 판 전체(run) 기준 정답률을 쓴다 */
    var acc = run.attempts ? runAcc() : accNow();
    /* R8: 지금까지의 누적 걸린 시간을 단계별로 남기고, 클리어 화면 체류 시간은 빼고 여기서 멈춘다 */
    run.elapsedMs = Math.round(Math.min(ELAPSED_CAP, elapsed()));
    save.elapsedLv[lk] = run.elapsedMs;
    if (S.stageIdx + 1 >= stageList().length) { save.clearedLv[lk] = true; run.cleared = true; writeFinalBest(); }
    var sb = save.stageBestLv[lk] || (save.stageBestLv[lk] = {});
    var prev = sb[S.stageIdx];
    if (!prev || S.score > prev.score) sb[S.stageIdx] = { score: S.score, grade: gradeOf(acc, S.score) };
    /* 스테이지 클리어 화면에서도 그때까지 틀린 오개념을 저장한다 — 전에는 리포트를 열거나
       완주해야만 저장해서, 클리어 화면의 '아케이드 홈'으로 나가거나 창을 닫으면
       오개념이 통째로 사라졌다 */
    flushMisses();
    writeSave();
    var last = S.stageIdx + 1 >= stageList().length;
    run.carry = S.score;
    el.clear_badge.textContent = last ? '★' : curStage().badge;
    el.clear_title.textContent = last ? '6단원 클리어 — 다리 완성!' : '스테이지 클리어';
    el.clear_conc.innerHTML = last
      ? '다섯 스테이지를 모두 통과했어요. <b>이등변삼각형</b>부터 <b>직각삼각형 합동</b>, <b>외심·내심</b>, <b>사각형 진화</b>까지 손으로 확인했습니다.'
      : '성질 <b>' + S.solved + '개</b>를 확인하고 버팀대를 박았어요.<br><span style="font-size:12.5px;color:#7d8da6">방금 확인한 개념 — ' + esc(stripTags(curStage().concept)) + '</span>';
    el.clear_rows.innerHTML =
      '<div><span>점수</span><b>' + S.score + '</b></div>' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '<em>%</em></b></div>' +
      '<div><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
      '<div><span>버팀대</span><b>' + S.braces + '<em>/' + S.bracesTotal + '</em></b></div>';
    el.btn_clear_next.textContent = last ? '수업 리포트 →' : '다음 스테이지 →';
    el.btn_clear_next.dataset.last = last ? '1' : '0';
    el.btn_clear_report.style.display = last ? 'none' : '';
    show('clear');
  }

  function endRun(reason) {
    if (!S || S.phase === 'clear') return;
    /* 목재 소진 예약(700ms)이 일시정지 중에 닿더라도 멈춘 판 위로 리포트가 뜨며 일시정지 창이
       남지 않도록 먼저 닫는다 */
    if (S.paused) closePause(true);
    /* 판이 끝난 순간 아직 정산 전인 문항을 마무리한다.
       · 정답을 골라 점수는 올랐는데 다음 스텝으로 넘어가기 전(sel.phase 'ok')이면 정답으로 센다 —
         타임어택 60초가 그 순간에 끝나면 점수는 들어갔는데 정답률 분모·분자에서 빠졌다.
       · 오답·시간 초과를 겪어(sel.phase 'bad' 또는 wrongs>0) 아직 정산 전이면 그 문항을
         시도에 넣는다 — 전에는 목재 소진('line')만 셈해서, 60초 종료 순간 오답 문항이
         오개념에는 남는데 정답률 분모에서 빠졌다. 한 번도 시도하지 않은 문항(wrongs 0·idle)은 세지 않는다. */
    if (S.sub.phase === 'run' && S.step && (reason === 'line' || reason === 'time')) {
      if (S.sel.phase === 'ok') {
        var cN = Math.max(1, S.sub.wrongs + 1);
        S.stageStats.total++; S.stageStats.correct++; S.stageStats.attempts += cN;
        if (S.sub.wrongs === 0) S.stageStats.firstTry++;
        run.total++; run.correct++; run.attempts += cN;
        if (S.sub.wrongs === 0) run.firstTry++;
        S.sub.phase = 'done';
      } else if (reason === 'line' || S.sel.phase === 'bad' || S.sub.wrongs > 0) {
        var failN = Math.max(1, S.sub.wrongs || 1);
        S.stageStats.total++; S.stageStats.attempts += failN;
        run.total++; run.attempts += failN;
        S.sub.phase = 'done';
      }
    }
    S.phase = 'clear';
    if (reason === 'win') run.win = true;
    SFX.play(reason === 'line' ? 'hurt' : 'clear');
    run.stages.push({
      badge: stageBadge(), name: stageName(),
      firstTry: S.stageStats.firstTry, total: Math.max(1, S.stageStats.total),
      attempts: S.stageStats.attempts, correct: S.stageStats.correct
    });
    run.elapsedMs = mode === 'timeattack' ? S.limitT * 1000 : elapsed();
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S.score);
    if (mode === 'timeattack') {
      /* 동점은 신기록이 아니다 — 점수가 엄격히 높을 때만 기록을 갈아 끼운다.
         (종전에는 solved가 높기만 해도 덮어써, 낮은 점수·낮은 등급이 남는 일이 있었다) */
      /* R9: 기록이 아직 없으면 0점으로 끝난 판도 첫 기록으로 남긴다(0점에는 등급 없음) */
      var prevTa = own(save.ta, 'score') ? save.ta.score : -1;
      if (prevTa < 0 || S.score > prevTa) {
        save.ta = S.score > 0
          ? { score: S.score, grade: grade, accuracy: acc, solved: Math.max(S.solved, save.ta.solved || 0) }
          : { score: 0, accuracy: acc, solved: S.solved };
        run.newRecord = S.score > 0;
      }
    } else if (mode === 'endless') {
      var prevEn = own(save.endless, 'score') ? save.endless.score : -1;
      if (prevEn < 0 || S.score > prevEn) {
        save.endless = { score: S.score, solved: Math.max(S.solved, save.endless.solved || 0) };
        run.newRecord = S.score > 0;
      }
    } else if (mode === 'challenge') {
      if (S.solved > (save.challenge.solved || 0) || S.score > (save.challenge.score || 0)) {
        save.challenge = {
          score: Math.max(S.score, save.challenge.score || 0),
          solved: Math.max(S.solved, save.challenge.solved || 0)
        };
        run.newRecord = (S.solved > 0 || S.score > 0);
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
      var cb = curBest();
      if (run.mode === 'campaign' && score > (cb.score || 0)) {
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

  /* 오개념 집계 — 아직 세이브에 넣지 않은 몫(run.missMark 기준)만 더한다.
     스테이지 클리어·리포트 때만 저장하면, 판 도중 일시정지→나가기나 무한·챌린지·
     타임어택의 '처음부터 다시'로 판을 버리거나 창을 닫을 때 그때까지 틀린 오개념이 사라졌다.
     나갈 때·다시 시작할 때·pagehide에서도 불러 주고, 바뀐 것이 있을 때만 저장한다(이중 집계 없음). */
  function flushMisses() {
    if (!run) return false;
    run.missMark = run.missMark || {};
    var changed = false;
    Object.keys(run.misses || {}).forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(D.CODES, k)) return;
      var d = run.misses[k] - (run.missMark[k] || 0);
      if (d > 0) { save.misses[k] = (save.misses[k] || 0) + d; changed = true; }
      run.missMark[k] = run.misses[k];
    });
    if (changed) writeSave();
    return changed;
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
    var clearedLabel = run.cleared ? '⑤ 보스 · 사각형 진화까지'
      : (run.mode !== 'campaign'
        ? (run.mode === 'timeattack' ? '⏱ 60초 타임어택' : (run.mode === 'endless' ? '∞ 무한 공방' : (run.win ? '★ 챌린지 · 15문항 돌파' : '★ 챌린지 작도')))
        : (lastRow ? lastRow.badge + ' ' + lastRow.name + '까지' : '기록 없음'));
    /* 지도교사 한 줄은 미리 esc하지 않는다 — 공용 리포트 모듈(ArcadeReport의 rich 정제)이
       본문 전체를 한 번 이스케이프한 뒤 <b>·<em>·<small>만 되살린다. 여기서 esc까지 하면
       라벨·노트의 기호가 &quot; → &amp;quot;처럼 두 번 이스케이프된다(c37b9b5 정제 회귀).
       또 한 문제도 맞히지 못한 판(타임어택 0점·챌린지 첫 실수·무한 공방 목재 소진)은
       시간 초과 오개념 하나를 지목하기 전에 판을 통째로 못 풀었다고 먼저 짚는다. */
    var teacher;
    var midCampaign = (run.mode === 'campaign' && !run.cleared);   /* 5스테이지 완주 전 중간 리포트 */
    if (!run.attempts || run.correct === 0) {
      teacher = '이번 판에는 성질을 하나도 맞히지 못했어요. <b>두 밑각이 같다</b>부터 다시 짚어 주세요.';
    } else if (misses.length && misses[0].code === 'time-out') {
      teacher = '시간 초과가 가장 많았어요. <b>조각을 보는 첫 단서</b>를 바로 찾게 해 주세요.';
    } else if (misses.length) {
      /* 라벨이 '…앎'·'…모름'으로 끝나 '앎 하나만'처럼 조사가 겹쳐 읽히던 것 →
         모든 라벨에 자연스러운 '…오개념이 가장 많이 나왔어요'로 */
      teacher = '오늘은 <b>' + misses[0].label + '</b> 오개념이 가장 많이 나왔어요. ' + ((D.CODES[misses[0].code] || {}).note || '');
    } else if (midCampaign) {
      teacher = '지금까지 모든 성질을 한 번에 확인했어요. 다음 스테이지에서도 <b>외심은 밖, 내심은 안</b>을 스스로 말해 보게 하세요.';
    } else {
      teacher = '모든 성질을 한 번에 확인했어요. <b>외심은 밖, 내심은 안</b>을 학생이 직접 설명하게 해 보세요.';
    }
    /* 최고 콤보는 이 판 전체 기준 — 스테이지마다 새로 0에서 시작하는 마지막 스테이지의 S.maxCombo만
       보면 보스에서 한 번 틀렸을 때 앞 스테이지의 3연속 같은 판 최고 기록이 사라진다 */
    var runCombo = Math.max((run && run.maxCombo) || 0, S ? S.maxCombo : 0);
    /* '스테이지 선택' 버튼은 실제로 타이틀로 간다 — 비캠페인 리포트에서는 '타이틀로'로 적는다 */
    if (el.btn_report_stage) el.btn_report_stage.textContent = run.mode === 'campaign' ? '스테이지 선택' : '타이틀로';
    window.ArcadeReport.mount(el.report_mount, {
      title: run.mode === 'campaign' ? (run.cleared ? '수업 마무리 리포트' : '수업 중간 리포트')
        : (run.mode === 'timeattack' ? '60초 타임어택 리포트' : (run.mode === 'endless' ? '무한 공방 리포트' : '챌린지 리포트')),
      unitLabel: '중2 6단원 · 삼각형과 사각형의 성질',
      modeLabel: (run.mode === 'campaign' ? '수업 모드' : (run.mode === 'timeattack' ? '타임어택' : (run.mode === 'endless' ? '무한 공방' : '챌린지')))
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
        { label: '박은 버팀대', value: run.correct + '개' },
        { label: '최고 콤보', value: runCombo + '연속' },
        { label: '남은 목재', value: (S && mode !== 'timeattack' ? S.energy + '/' + S.maxEnergy : '—') }
      ]
    });
    var score = S ? S.score : 0;
    var modeBest = bestOf(run.mode);
    var isNew = !!run.newRecord && score > 0;   /* 동점은 신기록이 아니다 */
    var bestShown = Math.max(modeBest, score);
    /* R9: 0점 완주도 타임어택·무한은 첫 기록으로 남는다(own 'score' 키 존재) — 기록 유무를 따로 본다.
       기록이 정말 없는 판(챌린지 첫 실수)만 '아직 기록 없음'으로 보여 준다 */
    var hasRec = run.mode === 'campaign' ? (curBest().score || 0) > 0
      : run.mode === 'timeattack' ? own(save.ta, 'score')
        : run.mode === 'endless' ? own(save.endless, 'score')
          : ((save.challenge && (save.challenge.solved || 0) > 0) || (save.challenge && (save.challenge.score || 0) > 0));
    /* 캠페인은 5스테이지를 다 돌아야 최고 기록(bestLv)으로 저장된다 — 스테이지 중간 리포트에서는
       아직 저장되지 않은 부분 점수를 '이 모드 최고'라고 부르지 않는다(타이틀·기록실에는 기록이 없다) */
    var certBest = midCampaign
      ? (score > 0 ? '이번 판 ' + score + '점 · 5스테이지를 완주하면 최고 기록으로 저장돼요' : '아직 이 모드 기록이 없어요')
      : ((hasRec || score > 0) ? '이 모드 최고 ' + bestShown + '점' : '아직 이 모드 기록이 없어요');
    var modeName = run.mode === 'timeattack' ? '타임어택' : (run.mode === 'endless' ? '무한 공방' : '챌린지');
    el.report_cert.innerHTML =
      '<div class="cert">' +
      (isNew ? '<span class="cert-new">NEW BEST</span>' : '') +
      '<div class="cert-top"><span>PICKLE ARCADE · G2 UNIT 6</span><span>기하 성질 쉘터</span></div>' +
      '<div class="cert-grade" data-grade="' + grade + '">' + grade + '</div>' +
      '<div class="cert-score">' + score + '<span>점</span></div>' +
      '<div class="cert-rows">' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '%</b></div>' +
      '<div><span>첫 시도 정답</span><b>' + run.firstTry + '/' + run.total + '</b></div>' +
      '<div><span>최고 콤보</span><b>' + runCombo + '</b></div>' +
      '</div>' +
      '<div class="cert-foot">' + new Date().toLocaleDateString('ko-KR') + ' · 이 기기에만 저장됨</div>' +
      '<div class="cert-best">' + certBest + '</div>' +
      '</div>';
    el.record_ribbon.classList.toggle('on', !!isNew);
    if (run.mode === 'campaign') {
      if (midCampaign) {
        el.report_best.textContent = levelInfo().name + ' 진행 ' + progStage() + '/' + stageList().length + ' · '
          + (curBest().score ? levelInfo().name + ' 수업 최고 ' + curBest().score + '점 · ' + (curBest().grade || '-') + '등급' : '5스테이지를 완주하면 수업 최고 기록이 저장돼요');
      } else {
        el.report_best.textContent = levelInfo().name + ' 수업 최고 ' + bestShown + '점 · ' + (curBest().grade || grade) + '등급 · ' + levelInfo().name + ' 진행 ' + progStage() + '/' + stageList().length;
      }
    } else if (!hasRec && score <= 0) {
      el.report_best.textContent = modeName + ' 아직 기록이 없어요 — 한 문제라도 맞히면 기록돼요.';
    } else {
      el.report_best.textContent = modeName + ' 최고 ' + bestShown + '점 · 진행 ' + progStage() + '/' + stageList().length
        + (curBest().score ? ' · 수업 모드 최고 ' + curBest().score + '점' : '');
    }
  }

  /* ---------------------------------------------------------------- 난이도 선택
     타이틀의 1단계(쉬움)/2단계(도전) — 잠금 없이 둘 다 바로 고른다(중2 다른 단원과 같은 UX).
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
    var cb = curBest();
    if (cb.score) parts.push(levelInfo().name + ' 최고 <b>' + cb.score + '점</b> · ' + esc(cb.grade || '-') + '등급');
    if (progStage() > 0) parts.push('진행 <b>' + progStage() + '/' + stageList().length + '</b>' + (progCleared() ? ' (완주)' : ''));
    if (save.ta && own(save.ta, 'score')) parts.push('타임어택 <b>' + save.ta.score + '점</b>');
    if (save.endless && own(save.endless, 'score')) parts.push('무한 <b>' + save.endless.score + '점</b>');
    if (save.challenge && save.challenge.solved) parts.push('챌린지 <b>' + save.challenge.solved + '문항</b>');
    el.title_best.innerHTML = parts.length ? parts.join(' · ') : '아직 기록이 없어요 — 첫 버팀대를 박아 보세요.';
    /* 완주한 뒤에는 이어할 스테이지가 없으므로 '이어하기'를 내린다(둘 다 첫 스테이지로 열림).
       진행이 끝(5/5)인데 완주 표시(clearedLv)만 없는 저장값도 마찬가지 — 눌러도 startIdx()가
       0이라 1/5 처음부터 열렸다 */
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
    el.intro_rounds.textContent = levelInfo().name + '(' + levelInfo().tag + ') · 문항 ' + st.rounds.length + ' · 약 ' + st.minutes;
    el.btn_intro_go.dataset.idx = String(idx);
    show('intro');
  }

  /* ---------------------------------------------------------------- 기록실 */
  function openRecords() {
    var m = save.misses || {};
    var top = Object.keys(m).sort(function (a, b) { return m[b] - m[a]; }).slice(0, 3);
    var sbNow = curStageBest();
    var cb = curBest(), ob = otherBest();
    var otherLv = levelInfo().id === 1 ? D.levelInfo(2) : D.levelInfo(1);
    var otherLine = ob && ob.score ? ('<p class="rec-other">' + otherLv.name + ' 최고 ' + ob.score + '점 · ' + esc(ob.grade || '-') + '등급</p>') : '';
    var stageBars = stageList().map(function (st, i) {
      var b = sbNow[i];
      var r = b ? clamp((b.score || 0) / 2600, 0, 1) : 0;
      var cls = r >= 0.8 ? 'fill' : (r >= 0.55 ? 'fill mid' : 'fill low');
      return '<div class="rec-bar"><span class="nm">' + st.badge + ' ' + esc(st.short || st.name) + '</span>' +
        '<span class="track"><span class="' + cls + '" style="width:' + Math.round(r * 100) + '%"></span></span>' +
        '<span class="v">' + (b ? b.score + '점' : '—') + '</span></div>';
    }).join('');
    el.records_mount.innerHTML =
      '<div class="rec-grid">' +
      '<div class="rec-card"><h4>🎓 수업 모드 최고 · ' + levelInfo().name + '</h4><div class="big"><b>' + (cb.score || 0) + '</b><span>점</span>' +
      '<span class="grade">' + esc(cb.grade || '-') + '</span></div>' +
      '<p>정답률 ' + (cb.accuracy ? Math.round(cb.accuracy * 100) : 0) + '% · 진행 ' + progStage() + '/' + stageList().length + (progCleared() ? ' (완주)' : '') + '</p>' + otherLine + '</div>' +
      '<div class="rec-card"><h4>⏱ 60초 타임어택</h4><div class="big"><b>' + (save.ta.score || 0) + '</b><span>점</span>' +
      '<span class="grade">' + esc(save.ta.grade || '-') + '</span></div>' +
      '<p>성질 ' + (save.ta.solved || 0) + '개 확인</p></div>' +
      '<div class="rec-card"><h4>∞ 무한 공방</h4><div class="big"><b>' + (save.endless.score || 0) + '</b><span>점</span></div>' +
      '<p>성질 ' + (save.endless.solved || 0) + '개 확인</p></div>' +
      '<div class="rec-card"><h4>★ 챌린지</h4><div class="big"><b>' + (save.challenge.solved || 0) + '</b><span>문항</span></div>' +
      '<p>최고 ' + (save.challenge.score || 0) + '점 · 실수 1회면 종료</p></div>' +
      '<div class="rec-card rec-wide"><h4>🚩 스테이지별 최고 · ' + levelInfo().name + '</h4><div class="rec-bars">' + stageBars + '</div></div>' +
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

  /* 도움말을 열 때 포커스가 있던 버튼을 기억해 두고, 닫을 때 그 버튼으로 되돌린다 —
     키보드·스크린리더 사용자가 닫힘 뒤 문서 맨 앞(body)으로 튕기지 않게.
     보이지 않게 된 버튼(화면 전환 등)으로는 돌리지 않는다.
     (일시정지는 되돌리지 않는다 — 플레이 중 Enter/Space는 게임 입력이라 HUD 버튼으로 포커스를
      되돌리면 준비 시간(readyT)에 Space가 그 버튼을 눌러 일시정지가 다시 열린다) */
  var helpOpener = null;
  function openerOf() {
    var ae = document.activeElement;
    return (ae && ae !== document.body && ae !== document.documentElement) ? ae : null;
  }
  function restoreFocus(node) {
    try {
      if (!node || !node.focus || !document.contains(node)) return false;
      if (node.getClientRects && !node.getClientRects().length) return false;
      node.focus({ preventScroll: true });
      return true;
    } catch (e) { return false; }
  }

  /* ------------------------------------------------------------------ 일시정지 */
  function openPause() {
    if (screen !== 'play' || !S || S.phase !== 'run' || S.paused) return;
    S.paused = true;
    run.pauseStart = now();
    el.pause.classList.add('on');
    syncModalInert();
    if (el.btn_resume && el.btn_resume.focus) { try { el.btn_resume.focus({ preventScroll: true }); } catch (e1) { /* 구형 브라우저 */ } }
    el.pause_stage.textContent = stageBadge() + ' ' + stageName();
    el.pause_score.textContent = S.score + '점';
    el.pause_rows.innerHTML =
      '<div><span>정답률</span><b>' + Math.round((run && run.attempts ? run.correct / run.attempts : 1) * 100) + '%</b></div>' +
      '<div><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
      '<div><span>목재</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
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
    /* 일시정지 창 안에 있던 포커스가 사라진 버튼에 남아 엉뚱한 곳이 눌리지 않게 내려놓는다.
       플레이 HUD 버튼으로 되돌리지도 않는다 — 준비 시간에 Enter/Space가 그 버튼을 누른다 */
    try { if (document.activeElement && el.pause.contains(document.activeElement)) document.activeElement.blur(); } catch (e) {}
    lastTs = 0;
    /* 일시정지 중에 미뤄 둔 전환(정답 뒤 다음 스텝·오답 풀기·타임아웃 등)을 재개하자마자 실행.
       다시 시작·나가기 때는 버린다(noFlush). */
    var q = S._defer;
    S._defer = null;
    if (q && !noFlush) q.forEach(function (f) { f(); });
  }

  /* 모달(도움말·일시정지)이 열려 있는 동안 배경을 inert로 잠근다 — 포인터·Tab·
     스크린리더가 뒤 화면으로 새지 않게. 도움말은 .app 밖(형제)이라 .app을 잠그고,
     일시정지는 .app 안(play 화면)에 있어 형제인 .play-shell만 잠근다.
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

  /* ------------------------------------------------------------------ 모달 포커스
     모달(도움말·일시정지)이 떠 있을 때 Tab 포커스가 그 안에서만 돌게 한다.
     예전에는 Tab이 뒤 화면의 난이도 칩·출발·HUD 버튼·보드 칩으로 빠져나가
     · 일시정지 중 포커스된 칩·버튼이 보이지 않는 곳에서 눌리거나 Enter가 엉뚱한 동작을 하고,
     · 도움말이 열린 타이틀 화면에서 Tab이 뒤의 '출발'·모드 카드로 빠져 포커스가 가려졌다. */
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
  function openHelp() {
    if (!el.help) return;
    helpOpener = openerOf();
    el.help.classList.add('on');
    syncModalInert();
    try { if (el.btn_help_close) el.btn_help_close.focus({ preventScroll: true }); } catch (e) {}
  }
  function closeHelp() {
    if (!el.help) return;
    el.help.classList.remove('on');
    syncModalInert();   /* inert를 먼저 풀어야 아래 포커스 복귀가 배경 버튼에 먹는다 */
    try { if (document.activeElement && el.help.contains(document.activeElement)) document.activeElement.blur(); } catch (e) {}
    var back = helpOpener; helpOpener = null;
    restoreFocus(back);
  }

  function restartStage() {
    if (!S) return;
    /* 타임어택·무한·챌린지 '처음부터 다시' — 버린 판에서 틀린 오개념은 기록실에 남긴다.
       캠페인 '이 스테이지 다시'는 아래에서 이번 스테이지 몫을 되돌린다. */
    if (mode !== 'campaign') flushMisses();
    /* 타임어택·무한·챌린지는 스테이지가 하나뿐이라 다시 시작 = 새 판(기록·시계까지 초기화) */
    if (mode !== 'campaign') {
      var m0 = mode;
      closePause(true);
      el.feed.className = 'feed';
      newRun(m0, 0);
      return;
    }
    var stt = S.stageStats;
    if (run) {
      run.attempts = Math.max(0, run.attempts - stt.attempts);
      run.correct = Math.max(0, run.correct - stt.correct);
      run.firstTry = Math.max(0, run.firstTry - stt.firstTry);
      run.total = Math.max(0, run.total - stt.total);
      Object.keys(stt.misses).forEach(function (k) {
        run.misses[k] = (run.misses[k] || 0) - stt.misses[k];
        if (run.misses[k] <= 0) delete run.misses[k];
      });
      run.solvedBefore = Math.max(0, S.braces - S.solved);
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

  function exitToTitle() {
    /* 일시정지→나가기로 판을 버려도 그때까지 틀린 오개념은 기록실에 남긴다 */
    if (run) flushMisses();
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
    if (e.button !== undefined && e.button !== null && e.button !== 0) return;
    /* 문제가 바뀌고 준비되는 0.45초(S.readyT) 동안은 탭도 받지 않는다 — 키보드(아래 keydown)와
       같은 기준. 연타로 새 문제의 카드가 읽기도 전에 골라지던 것 막음 */
    if (screen !== 'play' || !S || S.paused || S.phase !== 'run' || S.sub.phase !== 'run' || S.readyT > 0) return;
    SFX.unlock();
    var p = canvasPoint(e);
    var h = hitAt(p.x, p.y);
    if (!h || !S.step) return;
    if (h.id === 'opt') pickOption(h.i);
    else if (h.id === 'pin') pickPin(h.key);
  }
  function pointerMove(e) {
    if (screen !== 'play' || !S || S.paused) return;
    var p = canvasPoint(e);
    var h = hitAt(p.x, p.y);
    if (el.wrap) el.wrap.style.cursor = h ? 'pointer' : 'default';
  }

  function moveFocus(d) {
    if (!S || !S.step) return;
    var n = S.step.type === 'compass' ? (S.step.spots || []).length : optsOf(S.step).length;
    if (!n) return;
    S.keyIdx = (S.keyIdx + d + n) % n;
    syncChips();
    SFX.play('move');
  }
  function confirmFocus() {
    if (!S || !S.step) return;
    if (S.step.type === 'compass') {
      var sp = (S.step.spots || [])[S.keyIdx];
      if (sp) pickPin(sp.key);
    } else {
      pickOption(S.keyIdx);
    }
  }

  function bindInput() {
    var wrap = el.wrap;
    wrap.addEventListener('pointerdown', pointerDown);
    wrap.addEventListener('pointermove', pointerMove);
    /* 길게 눌러도 브라우저 메뉴·글자 선택이 끼어들지 않게(탭 즉시 판정이지만 모바일 길게 누르기 메뉴가 선택을 가렸다) */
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
      if (e.repeat && (k === 'Enter' || k === ' ')) { e.preventDefault(); return; }   /* Enter 연타로 답이 제출되지 않게 */
      /* 도움말 모달이 열려 있으면 다른 화면 키를 먹지 않는다 — Tab은 모달 안에서 돌고, Esc·Enter·Space만 닫는다 */
      if (el.help && el.help.classList.contains('on')) {
        if (k === 'Tab') { trapTab(el.help, e); return; }
        if (k === 'Escape' || k === 'Enter' || k === ' ') { e.preventDefault(); closeHelp(); }
        return;
      }
      if (lk === 'm') { toggleSound(); return; }
      if (k === 'Escape') {
        if (screen === 'play') { if (S && S.paused) closePause(); else openPause(); return; }
        if (screen === 'intro') { show('title'); return; }
        if (screen === 'records') { show('title'); return; }
        return;
      }
      if (el.pause.classList.contains('on')) {
        if (k === 'Tab') { trapTab(el.pause, e); return; }
        if (k === 'Enter' || k === ' ') {
          /* 일시정지 카드 안의 버튼(이 스테이지 다시·나가기·소리)에 포커스가 있으면 그 버튼을 누른다 */
          if (focusedControl(el.pause)) return;
          e.preventDefault(); closePause();
        }
        return;
      }
      if (screen === 'title' && k === 'Enter') {
        /* 난이도 칩·모드 카드·기록실·소리·도움말에 포커스가 있으면 그 버튼의 기본 클릭에 맡긴다 */
        if (focusedControl(document.querySelector('.screen.on'))) return;
        e.preventDefault();
        SFX.unlock();
        openIntro(0);   /* 출발 = 첫 스테이지부터 (이어하기는 startIdx) */
        return;
      }
      if (screen === 'intro' && k === 'Enter') {
        if (focusedControl(document.querySelector('.screen.on'))) return;   /* '← 나가기' 등에 포커스가 있으면 그 버튼을 누른다 */
        e.preventDefault();
        newRun('campaign', parseInt(el.btn_intro_go.dataset.idx, 10) || 0);
        return;
      }
      if (screen === 'clear' && (k === 'Enter' || k === ' ') && now() - navAt >= 320) {
        if (focusedControl(document.querySelector('.screen.on'))) return;   /* '아케이드 홈'·'수업 리포트' 등에 포커스가 있으면 그 버튼을 누른다 */
        e.preventDefault();
        el.btn_clear_next.click();
        return;
      }
      if (screen !== 'play' || !S || S.paused || !S.step || S.sub.phase !== 'run') return;
      if (now() - navAt < 320) { if (k === 'Enter' || k === ' ') e.preventDefault(); return; }   /* 화면 전환 직후의 Enter 연타 무시 */
      if (S.readyT > 0) return;   /* 문제가 준비되기 전 키 입력은 받지 않는다 */
      if (k === 'ArrowLeft' || k === 'ArrowUp') { e.preventDefault(); moveFocus(-1); return; }
      if (k === 'ArrowRight' || k === 'ArrowDown') { e.preventDefault(); moveFocus(1); return; }
      if (k === 'Enter' || k === ' ') { e.preventDefault(); confirmFocus(); return; }
      if (k >= '1' && k <= '9') {
        e.preventDefault();
        var i = parseInt(k, 10) - 1;
        if (S.step.type === 'compass') {
          var sp = (S.step.spots || [])[i];
          if (sp) pickPin(sp.key);
        } else if (optsOf(S.step)[i]) pickOption(i);
        return;
      }
    });
    el.btn_help_close && el.btn_help_close.addEventListener('click', closeHelp);
    el.btn_how && el.btn_how.addEventListener('click', openHelp);
    el.help && el.help.addEventListener('click', function (e) { if (e.target === el.help) closeHelp(); });
    el.btn_sound && el.btn_sound.addEventListener('click', toggleSound);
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
    if (screen === 'play' && S) {
      if (S.phase === 'run' && !S.paused) update(dt);
      render();
      syncTimer();
      syncHudLight();
    } else if (screen === 'title' && tctx && el.cv_title) {
      /* 상자 크기가 바뀌었으면(회전·창 크기 변경·숨김 중 그려진 경우) 버퍼를 다시 맞춘다 */
      var tbox = el.cv_title.parentNode;
      if (!el.cv_title._w || Math.round(tbox.clientWidth) !== el.cv_title._w || Math.round(tbox.clientHeight) !== el.cv_title._h) sizeTitle();
      var w = el.cv_title._w || 320, h = el.cv_title._h || 320;
      A.drawTitle(tctx, w, h, ts / 1000);
    }
  }

  var hudTick = 0;
  function syncHudLight() {
    hudTick++;
    if (hudTick % 10 !== 0 || !S) return;
    syncClockText();
    /* 6Hz 갱신은 글자만 바꾼다 — hud-dots·하트 innerHTML은 syncHud(판정 때)가 맡는다 */
    if (el.hud_score) el.hud_score.textContent = S.score;
    if (el.res_combo) el.res_combo.textContent = S.combo;
    if (el.res_kills) el.res_kills.textContent = S.solved + (mode === 'campaign' ? '/' + S.totalRounds : '');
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
    A.load(function () { });

    el.btn_start.addEventListener('click', function () {
      SFX.unlock();
      openIntro(0);   /* 출발 — 언제나 첫 스테이지부터 */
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
    el.btn_records_campaign.addEventListener('click', function () { SFX.unlock(); openIntro(0); });
    el.btn_records_ta.addEventListener('click', function () { SFX.unlock(); newRun('timeattack', 0); });
    el.btn_records_clear.addEventListener('click', function () {
      if (!window.confirm('이 기기의 기록(최고 점수·오개념)을 지울까요?')) return;
      window.ArcadeSave.reset(KEY);
      loadSave(); refreshDiffUI(); paintTitle(); openRecords();
      toast('이 기기의 기록을 지웠어요');
    });
    el.btn_reset.addEventListener('click', function () {
      if (!window.confirm('이 기기의 기록(최고 점수·오개념)을 지울까요?')) return;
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
    el.btn_clear_home.addEventListener('click', function () { window.location.href = '../'; });
    el.btn_report_again.addEventListener('click', function () {
      SFX.unlock();
      /* 타임어택·무한·챌린지 리포트에서도 같은 모드로 다시 시작 — 수업 모드만 캠페인 첫 스테이지로 */
      var m0 = (run && run.mode) ? run.mode : 'campaign';
      newRun(m0, 0);
    });
    el.btn_report_stage.addEventListener('click', function () { paintTitle(); show('title'); });
    el.btn_report_home.addEventListener('click', function () { window.location.href = '../'; });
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
    document.addEventListener('visibilitychange', function () {
      lastTs = 0;
      if (document.hidden && screen === 'play' && S && S.phase === 'run' && !S.paused) openPause();
    });
    /* 창을 닫거나 다른 곳으로 떠날 때도 아직 저장하지 않은 오개념은 남긴다 */
    window.addEventListener('pagehide', function () {
      if (run) flushMisses();
    });

    requestAnimationFrame(frame);
  }

  /* 테스트·검수용 최소 상태 훅 (게임 진행에 영향 없음) */
  window.__arcade6 = {
    snap: function () {
      if (!S) return { screen: screen, level: level, save: save };
      return {
        screen: screen, mode: mode, level: level, stage: S.stageIdx, round: S.roundIdx, stepIdx: S.stepIdx,
        kind: S.step ? S.step.type : '', q: S.round ? S.round.q : '',
        solved: S.solved, total: S.totalRounds, braces: S.braces, bracesTotal: S.bracesTotal,
        energy: S.energy, maxEnergy: S.maxEnergy, score: S.score, combo: S.combo,
        timeLeft: +S.timeLeft.toFixed(2), clock: S.clock,
        phase: S.sub ? S.sub.phase : '', paused: S.paused, wrongs: S.sub ? S.sub.wrongs : 0,
        selPhase: S.sel ? S.sel.phase : '', keyIdx: S.keyIdx,
        notes: S.notes.slice(),
        boss: S.boss ? { hp: S.boss.hp, line: S.boss.line } : null,
        hit: (S.hit || []).map(function (h) { return { id: h.id, i: h.i, key: h.key, x: Math.round(h.x), y: Math.round(h.y), w: Math.round(h.w), h: Math.round(h.h) }; }),
        view: { w: view.w, h: view.h }, board: B,
        step: S.step || null
      };
    },
    answer: function () {
      if (!S || !S.step || S.sub.phase !== 'run') return 'no-step';
      var st = S.step;
      if (st.type === 'compass') {
        var s = null;
        (st.spots || []).forEach(function (p) { if (p.ok) s = p; });
        pickPin(s.key); return 'pin-' + s.key;
      }
      pickOption(okIdxOf(st)); return 'opt-' + okIdxOf(st);
    },
    wrong: function () {
      if (!S || !S.step || S.sub.phase !== 'run') return 'no-step';
      var st = S.step;
      if (st.type === 'compass') {
        var s = null;
        (st.spots || []).forEach(function (p) { if (!p.ok) s = p; });
        pickPin(s.key); return 'pin-wrong';
      }
      var ok = okIdxOf(st), n = optsOf(st).length;
      pickOption(ok === 0 ? 1 : 0); return 'opt-wrong-' + (n > 1);
    },
    tap: function (x, y) { pointerDown({ clientX: x, clientY: y, pointerType: 'mouse', pointerId: 1 }); },
    tapEl: function (sel) { var b = document.querySelector(sel); if (b) b.click(); },
    focus: function (d) { moveFocus(d); },
    confirm: function () { confirmFocus(); },
    jump: function (stage, round) { newRun('campaign', stage || 0); if (round) { S.roundIdx = round; startRound(round); } },
    elapsed: function () { return elapsed(); },
    run: function () { return run; }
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
