/* ==========================================================================
   2단원 · 정수와 유리수 — 외계인 침공 · 부호 게이트
   engine.js — 게이트 러너(우주 정거장 교량 원근) + 모선 사격 디펜스 + 리포트
   · 개념 = 조작: 게이트의 식을 계산해 "더 커지는 쪽"으로 분대를 통과시킨다
   · 오답은 벌이 아니라 그 자리에서 짚는 피드백(수직선 비교)으로 돌려준다
   · 화면: 성운 하늘 · 우주 정거장 교량 · 홀로그램 게이트 · SD 우주 해병대 · 외계 군단
   ========================================================================== */
(function (global) {
  'use strict';

  var D = global.Unit2Data;
  var MISS = D.MISS;
  var SAVE = global.ArcadeSave;
  var SFX = global.SFX;

  var SAVE_KEY = SAVE.key(2, 'sign-survival');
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
  function gcd(a, b) { while (b) { var t = a % b; a = b; b = t; } return a || 1; }

  function eqOf(g, n, val) {
    var lb = D.gateLabel(g, n);
    var left = g.expr ? lb : (D.disp(n) + ' ' + lb.charAt(0) + ' ' + lb.slice(1));
    return left + ' = ' + D.disp(val);
  }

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
    el.squadVal = $('#squad-val'); el.hudSquad = $('#hud-squad');
    el.feverBadge = $('#fever-badge'); el.score = $('#hud-score'); el.hudTime = $('#hud-time');
    el.home = $('#btn-home');
    el.prompt = $('#prompt'); el.timerbar = $('#timerbar'); el.timerfill = $('#timerfill');
    el.wrap = $('#wrap'); el.cv = $('#cv');
    el.bossTag = $('#boss-tag'); el.bossShield = $('#boss-shield');
    el.feed = $('#feed'); el.hint = $('#lane-hint');
    el.gateRow = $('#gate-row'); el.gateL = $('#gate-l'); el.gateR = $('#gate-r');
    el.gateBtns = $$('.gate-btn');
    el.bossRow = $('#boss-row'); el.bossBtns = $$('#boss-row button');
    el.clearBadge = $('#clear-badge'); el.clearTitle = $('#clear-title'); el.clearConc = $('#clear-conc');
    el.clearRows = $('#clear-rows'); el.clearNext = $('#btn-clear-next');
    el.clearReport = $('#btn-clear-report'); el.clearHome = $('#btn-clear-home');
    el.reportMount = $('#report-mount'); el.reportCert = $('#report-cert'); el.ribbon = $('#record-ribbon');
    el.reportBest = $('#report-best'); el.reportAgain = $('#btn-report-again');
    el.reportStage = $('#btn-report-stage'); el.reportHome = $('#btn-report-home'); el.teacher = $('#btn-teacher');
    el.help = $('#help'); el.helpClose = $('#btn-help-close');
    el.combo = $('#combo-pop'); el.toast = $('#toast');
    el.cvTitle = $('#cv-title');
  }

  function show(name) {
    screen = name;
    el.screens.forEach(function (s) { s.classList.toggle('on', s.getAttribute('data-screen') === name); });
    if (name === 'title') { resizeTitle(); refreshTitleBest(); }
    if (name === 'play') { requestAnimationFrame(resizePlay); }
    try { window.scrollTo(0, 0); } catch (e) {}
  }

  /* -------------------------------------------------------------- viewport */
  var screen = 'title';
  var cv, ctx, W = 0, H = 0, DPR = 1;
  var G = { f: 620, h: 168, horizon: 0, zSquad: 460, zPass: 420, road: 200, gateTop: 164 };
  var TC, TX, TW = 0, TH = 0, TDPR = 1;
  var stars = [], nebula = [], ufos = [];

  /* 레인 색 — 왼쪽은 시안, 오른쪽은 마젠타 홀로그램 */
  var LANE_COL = ['120,240,255', '255,110,225'];

  function resizePlay() {
    var r = el.wrap.getBoundingClientRect();
    if (!r.width || !r.height) return;
    DPR = Math.min(2, global.devicePixelRatio || 1);
    W = Math.round(r.width); H = Math.round(r.height);
    el.cv.width = Math.round(W * DPR); el.cv.height = Math.round(H * DPR);
    ctx = el.cv.getContext('2d');
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    G.f = clamp(H * 0.94, 380, 820);
    G.horizon = H * 0.4;
    buildBackdrop();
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
    stars = [];
    var n = Math.round(W * H / 5200);
    for (var i = 0; i < n; i++) {
      stars.push({ x: Math.random() * W, y: Math.random() * G.horizon * 1.02, r: rnd(0.5, 1.7), p: rnd(0, 6.3), b: rnd(0.3, 1) });
    }

    /* 성운 덩어리 — 리사이즈 때 한 번만 자리를 정한다 */
    var pal = [
      ['rgba(128,70,214,', 0.34], ['rgba(198,70,178,', 0.26],
      ['rgba(66,96,214,', 0.24], ['rgba(158,84,232,', 0.22]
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

    /* 하늘을 떠다니는 작은 UFO */
    ufos = [];
    for (var u = 0; u < 3; u++) {
      ufos.push({ x: rnd(0.12, 0.86) * W, y: G.horizon * rnd(0.38, 0.76), r: rnd(6, 12), ph: rnd(0, 6.3), sp: rnd(0.4, 0.9) });
    }
  }

  function proj(x, y, z) {
    var s = G.f / Math.max(1, z);
    return { x: W / 2 + x * s, y: G.horizon + (G.h - y) * s, s: s };
  }

  /* ----------------------------------------------------------------- save */
  function saveNow() {
    save.updatedAt = SAVE.nowIso();
    SAVE.write(SAVE_KEY, save);
  }
  function accrueMisses(map) {
    Object.keys(map).forEach(function (k) { save.misses[k] = (save.misses[k] || 0) + map[k]; });
  }

  /* ------------------------------------------------------------------ run */
  var MODES = {
    campaign: { label: '스테이지 모드', base: 400, boss: true },
    timeattack: { label: '60초 타임어택', base: 470, boss: false, time: 60 },
    endless: { label: '무한 웨이브', base: 400, boss: false }
  };
  var S = null;

  function resetFx() {
    S.zs = []; S.bullets = []; S.parts = []; S.floats = [];
    S.shake = 0; S.flash = null; S.feedT = 0;
  }

  function makeCampaignState() {
    return {
      mode: 'campaign', stageIdx: 0, stage: D.STAGES[0],
      ri: -1, round: null, squad: D.STAGES[0].start, lane: 1, squadX: 55, camX: 18,
      score: 0, combo: 0, maxCombo: 0, feverOn: false, feverT: 0,
      hearts: 0, taLeft: 0, elapsed: 0, dist: 0, speed: MODES.campaign.base,
      phase: 'gate', flowT: 0, gateZ: 2400, spawnT: 1.2, fireT: 0,
      boss: null, done: false, dying: false, introIdx: 0,
      stat: {
        total: 0, firstTry: 0, misses: {},
        rows: D.STAGES.map(function (s) { return { badge: s.badge, name: s.name, total: 0, firstTry: 0 }; })
      }
    };
  }

  function startCampaign(idx, fresh) {
    if (fresh || !S || S.mode !== 'campaign' || S.done) { S = makeCampaignState(); resetFx(); }
    enterStage(idx);
    beginStageIntro(idx);
  }

  /* 스테이지 진입: 점수·통계는 이어받고 분대와 전투만 새로 시작 */
  function enterStage(idx) {
    S.stageIdx = idx;
    S.stage = D.STAGES[idx];
    S.ri = -1;
    S.squad = S.stage.start;
    S.phase = 'gate';
    S.boss = null;
    S.round = null;
    S.gateZ = 2400;
    S.done = false;
    S.dying = false;
    S.combo = 0;
    if (S.feverOn) endFever();
    resetFx();
    el.bossTag.classList.remove('on');
    el.feverBadge.classList.remove('on');
    el.hudTime.classList.remove('on');
    el.hudBadge.textContent = S.stage.badge;
    el.hudName.textContent = S.stage.name;
    document.body.classList.remove('fever');
    save.stage = Math.max(save.stage || 0, idx);
    saveNow();
    syncHUD();
  }

  function beginStageIntro(idx) {
    var st = D.STAGES[idx];
    var totalRounds = st.rounds.length + st.boss.questions.length;
    el.introStep.textContent = (idx + 1) + ' / ' + D.STAGES.length;
    el.introDots.innerHTML = D.STAGES.map(function (s, i) {
      return '<span class="idot ' + (i < idx ? 'done' : (i === idx ? 'on' : '')) + '"></span>';
    }).join('');
    el.introBadge.textContent = st.badge;
    el.introName.textContent = st.name;
    el.introConcept.innerHTML = st.concept;
    el.introText.innerHTML = st.intro;
    el.introTip.innerHTML = st.tip;
    el.introRounds.textContent = '게이트 ' + st.rounds.length + ' · 보스 ' + st.boss.questions.length + ' · ' + st.minutes;
    S.introIdx = idx;
    show('intro');
  }

  function startMode(mode) {
    if (mode === 'campaign') return;
    SFX.unlock();
    S = {
      mode: mode, stageIdx: -1, stage: null,
      ri: -1, round: null, squad: 12, lane: 1, squadX: 55, camX: 18,
      score: 0, combo: 0, maxCombo: 0, feverOn: false, feverT: 0,
      hearts: mode === 'endless' ? 3 : 0,
      taLeft: mode === 'timeattack' ? MODES.timeattack.time : 0,
      elapsed: 0, dist: 0, speed: MODES[mode].base,
      phase: 'gate', flowT: 0, gateZ: 2400, spawnT: 1.2, fireT: 0,
      boss: null, done: false,
      stat: { total: 0, firstTry: 0, misses: {}, rows: [{ badge: mode === 'timeattack' ? '⏱' : '∞', name: MODES[mode].label, total: 0, firstTry: 0 }] },
      stageCount: 1, lastPool: -1
    };
    resetFx();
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
        S.squad = st.start;
        toast('증원 분대 도착 · 분대 ' + D.fmt(st.start));
        SFX.play('supply');
        float(W / 2, H * 0.55, '보급', '#8df2df', 22);
      }
      S.round = st.rounds[S.ri];
    } else {
      S.round = pickPoolRound();
      if (S.ri > 0 && S.ri % 5 === 0) {
        S.squad = 12;
        toast('보급 상자 · 분대 12');
        SFX.play('supply');
      }
    }
    S.gateZ = 2400;
    S.phase = 'gate';
    S.flowT = 0;
    S.done = false;
    S.answered = false;
    S.spawnT = 0.9;
    el.gateRow.classList.remove('off');
    el.bossRow.classList.remove('on');
    el.bossTag.classList.remove('on');
    el.timerbar.classList.remove('on');
    el.feed.classList.remove('on');
    el.gateBtns.forEach(function (b) { b.classList.remove('good', 'bad'); b.disabled = false; });
    setLane(S.lane, true);
    refreshGateLabels();
    syncHUD();
    setPrompt('<span class="pl">분대 <b>' + D.disp(S.squad) + '</b></span><span class="pm">더 커지는 게이트로!</span>');
  }

  function pickPoolRound() {
    var el2 = S.elapsed;
    var tier = S.mode === 'timeattack' ? Math.min(3, Math.floor(el2 / 16)) : Math.min(3, Math.floor(el2 / 26));
    var cands = D.POOL.filter(function (r) { return r.tier <= Math.max(1, tier); });
    if (!cands.length) cands = D.POOL;
    var r = pick(cands), guard = 0;
    while (S.lastPool === r && guard++ < 8) r = pick(cands);
    S.lastPool = r;
    return r;
  }

  function refreshGateLabels() {
    el.gateL.textContent = D.gateLabel(S.round.L, S.squad);
    el.gateR.textContent = D.gateLabel(S.round.R, S.squad);
  }

  function setLane(i, silent) {
    S.lane = i;
    el.gateBtns.forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-lane') === i); });
    $$('.lane-hint .ch').forEach(function (c) { c.classList.toggle('on', +c.getAttribute('data-ch') === i); });
    if (!silent) SFX.play('click');
  }

  function setPrompt(html) { el.prompt.innerHTML = html; }

  /* --------------------------------------------------------------- round */
  function resolveGate() {
    var n = S.squad;
    var L = S.round.L, R = S.round.R;
    var lv = D.gateVal(L, n), rv = D.gateVal(R, n);
    var left = S.lane === 0;
    var chosenG = left ? L : R, otherG = left ? R : L;
    var cho = left ? lv : rv, oth = left ? rv : lv;
    var good = cho >= oth - 1e-9;
    var row = S.stat.rows[S.mode === 'campaign' ? S.stageIdx : 0];

    S.stat.total++; row.total++;
    S.answered = true;

    var before = n;
    var wiped = cho <= 0;
    S.squad = clamp(cho, 1, 999);

    el.gateBtns.forEach(function (b) {
      var lane = +b.getAttribute('data-lane');
      b.disabled = true;
      if (lane === S.lane) b.classList.add(good ? 'good' : 'bad');
      if (lane !== S.lane && ((lane === 0 && lv > rv) || (lane === 1 && rv > lv))) b.classList.add('good');
    });

    if (good) {
      S.stat.firstTry++; row.firstTry++;
      S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
      var mult = 1 + Math.min(S.combo, 10) * 0.1;
      var gain = Math.round(120 * mult * (S.feverOn ? 2 : 1));
      S.score += gain;
      SFX.play('gateUp');
      float(W / 2, H * 0.5, '+' + gain, '#9df7a8', 20);
      burst(W / 2 + (left ? -60 : 60), H * 0.58, 16, good ? '#8df2df' : '#ffb3c0');
      flash('rgba(120,240,180,.10)', 0.3);
      if (S.combo >= 3 && !S.feverOn) startFever();
      if (S.combo >= 3) comboPop('COMBO ×' + S.combo);
      syncHUD();
      if (!wiped && cho > before) showFeedGood(S.combo, cho, before);
    } else {
      S.combo = 0;
      if (S.feverOn) endFever();
      var code = chosenG.miss || 'order-mixed';
      S.stat.misses[code] = (S.stat.misses[code] || 0) + 1;
      S.hearts = S.mode === 'endless' ? S.hearts - 1 : S.hearts;
      SFX.play('gateDown'); SFX.play('miss');
      shake(11); flash('rgba(255,90,110,.18)', 0.55);
      slowmo = 0.35; slowT = 0.42;
      showFeedBad(code, chosenG, otherG, n, cho, oth);
      syncHUD();
      if (S.mode === 'endless' && S.hearts <= 0) {
        S.phase = 'resolve'; S.flowT = 1.5; S.dying = true;
        return;
      }
    }
    if (wiped) {
      toast('분대 전멸 직전 — 마지막 1명이 버텼다');
      shake(14);
    }
    setPrompt('<span class="pl">분대 <b>' + D.disp(S.squad) + '</b></span><span class="pm">' +
      (good ? '게이트 통과!' : '손해 — 다음 게이트를 노려요') + '</span>');
    S.phase = 'resolve';
    S.flowT = good ? 0.72 : 1.55;
    S.resolveGood = good;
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

  /* ---------------------------------------------------------------- fever */
  function startFever() {
    S.feverOn = true; S.feverT = 8;
    document.body.classList.add('fever');
    el.feverBadge.classList.add('on');
    SFX.play('fever');
    toast('FEVER — 연사·점수 2배');
    flash('rgba(245,166,35,.14)', 0.4);
  }
  function endFever() {
    S.feverOn = false; S.feverT = 0;
    document.body.classList.remove('fever');
    el.feverBadge.classList.remove('on');
  }

  /* ----------------------------------------------------------------- boss */
  function startBoss() {
    var b = S.stage.boss;
    S.phase = 'bossIn';
    S.flowT = 1.5;
    S.boss = {
      hp: b.hp, maxHp: b.hp, name: b.name, intro: b.intro,
      questions: b.questions.slice(), left: shuffle(b.questions.slice()),
      cur: null, pending: 'next', hitT: 0, defeated: false, appear: 0
    };
    S.zs.length = 0;
    el.gateRow.classList.add('off');
    el.bossRow.classList.remove('on');
    el.bossTag.classList.add('on');
    el.bossShield.textContent = b.hp;
    el.timerbar.classList.remove('on');
    el.feed.classList.remove('on');
    setPrompt('<span class="boss-q"><span class="lbl">보스 등장</span><b>' + b.name + '</b></span>');
    SFX.play('bossBreak');
    shake(8);
  }

  function nextBossQuestion() {
    var b = S.boss;
    if (!b.left.length) b.left = shuffle(b.questions.slice());
    var q = b.left.pop();
    if (b.cur && q.q === b.cur.q.q && b.left.length) { b.left.unshift(q); q = b.left.pop(); }
    var opts = shuffle([{ v: q.a, ok: true }].concat(q.opts.map(function (o) { return { v: o.v, code: o.code, ok: false }; })));
    b.cur = { q: q, opts: opts, t: 12, total: 12, attempted: false, locked: false };
    S.phase = 'boss';
    S.flowT = 0;
    el.timerbar.classList.add('on');
    el.bossRow.classList.add('on');
    el.gateRow.classList.add('off');
    el.feed.classList.remove('on');
    el.bossBtns.forEach(function (btn, i) {
      var o = opts[i];
      btn.className = '';
      btn.disabled = false;
      btn.querySelector('.ov').textContent = fmtOpt(o.v);
      btn.querySelector('i').textContent = String(i + 1);
    });
    setPrompt('<span class="boss-q"><span class="lbl">방패의 식</span><b>' + q.q + '</b></span>');
    updateTimerUI();
  }

  function bossAnswer(i) {
    if (!S || S.phase !== 'boss') return;
    var b = S.boss, cur = b.cur;
    if (!cur || cur.locked) return;
    var o = cur.opts[i];
    if (!o) return;
    var ok = !!o.ok;
    var row = S.stat.rows[S.mode === 'campaign' ? S.stageIdx : 0];
    var first = !cur.attempted;
    if (first) { cur.attempted = true; S.stat.total++; row.total++; }

    if (ok) {
      if (first) { S.stat.firstTry++; row.firstTry++; }
      cur.locked = true;
      S.score += Math.round((240 + 160 * (cur.t / cur.total)) * (S.feverOn ? 2 : 1));
      S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
      if (S.combo >= 3 && !S.feverOn) startFever();
      S.boss.hp--;
      b.pending = S.boss.hp <= 0 ? 'die' : 'next';
      b.hitT = 0;
      S.phase = 'bossHit';
      S.flowT = S.boss.hp <= 0 ? 1.5 : 0.5;
      el.bossBtns[i].className = 'good';
      el.bossBtns.forEach(function (btn) { btn.disabled = true; });
      if (S.boss.hp <= 0) { el.bossRow.classList.remove('on'); el.timerbar.classList.remove('on'); }
      el.bossShield.textContent = Math.max(0, S.boss.hp);
      SFX.play('bossHit'); if (S.boss.hp <= 0) SFX.play('bossBreak');
      var sp = shieldPoint();
      burst(sp.x, sp.y, S.boss.hp <= 0 ? 46 : 22, '#ffd98a', 1.3);
      float(sp.x, sp.y - 10, '+' + Math.round(240 + 160 * (cur.t / cur.total)), '#ffe6a8', 18);
      shake(S.boss.hp <= 0 ? 18 : 6);
      flash('rgba(255,230,160,.14)', 0.35);
      syncHUD();
    } else {
      cur.locked = true;
      S.combo = 0; if (S.feverOn) endFever();
      var code = o.code || 'order-mixed';
      S.stat.misses[code] = (S.stat.misses[code] || 0) + 1;
      S.squad = Math.max(1, Math.round((S.squad - 2) * 10) / 10);
      b.pending = 'stay';
      b.hitT = 0;
      S.phase = 'bossHit';
      S.flowT = 1.5;
      el.bossBtns[i].className = 'bad';
      el.bossBtns.forEach(function (btn) { btn.disabled = true; });
      SFX.play('miss'); SFX.play('hurt');
      shake(13); flash('rgba(255,70,90,.2)', 0.6);
      var cp = proj(0, 0, 520);
      burst(cp.x, cp.y - 20, 20, '#ff8fa3', 1);
      showBossFeed(code, cur.q);
      syncHUD();
    }
  }

  function afterBossHit() {
    var b = S.boss;
    if (b.pending === 'die') {
      S.phase = 'bossDown';
      S.flowT = 1.7;
      el.bossRow.classList.remove('on');
      el.timerbar.classList.remove('on');
      setPrompt('<span class="boss-q"><span class="lbl">방패 파괴</span><b>' + b.name + ' 격파!</b></span>');
      SFX.play('bossWin');
      return;
    }
    if (b.pending === 'stay') {
      b.cur.locked = false;
      b.cur.t = b.cur.total;
      S.phase = 'boss';
      el.feed.classList.remove('on');
      el.bossBtns.forEach(function (btn, i) {
        btn.className = '';
        btn.disabled = false;
        btn.querySelector('.ov').textContent = fmtOpt(b.cur.opts[i].v);
      });
      updateTimerUI();
      return;
    }
    nextBossQuestion();
  }

  function shieldPoint() {
    return { x: W / 2, y: G.horizon + (H - G.horizon) * 0.52 };
  }

  /* -------------------------------------------------------------- end run */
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
    el.clearNext.style.display = '';
    S.phase = 'done';
    show('clear');
  }

  function endRun(mode) {
    if (!S || S.done) return;
    S.done = true;
    S.phase = 'done';
    var row = S.stat.rows[S.mode === 'campaign' ? S.stageIdx : 0];
    var acc = S.stat.total ? S.stat.firstTry / S.stat.total : 0;
    var grade = gradeFor(mode, acc, S.score, mode === 'campaign');
    var isNew = false;

    if (mode === 'campaign') {
      isNew = S.score > (save.best.score || 0);
      if (isNew || !save.best.grade) { save.best.score = S.score; save.best.grade = grade; save.best.accuracy = acc; save.best.combo = S.maxCombo; }
    } else if (mode === 'timeattack') {
      isNew = S.score > (save.timeattack.score || 0);
      if (isNew) { save.timeattack = { score: S.score, grade: grade, accuracy: acc }; }
    } else {
      isNew = S.score > (save.endless.score || 0);
      if (isNew) { save.endless = { score: S.score, grade: grade, waves: S.ri + 1, accuracy: acc }; }
    }
    accrueMisses(S.stat.misses);
    save.updatedAt = SAVE.nowIso();
    SAVE.write(SAVE_KEY, save);
    endFever();
    el.combo.classList.remove('show');
    el.combo.textContent = '';
    renderReport(mode, acc, grade, isNew);
    show('report');
  }

  function gradeFor(mode, acc, score, full) {
    if (mode === 'campaign') {
      if (!full) return acc >= 0.8 ? 'A' : acc >= 0.65 ? 'B' : 'C';
      if (acc >= 0.92) return 'S+';
      if (acc >= 0.82) return 'S';
      if (acc >= 0.68) return 'A';
      if (acc >= 0.5) return 'B';
      return 'C';
    }
    if (mode === 'timeattack') {
      if (score >= 4200) return 'S+';
      if (score >= 3100) return 'S';
      if (score >= 2000) return 'A';
      if (score >= 1000) return 'B';
      return 'C';
    }
    if (score >= 6200) return 'S+';
    if (score >= 4400) return 'S';
    if (score >= 2800) return 'A';
    if (score >= 1400) return 'B';
    return 'C';
  }

  /* --------------------------------------------------------------- report */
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
      clearedLabel = S.finishedAll ? '모든 스테이지 · 최종 보스까지' : (S.stage ? S.stage.name : '1단계');
    } else if (mode === 'timeattack') {
      clearedLabel = '60초 · 게이트 ' + S.stat.total + '개';
    } else {
      clearedLabel = '웨이브 ' + (S.ri + 1) + ' · 하트 ' + Math.max(0, S.hearts);
    }
    var d = {
      title: mode === 'campaign' ? '수업 마무리 리포트' : (mode === 'timeattack' ? '타임어택 리포트' : '무한 웨이브 리포트'),
      unitLabel: '2단원 · 정수와 유리수',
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
      teacherLine: top ? top.line : '오늘은 <b>부호를 방향으로</b> 읽는 것만 다시 짚어 주세요.'
    };
    global.ArcadeReport.mount(el.reportMount, d);
    el.ribbon.classList.toggle('on', !!isNew);
    var headEl = el.reportMount.querySelector('.rep-head');
    if (headEl) headEl.appendChild(el.ribbon);
    el.reportCert.innerHTML = mode === 'campaign' ? '' : certHtml(mode, grade, acc, isNew);
    var best = [];
    if (save.best.score) best.push('스테이지 ' + save.best.score.toLocaleString() + '점' + (save.best.grade ? ' (' + save.best.grade + ')' : ''));
    if (save.timeattack.score) best.push('타임어택 ' + save.timeattack.score.toLocaleString() + '점' + (save.timeattack.grade ? ' (' + save.timeattack.grade + ')' : ''));
    if (save.endless.score) best.push('무한 ' + save.endless.score.toLocaleString() + '점' + (save.endless.grade ? ' (' + save.endless.grade + ')' : ''));
    el.reportBest.textContent = best.length ? '이 기기 최고 기록 — ' + best.join(' · ') : '';
    el.reportStage.style.display = '';
    el.reportStage.textContent = mode === 'campaign' ? '스테이지 선택' : '모드 선택';
    el.teacher.style.display = '';
  }

  function certHtml(mode, grade, acc, isNew) {
    var best = mode === 'timeattack' ? save.timeattack : save.endless;
    return '' +
      '<div class="cert">' + (isNew ? '<span class="cert-new">NEW</span>' : '') +
      '<div class="cert-top"><span>Pickle Arcade · Unit 02</span><span>' + (mode === 'timeattack' ? '60S ATTACK' : 'ENDLESS') + '</span></div>' +
      '<div class="cert-grade" data-grade="' + grade + '">' + grade + '</div>' +
      '<div class="cert-score">' + S.score.toLocaleString() + '<span>점</span></div>' +
      '<div class="cert-rows">' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '%</b></div>' +
      '<div><span>' + (mode === 'timeattack' ? '게이트' : '웨이브') + '</span><b>' + (mode === 'timeattack' ? S.stat.total : (S.ri + 1)) + '</b></div>' +
      '<div><span>최고 점수</span><b>' + (best.score || 0).toLocaleString() + '</b></div>' +
      '</div>' +
      '<div class="cert-best">개인 최고 기록 · ' + (best.grade || '—') + '</div>' +
      '<div class="cert-foot">정수와 유리수 · 부호 게이트 · ' + new Date().toLocaleDateString('ko-KR') + '</div>' +
      '</div>';
  }

  /* ------------------------------------------------------------------- fx */
  var slowmo = 1, slowT = 0;
  function shake(m) { S.shake = Math.max(S.shake, m); }
  function flash(col, a) { S.flash = { col: col, a: a }; }
  function float(x, y, text, col, size) {
    S.floats.push({ x: x, y: y, text: text, col: col || '#fff', size: size || 16, life: 1.1, max: 1.1, vy: -38 });
  }
  function burst(x, y, n, col, spread) {
    spread = spread || 0.7;
    n = Math.min(n, 40);
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = rnd(30, 180) * spread;
      S.parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, life: rnd(0.3, 0.8), max: 0.8, size: rnd(1.4, 3.6), col: col });
    }
  }
  function toast(msg, ms) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(el.toast._t);
    el.toast._t = setTimeout(function () { el.toast.classList.remove('show'); el.toast.textContent = ''; }, ms || 1700);
  }
  function comboPop(text) {
    el.combo.textContent = text;
    el.combo.classList.remove('show');
    void el.combo.offsetWidth;
    el.combo.classList.add('show');
  }

  function showFeedBad(code, chosenG, otherG, n, cho, oth) {
    var m = MISS[code] || { label: '계산 실수', note: '식을 한 단계씩 다시 계산해 보세요.' };
    var dmg = Math.round((oth - cho) * 10) / 10;
    el.feed.className = 'feed on';
    el.feed.innerHTML =
      '<div class="ft"><span class="tag">손해</span>' + m.label + '</div>' +
      '<div class="fq">고른 쪽 <b>' + eqOf(chosenG, n, cho) + '</b></div>' +
      '<div class="fq">반대쪽 <b>' + eqOf(otherG, n, oth) + '</b> — ' + D.disp(Math.abs(dmg)) + '만큼 작아짐</div>' +
      '<p>' + m.note + '</p>' +
      numberlineSvg(cho, oth);
    clearTimeout(el.feed._t);
    el.feed._t = setTimeout(function () { el.feed.classList.remove('on'); }, 2600);
  }

  function showFeedGood(combo, cho, before) {
    el.feed.className = 'feed on good';
    el.feed.innerHTML =
      '<div class="ft">좋아요 · ' + combo + '연속</div>' +
      '<div class="fq">분대 <b>' + D.disp(before) + ' → ' + D.disp(cho) + '</b></div>';
    clearTimeout(el.feed._t);
    el.feed._t = setTimeout(function () { el.feed.classList.remove('on'); }, 1100);
  }

  function showBossFeed(code, q) {
    var m = MISS[code] || { label: '계산 실수', note: '한 단계씩 다시 계산해 보세요.' };
    el.feed.className = 'feed on';
    el.feed.innerHTML =
      '<div class="ft"><span class="tag">반격</span>' + m.label + '</div>' +
      '<div class="fq">' + q.q + ' = <b>' + fmtOpt(q.a) + '</b></div>' +
      '<p>' + m.note + '</p>';
    clearTimeout(el.feed._t);
    el.feed._t = setTimeout(function () { el.feed.classList.remove('on'); }, 3200);
  }

  function numberlineSvg(a, b) {
    var lo = Math.min(a, b), hi = Math.max(a, b);
    var min = Math.min(0, Math.floor(lo - 1)), max = Math.ceil(hi + 1);
    var span = max - min;
    var step = span <= 8 ? 1 : span <= 16 ? 2 : 5;
    var w = 320, h = 46, pad = 14;
    function X(v) { return pad + (v - min) / span * (w - pad * 2); }
    var ticks = '';
    for (var v = Math.ceil(min / step) * step; v <= max; v += step) {
      var x = X(v);
      ticks += '<line x1="' + x.toFixed(1) + '" y1="24" x2="' + x.toFixed(1) + '" y2="29" stroke="rgba(146,178,205,.4)" stroke-width="1"/>' +
        '<text x="' + x.toFixed(1) + '" y="41" fill="rgba(146,178,205,.65)" font-size="8" text-anchor="middle" font-family="monospace">' + D.disp(v) + '</text>';
    }
    var goodX = X(hi), badX = X(lo);
    return '<svg class="nline" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' +
      '<line x1="' + pad + '" y1="24" x2="' + (w - pad) + '" y2="24" stroke="rgba(146,178,205,.35)" stroke-width="1.2"/>' +
      ticks +
      '<circle cx="' + badX.toFixed(1) + '" cy="24" r="4" fill="#ff8fa3"/>' +
      '<text x="' + badX.toFixed(1) + '" y="14" fill="#ffb3c0" font-size="10" text-anchor="middle" font-family="monospace">' + D.disp(lo) + '</text>' +
      '<circle cx="' + goodX.toFixed(1) + '" cy="24" r="4" fill="#8df2df"/>' +
      '<text x="' + goodX.toFixed(1) + '" y="14" fill="#8df2df" font-size="10" text-anchor="middle" font-family="monospace">' + D.disp(hi) + '</text>' +
      '</svg>';
  }

  /* --------------------------------------------------------------- update */
  var last = 0;
  function frame(t) {
    var dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016;
    last = t;
    if (screen === 'play' && S) {
      update(dt);
      drawPlay(t / 1000);
    } else if (screen === 'title') {
      drawTitle(t / 1000);
    }
    requestAnimationFrame(frame);
  }

  function update(dt) {
    if (S.done && S.phase === 'done') { updateFx(dt); return; }
    if (slowT > 0) { slowT -= dt; slowmo = lerp(slowmo, 1, dt * 3.5); } else slowmo = 1;
    var d = dt * slowmo;
    S.elapsed += dt;
    S.dist += S.speed * d;

    if (S.feverOn) {
      S.feverT -= dt;
      if (S.feverT <= 0) endFever();
    }
    if (S.mode === 'timeattack') {
      S.taLeft -= dt;
      if (S.taLeft <= 0) { S.taLeft = 0; syncHUD(); return endRun('timeattack'); }
      S.speed = MODES.timeattack.base * (1 + Math.min(0.4, S.elapsed * 0.008));
    } else if (S.mode === 'endless') {
      S.speed = MODES.endless.base * (1 + Math.min(0.75, S.elapsed * 0.014));
    }

    updateFx(d);

    if (S.phase === 'gate') {
      S.gateZ -= S.speed * d;
      updateRunner(d);
      if (S.gateZ <= G.zPass) resolveGate();
    } else if (S.phase === 'resolve') {
      S.flowT -= dt;
      updateRunner(d);
      if (S.flowT <= 0) {
        if (S.dying) { S.dying = false; return endRun('endless'); }
        afterRound();
      }
    } else if (S.phase === 'boss') {
      S.boss.cur.t -= dt;
      if (S.boss.cur.t <= 0) bossTimeout();
      updateTimerUI();
    } else if (S.phase === 'bossHit') {
      S.flowT -= dt;
      if (S.flowT <= 0) afterBossHit();
    } else if (S.phase === 'bossIn') {
      S.boss.appear = Math.min(1, S.boss.appear + d * 1.6);
      S.flowT -= dt;
      if (S.flowT <= 0) nextBossQuestion();
    } else if (S.phase === 'bossDown') {
      S.boss.appear = Math.max(0, S.boss.appear - d * 1.3);
      S.flowT -= dt;
      if (S.flowT <= 0) { S.boss.defeated = true; stageClear(); }
    }
    syncHUDThrottled(dt);
  }

  function bossTimeout() {
    var b = S.boss, cur = b.cur;
    if (!cur || cur.locked) return;
    if (!cur.attempted) { cur.attempted = true; S.stat.total++; S.stat.rows[S.mode === 'campaign' ? S.stageIdx : 0].total++; }
    cur.t = cur.total;
    S.squad = Math.max(1, S.squad - 2);
    S.combo = 0; if (S.feverOn) endFever();
    SFX.play('hurt'); shake(9); flash('rgba(255,70,90,.16)', 0.5);
    toast('시간 초과 — 보스가 반격했다');
    syncHUD();
  }

  function updateTimerUI() {
    if (!el.timerbar.classList.contains('on') || !S.boss || !S.boss.cur) return;
    var r = clamp(S.boss.cur.t / S.boss.cur.total, 0, 1);
    el.timerfill.style.transform = 'scaleX(' + r + ')';
    el.timerfill.classList.toggle('low', r < 0.35);
  }

  var hudT = 0;
  function syncHUDThrottled(dt) {
    hudT += dt;
    if (hudT < 0.1) return;
    hudT = 0;
    syncHUD();
  }

  function syncHUD() {
    if (!S) return;
    el.squadVal.textContent = D.disp(S.squad);
    el.score.textContent = S.score.toLocaleString();
    if (S.mode === 'timeattack') {
      el.hudTime.classList.add('on');
      el.hudTime.textContent = '⏱ ' + S.taLeft.toFixed(1);
      el.hudTime.classList.toggle('hot', S.taLeft < 10);
    } else if (S.mode === 'endless') {
      el.hudTime.classList.add('on');
      el.hudTime.textContent = '♥'.repeat(Math.max(0, S.hearts)) + '♡'.repeat(Math.max(0, 3 - S.hearts));
      el.hudTime.classList.remove('hot');
    }
    if (S.boss) el.bossShield.textContent = Math.max(0, S.boss.hp);
    if (S.mode === 'campaign') {
      var dots = D.STAGES.map(function (s, i) {
        return '<span class="pdot ' + (i < S.stageIdx ? 'done' : i === S.stageIdx ? 'on' : '') + '"></span>';
      }).join('');
      if (el.hudDots.innerHTML !== dots) el.hudDots.innerHTML = dots;
    }
  }

  function updateRunner(d) {
    /* 분대·카메라 레인 이동 */
    var tx = S.lane === 0 ? -55 : 55;
    S.squadX = lerp(S.squadX, tx, Math.min(1, d * 9));
    S.camX = lerp(S.camX, S.lane === 0 ? -16 : 16, Math.min(1, d * 6));

    /* 외계 군단 스폰 */
    if (S.zs.length < 14) {
      S.spawnT -= d;
      if (S.spawnT <= 0) {
        var n = Math.random() > 0.45 ? 3 : 2;
        for (var i = 0; i < n; i++) spawnAlien();
        S.spawnT = rnd(1.5, 2.4);
      }
    }
    /* 자동 사격 */
    S.fireT -= d;
    if (S.fireT <= 0 && S.zs.length) {
      S.fireT = Math.max(0.08, 0.55 / (1 + S.squad * 0.05) / (S.feverOn ? 2 : 1));
      shootNearest();
    }
    /* 외계 군단 이동 — 드론은 느리게 떠서 좌우로 흔들린다 */
    for (var k = S.zs.length - 1; k >= 0; k--) {
      var z = S.zs[k];
      if (z.type === 'drone') {
        z.z -= (118 + S.speed * 0.18) * d;
        z.ph += d * 3.4;
        z.x += Math.sin(z.ph * 0.8) * 24 * d;
      } else {
        z.z -= (150 + S.speed * 0.28) * d;
        z.ph += d * 7;
      }
      if (z.z < G.zPass + 12) {
        S.zs.splice(k, 1);
        S.squad = Math.max(1, S.squad - 1);
        SFX.play('hurt'); shake(6);
        var sp = proj(z.x, 0, G.zPass + 30);
        burst(sp.x, sp.y - 30, 8, '#ff8fa3', 0.6);
        float(sp.x, sp.y - 40, '−1', '#ff9aa9', 15);
        if (S.phase === 'gate' && S.round) {
          refreshGateLabels();
          setPrompt('<span class="pl">분대 <b>' + D.disp(S.squad) + '</b></span><span class="pm">더 커지는 게이트로!</span>');
        }
        syncHUD();
      }
    }
    /* 총알 */
    for (var b = S.bullets.length - 1; b >= 0; b--) {
      var bl = S.bullets[b];
      bl.t += d;
      if (bl.t >= bl.dur) {
        if (bl.zombie) {
          var zz = bl.zombie;
          if (!zz.dead) {
            zz.hp--;
            if (zz.hp <= 0) {
              zz.dead = true;
              var idx = S.zs.indexOf(zz);
              if (idx >= 0) S.zs.splice(idx, 1);
              var pz = proj(zz.x, zz.hgt || 0, zz.z);
              burst(pz.x, pz.y - (zz.type === 'drone' ? 16 : 26), 12, zz.type === 'big' ? '#9dff8a' : '#c79bff', 0.6);
              S.score += (S.feverOn ? 2 : 1) * 6;
              SFX.play('kill');
            }
          }
        }
        S.bullets.splice(b, 1);
      }
    }
  }

  var ztypes = ['kid', 'kid', 'kid', 'drone', 'shield', 'big'];
  function spawnAlien() {
    var type = pick(ztypes);
    var lane = pick([-78, -26, 30, 82]);
    var hp = type === 'shield' ? 3 : (type === 'big' ? 2 : 1);
    S.zs.push({
      x: lane + rnd(-12, 12), z: rnd(1150, 1900), hgt: type === 'drone' ? rnd(28, 46) : 0,
      hp: hp, maxHp: hp, type: type, ph: rnd(0, 6.3), dead: false
    });
  }

  function shootNearest() {
    var best = null;
    for (var i = 0; i < S.zs.length; i++) if (!S.zs[i].dead && (!best || S.zs[i].z < best.z)) best = S.zs[i];
    if (!best) return;
    var from = proj(S.squadX, 16, G.zSquad - 20);
    var to = proj(best.x, best.hgt || 0, best.z);
    S.bullets.push({ x1: from.x, y1: from.y - 14, x2: to.x, y2: to.y - (best.type === 'drone' ? 18 : 26), t: 0, dur: 0.1, zombie: best, col: '#7df6ff' });
    SFX.play('shot');
    S.muzzle = 0.08;
  }

  function updateFx(d) {
    if (S.shake > 0) S.shake = Math.max(0, S.shake - d * 42);
    if (S.flash) { S.flash.a -= d * 2.2; if (S.flash.a <= 0) S.flash = null; }
    if (S.muzzle > 0) S.muzzle -= d;
    for (var i = S.parts.length - 1; i >= 0; i--) {
      var p = S.parts[i];
      p.life -= d; p.x += p.vx * d; p.y += p.vy * d; p.vy += 220 * d;
      if (p.life <= 0) S.parts.splice(i, 1);
    }
    for (var j = S.floats.length - 1; j >= 0; j--) {
      var f = S.floats[j];
      f.life -= d; f.y += f.vy * d;
      if (f.life <= 0) S.floats.splice(j, 1);
    }
  }

  /* ----------------------------------------------------------------- draw */
  function drawPlay(t) {
    if (!ctx || !W || !H) return;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var sx = 0, sy = 0;
    if (S.shake > 0) { sx = rnd(-S.shake, S.shake); sy = rnd(-S.shake, S.shake) * 0.6; }
    ctx.save();
    ctx.translate(sx, sy);

    if (S.phase === 'bossIn' || S.phase === 'boss' || S.phase === 'bossHit' || S.phase === 'bossDown') {
      drawBossScene(t);
    } else {
      drawRunner(t);
    }
    drawFx();
    ctx.restore();

    if (S.flash) {
      ctx.fillStyle = S.flash.col;
      ctx.globalAlpha = clamp(S.flash.a, 0, 1);
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
    if (S.feverOn) {
      var fg = ctx.createRadialGradient(W / 2, H * 0.55, H * 0.25, W / 2, H * 0.55, H * 0.95);
      fg.addColorStop(0, 'rgba(245,166,35,0)');
      fg.addColorStop(1, 'rgba(245,166,35,' + (0.1 + Math.sin(t * 6) * 0.03) + ')');
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, W, H);
    }
    /* 가장자리 비네트 */
    var vg = ctx.createRadialGradient(W / 2, H * 0.5, H * 0.35, W / 2, H * 0.5, H * 0.92);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,.42)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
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

    /* ── 성운 ── */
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

    /* ── 반짝이는 별 ── */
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

    /* ── 원거리 행성 ── */
    var pr = Math.min(W, H) * 0.155;
    var px = W * 0.80, py = hz * 0.31;
    var halo = ctx.createRadialGradient(px, py, pr * 0.85, px, py, pr * 2.3);
    halo.addColorStop(0, 'rgba(150,116,255,.22)');
    halo.addColorStop(0.55, 'rgba(120,80,220,.08)');
    halo.addColorStop(1, 'rgba(110,70,220,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(px, py, pr * 2.3, 0, 6.2832); ctx.fill();
    var pg = ctx.createRadialGradient(px - pr * 0.42, py - pr * 0.44, pr * 0.12, px, py, pr * 1.02);
    pg.addColorStop(0, '#5b4d96');
    pg.addColorStop(0.5, '#33285f');
    pg.addColorStop(1, '#0f0a22');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.arc(px, py, pr, 0, 6.2832); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(px, py, pr, 0, 6.2832); ctx.clip();
    ctx.fillStyle = 'rgba(126,108,214,.20)';
    ctx.beginPath(); ctx.ellipse(px, py - pr * 0.30, pr * 1.02, pr * 0.12, -0.18, 0, 6.2832); ctx.fill();
    ctx.fillStyle = 'rgba(90,70,180,.22)';
    ctx.beginPath(); ctx.ellipse(px, py + pr * 0.26, pr * 1.02, pr * 0.09, 0.10, 0, 6.2832); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(190,165,255,.55)';
    ctx.lineWidth = Math.max(1, pr * 0.022);
    ctx.beginPath(); ctx.arc(px, py, pr * 0.99, Math.PI * 1.02, Math.PI * 1.62); ctx.stroke();

    /* ── 원거리 모선 실루엣 ── */
    drawFarShip(t, hz);

    /* ── 떠다니는 UFO ── */
    for (var u2 = 0; u2 < ufos.length; u2++) {
      var uf = ufos[u2];
      var ux = uf.x + Math.sin(t * uf.sp + uf.ph) * 10;
      var uy = uf.y + Math.cos(t * uf.sp * 0.8 + uf.ph) * 5;
      var ur = uf.r;
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = 'rgba(26,20,52,.95)';
      ctx.beginPath(); ctx.ellipse(ux, uy, ur, ur * 0.32, 0, 0, 6.2832); ctx.fill();
      ctx.fillStyle = 'rgba(58,44,102,.95)';
      ctx.beginPath(); ctx.ellipse(ux, uy - ur * 0.2, ur * 0.46, ur * 0.36, 0, Math.PI, 0); ctx.fill();
      var blink = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 4 + uf.ph * 2));
      ctx.fillStyle = 'rgba(120,240,255,' + blink.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(ux, uy + ur * 0.2, Math.max(0.8, ur * 0.16), 0, 6.2832); ctx.fill();
      ctx.fillStyle = 'rgba(255,110,225,' + (0.9 - blink * 0.5).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(ux - ur * 0.55, uy + ur * 0.06, Math.max(0.6, ur * 0.1), 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.arc(ux + ur * 0.55, uy + ur * 0.06, Math.max(0.6, ur * 0.1), 0, 6.2832); ctx.fill();
      ctx.restore();
    }

    /* ── 지평선 안개 ── */
    var fg = ctx.createLinearGradient(0, hz - 34, 0, hz + 30);
    fg.addColorStop(0, 'rgba(150,90,230,0)');
    fg.addColorStop(0.55, 'rgba(150,100,235,.16)');
    fg.addColorStop(1, 'rgba(60,30,110,0)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, hz - 34, W, 64);
  }

  /* 원거리 모선 — 화면 오른쪽 위에 낮게 떠 있는 실루엣 */
  function drawFarShip(t, hz) {
    var w = Math.min(W * 0.62, 470);
    if (w < 90) return;
    var x0 = W * 0.50, y0 = hz * 0.13;
    var sc = w / 470;
    ctx.save();
    ctx.translate(x0 + Math.sin(t * 0.16) * 6, y0 + Math.cos(t * 0.13) * 3);
    ctx.scale(sc, sc);
    ctx.fillStyle = 'rgba(16,13,36,.94)';
    ctx.beginPath();
    ctx.moveTo(0, 34);
    ctx.lineTo(58, 14);
    ctx.lineTo(150, 2);
    ctx.lineTo(268, 0);
    ctx.lineTo(372, 8);
    ctx.lineTo(452, 24);
    ctx.lineTo(470, 40);
    ctx.lineTo(392, 58);
    ctx.lineTo(250, 66);
    ctx.lineTo(110, 58);
    ctx.lineTo(18, 46);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(24,19,52,.95)';
    ctx.fillRect(120, -12, 90, 16);
    ctx.fillRect(250, -18, 60, 20);
    ctx.fillRect(330, -10, 52, 14);
    for (var i = 0; i < 16; i++) {
      var wx = 60 + i * 22, wy = 30 + (i % 3) * 7;
      var on = (Math.sin(t * 2 + i * 1.7) > -0.3) ? 0.85 : 0.3;
      ctx.fillStyle = i % 4 === 0 ? 'rgba(255,180,90,' + on + ')' : 'rgba(130,220,255,' + (on * 0.8) + ')';
      ctx.fillRect(wx, wy, 4, 2.4);
    }
    var eg = ctx.createLinearGradient(452, 32, 516, 32);
    eg.addColorStop(0, 'rgba(150,120,255,.5)');
    eg.addColorStop(1, 'rgba(150,120,255,0)');
    ctx.fillStyle = eg;
    ctx.beginPath(); ctx.moveTo(452, 28); ctx.lineTo(516, 22); ctx.lineTo(516, 48); ctx.lineTo(452, 52); ctx.closePath(); ctx.fill();
    ctx.restore();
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
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }

  /* 우주 정거장 교량 — 메탈 데크 · 에너지 파이프 · 네온 난간과 비콘 */
  function drawBridge(t) {
    var ROAD = G.road, zN = 275, zF = 5200;
    var hz = G.horizon;

    /* ── 데크 본판 ── */
    var a = proj(-ROAD, 0, zN), b = proj(-ROAD, 0, zF), c = proj(ROAD, 0, zF), d = proj(ROAD, 0, zN);
    var g = ctx.createLinearGradient(0, hz, 0, H);
    g.addColorStop(0, '#222d44');
    g.addColorStop(0.30, '#182134');
    g.addColorStop(1, '#0b101a');
    quad(a, b, c, d, g);

    /* ── 가운데 밝은 주행 플레이트 ── */
    var wa = proj(-118, 0, zN), wb = proj(-118, 0, zF), wc = proj(118, 0, zF), wd = proj(118, 0, zN);
    var wg = ctx.createLinearGradient(0, hz, 0, H);
    wg.addColorStop(0, 'rgba(58,74,104,.55)');
    wg.addColorStop(0.4, 'rgba(38,50,74,.35)');
    wg.addColorStop(1, 'rgba(20,28,44,.15)');
    quad(wa, wb, wc, wd, wg);

    /* ── 가로 이음매(데크 판) ── */
    var seg = 190, off = S.dist % seg;
    for (var i = 0; i < 24; i++) {
      var z0 = zN + 20 - off + i * seg;
      if (z0 < zN) continue;
      var p1 = proj(-ROAD, 0, z0), p2 = proj(ROAD, 0, z0);
      var al = clamp(1 - z0 / 5000, 0.04, 0.4);
      ctx.strokeStyle = 'rgba(150,180,220,' + (al * 0.55).toFixed(3) + ')';
      ctx.lineWidth = Math.max(0.7, 2.2 * p1.s);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,' + (al * 0.5).toFixed(3) + ')';
      ctx.lineWidth = Math.max(0.8, 3.0 * p1.s);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y + 1.6); ctx.lineTo(p2.x, p2.y + 1.6); ctx.stroke();
    }

    /* ── 세로 이음매 ── */
    [-ROAD + 10, -118, -42, 42, 118, ROAD - 10].forEach(function (x) {
      var q1 = proj(x, 0, 300), q2 = proj(x, 0, 4200);
      var lg = ctx.createLinearGradient(q1.x, q1.y, q2.x, q2.y);
      lg.addColorStop(0, 'rgba(150,180,220,.22)');
      lg.addColorStop(0.5, 'rgba(150,180,220,.08)');
      lg.addColorStop(1, 'rgba(150,180,220,0)');
      ctx.strokeStyle = lg; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(q1.x, q1.y); ctx.lineTo(q2.x, q2.y); ctx.stroke();
    });

    /* ── 중앙 주행 점선 ── */
    var seg2 = 150, dash = 74, off2 = S.dist % seg2;
    for (var k = 0; k < 22; k++) {
      var z1 = 380 - off2 + k * seg2;
      if (z1 < 275) continue;
      var s1 = proj(-5, 0, z1), s2 = proj(-5, 0, z1 + dash), s3 = proj(5, 0, z1 + dash), s4 = proj(5, 0, z1);
      var al2 = clamp(1 - z1 / 4400, 0.04, 0.42);
      quad(s1, s2, s3, s4, 'rgba(180,230,255,' + al2.toFixed(3) + ')');
    }

    /* ── 좌우 에너지 파이프 ── */
    [-1, 1].forEach(function (sgn) {
      var xp = sgn * (ROAD + 30);
      var q1 = proj(xp, 3, 300), q2 = proj(xp, 10, 300), q3 = proj(xp, 10, zF), q4 = proj(xp, 3, zF);
      var lg = ctx.createLinearGradient(q1.x, q1.y, q3.x, q3.y);
      lg.addColorStop(0, 'rgba(140,110,235,.24)');
      lg.addColorStop(0.5, 'rgba(130,100,230,.10)');
      lg.addColorStop(1, 'rgba(130,100,230,0)');
      quad(q1, q2, q3, q4, lg);
      /* 파이프 속을 흐르는 빛 */
      var pSeg = 320, pOff = (S.dist * 1.4) % pSeg;
      for (var p = 0; p < 12; p++) {
        var pz = 300 - pOff + p * pSeg;
        if (pz < 300) continue;
        var a1 = proj(xp, 3, pz), a2 = proj(xp, 10, pz), a3 = proj(xp, 10, pz + 70), a4 = proj(xp, 3, pz + 70);
        var pa = clamp(1 - pz / 3800, 0.05, 0.7);
        quad(a1, a2, a3, a4, 'rgba(170,230,255,' + (pa * 0.6).toFixed(3) + ')');
      }
    });

    /* ── 좌우 네온 스트립 ── */
    [-1, 1].forEach(function (sgn) {
      var xa = sgn * (ROAD - 30), xb = sgn * (ROAD - 12);
      var A = proj(xa, 0, zN), B = proj(xa, 0, zF), C = proj(xb, 0, zF), Dd = proj(xb, 0, zN);
      var lg2 = ctx.createLinearGradient(A.x, A.y, B.x, B.y);
      lg2.addColorStop(0, 'rgba(120,235,255,.40)');
      lg2.addColorStop(0.6, 'rgba(120,235,255,.13)');
      lg2.addColorStop(1, 'rgba(120,235,255,0)');
      quad(A, B, C, Dd, lg2);
      var seg3 = 260, off3 = S.dist % seg3;
      for (var m = 0; m < 14; m++) {
        var zz0 = zN - off3 + m * seg3;
        if (zz0 < zN) continue;
        var zz1 = zz0 + 58;
        var u1 = proj(xa, 0, zz0), u2 = proj(xa, 0, zz1), u3 = proj(xb, 0, zz1), u4 = proj(xb, 0, zz0);
        var aa = clamp(1 - zz0 / 4200, 0.05, 0.55);
        quad(u1, u2, u3, u4, 'rgba(165,240,255,' + aa.toFixed(3) + ')');
      }
    });

    drawRails(t);
  }

  /* 난간 — 기둥 · 경고 비콘 · 가로 레일 · 하자드 띠 */
  function drawRails(t) {
    var ROAD = G.road, zN = 270;
    var postSeg = 280, off = S.dist % postSeg;
    var side = [[], []];
    var k, sd, zp, sgn, pb, pt, wpx, al;

    for (k = 0; k < 17; k++) {
      zp = zN - off + k * postSeg;
      if (zp < zN) continue;
      for (sd = 0; sd < 2; sd++) {
        sgn = sd === 0 ? -1 : 1;
        pb = proj(sgn * (ROAD + 6), 0, zp);
        pt = proj(sgn * (ROAD + 6), 46, zp);
        wpx = Math.max(1.3, 6 * pb.s);
        al = clamp(1 - zp / 4400, 0.06, 0.92);

        /* 하자드 띠 (기둥 사이) */
        var zn2 = zp + postSeg;
        var h0 = proj(sgn * ROAD, 0, zp), h1 = proj(sgn * ROAD, 0, zn2);
        var h2 = proj(sgn * (ROAD + 7), 0, zn2), h3 = proj(sgn * (ROAD + 7), 0, zp);
        quad(h0, h1, h2, h3, (k % 2 === 0 ? 'rgba(214,168,54,.20)' : 'rgba(24,30,44,.55)'));

        /* 기둥 */
        ctx.fillStyle = 'rgba(62,76,102,' + (0.92 * al).toFixed(3) + ')';
        ctx.fillRect(pb.x - wpx / 2, pt.y, wpx, pb.y - pt.y);
        ctx.fillStyle = 'rgba(16,22,34,' + (0.9 * al).toFixed(3) + ')';
        ctx.fillRect(pb.x - wpx / 2, pt.y, wpx * 0.42, pb.y - pt.y);
        /* 상단 램프 */
        ctx.fillStyle = 'rgba(130,235,255,' + (0.7 * al).toFixed(3) + ')';
        ctx.fillRect(pb.x - wpx / 2, pt.y, wpx, Math.max(1, wpx * 0.5));

        /* 경고 비콘 */
        var br = Math.max(1.1, 3.6 * pb.s);
        var bl = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 3 + k * 1.3 + sd));
        var bg = ctx.createRadialGradient(pb.x, pt.y - br * 0.6, 0, pb.x, pt.y - br * 0.6, br * 3.4);
        bg.addColorStop(0, 'rgba(255,70,90,' + (0.75 * bl * al).toFixed(3) + ')');
        bg.addColorStop(1, 'rgba(255,70,90,0)');
        ctx.fillStyle = bg;
        ctx.beginPath(); ctx.arc(pb.x, pt.y - br * 0.6, br * 3.4, 0, 6.2832); ctx.fill();
        ctx.fillStyle = 'rgba(255,120,130,' + (al * bl).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(pb.x, pt.y - br * 0.6, br * 0.62, 0, 6.2832); ctx.fill();

        side[sd].push({ z: zp, al: al });
      }
    }

    /* 가로 레일 — 위·중간 두 줄 */
    for (sd = 0; sd < 2; sd++) {
      var arr = side[sd];
      if (arr.length < 2) continue;
      var sg = sd === 0 ? -1 : 1;
      [42, 26].forEach(function (hh, ri) {
        ctx.beginPath();
        for (var i2 = 0; i2 < arr.length; i2++) {
          var q = proj(sg * (ROAD + 6), hh, arr[i2].z);
          if (i2 === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
        }
        ctx.strokeStyle = ri === 0 ? 'rgba(120,232,255,.30)' : 'rgba(92,122,162,.26)';
        ctx.lineWidth = ri === 0 ? 2.2 : 1.1;
        ctx.stroke();
      });
    }
  }

  function drawRunner(t) {
    if (el.hint) el.hint.classList.remove('hide');
    drawSky(t);
    drawGround();
    drawBridge(t);

    /* 외계 군단 (먼 것부터) */
    var zs = S.zs.slice().sort(function (a, b) { return b.z - a.z; });
    for (var i = 0; i < zs.length; i++) drawAlien(zs[i], t);

    /* 홀로그램 게이트 */
    if (S.phase === 'gate' && S.round) {
      var lv = D.gateVal(S.round.L, S.squad), rv = D.gateVal(S.round.R, S.squad);
      drawGate(S.round.L, 0, S.gateZ, S.lane === 0, lv > rv, t);
      drawGate(S.round.R, 1, S.gateZ, S.lane === 1, rv > lv, t);
    }

    /* 분대 */
    drawSquad(t);

    /* 플라즈마 탄 */    drawBullets();

    /* 홀로그램 스캔라인 */
    drawHoloScan(t);
  }

  /* 화면 전체에 얇은 홀로그램 스캔라인 — 아주 약하게 */
  function drawHoloScan(t) {
    ctx.save();
    ctx.globalAlpha = 0.05;
    ctx.fillStyle = 'rgba(180,220,255,.9)';
    var off = (t * 22) % 6;
    for (var y = -6 + off; y < H; y += 6) ctx.fillRect(0, y, W, 1);
    ctx.restore();
  }

  /* 홀로그램 에너지 바리케이드 — 시안(왼쪽) · 마젠타(오른쪽) */
  function drawGate(g, side, z, chosen, better, t) {
    var x0 = side === 0 ? -188 : 6, x1 = side === 0 ? -6 : 188;
    var yTop = G.gateTop;
    var a = proj(x0, 0, z), b = proj(x1, 0, z), c = proj(x1, yTop, z), d = proj(x0, yTop, z);
    var fade = clamp((z - 500) / 430, 0.12, 1) * clamp(1.08 - z / 7000, 0.55, 1);
    var w = Math.abs(b.x - a.x);
    if (w < 2) return;

    var rgb = LANE_COL[side];
    var pulse = 0.72 + 0.28 * Math.sin(t * 3.4 + side * 1.7);
    var emph = chosen ? 1 : 0.42;
    var hgt = a.y - c.y;
    var midX = (a.x + b.x) / 2;

    ctx.save();
    ctx.globalAlpha = fade;

    /* 바닥 접지 발광 */
    var gg = ctx.createRadialGradient(midX, a.y, 1, midX, a.y, Math.max(10, w * 0.8));
    gg.addColorStop(0, 'rgba(' + rgb + ',' + (0.30 * emph * pulse).toFixed(3) + ')');
    gg.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.ellipse(midX, a.y, Math.max(10, w * 0.8), Math.max(4, w * 0.18), 0, 0, 6.2832);
    ctx.fill();

    /* 반투명 패널 */
    var grd = ctx.createLinearGradient(0, c.y, 0, a.y);
    grd.addColorStop(0, 'rgba(' + rgb + ',' + (0.30 * emph).toFixed(3) + ')');
    grd.addColorStop(0.5, 'rgba(' + rgb + ',' + (0.15 * emph).toFixed(3) + ')');
    grd.addColorStop(1, 'rgba(' + rgb + ',' + (0.05 * emph).toFixed(3) + ')');
    quad(a, b, c, d, grd);

    /* 스캔라인 */
    var step = Math.max(3, hgt / 26);
    ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.13 * emph + 0.05).toFixed(3) + ')';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var y = c.y + step; y < a.y - 1; y += step) {
      ctx.moveTo(a.x + 1, y); ctx.lineTo(b.x - 1, y);
    }
    ctx.stroke();
    /* 흘러 내려가는 스캔 밴드 */
    var scan = c.y + ((t * 74) % Math.max(24, hgt));
    ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.45 * emph).toFixed(3) + ')';
    ctx.lineWidth = Math.max(1, w * 0.012);
    ctx.beginPath(); ctx.moveTo(a.x + 1, scan); ctx.lineTo(b.x - 1, scan); ctx.stroke();

    /* 패널 테두리 */
    ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.5 + 0.4 * emph).toFixed(3) + ')';    ctx.lineWidth = chosen ? 2.6 : 1.6;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath();
    ctx.stroke();

    /* 코너 브래킷 */
    var bl = Math.max(6, w * 0.12), bw = Math.max(2, w * 0.02);
    ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.65 + 0.35 * emph).toFixed(3) + ')';
    ctx.lineWidth = bw + 0.8;
    [[a, 1, 1], [b, -1, 1], [d, 1, -1], [c, -1, -1]].forEach(function (cn) {
      var P = cn[0], sx = cn[1], sy = cn[2];
      ctx.beginPath();
      ctx.moveTo(P.x, P.y + sy * bl); ctx.lineTo(P.x, P.y); ctx.lineTo(P.x + sx * bl, P.y);
      ctx.stroke();
    });

    /* 상단 에너지 빔 */
    ctx.save();
    ctx.shadowColor = 'rgba(' + rgb + ',.9)';
    ctx.shadowBlur = 14 * emph;
    ctx.strokeStyle = 'rgba(' + rgb + ',' + (0.7 + 0.3 * emph).toFixed(3) + ')';
    ctx.lineWidth = chosen ? 5 : 3;
    ctx.beginPath(); ctx.moveTo(d.x, c.y); ctx.lineTo(c.x, c.y); ctx.stroke();
    ctx.restore();

    /* 코너 포스트 */
    [a.x, b.x].forEach(function (px2, pi) {
      var pw = Math.max(2, w * 0.045);
      ctx.fillStyle = 'rgba(52,66,92,.95)';
      ctx.fillRect(px2 - pw / 2, c.y - pw * 0.4, pw, a.y - c.y + pw * 0.4);
      ctx.fillStyle = 'rgba(' + rgb + ',' + (0.75 * emph).toFixed(3) + ')';
      ctx.fillRect(px2 - pw * 0.18, c.y, Math.max(1, pw * 0.36), a.y - c.y);
      ctx.fillStyle = 'rgba(10,14,22,.9)';
      ctx.fillRect(px2 - pw / 2, c.y - pw * 0.4, pw, Math.max(1, pw * 0.34));
    });

    /* 라벨 */
    var labelA = clamp((z - 520) / 260, 0, 1);
    var fs = Math.max(8, hgt * 0.30);
    if (w > 34 && labelA > 0.02) {
      var txt = D.gateLabel(g, S.squad);
      ctx.font = '900 ' + fs.toFixed(0) + 'px ui-monospace, Menlo, monospace';
      var tw = ctx.measureText(txt).width;
      if (tw > w * 0.84) { fs = fs * (w * 0.84) / tw; ctx.font = '900 ' + fs.toFixed(0) + 'px ui-monospace, Menlo, monospace'; }
      var mid = { x: midX, y: c.y + hgt * 0.30 };
      ctx.globalAlpha = fade * labelA;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(' + rgb + ',.85)';
      ctx.shadowBlur = 16 * emph + 6;
      ctx.fillStyle = chosen ? '#ffffff' : 'rgba(232,246,255,.86)';
      ctx.fillText(txt, mid.x, mid.y);
      ctx.shadowBlur = 0;
      /* 작은 레인 표시 */
      var tagFs = Math.max(6, fs * 0.26);
      ctx.font = '700 ' + tagFs.toFixed(1) + 'px ui-monospace, Menlo, monospace';
      ctx.fillStyle = 'rgba(' + rgb + ',' + (0.6 + 0.4 * emph).toFixed(3) + ')';
      ctx.fillText(side === 0 ? '◀ LEFT' : 'RIGHT ▶', mid.x, mid.y + fs * 0.74);
    }

    /* 정답 게이트 표시 */
    if (S.answered && better) {
      ctx.strokeStyle = 'rgba(150,240,180,.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(midX, c.y + hgt * 0.3, Math.max(10, w * 0.14), 0, 6.2832);
      ctx.stroke();
    }
    ctx.restore();
  }

  /* ─────────────── 외계 크리처 ─────────────── */
  var ALIEN = {
    kid: { body: '#a468ea', dark: '#6132a0', eye: '#ffe45c', glow: '255,228,92' },
    big: { body: '#88d566', dark: '#3d8330', eye: '#ff5f7e', glow: '255,95,126' },
    shield: { body: '#9a86ff', dark: '#513fae', eye: '#7dffe0', glow: '125,255,224' },
    drone: { body: '#8f7dff', dark: '#463aa4', eye: '#7df6ff', glow: '125,246,255' }
  };

  function glowOrb(x, y, r, rgb, a) {
    if (r <= 0.2 || a <= 0) return;
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + rgb + ',' + clamp(a, 0, 1).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
  }

  function drawAlien(z, t) {
    var p = proj(z.x, z.hgt || 0, z.z);
    var s = p.s;
    var isB = z.type === 'big', isD = z.type === 'drone';
    var h = (isD ? 34 : isB ? 88 : 60) * s;
    if (h < 3) return;
    var A = ALIEN[z.type] || ALIEN.kid;
    var walk = Math.sin(z.ph);
    var bob = isD ? Math.sin(z.ph * 0.75) * h * 0.16 : Math.abs(walk) * h * 0.06;
    var x = p.x + (isD ? Math.sin(z.ph * 0.5) * h * 0.06 : walk * h * 0.03);
    var y = p.y - bob;
    var al = clamp(1.3 - z.z / 3400, 0.42, 1);

    ctx.save();
    ctx.globalAlpha = al;

    if (isD) {
      /* ── 떠다니는 미니 UFO 드론 ── */
      glowOrb(p.x, p.y, h * 0.55, '125,246,255', 0.14);
      var beam = ctx.createLinearGradient(p.x, y, p.x, p.y);
      beam.addColorStop(0, 'rgba(125,246,255,.16)');
      beam.addColorStop(1, 'rgba(125,246,255,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(x - h * 0.16, y + h * 0.1); ctx.lineTo(x + h * 0.16, y + h * 0.1);
      ctx.lineTo(x + h * 0.44, p.y); ctx.lineTo(x - h * 0.44, p.y);
      ctx.closePath(); ctx.fill();

      var rw = h * 0.66;
      var bodyG = ctx.createLinearGradient(0, y - h * 0.2, 0, y + h * 0.3);
      bodyG.addColorStop(0, A.body);
      bodyG.addColorStop(1, A.dark);
      ctx.fillStyle = bodyG;
      ctx.beginPath(); ctx.ellipse(x, y, rw, h * 0.28, 0, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = 'rgba(190,180,255,.5)';
      ctx.lineWidth = Math.max(0.8, h * 0.03);
      ctx.beginPath(); ctx.ellipse(x, y, rw, h * 0.28, 0, 0, 6.2832); ctx.stroke();
      /* 돔 */
      ctx.fillStyle = 'rgba(190,210,255,.32)';
      ctx.beginPath(); ctx.ellipse(x, y - h * 0.14, rw * 0.46, h * 0.26, 0, Math.PI, 0); ctx.fill();
      /* 조명 */
      var blink = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 6 + z.ph));
      for (var l = -1; l <= 1; l++) {
        var lr = l === 0 ? '255,120,230' : A.glow;
        glowOrb(x + l * rw * 0.5, y + h * 0.2, h * 0.26, lr, 0.6 * blink);
        ctx.fillStyle = l === 0 ? 'rgba(255,180,240,.95)' : A.eye;
        ctx.beginPath(); ctx.arc(x + l * rw * 0.5, y + h * 0.2, Math.max(0.6, h * 0.05), 0, 6.2832); ctx.fill();
      }
      /* 중앙 눈 */
      glowOrb(x, y - h * 0.18, h * 0.2, '255,255,255', 0.3);
    } else {
      /* ── 걷거나 통통 튀는 외계 크리처 ── */
      var bw = h * 0.44, bh = h * 0.52;
      var by = y - h * 0.52;

      /* 지면 그림자 */
      ctx.fillStyle = 'rgba(0,0,0,.38)';
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 1, h * 0.4, h * 0.1, 0, 0, 6.2832); ctx.fill();

      /* 다리 */
      ctx.fillStyle = A.dark;
      var legSw = walk * h * 0.06;
      rr(ctx, x - bw * 0.68, y - h * 0.30 + legSw * 0.4, bw * 0.42, h * 0.30, bw * 0.2); ctx.fill();
      rr(ctx, x + bw * 0.26, y - h * 0.30 - legSw * 0.4, bw * 0.42, h * 0.30, bw * 0.2); ctx.fill();

      /* 몸통 */
      var bodyG2 = ctx.createLinearGradient(x, by - bh, x, by + bh);
      bodyG2.addColorStop(0, A.body);
      bodyG2.addColorStop(1, A.dark);
      ctx.fillStyle = bodyG2;
      ctx.beginPath(); ctx.ellipse(x, by, bw, bh, 0, 0, 6.2832); ctx.fill();
      /* 배 */
      ctx.fillStyle = 'rgba(255,255,255,.15)';
      ctx.beginPath(); ctx.ellipse(x, by + bh * 0.24, bw * 0.5, bh * 0.4, 0, 0, 6.2832); ctx.fill();

      /* 팔 */
      ctx.fillStyle = A.dark;
      var armY = by - bh * 0.04;
      ctx.beginPath(); ctx.ellipse(x - bw * 1.0, armY + walk * h * 0.04, bw * 0.26, bh * 0.3, -0.3, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + bw * 1.0, armY - walk * h * 0.04, bw * 0.26, bh * 0.3, 0.3, 0, 6.2832); ctx.fill();

      /* 뿔 (큰 크리처) */
      if (isB) {
        ctx.strokeStyle = '#2f5f26';
        ctx.lineWidth = Math.max(1, h * 0.05);
        [-1, 1].forEach(function (sg) {
          ctx.beginPath();
          ctx.moveTo(x + sg * bw * 0.5, by - bh * 0.6);
          ctx.lineTo(x + sg * bw * 0.8, by - bh * 1.12);
          ctx.stroke();
        });
      }

      /* 더듬이 */
      ctx.strokeStyle = A.dark;
      ctx.lineWidth = Math.max(0.9, h * 0.032);
      ctx.lineCap = 'round';
      var ax = Math.sin(t * 3 + z.ph) * h * 0.05;
      [-1, 1].forEach(function (sg) {
        ctx.beginPath();
        ctx.moveTo(x + sg * bw * 0.32, by - bh * 0.84);
        ctx.quadraticCurveTo(x + sg * bw * 0.72 + ax, by - bh * 1.5, x + sg * bw * 0.5 + ax, by - bh * 1.78);
        ctx.stroke();
        glowOrb(x + sg * bw * 0.5 + ax, by - bh * 1.78, h * 0.17, A.glow, 0.55);
        ctx.fillStyle = A.eye;
        ctx.beginPath(); ctx.arc(x + sg * bw * 0.5 + ax, by - bh * 1.78, Math.max(0.5, h * 0.035), 0, 6.2832); ctx.fill();
      });

      /* 눈 — 크게 발광 */
      var er = h * (isB ? 0.11 : 0.125);
      var ey = by - bh * 0.24;
      [-1, 1].forEach(function (sg) {
        var exx = x + sg * bw * 0.36;
        glowOrb(exx, ey, er * 2.4, A.glow, 0.5);
        var eg = ctx.createRadialGradient(exx, ey - er * 0.2, er * 0.12, exx, ey, er);
        eg.addColorStop(0, '#ffffff');
        eg.addColorStop(0.45, A.eye);
        eg.addColorStop(1, 'rgba(' + A.glow + ',.85)');
        ctx.fillStyle = eg;
        ctx.beginPath(); ctx.ellipse(exx, ey, er * 0.86, er, 0, 0, 6.2832); ctx.fill();
        ctx.fillStyle = 'rgba(20,8,40,.85)';
        ctx.beginPath(); ctx.ellipse(exx + sg * er * 0.1, ey + er * 0.1, er * 0.2, er * 0.42, 0, 0, 6.2832); ctx.fill();
      });

      /* 입 + 이빨 */
      ctx.fillStyle = 'rgba(24,8,38,.75)';
      ctx.beginPath(); ctx.ellipse(x, by + bh * 0.46, bw * 0.36, bh * 0.14, 0, 0, 6.2832); ctx.fill();
      ctx.fillStyle = 'rgba(240,255,255,.85)';
      var teeth = isB ? 4 : 3;
      for (var tt = 0; tt < teeth; tt++) {
        var tx = x - bw * 0.24 + tt * (bw * 0.48 / (teeth - 1));
        ctx.beginPath();
        ctx.moveTo(tx - bw * 0.05, by + bh * 0.36);
        ctx.lineTo(tx + bw * 0.05, by + bh * 0.36);
        ctx.lineTo(tx, by + bh * 0.48);
        ctx.closePath(); ctx.fill();
      }

      /* 에너지 실드 (방패 외계인) */
      if (z.type === 'shield') {
        var rws = bw * 1.22, rhs = bh * 1.35;
        var cys = y - h * 0.2;
        ctx.save();
        ctx.globalAlpha = al * (0.42 + 0.18 * Math.sin(t * 4 + z.ph));
        ctx.beginPath();
        ctx.moveTo(x, cys - rhs);
        ctx.lineTo(x + rws, cys - rhs * 0.35);
        ctx.lineTo(x + rws, cys + rhs * 0.35);
        ctx.lineTo(x, cys + rhs);
        ctx.lineTo(x - rws, cys + rhs * 0.35);
        ctx.lineTo(x - rws, cys - rhs * 0.35);
        ctx.closePath();
        ctx.fillStyle = 'rgba(150,235,255,.14)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(170,245,255,.7)';
        ctx.lineWidth = Math.max(1, h * 0.03);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(170,245,255,.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x - rws * 0.5, cys - rhs * 0.62); ctx.lineTo(x - rws * 0.5, cys + rhs * 0.62);
        ctx.moveTo(x + rws * 0.5, cys - rhs * 0.62); ctx.lineTo(x + rws * 0.5, cys + rhs * 0.62);
        ctx.stroke();
        ctx.restore();
      }
    }

    /* 체력 점 */
    if (z.maxHp > 1) {
      var pipW = h * 0.17;
      var pipY = isD ? y - h * 0.52 : y - h * 1.34;
      for (var q = 0; q < z.maxHp; q++) {
        ctx.fillStyle = q < z.hp ? 'rgba(255,232,150,.95)' : 'rgba(255,255,255,.16)';
        ctx.fillRect(x - (z.maxHp * pipW) / 2 + q * pipW, pipY, pipW * 0.68, Math.max(1.4, h * 0.035));
      }
    }
    ctx.restore();
  }

  function drawSquad(t) {
    var base = proj(S.squadX, 0, G.zSquad);
    var n = clamp(Math.round(S.squad), 1, 12);
    var s = clamp(base.s, 0.7, 1.4);
    var h = 38 * s;
    /* 분대 그림자 */
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.beginPath(); ctx.ellipse(base.x, base.y + 2, h * (0.95 + n * 0.07), h * 0.24, 0, 0, 6.2832); ctx.fill();
    /* 발밑 발광 */
    var gl = ctx.createRadialGradient(base.x, base.y, 2, base.x, base.y, h * 2.4);
    gl.addColorStop(0, 'rgba(120,240,255,.16)');
    gl.addColorStop(1, 'rgba(120,240,255,0)');
    ctx.fillStyle = gl;
    ctx.beginPath(); ctx.arc(base.x, base.y, h * 2.4, 0, 6.2832); ctx.fill();

    var rows = Math.ceil(n / 5);
    var idx = 0;
    for (var r = 0; r < rows; r++) {
      var inRow = Math.min(5, n - r * 5);
      var sc = 1 - r * 0.05;
      for (var c = 0; c < inRow; c++) {
        var ox = (c - (inRow - 1) / 2) * h * 0.66;
        var oz = -r * h * 0.6;
        var bobM = Math.abs(Math.sin(t * 9 + idx * 0.9)) * h * 0.055;
        drawMarine(base.x + ox, base.y + oz - bobM, h * sc, idx, t);
        idx++;
      }
    }

    /* 총구 화염 — 플라즈마 */
    if (S.muzzle > 0) {
      var my = base.y - h * 1.45;
      for (var m = 0; m < 3; m++) {
        var mx = base.x + (m - 1) * h * 0.55;
        glowOrb(mx, my, h * 0.55, '125,246,255', 0.8);
        glowOrb(mx, my, h * 0.26, '255,255,255', 0.9);
        ctx.strokeStyle = 'rgba(190,250,255,.75)';
        ctx.lineWidth = Math.max(1.2, h * 0.07);
        ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx, my - h * 0.55); ctx.stroke();
      }
    }

    /* 분대 숫자 배지 */
    var badge = D.disp(S.squad);
    ctx.font = '900 ' + Math.max(11, h * 0.66).toFixed(0) + 'px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var tw = ctx.measureText(badge).width;
    var bw2 = tw + 20, bh2 = h * 1.1, bx = base.x, by = base.y - h * 2.5;
    ctx.fillStyle = 'rgba(8,16,30,.84)';
    rr(ctx, bx - bw2 / 2, by - bh2 / 2, bw2, bh2, bh2 / 2); ctx.fill();
    ctx.strokeStyle = 'rgba(125,246,255,.8)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#c8f8ff';
    ctx.fillText(badge, bx, by + 1);
  }

  /* SD 우주 해병 — 흰 우주복 · 청록 바이저 · 플라즈마 소총 */
  function drawMarine(x, y, h, i, t) {
    var run = Math.sin(t * 12 + i * 1.6);
    var armor = '#e6edf8', armorD = '#a9bbd2', trim = '#2f6bd8', visor = '#7df6ff';

    /* 다리 */
    ctx.fillStyle = '#33445f';
    ctx.beginPath(); ctx.ellipse(x - h * 0.12, y - h * 0.18 + run * h * 0.05, h * 0.09, h * 0.2, 0, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + h * 0.12, y - h * 0.18 - run * h * 0.05, h * 0.09, h * 0.2, 0, 0, 6.2832); ctx.fill();
    /* 부츠 */
    ctx.fillStyle = '#22303f';
    rr(ctx, x - h * 0.22, y - h * 0.12 + run * h * 0.05, h * 0.2, h * 0.12, h * 0.05); ctx.fill();
    rr(ctx, x + h * 0.02, y - h * 0.12 - run * h * 0.05, h * 0.2, h * 0.12, h * 0.05); ctx.fill();

    /* 백팩 */
    ctx.fillStyle = '#b9c8dc';
    rr(ctx, x - h * 0.2, y - h * 0.62, h * 0.4, h * 0.24, h * 0.08); ctx.fill();
    ctx.fillStyle = 'rgba(125,246,255,.75)';
    ctx.fillRect(x - h * 0.05, y - h * 0.56, h * 0.1, h * 0.06);

    /* 몸통 */
    var bg2 = ctx.createLinearGradient(0, y - h * 0.75, 0, y - h * 0.25);
    bg2.addColorStop(0, '#ffffff');
    bg2.addColorStop(1, armorD);
    ctx.fillStyle = bg2;
    rr(ctx, x - h * 0.19, y - h * 0.78, h * 0.38, h * 0.52, h * 0.13); ctx.fill();
    /* 가슴 엠블럼 */
    ctx.fillStyle = trim;
    rr(ctx, x - h * 0.075, y - h * 0.66, h * 0.15, h * 0.15, h * 0.04); ctx.fill();
    ctx.fillStyle = visor;
    ctx.fillRect(x - h * 0.025, y - h * 0.625, h * 0.05, h * 0.06);
    /* 어깨 패드 */
    ctx.fillStyle = armor;
    ctx.beginPath(); ctx.ellipse(x - h * 0.24, y - h * 0.7, h * 0.11, h * 0.09, -0.3, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + h * 0.24, y - h * 0.7, h * 0.11, h * 0.09, 0.3, 0, 6.2832); ctx.fill();

    /* 헬멧 */
    var hg = ctx.createLinearGradient(0, y - h * 1.02, 0, y - h * 0.74);
    hg.addColorStop(0, '#ffffff');
    hg.addColorStop(1, '#c9d6e8');
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.arc(x, y - h * 0.9, h * 0.19, 0, 6.2832); ctx.fill();
    /* 바이저 */
    glowOrb(x, y - h * 0.87, h * 0.42, '125,246,255', 0.28);
    ctx.fillStyle = visor;
    rr(ctx, x - h * 0.135, y - h * 0.91, h * 0.27, h * 0.09, h * 0.045); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    rr(ctx, x - h * 0.11, y - h * 0.9, h * 0.09, h * 0.03, h * 0.015); ctx.fill();
    /* 헬멧 램프 */
    ctx.fillStyle = 'rgba(125,246,255,.9)';
    ctx.beginPath(); ctx.arc(x, y - h * 1.06, Math.max(0.5, h * 0.022), 0, 6.2832); ctx.fill();

    /* 플라즈마 소총 */
    ctx.strokeStyle = '#1d2b3d';
    ctx.lineWidth = Math.max(1.1, h * 0.075);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + h * 0.1, y - h * 0.6);
    ctx.lineTo(x + h * 0.44, y - h * 0.8);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(125,246,255,.85)';
    ctx.lineWidth = Math.max(0.6, h * 0.026);
    ctx.beginPath();
    ctx.moveTo(x + h * 0.18, y - h * 0.64);
    ctx.lineTo(x + h * 0.42, y - h * 0.8);
    ctx.stroke();
    ctx.fillStyle = '#25364b';
    rr(ctx, x + h * 0.08, y - h * 0.66, h * 0.13, h * 0.1, h * 0.03); ctx.fill();
  }

  function drawBullets() {
    for (var i = 0; i < S.bullets.length; i++) {
      var b = S.bullets[i];
      var k = clamp(b.t / b.dur, 0, 1);
      var x = lerp(b.x1, b.x2, k), y = lerp(b.y1, b.y2, k);
      var px = lerp(b.x1, b.x2, Math.max(0, k - 0.45)), py = lerp(b.y1, b.y2, Math.max(0, k - 0.45));
      /* 플라즈마 꼬리 */
      ctx.strokeStyle = 'rgba(125,246,255,.5)';
      ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
      /* 흰 코어 */
      ctx.strokeStyle = 'rgba(240,255,255,.95)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(px * 0.3 + x * 0.7, py * 0.3 + y * 0.7);
      ctx.lineTo(x, y);
      ctx.stroke();
      /* 탄두 발광 */
      glowOrb(x, y, 7, '125,246,255', 0.85);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(x, y, 1.8, 0, 6.2832); ctx.fill();
    }
  }


  function drawFx() {
    var i;
    for (i = 0; i < S.parts.length; i++) {
      var p = S.parts[i], a = clamp(p.life / p.max, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.col;
      ctx.fillRect(p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (i = 0; i < S.floats.length; i++) {
      var f = S.floats[i], al = clamp(f.life / f.max * 1.4, 0, 1);
      ctx.globalAlpha = al;
      ctx.font = '900 ' + f.size + 'px ui-monospace, Menlo, monospace';
      ctx.fillStyle = f.col;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  /* ------------------------------------------------------------ boss draw */
  /* ------------------------------------------------------------ boss draw */
  function drawBossScene(t) {
    if (el.hint) el.hint.classList.add('hide');
    drawSky(t);
    drawGround();
    drawBridge(t);

    var b = S.boss;
    var ap = b ? b.appear : 1;
    var cx = W / 2;
    var R = Math.min(W * 0.26, H * 0.32) * (0.72 + 0.28 * ap);
    var bob = Math.sin(t * 1.6) * R * 0.03;
    var headY = H * 0.25 + (1 - ap) * R * 1.9 + bob;

    if (b && b.hp > 0) {
      /* 보랏빛 안개 */
      var fg = ctx.createRadialGradient(cx, headY + R * 0.4, R * 0.2, cx, headY + R * 0.4, R * 3.2);
      fg.addColorStop(0, 'rgba(150,60,220,.22)');
      fg.addColorStop(0.55, 'rgba(110,40,180,.10)');
      fg.addColorStop(1, 'rgba(90,20,150,0)');
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, W, H);

      /* 촉수 — 몸 뒤에서 말려 올라간다 */
      for (var k = 0; k < 6; k++) {
        var dir = (k - 2.5) / 2.5;
        var sway = Math.sin(t * 1.2 + k * 0.8) * R * 0.1;
        var x0 = cx + dir * R * 0.5, y0 = headY + R * 0.78;
        var x1 = cx + dir * R * 1.0 + sway, y1 = headY + R * 1.18;
        var x2 = cx + dir * R * 0.8 + sway * 0.5, y2 = headY + R * 1.34;
        [R * 0.14, R * 0.095, R * 0.05].forEach(function (wd, wi) {
          ctx.strokeStyle = wi === 0 ? '#3a2455' : (wi === 1 ? '#4d3168' : '#624080');
          ctx.lineCap = 'round';
          ctx.lineWidth = wd;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.quadraticCurveTo(x1, y1, x2, y2);
          ctx.stroke();
        });
        /* 빨판 점 */
        ctx.fillStyle = 'rgba(255,140,230,.55)';
        for (var su = 0; su < 3; su++) {
          var st2 = 0.35 + su * 0.2;
          var sxu = (1 - st2) * (1 - st2) * x0 + 2 * (1 - st2) * st2 * x1 + st2 * st2 * x2;
          var syu = (1 - st2) * (1 - st2) * y0 + 2 * (1 - st2) * st2 * y1 + st2 * st2 * y2;
          ctx.beginPath(); ctx.arc(sxu, syu, Math.max(1, R * (0.028 - su * 0.005)), 0, 6.2832); ctx.fill();
        }
        glowOrb(x2, y2, R * 0.14, '255,110,225', 0.4 + 0.3 * Math.sin(t * 2 + k));
      }

      /* 어깨 포탑 */
      [-1, 1].forEach(function (sg) {
        ctx.fillStyle = '#33264a';
        rr(ctx, cx + sg * R * 0.72 - R * 0.16, headY + R * 0.16, R * 0.32, R * 0.34, R * 0.09); ctx.fill();
        ctx.fillStyle = '#221a33';
        rr(ctx, cx + sg * R * 0.86 - R * 0.06, headY + R * 0.44, R * 0.12, R * 0.3, R * 0.05); ctx.fill();
        glowOrb(cx + sg * R * 0.86, headY + R * 0.74, R * 0.1, '255,150,120', 0.45);
      });

      /* 몸통 */
      var bodyG = ctx.createLinearGradient(0, headY + R * 0.2, 0, headY + R * 1.3);
      bodyG.addColorStop(0, '#4a2f6b');
      bodyG.addColorStop(0.6, '#2c1b45');
      bodyG.addColorStop(1, '#180e28');
      ctx.fillStyle = bodyG;
      ctx.beginPath(); ctx.ellipse(cx, headY + R * 0.82, R * 0.86, R * 0.6, 0, 0, 6.2832); ctx.fill();
      /* 흉부 발광 벤트 */
      ctx.fillStyle = 'rgba(125,246,255,.22)';
      for (var v = 0; v < 3; v++) {
        rr(ctx, cx - R * 0.3, headY + R * 0.72 + v * R * 0.11, R * 0.6, R * 0.05, R * 0.025); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(160,120,240,.35)';
      ctx.lineWidth = Math.max(1, R * 0.014);
      ctx.beginPath(); ctx.ellipse(cx, headY + R * 0.82, R * 0.86, R * 0.6, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();

      /* 머리 */
      var headG = ctx.createLinearGradient(0, headY - R * 0.62, 0, headY + R * 0.42);
      headG.addColorStop(0, '#6b4b9a');
      headG.addColorStop(1, '#3a2360');
      ctx.fillStyle = headG;
      ctx.beginPath(); ctx.ellipse(cx, headY, R * 0.56, R * 0.5, 0, 0, 6.2832); ctx.fill();
      /* 사이보그 판 */
      ctx.fillStyle = 'rgba(30,22,48,.85)';
      ctx.beginPath();
      ctx.moveTo(cx - R * 0.56, headY - R * 0.1);
      ctx.quadraticCurveTo(cx - R * 0.2, headY - R * 0.5, cx + R * 0.1, headY - R * 0.44);
      ctx.lineTo(cx + R * 0.02, headY - R * 0.16);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(125,246,255,.4)';
      ctx.lineWidth = Math.max(1, R * 0.012);
      ctx.stroke();
      /* 더듬이 */
      [-1, 1].forEach(function (sg) {
        ctx.strokeStyle = '#4d3172';
        ctx.lineWidth = Math.max(1.2, R * 0.035);
        ctx.beginPath();
        ctx.moveTo(cx + sg * R * 0.3, headY - R * 0.44);
        ctx.quadraticCurveTo(cx + sg * R * 0.62, headY - R * 0.8, cx + sg * R * 0.5, headY - R * 0.94);
        ctx.stroke();
        glowOrb(cx + sg * R * 0.5, headY - R * 0.94, R * 0.14, '125,246,255', 0.55);
        ctx.fillStyle = 'rgba(190,250,255,.95)';
        ctx.beginPath(); ctx.arc(cx + sg * R * 0.5, headY - R * 0.94, Math.max(0.8, R * 0.03), 0, 6.2832); ctx.fill();
      });
      /* 눈 — 양쪽 발광 */
      var eyeY = headY - R * 0.06, ex = R * 0.21;
      [-ex, ex].forEach(function (dx) {
        glowOrb(cx + dx, eyeY, R * 0.28, '255,90,180', 0.7);
        var eg = ctx.createRadialGradient(cx + dx, eyeY, 1, cx + dx, eyeY, R * 0.13);
        eg.addColorStop(0, '#ffffff');
        eg.addColorStop(0.4, '#ff7ad0');
        eg.addColorStop(1, 'rgba(200,40,140,.85)');
        ctx.fillStyle = eg;
        ctx.beginPath(); ctx.ellipse(cx + dx, eyeY, R * 0.12, R * 0.1, 0, 0, 6.2832); ctx.fill();
        ctx.fillStyle = 'rgba(30,4,24,.9)';
        ctx.beginPath(); ctx.ellipse(cx + dx, eyeY, R * 0.03, R * 0.075, 0, 0, 6.2832); ctx.fill();
      });
      /* 입 */
      ctx.fillStyle = '#1a0f2b';
      rr(ctx, cx - R * 0.3, headY + R * 0.17, R * 0.6, R * 0.16, R * 0.05); ctx.fill();
      ctx.fillStyle = 'rgba(235,255,250,.9)';
      for (var tt = 0; tt < 6; tt++) {
        var tx = cx - R * 0.25 + tt * R * 0.1;
        ctx.beginPath();
        ctx.moveTo(tx - R * 0.035, headY + R * 0.18);
        ctx.lineTo(tx + R * 0.035, headY + R * 0.18);
        ctx.lineTo(tx, headY + R * 0.28);
        ctx.closePath(); ctx.fill();
      }

      /* 중앙 에너지 실드 */
      var shW = R * 1.5, shH = R * 0.6;
      var shX = cx - shW / 2, shY = headY + R * 0.64;
      var hpR = b.hp / b.maxHp;
      var sg2 = ctx.createLinearGradient(shX, shY, shX, shY + shH);
      sg2.addColorStop(0, 'rgba(150,245,255,.14)');
      sg2.addColorStop(1, 'rgba(70,120,210,.30)');
      ctx.fillStyle = sg2;
      rr(ctx, shX, shY, shW, shH, R * 0.1); ctx.fill();
      /* 격자 */
      ctx.strokeStyle = 'rgba(150,245,255,.16)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var gx2 = 1; gx2 < 4; gx2++) {
        var lx2 = shX + shW * gx2 / 4;
        ctx.moveTo(lx2, shY + 3); ctx.lineTo(lx2, shY + shH - 3);
      }
      for (var gy2 = 1; gy2 < 3; gy2++) {
        var ly2 = shY + shH * gy2 / 3;
        ctx.moveTo(shX + 3, ly2); ctx.lineTo(shX + shW - 3, ly2);
      }
      ctx.stroke();
      /* 테두리 */
      ctx.save();
      ctx.shadowColor = 'rgba(140,245,255,.8)';
      ctx.shadowBlur = Math.max(6, R * 0.08);
      ctx.strokeStyle = 'rgba(160,250,255,' + (0.35 + hpR * 0.5).toFixed(3) + ')';
      ctx.lineWidth = Math.max(2, R * 0.022);
      rr(ctx, shX, shY, shW, shH, R * 0.1); ctx.stroke();
      ctx.restore();
      /* 균열 */
      ctx.strokeStyle = 'rgba(255,220,160,' + (0.22 + (1 - hpR) * 0.6).toFixed(3) + ')';
      ctx.lineWidth = Math.max(1, R * 0.012);
      var cracks = Math.round((1 - hpR) * 9);
      for (var c2 = 0; c2 < cracks; c2++) {
        var sx0 = shX + ((c2 * 37) % 100) / 100 * shW;
        var sy0 = shY + ((c2 * 61) % 100) / 100 * shH;
        ctx.beginPath();
        ctx.moveTo(sx0, sy0);
        ctx.lineTo(sx0 + (c2 % 2 ? 1 : -1) * R * 0.08, sy0 + R * 0.12);
        ctx.lineTo(sx0 + (c2 % 2 ? -1 : 1) * R * 0.04, sy0 + R * 0.22);
        ctx.stroke();
      }
      /* 체력 홈 */
      ctx.fillStyle = 'rgba(0,0,0,.5)';
      rr(ctx, shX + shW * 0.07, shY + shH * 0.82, shW * 0.86, Math.max(4, R * 0.05), 99); ctx.fill();
      ctx.fillStyle = hpR > 0.4 ? 'rgba(120,240,255,.95)' : 'rgba(255,120,190,.95)';
      rr(ctx, shX + shW * 0.07, shY + shH * 0.82, shW * 0.86 * hpR, Math.max(4, R * 0.05), 99); ctx.fill();
      /* 남은 겹 */
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '900 ' + (R * 0.26).toFixed(0) + 'px ui-monospace, Menlo, monospace';
      ctx.fillStyle = 'rgba(230,252,255,.96)';
      ctx.fillText(String(b.hp), cx, shY + shH * 0.30);
      ctx.font = '700 ' + Math.max(8, R * 0.055).toFixed(0) + 'px ui-monospace, Menlo, monospace';
      ctx.fillStyle = 'rgba(190,240,255,.55)';
      ctx.fillText('겹 남음', cx, shY + shH * 0.56);

      /* 보스 이름 */
      ctx.font = '800 ' + Math.max(10, R * 0.11).toFixed(0) + 'px ui-monospace, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(230,200,255,.8)';
      ctx.fillText(b.name, cx, Math.max(16, headY - R * 0.68));
    }

    /* 분대 (아래쪽) */
    var base = proj(0, 0, G.zSquad);
    var n = clamp(Math.round(S.squad), 1, 12);
    var sh3 = 32;
    var idx = 0;
    for (var r2 = 0; r2 < Math.ceil(n / 5); r2++) {
      var inRow = Math.min(5, n - r2 * 5);
      for (var c3 = 0; c3 < inRow; c3++) {
        drawMarine(base.x + (c3 - (inRow - 1) / 2) * 22, base.y - r2 * 14, sh3, idx++, t);
      }
    }
    ctx.font = '900 12px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#bff6ff';
    ctx.fillText(D.disp(S.squad), base.x, base.y + 16);

    drawBullets();
    drawHoloScan(t);
  }

  /* ------------------------------------------------------------ title art */
  /* ------------------------------------------------------------ title art */
  /* ------------------------------------------------------------ title art */
  function drawTitle(t) {
    if (!TX) return;
    TX.setTransform(TDPR, 0, 0, TDPR, 0, 0);
    TX.clearRect(0, 0, TW, TH);
    var w = TW, h = TH;
    var hz = h * 0.62;
    var sky = hz + 2;

    /* ── 성운 하늘 ── */
    var g = TX.createLinearGradient(0, 0, 0, sky);
    g.addColorStop(0, '#05030f');
    g.addColorStop(0.42, '#0d0927');
    g.addColorStop(0.76, '#221350');
    g.addColorStop(1, '#3b2068');
    TX.fillStyle = g;
    TX.fillRect(0, 0, w, sky);

    var blobs = [
      [w * 0.26, hz * 0.18, w * 0.52, 'rgba(140,72,228,', 0.40],
      [w * 0.66, hz * 0.05, w * 0.38, 'rgba(212,64,178,', 0.30],
      [w * 0.90, hz * 0.44, w * 0.30, 'rgba(96,84,232,', 0.26]
    ];
    for (var nb = 0; nb < blobs.length; nb++) {
      var B = blobs[nb];
      var rg = TX.createRadialGradient(B[0], B[1], 1, B[0], B[1], B[2]);
      rg.addColorStop(0, B[3] + B[4].toFixed(2) + ')');
      rg.addColorStop(0.55, B[3] + (B[4] * 0.35).toFixed(2) + ')');
      rg.addColorStop(1, B[3] + '0)');
      TX.fillStyle = rg;
      TX.fillRect(0, 0, w, sky);
    }

    /* 은하수 띠 */
    TX.save();
    TX.translate(w * 0.42, hz * 0.34);
    TX.rotate(-0.5);
    TX.scale(1, 0.22);
    var mw2 = TX.createRadialGradient(0, 0, 1, 0, 0, w * 0.52);
    mw2.addColorStop(0, 'rgba(214,170,255,.20)');
    mw2.addColorStop(0.5, 'rgba(150,110,230,.08)');
    mw2.addColorStop(1, 'rgba(120,80,220,0)');
    TX.fillStyle = mw2;
    TX.beginPath(); TX.arc(0, 0, w * 0.52, 0, 6.2832); TX.fill();
    TX.restore();

    /* 별 */
    var seed = 11;
    for (var i = 0; i < 96; i++) {
      seed = (seed * 37 + 13) % 101;
      var sx = (seed / 101) * w;
      seed = (seed * 53 + 7) % 97;
      var sy = (seed / 97) * hz * 0.97;
      var twk = 0.5 + 0.5 * Math.sin(t * 1.5 + i * 0.7);
      var sr = i % 11 === 0 ? 1.7 : 1.1;
      TX.fillStyle = 'rgba(226,238,255,' + (0.3 + twk * 0.55).toFixed(2) + ')';
      TX.beginPath(); TX.arc(sx, sy, sr * 0.6, 0, 6.2832); TX.fill();
    }

    /* ── 행성 ── */
    var pr = Math.min(w, h) * 0.135;
    var px = w * 0.78, py = hz * 0.30;
    var halo = TX.createRadialGradient(px, py, pr * 0.9, px, py, pr * 2.1);
    halo.addColorStop(0, 'rgba(150,116,255,.26)');
    halo.addColorStop(1, 'rgba(120,80,220,0)');
    TX.fillStyle = halo;
    TX.beginPath(); TX.arc(px, py, pr * 2.1, 0, 6.2832); TX.fill();
    var ph2 = TX.createRadialGradient(px - pr * 0.4, py - pr * 0.42, pr * 0.1, px, py, pr);
    ph2.addColorStop(0, '#6a58ab');
    ph2.addColorStop(0.55, '#33285f');
    ph2.addColorStop(1, '#0d0820');
    TX.fillStyle = ph2;
    TX.beginPath(); TX.arc(px, py, pr, 0, 6.2832); TX.fill();
    TX.save();
    TX.beginPath(); TX.arc(px, py, pr, 0, 6.2832); TX.clip();
    TX.fillStyle = 'rgba(140,120,230,.18)';
    TX.beginPath(); TX.ellipse(px, py - pr * 0.3, pr * 1.1, pr * 0.13, -0.16, 0, 6.2832); TX.fill();
    TX.beginPath(); TX.ellipse(px, py + pr * 0.28, pr * 1.1, pr * 0.09, 0.1, 0, 6.2832); TX.fill();
    TX.restore();
    TX.strokeStyle = 'rgba(200,178,255,.6)';
    TX.lineWidth = Math.max(1.2, pr * 0.024);
    TX.beginPath(); TX.arc(px, py, pr * 0.98, Math.PI * 1.02, Math.PI * 1.62); TX.stroke();

    /* ── 모선 실루엣 ── */
    TX.save();
    TX.translate(w * 0.36 + Math.sin(t * 0.2) * 4, hz * 0.06);
    var ms = (w * 0.62) / 560;
    TX.scale(ms, ms);
    TX.fillStyle = 'rgba(18,14,40,.95)';
    TX.beginPath();
    TX.moveTo(0, 30); TX.lineTo(64, 10); TX.lineTo(172, 0); TX.lineTo(296, -2);
    TX.lineTo(402, 6); TX.lineTo(470, 22); TX.lineTo(392, 50); TX.lineTo(232, 58);
    TX.lineTo(96, 50); TX.lineTo(14, 40); TX.closePath(); TX.fill();
    TX.fillStyle = 'rgba(28,22,56,.95)';
    TX.fillRect(110, -12, 76, 14);
    TX.fillRect(238, -18, 52, 18);
    TX.fillRect(320, -10, 46, 12);
    for (var m2 = 0; m2 < 12; m2++) {
      var on2 = Math.sin(t * 2 + m2 * 1.3) > -0.4 ? 0.85 : 0.3;
      TX.fillStyle = m2 % 4 === 0 ? 'rgba(255,180,90,' + on2 + ')' : 'rgba(130,220,255,' + (on2 * 0.8) + ')';
      TX.fillRect(66 + m2 * 32, 24 + (m2 % 3) * 7, 4, 2.6);
    }
    var eg2 = TX.createLinearGradient(470, 30, 540, 30);
    eg2.addColorStop(0, 'rgba(150,120,255,.5)');
    eg2.addColorStop(1, 'rgba(150,120,255,0)');
    TX.fillStyle = eg2;
    TX.beginPath(); TX.moveTo(470, 22); TX.lineTo(546, 16); TX.lineTo(546, 44); TX.lineTo(470, 50); TX.closePath(); TX.fill();
    TX.restore();

    /* ── 떠 있는 UFO 두 척 ── */
    for (var u = 0; u < 2; u++) {
      var ux = w * (0.42 + u * 0.16) + Math.sin(t * 0.7 + u * 2) * 6;
      var uy = hz * (0.52 + u * 0.12);
      var ur = Math.max(7, w * 0.026);
      TX.fillStyle = 'rgba(30,22,58,.95)';
      TX.beginPath(); TX.ellipse(ux, uy, ur, ur * 0.34, 0, 0, 6.2832); TX.fill();
      TX.fillStyle = 'rgba(150,140,255,.35)';
      TX.beginPath(); TX.ellipse(ux, uy - ur * 0.18, ur * 0.44, ur * 0.34, 0, Math.PI, 0); TX.fill();
      TX.fillStyle = 'rgba(125,246,255,.9)';
      TX.beginPath(); TX.arc(ux, uy + ur * 0.2, Math.max(1, ur * 0.16), 0, 6.2832); TX.fill();
      TX.fillStyle = 'rgba(255,120,230,.85)';
      TX.beginPath(); TX.arc(ux - ur * 0.6, uy + ur * 0.04, Math.max(0.8, ur * 0.11), 0, 6.2832); TX.fill();
      TX.beginPath(); TX.arc(ux + ur * 0.6, uy + ur * 0.04, Math.max(0.8, ur * 0.11), 0, 6.2832); TX.fill();
    }

    /* ── 우주 정거장 교량 ── */
    TX.fillStyle = '#07040f';
    TX.fillRect(0, hz, w, h - hz);
    var dTop = hz, dBot = h;
    var cxT = w * 0.5;
    /* 바깥 데크 */
    TX.fillStyle = '#101827';
    TX.beginPath();
    TX.moveTo(-w * 0.12, dBot); TX.lineTo(cxT - w * 0.055, dTop);
    TX.lineTo(cxT + w * 0.055, dTop); TX.lineTo(w * 1.12, dBot); TX.closePath(); TX.fill();
    /* 안쪽 주행 데크 */
    var dg = TX.createLinearGradient(0, dTop, 0, dBot);
    dg.addColorStop(0, '#26334a');
    dg.addColorStop(0.5, '#182134');
    dg.addColorStop(1, '#0b101a');
    TX.fillStyle = dg;
    TX.beginPath();
    TX.moveTo(w * 0.06, dBot); TX.lineTo(cxT - w * 0.032, dTop);
    TX.lineTo(cxT + w * 0.032, dTop); TX.lineTo(w * 0.94, dBot); TX.closePath(); TX.fill();

    /* 데크 판 이음매 */
    TX.strokeStyle = 'rgba(150,180,220,.16)';
    for (var d2 = 0; d2 < 6; d2++) {
      var kk = (d2 + (t * 0.3) % 1) / 6;
      var yy = dTop + (dBot - dTop) * kk * kk;
      var halfW = w * 0.44 * kk + w * 0.032;
      TX.lineWidth = 1;
      TX.beginPath(); TX.moveTo(cxT - halfW, yy); TX.lineTo(cxT + halfW, yy); TX.stroke();
    }
    /* 중앙 점선 */
    TX.fillStyle = 'rgba(190,230,255,.28)';
    for (var dd = 0; dd < 4; dd++) {
      var kk2 = (dd + 0.4 + (t * 0.5) % 1) / 5;
      var yy2 = dTop + (dBot - dTop) * kk2 * kk2;
      var dw = w * 0.006 + w * 0.012 * kk2;
      TX.fillRect(cxT - dw / 2, yy2, dw, (dBot - dTop) * 0.05 * kk2 + 4);
    }
    /* 가장자리 네온 */
    TX.strokeStyle = 'rgba(125,246,255,.5)';
    TX.lineWidth = 2;
    TX.beginPath();
    TX.moveTo(w * 0.02, dBot); TX.lineTo(cxT - w * 0.048, dTop);
    TX.moveTo(w * 0.98, dBot); TX.lineTo(cxT + w * 0.048, dTop);
    TX.stroke();
    TX.strokeStyle = 'rgba(125,246,255,.16)';
    TX.lineWidth = 6;
    TX.beginPath();
    TX.moveTo(w * 0.02, dBot); TX.lineTo(cxT - w * 0.048, dTop);
    TX.moveTo(w * 0.98, dBot); TX.lineTo(cxT + w * 0.048, dTop);
    TX.stroke();

    /* 난간 기둥 + 비콘 */
    var posts = [[0.04, 0.30], [0.16, 0.52], [0.26, 0.70], [0.96, 0.30], [0.84, 0.52], [0.74, 0.70]];
    for (var pp = 0; pp < posts.length; pp++) {
      var lx = w * posts[pp][0], ly = dTop + (dBot - dTop) * posts[pp][1];
      var phh = (dBot - dTop) * 0.30 * (0.4 + posts[pp][1] * 0.9);
      TX.fillStyle = 'rgba(62,76,102,.9)';
      TX.fillRect(lx - 1.6, ly - phh, 3.2, phh);
      TX.fillStyle = 'rgba(130,235,255,.55)';
      TX.fillRect(lx - 1.6, ly - phh, 3.2, 1.6);
      TX.fillStyle = 'rgba(255,90,110,.9)';
      TX.beginPath(); TX.arc(lx, ly - phh, 2.2, 0, 6.2832); TX.fill();
      TX.fillStyle = 'rgba(255,90,110,.22)';
      TX.beginPath(); TX.arc(lx, ly - phh, 7, 0, 6.2832); TX.fill();
    }

    /* ── 홀로그램 게이트 두 개 ── */
    function gate(gx, gw, label, rgb, pulse) {
      var gy = dTop + (dBot - dTop) * 0.08;
      var hgt2 = (dBot - dTop) * 0.46;
      var alpha = 0.20 + pulse * 0.10;
      /* 바닥 발광 */
      var fg2 = TX.createRadialGradient(gx, gy + hgt2, 1, gx, gy + hgt2, gw * 0.9);
      fg2.addColorStop(0, 'rgba(' + rgb + ',' + (alpha * 0.9).toFixed(2) + ')');
      fg2.addColorStop(1, 'rgba(' + rgb + ',0)');
      TX.fillStyle = fg2;
      TX.beginPath(); TX.ellipse(gx, gy + hgt2, gw * 0.9, gw * 0.22, 0, 0, 6.2832); TX.fill();

      var lg = TX.createLinearGradient(0, gy, 0, gy + hgt2);
      lg.addColorStop(0, 'rgba(' + rgb + ',' + (alpha + 0.16).toFixed(2) + ')');
      lg.addColorStop(1, 'rgba(' + rgb + ',' + (alpha * 0.3).toFixed(2) + ')');
      TX.fillStyle = lg;
      TX.fillRect(gx - gw / 2, gy, gw, hgt2);
      /* 스캔라인 */
      TX.strokeStyle = 'rgba(' + rgb + ',.24)';
      TX.lineWidth = 1;
      for (var ly2 = gy + 4; ly2 < gy + hgt2; ly2 += 5) {
        TX.beginPath(); TX.moveTo(gx - gw / 2 + 1, ly2); TX.lineTo(gx + gw / 2 - 1, ly2); TX.stroke();
      }
      /* 프레임 + 상단 빔 */
      TX.strokeStyle = 'rgba(' + rgb + ',.92)';
      TX.lineWidth = 2.2;
      TX.strokeRect(gx - gw / 2, gy, gw, hgt2);
      TX.strokeStyle = 'rgba(255,255,255,.78)';
      TX.lineWidth = 4;
      TX.beginPath(); TX.moveTo(gx - gw / 2, gy); TX.lineTo(gx + gw / 2, gy); TX.stroke();
      /* 코너 포스트 */
      TX.fillStyle = 'rgba(60,74,100,.95)';
      TX.fillRect(gx - gw / 2 - 2.4, gy - 4, 4.8, hgt2 + 4);
      TX.fillRect(gx + gw / 2 - 2.4, gy - 4, 4.8, hgt2 + 4);
      TX.fillStyle = 'rgba(' + rgb + ',.85)';
      TX.fillRect(gx - gw / 2 - 0.8, gy, 1.6, hgt2);
      TX.fillRect(gx + gw / 2 - 0.8, gy, 1.6, hgt2);
      /* 라벨 */
      TX.save();
      TX.shadowColor = 'rgba(' + rgb + ',.9)';
      TX.shadowBlur = 10;
      TX.fillStyle = '#ffffff';
      TX.font = '900 ' + Math.max(13, gw * 0.32).toFixed(0) + 'px ui-monospace, Menlo, monospace';
      TX.textAlign = 'center';
      TX.textBaseline = 'middle';
      TX.fillText(label, gx, gy + hgt2 * 0.36);
      TX.restore();
    }
    gate(w * 0.30, w * 0.19, '+5', '120,240,255', 0.55 + 0.45 * Math.sin(t * 3));
    gate(w * 0.70, w * 0.19, '×2', '255,110,225', 0.55 + 0.45 * Math.sin(t * 3 + 2));

    /* ── 외계 군단 ── */
    for (var z2 = 0; z2 < 9; z2++) {
      var zx = w * (0.10 + z2 * 0.098) + ((z2 % 2) ? 4 : -4);
      var zy = dTop + (dBot - dTop) * (0.04 + (z2 % 3) * 0.028);
      var zr = 4.4 + (z2 % 3) * 1.8;
      var lime = z2 === 3 || z2 === 6;
      TX.fillStyle = lime ? 'rgba(136,213,102,.85)' : 'rgba(164,104,234,.85)';
      TX.beginPath(); TX.ellipse(zx, zy - zr * 1.5, zr, zr * 1.12, 0, 0, 6.2832); TX.fill();
      /* 더듬이 */
      TX.strokeStyle = lime ? 'rgba(96,168,70,.8)' : 'rgba(120,72,190,.8)';
      TX.lineWidth = 1;
      TX.beginPath();
      TX.moveTo(zx - zr * 0.3, zy - zr * 2.4); TX.lineTo(zx - zr * 0.6, zy - zr * 3.1);
      TX.moveTo(zx + zr * 0.3, zy - zr * 2.4); TX.lineTo(zx + zr * 0.6, zy - zr * 3.1);
      TX.stroke();
      /* 발광 눈 */
      TX.fillStyle = lime ? 'rgba(255,95,126,.95)' : 'rgba(255,228,92,.95)';
      TX.beginPath(); TX.arc(zx - zr * 0.34, zy - zr * 1.62, Math.max(0.8, zr * 0.24), 0, 6.2832); TX.fill();
      TX.beginPath(); TX.arc(zx + zr * 0.34, zy - zr * 1.62, Math.max(0.8, zr * 0.24), 0, 6.2832); TX.fill();
    }

    /* ── 플라즈마 탄 궤적 ── */
    for (var b2 = 0; b2 < 3; b2++) {
      var bx = w * (0.47 + b2 * 0.03), byy = h - 14;
      TX.strokeStyle = 'rgba(125,246,255,.35)';
      TX.lineWidth = 4;
      TX.beginPath(); TX.moveTo(bx, byy); TX.lineTo(bx - w * 0.02 + b2 * w * 0.02, dTop + (dBot - dTop) * 0.22); TX.stroke();
      TX.strokeStyle = 'rgba(255,255,255,.85)';
      TX.lineWidth = 1.4;
      TX.beginPath(); TX.moveTo(bx, byy); TX.lineTo(bx - w * 0.02 + b2 * w * 0.02, dTop + (dBot - dTop) * 0.22); TX.stroke();
    }

    /* ── 아군 해병 ── */
    for (var i3 = 0; i3 < 5; i3++) {
      var mx2 = w * 0.5 + (i3 - 2) * w * 0.038;
      var my2 = h - 12 - (i3 % 2) * 5;
      TX.fillStyle = 'rgba(0,0,0,.35)';
      TX.beginPath(); TX.ellipse(mx2, my2 + 1, 8, 2.4, 0, 0, 6.2832); TX.fill();
      /* 다리 */
      TX.fillStyle = '#33445f';
      TX.fillRect(mx2 - 4.4, my2 - 11, 3.4, 11);
      TX.fillRect(mx2 + 1, my2 - 11, 3.4, 11);
      /* 몸통 */
      TX.fillStyle = '#e6edf8';
      TX.fillRect(mx2 - 5.4, my2 - 24, 10.8, 14);
      TX.fillStyle = '#2f6bd8';
      TX.fillRect(mx2 - 2.2, my2 - 21, 4.4, 4.4);
      /* 헬멧 */
      TX.fillStyle = '#f7fbff';
      TX.beginPath(); TX.arc(mx2, my2 - 28, 5.6, 0, 6.2832); TX.fill();
      TX.fillStyle = '#7df6ff';
      TX.fillRect(mx2 - 4.2, my2 - 30, 8.4, 3);
      /* 소총 */
      TX.strokeStyle = '#24344a';
      TX.lineWidth = 2;
      TX.beginPath(); TX.moveTo(mx2 + 3, my2 - 19); TX.lineTo(mx2 + 11, my2 - 25); TX.stroke();
      TX.strokeStyle = 'rgba(125,246,255,.9)';
      TX.lineWidth = 1;
      TX.beginPath(); TX.moveTo(mx2 + 5, my2 - 20); TX.lineTo(mx2 + 10, my2 - 24); TX.stroke();
    }

    /* 홀로그램 스캔라인 */
    TX.globalAlpha = 0.05;
    TX.fillStyle = '#a9d8ff';
    for (var sl = 0; sl < h; sl += 5) TX.fillRect(0, sl, w, 1);
    TX.globalAlpha = 1;
  }

  /* ---------------------------------------------------------------- input */
  function chooseLane(i) {
    if (!S || S.phase !== 'gate') return;
    if (S.lane === i) return;
    setLane(i);
  }

  function onCanvasPoint(clientX) {
    if (!S) return;
    var r = el.cv.getBoundingClientRect();
    var x = clientX - r.left;
    if (S.phase === 'gate') chooseLane(x < r.width / 2 ? 0 : 1);
  }

  var ptr = null;
  function bindInput() {
    el.cv.addEventListener('pointerdown', function (e) {
      ptr = { x: e.clientX, y: e.clientY, t: Date.now() };
    });
    el.cv.addEventListener('pointerup', function (e) {
      if (!ptr) return;
      var dx = e.clientX - ptr.x;
      var dt = Date.now() - ptr.t;
      ptr = null;
      if (Math.abs(dx) > 22 && dt < 700) {
        chooseLane(dx < 0 ? 0 : 1);
      } else {
        onCanvasPoint(e.clientX);
      }
    });
    el.cv.addEventListener('pointercancel', function () { ptr = null; });

    el.gateBtns.forEach(function (b) {
      b.addEventListener('click', function () { chooseLane(+b.getAttribute('data-lane')); });
    });
    el.bossBtns.forEach(function (b, i) {
      b.addEventListener('click', function () { bossAnswer(i); });
    });

    document.addEventListener('keydown', function (e) {
      if (el.help.classList.contains('on')) {
        if (e.key === 'Escape') el.help.classList.remove('on');
        return;
      }
      var k = e.key;
      if (screen === 'play' && S && S.phase === 'gate') {
        if (k === 'ArrowLeft' || k === 'a' || k === 'A' || k === '1') { e.preventDefault(); chooseLane(0); }
        if (k === 'ArrowRight' || k === 'd' || k === 'D' || k === '2') { e.preventDefault(); chooseLane(1); }
      }
      if (screen === 'play' && S && S.phase === 'boss' && /^[1-4]$/.test(k)) {
        e.preventDefault(); bossAnswer(+k - 1);
      }
      if (k === 'm' || k === 'M') toggleSound();
      if (k === 'Escape') {
        if (screen === 'play') exitPlay();
        else if (screen === 'intro' || screen === 'clear' || screen === 'report') show('title');
      }
      if (k === 'Enter') {
        if (screen === 'title') { SFX.unlock(); startCampaign(save.stage || 0); }
        else if (screen === 'intro') startFromIntro();
        else if (screen === 'clear') nextStage();
      }
    });

    global.addEventListener('resize', function () {
      if (screen === 'play') resizePlay();
      if (screen === 'title') resizeTitle();
    });
    global.addEventListener('orientationchange', function () {
      setTimeout(function () { if (screen === 'play') resizePlay(); if (screen === 'title') resizeTitle(); }, 250);
    });

    el.btnSound.addEventListener('click', toggleSound);
    el.btnSound2.addEventListener('click', toggleSound);
    el.btnHow.addEventListener('click', function () { el.help.classList.add('on'); SFX.play('click'); });
    el.helpClose.addEventListener('click', function () { el.help.classList.remove('on'); });
    el.help.addEventListener('click', function (e) { if (e.target === el.help) el.help.classList.remove('on'); });

    el.start.addEventListener('click', function () {
      SFX.unlock(); SFX.play('start');
      startCampaign(0, true);
    });
    el.cont.addEventListener('click', function () {
      SFX.unlock(); SFX.play('click');
      startCampaign(save.stage || 0, true);
    });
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
    el.home.addEventListener('click', exitPlay);
    el.clearNext.addEventListener('click', nextStage);
    el.clearReport.addEventListener('click', function () { if (S) { renderReport('campaign', S.stat.total ? S.stat.firstTry / S.stat.total : 0, gradeFor('campaign', S.stat.total ? S.stat.firstTry / S.stat.total : 0, S.score, false), false); show('report'); } });
    el.clearHome.addEventListener('click', function () { show('title'); });
    el.reportAgain.addEventListener('click', function () {
      if (!S) return show('title');
      if (S.mode === 'campaign') startCampaign(0, true); else startMode(S.mode);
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
    startRound();
  }

  function nextStage() {
    if (!S) return show('title');
    var next = S.stageIdx + 1;
    if (next >= D.STAGES.length) return endRun('campaign');
    startCampaign(next, false);
  }

  function exitPlay() {
    if (!S) return show('title');
    if (S.mode === 'campaign') {
      if (S.phase !== 'done' && S.stat.total > 0) {
        accrueMisses(S.stat.misses); saveNow();
      }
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

  /* ----------------------------------------------------------------- init */
  function init() {
    cacheDom();
    cv = el.cv;
    SFX.setEnabled(SFX.enabled());
    el.btnSound.textContent = SFX.enabled() ? '🔊' : '🔇';
    el.btnSound2.textContent = SFX.enabled() ? '🔊' : '🔇';
    bindInput();
    refreshTitleBest();
    resizeTitle();
    resizePlay();
    requestAnimationFrame(function (t) { last = t; requestAnimationFrame(frame); });
  }

  /* 개발·검증용 최소 핸들 (게임 동작에는 관여하지 않음) */
  global.PickleUnit2 = {
    state: function () { return S; },
    data: D,
    choose: chooseLane,
    answer: bossAnswer
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

})(window);
