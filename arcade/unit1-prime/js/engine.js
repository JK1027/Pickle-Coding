/* ==========================================================================
   1단원 · 소인수분해 — 소수 칼날 · 슬라이스 (Prime Blade)
   engine.js — 실시간 슬라이스 액션. 수정이 공중으로 솟고, 소수 칼날로 직접 벤다.
   · 조작: 마우스/터치 스와이프 · 숫자키 1~5 로 칼날 교체 · 방향키+Enter 키보드 플레이
   · 규칙: 나누어떨어지는 소수로 베면 수정이 갈라지고 남은 수가 다시 솟는다
   · 함정: 금빛 소수 수정·1 수정은 베면 안 된다 (통과 보너스)
   · 보스: 거대 수정의 방패 코어를 제한 시간 안에 소수 칼날로 연달아 벤다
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
    version: 2,
    stage: 0,
    cleared: false,
    best: { score: 0, grade: '', accuracy: 0, combo: 0, stage: 0 },
    timeattack: { score: 0, grade: '', accuracy: 0 },
    endless: { score: 0, grade: '', waves: 0, accuracy: 0 },
    challenge: { score: 0, grade: '', rounds: 0 },
    misses: {},
    lastPrime: 2,
    updatedAt: ''
  };
  var save = SAVE.read(SAVE_KEY, DEFAULTS);

  /* --------------------------------------------------------------- helpers */
  function $(s) { return document.querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return !(v >= a) ? a : (v > b ? b : v); } /* NaN도 하한으로 — NaN 전파 차단 */
  function fin(v, d) { return (typeof v === 'number' && isFinite(v)) ? v : d; }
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
  function disp(n) { return String(n).replace(/-/g, '−'); }
  function comma(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  var FONT = 'Pretendard, "Noto Sans KR", "Apple SD Gothic Neo", system-ui, -apple-system, sans-serif';
  var MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

  /* ------------------------------------------------------------------- dom */
  var el = {};
  function cacheDom() {
    el.screens = $$('.screen');
    el.start = $('#btn-start'); el.cont = $('#btn-continue');
    el.ta = $('#btn-timeattack'); el.end = $('#btn-endless'); el.ch = $('#btn-challenge');
    el.reset = $('#btn-reset'); el.titleBest = $('#title-best');
    el.btnHow = $('#btn-how'); el.btnSound = $('#btn-sound'); el.btnSound2 = $('#btn-sound2');
    el.introStep = $('#intro-step'); el.introDots = $('#intro-dots'); el.introBadge = $('#intro-badge');
    el.introName = $('#intro-name'); el.introConcept = $('#intro-concept'); el.introText = $('#intro-text');
    el.introTip = $('#intro-tip'); el.introRounds = $('#intro-rounds');
    el.introGo = $('#btn-intro-go'); el.introBack = $('#btn-intro-back');
    el.hudBadge = $('#hud-badge'); el.hudName = $('#hud-name'); el.hudDots = $('#hud-dots');
    el.hudLeft = $('#hud-left'); el.hudLeftN = $('#hud-left-n'); el.hudLeftT = $('#hud-left-t');
    el.hudLeftEm = $('#hud-left-em');
    el.hearts = $('#hud-hearts');
    el.comboChip = $('#hud-combo'); el.comboChipN = $('#hud-combo-n'); el.comboChipBar = $('#hud-combo-bar');
    el.bladeChip = $('#hud-blade'); el.bladeChipN = $('#hud-blade-n');
    el.bladeChipName = $('#hud-blade-name'); el.bladeChipBar = $('#hud-blade-bar');
    el.hud = $('.screen[data-screen="play"] .hud');
    el.score = $('#hud-score'); el.hudTime = $('#hud-time');
    el.home = $('#btn-home');
    el.prompt = $('#prompt');
    el.playHead = $('.play-head');
    el.cabinet = $('#cabinet'); el.wrap = $('#wrap'); el.cv = $('#cv');
    el.feed = $('#feed');
    el.bladeBar = $('#blade-bar'); el.bblades = $$('.blade');
    el.bladeHint = $('#blade-hint');
    el.clearBadge = $('#clear-badge'); el.clearTitle = $('#clear-title'); el.clearConc = $('#clear-conc');
    el.clearRows = $('#clear-rows'); el.clearNext = $('#btn-clear-next');
    el.clearReport = $('#btn-clear-report'); el.clearHome = $('#btn-clear-home');
    el.reportMount = $('#report-mount'); el.reportCert = $('#report-cert'); el.ribbon = $('#record-ribbon');
    el.reportBest = $('#report-best'); el.reportAgain = $('#btn-report-again');
    el.reportStage = $('#btn-report-stage'); el.reportHome = $('#btn-report-home'); el.teacher = $('#btn-teacher');
    el.help = $('#help'); el.helpClose = $('#btn-help-close');
    el.btnGuide = $('#btn-guide'); el.pauseGuide = $('#btn-pause-guide');
    el.helpScroll = $('#help-scroll'); el.helpStageSec = $('#help-stage-sec'); el.helpStageH = $('#help-stage-h');
    el.helpStageName = $('#help-stage-name');
    el.helpStageRows = $('#help-stage-rows'); el.helpBlades = $('#help-blades'); el.helpMiss = $('#help-miss');
    el.helpSub = $('#help-sub');
    el.pause = $('#pause'); el.pauseMeta = $('#pause-meta');
    el.pauseResume = $('#btn-pause-resume'); el.pauseRestart = $('#btn-pause-restart'); el.pauseQuit = $('#btn-pause-quit');
    el.wrong = $('#wrong'); el.wrongK = $('#wrong-k'); el.wrongTitle = $('#wrong-title');
    el.wrongQ = $('#wrong-q'); el.wrongNote = $('#wrong-note'); el.wrongNext = $('#wrong-next');
    el.wrongOk = $('#btn-wrong-ok'); el.wrongCount = $('#wrong-count');
    el.combo = $('#combo-pop'); el.toast = $('#toast');
    el.cvTitle = $('#cv-title');
    el.sideGuide = $('#side-guide'); el.sideGuideStage = $('#side-guide-stage');
    el.sideProgress = $('#side-progress'); el.sideRun = $('#side-run'); el.sideBlades = $('#side-blades');
  }

  var screen = 'title';
  function show(name) {
    screen = name;
    if (helpOpen) closeHelp();
    el.screens.forEach(function (s) { s.classList.toggle('on', s.getAttribute('data-screen') === name); });
    document.body.classList.toggle('playing', name === 'play');
    if (name !== 'play') { document.body.classList.remove('fever'); document.body.classList.remove('fever2'); }
    if (wrongState) closeWrongCard();
    if (name !== 'play' && el.pause) { paused = false; el.pause.classList.remove('on'); }
    if (name === 'play' && paused) { paused = false; if (el.pause) el.pause.classList.remove('on'); last = 0; }
    if (name === 'title') { resizeTitle(); refreshTitleBest(); }
    if (name === 'play') { requestAnimationFrame(function () { sizeCabinet(); }); }
    try {
      if (SFX.bgm) {
        if (name === 'title') SFX.bgm('title');
        else if (name === 'play') SFX.bgm(S && S.boss ? 'boss' : 'main');
        else if (name === 'intro') SFX.bgm('main');
        else SFX.bgm('result');
      }
    } catch (e) {}
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  /* ---------------------------------------------------------------- pause */
  var paused = false;
  var helpOpen = false;
  /* 오답 카드 상태(영역 D): '' | 'card'(확인 대기) | 'count'(3·2·1 재개 카운트다운).
     paused와 별개로 둔다 — Esc/Enter로 카운트다운 없이 재개되는 우회를 막기 위해서다. */
  var wrongState = '';
  var wrongTimer = null;
  var wrongCount = 0;
  function modeLabel(m) {
    if (m === 'campaign') return '스테이지';
    if (m === 'timeattack') return '60초 타임어택';
    if (m === 'endless') return '무한 슬라이스';
    if (m === 'challenge') return '함정 챌린지';
    return '슬라이스';
  }
  function pauseText() {
    if (!S || !el.pauseMeta) return;
    var label = S.mode === 'campaign'
      ? (S.stage ? S.stage.badge + ' ' + S.stage.name : '스테이지 모드')
      : (S.mode === 'challenge' ? '함정 ' + (S.roundIdx + 1) + '/5' : modeLabel(S.mode));
    var bits = [label, '점수 ' + comma(S.score)];
    if (S.mode === 'campaign' || S.mode === 'endless') bits.push('하트 ' + Math.max(0, S.hearts));
    if (S.mode === 'timeattack') bits.push('남은 시간 ' + Math.ceil(S.taLeft) + '초');
    el.pauseMeta.textContent = bits.join(' · ');
  }
  function setPaused(on) {
    if (on) {
      if (!S || S.done || screen !== 'play' || !el.pause || wrongState) return;
      pauseText();
      el.pause.classList.add('on');
      paused = true;
      stroke = null;
      if (el.cv) el.cv.classList.remove('grabbing');
      SFX.play('click');
      if (SFX.bgm) SFX.bgm('pause');
    } else {
      if (!paused) return;
      paused = false;
      if (el.pause) el.pause.classList.remove('on');
      last = 0;
      if (SFX.bgm) SFX.bgm('resume');
    }
  }

  /* -------------------------------------------------------------- viewport */
  var cv, ctx, W = 0, H = 0, DPR = 1;
  var shadowK = 1;            /* 프레임이 느리면 0으로 내려 shadowBlur 비용을 끈다 (frame에서 조절) */
  var bgGrad = null, bgGradKey = '';
  var REDUCED = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var TC, TX, TW = 0, TH = 0, TDPR = 1;
  var bgRect = { x: 0, y: 0, w: 0, h: 0 };
  var motes = [];

  function isWide() {
    var w = global.innerWidth || 0, h = global.innerHeight || 0;
    return (w >= 1024 && w > h) || (w >= 768 && w > h * 1.15);
  }
  function sizeCabinet() {
    if (!el.cabinet || screen !== 'play') return;
    var r = el.cabinet.getBoundingClientRect();
    var wide = isWide();
    var maxW = r.width, maxH = r.height;
    if (!(maxW > 40) || !(maxH > 40)) return;
    var AR;
    if (wide) AR = clamp(maxW / maxH, 1.30, 1.74);
    else if (maxW >= 560) AR = clamp(maxW / maxH, 0.60, 0.84);
    else AR = clamp(maxW / maxH, 0.50, 0.68);
    var w = Math.min(maxW, maxH * AR);
    var h = w / AR;
    if (!(w > 40)) return;
    el.wrap.style.width = w.toFixed(2) + 'px';
    el.wrap.style.height = h.toFixed(2) + 'px';
    if (el.playHead) el.playHead.style.width = Math.min(w, 820).toFixed(2) + 'px';
    if (el.hud) {
      el.hud.style.width = Math.min(w, 760).toFixed(2) + 'px';
      el.hud.classList.toggle('narrow', w < 400);
    }
    if (el.bladeBar) el.bladeBar.style.width = Math.min(w, 700).toFixed(2) + 'px';
    resizePlay(w, h);
  }
  function resizePlay(cw, ch) {
    var r = el.wrap.getBoundingClientRect();
    var w = cw || r.width, h = ch || r.height;
    if (!w || !h) return;
    DPR = Math.min(1.6, global.devicePixelRatio || 1);
    W = Math.round(w); H = Math.round(h);
    el.cv.width = Math.round(W * DPR); el.cv.height = Math.round(H * DPR);
    ctx = el.cv.getContext('2d');
    if (!ctx) return;
    bgGrad = null;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    buildMotes();
    if (Art && Art.ready(W, H)) layoutBg();
    if (S) rescueBlocks();
  }
  function layoutBg() {
    var im = Art.pickBg(W, H);
    if (!im || !im.naturalWidth) { bgRect = { x: 0, y: 0, w: W, h: H }; return; }
    var s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
    var w = im.naturalWidth * s, h = im.naturalHeight * s;
    bgRect = { x: (W - w) / 2, y: (H - h) / 2, w: w, h: h };
  }
  function buildMotes() {
    motes = [];
    var n = Math.round(clamp(W * H / 16000, 26, 70));
    for (var i = 0; i < n; i++) {
      motes.push({
        x: rnd(0, W), y: rnd(0, H), r: rnd(0.7, 2.4),
        vy: rnd(-14, -3), vx: rnd(-6, 6), a: rnd(0.15, 0.6), ph: rnd(0, 6.28)
      });
    }
  }
  /* 창 크기가 바뀌어도 수정이 화면 밖에 남지 않게 */
  function rescueBlocks() {
    if (!S) return;
    S.blocks.forEach(function (b) {
      b.r = blockRadius(b);
      if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.6; }
      if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * 0.6; }
      if (b.y < b.r) b.y = b.r;
    });
  }

  /* ------------------------------------------------------------------ run */
  var MODES = {
    campaign: { label: '스테이지', tag: 'CAMPAIGN' },
    timeattack: { label: '60초 타임어택', tag: '60S ATTACK' },
    endless: { label: '무한 슬라이스', tag: 'ENDLESS' },
    challenge: { label: '함정 챌린지', tag: 'CHALLENGE' }
  };

  var S = null;
  var stroke = null;
  var strokeSeq = 0;

  function statRow() {
    if (!S) return { badge: '', name: '', total: 0, firstTry: 0 };
    if (!S.stat.row) S.stat.row = { badge: '', name: '', total: 0, firstTry: 0 };
    return S.stat.row;
  }
  function resetStageStat(idx) {
    if (!S) return;
    var label;
    if (S.mode === 'campaign') label = { badge: D.STAGES[idx].badge, name: D.STAGES[idx].name };
    else if (S.mode === 'challenge') label = { badge: '◆', name: '함정 ' + (idx + 1) };
    else label = { badge: '◆', name: MODES[S.mode].label };
    var row = { badge: label.badge, name: label.name, total: 0, firstTry: 0 };
    S.stat.row = row;
    var exists = false;
    for (var i = 0; i < S.stat.rows.length; i++) {
      if (S.stat.rows[i].badge === row.badge && S.stat.rows[i].name === row.name) { S.stat.rows[i] = row; exists = true; break; }
    }
    if (!exists) S.stat.rows.push(row);
  }

  function newRun(mode) {
    return {
      mode: mode,
      stageIdx: 0, stage: null, roundIdx: 0,
      score: 0, combo: 0, comboT: 0, comboMax: 2.6, maxCombo: 0, fever: 0,
      bladeCharge: 0, bladeTier: 0, bladeMax: 0, bladeGlow: 0, bladeDropAt: -9,
      hearts: 3, maxHearts: 3, heartsDrawn: -1,
      blocks: [], queue: [], spawned: 0, limit: 0,
      stat: { total: 0, firstTry: 0, rows: [], misses: {}, row: null, attempts: 0, good: 0 },
      elapsed: 0, taLeft: 60, wave: 1, waveT: 0, gapT: 0, gap: 1.2, flight: 1.9,
      wavePend: 0, wavePlan: [],
      phase: 'fly', boss: null, done: false, finishedAll: false,
      prime: [2, 3, 5, 7, 11].indexOf(save.lastPrime) >= 0 ? save.lastPrime : 2,
      blades: [2, 3, 5, 7, 11],
      pending: null,
      freeze: 0, shake: 0, flash: 0, flashCol: '255,255,255',
      shards: [], parts: [], floats: [], rings: [], orbs: [], pops: [], slashes: [], trail: [],
      chainFx: null,   /* 소인수 사슬 연출 — 가장 최근에 벤 수정의 누적 */
      targetIdx: 0, kbMode: false, firstCut: false, hintT: 0, sinceSpawn: 0,
      challengeFails: 0,
      wrongCardAt: {}   /* 영역 D: 오개념 코드 → 카드를 연 시점의 정답 베기 수(S.stat.good) */
    };
  }

  function startCampaign(idx, fresh) {
    var prev = (!fresh && S && S.mode === 'campaign' && !S.done) ? S : null;
    S = newRun('campaign');
    if (prev) {
      S.score = prev.score;
      S.maxCombo = prev.maxCombo;
      S.bladeCharge = prev.bladeCharge || 0;
      S.bladeTier = prev.bladeTier || 0;
      S.bladeMax = prev.bladeMax || 0;
      S.bladeGlow = prev.bladeGlow || 0;
      S.elapsed = prev.elapsed;
      S.stat = prev.stat;
    }
    enterStage(idx);
    beginStageIntro(idx);
    show('intro');
  }
  function enterStage(idx) {
    S.stageIdx = clamp(idx, 0, D.STAGES.length - 1);
    S.stage = D.STAGES[S.stageIdx];
    S.blades = S.stage.blades.slice();
    if (S.blades.indexOf(S.prime) < 0) S.prime = S.blades[0];
    resetStageStat(S.stageIdx);
    S.queue = S.stage.list.slice();
    S.phase = 'fly';
    S.maxHearts = 5;
    S.hearts = 5;
    S.gap = S.stage.gap;
    S.flight = S.stage.flight;
    S.blocks = [];
    S.boss = null;
    S.spawned = 0;
    S.combo = 0; S.comboT = 0; S.comboMax = 2.6; S.fever = 0;
    S.wavePend = 0; S.wavePlan = []; S.gapT = 0.3;
    S.freeze = 0; S.shake = 0;
    syncFever();
  }
  function beginStageIntro(idx) {
    S.stageIdx = clamp(idx, 0, D.STAGES.length - 1);
    S.stage = D.STAGES[S.stageIdx];
    var st = S.stage;
    el.introStep.textContent = (S.stageIdx + 1) + ' / ' + D.STAGES.length;
    el.introDots.innerHTML = D.STAGES.map(function (s, i) {
      return '<i class="idot ' + (i < S.stageIdx ? 'done' : i === S.stageIdx ? 'on' : '') + '"></i>';
    }).join('');
    el.introBadge.textContent = st.badge;
    el.introName.textContent = st.name;
    el.introConcept.innerHTML = st.concept;
    el.introText.innerHTML = st.intro;
    el.introTip.innerHTML = st.tip;
    el.introRounds.innerHTML = '수정 ' + countComposites(S.queue) + ' · 보스 ' + st.boss.layers.length + '층 · ' + st.minutes;
  }

  function startMode(mode) {
    S = newRun(mode);
    if (mode === 'timeattack') {
      S.taLeft = 60; S.gap = 0.85; S.flight = 1.95; S.hearts = 0;
      resetStageStat(0);
      S.queue = [];
    } else if (mode === 'endless') {
      S.gap = 1.25; S.flight = 2.05; S.hearts = 3; S.maxHearts = 3;
      resetStageStat(0);
      S.queue = [];
    } else if (mode === 'challenge') {
      S.roundIdx = 0; S.gap = 1.3; S.flight = 2.05; S.hearts = 3; S.maxHearts = 3;
      resetStageStat(0);
      S.queue = buildQueue(D.CHALLENGE[0].list, D.CHALLENGE[0].list.length, false);
    }
    S.blocks = []; S.phase = 'fly';
    syncFever();
    show('play');
    sizeCabinet();
    setPrompt();
    toast(mode === 'timeattack' ? '60초! 수정을 최대한 많이 베세요' : (mode === 'endless' ? '하트 3개 — 버티는 만큼 점수' : '실수 1회면 끝 — 함정 5라운드'), 2400);
  }

  function buildQueue(list, count, endless) {
    var out = [];
    if (endless) {
      for (var i = 0; i < count; i++) out.push(poolEntry(i));
      return out;
    }
    var src = list.slice();
    while (out.length < count) {
      var chunk = shuffle(src.slice());
      for (var k = 0; k < chunk.length && out.length < count; k++) out.push(chunk[k]);
    }
    return out;
  }
  function poolEntry(i) {
    var tier = i < 6 ? 0 : (i < 14 ? 1 : (i < 24 ? 2 : 3));
    var cands = D.POOL.filter(function (r) { return r.tier <= tier && r.n > 1; });
    if (!cands.length) cands = D.POOL;
    return pick(cands).entry;
  }
  function countComposites(list) {
    return list.filter(function (e) {
      if (e && typeof e === 'object') return true;
      return e > 1 && !D.isPrime(e);
    }).length;
  }

  /* ---------------------------------------------------------------- blocks */
  function blockRadius(b) {
    var base = clamp(Math.min(W, H) * 0.10, 27, 58);
    var long = b.kind === 'plain' ? (S && S.stage && S.stage.showExpo ? 1 : 0) : 1;
    if (long) base *= 0.92;
    return base;
  }

  function makeBlock(entry) {
    var b;
    if (entry && typeof entry === 'object') {
      var t = entry.kind === 'gcd' ? D.gcd(entry.a, entry.b) : D.lcm(entry.a, entry.b);
      b = {
        kind: entry.kind, a: entry.a, b: entry.b, n: t,
        f: D.factorize(t).f, need: D.needOf(entry.kind, entry.a, entry.b)
      };
      b.isPrime = false; b.isOne = false;
      b.fa = D.factorize(entry.a).f; b.fb = D.factorize(entry.b).f;
    } else {
      b = { kind: 'plain', n: entry, f: D.factorize(entry).f, need: null };
      b.isPrime = D.isPrime(entry);
      b.isOne = entry === 1;
    }
    b.id = ++seq;
    b.orig = b.n;
    b.chain = [];   /* 지금까지 베어 낸 소인수 (벤 순서) */
    b.chainTotal = b.kind === 'plain' ? D.factorsOf(b.orig).length : needCount(b.need);
    b.attempted = false;
    b.cutBy = 0;
    b.stroke = 0;
    b.state = 'alive';
    b.remT = 0;
    b.flash = 0;
    b.hitT = 0;
    b.primeTouched = false;
    b.r = blockRadius(b);
    b.scale = 0.2;
    b.rot = rnd(-0.35, 0.35);
    b.rotV = rnd(-0.5, 0.5);
    return b;
  }
  var seq = 0;

  function faceText(b) {
    if (S && S.stage && S.stage.showExpo && b.kind === 'plain') {
      return D.expo(b.f);
    }
    return disp(b.n);
  }

  /* [C] 동시 수정 웨이브 — 큐 순서·함정 비율은 그대로, 등장 묶음과 자리만 바꾼다 */
  function waveTarget() {
    if (!S) return 3;
    if (S.mode === 'timeattack') return S.elapsed < 15 ? 4 : 5;
    if (S.mode === 'endless') return S.wave <= 1 ? 3 : (S.wave === 2 ? 4 : 5);
    if (S.mode === 'challenge') return S.roundIdx < 2 ? 2 : 3;
    var total = S.spawned + S.queue.length;
    var prog = total > 0 ? S.spawned / total : 0;
    if (S.stageIdx === 0) return prog < 0.35 ? 2 : 3;
    if (S.stageIdx === 1) return prog < 0.30 ? 3 : 4;
    if (S.stageIdx === 2) return prog < 0.25 ? 3 : (prog < 0.55 ? 4 : 5);
    return prog < 0.35 ? 3 : 4; /* ④ 거듭제곱 읽기 · ⑤ 관계 판단은 4개 상한 */
  }
  function entryIsTrap(entry) {
    return typeof entry === 'number' && (entry === 1 || D.isPrime(entry));
  }
  /* 웨이브 비행 시간 — 동시 개수가 늘수록 길게, 뒤 순서일수록 조금 더 길게(마감 분산) */
  function waveFlight(target, idx) {
    var scale = target <= 2 ? 1.12 : (target === 3 ? 1.30 : (target === 4 ? 1.45 : 1.58));
    if (S.mode === 'campaign' && S.stageIdx === 3) scale *= 1.08; /* 거듭제곱 읽기 시간 */
    if (S.mode === 'campaign' && S.stageIdx === 4) scale *= 1.15; /* GCD·LCM 판단 시간 */
    return clamp(fin(S.flight, 1.9), 0.6, 4) * scale * (1 + idx * 0.07);
  }
  /* 자리 배정 — 소수·1 함정은 가장자리 슬롯, 합성수는 안쪽 슬롯(한 붓에 함정까지 긁는 억울함 방지) */
  function planWave(n, target) {
    var slots = { 1: [0.5], 2: [0.30, 0.70], 3: [0.20, 0.50, 0.80],
      4: [0.16, 0.39, 0.61, 0.84], 5: [0.13, 0.32, 0.50, 0.68, 0.87] }[n] || [0.5];
    var peakYs = [0.30, 0.20, 0.36, 0.24, 0.40];
    var entries = S.queue.slice(0, n);
    var edge = [slots[0], slots[slots.length - 1]];
    var inner = shuffle(slots.slice(1, -1).slice());
    var plan = [];
    var ei = 0;
    for (var i = 0; i < n; i++) {
      var fx;
      if (entryIsTrap(entries[i]) && ei < edge.length) fx = edge[ei++];
      else if (inner.length) fx = inner.shift();
      else fx = edge[ei++ % edge.length];
      plan.push({
        peakX: clamp(W * fx + rnd(-W * 0.03, W * 0.03), 30, Math.max(31, W - 30)),
        peakY: H * peakYs[i % peakYs.length],
        flightT: waveFlight(target || n, i)
      });
    }
    return plan;
  }

  function spawnBlock(entry, opt) {
    var b = makeBlock(entry);
    var peakX, peakY, T, x0;
    if (opt) {
      /* 웨이브 등장 — 자기 레인 아래에서 솟아 궤적이 서로 교차하지 않는다 */
      peakX = fin(opt.peakX, W / 2); peakY = fin(opt.peakY, H * 0.3);
      T = clamp(fin(opt.flightT, 1.9), 0.6, 6) * rnd(0.97, 1.03);
      x0 = clamp(peakX + rnd(-W * 0.10, W * 0.10), b.r, Math.max(b.r + 1, W - b.r));
    } else {
      var side = Math.random() < 0.5 ? -1 : 1;
      x0 = side < 0 ? -b.r * 0.8 : W + b.r * 0.8;
      peakX = rnd(W * 0.22, W * 0.78);
      if (Math.abs(peakX - W / 2) > W * 0.34) peakX = W / 2 + (peakX - W / 2) * 0.7;
      peakY = rnd(H * 0.16, H * 0.40);
      T = clamp(fin(S.flight, 1.9), 0.6, 4) * rnd(0.94, 1.08);
    }
    var peakH = Math.max(90, H + b.r - peakY);
    var tPeak = T / 2;
    var g = 8 * peakH / (T * T);
    b.x = x0; b.y = H + b.r;
    b.vx = (peakX - x0) / tPeak;
    b.vy = -g * tPeak;
    b.g = g;
    b.bornAt = S.elapsed;
    b.spinSeed = rnd(0, 6.28);
    S.blocks.push(b);
    S.spawned++;
    return b;
  }

  function updateSpawn(dt) {
    if (!S || S.phase !== 'fly') return;
    var target = waveTarget();
    if (S.mode === 'timeattack' || S.mode === 'endless') {
      while (S.queue.length < target + 2) {
        S.queue.push(poolEntry(S.spawned + S.queue.length));
        if (S.mode === 'timeattack' && Math.random() < 0.16) S.queue.push(1);
      }
    }
    if (!S.queue.length) {
      if (aliveCount() === 0 && S.wavePend === 0) {
        if (S.mode === 'campaign') startBoss();
        else if (S.mode === 'challenge') nextChallengeRound();
      }
      return;
    }
    S.gapT -= dt;
    if (aliveCount() === 0 && S.gapT > 0.25) S.gapT = 0.25; /* 빈 화면 방지 */
    if (S.wavePend === 0) {
      /* 새 웨이브 시작 조건 — 판단이 무거운 ④⑤·함정은 1개 이하로 비었을 때만,
         그 외에는 target-2 이하에서 보충해 동시 개수를 유지한다(겹쳐 쌓지는 않음) */
      var careful = S.mode === 'challenge' || (S.mode === 'campaign' && S.stageIdx >= 3);
      var threshold = target <= 2 ? 0 : (careful ? 1 : target - 2);
      if (S.gapT > 0 || aliveCount() > threshold) return;
      var size = Math.min(S.queue.length, target - aliveCount());
      if (size <= 0) return;
      S.wavePlan = planWave(size, target);
      S.wavePend = size;
      S.gapT = 0;
    }
    if (S.gapT <= 0 && aliveCount() < 6) {
      spawnBlock(S.queue.shift(), S.wavePlan.shift());
      S.wavePend--;
      /* 웨이브 안에서는 0.24~0.36초 간격으로 잇달아, 웨이브 사이에는 숨 고르기 */
      S.gapT = S.wavePend > 0 ? rnd(0.24, 0.36) : clamp(S.gap * 0.5, 0.55, 0.85);
    }
  }
  function aliveCount() {
    if (!S) return 0;
    var n = 0;
    for (var i = 0; i < S.blocks.length; i++) if (S.blocks[i].state === 'alive' || S.blocks[i].state === 'remnant') n++;
    return n;
  }

  function updateBlocks(dt) {
    var keep = [];
    for (var i = 0; i < S.blocks.length; i++) {
      var b = S.blocks[i];
      if (!isFinite(b.x + b.y + b.vx + b.vy + b.g + b.r)) continue; /* NaN 블록은 버린다 */
      b.flash = Math.max(0, b.flash - dt * 4);
      b.hitT = Math.max(0, b.hitT - dt);
      b.scale = lerp(b.scale, 1, Math.min(1, dt * 12));
      if (b.state === 'remnant') {
        b.remT -= dt;
        if (b.x < b.r) b.x = b.r;
        if (b.x > W - b.r) b.x = W - b.r;
        if (b.remT <= 0) { finishBlock(b); continue; }
        keep.push(b);
        continue;
      }
      if (b.vy < 0 && b.y < H * 0.06) b.vy = Math.max(b.vy, 0); /* HUD 쪽으로 솟지 않게 */
      b.vy += b.g * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rot += b.rotV * dt;
      if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.55; b.rotV = -b.rotV * 0.7; }
      if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * 0.55; b.rotV = -b.rotV * 0.7; }
      if (b.y > H + b.r * 1.5 && b.vy > 0) { exitBlock(b); continue; }
      keep.push(b);
    }
    S.blocks = keep;
  }

  function exitBlock(b) {
    if (b.state !== 'alive') return;
    if (b.isOne) {
      bladeGain(1);
      addScore(30 * bladeBonus());
      floatText(b.x, b.y - b.r * 0.8, '1은 소수가 아니에요 +30', '#bfe9ff', 13);
      SFX.play('primePass');
      return;
    }
    if (b.isPrime) {
      if (!b.primeTouched) {
        bladeGain(1);
        addScore(45 * bladeBonus());
        floatText(b.x, b.y - b.r * 0.8, '소수 그대로! +45', '#ffd873', 13);
        SFX.play('primePass');
      }
      return;
    }
    var code = b.kind === 'lcm' ? 'lcm-missing' : (b.kind === 'gcd' ? 'left-composite' : 'missed');
    noteMiss(code);
    S.combo = 0; S.comboT = 0;
    bladeDrop();
    shake(9);
    SFX.play('leak');
    showFeed(code);
    hurt();
  }

  function hurt() {
    if (S.mode === 'timeattack') return;
    if (S.mode === 'challenge') { failChallenge('missed'); return; }
    S.hearts--;
    popHearts();
    if (S.hearts <= 0) {
      S.hearts = 0;
      endRun(S.mode);
    }
  }

  /* --------------------------------------------------------------- slicing */
  function segCircle(x1, y1, x2, y2, cx, cy, r) {
    var dx = x2 - x1, dy = y2 - y1;
    var l2 = dx * dx + dy * dy;
    var t = l2 > 0 ? ((cx - x1) * dx + (cy - y1) * dy) / l2 : 0;
    t = clamp(t, 0, 1);
    var px = x1 + dx * t, py = y1 + dy * t;
    var ddx = px - cx, ddy = py - cy;
    return (ddx * ddx + ddy * ddy) <= r * r;
  }

  function noteAttempt(b) {
    if (b.attempted) return false;
    b.attempted = true;
    var row = statRow();
    row.total++; S.stat.total++;
    return true;
  }
  function noteMiss(code) {
    if (!S) return;
    S.stat.misses[code] = (S.stat.misses[code] || 0) + 1;
  }

  function blade(p) { return D.BLADES[p] || D.BLADES[2] || { col: '#4fd7ff', rgb: '79,215,255' }; }

  /* 점(pip) 색 힌트 — ①에서만 scaffolding으로 허용하고, ②부터는 개수만 보여 준다 */
  function pipHint() { return !!(S && S.mode === 'campaign' && S.stageIdx === 0); }
  var PIP_NEUTRAL = '226,238,248';

  /* 소인수 사슬 — 베어 낸 소인수를 화면 위쪽 칩으로 쌓는다.
     색은 '이미 베어 낸' 소인수에만 입히므로 정답 누설이 아니다. */
  var chainReduced = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function expoOfFactors(factors) {
    var map = {};
    factors.forEach(function (p) { map[p] = (map[p] || 0) + 1; });
    return D.expo(map);
  }
  function chainShow(label, factors, total, done, finalPrime, result) {
    if (!S) return;
    var list = factors.slice();
    var finalIdx = -1;
    /* 마지막에 남은 소수는 베지 않고 확정된다 — 사슬 마지막 칸으로 채운다 */
    if (done && finalPrime && list.length < total) { list.push(finalPrime); finalIdx = list.length - 1; }
    var doneText = '';
    if (done && list.length) {
      var expo = expoOfFactors(list);
      doneText = label + ' = ' + expo;
      if (result && String(result) !== label && String(result) !== expo) {
        doneText = label + ' = ' + result + ' = ' + expo;
      }
    }
    S.chainFx = {
      label: label, factors: list, total: Math.max(total, list.length),
      done: !!done, finalIdx: finalIdx, doneText: doneText,
      t: 0, life: done ? 2.1 : 2.8
    };
  }

  /* 수정을 벤다 — 결과 판정 전체 */
  function cutBlock(b, p, ang) {
    if (!S || b.state !== 'alive' || wrongState) return;
    var first = noteAttempt(b);
    S.stat.attempts++;
    if (b.isOne) {
      noteMiss('one-not-prime');
      mistakeFx(b, p, ang, 'one-not-prime');
      b.primeTouched = true;
      shatter(b, '#9fb4cc');
      removeBlock(b);
      if (S.mode === 'challenge') failChallenge('one-not-prime');
      else if (!maybeWrongCard('one-not-prime', b, p)) toast('1은 소수가 아니에요 — 그냥 통과!', 1800);
      return;
    }
    if (b.isPrime) {
      noteMiss('prime-whole');
      b.primeTouched = true;
      mistakeFx(b, p, ang, 'prime-whole');
      if (S.mode === 'challenge') failChallenge('prime-whole');
      else maybeWrongCard('prime-whole', b, p);
      return;
    }
    var code = validPrime(b, p);
    if (code) {
      noteMiss(code);
      if (first && S.mode === 'challenge') { mistakeFx(b, p, ang, code); failChallenge(code); return; }
      mistakeFx(b, p, ang, code);
      maybeWrongCard(code, b, p);
      return;
    }
    /* 정답 */
    S.stat.good++;
    S.firstCut = true;
    if (first) { statRow().firstTry++; S.stat.firstTry++; }
    doSplit(b, p, ang);
  }

  /* 지금 이 수정에 쓸 수 있는 소수인가 — 아니면 오개념 코드 */
  function validPrime(b, p) {
    if (b.kind === 'plain') {
      return b.n % p === 0 ? null : 'not-divisor';
    }
    var fa = b.fa || D.factorize(b.a).f, fb = b.fb || D.factorize(b.b).f;
    var need = b.need || {};
    if ((need[p] || 0) > 0) return null;
    if (b.kind === 'gcd') {
      if ((fa[p] || 0) > 0 && (fb[p] || 0) > 0) return 'gcd-duplicate';
      if ((fa[p] || 0) > 0 || (fb[p] || 0) > 0) return 'gcd-extra';
      return 'not-divisor';
    }
    if ((fa[p] || 0) > 0 || (fb[p] || 0) > 0) return 'lcm-extra';
    return 'not-divisor';
  }

  function doSplit(b, p, ang) {
    var before = b.n;
    var parts = splitShards(b, ang, blade(p).rgb);
    S.shards.push(parts[0], parts[1]);
    capFx(S.shards, 24);
    bladeGain(1);
    scatter(b.x, b.y, p, 10 + S.bladeTier * 3);
    ring(b.x, b.y, blade(p).rgb, b.r * 0.7, b.r * (1.9 + S.bladeTier * 0.22));
    S.freeze = 0.055;              /* 히트스톱 */
    shake(4);
    SFX.play('cut', { p: p, n: S.combo });
    addCombo(1);
    registerStrokeCut(b.id, b.x, b.y, b.r);
    addOrb(b.x, b.y - b.r * 0.4, p);
    addScore((48 + 6 * Math.min(10, S.combo)) * comboMult() * bladeBonus());

    if (b.kind === 'plain') {
      var nn = b.n / p;
      b.n = nn;
      b.f = D.factorize(nn).f;
      b.chain.push(p);
      chainShow(String(b.orig), b.chain, b.chainTotal,
        nn === 1 || D.isPrime(nn), D.isPrime(nn) ? nn : 0, b.orig);
      if (nn === 1 || D.isPrime(nn)) {
        b.state = 'remnant';
        b.remT = 0.42;
        b.flash = 1;
        b.r = blockRadius(b);
        floatText(b.x, b.y - b.r * 0.9, nn === 1 ? '1 — 완성!' : (disp(nn) + ' 소수!'), '#ffe08a', 14);
      } else {
        b.f = D.factorize(nn).f;
        b.r = blockRadius(b);
        b.flash = 1;
        b.vy = -Math.abs(b.g) * 0.46;     /* 한 번 베면 다시 떠올라 연쇄 베기 시간을 준다 */
        b.vx *= 0.92;
        b.rotV *= 1.2;
        floatText(b.x, b.y - b.r * 0.9, disp(before) + ' ÷' + p + ' = ' + disp(nn), '#bfeaff', 12);
      }
    } else {
      /* 관계 수정 — 필요한 소인수 지도에서 하나 덜어 낸다 */
      var need = b.need || {};
      need[p] = (need[p] || 0) - 1;
      if (need[p] <= 0) delete need[p];
      b.need = need;
      b.n = productOf(need);
      b.f = D.factorize(b.n).f;
      b.chain.push(p);
      chainShow((b.kind === 'gcd' ? 'GCD ' : 'LCM ') + b.a + '·' + b.b,
        b.chain, b.chainTotal, needCount(b.need) === 0, 0, b.orig);
      b.flash = 1;
      b.vy = -Math.abs(b.g) * 0.4;
      floatText(b.x, b.y - b.r * 0.9, disp(before) + ' ÷' + p + ' = ' + disp(b.n), '#d9ffe4', 12);
      if (needCount(b.need) === 0) {
        b.state = 'remnant'; b.remT = 0.4;
      }
    }
    S.blocks = S.blocks.filter(function (x) { return x !== b || x.state !== 'dead'; });
  }

  function needCount(need) {
    var n = 0;
    if (!need) return 0;
    Object.keys(need).forEach(function (k) { n += need[k]; });
    return n;
  }

  function finishBlock(b) {
    /* 사슬 완성 — 남은 소수까지 확정되어 1이 됨 */
    var label = b.orig;
    var exp = '';
    if (b.kind === 'plain') {
      /* 펼친 곱은 사슬 칩이 보여 주고, 팝업은 거듭제곱을 강조한다 */
      exp = label + ' = ' + D.expo(D.factorize(label).f);
    } else {
      exp = (b.kind === 'gcd' ? 'GCD ' : 'LCM ') + b.a + '·' + b.b + ' = ' + label +
        (label > 1 && D.expo(D.factorize(label).f) !== String(label)
          ? ' = ' + D.expo(D.factorize(label).f) : '');
    }
    bladeGain(1);
    addScore((160 + 40 * D.factorsOf(label).length) * bladeBonus());
    burst(b.x, b.y, 26 + S.bladeTier * 6);
    ring(b.x, b.y, '255,232,160', b.r * 0.6, b.r * 2.6);
    flash('255,236,180', 0.22);
    shake(7);
    SFX.play('complete');
    pop(isPrimeOnlyText(b), exp, '#ffe6a6', 0.9);
    b.state = 'dead';
    S.blocks = S.blocks.filter(function (x) { return x !== b; });
  }
  function isPrimeOnlyText(b) {
    if (b.kind !== 'plain') return (b.kind === 'gcd' ? 'GCD 완성!' : 'LCM 완성!');
    var fac = D.factorsOf(b.orig);
    return fac.length <= 1 ? '수정 완성!' : '완전 분해!';
  }

  function removeBlock(b) { b.state = 'dead'; S.blocks = S.blocks.filter(function (x) { return x !== b; }); }

  function mistakeFx(b, p, ang, code) {
    var col = blade(p).rgb;
    if (stroke) stroke.bad = true; /* 함정·틀린 칼날을 긁은 스와이프는 다중 보너스 취소 */
    S.combo = 0; S.comboT = 0;
    bladeDrop();
    b.flash = 0;
    b.hitT = 0.25;
    deflectSparks(b.x, b.y, col, ang);
    ring(b.x, b.y, '255,120,140', b.r * 0.8, b.r * 1.6);
    shake(6);
    SFX.play('deflect');
    showFeed(code, b, p);
    S.freeze = 0.03;
  }

  /* --------------------------------------------------------------- input */
  function strokeBegin(x, y, id) {
    if (!isFinite(x + y)) return;
    strokeSeq++;
    stroke = { id: id, sx: x, sy: y, lx: x, ly: y, moved: 0, cuts: 0, t: 0, blocks: {},
      bad: false, cutIds: {}, lastX: x, lastY: y };
    S.sinceSpawn = 0;
  }
  function strokeMove(x, y) {
    if (!stroke || !isFinite(x + y)) return;
    var dx = x - stroke.lx, dy = y - stroke.ly;
    stroke.moved += Math.abs(dx) + Math.abs(dy);
    var ang = Math.atan2(y - stroke.sy, x - stroke.sx) || 0;
    checkSlices(stroke.lx, stroke.ly, x, y, ang);
    if (!stroke) return;   /* 오답 카드가 열리며 스와이프가 끊긴 경우 */
    stroke.lx = x; stroke.ly = y;
  }
  function strokeEnd() {
    if (!stroke) return;
    if (stroke.moved < 8) {
      /* 톡 베기 — 손가락으로 찍은 수정 한 개 */
      var b = blockAt(stroke.lx, stroke.ly);
      if (b) { hitAt(b, rnd(-0.6, 0.6)); }
      else if (S.boss && Math.hypot(stroke.lx - S.boss.x, stroke.ly - S.boss.y) < S.boss.r * 1.05) {
        bossSlice(S.prime, rnd(-0.6, 0.6));
      }
    } else if (stroke.cuts >= 2 && !stroke.bad) {
      /* [C] 다중 베기 — 서로 다른 수정 개수 기준, 개수가 늘수록 가파르게, 피버 배율 적용.
         [E] 충전(bladeGain)과 칼날 보너스(bladeBonus)도 함께 유지한다. */
      bladeGain(1);
      var n = stroke.cuts;
      var bonus = Math.round((30 * n * (n - 1) + 20 * (n - 1)) * comboMult() * bladeBonus());
      addScore(bonus);
      pop(n + '중 슬라이스!', '+' + bonus + (S.fever ? ' 피버 보너스' : ' 연속 베기 보너스'),
        S.fever ? '#ffe08a' : '#a8f0ff', 0.95);
      if (n >= 3) burst(stroke.lastX, stroke.lastY, 10 + n * 4);
      if (n >= 4) { flash('168,240,255', 0.22); shake(5); }
      SFX.play('multi');
    } else if (stroke.cuts >= 2 && stroke.bad) {
      floatText(W / 2, H * 0.42, '함정을 베어 다중 보너스 취소', '#ff9db5', 13);
    }
    stroke = null;
  }

  /* 한 스와이프에서 서로 다른 수정을 몇 개 벴는지 — 같은 수정 재베기는 세지 않는다.
     cuts 증가는 여기 한 곳뿐이다(doSplit·bossSlice 모두 이 함수 경유 — 이중 카운트 방지). */
  function registerStrokeCut(id, x, y, r) {
    if (!stroke || stroke.cutIds[id]) return;
    stroke.cutIds[id] = true;
    stroke.cuts++;
    stroke.lastX = x; stroke.lastY = y;
    if (stroke.cuts >= 2 && !stroke.bad) {
      floatText(x, y + (r || 30) * 1.15, stroke.cuts + '중!', S.fever ? '#ffe08a' : '#a8f0ff', 15);
      ring(x, y, S.fever ? '255,224,138' : '168,240,255', (r || 30) * 0.8, (r || 30) * 2.1);
    }
  }

  function checkSlices(x1, y1, x2, y2, ang) {
    if (!S || S.done || wrongState) return;
    var i, b;
    if (S.phase === 'boss' && S.boss && S.boss.state === 'live') {
      if (S.boss.stroke !== strokeSeq && segCircle(x1, y1, x2, y2, S.boss.x, S.boss.y, S.boss.r * (0.98 + bladeReach()))) {
        S.boss.stroke = strokeSeq;
        bossSlice(S.prime, ang);
        if (wrongState) return;   /* 오답 카드가 열렸으면 같은 스와이프의 나머지는 베지 않는다 */
      }
    }
    for (i = 0; i < S.blocks.length; i++) {
      b = S.blocks[i];
      if (b.state !== 'alive') continue;
      if (b.stroke === strokeSeq) continue;
      /* 성장한 칼날은 합성수에만 더 잘 닿는다 — 소수·1 수정 판정 폭은 그대로라
         넓어진 궤적이 소수를 잘못 베게 만들지 않는다(정답 판정 자체는 불변) */
      var reach = (b.isPrime || b.isOne) ? 0.95 : 0.95 + bladeReach();
      if (segCircle(x1, y1, x2, y2, b.x, b.y, b.r * reach)) {
        b.stroke = strokeSeq;
        hitAt(b, ang);
        if (wrongState) return;   /* 오답 카드가 열렸으면 같은 스와이프의 나머지는 베지 않는다 */
      }
    }
  }
  function hitAt(b, ang) {
    b.hitT = 0.18;
    cutBlock(b, S.prime, ang);
  }
  function blockAt(x, y) {
    var best = null, bd = 1e9;
    for (var i = 0; i < S.blocks.length; i++) {
      var b = S.blocks[i];
      if (b.state !== 'alive') continue;
      var d = Math.hypot(x - b.x, y - b.y);
      var tapReach = (b.isPrime || b.isOne) ? 1.12 : 1.12 + bladeReach();
      if (d < b.r * tapReach && d < bd) { bd = d; best = b; }
    }
    return best;
  }

  function selectPrime(p) {
    if (!S || wrongState) return;
    if (S.blades.indexOf(p) < 0) { toast('이 스테이지에서는 ×' + p + ' 칼날이 아직 잠겨 있어요', 1700); return; }
    if (S.prime === p) return;
    S.prime = p;
    save.lastPrime = p;
    SFX.play('tick');
    syncBlades();
    setPrompt(); /* 프롬프트의 '칼날 ×N'도 교체 즉시 갱신 */
  }

  /* keyboard target */
  function targetList() {
    var list = S.blocks.filter(function (b) { return b.state === 'alive'; });
    list.sort(function (a, b) { return a.x - b.x; });
    return list;
  }
  function moveTarget(dir) {
    var list = targetList();
    if (!list.length) return;
    S.kbMode = true;
    S.targetIdx = clamp(S.targetIdx + dir, 0, list.length - 1);
    SFX.play('tick');
  }
  function slashTarget() {
    if (wrongState) return;
    S.kbMode = true;
    if (S.phase === 'boss' && S.boss && S.boss.state === 'live') {
      bossSlice(S.prime, rnd(-0.7, 0.7));
      return;
    }
    var list = targetList();
    if (!list.length) return;
    var b = list[clamp(S.targetIdx, 0, list.length - 1)];
    slashLine(b.x - b.r * 1.3, b.y + b.r * 0.9, b.x + b.r * 1.3, b.y - b.r * 0.9);
    hitAt(b, rnd(-0.8, 0.8));
  }
  function slashLine(x1, y1, x2, y2) {
    if (!S) return;
    S.slashes.push({ x1: x1, y1: y1, x2: x2, y2: y2, life: 0.22, max: 0.22, p: S.prime });
    capFx(S.slashes, 12);
  }

  /* ------------------------------------------------------------------ fx */
  function shake(m) { if (S) S.shake = Math.max(S.shake, REDUCED ? m * 0.25 : m); }
  function flash(col, a) { if (S) { S.flashCol = col; S.flash = Math.max(S.flash, REDUCED ? a * 0.4 : a); } }
  /* 파티클 상한 — 어떤 연출이 겹쳐도 배열이 무한히 자라지 않게 가장 오래된 것부터 버린다 */
  function capFx(arr, max) { if (arr.length > max) arr.splice(0, arr.length - max); }
  function capParts() { if (S) capFx(S.parts, 260); }

  function addScore(v) { if (S) S.score += Math.round(v); }

  /* [C] 콤보 피버 — 8콤보 피버(×1.5) · 16콤보 슈퍼 피버(×2.0), 기존 comboMult 구간과 일치 */
  function feverTier() {
    if (!S) return 0;
    return S.combo >= 16 ? 2 : (S.combo >= 8 ? 1 : 0);
  }
  function syncFever() {
    if (!S) return;
    S.fever = feverTier();
    document.body.classList.toggle('fever', S.fever >= 1);
    document.body.classList.toggle('fever2', S.fever >= 2);
    if (el.comboChip) el.comboChip.classList.toggle('fever', S.fever >= 1);
  }
  function addCombo(n) {
    if (!S) return;
    var prevTier = feverTier();
    S.combo += n;
    var tier = feverTier();
    S.comboMax = tier ? 3.4 : 2.6; /* 피버 중에는 칼날 교체 시간을 조금 더 준다 */
    S.comboT = S.comboMax;
    if (S.combo > S.maxCombo) S.maxCombo = S.combo;
    if (tier > prevTier) {
      pop(tier >= 2 ? '슈퍼 피버!' : '피버!', S.combo + ' 콤보 · 점수 ×' + comboMult().toFixed(1), '#ffe08a', 1.1);
      flash('255,214,110', tier >= 2 ? 0.38 : 0.28);
      shake(tier >= 2 ? 8 : 6);
      burst(W / 2, H * 0.34, tier >= 2 ? 30 : 20);
      SFX.play('fever');
    } else if (S.combo > 1 && S.combo % 5 === 0) {
      SFX.play('combo', { n: Math.min(8, S.combo / 5) });
    }
    syncFever();
  }

  /* ------------------------------------------------------------ 칼날 성장
     콤보(2.6초 타이머)와 분리된 누적 축. 정답 행동마다 충전이 쌓여 Lv.0~4로
     각성하고, 실패하면 1단계만 하락한다(전부 잃지 않음). 콤보 타이머가
     꺼져도 칼날은 그대로 — '잘한 만큼 남는다'가 이 시스템의 약속이다.
     효과는 연출·보너스·합성수 판정 폭뿐, 정답 판정(validPrime)은 불변. */
  var BLADE_TIERS = ['일반 칼날', '빛나는 칼날', '예리한 칼날', '수정 칼날', '전설 칼날'];
  var BLADE_AT = [0, 4, 9, 15, 22];   /* 각 티어 도달 충전량 */
  function bladeTierOf(charge) {
    var t = 0;
    for (var i = 1; i < BLADE_AT.length; i++) if (charge >= BLADE_AT[i]) t = i;
    return t;
  }
  function bladeBonus() { return 1 + (S ? (S.bladeTier || 0) : 0) * 0.08; }  /* 단계당 점수 +8% */
  function bladeReach() { return (S ? (S.bladeTier || 0) : 0) * 0.04; }       /* 합성수 판정 폭 +4%/단계 */
  function bladeGain(n) {
    if (!S || S.done) return;
    var before = S.bladeTier || 0;
    S.bladeCharge = Math.min(26, (S.bladeCharge || 0) + n);
    S.bladeTier = bladeTierOf(S.bladeCharge);
    if (S.bladeTier > (S.bladeMax || 0)) S.bladeMax = S.bladeTier;
    if (S.bladeTier > before) {
      pop('⚔ 칼날 각성 Lv.' + S.bladeTier,
        BLADE_TIERS[S.bladeTier] + ' — 궤적이 넓어지고 보너스 +' + (S.bladeTier * 8) + '%',
        '#ffe6a6', 1.1);
      SFX.play('fever');
      flash(blade(S.prime).rgb, 0.18);
      if (el.bladeChip) {
        el.bladeChip.classList.remove('up');
        void el.bladeChip.offsetWidth;
        el.bladeChip.classList.add('up');
      }
    }
  }
  function bladeDrop() {
    if (!S || S.done) return;
    /* 한 번의 스와이프로 여러 개를 틀려도 하락은 1.2초에 한 번만 */
    if (S.elapsed - (S.bladeDropAt === undefined ? -9 : S.bladeDropAt) < 1.2) return;
    S.bladeDropAt = S.elapsed;
    var tier = S.bladeTier || 0;
    if (tier <= 0) { S.bladeCharge = Math.max(0, (S.bladeCharge || 0) - 2); return; }
    /* 1단계 하락하되 그 단계 중간에서 시작 — 3~4번 정답이면 복구된다 */
    var lo = BLADE_AT[tier - 1], hi = BLADE_AT[tier];
    S.bladeCharge = lo + Math.floor((hi - lo) / 2);
    S.bladeTier = tier - 1;
    toast('칼날이 무뎌졌어요 — Lv.' + S.bladeTier + ' ' + BLADE_TIERS[S.bladeTier], 1500);
  }
  function bladeProgress() {
    /* 다음 티어까지 진행률 0~1 (최고 티어면 1) */
    if (!S) return 0;
    var tier = S.bladeTier || 0;
    if (tier >= BLADE_AT.length - 1) return 1;
    var lo = BLADE_AT[tier], hi = BLADE_AT[tier + 1];
    return clamp(((S.bladeCharge || 0) - lo) / (hi - lo), 0, 1);
  }

  function floatText(x, y, text, col, size) {
    if (!S) return;
    S.floats.push({ x: x, y: y, vy: -46, life: 1.1, max: 1.1, text: text, col: col, size: size || 13 });
    if (S.floats.length > 26) S.floats.shift();
  }
  function pop(title, sub, col, life) {
    if (!S) return;
    S.pops.push({ t: 0, life: life || 0.9, title: title, sub: sub || '', col: col || '#ffe6a6' });
    if (S.pops.length > 3) S.pops.shift();
  }

  var POLY = [[0, -1.12], [0.6, -0.56], [0.78, 0.14], [0.36, 1.02], [-0.36, 1.02], [-0.78, 0.14], [-0.6, -0.56]];
  function deflectSparks(x, y, rgb, ang) {
    for (var i = 0; i < 14; i++) {
      var a = ang + rnd(-1.4, 1.4), sp = rnd(120, 380);
      S.parts.push({
        kind: 'spark', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        g: 700, life: rnd(0.2, 0.5), max: 0.5, r: rnd(1, 2.4), rgb: '255,196,120'
      });
    }
    capParts();
  }

  function scatter(x, y, p, n) {
    var col = blade(p).rgb;
    for (var i = 0; i < n; i++) {
      var a = rnd(0, 6.28), sp = rnd(60, 300);
      S.parts.push({
        kind: 'spark', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
        g: 620, life: rnd(0.25, 0.6), max: 0.6, r: rnd(1.2, 3.2), rgb: col
      });
    }
    capParts();
  }
  function splitShards(b, ang, rgb) {
    return [-1, 1].map(function (side) {
      var nx = -Math.sin(ang) * side, ny = Math.cos(ang) * side;
      var col = blockColors(b);
      return {
        kind: 'shard', col: col, x: b.x + nx * 2, y: b.y + ny * 2,
        vx: nx * rnd(120, 210) + b.vx * 0.3, vy: ny * rnd(120, 210) + b.vy * 0.25 - 40,
        g: 900, rot: b.rot, rotV: rnd(-3, 3), r: b.r, cut: ang, side: side,
        life: 0.62, max: 0.62, rgb: rgb, alpha: 1
      };
    });
  }
  /* 1 수정이 부서지는 연출 */
  function shatter(b, rgb) {
    for (var i = 0; i < 12; i++) {
      var a = rnd(0, 6.28), sp = rnd(50, 220);
      S.parts.push({
        kind: 'spark', x: b.x, y: b.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
        g: 620, life: rnd(0.2, 0.5), max: 0.5, r: rnd(1, 2.6), rgb: '170,200,230'
      });
    }
    capParts();
    ring(b.x, b.y, '190,215,245', b.r * 0.6, b.r * 1.8);
    shake(3);
  }
  function burst(x, y, n) {
    for (var i = 0; i < n; i++) {
      var a = rnd(0, 6.28), sp = rnd(90, 420);
      S.parts.push({
        kind: 'spark', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
        g: 680, life: rnd(0.35, 0.85), max: 0.85, r: rnd(1.4, 3.6), rgb: pick(['255,236,170', '168,240,255', '255,255,255'])
      });
    }
    capParts();
  }
  function ring(x, y, rgb, r0, r1) {
    S.rings.push({ x: x, y: y, rgb: rgb, r0: r0, r1: r1, life: 0.42, max: 0.42 });
    capFx(S.rings, 24);
  }
  function addOrb(x, y, p) {
    S.orbs.push({ x: x, y: y, p: p, t: 0, life: 0.5, x0: x, y0: y });
    capFx(S.orbs, 24);
  }
  function popHearts() {
    if (!el.hearts) return;
    var hs = $$('.h', el.hearts);
    hs.forEach(function (h, i) { h.classList.toggle('off', i >= Math.max(0, S.hearts)); });
    var h = hs[Math.max(0, S.hearts)];
    if (h) { h.classList.remove('pop'); void h.offsetWidth; h.classList.add('pop'); }
  }

  function updateFx(dt) {
    var i, o;
    for (i = S.parts.length - 1; i >= 0; i--) {
      o = S.parts[i];
      o.life -= dt;
      if (o.life <= 0) { S.parts.splice(i, 1); continue; }
      o.vy += o.g * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.vx *= 0.99;
    }
    for (i = S.shards.length - 1; i >= 0; i--) {
      o = S.shards[i];
      o.life -= dt;
      if (o.life <= 0) { S.shards.splice(i, 1); continue; }
      o.vy += (o.g || 900) * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.rotV * dt;
      o.alpha = clamp(o.life / o.max, 0, 1);
    }
    for (i = S.rings.length - 1; i >= 0; i--) {
      o = S.rings[i]; o.life -= dt;
      if (o.life <= 0) S.rings.splice(i, 1);
    }
    for (i = S.floats.length - 1; i >= 0; i--) {
      o = S.floats[i]; o.life -= dt;
      if (o.life <= 0) { S.floats.splice(i, 1); continue; }
      o.y += o.vy * dt; o.vy *= 0.93;
    }
    for (i = S.orbs.length - 1; i >= 0; i--) {
      o = S.orbs[i]; o.t += dt;
      if (o.t >= o.life) S.orbs.splice(i, 1);
    }
    for (i = S.pops.length - 1; i >= 0; i--) {
      o = S.pops[i]; o.t += dt;
      if (o.t >= o.life) S.pops.splice(i, 1);
    }
    for (i = S.slashes.length - 1; i >= 0; i--) {
      o = S.slashes[i]; o.life -= dt;
      if (o.life <= 0) S.slashes.splice(i, 1);
    }
    if (S.chainFx) {
      S.chainFx.t += dt;
      if (S.chainFx.t >= S.chainFx.life) S.chainFx = null;
    }
    /* 칼날 잔상 */
    for (i = S.trail.length - 1; i >= 0; i--) {
      S.trail[i].age += dt;
      if (S.trail[i].age > 0.42) S.trail.splice(i, 1);
    }
  }

  /* ------------------------------------------------------------------ boss */
  function startBoss() {
    if (!S.stage || !S.stage.boss) return;
    var floors = D.bossFloors(S.stage);
    if (!floors || !floors.length) { stageClear(); return; } /* 층이 없으면 매 프레임 재호출되는 소프트락 방지 */
    S.boss = {
      name: S.stage.boss.name, floors: floors, idx: 0, state: 'live',
      x: W / 2, y: H * 0.42, r: clamp(Math.min(W, H) * 0.185, 52, 128),
      t: 0, life: 1, maxLife: 1, hitT: 0, hurtT: 0, shieldFlash: 0, stroke: 0,
      crack: 0, entering: 1, enterT: 1, flash: 0,
      heat: 0, rage: 0, recoil: 0, recoilAng: 0, weak: false, halfWarned: false,
      needTotal: 0, beepSec: 0, emberT: 0, downT: 0, burstT: 0,
      movePh: fin(S.elapsed, 0) * 0.62
    };
    S.phase = 'boss';
    S.queue = [];
    S.wavePend = 0; S.wavePlan = [];
    loadBossFloor(0);
    SFX.play('bossWarn');
    if (SFX.bgm) SFX.bgm('boss');
    /* 등장 연출 — 경고 섬광·충격파·흔들림. 판정은 기존처럼 바로 live (연출이 조작을 막지 않음) */
    flash('255,130,80', 0.28);
    shake(11);
    ring(S.boss.x, S.boss.y, '255,170,90', S.boss.r * 0.4, S.boss.r * 3.4);
    burst(S.boss.x, S.boss.y + S.boss.r * 0.8, 26);
    pop(S.stage.boss.name, S.stage.boss.intro, '#ffd0a6', 2.4);
    setPrompt();
  }
  function loadBossFloor(i) {
    var b = S.boss;
    var f = b.floors[i];
    b.idx = i;
    b.cur = f;
    b.need = {};
    if (f.kind === 'factor') {
      var ff = D.factorize(f.n).f;
      Object.keys(ff).forEach(function (k) { b.need[k] = ff[k]; });
      b.remaining = f.n;
    } else {
      b.need = D.needOf(f.kind, f.a, f.b);
      b.remaining = f.target;
    }
    b.maxLife = Math.max(1, f.kind === 'factor' ? f.n : f.target);
    b.life = b.remaining;
    b.chain = [];
    b.chainTotal = needCount(b.need);
    b.maxT = Math.max(1, fin(S.stage.boss.time, 18));
    b.t = b.maxT;
    b.state = 'live';
    b.crack = 0;
    b.shieldFlash = 0;
    b.needTotal = needCount(b.need);
    b.weak = false;
    b.halfWarned = false;
    b.beepSec = 0;
    b.recoil = 0;
    b.rage = 0;
    b.enterT = i === 0 ? 1 : 0.45; /* 새 방패가 차오르는 짧은 연출 (시간은 기존처럼 흐름) */
    b._needKey = '';
  }
  function bossSlice(p, ang) {
    var b = S.boss;
    if (!b || b.state !== 'live' || S.done || wrongState) return;
    var f = b.cur;
    if ((b.need[p] || 0) > 0) {
      b.need[p]--;
      if (b.need[p] <= 0) delete b.need[p];
      b.remaining = productOf(b.need);
      b.life = b.remaining;
      b.hitT = 0.2; b.flash = 1; b.crack = clamp(1 - b.remaining / b.maxLife, 0, 1);
      b.recoil = 1; b.recoilAng = fin(ang, 0);
      registerStrokeCut('boss' + b.idx, b.x, b.y, b.r);
      bladeGain(1);
      addScore((220 + 40 * S.combo) * bladeBonus());
      addCombo(1);
      shake(6);
      S.freeze = 0.045;
      SFX.play('bossHit');
      scatter(b.x + rnd(-b.r * 0.5, b.r * 0.5), b.y + rnd(-b.r * 0.5, b.r * 0.5), p, 12);
      ring(b.x, b.y, blade(p).rgb, b.r * 0.6, b.r * 1.7);
      floatText(b.x, b.y - b.r * 0.9, b.remaining > 1 ? disp(b.remaining) : '1', '#ffe9b8', 15);
      b.chain.push(p);
      chainShow(f.kind === 'factor' ? String(f.target) : ((f.kind === 'gcd' ? 'GCD ' : 'LCM ') + f.a + '·' + f.b),
        b.chain, b.chainTotal, needCount(b.need) === 0, 0, f.target);
      var left = needCount(b.need);
      if (left > 1 && !b.halfWarned && b.needTotal > 2 && left <= Math.ceil(b.needTotal / 2)) {
        b.halfWarned = true;
        floatText(b.x, b.y - b.r * 1.3, '방패가 흔들린다!', '#ffd0a6', 14);
        ring(b.x, b.y, '255,200,130', b.r * 0.8, b.r * 2.3);
        shake(9);
      }
      if (left === 1 && !b.weak) {
        /* 약점 노출 — 마지막 소인수 하나. 보스가 느려져 베기 쉬워진다 (필요한 소수는 알려주지 않음) */
        b.weak = true;
        pop('약점 노출!', '마지막 소인수 하나 — 지금 베세요', '#ffb37a', 1.0);
        ring(b.x, b.y, '255,150,90', b.r * 0.7, b.r * 2.4);
        flash('255,160,90', 0.2);
        shake(10);
        S.freeze = Math.max(S.freeze, 0.08);
        SFX.play('fever');
      }
      if (left === 0) bossLayerBreak();
    } else {
      var code = 'not-divisor';
      if (f.kind === 'gcd') {
        var fa = D.factorize(f.a).f, fb = D.factorize(f.b).f;
        code = ((fa[p] || 0) > 0 || (fb[p] || 0) > 0) ? 'gcd-extra' : 'not-divisor';
      } else if (f.kind === 'lcm') {
        var fa2 = D.factorize(f.a).f, fb2 = D.factorize(f.b).f;
        code = ((fa2[p] || 0) > 0 || (fb2[p] || 0) > 0) ? 'lcm-extra' : 'not-divisor';
      }
      noteMiss(code);
      if (stroke) stroke.bad = true;
      S.combo = 0; S.comboT = 0;
      bladeDrop();
      b.shieldFlash = 0.5;
      b.rage = Math.min(1, fin(b.rage, 0) + 0.34);
      b.recoil = Math.max(fin(b.recoil, 0), 0.6); b.recoilAng = fin(ang, 0);
      b.t = Math.max(0.1, b.t - 1.6);
      deflectSparks(b.x, b.y + b.r * 0.6, '255,140,150', ang);
      shake(7);
      SFX.play('shieldHit');
      showFeed(code, null, p, 'boss');
      maybeWrongCard(code, null, p, 'boss');
    }
  }
  function productOf(need) {
    var v = 1;
    Object.keys(need).forEach(function (k) { v *= Math.pow(Number(k), need[k]); });
    return v;
  }
  function bossLayerBreak() {
    var b = S.boss;
    var last = b.idx + 1 >= b.floors.length;
    b.state = 'break';
    b.t = 0;
    b.crack = 1;
    b.weak = false;
    addScore(700 + 200 * b.idx);
    burst(b.x, b.y, last ? 56 : 40);
    ring(b.x, b.y, '255,232,170', b.r * 0.5, b.r * 3.2);
    ring(b.x, b.y, '255,160,90', b.r * 0.3, b.r * 2.1);
    flash('255,240,200', last ? 0.42 : 0.3);
    shake(last ? 18 : 14);
    S.freeze = Math.max(S.freeze, last ? 0.1 : 0.07);
    SFX.play('bossFloor');
    if (last) {
      pop('코어 붕괴!', '마지막 층까지 무너졌다', '#ffe9b8', 1.1);
    } else {
      var nf = b.floors[b.idx + 1];
      var nxt = nf.kind === 'factor' ? String(nf.n) : (nf.a + ' · ' + nf.b);
      pop('방패 파괴!', (b.idx + 1) + ' / ' + b.floors.length + ' 층 · 다음 방패 ' + nxt, '#ffe9b8', 1.1);
    }
  }
  function updateBoss(dt) {
    var b = S.boss;
    if (!b) return;
    dt = Math.max(0, fin(dt, 0));
    b.hitT = Math.max(0, b.hitT - dt);
    b.flash = Math.max(0, b.flash - dt * 4);
    b.shieldFlash = Math.max(0, b.shieldFlash - dt);
    b.recoil = Math.max(0, fin(b.recoil, 0) - dt * 5);
    b.rage = Math.max(0, fin(b.rage, 0) - dt * 0.35);
    b.r = clamp(Math.min(W, H) * 0.185, 52, 128);
    if (b.state === 'down') {
      /* 격파 붕괴 — 연쇄 폭발하며 가라앉는다 (pending이 끝나면 stageClear) */
      b.downT = fin(b.downT, 0) + dt;
      b.crack = 1; b.entering = 0; b.heat = 1;
      b.y += dt * H * 0.035;
      b.burstT = fin(b.burstT, 0) - dt;
      if (b.burstT <= 0 && b.downT < 1.05) {
        b.burstT = 0.16;
        burst(b.x + rnd(-0.7, 0.7) * b.r, b.y + rnd(-0.7, 0.7) * b.r, 16);
        ring(b.x, b.y, '255,190,120', b.r * 0.4, b.r * 1.9);
        shake(6);
      }
      return;
    }
    /* 과열도 — 시간 임박·약점 노출·마지막 층 막판에 차오른다 (판정에는 영향 없음) */
    var heatT = 0;
    if (b.state === 'live') {
      var tk = b.maxT > 0 ? b.t / b.maxT : 1;
      if (tk < 0.3) heatT = Math.max(heatT, 1 - tk / 0.3);
      if (b.weak) heatT = Math.max(heatT, 0.55);
      if (b.idx >= b.floors.length - 1 && needCount(b.need) <= 2) heatT = Math.max(heatT, 0.7);
    }
    b.heat = lerp(fin(b.heat, 0), heatT, Math.min(1, dt * 3));
    /* 이동 — 층이 깊고 과열될수록 빠르고 크게 흔들리고, 약점 노출 시 느려진다.
       위상 누적이라 속도 변화 시 위치가 튀지 않는다 */
    var sway = (0.62 + b.idx * 0.08 + b.heat * 0.55) * (b.weak ? 0.55 : 1);
    b.movePh = fin(b.movePh, fin(S.elapsed, 0) * 0.62) + dt * sway;
    b.x = W / 2 + Math.sin(b.movePh) * W * Math.min(0.27, 0.19 + b.idx * 0.035);
    b.y = H * 0.42 + Math.sin(fin(S.elapsed, 0) * (1.15 + b.heat * 0.7)) * H * 0.012;
    if (b.enterT > 0) b.enterT = Math.max(0, b.enterT - dt);
    b.entering = clamp(fin(b.enterT, 0), 0, 1);
    if (b.state === 'break') {
      b.t += dt;
      if (b.t > 0.9) {
        if (b.idx + 1 >= b.floors.length) bossDown();
        else { loadBossFloor(b.idx + 1); b.state = 'live'; }
      }
      return;
    }
    if (b.state !== 'live') return;
    /* 과열 불티 — 상한 있는 파티클로만 */
    if (b.heat > 0.3 && !REDUCED) {
      b.emberT = fin(b.emberT, 0) - dt;
      if (b.emberT <= 0) {
        b.emberT = 0.12;
        S.parts.push({
          kind: 'spark', x: b.x + rnd(-0.8, 0.8) * b.r, y: b.y + rnd(0.2, 0.9) * b.r,
          vx: rnd(-24, 24), vy: rnd(-150, -80), g: -160,
          life: rnd(0.4, 0.8), max: 0.8, r: rnd(1.2, 2.6), rgb: '255,150,80'
        });
        capParts();
      }
    }
    b.t -= dt;
    var sec = Math.ceil(b.t);
    if (sec <= 5 && sec > 0 && sec !== b.beepSec) { b.beepSec = sec; SFX.play('countdown', { n: 6 - sec }); }
    if (b.t <= 0) {
      b.t = b.maxT;
      b.beepSec = 0;
      noteMiss('missed');
      S.combo = 0;
      bladeDrop();   /* [E15] 시간 초과 시 칼날 1단계 하락 */
      shake(10);
      flash('255,90,120', 0.18);
      SFX.play('warn');
      toast('실드가 다시 차올랐어요 — 시간 안에 베세요', 2200);
      hurt();
      if (S.done) return;
    }
  }
  function bossDown() {
    var b = S.boss;
    b.state = 'down';
    b.downT = 0;
    b.burstT = 0.16;
    b.crack = 1;
    addScore(1200);
    burst(b.x, b.y, 60);
    ring(b.x, b.y, '255,240,200', b.r * 0.4, b.r * 3.8);
    flash('255,255,255', 0.5);
    shake(20);
    S.freeze = Math.max(S.freeze, 0.12);
    SFX.play('bossBreak');
    pop('격파!', b.name + ' — 코어가 1이 되었다', '#ffe9b8', 1.2);
    S.phase = 'done';
    S.pending = { t: 1.25, fn: function () { S.boss = null; stageClear(); } };
  }

  /* ---------------------------------------------------------------- update */
  function update(dt) {
    if (!S || S.done) return;
    if (S.freeze > 0) {
      S.freeze -= dt;
      updateTrailOnly(dt);
      return;
    }
    S.elapsed += dt;
    if (S.mode === 'timeattack') {
      S.taLeft -= dt;
      /* 타임어택 막판 5초 카운트 — 초가 줄수록 높은 틱 */
      var taSec = Math.ceil(S.taLeft);
      if (taSec <= 5 && taSec > 0 && taSec !== S.taBeep) { S.taBeep = taSec; SFX.play('countdown', { n: 6 - taSec }); }
      if (S.taLeft <= 0) { S.taLeft = 0; endRun('timeattack'); return; }
    }
    if (S.mode === 'endless') {
      S.waveT += dt;
      if (S.waveT > 16) {
        S.waveT = 0; S.wave++;
        S.gap = Math.max(0.75, 1.25 - S.wave * 0.04);
        /* 동시 5개 웨이브에서는 비행 하한을 지켜 판단 시간을 보장한다(실효 약 2.7초) */
        S.flight = Math.max(1.7, 2.05 - (S.wave - 1) * 0.05);
        toast('웨이브 ' + S.wave + ' — 빨라집니다', 1500);
      }
    }
    if (S.pending) {
      S.pending.t -= dt;
      if (S.pending.t <= 0) {
        var fn = S.pending.fn;
        S.pending = null;
        if (fn) fn();
        return;
      }
    }
    if (S.comboT > 0) {
      S.comboT -= dt;
      if (S.comboT <= 0) { S.combo = 0; }
    }
    /* 칼날 글로우는 티어를 향해 천천히 따라간다(배경 점등 연출용) */
    S.bladeGlow = (S.bladeGlow || 0) + ((S.bladeTier || 0) - (S.bladeGlow || 0)) * Math.min(1, dt * 2.2);
    if (!S.firstCut) S.hintT += dt;
    S.shake *= Math.pow(0.0025, dt / 0.35);
    if (S.shake < 0.2) S.shake = 0;
    S.flash *= Math.pow(0.02, dt / 0.2);
    if (S.phase === 'fly') { updateSpawn(dt); updateBlocks(dt); }
    else if (S.phase === 'boss' || (S.boss && S.boss.state === 'down')) { updateBoss(dt); }
    updateFx(dt);
    updateTrailOnly(dt);
  }
  function updateTrailOnly(dt) {
    for (var i = S.trail.length - 1; i >= 0; i--) {
      S.trail[i].age += dt;
      if (S.trail[i].age > 0.42) S.trail.splice(i, 1);
    }
  }

  function nextChallengeRound() {
    if (S.mode !== 'challenge') return;
    if (S.roundIdx + 1 >= D.CHALLENGE.length) { stageClear(); return; }
    S.roundIdx++;
    resetStageStat(S.roundIdx);
    S.queue = buildQueue(D.CHALLENGE[S.roundIdx].list, D.CHALLENGE[S.roundIdx].list.length, false);
    S.wavePend = 0; S.wavePlan = []; S.gapT = 0.7;
    S.hearts = 3;
    S.maxHearts = 3;
    pop('함정 ' + (S.roundIdx + 1) + ' 라운드', '실수하면 바로 끝!', '#ffd0a6', 1.4);
    SFX.play('start');
  }
  function failChallenge(code) {
    if (S.mode !== 'challenge' || S.done) return;
    pop('실수!', (MISS[code] || {}).label || '', '#ff9db5', 1.2);
    flash('255,90,120', 0.4);
    shake(16);
    SFX.play('warn');
    S.challengeFails++;
    S.pending = { t: 0.5, fn: function () { endRun('challenge'); } };
  }

  /* ------------------------------------------------------------------ draw */
  function drawPlay(t) {
    var c = ctx;
    if (!c) return;
    c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.clearRect(0, 0, W, H);
    drawBg(t);
    var sx = 0, sy = 0;
    if (S && S.shake > 0.2) { sx = rnd(-S.shake, S.shake); sy = rnd(-S.shake, S.shake); }
    c.save();
    c.translate(sx, sy);
    if (S) {
      drawBlocks(t);
      drawReticle(t);
      drawBoss(c, t);
      drawFx(c);
    }
    drawTrail(c);
    c.restore();
    if (S && S.flash > 0.01) {
      c.fillStyle = 'rgba(' + S.flashCol + ',' + (S.flash * 0.55).toFixed(3) + ')';
      c.fillRect(0, 0, W, H);
    }
    if (S) drawOverlay(c);
  }

  function drawBg(t) {
    var c = ctx;
    var im = (Art && Art.ready(W, H)) ? Art.pickBg(W, H) : null;
    if (im && im.naturalWidth) {
      if (!bgRect.w) layoutBg();
      var k = 1 + Math.sin(t * 0.25) * 0.008;
      c.save();
      c.translate(W / 2, H / 2);
      c.scale(k, k);
      c.translate(-W / 2, -H / 2);
      c.drawImage(im, bgRect.x, bgRect.y, bgRect.w, bgRect.h);
      c.restore();
    } else {
      var g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#081428'); g.addColorStop(0.55, '#0d2340'); g.addColorStop(1, '#050b18');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
    }
    /* 어두운 결 — 수정과 칼날이 떠 보이게 (그라디언트는 크기 바뀔 때만 다시 만든다) */
    var gk = W + 'x' + H;
    if (!bgGrad || bgGradKey !== gk) {
      bgGradKey = gk;
      var vg0 = c.createLinearGradient(0, 0, 0, H);
      vg0.addColorStop(0, 'rgba(4,10,24,.55)');
      vg0.addColorStop(0.42, 'rgba(4,10,24,.18)');
      vg0.addColorStop(1, 'rgba(3,8,20,.62)');
      var rv0 = c.createRadialGradient(W / 2, H * 0.52, Math.min(W, H) * 0.16, W / 2, H * 0.52, Math.max(W, H) * 0.78);
      rv0.addColorStop(0, 'rgba(90,180,255,.10)');
      rv0.addColorStop(1, 'rgba(0,0,0,.42)');
      bgGrad = { vg: vg0, rv: rv0 };
    }
    c.fillStyle = bgGrad.vg; c.fillRect(0, 0, W, H);
    c.fillStyle = bgGrad.rv; c.fillRect(0, 0, W, H);
    if (S && S.fever) {
      c.fillStyle = 'rgba(255,190,60,' + (0.035 + S.fever * 0.02 + 0.015 * Math.sin(t * 6)).toFixed(3) + ')';
      c.fillRect(0, 0, W, H);
    }
    /* 떠다니는 먼지 */
    for (var i = 0; i < motes.length; i++) {
      var m = motes[i];
      m.x += m.vx * 0.016; m.y += m.vy * 0.016;
      if (m.y < -10) { m.y = H + 10; m.x = rnd(0, W); }
      if (m.x < -10) m.x = W + 10; if (m.x > W + 10) m.x = -10;
      var a = m.a * (0.55 + 0.45 * Math.sin(t * 1.6 + m.ph)) * (1 + (S ? (S.bladeGlow || 0) : 0) * 0.22);
      c.fillStyle = 'rgba(190,235,255,' + a.toFixed(3) + ')';
      c.beginPath(); c.arc(m.x, m.y, m.r, 0, 6.2832); c.fill();
    }
    drawBladeCave(t);
  }

  /* 칼날 성장의 시각 축적 — 동굴 벽 수정이 티어당 6개씩 점등되고
     중앙에 은은한 금빛이 번진다. 위치는 고정 시드(프레임마다 흔들리지 않음),
     최대 24개 다이아몬드라 모바일에서도 가볍다. */
  var CAVE_GEMS = [];
  (function () {
    var seed = 7;
    function rndS() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < 24; i++) {
      var edge = i % 3;   /* 0 아래 · 1 왼쪽 · 2 오른쪽 — 플레이 중앙은 비운다 */
      CAVE_GEMS.push({
        fx: edge === 1 ? 0.02 + rndS() * 0.07 : (edge === 2 ? 0.91 + rndS() * 0.07 : 0.04 + rndS() * 0.92),
        fy: edge === 0 ? 0.90 + rndS() * 0.08 : 0.10 + rndS() * 0.78,
        s: 3 + rndS() * 6, ph: rndS() * 6.28
      });
    }
  })();
  var CAVE_COLS = ['140,240,235', '255,222,140', '199,155,255', '125,255,176', '255,150,190'];
  function drawBladeCave(t) {
    var glow = S ? (S.bladeGlow || 0) : 0;
    if (glow < 0.03) return;
    var c = ctx;
    var rg = c.createRadialGradient(W / 2, H * 0.5, Math.min(W, H) * 0.1, W / 2, H * 0.5, Math.max(W, H) * 0.72);
    rg.addColorStop(0, 'rgba(255,214,120,' + (0.045 * glow).toFixed(3) + ')');
    rg.addColorStop(1, 'rgba(255,214,120,0)');
    c.fillStyle = rg; c.fillRect(0, 0, W, H);
    var n = Math.round(glow * 6);
    for (var i = 0; i < n && i < CAVE_GEMS.length; i++) {
      var g = CAVE_GEMS[i];
      var x = g.fx * W, y = g.fy * H;
      var s = g.s * (0.75 + glow * 0.12) * (1 + 0.18 * Math.sin(t * 2.2 + g.ph));
      var a = 0.35 + 0.4 * Math.abs(Math.sin(t * 1.4 + g.ph));
      c.save();
      c.translate(x, y);
      c.fillStyle = 'rgba(' + CAVE_COLS[i % CAVE_COLS.length] + ',' + a.toFixed(3) + ')';
      c.shadowColor = 'rgba(' + CAVE_COLS[i % CAVE_COLS.length] + ',.9)';
      c.shadowBlur = 10;
      c.beginPath();
      c.moveTo(0, -s * 1.5); c.lineTo(s * 0.7, 0); c.lineTo(0, s * 1.5); c.lineTo(-s * 0.7, 0);
      c.closePath(); c.fill();
      c.restore();
    }
  }

  function crystalPath(c, r) {
    var pts = POLY;
    c.beginPath();
    for (var i = 0; i < pts.length; i++) {
      var x = pts[i][0] * r, y = pts[i][1] * r;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath();
  }

  function blockColors(b) {
    if (b.isOne) return { top: '#a8bdd2', bot: '#2d3d52', rim: '186,212,238', glow: '140,175,215' };
    if (b.isPrime) return { top: '#ffdd8a', bot: '#7a4a05', rim: '255,222,140', glow: '255,196,70' };
    if (b.kind === 'gcd') return { top: '#8fd8ff', bot: '#0d3d5e', rim: '150,232,255', glow: '80,200,255' };
    if (b.kind === 'lcm') return { top: '#c3b0ff', bot: '#2b1c5c', rim: '200,178,255', glow: '170,140,255' };
    return { top: '#7fe4e0', bot: '#083044', rim: '140,240,235', glow: '90,220,235' };
  }

  function drawCrystalShape(c, r, col, flashv, alpha, polyScale) {
    var s = polyScale === undefined ? 1 : polyScale;
    c.save();
    c.scale(s, s);
    var g = c.createLinearGradient(0, -r * 1.1, 0, r * 1.1);
    g.addColorStop(0, col.top);
    g.addColorStop(0.45, mixHex(col.top, col.bot, 0.45));
    g.addColorStop(1, col.bot);
    crystalPath(c, r);
    c.fillStyle = g;
    c.globalAlpha = alpha === undefined ? 1 : alpha;
    c.fill();
    /* 안쪽 면 */
    c.save();
    crystalPath(c, r * 0.99);
    c.clip();
    c.beginPath();
    c.moveTo(0, -r * 1.1); c.lineTo(r * 0.62, -r * 0.5); c.lineTo(r * 0.1, r * 1.02); c.lineTo(-r * 0.3, r * 1.02); c.lineTo(-r * 0.66, -r * 0.5);
    c.closePath();
    c.fillStyle = 'rgba(255,255,255,.16)';
    c.fill();
    c.beginPath();
    c.moveTo(-r * 0.2, -r * 1.1); c.lineTo(r * 0.3, r * 1.02); c.lineTo(-r * 0.1, r * 1.02);
    c.closePath();
    c.fillStyle = 'rgba(255,255,255,.10)';
    c.fill();
    if (flashv > 0) {
      c.globalAlpha = flashv * 0.85;
      c.fillStyle = 'rgba(255,255,255,1)';
      c.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
      c.globalAlpha = alpha === undefined ? 1 : alpha;
    }
    c.restore();
    /* 테두리 */
    crystalPath(c, r);
    c.lineWidth = Math.max(1.4, r * 0.055);
    c.strokeStyle = 'rgba(' + col.rim + ',0.95)';
    c.shadowColor = 'rgba(' + col.glow + ',0.95)';
    c.shadowBlur = r * 0.55 * shadowK;
    c.stroke();
    c.shadowBlur = 0;
    /* 바깥 어두운 테 — 밝은 배경 구간에서도 수정 윤곽이 살아 있게 */
    crystalPath(c, r);
    c.lineWidth = Math.max(1.6, r * 0.07);
    c.strokeStyle = 'rgba(4,18,34,.42)';
    c.stroke();
    c.restore();
  }

  function mixHex(a, b, t) {
    var ca = hex(a), cb = hex(b);
    return 'rgb(' + Math.round(lerp(ca[0], cb[0], t)) + ',' + Math.round(lerp(ca[1], cb[1], t)) + ',' + Math.round(lerp(ca[2], cb[2], t)) + ')';
  }
  var hexCache = {};
  function hex(h) {
    if (hexCache[h]) return hexCache[h];
    var s = h.replace('#', '');
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    var v = [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
    hexCache[h] = v;
    return v;
  }

  function drawBlocks(t) {
    var c = ctx;
    var i;
    /* 잘린 반쪽은 수정 뒤에 — 남은 수가 가려지지 않게 */
    for (i = 0; i < S.shards.length; i++) {
      var s = S.shards[i];
      c.save();
      c.globalAlpha = s.alpha;
      c.translate(s.x, s.y);
      c.rotate(s.rot);
      c.save();
      c.rotate(-s.cut);
      c.beginPath();
      if (s.side < 0) c.rect(-s.r * 2.2, -s.r * 2.2, s.r * 4.4, s.r * 2.2);
      else c.rect(-s.r * 2.2, 0, s.r * 4.4, s.r * 2.2);
      c.clip();
      c.rotate(s.cut);
      drawCrystalShape(c, s.r * 0.94, s.col || { top: '#c8f2ff', bot: '#12556b', rim: '150,240,245', glow: '90,220,235' }, 0, 1);
      c.restore();
      c.restore();
    }
    for (var k = 0; k < S.blocks.length; k++) drawBlock(c, S.blocks[k], t);
  }

  function drawBlock(c, b, t) {
    var r = b.r * (b.state === 'remnant' ? (1 + (0.42 - b.remT) * 0.55) : b.scale);
    var col = blockColors(b);
    var wob = b.hitT > 0 ? Math.sin(t * 90) * 2.2 : 0;
    c.save();
    c.translate(b.x + wob, b.y);
    /* 바닥 그림자 느낌의 후광 */
    var hg = c.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.1);
    hg.addColorStop(0, 'rgba(' + col.glow + ',0.30)');
    hg.addColorStop(1, 'rgba(' + col.glow + ',0)');
    c.fillStyle = hg;
    c.beginPath(); c.arc(0, 0, r * 2.1, 0, 6.2832); c.fill();
    c.rotate(b.rot * 0.35);
    if (b.kind !== 'plain') {
      /* 관계 수정 — 두 조각이 맞물린 모양 */
      c.save(); c.translate(-r * 0.16, 0); drawCrystalShape(c, r * 0.92, col, b.flash, 0.96); c.restore();
      c.save(); c.translate(r * 0.16, 0); drawCrystalShape(c, r * 0.92, col, b.flash * 0.6, 0.8); c.restore();
    } else {
      drawCrystalShape(c, r, col, b.flash, 1);
      if (b.state === 'remnant') {
        c.strokeStyle = 'rgba(255,236,170,' + (0.5 + 0.5 * Math.sin(t * 22)) + ')';
        c.lineWidth = 2;
        c.beginPath(); c.arc(0, 0, r * 1.24, 0, 6.2832); c.stroke();
      }
    }
    if (b.isPrime) drawCrown(c, r, t);
    if (b.isOne) {
      c.strokeStyle = 'rgba(220,235,250,.5)';
      c.lineWidth = 2;
      c.beginPath(); c.moveTo(-r * 0.34, r * 0.72); c.lineTo(r * 0.34, r * 0.72); c.stroke();
    }
    c.restore();

    /* 글자 */
    var face = faceText(b);
    var fs = face.length <= 2 ? r * 1.02 : (face.length <= 3 ? r * 0.8 : r * 0.5);
    c.save();
    c.translate(b.x + wob, b.y);
    c.font = '900 ' + fs.toFixed(1) + 'px ' + FONT;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = Math.max(2.5, fs * 0.22);
    c.strokeStyle = 'rgba(3,14,26,.88)';
    c.strokeText(face, 0, face.length > 3 ? -r * 0.06 : 0);
    c.fillStyle = b.isPrime ? '#3a2200' : '#03202c';
    c.fillText(face, 0, face.length > 3 ? -r * 0.06 : 0);
    c.fillStyle = b.isPrime ? '#fff6d8' : '#f2ffff';
    c.fillText(face, 0, face.length > 3 ? -r * 0.06 : 0);
    if (S.stage && S.stage.showExpo && b.kind === 'plain' && face.length > 3) {
      c.font = '800 ' + (r * 0.3).toFixed(1) + 'px ' + FONT;
      c.fillStyle = 'rgba(210,245,255,.85)';
      c.fillText('= ' + disp(b.n), 0, r * 0.42);
    }
    /* 남은 소인수 점 — 개수만. 색 힌트는 ①에서만, 그 외에는 중립색
       (관계 수정은 아래에 두 수의 소인수분해를 보여 준다) */
    if (b._pipN !== b.n) { b._pipN = b.n; b._pips = (b.kind === 'plain' && !b.isPrime && !b.isOne) ? D.factorsOf(b.n) : []; }
    var pips = b._pips;
    if (pips.length) {
      var pr = r * 0.085, gap = r * 0.24;
      var startX = -((pips.length - 1) * gap) / 2;
      var py = r * (face.length > 3 ? 0.66 : 0.62);
      var hint = pipHint();
      for (var i = 0; i < pips.length; i++) {
        var rgb = hint ? blade(pips[i]).rgb : PIP_NEUTRAL;
        c.beginPath();
        c.arc(startX + i * gap, py, pr, 0, 6.2832);
        c.fillStyle = 'rgba(' + rgb + ',0.95)';
        c.shadowColor = 'rgba(' + rgb + ',1)';
        c.shadowBlur = hint ? pr * 2.4 : 0;
        c.fill();
        c.shadowBlur = 0;
        if (!hint) {
          c.lineWidth = Math.max(1, pr * 0.45);
          c.strokeStyle = 'rgba(8,30,48,.55)';
          c.stroke();
        }
      }
    }
    if (b.kind !== 'plain') {
      c.font = '900 ' + (r * 0.26).toFixed(1) + 'px ' + FONT;
      c.fillStyle = 'rgba(226,248,255,.95)';
      c.fillText((b.kind === 'gcd' ? 'GCD ' : 'LCM ') + b.a + ' · ' + b.b, 0, -r * 1.02);
      c.font = '800 ' + (r * 0.22).toFixed(1) + 'px ' + FONT;
      c.fillStyle = 'rgba(186,222,244,.92)';
      if (!b._relTxt) b._relTxt = b.a + '=' + D.expo(D.factorize(b.a).f) + '  ' + b.b + '=' + D.expo(D.factorize(b.b).f);
      c.fillText(b._relTxt, 0, r * 0.74);
    }
    c.restore();
  }

  function drawCrown(c, r, t) {
    c.save();
    c.translate(0, -r * 1.2);
    var a = 0.75 + 0.25 * Math.sin(t * 3);
    c.globalAlpha = a;
    c.fillStyle = '#ffe9a8';
    c.shadowColor = 'rgba(255,214,120,.95)';
    c.shadowBlur = r * 0.5;
    c.beginPath();
    c.moveTo(-r * 0.34, 0); c.lineTo(-r * 0.22, -r * 0.2); c.lineTo(-r * 0.08, 0);
    c.lineTo(r * 0.06, -r * 0.24); c.lineTo(r * 0.2, 0); c.lineTo(r * 0.34, -r * 0.16);
    c.lineTo(r * 0.28, r * 0.08); c.lineTo(-r * 0.28, r * 0.08);
    c.closePath(); c.fill();
    c.restore();
  }

  function drawReticle(t) {
    if (!S.kbMode) return;
    var list = targetList();
    if (!list.length) return;
    S.targetIdx = clamp(S.targetIdx, 0, list.length - 1);
    var b = list[S.targetIdx];
    if (S.lastReticle !== b.id) S.reticleT = 0;
    S.lastReticle = b.id;
    S.reticleT = (S.reticleT || 0) + 0.016;
    var c = ctx;
    var col = blade(S.prime).rgb;
    c.save();
    c.translate(b.x, b.y);
    c.rotate(S.reticleT * 1.4);
    c.strokeStyle = 'rgba(' + col + ',.85)';
    c.lineWidth = 2;
    c.setLineDash([7, 6]);
    c.beginPath(); c.arc(0, 0, b.r * 1.42, 0, 6.2832); c.stroke();
    c.restore();
  }

  function drawTrail(c) {
    var pts = S && S.trail;
    if (!pts || pts.length < 2) return;
    var life = 0.42;
    var tier = S.bladeTier || 0;              /* [E19] 칼날 티어 강화 */
    var wf = 1 + tier * 0.3;                  /* 티어당 궤적 폭 +30% */
    var fw = S.fever ? 1 + S.fever * 0.18 : 1; /* [C] 피버 중 잔상 굵기 +18%/단계 */
    c.save();
    c.lineCap = 'round'; c.lineJoin = 'round';
    /* 구간 색은 도착점의 칼날 기준 — 칼날을 바꾼 뒤의 움직임부터 새 색 [A] */
    var s = 1;
    while (s < pts.length) {
      var e = s;
      while (e + 1 < pts.length && (pts[e + 1].p || S.prime) === (pts[s].p || S.prime)) e++;
      drawTrailRun(c, pts, s - 1, e, life, tier, wf, fw);
      s = e + 1;
    }
    /* [E19d] Lv.3 수정 칼날부터 궤적에 수정 반짝이가 남는다(최대 9개, 할당 없음).
       구간(run)마다가 아니라 궤적 전체에서 한 번만 그어 중복을 막는다. */
    if (tier >= 3) {
      c.shadowBlur = 0;
      c.fillStyle = 'rgba(255,240,200,.85)';
      for (var q = 2; q < pts.length; q += 3) {
        var pq = pts[q];
        var kq = clamp(1 - pq.age / life, 0, 1);
        if (kq <= 0.05) continue;
        var sq = (2 + tier) * kq;
        c.beginPath();
        c.moveTo(pq.x, pq.y - sq * 1.6); c.lineTo(pq.x + sq * 0.7, pq.y);
        c.lineTo(pq.x, pq.y + sq * 1.6); c.lineTo(pq.x - sq * 0.7, pq.y);
        c.closePath(); c.fill();
      }
    }
    c.restore();
  }
  function drawTrailRun(c, pts, from, to, life, tier, wf, fw) {
    var col = blade(pts[from + 1].p || S.prime).rgb;
    var kNew = clamp(1 - pts[to].age / life, 0, 1);
    var i;
    /* 넓은 광 — 한 붓으로 */
    c.beginPath();
    c.moveTo(pts[from].x, pts[from].y);
    for (i = from + 1; i <= to; i++) c.lineTo(pts[i].x, pts[i].y);
    c.strokeStyle = 'rgba(' + col + ',' + ((0.22 + tier * 0.035) * kNew).toFixed(3) + ')';
    c.lineWidth = 46 * wf * fw * kNew;
    c.shadowColor = 'rgba(' + col + ',.95)';
    c.shadowBlur = 26 * wf * kNew * shadowK;   /* [F-21] 적응형 그림자 품질 */
    c.stroke();
    /* 중간 광 */
    c.beginPath();
    c.moveTo(pts[from].x, pts[from].y);
    for (i = from + 1; i <= to; i++) c.lineTo(pts[i].x, pts[i].y);
    c.strokeStyle = 'rgba(' + col + ',' + ((0.52 + tier * 0.05) * kNew).toFixed(3) + ')';
    c.lineWidth = 21 * wf * fw * kNew;
    c.shadowBlur = 10 * wf * kNew * shadowK;   /* [F-22] 적응형 그림자 품질 */
    c.stroke();
    /* 심 — 꼬리로 갈수록 가늘게 */
    c.shadowBlur = 0;
    for (var m = from + 1; m <= to; m++) {
      var a = pts[m], b = pts[m - 1];
      var age = (a.age + b.age) / 2;
      var k = clamp(1 - age / life, 0, 1);
      if (k <= 0.03) continue;
      var head = m / pts.length;
      /* [E19d] Lv.4 전설 칼날의 심은 금빛 */
      c.strokeStyle = (tier >= 4 ? 'rgba(255,232,170,' : 'rgba(255,255,255,') + (0.95 * k * head).toFixed(3) + ')';
      c.lineWidth = Math.max(1.2, 7.5 * (1 + tier * 0.18) * k * (0.35 + head * 0.7));
      c.beginPath();
      c.moveTo(b.x, b.y);
      c.lineTo(a.x, a.y);
      c.stroke();
    }
  }

  function drawFx(c) {
    var i, o;
    for (i = 0; i < S.slashes.length; i++) {
      o = S.slashes[i];
      var kk2 = o.life / o.max;
      c.save();
      c.globalAlpha = kk2;
      c.strokeStyle = 'rgba(' + blade(o.p || S.prime).rgb + ',1)';
      c.lineWidth = (3 + 7 * kk2) * (1 + (S.bladeTier || 0) * 0.35);
      c.lineCap = 'round';
      c.shadowColor = 'rgba(' + blade(o.p || S.prime).rgb + ',.9)';
      c.shadowBlur = 24;
      c.beginPath(); c.moveTo(o.x1, o.y1); c.lineTo(o.x2, o.y2); c.stroke();
      c.restore();
    }
    for (i = 0; i < S.rings.length; i++) {
      o = S.rings[i];
      var k = 1 - o.life / o.max;
      var r = lerp(o.r0, o.r1, k);
      c.save();
      c.globalAlpha = (1 - k) * 0.85;
      c.strokeStyle = 'rgba(' + o.rgb + ',1)';
      c.lineWidth = 3 * (1 - k) + 1;
      c.shadowColor = 'rgba(' + o.rgb + ',.9)';
      c.shadowBlur = 18;
      c.beginPath(); c.arc(o.x, o.y, r, 0, 6.2832); c.stroke();
      c.restore();
    }
    for (i = 0; i < S.parts.length; i++) {
      o = S.parts[i];
      var a = clamp(o.life / o.max, 0, 1);
      c.globalAlpha = a;
      c.fillStyle = 'rgba(' + o.rgb + ',1)';
      c.beginPath(); c.arc(o.x, o.y, o.r * a, 0, 6.2832); c.fill();
    }
    c.globalAlpha = 1; c.shadowBlur = 0;
    for (i = 0; i < S.orbs.length; i++) {
      o = S.orbs[i];
      var kk = o.t / o.life;
      var tx = W - 42, ty = 18;
      var x = lerp(o.x0, tx, kk * kk), y = lerp(o.y0, ty, kk);
      var bc = blade(o.p);
      c.globalAlpha = 1 - kk * 0.4;
      c.fillStyle = 'rgba(' + bc.rgb + ',1)';
      c.shadowColor = 'rgba(' + bc.rgb + ',1)';
      c.shadowBlur = 16;
      c.beginPath(); c.arc(x, y, 7 * (1 - kk * 0.4), 0, 6.2832); c.fill();
      c.shadowBlur = 0;
      c.font = '900 10px ' + MONO;
      c.fillStyle = '#04202c';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(String(o.p), x, y + 0.5);
    }
    c.globalAlpha = 1;
    for (i = 0; i < S.floats.length; i++) {
      o = S.floats[i];
      var fa = clamp(o.life / o.max, 0, 1);
      c.globalAlpha = fa;
      c.font = '900 ' + o.size + 'px ' + FONT;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = 3.5;
      c.strokeStyle = 'rgba(4,12,26,.85)';
      c.strokeText(o.text, o.x, o.y);
      c.fillStyle = o.col;
      c.fillText(o.text, o.x, o.y);
    }
    c.globalAlpha = 1;
  }

  function drawOverlay(c) {
    /* 단계 표시 · 콤보 · 팝업 */
    var i, o;
    drawChain(c);
    for (i = 0; i < S.pops.length; i++) {
      o = S.pops[i];
      var k = o.t / o.life;
      var a = k < 0.15 ? k / 0.15 : (k > 0.75 ? (1 - k) / 0.25 : 1);
      var sc = k < 0.2 ? 0.7 + (k / 0.2) * 0.35 : 1 + (k - 0.2) * 0.06;
      c.save();
      c.globalAlpha = clamp(a, 0, 1);
      c.translate(W / 2, S.boss ? H * 0.70 : H * 0.36);
      c.scale(sc, sc);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      var fs2 = clamp(W * 0.052, 20, 40);
      c.font = '900 ' + fs2 + 'px ' + FONT;
      var tw = c.measureText(o.title).width;
      var subH = o.sub ? clamp(W * 0.05, 26, 42) : 0;
      c.fillStyle = 'rgba(6,16,30,.55)';
      rr(c, -tw / 2 - 18, -fs2 * 0.72, tw + 36, fs2 * 1.44 + subH, 14);
      c.fill();
      c.lineWidth = 6; c.strokeStyle = 'rgba(4,12,26,.7)';
      c.strokeText(o.title, 0, 0);
      c.shadowColor = 'rgba(120,220,255,.8)'; c.shadowBlur = 26;
      c.fillStyle = o.col;
      c.fillText(o.title, 0, 0);
      c.shadowBlur = 0;
      if (o.sub) {
        c.font = '800 ' + clamp(W * 0.026, 12, 18) + 'px ' + FONT;
        c.lineWidth = 4;
        c.strokeText(o.sub, 0, clamp(W * 0.05, 26, 42));
        c.fillStyle = 'rgba(230,248,255,.95)';
        c.fillText(o.sub, 0, clamp(W * 0.05, 26, 42));
      }
      c.restore();
    }
    /* 콤보 */
    if (S.combo >= 3) {
      c.save();
      var pulse = 1 + 0.06 * Math.sin(S.elapsed * 12);
      c.translate(W - 20, H * 0.17);
      c.scale(pulse, pulse);
      c.textAlign = 'right'; c.textBaseline = 'middle';
      c.font = '900 ' + clamp(W * 0.05, 20, 34) + 'px ' + MONO;
      c.fillStyle = S.fever >= 2 ? 'rgba(255,170,80,.98)' : 'rgba(255,220,140,.95)';
      c.shadowColor = 'rgba(255,190,80,.9)'; c.shadowBlur = 18;
      c.fillText(S.combo + ' COMBO' + (S.fever ? ' FEVER' : ''), 0, 0);
      c.restore();
    }
    /* 첫 조작 안내 */
    if (!S.firstCut) {
      var a2 = 0.55 + 0.35 * Math.sin(S.elapsed * 2.6);
      c.save();
      c.globalAlpha = a2;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '800 ' + clamp(W * 0.032, 13, 19) + 'px ' + FONT;
      c.fillStyle = '#e8f8ff';
      c.fillText('수정 위를 쓱— 베어 보세요', W / 2, H * 0.62);
      c.font = '800 ' + clamp(W * 0.024, 11, 14) + 'px ' + FONT;
      c.fillStyle = 'rgba(190,225,245,.9)';
      c.fillText('금빛 수정(소수)은 베지 말고 통과!', W / 2, H * 0.62 + clamp(W * 0.042, 18, 26));
      c.restore();
    }
    if (S.phase === 'boss' && S.boss && S.boss.state === 'live') drawBossBar(c);
  }

  function drawBoss(c, t) {
    var b = S && S.boss;
    if (!b) return;
    var r = b.r, x = b.x, y = b.y;
    var enter = clamp(fin(b.entering, 0), 0, 1);
    var gold = !b.cur || b.cur.kind === 'factor';
    var mainRgb = gold ? '255,200,96' : (b.cur.kind === 'gcd' ? '96,208,255' : '178,150,255');
    var heat = clamp(fin(b.heat, 0), 0, 1);
    var downK = b.state === 'down' ? clamp(fin(b.downT, 0) / 1.25, 0, 1) : 0;
    var breakK = b.state === 'break' ? clamp(fin(b.t, 0) / 0.9, 0, 1) : 0;
    /* 등장 경고 밴드 — 화면을 가로지르는 사선 줄무늬가 옅어지며 사라진다 */
    if (enter > 0.02 && b.idx === 0 && !REDUCED) {
      c.save();
      c.globalAlpha = 0.16 * enter;
      c.fillStyle = '#ff9a50';
      var bw = 26, off = (t * 90) % (bw * 2);
      for (var bx = -H; bx < W + H; bx += bw * 2) {
        c.beginPath();
        c.moveTo(bx + off, y - r * 1.9); c.lineTo(bx + off + bw, y - r * 1.9);
        c.lineTo(bx + off + bw - H * 0.12, y + r * 1.9); c.lineTo(bx + off - H * 0.12, y + r * 1.9);
        c.closePath(); c.fill();
      }
      c.restore();
    }
    c.save();
    c.globalAlpha = (1 - enter * 0.85) * (1 - downK * 0.85) * (1 - breakK * 0.35);
    var rec = fin(b.recoil, 0);
    c.translate(x + Math.cos(fin(b.recoilAng, 0)) * rec * 9, y - enter * 40 + Math.sin(fin(b.recoilAng, 0)) * rec * 9);
    var bossScale = (1 + enter * 0.3) * (1 - downK * 0.35) * (1 - breakK * 0.18);
    c.scale(bossScale, bossScale);
    if (downK > 0) c.rotate(downK * 0.22);
    /* 등장 수렴 링 — 바깥에서 코어로 조여든다 */
    if (enter > 0.02) {
      c.save();
      c.globalAlpha = enter * 0.8;
      c.strokeStyle = 'rgba(255,170,90,1)';
      c.lineWidth = 3;
      c.beginPath(); c.arc(0, 0, r * (1.55 + enter * 1.9), 0, 6.2832); c.stroke();
      c.globalAlpha = enter * 0.45;
      c.beginPath(); c.arc(0, 0, r * (1.55 + enter * 2.7), 0, 6.2832); c.stroke();
      c.restore();
    }

    /* 후광 */
    var ag = c.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.3);
    ag.addColorStop(0, 'rgba(' + mainRgb + ',.30)');
    ag.addColorStop(1, 'rgba(' + mainRgb + ',0)');
    c.fillStyle = ag;
    c.beginPath(); c.arc(0, 0, r * 2.3, 0, 6.2832); c.fill();

    /* 실드 링 — 남은 소인수 칸 수만큼 */
    var need = needCount(b.need || {});
    var segs = Math.max(1, need);
    c.save();
    c.rotate(t * (0.45 + heat * 1.5 + fin(b.rage, 0) * 0.8));
    var hot = b.shieldFlash > 0 || heat > 0.55 || fin(b.rage, 0) > 0.5;
    for (var i = 0; i < segs; i++) {
      var a0 = (i / segs) * 6.2832, a1 = a0 + 6.2832 / segs * 0.64;
      c.beginPath();
      c.arc(0, 0, r * 1.52, a0, a1);
      c.strokeStyle = hot ? 'rgba(255,120,110,.95)' : 'rgba(' + mainRgb + ',.85)';
      c.lineWidth = 7 + heat * 2.5;
      c.shadowColor = hot ? 'rgba(255,90,90,.95)' : 'rgba(' + mainRgb + ',.9)';
      c.shadowBlur = 16 * shadowK;
      c.stroke();
    }
    c.restore();
    c.shadowBlur = 0;
    c.strokeStyle = 'rgba(' + mainRgb + ',.32)';
    c.lineWidth = 2;
    c.beginPath(); c.arc(0, 0, r * 1.22, 0, 6.2832); c.stroke();

    /* 바위 몸통 — 뒤에 깔리는 어두운 덩어리 */
    c.save();
    c.fillStyle = 'rgba(10,22,40,.55)';
    c.beginPath();
    c.ellipse(0, r * 0.55, r * 1.32, r * 0.95, 0, 0, 6.2832);
    c.fill();
    c.fillStyle = 'rgba(18,34,58,.85)';
    c.beginPath();
    c.moveTo(-r * 1.15, r * 1.1);
    c.lineTo(-r * 1.32, r * 0.2);
    c.lineTo(-r * 0.72, -r * 0.28);
    c.lineTo(r * 0.82, -r * 0.24);
    c.lineTo(r * 1.3, r * 0.3);
    c.lineTo(r * 1.08, r * 1.12);
    c.closePath();
    c.fill();
    c.restore();
    /* 코어 */
    var col = gold ? { top: '#ffd98a', bot: '#5a3205', rim: '255,214,130', glow: '255,168,60' }
      : (b.cur && b.cur.kind === 'gcd'
        ? { top: '#9fe0ff', bot: '#0b3352', rim: '150,232,255', glow: '80,200,255' }
        : { top: '#cdbcff', bot: '#241550', rim: '200,178,255', glow: '170,140,255' });
    c.save();
    c.rotate(Math.sin(t * 0.7) * 0.08);
    drawCrystalShape(c, r, col, b.flash, 1);
    if (heat > 0.05) {
      /* 과열 — 코어가 주황빛으로 달아오른다 */
      c.save();
      crystalPath(c, r * 0.98);
      c.clip();
      c.globalAlpha = heat * (0.22 + 0.1 * Math.sin(t * 9));
      c.fillStyle = 'rgb(255,110,40)';
      c.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
      c.restore();
    }
    if (b.weak && b.state === 'live') {
      c.save();
      c.strokeStyle = 'rgba(255,170,100,' + (0.55 + 0.4 * Math.sin(t * 10)).toFixed(3) + ')';
      c.lineWidth = 3;
      c.beginPath(); c.arc(0, 0, r * (1.14 + 0.05 * Math.sin(t * 10)), 0, 6.2832); c.stroke();
      c.restore();
    }
    if (b.crack > 0.05) {
      c.save();
      crystalPath(c, r * 0.98);
      c.clip();
      c.strokeStyle = 'rgba(10,20,40,' + (0.3 + b.crack * 0.5) + ')';
      c.lineWidth = 2.6;
      var cr = [[0, -r, 0.22, -r * 0.18], [0.22, -r * 0.18, -0.3, r * 0.3], [-0.3, r * 0.3, 0.14, r]];
      cr.forEach(function (seg, i2) {
        if (i2 / cr.length > b.crack) return;
        c.beginPath(); c.moveTo(seg[0] * r, seg[1]); c.lineTo(seg[2] * r, seg[3]); c.stroke();
      });
      c.restore();
    }
    c.restore();

    /* 코어 숫자 */
    var numTxt = b.remaining > 1 ? disp(b.remaining) : '1';
    c.save();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '900 ' + (r * 0.9).toFixed(1) + 'px ' + FONT;
    c.lineWidth = Math.max(2.5, r * 0.055);
    c.strokeStyle = gold ? 'rgba(255,250,232,.85)' : 'rgba(6,20,38,.9)';
    c.strokeText(numTxt, 0, 0);
    c.fillStyle = gold ? '#2a1600' : '#f4fbff';
    c.fillText(numTxt, 0, r * 0.02);
    c.restore();

    /* 위쪽 요청 칩 */
    if (b.cur) {
      var tag = b.cur.kind === 'factor' ? '1로 만들기' : (b.cur.kind === 'gcd' ? '최대공약수' : '최소공배수');
      var sub = b.cur.kind === 'factor' ? (b.cur.target + '') : (b.cur.a + ' · ' + b.cur.b);
      var txt = tag + ' · ' + sub;
      c.save();
      c.font = '900 ' + clamp(r * 0.24, 11, 16) + 'px ' + FONT;
      var tw = c.measureText(txt).width;
      c.fillStyle = 'rgba(6,16,30,.6)';
      rr(c, -tw / 2 - 10, -r * 1.78, tw + 20, clamp(r * 0.24, 11, 16) * 1.9, 999);
      c.fill();
      c.fillStyle = 'rgba(255,244,214,.98)';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(txt, 0, -r * 1.78 + clamp(r * 0.24, 11, 16) * 0.95);
      c.restore();
    }
    /* 아래 — 남은 소인수 점 (개수만, 색 힌트는 ①에서만) */
    var needKey = b.remaining + '/' + needCount(b.need || {});
    if (b._needKey !== needKey) { b._needKey = needKey; b._needList = D.needList(b.need || {}); }
    var list = b._needList || [];
    if (list.length) {
      var pr = Math.max(3, r * 0.07), gap = pr * 2.6;
      var sx = -((list.length - 1) * gap) / 2;
      var hint = pipHint();
      for (var k = 0; k < list.length; k++) {
        var rgb = hint ? blade(list[k]).rgb : PIP_NEUTRAL;
        c.beginPath();
        c.arc(sx + k * gap, r * 1.32, pr, 0, 6.2832);
        c.fillStyle = 'rgba(' + rgb + ',.95)';
        c.shadowColor = 'rgba(' + rgb + ',1)';
        c.shadowBlur = hint ? pr * 2.2 : 0;
        c.fill();
        c.shadowBlur = 0;
        if (!hint) {
          c.lineWidth = Math.max(1, pr * 0.4);
          c.strokeStyle = 'rgba(8,30,48,.55)';
          c.stroke();
        }
      }
    }
    c.restore();
  }

  /* 소인수 사슬 칩 — 빈 칸(?) = 아직 남은 소인수 개수, 채워진 칩 = 베어 낸 소인수.
     일반 구간은 화면 위쪽, 보스 구간은 아래쪽(보스 태그·코어와 겹치지 않게). */
  function drawChain(c) {
    var fx = S && S.chainFx;
    if (!fx || !fx.total) return;
    var alpha = Math.min(clamp(fx.t / 0.15, 0, 1), clamp((fx.life - fx.t) / 0.4, 0, 1));
    if (alpha <= 0) return;
    var label = fx.label + ' =';
    c.save();
    c.globalAlpha = alpha;
    c.textBaseline = 'middle';
    c.font = '900 15px ' + MONO;
    var labelW = c.measureText(label).width;
    var sepW = 13, chipH = 24;
    var chipW = Math.max(17, Math.min(27, (W - 44 - labelW) / fx.total - sepW));
    var rowW = labelW + 8 + fx.total * chipW + (fx.total - 1) * sepW;
    var pillW = Math.min(W - 16, rowW + 24);
    var pillH = fx.done ? 66 : 40;
    var px = (W - pillW) / 2;
    var py = S.phase === 'boss' ? H - pillH - 12 : 10;
    rr(c, px, py, pillW, pillH, 14);
    c.fillStyle = 'rgba(6,16,30,.74)';
    c.fill();
    c.lineWidth = fx.done ? 2 : 1.2;
    c.strokeStyle = fx.done ? 'rgba(255,210,110,.95)' : 'rgba(140,210,245,.38)';
    if (fx.done) { c.shadowColor = 'rgba(255,196,80,.85)'; c.shadowBlur = 18; }
    c.stroke();
    c.shadowBlur = 0;
    var rowY = py + (fx.done ? 20 : pillH / 2);
    var x = px + (pillW - rowW) / 2;
    c.textAlign = 'left';
    c.font = '900 15px ' + MONO;
    c.fillStyle = 'rgba(232,248,255,.96)';
    c.fillText(label, x, rowY + 0.5);
    x += labelW + 8;
    for (var i = 0; i < fx.total; i++) {
      var filled = i < fx.factors.length;
      var isNew = filled && i === fx.factors.length - 1;
      var popK = (isNew && !chainReduced) ? 1 + 0.35 * Math.max(0, 1 - fx.t / 0.22) : 1;
      var cw = chipW * popK, ch = chipH * popK;
      var cx = x + chipW / 2;
      rr(c, cx - cw / 2, rowY - ch / 2, cw, ch, 7);
      if (filled) {
        c.fillStyle = 'rgba(' + blade(fx.factors[i]).rgb + ',.94)';
        c.fill();
        if (i === fx.finalIdx || isNew) {
          c.lineWidth = 2;
          c.strokeStyle = i === fx.finalIdx ? 'rgba(255,224,138,1)' : 'rgba(255,255,255,.95)';
          c.stroke();
        }
        c.font = '900 ' + Math.min(14, chipW * 0.58).toFixed(1) + 'px ' + MONO;
        c.textAlign = 'center';
        c.fillStyle = '#06202c';
        c.fillText(String(fx.factors[i]), cx, rowY + 0.5);
      } else {
        c.fillStyle = 'rgba(255,255,255,.07)';
        c.fill();
        c.lineWidth = 1.2;
        c.strokeStyle = 'rgba(210,230,245,.45)';
        c.stroke();
        c.font = '900 12px ' + MONO;
        c.textAlign = 'center';
        c.fillStyle = 'rgba(190,220,240,.65)';
        c.fillText('?', cx, rowY + 0.5);
      }
      if (i < fx.total - 1) {
        c.font = '900 13px ' + MONO;
        c.fillStyle = 'rgba(200,230,250,.8)';
        c.fillText('×', x + chipW + sepW / 2, rowY + 0.5);
      }
      x += chipW + sepW;
    }
    if (fx.done && fx.doneText) {
      c.font = '900 ' + clamp(W * 0.045, 15, 20) + 'px ' + FONT;
      c.textAlign = 'center';
      c.fillStyle = '#ffe08a';
      c.shadowColor = 'rgba(255,196,80,.8)';
      c.shadowBlur = 12;
      c.fillText(fx.doneText, W / 2, py + 50);
      c.shadowBlur = 0;
    }
    c.restore();
  }

  function drawBossBar(c) {
    var b = S.boss;
    var w = W - 36, x = 18, y = 12, h = 9;
    var k = clamp(b.maxT > 0 ? b.t / b.maxT : 0, 0, 1);
    var heat = clamp(fin(b.heat, 0), 0, 1);
    c.save();
    rr(c, x, y, w, h, 5);
    c.fillStyle = 'rgba(6,18,34,.65)';
    c.fill();
    rr(c, x, y, Math.max(2, w * k), h, 5);
    c.fillStyle = k < 0.3 ? 'rgba(255,110,130,.95)' : 'rgba(255,200,90,.95)';
    c.shadowColor = c.fillStyle; c.shadowBlur = (k < 0.3 ? 10 + 8 * Math.sin(S.elapsed * 12) : 14) * shadowK;
    c.fill();
    c.shadowBlur = 0;
    c.font = '900 ' + (clamp(W * 0.026, 11, 15)) + 'px ' + FONT;
    c.fillStyle = 'rgba(232,248,255,.95)';
    c.textAlign = 'left'; c.textBaseline = 'middle';
    var label = b.name + '  ' + (b.idx + 1) + '/' + b.floors.length + (b.weak ? '  · 약점!' : (heat > 0.55 ? '  · 과열!' : ''));
    c.fillText(label, x, y + h + 12);
    /* 층 핍 — 부순 층은 채워지고 남은 층은 비어 있다 */
    var pipR = 4, pipGap = 13;
    var pipX = x + c.measureText(label).width + 14;
    for (var i = 0; i < b.floors.length; i++) {
      c.beginPath();
      c.arc(pipX + i * pipGap, y + h + 12, pipR, 0, 6.2832);
      if (i < b.idx) { c.fillStyle = 'rgba(255,220,140,.95)'; c.fill(); }
      else if (i === b.idx) { c.fillStyle = 'rgba(255,160,90,.95)'; c.fill(); }
      else { c.strokeStyle = 'rgba(200,230,250,.55)'; c.lineWidth = 1.6; c.stroke(); }
    }
    c.textAlign = 'right';
    c.fillStyle = b.t < b.maxT * 0.3 ? 'rgba(255,150,170,.95)' : 'rgba(232,248,255,.95)';
    c.fillText(Math.ceil(Math.max(0, b.t)) + '초', x + w, y + h + 12);
    c.restore();
  }

  /* ------------------------------------------------------------- title art */
  function resizeTitle() {
    if (!el.cvTitle) return;
    var r = el.cvTitle.getBoundingClientRect();
    if (!(r.width > 10)) return;
    TDPR = Math.min(2, global.devicePixelRatio || 1);
    TW = Math.round(r.width); TH = Math.round(r.height);
    el.cvTitle.width = Math.round(TW * TDPR);
    el.cvTitle.height = Math.round(TH * TDPR);
    TC = el.cvTitle.getContext('2d');
    TC.setTransform(TDPR, 0, 0, TDPR, 0, 0);
  }
  var titleBlocks = [
    { n: 24, x: 0.36, y: 0.40, r: 0.20, rot: -0.16 },
    { n: 18, x: 0.70, y: 0.27, r: 0.145, rot: 0.3 },
    { n: 35, x: 0.73, y: 0.66, r: 0.145, rot: -0.4 },
    { n: 7, x: 0.27, y: 0.72, r: 0.115, rot: 0.16 }
  ];

  function drawTitle(t) {
    if (!TC) return;
    var c = TC, w = TW, h = TH;
    if (!w) return;
    c.setTransform(TDPR, 0, 0, TDPR, 0, 0);
    c.clearRect(0, 0, w, h);

    /* 배경 — 게임과 같은 수정 동굴 */
    var im = (Art && Art.bg) ? (Art.bg.tallOK ? Art.bg.tall : (Art.bg.wideOK ? Art.bg.wide : null)) : null;
    if (im && im.naturalWidth) {
      var sc = Math.max(w / im.naturalWidth, h / im.naturalHeight);
      var iw = im.naturalWidth * sc, ih = im.naturalHeight * sc;
      c.drawImage(im, (w - iw) / 2, (h - ih) / 2 - h * 0.04, iw, ih);
    } else {
      var g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#0a1a33'); g.addColorStop(0.55, '#10294a'); g.addColorStop(1, '#050c1a');
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    }
    var vg = c.createLinearGradient(0, 0, 0, h);
    vg.addColorStop(0, 'rgba(4,10,24,.62)');
    vg.addColorStop(0.5, 'rgba(4,10,24,.20)');
    vg.addColorStop(1, 'rgba(3,8,20,.72)');
    c.fillStyle = vg; c.fillRect(0, 0, w, h);

    /* 떠 있는 수정 */
    var cycle = (t % 3.2) / 3.2;
    var cutT = clamp((cycle - 0.52) / 0.22, 0, 1);      /* 0.52 지점에서 베고 0.74 에 되돌아온다 */
    titleBlocks.forEach(function (b, idx) {
      var bob = Math.sin(t * 1.05 + b.n) * h * 0.012;
      var x = w * b.x, y = h * b.y + bob, r = Math.min(w, h) * b.r;
      var col = D.isPrime(b.n) ? { top: '#ffdd8a', bot: '#7a4a05', rim: '255,222,140', glow: '255,196,70' }
        : { top: '#7fe4e0', bot: '#083044', rim: '140,240,235', glow: '90,220,235' };
      var isCut = (idx === 0) && cutT > 0 && cutT < 1;
      c.save();
      c.translate(x, y);
      c.rotate(b.rot + Math.sin(t * 0.7 + b.n) * 0.06);
      if (isCut) {
        var sep = cutT * r * 0.55;
        [-1, 1].forEach(function (side) {
          c.save();
          c.globalAlpha = 1 - clamp((cutT - 0.5) / 0.5, 0, 1);
          c.translate(side * sep * 0.7, side * sep);
          c.rotate(side * cutT * 0.24);
          c.save();
          c.rotate(-0.55);
          c.beginPath();
          if (side < 0) c.rect(-r * 2.4, -r * 2.4, r * 4.8, r * 2.4);
          else c.rect(-r * 2.4, 0, r * 4.8, r * 2.4);
          c.clip();
          c.rotate(0.55);
          drawCrystalShape(c, r, col, 0, 1);
          c.restore();
          c.restore();
        });
      } else {
        drawCrystalShape(c, r, col, 0, 1);
      }
      c.restore();
      /* 숫자 */
      c.save();
      c.translate(x, y);
      c.globalAlpha = isCut ? (1 - clamp((cutT - 0.5) / 0.5, 0, 1)) : 1;
      c.font = '900 ' + (r * (String(b.n).length > 2 ? 0.72 : 0.92)).toFixed(1) + 'px ' + FONT;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.lineWidth = r * 0.2; c.strokeStyle = 'rgba(3,14,26,.9)';
      c.strokeText(String(b.n), 0, 0);
      c.fillStyle = D.isPrime(b.n) ? '#fff6d8' : '#f2ffff';
      c.fillText(String(b.n), 0, 0);
      c.restore();
    });

    /* 칼날 궤적 — 한 번 크게 베고 지나간다 */
    var p0 = { x: w * 0.06, y: h * 0.90 }, p1 = { x: w * 0.98, y: h * 0.12 };
    var head = clamp((cycle - 0.30) / 0.26, 0, 1);
    var tail = clamp((cycle - 0.60) / 0.34, 0, 1);
    if (head > 0 && tail < 1) {
      c.save();
      c.lineCap = 'round';
      var passes = [
        { w: 26, a: 0.16, col: '90,215,255' },
        { w: 11, a: 0.9, col: '150,240,255' },
        { w: 4, a: 1, col: '255,255,255' }
      ];
      for (var j = 0; j < passes.length; j++) {
        var pass = passes[j];
        c.strokeStyle = 'rgba(' + pass.col + ',' + (pass.a * (1 - tail * 0.95)).toFixed(3) + ')';
        c.lineWidth = pass.w * (1 - tail * 0.35);
        c.beginPath();
        var x0 = lerp(p0.x, p1.x, Math.max(0, head - 0.55));
        var y0 = lerp(p0.y, p1.y, Math.max(0, head - 0.55));
        var x1 = lerp(p0.x, p1.x, head);
        var y1 = lerp(p0.y, p1.y, head);
        c.moveTo(x0, y0);
        c.quadraticCurveTo(w * 0.5, h * 0.34, x1, y1);
        c.stroke();
      }
      c.restore();
    }
    /* 베인 자리 불꽃 */
    if (cutT > 0 && cutT < 0.75) {
      var bx = w * titleBlocks[0].x, by = h * titleBlocks[0].y;
      var k = cutT / 0.7;
      c.save();
      c.strokeStyle = 'rgba(255,255,255,' + (0.9 * (1 - k)).toFixed(2) + ')';
      c.lineWidth = 3 * (1 - k) + 1;
      c.beginPath();
      c.moveTo(bx - w * 0.09, by + w * 0.045);
      c.lineTo(bx + w * 0.09, by - w * 0.045);
      c.stroke();
      for (var i = 0; i < 10; i++) {
        var a = i * 0.7 + t * 0.4, rr2 = (18 + i * 3) * k * 1.6;
        c.fillStyle = 'rgba(200,245,255,' + (0.7 * (1 - k)).toFixed(2) + ')';
        c.beginPath(); c.arc(bx + Math.cos(a) * rr2, by + Math.sin(a) * rr2 * 0.6, 1.8, 0, 6.2832); c.fill();
      }
      c.restore();
    }

    /* 반짝임 */
    c.save();
    for (var s2 = 0; s2 < 20; s2++) {
      var sx = (Math.sin(s2 * 12.9 + t * 0.6) * 0.5 + 0.5) * w;
      var sy = (Math.cos(s2 * 7.3 + t * 0.4) * 0.5 + 0.5) * h;
      var al = 0.12 + 0.28 * Math.abs(Math.sin(t * 1.3 + s2));
      c.fillStyle = 'rgba(190,240,255,' + al.toFixed(2) + ')';
      c.beginPath(); c.arc(sx, sy, 1.4, 0, 6.2832); c.fill();
    }
    c.restore();
  }

  /* ------------------------------------------------------------------ hud */
  function syncHUD() {
    if (!S || !el.score) return;
    syncFever(); /* 콤보 리셋 지점이 여럿이라 HUD 동기화에서 피버 상태를 맞춘다 */
    var scTxt = comma(S.score);
    if (el.score.textContent !== scTxt) el.score.textContent = scTxt;
    if (el.hearts && S.heartsDrawn !== S.maxHearts) {
      var hh = '';
      for (var hi = 0; hi < S.maxHearts; hi++) hh += '<span class="h">♥</span>';
      el.hearts.innerHTML = hh;
      S.heartsDrawn = S.maxHearts;
      S._heartEls = $$('.h', el.hearts);
    }
    var hs = S._heartEls || $$('.h', el.hearts);
    hs.forEach(function (h, i) { h.classList.toggle('off', i >= Math.max(0, S.hearts)); });
    if (el.comboChip) {
      var on = S.combo >= 2;
      el.comboChip.classList.toggle('on', on);
      if (on) {
        el.comboChipN.textContent = (S.fever ? 'FEVER ' : '') + '×' + comboMult().toFixed(1);
        if (el.comboChipBar) el.comboChipBar.style.transform = 'scaleX(' + clamp(S.comboT / (S.comboMax || 2.6), 0, 1).toFixed(3) + ')';
      }
    }
    if (el.bladeChip) {
      var bt = S.bladeTier || 0;
      var sig = bt + ':' + (S.bladeCharge || 0);
      if (el.bladeChip._sig !== sig) {
        el.bladeChip._sig = sig;
        el.bladeChip.setAttribute('data-tier', String(bt));
        if (el.bladeChipN) el.bladeChipN.textContent = '⚔ Lv.' + bt;
        if (el.bladeChipName) el.bladeChipName.textContent = BLADE_TIERS[bt];
        document.body.classList.toggle('blade-t3', bt === 3);
        document.body.classList.toggle('blade-t4', bt >= 4);
      }
      if (el.bladeChipBar) el.bladeChipBar.style.transform = 'scaleX(' + bladeProgress().toFixed(3) + ')';
    }
    if (el.hudTime) {
      var showTime = S.mode === 'timeattack';
      el.hudTime.classList.toggle('on', showTime || S.mode === 'endless' || S.mode === 'challenge');
      if (showTime) {
        el.hudTime.textContent = '⏱ ' + Math.ceil(S.taLeft) + '초';
        el.hudTime.classList.toggle('hot', S.taLeft <= 10);
      } else if (S.mode === 'endless') {
        el.hudTime.textContent = 'W' + S.wave;
        el.hudTime.classList.remove('hot');
      } else if (S.mode === 'challenge') {
        el.hudTime.textContent = (S.roundIdx + 1) + '/5';
        el.hudTime.classList.remove('hot');
      } else {
        el.hudTime.textContent = '';
      }
    }
    if (el.hudLeft) {
      var left = S.queue.length + aliveCount();
      var isFly = S.phase === 'fly';
      el.hudLeft.classList.toggle('on', isFly);
      if (isFly) {
        el.hudLeftN.textContent = String(left);
        el.hudLeftT.textContent = '/' + (left + S.spawned);
        el.hudLeftEm.textContent = '수정';
      }
    }
    if (el.hudBadge) {
      var badge = S.mode === 'campaign' ? (S.stage ? S.stage.badge : '①')
        : (S.mode === 'challenge' ? '◆' : (S.mode === 'timeattack' ? '⏱' : '∞'));
      if (el.hudBadge.textContent !== badge) el.hudBadge.textContent = badge;
      var nm = S.mode === 'campaign' ? (S.stage ? S.stage.name : '') :
        (S.mode === 'challenge' ? '함정 라운드' : modeLabel(S.mode));
      if (el.hudName.textContent !== nm) el.hudName.textContent = nm;
    }
  }
  function comboMult() {
    if (!S) return 1;
    return 1 + Math.min(1, Math.floor(S.combo / 8) * 0.5);
  }
  function setPrompt(text) {
    if (!el.prompt) return;
    var html;
    if (text) html = text;
    else if (!S) html = '';
    else if (S.phase === 'boss' && S.boss && S.boss.cur) {
      var c = S.boss.cur;
      html = '<span class="pl">보스</span><span class="pm">' +
        (c.kind === 'factor' ? c.target + '을 1로 — 남은 소인수만큼 베세요'
          : (c.kind === 'gcd' ? 'GCD ' + c.a + '·' + c.b + ' — 공통 소인수만' : 'LCM ' + c.a + '·' + c.b + ' — 모든 소인수를 가장 많이')) +
        '</span>';
    } else {
      var st = S.stage;
      html = '<span class="pl">' + (S.mode === 'campaign' && st ? st.badge : '◆') + '</span><span class="pm">' +
        (S.mode === 'campaign' && st ? st.name : modeLabel(S.mode)) + '</span>' +
        '<span class="sep">·</span><span class="pm">칼날 ×' + S.prime + ' — 수정을 쓱 베세요</span>';
    }
    el.prompt.innerHTML = html;
  }
  function syncBlades() {
    if (!S) return;
    el.bblades.forEach(function (b) {
      var p = +b.getAttribute('data-prime');
      var locked = S.blades.indexOf(p) < 0;
      b.classList.toggle('on', p === S.prime);
      b.classList.toggle('locked', locked);
      b.setAttribute('aria-pressed', p === S.prime ? 'true' : 'false');
      b.setAttribute('aria-disabled', locked ? 'true' : 'false');
    });
    if (el.bladeHint) el.bladeHint.textContent = D.BLADES[S.prime] ? D.BLADES[S.prime].tip : '';
  }

  /* ------------------------------------------------------------ side panels */
  var panelSig = {};
  function syncPanels() {
    if (!el.sideGuide || !S) return;
    var st = S.stage || D.STAGES[clamp(S.stageIdx, 0, 4)];
    var label = S.mode === 'campaign' ? st.badge + ' ' + st.name : modeLabel(S.mode);
    if (el.sideGuideStage.textContent !== label) el.sideGuideStage.textContent = label;
    var rows = (S.mode === 'campaign' ? st.guide : D.STAGES[4].guide).map(function (r) {
      return '<div class="pk-f"><b>' + r[0] + '</b><span>' + r[1] + '</span></div>';
    }).join('');
    if (panelSig.guide !== rows) { panelSig.guide = rows; el.sideGuide.innerHTML = rows; }

    var stars = save.cleared ? 3 : (save.stage >= 2 ? 2 : (save.best.score > 0 ? 1 : 0));
    var prog = save.cleared ? '클리어' : (save.stage > 0 ? (save.stage + 1) + '/' + D.STAGES.length : '시작 전');
    var pHtml = '<div class="pk-prog-top"><b>★ ' + stars + '</b><span>' + prog + '</span></div>' +
      '<div class="pk-dots">' + D.STAGES.map(function (s, i) {
        return '<i class="' + (i < save.stage ? 'done' : i === save.stage && save.best.score ? 'on' : '') + '"></i>';
      }).join('') + '</div>' +
      '<div class="pk-stat"><span>스테이지 최고</span><b>' + comma(save.best.score || 0) + '<small>점</small></b></div>' +
      '<div class="pk-stat"><span>타임어택</span><b>' + comma(save.timeattack.score || 0) + '<small>점</small></b></div>' +
      '<div class="pk-stat"><span>무한</span><b>' + comma(save.endless.score || 0) + '<small>점</small></b></div>';
    if (panelSig.prog !== pHtml) { panelSig.prog = pHtml; el.sideProgress.innerHTML = pHtml; }

    var rHtml =
      '<div class="pk-stat"><span>벤 수정</span><b>' + S.stat.good + '<small>번</small></b></div>' +
      '<div class="pk-stat"><span>첫 베기 정답</span><b>' + S.stat.firstTry + '/' + S.stat.total + '</b></div>' +
      '<div class="pk-stat"><span>최대 콤보</span><b>' + S.maxCombo + '</b></div>' +
      '<div class="pk-stat"><span>최고 칼날</span><b>Lv.' + (S.bladeMax || 0) + '<small>' + BLADE_TIERS[S.bladeMax || 0] + '</small></b></div>' +
      '<div class="pk-stat"><span>점수</span><b>' + comma(S.score) + '</b></div>';
    if (panelSig.run !== rHtml) { panelSig.run = rHtml; el.sideRun.innerHTML = rHtml; }

    if (el.sideBlades && !el.sideBlades._filled) {
      el.sideBlades._filled = true;
      el.sideBlades.innerHTML = D.PRIMES.map(function (p) {
        var b = D.BLADES[p];
        return '<div class="pk-f pk-bl"><i style="background:' + b.col + '"></i><b>×' + p + '</b><span>' + b.tip + '</span></div>';
      }).join('');
    }
  }

  /* -------------------------------------------------------------- feedback */
  var feedT = null;
  function hideFeed() {
    if (!el.feed) return;
    clearTimeout(feedT);
    el.feed.classList.remove('on');
  }
  /* 무엇이 틀렸는지 한 줄 — 한 줄 피드(feed)와 오답 카드가 같은 재료를 쓴다 */
  function feedContext(code, b, prime, kind) {
    var q = '';
    if (b && b.isOne) q = '1 → 소수도 합성수도 아니에요';
    else if (b && b.isPrime) q = b.n + '은 소수 — 더 쪼갤 수 없어요';
    else if (b && prime) {
      if (b.kind === 'plain') {
        /* 전체 소인수분해를 알려 주면 고의로 틀려 답을 얻는 우회로가 된다 — 남은 수만 (영역 B B-14와 같은 정책) */
        q = '남은 수 ' + b.n + ' · ×' + prime + '으로는 나뉘지 않아요';
      } else {
        q = (b.kind === 'gcd' ? 'GCD ' : 'LCM ') + b.a + ' · ' + b.b + ' — ×' + prime + '은 지금 필요 없어요';
      }
    } else if (kind === 'boss' && prime && S && S.boss && S.boss.cur) {
      var f = S.boss.cur;
      q = f.kind === 'factor'
        ? '보스 방패 남은 수 ' + S.boss.remaining + ' · ×' + prime + '으로는 나뉘지 않아요'
        : (f.kind === 'gcd' ? 'GCD ' : 'LCM ') + f.a + ' · ' + f.b + ' — ×' + prime + '은 지금 필요 없어요';
    }
    return q;
  }
  function showFeed(code, b, prime, kind) {
    if (!el.feed) return;
    var m = MISS[code] || { label: code, note: '' };
    var q = feedContext(code, b, prime, kind);
    el.feed.className = 'feed on' + (kind === 'boss' ? ' boss' : '');
    el.feed.innerHTML =
      '<div class="ft"><span class="tag">' + (kind === 'boss' ? '보스' : '오개념') + '</span>' + m.label + '</div>' +
      (q ? '<div class="fq">' + q + '</div>' : '') +
      '<p>' + m.note + '</p>';
    clearTimeout(feedT);
    feedT = setTimeout(function () { el.feed.classList.remove('on'); }, 3400);
  }

  /* ------------------------------------------------- 오답 일시정지 카드 (영역 D)
     발동 조건(흐름 보호):
     · 모드: 캠페인(스테이지·보스)만. 타임어택·무한은 기록 모드라 타이머/압박이
       동결되면 공정성과 흐름이 깨지고, 함정 챌린지는 실수 1회=종료 규칙과 충돌한다.
       제외 모드는 기존 한 줄 피드(feed)만 보여 준다.
     · 오답 종류: 직접 베어 생긴 오개념만(소수·1 베기, 나누어떨어지지 않는 칼날,
       GCD/LCM 소인수 선택). 합성수를 놓친 경우(missed·left-composite·lcm-missing)는
       개념보다 타이밍 실패라 하트 감소+피드로 충분해 멈추지 않는다.
     · 빈도: 같은 오개념 코드는 스테이지에서 처음 틀렸을 때만 멈춰 읽힌다.
       이후 같은 코드는 피드로 상기시키고, 정답 베기 5회를 쌓은 뒤 또 틀리면
       "읽고도 재발"로 보고 다시 카드를 연다. 맞히면 당연히 멈추지 않는다. */
  var WRONG_CARD_CODES = {
    'one-not-prime': 1, 'prime-whole': 1, 'two-even-prime': 1, 'not-divisor': 1,
    'exp-confuse': 1, 'gcd-extra': 1, 'gcd-duplicate': 1, 'lcm-extra': 1
  };
  var WRONG_CARD_GOOD_GAP = 5;
  var WRONG_NEXT = {
    'one-not-prime': '다음엔 1 수정을 베지 말고 그대로 통과시키세요.',
    'prime-whole': '다음엔 금빛 소수 수정을 베지 말고 그대로 통과시키세요.',
    'two-even-prime': '다음엔 2의 거듭제곱을 ×2 칼날로만 베세요.',
    'not-divisor': '다음엔 나누어떨어지는 소수 칼날로 바꿔서 베세요.',
    'exp-confuse': '다음엔 지수만큼 같은 칼날로 반복해서 베세요.',
    'gcd-extra': '다음엔 두 수에 공통으로 들어 있는 소인수만 베세요.',
    'gcd-duplicate': '다음엔 공통 소인수를 더 적은 쪽 개수만큼만 베세요.',
    'lcm-extra': '다음엔 두 수에 나오는 소인수만, 가장 많은 개수까지 베세요.'
  };
  function shouldWrongCard(code) {
    if (!S || S.done || screen !== 'play' || wrongState || paused || helpOpen) return false;
    if (S.mode !== 'campaign') return false;
    if (!WRONG_CARD_CODES[code]) return false;
    if (!el.wrong || !el.wrongOk) return false;
    var at = S.wrongCardAt ? S.wrongCardAt[code] : undefined;
    if (at === undefined) return true;
    return (S.stat.good - at) >= WRONG_CARD_GOOD_GAP;
  }
  /* 카드를 열었으면 true. 열지 않으면 호출 쪽이 기존 피드/토스트를 그대로 쓴다. */
  function maybeWrongCard(code, b, prime, kind) {
    if (!shouldWrongCard(code)) return false;
    var m = MISS[code] || { label: code, note: '' };
    if (!S.wrongCardAt) S.wrongCardAt = {};
    S.wrongCardAt[code] = S.stat.good;
    hideFeed();
    stroke = null;
    if (el.cv) el.cv.classList.remove('grabbing');
    el.wrongK.textContent = kind === 'boss' ? '잠깐 · 보스 오개념 확인' : '잠깐 · 오개념 확인';
    el.wrongTitle.textContent = m.label;
    el.wrongQ.textContent = feedContext(code, b, prime, kind);
    el.wrongNote.innerHTML = m.note;
    el.wrongNext.textContent = WRONG_NEXT[code] || '';
    el.wrong.classList.remove('counting');
    el.wrong.classList.add('on');
    wrongState = 'card';
    SFX.play('warn');
    if (SFX.bgm) SFX.bgm('pause');
    try { el.wrongOk.focus(); } catch (e) {}
    return true;
  }
  function confirmWrongCard() {
    if (wrongState !== 'card') return;   /* pointerdown+click·Enter 중복 호출은 여기서 걸러진다 */
    wrongState = 'count';
    wrongCount = 3;
    if (el.wrong) el.wrong.classList.add('counting');
    showWrongCount();
    clearTimeout(wrongTimer);
    wrongTimer = setTimeout(tickWrongCount, 700);
  }
  function showWrongCount() {
    if (!el.wrongCount) return;
    el.wrongCount.textContent = String(wrongCount);
    el.wrongCount.classList.remove('tick');
    void el.wrongCount.offsetWidth;
    el.wrongCount.classList.add('tick');
    SFX.play('countdown', { n: 6 - wrongCount });   /* 3→2→1로 갈수록 높은 틱 */
  }
  function tickWrongCount() {
    if (wrongState !== 'count') return;
    if (document.hidden) { wrongTimer = setTimeout(tickWrongCount, 300); return; }
    wrongCount--;
    if (wrongCount > 0) {
      showWrongCount();
      wrongTimer = setTimeout(tickWrongCount, 700);
      return;
    }
    closeWrongCard();
    last = 0;   /* 멈춘 동안의 dt가 한꺼번에 들어오지 않게 */
    if (SFX.bgm && screen === 'play' && !paused && !helpOpen) SFX.bgm('resume');
  }
  function closeWrongCard() {
    clearTimeout(wrongTimer);
    wrongTimer = null;
    wrongState = '';
    wrongCount = 0;
    if (el.wrong) el.wrong.classList.remove('on', 'counting');
    if (el.wrongOk && document.activeElement === el.wrongOk) {
      try { el.wrongOk.blur(); } catch (e) {}
    }
  }
  var toastT = null;
  function toast(msg, ms) {
    if (!el.toast) return;
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(function () { el.toast.classList.remove('show'); }, ms || 1800);
  }

  /* -------------------------------------------------------------- help 시트 */
  function helpRow(k, v) {
    return '<div class="help-row"><span>' + k + '</span><kbd>' + v + '</kbd></div>';
  }
  function fillHelp() {
    var st = S && S.stage ? S.stage : D.STAGES[clamp(save.stage || 0, 0, 4)];
    if (el.helpStageH) el.helpStageH.textContent = S && S.mode !== 'campaign' ? '지금 모드' : '지금 스테이지';
    el.helpStageName.textContent = S && S.mode !== 'campaign' ? modeLabel(S.mode) : st.badge + ' ' + st.name;
    var concept = S && S.mode === 'timeattack'
      ? '<div class="help-concept">60초 동안 최대한 많은 수정을 베세요. 시간이 끝나면 리포트가 열립니다.</div>'
      : (S && S.mode === 'endless'
        ? '<div class="help-concept">하트 3개로 버티세요. 웨이브마다 수정이 빨라집니다.</div>'
        : (S && S.mode === 'challenge'
          ? '<div class="help-concept">함정만 모은 5라운드. <b>실수 1회면 바로 끝</b>입니다.</div>'
          : '<div class="help-concept">' + st.concept + '</div>'));
    el.helpStageRows.innerHTML = concept + st.guide.map(function (r) { return helpRow(r[0], r[1]); }).join('');

    if (el.helpBlades) {
      var allowed = S ? S.blades : st.blades;
      el.helpBlades.innerHTML = D.PRIMES.map(function (p) {
        var b = D.BLADES[p];
        var lock = allowed.indexOf(p) < 0 ? ' <small class="locked">아직 잠김</small>' : '';
        return helpRow('<i class="bl-dot" style="background:' + b.col + '"></i>×' + p + lock, b.tip);
      }).join('');
    }
    var misses = S ? Object.keys(S.stat.misses).sort(function (a, b) { return S.stat.misses[b] - S.stat.misses[a]; }) : [];
    if (!el.helpMiss) return;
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
    if (wrongState) return;
    helpOpen = true;
    fillHelp();
    el.help.classList.add('on');
    if (el.helpScroll) el.helpScroll.scrollTop = 0;
    stroke = null;
    if (el.cv) el.cv.classList.remove('grabbing');
    SFX.play('click');
    if (SFX.bgm && screen === 'play') SFX.bgm('pause');
  }
  function closeHelp() {
    helpOpen = false;
    if (el.help) el.help.classList.remove('on');
    if (SFX.bgm && screen === 'play' && !paused && !wrongState) SFX.bgm('resume');
  }

  /* -------------------------------------------------------------- progress */
  function stageClear() {
    if (!S || S.done) return;
    addScore(600);
    SFX.play('clear');
    hideFeed();
    if (S.mode === 'campaign') {
      save.stage = Math.max(save.stage || 0, Math.min(D.STAGES.length - 1, S.stageIdx + 1));
      if (S.stageIdx >= D.STAGES.length - 1) { save.cleared = true; save.stage = D.STAGES.length - 1; S.finishedAll = true; }
      saveNow();
      if (S.stageIdx >= D.STAGES.length - 1) { endRun('campaign'); return; }
      var st = S.stage;
      el.clearBadge.textContent = st.badge;
      el.clearTitle.textContent = st.name + ' 클리어';
      el.clearConc.innerHTML = st.recap;
      var row = statRow();
      el.clearRows.innerHTML =
        '<div><span>누적 점수</span><b>' + comma(S.score) + '</b></div>' +
        '<div><span>첫 베기 정답</span><b>' + row.firstTry + '<em>/' + row.total + '</em></b></div>' +
        '<div><span>최대 콤보</span><b>' + S.maxCombo + '</b></div>' +
        '<div><span>남은 하트</span><b>' + Math.max(0, S.hearts) + '<em>/' + S.maxHearts + '</em></b></div>';
      el.clearNext.textContent = '다음 스테이지 →';
      S.phase = 'done';
      show('clear');
      return;
    }
    if (S.mode === 'challenge') {
      S.finishedAll = true;
      endRun('challenge');
      return;
    }
    endRun(S.mode);
  }
  function saveNow() { save.updatedAt = SAVE.nowIso(); SAVE.write(SAVE_KEY, save); }
  function accrueMisses(map) {
    Object.keys(map).forEach(function (k) { save.misses[k] = (save.misses[k] || 0) + map[k]; });
  }

  function endRun(mode) {
    if (!S || S.done) return;
    S.done = true;
    S.phase = 'done';
    hideFeed();
    if (el.toast) { el.toast.classList.remove('show'); el.toast.textContent = ''; }
    var acc = S.stat.total ? S.stat.firstTry / S.stat.total : 0;
    var grade = gradeFor(mode, acc, S.score, mode === 'campaign' && S.finishedAll, mode === 'challenge' && S.finishedAll);
    var isNew = false;
    if (mode === 'campaign') {
      isNew = S.score > (save.best.score || 0);
      if (isNew) { save.best.score = S.score; save.best.grade = grade; save.best.accuracy = acc; save.best.combo = S.maxCombo; save.best.stage = S.stageIdx; }
      else if (!save.best.grade) { save.best.grade = grade; save.best.accuracy = acc; }
    } else if (mode === 'timeattack') {
      isNew = S.score > (save.timeattack.score || 0);
      if (isNew) save.timeattack = { score: S.score, grade: grade, accuracy: acc };
    } else if (mode === 'endless') {
      isNew = S.score > (save.endless.score || 0);
      if (isNew) save.endless = { score: S.score, grade: grade, waves: S.wave, accuracy: acc };
    } else if (mode === 'challenge') {
      isNew = S.score > (save.challenge.score || 0);
      if (isNew) save.challenge = { score: S.score, grade: grade, rounds: S.finishedAll ? 5 : S.roundIdx };
    }
    accrueMisses(S.stat.misses);
    saveNow();
    renderReport(mode, acc, grade, isNew);
    if (mode === 'timeattack') SFX.play('timeup');
    show('report');
  }

  function gradeFor(mode, acc, score, full, challengeDone) {
    if (mode === 'campaign') {
      if (!full) return acc >= 0.8 ? 'A' : acc >= 0.65 ? 'B' : 'C';
      if (acc >= 0.92) return 'S';
      if (acc >= 0.82) return 'A';
      if (acc >= 0.68) return 'B';
      return 'C';
    }
    if (mode === 'timeattack') {
      if (score >= 9000) return 'S';
      if (score >= 6500) return 'A';
      if (score >= 4000) return 'B';
      return 'C';
    }
    if (mode === 'endless') {
      if (score >= 12000) return 'S';
      if (score >= 8000) return 'A';
      if (score >= 5000) return 'B';
      return 'C';
    }
    if (challengeDone) return acc >= 0.9 ? 'S' : (acc >= 0.75 ? 'A' : 'B');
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
      clearedLabel = S.finishedAll ? '⑤ 최종 보스까지' : (S.stage ? S.stage.badge + ' ' + S.stage.name + ' 도전' : '1단계');
    } else if (mode === 'timeattack') {
      clearedLabel = '60초 · 수정 ' + S.stat.good + '번';
    } else if (mode === 'endless') {
      clearedLabel = '웨이브 ' + S.wave + ' · 하트 ' + Math.max(0, S.hearts);
    } else {
      clearedLabel = '함정 ' + (S.finishedAll ? 5 : S.roundIdx + 1) + '라운드';
    }
    var d = {
      title: mode === 'campaign' ? '수업 마무리 리포트' : (mode === 'timeattack' ? '타임어택 리포트' : (mode === 'endless' ? '무한 슬라이스 리포트' : '함정 챌린지 리포트')),
      unitLabel: '1단원 · 소인수분해',
      modeLabel: modeLabel(mode),
      grade: grade,
      accuracy: acc,
      clearedLabel: clearedLabel,
      firstTry: S.stat.firstTry,
      totalRounds: S.stat.total,
      elapsedMs: S.elapsed * 1000,
      stages: S.stat.rows.filter(function (r) { return r.total > 0; }),
      extra: [
        { label: '최종 점수', value: comma(S.score) },
        { label: '최대 콤보', value: String(S.maxCombo) },
        { label: '벤 수정', value: S.stat.good + '번' }
      ],
      misses: missList(),
      teacherLine: top ? top.line : '오늘은 <b>소수로만 나누기</b>를 한 번 더 확인해 주세요.'
    };
    if (global.ArcadeReport && global.ArcadeReport.mount) global.ArcadeReport.mount(el.reportMount, d);
    el.ribbon.classList.toggle('on', !!isNew);
    var headEl = el.reportMount.querySelector('.rep-head');
    if (headEl) headEl.appendChild(el.ribbon);
    el.reportCert.innerHTML = certHtml(mode, grade, acc, isNew);
    var best = [];
    if (save.best.score) best.push('스테이지 ' + comma(save.best.score) + '점' + (save.best.grade ? ' (' + save.best.grade + ')' : ''));
    if (save.timeattack.score) best.push('타임어택 ' + comma(save.timeattack.score) + '점' + (save.timeattack.grade ? ' (' + save.timeattack.grade + ')' : ''));
    if (save.endless.score) best.push('무한 ' + comma(save.endless.score) + '점' + (save.endless.grade ? ' (' + save.endless.grade + ')' : ''));
    if (save.challenge.score) best.push('챌린지 ' + comma(save.challenge.score) + '점');
    el.reportBest.textContent = best.length ? '이 기기 최고 기록 — ' + best.join(' · ') : '';
    el.reportStage.textContent = mode === 'campaign' ? '스테이지 선택' : '모드 선택';
    if (el.teacher) el.teacher.style.display = '';
  }

  function certHtml(mode, grade, acc, isNew) {
    var best = mode === 'timeattack' ? save.timeattack : (mode === 'endless' ? save.endless : (mode === 'challenge' ? save.challenge : save.best));
    var tag = MODES[mode].tag;
    return '' +
      '<div class="cert"' + (isNew ? ' data-new="1"' : '') + '>' + (isNew ? '<span class="cert-new">NEW</span>' : '') +
      '<div class="cert-top"><span>Pickle Arcade · Unit 01</span><span>' + tag + '</span></div>' +
      '<div class="cert-grade" data-grade="' + grade + '">' + grade + '</div>' +
      '<div class="cert-score">' + comma(S.score) + '<span>점</span></div>' +
      '<div class="cert-rows">' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '%</b></div>' +
      '<div><span>벤 수정</span><b>' + S.stat.good + '</b></div>' +
      '<div><span>최고 점수</span><b>' + comma(best.score || 0) + '</b></div>' +
      '</div>' +
      '<div class="cert-best">개인 최고 기록 · ' + (best.grade || '—') + '</div>' +
      '<div class="cert-foot">소인수분해 · 소수 칼날 슬라이스 · ' + new Date().toLocaleDateString('ko-KR') + '</div>' +
      '</div>';
  }

  /* ---------------------------------------------------------------- input */
  function bindInput() {
    el.cv.addEventListener('pointerdown', function (e) {
      if (!S || S.done || paused || helpOpen || wrongState) return;
      e.preventDefault();
      SFX.unlock();
      var r = el.cv.getBoundingClientRect();
      var x = (e.clientX - r.left) * (W / Math.max(1, r.width));
      var y = (e.clientY - r.top) * (H / Math.max(1, r.height));
      strokeBegin(x, y, e.pointerId);
      S.kbMode = false;
      try { el.cv.setPointerCapture(e.pointerId); } catch (err) {}
      el.cv.classList.add('grabbing');
      SFX.play('slash', { p: S.prime });
    }, { passive: false });

    el.cv.addEventListener('pointermove', function (e) {
      if (!stroke || e.pointerId !== stroke.id || !S || paused || wrongState) return;
      e.preventDefault();
      var r = el.cv.getBoundingClientRect();
      var x = (e.clientX - r.left) * (W / Math.max(1, r.width));
      var y = (e.clientY - r.top) * (H / Math.max(1, r.height));
      var evts = [];
      if (e.getCoalescedEvents) {
        try { evts = e.getCoalescedEvents() || []; } catch (err) { evts = []; }
      }
      if (evts.length > 1) {
        for (var i = Math.max(0, evts.length - 8); i < evts.length; i++) {
          var ex = (evts[i].clientX - r.left) * (W / Math.max(1, r.width));
          var ey = (evts[i].clientY - r.top) * (H / Math.max(1, r.height));
          strokeMove(ex, ey);
          pushTrail(ex, ey);
        }
      }
      strokeMove(x, y);
      pushTrail(x, y);
    }, { passive: false });

    function endPtr(e) {
      if (!stroke) return;
      if (e && e.pointerId !== undefined && e.pointerId !== stroke.id) return;
      strokeEnd();
      el.cv.classList.remove('grabbing');
    }
    el.cv.addEventListener('pointerup', endPtr);
    el.cv.addEventListener('pointercancel', endPtr);
    el.cv.addEventListener('lostpointercapture', function () { if (stroke) endPtr({}); });
    el.cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    el.bblades.forEach(function (btn) {
      var downAt = 0;
      /* 누르는 순간 교체 — click(손을 뗄 때)을 기다리지 않는다 */
      btn.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault(); /* 포커스 이동·스크롤 방지 */
        downAt = Date.now();
        SFX.unlock();
        selectPrime(+btn.getAttribute('data-prime'));
      });
      btn.addEventListener('click', function () {
        if (Date.now() - downAt < 1000) return; /* pointerdown에서 이미 처리 */
        SFX.unlock();
        selectPrime(+btn.getAttribute('data-prime'));
      });
    });

    document.addEventListener('keydown', function (e) {
      if (wrongState) {
        if (e.key === 'm' || e.key === 'M') { toggleSound(); return; }
        e.preventDefault();   /* 카드·카운트다운 중에는 베기/칼날/일시정지 키를 모두 막는다 */
        if (wrongState === 'card' && e.key === 'Enter') confirmWrongCard();
        return;
      }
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
        if (/^[1-5]$/.test(k)) {
          e.preventDefault();
          if (!e.repeat) selectPrime([2, 3, 5, 7, 11][+k - 1]);
          return;
        }
        if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'Tab') {
          e.preventDefault();
          moveTarget((k === 'ArrowLeft' || (k === 'Tab' && e.shiftKey)) ? -1 : 1);
          return;
        }
        if (k === 'Enter' || k === ' ') { e.preventDefault(); slashTarget(); return; }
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
    if (el.wrongOk) {
      /* pointerdown·click 둘 다 받되 confirmWrongCard의 상태 가드가 중복 실행을 막는다.
         오버레이가 pointer-events:auto라 뒤 캔버스로 클릭이 통과하지 않는다. */
      el.wrongOk.addEventListener('pointerdown', function (e) { e.preventDefault(); confirmWrongCard(); });
      el.wrongOk.addEventListener('click', function () { confirmWrongCard(); });
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && screen === 'play' && S && !S.done && !paused && !wrongState) setPaused(true);
    });

    el.start.addEventListener('click', function () { SFX.unlock(); SFX.play('start'); startCampaign(0, true); });
    el.cont.addEventListener('click', function () { SFX.unlock(); SFX.play('click'); startCampaign(save.stage || 0, true); });
    el.ta.addEventListener('click', function () { SFX.unlock(); SFX.play('start'); startMode('timeattack'); });
    el.end.addEventListener('click', function () { SFX.unlock(); SFX.play('start'); startMode('endless'); });
    if (el.ch) el.ch.addEventListener('click', function () { SFX.unlock(); SFX.play('start'); startMode('challenge'); });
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
      if (S.mode === 'campaign') startCampaign(S.finishedAll ? 0 : S.stageIdx, true);
      else startMode(S.mode);
    });
    el.reportStage.addEventListener('click', function () { show('title'); });
    el.reportHome.addEventListener('click', function () { global.location.href = '../'; });
    if (el.teacher) el.teacher.addEventListener('click', function () {
      document.body.classList.toggle('teacher');
      el.teacher.textContent = document.body.classList.contains('teacher') ? '교사용 끄기' : '교사용 크게 보기';
    });
  }

  function pushTrail(x, y) {
    if (!S || !isFinite(x + y)) return;
    S.trail.push({ x: x, y: y, age: 0, p: S.prime });
    if (S.trail.length > 26) S.trail.shift();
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
    S.queue = S.stage.list.slice();
    show('play');
    sizeCabinet();
    syncBlades(); syncHUD(); setPrompt();
  }

  function nextStage() {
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
      show('title');
    } else {
      if (!S.done) endRun(S.mode); else show('title');
    }
  }

  function refreshTitleBest() {
    var parts = [];
    if (save.best.score > 0) parts.push('스테이지 ' + comma(save.best.score) + '점' + (save.best.grade ? ' (' + save.best.grade + ')' : ''));
    if (save.timeattack.score > 0) parts.push('타임어택 ' + comma(save.timeattack.score) + '점');
    if (save.endless.score > 0) parts.push('무한 ' + comma(save.endless.score) + '점');
    if (save.challenge && save.challenge.score > 0) parts.push('챌린지 ' + comma(save.challenge.score) + '점');
    el.titleBest.innerHTML = parts.length ? '최고 기록 — ' + parts.join(' · ') : '아직 기록이 없어요 · 첫 판을 열어 보세요';
    el.cont.style.display = (save.stage > 0 || save.cleared || save.best.score > 0) ? '' : 'none';
    el.cont.textContent = save.stage > 0 && !save.cleared ? '이어하기 · ' + (save.stage + 1) + '단계' : '이어하기';
  }

  /* ------------------------------------------------------------------ loop */
  var last = 0;
  var hudT = 0;
  var frameErr = 0, slowFrames = 0, fastFrames = 0;
  function frame(t) {
    /* 다음 프레임을 먼저 예약 — 한 프레임에서 예외가 나도 게임이 영원히 멈추지 않게 [F-40] */
    requestAnimationFrame(frame);
    t = fin(t, last || 0);
    var dt = last ? clamp((t - last) / 1000, 0, 0.05) : 0.016;
    last = t;
    /* 적응형 품질 — 느린 프레임이 이어지면 그림자 블러를 끄고, 회복되면 되돌린다 */
    if (dt > 0.024) { slowFrames++; fastFrames = 0; } else if (dt < 0.0175) { fastFrames++; slowFrames = 0; }
    if (slowFrames > 45 && shadowK > 0) { shadowK = 0; slowFrames = 0; }
    else if (fastFrames > 240 && shadowK < 1) { shadowK = 1; fastFrames = 0; }
    try {
      if (screen === 'play' && S) {
        if (!bgRect.w && Art && Art.ready(W, H)) layoutBg();
        var gdt = dt * clamp(fin(S.timeScale, 1), 0, 8);
        /* [D] 오답 카드·카운트다운 동안은 update 동결(그리기는 계속 — 카드 뒤 화면 유지) */
        if (!paused && !helpOpen && !wrongState) update(gdt);
        drawPlay(t / 1000);
        hudT += dt;
        if (hudT > 0.1) {
          hudT = 0;
          syncHUD(); syncPanels();
          if (S.lastPromptPhase !== S.phase) { S.lastPromptPhase = S.phase; setPrompt(); }
        }
      } else if (screen === 'title') {
        if (!TW) resizeTitle();
        drawTitle(t / 1000);
      }
    } catch (e) {
      if (frameErr < 3) { frameErr++; if (global.console) console.error('[unit1] frame error', e); }
    }
  }

  function setAppHeight() {
    var h = (global.visualViewport && global.visualViewport.height) || global.innerHeight;
    document.documentElement.style.setProperty('--app-h', h + 'px');
  }

  function init() {
    cacheDom();
    cv = el.cv;
    SFX.setEnabled(SFX.enabled());
    try { if (SFX.bgm) SFX.bgm('title'); } catch (e) {}
    el.btnSound.textContent = SFX.enabled() ? '🔊' : '🔇';
    el.btnSound2.textContent = SFX.enabled() ? '🔊' : '🔇';
    setAppHeight();
    bindInput();
    refreshTitleBest();
    resizeTitle();
    syncBlades();
    requestAnimationFrame(function (t) { last = t; requestAnimationFrame(frame); });
  }

  /* 개발·검증용 최소 핸들 (게임 동작에는 관여하지 않음) */
  global.PickleUnit1 = {
    state: function () { return S; },
    data: D,
    start: function (mode, stage) {
      if (!mode || mode === 'campaign') startCampaign(stage || 0, true); else startMode(mode);
    },
    begin: function () { startFromIntro(); },
    blade: function (p) { selectPrime(p); },
    blocks: function () {
      return S ? S.blocks.map(function (b) {
        return { id: b.id, x: Math.round(b.x), y: Math.round(b.y), r: Math.round(b.r), n: b.n, kind: b.kind, prime: b.isPrime, one: b.isOne, need: b.need };
      }) : null;
    },
    sliceAt: function (x, y, p) {
      if (!S) return null;
      if (p) selectPrime(p);
      var b = blockAt(x, y);
      if (b) { hitAt(b, rnd(-0.7, 0.7)); return { n: b.n, kind: b.kind }; }
      if (S.boss && Math.hypot(x - S.boss.x, y - S.boss.y) < S.boss.r * 1.1) { bossSlice(S.prime, 0.4); return { boss: true }; }
      return null;
    },
    swipe: function (x1, y1, x2, y2) {
      if (!S) return;
      strokeBegin(x1, y1, -1);
      var steps = 8;
      for (var i = 1; i <= steps; i++) {
        var x = lerp(x1, x2, i / steps), y = lerp(y1, y2, i / steps);
        strokeMove(x, y);
        pushTrail(x, y);
      }
      var cuts = stroke ? stroke.cuts : 0;
      if (!stroke) return cuts;   /* 오답 카드가 열려 스와이프가 끊긴 경우 */
      stroke.moved = 40;
      stroke.lx = x2; stroke.ly = y2;
      strokeEnd();
      return cuts;
    },
    spawn: function (n) { if (S) return spawnBlock(n === undefined ? 12 : n); },
    boss: function () { if (S && S.phase === 'fly') { S.queue = []; S.blocks.forEach(function (b) { b.state = 'dead'; }); S.blocks = []; startBoss(); } },
    bossInfo: function () {
      if (!S || !S.boss) return null;
      var b = S.boss;
      return { idx: b.idx, state: b.state, remain: b.remaining, need: b.need, t: Math.round(b.t * 10) / 10, x: Math.round(b.x), y: Math.round(b.y), r: Math.round(b.r) };
    },
    clearStage: function () { if (S && !S.done) stageClear(); },
    timeScale: function (v) { if (S) S.timeScale = v; },
    finish: function () { if (S && !S.done) endRun(S.mode); },
    hud: function () { return { score: S && S.score, combo: S && S.combo, hearts: S && S.hearts, phase: S && S.phase, bladeTier: S && S.bladeTier, bladeCharge: S && S.bladeCharge, bladeMax: S && S.bladeMax }; },
    wrong: function () { return wrongState; }
  };

  function startFromQuery() {
    var m = '', stage = 0;
    try {
      var q = new URLSearchParams(window.location.search);
      m = (q.get('mode') || '').toLowerCase();
      stage = parseInt(q.get('stage') || '0', 10) || 0;
    } catch (e) { m = ''; }
    if (m === 'ta' || m === 'timeattack') startMode('timeattack');
    else if (m === 'endless') startMode('endless');
    else if (m === 'challenge') startMode('challenge');
    else if (m === 'stage' && stage > 0) startCampaign(clamp(stage - 1, 0, 4), true);
  }
  function bootAll() { init(); startFromQuery(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAll);
  else bootAll();
})(window);
