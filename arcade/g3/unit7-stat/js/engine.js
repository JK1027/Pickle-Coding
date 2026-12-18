/* ==========================================================================
   arcade/g3/unit7-stat/js/engine.js — 「통계 관제소 Ⅲ · 상자그림 팩트체크」 엔진
   중3 수학 Ⅶ단원 · 통계
   · 평균선(balance): 평균선을 움직여 편차 막대의 합이 0이 되는 곳을 찾는다 (①)
   · 편차 막대(devsum): 자료 점을 탭해 막대를 세우고 합 손잡이를 맞힌다 (①)
   · 제곱 탑(tower): 편차 막대를 탭해 (편차)² 블록 탑을 쌓고 ÷·√로 분산·표준편차 (②⑤)
   · 상자 작업대(five): 다섯 수 카드를 자리에 꽂아 상자그림을 완성한다 (③)
   · 사분위범위 자(iqr): 자의 양 끝을 Q1·Q3로 옮긴다 (③)
   · 판정 도장(corr/verdict/pick/compare): 상관관계·보고서·상자그림·두 집단 비교 (③④⑤)
   · 오답이면 정답 상자그림·점 구름·평균선이 화면에 남고, 리포트에 미니 그림이 남는다
   · 모드: 수업(캠페인 5스테이지 14문항) · 60초 타임어택 · 무한 · 챌린지 · 기록실
   · 난이도: 타이틀에서 1단계(쉬움, 기본) / 2단계(도전, 기존) 잠금 없이 선택(.dp-chip)
   ========================================================================== */
(function () {
  'use strict';

  var D = window.StatData, A = window.Art7, SFX = window.SFX7;
  var KEY = D.GAME.saveKey;
  var SAVE_VERSION = 1;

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
    'report-mount', 'report-charts', 'report-cert', 'report-best', 'record-ribbon', 'btn-report-again', 'btn-report-stage',
    'btn-report-home', 'records-mount', 'btn-records-back', 'btn-records-campaign', 'btn-records-ta',
    'btn-records-clear', 'diff-pick', 'diff-note', 'hud-lv', 'help-level', 'fact-count', 'mode-endless-sub'].forEach(function (k) { el[k.replace(/-/g, '_')] = $(k); });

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

  var FIVE_KEYS = ['min', 'q1', 'med', 'q3', 'max'];

  /* ------------------------------------------------------------------ save */
  function defaultSave() {
    return {
      version: SAVE_VERSION, stage: 0, tier: 1, tierPicked: false, cleared: false, plays: 0,
      best: {}, ta: {}, endless: {}, challenge: {}, stageBest: {}, misses: {}, updatedAt: ''
    };
  }
  function loadSave() {
    var raw = window.ArcadeSave.read(KEY, null);
    save = defaultSave();
    if (raw && typeof raw === 'object') {
      save.version = SAVE_VERSION;
      save.stage = Math.max(0, Math.min(D.STAGES.length, parseInt(raw.stage, 10) || 0));
      save.tier = raw.tier === 2 ? 2 : 1;
      save.tierPicked = !!raw.tierPicked;
      save.cleared = !!raw.cleared;
      save.plays = parseInt(raw.plays, 10) || 0;
      save.best = raw.best || {};
      save.ta = raw.ta || {};
      save.endless = raw.endless || {};
      save.challenge = raw.challenge || {};
      save.stageBest = raw.stageBest || {};
      save.misses = raw.misses || {};
      save.updatedAt = raw.updatedAt || '';
    }
    /* 기본은 1단계(쉬움) — 타이틀에서 2단계를 직접 고른 기록(tierPicked)이 있을 때만 2단계로 기억한다. */
    tier = (save.tierPicked && save.tier === 2) ? 2 : 1;
  }
  function writeSave() {
    save.version = SAVE_VERSION;
    save.tier = tier;
    save.updatedAt = window.ArcadeSave.nowIso();
    window.ArcadeSave.write(KEY, save);
  }

  /* --------------------------------------------------- 난이도 1단계 / 2단계
     1단계(쉬움)는 data.js의 사본(STAGES_EASY, 13문항)과 개념 확인 생성 풀을 쓰고,
     제한 시간 1.5배, 전원 한 칸 더, 실수 3번까지, 준비 시간 0.42초, 보스 2문항(HP 2)이다.
     2단계(도전)는 원본 STAGES(14문항)·생성 풀·제한 시간·실수 2번·보스 3문항 그대로(기존 난이도). */
  function tierInfo() { return D.tierInfo(tier); }
  function stageList() { return D.stagesFor ? D.stagesFor(tier) : D.STAGES; }
  function tierTotal() {
    var list = stageList(), n = 0;
    for (var i = 0; i < list.length; i++) n += list[i].rounds.length;
    return n;
  }
  function maxWrongs() { return tier === 1 ? 3 : 2; }   /* 이만큼 틀리면 정답을 공개하고 넘어간다 */
  function easeClock(base) { return tier === 1 ? Math.round(base * 1.5 * 10) / 10 : base; }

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
    return Math.max(0, now() - run.startAt - run.pauseMs - p);
  }

  /* --------------------------------------------------------------- 화면 전환 */
  function show(name) {
    screen = name;
    var list = document.querySelectorAll('.screen');
    for (var i = 0; i < list.length; i++) {
      list[i].classList.toggle('on', list[i].getAttribute('data-screen') === name);
    }
    document.body.classList.toggle('playing', name === 'play');
    if (name === 'play') layout();
    else document.body.classList.remove('fever');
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

  function boardRect(w, h) {
    if (w / h > 1.12) return { x: w * 0.09, y: h * 0.040, w: w * 0.82, h: h * 0.920 };
    return { x: w * 0.026, y: h * 0.012, w: w * 0.948, h: h * 0.976 };
  }

  function layout() {
    var ctlEl = document.querySelector('.controls');
    var cw = Math.max(300, el.cabinet.clientWidth || 360);
    var ctlH = ctlEl ? ctlEl.offsetHeight : 40;
    var cabTop = el.cabinet.getBoundingClientRect().top + (window.scrollY || 0);
    var avail = Math.max(220, window.innerHeight - cabTop - ctlH - 10);
    var ch = avail;
    var vw = window.innerWidth;
    var asp;
    if (vw >= 1024) asp = clamp(cw / ch, 1.08, 1.52);
    else if (vw >= 768) asp = (cw / ch > 1.15) ? 1.38 : 0.82;
    else asp = 0.60;
    var w = Math.min(cw, vw - 8), h = w / asp;
    if (h > ch) { h = ch; w = h * asp; }
    w = Math.max(240, Math.round(w)); h = Math.max(300, Math.round(h));
    el.wrap.style.width = w + 'px';
    el.wrap.style.height = h + 'px';
    el.wrap.style.maxWidth = '100%';

    var dpr = Math.min(2, window.devicePixelRatio || 1);
    el.cv.width = Math.round(w * dpr);
    el.cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view.w = w; view.h = h; view.dpr = dpr; view.tall = h > w * 1.08;
    B = boardRect(w, h);
    if (tctx) sizeTitle();
  }

  /* ------------------------------------------------------------------ 시작 */
  function newRun(m, stageIdx) {
    mode = m;
    run = {
      mode: m, startAt: now(), pauseMs: 0, pauseStart: 0, stages: [], misses: {}, drawn: [],
      attempts: 0, correct: 0, firstTry: 0, total: 0, cleared: false, carry: 0, elapsedMs: 0
    };
    save.plays = (save.plays || 0) + 1;
    writeSave();
    startStage(stageIdx || 0);
  }

  function startStage(idx) {
    var list = stageList();
    var st = list[clamp(idx, 0, list.length - 1)];
    var energy = tier === 1 ? 5 : 4;
    if (mode === 'endless') energy = tier === 1 ? 4 : 3;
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
      round: null, step: null, sv: null,
      energy: energy, maxEnergy: Math.max(energy, 1),
      score: (mode === 'campaign' && run && run.carry) ? run.carry : 0,
      scoreBase: (mode === 'campaign' && run && run.carry) ? run.carry : 0,
      combo: 0, maxCombo: 0, feverT: 0,
      solved: 0, totalRounds: mode === 'campaign' ? st.rounds.length : 0,
      shake: 0, flash: 0, flashColor: '#ffd166',
      sub: { phase: 'run', wrongs: 0, doneT: 0, settled: false, timedOut: false },
      stageStats: { attempts: 0, correct: 0, firstTry: 0, total: 0, misses: {} },
      timeLeft: 0, clock: 0, limitT: 0, readyT: 0.35,
      hits: [], labels: [], sparks: [],
      boss: mode === 'campaign' && st.boss ? { hp: st.rounds.length, max: st.rounds.length, hit: 0 } : null,
      chipsSig: ''
    };
    layout();
    show('play');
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
    if (mode === 'endless') return '무한 관측';
    return '챌린지 팩트체크';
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

  function clockFor(st) {
    var type = st && st.type ? st.type : 'pick';
    var base;
    if (type === 'balance') base = 28;
    else if (type === 'devsum') base = 32;
    else if (type === 'tower') base = (st.data && st.data.length <= 4) ? 44 : 48;
    else if (type === 'five') base = 48;
    else if (type === 'iqr') base = 36;
    else if (type === 'corr') base = 20;
    else if (type === 'verdict') base = 24;
    else if (type === 'compare') base = 26;
    else base = 20;
    if (mode === 'timeattack') base = Math.max(11, base * 0.64);
    else if (mode === 'challenge') base = Math.max(12, base * 0.7);
    else if (mode === 'endless') base = Math.max(tier === 1 ? 12 : 9, base * 0.8 - Math.floor(S.solved / 3) * (tier === 1 ? 0.6 : 1.2));
    /* 1단계(쉬움)는 제한 시간 1.5배 — 2단계는 기존 그대로 */
    return easeClock(base);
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
    if (mode === 'challenge') r = D.genTrap(S.solved, tier === 1);
    else r = D.genRound(lv, tier === 1);
    S.rounds.push(r);
    S.roundIdx = S.rounds.length - 1;
    S.round = r;
    beginStep(r.step);
  }

  function beginStep(st) {
    S.step = st;
    S.clock = clockFor(st);
    S.timeLeft = S.clock;
    S.readyT = tier === 1 ? 0.42 : 0.3;
    S.sub = { phase: 'run', wrongs: 0, doneT: 0, settled: false, timedOut: false };
    S.baseAsk = st.ask || '';
    if (el.feed) el.feed.className = 'feed';
    S.sparks = [];
    S.hits = []; S.labels = [];
    S.chipsSig = '';
    S.stamp = null;

    if (st.type === 'balance') {
      S.sv = { type: 'balance', mean: st.start !== undefined ? st.start : st.data[0], dragging: null, revealed: false, t: 0 };
    } else if (st.type === 'devsum') {
      S.sv = {
        type: 'devsum', built: st.data.map(function () { return false; }),
        dial: st.start !== undefined ? st.start : 0, dragging: null, revealed: false, t: 0
      };
    } else if (st.type === 'tower') {
      var sq = st.data.map(function (v) { return Math.abs(v - st.mean) < 1e-9; });
      var tot = 0;
      st.data.forEach(function (v, i) { if (sq[i]) tot += 0; });
      S.sv = {
        type: 'tower', sq: sq, sqAt: st.data.map(function () { return -1; }),
        blocksTotal: 0, divided: false, sqrted: false, divAt: -1, sqrtAt: -1,
        revealed: false, t: 0
      };
    } else if (st.type === 'five') {
      S.sv = {
        type: 'five', placed: [null, null, null, null, null], sel: null, shakeSlot: -1, shakeAt: -9,
        revealed: false, t: 0, slotRects: [], cardRects: []
      };
    } else if (st.type === 'iqr') {
      S.sv = { type: 'iqr', l: 0, r: 4, drag: null, revealed: false, t: 0 };
    } else {
      S.sv = { type: st.type, pick: -1, phase: 'idle', revealed: false, stamp: null, reveal: false, revealLabel: '', t: 0 };
    }
    setPrompt(S.baseAsk);
    syncHud(); syncSide(); syncChips();
    if (screen === 'play') requestAnimationFrame(layout);
  }

  function nextRound() {
    if (mode !== 'campaign') {
      if (mode === 'challenge' && S.solved >= 5) { endRun('done'); return; }
      if (mode === 'endless' || mode === 'challenge') S.stageIdx = Math.min(4, Math.floor(S.solved / 3));
      if (mode === 'timeattack') {
        var nxt = S.roundIdx + 1;
        if (nxt >= S.rounds.length) S.rounds = S.rounds.concat(D.timeAttackPool(tier === 1));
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
        toast('관측 전원 재충전 — 칸 ' + S.energy);
        renderHearts();
      } else if (mode === 'endless' || mode === 'challenge') {
        setTimeout(function () { if (S && S.phase === 'run') endRun('line'); }, 700);
      }
    }
  }
  function renderFeed(kind, title, note, code) {
    var f = el.feed;
    if (!f) return;
    f.className = 'feed on' + (kind === 'good' ? ' good' : '');
    f.innerHTML = '<span class="ft">' + title + (code ? ' · ' + code : '') + '</span><span class="fb">' + note + '</span>';
    clearTimeout(renderFeed._t);
    renderFeed._t = setTimeout(function () { f.className = 'feed'; }, 3600);
  }

  function sparkAt(x, y, n, color) {
    for (var i = 0; i < n; i++) {
      var ang = Math.random() * Math.PI * 2;
      var sp = 40 + Math.random() * 90;
      S.sparks.push({
        x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 30,
        r: 1.2 + Math.random() * 2.2, t: 0, dur: 0.45 + Math.random() * 0.35, color: color || '#ffc53d'
      });
    }
  }

  /* --------------------------- 공통: 정답 처리 · 오답 뒤 처리 --------------------------- */
  function stepBaseScore(st) {
    switch (st.type) {
      case 'balance': return 110;
      case 'devsum': return 130;
      case 'tower': return 180;
      case 'five': return 160;
      case 'iqr': return 130;
      case 'corr': return 125;
      case 'verdict': return 125;
      case 'compare': return 125;
      default: return 100;
    }
  }

  function successRound(goodTitle) {
    var st = S.step;
    if (!S || S.sub.phase !== 'run') return;
    S.sub.phase = 'done';
    S.sub.doneT = 1.05;
    S.sv.revealed = true;
    addScore(stepBaseScore(st) + comboBonus(9));
    S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
    if (S.combo >= 3 && S.feverT <= 0) triggerFever();
    bumpPill();
    S.flash = 0.26; S.flashColor = '#fff0c9';
    renderFeed('good', goodTitle || '정답', (st.note || '') + (st.steps ? '  <b>' + st.steps + '</b>' : ''), '');
    settleRound(true);
    syncChips();
  }

  function afterWrong(st, resetFn) {
    var wrongs = S.sub.wrongs;
    setTimeout(function () {
      if (!S || S.sub.phase !== 'run' || S.step !== st) return;
      if (S.sub.wrongs >= maxWrongs() || S.sub.wrongs > wrongs) {
        /* 마지막 허용 오답이면 정답을 보여 주고 넘어간다 (1단계 3번 · 2단계 2번) */
        if (S.sub.wrongs >= maxWrongs()) { revealAndAdvance(st); return; }
      }
      if (resetFn) resetFn();
      S.timeLeft = tier === 1 ? Math.max(8, S.clock * 0.8) : Math.max(6, S.clock * 0.62);
      syncChips();
    }, 980);
  }

  function hintOf(st) {
    if (!st) return '';
    return '정답 — ' + (st.steps || stripTags(st.note || ''));
  }

  function applyReveal(st) {
    var sv = S.sv;
    sv.revealed = true;
    sv.reveal = true;
    if (st.type === 'balance') {
      sv.mean = st.answer;
    } else if (st.type === 'devsum') {
      sv.built = st.data.map(function () { return true; });
      sv.dial = st.answer;
    } else if (st.type === 'tower') {
      sqFill();
      sv.divided = true;
      if (st.target === 'sd') sv.sqrted = true;
    } else if (st.type === 'five') {
      sv.placed = correctPlacement(st);
      sv.sel = null;
    } else if (st.type === 'iqr') {
      sv.l = 1; sv.r = 3;
    } else if (st.type === 'corr' || st.type === 'verdict') {
      var okOpt = null;
      var olist = optsOf(st);
      for (var i = 0; i < olist.length; i++) if (optOk(st, i, olist[i])) okOpt = olist[i];
      if (sv.stamp && !sv.stamp.ok && okOpt) {
        sv.revealLabel = optLabel(st, olist.indexOf(okOpt), okOpt);
      } else if (okOpt) {
        sv.stamp = { label: optLabel(st, olist.indexOf(okOpt), okOpt), ok: true, at: S.t };
      }
    } else {
      var okI = -1;
      var olist2 = optsOf(st);
      for (var j = 0; j < olist2.length; j++) if (optOk(st, j, olist2[j])) okI = j;
      sv.pick = okI; sv.phase = 'ok';
    }
  }

  function revealAndAdvance(st) {
    if (!S || S.sub.phase !== 'run') return;
    S.sub.phase = 'done';
    S.sub.doneT = 1.85;
    applyReveal(st);
    settleRound(false);
    renderFeed('good', '정답 확인', hintOf(st), '');
    syncHud(); syncSide(); syncChips();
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
      var dr = S.round && S.round.draw;
      if (dr && run.drawn && run.drawn.length < 40) {
        var item = JSON.parse(JSON.stringify(dr));
        item.stage = mode === 'campaign' ? curStage().badge : '★';
        run.drawn.push(item);
      }
    }
    if (ok) {
      S.solved++;
      if (S.boss) {
        S.boss.hp = Math.max(0, S.boss.hp - 1);
        S.boss.hit = 0.35;
        SFX.play('bossHit');
        if (S.boss.hp === 0) setTimeout(function () { if (S && S.boss) SFX.play('bossDown'); }, 220);
      }
    }
    syncHud(); syncSide();
  }

  /* ================================================================ STEPS */
  /* ---- balance ------------------------------------------------------- */
  function setMean(v) {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'balance' || sv.revealed || S.sub.phase !== 'run') return;
    v = clamp(v, st.axis[0], st.axis[1]);
    if (Math.abs(v - sv.mean) > 1e-9) { sv.mean = v; SFX.play('tick'); syncChips(); }
  }
  function confirmBalance() {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'balance' || S.sub.phase !== 'run') return;
    if (Math.abs(sv.mean - st.answer) < 1e-9) {
      SFX.play('pierce');
      successRound('평균선 완성 — 평균 ' + D.fmtNum(st.answer));
    } else {
      var sum = 0;
      st.data.forEach(function (v) { sum += v - sv.mean; });
      addMiss(st.code, '평균선이 아직 균형이 아니에요',
        '지금 편차의 합은 ' + (sum > 0 ? '+' : '') + D.fmtNum(sum) + '이에요. ' + (st.note || ''));
      afterWrong(st, function () { synchronize(); });
    }
  }
  function synchronize() { /* balance: 자세 유지 */ }

  /* ---- devsum -------------------------------------------------------- */
  function pinTap(i) {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'devsum' || sv.revealed || S.sub.phase !== 'run') return;
    if (sv.built[i]) return;
    sv.built[i] = true;
    SFX.play('slot');
    var all = sv.built.every(function (b) { return b; });
    if (all) SFX.play('select');
    syncChips(); syncSide();
  }
  function buildNextPin() {
    var sv = S.sv;
    for (var i = 0; i < sv.built.length; i++) if (!sv.built[i]) { pinTap(i); return; }
  }
  function setDial(v) {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'devsum' || sv.revealed || S.sub.phase !== 'run') return;
    var lo = st.gauge[0], hi = st.gauge[1], unit = st.unit || 1;
    v = clamp(Math.round(v / unit) * unit, lo, hi);
    if (v !== sv.dial) { sv.dial = v; SFX.play('tick'); }
  }
  function confirmDevsum() {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'devsum' || S.sub.phase !== 'run') return;
    if (!sv.built.every(function (b) { return b; })) { toast('자료 점을 모두 탭해 편차 막대를 세우세요'); return; }
    if (sv.dial === st.answer) {
      SFX.play('pierce');
      successRound('편차의 합 = 0');
    } else {
      addMiss(st.code, '편차의 합이 ' + (sv.dial > 0 ? '+' : '') + D.fmtNum(sv.dial) + '이라는 판정',
        (st.note || '') + '  ' + (st.steps || ''));
      afterWrong(st, null);
    }
  }

  /* ---- tower --------------------------------------------------------- */
  function sqFill() {
    var st = S.step, sv = S.sv;
    for (var i = 0; i < st.data.length; i++) {
      var d = st.data[i] - st.mean;
      if (Math.abs(d) < 1e-9 || sv.sq[i]) continue;
      sv.sq[i] = true;
      sv.sqAt[i] = -1;
      sv.blocksTotal += d * d;
    }
  }
  function allSquared() {
    var st = S.step, sv = S.sv;
    for (var i = 0; i < st.data.length; i++) {
      if (Math.abs(st.data[i] - st.mean) > 1e-9 && !sv.sq[i]) return false;
    }
    return true;
  }
  function barTap(i) {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'tower' || sv.revealed || S.sub.phase !== 'run') return;
    if (sv.sq[i] || Math.abs(st.data[i] - st.mean) < 1e-9) return;
    var d = st.data[i] - st.mean;
    sv.sq[i] = true;
    sv.sqAt[i] = S.t;
    sv.blocksTotal += d * d;
    SFX.play(d * d >= 4 ? 'blocks' : 'block');
    if (allSquared()) SFX.play('select');
    syncChips(); syncSide();
  }
  function squareNext() {
    var st = S.step, sv = S.sv;
    for (var i = 0; i < st.data.length; i++) {
      if (Math.abs(st.data[i] - st.mean) > 1e-9 && !sv.sq[i]) { barTap(i); return; }
    }
  }
  function divide() {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'tower' || sv.revealed || S.sub.phase !== 'run') return;
    if (sv.divided) return;
    if (!allSquared()) { toast('편차 막대를 모두 탭해 제곱하세요'); return; }
    sv.divided = true; sv.divAt = S.t;
    SFX.play('div');
    syncChips(); syncSide();
  }
  function sqrtAct() {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'tower' || sv.revealed || S.sub.phase !== 'run') return;
    if (sv.sqrted) return;
    if (!sv.divided) { toast('먼저 ÷ ' + st.div + ' 로 나누세요'); return; }
    sv.sqrted = true; sv.sqrtAt = S.t;
    SFX.play('sqrtf');
    syncChips(); syncSide();
  }
  function confirmTower() {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'tower' || S.sub.phase !== 'run') return;
    if (!allSquared()) { toast('편차 막대를 모두 탭해 제곱하세요'); return; }
    if (!sv.divided) {
      if (st.target === 'sd') { toast('먼저 ÷ ' + st.div + ' 로 나누어 분산을 구하세요'); return; }
      addMiss(st.code, '나누기 전 제곱 합 ' + D.fmtNum(sv.blocksTotal) + '을 답으로 했어요',
        (st.note || '') + '  ' + (st.steps || ''));
      afterWrong(st, null);
      return;
    }
    if (st.target === 'sd' && !sv.sqrted) {
      addMiss(st.code, '분산 ' + D.fmtNum(sv.blocksTotal / st.div) + '을 표준편차로 했어요',
        (st.note || '') + '  ' + (st.steps || ''));
      afterWrong(st, null);
      return;
    }
    SFX.play('pierce');
    successRound(st.target === 'sd' ? ('표준편차 ' + st.answer) : ('분산 ' + st.answer));
  }

  /* ---- five ---------------------------------------------------------- */
  function cardIndex(st, val) {
    for (var i = 0; i < st.cards.length; i++) if (Math.abs(st.cards[i] - val) < 1e-9) return i;
    return -1;
  }
  function correctPlacement(st) {
    return FIVE_KEYS.map(function (k) { return cardIndex(st, st.five[k]); });
  }
  function fiveMatches() {
    var st = S.step, sv = S.sv;
    for (var s = 0; s < 5; s++) {
      var ci = sv.placed[s];
      if (ci === null || ci === undefined) return false;
      if (Math.abs(st.cards[ci] - st.five[FIVE_KEYS[s]]) > 1e-9) return false;
    }
    return true;
  }
  function cardTap(i) {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'five' || sv.revealed || S.sub.phase !== 'run') return;
    if (sv.placed.indexOf(i) >= 0) return;
    sv.sel = i;
    SFX.play('cardpick');
    syncChips();
  }
  function cycleCard(dir) {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'five' || sv.revealed) return;
    var avail = [];
    for (var i = 0; i < st.cards.length; i++) if (sv.placed.indexOf(i) < 0) avail.push(i);
    if (!avail.length) return;
    var pos = avail.indexOf(sv.sel);
    pos = pos < 0 ? (dir > 0 ? 0 : avail.length - 1) : (pos + dir + avail.length) % avail.length;
    sv.sel = avail[pos];
    SFX.play('cardpick');
    syncChips();
  }
  function slotTap(s) {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'five' || sv.revealed || S.sub.phase !== 'run') return;
    var filled = sv.placed[s] !== null && sv.placed[s] !== undefined;
    if (filled && (sv.sel === null || sv.sel === undefined)) {
      /* 카드를 고르지 않은 채 채워진 자리를 탭하면 카드를 되돌린다 */
      sv.placed[s] = null;
      SFX.play('slot');
      syncChips(); syncSide();
      return;
    }
    if (sv.sel === null || sv.sel === undefined) { toast('먼저 아래 카드를 고르세요'); return; }
    if (!A.canPlace(st, sv, s, st.cards[sv.sel])) {
      sv.shakeSlot = s; sv.shakeAt = S.t;
      toast('순서가 맞지 않아 들어가지 않아요 — 왼쪽에서 오른쪽으로 점점 커져야 해요');
      SFX.play('move');
      return;
    }
    sv.placed[s] = sv.sel;
    sv.sel = null;
    SFX.play('slot');
    if (sv.placed.every(function (c) { return c !== null && c !== undefined; })) {
      if (fiveMatches()) {
        SFX.play('boxclose');
        successRound('상자그림 완성 — 중앙값 ' + D.fmtNum(st.five.med));
      } else {
        toast('상자가 삐뚤어요 — 값을 다시 확인하고 확정하세요');
      }
    }
    syncChips(); syncSide();
  }
  function confirmFive() {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'five' || S.sub.phase !== 'run') return;
    if (!sv.placed.every(function (c) { return c !== null && c !== undefined; })) { toast('다섯 자리를 모두 채우세요'); return; }
    if (fiveMatches()) {
      SFX.play('boxclose');
      successRound('상자그림 완성 — 중앙값 ' + D.fmtNum(st.five.med));
    } else {
      addMiss(st.code, '상자그림의 다섯 수가 맞지 않아요',
        (st.note || '') + '  ' + (st.steps || ''));
      afterWrong(st, null);
    }
  }

  /* ---- iqr ----------------------------------------------------------- */
  function setIqrHandle(which, idx) {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'iqr' || sv.revealed || S.sub.phase !== 'run') return;
    idx = clamp(idx, 0, 4);
    if (which === 'l') {
      idx = Math.min(idx, sv.r - 1);
      if (idx !== sv.l) { sv.l = idx; SFX.play('tick'); }
    } else {
      idx = Math.max(idx, sv.l + 1);
      if (idx !== sv.r) { sv.r = idx; SFX.play('tick'); }
    }
    syncChips();
  }
  function confirmIqr() {
    var st = S.step, sv = S.sv;
    if (!st || st.type !== 'iqr' || S.sub.phase !== 'run') return;
    if (sv.l === 1 && sv.r === 3) {
      SFX.play('pierce');
      successRound('사분위범위 ' + D.fmtNum(st.answer));
    } else {
      var len = Math.round(([st.five.min, st.five.q1, st.five.med, st.five.q3, st.five.max][sv.r] -
        [st.five.min, st.five.q1, st.five.med, st.five.q3, st.five.max][sv.l]) * 100) / 100;
      addMiss(st.code, '자 길이 ' + D.fmtNum(len) + '을 사분위범위로 했어요',
        (st.note || '') + '  ' + (st.steps || ''));
      afterWrong(st, null);
    }
  }

  /* ---- pick / corr / verdict / compare ------------------------------- */
  function optsOf(st) { return st.opts || (st.type === 'compare' ? st.groups : []); }
  function optOk(st, i, o) { return st.type === 'compare' ? i === st.answer : !!o.ok; }
  function optLabel(st, i, o) { return stripTags(st.type === 'compare' ? o.name : (o.label || '')); }
  function judgeChoice(i) {
    var st = S.step, sv = S.sv;
    if (!st || !sv || sv.revealed || sv.phase !== 'idle' || S.sub.phase !== 'run') return;
    var opt = optsOf(st)[i];
    if (!opt) return;
    var isOk = optOk(st, i, opt);
    sv.pick = i;
    if (st.type === 'corr' || st.type === 'verdict') {
      sv.stamp = { label: optLabel(st, i, opt), ok: isOk, at: S.t };
      SFX.play('stamp');
      S.shake = 0.38;
      if (!isOk) {
        sv.phase = 'bad';
        addMiss(opt.code || st.code, '판정이 달라요 — ' + optLabel(st, i, opt) + ' 도장',
          (st.note || '') + (st.steps ? '  ' + st.steps : ''));
        setTimeout(function () { retryChoice(); }, 1020);
        return;
      }
      sv.phase = 'ok';
      if (st.type === 'verdict') SFX.play('pierce');
      successRound(st.type === 'verdict' ? '적발! ' + optLabel(st, i, opt) : '판정 통과 — ' + optLabel(st, i, opt));
      return;
    }
    /* pick / compare */
    if (isOk) {
      sv.phase = 'ok';
      SFX.play('pierce');
      successRound(st.type === 'compare' ? optLabel(st, i, opt) + '이 더 흩어짐' : '정답 — ' + optLabel(st, i, opt));
    } else {
      sv.phase = 'bad';
      addMiss(opt.code || st.code,
        st.type === 'compare' ? optLabel(st, i, opt) + '을 더 흩어졌다고 했어요' : '다른 카드를 골랐어요',
        (st.note || '') + (st.steps ? '  ' + st.steps : ''));
      setTimeout(function () { retryChoice(); }, 1020);
    }
  }
  function retryChoice() {
    if (!S || !S.sv || S.sub.phase !== 'run') return;
    var st = S.step, sv = S.sv;
    if (sv.type !== st.type) return;
    if (S.sub.wrongs >= maxWrongs()) { revealAndAdvance(st); return; }
    sv.phase = 'idle'; sv.pick = -1; sv.stamp = null;
    S.timeLeft = tier === 1 ? Math.max(8, S.clock * 0.8) : Math.max(6, S.clock * 0.6);
    syncChips();
  }

  /* ------------------------------------------------------------------ 시간 초과 */
  function timeOut() {
    var st = S.step;
    if (!st || S.sub.phase !== 'run' || S.sub.timedOut) return;
    S.sub.timedOut = true;
    if (st.type === 'corr' || st.type === 'verdict') {
      S.sv.stamp = null;
    }
    addMiss('time-out', '시간 초과 — 관제 보드가 식었어요', hintOf(st));
    SFX.play('timeout');
    setTimeout(function () { if (S && S.sub.phase === 'run') revealAndAdvance(st); }, 820);
  }

  /* ------------------------------------------------------------------ 업데이트 */
  function update(dt) {
    if (!S || S.paused) return;
    S.t += dt;
    if (S.sv) S.sv.t = S.t;
    if (S.feverT > 0) { S.feverT -= dt; if (S.feverT <= 0) document.body.classList.remove('fever'); }
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 1.7);
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 1.9);
    if (S.boss && S.boss.hit > 0) S.boss.hit = Math.max(0, S.boss.hit - dt * 2);
    S.sparks.forEach(function (p) { p.t += dt; p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; p.vy = (p.vy || 0) + 220 * dt; });
    S.sparks = S.sparks.filter(function (p) { return p.t < p.dur; });

    if (mode === 'timeattack') {
      S.limitT += dt;
      if (S.limitT >= 60) { endRun('time'); return; }
    }

    if (S.sub.phase === 'done') {
      S.sub.doneT -= dt;
      if (S.sub.doneT <= 0) nextRound();
      return;
    }
    if (!S.step) return;
    if (S.readyT > 0) { S.readyT -= dt; return; }
    S.timeLeft -= dt;
    if (S.timeLeft <= 0) { S.timeLeft = 0; timeOut(); }
  }

  /* ------------------------------------------------------------------ 렌더 */
  function kindFor(st) {
    if (!st) return 'plates';
    if (st.type === 'balance' || st.type === 'devsum' || st.type === 'tower') return 'chart';
    if (st.type === 'five') return 'five';
    if (st.type === 'iqr') return 'iqr';
    return 'plates';
  }
  function layoutOpt(st) {
    if (!st) return {};
    if (st.type === 'pick') return { n: st.opts.length, hasPlot: !!(st.plot) };
    if (st.type === 'corr') return { n: st.opts.length, hasPlot: true, cols: 3 };
    if (st.type === 'verdict') return { n: st.opts.length, hasPlot: true, cols: 2 };
    if (st.type === 'compare') return { n: st.groups.length, hasPlot: false, stack: true, cols: 2, big: true };
    return {};
  }
  function stepTag(st) {
    if (!st) return 'STAT OBSERVATORY';
    if (S.boss) return 'BOSS · FACT CHECK';
    switch (st.type) {
      case 'balance': return 'MEAN LINE';
      case 'devsum': return 'DEVIATION BARS';
      case 'tower': return 'SQUARE TOWER';
      case 'five': return 'FIVE-NUMBER BOX';
      case 'iqr': return 'IQR RULER';
      case 'corr': return 'CORRELATION STAMP';
      case 'verdict': return 'REPORT CHECK';
      case 'compare': return 'SPREAD COMPARE';
      default: return 'OBSERVATION CARD';
    }
  }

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
    S.hits = []; S.labels = [];

    var st = S.step;
    var kind = kindFor(st);
    var L = A.layout(bb, view.tall, kind, layoutOpt(st));
    A.deckHeader(ctx, bb, 'STAT OBSERVATORY · CONSOLE Ⅲ ' + stageBadge(),
      mode === 'timeattack' ? Math.ceil(Math.max(0, 60 - S.limitT)) + 's' : Math.ceil(Math.max(0, S.timeLeft)) + 's');

    if (S.boss) {
      var strip = { x: B.x + B.w * 0.015, y: B.y + B.h * 0.012, w: B.w * 0.97, h: clamp(B.h * 0.092, 28, 48) };
      A.drawBossStrip(ctx, strip, S.boss, S.t);
    }
    if (!st || !S.round) { ctx.restore(); return; }

    A.drawProblemCard(ctx, L.problem, S.round.q, { tag: stepTag(st) });

    if (st.type === 'balance') A.drawBalance(ctx, L, st, S.sv, S, S.hits, S.labels);
    else if (st.type === 'devsum') A.drawDevsum(ctx, L, st, S.sv, S, S.hits, S.labels);
    else if (st.type === 'tower') A.drawTower(ctx, L, st, S.sv, S, S.hits, S.labels);
    else if (st.type === 'five') A.drawFive(ctx, L, st, S.sv, S, S.hits, S.labels);
    else if (st.type === 'iqr') A.drawIqr(ctx, L, st, S.sv, S, S.hits, S.labels);
    else A.drawPlates(ctx, L, st, S.sv, S, S.hits, S.labels);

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
      ctx.fillStyle = 'rgba(30,36,24,.10)';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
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
    if (el.hud_time) el.hud_time.classList.add('on');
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

  function targetLabelForSide() {
    var st = S && S.step;
    if (!st) return '—';
    var m = {
      balance: '평균선 찾기', devsum: '편차 막대 · 합', tower: '제곱 탑 · 분산',
      five: '다섯 수 카드 조립', iqr: '사분위범위 자', pick: '그림 보고 고르기',
      corr: '상관 판정 도장', verdict: '보고서 적발 도장', compare: '두 집단 비교'
    };
    return m[st.type] || '—';
  }

  function syncSide() {
    if (!el.side_guide_stage || !S) return;
    var stg = curStage();
    el.side_guide_stage.textContent = (mode === 'campaign' ? stg.badge + ' ' + stg.name : stageName());
    el.side_guide.innerHTML =
      '<div class="pk-kv"><span>문항</span><b>' + (mode === 'campaign' ? (S.roundIdx + 1) + '/' + S.totalRounds : (S.solved + 1)) + '</b></div>' +
      '<div class="pk-kv"><span>조작</span><b>' + targetLabelForSide() + '</b></div>';
    var acc0 = S.stageStats.attempts ? Math.round(S.stageStats.correct / S.stageStats.attempts * 100) : 0;
    var prog = '';
    stageList().forEach(function (s, i) {
      var cls = '';
      if (mode === 'campaign') cls = i < S.stageIdx ? 'done' : (i === S.stageIdx ? 'on' : '');
      prog += '<i class="' + cls + '"></i>';
    });
    el.side_progress.innerHTML = '<div class="pk-dots">' + prog + '</div>' +
      '<div class="pk-prog-top"><b>' + (mode === 'campaign' ? S.solved + '/' + S.totalRounds : S.solved) + '</b><span>통과한 문항</span></div>';
    el.side_run.innerHTML =
      '<div class="pk-stat"><span>점수</span><b>' + S.score + '</b></div>' +
      '<div class="pk-stat"><span>정답률</span><b>' + (S.stageStats.attempts ? acc0 + '%' : '—') + '</b></div>' +
      '<div class="pk-stat"><span>최고 콤보</span><b>' + S.maxCombo + '</b></div>' +
      '<div class="pk-stat"><span>전원</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
    el.side_concept.innerHTML =
      '<div class="pk-f"><b>' + (stg.concept || '') + '</b></div>' +
      '<div class="pk-f"><b>이번 문제</b><em>' + esc(S.round ? S.round.q : '') + '</em></div>';
    var codes = Object.keys(S.stageStats.misses).map(function (k) { return { k: k, c: S.stageStats.misses[k] }; })
      .sort(function (a, b) { return b.c - a.c; }).slice(0, 3);
    el.side_codes.innerHTML = codes.length
      ? codes.map(function (x) {
        var c = D.CODES[x.k] || { label: x.k };
        return '<div class="pk-f"><b>' + esc(c.label) + '</b><em>' + x.c + '회</em></div>';
      }).join('')
      : '<div class="pk-f"><b>아직 없음</b><em>관제 보드가 깨끗해요</em></div>';
  }

  /* ------------------------------------------------------------------ 칩 */
  function chipState(sv, st, i, o) {
    var ok = optOk(st, i, o);
    if (sv.revealed && ok) return ' ok';
    if (sv.phase !== 'idle' && sv.pick === i) return ok ? ' ok' : ' bad';
    return '';
  }
  function chip(label, act, key, extra) {
    return '<button class="chip' + (extra || '') + '" data-act="' + act + '" type="button"><b>' + key + '</b><span>' + label + '</span></button>';
  }
  function syncChips() {
    if (!el.chips || !S || !S.step) return;
    var st = S.step, sv = S.sv;
    var html = '', cls = 'chips', sig = '';
    if (st.type === 'balance') {
      cls = 'chips on three';
      sig = 'bal|' + S.roundIdx + '|' + sv.revealed;
      html = chip('평균선 내리기', 'meanDown', '↓') + chip('평균선 올리기', 'meanUp', '↑') +
        chip('평균 확정', 'confirm', '✓', ' scan');
    } else if (st.type === 'devsum') {
      cls = 'chips on three';
      sig = 'dev|' + S.roundIdx + '|' + sv.revealed;
      html = chip('합 줄이기', 'dialDown', '−') + chip('합 늘리기', 'dialUp', '+') +
        chip('합 확정', 'confirm', '✓', ' scan');
    } else if (st.type === 'tower') {
      var needSqrt = st.target === 'sd';
      cls = 'chips on ' + (needSqrt ? 'three' : 'twoo');
      sig = 'tow|' + S.roundIdx + '|' + sv.revealed + '|' + sv.divided + '|' + sv.sqrted;
      html = chip('÷ ' + st.div + ' 로 나누기', 'div', '÷') +
        (needSqrt ? chip('√ 제곱근', 'sqrt', '√') : '') +
        chip('답 확정', 'confirm', '✓', ' scan');
    } else if (st.type === 'five') {
      cls = 'chips on five';
      sig = 'five|' + S.roundIdx + '|' + sv.revealed + '|' + sv.placed.join(',') + '|' + sv.sel;
      var names = ['최솟값', 'Q1', '중앙값', 'Q3', '최댓값'];
      html = names.map(function (nm, i) {
        var filled = sv.placed[i] !== null && sv.placed[i] !== undefined;
        return '<button class="chip' + (filled ? ' ok' : '') + '" data-act="slot' + i + '" type="button"><b>' + (i + 1) + '</b><span>' + nm + '</span></button>';
      }).join('');
    } else if (st.type === 'iqr') {
      cls = 'chips on five';
      sig = 'iqr|' + S.roundIdx + '|' + sv.revealed;
      html = chip('왼쪽 끝', 'iqrLm', '◀') + chip('왼쪽 끝', 'iqrLp', '▶') +
        chip('오른쪽 끝', 'iqrRm', '◀') + chip('오른쪽 끝', 'iqrRp', '▶') +
        chip('확정', 'confirm', '✓', ' scan');
    } else if (st.type === 'corr') {
      cls = 'chips on three wrapc';
      sig = 'corr|' + S.roundIdx + '|' + sv.phase + '|' + sv.pick;
      html = st.opts.map(function (o, i) {
        return '<button class="chip' + chipState(sv, st, i, o) + '" data-act="opt' + i + '" type="button"><b>' + (i + 1) + '</b><span>' + esc(stripTags(o.label)) + '</span></button>';
      }).join('');
    } else if (st.type === 'verdict') {
      cls = 'chips on twoo';
      sig = 'verd|' + S.roundIdx + '|' + sv.phase + '|' + sv.pick;
      html = st.opts.map(function (o, i) {
        return '<button class="chip' + chipState(sv, st, i, o) + '" data-act="opt' + i + '" type="button"><b>' + (i + 1) + '</b><span>' + esc(stripTags(o.label)) + '</span></button>';
      }).join('');
    } else if (st.type === 'compare') {
      cls = 'chips on twoo';
      sig = 'cmp|' + S.roundIdx + '|' + sv.phase + '|' + sv.pick;
      html = st.groups.map(function (grp, i) {
        return '<button class="chip' + (sv.phase !== 'idle' && sv.pick === i ? ((st.answer === i) ? ' ok' : ' bad') : '') + '" data-act="opt' + i + '" type="button"><b>' + (i + 1) + '</b><span>' + esc(grp.name) + '이 더 흩어짐</span></button>';
      }).join('');
    } else {
      var olistC = optsOf(st);
      cls = 'chips on ' + (olistC.length === 2 ? 'twoo' : 'three');
      sig = 'pick|' + S.roundIdx + '|' + sv.phase + '|' + sv.pick;
      html = olistC.map(function (o, i) {
        return '<button class="chip' + chipState(sv, st, i, o) + '" data-act="opt' + i + '" type="button"><b>' + (i + 1) + '</b><span>' + esc(optLabel(st, i, o)) + '</span></button>';
      }).join('');
    }
    if (sig !== S.chipsSig) {
      S.chipsSig = sig;
      el.chips.className = cls;
      el.chips.innerHTML = html;
    }
    var cf = el.chips.querySelector('[data-act="confirm"]');
    if (cf) {
      var hot = false;
      if (st.type === 'balance') hot = Math.abs(sv.mean - st.answer) < 1e-9;
      else if (st.type === 'devsum') hot = sv.built.every(function (b) { return b; });
      else if (st.type === 'tower') hot = sv.divided === false ? false : true;
      else if (st.type === 'five') hot = sv.placed.every(function (c) { return c !== null && c !== undefined; });
      else if (st.type === 'iqr') hot = (sv.l === 1 && sv.r === 3);
      cf.classList.toggle('hot', !!hot);
    }
  }

  function chipAct(act) {
    if (!S || S.paused || S.sub.phase !== 'run') return;
    SFX.unlock();
    var st = S.step, sv = S.sv;
    if (!st) return;
    if (act === 'meanDown') { setMean(sv.mean - (st.unit || 1)); return; }
    if (act === 'meanUp') { setMean(sv.mean + (st.unit || 1)); return; }
    if (act === 'dialDown') { setDial(sv.dial - (st.unit || 1)); return; }
    if (act === 'dialUp') { setDial(sv.dial + (st.unit || 1)); return; }
    if (act === 'div') { divide(); return; }
    if (act === 'sqrt') { sqrtAct(); return; }
    if (act === 'iqrLm') { setIqrHandle('l', sv.l - 1); return; }
    if (act === 'iqrLp') { setIqrHandle('l', sv.l + 1); return; }
    if (act === 'iqrRm') { setIqrHandle('r', sv.r - 1); return; }
    if (act === 'iqrRp') { setIqrHandle('r', sv.r + 1); return; }
    if (act.indexOf('slot') === 0) { slotTap(parseInt(act.slice(4), 10)); return; }
    if (act.indexOf('opt') === 0) { judgeChoice(parseInt(act.slice(3), 10)); return; }
    if (act === 'confirm') {
      if (st.type === 'balance') confirmBalance();
      else if (st.type === 'devsum') confirmDevsum();
      else if (st.type === 'tower') confirmTower();
      else if (st.type === 'five') confirmFive();
      else if (st.type === 'iqr') confirmIqr();
      return;
    }
  }

  /* ------------------------------------------------------------------ 클리어 */
  function accNow() { return S && S.stageStats.attempts ? S.stageStats.correct / S.stageStats.attempts : 1; }

  function stageClear() {
    if (!S || S.phase === 'clear') return;
    S.phase = 'clear';
    if (SFX.bgmStop) SFX.bgmStop();
    SFX.play('clear');
    S.score += 180 + Math.max(0, S.energy) * 25;
    run.stages.push({
      badge: curStage().badge, name: curStage().name,
      firstTry: S.stageStats.firstTry, total: S.stageStats.total,
      attempts: S.stageStats.attempts, correct: S.stageStats.correct
    });
    save.stage = Math.max(save.stage, S.stageIdx + 1);
    if (S.stageIdx + 1 >= stageList().length) { save.cleared = true; run.cleared = true; writeFinalBest(); }
    var prev = save.stageBest[S.stageIdx];
    if (!prev || S.score > prev.score) save.stageBest[S.stageIdx] = { score: S.score, grade: gradeOf(accNow(), S.score) };
    writeSave();
    var last = S.stageIdx + 1 >= stageList().length;
    run.carry = S.score;
    var acc = accNow();
    el.clear_badge.textContent = last ? '★' : curStage().badge;
    el.clear_title.textContent = last ? 'Ⅶ단원 클리어 — 통계 관제소 통과!' : '스테이지 클리어';
    el.clear_conc.innerHTML = last
      ? '다섯 스테이지를 모두 통과했어요. <b>편차 막대</b>부터 <b>제곱 탑(분산·표준편차)</b>, <b>다섯 수 상자그림</b>, <b>상관 판정 도장</b>까지 손으로 확인했습니다.'
      : '문항 <b>' + S.solved + '개</b>를 통과하고 다음 관제실이 열렸어요.<br><span style="font-size:12.5px;color:#7d8da6">방금 확인한 개념 — ' + esc(stripTags(curStage().concept)) + '</span>';
    el.clear_rows.innerHTML =
      '<div><span>난이도</span><b>' + tierInfo().name + '<em>' + tierInfo().tag + '</em></b></div>' +
      '<div><span>점수</span><b>' + S.score + '</b></div>' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '<em>%</em></b></div>' +
      '<div><span>최고 콤보</span><b>' + S.maxCombo + '</b></div>' +
      '<div><span>통과 문항</span><b>' + S.solved + '<em>개</em></b></div>';
    el.btn_clear_next.textContent = last ? '수업 리포트 →' : '다음 스테이지 →';
    el.btn_clear_next.dataset.last = last ? '1' : '0';
    el.btn_clear_report.style.display = last ? 'none' : '';
    show('clear');
  }

  function endRun(reason) {
    if (!S || S.phase === 'clear') return;
    S.phase = 'clear';
    if (SFX.bgmStop) SFX.bgmStop();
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
      if (S.score > (save.ta.score || 0)) save.ta = { score: S.score, grade: grade, accuracy: acc, solved: S.solved };
    } else if (mode === 'endless') {
      if (S.score > (save.endless.score || 0)) save.endless = { score: S.score, solved: S.solved };
    } else if (mode === 'challenge') {
      if (S.solved > (save.challenge.solved || 0) || S.score > (save.challenge.score || 0)) {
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
      if (run.mode === 'campaign' && score > (save.best.score || 0)) {
        save.best = { score: score, grade: gradeOf(acc, score), accuracy: acc, tier: tier };
      }
      run.bestSaved = true;
    }
    if (!run.missSaved) {
      Object.keys(run.misses).forEach(function (k) { save.misses[k] = (save.misses[k] || 0) + run.misses[k]; });
      run.missSaved = true;
    }
    writeSave();
  }

  function bestOf(m) {
    m = m || (run ? run.mode : mode);
    if (m === 'timeattack') return save.ta.score || 0;
    if (m === 'endless') return save.endless.score || 0;
    if (m === 'challenge') return save.challenge.score || 0;
    return save.best.score || 0;
  }

  /* ------------------------------------------------- 이번 판에 만든 상자그림·산점도 */
  function renderCharts() {
    if (!el.report_charts) return;
    var list = (run && run.drawn) ? run.drawn.slice(-16) : [];
    if (!list.length) { el.report_charts.innerHTML = ''; return; }
    el.report_charts.innerHTML =
      '<div class="rep-chart-block">' +
        '<h3>이번 판에 만든 상자그림 · 산점도</h3>' +
        '<p class="rc-sub">다섯 수 상자그림과 점 구름을 모았어요. 다섯 수와 상관의 방향을 다시 떠올려 보세요.</p>' +
        '<div class="rep-chart-grid">' + list.map(A.miniChartSVG).join('') + '</div>' +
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
    var clearedLabel = run.cleared ? '⑤ 보스 · 팩트체크까지'
      : (run.mode !== 'campaign'
        ? (run.mode === 'timeattack' ? '⏱ 60초 타임어택' : (run.mode === 'endless' ? '∞ 무한 관측' : '★ 챌린지'))
        : (lastRow ? lastRow.badge + ' ' + lastRow.name + '까지' : '기록 없음'));
    var teacher;
    if (!run.attempts) {
      teacher = '이번 판에는 답을 확정하지 못했어요. <b>평균선·편차 막대</b>부터 다시 짚어 주세요.';
    } else if (misses.length) {
      teacher = '오늘은 <b>' + esc(misses[0].label) + '</b> 하나만 다시 짚어 주세요. ' + esc((D.CODES[misses[0].code] || {}).note || '');
    } else {
      teacher = '한 번에 모두 통과했어요. <b>상자는 Q1~Q3, 상자 안 선은 중앙값</b>을 학생이 직접 설명하게 해 보세요.';
    }
    window.ArcadeReport.mount(el.report_mount, {
      title: run.mode === 'campaign' ? '수업 마무리 리포트'
        : (run.mode === 'timeattack' ? '60초 타임어택 리포트' : (run.mode === 'endless' ? '무한 관측 리포트' : '챌린지 리포트')),
      unitLabel: '중3 Ⅶ단원 · 통계',
      modeLabel: (run.mode === 'campaign' ? '수업 모드' : (run.mode === 'timeattack' ? '타임어택' : (run.mode === 'endless' ? '무한 관측' : '챌린지')))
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
        { label: '통과 문항', value: run.total + '개' },
        { label: '최고 콤보', value: (S ? S.maxCombo : 0) + '연속' },
        { label: '남은 전원', value: (S && run.mode !== 'timeattack' ? S.energy + '/' + S.maxEnergy : '—') }
      ]
    });
    renderCharts();
    var score = S ? S.score : 0;
    var modeBest = bestOf(run.mode);
    var isNew = modeBest === score && score > 0;
    el.report_cert.innerHTML =
      '<div class="cert">' +
        (isNew ? '<span class="cert-new">NEW BEST</span>' : '') +
        '<div class="cert-top"><span>PICKLE ARCADE · G3 UNIT 7</span><span>통계 관제소 Ⅲ · ' + tierInfo().name + '</span></div>' +
        '<div class="cert-grade" data-grade="' + grade + '">' + grade + '</div>' +
        '<div class="cert-score">' + score + '<span>점</span></div>' +
        '<div class="cert-rows">' +
          '<div><span>정답률</span><b>' + Math.round(acc * 100) + '%</b></div>' +
          '<div><span>첫 시도 정답</span><b>' + run.firstTry + '/' + run.total + '</b></div>' +
          '<div><span>최고 콤보</span><b>' + (S ? S.maxCombo : 0) + '</b></div>' +
        '</div>' +
        '<div class="cert-foot">' + new Date().toLocaleDateString('ko-KR') + ' · ' + tierInfo().name + '(' + tierInfo().tag + ') · 이 기기에만 저장됨</div>' +
        '<div class="cert-best">이 모드 최고 ' + Math.max(modeBest, score) + '점</div>' +
      '</div>';
    el.record_ribbon.classList.toggle('on', !!isNew);
    el.report_best.textContent = '이 모드 최고 ' + Math.max(modeBest, score) + '점 · 진행 ' + save.stage + '/' + stageList().length + ' · 수업 모드 최고 ' + (save.best.score || 0) + '점 · ' + tierInfo().name + '(' + tierInfo().tag + ')';
  }

  /* ---------------------------------------------------------------- 난이도 선택
     타이틀의 1단계(쉬움)/2단계(도전) — 잠금 없이 둘 다 바로 고른다.
     기본값은 1단계이고, 사용자가 직접 고른 단계만 세이브(tier·tierPicked)에 남긴다.
     난이도 선택에는 토스트를 띄우지 않는다 — 모드 카드를 가리지 않게. */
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
    if (el.mode_endless_sub) el.mode_endless_sub.textContent = '전원 ' + (tier === 1 ? 4 : 3) + ' · 점점 빨라짐';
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

  /* ---------------------------------------------------------------- 타이틀 */
  function paintTitle() {
    var parts = [];
    if (save.best && save.best.score) parts.push('최고 <b>' + save.best.score + '점</b> · ' + (save.best.grade || '-') + '등급');
    if (save.stage > 0) parts.push('진행 <b>' + save.stage + '/' + stageList().length + '</b>' + (save.cleared ? ' (완주)' : ''));
    if (save.ta && save.ta.score) parts.push('타임어택 <b>' + save.ta.score + '점</b>');
    if (save.challenge && save.challenge.solved) parts.push('챌린지 <b>' + save.challenge.solved + '문항</b>');
    el.title_best.innerHTML = parts.length ? parts.join(' · ') : '아직 기록이 없어요 — 첫 관측 보드를 켜 보세요.';
    el.btn_continue.style.display = save.stage > 0 ? '' : 'none';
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
      var b = save.stageBest[i];
      var r = b ? clamp((b.score || 0) / 2600, 0, 1) : 0;
      var cls = r >= 0.8 ? 'fill' : (r >= 0.55 ? 'fill mid' : 'fill low');
      return '<div class="rec-bar"><span class="nm">' + st.badge + ' ' + esc(st.short || st.name) + '</span>' +
        '<span class="track"><span class="' + cls + '" style="width:' + Math.round(r * 100) + '%"></span></span>' +
        '<span class="v">' + (b ? b.score + '점' : '—') + '</span></div>';
    }).join('');
    el.records_mount.innerHTML =
      '<div class="rec-grid">' +
        '<div class="rec-card"><h4>🎓 수업 모드 최고</h4><div class="big"><b>' + (save.best.score || 0) + '</b><span>점</span>' +
          '<span class="grade">' + (save.best.grade || '-') + '</span></div>' +
          '<p>' + tierInfo().name + '(' + tierInfo().tag + ')' + (save.best.tier ? ' · 최고 기록 ' + D.tierInfo(save.best.tier).name + '(' + D.tierInfo(save.best.tier).tag + ')' : '') + ' · 정답률 ' + (save.best.accuracy ? Math.round(save.best.accuracy * 100) : 0) + '% · 진행 ' + save.stage + '/' + stageList().length + (save.cleared ? ' (완주)' : '') + '</p></div>' +
        '<div class="rec-card"><h4>⏱ 60초 타임어택</h4><div class="big"><b>' + (save.ta.score || 0) + '</b><span>점</span>' +
          '<span class="grade">' + (save.ta.grade || '-') + '</span></div>' +
          '<p>문항 ' + (save.ta.solved || 0) + '개 통과</p></div>' +
        '<div class="rec-card"><h4>∞ 무한 관측</h4><div class="big"><b>' + (save.endless.score || 0) + '</b><span>점</span></div>' +
          '<p>문항 ' + (save.endless.solved || 0) + '개 통과</p></div>' +
        '<div class="rec-card"><h4>★ 챌린지</h4><div class="big"><b>' + (save.challenge.solved || 0) + '</b><span>문항</span></div>' +
          '<p>최고 ' + (save.challenge.score || 0) + '점 · 실수 1회면 종료</p></div>' +
        '<div class="rec-card rec-wide"><h4>🚩 스테이지별 최고</h4><div class="rec-bars">' + stageBars + '</div></div>' +
        '<div class="rec-card rec-wide"><h4>🚨 누적 오개념</h4>' +
          (top.length ? '<div class="rec-miss">' + top.map(function (k) {
            var c = D.CODES[k] || { label: k };
            return '<div><b>' + k + '</b><span>' + esc(c.label) + '</span><em>' + m[k] + '회</em></div>';
          }).join('') + '</div>' : '<p>아직 쌓인 오개념이 없어요. 한 판 끝내면 여기에 기록됩니다.</p>') +
        '</div>' +
        '<div class="rec-card rec-wide"><h4>🎮 플레이</h4><p>이 기기에서 ' + (save.plays || 0) + '판 플레이 · ' +
          (save.updatedAt ? '마지막 ' + save.updatedAt.slice(5, 16).replace('T', ' ') : '기록 없음') + '</p></div>' +
      '</div>';
    show('records');
  }

  /* ------------------------------------------------------------------ 일시정지 */
  function openPause() {
    if (screen !== 'play' || !S || S.phase !== 'run' || S.paused) return;
    S.paused = true;
    run.pauseStart = now();
    el.pause.classList.add('on');
    el.pause_stage.textContent = tierInfo().name + ' · ' + stageBadge() + ' ' + stageName();
    el.pause_score.textContent = S.score + '점';
    el.pause_rows.innerHTML =
      '<div><span>통과</span><b>' + S.solved + (mode === 'campaign' ? '/' + S.totalRounds : '') + '</b></div>' +
      '<div><span>콤보</span><b>' + S.combo + '</b></div>' +
      '<div><span>전원</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
    el.btn_pause_sound.textContent = SFX.enabled() ? '소리 끄기' : '소리 켜기';
    if (SFX.bgmStop) SFX.bgmStop();
    SFX.play('pause');
  }

  function closePause() {
    if (!S || !S.paused) return;
    S.paused = false;
    if (run.pauseStart) { run.pauseMs += now() - run.pauseStart; run.pauseStart = 0; }
    el.pause.classList.remove('on');
    lastTs = 0;
    if (screen === 'play' && SFX.bgmStart) SFX.bgmStart();
  }

  function restartStage() {
    if (!S) return;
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
      if (run.drawn) run.drawn = run.drawn.slice(0, Math.max(0, run.drawn.length - stt.total));
    }
    var idx = S.stageIdx;
    var carry = S.scoreBase;
    closePause();
    el.feed.className = 'feed';
    if (mode === 'campaign') {
      run.carry = carry;
      startStage(idx);
    } else {
      startStage(0);
    }
  }

  function exitToTitle() {
    closePause();
    if (SFX.bgmStop) SFX.bgmStop();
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

  function pointerDown(e) {
    if (screen !== 'play' || !S || S.paused || S.phase !== 'run' || S.sub.phase !== 'run') return;
    SFX.unlock();
    var p = canvasPoint(e);
    var h = hitAt(p.x, p.y);
    if (!h || !S.step) return;
    var st = S.step, sv = S.sv;
    if (h.id === 'meanline') {
      sv.dragging = 'mean';
      setMean(A.valueFromY(p.y));
      return;
    }
    if (h.id === 'dial') {
      sv.dragging = 'dial';
      setDial(A.dialFromX(p.x));
      return;
    }
    if (h.id === 'pin') { pinTap(h.i); return; }
    if (h.id === 'bar') { barTap(h.i); return; }
    if (h.id === 'card') { cardTap(h.i); return; }
    if (h.id === 'slot') { slotTap(h.i); return; }
    if (h.id === 'iqrL' || h.id === 'iqrR') {
      sv.drag = h.id === 'iqrL' ? 'l' : 'r';
      setIqrHandle(sv.drag, A.iqrSnapAt(p.x));
      return;
    }
    if (h.id === 'plate') { judgeChoice(h.i); return; }
    if (h.id === 'btnDiv') { divide(); return; }
    if (h.id === 'btnSqrt') { sqrtAct(); return; }
    if (h.id === 'btnConfirm') { confirmTower(); return; }
  }
  function pointerMove(e) {
    if (screen !== 'play' || !S || S.paused) return;
    var sv = S.sv;
    if (!sv) return;
    if (sv.dragging === 'mean') {
      setMean(A.valueFromY(canvasPoint(e).y));
      return;
    }
    if (sv.dragging === 'dial') {
      setDial(A.dialFromX(canvasPoint(e).x));
      return;
    }
    if (sv.drag === 'l' || sv.drag === 'r') {
      setIqrHandle(sv.drag, A.iqrSnapAt(canvasPoint(e).x));
      return;
    }
    var p = canvasPoint(e);
    var hh = hitAt(p.x, p.y);
    if (el.wrap) el.wrap.style.cursor = hh ? 'pointer' : 'default';
  }
  function pointerUp() {
    if (S && S.sv) { S.sv.dragging = null; S.sv.drag = null; }
  }

  function bindInput() {
    var wrap = el.wrap;
    wrap.addEventListener('pointerdown', pointerDown);
    wrap.addEventListener('pointermove', pointerMove);
    window.addEventListener('pointerup', pointerUp);
    window.addEventListener('pointercancel', pointerUp);
    window.addEventListener('resize', pointerUp);
    if (el.chips) {
      el.chips.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-act]') : null;
        if (b) { SFX.unlock(); chipAct(b.getAttribute('data-act')); }
      });
    }
    document.addEventListener('keydown', function (e) {
      var k = e.key, lk = k.toLowerCase();
      if (lk === 'm') { toggleSound(); return; }
      if (k === 'Escape') {
        if (screen === 'play') { if (S && S.paused) closePause(); else openPause(); return; }
        if (screen === 'intro') { show('title'); return; }
        if (el.help.classList.contains('on')) { el.help.classList.remove('on'); return; }
        if (screen === 'records') { paintTitle(); show('title'); return; }
        return;
      }
      if (el.pause.classList.contains('on')) {
        if (k === 'Enter') { e.preventDefault(); closePause(); }
        return;
      }
      if (screen === 'title' && k === 'Enter') {
        var aeT = document.activeElement;
        if (aeT && aeT.closest && aeT.closest('#diff-pick')) return; /* 칩에 포커스가 있으면 기본 클릭으로 단계 변경 */
        e.preventDefault(); SFX.unlock();
        openIntro(save.stage >= stageList().length ? 0 : save.stage);
        return;
      }
      if (screen === 'intro' && k === 'Enter') {
        e.preventDefault();
        newRun('campaign', parseInt(el.btn_intro_go.dataset.idx, 10) || 0);
        return;
      }
      if (screen !== 'play' || !S || S.paused || !S.step || S.sub.phase !== 'run') return;
      var st = S.step, sv = S.sv;
      if (st.type === 'balance') {
        if (k === 'ArrowUp') { e.preventDefault(); setMean(sv.mean + (st.unit || 1)); return; }
        if (k === 'ArrowDown') { e.preventDefault(); setMean(sv.mean - (st.unit || 1)); return; }
        if (k === 'Enter' || k === ' ') { e.preventDefault(); confirmBalance(); return; }
        if (k === 'ArrowRight') { e.preventDefault(); setMean(sv.mean + (st.unit || 1)); return; }
        if (k === 'ArrowLeft') { e.preventDefault(); setMean(sv.mean - (st.unit || 1)); return; }
      } else if (st.type === 'devsum') {
        if (k === ' ' || lk === 's') { e.preventDefault(); buildNextPin(); return; }
        if (k === 'ArrowUp' || k === 'ArrowRight') { e.preventDefault(); setDial(sv.dial + (st.unit || 1)); return; }
        if (k === 'ArrowDown' || k === 'ArrowLeft') { e.preventDefault(); setDial(sv.dial - (st.unit || 1)); return; }
        if (k === 'Enter') { e.preventDefault(); confirmDevsum(); return; }
      } else if (st.type === 'tower') {
        if (k === ' ' || lk === 's') { e.preventDefault(); squareNext(); return; }
        if (lk === 'd') { e.preventDefault(); divide(); return; }
        if (lk === 'r') { e.preventDefault(); sqrtAct(); return; }
        if (k === 'Enter') { e.preventDefault(); confirmTower(); return; }
      } else if (st.type === 'five') {
        if (k === 'ArrowLeft') { e.preventDefault(); cycleCard(-1); return; }
        if (k === 'ArrowRight') { e.preventDefault(); cycleCard(1); return; }
        if (k >= '1' && k <= '5') { e.preventDefault(); slotTap(parseInt(k, 10) - 1); return; }
        if (k === 'Enter') { e.preventDefault(); confirmFive(); return; }
      } else if (st.type === 'iqr') {
        if (k === 'ArrowLeft') { e.preventDefault(); if (e.shiftKey) setIqrHandle('r', sv.r - 1); else setIqrHandle('l', sv.l - 1); return; }
        if (k === 'ArrowRight') { e.preventDefault(); if (e.shiftKey) setIqrHandle('r', sv.r + 1); else setIqrHandle('l', sv.l + 1); return; }
        if (k === 'Enter') { e.preventDefault(); confirmIqr(); return; }
      } else {
        if (k >= '1' && k <= '9') {
          e.preventDefault();
          var pi = parseInt(k, 10) - 1;
          if (optsOf(st)[pi]) judgeChoice(pi);
          return;
        }
        if (k === 'Enter' || k === ' ') { e.preventDefault(); /* 판단 카드는 번호로 고른다 */ }
      }
    });
    el.btn_help_close && el.btn_help_close.addEventListener('click', function () { el.help.classList.remove('on'); });
    el.btn_how && el.btn_how.addEventListener('click', function () { el.help.classList.add('on'); });
    el.btn_sound && el.btn_sound.addEventListener('click', toggleSound);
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
    A.load(function () { });

    el.btn_start.addEventListener('click', function () {
      SFX.unlock();
      openIntro(save.stage >= stageList().length ? 0 : save.stage);
    });
    el.btn_continue.addEventListener('click', function () {
      SFX.unlock();
      openIntro(save.stage >= stageList().length ? 0 : save.stage);
    });
    el.btn_timeattack.addEventListener('click', function () { SFX.unlock(); newRun('timeattack', 0); });
    el.btn_endless.addEventListener('click', function () { SFX.unlock(); newRun('endless', 0); });
    el.btn_challenge.addEventListener('click', function () { SFX.unlock(); newRun('challenge', 0); });
    el.btn_records.addEventListener('click', function () { SFX.unlock(); openRecords(); });
    el.btn_records_back.addEventListener('click', function () { paintTitle(); show('title'); });
    el.btn_records_campaign.addEventListener('click', function () { SFX.unlock(); openIntro(save.stage >= stageList().length ? 0 : save.stage); });
    el.btn_records_ta.addEventListener('click', function () { SFX.unlock(); newRun('timeattack', 0); });
    el.btn_records_clear.addEventListener('click', function () {
      window.ArcadeSave.reset(KEY);
      loadSave(); refreshTierUI(); paintTitle(); openRecords();
      toast('이 기기의 기록을 지웠어요');
    });
    el.btn_reset.addEventListener('click', function () {
      window.ArcadeSave.reset(KEY);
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
      var onEl = document.querySelector('.screen.on');
      if (onEl && onEl.dataset.screen !== 'clear') return;
      if (el.btn_clear_next.dataset.last === '1') {
        run.elapsedMs = elapsed();
        writeFinalBest(); renderReport(); show('report');
      } else {
        mode = 'campaign';
        startStage(S.stageIdx + 1);
      }
    });
    el.btn_clear_report.addEventListener('click', function () {
      run.elapsedMs = elapsed();
      writeFinalBest(); renderReport(); show('report');
    });
    el.btn_clear_home.addEventListener('click', function () { window.location.href = '../'; });
    el.btn_report_again.addEventListener('click', function () { newRun('campaign', 0); });
    el.btn_report_stage.addEventListener('click', function () { paintTitle(); show('title'); });
    el.btn_report_home.addEventListener('click', function () { window.location.href = '../'; });
    if (el.btn_sound) el.btn_sound.textContent = SFX.enabled() ? '🔊' : '🔇';

    window.addEventListener('resize', function () {
      if (screen === 'play') layout();
      else sizeTitle();
    });
    window.addEventListener('orientationchange', function () { setTimeout(layout, 220); });
    document.addEventListener('visibilitychange', function () {
      lastTs = 0;
      if (document.hidden && screen === 'play' && S && S.phase === 'run' && !S.paused) openPause();
    });

    requestAnimationFrame(frame);
  }

  /* ============================================================ 검수용 훅 */
  window.__arcade7 = {
    snap: function () {
      if (!S) return { screen: screen, save: save, tier: tier };
      return {
        screen: screen, mode: mode, tier: tier, stage: S.stageIdx, round: S.roundIdx,
        roundId: S.round ? (S.round.id !== undefined ? S.round.id : ('g' + (S.roundIdx + 1))) : null,
        type: S.step ? S.step.type : '', q: S.round ? S.round.q : '',
        solved: S.solved, total: S.totalRounds, energy: S.energy, maxEnergy: S.maxEnergy,
        misses: run ? run.misses : {},
        score: S.score, combo: S.combo, timeLeft: +S.timeLeft.toFixed(2), clock: S.clock,
        phase: S.sub.phase, paused: S.paused, wrongs: S.sub.wrongs, cleared: S.phase === 'clear',
        sv: S.sv ? JSON.parse(JSON.stringify({
          mean: S.sv.mean, built: S.sv.built, dial: S.sv.dial, sq: S.sv.sq, blocksTotal: S.sv.blocksTotal,
          divided: S.sv.divided, sqrted: S.sv.sqrted, placed: S.sv.placed, sel: S.sv.sel,
          l: S.sv.l, r: S.sv.r, pick: S.sv.pick, pickPhase: S.sv.phase, revealed: S.sv.revealed,
          stamp: S.sv.stamp ? { label: S.sv.stamp.label, ok: S.sv.stamp.ok } : null,
          revealLabel: S.sv.revealLabel || ''
        })) : null,
        step: S.step || null,
        boss: S.boss ? { hp: S.boss.hp } : null,
        drawn: run && run.drawn ? run.drawn.length : 0,
        hits: (S.hits || []).map(function (h) {
          return { id: h.id, i: h.i, x: Math.round(h.x), y: Math.round(h.y), w: Math.round(h.w), h: Math.round(h.h) };
        }),
        view: { w: view.w, h: view.h, tall: view.tall }, board: B,
        time: +S.t.toFixed(2)
      };
    },
    view: function () { return { w: view.w, h: view.h, tall: view.tall }; },
    labels: function () { return (S && S.labels) ? S.labels.slice() : []; },
    save: function () { return save; },
    start: function (m, stage) { newRun(m || 'campaign', stage || 0); return 'ok'; },
    jump: function (stage, round) {
      newRun('campaign', stage || 0);
      if (round !== undefined && S && S.rounds[round]) beginRound(round);
      return 'ok';
    },
    enterIntro: function (i) { openIntro(i || 0); return 'ok'; },
    records: function () { openRecords(); return 'ok'; },
    pause: function () { openPause(); return 'ok'; },
    resume: function () { closePause(); return 'ok'; },
    answer: function () {
      if (!S || !S.step || S.sub.phase !== 'run') return 'no-step';
      var st = S.step, sv = S.sv;
      if (st.type === 'balance') { sv.mean = st.answer; confirmBalance(); return 'balance'; }
      if (st.type === 'devsum') {
        sv.built = st.data.map(function () { return true; });
        sv.dial = st.answer; confirmDevsum(); return 'devsum';
      }
      if (st.type === 'tower') {
        sqFill();
        divide();
        if (st.target === 'sd') sqrtAct();
        confirmTower(); return 'tower';
      }
      if (st.type === 'five') {
        sv.placed = correctPlacement(st); sv.sel = null;
        confirmFive(); return 'five';
      }
      if (st.type === 'iqr') { sv.l = 1; sv.r = 3; confirmIqr(); return 'iqr'; }
      var al = optsOf(st);
      for (var i = 0; i < al.length; i++) if (optOk(st, i, al[i])) { judgeChoice(i); return st.type + ':' + i; }
      return 'none';
    },
    wrong: function () {
      if (!S || !S.step || S.sub.phase !== 'run') return 'no-step';
      var st = S.step, sv = S.sv;
      if (st.type === 'balance') {
        sv.mean = (st.answer + 1 <= st.axis[1]) ? st.answer + 1 : st.answer - 1;
        confirmBalance(); return 'balance-wrong';
      }
      if (st.type === 'devsum') {
        sv.built = st.data.map(function () { return true; });
        sv.dial = st.answer === 0 ? Math.min(st.gauge[1], 5) : 0;
        confirmDevsum(); return 'devsum-wrong';
      }
      if (st.type === 'tower') {
        sqFill();
        if (st.target === 'sd') { sv.divided = true; sv.divAt = S.t; }
        confirmTower(); return 'tower-wrong';
      }
      if (st.type === 'five') {
        var cor = correctPlacement(st);
        var decoy = -1;
        for (var ci = 0; ci < st.cards.length; ci++) if (cor.indexOf(ci) < 0) { decoy = ci; break; }
        sv.placed = [cor[0], cor[1], decoy >= 0 ? decoy : cor[2], cor[3], cor[4]];
        sv.sel = null; sv.revealed = false; sv.phase = 'idle';
        confirmFive(); return 'five-wrong';
      }
      if (st.type === 'iqr') { sv.l = 0; sv.r = 4; confirmIqr(); return 'iqr-wrong'; }
      var wl = optsOf(st);
      for (var i = 0; i < wl.length; i++) if (!optOk(st, i, wl[i])) { judgeChoice(i); return st.type + '-wrong:' + i; }
      return 'none';
    },
    tapHit: function (id, idx) {
      if (!S) return 'no-s';
      var list = S.hits || [];
      for (var i = list.length - 1; i >= 0; i--) {
        var h = list[i];
        if (h.id === id && (idx === undefined || h.i === idx)) {
          var r = el.wrap.getBoundingClientRect();
          var cx = r.left + (h.x + h.w / 2) * (r.width / view.w);
          var cy = r.top + (h.y + h.h / 2) * (r.height / view.h);
          pointerDown({ clientX: cx, clientY: cy });
          window.dispatchEvent(new PointerEvent('pointerup'));
          return 'tapped:' + id;
        }
      }
      return 'no-hit:' + id;
    },
    dragHit: function (id, fx, fy) {
      if (!S) return 'no-s';
      var list = S.hits || [];
      for (var i = list.length - 1; i >= 0; i--) {
        var h = list[i];
        if (h.id === id) {
          var r = el.wrap.getBoundingClientRect();
          var sx = r.left + (h.x + h.w / 2) * (r.width / view.w);
          var sy = r.top + (h.y + h.h / 2) * (r.height / view.h);
          var tx = r.left + (fx || (h.x + h.w / 2)) * (r.width / view.w);
          var ty = r.top + (fy || (h.y + h.h / 2)) * (r.height / view.h);
          pointerDown({ clientX: sx, clientY: sy });
          pointerMove({ clientX: tx, clientY: ty });
          window.dispatchEvent(new PointerEvent('pointerup'));
          return 'dragged:' + id;
        }
      }
      return 'no-hit:' + id;
    },
    hitAt: function (x, y) { return hitAt(x, y); },
    elapsed: function () { return elapsed(); },
    run: function () { return run; },
    setTier: function (n, quiet) { setTier(n, quiet !== false); return tier; },
    tierInfo: function () { return tierInfo(); },
    stageList: function () { return stageList().map(function (st) { return { name: st.name, rounds: st.rounds.length }; }); }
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
