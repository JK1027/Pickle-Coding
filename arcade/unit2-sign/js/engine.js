/* ==========================================================================
   2단원 · 정수와 유리수 — 좀비 서바이벌 · 부호 게이트
   engine.js — 게이트 러너(3D 원근 도로) + 보스 사격 디펜스 + 리포트
   · 개념 = 조작: 게이트의 식을 계산해 "더 커지는 쪽"으로 분대를 통과시킨다
   · 오답은 벌이 아니라 그 자리에서 짚는 피드백(수직선 비교)으로 돌려준다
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
  var G = { f: 620, h: 168, horizon: 0, zSquad: 460, zPass: 420, road: 200, gateTop: 152 };
  var TC, TX, TW = 0, TH = 0, TDPR = 1;
  var stars = [], skyline = [], dust = [];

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
    var n = Math.round(W * H / 7000);
    for (var i = 0; i < n; i++) stars.push({ x: Math.random() * W, y: Math.random() * G.horizon * 0.92, r: rnd(0.5, 1.5), p: rnd(0, 6.3) });
    skyline = [];
    var x = -20;
    while (x < W + 40) {
      var w = rnd(16, 46), h = rnd(12, 62);
      skyline.push({ x: x, w: w, h: h, win: Math.random() > 0.45, seed: Math.random() });
      x += w + rnd(2, 12);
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

    /* 좀비 스폰 */
    if (S.zs.length < 14) {
      S.spawnT -= d;
      if (S.spawnT <= 0) {
        var n = Math.random() > 0.45 ? 3 : 2;
        for (var i = 0; i < n; i++) spawnZombie();
        S.spawnT = rnd(1.5, 2.4);
      }
    }
    /* 자동 사격 */
    S.fireT -= d;
    if (S.fireT <= 0 && S.zs.length) {
      S.fireT = Math.max(0.08, 0.55 / (1 + S.squad * 0.05) / (S.feverOn ? 2 : 1));
      shootNearest();
    }
    /* 좀비 이동 */
    for (var k = S.zs.length - 1; k >= 0; k--) {
      var z = S.zs[k];
      z.z -= (150 + S.speed * 0.28) * d;
      z.ph += d * 7;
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
              var pz = proj(zz.x, 0, zz.z);
              burst(pz.x, pz.y - 26, 10, zz.type === 'shield' ? '#b79bff' : '#8df27a', 0.55);
              S.score += (S.feverOn ? 2 : 1) * 6;
              SFX.play('kill');
            }
          }
        }
        S.bullets.splice(b, 1);
      }
    }
  }

  var ztypes = ['kid', 'kid', 'kid', 'shield', 'big'];
  function spawnZombie() {
    var type = pick(ztypes);
    var lane = pick([-55, 0, 55]);
    S.zs.push({
      x: lane + rnd(-14, 14), z: rnd(1150, 1900), hp: type === 'shield' ? 3 : (type === 'big' ? 2 : 1),
      maxHp: type === 'shield' ? 3 : (type === 'big' ? 2 : 1),
      type: type, ph: rnd(0, 6.3), dead: false
    });
  }

  function shootNearest() {
    var best = null;
    for (var i = 0; i < S.zs.length; i++) if (!S.zs[i].dead && (!best || S.zs[i].z < best.z)) best = S.zs[i];
    if (!best) return;
    var from = proj(S.squadX, 16, G.zSquad - 20);
    var to = proj(best.x, 0, best.z);
    S.bullets.push({ x1: from.x, y1: from.y - 14, x2: to.x, y2: to.y - 26, t: 0, dur: 0.1, zombie: best, col: '#ffe6a8' });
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
    var g = ctx.createLinearGradient(0, 0, 0, hz + 30);
    g.addColorStop(0, '#04080e');
    g.addColorStop(0.55, '#081220');
    g.addColorStop(0.86, '#0c2226');
    g.addColorStop(1, '#143b34');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, hz + 30);

    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.4 + s.p));
      ctx.fillStyle = 'rgba(200,240,230,' + a.toFixed(3) + ')';
      ctx.fillRect(s.x, s.y, s.r, s.r);
    }

    /* 달 */
    var mx = W * 0.78, my = hz * 0.3, mr = Math.max(12, Math.min(W, H) * 0.05);
    var mg = ctx.createRadialGradient(mx, my, mr * 0.3, mx, my, mr * 3.4);
    mg.addColorStop(0, 'rgba(180,255,170,.36)');
    mg.addColorStop(0.4, 'rgba(120,220,150,.10)');
    mg.addColorStop(1, 'rgba(120,220,150,0)');
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(mx, my, mr * 3.4, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#e6ffd4';
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, 6.2832); ctx.fill();
    ctx.fillStyle = 'rgba(190,230,180,.55)';
    ctx.beginPath(); ctx.arc(mx - mr * 0.28, my - mr * 0.18, mr * 0.22, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + mr * 0.24, my + mr * 0.24, mr * 0.15, 0, 6.2832); ctx.fill();

    /* 도시 실루엣 */
    ctx.fillStyle = '#071118';
    for (var b = 0; b < skyline.length; b++) {
      var bd = skyline[b];
      var bh = bd.h * (hz / 120);
      ctx.fillRect(bd.x, hz - bh, bd.w, bh);
      if (bd.win) {
        ctx.fillStyle = 'rgba(102,227,208,.18)';
        for (var wy = 0; wy < 3; wy++) {
          if ((bd.seed * 10 + wy) % 2 < 1.1) ctx.fillRect(bd.x + 4, hz - bh + 5 + wy * 7, 2.5, 2.5);
        }
        ctx.fillStyle = '#071118';
      }
    }
    /* 지평선 안개 */
    var fg = ctx.createLinearGradient(0, hz - 26, 0, hz + 26);
    fg.addColorStop(0, 'rgba(120,240,180,0)');
    fg.addColorStop(0.55, 'rgba(120,240,180,.13)');
    fg.addColorStop(1, 'rgba(10,26,26,0)');
    ctx.fillStyle = fg;
    ctx.fillRect(0, hz - 26, W, 54);
  }

  function drawGround() {
    var hz = G.horizon;
    var g = ctx.createLinearGradient(0, hz, 0, H);
    g.addColorStop(0, '#0a1a18');
    g.addColorStop(0.4, '#08120f');
    g.addColorStop(1, '#050a08');
    ctx.fillStyle = g;
    ctx.fillRect(0, hz, W, H - hz);
  }

  function quad(a, b, c, d, fill) {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }

  function drawRoad() {
    var ROAD = G.road, zN = 275, zF = 5200;
    var a = proj(-ROAD, 0, zN), b = proj(-ROAD, 0, zF), c = proj(ROAD, 0, zF), d = proj(ROAD, 0, zN);
    var g = ctx.createLinearGradient(0, G.horizon, 0, H);
    g.addColorStop(0, '#0c1d20');
    g.addColorStop(0.55, '#0a1618');
    g.addColorStop(1, '#0b1512');
    quad(a, b, c, d, g);

    /* 옆 가장자리 네온 */
    [-ROAD, ROAD].forEach(function (x) {
      var p1 = proj(x, 0, zN), p2 = proj(x, 0, zF);
      var lg = ctx.createLinearGradient(p1.x, p1.y, p2.x, p2.y);
      lg.addColorStop(0, 'rgba(102,227,208,.5)');
      lg.addColorStop(0.55, 'rgba(102,227,208,.22)');
      lg.addColorStop(1, 'rgba(102,227,208,0)');
      ctx.strokeStyle = lg;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    });

    /* 중앙 점선 */
    var seg = 150, dash = 78;
    var off = S.dist % seg;
    for (var i = 0; i < 20; i++) {
      var z0 = 380 - off + i * seg;
      if (z0 < 275) continue;
      var z1 = z0 + dash;
      var p1 = proj(-4, 0, z0), p2 = proj(-4, 0, z1), p3 = proj(4, 0, z1), p4 = proj(4, 0, z0);
      var al = clamp(1 - z0 / 4200, 0.05, 0.55);
      quad(p1, p2, p3, p4, 'rgba(200,240,220,' + al.toFixed(3) + ')');
    }

    /* 좌우 레인 안내선 */
    [-100, 100].forEach(function (x) {
      var p1 = proj(x, 0, 360), p2 = proj(x, 0, 3600);
      var lg = ctx.createLinearGradient(p1.x, p1.y, p2.x, p2.y);
      lg.addColorStop(0, 'rgba(146,178,205,.22)');
      lg.addColorStop(1, 'rgba(146,178,205,0)');
      ctx.strokeStyle = lg; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    });

    /* 가장자리 네온 포스트 — 속도감 */
    var off2 = S.dist % 240;
    for (var k = 0; k < 10; k++) {
      var zp = 275 - off2 + k * 240;
      if (zp < 275) continue;
      [-1, 1].forEach(function (sgn) {
        var p = proj(sgn * (G.road + 16), 0, zp);
        var hh = 34 * p.s;
        var al = clamp(1 - zp / 3600, 0.06, 0.55);
        ctx.fillStyle = 'rgba(245,192,105,' + (al * 0.9).toFixed(3) + ')';
        ctx.fillRect(p.x - Math.max(1, 1.6 * p.s), p.y - hh, Math.max(2, 3.2 * p.s), hh);
        ctx.fillStyle = 'rgba(255,240,190,' + al.toFixed(3) + ')';
        ctx.fillRect(p.x - Math.max(1, 1.6 * p.s), p.y - hh, Math.max(2, 3.2 * p.s), Math.max(2, 4 * p.s));
      });
    }
  }

  function drawRunner(t) {
    if (el.hint) el.hint.classList.remove('hide');
    drawSky(t);
    drawGround();
    drawRoad();

    /* 좀비 (먼 것부터) */
    var zs = S.zs.slice().sort(function (a, b) { return b.z - a.z; });
    for (var i = 0; i < zs.length; i++) drawZombie(zs[i], t);

    /* 게이트 */
    if (S.phase === 'gate' && S.round) {
      var lv = D.gateVal(S.round.L, S.squad), rv = D.gateVal(S.round.R, S.squad);
      drawGate(S.round.L, 0, S.gateZ, S.lane === 0, lv > rv);
      drawGate(S.round.R, 1, S.gateZ, S.lane === 1, rv > lv);
    }

    /* 분대 */
    drawSquad(t);

    /* 총알 */
    drawBullets();
  }

  function drawGate(g, side, z, chosen, better) {
    var x0 = side === 0 ? -176 : 6, x1 = side === 0 ? -6 : 176;
    var yTop = G.gateTop;
    var a = proj(x0, 0, z), b = proj(x1, 0, z), c = proj(x1, yTop, z), d = proj(x0, yTop, z);
    var fade = clamp((z - 500) / 430, 0.12, 1) * clamp(1.08 - z / 7000, 0.55, 1);
    var w = Math.abs(b.x - a.x);
    if (w < 2) return;

    ctx.save();
    ctx.globalAlpha = fade;
    /* 바닥 접지 발광 */
    var gg = ctx.createRadialGradient((a.x + b.x) / 2, a.y, 1, (a.x + b.x) / 2, a.y, Math.max(10, w * 0.7));
    gg.addColorStop(0, chosen ? 'rgba(140,255,230,.30)' : 'rgba(140,200,210,.13)');
    gg.addColorStop(1, 'rgba(140,255,230,0)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.ellipse((a.x + b.x) / 2, a.y, Math.max(10, w * 0.7), Math.max(4, w * 0.16), 0, 0, 6.2832);
    ctx.fill();
    /* 패널 */
    var grd = ctx.createLinearGradient(0, c.y, 0, a.y);
    if (chosen) { grd.addColorStop(0, 'rgba(102,227,208,.17)'); grd.addColorStop(1, 'rgba(20,60,60,.36)'); }
    else { grd.addColorStop(0, 'rgba(120,150,170,.09)'); grd.addColorStop(1, 'rgba(10,24,28,.4)'); }
    quad(a, b, c, d, grd);

    ctx.strokeStyle = chosen ? 'rgba(140,255,230,.95)' : 'rgba(146,200,210,.4)';
    ctx.lineWidth = chosen ? 2.4 : 1.4;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath();
    ctx.stroke();

    /* 상단 빔 */
    ctx.strokeStyle = chosen ? 'rgba(180,255,240,.95)' : 'rgba(150,190,200,.45)';
    ctx.lineWidth = chosen ? 4 : 2.5;
    ctx.beginPath(); ctx.moveTo(d.x, c.y); ctx.lineTo(c.x, c.y); ctx.stroke();

    /* 기둥 */
    ctx.fillStyle = chosen ? 'rgba(140,255,230,.75)' : 'rgba(120,160,170,.3)';
    ctx.fillRect(a.x - 1.5, c.y, 3, a.y - c.y);
    ctx.fillRect(b.x - 1.5, c.y, 3, b.y - c.y);

    /* 라벨 — 패널 안에 맞춰 그리고, 통과 직전에는 흐려진다 */
    var labelA = clamp((z - 520) / 260, 0, 1);
    if (w > 38 && labelA > 0.02) {
      var txt = D.gateLabel(g, S.squad);
      var fs = clamp(w * 0.24, 10, 34);
      ctx.font = '800 ' + fs.toFixed(0) + 'px ui-monospace, Menlo, monospace';
      var tw = ctx.measureText(txt).width;
      if (tw > w * 0.84) { fs = fs * (w * 0.84) / tw; ctx.font = '800 ' + fs.toFixed(0) + 'px ui-monospace, Menlo, monospace'; }
      var mid = { x: (a.x + b.x) / 2, y: c.y + (a.y - c.y) * 0.24 };
      ctx.globalAlpha = fade * labelA;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = chosen ? '#eafff9' : 'rgba(226,242,246,.9)';
      ctx.fillText(txt, mid.x, mid.y);
    }
    if (S.answered && better) {
      ctx.strokeStyle = 'rgba(120,240,140,.9)'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc((a.x + b.x) / 2, (a.y + c.y) / 2 + fs * 0.9, Math.max(8, w * 0.13), 0, 6.2832);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawZombie(z, t) {
    var p = proj(z.x, 0, z.z);
    var s = p.s * 1.1;
    var h = 52 * s;
    if (h < 3) return;
    var sway = Math.sin(z.ph) * 3 * s;
    var x = p.x + sway, y = p.y;
    var skin = z.type === 'shield' ? '#a58ce8' : z.type === 'big' ? '#ff8f9c' : '#8fe07a';
    var dark = z.type === 'shield' ? '#4a3d7a' : z.type === 'big' ? '#7a3540' : '#356b30';

    ctx.save();
    ctx.globalAlpha = clamp(1.2 - z.z / 3200, 0.35, 1);
    /* 그림자 */
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    ctx.beginPath(); ctx.ellipse(x, y + 1, h * 0.3, h * 0.1, 0, 0, 6.2832); ctx.fill();

    /* 다리 */
    ctx.strokeStyle = dark; ctx.lineWidth = Math.max(1.5, h * 0.11); ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - h * 0.1, y); ctx.lineTo(x - h * 0.16, y - h * 0.3);
    ctx.moveTo(x + h * 0.1, y); ctx.lineTo(x + h * 0.18, y - h * 0.28);
    ctx.stroke();

    /* 몸통 */
    ctx.fillStyle = dark;
    rr(ctx, x - h * 0.2, y - h * 0.72, h * 0.4, h * 0.45, h * 0.1); ctx.fill();

    /* 팔 (앞으로 뻗음) */
    ctx.strokeStyle = skin; ctx.lineWidth = Math.max(1.5, h * 0.09);
    var armY = y - h * 0.62, armDrop = Math.sin(z.ph * 0.8) * h * 0.05;
    ctx.beginPath();
    ctx.moveTo(x - h * 0.2, armY); ctx.lineTo(x - h * 0.44, armY + h * 0.1 + armDrop);
    ctx.moveTo(x + h * 0.2, armY); ctx.lineTo(x + h * 0.44, armY + h * 0.1 - armDrop);
    ctx.stroke();

    /* 머리 */
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(x, y - h * 0.84, h * 0.2, 0, 6.2832); ctx.fill();
    /* 눈 */
    var er = Math.max(0.9, h * 0.035);
    ctx.fillStyle = z.type === 'shield' ? '#ffe6a8' : '#f5ffe0';
    ctx.beginPath(); ctx.arc(x - h * 0.07, y - h * 0.87, er, 0, 6.2832); ctx.fill();
    ctx.beginPath(); ctx.arc(x + h * 0.07, y - h * 0.87, er, 0, 6.2832); ctx.fill();
    ctx.fillStyle = 'rgba(10,20,12,.8)';
    ctx.fillRect(x - h * 0.09, y - h * 0.76, h * 0.18, Math.max(1, h * 0.025));

    /* 방패 좀비 방패 */
    if (z.type === 'shield') {
      ctx.fillStyle = 'rgba(120,100,220,.55)';
      ctx.strokeStyle = 'rgba(190,170,255,.8)'; ctx.lineWidth = 1;
      rr(ctx, x - h * 0.5, y - h * 0.72, h * 0.26, h * 0.4, h * 0.05); ctx.fill(); ctx.stroke();
    }
    /* 체력 점 */
    if (z.maxHp > 1) {
      for (var i = 0; i < z.maxHp; i++) {
        ctx.fillStyle = i < z.hp ? 'rgba(255,230,170,.95)' : 'rgba(255,255,255,.14)';
        ctx.fillRect(x - h * 0.15 + i * h * 0.15, y - h * 1.06, h * 0.1, Math.max(1.5, h * 0.04));
      }
    }
    ctx.restore();
  }

  function drawSquad(t) {
    var base = proj(S.squadX, 0, G.zSquad);
    var n = clamp(Math.round(S.squad), 1, 12);
    var s = clamp(base.s, 0.7, 1.4);
    var h = 28 * s;
    /* 분대 그림자 */
    ctx.fillStyle = 'rgba(0,0,0,.4)';
    ctx.beginPath(); ctx.ellipse(base.x, base.y + 2, h * (0.9 + n * 0.06), h * 0.24, 0, 0, 6.2832); ctx.fill();
    /* 네온 발광 */
    var gl = ctx.createRadialGradient(base.x, base.y, 2, base.x, base.y, h * 2.2);
    gl.addColorStop(0, 'rgba(140,255,190,.16)');
    gl.addColorStop(1, 'rgba(140,255,190,0)');
    ctx.fillStyle = gl;
    ctx.beginPath(); ctx.arc(base.x, base.y, h * 2.2, 0, 6.2832); ctx.fill();

    var rows = Math.ceil(n / 5);
    var idx = 0;
    for (var r = 0; r < rows; r++) {
      var inRow = Math.min(5, n - r * 5);
      var sc = 1 - r * 0.05;
      for (var c = 0; c < inRow; c++) {
        var ox = (c - (inRow - 1) / 2) * h * 0.62;
        var oz = -r * h * 0.58;
        var bob = Math.sin(t * 11 + idx * 0.8) * h * 0.05;
        drawSoldier(base.x + ox, base.y + oz + bob, h * sc, idx, t);
        idx++;
      }
    }
    /* 총구 화염 */
    if (S.muzzle > 0) {
      var my = base.y - h * 1.5;
      for (var m = 0; m < 3; m++) {
        var mx = base.x + (m - 1) * h * 0.6;
        var fg = ctx.createRadialGradient(mx, my, 0, mx, my, h * 0.5);
        fg.addColorStop(0, 'rgba(255,240,170,.95)');
        fg.addColorStop(1, 'rgba(255,180,80,0)');
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.arc(mx, my, h * 0.5, 0, 6.2832); ctx.fill();
      }
    }
    /* 분대 숫자 배지 */
    var badge = D.disp(S.squad);
    ctx.font = '900 ' + Math.max(11, h * 0.66).toFixed(0) + 'px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var tw = ctx.measureText(badge).width;
    var bw = tw + 20, bh = h * 1.1, bx = base.x, by = base.y - h * 2.5;
    ctx.fillStyle = 'rgba(8,20,16,.82)';
    rr(ctx, bx - bw / 2, by - bh / 2, bw, bh, bh / 2); ctx.fill();
    ctx.strokeStyle = 'rgba(168,245,122,.75)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#d9ffb4';
    ctx.fillText(badge, bx, by + 1);
  }

  function drawSoldier(x, y, h, i, t) {
    var skin = i % 3 === 0 ? '#ffd9b8' : i % 3 === 1 ? '#f0c39a' : '#e8b98d';
    /* 다리 */
    ctx.strokeStyle = '#2c4a44'; ctx.lineWidth = Math.max(1.2, h * 0.09); ctx.lineCap = 'round';
    var sw = Math.sin(t * 12 + i) * h * 0.1;
    ctx.beginPath();
    ctx.moveTo(x - h * 0.06, y); ctx.lineTo(x - h * 0.12 + sw, y - h * 0.32);
    ctx.moveTo(x + h * 0.06, y); ctx.lineTo(x + h * 0.12 - sw, y - h * 0.32);
    ctx.stroke();
    /* 몸통 */
    ctx.fillStyle = '#3f7a6a';
    rr(ctx, x - h * 0.16, y - h * 0.78, h * 0.32, h * 0.46, h * 0.08); ctx.fill();
    /* 머리 */
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.arc(x, y - h * 0.88, h * 0.14, 0, 6.2832); ctx.fill();
    /* 헬멧 */
    ctx.fillStyle = '#2f5c52';
    ctx.beginPath(); ctx.arc(x, y - h * 0.92, h * 0.16, Math.PI, 0); ctx.fill();
    /* 총 */
    ctx.strokeStyle = '#0e1a18'; ctx.lineWidth = Math.max(1.2, h * 0.07);
    ctx.beginPath();
    ctx.moveTo(x + h * 0.12, y - h * 0.58); ctx.lineTo(x + h * 0.42, y - h * 0.72);
    ctx.stroke();
  }

  function drawBullets() {
    for (var i = 0; i < S.bullets.length; i++) {
      var b = S.bullets[i];
      var k = clamp(b.t / b.dur, 0, 1);
      var x = lerp(b.x1, b.x2, k), y = lerp(b.y1, b.y2, k);
      var px = lerp(b.x1, b.x2, Math.max(0, k - 0.4)), py = lerp(b.y1, b.y2, Math.max(0, k - 0.4));
      ctx.strokeStyle = b.col || '#ffe6a8';
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff8e0';
      ctx.beginPath(); ctx.arc(x, y, 1.6, 0, 6.2832); ctx.fill();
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
  function drawBossScene(t) {
    if (el.hint) el.hint.classList.add('hide');
    drawSky(t);
    drawGround();
    drawRoad();

    var b = S.boss;
    var ap = b ? b.appear : 1;
    var cx = W / 2;
    var R = Math.min(W * 0.25, H * 0.27) * (0.72 + 0.28 * ap);
    var bob = Math.sin(t * 1.7) * R * 0.035;
    var headY = H * 0.27 + (1 - ap) * R * 1.9 + bob;

    if (b && b.hp > 0) {
      /* 붉은 안개 */
      var fg = ctx.createRadialGradient(cx, headY, R * 0.2, cx, headY, R * 2.8);
      fg.addColorStop(0, 'rgba(120,20,40,.24)');
      fg.addColorStop(1, 'rgba(120,20,40,0)');
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, W, H);

      /* 발밑 그림자 */
      ctx.fillStyle = 'rgba(0,0,0,.35)';
      ctx.beginPath(); ctx.ellipse(cx, headY + R * 1.1, R * 0.95, R * 0.22, 0, 0, 6.2832); ctx.fill();

      ctx.save();
      /* 몸통 */
      var bodyG = ctx.createLinearGradient(0, headY + R * 0.3, 0, headY + R * 1.35);
      bodyG.addColorStop(0, '#33244a');
      bodyG.addColorStop(1, '#1b1327');
      ctx.fillStyle = bodyG;
      ctx.beginPath(); ctx.ellipse(cx, headY + R * 0.78, R * 0.82, R * 0.6, 0, 0, 6.2832); ctx.fill();
      /* 어깨 */
      ctx.fillStyle = '#2b1e3f';
      ctx.beginPath(); ctx.ellipse(cx - R * 0.78, headY + R * 0.5, R * 0.34, R * 0.27, -0.35, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx + R * 0.78, headY + R * 0.5, R * 0.34, R * 0.27, 0.35, 0, 6.2832); ctx.fill();
      /* 팔 */
      ctx.strokeStyle = '#3a2a52'; ctx.lineWidth = R * 0.2; ctx.lineCap = 'round';
      var swing = Math.sin(t * 1.7) * R * 0.04;
      ctx.beginPath();
      ctx.moveTo(cx - R * 0.8, headY + R * 0.5); ctx.lineTo(cx - R * 1.12, headY + R * (1.02 + swing / R));
      ctx.moveTo(cx + R * 0.8, headY + R * 0.5); ctx.lineTo(cx + R * 1.12, headY + R * (1.02 - swing / R));
      ctx.stroke();
      /* 손끝 하이라이트 */
      ctx.fillStyle = '#6d9a5c';
      [-1, 1].forEach(function (f) {
        ctx.beginPath();
        ctx.arc(cx + f * R * 1.12, headY + R * 1.02, R * 0.1, 0, 6.2832);
        ctx.fill();
      });
      /* 머리 */
      var headG = ctx.createLinearGradient(0, headY - R * 0.6, 0, headY + R * 0.4);
      headG.addColorStop(0, '#7aa864');
      headG.addColorStop(1, '#4f7a46');
      ctx.fillStyle = headG;
      ctx.beginPath(); ctx.ellipse(cx, headY, R * 0.5, R * 0.46, 0, 0, 6.2832); ctx.fill();
      /* 이마 수술 자국 */
      ctx.strokeStyle = '#2f4a28'; ctx.lineWidth = Math.max(1.5, R * 0.018);
      ctx.beginPath(); ctx.moveTo(cx - R * 0.17, headY - R * 0.4); ctx.lineTo(cx + R * 0.15, headY - R * 0.31); ctx.stroke();
      for (var s2 = 0; s2 < 3; s2++) {
        ctx.beginPath();
        ctx.moveTo(cx - R * 0.13 + s2 * R * 0.11, headY - R * 0.42);
        ctx.lineTo(cx - R * 0.13 + s2 * R * 0.11, headY - R * 0.32);
        ctx.stroke();
      }
      /* 눈 — 각각 발광 */
      var eyeY = headY - R * 0.14, ex = R * 0.19;
      [-ex, ex].forEach(function (dx) {
        var eg = ctx.createRadialGradient(cx + dx, eyeY, 1, cx + dx, eyeY, R * 0.17);
        eg.addColorStop(0, 'rgba(255,110,120,1)');
        eg.addColorStop(0.45, 'rgba(255,80,100,.55)');
        eg.addColorStop(1, 'rgba(255,80,100,0)');
        ctx.fillStyle = eg;
        ctx.beginPath(); ctx.arc(cx + dx, eyeY, R * 0.17, 0, 6.2832); ctx.fill();
        ctx.fillStyle = '#fff0f2';
        ctx.beginPath(); ctx.arc(cx + dx, eyeY, R * 0.045, 0, 6.2832); ctx.fill();
      });
      /* 입 */
      ctx.fillStyle = '#1d2a19';
      rr(ctx, cx - R * 0.26, headY + R * 0.13, R * 0.52, R * 0.15, R * 0.05); ctx.fill();
      ctx.fillStyle = '#e8ffd0';
      for (var tt = 0; tt < 5; tt++) {
        ctx.fillRect(cx - R * 0.21 + tt * R * 0.09, headY + R * 0.14, R * 0.045, R * 0.055);
      }
      /* 방패 */
      var shW = R * 1.5, shH = R * 0.62;
      var shX = cx - shW / 2, shY = headY + R * 0.56;
      var hpR = b.hp / b.maxHp;
      var sg = ctx.createLinearGradient(shX, shY, shX, shY + shH);
      sg.addColorStop(0, 'rgba(46,66,76,.94)');
      sg.addColorStop(1, 'rgba(14,24,30,.96)');
      ctx.fillStyle = sg;
      rr(ctx, shX, shY, shW, shH, R * 0.09); ctx.fill();
      ctx.strokeStyle = 'rgba(245,192,105,' + (0.4 + hpR * 0.45) + ')';
      ctx.lineWidth = Math.max(2, R * 0.022);
      ctx.stroke();
      /* 안쪽 테두리 */
      ctx.strokeStyle = 'rgba(120,200,210,.16)'; ctx.lineWidth = 1;
      rr(ctx, shX + 6, shY + 6, shW - 12, shH - 12, R * 0.06); ctx.stroke();
      /* 균열 */
      ctx.strokeStyle = 'rgba(255,220,160,' + (0.25 + (1 - hpR) * 0.6) + ')';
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
      ctx.fillStyle = 'rgba(0,0,0,.55)';
      rr(ctx, shX + shW * 0.07, shY + shH * 0.79, shW * 0.86, Math.max(5, R * 0.07), 99); ctx.fill();
      ctx.fillStyle = hpR > 0.4 ? 'rgba(255,200,110,.95)' : 'rgba(255,120,130,.95)';
      rr(ctx, shX + shW * 0.07, shY + shH * 0.79, shW * 0.86 * hpR, Math.max(5, R * 0.07), 99); ctx.fill();
      /* 방패 남은 겹 */
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '900 ' + (R * 0.3).toFixed(0) + 'px ui-monospace, Menlo, monospace';
      ctx.fillStyle = 'rgba(255,232,190,.95)';
      ctx.fillText(String(b.hp), cx, shY + shH * 0.42);
      ctx.font = '700 ' + Math.max(8, R * 0.07).toFixed(0) + 'px ui-monospace, Menlo, monospace';
      ctx.fillStyle = 'rgba(255,210,170,.55)';
      ctx.fillText('겹', cx, shY + shH * 0.6);
      ctx.restore();

      /* 보스 이름 */
      ctx.font = '800 ' + Math.max(10, R * 0.11).toFixed(0) + 'px ui-monospace, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,200,210,.78)';
      ctx.fillText(b.name, cx, Math.max(16, headY - R * 0.68));
    }

    /* 분대 (아래쪽) */
    var base = proj(0, 0, G.zSquad);
    var n = clamp(Math.round(S.squad), 1, 12);
    var sh = 22;
    var idx = 0;
    for (var r2 = 0; r2 < Math.ceil(n / 5); r2++) {
      var inRow = Math.min(5, n - r2 * 5);
      for (var c3 = 0; c3 < inRow; c3++) {
        drawSoldier(base.x + (c3 - (inRow - 1) / 2) * 18, base.y - r2 * 11, sh, idx++, t);
      }
    }
    ctx.font = '900 12px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#d9ffb4';
    ctx.fillText(D.disp(S.squad), base.x, base.y + 16);

    drawBullets();
  }

  /* ------------------------------------------------------------ title art */
  function drawTitle(t) {
    if (!TX) return;
    TX.setTransform(TDPR, 0, 0, TDPR, 0, 0);
    TX.clearRect(0, 0, TW, TH);
    var w = TW, h = TH;
    var hz = h * 0.58;

    var g = TX.createLinearGradient(0, 0, 0, hz);
    g.addColorStop(0, '#050a10');
    g.addColorStop(0.7, '#08131c');
    g.addColorStop(1, '#14403a');
    TX.fillStyle = g;
    TX.fillRect(0, 0, w, hz + 2);

    var mx = w * 0.74, my = hz * 0.34, mr = Math.max(9, w * 0.055);
    var mg = TX.createRadialGradient(mx, my, mr * 0.3, mx, my, mr * 3);
    mg.addColorStop(0, 'rgba(180,255,170,.4)');
    mg.addColorStop(1, 'rgba(120,220,150,0)');
    TX.fillStyle = mg;
    TX.beginPath(); TX.arc(mx, my, mr * 3, 0, 6.2832); TX.fill();
    TX.fillStyle = '#e8ffd6';
    TX.beginPath(); TX.arc(mx, my, mr, 0, 6.2832); TX.fill();

    /* 도시 */
    TX.fillStyle = '#071118';
    var x = -10, seed = 3;
    while (x < w + 20) {
      seed = (seed * 37 + 11) % 97;
      var bw = 14 + seed % 26, bh = 14 + (seed % 40) * (hz / 200);
      TX.fillRect(x, hz - bh, bw, bh);
      if (seed % 3 === 0) {
        TX.fillStyle = 'rgba(102,227,208,.22)';
        TX.fillRect(x + 4, hz - bh + 6, 2, 2);
        TX.fillRect(x + 9, hz - bh + 6, 2, 2);
        TX.fillStyle = '#071118';
      }
      x += bw + 5;
    }

    /* 도로 */
    TX.fillStyle = '#07120f';
    TX.fillRect(0, hz, w, h - hz);
    var yN = h, yF = hz;
    TX.fillStyle = '#0a1715';
    TX.beginPath();
    TX.moveTo(w * 0.5 - w * 0.46, yN); TX.lineTo(w * 0.5 - 6, yF);
    TX.lineTo(w * 0.5 + 6, yF); TX.lineTo(w * 0.5 + w * 0.46, yN);
    TX.closePath(); TX.fill();
    TX.strokeStyle = 'rgba(102,227,208,.45)'; TX.lineWidth = 1.6;
    TX.beginPath();
    TX.moveTo(w * 0.5 - w * 0.46, yN); TX.lineTo(w * 0.5 - 6, yF);
    TX.moveTo(w * 0.5 + w * 0.46, yN); TX.lineTo(w * 0.5 + 6, yF);
    TX.stroke();
    TX.strokeStyle = 'rgba(200,240,220,.22)';
    for (var d = 0; d < 6; d++) {
      var kk = (d + (t * 0.35) % 1) / 6;
      var y1 = hz + (h - hz) * kk * kk * 1.0;
      var y2 = hz + (h - hz) * Math.pow(Math.min(1, kk + 0.06), 2);
      TX.beginPath(); TX.moveTo(w * 0.5, y1); TX.lineTo(w * 0.5, y2); TX.stroke();
    }

    /* 게이트 두 개 */
    function gate(gx, gw, label, col) {
      var gy = hz + (h - hz) * 0.18, gh = (h - hz) * 0.5;
      TX.fillStyle = 'rgba(10,26,30,.6)';
      TX.fillRect(gx - gw / 2, gy, gw, gh);
      TX.strokeStyle = col; TX.lineWidth = 2;
      TX.strokeRect(gx - gw / 2, gy, gw, gh);
      TX.fillStyle = col;
      TX.font = '900 ' + Math.max(11, gw * 0.22).toFixed(0) + 'px ui-monospace, monospace';
      TX.textAlign = 'center'; TX.textBaseline = 'middle';
      TX.fillText(label, gx, gy + gh * 0.5);
    }
    gate(w * 0.3, w * 0.2, '+5', 'rgba(146,220,230,.75)');
    gate(w * 0.7, w * 0.2, '×2', 'rgba(168,245,122,.85)');

    /* 좀비 실루엣 */
    for (var z = 0; z < 4; z++) {
      var zx = w * (0.16 + z * 0.23), zy = hz + (h - hz) * (0.1 + (z % 2) * 0.05);
      var zs = 0.7 + (z % 3) * 0.16;
      TX.fillStyle = z % 2 ? 'rgba(150,120,220,.55)' : 'rgba(140,220,120,.55)';
      TX.beginPath(); TX.arc(zx, zy - 16 * zs, 6 * zs, 0, 6.2832); TX.fill();
      TX.fillRect(zx - 4 * zs, zy - 12 * zs, 8 * zs, 12 * zs);
    }
    /* 분대 */
    for (var i = 0; i < 5; i++) {
      var px = w * 0.5 + (i - 2) * 9, py = h - 18 - (i % 2) * 4;
      TX.fillStyle = '#3f7a6a';
      TX.fillRect(px - 3, py - 10, 6, 10);
      TX.fillStyle = '#f0c39a';
      TX.beginPath(); TX.arc(px, py - 12, 3, 0, 6.2832); TX.fill();
    }
    /* 스캔라인 */
    TX.globalAlpha = 0.06;
    TX.fillStyle = '#a8f57a';
    for (var sl = 0; sl < h; sl += 4) TX.fillRect(0, sl, w, 1);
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
