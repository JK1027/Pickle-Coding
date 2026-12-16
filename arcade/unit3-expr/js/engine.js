/* ==========================================================================
   arcade/unit3-expr/js/engine.js — 「수식 레시피 · 컨베이어 공방」 엔진
   중1 수학 3단원 · 문자와 식
   · pick  : 벨트 속도전 — 후보가 한 번만 지나간다. 정답만 담고, 오답은 보내고,
             오답을 담으면 −40점, 정답이 벨트를 떠나면 그 주문은 실패로 누적된다
   · merge : 조리대의 항을 끌어다 붙여 동류항을 합친다 (순서 자유 · 계수 직접 합산)
   · scale : 연산 칩을 끌어 양쪽 접시에 얹는다 (탭도 가능)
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
    'hud-score', 'hud-fever', 'hud-combo', 'feed', 'order', 'o-tag', 'o-ask2', 'o-ex', 'o-aim',
    'shop-strip', 'shop-box', 'shop-lv', 'shop-coins', 'shop-prog-fill', 'shop-next', 'cust-queue',
    'side-guide-stage', 'side-guide', 'side-progress', 'side-run', 'side-facil',
    'clear-badge', 'clear-title', 'clear-conc', 'clear-rows', 'btn-clear-next', 'btn-clear-report',
    'btn-clear-home', 'combo-pop', 'toast', 'help', 'btn-help-close', 'btn-home', 'help-formula',
    'pause', 'pause-meta', 'btn-pause-resume', 'btn-pause-help', 'btn-pause-restart', 'btn-pause-quit', 'btn-pause-sound',
    'wrong-pause', 'wrong-card', 'wrong-chosen', 'wrong-correct', 'wrong-code', 'wrong-note', 'wrong-ok', 'wrong-count',
    'report-mount', 'report-cert', 'report-best', 'record-ribbon', 'btn-report-again', 'btn-report-stage',
    'btn-report-home'].forEach(function (k) { el[k.replace(/-/g, '_')] = $(k); });

  var ctx = el.cv.getContext('2d');
  var tctx = el.cv_title ? el.cv_title.getContext('2d') : null;

  /* ---------------------------------------------------------------- 저장 */
  var save = { version: VER, stage: 0, cleared: false, best: {}, timeattack: {}, endless: {}, misses: {}, shopBest: { coins: 0, level: 1 }, updatedAt: '' };
  /* 저장값이 깨져 있어도 NaN·문자열이 점수/리포트로 흘러가지 않게 정제한다 */
  function plainObj(v) { return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; }
  function cleanSlot(v) {
    v = plainObj(v);
    var o = {}, sc = Number(v.score), ac = Number(v.accuracy);
    if (v.score !== undefined && v.score !== null && isFinite(sc)) o.score = Math.max(0, sc);
    if (typeof v.grade === 'string') o.grade = v.grade;
    if (v.accuracy !== undefined && v.accuracy !== null && isFinite(ac)) o.accuracy = Math.max(0, Math.min(1, ac));
    return o;
  }
  function cleanMisses(v) {
    v = plainObj(v);
    var o = {};
    Object.keys(v).forEach(function (k) {
      var n = Number(v[k]);
      if (isFinite(n) && n > 0) o[k] = Math.round(n);
    });
    return o;
  }
  function loadSave() {
    var raw = window.ArcadeSave.read(KEY, null);
    if (raw && typeof raw === 'object') {
      save = {
        version: VER,
        stage: Math.max(0, Math.min(D.stages.length - 1, parseInt(raw.stage, 10) || 0)),
        cleared: !!raw.cleared,
        best: cleanSlot(raw.best),
        timeattack: cleanSlot(raw.timeattack),
        endless: cleanSlot(raw.endless),
        misses: cleanMisses(raw.misses),
        shopBest: (raw.shopBest && typeof raw.shopBest === 'object')
          ? { coins: Math.max(0, parseInt(raw.shopBest.coins, 10) || 0), level: clamp(parseInt(raw.shopBest.level, 10) || 1, 1, 5) }
          : { coins: 0, level: 1 },
        updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : ''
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

  /* =====================================================================
     영역 B — 손님 주문 큐 · 인내심 게이지 · 돈/업그레이드 성장
     · 손님 4명이 줄을 서고, 앞 손님의 주문이 지금 푸는 라운드다.
     · 캠페인의 인내심은 기존 라운드 제한시간(S.roundLimit − R.t)과 같은
       시계를 쓴다 — 새 타이머를 만들지 않는다. 타임어택·무한은 제한시간이
       없으므로 같은 식으로 구한 기준 시간을 팁 계산에만 쓴다(탈락 없음).
     · 서빙하면 주문값 + 팁(남은 인내심 비례)을 받고, 누적 코인이 기준을
       넘으면 공방이 Lv.2~5로 자동 업그레이드된다(코인 차감 없음).
     ===================================================================== */
  var SHOP_LEVELS = [
    { lv: 1, need: 0,   name: '작은 공방',       icon: '🛖' },
    { lv: 2, need: 100, name: '전구 장식 공방',  icon: '💡' },
    { lv: 3, need: 260, name: '간판 공방',       icon: '🪧' },
    { lv: 4, need: 480, name: '황금 오븐 공방',  icon: '✨' },
    { lv: 5, need: 760, name: '전설의 수식 공방', icon: '👑' }
  ];
  var CUST_FACES = [
    { face: '🦊', bg: '#ffe3c2' }, { face: '🐰', bg: '#ffe0ec' },
    { face: '🐼', bg: '#e8f0e4' }, { face: '🐱', bg: '#fff3c4' },
    { face: '🐸', bg: '#d9f5d0' }, { face: '🐻', bg: '#f0e2d0' },
    { face: '🐧', bg: '#d9ecff' }, { face: '🐥', bg: '#fff7bf' }
  ];
  function freshShop() {
    return { coins: 0, level: 1, served: 0, tips: 0, flash: null, annoyedUntil: 0 };
  }
  function shopLevelOf(coins) {
    var lv = 1;
    SHOP_LEVELS.forEach(function (l) { if (coins >= l.need) lv = l.lv; });
    return lv;
  }
  function shopInfo() { return SHOP_LEVELS[clamp((S && S.shop ? S.shop.level : 1), 1, 5) - 1]; }
  /* 인내심 기준 시간 — 캠페인에서는 실제 라운드 제한시간 그 자체 */
  function patienceLimit() {
    if (mode === 'campaign' && S && S.roundLimit > 0) return S.roundLimit;
    if (!R) return 26;
    return R.d.k === 'scale' ? 30 + R.d.steps.length * 8 : (R.d.wide ? 34 : 26);
  }
  function patienceFrac() {
    if (!R || QA_FREEZE) return 1;
    return clamp(1 - R.t / patienceLimit(), 0, 1);
  }
  function orderPrice() {
    if (!R) return 12;
    if (R.d.k === 'merge') return 18;
    if (R.d.k === 'scale') return 14 + R.d.steps.length * 4;
    return 12;
  }
  function currentTip() { return Math.round(18 * patienceFrac()); }
  /* 지금 라운드부터 손님 4명 — 캠페인 끝에서는 빈 자리로 채워 줄 길이를 지킨다 */
  function queueRounds() {
    var out = [];
    if (!S || !S.rounds.length) return out;
    for (var pos = 0; pos < 4; pos++) {
      var idx = S.roundIdx + pos;
      if (mode === 'campaign') out.push(idx < S.rounds.length ? { rd: S.rounds[idx], idx: idx } : null);
      else out.push({ rd: S.rounds[idx % S.rounds.length], idx: idx });
    }
    return out;
  }
  var shopEls = { front: null, bar: null, label: null };
  function syncShop() {
    if (!S || !S.shop || !el.cust_queue) return;
    var shop = S.shop, info = shopInfo();
    var next = SHOP_LEVELS[info.lv] || null; /* lv는 1부터 — 다음 단계는 같은 인덱스 */
    if (el.shop_box) el.shop_box.setAttribute('data-level', String(info.lv));
    if (el.shop_lv) el.shop_lv.textContent = info.icon + ' Lv.' + info.lv + ' ' + info.name;
    if (el.shop_coins) el.shop_coins.textContent = '🪙 ' + shop.coins;
    if (el.shop_prog_fill) {
      var frac = next ? clamp((shop.coins - info.need) / (next.need - info.need), 0, 1) : 1;
      el.shop_prog_fill.style.width = Math.round(frac * 100) + '%';
    }
    if (el.shop_next) {
      el.shop_next.textContent = next
        ? ('다음 업그레이드까지 🪙' + Math.max(0, next.need - shop.coins))
        : '최고 등급 공방이에요 👑';
    }
    var flash = (shop.flash && R && shop.flash.round === R) ? shop.flash : null;
    var pf = patienceFrac();
    el.cust_queue.innerHTML = queueRounds().map(function (item, pos) {
      if (!item) {
        return '<li class="cust empty"><span class="cust-face">·</span><span class="cust-main">' +
          '<b class="cust-order">마지막 주문</b><span class="cust-label">줄이 곧 끝나요</span>' +
          '<span class="patience"><i style="width:0%"></i></span></span></li>';
      }
      var seed = (S.stageIdx >= 0 ? S.stageIdx * 13 : 0) + item.idx;
      var c = CUST_FACES[((seed % CUST_FACES.length) + CUST_FACES.length) % CUST_FACES.length];
      var front = pos === 0;
      var cls = 'cust' + (front ? ' front' : '');
      var label, width;
      if (front && flash && flash.kind === 'served') {
        cls += ' served';
        label = '감사해요! +' + flash.gain + '🪙';
        width = 100;
      } else if (front && flash && flash.kind === 'timeout') {
        cls += ' timeout';
        label = '인내심이 다했어요…';
        width = 0;
      } else if (front) {
        if (S.t < shop.annoyedUntil) cls += ' annoyed';
        if (pf < 0.3) cls += ' low'; else if (pf < 0.6) cls += ' mid';
        label = '서빙 중 · 🪙' + orderPrice() + '+팁' + currentTip();
        width = Math.round(pf * 100);
      } else {
        label = pos === 1 ? '다음 손님' : '대기 중';
        width = 100; /* 아직 차례가 아니라 인내심은 가득 찬 상태로 기다린다 */
      }
      return '<li class="' + cls + '" aria-label="' + (front ? '서빙 중인 손님' : (pos + 1) + '번째 손님') +
        ' 주문 ' + esc(item.rd.ex) + '">' +
        '<span class="cust-face" style="--face-bg:' + c.bg + '">' + c.face + '</span>' +
        '<span class="cust-main"><b class="cust-order">' + esc(item.rd.ex) + '</b>' +
        '<span class="cust-label">' + esc(label) + '</span>' +
        '<span class="patience" role="progressbar" aria-label="인내심" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + width + '">' +
        '<i style="width:' + width + '%"></i></span></span></li>';
    }).join('');
    shopEls.front = el.cust_queue.querySelector('.cust.front');
    shopEls.bar = shopEls.front ? shopEls.front.querySelector('.patience i') : null;
    shopEls.barWrap = shopEls.front ? shopEls.front.querySelector('.patience') : null;
    shopEls.label = shopEls.front ? shopEls.front.querySelector('.cust-label') : null;
  }
  /* 매 프레임 앞 손님 게이지만 갱신 — 캠페인 제한시간과 같은 시계라
     HUD 남은 초와 게이지가 어긋나지 않는다. */
  function syncPatience() {
    if (!S || !S.shop || !R || R.done || !shopEls.front || !shopEls.bar) return;
    var pf = patienceFrac();
    shopEls.bar.style.width = (pf * 100).toFixed(1) + '%';
    if (shopEls.barWrap) shopEls.barWrap.setAttribute('aria-valuenow', String(Math.round(pf * 100)));
    shopEls.front.classList.toggle('low', pf < 0.3);
    shopEls.front.classList.toggle('mid', pf >= 0.3 && pf < 0.6);
    shopEls.front.classList.toggle('annoyed', S.t < S.shop.annoyedUntil);
    if (shopEls.label) {
      var txt = '서빙 중 · 🪙' + orderPrice() + '+팁' + currentTip();
      if (shopEls.label.textContent !== txt) shopEls.label.textContent = txt;
    }
  }
  function rememberShopBest() {
    if (!run || !run.shop) return;
    var b = save.shopBest || { coins: 0, level: 1 };
    if (run.shop.coins > b.coins || run.shop.level > b.level) {
      save.shopBest = { coins: Math.max(b.coins, run.shop.coins), level: Math.max(b.level, run.shop.level) };
      writeSave();
    }
  }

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
      clearWrongPause();
      if (el.help) el.help.classList.remove('on');
      if (el.hud_fever) el.hud_fever.classList.remove('on', 'ending');
      if (el.hud_combo) el.hud_combo.className = 'combo-pill';
      if (S) S.banner = null; /* 스테이지 배너가 다음 화면으로 넘어가지 않게 */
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

  /* =====================================================================
     영역 E — 셰프봇·보스 반응 연출 + 피버·콤보 체감
     기존 스프라이트는 그대로 두고 절차적 연출(점프·스쿼시·흔들림·말풍선·
     하트/땀/불꽃 파티클·배너)만 얹는다. prefers-reduced-motion이면
     움직임·파티클을 줄이고 말풍선·텍스트만 남긴다.
     ===================================================================== */
  var RM = false;
  try { RM = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}
  var CHEF_HAPPY = ['좋아! 딱 맞아!', '완벽한 서빙이야!', '그렇지! 바로 그거야!', '맛있게 완성!'];
  var CHEF_OOPS = ['앗, 다시 보자!', '괜찮아, 한 번 더!', '음… 어디가 달랐을까?', '침착하게 다시!'];
  var BOSS_TAUNT = ['흥, 그 정도로는 안 돼!', '내 믹서는 멈추지 않아!', '거품이 더 필요하겠군!', '후후, 아깝네!'];
  var BOSS_HURT = ['아야!', '윽, 정확하군…', '내 거품이…!', '으윽!'];

  function rxState() {
    if (!S) return null;
    if (!S.rx) S.rx = { mood: 'idle', t: 0, dur: 0, bubble: '', bubbleT: 0, emit: 0 };
    return S.rx;
  }
  function chefPoint() {
    var g = geom();
    var ch = view.h * (view.tall ? 0.17 : 0.34);
    return { x: g.chef.x, y: g.chef.y + ch * 0.10, ch: ch };
  }
  /* 모양 파티클 — burst()(다이아)와 별도로 하트·땀방울·불꽃·스파크를 뿌린다 */
  function emitFx(x, y, n, shape, colors) {
    if (!S || RM) return;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 26 + Math.random() * 90;
      S.parts.push({
        x: x + (Math.random() - 0.5) * 26, y: y + (Math.random() - 0.5) * 14,
        vx: Math.cos(a) * sp * 0.7,
        vy: shape === 'drop' ? (-24 - Math.random() * 60) : (-58 - Math.random() * 104),
        life: 0, max: 0.65 + Math.random() * 0.6,
        color: colors[Math.floor(Math.random() * colors.length)],
        r: shape === 'heart' ? 5 + Math.random() * 4 : 3 + Math.random() * 4,
        spin: Math.random() * 6, shape: shape,
        g: shape === 'heart' ? -0.10 : (shape === 'flame' ? -0.22 : (shape === 'drop' ? 0.55 : 0.30))
      });
    }
  }
  /* mood: happy(기쁨 점프) · oops(당황 흔들림) · fever(불꽃) · cheer(환호) · nod(작은 끄덕임) */
  function chefReact(mood, bubble, dur) {
    var rx = rxState();
    if (!rx) return;
    rx.mood = mood;
    rx.dur = dur || 0.9;
    rx.t = rx.dur;
    if (bubble) { rx.bubble = bubble; rx.bubbleT = Math.max(1.15, rx.dur + 0.35); }
    var cp = chefPoint();
    if (mood === 'happy' || mood === 'cheer') {
      emitFx(cp.x, cp.y - cp.ch * 0.74, mood === 'cheer' ? 14 : 7, 'heart', ['#ff8fa3', '#ffd166', '#8fd8c9']);
    } else if (mood === 'oops') {
      emitFx(cp.x, cp.y - cp.ch * 0.88, 6, 'drop', ['#7cc7ff', '#bfe6ff']);
    } else if (mood === 'fever') {
      emitFx(cp.x, cp.y - cp.ch * 0.45, 16, 'flame', ['#ffc53d', '#ff9f43', '#e0539a']);
    }
  }
  function bossSay(txt, dur) {
    if (S && S.boss) { S.boss.speech = txt; S.boss.speechT = dur || 1.6; }
  }
  /* 스테이지 전환 배너 — 입력을 막지 않는 캔버스 리본(1.55초) */
  function stageBanner(title, sub, kind) {
    if (!S) return;
    S.banner = { t: 0, dur: RM ? 0.95 : 1.55, title: title, sub: sub || '', kind: kind || 'stage' };
    if (!RM) {
      var g = geom();
      burst(g.cx, view.h * 0.30, kind === 'boss' ? 26 : 18,
        kind === 'boss' ? ['#c86bd8', '#ff8fa3', '#ffd166'] : ['#ffd166', '#8fd8c9', '#7cc7ff', '#ff9f43'], 1.15);
    }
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
    if (S && S.shop) bits.push('🪙 ' + S.shop.coins + ' · 공방 Lv.' + S.shop.level);
    if (S && mode === 'timeattack') bits.push('남은 시간 ' + Math.ceil(S.timeLeft) + '초');
    else if (S && mode === 'endless') bits.push('하트 ' + Math.max(0, S.hp));
    el.pause_meta.textContent = bits.join(' · ');
  }
  function setPaused(on) {
    if (wrongHold) return; /* 오답 카드·카운트다운 중에는 확인 버튼으로만 재개 */
    if (on) {
      if (!S || !R || screen !== 'play' || !el.pause) return;
      pauseText();
      syncPauseSound();
      el.pause.classList.add('on');
      paused = true;
      if (R.drag && R.drag.t) {
        var dt0 = R.drag.t;
        if (R.d.k === 'merge') { dt0.state = 'bench'; dt0.x = dt0.hx; dt0.y = dt0.hy; }
        else if (R.d.k === 'scale') { dt0.state = 'belt'; }
      }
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
  /* ------------------------------------------------------- 오답 일시정지 카드 (D)
     틀리면 벨트·타이머를 멈추고(기존 paused 재사용) 고른 답 vs 정답 + 오개념 설명을
     보여준다. 확인 → 3·2·1 카운트다운 → 재개. 전용 클래스만 쓰고(.feed 재활용 금지)
     오버레이·카드·버튼에 pointer-events:auto를 명시했다(index.html). */
  var wrongHold = false, wrongCounting = false, wrongTimer = 0, wrongResumeFn = null;
  function clearWrongPause() {
    clearTimeout(wrongTimer); wrongTimer = 0;
    var was = wrongHold;
    wrongHold = false; wrongCounting = false; wrongResumeFn = null;
    if (el.wrong_pause) el.wrong_pause.classList.remove('on');
    if (el.wrong_card) el.wrong_card.style.display = '';
    if (el.wrong_count) { el.wrong_count.classList.remove('on'); el.wrong_count.textContent = ''; }
    if (was) { paused = false; lastTs = 0; }
  }
  function showWrongCard(code, chosen, correct, resumeFn) {
    if (!el.wrong_pause || screen !== 'play') return;
    var ci = codeInfo(code);
    el.wrong_chosen.textContent = chosen || '—';
    el.wrong_correct.textContent = correct || '—';
    el.wrong_code.textContent = ci.label;
    el.wrong_note.textContent = ci.note;
    /* 작은 피드백 배지와 겹치지 않게 지운다 */
    clearTimeout(fbTimer);
    if (el.feed) { el.feed.className = 'feed'; el.feed.innerHTML = ''; }
    wrongHold = true; wrongCounting = false; wrongResumeFn = resumeFn || null;
    paused = true;
    if (R) { R.sel = null; R.drag = null; }
    el.wrong_card.style.display = '';
    el.wrong_count.classList.remove('on'); el.wrong_count.textContent = '';
    el.wrong_pause.classList.add('on');
    try { if (SFX.bgm) SFX.bgm('pause'); } catch (e) {}
    try { if (el.wrong_ok && el.wrong_ok.focus) el.wrong_ok.focus(); } catch (e) {}
  }
  function confirmWrong() {
    if (!wrongHold || wrongCounting) return; /* pointerdown+click 중복 방지 */
    wrongCounting = true;
    SFX.play('click');
    el.wrong_card.style.display = 'none';
    var n = 3;
    (function stepCount() {
      if (!wrongHold) return; /* 화면 전환으로 정리됐으면 중단 */
      if (n <= 0) {
        var fn = wrongResumeFn;
        clearWrongPause(); /* paused 해제 + 오버레이 제거 */
        try { if (SFX.bgm) SFX.bgm('resume'); } catch (e) {}
        if (fn) fn();
        return;
      }
      el.wrong_count.textContent = String(n);
      el.wrong_count.classList.remove('on');
      void el.wrong_count.offsetWidth;
      el.wrong_count.classList.add('on');
      SFX.play('countdown', { n: n });
      n--;
      wrongTimer = setTimeout(stepCount, 700);
    })();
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
      /* 버린 판에서 번 코인도 같이 되돌린다 — 점수(run.carry)와 같은 규칙 */
      if (S.shopStart && run.shop) {
        run.shop.coins = S.shopStart.coins;
        run.shop.level = S.shopStart.level;
        run.shop.served = S.shopStart.served;
        run.shop.tips = S.shopStart.tips;
        run.shop.flash = null;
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
      cleared: false, lastCorrect: '', shop: freshShop()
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
        rx: { mood: 'idle', t: 0, dur: 0, bubble: '', bubbleT: 0, emit: 0 }, banner: null,
        timeLeft: m === 'timeattack' ? 60 : 0,
        boss: null, ovenHot: 0, shop: run.shop
      };
      S.roundIdx = 0;
      show('play');
      layout();
      startRound(0);
      syncHud();
      SFX.play('start');
      stageBanner(m === 'timeattack' ? '⏱ 60초 타임어택' : '∞ 무한 웨이브',
        m === 'timeattack' ? '60초 동안 주문을 최대한 서빙해요' : '하트 3개 · 벨트가 점점 빨라져요', 'stage');
      chefReact('cheer', '', 1.0);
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
      rx: { mood: 'idle', t: 0, dur: 0, bubble: '', bubbleT: 0, emit: 0 }, banner: null,
      timeLeft: 0,
      boss: st.boss ? { hp: st.rounds.length, max: st.rounds.length, hpShow: st.rounds.length,
        hit: 0, dead: 0, deadT: 0, intro: 1, taunt: 0, enraged: false, speech: '', speechT: 0, emit: 0 } : null,
      ovenHot: 0,
      roundLimit: 0,
      /* 코인·공방 레벨은 스테이지를 넘어 이어진다(점수 carry와 같은 흐름) */
      shop: (run && run.shop) ? run.shop : freshShop()
    };
    if (run && !run.shop) run.shop = S.shop;
    S.shop.flash = null;
    S.shopStart = { coins: S.shop.coins, level: S.shop.level, served: S.shop.served, tips: S.shop.tips };
    show('play');
    layout();
    startRound(0);
    syncHud();
    if (st.boss) { SFX.play('bossSpawn'); if (SFX.bgm) SFX.bgm('boss'); }
    else SFX.play('start');
    /* 스테이지 전환 연출 — 배너 리본 + 셰프 환호, 보스는 낙하 등장 + 위협 대사 */
    stageBanner((st.badge ? st.badge + ' ' : '') + st.name,
      st.boss ? '믹서 골렘이 주문을 막고 있어요!' : st.concept, st.boss ? 'boss' : 'stage');
    if (st.boss) {
      bossSay('내 믹서를 멈출 수 있을까?', 2.1);
      chefReact('cheer', '', 1.2);
      if (!RM) S.shake = Math.max(S.shake, 0.55);
    } else {
      chefReact('cheer', '', 1.0);
    }
  }

  function startRound(idx) {
    clearWrongPause();
    S.roundIdx = idx;
    var rd = S.rounds[idx];
    R = {
      d: rd, t: 0, done: false, served: false, mistakes: 0, tries: 0,
      belt: [], tokens: [], chips: [], bullets: [],
      cur: null, step: 0,
      flyT: 0, drag: null, sel: null, flashT: 0
    };
    S.roundLimit = 0;
    /* pick은 별도 제한 시간을 두지 않는다 — 정답 칩이 벨트를 떠나는 순간이 곧 마감이다 */
    if (mode === 'campaign' && rd.k !== 'pick') S.roundLimit = rd.k === 'scale' ? 30 + rd.steps.length * 8 : 26;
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
    /* 새 주문 카드가 톡 튀어 들어온다 (라운드 전환 체감) */
    if (el.order) { el.order.classList.remove('in'); void el.order.offsetWidth; el.order.classList.add('in'); }
    /* 타이머바·시간 표시가 붙었다 빠지면 캐비닛 높이가 달라진다 — 캔버스 크기를 한 번 더 맞춘다 */
    layout();
    document.body.classList.remove('fever');
    if (S.fever > 0) document.body.classList.add('fever');
  }

  /* ------------------------------------------------------------------ pick
     벨트 속도전: 후보 칩이 오른쪽에서 한 번만 지나가 왼쪽 출구로 사라진다.
     정답만 담고 오답은 그냥 보내야 한다. 오답을 담으면 −40점,
     정답이 출구를 빠져나가면 그 주문은 실패로 누적된다(missPick). */
  function setupPick() {
    var rd = R.d;
    var opts = shuffle(rd.opts);
    R.beltSpeedNow = 0;
    R.belt = opts.map(function (o, i) {
      return {
        id: 'b' + i, label: o.t, ok: !!o.ok, code: o.c || rd.code,
        /* seq = 벨트에 실리는 순서. off = 칩 중심의 가로 위치(화면 너비 비율) */
        seq: i, off: 0, lane: 0, x: 0, y: 0, w: 80, h: 44, size: 22,
        cool: 0, alpha: 1, state: 'belt', pop: 0, hit: 0, passed: false
      };
    });
  }

  /* 벨트 속도(화면 너비/초). 캠페인 초반은 읽을 시간을 주고 천천히,
     후반 스테이지·후반 주문일수록, 타임어택·무한은 시간이 갈수록 빨라진다.
     매 주문 출발 램프(첫 1.7초 가속)로 주문서를 먼저 읽을 틈을 준다. */
  function pickBeltSpeed(G) {
    var f;
    if (mode === 'campaign') {
      var base = [0.108, 0.124, 0.140, 0.152, 0.166];
      f = base[clamp(S.stageIdx, 0, base.length - 1)] + Math.min(0.024, (S.roundIdx || 0) * 0.0028);
    } else if (mode === 'timeattack') {
      f = 0.168 + Math.min(0.105, S.t * 0.0020) + Math.min(0.030, (run ? run.correct : 0) * 0.003);
    } else { /* endless */
      f = 0.138 + Math.min(0.155, S.t * 0.00155) + Math.min(0.040, (run ? run.correct : 0) * 0.0025);
    }
    if (R.d.wide) f *= 0.76; /* 문장제 보기는 읽을 시간을 더 준다 */
    var k = clamp(R.t / 1.7, 0, 1);
    f *= 0.30 + 0.70 * (k * k * (3 - 2 * k)); /* 출발 램프: 30%에서 부드럽게 가속 */
    if (QA_FREEZE) return 0;
    if (QA_SLOW) f *= 0.25;
    return G.W * f;
  }

  /* 정답 칩이 출구를 빠져나감 — 주문 실패로 누적하고 다음 주문으로 */
  function missPick(it) {
    if (!R || R.done) return;
    R.done = true;
    R.missed = true;
    S.combo = 0;
    if (S.fever > 0) { S.fever = 0; document.body.classList.remove('fever'); if (el.hud_fever) el.hud_fever.classList.remove('on'); }
    run.misses[R.d.code] = (run.misses[R.d.code] || 0) + 1;
    run.total++;
    var st = stageStat();
    if (st) st.total++;
    S.shake = Math.max(S.shake, 0.7);
    S.flash = 0.5; S.flashColor = 'rgba(255,120,140,0.22)';
    fbCard(false, '정답을 놓쳤어요', '정답은 ' + R.d.out + ' — 벨트를 떠나기 전에 담아야 해요.');
    hurt();
    syncOrder();
    syncHud();
    later(1400, function () { nextRound(); });
  }

  /* ----------------------------------------------------------------- merge */
  function setupMerge() {
    var rd = R.d;
    R.tokens = rd.terms.map(function (t, i) {
      return { id: 'm' + i, label: t, kind: 'term', link: null, x: 0, y: 0, hx: 0, hy: 0, w: 80, h: 46, size: 22, state: 'bench', pop: 0, shake: 0, alpha: 1 };
    });
    /* data.pairs는 합체 순서표가 아니다. 괄호를 푸는 짝(결과가 배열)만 골라
       '괄호 앞 수는 더하는 항이 아니라 곱하는 수'임을 표시하는 데 쓴다.
       동류항 합체는 tryMerge가 항을 파싱해 계수를 직접 더하므로 순서가 자유롭다. */
    (rd.pairs || []).forEach(function (pr, gi) {
      if (!Array.isArray(pr[2])) return;
      var fac = null, par = null;
      R.tokens.forEach(function (tk) {
        if (!fac && !tk.link && tk.label === pr[0]) fac = tk;
        else if (!par && !tk.link && tk.label === pr[1]) par = tk;
      });
      if (fac && par) {
        fac.kind = 'factor'; par.kind = 'paren';
        fac.link = par.link = 'g' + gi;
      }
    });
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

    if (R.d.k === 'pick') {
      /* 한 줄 스트림: 오른쪽 밖에서 순서대로 실려 한 번만 지나간다.
         칩 폭은 라벨에 맞추고, 중심 간격은 이웃 칩과 겹치지 않을 만큼 벌린다. */
      var pbase = G.chipH * 0.62;
      var pmax = 0;
      R.belt.forEach(function (it) {
        var m = A.measure(ctx, it.label, pbase);
        it.w = clamp(m.w + (G.tall ? 30 : 38), 58, G.W * 0.78);
        it.h = G.chipH;
        it.size = Math.min(pbase, it.h * (A.fracOf(it.label) ? 0.60 : 0.52));
        it.lane = 0;
        pmax = Math.max(pmax, it.w);
      });
      var spacing = clamp(pmax + 42, G.W * 0.42, G.W * 0.86);
      R.beltGap = spacing;
      R.belt.forEach(function (it) {
        if (!it.init) {
          /* 첫 칩은 오른쪽 끝에서 살짝 얼굴을 내밀고, 나머지는 간격을 두고 대기.
             검수용 freeze에서는 한눈에 보이게 펼쳐 놓는다. */
          it.off = QA_FREEZE
            ? (it.seq + 0.5) / R.belt.length
            : (G.W + it.w * 0.18 + it.seq * spacing) / G.W;
          it.init = true;
        }
        it.x = it.off * G.W;
        it.y = G.beltY;
      });
      G.lanes = 1;
      G.laneGap = 0;
      R.G = G;
    }

    if (R.d.k === 'scale') {
      var items = R.chips;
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
        var homeX = it.off * G.W + it.w * 0.5;
        var homeY = G.beltY + (lanes === 2 && it.lane ? laneGap : (lanes === 2 ? -laneGap : 0));
        if (it.state === 'return' && it.ret) { it.ret.tx = homeX; it.ret.ty = homeY; }
        else if (!(R.drag && R.drag.t === it)) { it.x = homeX; it.y = homeY; }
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
    el.o_tag.textContent = (R.missed || R.timeout) ? '주문 실패' : R.done ? '서빙 완료'
      : (mode === 'campaign' ? ('주문 ' + (st.badge || ''))
        : (mode === 'timeattack' ? '⏱ 타임어택' : '∞ 무한'));
    el.o_ask2.textContent = rd.ask || '';
    el.o_ex.textContent = rd.ex || '';
    el.o_ex.className = 'o-ex' + (rd.wide ? ' small' : '');
    el.o_aim.classList.toggle('on', !!R.done);
    if (R.done) el.o_aim.innerHTML = '<i>→</i><b>' + esc(rd.out) + '</b>';
    var hint = rd.k === 'pick'
      ? '정답만 담기 · 오답 담으면 −40 · 정답 놓치면 실패'
      : (rd.k === 'merge' ? '같은 항끼리 끌어다 붙여요 · 순서는 자유예요 · 탭 두 번도 돼요' : '연산 칩을 끌어 양쪽 접시에 얹어요 · 탭도 돼요');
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
    if (R.d.k === 'merge' || R.d.k === 'scale') {
      /* scale 칩도 직접 끌어 양쪽 접시에 얹을 수 있다. 거의 안 움직이고 놓으면 탭으로 판정한다.
         식는 중(cool)이거나 칩이 접시로 날아가는 중이면 새로 잡지 않는다. */
      if (R.d.k === 'scale' && (t.cool > 0 || R.bullets.length)) return;
      R.drag = { t: t, x: p.x, y: p.y, moved: 0, ox: t.x, oy: t.y, dx: t.x - p.x, dy: t.y - p.y, overPan: null };
      t.state = 'drag';
      t.alpha = 1;
      SFX.play('grab');
      try { el.cv.setPointerCapture(e.pointerId); } catch (err) {}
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
    d.t.x = p.x + (d.dx || 0); d.t.y = p.y + (d.dy || 0);
    if (R.d.k === 'scale') d.overPan = panAt(d.t.x, d.t.y);
    e.preventDefault();
  }

  function onUp(e) {
    if (!R || !R.drag) return;
    var d = R.drag;
    R.drag = null;
    var t = d.t;
    var cancelled = (e.type === 'pointercancel');

    if (R.d.k === 'scale') {
      if (cancelled) { returnScaleChip(t); e.preventDefault(); return; }
      if (d.moved <= 10) {
        /* 탭 유지 — 벨트 자리로 되돌린 뒤 기존 탭 판정을 그대로 쓴다 */
        t.state = 'belt'; t.x = d.ox; t.y = d.oy;
        act(t);
      } else if (panAt(t.x, t.y) !== null) {
        dropScaleChip(t);
      } else {
        /* 접시 밖 — 벌점 없이 벨트로 튕겨 돌아간다 */
        addText(t.x, t.y - t.h * 0.8, '양쪽 접시에 얹어 보세요', '#7d8da6', 14);
        returnScaleChip(t);
      }
      e.preventDefault();
      return;
    }

    if (cancelled) { startBounce(t); e.preventDefault(); return; }
    /* 놓은 자리에 다른 항이 있는가 */
    var other = null;
    for (var i = 0; i < R.tokens.length; i++) {
      var o = R.tokens[i];
      if (o === t || o.state !== 'bench') continue;
      var dx = Math.abs(o.x - t.x), dy = Math.abs(o.y - t.y);
      if (dx < (o.w + t.w) * 0.36 && dy < (o.h + t.h) * 0.46) { other = o; break; }
    }
    if (other) { tryMerge(t, other); e.preventDefault(); return; }
    if (d.moved <= 10) {
      t.state = 'bench'; t.x = t.hx; t.y = t.hy;
      /* 탭 두 번 폴백 */
      if (R.sel && R.sel !== t) { tryMerge(R.sel, t); R.sel = null; }
      else { R.sel = (R.sel === t ? null : t); if (R.sel) SFX.play('grab'); }
    } else {
      /* 빈 곳에 놓으면 제자리로 튕겨 돌아간다 (벌점 없음) */
      R.sel = null;
      startBounce(t);
    }
    e.preventDefault();
  }

  /* --- scale 접시 좌표 (art.js A.scale와 같은 기하) --- */
  function panCenters() {
    if (!R || !R.scale) return null;
    var sc = R.scale, beam = sc.w * 0.46, tilt = sc.tilt || 0;
    var chain = sc.w * 0.115;
    return [
      { x: sc.x - beam * Math.cos(tilt), y: sc.y - beam * Math.sin(tilt) + chain, side: -1 },
      { x: sc.x + beam * Math.cos(tilt), y: sc.y + beam * Math.sin(tilt) + chain, side: 1 }
    ];
  }
  function panAt(x, y) {
    var pans = panCenters();
    if (!pans) return null;
    var rx = Math.max(46, R.scale.w * 0.30 * 0.72);
    var ry = Math.max(42, R.scale.w * 0.17);
    for (var i = 0; i < pans.length; i++) {
      var dx = (x - pans[i].x) / rx, dy = (y - pans[i].y) / ry;
      if (dx * dx + dy * dy <= 1) return pans[i].side;
    }
    return null;
  }
  function returnScaleChip(it) {
    var G = R.G || geom();
    it.state = 'return';
    it.alpha = it.cool > 0 ? 0.35 : 1;
    it.ret = {
      fx: it.x, fy: it.y, t: 0,
      tx: it.off * G.W + it.w * 0.5,
      ty: G.beltY + (G.lanes === 2 && it.lane ? G.laneGap : (G.lanes === 2 ? -G.laneGap : 0))
    };
  }
  function dropScaleChip(it) {
    if (R.bullets.length) { returnScaleChip(it); return; }
    if (it.ok) {
      run.attempts++;
      it.sx = it.x; it.sy = it.y;
      it.state = 'gone';
      /* 한 칩이 양쪽 접시에 똑같이 얹힌다 */
      R.bullets.push({ chip: it, t: 0, pan: true });
      SFX.play('bullet');
    } else {
      run.attempts++;
      it.cool = 1.4;
      var need = R.d.steps[R.step].op;
      badHit(scaleCode(it.label, need), it.label, need);
      returnScaleChip(it);
    }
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
      var list = R.d.k === 'pick'
        ? R.belt.filter(function (c) { return c.state === 'belt' && c.x + c.w / 2 > 0 && c.x - c.w / 2 < view.w; })
            .sort(function (a, b) { return a.x - b.x; })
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
      if (it.state !== 'belt') return;
      /* 아직 벨트에 들어오지 않았거나 이미 떠난 칩은 담을 수 없다 */
      if (it.x - it.w / 2 > view.w || it.x + it.w / 2 < 0) return;
      R.tries++;
      run.attempts++;
      if (it.ok) {
        it.state = 'fly';
        it.flyT = 0;
        it.sx = it.x; it.sy = it.y;
        SFX.play('grab');
        /* 콤보는 '한 주문을 정확히 서빙했을 때' 오른다 — serve()에서 센다 */
      } else {
        /* 오답을 담으면 그 칩은 사라지고 −40점. 오답은 그냥 보내야 한다. */
        it.state = 'gone';
        it.passed = true;
        var before = S.score;
        S.score = Math.max(0, S.score - 40);
        addText(it.x, it.y - it.h * 0.78, '−' + (before - S.score), '#e2576f', 20);
        burst(it.x, it.y, 8, ['#ff8fa3', '#ffd0d9'], 0.8);
        badHit(it.code, it.label, null, '오답을 담아 −40점. 오답은 그냥 보내세요.');
        syncHud();
      }
    } else if (R.d.k === 'scale') {
      if (it.cool > 0 || R.bullets.length) return;
      if (it.ok) {
        run.attempts++;
        it.sx = it.x; it.sy = it.y;
        it.state = 'gone';
        R.bullets.push({ chip: it, t: 0, pan: true });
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

  /* --- merge 시도 ---
     자유 합체: 정해진 짝/순서가 없다. 항을 파싱해 문자 부분이 같으면 계수를
     직접 더하고, 괄호는 앞의 수(곱하는 수)와 붙을 때만 분배해 푼다.
     틀린 합체는 두 항이 튕겨 돌아가며 오개념 피드백을 받는다. */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = a % b; a = b; b = t; } return a || 1; }
  function rat(n, d) {
    d = d || 1;
    if (d < 0) { n = -n; d = -d; }
    var g = gcd(n, d);
    return { n: n / g, d: d / g };
  }
  function ratAdd(a, b) { return rat(a.n * b.d + b.n * a.d, a.d * b.d); }
  function ratMul(a, b) { return rat(a.n * b.n, a.d * b.d); }

  /* 항 하나 파싱 → {coef:{n,d}, v:'x'|''} · 괄호 → {paren:[항...]} · x² → {pow:'x', coef} */
  function parseTerm(label) {
    var s = String(label).replace(/\s+/g, '').replace(/−/g, '-');
    if (s === '-' || s === '+') return { coef: rat(s === '-' ? -1 : 1), v: '' };
    if (s.charAt(0) === '(' && s.charAt(s.length - 1) === ')') {
      var inner = s.slice(1, -1).match(/[+-]?[^+-]+/g) || [];
      return { paren: inner.map(parseTerm) };
    }
    var m;
    if ((m = /^([+-]?\d*)([a-z])²$/.exec(s))) {
      return { pow: m[2], coef: rat(m[1] === '' || m[1] === '+' ? 1 : (m[1] === '-' ? -1 : parseInt(m[1], 10))) };
    }
    if ((m = /^([+-]?)([a-z])\/(\d+)$/.exec(s))) {          /* x/2, -x/2 */
      return { coef: rat(m[1] === '-' ? -1 : 1, parseInt(m[3], 10)), v: m[2] };
    }
    if ((m = /^([+-]?\d+)\/(\d+)([a-z])?$/.exec(s))) {      /* 1/2, 3/2x */
      return { coef: rat(parseInt(m[1], 10), parseInt(m[2], 10)), v: m[3] || '' };
    }
    if ((m = /^([+-]?\d*)([a-z])?$/.exec(s)) && s !== '') { /* 2x, -x, 3, -2 */
      var c = m[1] === '' || m[1] === '+' ? 1 : (m[1] === '-' ? -1 : parseInt(m[1], 10));
      return { coef: rat(c), v: m[2] || '' };
    }
    return null;
  }

  function formatTerm(coef, v) {
    if (coef.n === 0) return '0';
    var sign = coef.n < 0 ? '−' : '';
    var an = Math.abs(coef.n);
    if (!v) return coef.d === 1 ? sign + an : sign + an + '/' + coef.d;
    if (coef.d === 1) {
      if (an === 1) return sign + v;
      return sign + an + v;
    }
    /* 분수 계수는 x/2 꼴로 — 1/2x로 쓰면 분모가 2x로 읽힌다 */
    return sign + (an === 1 ? v : an + v) + '/' + coef.d;
  }

  /* 합체 계획: 가능하면 {ok:true, outs:[라벨...]} (outs가 비면 0이 되어 사라짐),
     불가능하면 {ok:false, code, note} 오개념 피드백 */
  function mergePlan(a, b) {
    var pa = parseTerm(a.label), pb = parseTerm(b.label);
    if (!pa || !pb) return { ok: false, code: 'diff-term', note: '문자 부분이 같은 항끼리만 합칠 수 있어요.' };

    /* 괄호·곱하는 수 */
    var aPar = !!pa.paren, bPar = !!pb.paren;
    var aFac = a.kind === 'factor', bFac = b.kind === 'factor';
    if (aPar || bPar || aFac || bFac) {
      var fac = aFac ? a : (bFac ? b : null);
      var par = aPar ? a : (bPar ? b : null);
      if (fac && par && fac.link && fac.link === par.link) {
        var fc = parseTerm(fac.label).coef;
        var outs = parseTerm(par.label).paren.map(function (t) {
          return formatTerm(ratMul(fc, t.coef), t.v);
        }).filter(function (lab) { return lab !== '0'; });
        return { ok: true, outs: outs };
      }
      if ((a.label === '−' || a.label === '-') || (b.label === '−' || b.label === '-')) {
        return { ok: false, code: 'minus-paren', note: '괄호 앞 −는 괄호 전체의 부호를 뒤집는 수예요. 괄호에 붙여 풀어 보세요.' };
      }
      if (fac && !par) {
        return { ok: false, code: 'dist-miss', note: fac.label + '은(는) 더하는 항이 아니라 괄호 전체에 곱하는 수예요. 먼저 괄호에 붙여 풀어요.' };
      }
      return { ok: false, code: 'dist-miss', note: '괄호는 앞의 수와 먼저 풀어야 해요. 괄호 안 항을 바로 합칠 수는 없어요.' };
    }

    /* 거듭제곱 */
    if (pa.pow || pb.pow) {
      return { ok: false, code: 'pow-confuse', note: 'x²와 x는 문자 부분이 달라요. x+x=2x, x×x=x²예요.' };
    }

    /* 동류항인가 */
    if (pa.v !== pb.v) {
      if (!pa.v || !pb.v) {
        return { ok: false, code: 'diff-term', note: a.label + '와(과) ' + b.label + '은(는) 종류가 달라서 합쳐지지 않아요. 문자항은 문자항끼리, 상수항은 상수항끼리예요.' };
      }
      return { ok: false, code: 'diff-term', note: a.label + '와(과) ' + b.label + '은(는) 문자 부분이 달라요. 같은 문자끼리만 계수를 더해요.' };
    }

    var sum = ratAdd(pa.coef, pb.coef);
    return { ok: true, outs: sum.n === 0 ? [] : [formatTerm(sum, pa.v)] };
  }

  /* 틀린 합체·빈 곳에 놓은 항이 제자리로 튕겨 돌아간다 */
  function startBounce(t) {
    var dist = Math.abs(t.x - t.hx) + Math.abs(t.y - t.hy);
    t.state = 'bounce';
    t.bounce = { fx: t.x, fy: t.y, t: 0, hop: dist > 24 ? 30 : 16 };
  }

  function tryMerge(a, b) {
    if (!a || !b || a === b) return;
    if (run) run.attempts++;
    R.tries++;
    var plan = mergePlan(a, b);
    if (plan.ok) {
      doMerge(a, b, plan.outs);
    } else {
      badHit(plan.code, a.label + ' ↔ ' + b.label, null, plan.note);
      [a, b].forEach(function (t) { t.shake = 1; startBounce(t); });
      R.sel = null;
    }
  }

  function doMerge(a, b, outs) {
    var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    a.state = 'gone'; b.state = 'gone';
    a.goneT = 0; b.goneT = 0;
    ringFx(mx, my, 8, 46, 'rgba(255,214,120,0.9)');
    burst(mx, my, 10, ['#ffd166', '#ffe9a8', '#8fd8c9'], 1.0);
    if (S.fever <= 0) chefReact('nod', '', 0.4); /* 합체 성공에 작게 끄덕인다 */
    SFX.play('snap');
    addText(mx, my - 18, '+' + 50, '#c48d00', 14);
    bonus(50);

    if (!outs.length) addText(mx, my, '0 — 사라짐!', '#7d8da6', 15);
    outs.forEach(function (lab) {
      var ref = R.tokens.filter(function (q) { return q.state !== 'gone'; })[0];
      var t = {
        id: 'n' + (R.uid = (R.uid || 0) + 1), label: lab, kind: 'term', link: null,
        x: mx, y: my, px: mx, py: my, hx: mx, hy: my,
        w: ref ? ref.w : 100, h: ref ? ref.h : 74, size: ref ? ref.size : 36,
        state: 'pop', pop: 0, shake: 0, alpha: 0
      };
      R.tokens.push(t);
    });
    R.sel = null;
    relayoutBenchOnly();
    syncHud();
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

  /* 더 합칠 수 있는 짝이 하나도 없으면 정리 끝 — 어떤 순서로 합쳤든 같은 식이 된다 */
  function checkMergeDone() {
    if (!R || R.done || R.mergeDoneScheduled) return;
    var live = R.tokens.filter(function (t) { return t.state !== 'gone'; });
    for (var i = 0; i < live.length; i++) {
      for (var j = i + 1; j < live.length; j++) {
        if (mergePlan(live[i], live[j]).ok) return;
      }
    }
    R.mergeDoneScheduled = true;
    later(260, function () { if (R && !R.done) serve('merge'); });
  }

  /* ------------------------------------------------------------- 점수 · 콤보 */
  function bonus(base) {
    var mult = 1 + Math.min(10, S.combo) * 0.1;
    var gain = Math.round(base * mult * (S.fever > 0 ? 2 : 1));
    S.score += gain;
    return gain;
  }

  function goodHit(silent) {
    var wasFever = S.fever > 0;
    S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
    if (S.combo >= 3 && S.fever <= 0) {
      S.fever = 5.5;
      document.body.classList.add('fever');
      if (el.hud_fever) { el.hud_fever.classList.add('on'); el.hud_fever.classList.remove('ending'); }
      SFX.play('fever');
      comboPop('FEVER ×2', 'fever');
      /* 피버 진입 체감 — 금빛 플래시 + 셰프에서 퍼지는 링 + 불꽃 말풍선 */
      if (!RM) { S.flash = Math.max(S.flash, 0.45); S.flashColor = 'rgba(255,197,61,0.28)'; }
      var cp = chefPoint();
      ringFx(cp.x, cp.y - cp.ch * 0.45, 12, 88, 'rgba(255,170,40,0.95)');
      ringFx(view.w / 2, view.h * 0.42, 20, Math.min(view.w, view.h) * 0.55, 'rgba(255,214,120,0.75)');
      chefReact('fever', '피버! 점수 2배야!', 1.5);
    } else if (wasFever) {
      chefReact('fever', S.combo % 3 === 0 ? '피버 유지 중! 계속 가자!' : '', 1.0);
    } else {
      chefReact('happy', S.combo >= 5 ? '멈출 수 없어! 최고야!' : pick(CHEF_HAPPY), 0.95);
    }
    if (S.combo > 1) {
      /* 피버 직전(2연속)은 다음 한 번이 피버라는 걸 알려 준다 */
      comboPop(S.combo === 2 && S.fever <= 0 ? '2 연속! 피버까지 1' : S.combo + ' 연속!');
      SFX.play('combo', { n: Math.min(9, S.combo) });
    }
    if (!silent) SFX.play('correct');
  }

  function badHit(code, detail, need, noteOverride) {
    var ci = codeInfo(code);
    var prevCombo = S.combo, wasFever = S.fever > 0;
    S.combo = 0;
    if (S.fever > 0) { S.fever = 0; document.body.classList.remove('fever'); }
    if (el.hud_fever) el.hud_fever.classList.remove('on', 'ending');
    /* 콤보가 끊긴 순간을 보여 준다 — 쌓은 게 사라지는 체감이 있어야 다시 쌓는다 */
    if (prevCombo >= 2) comboPop(prevCombo + ' 콤보 끊김…', 'break');
    chefReact('oops', wasFever ? '피버가 꺼졌어… 다시 쌓자!' : pick(CHEF_OOPS), 1.05);
    if (S.boss && !S.boss.dead) { S.boss.taunt = 1; bossSay(pick(BOSS_TAUNT), 1.5); }
    run.misses[code] = (run.misses[code] || 0) + 1;
    R.mistakes++;
    S.shake = 1;
    S.flash = 0.5; S.flashColor = 'rgba(255,120,140,0.22)';
    SFX.play('wrong');
    var note = noteOverride || ci.note;
    if (need) note = '지금 필요한 칩은 ' + need + ' 예요. ' + ci.note;
    if (S.shop) S.shop.annoyedUntil = S.t + 0.9; /* 앞 손님이 잠깐 찡그린다 */
    var correct = need || (R.d.k === 'merge' ? mergeCorrectText() : R.d.out);
    hurt();
    if (screen === 'play' && R && !R.done) showWrongCard(code, detail, correct);
    else fbCard(false, ci.label, ci.note);
  }
  /* merge 정답 표기 — 아직 붙일 수 있는 짝 하나를 예로 든다 */
  function mergeCorrectText() {
    var left = (R.pairs || []).filter(function (p) { return !p.used; });
    if (!left.length) return R.d.out;
    var p = left[0];
    var r = Array.isArray(p.r) ? p.r.join(', ') : p.r;
    return (left.length > 1 ? '예: ' : '') + p.a + ' ↔ ' + p.b + ' → ' + r;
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
    if (!S.boss) emitFx(target.x, target.y - 8, 6, 'flame', ['#ffc53d', '#ff9f43', '#ffe681']);
    addText(target.x, target.y - 40, '+' + bonus(120), '#c48d00', 22);
    SFX.play('serve');

    /* 주문값 + 팁 — 팁은 서빙 순간 남은 인내심에 비례한다 */
    var shop = S.shop || (S.shop = freshShop());
    var price = orderPrice(), tip = currentTip(), gain = price + tip;
    var prevLv = shop.level;
    shop.coins += gain;
    shop.tips += tip;
    shop.served++;
    shop.level = shopLevelOf(shop.coins);
    shop.flash = { round: R, kind: 'served', gain: gain, price: price, tip: tip };
    addText(target.x, target.y - 14, '+' + gain + '🪙', '#b97a00', 18);
    burst(target.x, target.y - 8, 10, ['#ffc53d', '#ffe681', '#fff3c4'], 0.9);
    if (el.shop_coins) {
      el.shop_coins.classList.remove('bump');
      void el.shop_coins.offsetWidth;
      el.shop_coins.classList.add('bump');
    }
    if (shop.level > prevLv) {
      var up = shopInfo();
      ringFx(target.x, target.y, 14, 96, 'rgba(255,197,61,0.95)');
      burst(target.x, target.y - 20, 26, ['#ffc53d', '#ff9f43', '#8fd8c9', '#ff8fa3'], 1.5);
      toast('🎉 공방 업그레이드 Lv.' + up.lv + ' · ' + up.icon + ' ' + up.name + '!');
      SFX.play('clear');
      rememberShopBest();
    }

    if (S.boss && !S.boss.dead) {
      S.boss.hp = Math.max(0, S.boss.hp - 1);
      S.boss.hit = 1;
      SFX.play('bossHit');
      /* 피격 체감 — 보라 스파크 + 충격 링 + '쿵! -1' (HP바는 hpShow가 뒤따라 줄어든다) */
      var impactY = target.y - view.h * 0.09;
      emitFx(target.x, impactY, 12, 'spark', ['#c86bd8', '#ffd166', '#ffffff']);
      ringFx(target.x, impactY, 8, 64, 'rgba(200,107,216,0.9)');
      addText(target.x + view.w * 0.10, impactY - 26, '쿵! -1', '#8a3ffc', 18);
      if (S.boss.hp === 0) {
        S.boss.dead = 1;
        S.boss.deadT = 0;
        SFX.play('bossDown');
        comboPop('보스 격파!');
        /* 격파 연출 — 큰 폭발 + 이중 링 + 흔들림, 보스는 가라앉으며 사라진다(drawBoss) */
        burst(target.x, impactY, 34, ['#c86bd8', '#ffd166', '#ff8fa3', '#8fd8c9'], 1.7);
        ringFx(target.x, impactY, 14, 120, 'rgba(255,214,120,0.95)');
        ringFx(target.x, impactY, 6, 78, 'rgba(200,107,216,0.9)');
        if (!RM) { S.shake = Math.max(S.shake, 0.8); S.flash = Math.max(S.flash, 0.5); S.flashColor = 'rgba(255,240,200,0.35)'; }
        bossSay('으악… 내 믹서가…!', 1.6);
        chefReact('cheer', '해냈다! 보스 격파!', 1.6);
      } else if (S.boss.hp <= Math.ceil(S.boss.max / 3) && !S.boss.enraged) {
        /* 분노 구간 진입 — 붉은 오라·증기·위협 대사 (drawBoss/update) */
        S.boss.enraged = true;
        bossSay('으르렁… 아직 안 끝났다!', 1.9);
        chefReact('cheer', '조금만 더! 흔들리고 있어!', 1.25);
      } else {
        bossSay(pick(BOSS_HURT), 1.1);
      }
      syncHud();
    }

    syncOrder();
    syncHud();
    fbCard(true, '서빙 완료!',
      (kind === 'merge' ? '같은 항끼리 정확히 합쳤어요.' : (R.d.out ? R.d.out + ' — 정답이에요.' : '정답이에요.')) +
      ' 🪙 주문값 ' + price + ' + 팁 ' + tip + ' = ' + gain + '코인');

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
        if (el.hud_fever) el.hud_fever.classList.remove('on', 'ending');
      } else if (el.hud_fever) {
        /* 피버 남은 시간을 배지 게이지(--ff)로, 마지막 1.5초는 깜빡여 알린다 */
        var ffr = clamp(S.fever / 5.5, 0, 1);
        if (Math.abs(ffr - (S._ff || 0)) > 0.015) {
          S._ff = ffr;
          el.hud_fever.style.setProperty('--ff', ffr.toFixed(3));
        }
        el.hud_fever.classList.toggle('ending', S.fever <= 1.5);
      }
    }
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 3);
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 2.2);
    if (S.ovenHot > 0) S.ovenHot = Math.max(0, S.ovenHot - dt * 1.4);
    if (S.boss && S.boss.hit > 0) S.boss.hit = Math.max(0, S.boss.hit - dt * 2);

    /* 영역 E — 반응 타이머 · 배너 · 보스 상태 */
    var rx = rxState();
    if (rx) {
      if (rx.t > 0) { rx.t -= dt; if (rx.t <= 0) rx.mood = 'idle'; }
      if (rx.bubbleT > 0) rx.bubbleT -= dt;
      if (S.fever > 0 && !RM) { /* 피버 동안 셰프 발밑에서 불꽃이 계속 오른다 */
        rx.emit -= dt;
        if (rx.emit <= 0) {
          rx.emit = 0.14;
          var fcp = chefPoint();
          emitFx(fcp.x + (Math.random() - 0.5) * fcp.ch * 0.55, fcp.y - fcp.ch * 0.12, 2, 'flame', ['#ffc53d', '#ff9f43', '#ffe681']);
        }
      }
    }
    if (S.banner) { S.banner.t += dt; if (S.banner.t >= S.banner.dur) S.banner = null; }
    if (S.boss) {
      var bo = S.boss;
      if (bo.intro > 0) bo.intro = Math.max(0, bo.intro - dt * 1.35);
      if (bo.taunt > 0) bo.taunt = Math.max(0, bo.taunt - dt * 1.6);
      if (bo.speechT > 0) bo.speechT -= dt;
      if (bo.dead) bo.deadT = (bo.deadT || 0) + dt;
      if (bo.hpShow === undefined) bo.hpShow = bo.hp;
      bo.hpShow += (bo.hp - bo.hpShow) * Math.min(1, dt * 6); /* HP바 잔상 */
      if (bo.enraged && !bo.dead && !RM) { /* 분노 증기 */
        bo.emit = (bo.emit || 0) - dt;
        if (bo.emit <= 0) {
          bo.emit = 0.22;
          var bp = A.iu(A.anchor().boss[0], A.anchor().boss[1]);
          emitFx(bp.x + (Math.random() - 0.5) * 44, bp.y - view.h * 0.17, 2, 'drop', ['#cfd8e6', '#ffffff']);
        }
      }
    }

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
    /* scale 칩 벨트 속도(기존 곡선 유지). pick은 pickBeltSpeed 곡선을 쓴다. */
    var beltSpeed = G.W * 0.20 * (S.speed || 1);
    if (mode !== 'campaign') beltSpeed = G.W * (0.18 + Math.min(0.16, S.t * 0.0022)) * (S.speed || 1);
    if (QA_FREEZE) beltSpeed = 0;
    else if (QA_SLOW) beltSpeed *= 0.25;
    var pickSpeed = R.d.k === 'pick' ? pickBeltSpeed(G) : 0;
    if (R.d.k === 'pick') R.beltSpeedNow = pickSpeed;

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
        if (it.state === 'return' && it.ret) {
          var rk = Math.min(1, (it.ret.t += dt / 0.38));
          var re = 1 - Math.pow(1 - rk, 3);
          it.x = it.ret.fx + (it.ret.tx - it.ret.fx) * re;
          it.y = it.ret.fy + (it.ret.ty - it.ret.fy) * re - Math.sin(rk * Math.PI) * 22;
          it.alpha = it.cool > 0 ? 0.35 : 1;
          if (rk >= 1) { it.state = 'belt'; it.x = it.ret.tx; it.y = it.ret.ty; it.ret = null; }
          return;
        }
        if (it.state !== 'belt') return;
        if (R.d.k === 'pick') {
          /* 한 번만 지나간다 — 왼쪽 출구를 빠져나가면 돌아오지 않는다 */
          it.off -= (pickSpeed * dt) / G.W;
          it.x = it.off * G.W;
          it.y = G.beltY;
          it.alpha = 1;
          if (it.x + it.w / 2 < -4) {
            it.state = 'gone';
            it.passed = true;
            if (it.ok) missPick(it);
            else if (!R.done) addText(30, G.beltY - G.chipH * 0.78, '통과 ✓', '#7d8da6', 12);
          }
          return;
        }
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
        if (b.t >= (b.pan ? 0.34 : 0.24)) {
          /* 명중 */
          var chip = b.chip;
          var step = R.d.steps[R.step];
          R.cur = { l: step.l, r: step.r };
          R.step++;
          sc.tilt = (Math.random() > 0.5 ? 1 : -1) * 0.05;
          sc.flash = 1;
          S.shake = Math.max(S.shake, 0.5);
          burst(sc.x, sc.y + sc.w * 0.14, 10, ['#ffd166', '#fff3c4'], 0.9);
          if (S.fever <= 0) chefReact('nod', '', 0.4); /* 역연산 명중에 작게 끄덕인다 */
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
        if (t.state === 'bounce' && t.bounce) {
          var bk = Math.min(1, (t.bounce.t += dt / 0.42));
          /* easeOutBack — 제자리를 살짝 지나쳤다가 튕겨 앉는다 */
          var be = 1 + 2.2 * Math.pow(bk - 1, 3) + 1.2 * Math.pow(bk - 1, 2);
          t.x = t.bounce.fx + (t.hx - t.bounce.fx) * be;
          t.y = t.bounce.fy + (t.hy - t.bounce.fy) * be - Math.sin(bk * Math.PI) * t.bounce.hop;
          if (bk >= 1) { t.state = 'bench'; t.x = t.hx; t.y = t.hy; t.bounce = null; }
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
      p.vy += 620 * (p.g === undefined ? 1 : p.g) * dt; /* 하트·불꽃은 떠오른다 */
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
    var prevComboT = S.combo;
    S.combo = 0;
    if (S.fever > 0) { S.fever = 0; document.body.classList.remove('fever'); }
    if (el.hud_fever) el.hud_fever.classList.remove('on', 'ending');
    if (prevComboT >= 2) comboPop(prevComboT + ' 콤보 끊김…', 'break');
    chefReact('oops', '시간 초과! 다음 주문 가자!', 1.1);
    if (S.boss && !S.boss.dead) { S.boss.taunt = 1; bossSay('시간이 다 됐군, 후후!', 1.5); }
    run.misses[R.d.code] = (run.misses[R.d.code] || 0) + 1;
    run.total++;
    var st = stageStat();
    if (st) st.total++;
    if (S.shop) S.shop.flash = { round: R, kind: 'timeout' };
    R.done = true;
    syncOrder();
    syncShop();
    hurt();
    if (screen === 'play') {
      showWrongCard(R.d.code, '시간 초과 — 고르지 못함', R.d.out, function () { nextRound(); });
    } else {
      later(1400, function () { nextRound(); });
    }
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
    drawShopGrowth(G);

    /* 오븐 불빛 */
    var an = A.anchor();
    var ov = A.iu(an.oven[0], an.oven[1]);
    var hot = 0.45 + (S ? S.ovenHot : 0) * 0.9;
    if (!(S && S.boss)) A.ovenGlow(ctx, ov.x, ov.y, Math.min(W, H) * (view.tall ? 0.17 : 0.20), hot, S ? S.t : 0);

    /* 보스 */
    if (S && S.boss && (!S.boss.dead || (S.boss.deadT || 0) < 1.0)) drawBoss(); /* 격파 후 1초 가라앉는 잔상 */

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
    /* 피버 테두리 — 이중 프레임 + 가장자리 비네트 + 모서리 불꽃 점 */
    if (S && S.fever > 0) {
      ctx.save();
      var pulse = RM ? 0.5 : 0.5 + 0.5 * Math.sin(S.t * 8);
      var vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.34, W / 2, H / 2, Math.max(W, H) * 0.72);
      vg.addColorStop(0, 'rgba(255,170,40,0)');
      vg.addColorStop(1, 'rgba(255,140,30,' + (0.10 + 0.10 * pulse) + ')');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,197,61,' + (0.45 + 0.35 * pulse) + ')';
      ctx.lineWidth = 7;
      ctx.strokeRect(3.5, 3.5, W - 7, H - 7);
      ctx.strokeStyle = 'rgba(224,83,154,' + (0.28 + 0.28 * (1 - pulse)) + ')';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(10, 10, W - 20, H - 20);
      if (!RM) {
        ctx.fillStyle = 'rgba(255,220,140,0.95)';
        for (var ci = 0; ci < 14; ci++) {
          var cph = (S.t * 0.55 + ci / 14) % 1; /* 테두리를 도는 불꽃 점 */
          var per = 2 * (W + H), dd = cph * per, fx2, fy2;
          if (dd < W) { fx2 = dd; fy2 = 4; }
          else if (dd < W + H) { fx2 = W - 4; fy2 = dd - W; }
          else if (dd < 2 * W + H) { fx2 = W - (dd - W - H); fy2 = H - 4; }
          else { fx2 = 4; fy2 = H - (dd - 2 * W - H); }
          ctx.beginPath();
          ctx.arc(fx2, fy2, 2.6 + 1.6 * Math.sin(S.t * 10 + ci * 2.1), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    /* 스테이지 전환 배너 — 가장 위에 */
    if (S && S.banner) drawBanner();
    ctx.restore();
  }

  /* 말풍선 — (cx, topY)는 말풍선 아래쪽 중심, 꼬리는 (tailX, tailY)를 가리킨다 */
  function drawBubble(cx, topY, text, kind, tailX, tailY) {
    if (!text) return;
    var fs = clamp(view.w * 0.033, 11, 15);
    ctx.save();
    ctx.font = A.fontStr(fs, 900);
    var tw = ctx.measureText(text).width;
    var bw2 = Math.min(view.w * 0.66, tw + fs * 1.7);
    var bh2 = fs + 15;
    var x = clamp(cx - bw2 / 2, 6, Math.max(6, view.w - bw2 - 6));
    var y = Math.max(6, topY - bh2);
    var border = kind === 'boss' ? 'rgba(160,80,200,0.65)' : 'rgba(224,163,0,0.7)';
    /* 꼬리 */
    var txp = clamp(tailX === undefined ? cx : tailX, x + 12, x + bw2 - 12);
    ctx.beginPath();
    ctx.moveTo(txp - 7, y + bh2 - 2);
    ctx.lineTo(txp + 7, y + bh2 - 2);
    ctx.lineTo(tailX === undefined ? cx : tailX, tailY === undefined ? topY + 8 : tailY);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.stroke();
    /* 몸통 */
    A.roundRect(ctx, x, y, bw2, bh2, bh2 * 0.42);
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.stroke();
    ctx.fillStyle = kind === 'boss' ? '#6b2d8f' : '#8a6100';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + bw2 / 2, y + bh2 / 2 + 1);
    ctx.restore();
  }

  /* 스테이지 전환 배너 — 슬라이드인 리본 + 킥커/제목/부제, 입력은 막지 않는다 */
  function drawBanner() {
    var b = S.banner, W = view.w, H = view.h;
    var k = clamp(b.t / b.dur, 0, 1);
    var alpha = k < 0.14 ? k / 0.14 : (k > 0.76 ? Math.max(0, (1 - k) / 0.24) : 1);
    var slide = RM ? 0 : (1 - Math.min(1, k / 0.20)) * -W * 0.07;
    var bossKind = b.kind === 'boss';
    var bh3 = clamp(H * 0.135, 66, 108);
    var cy = H * 0.30;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(slide, 0);
    var g = ctx.createLinearGradient(0, 0, W, 0);
    if (bossKind) {
      g.addColorStop(0, 'rgba(90,30,120,0)');
      g.addColorStop(0.18, 'rgba(90,30,120,0.88)');
      g.addColorStop(0.82, 'rgba(140,40,110,0.88)');
      g.addColorStop(1, 'rgba(140,40,110,0)');
    } else {
      g.addColorStop(0, 'rgba(255,248,230,0)');
      g.addColorStop(0.18, 'rgba(255,248,230,0.94)');
      g.addColorStop(0.82, 'rgba(255,240,205,0.94)');
      g.addColorStop(1, 'rgba(255,240,205,0)');
    }
    ctx.fillStyle = g;
    ctx.fillRect(-W * 0.08, cy - bh3 / 2, W * 1.16, bh3);
    ctx.fillStyle = bossKind ? 'rgba(255,143,163,0.9)' : 'rgba(224,163,0,0.75)';
    ctx.fillRect(-W * 0.08, cy - bh3 / 2, W * 1.16, 2.5);
    ctx.fillRect(-W * 0.08, cy + bh3 / 2 - 2.5, W * 1.16, 2.5);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var kickFs = clamp(W * 0.028, 10, 13);
    ctx.font = A.fontStr(kickFs, 900);
    ctx.fillStyle = bossKind ? '#ffd0d9' : '#c48d00';
    ctx.fillText(bossKind ? '⚠ 보스 주문' : '스테이지 시작', W / 2, cy - bh3 * 0.30);
    var titleFs = clamp(W * 0.058, 20, 36);
    ctx.font = A.fontStr(titleFs, 900);
    while (ctx.measureText(b.title).width > W * 0.92 && titleFs > 14) {
      titleFs -= 2;
      ctx.font = A.fontStr(titleFs, 900);
    }
    ctx.fillStyle = bossKind ? '#ffffff' : '#22314a';
    ctx.fillText(b.title, W / 2, cy + bh3 * 0.02);
    if (b.sub) {
      var subFs = clamp(W * 0.031, 11, 15);
      ctx.font = A.fontStr(subFs, 700);
      while (ctx.measureText(b.sub).width > W * 0.92 && subFs > 9) {
        subFs -= 1;
        ctx.font = A.fontStr(subFs, 700);
      }
      ctx.fillStyle = bossKind ? 'rgba(255,230,240,0.92)' : '#4f6484';
      ctx.fillText(b.sub, W / 2, cy + bh3 * 0.33);
    }
    ctx.restore();
  }

  /* 공방 성장 시각화 — 레벨이 오를수록 캔버스 장식이 쌓인다(아트 파일은 그대로).
     칩·조리대·저울보다 먼저 그려서 플레이 요소를 가리지 않는다. */
  function drawShopGrowth(G) {
    if (!S || !S.shop || S.shop.level < 2) return;
    var lv = S.shop.level, W = G.W, H = G.H, t = S.t;
    ctx.save();
    /* Lv.2+ 전구 줄 — 천장에 늘어진 가랜드 */
    var bulbCols = ['#ffc53d', '#ff8fa3', '#8fd8c9', '#7ec8ff', '#c9a7ff'];
    var rows = lv >= 5 ? 2 : 1;
    for (var row = 0; row < rows; row++) {
      var y0 = 4 + row * Math.max(14, H * 0.028);
      var sag = Math.max(12, H * (row ? 0.030 : 0.040));
      ctx.strokeStyle = 'rgba(120,90,40,0.35)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-4, y0);
      ctx.quadraticCurveTo(W / 2, y0 + sag * 2, W + 4, y0);
      ctx.stroke();
      var n = Math.max(7, Math.round(W / 46));
      for (var i = 0; i <= n; i++) {
        var u = i / n;
        var bx = u * W;
        var by = y0 + 4 * u * (1 - u) * sag + 3; /* 2차 베지어 곡선 위의 점 */
        var tw = 0.72 + 0.28 * Math.sin(t * 3 + i * 1.7 + row * 2);
        ctx.save();
        ctx.globalAlpha = tw;
        ctx.fillStyle = bulbCols[(i + row * 2) % bulbCols.length];
        ctx.beginPath();
        ctx.arc(bx, by, Math.max(2.6, W * 0.006), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    /* Lv.3+ 간판 — 오븐 위쪽 벽에 걸린 나무 간판 */
    if (lv >= 3) {
      var sw = clamp(W * 0.24, 84, 150), sh = clamp(H * 0.052, 24, 36);
      var sx = Math.max(8, W * 0.035), sy = Math.max(26, H * 0.055);
      A.softShadow(ctx, sx + sw / 2, sy + sh + 4, sw * 0.46, 5, 0.18);
      A.roundRect(ctx, sx, sy, sw, sh, 9);
      var sg = ctx.createLinearGradient(0, sy, 0, sy + sh);
      sg.addColorStop(0, lv >= 5 ? '#ffe9a8' : '#fff6dd');
      sg.addColorStop(1, lv >= 4 ? '#ffd98a' : '#ffe9bd');
      ctx.fillStyle = sg;
      ctx.fill();
      ctx.lineWidth = lv >= 4 ? 2.6 : 1.8;
      ctx.strokeStyle = lv >= 4 ? 'rgba(196,141,0,0.85)' : 'rgba(180,130,50,0.55)';
      ctx.stroke();
      ctx.font = A.fontStr(clamp(sh * 0.44, 11, 16), 900);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#8a6100';
      ctx.fillText((lv >= 5 ? '👑 ' : '') + '수식 공방 Lv.' + lv, sx + sw / 2, sy + sh * 0.68);
    }
    /* Lv.4+ 화분 — 아래 양쪽 모서리(벨트 칩이 위로 지나간다) */
    if (lv >= 4) {
      [W * 0.045, W * 0.955].forEach(function (px) {
        var pw = clamp(W * 0.055, 22, 40), ph = pw * 0.78, py = H - 4;
        ctx.fillStyle = '#5fae5f';
        [[-0.30, -1.15, 0.34], [0, -1.45, 0.40], [0.30, -1.15, 0.34]].forEach(function (leaf) {
          ctx.beginPath();
          ctx.arc(px + leaf[0] * pw, py - ph + leaf[1] * pw * 0.55, pw * leaf[2], 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.fillStyle = '#d97b4f';
        ctx.beginPath();
        ctx.moveTo(px - pw / 2, py - ph);
        ctx.lineTo(px + pw / 2, py - ph);
        ctx.lineTo(px + pw * 0.36, py);
        ctx.lineTo(px - pw * 0.36, py);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#b95f36';
        ctx.fillRect(px - pw / 2, py - ph, pw, Math.max(3, ph * 0.18));
      });
    }
    /* Lv.5 반짝이 */
    if (lv >= 5) {
      for (var s = 0; s < 10; s++) {
        var ph2 = t * 1.6 + s * 2.39;
        var gx = W * (0.06 + 0.88 * ((s * 0.37) % 1));
        var gy = H * (0.08 + 0.30 * ((s * 0.53) % 1)) + Math.sin(ph2) * 4;
        ctx.save();
        ctx.globalAlpha = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(ph2 * 2));
        ctx.fillStyle = '#ffd166';
        var r = Math.max(2.4, W * 0.005);
        ctx.beginPath();
        ctx.moveTo(gx, gy - r * 1.8); ctx.lineTo(gx + r * 0.55, gy);
        ctx.lineTo(gx, gy + r * 1.8); ctx.lineTo(gx - r * 0.55, gy);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawChef(G) {
    var ch = G.H * (view.tall ? 0.17 : 0.34);
    var cw = A.spr.chef.ok ? ch * A.spr.chef.w / A.spr.chef.h : ch * 0.78;
    var rx = S ? rxState() : null;
    var mood = rx ? rx.mood : 'idle';
    var k = (rx && rx.dur > 0) ? clamp(rx.t / rx.dur, 0, 1) : 0; /* 1→0 */
    var feverOn = !!(S && S.fever > 0);
    var pop = (mood === 'happy' || mood === 'cheer') ? Math.sin((1 - k) * Math.PI) : 0;
    var bob = RM ? 0 : Math.sin((S ? S.t : 0) * (feverOn ? 7 : 2.2)) * ch * (feverOn ? 0.020 : 0.012);
    var jump = RM ? 0 : pop * ch * 0.14;
    var shakeX = (!RM && mood === 'oops' && rx) ? Math.sin(rx.t * 46) * ch * 0.035 * k : 0;
    var tilt = 0;
    if (!RM) {
      if (mood === 'oops' && rx) tilt = Math.sin(rx.t * 30) * 0.07 * k;
      else if (mood === 'happy' || mood === 'cheer') tilt = Math.sin((1 - k) * Math.PI * 2) * 0.05;
      else if (mood === 'nod') tilt = Math.sin((1 - k) * Math.PI) * 0.06;
      else if (feverOn) tilt = Math.sin(S.t * 7) * 0.03;
    }
    var sq = RM ? 0 : pop * 0.10 + (mood === 'nod' ? Math.sin((1 - k) * Math.PI) * 0.05 : 0);
    var px = G.chef.x + shakeX, py = G.chef.y + ch * 0.10;
    ctx.save();
    if (feverOn) { /* 피버 오라 */
      var aura = ctx.createRadialGradient(px, py - ch * 0.45, ch * 0.08, px, py - ch * 0.45, ch * 0.78);
      aura.addColorStop(0, 'rgba(255,220,140,' + (RM ? 0.35 : 0.34 + 0.16 * Math.sin(S.t * 9)) + ')');
      aura.addColorStop(1, 'rgba(255,170,40,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(px, py - ch * 0.45, ch * 0.78, 0, Math.PI * 2);
      ctx.fill();
    }
    A.softShadow(ctx, px, py, cw * 0.30 * (1 - pop * 0.28), ch * 0.045, 0.20);
    if (A.spr.chef.ok) {
      ctx.translate(px, py - jump + bob);
      ctx.rotate(tilt);
      ctx.scale(1 - sq * 0.6, 1 + sq); /* 스쿼시-스트레치, 발밑 기준 */
      ctx.drawImage(A.spr.chef.im, -cw / 2, -ch, cw, ch);
    }
    ctx.restore();
    /* 머리 위 표정 기호 — 스프라이트를 건드리지 않는 절차적 표정 */
    if (rx && rx.t > 0 && mood !== 'idle' && mood !== 'nod') {
      var glyph = mood === 'oops' ? '!' : (mood === 'fever' ? '★' : '♥');
      var gcol = mood === 'oops' ? '#e2576f' : (mood === 'fever' ? '#e0539a' : '#ff8fa3');
      var gfs = ch * (0.20 + 0.10 * Math.sin((1 - k) * Math.PI));
      ctx.save();
      ctx.font = A.fontStr(Math.max(15, gfs), 900);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 4;
      var gy = py - ch - jump + bob - ch * 0.10;
      ctx.strokeText(glyph, px + cw * 0.34, gy);
      ctx.fillStyle = gcol;
      ctx.fillText(glyph, px + cw * 0.34, gy);
      ctx.restore();
    }
    if (rx && rx.bubble && rx.bubbleT > 0) {
      drawBubble(px, py - ch - jump + bob - ch * 0.16, rx.bubble, 'chef', px, py - ch - jump + bob - 2);
    }
  }

  function drawBoss() {
    var bo = S.boss;
    var an = A.anchor();
    var p = A.iu(an.boss[0], an.boss[1]);
    var bh = view.h * (view.tall ? 0.205 : 0.30);
    var bw = A.spr.boss.ok ? bh * A.spr.boss.w / A.spr.boss.h : bh * 1.11;
    var hit = bo.hit || 0;
    /* 등장: 위에서 떨어져 착지, 도발: 가운데로 런지, 분노: 빠른 흔들림, 격파: 가라앉음 */
    var introY = (!RM && bo.intro > 0) ? -Math.pow(bo.intro, 2) * bh * 1.05 : 0;
    var lunge = (!RM && bo.taunt > 0) ? Math.sin((1 - bo.taunt) * Math.PI) * view.w * 0.030 : 0;
    var sway = RM ? 0 : Math.sin(S.t * (bo.enraged ? 5.2 : 1.8)) * bh * (bo.enraged ? 0.016 : 0.008);
    var shake = RM ? 0 : hit * 7;
    var dx = (Math.random() - 0.5) * shake + lunge;
    var deadK = bo.dead ? clamp((bo.deadT || 0) / 1.0, 0, 1) : 0;
    var sinkY = deadK * bh * 0.30;
    var sq = RM ? 0 : hit * 0.12;
    ctx.save();
    if (bo.dead) ctx.globalAlpha = Math.max(0, 1 - deadK);
    if (bo.enraged && !bo.dead) { /* 분노 오라 */
      var aura = ctx.createRadialGradient(p.x, p.y - bh * 0.45, bh * 0.10, p.x, p.y - bh * 0.45, bh * 0.85);
      aura.addColorStop(0, 'rgba(255,110,130,' + (RM ? 0.30 : 0.28 + 0.15 * Math.sin(S.t * 7)) + ')');
      aura.addColorStop(1, 'rgba(200,60,110,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(p.x, p.y - bh * 0.45, bh * 0.85, 0, Math.PI * 2);
      ctx.fill();
    }
    A.softShadow(ctx, p.x, p.y + bh * 0.02, bw * 0.34, bh * 0.05, 0.24);
    if (A.spr.boss.ok) {
      ctx.save();
      ctx.translate(p.x + dx, p.y + introY + sway + sinkY);
      ctx.rotate((RM ? 0 : hit * Math.sin(S.t * 60) * 0.03) + deadK * 0.38);
      ctx.scale((1 + sq) * (1 - deadK * 0.14), (1 - sq) * (1 - deadK * 0.14));
      if (hit > 0.55 && !bo.dead) { try { ctx.filter = 'brightness(1.9) saturate(0.35)'; } catch (e) {} }
      ctx.drawImage(A.spr.boss.im, -bw / 2, -bh * 0.92, bw, bh);
      try { ctx.filter = 'none'; } catch (e) {}
      ctx.restore();
    }
    if (!bo.dead) {
      /* HP 바 — 실제 HP(그라데이션) 위에 잔상(hpShow, 연분홍)이 뒤따라 줄어든다 */
      var wbar = bw * 0.86 * (1 + hit * 0.06), hbar = Math.max(6, bh * 0.045);
      var bx = p.x - wbar / 2, by = p.y - bh * 0.98 - hbar * 2.2 + introY;
      A.roundRect(ctx, bx, by, wbar, hbar, hbar / 2);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fill();
      ctx.strokeStyle = bo.enraged ? 'rgba(200,50,80,0.65)' : 'rgba(120,60,140,0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      var frac = bo.max ? clamp(bo.hp / bo.max, 0, 1) : 0;
      var fracShow = bo.max ? clamp((bo.hpShow === undefined ? bo.hp : bo.hpShow) / bo.max, 0, 1) : 0;
      if (fracShow > frac) {
        A.roundRect(ctx, bx + 1.5, by + 1.5, Math.max(0, (wbar - 3) * fracShow), hbar - 3, (hbar - 3) / 2);
        ctx.fillStyle = 'rgba(255,170,190,0.85)';
        ctx.fill();
      }
      A.roundRect(ctx, bx + 1.5, by + 1.5, Math.max(0, (wbar - 3) * frac), hbar - 3, (hbar - 3) / 2);
      var g = ctx.createLinearGradient(bx, 0, bx + wbar, 0);
      if (bo.enraged) { g.addColorStop(0, '#ff8fa3'); g.addColorStop(1, '#e2576f'); }
      else { g.addColorStop(0, '#c86bd8'); g.addColorStop(1, '#7a4ee0'); }
      ctx.fillStyle = g;
      ctx.fill();
      /* 남은 접시 표시 */
      ctx.font = A.fontStr(Math.max(10, hbar * 1.5), 900);
      ctx.textAlign = 'center';
      ctx.fillStyle = bo.enraged ? 'rgba(180,40,70,0.9)' : 'rgba(80,40,90,0.75)';
      ctx.fillText('남은 주문 ' + bo.hp + (bo.enraged ? ' · 분노!' : ''), p.x, by - hbar * 0.9);
    }
    ctx.restore();
    /* 보스 말풍선 — 스프라이트 오른쪽 옆에 붙여 HP바와 겹치지 않게 */
    if (bo.speech && bo.speechT > 0) {
      drawBubble(p.x + bw * 0.78, p.y - bh * 0.58 + introY + sinkY, bo.speech, 'boss',
        p.x + bw * 0.30, p.y - bh * 0.52 + introY + sinkY);
    }
  }

  function drawBelt(G) {
    if (R.d.k === 'pick' && !R.done) {
      /* 왼쪽 출구 — 정답이 여기를 빠져나가면 주문 실패 */
      ctx.save();
      var pulse = 0.35 + 0.20 * Math.sin((S ? S.t : 0) * 5);
      ctx.fillStyle = 'rgba(226,87,111,' + pulse.toFixed(3) + ')';
      ctx.fillRect(0, G.beltY - G.chipH * 0.72, 7, G.chipH * 1.44);
      ctx.font = A.fontStr(10.5, 900);
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(194,67,94,0.92)';
      ctx.fillText('◀ 놓치면 실패', 11, G.beltY - G.chipH * 0.86);
      /* 아직 들어오지 않은 재료가 오른쪽에 남아 있으면 표시 */
      var waiting = R.belt.some(function (c) { return c.state === 'belt' && c.x - c.w / 2 > G.W; });
      if (waiting) {
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(125,141,166,0.95)';
        ctx.fillText('재료 오는 중 ‹‹', G.W - 8, G.beltY - G.chipH * 0.86);
      }
      ctx.restore();
    }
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
      var dragging = !!(R.drag && R.drag.t === it);
      A.chip(ctx, {
        x: it.x, y: it.y, w: it.w, h: it.h, label: it.label, size: it.size,
        tone: (R.d.k === 'scale' ? A.toneOf('×') : undefined),
        alpha: it.alpha,
        /* 출구에 가까워진 칩은 어느 칩이든 더 밝게 — 담을지 보낼지 지금 정해야 한다 */
        glow: dragging ? 1.5 : (it.cool > 0 ? 0 : (R.d.k === 'pick' && it.x < G.W * 0.24 ? 1.0 : 0.55)),
        pressed: dragging, scale: dragging ? 1.07 : 1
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
    /* 칩을 끄는 동안 양쪽 접시에 같은 칩이 미리 얹힌 모습으로 보인다 */
    if (R.drag && R.d.k === 'scale') {
      var pans = panCenters(), over = R.drag.overPan !== null && R.drag.overPan !== undefined;
      var panW = sc.w * 0.30;
      pans.forEach(function (pan) {
        ctx.save();
        ctx.setLineDash([6, 5]);
        ctx.lineWidth = over ? 3.5 : 2.5;
        ctx.strokeStyle = over ? '#1f9d63' : 'rgba(31,157,99,0.55)';
        ctx.beginPath();
        ctx.ellipse(pan.x, pan.y, panW * 0.60, Math.max(30, sc.w * 0.11), 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        A.chip(ctx, {
          x: pan.x, y: pan.y - sc.w * 0.055,
          w: Math.min(panW * 0.78, R.drag.t.w), h: R.drag.t.h * 0.80,
          label: R.drag.t.label, size: R.drag.t.size * 0.9,
          tone: A.toneOf('×'), alpha: over ? 0.96 : 0.55, glow: over ? 1.3 : 0.6
        });
      });
      if (over) {
        ctx.save();
        ctx.font = A.fontStr(Math.max(14, sc.w * 0.065), 900);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#1f7a3d';
        ctx.fillText('양쪽에 똑같이!', sc.x, sc.y - sc.w * 0.10);
        ctx.restore();
      }
    }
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
      if (b.pan) {
        var pk = Math.min(1, b.t / 0.34);
        var pe = 1 - Math.pow(1 - pk, 2);
        var psx = b.chip.sx !== undefined ? b.chip.sx : b.chip.x;
        var psy = b.chip.sy !== undefined ? b.chip.sy : b.chip.y;
        (panCenters() || []).forEach(function (pan) {
          var tx2 = pan.x, ty2 = pan.y - sc.w * 0.055;
          A.chip(ctx, {
            x: psx + (tx2 - psx) * pe,
            y: psy + (ty2 - psy) * pe - Math.sin(pe * Math.PI) * 34,
            w: b.chip.w * (1 - pe * 0.18), h: b.chip.h * (1 - pe * 0.18),
            label: b.chip.label, size: b.chip.size, tone: A.toneOf('×'),
            alpha: 1, glow: 1.25
          });
        });
        return;
      }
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
      ctx.fillStyle = p.color;
      var r = p.r * (0.5 + (1 - k2) * 0.7);
      if (p.shape === 'heart') { /* 셰프 기쁨 하트 */
        ctx.rotate(Math.sin(p.spin) * 0.35);
        ctx.beginPath();
        ctx.moveTo(0, r * 0.95);
        ctx.bezierCurveTo(-r * 1.45, -r * 0.05, -r * 0.72, -r * 1.15, 0, -r * 0.38);
        ctx.bezierCurveTo(r * 0.72, -r * 1.15, r * 1.45, -r * 0.05, 0, r * 0.95);
        ctx.fill();
      } else if (p.shape === 'drop') { /* 당황 땀방울 · 분노 증기 */
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.35);
        ctx.quadraticCurveTo(r * 0.95, r * 0.15, 0, r * 0.95);
        ctx.quadraticCurveTo(-r * 0.95, r * 0.15, 0, -r * 1.35);
        ctx.fill();
      } else if (p.shape === 'flame') { /* 피버 불꽃 */
        var fl = 1 + Math.sin(p.spin * 3) * 0.22;
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.7 * fl);
        ctx.quadraticCurveTo(r * 0.95, -r * 0.2, r * 0.55, r * 0.75);
        ctx.quadraticCurveTo(0, r * 1.15, -r * 0.55, r * 0.75);
        ctx.quadraticCurveTo(-r * 0.95, -r * 0.2, 0, -r * 1.7 * fl);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,243,196,0.9)';
        ctx.beginPath();
        ctx.arc(0, r * 0.35, r * 0.42, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'spark') { /* 보스 피격 스파크 */
        ctx.rotate(p.spin);
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.9); ctx.lineTo(r * 0.38, 0); ctx.lineTo(0, r * 1.9); ctx.lineTo(-r * 0.38, 0);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.rotate(p.spin);
        ctx.beginPath();
        ctx.moveTo(0, -r); ctx.lineTo(r * 0.7, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.7, 0);
        ctx.closePath();
        ctx.fill();
      }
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
    if (el.hud_score._v !== undefined && S.score > el.hud_score._v) {
      el.hud_score.classList.remove('bump'); void el.hud_score.offsetWidth; el.hud_score.classList.add('bump');
    }
    el.hud_score._v = S.score;
    el.hud_fever.classList.toggle('on', S.fever > 0);
    el.hud_fever.classList.toggle('ending', S.fever > 0 && S.fever <= 1.5);
    /* 콤보 필 — 2연속부터 보이고, 피버까지 남은 횟수/피버 상태를 함께 알린다 */
    if (el.hud_combo) {
      if (S.combo >= 2) {
        el.hud_combo.textContent = (S.fever > 0 ? '🔥 ' : '') + '×' + S.combo + ' 콤보' +
          (S.combo === 2 && S.fever <= 0 ? ' · 피버까지 1' : '');
        el.hud_combo.className = 'combo-pill on' + (S.fever > 0 ? ' fever' : '');
        if (el.hud_combo._c !== S.combo) {
          el.hud_combo._c = S.combo;
          el.hud_combo.classList.remove('bump'); void el.hud_combo.offsetWidth; el.hud_combo.classList.add('bump');
        }
      } else {
        el.hud_combo.className = 'combo-pill';
        el.hud_combo._c = S.combo;
      }
    }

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

    syncShop();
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
          var left = R.tokens.filter(function (t) { return t.state !== 'gone'; }).length;
          rows += '<div class="pk-f"><b>' + left + '개</b><em>남은 항 · 순서 자유</em></div>';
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
        '<div class="pk-stat"><span>최대 콤보</span><b>' + (S.maxCombo || 0) + '</b></div>' +
        '<div class="pk-stat"><span>공방</span><b>Lv.' + (S.shop ? S.shop.level : 1) + '</b></div>' +
        '<div class="pk-stat"><span>누적 코인</span><b>🪙' + (S.shop ? S.shop.coins : 0) + '</b></div>';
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
      '<div><span>최대 콤보</span><b>' + S.maxCombo + '</b></div>' +
      '<div><span>공방 성장</span><b>Lv.' + (S.shop ? S.shop.level : 1) + '<em>🪙' + (S.shop ? S.shop.coins : 0) + '</em></b></div>';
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
    rememberShopBest();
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
    if (save.shopBest && (save.shopBest.level > 1 || save.shopBest.coins > 0)) {
      parts.push('공방 <b>Lv.' + save.shopBest.level + '</b> · 🪙' + save.shopBest.coins);
    }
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
      save = { version: VER, stage: 0, cleared: false, best: {}, timeattack: {}, endless: {}, misses: {}, shopBest: { coins: 0, level: 1 }, updatedAt: '' };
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
    if (el.wrong_ok) {
      el.wrong_ok.addEventListener('pointerdown', function (e) { e.preventDefault(); confirmWrong(); });
      el.wrong_ok.addEventListener('click', function () { confirmWrong(); });
    }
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
    syncPatience();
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
    return { screen: screen, mode: mode, view: view, S: S, R: R, map: A.map, tall: A.tallMode, mergePlan: mergePlan, panAt: panAt, panCenters: panCenters };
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
