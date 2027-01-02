/* ==========================================================================
   arcade/g2/unit5-func/js/engine.js — 「기울기 레이저 조준 · 그래프 레이더」 엔진
   중2 수학 Ⅴ단원 · 일차함수
   · 손잡이: a(기울기) · b(y절편) 두 손잡이를 밀어 직선을 실시간으로 움직인다 (시그니처)
   · 발사: 표적 점을 모두 꿰뚫었을 때만 레이저가 통과한다
   · 교점: 두 직선이 만나는 격자점을 찍어 연립방정식의 해를 확인한다
   · 모드: 수업(캠페인 5스테이지 16문항, 1단계 쉬움도 16문항) · 60초 타임어택 · 무한 · 챌린지 · 기록실
   · 난이도: 타이틀에서 1단계(쉬움, 기본) / 2단계(도전, 기존) 잠금 없이 선택(중2 4단원과 같은 .dp-chip)
     1단계는 data.js의 사본(STAGES_EASY)과 작은 수 생성 풀, 제한 시간 1.5배, 코어 한 칸 더.
   ========================================================================== */
(function () {
  'use strict';

  var D = window.FuncData, A = window.Art5, SFX = window.SFX5;
  var KEY = D.GAME.saveKey;
  var SAVE_VERSION = 2;
  /* 60초 타임어택 시작 유예 — 전환·배너·첫 문제를 읽는 동안 60초가 흘러가지 않게(형제 단원과 같은 1.55초) */
  var TA_GRACE = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 0.95 : 1.55;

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
  var lastNavTs = 0;

  /* ------------------------------------------------------------------ save
     1단계(쉬움)와 2단계(도전)는 진행·최고 기록을 따로 쌓는다 — 1단계에서
     진행한 스테이지가 2단계 이어하기로 넘어오지 않게. 오개념·타임어택 등은 공통. */
  function defaultSave() {
    return {
      version: SAVE_VERSION, level: 1, levelPicked: false,
      stage: 0, cleared: false, best: {},
      stageLv: { 1: 0, 2: 0 }, clearedLv: { 1: false, 2: false },
      bestLv: { 1: {}, 2: {} }, stageBestLv: { 1: {}, 2: {} },
      plays: 0, ta: {}, endless: {}, challenge: {}, misses: {},
      /* R8: 이어하기로 돌아왔을 때 '걸린 시간'이 마지막 구간만 재지 않도록 단계별 누적 ms */
      elapsedLv: { '1': 0, '2': 0 }, updatedAt: ''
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
     misses가 문자열, bestLv['1']이 배열) 기록실·타이틀이 깨지지 않게 여기서 모양을 다진다. */
  function isPlain(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  var SCORE_CAP = 9999999, COUNT_CAP = 99999, ELAPSED_CAP = 21600000;   /* 점수 999만·횟수 9.9만·걸린 시간 6시간 상한 */
  function capInt(v, cap) {
    /* 숫자·숫자 문자열만 — 1e30 같은 거대 수도 지수 표기("1e+30")를 parseInt가 1로 읽지 않게 */
    var n = (typeof v === 'number') ? v : (typeof v === 'string' ? Number(v) : NaN);
    if (!isFinite(n) || n < 0) n = 0;
    return Math.min(cap, Math.floor(n));
  }
  /* 숫자·숫자 문자열만 수로 본다 — true·배열·객체·'12abc'·빈 문자열은 NaN(기록으로 치지 않는다) */
  function numVal(v) {
    if (typeof v === 'number') return isFinite(v) ? v : NaN;
    if (typeof v === 'string' && v.replace(/\s+/g, '') !== '') { var n = Number(v); return isFinite(n) ? n : NaN; }
    return NaN;
  }
  var hasOwn = function (o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); };
  /* 손상 저장값 정제 — 등급은 S·A·B·C만, 점수·문항 수는 양의 정수로 클램프(거대 수·음수 방어),
     마지막 저장 시각은 ISO 형식만 인정한다(자정 R5). */
  function numOr0(v, cap) {
    if (typeof v !== 'number' && typeof v !== 'string') return 0;   /* 배열·true·null 같은 값은 숫자로 치지 않는다 */
    var n = Number(v);
    if (!isFinite(n) || n <= 0) return 0;
    return cap === undefined ? n : Math.min(cap, n);
  }
  function gradeVal(v) { return (typeof v === 'string' && /^[SABC]$/.test(v)) ? v : ''; }
  function stageNum(v) { var n = (typeof v === 'number' || typeof v === 'string') ? Number(v) : NaN; return isFinite(n) && n > 0 ? Math.min(D.STAGES.length, Math.floor(n)) : 0; }
  /* 단계별 누적 걸린 시간 — 0..6시간 숫자만(거대 수·"9e99"·음수·문자열·배열 방어).
     문자열 숫자("1200")는 숫자로 받아들이고 범위 밖은 0 또는 상한으로 자른다. */
  function cleanElapsed(v) {
    var o = { '1': 0, '2': 0 };
    if (!isPlain(v)) return o;
    ['1', '2'].forEach(function (k) {
      if (!hasOwn(v, k)) return;
      var x = v[k];
      if (typeof x !== 'number' && typeof x !== 'string') return;
      x = Number(x);
      if (isFinite(x) && x > 0) o[k] = Math.round(Math.min(ELAPSED_CAP, x));
    });
    return o;
  }
  /* 깊은 비교(열쇠 순서 무시) — 저장값을 정제한 뒤 원본과 달라졌으면 바로 다시 써서
     손상·옛 저장값이 다음 로드까지 남지 않게 한다(허브 요약 포함). */
  function sameVal(a, b) {
    if (a === b) return true;
    if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) {
      if (a.length !== b.length) return false;
      for (var i = 0; i < a.length; i++) if (!sameVal(a[i], b[i])) return false;
      return true;
    }
    var ka = Object.keys(a), kb = Object.keys(b);
    if (ka.length !== kb.length) return false;
    for (var j = 0; j < ka.length; j++) {
      var k = ka[j];
      if (!Object.prototype.hasOwnProperty.call(b, k) || !sameVal(a[k], b[k])) return false;
    }
    return true;
  }
  function cleanStat(v, nums) {
    if (!isPlain(v)) return {};
    var o = {};
    (nums || []).forEach(function (k) {
      if (v[k] === undefined) return;
      if (k === 'score') {
        /* R9: 점수는 0점도 인정한다(0점 첫 기록) — 문자·음수·불리언 같은 값은 버린다 */
        var sv = numVal(v[k]);
        if (sv === sv && sv >= 0) o[k] = Math.min(SCORE_CAP, Math.floor(sv));
        return;
      }
      o[k] = Math.floor(numOr0(v[k], COUNT_CAP));
    });
    if (gradeVal(v.grade) && o.score > 0) o.grade = v.grade;   /* 점수 없는 등급·0점 등급은 버린다 */
    if (v.accuracy !== undefined) o.accuracy = Math.min(1, numOr0(v.accuracy));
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
      /* 아는 오개념 코드(D.CODES의 자기 열쇠)만 — 'toString'·'constructor'·'__proto__' 같은
         열쇠가 기록실의 빈 이름 줄이나 프로토타입 값으로 새어 나오지 않게 */
      if (!Object.prototype.hasOwnProperty.call(D.CODES, k)) return;
      var n = (typeof v[k] === 'number') ? v[k] : (typeof v[k] === 'string' ? Number(v[k]) : NaN);
      if (isFinite(n) && n > 0) o[k] = Math.min(9999, Math.floor(n));
    });
    return o;
  }
  function cleanStageBest(v) {
    if (!isPlain(v)) return {};
    var o = {};
    Object.keys(v).forEach(function (k) {
      if (!/^\d+$/.test(k) || +k >= D.STAGES.length) return;   /* 0..4 스테이지 밖의 열쇠는 버린다 */
      var b = cleanBest(v[k]);
      if (b.score) o[String(+k)] = b;   /* '01'·'1' 같은 같은 스테이지 열쇠는 '1'로 모은다 */
    });
    return o;
  }
  /* 하위 호환 요약값 — 중2 허브(hub.js)와 옛 기록이 읽는 최상위 stage·cleared·best를
     난이도별 값(stageLv·clearedLv·bestLv)에서 항상 다시 계산해 채운다.
     진행도는 두 단계 중 최대, 클리어는 둘 중 하나라도 true, best는 score가 더 높은 객체.
     1단계로 바꿔도 2단계의 높은 진행이 요약값에서 사라지지 않는다. */
  function syncSummary() {
    var s1 = Math.max(0, Math.min(D.STAGES.length, parseInt(save.stageLv && save.stageLv['1'], 10) || 0));
    var s2 = Math.max(0, Math.min(D.STAGES.length, parseInt(save.stageLv && save.stageLv['2'], 10) || 0));
    save.stage = Math.max(s1, s2);
    save.cleared = !!(save.clearedLv && (save.clearedLv['1'] || save.clearedLv['2']));
    var b1 = (save.bestLv && save.bestLv['1']) || {}, b2 = (save.bestLv && save.bestLv['2']) || {};
    var top = numOr0(b2.score) > numOr0(b1.score) ? b2 : b1;
    save.best = numOr0(top.score)
      ? { score: Math.min(SCORE_CAP, numOr0(top.score)), grade: gradeVal(top.grade), accuracy: Math.min(1, numOr0(top.accuracy)) }
      : {};
  }
  function loadSave() {
    /* R9: 저장소에 뭐라도 남아 있는지(빈 문자열·깨진 JSON 포함) 먼저 확인한다 — 깨진 JSON은
       ArcadeSave.read가 null을 돌려줘 raw만으로는 '저장값 없음'과 구별되지 않는다 */
    var hadRaw = false;
    try { hadRaw = window.localStorage.getItem(KEY) !== null; } catch (e0) { hadRaw = false; }
    var raw = window.ArcadeSave.read(KEY, null);
    save = defaultSave();
    if (isPlain(raw)) {
      save.version = SAVE_VERSION;
      save.level = raw.level === 2 ? 2 : 1;
      save.levelPicked = raw.levelPicked === true;   /* 문자열 'yes'·숫자 1 같은 값은 선택으로 치지 않는다 */
      save.plays = capInt(raw.plays, COUNT_CAP);
      save.ta = cleanStat(raw.ta, ['score', 'solved']);
      if (!hasOwn(save.ta, 'score')) save.ta = {};          /* R9: 점수 없는 타임어택 기록은 버린다 */
      save.endless = cleanStat(raw.endless, ['score', 'solved']);
      if (!hasOwn(save.endless, 'score')) save.endless = {};
      save.challenge = cleanStat(raw.challenge, ['score', 'solved']);
      save.misses = cleanMisses(raw.misses);
      save.elapsedLv = cleanElapsed(raw.elapsedLv);
      /* R9: updatedAt은 온전한 ISO 형식만 인정한다(제어 문자·꼬리 붙은 가짜 날짜 거부) */
      save.updatedAt = (typeof raw.updatedAt === 'string' && raw.updatedAt.length <= 40 &&
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/.test(raw.updatedAt)) ? raw.updatedAt : '';
      if (isPlain(raw.stageLv)) {
        ['1', '2'].forEach(function (k) {
          save.stageLv[k] = stageNum(raw.stageLv[k]);
          save.clearedLv[k] = isPlain(raw.clearedLv) && raw.clearedLv[k] === true;
          save.bestLv[k] = cleanBest(isPlain(raw.bestLv) ? raw.bestLv[k] : null);
          save.stageBestLv[k] = cleanStageBest(isPlain(raw.stageBestLv) ? raw.stageBestLv[k] : null);
        });
        /* 난이도별 값과 어긋난 옛 최상위 요약값(stage·cleared·best)이 더 크면 그때 고른 단계에 합친다 */
        var kLeg = (save.levelPicked && raw.level === 2) ? '2' : '1';
        var legStage = stageNum(raw.stage);
        if (legStage > Math.max(save.stageLv['1'], save.stageLv['2'])) save.stageLv[kLeg] = legStage;
        if (raw.cleared === true && !save.clearedLv['1'] && !save.clearedLv['2']) save.clearedLv[kLeg] = true;
        var legBest = cleanBest(raw.best);
        if (legBest.score && !save.bestLv['1'].score && !save.bestLv['2'].score) save.bestLv[kLeg] = legBest;
      } else {
        /* 예전 세이브(난이도 구분 없는 stage·cleared·best·stageBest)는
           그때 골라 둔 단계의 기록으로 옮긴다. */
        var k0 = (save.levelPicked && raw.level === 2) ? '2' : '1';
        save.stageLv[k0] = stageNum(raw.stage);
        save.clearedLv[k0] = raw.cleared === true;
        save.bestLv[k0] = cleanBest(raw.best);
        save.stageBestLv[k0] = cleanStageBest(raw.stageBest);
      }
      /* 완주 표시가 있는 단계는 진행도도 5/5로 맞춘다 — '진행 2/5 (완주)'처럼 어긋나 보이거나
         완주 표시만 참이라 '이어하기'가 숨는 일을 막는다 */
      ['1', '2'].forEach(function (k) {
        if (save.clearedLv[k] && save.stageLv[k] < D.STAGES.length) save.stageLv[k] = D.STAGES.length;
      });
    }
    syncSummary();
    /* 기본은 1단계(쉬움) — 타이틀에서 2단계를 직접 고른 기록(levelPicked)이 있을 때만 2단계로 기억한다. */
    level = (save.levelPicked && save.level === 2) ? 2 : 1;
    /* R9: 손상·옛 저장값을 정제했거나 저장소에 깨진 JSON·배열·문자열·null이 남아 있으면 그 자리에서
       바로 다시 저장한다. 원본이 이미 정상이면 아무것도 쓰지 않고(updatedAt 유지), 저장값이 없던
       첫 방문도 쓰지 않는다 */
    if (hadRaw && (!isPlain(raw) || !sameVal(raw, save))) {
      save.version = SAVE_VERSION;
      save.updatedAt = save.updatedAt || window.ArcadeSave.nowIso();   /* 정상 ISO 값은 그대로 둔다 */
      window.ArcadeSave.write(KEY, save);
    }
  }
  function writeSave() {
    save.version = SAVE_VERSION;
    syncSummary();                       /* 최상위 stage·cleared·best는 항상 두 단계 통합 요약값으로 */
    save.updatedAt = window.ArcadeSave.nowIso();
    window.ArcadeSave.write(KEY, save);
  }

  /* --------------------------------------------------- 난이도 1단계 / 2단계
     1단계(쉬움)는 data.js의 사본(STAGES_EASY)과 작은 수 생성 풀을 쓰고,
     제한 시간은 1.5배, 코어는 한 칸 더(일반 5 · 보스 4)이다.
     2단계(도전)는 원본 STAGES·생성 풀·제한 시간·코어(4 · 보스 3) 그대로(기존 난이도). */
  function levelInfo() { return D.levelInfo(level); }
  function stageList() { return D.stagesFor ? D.stagesFor(level) : D.STAGES; }

  /* ------------------------------------------------------------------ util */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function stripTags(s) { return String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); }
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
    lastNavTs = now();
    var list = document.querySelectorAll('.screen');
    for (var i = 0; i < list.length; i++) {
      list[i].classList.toggle('on', list[i].getAttribute('data-screen') === name);
    }
    document.body.classList.toggle('playing', name === 'play');
    if (name === 'play') {
      layout();
      /* 타이틀에서 띄운 안내 토스트(난이도 설명 등)는 플레이에 들어가면 치운다 */
      if (el.toast) { el.toast.classList.remove('show'); clearTimeout(toast._t); }
    } else {
      document.body.classList.remove('fever');
      /* [R6] 타이틀 미리보기 캔버스는 화면이 보일 때만 실제 상자를 잴 수 있다 */
      if (name === 'title') sizeTitle();
    }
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
    /* [R6] 숨은 화면에서는 상자가 0이라 320×320 기본값으로 굳었다 — 플레이·기록실에서
       창을 회전한 뒤 타이틀로 돌아오면 미리보기 캔버스가 옛 크기(320×180·320×320)로 남아
       찌그러졌다. 실제로 보일 때(show('title')) 다시 재고, 0이면 그대로 둔다. */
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
    var cw = Math.max(300, el.cabinet.clientWidth || 360);
    var ctlH = ctlEl ? ctlEl.offsetHeight : 40;
    var cabTop = el.cabinet.getBoundingClientRect().top + (window.scrollY || 0);
    var avail = Math.max(140, window.innerHeight - cabTop - ctlH - 10);
    var ch = avail;
    var vw = window.innerWidth, vh = window.innerHeight;
    /* 모바일 풀블리드: 600px 이하 세로 화면에서는 캔버스가 좌우 여백·흰 액자
       없이 화면 폭을 그대로 꽉 채우고, 높이는 cabinet의 남은 세로 공간을 모두
       쓴다. 종전 0.60 고정 비율은 360×640에서 폭 282px(78.3%)로 줄고
       390×844·412×915에서도 좌우 4px+흰 테두리 6px이 남았다. park.css 풀블리드
       규칙과 같은 기준. 768 태블릿·PC 와이드(1280×720·1920×945) 레이아웃은
       그대로 두고, 가로로 눕힌 휴대폰은 세로 띠 대신 와이드 틀로 그린다. */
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
      if (vw >= 1024) asp = clamp(cw / ch, 1.08, 1.52);
      else if (vw >= 768) asp = (cw / ch > 1.15) ? 1.38 : 0.82;
      else if (vw > vh && vh < 500) asp = (cw / ch > 1.15) ? 1.38 : 0.82;
      else asp = 0.60;
      w = Math.min(cw, vw - 8); h = w / asp;
      if (h > ch) { h = ch; w = h * asp; }
      /* 하한을 고정 300px로 두면 높이가 짧은 가로 휴대폰(360~390 높이)에서
         캔버스가 cabinet 밖으로 넘쳐 조작 버튼을 가린다 — ch 안쪽으로 둔다 */
      w = Math.max(200, Math.round(w));
      h = Math.min(Math.max(180, Math.round(h)), Math.max(140, Math.round(ch)));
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
       1스테이지부터 새로 시작하는 판('출발'·'다시 플레이')은 누적을 0에서 새로 센다. */
    var prior = 0, si = stageIdx || 0;
    if (m === 'campaign') {
      save.elapsedLv = cleanElapsed(save.elapsedLv);
      if (si > 0) prior = capInt(save.elapsedLv[lvKey()], ELAPSED_CAP);
      else save.elapsedLv[lvKey()] = 0;
    }
    run = {
      mode: m, startAt: now(), pauseMs: 0, pauseStart: 0, priorMs: prior, stages: [], misses: {},
      attempts: 0, correct: 0, firstTry: 0, total: 0, cleared: false, carry: 0, elapsedMs: 0,
      maxCombo: 0, stageMax: {}, missMark: {}
    };
    save.plays = (save.plays || 0) + 1;
    writeSave();
    startStage(stageIdx || 0);
  }

  function startStage(idx) {
    var list = stageList();
    var st = list[clamp(idx, 0, list.length - 1)];
    var energy = level === 1 ? 5 : 4;
    if (mode === 'endless') energy = 3;
    else if (mode === 'challenge') energy = 1;
    else if (mode === 'timeattack') energy = 0;
    if (mode === 'campaign' && st.boss) energy = level === 1 ? 4 : 3;

    S = {
      mode: mode,
      stageIdx: mode === 'campaign' ? clamp(idx, 0, list.length - 1) : 0,
      phase: 'run',
      paused: false,
      t: 0,
      roundIdx: 0,
      rounds: mode === 'campaign' ? st.rounds.slice() : [],
      round: null, step: null,
      energy: energy, maxEnergy: Math.max(energy, 1),
      score: (mode === 'campaign' && run && run.carry) ? run.carry : 0,
      scoreBase: (mode === 'campaign' && run && run.carry) ? run.carry : 0,
      combo: 0, maxCombo: 0, feverT: 0,
      solved: 0, totalRounds: mode === 'campaign' ? st.rounds.length : 0,
      shake: 0, flash: 0, flashColor: '#ffd166',
      sub: { phase: 'run', wrongs: 0, doneT: 0 },
      stageStats: { attempts: 0, correct: 0, firstTry: 0, total: 0, misses: {} },
      timeLeft: 0, clock: 0, limitT: mode === 'timeattack' ? -TA_GRACE : 0, readyT: 0.4,
      hits: [], sparks: [], beam: null, texts: [],
      aim: null, multi: null, pick: null, tap: null,
      boss: mode === 'campaign' && st.boss ? { hp: st.rounds.length, max: st.rounds.length, hit: 0, sub: level === 1 ? '1단계 · 종합 확인' : '2단계 · 교점 찾기' } : null,
      chipsSig: '', allOn: false, _defer: null
    };
    /* 새 스테이지·새 판은 피버 0부터 — 피버 중에 '이 스테이지 다시'를 누르면 새 S의
       feverT는 0인데 body.fever 금빛 테두리가 지워지지 않고 남았다 */
    document.body.classList.remove('fever');
    layout();
    show('play');
    syncHud(); syncSide(); syncChips();
    relayoutSoon();
    if (mode === 'campaign') beginRound(0);
    else nextGenerated();
    showBanner();
    SFX.play(S.boss ? 'bossSpawn' : 'start');
    if (mode === 'timeattack') {
      /* 시작 유예(1.55초)는 플레이 시간에도 넣지 않는다 — 리포트 '걸린 시간'이 60초로 남게 */
      if (run) run.startAt = now() + Math.round(TA_GRACE * 1000);
      toast('⏱ 60초 타임어택 — 오답 1회 −30점');
    }
  }
  /* 60초 타임어택 남은 시간(0~60) — 유예 동안은 60초로 고정 */
  function taLeft() { return Math.max(0, Math.min(60, 60 - (S ? S.limitT : 0))); }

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

  function clockFor(type) {
    var base = type === 'aim' ? 22 : type === 'pick' ? 14 : type === 'multi' ? 20 : 18;
    var out;
    if (mode === 'timeattack') out = Math.max(9, base * 0.55);
    else if (mode === 'challenge') out = Math.max(9, base * 0.55);
    else if (mode === 'endless') out = Math.max(8, base * 0.72 - Math.floor(S.solved / 3) * 1.2);
    else out = base;
    /* 1단계(쉬움)는 제한 시간을 1.5배로 넉넉하게 — 2단계는 기존 그대로 */
    if (level === 1) out = Math.round(out * 1.5 * 10) / 10;
    return out;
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
    if (mode === 'challenge') r = D.genTrap(S.solved);
    else r = D.genRound(lv, level === 1);
    S.rounds.push(r);
    S.roundIdx = S.rounds.length - 1;
    S.round = r;
    beginStep(r.step);
  }

  function clearFeed() {
    if (!el.feed) return;
    clearTimeout(renderFeed._t);
    el.feed.className = 'feed';
    el.feed.innerHTML = '';
  }
  /* 선택지 순서 — 정답이 늘 1번 자리에 고정되지 않게 판을 시작할 때마다 섞는다 */
  function shuffleOpts(st) {
    if (!st || !st.opts || st.opts.length < 2) return;
    for (var i = st.opts.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = st.opts[i]; st.opts[i] = st.opts[j]; st.opts[j] = tmp;
    }
  }

  /* 후보 점 A · B — 정답이 늘 A 자리에 고정되지 않게 판을 시작할 때마다 두 점의 차례를 섞는다 */
  function shuffleDots(st) {
    if (!st || st.type !== 'tapdot' || !st.dots || st.dots.length < 2) return;
    var okDot = st.dots[st.ok];
    for (var i = st.dots.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = st.dots[i]; st.dots[i] = st.dots[j]; st.dots[j] = tmp;
    }
    st.ok = st.dots.indexOf(okDot);
  }

  function beginStep(st) {
    S.step = st;
    S.clock = clockFor(st.type);
    S.timeLeft = S.clock;
    S.readyT = 0.35;
    S.stepAt = now();                  /* 문항이 시작된 시각 — 전환 직후 Enter·Space 연타 차단 */
    S.sub = { phase: 'run', wrongs: 0, doneT: 0, settled: false };
    S.baseAsk = st.ask || '';
    S.sparks = []; S.beam = null; S.allOn = false; S.gain = 0; S.texts = [];
    S.aim = null; S.multi = null; S.pick = null; S.tap = null;
    clearFeed();                        /* 앞 문항의 피드백 카드가 새 문항 위에 남지 않게 */
    if (st.type === 'pick' || st.type === 'multi') shuffleOpts(st);
    if (st.type === 'tapdot') shuffleDots(st);

    if (st.type === 'aim') {
      S.aim = {
        a: st.aLock ? st.a : 1,
        b: st.bLock ? st.b : 0,
        drag: null, dragId: null, done: false
      };
      /* 손잡이는 y = 0(x축과 겹침)이 아니라 y = x에서 출발 — 처음부터 기울어진 레이저가 보이게 */
      if (!st.bLock && Math.abs(st.b - 0) < 1e-9) S.aim.b = 1;
      setPrompt(st.ask || '두 손잡이로 표적을 꿰뚫으세요');
    } else if (st.type === 'multi') {
      S.multi = { sel: st.opts.map(function () { return false; }), phase: 'idle' };
      setPrompt(st.ask || '일차함수인 카드를 모두 고르고 발사하세요');
    } else if (st.type === 'pick') {
      S.pick = { pick: -1, phase: 'idle' };
      setPrompt(st.ask || '카드를 고르세요');
    } else if (st.type === 'tapx') {
      S.tap = { cursor: startCursor(st), pick: -1, phase: 'idle' };
      setPrompt(st.ask || 'x축과 만나는 곳을 찍으세요');
    } else if (st.type === 'tapdot') {
      S.tap = { cursor: { x: st.dots[1].x, y: st.dots[1].y }, pick: -1, phase: 'idle', kbd: false };
      setPrompt(st.ask || '직선이 지나는 점을 찍으세요');
    } else {
      S.tap = { cursor: startCursor(st), pick: -1, phase: 'idle' };
      setPrompt(st.ask || '두 직선이 만나는 점을 찍으세요');
    }
    syncHud(); syncSide(); syncChips();
    /* 칩 줄 높이가 바뀌면 캔버스 높이를 다시 맞춘다 */
    if (screen === 'play') relayoutSoon();
  }

  function startCursor(st) {
    var gx = st.gx || [-1, 6], gy = st.gy || [-5, 6];
    var cx = Math.round((gx[0] + gx[1]) / 2);
    /* tapx는 y = 0 위에서만 찍으므로 커서의 y를 먼저 0으로 맞춘 뒤 정답 자리인지 본다 */
    var cy = st.type === 'tapx' ? 0 : Math.round((gy[0] + gy[1]) / 2);
    var ans = st.answer || { x: cx, y: cy };
    if (cx === ans.x && cy === ans.y) cx = clamp(cx + 1, Math.ceil(gx[0]), Math.floor(gx[1]));
    return { x: cx, y: cy };
  }

  function nextRound() {
    if (mode !== 'campaign') {
      if (mode === 'challenge' && S.solved >= 5) { endRun('done'); return; }
      if (mode === 'endless' || mode === 'challenge') S.stageIdx = Math.min(4, Math.floor(S.solved / 3));
      nextGenerated();
      return;
    }
    var nxt = S.roundIdx + 1;
    if (nxt >= S.rounds.length) { stageClear(); return; }
    beginRound(nxt);
  }

  /* ------------------------------------------------------------------ 판정 */
  function addMiss(code, title, note, sfx) {
    if (!S) return;
    S.sub.wrongs++;
    S.stageStats.attempts++;
    if (run) { run.attempts++; run.misses[code] = (run.misses[code] || 0) + 1; }
    S.stageStats.misses[code] = (S.stageStats.misses[code] || 0) + 1;
    loseEnergy();
    S.combo = 0;
    S.shake = 0.42;
    S.flash = 0.5; S.flashColor = '#ff8fa3';
    renderFeed('bad', title, note, D.CODES[code] ? D.CODES[code].label : '');
    SFX.play(sfx || 'wrong');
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
        S.energy = 2;
        S.score = Math.max(S.scoreBase, S.score - 60);
        toast('레이더 코어 재충전 — 칸 2');
        renderHearts();
      } else if (mode === 'endless' || mode === 'challenge') {
        /* 무한·챌린지 코어 소진 — 700ms 뒤 종료. 그 사이 판이 바뀌거나 일시정지 중이면
           소유자(S)를 확인해 버리고, 일시정지면 재개 직후에 이어서 끝낸다 */
        whenUnpaused(function () { endRun('line'); }, 700);
      }
    }
  }
  function renderFeed(kind, title, note, code) {
    var f = el.feed;
    if (!f) return;
    f.className = 'feed on' + (kind === 'good' ? ' good' : '');
    /* 제목·안내에 '<' '>' 수식이 들어와도 HTML 태그로 먹히지 않게 전부 esc()로 넣는다 */
    f.innerHTML = '<span class="ft">' + esc(title) + (code ? ' · ' + esc(code) : '') + '</span><span class="fb">' + esc(note) + '</span>';
    clearTimeout(renderFeed._t);
    renderFeed._t = setTimeout(function () { f.className = 'feed'; }, 3600);
  }
  /* 캠페인은 스테이지가 바뀔 때마다 S가 새로 만들어져 S.maxCombo가 그 스테이지 것만 센다 —
     판 전체 최고 콤보를 리포트에 보여 주려고 run 쪽에 단계별 최고를 함께 쌓는다(자정 R4).
     무한·타임어택·챌린지는 한 판이 한 S라 run.maxCombo에 그대로 쌓는다. */
  function trackCombo() {
    S.maxCombo = Math.max(S.maxCombo, S.combo);
    if (!run) return;
    if (mode === 'campaign') {
      run.stageMax[S.stageIdx] = Math.max(run.stageMax[S.stageIdx] || 0, S.maxCombo);
    } else {
      run.maxCombo = Math.max(run.maxCombo || 0, S.maxCombo);
    }
  }
  function runMaxCombo() {
    if (!run) return S ? S.maxCombo : 0;
    if (run.mode === 'campaign') {
      var m = 0;
      Object.keys(run.stageMax || {}).forEach(function (k) { m = Math.max(m, run.stageMax[k] || 0); });
      return Math.max(m, S ? S.maxCombo : 0);
    }
    return Math.max(run.maxCombo || 0, S ? S.maxCombo : 0);
  }
  function goodScore(base, n) {
    addScore(base + comboBonus(n));
    S.combo++; trackCombo();
    if (S.combo >= 3 && S.feverT <= 0) triggerFever();
    S.flash = 0.26; S.flashColor = '#fff0c9';
    bumpPill();
  }

  /* --- 표적 상태: 직선 위에 있는가 ------------------------------------- */
  function onLine(tp) {
    return Math.abs(S.aim.a * tp.x + S.aim.b - tp.y) < 1e-6;
  }
  function allOn() {
    var st = S.step;
    if (!st || st.type !== 'aim' || !S.aim) return false;
    for (var i = 0; i < st.targets.length; i++) if (!onLine(st.targets[i])) return false;
    return true;
  }

  /* --- 발사 ------------------------------------------------------------ */
  function fire() {
    if (!S || S.paused || S.sub.phase !== 'run' || !S.step || (S.readyT || 0) > 0) return;
    SFX.unlock();
    var st = S.step;
    if (st.type === 'aim') fireAim(st);
    else if (st.type === 'multi') fireMulti(st);
    else if (st.type === 'pick') { if (S.pick.pick >= 0) judgePick(S.pick.pick); }
    else if (st.type === 'tapdot') fireTapDot(st);
    else fireTapGrid(st);
  }

  function fireAim(st) {
    if (S.aim.done) return;
    if (allOn()) {
      S.aim.done = true;
      S.allOn = true;
      st.targets.forEach(function (tp) { burst(tp); });
      var gAim = S.score;
      addScore(110 + 25 * st.targets.length);
      S.gain = S.score - gAim;
      S.combo++; trackCombo();
      if (S.combo >= 3 && S.feverT <= 0) triggerFever();
      bumpPill();
      S.flash = 0.3; S.flashColor = '#ffe9a8';
      SFX.play('fire');
      setTimeout(function () { SFX.play('pierce'); }, 90);
      renderFeed('good', '명중 — ' + D.fmtAB(S.aim.a, S.aim.b), (st.note || '') + (st.steps ? '  ' + st.steps : ''), '');
      S.sub.phase = 'done';
      S.sub.doneT = 0.95;
      settleRound(true);
    } else {
      S.beam = { t: 0, atY: S.aim.b, dir: st.targets[0].y > S.aim.b ? 1 : -1 };
      SFX.play('fire');
      setTimeout(function () { SFX.play('beamMiss'); }, 60);
      var near = st.targets[0];
      var advice = 'a를 먼저 맞추고, b로 높이를 맞춰 보세요.';
      if (st.aLock) {
        var needB = near.y - S.aim.a * near.x;
        var dB = Math.round(needB - S.aim.b);
        var spanB = (st.bRange ? st.bRange[1] - st.bRange[0] : 10);
        advice = (Math.abs(needB - S.aim.b) > 1e-9 && Math.abs(dB) <= spanB)
          ? 'b 손잡이를 ' + Math.abs(dB) + '칸 ' + (dB > 0 ? '올려' : '내려') + ' 보세요.'
          : 'b 손잡이를 1칸씩 움직여 보세요.';
      } else if (st.bLock && Math.abs(near.x) > 1e-9) {
        var needA = (near.y - S.aim.b) / near.x;
        var dA = needA - S.aim.a;
        var spanA = (st.aRange ? st.aRange[1] - st.aRange[0] : 6);
        advice = (Math.abs(dA * 2 - Math.round(dA * 2)) < 1e-9 && Math.abs(dA) <= spanA)
          ? 'a 손잡이를 ' + Math.abs(dA) + '만큼 ' + (dA > 0 ? '올려' : '내려') + ' 보세요.'
          : 'a 손잡이를 0.5씩 움직여 보세요.';
      }
      S.sub.phase = 'wait';
      addMiss(st.code || 'func-value-miss', '빔이 표적을 비껴갔어요', advice + ' ' + (st.note || ''));
      whenUnpaused(function () {
        if (S.sub.phase !== 'wait') return;
        S.sub.phase = 'run';
        if (S.sub.wrongs >= 2) revealAndAdvance(st);
        else S.timeLeft = Math.max(6, S.clock * 0.62);
      }, 950);
    }
  }

  function fireMulti(st) {
    if (S.multi.phase !== 'idle') return;
    /* 아무 카드도 고르지 않고 발사하면 감점 대신 안내만 띄운다 — 첫 발사가 그냥 오답이 되지 않게 */
    var anySel = false;
    for (var a0 = 0; a0 < S.multi.sel.length; a0++) if (S.multi.sel[a0]) { anySel = true; break; }
    if (!anySel) { toast('일차함수 카드를 하나 이상 고르세요'); return; }
    var bad = -1, missing = false;
    for (var i = 0; i < st.opts.length; i++) {
      if (S.multi.sel[i] && !st.opts[i].ok) bad = i;
      if (!S.multi.sel[i] && st.opts[i].ok) missing = true;
    }
    if (bad < 0 && !missing) {
      S.multi.phase = 'ok';
      var gMul = S.score;
      addScore(140 + comboBonus(9));
      S.gain = S.score - gMul;
      S.combo++; trackCombo();
      if (S.combo >= 3 && S.feverT <= 0) triggerFever();
      SFX.play('pierce');
      S.flash = 0.26; S.flashColor = '#fff0c9';
      renderFeed('good', '판정 통과 — 일차함수 2장', (st.note || '') + (st.steps ? '  ' + st.steps : ''), '');
      S.sub.phase = 'done'; S.sub.doneT = 0.85;
      settleRound(true);
    } else {
      S.multi.phase = 'bad';
      var code = bad >= 0 ? (st.opts[bad].code || st.code) : (st.code || 'linear-misjudge');
      S.sub.phase = 'wait';
      addMiss(code, bad >= 0 ? '일차함수가 아닌 카드가 섞였어요' : '일차함수를 하나 놓쳤어요',
        (st.note || '') + (st.steps ? '  ' + st.steps : ''));
      whenUnpaused(function () {
        if (S.sub.phase !== 'wait') return;
        S.sub.phase = 'run';
        if (S.sub.wrongs >= 2) revealAndAdvance(st);
        else { S.multi.phase = 'idle'; S.timeLeft = Math.max(6, S.clock * 0.62); }
      }, 1000);
    }
  }

  function judgePick(i) {
    var st = S.step;
    if (!st || st.type !== 'pick' || S.pick.phase !== 'idle' || S.sub.phase !== 'run') return;
    S.pick.pick = i;
    var opt = st.opts[i];
    if (opt.ok) {
      S.pick.phase = 'ok';
      var gPick = S.score;
      addScore(100 + comboBonus(9));
      S.gain = S.score - gPick;
      S.combo++; trackCombo();
      if (S.combo >= 3 && S.feverT <= 0) triggerFever();
      SFX.play('pierce');
      S.flash = 0.26; S.flashColor = '#fff0c9';
      renderFeed('good', '판정 통과 — ' + stripTags(opt.label), (st.note || '') + (st.steps ? '  ' + st.steps : ''), '');
      S.sub.phase = 'done'; S.sub.doneT = 0.8;
      settleRound(true);
    } else {
      S.pick.phase = 'bad';
      S.sub.phase = 'wait';
      addMiss(opt.code || st.code || 'linear-misjudge', '판정이 반대예요',
        (st.note || '') + (st.steps ? '  ' + st.steps : ''));
      whenUnpaused(function () {
        if (S.sub.phase !== 'wait') return;
        S.sub.phase = 'run';
        if (S.sub.wrongs >= 2) revealAndAdvance(st);
        else { S.pick.phase = 'idle'; S.pick.pick = -1; S.timeLeft = Math.max(5, S.clock * 0.6); }
      }, 1000);
    }
  }

  function fireTapGrid(st) {
    if (!S.tap || S.tap.phase !== 'idle') return;
    var c = S.tap.cursor;
    var ans = st.answer;
    var ok = (c.x === ans.x && c.y === ans.y);
    if (st.type === 'tapx') ok = (c.x === ans.x);
    if (ok) {
      S.tap.phase = 'ok';
      S.tap.cursor = { x: ans.x, y: ans.y };
      var gTap = S.score;
      addScore(130 + comboBonus(9));
      S.gain = S.score - gTap;
      S.combo++; trackCombo();
      if (S.combo >= 3 && S.feverT <= 0) triggerFever();
      SFX.play('seal');
      S.flash = 0.3; S.flashColor = '#ffe9a8';
      burst({ x: ans.x, y: ans.y });
      renderFeed('good', (st.type === 'tapx' ? 'x절편' : '교점') + ' — ' + D.fmtPt(ans),
        (st.note || '') + (st.steps ? '  ' + st.steps : ''), '');
      S.sub.phase = 'done'; S.sub.doneT = 0.85;
      settleRound(true);
    } else {
      S.tap.phase = 'bad';
      var swapped = (c.x === ans.y && c.y === ans.x);
      S.sub.phase = 'wait';
      addMiss(swapped ? 'swap-xy' : (st.code || 'swap-xy'),
        swapped ? 'x와 y를 바꿔 찍었어요' : (st.type === 'tapx' ? 'x축을 벗어났어요' : '교점이 아니에요'),
        swapped ? '가로가 x, 세로가 y예요.' : ((st.note || '') + (st.steps ? '  ' + st.steps : '')));
      SFX.play('beamMiss');
      whenUnpaused(function () {
        if (S.sub.phase !== 'wait') return;
        S.sub.phase = 'run';
        if (S.sub.wrongs >= 2) revealAndAdvance(st);
        else { S.tap.phase = 'idle'; S.timeLeft = Math.max(6, S.clock * 0.62); }
      }, 950);
    }
  }

  function fireTapDot(st) {
    if (!S.tap || S.tap.phase !== 'idle') return;
    if (S.tap.pick < 0 || S.tap.pick === undefined) { toast('점 A · B 중 하나를 먼저 고르세요'); return; }
    var i = S.tap.pick;
    if (i === st.ok) {
      S.tap.phase = 'ok';
      var gDot = S.score;
      addScore(130 + comboBonus(9));
      S.gain = S.score - gDot;
      S.combo++; trackCombo();
      if (S.combo >= 3 && S.feverT <= 0) triggerFever();
      SFX.play('pierce');
      burst(st.dots[i]);
      renderFeed('good', '정답 — ' + D.fmtPt(st.dots[i]), (st.note || '') + (st.steps ? '  ' + st.steps : ''), '');
      S.sub.phase = 'done'; S.sub.doneT = 0.85;
      settleRound(true);
    } else {
      S.tap.phase = 'bad';
      S.sub.phase = 'wait';
      addMiss(st.code || 'swap-xy', '그 점은 직선 위에 없어요',
        (st.note || '') + (st.steps ? '  ' + st.steps : ''));
      whenUnpaused(function () {
        if (S.sub.phase !== 'wait') return;
        S.sub.phase = 'run';
        if (S.sub.wrongs >= 2) revealAndAdvance(st);
        else { S.tap.phase = 'idle'; S.tap.pick = -1; S.timeLeft = Math.max(6, S.clock * 0.62); }
        syncChips();
      }, 950);
    }
  }

  /* 통과 순간 캔버스 위로 잠깐 떠오르는 점수 글자 (+135 등) */
  function addFloat(text, x, y) {
    if (!S) return;
    S.texts.push({ s: text, x: x, y: y, t: 0, dur: 0.95 });
    if (S.texts.length > 4) S.texts.shift();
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
    /* 시도 횟수는 오답·시간 초과마다 addMiss가 이미 1씩 셌다 — 맞혔을 때만 이번 풀이 1회를 더한다.
       시간 초과 확인(정답 공개) 뒤에도 attempts를 또 더하면 한 문항을 두 번 센 셈이 된다(이중 집계 금지). */
    if (ok) {
      stt.attempts += 1;
      stt.correct++;
      if (S.sub.wrongs === 0) stt.firstTry++;
      if (run) {
        run.total++;
        run.attempts += 1;
        run.correct++;
        if (S.sub.wrongs === 0) run.firstTry++;
      }
    } else if (run) {
      run.total++;
    }
    if (ok) {
      S.solved++;
      addFloat('+' + (S.gain || 0), view.w / 2, B.y + Math.min(B.h * 0.28, 220));
      if (S.boss) {
        S.boss.hp = Math.max(0, S.boss.hp - 1);
        S.boss.hit = 0.35;
        SFX.play('bossHit');
        if (S.boss.hp === 0) setTimeout(function () { if (S && S.boss) SFX.play('bossDown'); }, 220);
      }
    }
    syncHud(); syncSide();
  }

  function hintOf(st) {
    if (!st) return '';
    if (st.type === 'aim') {
      return '정답은 ' + D.fmtAB(st.a, st.b) + ' · ' + (st.steps || '');
    }
    if (st.type === 'multi') {
      var okL = st.opts.filter(function (o) { return o.ok; }).map(function (o) { return o.label; }).join(' , ');
      return '정답은 ' + okL + '. ' + (st.steps || '');
    }
    if (st.type === 'pick') {
      var p = st.opts.filter(function (o) { return o.ok; })[0];
      return '정답은 ' + stripTags(p ? p.label : '') + '. ' + (st.steps || '');
    }
    if (st.type === 'tapdot') return '정답은 ' + D.fmtPt(st.dots[st.ok]) + '. ' + (st.steps || '');
    return '정답은 ' + D.fmtPt(st.answer) + '. ' + (st.steps || '');
  }

  function revealAndAdvance(st) {
    if (!S || S.phase !== 'run' || S.sub.phase !== 'run') return;
    S.sub.phase = 'done';
    S.sub.doneT = 1.7;
    if (st.type === 'aim') {
      S.aim.a = st.a; S.aim.b = st.b; S.aim.done = true; S.allOn = true;
      st.targets.forEach(function (tp) { burst(tp); });
    }
    if (st.type === 'tapdot') { S.tap.pick = st.ok; S.tap.phase = 'ok'; }
    if (st.type === 'tapx' || st.type === 'cross') { S.tap.cursor = { x: st.answer.x, y: st.answer.y }; S.tap.phase = 'ok'; }
    if (st.type === 'pick') { S.pick.pick = st.opts.findIndex(function (o) { return o.ok; }); S.pick.phase = 'ok'; }
    if (st.type === 'multi') { S.multi.sel = st.opts.map(function (o) { return !!o.ok; }); S.multi.phase = 'ok'; }
    settleRound(false);
    /* 보스전은 정답을 공개한 회차도 보스 체력을 1 칸 깎는다 — 정답으로 깎은 회차(settleRound(true))와
       합쳐 보스 체력이 문항 수만큼 정확히 0이 된다 */
    if (S.boss) {
      S.boss.hp = Math.max(0, S.boss.hp - 1);
      S.boss.hit = 0.35;
      if (S.boss.hp === 0) setTimeout(function () { if (S && S.boss) SFX.play('bossDown'); }, 220);
    }
    renderFeed('good', '정답 확인', hintOf(st), '');
    syncHud(); syncSide(); syncChips();
  }

  /* ------------------------------------------------------------------ 업데이트 */
  function update(dt) {
    if (!S || S.paused) return;
    S.t += dt;
    if (S.feverT > 0) { S.feverT -= dt; if (S.feverT <= 0) document.body.classList.remove('fever'); }
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 1.7);
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 1.9);
    if (S.boss && S.boss.hit > 0) S.boss.hit = Math.max(0, S.boss.hit - dt * 2);
    if (S.beam) { S.beam.t += dt; if (S.beam.t > 0.7) S.beam = null; }
    S.sparks.forEach(function (p) { p.t += dt; });
    S.sparks = S.sparks.filter(function (p) { return p.t < p.dur; });
    S.texts.forEach(function (p) { p.t += dt; });
    S.texts = S.texts.filter(function (p) { return p.t < p.dur; });

    /* 60초 타임어택 — 판이 시작된 뒤 실제로 흐른 시간으로 센다 */
    if (mode === 'timeattack') {
      S.limitT += dt;
      if (S.limitT >= 60) { endRun('time'); return; }
      /* [R6] 시작 유예(limitT < 0, 1.55초) 동안에는 첫 문제의 제한 시간·전환(정답 카드)도
         멈춘다 — 전에는 준비 유예(0.4초)가 끝나자마자 첫 문제 시계가 유예가 남은 1.15초
         동안 흘러, 유예를 다 읽기 전에 첫 문제 시간이 줄었다. 준비 유예 카운트만 줄인다 */
      if (S.limitT < 0) {
        if (S.sub.phase === 'run' && S.readyT > 0) S.readyT -= dt;
        return;
      }
    }

    if (S.sub.phase === 'done') {
      S.sub.doneT -= dt;
      if (S.sub.doneT <= 0) nextRound();
      return;
    }
    /* 오답 카드나 시간 초과 확인 카드를 보여 주는 동안('wait')에는 타이머·판정을 멈춘다 */
    if (S.sub.phase !== 'run') return;
    if (!S.step) return;
    if (S.readyT > 0) { S.readyT -= dt; return; }

    var wasOn = S.allOn;
    S.allOn = (S.step.type === 'aim') ? allOn() : false;
    if (S.step.type === 'aim' && S.allOn !== wasOn) {
      setPrompt(S.allOn ? (S.baseAsk + ' &nbsp;<b>— 발사!</b>') : S.baseAsk);
      if (S.allOn) SFX.play('select');
    }

    if (S.step.type === 'pick' && S.pick && S.pick.phase !== 'idle') return;
    S.timeLeft -= dt;
    if (S.timeLeft <= 0) { S.timeLeft = 0; timeOut(); }
  }

  function timeOut() {
    var st = S.step;
    if (S.sub.phase !== 'run') return;
    S.sub.phase = 'wait';            /* 확인 카드가 뜨는 동안 입력·타이머를 멈춘다(매 프레임 중복 오답 방지) */
    addMiss('time-out', '시간 초과 — 레이더가 식었어요', hintOf(st), 'timeout');
    /* 일시정지 창이 떠 있는 동안에는 정답 확인으로 넘어가지 않고, 다시 시작한 뒤에 넘긴다 —
       예전에는 멈춘 판 뒤에서 정답 확인·다음 문항으로 넘어가 버려 학생이 확인 카드를 놓쳤다. */
    whenUnpaused(function () {
      if (!S || S.phase !== 'run' || S.sub.phase !== 'wait') return;
      S.sub.phase = 'run';
      revealAndAdvance(st);
    }, 800);
  }
  /* 일시정지 중이면 풀릴 때까지 기다렸다가 실행.
     예약한 그 판·그 문항(S·S.step)이 아직 살아 있을 때만 실행하고, 일시정지 중이면
     S._defer에 넣어 두었다가 재개(closePause) 순간 이어서 실행한다(unit6-geom의 stepLater 방식).
     다시 시작·나가기 때는 closePause(true)로 버린다. */
  function whenUnpaused(fn, ms) {
    if (!S) return;
    var s0 = S, st0 = S.step;
    setTimeout(function () {
      if (S !== s0 || S.phase !== 'run' || S.step !== st0) return;
      if (S.paused) {
        (s0._defer = s0._defer || []).push(function () {
          if (S === s0 && S.phase === 'run' && S.step === st0) fn();
        });
        return;
      }
      fn();
    }, ms);
  }

  /* ------------------------------------------------------------------ 렌더 */
  function render() {
    var w = view.w, h = view.h;
    if (!S) { A.drawBackdropCached(ctx, w, h, view.tall, 0); return; }
    A.drawBackdropCached(ctx, w, h, view.tall, S.t);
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
    A.drawBoardCached(ctx, bb);
    S.hits = [];

    var st = S.step;
    var kind = !st ? 'aim' : (st.type === 'pick' || st.type === 'multi') ? st.type : (st.type === 'aim' ? 'aim' : 'tap');
    var L = A.layout(bb, view.tall, kind, st);
    A.deckHeader(ctx, bb, 'GRAPH RADAR · DECK ' + stageBadge(),
      mode === 'timeattack' ? Math.ceil(taLeft()) + 's' : Math.ceil(Math.max(0, S.timeLeft)) + 's');

    if (S.boss) {
      var strip = { x: B.x + B.w * 0.015, y: B.y + B.h * 0.012, w: B.w * 0.97, h: clamp(B.h * 0.092, 28, 48) };
      A.drawBossStrip(ctx, strip, S.boss, S.t);
    }
    if (!st || !S.round) { ctx.restore(); return; }

    A.drawProblemCard(ctx, L.problem, S.round.q, {
      tag: st.type === 'cross' ? 'BOSS · CROSSING' : 'GRAPH RADAR'
    });

    if (kind === 'aim') renderAim(L, st);
    else if (kind === 'tap') renderTap(L, st);
    else renderPlates(L, st);

    A.drawSparks(ctx, S.sparks);
    A.drawFloats(ctx, S.texts);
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
    var targets = st.targets.map(function (tp) {
      var on = S.aim ? onLine(tp) : false;
      var hide = (on || (S.aim && S.aim.done)) ? undefined : tp.hide;
      return { x: tp.x, y: tp.y, on: on, hit: S.aim.done ? 1 : 0, label: hide };
    });
    var g = A.drawRadar(ctx, L.radar, {
      gx: st.gx, gy: st.gy, t: S.t, hits: S.hits,
      line: { a: S.aim.a, b: S.aim.b },
      targets: targets,
      ghost: st.ghost, vguide: st.vguide,
      glow: S.allOn,
      beam: S.beam
    });
    S._radar = g;
    A.drawKnobs(ctx, L.console, {
      a: S.aim.a, b: S.aim.b,
      aLock: st.aLock, bLock: st.bLock,
      aRange: st.aRange, bRange: st.bRange,
      dragging: S.aim.drag,
      t: S.t, hits: S.hits, hitAll: S.allOn
    });
  }

  function renderTap(L, st) {
    var o = { gx: st.gx, gy: st.gy, t: S.t, hits: S.hits, cursor: S.tap.cursor, cursorState: S.tap.phase };
    if (st.type === 'tapdot') {
      o.dots = st.dots;
      o.dotSel = S.tap.pick;
      o.dotState = S.tap.phase === 'idle' ? null : st.dots.map(function (d, i) { return i === st.ok; });
      /* 후보 점 찍기에서는 커서를 방향키로 옮겼을 때만 보여 준다(점 위의 파란 링이 선택처럼 보이지 않게) */
      if (!S.tap.kbd) o.cursor = null;
    }
    if (st.type === 'cross') o.lines = st.lines;
    else o.line = st.line;
    S._radar = A.drawRadar(ctx, L.radar, o);
    /* 좁은 터치 화면(모바일)에서는 키보드 안내를 빼고 탭 동작만 보여 준다 — syncPadHint와 같은 기준 */
    var touchHint = window.innerWidth < 768;
    var msg = st.type === 'tapdot'
      ? (touchHint ? '점 A · B 를 탭해 고르고 발사하세요' : '점 A · B 를 탭해 고르고 발사하세요  ·  방향키 + Enter')
      : (touchHint ? '레이더를 탭해 격자점을 옮기고 발사하세요' : '레이더를 탭해 격자점을 옮기고 발사하세요  ·  방향키 + Enter');
    A.txt(ctx, msg, L.radar.x + L.radar.w / 2, L.radar.y + L.radar.h - 4, Math.min(10.5, L.radar.h * 0.035), '#5b7089', 700, 'center');
  }

  function renderPlates(L, st) {
    var i;
    if (st.type === 'pick') {
      for (i = 0; i < st.opts.length; i++) {
        var state = 'idle';
        if (S.pick.pick === i) state = S.pick.phase === 'ok' ? 'ok' : (S.pick.phase === 'bad' ? 'bad' : 'idle');
        if (S.pick.phase !== 'idle' && st.opts[i].ok) state = 'ok';
        A.drawPlate(ctx, L.plates[i], st.opts[i].label, {
          state: state, i: i, key: String(i + 1), line: st.opts[i].line, hits: S.hits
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
    /* 카드 아래 빈 자리가 남으면 이번 스테이지 개념을 한 줄 카드로 보여 준다 */
    if (L.plates && L.plates.length) {
      var lastP = L.plates[L.plates.length - 1];
      var botP = lastP.y + lastP.h;
      var spaceP = L.rest.y + L.rest.h - botP;
      if (spaceP >= 56) {
        A.drawConceptNote(ctx, { x: L.rest.x, y: botP + L.gap, w: L.rest.w, h: Math.min(spaceP - L.gap, 78) },
          stripTags(curStage().concept), '개념');
      }
    }
  }

  /* ------------------------------------------------------------------ HUD */
  function syncHud() {
    if (!el.hud_badge || !S) return;
    el.hud_badge.textContent = stageBadge();
    el.hud_name.textContent = stageName();
    /* 시간 글자도 여기서 바로 맞춘다 — syncHudLight(10프레임마다)만 맡으면 판을 시작한 뒤
       0.2초 가까이 앞 판의 시간("20"·"33초")이 남아 있다가 바뀐다 */
    if (el.hud_time) {
      el.hud_time.classList.add('on');
      el.hud_time.textContent = mode === 'timeattack'
        ? Math.ceil(taLeft()) + '초'
        : Math.ceil(Math.max(0, S.timeLeft)) + '초';
    }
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
  function syncTimer() {
    if (!S || !el.timerfill) return;
    var pct;
    if (mode === 'timeattack') pct = taLeft() / 60;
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
    var stg = curStage();
    el.side_guide_stage.textContent = (mode === 'campaign' ? stg.badge + ' ' + stg.name : stageName());
    el.side_guide.innerHTML =
      '<div class="pk-kv"><span>문항</span><b>' + (mode === 'campaign' ? (S.roundIdx + 1) + '/' + S.totalRounds : S.solved + 1) + '</b></div>' +
      '<div class="pk-kv"><span>목표</span><b>' + (S.step ? ({ aim: '손잡이 조준', pick: '판정', multi: '분류', tapx: 'x절편 찍기', tapdot: '지나는 점 찍기', cross: '교점 찍기' }[S.step.type] || '조준') : '—') + '</b></div>';
    /* R8: 사이드 패널 정답률도 리포트·클리어 카드와 같은 판(run) 전체 기준 — 이번 스테이지만의
       값이면 앞 스테이지에서 틀린 뒤 다음 스테이지에서 '—'나 100%로 보여 서로 어긋났다.
       (아직 한 번도 시도하지 않은 새 판은 '—') */
    var acc0 = (run && run.attempts) ? Math.round(run.correct / run.attempts * 100) : null;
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
      '<div class="pk-stat"><span>정답률</span><b>' + (acc0 === null ? '—' : acc0 + '%') + '</b></div>' +
      '<div class="pk-stat"><span>최고 콤보</span><b>' + runMaxCombo() + '</b></div>' +
      '<div class="pk-stat"><span>코어</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
    el.side_concept.innerHTML =
      '<div class="pk-concept">' + (stg.concept || '') + '</div>' +
      '<div class="pk-f pk-q"><b>이번 문항</b><em>' + esc(S.round ? S.round.q : '') + '</em></div>';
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
      cls = 'chips on five';
      /* 고정된 손잡이 칩은 흐리게 + 자물쇠 표시 — 눌러도 안 움직이는걸 "고장"으로 보지 않게 */
      var lkA = st.aLock ? ' lock' : '', lkB = st.bLock ? ' lock' : '';
      html = '<button class="chip' + lkA + '" data-act="aMinus" type="button"><b>' + (st.aLock ? '🔒' : '−') + '</b><span>기울기</span></button>' +
        '<button class="chip' + lkA + '" data-act="aPlus" type="button"><b>' + (st.aLock ? '🔒' : '+') + '</b><span>기울기</span></button>' +
        '<button class="chip' + lkB + '" data-act="bMinus" type="button"><b>' + (st.bLock ? '🔒' : '−') + '</b><span>절편</span></button>' +
        '<button class="chip' + lkB + '" data-act="bPlus" type="button"><b>' + (st.bLock ? '🔒' : '+') + '</b><span>절편</span></button>' +
        '<button class="chip scan" id="chip-fire" data-act="fire" type="button"><b>◉</b><span>발사</span></button>';
    } else if (st.type === 'multi') {
      cls = 'chips on two';
      html = '<button class="chip scan" id="chip-fire" data-act="fire" type="button"><b>◉</b><span>발사</span></button>' +
        '<button class="chip" data-act="clear" type="button"><b>↺</b><span>다시 고르기</span></button>';
    } else if (st.type === 'pick') {
      cls = 'chips on two';
      html = st.opts.map(function (o, i) {
        return '<button class="chip" data-act="opt' + i + '" type="button"><b>' + (i + 1) + '</b><span>' + esc(stripTags(o.label)) + '</span></button>';
      }).join('');
    } else if (st.type === 'tapx') {
      /* x절편은 x축 위(y = 0)에서만 고르므로 y 칩은 없다 */
      cls = 'chips on three';
      html = '<button class="chip" data-act="left" type="button"><b>◀</b><span>x</span></button>' +
        '<button class="chip" data-act="right" type="button"><b>▶</b><span>x</span></button>' +
        '<button class="chip scan" id="chip-fire" data-act="fire" type="button"><b>◉</b><span>발사</span></button>';
    } else if (st.type === 'tapdot') {
      /* 후보 점 A · B 중에서 고른다 — 격자 커서를 옮기는 상하좌우 칩 대신 점 선택 칩 두 개와 발사 */
      cls = 'chips on three';
      html = st.dots.map(function (d, i) {
        var nm = i === 0 ? 'A' : 'B';
        return '<button class="chip" data-act="dot' + i + '" type="button" aria-pressed="false"><b>' + nm + '</b><span>' + D.fmtPt(d) + '</span></button>';
      }).join('') +
        '<button class="chip scan" id="chip-fire" data-act="fire" type="button"><b>◉</b><span>발사</span></button>';
    } else {
      cls = 'chips on five';
      html = '<button class="chip" data-act="left" type="button"><b>◀</b><span>x</span></button>' +
        '<button class="chip" data-act="right" type="button"><b>▶</b><span>x</span></button>' +
        '<button class="chip" data-act="down" type="button"><b>▼</b><span>y</span></button>' +
        '<button class="chip" data-act="up" type="button"><b>▲</b><span>y</span></button>' +
        '<button class="chip scan" id="chip-fire" data-act="fire" type="button"><b>◉</b><span>발사</span></button>';
    }
    var sig = st ? st.type + '|' + (st.opts ? st.opts.length : '') + '|' + (st.targets ? st.targets.length : '') + '|' +
      (st.opts ? st.opts.map(function (o) { return stripTags(o.label); }).join('~') : '') + '|' +
      (st.dots ? st.dots.map(function (d) { return d.x + ',' + d.y; }).join('~') : '') + '|' +
      (st.type === 'aim' ? (st.aLock ? 'A' : '') + (st.bLock ? 'B' : '') : '') : '';
    if (sig !== S.chipsSig) {
      S.chipsSig = sig;
      el.chips.className = cls;
      el.chips.innerHTML = html;
    }
    /* tapdot — 고른 후보 점 칩에 .ok 표시 (판을 다시 그리지 않고 클래스만 바꿔 포커스를 지킨다) */
    if (st && st.type === 'tapdot' && S.tap) {
      var dbtns = el.chips.querySelectorAll('[data-act^="dot"]');
      for (var di = 0; di < dbtns.length; di++) {
        var dsel = parseInt(dbtns[di].getAttribute('data-act').slice(3), 10) === S.tap.pick;
        dbtns[di].classList.toggle('ok', dsel);
        dbtns[di].setAttribute('aria-pressed', dsel ? 'true' : 'false');
      }
    }
    syncPadHint(st);
    var f = document.getElementById('chip-fire');
    if (f) {
      var ready = (st && st.type === 'aim' && S.allOn) || (st && st.type === 'tapdot' && S.tap && S.tap.pick >= 0) || (st && st.type !== 'aim' && st.type !== 'tapdot');
      f.classList.toggle('hot', !!ready);
    }
  }

  /* 조작 안내 한 줄 — 스텝마다, 터치 기기에서는 터치 동작만 보여 준다 */
  function syncPadHint(st) {
    if (!el.padhint) return;
    var touch = window.innerWidth < 768;
    var ph = '';
    if (!st) ph = '';
    else if (touch) {
      ph = st.type === 'aim' ? '<b>손잡이를 밀어 표적에 맞춘 뒤 발사</b>'
        : st.type === 'pick' ? '<b>카드를 탭해 고르세요</b>'
          : st.type === 'multi' ? '<b>일차함수 카드를 모두 고르고 발사</b>'
            : st.type === 'tapdot' ? '<b>점 A · B 칩이나 점 자체를 탭한 뒤 발사</b>'
              : st.type === 'tapx' ? '<b>레이더나 ◀ ▶ 칩으로 x 자리를 옮긴 뒤 발사</b>'
                : '<b>레이더를 탭해 격자점을 옮긴 뒤 발사</b>';
    } else {
      ph = st.type === 'aim' ? '<b>손잡이를 밀어 조준</b><i>·</i><kbd>← →</kbd> 기울기 <i>·</i><kbd>↑ ↓</kbd> 절편 <i>·</i><kbd>Enter</kbd> 발사 <i>·</i><kbd>Esc</kbd> 일시정지'
        : st.type === 'pick' ? '<b>카드를 탭하거나</b> <kbd>1</kbd> <kbd>2</kbd> 고르기 <i>·</i><kbd>Esc</kbd> 일시정지'
          : st.type === 'multi' ? '<b>카드를 탭하거나</b> <kbd>1</kbd>~<kbd>4</kbd> 고르기 <i>·</i><kbd>Enter</kbd> 발사'
            : st.type === 'tapdot' ? '<b>점 A · B를 탭하거나</b> <kbd>1</kbd> <kbd>2</kbd> 고르기 <i>·</i><kbd>Enter</kbd> 발사'
              : st.type === 'tapx' ? '<b>레이더를 탭하거나</b> <kbd>← →</kbd> x 이동 <i>·</i><kbd>Enter</kbd> 발사 <i>·</i><kbd>Esc</kbd> 일시정지'
                : '<b>레이더를 탭해 격자점 이동</b><i>·</i><kbd>방향키</kbd> <i>·</i><kbd>Enter</kbd> 발사 <i>·</i><kbd>Esc</kbd> 일시정지';
    }
    if (el.padhint._sig !== ph) { el.padhint._sig = ph; el.padhint.innerHTML = ph; }
  }

  function chipAct(act) {
    /* 준비 유예(readyT) 동안은 캔버스·키보드처럼 칩 입력도 받지 않는다 — 전에는 칩만
       유예를 건너뛰어 판이 뜨자마자 발사·판정이 됐다 */
    if (!S || S.paused || S.phase !== 'run' || S.sub.phase !== 'run' || (S.readyT || 0) > 0) return;
    SFX.unlock();
    var st = S.step;
    if (!st) return;
    if (act === 'fire') { fire(); return; }
    if (act === 'clear') { if (st.type === 'multi') { S.multi.sel = S.multi.sel.map(function () { return false; }); S.multi.phase = 'idle'; SFX.play('click'); } return; }
    if (act === 'aMinus') { nudge('a', -0.5); return; }
    if (act === 'aPlus') { nudge('a', 0.5); return; }
    if (act === 'bMinus') { nudge('b', -1); return; }
    if (act === 'bPlus') { nudge('b', 1); return; }
    if (act.indexOf('opt') === 0) { judgePick(parseInt(act.slice(3), 10)); return; }
    if (act.indexOf('dot') === 0) {
      if (st.type !== 'tapdot' || !S.tap || S.tap.phase !== 'idle') return;
      var di2 = parseInt(act.slice(3), 10);
      if (!st.dots[di2]) return;
      S.tap.pick = di2;
      S.tap.cursor = { x: st.dots[di2].x, y: st.dots[di2].y };
      S.tap.kbd = true;
      SFX.play('select');
      syncChips();
      return;
    }
    if (act === 'left') { moveCursor(-1, 0); return; }
    if (act === 'right') { moveCursor(1, 0); return; }
    if (act === 'up') { moveCursor(0, 1); return; }
    if (act === 'down') { moveCursor(0, -1); return; }
  }

  function nudge(key, dv) {
    var st = S.step;
    if (!st || st.type !== 'aim' || !S.aim || S.aim.done) return;
    if (key === 'a' && st.aLock) { toast('이번 라운드는 기울기가 고정되어 있어요'); return; }
    if (key === 'b' && st.bLock) { toast('이번 라운드는 절편이 고정되어 있어요'); return; }
    var range = (key === 'a' ? (st.aRange || [-3, 3]) : (st.bRange || [-5, 5]));
    var v = clamp(Math.round((S.aim[key] + dv) * 2) / 2, range[0], range[1]);
    if (Math.abs(v - S.aim[key]) > 1e-9) { S.aim[key] = v; SFX.play('tick'); }
  }

  function moveCursor(dx, dy) {
    if (!S || !S.step || !S.tap || S.tap.phase !== 'idle' || S.sub.phase !== 'run') return;
    var st = S.step;
    if (st.type === 'pick' || st.type === 'multi' || st.type === 'aim') return;
    var gx = st.gx || [-1, 6], gy = st.gy || [-5, 6];
    var c = S.tap.cursor;
    c.x = clamp(c.x + dx, Math.ceil(gx[0]), Math.floor(gx[1]));
    c.y = clamp(c.y + dy, Math.ceil(gy[0]), Math.floor(gy[1]));
    if (st.type === 'tapdot') {
      S.tap.pick = -1;
      S.tap.kbd = true;
      st.dots.forEach(function (d, i) { if (d.x === c.x && d.y === c.y) S.tap.pick = i; });
      syncChips();
    }
    if (st.type === 'tapx') c.y = 0;
    SFX.play('move');
  }

  /* ------------------------------------------------------------------ 클리어 */
  function accNow() { return S && S.stageStats.attempts ? S.stageStats.correct / S.stageStats.attempts : 1; }

  function stageClear() {
    if (!S || S.phase === 'clear') return;
    S.phase = 'clear';
    if (S.boss) S.boss.hp = 0;          /* 보스전이 끝나면 체력 표시를 0으로 정리 */
    SFX.play('clear');
    S.score += 180 + Math.max(0, S.energy) * 25;
    run.stages.push({
      badge: curStage().badge, name: curStage().name,
      firstTry: S.stageStats.firstTry, total: S.stageStats.total,
      attempts: S.stageStats.attempts, correct: S.stageStats.correct
    });
    var lk = lvKey();
    save.stageLv[lk] = Math.max(save.stageLv[lk] || 0, S.stageIdx + 1);
    /* R8: 지금까지의 누적 걸린 시간을 단계별로 남긴다 — 타이틀에서 이어하기로 돌아와도
       마지막 구간만 재지 않고 앞서 깬 스테이지들의 시간까지 합쳐 보여 준다.
       아래 writeSave·writeFinalBest보다 먼저 넣어야 클리어 직후 기기에 저장된다 */
    save.elapsedLv = cleanElapsed(save.elapsedLv);
    save.elapsedLv[lk] = Math.round(Math.min(ELAPSED_CAP, elapsed()));
    /* R9: 클리어 화면에서 머문 시간은 '걸린 시간'에 넣지 않는다 — 클리어 순간의 누적값을 붙잡아 둔다 */
    run.clearMs = save.elapsedLv[lk];
    var list = stageList();
    if (S.stageIdx + 1 >= list.length) { save.clearedLv[lk] = true; run.cleared = true; writeFinalBest(); }
    var sb = save.stageBestLv[lk] || (save.stageBestLv[lk] = {});
    var prev = sb[S.stageIdx];
    if (!prev || S.score > prev.score) sb[S.stageIdx] = { score: S.score, grade: gradeOf(accNow(), S.score) };
    /* 스테이지 클리어 시점에도 오개념을 저장한다 — 마지막 스테이지 완주 때만 저장하면
       중간 클리어 화면의 '아케이드 홈'으로 나가거나 창을 닫을 때 그때까지 틀린 오개념이
       통째로 사라졌다 */
    flushMisses();
    writeSave();
    var last = S.stageIdx + 1 >= list.length;
    run.carry = S.score;
    /* R8: 클리어 카드의 정답률·최고 콤보도 사이드 패널·이어지는 리포트(인증서)와 같은 판(run)
       전체 기준 — 전에는 이번 스테이지 값(accNow·S.maxCombo)만 보여, ②에서 한 번 틀린 뒤
       클리어 75%·콤보 3 vs 바로 이어지는 리포트 86%처럼 어긋났다 */
    var acc = run.attempts ? run.correct / run.attempts : accNow();
    el.clear_badge.textContent = last ? '★' : curStage().badge;
    el.clear_title.textContent = last ? '5단원 클리어 — 레이더 완전 개방!' : '스테이지 클리어';
    el.clear_conc.innerHTML = last
      ? (level === 1
        ? '다섯 스테이지를 모두 통과했어요. <b>함수값</b>·<b>a·b 손잡이</b>·<b>x절편·평행</b>·<b>평행이동</b>까지 차근차근 확인했습니다.'
        : '다섯 스테이지를 모두 통과했어요. <b>함수값</b>부터 <b>a·b 손잡이</b>, <b>x절편·평행</b>, <b>교점</b>까지 손으로 조준했습니다.')
      : '표적 <b>' + S.solved + '개</b>를 꿰뚫고 다음 레이더가 열렸어요.<br><span style="font-size:12.5px;color:#7d8da6">방금 확인한 개념 — ' + esc(stripTags(curStage().concept)) + '</span>';
    el.clear_rows.innerHTML =
      '<div><span>점수</span><b>' + S.score + '</b></div>' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '<em>%</em></b></div>' +
      '<div><span>최고 콤보</span><b>' + runMaxCombo() + '</b></div>' +
      '<div><span>꿰뚫음</span><b>' + S.solved + '<em>개</em></b></div>';
    el.btn_clear_next.textContent = last ? '수업 리포트 →' : '다음 스테이지 →';
    el.btn_clear_next.dataset.last = last ? '1' : '0';
    el.btn_clear_report.style.display = last ? 'none' : '';
    show('clear');
  }

  function endRun(reason) {
    if (!S || S.phase === 'clear') return;
    /* 무한·챌린지의 코어 소진 예약(700ms)이 일시정지 중에 닿으면, 멈춘 판 위로 리포트가 뜨면서
       일시정지 창이 그대로 남는 일이 있었다 — 리포트로 넘어가기 전에 일시정지를 닫는다.
       미뤄 둔 콜백은 버린다(noFlush) — 이 판은 어차피 끝난다 */
    if (S.paused) closePause(true);
    S.phase = 'clear';
    /* 무한·챌린지에서 코어가 다 닳아 끝난 마지막 문항도 문항 수에 넣는다 —
       빠지면 정답률(시도 기준)과 '첫 시도 정답 2/2'의 분모가 서로 어긋났다 */
    /* 코어 소진(line) 또는 60초 종료(time) 순간, 오답·시간 초과를 이미 한 번 겪어 attempts에 들어간 문항이
       아직 정산 전이면 문항 수(total)에도 함께 센다 — 빠지면 '첫 시도 정답 X/Y'의 분모가 시도 기준
       정답률과 어긋난다(무한·챌린지의 line 처리와 같은 기준). 타임어택에서 한 번도 시도하지 않은 문항은
       세지 않는다(wrongs === 0). */
    if (S.sub && !S.sub.settled && (reason === 'line' || (reason === 'time' && S.sub.wrongs > 0))) {
      S.sub.settled = true;
      S.stageStats.total++;
      if (run) run.total++;
    }
    SFX.play(reason === 'line' ? 'hurt' : 'clear');
    run.stages.push({
      badge: stageBadge(), name: stageName(),
      firstTry: S.stageStats.firstTry, total: Math.max(1, S.stageStats.total),
      attempts: S.stageStats.attempts, correct: S.stageStats.correct
    });
    run.elapsedMs = mode === 'timeattack' ? S.limitT * 1000 : elapsed();
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S.score);
    run.newRecord = false;
    /* R9: 0점으로 끝난 판도 타임어택·무한은 첫 기록으로 남긴다 — 리포트·타이틀·기록실이
       '아직 기록 없음' 대신 0점 기록을 보여 주게(0점에는 등급 없음·신기록 리본은 켜지 않는다) */
    if (mode === 'timeattack') {
      if (!hasOwn(save.ta, 'score') || S.score > save.ta.score) {
        save.ta = (S.score > 0) ? { score: S.score, grade: grade, accuracy: acc, solved: S.solved }
          : { score: 0, accuracy: acc, solved: S.solved };
        run.newRecord = S.score > 0;
      }
    } else if (mode === 'endless') {
      if (!hasOwn(save.endless, 'score') || S.score > save.endless.score) {
        save.endless = (S.score > 0) ? { score: S.score, solved: S.solved } : { score: 0, solved: S.solved };
        run.newRecord = S.score > 0;
      }
    } else if (mode === 'challenge') {
      if (S.solved > (save.challenge.solved || 0) || S.score > (save.challenge.score || 0)) {
        run.newRecord = S.solved > 0 || S.score > 0;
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
      var cb = curBest();
      if (run.mode === 'campaign' && score > (cb.score || 0)) {
        save.bestLv[lvKey()] = { score: score, grade: gradeOf(acc, score), accuracy: acc };
        run.newRecord = true;          /* 동점은 신기록이 아니다 */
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
     스테이지 클리어·최종 리포트 때만 저장하면 판 도중 일시정지→나가기, 비캠페인 '처음부터 다시',
     중간 스테이지 클리어 뒤 이탈, 창 닫기·새로고침 때 그때까지 틀린 오개념이 사라졌다.
     나갈 때·다시 시작할 때도 불러 주고, 바뀐 것이 있을 때만 저장한다(이중 집계 없음). */
  function flushMisses() {
    if (!run) return false;
    run.missMark = run.missMark || {};
    var changed = false;
    Object.keys(run.misses || {}).forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(D.CODES, k)) return;
      var d = (run.misses[k] || 0) - (run.missMark[k] || 0);
      if (d > 0) { save.misses[k] = Math.min(9999, (save.misses[k] || 0) + d); changed = true; }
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
  /* R9: 0점 기록과 '기록 없음'을 가른다 — 타임어택·무한은 0점 완주 첫 판도 score:0 기록으로 남는다 */
  function modeHasRecord(m) {
    if (m === 'timeattack') return hasOwn(save.ta, 'score');
    if (m === 'endless') return hasOwn(save.endless, 'score');
    if (m === 'challenge') return !!(save.challenge && save.challenge.solved);
    return !!curBest().score;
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
        ? (run.mode === 'timeattack' ? '⏱ 60초 타임어택' : (run.mode === 'endless' ? '∞ 무한 조준' : '★ 챌린지'))
        : (lastRow ? lastRow.badge + ' ' + lastRow.name + '까지' : '기록 없음'));
    /* 지도교사 한 줄은 미리 esc하지 않는다 — 공용 리포트 모듈(ArcadeReport의 rich 정제)이
       본문 전체를 한 번 이스케이프한 뒤 <b>·<em>·<small>만 되살린다. 여기서 esc까지 하면
       오개념 노트의 따옴표·기호가 &quot; → &amp;quot;처럼 두 번 이스케이프된다(c37b9b5 정제 회귀).
       또 한 문제도 꿰뚫지 못한 판(타임어택 0점·챌린지 첫 실수·무한 코어 소진)은 시간 초과
       오개념 하나를 지목하기 전에 판을 통째로 못 풀었다고 먼저 짚는다. */
    var teacher;
    if (!run.attempts || run.correct === 0) {
      teacher = '이번 판에는 표적을 하나도 꿰뚫지 못했어요. <b>기울기와 y절편 두 손잡이</b>부터 다시 짚어 주세요.';
    } else if (misses.length && misses[0].code === 'time-out') {
      teacher = '시간 초과가 가장 많았어요. <b>손잡이를 크게 움직여 방향부터</b> 잡게 해 주세요.';
    } else if (misses.length) {
      teacher = '오늘은 <b>' + misses[0].label + '</b> 하나만 다시 짚어 주세요. ' + ((D.CODES[misses[0].code] || {}).note || '');
    } else {
      teacher = '한 번에 표적을 다 꿰뚫었어요. <b>기울기가 방향을, 절편이 높이를 정한다</b>는 것을 학생이 직접 설명하게 해 보세요.';
    }
    window.ArcadeReport.mount(el.report_mount, {
      title: run.mode === 'campaign' ? (run.cleared ? '수업 마무리 리포트' : '수업 중간 리포트')
        : (run.mode === 'timeattack' ? '60초 타임어택 리포트' : (run.mode === 'endless' ? '무한 조준 리포트' : '챌린지 리포트')),
      unitLabel: '중2 5단원 · 일차함수',
      modeLabel: (run.mode === 'campaign' ? '수업 모드' : (run.mode === 'timeattack' ? '타임어택' : (run.mode === 'endless' ? '무한 조준' : '챌린지')))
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
        { label: '꿰뚫은 표적', value: run.correct + '개' },
        { label: '최고 콤보', value: runMaxCombo() + '연속' },
        { label: '남은 코어', value: (S && mode !== 'timeattack' ? S.energy + '/' + S.maxEnergy : '—') }
      ]
    });
    var score = S ? S.score : 0;
    var modeBest = bestOf(run.mode);
    var isNew = !!run.newRecord && score > 0;
    /* 저장된 최고가 없는 첫 0점 판(타임어택 시간 종료·무한 코어 소진·챌린지 첫 실수)은
       '이 모드 최고 0점'처럼 기록이 있는 척하지 않는다 */
    var bestShown = Math.max(modeBest, score);
    /* 캠페인은 5스테이지를 다 돌아야 최고 기록(bestLv)으로 저장된다 — 스테이지 중간 리포트에서는
       아직 저장되지 않은 부분 점수를 '이 모드 최고'라고 부르지 않는다(타이틀·기록실에는 기록이 없다) */
    var midCampaign = (run.mode === 'campaign' && !run.cleared);
    var certBest = midCampaign
      ? (score > 0 ? '이번 판 ' + score + '점 · 5스테이지 완주하면 최고 기록으로 저장돼요' : '아직 이 모드 기록이 없어요')
      : (modeHasRecord(run.mode) ? '이 모드 최고 ' + bestShown + '점' : '아직 이 모드 기록이 없어요');
    el.report_cert.innerHTML =
      '<div class="cert">' +
        (isNew ? '<span class="cert-new">NEW BEST</span>' : '') +
        '<div class="cert-top"><span>PICKLE ARCADE · G2 UNIT 5</span><span>기울기 레이저 조준</span></div>' +
        '<div class="cert-grade" data-grade="' + esc(grade) + '">' + esc(grade) + '</div>' +
        '<div class="cert-score">' + score + '<span>점</span></div>' +
        '<div class="cert-rows">' +
          '<div><span>정답률</span><b>' + Math.round(acc * 100) + '%</b></div>' +
          '<div><span>첫 시도 정답</span><b>' + run.firstTry + '/' + run.total + '</b></div>' +
          '<div><span>최고 콤보</span><b>' + runMaxCombo() + '</b></div>' +
        '</div>' +
        '<div class="cert-foot">' + new Date().toLocaleDateString('ko-KR') + ' · 이 기기에만 저장됨</div>' +
        '<div class="cert-best">' + certBest + '</div>' +
      '</div>';
    el.record_ribbon.classList.toggle('on', !!isNew);
    /* [R6] 타임어택·무한·챌린지 리포트에는 스테이지가 없다 — 버튼 문구를 실제 동작(타이틀로)에 맞춘다 */
    if (el.btn_report_stage) el.btn_report_stage.textContent = run.mode === 'campaign' ? '스테이지 선택' : '타이틀로';
    if (run.mode === 'campaign') {
      if (midCampaign) {
        el.report_best.textContent = levelInfo().name + ' 진행 ' + progStage() + '/' + list.length + ' · '
          + (curBest().score ? levelInfo().name + ' 수업 최고 ' + curBest().score + '점 · ' + (curBest().grade || '-') + '등급' : '5스테이지 완주하면 수업 최고 기록이 저장돼요');
      } else {
        el.report_best.textContent = levelInfo().name + ' 수업 최고 ' + bestShown + '점 · ' + (curBest().grade || grade) + '등급 · ' + levelInfo().name + ' 진행 ' + progStage() + '/' + list.length;
      }
    } else if (!modeHasRecord(run.mode)) {
      el.report_best.textContent = (run.mode === 'timeattack' ? '타임어택' : (run.mode === 'endless' ? '무한 조준' : '챌린지'))
        + ' 아직 기록이 없어요 — 한 문제라도 꿰뚫으면 기록돼요.';
    } else {
      el.report_best.textContent = (run.mode === 'timeattack' ? '타임어택' : (run.mode === 'endless' ? '무한 조준' : '챌린지'))
        + ' 최고 ' + modeBest + '점 · ' + levelInfo().name + ' 진행 ' + progStage() + '/' + list.length
        + (curBest().score ? ' · 수업 모드 최고 ' + curBest().score + '점' : '');
    }
  }

  /* ---------------------------------------------------------------- 난이도 선택
     타이틀의 1단계(쉬움)/2단계(도전) — 잠금 없이 둘 다 바로 고른다(중1 2단원·중2 4단원과 같은 UX).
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
    /* 단계를 바꾸어도 저장은 level·levelPicked만 바꾼다 — 진행(stageLv)·클리어(clearedLv)·최고(bestLv)는
       두 단계의 값이 그대로 남고, writeSave의 syncSummary가 최상위 요약값을 두 단계 최대·OR·최고점으로 다시 합친다 */
    if (!quiet) { save.level = next; save.levelPicked = true; writeSave(); }
    if (next === level) { refreshDiffUI(); return; }
    level = next;
    refreshDiffUI();
    paintTitle();
    if (!quiet) toast(levelInfo().name + ' · ' + levelInfo().tag + ' — ' + levelInfo().note);
  }
  /* ---------------------------------------------------------------- 타이틀 */
  function paintTitle() {
    var parts = [];
    var cb = curBest(), ob = otherBest(), lvnm = levelInfo().name;
    if (cb.score) parts.push(lvnm + ' 최고 <b>' + esc(cb.score) + '점</b>' + (cb.grade ? ' ' + esc(cb.grade) + '등급' : ''));
    /* R9: 기록 줄이 길어져 844 높이 폰·720 높이 PC에서 한 줄 더 접혀 넘쳤다 — 현재 단계 이름을
       반복하지 않고('1단계 최고 … · 진행 5/5') 등급 앞 ' · '도 줄여 같은 정보를 짧게 보여 준다 */
    if (progStage() > 0) parts.push((cb.score ? '' : lvnm + ' ') + '진행 <b>' + progStage() + '/' + stageList().length + '</b>' + (progCleared() ? ' (완주)' : ''));
    if (ob.score) parts.push((lvnm === '1단계' ? '2단계' : '1단계') + ' 최고 <b>' + esc(ob.score) + '점</b>' + (ob.grade ? ' ' + esc(ob.grade) + '등급' : ''));
    /* R9: 0점 완주도 타임어택·무한은 첫 기록으로 남는다(score 키 존재) — 타이틀에 그대로 표시 */
    if (save.ta && hasOwn(save.ta, 'score')) parts.push('타임어택 <b>' + esc(save.ta.score) + '점</b>');
    if (save.endless && hasOwn(save.endless, 'score')) parts.push('무한 <b>' + esc(save.endless.score) + '점</b>');
    if (save.challenge && save.challenge.solved) parts.push('챌린지 <b>' + esc(save.challenge.solved) + '문항</b>');
    el.title_best.innerHTML = parts.length ? parts.join(' · ') : '아직 기록이 없어요 — 첫 표적을 꿰뚫어 보세요.';
    /* 완주한 단계에서는 '이어하기'를 숨긴다 — 남은 스테이지가 없는데 다시 열면 ①부터 새 판이 된다.
       진행이 5/5인데 완주 표시가 없는 손상·옛 저장값도 이어하기를 숨긴다(startIdx가 ①로 돌아가므로). */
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
    var sbLv = curStageBest();
    var stageBars = stageList().map(function (st, i) {
      var b = sbLv[i];
      var r = b ? clamp((b.score || 0) / 2600, 0, 1) : 0;
      var cls = r >= 0.8 ? 'fill' : (r >= 0.55 ? 'fill mid' : 'fill low');
      return '<div class="rec-bar"><span class="nm">' + st.badge + ' ' + esc(st.short || st.name) + '</span>' +
        '<span class="track"><span class="' + cls + '" style="width:' + Math.round(r * 100) + '%"></span></span>' +
        '<span class="v">' + (b ? esc(b.score) + '점' : '—') + '</span></div>';
    }).join('');
    el.records_mount.innerHTML =
      '<div class="rec-grid">' +
        '<div class="rec-card"><h4>🎓 수업 모드 최고 · ' + levelInfo().name + '(' + levelInfo().tag + ')</h4><div class="big"><b>' + esc(curBest().score || 0) + '</b><span>점</span>' +
          '<span class="grade">' + esc(curBest().grade || '-') + '</span></div>' +
          '<p>정답률 ' + (curBest().accuracy ? Math.round(curBest().accuracy * 100) : 0) + '% · 진행 ' + progStage() + '/' + stageList().length + (progCleared() ? ' (완주)' : '') + '</p>' +
          (otherBest().score ? '<p class="rec-other">' + (levelInfo().name === '1단계' ? '2단계' : '1단계') + ' 최고 ' + esc(otherBest().score) + '점 · ' + esc(otherBest().grade || '-') + '등급</p>' : '') + '</div>' +
        '<div class="rec-card"><h4>⏱ 60초 타임어택</h4><div class="big"><b>' + esc(save.ta.score || 0) + '</b><span>점</span>' +
          '<span class="grade">' + esc(save.ta.grade || '-') + '</span></div>' +
          '<p>표적 ' + esc(save.ta.solved || 0) + '개 꿰뚫음' + (hasOwn(save.ta, 'score') && !save.ta.grade ? ' · 아직 등급 없음' : '') + '</p></div>' +
        '<div class="rec-card"><h4>∞ 무한 조준</h4><div class="big"><b>' + esc(save.endless.score || 0) + '</b><span>점</span></div>' +
          '<p>표적 ' + esc(save.endless.solved || 0) + '개 꿰뚫음</p></div>' +
        '<div class="rec-card"><h4>★ 챌린지</h4><div class="big"><b>' + esc(save.challenge.solved || 0) + '</b><span>문항</span></div>' +
          '<p>최고 ' + esc(save.challenge.score || 0) + '점 · 실수 1회면 종료</p></div>' +
        '<div class="rec-card rec-wide"><h4>🚩 스테이지별 최고 · ' + levelInfo().name + '</h4><div class="rec-bars">' + stageBars + '</div></div>' +
        '<div class="rec-card rec-wide"><h4>🚨 누적 오개념</h4>' +
          (top.length ? '<div class="rec-miss">' + top.map(function (k) {
            var c = D.CODES[k] || { label: k, note: '' };
            return '<div><b>' + esc(c.label) + '</b><span>' + esc(c.note || '') + '</span><em>' + m[k] + '회</em></div>';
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
    /* 손잡이를 끌던 중에 일시정지하면 끌기 상태를 놓아 준다 — 다시 시작한 뒤 누르지 않은 채
       움직였을 때 손잡이가 따라오던 고착을 막는다 */
    if (S.aim) { S.aim.drag = null; S.aim.dragId = null; }
    run.pauseStart = now();
    el.pause.classList.add('on');
    syncModalInert();
    el.pause_stage.textContent = stageBadge() + ' ' + stageName();
    el.pause_score.textContent = S.score + '점';
    /* [R9] 일시정지 카드도 클리어·사이드·리포트와 같은 판(run) 전체 기준 — 정답률·최고 콤보를
       판 전체 값으로 보여 준다(전에는 지금 콤보 S.combo만 있어 화면마다 달라 보였다) */
    var pauseAcc = Math.round((run && run.attempts ? run.correct / run.attempts : 1) * 100);
    el.pause_rows.innerHTML =
      '<div><span>정답률</span><b>' + pauseAcc + '%</b></div>' +
      '<div><span>최고 콤보</span><b>' + runMaxCombo() + '</b></div>' +
      '<div><span>코어</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
    el.btn_pause_sound.textContent = SFX.enabled() ? '소리 끄기' : '소리 켜기';
    if (el.btn_pause_restart) el.btn_pause_restart.textContent = mode === 'campaign' ? '이 스테이지 다시' : '처음부터 다시';
    /* 키보드 사용자가 일시정지 창 안에서 바로 조작하게 '계속하기'로 포커스를 옮긴다 */
    try { if (el.btn_resume) el.btn_resume.focus(); } catch (e) {}
    SFX.play('pause');
  }

  function closePause(noFlush) {
    if (!S || !S.paused) return;
    S.paused = false;
    if (run.pauseStart) { run.pauseMs += now() - run.pauseStart; run.pauseStart = 0; }
    el.pause.classList.remove('on');
    syncModalInert();                  /* 다시 시작·나가기(noFlush) 경로에서도 배경 잠금은 반드시 푼다 */
    /* 일시정지 창 안에 있던 포커스가 사라진 버튼에 남아 엉뚱한 곳이 눌리지 않게 내려놓는다.
       열었던 HUD 버튼(⏸·✕)으로 되돌리지도 않는다 — 준비 시간(readyT)에 Enter/Space가 그 버튼을
       눌러 일시정지가 다시 열린다(unit6-geom 방식) */
    try { if (document.activeElement && el.pause.contains(document.activeElement)) document.activeElement.blur(); } catch (e) {}
    modalFocus = null;
    lastTs = 0;
    /* 일시정지 중에 미뤄 둔 전환(오답 확인·정답 공개·코어 소진 종료)을 재개하자마자 실행.
       다시 시작·나가기에서는 버린다(noFlush). */
    var q = S._defer;
    S._defer = null;
    if (q && !noFlush) q.forEach(function (f) { f(); });
  }

  /* ------------------------------------------------------------------ 모달 포커스
     모달(도움말·일시정지)이 떠 있을 때 Tab 포커스가 그 안에서만 돌게 한다.
     예전에는 Tab이 뒤 화면의 HUD·보드 칩 버튼으로 빠져나가,
     · 일시정지에서 '나가기'에 포커스가 간 채 Enter를 누르면 나가기가 아니라 계속하기가 됐고,
     · 일시정지 중 포커스된 칩을 Space로 누르면 멈춘 판인데도 입력이 들어갔으며,
     · 도움말이 열린 타이틀 화면에서 Tab이 뒤의 '출발'·모드 카드로 빠져 포커스가 가려졌다. */
  /* 모달(도움말·일시정지)을 열기 전 포커스를 기억해 두었다가, 닫힐 때 그 자리로 돌려놓는다 —
     키보드 사용자가 모달을 닫은 뒤 다시 그 버튼에서 이어서 조작할 수 있게 */
  /* 모달이 열린 동안 배경을 inert로 잠근다 — 포인터·Tab·스크린리더가 뒤 화면으로 새지 않게.
     도움말(#help)은 .app 밖에 있어 .app을, 일시정지(#pause)는 .app 안(.play-shell 옆)에 있어
     .play-shell을 잠근다. inert 미지원 환경은 focusin 가드가 모달 안으로 포커스를 돌려놓는다. */
  function setInert(node, on) {
    if (node && 'inert' in node) { try { node.inert = !!on; } catch (e) {} }
  }
  function topModal() {
    if (el.pause && el.pause.classList.contains('on')) return el.pause;
    if (el.help && el.help.classList.contains('on')) return el.help;
    return null;
  }
  function syncModalInert() {
    var helpOn = !!(el.help && el.help.classList.contains('on'));
    var pauseOn = !!(el.pause && el.pause.classList.contains('on'));
    setInert(document.querySelector('.app'), helpOn);
    setInert(document.querySelector('.play-shell'), pauseOn);
  }
  var modalFocus = null;
  function rememberFocus() {
    var a = document.activeElement;
    modalFocus = (a && a !== document.body && a !== document.documentElement) ? a : null;
  }
  function restoreFocus() {
    var f = modalFocus;
    modalFocus = null;
    if (!f || !f.focus || !document.contains(f)) return;
    try { if (f.offsetParent !== null || f === document.activeElement) f.focus(); } catch (e) {}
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
  /* 탭·클릭으로 보이는 버튼·링크에 포커스가 있으면 Enter를 그 버튼에 양보한다 —
     타이틀의 모드 카드·사운드·도움말 버튼과 인트로의 '← 나가기', 클리어 화면의 '아케이드 홈'
     에서 Enter가 기본 동작(출발·다음 스테이지)으로 가로채지지 않게. 화면이 바뀌며 숨은
     버튼에 남은 포커스는 offsetParent가 null이라 걸러진다. */
  function focusedControl() {
    var a = document.activeElement;
    return !!(a && a !== document.body && a.offsetParent !== null && (a.tagName === 'BUTTON' || a.tagName === 'A'));
  }
  function openHelp() {
    if (!el.help) return;
    rememberFocus();
    el.help.classList.add('on');
    syncModalInert();
    try { if (el.btn_help_close) el.btn_help_close.focus(); } catch (e) {}
  }
  function closeHelp() {
    if (!el.help) return;
    el.help.classList.remove('on');
    syncModalInert();                  /* inert를 먼저 풀어야 아래 포커스 복귀가 배경 버튼에 먹는다 */
    try { if (el.btn_help_close) el.btn_help_close.blur(); } catch (e) {}
    restoreFocus();
  }

  function restartStage() {
    if (!S) return;
    /* 타임어택·무한·챌린지 '처음부터 다시' — 버린 판에서 틀린 오개념은 기록실에 남긴다.
       캠페인 '이 스테이지 다시'는 아래에서 이번 스테이지 몫을 되돌린다. */
    if (mode !== 'campaign') flushMisses();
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
      /* 다시 시작한 스테이지의 콤보 기록도 버린다 — 이전 판에서 쌓은 최고 콤보가 남지 않게 */
      if (mode === 'campaign') run.stageMax[S.stageIdx] = 0;
      else run.maxCombo = 0;
      /* 비캠페인은 flushMisses로 이미 저장한 몫을 되돌린 판에서 뺐으므로 기준도 비운다 —
         다음 오답이 이중·누락 없이 집계되게. 캠페인은 아직 저장하지 않은 몫만 남아 기준을 건드리지 않는다 */
      if (mode !== 'campaign') run.missMark = JSON.parse(JSON.stringify(run.misses || {}));
    }
    var idx = S.stageIdx;
    var carry = S.scoreBase;
    closePause(true);
    el.feed.className = 'feed';
    if (mode === 'campaign') {
      run.carry = carry;
      /* R8: 버린 시도의 시간은 세지 않는다 — 앞서 깬 스테이지들의 누적만 이어받는다 */
      run.priorMs = capInt(save.elapsedLv && save.elapsedLv[lvKey()], ELAPSED_CAP);
      run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0;
      startStage(idx);
    } else {
      if (run) { run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0; }
      startStage(0);
    }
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
    if (!S || !S.hits) return null;
    for (var i = S.hits.length - 1; i >= 0; i--) {
      var h = S.hits[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }

  function setKnobFromY(h, y) {
    var key = h.id === 'knobA' ? 'a' : 'b';
    if (!S.aim || h.lock) return;
    var usable = Math.max(1, h.bot - h.top);
    var k = clamp((h.bot - y) / usable, 0, 1);
    var v = h.range[0] + k * (h.range[1] - h.range[0]);
    var step = key === 'a' ? 0.5 : 1;
    v = clamp(Math.round(v / step) * step, h.range[0], h.range[1]);
    if (Math.abs(v - S.aim[key]) > 1e-9) { S.aim[key] = v; SFX.play('tick'); }
  }

  function radarTap(p) {
    var g = S._radar;
    if (!g || !S.step) return;
    var st = S.step;
    if (st.type === 'aim' || st.type === 'pick' || st.type === 'multi') return;
    var oxg = (g.ox !== undefined) ? g.ox : g.plot.x;
    var oyg = (g.oy !== undefined) ? g.oy : g.plot.y;
    var x = Math.round(g.gx[0] + (p.x - oxg) / g.cell);
    var y = Math.round(g.gy[1] - (p.y - oyg) / g.cell);
    x = clamp(x, Math.ceil(g.gx[0]), Math.floor(g.gx[1]));
    y = clamp(y, Math.ceil(g.gy[0]), Math.floor(g.gy[1]));
    if (st.type === 'tapx') { S.tap.cursor = { x: x, y: 0 }; }
    else if (st.type === 'cross') { S.tap.cursor = { x: x, y: y }; }
    else if (st.type === 'tapdot') {
      var best = -1, bd = 1e18;
      st.dots.forEach(function (d, i) {
        var dx = g.px(d.x) - p.x, dy = g.py(d.y) - p.y, dd = dx * dx + dy * dy;
        if (dd < bd) { bd = dd; best = i; }
      });
      if (Math.sqrt(bd) < g.cell * 0.8) S.tap.pick = best;
      else S.tap.cursor = { x: x, y: y };
      syncChips();
    }
    SFX.play('move');
  }

  function pointerDown(e) {
    if (screen !== 'play' || !S || S.paused || S.phase !== 'run' || S.sub.phase !== 'run' || (S.readyT || 0) > 0) return;
    /* 우클릭·중클릭·펜 옆버튼은 무시한다 — 전에는 우클릭에도 카드가 판정되고(정답이면 통과)
       손잡이가 움직였다. button이 없는 합성 터치(__arcade5.tap)는 그대로 받는다 */
    if (e.button !== undefined && e.button !== null && e.button !== 0) return;
    SFX.unlock();
    var p = canvasPoint(e);
    var h = hitAt(p.x, p.y);
    if (!h || !S.step) return;
    if (h.id === 'knobA' || h.id === 'knobB') {
      if (h.lock) { toast('이번 라운드는 이 손잡이가 고정되어 있어요'); return; }
      /* 이미 다른 손가락이 손잡이를 끌고 있으면 두 번째 손가락은 무시한다 — 예전에는 두 번째 손가락이
         끌던 손잡이를 빼앗고, 첫 손가락을 떼면(drag = null) 아직 누르고 있던 손가락의 끌기까지 끊겼다 */
      if (S.aim.drag && S.aim.dragId !== null && S.aim.dragId !== undefined &&
          e.pointerId !== undefined && e.pointerId !== S.aim.dragId) return;
      S.aim.drag = h.id === 'knobA' ? 'a' : 'b';
      S.aim.dragId = (e.pointerId !== undefined) ? e.pointerId : null;
      /* 손가락·마우스가 캔버스 밖으로 나가도 손잡이 끌기가 끊기지 않게 포인터를 캔버스에 붙잡는다 */
      if (e.pointerId !== undefined) { try { el.wrap.setPointerCapture(e.pointerId); } catch (err) {} }
      setKnobFromY(h, p.y);
      return;
    }
    if (h.id === 'plate') {
      if (S.step.type === 'pick') { judgePick(h.i); return; }
      if (S.step.type === 'multi' && S.multi.phase === 'idle') {
        S.multi.sel[h.i] = !S.multi.sel[h.i];
        SFX.play('select');
        return;
      }
      return;
    }
    if (h.id === 'radar') { radarTap(p); return; }
  }
  function pointerMove(e) {
    if (screen !== 'play' || !S || S.paused) return;
    var p = canvasPoint(e);
    if (S.aim && S.aim.drag) {
      /* 끌고 있는 포인터의 움직임만 손잡이에 반영한다 */
      if (S.aim.dragId !== null && S.aim.dragId !== undefined && e.pointerId !== undefined && e.pointerId !== S.aim.dragId) return;
      var h = null;
      for (var i = 0; i < S.hits.length; i++) {
        var x = S.hits[i];
        if ((x.id === 'knobA' && S.aim.drag === 'a') || (x.id === 'knobB' && S.aim.drag === 'b')) { h = x; break; }
      }
      if (h) setKnobFromY(h, p.y);
      return;
    }
    var hh = hitAt(p.x, p.y);
    if (el.wrap) el.wrap.style.cursor = hh ? 'pointer' : 'default';
  }
  function releaseCapture(e) {
    if (e && e.pointerId !== undefined) { try { el.wrap.releasePointerCapture(e.pointerId); } catch (err) {} }
  }
  function endDrag(e) {
    releaseCapture(e);
    if (!S || !S.aim || !S.aim.drag) return;
    /* 끌고 있던 포인터가 떨어질 때만 끌기를 끝낸다 — 다른 손가락(pointerId)을 떼어도 계속 끌던 손잡이는 유지 */
    if (e && e.pointerId !== undefined && S.aim.dragId !== null && S.aim.dragId !== undefined && e.pointerId !== S.aim.dragId) return;
    S.aim.drag = null; S.aim.dragId = null;
  }
  function pointerUp(e) { endDrag(e); }
  /* pointercancel — 손가락이 끊기거나 창 전환으로 포인터가 취소되면 끌기만 놓는다(발사·판정 없음) */
  function pointerCancel(e) { endDrag(e); }

  function bindInput() {
    var wrap = el.wrap;
    wrap.addEventListener('pointerdown', pointerDown);
    wrap.addEventListener('pointermove', pointerMove);
    window.addEventListener('pointerup', pointerUp);
    window.addEventListener('pointercancel', pointerCancel);
    /* 캡처를 뺏기거나 잃어도 끌기 상태가 남지 않게 — 전에는 pointercancel 없이 캡처만 풀리면
       누르지 않은 채 움직여도 손잡이가 따라왔다 */
    wrap.addEventListener('lostpointercapture', function (e) { endDrag(e); });
    /* 길게 눌러 손잡이를 끌 때 브라우저 메뉴·선택이 끼어들지 않게 */
    wrap.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    if (el.chips) {
      el.chips.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-act]') : null;
        if (b) { SFX.unlock(); chipAct(b.getAttribute('data-act')); }
      });
      /* [R6] 조작 칩을 길게 누르거나 우클릭할 때 브라우저 메뉴·선택이 끼어들지 않게 */
      el.chips.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    }
    document.addEventListener('keydown', function (e) {
      var k = e.key, lk = k.toLowerCase();
      if (e.repeat) return;               /* 키를 붙잡고 있어도 화면 전환·발사가 연타되지 않게 */
      /* 도움말 모달이 열려 있으면 Tab은 그 안에서만 돌고, Enter가 뒤 화면의 버튼을 누르지 않는다 */
      if (el.help && el.help.classList.contains('on')) {
        if (k === 'Tab') { trapTab(el.help, e); return; }
        if (k === 'Escape') { e.preventDefault(); closeHelp(); return; }
        if (k === 'Enter' || k === ' ') {
          /* 포커스된 '알겠어요' 버튼은 기본 클릭으로 닫히게 두고, 포커스가 없을 때만 Enter로 닫는다 */
          if (!focusedControl()) { e.preventDefault(); closeHelp(); }
        }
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
        if (k === 'Enter') {
          /* 포커스된 일시정지 버튼('이 스테이지 다시'·'나가기' 등)은 그 버튼이 눌리게 양보하고,
             포커스가 없을 때만 Enter=계속하기로 동작한다 */
          if (focusedControl()) return;
          e.preventDefault(); closePause();
        }
        return;
      }
      if (screen === 'title' && k === 'Enter') {
        var aeT = document.activeElement;
        if (aeT && aeT.closest && aeT.closest('#diff-pick')) return; /* 칩에 포커스가 있으면 기본 클릭으로 단계 변경 */
        if (focusedControl()) return;         /* 포커스된 모드 카드·사운드·도움말 버튼은 그 버튼이 눌리게 */
        e.preventDefault(); SFX.unlock();
        if (now() - lastNavTs < 180) return;   /* 두 번 눌러도 전환 직후 바로 넘어가지 않게 */
        openIntro(0);   /* 출발 = 첫 스테이지부터 (이어하기는 startIdx) */
        return;
      }
      if (screen === 'intro' && k === 'Enter') {
        if (focusedControl()) return;         /* 포커스된 '← 나가기'·'출발' 버튼은 그 버튼이 눌리게 */
        e.preventDefault();
        if (now() - lastNavTs < 260) return;
        newRun('campaign', parseInt(el.btn_intro_go.dataset.idx, 10) || 0);
        return;
      }
      /* 클리어 화면의 주 버튼(다음 스테이지 → / 수업 리포트 →)을 Enter·Space로도 연다 —
         키보드만으로 플레이하면 클리어 화면에서 막히던 것. 포커스된 다른 버튼에 양보한다 */
      if (screen === 'clear' && (k === 'Enter' || k === ' ')) {
        if (focusedControl()) return;
        e.preventDefault();
        el.btn_clear_next.click();
        return;
      }
      if (screen !== 'play' || !S || S.paused || !S.step || S.sub.phase !== 'run') return;
      if ((S.readyT || 0) > 0) {   /* 문제 준비 유예 — 캔버스·칩과 같은 기준. Enter·Space의 버튼 기본 동작도 막는다 */
        if (k === 'Enter' || k === ' ') e.preventDefault();
        return;
      }
      /* 문항이 막 바뀐 순간의 Enter·Space는 앞 화면(인트로·클리어)에서 눌린 것일 수 있어 한 박자 쉰다 —
         바로 발사되면 조준도 못 해 본 오답(코어 −1)이 된다 */
      if ((k === 'Enter' || k === ' ') && S.stepAt && now() - S.stepAt < 260) return;
      var st = S.step;
      if (st.type === 'pick') {
        if (k === '1') { e.preventDefault(); judgePick(0); return; }
        if (k === '2') { e.preventDefault(); judgePick(1); return; }
        if (k === 'Enter' || k === ' ') { e.preventDefault(); fire(); return; }
      } else if (st.type === 'multi') {
        if (k >= '1' && k <= '4') {
          e.preventDefault();
          var i = parseInt(k, 10) - 1;
          if (S.multi.phase === 'idle' && st.opts[i]) { S.multi.sel[i] = !S.multi.sel[i]; SFX.play('select'); }
          return;
        }
        if (k === 'Enter' || k === ' ') { e.preventDefault(); fire(); return; }
      } else if (st.type === 'aim') {
        if (k === 'ArrowLeft') { e.preventDefault(); nudge('a', -0.5); return; }
        if (k === 'ArrowRight') { e.preventDefault(); nudge('a', 0.5); return; }
        if (k === 'ArrowUp') { e.preventDefault(); nudge('b', 1); return; }
        if (k === 'ArrowDown') { e.preventDefault(); nudge('b', -1); return; }
        if (k === 'Enter' || k === ' ') { e.preventDefault(); fire(); return; }
      } else {
        if (st.type === 'tapdot' && (k === '1' || k === '2' || lk === 'a' || lk === 'b')) {
          e.preventDefault();
          var di = (k === '1' || lk === 'a') ? 0 : 1;
          S.tap.pick = di; S.tap.cursor = { x: st.dots[di].x, y: st.dots[di].y }; S.tap.kbd = true;
          SFX.play('select');
          syncChips();
          return;
        }
        if (k === 'ArrowLeft') { e.preventDefault(); moveCursor(-1, 0); return; }
        if (k === 'ArrowRight') { e.preventDefault(); moveCursor(1, 0); return; }
        if (k === 'ArrowUp') { e.preventDefault(); moveCursor(0, 1); return; }
        if (k === 'ArrowDown') { e.preventDefault(); moveCursor(0, -1); return; }
        if (k === 'Enter' || k === ' ') { e.preventDefault(); fire(); return; }
      }
    });
    el.btn_help_close && el.btn_help_close.addEventListener('click', closeHelp);
    el.btn_how && el.btn_how.addEventListener('click', openHelp);
    el.help && el.help.addEventListener('click', function (e) { if (e.target === el.help) closeHelp(); });
    el.btn_sound && el.btn_sound.addEventListener('click', toggleSound);
    /* inert 미지원 환경용 가드 — 모달 밖으로 포커스가 새면 모달 안으로 돌려놓는다 */
    document.addEventListener('focusin', function (e) {
      var box = topModal();
      if (!box || !e || !e.target || box.contains(e.target)) return;
      var first = box.querySelector('button:not([disabled]), a[href]');
      if (first) { try { first.focus(); } catch (err) {} }
    });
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
        var left = taLeft();
        el.hud_time.textContent = Math.ceil(left) + '초';
        el.hud_time.classList.toggle('hot', left < 11);
      } else {
        el.hud_time.textContent = Math.ceil(Math.max(0, S.timeLeft)) + '초';
        el.hud_time.classList.toggle('hot', S.timeLeft < 3.2);
      }
    }
    syncHud();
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
    el.btn_records_campaign.addEventListener('click', function () { SFX.unlock(); openIntro(0); });   /* 기록실의 수업 모드 버튼도 출발과 같이 1스테이지부터 */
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
        run.elapsedMs = (run.clearMs !== undefined ? run.clearMs : elapsed());
        writeFinalBest(); renderReport(); show('report');
      } else {
        mode = 'campaign';
        /* R8: 다음 스테이지 구간의 시간을 새로 재고, 앞 구간 누적은 priorMs로 이어받는다 —
           클리어 화면을 읽는 동안의 시간이 '걸린 시간'에 섞이지 않게 */
        run.priorMs = capInt(save.elapsedLv && save.elapsedLv[lvKey()], ELAPSED_CAP);
        run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0;
        startStage(S.stageIdx + 1);
      }
    });
    el.btn_clear_report.addEventListener('click', function () {
      run.elapsedMs = (run.clearMs !== undefined ? run.clearMs : elapsed());
      writeFinalBest(); renderReport(); show('report');
    });
    el.btn_clear_home.addEventListener('click', function () { window.location.href = '../'; });
    el.btn_report_again.addEventListener('click', function () {
      /* 다시 플레이 — 방금 한 모드를 그대로 다시 시작한다(타임어택 뒤에 수업 모드가 열리지 않게) */
      newRun(run ? run.mode : 'campaign', 0);
    });
    el.btn_report_stage.addEventListener('click', function () { paintTitle(); show('title'); });
    el.btn_report_home.addEventListener('click', function () { window.location.href = '../'; });
    if (el.btn_sound) el.btn_sound.textContent = SFX.enabled() ? '🔊' : '🔇';

    /* 화면 회전·창 크기 변경 직후 캔버스 크기를 몇 프레임에 걸쳐 다시 맞춘다 */
    window.addEventListener('resize', function () {
      if (screen === 'play') { relayoutSoon(); syncChips(); }
      else if (screen === 'title') { sizeTitle(); paintTitle(); requestAnimationFrame(sizeTitle); }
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
    window.addEventListener('pagehide', function () { if (run) flushMisses(); });

    requestAnimationFrame(frame);
  }

  /* 테스트·검수용 최소 상태 훅 (게임 진행에 영향 없음) */
  window.__arcade5 = {
    snap: function () {
      if (!S) return { screen: screen, save: save };
      return {
        screen: screen, mode: mode, level: level, stage: S.stageIdx, round: S.roundIdx,
        kind: S.step ? S.step.type : '', q: S.round ? S.round.q : '',
        solved: S.solved, total: S.totalRounds, energy: S.energy, maxEnergy: S.maxEnergy,
        score: S.score, combo: S.combo, timeLeft: +S.timeLeft.toFixed(2), clock: S.clock,
        phase: S.sub.phase, paused: S.paused, wrongs: S.sub.wrongs, readyT: Math.max(0, S.readyT || 0),
        aim: S.aim ? { a: S.aim.a, b: S.aim.b, drag: S.aim.drag, dragId: S.aim.dragId, done: S.aim.done, allOn: S.allOn } : null,
        tap: S.tap ? { x: S.tap.cursor.x, y: S.tap.cursor.y, pick: S.tap.pick, phase: S.tap.phase, kbd: !!S.tap.kbd } : null,
        multi: S.multi ? { sel: S.multi.sel.slice(), phase: S.multi.phase } : null,
        pick: S.pick ? { pick: S.pick.pick, phase: S.pick.phase } : null,
        boss: S.boss ? { hp: S.boss.hp } : null,
        hit: (S.hits || []).map(function (h) {
          return { id: h.id, i: h.i, x: Math.round(h.x), y: Math.round(h.y), w: Math.round(h.w), h: Math.round(h.h), top: h.top, bot: h.bot, range: h.range, lock: h.lock };
        }),
        view: { w: view.w, h: view.h }, board: B,
        geom: S._radar ? { plot: S._radar.plot, ox: S._radar.ox, oy: S._radar.oy, gx: S._radar.gx, gy: S._radar.gy, cell: S._radar.cell, rect: S._radar.rect } : null,
        step: S.step || null
      };
    },
    answer: function () {
      if (!S || !S.step || S.sub.phase !== 'run') return 'no-step';
      var st = S.step;
      if (st.type === 'aim') { S.aim.a = st.a; S.aim.b = st.b; fire(); return 'aim'; }
      if (st.type === 'multi') { S.multi.sel = st.opts.map(function (o) { return !!o.ok; }); fire(); return 'multi'; }
      if (st.type === 'pick') { judgePick(st.opts.findIndex(function (o) { return o.ok; })); return 'pick'; }
      if (st.type === 'tapdot') { S.tap.pick = st.ok; fire(); return 'dot'; }
      S.tap.cursor = { x: st.answer.x, y: st.answer.y };
      fire(); return 'tap';
    },
    wrong: function () {
      if (!S || !S.step || S.sub.phase !== 'run') return 'no-step';
      var st = S.step;
      if (st.type === 'aim') {
        var rng = st.aLock ? st.bRange : st.aRange;
        if (st.aLock) S.aim.b = clamp(S.aim.b + 1, rng[0], rng[1]);
        else S.aim.a = clamp(S.aim.a + 0.5, rng[0], rng[1]);
        if (allOn()) S.aim.b = clamp(S.aim.b - 2, (st.bRange || [-5, 5])[0], (st.bRange || [-5, 5])[1]);
        fire(); return 'aim-wrong';
      }
      if (st.type === 'multi') { S.multi.sel = st.opts.map(function (o) { return !o.ok; }); fire(); return 'multi-wrong'; }
      if (st.type === 'pick') { judgePick(st.opts.findIndex(function (o) { return !o.ok; })); return 'pick-wrong'; }
      if (st.type === 'tapdot') { S.tap.pick = st.ok === 0 ? 1 : 0; fire(); return 'dot-wrong'; }
      S.tap.cursor = { x: st.answer.x + 1, y: st.answer.y };
      if (st.type === 'tapx') S.tap.cursor = { x: st.answer.x + 1, y: 0 };
      fire(); return 'tap-wrong';
    },
    setKnob: function (a, b) { if (S && S.aim) { if (a !== null) S.aim.a = a; if (b !== null) S.aim.b = b; } },
    tap: function (x, y) { pointerDown({ clientX: x, clientY: y, pointerType: 'mouse', pointerId: 1 }); },
    tapEl: function (sel) { var b = document.querySelector(sel); if (b) b.click(); },
    jump: function (stage, round) { newRun('campaign', stage || 0); if (round !== undefined && S.rounds[round]) beginRound(round); },
    elapsed: function () { return elapsed(); },
    run: function () { return run; }
  };

  function startFromQuery() {
    var q = '';
    try { q = window.location.search || ''; } catch (e) { q = ''; }
    var m = '';
    try { m = (new URLSearchParams(q).get('mode') || '').toLowerCase(); } catch (e2) { m = ''; }
    if (m === 'ta' || m === 'timeattack') newRun('timeattack', 0);
    else if (m === 'endless') newRun('endless', 0);
    else if (m === 'challenge') newRun('challenge', 0);
    var s = '';
    try { s = new URLSearchParams(q).get('stage') || ''; } catch (e3) { s = ''; }
    if (s && mode === 'campaign') { var n = parseInt(s, 10); if (n >= 1 && n <= stageList().length) openIntro(n - 1); }
  }
  function bootAll() { boot(); startFromQuery(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAll);
  else bootAll();
})();
