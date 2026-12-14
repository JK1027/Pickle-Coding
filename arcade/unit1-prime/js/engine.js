/* ==========================================================================
   1단원 · 소인수분해 — 소수 타일 · 머지 디펜스
   engine.js — 9:16 세로 아케이드 · 3레인 원근 타일 디펜스 + 보스 소인수 실드
   · 조작: 캔버스 좌우 드래그(1:1) / ←→·A D 꾹 / 1~5 소수 선택 / 아래 버튼
   · 개념: 합성수 블록을 나누어떨어지는 소수로 사격해 1로 만든다 (소인수분해)
   · 머지: 같은 소수 2연속 적중 → 2² 묶음 탄 자동 장전 (한 번에 두 소인수)
   · 보스: 가슴판의 소인수 자리(공약수·공배수·거듭제곱)를 채워 층을 깬다
   ========================================================================== */
(function (global) {
  'use strict';

  var D = global.Unit1Data;
  var MISS = D.MISS;
  var SAVE = global.ArcadeSave;
  var SFX = global.SFX;
  var Art = global.Unit1Art;

  var SAVE_KEY = SAVE.key(1, 'prime-merge');
  var DEFAULTS = {
    version: 1,
    stage: 0,
    cleared: false,
    best: { score: 0, grade: '', accuracy: 0, combo: 0, stage: 0 },
    timeattack: { score: 0, grade: '', accuracy: 0 },
    endless: { score: 0, grade: '', waves: 0, accuracy: 0 },
    misses: {},
    updatedAt: ''
  };
  var save = SAVE.read(SAVE_KEY, DEFAULTS);

  /* --------------------------------------------------------------- helpers */
  function $(s) { return document.querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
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
  function disp(n) { return String(n).replace(/-/g, '−'); }
  var FONT = 'Pretendard, "Noto Sans KR", "Apple SD Gothic Neo", system-ui, -apple-system, sans-serif';

  /* ------------------------------------------------------------------- dom */
  var el = {};
  function cacheDom() {
    el.screens = $$('.screen');
    el.start = $('#btn-start'); el.cont = $('#btn-continue');
    el.ta = $('#btn-timeattack'); el.end = $('#btn-endless');
    el.reset = $('#btn-reset'); el.titleBest = $('#title-best');
    el.btnHow = $('#btn-how'); el.btnSound = $('#btn-sound'); el.btnSound2 = $('#btn-sound2');
    el.introStep = $('#intro-step'); el.introDots = $('#intro-dots'); el.introBadge = $('#intro-badge');
    el.introName = $('#intro-name'); el.introConcept = $('#intro-concept'); el.introText = $('#intro-text');
    el.introTip = $('#intro-tip'); el.introRounds = $('#intro-rounds');
    el.introGo = $('#btn-intro-go'); el.introBack = $('#btn-intro-back');
    el.hudBadge = $('#hud-badge'); el.hudName = $('#hud-name'); el.hudDots = $('#hud-dots');
    el.hudLeft = $('#hud-left'); el.hudLeftN = $('#hud-left-n'); el.hudLeftT = $('#hud-left-t');
    el.hearts = $('#hud-hearts');
    el.comboChip = $('#hud-combo'); el.comboChipN = $('#hud-combo-n'); el.comboChipBar = $('#hud-combo-bar');
    el.hud = $('.screen[data-screen="play"] .hud');
    el.feverBadge = $('#fever-badge'); el.score = $('#hud-score'); el.hudTime = $('#hud-time');
    el.home = $('#btn-home');
    el.prompt = $('#prompt'); el.timerbar = $('#timerbar'); el.timerfill = $('#timerfill');
    el.playHead = $('.play-head');
    el.cabinet = $('#cabinet'); el.wrap = $('#wrap'); el.cv = $('#cv'); el.controls = $('#controls');
    el.hudLeftEm = $('#hud-left-em');
    el.feed = $('#feed');
    el.weaponBar = $('#weapon-bar'); el.wbtns = $$('.wbtn');
    el.mergeSlot = $('#merge-slot'); el.mtext = $('#mtext'); el.mchain = $('#mchain');
    el.clearBadge = $('#clear-badge'); el.clearTitle = $('#clear-title'); el.clearConc = $('#clear-conc');
    el.clearRows = $('#clear-rows'); el.clearNext = $('#btn-clear-next');
    el.clearReport = $('#btn-clear-report'); el.clearHome = $('#btn-clear-home');
    el.reportMount = $('#report-mount'); el.reportCert = $('#report-cert'); el.ribbon = $('#record-ribbon');
    el.reportBest = $('#report-best'); el.reportAgain = $('#btn-report-again');
    el.reportStage = $('#btn-report-stage'); el.reportHome = $('#btn-report-home'); el.teacher = $('#btn-teacher');
    el.help = $('#help'); el.helpClose = $('#btn-help-close');
    el.btnGuide = $('#btn-guide'); el.pauseGuide = $('#btn-pause-guide');
    el.helpScroll = $('#help-scroll'); el.helpStageSec = $('#help-stage-sec'); el.helpStageH = $('#help-stage-h'); el.helpStageName = $('#help-stage-name');
    el.helpStageRows = $('#help-stage-rows'); el.helpWeapons = $('#help-weapons'); el.helpItems = $('#help-items');
    el.helpMiss = $('#help-miss');
    el.pause = $('#pause'); el.pauseMeta = $('#pause-meta');
    el.pauseResume = $('#btn-pause-resume'); el.pauseRestart = $('#btn-pause-restart'); el.pauseQuit = $('#btn-pause-quit');
    el.combo = $('#combo-pop'); el.toast = $('#toast');
    el.cvTitle = $('#cv-title');
    el.fxRow = $('#fx-row');
    el.sideGuide = $('#side-guide'); el.sideGuideStage = $('#side-guide-stage');
    el.sideProgress = $('#side-progress'); el.sideRun = $('#side-run'); el.sideWeapons = $('#side-weapons');
  }

  var screen = 'title';
  function show(name) {
    screen = name;
    if (helpOpen) closeHelp();
    el.screens.forEach(function (s) { s.classList.toggle('on', s.getAttribute('data-screen') === name); });
    document.body.classList.toggle('playing', name === 'play');
    if (name !== 'play' && el.pause) { paused = false; el.pause.classList.remove('on'); }
    /* 새 판을 여는데 이전 일시정지 상태가 남아 있으면 첫 프레임부터 멈춰 버린다 */
    if (name === 'play' && paused) { paused = false; if (el.pause) el.pause.classList.remove('on'); last = 0; }
    if (name === 'title') { resizeTitle(); refreshTitleBest(); }
    if (name === 'play') { requestAnimationFrame(function () { sizeCabinet(); }); }
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  /* ---------------------------------------------------------------- pause
     교실에서 잠깐 화면을 멈추고 싶을 때 — Esc / ✕ / 탭 전환으로 연다.
     멈추는 동안 게임 시간(S.elapsed)·보스 타이머·블록이 모두 멈춘다. */
  var paused = false;
  var helpOpen = false;
  function pauseText() {
    if (!S || !el.pauseMeta) return;
    var label = S.mode === 'campaign'
      ? (S.stage ? S.stage.badge + ' ' + S.stage.name : '스테이지 모드')
      : MODES[S.mode].label;
    var bits = [label, '점수 ' + S.score.toLocaleString()];
    if (S.mode === 'campaign') bits.push('하트 ' + S.hearts);
    else if (S.mode === 'timeattack') bits.push('남은 시간 ' + S.taLeft.toFixed(0) + '초');
    el.pauseMeta.textContent = bits.join(' · ');
  }
  function setPaused(on) {
    if (on) {
      if (!S || S.done || screen !== 'play' || !el.pause) return;
      pauseText();
      el.pause.classList.add('on');
      paused = true;
      keys.left = false; keys.right = false;
      ptr = null;
      if (el.cv) el.cv.classList.remove('grabbing');
      SFX.play('click');
    } else {
      if (!paused) return;
      paused = false;
      if (el.pause) el.pause.classList.remove('on');
      last = 0; /* 멈춘 시간이 dt로 넘어오지 않게 */
    }
  }

  /* -------------------------------------------------------------- viewport */
  var cv, ctx, W = 0, H = 0, DPR = 1;
  var G = {
    f: 440, zNear: 440, cx: 0, horizon: 0, ground: 0, h: 0,
    road: 0, blockW: 90, turretH: 200, img: null, wide: false
  };
  var TC, TX, TW = 0, TH = 0, TDPR = 1;
  var motes = [], flecks = [];

  function isWide() {
    var w = global.innerWidth || 0, h = global.innerHeight || 0;
    return (w >= 1024 && w > h) || (w >= 768 && w > h * 1.15);
  }
  function cabinetCapW() {
    var vw = global.innerWidth || 0;
    return vw >= 1024 ? 620 : (vw >= 768 ? 760 : 460);
  }

  function sizeCabinet() {
    if (!el.cabinet || screen !== 'play') return;
    var r = el.cabinet.getBoundingClientRect();
    var wide = isWide();
    var maxW = Math.min(r.width, wide ? 1160 : cabinetCapW());
    var maxH = r.height;
    if (!(maxW > 40) || !(maxH > 40)) return;
    /* 비율은 공간에 맞춰 늘린다 — 남는 여백을 그대로 두지 않는다.
       · 가로 화면: 와이드(1.34~1.58) 그대로
       · 세로 태블릿: 옆으로 비던 폭을 캔버스에 준다(최대 0.80)
       · 세로 폰: 9:16 근처에서 아래로 비는 높이를 채운다(0.50~0.625) */
    var AR;
    if (wide) AR = clamp(maxW / maxH, 1.34, 1.58);
    else if (maxW >= 560) AR = clamp(maxW / maxH, 9 / 16, 0.80);
    else AR = clamp(maxW / maxH, 0.50, 0.625);
    var w = Math.min(maxW, maxH * AR);
    if (!(w > 40)) return;
    var h = w / AR;
    el.wrap.style.width = w.toFixed(2) + 'px';
    el.wrap.style.height = h.toFixed(2) + 'px';
    if (el.playHead) el.playHead.style.width = Math.min(w, 780).toFixed(2) + 'px';
    if (el.hud) {
      el.hud.style.width = Math.min(w, 720).toFixed(2) + 'px';
      el.hud.classList.toggle('narrow', w < 400);
    }
    if (el.controls) el.controls.style.width = Math.min(w, 700).toFixed(2) + 'px';
    resizePlay(w, h);
  }

  function resizePlay(cw, ch) {
    var r = el.wrap.getBoundingClientRect();
    var w = cw || r.width, h = ch || r.height;
    if (!w || !h) return;
    DPR = Math.min(2, global.devicePixelRatio || 1);
    W = Math.round(w); H = Math.round(h);
    el.cv.width = Math.round(W * DPR); el.cv.height = Math.round(H * DPR);
    ctx = el.cv.getContext('2d');
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    layoutScene();
    buildBackdrop();
  }

  /* 배경 일러스트의 소실점에 게임 지평선을 맞춘다. 와이드는 cover 로 채운다. */
  function layoutScene() {
    var im = (Art && Art.ready(W, H)) ? Art.pickBg(W, H) : null;
    G.img = (im && im.naturalWidth) ? im : null;
    G.wide = isWide();
    G.cx = W / 2;
    var hy = (Art && Art.horizon) ? Art.horizon(W, H) : 0.2;

    if (G.wide && G.img) {
      var iw = G.img.naturalWidth, ih = G.img.naturalHeight;
      var sc = Math.max(W / iw, H / ih);
      var dw = iw * sc, dh = ih * sc;
      var dx = (W - dw) / 2;
      /* 배경 소실점이 화면 위쪽 1/4 근처에 오도록 세로 정렬 */
      var dy = clamp(H * 0.5 - hy * dh, H - dh, 0);
      G.bgFit = { dx: dx, dy: dy, dw: dw, dh: dh };
      G.horizon = clamp(dy + hy * dh, H * 0.16, H * 0.42);
    } else if (G.img) {
      var iw2 = G.img.naturalWidth, ih2 = G.img.naturalHeight;
      var sc2 = Math.max(W / iw2, H / ih2);
      var dw2 = iw2 * sc2, dh2 = ih2 * sc2;
      var dx2 = (W - dw2) / 2;
      var dy2 = clamp(H * 0.44 - hy * dh2, H - dh2, 0);
      G.bgFit = { dx: dx2, dy: dy2, dw: dw2, dh: dh2 };
      G.horizon = clamp(dy2 + hy * dh2, H * 0.1, H * 0.3);
    } else {
      G.bgFit = { dx: 0, dy: 0, dw: W, dh: H };
      G.horizon = H * (G.wide ? 0.24 : 0.17);
    }

    G.ground = H * (G.wide ? 0.835 : 0.80);
    G.h = G.ground - G.horizon;
    G.blockW = Math.min(W * 0.27, H * 0.29);
    G.road = Math.max(G.blockW * 1.2, Math.min(W * 0.28, G.blockW * 1.7));
    G.turretH = Math.min(G.wide ? H * 0.30 : H * 0.21, W * 0.42);
    G.f = G.zNear;
  }

  function resizeTitle() {
    var r = el.cvTitle.getBoundingClientRect();
    if (!r.width || !r.height) return;
    TDPR = Math.min(2, global.devicePixelRatio || 1);
    TW = Math.round(r.width); TH = Math.round(r.height);
    el.cvTitle.width = Math.round(TW * TDPR); el.cvTitle.height = Math.round(TH * TDPR);
    TX = el.cvTitle.getContext('2d');
    TX.setTransform(TDPR, 0, 0, TDPR, 0, 0);
  }

  function buildBackdrop() {
    motes = [];
    var n = Math.round(W * H / 9000);
    for (var i = 0; i < n; i++) {
      motes.push({ x: Math.random() * W, y: Math.random() * G.ground, r: rnd(0.8, 2.4), p: rnd(0, 6.3), sp: rnd(0.3, 1.1), a: rnd(0.18, 0.55) });
    }
    flecks = [];
    for (var k = 0; k < 3; k++) flecks.push({ x: rnd(0.1, 0.9), y: rnd(0.1, 0.4), ph: rnd(0, 6.3), sp: rnd(0.5, 1.2) });
  }

  /* 원근 사영 — x·y 는 근평면 픽셀, z 는 깊이 */
  function proj(x, y, z) {
    var s = G.f / Math.max(1, z);
    return { x: G.cx + x * s, y: G.horizon + (G.h - (y || 0)) * s, s: s };
  }

  /* ----------------------------------------------------------------- save */
  function saveNow() { save.updatedAt = SAVE.nowIso(); SAVE.write(SAVE_KEY, save); }
  function accrueMisses(map) {
    Object.keys(map).forEach(function (k) { save.misses[k] = (save.misses[k] || 0) + map[k]; });
  }

  /* ------------------------------------------------------------------ run */
  var MODES = {
    campaign: { label: '스테이지 모드' },
    timeattack: { label: '60초 타임어택', time: 60 },
    endless: { label: '무한 웨이브' }
  };
  var S = null;

  function baseRows() {
    return D.STAGES.map(function (s) { return { badge: s.badge, name: s.name, total: 0, firstTry: 0 }; });
  }

  function makeState(mode, stageIdx) {
    return {
      mode: mode, stageIdx: stageIdx || 0,
      stage: D.STAGES[stageIdx || 0],
      blocks: [], bullets: [], pickups: [], shards: [], floats: [], rings: [], sparks: [], ghosts: [],
      prime: 2, mergeReady: 0, chain: 0, chainPrime: 0,
      score: 0, combo: 0, maxCombo: 0, comboT: 0, feverOn: false, feverT: 0, feverCd: 0,
      hearts: mode === 'timeattack' ? 0 : 3, elapsed: 0, taLeft: mode === 'timeattack' ? MODES.timeattack.time : 0,
      phase: 'round', done: false,
      fireT: 0, spawnT: 1.15, spawnGap: 3.2, queue: [], lastLane: -1,
      speed: 110, interval: 3.2, limit: 0, spawned: 0, broken: 0,
      boss: null, bossT: 0,
      rapidT: 0, pierceT: 0, slowT: 0, shield: false, itemT: 11,
      shake: 0, flash: null, hitstop: 0, hurtT: 0, muzzle: 0, recoil: 0, zoom: 0,
      turretX: 0, turretTX: 0, lockId: 0,
      stat: { total: 0, firstTry: 0, misses: {}, rows: baseRows() },
      finishedAll: false, lastItem: ''
    };
  }

  function startCampaign(idx, fresh) {
    if (fresh || !S || S.mode !== 'campaign' || S.done) { S = makeState('campaign', idx); }
    enterStage(idx);
    beginStageIntro(idx);
  }

  /* 판 전용 HUD 연출(피버·보스 타이머·콤보 팝·아이템 칩)을 한 번에 걷는다 */
  function clearPlayChrome() {
    document.body.classList.remove('fever');
    if (el.feverBadge) el.feverBadge.classList.remove('on');
    if (el.timerbar) el.timerbar.classList.remove('on');
    if (el.combo) el.combo.classList.remove('show');
    if (el.fxRow) { el.fxRow.classList.remove('on'); el.fxRow.innerHTML = ''; fxSig = ''; }
  }

  function enterStage(idx) {
    S.stageIdx = idx;
    S.stage = D.STAGES[idx];
    var st = S.stage;
    S.queue = st.blocks.slice();
    S.spawnT = 1.15; S.spawnGap = st.interval; S.interval = st.interval;
    S.spawned = 0; S.limit = st.blocks.length;
    S.blocks = []; S.bullets = []; S.pickups = []; S.shards = []; S.floats = [];
    S.rings = []; S.sparks = []; S.ghosts = [];
    S.speed = st.speed;
    S.prime = st.weapons[0];
    S.mergeReady = 0; S.chain = 0; S.chainPrime = 0;
    S.phase = 'round'; S.boss = null; S.done = false;
    S.combo = 0; if (S.feverOn) endFever();
    S.rapidT = 0; S.pierceT = 0; S.slowT = 0; S.shield = false; S.itemT = 11;
    S.turretX = 0; S.turretTX = 0; S.hurtT = 0; S.shake = 0; S.flash = null;
    S.spawnT = 1.15;
    S.roundEndT = 0;
    S.hearts = 3;
    S.lockId = 0; S.zoom = 0; S.comboT = 0; S.feverCd = 0;
    clearPlayChrome();
    el.hudTime.classList.remove('on');
    el.hudBadge.textContent = st.badge;
    el.hudName.textContent = st.name;
    hideFeed();
    save.stage = Math.max(save.stage || 0, idx);
    saveNow();
    syncWeapons();
    syncHUD();
  }

  function beginStageIntro(idx) {
    var st = D.STAGES[idx];
    el.introStep.textContent = (idx + 1) + ' / ' + D.STAGES.length;
    el.introDots.innerHTML = D.STAGES.map(function (s, i) {
      return '<span class="idot ' + (i < idx ? 'done' : (i === idx ? 'on' : '')) + '"></span>';
    }).join('');
    el.introBadge.textContent = st.badge;
    el.introName.textContent = st.name;
    el.introConcept.innerHTML = st.concept;
    el.introText.innerHTML = st.intro;
    el.introTip.innerHTML = st.tip;
    el.introRounds.textContent = '블록 ' + st.blocks.length + ' · 보스 ' + D.bossFloors(st).length + ' · ' + st.minutes;
    S.introIdx = idx;
    show('intro');
  }

  function startMode(mode) {
    if (mode === 'campaign') return;
    SFX.unlock();
    S = makeState(mode, 0);
    S.stage = null;
    S.speed = mode === 'timeattack' ? 122 : 112;
    S.spawnGap = mode === 'timeattack' ? 2.1 : 2.5;
    S.prime = 2;
    S.stat.rows = [{ badge: mode === 'timeattack' ? '⏱' : '∞', name: MODES[mode].label, total: 0, firstTry: 0 }];
    show('play');
    el.hudBadge.textContent = mode === 'timeattack' ? '⏱' : '∞';
    el.hudName.textContent = MODES[mode].label;
    el.hudDots.innerHTML = '';
    el.timerbar.classList.remove('on');
    el.hudTime.classList.add('on');
    el.combo.classList.remove('show');
    clearPlayChrome();
    hideFeed();
    syncWeapons();
    syncHUD();
    nextPoolBlock(1.0);
  }

  /* --------------------------------------------------------------- spawning */
  function laneFree(lane) {
    for (var i = 0; i < S.blocks.length; i++) {
      var b = S.blocks[i];
      if (b.lane === lane && b.z < G.zNear + 460) return false;
    }
    return true;
  }

  function chooseLane() {
    var order = [0, 1, 2].sort(function () { return Math.random() - 0.5; });
    for (var i = 0; i < order.length; i++) {
      if (order[i] === S.lastLane) continue;
      if (laneFree(order[i])) { S.lastLane = order[i]; return order[i]; }
    }
    for (var k = 0; k < 3; k++) if (laneFree(k)) { S.lastLane = k; return k; }
    S.lastLane = (S.lastLane + 1) % 3;
    return S.lastLane;
  }

  var blockSeq = 0;
  function spawnBlock(n, lane) {
    var pair = null;
    if (n && typeof n === 'object') {
      pair = n;
      n = n.kind === 'gcd' ? D.gcd(n.a, n.b) : D.lcm(n.a, n.b);
    }
    var f = D.factorize(n).f;
    var cnt = D.countOf(f);
    var b = {
      id: ++blockSeq, pair: pair, pairTarget: n,
      n: n, f: f, kind: (n === 1 ? 'one' : (cnt === 1 ? 'prime' : 'comp')),
      orig: n, totalFactors: cnt,
      lane: lane, x: laneX(lane), z: 1580 + rnd(0, 50),
      wrong: 0, wrongT: 0, hitT: 0, kx: 0, ph: rnd(0, 6.3), born: 0,
      mergeChain: 0, lastPrime: 0, dying: 0
    };
    S.blocks.push(b);
    S.stat.total++;
    S.stat.rows[rowIdx()].total++;
    if (n === 1) toast('1은 소수가 아니에요 — 쏘지 말고 통과!', 2800);
    return b;
  }

  function rowIdx() { return S.mode === 'campaign' ? S.stageIdx : 0; }
  function laneX(lane) { return (lane - 1) * G.road; }

  function nextPoolBlock(gap) {
    var t = S.mode === 'timeattack' ? Math.min(3, Math.floor(S.elapsed / 15)) : Math.min(3, Math.floor(S.elapsed / 26));
    var cands = D.POOL.filter(function (r) { return r.tier <= Math.max(1, t); });
    var item = pick(cands.length ? cands : D.POOL);
    var n = item.n;
    /* 가끔 1 블록을 섞어 '1은 소수가 아니다'를 계속 상기시킨다 */
    if (Math.random() < 0.09) n = 1;
    spawnBlock(n, chooseLane());
    S.spawnT = gap || S.spawnGap;
  }

  function updateSpawn(dt) {
    if (S.mode === 'campaign') {
      if (!S.queue.length) return;
      S.spawnT -= dt;
      if (S.spawnT <= 0) {
        var n = S.queue.shift();
        spawnBlock(n, chooseLane());
        S.spawned++;
        S.spawnT = S.interval * Math.max(0.72, 1 - S.spawned * 0.012);
        if (S.spawned >= S.limit) S.queueDone = true;
      }
    } else {
      S.spawnT -= dt;
      if (S.spawnT <= 0) nextPoolBlock();
    }
  }

  /* ---------------------------------------------------------------- blocks */
  function blockGeom(b) {
    var s = G.f / Math.max(1, b.z);
    var w = G.blockW * s;
    var bx = b.lane === undefined ? b.x : laneX(b.lane);
    return { x: G.cx + bx * s, gy: G.horizon + G.h * s, w: w, h: w * 1.02, s: s };
  }

  function factorsLeft(b) { return D.countOf(b.f); }

  /* ------------------------------------------------------------- 조준 잠금
     블록을 톡 치면 그 블록만 조준(lock). 앞에 다른 블록이 있어도 잠금 블록을 맞힌다.
     드래그하면 잠금이 풀리고 자유 조준으로 돌아간다. */
  function lockedBlock() {
    if (!S || !S.lockId) return null;
    for (var i = 0; i < S.blocks.length; i++) {
      var b = S.blocks[i];
      if (b.id === S.lockId && b.dying <= 0) return b;
    }
    return null;
  }

  function aimBlock() {
    var lb = lockedBlock();
    if (lb) return lb;
    var best = null;
    for (var i = 0; i < S.blocks.length; i++) {
      var b = S.blocks[i];
      if (b.dying > 0) continue;
      if (Math.abs(laneX(b.lane) - S.turretX) > G.road * 0.66) continue;
      if (!best || b.z < best.z) best = b;
    }
    /* 지금 조준한 레인에 블록이 없으면 가장 가까운 블록을 안내한다 */
    if (!best) {
      for (var j = 0; j < S.blocks.length; j++) {
        var bb = S.blocks[j];
        if (bb.dying > 0) continue;
        if (!best || bb.z < best.z) best = bb;
      }
    }
    return best;
  }

  function blockAtScreen(sx, sy) {
    var best = null;
    for (var i = 0; i < S.blocks.length; i++) {
      var b = S.blocks[i];
      if (b.dying > 0) continue;
      var g = blockGeom(b);
      var cx = g.x + b.kx, cy = g.gy - g.h * 0.5;
      if (Math.abs(sx - cx) < g.w * 0.56 + 6 && Math.abs(sy - cy) < g.h * 0.56 + 6) {
        if (!best || b.z < best.z) best = b;
      }
    }
    return best;
  }

  function setLock(b) {
    if (!b) { S.lockId = 0; return; }
    S.lockId = (S.lockId === b.id) ? 0 : b.id;
    if (S.lockId) hideFeed(); /* 다른 블록을 잠갔으면 직전 피드백은 걷는다 */
  }

  function blockFace(b) {
    var st = S.stage;
    var isExpo = S.mode === 'campaign' && st && st.expo;
    if (b.pair && b.n === b.pairTarget) return b.pair.a + '·' + b.pair.b;
    if (isExpo) {
      if (b.kind === 'one') return '1';
      return D.expo(b.f);
    }
    return disp(b.n);
  }

  function blockReq(b) {
    if (!b.pair) return '';
    return b.pair.kind === 'gcd' ? 'GCD' : 'LCM';
  }

  function updateBlocks(dt) {
    var slow = S.slowT > 0 ? 0.55 : 1;
    for (var i = S.blocks.length - 1; i >= 0; i--) {
      var b = S.blocks[i];
      b.born += dt;
      if (b.wrongT > 0) b.wrongT -= dt;
      if (b.hitT > 0) b.hitT -= dt;
      if (b.punch > 0) b.punch = Math.max(0, b.punch - dt * 6.5);
      if (b.numPop > 0) b.numPop = Math.max(0, b.numPop - dt * 5.5);
      b.kx *= Math.pow(0.001, dt);
      b.ph += dt * 2.2;
      if (b.dying > 0) {
        b.dying -= dt;
        b.z += 140 * dt;
        if (b.dying <= 0) S.blocks.splice(i, 1);
        continue;
      }
      b.z -= S.speed * slow * dt;
      if (b.z <= G.zNear + 6) {
        if (b.kind === 'one') {
          passOne(b);
          S.blocks.splice(i, 1);
        } else {
          leakBlock(b);
          S.blocks.splice(i, 1);
        }
      }
    }
  }

  /* ---------------------------------------------------------------- firing */
  function fireInterval() {
    var base = 0.155;
    if (S.feverOn) base *= 0.66;
    if (S.rapidT > 0) base *= 0.55;
    return base;
  }

  function fire() {
    var p = S.prime;
    var merged = S.mergeReady === p;
    pushBullet(p, merged);
    if (merged) { S.mergeReady = 0; S.chain = 0; SFX.play('shotMerge', { p: p }); }
    else SFX.play('shot', { p: p });
    S.muzzle = 1;
    S.recoil = 1;
    if (S.elapsed < 0.2) SFX.unlock();
  }

  function pushBullet(prime, merged) {
    S.bullets.push({
      x: S.turretX, z: G.zNear + 26, prevZ: G.zNear + 26,
      prime: prime, merged: !!merged, life: 2.2, pierce: S.pierceT > 0 ? 2 : 0,
      dead: false, spin: rnd(0, 6.3), hitZ: 0
    });
    S.stat.shots = (S.stat.shots || 0) + 1;
  }

  function bossSize() {
    var hh = Math.min(H * (G.wide ? 0.44 : 0.38), W * 0.74);
    var spr = (Art && Art.get) ? Art.get().boss : null;
    var ww = hh * (spr && spr.ok ? spr.w / spr.h : 0.941);
    var p = proj(0, 0, bossZ);
    return { h: hh, w: ww, x: p.x, base: p.y + hh * 0.06 };
  }

  function updateBullets(dt) {
    for (var i = S.bullets.length - 1; i >= 0; i--) {
      var bu = S.bullets[i];
      bu.prevZ = bu.z;
      bu.z += 2900 * dt;
      bu.life -= dt;
      bu.spin += dt * 12;
      if (S.phase === 'boss' && S.boss && !S.boss.down) {
        if (bu.prevZ < bossZ && bu.z >= bossZ) {
          var sx = G.cx + bu.x * (G.f / bossZ);
          bossTry(bu.prime, bu.merged, sx);
          bu.dead = true;
          S.muzzle = 0.6;
        }
      } else {
        /* 잠금된 블록이 있으면 그 블록만 본다 — 앞의 블록을 건너뛴다 */
        var lockB = lockedBlock();
        var best = null;
        if (lockB) {
          if (bu.prevZ < lockB.z && bu.z >= lockB.z) {
            var gl0 = blockGeom(lockB);
            if (Math.abs(G.cx + bu.x * gl0.s - (gl0.x + lockB.kx)) < Math.max(24, gl0.w * 0.62)) best = lockB;
          }
        } else {
          /* 가장 가까운(=z가 작은) 블록부터 검사 */
          for (var k = 0; k < S.blocks.length; k++) {
            var b = S.blocks[k];
            if (b.dying > 0) continue;
            if (bu.prevZ < b.z && bu.z >= b.z) {
              var g = blockGeom(b);
              var bx = g.x + b.kx;
              if (Math.abs(G.cx + bu.x * g.s - bx) < Math.max(24, g.w * 0.56)) {
                if (!best || b.z < best.z) best = b;
              }
            }
          }
        }
        if (!best && !lockB) {
          for (var m = 0; m < S.pickups.length; m++) {
            var pk = S.pickups[m];
            if (pk.z < 0 || pk.taken) continue;
            if (bu.prevZ < pk.z && bu.z >= pk.z) {
              var gs = G.f / pk.z;
              if (Math.abs(G.cx + bu.x * gs - (G.cx + pk.x * gs)) < G.blockW * 0.9 * gs) { collectPickup(pk); }
            }
          }
        }
        if (best) {
          hitBlock(best, bu.prime, bu.merged, G.cx + bu.x * (G.f / best.z));
          if (bu.pierce > 0) { bu.pierce--; } else bu.dead = true;
        }
      }
      if (bu.z > 1900 || bu.life <= 0) bu.dead = true;
      if (bu.dead) S.bullets.splice(i, 1);
    }
  }

  /* ------------------------------------------------------------- hit rules */
  function missCodeFor(b, prime) {
    if (b.kind === 'one') return 'one-not-prime';
    var st = S.stage;
    var f = b.f || {};
    var keys = Object.keys(f);
    var only2 = keys.length === 1 && f[2];
    if (st && st.expo && only2 && prime === 3) return 'exp-confuse';
    if (only2 && prime !== 2) return 'two-even-prime';
    return 'not-divisor';
  }

  function hitBlock(b, prime, merged, sx) {
    if (b.dying > 0) return;
    var g = blockGeom(b);
    var cx = g.x + b.kx, cy = g.gy - g.h * 0.52;
    var have = b.f[prime] || 0;
    if (have <= 0) {
      deflect(b, prime, cx, cy);
      return;
    }
    /* 정답을 맞힌 뒤에만 직전 오답을 지운다 — 오답 판정(deflect)보다 먼저 지우면
       '같은 소수 2연속 오답 = 첫 시도 실패'가 영원히 성립하지 않는다. */
    b.lastWrong = 0;
    /* 다음 블록으로 넘어갔으면 직전 오답 카드는 걷는다.
       카드가 설명한 바로 그 블록을 계속 작업하는 중이면 읽을 시간을 지킨다. */
    if (feedBlockId && feedBlockId !== b.id) hideFeed();
    var take = merged ? Math.min(2, have) : 1;
    b.f[prime] -= take;
    if (!b.f[prime]) delete b.f[prime];
    b.n = D.product(b.f);
    b.hitT = 0.16;
    b.punch = 1;
    b.numPop = 1;
    S.zoom = Math.max(S.zoom, 0.0035);
    b.lastPrime = prime;

    S.score += Math.round((12 * take) * mult());
    addCombo(1);
    SFX.play(merged ? 'merge' : 'hit', { p: prime });
    SFX.play('divide');

    /* 갈라져 나가는 소인수 타일 + 파편 */
    for (var i = 0; i < take; i++) {
      S.ghosts.push({
        x: cx + rnd(-g.w * 0.18, g.w * 0.18), y: cy - g.h * 0.48,
        vx: (Math.random() < 0.5 ? -1 : 1) * rnd(50, 120),
        vy: rnd(-180, -110), life: 0.62, max: 0.62,
        text: '÷' + prime, size: Math.max(11, g.w * 0.19), col: primeColor(prime)
      });
      burst(cx, cy, 9, primeColor(prime), 1);
    }
    ring(cx, cy, primeColor(prime), g.w * (merged ? 1.25 : 0.8));
    if (merged) {
      ring(cx, cy, '#ffd166', g.w * 1.5);
      burst(cx, cy, 14, '#ffe9a8', 1.3);
      shake(3);
    }
    /* 숫자를 가리던 원형 플래시는 제거 — 확장 링과 파편으로만 타격을 보여 준다 */

    if (b.n === 1) {
      breakBlock(b);
      return;
    }

    /* 같은 소수 2연속 적중 → 2² 묶음 탄 장전 */
    if (merged) {
      float(cx, cy + Math.max(26, g.h * 0.66), prime + '² 로 두 번!', '#c48d00', Math.max(13, g.w * 0.2), 'mg' + b.id);
      S.chain = 0;
    } else if (S.chainPrime === prime && S.chain >= 1) {
      S.chain = 0; S.chainPrime = 0;
      S.mergeReady = prime;
      SFX.play('merge');
      float(cx, cy + Math.max(26, g.h * 0.66), prime + '×' + prime + ' = ' + prime + '²', '#c48d00', Math.max(12, g.w * 0.19), 'mg' + b.id);
      comboPop(prime + '² 장전!');
    } else {
      S.chain = 1; S.chainPrime = prime;
    }
    float(cx, cy - g.h * 0.16, disp(b.n), '#22314a', Math.max(11, g.w * 0.18), 'q' + b.id);
    syncMergeUI();
  }

  function deflect(b, prime, cx, cy) {
    var g = blockGeom(b);
    b.wrong++;
    /* 한 발 스친 탄은 '첫 시도 실패'로 치지 않는다 — 같은 소수를 계속 쓰면 실패 */
    if (b.kind === 'one') b.missed = true;
    else if (b.lastWrong === prime) b.missed = true;
    b.lastWrong = prime;
    b.wrongT = 0.42;
    b.kx = (Math.random() < 0.5 ? -1 : 1) * 7;
    var code = missCodeFor(b, prime);
    b.counted = b.counted || {};
    var fresh = !b.counted[code];
    if (fresh) {
      b.counted[code] = true;
      S.stat.misses[code] = (S.stat.misses[code] || 0) + 1;
    }
    S.combo = 0; if (S.feverOn) endFever();
    S.chain = 0; S.chainPrime = 0;
    var now = performance.now();
    if (!S.defT || now - S.defT > 260) { S.defT = now; SFX.play('deflect'); }
    shake(4);
    ring(cx, cy, '#b9c9da', 44);
    float(cx, cy - Math.max(26, g.h * 0.68), '×' + prime + ' ✕', '#b3304a', Math.max(11, g.w * 0.17), 'def' + b.id);
    if (fresh) showFeed(code, b, prime, false, true);
    S.fireT = Math.max(S.fireT, 0.34);
    syncHUD();
  }

  function breakBlock(b) {
    var g = blockGeom(b);
    S.floats = S.floats.filter(function (f) { return f.tag !== 'mg' + b.id && f.tag !== 'q' + b.id; });
    var cx = g.x + b.kx, cy = g.gy - g.h * 0.52;
    var pts = 70 + factorsTotal(b) * 14;
    S.score += Math.round(pts * mult());
    S.broken++;
    if (!b.missed) {
      S.stat.firstTry++;
      S.stat.rows[rowIdx()].firstTry++;
    }
    b.dying = 0.26;
    b.n = 1;
    SFX.play('break');
    if (navigator.vibrate) { try { navigator.vibrate(14); } catch (e) {} }
    shake(5);
    S.zoom = Math.max(S.zoom, 0.011);
    S.hitstop = 0.045;
    for (var i = 0; i < 16; i++) {
      S.shards.push({
        x: cx + rnd(-g.w * 0.4, g.w * 0.4), y: cy + rnd(-g.h * 0.4, g.h * 0.4),
        vx: rnd(-220, 220), vy: rnd(-260, 40), rot: rnd(0, 6.3), vr: rnd(-9, 9),
        size: rnd(g.w * 0.06, g.w * 0.16), life: rnd(0.4, 0.9), max: 0.9,
        col: pick(['#ffd166', '#a8e6ff', '#ffb3c8', '#fff8e1', '#c8b3ff'])
      });
    }
    burst(cx, cy, 22, '#ffe9a8', 1.2);
    ring(cx, cy, '#ffc53d', g.w * 1.25);
    float(cx, cy - Math.max(22, g.h * 0.3), '완전 분해!', '#c48d00', Math.max(13, g.w * 0.2));
    float(cx, cy + Math.max(18, g.h * 0.5), '+' + Math.round(pts * mult()), '#22314a', 13);
    if (S.combo >= 3) comboPop('COMBO ×' + S.combo);
    if (S.mode === 'campaign' && !S.queue.length && S.blocks.filter(function (x) { return x.dying <= 0; }).length === 0 && S.spawned >= S.limit) {
      /* 마지막 블록이면 잠시 뒤 보스 */
    }
  }

  function factorsTotal(b) {
    /* 깨질 당시에는 f 가 비어 있으므로 원래 개수를 따로 센다 */
    return b.totalFactors || 3;
  }

  function passOne(b) {
    S.score += 40;
    if (!b.missed) {
      S.stat.firstTry++;
      S.stat.rows[rowIdx()].firstTry++;
    }
    SFX.play('pass1');
    var g = blockGeom(b);
    float(g.x, g.gy - g.h * 0.6, '+40 · 1은 소수가 아니에요', '#1f8a72', 12);
    ring(g.x, g.gy - g.h * 0.4, '#7fd8b0', 60);
    syncHUD();
  }

  function leakBlock(b) {
    S.combo = 0; if (S.feverOn) endFever();
    S.chain = 0; S.chainPrime = 0;
    if (S.shield) {
      S.shield = false;
      S.score += 30;
      SFX.play('shield');
      toast('실드가 블록을 막았어요');
      syncHUD();
      return;
    }
    S.stat.misses['left-composite'] = (S.stat.misses['left-composite'] || 0) + 1;
    /* 하트는 캠페인·무한 모드의 판정 — 60초 타임어택은 타이머로만 끝난다(아케이드 공통 규약) */
    var lossy = S.mode !== 'timeattack';
    if (lossy) S.hearts--;
    S.hurtT = 0.6;
    S.shake = 10;
    S.flash = { col: 'rgba(255,90,110,', a: 0.3 };
    SFX.play('leak');
    if (lossy) popHearts();
    if (navigator.vibrate) { try { navigator.vibrate([28, 40, 28]); } catch (e) {} }
    showFeed('left-composite', b, 0, true);
    syncHUD();
    if (lossy && S.hearts <= 0) {
      S.hearts = 0;
      endRun(S.mode);
    }
  }

  /* --------------------------------------------------------------- pickups */
  var ITEMS = {
    rapid: { label: '연사', col: '#ffb300', icon: 'bolt' },
    pierce: { label: '관통', col: '#8f6fe8', icon: 'arrow' },
    slow: { label: '감속', col: '#4dabf7', icon: 'snow' },
    shield: { label: '실드', col: '#33d1bb', icon: 'shield' }
  };

  function updateItems(dt) {
    if (S.phase !== 'round') return;
    S.itemT -= dt;
    if (S.itemT <= 0) {
      S.itemT = rnd(15, 22);
      var kinds = ['rapid', 'pierce', 'slow', 'shield'];
      var kind = pick(kinds.filter(function (k) { return k !== S.lastItem; }));
      S.lastItem = kind;
      S.pickups.push({ kind: kind, lane: chooseLane(), x: 0, z: 1620, ph: rnd(0, 6.3), taken: false, spin: rnd(0, 6.3) });
      if (S.pickups.length && S.pickups[S.pickups.length - 1]) S.pickups[S.pickups.length - 1].x = laneX(S.pickups[S.pickups.length - 1].lane);
      toast('수정 아이템이 내려옵니다 — 아무 소수 탄이나 맞히세요', 2400);
    }
  }

  function updatePickups(dt) {
    for (var i = S.pickups.length - 1; i >= 0; i--) {
      var p = S.pickups[i];
      if (p.taken) { S.pickups.splice(i, 1); continue; }
      p.z -= S.speed * dt * 0.9;
      p.ph += dt * 3;
      p.spin += dt * 2;
      if (p.z < G.zNear + 30) S.pickups.splice(i, 1);
    }
  }

  function collectPickup(p) {
    p.taken = true;
    var meta = ITEMS[p.kind];
    SFX.play('item');
    if (p.kind === 'rapid') { S.rapidT = 8; toast('연사! 8초간 사격 2배'); }
    if (p.kind === 'pierce') { S.pierceT = 8; toast('관통! 8초간 탄이 블록을 꿰뚫어요'); }
    if (p.kind === 'slow') { S.slowT = 8; toast('감속! 8초간 블록이 느려져요'); }
    if (p.kind === 'shield') { S.shield = true; SFX.play('shield'); toast('실드! 블록 1개를 막아 줘요'); }
    var g = proj(p.x, G.blockW * 0.5, p.z);
    ring(g.x, g.y, meta.col, 70);
    float(g.x, g.y, meta.label + ' 획득', meta.col, 15);
    syncFxChips();
  }

  /* ------------------------------------------------------------------ boss */
  var bossZ = 920;

  function startBoss() {
    if (S.mode !== 'campaign') return;
    var floors = D.bossFloors(S.stage);
    S.phase = 'boss';
    S.boss = {
      floors: floors, idx: -1, hp: floors.length, maxHp: floors.length,
      cur: null, slots: [], filled: [], wrong: 0, appear: 0, down: false,
      shatter: 0, hitT: 0, t: 0, total: 0, x: 0
    };
    S.blocks.forEach(function (b) { b.dying = 0.15; });
    S.pickups.length = 0;
    S.lockId = 0;
    S.turretTX = 0; S.turretX = 0;
    S.combo = 0; S.comboT = 0;
    el.timerbar.classList.add('on');
    el.feverBadge.classList.remove('on');
    SFX.play('bossWarn');
    hideFeed();
    toast('보스 등장 — 가슴판의 소인수 자리를 채우세요', 2600);
    nextBossFloor();
  }

  function nextBossFloor() {
    var b = S.boss;
    b.idx++;
    if (b.idx >= b.floors.length) { bossDown(); return; }
    var cur = b.floors[b.idx];
    hideFeed(); /* 층이 바뀌면 저층 피드백은 걷는다 */
    b.cur = cur;
    b.slots = cur.slots.slice();
    b.filled = [];
    b.wrong = 0;
    b.counted = {};
    b.wrongT = 0;
    b.t = cur.kind === 'factor' ? 16 : 18;
    b.total = b.t;
    b.hitT = 0;
    S.stat.total++;
    S.stat.rows[rowIdx()].total++;
    el.timerbar.classList.add('on');
    updateTimerUI();
    syncHUD();
  }

  function bossPrompt() {
    var b = S && S.boss;
    if (!b || !b.cur) return '';
    var c = b.cur;
    if (c.kind === 'factor') {
      return '<span class="pl">보스 · ' + c.target + '을 1로</span><span class="sep">·</span><span class="pm">남은 소인수 <b class="big">' + b.slots.length + '</b>개</span>';
    }
    return '<span class="pl">' + (c.kind === 'gcd' ? '최대공약수' : '최소공배수') + '</span><span class="sep">·</span><span class="pm"><b class="big">' + c.a + ' · ' + c.b + '</b> → 소인수 <b class="big">' + b.slots.length + '</b>개</span>';
  }

  function bossTry(prime, merged, sx) {
    var b = S.boss;
    if (!b || !b.cur || b.down || S.phase !== 'boss') return;
    var c = b.cur;
    var idx = b.slots.indexOf(prime);
    if (idx < 0) {
      b.wrong++;
      var code = bossMissCode(c, prime);
      b.counted = b.counted || {};
      var fresh = !b.counted[code];
      if (fresh) {
        b.counted[code] = true;
        S.stat.misses[code] = (S.stat.misses[code] || 0) + 1;
      }
      S.combo = 0; if (S.feverOn) endFever();
      S.chain = 0; S.chainPrime = 0;
      b.wrongT = 0.35;
      var now = performance.now();
      if (!S.defT || now - S.defT > 260) { S.defT = now; SFX.play('deflect'); }
      shake(3);
      var bsx = bossSize();
      var bpw = Math.min(G.wide ? W * 0.27 : W * 0.68, bsx.w * 0.88, 340);
      var bph = Math.min(bsx.h * 0.31, 116);
      float(bsx.x, bsx.base - bsx.h * 0.42 + bph / 2 + Math.max(20, W * 0.055),
        '×' + prime + ' ✕', '#b3304a', Math.max(12, W * 0.032), 'bw' + b.idx + '_' + prime);
      if (fresh) showBossFeed(code, c, prime);
      syncHUD();
      return;
    }
    var take = merged ? Math.min(2, b.slots.filter(function (p) { return p === prime; }).length) : 1;
    for (var i = 0; i < take; i++) {
      var j = b.slots.indexOf(prime);
      if (j < 0) break;
      b.slots.splice(j, 1);
      b.filled.push(prime);
    }
    b.hitT = 0.2;
    SFX.play('bossHit');
    SFX.play('hit', { p: prime });
    S.score += Math.round(40 * take * mult());
    addCombo(1);
    var pt = proj(0, G.blockW * 1.2, bossZ);
    ring(sx, pt.y - 10, primeColor(prime), 70);
    burst(sx, pt.y - 10, 12, primeColor(prime), 1);
    float(sx, pt.y - 40, '×' + prime, primeColor(prime), 18);
    if (merged) { S.mergeReady = 0; S.chain = 0; }
    if (!b.slots.length) {
      floorClear();
    } else {
      b.t = Math.min(b.total, b.t + 3);
    }
    syncHUD();
  }

  function bossMissCode(c, prime) {
    if (c.kind === 'gcd') {
      var fa = D.factorize(c.a).f, fb = D.factorize(c.b).f;
      if ((fa[prime] || 0) > 0 || (fb[prime] || 0) > 0) {
        var inTarget = c.slots.indexOf(prime) >= 0;
        return inTarget ? 'gcd-duplicate' : 'gcd-extra';
      }
      return 'gcd-extra';
    }
    if (c.kind === 'lcm') return 'lcm-extra';
    if (c.kind === 'factor') {
      var only2 = Object.keys(D.factorize(c.target).f).length === 1 && D.factorize(c.target).f[2];
      if (only2 && prime !== 2) return 'two-even-prime';
      return 'not-divisor';
    }
    return 'not-divisor';
  }

  function floorClear() {
    var b = S.boss;
    b.hp--;
    b.shatter = 0.5;
    hideFeed(); /* 층을 깼으면 그 층의 오답 카드는 즉시 걷는다 */
    S.score += 420;
    if (b.wrong === 0) {
      S.stat.firstTry++;
      S.stat.rows[rowIdx()].firstTry++;
    }
    SFX.play('bossFloor');
    shake(8);
    S.hitstop = 0.06;
    var pt = proj(0, G.blockW * 1.1, bossZ);
    burst(pt.x, pt.y - 20, 40, '#ffd166', 1.6);
    ring(pt.x, pt.y - 20, '#ffc53d', 180);
    float(pt.x, pt.y - 90, '실드 파괴!', '#c48d00', 20);
    S.phase = 'bossWait';
    S.bossWaitT = 1.15;
    syncHUD();
  }

  function bossTimeout() {
    var b = S.boss;
    if (!b || !b.cur) return;
    var c = b.cur;
    var code = c.kind === 'lcm' ? 'lcm-missing' : (c.kind === 'gcd' ? 'gcd-extra' : 'left-composite');
    S.stat.misses[code] = (S.stat.misses[code] || 0) + 1;
    if (S.shield) {
      S.shield = false;
      toast('실드가 보스의 반격을 막았어요');
    } else {
      S.hearts--;
      S.shake = 10;
      S.hurtT = 0.6;
      S.flash = { col: 'rgba(255,90,110,', a: 0.3 };
      SFX.play('leak');
      popHearts();
    }
    showBossFeed(code, c, 0);
    b.t = b.total;
    syncHUD();
    if (S.hearts <= 0) { S.hearts = 0; endRun(S.mode); }
  }

  function bossDown() {
    var b = S.boss;
    b.down = true;
    b.hp = 0;
    SFX.play('bossBreak');
    shake(14);
    var pt = proj(0, G.blockW * 1.2, bossZ);
    for (var i = 0; i < 40; i++) {
      S.shards.push({
        x: pt.x + rnd(-70, 70), y: pt.y + rnd(-90, 40), vx: rnd(-300, 300), vy: rnd(-380, -40),
        rot: rnd(0, 6.3), vr: rnd(-10, 10), size: rnd(5, 14), life: rnd(0.5, 1.2), max: 1.2,
        col: pick(['#c8b3ff', '#a8e6ff', '#ffd166', '#ffb3c8'])
      });
    }
    ring(pt.x, pt.y, '#ffffff', 260);
    el.timerbar.classList.remove('on');
    S.phase = 'bossDown';
    S.flowT = 1.4;
    hideFeed();
  }

  function updateBoss(dt) {
    var b = S.boss;
    if (!b) return;
    b.appear = Math.min(1, b.appear + dt * 2.2);
    if (b.shatter > 0) b.shatter -= dt;
    if (b.hitT > 0) b.hitT -= dt;
    if (b.wrongT > 0) b.wrongT -= dt;
    if (S.phase === 'boss') {
      if (b.cur) {
        b.t -= dt;
        if (b.t <= 0) { b.t = 0; bossTimeout(); }
        updateTimerUI();
      }
    }
    if (S.phase === 'bossWait') {
      S.bossWaitT -= dt;
      if (S.bossWaitT <= 0) { S.phase = 'boss'; nextBossFloor(); }
    }
    if (S.phase === 'bossDown') {
      S.flowT -= dt;
      if (S.flowT <= 0) { S.boss = null; stageClear(); }
    }
  }

  function updateTimerUI() {
    if (!el.timerbar.classList.contains('on') || !S.boss || !S.boss.cur) return;
    var r = clamp(S.boss.t / S.boss.total, 0, 1);
    el.timerfill.style.transform = 'scaleX(' + r + ')';
    el.timerfill.classList.toggle('low', r < 0.34);
  }

  /* ------------------------------------------------------------------ combo */
  function mult() {
    var m = 1 + Math.min(1, S.combo * 0.08);
    if (S.feverOn) m *= 2;
    return m;
  }

  /* 콤보는 2.3초 안에 다음 적중이 이어져야 유지된다. 5연속이면 피버(×2) burst. */
  var COMBO_MS = 2.3;
  function addCombo(n) {
    S.combo += n;
    S.comboT = COMBO_MS;
    S.maxCombo = Math.max(S.maxCombo, S.combo);
    if (S.combo >= 5 && !S.feverOn && S.feverCd <= 0) startFever();
    SFX.play('combo', { n: Math.min(6, S.combo) });
    syncHUD();
  }

  function startFever() {
    S.feverOn = true;
    S.feverT = 5.5;
    S.comboT = COMBO_MS;
    el.feverBadge.classList.add('on');
    document.body.classList.add('fever');
    SFX.play('fever');
    comboPop('FEVER ×2!');
  }

  function endFever() {
    S.feverOn = false;
    S.feverT = 0;
    S.combo = 0;
    S.comboT = 0;
    S.feverCd = 1.4;
    el.feverBadge.classList.remove('on');
    document.body.classList.remove('fever');
  }

  /* ------------------------------------------------------------------- fx */
  function primeColor(p) {
    return p === 2 ? '#4dabf7' : p === 3 ? '#3cbb78' : p === 5 ? '#9a7bf0' : p === 7 ? '#e0a300' : '#e2576f';
  }
  function shake(m) { S.shake = Math.max(S.shake, m); }
  /* 하트를 잃을 때 HUD 하트가 한 번 튀어 오른다 */
  function popHearts() {
    if (!el.hearts) return;
    el.hearts.classList.remove('pop');
    void el.hearts.offsetWidth;
    el.hearts.classList.add('pop');
  }
  function float(x, y, text, col, size, tag) {
    if (x < 64) x = 64;
    if (x > W - 64) x = W - 64;
    if (tag) {
      for (var i = S.floats.length - 1; i >= 0; i--) {
        if (S.floats[i].tag === tag) {
          var f = S.floats[i];
          f.text = text; f.x = x; f.y = y; f.life = f.max;
          return;
        }
      }
    }
    var isQ = (tag || '').indexOf('q') === 0;
    S.floats.push({ x: x, y: y, text: text, col: col || '#22314a', size: size || 16, life: isQ ? 0.7 : 1.0, max: isQ ? 0.7 : 1.0, vy: isQ ? -120 : -46, tag: tag || '' });
  }
  function burst(x, y, n, col, spread) {
    spread = spread || 0.7;
    n = Math.min(n, 44);
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = rnd(40, 230) * spread;
      S.sparks.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 50, life: rnd(0.25, 0.7), max: 0.7, size: rnd(1.4, 3.6), col: col });
    }
  }
  function ring(x, y, col, r) {
    S.rings.push({ x: x, y: y, r: 4, max: r || 60, life: 0.42, maxLife: 0.42, col: col || '#fff' });
  }
  function toast(msg, ms) {
    if (el.feed.classList.contains('on')) return; /* 피드백 카드와 겹치지 않게 */
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(el.toast._t);
    el.toast._t = setTimeout(function () { el.toast.classList.remove('show'); el.toast.textContent = ''; }, ms || 2200);
  }
  function comboPop(text) {
    el.combo.textContent = text;
    el.combo.classList.remove('show');
    void el.combo.offsetWidth;
    el.combo.classList.add('show');
  }

  function updateFx(dt) {
    for (var i = S.sparks.length - 1; i >= 0; i--) {
      var s = S.sparks[i];
      s.x += (s.vx || 0) * dt; s.y += (s.vy || 0) * dt;
      if (s.vy !== undefined) s.vy += 620 * dt;
      s.life -= dt;
      if (s.life <= 0) S.sparks.splice(i, 1);
    }
    for (var j = S.shards.length - 1; j >= 0; j--) {
      var sh = S.shards[j];
      sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.vy += 980 * dt;
      sh.rot += sh.vr * dt;
      sh.life -= dt;
      if (sh.life <= 0) S.shards.splice(j, 1);
    }
    for (var k = S.rings.length - 1; k >= 0; k--) {
      var r = S.rings[k];
      r.life -= dt;
      r.r = lerp(r.r, r.max, dt * 9);
      if (r.life <= 0) S.rings.splice(k, 1);
    }
    for (var m = S.floats.length - 1; m >= 0; m--) {
      var f = S.floats[m];
      f.y += f.vy * dt; f.vy *= Math.pow(0.1, dt);
      f.life -= dt;
      if (f.life <= 0) S.floats.splice(m, 1);
    }
    for (var n = S.ghosts.length - 1; n >= 0; n--) {
      var gh = S.ghosts[n];
      gh.x += gh.vx * dt; gh.y += gh.vy * dt; gh.vy += 640 * dt;
      gh.life -= dt;
      if (gh.life <= 0) S.ghosts.splice(n, 1);
    }
  }

  /* ---------------------------------------------------------------- update */
  function update(dt) {
    if (!S || S.mode === null) return;
    if (S.done) { updateFx(dt); return; }
    if (S.hitstop > 0) { S.hitstop = Math.max(0, S.hitstop - dt); }
    var d = S.hitstop > 0 ? 0 : dt;
    S.elapsed += dt;
    if (S.rapidT > 0) S.rapidT = Math.max(0, S.rapidT - dt);
    if (S.pierceT > 0) S.pierceT = Math.max(0, S.pierceT - dt);
    if (S.slowT > 0) S.slowT = Math.max(0, S.slowT - dt);
    if (S.hurtT > 0) S.hurtT -= dt;
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 42);
    if (S.muzzle > 0) S.muzzle = Math.max(0, S.muzzle - dt * 7);
    if (S.recoil > 0) S.recoil = Math.max(0, S.recoil - dt * 9);
    if (S.zoom > 0) S.zoom = Math.max(0, S.zoom - dt * 0.075);
    if (S.comboT > 0) {
      S.comboT -= dt;
      if (S.comboT <= 0) { S.comboT = 0; if (!S.feverOn) S.combo = 0; }
    }
    if (S.feverCd > 0) S.feverCd = Math.max(0, S.feverCd - dt);

    if (S.feverOn) {
      S.feverT -= dt;
      if (S.feverT <= 0) endFever();
    }
    if (S.mode === 'timeattack') {
      S.taLeft -= dt;
      if (S.taLeft <= 0) { S.taLeft = 0; return endRun('timeattack'); }
      S.spawnGap = Math.max(1.35, 2.1 - S.elapsed * 0.012);
    } else if (S.mode === 'endless') {
      S.speed = 112 * (1 + Math.min(0.7, S.elapsed * 0.012));
      S.spawnGap = Math.max(1.4, 2.5 - S.elapsed * 0.012);
    }

    /* 조준 이동 */
    var dir = 0;
    if (keys.left) dir -= 1;
    if (keys.right) dir += 1;
    if (dir) {
      /* 키 이동은 조준 목표(turretTX)도 함께 옮긴다 — 다음 lerp가 되돌리지 않게 */
      S.turretTX = clampX(S.turretTX + dir * G.road * 2.6 * dt);
      S.turretX = clampX(S.turretX + dir * G.road * 2.6 * dt);
    } else {
      S.turretX = lerp(S.turretX, S.turretTX, Math.min(1, dt * 22));
    }
    S.turretX = clampX(S.turretX);

    updateFx(dt);
    updateSpawn(d);
    updateBlocks(d);
    updateItems(dt);
    updatePickups(d);

    if (S.phase === 'round' || S.phase === 'boss') {
      S.fireT -= dt;
      if (S.fireT <= 0) { S.fireT = fireInterval(); fire(); }
    }
    updateBullets(d);
    updateBoss(dt);

    if (S.phase === 'round' && S.spawned >= S.limit && !S.queue.length &&
        S.blocks.filter(function (b) { return b.dying <= 0; }).length === 0) {
      S.roundEndT = (S.roundEndT || 0) + dt;
      if (S.roundEndT > 0.85) {
        if (S.mode === 'campaign') { startBoss(); }
      }
    }

    syncHUDThrottled(dt);
  }

  function turretHalfW() {
    var spr = (Art && Art.get) ? Art.get().turret : null;
    var ar = (spr && spr.ok && spr.h) ? spr.w / spr.h : 0.886;
    return G.turretH * ar / 2;
  }
  function clampX(x) {
    var lim = Math.min(G.road * 1.34, W / 2 - turretHalfW() - 10);
    lim = Math.max(G.road * 0.9, lim);
    return clamp(x, -lim, lim);
  }

  /* ---------------------------------------------------------------- drawing */
  function drawPlay(t) {
    if (!ctx) return;
    ctx.save();
    if (S && S.shake > 0) ctx.translate(rnd(-1, 1) * S.shake * 0.5, rnd(-1, 1) * S.shake * 0.5);
    if (S && S.zoom > 0.0005) {
      var z = 1 + S.zoom;
      ctx.translate(G.cx, H * 0.6); ctx.scale(z, z); ctx.translate(-G.cx, -H * 0.6);
    }
    drawBackground(t);
    drawField(t);
    drawBlockShadows();
    drawPickups(t);
    drawBlocks(t);
    drawReticles(t);
    drawBoss(t);
    drawBullets();
    drawTurret(t);
    drawFxLayer();
    ctx.restore();
    drawFlash();
  }

  function drawBackground(t) {
    if (G.img) {
      var f = G.bgFit;
      ctx.drawImage(G.img, f.dx, f.dy, f.dw, f.dh);
      /* 플레이 무대를 읽기 쉽게 — 아래쪽을 부드러운 크림으로 덮는다 */
      var g = ctx.createLinearGradient(0, G.horizon * 0.8, 0, H);
      g.addColorStop(0, 'rgba(255,252,240,0)');
      g.addColorStop(0.35, 'rgba(255,250,235,0.20)');
      g.addColorStop(1, 'rgba(255,247,228,0.42)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    } else {
      var sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#bfe9ff'); sky.addColorStop(0.4, '#e8f8ff');
      sky.addColorStop(0.62, '#fff6df'); sky.addColorStop(1, '#ffeccb');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    }

    /* 반짝이는 수정 가루 */
    for (var i = 0; i < motes.length; i++) {
      var m = motes[i];
      var a = m.a * (0.55 + 0.45 * Math.sin(t * m.sp + m.p));
      ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 6.2832); ctx.fill();
    }

    /* 동굴 입구의 빛무리 */
    var pg = ctx.createRadialGradient(G.cx, G.horizon, 6, G.cx, G.horizon, Math.max(70, W * 0.18));
    pg.addColorStop(0, 'rgba(190,255,250,0.55)');
    pg.addColorStop(0.5, 'rgba(170,230,255,0.18)');
    pg.addColorStop(1, 'rgba(170,230,255,0)');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.arc(G.cx, G.horizon, Math.max(70, W * 0.18), 0, 6.2832); ctx.fill();
  }

  function drawField(t) {
    /* 3레인 빛길 — 원근 사다리꼴 */
    var bands = [
      { z1: 1750, z2: 900 }, { z1: 900, z2: 560 }, { z1: 560, z2: 430 }
    ];
    var laneHalf = G.road * 0.5;
    for (var i = 0; i < 3; i++) {
      var x = laneX(i);
      for (var k = 0; k < bands.length; k++) {
        var bd = bands[k];
        var p1 = proj(x - laneHalf, 0, bd.z1), p2 = proj(x + laneHalf, 0, bd.z1);
        var p3 = proj(x + laneHalf, 0, bd.z2), p4 = proj(x - laneHalf, 0, bd.z2);
        var a = 0.10 * (1 - (bd.z1 - 430) / 1500);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y);
        ctx.closePath();
        var grd = ctx.createLinearGradient(0, p1.y, 0, p4.y);
        grd.addColorStop(0, 'rgba(255,255,255,0)');
        grd.addColorStop(1, 'rgba(255,255,255,' + Math.max(0.05, a).toFixed(3) + ')');
        ctx.fillStyle = grd; ctx.fill();
      }
    }
    /* 레인 경계 결정선 — 안쪽 두 줄만 또렷하게, 바깥 두 줄은 옅게 */
    [-laneHalf * 3, -laneHalf, laneHalf, laneHalf * 3].forEach(function (edge, k) {
      var outer = (k === 0 || k === 3);
      var a1 = proj(edge, 0, 1750), a2 = proj(edge, 0, 430);
      var lg = ctx.createLinearGradient(0, a1.y, 0, a2.y);
      lg.addColorStop(0, 'rgba(160,240,255,0)');
      lg.addColorStop(0.6, outer ? 'rgba(150,235,255,0.10)' : 'rgba(150,235,255,0.22)');
      lg.addColorStop(1, outer ? 'rgba(255,255,255,0.26)' : 'rgba(255,255,255,0.55)');
      ctx.strokeStyle = lg; ctx.lineWidth = Math.max(1, W * (outer ? 0.003 : 0.004));
      ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(a2.x, a2.y); ctx.stroke();
    });

    /* 길이 살아 있음을 보여 주는 물결 화살표 — 바닥에 붙는 얇은 갈매기 */
    var scroll = (t * 0.5) % 1;
    for (var n = 0; n < 7; n++) {
      var zz = 1700 - ((n + scroll) / 7) * 1180;
      if (zz < 520) continue;
      var al = 0.16 * (1 - (zz - 440) / 1400) + 0.045;
      for (var l = 0; l < 3; l++) {
        var lx = laneX(l);
        var sc = G.f / zz;
        var q1 = proj(lx - G.road * 0.22, 0, zz), q2 = proj(lx + G.road * 0.22, 0, zz), q3 = proj(lx, 0, zz - 54);
        ctx.strokeStyle = 'rgba(38,130,180,' + al.toFixed(3) + ')';
        ctx.lineWidth = Math.max(1, W * 0.0035);
        ctx.beginPath(); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q3.x, q3.y); ctx.lineTo(q2.x, q2.y); ctx.stroke();
      }
    }

    /* 방어선(발사대 앞) 바닥 띠 */
    var gl = proj(-G.road * 1.45, 0, G.zNear + 10), gr = proj(G.road * 1.45, 0, G.zNear + 10);
    var lg2 = ctx.createLinearGradient(0, gl.y - 30, 0, gl.y + 8);
    lg2.addColorStop(0, 'rgba(255,255,255,0)');
    lg2.addColorStop(0.6, 'rgba(255,255,255,0.5)');
    lg2.addColorStop(1, 'rgba(255,245,220,0.9)');
    ctx.fillStyle = lg2;
    ctx.fillRect(0, gl.y - 34, W, 42);
  }

  function drawBlockShadows() {
    var list = S.blocks.slice().sort(function (a, b) { return b.z - a.z; });
    for (var i = 0; i < list.length; i++) {
      var b = list[i];
      if (b.dying > 0) continue;
      var g = blockGeom(b);
      ctx.save();
      ctx.globalAlpha = 0.20 * g.s + 0.06;
      ctx.fillStyle = '#1d3a52';
      ctx.beginPath();
      ctx.ellipse(g.x + b.kx, g.gy + 2, g.w * 0.52, g.w * 0.14, 0, 0, 6.2832);
      ctx.fill();
      ctx.restore();
    }
  }

  function blockPalette(b) {
    var c = factorsLeft(b);
    if (b.kind === 'one') return ['#f2f6fb', '#dfe8f2', '#b7c8d8', '#7d8da6'];
    if (b.kind === 'prime') return ['#fff8e1', '#ffeab3', '#f0c060', '#8a6100'];
    if (c >= 5) return ['#fff1f5', '#ffd9e3', '#ff9db5', '#b3304a'];
    if (c === 4) return ['#fff9ea', '#ffeec2', '#ffc46b', '#a97500'];
    if (c === 3) return ['#f7f2ff', '#e6dcff', '#b9a0f5', '#6b45c4'];
    return ['#eef7ff', '#d9edff', '#78bff5', '#1a6fae'];
  }

  function drawReticles(t) {
    var b = lockedBlock();
    if (!b) return;
    var g = blockGeom(b);
    var cx = g.x + b.kx, cy = g.gy - g.h * 0.5, w = g.w, h = g.h;
    var pad = Math.max(4, w * 0.07), len = w * 0.22;
    var pulse = 1 + 0.045 * Math.sin(t * 9);
    var x0 = cx - (w / 2 + pad) * pulse, x1 = cx + (w / 2 + pad) * pulse;
    var y0 = cy - (h / 2 + pad) * pulse, y1 = cy + (h / 2 + pad) * pulse;
    ctx.save();
    ctx.strokeStyle = '#2f9fe0';
    ctx.lineWidth = Math.max(2.4, w * 0.045);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0 + len); ctx.lineTo(x0, y0); ctx.lineTo(x0 + len, y0);
    ctx.moveTo(x1 - len, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + len);
    ctx.moveTo(x0, y1 - len); ctx.lineTo(x0, y1); ctx.lineTo(x0 + len, y1);
    ctx.moveTo(x1 - len, y1); ctx.lineTo(x1, y1); ctx.lineTo(x1, y1 - len);
    ctx.stroke();
    /* 위쪽 화살표 — "이 블록만 조준" */
    ctx.strokeStyle = '#1a6fae';
    ctx.beginPath();
    ctx.moveTo(cx - len * 0.48, y0 - len * 0.6); ctx.lineTo(cx, y0 - 3); ctx.lineTo(cx + len * 0.48, y0 - len * 0.6);
    ctx.stroke();
    ctx.restore();
  }

  function drawBlocks(t) {
    var list = S.blocks.slice().sort(function (a, b) { return b.z - a.z; });
    for (var i = 0; i < list.length; i++) drawBlock(list[i], t);
  }

  function drawBlock(b, t) {
    var g = blockGeom(b);
    var w = g.w, h = g.h;
    if (w < 6) return;
    var cx = g.x + b.kx;
    var cy = g.gy - h / 2 + Math.sin(b.ph) * (w * 0.012);
    var pal = blockPalette(b);
    var dying = b.dying > 0;
    ctx.save();
    ctx.globalAlpha = dying ? clamp(b.dying / 0.26, 0, 1) : 1;
    /* 맞은 순간 블록이 살짝 부풀며 눌리는 손맛 */
    if (b.punch > 0) {
      var ps = 1 + b.punch * 0.07;
      ctx.translate(cx, cy); ctx.scale(ps, ps); ctx.translate(-cx, -cy);
    }

    /* 뒤판 그림자 */
    ctx.fillStyle = 'rgba(40,70,100,0.16)';
    rr(ctx, cx - w / 2 + 2, cy - h / 2 + 5, w, h, w * 0.17); ctx.fill();

    /* 몸통 */
    var bg = ctx.createLinearGradient(0, cy - h / 2, 0, cy + h / 2);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(0.16, pal[0]);
    bg.addColorStop(1, pal[1]);
    ctx.fillStyle = bg;
    rr(ctx, cx - w / 2, cy - h / 2, w, h, w * 0.17); ctx.fill();
    ctx.lineWidth = Math.max(1.4, w * 0.030);
    ctx.strokeStyle = pal[2]; ctx.stroke();

    /* 아래 두께 */
    ctx.save();
    rr(ctx, cx - w / 2, cy - h / 2, w, h, w * 0.17); ctx.clip();
    var rim = ctx.createLinearGradient(0, cy + h * 0.24, 0, cy + h / 2);
    rim.addColorStop(0, 'rgba(255,255,255,0)');
    rim.addColorStop(1, 'rgba(120,140,160,0.20)');
    ctx.fillStyle = rim; ctx.fillRect(cx - w / 2, cy, w, h / 2);
    /* 위 하이라이트 */
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    rr(ctx, cx - w * 0.38, cy - h * 0.40, w * 0.76, h * 0.16, w * 0.08); ctx.fill();
    ctx.restore();

    /* 안쪽 면 */
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    rr(ctx, cx - w * 0.40, cy - h * 0.28, w * 0.80, h * 0.60, w * 0.1); ctx.fill();

    /* 숫자 */
    var face = blockFace(b);
    var fs = Math.max(11, w * (face.length > 5 ? 0.22 : face.length > 3 ? 0.30 : face.length > 2 ? 0.36 : 0.46));
    fs *= 1 + (b.numPop || 0) * 0.13;
    ctx.fillStyle = pal[3];
    ctx.font = '900 ' + fs.toFixed(1) + 'px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var fy = cy - h * (b.kind === 'one' ? 0.02 : 0.05);
    if (b.pair && b.n === b.pairTarget) fy = cy + h * 0.02;
    ctx.fillText(face, cx, fy);
    if (b.pair) {
      var req = blockReq(b);
      var rf = Math.max(8, w * 0.13);
      ctx.font = '900 ' + rf.toFixed(1) + 'px ' + FONT;
      var rw = ctx.measureText(req).width + rf * 1.1;
      ctx.fillStyle = b.pair.kind === 'gcd' ? '#e6fbf1' : '#eaf4ff';
      rr(ctx, cx - rw / 2, cy - h * 0.34, rw, rf * 1.55, rf * 0.5); ctx.fill();
      ctx.fillStyle = b.pair.kind === 'gcd' ? '#1f8a56' : '#1a6fae';
      ctx.fillText(req, cx, cy - h * 0.34 + rf * 0.8);
    }

    /* 남은 소인수 점 */
    if (w > 34) {
      var left = factorsLeft(b);
      var totalPips = Math.min(8, Math.max(left, b.kind === 'one' ? 0 : 1));
      var pipN = Math.min(8, left);
      var pr = Math.max(1.5, w * 0.032);
      var gap = pr * 2.9;
      var x0 = cx - (pipN - 1) * gap / 2;
      for (var i = 0; i < pipN; i++) {
        ctx.beginPath();
        ctx.arc(x0 + i * gap, cy + h * 0.31, pr, 0, 6.2832);
        ctx.fillStyle = pal[2]; ctx.fill();
      }
      if (b.kind === 'one') {
        var lf = Math.max(7.5, w * 0.105);
        ctx.font = '900 ' + lf.toFixed(1) + 'px ' + FONT;
        var lw = ctx.measureText('소수 아님').width + lf * 1.2;
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        rr(ctx, cx - lw / 2, cy - h * 0.40, lw, lf * 1.5, lf * 0.75); ctx.fill();
        ctx.fillStyle = '#7d8da6';
        ctx.fillText('소수 아님', cx, cy - h * 0.40 + lf * 0.76);
      }
    }

    /* 맞은 순간 번쩍 */
    if (b.hitT > 0) {
      ctx.globalAlpha = b.hitT / 0.16 * 0.7;
      ctx.fillStyle = '#ffffff';
      rr(ctx, cx - w / 2, cy - h / 2, w, h, w * 0.17); ctx.fill();
      ctx.globalAlpha = clamp(b.dying / 0.26, 0, 1) || 1;
    }
    /* 틀린 소수 — 붉은 테두리 */
    if (b.wrongT > 0) {
      ctx.globalAlpha = clamp(b.wrongT / 0.42, 0, 1) * 0.9;
      ctx.strokeStyle = '#e2576f';
      ctx.lineWidth = Math.max(2, w * 0.05);
      rr(ctx, cx - w / 2 - 3, cy - h / 2 - 3, w + 6, h + 6, w * 0.19); ctx.stroke();
    }
    ctx.restore();
  }

  function drawBullets() {
    for (var i = 0; i < S.bullets.length; i++) {
      var bu = S.bullets[i];
      var p = proj(bu.x, G.blockW * 0.52, bu.z);
      var s = p.s;
      var r = G.blockW * 0.092 * s * (bu.merged ? 1.38 : 1);
      var col = primeColor(bu.prime);

      /* 꼬리 */
      var p2 = proj(bu.x, G.blockW * 0.52, bu.z - 120);
      var tg = ctx.createLinearGradient(p.x, p.y, p2.x, p2.y);
      tg.addColorStop(0, 'rgba(255,255,255,0.9)');
      tg.addColorStop(0.35, col);
      tg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = tg;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(1.2, r * 1.1);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();

      /* 발광 */
      ctx.save();
      ctx.globalAlpha = 0.5;
      var gl = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, r * 3.4);
      gl.addColorStop(0, col); gl.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gl;
      ctx.beginPath(); ctx.arc(p.x, p.y, r * 3.4, 0, 6.2832); ctx.fill();
      ctx.restore();

      /* 타일 본체 */
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, r * 0.32); ctx.stroke();
      ctx.fillStyle = col;
      ctx.font = '900 ' + Math.max(7, r * 1.15).toFixed(1) + 'px ' + FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(bu.prime), p.x, p.y + 0.5);
      if (bu.merged) {
        ctx.fillStyle = '#c48d00';
        ctx.font = '900 ' + Math.max(7, r * 0.9).toFixed(1) + 'px ' + FONT;
        ctx.fillText('²', p.x + r * 0.95, p.y - r * 0.8);
      }
    }
  }

  function drawPickups(t) {
    for (var i = 0; i < S.pickups.length; i++) {
      var pk = S.pickups[i];
      if (pk.taken) continue;
      var p = proj(pk.lane === undefined ? pk.x : laneX(pk.lane), G.blockW * 0.55, pk.z);
      var s = p.s;
      var r = G.blockW * 0.17 * s;
      var meta = ITEMS[pk.kind];
      var bob = Math.sin(pk.ph) * r * 0.22;
      var y = p.y - r * 0.6 + bob;
      ctx.save();
      /* 후광 */
      var gl = ctx.createRadialGradient(p.x, y, 1, p.x, y, r * 2.6);
      gl.addColorStop(0, meta.col + 'aa'); gl.addColorStop(1, meta.col + '00');
      ctx.fillStyle = gl;
      ctx.beginPath(); ctx.arc(p.x, y, r * 2.6, 0, 6.2832); ctx.fill();
      /* 보석 */
      ctx.translate(p.x, y);
      ctx.rotate(Math.sin(pk.spin) * 0.18);
      ctx.beginPath();
      ctx.moveTo(0, -r); ctx.lineTo(r * 0.78, -r * 0.15); ctx.lineTo(0, r);
      ctx.lineTo(-r * 0.78, -r * 0.15); ctx.closePath();
      var gr = ctx.createLinearGradient(0, -r, 0, r);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, meta.col); gr.addColorStop(1, '#ffffff');
      ctx.fillStyle = gr; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = Math.max(1, r * 0.12); ctx.stroke();
      /* 아이콘 */
      ctx.rotate(-Math.sin(pk.spin) * 0.18);
      drawItemIcon(meta.icon, 0, -r * 0.12, r * 0.5, '#ffffff');
      ctx.restore();
    }
  }

  function drawItemIcon(kind, x, y, r, col) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = col; ctx.fillStyle = col;
    ctx.lineWidth = Math.max(1.4, r * 0.28); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (kind === 'bolt') {
      ctx.beginPath();
      ctx.moveTo(r * 0.2, -r); ctx.lineTo(-r * 0.45, r * 0.1); ctx.lineTo(r * 0.02, r * 0.1);
      ctx.lineTo(-r * 0.2, r); ctx.lineTo(r * 0.5, -r * 0.12); ctx.lineTo(r * 0.04, -r * 0.12);
      ctx.closePath(); ctx.fill();
    } else if (kind === 'arrow') {
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, -r * 0.55); ctx.lineTo(r * 0.55, 0); ctx.lineTo(-r * 0.7, r * 0.55);
      ctx.stroke();
    } else if (kind === 'snow') {
      for (var i = 0; i < 3; i++) {
        ctx.save(); ctx.rotate(i * Math.PI / 3);
        ctx.beginPath(); ctx.moveTo(0, -r * 0.9); ctx.lineTo(0, r * 0.9); ctx.stroke();
        ctx.restore();
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.9); ctx.lineTo(r * 0.8, -r * 0.55); ctx.lineTo(r * 0.8, r * 0.1);
      ctx.quadraticCurveTo(r * 0.8, r * 0.8, 0, r); ctx.quadraticCurveTo(-r * 0.8, r * 0.8, -r * 0.8, r * 0.1);
      ctx.lineTo(-r * 0.8, -r * 0.55); ctx.closePath(); ctx.stroke();
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------ boss */
  function drawBoss(t) {
    var b = S.boss;
    if (!b) return;
    var spr = Art.get().boss;
    var bs = bossSize();
    var hh = bs.h * b.appear;
    var ww = bs.w * b.appear;
    var p = proj(0, 0, bossZ);
    var x = bs.x, base = bs.base;
    var wob = Math.sin(t * 1.6) * hh * 0.008;

    ctx.save();
    ctx.globalAlpha = 0.28 * b.appear;
    ctx.fillStyle = '#1d3a52';
    ctx.beginPath(); ctx.ellipse(x, p.y + 4, ww * 0.34, hh * 0.05, 0, 0, 6.2832); ctx.fill();
    ctx.restore();

    ctx.save();
    if (b.hitT > 0) ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 60);
    if (spr.ok) {
      ctx.drawImage(spr.cv, x - ww / 2, base - hh + wob, ww, hh);
    } else {
      var gl = ctx.createLinearGradient(0, base - hh, 0, base);
      gl.addColorStop(0, '#c8b3ff'); gl.addColorStop(1, '#7d5fe0');
      ctx.fillStyle = gl;
      rr(ctx, x - ww * 0.34, base - hh, ww * 0.68, hh, ww * 0.12); ctx.fill();
    }
    ctx.restore();

    /* 가슴판 — 두 수 · 요청 · 소인수 자리 */
    if (b.cur) drawBossPlate(b, x, base - hh * 0.42, ww, hh);

    /* 파괴 섬광 */
    if (b.shatter > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(b.shatter / 0.5, 0, 1) * 0.85;
      ctx.fillStyle = '#fff6d6';
      ctx.beginPath(); ctx.arc(x, base - hh * 0.5, ww * 0.6 * (1.2 - b.shatter), 0, 6.2832); ctx.fill();
      ctx.restore();
    }
  }

  function drawBossPlate(b, x, cy, ww, hh) {
    var c = b.cur;
    var pw = Math.min(G.wide ? W * 0.27 : W * 0.68, ww * 0.88, 340);
    var ph = Math.min(hh * 0.31, 116);
    var px = x - pw / 2, py = cy - ph / 2;
    ctx.save();
    ctx.globalAlpha = 0.96;
    /* 판 */
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    rr(ctx, px + 2, py + 4, pw, ph, 16); ctx.fill();
    var pg = ctx.createLinearGradient(0, py, 0, py + ph);
    pg.addColorStop(0, '#ffffff'); pg.addColorStop(1, '#fff8e8');
    ctx.fillStyle = pg;
    rr(ctx, px, py, pw, ph, 16); ctx.fill();
    ctx.strokeStyle = c.kind === 'gcd' ? '#7fd8b0' : c.kind === 'lcm' ? '#78bff5' : '#b9a0f5';
    ctx.lineWidth = 2.5; rr(ctx, px, py, pw, ph, 16); ctx.stroke();

    var pad = pw * 0.06;
    /* 제목 줄 */
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#7d8da6';
    ctx.font = '900 ' + Math.max(9, ph * 0.10).toFixed(1) + 'px ' + FONT;
    var reqTxt = c.kind === 'factor' ? (c.target + ' 소인수분해') : (c.kind === 'gcd' ? '최대공약수' : '최소공배수');
    ctx.fillText(reqTxt, px + pad, py + ph * 0.16);

    /* 요청 배지 */
    var badge = c.req;
    ctx.font = '900 ' + Math.max(8, ph * 0.095).toFixed(1) + 'px ' + FONT;
    var bw = ctx.measureText(badge).width + 12;
    ctx.fillStyle = c.kind === 'gcd' ? '#e6fbf1' : c.kind === 'lcm' ? '#eaf4ff' : '#f3edff';
    rr(ctx, px + pw - pad - bw, py + ph * 0.16 - ph * 0.075, bw, ph * 0.15, 6); ctx.fill();
    ctx.fillStyle = c.kind === 'gcd' ? '#1f8a56' : c.kind === 'lcm' ? '#1a6fae' : '#6b45c4';
    ctx.textAlign = 'center';
    ctx.fillText(badge, px + pw - pad - bw / 2, py + ph * 0.16);

    /* 두 수 / 남은 수 — 자리를 채울수록 나눈 결과가 보인다 */
    var filledProd = 1;
    for (var q = 0; q < b.filled.length; q++) filledProd *= b.filled[q];
    var remainN = c.kind === 'factor' ? Math.round(c.target / Math.max(1, filledProd)) : 0;
    ctx.textAlign = 'center'; ctx.fillStyle = '#22314a';
    var main = c.kind === 'factor' ? String(remainN) : (c.a + '  ·  ' + c.b);
    var mfs = Math.min(ph * 0.34, pw * (c.kind === 'factor' ? 0.26 : 0.20));
    if (c.kind === 'factor' && remainN !== c.target && remainN > 1) {
      ctx.save();
      ctx.font = '800 ' + Math.max(8, ph * 0.1).toFixed(1) + 'px ' + FONT;
      ctx.fillStyle = '#7d8da6';
      ctx.fillText('÷ ' + filledProd + ' →', px + pw / 2, py + ph * 0.31);
      ctx.restore();
    }
    ctx.font = '900 ' + mfs.toFixed(1) + 'px ' + FONT;
    ctx.fillText(main, px + pw / 2, py + (c.kind === 'factor' && remainN !== c.target && remainN > 1 ? 0.52 : 0.44) * ph);

    /* 소인수 자리 */
    var slots = b.slots, filled = b.filled;
    var total = slots.length + filled.length;
    var maxShow = Math.min(total, 7);
    var pr = Math.min(ph * 0.15, pw / (maxShow * 3.4));
    var gap = pr * 2.7;
    var startX = px + pw / 2 - (maxShow - 1) * gap / 2;
    var yy = py + ph * 0.78;
    for (var i = 0; i < maxShow; i++) {
      var isFilled = i < filled.length;
      var val = isFilled ? filled[i] : '?';
      ctx.beginPath(); ctx.arc(startX + i * gap, yy, pr, 0, 6.2832);
      ctx.fillStyle = isFilled ? '#d8f6e6' : '#f2f6fb';
      ctx.fill();
      ctx.strokeStyle = isFilled ? '#5cc48f' : '#c7d6e5';
      ctx.lineWidth = Math.max(1.2, pr * 0.16); ctx.stroke();
      ctx.fillStyle = isFilled ? '#1f7a4d' : '#9db0c6';
      ctx.font = '900 ' + (pr * 1.05).toFixed(1) + 'px ' + FONT;
      ctx.fillText(String(val), startX + i * gap, yy + 0.5);
    }
    if (total > maxShow) {
      ctx.fillStyle = '#7d8da6';
      ctx.font = '900 ' + Math.max(9, pr * 1.1).toFixed(1) + 'px ' + FONT;
      ctx.fillText('+' + (total - maxShow), startX + maxShow * gap, yy);
    }
    if (b.wrongT > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(b.wrongT / 0.35, 0, 1) * 0.95;
      ctx.strokeStyle = '#e2576f';
      ctx.lineWidth = 4;
      rr(ctx, px - 2, py - 2, pw + 4, ph + 4, 18); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  /* ---------------------------------------------------------------- turret */
  function drawTurret(t) {
    var p = proj(S.turretX, 0, G.zNear);
    var hh = G.turretH;
    var spr = Art.get().turret;
    var ww = hh * (spr.ok ? spr.w / spr.h : 0.886);
    var bottom = H - Math.max(6, H * 0.012);
    var bob = Math.sin(t * 2.4) * hh * 0.006 + S.recoil * hh * 0.02;
    var x = p.x;

    /* 발사대 아래 그림자 */
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = '#1d3a52';
    ctx.beginPath(); ctx.ellipse(x, bottom - 4, ww * 0.34, hh * 0.05, 0, 0, 6.2832); ctx.fill();
    ctx.restore();

    /* 실드 링 */
    if (S.shield) {
      ctx.save();
      ctx.globalAlpha = 0.5 + 0.2 * Math.sin(t * 5);
      ctx.strokeStyle = '#33d1bb'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x, bottom - hh * 0.42, ww * 0.46, hh * 0.34, 0, 0, 6.2832); ctx.stroke();
      ctx.globalAlpha = 0.12; ctx.fillStyle = '#33d1bb'; ctx.fill();
      ctx.restore();
    }

    ctx.save();
    if (spr.ok) ctx.drawImage(spr.cv, x - ww / 2, bottom - hh + bob, ww, hh);
    else {
      ctx.fillStyle = '#4ecb71';
      rr(ctx, x - ww * 0.36, bottom - hh * 0.72, ww * 0.72, hh * 0.6, 14); ctx.fill();
    }
    ctx.restore();

    /* 포신 입 → 탄 발사 지점을 잇는 빔 (발사구가 허공에 뜨지 않게) */
    var mx = x, my = proj(S.turretX, G.blockW * 0.52, G.zNear).y + bob;
    var mouthY = bottom - hh * 0.78 + bob;
    var col0 = primeColor(S.prime);
    ctx.save();
    var beamH = Math.max(6, mouthY - my);
    var bg2 = ctx.createLinearGradient(0, my, 0, mouthY);
    bg2.addColorStop(0, col0 + '55');
    bg2.addColorStop(0.45, col0 + '33');
    bg2.addColorStop(1, col0 + '00');
    ctx.fillStyle = bg2;
    ctx.beginPath();
    ctx.moveTo(mx - hh * 0.022, mouthY);
    ctx.lineTo(mx + hh * 0.022, mouthY);
    ctx.lineTo(mx + hh * 0.012, my);
    ctx.lineTo(mx - hh * 0.012, my);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = col0 + (S.muzzle > 0.2 ? '99' : '55');
    ctx.lineWidth = Math.max(1, hh * 0.006);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(mx, mouthY - 2); ctx.lineTo(mx, my + 3); ctx.stroke();
    ctx.restore();

    /* muzzle flash — 탄 발사 지점 */
    if (S.muzzle > 0.01) {
      ctx.save();
      var fl = S.muzzle;
      var col = primeColor(S.prime);
      var rad = hh * 0.16 * fl;
      var gl = ctx.createRadialGradient(mx, my, 1, mx, my, rad);
      gl.addColorStop(0, '#ffffff'); gl.addColorStop(0.4, col + 'cc'); gl.addColorStop(1, col + '00');
      ctx.fillStyle = gl;
      ctx.beginPath(); ctx.arc(mx, my, rad, 0, 6.2832); ctx.fill();
      ctx.restore();
    }

    /* 선택 무기 표시 — 포신 위 작은 타일 */
    var ty = bottom - hh * 0.98 + bob;
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x, ty, hh * 0.055, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = primeColor(S.prime); ctx.lineWidth = Math.max(2, hh * 0.014); ctx.stroke();
    ctx.fillStyle = primeColor(S.prime);
    ctx.font = '900 ' + (hh * 0.062).toFixed(1) + 'px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(S.prime), x, ty + 0.5);
    ctx.restore();

    /* 머지 장전 표시 */
    if (S.mergeReady) {
      ctx.save();
      var myy = ty - hh * 0.115;
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 8);
      ctx.fillStyle = '#ffc53d';
      ctx.beginPath(); ctx.arc(x, myy, hh * 0.042, 0, 6.2832); ctx.fill();
      ctx.fillStyle = '#3a2500';
      ctx.font = '900 ' + (hh * 0.045).toFixed(1) + 'px ' + FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(S.mergeReady + '²', x, myy + 0.5);
      ctx.restore();
    }
  }

  function drawFxLayer() {
    var i;
    for (i = 0; i < S.rings.length; i++) {
      var r = S.rings[i];
      ctx.save();
      ctx.globalAlpha = clamp(r.life / r.maxLife, 0, 1) * 0.7;
      ctx.strokeStyle = r.col; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 6.2832); ctx.stroke();
      ctx.restore();
    }
    for (i = 0; i < S.sparks.length; i++) {
      var s = S.sparks[i];
      ctx.save();
      ctx.globalAlpha = clamp(s.life / s.max, 0, 1);
      ctx.fillStyle = s.col;
      if (s.vx !== undefined) {
        ctx.beginPath(); ctx.arc(s.x, s.y, s.size, 0, 6.2832); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.2832); ctx.fill();
      }
      ctx.restore();
    }
    for (i = 0; i < S.shards.length; i++) {
      var sh = S.shards[i];
      ctx.save();
      ctx.globalAlpha = clamp(sh.life / sh.max, 0, 1);
      ctx.translate(sh.x, sh.y); ctx.rotate(sh.rot);
      ctx.fillStyle = sh.col;
      rr(ctx, -sh.size / 2, -sh.size / 2, sh.size, sh.size, sh.size * 0.25); ctx.fill();
      ctx.restore();
    }
    for (i = 0; i < S.ghosts.length; i++) {
      var gh = S.ghosts[i];
      ctx.save();
      var ga = clamp(gh.life / gh.max, 0, 1);
      ctx.globalAlpha = ga * ga;
      ctx.font = '900 ' + gh.size.toFixed(1) + 'px ' + FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = Math.max(2, gh.size * 0.26);
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.strokeText(gh.text, gh.x, gh.y);
      ctx.fillStyle = gh.col || '#8a6100';
      ctx.fillText(gh.text, gh.x, gh.y);
      ctx.restore();
    }
    for (i = 0; i < S.floats.length; i++) {
      var f = S.floats[i];
      ctx.save();
      var a = clamp(f.life / f.max, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = f.col;
      ctx.font = '900 ' + f.size.toFixed(1) + 'px ' + FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = Math.max(2, f.size * 0.22);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  function drawFlash() {
    if (!S || !S.flash) return;
    var f = S.flash;
    ctx.save();
    ctx.fillStyle = f.col + (f.a * 0.55).toFixed(3) + ')';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
    S.flash.a *= 0.88;
    if (S.flash.a < 0.02) S.flash = null;
  }

  /* ------------------------------------------------------------- title art */
  function drawTitle(t) {
    if (!TX) return;
    var w = TW, h = TH;
    TX.clearRect(0, 0, w, h);
    var bg = Art.bg.tallOK ? Art.bg.tall : (Art.bg.wideOK ? Art.bg.wide : null);
    if (bg) {
      var sc = Math.max(w / bg.naturalWidth, h / bg.naturalHeight);
      var dw = bg.naturalWidth * sc, dh = bg.naturalHeight * sc;
      TX.drawImage(bg, (w - dw) / 2, (h - dh) * 0.55, dw, dh);
    } else {
      var g = TX.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#8fd2f8'); g.addColorStop(1, '#fff5dc');
      TX.fillStyle = g; TX.fillRect(0, 0, w, h);
    }
    TX.fillStyle = 'rgba(255,250,235,0.22)';
    TX.fillRect(0, 0, w, h);

    /* 블록 3개 + 발사대 — 타이틀 미니 장면 */
    var horizon = h * 0.34;
    var ground = h * 0.86;
    var cx = w / 2;
    var nums = [12, 24, 36];
    for (var i = 0; i < 3; i++) {
      var z = 1.9 - i * 0.28 + Math.sin(t * 0.6 + i) * 0.02;
      var s = 0.55 / z;
      var bw = w * 0.30 * s;
      var bx = cx + (i - 1) * w * 0.22 * s * 1.6;
      var by = horizon + (ground - horizon) * s * 0.92;
      var pal = ['#eef7ff', '#d9edff', '#78bff5', '#1a6fae'];
      TX.save();
      TX.globalAlpha = 0.95;
      TX.fillStyle = 'rgba(40,70,100,0.16)';
      TX.beginPath(); TX.ellipse(bx, by, bw * 0.5, bw * 0.14, 0, 0, 6.2832); TX.fill();
      var bg2 = TX.createLinearGradient(0, by - bw, 0, by);
      bg2.addColorStop(0, '#ffffff'); bg2.addColorStop(1, pal[1]);
      TX.fillStyle = bg2;
      rr(TX, bx - bw / 2, by - bw, bw, bw, bw * 0.17); TX.fill();
      TX.strokeStyle = pal[2]; TX.lineWidth = Math.max(2, bw * 0.04);
      rr(TX, bx - bw / 2, by - bw, bw, bw, bw * 0.17); TX.stroke();
      TX.fillStyle = pal[3];
      TX.font = '900 ' + (bw * 0.44).toFixed(1) + 'px ' + FONT;
      TX.textAlign = 'center'; TX.textBaseline = 'middle';
      TX.fillText(String(nums[i]), bx, by - bw * 0.54);
      TX.restore();
    }
    var tur = Art.get().turret;
    var th = h * 0.34;
    var tw = th * (tur.ok ? tur.w / tur.h : 0.886);
    if (tur.ok) TX.drawImage(tur.cv, cx - tw / 2, ground - th * 0.92, tw, th);
    else {
      TX.fillStyle = '#4ecb71';
      rr(TX, cx - tw / 2, ground - th * 0.8, tw, th * 0.7, 14); TX.fill();
    }
    /* 탄 */
    for (var k = 0; k < 4; k++) {
      var ph = (t * 1.6 + k * 0.25) % 1;
      var yy = ground - h * 0.28 - ph * h * 0.34;
      var xx = cx + Math.sin(ph * 3 + k) * w * 0.04;
      TX.beginPath(); TX.arc(xx, yy, Math.max(2.5, h * 0.011), 0, 6.2832);
      TX.fillStyle = '#e0a300'; TX.fill();
    }
    TX.save();
    TX.globalAlpha = 0.9;
    TX.fillStyle = 'rgba(255,255,255,0.9)';
    rr(TX, w * 0.06, h * 0.06, w * 0.36, h * 0.075, 10); TX.fill();
    TX.fillStyle = '#22314a';
    TX.font = '900 ' + (h * 0.042).toFixed(1) + 'px ' + FONT;
    TX.textAlign = 'left'; TX.textBaseline = 'middle';
    TX.fillText('24 = 2³ × 3', w * 0.09, h * 0.098);
    TX.restore();
  }

  /* ------------------------------------------------------------------ hud */
  var hudT = 0;
  function syncHUDThrottled(dt) {
    hudT += dt;
    if (hudT < 0.1) return;
    hudT = 0;
    syncHUD();
  }

  var heartSig = '';
  function syncHUD() {
    if (!S) return;
    el.score.textContent = S.score.toLocaleString();
    if (S.mode === 'campaign') {
      el.hudTime.classList.remove('on');
    } else if (S.mode === 'timeattack') {
      el.hudTime.classList.add('on');
      el.hudTime.textContent = '⏱ ' + S.taLeft.toFixed(1);
      el.hudTime.classList.toggle('hot', S.taLeft < 10);
    } else {
      el.hudTime.classList.add('on');
      el.hudTime.textContent = '속도 ×' + (1 + Math.min(0.7, S.elapsed * 0.012)).toFixed(1);
      el.hudTime.classList.remove('hot');
    }
    var hs = '';
    for (var i = 0; i < 3; i++) hs += '<span class="h' + (i < S.hearts ? '' : ' off') + '">♥</span>';
    if (hs !== heartSig) { heartSig = hs; el.hearts.innerHTML = hs; }
    /* 60초 타임어택은 하트로 끝나지 않는다 — HUD에서도 감춘다 */
    var hideHearts = S.mode === 'timeattack';
    if (el.hearts.style.display !== (hideHearts ? 'none' : '')) el.hearts.style.display = hideHearts ? 'none' : '';

    /* 남은 블록 — 이번 스테이지 총 블록과 현재 남은 블록을 1:1 로.
       보스전에서는 같은 자리에 '남은 층'을 보여 준다. */
    if (el.hudLeft) {
      var inBoss = S.mode === 'campaign' && !!S.boss && (S.phase === 'boss' || S.phase === 'bossWait');
      var showLeft = S.mode === 'campaign' && S.phase === 'round' && S.limit > 0;
      el.hudLeft.classList.toggle('on', showLeft || inBoss);
      if (inBoss) {
        if (el.hudLeftEm.textContent !== '보스') el.hudLeftEm.textContent = '보스';
        if (el.hudLeftN.textContent !== String(Math.max(0, S.boss.hp))) el.hudLeftN.textContent = Math.max(0, S.boss.hp);
        if (el.hudLeftT.textContent !== '/' + S.boss.maxHp) el.hudLeftT.textContent = '/' + S.boss.maxHp;
        el.hudLeft.classList.remove('low');
      } else if (showLeft) {
        if (el.hudLeftEm.textContent !== '블록') el.hudLeftEm.textContent = '블록';
        var alive = 0;
        for (var bi = 0; bi < S.blocks.length; bi++) if (S.blocks[bi].dying <= 0) alive++;
        var rem = S.queue.length + alive;
        if (el.hudLeftN.textContent !== String(rem)) el.hudLeftN.textContent = rem;
        if (el.hudLeftT.textContent !== '/' + S.limit) el.hudLeftT.textContent = '/' + S.limit;
        el.hudLeft.classList.toggle('low', rem <= 3);
      }
    }

    if (el.comboChip) {
      var showC = S.combo >= 2 && !S.feverOn;
      el.comboChip.classList.toggle('on', showC);
      if (showC) {
        var mtxt = '×' + mult().toFixed(1);
        if (el.comboChipN.textContent !== mtxt) el.comboChipN.textContent = mtxt;
        el.comboChipBar.style.width = Math.round(clamp(S.comboT / COMBO_MS, 0, 1) * 100) + '%';
      }
    }
    if (S.phase === 'round') {
      var hp = tutPrime(aimBlock());
      el.wbtns.forEach(function (btn) {
        btn.classList.toggle('hint', !!hp && +btn.getAttribute('data-prime') === hp);
      });
    } else {
      el.wbtns.forEach(function (btn) { btn.classList.remove('hint'); });
    }

    if (S.mode === 'campaign') {
      var dots = D.STAGES.map(function (s, i) {
        return '<span class="pdot ' + (i < S.stageIdx ? 'done' : i === S.stageIdx ? 'on' : '') + '"></span>';
      }).join('');
      if (el.hudDots.innerHTML !== dots) el.hudDots.innerHTML = dots;
    }

    if (S.phase === 'boss' || S.phase === 'bossWait' || S.phase === 'bossDown') setPrompt(bossPrompt());
    else setPrompt(playPrompt());

    syncFxChips();
    syncMergeUI();
    syncPanels();
  }

  function playPrompt() {
    var nearest = aimBlock();
    if (!nearest) nearest = null;
    if (!nearest) {
      return '<span class="pl">' + (S.stage ? S.stage.badge + ' ' + S.stage.name : MODES[S.mode].label) + '</span>' +
        '<span class="sep">·</span><span class="pm">' + (S.queue.length ? '블록이 내려옵니다' : '다음 웨이브 준비') + '</span>';
    }
    var face = blockFace(nearest);
    var cnt = nearest.kind === 'one' ? 0 : factorsLeft(nearest);
    var req = blockReq(nearest);
    var isLock = !!(S.lockId && nearest.id === S.lockId);
    var lockMark = isLock ? '<span class="lock">🎯</span>' : '';
    var hp = tutPrime(nearest);
    var hint = hp ? ' · <span class="big">×' + hp + '</span>로 나뉨' : '';
    return lockMark + '<span class="pl">' + (req ? '<b>' + req + '</b> ' : (isLock ? '조준 블록 ' : '가까운 블록 ')) + '<b>' + face + '</b></span><span class="sep">·</span>' +
      '<span class="pm">' + (nearest.kind === 'one' ? '쏘지 말고 통과!' : '남은 소인수 <b class="big">' + cnt + '</b>개') + hint + '</span>';
  }

  /* 새 플레이어의 첫 블록에만 — 지금 블록을 나누는 소수를 짚어 준다 */
  function tutPrime(b) {
    if (!b || b.kind === 'one') return 0;
    if (S.mode !== 'campaign' || S.stageIdx !== 0) return 0;
    if ((save.best.score || 0) > 0 || S.broken > 1) return 0;
    var keys = Object.keys(b.f).map(Number).sort(function (a, c) { return a - c; });
    return keys[0] || 0;
  }

  function setPrompt(html) { if (el.prompt.innerHTML !== html) el.prompt.innerHTML = html; }

  var fxSig = '';
  function syncFxChips() {
    if (!el.fxRow || !S) return;
    var parts = [];
    if (S.rapidT > 0) parts.push('<span class="fx-chip rapid"><i>⚡</i>연사<b>' + S.rapidT.toFixed(1) + 's</b></span>');
    if (S.pierceT > 0) parts.push('<span class="fx-chip pierce"><i>➤</i>관통<b>' + S.pierceT.toFixed(1) + 's</b></span>');
    if (S.slowT > 0) parts.push('<span class="fx-chip slow"><i>❄</i>감속<b>' + S.slowT.toFixed(1) + 's</b></span>');
    if (S.shield) parts.push('<span class="fx-chip shield"><i>🛡️</i>실드<b>1회</b></span>');
    var html = parts.join('');
    if (html === fxSig) return;
    fxSig = html;
    el.fxRow.innerHTML = html;
    el.fxRow.classList.toggle('on', !!html);
  }

  function syncMergeUI() {
    if (!el.mergeSlot) return;
    var ready = S && S.mergeReady;
    el.mergeSlot.classList.toggle('ready', !!ready);
    el.mtext.textContent = ready ? ready + '²' : '2²';
    el.mchain.textContent = ready ? '장전!' : (S ? S.chain + '/2' : '');
  }

  function syncWeapons() {
    var allowed = S && S.stage ? S.stage.weapons : [2, 3, 5, 7, 11];
    el.wbtns.forEach(function (btn) {
      var p = +btn.getAttribute('data-prime');
      var ok = allowed.indexOf(p) >= 0;
      btn.classList.toggle('locked', !ok);
      btn.setAttribute('aria-disabled', ok ? 'false' : 'true');
      btn.classList.toggle('on', !!(S && S.prime === p));
      btn.setAttribute('aria-pressed', S && S.prime === p ? 'true' : 'false');
    });
  }

  function selectPrime(p) {
    if (!S || !S.stage && S.mode === 'campaign') return;
    var allowed = S.stage ? S.stage.weapons : [2, 3, 5, 7, 11];
    if (allowed.indexOf(p) < 0) {
      SFX.play('tick');
      toast('이 스테이지에서는 아직 ×' + p + '를 쓸 수 없어요');
      return;
    }
    if (S.prime === p) return;
    S.prime = p;
    S.chain = 0; S.chainPrime = 0;
    hideFeed(); /* 무기를 바꿨으면 직전 오답 카드는 지금 상태와 무관하다 */
    if (S.mergeReady && S.mergeReady !== p) { /* 다른 소수로 바꾸면 장전 유지 */ }
    SFX.play('click');
    syncWeapons();
    syncMergeUI();
    var btn = el.wbtns.filter(function (b) { return +b.getAttribute('data-prime') === p; })[0];
    if (btn) { btn.classList.remove('hit'); void btn.offsetWidth; btn.classList.add('hit'); }
  }

  /* ------------------------------------------------------------ side panels */
  var GUIDES = [
    { title: '소수와 합성수', rows: [['소수', '1과 자기 자신만'], ['1', '소수가 아님'], ['2', '유일한 짝수 소수']] },
    { title: '2·3 소인수분해', rows: [['24 = 2³×3', '2로 세 번, 3으로 한 번'], ['÷2 하면', '반으로 줄어요'], ['1이 되면', '완전 분해']] },
    { title: '5·7·11 확장', rows: [['25 = 5²', '5로 두 번'], ['77 = 7×11', '7 다음 11'], ['105 = 3×5×7', '세 소수']] },
    { title: '거듭제곱 표현', rows: [['2³ = 2×2×2', '지수 = 곱한 횟수'], ['3²×2 = 18', '3 두 번, 2 한 번'], ['2³ ≠ 2×3', '가장 흔한 함정']] },
    { title: '최대공약수·최소공배수', rows: [['GCD', '공통 소인수만'], ['LCM', '모든 소인수 가장 많이'], ['12·18 → GCD 6', '2 × 3']] }
  ];

  /* 무기 5종 — 사이드 카드와 가이드 시트가 같은 문구를 쓴다 */
  var WEAPON_ROWS = [
    ['×2', '짝수는 모두 나뉨 · 유일한 짝수 소수', '짝수'],
    ['×3', '자리 합이 3의 배수면 나뉨', '자리합'],
    ['×5', '끝자리가 0 또는 5', '끝 0·5'],
    ['×7', '49 · 77 · 105에 자주', '49·77'],
    ['×11', '121 · 55 · 77에 자주', '121']
  ];

  var panelSig = {};
  function syncPanels() {
    if (!el.sideGuide) return;
    var idx = S.mode === 'campaign' ? Math.min(4, S.stageIdx) : 4;
    var gd = GUIDES[idx];
    var gLabel = (D.STAGES[idx] ? D.STAGES[idx].badge + ' ' + D.STAGES[idx].name : MODES[S.mode].label);
    if (el.sideGuideStage.textContent !== gLabel) el.sideGuideStage.textContent = gLabel;
    var gHtml = gd.rows.map(function (r) {
      return '<div class="pk-f"><b>' + r[0] + '</b>' + r[1] + '</div>';
    }).join('');
    if (panelSig.guide !== gHtml) { panelSig.guide = gHtml; el.sideGuide.innerHTML = gHtml; }

    var stars = save.cleared ? 3 : (save.stage >= 2 ? 2 : (save.best.score > 0 ? 1 : 0));
    var prog = save.cleared ? '클리어' : (save.stage > 0 ? (save.stage + 1) + '/' + D.STAGES.length : '시작 전');
    var pHtml = '<div class="pk-prog-top"><b>★ ' + stars + '</b><span>' + prog + '</span></div>' +
      '<div class="pk-dots">' + D.STAGES.map(function (s, i) {
        return '<i class="' + (i < save.stage ? 'done' : i === save.stage && save.best.score ? 'on' : '') + '"></i>';
      }).join('') + '</div>' +
      '<div class="pk-stat"><span>스테이지 최고</span><b>' + (save.best.score || 0).toLocaleString() + '<small>점</small></b></div>' +
      '<div class="pk-stat"><span>타임어택</span><b>' + (save.timeattack.score || 0).toLocaleString() + '<small>점</small></b></div>' +
      '<div class="pk-stat"><span>무한</span><b>' + (save.endless.score || 0).toLocaleString() + '<small>점</small></b></div>';
    if (panelSig.prog !== pHtml) { panelSig.prog = pHtml; el.sideProgress.innerHTML = pHtml; }

    var tot = S.stat.total, ft = S.stat.firstTry;
    var rHtml =
      '<div class="pk-stat"><span>쪼갠 블록</span><b>' + S.broken + '<small>개</small></b></div>' +
      '<div class="pk-stat"><span>첫 시도 정답</span><b>' + ft + '/' + tot + '</b></div>' +
      '<div class="pk-stat"><span>최대 콤보</span><b>' + S.maxCombo + '</b></div>' +
      '<div class="pk-stat"><span>점수</span><b>' + S.score.toLocaleString() + '</b></div>';
    if (panelSig.run !== rHtml) { panelSig.run = rHtml; el.sideRun.innerHTML = rHtml; }

    if (el.sideWeapons && !el.sideWeapons._filled) {
      el.sideWeapons._filled = true;
      el.sideWeapons.innerHTML = WEAPON_ROWS.map(function (r) {
        return '<div class="pk-f"><b>' + r[0] + '</b>' + r[1] + '</div>';
      }).join('');
    }
  }

  /* -------------------------------------------------------------- feedback
     오개념 카드는 상태가 바뀌면(다른 무기·다른 블록 적중·스테이지 전환) 즉시 걷고,
     보이는 동안에는 최소 읽기 시간을 준다. 카드는 pointer-events:none 이라
     화면 위에 떠 있어도 그 아래 캔버스 드래그·탭을 막지 않는다. */
  var feedT = null;
  var feedBlockId = 0;
  var FEED_MS = { mini: 3400, leak: 4200, normal: 3600, boss: 4000 };
  function hideFeed() {
    if (!el.feed) return;
    clearTimeout(feedT);
    feedBlockId = 0;
    el.feed.classList.remove('on');
    el.feed.classList.remove('mini');
  }
  function showFeed(code, b, prime, isLeak, mini) {
    var m = MISS[code] || { label: code, note: '' };
    var f = b ? b.f : {};
    var q = '';
    if (b && b.kind === 'one') {
      q = '1 → 더 쪼갤 소인수가 없어요';
    } else if (b && prime) {
      q = (b.pair ? b.pair.a + '·' + b.pair.b + ' → ' + (b.pair.kind === 'gcd' ? 'GCD' : 'LCM') + ' ' +
        b.pairTarget + ' = ' + D.expo(D.factorize(b.pairTarget).f) + ' · ' : '') +
        (b.orig && b.orig !== b.n ? b.orig + ' = ' + D.expo(D.factorize(b.orig).f) + ' · ' : '') +
        '남은 수 ' + b.n + ' = ' + D.expo(f) + ' · ×' + prime + '으로는 나뉘지 않아요';
    } else if (b) {
      q = '남은 수 ' + b.n + ' = ' + D.expo(f);
    }
    el.toast.classList.remove('show'); /* 카드와 겹치지 않게 토스트는 내린다 */
    feedBlockId = (b && b.id) || 0;
    el.feed.className = 'feed on' + (mini ? ' mini' : '');
    el.feed.innerHTML =
      '<div class="ft"><span class="tag">' + (isLeak ? '방어선' : '소인수') + '</span>' + m.label + '</div>' +
      (q ? '<div class="fq">' + q + '</div>' : '') +
      (mini ? '' : '<p>' + m.note + '</p>');
    clearTimeout(feedT);
    feedT = setTimeout(function () { el.feed.classList.remove('on'); }, mini ? FEED_MS.mini : (isLeak ? FEED_MS.leak : FEED_MS.normal));
  }

  function showBossFeed(code, c, prime) {
    var m = MISS[code] || { label: code, note: '' };
    var q = '';
    if (c.kind === 'gcd') {
      q = c.a + ' = ' + D.expo(D.factorize(c.a).f) + ' · ' + c.b + ' = ' + D.expo(D.factorize(c.b).f) +
        ' → GCD ' + c.target + ' = ' + D.expo(D.factorize(c.target).f);
    } else if (c.kind === 'lcm') {
      q = c.a + ' = ' + D.expo(D.factorize(c.a).f) + ' · ' + c.b + ' = ' + D.expo(D.factorize(c.b).f) +
        ' → LCM ' + c.target + ' = ' + D.expo(D.factorize(c.target).f);
    } else {
      q = c.target + ' = ' + D.expo(D.factorize(c.target).f);
    }
    el.toast.classList.remove('show');
    feedBlockId = 0;
    el.feed.className = 'feed on mini';
    el.feed.innerHTML =
      '<div class="ft"><span class="tag">보스</span>' + m.label + '</div>' +
      '<div class="fq">' + q + '</div>';
    clearTimeout(feedT);
    feedT = setTimeout(function () { el.feed.classList.remove('on'); }, FEED_MS.boss);
  }

  /* ------------------------------------------------------------- guide 순서
     터치 기기에서는 좌·우 사이드 카드가 숨어 있어 무기·아이템·스테이지 가이드를
     다시 볼 곳이 없다. HUD ? 와 일시정지 카드가 같은 시트를 연다. */
  var HELP_ITEMS = [
    ['⚡ 연사', '8초 사격 2배'],
    ['➤ 관통', '8초 탄이 2개 꿰뚫음'],
    ['❄ 감속', '8초 느리게 내려움'],
    ['🛡️ 실드', '침입 1회 막아 줌']
  ];
  function helpRow(k, v) {
    return '<div class="help-row"><span>' + k + '</span><kbd>' + v + '</kbd></div>';
  }
  function fillHelp() {
    var mode = S ? S.mode : 'campaign';
    var st = null;
    if (mode === 'campaign') {
      var idx = Math.min(D.STAGES.length - 1, S ? S.stageIdx : (save.stage || 0));
      st = D.STAGES[idx];
    }
    var gd = st ? GUIDES[D.STAGES.indexOf(st)] : null;
    if (el.helpStageH) el.helpStageH.textContent = st ? '지금 스테이지' : '지금 모드';
    el.helpStageName.textContent = st ? st.badge + ' ' + st.name : MODES[mode].label;
    var concept = '';
    if (st) concept = '<div class="help-concept">' + st.concept + '</div>';
    else if (mode === 'timeattack') concept = '<div class="help-concept">60초 동안 최대한 많은 블록을 쪼개세요. 시간이 끝나면 리포트가 열립니다.</div>';
    else if (mode === 'endless') concept = '<div class="help-concept">하트 3개로 버티세요. 갈수록 빨라지고 블록도 세집니다.</div>';
    el.helpStageRows.innerHTML = concept + (gd ? gd.rows.map(function (r) { return helpRow(r[0], r[1]); }).join('') : '');

    var allowed = (mode === 'campaign' && S && S.stage) ? S.stage.weapons : [2, 3, 5, 7, 11];
    el.helpWeapons.innerHTML = WEAPON_ROWS.map(function (r) {
      var p = +r[0].replace('×', '');
      var lock = allowed.indexOf(p) < 0 ? ' <small class="locked">아직 잠김</small>' : '';
      return helpRow(r[0] + ' ' + r[2] + lock, r[1]);
    }).join('');
    el.helpItems.innerHTML = HELP_ITEMS.map(function (r) { return helpRow(r[0], r[1]); }).join('');

    var misses = S ? Object.keys(S.stat.misses).sort(function (a, b) { return S.stat.misses[b] - S.stat.misses[a]; }) : [];
    if (!misses.length) {
      el.helpMiss.innerHTML = '<div class="help-row"><span>아직 없어요 — 여기에 놓친 개념이 쌓입니다</span></div>';
    } else {
      el.helpMiss.innerHTML = misses.slice(0, 4).map(function (code) {
        var m = MISS[code] || { label: code, note: '' };
        return '<div class="help-row"><span>' + m.label + '<br><small>' + m.note + '</small></span><kbd>' + S.stat.misses[code] + '회</kbd></div>';
      }).join('');
    }
  }
  function openHelp() {
    helpOpen = true;
    fillHelp();
    el.help.classList.add('on');
    el.help.scrollTop = 0;
    if (el.helpScroll) el.helpScroll.scrollTop = 0;
    keys.left = false; keys.right = false;
    ptr = null;
    if (el.cv) el.cv.classList.remove('grabbing');
    SFX.play('click');
  }
  function closeHelp() {
    helpOpen = false;
    if (el.help) el.help.classList.remove('on');
  }

  /* -------------------------------------------------------------- progress */
  function stageClear() {
    var st = S.stage;
    S.score += 500;
    save.stage = Math.max(save.stage || 0, Math.min(D.STAGES.length - 1, S.stageIdx + 1));
    if (S.stageIdx >= D.STAGES.length - 1) { save.cleared = true; save.stage = D.STAGES.length - 1; S.finishedAll = true; }
    saveNow();
    SFX.play('clear');
    if (S.stageIdx >= D.STAGES.length - 1) { endRun('campaign'); return; }

    el.clearBadge.textContent = st.badge;
    el.clearTitle.textContent = st.name + ' 클리어';
    el.clearConc.innerHTML = st.recap;
    var srow = S.stat.rows[S.stageIdx] || { firstTry: 0, total: 0 };
    var sacc = srow.total ? srow.firstTry / srow.total : 0;
    el.clearRows.innerHTML =
      '<div><span>누적 점수</span><b>' + S.score.toLocaleString() + '</b></div>' +
      '<div><span>이번 스테이지 정답</span><b>' + srow.firstTry + '<em>/' + srow.total + '</em></b></div>' +
      '<div><span>최대 콤보</span><b>' + S.maxCombo + '</b></div>' +
      '<div><span>이번 정답률</span><b>' + Math.round(sacc * 100) + '<em>%</em></b></div>';
    el.clearNext.textContent = '다음 스테이지 →';
    S.phase = 'done';
    show('clear');
  }

  function endRun(mode) {
    if (!S || S.done) return;
    S.done = true;
    S.phase = 'done';
    hideFeed();
    if (el.toast) { el.toast.classList.remove('show'); el.toast.textContent = ''; } /* 리포트 위로 토스트가 남지 않게 */
    var acc = S.stat.total ? S.stat.firstTry / S.stat.total : 0;
    var grade = gradeFor(mode, acc, S.score, mode === 'campaign' && S.finishedAll);
    var isNew = false;

    if (mode === 'campaign') {
      isNew = S.score > (save.best.score || 0);
      if (isNew) { save.best.score = S.score; save.best.grade = grade; save.best.accuracy = acc; save.best.combo = S.maxCombo; save.best.stage = S.stageIdx; }
      else if (!save.best.grade) { save.best.grade = grade; save.best.accuracy = acc; }
    } else if (mode === 'timeattack') {
      isNew = S.score > (save.timeattack.score || 0);
      if (isNew) save.timeattack = { score: S.score, grade: grade, accuracy: acc };
    } else {
      isNew = S.score > (save.endless.score || 0);
      if (isNew) save.endless = { score: S.score, grade: grade, waves: S.broken, accuracy: acc };
    }
    accrueMisses(S.stat.misses);
    save.updatedAt = SAVE.nowIso();
    SAVE.write(SAVE_KEY, save);
    endFever();
    el.combo.classList.remove('show');
    el.combo.textContent = '';
    renderReport(mode, acc, grade, isNew);
    if (mode === 'timeattack') SFX.play('timeup');
    show('report');
  }

  function gradeFor(mode, acc, score, full) {
    if (mode === 'campaign') {
      if (!full) return acc >= 0.8 ? 'A' : acc >= 0.65 ? 'B' : 'C';
      if (acc >= 0.92) return 'S';
      if (acc >= 0.82) return 'A';
      if (acc >= 0.68) return 'B';
      return 'C';
    }
    if (mode === 'timeattack') {
      if (score >= 4200) return 'S';
      if (score >= 3100) return 'A';
      if (score >= 2100) return 'B';
      return 'C';
    }
    if (score >= 6000) return 'S';
    if (score >= 4200) return 'A';
    if (score >= 2700) return 'B';
    return 'C';
  }

  function missList() {
    return Object.keys(S.stat.misses).map(function (code) {
      var m = MISS[code] || { label: code, note: '' };
      return { code: code, label: m.label, note: m.note, count: S.stat.misses[code], line: m.line };
    }).sort(function (a, b) { return b.count - a.count; });
  }

  function renderReport(mode, acc, grade, isNew) {
    var top = missList()[0];
    var clearedLabel;
    if (mode === 'campaign') {
      clearedLabel = S.finishedAll ? '⑤ 최종 보스까지' : (S.stage ? S.stage.badge + ' ' + S.stage.name : '1단계');
    } else if (mode === 'timeattack') {
      clearedLabel = '60초 · 블록 ' + S.broken + '개';
    } else {
      clearedLabel = '블록 ' + S.broken + '개 · 하트 ' + Math.max(0, S.hearts);
    }
    var d = {
      title: mode === 'campaign' ? '수업 마무리 리포트' : (mode === 'timeattack' ? '타임어택 리포트' : '무한 웨이브 리포트'),
      unitLabel: '1단원 · 소인수분해',
      modeLabel: MODES[mode].label,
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
      misses: missList(),
      teacherLine: top ? top.line : '오늘은 <b>소인수로만 나누기</b>를 한 번 더 확인해 주세요.'
    };
    global.ArcadeReport.mount(el.reportMount, d);
    el.ribbon.classList.toggle('on', !!isNew);
    var headEl = el.reportMount.querySelector('.rep-head');
    if (headEl) headEl.appendChild(el.ribbon);
    el.reportCert.innerHTML = certHtml(mode, grade, acc, isNew);
    var best = [];
    if (save.best.score) best.push('스테이지 ' + save.best.score.toLocaleString() + '점' + (save.best.grade ? ' (' + save.best.grade + ')' : ''));
    if (save.timeattack.score) best.push('타임어택 ' + save.timeattack.score.toLocaleString() + '점' + (save.timeattack.grade ? ' (' + save.timeattack.grade + ')' : ''));
    if (save.endless.score) best.push('무한 ' + save.endless.score.toLocaleString() + '점' + (save.endless.grade ? ' (' + save.endless.grade + ')' : ''));
    el.reportBest.textContent = best.length ? '이 기기 최고 기록 — ' + best.join(' · ') : '';
    el.reportStage.textContent = mode === 'campaign' ? '스테이지 선택' : '모드 선택';
    el.teacher.style.display = '';
  }

  function certHtml(mode, grade, acc, isNew) {
    var best = mode === 'timeattack' ? save.timeattack : (mode === 'endless' ? save.endless : save.best);
    var tag = mode === 'timeattack' ? '60S ATTACK' : (mode === 'endless' ? 'ENDLESS' : 'CAMPAIGN');
    return '' +
      '<div class="cert"' + (isNew ? ' data-new="1"' : '') + '>' + (isNew ? '<span class="cert-new">NEW</span>' : '') +
      '<div class="cert-top"><span>Pickle Arcade · Unit 01</span><span>' + tag + '</span></div>' +
      '<div class="cert-grade" data-grade="' + grade + '">' + grade + '</div>' +
      '<div class="cert-score">' + S.score.toLocaleString() + '<span>점</span></div>' +
      '<div class="cert-rows">' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '%</b></div>' +
      '<div><span>쪼갠 블록</span><b>' + S.broken + '</b></div>' +
      '<div><span>최고 점수</span><b>' + (best.score || 0).toLocaleString() + '</b></div>' +
      '</div>' +
      '<div class="cert-best">개인 최고 기록 · ' + (best.grade || '—') + '</div>' +
      '<div class="cert-foot">소인수분해 · 소수 타일 · ' + new Date().toLocaleDateString('ko-KR') + '</div>' +
      '</div>';
  }
  /* ---------------------------------------------------------------- input */
  var keys = { left: false, right: false };
  var ptr = null;

  function bindInput() {
    el.cv.addEventListener('pointerdown', function (e) {
      if (!S || S.done || paused) return;
      if (ptr) return;
      e.preventDefault();
      SFX.unlock();
      var r = el.cv.getBoundingClientRect();
      var lx = (e.clientX - r.left) * (W / Math.max(1, r.width));
      var ly = (e.clientY - r.top) * (H / Math.max(1, r.height));
      ptr = { id: e.pointerId, last: lx, start: lx, moved: 0, t: Date.now() };
      /* 블록을 톡 치면 그 블록만 조준(잠금). 빈 곳을 치면 잠금 해제 + 그 자리로 조준 */
      if (S.phase === 'round') {
        var tb = blockAtScreen(lx, ly);
        if (tb) {
          setLock(tb);
          S.turretTX = clampX(laneX(tb.lane));
          ptr.lockTap = true;
        } else {
          S.lockId = 0;
          S.turretTX = clampX((lx - G.cx) / (G.f / G.zNear));
        }
      } else {
        S.turretTX = clampX((lx - G.cx) / (G.f / G.zNear));
      }
      try { el.cv.setPointerCapture(e.pointerId); } catch (err) {}
      el.cv.classList.add('grabbing');
    }, { passive: false });

    el.cv.addEventListener('pointermove', function (e) {
      if (!ptr || e.pointerId !== ptr.id || !S) return;
      e.preventDefault();
      var r = el.cv.getBoundingClientRect();
      var lx = (e.clientX - r.left) * (W / Math.max(1, r.width));
      var dx = lx - ptr.last;
      ptr.last = lx;
      ptr.moved += Math.abs(lx - ptr.start);
      if (ptr.moved > 7 && S.lockId) { S.lockId = 0; ptr.lockTap = false; }
      S.turretTX = clampX(S.turretTX + dx);
      S.turretX = clampX(S.turretX + dx);
    }, { passive: false });

    function endPtr(e) {
      if (!ptr || (e && e.pointerId !== ptr.id)) return;
      ptr = null;
      el.cv.classList.remove('grabbing');
    }
    el.cv.addEventListener('pointerup', endPtr);
    el.cv.addEventListener('pointercancel', endPtr);
    el.cv.addEventListener('lostpointercapture', function (e) { if (ptr) endPtr(e); });
    el.cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    el.wbtns.forEach(function (btn) {
      btn.addEventListener('click', function () { selectPrime(+btn.getAttribute('data-prime')); });
    });

    /* 머지 슬롯도 톡하면 지금 상태를 바로 알려 준다 — 빈 탭으로 끝나지 않게 */
    if (el.mergeSlot) {
      el.mergeSlot.addEventListener('click', function () {
        if (!S || S.done) return;
        SFX.play('tick');
        if (S.mergeReady) toast(S.mergeReady + '² 탄 장전됨 — 다음 탄이 두 번 나눕니다', 2200);
        else toast('같은 소수 2연속 적중하면 2² 탄이 장전됩니다 (지금 ' + (S.chain || 0) + '/2)', 2600);
      });
    }

    document.addEventListener('keydown', function (e) {
      if (el.help.classList.contains('on')) {
        if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); closeHelp(); }
        return;
      }
      var k = e.key;
      if (paused) {
        if (k === 'm' || k === 'M') { toggleSound(); return; }
        if (k === 'Escape' || k === 'Enter' || k === ' ') { e.preventDefault(); setPaused(false); }
        return;
      }
      if (screen === 'play' && S && !S.done) {
        if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); keys.left = true; }
        if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault(); keys.right = true; }
        if (/^[1-5]$/.test(k)) {
          e.preventDefault();
          var map = [2, 3, 5, 7, 11];
          selectPrime(map[+k - 1]);
        }
      }
      if (k === 'm' || k === 'M') toggleSound();
      if (k === 'Escape') {
        if (screen === 'play') setPaused(true);
        else if (screen === 'intro' || screen === 'clear' || screen === 'report') show('title');
      }
      if (k === 'Enter') {
        if (screen === 'title') { SFX.unlock(); startCampaign(0, true); }
        else if (screen === 'intro') startFromIntro();
        else if (screen === 'clear') nextStage();
      }
    });
    document.addEventListener('keyup', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
    });
    global.addEventListener('blur', function () { keys.left = false; keys.right = false; });

    function onResize() {
      setAppHeight();
      if (screen === 'play') sizeCabinet();
      if (screen === 'title') resizeTitle();
    }
    global.addEventListener('resize', onResize);
    global.addEventListener('orientationchange', function () { setTimeout(onResize, 220); });
    if (global.visualViewport) global.visualViewport.addEventListener('resize', onResize);
    if (global.ResizeObserver && el.cabinet) {
      new ResizeObserver(function () { if (screen === 'play') sizeCabinet(); }).observe(el.cabinet);
    }

    el.btnSound.addEventListener('click', toggleSound);
    el.btnSound2.addEventListener('click', toggleSound);
    el.btnHow.addEventListener('click', openHelp);
    if (el.btnGuide) el.btnGuide.addEventListener('click', openHelp);
    if (el.pauseGuide) el.pauseGuide.addEventListener('click', openHelp);
    el.helpClose.addEventListener('click', closeHelp);
    el.help.addEventListener('click', function (e) { if (e.target === el.help) closeHelp(); });

    /* ---- 일시정지 카드 ---- */
    el.pauseResume.addEventListener('click', function () { setPaused(false); });
    el.pauseRestart.addEventListener('click', function () {
      setPaused(false);
      if (!S) return show('title');
      SFX.play('start');
      if (S.mode === 'campaign') startCampaign(S.stageIdx, true);
      else startMode(S.mode);
    });
    el.pauseQuit.addEventListener('click', function () { setPaused(false); exitPlay(); });
    el.pause.addEventListener('click', function (e) { if (e.target === el.pause) setPaused(false); });
    /* 탭을 벗어나면(교실에서 화면 전환) 자동으로 멈춘다 */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && screen === 'play' && S && !S.done && !paused) setPaused(true);
    });

    el.start.addEventListener('click', function () { SFX.unlock(); SFX.play('start'); startCampaign(0, true); });
    el.cont.addEventListener('click', function () { SFX.unlock(); SFX.play('click'); startCampaign(save.stage || 0, true); });
    el.ta.addEventListener('click', function () { SFX.unlock(); SFX.play('start'); startMode('timeattack'); });
    el.end.addEventListener('click', function () { SFX.unlock(); SFX.play('start'); startMode('endless'); });
    el.reset.addEventListener('click', function () {
      if (!confirm('이 기기의 기록(최고 점수·오개념)을 지울까요?')) return;
      SAVE.reset(SAVE_KEY);
      save = SAVE.read(SAVE_KEY, DEFAULTS);
      refreshTitleBest();
      toast('기록을 지웠어요');
    });

    el.introGo.addEventListener('click', startFromIntro);
    el.introBack.addEventListener('click', function () { show('title'); });
    el.home.addEventListener('click', function () { setPaused(true); });
    el.clearNext.addEventListener('click', nextStage);
    el.clearReport.addEventListener('click', function () {
      if (S) {
        var acc = S.stat.total ? S.stat.firstTry / S.stat.total : 0;
        renderReport('campaign', acc, gradeFor('campaign', acc, S.score, false), false);
        show('report');
      }
    });
    el.clearHome.addEventListener('click', function () { show('title'); });
    el.reportAgain.addEventListener('click', function () {
      if (!S) return show('title');
      if (S.mode === 'campaign') startCampaign(S.finishedAll ? 0 : S.stageIdx, true); else startMode(S.mode);
    });
    el.reportStage.addEventListener('click', function () { show('title'); });
    el.reportHome.addEventListener('click', function () { global.location.href = '../'; });
    el.teacher.addEventListener('click', function () {
      document.body.classList.toggle('teacher');
      el.teacher.textContent = document.body.classList.contains('teacher') ? '교사용 끄기' : '교사용 크게 보기';
    });
  }

  function toggleSound() {
    var on = SFX.toggle();
    el.btnSound.textContent = on ? '🔊' : '🔇';
    el.btnSound2.textContent = on ? '🔊' : '🔇';
    if (on) toast('소리 켜짐');
  }

  function startFromIntro() {
    SFX.unlock(); SFX.play('start');
    if (!S) return show('title');
    enterStage(S.introIdx);
    show('play');
    S.turretX = 0; S.turretTX = 0;
    S.fireT = 0.35;
  }

  function nextStage() {
    /* 클리어 화면에서만 동작 — '다음' 연타로 스테이지를 건너뛰지 않게 */
    var on = document.querySelector('.screen.on');
    if (on && on.dataset.screen !== 'clear') return;
    if (!S) return show('title');
    var next = S.stageIdx + 1;
    if (next >= D.STAGES.length) return endRun('campaign');
    startCampaign(next, false);
  }

  function exitPlay() {
    if (!S) return show('title');
    if (S.mode === 'campaign') {
      if (S.phase !== 'done' && S.stat.total > 0) { accrueMisses(S.stat.misses); saveNow(); }
      /* 판을 떠날 때 피버·타이머 같은 판 전용 표시를 남기지 않는다 */
      clearPlayChrome();
      show('title');
    } else {
      if (!S.done) endRun(S.mode); else show('title');
    }
  }

  function refreshTitleBest() {
    var parts = [];
    if (save.best.score > 0) parts.push('스테이지 ' + save.best.score.toLocaleString() + '점' + (save.best.grade ? ' (' + save.best.grade + ')' : ''));
    if (save.timeattack.score > 0) parts.push('타임어택 ' + save.timeattack.score.toLocaleString() + '점');
    if (save.endless.score > 0) parts.push('무한 ' + save.endless.score.toLocaleString() + '점');
    el.titleBest.innerHTML = parts.length ? '최고 기록 — ' + parts.join(' · ') : '아직 기록이 없어요 · 첫 판을 열어 보세요';
    el.cont.style.display = (save.stage > 0 || save.cleared || save.best.score > 0) ? '' : 'none';
    el.cont.textContent = save.stage > 0 ? '이어하기 · ' + (save.stage + 1) + '단계' : '이어하기';
  }

  /* ------------------------------------------------------------------ loop */
  var last = 0;
  function frame(t) {
    var dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
    last = t;
    if (screen === 'play' && S) {
      if (!G.img && Art && Art.ready(W, H)) layoutScene();
      if (!paused && !helpOpen) update(dt);
      drawPlay(t / 1000);
    } else if (screen === 'title') {
      drawTitle(t / 1000);
    }
    requestAnimationFrame(frame);
  }

  function setAppHeight() {
    var h = (global.visualViewport && global.visualViewport.height) || global.innerHeight;
    document.documentElement.style.setProperty('--app-h', h + 'px');
  }

  function init() {
    cacheDom();
    cv = el.cv;
    SFX.setEnabled(SFX.enabled());
    el.btnSound.textContent = SFX.enabled() ? '🔊' : '🔇';
    el.btnSound2.textContent = SFX.enabled() ? '🔊' : '🔇';
    setAppHeight();
    bindInput();
    refreshTitleBest();
    resizeTitle();
    requestAnimationFrame(function (t) { last = t; requestAnimationFrame(frame); });
  }

  /* 개발·검증용 최소 핸들 (게임 동작에는 관여하지 않음) */
  global.PickleUnit1 = {
    state: function () { return S; },
    geom: function () { return G; },
    data: D,
    start: function (mode, stage) {
      if (!mode || mode === 'campaign') startCampaign(stage || 0, true); else startMode(mode);
    },
    begin: function () { startFromIntro(); },
    prime: selectPrime,
    aim: function (lane) { if (S) { S.turretTX = laneX(lane); S.turretX = laneX(lane); } },
    shoot: function (p, merged) { if (S) { if (p) S.prime = p; pushBullet(S.prime, !!merged); } },
    hit: function (prime) {
      if (!S) return null;
      var b = null;
      for (var i = 0; i < S.blocks.length; i++) if (!b || S.blocks[i].z < b.z) b = S.blocks[i];
      if (!b) return null;
      hitBlock(b, prime || S.prime, false, blockGeom(b).x);
      return { n: b.n, z: Math.round(b.z) };
    },
    spawn: function (n, lane) { if (S) spawnBlock(n, lane === undefined ? 1 : lane); },
    blocks: function () { return S ? S.blocks.map(function (b) { return { n: b.n, z: Math.round(b.z), lane: b.lane, f: JSON.parse(JSON.stringify(b.f)) }; }) : null; },
    skipRound: function () {
      if (!S) return;
      S.queue = []; S.spawned = S.limit;
      S.blocks.forEach(function (b) { b.dying = 0.01; });
    },
    boss: function () { if (S && S.mode === 'campaign') { S.queue = []; S.spawned = S.limit; S.blocks.forEach(function (b) { b.dying = 0.01; }); startBoss(); } },
    bossInfo: function () {
      if (!S || !S.boss) return null;
      var b = S.boss;
      return { hp: b.hp, maxHp: b.maxHp, idx: b.idx, cur: b.cur, slots: b.slots.slice(), filled: b.filled.slice(), t: Math.round(b.t * 10) / 10 };
    },
    bossShoot: function (p) { if (S && S.boss) bossTry(p, false, G.cx); },
    timeScale: function (v) { S && (S.speed = v); }
  };

  /* 허브의 '바로 도전' 카드: ?mode=ta / ?mode=endless 로 들어오면 그 모드로 바로 시작 */
  function startFromQuery() {
    var m = '';
    try { m = (new URLSearchParams(window.location.search).get('mode') || '').toLowerCase(); } catch (e) { m = ''; }
    if (m === 'ta' || m === 'timeattack') { startMode('timeattack'); }
    else if (m === 'endless') { startMode('endless'); }
  }
  function bootAll() { init(); startFromQuery(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAll);
  else bootAll();
})(window);
