/* ==========================================================================
   arcade/unit3-expr/js/engine.js — 「수식 레시피 · 컨베이어 공방」 엔진
   중1 수학 3단원 · 문자와 식
   · pick  : 벨트 위 후보 중 정답을 골라 오븐(보스)에 넣는다
   · merge : 조리대의 항을 끌어다 붙여 동류항을 합친다
   · scale : 양팔저울의 양변에 같은 연산 탄환을 쏜다
   ========================================================================== */
(function () {
  'use strict';

  var D = window.ARC3, A = window.Art3, SFX = window.SFX3;
  var KEY = window.ArcadeSave.key(D.unit, D.gameId);
  var VER = 1;

  /* ------------------------------------------------------------------ DOM */
  function $(id) { return document.getElementById(id); }
  var el = {};
  ['cv-title', 'btn-start', 'btn-continue', 'btn-timeattack', 'btn-endless', 'title-best', 'btn-reset',
    'btn-sound', 'btn-how', 'btn-intro-back', 'intro-step', 'intro-dots', 'intro-badge', 'intro-name',
    'intro-concept', 'intro-text', 'intro-tip', 'intro-rounds', 'btn-intro-go', 'cv', 'wrap', 'cabinet',
    'prompt', 'timerbar', 'timerfill', 'hud-badge', 'hud-name', 'hud-dots', 'hud-time', 'hud-hearts',
    'hud-score', 'hud-fever', 'feed', 'order', 'o-tag', 'o-ask2', 'o-ex', 'o-aim',
    'side-guide-stage', 'side-guide', 'side-progress', 'side-run', 'side-facil',
    'clear-badge', 'clear-title', 'clear-conc', 'clear-rows', 'btn-clear-next', 'btn-clear-report',
    'btn-clear-home', 'combo-pop', 'toast', 'help', 'btn-help-close', 'btn-home', 'help-formula',
    'pause', 'pause-meta', 'btn-pause-resume', 'btn-pause-help', 'btn-pause-restart', 'btn-pause-quit', 'btn-pause-sound',
    'report-mount', 'report-cert', 'report-best', 'record-ribbon', 'btn-report-again', 'btn-report-stage',
    'btn-report-home'].forEach(function (k) { el[k.replace(/-/g, '_')] = $(k); });

  var ctx = el.cv.getContext('2d');
  var tctx = el.cv_title ? el.cv_title.getContext('2d') : null;

  /* ---------------------------------------------------------------- 저장 */
  var save = { version: VER, stage: 0, cleared: false, best: {}, timeattack: {}, endless: {}, misses: {}, updatedAt: '' };
  function loadSave() {
    var raw = window.ArcadeSave.read(KEY, null);
    if (raw && typeof raw === 'object') {
      save = {
        version: VER,
        stage: Math.max(0, Math.min(D.stages.length - 1, parseInt(raw.stage, 10) || 0)),
        cleared: !!raw.cleared,
        best: raw.best || {},
        timeattack: raw.timeattack || {},
        endless: raw.endless || {},
        misses: raw.misses || {},
        updatedAt: raw.updatedAt || ''
      };
    }
  }
  function writeSave() {
    save.version = VER;
    save.updatedAt = window.ArcadeSave.nowIso();
    window.ArcadeSave.write(KEY, save);
  }

  /* ------------------------------------------------------------------ util */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a) {
    var b = a.slice();
    for (var i = b.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = b[i]; b[i] = b[j]; b[j] = t; }
    return b;
  }
  function codeInfo(c) { return D.codes[c] || { label: c || '오답', note: '' }; }

  /* ----------------------------------------------------------------- state */
  var screen = 'title';
  var mode = 'campaign';
  var S = null;       /* 현재 판 */
  var R = null;       /* 현재 라운드 */
  var run = null;     /* 세션 기록 */
  var lastTs = 0, rafId = 0;

  var view = { w: 360, h: 640, dpr: 1, tall: true };
  /* 검수용 — ?qa=freeze 로 벨트와 라운드 타이머를 멈춘다 (학생 화면에서는 영향 없음) */
  var QA_FREEZE = /[?&]qa=freeze/.test(location.search);
  var QA_SLOW = /[?&]qa=slow/.test(location.search);
  var QA_AUTO = /[?&]qaAuto=1/.test(location.search);
  var QA_STAGE = (function () {
    var m = /[?&]stage=(\d+)/.exec(location.search);
    return m ? Math.max(0, Math.min(D.stages.length - 1, parseInt(m[1], 10) - 1)) : 2;
  })();

  /* --------------------------------------------------------------- 화면 전환 */
  function show(name) {
    screen = name;
    var list = document.querySelectorAll('.screen');
    for (var i = 0; i < list.length; i++) list[i].classList.toggle('on', list[i].getAttribute('data-screen') === name);
    document.body.classList.toggle('playing', name === 'play');
    if (name !== 'play') {
      document.body.classList.remove('fever');
      /* 화면을 옮기면 남은 연출(토스트·콤보·피드백·일시정지)을 지운다 — 다음 화면에 잔상이 남지 않게 */
      if (el.toast) { clearTimeout(toast._t); el.toast.classList.remove('show'); el.toast.textContent = ''; }
      if (el.combo_pop) { el.combo_pop.className = 'combo-pop'; el.combo_pop.textContent = ''; }
      clearTimeout(fbTimer);
      if (el.feed) { el.feed.className = 'feed'; el.feed.innerHTML = ''; }
      if (el.pause) el.pause.classList.remove('on');
      if (el.help) el.help.classList.remove('on');
      if (el.hud_fever) el.hud_fever.classList.remove('on');
      paused = false; helpPaused = false;
    }
    if (name === 'play') { layout(); }
    try {
      if (SFX.bgm) {
        if (name === 'title') SFX.bgm('title');
        else if (name === 'play') SFX.bgm(S && S.boss ? 'boss' : 'main');
        else if (name === 'intro') SFX.bgm('main');
        else SFX.bgm('result');
      }
    } catch (e) {}

  }

  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.toast.classList.remove('show'); }, 2200);
  }
  function comboPop(txt, cls) {
    el.combo_pop.textContent = txt;
    el.combo_pop.className = 'combo-pop' + (cls ? ' ' + cls : '');
    void el.combo_pop.offsetWidth;
    el.combo_pop.classList.add('show');
  }

  /* ---------------------------------------------------------------- 일시정지
     교실에서 잠깐 멈추고 싶을 때 — ✕ · Esc · 앱 전환으로 연다.
     멈추는 동안 라운드 제한 시간·타임어택 카운트다운·벨트가 모두 멈춘다. */
  var paused = false, helpPaused = false;
  function pauseText() {
    if (!el.pause_meta) return;
    var st = D.stages[S && S.stageIdx >= 0 ? S.stageIdx : 0];
    var bits = [];
    if (S && mode === 'campaign') bits.push((st.badge || '') + ' ' + st.name);
    else bits.push(mode === 'timeattack' ? '60초 타임어택' : '무한 웨이브');
    if (S && S.rounds.length) bits.push(mode === 'campaign'
      ? ('주문 ' + Math.min(S.roundIdx + 1, S.rounds.length) + ' / ' + S.rounds.length)
      : ('주문 ' + Math.min(S.roundIdx + 1, S.rounds.length) + '번째'));
    if (S) bits.push('점수 ' + S.score);
    if (S && mode === 'timeattack') bits.push('남은 시간 ' + Math.ceil(S.timeLeft) + '초');
    else if (S && mode === 'endless') bits.push('하트 ' + Math.max(0, S.hp));
    el.pause_meta.textContent = bits.join(' · ');
  }
  function setPaused(on) {
    if (on) {
      if (!S || !R || screen !== 'play' || !el.pause) return;
      pauseText();
      syncPauseSound();
      el.pause.classList.add('on');
      paused = true;
      R.sel = null; R.drag = null;
      SFX.play('click');
      if (SFX.bgm) SFX.bgm('pause');
    } else {
      if (!paused) return;
      paused = false;
      if (el.pause) el.pause.classList.remove('on');
      lastTs = 0; /* 멈춘 동안 흐른 실제 시각이 dt로 넘어오지 않게 */
      if (SFX.bgm) SFX.bgm('resume');
    }
  }
  function syncPauseSound() {
    if (!el.btn_pause_sound) return;
    var on = SFX.enabled();
    el.btn_pause_sound.textContent = on ? '🔊 켜짐' : '🔇 꺼짐';
    el.btn_pause_sound.classList.toggle('ghost', !on);
  }
  function toggleSound() {
    var on = SFX.toggle();
    if (el.btn_sound) el.btn_sound.textContent = on ? '🔊' : '🔇';
    return on;
  }
  function helpStageIdx() {
    if (S && S.stageIdx >= 0) return S.stageIdx;
    return Math.min(Math.max(0, save.stage || 0), D.stages.length - 1);
  }
  function fillHelp() {
    if (!el.help_formula) return;
    var st = D.stages[helpStageIdx()];
    el.help_formula.innerHTML =
      '<span class="hf-k">' + esc('지금 스테이지 · ' + (st.badge || '') + ' ' + st.short) + '</span>' +
      '<b>' + esc(st.concept) + '</b><br>' + st.tip;
  }
  function openHelp() {
    fillHelp();
    if (screen === 'play' && S && R && !paused) { helpPaused = true; setPaused(true); }
    el.help.classList.add('on');
    SFX.play('click');
  }
  function closeHelp() {
    el.help.classList.remove('on');
    if (helpPaused) { helpPaused = false; setPaused(false); }
  }
  function restartStage() {
    setPaused(false);
    el.help.classList.remove('on');
    helpPaused = false;
    if (!S) { show('title'); paintTitleBest(); return; }
    SFX.play('click');
    if (mode === 'campaign' && run && run.mode === 'campaign') {
      /* 다시 시작한 판만 새로 센다 — 버린 판의 라운드 수는 리포트 분모에서 뺀다 */
      var ss = run && run.stageStats ? run.stageStats['s' + S.stageIdx] : null;
      if (ss) {
        run.firstTry = Math.max(0, run.firstTry - ss.firstTry);
        run.total = Math.max(0, run.total - ss.total);
        /* 서빙 수도 같이 빼야 한다 — 버린 판의 서빙이 남으면 리포트의 '서빙 5 / 정답 2/2'처럼 어긋난다 */
        run.correct = Math.max(0, run.correct - (ss.correct || 0));
        delete run.stageStats['s' + S.stageIdx];
      }
      startStage(S.stageIdx);
    } else newRun(mode, 0);
  }

  /* ---------------------------------------------------------------- 레이아웃 */
  function layout() {
    var maxW = Math.max(280, document.documentElement.clientWidth - 12);
    var cw = Math.min(el.cabinet.clientWidth || 360, maxW);
    var ch = Math.max(240, (el.cabinet.clientHeight || 520) - 6);
    var vw = window.innerWidth;
    var asp;
    if (vw >= 1024) asp = clamp(cw / ch, 1.28, 1.72);
    else if (vw >= 768) asp = (cw / ch > 1.15) ? 1.42 : 0.78;
    else asp = 0.5625;
    var w = cw, h = w / asp;
    if (h > ch) { h = ch; w = h * asp; }
    w = Math.round(w); h = Math.round(h);
    el.wrap.style.width = w + 'px';
    el.wrap.style.height = h + 'px';

    var dpr = Math.min(2, window.devicePixelRatio || 1);
    el.cv.width = Math.round(w * dpr);
    el.cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view.w = w; view.h = h; view.dpr = dpr;
    view.tall = asp < 0.95;
    /* 배경 매핑을 먼저 확정 — geom()이 그리기 전에도 정확한 좌표를 얻도록 */
    A.tallMode = view.tall;
    A.map = A.mapFor(w, h, view.tall);

    if (tctx && el.cv_title) sizeTitle();
    if (R) layoutRound();
  }

  function sizeTitle() {
    var box = el.cv_title.parentNode.getBoundingClientRect();
    var w = Math.round(box.width || 320), h = Math.round(box.height || 320);
    if (!w || !h) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    el.cv_title.width = Math.round(w * dpr);
    el.cv_title.height = Math.round(h * dpr);
    tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    el.cv_title._w = w; el.cv_title._h = h;
  }

  /* ------------------------------------------------------------- 좌표 계산 */
  function geom() {
    var W = view.w, H = view.h, an = A.anchor();
    var counter = A.iu(0.5, an.counter);
    var belt = A.iu(0.5, an.belt);
    var oven = A.iu(an.oven[0], an.oven[1]);
    var chef = A.iu(an.chef[0], an.chef[1]);
    var g = {
      W: W, H: H, an: an,
      cx: W / 2,
      benchY: counter.y - H * 0.012,
      beltY: belt.y,
      oven: oven,
      chef: chef,
      chipH: clamp(H * (view.tall ? 0.070 : 0.088), 36, 74),
      tokenH: clamp(H * (view.tall ? 0.082 : 0.094), 40, 76)
    };
    g.chipH = Math.min(g.chipH, W * 0.20);
    g.tokenH = Math.min(g.tokenH, W * 0.21);
    return g;
  }

  /* =====================================================================
     세션 · 라운드
     ===================================================================== */

  function stageStat() {
    var idx = S ? S.stageIdx : -1;
    var key = idx >= 0 ? 's' + idx : 'all';
    if (!run.stageStats[key]) {
      var st = idx >= 0 ? D.stages[idx] : null;
      run.stageStats[key] = {
        badge: st ? st.badge : '', name: st ? st.short : '연습',
        firstTry: 0, total: 0, correct: 0, order: idx >= 0 ? idx : 99
      };
    }
    return run.stageStats[key];
  }

  function poolFor(stageIdx) {
    var st = D.stages[stageIdx];
    return st.rounds;
  }

  function newRun(m, stageIdx) {
    mode = m;
    run = {
      mode: m, startAt: Date.now(), elapsedMs: 0,
      stages: [], stageStats: {}, misses: {}, savedMisses: {}, attempts: 0, correct: 0, firstTry: 0, total: 0,
      cleared: false, lastCorrect: ''
    };
    if (m === 'campaign') {
      startStage(stageIdx || 0);
    } else {
      var all = [];
      D.stages.forEach(function (st) { all = all.concat(st.rounds); });
      S = {
        mode: m, stageIdx: -1,
        rounds: shuffle(all), roundIdx: -1,
        hp: 3, maxHp: 3, speed: 1, t: 0,
        score: 0, combo: 0, maxCombo: 0, fever: 0,
        parts: [], texts: [], rings: [], shake: 0, flash: 0,
        timeLeft: m === 'timeattack' ? 60 : 0,
        boss: null, ovenHot: 0
      };
      S.roundIdx = 0;
      show('play');
      layout();
      startRound(0);
      syncHud();
      SFX.play('start');
    }
  }

  function startStage(idx) {
    var st = D.stages[idx];
    S = {
      mode: 'campaign', stageIdx: idx,
      rounds: st.rounds, roundIdx: 0,
      hp: 5, maxHp: 5, speed: 1, t: 0,
      score: (run && run.carry) ? run.carry : 0, combo: 0, maxCombo: 0, fever: 0,
      parts: [], texts: [], rings: [], shake: 0, flash: 0,
      timeLeft: 0,
      boss: st.boss ? { hp: st.rounds.length, max: st.rounds.length, hit: 0, dead: 0 } : null,
      ovenHot: 0,
      roundLimit: 0
    };
    show('play');
    layout();
    startRound(0);
    syncHud();
    if (st.boss) { SFX.play('bossSpawn'); if (SFX.bgm) SFX.bgm('boss'); }
    else SFX.play('start');
  }

  function startRound(idx) {
    S.roundIdx = idx;
    var rd = S.rounds[idx];
    R = {
      d: rd, t: 0, done: false, served: false, mistakes: 0, tries: 0,
      belt: [], tokens: [], chips: [], bullets: [],
      cur: null, step: 0,
      flyT: 0, drag: null, sel: null, flashT: 0
    };
    S.roundLimit = 0;
    if (mode === 'campaign') S.roundLimit = rd.k === 'scale' ? 30 + rd.steps.length * 8 : (rd.wide ? 34 : 26);
    if (QA_FREEZE) S.roundLimit = 0;

    if (rd.k === 'pick') setupPick();
    else if (rd.k === 'merge') setupMerge();
    else setupScale();

    /* 지난 라운드의 피드백·콤보·토스트가 새 라운드로 넘어오지 않게 여기서 지운다 */
    clearTimeout(fbTimer);
    if (el.feed) { el.feed.className = 'feed'; el.feed.innerHTML = ''; }
    if (el.toast) { clearTimeout(toast._t); el.toast.classList.remove('show'); }
    if (el.combo_pop) { el.combo_pop.className = 'combo-pop'; }
    tickLast = -1;

    layoutRound();
    syncOrder();
    syncHud();
    /* 타이머바·시간 표시가 붙었다 빠지면 캐비닛 높이가 달라진다 — 캔버스 크기를 한 번 더 맞춘다 */
    layout();
    document.body.classList.remove('fever');
    if (S.fever > 0) document.body.classList.add('fever');
  }

  /* ------------------------------------------------------------------ pick */
  function setupPick() {
    var rd = R.d;
    var opts = shuffle(rd.opts);
    R.belt = opts.map(function (o, i) {
      return {
        id: 'b' + i, label: o.t, ok: !!o.ok, code: o.c || rd.code,
        off: 0, lane: 0, x: 0, y: 0, w: 80, h: 44, size: 22,
        cool: 0, alpha: 1, state: 'belt', pop: 0, hit: 0
      };
    });
  }

  /* ----------------------------------------------------------------- merge */
  function setupMerge() {
    var rd = R.d;
    R.tokens = rd.terms.map(function (t, i) {
      return { id: 'm' + i, label: t, x: 0, y: 0, hx: 0, hy: 0, w: 80, h: 46, size: 22, state: 'bench', pop: 0, shake: 0, alpha: 1 };
    });
    R.pairs = rd.pairs.map(function (p) { return { a: p[0], b: p[1], r: p[2], used: false }; });
  }

  /* ----------------------------------------------------------------- scale */
  function setupScale() {
    var rd = R.d;
    R.cur = { l: rd.l, r: rd.r };
    R.step = 0;
    R.chips = shuffle(rd.chips).map(function (c, i) {
      return { id: 'c' + i, label: c, ok: false, off: 0, lane: 0, x: 0, y: 0, w: 80, h: 44, size: 20, cool: 0, alpha: 1, state: 'belt', hit: 0 };
    });
    markChips();
  }
  function markChips() {
    if (!R || R.d.k !== 'scale') return;
    var need = R.d.steps[R.step] ? R.d.steps[R.step].op : null;
    R.chips.forEach(function (c) { c.ok = (c.label === need); });
  }

  /* ------------------------------------------------------------- 배치/크기 */
  function layoutRound() {
    if (!R) return;
    var G = geom();
    var i;

    if (R.d.k === 'pick' || R.d.k === 'scale') {
      var items = R.belt.concat(R.chips);
      if (!items.length) return;
      /* 라벨 폭을 재서 한 줄에 다 들어가는지 확인 */
      var base = G.chipH * 0.62;
      var maxW = 0;
      items.forEach(function (it) {
        var m = A.measure(ctx, it.label, base);
        maxW = Math.max(maxW, m.w);
        it.size = base;
      });
      var need = (maxW + 26) * items.length;
      var lanes = need > G.W * 0.96 ? 2 : 1;
      var per = Math.ceil(items.length / lanes);
      var laneGap = lanes === 2 ? G.chipH * 0.52 : 0;
      items.forEach(function (it, ix) {
        it.lane = Math.floor(ix / per);
        var k = ix % per;
        var cnt = Math.min(per, items.length - it.lane * per);
        /* 칩 폭은 그 줄의 칸 너비보다 좁게 — 이웃 칩과 겹치지 않게 */
        var slotW = (G.W - (cnt + 1) * 9) / cnt;
        it.w = Math.min(G.W * (lanes === 2 ? 0.46 : 0.94), maxW + (G.tall ? 26 : 34), slotW);
        it.h = G.chipH;
        it.size = Math.min(base, it.h * (A.fracOf(it.label) ? 0.60 : 0.52));
        /* 오프셋은 비율로 유지 — 처음 한 번만 자리를 잡는다 */
        /* 두 줄 배치에서 줄마다 어긋나게 두면 어떤 순간에도 절반이 화면 밖으로 잘린다.
           두 줄을 같은 자리에 놓아, 한 순간에 네 보기가 모두 온전히 보이게 한다. */
        var slot = (k + 0.5) / cnt;
        if (!it.init) { it.off = slot % 1; it.init = true; }
        it.x = it.off * G.W + it.w * 0.5;
        it.y = G.beltY + (lanes === 2 && it.lane ? laneGap : (lanes === 2 ? -laneGap : 0));
      });
      G.laneGap = laneGap;
      G.lanes = lanes;
      R.G = G;
    }

    if (R.d.k === 'merge') {
      /* 합체 트레이는 벨트 위에 — 공방의 유일한 작업면 */
      G.benchY = G.beltY - G.H * 0.006;
      var n = R.tokens.length;
      var rows = n <= 3 || !G.tall ? 1 : (n <= 6 ? 2 : 3);
      if (G.tall && n > 4) rows = 2;
      if (!G.tall && n > 5) rows = 2;
      var perRow = Math.ceil(n / rows);
      var maxW2 = 0;
      R.tokens.forEach(function (tk) {
        var m = A.measure(ctx, tk.label, G.tokenH * 0.56);
        maxW2 = Math.max(maxW2, m.w);
      });
      var tw = Math.min(G.W * (perRow >= 4 ? 0.235 : 0.30), maxW2 + 30);
      tw = Math.min(tw, (G.W - (perRow + 1) * 10) / perRow);
      R.tokens.forEach(function (tk, ix) {
        var row = Math.floor(ix / perRow);
        var k = ix % perRow;
        var cnt = Math.min(perRow, n - row * perRow);
        var span = Math.min(G.W - tw - 14, cnt * (tw + 12));
        var step = cnt > 1 ? span / (cnt - 1) : 0;
        var x0 = G.cx - (cnt > 1 ? span / 2 : 0);
        tk.w = tw; tk.h = G.tokenH;
        tk.size = Math.min(G.tokenH * 0.56, tk.h * 0.52);
        tk.hx = x0 + step * k;
        tk.hy = G.benchY - (rows - 1) * G.tokenH * 0.62 + row * G.tokenH * 1.26;
        if (tk.state === 'bench') { tk.x = tk.hx; tk.y = tk.hy; }
      });
      R.G = G;
    }

    if (R.d.k === 'scale') {
      var scW = Math.min(G.W * (view.tall ? 0.62 : 0.72), G.H * (view.tall ? 0.46 : 0.52));
      R.scale = {
        x: G.cx + G.W * (view.tall ? 0.005 : 0.01),
        y: G.benchY + G.H * 0.03 - scW * 0.30,
        w: scW,
        tilt: 0, tiltV: 0, flash: 0
      };
      R.G = G;
    }
  }

  /* --------------------------------------------------------------- 주문 카드 */
  function syncOrder() {
    if (!R) return;
    var rd = R.d;
    var st = D.stages[S.stageIdx >= 0 ? S.stageIdx : 0];
    el.o_tag.textContent = R.done ? '서빙 완료'
      : (mode === 'campaign' ? ('주문 ' + (st.badge || ''))
        : (mode === 'timeattack' ? '⏱ 타임어택' : '∞ 무한'));
    el.o_ask2.textContent = rd.ask || '';
    el.o_ex.textContent = rd.ex || '';
    el.o_ex.className = 'o-ex' + (rd.wide ? ' small' : '');
    el.o_aim.classList.toggle('on', !!R.done);
    if (R.done) el.o_aim.innerHTML = '<i>→</i><b>' + esc(rd.out) + '</b>';
    var hint = rd.k === 'pick'
      ? (rd.out && rd.out.indexOf('=') > 0 ? '벨트에서 알맞은 식을 골라 오븐에 넣어요' : '벨트에서 알맞은 답을 골라 오븐에 넣어요')
      : (rd.k === 'merge' ? '같은 항끼리 끌어다 붙여요 · 탭 두 번도 돼요' : '양변에 같은 연산 칩을 쏴서 x를 남겨요');
    el.prompt.textContent = hint;
  }

  /* =====================================================================
     입력
     ===================================================================== */
  function canvasPoint(e) {
    var r = el.cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (view.w / r.width), y: (e.clientY - r.top) * (view.h / r.height) };
  }

  function hit(px, py) {
    if (!R) return null;
    var list = [];
    if (R.d.k === 'merge') list = R.tokens.filter(function (t) { return t.state === 'bench'; });
    else list = R.belt.concat(R.chips).filter(function (c) { return c.state === 'belt'; });
    for (var i = list.length - 1; i >= 0; i--) {
      var t = list[i];
      if (Math.abs(px - t.x) <= t.w / 2 + 4 && Math.abs(py - t.y) <= t.h / 2 + 4) return t;
    }
    return null;
  }

  function onDown(e) {
    if (screen !== 'play' || !R || R.done || paused) return;
    SFX.unlock();
    var p = canvasPoint(e);
    var t = hit(p.x, p.y);
    if (!t) { R.sel = null; return; }
    if (R.d.k === 'merge') {
      R.drag = { t: t, x: p.x, y: p.y, moved: 0, ox: t.x, oy: t.y };
      t.state = 'drag';
    } else {
      act(t);
    }
    e.preventDefault();
  }

  function onMove(e) {
    if (!R || !R.drag) return;
    var p = canvasPoint(e);
    var d = R.drag;
    d.moved = Math.max(d.moved, Math.abs(p.x - d.x) + Math.abs(p.y - d.y));
    d.t.x = p.x; d.t.y = p.y;
    e.preventDefault();
  }

  function onUp(e) {
    if (!R || !R.drag) return;
    var d = R.drag;
    R.drag = null;
    var t = d.t;
    /* 놓은 자리에 다른 항이 있는가 */
    var other = null;
    for (var i = 0; i < R.tokens.length; i++) {
      var o = R.tokens[i];
      if (o === t || o.state !== 'bench') continue;
      var dx = Math.abs(o.x - t.x), dy = Math.abs(o.y - t.y);
      if (dx < (o.w + t.w) * 0.36 && dy < (o.h + t.h) * 0.46) { other = o; break; }
    }
    if (other) { tryMerge(t, other); e.preventDefault(); return; }
    t.state = 'bench'; t.x = t.hx; t.y = t.hy;
    if (d.moved <= 10) {
      /* 탭 두 번 폴백 */
      if (R.sel && R.sel !== t) { tryMerge(R.sel, t); R.sel = null; }
      else { R.sel = (R.sel === t ? null : t); if (R.sel) SFX.play('grab'); }
    } else {
      R.sel = null;
    }
    e.preventDefault();
  }

  function onTapSelect(e) {
    /* merge: 탭 두 번으로 합치기 (폴백) */
    if (!R || R.d.k !== 'merge' || R.drag) return;
    var p = canvasPoint(e);
    var t = hit(p.x, p.y);
    if (!t) { R.sel = null; return; }
    if (R.sel && R.sel !== t) {
      tryMerge(R.sel, t);
      R.sel = null;
    } else {
      R.sel = (R.sel === t ? null : t);
      if (R.sel) SFX.play('grab');
    }
  }

  /* ------------------------------------------------------------- 키보드 */
  function keyAct(n) {
    if (!R || R.done || paused) return;
    if (R.d.k === 'merge') {
      var tk = R.tokens.filter(function (t) { return t.state === 'bench'; })[n];
      if (!tk) return;
      if (R.sel && R.sel !== tk) { tryMerge(R.sel, tk); R.sel = null; }
      else { R.sel = tk; SFX.play('grab'); }
    } else {
      var list = R.d.k === 'pick' ? R.belt.slice().sort(function (a, b) { return a.x - b.x; })
        : R.chips.slice().sort(function (a, b) { return a.x - b.x; });
      var it = list[n];
      if (it && it.state === 'belt') act(it);
    }
  }

  /* =====================================================================
     판정
     ===================================================================== */

  /* --- pick/scale 칩 누르기 --- */
  function act(it) {
    if (R.d.k === 'pick') {
      if (it.cool > 0) return;
      R.tries++;
      run.attempts++;
      if (it.ok) {
        it.state = 'fly';
        it.flyT = 0;
        it.sx = it.x; it.sy = it.y;
        SFX.play('grab');
        /* 콤보는 '한 주문을 정확히 서빙했을 때' 오른다 — serve()에서 센다 */
      } else {
        it.cool = 1.6;
        badHit(it.code, it.label);
      }
    } else if (R.d.k === 'scale') {
      if (it.cool > 0) return;
      if (it.ok) {
        run.attempts++;
        it.sx = it.x; it.sy = it.y;
        R.bullets.push({ chip: it, t: 0 });
        it.cool = 0.5;
        SFX.play('bullet');
      } else {
        run.attempts++;
        it.cool = 1.4;
        var need = R.d.steps[R.step].op;
        badHit(scaleCode(it.label, need), it.label, need);
      }
    }
  }

  function scaleCode(chip, need) {
    function info(s) {
      s = String(s);
      var sym = s.charAt(0);
      var rest = s.slice(1);
      var neg = /[−-]/.test(rest);
      var num = (rest.match(/\d+/) || [null])[0];
      var hasX = /x/.test(rest);
      return { sym: sym, neg: neg, num: num, hasX: hasX };
    }
    var a = info(chip), b = info(need);
    if (a.hasX || b.hasX) {
      /* 문자항에 +x 대신 −x 를 쓴 경우는 '이항할 때 부호를 바꾸지 않음'으로 읽는다
         (예: 4x+1=x+10 에서 −x 대신 +x) */
      var addsub = /[+−\-]/.test(a.sym) && /[+−\-]/.test(b.sym);
      if (a.hasX && b.hasX && addsub && a.sym !== b.sym) return 'sign-flip';
      return 'wrong-op';
    }
    if (a.num && b.num && a.num === b.num && a.neg !== b.neg) return 'sign-flip';
    if (a.num && b.num && a.num === b.num) return 'wrong-inverse';
    if (a.sym === b.sym) return 'wrong-inverse';
    return 'wrong-op';
  }

  /* --- merge 시도 --- */
  function tryMerge(a, b) {
    if (!a || !b || a === b) return;
    if (run) run.attempts++;
    var pair = null;
    for (var i = 0; i < R.pairs.length; i++) {
      var p = R.pairs[i];
      if (p.used) continue;
      if ((p.a === a.label && p.b === b.label) || (p.a === b.label && p.b === a.label)) { pair = p; break; }
    }
    R.tries++;
    if (pair) {
      pair.used = true;
      doMerge(a, b, pair);
    } else {
      badHit(mergeCode(a.label, b.label), a.label + ' + ' + b.label);
      [a, b].forEach(function (t) {
        t.state = 'bench'; t.x = t.hx; t.y = t.hy; t.shake = 1;
      });
      R.sel = null;
      SFX.play('wrong');
    }
  }

  function mergeCode(la, lb) {
    if (/²/.test(la) || /²/.test(lb)) return 'pow-confuse';
    var num = function (s) { return /^−?\d+$/.test(s); };
    var letr = function (s) { return /[a-z]/.test(s) && !/[()]/.test(s); };
    if ((num(la) && letr(lb)) || (num(lb) && letr(la))) return 'diff-term';
    if (/[()]/.test(la) || /[()]/.test(lb)) return 'dist-miss';
    var L1 = String(la).replace(/[^a-z]/gi, ''), L2 = String(lb).replace(/[^a-z]/gi, '');
    if (L1 && L1 === L2) return 'no-pair';
    if (num(la) && num(lb)) return 'no-pair';
    return 'diff-term';
  }

  function doMerge(a, b, pair) {
    var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    a.state = 'gone'; b.state = 'gone';
    a.goneT = 0; b.goneT = 0;
    ringFx(mx, my, 8, 46, 'rgba(255,214,120,0.9)');
    burst(mx, my, 10, ['#ffd166', '#ffe9a8', '#8fd8c9'], 1.0);
    SFX.play('snap');
    addText(mx, my - 18, '+' + 50, '#c48d00', 14);
    bonus(50);
    syncHud();

    var outs = Array.isArray(pair.r) ? pair.r : [pair.r];
    var idx = 0;
    outs.forEach(function (lab) {
      if (lab === '0') {
        addText(mx + (idx - (outs.length - 1) / 2) * 40, my, '사라짐!', '#7d8da6', 15);
        idx++;
        return;
      }
      var ref = R.tokens.filter(function (q) { return q.state !== 'gone'; })[0];
      var t = {
        id: 'n' + (R.uid = (R.uid || 0) + 1), label: lab,
        x: mx, y: my, px: mx, py: my, hx: mx, hy: my,
        w: ref ? ref.w : 100, h: ref ? ref.h : 74, size: ref ? ref.size : 36,
        state: 'pop', pop: 0, shake: 0, alpha: 0
      };
      R.tokens.push(t);
      idx++;
    });
    R.sel = null;
    relayoutBenchOnly();
    checkMergeDone();
  }

  function relayoutBenchOnly() {
    if (!R || !R.G) return;
    var G = R.G;
    var live = R.tokens.filter(function (t) { return t.state !== 'gone'; });
    var n = live.length;
    if (!n) return;
    var rows = (G.tall && n > 4) ? 2 : (!G.tall && n > 5 ? 2 : 1);
    var perRow = Math.ceil(n / rows);
    var tw = live.reduce(function (m, t) { return Math.max(m, t.w); }, 0);
    live.forEach(function (tk, ix) {
      var row = Math.floor(ix / perRow);
      var k = ix % perRow;
      var cnt = Math.min(perRow, n - row * perRow);
      var span = Math.min(G.W - tw - 14, cnt * (tw + 12));
      var step = cnt > 1 ? span / (cnt - 1) : 0;
      var x0 = G.cx - (cnt > 1 ? span / 2 : 0);
      tk.hx = x0 + step * k;
      tk.hy = G.benchY - (rows - 1) * G.tokenH * 0.62 + row * G.tokenH * 1.26;
      if (tk.state === 'bench') { tk.x = tk.hx; tk.y = tk.hy; }
    });
  }

  function checkMergeDone() {
    var left = R.pairs.filter(function (p) { return !p.used; }).length;
    if (left === 0) {
      later(260, function () { if (R && !R.done) serve('merge'); });
    }
  }

  /* ------------------------------------------------------------- 점수 · 콤보 */
  function bonus(base) {
    var mult = 1 + Math.min(10, S.combo) * 0.1;
    var gain = Math.round(base * mult * (S.fever > 0 ? 2 : 1));
    S.score += gain;
    return gain;
  }

  function goodHit(silent) {
    S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
    if (S.combo >= 3 && S.fever <= 0) {
      S.fever = 5.5;
      document.body.classList.add('fever');
      if (el.hud_fever) el.hud_fever.classList.add('on');
      SFX.play('fever');
      comboPop('FEVER ×2', 'fever');
    }
    if (S.combo > 1) { comboPop(S.combo + ' 연속!'); SFX.play('combo', { n: Math.min(9, S.combo) }); }
    if (!silent) SFX.play('correct');
  }

  function badHit(code, detail, need) {
    var ci = codeInfo(code);
    S.combo = 0;
    if (S.fever > 0) { S.fever = 0; document.body.classList.remove('fever'); }
    run.misses[code] = (run.misses[code] || 0) + 1;
    R.mistakes++;
    S.shake = 1;
    S.flash = 0.5; S.flashColor = 'rgba(255,120,140,0.22)';
    SFX.play('wrong');
    var note = ci.note;
    if (need) note = '지금 필요한 칩은 ' + need + ' 예요. ' + ci.note;
    fbCard(false, ci.label, note);
    hurt();
  }

  function hurt() {
    /* 하트는 캠페인·무한 모드의 판정 — 60초 타임어택은 타이머로만 끝난다(아케이드 공통 규약) */
    if (S.mode === 'timeattack') { syncHud(); SFX.play('hurt'); return; }
    S.hp--;
    syncHud();
    SFX.play('hurt');
    if (S.hp <= 0) {
      if (S.mode === 'campaign') {
        S.hp = 3;
        syncHud();
        toast('긴급 수리! 하트를 3개 채웠어요');
      } else {
        endRun();
      }
    }
  }

  /* ------------------------------------------------------------- 서빙 */
  function serve(kind) {
    if (!R || R.done) return;
    R.done = true;
    run.correct++;
    run.total++;
    if (R.mistakes === 0) run.firstTry++;
    var st = stageStat();
    st.total++;
    st.correct++;
    if (R.mistakes === 0) st.firstTry++;
    /* 정확히 서빙한 주문마다 콤보 — pick·merge·scale 어느 라운드든 같다 */
    goodHit(true);

    var g = geom();
    var target = S.boss ? A.iu(A.anchor().boss[0], A.anchor().boss[1]) : g.oven;
    S.ovenHot = 1;
    burst(target.x, target.y, 16, ['#ffd166', '#fff3c4', '#8fd8c9', '#ff9f43'], 1.3);
    ringFx(target.x, target.y, 10, 70, 'rgba(255,214,120,0.9)');
    addText(target.x, target.y - 40, '+' + bonus(120), '#c48d00', 22);
    SFX.play('serve');

    if (S.boss && !S.boss.dead) {
      S.boss.hp = Math.max(0, S.boss.hp - 1);
      S.boss.hit = 1;
      SFX.play('bossHit');
      if (S.boss.hp === 0) {
        S.boss.dead = 1;
        SFX.play('bossDown');
        comboPop('보스 격파!');
      }
      syncHud();
    }

    syncOrder();
    syncHud();
    fbCard(true, '서빙 완료!', kind === 'merge' ? '같은 항끼리 정확히 합쳤어요.' : (R.d.out ? R.d.out + ' — 정답이에요.' : '정답이에요.'));

    later(900, function () { nextRound(); });
  }

  function nextRound() {
    if (mode === 'campaign') {
      if (S.roundIdx + 1 >= S.rounds.length) { stageClear(); return; }
      startRound(S.roundIdx + 1);
    } else {
      S.roundIdx = (S.roundIdx + 1) % S.rounds.length;
      startRound(S.roundIdx);
    }
  }

  /* ------------------------------------------------------------- 피드백 */
  var fbTimer = 0;
  function fbCard(good, title, note) {
    el.feed.className = 'feed on' + (good ? ' good' : '');
    el.feed.innerHTML = '<b>' + esc(title) + '</b>' + (note ? '<span>' + esc(note) + '</span>' : '');
    clearTimeout(fbTimer);
    fbTimer = setTimeout(function () { el.feed.className = 'feed' + (good ? ' good' : ''); }, good ? 1500 : 2600);
  }

  /* --------------------------------------------------------------- fx */
  function burst(x, y, n, colors, power) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = (60 + Math.random() * 180) * (power || 1);
      S.parts.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
        life: 0, max: 0.5 + Math.random() * 0.5,
        color: colors[Math.floor(Math.random() * colors.length)],
        r: 2 + Math.random() * 4, spin: Math.random() * 6
      });
    }
  }
  function addText(x, y, txt, color, size) {
    S.texts.push({ x: x, y: y, txt: txt, color: color, size: size || 16, life: 0, max: 1.1 });
  }
  function ringFx(x, y, r0, r1, color) {
    S.rings.push({ x: x, y: y, r0: r0, r1: r1, color: color, life: 0, max: 0.5 });
  }

  /* =====================================================================
     업데이트
     ===================================================================== */
  function update(dt) {
    if (!S || screen !== 'play') return;
    S.t += dt;
    if (S.fever > 0) {
      S.fever -= dt;
      if (S.fever <= 0) {
        S.fever = 0;
        document.body.classList.remove('fever');
        if (el.hud_fever) el.hud_fever.classList.remove('on');
      }
    }
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 3);
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 2.2);
    if (S.ovenHot > 0) S.ovenHot = Math.max(0, S.ovenHot - dt * 1.4);
    if (S.boss && S.boss.hit > 0) S.boss.hit = Math.max(0, S.boss.hit - dt * 2);

    /* 타이머 */
    if (mode === 'timeattack') {
      S.timeLeft -= dt;
      if (S.timeLeft <= 5 && S.timeLeft > 0) {
        var t3sec = Math.ceil(S.timeLeft);
        if (t3sec !== S.taBeep) { S.taBeep = t3sec; SFX.play('countdown', { n: 6 - t3sec }); }
      }
      if (S.timeLeft <= 0) { S.timeLeft = 0; endRun(); return; }
    }
    if (mode === 'endless') {
      S.speed = 1 + Math.floor(S.t / 30) * 0.16;
    }

    if (!R) return;
    R.t += dt;

    /* 라운드 제한 시간 */
    if (S.roundLimit > 0 && !R.done && !QA_FREEZE) {
      var left = S.roundLimit - R.t;
      if (left <= 0 && !R.timeout) {
        R.timeout = true;
        timeoutRound();
      }
    }

    var G = R.G || geom();
    var beltSpeed = G.W * 0.20 * (S.speed || 1);
    if (mode !== 'campaign') beltSpeed = G.W * (0.18 + Math.min(0.16, S.t * 0.0022)) * (S.speed || 1);
    /* 긴 보기(문장제)는 벨트를 조금 느리게 — 읽을 시간을 준다 */
    if (R.d.wide) beltSpeed *= 0.72;
    if (QA_FREEZE) beltSpeed = 0;
    else if (QA_SLOW) beltSpeed *= 0.25;

    /* 벨트 이동 */
    if (R.d.k === 'pick' || R.d.k === 'scale') {
      R.belt.concat(R.chips).forEach(function (it) {
        if (it.cool > 0) it.cool = Math.max(0, it.cool - dt);
        if (it.state === 'fly') {
          it.flyT = (it.flyT || 0) + dt;
          var k = Math.min(1, it.flyT / 0.42);
          var tg = S.boss ? A.iu(A.anchor().boss[0], A.anchor().boss[1]) : G.oven;
          it.x = it.sx + (tg.x - it.sx) * k;
          it.y = it.sy + (tg.y - it.sy) * k - Math.sin(k * Math.PI) * G.H * 0.10;
          it.scale = 1 - k * 0.5;
          if (k >= 1 && it.state === 'fly') {
            it.state = 'gone';
            if (R.d.k === 'pick' && !R.done) serve('pick');
          }
          return;
        }
        if (it.state !== 'belt') return;
        it.off -= (beltSpeed * dt) / G.W;
        if (it.off * G.W + it.w * 0.5 < -it.w) it.off += 1;
        it.x = it.off * G.W + it.w * 0.5;
        it.y = G.beltY + (G.lanes === 2 && it.lane ? G.laneGap : (G.lanes === 2 ? -G.laneGap : 0));
        it.alpha = it.cool > 0 ? 0.35 : 1;
      });
    }

    /* 탄환 */
    if (R.bullets.length) {
      var sc = R.scale;
      for (var bi = R.bullets.length - 1; bi >= 0; bi--) {
        var b = R.bullets[bi];
        b.t += dt;
        if (b.t >= 0.24) {
          /* 명중 */
          var chip = b.chip;
          var step = R.d.steps[R.step];
          R.cur = { l: step.l, r: step.r };
          R.step++;
          sc.tilt = (Math.random() > 0.5 ? 1 : -1) * 0.05;
          sc.flash = 1;
          S.shake = Math.max(S.shake, 0.5);
          burst(sc.x, sc.y + sc.w * 0.14, 10, ['#ffd166', '#fff3c4'], 0.9);
          SFX.play('pan');
          markChips();
          R.bullets.splice(bi, 1);
          chip.state = 'gone';
          syncHud();
          if (R.step >= R.d.steps.length) {
            SFX.play('balance');
            later(320, function () { if (R && !R.done) serve('scale'); });
          }
        }
      }
    }

    /* 저울 흔들림 */
    if (R.d.k === 'scale' && R.scale) {
      var s2 = R.scale;
      s2.tilt += (0 - s2.tilt) * Math.min(1, dt * 3.2);
      if (s2.flash > 0) s2.flash = Math.max(0, s2.flash - dt * 1.8);
    }

    /* 항 애니메이션 */
    if (R.d.k === 'merge') {
      R.tokens.forEach(function (t) {
        if (t.shake > 0) t.shake = Math.max(0, t.shake - dt * 3);
        if (t.state === 'bench') {
          t.x += (t.hx - t.x) * Math.min(1, dt * 14);
          t.y += (t.hy - t.y) * Math.min(1, dt * 14);
        }
        if (t.state === 'pop') {
          t.pop += dt * 3.4;
          t.alpha = Math.min(1, t.pop * 1.6);
          var k2 = Math.min(1, t.pop);
          t.x = t.px + (t.hx - t.px) * k2;
          t.y = t.py + (t.hy - t.py) * k2;
          if (k2 >= 1) { t.state = 'bench'; t.alpha = 1; }
        }
        if (t.state === 'gone') {
          t.goneT = (t.goneT || 0) + dt;
          t.alpha = Math.max(0, 1 - t.goneT * 3);
        }
      });
    }

    /* 파티클 */
    for (var i = S.parts.length - 1; i >= 0; i--) {
      var p = S.parts[i];
      p.life += dt;
      p.vy += 620 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.spin += dt * 8;
      if (p.life > p.max) S.parts.splice(i, 1);
    }
    for (var j = S.texts.length - 1; j >= 0; j--) {
      var tx = S.texts[j];
      tx.life += dt; tx.y -= 26 * dt;
      if (tx.life > tx.max) S.texts.splice(j, 1);
    }
    for (var k = S.rings.length - 1; k >= 0; k--) {
      var rg = S.rings[k];
      rg.life += dt;
      if (rg.life > rg.max) S.rings.splice(k, 1);
    }
  }

  /* 라운드 넘김 예약 — 멈춘 동안에는 넘기지 않는다(멈춘 화면 뒤에서 다음 주문이 시작되던 문제).
     재시작으로 라운드 객체가 바뀌면 예약은 버린다. */
  function later(ms, fn) {
    var rid = R;
    function step() {
      if (screen !== 'play' || R !== rid) return;
      if (paused) { setTimeout(step, 120); return; }
      fn();
    }
    return setTimeout(step, ms);
  }

  function timeoutRound() {
    if (!R || R.done) return;
    /* 시간 초과는 실패한 주문 — 연속 콤보도 여기서 끊는다 */
    S.combo = 0;
    if (S.fever > 0) { S.fever = 0; document.body.classList.remove('fever'); }
    run.misses[R.d.code] = (run.misses[R.d.code] || 0) + 1;
    run.total++;
    var st = stageStat();
    if (st) st.total++;
    fbCard(false, '시간 초과', '정답은 ' + R.d.out + ' 이에요.');
    hurt();
    R.done = true;
    syncOrder();
    later(1400, function () { nextRound(); });
  }

  /* =====================================================================
     렌더
     ===================================================================== */
  function render() {
    var W = view.w, H = view.h;
    var G = (R && R.G) ? R.G : geom();
    ctx.save();
    if (S && S.shake > 0) {
      var sh = S.shake * 7;
      ctx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
    }
    A.drawBg(ctx, W, H, view.tall);

    /* 오븐 불빛 */
    var an = A.anchor();
    var ov = A.iu(an.oven[0], an.oven[1]);
    var hot = 0.45 + (S ? S.ovenHot : 0) * 0.9;
    if (!(S && S.boss)) A.ovenGlow(ctx, ov.x, ov.y, Math.min(W, H) * (view.tall ? 0.17 : 0.20), hot, S ? S.t : 0);

    /* 보스 */
    if (S && S.boss && !S.boss.dead) drawBoss();

    /* 셰프 */
    drawChef(G);

    /* 조리대 물체 */
    if (R) {
      if (R.d.k === 'merge') drawBench(G);
      if (R.d.k === 'scale') drawScale(G);
    }

    /* 벨트 칩 */
    if (R && (R.d.k === 'pick' || R.d.k === 'scale')) drawBelt(G);

    /* 탄환 */
    if (R && R.bullets.length) drawBullets();

    /* 파티클 */
    drawFx();

    /* 플래시 */
    if (S && S.flash > 0) {
      ctx.fillStyle = S.flashColor || 'rgba(255,255,255,0.2)';
      ctx.fillRect(-20, -20, W + 40, H + 40);
    }
    /* 피버 테두리 */
    if (S && S.fever > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,197,61,' + (0.35 + 0.25 * Math.sin(S.t * 8)) + ')';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, W - 6, H - 6);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawChef(G) {
    if (!A.spr.chef.ok) return;
    var ch = G.H * (view.tall ? 0.17 : 0.34);
    var cw = ch * A.spr.chef.w / A.spr.chef.h;
    var bob = Math.sin((S ? S.t : 0) * 2.2) * ch * 0.012;
    var px = G.chef.x, py = G.chef.y + ch * 0.10;
    ctx.save();
    A.softShadow(ctx, px, py, cw * 0.30, ch * 0.045, 0.20);
    ctx.drawImage(A.spr.chef.im, px - cw / 2, py - ch + bob, cw, ch);
    ctx.restore();
  }

  function drawBoss() {
    if (!A.spr.boss.ok) return;
    var an = A.anchor();
    var p = A.iu(an.boss[0], an.boss[1]);
    var bh = view.h * (view.tall ? 0.205 : 0.30);
    var bw = bh * A.spr.boss.w / A.spr.boss.h;
    var hit = S.boss.hit;
    var shake = hit * 6;
    var dx = (Math.random() - 0.5) * shake;
    ctx.save();
    A.softShadow(ctx, p.x, p.y + bh * 0.02, bw * 0.34, bh * 0.05, 0.24);
    ctx.drawImage(A.spr.boss.im, p.x - bw / 2 + dx, p.y - bh * 0.92, bw, bh);
    /* HP 바 */
    var wbar = bw * 0.86, hbar = Math.max(6, bh * 0.045);
    var bx = p.x - wbar / 2, by = p.y - bh * 0.98 - hbar * 2.2;
    A.roundRect(ctx, bx, by, wbar, hbar, hbar / 2);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,60,140,0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    var frac = S.boss.max ? S.boss.hp / S.boss.max : 0;
    A.roundRect(ctx, bx + 1.5, by + 1.5, Math.max(0, (wbar - 3) * frac), hbar - 3, (hbar - 3) / 2);
    var g = ctx.createLinearGradient(bx, 0, bx + wbar, 0);
    g.addColorStop(0, '#c86bd8');
    g.addColorStop(1, '#7a4ee0');
    ctx.fillStyle = g;
    ctx.fill();
    /* 남은 접시 표시 */
    ctx.font = A.fontStr(Math.max(10, hbar * 1.5), 900);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(80,40,90,0.75)';
    ctx.fillText('남은 주문 ' + S.boss.hp, p.x, by - hbar * 0.9);
    ctx.restore();
  }

  function drawBelt(G) {
    var items = R.belt.concat(R.chips);
    items.forEach(function (it) {
      if (it.state === 'gone' || it.state === 'fly') {
        if (it.state === 'fly') {
          A.chip(ctx, {
            x: it.x || it.sx, y: it.y || it.sy, w: it.w * (it.scale || 1), h: it.h * (it.scale || 1),
            label: it.label, size: it.size, alpha: 1, glow: 1.15
          });
        }
        return;
      }
      if (it.x < -it.w || it.x > G.W + it.w) return;
      A.softShadow(ctx, it.x, it.y + it.h * 0.56, it.w * 0.42, it.h * 0.16, 0.20);
      A.chip(ctx, {
        x: it.x, y: it.y, w: it.w, h: it.h, label: it.label, size: it.size,
        tone: (R.d.k === 'scale' ? A.toneOf('×') : undefined),
        alpha: it.alpha, glow: it.cool > 0 ? 0 : 0.55, pressed: false
      });
      /* 키 안내 (좁은 화면 제외) */
      if (!G.tall && R.d.k === 'pick') { /* no-op */ }
    });
  }

  function drawBench(G) {
    /* 접시 */
    var live = R.tokens.filter(function (t) { return t.state !== 'gone'; });
    if (live.length) {
      var x0 = 1e9, x1 = -1e9;
      live.forEach(function (t) {
        var hx = t.hx !== undefined ? t.hx : t.x;
        x0 = Math.min(x0, hx - t.w * 0.5);
        x1 = Math.max(x1, hx + t.w * 0.5);
      });
      x0 = Math.max(G.W * 0.03, x0 - 22);
      x1 = Math.min(G.W * 0.97, x1 + 22);
      var th = G.tokenH * 1.10;
      var ty = G.benchY - th * 0.50;
      ctx.save();
      A.softShadow(ctx, (x0 + x1) / 2, ty + th * 0.94, (x1 - x0) * 0.52, th * 0.20, 0.22);
      A.roundRect(ctx, x0, ty, x1 - x0, th, th * 0.24);
      var tg = ctx.createLinearGradient(0, ty, 0, ty + th);
      tg.addColorStop(0, '#f7dfb2');
      tg.addColorStop(0.55, '#eec98d');
      tg.addColorStop(1, '#dcae6c');
      ctx.fillStyle = tg;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(160,116,54,0.45)';
      ctx.stroke();
      /* 나무 결 */
      ctx.save();
      A.roundRect(ctx, x0 + 3, ty + 3, x1 - x0 - 6, th - 6, th * 0.20);
      ctx.clip();
      ctx.strokeStyle = 'rgba(150,104,44,0.14)';
      ctx.lineWidth = 1.4;
      for (var wl = 1; wl < 4; wl++) {
        var wy = ty + (th * wl) / 4;
        ctx.beginPath();
        ctx.moveTo(x0, wy);
        ctx.bezierCurveTo(x0 + (x1 - x0) * 0.3, wy - 3, x0 + (x1 - x0) * 0.7, wy + 3, x1, wy);
        ctx.stroke();
      }
      ctx.restore();
      ctx.restore();
    }

    R.tokens.forEach(function (t) {
      if (t.state === 'gone' && t.alpha <= 0) return;
      var sel = (R.sel === t || (R.drag && R.drag.t === t));
      var shakeX = t.shake > 0 ? Math.sin(t.shake * 40) * 6 * t.shake : 0;
      A.softShadow(ctx, t.x, t.y + t.h * 0.52, t.w * 0.40, t.h * 0.15, 0.22);
      A.chip(ctx, {
        x: t.x + shakeX, y: t.y, w: t.w, h: t.h, label: t.label, size: t.size,
        alpha: t.alpha === undefined ? 1 : t.alpha,
        glow: sel ? 1.4 : (t.state === 'pop' ? 1.2 : 0.5),
        pressed: !!sel
      });
    });
  }

  function drawScale(G) {
    var sc = R.scale;
    if (!sc) return;
    A.scale(ctx, {
      x: sc.x, y: sc.y, w: sc.w, tilt: sc.tilt,
      left: R.cur.l, right: R.cur.r, flash: sc.flash, t: S.t
    });
    /* 목표 표시 */
    var done = R.step >= R.d.steps.length;
    if (done) {
      ctx.save();
      ctx.font = A.fontStr(Math.max(16, sc.w * 0.10), 900);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#1f7a3d';
      ctx.fillText('균형!', sc.x, sc.y - sc.w * 0.10);
      ctx.restore();
    }
    /* 단계 표시 */
    var total = R.d.steps.length;
    if (total > 1) {
      var dw = 12, gap = 6, y = sc.y + sc.w * 0.30;
      var x0 = sc.x - (total * (dw + gap) - gap) / 2;
      for (var i = 0; i < total; i++) {
        A.roundRect(ctx, x0 + i * (dw + gap), y, dw, 5, 3);
        ctx.fillStyle = i < R.step ? '#8fd8c9' : 'rgba(255,255,255,0.7)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(140,110,50,0.25)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }

  function drawBullets() {
    var sc = R.scale;
    R.bullets.forEach(function (b) {
      var k = Math.min(1, b.t / 0.24);
      var sx = b.chip.sx !== undefined ? b.chip.sx : b.chip.x;
      var sy = b.chip.sy !== undefined ? b.chip.sy : b.chip.y;
      var tx = sc.x, ty = sc.y + sc.w * 0.05;
      var x = sx + (tx - sx) * k, y = sy + (ty - sy) * k - Math.sin(k * Math.PI) * 40;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var g = ctx.createRadialGradient(x, y, 0, x, y, 22);
      g.addColorStop(0, 'rgba(255,240,180,0.95)');
      g.addColorStop(0.5, 'rgba(255,197,61,0.55)');
      g.addColorStop(1, 'rgba(255,197,61,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.fill();
      /* 꼬리 */
      ctx.strokeStyle = 'rgba(255,220,140,0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(sx + (tx - sx) * Math.max(0, k - 0.16), sy + (ty - sy) * Math.max(0, k - 0.16) - Math.sin(Math.max(0, k - 0.16) * Math.PI) * 40);
      ctx.stroke();
      ctx.restore();
    });
  }

  function drawFx() {
    if (!S) return;
    S.rings.forEach(function (rg) {
      var k = rg.life / rg.max;
      ctx.save();
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = rg.color;
      ctx.lineWidth = 3 * (1 - k) + 1;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r0 + (rg.r1 - rg.r0) * k, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });
    S.texts.forEach(function (t) {
      var k = t.life / t.max;
      ctx.save();
      ctx.globalAlpha = 1 - k;
      ctx.font = A.fontStr(t.size * (1 + k * 0.12), 900);
      ctx.textAlign = 'center';
      ctx.fillStyle = t.color;
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 3;
      ctx.strokeText(t.txt, t.x, t.y);
      ctx.fillText(t.txt, t.x, t.y);
      ctx.restore();
    });
    for (var i = 0; i < S.parts.length; i++) {
      var p = S.parts[i];
      var k2 = p.life / p.max;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - k2 * k2);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin);
      ctx.fillStyle = p.color;
      var r = p.r * (0.5 + (1 - k2) * 0.7);
      ctx.beginPath();
      ctx.moveTo(0, -r); ctx.lineTo(r * 0.7, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.7, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  /* =====================================================================
     HUD · 사이드 패널
     ===================================================================== */
  function syncHud() {
    if (!S) return;
    var st = D.stages[S.stageIdx >= 0 ? S.stageIdx : 0];
    el.hud_badge.textContent = mode === 'campaign' ? (st.badge || '') : (mode === 'timeattack' ? '⏱' : '∞');
    el.hud_name.textContent = mode === 'campaign' ? st.name : (mode === 'timeattack' ? '60초 타임어택' : '무한 웨이브');
    /* 타임어택·무한은 라운드가 끝없이 늘어 점을 그리면 HUD를 넘친다 — 캠페인에서만 점을 그린다 */
    el.hud_dots.style.display = (mode === 'campaign') ? '' : 'none';
    if (mode === 'campaign' && (!el.hud_dots._built || el.hud_dots._n !== S.rounds.length)) {
      el.hud_dots.innerHTML = '';
      for (var i = 0; i < S.rounds.length; i++) {
        var d = document.createElement('i');
        d.className = 'pdot';
        el.hud_dots.appendChild(d);
      }
      el.hud_dots._built = true;
      el.hud_dots._n = S.rounds.length;
    }
    var dots = el.hud_dots.children;
    for (var k = 0; k < dots.length; k++) {
      dots[k].className = 'pdot' + (k < S.roundIdx ? ' done' : (k === S.roundIdx ? ' on' : ''));
    }
    el.hud_hearts.innerHTML = hearts(S.hp, S.maxHp);
    /* 60초 타임어택은 하트로 끝나지 않는다 — HUD에서도 감춘다 */
    var hideHearts = mode === 'timeattack';
    if (el.hud_hearts.style.display !== (hideHearts ? 'none' : '')) el.hud_hearts.style.display = hideHearts ? 'none' : '';
    el.hud_score.textContent = S.score;
    el.hud_fever.classList.toggle('on', S.fever > 0);

    if (mode === 'timeattack') {
      el.hud_time.textContent = Math.ceil(S.timeLeft) + '초';
      el.hud_time.classList.add('on');
      el.hud_time.classList.toggle('hot', S.timeLeft <= 10);
      el.timerbar.classList.add('on');
      el.timerfill.style.width = Math.max(0, (S.timeLeft / 60) * 100) + '%';
    } else if (S.roundLimit > 0 && R && !R.done) {
      var frac = clamp((S.roundLimit - R.t) / S.roundLimit, 0, 1);
      el.timerbar.classList.toggle('on', false);
      el.hud_time.classList.add('on');
      el.hud_time.textContent = Math.ceil(S.roundLimit - R.t) + '초';
      el.hud_time.classList.toggle('hot', frac < 0.3);
    } else {
      el.hud_time.classList.remove('on');
      el.timerbar.classList.remove('on');
    }

    syncSide();
  }

  function hearts(n, m) {
    var s = '';
    for (var i = 0; i < m; i++) s += '<i class="h' + (i < n ? '' : ' off') + '">♥</i>';
    return s;
  }

  function syncSide() {
    if (!S) return;
    var st = D.stages[S.stageIdx >= 0 ? S.stageIdx : 0];
    if (el.side_guide_stage) {
      el.side_guide_stage.textContent = S.stageIdx >= 0
        ? ((st.badge || '') + ' ' + st.name)
        : '전 단원 · ' + (mode === 'timeattack' ? '60초 타임어택' : '무한 웨이브');
    }
    if (el.side_guide) {
      var rows = '';
      if (R) {
        rows += '<div class="pk-f cur"><b>' + esc(R.d.ex) + '</b></div>';
        if (R.d.k === 'scale' && R.cur && R.step > 0) rows += '<div class="pk-f"><b>' + esc(R.cur.l) + ' = ' + esc(R.cur.r) + '</b><em>지금 저울</em></div>';
        if (R.d.k === 'merge') {
          var left = R.pairs.filter(function (p) { return !p.used; }).length;
          rows += '<div class="pk-f"><b>' + left + '번</b><em>더 붙일 묶음</em></div>';
        }
      }
      el.side_guide.innerHTML = rows || '<div class="pk-f">주문을 기다려요</div>';
    }
    if (el.side_progress) {
      var done = S.roundIdx;
      var totalR = S.rounds.length;
      el.side_progress.innerHTML =
        '<div class="pk-prog-top"><b>' + (st.badge || '') + '</b><span>' + done + ' / ' + totalR + ' 주문</span></div>' +
        '<div class="pk-dots">' + S.rounds.map(function (_, i) {
          return '<i class="' + (i < done ? 'done' : (i === done ? 'on' : '')) + '"></i>';
        }).join('') + '</div>' +
        '<div class="pk-stat"><span>점수</span><b>' + S.score + '</b></div>' +
        '<div class="pk-stat"><span>콤보</span><b>' + S.combo + '<small>연속</small></b></div>';
    }
    if (el.side_run) {
      var acc = run && run.total ? Math.round((run.firstTry / run.total) * 100) : 0;
      el.side_run.innerHTML =
        '<div class="pk-stat"><span>서빙</span><b>' + (run ? run.correct : 0) + '</b></div>' +
        '<div class="pk-stat"><span>첫 시도 정답</span><b>' + acc + '<small>%</small></b></div>' +
        '<div class="pk-stat"><span>최대 콤보</span><b>' + (S.maxCombo || 0) + '</b></div>';
    }
    if (el.side_facil) {
      var missTop = '';
      if (run) {
        var arr = Object.keys(run.misses).sort(function (a, b) { return run.misses[b] - run.misses[a]; }).slice(0, 2);
        missTop = arr.map(function (c) {
          return '<div class="pk-f"><b>' + esc(codeInfo(c).label) + '</b><em>' + run.misses[c] + '회</em></div>';
        }).join('');
      }
      el.side_facil.innerHTML = missTop || '<div class="pk-f">함정에 걸리면 여기에 쌓여요</div>';
    }
  }

  /* =====================================================================
     인트로 · 클리어 · 리포트
     ===================================================================== */
  function openIntro(idx, cont) {
    var st = D.stages[idx];
    el.intro_step.textContent = (idx + 1) + ' / ' + D.stages.length;
    el.intro_dots.innerHTML = D.stages.map(function (_, i) {
      return '<i class="idot' + (i < idx ? ' done' : (i === idx ? ' on' : '')) + '"></i>';
    }).join('');
    el.intro_badge.textContent = st.badge;
    el.intro_name.textContent = st.name;
    el.intro_concept.textContent = st.concept;
    el.intro_text.innerHTML = st.text;
    el.intro_tip.innerHTML = st.tip;
    el.intro_rounds.textContent = '주문 ' + st.rounds.length + '개 · 약 ' + Math.max(2, Math.round(st.rounds.length * 0.3)) + '분';
    el.btn_intro_go.onclick = function () {
      SFX.play('click');
      /* 새 판이면 run 을 새로 만들고, 다음 스테이지로 이어가면 같은 판 기록에 쌓는다 */
      if (cont && run && run.mode === 'campaign') { show('play'); startStage(idx); }
      else newRun('campaign', idx);
    };
    show('intro');
  }

  function stageClear() {
    var st = D.stages[S.stageIdx];
    var ss = stageStat();
    run.cleared = S.stageIdx >= D.stages.length - 1;
    var acc = ss.total ? ss.firstTry / ss.total : 0;
    var grade = gradeOf(acc);
    S.fever = 0;
    SFX.play('clear');
    writeBest('best', S.score, grade, acc);

    el.clear_badge.textContent = st.badge;
    el.clear_title.textContent = (S.stageIdx >= D.stages.length - 1 ? '모든 주문 완료!' : '스테이지 클리어');
    el.clear_conc.innerHTML = '<b>' + esc(st.concept) + '</b><br>' + esc(st.tip.replace(/<[^>]+>/g, ''));
    el.clear_rows.innerHTML =
      '<div><span>점수</span><b>' + S.score + '</b></div>' +
      '<div><span>첫 시도 정답</span><b>' + Math.round(acc * 100) + '<em>%</em></b></div>' +
      '<div><span>최대 콤보</span><b>' + S.maxCombo + '</b></div>';
    el.btn_clear_next.textContent = S.stageIdx >= D.stages.length - 1 ? '수업 리포트 보기' : '다음 스테이지 →';
    if (el.btn_clear_report) el.btn_clear_report.style.display = (S.stageIdx >= D.stages.length - 1) ? 'none' : '';
    show('clear');
  }

  function gradeOf(acc) {
    if (acc >= 0.92) return 'S';
    if (acc >= 0.78) return 'A';
    if (acc >= 0.6) return 'B';
    return 'C';
  }

  function writeBest(slot, score, grade, acc) {
    var b = save[slot] || {};
    if (!b.score || score > b.score) {
      save[slot] = { score: score, grade: grade, accuracy: acc };
    }
    /* 오개념은 이번 판에서 아직 저장하지 않은 몫만 더한다 — 스테이지마다 누적분을 다시 더하지 않게 */
    if (run) run.savedMisses = run.savedMisses || {};
    if (S && S.stageIdx >= 0) save.stage = Math.max(save.stage, Math.min(D.stages.length, S.stageIdx + 1));
    if (S && S.stageIdx === D.stages.length - 1) save.cleared = true;
    if (run) run.carry = S.score;
    if (run) Object.keys(run.misses).forEach(function (c) {
      var delta = run.misses[c] - (run.savedMisses[c] || 0);
      if (delta > 0) save.misses[c] = (save.misses[c] || 0) + delta;
      run.savedMisses[c] = run.misses[c];
    });
    writeSave();
  }

  function endRun() {
    if (!run) return;
    /* 끝까지 푼 라운드가 없어도 시도가 있으면 그 수를 분모로 쓴다 (0/0 표시 방지) */
    var denom = run.total || run.attempts || 0;
    var acc = denom ? run.firstTry / denom : 0;
    run.elapsedMs = Date.now() - run.startAt;
    var grade = gradeOf(acc);
    if (mode === 'timeattack') writeBest('timeattack', S.score, grade, acc);
    else if (mode === 'endless') writeBest('endless', S.score, grade, acc);
    /* 수업 모드는 스테이지마다 best 에 이미 기록된다 */
    S.fever = 0;
    renderReport(acc, grade);
    show('report');
    SFX.play('clear');
  }

  function renderReport(acc, grade) {
    var stages = Object.keys(run.stageStats).map(function (k) { return run.stageStats[k]; })
      .sort(function (a, b) { return a.order - b.order; });
    if (!stages.length) stages = [{ badge: '', name: '연습', firstTry: run.firstTry || 0, total: run.total || run.attempts || 0 }];
    var missArr = Object.keys(run.misses).map(function (c) {
      var ci = codeInfo(c);
      return { code: c, label: ci.label, note: ci.note, count: run.misses[c] };
    }).sort(function (a, b) { return b.count - a.count; });

    var clearedLabel = mode === 'campaign'
      ? (D.stages[S.stageIdx].badge + ' ' + D.stages[S.stageIdx].short)
      : (mode === 'timeattack' ? '60초 타임어택' : '무한 웨이브');

    var top = missArr[0];
    var teacher;
    /* merge·scale만 돈 판은 시도 수(attempts)가 0이 아니다 — '주문을 하나도 받지 않았다'는 안내가
       서빙 기록과 모순되지 않도록 끝낸 주문(total)까지 함께 본다 */
    if (!run.total && !run.attempts) {
      teacher = mode === 'timeattack'
        ? '60초 동안 주문을 하나도 받지 않았어요. 벨트의 칩을 <b>탭</b>해 오븐에 넣는 것부터 다시 연습해 보세요.'
        : '이번 판에는 주문을 마무리하지 못했어요. 벨트 칩을 <b>탭</b>해 오븐에 넣는 것부터 다시 연습해 보세요.';
    } else {
      teacher = top
        ? '오늘은 <b>' + esc(top.label) + '</b>만 다시 짚어 주세요. ' + esc(top.note)
        : '오늘은 서빙이 모두 정확했어요. <b>한 단계 위 스테이지</b>로 넘어가면 됩니다.';
    }

    window.ArcadeReport.mount(el.report_mount, {
      title: mode === 'campaign' ? '수업 마무리 리포트' : (mode === 'timeattack' ? '60초 타임어택 리포트' : '무한 웨이브 리포트'),
      unitLabel: D.unitLabel,
      modeLabel: mode === 'campaign' ? '수업 모드' : (mode === 'timeattack' ? '60초 타임어택' : '무한 웨이브'),
      grade: grade,
      accuracy: acc,
      clearedLabel: clearedLabel,
      firstTry: run.firstTry,
      totalRounds: run.total || run.attempts || 0,
      elapsedMs: run.elapsedMs,
      stages: stages.map(function (s) {
        return { badge: s.badge || '', name: s.name || '', firstTry: s.firstTry, total: s.total };
      }),
      misses: missArr,
      teacherLine: teacher
    });

    var best = save[mode === 'timeattack' ? 'timeattack' : (mode === 'endless' ? 'endless' : 'best')] || {};
    el.report_cert.innerHTML =
      '<div class="cert">' +
        '<div class="cert-top"><span>MATH ARCADE · UNIT 3</span><span>문자와 식</span></div>' +
        '<div class="cert-grade" data-grade="' + grade + '">' + grade + '</div>' +
        '<div class="cert-score">' + S.score + '<span>점</span></div>' +
        '<div class="cert-rows">' +
          '<div><span>첫 시도 정답</span><b>' + Math.round(acc * 100) + '%</b></div>' +
          '<div><span>서빙</span><b>' + run.correct + '</b></div>' +
          '<div><span>최대 콤보</span><b>' + S.maxCombo + '</b></div>' +
        '</div>' +
        '<div class="cert-foot">수식 레시피 · 컨베이어 공방</div>' +
        (best && best.score ? '<div class="cert-best">개인 최고 ' + best.score + '점</div>' : '') +
      '</div>';
    el.report_best.textContent = '기록은 이 기기에만 저장돼요. 점수는 나 자신의 최고 기록과만 비교해요.';
  }

  /* =====================================================================
     타이틀
     ===================================================================== */
  function paintTitle() {
    if (!tctx || !el.cv_title) return;
    if (!el.cv_title._w || !el.cv_title._h) sizeTitle();
    if (!el.cv_title._w || !el.cv_title._h) return;
    var w = el.cv_title._w, h = el.cv_title._h;
    A.drawTitle(tctx, w, h, S ? S.t : performance.now() / 1000);
  }

  function paintTitleBest() {
    var b = save.best || {};
    var parts = [];
    if (b.score) parts.push('최고 <b>' + b.score + '점</b>' + (b.grade ? ' · ' + b.grade : ''));
    if (save.timeattack && save.timeattack.score) parts.push('타임어택 <b>' + save.timeattack.score + '</b>');
    if (save.endless && save.endless.score) parts.push('무한 <b>' + save.endless.score + '</b>');
    el.title_best.innerHTML = parts.length ? parts.join(' · ') : '아직 기록이 없어요';
    el.btn_continue.textContent = save.stage > 0 && save.stage < D.stages.length && !save.cleared
      ? (save.stage + 1) + '스테이지 이어하기' : '이어하기';
  }

  /* =====================================================================
     부트
     ===================================================================== */
  function bind() {
    el.btn_start.onclick = function () { SFX.play('click'); openIntro(0); };
    el.btn_continue.onclick = function () {
      SFX.play('click');
      openIntro(save.cleared ? 0 : Math.min(save.stage, D.stages.length - 1));
    };
    el.btn_timeattack.onclick = function () { SFX.play('click'); newRun('timeattack', 0); };
    el.btn_endless.onclick = function () { SFX.play('click'); newRun('endless', 0); };
    el.btn_reset.onclick = function () {
      if (!window.confirm('이 기기의 기록(최고 점수·오개념)을 지울까요?')) return;
      window.ArcadeSave.reset(KEY);
      save = { version: VER, stage: 0, cleared: false, best: {}, timeattack: {}, endless: {}, misses: {}, updatedAt: '' };
      paintTitleBest();
      toast('이 기기 기록을 지웠어요');
    };
    el.btn_sound.onclick = function () { toggleSound(); };
    el.btn_how.onclick = function () { openHelp(); };
    el.btn_help_close.onclick = function () { closeHelp(); };
    el.help.onclick = function (e) { if (e.target === el.help) closeHelp(); };
    el.btn_intro_back.onclick = function () { show('title'); paintTitleBest(); };
    /* ✕ 는 바로 나가지 않고 일시정지 — 교실에서 판을 날리지 않게 */
    el.btn_home.onclick = function () { setPaused(true); };
    if (el.btn_pause_resume) el.btn_pause_resume.onclick = function () { SFX.play('click'); setPaused(false); };
    if (el.btn_pause_help) el.btn_pause_help.onclick = function () { openHelp(); };
    if (el.btn_pause_restart) el.btn_pause_restart.onclick = function () { restartStage(); };
    if (el.btn_pause_quit) el.btn_pause_quit.onclick = function () {
      SFX.play('click'); setPaused(false); show('title'); paintTitleBest();
    };
    if (el.btn_pause_sound) el.btn_pause_sound.onclick = function () { toggleSound(); syncPauseSound(); if (SFX.enabled()) SFX.play('click'); };
    if (el.pause) el.pause.onclick = function (e) { if (e.target === el.pause) setPaused(false); };
    /* 앱을 벗어나면 자동으로 멈춤 — 화면이 꺼져도 판이 흘러가며 끝나지 않게 */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && screen === 'play' && S && R && !paused) setPaused(true);
    });
    el.btn_clear_next.onclick = function () {
      // 클리어 화면에서만 동작 — '다음' 연타로 스테이지를 건너뛰지 않게
      var on = document.querySelector('.screen.on');
      if (on && on.dataset.screen !== 'clear') return;
      SFX.play('click');
      if (S.stageIdx >= D.stages.length - 1) { endRun(); }
      else { openIntro(S.stageIdx + 1, true); }
    };
    el.btn_clear_report.onclick = function () { endRun(); };
    el.btn_clear_home.onclick = function () { show('title'); paintTitleBest(); };
    el.btn_report_again.onclick = function () { newRun(mode, 0); };
    el.btn_report_stage.onclick = function () { show('title'); paintTitleBest(); };
    el.btn_report_home.onclick = function () { location.href = '../'; };

    /* 캔버스 입력 */
    el.cv.addEventListener('pointerdown', onDown);
    el.cv.addEventListener('pointermove', onMove);
    el.cv.addEventListener('pointerup', onUp);
    el.cv.addEventListener('pointercancel', onUp);

    document.addEventListener('keydown', function (e) {
      if (screen === 'title' && (e.key === 'Enter' || e.key === ' ')) { openIntro(0); return; }
      if (e.key === 'Escape') {
        if (el.help.classList.contains('on')) { closeHelp(); return; }
        if (screen === 'play') { if (paused) { SFX.play('click'); setPaused(false); } else setPaused(true); }
        return;
      }
      if (e.key === 'm' || e.key === 'M') { toggleSound(); syncPauseSound(); return; }
      if (screen !== 'play' || paused) return;
      var n = parseInt(e.key, 10);
      if (n >= 1 && n <= 6) { keyAct(n - 1); e.preventDefault(); }
      if (e.key === 'Enter' || e.key === ' ') {
        if (R && R.d.k === 'pick') keyAct(0);
        e.preventDefault();
      }
    });

    window.addEventListener('resize', function () {
      if (screen === 'play') layout();
      else if (screen === 'title') { sizeTitle(); paintTitle(); }
    });
    window.addEventListener('orientationchange', function () {
      setTimeout(function () { layout(); }, 160);
    });
  }

  var tickLast = -1;
  function tick() {
    if (!S || !R || !el.hud_time || paused) return;
    if (mode === 'timeattack') {
      el.hud_time.textContent = Math.ceil(S.timeLeft) + '초';
      el.hud_time.classList.toggle('hot', S.timeLeft <= 10);
      el.timerfill.style.width = Math.max(0, (S.timeLeft / 60) * 100) + '%';
      return;
    }
    if (S.roundLimit > 0 && !R.done) {
      var sec = Math.ceil(S.roundLimit - R.t);
      if (sec !== tickLast) {
        tickLast = sec;
        el.hud_time.textContent = sec + '초';
        el.hud_time.classList.toggle('hot', sec <= 6);
      }
    }
  }

  var titleTimer = 0;
  function loop(ts) {
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    if (screen === 'play') {
      if (!paused) { update(dt); tick(); }
      render();
    } else if (screen === 'title') {
      paintTitle();
    }
    requestAnimationFrame(loop);
  }

  function boot() {
    loadSave();
    bind();
    /* 저장된 소리 설정을 아이콘에도 반영 (이어서 열었을 때 실제 상태와 아이콘이 같도록) */
    try { el.btn_sound.textContent = SFX.enabled() ? '🔊' : '🔇'; } catch (e) {}
    try { if (SFX.bgm) SFX.bgm('title'); } catch (e) {}
    paintTitleBest();
    sizeTitle();
    show('title');
    requestAnimationFrame(loop);
    if (QA_AUTO) setTimeout(function () { if (typeof window.__arcRound === 'function') { } newRun('campaign', QA_STAGE); }, 150);
  }

  /* QA 훅 — 상태를 읽기만 한다 (검수용) */
  window.__arc = function () {
    return { screen: screen, mode: mode, view: view, S: S, R: R, map: A.map, tall: A.tallMode };
  };
  window.__arcJump = function (stageIdx) { newRun('campaign', stageIdx || 0); };
  window.__arcRound = function (i) { if (S && S.rounds[i]) { S.roundIdx = i; startRound(i); } };

  /* 허브의 '바로 도전' 카드: ?mode=ta / ?mode=endless 로 들어오면 그 모드로 바로 시작 */
  function startFromQuery() {
    var m = '';
    try { m = (new URLSearchParams(window.location.search).get('mode') || '').toLowerCase(); } catch (e) { m = ''; }
    if (m === 'ta' || m === 'timeattack') { newRun('timeattack', 0); }
    else if (m === 'endless') { newRun('endless', 0); }
  }
  function bootAll() { boot(); startFromQuery(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAll);
  else bootAll();
})();
