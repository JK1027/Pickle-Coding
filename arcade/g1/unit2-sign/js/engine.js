/* ==========================================================================
   2단원 · 정수와 유리수 — 외계인 침공 · 부호 게이트
   engine.js — 9:16 세로 아케이드 · 실시간 드래그 러너 + 모선 사격 디펜스
   · 조작: 화면 어디든 좌우로 끌기(상대 드래그+관성) / ←→·A D 꾹 / 1 2 / 좌우 탭·버튼
   · 개념: 게이트가 지나갈 때 분대가 서 있는 쪽의 식이 적용된다 → 더 큰 쪽으로
   · 화면: 소실점 0.5 고정 · 좌우 완전 대칭 데크 · 외계 군단 압박 · 모선 실드
   ========================================================================== */
(function (global) {
  'use strict';

  var D = global.Unit2Data;
  if (!D || !D.MISS || !D.STAGES || !D.STAGES.length) {
    try {
      var bootMsg = document.querySelector('#title-best');
      if (bootMsg) bootMsg.textContent = '게임 데이터를 불러오지 못했어요 — 새로고침해 주세요.';
    } catch (e) {}
    return;
  }
  var MISS = D.MISS;
  var SAVE = global.ArcadeSave;
  var SFX = global.SFX;

  var SAVE_KEY = SAVE.key(2, 'sign-survival');
  var SAVE_VERSION = 3;
  /* v3: 1단계(쉬움)·2단계(도전)의 진행(stageLv)·완주(clearedLv)·최고 기록(bestLv)·
     이어하기 지점(runLv)을 단계별로 나눠 저장한다 — 1단계에서 연 스테이지·점수가
     2단계 이어하기·스테이지 선택으로 넘어오지 않게. 타임어택·무한·오개념 누적은
     두 단계가 함께 쓴다.
     v2(평면 stage·cleared·best·run 한 벌)는 골라 둔 단계 자리로 옮겨 온다.
     허브(arcade/g1)가 읽는 평면 stage·cleared·best는 두 단계를 합친 요약을 남긴다. */
  var EMPTY_BEST = { score: 0, grade: '', accuracy: 0, combo: 0, stage: 0, startStage: 0 };
  function emptyBest() { return JSON.parse(JSON.stringify(EMPTY_BEST)); }
  var DEFAULTS = {
    version: SAVE_VERSION,
    level: 1,                 /* 기본 난이도는 1단계(쉬움) — 사용자가 직접 고른 값만 아래 levelPicked로 기억한다 */
    levelPicked: false,       /* 칩을 눌러 직접 고른 적이 있는지 */
    stage: 0,                 /* 허브 요약 — 두 단계 중 더 나아간 진행 */
    cleared: false,           /* 허브 요약 — 둘 중 하나라도 전 스테이지 클리어 */
    best: emptyBest(),        /* 허브 요약 — 두 단계 중 높은 최고 기록 */
    stageLv: { '1': 0, '2': 0 },
    clearedLv: { '1': false, '2': false },
    bestLv: { '1': emptyBest(), '2': emptyBest() },
    runLv: { '1': null, '2': null },   /* D(심층3): 단계별 이어하기 체크포인트(스테이지 시작 시점 누적 점수·통계) */
    timeattack: { score: 0, grade: '', accuracy: 0, played: false },   /* [R9] played — 0점으로 끝난 한 판도 기록 */
    endless: { score: 0, grade: '', waves: 0, accuracy: 0, played: false },
    misses: {},
    rev: 0,                   /* D(심층3): 다른 탭의 저장을 알아채는 세대 번호 */
    updatedAt: ''
  };
  /* D(심층3): 저장 손상 복구 — 공유 save.js의 merge는 타입만 맞춰 주므로
     stage=999·score=Infinity·grade에 임의 문자열·misses에 문자열이 섞이면
     타이틀 렌더에서 죽거나(innerHTML 주입 포함) 기록이 오염됐다.
     여기서 값의 범위·형식을 강제해 어떤 옛/손상 데이터도 안전하게 연다.
     모르는 키는 그대로 살려 구버전·신버전 왕복 호환을 유지한다. */
  function cleanInt(v, max) {
    v = Number(v);
    if (!isFinite(v) || v <= 0) return 0;
    v = Math.floor(v);
    return max ? Math.min(v, max) : v;
  }
  function cleanGrade(v) { return /^[SABC]$/.test(v) ? v : ''; }
  function cleanAcc(v) { v = Number(v); return isFinite(v) ? Math.min(1, Math.max(0, v)) : 0; }
  /* R9: hasOwnProperty·toString·valueOf·constructor 처럼 Object.prototype에 이미 있는
     이름은 코드 형식(/^[a-z][a-z0-9-]*$/i)을 통과해 저장에 남고, MISS[code] 조회가
     상속된 함수를 돌려줘 타이틀 '누적 약점 · undefined ×5'가 떴다.
     오개념 코드로 쓸 수 없는 프로토타입 이름을 먼저 막는다. */
  var PROTO_MISS_KEYS = {
    'constructor': 1, 'hasownproperty': 1, 'isprototypeof': 1, 'propertyisenumerable': 1,
    'tolocalestring': 1, 'tostring': 1, 'valueof': 1,
    '__definegetter__': 1, '__definesetter__': 1, '__lookupgetter__': 1, '__lookupsetter__': 1
  };
  function badMissKey(k) {
    k = String(k).toLowerCase();
    return k === '__proto__' || k === 'prototype' || !!PROTO_MISS_KEYS[k];
  }
  function cleanMisses(m) {
    var out = {};
    if (!m || typeof m !== 'object' || Array.isArray(m)) return out;
    Object.keys(m).forEach(function (k) {
      if (!/^[a-z][a-z0-9-]*$/i.test(k) || badMissKey(k)) return;  /* __proto__·프로토타입 이름 등 위험 키 제외 */
      var n = cleanInt(m[k], 9999);
      if (n > 0) out[k] = n;
    });
    return out;
  }
  function cleanRun(run, maxStage) {
    if (!run || typeof run !== 'object' || Array.isArray(run)) return null;
    var st = (run.stat && typeof run.stat === 'object' && !Array.isArray(run.stat)) ? run.stat : null;
    if (!st || !Array.isArray(st.rows)) return null;
    var rows = [], total = 0, firstTry = 0;
    for (var i = 0; i <= maxStage; i++) {
      var r = (st.rows[i] && typeof st.rows[i] === 'object') ? st.rows[i] : {};
      var rt = cleanInt(r.total, 9999);
      var rf = Math.min(rt, cleanInt(r.firstTry, 9999));
      rows.push({ badge: typeof r.badge === 'string' ? r.badge : '', name: typeof r.name === 'string' ? r.name : '', total: rt, firstTry: rf });
      total += rt; firstTry += rf;
    }
    var idx = cleanInt(run.stageIdx, maxStage);
    return {
      stageIdx: idx,
      startStage: Math.min(idx, cleanInt(run.startStage, maxStage)),
      level: run.level === 2 ? 2 : 1,
      score: cleanInt(run.score, 9999999),
      maxCombo: cleanInt(run.maxCombo, 999),
      elapsed: cleanInt(run.elapsed, 999999),   /* R8: 이어하기에서도 리포트 '걸린 시간'이 누적되게 */
      stat: { total: total, firstTry: firstTry, misses: cleanMisses(st.misses), rows: rows },
      accrued: cleanMisses(run.accrued)
    };
  }
  function cleanBest(b, maxStage) {
    if (!b || typeof b !== 'object' || Array.isArray(b)) b = {};
    var o = {
      score: cleanInt(b.score, 9999999),
      grade: cleanGrade(b.grade),
      accuracy: cleanAcc(b.accuracy),
      combo: cleanInt(b.combo, 999),
      stage: cleanInt(b.stage, maxStage),
      startStage: cleanInt(b.startStage, maxStage)
    };
    if (!o.score) { o.grade = ''; o.accuracy = 0; o.combo = 0; }
    return o;
  }
  function cleanTa(r) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) r = {};
    var o = { score: cleanInt(r.score, 9999999), grade: cleanGrade(r.grade), accuracy: cleanAcc(r.accuracy) };
    /* [R9] 0점으로 끝난 한 판도 기록(played) — 한 판 한 기기면 0% 정확도도 보존하고, 등급은 점수 0이면 없다 */
    o.played = (r.played === true) || o.score > 0;
    if (!o.score) o.grade = '';
    if (!o.played) o.accuracy = 0;
    return o;
  }
  function cleanEndless(r) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) r = {};
    var o = { score: cleanInt(r.score, 9999999), grade: cleanGrade(r.grade), accuracy: cleanAcc(r.accuracy), waves: cleanInt(r.waves, 9999) };
    o.played = (r.played === true) || o.score > 0;
    if (!o.score) o.grade = '';
    if (!o.played) { o.accuracy = 0; o.waves = 0; }
    return o;
  }
  function sanitizeSave(sv) {
    if (!sv || typeof sv !== 'object' || Array.isArray(sv)) sv = {};
    var maxStage = Math.max(0, D.stagesFor(1).length - 1);
    /* SAVE.read가 DEFAULTS의 stageLv를 먼저 채워 넣으므로 존재만 보지 않고
       버전으로 가린다 — v2 이전 저장은 평면 stage·best·run 한 벌이다 */
    var hadLv = (Number(sv.version) >= SAVE_VERSION) && !!(sv.stageLv && typeof sv.stageLv === 'object' && !Array.isArray(sv.stageLv));
    sv.version = SAVE_VERSION;
    sv.level = sv.level === 2 ? 2 : 1;
    sv.levelPicked = !!sv.levelPicked;
    var stageLv = { '1': 0, '2': 0 }, clearedLv = { '1': false, '2': false },
        bestLv = { '1': emptyBest(), '2': emptyBest() }, runLv = { '1': null, '2': null };
    if (hadLv) {
      ['1', '2'].forEach(function (k) {
        stageLv[k] = cleanInt(sv.stageLv[k], maxStage);
        clearedLv[k] = !!(sv.clearedLv && typeof sv.clearedLv === 'object' && sv.clearedLv[k]);
        bestLv[k] = cleanBest(sv.bestLv && typeof sv.bestLv === 'object' ? sv.bestLv[k] : null, maxStage);
        runLv[k] = cleanRun(sv.runLv && typeof sv.runLv === 'object' ? sv.runLv[k] : null, maxStage);
      });
    } else {
      /* v2 이전: 한 벌뿐이던 진행·기록을 '직접 고른 단계'(기록 없으면 1단계) 자리로 옮긴다 */
      var k0 = (sv.levelPicked && sv.level === 2) ? '2' : '1';
      stageLv[k0] = cleanInt(sv.stage, maxStage);
      clearedLv[k0] = !!sv.cleared;
      bestLv[k0] = cleanBest(sv.best, maxStage);
      var oldRun = cleanRun(sv.run, maxStage);
      if (oldRun) runLv[oldRun.level === 2 ? '2' : '1'] = oldRun;
    }
    ['1', '2'].forEach(function (k) {
      if (clearedLv[k]) { clearedLv[k] = true; stageLv[k] = maxStage; runLv[k] = null; }
    });
    sv.stageLv = stageLv; sv.clearedLv = clearedLv; sv.bestLv = bestLv; sv.runLv = runLv;
    sv.timeattack = cleanTa(sv.timeattack);
    sv.endless = cleanEndless(sv.endless);
    sv.misses = cleanMisses(sv.misses);
    /* 허브·옛 코드 호환: 평면 요약(두 단계를 합친 값) */
    sv.stage = Math.max(stageLv['1'], stageLv['2']);
    sv.cleared = clearedLv['1'] || clearedLv['2'];
    sv.best = (bestLv['2'].score >= bestLv['1'].score) ? JSON.parse(JSON.stringify(bestLv['2'])) : JSON.parse(JSON.stringify(bestLv['1']));
    sv.rev = cleanInt(sv.rev);
    sv.updatedAt = typeof sv.updatedAt === 'string' ? sv.updatedAt : '';
    if ('run' in sv) { try { delete sv.run; } catch (e) { sv.run = undefined; } }
    return sv;
  }
  /* 이어하기 지점(runLv)은 기본값이 null인 자리다. 공용 save.js merge가 null 기본값 자리에
     들어온 저장값 객체를 그대로 복원하도록 근본 수정되어(위험 키 제거 clone 포함) 이제
     ArcadeSave.read 하나로 저장한 체크포인트가 그대로 남는다 — 아래 cleanRun이 범위·형식을 다시 검증한다. */
  function readSave() {
    return SAVE.read(SAVE_KEY, DEFAULTS);
  }
  /* E(버그헌트): rev=0인 레거시 세이브도 '있던 기록'으로 기억한다 — 종전에는
     saveBaseRev>0일 때만 다른 탭의 삭제를 알아채, rev 필드가 없던 옛 기록은
     삭제 뒤에도 이 탭의 다음 저장에서 그대로 되살아났다. 반대로 처음 실행
     (세이브 자체가 없음)은 삭제로 오인하면 안 되므로 존재 여부를 따로 둔다. */
  var saveExistedAtLoad = false;
  try { saveExistedAtLoad = localStorage.getItem(SAVE_KEY) !== null; } catch (e) {}
  var saveRaw = readSave();
  var saveBefore = JSON.stringify(saveRaw);
  var save = sanitizeSave(saveRaw);
  var saveBaseRev = save.rev;      /* 마지막으로 확인한 저장 세대 */
  var saveFailNotified = false;
  var saveDeletedExternally = false;  /* E(버그헌트): 다른 탭 삭제 통지(storage 이벤트) */
  if (JSON.stringify(save) !== saveBefore) {
    /* 손상분을 고쳤으면 한 번만 되써서 다음 실행부터 깨끗하게 연다 */
    save.rev += 1;
    save.updatedAt = SAVE.nowIso();
    if (SAVE.write(SAVE_KEY, save)) saveBaseRev = save.rev;
  }
  /* 난이도 — 처음 연 기기(세이브 없음·level 키 없음)와 예전 기본값 2가 그대로 남은 기기는
     1단계(쉬움)로 시작한다. 칩을 눌러 2단계를 직접 고른 기기만 2단계를 유지한다. */
  function levelFromSave(sv) { return (sv && sv.levelPicked && sv.level === 2) ? 2 : 1; }
  var level = levelFromSave(save);
  function levelInfo() { return D.levelInfo(level); }
  function stagesOf() { return D.stagesFor(level); }
  /* 단계별 진행·기록 자리 — 지금 고른 단계의 칸을 읽고 쓴다 */
  function curKey() { return level === 2 ? '2' : '1'; }
  function pStage() { return save.stageLv[curKey()] || 0; }
  function pCleared() { return !!save.clearedLv[curKey()]; }
  function pBest() { return save.bestLv[curKey()] || (save.bestLv[curKey()] = emptyBest()); }
  function pRun() { return save.runLv[curKey()] || null; }
  function setPRun(r) { save.runLv[curKey()] = r; }
  /* 허브가 읽는 평면 stage·cleared·best는 두 단계를 합친 요약으로 다시 계산한다 */
  function syncSaveSummary() {
    save.stage = Math.max(save.stageLv['1'] || 0, save.stageLv['2'] || 0);
    save.cleared = !!(save.clearedLv['1'] || save.clearedLv['2']);
    var b1 = save.bestLv['1'] || emptyBest(), b2 = save.bestLv['2'] || emptyBest();
    save.best = JSON.parse(JSON.stringify((b2.score || 0) >= (b1.score || 0) ? b2 : b1));
  }

  /* --------------------------------------------------------------- helpers */
  function $(s) { return document.querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  function gcd(a, b) { while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function fmtOpt(v) {
    var dens = [2, 3, 4, 6, 8];
    if (Math.abs(v - Math.round(v)) > 1e-9) {
      for (var i = 0; i < dens.length; i++) {
        var d = dens[i];
        var n = Math.round(v * d);
        if (Math.abs(v * d - n) < 1e-9) {
          var g = gcd(Math.abs(n), d);
          n = n / g; d = d / g;
          return (n < 0 ? '−' : '') + (d === 1 ? Math.abs(n) : Math.abs(n) + '/' + d);
        }
      }
    }
    return D.disp(v);
  }
  function eqOf(g, n, val) {
    var lb = D.gateLabel(g, n);
    var left = g.expr ? lb : (D.disp(n) + ' ' + lb.charAt(0) + ' ' + lb.slice(1));
    /* 식의 정확한 값과 실제로 적용된(반올림된) 분대 수가 다르면 ≈ 로 표시 */
    var exact = 0;
    try { exact = D.gateVal(g, n); } catch (e) { exact = val; }
    var shown = Math.round(val);
    return left + (Math.abs(exact - shown) < 1e-9 ? ' = ' : ' ≈ ') + D.disp(shown);
  }
  /* 사이드 기준 식 표기 — 원래 식과 보너스를 분리해 보여 준다(C 6차).
     예: "12 + (−4) = 8 + 보너스 2 = 10" — 원래 식이 피드백에서도 남는다. */
  function eqOfSide(side, n, val) {
    var d = effDef(side);
    if (!d) return '';
    var b = gateBonusOf(side);
    if (!b) return eqOf(d, n, val);
    var base = D.gateVal(d, n);
    return eqOf(d, n, base) + ' + 보너스 ' + b + ' = ' + D.disp(Math.round(val));
  }

  /* ------------------------------------------------------------------- dom */
  var el = {};
  function cacheDom() {
    el.screens = $$('.screen');
    el.app = $('.app');   /* 모달(도움말·일시정지·오답 카드)이 열린 동안 배경을 inert로 잠그는 대상 */
    el.start = $('#btn-start'); el.cont = $('#btn-continue');
    el.ta = $('#btn-timeattack'); el.end = $('#btn-endless');
    el.reset = $('#btn-reset'); el.titleBest = $('#title-best');
    el.stageRail = $('#stage-rail'); el.taSub = $('#ta-sub'); el.endSub = $('#end-sub'); /* A(심층2): 스테이지 선택·모드 기록 */
    el.ctaNote = $('#cta-note'); /* A(10x r5): 시작 흐름 안내줄 */
    el.btnHow = $('#btn-how'); el.btnSound = $('#btn-sound'); el.btnSound2 = $('#btn-sound2');
    el.introStep = $('#intro-step'); el.introDots = $('#intro-dots'); el.introBadge = $('#intro-badge');
    el.introName = $('#intro-name'); el.introConcept = $('#intro-concept'); el.introText = $('#intro-text');
    el.introTip = $('#intro-tip'); el.introRounds = $('#intro-rounds');
    el.introFeature = $('#intro-feature'); el.introPreview = $('#intro-preview'); /* A(심층2) */
    el.introGo = $('#btn-intro-go'); el.introBack = $('#btn-intro-back');
    el.hudBadge = $('#hud-badge'); el.hudName = $('#hud-name'); el.hudDots = $('#hud-dots'); el.hudProg = $('#hud-prog');  /* D: 게이트 진행도 칩 */
    el.hud = $('.screen[data-screen="play"] .hud');  /* C(5차): HUD 분대 칩 제거 — 현재 분대 수는 하단 배지가 전담 */
    el.hudLevel = $('#hud-lv');
    el.diffPick = $('#diff-pick'); el.diffBtns = $$('#diff-pick .dp-chip'); el.diffNote = $('#diff-note');
    el.feverBadge = $('#fever-badge'); el.score = $('#hud-score'); el.hudTime = $('#hud-time');
    el.home = $('#btn-home');
    el.prompt = $('#prompt'); el.timerbar = $('#timerbar'); el.timerfill = $('#timerfill');
    el.playHead = $('.play-head');
    el.cabinet = $('#cabinet'); el.wrap = $('#wrap'); el.cv = $('#cv'); el.controls = $('#controls');
    el.bossTag = $('#boss-tag'); el.bossShield = $('#boss-shield');
    el.bossTagName = $('#boss-tag-name'); el.bossTagMax = $('#boss-tag-max'); el.bossTagOh = $('#boss-tag-oh'); /* B(심층2-3) */
    el.feed = $('#feed');
    el.laneBar = $('#lane-bar'); el.laneL = $('#lane-l'); el.laneR = $('#lane-r');
    el.laneBtns = $$('.lane-tap');
    el.bossRow = $('#boss-row'); el.bossBtns = $$('#boss-row button');
    el.clearBadge = $('#clear-badge'); el.clearTitle = $('#clear-title'); el.clearConc = $('#clear-conc');
    el.clearRows = $('#clear-rows'); el.clearNext = $('#btn-clear-next');
    el.clearReport = $('#btn-clear-report'); el.clearHome = $('#btn-clear-home');
    el.clearMiss = $('#clear-miss'); el.clearNextNote = $('#clear-next-note'); el.clearRetry = $('#btn-clear-retry'); /* A(심층2) */
    el.reportMount = $('#report-mount'); el.reportCert = $('#report-cert'); el.ribbon = $('#record-ribbon');
    el.reportBest = $('#report-best'); el.reportAgain = $('#btn-report-again'); el.reportGoal = $('#report-goal'); /* A(심층2) */
    el.reportStage = $('#btn-report-stage'); el.reportHome = $('#btn-report-home'); el.teacher = $('#btn-teacher');
    el.help = $('#help'); el.helpClose = $('#btn-help-close'); el.helpFormulas = $('#help-formulas');
    el.btnHow2 = $('#btn-how2');
    el.pause = $('#pause'); el.pauseMeta = $('#pause-meta');
    el.pauseResume = $('#btn-pause-resume'); el.pauseHelp = $('#btn-pause-help'); el.pauseNote = $('#pause-note'); /* D(심층3) */
    el.pauseRestart = $('#btn-pause-restart'); el.pauseQuit = $('#btn-pause-quit');
    el.wrongPause = $('#wrong-pause'); el.wrongBody = $('#wrong-body');  /* G: 오답 일시정지 카드 */
    el.wrongCard = $('#wrong-card');  /* D: pointer-events 복구 대상(아래 openWrongPause) */
    el.wrongOk = $('#btn-wrong-ok'); el.wrongCount = $('#wrong-count');
    el.combo = $('#combo-pop'); el.toast = $('#toast');
    el.coach = $('#coach'); el.coachIco = $('#coach-ico'); el.coachTitle = $('#coach-title'); el.coachBody = $('#coach-body'); el.coachX = $('#coach-x'); /* C(심층3) */
    el.cvTitle = $('#cv-title');
    el.fxRow = $('#fx-row');
    el.sideGuide = $('#side-guide'); el.sideGuideStage = $('#side-guide-stage');
    el.sideProgress = $('#side-progress'); el.sideTier = $('#side-tier'); el.sideRun = $('#side-run');
  }

  function show(name) {
    var navChanged = screen !== name;
    screen = name;
    if (navChanged) navAt = Date.now();
    el.screens.forEach(function (s) { s.classList.toggle('on', s.getAttribute('data-screen') === name); });
    document.body.classList.toggle('playing', name === 'play');
    if (name !== 'play') {
      /* 화면을 옮기면 멈춤·안내 창과 직전 피드백/토스트가 따라오지 않게 정리 */
      paused = false; helpPaused = false;
      /* E(버그헌트): 드래그·키를 누른 채 화면이 바뀌면(클리어·리포트 등)
         pointerup/keyup을 놓쳐 ptr·keys가 눌린 채 남아, 다음 판에서
         버튼을 누르지 않았는데 마우스 이동만으로 분대가 끌려갔다 */
      keys.left = false; keys.right = false; keyLast = 0;
      ptr = null; steerVel = 0; steerKey = false;
      if (el.cv) el.cv.classList.remove('grabbing');
      clearWrongPause();  /* G: 화면을 옮기면 오답 카드·카운트다운도 함께 정리(타이머 누수 방지) */
      if (el.pause) el.pause.classList.remove('on');
      if (el.help) el.help.classList.remove('on');
      syncModalInert();  /* 화면을 옮기며 모달이 함께 닫히면 배경 잠금도 풀린다 */
      if (el.coach) { el.coach.hidden = true; coachSig = ''; }  /* C(심층3) */
      clearDomNotices();  /* D: 표시 중·대기 중 토스트/콤보를 함께 취소 */
      hideFeed();  /* D: 학습 배너·동결분이 다음 판까지 따라오지 않게 */
    }
    if (name === 'title') {
      resizeTitle(); refreshTitleBest();
      /* A(10x r5): 인트로/클리어/리포트에서 돌아오면 포커스가 숨은 버튼에 남아
         Tab을 처음부터 다시 밟아야 했다 — 주 행동(이어하기/시작하기)으로 되돌린다.
         첫 로드는 show()를 거치지 않으므로 제목부터 읽는 스크린리더 흐름은 그대로다 */
      focusSoon(el.cont && el.cont.style.display !== 'none' ? el.cont : el.start);
    }
    if (name === 'play') {
      /* D(전환): 캔버스 크기를 다음 프레임으로 미루지 않는다. 종전 rAF는
         이미 예약된 frame()보다 뒤에 실행돼, 첫 플레이 프레임이 옛 크기(첫
         출격이면 0)로 그려진 뒤 비트맵 리셋+어두운 채움 상태로 페인트됐다
         (= 출격 직후 검은 캔버스 한 프레임). 여기서 동기 측정하면 frame()이
         첫 페인트 전에 올바른 크기로 장면을 그린다. 레이아웃이 아직 없을
         때만 종전처럼 한 프레임 뒤에 다시 시도한다. */
      if (!sizeCabinet()) requestAnimationFrame(function () { sizeCabinet(); });
      /* 전환 애니메이션(scale 1.012)이 도는 동안에는 getBoundingClientRect가
         확대된 값(1340→1356)을 돌려줘 캔버스가 카비닛을 1.2% 넘게 커진다(1920×945
         가로 스크롤 12px). 애니메이션이 끝난 뒤 다시 맞춘다 */
      setTimeout(function () { if (screen === 'play') sizeCabinet(); }, 400);
    }
    try {
      if (SFX.bgm) {
        if (name === 'title') SFX.bgm('title');
        else if (name === 'play') SFX.bgm(S && S.boss ? 'boss' : 'main');
        else if (name === 'intro') SFX.bgm('main');
        else SFX.bgm('result');
      }
    } catch (e) {}
    try { window.scrollTo(0, 0); } catch (e) {}
    /* D(10x r5): 화면 전환 포커스 구조 — 눌렀던 버튼이 숨은 화면에 남으면
       포커스가 body로 떨어져 Tab이 처음부터 다시 시작하고 스크린리더
       위치도 잃는다. 포커스가 실제로 갇힌 경우에만 새 화면의 주 행동으로
       옮긴다(인트로·클리어의 기존 focusSoon이 뒤이어 같은/우선 목표로
       다시 잡으므로 충돌하지 않는다). */
    try {
      var ae = document.activeElement;
      var stranded = ae && ae !== document.body && ae.closest && (
        (ae.closest('.screen') && !ae.closest('.screen').classList.contains('on')) ||
        (name !== 'play' && ae.closest('.help,.pause')));
      if (stranded) {
        var target = name === 'play' ? el.cv
          : name === 'intro' ? el.introGo
          : name === 'clear' ? el.clearNext
          : name === 'title' ? (el.cont && el.cont.style.display !== 'none' ? el.cont : el.start)
          : null;
        if (name === 'report' && el.reportMount) {
          target = el.reportMount.querySelector('h2,h3') || el.reportAgain;
          if (target && target !== el.reportAgain && !target.hasAttribute('tabindex')) {
            target.setAttribute('tabindex', '-1');
          }
        }
        if (target) focusSoon(target);
      }
    } catch (e) {}
  }

  /* D(10x r5): 조작 바 교체(레인↔보스) 포커스 구조 — 포커스된 버튼이
     display:none이 되면 포커스가 body로 떨어진다. 중립 지점인 캔버스로
     옮기면 다음 Tab이 새 조작 버튼으로 바로 이어지고, Enter/Space가
     엉뚱한 보스 답을 누르는 일도 없다. */
  function rescueFocusFrom(box) {
    try {
      var ae = document.activeElement;
      if (box && ae && ae !== document.body && box.contains(ae)) focusSoon(el.cv);
    } catch (e) {}
  }

  /* ---------------------------------------------------------------- pause
     교실에서 잠깐 멈추고 싶을 때 — ✕ / Esc / 탭 전환(앱 전환)으로 연다.
     멈추는 동안 게임 시간(S.elapsed)·보스 타이머·적 이동이 모두 멈춘다. */
  var paused = false, helpPaused = false;
  var navAt = Date.now();   /* 마지막 화면 전환 시각 — Enter·Space 연타 가드(전환 직후 420ms) */
  /* ── G: 오답 일시정지 카드 ──────────────────────────────────────────
     식 판단 오답(장벽을 깨고 통과했으나 손해)일 때만 게임을 멈추고
     고른 식 vs 정답 식·수직선·오개념 설명을 카드로 보여 준다.
     '확인' → 3·2·1 카운트다운(입력 잠금) → 재개.
     · 정답은 멈추지 않는다. v120: 장벽 미파괴라도 손해 쪽을 고른 식 오답이면
       카드로 멈춘다(유리한 쪽을 골랐는데 못 깬 경우는 식 오답이 아니라 배너만).
     · 전 모드 동일 적용. paused=true라 update()가 통째로 멈추므로
       타임어택 시간·피버·아이템 지속시간·적 이동·보스 타이머가 모두 동결된다.
     · wrongHold가 있는 동안 setPaused/openHelp 등 다른 일시정지 경로는
       무시한다(Esc/Enter/✕/탭 전환으로 카드를 건너뛰거나 pause 오버레이가
       겹치는 것 방지). 해제는 확인→카운트다운 완료 또는 화면 전환뿐이다. */
  var wrongHold = null;  /* null | {stage:'card'|'count', n, timer, state} */
  /* G(6차): 일시정지·도움말 다이얼로그 포커스 관리 — 열 때 첫 버튼으로,
     닫을 때 열었던 버튼으로 되돌리고, Tab이 뒤 화면으로 새지 않게 가둔다 */
  var dialogReturnFocus = null, helpReturnFocus = null, restartArmedUntil = 0;
  function focusSoon(elm) {
    if (!elm) return;
    try { elm.focus({ preventScroll: true }); } catch (e) { try { elm.focus(); } catch (e2) {} }
  }
  function trapTab(e, box) {
    if (!box) return;
    var items = box.querySelectorAll('button:not([disabled]), a[href]');
    if (!items.length) return;
    var first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); focusSoon(last); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); focusSoon(first); }
    else if (!box.contains(document.activeElement)) { e.preventDefault(); focusSoon(first); }
  }
  function isInteractive(t) {
    return !!(t && t.closest && t.closest('button, a, input, select, textarea, [role="radio"], [contenteditable]'));
  }
  /* 모달(도움말·일시정지·오답 카드)이 열려 있는 동안 배경 .app을 inert로 잠근다 —
     포인터·Tab·스크린리더 가상 커서가 뒤 화면으로 새지 않게(모달은 .app 밖).
     inert 미지원 환경은 focusin 가드가 밖으로 나간 포커스를 모달 안으로 돌려놓는다.
     모달을 닫을 때는 inert를 먼저 풀고 포커스를 되돌려야 배경 버튼에 포커스가 먹는다. */
  function setInert(node, on) {
    if (node && 'inert' in node) { try { node.inert = !!on; } catch (e) {} }
  }
  function topModalBox() {
    if (el.wrongPause && el.wrongPause.classList.contains('on')) return el.wrongPause;
    if (el.help && el.help.classList.contains('on')) return el.help;
    if (el.pause && el.pause.classList.contains('on')) return el.pause;
    return null;
  }
  function syncModalInert() {
    setInert(el.app, !!topModalBox());
  }
  /* G(6차): '처음부터' 오터치 방지 — 첫 누름은 확인 문구로 무장만 하고,
     3초 안에 한 번 더 눌러야 실제로 재시작한다 */
  function disarmRestart() {
    restartArmedUntil = 0;
    /* D(심층3): 타임어택·무한에서도 '이 스테이지 처음부터'라고 적혀 있었다 */
    if (el.pauseRestart) el.pauseRestart.textContent =
      (S && S.mode !== 'campaign') ? '이 모드 처음부터' : '이 스테이지 처음부터';
  }
  function armOrRestart() {
    if (Date.now() < restartArmedUntil) { disarmRestart(); restartStage(); return; }
    restartArmedUntil = Date.now() + 3000;
    if (el.pauseRestart) el.pauseRestart.textContent = '정말 처음부터? 한 번 더 누르면 재시작';
    SFX.play('click');
    setTimeout(function () { if (Date.now() >= restartArmedUntil) disarmRestart(); }, 3100);
  }
  function pauseText() {
    if (!S || !el.pauseMeta) return;
    var label = S.mode === 'campaign'
      ? (S.stage ? S.stage.badge + ' ' + S.stage.name : '스테이지 모드')
      : MODES[S.mode].label;
    var bits = [levelInfo().name, label, '점수 ' + S.score.toLocaleString(), '분대 ' + D.disp(Math.round(S.squad * 10) / 10)];
    if (S.mode === 'timeattack') bits.push(S.taFinal ? '마지막 게이트 진행 중' : '남은 시간 ' + Math.ceil(S.taLeft) + '초');
    else if (S.mode === 'endless') bits.push('하트 ' + Math.max(0, S.hearts));
    else if (S.stage) bits.push('게이트 ' + Math.min(S.ri + 1, S.stage.rounds.length) + '/' + S.stage.rounds.length);
    el.pauseMeta.textContent = bits.join(' · ');
    /* D(심층3): 나가기의 실제 결과를 모드별로 예고 — 캠페인은 이어하기 지점 유지,
       타임어택·무한은 현재 점수로 종료·기록된다(종전 문구는 둘을 구분하지 않았다).
       R4: 캠페인이라도 나갔을 때 타이틀에 이어하기가 뜨지 않는 자리(① 신규 등)에서는
       '이어하기 지점이 남는다'고 약속하지 않는다 — 실제 화면과 어긋났다. */
    if (el.pauseNote) {
      var campResumable = hasCheckpoint() || (!pCleared() && (save.stageLv[curKey()] || 0) > 0);
      el.pauseNote.textContent = S.mode !== 'campaign'
        ? '지금 나가면 현재 점수로 판이 종료되고 기록·리포트로 가요. 처음부터는 실수 방지를 위해 두 번 눌러야 해요.'
        : (campResumable
          ? '나가도 이어하기 지점(스테이지 시작 · 누적 점수)과 최고 기록·오개념 기록은 남아요. 처음부터는 실수 방지를 위해 두 번 눌러야 해요.'
          : '나가면 지금 스테이지는 처음부터 다시 시작돼요. 최고 기록·오개념 기록은 남아요. 처음부터는 실수 방지를 위해 두 번 눌러야 해요.');
    }
    disarmRestart();
  }
  function setPaused(on) {
    if (wrongHold) return;  /* G: 오답 카드/카운트다운 중에는 다른 일시정지·재개 경로 차단 */
    if (on) {
      if (!S || S.done || screen !== 'play' || !el.pause) return;
      pauseText();
      dialogReturnFocus = document.activeElement;
      disarmRestart();
      el.pause.classList.add('on');
      paused = true;
      freezeDomNotices();  /* D: 일시정지·도움말 뒤에서 토스트·피드 타이머가 만료되지 않게 */
      syncModalInert();
      focusSoon(el.pauseResume);
      keys.left = false; keys.right = false; keyLast = 0;  /* A2: 마지막 키 우선 상태도 함께 초기화 */
      ptr = null; steerVel = 0; steerKey = false;  /* A: 멈추는 동안 관성이 새지 않게 */
      if (el.cv) el.cv.classList.remove('grabbing');
      SFX.play('click');
      if (SFX.bgm) SFX.bgm('pause');
    } else {
      if (!paused) return;
      paused = false;
      thawDomNotices();  /* D: 동결했던 공지를 남은 시간만큼 다시 보여 준다 */
      disarmRestart();
      if (el.pause) el.pause.classList.remove('on');
      syncModalInert();  /* inert를 먼저 풀어야 아래 포커스 복귀가 배경 버튼에 먹는다 */
      /* 포커스가 다이얼로그 안에 있을 때만 열었던 버튼으로 복귀(클릭 재개 시 포커스 점프 방지).
         단 레인·보스 버튼으로 돌아가면 이후 Space가 그 버튼을 눌러 버리므로 포커스만 푼다 */
      if (el.pause && el.pause.contains(document.activeElement)) {
        if (dialogReturnFocus && dialogReturnFocus.closest && dialogReturnFocus.closest('.lane-tap, #boss-row')) {
          if (document.activeElement.blur) document.activeElement.blur();
        } else focusSoon(dialogReturnFocus);
      }
      last = 0; /* 멈춘 시간이 dt로 넘어오지 않게 */
      if (SFX.bgm) SFX.bgm('resume');
    }
  }
  /* G: 오답 카드 열기 — 내용은 showFeedBad와 같은 재료(eqOfSide·numberlineSvg·
     EXTRA_MISS/MISS note)를 재사용하되, 배너 타이머 없이 확인 전까지 유지한다.
     cho/oth는 실드 방어 전 원래 결과값(학습 비교는 원래 식끼리 해야 한다). */
  function openWrongPause(code, chosenSide, otherSide, n, cho, oth, shielded, blocked) {
    if (!S || S.done || screen !== 'play' || paused || wrongHold || !el.wrongPause || !el.wrongBody) return false;  /* 이미 멈춘 상태(디버그 resolve 등)면 카드 없이 배너만 */
    var m = EXTRA_MISS[code] || MISS[code] || { label: '계산 실수', note: '식을 한 단계씩 다시 계산해 보세요.' };
    var note = (code === 'mult-vs-add' && multNote(n)) || m.note;
    var dmg = Math.round((oth - cho) * 10) / 10;
    /* 힌트→재시도→공개: 같은 오개념 첫 오답은 정답 수치를 가리고 힌트만,
       다음 라운드에 같은 개념 변형을 재출제한다. 두 번째부터(또는 재출제 불가 시) 전체 공개. */
    S.wrongSeenCodes = S.wrongSeenCodes || {};
    /* 같은 개념 재출제가 실제로 가능한지 먼저 확인한다 — 캠페인은 남은 게이트 중
       같은 miss 코드가 있을 때만, 타임어택·무한은 풀 전체에서 찾을 수 있으면 된다
       (배율 게이트의 mult-vs-add는 D.POOL에 없으므로 재출제 불가) */
    var retryOK = code !== 'mult-vs-add';
    if (S.mode === 'campaign') {
      retryOK = false;
      if (S.stage && S.campOrder) {
        for (var rq = S.ri + 1; rq < S.stage.rounds.length; rq++) {
          var rqr = S.stage.rounds[S.campOrder[rq]];
          if ((rqr.L && rqr.L.miss === code) || (rqr.R && rqr.R.miss === code)) { retryOK = true; break; }
        }
      }
    }
    var hintOnly = !S.wrongSeenCodes[code] && retryOK;
    S.wrongSeenCodes[code] = (S.wrongSeenCodes[code] || 0) + 1;
    if (hintOnly && retryOK) S.retryMiss = code;
    var taPenalty = S.mode === 'timeattack' && !S.taFinal && (S.taLeft || 0) > 0;
    if (taPenalty) { S.taLeft = Math.max(0, (S.taLeft || 0) - 3); syncHUD(); }  /* 오답 카드 시간 비용 */
    /* D: 고른 식(붉음)/정답 식(청록)을 수직선 점 색과 같은 색 띠+칩으로 갈라
       한눈에 비교되게 한다. 식 <b>의 nowrap(.feed .fq b)은 긴 식이 좁은 화면에서
       카드 밖으로 넘치므로 카드 안에서만 줄바꿈을 허용한다. 손해량은 정답 식 뒤에
       붙이면 좁은 폭에서 고아 줄이 되기 쉬워 별도 알약 줄로 뺀다. */
    /* A(10x r2): 인라인 스타일을 클래스로 옮겼다 — 카드 전체를 한 화면에
       맞추는 --wc(축소 배율) 변수를 park.css가 모든 크기에 곱할 수 있어야
       하기 때문이다. 색·모양은 종전 인라인 값 그대로다. */
    function eqRow(chip, cls, side, val) {
      return '<div class="fq wrong-eq ' + cls + '">' +
        '<span class="wrong-chip">' + chip + '</span>' +
        '<b>' + eqOfSide(side, n, val) + '</b></div>';
    }
    /* D: 비교 순서를 식 → 수직선 → 설명으로. 종전엔 설명 뒤에 수직선이 있어
       짧은 화면에서는 스크롤해야만 보였고, 확인 버튼(sticky)에 가려
       수직선을 못 본 채 확인하기 쉬웠다. 지금 분대 수도 함께 적어
       식의 출발 숫자가 어디서 왔는지 카드 안에서 닫히게 한다. */
    /* A(10x r2): 세로로만 쌓던 본문을 머리/식/수직선/설명 구역으로 나눴다.
       좁은 세로 화면은 1열 압축, 넓고 낮은 화면(가로 폰·짧은 창)은
       park.css가 2열로 재배치해 스크롤 없이 한 화면에 들어간다.
       '더 있어요' 스크롤 힌트는 스크롤 자체가 없어져 함께 제거했다. */
    el.wrongBody.innerHTML =
      '<div class="wrong-head">' +
        '<div class="ft"><span class="tag">오답</span>' + m.label + '</div>' +
        '<div class="wrong-sub">통과 전 분대 ' + D.disp(n) + '에 두 식을 적용한 결과예요' + (taPenalty ? ' · ⏱ 남은 시간 −3초' : '') + '</div>' +
      '</div>' +
      '<div class="wrong-main">' +
        '<div class="wrong-eqs">' +
          eqRow('고른 식', 'pick', chosenSide, cho) +
          (hintOnly ? '<div class="fq wrong-eq ans"><span class="wrong-chip">힌트</span><b>다른 쪽 식을 다시 계산해 보세요' + (retryOK ? ' — 다음 게이트에서 같은 개념이 다시 나옵니다' : '') + '</b></div>' : eqRow('정답 식', 'ans', otherSide, oth)) +
          (hintOnly ? '' : '<div class="wrong-dmg"><span>고른 식이 정답 식보다 ' + D.disp(Math.abs(dmg)) + ' 작아요</span></div>') +
        '</div>' +
        '<div class="wrong-visual">' +
          (hintOnly
            ? '<div class="wrong-nl-cap">수직선에서 오른쪽에 있을수록 더 큰 수예요</div>'
            : '<div class="wrong-nl-cap">수직선 — 오른쪽에 있을수록 더 큰 수</div>' + numberlineSvg(cho, oth, { big: true })) +
        '</div>' +
        '<div class="wrong-notes">' +
          '<p>' + note + '</p>' +
          (blocked
            ? (shielded
              ? '<p>장벽을 부수지 못해 식은 적용되지 않았고, 🛡️ 실드가 충돌을 막아 분대는 줄지 않았어요' + (S.mode === 'endless' ? ' (하트도 그대로예요)' : '') + '. 유리한 쪽 장벽을 쏴서 깨고 통과하세요.</p>'
              : '<p>장벽을 부수지 못해 식은 적용되지 않았고, 충돌로 분대가 1 줄었어요. 유리한 쪽 장벽을 쏴서 깨고 통과하세요.</p>')
            : (shielded ? '<p>🛡️ 실드가 막아 분대는 그대로예요' + (S.mode === 'endless' ? ' (하트도 줄지 않아요)' : '') + '. 그래도 식만 보면 고른 쪽 결과가 더 작았어요.</p>' : '')) +
        '</div>' +
      '</div>';
    hideFeed();  /* 같은 내용이 배너와 카드에 이중으로 뜨지 않게 */
    wrongHold = { stage: 'card', n: 3, timer: null, state: S };
    freezeDomNotices();  /* D: 카드 뒤에서 토스트·콤보·피드 타이머가 만료되지 않게 동결(재개 시 복원) */
    paused = true;
    keys.left = false; keys.right = false; keyLast = 0;  /* A2: 마지막 키 우선 상태도 함께 초기화 */
    ptr = null; steerVel = 0; steerKey = false;  /* 관성이 재개 순간으로 새지 않게 */
    if (el.cv) el.cv.classList.remove('grabbing');
    if (el.wrongCount) el.wrongCount.textContent = '';
    /* D(치명): 카드는 .feed를 재활용하는데 .feed{pointer-events:none}(index.html)이라
       park.css의 .wrong-card/.wrong-ok 규칙이 이를 되돌리지 않아 '확인' 버튼까지
       마우스 클릭·터치가 그대로 통과했다(Enter는 document 키 핸들러라 작동).
       카드 자체도 되살려야 좁고 낮은 화면에서 overflow 스크롤이 된다.
       CSS 파일과 충돌하지 않게 여기서 인라인으로 복구한다
       (CSS로 옮긴다면 .wrong-pause .wrong-card,.wrong-ok{pointer-events:auto}). */
    el.wrongPause.style.pointerEvents = 'auto';
    if (el.wrongCard) el.wrongCard.style.pointerEvents = 'auto';
    if (el.wrongOk) {
      el.wrongOk.style.pointerEvents = 'auto';
      el.wrongOk.style.touchAction = 'manipulation';  /* 터치 더블탭 줌 지연 방지 */
      el.wrongOk.style.cursor = 'pointer';
      el.wrongOk.textContent = '확인 — 3·2·1 뒤에 재개';  /* D: 확인 뒤 흐름을 버튼에서 예고 */
    }
    el.wrongPause.classList.remove('counting');
    el.wrongPause.classList.add('on');
    syncModalInert();
    fitWrongCard();  /* A(10x r2): 지난 카드의 축소 배율을 버리고 이번 본문을 한 화면에 맞춤 */
    /* D: focus가 카드를 버튼까지 스크롤해 제목·식이 밀려나지 않게 */
    if (el.wrongOk) { el.wrongOk.disabled = false; try { el.wrongOk.focus({ preventScroll: true }); } catch (e) { try { el.wrongOk.focus(); } catch (e2) {} } }
    if (SFX.bgm) SFX.bgm('pause');
    return true;
  }
  /* G: '확인' → 3·2·1 카운트다운. 이 구간도 paused 유지라 게임 시간은
     동결되고 입력은 잠긴다(키 핸들러·canMove·steerLane 가드). */
  /* A(10x r2): 오답 카드는 스크롤하지 않는다. 먼저 park.css의 압축·2열
     배치로 맞추고, 그래도 넘치는 극단(아주 낮고 좁은 화면·긴 설명+추가
     안내 동시)에서는 --wc 배율을 줄여 글자·여백·수직선을 함께 축소한다.
     overflow:hidden인 카드도 scrollHeight는 잘린 본문 전체 높이를 주므로
     그 비율만큼 줄이면 된다. 줄바꿈이 바뀌어 한 번에 안 맞을 수 있어
     최대 4회 반복하고, 하한 0.62 아래로는 읽을 수 없어 더 줄이지 않는다
     (그보다 낮은 화면은 사실상 없음 — 가로 폰 ~360px도 2열로 들어간다). */
  function fitWrongCard() {
    if (!el.wrongCard || !el.wrongPause || !el.wrongPause.classList.contains('on')) return;
    if (el.wrongPause.classList.contains('counting')) return;
    var scale = 1;
    el.wrongCard.style.setProperty('--wc', '1');
    for (var i = 0; i < 4; i++) {
      var avail = el.wrongCard.clientHeight;
      var need = el.wrongCard.scrollHeight;
      if (!avail || need <= avail + 1) break;
      var next = Math.max(0.62, scale * avail / need);
      if (next >= scale - 0.005) { scale = next; el.wrongCard.style.setProperty('--wc', String(scale)); break; }
      scale = next;
      el.wrongCard.style.setProperty('--wc', String(scale));
    }
  }
  function confirmWrongPause() {
    if (!wrongHold || wrongHold.stage !== 'card') return;
    wrongHold.stage = 'count';
    wrongHold.n = 3;
    if (el.wrongOk) el.wrongOk.disabled = true;
    if (el.wrongPause) el.wrongPause.classList.add('counting');
    SFX.play('click');
    wrongCountStep();
  }
  function wrongCountStep() {
    if (!wrongHold || wrongHold.stage !== 'count') return;
    if (wrongHold.n <= 0) { resumeFromWrong(); return; }
    if (el.wrongCount) {
      /* D: 숫자만으로는 남은 박자가 안 읽혀 점 3개(남은 수만큼 채움)+안내를 함께.
         aria-live가 점까지 읽지 않게 장식은 aria-hidden, 의미는 aria-label로. */
      var dots = '';
      for (var di = 0; di < 3; di++) dots += di < wrongHold.n ? '●' : '○';
      el.wrongCount.setAttribute('aria-label', '재개까지 ' + wrongHold.n);  /* D: 틱은 0.6초 간격이라 '초' 표기는 실제와 달랐다 */
      el.wrongCount.innerHTML = String(wrongHold.n) +
        '<div aria-hidden="true" style="font-size:17px;letter-spacing:8px;line-height:1.2;color:#7d8da6">' + dots + '</div>' +
        '<div aria-hidden="true" style="font-size:14px;font-weight:800;letter-spacing:0;color:#5a6b84">곧 재개합니다 — 손을 준비하세요</div>';
      el.wrongCount.style.animation = 'none'; void el.wrongCount.offsetWidth; el.wrongCount.style.animation = '';  /* 숫자마다 틱 애니메이션 재시작 */
    }
    SFX.play('countdown', { n: 6 - wrongHold.n });  /* 타임어택 틱과 같은 소리 체계 */
    wrongHold.n--;
    wrongHold.timer = setTimeout(wrongCountStep, 600);  /* D: 틱 애니메이션(.6s)과 같은 박자 */
  }
  function resumeFromWrong() {
    var state = wrongHold && wrongHold.state;
    clearWrongPause();
    paused = false;
    last = 0;  /* 멈춘 시간이 dt로 넘어오지 않게(setPaused 해제와 동일) */
    /* G: 재개 직후 갑자기 죽지 않게 짧은 무적 유예 — 카드 읽는 동안
       적이 코앞까지 와 있어도 손을 다시 잡을 시간을 준다.
       기존 invuln(접촉·함정 피해 차단)을 재사용하고, 더 긴 기존 무적은 유지. */
    if (state && S === state && !S.done) S.invuln = Math.max(S.invuln || 0, 1.2);
    thawDomNotices();  /* D: 동결했던 공지를 재개 뒤에 남은 시간만큼 다시 보여 준다 */
    if (SFX.bgm) SFX.bgm('resume');
  }
  /* G: 카드/카운트다운 정리만 한다(paused 해제는 호출자 몫 — show()는
     paused를 직접 끄고, resumeFromWrong은 카운트다운 뒤에 끈다). */
  function clearWrongPause() {
    if (wrongHold && wrongHold.timer) clearTimeout(wrongHold.timer);
    wrongHold = null;
    if (el.wrongPause) el.wrongPause.classList.remove('on', 'counting');
    if (el.wrongCount) el.wrongCount.textContent = '';
    syncModalInert();
  }
  function openHelp() {
    if (wrongHold) return;  /* G: 오답 카드 위로 도움말이 겹치지 않게 */
    helpReturnFocus = document.activeElement;
    if (screen === 'play' && S && !S.done && !paused) { helpPaused = true; setPaused(true); }
    el.help.classList.add('on');
    syncModalInert();
    focusSoon(el.helpClose);
    SFX.play('click');
  }
  function closeHelp() {
    var wasInHelp = el.help && el.help.contains(document.activeElement);
    el.help.classList.remove('on');
    syncModalInert();  /* 일시정지 위에서 연 도움말이면 일시정지가 아직 열려 있어 inert 유지 */
    if (helpPaused) { helpPaused = false; setPaused(false); }
    /* R4: 일시정지 위에서 연 도움말을 닫으면 배경은 여전히 inert라 도움말을 열었던
       배경 버튼으로 돌아갈 수 없다 — 일시정지 대화상자 안(열었던 버튼)으로 돌린다 */
    if (wasInHelp) {
      if (el.pause && el.pause.classList.contains('on')) {
        if (helpReturnFocus && el.pause.contains(helpReturnFocus)) focusSoon(helpReturnFocus);
        else focusSoon(el.pauseResume);
      } else focusSoon(helpReturnFocus);
    }
  }
  /* '이 스테이지 처음부터' — 버린 판의 시도는 그 스테이지 집계에서 빼 준다.
     (누적 점수·오개념 진단은 그대로 이어 간다. 리포트 정답률만 실제 판으로 남긴다) */
  function resetStageStat(idx) {
    if (!S || !S.stat || !S.stat.rows || !S.stat.rows[idx]) return;
    var row = S.stat.rows[idx];
    S.stat.total = Math.max(0, S.stat.total - row.total);
    S.stat.firstTry = Math.max(0, S.stat.firstTry - row.firstTry);
    row.total = 0; row.firstTry = 0;
  }

  function restartStage() {
    if (wrongHold) return;  /* G */
    setPaused(false);
    if (!S) return show('title');
    if (S.mode === 'campaign') {
      resetStageStat(S.stageIdx);
      /* 버린 시도의 점수·콤보도 스테이지 시작 시점으로 되돌린다 — 재시작으로 점수를 불리거나
         버린 판의 콤보가 누적 최대 콤보에 남지 않게(g3u6 재시작과 같은 규칙) */
      S.score = S.scoreBase || 0;
      S.maxCombo = S.maxComboBase || 0;
      S.combo = 0;
      enterStage(S.stageIdx, true); show('play'); startRound();
    } else { startMode(S.mode); }
  }

  /* -------------------------------------------------------------- viewport */
  var screen = 'title';
  var cv, ctx, W = 0, H = 0, DPR = 1;
  /* E(심층1·성능): 적응형 품질 — 종전에는 모든 기기가 DPR 최대 2 고정이라
     저사양 모바일·큰 화면에서 픽셀 수가 프레임 예산을 넘겨 발사 박자와
     드래그가 함께 끊겼다. update+draw 실측 시간(EMA)이 예산을 지속적으로
     넘으면 내부 해상도 배율과 파티클 상한을 단계적으로 낮추고, 여유가
     오래 이어지면 한 단계씩 되돌린다(히스테리시스+쿨다운으로 진동 방지).
     CSS 크기·게임 기하·판정은 그대로라 조준·가독성 구조는 변하지 않는다. */
  var Q_STEPS = [
    { scale: 1, parts: 260 }, { scale: 0.8, parts: 200 },
    { scale: 0.65, parts: 150 }, { scale: 0.5, parts: 110 }
  ];
  var qStep = 0, qWorkEma = 0, qSlowN = 0, qFastN = 0, qWarmN = 0, qCoolUntil = 0;
  function applyQuality(step) {
    qStep = clamp(step, 0, Q_STEPS.length - 1);
    PART_MAX = Q_STEPS[qStep].parts;
    qSlowN = 0; qFastN = 0;
    if (screen === 'play' && W > 0 && H > 0) {
      resizePlay(W, H);
      /* 비트맵 리셋 직후의 어두운 배경이 한 프레임 합성되지 않게 즉시 다시 그린다 */
      try { drawPlay((last || 0) / 1000); } catch (e) { frameError(e, true); }
    }
  }
  function qualityTick(workMs) {
    if (!(workMs >= 0) || !isFinite(workMs)) return;
    qWorkEma = qWorkEma ? qWorkEma * 0.92 + workMs * 0.08 : workMs;
    if (++qWarmN < 120) return;   /* 첫 판 이미지 디코드·워밍업 스파이크 제외 */
    var now = (global.performance && performance.now) ? performance.now() : Date.now();
    if (now < qCoolUntil) { qSlowN = 0; qFastN = 0; return; }
    if (qWorkEma > 13 && qStep < Q_STEPS.length - 1) {
      qFastN = 0;
      if (++qSlowN >= 45) { qCoolUntil = now + 4000; applyQuality(qStep + 1); }
    } else if (qWorkEma < 5 && qStep > 0) {
      qSlowN = 0;
      if (++qFastN >= 900) { qCoolUntil = now + 10000; applyQuality(qStep - 1); }
    } else { qSlowN = 0; qFastN = 0; }
  }
  /* HR: 배경 일러스트(9:16)의 실제 소실점 높이. 배경을 왜곡 없이 꽉 채우므로
     화면 좌표의 지평선과 정확히 일치한다. 소실점 X는 언제나 W/2. */
  var HR = 0.40;   /* v2.1: 지평선을 올려 플레이 영역을 화면 대부분으로 */
  var G = {
    f: 430, h: 0, horizon: 0, road: 0, cx: 0,
    zSquad: 430, zPass: 430, gateTop: 165, ySquad: 0.87
  };
  var TC, TX, TW = 0, TH = 0, TDPR = 1;
  var stars = [], nebula = [], ufos = [];

  var LANE_COL = ['167,139,250', '167,139,250'];  /* 좌우 동일 보라 — 색 편향 제거 */

  /* 게이트 연출 색 — 유리한 쪽은 청록 크리스탈, 불리한 쪽은 붉은 위험 장벽 */
  var GOOD_RGB = '78,240,218';
  var BAD_RGB = '255,84,104';
  var NEUTRAL_RGB = '148,163,255';  /* 판정 전 양쪽 공통 중립색 — 색으로 정답을 알려주지 않는다 */
  var GATE_GAP = 640;                /* 게이트 뒤 최소 간격(z) — 뒤쪽 적은 이 안쪽으로 붙지 않는다 */
  var GATE_GAP_EASE = 260;           /* 그 간격에 가까워질수록 게이트 속도까지 서서히 줄이는 구간 */
  var SHARD_COLS = ['#c8ffff', '#8ff8ee', '#ffffff', '#63e6dc', '#b8f6ff'];
  /* 분대 수 상한 — 게이트 식이 두 자리를 넘지 않게 묶는다(암산 가능 범위). */
  var SQ_MAX = 99;

  /* 특수 아이템 5종 — 병력 배럴과 함께 드물게 등장한다 */
  var PICKUP_META = {
    rapid: { rgb: '255,178,54', ink: '#5a3600', icon: '⚡', label: '연사' },
    spread: { rgb: '182,120,255', ink: '#2c0e52', icon: '🔫', label: '확산' },
    shield: { rgb: '78,224,214', ink: '#083832', icon: '🛡️', label: '실드' },
    drone: { rgb: '120,196,255', ink: '#062a4a', icon: '🛸', label: '드론' },
    rocket: { rgb: '255,146,88', ink: '#4a1200', icon: '🚀', label: '바주카' }
  };

  /* C(6차): 사격 보너스 게이트 — 원래 식은 고정, 보너스는 별도 칩. 사격 보너스는 식 종류와 무관하게 양쪽 같은 상한 +2로 축소한다.
     종전 덧셈·뺄셈 +5/그 외 +3/배율 +2의 비대칭은 오래 쏜 쪽이 원래 식 비교를
     뒤집는 인상을 줬다. 실제 상한은 freshGates에서 두 결과 차이보다 작게
     한 번 더 묶어(gateBonusCap), 보너스만으로는 우열이 뒤집히지 않는다. */
  var GBONUS_MAX = 2;
  /* C(6차): 장벽 코어 보호막 — gateZ가 이 값보다 멀면 HP가 25% 아래로
     내려가지 않아 선택이 조기 확정되지 않는다. 식을 읽을 시간을 보장하고,
     보호막이 풀린 뒤(통과까지 약 1.4초)에도 반대쪽으로 바꿔 깰 여지가 남는다. */
  var GATE_CONFIRM_Z = 950;
  /* D: 배율 라운드 오개념 — data.js를 고치지 않으려고 엔진 쪽에 둔다.
     missList·showFeedBad가 data.js의 MISS보다 먼저 이 표를 본다. */
  var EXTRA_MISS = {
    'mult-vs-add': {
      label: '덧셈과 배율의 비교',
      note: '×2는 지금 병력만큼, ×1.5는 병력의 절반만큼 늘어납니다. 더해지는 양끼리 비교하세요.',
      line: '오늘은 <b>×2는 지금 수만큼, ×1.5는 절반만큼</b> 늘어난다는 것만 짚어 주세요.'
    }
  };
  var DRONE_T = 10;                  /* 지원 드론 지속(초) */
  var ROCKET_T = 8;                  /* 바주카 지속(초) */
  var ROCKET_CD = 1.55;              /* 바주카 발사 주기 */

  /* ── C(탑로드 3): 스테이지별 새 요소 — 한 번에 하나씩 단계 도입 ──
     데이터는 engine에만 둔다(data.js 문항 무수정). 원칙:
     · 게이트 식 판단이 핵심 — 새 요소는 게이트 HP·식·판정을 건드리지 않는다
     · 게이트 앞뒤 안전 구간(gateClearZ·함정 버퍼)에는 새 개체를 만들지 않는다
     · 캠페인 전용(stageIdx 기준). 타임어택·무한은 기존 규칙 그대로다 */
  var STAGE_FEATURES = [
    { icon: '🧭', title: '기본 돌파',
      intro: '새 요소는 없습니다. 톱니·전기 가시 같은 지형 함정도 나오지 않으니 <b>두 게이트 식 중 더 큰 쪽</b>을 고르는 데만 집중하세요.' },
    { icon: '⚠', title: '함정 예고 구간',
      intro: '회전 톱니·전기 가시가 등장합니다. <b>왼쪽/오른쪽·도착까지 남은 초</b> 예고와 붉은 띠를 보고 반대 레인으로 피하세요. 지금 위험한 레인에 서 있으면 초록 안전 레인이 함께 표시됩니다.' },
    { icon: '🛟', title: '구조 캡슐',
      intro: '우리 병사가 갇힌 <b>구조 캡슐</b>이 나타납니다. 라벨의 <b>+숫자</b>(+3~6)만큼 합류하고, 병력이 적을 때 조금 더, 많을 때 조금 덜 줍니다. 못 깨고 지나가도 피해는 없으니 게이트 식 판단이 먼저입니다.' },
    { icon: '💥', title: '광역 펄스',
      intro: '게이트 구간에서 주기적으로 <b>광역 펄스</b>가 자동으로 터져 앞쪽 적 무리를 쓸어냅니다. <b>발사 직전 예고 링</b>과 하단 칩(남은 초·준비됨 표시)으로 시점을 알 수 있고, 게이트·캡슐·배럴은 건드리지 않습니다.' },
    { icon: '🔥', title: '결전 · 실드 과열',
      intro: '지금까지의 요소가 모두 나오고 펄스 주기가 빨라집니다. 최종 보스 실드가 절반 이하로 줄면 <b>과열</b>되어, 정답 3연속마다 과열 폭발로 실드 1겹이 추가로 깨집니다. 제한시간과 오답 피해는 그대로입니다.' }
  ];
  function stageFeature(idx) {
    return STAGE_FEATURES[clamp(idx || 0, 0, STAGE_FEATURES.length - 1)];
  }
  function pulsePeriod() { return S && S.stageIdx >= 4 ? 7.5 : 9; }

  /* 9:16 캔버스가 화면의 주인공 — 남는 공간 안에서 폭·높이를 맞춘다.
     · 모바일/세로: 9:16 세로 화면 그대로 (상한 480px)
     · PC·가로 태블릿: 9:16에 묶이지 않고 화면을 채우는 와이드 캔버스(4:3~16:10) */
  function isWide() {
    /* v2.1 탑로드식 러너: PC에서도 세로 화면이 주인공이다 */
    return false;
  }

  function cabinetCapW() {
    var vw = global.innerWidth || 0;
    return vw >= 1440 ? 1100 : (vw >= 1100 ? 1020 : (vw >= 900 ? 940 : (vw >= 768 ? 720 : 480)));  /* v114(D): sizeCabinet 상한과 일치 */
  }

  function sizeCabinet() {
    if (!el.cabinet || screen !== 'play') return false;
    var r = el.cabinet.getBoundingClientRect();
    /* offset/client 크기는 transform을 무시한다 — 화면 전환 애니메이션(scale 1.012)이
       도는 중에도 실제 배치 크기를 잰다(getBoundingClientRect는 1.2% 부푼 값을 준다) */
    var maxW = el.cabinet.clientWidth || r.width;
    var maxH = el.cabinet.clientHeight || r.height;
    var vw = global.innerWidth || 0;
    /* v137 모바일 풀블리드: 600px 이하 세로 화면에서는 캔버스가 좌우 여백·액자
       없이 화면 폭을 그대로 꽉 채우고, 높이는 남은 세로 공간을 모두 쓴다.
       (종전 0.66 비율은 360×640처럼 짧은 화면에서 좌우로 20px씩 비었다.)
       HUD·프롬프트·하단 버튼만 좌우 6px씩 안쪽으로 들여 가장자리 버튼이
       화면 끝에 붙지 않게 한다. 768 태블릿·PC 와이드 레이아웃은 그대로다. */
    if (vw <= 600 && global.innerWidth && global.innerHeight >= global.innerWidth) {
      var mw = maxW, mh = maxH;
      if (!(mw > 40 && mh > 40)) return false;
      var chromeW = Math.max(0, mw - 12);
      el.wrap.style.width = mw.toFixed(2) + 'px';
      el.wrap.style.height = mh.toFixed(2) + 'px';
      el.cabinet.style.setProperty('--cv-w', mw.toFixed(1) + 'px');
      if (el.playHead) el.playHead.style.width = chromeW.toFixed(2) + 'px';
      if (el.hud) {
        el.hud.style.width = chromeW.toFixed(2) + 'px';
        el.hud.classList.toggle('narrow', mw < 400);
      }
      if (el.controls) el.controls.style.width = chromeW.toFixed(2) + 'px';
      resizePlay(mw, mh);
      return true;
    }
    /* 세로 풀스크린: 높이를 끝까지 쓰고 폭은 높이의 0.66배까지.
       좁은 화면에서는 폭을 끝까지 쓴다. */
    var h = maxH;
    /* v114(D): 데스크톱 캔버스 확대 — 화면 폭에 따라 비율을 단계적으로 키운다.
       상한 1.00(정사각)으로 묶어 세로형 게임 비율·가독성을 지키고,
       art.js pickBg의 와이드 배경 전환점(1.05)을 넘지 않아 배경 소실점이 어긋나지 않는다.
       모바일(<900px)은 기존 0.66 그대로. */
    /* E(심층2): 비율·상한을 뷰포트 폭에 연속으로 잇는다 — 종전 단계식은
       1439→1440px에서 캔버스가 한 번에 6% 튀어 리사이즈 중 레이아웃이
       계단처럼 흔들렸다. 높이가 먼저 막히는 짧고 넓은 데스크톱(노트북
       가로·분할 화면)에서는 남는 가로 공간의 84%까지 비율을 넓혀
       (최대 1.18) 양옆 죽은 여백을 배경 풍경으로 쓴다. 1.05를 넘는
       와이드 배경은 layoutScene이 소실점·지평선을 맞춰 받는다.
       도로 폭은 높이 기준 상한이 그대로라 게임 기하는 변하지 않는다. */
    function ramp(x, x0, x1, y0, y1) {
      return y0 + (y1 - y0) * clamp((x - x0) / (x1 - x0), 0, 1);
    }
    var ratio = vw < 900 ? 0.66
      : vw < 1100 ? ramp(vw, 900, 1100, 0.86, 0.94)
      : ramp(vw, 1100, 1440, 0.94, 1.00);
    var capW = vw < 900 ? 9999
      : vw < 1100 ? ramp(vw, 900, 1100, 940, 1020)
      : vw < 1680 ? ramp(vw, 1100, 1680, 1020, 1180)
      : ramp(vw, 1680, 1920, 1180, 1260);
    if (vw >= 900 && maxH > 0) {
      ratio = Math.min(1.18, Math.max(ratio, (maxW / maxH) * 0.84));
    }
    /* R6: 낮은 가로 창(740×420·844×390) — 종전에는 폭 0.66 비율이라
       캔버스가 153~185px로 줄어 플레이가 불가능했고 회전 안내로 막았다.
       높이 480 이하·폭 640 이상 가로 화면에서는 높이를 끝까지 쓰고 가로는
       남는 공간의 84%까지(와이드 배경 1.5비율 상한) 넓혀 가로 캔버스로 플레이한다. */
    if (vw >= 640 && maxH > 0 && (global.innerHeight || 0) <= 480 && vw > (global.innerHeight || 0)) {
      ratio = Math.min(1.5, Math.max(ratio, (maxW / maxH) * 0.84));
    }
    var w = Math.min(maxW, h * ratio, capW);
    if (w >= maxW) { w = maxW; h = Math.min(maxH, w / 0.52); }
    if (!(w > 40)) return false;
    el.wrap.style.width = w.toFixed(2) + 'px';
    el.wrap.style.height = h.toFixed(2) + 'px';
    /* 여백 빛 기둥(park.css)이 스테이지 가장자리가 아닌 실제 캔버스
       가장자리에 붙도록 캔버스 폭을 CSS 변수로 넘긴다 */
    el.cabinet.style.setProperty('--cv-w', w.toFixed(1) + 'px');
    /* HUD·프롬프트·조작 바를 캔버스와 같은 폭으로 정렬 — 종전 상한
       (940/980/900)에서는 넓은 캔버스 양옆으로 크롬만 안쪽에 떠 있었다 */
    if (el.playHead) el.playHead.style.width = w.toFixed(2) + 'px';
    if (el.hud) {
      el.hud.style.width = w.toFixed(2) + 'px';
      el.hud.classList.toggle('narrow', w < 400);
    }
    if (el.controls) el.controls.style.width = w.toFixed(2) + 'px';
    resizePlay(w, h);
    return true;
  }

  function resizePlay(cw, ch) {
    var r = el.wrap.getBoundingClientRect();
    var w = cw || r.width, h = ch || r.height;
    if (!w || !h) return;
    /* E(심층1): 적응형 품질 배율을 내부 해상도에만 적용한다(하한 0.75 —
       그 아래는 게이트 숫자가 뭉개져 프레임 이득보다 가독성 손실이 크다) */
    DPR = Math.max(0.75, Math.min(2, global.devicePixelRatio || 1) * Q_STEPS[qStep].scale);
    W = Math.round(w); H = Math.round(h);
    var pw = Math.round(W * DPR), ph = Math.round(H * DPR);
    /* v111: 같은 크기면 비트맵을 리셋하지 않는다 — 리사이즈 초기화 순간의 흰 프레임 방지 */
    var bitmapReset = el.cv.width !== pw || el.cv.height !== ph;
    if (bitmapReset) {
      el.cv.width = pw; el.cv.height = ph;
    }
    ctx = el.cv.getContext('2d');
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    layoutScene();
    buildBackdrop();
    feedBottom = -1;  /* F(성능): 배너 폭·높이가 바뀔 수 있어 다음 프레임에 1회 재측정 */
    bossTagW = -1;  /* R3: 캔버스 폭이 바뀌면 리본 실측 폭을 다시 잰다 */
    /* D(전환): 어두운 채움은 비트맵이 실제로 비었을 때만, 그것도 장면을
       다시 그릴 수 없을 때의 폴백으로만 남긴다. 종전에는 같은 크기 재측정
       (출격 직후 ResizeObserver·onResize)에서도 매번 #070e14로 덮어,
       frame()이 그린 장면 위에 검은 캔버스가 한 프레임 페인트됐다.
       리셋됐고 진행 중인 라운드가 있으면 같은 태스크에서 즉시 다시 그려
       페인트되는 프레임에 빈 캔버스가 섞이지 않게 한다(applyQuality와 동일 원칙). */
    if (bitmapReset) {
      if (screen === 'play' && S && S.round) {
        try { drawPlay((last || 0) / 1000); } catch (e) { frameError(e, true); }
      } else {
        /* v111: 리셋 직후에도 투명(흰 래퍼)이 보이지 않게 어두운 배경을 즉시 칠한다 */
        ctx.fillStyle = '#070e14'; ctx.fillRect(0, 0, W, H);
      }
    }
  }

  /* 소실점 (0.5W, 지평선) 하나로 모든 원근을 계산한다.
     와이드 캔버스에서는 배경 일러스트를 cover 로 채우고, 그 이미지의 지평선에
     게임 지평선을 맞춘다. 도로 폭은 가로가 넓어져도 과하게 퍼지지 않게 제한. */
  function layoutScene() {
    var A = global.Unit2Art;
    var im = (A && A.ready(W, H)) ? A.pickBg(W, H) : null;
    G.img = (im && im.naturalWidth) ? im : null;
    G.wide = isWide();
    G.cx = W / 2;                       /* ← 반드시 정중앙 */
    if (G.wide && G.img) {
      var iw = G.img.naturalWidth, ih = G.img.naturalHeight;
      var wideImg = (iw / ih) >= 1.2;
      var hy = wideImg ? 0.605 : 0.555;             /* 이미지 안 지평선 비율 */
      var sc = Math.max(W / iw, H / ih);            /* cover */
      var dw = iw * sc, dh = ih * sc;
      var dx = (W - dw) / 2;
      var dy = clamp(H * 0.40 - hy * dh, H - dh, 0);
      G.bgFit = { dx: dx, dy: dy, dw: dw, dh: dh };
      G.horizon = clamp(dy + hy * dh, H * 0.34, H * 0.50);
    } else if (G.img && W / H > 0.85) {
      /* E(심층2): 데스크톱 캔버스 — 이미지 종류마다 다른 소실점·지평선을
         게임 소실점(G.cx, HR)에 정확히 맞춘다. 종전 식은 세로 이미지
         (지평선 0.555·소실점 중앙)만 가정해, 비율 1.05를 넘어 와이드
         이미지(지평선 0.605·소실점 0.415)로 바뀌는 순간 그려진 도로가
         게임 도로에서 크게 어긋나고 아래쪽에 빈 띠까지 생겼다.
         dh 하한 네 개가 상하좌우 빈틈 없음을 보장한다(세로 이미지에서는
         종전 식과 같은 값이 나온다). */
      var ia = G.img.naturalWidth / G.img.naturalHeight;
      var wideImg2 = ia >= 1.2;
      var hy2 = wideImg2 ? 0.605 : 0.555;
      var vx2 = wideImg2 ? 0.415 : 0.5;
      var dh2 = Math.max(H * 1.35, W / ia, H * HR / hy2, H * (1 - HR) / (1 - hy2));
      var dw2 = dh2 * ia;
      G.bgWide = wideImg2;
      G.bgFit = {
        dx: clamp(G.cx - vx2 * dw2, W - dw2, 0),
        dy: H * HR - hy2 * dh2, dw: dw2, dh: dh2
      };
      G.horizon = H * HR;
    } else {
      G.bgWide = false;
      /* v2.1 세로: 배경을 1.35배로 키워 이미지 지평선(0.555)을 화면 0.40에 맞춘다.
         하늘 비중을 줄이고 도로·액션이 화면을 채운다. */
      var bsc = 1.35;
      G.bgFit = { dx: W * (1 - bsc) / 2, dy: H * HR - 0.555 * H * bsc, dw: W * bsc, dh: H * bsc };
      G.horizon = H * HR;
    }
    G.h = H * G.ySquad - G.horizon;
    /* v114(D): 캔버스가 넓어져도 도로(게이트·레인 간격)는 높이의 0.34배에서 멈춘다 —
       넓어진 폭은 배경 풍경으로 쓰고, 게이트 글자 크기·드래그 거리 같은 게임 기하를 유지.
       기존 비율(<=0.94)에서는 W*0.36이 더 작아 종전과 동일. */
    G.road = Math.min(W * 0.36, H * 0.34);          /* 분대 평면에서 도로 반폭 */
    G.scl = clamp(G.road / (H * 0.155), 1, 1.9);    /* 와이드에서 인물·적 확대 */
    G.f = G.zSquad;
    G.zPass = G.zSquad;                 /* 게이트는 분대가 서 있는 바로 그 평면을 지난다 */
    /* 게이트 높이는 카메라 높이에 비례 — 어떤 화면비에서도 상단 헤더가
       분대 머리 위(화면 중단)에 오고, 캐릭터와 겹치지 않는다. */
    G.gateTop = G.h * 1.42;   /* v2.1: 게이트를 화면 위쪽까지 높게 */
  }

  function resizeTitle() {
    var r = el.cvTitle.getBoundingClientRect();
    if (!r.width || !r.height) return;
    TDPR = Math.min(2, global.devicePixelRatio || 1);
    TW = Math.round(r.width); TH = Math.round(r.height);
    var tpw = Math.round(TW * TDPR), tph = Math.round(TH * TDPR);
    if (el.cvTitle.width !== tpw || el.cvTitle.height !== tph) {  /* v111: 흰 프레임 방지 */
      el.cvTitle.width = tpw; el.cvTitle.height = tph;
    }
    TX = el.cvTitle.getContext('2d');
    TX.setTransform(TDPR, 0, 0, TDPR, 0, 0);
    TX.fillStyle = '#0a1420'; TX.fillRect(0, 0, TW, TH);  /* v111 */
  }

  function buildBackdrop() {
    stars = [];
    var n = Math.round(W * H / 5200);
    for (var i = 0; i < n; i++) {
      stars.push({ x: Math.random() * W, y: Math.random() * G.horizon * 1.02, r: rnd(0.5, 1.7), p: rnd(0, 6.3), b: rnd(0.3, 1) });
    }
    var pal = [
      ['rgba(128,70,214,', 0.30], ['rgba(198,70,178,', 0.22],
      ['rgba(66,96,214,', 0.20], ['rgba(158,84,232,', 0.18]
    ];
    var spots = [[0.24, 0.14, 0.40, 0.30], [0.62, 0.05, 0.34, 0.24], [0.88, 0.30, 0.30, 0.22], [0.44, 0.36, 0.22, 0.16]];
    nebula = [];
    for (var k = 0; k < spots.length; k++) {
      var P = pal[k % pal.length], sp = spots[k];
      nebula.push({
        x: sp[0] * W + rnd(-20, 20), y: sp[1] * G.horizon + rnd(-8, 8),
        r: Math.max(60, sp[2] * W), ry: Math.max(30, sp[3] * G.horizon + 24),
        col: P[0], a: P[1], ph: rnd(0, 6.3)
      });
    }
    ufos = [];
    for (var u = 0; u < 3; u++) {
      ufos.push({ x: rnd(0.12, 0.86) * W, y: G.horizon * rnd(0.38, 0.76), r: rnd(6, 12), ph: rnd(0, 6.3), sp: rnd(0.4, 0.9) });
    }
  }

  function proj(x, y, z) {
    var s = G.f / Math.max(1, z);
    return { x: G.cx + x * s, y: G.horizon + (G.h - y) * s, s: s };
  }

  /* ── v3 3D 메시 헬퍼 — unit7 render3d 방식(정점 원근 투영 + 면별 조명)을
     러너 좌표계(proj)에 맞춰 경량화. 박스/면만으로 구조물 입체감을 낸다. ── */
  /* E(7차·성능): 단위 좌표(0~1) 그라데이션 캐시 — 개체마다 같은 스톱의
     그라데이션을 프레임마다 새로 만들지 않는다. 호출부는 translate/scale로
     단위 공간을 개체 크기에 맞춰 칠하므로 결과는 기존과 동일하다.
     키는 색·종류처럼 유한한 조합만 쓴다(연속값은 양자화해서 넣을 것). */
  var unitGradCache = {};
  function unitGrad(key, maker) {
    var g = unitGradCache[key];
    if (!g) {
      /* 리사이즈 좌표 키(레일 등)가 쌓이지 않게 상한에서 통째로 비운다 —
         비워도 다음 프레임에 필요한 것만 다시 만들어진다. */
      if (Object.keys(unitGradCache).length > 300) unitGradCache = {};
      g = maker(); unitGradCache[key] = g;
    }
    return g;
  }
  /* E(7차·접근성): OS 모션 축소 설정을 캔버스 연출에도 반영한다.
     CSS 쪽 prefers-reduced-motion은 DOM 애니메이션만 멈추고, 화면 흔들림·
     카메라 롤/줌·섬광 맥동 같은 캔버스 모션은 그대로였다. */
  var reducedMq = null;
  try {
    if (typeof global.matchMedia === 'function') {
      reducedMq = global.matchMedia('(prefers-reduced-motion: reduce)');
    }
  } catch (e) { reducedMq = null; }
  function reducedMotion() { return !!(reducedMq && reducedMq.matches); }

  function shadeRgb(rgb, f, a) {
    var p = rgb.split(',');
    return 'rgba(' + Math.min(255, Math.round(p[0] * f)) + ',' +
      Math.min(255, Math.round(p[1] * f)) + ',' +
      Math.min(255, Math.round(p[2] * f)) + ',' + a + ')';
  }
  function poly3(pts, fill, stroke, lw) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }
  /* 축 정렬 박스 — 앞면(z)·윗면·중앙을 향한 옆면만 그린다(카메라가 x=0 축 위) */
  function box3(cx, y0, z, w, h, d, rgb, a, glowRgb) {
    var x0 = cx - w / 2, x1 = cx + w / 2, y1 = y0 + h, z1 = z + d;
    var f00 = proj(x0, y0, z), f10 = proj(x1, y0, z), f11 = proj(x1, y1, z), f01 = proj(x0, y1, z);
    var b00 = proj(x0, y0, z1), b10 = proj(x1, y0, z1), b11 = proj(x1, y1, z1), b01 = proj(x0, y1, z1);
    if (cx >= 0) poly3([f00, b00, b01, f01], shadeRgb(rgb, 0.34, a));
    else poly3([f10, b10, b11, f11], shadeRgb(rgb, 0.34, a));
    poly3([f01, f11, b11, b01], shadeRgb(rgb, 1.75, a));
    poly3([f00, f10, f11, f01], shadeRgb(rgb, 1.0, a),
      glowRgb ? 'rgba(' + glowRgb + ',.9)' : null, Math.max(1.4, w * f00.s * 0.1));
    /* 앞면 위쪽 모서리 하이라이트 — 금속 질감 */
    ctx.strokeStyle = 'rgba(235,248,255,' + (0.35 * a).toFixed(3) + ')';
    ctx.lineWidth = Math.max(0.8, w * f00.s * 0.045);
    ctx.beginPath(); ctx.moveTo(f01.x, f01.y); ctx.lineTo(f11.x, f11.y); ctx.stroke();
  }

  /* ----------------------------------------------------------------- save */
  /* D(심층3): 다른 탭이 먼저 쓴 기록을 덮어쓰지 않게 병합한다.
     최고 기록은 높은 쪽, 진행·클리어는 앞선 쪽, 오개념은 코드별 큰 쪽을 남긴다
     (합산하면 같은 판을 두 탭이 각각 반영할 때 이중으로 센다). */
  function mergeSaveRecords(dst, src) {
    ['1', '2'].forEach(function (k) {
      dst.stageLv[k] = Math.max(dst.stageLv[k] || 0, src.stageLv[k] || 0);
      dst.clearedLv[k] = !!(dst.clearedLv[k] || src.clearedLv[k]);
      if (dst.clearedLv[k]) { dst.stageLv[k] = Math.max(0, D.stagesFor(1).length - 1); dst.runLv[k] = null; }
      var a = dst.bestLv[k] || emptyBest(), b = src.bestLv[k] || emptyBest();
      if (b.score > a.score) dst.bestLv[k] = JSON.parse(JSON.stringify(b));
      else if (b.score > 0 && b.score === a.score) {
        if (b.accuracy > a.accuracy) { a.accuracy = b.accuracy; if (b.grade) a.grade = b.grade; }
        a.combo = Math.max(a.combo || 0, b.combo || 0);
      }
      var ra = dst.runLv[k], rb = src.runLv[k];
      if (rb && (!ra || rb.stageIdx > ra.stageIdx || (rb.stageIdx === ra.stageIdx && (rb.score || 0) >= (ra.score || 0)))) {
        dst.runLv[k] = JSON.parse(JSON.stringify(rb));
      }
    });
    ['timeattack', 'endless'].forEach(function (k) {
      if (src[k].score > dst[k].score) {
        dst[k] = JSON.parse(JSON.stringify(src[k]));
      } else if (src[k].score > 0 && src[k].score === dst[k].score) {
        if (src[k].accuracy > dst[k].accuracy) {
          dst[k].accuracy = src[k].accuracy;
          if (src[k].grade) dst[k].grade = src[k].grade;
        }
        if (k === 'endless') dst[k].waves = Math.max(dst[k].waves || 0, src[k].waves || 0);
      }
      /* [R9] 다른 탭이 0점으로 끝낸 한 판도 기록(played)은 합치고, 같은 점수면 정확도·웨이브 큰 쪽 */
      if (src[k].played && !dst[k].played) dst[k].played = true;
      if (src[k].played && src[k].score === dst[k].score) {
        if ((src[k].accuracy || 0) > (dst[k].accuracy || 0)) dst[k].accuracy = src[k].accuracy;
        if (k === 'endless') dst[k].waves = Math.max(dst[k].waves || 0, src[k].waves || 0);
      }
    });
    Object.keys(src.misses).forEach(function (k) {
      dst.misses[k] = Math.max(dst.misses[k] || 0, src.misses[k]);
    });
    dst.rev = Math.max(dst.rev || 0, src.rev || 0);
    syncSaveSummary();
  }
  function saveNow() {
    /* 쓰기 전에 저장소를 다시 읽어, 다른 탭의 기록·초기화를 존중한다 */
    var raw = null, rawKnown = false;
    try { raw = localStorage.getItem(SAVE_KEY); rawKnown = true; } catch (e) {}
    var ownRunLv = (screen === 'play' && S && S.mode === 'campaign') ? save.runLv[curKey()] : null;    if (rawKnown && raw === null && SAVE.available() &&
        (saveBaseRev > 0 || saveExistedAtLoad || saveDeletedExternally)) {
      /* 다른 탭에서 기록을 지웠는데 이 탭이 옛 기록을 되살리던 문제.
         E(버그헌트): 종전에는 플레이 중이면 이어하기 지점(keepRun)만은
         되살려, 지운 기록의 체크포인트가 삭제 직후 다시 생겼다. 삭제는
         통째로 존중한다 — 지금 판을 마저 깨면 그때 새 진행이 저장된다.
         난이도 선택은 기록이 아니라 이 기기의 설정이라 이 탭의 값을 그대로 둔다. */
      var keepLvChoice = { level: save.level, levelPicked: save.levelPicked };
      save = sanitizeSave(readSave());
      save.level = keepLvChoice.level; save.levelPicked = keepLvChoice.levelPicked;
      saveBaseRev = 0; saveExistedAtLoad = false; saveDeletedExternally = false;
    } else {
      var stored = sanitizeSave(readSave());
      if (saveDeletedExternally) {
        /* E(버그헌트): 지워진 뒤 다른 탭이 새 기록을 만든 경우 — 옛 세대의
           최고 기록을 새 기록에 병합하면 삭제가 무효가 되므로 통째로 교체 */
        save = stored;
        saveBaseRev = stored.rev;
        saveExistedAtLoad = true; saveDeletedExternally = false;
      } else if (stored.rev !== saveBaseRev) {
        mergeSaveRecords(save, stored);
        /* E(버그헌트): 난이도 선택은 기록 병합 대상이 아니어서, 다른 탭에서
           바꾼 난이도가 이 탭의 다음 저장(스테이지 진입·오개념 flush 등)에
           옛 값으로 되돌아갔다. 저장값의 선택을 따르되 지금 판의 level
           변수는 건드리지 않는다(다음 실행·타이틀 동기화에서 반영). */
        save.level = stored.level; save.levelPicked = stored.levelPicked;
        /* 이어하기 지점도 타이틀에서만 받던 것을 넓힌다 — 인트로·클리어·
           리포트 화면의 옛 체크포인트가 다른 탭의 새 체크포인트를 덮었다.
           단 지금 캠페인 플레이 중이면 내 체크포인트가 우선이다. */
        if (screen === 'play' && S && S.mode === 'campaign' && ownRunLv) save.runLv[curKey()] = ownRunLv;
      }
    }
    save.rev = (save.rev || 0) + 1;
    save.updatedAt = SAVE.nowIso();
    syncSaveSummary();
    var ok = SAVE.write(SAVE_KEY, save);
    if (ok) { saveBaseRev = save.rev; saveFailNotified = false; }
    else if (!saveFailNotified) {
      /* D(심층3): 저장 실패(용량·시크릿 모드)를 조용히 삼키면 기록이 남은 줄 안다 */
      saveFailNotified = true;
      if (el.toast) toast('⚠ 이 기기에 기록을 저장하지 못했어요 — 브라우저 저장 공간이나 시크릿 모드를 확인해 주세요', 3400, true);
    }
    return ok;
  }
  function accrueMisses(map) {
    Object.keys(map).forEach(function (k) {
      var n = cleanInt(map[k], 9999);
      if (n > 0 && /^[a-z][a-z0-9-]*$/i.test(k) && !badMissKey(k)) save.misses[k] = Math.min(9999, (save.misses[k] || 0) + n);
    });
  }
  /* D(심층3): 오개념 누적은 '아직 반영 안 한 차이'만 반영한다.
     탭 전환·종료·나가기에서 여러 번 불러도 이중으로 세지 않으므로,
     판 중간에 창을 닫아도 그때까지의 오개념이 남는다. */
  function flushMisses() {
    if (!S || !S.stat) return false;
    S.accruedMiss = S.accruedMiss || {};
    var delta = {}, any = false;
    Object.keys(S.stat.misses).forEach(function (k) {
      var d = (S.stat.misses[k] || 0) - (S.accruedMiss[k] || 0);
      if (d > 0) { delta[k] = d; any = true; }
      S.accruedMiss[k] = S.stat.misses[k];
    });
    if (any) accrueMisses(delta);
    return any;
  }
  function flushMissesAndSave() {
    if (!flushMisses()) return;
    var r = (S && S.mode === 'campaign') ? pRun() : null;
    if (r && r.stageIdx === S.stageIdx) {
      r.accrued = Object.assign({}, S.accruedMiss);
    }
    saveNow();
  }
  /* D(심층3): 이어하기 체크포인트 — 스테이지 시작 시점의 누적 점수·통계를 저장해
     이어하기가 '그 스테이지부터 점수 0'이 아니라 실제 누적에서 이어진다 */
  function snapshotRun(idx) {
    if (!S || S.mode !== 'campaign') return;
    setPRun({
      stageIdx: idx,
      startStage: (S.runStartStage === undefined ? idx : S.runStartStage),
      level: level,
      score: S.score || 0,
      maxCombo: S.maxCombo || 0,
      elapsed: Math.round(S.elapsed || 0),
      stat: {
        total: S.stat.total, firstTry: S.stat.firstTry,
        misses: Object.assign({}, S.stat.misses),
        rows: S.stat.rows.map(function (r) {
          return { badge: r.badge, name: r.name, total: r.total, firstTry: r.firstTry };
        })
      },
      accrued: Object.assign({}, S.accruedMiss || {})
    });
  }

  /* ------------------------------------------------------------------ run */
  var MODES = {
    campaign: { label: '스테이지 모드', base: 400, boss: true },
    timeattack: { label: '60초 타임어택', base: 460, boss: false, time: 60 },
    endless: { label: '무한 웨이브', base: 400, boss: false }
  };
  /* 1단계(쉬움) 속도와 보스 제한 시간.
     게이트는 z 2600에서 분대 평면(z 430)까지 2170px을 굴러온다.
       · 2단계 360 → 6.0초 / 420 → 5.2초
       · 1단계 285 → 7.6초 / 330 → 6.6초 (두 식을 읽고 고를 여유)
     보스 실드 문항은 2단계 12초 / 1단계 18초. */
  var EASY_SPEED = { campaign: 315, timeattack: 365, endless: 315 };
  var EASY_BOSS_TIME = 18, NORMAL_BOSS_TIME = 12;
  function baseSpeed(mode) {
    return level === 1 ? EASY_SPEED[mode] : MODES[mode].base;
  }
  function bossTimeLimit() { return level === 1 ? EASY_BOSS_TIME : NORMAL_BOSS_TIME; }
  var S = null;

  function resetFx() {
    S.zs = []; S.bullets = []; S.parts = []; S.floats = []; S.rings = []; S.barrels = [];
    S.muzzles = [];
    S.shards = []; S.shocks = []; S.pops = []; S.popcorns = [];
    S.defs = []; S.pods = []; S.gates = [];
    S.traps = []; S.rockets = [];
    S.bossBolts = []; S.bossImpacts = []; S.volley = null;
    /* E(타격 동기화): 일제사격 박자 시계 — 줄기별 타이머(streamT)를 없애고
       분대 전원이 같은 박자에 쏜다. 병력이 늘면 박자는 그대로, 한 박자의
       탄 밀도(streams)만 는다. volleyT=다음 박자까지 남은 시간,
       volleyIv=직전 박자 간격(연사·피버로 간격이 바뀔 때 위상 비율 유지용).
       worldT=히트스톱을 제외한 월드 시간 — 착탄음 솎음의 기준 시계.
       (S.elapsed는 히트스톱 중에도 흘러 박자와 어긋나므로 쓰지 않는다) */
    S.volleyT = 0; S.volleyIv = 0; S.bossVolleyT = 0; S.bossVolleyIv = 0;
    S.spreadDue = 0; S.droneDue = 0; S.worldT = 0;
    S.shake = 0; S.shakeDX = 0.3; S.shakeDY = -1; S.shakeSeed = 0; S.flash = null;  /* C(심층1): 방향성 트라우마 흔들림 */ S.muzzle = 0; S.invuln = 0; S.contactCd = 0; S.pass = null;  /* G(6차): 접촉 연속 피해 간격 */
    S.hitstop = 0; S.recoil = 0; S.defT = rnd(5.2, 9.2);  /* G7: 방벽 원거리 스폰 접근 시간만큼 첫 등장 앞당김 */ S.gateGone = false;
    S.gateChoice = -1;  /* F(게이트 소멸): 먼저 깨진 쪽이 선택으로 확정(-1=미확정) */
    S.hurtFxT = 0; S.hurtFxDir = 0;  /* E(5차): 피격 움찔 표시 전용 — 무적·피해 수치와 무관 */
    S.rapidT = 0; S.spreadT = 0;
    S.shield = false; S.shieldFlash = 0;
    /* F(7차): 실드·드론 표시 전용 타이머 — 판정·지속시간 수치와 무관하다.
       deploy=획득 전개, break=파괴 파편, hitD*=분대 기준 피격 지점(분대를 따라간다),
       droneFade=만료 후 상승 소멸, droneRecoil=발사 반동, droneFrom*=획득 비행 출발점 */
    S.shieldDeployT = 0; S.shieldBreakT = 0;
    S.shieldHitDX = 0; S.shieldHitDY = 0; S.shieldHitDir = 0;
    S.droneT = 0; S.rocketT = 0; S.rocketCd = 0;
    S.droneDeployT = 0; S.droneFadeT = 0; S.droneRecoilT = 0;
    S.droneFromX = 0; S.droneFromY = 0;
    S.trapT = rnd(9, 13); S.trapN = 0;
    S.cages = []; S.cageT = 1.9; S.cageN = 0;      /* C: ③ 구조 캡슐 */
    S.pickupWarns = [];   /* C-items: 아이템 등장 예고 알약(캔버스) — 배럴과 함께 비운다 */
    /* C-items: 종류별 피티 카운터는 스테이지·보스를 넘어 유지한다(resetFx가
       스테이지 진입마다 불려도 초기화하지 않음 — 새 런의 새 S에서만 시드).
       드론 시드 5는 첫 드론이 9번째 배럴 안에 보장되게 앞당긴 값이다 */
    if (!S.pickupPity) {
      S.pickupPity = { rapid: 0, spread: 1, shield: 2, drone: 5, rocket: 3 };
      S.troopStreak = 0;
    }
    S.pulseCd = 4.2; S.pulseN = 0; S.pulseWarned = false; S.pulseFx = null; S.pulseTick2 = false;  /* B(심층2-2): 펄스 파면·2단 예고 틱 상태 */  /* C(7차): 첫 발을 첫 게이트 구간 안에 — 종전 6초는 게이트 근접 연기로 다음 라운드까지 밀렸다 */
    S.rowX = [0, 0, 0, 0, 0, 0, 0, 0]; S.rowXPrev = [0, 0, 0, 0, 0, 0, 0, 0]; S.xHist = [];
    S.squadPopT = 0; S.squadPopDur = 0.5; S.squadPopAmp = 0.07; S.squadDisp = null;  /* B6: 팝 길이·진폭을 카운트업과 동기화 */
  }

  function makeCampaignState() {
    return {
      mode: 'campaign', stageIdx: 0, stage: stagesOf()[0],
      ri: -1, round: null, squad: stagesOf()[0].start, px: 0, viewX: 0, steerTo: null, lane: 0,
      score: 0, combo: 0, maxCombo: 0, scoreBase: 0, maxComboBase: 0, feverOn: false, feverT: 0,
      hearts: 0, taLeft: 0, elapsed: 0, dist: 0, speed: baseSpeed('campaign'),
      phase: 'gate', flowT: 0, gateZ: 2600, fireT: 0, barT: 2.2,  /* G7: 배럴 원거리 스폰 접근 시간만큼 첫 등장 앞당김 */
      waveN: 0, waveCd: 0.5, waveLast: 0,
      boss: null, done: false, dying: false, introIdx: 0, revives: 1, runStartStage: 0, accruedMiss: {}, /* D(심층3) */
      stat: {
        total: 0, firstTry: 0, misses: {},
        rows: stagesOf().map(function (s) { return { badge: s.badge, name: s.name, total: 0, firstTry: 0 }; })
      }
    };
  }

  function startCampaign(idx, fresh, restore) {
    idx = cleanInt(idx, stagesOf().length - 1);  /* D(심층3): 손상된 진행값이 와도 죽지 않게 */
    if (fresh || !S || S.mode !== 'campaign' || S.done) {
      S = makeCampaignState(); resetFx();
      S.runStartStage = idx;
      /* D(심층3): 이어하기는 체크포인트의 누적 점수·통계에서 이어진다.
         이어하기 지점은 단계별 칸(runLv)에 따로 남는다 — 다른 단계의 체크포인트는 쓰지 않는다. */
      var chk = restore ? pRun() : null;
      if (chk && chk.stageIdx === idx && chk.level === level) {
        S.score = chk.score;
        S.maxCombo = chk.maxCombo;
        S.elapsed = chk.elapsed || 0;   /* R8: 이어하기 뒤에도 리포트 '걸린 시간' 누적 유지 */
        S.runStartStage = chk.startStage;
        S.stat = JSON.parse(JSON.stringify(chk.stat));
        S.stat.rows.forEach(function (r, i) {
          if (stagesOf()[i]) { r.badge = stagesOf()[i].badge; r.name = stagesOf()[i].name; }
        });
        S.accruedMiss = Object.assign({}, chk.accrued || {});
      }
    }
    enterStage(idx);
    beginStageIntro(idx);
  }

  /* 스테이지 진입: 점수·통계는 이어받고 분대와 전투만 새로 시작 */
  function enterStage(idx, doCheckpoint) {
    S.stageIdx = idx;
    S.stage = stagesOf()[idx];
    S.scoreBase = S.score || 0;          /* 재시작(이 스테이지 처음부터) 시 되돌릴 기준 */
    S.maxComboBase = S.maxCombo || 0;
    S.ri = -1;
    S.campOrder = S.stage.rounds.map(function (_, i) { return i; });  /* 스테이지 게이트 순서(재출제 때 다음 자리와 맞바꿈) */
    S.squad = S.stage.start;
    S.px = 0; S.viewX = 0; S.steerTo = null; steerVel = 0; steerKey = false;
    S.phase = 'gate';
    S.boss = null;
    S.round = null;
    S.gateZ = 2600;
    S.done = false;
    S.dying = false;
    S._stageCleared = false;  /* E(버그헌트): stageClear 중복 실행 가드 리셋 */
    /* A(심층2): 클리어 화면 '이번 스테이지 오개념'용 기준점. 재시작(enterStage 재호출)하면
       버린 시도의 오개념은 요약에서 빠진다 — resetStageStat와 같은 원칙. */
    S.missBase = {};
    Object.keys(S.stat.misses).forEach(function (k) { S.missBase[k] = S.stat.misses[k]; });
    S.combo = 0;
    S.revives = 1;
    S.waveN = 0; S.waveCd = 0.6; S.waveLast = 0; S.barT = 2.2;  /* G7: 위와 동일 */
    if (S.feverOn) endFever();
    resetFx();
    /* C-items: 스테이지마다 드론이 최소 한 번은 보이게 카운터 하한을 둔다
       (하한 4 → 이 스테이지 10번째 배럴 안에 보장 등장, 재시작도 동일) */
    if (S.pickupPity) S.pickupPity.drone = Math.max(S.pickupPity.drone || 0, 4);
    el.bossTag.classList.remove('on');
    el.feverBadge.classList.remove('on');
    el.hudTime.classList.remove('on');
    el.hudBadge.textContent = S.stage.badge;
    el.hudName.textContent = S.stage.name;
    document.body.classList.remove('fever');
    /* [P1-2] 진행도(stageLv) 상향·저장은 실제 출격(doCheckpoint)할 때만 —
       인트로만 열고 나가거나 딥링크(?stage=N)로 인트로를 연 것만으로 다음 스테이지가
       열리고 저장되던 것. 이어하기 지점(snapshotRun)과 같은 시점에 옮긴다 */
    if (doCheckpoint) {
      save.stageLv[curKey()] = Math.max(save.stageLv[curKey()] || 0, idx);
      snapshotRun(idx);
      saveNow();
    }
    syncHUD();
  }

  function beginStageIntro(idx) {
    var st = stagesOf()[idx];
    el.introStep.textContent = (idx + 1) + ' / ' + stagesOf().length;
    el.introDots.innerHTML = stagesOf().map(function (s, i) {
      return '<span class="idot ' + (i < idx ? 'done' : (i === idx ? 'on' : '')) + '"></span>';
    }).join('');
    el.introBadge.textContent = st.badge;
    el.introName.textContent = st.name;
    el.introConcept.innerHTML = st.concept;
    var feat = stageFeature(idx);                  /* C: 스테이지 인트로에 새 요소 안내 */
    /* A(심층2): 새 요소를 본문 뒤에 <br>로 붙이면 개념 설명과 섞여 읽히지 않았다.
       전용 카드로 분리하고, ①의 '새 요소는 없습니다'와 제목이 모순되지 않게 한다. */
    el.introText.innerHTML = st.intro;
    if (el.introFeature) {
      el.introFeature.innerHTML = '<span class="if-ico" aria-hidden="true">' + feat.icon + '</span><div>' +
        '<b>' + (idx === 0 ? '새 요소 없음 · ' + feat.title : '새 요소 · ' + feat.title) + '</b>' +
        '<p>' + feat.intro + '</p></div>';
    }
    /* A(심층2): 출격 전 미리보기 — 시작 분대·첫 게이트 식(정답은 숨김)·보스·주의할 함정.
       함정은 이 스테이지 게이트/보스 선택지에 실제로 심긴 오개념 코드를 세어 뽑는다(data 무수정). */
    if (el.introPreview) {
      var trapCount = {};
      st.rounds.forEach(function (r) {
        [r.L, r.R].forEach(function (g) { if (g && g.miss) trapCount[g.miss] = (trapCount[g.miss] || 0) + 1; });
      });
      st.boss.questions.forEach(function (q) {
        (q.opts || []).forEach(function (o) { if (o.code) trapCount[o.code] = (trapCount[o.code] || 0) + 1; });
      });
      var traps = Object.keys(trapCount).sort(function (a, b) { return trapCount[b] - trapCount[a]; })
        .slice(0, 3).map(function (code) {
          var m = EXTRA_MISS[code] || MISS[code];
          return m ? m.label : code;
        });
      var first = st.rounds[0];
      el.introPreview.innerHTML =
        '<div><span>시작 분대</span><b>' + st.start + '명</b></div>' +
        '<div class="ip-wide"><span>첫 게이트 미리보기</span><b>' + D.gateLabel(first.L, st.start) +
          ' <em>vs</em> ' + D.gateLabel(first.R, st.start) + '</b></div>' +
        '<div><span>보스</span><b>' + st.boss.name.replace(/^보스 · |^최종 보스 · /, '') +
          ' · 실드 ' + st.boss.hp + '겹</b></div>' +
        /* R10: 오개념 이름의 '−(' 자리에서 줄이 갈라지던 문제(320·740 폭에서 '−' / '(−a)의 부호'처럼
           수식 중간 줄바꿈) — U+2060 WORD JOINER로 그 자리만 줄바꿈을 막는다. 폭·줄 수 변화 없음 */
        '<div class="ip-wide"><span>주의할 오개념</span><b>' + traps.map(function (t) {
          return String(t).replace(/−\(/g, '−\u2060(').replace(/\(−/g, '(\u2060−');
        }).join(' · ') + '</b></div>';
    }
    /* C(심층3): data.js ① 팁의 '쏘면 +1씩'은 현행 보너스(최대 +2·우열 불변)와
       어긋나고 '화면 드래그'도 캔버스 밖에서는 안 먹는다 — 표시만 바로잡는다(data 무수정). */
    el.introTip.innerHTML = idx === 0
      ? '게임 화면을 좌우로 끌기 · ← → 꾹 · 1 2 — 지금 숫자를 양쪽 식에 넣어 더 큰 쪽 장벽 앞에 서세요. 중앙은 안 깨져요!'
      : (idx === 3
        ? '곱셈 먼저 → 부호 → 분수는 역수 곱. 사격 보너스는 최대 +2까지만 붙고 더 큰 쪽이 뒤집히지는 않아요.'
        : st.tip);
    if (el.introGo) el.introGo.innerHTML = st.badge + ' 출격하기 <span class="k">Enter</span>';
    el.introRounds.textContent = '게이트 ' + st.rounds.length + ' · 보스 ' + st.boss.questions.length + ' · ' + st.minutes +
      ' · ' + levelInfo().name + '(' + levelInfo().tag + ')';
    S.introIdx = idx;
    show('intro');
    focusSoon(el.introGo);  /* A(심층2): 키보드·스크린리더가 곧장 출격 버튼에 닿게 */
  }

  function startMode(mode) {
    if (mode === 'campaign') return;
    SFX.unlock();
    S = {
      mode: mode, stageIdx: -1, stage: null,
      ri: -1, round: null, squad: 12, px: 0, viewX: 0, steerTo: null, lane: 0,
      score: 0, combo: 0, maxCombo: 0, feverOn: false, feverT: 0,
      hearts: mode === 'endless' ? 3 : 0, taFinal: false, accruedMiss: {}, /* D(심층3) */
      taLeft: mode === 'timeattack' ? MODES.timeattack.time : 0,
      elapsed: 0, dist: 0, speed: baseSpeed(mode),
      phase: 'gate', flowT: 0, gateZ: 2600, fireT: 0, barT: 2.2,  /* G7: 배럴 원거리 스폰 접근 시간만큼 첫 등장 앞당김 */
      waveN: 0, waveCd: 0.5, waveLast: 0,
      boss: null, done: false, revives: 1,
      stat: { total: 0, firstTry: 0, misses: {}, rows: [{ badge: mode === 'timeattack' ? '⏱' : '∞', name: MODES[mode].label, total: 0, firstTry: 0 }] },
      stageCount: 1, lastPool: -1
    };
    resetFx();
    steerVel = 0; steerKey = false;
    endFever();
    el.combo.classList.remove('show');
    el.combo.textContent = '';
    show('play');
    el.hudBadge.textContent = mode === 'timeattack' ? '⏱' : '∞';
    el.hudName.textContent = MODES[mode].label;
    el.hudDots.innerHTML = '';
    el.bossTag.classList.remove('on');
    startRound();
  }

  function startRound() {
    S.ri++;
    if (S.mode === 'campaign') {
      var st = S.stage;
      if (S.ri >= st.rounds.length) { startBoss(); return; }
      if (st.supplyEvery && S.ri > 0 && S.ri % st.supplyEvery === 0) {
        /* 하한 보장: 잘 키워 온 분대를 초기화하지 않고, 시작 인원을 하한으로만 보충 */
        var floorN = Math.max(st.start, Math.round(S.squad * 0.75));
        if (S.squad < floorN) {
          S.squad = floorN;
          toast('증원 분대 도착 · 분대 ' + D.disp(floorN));
          SFX.play('supply');
          popcornSquad(floorN);
        } else {
          toast('보급 확인 · 분대 유지 ' + D.disp(S.squad));
        }
      }
      /* 힌트 오답 재출제: 지금 자리(S.ri)의 게이트가 직전 힌트 오개념과 다르면
         남은 게이트 중 같은 miss 코드를 앞당겨 이 자리에 놓는다 */
      if (S.retryMiss && S.campOrder) {
        var wantCode = S.retryMiss;
        var hitCode = function (g) { return g && g.miss === wantCode; };
        var curR = st.rounds[S.campOrder[S.ri]];
        if (!(hitCode(curR.L) || hitCode(curR.R))) {
          for (var qj = S.ri + 1; qj < st.rounds.length; qj++) {
            var qr = st.rounds[S.campOrder[qj]];
            if (hitCode(qr.L) || hitCode(qr.R)) {
              var qt = S.campOrder[S.ri]; S.campOrder[S.ri] = S.campOrder[qj]; S.campOrder[qj] = qt;
              break;
            }
          }
        }
        S.retryMiss = null;
      }
      S.round = st.rounds[S.campOrder ? S.campOrder[S.ri] : S.ri];
      /* 좌우 위치 암기 방지 — 절반 확률로 L/R 교환 (원본 데이터는 건드리지 않음).
         enterStage(S.round=null)에서 하던 교환은 항상 빈 값이라 한 번도 실행되지 않았다 */
      if (Math.random() < 0.5) S.round = { L: S.round.R, R: S.round.L };
    } else {
      S.round = pickPoolRound();
      if (S.ri > 0 && S.ri % 5 === 0 && S.squad < 12) {
        S.squad = 12;
        toast('보급 상자 · 분대 12로 보충');
        SFX.play('supply');
      }
    }
    S.gateZ = 2600;
    S.phase = 'gate';
    S.flowT = 0;
    S.gateGone = false;
    maybeMultRound();              /* D: 일부 라운드를 덧셈 대 배율 대결로 변환 */
    S.gates = freshGates();        /* 좌·우 장벽 — 분대 화력으로 부숴야 열린다 */
    /* 도로 함정 — 튜토리얼(①)은 제외, 첫 라운드가 시작될 때 자리를 잡는다 */
    S.trapT = (S.mode === 'campaign' && S.stageIdx === 0) ? 999 : rnd(0.2, 0.6);
    if (S.riskRound) S.trapT = Math.max(S.trapT, 4.5);  /* D: 설계된 장애물 하나만 — 무작위 함정 겹침 방지 */
    S.done = false;
    S.answered = false;
    S.resolveLabelN = null;  /* E(10x-2): 판정 순간 병력 수 — 판정 뒤 버튼 식 동결 기준 */
    S.waveN = 0;
    S.waveCd = 0.5;
    S.steerTo = null;
    el.laneBar.classList.remove('off');
    el.bossRow.classList.remove('on');
    rescueFocusFrom(el.bossRow);  /* D(10x r5) */
    el.bossTag.classList.remove('on');
    el.timerbar.classList.remove('on');
    /* B영역: 오개념·막힘 설명은 여기서 끊지 않는다 — 종전에는 resolve 3.4초 뒤
       startRound가 hideFeed로 잘라 feedShow(6800)의 읽을 시간이 절반만 남았다.
       다음 게이트가 먼 동안(배지가 배너 아래에 있는 동안) 계속 보여 주고,
       배지가 배너에 닿기 직전 update()가 닫는다. 첫 라운드(ri 0)와 성공
       알약은 종전대로 즉시 닫아 낡은 배너가 새 판에 남지 않게 한다. */
    if (S.ri > 0 && el.feed && el.feed._keepIntoGate && el.feed.classList.contains('on')) {
      el.feed._keepIntoGate = false;
    } else hideFeed();
    el.laneBtns.forEach(function (b) {
      b.classList.remove('good', 'bad', 'near'); b.disabled = false; b.style.opacity = '';
    });
    lastGateLabelKey = '';  /* v108: 새 라운드 버튼 강제 갱신 */
    refreshGateLabels();
    /* E(10x-2): 시작 위치 표시도 syncLaneButtons(데드존 기준 .on/.near)로
       일원화한다. 종전 laneOf(±5px) 직접 표시는 데드존 안 위치에서 .on을
       켰다가 첫 프레임 sync가 꺼 버려 깜빡였고, 캔버스 글로우와도 어긋났다 */
    syncLaneButtons();
    syncHUD();
    setPrompt(promptGate());
    /* 첫 출격에서 상단 HUD·프롬프트가 글자·높이를 잡기 전에 잰 캐비닛 높이로
       캔버스를 잡으면 캔버스가 카비닛을 9px쯤 넘어(1920×945 가로 스크롤 12px) 굳었다.
       라운드 준비가 끝난 지금 다시 재서 캔버스를 카비닛 안에 맞춘다 */
    if (screen === 'play') sizeCabinet();
  }

  function pickPoolRound() {
    var el2 = S.elapsed;
    var tier = S.mode === 'timeattack' ? Math.min(3, Math.floor(el2 / 16)) : Math.min(3, Math.floor(el2 / 26));
    var cands = (level === 1 ? D.POOL_EASY : D.POOL).filter(function (r) { return r.tier <= Math.max(1, tier); });
    /* 어느 쪽을 골라도 전멸하는 라운드 제외 — 더 나은 쪽 결과가 최소 3은 남아야 한다 */
    var survivable = cands.filter(function (r) {
      return Math.max(D.gateVal(r.L, S.squad), D.gateVal(r.R, S.squad)) >= 3;
    });
    if (survivable.length) cands = survivable;
    /* 직전 오답 오개념 변형 재출제 — 같은 코드 문항이 있으면 우선 */
    if (S.retryMiss) {
      var wantMiss = S.retryMiss;
      var byMiss = function (r) { return (r.L && r.L.miss === wantMiss) || (r.R && r.R.miss === wantMiss); };
      var retry = cands.filter(byMiss);
      if (!retry.length) {
        /* 현재 티어 후보에 없으면 풀 전체에서 같은 개념을 찾아 약속을 지킨다 */
        var allPool = (level === 1 ? D.POOL_EASY : D.POOL);
        retry = allPool.filter(function (r) { return byMiss(r) && Math.max(D.gateVal(r.L, S.squad), D.gateVal(r.R, S.squad)) >= 3; });
        if (!retry.length) retry = allPool.filter(byMiss);
      }
      if (retry.length) cands = retry;
      S.retryMiss = null;
    }
    if (!cands.length) cands = (level === 1 ? D.POOL_EASY : D.POOL);
    var r = pick(cands), guard = 0;
    while (S.lastPool === r && guard++ < 8) r = pick(cands);
    S.lastPool = r;
    return r;
  }

  /* ── D(탑로드 4): 배율 게이트 주입 ─────────────────────────────────────
     data.js 문항은 건드리지 않고, 일부 라운드만 엔진에서 결정적으로
     "+a 대 ×m" 대결로 바꿔 끼운다. 배율이 더해 주는 양은 (m−1)×지금 병력이라
     병력이 적으면 덧셈이, 많으면 배율이 유리해지는 손익 분기가 생긴다.
     · 빈도: 4라운드에 1번(ri%4===3). 캠페인 ①②(덧셈·뺄셈 개념 구간)는 제외하고
       곱셈을 배운 ③부터만 — 학습 흐름을 앞지르지 않는다.
     · 설계: 라운드 시작 병력 n을 기준으로 a를 잡아 두 결과의 차이를 3으로 맞춘다.
       어느 쪽이 이기는지는 변형(variant)이 번갈아 정하고, 배율 쪽 좌우도 교대한다.
       접근 중 병력이 ±4 이상 변하면(배럴·피격) 우열이 실제로 뒤집힐 수 있다.
     · 판정 무결성: 사격 보너스 상한은 양쪽 같고 결과 차이(3)보다 작게
       묶어(gateBonusCap) 사격만으로 뒤집을 수 없다. 원래 식 라벨은 고정,
       보너스는 별도 칩으로만 보인다(C 6차).
     · 1단계(쉬움): 같은 대결을 개념 확인 수준으로 낮춘다 — 병력 15 이하에서만,
       ×2 하나로, 두 결과 차이는 4로 벌린다. ×1.5(병력의 절반)는 두 자리 홀수
       병력과 만나면 40.5 같은 소수 암산이 되고, 차이 3은 게이트가 다가오는
       7초 안에 판별하기에 촘촘하다(사격 보너스 상한 2보다는 크게 유지).
       병력이 15를 넘으면 주입하지 않고 그 스테이지의 1단계 문항을 그대로 쓴다.
     · 경로 리스크: 주입 라운드의 절반(×2 변형)은 처음에 유리한 쪽 길에
       함정(조향 회피) 또는 방벽(사격 돌파)을 둔다. 자리가 막혀 있으면
       (laneClear 실패) 무리하게 놓지 않고 그 라운드는 리스크 없이 간다. */
  function maybeMultRound() {
    S.multRound = false;
    S.riskRound = false;
    S.riskKind = '';  /* A(2회차): 리스크 종류(trap/barricade) — 안내문에 대응법까지 지속 표시 */
    S.multSign = 0;  /* C(6차): 시작 시점 우열 부호 — 접근 중 병력 변화로 뒤집히면 알린다 */
    S.multSign0 = 0;  /* A(2회차): 라운드 시작 우열 고정값 — 뒤집힘을 토스트가 지나간 뒤에도 안내문에 남긴다 */
    S.multTie = false; S.multToastAt = -99;  /* C(7차): 동점 1회 알림 + 뒤집힘 토스트 쿨다운 */
    if (S.ri % 4 !== 3) return;
    if (S.mode === 'campaign' && S.stageIdx < 2) return;
    var easy = (level === 1);
    var n = Math.round(S.squad);
    if (n < 5 || n > (easy ? 15 : 40)) return;  /* 너무 적으면 배율이 무의미, 많으면 상한(99)에 눌린다 · 1단계는 15까지 */
    var k = (S.mode === 'campaign' ? S.stageIdx : 0) + Math.floor(S.ri / 4);
    var variant = ((k % 4) + 4) % 4;         /* 0:×2 덧셈승 1:×1.5 배율승 2:×2 배율승 3:×1.5 덧셈승 */
    var m = easy ? 2 : ((variant % 2 === 0) ? 2 : 1.5);  /* 1단계는 ×2만 — 소수 반토막 없음 */
    var addWins = (variant === 0 || variant === 3);
    var gap = easy ? 4 : 3;                  /* 1단계는 차이를 4로 벌려 한눈에 비교되게 */
    var gain = (m - 1) * n;                  /* 배율이 더해 주는 양 */
    var a = addWins ? Math.ceil(gain) + gap : Math.floor(gain) - gap;
    if (a < 1) return;                       /* ×1.5 배율승은 병력 8 미만이면 차이 3을 만들 수 없다 */
    var addDef = { op: '+', x: a, miss: 'mult-vs-add', multPair: true };
    var mulDef = { op: '×', x: m, miss: 'mult-vs-add', multPair: true };
    var mulSide = Math.abs(k + S.ri) % 2;    /* 0=왼쪽 1=오른쪽 — 라운드마다 교대 */
    S.round = mulSide === 0 ? { L: mulDef, R: addDef } : { L: addDef, R: mulDef };
    S.multRound = true;
    var lv0 = D.gateVal(S.round.L, n), rv0 = D.gateVal(S.round.R, n);
    S.multSign = lv0 > rv0 ? 1 : (lv0 < rv0 ? -1 : 0);
    S.multSign0 = S.multSign;
    if (variant % 2 !== 0) return;           /* 리스크는 ×2 변형(주입의 절반)만 */
    var lv = D.gateVal(S.round.L, n), rv = D.gateVal(S.round.R, n);
    var lane = (lv >= rv ? 0 : 1) === 0 ? -1 : 1;   /* 처음에 유리한 쪽 길 */
    var placed = false, kind = '';
    if (variant === 0) {
      kind = 'trap';
      placed = spawnTrap(lane, 1750) || spawnTrap(lane, 1600) || spawnTrap(lane, 1880);  /* G7: 리스크 함정도 먼 거리에서 접근 */
    } else if (!S.defs.length) {
      kind = 'barricade';
      placed = spawnBarricade(lane, 12);     /* 평소(15~20)보다 약하게 — 게이트 사격과 병행 가능하게 */
    }
    if (placed) {
      S.riskRound = true;
      S.riskKind = kind;
      /* C(6차): 어느 쪽이 유리한지는 말하지 않는다 — 함정 위치가 정답을 누설하면
         배율 비교 학습이 사라진다. 장애물 존재와 대응만 알린다. */
      toast(kind === 'trap'
        ? '⚠ 한쪽 길에 함정 — 피하면서 식을 비교하라!'
        : '⚠ 한쪽 길에 방벽 — 쏴서 뚫으며 식을 비교하라!');
    }
  }

  var lastGateLabelKey = '';
  var gateLabelSig = null;  /* F(성능): 라벨 입력값 스냅샷 — 같으면 문자열 키조차 만들지 않는다 */
  function refreshGateLabels() {
    if (!S || !S.round) return;
    /* v104: 배지와 같은 값으로 버튼 동기화 — 바뀔 때만 DOM 갱신 */
    /* v108: 키에 라운드·게이트 객체 식별을 포함 — 새 라운드에서 우연히 같은 라벨이어도 버튼을 다시 그린다 */
    var choice = gateChoiceSide();  /* F: 확정되면 반대쪽 버튼은 식 대신 '소멸' */
    /* E(10x-2): 판정 뒤에는 식을 판정 순간 병력 수로 동결하고 소멸 쪽 식도
       복원한다. 종전에는 결과 병력으로 {n} 식이 다시 계산돼(예: 12−…가
       18−…로) 실제로 지나간 게이트와 다른 식이 버튼에 남았고, 반대쪽은
       '소멸'만 남아 유리/불리 색과 비교할 식이 없었다. 확정~판정 사이
       (gate)에는 종전대로 '소멸'을 유지해 아직 고를 수 있는 쪽으로
       읽히지 않게 한다 */
    var frozen = !!(S.answered && typeof S.resolveLabelN === 'number');
    var labelN = frozen ? S.resolveLabelN : S.squad;
    var vanishSide = (!frozen && choice >= 0) ? 1 - choice : -1;
    var g0 = S.gates[0], g1 = S.gates[1];
    /* F(성능): 버튼 표시는 choice·bonus·gone·분대 수·게이트 객체로만 정해진다.
       예전 키에는 hp가 들어 있어 탄막이 장벽을 깎을 때마다(초당 수십 회) 표시가
       그대로인데도 양쪽 버튼 innerHTML을 통째로 다시 썼다. hp를 빼고, 입력값이
       직전과 같으면 gateLabelOf 문자열 생성까지 건너뛴다(update+drawPlay에서
       프레임당 2회 호출). lastGateLabelKey='' 강제 갱신(startRound)은 그대로 존중한다 */
    var sig = gateLabelSig;
    if (sig && lastGateLabelKey !== '' && sig.ri === S.ri && sig.choice === vanishSide && sig.frozen === frozen &&
        sig.squad === labelN && sig.g0 === g0 && sig.g1 === g1 &&
        sig.b0 === (g0 ? g0.bonus : 0) && sig.b1 === (g1 ? g1.bonus : 0) &&
        sig.gone0 === !!(g0 && g0.gone) && sig.gone1 === !!(g1 && g1.gone)) return;
    gateLabelSig = {
      ri: S.ri, choice: vanishSide, frozen: frozen, squad: labelN, g0: g0, g1: g1,
      b0: g0 ? g0.bonus : 0, b1: g1 ? g1.bonus : 0,
      gone0: !!(g0 && g0.gone), gone1: !!(g1 && g1.gone)
    };
    var key = S.ri + '|' + vanishSide + '|' + (frozen ? 1 : 0) + '|' + (g0 ? g0.bonus + '/' + (g0.gone ? 1 : 0) : '-') + '|' +
      gateLabelOf(0, labelN) + '|' + gateBonusOf(0) + '|' + gateCaptionOf(0) + '|' +
      (g1 ? g1.bonus + '/' + (g1.gone ? 1 : 0) : '-') + '|' +
      gateLabelOf(1, labelN) + '|' + gateBonusOf(1) + '|' + gateCaptionOf(1) + '|' + labelN;
    if (key === lastGateLabelKey) return;
    lastGateLabelKey = key;
    var htmls = [0, 1].map(function (sd) {
      var cap = gateCaptionOf(sd);
      var capHtml = cap ? '<small class="cap">' + cap + '</small>' : '';
      if (sd === vanishSide) return '<span class="expr">소멸</span>' + (cap ? '<small class="cap">선택 확정</small>' : '');
      var b = gateBonusOf(sd);
      /* B(심층2): 보너스 슬롯을 처음부터 예약한다 — 첫 보너스가 붙는 순간
         칩이 새로 생기며 식이 옆으로 밀려 다시 읽어야 하던 문제 제거.
         아직 0이면 흐린 점선 '고스트' 칩이라 획득한 보너스로 오독되지 않는다. */
      var bmax = (S.gates[sd] && S.gates[sd].bmax) || 0;
      /* D(보너스 명확화): 칩에 '보너스'를 붙인다 — 종전 '+2'만으로는
         덧셈 식 '+12' 옆에서 식의 일부(+12+2)처럼, 배율 식 '×2' 옆에서는
         배율에 더하는 수처럼 읽혔다. 고스트(+0)도 같은 라벨이라
         '아직 0인 보너스'로 읽힌다. 캔버스 배지 칩도 같은 라벨을 쓴다. */
      var chip = bmax > 0 ? '<i class="gb' + (b > 0 ? '' : ' ghost') + '">보너스 +' + b + '</i>' : '';
      return '<span class="expr">' + labelHtml(gateLabelOf(sd, labelN)) + chip + '</span>' + capHtml;
    });
    el.laneL.innerHTML = htmls[0];
    el.laneR.innerHTML = htmls[1];
    /* 식이 길면 좌·우 글자를 접어 식에 폭을 내준다(모바일) */
    var raw = [0, 1].map(function (sd) {
      return sd === vanishSide ? '소멸'
        : gateLabelOf(sd, labelN) + ((S.gates[sd] && S.gates[sd].bmax) ? ' 보너스 +9' : '');  /* B(심층2)+D: 라벨 붙은 칩 폭까지 길이 계산에 포함 */
    });
    /* F: 소멸한 쪽 버튼만 옅게 — 이동(회피) 자체는 막지 않으므로 disabled는 쓰지 않는다 */
    for (var bi = 0; bi < el.laneBtns.length; bi++) {
      el.laneBtns[bi].style.opacity = laneBtnVal(bi) === vanishSide ? '0.45' : '';
    }
    if (el.laneBar) {
      el.laneBar.classList.toggle('long', Math.max(raw[0].length, raw[1].length) > 10);
      el.laneBar.classList.toggle('cap', !!(gateCaptionOf(0) || gateCaptionOf(1)));
    }
    for (var ai = 0; ai < el.laneBtns.length; ai++) {
      var asd = laneBtnVal(ai), ab = gateBonusOf(asd);
      var abmax = (S.gates[asd] && S.gates[asd].bmax) || 0;
      var acap = gateCaptionOf(asd);
      el.laneBtns[ai].setAttribute('aria-label',
        (asd === 0 ? '왼쪽' : '오른쪽') + ' 게이트 ' +
        (asd === vanishSide ? '소멸됨'
          : '식 ' + gateLabelOf(asd, labelN) + (acap ? ', ' + acap : '') +
            (ab > 0 ? ', 사격 보너스 +' + ab + ' 포함' : (abmax > 0 ? ', 사격 보너스 아직 없음' : ''))) +
        (frozen ? (asd === choice ? ', 선택한 쪽' : ', 선택하지 않은 쪽') : ''));
    }
  }

  var lastPromptHtml = null;  /* D(10x r5) */
  function setPrompt(html) {
    if (html === lastPromptHtml && html.indexOf('boss-q') < 0) return;
    lastPromptHtml = html;
    el.prompt.innerHTML = html;
    /* G(6차): 보스 식은 고정 높이(21px)+overflow hidden에 글자 위아래가 잘렸다.
       보스 프롬프트일 때만 boss-on을 붙여 CSS가 높이를 확보하게 한다 */
    el.prompt.classList.toggle('boss-on', html.indexOf('boss-q') >= 0);
    /* R5: 배율 대결 안내문('증가량 비교! · ×2=병력 vs +12 · 보너스 따로 · 함정 피해서')은
       한 줄 nowrap에서 좁은 휴대폰 폭을 넘어 뒤쪽 장애물 대응법이 잘렸다.
       배율 안내문(=병력 스캐폴드)에만 mult-on을 붙여 560px 이하에서
       clamp(12px, 3vw, 15px)로 낮춰 온전히 읽히게 한다(값·문항·높이는 그대로). */
    el.prompt.classList.toggle('mult-on', html.indexOf('=병력') >= 0);
  }

  /* B(심층2-3): 보스 식 가독성 — 분수는 가로줄 분수(위/아래)로, 거듭제곱은
     위첨자로 그린다. 종전 '−1/2'·'(−2)²'는 작은 글씨에서 부호·지수 위치가
     뭉개져 중1이 가장 헷갈리는 지점이 그대로 약점이었다. 값·문항은 불변,
     표시만 바꾼다. 스크린리더용으로 분수에는 원래 '1/2' 라벨을 남긴다. */
  function bossExprHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/(\d+)\/(\d+)/g, '<span class="fr" role="math" aria-label="$1/$2"><span class="fr-n">$1</span><span class="fr-d">$2</span></span>')
      .replace(/²/g, '<sup>2</sup>').replace(/³/g, '<sup>3</sup>');
  }
  /* B(심층2-3): 남은 초 칩을 식 바로 옆에 둔다 — 종전에는 5px 바만 있어
     몇 초 남았는지 눈대중으로만 알 수 있었다. aria-live 프롬프트 안에
     있지만 aria-hidden이라 초마다 읽히지 않는다. */
  function bossPromptHtml(lbl, q, sec) {
    /* B(10x r4): 긴 식(비교 문장·3항 연산)은 long으로 한 단계 줄여
       라벨·식·초 칩이 두 줄로 감겨 캔버스를 밀지 않게 한다 */
    var lng = String(q).length >= 13 ? ' long' : '';
    return '<span class="boss-q' + lng + '"><span class="lbl">' + lbl + '</span><b>' + bossExprHtml(q) + '</b>' +
      (sec ? '<span class="boss-sec" aria-hidden="true">⏱ ' + sec + '초</span>' : '') + '</span>';
  }
  /* B(심층2-3): 선택지 버튼 한 곳에서 칠한다 — 값(분수 표기)·번호·
     스크린리더 라벨·오답 제외 상태를 새 문항/재도전이 똑같이 쓴다. */
  function paintBossBtn(btn, i, o, elim) {
    btn.className = elim ? 'elim' : '';
    btn.disabled = !!elim;
    btn.querySelector('.ov').innerHTML = bossExprHtml(fmtOpt(o.v));
    btn.querySelector('i').textContent = String(i + 1);
    btn.setAttribute('aria-label', '선택지 ' + (i + 1) + ': ' + fmtOpt(o.v) + (elim ? ' (오답으로 제외됨)' : ''));
  }

  /* C(5차): 상단 안내 = 목표/상태만. 현재 분대 수는 하단 배지가 전담하므로
     여기서 또 보여 주지 않는다(스크린리더용 숨김 텍스트로만 남긴다). */
  function srSquad() {
    return '<span class="sr-only">현재 분대 ' + D.disp(S.squad) + '명. </span>';
  }
  /* C(6차): 배율 라운드 접근 중 병력이 변해(배럴·캡슐·피격) 우열이 뒤집히면
     어느 쪽인지는 말하지 않고 재비교만 촉구한다. 보너스는 상한 설계상
     단독으로 뒤집지 못하므로, 뒤집힘은 병력 변화가 원인이다. */
  function checkMultFlip() {
    if (!S || !S.multRound || S.phase !== 'gate' || gateChoiceSide() >= 0) return;
    var diff = gateValOf(0, S.squad) - gateValOf(1, S.squad);
    var sign = diff > 0 ? 1 : (diff < 0 ? -1 : 0);
    /* C(7차): 동점 구간도 한 번은 알린다 — 양쪽 다 청록이라 '어느 쪽도 같은
       결과'인지 색만으로는 읽히지 않았다. multSign은 남겨 둬 동점을 지나
       반대쪽으로 넘어갈 때 뒤집힘 알림이 이어지게 한다. 토스트는 4초
       쿨다운으로 묶어 병력이 경계에서 오갈 때 대기열을 채우지 않는다
       (색·부호 갱신 자체는 쿨다운과 무관하게 즉시 이뤄진다). */
    var now = S.elapsed || 0;
    var canToast = now - (S.multToastAt === undefined ? -99 : S.multToastAt) >= 4;
    if (!sign) {
      if (S.multSign && !S.multTie) {
        S.multTie = true;
        if (canToast) { S.multToastAt = now; toast('지금은 동점 — 어느 쪽을 깨도 같은 결과', 2000); }
      }
      return;
    }
    if (sign === S.multSign) { S.multTie = false; return; }
    var hadSign = !!S.multSign;
    S.multSign = sign;
    S.multTie = false;
    if (hadSign && canToast) {
      S.multToastAt = now;
      toast('유리한 쪽이 바뀌었다 — 더해지는 양 다시 비교!', 2200);
    }
  }

  /* ── C(심층3): 첫 플레이 코치 ─────────────────────────────────────
     종전 첫 안내는 레인 버튼 사이의 작은 ↔(모바일에선 글자 숨김)와
     '식 비교 · 조준만 깨짐' 프롬프트뿐이라, 처음 온 학생은 (1) 어디를
     끌어야 하는지 (2) 식을 어떻게 판단하는지 (3) 중앙에 서면 안 깨지는지를
     첫 게이트가 닥칠 때까지 알 수 없었다. 기록이 없는 기기의 ① 첫 두
     게이트에서만 단계 안내를 띄우고, 움직이면 판단법으로, 두 번째
     게이트를 지나면 스스로 사라진다. 본체는 pointer-events:none이라
     안내가 떠 있어도 드래그·탭이 그대로 먹는다. */
  var coachMoved = false, coachDismissed = false, coachSig = '';
  function coachEligible() {
    return screen === 'play' && S && S.mode === 'campaign' && S.stageIdx === 0 &&
      !coachDismissed && !(pBest().score > 0) && !pCleared() && !(pStage() > 0);
  }
  function updateCoach() {
    if (!el.coach) return;
    var showIt = coachEligible() && S.phase === 'gate' && S.ri <= 1 && gateChoiceSide() < 0 && !paused && !wrongHold;
    if (!showIt) {
      if (coachSig !== '') { coachSig = ''; el.coach.hidden = true; }
      return;
    }
    var ico, title, body;
    if (!coachMoved) {  /* B(10x r5): 첫 게이트를 중앙 충돌로 넘겨도 이동 안내가 사라지지 않게 */
      ico = '↔'; title = '먼저 움직여 보세요';
      body = '<b>게임 화면</b>을 좌우로 끌기 · ← → 꾹 · 1/2 · 아래 버튼. 사격은 자동이에요.';
    } else {
      ico = '🎯'; title = '어느 쪽이 더 커질까요?';
      /* C(10x r4): 숫자는 캔버스 배지·아래 레인 버튼이 이미 보여 주므로
         코치는 '어디를 보고 어떻게 비교하는지'만 말한다 — 세 번째 복사본이
         화면 한가운데서 게이트·적을 가리며 같은 식을 반복하던 문제 제거 */
      body = '아래 <b>분대 숫자</b>에 왼쪽·오른쪽 식을 각각 적용해 비교하세요. ' +
        '더 큰 쪽 장벽 앞에 서면 깨져요. <b>중앙은 어느 쪽도 안 깨져요.</b>';
    }
    var sig = ico + '|' + title + '|' + body;
    if (sig === coachSig) return;
    coachSig = sig;
    if (el.coachIco) el.coachIco.textContent = ico;
    if (el.coachTitle) el.coachTitle.textContent = title;
    if (el.coachBody) el.coachBody.innerHTML = body;
    el.coach.hidden = false;
  }
  function coachNoteMove() { if (!coachMoved) { coachMoved = true; updateCoach(); } }

  function promptGate() {
    /* F: 깨기 전에는 확정 규칙을, 깬 뒤에는 확정 결과를 같은 자리에 알린다 */
    if (gateChoiceSide() >= 0) {
      return srSquad() + '<span class="pm">선택 확정 — 깨진 쪽 식이 적용된다!</span>';
    }
    var coreOpen = S.gateZ <= GATE_CONFIRM_Z;
    if (S.multRound) {
      /* A(2회차) 손익 스캐폴드: 결과값·어느 쪽이 유리한지는 주지 않되,
         이번 라운드의 실제 배율·상대 덧셈만 짚는다(종전에는 ×2·×1.5를
         둘 다 적어 지금 식이 어느 쪽인지 한 번 더 골라 읽어야 했다).
         동점·뒤집힘·경계 근접(|차이|≤1 — 시작 차이 3~3.5라 평소엔 안 뜬다)은
         토스트 쿨다운에 묻혀도 안내문에 남아 계속 읽힌다. 리스크는 종류별
         대응법까지 적어 시작 토스트를 놓쳐도 알 수 있게 한다. */
      var mulD = S.round.L.op === '×' ? S.round.L : (S.round.R.op === '×' ? S.round.R : null);
      var addD = S.round.L.op === '+' ? S.round.L : (S.round.R.op === '+' ? S.round.R : null);
      var mdiff = gateValOf(0, S.squad) - gateValOf(1, S.squad);
      var msign = mdiff > 0 ? 1 : (mdiff < 0 ? -1 : 0);
      var risk = !S.riskRound ? '' : (S.riskKind === 'trap' ? ' · 함정 피해서'
        : (S.riskKind === 'barricade' ? ' · 방벽 쏴서' : ' · 장애물 주의'));
      /* B(심층2): 종전 안내문은 모바일 한 줄(nowrap+ellipsis)에서 뒷부분이
         잘렸고, 동점·뒤집힘·보호막 해제 상태에서는 배율 뜻 설명이 통째로
         사라져 정작 확정 순간에 비교 기준이 없었다. 상태 문구를 짧게 줄이고
         '×m=늘어나는 양 vs +a' 스캐폴드를 모든 상태에 상시 붙인다.
         어느 쪽이 큰지는 말하지 않는다(병력 수와 +a의 비교는 학생 몫). */
      var scaffold = (mulD && addD)
        ? '×' + D.disp(mulD.x) + '=' + (mulD.x === 2 ? '병력' : '병력½') + ' vs +' + D.disp(addD.x)
        : '×2=병력 · ×1.5=병력½';
      var head;
      if (!msign) head = '동점! 같은 결과';
      else if (S.multSign0 && msign !== S.multSign0) head = '유리한 쪽 바뀜!';
      else if (Math.abs(mdiff) <= 1) head = '손익 경계 근처!';
      else if (coreOpen) head = '깨면 확정!';
      else head = '증가량 비교!';
      /* D(보너스 명확화): 배율 라운드 안내문에만 보너스 언급이 없어
         칩 '+N'이 ×m/+a 식에 섞인 값으로 읽혔다. 비배율 안내문과 같은
         '따로' 표기를 붙인다(값·상한은 칩이 보여 준다). */
      var bnote = (S.gates && S.gates[0] && S.gates[0].bmax) ? ' · 보너스 따로' : '';
      return srSquad() + '<span class="pm">' + head + ' · ' + scaffold + bnote + risk + '</span>';
    }
    if (!coreOpen) {
      var bmax = S.gates && S.gates[0] ? (S.gates[0].bmax || 0) : 0;
      /* B(심층2): 한 줄 안내가 모바일에서 잘리지 않게 핵심만 남긴다 */
      return srSquad() + '<span class="pm">식 비교 · 조준만 깨짐' +
        (bmax ? ' · 보너스 따로 최대 +' + bmax : ' · 보너스 없음') + '</span>';  /* D: 식과 따로 더해짐을 안내문에서도 명시 */
    }
    return srSquad() + '<span class="pm">조준 레인만 깨짐 · 중앙은 안 깨짐 — 더 큰 쪽!</span>';
  }

  /* 분대 수가 바뀌면(배럴·피격) 숨김 텍스트의 현재 수도 즉시 갱신 */
  function refreshPrompt() {
    if (!S || !S.round) return;
    if (S.phase === 'gate') {
      syncGateBonusCaps();  /* 병력 변동으로 두 식 차이가 좁혀졌으면 보너스 상한도 함께 재계산 */
      checkMultFlip();  /* C(6차): 병력 변화 직후 우열 뒤집힘 검사 */
      setPrompt(promptGate());
    }
  }

  /* ------------------------------------------------------ 좌우 이동 (연속) */
  /* A(탑로드식 연속 조향): 절대 위치 추종이 아니라 상대 드래그 + 속도 관성.
     · 손가락이 분대 위에 있을 필요가 없어(화면 어디든 잡기) 분대를 가리지 않고,
       잡는 순간 분대가 손가락 위치로 점프하지도 않는다.
     · 게인으로 엄지 이동량을 줄이고, 놓을 때 짧은 관성이 이어져 한 손 슬라이드로
       군대를 이끄는 감각을 낸다. 대신 관성 거리는 상한을 둬 게이트 판정 직전
       의도치 않게 반대 레인으로 넘어가지 않게 한다.
     · 판정 인터페이스(S.px / laneOf / resolveGate)는 그대로다.
       아래 steerAimX는 '이대로 놓으면 어디서 멈추는가'의 표시 전용 미리보기다. */
  /* A(6차): 게인은 손가락 속도에 따라 변한다 — 천천히 끌면 0.92배로 정밀하게
     (함정·배럴 사이 미세 조정에서 손떨림이 증폭되지 않음), 빠르게 쓸면 최대
     1.77배까지 올라가 레인 횡단에 필요한 엄지 이동이 줄어든다.
     곡선은 지수형이라 속도가 변해도 게인이 갑자기 튀지 않는다. */
  var DRAG_GAIN_MIN = 0.92;
  var DRAG_GAIN_SPAN = 0.85;    /* 최대 게인 = 0.92 + 0.85 = 1.77 */
  var DRAG_GAIN_KNEE = 620;     /* 이 속도(px/s)에서 스팬의 63%까지 도달 */
  function dragGain(fingerSpeed) {
    return DRAG_GAIN_MIN + DRAG_GAIN_SPAN * (1 - Math.exp(-Math.abs(fingerSpeed) / DRAG_GAIN_KNEE));
  }
  var DRAG_SLOP = 5;            /* 이만큼 움직이기 전엔 탭 후보 (종전 7 — 확정 지연 단축) */
  var DRAG_DEAD = 2;            /* 확정 시 이만큼만 버리고 나머지는 따라잡는다 (슬롭 구간 소실 방지) */
  var TAP_MS = 420;             /* 탭으로 인정하는 최대 누름 시간 */
  var FLING_DAMP = 7.2;         /* 관성 감쇠(/s) — 종전 6.0보다 꼬리가 짧아 멈출 자리가 빨리 확정된다 */
  var FLING_DEAD = 70;          /* 이 속도 이하는 관성 없음 — 단, 경계에서 거리가 튀지 않게 연속으로 뺀다.
                                   D(10x r3): 55→70. 아래 릴리스 속도 추정이 종단 속도를 더
                                   정확히(높게) 읽게 된 만큼, 같은 제스처의 정지 거리가
                                   늘지 않게 데드존을 넓혀 상쇄한다. 느린 크리프 릴리스의
                                   잔류 미끄러짐도 함께 줄어든다 */
  var KEY_DAMP = 24;            /* 키를 놓으면 거의 바로 선다 (종전 18 — 정지 거리 약 25% 단축) */
  var steerVel = 0;             /* 분대 횡속도 px/s (월드 x = 분대 평면 화면 px) */
  var lastDragSpeed = 0, lastDragEndT = -1e9;  /* B(7차): 직전 스와이프 손 속도 기억 — 연속 스와이프 게인 연속성 */
  var lastDragDir = 0;  /* C1: 직전 스와이프 방향 — 반대 방향으로 되쓸 때는 게인 시드를 버린다(아래 dragMove) */
  var steerKey = false;         /* 현재 속도가 키보드에서 왔는지 — 감쇠를 달리한다 */
  var keyHoldT = 0;             /* 같은 방향 키를 누른 누적 시간 — 길게 누를수록 최고 속도가 오른다 */
  var keyDirPrev = 0;

  /* 분대 대형이 도로 밖으로 삐져나가지 않게 대형 절반 폭만큼 안쪽까지만 */
  function clampLim() {
    return Math.max(G.road * 0.55, G.road - squadFit(squadVisual(S ? S.squad : 0)).span / 2 - 4);
  }
  function clampPXLimit() { return clampLim(); }  /* F: 행마다 재계산 방지용 별칭 */
  function clampPX(x) {
    if (!(x === x)) return (S && S.px === S.px) ? S.px : 0;  /* F: NaN 전파 차단 */
    var lim = clampLim();
    return clamp(x, -lim, lim);
  }
  var laneBtnVals = null;
  function laneBtnVal(i) {
    if (!laneBtnVals) {
      laneBtnVals = [];
      for (var j = 0; j < el.laneBtns.length; j++) laneBtnVals.push(+el.laneBtns[j].getAttribute('data-lane'));
    }
    return laneBtnVals[i];
  }

  /* A(6차): 경계 저항 — 한계에 가까워질수록 바깥쪽 드래그 게인을 최대 절반까지
     줄여 벽에 '쾅' 붙는 느낌 대신 눌리는 느낌을 주고, 반대 방향은 즉시 100%로
     반응한다(상대 드래그라 벽에 붙은 뒤 되돌릴 때 죽은 구간이 없다).
     D(10x r3): 시작점을 한계의 72%→82%로 늦췄다. 한계는 약 0.59*road라
     종전에는 레인 중심(0.5*road, 한계의 약 85%)에서 이미 게인이 0.78배까지
     눌려, 가장 자주 자리 잡는 레인 중심 부근이 진흙처럼 무거웠다. 지금은
     레인 중심에서 약 0.97배로 자유롭고, 저항은 벽 직전 구간에만 몰린다
     (벽에서의 최종 0.5배는 그대로). */
  function edgeFactor(dx) {
    var lim = clampLim();
    if (!lim || dx * S.px <= 0) return 1;
    var k = clamp((Math.abs(S.px) / lim - 0.82) / 0.18, 0, 1);
    return 1 - 0.5 * k * k * (3 - 2 * k);
  }

  function laneOf(x) {
    if (x < -5) return 0;
    if (x > 5) return 1;
    return -1;                       /* 경계 위 — 판정에서 관대하게 처리 */
  }

  function setPX(x) {
    S.px = clampPX(x);
    S.steerTo = null;
    steerVel = 0; steerKey = false;
  }

  /* 관성 속도 상한 — 아무리 세게 튕겨도 정지까지 약 0.40*road만 더 간다
     (종전 0.55*road: 중앙 근처에서 튕기면 반대 레인까지 넘어갈 수 있었다) */
  function flingCap() { return G.road * 0.44 * FLING_DAMP; }

  /* A(6차): 놓을 때 실제로 인계되는 관성 속도. 데드존을 '빼는' 방식이라
     속도가 경계(FLING_DEAD)를 넘는 순간 정지 거리가 0에서 연속으로 자란다.
     종전에는 경계 바로 아래면 제자리, 바로 위면 약 10px를 더 가서 미리보기와
     실제 정지가 어긋나 보였다. 미리보기(steerAimX)도 이 함수를 써서 일치시킨다. */
  function flingVel(v) {
    var a = Math.abs(v) - FLING_DEAD;
    if (a <= 0) return 0;
    return (v < 0 ? -1 : 1) * Math.min(a, flingCap());
  }

  /* 표시 전용 조준점: 버튼 이동 중이면 목표, 드래그/관성 중이면 예상 정지 위치,
     그 외에는 현재 위치. 게이트 강조·바닥 글로우·레인 버튼이 모두 이 값을 봐서
     '지금 놓으면 어느 레인으로 판정되는지'를 같은 기준으로 미리 보여 준다. */
  function steerAimX() {
    if (!S) return 0;
    if (S.steerTo !== null && S.steerTo !== undefined) return S.steerTo;
    if (ptr && ptr.dragging) return clampPX(S.px + flingVel(ptr.vel) / FLING_DAMP);
    if (Math.abs(steerVel) > 8) {
      return clampPX(S.px + steerVel / (steerKey ? KEY_DAMP : FLING_DAMP));
    }
    return S.px;
  }
  function steerAimLane() { return laneOf(steerAimX()); }
  /* C(6차): 게이트 사격 전용 조준 레인. laneOf의 ±5 경계는 중앙에 서도
     한쪽으로 판정돼 양쪽 장벽이 동시에 깎였다. 도로 반폭의 15% 안쪽은
     '중앙(미정)'으로 보아 어느 장벽도 깎지 않는다 — 레인을 골라 붙어야 깨진다. */
  function gateAimLane() {
    if (!S || S.phase !== 'gate') return -1;
    var ax = steerAimX(), dz = gateAimDead();
    return ax < -dz ? 0 : (ax > dz ? 1 : -1);
  }
  /* A2(심층): 사격 데드존 반폭 — 표시(글로우·마커)가 gateAimLane과 같은
     경계를 쓰게 한곳에서 정의한다. 종전 글로우는 laneOf(±5px) 기준이라
     중앙에서 10px만 벗어나도 한쪽 레인이 확정처럼 밝았지만, 실제로는
     데드존(±15% 도로) 안이라 어느 장벽도 깎이지 않아 피드백이 거짓말을 했다. */
  function gateAimDead() { return Math.max(24, G.road * 0.15); }

  /* 레인 버튼 표시를 조준 레인과 동기화 — 경계(-1)면 어느 쪽도 켜지 않아
     '아직 안 정해졌다'가 버튼에서도 그대로 읽힌다.
     E(10x-2): 사격 데드존(gateAimDead) 안에서는 아직 어느 장벽도 깨지지
     않는데(바닥 글로우 양쪽 옅음·조준 마커 흰색) 종전 버튼은 ±5px만
     넘으면 .on+✓로 확정처럼 켜져 캔버스와 어긋났다. 데드존 안 기울기는
     .near(점선·…)로만 표시하고, 데드존을 벗어나 실제로 조준 레인이 될
     때 .on으로 올린다. 판정 레인(laneOf)·사격 규칙 자체는 무변경이다 */
  var laneBtnShown = null, laneBtnGate = null;  /* F(성능): 직전에 DOM에 쓴 강조 상태(-1 없음·0/1 .on·2/3 .near) */
  function syncLaneButtons() {
    var ln = steerAimLane();
    if (ln >= 0) S.lane = ln;
    /* F: 선택이 확정되면 버튼 강조는 조준 레인이 아니라 깨진 쪽에 고정한다.
       분대 이동(함정·배럴 회피)은 그대로 가능하고, 강조만 '적용될 식'을 가리킨다. */
    var choice = (S.phase === 'gate' || S.phase === 'resolve') ? gateChoiceSide() : -1;
    var shown = choice >= 0 ? choice : ln;
    var near = -1;
    if (choice < 0 && S.phase === 'gate' && ln >= 0 && Math.abs(steerAimX()) <= gateAimDead()) {
      near = ln; shown = -1;
    }
    /* F(성능): updatePlayer가 매 프레임 부른다. 표시 상태가 그대로면 DOM을 건드리지
       않는다. 게이트 객체가 바뀌면(startRound가 버튼을 직접 다시 칠한 경우 포함)
       캐시를 무효화해 반드시 다시 쓴다 */
    var gate0 = (S.gates && S.gates[0]) || null;
    var state = shown >= 0 ? shown : (near >= 0 ? 2 + near : -1);
    if (state === laneBtnShown && gate0 === laneBtnGate) return ln;
    laneBtnShown = state; laneBtnGate = gate0;
    for (var i = 0; i < el.laneBtns.length; i++) {
      var isOn = shown >= 0 && laneBtnVal(i) === shown;
      el.laneBtns[i].classList.toggle('on', isOn);
      el.laneBtns[i].classList.toggle('near', near >= 0 && laneBtnVal(i) === near);
      el.laneBtns[i].setAttribute('aria-pressed', isOn ? 'true' : 'false');
    }
    return ln;
  }

  /* 이동할 수 있는 구간 — 게이트 접근(gate)과 판정 직후(resolve).
     판정은 gateZ가 zPass를 지나는 순간 이미 끝났고 판정에 쓴 레인도 그때 고정되므로,
     통과 연출이 흐르는 동안에도 좌우로 움직여 다음 게이트 자리를 잡을 수 있어야 한다. */
  function canMove() {
    /* G: 오답 카드·카운트다운 중 입력 잠금(드래그·탭·키·레인 버튼 공통) */
    return !!S && !S.done && !wrongHold && (S.phase === 'gate' || S.phase === 'resolve');
  }

  function steerLane(i) {
    if (!canMove()) return;
    if (ptr && ptr.dragging) return;   /* 드래그 중에는 손가락이 우선 — 버튼·1/2가 끼어들지 않는다 */
    var target = clampPX(i === 0 ? -G.road * 0.55 : G.road * 0.55);
    /* E: 탭한 순간 목표 레인을 바로 표시 — 분대가 중앙을 건너기 전까지
       버튼·바닥 글로우가 반대쪽을 가리키던 지연을 없앤다(판정 레인은 기존대로 px 기준) */
    var moving = S.steerTo !== null ? Math.abs(S.steerTo - target) > 1 : Math.abs(S.px - target) > 1;
    S.steerTo = target;
    steerVel = 0; steerKey = false;    /* 버튼 지시가 관성을 덮는다 */
    S.lane = i;
    coachNoteMove();  /* C(심층3) */
    syncLaneButtons();
    if (moving) SFX.play('lane', { dir: i === 0 ? -1 : 1 });
    else SFX.play('click');
  }

  /* 속도로 한 스텝 이동. damp가 있으면 지수 감쇠의 정확한 적분만큼만 움직여
     실제 정지 거리가 미리보기(steerAimX)와 어긋나지 않는다.
     도로 끝에 닿으면 속도를 죽여 벽에 붙은 채 관성이 쌓이지 않게 한다. */
  function moveSteer(dt, damp) {
    var step = damp ? steerVel * (1 - Math.exp(-damp * dt)) / damp : steerVel * dt;
    var raw = S.px + step;
    S.px = clampPX(raw);
    if (S.px !== raw) steerVel = 0;
  }

  function updatePlayer(dt) {
    /* A2(심층): 양쪽 키를 동시에 누르면 멈추지 않고 '마지막에 누른 쪽'이 이긴다.
       방향 전환 시 반대 키를 먼저 누르고 옛 키를 늦게 떼는 흔한 입력에서
       dir=0이 돼 분대가 한 박자 서 버리던 문제를 없앤다. 마지막 키를 떼면
       아직 눌려 있는 반대 키로 자연히 돌아간다(keyLast는 keydown에서 갱신). */
    var dir = (keys.left && keys.right) ? (keyLast || 0)
      : (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (ptr && ptr.dragging) {
      /* px는 pointermove가 직접 민다 — 여기서 또 움직이면 이중 이동이 된다.
         드래그 속도는 미리보기(ptr.vel)에만 있고, 놓는 순간 관성으로 넘어간다. */
      S.steerTo = null; steerVel = 0; steerKey = false;
      keyHoldT = 0; keyDirPrev = 0;
      /* A(6차): 손가락을 멈춘 채 들고 있으면 속도가 스스로 식는다.
         종전에는 멈춘 뒤 이동 이벤트가 와야만 리셋돼, 빠르게 끌다 멈춰
         조준한 뒤 떼면 옛 속도의 관성이 붙어 조준이 밀렸다.
         미리보기 마커도 함께 현재 위치로 돌아와 '이제 놓으면 여기'를 알린다. */
      ptr.stillT += dt;
      if (ptr.stillT > 0.04) {   /* D(10x r3): 55ms→40ms — 멈춰 조준하면 마커가 더 빨리 제자리로 */
        var decay = Math.exp(-dt / 0.04);
        ptr.vel *= decay;
        ptr.speed *= decay;
        if (Math.abs(ptr.vel) < 4) ptr.vel = 0;
      }
    } else if (dir) {
      /* A(6차) 키보드 램프: 처음엔 느리게(1.55*road/s) 출발해 정밀하게
         찔러 넣을 수 있고, 계속 누르면 3.10*road/s까지 차올라 횡단이 빠르다.
         종전에는 목표 속도가 처음부터 2.7*road/s라 짧은 탭 한 번에도
         약 0.22*road를 가서 함정 회피 미세 조정이 어려웠다.
         방향을 뒤집으면 제동 램프를 더 세게 걸어 반대 속도를 빨리 죽인다. */
      S.steerTo = null; steerKey = true;
      if (dir !== keyDirPrev) { keyHoldT = 0; keyDirPrev = dir; }
      else keyHoldT += dt;
      var want = dir * G.road * (1.55 + 1.55 * (1 - Math.exp(-keyHoldT / 0.38)));
      var ramp = (steerVel * dir < 0) ? 22 : 16;
      steerVel += (want - steerVel) * (1 - Math.exp(-ramp * dt));
      moveSteer(dt, 0);
    } else if (S.steerTo !== null) {
      /* A(6차): 버튼/탭 이동은 속도 상한이 있는 추종으로 — 종전 지수 추종(15/s)은
         첫 프레임 속도가 거리 비례로 치솟아(횡단 시 2000px/s 이상) 튀었다가
         꼬리가 길게 남았다. 상한 5.2*road/s + 지수 접근이면 출발이 부드럽고
         도착도 또렷하다. 목표는 매 프레임 현재 한계로 다시 묶는다
         (리사이즈·병력 변화로 한계가 줄어도 도로 밖으로 가지 않게). */
      steerVel = 0; steerKey = false;
      keyHoldT = 0; keyDirPrev = 0;
      S.steerTo = clampPX(S.steerTo);
      var diff = S.steerTo - S.px;
      var step = clamp(diff * (1 - Math.exp(-16 * dt)), -G.road * 5.2 * dt, G.road * 5.2 * dt);
      S.px = clampPX(S.px + step);
      if (Math.abs(S.px - S.steerTo) < 0.6) { S.px = S.steerTo; S.steerTo = null; }
    } else if (steerVel) {
      keyHoldT = 0; keyDirPrev = 0;
      var damp = steerKey ? KEY_DAMP : FLING_DAMP;
      moveSteer(dt, damp);
      steerVel *= Math.exp(-damp * dt);
      /* 꼬리 절단: 남은 거리 2px 남짓에서 끊어 '거의 멈췄는데 계속 미끄러지는'
         구간을 없앤다 (미리보기와의 오차는 그 2px 이내) */
      if (Math.abs(steerVel) < 16) { steerVel = 0; steerKey = false; }
    } else {
      keyHoldT = 0; keyDirPrev = 0;
    }
    /* A(6차): 드래그 중에는 표시 위치(viewX)가 손을 더 바짝 따라온다 —
       판정 위치(px)와 보이는 분대가 어긋나면 조준이 늦게 느껴진다.
       관성·버튼 이동에서는 종전보다 살짝만 빠르게 해 기울기 연출을 남긴다.
       A2(심층): 고정 추종률이면 빠른 스와이프(분대 속도 약 1280px/s)에서
       정상 상태 지연이 속도/추종률 ≈ 38px까지 벌어져, 보이는 분대·탄 출발점
       (viewX 기준)이 판정 위치(px)보다 레인 반폭의 절반만큼 뒤에 있었다.
       지연 거리에 비례해 추종률을 올리는 비선형 스프링으로 바꾸면 작은
       지연에서는 종전 기울기 연출이 남고, 큰 지연에서만 바짝 붙는다
       (위 예에서 지연 약 38px → 약 20px, 키보드 최고속도에서는 20px → 13px).
       모션 축소에서는 잔상 같은 뒤처짐 자체를 줄인다. */
    var viewLag = Math.abs(S.px - S.viewX);
    var viewRate = ((ptr && ptr.dragging) ? 40 : 22) + Math.min(58, viewLag * 1.1);
    /* D(10x r3): 드래그 중 기본 추종률 34→40 — 정상 상태 표시 지연이
       분대 속도 700px/s에서 약 16px→13px로 줄어 손과 보이는 분대가 더 붙는다 */
    if (reducedMotion()) viewRate += 30;
    S.viewX = lerp(S.viewX, S.px, 1 - Math.exp(-viewRate * dt));
    if (Math.abs(S.viewX - S.px) < 0.15) S.viewX = S.px;
    pushXHist();                    /* 뒷줄이 시차를 두고 따라오는 스네이크 대형 */
    /* 레인 표시(좌/우)는 현재 위치가 아니라 조준 레인 기준 — 드래그·관성 중에도
       '놓으면 갈 쪽'이 버튼에 먼저 켜진다 */
    syncLaneButtons();
  }

  /* --------------------------------------------------------------- round */
  /* 게이트 판정 — 장벽을 깨고 들어갔는지, 식이 이득이었는지를 함께 본다.
     장벽을 못 부수고 들이받으면 식은 적용되지 않고 병력만 1 줄어든다. */
  function resolveGate() {
    /* E(버그헌트): 판정은 한 번만 — 종전에는 연출·피드백 도중 예외가 나면
       phase가 'gate'로 남아 다음 프레임에 재판정되며 통계·하트·점수가
       중복으로 쌓였다. 이미 판정했거나 게이트 구간이 아니면 무시한다. */
    if (!S || S.phase !== 'gate' || S.answered) return;
    S.resolveT = 0;
    /* v120: 통과 즉시 게이트를 지우지 않는다 — 판정 확정으로 반대쪽 소멸 연출이
       resolve 구간에서 보이게 하고, 소멸이 끝나면 gateGone으로 고정한다 */
    var n = S.squad;
    S.resolveLabelN = n;  /* E(10x-2): 버튼 식 동결 기준 — 결과 병력으로 식이 다시 계산되지 않게 */
    var lv = gateValOf(0, n), rv = gateValOf(1, n);
    var better = lv >= rv ? 0 : 1;
    var row = S.stat.rows[S.mode === 'campaign' ? S.stageIdx : 0];
    var ln = laneOf(S.px);
    /* F: 한쪽을 깨면 선택 확정 — 반대쪽(빈 길)으로 통과해도 깨진 게이트의 식이
       적용된다. 위치 판정 인터페이스(S.px/laneOf)는 미확정일 때만 종전대로 쓴다.
       덕분에 확정 뒤에는 함정·배럴을 피하려고 반대쪽에 머물러도 학습 판정이
       흔들리지 않고, '어느 식을 골랐는가'는 사격으로 깬 쪽 하나로 읽힌다. */
    var choice = gateChoiceSide();
    var lane = choice >= 0 ? choice : ln;
    if (lane < 0) {
      /* 경계에 걸치면 뚫린 쪽, 둘 다 아니면 유리한 쪽 */
      lane = (S.gates[better].broken || !S.gates[1 - better].broken) ? better : 1 - better;
    }
    var left = lane === 0;
    var chosenSide = lane, otherSide = 1 - lane;
    /* E(버그헌트): 부수효과(통계·병력·하트) 전에 전이를 먼저 확정한다 —
       아래에서 예외가 나도 resolve 흐름이 이어져 재판정되지 않는다.
       flowT는 분기별 실제 값으로 아래에서 덮어쓴다. */
    S.answered = true;
    S.phase = 'resolve';
    S.flowT = 0.6;
    /* v120: 파쇄 여부와 무관하게 판정 확정 = 반대쪽 소멸 (이미 파쇄로 확정됐으면 중복 없음) */
    vanishOtherGate(lane);
    S.gateGone = !(S.gates[otherSide] && S.gates[otherSide].vanishT > 0);
    var cho = left ? lv : rv, oth = left ? rv : lv;
    /* 식 값이 NaN이면(데이터 오류 등) 분대 수가 NaN으로 오염돼 이후 모든 판정·표시가
       깨진다 — 그 게이트는 병력 유지로 처리해 게임이 계속되게 한다 */
    if (!(cho === cho)) cho = n;
    if (!(oth === oth)) oth = n;
    /* 분대는 정수로만 — 식 결과가 나누어떨어지지 않으면 반올림해 두 자리 안에서 돈다.
       단, 승패 비교는 원값(소수 포함)으로 해야 n=1의 ÷(−3) vs ÷3이 동점으로 오판정되지 않는다. */
    var choR = Math.round(cho), othR = Math.round(oth);
    var good = cho >= oth - 1e-9;
    var gt = S.gates[lane];
    var before = n;

    S.answered = true;
    refreshGateLabels();  /* E(10x-2): 동결된 식·소멸 쪽 복원을 판정 프레임에 바로 반영 */
    S.resolveLane = lane;
    S.resolveGood = !!good && !!gt.broken;

    el.laneBtns.forEach(function (b) {
      var l2 = +b.getAttribute('data-lane');
      /* 판정 결과만 색으로 표시하고 버튼은 계속 살려 둔다 — 통과 연출 중에도 탭으로 바로 이동 */
      b.disabled = false;
      b.style.opacity = '';  /* F: 판정 결과 색은 소멸 버튼에서도 그대로 읽히게 */
      if (l2 === lane) b.classList.add(!gt.broken ? 'bad' : (good ? 'good' : 'bad'));
      if (l2 !== lane && ((l2 === 0 && lv > rv + 1e-9) || (l2 === 1 && rv > lv + 1e-9))) b.classList.add('good');
    });

    /* ── 장벽을 못 부수고 그대로 들이받았다 ── */
    if (!gt.broken) {
      S.stat.total++; row.total++;
      breakCombo();  /* C(심층2): 충돌 상실 */
      var shielded = S.shield;
      if (shielded) {
        S.shield = false; S.shieldFlash = 0.7;
        SFX.play('shieldBreak');
        toast('실드가 충돌을 막아냈다');
        shieldBreakFx(undefined, undefined, lane === 0 ? -1 : 1);  /* F(7차): 정면 충돌 지점부터 금·파편 */
      }
      if (S.mode === 'endless' && !shielded) {
        S.hearts = Math.max(0, S.hearts - 1);
        /* D(심층3): 게이트에서 하트를 잃는 순간이 HUD 숫자만 바뀌어 조용했다 */
        if (S.hearts > 0) toast('💔 하트 −1 · 남은 하트 ' + S.hearts, 1900, true);
      }
      S.squad = clamp(before - (shielded ? 0 : 1), 1, SQ_MAX);
      slamGate(lane, shielded ? 0 : 1);
      showFeedBlocked(chosenSide, n, cho);
      syncHUD();
      setPrompt(srSquad() + '<span class="pm">장벽을 못 부쉈다 — 쏘면서 돌파!</span>');
      S.phase = 'resolve';
      if (S.mode === 'endless' && S.hearts <= 0) {
        S.flowT = 1.4; S.dying = true;
      } else {
        S.flowT = 3.2;
      }
      /* v120: 장벽 미파괴라도 식 판단이 오답(손해 쪽 선택)이면 일시정지 카드.
         유리한 쪽을 골랐는데 못 깬 경우는 식 오답이 아니므로 기존 막힘 배너만. */
      if (!good) {
        var bcode = (S.gates[chosenSide].def && S.gates[chosenSide].def.miss) || 'order-mixed';
        S.stat.misses[bcode] = (S.stat.misses[bcode] || 0) + 1;
        openWrongPause(bcode, chosenSide, otherSide, n, choR, othR, shielded, true);
      }
      return;
    }

    /* ── 장벽을 깨고 통과 — 그 게이트의 식이 그대로 적용된다 ── */
    S.stat.total++; row.total++;
    if (good === true) { S.stat.firstTry++; row.firstTry++; }
    var added = Math.max(0, Math.round((cho - before) * 10) / 10);
    var rawChoR = choR, rawOthR = othR, wrongShielded = false;  /* G: 카드용 원래 결과(실드 적용 전) */
    if (!good && S.shield && (choR < before || S.mode === 'endless')) {
      wrongShielded = true;
      S.shield = false; S.shieldFlash = 0.7;
      if (choR < before) { cho = before; choR = before; added = 0; }
      SFX.play('shieldBreak');
      toast(rawChoR < before ? '실드가 게이트 충격을 막아냈다' : '실드가 하트 손실을 막아냈다');
      shieldBreakFx(undefined, undefined, lane === 0 ? -1 : 1);  /* F(7차) */
    }
    var next = clamp(Math.round(cho), 1, SQ_MAX);
    added = Math.max(0, next - before);
    var wiped = next <= 1;
    var endlessRegrouped = false;
    S.squad = next;
    if (good) {
      startSquadCountUp(before, next);  /* B(탑로드): 배지 숫자만 굴러 오르고 판정 수치는 즉시 확정 */
      if (next !== before) {
        bigPop(D.disp(before) + ' → ' + D.disp(next),
          next > before ? '#ffe9a8' : '#ff9aa9', W / 2, H * 0.30);
        S.hitstop = Math.max(S.hitstop, 0.04);
      }
      S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
      var mult = 1 + Math.min(S.combo, 6) * 0.08;
      var gain = Math.round(120 * mult * (S.feverOn ? 1.5 : 1));
      S.score += gain;
      float(W * 0.80, H * 0.62, '+' + gain, '#9df7a8', 20);  /* D(3차): 배지 띠·게이트 중앙을 피해 오른쪽 측면 띠 (floatPlace가 최종 회피) */
      passOpen(lane, before, added);
      if (S.combo >= 5 && !S.feverOn) startFever();
      if (S.combo >= 3) { comboPop('COMBO ×' + S.combo); SFX.play('combo', { n: Math.min(9, S.combo) }); }
      syncHUD();
      /* D: 콤보 3 이상은 comboPop이 연속 수를 이미 보여 주므로 성공 피드 생략 (전환 팝업과도 중복) */
      if (!wiped && S.combo < 3) showFeedGood(S.combo, before, choR, othR);  /* D(심층2): 줄어드는 정답(덜 손해)도 긍정 피드백 */
    } else {
      breakCombo();  /* C(심층2): 오답 상실 */
      var code = (S.gates[chosenSide].def && S.gates[chosenSide].def.miss) || 'order-mixed';
      S.stat.misses[code] = (S.stat.misses[code] || 0) + 1;
      /* D(심층3): 실드가 분대를 지켰는데 하트만 줄던 모순 — 충돌 방어와 같은 규칙으로.
         실드가 없을 때만 하트 −1이고, 잃는 순간을 알린다. */
      if (S.mode === 'endless' && !wrongShielded) {
        S.hearts = Math.max(0, S.hearts - 1);
        if (S.hearts > 0 && next <= 1) {
          S.squad = 6; next = 6; wiped = false; endlessRegrouped = true;
          S.invuln = Math.max(S.invuln || 0, 1.1);
          toast('💔 하트 −1 · 분대 6 재편성 (남은 하트 ' + S.hearts + ')', 2100, true);
        } else if (S.hearts > 0) toast('💔 하트 −1 · 남은 하트 ' + S.hearts, 1900, true);
      }
      startSquadCountUp(before, next);
      if (next !== before) {
        bigPop(D.disp(before) + ' → ' + D.disp(next),
          next > before ? '#ffe9a8' : '#ff9aa9', W / 2, H * 0.30);
        S.hitstop = Math.max(S.hitstop, 0.04);
      }
      /* E(10x r4): 손해 게이트 소리도 고른 문 쪽에서 — 판정 위치와 일치 */
      SFX.play('gateDown', { pan: lane === 0 ? -0.45 : 0.45 });
      SFX.play('miss', { pan: lane === 0 ? -0.45 : 0.45 });
      passBad(lane, rawChoR, rawOthR, before);
      showFeedBad(code, chosenSide, otherSide, n, rawChoR, rawOthR, true);
      syncHUD();
      if (S.mode === 'endless' && S.hearts <= 0) {
        S.phase = 'resolve'; S.flowT = 1.4; S.dying = true;
        /* G: 게임오버 직전이라도 오답 카드를 먼저 보여 준다 — 확인·카운트다운
           뒤 resolve 흐름이 이어져 endRun으로 간다(무적 유예가 죽음을 막지 않음). */
        openWrongPause(code, chosenSide, otherSide, n, rawChoR, rawOthR, wrongShielded);
        return;
      }
    }
    if (wiped && !endlessRegrouped) {
      toast('⚠ 분대 전멸 직전 — 마지막 1명이 버텼다', 2800, true);  /* v107 */
      shake(15);
    }
    setPrompt(srSquad() + '<span class="pm">' +
      (good ? '게이트 돌파!' : '손해 — 다음 게이트를 노려요') + '</span>');
    S.phase = 'resolve';
    S.flowT = good ? 0.6 : 2.6;  /* A(10x-1): 판정 후 데드타임 압축 — 오답 카드는 별도 일시정지 */
    /* G: 식 판단 오답만 일시정지 카드(미파괴 오답은 위쪽 분기에서 발동).
       flowT(3.4초)는 paused 동안 동결됐다가 재개 후 이어진다. */
    if (!good) openWrongPause(code, chosenSide, otherSide, n, rawChoR, rawOthR, wrongShielded);
  }

  function afterRound() {
    if (S.mode === 'campaign') {
      if (S.ri + 1 >= S.stage.rounds.length) { startBoss(); return; }
      startRound();
    } else {
      if (S.mode === 'timeattack' && S.taLeft <= 0) return endRun('timeattack');
      if (S.mode === 'endless' && S.hearts <= 0) return endRun('endless');
      startRound();
    }
  }

  /* C(심층2): 콤보 상실 공통 처리 — 종전엔 칩이 조용히 사라져 몇 연속을
     잃었는지, 피버 직전(2연속)이었는지 알 수 없었다. 3연속 이상을 잃을
     때만 알약으로 남긴다(피버 종료 알약과는 태그가 달라 함께 읽힌다).
     오답 카드가 덮는 경우에도 float 수명은 일시정지 중 얼어 재개 뒤 보인다 */
  function breakCombo() {
    var lost = S.combo || 0;
    S.combo = 0;
    if (lost >= 3 && S.floats && !S.done) {
      var cb = proj(S.viewX || 0, 0, G.zSquad);
      float(cb.x, cb.y - 92, '콤보 ×' + lost + ' 끊김', '#ffb08a', 15, 'comboBreak');
    }
    if (S.feverOn) endFever(true);
  }

  /* ---------------------------------------------------------------- fever */
  /* E: 피버 점화/소멸 연출 — 지속시간·배율 수치는 그대로, 분대 발밑 금빛 폭발만 추가 */
  /* 좁은 폭(≤380px) HUD에서는 FEVER 배지가 ' · 7.9s'까지 얹으면 점수·우측 버튼을
     밀어내 소리 버튼이 화면 밖으로 잘렸다 — 좁은 폭에서는 배지 문구만 남기고
     남은 시간은 막판 색 전환(low)과 '피버 2초!' 알약이 알린다 */
  function feverBadgeText(sec) {
    var tight = global.innerWidth && global.innerWidth <= 380;
    if (sec == null || tight) return 'FEVER ×1.5';
    return 'FEVER ×1.5 · ' + sec.toFixed(1) + 's';
  }
  function startFever() {
    S.feverOn = true; S.feverT = 8;
    document.body.classList.add('fever');
    el.feverBadge.classList.remove('low');   /* E(4차): 지난 피버의 막판 색이 남지 않게 */
    el.feverBadge.textContent = feverBadgeText(S.feverT);
    el.feverBadge.classList.add('on');
    SFX.play('fever');
    /* C(10x r4): 피버 토스트는 띄우지 않는다 — HUD 배지(×2·남은 시간),
       콤보 팝, 효과 칩이 이미 같은 순간을 말하고, 지연 토스트가 뒤늦게
       다른 안내를 덮거나 대기열을 차지했다 */
    var fb = proj(S.viewX || 0, 0, G.zSquad);
    var fx0 = (S.phase === 'boss' || S.phase === 'bossHit' || S.phase === 'bossIn') ? W / 2 : fb.x;
    burst(fx0, fb.y - 18, 26, '#ffd76a', 1.15);
    burst(fx0, fb.y - 32, 14, '#ff9d4d', 0.8);
    sparks(fx0, fb.y - 24, 16, '#ffe9a8', 0.9);
    ring(fx0, fb.y - 16, '#ffcf6a', 86);
    shake(3);
    S.hitstop = Math.max(S.hitstop || 0, 0.035);   /* 점화 순간 짧은 히트스톱 */
    flash('rgba(245,166,35,.18)', 0.22);           /* 플래시 상한 0.22 유지 — 전면 흰 플래시 아님 */
  }
  function endFever(lost, expired) {  /* C(심층2): expired=자연 만료(정리 호출과 구분) */
    var wasOn = !!S.feverOn;
    S.feverOn = false; S.feverT = 0;
    document.body.classList.remove('fever');
    el.feverBadge.classList.remove('on', 'low');   /* E(4차) */
    el.feverBadge.textContent = feverBadgeText(null);
    /* E(6차): 자연 만료(금빛 가라앉음)와 오답·충돌 상실(붉은 흩어짐+알약)을 구분한다.
       종전엔 같은 연출이라 피버가 왜 꺼졌는지 — 시간인지 실수인지 — 알 수 없었다 */
    if (wasOn && S.parts) {
      var eb = proj(S.viewX || 0, 0, G.zSquad);
      var ex0 = (S.phase === 'boss' || S.phase === 'bossHit' || S.phase === 'bossIn') ? W / 2 : eb.x;
      if (lost) {
        burst(ex0, eb.y - 20, 14, '#ff9a7a', 0.7);
        ring(ex0, eb.y - 14, 'rgba(255,120,90,.85)', 56);
        if (S.floats) float(ex0, eb.y - 66, 'FEVER 종료 — 콤보 끊김', '#ffab8a', 16, 'feverEnd');
      } else {
        burst(ex0, eb.y - 20, 12, '#c9a86a', 0.55);
        ring(ex0, eb.y - 14, 'rgba(220,180,110,.8)', 52);
        /* C(심층2): 자연 만료는 종전엔 배지가 조용히 사라지고 공용 expire음만
           울려, 피버가 끝난 것인지·왜 꺼졌는지 알 수 없었다. 콤보는 살아
           있으므로(콤보 리셋은 항상 lost 경로) 다음 정답 재점화까지 알린다.
           스테이지 정리 호출(expired 없음)은 카드 화면에 띄우지 않는다 */
        if (expired && S.floats) float(ex0, eb.y - 66,
          S.combo >= 5 ? 'FEVER 시간 만료 — 다음 정답 재점화' : 'FEVER 시간 만료',
          '#ffd9a0', 15, 'feverEnd');
      }
    }
  }

  /* ---------------------------------------------------------------- boss */
  function startBoss() {
    var b = S.stage.boss;
    S.phase = 'bossIn';
    S.flowT = 1.1;  /* B(10x r4): 착지(appear 2.2/s=0.45초) 뒤 경고만 남던 0.9초를 줄인다 */
    S.boss = {
      hp: b.hp, maxHp: b.hp, name: b.name, intro: b.intro,
      questions: b.questions.slice(), left: shuffle(b.questions.slice()),
      cur: null, pending: 'next', hitT: 0, defeated: false, appear: 0,
      wear: 0
    };
    S.bossBolts = []; S.bossImpacts = []; S.volley = null; S.bossVolleyT = 0; S.bossVolleyIv = 0;
    S.zs.length = 0; S.barrels.length = 0; S.bullets.length = 0;
    S.traps.length = 0; S.rockets.length = 0;
    if (S.cages) S.cages.length = 0;
    if (S.defs) S.defs.length = 0;
    if (S.pods) S.pods.length = 0;
    if (S.pickupWarns) S.pickupWarns.length = 0;
    S.px = 0; S.viewX = 0; S.steerTo = null; steerVel = 0; steerKey = false;
    el.laneBar.classList.add('off');
    rescueFocusFrom(el.laneBar);  /* D(10x r5) */
    el.bossRow.classList.remove('on');
    el.bossTag.classList.add('on');
    el.bossShield.textContent = b.hp;
    /* B(심층2-3): 태그는 실제 보스 이름·최대 겹수를 말한다 — 종전엔 전 스테이지
       '모선 · 실드 N'이라 이름이 틀리고 몇 겹 중 몇 겹인지 알 수 없었다 */
    if (el.bossTagName) el.bossTagName.textContent = b.name.replace(/^보스 · |^최종 보스 · /, '');
    if (el.bossTagMax) el.bossTagMax.textContent = '/' + b.hp + '겹';
    if (el.bossTagOh) { el.bossTagOh.textContent = ''; el.bossTagOh.style.display = 'none'; }
    el.timerbar.classList.remove('on');
    hideFeed();
    /* B(10x r4): 등장 예고에 실드 겹수·문항당 제한시간을 함께 — 첫 식이
       뜨기 전에 무엇을 몇 초 안에 해야 하는지 준비할 수 있게 한다 */
    setPrompt('<span class="boss-q"><span class="lbl">보스 등장</span><b>' + b.name + '</b>' +
      '<span class="boss-in-info">실드 ' + b.hp + '겹 · 문항당 ' + bossTimeLimit() + '초 · 정답으로 1겹 파괴</span></span>');
    SFX.play('bossBreak');
    if (SFX.bgm) SFX.bgm('boss');
    shake(8);
  }

  function nextBossQuestion() {
    var b = S.boss;
    if (!b.left.length) b.left = shuffle(b.questions.slice());
    var q = b.left.pop();
    if (b.cur && q.q === b.cur.q.q && b.left.length) { b.left.unshift(q); q = b.left.pop(); }
    var opts = shuffle([{ v: q.a, ok: true }].concat(q.opts.map(function (o) { return { v: o.v, code: o.code, ok: false }; })));
    var bt = bossTimeLimit();
    b.cur = { q: q, opts: opts, t: bt, total: bt, attempted: false, locked: false, beepSec: 0, elim: [] }; /* B(심층2-3): 오답 제외 목록 */
    S.phase = 'boss';
    S.flowT = 0;
    el.timerbar.classList.add('on');
    el.bossRow.classList.add('on');
    el.laneBar.classList.add('off');
    rescueFocusFrom(el.laneBar);  /* D(10x r5) */
    hideFeed();
    el.bossBtns.forEach(function (btn, i) { paintBossBtn(btn, i, opts[i], false); });
    /* B(10x r4): 새 문항 진입 표시 — 버튼이 조용히 갈리면 이전 식을 풀던
       눈이 바뀐 것을 놓친다. 짧은 페이드/슬라이드만 다시 걸고(클릭은
       애니메이션 중에도 그대로 먹는다) 판정·시간은 건드리지 않는다 */
    el.bossRow.classList.remove('q-in'); void el.bossRow.offsetWidth; el.bossRow.classList.add('q-in');
    setPrompt(bossPromptHtml('방패의 식', q.q, bt));
    updateTimerUI();
  }

  /* E(6차): 과열 점화는 정답 파괴뿐 아니라 직접 사격 파괴로 절반 이하가 돼도
     켜진다 — 종전엔 사격으로 넘어서면 다음 정답까지 과열 표시가 없어
     인트로 안내('절반 이하로 줄면 과열')와 어긋났다 */
  function maybeOverheatOn(deferFx) {
    var b = S.boss;
    if (!b || b.overheatOn || S.stageIdx < 4) return;
    if (b.hp <= 0 || b.hp > Math.ceil(b.maxHp / 2)) return;
    b.overheatOn = true;
    b.overheat = b.overheat || 0;
    /* D(7차): 정답으로 점화될 때는 폭발·토스트를 일제 포격 착탄 순간으로
       미룬다(updateBossFx가 소비) — 미사일이 닿기도 전에 실드가 달아오르면
       타격 동기화가 어긋난다. 직접 사격 파괴 경로는 종전대로 즉시 */
    if (deferFx) { b._fxOverheatOn = true; return; }
    var sp = shieldPoint();
    burst(sp.x, sp.y, 26, '#ffb36b', 1.1);
    ring(sp.x, sp.y, '#ff9a5a', 84);
    toast('🔥 실드 과열 — 정답 3연속마다 1겹 추가 파괴', 2400);
  }

  function bossAnswer(i) {
    /* E(버그헌트): 일시정지·오답 카드 중에는 답을 받지 않는다 — 종전에는
       오버레이 뒤 버튼/디버그 경로로 타이머가 멈춘 채 정답 처리가 됐다 */
    if (!S || S.phase !== 'boss' || paused || wrongHold) return;
    var b = S.boss, cur = b.cur;
    if (!cur || cur.locked) return;
    if (cur.elim && cur.elim.indexOf(i) >= 0) return; /* B(심층2-3): 제외된 오답은 키보드(1~4)로도 다시 고를 수 없다 */
    var o = cur.opts[i];
    if (!o) return;
    var ok = !!o.ok;
    var row = S.stat.rows[S.mode === 'campaign' ? S.stageIdx : 0];
    var first = !cur.attempted;
    if (first) { cur.attempted = true; S.stat.total++; row.total++; }

    if (ok) {
      if (first) { S.stat.firstTry++; row.firstTry++; }
      cur.locked = true;
      /* E(버그헌트): 전이를 먼저 확정 — 연출 도중 예외가 나도 locked인 채
         'boss'에 갇혀 시간 초과까지 소프트록되지 않는다(flowT는 아래서 확정) */
      S.phase = 'bossHit'; S.flowT = 0.5;
      /* D(7차): 획득 점수를 한 번만 계산해 float 표시와 일치시킨다
         (종전엔 피버 2배가 float에 반영되지 않았다) */
      var gained = Math.round((240 + 160 * (cur.t / cur.total)) * (S.feverOn ? 1.5 : 1));
      S.score += gained;
      S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
      if (S.combo >= 5 && !S.feverOn) startFever();
      /* C(심층2): 보스 정답도 게이트와 같은 콤보 팝·소리 — 종전엔 칩 숫자만
         바뀌어 피버가 왜 켜졌는지(3연속) 보스전에서는 연결이 안 보였다.
         2연속은 게이트의 성공 피드('2연속')에 대응하는 예고로 함께 띄운다 */
      if (S.combo >= 2) { comboPop('COMBO ×' + S.combo); SFX.play('combo', { n: Math.min(9, S.combo) }); }
      S.boss.hp--;
      b.wear = 0;
      /* C: ⑤ 결전 — 최종 보스 실드 절반 이하 과열. 정답 3연속마다 1겹 추가 파괴.
         제한시간·오답 피해는 그대로라 문항 판단 자체는 바뀌지 않는다. */
      maybeOverheatOn(true);
      if (b.overheatOn && S.boss.hp > 0) {
        b.overheat = (b.overheat || 0) + 1;
        if (b.overheat >= 3) {
          b.overheat = 0;
          S.boss.hp--;
          S.score += 150;
          /* E(6차): 폭발 연출·소리는 일제 포격 착탄에 맞춘다 — 종전엔
             미사일이 닿기도 전에 실드가 터져 타격 동기화가 어긋났다.
             HP·점수 확정 시점은 종전 그대로다(updateBossFx가 소비) */
          b._fxOverheatBoom = true;
        }
      }
      b.pending = S.boss.hp <= 0 ? 'die' : 'next';
      b.hitT = 0;
      S.phase = 'bossHit';
      S.flowT = S.boss.hp <= 0 ? 1.5 : 0.5;
      bossVolley();
      /* D(7차): 착탄음만이 아니라 폭발·흔들림·점수 float·실드 숫자 감소까지
         전부 첫 미사일이 실제로 닿는 순간(updateBossFx의 impactAt)에 맞춘다.
         종전엔 정답 즉시 실드가 터지고 숫자가 줄은 뒤 0.34초 뒤 착탄음과
         2차 폭발이 또 와서 이중 타격으로 느껴졌다. 정답 순간의 피드백은
         버튼 good 표시·발사음·레이저가 맡고, HP·점수 확정 시점은 종전 그대로다 */
      if (S.volley) {
        S.volley.sfx = S.boss.hp <= 0 ? 'bossBreak' : 'bossHit';
        S.volley.impact = { died: S.boss.hp <= 0, gained: gained };
      }
      el.bossBtns[i].className = 'good';
      el.bossBtns.forEach(function (btn) { btn.disabled = true; });
      if (S.boss.hp <= 0) { el.bossRow.classList.remove('on'); rescueFocusFrom(el.bossRow); el.timerbar.classList.remove('on'); }  /* D(10x r5) */
      if (!S.volley) {  /* 볼리 연출이 없을 때만 즉시 (방어 경로) */
        SFX.play('bossHit'); if (S.boss.hp <= 0) SFX.play('bossBreak');
        el.bossShield.textContent = Math.max(0, S.boss.hp);
        var sp = shieldPoint();
        burst(sp.x, sp.y, S.boss.hp <= 0 ? 46 : 22, '#ffd98a', 1.3);
        ring(sp.x, sp.y, '#ffe6a8', S.boss.hp <= 0 ? 90 : 40);
        float(sp.x, sp.y - 10, '+' + gained, '#ffe6a8', 18);
        shake(S.boss.hp <= 0 ? 18 : 6);
        flash('rgba(255,230,160,.14)', 0.35);
        if (b._fxOverheatOn) { b._fxOverheatOn = false; burst(sp.x, sp.y, 26, '#ffb36b', 1.1); ring(sp.x, sp.y, '#ff9a5a', 84); toast('🔥 실드 과열 — 정답 3연속마다 1겹 추가 파괴', 2400); }
      }
      syncHUD();
    } else {
      cur.locked = true;
      cur.wrongN = (cur.wrongN || 0) + 1;
      var bossReveal = cur.wrongN >= 2;  /* 첫 오답 힌트만, 두 번째부터 공개 */
      S.phase = 'bossHit'; S.flowT = bossReveal ? 4.8 : 3.2;
      breakCombo();  /* C(심층2): 보스 오답 상실 */
      var code = o.code || 'order-mixed';
      S.stat.misses[code] = (S.stat.misses[code] || 0) + 1;
      /* B(2회차): 반격 손실은 게이트 접촉과 같은 피해 알약으로 실제 감소량을
         보여 준다 — 종전엔 하단 배지 숫자만 조용히 줄었다. 바닥(1명)에 걸려
         덜 줄거나 안 줄면 그만큼만/생략해 거짓 숫자를 띄우지 않는다.
         피해 알약이 경쟁 표시 수명을 줄이므로 과열 끊김 알약보다 먼저 띄운다 */
      var prevSquadW = S.squad;
      S.squad = Math.max(1, Math.round((S.squad - 2) * 10) / 10);
      var lossW = Math.round((prevSquadW - S.squad) * 10) / 10;
      S.hurtFxT = 0.38; S.hurtFxDir = 0;  /* B(2회차): 분대 피격 글로우 (표시 전용) */
      if (lossW > 0) { var wcp = proj(0, 0, 520); float(wcp.x, wcp.y - 54, '반격 −' + D.disp(lossW), '#ffc2cd', 24, 'dmg'); }
      if (b.overheat > 0) { var osp2 = shieldPoint(); float(osp2.x, osp2.y + 54, '과열 연속 끊김', '#ffab8a', 15, 'overheatCut'); }  /* E(6차): 핍이 조용히 비지 않게 */
      b.overheat = 0;                              /* C: 과열은 정답 연속일 때만 쌓인다 */
      b.pending = 'stay';
      b.hitT = 0;
      S.phase = 'bossHit';
      S.flowT = bossReveal ? 4.8 : 3.2;
      b.stayTotal = S.flowT;  /* B(10x r4): 조기 재도전 허용 시점 계산용 */
      /* B(심층2-3): 고른 오답은 재도전에서도 제외 상태로 남기고(종전엔 버튼이
         전부 되살아나 같은 오답을 또 눌러 반격을 반복해서 맞을 수 있었다),
         설명 배너가 알려 주는 정답이 어느 버튼인지도 함께 연결해 보여 준다 */
      if (cur.elim && cur.elim.indexOf(i) < 0) cur.elim.push(i);
      el.bossBtns[i].className = 'bad';
      el.bossBtns.forEach(function (btn, bi) {
        btn.disabled = true;
        if (bossReveal && cur.opts[bi].ok) {
          btn.className = 'reveal';
          btn.setAttribute('aria-label', '선택지 ' + (bi + 1) + ': ' + fmtOpt(cur.opts[bi].v) + ' (정답)');
        }
      });
      /* C(심층1): 반격은 예고(눈 글로우·조준선 0.25초) 뒤에 꽂힌다 —
         흔들림·플래시·파편·피격음은 빔이 닿는 순간(updateBossFx)으로 미뤄
         '맞았다'는 감각과 빔 착탄이 같은 프레임에 온다. 병력 손실·시간은 종전 그대로 */
      SFX.play('miss');
      showBossFeed(code, cur.q, o.v, !bossReveal);
      syncHUD();
    }
  }

  function afterBossHit() {
    var b = S.boss;
    if (b.pending === 'die') {
      S.phase = 'bossDown';
      S.flowT = 1.7;
      /* 격파 연출 — 보스 몸통에서 연쇄 폭발이 터지며 무너진다 */
      var gm2 = bossGeom();
      for (var bi = 0; bi < 3; bi++) {
        var ex = gm2.cx + rnd(-gm2.bossW * 0.34, gm2.bossW * 0.34);
        var ey = gm2.by0 + gm2.bossH * rnd(0.30, 0.72);
        burst(ex, ey, 34, bi % 2 ? '#ffd08a' : '#ff9fd0', 1.5);
        ring(ex, ey, '#ffdfae', 70 + bi * 26);
      }
      burst(gm2.cx, gm2.by0 + gm2.bossH * 0.5, 46, '#fff4d4', 1.7);
      ring(gm2.cx, gm2.by0 + gm2.bossH * 0.5, '#ffe6a8', 150);
      bigPop('실드 전개 붕괴!', '#ffe6a8', gm2.cx, gm2.by0 + gm2.bossH * 0.52);
      shake(22); flash('rgba(255,232,190,.26)', 0.9);
      el.bossRow.classList.remove('on');
      rescueFocusFrom(el.bossRow);  /* D(10x r5) */
      el.timerbar.classList.remove('on');
      /* B(2회차): 격파 프롬프트는 파괴·착탄 순간(2-a/2-b)에 이미 띄웠다 —
         여기서 같은 문구를 다시 넣으면 aria-live가 두 번 읽는다 */
      SFX.play('bossWin');
      return;
    }
    if (b.pending === 'stay') {
      b.cur.locked = false;
      b.cur.t = b.cur.total;
      b.cur.beepSec = 0;
      S.phase = 'boss';
      hideFeed();
      /* B(2회차): 설명 배너가 닫히고 버튼이 다시 켜지는 재시도 시작을
         라벨로 알린다 — 종전엔 타이머만 조용히 가득 차서 시작을 놓치기 쉬웠다 */
      setPrompt(bossPromptHtml('다시 도전', b.cur.q.q, b.cur.total));
      el.bossBtns.forEach(function (btn, i) {
        paintBossBtn(btn, i, b.cur.opts[i], !!(b.cur.elim && b.cur.elim.indexOf(i) >= 0));
      });
      updateTimerUI();
      return;
    }
    nextBossQuestion();
  }

  function shieldPoint() {
    var gm = bossGeom();
    return { x: gm.cx, y: gm.cy };
  }

  /* 모선·실드 기하 — 그리기와 피격 판정이 같은 값을 쓴다 */
  function bossGeom() {
    var art = global.Unit2Art && global.Unit2Art.get();
    var bossW = Math.min(W * 0.92, H * 0.52);
    var bossH = bossW * (art ? art.boss.h / art.boss.w : 0.949);
    var by0 = H * 0.055 + (1 - (S.boss ? S.boss.appear : 1)) * bossH * 0.85;
    var shW = bossW * 0.47, shH = shW * 0.36;
    return {
      bossW: bossW, bossH: bossH, by0: by0,
      shW: shW, shH: shH, shX: W / 2 - shW / 2, shY: by0 + bossH * 0.70,
      cx: W / 2, cy: by0 + bossH * 0.65 + bossW * 0.56 * 0.33 * 0.5
    };
  }

  /* ══════════ 보스전 — 직접 사격으로 실드를 깎고, 정답은 일제 포격 ══════════
     · 분대는 보스전에서도 쉬지 않고 쏜다 → 실드 위에 탄착 섬광이 계속 틴다
     · 실드 체력바는 직접 사격만으로도 천천히 줄어든다 (1겹 ≈ 17~20초)
     · 4지선다 정답 → 분대 전원 레이저 + 미사일 일제 포격으로 1겹을 통째로 파괴 */
  /* E(타격 동기화): 보스전 직접 사격도 일제사격 — 같은 박자에 발사하고
     볼트 비행시간 고정으로 전탄 동시 착탄. 발사음은 박자에 한 번,
     착탄음(bossChip)은 착탄 순간에 한 번. beatDt는 히트스톱 중에도 흐른다 */
  var BOSS_BOLT_LIFE = 0.14;
  function updateBossFire(d, beatDt) {
    var b = S.boss;
    if (!b || b.hp <= 0) return;
    var vis = squadVisual(S.squad);
    var n = vis.streams;
    var iv = fireInterval(vis) * 1.3;
    if (S.bossVolleyIv && iv !== S.bossVolleyIv) S.bossVolleyT *= iv / S.bossVolleyIv;
    S.bossVolleyIv = iv;
    S.bossVolleyT -= (beatDt === undefined ? d : beatDt);
    var volleys = 0;
    if (S.bossVolleyT <= 0) {
      var base = proj(0, 0, G.zSquad);
      var units = squadLayout(vis, base.x, base.y);
      var gm = bossGeom();
      while (S.bossVolleyT <= 0 && volleys < 2) {
        var age = -S.bossVolleyT;
        for (var i = 0; i < n; i++) {
          if (S.bossBolts.length >= 64) continue;  /* B(탑로드): 보스전 탄 상한 */
          var u = units[i % units.length];
          S.bossBolts.push({
            x0: u.x + (i % 2 ? 1 : -1) * u.w * 0.18,
            y0: u.y - u.h * 0.62,
            x1: gm.cx + rnd(-gm.shW * 0.42, gm.shW * 0.42),
            y1: gm.shY + rnd(gm.shH * 0.15, gm.shH * 0.95),
            t: age, life: BOSS_BOLT_LIFE, col: vis.bolt
          });
          if (S.muzzles.length < MUZZLE_MAX) S.muzzles.push({ x: u.x + (i % 2 ? 1 : -1) * u.w * 0.18, y: u.y - u.h * 0.62, s: 1.15, k: clamp(6.5 / n, 0.55, 1), rot: (i % 2) * 0.785, life: 0.07, max: 0.07 });  /* B6: 줄기 수만큼 섬광을 눌러 흰 벽 방지 */
        }
        S.bossVolleyT += iv;
        volleys++;
      }
      if (S.bossVolleyT <= 0) S.bossVolleyT = iv;
      S.muzzle = 0.1;
      SFX.play('shot', { n: n * volleys, hot: S.feverOn ? 2 : (S.rapidT > 0 ? 1 : 0) });
    }
    var rate = (0.050 + vis.tier * 0.009) * (S.feverOn ? 1.6 : 1);
    b.wear = (b.wear || 0) + d * rate;
    if (b.wear >= 1) breakBossLayerByFire();
  }

  function breakBossLayerByFire() {
    var b = S.boss;
    if (!b || b.hp <= 0) return;
    var sp = shieldPoint();
    b.wear = 0;
    b.hp--;
    b.hitT = 0.55;
    S.score += 120;
    el.bossShield.textContent = Math.max(0, b.hp);
    SFX.play('bossBreak');
    burst(sp.x, sp.y, 34, '#ffd7a4', 1.3);
    ring(sp.x, sp.y, '#ffe6a8', 86);
    bigPop('실드 1겹 파괴!', '#ffe6a8', sp.x, sp.y - 10);
    shake(12); flash('rgba(255,220,160,.14)', 0.3);
    maybeOverheatOn();  /* E(6차): 사격 파괴로 절반 이하가 돼도 과열 점화 */
    syncHUD();
    if (b.hp <= 0) {
      b.pending = 'die';
      if (b.cur) b.cur.locked = true;
      S.phase = 'bossHit';
      S.flowT = 1.6;
      el.bossRow.classList.remove('on');
      rescueFocusFrom(el.bossRow);  /* D(10x r5) */
      el.timerbar.classList.remove('on');
      S.score += 400;
    }
  }

  function bossVolley() {
    var vis = squadVisual(S.squad);
    var base = proj(0, 0, G.zSquad);
    var units = squadLayout(vis, base.x, base.y);
    var sp = shieldPoint();
    var gm = bossGeom();
    var beams = units.map(function (u, i) {
      return {
        x0: u.x, y0: u.y - u.h * 0.62,
        x1: sp.x + rnd(-gm.shW * 0.34, gm.shW * 0.34),
        y1: sp.y + rnd(-gm.shH * 0.25, gm.shH * 0.65),
        /* D(7차): 빔 머리 도착(d+0.16)이 착탄 시점 부근에 모이게 시차 압축 —
           종전엔 마지막 빔이 0.48초에 닿아 착탄음보다 한참 늦었다 */
        d: i * Math.min(0.016, 0.20 / Math.max(1, units.length))
      };
    });
    /* B(탑로드): 미사일도 병력에 비례해 3→6발 (피해 수치는 종전대로 실드 1겹) */
    var missiles = [];
    var mCnt = clamp(3 + Math.floor(vis.count / 8), 3, 6);
    for (var m = 0; m < mCnt; m++) {
      var mo = m - (mCnt - 1) / 2;
      missiles.push({
        x0: base.x + mo * 26, y0: base.y - 26,
        x1: sp.x + mo * 16, y1: sp.y + 6,
        /* D(7차): 도착 0.31~0.45초 — 종전 마지막 미사일(0.695초)은 다음
           문항이 뜬 뒤에야 닿거나 다음 볼리에 덮여 사라졌다 */
        d: 0.03 + m * 0.028, flight: 0.28, bend: mo * 110
      });
    }
    S.volley = { t: 0, life: 0.58, beams: beams, missiles: missiles, spot: sp,
      impactAt: missiles[0].d + missiles[0].flight };  /* D(7차): 첫 미사일 착탄 = 주 타격 시점 */
    shake(9);
    flash('rgba(160,240,255,.12)', 0.3);
    SFX.play('bossVolley');
  }

  function updateBossFx(d) {
    var i, b = S.boss;
    if (!b) return;
    /* E: 연출 전용 상태(_fx*) — 보스 HP·시간·피해 수치와 분리해 전이만 감지한다.
       bossAnswer/afterBossHit 등 다른 영역 함수를 건드리지 않고 타격감을 얹기 위함. */
    if (b._fxHitT > 0) b._fxHitT = Math.max(0, b._fxHitT - d);
    /* C(심층1): 반격 스트라이크 — 예고 구간(0.65→0.40)이 끝나 빔이 꽂히는
       프레임에 파편·링·흔들림·플래시·피격음을 한 번에 낸다 */
    var hurtPrev = b._fxHurtT || 0;
    if (b._fxHurtT > 0) b._fxHurtT = Math.max(0, b._fxHurtT - d);
    if (hurtPrev > 0.40 && b._fxHurtT <= 0.40 && !b._fxHurtStruck) {
      b._fxHurtStruck = true;
      var hcp = proj(0, 0, 520);
      burst(hcp.x, hcp.y - 20, 24, '#ff8fa3', 1.1);
      ring(hcp.x, hcp.y - 18, '#ff8fa3', 64);
      shake(13, 0, 1); flash('rgba(255,70,90,.2)', 0.6);
      SFX.play('hurt');
    }
    if (b._fxLandT > 0) b._fxLandT = Math.max(0, b._fxLandT - d);

    /* D(7차): _fxHp는 '화면에 보이는 실드 겹 수'다. 정답 파괴는 일제 포격
       착탄까지 표시를 유지해 숫자·체력바·격파 몸통 전환이 폭발과 같은
       순간에 일어나고, 직접 사격 파괴(breakBossLayerByFire가 이미 폭발을
       냈다)는 히트스톱·스파크만 얹어 이중 폭발을 없앤다 */
    if (b._fxHp === undefined) b._fxHp = b.hp;
    if (b.hp < b._fxHp && !(S.volley && S.volley.impact)) {
      var died = b.hp <= 0;
      var sp0 = shieldPoint();
      b._fxHitT = died ? 0.7 : 0.45;
      S.hitstop = Math.max(S.hitstop || 0, died ? 0.08 : 0.04);
      sparks(sp0.x, sp0.y, died ? 30 : 18, died ? '#ffe6a8' : '#bdf3ff', died ? 1.25 : 0.95);
      b._fxHp = b.hp;
      /* B(2회차): 격파 문구는 실드가 깨지는 이 순간에 — 종전엔 폭발 뒤에도
         프롬프트에 옛 식이 1.5초쯤 남아 있다가 bossDown에야 바뀌었다 */
      if (died) setPrompt('<span class="boss-q"><span class="lbl">방패 파괴</span><b>' + b.name + ' 격파!</b></span>');
    } else if (b.hp > b._fxHp) b._fxHp = b.hp;

    /* 오답 반격 — 예고 글로우/빔 타이머 시작 (drawBossScene이 그린다) */
    if (S.phase === 'bossHit' && b.pending === 'stay' && b._fxPhase !== 'bossHit') { b._fxHurtT = 0.65; b._fxHurtStruck = false; }

    /* 등장 착지 — appear가 끝나면 충격 링 + 먼지 + 짧은 히트스톱 */
    if (S.phase === 'bossIn' && !b._fxLanded && b.appear >= 0.99) {
      b._fxLanded = true; b._fxLandT = 0.45;
      var gmL = bossGeom();
      ring(gmL.cx, gmL.by0 + gmL.bossH * 0.98, '#c99aff', Math.min(150, gmL.bossW * 0.42));
      burst(gmL.cx, gmL.by0 + gmL.bossH * 0.96, 20, '#b79aff', 0.9);
      shake(10);
      S.hitstop = Math.max(S.hitstop || 0, 0.03);
    }

    /* 격파 연쇄 폭발 — bossDown 동안 몸통 곳곳에서 2차 폭발이 이어진다 */
    if (S.phase === 'bossDown') {
      b._fxDownT = (b._fxDownT || 0) + d;
      b._fxBoomT = (b._fxBoomT === undefined ? 0.24 : b._fxBoomT) - d;
      if (b._fxDownT < 1.45 && b._fxBoomT <= 0) {  /* E(6차): 연쇄 폭발도 가라앉는 몸통을 끝까지 따라간다 */
        b._fxBoomT = 0.27;
        var bwD = Math.min(W * 0.92, H * 0.52), bhD = bwD * 0.949;
        var exD = W / 2 + rnd(-bwD * 0.36, bwD * 0.36);
        var eyD = H * 0.055 + bhD * rnd(0.28, 0.78) + (1 - clamp(b.appear, 0, 1)) * bhD * 0.25;
        burst(exD, eyD, 26, Math.random() < 0.5 ? '#ffd08a' : '#ff9fd0', 1.35);
        sparks(exD, eyD, 14, '#ffe6a8', 1.1);
        ring(exD, eyD, '#ffdfae', 64);
        shake(Math.max(6, 14 - b._fxDownT * 7));
      }
    }
    /* E(6차): 볼리가 착탄 전에 사라진 경우에도 과열 폭발 연출이 유실되지 않게 */
    if (b._fxOverheatBoom && !S.volley && S.phase !== 'bossHit') {
      b._fxOverheatBoom = false;
      var osp4 = shieldPoint();
      burst(osp4.x, osp4.y, 34, '#ffb36b', 1.35);
      ring(osp4.x, osp4.y, '#ff9a5a', 92);
      SFX.play('boom');
    }
    b._fxPhase = S.phase;

    var landed = 0;
    for (i = S.bossBolts.length - 1; i >= 0; i--) {
      var bo = S.bossBolts[i];
      bo.t += d;
      if (bo.t < bo.life) continue;
      landed++;
      S.bossBolts.splice(i, 1);
      /* E: 피버 중 탄착 섬광이 더 크고 오래 남는다 (피해 수치는 불변) */
      S.bossImpacts.push({ x: bo.x1, y: bo.y1, t: 0, life: S.feverOn ? 0.32 : 0.26, r: S.feverOn ? rnd(9, 20) : rnd(7, 16) });
      if (S.bossImpacts.length > 40) S.bossImpacts.shift();
      /* E: 탄착점에서 튀는 불똥 파편 — 확률·상한으로 파티클 폭주 방지 */
      if (S.parts.length < 230 && Math.random() < (S.feverOn ? 0.5 : 0.32)) {
        var pl = rnd(0.16, 0.32);
        S.parts.push({ x: bo.x1, y: bo.y1, vx: rnd(-110, 110), vy: rnd(10, 150),
          life: pl, max: pl, size: rnd(1.2, 2.4),
          col: S.feverOn ? '#ffd76a' : '#ffd9a0', spark: true });
      }
    }
    /* E(타격 동기화): 착탄음은 볼트가 실제로 닿은 프레임에 한 번만 —
       전탄 동시 착탄이라 박자마다 틱 하나가 정확히 맞물린다(기존엔 무음) */
    if (landed > 0) SFX.play('bossChip', { n: landed });
    for (i = S.bossImpacts.length - 1; i >= 0; i--) {
      var im = S.bossImpacts[i];
      im.t += d;
      if (im.t >= im.life) S.bossImpacts.splice(i, 1);
    }
    if (S.volley) {
      var vPrev = S.volley.t;
      S.volley.t += d;
      var impactAt = S.volley.impactAt || 0.34;
      /* D(7차): 첫 미사일 착탄 순간에 착탄음·히트스톱·폭발·흔들림·점수
         float·실드 숫자 감소를 한 번에 — 정답 순간과 분리된 단일 타격 */
      if (vPrev < impactAt && S.volley.t >= impactAt && S.volley.spot) {
        if (S.volley.sfx) { SFX.play(S.volley.sfx); S.volley.sfx = null; }
        var imp = S.volley.impact; S.volley.impact = null;
        var impDied = imp ? imp.died : b.hp <= 0;
        S.hitstop = Math.max(S.hitstop || 0, impDied ? 0.08 : 0.045);
        b._fxHitT = impDied ? 0.7 : 0.45;
        b._fxHp = b.hp;  /* 표시 겹 수·체력바가 폭발과 같은 프레임에 줄어든다 */
        el.bossShield.textContent = Math.max(0, b.hp);
        sparks(S.volley.spot.x, S.volley.spot.y, impDied ? 30 : 18, impDied ? '#ffe6a8' : '#c8f6ff', impDied ? 1.25 : 1.05);
        burst(S.volley.spot.x, S.volley.spot.y, impDied ? 46 : 22, '#ffd98a', 1.3);
        ring(S.volley.spot.x, S.volley.spot.y, '#ffe6a8', impDied ? 120 : 72);
        shake(impDied ? 18 : 8);
        flash('rgba(255,230,160,.14)', 0.35);
        if (imp) float(S.volley.spot.x, S.volley.spot.y - 10, '+' + imp.gained, '#ffe6a8', 18);
        /* B(2회차): 격파 문구도 착탄과 같은 프레임에 (2-a와 같은 문구) */
        if (impDied) setPrompt('<span class="boss-q"><span class="lbl">방패 파괴</span><b>' + b.name + ' 격파!</b></span>');
        if (b._fxOverheatOn) {
          b._fxOverheatOn = false;
          burst(S.volley.spot.x, S.volley.spot.y, 26, '#ffb36b', 1.1);
          ring(S.volley.spot.x, S.volley.spot.y, '#ff9a5a', 84);
          toast('🔥 실드 과열 — 정답 3연속마다 1겹 추가 파괴', 2400);
        }
        /* E(6차): 과열 폭발은 착탄 순간에 — 주황 폭발이 청록 착탄 위에 겹쳐 보인다 */
        if (b._fxOverheatBoom) {
          b._fxOverheatBoom = false;
          burst(S.volley.spot.x, S.volley.spot.y, 34, '#ffb36b', 1.35);
          ring(S.volley.spot.x, S.volley.spot.y, '#ff9a5a', 92);
          bigPop('과열 폭발! 실드 추가 파괴', '#ffca9e', S.volley.spot.x, S.volley.spot.y - 34);
          SFX.play('boom');
          shake(10);
        }
      }
      /* D(7차): 뒤이어 닿는 미사일마다 착탄 지점에 작은 팝 — 전탄이 한
         순간에 뭉개지지 않고 따다닥 박히는 리듬이 보인다 (소리는 주
         착탄음·직접 사격 틱과 겹치지 않게 시각만) */
      for (var vm = 1; vm < S.volley.missiles.length; vm++) {
        var msx = S.volley.missiles[vm];
        var arr = msx.d + (msx.flight || 0.3);
        if (vPrev < arr && S.volley.t >= arr) {
          sparks(msx.x1, msx.y1, 5, '#ffd9a0', 0.8);
          S.bossImpacts.push({ x: msx.x1, y: msx.y1, t: 0, life: 0.24, r: rnd(10, 16) });
          if (S.bossImpacts.length > 40) S.bossImpacts.shift();
        }
      }
      if (S.volley.t >= S.volley.life) S.volley = null;
    }
  }

  function qBez(k, x0, cx2, x1, y0, cy2, y1) {
    var u = 1 - k;
    return {
      x: u * u * x0 + 2 * u * k * cx2 + k * k * x1,
      y: u * u * y0 + 2 * u * k * cy2 + k * k * y1
    };
  }

  /* 직접 사격 탄도 — 분대 총구에서 실드까지 */
  function drawBossBolts() {
    if (!S.bossBolts.length) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < S.bossBolts.length; i++) {
      var b = S.bossBolts[i];
      var k = clamp(b.t / b.life, 0, 1);
      var hx = lerp(b.x0, b.x1, k), hy = lerp(b.y0, b.y1, k);
      var tx = lerp(b.x0, b.x1, Math.max(0, k - 0.42)), ty = lerp(b.y0, b.y1, Math.max(0, k - 0.42));
      var rgb = BOLT_RGB[b.col] || '125,246,255';
      /* 부드러운 발광 꼬리 */
      ctx.strokeStyle = 'rgba(' + rgb + ',.26)';
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.strokeStyle = 'rgba(' + rgb + ',.85)';
      ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.95)';
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
      glowOrb(hx, hy, 7, '255,255,255', 0.55);
    }
    ctx.restore();
  }

  function drawBossImpacts() {
    if (!S.bossImpacts.length) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < S.bossImpacts.length; i++) {
      var im = S.bossImpacts[i];
      var k = im.t / im.life;
      ctx.globalAlpha = clamp(1 - k, 0, 1) * 0.9;
      glowOrb(im.x, im.y, im.r * (0.5 + k * 1.2), '255,214,150', 0.5);
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.beginPath(); ctx.arc(im.x, im.y, Math.max(1, im.r * 0.26 * (1 - k)), 0, 6.2832); ctx.fill();
      /* 튀는 불똥 */
      for (var s = 0; s < 3; s++) {
        var ang = s * 2.1 + i * 0.7;
        var d2 = im.r * (0.4 + k * 1.4);
        ctx.fillStyle = 'rgba(255,190,120,' + (0.7 * (1 - k)).toFixed(3) + ')';
        ctx.fillRect(im.x + Math.cos(ang) * d2, im.y + Math.sin(ang) * d2, 2, 2);
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawBossVolley() {
    var v = S.volley;
    if (!v) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    /* 일제 레이저 */
    for (var i = 0; i < v.beams.length; i++) {
      var b = v.beams[i];
      var kk = clamp((v.t - b.d) / 0.16, 0, 1);
      if (kk <= 0) continue;
      var a = clamp((v.life - v.t) / 0.42, 0, 1);
      var hx = lerp(b.x0, b.x1, kk), hy = lerp(b.y0, b.y1, kk);
      ctx.strokeStyle = 'rgba(120,220,255,' + (0.22 * a).toFixed(3) + ')';
      ctx.lineWidth = 22 * (0.8 + Math.random() * 0.4);
      ctx.beginPath(); ctx.moveTo(b.x0, b.y0); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.strokeStyle = 'rgba(150,240,255,' + (0.55 * a).toFixed(3) + ')';
      ctx.lineWidth = 8 * (0.7 + Math.random() * 0.6);
      ctx.beginPath(); ctx.moveTo(b.x0, b.y0); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.95 * a).toFixed(3) + ')';
      ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(b.x0, b.y0); ctx.lineTo(hx, hy); ctx.stroke();
      glowOrb(hx, hy, 14, '200,250,255', 0.6 * a);
    }
    /* 미사일 — 곡선 궤적 + 화염 꼬리 */
    for (var m = 0; m < v.missiles.length; m++) {
      var ms = v.missiles[m];
      var k = clamp((v.t - ms.d) / (ms.flight || 0.3), 0, 1);
      if (k <= 0) continue;
      /* D(7차): 착탄 뒤 꼬리가 실드에 붙은 채 남지 않게 0.12초에 걸쳐 지운다 */
      var mFade = clamp(1 - Math.max(0, v.t - (ms.d + (ms.flight || 0.3))) / 0.12, 0, 1);
      if (mFade <= 0) continue;
      var cx2 = (ms.x0 + ms.x1) / 2 + ms.bend, cy2 = (ms.y0 + ms.y1) / 2 - 40;
      var head = qBez(k, ms.x0, cx2, ms.x1, ms.y0, cy2, ms.y1);
      for (var s = 0; s < 9; s++) {
        var kA = clamp(k - s * 0.035, 0, 1), kB = clamp(k - (s + 1) * 0.035, 0, 1);
        if (kB <= 0) continue;
        var pA = qBez(kA, ms.x0, cx2, ms.x1, ms.y0, cy2, ms.y1);
        var pB = qBez(kB, ms.x0, cx2, ms.x1, ms.y0, cy2, ms.y1);
        ctx.strokeStyle = 'rgba(255,' + (200 - s * 12) + ',120,' + ((0.55 - s * 0.05) * mFade).toFixed(3) + ')';
        ctx.lineWidth = Math.max(1.4, 6 - s * 0.5);
        ctx.beginPath(); ctx.moveTo(pB.x, pB.y); ctx.lineTo(pA.x, pA.y); ctx.stroke();
      }
      /* D(7차): 머리 글로우는 미사일 머리(head)에 — 종전엔 빔 루프의 마지막
         끝점(hx,hy)을 써서 글로우가 실드에 붙고 미사일 머리는 비어 있었다 */
      glowOrb(head.x, head.y, 16, '255,190,120', 0.6 * mFade);
      ctx.fillStyle = 'rgba(255,246,220,' + mFade.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(head.x, head.y, 3, 0, 6.2832); ctx.fill();
    }
    ctx.restore();
  }

  /* -------------------------------------------------------------- end run */
  function stageClear() {
    /* E(버그헌트): 클리어 보너스·저장은 한 번만 — 종전에는 화면 전환 전에
       예외가 나면 bossDown 흐름이 매 프레임 재호출해 +500이 계속 쌓였다 */
    if (!S || S._stageCleared) return;
    S._stageCleared = true;
    S.phase = 'done';
    var st = S.stage;
    /* E(6차): 클리어 카드로 넘어갈 때 피버·보스 HUD 잔상을 정리한다 — 종전엔
       body.fever 금빛 테두리가 클리어 화면까지 남아 다음 스테이지 진입에야 꺼졌다 */
    endFever();
    el.bossTag.classList.remove('on');
    el.bossRow.classList.remove('on');
    el.timerbar.classList.remove('on');
    S.score += 500;
    /* 먼저 저장소와 동기화한다 — 다른 탭에서 기록을 지웠다면 그 삭제를 먼저 반영한 뒤
       이번 스테이지 결과를 올려야 방금 딴 진행이 옛 기록과 뒤엉키거나 사라지지 않는다 */
    saveNow();
    var lvk = curKey();
    save.stageLv[lvk] = Math.max(save.stageLv[lvk] || 0, Math.min(stagesOf().length - 1, S.stageIdx + 1));
    if (S.stageIdx >= stagesOf().length - 1) { save.clearedLv[lvk] = true; save.stageLv[lvk] = stagesOf().length - 1; S.finishedAll = true; }
    /* D(심층3): 클리어 화면에서 창을 닫아도 오개념이 남고,
       이어하기가 다음 스테이지·누적 점수에서 이어진다 */
    flushMisses();
    if (!S.finishedAll) snapshotRun(Math.min(stagesOf().length - 1, S.stageIdx + 1));
    saveNow();
    SFX.play('clear');
    if (S.stageIdx >= stagesOf().length - 1) { endRun('campaign'); return; }

    el.clearBadge.textContent = st.badge;
    el.clearTitle.textContent = st.name + ' 클리어';
    el.clearConc.innerHTML = st.recap;
    var srow = S.stat.rows[S.stageIdx] || { firstTry: 0, total: 0 };
    var sacc = srow.total ? srow.firstTry / srow.total : 0;
    /* A(심층2): 정답률 행은 n/total과 중복이라 %를 그 행에 합치고, 최대 콤보는
       누적값임을 라벨에 드러낸다(이번 스테이지 값으로 오해하던 문제). */
    el.clearRows.innerHTML =
      '<div><span>누적 점수</span><b>' + S.score.toLocaleString() + '</b></div>' +
      '<div><span>이번 스테이지 정답</span><b>' + srow.firstTry + '<em>/' + srow.total + ' · ' + Math.round(sacc * 100) + '%</em></b></div>' +
      '<div><span>클리어 보너스</span><b>+500</b></div>' +  /* E(6차): 누적 점수에 섞여 있던 +500을 드러낸다 */
      '<div><span>누적 최대 콤보</span><b>' + S.maxCombo + '</b></div>';
    /* A(심층2): 이번 스테이지 오개념 요약 — 종전 클리어 화면은 점수뿐이라
       무엇을 틀렸는지 최종 리포트까지 가야 알 수 있었다. enterStage 기준점과의 차이만 센다. */
    if (el.clearMiss) {
      var base = S.missBase || {};
      var stageMisses = Object.keys(S.stat.misses).map(function (code) {
        var m = EXTRA_MISS[code] || MISS[code] || { label: code, note: '' };
        return { label: m.label, note: m.note, count: S.stat.misses[code] - (base[code] || 0) };
      }).filter(function (m) { return m.count > 0; }).sort(function (a, b) { return b.count - a.count; });
      el.clearMiss.innerHTML = stageMisses.length
        ? '<b class="cm-h">이번 스테이지에서 헷갈린 개념</b>' + stageMisses.slice(0, 2).map(function (m) {
            return '<p><b>' + m.label + '</b> ×' + m.count + ' — ' + m.note + '</p>';
          }).join('')
        : '<b class="cm-h">🎉 이번 스테이지 오개념 없음</b><p>오개념을 한 번도 고르지 않았어요. 이 감각 그대로 다음 스테이지로!</p>';
      el.clearMiss.classList.toggle('clean', !stageMisses.length);
    }
    var nxt = stagesOf()[S.stageIdx + 1];
    el.clearNext.textContent = nxt ? '다음 · ' + nxt.badge + ' ' + nxt.name + ' →' : '다음 스테이지 →';  /* E(6차): 전환 목적지 예고 */
    el.clearNext.style.display = '';
    /* A(심층2): 다음 스테이지 새 요소를 클리어 화면에서 예고해 전환 동기를 만든다 */
    if (el.clearNextNote && nxt) {
      var nf = stageFeature(S.stageIdx + 1);
      el.clearNextNote.innerHTML = '다음 예고 · ' + nf.icon + ' <b>' + nf.title + '</b> — ' + nxt.concept;
    }
    /* A(심층2): 정답률이 낮으면 '다음'보다 '다시 연습'을 주 버튼으로 — 재도전 위계를 성과에 맞춘다.
       다시 연습은 점수를 새로 시작하므로 라벨에 그 사실을 적는다. */
    var retryFirst = srow.total > 0 && sacc < 0.7;
    el.clearNext.classList.toggle('lime', !retryFirst);
    if (el.clearRetry) {
      el.clearRetry.classList.toggle('lime', retryFirst);
      el.clearRetry.textContent = '이 스테이지 다시 연습';  /* 누적 점수는 스테이지 시작 시점 그대로 — 점수 새로 문구 제거 */
    }
    S.phase = 'done';
    show('clear');
    focusSoon(retryFirst && el.clearRetry ? el.clearRetry : el.clearNext);
  }

  function endRun(mode) {
    if (!S || S.done) return;
    S.done = true;
    S.phase = 'done';
    /* 먼저 저장소와 동기화 — 다른 탭의 기록·삭제를 반영한 뒤 이번 판 결과를 올린다.
       (종전에는 결과를 올린 뒤 saveNow의 삭제 처리로 저장을 통째로 풀어 버려 방금 딴
       기록이 사라질 수 있었다) */
    saveNow();
    var acc = S.stat.total ? S.stat.firstTry / S.stat.total : 0;
    var fullCamp = mode === 'campaign' && S.finishedAll && (S.runStartStage || 0) === 0;
    var grade = gradeFor(mode, acc, S.score, fullCamp);
    var rec = mode === 'timeattack' ? save.timeattack : (mode === 'endless' ? save.endless : pBest());
    var isNew = S.score > (rec.score || 0);
    var isTie = S.score > 0 && S.score === (rec.score || 0);
    /* D(심층3): 종전엔 등급이 비어 있으면 낮은 점수가 최고 기록을 덮어써
       기록이 거꾸로 내려갔고, 동점은 아무 표시도 없었다.
       동점은 정답률이 더 좋을 때만 등급·정답률을 갈고, 콤보·웨이브는 큰 쪽을 남긴다. */
    if (mode === 'campaign') {
      var k = curKey(), best = save.bestLv[k];
      if (isNew) {
        save.bestLv[k] = { score: S.score, grade: grade, accuracy: acc, combo: S.maxCombo, stage: S.stageIdx, startStage: S.runStartStage || 0 };
      } else if (isTie) {
        if (acc > best.accuracy) { best.accuracy = acc; best.grade = grade; }
        best.combo = Math.max(best.combo || 0, S.maxCombo);
      } else if (!best.grade && best.score > 0) {
        best.grade = gradeFor('campaign', best.accuracy, best.score, pCleared());
      }
      save.runLv[k] = null;  /* 판이 끝났으니 이어하기 지점은 닫는다 */
    } else if (mode === 'timeattack') {
      /* [R9] 0점으로 끝난 첫 완주도 기록(played) — 종전에는 score>0일 때만 저장해
         60초를 끝내고도 타이틀·리포트·허브가 '기록 없음'이었다. 0점에는 등급 없음 */
      var ta0 = save.timeattack;
      if (isNew) save.timeattack = { score: S.score, grade: S.score > 0 ? grade : '', accuracy: acc, played: true };
      else if (!ta0.played) save.timeattack = { score: 0, grade: '', accuracy: acc, played: true };
      else if (S.score === (ta0.score || 0) && acc > (ta0.accuracy || 0)) { ta0.accuracy = acc; if (ta0.score > 0) ta0.grade = grade; }
    } else {
      var en0 = save.endless;
      if (isNew) save.endless = { score: S.score, grade: S.score > 0 ? grade : '', waves: S.ri + 1, accuracy: acc, played: true };
      else if (!en0.played) save.endless = { score: 0, grade: '', waves: S.ri + 1, accuracy: acc, played: true };
      else {
        if (isTie && acc > (en0.accuracy || 0)) { en0.accuracy = acc; if (en0.score > 0) en0.grade = grade; }
        en0.waves = Math.max(en0.waves || 0, S.ri + 1);
      }
    }
    flushMisses();
    saveNow();
    endFever();
    el.combo.classList.remove('show');
    el.combo.textContent = '';
    renderReport(mode, acc, grade, isNew, isTie);
    show('report');
  }

  function gradeFor(mode, acc, score, full) {
    if (mode === 'campaign') {
      if (full && acc >= 0.92) return 'S';
      if (acc >= 0.82) return 'A';
      if (acc >= 0.68) return 'B';
      return 'C';
    }
    /* R1(3차개선): 타임어택·무한은 점수만으로 등급을 냈다 — 정답률 5%인 판이
       A를 받아 같은 리포트의 '시도 정답 1/19'·교사용 한 줄과 모순됐다.
       점수는 등급의 상한을 정하고, 정답률이 그 등급을 넘지 못하면 한 단계씩
       내린다(캠페인 기준 92/82/68%와 같은 감각). */
    var byScore = mode === 'timeattack'
      ? (score >= 3200 ? 'S' : score >= 2400 ? 'A' : score >= 1600 ? 'B' : 'C')
      : (score >= 4700 ? 'S' : score >= 3400 ? 'A' : score >= 2200 ? 'B' : 'C');
    var byAcc = acc >= 0.82 ? 'S' : acc >= 0.68 ? 'A' : acc >= 0.5 ? 'B' : 'C';
    var rank = { S: 0, A: 1, B: 2, C: 3 };
    return rank[byScore] >= rank[byAcc] ? byScore : byAcc;
  }

  /* --------------------------------------------------------------- report */
  var reportAgainAction = 'restart';  /* A(심층2): 리포트 주 버튼의 실제 목적지 */
  function missList() {
    var total = Object.keys(S.stat.misses).reduce(function (a, c) { return a + S.stat.misses[c]; }, 0);
    return Object.keys(S.stat.misses).map(function (code) {
      var m = EXTRA_MISS[code] || MISS[code] || { label: code, note: '' };
      /* D(심층2): 횟수만으로는 비중을 알 수 없어 오답 기록 전체 중 비율을 붙인다.
         보스 재시도 오답도 세므로 '문항 수'가 아니라 '오답 기록'이라고 적는다. */
      var share = total > 1 ? ' (오답 기록 ' + total + '회 중 ' + S.stat.misses[code] + '회 · ' +
        Math.round(S.stat.misses[code] / total * 100) + '%)' : '';
      return { code: code, label: m.label, note: (m.note || '') + share, count: S.stat.misses[code], line: m.line };
    }).sort(function (a, b) { return b.count - a.count; });
  }
  /* D(심층2): 리포트 한 줄 — 동률·상위 3개 밖 오개념·기록 없는 오답까지 문구가 실제와 맞게 */
  function reportTeacherLine(misses, acc) {
    if (!misses.length) {
      return acc >= 1
        ? '오늘은 <b>틀린 개념이 없었어요</b>. 부호를 방향으로 읽는 감각을 그대로 유지해 주세요.'
        : '오개념 기록은 없지만 첫 시도에 맞히지 못한 문항이 있어요. <b>시간 초과나 장벽 충돌</b>이 있었는지 확인해 주세요.';
    }
    var top = misses[0];
    var tied = misses.filter(function (m) { return m.count === top.count; });
    var line = top.line || '오늘은 <b>' + top.label + '</b>만 다시 짚어 주세요.';
    if (tied.length > 1) {
      line += ' (동률: ' + tied.map(function (m) { return m.label; }).join(' · ') + ' — 각 ' + top.count + '회)';
    }
    if (misses.length > 3) {
      line += ' 위 3개 말고도 ' + misses.slice(3).map(function (m) { return m.label; }).join(' · ') + '도 틀렸어요.';
    }
    return line;
  }

  function renderReport(mode, acc, grade, isNew, isTie) {
    var misses = missList();
    var clearedLabel;
    if (mode === 'campaign') {
      clearedLabel = S.finishedAll ? '모든 스테이지 · 최종 보스까지' : ('진행 중 · ' + (S.stage ? S.stage.name : '1단계'));
    } else if (mode === 'timeattack') {
      clearedLabel = '60초 · 게이트 ' + S.stat.total + '개';
    } else {
      clearedLabel = '웨이브 ' + (S.ri + 1) + ' · 하트 ' + Math.max(0, S.hearts);
    }
    var d = {
      title: mode === 'campaign' ? '수업 마무리 리포트' : (mode === 'timeattack' ? '타임어택 리포트' : '무한 웨이브 리포트'),
      unitLabel: '2단원 · 정수와 유리수',
      modeLabel: MODES[mode].label + ' · ' + levelInfo().name + '(' + levelInfo().tag + ')',
      grade: grade,
      accuracy: acc,
      clearedLabel: clearedLabel,
      firstTry: S.stat.firstTry,
      totalRounds: S.stat.total,
      elapsedMs: S.elapsed * 1000,
      stages: S.stat.rows.filter(function (r) { return r.total > 0; }),
      extra: [
        { label: '최종 점수', value: S.score.toLocaleString() },
        { label: '최대 콤보', value: String(S.maxCombo) }
      ],
      misses: misses,
      teacherLine: reportTeacherLine(misses, acc)
    };
    try {
      if (global.ArcadeReport && global.ArcadeReport.mount) {
        global.ArcadeReport.mount(el.reportMount, d);
      } else {
        throw new Error('ArcadeReport unavailable');
      }
    } catch (e) {
      el.reportMount.innerHTML = '<div class="report"><div class="rep-head"><h2>' + d.title + '</h2></div>' +
        '<p>등급 <b>' + grade + '</b> · 정답률 <b>' + Math.round(acc * 100) + '%</b> · 점수 <b>' + S.score.toLocaleString() + '</b></p></div>';
    }
    /* R9: 공용 report.js의 빈 오개념 문구('아직 걸린 함정이 없어요. 스테이지를 끝까지 밀면…')는
       이 단원 용어(오개념)와 타임어택·무한 모드에 맞지 않는다 — 리포트를 낸 뒤 이 단원 말로 바꾼다. */
    if (!misses.length && el.reportMount) {
      var noneMsg = el.reportMount.querySelector('.rep-misses .rep-none');
      if (noneMsg) noneMsg.textContent = mode === 'campaign'
        ? '이번 판에는 한 번도 오개념을 고르지 않았어요. 이 감각 그대로 다음 스테이지에도 도전해 보세요.'
        : '이번 판에는 한 번도 오개념을 고르지 않았어요.';
    }
    /* [R9] 0점으로 끝난 타임어택·무한에는 등급 배지 없음 */
    if (mode !== 'campaign' && !(S.score > 0) && el.reportMount) {
      var gb0 = el.reportMount.querySelector('.grade-badge');
      if (gb0) { gb0.style.display = 'none'; gb0.setAttribute('aria-hidden', 'true'); gb0.setAttribute('data-grade', '-'); gb0.textContent = ''; }
    }
    el.ribbon.classList.toggle('on', !!isNew);
    var headEl = el.reportMount.querySelector('.rep-head');
    if (headEl) headEl.appendChild(el.ribbon);
    el.reportCert.innerHTML = certHtml(mode, grade, acc, isNew);
    var best = [];
    if (pBest().score) best.push('스테이지(' + levelInfo().name + ') ' + pBest().score.toLocaleString() + '점' + (pBest().grade ? ' (' + pBest().grade + ')' : '') +
      (pBest().startStage > 0 && stagesOf()[pBest().startStage] ? ' · ' + stagesOf()[pBest().startStage].badge + '부터 시작' : ''));
    if (save.timeattack.score || save.timeattack.played) best.push('타임어택 ' + (save.timeattack.score || 0).toLocaleString() + '점' + (save.timeattack.score > 0 && save.timeattack.grade ? ' (' + save.timeattack.grade + ')' : ''));
    if (save.endless.score || save.endless.played) best.push('무한 ' + (save.endless.score || 0).toLocaleString() + '점' + (save.endless.score > 0 && save.endless.grade ? ' (' + save.endless.grade + ')' : ''));
    el.reportBest.textContent = best.length ? '이 기기 최고 기록 — ' + best.join(' · ') : '';
    el.reportStage.style.display = '';
    el.reportStage.textContent = mode === 'campaign' ? '스테이지 선택' : '모드 선택';
    el.teacher.style.display = '';
    /* A(심층2): 재도전 동기 — 다음 목표 한 줄 + '다시 플레이'가 실제로 어디로 가는지 라벨에 명시.
       종전에는 ⑤에서 끝나도 무조건 ①부터였고, 클리어 화면에서 들여다본 리포트의
       '다시 플레이'는 진행 중이던 판을 버리고 처음부터 시작했다. */
    var bestRec = mode === 'timeattack' ? save.timeattack : (mode === 'endless' ? save.endless : pBest());
    if (el.reportGoal) {
      var goalBits = [];
      if (isNew) goalBits.push('★ 신기록 달성!');
      else if (isTie) goalBits.push('★ 최고 기록과 <b>동점</b>! 다음 판에서 1점만 더 노려 보세요.');
      else if (bestRec.score > S.score) goalBits.push('최고 기록까지 <b>' + (bestRec.score - S.score).toLocaleString() + '점</b>');
      else if (!S.done && S.score > bestRec.score) goalBits.push('지금 최고 기록을 <b>' + (S.score - bestRec.score).toLocaleString() + '점</b> 넘는 중 — 끝까지 가면 신기록!');
      /* D(심층3): 종전 top은 window.top이라 항상 참이 되어 'undefined' 목표가 떴다 */
      var topMiss = misses[0];
      if (topMiss) goalBits.push('다음 목표 · <b>' + topMiss.label + '</b> — ' + topMiss.note);
      /* R1(3차개선): 오개념 목록이 비었다고 '오개념 없이 완주'를 띄우면,
         첫 시도에 못 넘긴 게이트(장벽 충돌·시간 초과)로 정답률이 낮은 판에서
         같은 리포트의 '정답률 n%'·교사용 한 줄과 정면으로 어긋났다.
         실제 정답률을 함께 보여 준다. */
      else if (!S.stat.total) goalBits.push('이번 판은 문항을 만나지 못했어요. 게이트가 오기 전에 레인을 먼저 잡아 두세요.');
      /* R8: 클리어 화면에서 연 중간 리포트(!S.done)는 판이 아직 끝나지 않았는데
         '완주했어요'가 떴다 — 지금까지의 성과로 맞게 적는다 */
      else if (acc >= 0.9) goalBits.push(S.done
        ? '오개념 없이 완주했어요. 다음엔 <b>' + (level === 1 ? '2단계(도전)' : '콤보를 끊지 않기') + '</b>에 도전해 보세요.'
        : '지금까지 오개념 없이 잘 왔어요. 다음 스테이지에서도 이 감각 그대로 가 보세요.');
      else goalBits.push('정답률 <b>' + Math.round(acc * 100) + '%</b> — 오개념 기록은 없지만 첫 시도에 못 넘긴 게이트가 있어요. 다음엔 <b>레인을 먼저 잡고</b> 쏴 보세요.');
      el.reportGoal.innerHTML = goalBits.join('<br>');
    }
    if (mode === 'campaign' && !S.done) {
      reportAgainAction = 'back-clear';
      el.reportAgain.textContent = '클리어 화면으로 돌아가기';
    } else if (mode === 'campaign' && !S.finishedAll && S.stageIdx > 0) {
      reportAgainAction = 'retry-stage';
      el.reportAgain.textContent = S.stage.badge + ' ' + S.stage.name + '부터 다시 도전';
    } else if (mode === 'campaign') {
      reportAgainAction = 'restart';
      el.reportAgain.textContent = '처음부터 다시 플레이';
    } else {
      reportAgainAction = 'restart';
      el.reportAgain.textContent = MODES[mode].label + ' 다시 플레이';
    }
  }

  function certHtml(mode, grade, acc, isNew) {
    var best = mode === 'timeattack' ? save.timeattack : (mode === 'endless' ? save.endless : pBest());
    var tag = mode === 'timeattack' ? '60S ATTACK' : (mode === 'endless' ? 'ENDLESS' : 'CAMPAIGN');
    /* [R9] 0점으로 끝난 타임어택·무한에는 등급 배지 없음 — 점수 기록도 '이 모드 최고 0점'으로 */
    var noGrade = mode !== 'campaign' && !(S.score > 0);
    return '' +
      '<div class="cert">' + (isNew ? '<span class="cert-new">NEW</span>' : '') +
      '<div class="cert-top"><span>Pickle Arcade · Unit 02</span><span>' + tag + '</span></div>' +
      (noGrade ? '<div class="cert-grade" aria-label="등급 없음">–</div>'
        : '<div class="cert-grade" data-grade="' + grade + '">' + grade + '</div>') +
      '<div class="cert-score">' + S.score.toLocaleString() + '<span>점</span></div>' +
      '<div class="cert-rows">' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '%</b></div>' +
      '<div><span>' + (mode === 'timeattack' ? '게이트' : (mode === 'endless' ? '웨이브' : '스테이지')) + '</span><b>' + (mode === 'timeattack' ? S.stat.total : (mode === 'endless' ? (S.ri + 1) : (S.stageIdx + 1))) + '</b></div>' +
      '<div><span>최고 점수</span><b>' + (best.score || 0).toLocaleString() + '</b></div>' +
      '</div>' +
      '<div class="cert-best">' + (noGrade ? '이 모드 최고 0점' : '개인 최고 기록 · ' + (best.grade || '—')) + '</div>' +
      '<div class="cert-foot">' + levelInfo().name + '(' + levelInfo().tag + ') · 정수와 유리수 · 부호 게이트 · ' + new Date().toLocaleDateString('ko-KR') + '</div>' +
      '</div>';
  }

  /* ------------------------------------------------------------------- fx */
  var slowmo = 1, slowT = 0;
  /* C(심층1): 흔들림에 방향을 싣는다 — 종전엔 매 프레임 균일 난수라 타격 방향과
     무관한 백색소음 진동이었다. 강한 타격이 방향·위상을 정하고, 약한 타격은
     세기만 보태 위상이 튀지 않는다. dx,dy 생략 시 위쪽 펀치(기본값). */
  function shake(m, dx, dy) {
    if (!(m > 0)) return;
    if (m >= S.shake) {
      if (m > S.shake + 2) S.shakeSeed = Math.random() * 6.2832;
      var vx = dx === undefined ? 0.3 : dx, vy = dy === undefined ? -1 : dy;
      var vl = Math.hypot(vx, vy) || 1;
      S.shakeDX = vx / vl; S.shakeDY = vy / vl;
      S.shake = m;
    }
  }
  function flash(col, a) { S.flash = { col: col, a: Math.min(a, 0.22) }; }  /* v109: 플래시 상한 추가 완화 */
  /* v108: 피해 표시가 캔버스 경계·기둥에 잘리지 않게 — 글자 실측 폭 + 여백만큼 안쪽으로,
     그래도 가장자리면 화면 중앙 쪽 26%~74% 구간으로 끌어온다 */
  function dmgClampX(x, text) {
    var half = 64;
    if (ctx) { ctx.font = '900 24px ui-monospace, Menlo, monospace'; half = ctx.measureText(text).width / 2 + 22; }
    return clamp(x, Math.max(half, W * 0.26), Math.min(W - half, W * 0.74));
  }
  /* ── C영역: 표시 우선순위 ─────────────────────────────────────────────
     피해(dmg) > 분대 증원(gain) > 게이트 알림(gate) > 점수(score) > 명중 틱(hit).
     낮은 순위는 높은 순위를 밀어내지 못하고, 같은 종류는 병합해 알약 하나로 유지한다. */
  function floatKind(text, tag) {
    if (tag === 'dmg') return 'dmg';
    if (tag === 'gain') return 'gain';
    if (tag) return 'gate';
    if (/^\+\d+$/.test(text)) return 'score';
    if (/^[−-][\d.]/.test(text)) return 'hit';
    return 'note';
  }
  function floatPrio(kind) {
    return kind === 'dmg' ? 5 : kind === 'gain' ? 4 : kind === 'gate' ? 3 : kind === 'hit' ? 1 : 2;
  }
  function floatEstW(text, size) { return text.length * size * 0.62 + 24; }
  /* D(3차): 게이트 판단 구간 — 양쪽 식 배지(gateHeaderRect 실측)와 중앙 칸막이 열.
     팝업·떠오르는 숫자가 이 구간에 앉으면 판단 순간 시선이 분산되므로 배치 후보에서 제외한다.
     centerOk인 표시(배지 바로 위 ▲+n)는 칸막이 열만 면제하고 배지 겹침은 그대로 막는다. */
  function gateJudgeRects() {
    if (!S || S.phase !== 'gate' || !S.round || !ctx) return null;
    return [gateHeaderRect(0), gateHeaderRect(1)];  /* 후보마다 재측정하지 않게 한 번만 */
  }
  function gateJudgeHit(cx, cy, halfW, halfH, centerOk, rects) {
    if (rects === undefined) rects = gateJudgeRects();
    if (!rects) return false;
    for (var i = 0; i < 2; i++) {
      var R = rects[i];
      if (R && R.shown && cx + halfW > R.x0 - 8 && cx - halfW < R.x1 + 8 &&
          cy + halfH > R.y0 - 8 && cy - halfH < R.y1 + 10) return true;
    }
    if (centerOk) return false;
    return cy + halfH > H * 0.34 && Math.abs(cx - W / 2) < halfW + Math.max(18, W * 0.035);
  }
  /* 측면 슬롯이 얼마나 붐비는가 — 분산 배치에서 빈 쪽을 먼저 고르는 기준 */
  function popCrowd(cx, cy, self) {
    var n = 0, i;
    for (i = 0; i < S.floats.length; i++) if (S.floats[i] !== self && Math.abs(S.floats[i].x - cx) < 96 && Math.abs(S.floats[i].y - cy) < 52) n++;
    for (i = 0; i < S.pops.length; i++) if (Math.abs(S.pops[i].x - cx) < 110 && Math.abs(S.pops[i].y - cy) < 56) n++;
    return n;
  }
  /* B(4차): 중앙 도로 복도·먼 적 회피 — 게이트 단계 밖(resolve·교전)에서는 판단 구간
     검사가 꺼져 있어 첫 팝업이 앵커 그대로 중앙 도로 위에 앉고, 다음 팝업이 그 위아래로
     세로로 쌓이며 지평선 쪽 먼 무리를 가렸다. 후보를 전부 채점해 복도(원근 도로 폭)와
     실제 먼 적(z>=850) 사각형 침범에 벌점을 주고, 사건 위치와의 거리로만 균형을 잡는다.
     level 0=점수·콤보, 1=증원·아이템·파괴, 2=전환·손실 같은 중요 피드백(벌점 완화).
     보스 단계는 보스 자체가 중앙 피드백이라 면제한다. */
  var popLastSide = 0;  /* 직전 신규 팝업이 앉은 쪽 — 다음 팝업은 반대쪽을 살짝 우대해 좌우 교대 */
  function popFarRects() {
    if (!S || !S.zs || !S.zs.length) return null;
    var out = [], i, z, q, hh, hw;
    for (i = 0; i < S.zs.length; i++) {
      z = S.zs[i];
      if (z.dead || z.z < 850) continue;
      q = proj(z.x, z.hgt || 0, z.z);
      hh = alienBaseH(z.type) * q.s * 1.18;
      hw = Math.max(9, (z.wHalf || 30) * q.s);
      out.push([q.x - hw, q.y - hh, q.x + hw, q.y]);
    }
    return out.length ? out : null;
  }
  /* B(5차): 앵커 거리 가중치를 화면 폭으로 정규화한다. 종전 0.55 고정 가중치는
     데스크톱 와이드 캔버스(W 800~1100)에서 측면 슬롯까지의 거리 벌점(최대 약 180)이
     복도 침범 벌점(알약 폭에 비례해 상한이 있음)을 이겨, 전환·증원 팝업이 정중앙
     앵커에 그대로 앉았다. W<=520(모바일)은 종전과 동일하고, 넓을수록 거리 벌점만
     줄여 복도 회피가 화면 크기와 무관하게 이기게 한다. */
  function popDistW() { return 0.55 * Math.min(1, 520 / Math.max(1, W)); }
  function popZonePenalty(cx, cy, halfW, halfH, level, far, soft) {
    if (S && (S.phase === 'boss' || S.phase === 'bossIn' || S.phase === 'bossHit' || S.phase === 'bossDown')) return 0;
    var hz = G.horizon || H * 0.40;
    if (cy + halfH < hz - 6 || cy - halfH > H * 0.74) return 0;  /* 하늘·분대 하단은 복도 밖 */
    var pen = 0, i, r, n = 0;
    var frac = clamp((cy - hz) / Math.max(1, H * 0.87 - hz), 0, 1);
    var ch = (G.road || W * 0.36) * frac + 14;  /* 그 높이에서의 도로 반폭 + 여유 */
    var ov = Math.min(cx + halfW, W / 2 + ch) - Math.max(cx - halfW, W / 2 - ch);
    /* B(5차): 복도를 조금이라도 침범하면 고정 벌점을 더한다. 침범 폭 비례 벌점만으로는
       짧은 알약(+8!·+12)의 중앙 후보가 싸서, 첫 팝업이 측면을 잡은 뒤 두 번째 팝업이
       빈 정중앙으로 들어와 게이트 안쪽을 가렸다. soft(병합 알약 자리 유지 검사)는
       고정 벌점을 빼 종전 임계값(30) 감각을 유지해 합산 때마다 자리가 흔들리지 않는다. */
    if (ov > 0) pen += ov * (level >= 2 ? 1.0 : level === 1 ? 1.7 : 2.8)
      + (soft ? 0 : (level >= 2 ? 60 : level === 1 ? 70 : 90));
    if (far) {
      for (i = 0; i < far.length && n < 5; i++) {
        r = far[i];
        if (cx + halfW > r[0] && cx - halfW < r[2] && cy + halfH > r[1] && cy - halfH < r[3]) n++;
      }
      pen += n * (level >= 2 ? 25 : level === 1 ? 45 : 70);
    }
    return pen;
  }
  function popSidePenalty(cx, self) {
    if (self || !popLastSide) return 0;  /* 병합 갱신은 기존 자리를 지키므로 교대 벌점 제외 */
    var side = cx < W / 2 ? -1 : cx > W / 2 ? 1 : 0;
    return side === popLastSide ? 26 : 0;
  }
  function popNoteSide(cx) { popLastSide = cx < W / 2 ? -1 : 1; }
  /* 병합 알약이 이미 복도·먼 적·다른 팝업을 피한 자리에 있으면 처치 위치를 따라
     중앙으로 끌려오지 않고 그 자리를 지킨다 (합산 펄스만으로 갱신을 알린다) */
  function floatSpotOk(f) {
    var halfW = floatEstW(f.text, f.size) / 2, i;
    if (gateJudgeHit(f.x, f.y - 7, halfW, f.size * 0.74 + 13)) return false;
    if (popZonePenalty(f.x, f.y, halfW, f.size * 0.74 + 6, 1, popFarRects(), true) > 30) return false;  /* B(5차): soft — 고정 벌점 제외 */
    for (i = 0; i < S.pops.length; i++) {
      var pb = S.pops[i];
      if (pb.t >= 0 && Math.abs(pb.x - f.x) < (pb.halfW || 70) + halfW && Math.abs(pb.y - f.y) < 46) return false;
    }
    return true;
  }
  /* 겹침 회피 — 후보를 전부 채점한다: 겹침(1000) > 복도·먼 적 침범 > 붐빔·같은 쪽 반복
     > 앵커 거리. 앵커가 복도 밖이면 사건 위치를 지키고, 안이면 좌우 가장자리로 분산한다. */
  function floatPlace(x, y, text, size, minY, tag, self, level) {
    var w = floatEstW(text, size), halfH = size * 0.74 + 6, i, k;
    var centerOk = tag === 'gp0' || tag === 'gp1';
    /* B(4차): 슬롯을 가장자리(0.17/0.83)로 넓히고 상단 측면·앵커와 같은 높이의
       가장자리 후보를 더해, 세로 쌓임 대신 좌우·상하로 흩어질 자리를 늘린다 */
    var slots = [[W * 0.17, y], [W * 0.83, y],
      [W * 0.17, H * 0.60], [W * 0.83, H * 0.60],
      [W * 0.17, H * 0.76], [W * 0.83, H * 0.76],
      [W * 0.17, H * 0.47], [W * 0.83, H * 0.47]];
    var cands = [[x, y]];
    if (!centerOk) for (k = 0; k < slots.length; k++) cands.push(slots[k]);
    var side = x > W / 2 ? 1 : -1;
    /* ▲+n은 배지와의 연결이 정보라 수평으로만 비키고, 빈자리가 없으면 배지 위에 남는다 */
    var offs = centerOk ? [[side * W * 0.18, 0], [-side * W * 0.18, 0], [0, -18]]
      : [[side * W * 0.34, 0], [-side * W * 0.34, 0],
        [side * W * 0.24, -30], [-side * W * 0.24, -30],
        [side * W * 0.24, 34], [-side * W * 0.24, 34], [0, -40], [0, 40]];
    for (k = 0; k < offs.length; k++) cands.push([x + offs[k][0], y + offs[k][1]]);
    var best = null, bestScore = 1e9, rects = gateJudgeRects(), far = centerOk ? null : popFarRects();
    for (k = 0; k < cands.length; k++) {
      var cx = clamp(cands[k][0], w / 2 + 6, Math.max(w / 2 + 6, W - w / 2 - 6));
      var cy = clamp(cands[k][1], minY || H * 0.14, H * 0.88);
      /* 위로 떠오르는 이동분(≈14px)까지 감안해 판단 구간 침범을 검사한다 */
      var bad = gateJudgeHit(cx, cy - 7, w / 2, halfH + 7, centerOk, rects) ? 3 : 0;
      for (i = 0; i < S.floats.length; i++) {
        var e = S.floats[i];
        if (e === self) continue;
        if (Math.abs(e.x - cx) < (floatEstW(e.text, e.size) + w) / 2 && Math.abs(e.y - cy) < 34) bad++;
      }
      for (i = 0; i < S.pops.length; i++) {
        var pb = S.pops[i];
        if (pb.t >= 0 && Math.abs(pb.x - cx) < (pb.halfW || 70) + w / 2 && Math.abs(pb.y - cy) < 46) bad++;
      }
      /* B(4차): 첫 빈자리를 바로 잡지 않고 전부 채점 — 중앙 앵커도 복도 벌점을 받는다 */
      var score = bad * 1000 + Math.hypot(cx - x, cy - y) * popDistW();  /* B(5차): 와이드 화면 거리 정규화 */
      if (!centerOk) score += popZonePenalty(cx, cy, w / 2, halfH, level || 0, far)
        + popCrowd(cx, cy, self) * 90 + popSidePenalty(cx, self);
      if (score < bestScore) { bestScore = score; best = { x: cx, y: cy }; }
    }
    return best;
  }
  /* 피해 알약은 길어 중앙을 완전히 비울 수 없으므로, 중심만 칸막이에서 측면으로 밀어낸다
     (접촉점과의 연결선은 drawFloats가 그대로 잇는다) */
  function dmgSideX(x, text) {
    x = dmgClampX(x, text);
    if (S && S.phase === 'gate' && Math.abs(x - W / 2) < W * 0.16) x = W * (x <= W / 2 ? 0.31 : 0.69);
    return dmgClampX(x, text);
  }
  function float(x, y, text, col, size, tag) {
    var kind = floatKind(text, tag), prio = floatPrio(kind), i, f;
    /* 태그 표시 — 같은 종류는 새로 쌓지 않고 기존 알약에 합산·갱신 + 펄스 */
    if (tag) {
      for (i = S.floats.length - 1; i >= 0; i--) {
        if (S.floats[i].tag !== tag) continue;
        f = S.floats[i];
        if (kind === 'gain' && /^\+\d+$/.test(f.text) && /^\+\d+$/.test(text)) {
          text = '+' + (parseInt(f.text.slice(1), 10) + parseInt(text.slice(1), 10));  /* 증원 합산 (예전엔 덮어써 총량이 사라졌다) */
          if (!floatSpotOk(f)) {  /* B(4차): 좋은 자리에 있으면 합산만 하고 자리는 지킨다 */
            var gp2 = floatPlace(x, clamp(y, H * 0.44, H * 0.82), text, 22, H * 0.44, tag, f, 1);
            f.x = lerp(f.x, gp2.x, 0.6); f.y = lerp(f.y, gp2.y, 0.6);
          }
        } else if (kind === 'dmg') {
          var oldN = /−(\d+)/.exec(f.text), newN = /−(\d+)/.exec(text);
          if (oldN && newN && f.life > 0.2) text = text.replace(/−\d+/, '−' + (parseInt(oldN[1], 10) + parseInt(newN[1], 10)));  /* 연속 접촉 총손실 */
          x = dmgSideX(x, text); y = clamp(y, H * 0.56, H * 0.80);  /* D(3차): 배지 아래·칸막이 옆으로 */
          f.x = x; f.y = y; f.size = newN ? 24 : 19;
        } else {
          /* D(3차): ▲+n은 배지 위, 장벽 파쇄는 측면 슬롯 — 갱신 경로도 배치를 거친다 */
          var tp = floatPlace(x, y, text, f.size || 15, (tag === 'gp0' || tag === 'gp1') ? 14 : H * 0.44, tag, f, 1);
          f.x = tp.x; f.y = tp.y;
        }
        f.text = text; f.col = col || f.col; f.kind = kind; f.prio = prio;
        f.max = kind === 'dmg' ? 1.5 : 0.85;  /* 3회차: 피해 알약 읽을 시간 연장 */  /* D(3차): 보상·게이트 알약 수명 0.95→0.85초 */
        f.life = f.max; f.pulseAt = S.elapsed;
        return f;
      }
    }
    /* 점수 '+N' — 알약 하나로 합산하되 앵커가 최신 처치 위치를 따라가게 한다.
       수명은 조금씩만 연장해 무한히 화면에 붙어 있지 않게 한다. */
    if (kind === 'score') {
      var sy = clamp(y, H * 0.47, H * 0.80);  /* 게이트 배지 띠(≤0.40H) 아래 유지 */
      for (i = S.floats.length - 1; i >= 0; i--) {
        f = S.floats[i];
        if (f.kind !== 'score' || f.life <= 0.12) continue;
        var total = parseInt(f.text.slice(1), 10) + parseInt(text.slice(1), 10);
        f.text = '+' + total;
        if (!floatSpotOk(f)) {  /* B(4차): 처치마다 중앙으로 끌려오지 않게 좋은 자리는 고정 */
          var sp2 = floatPlace(x, sy, f.text, 20, H * 0.44, null, f, 0);
          f.x = lerp(f.x, sp2.x, 0.55); f.y = lerp(f.y, sp2.y, 0.55);
        }
        f.size = total >= 100 ? 20 : total >= 40 ? 19 : 18;  /* D(3차): 큰 점수 알약 상한 22→20 */
        f.col = col || f.col;
        f.life = Math.min(f.max, Math.max(f.life + 0.45, 0.75));
        f.pulseAt = S.elapsed;
        return f;
      }
      y = sy;
    }
    /* 명중 틱 '−n' — 총알마다 큰 숫자를 띄우던 주범. 작게·짧게, 화면에 하나만,
       가까운 연속 명중은 합산하고, 팝업이 붐비거나 피격 중이면 아예 생략한다. */
    if (kind === 'hit') {
      if (gateJudgeHit(x, y, 30, 16)) return null;  /* D(3차): 판단 구간 안 명중 틱은 생략 (적 체력 표시로 충분) */
      for (i = 0; i < S.floats.length; i++) if (S.floats[i].kind === 'dmg') return null;
      if (S.pops.length >= 2) return null;
      if (S.floats.length + S.pops.length >= 3) return null;  /* B(4차): 합산 붐빔이면 틱 생략 */
      /* B(4차): 먼 적 몸통 위에 숫자를 얹지 않게 중앙 반대쪽으로 비켜 찍는다
         (스파크·버스트가 명중점을 그대로 표시하므로 연결은 유지된다) */
      if (y < H * 0.62) x += (x < W / 2 ? -48 : 48);
      for (i = S.floats.length - 1; i >= 0; i--) {
        f = S.floats[i];
        if (f.kind !== 'hit') continue;
        var near = Math.abs(f.x - x) < 110 && Math.abs(f.y - y) < 72;
        var hn = parseFloat(f.text.slice(1)) || 0, nn = parseFloat(text.slice(1)) || 0;
        f.text = '−' + (near ? Math.round((hn + nn) * 10) / 10 : nn);
        f.x = clamp(x, 34, W - 34); f.y = clamp(y, H * 0.16, H * 0.86);
        f.life = f.max = 0.5; f.pulseAt = S.elapsed;
        return f;
      }
    }
    /* 피격 순간 — 경쟁 표시를 즉시 정리해 피해 알약만 눈에 들어오게 한다 */
    if (kind === 'dmg') {
      for (i = S.floats.length - 1; i >= 0; i--) {
        if (S.floats[i].kind === 'hit') S.floats.splice(i, 1);
        else S.floats[i].life = Math.min(S.floats[i].life, 0.3);
      }
    }
    /* 동시 상한 + 우선순위 입장 — 낮은 순위가 높은 순위를 밀어내지 못한다.
       B(4차): floats 단독 상한만으로는 큰 팝업 2개와 합쳐 5~6개가 동시에 떠 세로로
       쌓였다. 합산 상한(게이트 3·일반 4, 중요 피드백 5)을 두고 큰 팝업 수만큼
       floats 자리를 줄인다. 피해(dmg)·배지 ▲+n은 위기·판단 정보라 합산 상한 면제. */
    var popN = 0;
    for (i = 0; i < S.pops.length; i++) if (S.pops[i].t > -0.3) popN++;
    var totalCap = (kind === 'dmg' || tag === 'gp0' || tag === 'gp1') ? 99
      : S.phase === 'gate' ? (prio >= 4 ? 4 : 3) : (prio >= 4 ? 5 : 4);
    var floatCap = Math.min(S.phase === 'gate' ? 3 : (prio >= 4 ? 4 : 3),
      Math.max(prio >= 4 ? 2 : 1, totalCap - popN));
    while (S.floats.length >= floatCap) {
      var drop = -1, dropPrio = 99, dropLife = 99;
      for (i = 0; i < S.floats.length; i++) {
        var ep = S.floats[i].prio || 2, el2 = S.floats[i].life / (S.floats[i].max || 1);
        if (ep < dropPrio || (ep === dropPrio && el2 < dropLife)) { drop = i; dropPrio = ep; dropLife = el2; }
      }
      if (prio < dropPrio) return null;  /* 더 중요한 표시가 차 있으면 이건 버린다 */
      S.floats.splice(drop, 1);
    }
    var fSize = kind === 'dmg' ? (/−\d/.test(text) ? 24 : 19)
      : kind === 'gain' ? 22
      : kind === 'score' ? ((size || 0) >= 18 ? 20 : 18)
      : kind === 'hit' ? 13
      : kind === 'gate' ? clamp(size || 15, 14, 17)
      : clamp(size || 16, 15, 20);
    var fLife = kind === 'dmg' ? 1.35 : kind === 'hit' ? 0.5 : 0.85;  /* D(3차): 보상 알약 0.95→0.85초 */
    if (kind === 'dmg') { x = dmgSideX(x, text); y = clamp(y, H * 0.56, H * 0.80); }
    else if (kind === 'gain') y = clamp(y, H * 0.44, H * 0.82);
    else if (kind === 'hit') { x = clamp(x, 34, W - 34); y = clamp(y, H * 0.16, H * 0.86); }
    /* 점수·증원·게이트 알림은 판단 구간 밖 빈자리에 (▲+n만 배지 위 14px까지 허용) */
    if (kind !== 'dmg' && kind !== 'hit') { var placed = floatPlace(x, y, text, fSize, (tag === 'gp0' || tag === 'gp1') ? 14 : H * 0.44, tag, null, prio >= 3 ? 1 : 0); x = placed.x; y = placed.y; if (!(tag === 'gp0' || tag === 'gp1')) popNoteSide(x); }
    f = { x: x, y: y, text: text, col: col || '#fff', size: fSize, life: fLife, max: fLife,
      vy: kind === 'hit' ? -46 : kind === 'dmg' ? -18 : -10,  /* B(4차): 떠오름을 줄여 배지·먼 적 띠로 기어오르지 않게 */
      tag: tag || '', kind: kind, prio: prio, born: S.elapsed, pulseAt: -9, hitX: null, hitY: null, dir: 0 };
    S.floats.push(f);
    return f;
  }
  /* 파티클 총량 상한 — burst·sparks 공통. 상한에 닿으면 난수·삼각함수 계산까지 건너뛴다 */
  var PART_MAX = 260;
  function burst(x, y, n, col, spread) {
    if (!S || !isFinite(x) || !isFinite(y)) return;   /* NaN 좌표 파티클은 보이지도 않고 수명만 차지한다 */
    spread = spread || 0.7;
    n = Math.min(n, 48, PART_MAX - S.parts.length);
    if (!(n > 0)) return;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = rnd(30, 190) * spread;
      S.parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: rnd(0.3, 0.85), max: 0.85, size: rnd(1.4, 3.8), col: col });
    }
  }
  /* v2: 방향성 스파크 — 피격 방향으로 튀는 선형 파편 */
  function sparks(x, y, n, col, power) {
    if (!S || !isFinite(x) || !isFinite(y)) return;
    /* 예전에는 상한이 없어 연속 피격 시 파티클이 PART_MAX를 넘겨 무한히 쌓일 수 있었다 (호출부 최대 22개라 48 상한은 동작 무변경) */
    n = Math.min(n, 48, PART_MAX - S.parts.length);
    if (!(n > 0)) return;
    for (var i = 0; i < n; i++) {
      var a = rnd(-1.15, 0.35);            /* 위쪽·전방으로 치우친 각도 */
      var sp = rnd(140, 420) * (power || 1);
      S.parts.push({ x: x, y: y, vx: Math.sin(a) * sp, vy: -Math.cos(a) * sp * 0.72,
        life: rnd(0.14, 0.34), max: 0.34, size: rnd(1.2, 2.4), col: col, spark: true });
    }
  }
  function ring(x, y, col, r) {
    if (!S || !isFinite(x) || !isFinite(y)) return;
    if (!(r > 0) || !isFinite(r)) r = 0;   /* 음수·Infinity 반경이 lerp를 타고 번지는 것 방지 (0이면 기존 기본값 규칙 유지) */
    /* 같은 자리에 링이 겹겹이 쌓여 과녁처럼 보이던 문제 — 근처에 살아 있는 링이 있으면 새로 만들지 않고 수명만 늘린다 */
    for (var i = 0; i < S.rings.length; i++) {
      var e = S.rings[i];
      if (e.life > 0.12 && Math.abs(e.x - x) < 30 && Math.abs(e.y - y) < 30) {
        e.life = Math.max(e.life, 0.34);
        e.max = Math.max(e.max, r || e.max);
        e.col = col || e.col;
        return;
      }
    }
    if (S.rings.length >= 32) return;   /* 수명 0.45초·근접 병합 기준 정상 동시 개수를 한참 넘는 상한 — 폭주 방지용 */
    S.rings.push({ x: x, y: y, r: 4, max: r || 60, life: 0.45, maxLife: 0.45, col: col || '#fff' });
  }
  /* D: DOM 공지 조정자 — 캔버스 팝업(S.pops/S.floats)과 별도 시스템인 토스트·콤보가
     서로, 그리고 큰 팝업과 같은 순간에 중앙에 겹치지 않게 순서를 정한다.
     · 토스트는 한 번에 하나만, 표시 중 도착한 일반 토스트는 최신 1개만 대기
     · urgent 토스트는 콤보와 대기 토스트를 밀어내고 즉시 표시
     · delayMs는 큰 팝업과 같은 정보를 전하는 토스트(피버·아이템)를 뒤로 미루는 용도 */
  var toastTimer = null, toastSeq = 0, toastUntil = 0, toastUrgentUntil = 0, toastQueued = null;
  var toastPending = null, toastFrozen = null;  /* D: 지연 토스트 기록·오답 카드 동결분 */
  var comboTimer = null, comboSeq = 0, comboUntil = 0;
  function clearDomNotices() {
    toastSeq++; comboSeq++;
    if (toastTimer) clearTimeout(toastTimer);
    if (comboTimer) clearTimeout(comboTimer);
    toastTimer = null; comboTimer = null; toastQueued = null;
    toastPending = null; toastFrozen = null;  /* D: 화면 전환 시 동결분도 함께 폐기 */
    toastUntil = 0; toastUrgentUntil = 0; comboUntil = 0;
    if (el.toast) { clearTimeout(el.toast._t); el.toast.classList.remove('show'); el.toast.textContent = ''; }
    if (el.combo) { el.combo.classList.remove('show'); el.combo.textContent = ''; }
  }
  function toast(msg, ms, urgent, delayMs) {
    if (!el.toast) return;
    var state = S;
    /* D: 오답 카드/카운트다운 중 도착한 토스트는 카드 뒤에서 뜨고 만료되지 않게
       동결분으로 보관한다(긴급은 동결분을 교체, 일반은 기존 대기열 규칙대로). */
    if (wrongHold || paused) {  /* D: 일시정지·도움말 뒤에서 뜨고 만료되지 않게 */
      if (urgent || !toastFrozen) toastFrozen = { msg: msg, ms: ms, urgent: !!urgent, state: state, delay: 0 };
      else toastQueued = { msg: msg, ms: ms, state: state };
      return;
    }
    /* 이미 토스트가 떠 있으면 덮어쓰지 않고 최신 1개만 뒤에 줄 세운다
       (urgent 표시 중 일반 토스트가 위기 안내를 지우던 문제 포함) */
    if (!urgent && Date.now() < toastUntil) { toastQueued = { msg: msg, ms: ms, state: state }; return; }
    var seq = ++toastSeq;
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    if (urgent) {
      toastQueued = null;
      comboSeq++;
      if (comboTimer) { clearTimeout(comboTimer); comboTimer = null; }
      comboUntil = 0;
      if (el.combo) { el.combo.classList.remove('show'); el.combo.textContent = ''; }
    }
    function showToast() {
      toastTimer = null;
      if (toastPending && toastPending.seq === seq) toastPending = null;  /* D */
      if (seq !== toastSeq || S !== state || !el.toast) return;
      /* C(10x r4): 지연 발화 토스트가 그사이 뜬 토스트를 중간에 덮지 않게 —
         표시 중이면 일반 대기열 규칙(최신 1개)으로 되돌린다 */
      if (!urgent && Date.now() < toastUntil) { toastQueued = { msg: msg, ms: ms, state: state }; return; }
      var dur = ms || 1350;  /* D: 기본 수명 1700→1350ms (명시된 ms는 그대로) */
      el.toast.textContent = msg;
      el.toast.classList.toggle('urgent', !!urgent);  /* v107: 위기 안내는 크게·눈에 띄는 위치에 */
      el.toast.classList.add('show');
      toastUntil = Date.now() + dur;
      if (urgent) toastUrgentUntil = toastUntil;
      toastTimer = setTimeout(function () {
        toastTimer = null; toastUntil = 0;
        if (urgent) toastUrgentUntil = 0;
        el.toast.classList.remove('show'); el.toast.textContent = '';
        var q = toastQueued; toastQueued = null;
        if (q && S === q.state) toast(q.msg, q.ms, false, 120);
      }, dur);
    }
    if (delayMs) {
      /* D: 지연 토스트도 동결할 수 있게 내용·발화 시각을 기록해 둔다 */
      toastPending = { msg: msg, ms: ms, urgent: !!urgent, state: state, seq: seq, fireAt: Date.now() + delayMs };
      toastTimer = setTimeout(showToast, delayMs);
    } else showToast();
  }
  /* D: 오답 카드가 열릴 때 표시 중/지연 중 토스트와 콤보를 동결한다.
     게임 시간은 paused로 멈추는데 setTimeout만 실시간으로 흘러, 실드·전멸 위기
     토스트가 카드(z90) 뒤(z60)에서 만료돼 못 보고 지나가던 문제.
     콤보는 칭찬 연출이라 재개 뒤에 되살리면 오히려 어색해 버린다. */
  function freezeDomNotices() {
    freezeFeed();  /* D: 토스트 동결분이 이미 있어도 피드는 따로 동결한다 */
    if (toastFrozen) return;
    var now = Date.now();
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    toastSeq++;  /* 지연 클로저 무효화 */
    if (el.toast && el.toast.classList.contains('show') && el.toast.textContent) {
      var urgent = el.toast.classList.contains('urgent');
      toastFrozen = {
        msg: el.toast.textContent, urgent: urgent, state: S, delay: 0,
        /* 거의 다 읽은 토스트라도 재개 뒤 최소한 읽을 시간은 보장 */
        ms: Math.max(urgent ? 1200 : 700, toastUntil - now)
      };
    } else if (toastPending) {
      toastFrozen = {
        msg: toastPending.msg, ms: toastPending.ms, urgent: toastPending.urgent,
        state: toastPending.state, delay: Math.max(0, toastPending.fireAt - now)
      };
    }
    toastPending = null;
    toastUntil = 0; toastUrgentUntil = 0;
    if (el.toast) { el.toast.classList.remove('show'); el.toast.textContent = ''; }
    /* 대기 중(toastQueued) 토스트는 그대로 둔다 — 복원된 토스트가 끝난 뒤 이어진다 */
    comboSeq++;
    if (comboTimer) { clearTimeout(comboTimer); comboTimer = null; }
    comboUntil = 0;
    if (el.combo) { el.combo.classList.remove('show'); el.combo.textContent = ''; }
  }
  function thawDomNotices() {
    thawFeed();
    var f = toastFrozen;
    toastFrozen = null;
    if (!f || S !== f.state) return;  /* 판이 바뀌었으면 옛 안내는 버린다 */
    /* 오버레이가 사라지고 손을 다시 잡은 뒤에 뜨게 320ms 늦춘다 */
    toast(f.msg, f.ms, f.urgent, Math.max(320, f.delay || 0));
  }
  /* 피드백 배너 — 읽을 시간을 주고, × 로 먼저 닫을 수도 있다 */
  var feedBottom = -1;  /* F(성능): 배너 아래끝 캐시 — 매 프레임 offsetTop/offsetHeight를 읽으면 강제 레이아웃이 난다 */
  var feedDeadline = 0, feedFrozenMs = 0;  /* D: 일시정지·오답 카드 동안 배너 읽을 시간 동결 */
  function hideFeed() {
    if (!el.feed) return;
    clearTimeout(el.feed._t);
    el.feed._keepIntoGate = false;
    el.feed.classList.remove('on');
    feedBottom = -1;
    feedDeadline = 0; feedFrozenMs = 0;
  }
  function armFeedTimer(ms) {
    clearTimeout(el.feed._t);
    feedDeadline = Date.now() + ms;
    el.feed._t = setTimeout(function () {
      el.feed._keepIntoGate = false;
      el.feed.classList.remove('on');
      feedDeadline = 0;
    }, ms);
  }
  function freezeFeed() {
    if (!el.feed || !el.feed.classList.contains('on') || !feedDeadline) return;
    feedFrozenMs = Math.max(700, feedDeadline - Date.now());  /* 거의 다 읽었어도 재개 뒤 최소한은 보장 */
    clearTimeout(el.feed._t);
    feedDeadline = 0;
  }
  function thawFeed() {
    if (!el.feed || !el.feed.classList.contains('on') || !feedFrozenMs) return;
    var ms = feedFrozenMs; feedFrozenMs = 0;
    armFeedTimer(ms);
  }
  /* keepIntoGate: 오개념·막힘 설명만 true — 다음 게이트 원거리 구간까지 유지 */
  function feedShow(ms, keepIntoGate) {
    el.feed.classList.add('on');
    /* 내용은 호출부가 feedShow 전에 다 채우므로 이 시점 측정이 프레임마다 읽던 값과 같다.
       리사이즈 시에는 resizePlay가 캐시를 비워 다음 프레임에 다시 잰다 */
    feedBottom = el.feed.offsetTop + el.feed.offsetHeight;
    el.feed._keepIntoGate = !!keepIntoGate;
    feedFrozenMs = 0;
    armFeedTimer(ms);
    if (paused || wrongHold) freezeFeed();  /* D: 멈춘 상태에서 뜬 배너도 동결부터 */
  }
  var FEED_X = '<button class="fd-x" type="button" aria-label="배너 닫기">✕</button>';
  /* 콤보 배너 — 큰 팝업·피격 표시와 같은 순간에 겹치지 않게 잠깐 미루고,
     연속 호출은 최신 것만 보여 준다. 리셋 뒤 늦게 뜨는 것도 막는다. */
  function comboPop(text) {
    if (paused || wrongHold) return;  /* E(버그헌트): DOM 타이머라 멈춘 화면 뒤에서 뜨고 만료됐다(토스트 동결과 같은 규칙) */
    if (Date.now() < toastUrgentUntil) return;  /* D: 위기 안내 중에는 콤보 생략 */
    var seq = ++comboSeq, state = S, delay = 0, i;
    if (S) {
      /* D: 전환 팝업 수명 0.95초 중 0.32초만 미루면 후반부가 겹친다 → 0.56초로 */
      for (i = 0; i < S.pops.length; i++) if ((S.pops[i].prio || 2) >= 3 && S.pops[i].t >= 0 && S.pops[i].t < 0.45) delay = Math.max(delay, 560);
      for (i = 0; i < S.floats.length; i++) if (S.floats[i].kind === 'dmg') delay = Math.max(delay, 260);
    }
    if (comboTimer) { clearTimeout(comboTimer); comboTimer = null; }
    function show() {
      comboTimer = null;
      if (seq !== comboSeq || S !== state || !el.combo) return;
      el.combo.textContent = text;
      el.combo.classList.remove('show');
      void el.combo.offsetWidth;
      el.combo.classList.add('show');
      comboUntil = Date.now() + 680;  /* D: 패치 3의 애니메이션 0.68초와 맞춤 */
    }
    if (delay) comboTimer = setTimeout(show, delay); else show();
  }

  /* ============================================ 게이트 장벽 (Barrier Gate)
     칸막이는 그냥 통과문이 아니다 — 분대 화력으로 HP를 깎아 부숴야 열린다.
     · HP는 지금 분대의 초당 화력의 약 0.75초분 (최소 4)
     · 부수면 그 게이트의 식이 그대로 적용된다 (나쁜 문을 부수면 손해!)
     · 못 부수고 들이받으면 식 없이 병력 1만 잃고 막힌다. */
  function gateHpFor(vis) {
    /* B(탑로드): 늘어난 탄줄기·벌어진 간격을 그대로 반영 — 장벽 깨는 시간은 종전과 비슷하게 유지 */
    var perSec = (vis.streams / fireBaseInterval(vis)) * vis.dmg;      /* 초당 피해 */
    /* C(6차): 1.15초분 → 0.90초분. 조준 레인 장벽만 맞고 코어 보호막이
       확정 시점을 늦추므로, 보호막 해제 뒤 반대쪽으로 바꿔도 통과 전에
       깰 수 있는 여유를 HP 쪽에서 돌려준다. */
    return clamp(Math.round(perSec * 0.90), 6, 400);
  }

  function freshGates() {
    var hp = gateHpFor(squadVisual(S.squad));
    var defs = [S.round.L, S.round.R];
    var lv = D.gateVal(defs[0], S.squad), rv = D.gateVal(defs[1], S.squad);
    var bmax = gateBonusCap(lv, rv);  /* C(6차): 양쪽 같은 상한, 차이보다 작게 */
    S.gateCoreOpen = false;
    S.gateCenterWarned = false;
    var out = [0, 1].map(function (sd) {
      return {
        hp: hp, maxHp: hp, broken: false, hitT: 0, gone: false, vanishT: 0, vanishDur: 0,
        def: defs[sd], bonus: 0, hits: 0, bmax: bmax,
        riseT: 0, wasBetter: false
      };
    });
    out[0].wasBetter = lv >= rv;
    out[1].wasBetter = rv >= lv;
    S.gateChoice = -1;  /* F: 새 게이트 쌍은 미확정에서 시작(검수용 newGates 포함) */
    return out;
  }

  /* ── F(게이트 소멸): 먼저 깨진 쪽 = 선택 확정 ─────────────────────────
     반대쪽은 0.42초 페이드+수축+소량 파편으로 사라지고, 그 순간부터
     사격 대상·보너스 상승·식 라벨에서 제외된다. 반대쪽 보너스는 동결만 하고
     지우지 않는다 — 판정 피드백의 '다른 쪽 결과' 비교값이 그대로 남아야 한다. */
  var GATE_VANISH_DUR = 0.42;
  /* H(가독성·잔상): 파괴된 쪽 게이트도 같은 연출로 즉시 사라진다.
     종전에는 깨진 게이트만 알파 0.4로 남아 판정 평면까지(약 0.5~1초) 큰
     반투명 프레임·기둥·터널이 화면 중앙을 덮어 그 뒤 적·길이 잘 안 보였다.
     이제 파쇄 순간부터 0.30초 안에 접히며 사라지고, 남는 것은 외곽 파편과
     링뿐이라 통과 직후 뒤 화면이 곧바로 선명하다. */
  var GATE_BREAK_VANISH = 0.30;
  function gateChoiceSide() {
    if (!S || !S.gates || S.gates.length < 2) return -1;
    var c = S.gateChoice;
    /* v120: 파쇄 확정뿐 아니라 통과 시점 레인 판정으로 확정된 선택도 인정한다
       (장벽을 못 깨고 통과해도 반대쪽 소멸·버튼 '소멸' 표시가 유지되게) */
    if (c === 0 || c === 1) return c;
    /* 상태가 어긋난 경우(디버그로 broken만 바꾼 경우 등) 한쪽만 깨졌으면 그쪽으로 본다 */
    var b0 = !!(S.gates[0] && S.gates[0].broken), b1 = !!(S.gates[1] && S.gates[1].broken);
    return b0 === b1 ? -1 : (b0 ? 0 : 1);
  }
  function gateVanishK(g) {  /* 소멸 진행도 0(온전)→1(사라짐) */
    if (!g) return 0;
    if (g.gone) return 1;
    var dur = g.vanishDur || GATE_VANISH_DUR;  /* H: 깨진 쪽은 더 짧은 시간으로 소멸 */
    return g.vanishT > 0 ? clamp(1 - g.vanishT / dur, 0, 1) : 0;
  }
  function gateVanishAlpha(g) {
    var k = gateVanishK(g);
    /* D: (1-k)^2는 중간 지점에서 이미 알파 0.25라 0.42초 연출이 체감 0.2초로
       끝나고 수축도 보이지 않았다. 지수를 낮춰 중간 0.39로, 사라지는 과정이
       읽히되 resolve 근접 평면에서 화면을 오래 덮지는 않게 한다. */
    return Math.pow(1 - k, 1.35);
  }
  /* D: 소멸 파편 색 — 사라지는 쪽이 유리했으면 청록, 불리했으면 붉게(본체와 동일 기준) */
  function vanishShardRgb(side) {
    if (!S.answered) return NEUTRAL_RGB;
    return gateValOf(side, S.squad) >= gateValOf(1 - side, S.squad) ? GOOD_RGB : BAD_RGB;
  }
  function gateShootable(side) {
    var g = S && S.gates ? S.gates[side] : null;
    return !!g && !g.broken && !g.gone && !(g.vanishT > 0);
  }
  /* v120: 판정 확정 시 반대쪽 소멸 — 파쇄(breakGate)로 이미 확정·소멸 중이면
     중복 발동하지 않는다. 통과 시점 레인 판정으로 확정되는 경우에도 같은 연출. */
  function vanishOtherGate(lane) {
    if (!S || !S.gates) return false;
    if (gateChoiceSide() >= 0) return false;  /* 이미 확정 — 소멸 진행/완료 상태 유지 */
    S.gateChoice = lane;
    var other = S.gates[1 - lane];
    var started = false;
    if (other && !other.broken && !other.gone && !(other.vanishT > 0)) {
      other.vanishT = GATE_VANISH_DUR;
      other.hitT = 0; other.riseT = 0;
      shatterAt(1 - lane, S.gateZ, true, vanishShardRgb(1 - lane));  /* D: 본체 색 파편 */
      started = true;
    }
    refreshGateLabels();
    syncLaneButtons();
    return started;
  }

  /* ── 사격 증원 게이트 헬퍼 (C 6차) ───────────────────────────────────
     게이트의 실제 값 = 원래 식의 값 + 사격 보너스.
     · 원래 식 라벨은 사격으로 절대 바뀌지 않는다(종전 덧셈·뺄셈 게이트는
       −4 → +1로 녹아 원래 식이 사라졌다). 보너스는 모든 식에서 별도 칩.
     · 상한은 양쪽 같고 두 결과 차이보다 작아, 보너스만으로 우열이
       뒤집히지 않는다. 차이가 1 이하인 접전에서는 보너스가 없다. */
  function gateBonusCap(lv, rv) {
    var diff = Math.abs(lv - rv);
    return clamp(Math.ceil(diff - 1e-9) - 1, 0, GBONUS_MAX);
  }
  /* 병력 변화로 두 식 차이가 좁혀졌을 때 보너스만으로 우열이 뒤집히지 않도록 동적 상한 동기화 */
  function syncGateBonusCaps() {
    if (!S || S.answered || !S.gates || S.gates.length < 2 || !S.round) return;
    var d0 = effDef(0), d1 = effDef(1);
    if (!d0 || !d1) return;
    var liveCap = gateBonusCap(D.gateVal(d0, S.squad), D.gateVal(d1, S.squad));
    for (var i = 0; i < 2; i++) {
      var g = S.gates[i];
      if (!g) continue;
      g.bmax = liveCap;
      if ((g.bonus || 0) > liveCap) g.bonus = liveCap;
    }
  }

  function effDef(side) {
    /* 원래 식 그대로 — 보너스는 gateValOf/eqOfSide에서 따로 더해 보여 준다 */
    var gs = S && S.gates ? S.gates[side] : null;
    if (gs && gs.def) return gs.def;
    if (!S || !S.round) return null;
    return side === 0 ? S.round.L : S.round.R;
  }

  function gateLabelOf(side, n) {
    var d = effDef(side);
    if (!d) return '';
    /* C(7차): 배율 대결 라벨은 안내문 표기(×1.5)와 맞춘다 — data.js의
       ×(1.5) 괄호 표기는 +a 쪽과 나란히 놓일 때 한 덩이로 뭉쳐 보였다.
       배율 주입 식(multPair)만 바꾸고 일반 식 게이트 표기는 그대로다. */
    if (d.multPair && d.op === '×') return '×' + D.disp(d.x);
    return D.gateLabel(d, n);
  }

  /* B(심층2): 배율 대결 배지 캡션 — 양쪽 모두 '증가량'이라는 같은 단위로
     바꿔 적어 ×m과 +a를 나란히 비교할 수 있게 한다. 배율 쪽은 병력 수치를
     대입하지 않으므로 어느 쪽이 큰지는 여전히 학생이 판단한다.
     D(보너스 명확화): 캡션은 보너스를 뺀 '식 증가량'임을 적는다 — 종전
     '증가량 = 12'는 보너스 +2가 붙은 뒤에도 그대로라 최종 증가량(14)과
     어긋나 보였다. 최종 증가량 = 식 증가량 + 보너스 칩. 문구가 고정이라
     보너스가 붙어도 배지 폭이 튀지 않는다. */
  function gateCaptionOf(side) {
    if (!S || !S.multRound) return '';
    var d = effDef(side);
    if (!d) return '';
    if (d.op === '×') return '식 증가량 = ' + (d.x === 2 ? '병력만큼' : '병력의 절반');
    if (d.op === '+') return '식 증가량 = ' + D.disp(d.x);
    return '';
  }

  /* 별도 칩으로 보여 줄 사격 보너스 — 모든 식 종류 공통 */
  function gateBonusOf(side) {
    var gs = S && S.gates ? S.gates[side] : null;
    return gs ? (gs.bonus || 0) : 0;
  }

  /* 식 표기 — ² 를 위첨자로 올리고 괄호 묶음(−3)·(1/2)을 한 덩이로 보여 준다.
     (−2)² 와 (−2²) 의 차이가 한눈에 읽히게 하는 것이 목적. */
  function labelHtml(txt) {
    if (!txt) return '';
    var out = '', i = 0;
    while (i < txt.length) {
      var c = txt.charAt(i);
      if (c === '(') {
        var j = txt.indexOf(')', i);
        if (j > i && j - i <= 6 && !/[+×÷]/.test(txt.slice(i + 1, j))) {
          out += '<span class="grp">' + txt.slice(i, j + 1) + '</span>';
          i = j + 1;
          continue;
        }
      }
      if (c === '²' || c === '³') { out += '<sup>' + (c === '²' ? '2' : '3') + '</sup>'; i++; continue; }
      out += c === '−' ? '−' : c;
      i++;
    }
    return out;
  }

  function gateValOf(side, n) {
    var d = effDef(side);
    return d ? D.gateVal(d, n) + gateBonusOf(side) : 0;
  }

  /* 총알이 장벽에 맞았다 — 반짝 + 금 + 유리 부스러기 + 게이트 숫자 상승 */
  function hitGate(side, dmg, bx, by) {
    var g = S.gates[side];
    if (!gateShootable(side)) return;  /* F: 소멸 중·소멸 후에는 맞지도, 보너스가 오르지도 않는다 */
    /* C(6차): 코어 보호막 구간에서는 HP 25% 하한 — 화력이 커도 한참 앞에서
       미리 깨져 선택이 조기 확정되지 않는다 */
    var hpFloor = S.gateZ > GATE_CONFIRM_Z ? Math.max(1, Math.ceil(g.maxHp * 0.25)) : 0;
    g.hp = Math.max(hpFloor, g.hp - dmg);
    g.hitT = 0.16;
    g.hits = (g.hits || 0) + 1;
    var p = proj(bx, by, S.gateZ);
    burst(p.x, p.y, 5, '#d8ffff', 0.5);
    /* E(타격 동기화): 일제 착탄이어도 틱은 한 번만.
       E(10x r4): 깎인 비율(k)·레인 팬·게이트 거리까지 실어 파쇄 임박이 들린다 */
    impactSfx('gateHit', false, { pan: side === 0 ? -0.5 : 0.5,
      k: 1 - g.hp / Math.max(1, g.maxHp), dist: sfxDist(S.gateZ) });
    /* 남은 내구도만큼 숫자가 올라간다 — 다 부수면 최대치 (현재 병력 기준 동적 상한 적용) */
    syncGateBonusCaps();
    var bmax = g.bmax || 0;
    var nb = g.hp <= 0 ? bmax : Math.min(bmax, Math.floor(bmax * (1 - g.hp / g.maxHp) + 1e-6));
    if (nb > (g.bonus || 0)) {
      g.bonus = nb;
      gateBuffed(side);
    }
    if (g.hp <= 0) breakGate(side);
  }

  /* 게이트 숫자가 올랐다 — 게이트 머리에 ▲+n 팝업 + 색 반전 알림 */
  function gateBuffed(side) {
    var g = S.gates[side];
    if (!g || g.gone || g.vanishT > 0) return;  /* F */
    g.riseT = 0.5;
    var R = gateHeaderRect(side);
    var L = gateSpan(side, S.gateZ);
    var fx = R && R.shown ? R.cx : L.cx;
    var fy = R && R.shown ? Math.max(11, R.y0 - 26) : L.topY - 6;
    float(fx, fy, '보너스 +' + g.bonus, '#b6ffd2', 15, 'gp' + side);
    SFX.play('gatePwr', { n: g.bonus, pan: side === 0 ? -0.5 : 0.5 });  /* E(10x r4): 오른 쪽 게이트에서 울린다 */
    refreshGateLabels();
    /* C(6차): '쏘면 뒤집힌다' 토스트 제거 — 보너스는 우열을 뒤집지 못하게
       설계됐고, 병력 변화로 뒤집힌 경우만 checkMultFlip이 알린다.
       A(2회차): 보너스로 손익 경계에 닿은 경우도 안내문이 즉시 따라오게 갱신 */
    checkMultFlip();
    if (S.multRound) setPrompt(promptGate());
  }

  function breakGate(side) {
    var g = S.gates[side];
    /* F: 먼저 깨진 쪽만 확정된다. 같은 프레임에 반대쪽 탄이 뒤이어 닿아도
       (updateBullets 순차 처리) 소멸 중이라 hitGate에서 걸러지고, 직접 호출도 여기서 막힌다. */
    if (!g || g.broken || g.gone || g.vanishT > 0) return;
    if (gateChoiceSide() >= 0) return;
    /* C(6차): 깨는 순간 보너스를 최대치로 채우던 flush 제거 — 보너스는
       실제로 깎은 HP 비율만큼만 오른다(hitGate) */
    g.broken = true;
    g.hp = 0;
    S.gateChoice = side;
    /* H(잔상 제거): 깨진 쪽도 즉시 소멸 연출로 — 부서진 프레임이 남아
       뒤 화면을 가리지 않게 한다(반대쪽과 같은 페이드+수축, 시간만 짧다) */
    g.vanishT = GATE_BREAK_VANISH;
    g.vanishDur = GATE_BREAK_VANISH;
    g.hitT = 0; g.riseT = 0;
    var other = S.gates[1 - side];
    if (other && !other.broken) {
      other.vanishT = GATE_VANISH_DUR;  /* F: 반대쪽 소멸 연출 시작 */
      other.vanishDur = GATE_VANISH_DUR;
      other.hitT = 0; other.riseT = 0;
      shatterAt(1 - side, S.gateZ, true, vanishShardRgb(1 - side));  /* 소량 파편 — 파쇄(40여 조각)와 구분 */
    }
    shatterAt(side, S.gateZ);
    S.hitstop = Math.max(S.hitstop, 0.08);      /* 0.08초 순간 멈춤 */
    shake(16);
    SFX.play('shatter', { pan: side === 0 ? -0.45 : 0.45 });  /* E(10x r4): 깨진 쪽에서 와장창 */
    var p = proj(side === 0 ? -G.road * 0.5 : G.road * 0.5, G.gateTop * 0.5, S.gateZ);
    ring(p.x, p.y, GOOD_RGB, 80);
    /* 두 장벽이 거의 같은 순간에 깨지면 같은 문구가 두 번 겹쳐 뜬다 — 태그로 하나만 유지 */
    float(p.x, p.y - 26, '장벽 파쇄!', '#bdfaff', 16, 'shatter');
    /* F: 라벨·버튼·안내를 확정 상태로 즉시 동기화(보스 등 게이트 단계 밖이면 안내문은 건드리지 않는다) */
    refreshGateLabels();
    syncLaneButtons();
    if (S.phase === 'gate') setPrompt(promptGate());
  }

  /* 40~48조각 유리 파편 — 게이트 평면에서 사방으로 */
  function shatterAt(side, z, small, rgb) {
    var cx = side === 0 ? -G.road * 0.5 : G.road * 0.5;
    var halfW = G.road * 0.5;
    var top = G.gateTop;
    var f = small ? 0.45 : 1;  /* F: 소멸 파편은 약하게·적게 */
    var count = small ? 14 : 40 + Math.floor(Math.random() * 9);
    /* C2(안정성): 파편 총량 상한(96)은 루프 '뒤'에 있어 이미 다 push한
       뒤 count만 줄이는 무효 코드였다. 루프 앞으로 옮겨 실제로 적용한다.
       정상 동시 최대(약 60)에서는 상한에 닿지 않아 개수·난수 소비·연출이
       종전과 같고, 겹친 파쇄로 폭주할 때만 96에서 멈춘다. */
    count = Math.min(count, Math.max(0, 96 - S.shards.length));
    for (var i = 0; i < count; i++) {
      var x = cx + rnd(-halfW, halfW);
      var y = rnd(top * 0.06, top);
      var out = (x - cx) / halfW;
      /* D: 소멸 파편은 파쇄처럼 바깥으로 폭발하지 않고 중심 쪽으로 모이며
         가라앉아 '녹아 사라짐'으로 읽히게 한다. 수명도 소멸 0.42초에 맞춰
         게이트가 사라진 뒤 파편만 오래 남지 않게 한다. */
      S.shards.push({
        x: x, y: y, z: z + rnd(-50, 50),
        vx: small ? -out * rnd(40, 150) + rnd(-25, 25)
                  : (out * rnd(140, 430) + rnd(-70, 70)) * f,
        vy: small ? rnd(-35, 85)
                  : (rnd(40, 300) + (y / top) * rnd(120, 420)) * f,
        vz: rnd(-240, 240) * f,
        rot: rnd(0, 6.283), spin: rnd(-11, 11) * f,
        size: small ? rnd(4, 12) : rnd(8, 30),
        life: small ? rnd(0.32, 0.5) : rnd(0.6, 1.15), max: small ? 0.5 : 1.15,
        col: pick(SHARD_COLS), rgb: small ? (rgb || null) : null  /* D: 소멸 파편만 본체 색 */
      });
    }
  }

  /* 장벽을 깨고 지나갔다 — 식 적용 + 충격파 + 팝콘 증원 */
  function passOpen(lane, before, added) {
    var cx = lane === 0 ? -G.road * 0.5 : G.road * 0.5;
    S.pass = { z: G.zPass, col: GOOD_RGB, t: 0.5 };
    S.shocks.push({ from: G.zPass + 22, t: 0, life: 0.62, col: GOOD_RGB });
    openGateFlow();
    SFX.play('gateUp', { pan: lane === 0 ? -0.45 : 0.45 });  /* E(10x r4): 통과한 문 쪽 차임 */
    var p = proj(cx, G.gateTop * 0.5, G.zPass);
    /* F(성능): burst/sparks의 PART_MAX를 우회하던 직접 push — 상한 도달 시에만 줄인다 */
    var pn = Math.min(18, Math.max(0, PART_MAX - S.parts.length));
    for (var i = 0; i < pn; i++) {
      S.parts.push({
        x: p.x + rnd(-40, 40), y: p.y + rnd(-40, 40),
        vx: rnd(-90, 90), vy: rnd(-90, 40),
        life: rnd(0.25, 0.6), max: 0.6, size: rnd(1.6, 3.4), col: '#d8ffff'
      });
    }
    var base = proj(S.viewX, 0, G.zSquad);
    if (added > 0) {
      bigPop('+' + D.disp(added) + '!', '#ffe9a8', base.x, H * 0.54);
      popcornSquad(added, lane, before);  /* B(탑로드) */
    } else {
      bigPop('통과!', '#bdfaff', base.x, H * 0.56);
    }
  }

  /* 나쁜 문을 깨고 지나갔다 — 식이 손해로 적용된다 */
  function passBad(lane, cho, oth, before) {
    var cx = lane === 0 ? -G.road * 0.5 : G.road * 0.5;
    S.pass = { z: G.zPass, col: BAD_RGB, t: 0.5 };
    flash('rgba(255,64,84,.22)', 0.5);
    shake(10);
    slowmo = 0.55; slowT = 0.3;
    var p = proj(cx, G.gateTop * 0.45, G.zPass);
    ring(p.x, p.y, BAD_RGB, 70);
    /* 나쁜 문이라도 깨고 지나갔으니 통과 뒤 흐름은 똑같이 이어 준다 */
    S.shocks.push({ from: G.zPass + 22, t: 0, life: 0.5, col: BAD_RGB });
    openGateFlow();
    var base = proj(S.viewX, 0, G.zSquad);
    /* E(10x r3): 오답이어도 병력이 실제로 늘었으면(+5 vs +12 등) 합류 개체를
       보여 준다. 종전에는 숫자만 점프하고 몸이 따라오지 않아 증가가 읽히지
       않았다. 기회손실 '−차이' 팝은 전이 팝(before → next)을 밀어내며
       '늘었는데 줄었다'는 인상을 줘, 증가한 경우엔 합류만 차분히 알리고
       손실 설명은 오답 카드가 맡는다. */
    if (cho > before) {
      bigPop('+' + D.disp(cho - before) + ' 합류', '#bdfaff', base.x, H * 0.56);
      popcornSquad(cho - before, lane, before, true);
    } else if (oth > cho) {
      bigPop('−' + D.disp(Math.abs(oth - cho)), '#ff9aa9', base.x, H * 0.56);
    }
  }

  /* 나쁜 게이트 — 둔탁한 충돌. 붉은 번쩍 + 병사가 튕겨나간다 */
  function slamGate(lane, lost) {
    var cx = lane === 0 ? -G.road * 0.5 : G.road * 0.5;
    var p = proj(cx, G.gateTop * 0.45, G.zPass);
    S.hitstop = 0.06;
    S.recoil = 0.55;
    shake(20);
    flash('rgba(255,64,84,.30)', 0.72);
    SFX.play('thud', { pan: lane === 0 ? -0.45 : 0.45 });  /* E(10x r4): 들이받은 쪽에서 쾅 */
    burst(p.x, p.y, 22, '#ffb3bf', 1.1);
    ring(p.x, p.y, '#ff8fa3', 90);
    var base = proj(S.viewX, 0, G.zSquad);
    bigPop(lost ? '−' + lost : '막혔다!', '#ff9aa9', base.x, H * 0.58);
    var pn2 = Math.min(10, Math.max(0, PART_MAX - S.parts.length));  /* F(성능): PART_MAX 우회 방지 */
    for (var i = 0; i < pn2; i++) {
      S.parts.push({
        x: base.x + rnd(-30, 30), y: base.y - 30,
        vx: rnd(-130, 130), vy: rnd(-320, -140),
        life: rnd(0.3, 0.6), max: 0.6, size: rnd(2, 4.2), col: '#ffc3cc'
      });
    }
  }

  /* 게이트를 통과했다 — 뒤쪽 적을 지우거나 뒤로 날려 보내지 않는다.
     게이트 뒤 간격은 updateEnemies가 미리 비워 두므로(뒤쪽 적은 GATE_GAP 밖으로 붙지 않는다)
     통과 순간 그대로 달려오는 흐름이 가장 자연스럽다. 앞서 지나간 적도 충격파에 지워지지 않고
     그대로 교전한다. 여기서는 새 무리가 곧바로 겹쳐 나오지 않게 잠깐만 쉬어 준다. */
  function openGateFlow() {
    S.waveCd = Math.max(S.waveCd, 0.75);
  }

  /* B(탑로드) 병력 급증 카운트업 — 배지 표시 숫자만 before→next로 굴린다.
     실제 S.squad(게이트 식·판정)는 이미 확정값이라 학습 수치와 어긋나지 않는다.
     도중에 다른 증감(피격·보급)이 끼면 squadDispValue가 즉시 실제값으로 복귀한다. */
  function startSquadCountUp(from, to) {
    if (!S) return;
    /* B6: 직전 카운트업이 아직 도는 중이면 실제값이 아니라 지금 화면에 보이는
       숫자에서 이어 굴린다 — 연속 증원(게이트 직후 배럴 등)에서 배지가
       뒤로 점프했다가 다시 오르는 깜빡임을 없앤다. */
    var dispFrom = from, old = S.squadDisp;
    if (old && old.dur > 0 && old.t < old.dur) {
      var ok = clamp(old.t / old.dur, 0, 1);
      var oe = ok * ok * (3 - 2 * ok);
      dispFrom = Math.round(old.from + (old.to - old.from) * oe);
    }
    /* B(7차): 티어 상승(9·19명) 전용 축하 — 종전에는 스프라이트·라벨만 조용히
       바뀌어 눈덩이의 마일스톤이 읽히지 않았다. 링+파편+라벨만 얹고 수치·판정은
       그대로다(전환 팝업과 겹치지 않게 float 알약으로 분산 배치된다). */
    if (to > from && squadVisual(from).tier < squadVisual(to).tier) {
      var tb = proj(S.viewX, 0, G.zSquad);
      var tvis = squadVisual(to);
      ring(tb.x, tb.y - 16, '#' + tvis.rgb.split(',').map(function (v) {
        return ('0' + (+v).toString(16)).slice(-2);
      }).join(''), 92);
      burst(tb.x, tb.y - 34, 26, '#ffe9a8', 1.05);
      float(tb.x, tb.y - 84, '▲ ' + tvis.label + '!', '#ffe9a8', 20, 'gain');
      S.hitstop = Math.max(S.hitstop || 0, 0.05);
    }
    if (dispFrom === to) { S.squadDisp = null; return; }
    /* B6: 지속시간은 변화량의 제곱근에 비례 — +2도 읽히고 +24도 늘어지지 않는다.
       팝(대형·배지 부풀기) 길이를 카운트업과 맞춰 숫자가 멈추는 순간 함께 가라앉는다. */
    var dur = clamp(0.30 + Math.sqrt(Math.abs(to - dispFrom)) * 0.09, 0.36, 0.78);
    S.squadDisp = { from: dispFrom, to: to, t: 0, dur: dur };
    S.squadPopT = dur;
    S.squadPopDur = dur;
    /* B(7차): 팝 진폭을 상대 변화량에 비례 — 종전에는 +2와 ×2(8→16)가 같은
       0.07이라 큰 눈덩이일수록 오히려 밋밋했다. ×2급 증가는 0.105까지 부풀고
       작은 보급은 종전 수준(0.06~0.07)을 유지한다. 감소도 비례해 주저앉는다. */
    var rel = Math.min(1, Math.abs(to - dispFrom) / Math.max(8, dispFrom));
    S.squadPopAmp = to > dispFrom ? 0.06 + 0.045 * rel : -(0.028 + 0.027 * rel);
  }
  function squadDispValue() {
    var d = S && S.squadDisp;
    if (!d || d.to !== S.squad) return S ? S.squad : 0;
    var k = clamp(d.t / d.dur, 0, 1);
    /* B6: easeOutCubic은 초반에 숫자가 몰려 지나가고 끝자리만 기어갔다.
       smoothstep은 중간 속도가 일정해 한 자리씩 읽히고 양끝이 부드럽다. */
    var e = k * k * (3 - 2 * k);
    return Math.round(d.from + (d.to - d.from) * e);
  }

  /* 팝콘 증원 — 새 병사가 대형에 합류한다.
     B(탑로드): 게이트 통과(gateLane 지정)면 병력이 게이트 뒤 빛 속에서
     나타나 앞으로 뛰어들며 커져 뒷줄 새 자리에 착지한다.
     E(10x r3): 출발점을 게이트 레인 안 두 줄 행렬로 고정하고 뒤쪽 개체일수록
     더 먼 z에서 출발시켜, 무작위 점이 아니라 '고른 문에서 병력이 줄지어
     달려와 대형에 붙는' 눈덩이 흐름으로 읽히게 한다. muted(오답인데 증가)는
     금빛 축하 대신 청록으로 차분히 표시한다.
     보급·배럴 등 그 외 증원은 종전처럼 발밑에서 튀어오른다.
     동시 합류 개체는 18기 상한 — 큰 증원도 프레임당 스프라이트 수를 묶는다. */
  function popcornSquad(added, gateLane, before, muted) {
    var base = proj(S.viewX, 0, G.zSquad);
    var vis = squadVisual(S.squad);
    var fit = squadFit(vis);
    var units = squadLayout(vis, base.x, base.y);
    if (!units.length) return;
    var fromGate = gateLane === 0 || gateLane === 1;
    var newSlots = before === undefined ? 0
      : Math.max(0, vis.count - squadVisual(before).count);
    /* E(10x r3): 표시 슬롯이 거의 안 늘어나는 고병력 구간(40→60 등)에서도
       합류 개체 수가 증가량을 대표하게 한다. 종전 식은 +20에도 7기뿐이라
       큰 눈덩이일수록 몸이 모자라 보였다. 상한 16기로 프레임 비용은 묶는다. */
    var cnt = fromGate
      ? clamp(Math.max(newSlots + Math.ceil(Math.max(0, added) / 4),
          Math.ceil(Math.max(0, added) / 2)), 2, 16)
      : clamp(Math.min(Math.ceil(added), 10), 1, 10);
    cnt = Math.min(cnt, Math.max(0, 18 - S.popcorns.length));
    if (cnt <= 0) return;
    /* B6 착지 자리 — 새로 생긴 뒷줄을 우선하되, 같은 자리에 겹쳐 착지하지 않게
       전원을 서로 다른 슬롯에 배정한다(종전 pool 순환은 cnt>pool일 때 같은
       자리에 2~3기가 겹쳐 한 기로 읽혔다). 뒷줄·중앙부터 채워 합류가
       대형 중심에서 바깥으로 퍼지는 순서로 보인다. */
    var order = units.map(function (u, idx) { return idx; }).sort(function (a, b) {
      var ua = units[a], ub = units[b];
      if (ub.row !== ua.row) return ub.row - ua.row;
      return Math.abs(ua.x - base.x) - Math.abs(ub.x - base.x);
    });
    var prefN = clamp(Math.max(newSlots, Math.ceil(cnt * 0.7)), 1, units.length);
    order = order.slice(0, prefN).concat(order.slice(prefN));
    var gateCx = fromGate ? (gateLane === 0 ? -G.road * 0.5 : G.road * 0.5) : 0;
    /* B6+E(10x r3): 시차 총량을 0.34초로 묶는다 — 16기라도 마지막 합류가
       게이트 통과 약 1.06초 안에 끝나 다음 게이트 판단 구간까지 끌지 않는다. */
    var stagger = cnt > 1 ? Math.min(fromGate ? 0.042 : 0.05, 0.34 / (cnt - 1)) : 0;
    for (var i = 0; i < cnt; i++) {
      var slot = order[i % order.length];
      var u = units[slot];
      var ox, oy, h0;
      if (fromGate) {
        /* E(10x r3): 두 줄 행렬 — 짝·홀 개체가 레인 안 좌·우 파일에 서고,
           뒤 순위일수록 먼 z에서 출발해 원근 큐가 생긴다. 출발 x를 착지
           자리 쪽으로 45% 끌어당기던 종전 보정은 레인 출처를 지워서 15%로
           줄였다(확정 뒤 반대쪽에 머물러도 고른 문에서 건너오는 게 보인다).
           시작 키는 출발 z의 원근 배율 그대로 — 작게 태어나 커지는 게 아니라
           먼 병사가 다가오며 커지는 것으로 읽힌다. */
        var fileOff = (i % 2 ? 0.16 : -0.16) * G.road;
        var rank = Math.floor(i / 2);
        var op = proj(gateCx + fileOff + rnd(-G.road * 0.05, G.road * 0.05), 0,
          G.zPass + 250 + rank * 42 + rnd(0, 26));
        ox = lerp(op.x, u.x, 0.15); oy = op.y; h0 = fit.h * op.s * 1.04;
      } else {
        ox = base.x + rnd(-fit.span * 0.55, fit.span * 0.55);
        oy = base.y - 2; h0 = fit.h * rnd(0.6, 0.78);
      }
      S.popcorns.push({
        /* A2(심층): 출발점을 절대 화면좌표가 아니라 분대 기준 오프셋으로 저장.
           합류(최대 약 0.94초) 도중 조향하면 종전 개체는 옛 자리에 남겨진
           출발점에서 늘어나며 날아와 대형과 분리돼 보였다(머즐 dx/dy와 같은 처방).
           착지 목표는 이미 매 프레임 다시 읽으므로 출발점도 함께 따라간다. */
        x: ox, y: oy, odx: ox - base.x, ody: oy - base.y,
        tx: u.x, ty: u.y, slot: slot, unitsN: units.length, fresh: i < newSlots,
        t: -i * stagger, life: fromGate ? 0.72 : 0.58,
        h: h0, h1: u.h * 0.94, gate: fromGate, muted: !!muted, seed: i * 1.7,
        sparked: false, landed: false
      });
    }
    if (fromGate && added > 0) {
      /* 급증 순간 발밑 충격 — 파티클은 burst 내부 상한(PART_MAX)이 묶는다.
         E(10x r3): muted는 금빛 대신 청록 — 늘긴 했지만 축하할 선택은 아니다. */
      var ringCol = muted ? '#8fd8ff' : '#ffe9a8';
      ring(base.x, base.y - 14, ringCol, 54 + Math.min(46, added * 2));
      burst(base.x, base.y - 20, clamp(8 + added, 8, 26), ringCol, 0.9);
      /* E(10x r3): 배지 카운트업을 마지막 합류 착지 시점까지 늘려 숫자가
         몸보다 먼저 최종값에 닿지 않게 한다. 실제 S.squad는 이미 확정값이라
         판정·식 표시는 변하지 않고, 표시 숫자만 합류와 같은 박자로 차오른다. */
      if (added >= 3 && S.squadDisp && S.squadDisp.to === S.squad) {
        var syncDur = clamp(stagger * (cnt - 1) + 0.72 * 0.9, S.squadDisp.dur, 1.0);
        S.squadDisp.dur = syncDur;
        S.squadPopT = syncDur;
        S.squadPopDur = syncDur;
      }
    }
    /* 팝!팝!팝! — 증원 수만큼 연달아 터지는 팝콘 사운드.
       E(10x r4): 소리 개수는 실제 합류 개체(cnt)를 대표하고, 간격은
       시차 총량(stagger×(cnt−1))을 소리 개수에 나눠 몸과 같은 박자로
       끝나게 한다. muted·출발 레인 팬도 연출과 일치시킨다 */
    var pcN = clamp(cnt, 2, muted ? 4 : 7);
    SFX.play('popChain', { n: pcN, muted: !!muted,
      step: cnt > 1 ? stagger * (cnt - 1) / (pcN - 1) : 0.085,
      pan: fromGate ? (gateLane === 0 ? -0.4 : 0.4) : sfxPan(base.x) * 0.7 });
  }

  /* 머리 위 큰 숫자 팝업 — 우선순위(전환·손실 > 아이템·파괴 > 콤보)와
     중복 억제, 사건 위치 근처 빈자리 배치, 동시 등장 시 시간차로 붐빔을 줄인다. */
  function bigPop(text, col, x, y) {
    var cat = /연속 처치|COMBO/.test(text) ? 'combo'
      : /연사|확산|실드|드론|바주카/.test(text) ? 'item'
      : /파괴|폭발|붕괴/.test(text) ? 'break' : 'gate';
    var prio = /→|붕괴|막혔다/.test(text) || /^−/.test(text) ? 3 : cat === 'combo' ? 1 : 2;
    var i, e;
    for (i = S.pops.length - 1; i >= 0; i--) {
      e = S.pops[i];
      /* 분대 전환 '12 → 20' 직후의 '+8!'·'통과!'·'−차이'는 같은 정보 — 생략 */
      if (cat === 'gate' && prio < 3 && (e.prio || 2) >= 3 && e.t >= 0 && e.t < 0.65) return null;
      if (e.cat === cat) {
        if (prio < (e.prio || 2) && e.t < 0.65) return null;  /* 더 중요한 같은 종류를 덮지 않는다 */
        S.pops.splice(i, 1);
      }
    }
    /* 동시 최대 2개 — 낮은 순위가 높은 순위를 밀어내지 못하고, 갓 뜬 팝업은 churn 방지 */
    while (S.pops.length >= 2) {
      var drop = 0;
      for (i = 1; i < S.pops.length; i++) {
        if ((S.pops[i].prio || 2) < (S.pops[drop].prio || 2) ||
            ((S.pops[i].prio || 2) === (S.pops[drop].prio || 2) && S.pops[i].t > S.pops[drop].t)) drop = i;
      }
      if (prio < (S.pops[drop].prio || 2)) return null;
      if (prio === (S.pops[drop].prio || 2) && S.pops[drop].t < 0.35) return null;
      S.pops.splice(drop, 1);
    }
    var py = y === undefined ? H * 0.74 : y;
    /* D(3차): 게이트 팝업을 중앙 하단(0.72H)으로 강제하던 규칙 폐지 — 그 자리가 게이트
       중앙·분대와 겹쳐 팝업이 쌓였다. 앵커가 판단 구간 밖이면 사건 위치를 지키고,
       안이면 좌우 측면 슬롯(빈 쪽 우선)으로 분산한다. */
    /* B(4차): resolve에서도 상단 중앙(전환 앵커 0.30H)에 앉지 않게 배지 띠 아래로 —
       다음 게이트·먼 무리가 그 자리에 있다. 보스 단계만 보스 몸통 위 표시를 허용 */
    var bossPhase = S.phase === 'boss' || S.phase === 'bossIn' || S.phase === 'bossHit' || S.phase === 'bossDown';
    var pyMin = bossPhase ? H * 0.20 : H * 0.44;
    py = clamp(py, pyMin, H * 0.84);
    var px = x === undefined ? W / 2 : x;
    var fs = clamp(W * 0.046, 15, 23) * (prio >= 3 ? 1.04 : prio === 1 ? 0.88 : 1);  /* D(3차): 큰 팝업 축소 */
    var halfW = Math.min(W * 0.46, text.length * fs * 0.34 + 18);
    px = clamp(px, halfW + 6, Math.max(halfW + 6, W - halfW - 6));
    /* B(4차): 슬롯을 가장자리로 넓히고 앵커 높이의 가장자리·상단 측면을 더한다.
       채점은 floatPlace와 같은 규칙(겹침 > 복도·먼 적 > 붐빔·같은 쪽 > 거리) */
    var slots = [[W * 0.17, py], [W * 0.83, py],
      [W * 0.17, H * 0.60], [W * 0.83, H * 0.60],
      [W * 0.17, H * 0.77], [W * 0.83, H * 0.77],
      [W * 0.17, H * 0.47], [W * 0.83, H * 0.47]];
    var cands = [[px, py]];
    for (var k = 0; k < slots.length; k++) cands.push(slots[k]);
    var offs = [[-W * 0.34, 0], [W * 0.34, 0], [-W * 0.24, -34], [W * 0.24, -34],
      [-W * 0.24, 38], [W * 0.24, 38], [0, -58], [0, 58]];
    for (k = 0; k < offs.length; k++) cands.push([px + offs[k][0], py + offs[k][1]]);
    var placed = null, bestScore = 1e9, bestBad = 99, rects = gateJudgeRects(), far = popFarRects();
    for (k = 0; k < cands.length; k++) {
      var cx = clamp(cands[k][0], halfW + 6, Math.max(halfW + 6, W - halfW - 6));
      var cy = clamp(cands[k][1], pyMin, H * 0.86);
      /* 그리기에서 위로 14px 떠오르는 것까지 감안해 판단 구간을 검사한다 */
      var bad = gateJudgeHit(cx, cy - 7, halfW, fs * 0.78 + 7, false, rects) ? 3 : 0;
      for (i = 0; i < S.pops.length; i++) {
        e = S.pops[i];
        if (Math.abs(e.x - cx) < halfW + (e.halfW || 70) && Math.abs(e.y - cy) < 52) bad++;
      }
      for (i = 0; i < S.floats.length; i++) {
        var fl = S.floats[i];
        if ((fl.kind === 'dmg' || fl.kind === 'gain' || fl.kind === 'score') &&
            Math.abs(fl.x - cx) < halfW + 44 && Math.abs(fl.y - cy) < 44) bad++;
      }
      var score = bad * 1000 + Math.hypot(cx - px, cy - py) * popDistW()  /* B(5차): 와이드 화면 거리 정규화 */
        + popZonePenalty(cx, cy, halfW, fs * 0.78, prio >= 3 ? 2 : prio === 2 ? 1 : 0, far)
        + popCrowd(cx, cy) * 90 + popSidePenalty(cx, null);
      if (score < bestScore) { bestScore = score; bestBad = bad; placed = { x: cx, y: cy }; }
    }
    var crowded = bestBad > 0;
    /* 같은 순간에 뜬 팝업 뒤에 오는 낮은 순위는 0.16초 늦춰 순차로 읽히게 한다 */
    var delay = crowded ? 0.24 : 0;
    for (i = 0; i < S.pops.length; i++) if (S.pops[i].t >= 0 && S.pops[i].t < 0.22 && prio <= (S.pops[i].prio || 2)) delay = Math.max(delay, 0.16);
    /* B(4차): 합산 붐빔이면 낮은 순위는 알약이 빠진 뒤에 뜨게 미룬다 (중요 피드백은 즉시) */
    if (prio < 3 && S.floats.length + S.pops.length >= 4) delay = Math.max(delay, 0.30);
    if (prio === 1 && S.floats.length >= 2) delay = Math.max(delay, 0.30);
    popNoteSide(placed.x);
    var pop = {
      x: placed.x, y: placed.y, text: text, col: col || '#ffe9a8',
      t: -delay, life: prio >= 3 ? 0.85 : prio === 1 ? 0.60 : 0.75,  /* D(3차): 수명 단축 */
      cat: cat, prio: prio, halfW: halfW, k: prio >= 3 ? 1.0 : prio === 1 ? 0.82 : 0.92
    };
    S.pops.push(pop);
    return pop;
  }

  /* D(심층2): 배율 대결 설명 한 곳에서 — 오답 카드와 배너가 같은 문구를 쓴다.
     종전 문구("병력 n의 전부인 …")는 조사·표현이 어색했고, 사격 보너스가
     식에 따로 더해진 경우 그 사실을 말하지 않아 증가량 비교와 최종 식이
     어긋나 보였다. */
  function multNote(n) {
    if (!S || !S.gates) return '';
    var mulDef = null, addDef = null;
    S.gates.forEach(function (g) {
      if (!g || !g.def) return;
      if (g.def.op === '×') mulDef = g.def;
      if (g.def.op === '+') addDef = g.def;
    });
    if (!mulDef || !addDef) return '';
    var gain = (mulDef.x - 1) * n;
    var b0 = gateBonusOf(0), b1 = gateBonusOf(1);  /* D: 합산이 아니라 좌·우 따로 — 어느 쪽에 붙은 보너스인지 읽히게 */
    return '×' + D.disp(mulDef.x) + '는 ' + (mulDef.x === 2 ? '지금 병력과 같은 양' : '지금 병력의 절반') +
      '인 <b>' + D.disp(gain) + '</b>만큼 늘고, +' + D.disp(addDef.x) + '는 <b>' + D.disp(addDef.x) +
      '</b>만큼 늘어요. 늘어나는 양이 더 큰 쪽이 정답이에요.' +
      ((b0 || b1) ? ' 사격 보너스(왼쪽 +' + b0 + '·오른쪽 +' + b1 + ')는 식과 따로 더해요.' : '');
  }

  function showFeedBad(code, chosenSide, otherSide, n, cho, oth, noLine) {
    var m = EXTRA_MISS[code] || MISS[code] || { label: '계산 실수', note: '식을 한 단계씩 다시 계산해 보세요.' };
    var note = (code === 'mult-vs-add' && multNote(n)) || m.note;
    var dmg = Math.round((oth - cho) * 10) / 10;
    el.feed.className = 'feed on';
    /* D(심층2): 종전엔 정답 쪽 줄에 "X만큼 작아짐"이 붙어 방향이 거꾸로 읽혔다.
       고른 쪽/정답 쪽 칩 색을 수직선 점 색과 맞춰 어느 점이 어느 식인지 잇는다. */
    el.feed.innerHTML = FEED_X +
      '<div class="ft"><span class="tag">손해</span>' + m.label + '</div>' +
      '<div class="fq"><span class="fd-pick">고른 쪽</span> <b>' + eqOfSide(chosenSide, n, cho) + '</b></div>' +
      '<div class="fq"><span class="fd-ans">정답 쪽</span> <b>' + eqOfSide(otherSide, n, oth) + '</b>' +
      ' — 고른 쪽이 ' + D.disp(Math.abs(dmg)) + ' 작아요</div>' +
      '<p>' + note + '</p>' +
      /* R2(3차개선): 오답 카드가 바로 위에 열리면 카드가 배너를 덮고 수직선까지
         직접 보여 준다 — 배너용 SVG를 한 번 더 만들면 그 프레임에 80ms
         long task가 생겼다(실측). 카드가 같이 뜨는 경우에는 선을 생략한다. */
      (noLine ? '' : numberlineSvg(cho, oth));
    feedShow(6800, true);  /* v111: 읽을 시간 확보 + B영역: 다음 게이트 원거리까지 유지 */
  }

  function showFeedBlocked(chosenSide, n, cho) {
    el.feed.className = 'feed on';
    el.feed.innerHTML = FEED_X +
      '<div class="ft"><span class="tag">막힘</span>장벽을 부수지 못했어요</div>' +
      '<div class="fq">서 있던 쪽 <b>' + eqOfSide(chosenSide, n, cho) + '</b> — 식은 적용되지 않았어요</div>' +
      '<p>장벽은 <b>총으로 부숴야</b> 열려요. 더 유리한 쪽에 붙어 집중 사격하세요.</p>';
    feedShow(6000, true);  /* v111 + B영역: 다음 게이트 원거리까지 유지 */
  }

  /* D(심층2): 정답 피드백 — 늘어날 때만 칭찬하던 종전 방식은 "덜 줄어드는
     쪽"을 고른 정답(음수 비교의 핵심 판단)에 아무 확인도 주지 않았다.
     줄어든 정답·그대로인 정답은 반대쪽 결과와 나란히 보여 주고 조금 더
     오래 띄운다. 늘어난 정답은 전환 팝업과 겹치지 않게 짧은 알약 그대로. */
  function showFeedGood(combo, before, cho, oth) {
    /* D: 우선순위 — 오답·막힘·보스 설명 배너가 떠 있으면 성공 알약이 덮지 않는다 */
    if (el.feed.classList.contains('on') && !el.feed.classList.contains('good')) return;
    var sub = '';
    if (typeof cho === 'number' && typeof before === 'number' && cho < before) {
      sub = '덜 줄어드는 쪽을 골랐어요 · ' + D.disp(before) + ' → ' + D.disp(cho) +
        ' (반대쪽은 ' + D.disp(oth) + ')';
    } else if (typeof cho === 'number' && cho === before && typeof oth === 'number' && oth < cho) {
      sub = '그대로 유지되는 쪽을 골랐어요 · 반대쪽은 ' + D.disp(oth);
    }
    el.feed.className = 'feed on good' + (sub ? ' wide' : '');
    el.feed.innerHTML =
      '<div class="ft">좋아요 · ' + combo + '연속</div>' +
      (sub ? '<div class="fq">' + sub + '</div>' : '');
    feedShow(sub ? 2100 : 1100);
  }

  /* D(심층2): 보스 오답 — 종전엔 정답 식만 보여 줘서 내가 고른 값과 어디서
     갈렸는지 비교할 수 없었고, 배너 시간(6.8초)과 재도전 시작(3초)이 어긋나
     설명이 중간에 잘렸다. 내 답/정답을 수직선까지 나란히 놓고, 재도전
     시작(flowT 4.8초)과 배너 시간을 맞춘다. */
  function showBossFeed(code, q, chosenVal, hintOnly) {
    var m = MISS[code] || { label: '계산 실수', note: '한 단계씩 다시 계산해 보세요.' };
    var hasPick = typeof chosenVal === 'number' && isFinite(chosenVal);
    el.feed.className = 'feed on';
    el.feed.innerHTML = FEED_X +
      '<div class="ft"><span class="tag">반격</span>' + m.label + '</div>' +
      (hintOnly
        ? '<div class="fq">' + bossExprHtml(q.q) + ' — 힌트만 줄게요. 같은 식으로 다시 도전해요</div>'
        : hasPick
        ? '<div class="fq"><span class="fd-pick">내 답</span> <b>' + bossExprHtml(fmtOpt(chosenVal)) + '</b></div>' +
          '<div class="fq"><span class="fd-ans">정답</span> ' + bossExprHtml(q.q) + ' = <b>' + bossExprHtml(fmtOpt(q.a)) + '</b></div>'
        : '<div class="fq">' + bossExprHtml(q.q) + ' = <b>' + bossExprHtml(fmtOpt(q.a)) + '</b></div>' +
          '<div class="fq">식을 한 단계씩 다시 계산해 보세요</div>') +
      (hintOnly ? '<p>힌트 · <b>' + m.label + '</b>' + josaEulReul(m.label) + ' 확인해 보세요.</p>' : '<p>' + m.note + '</p>') +
      /* R3(실플레이): 배너용 작은 수직선(viewBox 320×52, 높이 30px 고정)은
         2열 그리드의 좁은 칸에 들어가며 실효 글자가 4~6px로 줄어 판독 불가였다
         (1280·1920·390·360 모두). 오답 카드와 같은 big 수직선(344×98)을 쓰고
         CSS에서 한 줄 전체 폭으로 펼친다.
         힌트만 주는 첫 오답에는 수직선을 그리지 않는다 — 정답 값·차이가 그대로
         드러나 힌트 취지가 사라졌다(오답 카드와 같은 규칙) */
      (!hintOnly && hasPick && chosenVal !== q.a
        ? numberlineSvg(chosenVal, q.a, { pick: '내 답', ans: '정답', fmt: fmtOpt, big: true }) : '') +
      /* B(10x r4): 설명을 다 읽은 학생이 4.8초를 다 기다리지 않게 —
         배너 안 버튼으로 바로 재도전한다(자동 재도전 시간은 그대로) */
      '<button class="boss-retry" type="button">읽었어요 · 바로 다시 도전 ▶</button>';
    feedShow(hintOnly ? 3200 : 4800);
  }

  /* R3(실플레이): '음수를 더할 때의 방향를 확인해 보세요'처럼 동적 라벨 뒤에
     붙인 목적격 조사가 받침과 어긋났다 — 마지막 글자의 받침으로 을/를을 고른다
     (한글은 받침 유무, ²·³은 '제곱', 숫자는 읽는 소리 기준). */
  function josaEulReul(word) {
    var s = String(word || '');
    if (!s) return '를';
    var c = s.charAt(s.length - 1), code = c.charCodeAt(0);
    if (code >= 0xAC00 && code <= 0xD7A3) return ((code - 0xAC00) % 28) ? '을' : '를';
    if (c === '²' || c === '³') return '을';
    if (c >= '0' && c <= '9') return '013678'.indexOf(c) >= 0 ? '을' : '를';
    return '를';
  }

  /* B(10x r4): 시간 초과 피드백 — 종전엔 토스트 한 줄과 함께 타이머가
     즉시 가득 차서, 왜 반격을 맞았고 같은 식이 이어지는지 읽기 전에
     다음 제한시간이 흘렀다. 정답은 공개하지 않고(오답과 달리 스스로
     풀 여지를 남긴다) 오개념 라벨만 힌트로 준다 — MISS note는 일부
     문항에서 정답을 그대로 말하므로 쓰지 않는다. */
  function showBossTimeoutFeed(q, bonus) {
    var code = null, counts = {};
    (q.opts || []).forEach(function (o) {
      if (!o.code) return;
      counts[o.code] = (counts[o.code] || 0) + 1;
      if (!code || counts[o.code] > counts[code]) code = o.code;
    });
    var m = code && MISS[code];
    el.feed.className = 'feed on';
    el.feed.innerHTML = FEED_X +
      '<div class="ft"><span class="tag">시간 초과</span>보스가 반격했어요</div>' +
      '<div class="fq">' + bossExprHtml(q.q) + ' — 같은 식으로 다시 도전해요</div>' +
      (m ? '<p>힌트 · <b>' + m.label + '</b>' + josaEulReul(m.label) + ' 확인해 보세요.' +
        (bonus ? ' 이번엔 제한시간이 ' + bonus + '초 더 길어요.' : '') + '</p>' : '') +
      '<button class="boss-retry" type="button">바로 다시 도전 ▶</button>';
    feedShow(1800);
  }

  /* B(10x r4): 오답·시간 초과 설명 구간 조기 재도전 — 반격 빔이 닿는
     0.25초와 인지 시간을 지나(0.6초)부터만 허용해, 답을 누른 손의
     잔여 클릭이 설명을 건너뛰지 않게 한다. 일시정지 중에는 불가. */
  function bossRetrySkip() {
    if (!S || paused || wrongHold || S.phase !== 'bossHit' || !S.boss) return false;
    if (S.boss.pending !== 'stay') return false;
    if (S.flowT > (S.boss.stayTotal || 4.8) - 0.6) return false;
    afterBossHit();
    return true;
  }

  /* D(심층2): 수직선 — ① 항상 0을 포함해 큰 수끼리(80 vs 90) 비교하면
     차이가 점 하나로 뭉개졌다. 두 값 주변으로 확대하고 0이 구간 안에 있을
     때만 굵게 표시한다. ② 색은 크기가 아니라 역할(고른 값=붉음,
     정답=청록)로 정한다 — 보스에서는 내 답이 정답보다 클 수 있다.
     ③ 점 라벨에 역할 이름을 붙이고, 스크린리더용 설명도 단다.
     B(10x): 오답 카드(big)는 숫자가 안 읽히던 구조를 고친다. 종전에는
     viewBox 320x52를 CSS 높이 46px에 meet로 끼워 배율이 0.885에 묶였고
     눈금 8.5·라벨 10.5가 실효 7.5px·9.3px로 렌더링됐다(카드 폭이 남아도
     높이가 병목). big는 ① viewBox를 344x98로 키워 글자를 키우고 CSS에서
     높이를 auto로 풀어 폭 기준으로 스케일하게 하고, ② 눈금 간격을 라벨
     폭·개수(최대 9개) 기준으로 골라 겹침 없이 성기게 찍고, ③ 점 라벨을
     알약 배경+연결선으로 올려 축·눈금과 섞이지 않게 하며, 알약끼리
     밀어내도 겹치면 두 줄로 엇갈리게(높이 자동 확장) 배치한다.
     배너·보스(big 아님)는 종전 치수 그대로다. */
  function numberlineSvg(a, b, opt) {
    opt = opt || {};
    var big = !!opt.big;
    var fmt = opt.fmt || D.disp;
    var pickLbl = opt.pick || '고른 값', ansLbl = opt.ans || '정답 값';
    var lo = Math.min(a, b), hi = Math.max(a, b);
    var range = Math.max(hi - lo, 0.5);
    var padV = Math.max(0.75, range * 0.25);
    var min = lo - padV, max = hi + padV;
    if (lo < 0 && hi > 0) { min = Math.min(min, -1); max = Math.max(max, 1); }
    var span = max - min;
    var w = big ? 344 : 320, pad = big ? 24 : 18;
    function X(v) { return pad + (v - min) / span * (w - pad * 2); }
    /* 눈금 간격: big는 라벨이 실제로 겹치지 않는 가장 촘촘한 nice step.
       라벨 폭은 monospace 15.5px 기준 글자당 9.6단위로 어림한다. */
    var step;
    if (big) {
      var steps = [0.5, 1, 2, 5, 10, 20, 50, 100, 200];
      step = steps[steps.length - 1];
      for (var si = 0; si < steps.length; si++) {
        var st = steps[si], cnt = 0, maxLen = 0;
        for (var k = Math.ceil(min / st - 1e-9); k * st <= max + 1e-9; k++) {
          cnt++;
          var len = D.disp(Math.round(k * st * 100) / 100).length;
          if (len > maxLen) maxLen = len;
        }
        if (cnt <= 9 && (w - pad * 2) * st / span >= maxLen * 9.6 + 7) { step = st; break; }
      }
    } else {
      step = span <= 6 ? 1 : span <= 12 ? 2 : span <= 30 ? 5 : span <= 60 ? 10 : 20;
    }
    var pickX = X(a), ansX = X(b);
    var pickTxt = pickLbl + ' ' + fmt(a), ansTxt = ansLbl + ' ' + fmt(b);
    /* big: 점 라벨 알약 배치 — 글자 폭을 어림해 알약 폭을 정하고, 겹치면
       양쪽으로 밀어내며, 그래도 겹치면(가장자리+긴 숫자) 두 줄로 엇갈린다. */
    function estW(txt, fs) {
      var u = 0;
      for (var ci = 0; ci < txt.length; ci++) {
        var ch = txt.charAt(ci), code = txt.charCodeAt(ci);
        if (code >= 0xAC00 && code <= 0xD7A3) u += 1;
        else if (ch >= '0' && ch <= '9') u += 0.58;
        else if (ch === ' ') u += 0.32;
        else if (ch === '.' || ch === '/') u += 0.34;
        else u += 0.62;
      }
      return u * fs;
    }
    var stagger = false, ctr = [pickX, ansX], pw = [0, 0], row = [0, 0];
    if (big) {
      pw = [estW(pickTxt, 16.5) + 22, estW(ansTxt, 16.5) + 22];
      ctr = [clamp(pickX, pw[0] / 2 + 3, w - pw[0] / 2 - 3),
             clamp(ansX, pw[1] / 2 + 3, w - pw[1] / 2 - 3)];
      var li = pickX <= ansX ? 0 : 1, ri = 1 - li;
      var need = (pw[0] + pw[1]) / 2 + 8;
      if (ctr[ri] - ctr[li] < need) {
        var push = (need - (ctr[ri] - ctr[li])) / 2;
        ctr[li] = clamp(ctr[li] - push, pw[li] / 2 + 3, w - pw[li] / 2 - 3);
        ctr[ri] = clamp(ctr[ri] + push, pw[ri] / 2 + 3, w - pw[ri] / 2 - 3);
      }
      if (ctr[ri] - ctr[li] < need) {
        stagger = true;
        row[li] = 0; row[ri] = 1;
        ctr = [clamp(pickX, pw[0] / 2 + 3, w - pw[0] / 2 - 3),
               clamp(ansX, pw[1] / 2 + 3, w - pw[1] / 2 - 3)];
      }
    }
    var axisY = big ? (stagger ? 88 : 60) : 32;
    var h = big ? (stagger ? 126 : 98) : 52;
    var ticks = '';
    for (var tk = Math.ceil(min / step - 1e-9); tk * step <= max + 1e-9; tk++) {
      var v = Math.round(tk * step * 100) / 100;
      var x = X(v), zero = (v === 0);
      var tTop = big ? axisY - (zero ? 13 : 8) : (zero ? 26 : 30);
      var tBot = big ? axisY + (zero ? 13 : 8) : (zero ? 38 : 36);
      ticks += '<line x1="' + x.toFixed(1) + '" y1="' + tTop + '" x2="' + x.toFixed(1) +
        '" y2="' + tBot + '" stroke="' + (zero ? '#8aa3bd' : '#c3d2e2') +
        '" stroke-width="' + (big ? (zero ? 2.4 : 1.6) : (zero ? 1.6 : 1)) + '"/>' +
        '<text x="' + x.toFixed(1) + '" y="' + (big ? axisY + 31 : 48) +
        '" fill="' + (big ? (zero ? '#33465f' : '#52657d') : (zero ? '#5f718c' : '#7d8da6')) +
        '" font-size="' + (big ? 15.5 : 8.5) + '" font-weight="' +
        (big ? (zero ? '800' : '600') : (zero ? 'bold' : 'normal')) +
        '" text-anchor="middle" font-family="monospace">' + D.disp(v) + '</text>';
    }
    var close = Math.abs(pickX - ansX) < 64;
    var dir = a <= b ? -1 : 1;  /* 라벨을 바깥쪽으로 벌리는 방향 */
    var pickLx = big ? ctr[0] : clamp(pickX + (close ? dir * 26 : 0), 34, w - 34);
    var ansLx = big ? ctr[1] : clamp(ansX - (close ? dir * 26 : 0), 34, w - 34);
    var diff = Math.round(Math.abs(b - a) * 100) / 100;
    /* big에서 엇갈린 배치는 차이 라벨 자리가 없어 생략한다(카드 위 손해
       알약이 같은 값을 이미 말해 준다). */
    var diffLbl = (big ? (!stagger && Math.abs(pickX - ansX) >= 88)
                       : Math.abs(pickX - ansX) >= 72)
      ? '<text x="' + ((pickX + ansX) / 2).toFixed(1) + '" y="' + (big ? axisY - 14 : 23) +
        '" fill="#b02a44" font-size="' + (big ? 13.5 : 9) + '" font-weight="bold" ' +
        (big ? 'style="paint-order:stroke;stroke:#fff;stroke-width:3.5px;stroke-linejoin:round" ' : '') +
        'text-anchor="middle">차이 ' + fmt(diff) + '</text>' : '';
    function pointMark(px, lx, rw, pillW, col, fill, txt) {
      if (!big) {
        return '<circle cx="' + px.toFixed(1) + '" cy="32" r="4.5" fill="' + fill +
          '" stroke="#fff" stroke-width="1.2"/>' +
          '<text x="' + lx.toFixed(1) + '" y="13" fill="' + col + '" font-size="10.5" ' +
          'font-weight="bold" text-anchor="middle">' + txt + '</text>';
      }
      var top = 3 + rw * 29;
      return '<line x1="' + px.toFixed(1) + '" y1="' + (axisY - 8) + '" x2="' + lx.toFixed(1) +
        '" y2="' + (top + 27) + '" stroke="' + fill + '" stroke-width="1.6" ' +
        'stroke-dasharray="3 3" opacity="0.55"/>' +
        '<rect x="' + (lx - pillW / 2).toFixed(1) + '" y="' + top + '" width="' + pillW.toFixed(1) +
        '" height="27" rx="13.5" fill="#fff" stroke="' + fill + '" stroke-width="1.8"/>' +
        '<circle cx="' + px.toFixed(1) + '" cy="' + axisY + '" r="7" fill="' + fill +
        '" stroke="#fff" stroke-width="2"/>' +
        '<text x="' + lx.toFixed(1) + '" y="' + (top + 19) + '" fill="' + col +
        '" font-size="16.5" font-weight="800" text-anchor="middle">' + txt + '</text>';
    }
    return '<svg class="nline' + (big ? ' big' : '') + '" viewBox="0 0 ' + w + ' ' + h +
      '" preserveAspectRatio="xMidYMid meet" ' +
      'role="img" aria-label="수직선: ' + pickLbl + ' ' + fmt(a) + ', ' + ansLbl + ' ' + fmt(b) +
      ' — 오른쪽에 있을수록 더 큰 수">' +
      (big ? '<rect x="1" y="1" width="' + (w - 2) + '" height="' + (h - 2) +
        '" rx="12" fill="rgba(255,255,255,.62)" stroke="#f0d3da"/>' : '') +
      '<line x1="' + pad + '" y1="' + axisY + '" x2="' + (w - pad) + '" y2="' + axisY +
      '" stroke="#cbd8e6" stroke-width="' + (big ? 2.2 : 1.2) + '"/>' +
      '<path d="M' + (w - pad) + ' ' + axisY + (big ? ' l-9 -4.5 v9 z' : ' l-6 -3 v6 z') +
      '" fill="#8aa3bd"/>' +
      '<line x1="' + pickX.toFixed(1) + '" y1="' + axisY + '" x2="' + ansX.toFixed(1) +
      '" y2="' + axisY + '" stroke="rgba(226,87,111,.55)" stroke-width="' + (big ? 6 : 3.5) +
      '" stroke-linecap="round"/>' +
      ticks + diffLbl +
      pointMark(pickX, pickLx, row[0], pw[0], '#c23a55', '#e2576f', pickTxt) +
      pointMark(ansX, ansLx, row[1], pw[1], '#1f8a72', '#1f9e8a', ansTxt) +
      '</svg>';
  }

  /* --------------------------------------------------------------- update */
  var last = 0, frameErrN = 0;
  /* E(심층3): 연속 프레임 예외 서킷브레이커 + 상태 정화 + 주기 스윕.
     종전 frameError는 로그와 캔버스 상태 복원뿐이라, update가 같은 자리에서
     매 프레임 던지면(손상된 개체·NaN 전파 등) 화면은 얼어붙은 채 CPU만
     태우고 사용자는 이유도 모른 채 새로고침밖에 할 수 없었다. 또 NaN은
     예외를 던지지 않아 서킷브레이커만으로는 잡히지 않는다 — 그래서
     (a) 연속 오류 24프레임(~0.4초)에서 연출 배열을 비우고 비유한 핵심
     수치를 기본값으로 되돌리는 자가복구를 1회 시도하고, (b) 그래도
     90프레임까지 이어지면 자동 일시정지해 이유를 일시정지 화면에 남긴 뒤
     '계속하기'로 재시도할 수 있게 하며, (c) 정상 프레임 사이에도 2초마다
     NaN 개체·상한을 넘긴 배열을 쓸어내 소프트록(탄 상한에 NaN 탄이
     영원히 앉아 사격이 멈추는 등)과 메모리 누수를 막는다. 정상 플레이
     에서는 스윕이 아무것도 지우지 않는다(상한은 정상 동시 개수의 수 배). */
  var frameErrStreak = 0, frameSeq = 0, ctxLost = false;
  function finiteOr(v, fb) { return (typeof v === 'number' && isFinite(v)) ? v : fb; }
  function keepFiniteZ(arr) {
    if (!arr || !arr.length) return arr;
    var w = 0;
    for (var i = 0; i < arr.length; i++) {
      var e = arr[i];
      if (e && isFinite(e.z) && isFinite(e.x)) arr[w++] = e;
    }
    arr.length = w;
    return arr;
  }
  function capArr(arr, max) {
    if (arr && arr.length > max) arr.splice(0, arr.length - max);  /* 오래된 것부터 버린다 */
  }
  function sanitizeRunState() {
    try {
      unitGradCache = {}; formulaCache = {}; textWCache = {};
      pausedDrawSig = ''; titleDrawSig = '';
      keys.left = false; keys.right = false; keyLast = 0;
      ptr = null; steerVel = finiteOr(steerVel, 0);
      if (!S) return;
      var road = (G && G.road > 0) ? G.road : 0;
      S.px = road ? clamp(finiteOr(S.px, 0), -road, road) : finiteOr(S.px, 0);
      S.viewX = road ? clamp(finiteOr(S.viewX, S.px), -road, road) : finiteOr(S.viewX, S.px);
      if (S.steerTo !== null && S.steerTo !== undefined && !isFinite(S.steerTo)) S.steerTo = null;
      S.squad = clamp(Math.round(finiteOr(S.squad, 12)), 1, SQ_MAX);
      S.score = Math.max(0, finiteOr(S.score, 0));
      S.combo = Math.max(0, finiteOr(S.combo, 0));
      S.maxCombo = Math.max(S.combo, finiteOr(S.maxCombo, 0));
      S.elapsed = Math.max(0, finiteOr(S.elapsed, 0));
      S.dist = Math.max(0, finiteOr(S.dist, 0));
      S.worldT = Math.max(0, finiteOr(S.worldT, 0));
      if (!(S.speed > 0) || !isFinite(S.speed)) {
        try { S.speed = baseSpeed(S.mode === 'campaign' ? 'campaign' : S.mode); }
        catch (e) { S.speed = 320; }
        if (!(S.speed > 0)) S.speed = 320;
      }
      S.gateZ = clamp(finiteOr(S.gateZ, 2600), 0, 4000);
      S.taLeft = Math.max(0, finiteOr(S.taLeft, 0));
      S.hearts = Math.max(0, finiteOr(S.hearts, 0));
      /* E(버그헌트): barT·defT·spreadDue 등이 빠져 있어 NaN이면 배럴·방벽
         스폰과 확산·드론 사격이 영원히 멈췄다(<=0 비교가 NaN에서 거짓) */
      ['hitstop', 'flowT', 'feverT', 'rapidT', 'spreadT', 'droneT', 'rocketT',
       'rocketCd', 'invuln', 'contactCd', 'shake', 'muzzle', 'recoil', 'fireT',
       'waveCd', 'trapT', 'cageT', 'pulseCd', 'volleyT', 'bossVolleyT',
       'killComboT', 'hurtFxT', 'squadPopT', 'barT', 'defT', 'spreadDue',
       'droneDue', 'shieldFlash', 'shieldDeployT', 'shieldBreakT',
       'droneDeployT', 'droneFadeT', 'droneRecoilT', 'resolveT', 'taBeep'
      ].forEach(function (k) {
        S[k] = Math.max(0, finiteOr(S[k], 0));
      });
      if (S.stat) {
        S.stat.total = Math.max(0, finiteOr(S.stat.total, 0));
        S.stat.firstTry = Math.min(S.stat.total, Math.max(0, finiteOr(S.stat.firstTry, 0)));
      }
      if (S.feverT <= 0) S.feverOn = false;
      /* 순수 연출은 통째로 비운다 — 판정·점수·병력에는 닿지 않는다 */
      S.parts = []; S.floats = []; S.rings = []; S.shards = []; S.shocks = [];
      S.pops = []; S.popcorns = []; S.muzzles = []; S.bossImpacts = [];
      S.flash = null; S.pass = null; S.squadDisp = null; S.pulseFx = null;
      if (S.volley && !isFinite(S.volley.t)) S.volley = null;
      /* 판정 개체는 유한한 것만 남긴다(NaN 개체는 영원히 안 죽고 상한을 막는다) */
      keepFiniteZ(S.zs); keepFiniteZ(S.bullets); keepFiniteZ(S.barrels);
      keepFiniteZ(S.defs); keepFiniteZ(S.traps); keepFiniteZ(S.cages);
      keepFiniteZ(S.rockets); keepFiniteZ(S.pods);
      if (S.boss) {
        /* E(버그헌트): 보스 문항 타이머가 NaN이면 시간 초과가 영원히 오지
           않아 소프트록됐고, appear가 NaN이면 보스 기하 전체가 NaN이 됐다 */
        S.boss.maxHp = Math.max(1, finiteOr(S.boss.maxHp, finiteOr(S.boss.hp, 1)));
        if (!isFinite(S.boss.hp)) S.boss.hp = S.boss.maxHp;
        S.boss.appear = clamp(finiteOr(S.boss.appear, 1), 0, 1);
        S.boss.wear = clamp(finiteOr(S.boss.wear, 0), 0, 1);
        if (S.boss.cur) {
          var bt = bossTimeLimit();
          if (!(S.boss.cur.total > 0) || !isFinite(S.boss.cur.total)) S.boss.cur.total = bt;
          S.boss.cur.t = clamp(finiteOr(S.boss.cur.t, S.boss.cur.total), 0, S.boss.cur.total);
        }
      }
    } catch (e) { /* 정화 자체가 던져도 루프는 계속 돈다 */ }
  }
  function sweepRunState() {
    if (!S) return;
    /* NaN 핵심 수치는 예외 없이 게임을 소프트록시키므로 주기적으로 본다.
       E(버그헌트): 종전 목록은 위치·병력·점수뿐이라 flowT(NaN이면 resolve·
       bossHit 전이가 영원히 안 옴)·taLeft(타임어택 무한 연장)·hearts·
       feverT(피버 영구 지속)·보스 문항 타이머의 NaN을 못 잡았다 */
    var coreBad = !isFinite(S.px) || !isFinite(S.viewX) || !isFinite(S.squad) ||
      !isFinite(S.gateZ) || !(S.speed > 0) || !isFinite(S.score) ||
      !isFinite(S.combo) || !isFinite(S.elapsed) || !isFinite(S.flowT) ||
      !isFinite(S.taLeft) || !isFinite(S.hearts) || !isFinite(S.feverT) ||
      !isFinite(S.barT) || !isFinite(S.defT) || !isFinite(S.volleyT) ||
      !isFinite(S.bossVolleyT) ||
      !!(S.boss && (!isFinite(S.boss.hp) || !isFinite(S.boss.appear) ||
        (S.boss.cur && (!isFinite(S.boss.cur.t) || !(S.boss.cur.total > 0)))));
    if (coreBad) {
      sanitizeRunState();
      return;
    }
    keepFiniteZ(S.zs); keepFiniteZ(S.bullets); keepFiniteZ(S.barrels);
    keepFiniteZ(S.defs); keepFiniteZ(S.traps); keepFiniteZ(S.cages);
    keepFiniteZ(S.rockets); keepFiniteZ(S.pods);
    /* 누수 백스톱 — 정상 동시 개수를 한참 넘는 상한이라 평소엔 무동작 */
    capArr(S.parts, PART_MAX); capArr(S.shards, 96); capArr(S.rings, 32);
    capArr(S.shocks, 32); capArr(S.popcorns, 120); capArr(S.pops, 8);
    capArr(S.floats, 32); capArr(S.pods, 32); capArr(S.muzzles, MUZZLE_MAX);
    capArr(S.bossBolts, 64); capArr(S.bossImpacts, 40);
    capArr(S.bullets, BULLET_MAX); capArr(S.zs, 32);
    if (S.xHist) capArr(S.xHist, 64);
  }
  /* F(안정성): update/draw 예외가 나도 루프·화면이 동결되지 않게 한다.
     rAF를 먼저 예약하는 기존 방식만으로는, 예외가 save/restore 사이에서 나면
     캔버스 상태 스택이 프레임마다 쌓이고 globalAlpha·합성 모드가 새어 이후
     모든 프레임이 잘못 그려졌다. update와 draw를 따로 감싸 한쪽 예외가 다른
     쪽까지 막지 않게 하고, draw 예외 시에는 최상위에서 상태 스택을 비우고
     알파·합성·변환을 기본값으로 되돌린다(정상 프레임에서는 아무 일도 없다).
     로그는 첫 예외와 300번째마다만 — 매 프레임 콘솔이 차는 것도 프레임 드랍이다 */
  function frameError(e, isDraw) {
    frameErrN++;
    if (frameErrN === 1 || frameErrN % 300 === 0) {
      try { console.error('[unit2] frame error #' + frameErrN, e); } catch (e2) {}
    }
    if (isDraw && ctx) {
      try {
        for (var i = 0; i < 64; i++) ctx.restore();  /* 빈 스택에서의 restore는 무해하다 */
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      } catch (e3) {}
    }
    /* E(심층3): 연속 오류 서킷브레이커 — 24프레임에서 자가복구 1회,
       90프레임까지 이어지면 자동 일시정지하고 이유를 남긴다(카운터는
       리셋해 '계속하기' 뒤 다시 복구 기회를 준다). 단발 오류는 종전과 동일. */
    frameErrStreak++;
    if (frameErrStreak === 24) {
      sanitizeRunState();
      try { toast('일시적인 오류를 정리했어요 — 계속 진행합니다', 2200, true); } catch (e4) {}
    } else if (frameErrStreak >= 90) {
      frameErrStreak = 0;
      sanitizeRunState();
      if (screen === 'play' && S && !S.done && !paused && !wrongHold) {
        setPaused(true);
        if (el.pauseMeta) el.pauseMeta.textContent += ' · 오류가 반복돼 멈췄어요 — 계속하기를 눌러 다시 시도하세요';
      }
    }
  }
  /* E(7차·성능): 멈춘 화면은 다시 그리지 않는다.
     일시정지·도움말·오답 카드 중에는 update가 동결돼 있는데도 drawPlay가
     매 프레임 전체 장면을 다시 그리고, 그 위에서 backdrop-filter 블러가
     매번 다시 합성됐다(모바일에서 가장 비싼 조합). 캔버스는 마지막 프레임을
     그대로 들고 있으므로, 크기·DPR·배경 로드 상태가 바뀐 경우에만 1회
     다시 그린다. 재개하면 다음 프레임부터 평소대로 그린다. */
  var pausedDrawSig = '';
  var titleDrawSig = '';
  function frame(t) {
    /* 다음 프레임을 먼저 예약 — update/draw에서 예외가 한 번 나도 루프가 영구히 멈추지 않는다 */
    requestAnimationFrame(frame);
    var errBefore = frameErrN;
    /* E(심층3): t가 비유한이면 draw에 NaN 시간이 흘러 모든 맥동·회전이
       NaN으로 굳는다 — 직전 시각으로 대체한다(dt 가드와 같은 취지) */
    var nowMs = isFinite(t) ? t : (last || 0);
    var dt = last ? (nowMs - last) / 1000 : 0.016;
    if (isFinite(t)) last = t;
    /* E(심층3): 캔버스 컨텍스트 소실 중에는 그릴 곳이 없다 — 판을 진행시키지
       않고 복원(contextrestored)을 기다린다. last는 위에서 갱신되므로
       복원 직후 dt가 튀지 않는다 */
    if (ctxLost) return;
    /* 음수·NaN dt가 들어가면 타이머·수명이 NaN으로 전파돼 파티클이 영원히 안 죽는다 — 기본 스텝으로 대체 */
    if (!(dt >= 0)) dt = 0.016;
    /* A(10x-1 템포): 종전 상한 0.05초는 20fps 아래 기기에서 게임 시간 자체를
       실제보다 느리게 흘려 게이트 하나가 수십 초로 늘어졌다. 실제 경과를
       최대 0.25초까지 받아 아래에서 1/30초 이하 서브스텝으로 쪼개 돌리면
       저프레임에서도 템포가 유지되고 물리·판정 안정성도 그대로다. */
    else if (dt > 0.25) dt = 0.25;
    if (screen === 'play' && S) {
      if (!G.img && global.Unit2Art && global.Unit2Art.ready(W, H)) layoutScene();
      if (!paused) {
        pausedDrawSig = '';
        /* E(심층1): update+draw 실측으로 적응형 품질을 판단한다.
           rAF 간격(dt)은 vsync에 묶여 작업량을 알 수 없어 쓰지 않는다 */
        var qT0 = (global.performance && performance.now) ? performance.now() : 0;
        try {
          var remainDt = dt;
          while (remainDt > 0.0001) {
            var stepDt = Math.min(remainDt, 1 / 30);
            update(stepDt);
            remainDt -= stepDt;
            if (paused || wrongHold) break;   /* 오답 카드·일시정지가 열리면 남은 시간은 버린다 */
          }
        } catch (e) { frameError(e, false); }
        try { drawPlay(nowMs / 1000); } catch (e) { frameError(e, true); }
        if (qT0) qualityTick(performance.now() - qT0);
      } else {
        var psig = W + 'x' + H + 'x' + DPR + '|' + (G.img ? 1 : 0);
        if (psig !== pausedDrawSig) {
          pausedDrawSig = psig;
          try { drawPlay(nowMs / 1000); } catch (e) { frameError(e, true); }
        }
      }
    } else if (screen === 'title') {
      pausedDrawSig = '';
      /* 도움말이 타이틀을 덮은 동안, 그리고 모션 축소 설정에서는 타이틀
         아트를 정지 화면으로 1회만 그린다(크기·아트 로드 변화 시에만 갱신).
         모션 축소에서는 시간값을 고정해 별 반짝임·빔 깜빡임·맥동이 멈춘다. */
      var helpOpen = !!(el.help && el.help.classList.contains('on'));
      if (helpOpen || reducedMotion()) {
        var artOk = 0;
        try {
          var ua = global.Unit2Art;
          if (ua) artOk = (ua.ready(TW, TH) ? 1 : 0) + (ua.get().marine.ok ? 2 : 0);
        } catch (e) { artOk = 0; }
        var tsig = TW + 'x' + TH + 'x' + TDPR + '|' + artOk;
        if (tsig !== titleDrawSig) {
          titleDrawSig = tsig;
          try { drawTitle(0.8); } catch (e) { frameError(e, false); }
        }
      } else {
        titleDrawSig = '';
        try { drawTitle(nowMs / 1000); } catch (e) { frameError(e, false); }
      }
    }
    /* E(심층3): 오류 없는 프레임이 한 번이라도 지나면 연속 카운터를 끊고,
       플레이 중 2초마다 NaN 개체·누수 배열을 쓸어낸다 */
    if (frameErrN === errBefore) frameErrStreak = 0;
    if ((++frameSeq % 120) === 0 && screen === 'play' && S && !paused) {
      try { sweepRunState(); } catch (e) { frameError(e, false); }
    }
  }

  function update(dt) {
    if (S.done && S.phase === 'done') { updateFx(dt); return; }
    if (slowT > 0) { slowT -= dt; slowmo = lerp(slowmo, 1, dt * 3.5); } else slowmo = 1;
    /* 히트스톱 — 짧은 순간 세계는 멈추고 파편만 날아간다 */
    var stop = S.hitstop > 0;
    if (stop) S.hitstop = Math.max(0, S.hitstop - dt);
    var d = stop ? 0 : dt * slowmo;
    var gdt = stop ? 0 : dt;
    /* E(타격 동기화): 박자 시계 — 히트스톱 중에도 실시간으로 흘러 일제사격
       박자가 히트스톱마다 뒤로 밀리지 않는다(월드·총알은 그대로 멈춘다).
       슬로모 중에는 월드와 함께 느려져 탄 간격이 유지된다 */
    var beatDt = stop ? dt : d;
    S.worldT = (S.worldT || 0) + d;
    S.elapsed += dt;
    S.dist += S.speed * d;
    /* E: 효과 만료 순간을 소리로 알린다 — 칩이 조용히 사라져 연사가 왜 느려졌는지
       모르는 상황을 줄인다. 여러 효과가 같은 프레임에 끝나도 한 번만 울린다 */
    /* E(타격 동기화): 아이템·피버 지속시간은 히트스톱 중 얼린다 — 월드가
       멈춘 동안 연사 시간이 타 버려 박자 간격이 예고 없이 바뀌지 않게 */
    var expired = false;
    /* C(심층2): 만료 예고 카운트다운 — 칩 soon(1.5초)·피버 배지 low(2.5초)는
       시선이 게이트 숫자에 있을 때 놓치기 쉽고, expire음은 끝난 뒤에야
       울렸다. 드론·피버가 2초/1초를 지나는 순간 틱+알약으로 미리 알린다.
       배럴 연장·재획득으로 시간이 다시 차면 다음 하강 때 자연히 재예고된다 */
    var prevDroneT = S.droneT, prevFeverT = S.feverOn ? S.feverT : 0;
    if (S.rapidT > 0) { S.rapidT = Math.max(0, S.rapidT - gdt); if (!S.rapidT) expired = true; }
    if (S.spreadT > 0) { S.spreadT = Math.max(0, S.spreadT - gdt); if (!S.spreadT) expired = true; }
    if (S.droneT > 0) { S.droneT = Math.max(0, S.droneT - gdt); if (!S.droneT) { expired = true; S.droneFadeT = 0.55; } }  /* F(7차): 순간 소멸 대신 상승하며 물러난다 */
    if (S.rocketT > 0) { S.rocketT = Math.max(0, S.rocketT - gdt); if (!S.rocketT) expired = true; }

    if (S.feverOn) {
      S.feverT -= gdt;
      if (S.feverT <= 0) { endFever(false, true); expired = true; }
    }
    if (!S.done && gdt > 0) {
      var warnBase = null, warnTick = false;
      [2, 1].forEach(function (th) {
        if (prevDroneT > th && S.droneT > 0 && S.droneT <= th) {
          warnBase = warnBase || proj(S.viewX || 0, 0, G.zSquad);
          float(warnBase.x - W * 0.16, warnBase.y - 96, '🛸 드론 ' + th + '초!', '#b7e2ff', 15, 'droneWarn');
          warnTick = true;
        }
        if (prevFeverT > th && S.feverOn && S.feverT <= th) {
          warnBase = warnBase || proj(S.viewX || 0, 0, G.zSquad);
          float(warnBase.x + W * 0.16, warnBase.y - 96, '🔥 피버 ' + th + '초!', '#ffd76a', 15, 'feverWarn');
          warnTick = true;
        }
      });
      if (warnTick) SFX.play('countdown', { n: 3 });
      /* 드론 자연 만료도 무엇이 끝났는지 남긴다 — 공용 expire음만으로는
         연사·확산·피버 중 무엇이 꺼졌는지 구분할 수 없었다 */
      if (prevDroneT > 0 && S.droneT <= 0 && S.floats) {
        var dEnd = proj(S.viewX || 0, 0, G.zSquad);
        float(dEnd.x - W * 0.16, dEnd.y - 96, '🛸 드론 종료', '#9fc6e8', 15, 'droneWarn');
      }
    }
    if (expired && !S.done) SFX.play('expire');
    if (S.mode === 'timeattack') {
      /* D(심층3): 시간이 게이트 한가운데서 끝나면 고른 식이 판정도 없이 버려졌다.
         지금 게이트까지는 마치고 끝낸다(게이트는 저절로 다가와 멈출 수 없으므로
         연장은 게이트 1개분으로 묶인다). resolve 중 만료는 종전대로 즉시 종료. */
      if (!S.taFinal) {
        S.taLeft -= dt;
        /* 타임어택 막판 5초 카운트 — 초가 줄수록 높은 틱 */
        var taSec = Math.ceil(S.taLeft);
        if (taSec <= 5 && taSec > 0 && taSec !== S.taBeep) { S.taBeep = taSec; SFX.play('countdown', { n: 6 - taSec }); }
        if (S.taLeft <= 0) {
          S.taLeft = 0;
          if (S.phase === 'gate') {
            S.taFinal = true;
            toast('⏱ 시간 종료 — 지금 게이트까지만!', 2400, true);
            syncHUD();
          } else { syncHUD(); return endRun('timeattack'); }
        }
      }
      S.speed = baseSpeed('timeattack') * (1 + Math.min(0.4, S.elapsed * 0.008));
    } else if (S.mode === 'endless') {
      S.speed = baseSpeed('endless') * (1 + Math.min(0.75, S.elapsed * 0.014));
    }

    updateFx(stop ? dt : d, d);   /* 총구 섬광 수명은 월드 시간 — 히트스톱 중 총알과 함께 얼어 어긋나지 않는다 */

    if (S.phase === 'gate') {
      updatePlayer(dt);            /* 히트스톱·슬로모 중에도 손은 바로 따라온다 */
      S.gateZ -= S.speed * d;
      /* B영역: 설명 배너가 남아 있어도 게이트 숫자(배지)를 가리는 순간은 없다 —
         배지 윗변(gateHeaderRect.y0, 양쪽 동일)이 배너 아래끝+6px에 닿기 전에
         닫는다. 그전까지는 배지가 배너보다 아래에 있어 숫자가 그대로 보인다. */
      /* C(10x r4): 성공 알약도 예외 없이 같은 규칙 — 넓어진 성공 카드
         (.feed.good.wide)가 다음 게이트 배지까지 남아 덮지 않게 한다 */
      if (el.feed && el.feed.classList.contains('on')) {
        if (feedBottom < 0) feedBottom = el.feed.offsetTop + el.feed.offsetHeight;  /* 리사이즈 뒤 1회만 재측정 */
        var feedRect = gateHeaderRect(0);
        if (feedRect && feedRect.shown &&
            feedRect.y0 <= feedBottom + 6) hideFeed();
      }
      /* C(6차): 코어 보호막 해제 순간을 한 번만 알리고 안내를 확정 단계로 바꾼다 */
      if (!S.gateCoreOpen && S.gateZ <= GATE_CONFIRM_Z && gateChoiceSide() < 0) {
        S.gateCoreOpen = true;
        setPrompt(promptGate());
        toast('보호막 해제 — 조준 레인 장벽을 깨면 선택 확정', 1300);
        SFX.play('tick');
      }
      updateRunner(d, beatDt);
      if (S.gateZ <= G.zPass) resolveGate();
    } else if (S.phase === 'resolve') {
      updatePlayer(dt);            /* 통과·충돌 연출 중에도 좌우 이동은 계속 — 입력이 끊기지 않게 */
      S.flowT -= gdt;
      S.gateZ -= S.speed * d;
      /* v120: 반대쪽 소멸 연출 중에는 게이트 평면을 분대 평면에 고정해
         페이드+수축이 화면에서 보이게 한다(카메라를 지나치며 거대해지는 것 방지) */
      var vanishing = !!(S.gates && ((S.gates[0] && S.gates[0].vanishT > 0) || (S.gates[1] && S.gates[1].vanishT > 0)));
      if (vanishing) S.gateZ = Math.max(S.gateZ, G.zPass);
      S.resolveT = (S.resolveT || 0) + gdt;  /* v104: 시간 기준 강제 퇴장 */
      if (!vanishing && (S.resolveT >= 0.3 || S.gateZ < G.zPass - 120)) S.gateGone = true;
      updateRunner(d, beatDt);
      if (S.flowT <= 0) {
        if (S.dying) { S.dying = false; return endRun('endless'); }
        afterRound();
      }
    } else if (S.phase === 'boss' && S.boss && S.boss.cur) {
      S.boss.cur.t -= gdt;
      /* E: 보스 문항 막판 3초 틱 — 타임어택과 같은 카운트다운 소리로 시간 압박을 알린다 */
      var bSec = Math.ceil(S.boss.cur.t);
      if (bSec <= 3 && bSec > 0 && bSec !== S.boss.cur.beepSec) {
        S.boss.cur.beepSec = bSec;
        SFX.play('countdown', { n: 6 - bSec });
      }
      if (S.boss.cur.t <= 0) bossTimeout();
      updateTimerUI();
      updateBossFire(d, beatDt);
    } else if (S.phase === 'bossHit' && S.boss) {
      S.flowT -= gdt;
      updateTimerUI();   /* E(4차): 답을 고른 순간 막판 맥동을 끈다 */
      updateBossFire(d * 0.55, beatDt * 0.55);
      if (S.flowT <= 0) afterBossHit();
    } else if (S.phase === 'bossIn' && S.boss) {
      S.boss.appear = Math.min(1, S.boss.appear + d * 2.2);  /* B(10x r4): flowT 1.1초에 맞춘 착지 */
      S.flowT -= gdt;
      if (S.flowT <= 0) nextBossQuestion();
      updateBossFire(d * 0.55, beatDt * 0.55);
    } else if (S.phase === 'bossDown' && S.boss) {
      S.boss.appear = Math.max(0, S.boss.appear - d * 0.62);  /* E(6차): flowT 1.7초에 맞춰 가라앉음 — 종전엔 0.77초 만에 사라져 카드까지 빈 화면 */
      S.flowT -= gdt;
      if (S.flowT <= 0) { S.boss.defeated = true; stageClear(); }
    }
    if (S.boss) updateBossFx(d);
    if ((S.phase === 'gate' || S.phase === 'resolve') && S.round) refreshGateLabels();  /* v108: resolve 중에도 버튼 동기화 */
    syncHUDThrottled(dt);
  }

  function bossTimeout() {
    var b = S.boss, cur = b.cur;
    if (!cur || cur.locked) return;
    if (!cur.attempted) { cur.attempted = true; S.stat.total++; S.stat.rows[S.mode === 'campaign' ? S.stageIdx : 0].total++; }
    cur.t = 0;  /* B(10x r4): 타이머를 즉시 되돌리지 않는다 — 0초 동결이 시간 초과를 보인다 */
    cur.beepSec = 0;
    cur.locked = true;
    /* E(버그헌트): 전이를 먼저 확정 — 아래 연출에서 예외가 나도 locked인 채
       'boss'에 갇히지 않는다(아래 중복 대입은 같은 값이라 무해) */
    b.pending = 'stay'; S.phase = 'bossHit'; S.flowT = 1.8; b.stayTotal = 1.8;
    cur.timeouts = (cur.timeouts || 0) + 1;
    /* B(10x r4): 같은 식에서 두 번 시간 초과하면 재도전 제한시간을
       6초 늘린다 — 못 푸는 식에서 −2 반격만 반복되는 교착을 끊는다.
       누적되지는 않는다(상한 = 기본+6초) */
    var bonus = 0;
    if (cur.timeouts >= 2 && cur.total < bossTimeLimit() + 6) {
      bonus = bossTimeLimit() + 6 - cur.total;
      cur.total = bossTimeLimit() + 6;
    }
    /* B(2회차): 오답 반격과 같은 손실 알약·피격 글로우 (실제 감소량만 표시).
       피해 알약이 경쟁 표시 수명을 줄이므로 과열 끊김 알약보다 먼저 띄운다 */
    var prevSquadT = S.squad;
    S.squad = Math.max(1, S.squad - 2);
    var lossT = Math.round((prevSquadT - S.squad) * 10) / 10;
    S.hurtFxT = 0.38; S.hurtFxDir = 0;
    if (lossT > 0) { var tcp2 = proj(0, 0, 520); float(tcp2.x, tcp2.y - 54, '반격 −' + D.disp(lossT), '#ffc2cd', 24, 'dmg'); }
    if (b.overheat > 0) { var osp3 = shieldPoint(); float(osp3.x, osp3.y + 54, '과열 연속 끊김', '#ffab8a', 15, 'overheatCut'); }  /* E(6차) */
    b.overheat = 0;                                /* C: 시간 초과도 과열 연속을 끊는다 */
    breakCombo();  /* C(심층2): 시간 초과 상실 */
    /* B(10x r4): 오답과 같은 bossHit/stay 흐름으로 1.8초 멈춰 힌트
       배너를 읽게 한 뒤 afterBossHit가 같은 식·새 제한시간으로 잇는다.
       반격 빔은 bossHit/stay 전이를 updateBossFx가 감지해 그대로 낸다 */
    b.pending = 'stay';
    b.hitT = 0;
    S.phase = 'bossHit';
    S.flowT = 1.8;
    b.stayTotal = S.flowT;
    el.bossBtns.forEach(function (btn) { btn.disabled = true; });
    setPrompt(bossPromptHtml('시간 초과', cur.q.q, '0'));
    showBossTimeoutFeed(cur.q, bonus);
    syncHUD();
  }

  var timerUiSig = '', timerChip = null, timerTickTotal = NaN;
  function updateTimerUI() {
    if (!el.timerbar.classList.contains('on') || !S.boss || !S.boss.cur) return;
    var r = clamp(S.boss.cur.t / S.boss.cur.total, 0, 1);
    /* F(성능): 값이 그대로인 프레임(bossHit 등)에는 style/class를 다시 쓰지 않는다 */
    var urgent = S.phase === 'boss' && !S.boss.cur.locked && S.boss.cur.t <= 3 && S.boss.cur.t > 0;
    /* B(심층2-3): 숫자 칩·1초 눈금·판정 후 동결 표시까지 같은 서명으로 묶는다 */
    var sec = Math.max(0, Math.ceil(S.boss.cur.t));
    var locked = S.phase !== 'boss' || S.boss.cur.locked;
    var sig = r + '|' + (r < 0.35 ? 1 : 0) + '|' + (urgent ? 1 : 0) + '|' + sec + '|' + (locked ? 1 : 0) + '|' + S.boss.cur.total;
    if (sig === timerUiSig) return;
    timerUiSig = sig;
    el.timerfill.style.transform = 'scaleX(' + r + ')';
    el.timerfill.classList.toggle('low', r < 0.35);
    /* C(10x r5·성능): --tick은 제한시간이 바뀔 때만, 초 칩은 프롬프트 DOM이
       교체됐을 때만 다시 찾는다. 종전에는 보스전 내내 프레임마다
       querySelector+setProperty(같은 값)를 반복했다 */
    if (S.boss.cur.total !== timerTickTotal) {
      timerTickTotal = S.boss.cur.total;
      el.timerbar.style.setProperty('--tick', (100 / S.boss.cur.total) + '%');
    }
    if (!timerChip || !el.prompt.contains(timerChip)) {  /* 칩 부모는 .boss-q span이라 contains로 본다 */
      timerChip = el.prompt.querySelector('.boss-sec');
    }
    var chip = timerChip;
    if (chip) {
      var txt = '⏱ ' + sec + '초';
      if (chip.textContent !== txt) chip.textContent = txt;
      chip.classList.toggle('urgent', urgent);
      chip.classList.toggle('warn', !urgent && !locked && sec <= 5);
      chip.classList.toggle('locked', locked);
    }
    /* E(4차): 막판 3초(카운트다운 틱과 같은 구간)에는 바 자체가 굵어지며 맥동한다.
       비율 기준 low와 달리 절대 시간 기준이라, 제한시간이 긴 문항에서도
       "지금 답해야 한다"는 신호가 소리와 같은 순간에 온다. 답을 고른 뒤
       (bossHit)에는 꺼서 연출 중에도 압박 표시가 남지 않게 한다 */
    el.timerbar.classList.toggle('urgent', urgent);
  }

  var hudT = 0;
  function syncHUDThrottled(dt) {
    if (!(dt >= 0)) return;   /* NaN dt가 hudT를 오염시키면 이후 HUD가 영원히 안 갱신된다 */
    hudT += dt;
    if (hudT < 0.1) return;
    syncHUD();   /* hudT 리셋은 syncHUD가 한다 — 이벤트성 직접 호출 직후의 중복 동기화 방지 */
  }

  /* 값이 실제로 바뀔 때만 DOM에 쓴다 — 같은 textContent 재대입도 텍스트 노드 교체·스타일 무효화를 일으킨다.
     현재 DOM 값과 비교하므로 다른 코드가 먼저 써 둔 값과도 어긋나지 않는다 */
  function setHudText(elm, txt) {
    if (elm && elm.textContent !== txt) elm.textContent = txt;
  }
  /* 포맷 비용(toLocaleString·repeat·D.disp)은 입력값이 바뀔 때만 치른다 */
  var hudScoreV = NaN, hudScoreTxt = '';  /* C(5차): HUD 분대 칩 제거로 분대 캐시도 제거 */
  /* R3(실플레이): 우상단 보스 리본(#boss-tag)의 실측 폭(캔버스 논리 px과 1:1).
     문구가 바뀔 때만 다시 재고, 캔버스 이름판이 리본과 겹치면 이름판을 접는다 */
  var bossTagW = -1, bossTagSig = '';
  function measureBossTag() {
    if (!el.bossTag || !el.bossTag.classList.contains('on')) return 0;
    var sig = el.bossTag.textContent || '';
    if (sig !== bossTagSig || bossTagW < 0) { bossTagSig = sig; bossTagW = el.bossTag.offsetWidth || 0; }
    return bossTagW;
  }
  var hudHeartsV = NaN, hudHeartsTxt = '', hudDotsStages = null, hudDotsStage = -1, hudProgTxt = null;  /* D: 진행도 캐시 */
  function syncHUD() {
    if (!S) return;
    hudT = 0;
    /* C(5차): 현재 분대 수는 하단 배지(drawSquadBadge)가 전담한다. HUD 칩의
       저병력(3 이하) 경고는 하단 배지의 붉은 테두리·숫자로 옮겼다. */
    /* E(4차): 피버 배지에 남은 시간을 같이 적는다 — 캔버스 발밑 아크만으로는
       게이트 숫자를 보는 동안 피버가 언제 꺼지는지 알 수 없었다.
       막판 2초는 low로 색이 바뀌어 만료 예고가 된다(아크의 주황 전환과 동일 구간) */
    if (el.feverBadge && S.feverOn) {
      setHudText(el.feverBadge, feverBadgeText(Math.max(0, S.feverT)));
      el.feverBadge.classList.toggle('low', S.feverT < 2.5);  /* 4회차: 막판 경고 앞당김 */
    }
    if (S.score !== hudScoreV) { hudScoreV = S.score; hudScoreTxt = S.score.toLocaleString(); }
    setHudText(el.score, hudScoreTxt);
    if (el.hudLevel) {
      var li = levelInfo();
      setHudText(el.hudLevel, li.name);
      var lvTitle = li.name + ' · ' + li.tag;
      if (el.hudLevel.getAttribute('title') !== lvTitle) el.hudLevel.setAttribute('title', lvTitle);
    }
    if (el.hudTime && S.mode === 'timeattack') {
      el.hudTime.classList.add('on');
      setHudText(el.hudTime, S.taFinal ? '⏱ 마지막 게이트' : '⏱ ' + S.taLeft.toFixed(1));
      el.hudTime.classList.toggle('hot', S.taLeft < 10);
    } else if (el.hudTime && S.mode === 'endless') {
      el.hudTime.classList.add('on');
      if (S.hearts !== hudHeartsV) {
        hudHeartsV = S.hearts;
        hudHeartsTxt = '♥'.repeat(Math.max(0, S.hearts)) + '♡'.repeat(Math.max(0, 3 - S.hearts));
      }
      setHudText(el.hudTime, hudHeartsTxt);
      el.hudTime.classList.remove('hot');
    }
    /* D(7차): 태그 숫자도 착탄까지 표시 겹 수(_fxHp) 유지 */
    if (S.boss) setHudText(el.bossShield, String(Math.max(0, S.boss._fxHp === undefined ? S.boss.hp : Math.max(S.boss.hp, S.boss._fxHp))));
    /* B(심층2-3): 과열 진행을 태그에도 — 캔버스 핍은 실드 아래 작게 있어
       식·선택지를 보는 눈이 닿지 않았다. 점화 전에는 몇 겹 더 깨면
       과열인지, 점화 후에는 3연속 중 몇 번째인지를 같은 자리에서 말한다 */
    if (S.boss && el.bossTagOh) {
      var ohTxt = '';
      if (S.boss.overheatOn) {
        var ohN2 = clamp(S.boss.overheat || 0, 0, 3);
        ohTxt = '🔥 ' + '●'.repeat(ohN2) + '○'.repeat(3 - ohN2) + (ohN2 >= 2 ? ' 다음 정답 폭발' : '');
      } else if (S.stageIdx >= 4 && S.boss.hp > Math.ceil(S.boss.maxHp / 2)) {
        ohTxt = '과열까지 ' + (S.boss.hp - Math.ceil(S.boss.maxHp / 2)) + '겹';
      }
      setHudText(el.bossTagOh, ohTxt);
      var ohDisp = ohTxt ? '' : 'none';
      if (el.bossTagOh.style.display !== ohDisp) el.bossTagOh.style.display = ohDisp;
      if (el.bossTagMax) setHudText(el.bossTagMax, '/' + S.boss.maxHp + '겹');
      if (el.bossTagName) setHudText(el.bossTagName, S.boss.name.replace(/^보스 · |^최종 보스 · /, ''));
    }
    if (S.mode === 'campaign' && el.hudDots) {
      /* 예전에는 0.1초마다 map+join으로 문자열을 만들고 innerHTML을 읽어(직렬화) 비교했다.
         스테이지 배열·현재 위치가 그대로면 문자열 자체를 만들지 않는다.
         firstChild 확인은 다른 코드가 hudDots를 비운 경우(startMode) 다시 채우기 위함 */
      var stages = stagesOf();
      if (stages !== hudDotsStages || S.stageIdx !== hudDotsStage || !el.hudDots.firstChild) {
        hudDotsStages = stages;
        hudDotsStage = S.stageIdx;
        el.hudDots.setAttribute('aria-label', '스테이지 진행도 ' + (S.stageIdx + 1) + ' / ' + stages.length);
        el.hudDots.innerHTML = stages.map(function (s, i) {
          return '<span class="pdot ' + (i < S.stageIdx ? 'done' : i === S.stageIdx ? 'on' : '') + '"></span>';
        }).join('');
      }
    }
    /* D: 스테이지 안 진행도 — 점(dot)·난이도 칩이 숨겨진 뒤로는 게이트가
       몇 개 남았는지 알 길이 없었다(사이드 패널은 초광폭 전용).
       보스전은 실드 태그가 전담하므로 '보스전'으로만 바꾼다 */
    if (el.hudProg) {
      var progTxt;
      if (S.boss && S.mode === 'campaign') progTxt = '보스전';
      else if (S.mode === 'campaign' && S.stage) progTxt = '게이트 ' + Math.max(1, Math.min(S.ri + 1, S.stage.rounds.length)) + '/' + S.stage.rounds.length;
      else progTxt = '게이트 ' + Math.max(1, S.ri + 1);
      if (progTxt !== hudProgTxt) { hudProgTxt = progTxt; el.hudProg.textContent = progTxt; }
    }
    syncFxChips();
    /* C(10x r4): 효과 칩 줄은 캔버스 왼쪽 위에 떠 있어, 게이트가 가까워져
       배지 윗변이 칩 줄 아래끝까지 올라오면 왼쪽 식 숫자를 덮었다.
       그 구간만 칩을 비워(park.css .quiet) 판단 숫자를 온전히 남긴다.
       칩이 두 줄로 감긴 경우까지 실제 높이로 재므로(0.1초 스로틀이라
       레이아웃 읽기 1회) 한 줄일 때는 더 늦게까지 칩이 보인다.
       피버 남은 시간은 HUD 배지가 계속 보여 준다 */
    if (el.fxRow) {
      var fxQuiet = false;
      if (S.phase === 'gate' && ctx && el.fxRow.classList.contains('on')) {
        var fxRect = gateHeaderRect(0);
        fxQuiet = !!(fxRect && fxRect.shown && fxRect.y0 <= el.fxRow.offsetHeight + 12);
      }
      el.fxRow.classList.toggle('quiet', fxQuiet);
    }
    syncPanels();
    updateCoach();  /* C(심층3): 0.1초 스로틀 HUD에 얹어 코치 단계·병력 표기를 갱신 */
  }

  /* 아이템 효과 배지 — 남은 시간이 보이는 칩 */
  var fxSig = '';
  function syncFxChips() {
    if (!el.fxRow) return;
    /* E(4차): 만료 1.5초 전부터 칩 테두리가 붉어진다 — 만료음(expire)은 끝난
       뒤에야 울려서, 연사·확산이 곧 끊길 것을 미리 알고 위치를 잡을 수 없었다.
       실드는 시간제가 아니라 제외한다 */
    var soon = function (t) { return t <= 1.5 ? ' soon' : ''; };
    /* C(심층2): 칩 배경을 남은 비율만큼 채운 그라데이션으로 — 숫자(toFixed)를
       읽지 않아도 한눈에 얼마나 남았는지 보인다. 레이아웃은 그대로다 */
    var bar = function (t, total, rgb) {
      var pct = Math.round(clamp(t / total, 0, 1) * 100);
      /* R3(실플레이): background 단축 속성이 칩의 흰 배경까지 통째로 덮어,
         반투명 채움(rgba .34)이 다크 플레이 배경 위에서 어두운 갈색으로 비쳤다
         (연사 3.3s 같은 남은 시간 숫자가 어두운 바탕에 얹혀 읽기 어려웠다).
         흰 바탕을 깔고 그 위에 채움을 얹어 채운 부분도 밝은 파스텔로 유지한다 */
      return ' style="background:linear-gradient(90deg,rgba(' + rgb + ',.34) ' + pct + '%,#fff ' + pct + '%);background-color:#fff"';
    };
    var parts = [];
    /* D: 콤보는 다음 게이트 판단에 쓰이는 상태(2연속이면 다음 정답이 피버)인데
       순간 팝업으로만 보였다 — 효과 칩 줄에 상시로 둔다.
       C(심층2): 종전 '유지 중'은 피버가 시간 만료로 꺼진 뒤(콤보 3+ 유지)에도,
       2연속+피버 중에도 똑같이 떠서 상태를 거짓으로 전했다. 실제 상태로 나눈다 */
    if (S.combo >= 2) {
      /* C(10x r4): 피버 남은 시간은 HUD 배지가 전담한다 — 칩까지 같은 초를
         세면 칩 줄이 길어져 왼쪽 게이트 배지를 덮는 폭만 넓어진다.
         칩은 배지에 없는 정보(연속 수·다음 정답 예고)만 남긴다 */
      var comboNote = S.feverOn ? ''
        : S.combo === 2 ? '다음 정답 FEVER' : '다음 정답 FEVER 재점화';
      parts.push('<span class="fx-chip combo"><i>🔥</i>' + S.combo + '<span class="fx-lb">연속</span>' +
        (comboNote ? '<b class="fx-note">' + comboNote + '</b>' : '') + '</span>');
    }
    if (S.rapidT > 0) parts.push('<span class="fx-chip rapid' + soon(S.rapidT) + '"' + bar(S.rapidT, 5, PICKUP_META.rapid.rgb) + '><i>⚡</i><span class="fx-lb">연사</span><b>' + S.rapidT.toFixed(1) + 's</b></span>');
    if (S.spreadT > 0) parts.push('<span class="fx-chip spread' + soon(S.spreadT) + '"' + bar(S.spreadT, 5, PICKUP_META.spread.rgb) + '><i>🔫</i><span class="fx-lb">확산</span><b>' + S.spreadT.toFixed(1) + 's</b></span>');
    if (S.shield) parts.push('<span class="fx-chip shield"><i>🛡️</i><span class="fx-lb">실드</span><b>1회 방어</b></span>');
    if (S.droneT > 0) parts.push('<span class="fx-chip drone' + soon(S.droneT) + '"' + bar(S.droneT, DRONE_T, PICKUP_META.drone.rgb) + '><i>🛸</i><span class="fx-lb">드론</span><b>' + S.droneT.toFixed(1) + 's</b></span>');
    if (S.rocketT > 0) parts.push('<span class="fx-chip rocket' + soon(S.rocketT) + '"' + bar(S.rocketT, ROCKET_T, PICKUP_META.rocket.rgb) + '><i>🚀</i><span class="fx-lb">바주카</span><b>' + S.rocketT.toFixed(1) + 's</b></span>');
    /* C: ④ 광역 펄스 쿨타임 칩 — 기존 rocket 칩 스타일 재활용(CSS 무수정) */
    if (S.mode === 'campaign' && S.stageIdx >= 3 && (S.phase === 'gate' || S.phase === 'resolve')) {
      /* C(6차): 적 없음/게이트 근접으로 발사가 미뤄지는 동안 0.3s가 고착돼
         보이던 문제 — 그 구간은 '준비됨'으로 읽히게 한다 */
      var pcd = Math.max(0, S.pulseCd || 0), pReady = pcd <= 0.35;
      /* B(심층2-2): 칩이 실제 발사 조건과 같은 말을 하게 한다. 종전에는
         resolve(쿨다운 정지)에서도 초가 그대로 보이고, 적 없음·게이트
         근접으로 연기 중인데도 '준비됨'이라 곧 터질 것처럼 읽혔다 */
      var pN = pulseTargets().length;
      var pTxt = S.phase !== 'gate' ? '대기 중'
        : S.pulseWarned ? '발사 임박 · ' + pN + '기'
        : !pReady ? pcd.toFixed(1) + 's'
        : (S.gateZ - S.speed * Math.max(0, pcd)) <= G.zPass + 560 ? '게이트 뒤 발사'
        : pN ? '준비됨 · ' + pN + '기' : '적 대기';  /* D(10x-4): 대상 수+발사 시점 예측 */
      parts.push('<span class="fx-chip rocket' + (pReady || S.pulseWarned ? '' : soon(pcd)) + '"><i>💥</i><span class="fx-lb">펄스</span><b>' +
        pTxt + '</b></span>');
    }
    var html = parts.join('');
    if (html === fxSig) return;
    fxSig = html;
    el.fxRow.innerHTML = html;
    el.fxRow.classList.toggle('on', !!html);
  }

  /* PC 사이드 대시보드 — 현재 스테이지와 연계된 부호 공식·진행도·티어 */
  var GUIDE_ROWS = [
    { badge: '①', title: '부호는 방향', rows: [['+a', '오른쪽으로 a'], ['+(−a) = −a', '왼쪽으로 a'], ['−(−a) = +a', '두 번 뒤집혀 오른쪽']] },
    { badge: '②', title: '뺄셈은 방향 뒤집기', rows: [['−(−a) = +a', '두 번 뒤집기'], ['−(+a) = −a', '한 번 뒤집기'], ['a − (−b) = a + b', '부호가 바뀈다']] },
    { badge: '③', title: '곱셈·나눗셈의 부호', rows: [['(−)×(−) = (+)', '음수끼리'], ['(−)÷(−) = (+)', '나눗셈도 같다'], ['÷(1/2) = ×2', '역수 곱']] },
    { badge: '④', title: '혼합계산 순서', rows: [['× ÷ 먼저', '그다음 + −'], ['(−2)² = +4', '괄호까지 제곱'], ['−2² = −4', '앞 부호는 남는다']] },
    { badge: '⑤', title: '오개념 총정리', rows: [['(−2)² ≠ −2²', '4 vs −4'], ['−1/2 < −1/3', '수직선 오른쪽이 크다'], ['0 × a = 0', '결과는 0 · 분대 1명만 남아요']] }
  ];
  var guideSig = -1, progSig = '', tierSig = '', runSig = '';

  /* E(7차·성능): 사이드 패널은 park.css에서 1680px 이상에서만 보인다
     (900px 이상 숨김 → 1680px 이상 복원). 그 아래 폭에서는 0.1초마다
     HTML 문자열·toLocaleString을 만들고 숨은 DOM과 비교하는 일이 전부
     헛수고라 통째로 건너뛴다. 폭이 커져 패널이 나타나면 다음 동기화에서
     기존 시그니처 비교가 그대로 채워 넣는다. */
  var sideMq = null;
  try {
    if (typeof global.matchMedia === 'function') sideMq = global.matchMedia('(min-width: 1680px)');
  } catch (e) { sideMq = null; }
  function syncPanels() {
    if (!S) return;
    if (sideMq && !sideMq.matches) return;
    /* ── 좌: 부호 가이드 ── */
    var gi = S.mode === 'campaign' ? clamp(S.stageIdx, 0, GUIDE_ROWS.length - 1) : clamp(2 + Math.floor(S.elapsed / 45), 0, GUIDE_ROWS.length - 1);
    if (el.sideGuide && guideSig !== gi) {
      guideSig = gi;
      var gr = GUIDE_ROWS[gi];
      if (el.sideGuideStage) el.sideGuideStage.textContent = gr.badge + ' ' + gr.title;
      el.sideGuide.innerHTML = gr.rows.map(function (r, i) {
        return '<div class="pk-f' + (i === 0 ? ' cur' : '') + '"><b>' + r[0] + '</b><span>' + r[1] + '</span></div>';
      }).join('');
    }
    /* ── 좌: 진행도 ── */
    var rounds = (S.mode === 'campaign' && S.stage) ? S.stage.rounds.length : 0;
    var hp = S.boss ? Math.max(0, S.boss.hp) : null;
    var list = [];
    if (rounds) {
      for (var i2 = 0; i2 < rounds; i2++) {
        list.push('<i class="' + (i2 < S.ri ? 'done' : (i2 === S.ri ? 'on' : '')) + '"></i>');
      }
    }
    var badge = S.stage ? S.stage.badge : (S.mode === 'timeattack' ? '⏱' : '∞');
    var name = S.stage ? S.stage.name : MODES[S.mode].label;
    var html = '<div class="pk-prog-top"><b>' + badge + '</b><span>' + name + '</span></div>';
    if (list.length) html += '<div class="pk-dots">' + list.join('') + '</div>';
    html += '<div class="pk-stat"><span>게이트</span><b>' + Math.min(S.ri + 1, rounds || 99) + '<small>/' + (rounds || '∞') + '</small></b></div>';
    if (hp !== null) html += '<div class="pk-stat"><span>보스 실드</span><b>' + hp + '<small>겹</small></b></div>';
    html += '<div class="pk-stat"><span>현재 점수</span><b>' + S.score.toLocaleString() + '</b></div>';
    /* 최고 점수·최대 콤보는 지금 모드의 기록으로 — 타임어택 중에 스테이지 최고 점수가 뜨던 문제 */
    var bestScore = S.mode === 'timeattack' ? (save.timeattack.score || 0)
      : (S.mode === 'endless' ? (save.endless.score || 0) : (pBest().score || 0));
    var bestCombo = S.mode === 'campaign' ? (pBest().combo || 0) : 0;
    html += '<div class="pk-stat"><span>최고 점수</span><b>' + bestScore.toLocaleString() + '</b></div>';
    html += '<div class="pk-stat"><span>최대 콤보</span><b>' + Math.max(S.maxCombo, bestCombo) + '</b></div>';
    if (el.sideProgress && html !== progSig) { progSig = html; el.sideProgress.innerHTML = html; }
    var rp = S.stat.total ? Math.round(S.stat.firstTry / S.stat.total * 100) : 0;
    var rh = '<div class="pk-kv"><span>정답</span><b>' + S.stat.firstTry + '<small> / ' + S.stat.total + '</small></b></div>' +
      '<div class="pk-kv"><span>정답률</span><b>' + rp + '%</b></div>' +
      '<div class="pk-kv"><span>연속 콤보</span><b>' + S.combo + '</b></div>' +
      '<div class="pk-kv"><span>최대 콤보</span><b>' + S.maxCombo + '</b></div>';
    if (el.sideRun && rh !== runSig) { runSig = rh; el.sideRun.innerHTML = rh; }
    /* ── 우: 분대 티어 ── */
    var tier = squadVisual(S.squad).tier;
    var th = '<div class="pk-tier ' + (tier === 0 ? 'on' : '') + '"><b>해병</b><span>1~8 · 2~3탄</span></div>' +
      '<div class="pk-tier ' + (tier === 1 ? 'on' : '') + '"><b>정예</b><span>9~18 · 5~7탄</span></div>' +
      '<div class="pk-tier ' + (tier === 2 ? 'on' : '') + '"><b>메카</b><span>19+ · 10~11탄 대형 화망</span></div>';  /* B(탑로드): 탄줄기 병력 비례 표기 */
    if (el.sideTier && th !== tierSig) { tierSig = th; el.sideTier.innerHTML = th; }
  }

  /* --------------------------------------------------------- 전투/웨이브 */
  /* 광고 버전 좀비 서바이벌의 손맛 —
     · 지평선(z 1760~2090)에서 왼쪽/오른쪽 레인을 따라 6~10마리 '무리'가 줄지어 몰려온다
     · 분대는 적이 있든 없든 정면으로 쉴 새 없이 연사한다 (조준 자동 호밍 없음)
     · 총알은 도로 위를 직진하고, 총알 x와 적 x가 겹친 채 z가 만나면 명중한다
     → 플레이어가 직접 좌우로 서서 그 레인의 적을 쏘는 진짜 에임 */

  var WAVE_Z = 2060;                 /* G7: 무리가 나타나는 지평선 z — 종전 1760에서 후퇴시켜 중간 팝인 제거(원거리 가속·웨이브 간격으로 도달 보정) */
  var WAVE_ROW = 300;  /* v112: 먼 무리 행 간격 최종 확대 */  /* v110: 먼 무리 행 간격 확대 */  /* v109: 원거리 무리 세로 겹침 완화 */  /* v107: 중앙 열 세로 겹침 완화 */  /* v103: 줄 간격 소폭 확대 (스폰 수·수치 무변경) */
  var BULLET_SPEED = 2600;           /* 총알 z 속도(월드 px/초) */
  var BULLET_TAIL = 320;   /* v2.1: 궤적 잔상 길게 */             /* 화면에 보이는 탄 뒤끌(월드) */
  var BULLET_END = 1250;             /* 사거리 — 이 z를 넘으면 사라진다(저 멀리 저격 방지) */
  var MUZZLE_UP = 0.60;              /* 총구 높이 = 유닛 키 × 0.60 */
  var BULLET_MAX = 96;               /* B(탑로드): 동시 총알 상한 — 피버+연사+최대 병력에서도 프레임 보호 */
  var MUZZLE_MAX = 30;               /* B(탑로드): 동시 머즐 플래시 상한 */

  /* E(타격 동기화)+B(눈덩이) 통합: 일제사격 박자는 병력·티어와 무관하게
     고정(VOLLEY_IV=기존 티어 간격 중간값). 병력이 늘면 박자가 빨라지는 대신
     한 박자의 탄 밀도(streams, B의 병력 비례 최대 11줄기)만 는다.
     박자가 바뀌는 건 연사·피버뿐이며 위상은 비율로 이어진다. */
  var VOLLEY_IV = 0.14;
  function fireBaseInterval(vis) { return VOLLEY_IV; }
  function fireInterval(vis) {
    var mult = (S.feverOn ? 1.75 : 1);
    if (S.rapidT > 0) mult *= 1.95;          /* 연사 아이템 — 약 2배 */
    return VOLLEY_IV / mult;
  }
  function alienBaseH(type) {
    var k = G.scl || 1;
    return (type === 'big' ? 152 : (type === 'shield' ? 128 : (type === 'drone' ? 86 : 108))) * k;   /* v2.1: 적 확대 */
  }
  function alienAspect(type) {
    return type === 'big' ? 1.172 : (type === 'shield' ? 0.586 : (type === 'drone' ? 1.675 : 0.761));
  }

  function updateRunner(d, beatDt) {
    /* v2: 분대 발밑 먼지 — 달리는 접지감.
       E(10x 속도감): 종전 먼지는 vy 8~30으로 거의 제자리에서 가라앉아
       '바닥이 뒤로 흐른다'는 신호가 없었다. 실제 속도에 비례해 화면
       아래·바깥(카메라를 스쳐 지나는 방향)으로 튀는 짧은 스트릭을
       먼지와 함께 뿌린다. 판정·속도 수치는 무변경, 연출 전용. */
    S.dustT = (S.dustT || 0) - d;
    if (S.dustT <= 0 && S.phase === 'gate') {
      var rmDustP = reducedMotion();
      S.dustT = rmDustP ? 0.09 : 0.065;
      if (S.parts.length < PART_MAX - 1) {  /* F(성능): PART_MAX 우회 방지 */
        var dSide = Math.random() < 0.5 ? -1 : 1;
        var dp = proj(S.viewX + dSide * rnd(14, 34), 0, G.zSquad + rnd(-8, 30));
        var dVy = rnd(70, 130) * clamp(S.speed / 360, 0.8, 1.5);
        if (!rmDustP) {
          S.parts.push({ x: dp.x, y: dp.y, vx: dSide * rnd(26, 64), vy: dVy,
            life: rnd(0.26, 0.42), max: 0.42, size: rnd(1.3, 2.1),
            col: S.feverOn ? '#ffd9a0' : '#a8dcf5', streak: true });
        }
        S.parts.push({ x: dp.x, y: dp.y, vx: dSide * rnd(8, 24), vy: dVy * 0.45,
          life: rnd(0.3, 0.5), max: 0.5, size: rnd(2, 4.6), col: 'rgba(150,190,225,.5)' });
      }
    }
    updateWaves(d);
    updateDefs(d);
    fire(beatDt === undefined ? d : beatDt);
    updateEnemies(d);
    updateBarrels(d);
    updateTraps(d);
    updateRockets(d);
    updateStageFeatures(d);                        /* C: 캡슐·펄스 — 총알 판정 전에 자리 잡는다 */
    updateBullets(d);
  }

  /* 레인별 웨이브 — 게이트 판정·보스 중에는 새 무리를 풀지 않는다 */
  function updateWaves(d) {
    if (S.waveWarn && S.waveWarn.t > 0) S.waveWarn.t = Math.max(0, S.waveWarn.t - d);  /* A(심층3): 진입 예고 수명 */
    if (S.pickupWarns && S.pickupWarns.length) {   /* C-items: 아이템 예고 수명 */
      for (var pwi = S.pickupWarns.length - 1; pwi >= 0; pwi--) {
        S.pickupWarns[pwi].t -= d;
        if (S.pickupWarns[pwi].t <= 0) S.pickupWarns.splice(pwi, 1);
      }
    }
    S.barT -= d;
    if (S.barT <= 0) {
      /* C-items: 종전에는 동시 상한(3)에 걸리면 타이머를 통째로 다시 굴려
         한 주기(평균 6.65초)가 조용히 사라졌고, 배치 실패 재시도도 1.2초였다.
         상한이면 자리가 빌 때까지 0.9초 간격으로, 배치 실패면 0.7초 뒤에
         다시 시도하고, 성공했을 때만 다음 주기(평균 6.65→6.15초)를 굴린다 */
      if (S.barrels.length >= 3) S.barT = 0.9;
      else if (spawnBarrel(0) === false) S.barT = 0.7;
      else S.barT = rnd(4.7, 7.6);
    }
    /* 사격 파괴형 에너지 방벽 */
    S.defT -= d;
    if (S.defT <= 0) {
      S.defT = rnd(10.2, 15.2);   /* G7: 방벽 원거리 스폰 접근(약 1.8초)만큼 주기 축소 */
      /* D: 리스크 라운드는 설계된 장애물 하나만 — 무작위 방벽이 겹치지 않게 쉰다 */
      if (S.phase === 'gate' && !S.defs.length && !S.riskRound && spawnBarricade() === false) S.defT = 1.5;
    }
    if (S.phase !== 'gate') return;
    S.waveCd -= d;
    if (S.waveCd > 0) return;
    if (S.zs.length >= (S.squad <= 8 ? 16 : 22)) return;  /* B(10x-1): 병력 적을 때 물량 상한 낮춤 */   /* v2.1: 물량전 */        /* 필드에 이미 무리가 쌓였으면 쉬어 간다 */
    spawnWave();
  }

  /* v113: 정면·중앙 위주 — 양옆 레인 무리는 가끔만 (괴물이 양옆에서 나오는 인상 완화) */
  function nextWaveLane() {
    var r = Math.random();
    if (r < 0.55) return 0;
    var lane = S.waveLast ? -S.waveLast : (Math.random() < 0.5 ? -1 : 1);
    if (r < 0.85) return lane;
    return -lane;
  }

  /* A(심층3): 웨이브 구성 덱 — 종전에는 개체마다 독립 추첨이라 같은 물량에서도
     정예가 0마리인 웨이브와 5마리 몰린 웨이브가 번갈아 나왔고, 접촉 피해 2인
     브루트·실드가 첫 행에 서서 예고 없이 먼저 닿기도 했다. 기대 비율
     (실드·브루트 각 10%, 드론 7%, 상위 일반 24%)은 그대로 두고 확률 반올림으로
     마릿수 편차를 ±1로 묶은 뒤, 정예는 2행째부터 배치해 첫 접촉은 일반 개체가
     맡고 정예는 뒤에서 읽고 조준할 시간을 준다. HP·피해 수치는 무변경. */
  function quotaN(count, p) { return Math.floor(count * p + Math.random()); }
  function shuffledIdx(list) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = list[i]; list[i] = list[j]; list[j] = t;
    }
    return list;
  }
  function waveDeck(count, cols, lv) {
    var types = [], tough = [], i;
    for (i = 0; i < count; i++) { types.push('kid'); tough.push(false); }
    var back = [], all = [];
    for (i = 0; i < count; i++) { all.push(i); if (Math.floor(i / cols) >= 1) back.push(i); }
    shuffledIdx(back); shuffledIdx(all);
    var nShield = lv >= 1 ? quotaN(count, 0.10) : 0;
    var nBig = lv >= 1 ? quotaN(count, 0.10) : 0;
    var nDrone = lv >= 3 ? quotaN(count, 0.07) : 0;
    var bi = 0;
    for (i = 0; i < nShield && bi < back.length; i++) types[back[bi++]] = 'shield';
    for (i = 0; i < nBig && bi < back.length; i++) types[back[bi++]] = 'big';
    var placedDrone = 0;
    for (i = 0; i < all.length && placedDrone < nDrone; i++) {
      if (types[all[i]] === 'kid') { types[all[i]] = 'drone'; placedDrone++; }
    }
    var kids = [];
    for (i = 0; i < count; i++) if (types[i] === 'kid') kids.push(i);
    shuffledIdx(kids);
    var nTough = Math.min(kids.length, quotaN(kids.length, 0.24));
    for (i = 0; i < nTough; i++) tough[kids[i]] = true;
    return { types: types, tough: tough, elite: nShield + nBig };
  }

  function spawnWave() {
    var lv = S.mode === 'campaign' ? S.stageIdx : Math.min(4, Math.floor(S.elapsed / 45));
    var lane = nextWaveLane();
    var count = clamp(12 + Math.floor(Math.random() * 6) + (lv >= 3 ? 2 : 0), 12, 18);   /* v2.1: 적 무리 물량 */
    var cols = 4;
    /* v113: 무리 중심을 도로 안쪽으로 — 바깥 열이 도로 밖(±1.13 road)으로 나가던 것 수정.
       측면 무리 중심 ±0.30, 열 간격 축소로 최외곽 열도 ±0.85 road 안에 들어온다
       G: 열 간격·측면 중심을 한 번 더 좁혀 전경에서 양쪽 하단·게이트 숫자를 덮는 폭을 줄인다
       (최외곽 열 중앙 무리 ±0.50, 측면 무리 +0.71 road — 스폰 수·수치 무변경, 위치 분포만) */
    /* B(10x-r3): 먼 무리 간격 — 스프라이트 폭이 열 간격의 약 2배라(모바일
       z1600: 폭 24px·간격 12px) 격자 자체가 겹쳐 시작한다. 열 간격을
       약 8% 넓히고 측면 중심을 그만큼 안쪽으로 당겨 최외곽 열 위치
       (중앙 ±0.56·측면 0.76 road)는 종전과 비슷하게 유지한다. 분리
       압력이 만드는 실제 간격도 앵커(homeX)가 넓어져 덜 되돌아간다. */
    var cx = lane < 0 ? -G.road * 0.245 : (lane > 0 ? G.road * 0.245 : 0);
    var gap = lane === 0 ? G.road * 0.355 : G.road * 0.325;
    /* G: 열마다 도착 시차를 다르게 — 기존 (c%2)*110은 두 열씩 짝지어 동시에 전경에 닿아
       한 행 4마리가 거의 한꺼번에 커졌다. 안쪽 열이 먼저, 바깥 열은 좌우 90씩 어긋나게
       도착시켜 전경에 큰 개체가 몰리는 순간을 분산한다. 먼저 오는 안쪽은 웨이브마다 좌우 교대 */
    var colOff = ((S.waveN || 0) % 2) ? [270, 90, 0, 180] : [180, 0, 90, 270];
    var sp = 236 + lv * 7;
    var z0 = safeWaveZ();
    if (!z0) { S.waveCd = 0.5; return; }     /* 게이트가 너무 가까우면 이번 무리는 쉰다 */
    /* A(심층3): 게이트 뒤 행렬 간격 — 한 게이트 구간(6초)에 웨이브가 2개
       스폰되는데 둘 다 같은 GATE_GAP 뒤에 붙어, 통과 순간 24~34마리가 한
       벽으로 풀려 접촉이 1초에 10회 넘게 몰렸다(무사격 시뮬레이션). 이미
       이 게이트 뒤에 줄 선 웨이브 수만큼 유지 간격과 스폰 거리를 뒤로
       밀어, 두 번째 무리는 첫 무리보다 약 2.4초 늦게 닿는 행렬이 된다.
       총 물량·속도·HP·피해는 그대로고 도착 분포만 벌어진다. */
    var queuedIds = {}, queued = 0;
    for (var qi = 0; qi < S.zs.length; qi++) {
      var qe = S.zs[qi];
      if (qe.z > S.gateZ && qe._holdGate === S.ri && qe._waveId !== undefined && !queuedIds[qe._waveId]) {
        queuedIds[qe._waveId] = true; queued++;
      }
    }
    var holdBase = GATE_GAP + queued * 760;
    var zNeed = S.gateZ + holdBase + 300;
    if (z0 < zNeed) z0 = zNeed;
    if (z0 > 3800) { S.waveCd = 0.6; return; }  /* 행렬 자리가 너무 멀면 게이트가 다가온 뒤 재시도 */
    var deck = waveDeck(count, cols, lv);
    for (var i = 0; i < count; i++) {
      var r = Math.floor(i / cols), c = i % cols;
      var nCols = Math.min(cols, count - r * cols);
      var x = cx + (nCols > 1 ? (c - (nCols - 1) / 2) * gap : 0) + (r % 2 ? gap * 0.08 : -gap * 0.08);  /* v113: 엇갈림 축소 — 최외곽 열 도로 안 유지 */
      /* G: 행 간격 +40 — 열 시차(최대 270)가 다음 행 선두와 겹치지 않게 무리를 세로로 살짝 늘린다
         B(10x-r3): 행 간격을 340→390으로 더 늘린다. 먼 행의 화면 세로
         간격이 키의 0.46배(모바일 z2060)뿐이라 뒷행 몸통이 앞행 머리에
         묻혔다 — 0.51배로 벌어지고 도착도 행마다 약 0.15초씩 늦어져
         한 벽으로 닿는 순간이 분산된다(마릿수·속도·HP 무변경).
         톤은 격자 인덱스로 직접 정한다 — 종전 좌표 역산은 측면 웨이브
         (중심 ±0.26·간격 0.30 vs 역산 기준 0.36)에서 행마다 이웃 한 쌍이
         같은 톤이 됐고, 행 간격 340을 300으로 나눈 행 인덱스도 가끔
         2씩 뛰어 세로 이웃 명암이 같아졌다. 비트 방식(열 비트+행 비트)
         이면 가로·세로 이웃 모두 명암이 갈리고, 웨이브 홀짝으로 뒤집어
         게이트 뒤에 줄 선 두 무리의 경계도 갈린다. */
      var z = z0 + r * (WAVE_ROW + 90) + colOff[c];
      spawnAlienAt(x, z, deck.types[i], lv, sp, {
        holdGap: holdBase + Math.min(700, (r * (WAVE_ROW + 90) + colOff[c]) * 0.5),
        waveId: S.waveN || 0, holdGate: S.ri, tough: deck.tough[i],
        tone: ((c + (S.waveN || 0)) % 2) + 2 * (r % 2)
      });
    }
    /* A(심층3): 진입 예고 — 스폰 지점은 페이드인 구간(z 2380) 밖이라 무리가
       한동안 보이지 않는데 방향 예고가 없어, 측면 무리는 게이트 워시 뒤에서
       갑자기 커져 보였다. 지평선에 중심 위치 쉐브론을 띄워 미리 자리를 잡게 한다. */
    S.waveWarn = { x: cx, lane: lane, t: 1.15, elite: deck.elite > 0 };
    S.waveN = (S.waveN || 0) + 1;
    S.waveLast = lane;
    /* 행렬이 이미 2개면 다음 무리는 더 쉬어, 보이지 않는 먼 곳에 세 번째
       벽이 쌓이지 않게 한다(백로그가 없을 때는 종전 2.7초 그대로). */
    S.waveCd = queued >= 2 ? 4.2 : 2.7;
    /* 무리가 오는 반대쪽 레인에 보너스 배럴 — 어느 쪽을 뚫을지 한눈에 보이게.
       C-items: 측면 무리 0.8→0.85, 중앙 무리(55%)도 0.18로 가끔 얹는다(종전 0).
       상한·배치 실패로 못 놓으면 보너스를 버리지 않고 배럴 타이머를 1.1초
       안으로 당겨 이월한다(종전에는 조용히 소멸) */
    var bonusP = lane !== 0 ? 0.85 : 0.18;
    if (Math.random() < bonusP) {
      if (S.barrels.length >= 3 || spawnBarrel(lane !== 0 ? -lane : 0) === false) {
        S.barT = Math.min(S.barT, 1.1);
      }
    }
  }

  /* 게이트 주변·뒤쪽에는 적을 만들지 않는다 — 항상 게이트 뒤 안전 간격 밖에서 스폰 */
  function safeWaveZ() {
    var z = WAVE_Z;
    if (Math.abs(z - S.gateZ) < GATE_GAP + 300) z = S.gateZ + GATE_GAP + 300;
    if (z > 3300) return 0;
    return z;
  }

  function spawnAlienAt(x, z, type, lv, sp, opt) {
    opt = opt || {};
    var hp = type === 'shield' ? 3 : (type === 'big' ? 2 : 1);
    if (type === 'kid' && opt.tough) hp = 2;   /* 2발짜리 상위 개체 — 덱이 정하고 표시(_tough)와 일치 */
    hp += Math.floor((lv || 0) / 3);
    S.zs.push({
      x: x, homeX: x, z: z, hgt: type === 'drone' ? rnd(30, 44) : 0,  /* v113: 스폰 앵커 — 분리로 밀려도 제자리로 복귀 */
      hp: hp, maxHp: hp, type: type, sp: sp,  /* v106: 속도 균일 — 무리가 흐트러지지 않게 */
      _tough: !!opt.tough, _holdGap: opt.holdGap, _waveId: opt.waveId, _holdGate: opt.holdGate,
      _aTone: opt.tone,  /* B(10x-r3): 스폰 격자 톤 — drawAlien 좌표 역산 폴백보다 우선 */
      wHalf: alienBaseH(type) / 1.52 * alienAspect(type) * 0.46,   /* 판정 폭은 기존 수치 유지 */
      ph: rnd(0, 6.3), dead: false, hitT: 0, _hitDir: 0, _kickZ: 0  /* C(심층1): 피격 방향·부드러운 넉백 잔량 */
    });
  }

  /* 병력 배럴 + 특수 아이템 5종 — 색과 아이콘으로 한눈에 구분 (가중치 합 100).
     C-items: 종전에는 매 배럴 독립 추첨(드론 10%)이라 드론이 29배럴 넘게
     안 나오는 꼬리(p95 간격 29)가 있었고, 보스·오답 카드·스테이지 전환으로
     실제 게이트 시간이 줄면 4분 무드론도 가능했다. 종류별 피티로 꼬리를 자른다:
     · 카운터 = 그 종류가 마지막으로 등장한 뒤 나온 배럴 수(등장 기준, 획득 아님)
     · 소프트 구간부터 가중치가 배럴마다 커지고, 하드에 닿으면 다음 배럴에
       보장 등장한다(드론은 다른 종류와 겹쳐도 최우선 — 드론 간격 상한 14배럴)
     · 이미 필드에 있거나 효과가 충분히 남은 종류는 보장도 미룬다(카운터는
       계속 쌓여, 자리가 비는 첫 배럴에 보장된다 — 중복으로 낭비되지 않게)
     · 병력 배럴은 4연속까지만(3연속부터 가중치 축소) — 아이템 가뭄 방지 */
  var PICKUP_ROLL = [
    { kind: 'troop', w: 38 },
    { kind: 'rapid', w: 14 },
    { kind: 'spread', w: 14 },
    { kind: 'shield', w: 12 },
    { kind: 'drone', w: 11 },
    { kind: 'rocket', w: 11 }
  ];
  var PICKUP_PITY = {
    rapid: { soft: 8, hard: 14 }, spread: { soft: 8, hard: 14 },
    shield: { soft: 9, hard: 15 }, drone: { soft: 8, hard: 13 },
    rocket: { soft: 9, hard: 15 }
  };
  var PICKUP_ORDER = ['drone', 'rocket', 'shield', 'rapid', 'spread'];
  function pickupPity() {
    if (!S.pickupPity) {
      S.pickupPity = { rapid: 0, spread: 1, shield: 2, drone: 5, rocket: 3 };
      S.troopStreak = 0;
    }
    return S.pickupPity;
  }
  function pickupActiveLeft(kind) {
    return kind === 'shield' ? (S.shield ? 1 : 0)
      : kind === 'rapid' ? S.rapidT
      : kind === 'spread' ? S.spreadT
      : kind === 'drone' ? S.droneT
      : kind === 'rocket' ? S.rocketT : 0;
  }
  function pickupFullT(kind) {
    return kind === 'shield' ? 1
      : kind === 'drone' ? DRONE_T
      : kind === 'rocket' ? ROCKET_T : 5;
  }
  function pickupOnField(kind) {
    for (var i = 0; i < S.barrels.length; i++) {
      if (S.barrels[i].kind === kind) return true;
    }
    return false;
  }
  function pickupEligible(kind) {
    return !pickupOnField(kind) &&
      pickupActiveLeft(kind) <= pickupFullT(kind) * 0.4;
  }
  /* 반환 {kind, pity} — 카운터 반영은 배치가 확정된 뒤 commitPickup이 한다
     (배치 실패로 버려진 추첨이 보장을 소모하지 않게) */
  function pickKind() {
    var pity = pickupPity(), i, kind;
    var best = null, bestOver = -1;
    for (i = 0; i < PICKUP_ORDER.length; i++) {
      kind = PICKUP_ORDER[i];
      if (pity[kind] < PICKUP_PITY[kind].hard || !pickupEligible(kind)) continue;
      if (kind === 'drone') { best = kind; break; }   /* 드론 보장 최우선 */
      var over = pity[kind] - PICKUP_PITY[kind].hard;
      if (over > bestOver) { bestOver = over; best = kind; }
    }
    if (best) return { kind: best, pity: true };
    var total = 0, weights = [];
    for (i = 0; i < PICKUP_ROLL.length; i++) {
      kind = PICKUP_ROLL[i].kind;
      var w = PICKUP_ROLL[i].w;
      if (kind === 'troop') {
        if (S.troopStreak >= 4) w = 0;
        else if (S.troopStreak === 3) w *= 0.35;
      } else {
        if (pity[kind] >= PICKUP_PITY[kind].soft) {
          w *= 1 + (pity[kind] - PICKUP_PITY[kind].soft + 1) *
            (kind === 'drone' ? 0.7 : 0.55);
        }
        if (pickupOnField(kind)) w = 0;               /* 같은 종류 동시 2개 금지 */
        else if (!pickupEligible(kind)) w *= 0.15;    /* 효과 잔량이 많으면 억제 */
      }
      weights.push(w);
      total += w;
    }
    if (!(total > 0)) return { kind: 'troop', pity: false };
    var r = Math.random() * total;
    for (i = 0; i < PICKUP_ROLL.length; i++) {
      r -= weights[i];
      if (r < 0) return { kind: PICKUP_ROLL[i].kind, pity: false };
    }
    return { kind: 'troop', pity: false };
  }
  function commitPickup(kind) {
    var pity = pickupPity();
    for (var i = 0; i < PICKUP_ORDER.length; i++) {
      var k = PICKUP_ORDER[i];
      pity[k] = k === kind ? 0 : (pity[k] || 0) + 1;
    }
    S.troopStreak = kind === 'troop' ? (S.troopStreak || 0) + 1 : 0;
  }

  /* 살아 있는 게이트 홀로그램과 z가 겹치지 않는 자리를 고른다.
     앞(플레이어 쪽)을 우선하고, 앞에 자리가 없으면 게이트 뒤 안전 간격 밖으로 보낸다.
     둘 다 안 되면 0 — 이번에는 놓지 않고 잠시 뒤에 다시 시도한다. */
  function gateClearZ(z, ahead) {
    if (!S || !S.round || S.phase !== 'gate') return z;
    var dz = z - S.gateZ;
    if (dz <= -ahead || dz >= GATE_GAP) return z;
    if (S.gateZ - ahead >= 720) return S.gateZ - ahead;
    var back = S.gateZ + GATE_GAP + rnd(60, 220);
    return back <= 3200 ? back : 0;
  }

  /* ── G7: 오브젝트 원거리 스폰 통일 ──────────────────────────────
     배럴·아이템·구조 캡슐·방벽이 화면 중간(z 1240~1860)에서 갑자기
     튀어나오던 것을, 게이트(z 2600)와 같은 먼 거리에서 작게 나타나
     원근으로 커지며 접근하게 바꾼다. 밸런스 유지 원칙:
     · 근거리 구간(종전 스폰 z 이하)에서는 종전 속도를 그대로 써서
       사격 가능 창(BULLET_END 1250 진입~통과)·회피 시간이 변하지 않는다
     · 원거리 구간만 빠르게 굴려 늘어난 접근 시간을 대부분 상쇄하고,
       남은 지연은 스폰 타이머·주기를 앞당겨 도달 시각·빈도를 맞춘다
     · 게이트 뒤에서는 게이트를 추월하지 않게 간격 규칙(적과 동일)으로
       속도를 게이트 속도까지 부드럽게 낮춘다 */
  function farApproachV(z, nearV, nearZ, farK) {
    if (z <= nearZ) return nearV;
    var farV = Math.max(nearV, S.speed * farK);
    var k = clamp((z - nearZ) / 420, 0, 1);
    k = k * k * (3 - 2 * k);            /* 근거리 진입에서 급감속이 보이지 않게 smoothstep 감속 */
    return nearV + (farV - nearV) * k;
  }
  function gateHoldV(z, v) {
    if (!S.round || S.phase !== 'gate') return v;
    var gap = z - S.gateZ;
    if (gap > 0 && gap < GATE_GAP + GATE_GAP_EASE) {
      var ease = clamp((gap - GATE_GAP) / GATE_GAP_EASE, 0, 1);
      var held = S.speed + (v - S.speed) * ease;
      if (held < v) return held;
    }
    return v;
  }
  /* 먼 스폰 자리 선택 — 게이트와 겹치면 게이트 뒤 안전 간격 밖(먼 거리)을
     우선하고, 그게 너무 멀면 게이트 앞 먼 자리(1980 이상)만 허용한다.
     둘 다 안 되면 0 — 가까운 자리에 억지로 놓아 팝인을 만들지 않고 재시도한다. */
  function gateClearFarZ(z, ahead) {
    if (!S || !S.round || S.phase !== 'gate') return z;
    var dz = z - S.gateZ;
    if (dz <= -ahead || dz >= GATE_GAP) return z;
    var back = S.gateZ + GATE_GAP + rnd(60, 220);
    if (back <= 2980) return back;
    var fwd = S.gateZ - ahead;
    return fwd >= 1980 ? fwd : 0;
  }

  function spawnBarrel(lane) {
    /* C-items: 자리를 먼저 확정한다 — 종전 순서(추첨→배치)에서는 배치 실패로
       버려진 추첨이 피티 보장을 소모할 수 있었다 */
    var z = gateClearFarZ(rnd(2280, 2420), 400);   /* G7: 종전 1240~1420 중간 팝인 → 먼 거리 스폰 */
    if (!z) return false;                      /* 게이트와 겹치는 자리뿐 — 다음 기회에 */
    var pick = pickKind(), kind = pick.kind;
    commitPickup(kind);
    var val = 0;
    if (kind === 'troop') {
      val = Math.random() < 0.42 ? 4 : 2;
      if (Math.random() < 0.12) val = 6;
    }
    var side = lane || (Math.random() < 0.5 ? -1 : 1);
    S.barrels.push({
      x: side * G.road * 0.52, z: z,
      kind: kind, val: val, _pity: !!pick.pity,
      hp: 3, maxHp: 3, wHalf: 34, ph: rnd(0, 6.3), dead: false, hitT: 0, knock: 0
    });
    /* C-items: 등장 예고 — 먼 스폰은 페이드인+작은 크기로 첫 1~2초를 놓치기
       쉬워, 어느 레인에 무엇이 오는지 알약으로 1.6초 먼저 알린다(병력 제외).
       실드·드론·바주카는 짧은 등장음도 함께(연사·확산은 시각 예고만 — 소리 과다 방지) */
    if (kind !== 'troop') {
      if (!S.pickupWarns) S.pickupWarns = [];
      S.pickupWarns.push({
        kind: kind, x: side * G.road * 0.52, side: side,
        t: 1.6, max: 1.6, pity: !!pick.pity
      });
      if (S.pickupWarns.length > 3) S.pickupWarns.shift();
      if (kind === 'shield' || kind === 'drone' || kind === 'rocket')
        SFX.play('item', { kind: kind, pan: side < 0 ? -0.5 : 0.5 });  /* E(10x r4): 예고 알약 쪽에서 종류 음정으로 */
    }
    return true;
  }

  /* 에너지 방어벽 — 레인 한쪽을 가로막는다. 부수면 병력 캡슐이 쏟아진다.
     D: forceSide/forceHp를 주면 좋은 게이트 쪽 경로 리스크로 그 자리에 놓는다
     (안내 토스트는 호출 쪽이 따로 띄우므로 여기서는 생략). */
  function spawnBarricade(forceSide, forceHp) {
    var z = gateClearFarZ(2380, 480);   /* G7: 종전 1860 → 먼 거리 스폰 */
    if (!z) return false;                      /* 게이트와 겹치는 자리뿐 — 다음 기회에 */
    var side = forceSide || (Math.random() < 0.5 ? -1 : 1);
    var hp = forceHp || 15 + Math.floor(Math.random() * 6);          /* HP 15~20 */
    S.defs.push({
      x: side * G.road * 0.5, z: z,
      hp: hp, maxHp: hp,
      wHalf: G.road * 0.44, hgt: 0.6, def: true,
      knock: 0, dead: false, hitT: 0, shakeT: 0
    });
    SFX.play('barrierWarn');
    if (!forceSide) toast('에너지 방벽 — 쏟아부어 부숴라!');
    return true;
  }

  function updateDefs(d) {
    for (var i = S.defs.length - 1; i >= 0; i--) {
      var f = S.defs[i];
      if (f.hitT > 0) f.hitT = Math.max(0, f.hitT - d);
      if (f.shakeT > 0) f.shakeT = Math.max(0, f.shakeT - d);
      if (f.knock > 0) {
        var stp = Math.min(f.knock, 2600 * d);
        f.z += stp; f.knock -= stp;
      } else {
        /* G7: 원거리 구간만 가속, 종전 스폰(1860) 이하에서는 종전 속도 유지 */
        f.z -= gateHoldV(f.z, farApproachV(f.z, S.speed * 0.34, 1860, 1.15)) * d;
      }
      if (f.z < G.zSquad + 46) {
        S.defs.splice(i, 1);
        var p = proj(f.x, 0, G.zPass + 34);
        burst(p.x, p.y - 34, 16, '#ff9fb0', 1);
        /* B(10x-5): 방벽은 한쪽 레인만 막는다 — 반대 레인으로 피했는데도
           무조건 −4가 들어가던 공정성 버그 수정. 분대 중심부가 방벽 폭과
           겹칠 때만 충돌 피해, 스치면 피해 없이 지나간다 */
        var defHalf = squadFit(squadVisual(S.squad)).span * 0.36;
        if (Math.abs(f.x - S.viewX) <= f.wHalf + defHalf && Math.abs(f.x - S.px) <= f.wHalf + defHalf) {
          damageSquad(4, p.x, p.y - 56, '방벽 충돌');
          SFX.play('thud');
        } else {
          float(p.x, p.y - 56, '방벽 회피!', '#9df7a8', 16, 'dodge');
        }
      }
    }
  }

  /* E(타격 동기화): 일제사격 — 분대 전원이 같은 박자에 쏜다.
     · 박자 간격은 병력과 무관하게 고정(VOLLEY_IV), 병력은 탄 밀도만 늘린다
     · 박자 시계(beatDt)는 히트스톱 중에도 흘러 박자가 밀리지 않는다.
       히트스톱 중 발사된 탄은 박자가 지난 만큼(age) 앞당겨 놓아, 월드가
       재개될 때 탄 간격이 원래 박자대로 벌어져 있다(뭉침·몰아쏘기 없음)
     · 발사음은 박자마다 한 번, 밀도(n)만큼만 굵어진다
     · 확산·드론도 자체 주기를 누적하되 발사는 박자에 맞춰 양자화한다 —
       평균 발사율은 그대로, 리듬은 하나의 박자로 통일된다 */
  var hitSfxAt = -9;
  /* E(10x r4): 사운드 공간 단서 — 화면 x→팬, 월드 z→거리(0 코앞~1 사거리 끝).
     발사·명중·게이트·아이템 소리가 보이는 위치·깊이와 같은 쪽에서 울린다 */
  function sfxPan(sx) { return clamp((sx / Math.max(1, W)) * 2 - 1, -1, 1) * 0.55; }
  function sfxDist(z) { return clamp(((z || 0) - 300) / 950, 0, 1); }
  function hitTickSfx(sx, heavy, z) {
    var wt = S.worldT || 0;
    if (!S || (wt >= hitSfxAt && wt - hitSfxAt < 0.07)) return;   /* 새 판(worldT 리셋)에서는 즉시 허용 */
    hitSfxAt = wt;
    SFX.play('hitTick', { pan: sfxPan(sx), heavy: !!heavy, dist: sfxDist(z) });
  }
  /* 착탄음 솎음 — 같은 박자의 일제 착탄·연쇄 처치는 소리 하나로 합친다.
     기준 시계는 월드 시간(worldT)이라 히트스톱이 솎음 간격을 왜곡하지 않는다 */
  var impactSfxAt = {};
  function impactSfx(name, force, opt) {
    var wt = (S && S.worldT) || 0;
    var last = impactSfxAt[name];
    if (!force && last !== undefined && wt >= last && wt - last < 0.055) return;
    impactSfxAt[name] = wt;
    SFX.play(name, opt);   /* E(10x r4): 솎음은 유지하되 팬·거리·진행도는 전달 */
  }
  function fire(beatDt) {
    var vis = squadVisual(S.squad);
    var fit = squadFit(vis);
    var n = vis.streams;
    var iv = fireInterval(vis);
    /* 연사·피버로 박자 간격이 바뀌면 남은 시간을 같은 비율로 줄여/늘려
       박자 위상이 점프하지 않게 한다(병력 변화는 박자를 건드리지 않는다) */
    if (S.volleyIv && iv !== S.volleyIv) S.volleyT *= iv / S.volleyIv;
    S.volleyIv = iv;
    S.volleyT -= beatDt;
    if (S.spreadT > 0) S.spreadDue = Math.min((S.spreadDue || 0) + beatDt, 0.32);
    else S.spreadDue = 0;
    if (S.droneT > 0) S.droneDue = Math.min((S.droneDue || 0) + beatDt, 0.48);
    else S.droneDue = 0;
    if (S.volleyT > 0) return;
    var units = squadLayout(vis, 0, 0), ax = 0;
    for (var u2 = 0; u2 < units.length; u2++) ax = Math.max(ax, Math.abs(units[u2].x));
    var half = Math.max(ax, fit.w * 0.7);
    var step = n > 1 ? (half * 2) / (n - 1) : 0;
    var mk = MUZZLE_UP * fit.h;
    var z0 = G.zSquad + 26;
    var bolt = S.rapidT > 0 ? '#ffc24d' : vis.bolt;
    /* C1: 머즐 플래시는 절대 화면 좌표가 아니라 분대 기준 오프셋(dx/dy)으로
       저장한다. 수명 0.07초 동안 빠른 조향(최대 약 1400px/s)이면 종전 플래시는
       총구에서 최대 약 100px 뒤에 떨어져 떠 있어 일제사격이 대형과 분리돼 보였다. */
    var mzBase = proj(S.viewX, 0, G.zSquad);
    var volleys = 0, extra = 0;
    while (S.volleyT <= 0 && volleys < 2) {
      var age = -S.volleyT;   /* 박자 이후 지난 시간 — 탄을 앞당겨 착탄을 프레임률과 무관하게 */
      var zA = z0 + BULLET_SPEED * age;
      var gl = gateAimLane();  /* C(6차): 발사 시점 조준 레인 — 이 레인 장벽만 깎인다 */
      var mzK = clamp(6.5 / n, 0.55, 1);  /* B6: 줄기가 많을수록 섬광 하나는 작게 — 총량은 유지, 뭉개짐만 감소 */
      /* A2(심층): 탄 상한 포화(피버+연사+11줄기)에서는 왼쪽 줄기부터 슬롯을
         차지해 오른쪽 줄기만 계속 굶었다 — 화망이 한쪽으로 기울어 보이고
         오른쪽 적만 늦게 죽었다. 박자마다 시작 줄기를 회전시켜 상한에
         걸리는 줄기를 고르게 나눈다. 상한에 안 걸리면 탄 집합은 종전과 같다. */
      S.volleySeq = ((S.volleySeq || 0) + 1) % Math.max(1, n);
      for (var j = 0; j < n; j++) {
        var i = (S.volleySeq + j) % n;
        if (S.bullets.length >= BULLET_MAX) continue;  /* B(탑로드): 상한에서는 이번 줄기만 쉰다 */
        var wx = S.viewX + (step ? (i - (n - 1) / 2) * step : 0);
        /* B6: 총구 높이를 좌우 대칭 아치로 — 종전 3단 패턴((i*2)%3)은 좌우
           거울상이 어긋나 일제사격이 한쪽으로 기울어 보였다. 중앙이 높고
           바깥이 낮아 화망이 부채꼴로 읽힌다(탄 x·피해·박자는 무변경). */
        var laneK = n > 1 ? (i - (n - 1) / 2) / ((n - 1) / 2) : 0;
        var wy = mk * (1.02 - 0.14 * Math.abs(laneK));
        var p = proj(wx, wy, z0);
        /* pz=발사 원점 — 첫 프레임 충돌 검사가 원점부터 쓸어 코앞의 적을 건너뛰지 않는다 */
        S.bullets.push({ x: wx, y: wy, z: zA, pz: z0, col: bolt, dmg: vis.dmg, vx: -(wx - S.viewX) * 0.10, lane: laneK, gateLane: gl });
        if (S.muzzles.length < MUZZLE_MAX) S.muzzles.push({ x: p.x, y: p.y, dx: p.x - mzBase.x, dy: p.y - mzBase.y, s: p.s, k: mzK, rot: (i % 2) * 0.785, life: 0.07, max: 0.07 });
      }
      /* 확산 아이템 — 박자에 맞춰 발사 (평균 발사율 유지) */
      if (S.spreadT > 0 && S.spreadDue >= 0.16) {
        S.spreadDue -= 0.16;
        for (var sgn = -1; sgn <= 1; sgn += 2) {
          if (S.bullets.length >= BULLET_MAX) continue;
          var vx = sgn * rnd(130, 210);
          var sxw = S.viewX + sgn * (fit.w * 0.55 + 5);
          var spx = proj(sxw, mk, z0);
          S.bullets.push({ x: sxw + vx * age, y: mk, z: zA, pz: z0, col: '#c9a4ff', dmg: 1, vx: vx, lane: sgn, gateLane: gl });
          if (S.muzzles.length < MUZZLE_MAX) S.muzzles.push({ x: spx.x, y: spx.y, dx: spx.x - mzBase.x, dy: spx.y - mzBase.y, s: spx.s, k: 0.85, rot: 0.4, life: 0.07, max: 0.07 });
          extra++;
        }
      }
      /* 🛸 지원 드론 — 박자에 맞춰 발사.
         F(7차): 종전에는 탄이 드론 동체보다 0.56×fit.h 아래(y=0.86h)에서 나와
         총구 섬광(1.41h)과 탄 궤적이 눈에 띄게 어긋났다. 그리기와 같은
         dronePose()로 총구 위치를 구해 탄·섬광·반동을 한 점에 맞춘다.
         탄의 x·z·피해·주기는 그대로고 y는 판정에 쓰이지 않는 표시 좌표다 */
      if (S.droneT > 0 && S.droneDue >= 0.24) {
        S.droneDue -= 0.24;
        S.droneRecoilT = 0.13;
        var dBase = proj(S.viewX, 0, G.zSquad);
        for (var ds = -1; ds <= 1; ds += 2) {
          if (S.bullets.length >= BULLET_MAX) continue;
          var pose = dronePose(fit, ds, dBase.x, dBase.y);
          var dxw = S.viewX + (pose.gunX - dBase.x);   /* 분대 평면 배율 1 — 화면 오프셋=월드 오프셋 */
          var dy = dBase.y - pose.gunY;
          S.bullets.push({ x: dxw, y: dy, z: zA, pz: z0, col: '#8fd8ff', dmg: 1, lane: ds, gateLane: gl, drone: true });
          if (S.muzzles.length < MUZZLE_MAX) S.muzzles.push({ x: pose.gunX, y: pose.gunY, dx: pose.gunX - mzBase.x, dy: pose.gunY - mzBase.y, s: 1, k: 0.9, rot: ds * 0.4, life: 0.07, max: 0.07 });
          extra++;
        }
      }
      S.volleyT += iv;
      volleys++;
    }
    if (S.volleyT <= 0) S.volleyT = iv;   /* 긴 정지 뒤 몰아쏘기 방지 */
    S.muzzle = 0.1;
    /* 발사음은 발사 박자에 한 번, 밀도만큼만 굵게.
       E(10x r4): 분대 위치 팬 + 연사/피버 음정 — 탄 색·박자와 같은 신호 */
    SFX.play('shot', { n: n * volleys + extra, pan: sfxPan(mzBase.x) * 0.7,
      hot: S.feverOn ? 2 : (S.rapidT > 0 ? 1 : 0) });
  }

  /* C(10x r3): 접촉 예고·판정의 단일 기준 — 예고 링(drawAlien)·긴급 경고·
     실제 판정이 각자 식을 복제하면 한쪽만 바뀌어 링이 거짓말을 한다.
     셋 다 아래 네 함수만 쓴다.
     · reach: 대형 중심부 + 적 반폭 일부(종전 수치 그대로)
     · dx: 입력 위치(px)와 표시 위치(viewX) 중 적에게서 더 먼 쪽 기준.
       종전에는 표시 위치만 봐서, 손은 이미 피했는데 뒤처진 스프라이트가
       닿아 맞는 경우와 반대로 스프라이트가 닿기 전에 맞는 경우가 있었다.
       둘 중 하나라도 벗어나면 스친 것으로 본다(빠른 조향일수록 관대해지는
       대신, 정지 상태에서는 종전과 완전히 같다)
     · eta: 접근 속도(적 고유 속도 + 게이트 속도 몫)로 나눈 접촉까지 시간.
       예고 시작·안전 판정을 거리 고정이 아니라 시간 기준으로 맞춘다
     · safeLeft: 접촉 쿨다운·무적 중 더 오래 남은 쪽 */
  function contactReach(z) {
    return squadFit(squadVisual(S.squad)).span * 0.36 + z.wHalf * 0.45;
  }
  function contactDx(z) {
    return Math.max(Math.abs(z.x - S.viewX), Math.abs(z.x - S.px));
  }
  function contactEta(z) {
    var sp = (z.sp || 240) + S.speed * 0.15;
    return (z.z - (G.zSquad + 40)) / Math.max(60, sp);
  }
  function contactSafeLeft() {
    return Math.max(S.contactCd || 0, S.invuln || 0);
  }

  function updateEnemies(d) {
    for (var k = S.zs.length - 1; k >= 0; k--) {
      var z = S.zs[k];
      if (z.dying > 0) {           /* v2: 사망 연출 중에는 피해 없음 */
        z.dying -= d;
        /* C(심층1): 시체가 월드 z에 얼어붙어 도로만 흘러 미끄러져 보이던 것을
           고친다 — 지면에 실려 다가오고(dieDir 쪽으로) 옆으로 밀려난다 */
        z.z -= S.speed * 0.42 * d;
        z.x += (z.dieDir || 0) * 46 * d;
        if (z.dying <= 0 || z.z < G.zSquad + 24) S.zs.splice(k, 1);
        continue;
      }
      if (z.hitT > 0) z.hitT = Math.max(0, z.hitT - d);
      /* C(심층1): 넉백 총량(피격당 14)은 종전과 같되 순간이동 대신
         약 0.09초에 걸쳐 지수 감쇠로 밀린다 — 탄이 몸을 '밀어내는' 감각 */
      if (z._kickZ > 0) {
        var kStep = z._kickZ < 0.5 ? z._kickZ : z._kickZ * Math.min(1, d * 22);
        z.z += kStep; z._kickZ -= kStep;
      }
      z.ph += d * (z.type === 'drone' ? 3.4 : 7);
      /* 충격파 넉백 — 남은 거리만큼 뒤로 밀린다 */
      if (z.knock > 0) {
        var kst = Math.min(z.knock, 3000 * d);
        z.z += kst; z.knock -= kst;
        continue;
      }
      var sp = (z.sp || 240) + S.speed * 0.15;  /* B(10x-1): 게이트 속도 상향분을 적 접근에 그대로 전가하지 않음 */
      /* G7: 종전 스폰선(1760)보다 먼 구간만 가속해 후퇴한 스폰 도달 지연을 상쇄.
         게이트 뒤 간격 규칙이 뒤이어 속도를 게이트 속도까지 낮추므로 추월은 없다 */
      if (z.z > 1760) sp *= 1 + 0.38 * clamp((z.z - 1760) / 420, 0, 1);
      /* 게이트 뒤 안전 간격 — 게이트가 살아 있는 동안 뒤쪽 적은 GATE_GAP 안쪽으로 붙지 않는다.
         z를 잘라 세우면 도로 위에서 얼어붙은 것처럼 보이므로, 간격에 가까워질수록 속도를
         게이트 속도까지 부드럽게 낮춰 같은 간격으로 따라오게 한다(멈춤·튕김 없음).
         게이트 앞쪽(플레이어 쪽) 적은 그대로 전진해 정상 교전한다. */
      if (S.phase === 'gate' && S.round) {
        var gapZ = z.z - S.gateZ;
        /* A(심층3): 유지 간격은 개체별 행렬 자리(_holdGap). 다른 게이트에서
           넘어온 개체(추월당한 생존자)는 종전 GATE_GAP으로 붙는다. */
        var holdGap = (z._holdGate === S.ri && z._holdGap) ? z._holdGap : GATE_GAP;
        if (gapZ > 0 && gapZ < holdGap + GATE_GAP_EASE) {
          var ease = clamp((gapZ - holdGap) / GATE_GAP_EASE, 0, 1);
          var held = S.speed + (sp - S.speed) * ease;
          if (held < sp) sp = held;
        }
      }
      z.z -= sp * d;
      /* C(10x r3): 최종 접근 횡이동 잠금 — 종전에는 접촉 직전 프레임까지
         분리 압력·퍼널·앵커 복귀·드론 사인 흔들림이 적 x를 계속 밀어,
         예고 링이 호박(스침)이었다가 마지막 순간 붉게 바뀌며 닿거나 그
         반대가 됐다. 링을 보고 피했는데 적이 따라 들어오는 셈이다.
         접촉 약 1.3초 전(zSquad+400)부터 횡이동 힘을 smoothstep으로 줄여
         접촉 약 0.5초 전(zSquad+180)부터는 x를 고정한다. 그 구간에서는
         링 색이 오직 플레이어 이동으로만 바뀌어 예고가 판정과 일치한다.
         넉백·피격 킥으로 뒤로 밀리면 잠금 구간 밖으로 나가 자연히 풀린다.
         resolve 중(게이트 뒤 대기)에는 잠그지 않는다 — 대기 무리가 굳어
         겹쳐 보이는 것을 막고, 링만 미리 보여준다(아래 drawAlien) */
      var lockK = 1;
      if (S.phase === 'gate') {
        var lk = clamp((z.z - (G.zSquad + 180)) / 220, 0, 1);
        lockK = lk * lk * (3 - 2 * lk);
      }
      /* G: 근접도 — 원거리 0, 분대 평면에서 1. 원근 때문에 같은 x라도 가까울수록 화면에서는
         양옆으로 벌어져 보이므로, 전경에서는 앵커·퍼널·분리를 모두 안쪽 기준으로 바꿔
         '정면에서 오다 양옆으로 갈라져 스치는' 경로를 완화한다 (속도·피해 수치 무변경) */
      var nearK = clamp((1300 - z.z) / (1300 - G.zSquad), 0, 1);
      /* v113: 가장자리 개체는 도로 안쪽으로 부드럽게 끌어당긴다 — 양옆으로 붙어 오는 인상 완화 */
      var edgeLim = G.road * 0.80;
      if (Math.abs(z.x) > edgeLim) z.x -= Math.sign(z.x) * (Math.abs(z.x) - edgeLim) * Math.min(1, 1.6 * d) * lockK;  /* C(10x r3): 잠금 구간에서는 횡이동 감쇠 */
      /* v113: 스폰 앵커로 약하게 복귀 — 분리 압력이 무리를 가장자리에 누적시키지 않게
         G: 앵커 자체를 근접할수록 10%까지 안쪽으로 당기고 복귀도 조금 빠르게 —
         바깥 열 앵커가 전경 개체를 다시 양옆으로 끌어내지 않게 (좌우 정체성은 유지) */
      if (z.homeX !== undefined) z.x += (z.homeX * (1 - 0.10 * nearK) - z.x) * Math.min(1, (0.8 + 0.7 * nearK) * d) * lockK;  /* C(10x r3) */
      /* v113: 가까워질수록 정면으로 모인다 — 양옆에서 스쳐 붙는 대신 앞에서 몰려오는 인상.
         총알이 닿는 범위 안으로 들어와 억울한 옆 접촉도 줄어든다 (속도·피해 수치 무변경)
         G: 퍼널 상한을 근접할수록 0.62→0.52 road로 좁히고 끌어당김도 강하게.
         0.52는 분대 중앙 기준 접촉 범위(약 0.46 road) 밖이라 바깥 열이 새로 접촉하게 되지는 않는다 */
      if (z.z < 1300) {
        var funnel = G.road * (0.62 - 0.10 * nearK);
        if (Math.abs(z.x) > funnel) z.x -= Math.sign(z.x) * (Math.abs(z.x) - funnel) * Math.min(1, (0.55 + 0.65 * nearK) * d) * lockK;  /* C(10x r3) */
      }
      /* v113: 분리 최소 간격 정상화 — 기존 3.4배(중앙·원거리 보정 시 최대 7배)는 스폰 열 간격의
         3배 이상이라 무리를 양옆 가장자리(±1.28 road)까지 밀어내는 주원인이었다.
         실제 스프라이트 폭 기준(약 1.5배)으로 낮추고, 밀어낼 때도 도로 안(±0.90 road)으로 제한 */
      for (var sj = 0; sj < S.zs.length; sj++) {
        var o = S.zs[sj];
        if (o === z || o.dying > 0) continue;
        var dxs = z.x - o.x, dzs = z.z - o.z;
        var minX = (z.wHalf + o.wHalf) * 1.5;
        if (Math.abs(z.x) < G.road * 0.55 && Math.abs(o.x) < G.road * 0.55) minX *= 1.08;
        if (z.z > 1150) minX *= 1.12;
        /* G: 전경에서는 원근이 화면 간격을 이미 벌려 주므로 월드 최소 간격·분리 속도를 줄인다 —
           기존 분리가 전경 개체를 양옆(±0.84 road)까지 밀어내던 주원인이라 여기서 완화 */
        minX *= 1 - 0.30 * nearK;
        if (Math.abs(dzs) < 310 && Math.abs(dxs) < minX) {
          var push = (minX - Math.abs(dxs)) * 0.5 * d * (z.z > 1150 ? 6 : 3.5) * (1 - 0.45 * nearK) * lockK;  /* v113: 분리 속도 완화 · C(10x r3): 잠금 구간에서는 옆 개체가 밀어 넣지 못한다 */
          var dir = dxs >= 0 ? 1 : -1;
          var nx = z.x + dir * push;
          /* G: 분리로 밀려날 수 있는 한계도 근접할수록 ±0.84→±0.62 road로 좁힌다 */
          var sepLim = G.road * (0.84 - 0.22 * nearK);
          if (nx > -sepLim && nx < sepLim) z.x = nx;
          else z.z += (dzs >= 0 ? 1 : -1) * push * 1.6;  /* 가장자리에서는 앞뒤로 */
          if (Math.abs(dxs) < minX * 0.55 && Math.abs(dzs) < 200) z.z += (dzs >= 0 ? 1 : -1) * (200 - Math.abs(dzs)) * 0.35 * d * 10 * lockK;  /* 같은 열 앞뒤 벌리기 · C(10x r3): 도착 시각도 잠금 구간에서는 흔들지 않는다 */
        }
      }
      if (z.type === 'drone') z.x = clamp(z.x + Math.sin(z.ph * 0.8) * 20 * d * lockK, -G.road * 0.82, G.road * 0.82);  /* C(10x r3): 드론 흔들림 위상이 접촉 순간을 정하지 않게 */
      /* C(10x r3): 위협 기록 + 긴급 경고음 — 함정(B 심층2-2)은 도착 1초 전
         방향성 경고음이 있는데 적 접촉은 링뿐이라, 시선이 게이트 숫자에
         있을 때 붉은 링을 놓치면 예고 없이 맞은 것처럼 느껴졌다.
         예고 구간(접촉 1.9초 안)에서 판정 폭 안에 들어온 개체를 기록하고
         (아래 아슬아슬 회피 피드백의 근거), 접촉 0.85초 전에도 그 자리면
         적 쪽으로 팬을 건 짧은 하강 2연타를 한 번 울린다. 실드가 막아줄
         때와 쿨다운·무적이 도착까지 이어질 때는 울리지 않고, 전역 간격
         1.2초로 무리 접촉에서 경고음이 연발하지 않게 한다 */
      if (S.phase === 'gate' && z.z < 1300 && z.z > G.zSquad + 40) {
        var etaC = contactEta(z);
        if (etaC <= 1.9 && contactDx(z) <= contactReach(z)) {
          z._wasThreat = true;
          if (!z._contactWarned && etaC <= 0.85 && etaC > 0.18 &&
              !S.shield && contactSafeLeft() < etaC) {
            z._contactWarned = true;
            if (S.elapsed - (S._contactWarnAt === undefined ? -9 : S._contactWarnAt) > 1.2) {
              S._contactWarnAt = S.elapsed;
              SFX.play('contactWarn', { pan: clamp((z.x - S.viewX) / Math.max(1, G.road) * 0.7, -0.7, 0.7) });
            }
          }
        }
      }
      /* 게이트 판정 중에는 조작할 수 없으니 적이 밀착하지 않고 멈춰 선다 */
      if (S.phase !== 'gate' && z.z < G.zSquad + 250) { z.z += 60 * d; continue; }
      if (z.z < G.zSquad + 40) {
        z.dead = true;
        S.zs.splice(k, 1);
        /* v113: 분대 대형과 실제로 겹칠 때만 접촉 피해 — 양옆으로 스쳐 지나가는 적은 피해 없음
           (기존에는 x 위치와 무관하게 도달하면 무조건 피해라 옆에서 붙는 억울함이 있었다) */
        /* G(6차): 접촉 판정은 대형 전체 폭이 아니라 중심부만 — 병력이 많을수록
           대형이 넓어져 레인 전환 중 양옆 외계인까지 전부 닿아 54→10으로 녹았다.
           가장자리 병사와 스치는 외계인은 피해 없이 지나간다(피해 수치 무변경)
           C(10x r3): 판정식은 예고 링과 같은 contactReach/contactDx를 쓴다 —
           입력 위치(px)와 표시 위치(viewX) 중 하나라도 벗어나면 스침이다 */
        var cReach2 = contactReach(z), cDx2 = contactDx(z);
        if (cDx2 > cReach2) {
          /* C(10x r3): 아슬아슬 회피 피드백 — 함정과 달리 적 접촉은 맞을 때만
             피드백이 있어, 붉은 링을 보고 피한 것이 얼마나 아슬아슬했는지
             알 수 없었다. 위협이었다가 판정 폭 바로 밖(0.16 road 안)으로
             스친 경우만, 전역 간격 1.4초로 솎아 알린다 */
          if (z._wasThreat && cDx2 <= cReach2 + G.road * 0.16 &&
              S.elapsed - (S._nearMissAt === undefined ? -9 : S._nearMissAt) > 1.4) {
            S._nearMissAt = S.elapsed;
            var nmBase = proj(S.viewX, 0, G.zSquad);
            float(nmBase.x, nmBase.y - 96, '아슬아슬 회피!', '#9dffc8', 16, 'dodge');
            ring(nmBase.x, nmBase.y - 18, '#7dffb8', 52);
            SFX.play('dodge');
          }
          continue;
        }
        var dmg = z.type === 'big' ? 2 : (z.type === 'shield' ? 2 : 1);
        /* G: 표시 좌표는 충돌한 적 스프라이트 중심의 실제 화면 위치로 — 기존에는 고정 평면
           (zPass+26)의 지면점에서 40px 위라, 적의 실제 크기·높이(드론 hgt 포함)와 어긋났고
           지면점 기준이라 float의 y 상한(0.78H)에 걸려 위로 밀리기도 했다.
           중심 높이는 drawAlien의 hPx(=alienBaseH×s×1.18) 절반에 맞춘 0.59배.
           z는 접촉 판정 평면 아래로 내려가지 않게 막아 프레임 지연 시 좌표가 과장되지 않게 한다 */
        var sp2 = proj(z.x, (z.hgt || 0) + alienBaseH(z.type) * 0.59, Math.max(z.z, G.zSquad + 40));
        /* G(6차): 접촉 무적 간격 — 한 번 맞으면 0.6초 동안 다음 접촉은 피해 없이
           외계인만 사라진다. 무리 한가운데를 가로질러도 초당 최대 약 2~4 피해로
           상한이 걸리고, 히트스톱 연쇄로 화면이 계속 끊기는 것도 막는다.
           함정·방벽·보스 피해(damageSquad 직접 호출)는 이 간격과 무관하다 */
        if (S.contactCd > 0) { burst(sp2.x, sp2.y, 12, '#ff8fa3', 0.9); continue; }
        burst(sp2.x, sp2.y, 30, '#ff8fa3', 1.25);
        ring(sp2.x, sp2.y, '#ff8fa3', 72);
        /* C(10x r3): 무적 중 접촉은 피해가 없는데 히트스톱까지 걸려 화면만
           끊겼다 — 실제 피해·실드 소모가 있을 때만 충돌감을 준다 */
        if (!(S.invuln > 0)) S.hitstop = Math.max(S.hitstop, 0.05);   /* v2.1: 충돌감 */
        damageSquad(dmg, sp2.x, sp2.y);
        /* B(10x-1): 접촉 연쇄 상한 강화.
           C(10x r3): 종전에는 병력·실드가 실제로 변했을 때만 쿨다운이 걸려,
           무적 중이거나 병력 1 바닥에서는 뒤 개체까지 전부 히트스톱·흔들림·
           피격음을 연발했다. 접촉이 판정된 이상 결과와 무관하게 쿨다운을
           걸어 연쇄 상한이 항상 같은 규칙으로 작동하게 한다 */
        S.contactCd = Math.max(S.contactCd, 0.6);
      }
    }
  }

  function damageSquad(dmg, x, y, src) {
    if (!S || S.dying || S.done || !(dmg > 0)) return;  /* 사망 유예 중 재진입·NaN 피해 차단 */
    if (S.invuln > 0) {
      /* D: 무적 중 접촉·함정·방벽이 아무 표시 없이 사라져 '왜 안 줄었지?'가 됐다.
         원인+무적을 한 알약으로 알린다(피해 알약과 태그를 갈라 합산에 섞이지 않게) */
      var ivx = x === undefined ? W / 2 : x, ivy = y === undefined ? H * 0.72 : y;
      float(ivx, ivy - 40, (src || '접촉') + ' · 무적이라 피해 없음', '#bfe9ff', 16, 'invuln');
      return;
    }
    /* 에너지 실드 — 피해 1회를 통째로 막는다 */
    if (S.shield) {
      S.shield = false;
      S.invuln = 0.6;
      S.shieldFlash = 0.6;
      SFX.play('shieldBreak');
      var bx = x === undefined ? W / 2 : x, by = y === undefined ? H * 0.72 : y;
      shieldBreakFx(bx, by, 0);  /* F(7차): 피격 지점에서 금이 번지고 육각 파편이 흩어진다 */
      shake(8);
      /* 토스트 대신 피격 위치·방향이 붙은 알약 하나로 — 어디서 막았는지 바로 보인다.
         방향은 화살표 기호가 아니라 쪽 이름(왼쪽/오른쪽/정면)으로 적는다 (변경 2와 같은 규칙) */
      var sBase = proj(S.viewX, 0, G.zSquad);
      var sDir = bx < sBase.x - 26 ? -1 : bx > sBase.x + 26 ? 1 : 0;
      var sf = float(bx, by - 54, (sDir < 0 ? '왼쪽 ' : sDir > 0 ? '오른쪽 ' : '정면 ') + '🛡 실드 방어', '#9ff5ea', 19, 'dmg');
      if (sf) { sf.kind = 'shield'; sf.hitX = bx; sf.hitY = by; sf.dir = sDir; }
      syncHUD();
      return;
    }
    var squadBeforeDmg = S.squad;
    S.squad = Math.round(S.squad - dmg);
    S.killCombo = 0; S.killComboT = 0; /* v2: 피격하면 킬 콤보만 끊김 */
    SFX.play('hurt'); shake(11);
    flash('rgba(255,70,90,.16)', 0.5);
    /* 어느 쪽에서 맞았는지 — 알약에 쪽을 말로 적고(왼쪽/오른쪽/정면 접촉 −N),
       실제 피격 위치 마커(drawFloats)는 맞은 쪽에서 분대를 향해 들어오는 화살촉으로
       같은 방향을 가리킨다. 읽는 규칙을 하나로 통일해 기호 방향을 해석할 필요가 없다 */
    var dBase = proj(S.viewX, 0, G.zSquad);
    var hx2 = x || dBase.x, hy2 = y || H * 0.72;
    var dDir = hx2 < dBase.x - 26 ? -1 : hx2 > dBase.x + 26 ? 1 : 0;
    /* E(5차): 실제 피해가 들어간 순간 분대 자체가 맞은 반대쪽으로 움찔한다.
       기존 무적 깜빡임(v114)은 실드 방어·재편성 때만 켜져 접촉/함정/방벽 피해에는
       분대 스프라이트가 아무 반응이 없었다. invuln을 건드리면 후속 피해가 막혀
       규칙이 바뀌므로 표시 전용 타이머를 따로 둔다 */
    S.hurtFxT = 0.38; S.hurtFxDir = dDir;
    /* D: 알약 숫자는 명목 피해가 아니라 실제 손실 — 병력 1 바닥에 걸리면
       종전엔 줄지 않았는데도 '−4'가 떠 거짓 숫자가 됐다. 원인(접촉/톱니/
       가시/방벽)도 함께 적어 토스트 중복 없이 한곳에서 읽히게 한다.
       무한 모드 하트 소진(재편성·죽음)은 그만큼 잃은 것으로 센다 */
    var actualLoss = (S.mode === 'endless' && squadBeforeDmg - dmg <= 0)
      ? Math.min(dmg, squadBeforeDmg)
      : squadBeforeDmg - clamp(Math.round(squadBeforeDmg - dmg), 1, SQ_MAX);
    var srcTxt = src || (dDir < 0 ? '왼쪽 접촉' : dDir > 0 ? '오른쪽 접촉' : '정면 접촉');
    var df = float(hx2, hy2, actualLoss > 0 ? srcTxt + ' −' + actualLoss : srcTxt + ' · 병력 1 유지', '#ffc2cd', 24, 'dmg');
    if (df) { df.hitX = hx2; df.hitY = hy2; df.dir = dDir; }
    if (S.mode === 'endless') {
      if (S.squad <= 0) {
        S.hearts--;
        if (S.hearts <= 0) { S.squad = 1; S.dying = true; S.phase = 'resolve'; S.flowT = 1.1; syncHUD(); return; }
        S.squad = 8; S.invuln = 1.1;
        toast('하트 −1 · 분대 8 재편성');
      }
    } else {
      S.squad = clamp(S.squad, 1, SQ_MAX);
      if (S.squad <= 1) { toast('⚠ 분대 전멸 위기 — 게이트로 회복!', 2800, true);  /* v107 */ }
    }
    if (S.round) refreshGateLabels();
    refreshPrompt();
    syncHUD();
  }

  function updateBarrels(d) {
    for (var i = S.barrels.length - 1; i >= 0; i--) {
      var b = S.barrels[i];
      if (b.hitT > 0) b.hitT = Math.max(0, b.hitT - d);
      b.ph += d * 2.2;
      if (b.knock > 0) {
        var stb = Math.min(b.knock, 2600 * d);
        b.z += stb; b.knock -= stb;
      } else {
        /* G7: 원거리 구간만 가속, 종전 스폰 상한(1420) 이하에서는 종전 속도 유지 — 사격 창 무변경 */
        b.z -= gateHoldV(b.z, farApproachV(b.z, S.speed * 0.55, 1420, 1.35)) * d;
      }
      if (b.z < G.zSquad + 40) {
        S.barrels.splice(i, 1);
        /* C-items: 보장 등장한 배럴을 못 깨고 놓치면 카운터를 소프트 구간으로
           되돌려, 다음 보장까지 최대 (hard-soft+1)배럴로 다시 묶는다
           (드론 기준 6배럴 — 보장이 '등장'에서 끝나지 않게) */
        if (b._pity && b.kind && PICKUP_PITY[b.kind]) {
          var pityM = pickupPity();
          pityM[b.kind] = Math.max(pityM[b.kind] || 0, PICKUP_PITY[b.kind].soft);
        }
        /* C(심층2): 못 깨고 지나간 배럴이 소리 없이 사라져, 쏘던 대상이
           명중으로 없어진 것인지 놓친 것인지 알 수 없었다. 놓친 것만
           회색 알약으로 남긴다(피해 없음 — 병력 배럴도 마찬가지) */
        if (!S.done && S.floats) {
          var mp = proj(b.x, 0, G.zSquad + 40);
          var mLabel = b.kind && b.kind !== 'troop'
            ? PICKUP_META[b.kind].icon + ' ' + PICKUP_META[b.kind].label + ' 놓침'
            : '+' + b.val + ' 병력 놓침';
          float(mp.x, mp.y - 54, mLabel, '#aebfd2', 14, 'barrelMiss' + (b.x < 0 ? 'L' : 'R'));
        }
      }
    }
  }

  /* ══════════════ 도로 위 함정 — 회전 톱니 · 바닥 전기 가시 ══════════════
     부술 수 없는 회피형 장애물. 레인 한쪽을 덮으므로 반대 레인으로 피해야 한다.
     · 게이트 앞뒤 안전 버퍼(z)에는 절대 만들지 않는다 (gateZ-900 보다 앞)
     · 적 무리·배럴과 z가 겹치는 레인에는 만들지 않는다 (피할 수 없는 배치 금지)
     · 밟으면 병력 −2, 에너지 실드가 있으면 1회 방어 */
  function laneClear(lx, z) {
    var i, t;
    for (i = 0; i < S.zs.length; i++) {
      t = S.zs[i];
      if (Math.abs(t.z - z) < 320 && Math.abs(t.x - lx) < G.road * 0.7) return false;
    }
    for (i = 0; i < S.barrels.length; i++) {
      t = S.barrels[i];
      if (Math.abs(t.z - z) < 260 && Math.abs(t.x - lx) < G.road * 0.6) return false;
    }
    for (i = 0; i < S.defs.length; i++) {
      t = S.defs[i];
      if (Math.abs(t.z - z) < 320 && Math.abs(t.x - lx) < G.road * 0.9) return false;
    }
    for (i = 0; i < S.traps.length; i++) {
      t = S.traps[i];
      /* C(6차): 반대 레인 함정 사이 간격은 속도에 비례 — 고속(무한 후반)에서도
         레인을 바꿀 시간(약 1.4초)이 유지된다 */
      if (Math.abs(t.z - z) < 520 * clamp(S.speed / 360, 1, 1.6)) return false;
    }
    for (i = 0; i < (S.cages || []).length; i++) {  /* C: 구조 캡슐과 같은 레인에 겹치지 않게 */
      t = S.cages[i];
      if (Math.abs(t.z - z) < 300 && Math.abs(t.x - lx) < G.road * 0.6) return false;
    }
    /* D(10x r4): 거리(z)가 아니라 도착 시간으로 겹침을 본다. 함정은 도로
       속도(1.0), 적·캡슐은 그보다 느리게 다가와 스폰 시점 z 간격만으로는
       도착 순간 겹침을 못 막았다 — 안전 레인으로 피한 자리에 적 접촉이
       같은 순간 닿으면 피할 수 없는 배치가 되고, 캡슐이 같은 순간 지나가면
       '캡슐을 쏠 것인가 함정을 피할 것인가'가 예고 없는 양자택일이 된다.
       안전 레인 적·어느 쪽이든 캡슐의 도착이 함정 도착 ±0.55초 안이면
       이 자리는 버리고 다음 기회에 다시 뽑는다(양쪽 다 막히면 기존대로 연기). */
    var trapEta = (z - G.zSquad) / Math.max(1, S.speed);
    for (i = 0; i < S.zs.length; i++) {
      t = S.zs[i];
      if (t.dead || t.dying > 0) continue;
      if (Math.abs(t.x + lx) < G.road * 0.62 && Math.abs(contactEta(t) - trapEta) < 0.55) return false;
    }
    for (i = 0; i < (S.cages || []).length; i++) {
      t = S.cages[i];
      var cageEta0 = (t.z - (G.zSquad + 40)) / Math.max(1, S.speed * 0.50);
      if (Math.abs(cageEta0 - trapEta) < 0.55) return false;
    }
    return true;
  }

  /* D: forceLane/forceZ를 주면 좋은 게이트 쪽 경로 리스크로 그 레인·자리에 놓는다.
     자리 안전 검사(laneClear)와 게이트 버퍼는 무작위 함정과 똑같이 적용된다. */
  function spawnTrap(forceLane, forceZ) {
    if (!S || S.phase !== 'gate') return false;
    if (S.traps.length >= 2) return false;
    /* G7: 함정은 게이트 앞쪽에만 놓는 구조라 게이트(2600)보다 멀리 보낼 수 없다.
       대신 최소 거리를 1500으로 올리고 게이트 버퍼를 1000→720으로 줄여
       종전 1190~1600 팝인 구간을 1500~1880으로 후퇴시킨다(반응시간 하한 1.9초는 유지,
       게이트 통과와의 간격도 약 2초 이상 남는다). 늘어난 접근(약 0.8초)은 주기로 보정 */
    var zMin = Math.max(1500, G.zSquad + S.speed * 1.9);  /* C(6차): 도착까지 최소 약 1.9초 반응시간 보장 */
    var zMax = Math.min(S.gateZ - 720, 2050);      /* 게이트 뒤 안전 버퍼를 비운다 */
    if (zMax < zMin + 60) return false;
    var z = forceZ ? Math.min(forceZ, zMax) : rnd(zMin, zMax);
    if (z < zMin) return false;
    var lanes = forceLane ? [forceLane] : (Math.random() < 0.5 ? [1, -1] : [-1, 1]);
    var lane = 0;
    for (var li = 0; li < lanes.length; li++) {
      if (laneClear(lanes[li] * G.road * 0.5, z)) { lane = lanes[li]; break; }
    }
    if (!lane) return false;                        /* 양쪽 다 막혔으면 다음 기회에 */
    var kind = Math.random() < 0.55 ? 'saw' : 'spike';
    S.traps.push({
      kind: kind,
      x: lane * G.road * 0.5, z: z,
      wHalf: G.road * 0.34,
      ph: rnd(0, 6.3), spin: rnd(0, 6.3),
      hitT: 0, done: false, warnedUrgent: false, wasThreat: false  /* B(심층2-2): 긴급 경고 1회·회피 피드백 판정용 */
    });
    S.trapN = (S.trapN || 0) + 1;
    SFX.play('trapWarn', { pan: lane * 0.55 });  /* B(심층2-2): 어느 쪽 함정인지 귀로도 — 먼 스폰은 페이드인이라 소리가 먼저 온다 */
    if (S.trapN === 1) toast(S.mode === 'campaign' && S.stageIdx >= 1
      ? '⚠ 함정 예고 — 붉은 띠 레인을 피해 반대쪽으로'
      : (kind === 'saw' ? '⚠ 회전 톱니 — 반대 레인으로 피하세요' : '⚠ 전기 가시 — 반대 레인으로 피하세요'));
    return true;
  }

  function updateTraps(d) {
    if (S.phase === 'gate') {
      S.trapT -= d;
      /* C: ②부터 함정 주기 소폭 강화, ⑤ 결전은 한 단계 더. 동시 최대 2개·게이트 버퍼는 기존 그대로 */
      if (S.trapT <= 0) S.trapT = spawnTrap()
        ? (S.mode === 'campaign' && S.stageIdx >= 4 ? rnd(5.2, 7.7)
          : (S.mode === 'campaign' && S.stageIdx >= 1 ? rnd(6.0, 8.7) : rnd(6.7, 10.2)))  /* G7: 원거리화 접근 지연(약 0.8초)만큼 주기 축소 */
        : 0.35;
    }
    for (var i = S.traps.length - 1; i >= 0; i--) {
      var t = S.traps[i];
      t.ph += d * 2.6;
      t.spin += d * (S.traps[i].kind === 'saw' ? 7.5 : 2);
      if (t.hitT > 0) t.hitT = Math.max(0, t.hitT - d);
      t.z -= S.speed * d;                            /* 도로에 고정된 장애물 */
      /* B(심층2-2): 위협 구간(도착 2.2초 안 + 현재/예상 위치가 판정 폭 안)을
         기록하고, 도착 1초 전에도 그 레인이면 방향성 긴급 경고를 한 번 더
         울린다. 종전에는 스폰 시점 경고음뿐이라 게이트 식을 읽다 함정을
         놓치면 시각 깜빡임만으로 알아채야 했다 */
      if (!t.done && t.z > G.zSquad + 24) {
        var etaT = (t.z - G.zSquad) / Math.max(1, S.speed);
        var halfT = t.wHalf * 0.62 + 6;
        if (etaT <= 2.2 && (Math.abs(S.px - t.x) < halfT || Math.abs(steerAimX() - t.x) < halfT)) {
          t.wasThreat = true;
          if (etaT <= 1.0 && !t.warnedUrgent) {
            t.warnedUrgent = true;
            SFX.play('trapWarn', { pan: (t.x < 0 ? -0.55 : 0.55), urgent: true });
          }
        }
      }
      if (!t.done && t.z <= G.zSquad + 24) {
        t.done = true;
        var half = t.wHalf * 0.62 + 6;
        var margin = Math.abs(S.px - t.x) - half;
        if (margin < 0) trapHit(t);
        else if (margin < G.road * 0.16) {
          /* B(심층2-2): 아슬아슬 회피는 타이밍을 배울 순간 — 종전에는
             맞을 때만 피드백이 있어 '얼마나 여유가 있었는지' 알 수 없었다 */
          var dp = proj(S.viewX, 0, G.zSquad);
          float(dp.x, dp.y - 96, '아슬아슬 회피!', '#9dffc8', 16, 'dodge');
          ring(dp.x, dp.y - 18, '#7dffb8', 52);
          SFX.play('dodge');
        } else if (t.wasThreat) {
          var dp2 = proj(S.viewX, 0, G.zSquad);
          float(dp2.x, dp2.y - 96, '함정 회피 ✓', '#b8ffd4', 14, 'dodge');
        }
      }
      if (t.z < G.zSquad - 300) S.traps.splice(i, 1);
    }
  }

  function trapHit(t) {
    var p = proj(t.x, 0, G.zPass + 24);
    t.hitT = 0.55;
    /* B(심층2-2): 무적·실드로 막히는 경우에도 종전에는 흔들림·플래시·
       함정음이 실제 피해와 똑같이 터져 '맞았는데 왜 안 줄지?'가 됐다.
       막힘은 damageSquad의 알약·실드 연출이 전담하고 여기서는 가볍게만 */
    var blocked = S.invuln > 0 || S.shield;
    if (blocked) {
      burst(p.x, p.y - 20, 8, '#bfe9ff', 0.7);
      ring(p.x, p.y - 18, '#9fd8ff', 44);
    } else {
      SFX.play('trap');
      shake(13); flash('rgba(255,120,60,.18)', 0.5);
      burst(p.x, p.y - 20, 20, '#ffb27a', 1.1);
      ring(p.x, p.y - 18, '#ff9a5a', 70);
    }
    var before = S.squad;
    damageSquad(2, p.x, p.y - 46, t.kind === 'saw' ? '회전 톱니' : '전기 가시');  /* D: 원인·실제 손실은 피해 알약이 전담(토스트 중복 제거) */
    if (S.squad < before) {
      /* C(6차): 함정 직후 적 접촉까지 연쇄로 맞지 않게 짧은 회복 무적 */
      S.invuln = Math.max(S.invuln || 0, 0.6);
    }
  }

  /* 🚀 바주카 — 주기적으로 발사되는 광역 폭발탄 */
  function updateRockets(d) {
    if (S.rocketT > 0) {
      S.rocketCd -= d;
      /* E(타격 동기화): 남은 시간을 버리지 않고 이어받아 발사 주기가
         프레임 경계에 끌려다니지 않게 한다 */
      if (S.rocketCd <= 0) { S.rocketCd += ROCKET_CD; if (S.rocketCd <= 0) S.rocketCd = ROCKET_CD; launchRocket(); }
    }
    for (var i = S.rockets.length - 1; i >= 0; i--) {
      var r = S.rockets[i];
      r.t += d;
      r.z += 2350 * d;
      var boom = !(r.z < BULLET_END);  /* z NaN 로켓도 폭발 처리로 제거 */
      if (!boom) {
        for (var k = 0; k < S.zs.length; k++) {
          var e = S.zs[k];
          if (e.z <= r.z + 26 && e.z >= r.z - 60 && Math.abs(e.x - r.x) < e.wHalf + 40) {
            boom = true;
            r.z = e.z;   /* E(타격 동기화): 폭발 연출·소리를 적 위치에 정확히 맞춘다(지나친 위치에서 터지지 않게) */
            break;
          }
        }
      }
      if (boom) { explodeRocket(r); S.rockets.splice(i, 1); }
    }
  }

  function launchRocket() {
    var fit = squadFit(squadVisual(S.squad));
    var base = proj(S.viewX, 0, G.zSquad);
    S.rockets.push({ x: S.viewX, y: fit.h * 0.70, z: G.zSquad + 34, t: 0 });
    S.muzzle = 0.12;
    S.recoil = Math.max(S.recoil, 0.18);
    SFX.play('rocketLaunch');
    burst(base.x, base.y - fit.h * 0.78, 9, '#ffd0a0', 0.6);
  }

  function explodeRocket(r) {
    var p = proj(r.x, r.y || 0, r.z);
    S.hitstop = Math.max(S.hitstop, 0.05);
    shake(16);
    flash('rgba(255,150,80,.20)', 0.45);
    SFX.play('boom');
    burst(p.x, p.y - 22, 40, '#ffc27a', 1.6);
    burst(p.x, p.y - 22, 16, '#fff0c4', 0.9);
    ring(p.x, p.y - 18, '#ffdca4', 96);
    ring(p.x, p.y - 18, '#ff9a5a', 62);
    bigPop('광역 폭발!', '#ffd7a4', p.x, p.y - 46);
    for (var k = S.zs.length - 1; k >= 0; k--) {
      var e = S.zs[k];
      if (Math.abs(e.z - r.z) > 280) continue;
      if (Math.abs(e.x - r.x) > G.road * 0.95) continue;
      hitEnemy(e, 4, r.x);
    }
    if (S.boss && S.boss.hp > 0) S.boss.wear = (S.boss.wear || 0) + 0.12;
  }

  /* ══════════ C(탑로드 3): ③ 구조 캡슐 · ④ 광역 펄스 ══════════
     둘 다 캠페인 전용. 캡슐은 게이트 안전 구간 밖에만, 펄스는 게이트가
     가까울 때 발사를 미뤄 식 배지·판정 순간을 가리지 않는다. */
  function cageSpotClear(x, z) {
    var i, t;
    /* D(10x r4): 적 무리와 같은 자리 겹침도 막는다. 종전에는 함정·배럴·방벽만
       검사해 캡슐이 적 뒤에 숨어 라벨이 가려지고, 탄도 앞의 적에게 먼저
       먹혀 '쏴도 안 맞는 캡슐'이 될 수 있었다 */
    for (i = 0; i < S.zs.length; i++) { t = S.zs[i]; if (!t.dead && !(t.dying > 0) && Math.abs(t.z - z) < 300 && Math.abs(t.x - x) < G.road * 0.6) return false; }
    for (i = 0; i < S.traps.length; i++) { t = S.traps[i]; if (Math.abs(t.z - z) < 320 && Math.abs(t.x - x) < G.road * 0.7) return false; }
    for (i = 0; i < S.barrels.length; i++) { t = S.barrels[i]; if (Math.abs(t.z - z) < 280 && Math.abs(t.x - x) < G.road * 0.6) return false; }
    for (i = 0; i < S.defs.length; i++) { t = S.defs[i]; if (Math.abs(t.z - z) < 340 && Math.abs(t.x - x) < G.road * 0.9) return false; }
    return true;
  }

  function spawnCage(force) {
    if (!S || S.mode !== 'campaign' || S.stageIdx < 2) return false;
    if (!force && (S.phase !== 'gate' || S.cages.length >= 1)) return false;
    /* 자리 후보를 앞뒤로 몇 개 시도 — 배럴·함정과 겹쳐 계속 미뤄지지 않게 */
    var zBase = rnd(2280, 2420), z = 0, side = 0;   /* G7: 종전 1350~1550 중간 팝인 → 먼 거리 스폰 */
    var sides = Math.random() < 0.5 ? [1, -1] : [-1, 1];
    for (var zi = 0; zi < 3 && !side; zi++) {
      var zTry = gateClearFarZ(zBase + (zi === 1 ? 280 : (zi === 2 ? -280 : 0)), 520);   /* G7 */
      if (!zTry) continue;
      for (var i = 0; i < sides.length; i++) {
        if (cageSpotClear(sides[i] * G.road * 0.52, zTry)) { side = sides[i]; z = zTry; break; }
      }
    }
    if (!side) return false;                       /* 게이트·장애물과 겹치는 자리뿐 — 다음 기회에 */
    var hp = S.stageIdx >= 4 ? 14 : 12;
    /* C(6차): 보상은 병력 연동 — 적을 때 +1(회복), 많을 때 −1(눈덩이 방지).
       실제 값은 라벨에 그대로 표시되므로 판단 정보는 숨기지 않는다. */
    var val = (S.stageIdx >= 4 ? 5 : 4) + (S.squad <= 8 ? 1 : (S.squad >= 28 ? -1 : 0));
    val = clamp(val, 3, 6);
    S.cages.push({
      cage: true, x: side * G.road * 0.52, z: z,
      hp: hp, maxHp: hp, val: val,
      wHalf: 38, ph: rnd(0, 6.3), dead: false, hitT: 0, cracked: false,
      wobble: 0, crackStage: 0, almost: false, sfxAt: -9  /* B(심층2-2): 흔들림·균열 단계·전용 피격음 솎음 */
    });
    S.cageN = (S.cageN || 0) + 1;
    if (S.cageN === 1) toast('🛟 ' + (side < 0 ? '왼쪽' : '오른쪽') + ' 구조 캡슐 +' + val + ' — 쏴서 깨면 합류 (못 깨도 피해 없음)', 2400);
    /* D(10x r4): 종전에는 방벽 경고음(barrierWarn, 낮은 2연타)을 그대로 써서
       구조 기회와 위협이 귀로 구분되지 않았고 방향도 없었다 — 밝은 상승
       차임 + 캡슐 쪽 팬으로 어느 쪽 기회인지 소리만으로 읽히게 한다 */
    SFX.play('cageWarn', { pan: side * 0.55 });
    return true;
  }

  function hitCage(c, dmg) {
    if (!c || c.dead) return;
    c.hp -= dmg;
    c.hitT = 0.14;
    c.wobble = 1;  /* B(심층2-2): 맞을 때마다 캡슐이 흔들려 착탄이 몸으로 읽힌다(종전 유리 알파 변화뿐) */
    var p = proj(c.x, 0, c.z);
    burst(p.x, p.y - 34, 6, '#bdfaff', 0.6);
    sparks(p.x, p.y - 34, 5, '#d8fbff', 0.9);
    if (c.hp > 0) {
      /* B(심층2-2): 균열을 75/50/25% 3단계로 — 종전에는 절반에서 한 번
         알리고 끝이라 HP 12 중 앞 6발은 진행감이 없었다. 단계가 오를
         때만 문구를 띄우고, 유리 균열선(drawCage)은 단계만큼 늘어난다 */
      var stage = c.hp <= c.maxHp * 0.25 ? 3 : c.hp <= c.maxHp * 0.5 ? 2 : c.hp <= c.maxHp * 0.75 ? 1 : 0;
      if (stage > (c.crackStage || 0)) {
        c.crackStage = stage; c.cracked = stage >= 2;
        float(p.x, p.y - 78, stage >= 3 ? '캡슐 금이 크게!' : '캡슐 균열!', '#bdfaff', 14);
        ring(p.x, p.y - 36, '#8ff8ee', 40 + stage * 8);
      }
      if (!c.almost && c.hp <= 2) {
        c.almost = true;
        float(p.x, p.y - 96, '조금만 더!', '#ffe9a8', 15);
      }
      /* 전용 피격음 — 깨질수록 음이 올라가 진행이 귀로도 들린다(0.07초 솎음) */
      var wtC = S.worldT || 0;
      if (wtC - (c.sfxAt === undefined ? -9 : c.sfxAt) >= 0.07) {
        c.sfxAt = wtC;
        SFX.play('cageHit', { k: 1 - c.hp / c.maxHp, pan: clamp((p.x / Math.max(1, W)) * 2 - 1, -1, 1) * 0.5 });
      }
      return;
    }
    c.dead = true;
    var idx = S.cages.indexOf(c);
    if (idx >= 0) S.cages.splice(idx, 1);
    S.score += 60;
    S.hitstop = Math.max(S.hitstop, 0.04);
    burst(p.x, p.y - 36, 30, '#bdfaff', 1.2);
    sparks(p.x, p.y - 36, 16, '#ffffff', 1.4);
    ring(p.x, p.y - 36, '#8ff8ee', 58);
    ring(p.x, p.y - 84, '#bdfaff', 34);  /* B(심층2-2): 링 근접 병합을 피해 위쪽에 두 번째 링 */
    bigPop('🛟 구조 성공 +' + c.val, '#bdfaff', p.x, p.y - 74);
    SFX.play('itemGet', { pan: sfxPan(p.x) });  /* E(10x r4): 캡슐 위치에서 */
    gainSquad(c.val, p.x, p.y - 40, true);         /* 기존 증원 연출(팝콘) 재활용 */
  }

  function pulseTargets() {
    var targets = [];
    for (var i = 0; i < S.zs.length; i++) {
      var e = S.zs[i];
      if (!e.dead && !(e.dying > 0) && e.z > G.zSquad + 60 && e.z <= 1400) targets.push(e);
    }
    targets.sort(function (a, b) { return a.z - b.z; });
    if (targets.length > 10) targets.length = 10;  /* 가까운 순 최대 10기 — 파티클 폭주 방지 */
    return targets;
  }
  function firePulse() {
    var targets = pulseTargets();
    if (!targets.length) return false;
    S.pulseN = (S.pulseN || 0) + 1;
    S.pulseCd = pulsePeriod();
    S.pulseWarned = false; S.pulseTick2 = false;
    /* B(심층2-2): 명중 지점을 기록해 파면이 닿는 순서대로 아크를 잇는다.
       종전에는 분대 발밑 링(근접 병합으로 사실상 1겹)+범용 boom뿐이라
       먼 적이 왜 죽었는지 화면에서 연결이 안 됐다 */
    S.pulseFx = { t: 0, life: 0.55, hits: targets.map(function (e) { return { x: e.x, z: e.z }; }) };
    var base = proj(S.viewX, 0, G.zSquad + 60);
    ring(base.x, base.y - 26, '#ffca9e', 120);
    burst(base.x, base.y - 30, 22, '#ffc27a', 1.1);
    shake(5);
    SFX.play('pulse');  /* 바주카·배럴과 다른 전용음 */
    var kills = 0;
    for (var k = 0; k < targets.length; k++) {
      hitEnemy(targets[k], 2, S.viewX);
      if (targets[k].dead) kills++;
    }
    /* C(6차): 몇 기를 쓸었는지까지 보여 줘 펄스 효과를 학습·체감하게 한다 */
    bigPop(kills ? '💥 광역 펄스 · ' + kills + '기 처치' : '💥 광역 펄스 · ' + targets.length + '기 명중',
      '#ffd7a4', W / 2, H * 0.80);  /* 게이트 배지 띠를 피해 하단 */
    return true;
  }

  function updateStageFeatures(d) {
    if (!S || S.mode !== 'campaign') return;
    if (S.pulseFx) { S.pulseFx.t += d; if (S.pulseFx.t >= S.pulseFx.life) S.pulseFx = null; }  /* B(심층2-2): resolve로 넘어가도 파면은 마저 퍼진다 */
    /* ③ 구조 캡슐 — 3스테이지부터, 한 번에 1개, 놓쳐도 피해 없음 */
    if (S.stageIdx >= 2) {
      if (S.phase === 'gate' && !S.cages.length) {
        S.cageT -= d;
        if (S.cageT <= 0) S.cageT = spawnCage(false) ? rnd(8.4, 12.4) : 1.2;   /* G7: 원거리 접근 지연(약 2.6초)만큼 주기 축소 — 등장 빈도 유지 */
      }
      for (var i = S.cages.length - 1; i >= 0; i--) {
        var c = S.cages[i];
        if (c.hitT > 0) c.hitT = Math.max(0, c.hitT - d);
        if (c.wobble > 0) c.wobble = Math.max(0, c.wobble - d * 3.2);
        c.ph += d * 2.2;
        c.z -= gateHoldV(c.z, farApproachV(c.z, S.speed * 0.50, 1550, 1.35)) * d;   /* G7: 원거리만 가속, 종전 스폰 상한(1550) 이하는 배럴(0.55)보다 살짝 느리게 — 쏠 시간 확보 */
        if (c.z < G.zSquad + 40) {
          /* B(심층2-2): 쏘다 만 캡슐이 소리 없이 사라지면 투자한 탄이
             허공에 뜬다 — 피해 없음까지 한 줄로 닫아 준다.
             D(10x r4): 안 쏜 캡슐도 같은 줄로 닫는다. 배럴 놓침은 이미
             항상 알리는데 캡슐만 조용해, 게이트 식을 읽다 캡슐을 놓친
             경우 '있었는지도 몰랐다'가 됐다. 태그 병합이라 중복은 없다 */
          var mp = proj(c.x, 0, G.zSquad + 40);
          float(mp.x, mp.y - 84, c.hp < c.maxHp ? '캡슐 지나감 · 피해 없음' : '🛟 캡슐 지나감 · 피해 없음', '#9fd8e8', 13, 'cageMiss');
          S.cages.splice(i, 1);
        }
      }
    }
    /* ④ 광역 펄스 — 4스테이지부터 주기 발사. 게이트 판정 직전·적 없음이면 미룬다 */
    if (S.stageIdx >= 3 && S.phase === 'gate') {
      S.pulseCd -= d;
      if (S.pulseCd > 1.2) S.pulseWarned = false;
      /* D(10x r4): 예고가 헛예고가 되지 않게 대상이 사라지면 예고 자체를
         거둔다. 종전에는 예고 1초 안에 대상을 다 잡으면 링·칩이 '발사 임박'인
         채로 발사만 조용히 연기돼, 예고가 거짓말을 했다 */
      if (S.pulseWarned && !pulseTargets().length) { S.pulseWarned = false; S.pulseTick2 = false; }
      /* C(6차): 실제로 나갈 조건(적 있음·게이트 여유)이 갖춰진 1초 전에만
         예고 링+문구+틱 — 미뤄질 발사를 예고해 헛기대하게 하지 않는다.
         D(10x r4): 게이트 여유는 지금 위치가 아니라 발사 시점 위치로 본다.
         종전에는 예고 시작 때 게이트가 버퍼 밖에 있어도 예고 1초 동안
         속도만큼(캠페인 400z) 다가와 발사 순간 버퍼 안이라 연기되는 경우가
         흔했다 — 링이 다 수축하고 틱이 두 번 울린 뒤 아무 일도 없었다 */
      if (!S.pulseWarned && S.pulseCd <= 1.0 && S.pulseCd > 0.12 &&
          S.gateZ - S.speed * S.pulseCd > G.zPass + 560 && pulseTargets().length) {
        S.pulseWarned = true; S.pulseTick2 = false;
        var pb = proj(S.viewX, 0, G.zSquad + 60);
        ring(pb.x, pb.y - 26, '#ffca9e', 86);
        /* C(7차): 게이트 근접·적 없음으로 연기된 발사는 쿨다운 0.35초부터 다시
           예고되므로 '1초 전' 고정 문구가 거짓이 됐다 — 실제 남은 시간으로 적는다 */
        /* D(10x r4): 몇 기가 맞을지까지 — 대상 레티클(drawPulseFx)과 같은 수 */
        float(W / 2, H * 0.80, (S.pulseCd > 0.6 ? '💥 펄스 1초 전 · ' : '💥 펄스 곧 발사 · ') + pulseTargets().length + '기', '#ffd7a4', 15, 'pulseWarn');
        SFX.play('tick');
      }
      /* B(심층2-2): 예고 1초를 2단 틱으로 — 0.45초 전 한 번 더 울려
         발사 순간을 귀로 셀 수 있게 한다(차징 링은 drawPulseFx) */
      if (S.pulseWarned && !S.pulseTick2 && S.pulseCd <= 0.45 && S.pulseCd > 0) {
        S.pulseTick2 = true;
        SFX.play('tick');
      }
      if (S.pulseCd <= 0) {
        if (S.gateZ <= G.zPass + 560 || !firePulse()) {
          S.pulseCd = 0.35;
          S.pulseWarned = false; S.pulseTick2 = false;  /* 연기됐으면 실제 발사 1초 전에 다시 예고 */
        }
      }
    }
  }

  /* 총알은 z로 직진(확산탄은 x도 이동) — x가 겹치고 z가 만나는 적/방벽/배럴만 맞는다.
     E(타격 동기화): 착탄 대상은 종류 우선순위가 아니라 가장 가까운 것부터다.
     기존에는 게이트 장벽을 무조건 먼저 검사해 장벽 앞의 적을 건너뛰고
     장벽에 맞았고, 적을 방벽·배럴보다 먼저 검사해 앞의 배럴을 통과해
     뒤의 적을 맞혔다 — 보이는 착탄과 판정이 어긋났다 */
  function updateBullets(d) {
    if (!d) return;   /* 히트스톱 중에는 착탄 판정도 얼린다 — 멈춘 화면에서 피격이 먼저 일어나지 않게 */
    /* C(10x r5·성능): 대상 배열을 한 번만 잡고, 맞은 탄은 splice(호출마다
       뒤 원소 이동+제거 배열 할당) 대신 표시만 해 두고 루프 뒤 한 번에
       압축한다. 처리 순서는 종전과 같은 역순이고, 압축은 남은 탄의
       순서를 보존하므로 판정·그리기 순서는 바뀌지 않는다 */
    var zsA = S.zs, defsA = S.defs, barrelsA = S.barrels, cagesA = S.cages || [];
    var anyDead = false;
    for (var i = S.bullets.length - 1; i >= 0; i--) {
      var b = S.bullets[i];
      var zPrev = b.pz !== undefined ? b.pz : b.z;   /* 첫 프레임은 발사 원점부터 쓸어 검사 */
      b.pz = undefined;
      b.z += BULLET_SPEED * d;
      if (b.vx) b.x += b.vx * d;
      var hit = null, hitGateSide = -1, best = 1e9, k, e;
      for (k = 0; k < zsA.length; k++) {
        e = zsA[k];
        if (e.dead || e.z < zPrev - 8 || e.z > b.z + 8) continue;
        if (Math.abs(b.x - e.x) > e.wHalf + 5) continue;
        if (e.z < best) { best = e.z; hit = e; hitGateSide = -1; }
      }
      for (k = 0; k < defsA.length; k++) {
        e = defsA[k];
        if (e.dead || e.z < zPrev - 8 || e.z > b.z + 8) continue;
        if (Math.abs(b.x - e.x) > e.wHalf + 4) continue;
        if (e.z < best) { best = e.z; hit = e; hitGateSide = -1; }
      }
      for (k = 0; k < barrelsA.length; k++) {
        e = barrelsA[k];
        if (e.dead || e.z < zPrev - 8 || e.z > b.z + 8) continue;
        if (Math.abs(b.x - e.x) > e.wHalf + 5) continue;
        if (e.z < best) { best = e.z; hit = e; hitGateSide = -1; }
      }
      /* C(6차): 구조 캡슐도 최근접 경쟁에 넣는다. 종전에는 적이 하나라도
         걸리면 캡슐을 건너뛰어, 캡슐 앞을 쏴도 뒤의 적이 맞는 것처럼 보였다. */
      for (k = 0; k < cagesA.length; k++) {
        e = cagesA[k];
        if (e.dead || e.z < zPrev - 8 || e.z > b.z + 8) continue;
        if (Math.abs(b.x - e.x) > e.wHalf + 5) continue;
        if (e.z < best) { best = e.z; hit = e; hitGateSide = -1; }
      }
      /* 게이트 장벽도 같은 거리 기준으로 경쟁한다 — 장벽 앞의 적이 먼저 맞는다.
         C(6차): 발사 시점 조준 레인(gateLane) 장벽만 깎인다. 중앙(-1)에서
         쏜 탄과 반대쪽으로 넘어간 탄은 장벽에 닿아도 HP·보너스가 오르지
         않고 작은 불꽃만 튀며 소멸한다(의도치 않은 동시 파쇄·오답 방지). */
      var gateFizzle = false;
      if (S.phase === 'gate' && S.round && S.gateZ >= zPrev - 8 && S.gateZ <= b.z + 8 && S.gateZ < best) {
        for (var gsi = 0; gsi < 2; gsi++) {
          var gs = S.gates[gsi];
          if (!gs || gs.broken || gs.gone || gs.vanishT > 0) continue;  /* F: 소멸한 장벽은 탄이 통과한다 */
          var lo2 = gsi === 0 ? -G.road - 8 : -8;
          var hi2 = gsi === 0 ? 8 : G.road + 8;
          if (b.x < lo2 || b.x > hi2) continue;
          if (b.gateLane === undefined || b.gateLane === gsi) {
            hit = null; hitGateSide = gsi;
          } else {
            gateFizzle = true;
          }
          break;
        }
      }
      if (hitGateSide >= 0) {
        hitGate(hitGateSide, b.dmg, b.x, b.y);
        b._gone = true; anyDead = true;
        continue;
      }
      if (gateFizzle) {
        var fp = proj(b.x, b.y, S.gateZ);
        burst(fp.x, fp.y, 2, '#9fb4cc', 0.35);
        if (b.gateLane === -1 && !S.gateCenterWarned) {
          S.gateCenterWarned = true;
          toast('중앙에서는 장벽이 안 깨진다 — 한쪽 레인으로 붙어라', 1800);
        }
        b._gone = true; anyDead = true;
        continue;
      }
      if (hit) {
        if (hit.cage) hitCage(hit, b.dmg);
        else if (hit.kind) hitBarrel(hit, b.dmg);
        else if (hit.def) hitBarricade(hit, b.dmg);
        else hitEnemy(hit, b.dmg, b.x);
        b._gone = true; anyDead = true;
        continue;
      }
      /* !(z<=END) 형태라 z가 NaN인 탄도 제거된다(기존에는 영원히 남아 매 프레임 그려졌다) */
      if (!(b.z <= BULLET_END) || Math.abs(b.x) > G.road * 1.9) { b._gone = true; anyDead = true; }
    }
    if (anyDead) {
      var bw2 = 0;
      for (var bi2 = 0; bi2 < S.bullets.length; bi2++) {
        if (!S.bullets[bi2]._gone) S.bullets[bw2++] = S.bullets[bi2];
      }
      S.bullets.length = bw2;
    }
  }

  function hitEnemy(z, dmg, srcX) {
    if (!z || z.dead) return;
    var p = proj(z.x, z.hgt || 0, z.z);
    var hx = p.x, hy = p.y - alienBaseH(z.type) * p.s * 0.55;
    z.hp -= dmg;
    z.hitT = 0.16;
    /* C(심층1): 탄이 몸 중심에서 얼마나 벗어나 맞았는지를 피격 방향으로 —
       스쿼시·기울기·사망 방향이 전부 이 값을 따라간다(수치·판정 무변경) */
    z._hitDir = srcX === undefined ? (z.x < 0 ? -0.5 : 0.5)
      : clamp((z.x - srcX) / Math.max(18, z.wHalf || 18), -1, 1);
    /* 게이트 뒤(장벽 너머) 적은 총알에 밀리지 않는다 — 뒤 간격이 흔들리면
       통과 순간 적들이 물러서는 것처럼 보인다. 앞쪽 교전은 그대로 넉백. */
    if (!(S && S.round && S.phase === 'gate' && z.z > S.gateZ)) z._kickZ = (z._kickZ || 0) + 14;  /* C(심층1): 총량은 종전 14 그대로, 적용만 부드럽게 */
    burst(hx, hy, 14, '#ffffff', 0.85);
    sparks(hx, hy, z.hp <= 0 ? 22 : 11, '#ffe9a8', z.type === 'big' ? 1.7 : 1.3);
    if (z.hp <= 0) {
      z.dead = true;
      z.dying = 0.5;               /* v2: 쓰러지는 사망 연출 시간 */
      z.dieDir = (z._hitDir ? Math.sign(z._hitDir) : (z.x < 0 ? -1 : 1)) * Math.max(0.55, Math.abs(z._hitDir || 0)) * (0.85 + Math.random() * 0.45);  /* C(심층1): 맞은 쪽 반대로 날아간다 */
      /* v2 킬 콤보 — 게이트 콤보(S.combo)와 분리해 서로 오염시키지 않는다 */
      S.killCombo = (S.killComboT > 0 ? (S.killCombo || 0) : 0) + 1;
      S.killComboT = 2.5;
      if (S.killCombo > 0 && S.killCombo % 10 === 0) {
        bigPop(S.killCombo + ' 연속 처치!', '#ffd76a', W * 0.5, H * 0.80);  /* v106: 더 아래·작게 */  /* v104: 배지(≤0.40H+높이)와 절대 겹치지 않게 하단 띠 */
        S.score += S.killCombo;
        S.hitstop = Math.max(S.hitstop, 0.045);
      }
      var gain = (S.feverOn ? 1.5 : 1) * 8 + Math.min(12, Math.floor((S.killCombo || 0) / 5) * 2);
      S.score += gain;
      burst(hx, hy, 38, z.type === 'big' ? '#9dff8a' : (z.type === 'shield' ? '#7dffe0' : '#c79bff'), 0.95);
      ring(hx, hy, z.type === 'big' ? '#9dff8a' : '#c79bff', z.type === 'big' ? 64 : 44);
      float(hx, hy - 8, '+' + gain, '#d8ffcf', 12);
      /* E(타격 동기화): 일제·연쇄 처치는 한 번만, 큰 적은 항상.
         E(10x r4): 처치 위치 팬·거리, 큰 적 저음, 연속 처치 음정 상승 */
      impactSfx('kill', z.type === 'big', { pan: sfxPan(hx), dist: sfxDist(z.z),
        heavy: z.type === 'big', combo: S.killCombo || 0 });
      shake(z.type === 'big' ? 7 : 3, (z._hitDir || 0) * 0.7, -1);  /* C(심층1): 처치 흔들림도 피격 방향으로 */
      if (z.type === 'big') S.hitstop = Math.max(S.hitstop, 0.06);
    } else {
      float(hx, hy - 6, '−' + dmg, '#fff3c4', 10);
      hitTickSfx(hx, z.type === 'big' || z.type === 'shield', z.z);   /* E(4차)+r4 거리 */
    }
  }

  function hitBarrel(b, dmg) {
    if (!b || b.dead) return;
    b.hp -= dmg;
    b.hitT = 0.12;
    var p = proj(b.x, 0, b.z);
    var isItem = b.kind && b.kind !== 'troop';
    var rgb = isItem ? PICKUP_META[b.kind].rgb : '255,224,106';
    burst(p.x, p.y - 24, 5, 'rgba(' + rgb + ',1)', 0.55);
    if (b.hp > 0) { hitTickSfx(p.x, false, b.z); return; }   /* E(4차): 깨지기 전 피격도 들리게 */
    b.dead = true;
    var idx = S.barrels.indexOf(b);
    if (idx >= 0) S.barrels.splice(idx, 1);
    S.score += 20;
    if (S.feverOn) { S.feverT += 1.5; float(p.x, p.y - 58, '피버 +1.5s', '#ffd76a', 15, 'feverExt'); }  /* E(6차): 연장 사실이 배지 숫자만으로 묻히지 않게(같은 알약 갱신) */
    burst(p.x, p.y - 24, 26, 'rgba(' + rgb + ',1)', 1.15);
    ring(p.x, p.y - 24, 'rgb(' + rgb + ')', 46);
    /* C(심층2): 재획득 정직 표시 — 시간제 아이템은 합산이 아니라 리셋이고
       실드는 중첩되지 않는데, 종전엔 이미 켜진 상태에서 먹어도 신규 획득과
       똑같은 팝업·토스트('10초간')가 떠서 실제로 늘어난 양을 속였다.
       효과 수치·지속시간은 그대로, 늘어난 초만 계산해 보여 준다 */
    var prevT = b.kind === 'rapid' ? S.rapidT
      : b.kind === 'spread' ? S.spreadT
      : b.kind === 'drone' ? S.droneT
      : b.kind === 'rocket' ? S.rocketT : 0;
    var fullT = b.kind === 'drone' ? DRONE_T : b.kind === 'rocket' ? ROCKET_T : 5;
    var gainT = Math.max(0, fullT - prevT);
    var renewed = prevT > 0;
    var renewNote = renewed ? ' 갱신 +' + gainT.toFixed(1) + 's' : '';
    if (b.kind === 'rapid') {
      S.rapidT = 5;
      SFX.play('itemGet', { kind: 'rapid', renewed: renewed, pan: sfxPan(p.x) });  /* E(10x r4) */
      bigPop('⚡ 연사' + (renewed ? renewNote : '!'), '#ffd27a', p.x, p.y - 52);
      toast(renewed ? '연사 갱신 — 남은 시간 5.0s (+' + gainT.toFixed(1) + 's)'
        : '연사 가속 — 5초간 사격 2배', null, false, 700);
    } else if (b.kind === 'spread') {
      S.spreadT = 5; S.spreadDue = 0.16;   /* 다음 박자에 바로 발사 */
      SFX.play('itemGet', { kind: 'spread', renewed: renewed, pan: sfxPan(p.x) });  /* E(10x r4) */
      bigPop('🔫 확산' + (renewed ? renewNote : '!'), '#dcc0ff', p.x, p.y - 52);
      toast(renewed ? '확산 갱신 — 남은 시간 5.0s (+' + gainT.toFixed(1) + 's)'
        : '확산 탄막 — 5초간 좌우 부채꼴', null, false, 700);
    } else if (b.kind === 'shield') {
      /* F(7차): 이미 켜져 있으면 전개 연출을 처음부터 다시 틀지 않는다.
         C(심층2): 중첩이 안 된다는 사실까지 문구로 알린다 */
      var hadShield = !!S.shield;
      if (!hadShield) { S.shieldDeployT = 0.55; S.shieldBreakT = 0; }
      S.shield = true; S.shieldFlash = hadShield ? 0.35 : 0.8;
      var shBase = proj(S.viewX, 0, G.zSquad);
      ring(shBase.x, shBase.y - 6, '#8df2df', Math.max(60, W * 0.16));
      if (!hadShield) burst(shBase.x, shBase.y - 26, 18, '#9ff5ea', 0.9);
      SFX.play('itemGet', { kind: 'shield', renewed: hadShield, pan: sfxPan(p.x) });  /* E(10x r4): 유지면 짧게 */
      bigPop(hadShield ? '🛡️ 실드 유지' : '🛡️ 실드!', '#9ff5ea', p.x, p.y - 52);
      toast(hadShield ? '이미 실드 보유 — 중첩 없이 1회 방어 유지'
        : '에너지 실드 — 다음 피해 1회 방어', null, false, 700);
    } else if (b.kind === 'drone') {
      /* F(7차): 배럴 위치에서 양옆 슬롯으로 날아 들어온다(연장 획득이면 짧은 펄스만) */
      if (S.droneT <= 0) { S.droneDeployT = 0.6; S.droneFromX = p.x; S.droneFromY = p.y - 30; }
      S.droneFadeT = 0;
      S.droneT = DRONE_T;
      S.droneDue = 0.24;   /* 다음 박자에 바로 발사 */
      SFX.play('itemGet', { kind: 'drone', renewed: renewed, pan: sfxPan(p.x) });  /* E(10x r4) */
      bigPop(renewed ? '🛸 드론' + renewNote : '🛸 지원 드론!', '#b7e2ff', p.x, p.y - 52);
      toast(renewed ? '드론 갱신 — 남은 시간 10.0s (+' + gainT.toFixed(1) + 's)'
        : '지원 드론 2기 — 10초간 자동 사격', null, false, 700);
    } else if (b.kind === 'rocket') {
      S.rocketT = ROCKET_T;
      S.rocketCd = 0.3;
      SFX.play('itemGet', { kind: 'rocket', renewed: renewed, pan: sfxPan(p.x) });  /* E(10x r4) */
      bigPop('🚀 바주카' + (renewed ? renewNote : '!'), '#ffca9e', p.x, p.y - 52);
      toast(renewed ? '바주카 갱신 — 남은 시간 8.0s (+' + gainT.toFixed(1) + 's)'
        : '바주카 장착 — 주기적으로 광역 폭발탄', null, false, 700);
    } else {
      gainSquad(b.val, p.x, p.y - 34, true);
    }
    syncHUD();
  }

  /* 분대 증원 — 팝콘처럼 튀어오르며 합류 */
  function gainSquad(n, x, y, makePopcorn) {
    if (!S || !n) return;
    var fx = x === undefined ? W / 2 : x;
    var fy = y === undefined ? H * 0.62 : y;
    var sqBefore = S.squad;
    S.squad = clamp(S.squad + n, 1, SQ_MAX);
    startSquadCountUp(sqBefore, S.squad);  /* B(탑로드) */
    /* E(10x r4): 팝콘 합류가 있으면 popChain이 그 박자를 맡는다 — 종전에는
       supply 아르페지오가 같은 순간 겹쳐 증원 소리가 두 겹으로 뭉개졌다.
       캡슐(방벽 pods)처럼 팝콘 없는 증원만 supply를 울린다 */
    if (!makePopcorn) SFX.play('supply', { pan: sfxPan(fx) });
    float(fx, fy - 30, '+' + n, '#ffe9a8', 24, 'gain');  /* v109: '분대 N' 머리 위 표시 제거(하단 배지와 중복), +N만 알약 배경으로 */
    if (makePopcorn) popcornSquad(n, undefined, sqBefore);  /* C1: 새 슬롯 판별용 */
    if (S.round) refreshGateLabels();
    refreshPrompt();
    syncHUD();
  }

  /* 에너지 방벽 피격 — 금이 가다가 쾅! */
  function hitBarricade(f, dmg) {
    if (!f || f.dead) return;
    f.hp -= dmg;
    f.hitT = 0.12;
    f.shakeT = 0.18;
    var p = proj(f.x, G.gateTop * f.hgt * 0.5, f.z);
    burst(p.x + rnd(-14, 14), p.y + rnd(-16, 16), 4, '#ffd0d8', 0.55);
    /* E(타격 동기화): 일제 착탄이어도 금 가는 소리는 한 번만.
       E(10x r4): 방벽 위치 팬·거리·깎인 비율 */
    impactSfx('crack', false, { pan: sfxPan(p.x), dist: sfxDist(f.z),
      k: 1 - f.hp / Math.max(1, f.maxHp) });
    if (f.hp > 0) return;
    f.dead = true;
    var idx = S.defs.indexOf(f);
    if (idx >= 0) S.defs.splice(idx, 1);
    var p2 = proj(f.x, 0, f.z);
    S.hitstop = Math.max(S.hitstop, 0.05);
    shake(15);
    flash('rgba(255,180,90,.16)', 0.4);
    SFX.play('barrierBreak');
    burst(p2.x, p2.y - 40, 36, '#ffcf7a', 1.4);
    ring(p2.x, p2.y - 40, '#ffd98a', 96);
    bigPop('방벽 파괴!', '#ffe6a8', p2.x, p2.y - 70);
    for (var i = 0; i < 4; i++) {
      S.pods.push({
        x: f.x + rnd(-40, 40), y: 30, z: f.z,
        vx: rnd(-90, 90), vy: rnd(240, 360),
        t: 0, home: 0.34 + i * 0.07, val: 3
      });
    }
  }

  function updateFx(d, worldD) {
    /* NaN·음수·무한 dt는 모든 수명을 오염시켜 이펙트가 영원히 안 죽게 만든다 — 그 프레임만 건너뛴다 */
    if (!(d >= 0) || !isFinite(d)) return;
    if (S.killComboT > 0) { S.killComboT -= d; if (S.killComboT <= 0) S.killCombo = 0; }
    if (S.invuln > 0) S.invuln = Math.max(0, S.invuln - d);
    if (S.contactCd > 0) S.contactCd = Math.max(0, S.contactCd - d);  /* G(6차) */
    if (S.shake > 0) S.shake = Math.max(0, S.shake - d * 46);
    if (S.flash) { S.flash.a -= d * 3.4;  /* v109: 플래시 빠르게 소멸 */ if (S.flash.a <= 0) S.flash = null; }
    /* E(타격 동기화): 총구 섬광은 월드 시간으로 식는다 — 히트스톱 중 총알은
       얼어 있는데 섬광만 먼저 사라져 발사와 탄이 분리돼 보이지 않게 */
    var wd = worldD === undefined ? d : worldD;
    if (S.muzzle > 0) S.muzzle -= wd;
    if (S.recoil > 0) S.recoil = Math.max(0, S.recoil - d * 2.4);
    if (S.hurtFxT > 0) S.hurtFxT = Math.max(0, S.hurtFxT - d);  /* E(5차) */
    if (S.squadPopT > 0) S.squadPopT = Math.max(0, S.squadPopT - d);  /* B(탑로드) */
    if (S.squadDisp) { S.squadDisp.t += d; if (S.squadDisp.t >= S.squadDisp.dur) S.squadDisp = null; }
    var gates = S.gates;
    for (var gi2 = 0; gi2 < gates.length; gi2++) {
      if (gates[gi2].hitT > 0) gates[gi2].hitT = Math.max(0, gates[gi2].hitT - d);
      if (gates[gi2].riseT > 0) gates[gi2].riseT = Math.max(0, gates[gi2].riseT - d);
      /* F: 반대쪽 소멸 진행 — 끝나면 gone으로 고정하고 라벨 키를 갱신한다 */
      if (gates[gi2].vanishT > 0) {
        gates[gi2].vanishT = Math.max(0, gates[gi2].vanishT - d);
        if (!gates[gi2].vanishT && !gates[gi2].gone) {
          gates[gi2].gone = true;
          refreshGateLabels();
        }
      }
    }
    if (S.shieldFlash > 0) S.shieldFlash = Math.max(0, S.shieldFlash - d * 2.2);
    /* F(7차): 실드·드론 표시 타이머 — 히트스톱 중에도 연출은 이어진다(shieldFlash와 같은 시계) */
    if (S.shieldDeployT > 0) S.shieldDeployT = Math.max(0, S.shieldDeployT - d);
    if (S.shieldBreakT > 0) S.shieldBreakT = Math.max(0, S.shieldBreakT - d);
    if (S.droneDeployT > 0) S.droneDeployT = Math.max(0, S.droneDeployT - d);
    if (S.droneFadeT > 0) S.droneFadeT = Math.max(0, S.droneFadeT - d);
    if (S.droneRecoilT > 0) S.droneRecoilT = Math.max(0, S.droneRecoilT - d);
    /* 아래 배열 정리는 splice 대신 앞으로 당겨 쓰는 압축으로 한다.
       splice(i,1)은 호출마다 제거된 원소 배열을 새로 할당하고 뒤 원소를 전부 밀어,
       한 프레임에 많이 죽으면 O(n²) 이동 + 할당 폭주가 된다. 압축은 O(n)이고
       원소 순서를 보존하므로 그리기 순서(겹침)는 기존과 동일하다.
       덤으로 life가 NaN인 원소는 '살아 있음' 판정을 통과 못 해 자동 정리된다(기존에는 영원히 남았다) */
    var muzzles = S.muzzles, mw = 0;
    for (var mi = 0; mi < muzzles.length; mi++) {
      var mz = muzzles[mi];
      mz.life -= wd;
      if (mz.life > 0) muzzles[mw++] = mz;
    }
    muzzles.length = mw;
    if (S.pass) { S.pass.t -= d; if (S.pass.t <= 0) S.pass = null; }
    var parts = S.parts, pw = 0, partGrav = 220 * d;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      p.life -= d; p.x += p.vx * d; p.y += p.vy * d; p.vy += partGrav;
      if (p.life > 0) parts[pw++] = p;
    }
    parts.length = pw;
    var rings = S.rings, rw = 0, ringK = Math.min(1, d * 9);
    for (var r = 0; r < rings.length; r++) {
      var g = rings[r];
      g.life -= d; g.r = lerp(g.r, g.max, ringK);
      if (g.life > 0) rings[rw++] = g;
    }
    rings.length = rw;
    var floats = S.floats, fw = 0;
    for (var j = 0; j < floats.length; j++) {
      var f = floats[j];
      f.life -= d; f.y += f.vy * d;
      /* B(4차): 보상·게이트 알약은 떠오르다 게이트 배지·먼 적 띠(0.44H 위)로 들어가지 않는다
         (▲+n은 배지 위가 제자리, 피해·명중 틱은 접촉점 표시라 제외) */
      if ((f.kind === 'score' || f.kind === 'gain' || f.kind === 'gate' || f.kind === 'note') &&
          f.tag !== 'gp0' && f.tag !== 'gp1' && f.y < H * 0.44) f.y = H * 0.44;
      if (f.life > 0) floats[fw++] = f;
    }
    floats.length = fw;

    /* ── 유리 파편 — 중력·회전·감속 ── */
    var shards = S.shards, sw = 0;
    var shardGrav = G.gateTop * 2.3 * d, shardDragX = 1 - 0.9 * d, shardDragZ = 1 - 0.6 * d;
    for (var si = 0; si < shards.length; si++) {
      var sh = shards[si];
      sh.life -= d;
      sh.x += sh.vx * d; sh.y += sh.vy * d; sh.z += sh.vz * d;
      sh.vy -= shardGrav;
      sh.vx *= shardDragX; sh.vz *= shardDragZ;
      sh.rot += sh.spin * d;
      if (sh.y < 0) { sh.y = 0; sh.vy *= -0.32; sh.vx *= 0.72; sh.spin *= 0.65; }
      if (sh.life > 0 && sh.z >= 190) shards[sw++] = sh;
    }
    shards.length = sw;

    /* ── 충격파 ── */
    var shocks = S.shocks, qw = 0;
    for (var qi = 0; qi < shocks.length; qi++) {
      var q = shocks[qi];
      q.t += d;
      if (q.t < q.life) shocks[qw++] = q;
    }
    shocks.length = qw;

    /* ── 팝콘 증원 ── */
    var popcorns = S.popcorns, cw = 0;
    for (var ci = 0; ci < popcorns.length; ci++) {
      var pc = popcorns[ci];
      pc.t += d;
      if (pc.t <= pc.life) popcorns[cw++] = pc;
    }
    popcorns.length = cw;

    /* ── 머리 위 큰 숫자 ── */
    var pops = S.pops, ppw = 0;
    for (var pi2 = 0; pi2 < pops.length; pi2++) {
      var pp = pops[pi2];
      pp.t += d;
      if (pp.t < pp.life) pops[ppw++] = pp;
    }
    pops.length = ppw;

    /* ── 방벽 캡슐 — 튀어올랐다가 분대에 빨려 들어간다 ── */
    for (var di = S.pods.length - 1; di >= 0; di--) {
      var pd = S.pods[di];
      pd.t += d;
      if (pd.t < pd.home) {
        pd.x += pd.vx * d; pd.y += pd.vy * d; pd.vy -= 540 * d;
        if (pd.y < 6) { pd.y = 6; pd.vy *= -0.3; }
      } else {
        var kk = Math.min(1, (pd.t - pd.home) / 0.34);
        pd.x = lerp(pd.x, S.px, Math.min(1, 3.2 * d));
        pd.y = lerp(pd.y, 18, Math.min(1, 3.2 * d));
        pd.z = lerp(pd.z, G.zSquad + 30, Math.min(1, 3.0 * d));
        if (kk >= 1) {
          S.pods.splice(di, 1);
          var bp = proj(pd.x, 0, G.zSquad);
          ring(bp.x, bp.y - 26, '#ffe06a', 28);
          gainSquad(pd.val, bp.x, bp.y - 30, false);
        }
      }
    }
  }

  /* 병력 규모에 따른 분대 티어 — 인원이 늘면 화력이 확실히 강해진다.
     rows: 앞줄부터의 인원 구성(원근 종대). 2열씩 3줄 = 최대 6기 표시.
     2열로 두는 이유: 부대가 도로 한쪽 레인 안에 또렷이 들어가야
     플레이어가 어느 레인에 섰는지 보이고 뒤 게이트가 가리지 않는다. */
  var squadVisCacheM = -1, squadVisCache = null;
  function squadVisual(n) {
    var m = Math.max(1, Math.round(n));
    if (!(m >= 1)) m = 1;  /* NaN 병력이 대형 계산 전체를 NaN으로 만들지 않게 */
    /* F(성능): 프레임당 수십 회(clampPX·fire·drawSquad·배지…) 불리며 rows 배열과
       객체를 매번 새로 만들었다. 결과는 병력 정수 m만으로 정해지고 호출부는
       읽기만 하므로(대입하는 곳 없음) 직전 결과를 재사용한다 */
    if (m === squadVisCacheM && squadVisCache) return squadVisCache;
    var vis = squadVisualCompute(m);
    squadVisCacheM = m; squadVisCache = vis;
    return vis;
  }
  function squadVisualCompute(m) {
    /* B(탑로드): 보이는 병사 상한 15→28기. 12명까지 1:1, 그 위로는 실제 증가의
       60%만큼 표시도 늘어 ×2 게이트(12→24)에서 12→19기로 눈덩이가 보인다.
       17기부터는 5열로 밀집시켜 대형 폭 상한(squadFit) 안에서 개체 크기를
       종전 수준으로 유지한다 — 넓어지는 대신 빽빽해져 도로·게이트를 덜 가린다. */
    /* B(7차): 38명에서 표시 28기로 얼어붙던 상한을 완만히 연장 — 43명부터
       10명당 1기씩, 98명에서 34기까지. 29기부터는 6열로 밀집시켜 대형 폭
       상한(squadFit fill)은 그대로 두고 개체만 작아진다. 탄줄기는 이미
       11줄기 상한이라 화력·게이트 HP는 변하지 않는다(표시 전용). */
    var count = m <= 12 ? m : (m <= 38
      ? Math.min(28, 12 + Math.round((m - 12) * 0.6))
      : Math.min(34, 28 + Math.round((m - 38) / 10)));
    var cols = count <= 2 ? count : (count <= 6 ? 3 : (count <= 16 ? 4 : (count <= 28 ? 5 : 6)));
    var rows = [], left = count;
    while (left > 0) { var c = Math.min(cols, left); rows.push(c); left -= c; }
    /* B(탑로드): 탄줄기도 표시 병력에 비례 — 표시 10/14/18/22/26기에서 +1씩,
       최대 11줄기. 늘어난 줄기만큼 발사 간격을 살짝 벌려(fireBaseInterval)
       총 화력 증가를 완만하게 묶고, 게이트 HP도 같은 식으로 따라 오른다. */
    var baseStreams = m >= 19 ? 8 :  /* E: 고정 박자 전환 보상 */ (m >= 9 ? 5 : (m >= 4 ? 3 : 2));
    var streams = Math.min(11, baseStreams + Math.floor(Math.max(0, count - 6) / 4));
    if (m >= 19) return {
      tier: 2, kind: 'mech', rows: rows, count: count, cols: cols,
      label: '메카 분대', rgb: '201,164,255', bolt: '#c9a4ff',
      streams: streams, baseStreams: baseStreams, dmg: 2
    };
    if (m >= 9) return {
      tier: 1, kind: 'elite', rows: rows, count: count, cols: cols,
      label: '정예 부대', rgb: '255,215,106', bolt: '#ffd76a',
      streams: streams, baseStreams: baseStreams, dmg: 1
    };
    return {
      tier: 0, kind: 'marine', rows: rows, count: count, cols: cols,
      label: '해병 분대', rgb: '125,246,255', bolt: '#7df6ff',
      streams: streams, baseStreams: baseStreams, dmg: 1
    };
  }

  /* 표시 인원 — 분대 수가 적으면 앞줄부터 채운다 */
  function squadSlots(vis, n) {
    var list = [], left = Math.max(0, Math.min(n, vis.count));
    for (var r = 0; r < vis.rows.length && left > 0; r++) {
      var cnt = Math.min(vis.rows[r], left);
      left -= cnt;
      list.push({ row: r, cnt: cnt });
    }
    return list;
  }

  /* ----------------------------------------------------------------- draw */
  function drawPlay(t) {
    if (!ctx || !W || !H) return;
    if (S && S.round && (S.phase === 'gate' || S.phase === 'resolve')) refreshGateLabels();  /* v112: 배지 그리기 직전 버튼 동기화 */
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    /* v105: 투명 캔버스 뒤 밝은 페이지 배경이 비치는 흰 프레임 방지 — 어두운 바탕 먼저 */
    ctx.fillStyle = '#050914';
    ctx.fillRect(0, 0, W, H);
    var rm = reducedMotion();  /* E(7차): 모션 축소 — 흔들림·롤·줌 펄스 제거 */
    var sx = 0, sy = 0;
    if (S.shake > 0 && !rm) {
      /* C(심층1): 감쇠하는 사인 진동 — 주축(타격 방향)이 크고 직교축은 작게.
         프레임률과 무관하게 같은 궤적을 그려 '한 번 쾅'으로 읽힌다 */
      var shPh = t * 52 + (S.shakeSeed || 0);
      var shMain = Math.sin(shPh) * S.shake, shPerp = Math.sin(shPh * 1.37 + 1.3) * S.shake * 0.35;
      var shDX = S.shakeDX === undefined ? 0.3 : S.shakeDX, shDY = S.shakeDY === undefined ? -1 : S.shakeDY;
      sx = shDX * shMain - shDY * shPerp;
      sy = (shDY * shMain + shDX * shPerp) * 0.7;
    }
    ctx.save();
    /* v3 카메라 — 레인 이동 시 미세 롤, 게이트 통과·피버 시 줌 펄스(FOV 체감).
       E(10x 속도감): 종전 줌은 속도와 무관하게 1.02 고정이라 빨라져도
       시야가 그대로였다. 기준 속도(360)에서는 종전과 거의 같은 1.021을 유지하고,
       그보다 빠르면 서서히 줌아웃해 주변부 흐름이 빨라지는 FOV 체감을,
       느리면 살짝 조여 답답함을 줄인다. 여기에 누적 거리(dist)에 묶은
       보행 보브(주기 약 91px≈360에서 4Hz, 진폭 1.7px)와 반주기 롤
       스웨이를 얹어 카메라 자체가 달리는 느낌을 만든다. 히트스톱·
       슬로모에서는 dist가 함께 멈춰 연출도 같이 얼고, 보스전·모션
       축소에서는 끈다. 입력 좌표·판정에는 영향 없음(표시 변환 전용). */
    var spdK = clamp(((S.speed || 360) - 260) / 380, 0, 1);
    var running = S.phase === 'gate' || S.phase === 'resolve';
    var bob = (rm || !running) ? 0
      : Math.sin((S.dist || 0) * 0.069) * 1.7 * (0.6 + 0.4 * spdK);
    var roll = rm ? 0 : clamp((S.viewX || 0) / Math.max(1, G.road), -1, 1) * -0.011
      + (running ? Math.sin((S.dist || 0) * 0.0345) * 0.0016 : 0);
    var zoom = 1.026 - (rm ? 0.006 : spdK * 0.02) + (rm ? 0 : ((S.feverOn ? 0.012 : 0) +
      (S.pass ? 0.035 * Math.sin(clamp((0.5 - S.pass.t) / 0.5, 0, 1) * Math.PI) : 0)));
    ctx.translate(W / 2 + sx, H * 0.62 + sy + bob);
    ctx.rotate(roll);
    ctx.scale(zoom, zoom);
    ctx.translate(-W / 2, -H * 0.62);

    if (S.phase === 'bossIn' || S.phase === 'boss' || S.phase === 'bossHit' || S.phase === 'bossDown') {
      drawBossScene(t);
    } else {
      drawRunner(t);
    }
    drawFx();
    ctx.restore();
    drawFloats();  /* v108: 떠오르는 숫자는 카메라 줌·흔들림 밖에서 — 가장자리 잘림 방지·최상위 */

    /* G(성능): 전면 오버레이(플래시·피버·위기·비네트)는 화면 크기·색이 정해지면
       그림이 고정이라, 축소 해상도(긴 변 640px 상한)로 한 번 구워 재사용한다.
       맥동 알파는 globalAlpha 곱셈으로 재현하므로 시각 결과는 동일하다.
       굽기 실패 시에는 기존 그라데이션 채움으로 폴백한다. */
    if (!drawPlay._ovDraw) {
      drawPlay._ovDraw = function (key, cx, cy, r0, r1, stops, alpha, innerR) {
        var sig = W + 'x' + H;
        var cache = drawPlay._ov;
        if (!cache || cache._sig !== sig) { cache = { _sig: sig }; drawPlay._ov = cache; }
        var cv = cache[key];
        if (cv === undefined && typeof document !== 'undefined') {
          try {
            var bs = Math.min(1, 640 / Math.max(W, H));
            cv = document.createElement('canvas');
            cv.width = Math.max(2, Math.round(W * bs));
            cv.height = Math.max(2, Math.round(H * bs));
            var gc = cv.getContext('2d');
            gc.setTransform(bs, 0, 0, bs, 0, 0);
            var gg = gc.createRadialGradient(cx, cy, r0, cx, cy, r1);
            for (var si = 0; si < stops.length; si++) gg.addColorStop(stops[si][0], stops[si][1]);
            gc.fillStyle = gg; gc.fillRect(0, 0, W, H);
          } catch (e) { cv = null; }
          cache[key] = cv;
        }
        var ga = ctx.globalAlpha;
        ctx.globalAlpha = ga * alpha;
        /* C(10x r5·성능): 이 오버레이들은 중심 반경 innerR 안쪽이 알파 0이라
           전면 drawImage의 그만큼(비네트 기준 모바일 화면의 약 57%, 데스크톱
           약 38%)이 투명한 픽셀을 매 프레임 다시 블렌딩하고 있었다. 투명
           원반을 evenodd 클립으로 빼면 그림은 픽셀 단위로 같고 채움 면적만
           줄어든다. 경계 2px은 구운 텍스처 보간 여유로 남긴다 */
        var clipped = false;
        if (innerR > 4) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, W, H);
          ctx.arc(cx, cy, innerR - 2, 0, 6.2832);
          try { ctx.clip('evenodd'); clipped = true; } catch (e2) { ctx.restore(); }
        }
        if (cv) {
          ctx.drawImage(cv, 0, 0, W, H);
        } else {
          var g = ctx.createRadialGradient(cx, cy, r0, cx, cy, r1);
          for (var sj = 0; sj < stops.length; sj++) g.addColorStop(stops[sj][0], stops[sj][1]);
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        }
        if (clipped) ctx.restore();
        ctx.globalAlpha = ga;
      };
    }
    if (S.flash) {
      /* v110: 전면 채움 제거 — 가장자리 광채(비네트)로만 알린다 */
      var fcol = S.flash.col;
      var f0 = fcol.replace(/[\d.]+\s*\)$/, '0)');
      drawPlay._ovDraw('flash:' + fcol, W / 2, H * 0.55, H * 0.32, H * 0.92,
        [[0, f0], [0.72, f0], [1, fcol]], clamp(S.flash.a, 0, 1) * (rm ? 0.18 : 1), H * 0.752);  /* .32+.72*(.92-.32) */
    }
    if (S.feverOn && !rm) {
      /* v2: 피버 속도선 (E(7차): 모션 축소에서는 속도선·맥동을 끄고
         아래 정적 비네트만 남긴다) */
      /* E(10x 속도감): 종전 피버선은 벽시계(t)로 화면을 가로질러
         전진 방향과 무관하게 흘렀고 게이트 숫자 위도 지나갔다.
         누적 거리(dist)에 묶어 양옆 주변부에서 소실점 반대쪽으로
         뻗어 나가는 방사형 줄기로 바꿔 전진 체감과 방향을 맞춘다. */
      ctx.save();
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (var sli = 0; sli < 16; sli++) {
        var fSide = sli % 2 ? 1 : -1;
        var fCyc = (((S.dist || 0) * 2.2 + sli * 211) % 1100) / 1100;
        var fRow = (sli * 29) % 68;
        var fx = W / 2 + fSide * (W * 0.34 + fCyc * W * 0.20);
        var fy = H * (0.16 + fRow / 100) + (fCyc - 0.5) * H * 0.10 * (fRow < 34 ? -1 : 1);
        ctx.strokeStyle = 'rgba(255,205,110,' +
          (0.10 + 0.25 * Math.sin(fCyc * Math.PI)).toFixed(3) + ')';
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx + fSide * (26 + 34 * fCyc),
          fy + (fy < H * 0.4 ? -1 : 1) * (8 + 14 * fCyc));
        ctx.stroke();
      }
      ctx.restore();
      drawPlay._ovDraw('fever', W / 2, H * 0.55, H * 0.25, H * 0.95,
        [[0, 'rgba(245,166,35,0)'], [1, 'rgba(245,166,35,1)']],
        0.1 + Math.sin(t * 6) * 0.03, H * 0.25);
    } else if (S.feverOn) {
      drawPlay._ovDraw('fever', W / 2, H * 0.55, H * 0.25, H * 0.95,
        [[0, 'rgba(245,166,35,0)'], [1, 'rgba(245,166,35,1)']], 0.1, H * 0.25);
    }
    /* 분대 위기 — 붉은 비네트 */
    if (S.squad <= 2 && S.phase !== 'done') {
      drawPlay._ovDraw('crisis', W / 2, H * 0.55, H * 0.3, H * 0.95,
        [[0, 'rgba(255,40,70,0)'], [1, 'rgba(255,40,70,1)']],
        rm ? 0.16 : 0.16 + 0.05 * Math.sin(t * 9), H * 0.3);
    }
    drawPlay._ovDraw('vignette', W / 2, H * 0.5, H * 0.35, H * 0.92,
      [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.40)']], 1, H * 0.35);
  }

  /* ─────────────── 배경: 9:16 일러스트 + 살아있는 빛 ─────────────── */
  var BEACONS = [
    [0.065, 0.441], [0.194, 0.504], [0.280, 0.539], [0.355, 0.568], [0.416, 0.589],
    [0.935, 0.441], [0.806, 0.504], [0.720, 0.539], [0.645, 0.568], [0.584, 0.589]
  ];

  function drawBackground(t) {
    if (G.img) {
      /* 배경은 절대 흔들지 않는다 — 소실점 0.5가 화면 중앙에 고정.
         와이드에서는 cover(비율 유지·꽉 채움)로 그려 찌그러짐/빈 공간 없이. */
      var bf = G.bgFit || { dx: 0, dy: 0, dw: W, dh: H };
      /* E(심층2): 패럴랙스를 소실점 고정으로 다시 짠다. 종전에는 배경
         전체를 좌우로 밀고(소실점이 게임 도로에서 이탈) 위아래로
         흔들어(그려진 지평선이 데크·난간과 따로 출렁임) 원근이
         미끄러져 보였다. 이제 확대는 소실점(G.cx, 지평선)을 축으로만
         걸어 두 점이 수학적으로 고정되고, 확대율은 실제 전진 속도에
         비례해 빨라질수록 시야가 조여드는 느낌을 준다. 좌우 패럴랙스는
         배경을 미는 대신 하늘 먼 층(별먼지)만 반대 방향으로 흘려
         깊이 차이를 만든다. */
      var par = (S && S.viewX !== undefined) ? clamp(S.viewX / Math.max(1, G.road), -1, 1) : 0;
      var rmBg = reducedMotion();
      var spdBg = S ? S.speed : 360;
      /* E(10x 속도감): 종전 기울기는 360에서 +0.006뿐이라 속도 변화가
         배경에 거의 안 실렸다. 360에서 +0.012, 상한 +0.04로 키워
         빨라질수록 시야가 조여드는 느낌을 분명히 한다(축은 소실점
         고정이라 그려진 도로 각도는 게임 도로와 계속 일치). */
      var zoom = rmBg ? 1.035
        : 1.035 + clamp((spdBg - 260) / 340, 0, 1) * 0.04 + ((S && S.feverOn) ? 0.01 : 0);
      var dw2 = bf.dw * zoom, dh2 = bf.dh * zoom;
      var dx2 = G.cx - (G.cx - bf.dx) * zoom;
      var dy2 = G.horizon - (G.horizon - bf.dy) * zoom;
      ctx.drawImage(G.img, dx2, dy2, dw2, dh2);
      /* 먼 하늘 층 — 배경 일러스트 위에서만 흐르는 별먼지(최대 56개).
         E(10x 속도감): 종전에는 제자리 반짝임+좌우 패럴랙스뿐이라
         화면 대부분을 차지하는 배경이 정지 화면처럼 보였다. 각 별먼지를
         누적 거리(dist) 주기로 소실점에서 바깥쪽으로 12%씩 흘려보내고
         주기 양끝에서 페이드해, 배경에도 전진 흐름을 만든다. 주기는
         360 기준 약 2.2초, 모션 축소에서는 종전처럼 정지한다. */
      var nSpeck = Math.min(56, stars.length);
      ctx.fillStyle = 'rgb(214,236,255)';  /* C(10x r5): 알파는 globalAlpha로 */
      for (var si2 = 0; si2 < nSpeck; si2++) {
        var st2 = stars[si2];
        var flowC = rmBg ? 0.5
          : ((((S ? S.dist : 0) * 0.30 + st2.p * 149.7) % 240) + 240) % 240 / 240;
        var flowS = rmBg ? 1 : 0.94 + 0.12 * flowC;
        var sx2 = G.cx + (st2.x - (rmBg ? 0 : par * 11 * (0.35 + st2.b)) - G.cx) * flowS;
        var sy2 = G.horizon + (st2.y * 0.94 - G.horizon) * flowS;
        if (sx2 < -4 || sx2 > W + 4 || sy2 < -4) continue;
        var sa2 = (0.14 + 0.30 * (0.5 + 0.5 * Math.sin(t * 1.3 + st2.p))) * st2.b
          * (rmBg ? 1 : 0.25 + 0.75 * Math.sin(flowC * Math.PI));
        /* C(10x r5·성능): 개체마다 rgba 문자열+toFixed를 만들지 않는다 —
           단색 채움에 globalAlpha를 곱하면 합성 결과는 같다 */
        ctx.globalAlpha = sa2;
        ctx.beginPath();
        ctx.arc(sx2, sy2, Math.max(0.6, st2.r * 0.75 * (0.8 + 0.4 * flowC)), 0, 6.2832);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (!G.wide && !G.bgWide) drawBeacons(t);
      drawSpeedDust(t);
      return;
    }
    drawSky(t);
    drawGround();
    drawBridge(t);
  }

  function drawBeacons(t) {
    /* G(성능): 경고등 10개의 방사 그라데이션을 스프라이트 1장으로 굽는다.
       기존 스톱 알파는 0.34*pulse / 0.10*pulse / 0이라 비율(중간 0.10/0.34≈0.294)이
       고정이다. 알파 프로필을 구워 두고 globalAlpha=0.34*pulse를 곱하면 동일하다. */
    var cv = drawBeacons._cv;
    if (cv === undefined && typeof document !== 'undefined') {
      try {
        cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
        var gc = cv.getContext('2d');
        var gg = gc.createRadialGradient(64, 64, 0, 64, 64, 64);
        gg.addColorStop(0, 'rgba(255,86,110,1)');
        gg.addColorStop(0.5, 'rgba(255,70,95,0.294)');
        gg.addColorStop(1, 'rgba(255,60,90,0)');
        gc.fillStyle = gg; gc.fillRect(0, 0, 128, 128);
      } catch (e) { cv = null; }
      drawBeacons._cv = cv;
    }
    if (!cv) {
      for (var i = 0; i < BEACONS.length; i++) {
        var bx = BEACONS[i][0] * W;
        var by = BEACONS[i][1] * H;
        var pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.1 + i * 1.7));
        var r2 = Math.max(3, W * 0.024) * (0.8 + 0.3 * pulse);
        var g = ctx.createRadialGradient(bx, by, 0, bx, by, r2);
        g.addColorStop(0, 'rgba(255,86,110,' + (0.34 * pulse).toFixed(3) + ')');
        g.addColorStop(0.5, 'rgba(255,70,95,' + (0.10 * pulse).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(255,60,90,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(bx, by, r2, 0, 6.2832); ctx.fill();
      }
      return;
    }
    var ga0 = ctx.globalAlpha;
    for (var i = 0; i < BEACONS.length; i++) {
      var bx = BEACONS[i][0] * W;
      var by = BEACONS[i][1] * H;
      var pulse = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.1 + i * 1.7));
      var r2 = Math.max(3, W * 0.024) * (0.8 + 0.3 * pulse);
      ctx.globalAlpha = ga0 * 0.34 * pulse;
      ctx.drawImage(cv, bx - r2, by - r2, r2 * 2, r2 * 2);
    }
    ctx.globalAlpha = ga0;
  }

  /* 달려오는 빛줄기 — 데크 양쪽 가장자리에서 대칭으로
     E(5차): 1열이 벽시계(t*820) 기준이라 히트스톱·슬로모 중에도 혼자 흐르고,
     쉬움(285)·무한 가속(+75%)에서도 같은 속도였다. 누적 거리(dist) 기준으로
     바꿔 실제 전진 속도와 묶는다(360 기준 820/360≈2.28배라 기본 체감은 동일).
     피버 중에는 금빛으로 물들어 배경까지 피버 상태와 이어진다 */
  function drawSpeedDust(t) {
    var dist = S ? S.dist : t * 360;
    /* E(10x 속도감): 종전에는 가장자리 12개·전경 8개에 알파 상한
       0.5/0.34, 꼬리도 수직이라 주변부 흐름 신호가 약했다. 개수를
       20/14로 늘리고 길이·알파를 올리며, 꼬리 방향을 소실점 쪽으로
       맞춰 실제 광학 흐름(중심에서 바깥으로)과 일치시킨다. 먼지·바람은
       도로에 고정된 물체가 아니므로 dist보다 빠르게 흘려도(2.6/2.1배)
       게이트·함정과의 상대 속도가 어긋나 보이지 않는다. 모션 축소에서는
       전경 줄기를 끄고 가장자리만 절반으로 줄인다(종전에는 미반영). */
    var rmDust = reducedMotion();
    var speedK = clamp((S ? S.speed : 360) / 360, 0.8, 1.65);
    var dustCol = (S && S.feverOn) ? '255,205,120' : '175,245,255';
    var nEdge = rmDust ? 6 : 20;
    /* C(10x r5·성능): 먼지 34개마다 proj 객체+rgba 문자열+toFixed를 만들던 것을
       스칼라 투영+단색/globalAlpha로 바꾼다(좌표·알파 식은 종전과 동일) */
    ctx.strokeStyle = 'rgb(' + dustCol + ')';
    for (var i = 0; i < nEdge; i++) {
      /* E(심층2): 순환 하한을 화면 아래로 내려 근거리 팝 제거 */
      var z = 2600 - ((dist * 2.6 + i * 127) % 2420);
      if (z < 180) continue;
      var sgn = i % 2 ? 1 : -1;
      var x = sgn * (G.road - 4 + (i % 3) * 7);
      var ps = G.f / z, px3 = G.cx + x * ps, py3 = G.horizon + (G.h - (2 + (i % 4) * 2)) * ps;
      var a = clamp((1 - z / 2600) * 0.62, 0.05, 0.62) * (rmDust ? 0.5 : 1);
      var len = Math.max(3, 120 * ps * speedK);
      var dx = G.cx - px3, dy = G.horizon - py3;
      var dl = Math.sqrt(dx * dx + dy * dy) || 1;
      ctx.globalAlpha = a;
      ctx.lineWidth = Math.max(1, 2.6 * ps);
      ctx.beginPath(); ctx.moveTo(px3, py3);
      ctx.lineTo(px3 + dx / dl * len, py3 + dy / dl * len); ctx.stroke();
    }
    /* v2: 화면 양옆을 스치는 전경 빛줄기 — 전진 체감 강화 */
    var nFore = rmDust ? 0 : 14;
    ctx.strokeStyle = (S && S.feverOn) ? 'rgb(255,190,100)' : 'rgb(150,225,255)';
    for (var j = 0; j < nFore; j++) {
      var zz = 1500 - (((S ? S.dist : t * 700) * 2.1 + j * 107) % 1350);
      if (zz < 150) continue;
      var sg2 = j % 2 ? 1 : -1;
      var qs = G.f / zz, qx = G.cx + sg2 * G.road * 1.55 * qs,
        qy = G.horizon + (G.h - (26 + (j % 3) * 22)) * qs;
      var aa = clamp((1 - zz / 1500) * 0.42, 0.04, 0.42);
      var ll = Math.max(8, 260 * qs * speedK);  /* E(5차): 전경 줄기도 속도 비례 */
      var dx2 = G.cx - qx, dy2 = G.horizon - qy;
      var dl2 = Math.sqrt(dx2 * dx2 + dy2 * dy2) || 1;
      ctx.globalAlpha = aa;
      ctx.lineWidth = Math.max(1, 3.6 * qs);
      ctx.beginPath(); ctx.moveTo(qx, qy);
      ctx.lineTo(qx + dx2 / dl2 * ll, qy + dy2 / dl2 * ll); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawSky(t) {
    var hz = G.horizon;
    var g = ctx.createLinearGradient(0, 0, 0, hz + 40);
    g.addColorStop(0, '#04030c');
    g.addColorStop(0.40, '#0a0820');
    g.addColorStop(0.72, '#1a1142');
    g.addColorStop(0.92, '#2d1a54');
    g.addColorStop(1, '#3a2364');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, hz + 40);

    for (var n = 0; n < nebula.length; n++) {
      var nb = nebula[n];
      var puls = 0.82 + 0.18 * Math.sin(t * 0.45 + nb.ph);
      ctx.save();
      ctx.translate(nb.x, nb.y);
      ctx.scale(1, nb.ry / nb.r);
      var ng = ctx.createRadialGradient(0, 0, 1, 0, 0, nb.r);
      ng.addColorStop(0, nb.col + (nb.a * puls).toFixed(3) + ')');
      ng.addColorStop(0.42, nb.col + (nb.a * 0.5 * puls).toFixed(3) + ')');
      ng.addColorStop(1, nb.col + '0)');
      ctx.fillStyle = ng;
      ctx.beginPath(); ctx.arc(0, 0, nb.r, 0, 6.2832); ctx.fill();
      ctx.restore();
    }

    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var a = (0.22 + 0.62 * (0.5 + 0.5 * Math.sin(t * 1.5 + s.p))) * s.b;
      var r = s.r * (0.8 + 0.5 * a);
      ctx.fillStyle = 'rgba(222,236,255,' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(s.x, s.y, r * 0.6, 0, 6.2832); ctx.fill();
      if (r > 1.35) {
        ctx.fillStyle = 'rgba(160,200,255,' + (a * 0.20).toFixed(3) + ')';
        ctx.fillRect(s.x - r * 1.6, s.y - 0.4, r * 3.2, 0.9);
        ctx.fillRect(s.x - 0.4, s.y - r * 1.6, 0.9, r * 3.2);
      }
    }

    /* 행성 — 소실점 축 위에 대칭으로 */
    var pr = Math.min(W, H) * 0.15;
    var px = W * 0.5, py = hz * 0.30;
    var halo = ctx.createRadialGradient(px, py, pr * 0.85, px, py, pr * 2.3);
    halo.addColorStop(0, 'rgba(150,116,255,.20)');
    halo.addColorStop(1, 'rgba(110,70,220,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(px, py, pr * 2.3, 0, 6.2832); ctx.fill();
    var pg = ctx.createRadialGradient(px - pr * 0.42, py - pr * 0.44, pr * 0.12, px, py, pr * 1.02);
    pg.addColorStop(0, '#5b4d96');
    pg.addColorStop(0.5, '#33285f');
    pg.addColorStop(1, '#0f0a22');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.arc(px, py, pr, 0, 6.2832); ctx.fill();

    var fg = ctx.createLinearGradient(0, hz - 34, 0, hz + 30);
    fg.addColorStop(0, 'rgba(150,90,230,0)');
    fg.addColorStop(0.55, 'rgba(150,100,235,.16)');
    fg.addColorStop(1, 'rgba(60,30,110,0)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, hz - 34, W, 64);
  }

  function drawGround() {
    var hz = G.horizon;
    var g = ctx.createLinearGradient(0, hz, 0, H);
    g.addColorStop(0, '#120a26');
    g.addColorStop(0.35, '#0a0718');
    g.addColorStop(1, '#05030c');
    ctx.fillStyle = g;
    ctx.fillRect(0, hz, W, H - hz);
  }

  function quad(a, b, c, d, fill) {
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }

  /* 폴백 데크 — 배경 이미지가 없을 때도 소실점 0.5로 완전 대칭 */
  function drawBridge(t) {
    var ROAD = G.road, zN = 300, zF = 4200;
    var a = proj(-ROAD, 0, zN), b = proj(-ROAD, 0, zF), c = proj(ROAD, 0, zF), d = proj(ROAD, 0, zN);
    var g = ctx.createLinearGradient(0, G.horizon, 0, H);
    g.addColorStop(0, '#222d44');
    g.addColorStop(0.3, '#182134');
    g.addColorStop(1, '#0b101a');
    quad(a, b, c, d, g);
    for (var k = 0; k < 20; k++) {
      var z0 = 320 + ((k * 170 - S.dist) % 3400 + 3400) % 3400;
      if (z0 < zN) continue;
      var p1 = proj(-ROAD, 0, z0), p2 = proj(ROAD, 0, z0);
      var al = clamp(1 - z0 / 4200, 0.04, 0.3);
      ctx.strokeStyle = 'rgba(150,180,220,' + al.toFixed(3) + ')';
      ctx.lineWidth = Math.max(0.7, 2 * p1.s);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    }
  }

  /* ── E(심층2): 도로 흐름 모듈 통일 ──────────────────────────────
     종전에는 타일 체커·기둥(205), 데크 이음매(210), 중앙 점선(150),
     레일 펄스(300)가 서로 다른 주기로 흘러 무늬가 서로 어긋나며
     맥놀이(모아레)를 만들었고, 중앙 점선은 두 번 겹쳐 그려졌다.
     이제 모든 바닥 요소가 기둥 간격 205 한 모듈을 공유한다:
     이음매=모듈 경계=기둥 위치, 점선·스트립은 모듈 안에 고정.
     체커 색은 슬롯 번호가 아니라 월드 타일 번호로 정해 순환할 때
     위상이 뒤집히지 않고, 모든 요소에 거리 감쇠(공기 원근)를 걸어
     소실점 앞에서 자연히 녹아든다. 모듈 수를 13→17로 늘려 타일이
     지평선 한참 앞에서 끊기던 띠를 없앴고, 먼 기둥은 그림자·받침·
     글로우를 생략하는 LOD로 늘어난 비용을 상쇄한다. */
  var ROAD_SEG = 205, ROAD_MODS = 17, ROAD_SPAN = ROAD_SEG * ROAD_MODS;
  function roadZ(k, base) {
    return base + (((k * ROAD_SEG - S.dist) % ROAD_SPAN) + ROAD_SPAN) % ROAD_SPAN;
  }
  function roadFade(z) { return clamp((3950 - z) / 3150, 0, 1); }

  /* 게임 데크 오버레이: 레일 광선 + 모듈 이음매 */
  function drawDeck(t) {
    var ROAD = G.road, zN = 300, zF = 4300;
    /* 좌우 네온 가이드 레일 — ±ROAD 대칭.
       C(10x r5·성능): 레일 좌표·그라데이션은 레이아웃(W·H·도로 폭·지평선)만으로
       정해지는데 종전에는 프레임마다 proj 8개+키 문자열(toFixed 4회)+클로저를
       만들었다. 레이아웃 서명이 같으면 통째로 재사용한다(그라데이션 좌표는
       채울 때의 변환으로 해석되므로 카메라 롤·줌이 있어도 결과는 같다) */
    var railSig = W + '|' + H + '|' + ROAD + '|' + G.cx + '|' + G.horizon + '|' + G.h;
    var rail = drawDeck._rail;
    if (!rail || rail.sig !== railSig) {
      rail = { sig: railSig, pts: [], grads: [] };
      for (var ri3 = 0; ri3 < 2; ri3++) {
        var sgn3 = ri3 ? 1 : -1;
        var A = proj(sgn3 * (ROAD - 2), 0, zN), B = proj(sgn3 * (ROAD - 2), 0, zF);
        var C = proj(sgn3 * (ROAD + 3), 0, zF), Dd = proj(sgn3 * (ROAD + 3), 0, zN);
        var lg = ctx.createLinearGradient(A.x, A.y, B.x, B.y);
        lg.addColorStop(0, 'rgba(120,235,255,.55)');
        lg.addColorStop(0.6, 'rgba(120,235,255,.18)');
        lg.addColorStop(1, 'rgba(120,235,255,0)');
        rail.pts.push([A, B, C, Dd]); rail.grads.push(lg);
      }
      drawDeck._rail = rail;
    }
    quad(rail.pts[0][0], rail.pts[0][1], rail.pts[0][2], rail.pts[0][3], rail.grads[0]);
    quad(rail.pts[1][0], rail.pts[1][1], rail.pts[1][2], rail.pts[1][3], rail.grads[1]);
    /* 데크 가로 이음매 — 기둥과 같은 모듈 경계에서만.
       C(10x r5): proj 객체 2개+rgba 문자열 대신 스칼라 투영+globalAlpha */
    ctx.strokeStyle = 'rgb(160,195,235)';
    for (var j = 0; j < ROAD_MODS; j++) {
      var z2 = roadZ(j, 320);
      var al3 = 0.34 * roadFade(z2);
      if (al3 < 0.012) continue;
      var qs3 = G.f / z2, qy3 = G.horizon + G.h * qs3;
      ctx.globalAlpha = al3;
      ctx.lineWidth = Math.max(0.7, 1.8 * qs3);
      ctx.beginPath(); ctx.moveTo(G.cx - ROAD * qs3, qy3); ctx.lineTo(G.cx + ROAD * qs3, qy3); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    drawRoad3D(t);
  }

  /* v3 도로 입체화 — 바닥 타일 체커 흐름 + 양쪽 3D 난간 기둥·레일·경고등.
     기둥이 카메라 옆을 스쳐 지나가며 전진 속도감을 만든다.
     E(심층2): 도로 바깥 양옆에 4모듈 간격 조명 타워+캔틸레버 암을
     세워, 데스크톱에서 넓어진 캔버스 양옆 풍경에도 원근 기준점을
     만든다(중앙을 가로지르지 않아 게이트 숫자를 가리지 않는다). */
  function drawRoad3D(t) {
    var ROAD = G.road, seg = ROAD_SEG, k, sgn;
    /* C(10x r5·성능): 모듈 17개마다 proj 객체 약 38개와 poly3용 배열 9개를
       새로 만들던 구간을 스칼라 투영으로 다시 쓴다. 한 모듈 안에서는 z 평면이
       4개(z0·z1·점선 양끝)뿐이라 배율·y를 평면당 한 번만 구하면 되고,
       꼭짓점 식(x=G.cx+wx*s, y=지평선+(G.h-wy)*s)은 proj와 항 단위로 같아
       그려지는 사다리꼴·색·알파는 종전과 동일하다. 알파는 rgba 문자열+toFixed
       대신 단색 채움+globalAlpha로 낸다 */
    function trap(xa, xb, sa, sb, ya, yb, style, alpha) {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = style;
      ctx.beginPath();
      ctx.moveTo(G.cx + xa * sa, ya); ctx.lineTo(G.cx + xb * sa, ya);
      ctx.lineTo(G.cx + xb * sb, yb); ctx.lineTo(G.cx + xa * sb, yb);
      ctx.closePath(); ctx.fill();
    }
    for (k = 0; k < ROAD_MODS; k++) {
      var z0 = roadZ(k, 320);
      var z1 = z0 + seg;
      var fade = roadFade(z0);
      if (fade < 0.02) continue;
      /* 월드 타일 번호 — 슬롯이 순환해도 체커 위상이 유지된다 */
      var tileIdx = Math.round((S.dist + z0 - 320) / seg);
      var s0 = G.f / z0, s1 = G.f / z1;
      var yT0 = G.horizon + (G.h - 0.5) * s0, yT1 = G.horizon + (G.h - 0.5) * s1;
      for (var lane = 0; lane < 2; lane++) {
        var xa = lane === 0 ? -ROAD : 0, xb = lane === 0 ? 0 : ROAD;
        /* E(10x 속도감): 체커 대비 0.17/0.05는 거리 감쇠까지 겹쳐
           먼 구간에서 흐름이 거의 안 보였다. 0.23/0.04로 벌린다. */
        var al = (((tileIdx + lane) % 2 + 2) % 2 === 0) ? 0.23 : 0.04;
        trap(xa, xb, s0, s1, yT0, yT1, 'rgb(140,195,255)', al * fade);
      }
      /* 중앙 점선 + 레인 경계 스트립 — 모듈 안쪽에 고정된 한 조각씩 */
      var dz0 = z0 + 38, dz1 = z0 + seg - 38;
      var sd0 = G.f / dz0, sd1 = G.f / dz1;
      var yD0 = G.horizon + (G.h - 0.8) * sd0, yD1 = G.horizon + (G.h - 0.8) * sd1;
      trap(-7, 7, sd0, sd1, yD0, yD1, 'rgb(190,230,255)', 0.44 * fade);
      trap(-ROAD - 4, -ROAD + 5, sd0, sd1, yD0, yD1, 'rgb(120,235,255)', 0.40 * fade);
      trap(ROAD - 5, ROAD + 4, sd0, sd1, yD0, yD1, 'rgb(255,150,170)', 0.40 * fade);
      /* E(10x 속도감): 모듈 205는 360에서 이음매가 초당 1.76회만
         지나가 흐름 주기가 길었다. 실제 속도를 바꾸지 않고 무늬
         공간 주파수만 올린다 — 반모듈 이음매로 가로 흐름을 2배로,
         근·중거리(z<2200)에는 1/4 지점 가장자리 틱을 더해 주변부
         통과 빈도를 4배로 만든다. 전부 같은 모듈·같은 dist에 고정돼
         기둥·함정과 상대 속도가 어긋나지 않는다. */
      if (fade > 0.15) {
        var mz = z0 + seg * 0.5;
        var sm = G.f / mz, ym = G.horizon + (G.h - 0.6) * sm;
        ctx.globalAlpha = 0.20 * fade;
        ctx.strokeStyle = 'rgb(160,195,235)';
        ctx.lineWidth = Math.max(0.6, 1.2 * sm);
        ctx.beginPath(); ctx.moveTo(G.cx - ROAD * sm, ym); ctx.lineTo(G.cx + ROAD * sm, ym); ctx.stroke();
      }
      if (z0 < 2200) {
        for (var qi = 0; qi < 2; qi++) {
          var tz2 = z0 + seg * (qi === 0 ? 0.25 : 0.75);
          var st0 = G.f / tz2, st1 = G.f / (tz2 + 26);
          var yK0 = G.horizon + (G.h - 0.8) * st0, yK1 = G.horizon + (G.h - 0.8) * st1;
          trap(-ROAD + 12, -ROAD + 26, st0, st1, yK0, yK1, 'rgb(120,235,255)', 0.30 * fade);
          trap(ROAD - 26, ROAD - 12, st0, st1, yK0, yK1, 'rgb(255,150,170)', 0.30 * fade);
        }
      }
    }
    ctx.globalAlpha = 1;
    /* 조명 타워 — 먼 것부터 그려 가까운 타워가 겹침에서 이긴다 */
    var towerZ = drawRoad3D._tz || (drawRoad3D._tz = [0, 0, 0, 0, 0]);  /* C(10x r5): 프레임마다 배열 할당 방지 */
    for (k = 0; k < 5; k++) {
      towerZ[k] = 300 + (((k * seg * 4 + seg * 2 - S.dist) % (seg * 20)) + seg * 20) % (seg * 20);
    }
    towerZ.sort(function (a, b) { return b - a; });
    for (k = 0; k < towerZ.length; k++) {
      var tz = towerZ[k];
      var tFade = clamp((4400 - tz) / 1300, 0, 1) * clamp((tz - 300) / 260, 0, 1);
      if (tFade < 0.03) continue;
      for (var ti = 0; ti < 2; ti++) {
        sgn = ti === 0 ? -1 : 1;
        var tx = sgn * (ROAD + 150);
        box3(tx, 0, tz, 34, 252, 34, '52,70,100', 0.92 * tFade,
          tFade > 0.85 ? '120,235,255' : null);
        /* 안쪽으로 뻗은 암 + 끝단 조명 */
        box3(sgn * (ROAD + 104), 236, tz + 6, 92, 16, 22, '64,86,120',
          0.92 * tFade, tFade > 0.85 ? '120,235,255' : null);
        if (tz < 2600) {
          var lp = proj(sgn * (ROAD + 62), 228, tz + 17);
          var lPulse = 0.5 + 0.5 * Math.sin(t * 2.6 + k * 1.9 + ti * 2.4);
          glowOrb(lp.x, lp.y, Math.max(4, 40 * lp.s), '150,235,255',
            (0.30 + 0.35 * lPulse) * tFade);
          ctx.fillStyle = 'rgba(215,250,255,' + (0.75 * tFade).toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(lp.x, lp.y, Math.max(1.8, 5.5 * lp.s), 0, 6.2832);
          ctx.fill();
        }
      }
    }
    for (var si = 0; si < 2; si++) {
      sgn = si === 0 ? -1 : 1;
      /* 레일 빔 — 길게 뻗은 박스(끝면이 소실점 근처까지 가도록 연장) */
      box3(sgn * (ROAD + 30), 62, 330, 20, 17, 3870, '74,96,132', 0.94, '120,235,255');
      box3(sgn * (ROAD + 30), 30, 330, 15, 11, 3870, '56,74,104', 0.90, null);
      for (k = 0; k < ROAD_MODS; k++) {
        /* 순환 하한 240 — 기둥이 화면 옆으로 완전히 빠져나간 뒤 사라진다
           (종전 340에서는 데스크톱에서 기둥이 보이는 채로 팝됐다) */
        var pz = roadZ(k, 240);
        var pFade = roadFade(pz);
        if (pFade < 0.02) continue;
        var far = pz > 2100;   /* LOD: 먼 기둥은 본체만 */
        if (!far) {
          var psh = proj(sgn * (ROAD + 30), 0, pz + 13);
          ctx.fillStyle = 'rgba(0,0,0,.68)';
          ctx.beginPath();
          ctx.ellipse(psh.x, psh.y + 2, Math.max(5, 46 * psh.s), Math.max(2.5, 13 * psh.s), 0, 0, 6.2832);
          ctx.fill();
          box3(sgn * (ROAD + 30), -3, pz - 6, 42, 15, 40, '40,54,78', 0.98, '120,235,255');
        }
        box3(sgn * (ROAD + 30), 0, pz, 27, 88, 27, '88,112,148',
          0.35 + 0.64 * pFade, pFade > 0.5 ? '120,235,255' : null);
        if (far) continue;
        var bp = proj(sgn * (ROAD + 30), 94, pz + 13);
        var pulse = 0.5 + 0.5 * Math.sin(t * 4 + k * 1.3 + si * 2.1);
        /* 글로우는 거리로 서서히 꺼진다 — 종전에는 z 2350에서 뚝 끊겼다 */
        var gFade = clamp((2600 - pz) / 700, 0, 1);
        glowOrb(bp.x, bp.y, Math.max(5, 44 * bp.s), '255,86,110',
          (0.4 + 0.55 * pulse) * clamp(1.25 - pz / 3000, 0.2, 1) * gFade);
        ctx.fillStyle = 'rgba(255,120,140,' + ((0.65 + 0.35 * pulse) * gFade).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(bp.x, bp.y, Math.max(2.2, 7 * bp.s), 0, 6.2832); ctx.fill();
      }
    }
  }

  /* 조준 레인을 살짝 밝힌다 (좌우 대칭 유지) — A: 현재 위치가 아니라
     '이대로 놓으면 멈출 쪽'(steerAimX)을 밝혀 드래그·관성 중에도 선택이 먼저 읽힌다.
     경계 위에 멈출 예정이면 양쪽을 옅게 밝혀 아직 안 정해졌음을 보여 준다. */
  function drawLaneGlow() {
    /* F: 확정 뒤에는 깨진 쪽 길만 밝힌다(반대쪽은 빈 길이라 거의 꺼 둔다) */
    var choice = S.phase === 'gate' ? gateChoiceSide() : -1;
    if (choice >= 0) {
      laneGlowSide(choice === 0 ? -1 : 1, 1, true);
      laneGlowSide(choice === 0 ? 1 : -1, 0.06, false);
      return;
    }
    var aim = steerAimX();
    var ln = laneOf(aim);
    /* A2: 사격 데드존 안이면 레인 판정(±5px)을 넘었더라도 양쪽을 옅게 —
       '지금 쏴도 어느 장벽도 안 깎인다'가 바닥에서 먼저 읽혀야 한다 */
    if (S.phase === 'gate' && Math.abs(aim) <= gateAimDead()) {
      laneGlowSide(-1, 0.48, false); laneGlowSide(1, 0.48, false); return;
    }
    if (ln < 0) { laneGlowSide(-1, 0.48, false); laneGlowSide(1, 0.48, false); return; }  /* 3회차: 경계 조준 글로우 강화 */
    /* A(6차): 밝기를 조준점이 중앙에서 얼마나 떨어졌는지에 비례시킨다.
       종전에는 이동 중이면 무조건 최대 밝기라, 경계를 6px 넘긴 조준도
       레인 한가운데 조준과 똑같이 보여 확신을 과장했다. 반대쪽도 아주
       옅게 깔아 두 레인의 대비로 경계 위치가 읽히게 한다. */
    var moving = S.steerTo !== null || (ptr && ptr.dragging) || Math.abs(steerVel) > 8;
    var conf = clamp(Math.abs(aim) / Math.max(1, G.road * 0.5), 0, 1);
    var strength = 0.38 + 0.62 * conf;
    if (moving) strength = Math.max(strength, 0.62);
    laneGlowSide(ln === 0 ? -1 : 1, strength, true);
    laneGlowSide(ln === 0 ? 1 : -1, 0.07, false);
  }

  function laneGlowSide(side, strength, chevrons) {
    var rgb = side < 0 ? LANE_COL[0] : LANE_COL[1];
    var x0 = side * G.road, x1 = 0;
    var a = proj(x0, 0, 340), b = proj(x1, 0, 340), c = proj(x1, 0, 4300), d = proj(x0, 0, 4300);
    /* E(7차·성능): 스톱 알파가 strength 배율뿐이라 단위 그라데이션(0.14)을
       색별로 캐시하고 globalAlpha에 strength를 곱한다 — 결과 동일.
       세로 좌표는 단위 공간(아래=1 → 지평선=0)으로 옮겨 칠한다. */
    var lg = unitGrad('lane|' + rgb, function () {
      var g2 = ctx.createLinearGradient(0, 1, 0, 0);
      g2.addColorStop(0, 'rgba(' + rgb + ',0.14)');
      g2.addColorStop(1, 'rgba(' + rgb + ',0)');
      return g2;
    });
    ctx.save();
    ctx.translate(0, G.horizon);
    ctx.scale(1, Math.max(1, H - G.horizon));
    ctx.globalAlpha = ctx.globalAlpha * clamp(strength, 0, 1);
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(a.x, (a.y - G.horizon) / Math.max(1, H - G.horizon));
    ctx.lineTo(b.x, (b.y - G.horizon) / Math.max(1, H - G.horizon));
    ctx.lineTo(c.x, (c.y - G.horizon) / Math.max(1, H - G.horizon));
    ctx.lineTo(d.x, (d.y - G.horizon) / Math.max(1, H - G.horizon));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    /* v2: 선택 레인 위를 흘러가는 셰브런 — 지금 어느 쪽으로 갈지 한눈에 */
    if (chevrons && S.phase === 'gate') {
      var cxLane = side * G.road * 0.5;
      for (var ci = 0; ci < 5; ci++) {
        var cz = 520 + ((ci * 430 - S.dist * 1.25) % 2150 + 2150) % 2150;
        var cp = proj(cxLane, 0, cz);
        var cw = Math.max(4, G.road * 0.34 * cp.s), chh = cw * 0.42;
        var ca = clamp(1 - cz / 2700, 0.05, 0.5) * strength;
        ctx.strokeStyle = 'rgba(' + rgb + ',' + ca.toFixed(3) + ')';
        ctx.lineWidth = Math.max(1.2, 5 * cp.s);
        ctx.beginPath();
        ctx.moveTo(cp.x - cw, cp.y);
        ctx.lineTo(cp.x, cp.y - chh);
        ctx.lineTo(cp.x + cw, cp.y);
        ctx.stroke();
      }
    }
  }

  /* A: 예상 정지 위치 마커 — 드래그·관성·버튼 이동 중 분대 발밑 아래에
     '여기서 멈춘다'를 다이아몬드로 찍는다. 손가락이 분대를 가려도 마커와
     바닥 글로우로 선택 레인을 확인할 수 있고, 경계 위면 따뜻한 흰색으로
     아직 안 정해졌음을 알린다. 게이트 판정이 임박할수록 또렷해진다. */
  function drawSteerAim(t) {
    if (!S.round || (S.phase !== 'gate' && S.phase !== 'resolve')) return;
    var aim = steerAimX();
    var dist = aim - S.px;
    var dragging = !!(ptr && ptr.dragging);
    var moving = dragging || S.steerTo !== null || Math.abs(steerVel) > 8;
    /* A2: 게이트 사격 데드존 안에 멈춰 있으면 움직이지 않아도 마커를 남긴다.
       종전에는 정지 상태라 아무 표시가 없어, 장벽이 안 깎이는 이유를
       토스트가 뜬 뒤에야 알 수 있었다. 이미 한쪽이 깨져 확정된 뒤에는
       중앙에 서도 문제없으므로 표시하지 않는다. */
    var inDead = S.phase === 'gate' && gateChoiceSide() < 0 && Math.abs(aim) <= gateAimDead();
    /* A(6차): 드래그 중에는 조준점이 현재 위치와 같아도 작은 마커를 남긴다 —
       손가락이 분대를 가린 상태에서도 '놓으면 여기'가 발밑에 보인다.
       그 외에는 4px 이상 벌어질 때만 그린다(종전 7px). */
    if ((!moving && !inDead) || (!dragging && !inDead && Math.abs(dist) < 4)) return;
    var ln = inDead ? -1 : laneOf(aim);  /* A2: 데드존 마커는 흰색(미정) */
    var curLn = laneOf(S.px);
    var crossing = ln >= 0 && curLn >= 0 && ln !== curLn;  /* 놓으면 반대 레인으로 넘어간다 */
    var rgb = ln < 0 ? '255,244,214' : LANE_COL[ln];
    var remain = S.phase === 'gate' ? (S.gateZ - G.zPass) / Math.max(1, S.speed) : 9;
    var urgent = remain < 1.1;
    var a = urgent ? 0.95 : 0.62;
    if (dragging && Math.abs(dist) < 4) a *= 0.55;          /* 제자리 조준은 조용하게 */
    var from = proj(S.px, 0, G.zSquad), to = proj(aim, 0, G.zSquad);
    var y = to.y + 16;
    var pulse = 1 + 0.16 * Math.sin(t * (remain < 0.35 ? 18 : 7));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    /* A(6차): 조준점이 경계 근처면 중앙선을 짧게 그어 '아직 안 정해짐'을
       마커 색(흰색)만이 아니라 위치로도 보여 준다.
       A2: 데드존 안에서는 중앙선 대신 데드존 양 경계(±gateAimDead)를 그어
       '얼마나 더 붙어야 장벽이 깎이기 시작하는지'를 거리로 보여 준다. */
    if (inDead) {
      var dz2 = gateAimDead();
      ctx.strokeStyle = 'rgba(255,244,214,' + (0.55 * a).toFixed(3) + ')';
      ctx.lineWidth = 1.8;
      if (ctx.setLineDash) ctx.setLineDash([3, 4]);
      ctx.beginPath();
      [-dz2, dz2].forEach(function (bx) {
        var bp = proj(bx, 0, G.zSquad);
        ctx.moveTo(bp.x, y - 34); ctx.lineTo(bp.x, y + 12);
      });
      ctx.stroke();
      if (ctx.setLineDash) ctx.setLineDash([]);
    } else if (Math.abs(aim) < G.road * 0.16) {
      var mid = proj(0, 0, G.zSquad);
      ctx.strokeStyle = 'rgba(255,244,214,' + (0.45 * a).toFixed(3) + ')';
      ctx.lineWidth = 1.6;
      if (ctx.setLineDash) ctx.setLineDash([3, 4]);
      ctx.beginPath(); ctx.moveTo(mid.x, y - 30); ctx.lineTo(mid.x, y + 10); ctx.stroke();
      if (ctx.setLineDash) ctx.setLineDash([]);
    }
    if (Math.abs(dist) >= 4) {
      if (ctx.setLineDash) ctx.setLineDash([4, 5]);
      ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.35 * a).toFixed(3) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(from.x, y); ctx.lineTo(to.x, y); ctx.stroke();
      if (ctx.setLineDash) ctx.setLineDash([]);
      /* A(6차): 이동 방향 셰브런 — 점선만으로는 어느 쪽으로 미끄러지는지
         한 박자 늦게 읽힌다. 거리가 충분할 때만 두 개를 얹는다. */
      if (Math.abs(to.x - from.x) > 34) {
        var sgn = to.x > from.x ? 1 : -1;
        ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.55 * a).toFixed(3) + ')';
        ctx.lineWidth = 2;
        for (var ci = 1; ci <= 2; ci++) {
          var cxp = from.x + (to.x - from.x) * ci / 3;
          ctx.beginPath();
          ctx.moveTo(cxp - sgn * 5, y - 5);
          ctx.lineTo(cxp + sgn * 3, y);
          ctx.lineTo(cxp - sgn * 5, y + 5);
          ctx.stroke();
        }
      }
    }
    var hw = (crossing ? 16 : 13) * pulse, hh = hw * 0.5;
    if (crossing) {  /* 레인을 넘는 조준은 바깥 다이아몬드로 한 번 더 강조 */
      ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.35 * a).toFixed(3) + ')';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(to.x - hw * 1.45, y); ctx.lineTo(to.x, y - hh * 1.45);
      ctx.lineTo(to.x + hw * 1.45, y); ctx.lineTo(to.x, y + hh * 1.45);
      ctx.closePath(); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(' + rgb + ',' + (0.16 * a).toFixed(3) + ')';
    ctx.strokeStyle = 'rgba(' + rgb + ',' + a.toFixed(3) + ')';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(to.x - hw, y); ctx.lineTo(to.x, y - hh);
    ctx.lineTo(to.x + hw, y); ctx.lineTo(to.x, y + hh);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(to.x, y, 2.4, 0, 6.2832); ctx.fill();
    ctx.restore();
  }

  function drawHoloScan(t) {
    ctx.save();
    ctx.globalAlpha = 0.035;
    ctx.fillStyle = 'rgba(180,220,255,.9)';
    var off = (t * 22) % 6;
    for (var y = -6 + off; y < H; y += 6) ctx.fillRect(0, y, W, 1);
    ctx.restore();
  }

  /* E(5차): 게이트 판정 임박 예고 — 판정 평면(zPass)의 바닥에 판정선을 긋는다.
     게이트 본체는 통과 240z 전부터 페이드아웃돼(v105) 선택이 확정되는 순간을
     가늠할 단서가 없었다. 마지막 1.1초 동안만 선이 차오르듯 밝아지고 양끝
     눈금이 자라, 지금 바꾸면 늦는지를 바닥에서 읽을 수 있다. 레인 색(청록/분홍)·
     게이트 색(청록/빨강)과 겹치지 않는 따뜻한 흰색만 쓴다(판정·수치 무변경) */
  function drawGateApproachLine(t) {
    if (!S.round || S.phase !== 'gate' || S.gateZ <= G.zPass) return;
    var remain = (S.gateZ - G.zPass) / Math.max(1, S.speed);
    if (remain > 1.1) return;
    var k = 1 - remain / 1.1;
    var a = proj(-G.road, 0, G.zPass), b = proj(G.road, 0, G.zPass);
    var pulse = remain < 0.35 ? 0.82 + 0.18 * Math.sin(t * 26) : 1;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255,244,214,' + ((0.10 + 0.16 * k) * pulse).toFixed(3) + ')';
    ctx.lineWidth = 7 + 6 * k;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,244,214,' + ((0.22 + 0.48 * k) * pulse).toFixed(3) + ')';
    ctx.lineWidth = 2 + 2.2 * k;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    /* A: 조준 레인 절반만 레인 색으로 덧칠 — 판정선에서 '어느 쪽으로 들어가는지'가
       마지막 순간까지 읽힌다. 경계 조준이면 덧칠 없이 흰 선만 남는다. */
    var aimLn = gateChoiceSide() >= 0 ? gateChoiceSide() : steerAimLane();  /* F: 확정 쪽 절반을 칠한다 */
    if (aimLn >= 0) {
      var mid = proj(0, 0, G.zPass);
      ctx.strokeStyle = 'rgba(' + LANE_COL[aimLn] + ',' + ((0.25 + 0.55 * k) * pulse).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(aimLn === 0 ? a.x : mid.x, a.y);
      ctx.lineTo(aimLn === 0 ? mid.x : b.x, b.y);
      ctx.stroke();
    }
    var tickH = 9 + 15 * k;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y + 3); ctx.lineTo(a.x, a.y - tickH);
    ctx.moveTo(b.x, b.y + 3); ctx.lineTo(b.x, b.y - tickH);
    ctx.stroke();
    ctx.restore();
  }

  /* A(심층3): 웨이브 진입 예고 — 스폰된 무리가 페이드인 구간 밖이라 보이지
     않는 동안, 무리 중심 x의 지평선에 아래쪽 쉐브론 3개를 띄운다. 중앙/측면
     방향을 미리 읽고 자리를 잡을 수 있고, 정예 포함 웨이브는 분홍으로 갈린다.
     게이트 배지(상단)와 겹치지 않는 지평선 높이에만 그린다. */
  function drawWaveWarn(t) {
    var w = S && S.waveWarn;
    if (!w || !(w.t > 0)) return;
    var p = proj(w.x, 0, WAVE_Z);
    var k = clamp(w.t / 1.15, 0, 1);
    var pulse = reducedMotion() ? 0.8 : 0.65 + 0.35 * Math.sin(t * 9);
    var cw = clamp(G.road * 0.34, 26, 64), ch = cw * 0.34;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (var i = 0; i < 3; i++) {
      var yy = p.y - 34 + i * (ch + 3);
      ctx.strokeStyle = w.elite
        ? 'rgba(255,120,170,' + (k * pulse * (0.95 - i * 0.24)).toFixed(3) + ')'
        : 'rgba(130,225,255,' + (k * pulse * (0.95 - i * 0.24)).toFixed(3) + ')';
      ctx.lineWidth = Math.max(2.4, cw * 0.09);
      ctx.beginPath();
      ctx.moveTo(p.x - cw / 2, yy);
      ctx.lineTo(p.x, yy + ch);
      ctx.lineTo(p.x + cw / 2, yy);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* C-items: 아이템 등장 예고 알약 — 스폰 직후 1.6초간 레인 쪽에
     아이콘·이름·방향 화살표를 띄우고 지평선의 실제 스폰 지점까지
     안내선을 잇는다. 보장 등장(pity)은 테두리를 굵게 하고 '보장'을 붙인다.
     게이트 배지(상단)와 겹치지 않게 지평선 아래 띠(y≈0.435H)에만 둔다 */
  function drawPickupWarns(t) {
    var warns = S && S.pickupWarns;
    if (!warns || !warns.length) return;
    for (var i = 0; i < warns.length; i++) {
      var w = warns[i];
      if (!(w.t > 0)) continue;
      var meta = PICKUP_META[w.kind];
      if (!meta) continue;
      var side = w.side || (w.x < 0 ? -1 : 1);
      var sameSide = 0;
      for (var j = 0; j < i; j++) {
        if (warns[j].t > 0 && (warns[j].side || 1) === side) sameSide++;
      }
      var a = clamp((w.max - w.t) / 0.18, 0, 1) * clamp(w.t / 0.45, 0, 1);
      if (a <= 0) continue;
      var px = clamp(G.cx + side * W * 0.29, 70, Math.max(70, W - 70));
      var py = H * 0.435 + sameSide * 32;
      var hp = proj(w.x, 0, 2350);
      var pulse = reducedMotion() ? 0.8 : 0.65 + 0.35 * Math.sin(t * 9 + i);
      ctx.save();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      /* 안내선 — 알약이 어느 배럴의 예고인지 연결한다 */
      ctx.strokeStyle = 'rgba(' + meta.rgb + ',' + (0.38 * a).toFixed(3) + ')';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(px, py + 13); ctx.lineTo(hp.x, hp.y - 4); ctx.stroke();
      var txt = (side < 0 ? '◀ ' : '') + meta.icon + ' ' + meta.label +
        (w.pity ? ' 보장' : '') + (side > 0 ? ' ▶' : '');
      ctx.font = '900 13px "Pretendard","Noto Sans KR",system-ui,sans-serif';
      var pw = measureW(txt) + 22, ph = 25;
      ctx.fillStyle = 'rgba(5,10,18,' + (0.86 * a).toFixed(3) + ')';
      rr(ctx, px - pw / 2, py - ph / 2, pw, ph, ph / 2); ctx.fill();
      ctx.strokeStyle = 'rgba(' + meta.rgb + ',' + (0.95 * a).toFixed(3) + ')';
      ctx.lineWidth = w.pity ? 2.4 : 1.6;
      rr(ctx, px - pw / 2, py - ph / 2, pw, ph, ph / 2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(txt, px, py + 0.5);
      /* 아래쪽 쉐브론 2개 — 다가오는 방향 */
      var cw = 15, ch = 6;
      for (var ci = 0; ci < 2; ci++) {
        var yy = py + ph / 2 + 5 + ci * (ch + 3);
        ctx.strokeStyle = 'rgba(' + meta.rgb + ',' +
          (a * pulse * (0.9 - ci * 0.3)).toFixed(3) + ')';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(px - cw / 2, yy);
        ctx.lineTo(px, yy + ch);
        ctx.lineTo(px + cw / 2, yy);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawRunner(t) {
    drawBackground(t);
    drawDeck(t);
    drawLaneGlow();
    drawGateApproachLine(t);  /* E(5차) */
    drawWaveWarn(t);  /* A(심층3) */
    drawPickupWarns(t);  /* C-items: 아이템 등장 예고 */

    /* 화면의 외계인은 전부 실제 교전 대상 — 게이트도 같은 z 정렬에 넣어
       앞쪽 외계인이 게이트 홀로그램에 가리지 않게 한다.
       4차 A: 게이트를 두 패스로 나눈다. 반투명 워시(터널·막·스킨·패싯·
       발광)는 개체보다 먼저(back) 깔고, z 정렬 자리에서는 얇은 베일
       1층 + 불투명 프레임만(front) 덮는다. 예전에는 워시 층 5~7개가
       게이트 뒤 적 위에 누적 합성돼(청록 몸통 기준 색 교체 20~51%)
       형태가 번졌고, 층별 알파를 낮추는 미세조정으로는 합성 총량을
       못 이겼다. 이제 뒤쪽 적은 워시 위에 서고 베일 한 층(최대 .14)
       만 통과하므로 '유리 뒤' 색감은 남되 실루엣·내부 명암이 산다.
       게이트 앞 개체는 종전대로 front 패스 뒤에 그려져 무변경이다. */
    /* v120: 통과 후(resolve)에는 소멸 중인 반대쪽 게이트만 계속 그려 연출을 보여 준다 */
    var showGate = !!(S.round && ((S.phase === 'gate' && S.gateZ > G.zPass) ||
      (S.phase === 'resolve' && !S.gateGone && S.gates &&
       ((S.gates[0] && S.gates[0].vanishT > 0) || (S.gates[1] && S.gates[1].vanishT > 0)))));
    if (showGate) drawGatePair(t, 'back');
    /* F(성능): z 정렬 엔트리(적 24+배럴+방벽+함정+캡슐+게이트)를 프레임마다 새로
       만들지 않고 풀에서 재사용한다. 넣는 순서·정렬 비교자는 기존과 같아
       안정 정렬 결과(그리기 순서)도 같다. 플래그는 재사용 때마다 전부 다시 쓴다 */
    var ents = drawRunner._ents || (drawRunner._ents = []);
    var en = 0;
    function ent(z, a, df, tr, cg, gate) {
      var e = ents[en] || (ents[en] = {});
      e.z = z; e.a = a; e.df = df; e.tr = tr; e.cg = cg; e.gate = gate;
      en++;
    }
    for (var i = 0; i < S.zs.length; i++) ent(S.zs[i].z, S.zs[i], false, false, false, false);
    for (var bi = 0; bi < S.barrels.length; bi++) ent(S.barrels[bi].z, S.barrels[bi], false, false, false, false);
    for (var di2 = 0; di2 < S.defs.length; di2++) ent(S.defs[di2].z, S.defs[di2], true, false, false, false);
    for (var ti = 0; ti < S.traps.length; ti++) ent(S.traps[ti].z, S.traps[ti], false, true, false, false);
    for (var ci2 = 0; ci2 < (S.cages || []).length; ci2++) ent(S.cages[ci2].z, S.cages[ci2], false, false, true, false);  /* C */
    if (showGate) ent(S.gateZ, null, false, false, false, true);
    var pool = ents;
    ents = drawRunner._view || (drawRunner._view = []);
    ents.length = en;
    for (var vi = 0; vi < en; vi++) ents[vi] = pool[vi];
    ents.sort(function (a, b) { return b.z - a.z; });
    for (var k2 = 0; k2 < ents.length; k2++) {
      if (ents[k2].gate) { drawGatePair(t, 'front'); continue; }
      if (ents[k2].tr) { drawTrap(ents[k2].a, t); continue; }
      if (ents[k2].df) { drawBarricade(ents[k2].a, t); continue; }
      if (ents[k2].cg) { drawCage(ents[k2].a, t); continue; }  /* C */
      if (ents[k2].a.kind) drawPickup(ents[k2].a, t);
      else drawAlien(ents[k2].a, t);
    }

    drawShocks();
    drawSquad(t);
    drawPulseFx(t);  /* B(심층2-2): 펄스 차징 링·파면·명중 아크 */
    drawSteerAim(t);  /* A: 예상 정지 마커는 분대 위에 — 손가락에 가려도 선택이 읽히게 */
    drawShards();
    drawPopcorns(t);
    drawBullets();
    drawRockets();
    /* v115(C): 장벽 체력 표시(게이트 HP 바·방벽 숫자 플레이트)는 z 정렬 밖 오버레이로 —
       앞쪽 게이트 프레임·보상 배럴·적이 라벨을 덮지 않게. 게이트 값 배지보다 아래에 둬 배지는 그대로 최상위. */
    drawBarrierHpOverlay(showGate);
    /* 게이트 식 배지는 탄환·이펙트 위에 마지막으로 — 숫자가 절대 덮이지 않는다 */
    if (showGate && S.phase === 'gate') drawGateBadgesOverlay(t);  /* v102: 배지는 통과 전만 */
    drawPass(t);
    drawPods();
    drawHoloScan(t);
    drawSquadBadge(squadVisual(S.squad));  /* v108: 하단 라벨 최상위 — 큰 적이 가리지 않게 */
  }

  /* B(심층2-2): 광역 펄스 연출 — ① 예고 1초 동안 분대 발밑 차징 링이
     수축하며 발사 순간을 눈으로 셀 수 있게 하고 ② 발사 후 파면(z 방향
     띠)이 사거리 끝(1400)까지 달려가며 닿은 적마다 아크를 잇는다.
     피해 판정·시점은 종전 그대로(즉시), 표시만 인과를 복원한다 */
  function drawPulseFx(t) {
    if (!S || S.mode !== 'campaign' || S.stageIdx < 3) return;
    var base = proj(S.viewX, 0, G.zSquad + 60);
    if (S.pulseWarned && S.phase === 'gate') {
      var ck = clamp(S.pulseCd / 1.0, 0, 1);          /* 1→0 수축 */
      var cr = 34 + 86 * ck;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(255,190,120,' + (0.35 + 0.45 * (1 - ck)).toFixed(3) + ')';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(base.x, base.y - 14, cr, cr * 0.34, 0, 0, 6.2832); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,240,210,.85)';
      ctx.lineWidth = 1.4;
      for (var qi = 0; qi < 4; qi++) {
        var qa = t * 3.2 + qi * 1.5708;
        ctx.beginPath();
        ctx.moveTo(base.x + Math.cos(qa) * cr, base.y - 14 + Math.sin(qa) * cr * 0.34);
        ctx.lineTo(base.x + Math.cos(qa) * (cr + 9), base.y - 14 + Math.sin(qa) * (cr + 9) * 0.34);
        ctx.stroke();
      }
      /* D(10x r4): 예고 1초 동안 실제로 맞을 적(가까운 순 최대 10기)에
         레티클을 찍고 사거리 끝(z 1400)에 경계선을 긋는다. 종전에는 분대
         발밑 링뿐이라 어느 적까지 쓸리는지, 경계 밖 적이 왜 안 죽는지
         화면에서 연결이 안 됐다. 레티클은 발사 직전일수록 진해진다 */
      var pTgts = pulseTargets();
      ctx.strokeStyle = 'rgba(255,190,120,' + (0.30 + 0.45 * (1 - ck)).toFixed(3) + ')';
      ctx.lineWidth = 1.6;
      for (var ti2 = 0; ti2 < pTgts.length; ti2++) {
        var te = pTgts[ti2];
        var tp2 = proj(te.x, (te.hgt || 0) + 54, te.z);
        var tr2 = Math.max(9, (te.wHalf + 16) * tp2.s);
        ctx.beginPath(); ctx.ellipse(tp2.x, tp2.y, tr2, tr2 * 0.82, 0, 0, 6.2832); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(tp2.x - tr2 - 5, tp2.y); ctx.lineTo(tp2.x - tr2 + 3, tp2.y);
        ctx.moveTo(tp2.x + tr2 - 3, tp2.y); ctx.lineTo(tp2.x + tr2 + 5, tp2.y);
        ctx.moveTo(tp2.x, tp2.y - tr2 * 0.82 - 5); ctx.lineTo(tp2.x, tp2.y - tr2 * 0.82 + 3);
        ctx.stroke();
      }
      var rl = proj(-G.road * 1.02, 0, 1400), rrp = proj(G.road * 1.02, 0, 1400);
      if (rrp.x - rl.x > 4) {
        ctx.strokeStyle = 'rgba(255,190,120,.35)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([6, 5]);
        ctx.beginPath(); ctx.moveTo(rl.x, rl.y); ctx.lineTo(rrp.x, rrp.y); ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.restore();
    }
    var fx = S.pulseFx;
    if (!fx) return;
    var k = clamp(fx.t / fx.life, 0, 1);
    var waveZ = G.zSquad + 60 + (1400 - (G.zSquad + 60)) * (1 - Math.pow(1 - k, 2));
    var fade = 1 - k;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    /* 파면 띠 — 도로 폭을 가로지르는 빛의 벽 하단 */
    var wl = proj(-G.road * 1.02, 0, waveZ), wr = proj(G.road * 1.02, 0, waveZ);
    if (wr.x - wl.x > 4) {
      ctx.strokeStyle = 'rgba(255,190,120,' + (0.75 * fade).toFixed(3) + ')';
      ctx.lineWidth = Math.max(1.6, 5 * wl.s);
      ctx.beginPath(); ctx.moveTo(wl.x, wl.y); ctx.lineTo(wr.x, wr.y); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,120,80,' + (0.35 * fade).toFixed(3) + ')';
      ctx.lineWidth = Math.max(3, 11 * wl.s);
      ctx.beginPath(); ctx.moveTo(wl.x, wl.y + 3); ctx.lineTo(wr.x, wr.y + 3); ctx.stroke();
    }
    /* 명중 아크 — 파면이 닿은 적부터 분대와 번개로 연결 */
    ctx.lineWidth = 1.6;
    for (var hi = 0; hi < fx.hits.length; hi++) {
      var h = fx.hits[hi];
      if (h.z > waveZ + 30) continue;
      var hp2 = proj(h.x, 0, h.z);
      var ty = hp2.y - 44 * hp2.s;
      ctx.strokeStyle = 'rgba(255,220,170,' + (0.65 * fade).toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(base.x, base.y - 30);
      var seg = 4;
      for (var si2 = 1; si2 < seg; si2++) {
        var fk = si2 / seg;
        var jx = reducedMotion() ? 0 : Math.sin(t * 47 + hi * 13.7 + si2 * 7.1) * 14 * (1 - fk);
        ctx.lineTo(lerp(base.x, hp2.x, fk) + jx, lerp(base.y - 30, ty, fk) - Math.sin(fk * 3.1416) * 26);
      }
      ctx.lineTo(hp2.x, ty);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,246,220,' + (0.9 * fade).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(hp2.x, ty, Math.max(1.8, 5 * hp2.s), 0, 6.2832); ctx.fill();
    }
    ctx.restore();
  }

  /* 게이트 충격파 — 게이트 평면에서 앞으로 퍼지는 네온 빛의 벽 */
  function drawShocks() {
    if (!S.shocks.length) return;
    for (var i = 0; i < S.shocks.length; i++) {
      var s = S.shocks[i];
      var k = 1 - s.t / s.life;                    /* 1 → 0 */
      var z = s.from + (1 - k) * 1600;
      if (z > 3600) continue;
      /* 카메라 바로 앞에서는 살짝 걸러 화면을 덮지 않게 */
      var a = clamp(k * 1.3, 0, 1) * clamp((z - 480) / 620, 0, 1);
      if (a <= 0.01) continue;
      var L = proj(-G.road * 1.05, 0, z), R2 = proj(G.road * 1.05, 0, z);
      if (R2.x - L.x < 4) continue;
      /* v110: hgt는 월드 단위 — 투영 배율 L.s를 곱해야 한다. 예전에는 배율이 빠져
         충격파 벽이 화면 중앙을 통째로 덮는 거대한 흰 사각형이 됐고, 'lighter'
         가산 합성과 겹쳐 돌파 순간 화면이 하얗게 번쩍였다(전역 플래시가 원인 아님). */
      var hgt = G.gateTop * (0.4 + 0.7 * k) * L.s;
      ctx.save();
      var grd = ctx.createLinearGradient(0, L.y - hgt, 0, L.y);
      grd.addColorStop(0, 'rgba(' + s.col + ',0)');
      grd.addColorStop(0.65, 'rgba(' + s.col + ',' + (0.05 * a).toFixed(3) + ')');
      grd.addColorStop(1, 'rgba(' + s.col + ',' + (0.10 * a).toFixed(3) + ')');
      ctx.fillStyle = grd;
      ctx.fillRect(L.x, L.y - hgt, R2.x - L.x, hgt);
      /* 데크를 타고 달리는 파면 — 가장자리 광채 수준으로만 */
      ctx.strokeStyle = 'rgba(' + s.col + ',' + (0.35 * a).toFixed(3) + ')';
      ctx.lineWidth = Math.max(1.2, 2.6 * L.s);
      ctx.beginPath(); ctx.moveTo(L.x, L.y); ctx.lineTo(R2.x, R2.y); ctx.stroke();
      ctx.restore();
    }
  }

  /* 유리 파편 — 원근으로 투영되는 회전 조각 */
  function drawShards() {
    if (!S.shards.length) return;
    ctx.save();
    for (var i = 0; i < S.shards.length; i++) {
      var s = S.shards[i];
      var p = proj(s.x, s.y, s.z);
      if (p.s <= 0.02) continue;
      var a = clamp(s.life / 0.6, 0, 1);
      var sz = s.size * p.s;
      if (sz < 0.7) continue;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(s.rot);
      ctx.globalAlpha = a * 0.5;  /* v110: 파편 백색 번쩍 추가 완화 */
      /* v3 파편 두께 — 회전에 따라 어긋나는 뒷면 */
      var oxS = sz * 0.4 * Math.cos(s.rot * 1.7), oyS = -sz * 0.24 * Math.sin(s.rot * 1.7);
      /* D: 소멸 파편(s.rgb)은 사라지는 게이트 색으로 — 붉은 문이 청록 조각으로
         사라져 파쇄와 헷갈리던 문제. rgb 없는 파쇄 파편은 종전 색 그대로. */
      ctx.fillStyle = s.rgb ? 'rgba(' + s.rgb + ',.55)' : 'rgba(36,110,142,.62)';
      ctx.beginPath();
      ctx.moveTo(-sz * 0.55 + oxS, sz * 0.38 + oyS);
      ctx.lineTo(sz * 0.58 + oxS, -sz * 0.16 + oyS);
      ctx.lineTo(sz * 0.08 + oxS, sz * 0.52 + oyS);
      ctx.closePath(); ctx.fill();
      /* G(성능): 파편 그라데이션은 모양이 고정이라 단위 그라데이션 1개를 캐시하고
         scale(sz, sz)로 맞춘다. 선 굵기는 스케일로 나눠 원본 굵기를 유지한다. */
      var gCache = drawShards._g || (drawShards._g = {});
      var gKey = s.rgb || '';
      var g = gCache[gKey];
      if (!g) {
        g = ctx.createLinearGradient(-1, -1, 1, 1);
        g.addColorStop(0, 'rgba(235,255,255,.38)');  /* v110 */
        g.addColorStop(0.45, 'rgba(' + (s.rgb || '150,250,240') + ',.62)');  /* v109 + D */
        g.addColorStop(1, s.rgb ? 'rgba(' + s.rgb + ',.42)' : 'rgba(60,190,215,.42)');
        gCache[gKey] = g;  /* D: 색상별 최대 3개(기본·청록·붉음) bounded 캐시 */
      }
      ctx.scale(sz, sz);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-0.55, 0.38);
      ctx.lineTo(0.58, -0.16);
      ctx.lineTo(0.08, 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.45)';  /* v109 */
      ctx.lineWidth = Math.max(0.6, sz * 0.07) / sz;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  /* 팝콘처럼 튀어오르는 증원 병사 */
  function drawPopcorns(t) {
    if (!S.popcorns.length) return;
    var vis = squadVisual(S.squad);
    var spr = spriteOf(vis.kind);
    /* B6: 착지 자리를 매 프레임 현재 대형에서 다시 읽는다 — 합류 도중
       드래그로 분대가 움직여도 옛 자리에 착지했다가 순간이동하지 않는다.
       대형 인원이 바뀐 경우(피격 등)에는 스폰 시점 좌표로 폴백한다. */
    var base = proj(S.viewX, 0, G.zSquad);
    var unitsNow = squadLayout(vis, base.x, base.y, rowScreenXs());
    for (var i = 0; i < S.popcorns.length; i++) {
      var c = S.popcorns[i];
      if (c.t < 0) continue;
      var k = clamp(c.t / c.life, 0, 1);
      var ke = k * k * (3 - 2 * k);  /* B(탑로드): 출발·착지에서 감속하는 합류 궤적 */
      var tgt = (c.slot !== undefined && unitsNow.length === c.unitsN) ? unitsNow[c.slot] : null;
      var tx = tgt ? tgt.x : c.tx, ty = tgt ? tgt.y : c.ty;
      var lift = Math.sin(Math.pow(k, 0.9) * Math.PI) * (c.gate ? Math.max(14, H * 0.032) : Math.max(34, H * 0.09));
      var ox2 = c.odx !== undefined ? base.x + c.odx : c.x;  /* A2: 출발점도 분대 추종 */
      var oy2 = c.ody !== undefined ? base.y + c.ody : c.y;
      var x = lerp(ox2, tx, ke);
      var y = lerp(oy2, ty, ke) - lift -
        (c.gate ? Math.abs(Math.sin(c.t * 18 + (c.seed || 0))) * 3 * (1 - k) : 0);  /* 뛰어드는 발걸음 바운스 */
      var h = c.h1 ? lerp(c.h, c.h1, ke) : c.h * (0.72 + 0.28 * (1 - k));
      var w = h * (spr && spr.h ? spr.w / spr.h : 0.78);
      /* B6 착지 스쿼시 — 닿기 직전부터 살짝 주저앉았다 펴지며 무게감이 생긴다 */
      var sq = k > 0.84 ? Math.sin((k - 0.84) / 0.16 * Math.PI) * 0.13 : 0;
      /* E(10x r3): 착지 자리 마커 — 합류 개체가 닿을 슬롯을 미리 링으로
         보여 줘 '어디에 붙는지'가 궤적 끝에서 읽힌다. 가까워질수록 링이
         슬롯 크기로 수축하고 옅어져 착지 링과 자연스럽게 이어진다. */
      if (c.gate && k < 0.96) {
        ctx.save();
        ctx.strokeStyle = c.muted
          ? 'rgba(143,216,255,' + (0.42 * (1 - k)).toFixed(3) + ')'
          : 'rgba(255,224,140,' + (0.50 * (1 - k)).toFixed(3) + ')';
        ctx.lineWidth = Math.max(1.2, w * 0.07);
        ctx.beginPath();
        ctx.ellipse(tx, ty + 1.5, w * (0.78 - 0.30 * k), Math.max(2, w * 0.20 * (1 - 0.3 * k)), 0, 0, 6.2832);
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      /* 게이트 빛 속에서 서서히 나타나고, 착지 후에만 빠르게 사라진다
         (종전 k>0.84 페이드는 닿기도 전에 투명해져 착지가 읽히지 않았다).
         E(10x r3): 먼 큐에서 출발하므로 페이드인을 0.18까지 늘린다. */
      ctx.globalAlpha = (c.gate && k < 0.18 ? k / 0.18 : 1) *
        (k > 0.92 ? clamp((1 - k) / 0.08, 0, 1) : 1);
      /* 착지 지점 그림자 — 어디에 앉을지 미리 보여 주는 접지 단서 */
      ctx.fillStyle = 'rgba(0,0,0,' + (0.18 + 0.3 * k).toFixed(3) + ')';
      ctx.beginPath();
      /* C1: 그림자는 합류 개체 밑(x)이 아니라 착지 지점(tx)에 고정한다 —
         종전에는 그림자가 개체를 따라다녀 '어디에 앉을지' 미리 보여 주지 못했다 */
      ctx.ellipse(tx, ty + 1.5, w * (0.3 + 0.18 * k), Math.max(1.6, w * 0.11), 0, 0, 6.2832);
      ctx.fill();
      /* E(10x r3): 합류 궤적 잔상 — 직전 프레임 선분(A2)은 너무 짧아 방향이
         안 읽혔다. 궤적 위 과거 위치 두 곳에 옅은 스프라이트를 남겨
         '문에서 대형으로 달려오는' 방향과 속도가 한눈에 보이게 한다. */
      if (c.gate && !reducedMotion() && spr && spr.ok && k > 0.10 && k < 0.97) {
        for (var gi3 = 2; gi3 >= 1; gi3--) {
          var gk = clamp(k - gi3 * 0.075, 0, 1);
          var gke = gk * gk * (3 - 2 * gk);
          var gx = lerp(ox2, tx, gke);
          var gy = lerp(oy2, ty, gke) -
            Math.sin(Math.pow(gk, 0.9) * Math.PI) * Math.max(14, H * 0.032);
          var gh = c.h1 ? lerp(c.h, c.h1, gke) : h;
          var gw3 = gh * (spr.h ? spr.w / spr.h : 0.78);
          ctx.save();
          ctx.globalAlpha = (gi3 === 1 ? 0.20 : 0.10) * (1 - k * 0.5);
          ctx.drawImage(spr.cv, gx - gw3 / 2, gy - gh, gw3, gh);
          ctx.restore();
        }
      }
      ctx.translate(x, y);
      ctx.rotate(Math.sin(c.t * 20 + (c.seed || 0)) * 0.16 * (1 - k) * (1 - k));
      ctx.scale(1 + sq * 0.6, 1 - sq);
      /* E(10x r3): 합류 개체 후광을 금빛(정답)/청록(muted)으로 — 대형 속
         기존 병사와 섞여도 새로 붙는 몸이 구분된다. */
      glowOrb(0, -h * 0.5, w * 0.9, c.muted ? '140,205,255' : '255,224,140',
        (c.gate ? 0.36 : 0.26) * (1 - k * 0.55));
      if (spr && spr.ok) ctx.drawImage(spr.cv, -w / 2, -h, w, h);
      else {
        ctx.fillStyle = 'rgba(125,246,255,.85)';
        rr(ctx, -w / 2, -h, w, h, w * 0.3); ctx.fill();
      }
      ctx.restore();
      if (!c.sparked && c.t >= 0) {
        c.sparked = true;
        ring(ox2, oy2 - 12, '#bdfaff', 18);  /* A2: 스파크도 추종 출발점에서 */
        burst(ox2, oy2 - 12, 6, '#d8ffff', 0.5);
      }
      if (!c.landed && k >= 0.96) {  /* B6: 실제 접지 순간에 링+먼지 (근접 병합·파티클 상한 적용) */
        c.landed = true;
        var landCol = c.muted ? '#8fd8ff' : '#ffe9a8';  /* E(10x r3): muted 톤 유지 */
        ring(tx, ty - 4, landCol, 18);
        burst(tx, ty - 6, 4, landCol, 0.45);
      }
    }
  }

  /* 방벽에서 쏟아진 병력 캡슐 */
  function drawPods() {
    if (!S.pods.length) return;
    for (var i = 0; i < S.pods.length; i++) {
      var pd = S.pods[i];
      var p = proj(pd.x, pd.y, pd.z);
      var r = Math.max(3, 7 * p.s);
      ctx.save();
      glowOrb(p.x, p.y, r * 2.4, '255,224,106', 0.5);
      ctx.fillStyle = '#fff3c0';
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.72, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = 'rgba(180,120,0,.9)';
      ctx.lineWidth = Math.max(0.8, r * 0.22);
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.72, 0, 6.2832); ctx.stroke();
      ctx.restore();
    }
  }

  /* pass: 'back'(워시 — 개체 아래) | 'front'(베일+프레임 — 개체 위, z 정렬 자리) */
  function drawGatePair(t, pass) {
    if (!S.round) return;
    var lv = gateValOf(0, S.squad), rv = gateValOf(1, S.squad);
    var choice = gateChoiceSide();
    var occ = choice >= 0 ? choice : steerAimLane();  /* A: 조준 레인 강조 / F: 확정 뒤에는 깨진 쪽 고정 */
    for (var sd = 0; sd < 2; sd++) {
      var g = S.gates[sd];
      if (!g || g.gone) continue;  /* F: 소멸 완료한 게이트는 그리지 않는다 */
      /* v120: resolve 구간에서는 소멸 중인 반대쪽만 — 선택한 쪽 거대 패널이 화면을 덮지 않게 */
      if (S.phase === 'resolve' && !(g.vanishT > 0)) continue;
      /* v103: 깨진 쪽도 옅은 프레임은 남겨 배지가 떠 있지 않게 (막은 사라진 상태) */
      drawGate(sd, S.gateZ, occ === sd, choice >= 0 ? (sd === 0 ? lv >= rv : rv >= lv) : null, t, g, pass);
    }
  }

  function drawGateBadgesOverlay(t) {
    if (!S.round || S.phase !== 'gate') return;
    var lv = gateValOf(0, S.squad), rv = gateValOf(1, S.squad);
    var choice = gateChoiceSide();
    var occ = choice >= 0 ? choice : steerAimLane();  /* A: 조준 레인 강조 / F: 확정 뒤에는 깨진 쪽 고정 */
    for (var sd = 0; sd < 2; sd++) {
      var g = S.gates[sd];
      if (!g || g.gone) continue;   /* v103: 깨진 쪽 배지는 유지 / F: 소멸한 쪽 배지는 제거 */
      var better = sd === 0 ? lv >= rv : rv >= lv;
      /* v102: 양쪽 모두 같은 계산(gateHeaderRect)으로 — 항상 두 배지가 나란히 보인다 */
      drawGateHeader(gateHeaderRect(sd), choice >= 0 ? (better ? GOOD_RGB : BAD_RGB) : NEUTRAL_RGB, sd === occ, choice >= 0 ? better : null, 1, 0);  /* v104: 강조도 동일 */
    }
  }

  /* v115(C): 장벽 체력 표시 오버레이 — 게이트 HP 바 + 방벽 숫자 플레이트.
     본체(게이트 프레임·방벽 패널)는 z 정렬 그대로 두고, 체력 표시만 탄환·로켓 뒤,
     게이트 값 배지 앞에 다시 그려 앞쪽 게이트 프레임·보상 배럴·적에 가려지지 않게 한다.
     게이트 값 배지(drawGateBadgesOverlay/drawGateHeader) 자체는 건드리지 않는다. */
  function drawGateHpBar(side, better) {
    var g = S.gates[side];
    if (!g || g.gone) return;  /* F */
    var z = S.gateZ;
    var L = gateSpan(side, z);
    var w = L.b.x - L.a.x, topY = L.topY, hgt = L.a.y - topY;
    if (w < 3) return;
    /* 페이드는 drawGate와 동일하게 — 본체가 옅어질 때 바만 남지 않게 */
    var fade = clamp((z - 235) / 140, 0, 1) * clamp((5200 - z) / 1600, 0.25, 1);
    fade *= clamp((z - G.zPass) / 240, 0, 1);
    if (g.broken) fade *= 0.4;
    fade *= gateVanishAlpha(g);  /* F: 본체와 같은 속도로 사라진다 */
    if (fade <= 0.02) return;
    var hpR = clamp(g.hp / g.maxHp, 0, 1);
    /* 원거리 최소 두께 8→10px, 최소 폭 56px(화면 폭 22% 상한) — 멀어도 바가 실선으로 뭉개지지 않게.
       근거리에서는 종전 식(w*0.84, hgt*0.05)이 그대로 이겨 크기 변화가 없다. */
    var bw2 = Math.max(w * 0.84, Math.min(56, W * 0.22)), bh2 = Math.max(10, hgt * 0.05);
    var bx2 = L.cx - bw2 / 2, by2 = topY + Math.max(6, hgt * 0.085);
    /* 폭 하한 때문에 반대쪽 바와 겹치지 않게 자기 절반 안으로 제한 */
    bx2 = side === 0 ? Math.min(bx2, G.cx - 2 - bw2) : Math.max(bx2, G.cx + 2);
    bx2 = clamp(bx2, 2, Math.max(2, W - bw2 - 2));
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = 'rgba(4,10,18,.92)';
    rr(ctx, bx2 - 1.5, by2 - 1.5, bw2 + 3, bh2 + 3, bh2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.10)';
    rr(ctx, bx2, by2, bw2, bh2, bh2 * 0.5); ctx.fill();
    /* C(6차): 코어 보호막 구간에서는 회청색으로 채워 '아직 못 깬다'를 색으로
       알리고, 25% 하한 위치에 눈금을 그어 멈추는 지점을 미리 보여 준다 */
    var coreShielded = S.gateZ > GATE_CONFIRM_Z && !g.broken;
    ctx.fillStyle = coreShielded ? 'rgba(160,190,220,.98)'
      : (better === null ? 'rgba(170,190,255,.98)' : (better ? 'rgba(120,250,230,.98)' : 'rgba(255,118,138,.98)'));
    if (bw2 * hpR > 0.6) { rr(ctx, bx2, by2, bw2 * hpR, bh2, bh2 * 0.5); ctx.fill(); }
    if (coreShielded) {
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      ctx.fillRect(bx2 + bw2 * 0.25 - 1, by2 - 2, 2, bh2 + 4);
    }
    /* 내구도 숫자는 게임 내부 값이라 플레이어에게 의미가 없다 — 바만 보여 준다 (종전 방침 유지) */
    ctx.restore();
  }

  /* 방벽 HP 플레이트 — 위 행 '방벽 N' 라벨, 아래 행 채움 바 (v113 플레이트를 오버레이로 분리) */
  function drawBarricadeHpPlate(f) {
    var p = proj(f.x, 0, f.z);
    var hPx = G.gateTop * f.hgt * p.s;
    var wPx = f.wHalf * 2 * p.s;
    if (hPx < 8 || wPx < 6) return;
    var jx = f.shakeT > 0 ? rnd(-2.5, 2.5) * (f.shakeT / 0.18) : 0;
    var x = p.x + jx, y = p.y;
    var hpR = clamp(f.hp / f.maxHp, 0, 1);
    var hpTxt = '방벽 ' + Math.max(0, f.hp);
    /* 원거리 최소 폰트 14→16px. 스폰 거리(z 1860, 게이트 뒤면 최대 3200)에서는
       hPx*0.20이 항상 하한에 걸리므로 이 하한이 곧 원거리 글자 크기다.
       플레이트 폭은 measureText로 따라 커지고, 근거리(상한 24px) 크기는 종전과 같다. */
    var lf2 = clamp(hPx * 0.20, 16, 24);
    ctx.font = '900 ' + lf2.toFixed(0) + 'px "Pretendard","Noto Sans KR",system-ui,sans-serif';
    var padX = Math.max(7, lf2 * 0.55), padY = Math.max(4, lf2 * 0.30);
    var barH3 = Math.max(7, lf2 * 0.42), rowGap = Math.max(3, lf2 * 0.22);
    var bw = Math.min(W - 4, Math.max(wPx * 0.92, measureW(hpTxt) + padX * 2));
    var bh = padY * 2 + lf2 + rowGap + barH3;
    var bx = clamp(x - bw / 2, 2, Math.max(2, W - bw - 2));
    var by = Math.max(2, y - hPx - bh - Math.max(4, lf2 * 0.35));  /* 패널에 붙여 소속을 분명히 */
    ctx.save();
    ctx.globalAlpha = clamp((2520 - f.z) / 480, 0, 1);   /* G7: 방벽 본체와 같은 페이드인 — 플레이트만 먼저 튀어나오지 않게 */
    ctx.fillStyle = 'rgba(12,4,10,.92)';
    rr(ctx, bx, by, bw, bh, Math.min(10, bh * 0.30)); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,.98)';
    ctx.fillText(hpTxt, bx + bw / 2, by + padY + lf2 * 0.52);
    var trkX = bx + padX * 0.7, trkW = bw - padX * 1.4, trkY = by + padY + lf2 + rowGap;
    ctx.fillStyle = 'rgba(255,255,255,.16)';
    rr(ctx, trkX, trkY, trkW, barH3, barH3 * 0.5); ctx.fill();
    ctx.fillStyle = hpR > 0.55 ? 'rgba(255,150,110,.98)' : (hpR > 0.25 ? 'rgba(255,196,90,.98)' : 'rgba(255,110,150,.98)');
    if (trkW * hpR > 0.6) { rr(ctx, trkX, trkY, trkW * hpR, barH3, barH3 * 0.5); ctx.fill(); }
    ctx.restore();
  }

  function drawBarrierHpOverlay(showGate) {
    if (!S) return;
    if (showGate && S.round) {
      var lv = gateValOf(0, S.squad), rv = gateValOf(1, S.squad);
      var hpChoice = gateChoiceSide();
      drawGateHpBar(0, hpChoice >= 0 ? lv >= rv : null);
      drawGateHpBar(1, hpChoice >= 0 ? rv >= lv : null);
    }
    /* 방벽 플레이트는 먼 것부터 — 가까운 플레이트가 먼 플레이트 위에 오게.
       C(10x r5): slice 복사 대신 풀 배열에 참조만 옮겨 정렬한다(순서 동일) */
    var defs = drawBarrierHpOverlay._defs || (drawBarrierHpOverlay._defs = []);
    defs.length = S.defs.length;
    for (var di3 = 0; di3 < S.defs.length; di3++) defs[di3] = S.defs[di3];
    defs.sort(function (a, b) { return b.z - a.z; });
    for (var i = 0; i < defs.length; i++) drawBarricadeHpPlate(defs[i]);
  }

  function drawPass(t) {
    if (!S.pass) return;
    var a = proj(-G.road, 2, S.pass.z), b = proj(G.road, 2, S.pass.z);
    ctx.save();
    ctx.globalAlpha = clamp(S.pass.t * 2, 0, 1) * 0.8;
    /* G(성능): shadowBlur(별도 블러 패스) 제거 — 넓고 옅은 스트로크 2겹으로
       글로우를 근사한다. 코어 선의 색·굵기는 원본과 동일하다. */
    var lw = Math.max(1.5, 4 * a.s), blur = 16 * a.s;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = 'rgba(' + S.pass.col + ',.16)';
    ctx.lineWidth = lw + blur * 1.6; ctx.stroke();
    ctx.strokeStyle = 'rgba(' + S.pass.col + ',.28)';
    ctx.lineWidth = lw + blur * 0.8; ctx.stroke();
    ctx.strokeStyle = 'rgba(' + S.pass.col + ',1)';
    ctx.lineWidth = lw; ctx.stroke();
    ctx.restore();
  }

  /* ═══════════════════════ 홀로그램 에너지 게이트 ═══════════════════════
     바닥에서 솟는 발광 기둥 + 상단 헤더 바 + 헤더 위 식 패널.
     패널은 게이트 상단(화면 0.50H 부근)에 붙어 분대 머리 위로 올라가므로
     캐릭터·배지와 절대 겹치지 않는다. 멀어서 읽을 수 없을 때는 그리지 않는다. */
  /* v103: 시각 프레임 폭 레인의 1.30배, 멀수록 최대 1.68배 — 중·원거리에서도 레인 폭에 맞게(판정 무변경).
     두 게이트는 같은 z 평면에 서므로 배지 높이도 동일하다. */
  function gateWorldSpan(side, z) {
    var far = clamp(((z === undefined ? S.gateZ : z) - 700) / 1900, 0, 1);
    var k = 1.48 + 0.42 * far;  /* v104: 게이트 시각 폭 레인 이상 */
    return side === 0 ? [-G.road * k, -G.road * 0.005] : [G.road * 0.005, G.road * k];
  }
  function gateSpan(side, z) {
    var sp = gateWorldSpan(side, z), x0 = sp[0], x1 = sp[1];
    var a = proj(x0, 0, z), b = proj(x1, 0, z);
    return { a: a, b: b, topY: a.y - G.gateTop * a.s, cx: (a.x + b.x) / 2, w: b.x - a.x };
  }

  /* v3 게이트 입체화 1 — 터널 깊이: 뒷프레임·옆벽·천장·바닥판으로
     평면 홀로그램이 아니라 통과하는 구조물로 보이게 한다. */
  function drawGateTunnel(side, z, rgb, emph) {
    var sp = gateWorldSpan(side, z), x0 = sp[0], x1 = sp[1];
    var top = G.gateTop, dep = 240;
    var f00 = proj(x0, 0, z), f10 = proj(x1, 0, z), f11 = proj(x1, top, z), f01 = proj(x0, top, z);
    var b00 = proj(x0, 0, z + dep), b10 = proj(x1, 0, z + dep);
    var b11 = proj(x1, top, z + dep), b01 = proj(x0, top, z + dep);
    var tAl = rgb === BAD_RGB ? 0.36 : 0.46;  /* 3차 A: 청록 터널 벽 .62→.46 / 5차 A: 붉은 벽 .42→.36 — 붉은 색상은 같은 알파에서도 보라 적과 인접해 더 번져 보인다 */
    poly3([proj(x0, -2, z - 80), proj(x1, -2, z - 80), b10, b00], shadeRgb(rgb, 0.45, (rgb === BAD_RGB ? 0.32 : 0.42) * emph));  /* 3차 A: 청록 터널 바닥 .60→.42 */
    poly3([f00, b00, b01, f01], shadeRgb(rgb, 0.66, tAl * emph));
    poly3([f10, b10, b11, f11], shadeRgb(rgb, 0.24, tAl * emph));  /* v101: 측면 명암·불투명도 강화 */
    poly3([f01, f11, b11, b01], shadeRgb(rgb, 0.55, (rgb === BAD_RGB ? 0.36 : 0.42) * emph));  /* 5차 A: 붉은 천장 .42→.36 */
    poly3([b00, b10, b11, b01], null, 'rgba(' + rgb + ',' + (0.85 * emph).toFixed(3) + ')',
      Math.max(1.6, 6 * b00.s));
    /* 터널 안쪽 깊이 링 — 통과감이 단계적으로 읽힌다 */
    for (var ri = 1; ri <= 3; ri++) {
      var rz = z + dep * ri / 3;
      var r00 = proj(x0, 0, rz), r10 = proj(x1, 0, rz), r11 = proj(x1, top, rz), r01 = proj(x0, top, rz);
      poly3([r00, r10, r11, r01], null,
        'rgba(' + rgb + ',' + ((rgb === BAD_RGB ? 0.32 : 0.38) * emph).toFixed(3) + ')', Math.max(1.2, 3.6 * r00.s));  /* 5차 A: 붉은 깊이 링 .38→.32 */
    }
  }

  /* v3 게이트 입체화 2 — 금속 프레임: 기둥·상단 빔·받침대 박스 + 발광 스트립·경고등 */
  function drawGateFrame(side, z, rgb, emph, pulse, t) {
    var sp = gateWorldSpan(side, z), x0 = sp[0], x1 = sp[1];
    var top = G.gateTop;
    /* v101: 멀수록 기둥·빔을 굵고 밝게 — 먼 거리에서도 구조물로 읽히게 */
    var far = clamp((z - 850) / 1750, 0, 1);
    var metal = far > 0.45 ? '104,130,170' : '76,98,132';
    var pilW = 32 + 20 * far, beamH = 42 + 24 * far;
    /* 접지 그림자 — v101: 더 넓고 진하게 */
    poly3([proj(x0 - 34, 0, z - 86), proj(x1 + 34, 0, z - 86),
           proj(x1 + 22, 0, z + 280), proj(x0 - 22, 0, z + 280)], 'rgba(0,0,0,.72)');
    poly3([proj(x0 - 12, 0, z - 40), proj(x1 + 12, 0, z - 40),
           proj(x1 + 8, 0, z + 190), proj(x0 - 8, 0, z + 190)], 'rgba(0,0,0,.55)');
    /* 바닥 받침 턱 — 도로면을 파고드는 문턱 */
    box3((x0 + x1) / 2, -6, z - 42, (x1 - x0) + 44, 30, 230, '38,52,76', 0.99, rgb);
    box3(x0, 0, z - 40, 52, 34, 220, '46,62,90', 0.99, rgb);
    box3(x1, 0, z - 40, 52, 34, 220, '46,62,90', 0.99, rgb);
    box3(x0, 0, z - 30, pilW, top + 22, 200, metal, 0.99, rgb);
    box3(x1, 0, z - 30, pilW, top + 22, 200, metal, 0.99, rgb);
    box3((x0 + x1) / 2, top, z - 30, (x1 - x0) + pilW, beamH, 200, metal, 0.99, rgb);
    [x0, x1].forEach(function (px, pi) {
      var lo = proj(px, 14, z - 9), hi = proj(px, top - 6, z - 9);
      ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.75 * emph * pulse).toFixed(3) + ')';
      ctx.lineWidth = Math.max(2, 7 * lo.s);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(lo.x, lo.y); ctx.lineTo(hi.x, hi.y); ctx.stroke();
      var bc = proj(px, top + 48, z - 10);
      glowOrb(bc.x, bc.y, Math.max(5, 46 * bc.s), '255,86,110',
        (0.3 + 0.5 * (0.5 + 0.5 * Math.sin(t * 5 + pi * 2.4 + side))) * emph);
    });
    /* 상단 빔 발광 라인 */
    var bl = proj(x0, top + 20, z - 32), br = proj(x1, top + 20, z - 32);
    ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.9 * emph * pulse).toFixed(3) + ')';
    ctx.lineWidth = Math.max(2, 8 * bl.s);
    ctx.beginPath(); ctx.moveTo(bl.x, bl.y); ctx.lineTo(br.x, br.y); ctx.stroke();
  }

  function drawGate(side, z, chosen, better, t, g, pass) {
    var L = gateSpan(side, z);
    var A = L.a, B = L.b, topY = L.topY, w = L.b.x - A.x;
    if (w < 3) return;
    /* 유리한 쪽 = 청록 크리스탈 에너지 · 불리한 쪽 = 붉은 위험 장벽 */
    var rgb = better === null ? NEUTRAL_RGB : (better ? GOOD_RGB : BAD_RGB);
    var pulse = 0.72 + 0.28 * Math.sin(t * 3 + side * 1.7);
    var emph = chosen ? 1 : 0.9;  /* v106: 반대쪽 패널 투명도 상향 — 뒤 적 가림 완화 */
    var fade = clamp((z - 235) / 140, 0, 1) * clamp((5200 - z) / 1600, 0.25, 1);
    /* v103: 통과 직후(resolve) 양쪽 모두 빠르게 페이드 퇴장 — 남은 게이트가 전경을 지배하지 않게 */
    var vk = gateVanishK(g);  /* F: 반대쪽 소멸 — 페이드와 함께 바닥 중심으로 수축 */
    /* v105: 카메라 평면 도달 전에 완전히 사라지게 최종 접근 구간에서 페이드아웃.
       v120: 소멸 연출 중인 게이트는 이 페이드를 우회한다 — 안 그러면 판정 시점에
       이미 알파 0이라 소멸이 보이지 않는다(소멸 자체의 알파가 대신 줄인다) */
    if (!(g && g.vanishT > 0)) fade *= clamp((z - G.zPass) / 240, 0, 1);
    /* H: 깨진 쪽 0.4 고정 알파(잔상) 제거 — 이제 소멸 알파가 전부 맡는다 */
    fade *= gateVanishAlpha(g);
    if (fade <= 0.02) return;
    var hgt = A.y - topY;

    ctx.save();
    ctx.globalAlpha = fade;
    if (vk > 0) {
      /* D: 수축도 smoothstep으로 — 처음엔 천천히, 알파가 남은 중반에 가장
         빠르게 줄어드는 게 보여 '소멸 중'이 읽힌다(최종 배율은 소폭 확대). */
      var ve = vk * vk * (3 - 2 * vk);
      ctx.translate(L.cx, A.y);
      ctx.scale(1 - 0.26 * ve, 1 - 0.34 * ve);
      ctx.translate(-L.cx, -A.y);
    }

    if (pass !== 'front') {
    /* ── [back] 반투명 워시 전부 — 개체 아래에 깔려 누적 합성이 적을 덮지 않는다 ── */
    /* ── 바닥 접지 발광 ── */
    /* E(7차·성능): pulse만 연속값이라 0.04 단계로 양자화해 단위 방사
       그라데이션을 캐시한다(알파 오차 최대 0.008). 균일 스케일이라
       원형 그라데이션+타원 클립이라는 기존 모양이 그대로 유지된다. */
    var pulseQ = Math.round(pulse / 0.04) * 0.04;
    var gg = unitGrad('gateGlow|' + rgb + '|' + emph + '|' + pulseQ.toFixed(2), function () {
      var g2 = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g2.addColorStop(0, 'rgba(' + rgb + ',' + ((better !== false ? 0.40 : 0.32) * emph * pulseQ).toFixed(3) + ')');  /* 5차 A: 붉은 접지 발광 .40→.32 */
      g2.addColorStop(0.5, 'rgba(' + rgb + ',' + ((better !== false ? 0.13 : 0.10) * emph).toFixed(3) + ')');
      g2.addColorStop(1, 'rgba(' + rgb + ',0)');
      return g2;
    });
    ctx.save();
    ctx.translate(L.cx, A.y);
    ctx.scale(w * 0.95, w * 0.95);
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.ellipse(0, 0, 1, Math.max(3, w * 0.18) / (w * 0.95), 0, 0, 6.2832);
    ctx.fill();
    ctx.restore();

    drawGateTunnel(side, z, rgb, emph);

    /* ── 에너지 막 (배경과 적이 비쳐 보이도록 옅게) ── */
    /* G(성능): 단위 높이(0→1) 그라데이션을 rgb×emph×better 조합별로 캐시하고,
       translate/scale로 패널 높이에 맞춰 칠한다. emph는 1 또는 0.9뿐이라
       캐시는 최대 8개로 bounded하다. 그라데이션 좌표는 칠하는 시점의
       변환을 따르므로 결과는 원본과 동일하다. */
    var ugCache = drawGate._ug || (drawGate._ug = {});
    var mgKey = 'mg|' + rgb + '|' + emph + '|' + (better ? 1 : 0);
    var mg = ugCache[mgKey];
    if (!mg) {
      mg = ctx.createLinearGradient(0, 0, 0, 1);
      /* 5차 A: 붉은 막만 한 단계 낮춘다(.30/.11/.07/.07→.24/.09/.055/.05).
         청록 기준(.30/.11/.07/.11)은 그대로 — 알파가 같아도 붉은 막은
         보라색 적·성운과 색상이 인접해 배경-적 경계가 먼저 녹는다. */
      mg.addColorStop(0, 'rgba(' + rgb + ',' + ((better !== false ? 0.30 : 0.24) * emph).toFixed(3) + ')');
      mg.addColorStop(0.30, 'rgba(' + rgb + ',' + ((better !== false ? 0.11 : 0.09) * emph).toFixed(3) + ')');
      mg.addColorStop(0.85, 'rgba(' + rgb + ',' + ((better !== false ? 0.07 : 0.055) * emph).toFixed(3) + ')');
      mg.addColorStop(1, 'rgba(' + rgb + ',' + ((better !== false ? 0.11 : 0.05) * emph).toFixed(3) + ')');  /* 3차 A: 청록 막 하부 .17→.11 — 적 몸통 높이 워시 완화 */
      ugCache[mgKey] = mg;
    }
    ctx.save();
    ctx.translate(0, topY); ctx.scale(1, A.y - topY);
    ctx.fillStyle = mg;
    ctx.fillRect(A.x, 0, w, 1);
    ctx.restore();

    /* 홀로그램 격자 — 세로 리브 + 가로 결 */
    var ribs = Math.max(2, Math.round(w / 46));
    ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.20 * emph).toFixed(3) + ')';
    ctx.lineWidth = Math.max(0.8, w * 0.008);
    ctx.beginPath();
    for (var rj = 1; rj < ribs; rj++) {
      var rx = A.x + (w * rj) / ribs;
      ctx.moveTo(rx, topY); ctx.lineTo(rx, A.y);
    }
    for (var gj = 1; gj < 4; gj++) {
      var gy = topY + (hgt * gj) / 4;
      ctx.moveTo(A.x + 1, gy); ctx.lineTo(B.x - 1, gy);
    }
    ctx.stroke();

    /* ── 위로 흐르는 에너지 셰브런 ── */
    var n = 4 + Math.round(w / 30);
    for (var i = 0; i < n; i++) {
      var ph = (t * 0.55 + i / n) % 1;
      var yy = A.y - ph * hgt;
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.05 + 0.12 * emph * (1 - ph)).toFixed(3) + ')';
      ctx.lineWidth = Math.max(1, w * 0.011);
      ctx.beginPath();
      ctx.moveTo(A.x + w * 0.03, yy);
      ctx.lineTo(L.cx, yy - w * 0.11);
      ctx.lineTo(B.x - w * 0.03, yy);
      ctx.stroke();
    }

    /* ── 스캔라인 ── */
    var step = Math.max(4, hgt / 26);
    ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.05 + 0.05 * emph).toFixed(3) + ')';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var y = topY + step; y < A.y - 1; y += step) {
      ctx.moveTo(A.x + 0.5, y); ctx.lineTo(B.x - 0.5, y);
    }
    ctx.stroke();

    /* ── 결에 따른 질감: 크리스탈 패싯 vs 위험 빗금·가시 ── */
    drawGateSkin(L, A, B, topY, A.y - topY, rgb, better, emph, t);
    } else {
    /* ── [front] 유리 베일 한 층 — 뒤쪽 개체 위에 남는 유일한 워시.
       청록 .14→.06 / 붉은 .065→.03 수직 그라데이션이라 색감·깊이 단서는
       남지만 투과율 .86~.97로 실루엣·내부 명암이 그대로 읽힌다.
       5차 A: 붉은 베일은 종전 .11→.05에서 더 낮췄다 — 청록보다 이미
       낮았는데도 R=255의 붉은 색이 보라 적의 색상을 끌어당겨 형태가
       덜 읽혔으므로, 같은 알파가 아니라 같은 가독성을 기준으로 맞춘다.
       위험 신호는 프레임·가시·빗금·배지가 그대로 맡는다.
       fade(접근·파손·통과 페이드)를 그대로 곱하므로 게이트가 사라질 때
       대비 단절도 이 한 층분으로 줄어든다. ── */
    var ugCacheV = drawGate._ug || (drawGate._ug = {});
    var veilKey = 'veil|' + rgb + '|' + emph;
    var vg = ugCacheV[veilKey];
    if (!vg) {
      vg = ctx.createLinearGradient(0, 0, 0, 1);
      vg.addColorStop(0, 'rgba(' + rgb + ',' + ((better !== false ? 0.14 : 0.065) * emph).toFixed(3) + ')');
      vg.addColorStop(1, 'rgba(' + rgb + ',' + ((better !== false ? 0.06 : 0.03) * emph).toFixed(3) + ')');
      ugCacheV[veilKey] = vg;
    }
    ctx.save();
    ctx.translate(0, topY); ctx.scale(1, A.y - topY);
    ctx.fillStyle = vg;
    ctx.fillRect(A.x, 0, w, 1);
    ctx.restore();

    drawGateFrame(side, z, rgb, emph, pulse, t);

    /* ── 좌우 발광 기둥 ── */
    [A, B].forEach(function (P) {
      var pw = Math.max(4, w * 0.1);
      /* G(성능): 단위 폭(0→1) 그라데이션을 rgb×emph 조합별로 캐시 (최대 4개) */
      var ugCacheP = drawGate._ug || (drawGate._ug = {});
      var pgKey = 'pil|' + rgb + '|' + emph;
      var pg = ugCacheP[pgKey];
      if (!pg) {
        pg = ctx.createLinearGradient(0, 0, 1, 0);
        pg.addColorStop(0, 'rgba(' + rgb + ',0)');
        pg.addColorStop(0.45, 'rgba(' + rgb + ',' + ((rgb === BAD_RGB ? 0.40 : 0.55) * emph).toFixed(3) + ')');  /* 5차 A: 붉은 기둥 발광 .55→.40 — 가장자리 적 위에 직접 겹치는 층 */
        pg.addColorStop(0.5, 'rgba(255,255,255,' + (0.5 * emph).toFixed(3) + ')');  /* v110: 기둥 백색 코어 완화 */
        pg.addColorStop(0.55, 'rgba(' + rgb + ',' + ((rgb === BAD_RGB ? 0.40 : 0.55) * emph).toFixed(3) + ')');
        pg.addColorStop(1, 'rgba(' + rgb + ',0)');
        ugCacheP[pgKey] = pg;
      }
      ctx.save();
      ctx.translate(P.x - pw, topY); ctx.scale(pw * 2, A.y - topY);
      ctx.fillStyle = pg;
      ctx.fillRect(0, 0, 1, 1);
      ctx.restore();
    });

    /* ── 상단 헤더 바 ── */
    var barH = Math.max(3, hgt * 0.05);
    ctx.fillStyle = chosen ? 'rgba(8,15,27,.94)' : 'rgba(8,15,27,.74)';
    rr(ctx, A.x - barH * 0.5, topY - barH * 0.6, w + barH, barH, barH * 0.45); ctx.fill();
    ctx.strokeStyle = 'rgba(' + rgb + ',' + (chosen ? 0.95 : 0.45) + ')';
    ctx.lineWidth = Math.max(1, barH * 0.15); ctx.stroke();
    /* v112: 헤더 내부 얇은 선 제거 — 체력 표시는 아래 HP 바 하나로 통일 */

    /* ── 벽의 겉테두리 ── */
    ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.55 * emph).toFixed(3) + ')';
    ctx.lineWidth = Math.max(1.2, w * 0.012);
    ctx.beginPath();
    ctx.moveTo(A.x, A.y); ctx.lineTo(A.x, topY);
    ctx.lineTo(B.x, topY); ctx.lineTo(B.x, B.y);
    ctx.stroke();

    /* ── 금 간 자국 · 피격 섬광 (HP 바는 drawBarrierHpOverlay에서 오버레이로 그린다) ── */
    if (g) {
      var hpR = clamp(g.hp / g.maxHp, 0, 1);
      /* 금 간 자국 */
      if (hpR < 1) {
        var nCr = Math.round((1 - hpR) * 8);
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.30 + 0.45 * (1 - hpR)).toFixed(3) + ')';
        ctx.lineWidth = Math.max(1, w * 0.008);
        for (var c3 = 0; c3 < nCr; c3++) {
          var sx3 = A.x + ((c3 * 41) % 100) / 100 * w;
          var sy3 = topY + ((c3 * 57) % 100) / 100 * hgt;
          ctx.beginPath();
          ctx.moveTo(sx3, sy3);
          ctx.lineTo(sx3 + (c3 % 2 ? 1 : -1) * w * 0.09, sy3 + hgt * 0.16);
          ctx.lineTo(sx3 + (c3 % 2 ? -1 : 1) * w * 0.05, sy3 + hgt * 0.32);
          ctx.stroke();
        }
        ctx.restore();
      }
      /* 피격 섬광 */
      if (g.hitT > 0) {
        ctx.fillStyle = 'rgba(255,255,255,' + clamp(g.hitT * 0.5, 0, 0.06).toFixed(3) + ')';  /* v110: 게이트 피격 백색 섬광 추가 완화 */
        ctx.fillRect(A.x, topY, w, hgt);
      }
    }

    /* v101: 식 배지는 drawGateBadgesOverlay 한 곳에서만 그린다 — 중복 배지 겹침 제거 */
    }
    ctx.restore();
  }

  /* 게이트 질감 — 좋은 문은 반짝이는 청록 크리스탈, 나쁜 문은 붉은 위험 장벽 */
  function drawGateSkin(L, A, B, topY, hgt, rgb, good, emph, t) {
    var w = B.x - A.x;
    if (w < 8 || hgt < 8) return;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y);
    ctx.lineTo(B.x, topY); ctx.lineTo(A.x, topY);
    ctx.closePath();
    ctx.clip();
    if (good) {
      /* G(성능): 아래 그라데이션들은 emph(1 또는 0.9)에만 의존하므로 단위 좌표
         그라데이션을 캐시하고 translate/scale로 패널에 맞춰 칠한다. */
      var ugS = drawGateSkin._ug || (drawGateSkin._ug = {});
      /* 짙은 청록 유리 바탕 — 밝은 배경 위에서도 벽이 또렷하게 */
      var bg0 = ugS['bg0|' + emph];
      if (!bg0) {
        bg0 = ctx.createLinearGradient(0, 0, 0, 1);
        /* 3차 A: 청록 유리 바탕 .30/.22/.18→.17/.13/.10 — 붉은 쪽(.14/.07/.03)보다
           여전히 진해 정체성은 남기되, 뒤쪽 무리가 녹아 사라지지 않게 한다 */
        bg0.addColorStop(0, 'rgba(6,70,68,' + (0.17 * emph).toFixed(3) + ')');
        bg0.addColorStop(0.55, 'rgba(4,52,56,' + (0.13 * emph).toFixed(3) + ')');
        bg0.addColorStop(1, 'rgba(3,38,44,' + (0.10 * emph).toFixed(3) + ')');
        ugS['bg0|' + emph] = bg0;
      }
      ctx.save(); ctx.translate(0, topY); ctx.scale(1, hgt);
      ctx.fillStyle = bg0;
      ctx.fillRect(A.x, 0, w, 1);
      ctx.restore();
      /* 크리스탈 패싯 */
      var cgU = ugS['facet|' + emph];
      if (!cgU) {
        /* 원본 그라데이션 방향 (fx-w*0.1, topY)→(fx+w*0.12, A.y) 를 단위화 */
        cgU = ctx.createLinearGradient(0, 0, 0.22, 1);
        cgU.addColorStop(0, 'rgba(240,255,255,' + (0.20 * emph).toFixed(3) + ')');  /* v110: 패싯 백색 완화 */
        cgU.addColorStop(0.5, 'rgba(120,245,230,' + (0.20 * emph).toFixed(3) + ')');
        cgU.addColorStop(1, 'rgba(90,200,220,.03)');
        ugS['facet|' + emph] = cgU;
      }
      for (var i = 0; i < 5; i++) {
        var fx = A.x + (w * (i + 0.5)) / 5 + Math.sin(t * 1.3 + i) * 3;
        ctx.save();
        ctx.translate(fx - w * 0.1, topY); ctx.scale(w, hgt);
        ctx.fillStyle = cgU;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0.10, 0.34);
        ctx.lineTo(0.16, 1);
        ctx.lineTo(0.23, 0);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      /* 크리스탈 세로 결 — 벽이 서 있는 것을 또렷하게 */
      var lgU = ugS['lg2|' + emph];
      if (!lgU) {
        lgU = ctx.createLinearGradient(0, 0, 0, 1);
        lgU.addColorStop(0, 'rgba(225,255,252,' + (0.26 * emph).toFixed(3) + ')');  /* v110 */
        lgU.addColorStop(0.55, 'rgba(150,250,240,' + (0.20 * emph).toFixed(3) + ')');
        lgU.addColorStop(1, 'rgba(120,240,230,.05)');
        ugS['lg2|' + emph] = lgU;
      }
      for (var s2 = 0; s2 < 4; s2++) {
        var sx2 = A.x + w * (0.15 + s2 * 0.235);
        ctx.save(); ctx.translate(0, topY); ctx.scale(1, hgt);
        ctx.fillStyle = lgU;
        ctx.fillRect(sx2, 0, Math.max(1.6, w * 0.013), 1);
        ctx.restore();
      }
      /* 큰 결정면 두 조각 */
      for (var s3 = 0; s3 < 2; s3++) {
        var bx3 = A.x + w * (0.2 + s3 * 0.52);
        var cy3 = topY + hgt * (0.18 + s3 * 0.4);
        ctx.beginPath();
        ctx.moveTo(bx3, cy3);
        ctx.lineTo(bx3 + w * 0.12, cy3 + hgt * 0.10);
        ctx.lineTo(bx3 + w * 0.05, cy3 + hgt * 0.26);
        ctx.closePath();
        ctx.fillStyle = 'rgba(215,255,252,' + (0.16 * emph).toFixed(3) + ')';
        ctx.fill();
        ctx.strokeStyle = 'rgba(240,255,255,' + (0.55 * emph).toFixed(3) + ')';
        ctx.lineWidth = Math.max(1, w * 0.008);
        ctx.stroke();
      }
      /* 반짝임 */
      for (var s = 0; s < 6; s++) {
        var sx = A.x + w * ((s * 0.173 + 0.08) % 1);
        var sy = topY + hgt * ((s * 0.31 + 0.12) % 1);
        var tw = 0.5 + 0.5 * Math.sin(t * 4 + s * 2.1);
        glowOrb(sx, sy, Math.max(2.5, w * 0.028) * (0.6 + tw), '220,255,255', 0.4 * tw * emph);
      }
    } else if (good === false) {
      /* 위험 바탕 + 빗금 */
      /* G(성능): 단위 그라데이션 캐시 (G6 좋은 게이트 쪽과 같은 방식) */
      var ugS = drawGateSkin._ug || (drawGateSkin._ug = {});
      var dg0 = ugS['dg0|' + emph];
      if (!dg0) {
        dg0 = ctx.createLinearGradient(0, 0, 0, 1);
        dg0.addColorStop(0, 'rgba(120,8,26,' + (0.11 * emph).toFixed(3) + ')');  /* 5차 A: 붉은 바탕 .14/.07/.03→.11/.055/.02 */
        dg0.addColorStop(0.55, 'rgba(90,5,20,' + (0.055 * emph).toFixed(3) + ')');
        dg0.addColorStop(1, 'rgba(60,2,14,' + (0.02 * emph).toFixed(3) + ')');  /* v109: 하부로 갈수록 옅게 */
        ugS['dg0|' + emph] = dg0;
      }
      ctx.save(); ctx.translate(0, topY); ctx.scale(1, hgt);
      ctx.fillStyle = dg0;
      ctx.fillRect(A.x, 0, w, 1);
      ctx.restore();
      var step = Math.max(6, w * 0.12);
      ctx.strokeStyle = 'rgba(255,168,176,' + (0.15 * emph).toFixed(3) + ')';  /* v109→5차 A: 빗금 .22→.15 — 밝은 분홍 사선이 먼 적 뒤에서 형태를 끊지 않게(무늬 자체는 유지) */
      ctx.lineWidth = Math.max(1.5, w * 0.024);  /* v109→5차 A: 빗금 굵기 .032w→.024w (면적 점유 약 27%→20%) */
      ctx.beginPath();
      for (var xo = -hgt; xo < w + hgt; xo += step) {
        ctx.moveTo(A.x + xo, A.y);
        ctx.lineTo(A.x + xo + hgt * 0.55, topY);
      }
      ctx.stroke();
      /* 어두운 받침 */
      var ugS = drawGateSkin._ug || (drawGateSkin._ug = {});
      var dg = ugS['dg|' + emph];
      if (!dg) {
        dg = ctx.createLinearGradient(0, 0, 0, 1);
        dg.addColorStop(0, 'rgba(30,0,8,' + (0.07 * emph).toFixed(3) + ')');  /* v108 */
        dg.addColorStop(1, 'rgba(12,0,5,.012)');  /* v109 */
        ugS['dg|' + emph] = dg;
      }
      ctx.save(); ctx.translate(0, topY); ctx.scale(1, hgt);
      ctx.fillStyle = dg;
      ctx.fillRect(A.x, 0, w, 1);
      ctx.restore();
    }
    /* 안쪽 액자 — 벽의 윤곽을 한 번 더 */
    ctx.strokeStyle = good === null
      ? 'rgba(' + rgb + ',' + (0.58 * emph).toFixed(3) + ')'
      : good === true
      ? 'rgba(225,255,252,' + (0.62 * emph).toFixed(3) + ')'
      : 'rgba(255,190,198,' + (0.55 * emph).toFixed(3) + ')';
    ctx.lineWidth = Math.max(1.2, w * 0.010);
    rr(ctx, A.x + 2.5, topY + 2.5, w - 5, hgt - 5, Math.max(2, w * 0.02));
    ctx.stroke();
    ctx.restore();
    /* 가시 실루엣 — 위/아래 가장자리 */
    if (good === false && w > 20) {
      var spike = Math.max(4, w * 0.055);
      var cnt = Math.max(4, Math.round(w / (spike * 1.7)));
      for (var k = 0; k < cnt; k++) {
        var bx = A.x + (w * (k + 0.5)) / cnt;
        ctx.beginPath();
        ctx.moveTo(bx - spike * 0.5, topY);
        ctx.lineTo(bx, topY + spike * (0.7 + 0.3 * Math.sin(t * 3 + k)));
        ctx.lineTo(bx + spike * 0.5, topY);
        ctx.closePath();
        ctx.fillStyle = 'rgba(255,96,116,' + (0.85 * emph).toFixed(3) + ')';
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(bx - spike * 0.5, A.y);
        ctx.lineTo(bx, A.y - spike * (0.7 + 0.3 * Math.cos(t * 3 + k)));
        ctx.lineTo(bx + spike * 0.5, A.y);
        ctx.closePath();
        ctx.fillStyle = 'rgba(150,14,32,' + (0.8 * emph).toFixed(3) + ')';
        ctx.fill();
      }
    }
  }

  /* 게이트 식 — 상단 헤더 바 바로 위. 레인 폭 안에서만 그리고, 읽을 수 없는
     거리에서는 생략한다(그때는 하단 레인 버튼이 같은 식을 크게 보여 준다).
     위치 계산(gateHeaderRect)과 그리기를 분리해 검수에서 겹침을 수치로 확인한다. */
  /* C(10x-2 배지): 등폭 폰트는 공백·괄호까지 숫자 폭(0.6em)을 먹어 긴 식이
     원거리에서 12~15px로 눌렸다. 비례 산세리프 900은 같은 식이 약 20% 좁아
     (괄호 0.36em·공백 0.26em) 그 폭을 글자 크기로 되돌릴 수 있고, 작은
     크기에서 획도 등폭보다 굵게 읽힌다. 양쪽 배지가 같은 폰트·같은 크기를
     쓰므로 유리한 쪽만 먼저 읽히는 일은 없다. */
  function formulaFont(v) { return '900 ' + v.toFixed(1) + 'px "Pretendard","Noto Sans KR",system-ui,sans-serif'; }
  var FORMULA_EXP_K = 0.74;  /* C(10x-2 배지): 지수 0.66→0.74 — (−2)²의 2가 원거리에서 먼저 뭉개지던 지점 */

  /* 식 문자열을 런으로 나눈다 — ²·³ 은 작게 올려 그려 (−2)² 와 (−2²) 를 구분하고,
     B(심층2) 연산자·괄호 묶음을 따로 표시해 빠르게 훑어도 식 구조가 읽히게 한다.
     연산자는 전부 같은 호박색(부호 방향으로 유리/불리를 암시하지 않음),
     괄호·절댓값 묶음은 하단 버튼 .grp와 같은 옅은 파랑 배경을 깐다. */
  function formulaRuns(txt) {
    var runs = [], depth = 0, absOpen = false;
    function push(t, exp, cls, grp) {
      var last = runs[runs.length - 1];
      if (last && last.exp === exp && last.cls === cls && last.grp === grp) last.t += t;
      else runs.push({ t: t, exp: exp, cls: cls, grp: grp });
    }
    for (var i = 0; i < txt.length; i++) {
      var c = txt.charAt(i);
      if (c === '²' || c === '³') { push(c === '²' ? '2' : '3', true, 'num', depth > 0 || absOpen); continue; }
      if (c === '(') depth++;
      if (c === '|') absOpen = !absOpen;
      var grp = depth > 0 || absOpen || c === '|';
      var cls = (c === '+' || c === '−' || c === '-' || c === '×' || c === '÷' || c === '=') ? 'op'
        : ((c === '(' || c === ')' || c === '|') ? 'par' : 'num');
      push(c, false, cls, grp);
      if (c === ')') depth = Math.max(0, depth - 1);
    }
    return runs;
  }

  /* 분대가 화면에서 차지하는 맨 윗변 — 게이트 식 표지판이 머리 뒤로 숨지 않게 */
  function squadScreenTop() {
    var vis = squadVisual(S.squad);
    var fit = squadFit(vis);
    var base = proj(0, 0, G.zSquad);
    var units = squadLayout(vis, base.x, base.y, rowScreenXs());
    var t = 1e9;
    for (var i = 0; i < units.length; i++) t = Math.min(t, units[i].y - units[i].h);
    return t > 1e8 ? base.y - fit.h : t;
  }

  /* C2(성능): 식 폭 측정 캐시 — gateHeaderRect가 프레임마다 양쪽 식을
     각각 2~3회(긴 쪽 비교 + 자기 폭) 재고, drawFormula가 배지마다
     (선택 시 글로우 포함 최대 5회) 런별로 다시 쟀다. 측정 결과는
     formulaFont가 만드는 폰트 문자열(크기 소수 1자리)로만 정해지므로
     txt+본문/위첨자 크기(각 소수 1자리)를 키로 쓰면 값은 완전히 같다.
     fs가 게이트 접근에 따라 연속으로 변해도 키는 0.1px 단위라 재사용되고,
     상한(256)을 넘으면 통째로 비워 다음 프레임에 필요한 것만 다시 잰다.
     캐시된 runs/ws는 읽기 전용으로만 쓴다. */
  var formulaCache = {};
  /* C(10x r5·성능): 배지·라벨 폭 측정 캐시 — 폰트 문자열+텍스트가 같으면
     measureText 결과도 같다. 종전에는 분대 배지 3회, 게이트 캡션 양쪽,
     방벽·캡슐·함정·아이템 라벨, 떠오르는 숫자까지 프레임마다 다시 쟀다.
     호출부는 종전대로 ctx.font를 먼저 설정한다(그리기 폰트 유지) */
  var textWCache = {};
  function measureW(txt) {
    var key = ctx.font + '|' + txt;
    var w = textWCache[key];
    if (w === undefined) {
      if (Object.keys(textWCache).length > 256) textWCache = {};
      w = ctx.measureText(txt).width;
      textWCache[key] = w;
    }
    return w;
  }
  function formulaMeasure(txt, fs) {
    var key = txt + '|' + fs.toFixed(1) + '|' + (fs * FORMULA_EXP_K).toFixed(1);
    var hit = formulaCache[key];
    if (hit) return hit;
    if (Object.keys(formulaCache).length > 256) formulaCache = {};
    var runs = formulaRuns(txt), ws = [], total = 0;
    for (var i = 0; i < runs.length; i++) {
      ctx.font = formulaFont(runs[i].exp ? fs * FORMULA_EXP_K : fs);
      ws.push(ctx.measureText(runs[i].t).width);
      total += ws[i];
    }
    hit = { runs: runs, ws: ws, total: total };
    formulaCache[key] = hit;
    return hit;
  }

  function formulaWidth(txt, fs) {
    return formulaMeasure(txt, fs).total;
  }

  function drawFormula(txt, cx, baseY, fs, color, plain) {
    var fm = formulaMeasure(txt, fs), runs = fm.runs, ws = fm.ws, total = fm.total, i;
    var x = cx - total / 2, xs = [];
    for (i = 0; i < runs.length; i++) { xs.push(x); x += ws[i]; }
    if (!plain) {
      /* 괄호 묶음 배경 — 연속된 grp 런을 한 덩이로 깐다 */
      ctx.fillStyle = 'rgba(140,200,255,.30)';  /* C(10x-2 배지): 원거리에서 괄호 묶음 경계가 먼저 보이게 */
      for (i = 0; i < runs.length; i++) {
        if (!runs[i].grp) continue;
        var gx = xs[i], gw = ws[i];
        while (i + 1 < runs.length && runs[i + 1].grp) { i++; gw += ws[i]; }
        rr(ctx, gx - 1.5, baseY - fs * 0.94, gw + 3, fs * 1.20, fs * 0.20); ctx.fill();  /* 커진 지수까지 배경 안에 */
      }
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    for (i = 0; i < runs.length; i++) {
      ctx.font = formulaFont(runs[i].exp ? fs * FORMULA_EXP_K : fs);
      ctx.fillStyle = plain ? color
        : (runs[i].cls === 'op' ? '#ffd166' : (runs[i].cls === 'par' ? '#9fd8ff' : color));
      ctx.fillText(runs[i].t, xs[i], runs[i].exp ? baseY - fs * 0.42 : baseY);
    }
    return total;
  }

  function gateHeaderRect(side) {
    if (!S || !S.round || !S.gates || S.phase !== 'gate') return { shown: false, side: side };
    if (!S.gates[side] || S.gates[side].gone) return { shown: false, side: side, gone: true };  /* F */
    var L = gateSpan(side, S.gateZ);
    var txt = gateLabelOf(side, S.squad);
    var bonus = gateBonusOf(side);
    /* v103: 양쪽 같은 글자 크기 — 긴 쪽 식 기준으로 통일, 최소 크기 보장해 원거리에서도 둘 다 표시.
       선택 강조는 크기가 아니라 테두리·글로우로만 한다. */
    var otherTxt = gateLabelOf(1 - side, S.squad);
    /* B(심층2): 배지 폭 상한을 게이트 폭 비례(max 96px)에서 자기 절반
       화면(avail)으로 넓힌다. 종전에는 긴 식(예: 12 − 3×(−2))이 원거리에서
       13px로 줄거나 fits=false로 통째로 사라졌다가 가까워지면 갑자기
       나타났는데, 절반 화면 안에서는 옆 배지와 겹치지 않으므로 그럴
       이유가 없다. 짧은 식 배지 폭은 종전과 같다(need 기준). */
    var avail = side === 0 ? (G.cx - 4) - 4 : (W - 4) - (G.cx + 4);
    /* B(심층2): 보너스 슬롯 상시 예약(bmax>0) — 칩 등장 시 배지 폭·식
       위치가 튀지 않고, 반대쪽에 초록 '+0'이 뜨던 오독도 사라진다.
       소멸 중에도 슬롯을 유지해 확정 순간 선택 쪽 배지가 줄지 않는다. */
    var bmax = Math.max((S.gates[side] && S.gates[side].bmax) || 0,
      (S.gates[1 - side] && S.gates[1 - side].bmax) || 0);
    var caption = gateCaptionOf(side), otherCaption = gateCaptionOf(1 - side);
    function measure(f) {
      /* C(10x-2 배지): 캡션 하한 11→12.5px·굵기 900 — 배율 라운드의
         '증가량' 숫자가 식보다 한참 늦게 읽히던 것을 앞당긴다(양쪽 동일) */
      var capFs = clamp(f * 0.52, Math.min(12.5, avail * 0.085), 15.5);  /* 좁은 화면에서는 하한을 낮춰 배지가 통째로 사라지지 않게 */
      var capW = 0, capWLong = 0;
      if (caption || otherCaption) {
        ctx.font = '900 ' + capFs.toFixed(1) + 'px "Pretendard","Noto Sans KR",system-ui,sans-serif';
        capW = caption ? measureW(caption) : 0;
        capWLong = Math.max(capW, otherCaption ? measureW(otherCaption) : 0);
      }
      var twL = Math.max(formulaWidth(txt, f), formulaWidth(otherTxt, f));
      /* C(10x-2 배지): 보너스 칩 1.6f→1.30f, 좌우 여백 1.5f→0.95f.
         '+2' 글자는 0.9f면 들어가고 핍도 1.30f 안에 들어간다. 아낀
         0.85f가 그대로 식 글자 크기로 돌아간다(폭 상한에 걸리는 긴 식에서
         특히 크다). 칩 예약 자체는 유지해 등장 시 식이 밀리지 않는다. */
      var chip = bmax > 0 ? f * 1.30 : 0;
      return {
        fs: f, twLong: twL, chipW: chip, capFs: capFs, capW: capW,
        pw: Math.max(twL + chip + f * 0.95, capWLong + f * 0.8)
      };
    }
    /* C(10x-2 배지): 목표 크기 0.34·하한15 → 0.46·하한20. 스폰(z2600)에서
       짧은 식이 15→20px로 시작해 '읽히는 시점'이 접근 초반으로 앞당겨지고,
       긴 식은 위 폰트·여백 절약분만큼 폭 상한이 풀려 함께 커진다.
       긴 쪽 식(twL) 기준 통일은 그대로라 양쪽 크기는 항상 같다. */
    var m = measure(clamp(L.w * 0.46, 20, 34));
    if (m.pw > avail) m = measure(Math.max(12, m.fs * avail / m.pw));
    var fs = m.fs, chipW = m.chipW;
    var tw = formulaWidth(txt, fs);
    var capH = (caption || otherCaption) ? m.capFs * 1.55 : 0;  /* C(10x-2 배지): 한쪽만 캡션이 있어도 행 높이는 양쪽 동일 */
    /* C(10x-2 배지): 식 행 2.08f→1.78f — 글자가 커진 만큼 배지가 하늘을
       더 덮지 않게. 기준선(행 중앙+0.34f) 위 여백 약 0.5f, 아래 약
       0.34f로 지수·괄호가 잘리지 않는다. */
    var ph = Math.max(16, fs * 1.78) + capH;
    var pw = Math.min(avail, m.pw);
    var hdrCx = side === 0 ? Math.min(L.cx, G.cx - 4 - pw / 2) : Math.max(L.cx, G.cx + 4 + pw / 2);
    hdrCx = clamp(hdrCx, 4 + pw / 2, W - 4 - pw / 2);
    var barH = Math.max(3, (L.a.y - L.topY) * 0.05);
    /* v102: 두 배지 모두 자기 게이트 상단에 붙고 같은 높이에 선다 — 고립·세로 겹침 방지 */
    var y0 = clamp(L.topY - barH * 0.62 - ph, 2, H * 0.40);  /* v104: 배지는 화면 40% 위 띠에 고정 — 팝업(72% 아래)과 분리 */
    var fits = tw + chipW + fs * 0.85 <= pw + 0.5 && m.capW + fs * 0.7 <= pw + 0.5;
    return {
      shown: fits, side: side, txt: txt, fs: fs, cx: hdrCx, tw: tw, chipW: chipW,
      x0: hdrCx - pw / 2, y0: y0, x1: hdrCx + pw / 2, y1: y0 + ph, barH: barH,
      bonus: bonus, bmax: bmax, caption: caption, capFs: m.capFs, capH: capH,
      broken: !!S.gates[side].broken,
      alpha: gateVanishAlpha(S.gates[side]), vanishK: gateVanishK(S.gates[side])  /* F */
    };
  }

  function drawGateHeader(R, rgb, chosen, better, emph, hgt) {
    if (!R || !R.shown) return;
    var fs = R.fs, pw = R.x1 - R.x0, ph = R.y1 - R.y0;
    var pumped = R.bonus > 0;
    ctx.save();
    if (R.alpha !== undefined && R.alpha < 1) ctx.globalAlpha *= R.alpha;  /* F: 배지도 본체와 함께 소멸 */
    if (R.vanishK > 0 && !R.broken) {
      var vcy = (R.y0 + R.y1) / 2;
      ctx.translate(R.cx, vcy);
      ctx.scale(1 - 0.18 * R.vanishK, 1 - 0.18 * R.vanishK);
      ctx.translate(-R.cx, -vcy);
    }
    /* 상단 빔에 얹힌 표지판 — 두 개의 짧은 지지대로 빔과 붙인다 */
    ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.55 * emph).toFixed(3) + ')';
    ctx.lineWidth = Math.max(1, ph * 0.09);
    ctx.beginPath();
    var strut = Math.max(1.5, R.barH * 0.7);
    ctx.moveTo(R.x0 + ph * 0.42, R.y1); ctx.lineTo(R.x0 + ph * 0.42, R.y1 + strut);
    ctx.moveTo(R.x1 - ph * 0.42, R.y1); ctx.lineTo(R.x1 - ph * 0.42, R.y1 + strut);
    ctx.stroke();

    ctx.fillStyle = chosen ? 'rgba(5,11,20,.95)' : 'rgba(5,11,20,.91)';  /* C(10x-2 배지): 비선택 쪽도 어둡게 — 밝은 게이트 워시 위에서 흰 글자가 씻기던 것 방지(양쪽 같은 규칙) */
    rr(ctx, R.x0, R.y0, pw, ph, ph * 0.24); ctx.fill();
    var rise = (S.gates[R.side] && S.gates[R.side].riseT) || 0;
    ctx.strokeStyle = pumped ? 'rgba(168,255,206,' + (chosen ? 0.98 : 0.80) + ')' : 'rgba(' + rgb + ',' + (chosen ? 0.95 : 0.72) + ')';
    ctx.lineWidth = (chosen ? 2.8 : (pumped ? 1.8 : 1.4)) + rise * 3;  /* v103: 선택 강조는 굵은 테두리 / C(10x-2 배지): 비선택 테두리도 원거리에서 배지 경계가 읽히게 */
    ctx.stroke();
    if (chosen) {  /* v103: 바깥 글로우 링 */
      ctx.strokeStyle = 'rgba(' + rgb + ',.45)';
      ctx.lineWidth = 4.5;
      rr(ctx, R.x0 - 3, R.y0 - 3, pw + 6, ph + 6, ph * 0.3); ctx.stroke();
    }
    /* v113: 상단 얇은 색선 제거 — 아래 게이트 HP 알약 바와 체력 표시 두 개로 읽혔다.
       색 구분은 카드 테두리(증원 시 초록)가 그대로 맡고, 체력 표시는 HP 바 하나로 통일. */

    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var capH = R.capH || 0, rowH = ph - capH;  /* B(심층2): 식 행 + 캡션 행 분리 */
    var labelCx = R.cx - (R.chipW ? R.chipW * 0.42 : 0);  /* C(10x-2 배지): 좁아진 칩과 식 사이 간격·왼쪽 여백 균형 */
    if (chosen) {
      /* G(성능): shadowBlur 제거 — 게이트 색 언더드로 4방향으로 글로우를 근사한다.
         ※ 장벽 라벨 영역 안의 성능 목적 최소 변경: 문구·위치·크기·색은 무변경,
         블러 패스만 없앤다. */
      var gaH = ctx.globalAlpha;
      var offH = Math.max(1, fs * 0.06);
      var baseYH = R.y0 + rowH * 0.50 + fs * 0.34;
      ctx.globalAlpha = gaH * 0.30;
      drawFormula(R.txt, labelCx - offH, baseYH, fs, 'rgba(' + rgb + ',.95)', true);
      drawFormula(R.txt, labelCx + offH, baseYH, fs, 'rgba(' + rgb + ',.95)', true);
      drawFormula(R.txt, labelCx, baseYH - offH, fs, 'rgba(' + rgb + ',.95)', true);
      drawFormula(R.txt, labelCx, baseYH + offH, fs, 'rgba(' + rgb + ',.95)', true);
      ctx.globalAlpha = gaH;
    }
    drawFormula(R.txt, labelCx, R.y0 + rowH * 0.50 + fs * 0.34, fs, '#ffffff');  /* v113: 액센트 선 없이 카드 정중앙 */
    if (R.caption) {
      /* B(심층2): 증가량 캡션 — 식 아래 같은 자리·같은 색으로 양쪽 병렬 표시 */
      ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(R.x0 + pw * 0.08, R.y0 + rowH); ctx.lineTo(R.x1 - pw * 0.08, R.y0 + rowH); ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '900 ' + (R.capFs || 12.5).toFixed(1) + 'px "Pretendard","Noto Sans KR",system-ui,sans-serif';
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(R.caption, R.cx, R.y0 + rowH + capH * 0.54);
    }
    /* 사격 증원 칩 — 식 모양을 건드리지 않고 옆에 '+n' 만 붙인다 */
    if (R.chipW) {
      var chH = rowH * 0.72, chX = R.x1 - R.chipW - rowH * 0.12, chY = R.y0 + (rowH - chH) / 2;  /* C(10x-2 배지): 좁아진 칩(1.30f) 대신 높이를 키워 숫자를 키운다 */
      /* B(심층2): 보너스 0이면 흐린 점선 고스트 슬롯, 획득하면 초록으로
         채워진다. 아래 핍(bmax칸)이 상한까지 몇 칸 남았는지 보여 줘
         '더 쏘면 계속 오르는지'를 식과 분리해 읽을 수 있다. */
      if (R.bonus > 0) {
        ctx.fillStyle = 'rgba(122,240,190,.92)';
        rr(ctx, chX, chY, R.chipW, chH, chH * 0.34); ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(255,255,255,.06)';
        rr(ctx, chX, chY, R.chipW, chH, chH * 0.34); ctx.fill();
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = 'rgba(168,255,206,.62)'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.restore();
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '800 ' + Math.max(7, fs * 0.30).toFixed(1) + 'px "Pretendard","Noto Sans KR",system-ui,sans-serif';
      ctx.fillStyle = R.bonus > 0 ? 'rgba(4,40,30,.72)' : 'rgba(200,238,222,.62)';
      ctx.fillText('보너스', chX + R.chipW / 2, chY + chH * 0.24);  /* D(10x-2): +N이 식 일부로 읽히지 않게 */
      ctx.font = formulaFont(fs * 0.62);
      ctx.fillStyle = R.bonus > 0 ? '#04281e' : 'rgba(200,238,222,.82)';
      ctx.fillText('+' + R.bonus, chX + R.chipW / 2, chY + chH * 0.58);
      var pipN = Math.max(1, R.bmax || 1), pipW = Math.min(10, (R.chipW * 0.72) / pipN - 2);
      var pipX = chX + (R.chipW - (pipW * pipN + 2 * (pipN - 1))) / 2;
      for (var pi2 = 0; pi2 < pipN; pi2++) {
        ctx.fillStyle = pi2 < R.bonus ? 'rgba(4,40,30,.85)' : (R.bonus > 0 ? 'rgba(4,40,30,.28)' : 'rgba(168,255,206,.30)');
        rr(ctx, pipX + pi2 * (pipW + 2), chY + chH - Math.max(4, chH * 0.16), pipW, 3, 1.5); ctx.fill();
      }
    }

    if (R.broken) {  /* v103: 깨진 쪽 체크 표시 */
      var ckR = ph * 0.30, ckX = R.x1 - ckR * 0.4, ckY = R.y0 + ckR * 0.4;
      ctx.fillStyle = 'rgba(122,240,190,.95)';
      ctx.beginPath(); ctx.arc(ckX, ckY, ckR, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = '#04281e'; ctx.lineWidth = Math.max(1.6, ckR * 0.34); ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ckX - ckR * 0.5, ckY + ckR * 0.02);
      ctx.lineTo(ckX - ckR * 0.14, ckY + ckR * 0.42);
      ctx.lineTo(ckX + ckR * 0.55, ckY - ckR * 0.42);
      ctx.stroke();
    }
    if (S.answered && better) {
      ctx.strokeStyle = 'rgba(150,240,180,.95)';
      ctx.lineWidth = 2.2;
      rr(ctx, R.x0 - 1.5, R.y0 - 1.5, pw + 3, ph + 3, ph * 0.36); ctx.stroke();
    }
    if (R.vanishK > 0 && !R.broken) {
      /* B(심층2): 소멸 스탬프 — 페이드만으로는 0.42초 동안 반대쪽 식이
         여전히 선택 가능한 것처럼 읽혔다. X 표시와 '소멸' 알약을 즉시
         얹어 확정 상태를 배지 자체에서 읽게 한다(하단 버튼과 동일 문구). */
      var vkA = Math.min(1, R.vanishK * 2.5);
      ctx.save();
      ctx.globalAlpha *= vkA;
      ctx.strokeStyle = 'rgba(255,255,255,.92)';
      ctx.lineWidth = Math.max(2, fs * 0.11); ctx.lineCap = 'round';
      var ix = Math.min(pw, ph) * 0.16;
      ctx.beginPath();
      ctx.moveTo(R.x0 + ix, R.y0 + ix); ctx.lineTo(R.x1 - ix, R.y1 - ix);
      ctx.moveTo(R.x1 - ix, R.y0 + ix); ctx.lineTo(R.x0 + ix, R.y1 - ix);
      ctx.stroke();
      var stFs = clamp(fs * 0.56, 12, 18);  /* C(10x-2 배지): 확정 스탬프도 같은 거리에서 읽히게 */
      ctx.font = '900 ' + stFs.toFixed(1) + 'px "Pretendard","Noto Sans KR",system-ui,sans-serif';
      var stW = measureW('소멸') + stFs * 1.1, stH = stFs * 1.5;
      ctx.fillStyle = 'rgba(5,11,20,.94)';
      rr(ctx, R.cx - stW / 2, (R.y0 + R.y1) / 2 - stH / 2, stW, stH, stH * 0.4); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('소멸', R.cx, (R.y0 + R.y1) / 2 + 0.5);
      ctx.restore();
    }
    ctx.restore();
  }

  /* ─────────────── 외계 크리처 ─────────────── */
  function glowOrb(x, y, r, rgb, a) {
    if (r <= 0.2 || a <= 0) return;
    /* G(성능): 색상별 방사 스프라이트(128px)를 한 번만 구워 재사용한다.
       기존 그라데이션은 중심 알파 a → 가장자리 0의 선형 감쇠라, 알파 1로
       구운 스프라이트에 globalAlpha=a를 곱하면 수학적으로 동일하다.
       호출부의 globalAlpha·합성 모드('lighter' 등)는 그대로 유지된다. */
    var cache = glowOrb._c || (glowOrb._c = {});
    var cv = cache[rgb];
    if (cv === undefined && typeof document !== 'undefined') {
      try {
        cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
        var gc = cv.getContext('2d');
        var gg = gc.createRadialGradient(64, 64, 0, 64, 64, 64);
        gg.addColorStop(0, 'rgba(' + rgb + ',1)');
        gg.addColorStop(1, 'rgba(' + rgb + ',0)');
        gc.fillStyle = gg; gc.fillRect(0, 0, 128, 128);
      } catch (e) { cv = null; }
      cache[rgb] = cv;
    }
    if (cv) {
      /* F(성능): 바꾸는 상태가 globalAlpha뿐이라 save/restore 스택 대신 값만
         저장·복원한다(탄 96+병사 28+머즐 60회/프레임). 합성 모드는 건드리지
         않으므로 호출부의 'lighter' 등은 기존과 똑같이 유지된다 */
      var ga = ctx.globalAlpha;
      ctx.globalAlpha = ga * clamp(a, 0, 1);
      ctx.drawImage(cv, x - r, y - r, r * 2, r * 2);
      ctx.globalAlpha = ga;
      return;
    }
    /* 캔버스 생성 불가 환경 폴백 — 기존 경로 그대로 */
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + rgb + ',' + clamp(a, 0, 1).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
  }

  var ENEMY_ART = { kid: 'alien', big: 'brute', shield: 'guard', drone: 'drone' };

  function drawAlien(z, t) {
    var p = proj(z.x, z.hgt || 0, z.z);
    var s = p.s;
    var art = global.Unit2Art;
    if (!art) return;
    var pack = art.get();
    var isD = z.type === 'drone';
    var img = pack[ENEMY_ART[z.type] || 'alien'] || pack.alien;
    if (!img || !img.ok) return;

    /* A영역: 먼 무리 개체 분리 — 깊이를 0(가까움)~1(지평선)으로 연속화해
       기존 z>1150 절벽식 축소·페이드를 없애고, 아래 모든 원거리 처리를
       이 한 값으로 단계적으로 섞는다 (가까워질수록 원래 모습으로 복귀). */
    var depthK = clamp((z.z - 900) / 1150, 0, 1);
    /* 4차 D: 전경 근접도(z 860→470)를 앞으로 당겨 아래 크기·톤·윤곽 처리가
       모두 같은 값으로 연속 전환되게 한다. 기존에는 전경에서 톤 틴트·키
       변주가 꺼지고 림까지 좁아져, 가장 크게 겹치는 구간에서 오히려
       개체 구분 단서가 사라졌다. */
    var nearK = clamp((860 - z.z) / 390, 0, 1);

    /* 개체별 명암 톤 — 스폰 격자(열·행) 기준 체커보드라 이웃끼리 항상
       다른 톤이 되고, 한 번 정하면 접근 중에도 바뀌지 않아 깜빡임이 없다.
       ph는 매 프레임 증가하므로 해시에 쓰지 않는다. */
    if (z._aTone === undefined) {
      /* 열 간격(road의 약 .36배)·행 간격(300)으로 나눠 실제 격자 인덱스를
         복원한다 — 이웃 열·행과 톤이 정확히 1씩 어긋난다 */
      /* +2 오프셋으로 열 중심이 구간 한가운데 오게 해 행 엇갈림(±.1열)에
         인덱스가 뒤집히지 않는다 — 가로·세로 이웃 모두 톤이 1씩 어긋난다 */
      var toneCol = Math.floor((z.homeX !== undefined ? z.homeX : z.x) /
        Math.max(24, (G.road || 120) * 0.36) + 2);
      var toneRow = Math.round(z.z / 390);
      /* B(10x-r3): 폴백도 비트 방식 — 가로·세로 이웃 모두 명암이 갈린다 */
      z._aTone = (((toneCol % 2) + 2) % 2) + 2 * (((toneRow % 2) + 2) % 2);
    }
    var tone = z._aTone;
    /* 톤마다 키도 조금씩 달라 먼 행의 머리 높이가 한 줄로 뭉개지지 않는다 */
    /* B(10x-r3): 톤 순서 재배열(어둠·밝음·밝음·어둠)에 맞춘 키 — 가로·세로
       이웃 키 차이가 0.07~0.11로 벌어져 먼 행 머리 높이가 한 줄로 안 뭉친다 */
    var toneH = [0.94, 1.05, 1.03, 0.96][tone];

    var hBase = alienBaseH(z.type);
    var hPx = hBase * s * 1.18 * (1 - 0.10 * depthK) *  /* 3차 A: 원거리 높이 축소 완화(.17→.10) — 먼 행 머리 높이가 읽히게 */
      (1 + (toneH - 1) * Math.max(depthK, nearK * 0.85));  /* 4차 D: 전경에서도 톤별 키 차이 유지 — 겹친 행의 머리 높이가 한 줄로 뭉개지지 않게 */
    if (hPx < 5) return;
    /* A영역 추가: 전경 크기 소프트 캡 — 카메라에 붙은 괴물(z→470, 제거 지점)이
       화면을 가리던 것을 막는다. 상한은 높이 23%·폭 25% 중 작은 쪽으로
       잡고 초과분은 8%만 반영한다. 기존 폭 38%·초과 30% 반영은 원본이
       상한을 크게 넘는 큰 적(비율 1.172)·드론(1.675)에서 실제 폭이
       모바일 기준 45~49%까지 새어 나갔다. 판정 폭·접촉 거리 등 규칙
       수치는 그대로다. */
    var aspect = img.w / img.h;
    var capH = Math.min(H * 0.23, W * 0.25 / Math.max(0.2, aspect));
    if (capH > 0 && hPx > capH) hPx = capH + (hPx - capH) * 0.08;
    /* 먼 개체는 폭을 더 좁혀 열 사이 틈을 벌린다 (판정 폭 wHalf 무변경)
       4차 D: 전경에서도 몸통만 최대 5% 좁혀 이웃과의 틈을 만들고, 그만큼을
       아래 이중 윤곽 두께로 돌려 총 점유 폭은 종전과 비슷하게 유지한다. */
    /* B(10x-r3): 먼 몸통을 더 좁힌다(.88→.81배). 줄인 폭은 아래 윤곽
       띠 두께로 돌려 림 포함 총 점유 폭은 종전과 같거나 작게 유지하면서
       (0.81×1.21=0.98 < 0.88×1.13=0.99), 앞 개체 윤곽이 뒷 몸통을 끊는
       띠만 약 1.5배 두꺼워진다. 판정 폭 wHalf 무변경. */
    var wPx = hPx * aspect * (1 - 0.19 * depthK - 0.05 * nearK);
    var bob = isD ? Math.sin(z.ph * 0.8) * hPx * 0.07 : Math.abs(Math.sin(z.ph)) * hPx * 0.05;
    /* 먼 열을 중심에서 살짝 펼쳐 겹침을 줄인다 (최대 wPx의 약 12%) */
    /* B(10x-r3): 먼 열 펼침 0.22→0.34 — 이웃 간 화면 간격이 열마다
       wPx의 약 0.04배씩 더 벌어진다(중앙 쌍은 양쪽으로 갈라져 +0.08배).
       사거리 끝(z1250, depthK 0.3)에서는 이동이 2px 안팎이라 조준
       위치와 어긋나지 않는다. */
    var spread = clamp((z.homeX !== undefined ? z.homeX : z.x) /
      Math.max(1, G.road || 1), -1, 1) * depthK * wPx * 0.34;
    var x = p.x + spread, y = p.y - bob;
    /* 뒤 행일수록 옅게 — 앞 개체가 뒤 개체를 덮는 층위가 읽힌다.
       반대로 전경(z 860→470)에서는 smoothstep으로 일찍·부드럽게 옅어져
       게이트·분대가 전경 괴물 너머로 비쳐 보인다 (z 700에서 알파 0.72,
       z 600에서 0.47, 제거 지점 z 470에서 0.28). z 860 이상은
       nearFade가 1이라 먼 적 표시는 바뀌지 않는다. */
    var nearFade = 1 - 0.48 * nearK * nearK * (3 - 2 * nearK);  /* 3차 C: 전경 페이드 하한 0.28→0.52 — 가장 옅을 때 배경 얼룩처럼 뭉개지 않게 */
    var al = (1 - 0.03 * depthK) * nearFade * clamp((2380 - z.z) / 520, 0, 1);  /* 3차 A + G7: 먼 스폰 페이드인(z 1860부터 종전 알파) */
    /* 3차 A: 게이트 뒤 적 — 뒤쪽 적만 윤곽·헤일로를 더 세워 실루엣 경계가
       남게 한다 (근거리·게이트 앞 적은 무변경).
       4차 A: 워시는 개체 아래(back 패스)로 내려갔고 위에는 베일 한 층만
       남지만, 밝은 패널·성운 배경 위에서 이중 윤곽(어두운 헤일로+밝은 림)이
       경계를 맡는 구조는 그대로 유지한다.
       게이트 뒤 적은 간격 규칙상 항상 z>=gateZ+640이라 depthK>0.1 구간이다. */
    var gateK = (S && S.round && S.phase === 'gate' && S.gateZ > G.zPass &&
      z.z > S.gateZ && !(z.dying > 0)) ? clamp(0.35 + 0.65 * depthK, 0, 1) : 0;

    /* A영역: 톤 스프라이트·실루엣 캐시 — 타입×톤당 한 번만 작은 캔버스
       (높이 176px)로 구워 두고 프레임마다 재사용한다. ctx.filter나
       shadowBlur 같은 프레임당 비싼 연산 없이 명암 변주와 또렷한
       외곽 림을 얻는다. 실패하면 원본 스프라이트로 폴백하고 재시도하지 않는다. */
    var spr = img.cv, sil = null, silD = null, tintSpr = null;
    /* 4차 D: 캐시는 거리와 무관하게 타입×톤당 한 번만 만든다 — 종전에는
       depthK·nearK가 모두 0인 z 852~923 구간에서 실루엣이 없어 윤곽이
       통째로 사라졌다가 전경에서 다시 나타났다. */
    if (typeof document !== 'undefined') {
      var cache = drawAlien._vc || (drawAlien._vc = {});
      var ckey = z.type + ':' + tone;
      var ent = cache[ckey];
      if (!ent || ent.src !== img.cv) {
        ent = { src: img.cv, tint: img.cv, sil: null, silD: null };
        try {
          var ch = Math.min(176, img.h), cw = Math.max(1, Math.round(ch * img.w / img.h));
          /* 짝수 톤=어둡게, 홀수 톤=밝게 — 이웃(톤 ±1)은 항상 명암이 갈린다.
             B영역: 어두운 톤의 덮개를 .36/.34→.22/.20으로 줄이고 밝은 톤을
             .22/.20→.34/.30으로 올려, 이웃 명암차는 유지한 채 무리 전체
             평균 밝기를 끌어올린다 (보라 덩어리 완화). */
          /* 3차 A: 어두운 톤 덮개를 .22/.20→.13/.11로 더 줄여 먼 무리 평균
             밝기를 올린다. 밝은 톤은 유지해 이웃 명암차는 그대로 남는다. */
          /* B(10x-r3): 톤 순서 = 어두운 남색·밝은 백색·밝은 청록·어두운
             자홍. 비트 방식 인덱스라 가로(비트0)·세로(비트1) 이웃이
             항상 어둠↔밝음으로 갈린다(종전 순서는 세로 이웃이 같은
             명암 계열이었다). 대비도 살짝 올려(어둠 .13/.11→.18/.16,
             밝음 .34/.32→.38/.36) 평균 밝기는 유지한 채 이웃 차이만 키운다. */
          var tints = ['rgba(14,24,66,.18)', 'rgba(246,248,255,.38)',
                       'rgba(96,222,255,.36)', 'rgba(88,18,56,.16)'];
          var tc = document.createElement('canvas'); tc.width = cw; tc.height = ch;
          var tg = tc.getContext('2d');
          tg.drawImage(img.cv, 0, 0, cw, ch);
          tg.globalCompositeOperation = 'source-atop';  /* 스프라이트 알파 안에서만 틴트 */
          tg.fillStyle = tints[tone]; tg.fillRect(0, 0, cw, ch);
          var sc = document.createElement('canvas'); sc.width = cw; sc.height = ch;
          var sg2 = sc.getContext('2d');
          sg2.drawImage(img.cv, 0, 0, cw, ch);
          sg2.globalCompositeOperation = 'source-in';   /* 실루엣만 남긴다 */
          /* B영역: 림 색을 검은 보라(8,4,26)에서 밝은 청백(214,244,255)으로 —
             어두운 배경·보라 성운·게이트 워시 위에서는 밝은 테두리라야
             실루엣 경계가 읽힌다. */
          sg2.fillStyle = 'rgba(214,244,255,1)'; sg2.fillRect(0, 0, cw, ch);
          /* 3차 A: 어두운 헤일로용 실루엣 — 밝은 게이트 워시·성운 위에서는
             어두운 테두리가, 어두운 데크 위에서는 밝은 림이 경계를 만든다.
             이중 윤곽이라 배경이 어느 쪽이든 한쪽이 항상 대비를 낸다. */
          var dc = document.createElement('canvas'); dc.width = cw; dc.height = ch;
          var dg2 = dc.getContext('2d');
          dg2.drawImage(img.cv, 0, 0, cw, ch);
          dg2.globalCompositeOperation = 'source-in';
          dg2.fillStyle = 'rgba(3,7,18,1)'; dg2.fillRect(0, 0, cw, ch);
          ent.tint = tc; ent.sil = sc; ent.silD = dc;
        } catch (e) { /* 캔버스 불가 환경 — 원본 유지 */ }
        cache[ckey] = ent;
      }
      spr = depthK > 0.02 ? ent.tint : img.cv; sil = ent.sil; silD = ent.silD; tintSpr = ent.tint;
      /* 4차 D: 전경 본체는 원본을 깔고 톤 틴트를 아래에서 근접도만큼만
         겹친다 — 색이 한 번에 바뀌는 팝 없이 이웃 명암차만 되살린다. */
    }

    ctx.save();
    ctx.globalAlpha = al;

    if (!isD) {
      /* 발밑 접지 그림자 — 기존의 크고 진한 방사 그라디언트(반경 .72w,
         알파 .97)는 먼 무리에서 검은 카펫으로 합쳐졌다. 작고 옅은
         이중 타원으로 바꿔 개체마다 발밑이 따로 읽히게 하고, 그라디언트
         생성 비용도 없앤다. */
      var shK = 1 - clamp(bob / Math.max(1, hPx), 0, 0.12) * 1.6;
      /* 4차 D: 전경 그림자는 폭을 좁혀 이웃 그림자와 합쳐지지 않게 하고,
         본체 페이드(al)에 같이 옅어지던 만큼을 보상해 발밑 앵커를 남긴다.
         옅은 접지 링을 더해 겹친 무리에서도 발 위치로 개체 수를 셀 수 있게 한다. */
      var shW = wPx * (0.62 - 0.18 * depthK - 0.08 * nearK) * shK;  /* B(10x-r3): 먼 그림자 폭을 줄여 이웃 그림자가 검은 카펫으로 합쳐지지 않게(농도는 유지해 발밑 앵커는 남긴다) */
      ctx.save();
      ctx.globalAlpha = clamp(al + 0.24 * nearK * nearK, 0, 1);
      ctx.fillStyle = 'rgba(0,0,0,' + (0.30 - 0.05 * depthK + 0.16 * nearK * nearK).toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(x, p.y + 1, shW, Math.max(1.2, shW * 0.26), 0, 0, 6.2832);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,' + (0.44 - 0.09 * depthK + 0.20 * nearK * nearK).toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(x, p.y + 1, shW * 0.62, Math.max(1, shW * 0.17), 0, 0, 6.2832);
      ctx.fill();
      if (nearK > 0.02 && !(z.dying > 0)) {
        ctx.strokeStyle = 'rgba(170,235,255,' + (0.34 * nearK).toFixed(3) + ')';
        ctx.lineWidth = Math.max(1.2, wPx * 0.022);
        ctx.beginPath();
        ctx.ellipse(x, p.y + 1, shW * 1.04, Math.max(1.6, shW * 0.28), 0, 0, 6.2832);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      glowOrb(x, p.y, hPx * (0.62 - 0.17 * depthK), '125,246,255',
        0.12 - 0.08 * depthK + 0.10 * nearK * nearK);  /* 3차 C: 드론 글로우 전경 이중 페이드 보정 */
    }

    /* A(심층3): 접촉 예고 링 — 종전에는 전경에서 본체가 옅어지는 구간
       (nearFade)에 접촉이 일어나고, 판정 폭(대형 중심부만)이 보이지 않아
       옆 개체는 겹쳐도 지나가고 중심 개체는 갑자기 닿는 것처럼 느껴졌다.
       실제 접촉식과 같은 기준으로 예측해 발밑에 링을 깐다:
       · 닿을 자리 = 붉은 링(가까울수록 굵고 빠르게 맥동)
       · 아슬아슬하게 스칠 자리 = 얇은 호박 링(피하면 된다는 신호)
       · 접촉 쿨다운·무적 중 = 푸른 링(닿아도 피해 없음)
       드론은 떠 있어 발밑이 없으므로 지면 투영점에 앵커 타원을 따로 깔아
       어느 x로 닿을지 읽히게 한다. 판정·피해 수치는 무변경, 표시만 추가.
       C(10x r3): 예고의 진실성을 네 가지로 고친다.
       ① 시작 지점을 거리 고정(z 1020)에서 접촉 1.9초 전으로 — 무한 모드
          후반처럼 접근이 빠르면 예고 시간이 그만큼 짧아지던 것을 일정하게
          보장한다(느린 구간에서는 종전과 거의 같은 지점에서 시작).
       ② 푸른 링은 쿨다운·무적이 도착 시각까지 이어질 때만 — 종전에는
          지금 안전하다는 이유만으로 푸르게 보였다가 도착 전에 만료돼
          마지막 순간 붉게 바뀌는 거짓 안심이 있었다.
       ③ 실드가 막아줄 접촉은 청록 링으로 구분 — 붉은 링만 보고 피하면
          실드가 있는 줄 모르고, 푸른 링으로 보면 실드 소모를 모른다.
       ④ resolve 중에도 링을 보인다 — 게이트 뒤에 대기하던 무리는 다음
          게이트가 시작되면 접촉까지 약 0.7초뿐이라, 대기 중에 미리
          어느 개체가 닿을 자리인지 읽을 수 있어야 공정하다.
       판정식은 실제 판정과 같은 contactReach/contactDx를 공유한다 */
    var contactZ = G.zSquad + 40;
    var ringStartZ = clamp(contactZ + ((z.sp || 240) + S.speed * 0.15) * 1.9, 1020, 1280);
    if (!(z.dying > 0) && (S.phase === 'gate' || S.phase === 'resolve') &&
        z.z < ringStartZ && z.z > G.zSquad + 30) {
      var etaK = clamp((ringStartZ - z.z) / (ringStartZ - contactZ), 0, 1);
      var reach = contactReach(z);
      var dxC = contactDx(z);
      var foot = proj(z.x, 0, z.z);
      var ringW = Math.max(14, wPx * 0.58);
      if (isD) {
        ctx.save();
        ctx.globalAlpha = clamp(al + 0.25, 0, 1);
        ctx.fillStyle = 'rgba(0,0,0,.38)';
        ctx.beginPath(); ctx.ellipse(foot.x, foot.y + 1, ringW * 0.8, Math.max(2, ringW * 0.2), 0, 0, 6.2832); ctx.fill();
        ctx.strokeStyle = 'rgba(140,220,255,.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(foot.x, foot.y + 1, ringW * 0.8, Math.max(2, ringW * 0.2), 0, 0, 6.2832); ctx.stroke();
        ctx.restore();
      }
      if (dxC <= reach + G.road * 0.20) {
        var willHit = dxC <= reach;
        /* C(10x r3): 안전은 도착까지 이어질 때만 안전이다. resolve 중에는
           대기 시간이 끼어 도착 시각을 알 수 없으므로 푸른 링을 약속하지
           않는다(붉은 링으로 보수적으로 알린다) */
        var safeNow = S.phase === 'gate' && contactSafeLeft() >= contactEta(z) + 0.03;
        var shieldNow = !safeNow && S.shield;
        var pulseC = reducedMotion() ? 0.85 : 0.72 + 0.28 * Math.sin(t * (7 + etaK * 9) + z.ph);
        ctx.save();
        ctx.globalAlpha = clamp(0.35 + 0.65 * etaK, 0, 1) * pulseC;
        ctx.strokeStyle = safeNow ? 'rgba(140,220,255,.95)'
          : (willHit
            ? (shieldNow ? 'rgba(110,255,205,.95)' : 'rgba(255,84,110,.98)')
            : 'rgba(255,190,90,.85)');
        ctx.lineWidth = willHit ? 2 + 3.2 * etaK : 1.8;
        ctx.beginPath();
        ctx.ellipse(foot.x, foot.y + 1, ringW, Math.max(2.5, ringW * 0.26), 0, 0, 6.2832);
        ctx.stroke();
        if (willHit && !safeNow && etaK > 0.45) {
          /* 닿기 직전에는 안쪽 링을 하나 더 — 카운트다운처럼 좁혀 읽힌다 */
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(foot.x, foot.y + 1, ringW * (1.18 - 0.5 * etaK),
            Math.max(2, ringW * 0.26 * (1.18 - 0.5 * etaK)), 0, 0, 6.2832);
          ctx.stroke();
        }
        if (willHit && !safeNow && etaK > 0.5 && S.phase === 'gate') {
          /* C(10x r3): 탈출 방향 셰브론 — 붉은 링은 '닿는다'만 말하고
             어느 쪽으로 피해야 하는지는 말하지 않았다. 적이 분대 중심보다
             왼쪽이면 오른쪽으로, 정면이면 도로 여유가 큰 쪽으로 피하라는
             이중 셰브론을 링 옆에 띄운다. 실드 링(청록)에서도 같은 방향을
             가리켜 실드를 아끼는 회피를 안내한다 */
          var escDir = z.x < S.viewX - reach * 0.35 ? 1
            : (z.x > S.viewX + reach * 0.35 ? -1 : (S.viewX <= 0 ? 1 : -1));
          var escCs = clamp(ringW * 0.30, 7, 15);
          var escOff = reducedMotion() ? 0
            : (Math.sin(t * 9 + z.ph) * 0.5 + 0.5) * 5;
          ctx.lineWidth = 2.6;
          ctx.lineCap = 'round';
          for (var escI = 0; escI < 2; escI++) {
            var escBx = foot.x + escDir * (ringW + 7 + escOff + escI * escCs * 0.95);
            ctx.beginPath();
            ctx.moveTo(escBx, foot.y + 1 - escCs * 0.72);
            ctx.lineTo(escBx + escDir * escCs, foot.y + 1);
            ctx.lineTo(escBx, foot.y + 1 + escCs * 0.72);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    }

    /* 실루엣 글로우 — 멀수록 작고 옅게. 기존 먼 글로우(.85w·.13)와
       전원 핑크 링이 겹쳐 무리 전체가 한 덩어리 빛으로 뭉개지던 것을
       걷어내고, 링은 큰 적·방패 적(정예) 표식으로만 남긴다. */
    if (!(z.dying > 0)) {
      /* 4차 D: 전경 글로우는 반경·농도를 줄인다 — 큰 글로우끼리 겹쳐
         한 덩어리 빛으로 합쳐지던 것을 막고 윤곽이 경계를 맡게 한다.
         그리는 면적도 줄어 성능에는 오히려 유리하다. */
      /* B(10x-r3): 먼 글로우 반경·하한 축소 — 지름이 열 간격보다 커서
         이웃 글로우가 한 덩어리 빛으로 합쳐지던 것을 줄인다(근거리 동일) */
      glowOrb(x, y - hPx * 0.5, wPx * (0.85 - 0.54 * depthK - 0.16 * nearK),
        z.type === 'big' ? '140,255,120' : (z.type === 'shield' ? '110,255,225' : '206,190,255'),
        (0.04 + 0.26 * (1 - depthK) * (1 - depthK)) * nearFade *
        (1 - 0.40 * nearK * nearK));  /* 3차 A: 원거리 글로우 하한 .03→.06(근거리 .30 동일) */
      if (depthK > 0.2 && (z.type === 'big' || z.type === 'shield')) {
        /* C(10x r5·성능): 아래 블록들은 알파(와 뒤에서 다시 쓰는 스타일)만
           바꾸므로 save/restore 스택 대신 globalAlpha 값만 저장·복원한다.
           개체당 최대 7쌍, 무리 24기면 프레임당 약 170쌍이 사라진다 */
        ctx.strokeStyle = 'rgba(255,110,170,' +
          ((0.20 + 0.10 * Math.sin(t * 6 + z.ph)) * depthK).toFixed(3) + ')';
        ctx.lineWidth = Math.max(1, hPx * 0.03);
        ctx.beginPath();
        ctx.ellipse(x, p.y, wPx * 0.52, Math.max(2, wPx * 0.15), 0, 0, 6.2832);
        ctx.stroke();
      }
    }
    /* 걷기 흔들림·스쿼시 / 사망 시 옆으로 쓰러지며 사라짐 */
    /* C(심층1): 피격 스쿼시 — 종전엔 흰 섬광뿐이라 몸이 반응하지 않았다.
       맞은 방향으로 기울고 옆으로 밀리며 납작해졌다가 hitT와 함께 돌아온다 */
    var hitK = (z.hitT > 0 && !(z.dying > 0)) ? clamp(z.hitT / 0.16, 0, 1) : 0;
    var hitDir = z._hitDir || 0;
    ctx.save();
    ctx.translate(x, y);
    if (z.dying > 0) {
      var dk = 1 - z.dying / 0.5;
      ctx.globalAlpha = al * (1 - dk * 0.85);
      /* C(심층1): 제자리 회전만 하던 사망에 옆으로 날아가며 한 번 튀는 궤적을 얹는다 */
      ctx.translate((z.dieDir || 0) * dk * wPx * 0.38,
        -Math.sin(Math.min(1, dk * 1.15) * Math.PI) * hPx * 0.16);
      ctx.rotate(z.dieDir * dk * 1.35);
      ctx.scale(1 + dk * 0.08, 1 - dk * 0.25);
    } else {
      ctx.translate(hitDir * wPx * 0.07 * hitK, -hPx * 0.02 * hitK);
      ctx.rotate((isD ? 0 : Math.sin(z.ph) * 0.055) + hitDir * 0.13 * hitK);
      var sq = isD ? 0 : Math.sin(z.ph * 2) * 0.035;
      ctx.scale((1 + sq) * (1 + 0.11 * hitK), (1 - sq) * (1 - 0.13 * hitK));
    }
    if (sil && !(z.dying > 0)) {
      /* 또렷한 외곽 림 — 실루엣을 살짝 키워 뒤에 깔면 앞 개체의 윤곽이
         뒤 개체 몸통을 끊어 겹친 실루엣이 분리된다. 기존 shadowBlur
         번짐 외곽선보다 싸고 선명하다.
         B영역: 멀수록 림을 두껍게 — 최원거리 폭 1.22배·높이 1.12배.
         먼 개체는 폭이 0.85배로 좁혀져 있어(위 wPx) 림 포함 총폭도
         원래 스프라이트 폭의 약 1.04배에 그쳐 이웃을 더 덮지 않는다.
         발밑(아래변)은 y=0에 고정해 접지가 뜨지 않는다. */
      /* 3차 A: 몸통이 커진 만큼(높이·폭 완화) 림 배율을 줄여 림 포함
         총폭 증가를 약 4%로 묶는다 — 이웃을 크게 더 덮지 않는다.
         대신 림 알파를 최원거리 0.74→0.90으로, 게이트 뒤에서는
         1.0까지 올려 워시를 이기고, 어두운 헤일로가 바깥 띠를 맡는다. */
      /* 4차 D: 전경 림은 좁히던 방향을 뒤집어 몸통을 좁힌 만큼(위 wPx
         -5%) 두껍게 한다 — 종전 전경 림은 양옆 합쳐 폭의 2%뿐이라 큰
         몸통에서는 1px 안팎으로 사라졌다. 톤 홀짝으로 밝은 림/어두운
         헤일로 비중을 엇갈리게 해 이웃 윤곽끼리도 명암이 갈리고,
         어두운 헤일로를 살짝 아래·오른쪽으로 밀어 앞 개체가 뒤 개체
         위에 얹힌 그림자처럼 읽히게 한다. 캐시 실루엣 재사용이라
         추가 패스·shadowBlur 없이 같은 drawImage 2회로 끝난다. */
      /* B(10x-r3): 먼 윤곽 띠를 두껍게(rimW 1.13→1.21배) — 몸통을 좁힌
         만큼이라 총 점유 폭은 종전 이하이고, 앞 개체의 밝은 림+어두운
         헤일로가 뒷 몸통을 끊는 선만 굵어진다(모바일 먼 개체 기준
         밝은 띠 약 1.1→1.7px). 강조 엇갈림은 톤 홀짝이 아니라 명암
         계열 기준이라 세로 이웃끼리도 림/헤일로 비중이 갈린다. */
      var rimW = 1.06 + 0.15 * depthK + 0.03 * nearK, rimH = 1.04 + 0.09 * depthK + 0.02 * nearK;
      var rimRamp = depthK > 0.02 ? 1 : clamp(nearK / 0.35, 0, 1);  /* 3차 C: 림 없던 구간에서 팝 방지 램프인 */
      var toneOdd = tone === 1 || tone === 2;  /* 밝은 톤 계열 */
      if (silD) {
        var gaSv = ctx.globalAlpha;
        ctx.globalAlpha = clamp(Math.max(al * Math.min(0.88, 0.22 + 0.48 * depthK + 0.18 * gateK),
          0.70 * nearK * nearK) * (toneOdd ? 1 - 0.15 * nearK : 1), 0, 0.9);
        ctx.drawImage(silD, -wPx * (rimW + 0.07) / 2 + wPx * 0.012 * nearK,
          -hPx * (rimH + 0.035) + hPx * 0.010 * nearK,
          wPx * (rimW + 0.07), hPx * (rimH + 0.035));
        ctx.globalAlpha = gaSv;
      }
      var rimA = clamp((al * Math.min(1, 0.38 + 0.52 * depthK + 0.25 * gateK) * rimRamp +
        0.52 * nearK * nearK) * (toneOdd ? 1 : 1 - 0.15 * nearK), 0, 0.9);
      if (rimA > 0.01) {  /* 윤곽 틈 구간에서는 알파 0인 drawImage를 건너뛴다 */
        var gaSv2 = ctx.globalAlpha;
        ctx.globalAlpha = rimA;
        ctx.drawImage(sil, -wPx * rimW / 2, -hPx * rimH, wPx * rimW, hPx * rimH);
        ctx.globalAlpha = gaSv2;
      }
    }
    /* 4차 D: 전경 톤 겹침 — 원본 위에 캐시 톤 스프라이트를 근접도
       smoothstep만큼만 얹어 이웃 명암차를 되살린다. 베이스 알파를
       나눠 총 불투명도는 종전 al과 거의 같게 유지하므로 전경 페이드로
       게이트·분대가 비쳐 보이는 성질은 그대로다. 전경 개체에만
       drawImage 1회가 늘고, 글로우 면적 축소가 이를 상쇄한다. */
    var fgTone = (depthK <= 0.02 && nearK > 0.02 && tintSpr &&
      tintSpr !== img.cv && !(z.dying > 0))
      ? 0.60 * nearK * nearK * (3 - 2 * nearK) : 0;
    if (fgTone > 0) {
      var gaSv3 = ctx.globalAlpha;
      ctx.globalAlpha = al / (1 + fgTone * (1 - al));
      ctx.drawImage(spr, -wPx / 2, -hPx, wPx, hPx);
      ctx.globalAlpha *= fgTone;
      ctx.drawImage(tintSpr, -wPx / 2, -hPx, wPx, hPx);
      ctx.globalAlpha = gaSv3;
    } else {
      ctx.drawImage(spr, -wPx / 2, -hPx, wPx, hPx);
    }
    if (spr !== img.cv && !(z.dying > 0)) {
      /* 접근할수록 원본 색으로 부드럽게 복귀 (톤 전환 팝 방지).
         B영역: 최원거리에서도 원본을 0.28만큼 겹쳐 스프라이트 자체의
         하이라이트·내부 명암을 남긴다 — 기존에는 depthK 0.85부터
         틴트만 남아 평평한 덩어리가 됐다. depthK=0에서는 기존 0.75와 같다. */
      var gaSv4 = ctx.globalAlpha;
      ctx.globalAlpha = al * (0.36 + 0.39 * (1 - depthK));  /* B(10x-r3): 최원거리 원본 비중 .44→.36 — 틴트 명암차가 원본에 희석되지 않게(depthK=0은 .75 동일, 내부 명암은 틴트 자체에 남는다) */
      ctx.drawImage(img.cv, -wPx / 2, -hPx, wPx, hPx);
      ctx.globalAlpha = gaSv4;
    }
    ctx.restore();

    /* 피격 — 하얗게 번쩍 */
    if (z.hitT > 0 && !(z.dying > 0)) {
      /* C(심층1): 섬광도 본체와 같은 스쿼시·기울기로 — 종전엔 곧게 선
         섬광이 기울어진 본체와 어긋나 이중 실루엣으로 보였다 */
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = clamp(z.hitT * 3.5, 0, 0.45) * nearFade;
      ctx.translate(x + hitDir * wPx * 0.07 * hitK, y - hPx * 0.02 * hitK);
      ctx.rotate((isD ? 0 : Math.sin(z.ph) * 0.055) + hitDir * 0.13 * hitK);
      var fsq = isD ? 0 : Math.sin(z.ph * 2) * 0.035;
      ctx.scale((1 + fsq) * (1 + 0.11 * hitK), (1 - fsq) * (1 - 0.13 * hitK));
      ctx.drawImage(img.cv, -wPx / 2, -hPx, wPx, hPx);
      ctx.restore();
    }

    /* 방패 외계인 — 들고 있는 실드 앞쪽에 맥동하는 보호막 광 (멀수록 옅게) */
    if (z.type === 'shield') {
      var gaSv5 = ctx.globalAlpha;
      ctx.globalAlpha = al * (0.18 + 0.12 * Math.sin(t * 3 + z.ph)) *
        (1 - 0.5 * depthK);
      glowOrb(x, y - hPx * 0.45, wPx * 0.62, '125,255,240', 0.5);
      ctx.globalAlpha = gaSv5;
    }

    /* A(심층3): 타입 글리프 — 종전에는 브루트·실드가 같은 분홍 발밑 링을
       공유하고 글로우 색 차이(원거리 알파 .06)뿐이라, 게이트 워시 뒤 먼
       무리에서는 접촉 피해 2인 정예와 일반 개체가 실루엣으로만 갈렸다.
       머리 위에 색+형상이 함께 다른 표식을 얹는다:
       브루트=초록 삼각, 실드=청록 육각, 드론=하늘 마름모,
       상위 일반(2발)=호박 쌍점. 너무 먼 개체(hPx<20)는 생략해 뭉개짐 방지. */
    if (!(z.dying > 0) && hPx >= 20 && (z.type !== 'kid' || z._tough)) {
      var gy = y - hPx - Math.max(20, hPx * 0.30);  /* 체력 바(머리 위)보다 한 단 위에 띄워 겹치지 않게 */
      var gs = clamp(hPx * 0.16, 5, 13);
      var gaSv6 = ctx.globalAlpha;
      ctx.globalAlpha = clamp(al + 0.3 * depthK, 0, 1);
      ctx.lineWidth = Math.max(1.4, gs * 0.22);
      if (z.type === 'big') {
        ctx.fillStyle = 'rgba(140,255,120,.95)';
        ctx.strokeStyle = 'rgba(6,30,10,.85)';
        ctx.beginPath();
        ctx.moveTo(x, gy - gs); ctx.lineTo(x + gs, gy + gs * 0.8); ctx.lineTo(x - gs, gy + gs * 0.8);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (z.type === 'shield') {
        ctx.fillStyle = 'rgba(110,255,225,.92)';
        ctx.strokeStyle = 'rgba(4,34,32,.85)';
        ctx.beginPath();
        for (var hi = 0; hi < 6; hi++) {
          var ha = hi * Math.PI / 3 - Math.PI / 2;
          var hx3 = x + Math.cos(ha) * gs, hy3 = gy + Math.sin(ha) * gs;
          if (hi === 0) ctx.moveTo(hx3, hy3); else ctx.lineTo(hx3, hy3);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (z.type === 'drone') {
        ctx.fillStyle = 'rgba(150,220,255,.95)';
        ctx.strokeStyle = 'rgba(6,26,48,.85)';
        ctx.beginPath();
        ctx.moveTo(x, gy - gs); ctx.lineTo(x + gs * 0.78, gy); ctx.lineTo(x, gy + gs); ctx.lineTo(x - gs * 0.78, gy);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(255,196,86,.98)';
        ctx.strokeStyle = 'rgba(46,28,2,.85)';
        for (var pi = -1; pi <= 1; pi += 2) {
          ctx.beginPath();
          ctx.arc(x + pi * gs * 0.62, gy, gs * 0.42, 0, 6.2832);
          ctx.fill(); ctx.stroke();
        }
      }
      ctx.globalAlpha = gaSv6;
    }

    /* 체력 바 — A영역 재설계:
       · 다친 적만 표시한다. 큰 적·방패 적도 만피면 먼 거리에서 숨기고
         가까워졌을 때(hPx 44 이상)만 정예 표식으로 보여준다.
         (기존: 정예는 먼 거리에서도 항상 최소 46px 바 → 겹겹이 쌓임)
       · 크기는 몸통 폭에 묶고 상한을 둬 먼 바가 몸보다 넓어지지 않는다.
       · 머리 바로 위에 붙여 어느 개체의 바인지 헷갈리지 않게 하고,
         ph 기반 무작위 세로 지터는 제거한다.
       · 칸 구분선은 칸이 충분히 넓을 때만 그어 먼 바가 지저분해지지 않는다. */
    var elite = z.type === 'big' || z.type === 'shield';
    var hurt = z.hp < z.maxHp;
    if (z.maxHp > 1 && z.hp > 0 && hPx > 10 && !(z.dying > 0) &&
        (hurt || ((elite || z._tough) && hPx >= 44))) {  /* A(심층3): 상위 일반도 가까우면 만피 바 표시 */
      var gaSv7 = ctx.globalAlpha;
      /* C영역: 체력 바는 정보 표시라 본체보다 덜 옅어지게 한다
         (가장 옅을 때 0.52→0.72). 원거리(nearK=0)는 nearFade=1로 불변. */
      ctx.globalAlpha = clamp(nearFade + 0.20 * nearK * nearK, 0, 1);
      var bw = clamp(wPx * 0.92, elite ? 28 : 22, elite ? 64 : 54);
      var bh = clamp(hPx * 0.11, 5, 9);
      var bx = x - bw / 2, by = y - hPx - bh - Math.max(3, hPx * 0.07);
      ctx.fillStyle = 'rgba(6,10,20,.92)';
      rr(ctx, bx - 1.5, by - 1.5, bw + 3, bh + 3, bh); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.2; ctx.stroke();
      var f = clamp(z.hp / z.maxHp, 0, 1);
      ctx.fillStyle = f > 0.55 ? 'rgba(150,240,170,.98)' : (f > 0.25 ? 'rgba(255,214,110,.98)' : 'rgba(255,120,140,.98)');
      if (bw * f > 0.5) { rr(ctx, bx, by, bw * f, bh, bh * 0.5); ctx.fill(); }
      if (bw / z.maxHp >= 7) {
        ctx.strokeStyle = 'rgba(6,10,20,.65)'; ctx.lineWidth = 1;
        ctx.beginPath();
        for (var seg = 1; seg < z.maxHp; seg++) { var segX = bx + bw * seg / z.maxHp; ctx.moveTo(segX, by); ctx.lineTo(segX, by + bh); }
        ctx.stroke();
      }
      ctx.globalAlpha = gaSv7;
    }
    ctx.restore();
  }

  /* 병력 배럴 + 특수 아이템 — 색·아이콘·라벨로 한눈에 구분 */
  function drawPickup(b, t) {
    var p = proj(b.x, 0, b.z);
    var hPx = 76 * (G.scl || 1) * p.s;
    if (hPx < 6) return;
    var wPx = hPx * 0.68;
    var x = p.x, y = p.y;
    var pulse = 0.72 + 0.28 * Math.sin(t * 3.4 + b.ph);
    var kind = b.kind || 'troop';
    var meta = PICKUP_META[kind];
    var rgb = kind === 'troop' ? '255,224,106' : meta.rgb;
    ctx.save();
    /* G7 먼 스폰 페이드인 + C-items 완화: 종전에는 스폰 직후(z 2350) 알파가
       약 0.09까지 떨어져 이름표까지 함께 사라졌다. 하한을 둬 z 2350에서
       약 0.31, z 2180부터 종전과 같은 0.5 이상을 유지한다 */
    ctx.globalAlpha = clamp(1.3 - b.z / 2200, 0.5, 1) *
      (0.30 + 0.70 * clamp((2500 - b.z) / 320, 0, 1));
    /* C(심층2): 피격 반응 — hitT는 종전에도 세팅됐지만 drawPickup이 읽지 않아
       3HP 배럴을 두 번 맞혀도 겉모습이 그대로였다(명중인지 빗나간 것인지,
       몇 번 더 쏴야 하는지 알 수 없음). 스쿼시+흔들림으로 몸이 반응한다 */
    var hitK = b.hitT > 0 ? clamp(b.hitT / 0.12, 0, 1) : 0;
    if (hitK > 0 && !reducedMotion()) {
      x += Math.sin(t * 72 + b.ph * 9) * wPx * 0.05 * hitK;
      ctx.translate(x, y);
      ctx.scale(1 + 0.10 * hitK, 1 - 0.12 * hitK);
      ctx.translate(-x, -y);
    }
    glowOrb(x, y - hPx * 0.2, hPx * 1.12, rgb, (kind === 'troop' ? 0.14 : 0.24) * pulse);
    /* C-items: 사거리(BULLET_END 1250) 밖 아이템은 색 빔으로 멀리서도
       레인·종류를 읽히게 한다. 보장 배럴은 빔이 더 길고 굵으며 발밑 링이
       퍼져, '놓치면 안 되는 배럴'임이 구분된다(판정 무변경) */
    if (kind !== 'troop' && b.z > 1100) {
      var beamPulse = reducedMotion() ? 0.8 : pulse;
      var beamH = hPx * (b._pity ? 3.6 : 2.5);
      var beamW = Math.max(2.5, wPx * (b._pity ? 0.17 : 0.11));
      var beamG = ctx.createLinearGradient(x, y - hPx - beamH, x, y - hPx);
      beamG.addColorStop(0, 'rgba(' + rgb + ',0)');
      beamG.addColorStop(1, 'rgba(' + rgb + ',' +
        ((b._pity ? 0.55 : 0.38) * beamPulse).toFixed(3) + ')');
      ctx.fillStyle = beamG;
      ctx.fillRect(x - beamW / 2, y - hPx - beamH, beamW, beamH);
      if (b._pity) {
        var ringPh = reducedMotion() ? 0.4 : ((t * 1.3 + b.ph) % 1);
        ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.7 * (1 - ringPh)).toFixed(3) + ')';
        ctx.lineWidth = Math.max(1.4, wPx * 0.05);
        ctx.beginPath();
        ctx.ellipse(x, y, wPx * (0.72 + 0.55 * ringPh),
          hPx * 0.11 * (0.72 + 0.55 * ringPh), 0, 0, 6.2832);
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.beginPath(); ctx.ellipse(x, y, wPx * 0.5, hPx * 0.08, 0, 0, 6.2832); ctx.fill();
    /* E(7차·성능): 배럴 몸통·옆면 음영은 종류별 고정 스톱이라 단위
       그라데이션으로 캐시한다. 경로는 먼저 만들고(좌표는 그 시점 변환으로
       고정) 칠할 때만 단위 공간으로 바꿔 그라데이션을 맞춘다. */
    var g = unitGrad('pickup|' + kind, function () {
      var g2 = ctx.createLinearGradient(0, 0, 1, 0);
      if (kind === 'rapid') {
        g2.addColorStop(0, '#7a4a00'); g2.addColorStop(0.26, '#ffd166');
        g2.addColorStop(0.56, '#ff9f2e'); g2.addColorStop(1, '#6b3a00');
      } else if (kind === 'spread') {
        g2.addColorStop(0, '#3a1a6b'); g2.addColorStop(0.26, '#d0a4ff');
        g2.addColorStop(0.56, '#9a5cf0'); g2.addColorStop(1, '#2c0e52');
      } else if (kind === 'shield') {
        g2.addColorStop(0, '#0a4a46'); g2.addColorStop(0.26, '#9df7ee');
        g2.addColorStop(0.56, '#37cfc2'); g2.addColorStop(1, '#073a36');
      } else if (kind === 'drone') {
        g2.addColorStop(0, '#0a2a48'); g2.addColorStop(0.26, '#b7e2ff');
        g2.addColorStop(0.56, '#4fa8e8'); g2.addColorStop(1, '#062a4a');
      } else if (kind === 'rocket') {
        g2.addColorStop(0, '#4a1a04'); g2.addColorStop(0.26, '#ffc39a');
        g2.addColorStop(0.56, '#ef7a34'); g2.addColorStop(1, '#3d1200');
      } else {
        g2.addColorStop(0, '#8a6b1c'); g2.addColorStop(0.28, '#ffe27a');
        g2.addColorStop(0.55, '#f2b52c'); g2.addColorStop(1, '#7a5a12');
      }
      return g2;
    });
    /* v3 원통 배럴 — 몸통 + 윗면 타원 + 금속 링 + 옆면 음영 */
    var ryB = hPx * 0.115;
    rr(ctx, x - wPx / 2, y - hPx + ryB * 0.6, wPx, hPx - ryB * 0.6, wPx * 0.16);
    ctx.save();
    ctx.translate(x - wPx / 2, 0); ctx.scale(wPx, 1);
    ctx.fillStyle = g; ctx.fill();
    ctx.restore();
    var sideSh = unitGrad('pickupSide', function () {
      var g3 = ctx.createLinearGradient(0, 0, 1, 0);
      g3.addColorStop(0, 'rgba(0,0,0,.42)');
      g3.addColorStop(0.3, 'rgba(0,0,0,0)');
      g3.addColorStop(0.72, 'rgba(0,0,0,0)');
      g3.addColorStop(1, 'rgba(0,0,0,.5)');
      return g3;
    });
    rr(ctx, x - wPx / 2, y - hPx + ryB * 0.6, wPx, hPx - ryB * 0.6, wPx * 0.16);
    ctx.save();
    ctx.translate(x - wPx / 2, 0); ctx.scale(wPx, 1);
    ctx.fillStyle = sideSh; ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(20,14,0,.7)';
    ctx.lineWidth = Math.max(1, hPx * 0.028);
    rr(ctx, x - wPx / 2, y - hPx + ryB * 0.6, wPx, hPx - ryB * 0.6, wPx * 0.16); ctx.stroke();
    /* 윗면 — 빛 받는 타원 캡 */
    ctx.fillStyle = 'rgba(' + rgb + ',.95)';
    ctx.beginPath(); ctx.ellipse(x, y - hPx + ryB, wPx / 2, ryB, 0, 0, 6.2832); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.ellipse(x - wPx * 0.14, y - hPx + ryB * 0.85, wPx * 0.26, ryB * 0.55, 0, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = 'rgba(20,14,0,.65)';
    ctx.lineWidth = Math.max(1, hPx * 0.024);
    ctx.beginPath(); ctx.ellipse(x, y - hPx + ryB, wPx / 2, ryB, 0, 0, 6.2832); ctx.stroke();
    /* 금속 링 두 줄 */
    ctx.strokeStyle = 'rgba(255,255,255,.55)';
    ctx.lineWidth = Math.max(1, hPx * 0.04);
    [0.80, 0.16].forEach(function (fr) {
      ctx.beginPath();
      ctx.ellipse(x, y - hPx * fr, wPx / 2, ryB * 0.92, 0, 0.15, Math.PI - 0.15);
      ctx.stroke();
    });
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (kind === 'troop') {
      var fs = Math.max(7, hPx * 0.40);
      ctx.font = '900 ' + fs.toFixed(0) + 'px ui-monospace, Menlo, monospace';
      ctx.fillStyle = '#3a2500';
      ctx.fillText('+' + b.val, x, y - hPx * 0.5);
    } else {
      var isz = Math.max(8, hPx * 0.44);
      ctx.font = '900 ' + isz.toFixed(0) + 'px "Segoe UI Emoji","Apple Color Emoji",system-ui,sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText(meta.icon, x, y - hPx * 0.62);
      if (hPx > 24) {
        var lf = Math.max(6, hPx * 0.21);
        ctx.font = '900 ' + lf.toFixed(0) + 'px "Pretendard","Noto Sans KR",system-ui,sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,.96)';
        ctx.fillText(meta.label, x, y - hPx * 0.22);
      }
    }
    /* C(심층2): 피격 섬광 + 파손 금 — 맞을수록 금이 늘어나 남은 HP가 몸에 새겨진다 */
    if (hitK > 0) {
      ctx.fillStyle = 'rgba(255,255,255,' + (0.42 * hitK).toFixed(3) + ')';
      rr(ctx, x - wPx / 2, y - hPx + ryB * 0.6, wPx, hPx - ryB * 0.6, wPx * 0.16); ctx.fill();
    }
    var missing = Math.max(0, (b.maxHp || 3) - (b.hp === undefined ? 3 : b.hp));
    if (missing > 0 && hPx > 18) {
      ctx.save();
      ctx.lineCap = 'round';
      for (var ci = 0; ci < missing; ci++) {
        var csx = x + (ci === 0 ? -wPx * 0.16 : wPx * 0.20);
        var csy = y - hPx * (ci === 0 ? 0.88 : 0.72);
        ctx.strokeStyle = 'rgba(24,16,4,.78)';
        ctx.lineWidth = Math.max(1.1, hPx * 0.030);
        ctx.beginPath();
        ctx.moveTo(csx, csy);
        ctx.lineTo(csx + wPx * 0.10, csy + hPx * 0.16);
        ctx.lineTo(csx - wPx * 0.05, csy + hPx * 0.30);
        ctx.lineTo(csx + wPx * 0.08, csy + hPx * 0.44);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.55)';
        ctx.lineWidth = Math.max(0.7, hPx * 0.016);
        ctx.beginPath();
        ctx.moveTo(csx + 1.5, csy + 1);
        ctx.lineTo(csx + wPx * 0.10 + 1.5, csy + hPx * 0.16 + 1);
        ctx.lineTo(csx - wPx * 0.05 + 1.5, csy + hPx * 0.30 + 1);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.55 * pulse).toFixed(3) + ')';
    ctx.lineWidth = Math.max(1, wPx * 0.06);
    rr(ctx, x - wPx / 2 - 2, y - hPx - 2, wPx + 4, hPx + 4, wPx * 0.28); ctx.stroke();
    /* C(심층2): HP 핍 — 한 번이라도 맞으면 머리 위에 남은 칸이 뜬다.
       금만으로는 2HP/1HP 구분이 약해, 마지막 한 발 타이밍을 칸으로 읽힌다 */
    if (missing > 0) {
      var pipN = b.maxHp || 3, pipW = Math.max(7, wPx * 0.24), pipH = Math.max(3, hPx * 0.055);
      var pipGap = 2, pipTotal = pipN * pipW + (pipN - 1) * pipGap;
      var pipY = y - hPx - pipH - Math.max(5, hPx * 0.09);
      for (var pi = 0; pi < pipN; pi++) {
        var pipX = x - pipTotal / 2 + pi * (pipW + pipGap);
        ctx.fillStyle = 'rgba(5,10,18,.72)';
        rr(ctx, pipX - 1, pipY - 1, pipW + 2, pipH + 2, pipH / 2 + 1); ctx.fill();
        if (pi < (b.hp || 0)) {
          ctx.fillStyle = 'rgba(' + rgb + ',.96)';
          rr(ctx, pipX, pipY, pipW, pipH, pipH / 2); ctx.fill();
        }
      }
    }
    /* C(심층2): 원거리 정체 플레이트 — 먼 스폰(z 2280+)에서는 배럴이 작아
       아이콘·라벨(hPx>24에서만)이 안 읽혀, 어느 레인에 무엇이 오는지
       가까워질 때까지 몰랐다. 작을 때만 최소 크기 이름표를 띄우고
       본체가 읽히는 거리(hPx>=40)에서는 페이드아웃한다 */
    if (hPx < 40) {
      var plateA = clamp((40 - hPx) / 16, 0, 1);
      /* C-items: 레인 방향 화살표와 보장 표기를 이름표에도 붙이고, 본체
         페이드인 알파에 곱해져 사라지지 않게 이름표 알파를 독립시킨다 */
      var plateTxt = kind === 'troop' ? '+' + b.val + ' 병력'
        : (b.x < 0 ? '◀ ' : '') + meta.icon + ' ' + meta.label +
          (b._pity ? ' 보장' : '') + (b.x > 0 ? ' ▶' : '');
      var plateFs = 12;
      ctx.save();
      ctx.globalAlpha = plateA * 0.95;
      ctx.font = '900 ' + plateFs + 'px "Pretendard","Noto Sans KR",system-ui,sans-serif';
      var plateW = measureW(plateTxt) + 18, plateH = 20;
      var bobY = reducedMotion() ? 0 : Math.sin(t * 3.2 + b.ph) * 2;
      var plateY = y - hPx - plateH - 8 + bobY;
      /* 이름표와 배럴을 잇는 옅은 빔 — 어느 배럴의 이름표인지 연결된다 */
      ctx.strokeStyle = 'rgba(' + rgb + ',.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(x, plateY + plateH); ctx.lineTo(x, y - hPx - 2); ctx.stroke();
      ctx.fillStyle = 'rgba(5,10,18,.82)';
      rr(ctx, x - plateW / 2, plateY, plateW, plateH, plateH / 2); ctx.fill();
      ctx.strokeStyle = 'rgba(' + rgb + ',.9)';
      ctx.lineWidth = 1.4;
      rr(ctx, x - plateW / 2, plateY, plateW, plateH, plateH / 2); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(plateTxt, x, plateY + plateH / 2 + 0.5);
      ctx.restore();
    }
    /* F(7차): 실드·드론 배럴은 획득 후 모습이 예고되게 장식을 얹는다 —
       실드는 배럴을 감싸는 육각 궤도, 드론은 머리 위 로터 잔상 */
    if ((kind === 'shield' || kind === 'drone') && hPx > 20) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (kind === 'shield') {
        for (var oi = 0; oi < 3; oi++) {
          var oa = t * 1.7 + b.ph + oi * 2.094;
          var ox2 = x + Math.cos(oa) * wPx * 0.62;
          var oy2 = y - hPx * 0.52 + Math.sin(oa) * hPx * 0.34;
          var od = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(oa));
          glowOrb(ox2, oy2, hPx * 0.13, rgb, 0.4 * od * pulse);
          ctx.fillStyle = 'rgba(235,255,253,' + (0.85 * od).toFixed(3) + ')';
          hexPath(ox2, oy2, Math.max(2, hPx * 0.045));
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.30 * pulse).toFixed(3) + ')';
        ctx.lineWidth = Math.max(1, hPx * 0.02);
        ctx.beginPath();
        ctx.ellipse(x, y - hPx * 0.52, wPx * 0.62, hPx * 0.34, 0, 0, 6.2832);
        ctx.stroke();
      } else {
        var ry2 = y - hPx * 1.06 - Math.sin(t * 4.4 + b.ph) * hPx * 0.03;
        ctx.fillStyle = 'rgba(190,235,255,.28)';
        ctx.beginPath();
        ctx.ellipse(x, ry2, wPx * 0.52, hPx * 0.055, 0, 0, 6.2832);
        ctx.fill();
        var ba2 = t * 30 + b.ph;
        ctx.strokeStyle = 'rgba(235,250,255,.8)';
        ctx.lineWidth = Math.max(1, hPx * 0.025);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x - Math.cos(ba2) * wPx * 0.5, ry2 - Math.sin(ba2) * hPx * 0.05);
        ctx.lineTo(x + Math.cos(ba2) * wPx * 0.5, ry2 + Math.sin(ba2) * hPx * 0.05);
        ctx.stroke();
        glowOrb(x, ry2 + hPx * 0.05, hPx * 0.16, rgb, 0.35 * pulse);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  /* 사격으로 부수는 에너지 방어벽 — HP 바 + 금 + 폭발 */
  function drawBarricade(f, t) {
    var p = proj(f.x, 0, f.z);
    var hPx = G.gateTop * f.hgt * p.s;
    var wPx = f.wHalf * 2 * p.s;
    if (hPx < 8 || wPx < 6) return;
    var jx = f.shakeT > 0 ? rnd(-2.5, 2.5) * (f.shakeT / 0.18) : 0;
    var x = p.x + jx, y = p.y;
    var hpR = clamp(f.hp / f.maxHp, 0, 1);
    var pulse = 0.72 + 0.28 * Math.sin(t * 3.6);
    ctx.save();
    ctx.globalAlpha = clamp((2520 - f.z) / 480, 0, 1);   /* G7: 먼 스폰 페이드인 */
    glowOrb(x, y - hPx * 0.1, wPx * 0.95, '255,120,140', 0.18 * pulse);
    /* 접지 그림자 + 받침 턱 */
    poly3([proj(f.x - f.wHalf - 32, 0, f.z - 78), proj(f.x + f.wHalf + 32, 0, f.z - 78),
           proj(f.x + f.wHalf + 20, 0, f.z + 195), proj(f.x - f.wHalf - 20, 0, f.z + 195)],
          'rgba(0,0,0,.72)');  /* v101: 접지 그림자 강화 */
    box3(f.x, -6, f.z - 36, f.wHalf * 2 + 40, 28, 190, '44,34,58', 0.99, '255,120,140');
    /* v3 방벽 입체화 — 뒷면으로 빠지는 옆면·윗면 + 양쪽 금속 기둥 */
    var depB = 160, hwB = f.wHalf, hhB = G.gateTop * f.hgt;
    var bf00 = proj(f.x - hwB, 0, f.z), bf10 = proj(f.x + hwB, 0, f.z);
    var bf11 = proj(f.x + hwB, hhB, f.z), bf01 = proj(f.x - hwB, hhB, f.z);
    var bb00 = proj(f.x - hwB, 0, f.z + depB), bb10 = proj(f.x + hwB, 0, f.z + depB);
    var bb11 = proj(f.x + hwB, hhB, f.z + depB), bb01 = proj(f.x - hwB, hhB, f.z + depB);
    poly3([bf00, bb00, bb01, bf01], shadeRgb('150,52,82', 0.78, 0.52));  /* v107: 투명도 상향 */
    poly3([bf10, bb10, bb11, bf11], shadeRgb('150,52,82', 0.4, 0.52));  /* v107 */
    poly3([bf01, bf11, bb11, bb01], shadeRgb('150,52,82', 1.5, 0.58));  /* v107 */
    box3(f.x - hwB, 0, f.z - 24, 26, hhB, 160, '74,56,90', 0.99, '255,120,140');
    box3(f.x + hwB, 0, f.z - 24, 26, hhB, 160, '74,56,90', 0.99, '255,120,140');
    ctx.fillStyle = 'rgba(26,9,20,.40)';  /* v107: 안쪽 패널 투명하게 — 뒤가 비치게 */
    rr(ctx, x - wPx / 2, y - hPx, wPx, hPx, Math.max(3, wPx * 0.06)); ctx.fill();
    /* 에너지막 + 육각 격자 */
    ctx.save();
    rr(ctx, x - wPx / 2 + 2, y - hPx + 2, wPx - 4, hPx - 4, Math.max(2, wPx * 0.05));
    ctx.clip();
    /* E(7차·성능): hpR을 0.1 단계로 양자화한 단위 그라데이션 캐시
       (알파 오차 최대 0.007). 클립 경로는 기존 변환 그대로다. */
    var hpQ = Math.round(hpR * 10) / 10;
    var eg = unitGrad('barricade|' + hpQ.toFixed(1), function () {
      var g2 = ctx.createLinearGradient(0, 0, 0, 1);
      g2.addColorStop(0, 'rgba(255,130,160,' + (0.16 + 0.14 * hpQ).toFixed(3) + ')');  /* v107 */
      g2.addColorStop(0.5, 'rgba(255,66,108,' + (0.10 + 0.14 * hpQ).toFixed(3) + ')');  /* v107 */
      g2.addColorStop(1, 'rgba(130,30,84,.20)');  /* v107 */
      return g2;
    });
    ctx.save();
    ctx.translate(0, y - hPx); ctx.scale(1, hPx);
    ctx.fillStyle = eg;
    ctx.fillRect(x - wPx / 2, 0, wPx, 1);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,205,215,' + (0.16 * hpR + 0.05).toFixed(3) + ')';
    ctx.lineWidth = 1;
    ctx.beginPath();
    var hx = Math.max(8, wPx * 0.22);
    for (var gy = y - hPx + 4; gy < y; gy += hx * 0.82) {
      for (var gx = x - wPx / 2; gx < x + wPx / 2; gx += hx) {
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx + hx * 0.5, gy + hx * 0.42);
        ctx.lineTo(gx + hx, gy);
        ctx.lineTo(gx + hx, gy + hx * 0.42);
        ctx.lineTo(gx + hx * 0.5, gy + hx * 0.84);
        ctx.lineTo(gx, gy + hx * 0.42);
      }
    }
    ctx.stroke();
    /* 금이 가는 모습 — HP가 줄수록 */
    var cracks = Math.round((1 - hpR) * 9);
    if (cracks > 0) {
      ctx.strokeStyle = 'rgba(255,235,180,.75)';
      ctx.lineWidth = Math.max(1, wPx * 0.012);
      for (var c2 = 0; c2 < cracks; c2++) {
        var sx0 = x - wPx / 2 + ((c2 * 37) % 100) / 100 * wPx;
        var sy0 = y - hPx + ((c2 * 61) % 100) / 100 * hPx;
        ctx.beginPath();
        ctx.moveTo(sx0, sy0);
        ctx.lineTo(sx0 + (c2 % 2 ? 1 : -1) * wPx * 0.10, sy0 + hPx * 0.22);
        ctx.lineTo(sx0 + (c2 % 2 ? -1 : 1) * wPx * 0.06, sy0 + hPx * 0.42);
        ctx.stroke();
      }
    }
    ctx.restore();
    /* 테두리 */
    ctx.strokeStyle = f.hitT > 0 ? 'rgba(255,255,255,.95)' : 'rgba(255,160,182,' + (0.45 + 0.45 * hpR).toFixed(3) + ')';
    ctx.lineWidth = Math.max(1.6, wPx * 0.035);
    rr(ctx, x - wPx / 2, y - hPx, wPx, hPx, Math.max(3, wPx * 0.06)); ctx.stroke();
    /* v115(C): HP 플레이트('방벽 N' 라벨+바)는 여기서 그리지 않는다 —
       drawBarrierHpOverlay가 z 정렬 뒤 오버레이로 그려 게이트 프레임·보상 배럴에 가려지지 않게 한다. */
    ctx.restore();
  }

  /* C: ③ 구조 캡슐 그리기 — 기존 해병 스프라이트 + 유리 캡슐·격자 도형 재활용 */
  function drawCage(c, t) {
    var p = proj(c.x, 0, c.z);
    var hPx = 96 * (G.scl || 1) * p.s;
    if (hPx < 8) return;
    var wPx = hPx * 0.72, y = p.y;
    /* B(심층2-2): 피격 흔들림 — wobble이 줄며 좌우로 감쇠 진동한다 */
    var x = p.x + (c.wobble > 0 ? Math.sin(t * 46 + c.ph) * hPx * 0.045 * c.wobble * (reducedMotion() ? 0.35 : 1) : 0);
    var pulse = 0.72 + 0.28 * Math.sin(t * 3.4 + c.ph);
    var hpK = clamp(c.hp / c.maxHp, 0, 1);
    ctx.save();
    ctx.globalAlpha = clamp(1.3 - c.z / 2200, 0.78, 1) * clamp((2440 - c.z) / 500, 0, 1);  /* C(6차) + G7: 먼 스폰 페이드인, 근접 구간은 종전 농도 유지 */
    glowOrb(x, y - hPx * 0.45, hPx * 1.05, hpK <= 0.25 ? '255,220,140' : '120,240,255', (hpK <= 0.25 ? 0.34 : 0.22) * pulse);  /* B(심층2-2): 마지막 구간은 따뜻하게 — '조금만 더'가 색으로도 */
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.beginPath(); ctx.ellipse(x, y, wPx * 0.55, hPx * 0.08, 0, 0, 6.2832); ctx.fill();
    /* 받침 */
    ctx.fillStyle = 'rgba(16,34,48,.95)';
    rr(ctx, x - wPx * 0.58, y - hPx * 0.10, wPx * 1.16, hPx * 0.10, hPx * 0.04); ctx.fill();
    ctx.strokeStyle = 'rgba(120,240,255,.8)';
    ctx.lineWidth = Math.max(1, hPx * 0.022); ctx.stroke();
    /* 갇힌 병사 — 기존 스프라이트 */
    var spr = spriteOf('marine');
    var sh = hPx * 0.78, sw = spr && spr.h ? sh * spr.w / spr.h : sh * 0.67;
    if (spr && spr.ok) ctx.drawImage(spr.cv, x - sw / 2, y - hPx * 0.08 - sh, sw, sh);
    else { ctx.fillStyle = 'rgba(125,246,255,.85)'; rr(ctx, x - sw / 2, y - hPx * 0.08 - sh, sw, sh, sw * 0.3); ctx.fill(); }
    /* 유리 캡슐 + 격자 */
    var capY = y - hPx, capH = hPx * 0.94;
    ctx.fillStyle = c.hitT > 0 ? 'rgba(220,255,255,.30)' : 'rgba(120,220,255,.14)';
    rr(ctx, x - wPx / 2, capY, wPx, capH, wPx * 0.34); ctx.fill();
    ctx.strokeStyle = 'rgba(170,250,255,' + (0.55 + 0.35 * pulse).toFixed(3) + ')';
    ctx.lineWidth = Math.max(1.2, hPx * 0.03);
    rr(ctx, x - wPx / 2, capY, wPx, capH, wPx * 0.34); ctx.stroke();
    ctx.strokeStyle = 'rgba(200,250,255,.55)';
    ctx.lineWidth = Math.max(1, hPx * 0.018);
    ctx.beginPath();
    for (var bi = 1; bi < 4; bi++) {
      var bx = x - wPx / 2 + wPx * bi / 4;
      ctx.moveTo(bx, capY + hPx * 0.06); ctx.lineTo(bx, capY + capH - hPx * 0.04);
    }
    ctx.moveTo(x - wPx / 2 + 2, capY + capH * 0.52);
    ctx.lineTo(x + wPx / 2 - 2, capY + capH * 0.52);
    ctx.stroke();
    /* B(심층2-2): 균열선 — 단계(75/50/25%)마다 가지가 늘어난다.
       좌표는 캡슐 상대 고정값이라 흔들려도 유리에 붙어 다닌다 */
    var cStage = c.crackStage || 0;
    if (cStage > 0) {
      ctx.strokeStyle = 'rgba(240,255,255,.9)';
      ctx.lineWidth = Math.max(1, hPx * 0.016);
      ctx.beginPath();
      var cx0 = x - wPx * 0.18, cy0 = capY + capH * 0.34;
      ctx.moveTo(cx0, cy0); ctx.lineTo(cx0 + wPx * 0.14, cy0 + capH * 0.16);
      ctx.lineTo(cx0 + wPx * 0.05, cy0 + capH * 0.32);
      if (cStage >= 2) {
        ctx.moveTo(cx0, cy0); ctx.lineTo(cx0 - wPx * 0.20, cy0 + capH * 0.10);
        ctx.lineTo(cx0 - wPx * 0.26, cy0 + capH * 0.26);
        ctx.moveTo(cx0 + wPx * 0.14, cy0 + capH * 0.16); ctx.lineTo(cx0 + wPx * 0.30, cy0 + capH * 0.24);
      }
      if (cStage >= 3) {
        ctx.moveTo(cx0, cy0); ctx.lineTo(cx0 + wPx * 0.04, cy0 - capH * 0.20);
        ctx.lineTo(cx0 + wPx * 0.18, cy0 - capH * 0.30);
        ctx.moveTo(cx0 + wPx * 0.05, cy0 + capH * 0.32); ctx.lineTo(cx0 - wPx * 0.10, cy0 + capH * 0.46);
        ctx.moveTo(cx0 - wPx * 0.20, cy0 + capH * 0.10); ctx.lineTo(cx0 - wPx * 0.34, cy0 - capH * 0.02);
      }
      ctx.stroke();
    }
    /* 라벨 + HP 바 — 게이트 배지와 겹치지 않게 캡슐 바로 위 작은 알약 */
    if (hPx > 20) {  /* C(6차): 스폰 직후부터 라벨 표시(종전 30은 한참 뒤에야 떴다) */
      var fs = clamp(hPx * 0.20, 10, 17);
      ctx.font = '900 ' + fs.toFixed(0) + 'px "Pretendard","Noto Sans KR",system-ui,sans-serif';
      /* C(7차): 게이트 뒤 캡슐은 탄이 게이트에 먼저 닿아 지금은 깰 수 없음을
         라벨로 알리고(레인을 옮겨 조준을 바꾸는 헛수고 방지), '곧 지나감'은
         고정 z가 아니라 실제 남은 시간(난이도 속도 무관 약 2초)으로 판정한다 */
      var cageEta = (c.z - (G.zSquad + 40)) / Math.max(1, S.speed * 0.50);
      /* B(심층2-2): 맞기 시작하면 남은 HP를 숫자로 — 얇은 바만으로는
         '몇 발 더'인지 셀 수 없었다 */
      /* D(10x r4): HP는 맞기 전부터 보여 준다. 종전에는 첫 발을 맞힌 뒤에야
         HP 숫자가 떠서, 쏠지 말지 판단하는 순간에는 몇 발이 필요한지
         알 수 없었다(얇은 바만으로는 셀 수 없다). '곧 지나감'에도 남은
         HP를 붙여 마지막 순간 포기/집중 판단을 숫자로 하게 한다 */
      var hpTxt = ' · HP ' + Math.max(0, Math.ceil(c.hp));
      var label = (S.phase === 'gate' && c.z > S.gateZ + 40) ? '🛟 +' + c.val + ' 게이트 뒤' + hpTxt
        : (cageEta <= 2 ? '🛟 +' + c.val + ' 곧 지나감' + hpTxt
          : '🛟 +' + c.val + ' 구조' + hpTxt);
      var tw = measureW(label) + fs * 0.9;
      ctx.fillStyle = 'rgba(6,26,36,.92)';
      rr(ctx, x - tw / 2, capY - fs * 1.55, tw, fs * 1.35, fs * 0.6); ctx.fill();
      ctx.strokeStyle = 'rgba(120,240,255,.85)'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#d8fbff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, x, capY - fs * 0.86);
      var bw = wPx * 0.9, bh = clamp(hPx * 0.07, 4, 7);
      ctx.fillStyle = 'rgba(6,10,20,.92)';
      rr(ctx, x - bw / 2, capY - fs * 0.12, bw, bh, bh / 2); ctx.fill();
      ctx.fillStyle = hpK <= 0.25 ? 'rgba(255,220,140,.95)' : 'rgba(120,240,255,.95)';
      if (bw * hpK > 0.5) { rr(ctx, x - bw / 2, capY - fs * 0.12, bw * hpK, bh, bh / 2); ctx.fill(); }
      /* B(심층2-2): HP 바에 4등분 눈금 — 균열 단계와 같은 경계가 보인다 */
      ctx.strokeStyle = 'rgba(6,10,20,.85)'; ctx.lineWidth = 1;
      ctx.beginPath();
      for (var tickI = 1; tickI < 4; tickI++) {
        var tickX = x - bw / 2 + bw * tickI / 4;
        ctx.moveTo(tickX, capY - fs * 0.12); ctx.lineTo(tickX, capY - fs * 0.12 + bh);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ══════════════ 함정 그리기 — 회전 톱니 / 바닥 전기 가시 ══════════════ */
  function drawTrap(t, tm) {
    var p = proj(t.x, 0, t.z);
    var s = p.s;
    var w = t.wHalf * 2 * s;
    if (w < 5) return;
    var x = p.x, y = p.y;
    var hot = t.hitT > 0;
    var danger = '255,74,90';
    ctx.save();
    /* D(10x r4): 페이드인을 앞당긴다(z 2240→1820). 종전에는 스폰 상한
       z 2050에서 알파 0.08이라 예고 띠·라벨·초 표시가 사실상 안 보였고,
       완전 표시(z 1700)까지 소리 팬만으로 방향을 알아야 했다. 예고 요소는
       팝인 완화보다 가시성이 우선 — 스폰 직후 알파 약 0.45에서 시작한다 */
    ctx.globalAlpha = clamp((2240 - t.z) / 420, 0, 1);
    /* 바닥 경고 발광 */
    var gg = ctx.createRadialGradient(x, y, 1, x, y, w * 0.86);
    gg.addColorStop(0, 'rgba(' + danger + ',' + (hot ? 0.52 : 0.24).toFixed(3) + ')');
    gg.addColorStop(1, 'rgba(' + danger + ',0)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.86, Math.max(3, w * 0.24), 0, 0, 6.2832);
    ctx.fill();

    /* 바닥 위험 표식 — 적색 사선 밴드 */
    var l1 = proj(t.x - t.wHalf, 0, t.z - 46), r1 = proj(t.x + t.wHalf, 0, t.z - 46);
    var l2 = proj(t.x - t.wHalf, 0, t.z + 46), r2 = proj(t.x + t.wHalf, 0, t.z + 46);
    quad(l1, l2, r2, r1, 'rgba(78,8,16,.55)');
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(l1.x, l1.y); ctx.lineTo(l2.x, l2.y); ctx.lineTo(r2.x, r2.y); ctx.lineTo(r1.x, r1.y);
    ctx.closePath(); ctx.clip();
    ctx.strokeStyle = 'rgba(255,120,110,' + (0.30 + 0.22 * Math.sin(tm * 6 + t.ph)).toFixed(3) + ')';
    ctx.lineWidth = Math.max(2, w * 0.05);
    ctx.beginPath();
    for (var ox = -w; ox < w * 2; ox += w * 0.22) {
      ctx.moveTo(l1.x + ox, l1.y); ctx.lineTo(l1.x + ox + w * 0.28, l2.y);
    }
    ctx.stroke();
    ctx.restore();

    /* C: ② 함정 예고 구간 — 플레이어 쪽 바닥에 붉은 예고 띠를 길게 깔고
       도착까지 남은 초를 적는다. 어느 레인이 위험한지 게이트를 보기 전에 알 수 있다. */
    /* C(6차): 예고 띠·라벨은 캠페인 ② 이후만이 아니라 함정이 나오는 모든
       모드에서 보여 준다. 긴급(1.2초 이내)이거나 지금 그 레인에 서 있으면
       띠를 진하게 하고 반대쪽 안전 레인을 초록으로 함께 칠한다. */
    if (!t.done && t.z > G.zSquad + 60) {
      var eta0 = Math.max(0, (t.z - G.zSquad) / Math.max(1, S.speed));
      var hitHalf = t.wHalf * 0.62 + 6;
      var inLane = Math.abs(S.px - t.x) < hitHalf;
      /* C(7차): 관성·버튼 이동의 예상 정지 위치까지 봐서 '이대로면 위험'을
         현재 위치보다 먼저 알린다 — 게이트 조준 표시와 같은 기준(steerAimX) */
      var willLane = Math.abs(steerAimX() - t.x) < hitHalf;
      var urgent = eta0 <= 1.2;
      var tz0 = Math.max(G.zSquad + 30, t.z - 560);
      var q1 = proj(t.x - t.wHalf, 0, tz0), q2 = proj(t.x + t.wHalf, 0, tz0);
      var q3 = proj(t.x + t.wHalf, 0, t.z - 52), q4 = proj(t.x - t.wHalf, 0, t.z - 52);
      var blink2 = (urgent || inLane || willLane ? 0.20 : 0.10) + 0.07 * Math.sin(tm * (urgent ? 11 : 6) + t.ph);
      if (urgent || inLane || willLane) {
        /* C(7차): 안전 레인도 붉은 예고 띠와 같은 길이로 깐다 — 종전에는 함정
           깊이의 작은 패치뿐이라 먼 곳에서 어느 쪽으로 붙어야 할지 약했다 */
        var sx0 = -t.x;
        var s1 = proj(sx0 - t.wHalf, 0, tz0), s2 = proj(sx0 + t.wHalf, 0, tz0);
        var s3 = proj(sx0 + t.wHalf, 0, t.z - 52), s4 = proj(sx0 - t.wHalf, 0, t.z - 52);
        quad(s1, s4, s3, s2, 'rgba(80,255,170,.13)');
        ctx.strokeStyle = 'rgba(110,255,190,.38)';
        ctx.lineWidth = Math.max(1.2, w * 0.025);
        ctx.beginPath();
        ctx.moveTo(s1.x, s1.y); ctx.lineTo(s4.x, s4.y);
        ctx.moveTo(s2.x, s2.y); ctx.lineTo(s3.x, s3.y);
        ctx.stroke();
      }
      quad(q1, q4, q3, q2, 'rgba(255,74,90,' + (blink2 * 0.55).toFixed(3) + ')');
      /* B(심층2-2): 실제 판정 폭(hitHalf) 코어를 진하게 따로 깐다.
         종전 예고 띠는 시각 폭(wHalf) 전체가 같은 농도라, 띠 가장자리에
         서면 라벨은 '안전'인데 발밑은 붉어 서로 거짓말을 했다.
         옅은 바깥 = 여유 구간, 진한 코어 = 밟으면 맞는 구간 */
      var c1 = proj(t.x - hitHalf, 0, tz0), c2 = proj(t.x + hitHalf, 0, tz0);
      var c3 = proj(t.x + hitHalf, 0, t.z - 52), c4 = proj(t.x - hitHalf, 0, t.z - 52);
      quad(c1, c4, c3, c2, 'rgba(255,60,80,' + Math.min(0.42, blink2 + 0.14).toFixed(3) + ')');
      ctx.strokeStyle = 'rgba(255,150,140,' + (0.55 + 0.3 * Math.sin(tm * 6 + t.ph)).toFixed(3) + ')';
      ctx.lineWidth = Math.max(1.2, w * 0.025);
      ctx.beginPath();
      ctx.moveTo(c1.x, c1.y); ctx.lineTo(c4.x, c4.y);
      ctx.moveTo(c2.x, c2.y); ctx.lineTo(c3.x, c3.y);
      ctx.stroke();
      /* B(심층2-2): 긴급·위협 시 안전 레인 쪽으로 흐르는 셰브론 —
         '반대쪽으로!' 문구를 읽지 않아도 이동 방향이 몸으로 읽힌다 */
      if (urgent || inLane || willLane) {
        var dirS = t.x < 0 ? 1 : -1;
        ctx.fillStyle = 'rgba(140,255,190,.85)';
        for (var chI = 0; chI < 3; chI++) {
          var chZ = tz0 + ((tm * 340 + chI * 190) % Math.max(120, (t.z - 52) - tz0));
          var chP = proj(-t.x, 0, chZ);
          var chS = Math.max(5, 26 * chP.s);
          ctx.beginPath();
          ctx.moveTo(chP.x + dirS * chS, chP.y);
          ctx.lineTo(chP.x - dirS * chS * 0.4, chP.y - chS * 0.55);
          ctx.lineTo(chP.x - dirS * chS * 0.4, chP.y + chS * 0.55);
          ctx.closePath(); ctx.fill();
        }
      }
      if (w > 22) {  /* C(6차): 멀리서부터 어느 쪽·몇 초인지 읽히게 */
        var tfs = clamp(w * (urgent || inLane || willLane ? 0.22 : 0.20), 11, 19);
        var tlabel = (inLane ? '⚠ 지금 위험 · ' : (willLane ? '⚠ 이대로면 위험 · ' : '')) + (t.x < 0 ? '왼쪽 함정 ' : '오른쪽 함정 ') +
          eta0.toFixed(1) + '초' + (urgent || inLane || willLane ? ' — 반대쪽으로!' : '');
        ctx.font = '900 ' + tfs.toFixed(0) + 'px "Pretendard","Noto Sans KR",system-ui,sans-serif';
        var ttw = measureW(tlabel) + tfs * 0.9;
        var txx = clamp(x, ttw / 2 + 4, Math.max(ttw / 2 + 4, W - ttw / 2 - 4));
        var tyy = Math.max(4, y - w * (t.kind === 'saw' ? 0.88 : 1.16) - tfs * 1.9);
        ctx.fillStyle = 'rgba(40,6,12,.92)';
        rr(ctx, txx - ttw / 2, tyy, ttw, tfs * 1.4, tfs * 0.6); ctx.fill();
        ctx.strokeStyle = urgent || inLane || willLane ? 'rgba(255,90,90,1)' : 'rgba(255,120,110,.9)';
        ctx.lineWidth = urgent || inLane || willLane ? 2 : 1.2; ctx.stroke();
        ctx.fillStyle = '#ffd9dc'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(tlabel, txx, tyy + tfs * 0.72);
      }
    }

    if (t.kind === 'saw') {
      /* 회전 톱니바퀴 — 원근으로 납작해진 원판 + 이빨 */
      var R = w * 0.46, cy = y - R * 0.66;
      /* 받침대 — 어두운 금속 + 붐은 빨간 테두리 */
      ctx.fillStyle = 'rgba(14,18,28,.95)';
      ctx.beginPath();
      ctx.ellipse(x, cy + R * 0.42, R * 0.72, R * 0.3, 0, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = 'rgba(255,86,104,' + (0.55 + 0.3 * Math.sin(tm * 6 + t.ph)).toFixed(3) + ')';
      ctx.lineWidth = Math.max(1.2, R * 0.07); ctx.stroke();
      ctx.fillStyle = 'rgba(18,24,36,.92)';
      rr(ctx, x - R * 0.2, cy + R * 0.2, R * 0.4, Math.max(2, y - cy - R * 0.2), 2); ctx.fill();
      ctx.save();
      ctx.translate(x, cy);
      ctx.scale(1, 0.62);
      ctx.rotate(t.spin);
      var teeth = 12, RR = R * 1.16;
      ctx.beginPath();
      for (var i = 0; i < teeth; i++) {
        var a0 = (i / teeth) * 6.2832, a1 = ((i + 0.5) / teeth) * 6.2832, a2 = ((i + 1) / teeth) * 6.2832;
        if (i === 0) ctx.moveTo(Math.cos(a0) * R, Math.sin(a0) * R);
        else ctx.lineTo(Math.cos(a0) * R, Math.sin(a0) * R);
        ctx.lineTo(Math.cos(a1) * RR, Math.sin(a1) * RR);
        ctx.lineTo(Math.cos(a2) * R, Math.sin(a2) * R);
      }
      ctx.closePath();
      /* E(7차·성능): 톱니 금속 그라데이션은 hot 여부 2종뿐이라 단위 캐시.
         경로는 회전 변환으로 이미 고정됐고, 칠할 때 R 스케일만 얹는다. */
      var mg = unitGrad(hot ? 'sawHot' : 'saw', function () {
        var g2 = ctx.createLinearGradient(-1, -1, 1, 1);
        g2.addColorStop(0, hot ? '#fff6f6' : '#e2eaf4');
        g2.addColorStop(0.45, '#8b9cb4');
        g2.addColorStop(1, '#2c3748');
        return g2;
      });
      ctx.save();
      ctx.scale(R, R);
      ctx.fillStyle = mg; ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,96,116,.85)';
      ctx.lineWidth = Math.max(1.4, R * 0.10); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, R * 0.32, 0, 6.2832);
      ctx.fillStyle = '#1d242f'; ctx.fill();
      ctx.strokeStyle = 'rgba(255,206,120,.95)'; ctx.lineWidth = Math.max(1, R * 0.07); ctx.stroke();
      /* 회전 스포크 — 돌고 있음이 보이게 */
      ctx.strokeStyle = 'rgba(255,255,255,.35)';
      ctx.lineWidth = Math.max(1, R * 0.05);
      ctx.beginPath();
      for (var sp = 0; sp < 4; sp++) {
        var sa = sp * 1.5708;
        ctx.moveTo(Math.cos(sa) * R * 0.36, Math.sin(sa) * R * 0.36);
        ctx.lineTo(Math.cos(sa) * R * 0.9, Math.sin(sa) * R * 0.9);
      }
      ctx.stroke();
      ctx.restore();
    } else {
      /* 바닥 전기 가시 — 철판 + 솟은 침 + 감전 스파크 */
      var pw = w * 0.96, ph = Math.max(5, w * 0.34);
      var px0 = x - pw / 2, py0 = y - ph;
      ctx.fillStyle = 'rgba(34,8,14,.96)';
      rr(ctx, px0, py0, pw, ph, ph * 0.18); ctx.fill();
      ctx.strokeStyle = 'rgba(255,96,116,.9)';
      ctx.lineWidth = Math.max(1.2, w * 0.028); ctx.stroke();
      var spikeN = 7;
      for (var k = 0; k < spikeN; k++) {
        var sx = px0 + pw * (k + 0.5) / spikeN;
        var sh = ph * (1.5 + 0.55 * Math.sin(tm * 5 + k * 1.7));
        ctx.beginPath();
        ctx.moveTo(sx - pw * 0.066, py0);
        ctx.lineTo(sx, py0 - sh);
        ctx.lineTo(sx + pw * 0.066, py0);
        ctx.closePath();
        /* E(7차·성능): 가시 7개가 매 프레임 같은 스톱을 재생성하던 것을
           단위 그라데이션 1개로 공유한다. */
        var sg3 = unitGrad('spike', function () {
          var g2 = ctx.createLinearGradient(0, 0, 0, 1);
          g2.addColorStop(0, '#ffffff');
          g2.addColorStop(1, '#9fb4cc');
          return g2;
        });
        ctx.save();
        ctx.translate(0, py0 - sh); ctx.scale(1, sh);
        ctx.fillStyle = sg3; ctx.fill();
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,140,150,.75)'; ctx.lineWidth = 1; ctx.stroke();
      }
      /* 감전 아크 — 침 사이를 잇는 번개 */
      ctx.strokeStyle = 'rgba(160,240,255,' + (0.55 + 0.4 * Math.sin(tm * 13 + t.ph)).toFixed(3) + ')';
      ctx.lineWidth = Math.max(1, w * 0.018);
      ctx.beginPath();
      for (var q = 0; q < 3; q++) {
        var ax = px0 + pw * (0.2 + q * 0.3), ay = py0 - ph * 0.5;
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax + pw * 0.06, ay - ph * 1.0);
        ctx.lineTo(ax - pw * 0.04, ay - ph * 1.7);
        ctx.lineTo(ax + pw * 0.07, ay - ph * 2.4);
      }
      ctx.stroke();
    }

    /* 경고 삼각 표지 — 장애물 바로 위에 (멈리서도 한눈에) */
    if (w > 14) {
      var wy = y - w * (t.kind === 'saw' ? 0.88 : 1.16) - 4;
      var size = Math.max(6, w * 0.19);
      var blink = 0.55 + 0.45 * Math.sin(tm * 7 + t.ph);
      ctx.beginPath();
      ctx.moveTo(x, wy - size);
      ctx.lineTo(x + size * 0.95, wy + size * 0.6);
      ctx.lineTo(x - size * 0.95, wy + size * 0.6);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,190,60,' + (0.7 + 0.25 * blink).toFixed(3) + ')';
      ctx.fill();
      ctx.strokeStyle = 'rgba(80,26,0,.9)';
      ctx.lineWidth = Math.max(1, size * 0.13); ctx.stroke();
      ctx.fillStyle = '#2a1000';
      ctx.font = '900 ' + (size * 1.2).toFixed(0) + 'px ui-monospace, Menlo, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('!', x, wy + size * 0.08);
    }
    ctx.restore();
  }

  /* 🚀 바주카 탄 — 주황 화염 꼬리를 끌고 직진 */
  function drawRockets() {
    if (!S.rockets.length) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < S.rockets.length; i++) {
      var r = S.rockets[i];
      var head = proj(r.x, r.y || 0, r.z);
      var tail = proj(r.x, r.y || 0, Math.max(G.zSquad + 30, r.z - 340));
      var tx = tail.x, ty = tail.y, hx = head.x, hy = head.y, hs = head.s;  /* 7차: 미정의 tx/hx 참조로 바주카 프레임이 깨지던 기존 버그 수정 */
      var g = ctx.createLinearGradient(tx, ty, hx, hy);
      g.addColorStop(0, 'rgba(255,110,40,0)');
      g.addColorStop(0.55, 'rgba(255,170,80,.55)');
      g.addColorStop(1, 'rgba(255,246,214,.95)');
      ctx.strokeStyle = g;
      ctx.lineWidth = Math.max(2, 10 * hs);
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
      glowOrb(hx, hy, Math.max(6, 28 * hs), '255,180,110', 0.5);
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath(); ctx.arc(hx, hy, Math.max(1.6, 4 * hs), 0, 6.2832); ctx.fill();
    }
    ctx.restore();
  }

  /* 분대 자리 계산 — 화면 하단 레인 안의 원근 종대.
     앞줄 2 · 뒷줄로 갈수록 작고 높게 앉힌다. 뒷줄의 머리는 앞줄 머리 위로
     올라가므로 서로 가리지 않는다. */

  /* 부대 전체 폭 상한 — 한쪽 레인 폭(G.road)의 76%.
     도로를 다 덮으면 왼쪽/오른쪽 레인 구분이 사라지고 뒤 게이트·외계 군단이 가린다. */
  var SQUAD_LANE_FILL = 0.76;  /* B(탑로드): 28기 밀집 대형이 레인 안에서 커 보이게 — 폭 상한 자체는 유지 */  /* v105: 폭 상한 실제 강제 */  /* v104: 대형이 게이트보다 넓지 않게 */  /* v102: 대형이 커지는 인상 */   /* v2.2: 대형 전체 폭이 레인 폭의 92%를 넘지 않게 */
  /* A(10x r3): 병사 간격 — 종전 step<스프라이트 폭(밀집 0.90)이라 이웃끼리
     폭의 10%씩 겹쳐 개체 경계가 사라졌다. 중심 간격을 폭 이상으로 벌려
     최소한 실루엣 사이에 틈이 생기게 한다(6열 1.00=맞닿음, 5열 1.03,
     그 외 1.06~1.08). 대가로 폭 상한(squadFit)이 걸리는 세로 화면에서는
     개체 높이가 열 수에 따라 약 4~11% 줄어든다 — 뭉친 큰 덩어리보다
     읽히는 개체가 우선이라는 판단이다. 판정·탄줄기·게이트 HP는 무변경. */
  var SQUAD_STEP = 1.08;
  function squadStepK(vis) {
    return vis.cols >= 6 ? 1.00 : (vis.cols === 5 ? 1.03
      : (vis.tier === 2 ? 1.06 : SQUAD_STEP));
  }

  /* 레인 폭에 맞춘 유닛 크기 — 대형 폭이 레인 안에 쏙 들어오는 최대치.
     넓은 PC 화면에서도 같은 비율을 유지해 레인 구분이 흐려지지 않는다. */
  function squadFit(vis) {
    var spr = spriteOf(vis.kind);
    var ratio = (spr && spr.h) ? spr.w / spr.h : 0.78;
    /* F(성능): 입력(vis·도로 폭·화면 높이·스프라이트 비율)이 같으면 결과도 같다.
       clampPX가 행마다(8회/프레임) 부르는 경로라 vis 객체에 붙여 재사용한다.
       스프라이트 로드로 ratio가 바뀌면 키가 달라져 자동으로 다시 계산된다 */
    var fc = vis._fitCache;
    if (fc && fc.road === G.road && fc.h === H && fc.scl === G.scl && fc.ratio === ratio) return fc.fit;
    var cols = vis.cols || (vis.rows && vis.rows[0]) || 2;
    var stepK = squadStepK(vis);  /* B(탑로드) */
    var spanK = (cols - 1) * stepK + 1;
    var laneW = Math.max(48, G.road);
    var fill = vis.tier === 2 ? 0.72 : SQUAD_LANE_FILL;  /* B(탑로드): 메카도 폭 상한 안 */
    var hW = laneW * fill / (ratio * spanK);
    var hCap = H * 0.108 * (G.scl || 1);
    /* v105: 최소 크기 보장이 폭 상한을 깨던 문제 제거 — 폭 상한이 항상 우선 */
    var h = Math.min(hW, hCap);
    var fit = { h: h, w: h * ratio, span: h * ratio * spanK, ratio: ratio };
    vis._fitCache = { road: G.road, h: H, scl: G.scl, ratio: ratio, fit: fit };
    return fit;
  }

  var SQUAD_DEPTH = [1, 0.95, 0.90, 0.86, 0.82, 0.78, 0.74, 0.70];  /* B(탑로드): 6줄까지 원근 축소 */
  function squadLayout(vis, x0, y0, rowXs) {
    /* C(10x r5·성능): squadSlots(vis, vis.count)는 rows 합이 count라 항상
       행별 인원이 rows 그대로다 — 슬롯 객체 배열을 만들지 않고 rows를 직접
       읽는다. 깊이 표도 상수로 빼 프레임마다 배열을 만들지 않는다 */
    var depth = SQUAD_DEPTH;
    var fit = squadFit(vis);
    var base = fit.h;
    /* B(탑로드): 줄이 많을수록 간격을 좁혀 대형 머리 높이가 게이트 배지 띠로
       치솟지 않게 한다 (28기 6줄도 종전 15기 대형과 비슷한 높이)
       A(10x r3): 행 간격을 0.02~0.04씩 넓혀 뒷줄 머리가 앞줄 어깨 위로
       더 드러나게 한다. 간격 확대(stepK)로 개체가 작아진 만큼 대형 전체
       높이는 종전과 비슷하거나 오히려 낮아져 배지 띠 침범은 늘지 않는다. */
    var rowGap = base * (vis.rows.length >= 6 ? 0.56 : (vis.rows.length === 5 ? 0.60
      : (vis.tier === 2 ? 0.70 : (vis.tier === 1 ? 0.67 : 0.64))));
    var ratio = fit.ratio;
    var out = [], idx = 0;
    var stepK2 = squadStepK(vis);
    /* v105: 게이트 접근 시 대형이 게이트 안으로 모이는 압축 연출 (행 공통) */
    var squeeze = (S && S.phase === 'gate' && S.gateZ !== undefined)
      ? clamp(0.74 + 0.26 * clamp((S.gateZ - G.zPass) / 520, 0, 1), 0.74, 1) : 1;
    for (var si = vis.rows.length - 1; si >= 0; si--) {
      var r = si, cnt = vis.rows[si];
      var sc = depth[r] || 0.8;
      var h = base * sc;
      var step = h * ratio * stepK2;  /* B(탑로드): squadFit과 같은 간격 */
      var rx = (rowXs && rowXs[r] !== undefined) ? rowXs[r] : x0;
      /* v105: 스네이크 추종이 대형 전체 폭을 상한 밖으로 벌리지 않게 행 중심 편차 제한 */
      rx = clamp(rx, x0 - fit.span * 0.10, x0 + fit.span * 0.10);  /* v106: 행 편차 축소 */
      var stag = vis.rows.length > 1 ? (r % 2 ? step * 0.19 : -step * 0.19) : 0;
      for (var c = 0; c < cnt; c++) {
        /* A(10x r3): 행 엇갈림 — 종전 홀수 행만 +0.18칸이라 뒷줄이 앞줄
           바로 뒤에 거의 정렬돼 머리가 앞줄 머리에 붙어 보였다(주석의
           '반 칸'과도 달랐다). 짝·홀 행을 ±0.19칸씩 반대쪽으로 밀어
           행 사이 상대 엇갈림을 0.38칸으로 키우되, 대형 중심은 그대로
           둔다. 가장자리 초과분(0.19칸≈대형 폭의 7% 이내)은 기존
           스네이크 행 편차 허용치(span의 10%) 안이다.
           한 줄뿐인 소규모 분대는 엇갈릴 뒷줄이 없으므로 중심을 지킨다. */
        var ux = rx + ((c - (cnt - 1) / 2) * step + stag) * squeeze;
        out.push({ x: ux, y: y0 - r * rowGap, h: h, w: h * ratio, row: r, col: c, cols: cnt, i: idx++ });  /* B6: 열 정보 — 물결 위상·합류 배정에 사용 */
      }
    }
    return out;
  }

  /* 스네이크 물결 — 줄마다 시차를 두고 출발 (v103: 대형 4줄 이상도 추종 — 뒷줄 순간이동 버그 수정) */
  var ROW_DELAY = [0, 0.062, 0.116, 0.166, 0.212, 0.254, 0.292, 0.328];  /* B(탑로드): 6줄+ 스네이크 */
  function pushXHist() {
    var h = S.xHist;
    /* F(성능): 매 프레임 객체 1개 할당 + shift()의 배열 밀기를 없앤다. 만료된
       맨 앞 레코드를 꺼내 새 값으로 바꿔 뒤에 붙이면 최종 (t,x) 열은 기존과 같다 */
    var rec = (h.length > 2 && S.elapsed - h[0].t > 0.45) ? h.shift() : { t: 0, x: 0 };
    rec.t = S.elapsed; rec.x = S.viewX;
    h.push(rec);
    while (h.length > 2 && S.elapsed - h[0].t > 0.45) h.shift();
    var lim = clampPXLimit();  /* 행마다 squadFit을 다시 구하지 않는다 */
    var scan = h.length - 1;   /* ROW_DELAY가 커질수록 찾는 위치는 앞으로만 이동한다 */
    for (var r = 0; r < 8; r++) {
      var sx = S.viewX;
      if (r > 0) {
        var want = S.elapsed - ROW_DELAY[r];
        while (scan > 0 && h[scan].t > want) scan--;
        if (h[scan].t <= want) sx = h[scan].x;
      }
      S.rowXPrev[r] = S.rowX[r];
      S.rowX[r] = clamp(sx, -lim, lim);
    }
  }
  var rowXsPool = [0, 0, 0, 0, 0, 0, 0, 0];
  function rowScreenXs() {
    /* C(10x r5·성능): 호출부는 squadLayout에 넘겨 그 자리에서 읽으므로
       배열·proj 객체를 프레임마다 만들지 않는다 */
    var sc3 = G.f / Math.max(1, G.zSquad);
    for (var r = 0; r < 8; r++) {
      var wx = (S.rowX && S.rowX[r] !== undefined) ? S.rowX[r] : S.viewX;
      rowXsPool[r] = G.cx + wx * sc3;
    }
    return rowXsPool;
  }

  function drawSquad(t, cx, baseY) {
    var base = proj(S.viewX, 0, G.zSquad);
    var x0 = (cx === undefined ? base.x : cx);
    var y0 = (baseY === undefined ? base.y : baseY);
    /* 나쁜 게이트에 들이받으면 병사가 뒤로 튕긴다 */
    if (S.recoil > 0) {
      var rk = Math.sin(clamp(S.recoil / 0.55, 0, 1) * Math.PI);
      y0 += rk * H * 0.03;
      x0 -= rk * 10 * (S.px < 0 ? -1 : 1);
    }
    var vis = squadVisual(S.squad);
    var fit = squadFit(vis);
    var units = squadLayout(vis, x0, y0, cx === undefined ? rowScreenXs() : null);

    /* 발밑 바닥 발광(분대 전체) — 대형 폭 안으로 묶어 레인 밖으로 새지 않게 */
    var gw = fit.span;
    /* E(7차·성능): 티어 색별 단위 방사 그라데이션 캐시(균일 스케일이라
       원형 그라데이션+타원 클립 모양 유지, 내경 2px는 0으로 근사). */
    var gl = unitGrad('squadGlow|' + vis.rgb, function () {
      var g2 = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g2.addColorStop(0, 'rgba(' + vis.rgb + ',.16)');
      g2.addColorStop(0.55, 'rgba(' + vis.rgb + ',.05)');
      g2.addColorStop(1, 'rgba(' + vis.rgb + ',0)');
      return g2;
    });
    ctx.save();
    ctx.translate(x0, y0);
    ctx.scale(gw * 0.78, gw * 0.78);
    ctx.fillStyle = gl;
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.68 / 0.78, 0.2 / 0.78, 0, 0, 6.2832);
    ctx.fill();
    ctx.restore();

    /* E(5차): 피격 움찔 — 맞은 반대쪽으로 밀리고 살짝 주저앉으며 기운다(표시 전용)
       B(2회차): cx가 있는 보스 화면에서도 켠다 — 종전엔 보스 반격을 맞아도
       분대가 아무 반응이 없었다. drawSquad 호출은 게이트(cx 없음)와 보스뿐이다 */
    var hurtK = S.hurtFxT > 0 ? clamp(S.hurtFxT / 0.38, 0, 1) : 0;
    if (hurtK > 0) {
      x0 -= (S.hurtFxDir || 0) * 8 * hurtK;
      y0 += 5 * hurtK;
    }
    /* A2: viewX 지연이 줄어든 만큼 기울기 계수를 올려 체감 기울기는 유지 */
    var lean = clamp((S.px - S.viewX) * 0.03, -1, 1) - (S.hurtFxDir || 0) * 0.45 * hurtK;
    /* A2(심층): 열 수 전환(표시 6→7기, 16→17기, 28→29기)에서는 대형 폭 상한
       때문에 개체 높이가 한 프레임에 14~25% 줄어, 병력이 늘었는데 대형이
       오히려 쪼그라드는 역행이 있었다. 전환 순간 옛 개체 크기에서 새 크기로
       0.38초에 걸쳐 스케일을 흘려보내면 밀집해지는 과정이 눈덩이로 읽힌다.
       폭 상한은 트윈 중 최대 16%만 일시 초과하고(팝과 같은 수준) 판정·
       clampLim은 실제 fit 그대로라 조향 범위는 변하지 않는다. */
    var fm = drawSquad._form || (drawSquad._form = { cols: vis.cols, h: fit.h, from: 1, t0: -9 });
    if (fm.cols !== vis.cols) {
      fm.from = reducedMotion() ? 1 : clamp(fm.h / Math.max(1, fit.h), 0.86, 1.16);
      fm.t0 = t; fm.cols = vis.cols;
    }
    fm.h = fit.h;
    var fk = clamp((t - fm.t0) / 0.38, 0, 1);
    var formSc = fk < 1 ? lerp(fm.from, 1, 1 - Math.pow(1 - fk, 3)) : 1;
    /* B(탑로드): 병력 급증 직후 대형이 한 번 부풀었다 가라앉는다 (표시 전용) */
    var popSc = 1;
    if (cx === undefined && S.squadPopT > 0) {
      popSc = 1 + (S.squadPopAmp || 0.07) * Math.sin(clamp(S.squadPopT / (S.squadPopDur || 0.5), 0, 1) * Math.PI);  /* B6: 카운트업과 같은 길이 */
    }
    var totalSc = formSc * popSc;
    if (totalSc !== 1) {
      for (var pk = 0; pk < units.length; pk++) {
        var pu = units[pk];
        pu.x = x0 + (pu.x - x0) * totalSc;
        pu.y = y0 + (pu.y - y0) * totalSc;
        pu.h *= totalSc; pu.w *= totalSc;
      }
    }
    /* A2(심층): 일제사격 반동 동기화 — 종전 병사 바운스(sin t*9)는 발사 박자
       (0.14초)와 무관해 총구 섬광만 번쩍이고 몸은 따로 놀았다. 박자 위상에서
       발사 후 경과를 읽어 줄·열마다 12ms씩 어긋난 반동 킥을 주면, 줄기가
       많을수록(눈덩이) 대형 전체가 한 번씩 움찔하는 화력감이 생긴다.
       탄·피해·박자는 무변경, 표시 오프셋만이다. */
    var volIv = cx === undefined ? (S.volleyIv || VOLLEY_IV) : (S.bossVolleyIv || VOLLEY_IV * 1.3);
    var volT = cx === undefined ? S.volleyT : S.bossVolleyT;
    var sinceVol = volIv - clamp(volT || 0, 0, volIv);
    var kickAmp = reducedMotion() ? 0 : clamp(vis.streams / 11, 0.35, 1);
    /* B6 밀집 가독성: 17기 이상에서는 바운스 진폭을 줄이고 위상을 줄·열
       기준으로 묶어(종전 u.i는 그리기 순서라 이웃끼리 위상이 튀었다) 대형이
       하나의 물결로 움직이게 한다. 뒷줄은 살짝 어둡게 해 앞줄이 분리돼 읽힌다. */
    var bobAmp = vis.count >= 17 ? 0.032 : 0.05;
    var marineSpr = spriteOf(vis.kind);  /* F: 병사마다 스프라이트 재조회 방지 */
    /* C1: 합류 중인 슬롯은 착지 전까지 완성형으로 서 있지 않는다. 종전에는
       병력이 확정되는 순간 새 슬롯 병사가 풀사이즈로 이미 서 있고 합류 개체가
       그 자리로 또 날아와, 눈덩이가 '이미 커진 대형 + 중복 유령'으로 읽혔다.
       새로 생긴 슬롯(fresh)만 작고 옅게 시작해 합류 진행(k)에 맞춰 자라게 하면(기존 병사는 건드리지 않음) 대형이 실제로
       차오르는 순간이 착지와 일치한다(표시 전용, 판정·병력 수치 무변경).
       대형 인원이 도중에 바뀐 경우(unitsN 불일치)는 종전대로 즉시 표시한다. */
    var joinK = null;
    if (cx === undefined && S.popcorns.length && !reducedMotion()) {
      joinK = {};
      for (var jc = 0; jc < S.popcorns.length; jc++) {
        var jp = S.popcorns[jc];
        if (!jp.fresh || jp.slot === undefined || jp.unitsN !== units.length) continue;
        var jk0 = clamp(jp.t / jp.life, 0, 1);
        if (joinK[jp.slot] === undefined || jk0 > joinK[jp.slot]) joinK[jp.slot] = jk0;
      }
    }
    /* A(10x r3): 깊이 정렬 + 그림자 분리 패스.
       종전에는 개체마다 그림자→몸통을 번갈아 그려, 앞줄 그림자(반경
       0.84w·코어 알파 .97)가 뒷줄 몸통 하반신을 덮어 발밑이 하나의
       검은 덩어리로 뭉쳤다. 또 그리기 순서가 레이아웃 순서(뒷줄→앞줄,
       행 안에서는 왼쪽→오른쪽)로 고정돼 바운스로 실제 y가 뒤집힌
       이웃끼리도 앞뒤가 어긋났다.
       이제 ① 실제 발 위치(by) 오름차순으로 정렬하고 ② 전원의 접지
       그림자를 먼저 깐 뒤 ③ 몸통을 같은 순서로 그린다. 그림자는
       바운스와 무관한 지면 y(u.y)에 고정하고 뒷줄일수록 옅게 해
       앞줄 발밑만 진하게 읽힌다. joinK 인덱스는 정렬 전 k를 보존한다. */
    /* C(10x r5·성능): render 엔트리는 풀에서 재사용한다(drawRunner ents와
       같은 방식 — 필드를 매번 전부 다시 쓰고 정렬 비교자도 그대로다) */
    var render = drawSquad._render || (drawSquad._render = []);
    var rnN = 0;
    for (var k = 0; k < units.length; k++) {
      var u = units[k];
      var ph = u.row * 1.06 + (u.col || 0) * 0.45;
      var bob = Math.abs(Math.sin(t * 9 + ph * 0.85)) * u.h * bobAmp;
      var jf = 1, ja = 1;
      if (joinK && joinK[k] !== undefined) {
        var je = joinK[k] * joinK[k] * (3 - 2 * joinK[k]);
        /* E(10x r3): 새 슬롯이 너무 옅어(0.18) 합류 개체가 닿기 전까지
           대형이 안 커진 것처럼 보였다. 시작 크기·불투명도를 올려
           차오르는 과정 자체가 보이게 한다. */
        jf = 0.45 + 0.55 * je;
        ja = 0.30 + 0.70 * je;
      }
      var kickT = sinceVol - ((u.row + (u.col || 0)) % 3) * 0.012;
      var kickY = (kickAmp && kickT >= 0) ? Math.exp(-kickT / 0.045) * u.h * 0.030 * kickAmp : 0;
      var re2 = render[rnN] || (render[rnN] = {});
      re2.u = u; re2.ph = ph; re2.jf = jf; re2.ja = ja; re2.by = u.y - bob * jf + kickY;
      rnN++;
    }
    render.length = rnN;
    render.sort(function (a, b) {
      if (a.by !== b.by) return a.by - b.by;
      if (a.u.row !== b.u.row) return b.u.row - a.u.row;
      return (a.u.col || 0) - (b.u.col || 0);
    });
    /* C(10x r5·성능): 병사마다 save/restore(최대 34기×2패스) 대신 패스 전체를
       한 번만 감싼다. 개체별로 달라지는 상태는 globalAlpha뿐이고
       drawMarine 내부 변환은 자체 save/restore로 균형이 맞으며, 폴백
       실루엣이 남기는 fillStyle도 바깥 restore가 종전과 같이 되돌린다 */
    ctx.save();
    for (var pass = 1; pass <= 2; pass++) {
      for (var ri = 0; ri < render.length; ri++) {
        var rn = render[ri], ru = rn.u;
        if (pass === 1) {
          ctx.globalAlpha = rn.ja * (1 - Math.min(0.38, ru.row * 0.075));
          drawMarine(ru.x, rn.by, ru.h * rn.jf, rn.ph, t, vis, lean, marineSpr, 1, ru.y);
        } else {
          /* 뒷줄 감광을 조금 강하게(13기→7기부터, 행당 .032→.04) —
             같은 색 스프라이트끼리 겹칠 때 앞줄이 먼저 읽힌다 */
          ctx.globalAlpha = rn.ja * (vis.count >= 7 && ru.row > 0 ? 1 - Math.min(0.20, ru.row * 0.04) : 1);
          drawMarine(ru.x, rn.by, ru.h * rn.jf, rn.ph, t, vis, lean, marineSpr, 2, ru.y);
        }
      }
    }
    ctx.restore();

    /* v114: 분대 피격 번쩍임 — 무적 시간 동안 붉은 발광+링이 깜빡이며 잦아든다 (표시 전용)
       E(5차): 실제 피해 움찔(hurtFxT) 구간에도 같은 번쩍임을 이어 붙인다 */
    if (S.invuln > 0 || hurtK > 0) {  /* B(2회차): 보스 반격 피격 번쩍임 포함 */
      var hk = Math.max(clamp(S.invuln / 0.6, 0, 1), hurtK);
      var blink = 0.55 + 0.45 * Math.sin(t * 42);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      /* E(7차·성능): 알파 배율뿐인 선형 감쇠라 단위 그라데이션+globalAlpha로
         동일하게 재현한다. 모션 축소에서는 깜빡임(blink)을 고정한다. */
      if (reducedMotion()) blink = 0.8;
      var hg = unitGrad('hurtGlow', function () {
        var g2 = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        g2.addColorStop(0, 'rgba(255,80,95,1)');
        g2.addColorStop(1, 'rgba(255,80,95,0)');
        return g2;
      });
      ctx.save();
      ctx.translate(x0, y0 - fit.h * 0.5);
      ctx.scale(gw * 0.85, gw * 0.85);
      ctx.globalAlpha = ctx.globalAlpha * clamp(0.34 * hk * blink, 0, 1);
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.ellipse(0, 0, 0.72 / 0.85, (fit.h * 0.95) / (gw * 0.85), 0, 0, 6.2832);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,120,135,' + (0.65 * hk * blink).toFixed(3) + ')';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(x0, y0, gw * (0.62 + 0.10 * (1 - hk)), gw * 0.19, 0, 0, 6.2832);
      ctx.stroke();
      ctx.restore();
    }

    if (S.muzzles && S.muzzles.length) {
      for (var mi = 0; mi < S.muzzles.length; mi++) {
        var mf = S.muzzles[mi];
        var ma = clamp(mf.life / mf.max, 0, 1);
        var mk2 = mf.k || 1;  /* B6: 줄기 수 비례 축소 계수(발사 시점 확정) */
        /* C1: 오프셋이 있는 머즐(러너 일제사격)은 현재 분대 위치(x0/y0, 반동·
           피격 밀림 포함)에 붙여 그린다. 보스전 머즐은 dx가 없어 종전 절대좌표 */
        var mfx = mf.dx !== undefined ? x0 + mf.dx : mf.x;
        var mfy = mf.dy !== undefined ? y0 + mf.dy : mf.y;
        glowOrb(mfx, mfy, Math.max(3, 13 * mf.s * mk2), vis.rgb, 0.45 * ma * mk2);
        glowOrb(mfx, mfy, Math.max(1.6, 5 * mf.s), '255,255,255', 0.85 * ma);
        /* B6: 십자 섬광을 줄기마다 45°씩 어긋나게 — 11줄기가 같은 십자로
           겹쳐 격자 무늬가 되는 것을 막고 별 모양으로 흩어진다 */
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate(mfx, mfy);  /* C1: 십자 섬광도 총구 추종 위치에 */
        ctx.rotate(mf.rot || 0);
        ctx.strokeStyle = 'rgba(255,240,200,' + (0.75 * ma * mk2).toFixed(3) + ')';
        ctx.lineWidth = Math.max(1, 2.2 * mf.s * mk2);
        var mr = Math.max(4, 15 * mf.s * mk2) * (0.7 + 0.3 * ma);
        ctx.beginPath();
        ctx.moveTo(-mr, 0); ctx.lineTo(mr, 0);
        ctx.moveTo(0, -mr * 0.8); ctx.lineTo(0, mr * 0.8);
        ctx.stroke();
        ctx.restore();
      }
    }
    /* F(7차): 돔 높이는 실제 대형 꼭대기(뒷줄 머리) 기준으로 — 종전 고정
       1.2×fit.h 돔은 다열 대형에서 뒷줄이 돔 밖으로 삐져나왔다 */
    if (S.shield || S.shieldFlash > 0 || S.shieldBreakT > 0) {
      var topY = y0 - fit.h;
      for (var tk = 0; tk < units.length; tk++) topY = Math.min(topY, units[tk].y - units[tk].h);
      drawShieldAura(x0, y0, fit, t, topY);
    }
    if (S.droneT > 0 || S.droneFadeT > 0) drawDrones(fit, x0, y0, t);
    return vis;
  }

  /* ── F(7차): 실드·드론 비주얼 ─────────────────────────────────────
     종전 실드는 타원+육각 격자뿐이라 격자가 돔 밖으로 새고, 획득·파괴가
     같은 알파 페이드였다. 종전 드론은 납작한 타원 UFO에 로터 선 하나,
     탄은 총구보다 아래에서 나왔다. 아래는 전부 표시 전용이다 —
     판정·피해·주기·지속시간은 건드리지 않는다. */

  /* 실드 파괴 연출 시작 — 피격 지점을 분대 기준 오프셋으로 저장해
     파괴 중 분대가 움직여도 금·파편이 돔에 붙어 따라간다.
     hx/hy 생략(게이트 충돌)이면 정면 위쪽을 피격점으로 본다 */
  function shieldBreakFx(hx, hy, dir) {
    if (!S) return;
    S.shieldBreakT = 0.7;
    S.shieldDeployT = 0;
    var base = proj(S.viewX || 0, 0, G.zSquad);
    S.shieldHitDX = hx === undefined ? (dir || 0) * W * 0.055 : hx - base.x;
    S.shieldHitDY = hy === undefined ? -H * 0.115 : hy - base.y;
    S.shieldHitDir = dir || 0;
    var px = base.x + S.shieldHitDX, py = base.y + S.shieldHitDY;
    ring(px, py, '#8df2df', 130);
    ring(base.x, base.y - 4, '#5fe8d8', Math.max(70, W * 0.18));
    burst(px, py, 30, '#8df2df', 1.25);
    burst(px, py, 12, '#ffffff', 0.8);
    sparks(px, py, 16, '#c8ffff', 1.5);
  }

  function hexPath(cx, cy, r) {
    ctx.beginPath();
    for (var k = 0; k < 6; k++) {
      var ang = Math.PI / 3 * k + Math.PI / 6;
      var px = cx + Math.cos(ang) * r, py = cy + Math.sin(ang) * r;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  /* 드론 한 기의 화면 포즈 — 그리기와 발사가 공유한다(총구=탄 출발점).
     호버링 위상은 S.elapsed 기준이라 일시정지 중에는 얼고, 발사 시점에도
     같은 값을 얻을 수 있다(그리기 t는 rAF 시계라 발사 쪽에서 못 쓴다) */
  function dronePose(fit, ds, x0, y0) {
    var et = S.elapsed || 0;
    var span = fit.span * 0.5 + Math.max(18, fit.w * 0.52);
    var R = Math.max(11, fit.h * 0.37);
    /* 이동 관성 — 분대가 먼저 가고 드론이 살짝 늦게 따라붙는다 */
    var lag = clamp(((S.px || 0) - (S.viewX || 0)) * 0.16, -R * 0.9, R * 0.9);
    var bob = Math.sin(et * 4.6 + ds * 1.7) * fit.h * 0.055;
    var sway = Math.sin(et * 2.3 + ds * 2.1) * R * 0.10;
    var x = x0 + ds * span - lag + sway;
    var y = y0 - fit.h * 1.46 + bob;
    var scale = 1, alpha = 1;
    /* 획득 비행 — 배럴 위치에서 슬롯으로 호를 그리며 들어온다 */
    if (S.droneDeployT > 0 && S.droneT > 0) {
      var dp = 1 - clamp(S.droneDeployT / 0.6, 0, 1);
      var ease = 1 - Math.pow(1 - dp, 3);
      x = lerp(S.droneFromX, x, ease);
      y = lerp(S.droneFromY, y, ease) - Math.sin(ease * Math.PI) * R * 1.1;
      scale = 0.55 + 0.45 * ease;
      alpha = clamp(dp * 3, 0, 1);
    }
    /* 만료 이탈 — 위로 물러나며 옅어진다(순간 소멸 방지) */
    if (S.droneT <= 0 && S.droneFadeT > 0) {
      var fp = 1 - clamp(S.droneFadeT / 0.55, 0, 1);
      y -= fp * fp * fit.h * 0.85;
      x += ds * fp * R * 0.8;
      scale = 1 - fp * 0.22;
      alpha = 1 - fp;
    }
    /* 발사 반동 — 몸체가 살짝 주저앉고 총구가 뒤로 물러난다 */
    var rec = S.droneRecoilT > 0 ? clamp(S.droneRecoilT / 0.13, 0, 1) : 0;
    y += rec * R * 0.16;
    var bank = clamp(((S.px || 0) - (S.viewX || 0)) * 0.011, -0.30, 0.30) + ds * 0.05;
    return {
      x: x, y: y, R: R * scale, bank: bank, alpha: alpha, rec: rec,
      gunX: x - ds * R * scale * 0.10,
      gunY: y - R * scale * 0.92 + rec * R * 0.30
    };
  }

  /* 🛸 지원 드론 — 분대 양옆을 따라다니며 자동 사격.
     A(10x r4): 종전 납작한 타원 동체+큰 눈+흐릿한 로터 디스크는
     글로우를 아무리 올려도 UFO 접시로 읽혔다. 동체를 앞(화면 위)이
     뾰족한 장갑 건십 실루엣으로 다시 세운다 — 좌/우 장갑판 명암,
     중앙 스파인, 어두운 캐노피, 어깨에 얹힌 쌍열 포탑, 가드 링을
     두른 로터 포드, 꼬리 쌍추진 노즐. 불투명 본체가 대비를 만들고
     글로우는 보조로만 남긴다. 총구 끝(-0.98R)·총구 중심(dronePose
     gunX/gunY)은 종전 좌표 그대로라 탄 출발점은 변하지 않는다 */
  function drawDrones(fit, x0, y0, t) {
    var et = S.elapsed || 0;
    var warn = S.droneT > 0 && S.droneT <= 1.5;   /* 만료 임박 — 칩의 soon과 같은 기준 */
    var accent = warn ? '255,176,92' : '110,225,255';
    for (var ds = -1; ds <= 1; ds += 2) {
      var pose = dronePose(fit, ds, x0, y0);
      var dx = pose.x, dy = pose.y, R = pose.R;
      if (pose.alpha <= 0.01 || R < 3) continue;
      ctx.save();
      ctx.globalAlpha = pose.alpha;

      /* 접지 그림자 + 로터 다운워시 링 — 떠 있는 높이가 읽힌다.
         획득 비행 중에는 그림자를 슬롯 아래에 남겨 착지 지점을 예고한다 */
      var shY = y0 + 3;
      var hoverK = clamp((shY - dy) / Math.max(1, fit.h * 1.6), 0, 1);
      ctx.fillStyle = 'rgba(0,0,0,' + (0.40 - 0.16 * hoverK).toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(dx, shY, R * (1.10 - 0.26 * hoverK), R * 0.27, 0, 0, 6.2832);
      ctx.fill();
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var wi = 0; wi < 2; wi++) {
        var wk = (et * 1.4 + wi * 0.5 + (ds > 0 ? 0.25 : 0)) % 1;
        ctx.globalAlpha = pose.alpha * (1 - wk) * 0.16;
        ctx.strokeStyle = '#8fd8ff';
        ctx.lineWidth = Math.max(1, R * 0.06);
        ctx.beginPath();
        ctx.ellipse(dx, shY, R * (0.62 + wk * 1.05), R * (0.16 + wk * 0.27), 0, 0, 6.2832);
        ctx.stroke();
      }
      ctx.restore();
      ctx.globalAlpha = pose.alpha;

      /* 분대와의 에너지 링크 — 동행 유닛이라는 관계가 보인다(아주 옅게) */
      if (S.droneT > 0 && S.droneDeployT <= 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(130,210,255,.14)';
        ctx.lineWidth = Math.max(1, R * 0.05);
        if (ctx.setLineDash) { ctx.setLineDash([R * 0.32, R * 0.26]); ctx.lineDashOffset = -et * R * 1.6; }
        ctx.beginPath();
        ctx.moveTo(dx - ds * R * 0.7, dy + R * 0.25);
        ctx.quadraticCurveTo(x0 + ds * fit.span * 0.42, dy + R * 0.9, x0 + ds * fit.span * 0.34, y0 - fit.h * 0.72);
        ctx.stroke();
        ctx.restore();
        ctx.globalAlpha = pose.alpha;
      }

      /* 후광은 보조로만 — 종전 2.2R·0.26 글로우가 본체를 씻어 옅게
         만들었다. 불투명 장갑이 실루엣을 세우고 후광은 가장자리만 돕는다 */
      glowOrb(dx, dy, R * 1.65, warn ? '255,190,110' : '130,210,255',
        0.15 + 0.04 * Math.sin(et * 5 + ds * 2));

      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(pose.bank);
      ctx.lineJoin = 'round';

      /* 로터 포드 — 동체 뒤층. 지지 암 + 가드 링(두꺼운 어두운 테) +
         3엽 블레이드 + 허브. 종전 흐릿한 디스크 한 장과 달리 링이
         실루엣을 잡아 밝은 배경에서도 포드가 분리돼 읽힌다 */
      for (var ps = -1; ps <= 1; ps += 2) {
        var podX = ps * R * 1.04, podY = R * 0.04;
        /* 지지 암 — 동체 어깨에서 포드로 뻗는 테이퍼 암 */
        ctx.fillStyle = '#24425f';
        ctx.beginPath();
        ctx.moveTo(ps * R * 0.40, -R * 0.24);
        ctx.lineTo(podX - ps * R * 0.10, podY - R * 0.13);
        ctx.lineTo(podX - ps * R * 0.06, podY + R * 0.16);
        ctx.lineTo(ps * R * 0.46, R * 0.14);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(190,235,255,.55)';
        ctx.lineWidth = Math.max(0.8, R * 0.04);
        ctx.beginPath();
        ctx.moveTo(ps * R * 0.42, -R * 0.22);
        ctx.lineTo(podX - ps * R * 0.10, podY - R * 0.12);
        ctx.stroke();
        /* 로터 디스크 잔상 + 블레이드 3엽 */
        ctx.fillStyle = 'rgba(170,225,255,.15)';
        ctx.beginPath();
        ctx.ellipse(podX, podY, R * 0.52, R * 0.27, 0, 0, 6.2832);
        ctx.fill();
        var ba = et * 34 * ps + ds;
        ctx.strokeStyle = 'rgba(238,250,255,.80)';
        ctx.lineWidth = Math.max(1, R * 0.085);
        ctx.lineCap = 'round';
        for (var bl = 0; bl < 3; bl++) {
          var bang = ba + bl * 2.094;
          ctx.beginPath();
          ctx.moveTo(podX, podY);
          ctx.lineTo(podX + Math.cos(bang) * R * 0.50, podY + Math.sin(bang) * R * 0.26);
          ctx.stroke();
        }
        /* 가드 링 — 어두운 테 위에 얇은 발광 테를 얹은 이중 링 */
        ctx.strokeStyle = '#14273c';
        ctx.lineWidth = Math.max(1.8, R * 0.15);
        ctx.beginPath();
        ctx.ellipse(podX, podY, R * 0.53, R * 0.29, 0, 0, 6.2832);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(' + accent + ',.65)';
        ctx.lineWidth = Math.max(0.9, R * 0.045);
        ctx.beginPath();
        ctx.ellipse(podX, podY - R * 0.035, R * 0.53, R * 0.29, 0, Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();
        /* 허브 캡 */
        var pg = ctx.createLinearGradient(podX, podY - R * 0.18, podX, podY + R * 0.18);
        pg.addColorStop(0, '#eef8ff'); pg.addColorStop(0.5, '#84bce2'); pg.addColorStop(1, '#2c4f74');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.ellipse(podX, podY, R * 0.17, R * 0.14, 0, 0, 6.2832);
        ctx.fill();
        ctx.strokeStyle = 'rgba(10,26,44,.85)';
        ctx.lineWidth = Math.max(0.8, R * 0.045);
        ctx.stroke();
        /* 포드 항법등 — 가드 링 바깥 끝, 좌우 위상을 어긋나게 */
        var nl = 0.5 + 0.5 * Math.sin(et * 6 + ps * 2.2 + ds);
        glowOrb(podX + ps * R * 0.53, podY, R * 0.26, ps < 0 ? '255,120,140' : '120,255,190', 0.22 + 0.42 * nl);
        ctx.fillStyle = ps < 0 ? '#ffb3c0' : '#b8ffd9';
        ctx.beginPath();
        ctx.arc(podX + ps * R * 0.53, podY, Math.max(1, R * 0.055), 0, 6.2832);
        ctx.fill();
      }

      /* 꼬리 쌍추진 화염 — 동체 뒤에서 노즐 두 개가 뿜는다.
         종전 중앙 콘 하나는 접시 아래 촛불처럼 보였다 */
      var flame = R * (0.42 + 0.13 * Math.sin(et * 31 + ds * 4) + pose.rec * 0.30);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var fs = -1; fs <= 1; fs += 2) {
        var fx = fs * R * 0.29;
        var fg = ctx.createLinearGradient(0, R * 0.56, 0, R * 0.56 + flame);
        fg.addColorStop(0, 'rgba(205,245,255,.90)');
        fg.addColorStop(0.45, 'rgba(110,200,255,.45)');
        fg.addColorStop(1, 'rgba(80,160,255,0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.moveTo(fx - R * 0.13, R * 0.56);
        ctx.quadraticCurveTo(fx, R * 0.56 + flame * 1.3, fx + R * 0.13, R * 0.56);
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();

      /* 동체 실루엣 — 뾰족한 기수(위=전방), 넓은 어깨, 좁아지는 꼬리.
         발광 언더스트로크 → 불투명 장갑 → 어두운 윤곽 순으로 쌓아
         어떤 배경에서도 경계가 끊기지 않는다 */
      var hull = [[0, -0.80], [0.34, -0.62], [0.62, -0.28], [0.70, 0.10],
        [0.52, 0.48], [0.30, 0.66], [-0.30, 0.66], [-0.52, 0.48],
        [-0.70, 0.10], [-0.62, -0.28], [-0.34, -0.62]];
      function hullPath() {
        ctx.beginPath();
        for (var hi = 0; hi < hull.length; hi++) {
          var hx2 = hull[hi][0] * R, hy2 = hull[hi][1] * R;
          if (hi === 0) ctx.moveTo(hx2, hy2); else ctx.lineTo(hx2, hy2);
        }
        ctx.closePath();
      }
      hullPath();
      ctx.strokeStyle = 'rgba(' + accent + ',.38)';
      ctx.lineWidth = Math.max(2, R * 0.14);
      ctx.stroke();
      var hg = ctx.createLinearGradient(0, -R * 0.80, 0, R * 0.66);
      hg.addColorStop(0, '#e6f5ff');
      hg.addColorStop(0.36, '#a9d4f2');
      hg.addColorStop(0.72, '#5d94c4');
      hg.addColorStop(1, '#2e557c');
      hullPath();
      ctx.fillStyle = hg;
      ctx.fill();
      /* 좌/우 장갑판 명암 — 광원은 좌상단. 한 장 그라데이션으로는
         안 생기는 면 분할이 입체감을 만든다 */
      ctx.fillStyle = 'rgba(255,255,255,.20)';
      ctx.beginPath();
      ctx.moveTo(0, -R * 0.80); ctx.lineTo(-R * 0.34, -R * 0.62);
      ctx.lineTo(-R * 0.62, -R * 0.28); ctx.lineTo(-R * 0.70, R * 0.10);
      ctx.lineTo(-R * 0.52, R * 0.48); ctx.lineTo(-R * 0.17, R * 0.60);
      ctx.lineTo(-R * 0.15, -R * 0.12);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(9,28,50,.30)';
      ctx.beginPath();
      ctx.moveTo(0, -R * 0.80); ctx.lineTo(R * 0.34, -R * 0.62);
      ctx.lineTo(R * 0.62, -R * 0.28); ctx.lineTo(R * 0.70, R * 0.10);
      ctx.lineTo(R * 0.52, R * 0.48); ctx.lineTo(R * 0.17, R * 0.60);
      ctx.lineTo(R * 0.15, -R * 0.12);
      ctx.closePath(); ctx.fill();
      hullPath();
      ctx.strokeStyle = 'rgba(7,22,40,.95)';
      ctx.lineWidth = Math.max(1.2, R * 0.065);
      ctx.stroke();
      /* 어깨 장갑판 + 패널 심 — 포탑이 얹히는 면을 구분한다 */
      for (var ss = -1; ss <= 1; ss += 2) {
        ctx.fillStyle = ss < 0 ? 'rgba(255,255,255,.14)' : 'rgba(9,28,50,.20)';
        ctx.beginPath();
        ctx.moveTo(ss * R * 0.62, -R * 0.28);
        ctx.lineTo(ss * R * 0.70, R * 0.10);
        ctx.lineTo(ss * R * 0.52, R * 0.48);
        ctx.lineTo(ss * R * 0.38, R * 0.30);
        ctx.lineTo(ss * R * 0.44, -R * 0.16);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(16,42,68,.55)';
        ctx.lineWidth = Math.max(0.8, R * 0.04);
        ctx.beginPath();
        ctx.moveTo(ss * R * 0.44, -R * 0.16);
        ctx.lineTo(ss * R * 0.38, R * 0.30);
        ctx.stroke();
        /* 측면 흡기구 슬릿 3줄 */
        ctx.fillStyle = 'rgba(10,28,48,.78)';
        for (var vi = 0; vi < 3; vi++) {
          rr(ctx, ss * R * 0.52 - R * 0.09, R * (0.16 + vi * 0.11), R * 0.18, R * 0.055, R * 0.025);
          ctx.fill();
        }
        /* 액센트 셰브론 — 소속 표시. 만료 임박이면 주황으로 바뀐다 */
        ctx.fillStyle = 'rgba(' + accent + ',.92)';
        ctx.beginPath();
        ctx.moveTo(ss * R * 0.47, -R * 0.30);
        ctx.lineTo(ss * R * 0.60, -R * 0.18);
        ctx.lineTo(ss * R * 0.52, -R * 0.10);
        ctx.lineTo(ss * R * 0.40, -R * 0.20);
        ctx.closePath(); ctx.fill();
      }
      /* 중앙 스파인 — 기수에서 꼬리까지 이어지는 등뼈 플레이트 */
      var spg = ctx.createLinearGradient(0, -R * 0.80, 0, R * 0.58);
      spg.addColorStop(0, '#dceffb'); spg.addColorStop(0.55, '#9cc6e6'); spg.addColorStop(1, '#5d8cb8');
      ctx.fillStyle = spg;
      ctx.beginPath();
      ctx.moveTo(0, -R * 0.80); ctx.lineTo(R * 0.12, -R * 0.34);
      ctx.lineTo(R * 0.10, R * 0.40); ctx.lineTo(0, R * 0.58);
      ctx.lineTo(-R * 0.10, R * 0.40); ctx.lineTo(-R * 0.12, -R * 0.34);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(16,42,68,.45)';
      ctx.lineWidth = Math.max(0.8, R * 0.04);
      ctx.stroke();

      /* 캐노피 — 종전 동체 절반을 차지하던 큰 눈을 어두운 유리
         캐노피+작은 센서 렌즈로 줄인다. 렌즈는 이동 방향을 따라본다 */
      var eyeX = clamp(((S.px || 0) - (S.viewX || 0)) * 0.006, -0.16, 0.16) * R;
      var cg = ctx.createLinearGradient(0, -R * 0.62, 0, R * 0.06);
      cg.addColorStop(0, '#274b6e'); cg.addColorStop(0.45, '#0d243e'); cg.addColorStop(1, '#061627');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.28, R * 0.27, R * 0.36, 0, 0, 6.2832);
      ctx.fill();
      ctx.strokeStyle = 'rgba(' + accent + ',.85)';
      ctx.lineWidth = Math.max(1, R * 0.05);
      ctx.stroke();
      glowOrb(eyeX * 0.6, -R * 0.36, R * 0.26, accent, 0.55 + pose.rec * 0.40);
      ctx.fillStyle = 'rgba(' + accent + ',.98)';
      ctx.beginPath();
      ctx.arc(eyeX * 0.6, -R * 0.36, R * (0.095 + pose.rec * 0.03), 0, 6.2832);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.95)';
      ctx.beginPath();
      ctx.arc(eyeX * 0.6 - R * 0.035, -R * 0.40, Math.max(0.7, R * 0.028), 0, 6.2832);
      ctx.fill();
      /* 캐노피 유리 반사 — 좌상단 사선 하이라이트 */
      ctx.strokeStyle = 'rgba(220,248,255,.75)';
      ctx.lineWidth = Math.max(1, R * 0.06);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.28, R * 0.20, R * 0.29, 0, Math.PI * 1.08, Math.PI * 1.48);
      ctx.stroke();

      /* 쌍열 포탑 — 어깨 위에 얹혀 기수 양옆으로 뻗는다. 종전에는
         동체 뒤에 그려져 총신 대부분이 가려졌다. 총구 끝 -0.98R와
         중심 오프셋 -ds*0.10R는 종전 그대로(dronePose gunY와 일치) */
      var gunBack = pose.rec * R * 0.20;
      for (var gs = -1; gs <= 1; gs += 2) {
        var gx = gs * R * 0.34 - ds * R * 0.10;
        /* 포신 — 어두운 본체 + 금속 하이라이트 줄 */
        ctx.fillStyle = '#1b3049';
        rr(ctx, gx - R * 0.058, -R * 0.98 + gunBack, R * 0.116, R * 0.72, R * 0.04);
        ctx.fill();
        ctx.fillStyle = 'rgba(205,238,255,.65)';
        rr(ctx, gx - R * 0.038, -R * 0.96 + gunBack, R * 0.032, R * 0.66, R * 0.016);
        ctx.fill();
        /* 머즐 브레이크 링 2개 */
        ctx.fillStyle = '#33597e';
        rr(ctx, gx - R * 0.085, -R * 0.94 + gunBack, R * 0.17, R * 0.075, R * 0.03);
        ctx.fill();
        rr(ctx, gx - R * 0.085, -R * 0.815 + gunBack, R * 0.17, R * 0.075, R * 0.03);
        ctx.fill();
        /* 포탑 하우징 — 어깨를 덮는 사다리꼴 장갑 */
        var turrG = ctx.createLinearGradient(0, -R * 0.34, 0, R * 0.10);
        turrG.addColorStop(0, '#cfeaff'); turrG.addColorStop(0.6, '#6ea3cc'); turrG.addColorStop(1, '#33597e');
        ctx.fillStyle = turrG;
        ctx.beginPath();
        ctx.moveTo(gx - R * 0.17, -R * 0.30);
        ctx.lineTo(gx + R * 0.17, -R * 0.30);
        ctx.lineTo(gx + R * 0.13, R * 0.08);
        ctx.lineTo(gx - R * 0.13, R * 0.08);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(7,22,40,.90)';
        ctx.lineWidth = Math.max(1, R * 0.05);
        ctx.stroke();
        ctx.fillStyle = 'rgba(' + accent + ',.90)';
        rr(ctx, gx - R * 0.13, -R * 0.06, R * 0.26, R * 0.055, R * 0.025);
        ctx.fill();
        /* 총구 구경 — 발사 때 번쩍인다 */
        ctx.fillStyle = pose.rec > 0.4 ? '#fff3c4' : 'rgba(' + accent + ',.95)';
        ctx.beginPath();
        ctx.ellipse(gx, -R * 0.98 + gunBack, R * 0.062, R * 0.034, 0, 0, 6.2832);
        ctx.fill();
      }

      /* 꼬리 플레이트 + 추진 노즐 — 화염의 출발점이 보인다 */
      ctx.fillStyle = '#24425f';
      ctx.beginPath();
      ctx.moveTo(-R * 0.34, R * 0.44); ctx.lineTo(R * 0.34, R * 0.44);
      ctx.lineTo(R * 0.30, R * 0.66); ctx.lineTo(-R * 0.30, R * 0.66);
      ctx.closePath(); ctx.fill();
      for (var ns2 = -1; ns2 <= 1; ns2 += 2) {
        ctx.fillStyle = '#0a1c30';
        ctx.beginPath();
        ctx.ellipse(ns2 * R * 0.29, R * 0.60, R * 0.13, R * 0.075, 0, 0, 6.2832);
        ctx.fill();
        ctx.strokeStyle = 'rgba(170,225,255,.70)';
        ctx.lineWidth = Math.max(0.8, R * 0.04);
        ctx.stroke();
        ctx.fillStyle = 'rgba(190,240,255,.95)';
        ctx.beginPath();
        ctx.ellipse(ns2 * R * 0.29, R * 0.60, R * 0.06, R * 0.035, 0, 0, 6.2832);
        ctx.fill();
      }
      /* 하부 호버 링 — 동체 아래 에너지 고리 */
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(' + accent + ',.55)';
      ctx.lineWidth = Math.max(1.1, R * 0.06);
      ctx.beginPath();
      ctx.ellipse(0, R * 0.50, R * 0.60, R * 0.19, 0, Math.PI * 0.10, Math.PI * 0.90);
      ctx.stroke();
      ctx.restore();

      /* 안테나 + 비컨 — 꼬리 옆에서 솟는다 */
      ctx.strokeStyle = 'rgba(30,56,84,.95)';
      ctx.lineWidth = Math.max(0.9, R * 0.05);
      ctx.beginPath();
      ctx.moveTo(ds * R * 0.44, R * 0.30);
      ctx.lineTo(ds * R * 0.60, -R * 0.06);
      ctx.stroke();
      var beacon = 0.5 + 0.5 * Math.sin(et * (warn ? 11 : 5.5) + ds * 2.4);
      glowOrb(ds * R * 0.60, -R * 0.08, R * 0.26, warn ? '255,150,90' : '120,230,255', 0.22 + 0.50 * beacon);
      ctx.fillStyle = warn ? '#ffb27a' : '#c9f4ff';
      ctx.beginPath();
      ctx.arc(ds * R * 0.60, -R * 0.08, Math.max(1, R * 0.06), 0, 6.2832);
      ctx.fill();
      ctx.restore();   /* 동체 변환 */

      /* 잔여 시간 아크 — 칩을 안 봐도 드론 아래에서 읽힌다 */
      if (S.droneT > 0) {
        var frac = clamp(S.droneT / DRONE_T, 0, 1);
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(20,44,70,.75)';
        ctx.lineWidth = Math.max(1.8, R * 0.13);
        ctx.beginPath();
        ctx.ellipse(dx, dy + R * 0.92, R * 0.84, R * 0.24, 0, Math.PI * 0.12, Math.PI * 0.88);
        ctx.stroke();
        ctx.strokeStyle = warn ? 'rgba(255,176,92,.98)' : 'rgba(140,220,255,.98)';
        ctx.beginPath();
        ctx.ellipse(dx, dy + R * 0.92, R * 0.84, R * 0.24, 0,
          Math.PI * (0.88 - 0.76 * frac), Math.PI * 0.88);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
  }

  /* 에너지 실드 돔 — 분대 전체를 감싸는 보호막.
     A(10x r4): 종전 돔은 전부 'lighter' 합성이라 밝은 도로·하늘 위에서
     하얗게 씻겨 옅었고, 육각 셀도 평면 격자 그대로라 구가 아니라
     타원 스티커로 읽혔다. 구조를 바꾼다 — ① 어두운 틴트 받침
     (source-over)으로 배경과 분리 ② 경도/위도 패싯 셸: 면마다
     광원·프레넬(가장자리)로 명암이 갈리는 구면 분할 ③ 어두운
     언더림+밝은 림 이중 테두리 ④ 림에 박힌 이미터 결정.
     전개 스윕·파괴 산산조각·궤도 노드는 종전 동작을 유지한다 */
  function drawShieldAura(x0, y0, fit, t, topY) {
    var breaking = !S.shield && S.shieldBreakT > 0;
    var deployP = S.shield && S.shieldDeployT > 0
      ? 1 - clamp(S.shieldDeployT / 0.55, 0, 1) : 1;
    var breakP = breaking ? 1 - clamp(S.shieldBreakT / 0.7, 0, 1) : 0;  /* 0→1 진행 */
    /* 전개 스케일 — 살짝 오버슈트했다가 자리 잡는다 */
    var dScale = deployP >= 1 ? 1
      : 0.70 + 0.30 * (1 - Math.pow(1 - deployP, 3)) + Math.sin(deployP * Math.PI) * 0.035;
    var rx = (fit.span * 0.5 + Math.max(15, fit.w * 0.40)) * dScale;
    var domeTop = Math.min(topY - fit.h * 0.20, y0 - fit.h * 1.58);
    var domeBot = y0 + fit.h * 0.18;
    var cy = (domeTop + domeBot) / 2;
    var ry = ((domeBot - domeTop) / 2) * dScale;
    cy = y0 - (y0 - cy) * dScale;
    var pulse = 0.5 + 0.5 * Math.sin(t * 3.6);
    var baseA = breaking ? (1 - breakP) : (0.86 + 0.14 * pulse);
    if (!S.shield && !breaking) baseA = clamp(S.shieldFlash / 0.6, 0, 1) * 0.85;  /* 레거시 페이드 */
    if (baseA <= 0.01 || rx < 8 || ry < 8) return;
    var hitX = x0 + clamp(S.shieldHitDX || 0, -rx, rx);
    var hitY = clamp(y0 + (S.shieldHitDY || 0), cy - ry, cy + ry);
    var shardR = Math.max(5, rx * 0.085);

    ctx.save();

    /* 지면 접지 — 어두운 밴드 위에 발광 대시 링과 방사 틱.
       돔이 땅에 박힌 자리가 보여 떠 있는 타원으로 안 읽힌다 */
    var grx = rx * (breaking ? 1 + breakP * 0.35 : 1);
    ctx.fillStyle = 'rgba(3,34,40,' + (0.38 * baseA).toFixed(3) + ')';
    ctx.beginPath();
    ctx.ellipse(x0, y0 + 3, grx * 1.02, Math.max(6, grx * 0.185), 0, 0, 6.2832);
    ctx.fill();
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(110,245,230,' + (0.78 * baseA).toFixed(3) + ')';
    ctx.lineWidth = Math.max(1.8, fit.h * 0.055);
    if (ctx.setLineDash) {
      ctx.setLineDash([grx * 0.16, grx * 0.09]);
      ctx.lineDashOffset = -t * grx * 0.55;
    }
    ctx.beginPath();
    ctx.ellipse(x0, y0 + 3, grx, Math.max(5, grx * 0.17), 0, 0, 6.2832);
    ctx.stroke();
    if (ctx.setLineDash) ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(200,255,250,' + (0.52 * baseA).toFixed(3) + ')';
    ctx.lineWidth = Math.max(1.2, fit.h * 0.038);
    ctx.beginPath();
    ctx.ellipse(x0, y0 + 3, grx * 0.85, Math.max(4, grx * 0.145), 0, 0, 6.2832);
    ctx.stroke();
    /* 방사 틱 — 링 둘레를 천천히 도는 에너지 눈금 */
    ctx.lineWidth = Math.max(1.1, fit.h * 0.034);
    for (var ti = 0; ti < 16; ti++) {
      var ta = ti * 0.3927 + t * 0.35;
      var tickA = (0.25 + 0.55 * (0.5 + 0.5 * Math.sin(ta))) * baseA;
      ctx.strokeStyle = 'rgba(170,255,250,' + tickA.toFixed(3) + ')';
      ctx.beginPath();
      ctx.moveTo(x0 + Math.cos(ta) * grx * 0.92, y0 + 3 + Math.sin(ta) * grx * 0.156);
      ctx.lineTo(x0 + Math.cos(ta) * grx * 1.05, y0 + 3 + Math.sin(ta) * grx * 0.179);
      ctx.stroke();
    }
    ctx.restore();

    /* 돔 본체 — 클리핑 안에서만 그려 셸이 밖으로 새지 않는다 */
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x0, cy, rx, ry, 0, 0, 6.2832);
    ctx.clip();
    /* ① 어두운 틴트 받침(source-over) — 밝은 배경 위에서도 돔 영역이
       분리된다. 중심은 옅게 둬 병사 얼굴이 읽히고 가장자리가 짙다 */
    var backG = ctx.createRadialGradient(x0, cy - ry * 0.15, rx * 0.15, x0, cy, rx * 1.08);
    backG.addColorStop(0, 'rgba(6,52,64,' + (0.16 * baseA).toFixed(3) + ')');
    backG.addColorStop(0.62, 'rgba(6,58,70,' + (0.24 * baseA).toFixed(3) + ')');
    backG.addColorStop(1, 'rgba(4,44,56,' + (0.42 * baseA).toFixed(3) + ')');
    ctx.fillStyle = backG;
    ctx.fillRect(x0 - rx, cy - ry, rx * 2, ry * 2);

    ctx.globalCompositeOperation = 'lighter';
    /* ② 패싯 셸 — 경도 14 × 위도 8 구면 분할. 투영점
       (rx·sin a·cos b, ry·sin b), 깊이 z=cos a·cos b.
       면 명암 = 광원(좌상단) 내적 + 프레넬(1-z)이라 중심은 맑고
       실루엣 가장자리가 빛나며, 격자 간격도 가장자리에서 좁아져
       평면 무늬가 아닌 구로 읽힌다 */
    var NA = 14, NB = 8;
    function shellPt(a, b) {
      return [x0 + rx * Math.sin(a) * Math.cos(b), cy + ry * Math.sin(b)];
    }
    ctx.lineJoin = 'round';
    for (var bi = 0; bi < NB; bi++) {
      var b0 = -Math.PI / 2 + (bi / NB) * Math.PI;
      var b1 = -Math.PI / 2 + ((bi + 1) / NB) * Math.PI;
      for (var ai = 0; ai < NA; ai++) {
        var a0 = -Math.PI / 2 + (ai / NA) * Math.PI;
        var a1 = -Math.PI / 2 + ((ai + 1) / NA) * Math.PI;
        var am = (a0 + a1) / 2, bm = (b0 + b1) / 2;
        var zm = Math.cos(am) * Math.cos(bm);              /* 1=정면 중심 0=실루엣 */
        var fres = 1 - zm;
        /* 법선·광원 내적 — 광원은 좌상단 앞쪽 */
        var lit = Math.max(0, -0.42 * Math.sin(am) * Math.cos(bm)
          - 0.58 * Math.sin(bm) + 0.70 * zm);
        var wave = 0.5 + 0.5 * Math.sin(t * 2.6 - zm * 4.6 + ai * 0.35);
        var cellA = (0.045 + 0.20 * fres * fres + 0.16 * lit + 0.045 * wave) * baseA;
        var p00 = shellPt(a0, b0), p10 = shellPt(a1, b0);
        var p11 = shellPt(a1, b1), p01 = shellPt(a0, b1);
        var ccx = (p00[0] + p11[0]) / 2, ccy = (p00[1] + p11[1]) / 2;
        if (deployP < 1) {
          var sweep = (ccy - (cy - ry)) / (ry * 2);   /* 0=꼭대기 1=바닥 */
          cellA *= clamp((deployP * 1.25 - (1 - sweep)) * 4, 0, 1);
        }
        var ox = 0, oy = 0;
        if (breaking) {
          /* 피격점에서 멀수록 늦게, 돔 바깥 방향으로 면이 떨어져 나간다 */
          var hd = Math.hypot(ccx - hitX, ccy - hitY) / Math.max(1, rx);
          var scatter = clamp(breakP * 1.5 - hd * 0.55, 0, 1);
          ox = ((ccx - x0) / rx) * scatter * rx * 0.30;
          oy = ((ccy - cy) / ry) * scatter * ry * 0.30 + scatter * scatter * ry * 0.22;
          cellA *= 1 - scatter * 0.85;
        }
        if (cellA <= 0.008) continue;
        ctx.beginPath();
        ctx.moveTo(p00[0] + ox, p00[1] + oy);
        ctx.lineTo(p10[0] + ox, p10[1] + oy);
        ctx.lineTo(p11[0] + ox, p11[1] + oy);
        ctx.lineTo(p01[0] + ox, p01[1] + oy);
        ctx.closePath();
        ctx.fillStyle = lit > 0.62
          ? 'rgba(215,255,252,' + cellA.toFixed(3) + ')'
          : 'rgba(105,242,230,' + cellA.toFixed(3) + ')';
        ctx.fill();
        ctx.strokeStyle = 'rgba(195,255,250,' + ((0.16 + 0.42 * fres) * baseA
          * (breaking ? 1 - breakP * 0.7 : 1)).toFixed(3) + ')';
        ctx.lineWidth = Math.max(1, fit.h * 0.016);
        ctx.stroke();
        /* 교차 노드 — 면 모서리마다 작은 에너지 점(격자 한 칸 걸러) */
        if (!breaking && (ai + bi) % 2 === 0 && deployP >= 1) {
          var nodeA = (0.20 + 0.45 * fres) * baseA * (0.6 + 0.4 * wave);
          ctx.fillStyle = 'rgba(230,255,253,' + nodeA.toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(p00[0], p00[1], Math.max(1, fit.h * 0.026), 0, 6.2832);
          ctx.fill();
        }
      }
    }

    /* 스페큘러 블롭 — 좌상단 광원이 셸에 맺히는 넓은 반사 */
    var specG = ctx.createRadialGradient(
      x0 - rx * 0.40, cy - ry * 0.50, 0, x0 - rx * 0.40, cy - ry * 0.50, rx * 0.58);
    specG.addColorStop(0, 'rgba(255,255,255,' + (0.20 * baseA).toFixed(3) + ')');
    specG.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = specG;
    ctx.fillRect(x0 - rx, cy - ry, rx * 2, ry * 2);
    /* 하단 에너지 풀 — 지면 링 빛이 돔 아래쪽에 고인다 */
    var poolG = ctx.createLinearGradient(0, cy + ry * 0.30, 0, cy + ry);
    poolG.addColorStop(0, 'rgba(110,245,230,0)');
    poolG.addColorStop(1, 'rgba(140,255,245,' + (0.30 * baseA).toFixed(3) + ')');
    ctx.fillStyle = poolG;
    ctx.fillRect(x0 - rx, cy, rx * 2, ry);

    /* 전개 스윕 라인 — 켜지는 경계가 빛줄기로 지나간다 */
    if (deployP < 1) {
      var sweepY = cy + ry - deployP * ry * 2;
      var sg = ctx.createLinearGradient(0, sweepY - ry * 0.16, 0, sweepY + 2);
      sg.addColorStop(0, 'rgba(190,255,250,0)');
      sg.addColorStop(1, 'rgba(220,255,252,.55)');
      ctx.fillStyle = sg;
      ctx.fillRect(x0 - rx, sweepY - ry * 0.16, rx * 2, ry * 0.16 + 2);
    }
    ctx.restore();   /* 클리핑 해제 */

    /* ③ 림 — 어두운 언더림(source-over)이 밝은 테두리를 받쳐
       실루엣이 배경에 녹지 않는다. 파괴 중에는 구간이 끊어진다 */
    ctx.save();
    ctx.lineCap = 'round';
    var rimG = ctx.createLinearGradient(0, cy - ry, 0, cy + ry);
    rimG.addColorStop(0, 'rgba(240,255,254,' + (0.98 * baseA).toFixed(3) + ')');
    rimG.addColorStop(0.55, 'rgba(150,250,240,' + (0.62 * baseA).toFixed(3) + ')');
    rimG.addColorStop(1, 'rgba(110,240,230,' + (0.38 * baseA).toFixed(3) + ')');
    if (breaking) {
      var segs = 9;
      for (var si2 = 0; si2 < segs; si2++) {
        var ra0 = (si2 / segs) * 6.2832 + breakP * 0.22 * (si2 % 2 ? 1 : -1);
        var ra1 = ((si2 + 0.72 - breakP * 0.45) / segs) * 6.2832;
        if (ra1 <= ra0) continue;
        var grow = 1 + breakP * 0.10;
        ctx.strokeStyle = 'rgba(4,44,52,' + (0.50 * baseA).toFixed(3) + ')';
        ctx.lineWidth = Math.max(2.6, fit.h * 0.085);
        ctx.beginPath();
        ctx.ellipse(x0, cy, rx * grow, ry * grow, 0, ra0, ra1);
        ctx.stroke();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = rimG;
        ctx.lineWidth = Math.max(1.6, fit.h * 0.05);
        ctx.beginPath();
        ctx.ellipse(x0, cy, rx * grow, ry * grow, 0, ra0, ra1);
        ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
      }
    } else {
      ctx.strokeStyle = 'rgba(4,44,52,' + (0.55 * baseA).toFixed(3) + ')';
      ctx.lineWidth = Math.max(2.8, fit.h * 0.095);
      ctx.beginPath();
      ctx.ellipse(x0, cy, rx, ry, 0, 0, 6.2832);
      ctx.stroke();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = rimG;
      ctx.lineWidth = Math.max(1.9, fit.h * 0.058);
      ctx.beginPath();
      ctx.ellipse(x0, cy, rx, ry, 0, 0, 6.2832);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(200,255,250,' + (0.55 * baseA).toFixed(3) + ')';
      ctx.lineWidth = Math.max(1.2, fit.h * 0.02);
      ctx.beginPath();
      ctx.ellipse(x0, cy, rx - 4, ry - 4, 0, 0, 6.2832);
      ctx.stroke();
      /* 스페큘러 하이라이트 — 좌상단 광원 반사 */
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.85 * baseA).toFixed(3) + ')';
      ctx.lineWidth = Math.max(2.2, fit.h * 0.075);
      ctx.beginPath();
      ctx.ellipse(x0, cy, rx - 1.5, ry - 1.5, 0, Math.PI * 1.08, Math.PI * 1.42);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.30 * baseA).toFixed(3) + ')';
      ctx.lineWidth = Math.max(4, fit.h * 0.14);
      ctx.beginPath();
      ctx.ellipse(x0, cy, rx - 4.5, ry - 4.5, 0, Math.PI * 1.14, Math.PI * 1.36);
      ctx.stroke();
    }

    /* ④ 이미터 결정 — 돔 림 하단 양쪽에 박힌 육각 코어.
       지면 링 끝(±rx)은 돔 실루엣에서 멀어 떠 보이므로, 림 위
       지점(±0.85rx, cy+0.52ry)에 얹어 셸과 한 몸으로 읽히게 한다 */
    if (!breaking) {
      for (var es = -1; es <= 1; es += 2) {
        var ex = x0 + es * rx * 0.852, ey = cy + ry * 0.522;
        var er = Math.max(4.5, fit.h * 0.17) * (0.55 + 0.45 * deployP)
          * (1 + 0.08 * Math.sin(t * 4.4 + es * 1.7));
        glowOrb(ex, ey, er * 2.4, '140,250,240', 0.55 * baseA);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(7,54,64,' + (0.92 * baseA).toFixed(3) + ')';
        hexPath(ex, ey, er);
        ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(190,255,250,' + (0.95 * baseA).toFixed(3) + ')';
        ctx.lineWidth = Math.max(1.2, fit.h * 0.032);
        hexPath(ex, ey, er);
        ctx.stroke();
        ctx.fillStyle = 'rgba(235,255,253,' + (0.95 * baseA).toFixed(3) + ')';
        hexPath(ex, ey, er * 0.42);
        ctx.fill();
      }
    }

    /* 궤도 노드 3개 — 돔 표면을 따라 돌며 잔상을 남긴다(전원 공급 표시) */
    if (!breaking) {
      ctx.globalCompositeOperation = 'lighter';
      for (var ni = 0; ni < 3; ni++) {
        var na = t * 0.85 + ni * 2.094;
        var nxx = x0 + Math.cos(na) * rx, nyy = cy + Math.sin(na) * ry;
        var depth = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(na));  /* 앞쪽일수록 밝게 */
        ctx.strokeStyle = 'rgba(170,255,250,' + (0.52 * baseA * depth).toFixed(3) + ')';
        ctx.lineWidth = Math.max(1.2, fit.h * 0.04);
        ctx.beginPath();
        ctx.ellipse(x0, cy, rx, ry, 0, na - 0.42, na - 0.06);
        ctx.stroke();
        glowOrb(nxx, nyy, Math.max(5, fit.h * 0.20), '140,250,240', 0.5 * baseA * depth);
        ctx.fillStyle = 'rgba(240,255,253,' + (0.95 * baseA * depth).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(nxx, nyy, Math.max(1.6, fit.h * 0.045), 0, 6.2832);
        ctx.fill();
      }
      /* 꼭대기 코어 — 작은 육각 결정이 맥동하고 궤도 링을 두른다 */
      var coreR = Math.max(4, fit.h * 0.13) * (1 + 0.14 * Math.sin(t * 4.4));
      glowOrb(x0, cy - ry, coreR * 2.6, '140,250,240', 0.62 * baseA);
      ctx.strokeStyle = 'rgba(190,255,250,' + (0.70 * baseA).toFixed(3) + ')';
      ctx.lineWidth = Math.max(1.1, fit.h * 0.03);
      ctx.beginPath();
      ctx.ellipse(x0, cy - ry, coreR * 1.9, coreR * 0.62, -0.35 + t * 0.6, 0, 6.2832);
      ctx.stroke();
      ctx.fillStyle = 'rgba(225,255,252,' + (0.95 * baseA).toFixed(3) + ')';
      hexPath(x0, cy - ry, coreR);
      ctx.fill();
      ctx.strokeStyle = 'rgba(70,215,202,' + (0.95 * baseA).toFixed(3) + ')';
      ctx.lineWidth = 1.2;
      hexPath(x0, cy - ry, coreR);
      ctx.stroke();
    }

    /* 파괴: 피격점 섬광 + 방사형 금 + 날아가는 육각 파편 */
    if (breaking) {
      ctx.globalCompositeOperation = 'lighter';
      var flashA = clamp(1 - breakP * 2.2, 0, 1);
      if (flashA > 0) glowOrb(hitX, hitY, rx * 0.55, '200,255,250', 0.65 * flashA);
      ctx.strokeStyle = 'rgba(235,255,253,' + (0.85 * (1 - breakP)).toFixed(3) + ')';
      ctx.lineWidth = Math.max(1, fit.h * 0.035);
      for (var ci = 0; ci < 7; ci++) {
        var ca = ci * 0.897 + (S.shieldHitDir || 0) * 0.4;
        var cl = (0.25 + 0.75 * breakP) * rx * (0.35 + 0.11 * ((ci * 37) % 5));
        ctx.beginPath();
        ctx.moveTo(hitX, hitY);
        var mx = hitX + Math.cos(ca) * cl * 0.55, my = hitY + Math.sin(ca) * cl * 0.55;
        ctx.lineTo(mx + Math.cos(ca + 1.2) * cl * 0.12, my + Math.sin(ca + 1.2) * cl * 0.12);
        ctx.lineTo(hitX + Math.cos(ca) * cl, hitY + Math.sin(ca) * cl);
        ctx.stroke();
      }
      for (var fi = 0; fi < 12; fi++) {
        var fa = fi * 0.524 + 0.3;
        var fd = breakP * rx * (0.35 + 0.09 * ((fi * 29) % 6));
        var fx2 = hitX + Math.cos(fa) * fd;
        var fy2 = hitY + Math.sin(fa) * fd * 0.8 + breakP * breakP * ry * 0.35;
        var fr = Math.max(3, shardR * (0.85 - breakP * 0.35));
        ctx.fillStyle = 'rgba(170,255,250,' + (0.55 * (1 - breakP)).toFixed(3) + ')';
        hexPath(fx2, fy2, fr);
        ctx.fill();
        ctx.strokeStyle = 'rgba(235,255,253,' + (0.85 * (1 - breakP)).toFixed(3) + ')';
        ctx.lineWidth = 1;
        hexPath(fx2, fy2, fr);
        ctx.stroke();
      }
    }
    ctx.restore();
    ctx.restore();
  }

  function spriteOf(kind) {
    var art = global.Unit2Art;
    if (!art) return { cv: null, w: 0.67, h: 1 };
    var pack = art.get();
    return pack[kind] || pack.marine;
  }

  /* 해병 한 명 — 발밑 원근 그림자 + 네온 접지광 위에 스프라이트.
     A(10x r3): mode 1=그림자만, 2=몸통만, 생략=종전대로 둘 다.
     groundY는 바운스와 무관한 지면 위치 — 그림자가 몸통을 따라
     떠오르지 않고 발밑에 남는다. */
  function drawMarine(x, y, h, i, t, vis, lean, spr, mode, groundY) {
    if (!spr) spr = spriteOf(vis.kind);
    var w = h * spr.w / spr.h;

    if (mode !== 2) {
    /* 원근 타원 그림자 — A(10x r3): 반경 0.84w→0.52w. 종전 지름
       1.68w는 중심 간격(0.90~0.98w)의 두 배 가까이라 이웃 그림자가
       크게 겹쳐 한 덩어리가 됐다. 지름 1.04w면 새 간격(1.00~1.08w)과
       비슷해 그림자끼리 맞닿을 뿐 겹치지 않고, 개체마다 발밑 원이
       따로 읽힌다. 코어·림 알파도 낮춰 몸통을 덮지 않게 한다. */
    ctx.save();
    ctx.translate(x, (groundY === undefined ? y : groundY) + 1.5);
    ctx.scale(1, 0.26);
    /* G(성능): 그림자 그라데이션은 모양이 고정이라 스프라이트 1장으로 굽는다.
       A(10x r3): 구운 비율은 그대로 두고 그리는 크기만 1.68w→1.04w로
       줄이며, 코어 알파를 .97→.82로 낮춘다(폴백 경로도 같은 값). */
    var shCv = drawMarine._sh;
    if (shCv === undefined && typeof document !== 'undefined') {
      try {
        shCv = document.createElement('canvas'); shCv.width = 128; shCv.height = 128;
        var sgc = shCv.getContext('2d');
        var sgg = sgc.createRadialGradient(64, 64, 64 * 0.08 / 0.84, 64, 64, 64 * 0.62 / 0.84);
        sgg.addColorStop(0, 'rgba(0,0,0,.82)');
        sgg.addColorStop(0.55, 'rgba(0,0,0,.55)');
        sgg.addColorStop(1, 'rgba(3,6,14,0)');
        sgc.fillStyle = sgg; sgc.fillRect(0, 0, 128, 128);
      } catch (e) { shCv = null; }
      drawMarine._sh = shCv;
    }
    if (shCv) {
      ctx.drawImage(shCv, -w * 0.52, -w * 0.52, w * 1.04, w * 1.04);
    } else {
      var sg = ctx.createRadialGradient(0, 0, w * 0.05, 0, 0, w * 0.38);
      sg.addColorStop(0, 'rgba(0,0,0,.82)');
      sg.addColorStop(0.55, 'rgba(0,0,0,.55)');
      sg.addColorStop(1, 'rgba(3,6,14,0)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(0, 0, w * 0.52, 0, 6.2832); ctx.fill();
    }
    ctx.fillStyle = 'rgba(0,0,0,.50)';
    ctx.beginPath(); ctx.arc(0, 0, w * 0.30, 0, 6.2832); ctx.fill();
    /* 그림자 앞쪽 청록 림 + 흰 하이라이트 — 개체별 발밑 원의 경계선.
       A(10x r3): 반경을 그림자에 맞추고 알파·굵기를 낮춰 이웃 림끼리
       이어져 하나의 띠로 읽히지 않게 한다 */
    ctx.strokeStyle = 'rgba(140,245,255,.55)';
    ctx.lineWidth = Math.max(1.2, w * 0.045);
    ctx.beginPath(); ctx.arc(0, 0, w * 0.52, Math.PI * 0.05, Math.PI * 0.95); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.35)';
    ctx.lineWidth = Math.max(0.8, w * 0.025);
    ctx.beginPath(); ctx.arc(0, 0, w * 0.40, Math.PI * 0.22, Math.PI * 0.78); ctx.stroke();
    ctx.restore();

    /* 접지 네온 — A(10x r3): 반경 0.82w→0.55w, 지면 y 고정.
       종전 발광 지름 1.64w도 이웃과 겹쳐 발밑을 뿌옇게 뭉갰다 */
    glowOrb(x, (groundY === undefined ? y : groundY) - h * 0.04, w * 0.55, vis.rgb, 0.07);
    }
    if (mode === 1) return;

    if (spr.ok) {
      /* v2: 달리기 스쿼시·스트레치 + 좌우 기울기 */
      var runPh = t * 9 + i * 0.85;
      var sq2 = Math.sin(runPh * 2) * 0.045;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(runPh) * 0.03 + (lean || 0) * 0.05);
      ctx.transform(1 + sq2, 0, (lean || 0) * 0.06, 1 - sq2, 0, 0);
      ctx.drawImage(spr.cv, -w / 2, -h, w, h);
      ctx.restore();
    } else {
      /* 이미지 로드 전 실루엣 폴백 */
      ctx.fillStyle = 'rgba(' + vis.rgb + ',.55)';
      rr(ctx, x - w / 2, y - h, w, h, w * 0.3); ctx.fill();
    }

    /* B6: 병사별 보조 섬광 제거 — 줄기별 머즐 플래시가 이미 정확한 총구
       위치에 뜨므로, 어긋난 위치의 중복 발광은 밀집 대형을 뿌옇게만 했다 */
  }
  /* 캔버스 하단 분대 배지 — 캐릭터·게이트 글자와 겹치지 않는 전용 띠 */
  /* B(탑로드): 배지 글자 크기 — 급증 팝 동안 살짝 커진다 (rect·draw 공용) */
  function squadBadgeFs() {
    var fs = clamp(W * 0.042, 12, 17);
    if (S && S.squadPopT > 0) fs *= 1 + (S.squadPopAmp || 0.07) * 2.3 * Math.sin(clamp(S.squadPopT / (S.squadPopDur || 0.5), 0, 1) * Math.PI);  /* B6 */
    return fs;
  }
  function squadBadgeRect(vis) {
    var num = D.disp(Math.round(S.squad * 10) / 10);  /* 폭은 최종 숫자로 고정 — 카운트업 중 배지가 흔들리지 않게 */
    var fs = squadBadgeFs();
    ctx.save();
    ctx.font = '900 ' + (fs * 1.3).toFixed(1) + 'px ui-monospace, Menlo, monospace';
    var nw = measureW(num);
    ctx.font = '800 ' + fs.toFixed(1) + 'px ui-monospace, Menlo, monospace';
    var lw = measureW(vis.label);
    ctx.restore();
    var pw = fs * 0.85 * 2 + fs * 0.62 + nw + fs * 0.6 + lw + fs * 0.4;  /* v107: 아이콘 전용 칸 확보 */
    var ph = fs * 1.95;
    /* v105: 카메라 줌(1.02) 안에서도 하단이 잘리지 않게 위로 보정 */
    return { x: W / 2 - pw / 2, y: H - ph - Math.max(30, H * 0.062), w: pw, h: ph };  /* v106: 라벨 위로 — 발치·길바닥과 분리 */
  }
  function drawSquadBadge(vis) {
    if (!vis) return;
    var num = D.disp(squadDispValue());  /* B(탑로드): 급증 시 굴러 오르는 숫자 */
    var finalNum = D.disp(Math.round(S.squad * 10) / 10);
    var fs = squadBadgeFs();   /* v2.2: 숫자 배지 확대 — 보이는 병사 수와의 괴리 보완 */
    var lf = '800 ' + fs.toFixed(1) + 'px ui-monospace, Menlo, monospace';
    var nf = '900 ' + (fs * 1.3).toFixed(1) + 'px ui-monospace, Menlo, monospace';
    ctx.save();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.font = nf;
    var nw = measureW(finalNum);  /* B(탑로드): 최종 숫자 폭으로 배지 크기 고정 */
    ctx.font = lf;
    var lw = measureW(vis.label);
    var padX = fs * 0.85, gap = fs * 0.6;
    var pw = padX * 2 + fs * 0.62 + nw + gap + lw + fs * 0.4;  /* v107 */
    var ph = fs * 1.95;
    /* C2(성능): squadBadgeRect(vis)를 다시 부르면 방금 잰 num·label 폭을
       같은 폰트로 또 재고(프레임당 measureText 2회 + save/restore + 객체
       할당) 돌아왔다. rect의 pw·ph 식은 위 pw·ph와 항 단위로 같으므로
       이미 잰 nw·lw·fs로 좌표만 직접 계산한다 — 결과 좌표는 동일하다.
       (squadBadgeRect 자체는 검수 훅이 쓰므로 그대로 둔다) */
    var bx = W / 2 - pw / 2, by = H - ph - Math.max(30, H * 0.062);  /* v105·v106 */
    ctx.fillStyle = 'rgba(5,9,18,.88)';  /* v108: 라벨 배경 대비 강화 */
    rr(ctx, bx, by, pw, ph, ph / 2); ctx.fill();
    /* C(5차): 저병력(3 이하) 경고 — 제거한 HUD 칩의 low 표시를 여기로 이관.
       테두리만 은은히 맥동하고 숫자는 붉게 고정한다(표시 전용). */
    var lowSquad = S.squad <= 3 && S.phase !== 'done';
    if (lowSquad) {
      var pulse = 0.55 + 0.45 * Math.sin(Date.now() / 180);
      ctx.strokeStyle = 'rgba(255,90,115,' + pulse.toFixed(3) + ')';
      ctx.lineWidth = 2;
    } else {
      ctx.strokeStyle = 'rgba(' + vis.rgb + ',.7)';
      ctx.lineWidth = 1.2;
    }
    ctx.stroke();
    /* 왼쪽 색 표식 — v107: 얇은 막대('I')로 오독되지 않게 넓은 방패 도형 + 숫자와 간격 확보 */
    ctx.fillStyle = 'rgba(' + vis.rgb + ',.95)';
    var icx = bx + padX * 0.66, icy = by + ph * 0.52, iw = fs * 0.34, ih = fs * 0.42;
    ctx.beginPath();
    ctx.moveTo(icx - iw, icy - ih * 0.82);
    ctx.lineTo(icx + iw, icy - ih * 0.82);
    ctx.lineTo(icx + iw, icy + ih * 0.18);
    ctx.quadraticCurveTo(icx + iw, icy + ih * 0.72, icx, icy + ih);
    ctx.quadraticCurveTo(icx - iw, icy + ih * 0.72, icx - iw, icy + ih * 0.18);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(5,9,18,.85)';
    ctx.beginPath();
    ctx.moveTo(icx - iw * 0.45, icy - ih * 0.28); ctx.lineTo(icx + iw * 0.45, icy - ih * 0.28);
    ctx.lineTo(icx, icy + ih * 0.38); ctx.closePath(); ctx.fill();
    var countingUp = S.squadDisp && S.squadDisp.to > S.squadDisp.from;
    var countingDown = S.squadDisp && S.squadDisp.to < S.squadDisp.from;
    ctx.fillStyle = lowSquad ? '#ff8fa3' : (countingUp ? '#ffe9a8' : (countingDown ? '#ff9aa9' : '#eaf7ff'));  /* B6: 감소 카운트도 색으로 구분 */
    ctx.font = nf;
    /* A2(심층): 카운트업 숫자를 최종 폭 안에서 우측 정렬해 일의 자리가
       고정되게 한다. 종전 좌측 정렬은 9→10처럼 자릿수가 늘 때 숫자가
       라벨 쪽으로 자라나 읽는 눈이 계속 따라가야 했다. 숫자가 바뀔 때마다
       짧은 틱 스케일을 얹어 한 자리씩 차오르는 박자가 보이게 한다. */
    var curW = measureW(num);
    var numRight = bx + padX + fs * 0.62 + nw;
    var bd = drawSquadBadge._tick || (drawSquadBadge._tick = { num: num, t: -9 });
    if (bd.num !== num) { bd.num = num; if (countingUp || countingDown) bd.t = S.elapsed || 0; }
    var tickAge = (S.elapsed || 0) - bd.t;
    var tickK = (!reducedMotion() && (countingUp || countingDown) && tickAge >= 0 && tickAge < 0.5)
      ? Math.exp(-tickAge / 0.055) : 0;  /* 새 판에서 elapsed가 리셋돼도 틱이 붙지 않게 */
    if (tickK > 0.03) {
      ctx.save();
      ctx.translate(numRight, by + ph * 0.53);
      var tsc = 1 + 0.16 * tickK;
      ctx.scale(tsc, tsc);
      ctx.fillText(num, -curW, 0);
      ctx.restore();
    } else {
      ctx.fillText(num, numRight - curW, by + ph * 0.53);
    }
    ctx.fillStyle = 'rgba(' + vis.rgb + ',.92)';
    ctx.font = lf;
    ctx.fillText(vis.label, bx + padX + fs * 0.62 + nw + gap, by + ph * 0.53);  /* v107 */
    ctx.restore();
  }

  var BOLT_RGB = { '#7df6ff': '125,246,255', '#ffd76a': '255,215,106', '#c9a4ff': '201,164,255', '#ffe06a': '255,224,106', '#ffc24d': '255,194,77', '#8fd8ff': '143,216,255', '#c9a4ff': '201,164,255' };
  /* C(10x r5·성능): 탄 궤적 단색 버전 — 알파는 globalAlpha로 곱해
     탄마다 rgba 문자열+toFixed 4회를 만들지 않는다 */
  var BOLT_SOLID = { '#7df6ff': 'rgb(125,246,255)', '#ffd76a': 'rgb(255,215,106)', '#c9a4ff': 'rgb(201,164,255)', '#ffe06a': 'rgb(255,224,106)', '#ffc24d': 'rgb(255,194,77)', '#8fd8ff': 'rgb(143,216,255)' };

  /* 도로 위를 직진하는 탄환 — 원근으로 좁아지는 궤적과 머리 발광 */
  function drawBullets() {
    if (!S.bullets.length) return;
    /* B6: 11줄기 화망이 흰 벽이 되지 않게 줄기 수만큼 궤적 발광을 눌러
       총 밝기는 유지한다(흰 코어·어두운 외곽선은 가독성 위해 그대로). */
    var dens = clamp(7 / Math.max(1, squadVisual(S.squad).streams), 0.62, 1);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';  /* C(10x r5): 탄마다 다시 쓰지 않는다 */
    for (var i = 0; i < S.bullets.length; i++) {
      var b = S.bullets[i];
      var rgb = BOLT_RGB[b.col] || '125,246,255';
      var hs = G.f / Math.max(1, b.z); var hx = G.cx + b.x * hs, hy = G.horizon + (G.h - b.y) * hs;  /* F: proj 인라인 */
      /* 바깥 줄기는 꼬리를 짧게 — 부채꼴 가장자리가 번지지 않는다 */
      var tailZ = Math.max(G.zSquad + 26, b.z - BULLET_TAIL * (1 - 0.18 * Math.abs(b.lane || 0)));
      /* B6: 꼬리 x를 실제 이동 방향(vx) 뒤로 물린다 — 확산탄 궤적이
         진행 방향과 어긋나 보이던 문제 수정(판정 무변경, 표시만) */
      var tailX = b.x - (b.vx || 0) * (b.z - tailZ) / BULLET_SPEED;
      var ts = G.f / Math.max(1, tailZ); var tx = G.cx + tailX * ts, ty = G.horizon + (G.h - b.y) * ts;
      var fade = clamp((BULLET_END - b.z) / 300, 0.3, 1);
      /* v2.1: 어두운 외곽선 -> 색 궤적 -> 흰 코어, 밝은 바닥에서도 또렷하게.
         C(10x r5): 알파는 globalAlpha로 — 합성 결과는 rgba 알파와 같다.
         glowOrb는 현재 globalAlpha에 곱하므로 호출 전에 1로 되돌린다 */
      ctx.globalAlpha = 0.38 * fade;
      ctx.strokeStyle = 'rgb(8,18,38)';
      ctx.lineWidth = Math.max(2, 9.5 * hs);
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.globalAlpha = 0.6 * fade * dens;
      ctx.strokeStyle = BOLT_SOLID[b.col] || 'rgb(125,246,255)';
      ctx.lineWidth = Math.max(1.7, 6.4 * hs * (0.75 + 0.25 * dens));
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.globalAlpha = 0.78 * fade;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.1, 3 * hs);
      ctx.beginPath();
      ctx.moveTo(lerp(tx, hx, 0.42), lerp(ty, hy, 0.42));
      ctx.lineTo(hx, hy); ctx.stroke();
      ctx.globalAlpha = 1;
      glowOrb(hx, hy, Math.max(4, 15 * hs * (0.8 + 0.2 * dens) * (b.drone ? 1.3 : 1)), rgb, 0.38 * fade * dens);  /* F(7차): 드론 탄은 후광을 키워 양옆 줄기가 구분된다 */
      ctx.globalAlpha = 0.85 * fade;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(hx, hy, Math.max(1.6, 4 * hs * (b.drone ? 1.25 : 1)), 0, 6.2832); ctx.fill();  /* F(7차) */
    }
    ctx.restore();
  }

  function drawFx() {
    var i;
    /* E: 피버 오라 — 양옆 금빛 기둥 + 발밑 확장 링 + 남은시간 아크 + 상승 불씨.
       전부 가장자리·분대 주변 국소 연출이라 전면 플래시와 무관하다. */
    if (S.feverOn) {
      var ft = S.elapsed || 0;
      var fbase = proj(S.viewX || 0, 0, G.zSquad);
      var fcx = (S.phase === 'boss' || S.phase === 'bossHit' || S.phase === 'bossIn' || S.phase === 'bossDown') ? W / 2 : fbase.x;
      var fcy = fbase.y;
      var flow = S.feverT < 2;
      var fpulse = 0.5 + 0.5 * Math.sin(ft * (flow ? 11 : 6));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var side = -1; side <= 1; side += 2) {
        var pw2 = Math.max(18, W * 0.07);
        var px0 = side < 0 ? 0 : W - pw2;
        var pg2 = ctx.createLinearGradient(px0, 0, px0 + pw2, 0);
        var pa2 = (0.05 + 0.035 * fpulse).toFixed(3);
        if (side < 0) { pg2.addColorStop(0, 'rgba(255,170,60,' + pa2 + ')'); pg2.addColorStop(1, 'rgba(255,170,60,0)'); }
        else { pg2.addColorStop(0, 'rgba(255,170,60,0)'); pg2.addColorStop(1, 'rgba(255,170,60,' + pa2 + ')'); }
        ctx.fillStyle = pg2;
        ctx.fillRect(px0, 0, pw2, H);
      }
      var frx = clamp(W * 0.17, 56, 118);
      for (var ri2 = 0; ri2 < 2; ri2++) {
        var rk2 = (ft * 0.85 + ri2 * 0.5) % 1;
        ctx.globalAlpha = (1 - rk2) * (flow ? 0.26 + 0.18 * fpulse : 0.34);
        ctx.strokeStyle = flow ? '#ff8a5c' : '#ffcf6a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(fcx, fcy - 4, frx * (0.55 + rk2 * 0.65), frx * 0.20 * (0.55 + rk2 * 0.65), 0, 0, 6.2832);
        ctx.stroke();
      }
      /* 남은 시간 아크 — 막판 2초는 주황으로 빠르게 깜빡인다 */
      ctx.globalAlpha = flow ? 0.55 + 0.35 * fpulse : 0.85;
      ctx.strokeStyle = flow ? '#ff7a59' : '#ffe08a';
      ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(fcx, fcy - 4, frx * 0.72, frx * 0.20, 0,
        -Math.PI / 2, -Math.PI / 2 + 6.2832 * clamp(S.feverT / 8, 0, 1));
      ctx.stroke();
      /* E(6차): 배럴 연장으로 8초를 넘으면 바깥 아크에 초과분이 이어진다 —
         종전엔 아크가 가득 찬 채 멈춰 연장이 얼마나 남았는지 읽을 수 없었다 */
      if (S.feverT > 8) {
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = '#fff0b8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(fcx, fcy - 4, frx * 0.82, frx * 0.23, 0,
          -Math.PI / 2, -Math.PI / 2 + 6.2832 * clamp((S.feverT - 8) / 8, 0, 1));
        ctx.stroke();
      }
      for (var ei = 0; ei < 18; ei++) {
        var hash = Math.abs(Math.sin(ei * 12.9898) * 43758.5453) % 1;
        var ek = (hash + ft * (0.22 + hash * 0.18)) % 1;
        var ex2 = fcx + (hash - 0.5) * W * 0.62 + Math.sin(ft * 2.2 + ei * 1.7) * 8;
        var ey2 = H * (0.96 - ek * 0.72);
        ctx.globalAlpha = Math.sin(ek * Math.PI) * (flow ? 0.34 : 0.5);
        ctx.strokeStyle = ei % 3 ? '#ffd76a' : '#ff9d4d';
        ctx.lineWidth = ei % 4 ? 2 : 3;
        ctx.beginPath(); ctx.moveTo(ex2, ey2); ctx.lineTo(ex2 + 3, ey2 - (10 + hash * 14)); ctx.stroke();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    /* E: 덩어리 파편 — 큰 조각은 옅은 후광을 깔아 입체감을 준다 */
    for (i = 0; i < S.parts.length; i++) {
      var p = S.parts[i];
      if (p.spark || p.streak) continue;  /* E(10x 속도감) */
      var a = clamp(p.life / p.max, 0, 1);
      if (p.size > 2.5) {
        ctx.globalAlpha = a * 0.25;
        ctx.fillStyle = p.col;
        ctx.fillRect(p.x - p.size * 0.7, p.y - p.size * 0.7, p.size * 2.4, p.size * 2.4);
      }
      ctx.globalAlpha = a;
      ctx.fillStyle = p.col;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    /* E: 스파크 — 가산 합성 2단 스트로크 + 흰 머리점으로 속도감 강화 */
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (i = 0; i < S.parts.length; i++) {
      var sp2 = S.parts[i];
      if (!sp2.spark && !sp2.streak) continue;  /* E(10x 속도감): 발밑 스트릭도 같은 경로 */
      var sa = clamp(sp2.life / sp2.max, 0, 1);
      ctx.globalAlpha = sa * 0.28;
      ctx.strokeStyle = sp2.col;
      ctx.lineWidth = sp2.size * 2.6;
      ctx.beginPath();
      var tailK = sp2.streak ? 0.10 : 0.045;  /* E(10x 속도감): 스트릭은 꼬리를 길게 */
      ctx.moveTo(sp2.x, sp2.y);
      ctx.lineTo(sp2.x - sp2.vx * tailK, sp2.y - sp2.vy * tailK);
      ctx.stroke();
      ctx.globalAlpha = sa;
      ctx.lineWidth = sp2.size;
      ctx.beginPath();
      ctx.moveTo(sp2.x, sp2.y);
      ctx.lineTo(sp2.x - sp2.vx * tailK * 0.78, sp2.y - sp2.vy * tailK * 0.78);
      ctx.stroke();
      ctx.globalAlpha = sa * 0.8;
      ctx.fillStyle = 'rgba(255,255,255,.9)';
      ctx.beginPath(); ctx.arc(sp2.x, sp2.y, Math.max(0.8, sp2.size * 0.7), 0, 6.2832); ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    /* E: 충격 링 2겹 — 바깥 옅은 파동 + 안쪽 밝은 코어 */
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (i = 0; i < S.rings.length; i++) {
      var g = S.rings[i];
      var ga = clamp(g.life / g.maxLife, 0, 1);
      ctx.strokeStyle = g.col;
      ctx.globalAlpha = ga * 0.32;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, 6.2832); ctx.stroke();
      ctx.globalAlpha = ga * 0.85;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(g.x, g.y, Math.max(1, g.r * 0.84), 0, 6.2832); ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawFloats() {
    var i, dmgActive = false;
    for (i = 0; i < S.floats.length; i++) {
      var dk = S.floats[i].kind;
      if ((dk === 'dmg' || dk === 'shield') && S.floats[i].life > 0.15) dmgActive = true;
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    /* 낮은 순위부터 그려 피해 알약이 항상 맨 위에 오게 한다 */
    var order = S.floats;
    if (S.floats.length > 1) {
      /* C(10x r5): slice 복사 대신 풀 배열 재사용(정렬 순서 동일) */
      order = drawFloats._ord || (drawFloats._ord = []);
      order.length = S.floats.length;
      for (i = 0; i < S.floats.length; i++) order[i] = S.floats[i];
      order.sort(function (a, b) { return (a.prio || 2) - (b.prio || 2); });
    }  /* F(성능): 0~1개면 복사·정렬이 결과를 바꾸지 않는다 */
    for (i = 0; i < order.length; i++) {
      var f = order[i], kind = f.kind || floatKind(f.text, f.tag);
      var age = Math.max(0, f.max - f.life);
      var al = clamp(f.life / (f.max * 0.38), 0, 1);  /* 마지막 구간에서만 페이드 */
      if (kind === 'hit') al *= 0.8; else if (kind === 'gate') al *= 0.95;
      if (dmgActive && kind !== 'dmg' && kind !== 'shield') al *= 0.45;  /* 피격 중 보상 표시는 물러난다 */
      /* 피격 방향 표시 — 읽는 규칙은 하나: 화살촉은 맞은 쪽에서 분대(접촉점)를 향해 들어온다.
         ① 화면 가장자리 쐐기(주변시로 쪽 파악) ② 접촉점 섬광+링+✕(정확한 위치)
         ③ 미끄러져 들어오는 큰 화살촉(방향) ④ 알약과의 연결선. 쪽 이름은 알약 문구가 맡는다 */
      if ((kind === 'dmg' || kind === 'shield') && f.hitX !== null && f.hitX !== undefined) {
        var hcol = kind === 'shield' ? '80,240,210' : '255,80,105';
        var hFade = clamp(1 - age / 1.05, 0, 1);
        var hIn = Math.min(1, age / 0.32);              /* 화살촉 진입 진행도 */
        var hEase = 1 - (1 - hIn) * (1 - hIn);          /* 빠르게 들어와 부드럽게 멈춤 */
        ctx.save();
        ctx.lineJoin = 'round';
        /* ① 가장자리 쐐기 — 맞은 쪽 화면 끝에 붙어 안쪽을 가리키는 채워진 삼각형 (정면은 위쪽 끝).
           시선이 분대·게이트에 있어도 주변시로 어느 쪽인지 바로 잡힌다 */
        if (age < 0.85) {
          ctx.globalAlpha = 0.92 * (1 - age / 0.85);
          ctx.fillStyle = 'rgba(' + hcol + ',.95)';
          ctx.strokeStyle = 'rgba(8,14,24,.85)'; ctx.lineWidth = 2.5;
          ctx.beginPath();
          if (f.dir < 0) { ctx.moveTo(0, f.hitY - 30); ctx.lineTo(0, f.hitY + 30); ctx.lineTo(34, f.hitY); }
          else if (f.dir > 0) { ctx.moveTo(W, f.hitY - 30); ctx.lineTo(W, f.hitY + 30); ctx.lineTo(W - 34, f.hitY); }
          else { ctx.moveTo(f.hitX - 30, 0); ctx.lineTo(f.hitX + 30, 0); ctx.lineTo(f.hitX, 34); }
          ctx.closePath(); ctx.fill(); ctx.stroke();
          /* 쐐기가 붙은 쪽 가장자리만 물들이는 글로우 (정면은 게이트 띠를 덮지 않게 생략) */
          if (f.dir) {
            var gw = W * 0.20;
            var grad = ctx.createLinearGradient(f.dir < 0 ? 0 : W, 0, f.dir < 0 ? gw : W - gw, 0);
            grad.addColorStop(0, 'rgba(' + hcol + ',' + (0.30 * (1 - age / 0.85)).toFixed(3) + ')');
            grad.addColorStop(1, 'rgba(' + hcol + ',0)');
            ctx.globalAlpha = 1;
            ctx.fillStyle = grad;
            ctx.fillRect(f.dir < 0 ? 0 : W - gw, clamp(f.hitY - H * 0.30, 0, H), gw, H * 0.60);
          }
        }
        /* ④ 연결선 — 알약이 화면 중앙 쪽으로 끌려와도(dmgClampX) 어느 접촉점의 숫자인지 잇는다.
           어두운 밑선을 깔아 밝은 스프라이트 위에서도 끊기지 않는다 */
        var dist = Math.hypot(f.x - f.hitX, f.y - f.hitY);
        if (dist > 34) {
          ctx.globalAlpha = 0.85 * hFade;
          ctx.strokeStyle = 'rgba(8,14,24,.55)'; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.hitX, f.hitY); ctx.stroke();
          ctx.strokeStyle = 'rgba(' + hcol + ',.95)'; ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.hitX, f.hitY); ctx.stroke();
        }
        /* ② 접촉점 섬광 — 처음 0.4초만 국소적으로 번쩍여 눈이 정확한 자리로 가게 한다
           (전면 플래시 아님 — v109/v110의 플래시 상한 방침 유지) */
        if (age < 0.4) {
          var fl = 1 - age / 0.4;
          var fg3 = ctx.createRadialGradient(f.hitX, f.hitY, 2, f.hitX, f.hitY, 46);
          fg3.addColorStop(0, 'rgba(255,235,240,' + (0.50 * fl).toFixed(3) + ')');
          fg3.addColorStop(0.35, 'rgba(' + hcol + ',' + (0.45 * fl).toFixed(3) + ')');
          fg3.addColorStop(1, 'rgba(' + hcol + ',0)');
          ctx.globalAlpha = 1;
          ctx.fillStyle = fg3;
          ctx.beginPath(); ctx.arc(f.hitX, f.hitY, 46, 0, 6.2832); ctx.fill();
        }
        /* 링이 퍼진 뒤에도 ✕가 정확한 접촉점을 남긴다 */
        ctx.globalAlpha = hFade;
        ctx.strokeStyle = 'rgba(' + hcol + ',.95)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(f.hitX, f.hitY, 16 + 26 * Math.min(1, age / 0.45), 0, 6.2832); ctx.stroke();
        ctx.lineCap = 'round'; ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.moveTo(f.hitX - 9, f.hitY - 9); ctx.lineTo(f.hitX + 9, f.hitY + 9);
        ctx.moveTo(f.hitX + 9, f.hitY - 9); ctx.lineTo(f.hitX - 9, f.hitY + 9);
        ctx.stroke();
        /* ③ 큰 화살촉 — 맞은 쪽에서 접촉점을 향해 미끄러져 들어온다 (얇은 셰브론 2개 대체).
           움직임 자체가 방향이라 기호를 해석하지 않아도 된다. 꼭짓점은 접촉점 44px→20px 앞까지 */
        var aOff = 68 - 24 * hEase;
        var ax2 = f.dir === 0 ? f.hitX : f.hitX + f.dir * aOff;
        var ay2 = f.dir === 0 ? Math.max(30, f.hitY - aOff) : f.hitY;
        if (f.dir < 0) ax2 = Math.min(ax2, f.hitX - 38);   /* 꼭짓점이 접촉점을 넘지 않게 (밑변은 화면 밖으로 잘려도 됨) */
        else if (f.dir > 0) ax2 = Math.max(ax2, f.hitX + 38);
        ctx.globalAlpha = hFade;
        ctx.fillStyle = 'rgba(' + hcol + ',.98)';
        ctx.strokeStyle = 'rgba(8,14,24,.9)'; ctx.lineWidth = 3;
        ctx.beginPath();
        if (f.dir < 0) { ctx.moveTo(ax2 + 24, ay2); ctx.lineTo(ax2 - 6, ay2 - 17); ctx.lineTo(ax2 - 6, ay2 + 17); }
        else if (f.dir > 0) { ctx.moveTo(ax2 - 24, ay2); ctx.lineTo(ax2 + 6, ay2 - 17); ctx.lineTo(ax2 + 6, ay2 + 17); }
        else { ctx.moveTo(ax2, ay2 + 24); ctx.lineTo(ax2 - 17, ay2 - 6); ctx.lineTo(ax2 + 17, ay2 - 6); }
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      /* 등장 스케일 + 병합 펄스 — 숫자가 합쳐지는 순간이 눈에 보인다 */
      var sc = 0.82 + 0.18 * Math.min(1, age / 0.12);
      var pa = S.elapsed - (f.pulseAt === undefined ? -9 : f.pulseAt);
      if (pa >= 0 && pa < 0.5) sc *= 1 + 0.14 * Math.exp(-pa * 7);  /* D(3차): 합산 펄스 완화 */
      ctx.save();
      ctx.globalAlpha = al;
      ctx.translate(f.x, f.y); ctx.scale(sc, sc);
      ctx.font = '900 ' + f.size + 'px ui-monospace, Menlo, monospace';
      if (kind === 'dmg' || kind === 'shield' || kind === 'gain' || kind === 'score') {
        var fw = measureW(f.text);
        ctx.fillStyle = kind === 'dmg' ? 'rgba(34,4,12,.93)'
          : kind === 'shield' ? 'rgba(4,30,28,.92)'
          : kind === 'gain' ? 'rgba(38,26,4,.92)' : 'rgba(8,26,20,.92)';
        rr(ctx, -fw / 2 - 12, -f.size * 0.74, fw + 24, f.size * 1.48, f.size * 0.74); ctx.fill();
        ctx.strokeStyle = kind === 'dmg' ? 'rgba(255,150,168,.98)'
          : kind === 'shield' ? 'rgba(120,245,220,.95)'
          : kind === 'gain' ? 'rgba(255,214,120,.95)' : 'rgba(140,250,200,.95)';
        ctx.lineWidth = kind === 'dmg' ? 2.6 : 2; ctx.stroke();
      }
      ctx.lineWidth = kind === 'hit' ? 3.5 : 4.5;
      ctx.strokeStyle = 'rgba(8,14,24,.85)';
      ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = f.col;
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    /* 머리 위 큰 숫자 팝업 — 우선순위 순으로, 낮은 순위는 옅게, 어두운 알약 받침으로 분리 */
    var maxPrio = 0;
    for (i = 0; i < S.pops.length; i++) if (S.pops[i].t >= 0) maxPrio = Math.max(maxPrio, S.pops[i].prio || 2);
    var popOrder = S.pops;
    if (S.pops.length > 1) {
      popOrder = drawFloats._popOrd || (drawFloats._popOrd = []);
      popOrder.length = S.pops.length;
      for (i = 0; i < S.pops.length; i++) popOrder[i] = S.pops[i];
      popOrder.sort(function (a, b) { return (a.prio || 2) - (b.prio || 2); });
    }
    for (i = 0; i < popOrder.length; i++) {
      var pb = popOrder[i];
      if (pb.t < 0) continue;  /* 시간차 대기 중 */
      var kp = pb.t / pb.life;
      var psc = (kp < 0.2 ? 0.55 + (kp / 0.2) * 0.5 : (kp < 0.32 ? 1.05 - ((kp - 0.2) / 0.12) * 0.05 : 1)) * (pb.k || 1);
      var alp = kp > 0.72 ? clamp((1 - kp) / 0.28, 0, 1) : 1;
      if ((pb.prio || 2) < maxPrio) alp *= 0.72;
      if (dmgActive && (pb.prio || 2) < 3) alp *= 0.5;
      var pfs = Math.round(clamp(W * 0.046, 15, 23) * ((pb.prio || 2) >= 3 ? 1.04 : (pb.prio || 2) === 1 ? 0.88 : 1));  /* D(3차): bigPop 배치 크기와 일치 */
      ctx.save();
      ctx.globalAlpha = alp;
      ctx.translate(pb.x, pb.y - kp * 14);  /* D(3차): 떠오름 축소 — 배지 띠로 기어오르지 않게 */
      ctx.scale(psc, psc);
      ctx.font = '900 ' + pfs + 'px ui-monospace, Menlo, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var pw = measureW(pb.text);
      ctx.fillStyle = 'rgba(6,12,22,.58)';
      rr(ctx, -pw / 2 - 14, -pfs * 0.78, pw + 28, pfs * 1.56, pfs * 0.78); ctx.fill();
      ctx.lineWidth = 4.5; ctx.strokeStyle = 'rgba(8,14,24,.85)';
      ctx.strokeText(pb.text, 0, 0);
      ctx.fillStyle = pb.col;
      ctx.fillText(pb.text, 0, 0);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  /* ------------------------------------------------------------ boss draw */
  function drawBossScene(t) {
    drawBackground(t);
    /* v2: 보스 등장 경고 — 레터박스 + 경고 띠 */
    if (S.phase === 'bossIn') {
      var bk = clamp(S.boss ? S.boss.appear : 0, 0, 1);
      var barH2 = H * 0.055 * Math.sin(Math.min(1, bk * 1.15) * Math.PI * 0.5);
      ctx.fillStyle = 'rgba(2,4,10,.88)';
      ctx.fillRect(0, 0, W, barH2);
      ctx.fillRect(0, H - barH2, W, barH2);
      /* E: 흐르는 해저드 스트라이프 + 안쪽 경계선 — 경고 띠의 긴장감 */
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, barH2); ctx.rect(0, H - barH2, W, barH2); ctx.clip();
      ctx.strokeStyle = 'rgba(255,70,90,.20)';
      ctx.lineWidth = Math.max(5, barH2 * 0.22);
      var hOff = (t * 46) % 34;
      ctx.beginPath();
      for (var hx2 = -34; hx2 < W + 34; hx2 += 34) {
        ctx.moveTo(hx2 + hOff, barH2 + 4); ctx.lineTo(hx2 + hOff + barH2 * 0.7, -4);
        ctx.moveTo(hx2 + hOff, H + 4); ctx.lineTo(hx2 + hOff + barH2 * 0.7, H - barH2 - 4);
      }
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = 'rgba(255,70,90,.55)';
      ctx.fillRect(0, barH2 - 2, W, 2);
      ctx.fillRect(0, H - barH2, W, 2);
      var blink = 0.62 + 0.38 * Math.sin(t * 9);  /* E(6차): 골짜기(종전 0.10)에서 경고가 사라지지 않게 */
      ctx.save();
      ctx.globalAlpha = blink;
      ctx.font = '900 ' + Math.round(Math.min(clamp(W * 0.045, 15, 26), Math.max(11, barH2 * 0.62))) + 'px ui-monospace, Menlo, monospace';  /* E(6차): 가로로 넓고 낮은 화면에서 띠보다 커져 분대 배지를 침범하지 않게 */
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      /* G(성능): shadowBlur 제거 — 붉은 언더드로 4방향으로 글로우 근사 */
      ctx.fillStyle = 'rgba(255,40,70,.45)';
      /* E: 보스 이름판과 겹치지 않게 아래 띠에 표시 */
      ctx.fillText('⚠ WARNING ⚠', W / 2 - 2, H - barH2 * 0.5);
      ctx.fillText('⚠ WARNING ⚠', W / 2 + 2, H - barH2 * 0.5);
      ctx.fillText('⚠ WARNING ⚠', W / 2, H - barH2 * 0.5 - 2);
      ctx.fillText('⚠ WARNING ⚠', W / 2, H - barH2 * 0.5 + 2);
      ctx.fillStyle = 'rgba(255,70,90,.92)';
      ctx.fillText('⚠ WARNING ⚠', W / 2, H - barH2 * 0.5);
      ctx.restore();
      /* 등장 충격 링 */
      ctx.save();
      ctx.strokeStyle = 'rgba(255,110,170,' + (0.35 * (1 - bk)).toFixed(3) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(W / 2, H * 0.42, W * (0.12 + bk * 0.5), H * (0.05 + bk * 0.22), 0, 0, 6.2832);
      ctx.stroke();
      ctx.restore();
    }

    var b = S.boss;
    var ap = b ? b.appear : 1;
    /* D(7차): 정답 파괴의 표시 겹 수는 착탄까지 유지(_fxHp) — 실드 숫자·
       체력바·격파 전환이 미사일보다 먼저 일어나지 않는다 */
    var dispHp = b ? (b._fxHp === undefined ? b.hp : Math.max(b.hp, b._fxHp)) : 0;
    var cx = W / 2;
    var art = global.Unit2Art && global.Unit2Art.get();
    var bossW = Math.min(W * 0.92, H * 0.52);
    var bossH = bossW * (art ? art.boss.h / art.boss.w : 0.949);
    var by0 = H * 0.055 + (1 - ap) * bossH * 0.85;

    /* 격파 연출 — hp가 0이 된 뒤에도 몸통이 잠시 남아 흔들리며 사라진다.
       (예전에는 실드가 깨지는 순간 보스가 통째로 사라져 타격감이 없었다) */
    if (b && dispHp <= 0 && (S.phase === 'bossHit' || S.phase === 'bossDown')) {
      var dAlpha = clamp(S.phase === 'bossDown' ? (b.appear === undefined ? 1 : b.appear) : 1, 0, 1);
      if (dAlpha > 0.02) {
        /* E: 격파된 몸통이 기울며 가라앉고, 코어 화염과 연기가 피어오른다 */
        var sink = 1 - dAlpha;
        var dky = Math.sin(t * 26) * bossW * 0.012 * (0.35 + sink);
        ctx.save();
        ctx.globalAlpha = dAlpha * 0.92;
        ctx.translate(cx + dky, H * 0.055 + bossH * 0.5 + sink * bossH * 0.07);
        ctx.rotate(sink * 0.07);
        if (art && art.boss.ok) ctx.drawImage(art.boss.cv, -bossW / 2, -bossH / 2, bossW, bossH);
        ctx.restore();
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        glowOrb(cx, H * 0.055 + bossH * 0.52 + sink * bossH * 0.07,
          bossW * (0.34 + 0.05 * Math.sin(t * 17)), '255,150,80',
          0.20 * dAlpha * (0.7 + 0.3 * Math.sin(t * 23)));
        ctx.restore();
        ctx.save();
        for (var sm = 0; sm < 7; sm++) {
          var sk2 = (t * 0.35 + sm * 0.37) % 1;
          var sx2 = cx + Math.sin(sm * 2.4 + t * 0.8) * bossW * 0.26;
          var sy2 = H * 0.055 + bossH * (0.62 - sk2 * 0.42) + sink * bossH * 0.07;
          ctx.globalAlpha = (1 - sk2) * 0.20 * dAlpha;
          ctx.fillStyle = 'rgba(28,24,38,1)';
          ctx.beginPath(); ctx.arc(sx2, sy2, bossW * (0.05 + sk2 * 0.09), 0, 6.2832); ctx.fill();
        }
        ctx.restore();
        ctx.globalAlpha = 1;
      }
    }

    if (b && dispHp > 0) {
      /* E: 저체력(34% 이하)이면 오라가 붉게 맥동 — 규칙 변화 없는 위기 신호 */
      var hpEarly = dispHp / b.maxHp;
      var lowBoss = hpEarly <= 0.34;
      var hitK = clamp((b._fxHitT || 0) / 0.45, 0, 1);
      var landK = clamp((b._fxLandT || 0) / 0.45, 0, 1);
      /* G(성능): 보스 오라는 전면(W×H) 방사 그라데이션 채움이었다. 반경 밖은
         알파 0이라, 프로필 스프라이트를 보스 크기로 그리는 것으로 대체한다.
         일반 상태는 스톱 그대로 굽고, 저체력 상태는 중심 알파 맥동을
         globalAlpha로 재현한다(중간 스톱 비율 0.10/0.20=0.5로 고정). */
      var auraCache = drawBossScene._aura || (drawBossScene._aura = {});
      var auraKey = lowBoss ? 'low' : 'normal';
      var auraCv = auraCache[auraKey];
      if (auraCv === undefined && typeof document !== 'undefined') {
        try {
          auraCv = document.createElement('canvas'); auraCv.width = 256; auraCv.height = 256;
          var agc = auraCv.getContext('2d');
          var agg = agc.createRadialGradient(128, 128, 128 * 0.1 / 0.95, 128, 128, 128);
          if (lowBoss) {
            agg.addColorStop(0, 'rgba(255,70,80,1)');
            agg.addColorStop(0.55, 'rgba(220,50,70,0.5)');
            agg.addColorStop(1, 'rgba(180,20,50,0)');
          } else {
            agg.addColorStop(0, 'rgba(150,60,220,.22)');
            agg.addColorStop(0.55, 'rgba(110,40,180,.10)');
            agg.addColorStop(1, 'rgba(90,20,150,0)');
          }
          agc.fillStyle = agg; agc.fillRect(0, 0, 256, 256);
        } catch (e) { auraCv = null; }
        auraCache[auraKey] = auraCv;
      }
      if (auraCv) {
        ctx.save();
        if (lowBoss) ctx.globalAlpha *= 0.20 + 0.07 * Math.sin(t * 7);
        ctx.drawImage(auraCv, cx - bossW * 0.95, by0 + bossH * 0.4 - bossW * 0.95,
          bossW * 1.9, bossW * 1.9);
        ctx.restore();
      } else {
        var fg = ctx.createRadialGradient(cx, by0 + bossH * 0.4, bossW * 0.1, cx, by0 + bossH * 0.4, bossW * 0.95);
        if (lowBoss) {
          fg.addColorStop(0, 'rgba(255,70,80,' + (0.20 + 0.07 * Math.sin(t * 7)).toFixed(3) + ')');
          fg.addColorStop(0.55, 'rgba(220,50,70,.10)');
          fg.addColorStop(1, 'rgba(180,20,50,0)');
        } else {
          fg.addColorStop(0, 'rgba(150,60,220,.22)');
          fg.addColorStop(0.55, 'rgba(110,40,180,.10)');
          fg.addColorStop(1, 'rgba(90,20,150,0)');
        }
        ctx.fillStyle = fg;
        ctx.fillRect(0, 0, W, H);
      }

      /* E: 등장 중 양옆 빛기둥 — 강하하는 모선의 무게감 */
      if (S.phase === 'bossIn') {
        for (var pil = -1; pil <= 1; pil += 2) {
          var pilX = cx + pil * bossW * 0.36 - bossW * 0.035;
          var pilG = ctx.createLinearGradient(0, 0, 0, by0 + bossH);
          pilG.addColorStop(0, 'rgba(190,120,255,' + (0.20 * (1 - ap) + 0.04).toFixed(3) + ')');
          pilG.addColorStop(1, 'rgba(190,120,255,0)');
          ctx.fillStyle = pilG;
          ctx.fillRect(pilX, 0, bossW * 0.07, by0 + bossH);
        }
      }

      /* E: 호버링 bob + 피격 떨림 + 착지 스쿼시 (실드 기하는 고정해 판정 정렬 유지) */
      var bobY = ap >= 1 ? Math.sin(t * 1.6) * bossH * 0.008 : 0;
      /* C(심층1): 피격 반응을 프레임 난수 떨림에서 감쇠 스프링 반동으로 —
         아래에서 올라온 포격을 맞고 위로 밀렸다가 기울며 제자리로 돌아온다.
         실드(shY)도 같은 반동을 따라가 몸통과 분리돼 보이지 않는다 */
      var recoilY = hitK > 0 ? -bossH * 0.020 * hitK * Math.sin((1 - hitK) * 9) : 0;
      var recoilTilt = hitK > 0 ? 0.020 * hitK * Math.sin((1 - hitK) * 9 + 0.6) : 0;
      if (art && art.boss.ok) {
        ctx.save();
        ctx.translate(cx, by0 + bossH * 0.5 + recoilY);
        ctx.rotate(recoilTilt);
        ctx.drawImage(art.boss.cv, -bossW / 2,
          -bossH * 0.5 + bobY + bossH * landK * 0.025,
          bossW, bossH * (1 - landK * 0.025));
        ctx.restore();
      }

      /* E: 궤도 에너지 오브 — 저체력이면 붉고 빠르게 돈다 */
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (var oi = 0; oi < 10; oi++) {
        var oang = t * (lowBoss ? 1.5 : 0.9) + oi * 0.6283;
        var ox = cx + Math.cos(oang) * bossW * 0.54;
        var oy = by0 + bossH * 0.46 + Math.sin(oang) * bossH * 0.42;
        glowOrb(ox, oy, lowBoss ? 9 : 7, lowBoss ? '255,120,90' : '210,140,255',
          0.16 + 0.22 * (0.5 + 0.5 * Math.sin(oang)));
      }
      /* E: 저체력 몸통에서 피어오르는 불씨 */
      if (lowBoss) {
        for (var em = 0; em < 10; em++) {
          var ek2 = (t * 0.45 + em * 0.29) % 1;
          var emx = cx + Math.sin(em * 2.7 + t * 1.3) * bossW * 0.34;
          var emy = by0 + bossH * (0.78 - ek2 * 0.55);
          ctx.globalAlpha = (1 - ek2) * 0.55;
          ctx.fillStyle = em % 2 ? '#ffb36b' : '#ff7a6b';
          ctx.beginPath(); ctx.arc(emx, emy, 1.6 + (1 - ek2) * 1.8, 0, 6.2832); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();

      /* 모선 아래 접지 그림자 — 떠 있는 느낌 대신 무게감 */
      ctx.save();
      ctx.translate(cx, by0 + bossH * 0.985);
      ctx.scale(1, 0.22);
      var bsg = ctx.createRadialGradient(0, 0, bossW * 0.05, 0, 0, bossW * 0.5);
      bsg.addColorStop(0, 'rgba(3,5,12,.7)');
      bsg.addColorStop(1, 'rgba(3,5,12,0)');
      ctx.fillStyle = bsg;
      ctx.beginPath(); ctx.arc(0, 0, bossW * 0.5, 0, 6.2832); ctx.fill();
      ctx.restore();

      var shW = bossW * 0.47, shH = shW * 0.36;
      var shX = cx - shW / 2, shY = by0 + bossH * 0.70 + recoilY * 0.7;  /* C(심층1): 실드도 반동 추종 */
      var hpR = dispHp / b.maxHp;

      ctx.save();
      var shg0 = ctx.createRadialGradient(cx, shY + shH, 4, cx, shY + shH, shW * 0.8);
      shg0.addColorStop(0, 'rgba(120,240,255,.18)');
      shg0.addColorStop(1, 'rgba(120,240,255,0)');
      ctx.fillStyle = shg0;
      ctx.beginPath(); ctx.ellipse(cx, shY + shH, shW * 0.8, shH * 0.5, 0, 0, 6.2832); ctx.fill();

      var sg2 = ctx.createLinearGradient(shX, shY, shX, shY + shH);
      sg2.addColorStop(0, 'rgba(170,250,255,.20)');
      sg2.addColorStop(0.6, 'rgba(90,200,255,.14)');
      sg2.addColorStop(1, 'rgba(60,110,200,.34)');
      ctx.fillStyle = sg2;
      rr(ctx, shX, shY, shW, shH, shH * 0.16); ctx.fill();

      ctx.strokeStyle = 'rgba(160,248,255,.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var gx2 = 1; gx2 < 5; gx2++) {
        var lx2 = shX + shW * gx2 / 5;
        ctx.moveTo(lx2, shY + 4); ctx.lineTo(lx2, shY + shH - 4);
      }
      for (var gy2 = 1; gy2 < 3; gy2++) {
        var ly2 = shY + shH * gy2 / 3;
        ctx.moveTo(shX + 4, ly2); ctx.lineTo(shX + shW - 4, ly2);
      }
      ctx.stroke();

      var band = shY + ((t * 60) % Math.max(20, shH));
      ctx.strokeStyle = 'rgba(200,255,255,.35)';
      ctx.lineWidth = Math.max(1, shH * 0.03);
      ctx.beginPath(); ctx.moveTo(shX + 2, band); ctx.lineTo(shX + shW - 2, band); ctx.stroke();

      /* G(성능): shadowBlur 제거 — 넓고 옅은 스트로크 1겹을 밑에 깔아 글로우 근사 */
      ctx.save();
      rr(ctx, shX, shY, shW, shH, shH * 0.16);
      ctx.strokeStyle = 'rgba(140,245,255,.20)';
      ctx.lineWidth = Math.max(2.4, shH * 0.05) + Math.max(8, shH * 0.22) * 1.5;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(170,252,255,' + (0.45 + hpR * 0.45).toFixed(3) + ')';
      ctx.lineWidth = Math.max(2.4, shH * 0.05);
      ctx.stroke();
      ctx.restore();

      /* E: 피격 순간 실드 국소 섬광 + 팽창 링 — 전면 플래시 없이 타격 지점만 번쩍인다 */
      if (hitK > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(255,205,110,' + (hitK * 0.26).toFixed(3) + ')';
        rr(ctx, shX, shY, shW, shH, shH * 0.16); ctx.fill();
        ctx.strokeStyle = 'rgba(255,230,170,' + (hitK * 0.65).toFixed(3) + ')';
        ctx.lineWidth = Math.max(2, shH * 0.045);
        ctx.beginPath();
        ctx.ellipse(cx, shY + shH * 0.5, shW * (0.56 + (1 - hitK) * 0.16), shH * (0.72 + (1 - hitK) * 0.30), 0, 0, 6.2832);
        ctx.stroke();
        ctx.restore();
      }
      /* E: 마모 72% 초과 — 다음 겹 파괴 임박을 주황 깜빡임으로 예고 */
      var wearK = clamp(((b.wear || 0) - 0.72) / 0.28, 0, 1);
      if (wearK > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(255,170,90,' + (wearK * (0.35 + 0.30 * Math.sin(t * 24))).toFixed(3) + ')';
        ctx.lineWidth = Math.max(2, shH * 0.04);
        rr(ctx, shX, shY, shW, shH, shH * 0.16); ctx.stroke();
        for (var wi = 0; wi < 6; wi++) {
          var wang = wi * 1.047 + t * 2.4;
          glowOrb(cx + Math.cos(wang) * shW * 0.52, shY + shH * 0.5 + Math.sin(wang) * shH * 0.58,
            7, '255,190,110', wearK * 0.5);
        }
        ctx.restore();
      }

      ctx.strokeStyle = 'rgba(255,225,170,' + Math.min(0.95, 0.2 + (1 - hpR) * 0.55 + hitK * 0.25).toFixed(3) + ')';
      ctx.lineWidth = Math.max(1, shH * 0.02);
      var cracks = Math.round((1 - hpR) * 8);
      for (var c2 = 0; c2 < cracks; c2++) {
        var sx0 = shX + ((c2 * 37) % 100) / 100 * shW;
        var sy0 = shY + ((c2 * 61) % 100) / 100 * shH;
        ctx.beginPath();
        ctx.moveTo(sx0, sy0);
        ctx.lineTo(sx0 + (c2 % 2 ? 1 : -1) * shH * 0.18, sy0 + shH * 0.24);
        ctx.lineTo(sx0 + (c2 % 2 ? -1 : 1) * shH * 0.09, sy0 + shH * 0.44);
        ctx.stroke();
      }

      /* C(심층1): 현재 겹 안의 마모(wear)만큼 금이 자란다 — 종전 금은
         남은 겹 수로만 정해져 직접 사격으로 깎는 동안 실드 표면이 변하지
         않았고, 파괴가 예고 없이 왔다. 겹마다 금 위치가 달라진다 */
      var wearFrac = clamp(b.wear || 0, 0, 1);
      if (wearFrac > 0.04) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255,196,130,' + (0.22 + 0.55 * wearFrac).toFixed(3) + ')';
        ctx.lineWidth = Math.max(1, shH * 0.022);
        var wearCracks = Math.max(1, Math.round(wearFrac * 6));
        for (var wc = 0; wc < wearCracks; wc++) {
          var wx0 = shX + ((wc * 53 + dispHp * 29) % 88 + 6) / 100 * shW;
          var wy0 = shY + ((wc * 41 + dispHp * 17) % 60 + 8) / 100 * shH;
          var wlen = shH * (0.16 + 0.34 * wearFrac);
          var wdir = wc % 2 ? 1 : -1;
          ctx.beginPath();
          ctx.moveTo(wx0, wy0);
          ctx.lineTo(wx0 + wdir * wlen * 0.45, wy0 + wlen * 0.55);
          ctx.lineTo(wx0 + wdir * wlen * 0.12, wy0 + wlen);
          ctx.lineTo(wx0 + wdir * wlen * 0.55, wy0 + wlen * 1.25);
          ctx.stroke();
        }
        ctx.restore();
      }

      /* v3 실드 구체 — 위도·경도 와이어프레임이 회전하는 입체 방어막 */
      ctx.save();
      rr(ctx, shX, shY, shW, shH, shH * 0.16); ctx.clip();
      var scx = cx, scy = shY + shH * 0.5, srx = shW * 0.54, sry = shH * 0.68;
      ctx.save();
      ctx.translate(scx, scy); ctx.scale(1, sry / srx);
      var fres = ctx.createRadialGradient(0, 0, srx * 0.55, 0, 0, srx);
      fres.addColorStop(0, 'rgba(140,240,255,0)');
      fres.addColorStop(0.82, 'rgba(140,240,255,.10)');
      fres.addColorStop(1, 'rgba(190,252,255,.34)');
      ctx.fillStyle = fres;
      ctx.beginPath(); ctx.arc(0, 0, srx, 0, 6.2832); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(170,248,255,.20)';
      ctx.lineWidth = Math.max(1, shH * 0.016);
      for (var li = -2; li <= 2; li++) {
        var lf = li * 0.38;
        ctx.beginPath();
        ctx.ellipse(scx, scy + lf * sry, srx * Math.sqrt(Math.max(0.05, 1 - lf * lf)), sry * 0.17, 0, 0, 6.2832);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(190,252,255,.26)';
      for (var lo = 0; lo < 3; lo++) {
        var lrx = Math.abs(Math.cos(t * 0.75 + lo * 1.047)) * srx;
        ctx.beginPath();
        ctx.ellipse(scx, scy, Math.max(1.5, lrx), sry, 0, 0, 6.2832);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(205,254,255,.5)';
      ctx.lineWidth = Math.max(1.2, shH * 0.022);
      ctx.beginPath(); ctx.ellipse(scx, scy, srx, sry, 0, 0, 6.2832); ctx.stroke();
      glowOrb(scx - srx * 0.36, scy - sry * 0.42, srx * 0.42, '210,255,255', 0.28);
      ctx.restore();

      /* 숫자 판 — 밝은 실드 위에서도 읽히게 어두운 받침 */
      ctx.fillStyle = 'rgba(4,12,22,.62)';
      rr(ctx, cx - shW * 0.21, shY + shH * 0.08, shW * 0.42, shH * 0.70, shH * 0.16); ctx.fill();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '900 ' + (shH * 0.40 * (1 + hitK * 0.20)).toFixed(0) + 'px ui-monospace, Menlo, monospace';   /* E: 피격 시 숫자 팝 */
      ctx.fillStyle = 'rgba(240,255,255,1)';
      ctx.fillText(String(dispHp), cx, shY + shH * 0.36);
      ctx.font = '800 ' + Math.max(9, shH * 0.15).toFixed(0) + 'px ui-monospace, Menlo, monospace';
      ctx.fillStyle = 'rgba(215,250,255,.98)';
      ctx.fillText('겹 남음', cx, shY + shH * 0.62);

      ctx.fillStyle = 'rgba(0,20,30,.55)';
      rr(ctx, shX + shW * 0.07, shY + shH * 0.82, shW * 0.86, Math.max(4, shH * 0.09), 99); ctx.fill();
      /* 직접 사격으로 마모된 구간 — 주황으로 먼저 깔고 남은 실드를 덮는다 */
      var wearR = clamp((dispHp - (b.wear || 0)) / b.maxHp, 0, 1);
      var bh2 = Math.max(4, shH * 0.09), bx2 = shX + shW * 0.07, bw2 = shW * 0.86;
      if (hpR > wearR && bw2 * (hpR - wearR) > 0.6) {
        ctx.fillStyle = 'rgba(255,168,92,.72)';
        rr(ctx, bx2, shY + shH * 0.82, bw2 * hpR, bh2, 99); ctx.fill();
      }
      ctx.fillStyle = hpR > 0.4 ? 'rgba(130,245,255,.95)' : 'rgba(255,120,190,.95)';
      if (bw2 * wearR > 0.5) { rr(ctx, bx2, shY + shH * 0.82, bw2 * wearR, bh2, 99); ctx.fill(); }

      /* E(6차): 과열 진행 핍 — 종전엔 점화 토스트 한 번뿐이라 3연속 중 몇 번째인지,
         오답으로 끊겼는지 화면에서 읽을 수 없었다. 실드 테두리도 주황으로 달아오르고
         다음 핍이 맥동해 '한 번 더 맞히면 폭발'을 예고한다(수치·규칙 불변) */
      if (b.overheatOn) {
        var ohN = clamp(b.overheat || 0, 0, 3);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(255,140,70,' + (0.30 + ohN * 0.16 + 0.10 * Math.sin(t * 10)).toFixed(3) + ')';
        ctx.lineWidth = Math.max(2, shH * 0.045);
        rr(ctx, shX - 3, shY - 3, shW + 6, shH + 6, shH * 0.18); ctx.stroke();
        ctx.restore();
        var pipY = Math.min(shY + shH + 17, H * 0.72);
        var pipR = clamp(shH * 0.11, 4, 7);
        /* C(7차): 2/3에서는 핍 세기 없이도 다음 정답이 폭발임을 문구로 알린다
           (알약만 넓히고 수치·규칙은 그대로) */
        var ohReady = ohN >= 2;
        var pillW = ohReady ? 156 : 116;
        ctx.save();
        ctx.fillStyle = 'rgba(16,8,4,.66)';
        rr(ctx, cx - pillW / 2, pipY - 11, pillW, 22, 11); ctx.fill();
        ctx.strokeStyle = ohReady ? 'rgba(255,170,90,.85)' : 'rgba(255,150,80,.5)';
        ctx.lineWidth = 1;
        rr(ctx, cx - pillW / 2, pipY - 11, pillW, 22, 11); ctx.stroke();
        ctx.font = '800 10px ui-monospace, Menlo, monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#ffca9e';
        ctx.fillText(ohReady ? '🔥 다음 정답 폭발' : '🔥 과열', cx - (ohReady ? 32 : 34), pipY + 0.5);
        for (var ohI = 0; ohI < 3; ohI++) {
          var ohX = cx + (ohReady ? 26 : 2) + ohI * (pipR * 2 + 7);
          var ohOn = ohI < ohN;
          var ohNext = ohI === ohN;
          ctx.beginPath();
          ctx.arc(ohX, pipY, pipR * (ohNext ? 1 + 0.18 * Math.sin(t * 10) : 1), 0, 6.2832);
          if (ohOn) { ctx.fillStyle = '#ff9a4d'; ctx.fill(); }
          else {
            ctx.strokeStyle = ohNext ? 'rgba(255,190,120,.95)' : 'rgba(255,170,110,.4)';
            ctx.lineWidth = 1.6; ctx.stroke();
          }
        }
        ctx.restore();
      }
      ctx.restore();

      var nmFs = Math.max(10, bossW * 0.032);
      /* H: 카메라 줌(1.026, 피벗 0.62H)이 화면 위쪽을 ~10px 밀어 올려
         이름판 상단이 캔버스 위로 잘렸다. 판을 8→18로 내려 온전히 보이게 한다 */
      /* R1(3차개선): 좁은 화면(캔버스 폭 430px 미만)에서는 이름판을 그리지 않는다.
         같은 이름·실드 수를 캔버스 위 DOM 리본(#boss-tag, 우상단)이 이미 읽히게
         보여 주는데, 폭이 좁으면 가운데 이름판과 그 리본이 겹쳤다(360·390에서
         글자 위에 글자). 넓은 화면에서만 장면 속 이름판을 남긴다. */
      var plateOn = W >= 430;
      /* R3(실플레이): 우상단 리본(#boss-tag) 폭을 실측해, 이름판이 리본과 닿으면
         이름판을 접는다 — 1280×720(캔버스 폭 552)에서 최종 보스 이름판
         '최종 보스 · 외계 모선' 오른쪽이 '과열까지 N겹' 칩이 붙은 리본 뒤로 가려
         '최종 보스 · 외계 모'로 잘려 보였다. 이름판을 접을 때는 실드 바도
         왼쪽 짧은 배치로 돌려(아래 !plateOn 규칙) 바 끝이 리본 뒤로 가지 않게 한다 */
      var nmW = 0;
      var ribbonW = measureBossTag();
      if (plateOn) {
        ctx.font = '800 ' + nmFs.toFixed(0) + 'px ui-monospace, Menlo, monospace';
        nmW = measureW(b.name) + nmFs * 1.6;
        if (ribbonW > 0 && cx + nmW / 2 + 8 > W - ribbonW - 6) plateOn = false;
      }
      /* R2: 설명 배너가 떠 있으면 이름판은 그리지 않는다 — 배너가 반투명이라
         뒤에 깔린 이름판 글자가 비쳐 보였다(768·1280). 실드 바 자리는 그대로
         두어 배너가 뜰 때 바가 움직이지 않게 한다. */
      var feedOn = !!(el.feed && el.feed.classList.contains('on'));
      var nmY = plateOn ? 18 : 10;
      if (plateOn && !feedOn) {
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(8,10,22,.6)';
        rr(ctx, cx - nmW / 2, nmY, nmW, nmFs * 1.9, nmFs);
        ctx.fill();
        ctx.strokeStyle = 'rgba(150,240,255,.35)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#eaf8ff';
        ctx.fillText(b.name, cx, nmY + nmFs * 0.98);
      }

      /* ── 보스 전체 실드 체력 바 — 직접 사격으로도 이 바가 즉시 줄어든다 ── */
      var bwid = Math.min(W * 0.70, 520);
      /* R3: 이름판을 접은 화면(!plateOn)에서 바를 12에 두면 카메라 줌(≈1.03,
         위쪽으로 7~10px 밀어 올림)에 윗부분이 잘려 DOM 타이머 바 바로 뒤에
         반쯤 가렸다 — 17로 내려 타이머 바(0~5px) 밑에 온전히 보이게 한다 */
      var barY = plateOn ? nmY + nmFs * 1.9 + 5 : 17;
      var barH2 = Math.max(6, nmFs * 0.38);
      /* R1: 이름판을 안 그리는 좌은 화면에서는 우상단 리본(#boss-tag)이 그 자리를
         쓰므로, 실드 바는 리본을 피해 왼쪽에 짧게 놀인다(겹치면 바 오른쪽 끝이
         리본 뒤로 가려져 남은 실드를 잘못 읽는다) */
      if (!plateOn) {
        bwid = Math.min(W * 0.44, 210);
        /* R3: 0.44·W만으로는 좁은 캔버스(390·360)에서 바 끝이 리본(227px) 뒤로
           32~55px 들어갔다 — 리본 실측 폭 앞에서 바를 끊어 왼쪽에 완전히 보이게 */
        if (ribbonW > 0) bwid = Math.min(bwid, Math.max(48, W - 10 - ribbonW - 6 - 8));
      }
      var bx0 = plateOn ? cx - bwid / 2 : 8;
      var fracAll = clamp(dispHp / b.maxHp, 0, 1);
      var fracLive = clamp((dispHp - (b.wear || 0)) / b.maxHp, 0, 1);
      ctx.fillStyle = 'rgba(6,10,20,.72)';
      rr(ctx, bx0 - 2, barY - 2, bwid + 4, barH2 + 4, 99); ctx.fill();
      if (bwid * fracAll > 0.6) {
        ctx.fillStyle = 'rgba(255,152,96,.8)';
        rr(ctx, bx0, barY, bwid * fracAll, barH2, 99); ctx.fill();
      }
      if (bwid * fracLive > 0.5) {
        var hg = ctx.createLinearGradient(bx0, 0, bx0 + bwid, 0);
        hg.addColorStop(0, 'rgba(120,242,255,.96)');
        hg.addColorStop(1, 'rgba(150,190,255,.96)');
        ctx.fillStyle = hg;
        rr(ctx, bx0, barY, bwid * fracLive, barH2, 99); ctx.fill();
      }
      /* E: 겹 단위 눈금 — 남은 레이어를 한눈에 센다 */
      if (b.maxHp > 1 && b.maxHp <= 24) {
        ctx.strokeStyle = 'rgba(4,14,24,.55)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (var tk = 1; tk < b.maxHp; tk++) {
          var tx2 = bx0 + bwid * tk / b.maxHp;
          ctx.moveTo(tx2, barY + 1); ctx.lineTo(tx2, barY + barH2 - 1);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(190,248,255,.42)';
      ctx.lineWidth = 1;
      rr(ctx, bx0 - 2, barY - 2, bwid + 4, barH2 + 4, 99); ctx.stroke();
      /* E: 저체력 체력바 붉은 맥동 테두리 */
      if (lowBoss) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(255,110,120,' + (0.35 + 0.30 * Math.sin(t * 8)).toFixed(3) + ')';
        ctx.lineWidth = 2;
        rr(ctx, bx0 - 3, barY - 3, bwid + 6, barH2 + 6, 99); ctx.stroke();
        ctx.restore();
      }

      /* C(심층1): 오답 반격 빔 — 예고(0.65→0.40: 눈 글로우가 차오르고
         조준선이 가늘게 수렴, 표적 링이 좁아짐) → 스트라이크(0.40→0:
         굵은 빔이 꽂히고 링이 퍼지며 사라짐). 종전엔 첫 프레임부터
         최대 굵기라 '이미 맞은 뒤'처럼 보였다 */
      if ((b._fxHurtT || 0) > 0) {
        var hurtT2 = b._fxHurtT;
        var chargeK = clamp((0.65 - hurtT2) / 0.25, 0, 1);
        var strikeK = hurtT2 <= 0.40 ? clamp(hurtT2 / 0.40, 0, 1) : 0;
        var sqY = proj(0, 0, G.zSquad).y;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        var eyeR = bossW * (0.05 + 0.06 * chargeK);
        var eyeA = hurtT2 > 0.40 ? 0.15 + 0.45 * chargeK : 0.60 * strikeK;
        glowOrb(cx - bossW * 0.16, by0 + bossH * 0.34 + recoilY, eyeR, '255,60,90', eyeA);
        glowOrb(cx + bossW * 0.16, by0 + bossH * 0.34 + recoilY, eyeR, '255,60,90', eyeA);
        for (var bi2 = -1; bi2 <= 1; bi2 += 2) {
          var ex2 = cx + bi2 * bossW * 0.16, ey2 = by0 + bossH * 0.34 + recoilY;
          if (hurtT2 > 0.40) {
            ctx.strokeStyle = 'rgba(255,90,120,' + (0.10 + 0.28 * chargeK).toFixed(3) + ')';
            ctx.lineWidth = 1 + 2.2 * chargeK;
            ctx.beginPath(); ctx.moveTo(ex2, ey2); ctx.lineTo(cx, sqY - 26); ctx.stroke();
          } else {
            ctx.strokeStyle = 'rgba(255,70,100,' + (0.42 * strikeK).toFixed(3) + ')';
            ctx.lineWidth = 3 + 11 * strikeK;
            ctx.beginPath(); ctx.moveTo(ex2, ey2); ctx.lineTo(cx, sqY - 26); ctx.stroke();
            ctx.strokeStyle = 'rgba(255,220,228,' + (0.85 * strikeK).toFixed(3) + ')';
            ctx.lineWidth = 1.6 + 2.4 * strikeK;
            ctx.beginPath(); ctx.moveTo(ex2, ey2); ctx.lineTo(cx, sqY - 26); ctx.stroke();
            glowOrb(cx, sqY - 26, 26 * strikeK + 6, '255,110,140', 0.55 * strikeK);
          }
        }
        var ringR = hurtT2 > 0.40 ? 58 - 22 * chargeK : 36 + 38 * (1 - strikeK);
        var ringA = hurtT2 > 0.40 ? 0.20 + 0.45 * chargeK : 0.65 * strikeK;
        ctx.strokeStyle = 'rgba(255,110,140,' + ringA.toFixed(3) + ')';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(cx, sqY - 18, ringR, ringR * 0.30, 0, 0, 6.2832);
        ctx.stroke();
        ctx.restore();
      }
    }

    /* E(6차): 보스 등장 안내문 — data의 boss.intro가 저장만 되고 어디에도
       표시되지 않았다. 등장 연출 동안 실드 아래 빈 공간에 페이드인해 읽을 시간을
       주고, 첫 문항이 뜨면 사라져 식 판단을 가리지 않는다 */
    if (S.phase === 'bossIn' && b && b.intro && ap > 0.3) {
      ctx.save();
      ctx.globalAlpha = clamp((ap - 0.3) / 0.35, 0, 1);
      var inFs = clamp(W * 0.034, 12, 15);
      ctx.font = '700 ' + inFs.toFixed(0) + 'px ui-monospace, Menlo, monospace';
      var inMaxW = Math.min(W - 44, 460);
      /* C(10x r5·성능): 안내문 줄바꿈은 문구·폰트·폭만으로 정해지는데 종전에는
         등장 연출 내내 프레임마다 글자 수만큼 measureText를 다시 했다 */
      var inKey = inFs.toFixed(0) + '|' + inMaxW + '|' + b.intro;
      var inCache = drawBossScene._intro;
      if (!inCache || inCache.key !== inKey) {
        var inLines0 = [], inCur = '';
        for (var inI = 0; inI < b.intro.length; inI++) {
          var inCh = b.intro[inI];
          if (inCur && ctx.measureText(inCur + inCh).width > inMaxW - 28) { inLines0.push(inCur); inCur = inCh === ' ' ? '' : inCh; }
          else inCur += inCh;
        }
        if (inCur) inLines0.push(inCur);
        inLines0 = inLines0.slice(0, 2);
        var inW0 = 0;
        for (var inJ = 0; inJ < inLines0.length; inJ++) inW0 = Math.max(inW0, ctx.measureText(inLines0[inJ]).width);
        inCache = { key: inKey, lines: inLines0, w: inW0 + 30 };
        drawBossScene._intro = inCache;
      }
      var inLines = inCache.lines, inW = inCache.w;
      var inH = inLines.length * (inFs + 5) + 14;
      var inY = Math.min(by0 + bossH * 0.94, H * 0.74 - inH);
      ctx.fillStyle = 'rgba(8,10,24,.72)';
      rr(ctx, cx - inW / 2, inY, inW, inH, 12); ctx.fill();
      ctx.strokeStyle = 'rgba(255,150,170,.4)';
      ctx.lineWidth = 1.2;
      rr(ctx, cx - inW / 2, inY, inW, inH, 12); ctx.stroke();
      ctx.fillStyle = '#ffe3ea';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (var inK = 0; inK < inLines.length; inK++)
        ctx.fillText(inLines[inK], cx, inY + 7 + (inFs + 5) * (inK + 0.5));
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    /* 분대 (아래쪽, 정중앙) — 게이트전과 같은 원근 대형 */
    drawSquad(t, W / 2, proj(0, 0, G.zSquad).y);
    drawSquadBadge(squadVisual(S.squad));

    drawBullets();
    drawBossImpacts();
    drawBossBolts();
    if (S.volley) drawBossVolley();
    drawHoloScan(t);
  }

  /* ------------------------------------------------------------ title art */
  function drawTitle(t) {
    if (!TX) return;
    TX.setTransform(TDPR, 0, 0, TDPR, 0, 0);
    TX.clearRect(0, 0, TW, TH);
    var w = TW, h = TH;
    var art = global.Unit2Art;
    var im = art ? ((w / h) < 0.9 ? art.bg.tall : art.bg.wide) : null;
    var ok = !!(im && im.naturalWidth);
    var hz, vx = w / 2;

    if (ok) {
      var iw = im.naturalWidth, ih = im.naturalHeight;
      var s = Math.max(w / iw, h / ih);
      /* E(심층2): 배경을 중앙 정렬+바닥 정렬로 깔면 와이드 이미지의
         소실점(0.415)이 데스크톱 정사각 아트에서 화면 35% 지점까지
         밀려 게이트·분대 전체가 왼쪽으로 쏠리고 오른쪽이 비었다.
         소실점을 화면 중앙에, 지평선을 높이 58%에 앵커링하되 빈틈이
         생기지 않는 범위로 클램프한다(세로 이미지도 지평선 0.555로
         구분 — 종전에는 와이드 값 0.605를 그대로 써서 데크가 어긋났다). */
      var wideT = (iw / ih) >= 1.2;
      var hyT = wideT ? (art.HORIZON || 0.605) : 0.555;
      var vxT = wideT ? 0.415 : 0.5;
      var dx = clamp(w / 2 - vxT * iw * s, w - iw * s, 0);
      var dy = clamp(h * 0.58 - hyT * ih * s, h - ih * s, 0);
      TX.drawImage(im, dx, dy, iw * s, ih * s);
      hz = dy + hyT * ih * s;
      vx = dx + vxT * iw * s;
    } else {
      var g = TX.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#05030f');
      g.addColorStop(0.55, '#1c1144');
      g.addColorStop(1, '#0a0716');
      TX.fillStyle = g;
      TX.fillRect(0, 0, w, h);
      hz = h * 0.6;
      TX.fillStyle = '#141c2c';
      TX.beginPath();
      TX.moveTo(0, h); TX.lineTo(w * 0.5 - 8, hz);
      TX.lineTo(w * 0.5 + 8, hz); TX.lineTo(w, h); TX.closePath(); TX.fill();
    }

    var deckH = Math.max(40, h - hz);

    /* v114(D): 타이틀 배경 연출 — 하늘 별 반짝임 + 지평선 글로우로 깊이감 */
    for (var st = 0; st < 70; st++) {
      var sx = ((st * 137.5) % 100) / 100 * w;
      var sy = ((st * 89.3) % 100) / 100 * Math.max(30, hz * 0.92);
      var tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.7 + (st % 5) * 0.23) + st * 1.7));
      TX.globalAlpha = 0.55 * tw;
      TX.fillStyle = st % 7 === 0 ? '#ffe9a8' : '#cfeaff';
      TX.beginPath(); TX.arc(sx, sy, st % 9 === 0 ? 1.9 : 1.1, 0, 6.2832); TX.fill();
    }
    TX.globalAlpha = 1;
    var hgl = TX.createLinearGradient(0, hz - deckH * 0.16, 0, hz + deckH * 0.10);
    hgl.addColorStop(0, 'rgba(125,246,255,0)');
    hgl.addColorStop(0.62, 'rgba(125,246,255,.20)');
    hgl.addColorStop(1, 'rgba(125,246,255,0)');
    TX.fillStyle = hgl;
    TX.fillRect(0, hz - deckH * 0.16, w, deckH * 0.26);

    /* E(심층2): 타이틀 데크 흐름 — 소실점에서 퍼져 나오는 이음매가
       아래로 가속하며 지나가 정지 그림이 아니라 달리는 교량으로
       읽힌다. 위상은 제곱 곡선이라 먼 곳에서는 촘촘하고 가까울수록
       빠르게 벌어지는 실제 원근 흐름을 따른다(모션 축소 시 정지). */
    var flowT = reducedMotion() ? 0 : t;
    TX.lineCap = 'round';
    for (var fi = 0; fi < 8; fi++) {
      var ph = (flowT * 0.42 + fi / 8) % 1;
      var fy = hz + deckH * Math.pow(ph, 2.1);
      var fHalf = w * (0.035 + 0.40 * Math.pow(ph, 1.55));
      TX.strokeStyle = 'rgba(150,230,255,' + (0.05 + 0.17 * ph).toFixed(3) + ')';
      TX.lineWidth = 1 + 2.2 * ph;
      TX.beginPath();
      TX.moveTo(vx - fHalf, fy);
      TX.lineTo(vx + fHalf, fy);
      TX.stroke();
    }
    /* 데크 양옆 가이드 라인 — 소실점으로 수렴 */
    [-1, 1].forEach(function (sgnT) {
      TX.strokeStyle = sgnT < 0 ? 'rgba(120,240,255,.30)' : 'rgba(255,150,200,.30)';
      TX.lineWidth = 2;
      TX.beginPath();
      TX.moveTo(vx + sgnT * w * 0.035, hz);
      TX.lineTo(vx + sgnT * w * 0.435, h);
      TX.stroke();
    });

    if (art) {
      var pack = art.get();
      var far = [[0.44, 'kid'], [0.48, 'big'], [0.52, 'kid'], [0.56, 'kid']];
      for (var i1 = 0; i1 < far.length; i1++) {
        var s1 = pack[ENEMY_ART[far[i1][1]]] || pack.alien;
        if (!s1.ok) continue;
        var h1 = Math.min(deckH * 0.13, w * 0.045);
        var w1 = h1 * s1.w / s1.h;
        var ax1 = vx + (far[i1][0] - 0.5) * w * 1.05;
        var ay1 = hz + deckH * 0.035;
        TX.drawImage(s1.cv, ax1 - w1 / 2, ay1 - h1, w1, h1);
      }
      var near = [[0.14, 'kid', 0.20], [0.24, 'big', 0.26], [0.86, 'kid', 0.22], [0.78, 'big', 0.28]];
      for (var i2 = 0; i2 < near.length; i2++) {
        var s2 = pack[ENEMY_ART[near[i2][1]]] || pack.alien;
        if (!s2.ok) continue;
        var h2 = deckH * near[i2][2];
        var w2 = h2 * s2.w / s2.h;
        var ax2 = vx + (near[i2][0] - 0.5) * w * 1.15 + Math.sin(t * 1.6 + i2) * 2;
        var ay2 = hz + deckH * (0.42 + (i2 % 2) * 0.08);
        TX.drawImage(s2.cv, ax2 - w2 / 2, ay2 - h2, w2, h2);
      }
    }

    function gate(gx, gw, label, rgb, pulse) {
      var gy = hz + deckH * 0.14;
      var gh = deckH * 0.60;
      var alpha = 0.26 + pulse * 0.12;
      var fg2 = TX.createRadialGradient(gx, gy + gh, 1, gx, gy + gh, gw * 1.1);
      fg2.addColorStop(0, 'rgba(' + rgb + ',' + (alpha * 0.8).toFixed(2) + ')');
      fg2.addColorStop(1, 'rgba(' + rgb + ',0)');
      TX.fillStyle = fg2;
      TX.beginPath(); TX.ellipse(gx, gy + gh, gw * 1.1, gw * 0.24, 0, 0, 6.2832); TX.fill();

      var lg2 = TX.createLinearGradient(0, gy, 0, gy + gh);
      lg2.addColorStop(0, 'rgba(' + rgb + ',' + (alpha + 0.2).toFixed(2) + ')');
      lg2.addColorStop(0.55, 'rgba(' + rgb + ',' + (alpha * 0.7).toFixed(2) + ')');
      lg2.addColorStop(1, 'rgba(' + rgb + ',' + (alpha * 0.3).toFixed(2) + ')');
      TX.fillStyle = lg2;
      TX.fillRect(gx - gw / 2, gy, gw, gh);
      TX.strokeStyle = 'rgba(' + rgb + ',.26)';
      TX.lineWidth = 1;
      for (var ly = gy + 4; ly < gy + gh; ly += 5) {
        TX.beginPath(); TX.moveTo(gx - gw / 2 + 1, ly); TX.lineTo(gx + gw / 2 - 1, ly); TX.stroke();
      }
      var pw = Math.max(3, gw * 0.055);
      [gx - gw / 2 - pw / 2, gx + gw / 2 - pw / 2].forEach(function (px) {
        var mg = TX.createLinearGradient(px, 0, px + pw, 0);
        mg.addColorStop(0, '#5b6b86');
        mg.addColorStop(0.45, '#243247');
        mg.addColorStop(1, '#0f1725');
        TX.fillStyle = mg;
        TX.fillRect(px, gy - pw * 0.6, pw, gh + pw * 0.6);
        TX.fillStyle = 'rgba(' + rgb + ',.95)';
        TX.fillRect(px + pw * 0.34, gy, Math.max(1.4, pw * 0.3), gh);
        TX.fillStyle = 'rgba(255,255,255,.35)';
        TX.fillRect(px + pw * 0.08, gy, Math.max(1, pw * 0.12), gh);
      });
      TX.strokeStyle = 'rgba(255,255,255,.8)';
      TX.lineWidth = Math.max(2, gh * 0.035);
      TX.beginPath(); TX.moveTo(gx - gw / 2, gy); TX.lineTo(gx + gw / 2, gy); TX.stroke();
      TX.strokeStyle = 'rgba(' + rgb + ',.95)';
      TX.lineWidth = Math.max(2, gh * 0.03);
      TX.beginPath(); TX.moveTo(gx - gw / 2, gy + gh); TX.lineTo(gx + gw / 2, gy + gh); TX.stroke();
      TX.save();
      TX.font = '900 ' + Math.max(13, gw * (0.29 + pulse * 0.035)).toFixed(0) + 'px ui-monospace, Menlo, monospace';  /* v114(D): 라벨 맥동 */
      TX.textAlign = 'center';
      TX.textBaseline = 'middle';
      /* G(성능): shadowBlur 제거 — 색상 언더드로 4방향으로 글로우 근사 */
      TX.fillStyle = 'rgba(' + rgb + ',.45)';
      TX.fillText(label, gx - 2, gy + gh * 0.36);
      TX.fillText(label, gx + 2, gy + gh * 0.36);
      TX.fillText(label, gx, gy + gh * 0.36 - 2);
      TX.fillText(label, gx, gy + gh * 0.36 + 2);
      TX.fillStyle = '#ffffff';
      TX.fillText(label, gx, gy + gh * 0.36);
      TX.restore();
    }
    gate(vx - w * 0.115, w * 0.175, '+5', '120,240,255', 0.5 + 0.5 * Math.sin(t * 3));
    gate(vx + w * 0.115, w * 0.175, '×2', '255,110,225', 0.5 + 0.5 * Math.sin(t * 3 + 2));

    for (var b2 = 0; b2 < 3; b2++) {
      var bx = vx - w * 0.02 + b2 * w * 0.02;
      var byy = h - deckH * 0.10;
      var tx = bx + (b2 - 1) * w * 0.022;
      var ty = byy - deckH * 0.30;
      TX.strokeStyle = 'rgba(125,246,255,' + (0.34 + 0.26 * Math.abs(Math.sin(t * 17 + b2 * 2.1))).toFixed(2) + ')';  /* v114(D): 사격 빔 깜빡임 */
      TX.lineWidth = 3.4 + 1.4 * Math.abs(Math.sin(t * 17 + b2 * 2.1));
      TX.beginPath(); TX.moveTo(bx, byy); TX.lineTo(tx, ty); TX.stroke();
      TX.strokeStyle = 'rgba(255,255,255,.9)';
      TX.lineWidth = 1.4;
      TX.beginPath(); TX.moveTo(bx, byy); TX.lineTo(tx, ty); TX.stroke();
      TX.fillStyle = '#e6fdff';
      TX.beginPath(); TX.arc(tx, ty, 2.4, 0, 6.2832); TX.fill();
      TX.fillStyle = 'rgba(125,246,255,.35)';
      TX.beginPath(); TX.arc(tx, ty, 7, 0, 6.2832); TX.fill();
    }

    if (art) {
      var mpack = art.get().marine;
      var mH = Math.min(deckH * 0.34, h * 0.235);
      for (var i3 = 0; i3 < 5; i3++) {
        var sprM = mpack;
        if (!sprM.ok) continue;
        var mw = mH * sprM.w / sprM.h;
        var mx2 = vx + (i3 - 2) * mw * 0.84;
        var my2 = h - 4 - (i3 % 2) * (mH * 0.06) - Math.abs(Math.sin(t * 8 + i3)) * mH * 0.02;
        TX.drawImage(sprM.cv, mx2 - mw / 2, my2 - mH, mw, mH);
      }
    }

    /* v114(D): 비네트 + 하단 페이드 — 액자 안에서 시선이 중앙 게이트로 모이게 */
    var vg = TX.createRadialGradient(w / 2, h * 0.46, Math.min(w, h) * 0.34, w / 2, h * 0.52, Math.max(w, h) * 0.78);
    vg.addColorStop(0, 'rgba(4,8,18,0)');
    vg.addColorStop(1, 'rgba(4,8,18,.42)');
    TX.fillStyle = vg;
    TX.fillRect(0, 0, w, h);
    var bf = TX.createLinearGradient(0, h * 0.86, 0, h);
    bf.addColorStop(0, 'rgba(5,10,20,0)');
    bf.addColorStop(1, 'rgba(5,10,20,.38)');
    TX.fillStyle = bf;
    TX.fillRect(0, h * 0.86, w, h * 0.14);

    /* E(7차·성능): 스캔라인을 높이/5번의 fillRect 대신 1x5 패턴 1회
       채움으로 그린다(줄 위치·알파 동일). */
    TX.globalAlpha = 0.04;
    if (drawTitle._scan === undefined && typeof document !== 'undefined') {
      try {
        var scv = document.createElement('canvas');
        scv.width = 1; scv.height = 5;
        var sgc2 = scv.getContext('2d');
        sgc2.fillStyle = '#a9d8ff';
        sgc2.fillRect(0, 0, 1, 1);
        drawTitle._scan = TX.createPattern(scv, 'repeat');
      } catch (e) { drawTitle._scan = null; }
    }
    if (drawTitle._scan) {
      TX.fillStyle = drawTitle._scan;
      TX.fillRect(0, 0, w, h);
    } else {
      TX.fillStyle = '#a9d8ff';
      for (var sl = 0; sl < h; sl += 5) TX.fillRect(0, sl, w, 1);
    }
    TX.globalAlpha = 1;
  }

  /* ---------------------------------------------------------------- input */
  var keys = { left: false, right: false };
  var keyLast = 0;  /* A2: 양쪽 동시 입력 시 마지막에 누른 방향(-1/1) */
  var ptr = null;

  function ptrTime(e) { return (e && e.timeStamp > 0) ? e.timeStamp : Date.now(); }

  var bossHintAt = 0;
  function bossNoMoveHint() {
    var now = Date.now();
    if (now - bossHintAt < 3500) return;
    bossHintAt = now;
    toast('보스전엔 이동이 없어요 — 1~4 키나 아래 보기로 정답을 쏘세요', 2400);
  }
  function bindInput() {
    /* A: 상대 드래그 — 화면 어디를 잡아도 그 자리부터의 이동량만 분대에 전달된다.
       손가락을 분대 위에 올려놓을 필요가 없어 분대가 가려지지 않고,
       잡는 순간 점프도 없다. DRAG_SLOP 안쪽 움직임은 탭 후보로 남겨 둔다. */
    el.cv.addEventListener('pointerdown', function (e) {
      if (!canMove() || paused) {
        /* C(심층3): 보스전에서 끌어도 아무 반응이 없어 '먹통'으로 읽혔다 */
        if (!paused && S && S.phase === 'boss') bossNoMoveHint();
        return;
      }
      if (e.button !== undefined && e.button > 0) return;  /* 우클릭 등은 조향 아님 */
      e.preventDefault();
      SFX.unlock();
      var r = el.cv.getBoundingClientRect();
      var scale = W / Math.max(1, r.width);
      var x = (e.clientX - r.left) * scale;
      var t = ptrTime(e);
      if (ptr) {
        /* B(7차) 양엄지 핸드오프: 스와이프 도중 반대 엄지가 먼저 닿으면 종전에는
           그 입력이 통째로 버려져, 첫 손가락을 떼는 순간 조향이 죽고 다시
           터치해야 했다(연속 스와이프 끊김). 드래그 중일 때만 새 손가락으로
           기준점만 갈아 끼우고 속도·누적 표본은 이어받아 끊김 없이 넘긴다.
           옛 손가락의 move/up은 id 불일치로 무시된다. 손바닥급 접촉(width>64)은
           핸드오프 대상에서 제외해 오작동을 막는다.
           D(10x r3): 드래그 확정 전(슬롭 안·탭 후보)에도 새 손가락이 이어받는다.
           빠르게 양엄지를 번갈아 쓸 때 첫 터치가 짧거나 작으면 확정 전에
           두 번째 엄지가 닿는데, 종전에는 그 입력이 버려지고 첫 손가락을 떼는
           순간 두 번째 엄지가 이미 닿아 있어도 조향이 죽었다(다시 떼었다
           눌러야 함). 확정 전이면 잃을 누적 상태가 없으므로 새 터치로
           갈아 끼우되, 이어받은 게인 시드(speed·seedDir)는 유지한다. */
        if (!(e.width > 64 || e.height > 64)) {
          if (ptr.dragging) {
            ptr.id = e.pointerId; ptr.left = r.left; ptr.scale = scale;
            ptr.startX = x; ptr.lastX = x; ptr.lastT = t; ptr.stillT = 0;
            /* D(10x r3): 게인용 손가락 창은 새 손가락 기준으로 다시 잰다 —
               옛 손가락의 이동거리가 남아 있으면 새 엄지가 멈춰 있어도
               게인이 한동안 높게 유지돼 첫 미세 조정이 과민해진다 */
            ptr.ftravel = 0; ptr.fx = 0; ptr.fSamples = []; ptr.fSeed = false;
          } else {
            ptr = {
              id: e.pointerId, left: r.left, scale: scale,
              startX: x, lastX: x, moved: 0, t: t, lastT: t,
              dragging: false, vel: 0, speed: ptr.speed, seedDir: ptr.seedDir,
              cum: 0, stillT: 0, samples: [{ t: t, cum: 0 }],
              ftravel: 0, fx: 0, fSamples: [], fSeed: false
            };
            steerVel = 0; steerKey = false;
          }
          try { el.cv.setPointerCapture(e.pointerId); } catch (err) {}
        }
        return;
      }
      /* B(7차): 직전 스와이프를 뗀 지 0.4초 안이면 손 속도를 이어받아 게인이
         0.92부터 다시 차오르지 않는다 — 빠르게 연달아 쓸 때 매번 첫 구간이
         무겁던 체감을 없앤다. 오래 들고 있다 끌면 dragMove 확정 시점에
         누른 시간만큼 식혀 정밀 조준을 방해하지 않는다. */
      var seedGap = t - lastDragEndT;
      var seedSpeed = (lastDragSpeed > 0 && seedGap >= 0 && seedGap < 400)
        ? lastDragSpeed * Math.exp(-seedGap / 220) : 0;
      ptr = {
        id: e.pointerId, left: r.left, scale: scale,
        startX: x, lastX: x, moved: 0, t: t, lastT: t,
        dragging: false, vel: 0, speed: seedSpeed, seedDir: seedSpeed > 0 ? lastDragDir : 0,
        cum: 0, stillT: 0, samples: [{ t: t, cum: 0 }],
        ftravel: 0, fx: 0, fSamples: [], fSeed: false  /* A2: 게인용 손가락 이동거리 창 / D(r3): fx=부호 있는 누적 이동 */
      };
      /* 잡으면 관성은 멈춘다(캐치). 버튼 이동(steerTo)은 드래그/탭이 확정될 때까지
         유지해, 가볍게 눌렀다 떼는 탭이 이동을 끊지 않게 한다. */
      steerVel = 0; steerKey = false;
      try { el.cv.setPointerCapture(e.pointerId); } catch (err) {}
      el.cv.classList.add('grabbing');
    }, { passive: false });

    /* 한 번의 이동 표본 처리. 속도는 최근 120ms 구간으로 추정해
       미리보기(steerAimX)와 놓을 때의 관성이 같은 값을 쓰게 한다. */
    function dragMove(clientX, t) {
      var x = (clientX - ptr.left) * ptr.scale;
      ptr.moved = Math.max(ptr.moved, Math.abs(x - ptr.startX));
      if (!ptr.dragging) {
        if (ptr.moved < DRAG_SLOP) { ptr.lastX = x; ptr.lastT = t; return 0; }
        ptr.dragging = true;                 /* 여기서부터 드래그 확정 — 탭 아님 */
        coachNoteMove();  /* C(심층3) */
        S.steerTo = null; steerVel = 0; steerKey = false;
        /* B(7차): 이어받은 손 속도는 버리지 않되, 누른 채 들고 있던 시간만큼
           식힌다(즉시 끌면 거의 그대로, 0.5초 들고 끌면 사실상 0). */
        ptr.vel = 0; ptr.speed *= Math.exp(-Math.max(0, t - ptr.t) / 180);
        /* C1: 이어받은 게인은 같은 방향으로 계속 쓸 때만 유효하다. 함정을 피하고
           곧바로 반대쪽으로 되쓰는 연속 스와이프에서는 시드가 첫 구간을 과민하게
           만들어(게인 최대 약 1.43에서 시작) 되돌린 자리가 지나쳐 버렸다.
           확정 방향이 직전과 반대면 시드를 1/4로 식혀 정밀한 출발로 되돌린다. */
        if (ptr.seedDir && (x >= ptr.startX ? 1 : -1) !== ptr.seedDir) ptr.speed *= 0.25;
        ptr.cum = 0; ptr.stillT = 0;
        ptr.samples = [{ t: t, cum: 0 }];
        ptr.ftravel = 0; ptr.fx = 0; ptr.fSamples = []; ptr.fSeed = true;  /* A2 */
        /* A(6차): 슬롭 구간 이동량을 버리지 않는다 — 데드존 2px만 남기고
           기준점을 시작점으로 되돌려, 확정 순간 분대가 손가락을 따라잡는다.
           종전에는 첫 7px가 통째로 사라져 끌기 시작이 한 박자 늦었다. */
        ptr.lastX = ptr.startX + (x >= ptr.startX ? DRAG_DEAD : -DRAG_DEAD);
      }
      var dx = x - ptr.lastX;
      var dtMs = t - ptr.lastT;
      ptr.lastX = x;
      ptr.stillT = 0;
      if (dtMs > 80) {                       /* 잠시 멈췄다 다시 움직이면 속도를 새로 잰다 */
        ptr.vel = 0; ptr.speed = 0;
        ptr.samples = [{ t: t, cum: ptr.cum }];
        ptr.fSamples = []; ptr.fSeed = false;  /* A2: 재시작 첫 구간은 정밀 게인부터 */
      }
      /* A2(심층): 게인용 손가락 속도를 '최근 이동거리/시간'으로 잰다(D r3에서 36ms 창).
         종전 순간속도는 dt를 최소 8ms로 묶어, 합쳐진 표본 간격이 4ms인
         240Hz 기기에서는 실제 속도의 절반으로 추정됐다(1200px/s 스와이프의
         게인이 1.65가 아니라 약 1.45 — 기기마다 횡단 거리가 달랐다).
         누적 이동거리 창은 표본 간격과 무관하게 같은 속도를 내고, 방향을
         뒤집어도 이동거리라 게인이 꺼지지 않는다(종전 |dx| 의미 유지).
         확정 직후 창이 차기 전에는 누른 시점부터의 평균으로 첫 큰 구간이
         무거운 게인에 걸리지 않게 한다. */
      ptr.ftravel += Math.abs(dx);
      ptr.fx += dx;
      ptr.fSamples.push({ t: t, d: ptr.ftravel, x: ptr.fx });
      while (ptr.fSamples.length > 2 && t - ptr.fSamples[0].t > 36) ptr.fSamples.shift();
      var f0 = ptr.fSamples[0], fspan = t - f0.t;
      if (fspan >= 20) {
        var winSpeed = Math.min(2600, (ptr.ftravel - f0.d) / (fspan / 1000));
        /* D(10x r3): 방향성(coherence) 보정 + 창 단축(48→36ms) + 비대칭 평활.
           종전 이동거리 속도는 제자리 떨림·왕복 미세 조정에서도 커져 게인이
           올라갔고(정밀 구간 과민), 48ms 창+평활 지연 때문에 감속한 뒤에도
           게인이 한동안 높아 조준 끝 구간이 지나쳤다. 순이동 속도를 하한
           (이동거리 속도의 55%)과 함께 쓰면 왕복 떨림은 게인을 덜 올리고,
           방향 전환 순간에도 하한 덕에 게인이 꺼지지 않는다. 감속할 때는
           평활을 빠르게(τ8ms) 해 꼬리 과민을 줄이고, 가속은 종전보다
           살짝 빠르게(τ13ms) 반응한다. */
        var netSpeed = Math.min(2600, Math.abs(ptr.fx - f0.x) / (fspan / 1000));
        winSpeed = Math.max(netSpeed, winSpeed * 0.55);
        var gTau = winSpeed < ptr.speed ? 8 : 13;
        ptr.speed += (winSpeed - ptr.speed) * (1 - Math.exp(-Math.max(dtMs, 4) / gTau));
        ptr.fSeed = false;
      } else if (ptr.fSeed && ptr.ftravel > 0) {
        var seedWin = Math.min(2200, ptr.ftravel / (clamp(t - ptr.t, 12, 64) / 1000));
        if (seedWin > ptr.speed) ptr.speed = seedWin;
      }
      var applied = 0;
      if (dx) {
        var before = S.px;
        S.px = clampPX(S.px + dx * dragGain(ptr.speed) * edgeFactor(dx));
        applied = S.px - before;             /* 벽에 막힌 만큼은 속도 표본에도 넣지 않는다 */
        ptr.cum += applied;
      }
      ptr.lastT = t;
      /* A(6차): 속도 표본은 손가락 위치가 아니라 '실제로 적용된 분대 이동량'
         누적값으로 잰다 — 게인 곡선·경계 저항·벽 클램프가 모두 반영돼
         미리보기와 놓을 때의 관성이 실제 움직임과 일치한다.
         창은 90ms(종전 120ms)로 줄여 방향 전환 직후 옛 방향 속도가
         관성으로 새는 시간을 줄이고, 평활도 시간 기준으로 맞춘다. */
      ptr.samples.push({ t: t, cum: ptr.cum });
      /* B(7차): 빠른 방향 전환에서는 옛 방향 표본이 90ms 창에 남아 속도 부호가
         약 64~72ms 늦게 뒤집혔다 — 되돌려 쓸고 바로 떼면 관성이 반대쪽으로
         붙고 미리보기 마커도 늦었다. 실제 스와이프 속도(|vel|>260)에서 반대
         방향 이동이 들어오면 창을 34ms로 줄이고 평활도 빠르게 해 부호 전환을
         약 32~40ms로 앞당긴다. 느린 미세 조정은 종전 창 그대로라 떨림이 없다. */
      var reversing = applied * ptr.vel < 0 && Math.abs(ptr.vel) > 260;
      while (ptr.samples.length > 2 && t - ptr.samples[0].t > (reversing ? 34 : 90)) ptr.samples.shift();
      var s0 = ptr.samples[0], span = t - s0.t;
      if (span >= 30 && dtMs > 0) {
        var inst = (ptr.cum - s0.cum) / (span / 1000);
        /* D(10x r3): 릴리스 속도 추정 지연 단축. 종전 90ms 창 평균+τ35ms
           평활은 실제 종단 속도보다 약 80ms 늦어, 빠르게 끌다 감속해
           조준하고 떼면 옛 속도의 관성이 붙어 지나쳤고(시뮬레이션: 감속 후
           40ms 크리프 릴리스에서 관성 거리 약 38px), 반대로 가속 플릭은
           과소평가됐다. 최근 40ms 기울기를 78% 섞고 감속 시 평활을
           τ11ms로 빠르게 해 종단 속도를 따라가게 한다(위 조건 관성 약
           11px). 가속 시 τ26ms로 마커가 갑자기 튀지 않게 하고, 느린
           드래그의 마커 떨림 증가는 약 1px→2.4px(SD) 수준이다.
           미리보기(steerAimX)와 릴리스가 같은 ptr.vel을 쓰므로
           '보이는 정지점 = 실제 정지점' 일치는 그대로 유지된다. */
        if (!reversing) {
          var rS = s0;
          for (var si = 0; si < ptr.samples.length; si++) {
            if (t - ptr.samples[si].t >= 40) rS = ptr.samples[si]; else break;
          }
          var rSpan = t - rS.t;
          if (rSpan >= 24) inst = 0.78 * ((ptr.cum - rS.cum) / (rSpan / 1000)) + 0.22 * inst;
        }
        var tau = (inst * ptr.vel < 0 && Math.abs(ptr.vel) > 260) ? 14
          : (inst * ptr.vel > 0 && Math.abs(inst) < Math.abs(ptr.vel)) ? 11 : 26;
        ptr.vel += (inst - ptr.vel) * (1 - Math.exp(-dtMs / tau));
        var cap = flingCap() + FLING_DEAD;
        ptr.vel = clamp(ptr.vel, -cap, cap);
      }
      syncLaneButtons();                     /* 프레임 사이에도 조준 레인 즉시 반영 */
      return applied;
    }

    el.cv.addEventListener('pointermove', function (e) {
      if (!ptr || e.pointerId !== ptr.id || !S) return;
      /* E(버그헌트): 창 밖에서 버튼을 놓아 pointerup을 놓친 경우, 누르지
         않은 마우스 이동만으로 계속 끌려갔다 — 버튼이 없으면 취소로 본다 */
      if (e.pointerType === 'mouse' && !(e.buttons & 1)) { endPtr(e, true); return; }
      e.preventDefault();
      /* 고주사율 기기에서는 합쳐진 표본을 모두 써서 궤적을 매끄럽게 */
      var evs = null;
      try { evs = e.getCoalescedEvents ? e.getCoalescedEvents() : null; } catch (err) { evs = null; }
      if (evs && evs.length) {
        for (var i = 0; i < evs.length; i++) dragMove(evs[i].clientX, ptrTime(evs[i]));
      } else {
        dragMove(e.clientX, ptrTime(e));
      }
    }, { passive: false });

    function endPtr(e, cancelled) {
      if (!ptr || (e && e.pointerId !== ptr.id)) return;
      /* A(6차): 마지막 이동 뒤 얼마나 들고 있었는지 먼저 잰다 —
         떼는 순간의 dragMove가 lastT를 갱신해 버리기 때문이다 */
      var heldMs = (e && !cancelled) ? ptrTime(e) - ptr.lastT : 0;
      /* 떼는 순간의 마지막 구간까지 반영 — 예전에는 이 이동량이 버려졌다 */
      var applied = 0;
      if (!cancelled && e && typeof e.clientX === 'number') applied = dragMove(e.clientX, ptrTime(e));
      var p = ptr;
      ptr = null;
      el.cv.classList.remove('grabbing');
      if (cancelled) {                       /* 시스템 제스처 등 — 탭도 관성도 아님 */
        steerVel = 0; steerKey = false;
        if (S) syncLaneButtons();
        return;
      }
      if (!p.dragging) {
        /* 탭: 짧게 눌렀다 뗀 경우만 그쪽 레인으로 (오래 누르고 있으면 아무 일 없음) */
        if (ptrTime(e) - p.t < TAP_MS && canMove() && !paused) {
          steerLane(p.startX < W / 2 ? 0 : 1);
        }
        return;
      }
      /* 플릭 관성 인계 — flingVel의 연속 데드존 덕분에 느리게 놓으면 제자리,
         세게 튕기면 상한 안에서 짧게 미끄러진다. 멈춘 채로 떼면(heldMs가 크고
         마지막 이동이 없음) 남은 속도를 마저 식혀 조준한 자리에 선다. */
      lastDragSpeed = p.speed; lastDragEndT = ptrTime(e);  /* B(7차): 다음 스와이프 게인 연속성 */
      lastDragDir = Math.abs(p.vel) > FLING_DEAD ? (p.vel > 0 ? 1 : -1)
        : (p.cum ? (p.cum > 0 ? 1 : -1) : 0);  /* C1: 마지막 이동 방향(멈춰 뗐으면 전체 이동 방향) */
      var v = p.vel;
      if (heldMs > 45 && Math.abs(applied) < 2) v *= Math.exp(-(heldMs - 45) / 50);
      steerVel = flingVel(v);
      steerKey = false;
      if (S) syncLaneButtons();
    }

    el.cv.addEventListener('pointerup', function (e) { endPtr(e, false); });
    el.cv.addEventListener('pointercancel', function (e) { endPtr(e, true); });
    el.cv.addEventListener('lostpointercapture', function (e) { if (ptr) endPtr(e, true); });
    el.cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    /* 레인 버튼도 탭과 같은 타이밍(누르는 순간)에 반응하게 — click(떼는 순간)만
       기다리면 게이트 직전 입력이 한 박자 늦는다. 키보드 Enter/Space의 click은
       pointerdown 없이 오므로 그대로 살리고, 직후 중복 click만 걸러낸다. */
    /* E(버그헌트): 비활성 버튼을 누른 채로 있다가 활성화된 뒤 떼면 click이
       뒤늦게 발화한다 — 컨테이너 캡처로 눌린 버튼을 표시해 둔다 */
    if (el.laneBar) el.laneBar.addEventListener('pointerdown', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (btn) btn._steerTap = Date.now();
    }, true);
    el.laneBtns.forEach(function (b) {
      var lane = +b.getAttribute('data-lane');
      b.addEventListener('pointerdown', function (e) {
        if (e.button !== undefined && e.button > 0) return;
        b._steerTap = Date.now();
        steerLane(lane);
      });
      b.addEventListener('click', function (e) {
        /* E(버그헌트): 종전 600ms 중복 제거는 길게 눌렀다(>600ms) 떼는
           click을 새 입력으로 오인했다. 포인터 click(detail>0)은 눌린
           표시가 있으면 시간과 무관하게 버리고, 키보드 click(detail=0)만
           통과시킨다 */
        if (b._steerTap && e.detail > 0) { b._steerTap = 0; return; }
        steerLane(lane);
      });
    });
    /* B(심층2-3): 보스 답도 레인 버튼처럼 누르는 순간 판정한다 — 종전 click
       (떼는 순간)만 기다리면 제한시간 막판에 눌러 놓고도 손을 떼기 전에
       시간 초과 반격을 맞았다. 직후 중복 click은 걸러내고, 키보드
       Enter/Space click(pointerdown 없음)은 그대로 산다 */
    if (el.bossRow) el.bossRow.addEventListener('pointerdown', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('button') : null;
      if (btn) btn._bossTap = Date.now();  /* E(버그헌트): 비활성 중 눌린 표시(위 레인 버튼 참고) */
    }, true);
    el.bossBtns.forEach(function (b, i) {
      b.addEventListener('pointerdown', function (ev) {
        if (ev.button !== undefined && ev.button > 0) return;
        if (b.disabled) return;
        b._bossTap = Date.now();
        bossAnswer(i);
      });
      b.addEventListener('click', function (e) {
        /* E(버그헌트): 정답을 길게 누르고 있으면 다음 문항(0.5초 뒤)이
           뜬 뒤 떼는 click이 읽지도 않은 새 선택지를 답으로 눌렀다 */
        if (b._bossTap && e.detail > 0) { b._bossTap = 0; return; }
        bossAnswer(i);
      });
    });

    document.addEventListener('keydown', function (e) {
      /* [P1-7] Ctrl·Cmd·Alt 조합(새로고침·복사·탭 전환 등 브라우저 단축키)은 가로채지 않는다 */
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (wrongHold) {  /* G: 카드에서는 Enter/Space=확인, 카운트다운 중에는 전부 잠금(Esc로 건너뛰기 불가) */
        if (e.key === 'm' || e.key === 'M') { toggleSound(); return; }  /* C(심층3): 소리는 카드 중에도 */
        /* D: Tab 포커스가 카드 밖으로 새지 않게 가둔다. A(10x r2): 카드는
           스크롤 없이 한 화면에 들어가므로 방향·페이지 키 스크롤 경로는
           제거했다(아래 preventDefault로 게임 입력만 막힌다) */
        if (e.key === 'Tab' && wrongHold.stage === 'card') { trapTab(e, el.wrongPause); return; }
        e.preventDefault();
        /* 연타 가드: 키를 누르고 있어 자동 반복된 Enter·Space가 방금 뜬 카드를 그냥 넘기지 않게 */
        if (wrongHold.stage === 'card' && (e.key === 'Enter' || e.key === ' ') && !e.repeat) confirmWrongPause();
        return;
      }
      if (el.help.classList.contains('on')) {
        /* C(심층3): 종전엔 도움말 안에서 M·?·방향키가 전부 무반응이었다.
           도움말이 M을 안내하면서 정작 그 화면에서 M이 안 먹는 모순 해소 +
           긴 카드를 키보드로 스크롤(오답 카드와 같은 방식). */
        if (e.key === 'm' || e.key === 'M') { toggleSound(); return; }
        if (e.key === '?' || e.key === 'h' || e.key === 'H') { e.preventDefault(); closeHelp(); return; }
        var hsc = { ArrowDown: 64, ArrowUp: -64, PageDown: 240, PageUp: -240 }[e.key];
        if (hsc || e.key === 'Home' || e.key === 'End') {
          e.preventDefault();
          var card = el.help.querySelector('.help-card');
          if (card) card.scrollTop = e.key === 'Home' ? 0 : e.key === 'End' ? card.scrollHeight : card.scrollTop + hsc;
          return;
        }
        if (e.key === 'Tab') trapTab(e, el.help);
        /* G(6차): 버튼에 포커스가 있으면 Enter는 그 버튼의 기본 동작에 맡긴다
           (종전에는 일시정지에서 '처음부터'에 포커스하고 Enter를 눌러도 재개됐다) */
        else if (e.key === 'Escape' || (e.key === 'Enter' && !isInteractive(e.target))) { e.preventDefault(); closeHelp(); }
        return;
      }
      var k = e.key;
      if (paused) {
        if (k === 'm' || k === 'M') { toggleSound(); return; }  /* C(심층3) */
        if (k === '?' || k === 'h' || k === 'H') { e.preventDefault(); openHelp(); return; }
        if (k === 'Tab') trapTab(e, el.pause);
        else if (k === 'Escape' || (k === 'Enter' && !isInteractive(e.target))) { e.preventDefault(); setPaused(false); }
        return;
      }
      if (screen === 'play' && canMove()) {
        /* A: 누르는 순간의 순간 점프 제거 — 속도는 updatePlayer에서 차오른다 */
        /* A2: 자동 반복(repeat)은 마지막 키를 빼앗지 않는다 — 반대 키를 누른 뒤에도
           먼저 누른 키의 반복 이벤트가 계속 와서 방향이 되돌아가면 안 된다 */
        if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); keys.left = true; if (!e.repeat) { keyLast = -1; coachNoteMove(); } }
        if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault(); keys.right = true; if (!e.repeat) { keyLast = 1; coachNoteMove(); } }
        if (k === '1') { e.preventDefault(); steerLane(0); }
        if (k === '2') { e.preventDefault(); steerLane(1); }
      }
      if (k === '?' || k === 'h' || k === 'H')  /* 텍스트 입력칸이 없어 포커스와 무관하게 연다 */ { e.preventDefault(); openHelp(); return; }  /* C(심층3) */
      if (screen === 'play' && S && S.phase === 'boss' &&
          (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'a' || k === 'A' || k === 'd' || k === 'D')) {
        e.preventDefault(); bossNoMoveHint();  /* C(심층3): 무반응 대신 이유 안내 */
      }
      if (screen === 'play' && S && S.phase === 'boss' && /^[1-4]$/.test(k)) {
        e.preventDefault(); bossAnswer(+k - 1);
      }
      if (k === 'm' || k === 'M') toggleSound();
      if (k === 'Escape') {
        if (screen === 'play') setPaused(true);
        else if (screen === 'intro' || screen === 'clear' || screen === 'report') show('title');
      }
      /* Enter 연타·전환 직후 가드 — 타이틀에서 누른 Enter의 기본 동작이 방금
         포커스된 인트로 '출격' 버튼을 그 자리에서 눌러 인트로를 통째로 건너뛰었다.
         난이도 칩에 포커스가 있을 때는 버튼 기본 클릭(단계 변경)을 막지 않는다. */
      if (k === 'Enter') {
        var aeE = document.activeElement;
        var onChipE = !!(aeE && aeE.closest && aeE.closest('#diff-pick'));
        if (e.repeat || (!onChipE && Date.now() - navAt < 420)) { e.preventDefault(); return; }
        if (!isInteractive(aeE)) {
          if (screen === 'title') {
            e.preventDefault();  /* 기본 동작을 막아야 새로 포커스된 인트로 버튼이 같이 눌리지 않는다 */
            SFX.unlock(); SFX.play('start');
            startCampaign(titlePrimaryStage(), true, true);
          }
          else if (screen === 'intro') { e.preventDefault(); startFromIntro(); }
          else if (screen === 'clear') { e.preventDefault(); nextStage(); }
          else if (screen === 'report' && el.reportAgain) { e.preventDefault(); el.reportAgain.click(); }  /* A(심층2): 결과 화면도 Enter=주 행동 */
        }
        return;
      }
    });
    document.addEventListener('keyup', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
    });
    global.addEventListener('blur', function () {
      keys.left = false; keys.right = false; keyLast = 0;  /* A2: 마지막 키 우선 상태도 함께 초기화 */
      /* E(버그헌트): 판이 끝난 상태(done) 등 setPaused가 안 걸리는 경우에도
         드래그 상태가 남지 않게 한다(pagehide와 같은 정리) */
      ptr = null; steerVel = 0; steerKey = false;
      if (el.cv) el.cv.classList.remove('grabbing');
      /* G(6차): 탭 전환(visibilitychange)뿐 아니라 다른 창 클릭·Alt-Tab으로
         창 포커스를 잃어도 자동 일시정지 — 화면이 보이는 채로 판이 흘러가지 않게 */
      if (screen === 'play' && S && !S.done && !paused && !wrongHold) setPaused(true);
    });

    /* F(성능): window resize·visualViewport resize·ResizeObserver가 한 번의
       크기 변화에 연달아 발화해 sizeCabinet(레이아웃 읽기+스타일 쓰기+배경
       재생성)가 프레임 안에 여러 번 돌았다. rAF로 묶어 프레임당 1회만 실행한다
       (최종 크기는 같고, 적용이 최대 1프레임 늦어질 뿐이다) */
    var resizeQueued = false, orientTimer = null;
    /* R3: 휴대폰을 가로로 돌리면 세로 게임 캔버스가 160px 남짓으로 줄어
       (844×390 실측 164×249) 플레이가 불가능하다. CSS(.rotate-hint)가
       같은 조건에서 안내를 띄우고, 여기서는 그 사이 판이 흘러가지 않게
       일시정지한다(세로로 돌리면 자동 안내가 사라지고, 재개는 플레이어가). */
    function isLandscapePhone() {
      /* R6: 폭 640 이상 낮은 가로 창(740×420·844×390 등)은 압축 가로
         레이아웃과 1.5비율 가로 캔버스로 플레이한다. 회전 안내는 640 미만의
         작은 가로 휴대폰(568×320 등)에만 남긴다. */
      var vw = global.innerWidth || 0, vh = global.innerHeight || 0;
      return vw > vh && vh <= 480 && vw < 640;
    }
    function onResize() {
      if (resizeQueued) return;
      resizeQueued = true;
      requestAnimationFrame(function () {
        resizeQueued = false;
        setAppHeight();
        fitWrongCard();  /* A(10x r2): 회전·창 크기 변경 뒤에도 카드가 한 화면에 남게 */
        if (screen === 'play') sizeCabinet();
        if (screen === 'title') resizeTitle();
        if (document.body) document.body.classList.toggle('rot-hint', isLandscapePhone());
        if (isLandscapePhone() && screen === 'play' && S && !S.done && !paused && !wrongHold) setPaused(true);
      });
    }
    global.addEventListener('resize', onResize);
    global.addEventListener('orientationchange', function () {
      if (orientTimer) clearTimeout(orientTimer);  /* 연속 회전 시 타이머가 쌓이지 않게 */
      orientTimer = setTimeout(function () { orientTimer = null; onResize(); }, 220);
    });
    if (global.visualViewport) global.visualViewport.addEventListener('resize', onResize);
    if (global.ResizeObserver && el.cabinet) {
      new ResizeObserver(function () { if (screen === 'play') onResize(); }).observe(el.cabinet);
    }
    /* 플레이 화면 전환 애니메이션(playIn)이 끝나면 그때의 확대가 풀린 실제 크기로
       캔버스를 한 번 더 맞춘다 */
    var playScrEl = document.querySelector('.screen[data-screen="play"]');
    if (playScrEl) playScrEl.addEventListener('animationend', function (e) {
      if (screen === 'play' && e.target === playScrEl) sizeCabinet();
    });
    /* E(심층3): DPR만 바뀌는 경우(다른 배율 모니터로 창 이동 등)는 CSS
       크기가 같아 resize가 안 올 수 있어 비트맵 해상도가 옛 배율에 남아
       화면이 흐릿하거나 과하게 컸다. resolution 미디어쿼리로 DPR 변화를
       직접 감지해(바뀔 때마다 새 값으로 다시 무장) 기존 리사이즈 경로로
       보낸다 — 줌처럼 resize도 함께 오는 경우는 onResize가 합쳐 준다 */
    var dprMq = null;
    function onDprChange() { watchDpr(); onResize(); }
    function watchDpr() {
      try {
        if (dprMq) {
          if (dprMq.removeEventListener) dprMq.removeEventListener('change', onDprChange);
          else if (dprMq.removeListener) dprMq.removeListener(onDprChange);
        }
        dprMq = global.matchMedia('(resolution: ' + (global.devicePixelRatio || 1) + 'dppx)');
        if (dprMq.addEventListener) dprMq.addEventListener('change', onDprChange);
        else if (dprMq.addListener) dprMq.addListener(onDprChange);
      } catch (e) { dprMq = null; }
    }
    if (typeof global.matchMedia === 'function') watchDpr();
    /* R3: 세로 기준 게임 — 처음부터 가로(휴대폰)로 열린 경우도 안내를 켠다 */
    if (document.body) document.body.classList.toggle('rot-hint', isLandscapePhone());
    /* E(심층3): 캔버스 컨텍스트 소실(GPU 리셋·메모리 압박) — 종전에는
       핸들러가 없어 rAF가 죽은 컨텍스트에 계속 그리는 척하며 화면이
       영구히 얼었다. preventDefault로 복원을 허용하고, 소실 중에는
       frame이 판을 진행시키지 않으며(위 ctxLost), 플레이 중이면 자동
       일시정지한다. 복원되면 옛 컨텍스트에서 만든 그라데이션 캐시를
       버리고 비트맵·레이아웃을 다시 잡아 마지막 장면을 되살린다 */
    function onCtxLost(e) {
      e.preventDefault();
      ctxLost = true;
      keys.left = false; keys.right = false; keyLast = 0;
      if (screen === 'play' && S && !S.done && !paused && !wrongHold) {
        setPaused(true);
        if (el.pauseMeta) el.pauseMeta.textContent += ' · 화면이 잠시 끊겼어요 — 계속하기를 눌러 이어서 하세요';
      }
    }
    function onCtxRestored() {
      ctxLost = false;
      unitGradCache = {}; formulaCache = {}; textWCache = {};
      if (typeof drawDeck === 'function') drawDeck._rail = null;
      if (typeof drawGate === 'function') drawGate._ug = null;
      if (typeof drawGateSkin === 'function') drawGateSkin._ug = null;
      if (typeof drawShards === 'function') drawShards._g = null;
      if (typeof drawTitle === 'function') drawTitle._scan = null;
      pausedDrawSig = ''; titleDrawSig = '';
      last = 0;
      if (screen === 'play') sizeCabinet();
      else if (screen === 'title') resizeTitle();
    }
    [el.cv, el.cvTitle].forEach(function (c) {
      if (!c || !c.addEventListener) return;
      c.addEventListener('contextlost', onCtxLost);
      c.addEventListener('contextrestored', onCtxRestored);
    });
    /* E(심층3): pagehide/bfcache — 모바일 앱 전환·뒤로가기 캐시에서는
       blur/visibilitychange 없이 페이지가 얼 수 있어 키·드래그가 눌린 채
       남고 판이 흘렀다. 떠날 때 자동 일시정지+입력 초기화, bfcache에서
       돌아오면(persisted) 시각 기준을 리셋하고 크기·DPR을 다시 맞춘다 */
    global.addEventListener('pagehide', function () {
      keys.left = false; keys.right = false; keyLast = 0;
      ptr = null; steerVel = 0;
      if (screen === 'play' && S && !S.done && !paused && !wrongHold) setPaused(true);
    });
    global.addEventListener('pageshow', function (e) {
      if (!e || !e.persisted) return;
      last = 0;
      pausedDrawSig = ''; titleDrawSig = '';
      onResize();
    });

    el.btnSound.addEventListener('click', toggleSound);
    el.btnSound2.addEventListener('click', toggleSound);
    el.btnHow.addEventListener('click', openHelp);
    if (el.btnHow2) el.btnHow2.addEventListener('click', openHelp);
    el.helpClose.addEventListener('click', closeHelp);
    if (el.coachX) el.coachX.addEventListener('click', function () {  /* C(심층3) */
      SFX.play('click');
      coachDismissed = true; coachSig = ''; if (el.coach) el.coach.hidden = true;
    });
    el.help.addEventListener('click', function (e) { if (e.target === el.help) closeHelp(); });
    /* R4: inert 미지원 환경용 가드 — 모달 밖으로 나간 포커스를 모달 안으로 돌려놓는다 */
    document.addEventListener('focusin', function (e) {
      if (!e || !e.target) return;
      var box = topModalBox();
      if (!box || box.contains(e.target)) return;
      var first = box.querySelector('button:not([disabled]), a[href]');
      if (first) focusSoon(first);
    });
    el.feed.addEventListener('click', function (e) {
      if (!e.target || !e.target.classList) return;
      /* B(10x r4): 보스 설명 배너의 재도전 버튼, 또는 stay 중 ×는
         배너만 닫고 4.8초를 마저 기다리게 하지 않고 재도전으로 잇는다.
         너무 이른 클릭(0.6초 전)은 종전처럼 배너 닫기만 한다 */
      if (e.target.classList.contains('boss-retry')) { bossRetrySkip(); return; }
      if (e.target.classList.contains('fd-x')) { if (!bossRetrySkip()) hideFeed(); }
    });
    if (el.pauseResume) el.pauseResume.addEventListener('click', function () { setPaused(false); });
    /* A(10x r2): 카드 스크롤이 없어져 scroll 리스너(힌트 갱신)도 제거 */
    if (el.wrongOk) {
      el.wrongOk.addEventListener('click', confirmWrongPause);  /* G */
      /* 7차: 클릭이 어떤 이유로든 늦거나 삼켜져도 누르는 순간 반응하게.
         confirmWrongPause는 card 단계에서만 동작하므로 중복 호출은 무해하다 */
      el.wrongOk.addEventListener('pointerdown', function (e) {
        if (e.button !== undefined && e.button > 0) return;
        confirmWrongPause();
      });
    }
    /* 7차 백업: 버튼 핸들러가 어떤 이유로든 안 붙었어도 문서 캡처 단계에서 잡는다 */
    document.addEventListener('click', function (e) {
      if (wrongHold && e.target && e.target.id === 'btn-wrong-ok') confirmWrongPause();
    }, true);
    if (el.pauseHelp) el.pauseHelp.addEventListener('click', openHelp);
    if (el.pauseRestart) el.pauseRestart.addEventListener('click', armOrRestart);  /* G(6차): 2단계 확인 */
    if (el.pauseQuit) el.pauseQuit.addEventListener('click', function () { SFX.play('click'); setPaused(false); exitPlay(); });
    if (el.pause) el.pause.addEventListener('click', function (e) { if (e.target === el.pause) setPaused(false); });
    /* 앱을 벗어나면 자동으로 멈춤 — 교실에서 화면이 흘러가며 판이 끝나지 않게 */
    document.addEventListener('visibilitychange', function () {
      /* D(심층3): 탭을 벗어나는 순간 오개념 누적을 저장 — 그대로 창을 닫아도 남는다 */
      if (document.hidden && S && !S.done) flushMissesAndSave();
      if (document.hidden && screen === 'play' && S && !S.done && !paused && !wrongHold) setPaused(true);  /* G: 이미 멈춰 있음 */
    });
    global.addEventListener('pagehide', function () {
      if (S && !S.done) flushMissesAndSave();
    });
    /* D(심층3): 다른 탭의 기록·초기화를 타이틀에 바로 반영한다 */
    global.addEventListener('storage', function (e) {
      if (e.key !== SAVE_KEY) return;
      if (e.newValue === null) {
        saveDeletedExternally = true;  /* E(버그헌트): 타이틀이 아니어도 삭제를 기억한다 */
        if (screen === 'title') {
          save = sanitizeSave(readSave());
          saveBaseRev = 0; saveExistedAtLoad = false; saveDeletedExternally = false;
          level = levelFromSave(save);
          refreshDiffUI(); refreshTitleBest();
          toast('다른 탭에서 기록을 지웠어요');
        }
        return;
      }
      var fresh = sanitizeSave(readSave());
      /* 지금 캠페인을 플레이 중이면 내 단계의 체크포인트가 우선이다 */
      var ownRunKey = (screen === 'play' && S && S.mode === 'campaign') ? curKey() : '';
      var ownRunKeep = ownRunKey ? (save.runLv[ownRunKey] ? JSON.parse(JSON.stringify(save.runLv[ownRunKey])) : null) : null;
      if (saveDeletedExternally) {
        /* E(버그헌트): 삭제 뒤 새로 만들어진 기록 — 옛 기록을 병합하면
           삭제가 되살아나므로 통째로 교체한다 */
        save = fresh; saveDeletedExternally = false; saveExistedAtLoad = true;
      } else {
        mergeSaveRecords(save, fresh);
      }
      saveBaseRev = fresh.rev;
      /* E(버그헌트): 종전에는 타이틀에서만 run/level을 받아 놓고
         saveBaseRev는 올려서, 인트로·클리어·리포트 화면의 다음 저장이
         다른 탭의 새 체크포인트·난이도를 옛 값으로 덮었다. 저장 객체는
         항상 동기화하고, 지금 판의 level 변수만 타이틀에서 바꾼다. */
      if (ownRunKey) save.runLv[ownRunKey] = ownRunKeep;
      else save.runLv = JSON.parse(JSON.stringify(fresh.runLv));
      save.level = fresh.level; save.levelPicked = fresh.levelPicked;
      if (screen === 'title') {
        var lv = levelFromSave(fresh);
        if (lv !== level) {
          level = lv;
          refreshDiffUI();
        }
        refreshTitleBest();
      }
    });

    /* A(10x r5): 시작 버튼은 타이틀에서만 산다 — 버튼에 포커스가 남은 채
       Enter를 길게 누르면 숨은 버튼의 click이 반복돼 판이 리셋될 수 있었다 */
    el.start.addEventListener('click', function () {
      if (screen !== 'title') return;
      /* 이어하기 지점(누적 점수·통계)이 있는데 처음부터 출격하면 그 지점이
         교체된다 — 일시정지 재시작과 같은 2단계 확인으로 오터치를 막는다 */
      if (hasCheckpoint() && Date.now() >= startArmUntil) {
        SFX.unlock(); SFX.play('click'); armStartFresh(); return;
      }
      clearStartArm();
      SFX.unlock(); SFX.play('start');
      startCampaign(0, true);
    });
    el.cont.addEventListener('click', function () {
      if (screen !== 'title') return;
      clearStartArm();
      SFX.unlock(); SFX.play('click');
      startCampaign(titlePrimaryStage(), true, true);  /* D(심층3): 체크포인트 누적에서 이어진다 */
    });
    el.ta.addEventListener('click', function () { if (screen !== 'title') return; clearStartArm(); SFX.unlock(); SFX.play('start'); startMode('timeattack'); });
    el.end.addEventListener('click', function () { if (screen !== 'title') return; clearStartArm(); SFX.unlock(); SFX.play('start'); startMode('endless'); });
    var resetArmUntil = 0, resetArmTimer = null;
    function disarmReset() {
      resetArmUntil = 0;
      if (resetArmTimer) { clearTimeout(resetArmTimer); resetArmTimer = null; }
      if (el.reset) el.reset.textContent = '이 기기 기록 지우기';
    }
    el.reset.addEventListener('click', function () {
      if (Date.now() >= resetArmUntil) {
        resetArmUntil = Date.now() + 3500;
        if (el.reset) el.reset.textContent = '정말 지울까요? 한 번 더 누르세요';
        SFX.unlock(); SFX.play('click');
        toast('기록(최고 점수·진행·이어하기·오개념·난이도 선택)이 모두 지워져요. 계속하려면 한 번 더 누르세요', 3400);
        if (resetArmTimer) clearTimeout(resetArmTimer);
        resetArmTimer = setTimeout(disarmReset, 3500);
        return;
      }
      disarmReset();
      /* D(심층3): 삭제 실패를 성공으로 알리지 않는다 */
      if (!SAVE.reset(SAVE_KEY)) { toast('⚠ 기록을 지우지 못했어요 — 브라우저 저장 설정을 확인해 주세요', 3000, true); return; }
      save = sanitizeSave(readSave());
      saveBaseRev = save.rev;
      saveExistedAtLoad = false; saveDeletedExternally = false;  /* E(버그헌트): 내가 지운 것을 외부 삭제로 오인해 다음 선택을 버리지 않게 */
      S = null;
      level = levelFromSave(save);
      refreshDiffUI();
      refreshTitleBest();
      SFX.unlock(); SFX.play('click');
      toast('기록을 지웠어요');
    });
    if (el.diffBtns && el.diffBtns.length) {
      el.diffBtns.forEach(function (b, i) {
        b.addEventListener('click', function () { SFX.unlock(); setLevel(+b.getAttribute('data-level')); });
        /* A(10x r5): radiogroup 표준 키 — 화살표/Home/End로 이동+선택+포커스.
           선택된 칩만 Tab 순서에 남는 로빙 탭인덱스는 refreshDiffUI가 맡는다 */
        b.addEventListener('keydown', function (e) {
          var j = null;
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % el.diffBtns.length;
          else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i + el.diffBtns.length - 1) % el.diffBtns.length;
          else if (e.key === 'Home') j = 0;
          else if (e.key === 'End') j = el.diffBtns.length - 1;
          if (j === null) return;
          e.preventDefault();
          SFX.unlock();
          setLevel(+el.diffBtns[j].getAttribute('data-level'));
          focusSoon(el.diffBtns[j]);
        });
      });
    }

    el.introGo.addEventListener('click', startFromIntro);
    el.introBack.addEventListener('click', function () { if (screen === 'intro') { SFX.unlock(); SFX.play('click'); show('title'); } });
    el.home.addEventListener('click', function () { setPaused(true); });
    el.clearNext.addEventListener('click', function () { SFX.unlock(); SFX.play('click'); nextStage(); });
    el.clearReport.addEventListener('click', function () {
      if (S) {
        SFX.unlock(); SFX.play('click');
        renderReport('campaign', S.stat.total ? S.stat.firstTry / S.stat.total : 0, gradeFor('campaign', S.stat.total ? S.stat.firstTry / S.stat.total : 0, S.score, false), false);
        show('report');
      }
    });
    /* R7: '아케이드 홈'은 글자 그대로 아케이드 허브(g1)로 나간다 — 예전에는 게임 타이틀로
       돌아가, 같은 이름의 리포트 버튼(../)과 가는 곳이 달랐다. 타이틀로는 '스테이지 선택'
       (리포트)·'← 나가기'(인트로)·일시정지의 '나가기'가 간다. */
    el.clearHome.addEventListener('click', function () { SFX.unlock(); SFX.play('click'); global.location.href = '../'; });
    if (el.clearRetry) el.clearRetry.addEventListener('click', function () {
      if (!S) return show('title');
      SFX.unlock(); SFX.play('click');
      /* 일시정지의 '이 스테이지 처음부터'와 같은 규칙 — 이 스테이지에서 얻은 점수·통계·콤보만
         스테이지 시작 시점(scoreBase·maxComboBase)으로 되돌리고, 앞 스테이지 누적 점수는 지킨다.
         (종전에는 startCampaign(idx, true)로 판을 통째로 새로 시작해 누적 점수까지 0이 됐다) */
      resetStageStat(S.stageIdx);
      S.score = S.scoreBase || 0;
      S.maxCombo = S.maxComboBase || 0;
      S.combo = 0;
      enterStage(S.stageIdx, true);
      show('play');
      startRound();
    });
    el.reportAgain.addEventListener('click', function () {
      if (!S) return show('title');
      SFX.unlock(); SFX.play('click');
      if (reportAgainAction === 'back-clear') { show('clear'); return; }
      if (reportAgainAction === 'retry-stage' && S.mode === 'campaign') { startCampaign(S.stageIdx, true); return; }
      if (S.mode === 'campaign') startCampaign(0, true); else startMode(S.mode);
    });
    el.reportStage.addEventListener('click', function () {
      SFX.unlock(); SFX.play('click');
      show('title');
      /* A(10x r5): '스테이지 선택'으로 왔으면 주 버튼이 아니라 레일의 다음 스테이지로 포커스 */
      var railBtn = el.stageRail && el.stageRail.querySelector('.sr-btn.next, .sr-btn.open, .sr-btn.done');
      if (railBtn) focusSoon(railBtn);
    });
    el.reportHome.addEventListener('click', function () { SFX.unlock(); SFX.play('click'); global.location.href = '../'; });
    el.teacher.addEventListener('click', function () {
      SFX.unlock(); SFX.play('click');
      document.body.classList.toggle('teacher');
      el.teacher.textContent = document.body.classList.contains('teacher') ? '교사용 끄기' : '교사용 크게 보기';
    });
  }

  /* G(6차): 소리 상태는 아이콘만이 아니라 aria-pressed·라벨·토스트로도 알린다
     (종전에는 꺼도 아무 피드백이 없어 M을 눌렀는지 알 수 없었다) */
  function syncSoundBtns(on) {
    [el.btnSound, el.btnSound2].forEach(function (b) {
      if (!b) return;
      b.textContent = on ? '🔊' : '🔇';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', on ? '소리 끄기 (현재 켜짐)' : '소리 켜기 (현재 꺼짐)');
    });
  }
  function toggleSound() {
    var on = SFX.toggle();
    syncSoundBtns(on);
    toast(on ? '소리 켜짐' : '소리 꺼짐 — M 키로 다시 켜기');
  }

  function startFromIntro() {
    if (screen !== 'intro') return;  /* A(10x r5): 출격 뒤 숨은 버튼의 반복 click이 스테이지를 리셋하지 않게 */
    SFX.unlock(); SFX.play('start');
    if (!S) return show('title');
    enterStage(S.introIdx, true);
    show('play');
    startRound();
  }

  function nextStage() {
    /* 클리어 화면에서만 동작 — '다음' 연타로 스테이지를 건너뛰지 않게 */
    var on = document.querySelector('.screen.on');
    if (on && on.dataset.screen !== 'clear') return;
    if (!S) return show('title');
    var next = S.stageIdx + 1;
    if (next >= stagesOf().length) return endRun('campaign');
    startCampaign(next, false);
  }

  function exitPlay() {
    if (!S) return show('title');
    if (S.mode === 'campaign') {
      if (S.phase !== 'done') flushMissesAndSave();  /* D(심층3): 이중 누적 없이 반영 */
      show('title');
    } else {
      if (!S.done) endRun(S.mode); else show('title');
    }
  }

  /* -------------------------------------------------------------- 난이도 */
  /* 타이틀의 1단계/2단계 칩 — 둘 다 잠금 없이 바로 고를 수 있다.
     고른 값은 세이브(level 키)에 남아 다음에 열 때도 그대로다. */
  function refreshDiffUI() {
    if (!el.diffBtns || !el.diffBtns.length) return;
    el.diffBtns.forEach(function (b) {
      var on = +b.getAttribute('data-level') === level;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;  /* A(10x r5): radiogroup 로빙 탭인덱스 */
    });
    if (el.diffNote) el.diffNote.textContent = diffNoteText();
    if (el.diffPick) el.diffPick.setAttribute('data-level', String(level));
  }

  function setLevel(v, quiet) {
    var next = v === 1 ? 1 : 2;
    if (!quiet) save.levelPicked = true;      /* 사용자가 직접 고른 난이도만 다음에 열 때도 기억한다 */
    if (next === level) {
      if (!quiet) { save.level = next; saveNow(); } refreshDiffUI();  /* E: quiet 딥링크는 저장 안 함 */
      /* A(10x r5): 이미 고른 칩을 다시 눌러도 무반응이면 안 먹은 줄 안다 */
      /* R10: tag '쉬움'·'도전' 둘 다 받침으로 끝나 '이에요'가 맞다('예요'는 조사 오류) */
      if (!quiet) { try { SFX.play('click'); } catch (e) {} toast('이미 ' + levelInfo().name + '(' + levelInfo().tag + ')이에요 — ' + diffNoteText()); }
      return;
    }
    level = next;
    if (!quiet) { save.level = next; saveNow(); }
    refreshDiffUI();
    refreshTitleBest();
    if (!quiet) {
      try { SFX.play('click'); } catch (e) {}
      var msg = levelInfo().name + ' · ' + levelInfo().tag + ' — ' + diffNoteText();
      /* v3: 1·2단계 진행·기록은 따로 저장된다 — 다른 단계의 진행이 여기에 섞이지 않는다는 걸 알린다 */
      if (otherLevelHasProgress()) msg += ' · ' + (level === 2 ? '1' : '2') + '단계 진행·기록은 따로 저장돼요';
      toast(msg, 3400);
    }
  }

  /* A(심층2): 난이도 차이가 속도뿐인 것처럼 읽히지 않게 식 구성까지 적는다.
     (data.js의 note는 그대로 두고 표시 문구만 엔진에서 보강) */
  function diffNoteText() {
    return level === 1
      ? '게이트 천천히 · ③④⑤ 쉬운 식 · 보스 18초'
      : '게이트 빠르게 · 원래 식(분수·혼합계산) · 보스 12초';
  }
  /* 다른 단계에 진행·기록이 있는지 — 단계를 바꿀 때 '기록이 따로 저장된다' 안내에 쓴다 */
  function otherLevelHasProgress() {
    var o = curKey() === '1' ? '2' : '1';
    return !!(save.clearedLv[o] || save.stageLv[o] > 0 || (save.bestLv[o] && save.bestLv[o].score > 0) ||
      (save.runLv[o] && (save.runLv[o].stageIdx > 0 || save.runLv[o].score > 0 || save.runLv[o].stat.total > 0)));
  }

  /* A(10x r5): '처음부터'·스테이지 선택 2단계 확인 무장 상태.
     둘 다 점수를 새로 시작하므로, 누적 이어하기 지점이 있을 때 첫 누름은
     경고만 하고 3.5초 안에 한 번 더 눌러야 실제로 시작한다(일시정지
     재시작의 armOrRestart와 같은 패턴). refreshTitleBest가 라벨을 다시
     쓰므로 그때 무장도 함께 풀린다 */
  var startArmUntil = 0, startArmTimer = null, railArmStage = -1;
  function clearStartArm() {
    startArmUntil = 0; railArmStage = -1;
    if (startArmTimer) { clearTimeout(startArmTimer); startArmTimer = null; }
    if (el.start) el.start.classList.remove('armed');
  }
  function armStartFresh() {
    clearStartArm();
    startArmUntil = Date.now() + 3500;
    el.start.classList.add('armed');
    el.start.innerHTML = '정말 처음부터? 이어하기 지점 사라져요 · 한 번 더';
    toast('이어하기 누적 ' + (pRun() ? pRun().score.toLocaleString() : 0) +
      '점이 사라져요 — 계속하려면 한 번 더 누르세요', 3400);
    startArmTimer = setTimeout(function () {
      startArmTimer = null;
      if (screen === 'title') refreshTitleBest(); else clearStartArm();
    }, 3500);
    focusSoon(el.start);
  }

  /* A(심층2): 타이틀 주 행동 — 진행 중이면 이어하기, 아니면(신규·전클리어) 처음부터.
     버튼 위계·Enter 키·라벨이 모두 이 기준 하나를 따른다. */
  function titlePrimaryStage() {
    if (pCleared()) return 0;
    /* D(심층3): 이어하기 지점은 마지막으로 들어간 스테이지(체크포인트)가 우선 —
       앞 스테이지를 복습하다 나갔으면 거기서. 이어하기 지점은 단계별로 따로 남는다 */
    var r = pRun();
    if (r) return r.stageIdx;
    return pStage() > 0 ? pStage() : 0;
  }
  function hasCheckpoint() {
    var r = pRun();
    return !pCleared() && !!(r && (r.stageIdx > 0 || r.score > 0 || r.stat.total > 0));
  }

  function refreshTitleBest() {
    clearStartArm();  /* A(10x r5): 라벨을 다시 쓰는 순간 2단계 확인 무장도 초기화 */
    /* A(심층2): 기록을 한 줄 문장에서 칩으로 — 모드별 최고·등급·누적 약점이
       한눈에 갈리고, 모드 카드에도 자기 기록이 붙는다.
       v3: 칩은 지금 고른 단계의 기록만 보인다(1·2단계 진행·기록 분리) */
    var best = pBest(), run = pRun(), cleared = pCleared(), stg = pStage();
    var chips = [];
    if (best.score > 0) {
      chips.push('<span class="rec-chip">' + levelInfo().name + ' 최고 <b>' + best.score.toLocaleString() + '점</b>' +
        (best.grade ? ' · ' + best.grade + '등급' : '') +
        (best.accuracy ? ' · 정답률 ' + Math.round(best.accuracy * 100) + '%' : '') +
        /* D(심층3): 중간 스테이지부터 시작한 기록은 그 사실을 밝혀 비교 기준을 맞춘다 */
        (best.startStage > 0 && stagesOf()[best.startStage]
          ? ' · ' + stagesOf()[best.startStage].badge + '부터 시작' : '') + '</span>');
    }
    if (cleared) chips.push('<span class="rec-chip done">🏆 전 스테이지 클리어</span>');
    else if (stg > 0) chips.push('<span class="rec-chip">진행 · ' + stagesOf()[stg].badge + ' ' + stagesOf()[stg].name + '까지 열림</span>');
    if (hasCheckpoint() && run.score > 0) {
      chips.push('<span class="rec-chip">이어하기 지점 · ' + stagesOf()[run.stageIdx].badge +
        ' 누적 <b>' + run.score.toLocaleString() + '점</b>부터</span>');
    }
    var weak = Object.keys(save.misses || {}).sort(function (a, b) { return save.misses[b] - save.misses[a]; })[0];
    if (weak && save.misses[weak] > 0) {
      var wm = (Object.prototype.hasOwnProperty.call(EXTRA_MISS, weak) && EXTRA_MISS[weak]) ||
        (Object.prototype.hasOwnProperty.call(MISS, weak) && MISS[weak]) || null;
      if (wm) chips.push('<span class="rec-chip weak">누적 약점 · <b>' + wm.label + '</b> ×' + save.misses[weak] + '</span>');
    }
    el.titleBest.innerHTML = chips.length ? chips.join('') : '아직 기록이 없어요 · 첫 판을 열어 보세요';
    /* D(심층3): 모드 카드에 종료 규칙을 함께 — 기록이 있어도 규칙이 사라지지 않게 */
    /* [R9] 타임어택·무한은 0점으로 끝난 한 판도 기록(played) — '최고 0점'으로 보이고 등급은 없다 */
    if (el.taSub) el.taSub.textContent = (save.timeattack.score > 0 || save.timeattack.played)
      ? '최고 ' + (save.timeattack.score || 0).toLocaleString() + '점' + (save.timeattack.score > 0 && save.timeattack.grade ? ' · ' + save.timeattack.grade + '등급' : '') + ' · 시간 끝나면 지금 게이트까지 · 오답 카드 −3초'
      : '60초 · 시간 끝나면 지금 게이트까지 · 오답 카드 −3초 · 카드 중 시간 정지';
    if (el.endSub) el.endSub.textContent = (save.endless.score > 0 || save.endless.played)
      ? '최고 ' + (save.endless.score || 0).toLocaleString() + '점 · 웨이브 ' + (save.endless.waves || 0) + '까지 · 하트 3개'
      : '하트 3개 · 오답/충돌/전멸 시 −1 · 실드는 하트도 방어';

    /* 버튼 위계: 진행 중이면 이어하기가 주 버튼(금색·Enter), 시작하기는 '처음부터'로 강등 */
    var primary = titlePrimaryStage();
    var hasProgress = hasCheckpoint() || (!cleared && stg > 0);
    /* D(심층3): 전클리어 뒤 '이어하기 ⑤부터'·기록만 있을 때의 중복 버튼을 없앤다.
       복습은 스테이지 선택 레일이 맡는다. */
    el.cont.style.display = hasProgress ? '' : 'none';
    el.cont.classList.toggle('lime', hasProgress);
    el.start.classList.toggle('lime', !hasProgress);
    el.cont.innerHTML = hasProgress
      ? '이어하기 · ' + stagesOf()[primary].badge + ' ' + stagesOf()[primary].name.replace(/^튜토리얼 · |^보스전 · /, '') +
        (hasCheckpoint() && run.score > 0
          ? ' · 누적 ' + run.score.toLocaleString() + '점부터'
          : (hasCheckpoint() ? '' : ' · 점수 새로')) + ' <span class="k">Enter</span>'
      : '이어하기';
    el.start.innerHTML = hasProgress
      ? '처음부터 · ①'
      : (cleared ? '처음부터 다시 <span class="k">Enter</span>' : '시작하기 <span class="k">Enter</span>');
    /* A(10x r5): 버튼 이름에 결과(누적 유지/점수 새로)를 실어 스크린리더·호버로도 갈리게 하고,
       안내줄로 타이틀→인트로→출격 흐름과 Enter의 주 행동을 한 번에 보여준다 */
    el.cont.setAttribute('aria-label', hasProgress
      ? '이어하기 — ' + stagesOf()[primary].badge + ' ' + stagesOf()[primary].name +
        (hasCheckpoint() && run.score > 0 ? ', 누적 ' + run.score.toLocaleString() + '점부터' : ', 점수는 새로 시작')
      : '이어하기');
    el.start.setAttribute('aria-label', hasProgress
      ? '처음부터 — ①부터 점수 새로 시작' + (hasCheckpoint() ? ', 이어하기 지점은 사라져요' : '')
      : (cleared ? '처음부터 다시 — ①부터 점수 새로 시작' : '시작하기 — ① 스테이지 인트로로'));
    if (el.ctaNote) el.ctaNote.textContent = hasProgress
      ? (hasCheckpoint()
        ? 'Enter = 이어하기(누적 점수 유지) · 처음부터/스테이지 선택은 점수 새로 시작해요'
        : 'Enter = ' + stagesOf()[primary].badge + '부터 · 처음부터는 ①부터 점수 새로 시작해요')
      : (cleared
        ? '전 스테이지 클리어 · ①부터 다시 시작하거나 스테이지를 골라 복습하세요'
        : '시작하기 → 인트로에서 출격 · 타임어택/무한은 바로 시작');

    /* A(심층2): 스테이지 선택 레일 — 리포트의 '스테이지 선택'이 실제로 갈 곳을 만든다.
       열린 스테이지(pStage까지, 전클리어면 전부)만 눌리고, 잠긴 곳은 자물쇠로 이유를 보인다. */
    if (el.stageRail) {
      var unlocked = cleared ? stagesOf().length - 1 : (stg || 0);
      el.stageRail.innerHTML = '<span class="sr-k">스테이지 선택</span>' + stagesOf().map(function (st, i) {
        var locked = i > unlocked;
        var state = locked ? 'locked' : (i === primary && hasProgress ? 'next' : (i < unlocked || cleared ? 'done' : 'open'));
        return '<button type="button" class="sr-btn ' + state + '" data-stage="' + i + '"' + (locked ? ' disabled' : '') +
          ' aria-label="' + st.badge + ' ' + st.name + (locked ? ' (잠김 — 앞 스테이지를 깨면 열려요)' : ' — 점수 새로 시작') + '">' +
          '<b>' + (locked ? '🔒' : st.badge) + '</b><span>' + st.name.replace(/^튜토리얼 · |^보스전 · /, '') + '</span></button>';
      }).join('');
      $$('.sr-btn', el.stageRail).forEach(function (b) {
        b.addEventListener('click', function () {
          if (screen !== 'title') return;  /* A(10x r5): 숨은 레일 버튼 반복 click 방지 */
          var idx = +b.getAttribute('data-stage');
          /* A(10x r5): 레일도 점수 새로 시작이라 누적 이어하기 지점이 교체된다 —
             '다음 스테이지' 레일을 이어하기로 오해해 누르는 사고를 2단계 확인으로 막는다 */
          if (hasCheckpoint() && !(railArmStage === idx && Date.now() < startArmUntil)) {
            clearStartArm();
            railArmStage = idx;
            startArmUntil = Date.now() + 3500;
            b.classList.add('armed');
            var sub = b.querySelector('span');
            if (sub) sub.textContent = '한 번 더 누르세요';  /* v137: 360px 레일 폭(58px)에서 '한 번 더 누르면 시작'이 말줄임으로 잘리던 것을 줄임 */
            SFX.unlock(); SFX.play('click');
            toast('스테이지 선택은 점수 새로 시작해요 — 이어하기 누적 ' +
              (pRun() ? pRun().score.toLocaleString() : 0) + '점이 사라져요. 계속하려면 한 번 더 누르세요', 3400);
            startArmTimer = setTimeout(function () {
              startArmTimer = null;
              if (screen === 'title') refreshTitleBest(); else clearStartArm();
            }, 3500);
            return;
          }
          clearStartArm();
          SFX.unlock(); SFX.play('start');
          startCampaign(idx, true);
        });
      });
    }
  }

  /* ----------------------------------------------------------------- init */
  function setAppHeight() {
    var h = (global.visualViewport && global.visualViewport.height) || global.innerHeight;
    document.documentElement.style.setProperty('--app-h', h + 'px');
  }

  function init() {
    cacheDom();
    cv = el.cv;
    SFX.setEnabled(SFX.enabled());
    syncSoundBtns(SFX.enabled());
    setAppHeight();
    if (el.helpFormulas) {
      el.helpFormulas.innerHTML = GUIDE_ROWS.map(function (r) {
        return '<div class="hf"><b>' + r.badge + ' ' + r.title + '</b>' +
          r.rows.map(function (x) { return '<span>' + x[0] + '<em>' + x[1] + '</em></span>'; }).join('') + '</div>';
      }).join('');
    }
    bindInput();
    refreshDiffUI();
    if (global.Unit2Art && global.Unit2Art.get) { try { global.Unit2Art.get(); } catch (e) {} }
    refreshTitleBest();
    resizeTitle();
    try { if (SFX.bgm) SFX.bgm('title'); } catch (e) {}
    requestAnimationFrame(function (t) { last = t; requestAnimationFrame(frame); });
  }

  /* 개발·검증용 최소 핸들 (로컬·file: 환경 한정) */
  var devHandle = false;
  try { devHandle = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) || window.location.protocol === 'file:'; } catch (e) {}
  if (devHandle) global.PickleUnit2 = {
    state: function () { return S; },
    geom: function () { return G; },
    data: D,
    choose: steerLane,
    answer: bossAnswer,
    start: function (mode) { if (mode === 'campaign') startCampaign(0, true); else startMode(mode || 'timeattack'); },
    /* 검수용 난이도 핸들 — level() 조회, level(1|2) 설정 */
    level: function (v) { if (v === 1 || v === 2) setLevel(v, true); return level; },
    stages: function () { return stagesOf(); },
    bossTime: function () { return bossTimeLimit(); },
    speed: function () { return S ? S.speed : null; },
    drag: function (dx) { if (canMove()) { S.px = clampPX(S.px + dx); S.steerTo = null; steerVel = 0; steerKey = false; } },
    /* A 검수용 — 조향 상태(위치·속도·조준점·드래그 여부) */
    steer: function () {
      if (!S) return null;
      return {
        px: S.px, vel: steerVel, steerTo: S.steerTo,
        aimX: steerAimX(), aimLane: steerAimLane(),
        dragging: !!(ptr && ptr.dragging)
      };
    },
    edge: function (z) { return [proj(-G.road, 0, z).x, proj(G.road, 0, z).x]; },
    centerX: function (z) { return proj(0, 0, z).x; },
    resolve: function () { if (S && S.round) resolveGate(); },
    /* G 검수용 — 오답 카드 상태 조회·확인(게임 동작에는 관여하지 않음) */
    wrongPause: function () {
      return wrongHold ? { stage: wrongHold.stage, n: wrongHold.n, paused: paused } : null;
    },
    wrongConfirm: function () { confirmWrongPause(); },
    item: function (kind) {
      if (!S) return;
      S.barrels.push({
        x: 0, z: 900, kind: kind || 'rapid', val: kind === 'troop' ? 4 : 0,
        hp: 1, maxHp: 1, wHalf: 26, ph: 0, dead: false, hitT: 0, knock: 0
      });
    },
    barricade: function (hp) {
      if (!S) return;
      S.defs.push({
        x: -G.road * 0.5, z: 1500, hp: hp || 16, maxHp: hp || 16,
        wHalf: G.road * 0.44, hgt: 0.6, def: true,
        knock: 0, dead: false, hitT: 0, shakeT: 0
      });
    },
    hitstop: function (v) { if (S) S.hitstop = v || 0.08; },
    /* E(심층1) 검수용 — 적응형 품질 단계·실측 작업 시간 조회 */
    quality: function () {
      return { step: qStep, scale: Q_STEPS[qStep].scale, dpr: DPR,
               workEmaMs: Math.round(qWorkEma * 10) / 10, partMax: PART_MAX };
    },
    gates: function () { return S ? S.gates.map(function (g, sd) { return { hp: g.hp, maxHp: g.maxHp, broken: g.broken, bonus: g.bonus || 0, hits: g.hits || 0, gone: !!g.gone, vanishT: Math.round((g.vanishT || 0) * 100) / 100, chosen: gateChoiceSide() === sd }; }) : null; },
    gateLabel: function (side) { return S ? gateLabelOf(side, S.squad) : ''; },
    gateVal: function (side) { return S ? gateValOf(side, S.squad) : 0; },
    traps: function () {
      return S ? S.traps.map(function (t) { return { kind: t.kind, x: Math.round(t.x), z: Math.round(t.z), done: !!t.done }; }) : null;
    },
    spawnTrap: function (z, kind, lane) {
      if (!S) return null;
      S.traps.push({
        kind: kind || 'saw', x: (lane || -1) * G.road * 0.5,
        z: z || (G.zSquad + 1000), wHalf: G.road * 0.34,
        ph: 0, spin: 0, hitT: 0, done: false
      });
      return S.traps.length;
    },
    bossInfo: function () {
      if (!S || !S.boss) return null;
      return {
        hp: S.boss.hp, maxHp: S.boss.maxHp, wear: S.boss.wear || 0,
        bolts: S.bossBolts.length, impacts: S.bossImpacts.length,
        volley: S.volley ? Math.round(S.volley.t * 100) / 100 : null,
        volleyBeams: S.volley ? S.volley.beams.length : 0
      };
    },
    /* R3 검수용 — 보스 이름판(캔버스)과 우상단 리본의 관계 */
    bossPlate: function () {
      if (!S || !S.boss || !ctx) return null;
      var gm = bossGeom();
      var nmFs = Math.max(10, gm.bossW * 0.032);
      var savedFont = ctx.font;
      ctx.font = '800 ' + nmFs.toFixed(0) + 'px ui-monospace, Menlo, monospace';
      var nmW = measureW(S.boss.name) + nmFs * 1.6;
      ctx.font = savedFont;
      var ribbonW = measureBossTag();
      var cx = W / 2;
      var fits = ribbonW <= 0 || cx + nmW / 2 + 8 <= W - ribbonW - 6;
      var plateOn = W >= 430 && fits;
      return {
        W: W, nmW: Math.round(nmW), ribbonW: ribbonW, plateOn: plateOn,
        plateRect: plateOn ? [Math.round(cx - nmW / 2), Math.round(cx + nmW / 2)] : null,
        ribbonRect: ribbonW ? [Math.round(W - 10 - ribbonW), W - 10] : null,
        feedOn: !!(el.feed && el.feed.classList.contains('on'))
      };
    },
    fx2: function () {
      if (!S) return null;
      return {
        traps: S.traps.length, rockets: S.rockets.length,
        droneT: S.droneT, rocketT: S.rocketT,
        rowX: (S.rowX || []).slice(), rowXPrev: (S.rowXPrev || []).slice()
      };
    },
    breakGate: function (side) { if (S) breakGate(side); },
    newGates: function (n) {
      if (!S) return;
      if (n) S.squad = n;
      S.gates = freshGates();
      refreshGateLabels();  /* F: 확정·소멸 표시를 새 게이트 쌍에 맞게 되돌린다 */
      return S.gates.map(function (g) { return g.maxHp; });
    },
    gateHp: function (n) {
      var v = squadVisual(n || (S ? S.squad : 10));
      return gateHpFor(v);
    },
    pops: function () { return S ? S.pops.map(function (p) { return { text: p.text, x: p.x, y: p.y }; }) : null; },
    gateAlpha: function () {
      if (!S || S.phase !== 'resolve') return null;
      return 0;  /* v105: 통과 후 게이트 미표시 */
    },
    fx: function () {
      if (!S) return null;
      return {
        shards: S.shards.length, pops: S.pops.length, popcorns: S.popcorns.length,
        shocks: S.shocks.length, defs: S.defs.length, pods: S.pods.length,
        hitstop: S.hitstop, rapid: S.rapidT, spread: S.spreadT, shield: S.shield,
        recoil: S.recoil, nearestEnemyZ: S.zs.length ? Math.min.apply(null, S.zs.map(function (e) { return e.z; })) : null
      };
    },
    enemies: function () { return S ? S.zs.map(function (e) { return Math.round(e.z); }) : null; },
    boss: function () { if (S && S.mode === 'campaign') { S.ri = S.stage.rounds.length; startBoss(); } },
    /* C 검수용 — 스테이지별 새 요소 상태/강제 발동 */
    stageFeatures: function () {
      if (!S) return null;
      return {
        stageIdx: S.stageIdx,
        feature: S.mode === 'campaign' ? stageFeature(S.stageIdx).title : null,
        cages: (S.cages || []).map(function (c) { return { hp: c.hp, val: c.val, z: Math.round(c.z) }; }),
        cageN: S.cageN || 0, pulseCd: Math.round((S.pulseCd || 0) * 10) / 10, pulseN: S.pulseN || 0, pulseWarned: !!S.pulseWarned,
        bossOverheat: S.boss ? (S.boss.overheat || 0) : null,
        bossOverheatOn: S.boss ? !!S.boss.overheatOn : null
      };
    },
    spawnCage: function () { return spawnCage(true); },
    /* C-items 검수용 — 피티 카운터·예고·필드 배럴 종류 조회 */
    pickupInfo: function () {
      if (!S) return null;
      return {
        pity: S.pickupPity ? Object.assign({}, S.pickupPity) : null,
        troopStreak: S.troopStreak || 0,
        warns: (S.pickupWarns || []).map(function (w) {
          return { kind: w.kind, side: w.side, t: Math.round(w.t * 10) / 10, pity: !!w.pity };
        }),
        barrels: S.barrels.map(function (b) {
          return { kind: b.kind, z: Math.round(b.z), pity: !!b._pity };
        })
      };
    },
    firePulse: function () { return firePulse(); },
    skip: function () { if (S && S.phase === 'gate') S.gateZ = G.zPass + 1; },
    /* D 검수용 — 다음 라운드 강제 시작 + 배율 주입 상태 조회 */
    nextRound: function () { if (S) startRound(); },
    multInfo: function () {
      return S ? {
        multRound: !!S.multRound, riskRound: !!S.riskRound, ri: S.ri,
        multSign: S.multSign || 0, gateCoreOpen: !!S.gateCoreOpen, gateAimLane: gateAimLane(),
        gateBonusCap: S.gates && S.gates[0] ? (S.gates[0].bmax || 0) : 0,
        round: S.round ? { L: S.round.L, R: S.round.R } : null,
        traps: S.traps.map(function (t) { return { x: Math.round(t.x), z: Math.round(t.z) }; }),
        defs: S.defs.map(function (f) { return { x: Math.round(f.x), z: Math.round(f.z), hp: f.hp }; })
      } : null;
    },
    /* 검수용 — 분대·게이트 헤더의 화면 사각형을 돌려준다(그리기와 같은 계산) */
    layout: function () {
      if (!S || screen !== 'play') return null;
      var vis = squadVisual(S.squad);
      var base = proj(S.viewX, 0, G.zSquad);
      var units = squadLayout(vis, base.x, base.y, rowScreenXs()).map(function (u) {
        return {
          x0: u.x - u.w / 2, y0: u.y - u.h, x1: u.x + u.w / 2, y1: u.y,
          hx0: u.x - u.w / 2, hy0: u.y - u.h, hx1: u.x + u.w / 2, hy1: u.y - u.h * 0.7,
          row: u.row
        };
      });
      var panels = [];
      if (S.round && S.phase === 'gate' && S.gateZ > 160) {
        [0, 1].forEach(function (sd) {
          var r = gateHeaderRect(sd);
          if (r && r.shown) panels.push(r);
        });
      }
      return {
        W: W, H: H, tier: vis.tier, count: vis.count,
        units: units, panels: panels,
        rowX: (S.rowX || []).slice(),
        squadTop: units.length ? Math.min.apply(null, units.map(function (u) { return u.y0; })) : 0,
        squadBBox: units.length ? [
          Math.min.apply(null, units.map(function (u) { return u.x0; })),
          Math.min.apply(null, units.map(function (u) { return u.y0; })),
          Math.max.apply(null, units.map(function (u) { return u.x1; })),
          Math.max.apply(null, units.map(function (u) { return u.y1; }))
        ] : null,
        laneEdges: [G.cx - G.road, G.cx, G.cx + G.road],
        panelBottom: panels.length ? Math.max.apply(null, panels.map(function (p) { return p.y1; })) : null,
        badge: squadBadgeRect(vis),
        gateShown: !!(S.round && S.phase === 'gate' && S.gateZ > G.zPass)  /* v105 검수용 */
      };
    }
  };

  /* 허브의 '바로 도전' 카드: ?mode=ta / ?mode=endless / ?stage=1~5 딥링크 지원 */
  function startFromQuery() {
    var m = '', lvq = 0, stq = 0;
    try {
      var q = new URLSearchParams(window.location.search);
      m = (q.get('mode') || '').toLowerCase();
      lvq = parseInt(q.get('level') || '', 10);
      stq = parseInt(q.get('stage') || '', 10) || 0;
    } catch (e) { m = ''; lvq = 0; stq = 0; }
    if (lvq === 1 || lvq === 2) setLevel(lvq, true);
    if (m === 'ta' || m === 'timeattack') { startMode('timeattack'); }
    else if (m === 'endless') { startMode('endless'); }
    else if ((m === 'stage' || m === 'campaign' || !m) && stq >= 1 && stq <= stagesOf().length) {
      startCampaign(stq - 1, true);
    }
  }
  function bootAll() { init(); startFromQuery(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAll);
  else bootAll();

})(window);
