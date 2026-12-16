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
  /* [C4] 저장 복원 방어 — 공통 merge는 typeof만 검사하므로 stage=2.5(STAGES[2.5]=undefined로
     enterStage에서 예외), 음수·소수 점수, 문자열 misses(누적 시 문자열 결합→리포트 NaN)가
     옛 버전·손상된 저장값에서 그대로 들어올 수 있다. 읽을 때마다 범위를 강제한다. */
  function sanitizeSave() {
    if (!save || typeof save !== 'object' || Array.isArray(save)) save = JSON.parse(JSON.stringify(DEFAULTS));
    function num(v, lo, hi) { return (typeof v === 'number' && isFinite(v)) ? Math.min(hi, Math.max(lo, v)) : lo; }
    save.stage = Math.floor(num(save.stage, 0, 4));
    save.cleared = !!save.cleared;
    ['best', 'timeattack', 'endless', 'challenge'].forEach(function (k) {
      var r = save[k];
      if (!r || typeof r !== 'object' || Array.isArray(r)) r = save[k] = {};
      r.score = Math.floor(num(r.score, 0, 1e9));
      r.accuracy = num(r.accuracy, 0, 1);
      if (['S', 'A', 'B', 'C'].indexOf(r.grade) < 0) r.grade = '';
    });
    save.best.combo = Math.floor(num(save.best.combo, 0, 1e6));
    save.best.stage = Math.floor(num(save.best.stage, 0, 4));
    save.endless.waves = Math.floor(num(save.endless.waves, 0, 1e6));
    save.challenge.rounds = Math.floor(num(save.challenge.rounds, 0, 5));
    var misses = {};
    Object.keys(save.misses || {}).forEach(function (k) {
      var v = Math.floor(num(save.misses[k], 0, 1e6));
      if (v > 0) misses[k] = v;
    });
    save.misses = misses;
    if ([2, 3, 5, 7, 11].indexOf(save.lastPrime) < 0) save.lastPrime = 2;
  }
  sanitizeSave();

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
  /* 숫자 뒤 조사 — 끝자리 읽기의 받침으로 고른다(2=이·5=오 → 는/를/로, 3=삼 → 은/을/으로,
     7=칠·11=십일처럼 ㄹ 받침이면 으로가 아니라 로). 0=영·10=십·100=백은 모두 받침 쪽이라 끝자리로 충분하다. */
  var NUM_TAIL = [1, 2, 0, 1, 0, 0, 1, 2, 2, 0];   /* 0 없음 · 1 받침 · 2 ㄹ 받침 */
  function numTail(n) { var t = String(Math.abs(Math.round(n))); return NUM_TAIL[+t.charAt(t.length - 1)] || 0; }
  function josaEun(n) { return numTail(n) ? '은' : '는'; }
  function josaEul(n) { return numTail(n) ? '을' : '를'; }
  function comma(n) { return String(Math.round(fin(n, 0))).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  /* [A3] GCD/LCM 공통 언어 — 색만이 아니라 기호·한국어 이름·규칙을 모든 화면에서 같은 말로 쓴다.
     ∩(겹침)=최대공약수: 공통 소인수만, 적은 쪽 개수까지.
     ∪(합침)=최소공배수: 모든 소인수, 많은 쪽 개수까지. */
  /* [D5] 관계 메타는 상수 2개를 공유 — 수정 그리기마다 객체를 새로 만들지 않는다 */
  var REL_GCD = { en: 'GCD', ko: '최대공약수', mark: '∩', rule: '공통만 · 적은 쪽', pick: '적은 쪽', verb: '공통', col: '#9fe0ff', rgb: '96,208,255' };
  var REL_LCM = { en: 'LCM', ko: '최소공배수', mark: '∪', rule: '전부 · 많은 쪽', pick: '많은 쪽', verb: '전부 모으기', col: '#d8c9ff', rgb: '178,150,255' };
  function relMeta(kind) { return kind === 'gcd' ? REL_GCD : REL_LCM; }
  function relLabel(kind, a, b) { var m = relMeta(kind); return m.mark + ' ' + m.ko + ' ' + a + '·' + b; }
  function relFactorText(a, b) {
    return a + '=' + D.expo(D.factorize(a).f) + ' · ' + b + '=' + D.expo(D.factorize(b).f);
  }
  /* 지금 고른 소수의 개수를 두 수에서 나란히 비교 — 적은 쪽/많은 쪽 선택을 눈으로 확인한다 */
  function relCountText(kind, a, b, prime) {
    var ca = D.factorize(a).f[prime] || 0, cb = D.factorize(b).f[prime] || 0;
    var pickN = kind === 'gcd' ? Math.min(ca, cb) : Math.max(ca, cb);
    return '×' + prime + ' 개수 ' + ca + '/' + cb + ' → ' + relMeta(kind).pick + ' ' + pickN + '개';
  }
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
    el.introGoal = $('#intro-goal'); el.introHow = $('#btn-intro-how'); /* [B4] */
    el.titleFirst = $('#title-first'); el.firstHelp = $('#btn-first-help'); /* [B4] */
    el.introGo = $('#btn-intro-go'); el.introBack = $('#btn-intro-back');
    el.hudBadge = $('#hud-badge'); el.hudName = $('#hud-name');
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
    /* [C2] 전환 와이프·타이틀 로드맵·인트로 보스 칩·클리어 연출 요소 */
    el.wipe = $('#wipe'); el.wipeLabel = $('#wipe-label'); el.titleRoad = $('#title-road');
    el.introBoss = $('#intro-boss'); el.clearNextInfo = $('#clear-next-info'); el.clearConfetti = $('#clear-confetti');
    el.reportMount = $('#report-mount'); el.reportCert = $('#report-cert'); el.ribbon = $('#record-ribbon');
    el.reportBest = $('#report-best'); el.reportAgain = $('#btn-report-again');
    el.reportStage = $('#btn-report-stage'); el.reportHome = $('#btn-report-home'); el.teacher = $('#btn-teacher');
    el.help = $('#help'); el.helpClose = $('#btn-help-close');
    el.btnGuide = $('#btn-guide'); el.pauseGuide = $('#btn-pause-guide');
    el.helpScroll = $('#help-scroll'); el.helpStageH = $('#help-stage-h');
    el.helpStageName = $('#help-stage-name');
    el.helpStageRows = $('#help-stage-rows'); el.helpBlades = $('#help-blades'); el.helpMiss = $('#help-miss');
    el.helpMissH = $('#help-miss-h'); /* [B4] */
    el.helpSub = $('#help-sub');
    el.pause = $('#pause'); el.pauseMeta = $('#pause-meta');
    el.pauseResume = $('#btn-pause-resume'); el.pauseRestart = $('#btn-pause-restart'); el.pauseQuit = $('#btn-pause-quit');
    el.wrong = $('#wrong'); el.wrongK = $('#wrong-k'); el.wrongTitle = $('#wrong-title');
    el.wrongQ = $('#wrong-q'); el.wrongNote = $('#wrong-note'); el.wrongWork = $('#wrong-work'); el.wrongNext = $('#wrong-next');
    el.wrongOk = $('#btn-wrong-ok'); el.wrongCount = $('#wrong-count');
    el.toast = $('#toast');
    el.cvTitle = $('#cv-title');
    el.sideGuide = $('#side-guide'); el.sideGuideStage = $('#side-guide-stage');
    el.sideProgress = $('#side-progress'); el.sideRun = $('#side-run'); el.sideBlades = $('#side-blades');
  }

  var screen = 'title';
  /* [C2] 화면 전환 와이프 — 새 화면이 이미 깔린 뒤 패널이 라벨을 보여주고 쓸려 나간다.
     pointer-events:none이라 조작을 막지 않고, 모션 축소 설정에서는 아예 띄우지 않는다. */
  var wipeTimer = null;
  function playWipe(name) {
    if (!el.wipe || REDUCED) return;
    var label = '';
    if (name === 'intro' && S && S.stage) label = S.stage.badge + ' ' + S.stage.name;
    else if (name === 'clear') label = '스테이지 클리어!';
    else if (name === 'report') label = !S || S.mode === 'campaign' ? (S && S._interimReport ? '중간 리포트' : '수업 리포트') : modeLabel(S.mode) + ' 결과';
    else if (name === 'title') label = '소수 칼날 슬라이스';
    else return;
    el.wipe.setAttribute('data-kind', name);
    if (el.wipeLabel) el.wipeLabel.textContent = label;
    el.wipe.classList.remove('on');
    void el.wipe.offsetWidth;   /* 애니메이션 재시작 */
    el.wipe.classList.add('on');
    clearTimeout(wipeTimer);
    wipeTimer = setTimeout(function () { if (el.wipe) el.wipe.classList.remove('on'); }, 700);
  }
  function show(name) {
    screen = name;
    if (helpOpen) closeHelp();
    el.screens.forEach(function (s) { s.classList.toggle('on', s.getAttribute('data-screen') === name); });
    document.body.classList.toggle('playing', name === 'play');
    if (name !== 'play') { document.body.classList.remove('fever'); document.body.classList.remove('fever2'); }
    if (wrongState) closeWrongCard();
    /* [C4] 화면을 떠나면 진행 중 스와이프를 끊는다 — 종료 직후 손을 떼는 동작이
       리포트 저장 뒤에 톡 베기·다중 보너스로 점수를 바꾸거나, 다음 판으로
       cutIds가 넘어가던 문제. 피드도 다음 판에 잔상으로 뜨지 않게 닫는다. */
    if (name !== 'play') {
      stroke = null;
      if (el.cv) el.cv.classList.remove('grabbing');
      hideFeed();
    }
    if (name !== 'play' && el.pause) { paused = false; el.pause.classList.remove('on'); }
    if (name === 'play' && paused) { paused = false; if (el.pause) el.pause.classList.remove('on'); last = 0; }
    if (name === 'title') { resizeTitle(); refreshTitleBest(); }
    if (name === 'intro') focusEl(el.introGo);   /* [A5] 키보드 사용자가 Enter로 바로 출격 */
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
    playWipe(name);   /* [C2] 전환 연출 (조작 차단 없음) */
  }

  /* ---------------------------------------------------------------- pause */
  var paused = false;
  var helpOpen = false;
  /* [D] 모달(일시정지·도움말)을 열기 전 포커스 — 닫을 때 되돌린다 */
  var pauseReturnFocus = null, helpReturnFocus = null;
  function focusEl(elm) { if (elm) { try { elm.focus(); } catch (e) {} } }
  function restoreFocus(elm) {
    if (elm && document.contains(elm) && elm.offsetParent !== null) focusEl(elm);
  }
  function trapTab(e, box) {
    if (!box) return;
    var items = $$('button, a[href]', box).filter(function (b) { return b.offsetParent !== null; });
    if (!items.length) { e.preventDefault(); return; }
    var first = items[0], lastI = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); focusEl(lastI); }
    else if (!e.shiftKey && document.activeElement === lastI) { e.preventDefault(); focusEl(first); }
    else if (items.indexOf(document.activeElement) < 0) { e.preventDefault(); focusEl(first); }
  }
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
    if (S.mode === 'endless') bits.push('웨이브 ' + S.wave + ' · 완성 ' + (S.completed || 0) + '개');
    if (S.mode === 'challenge') bits.push('실수 1회면 끝 · 완성 ' + (S.completed || 0) + '개');
    if (S.mode === 'timeattack') bits.push('남은 시간 ' + Math.ceil(S.taLeft) + '초 · 완성 ' + (S.completed || 0) + '개');
    el.pauseMeta.textContent = bits.join(' · ');
    /* [A5] 나가기 목적지가 모드마다 다르다 — 캠페인=타이틀, 그 외=결과 리포트 */
    if (el.pauseQuit) el.pauseQuit.textContent = S.mode === 'campaign' ? '타이틀로 나가기' : '결과 보고 나가기';
  }
  function setPaused(on) {
    if (on) {
      if (!S || S.done || screen !== 'play' || !el.pause || wrongState) return;
      pauseText();
      pauseReturnFocus = document.activeElement;
      el.pause.classList.add('on');
      paused = true;
      focusEl(el.pauseResume);
      stroke = null;
      if (el.cv) el.cv.classList.remove('grabbing');
      SFX.play('click');
      if (SFX.bgm) SFX.bgm('pause');
    } else {
      if (!paused) return;
      paused = false;
      if (el.pause) el.pause.classList.remove('on');
      restoreFocus(pauseReturnFocus); pauseReturnFocus = null;
      last = 0;
      if (SFX.bgm) SFX.bgm('resume');
    }
  }

  /* -------------------------------------------------------------- viewport */
  var cv, ctx, W = 0, H = 0, DPR = 1;
  var shadowK = 1;            /* 프레임이 느리면 0으로 내려 shadowBlur 비용을 끈다 (frame에서 조절) */
  var bgGrad = null, bgGradKey = '';
  var REDUCED = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var TRAIL_LIFE = 0.3;       /* [C] 궤적 수명 — 이중 노화 제거 후 단일 기준(기존 실효 ~0.21초보다 길게) */
  var TC, TX, TW = 0, TH = 0, TDPR = 1;
  var bgRect = { x: 0, y: 0, w: 0, h: 0 };
  var cvRect = null; /* [D] 포인터 이동마다 getBoundingClientRect(레이아웃 조회)를 피하려 눌렀을 때 캐시 */
  var cvRectAt = 0;  /* [C3] 캐시가 오래되면(스크롤·레이아웃 이동) 이동 중에도 다시 잰다 */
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
    if (Math.abs(w - (sizeCabinet._w || 0)) < 0.5 && Math.abs(h - (sizeCabinet._h || 0)) < 0.5) { resizePlay(w, h); return; }
    sizeCabinet._w = w; sizeCabinet._h = h;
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
    var ndpr = Math.min(1.6, global.devicePixelRatio || 1);
    /* [D] 같은 크기면 캔버스 재할당(화면 지움+모트 재생성)을 건너뛴다 —
       resize·visualViewport·ResizeObserver가 겹쳐 울릴 때의 프레임 드랍 방지 */
    if (ctx && Math.round(w) === W && Math.round(h) === H && ndpr === DPR) return;
    DPR = ndpr;
    W = Math.round(w); H = Math.round(h);
    cvRect = null;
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
    if (!im || !im.naturalWidth) { bgRect = { x: 0, y: 0, w: W, h: H, _src: im, _cw: W, _ch: H }; return; }
    var s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
    var w = im.naturalWidth * s, h = im.naturalHeight * s;
    /* [D5] 어느 이미지·캔버스 크기 기준인지 함께 적어, 늦게 로드되거나 방향이 바뀌면 다시 맞춘다 */
    bgRect = { x: (W - w) / 2, y: (H - h) / 2, w: w, h: h, _src: im, _cw: W, _ch: H };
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

  /* [A4] 모드 안내 단일 출처 — 타이틀 카드·시작 토스트·프롬프트·도움말·사이드 패널이
     같은 규칙을 말하게 한다(예전엔 도움말/패널이 캠페인 스테이지 가이드를 그대로 보여줬다) */
  var MODE_GUIDE = {
    timeattack: {
      concept: '60초 동안 합성수를 최대한 완성하세요. <b>놓쳐도 하트는 줄지 않고</b> 콤보만 끊깁니다. 금빛 소수·1 수정은 베지 말고 통과시키면 보너스!',
      rows: [['합성수', '완성 보너스까지 노리기'], ['소수 · 1', '베지 말고 통과 +보너스'], ['놓치면', '하트 없음 · 콤보 초기화'], ['등급', 'B 4,000 · A 6,500 · S 9,000점']],
      prompt: '합성수만 베고 소수·1은 통과'
    },
    endless: {
      concept: '하트 3개로 버티세요. 합성수를 놓치면 하트 1개가 줄고, <b>16초마다 웨이브</b>가 올라 동시 수정 수와 속도가 늘어납니다. 금빛 소수·1은 통과 보너스!',
      rows: [['놓치면', '하트 1개 감소'], ['웨이브', '16초마다 속도·동시 수 ↑'], ['소수 · 1', '베지 말고 통과 +보너스'], ['등급', 'B 5,000 · A 8,000 · S 12,000점']],
      prompt: '놓치면 하트 −1 · 소수·1은 통과'
    },
    challenge: {
      concept: '함정만 모은 5라운드. <b>틀린 칼날·함정 베기·합성수 놓침 중 하나라도 하면 바로 끝</b>입니다. 금빛 소수·1은 통과시키고, 제곱수(25·49) 같은 합성수는 베세요.',
      rows: [['실수 1회', '바로 종료'], ['소수 · 1', '베지 말고 통과'], ['25 · 49', '제곱수도 합성수'], ['등급', '5라운드 완주해야 열림']],
      prompt: '실수 1회면 끝 · 소수·1은 통과'
    }
  };
  var CHALLENGE_TIPS = [
    '금빛 소수와 1은 베지 말고 통과',
    '25·49 같은 제곱수도 합성수예요',
    '77처럼 두 소수의 곱을 조심하세요',
    '거듭제곱은 지수만큼 같은 칼날로',
    '∩는 공통만·적은 쪽, ∪는 전부·많은 쪽'
  ];

  /* [B4] 스테이지 학습 목표 — 인트로 카드와 도움말이 같은 문구를 쓴다.
     goal=이 구간을 마치면 할 수 있는 것, check=출격 전 스스로 확인하는 예,
     fresh=이전 구간과 달라진 점(첫 구간은 시작 칼날). */
  var STAGE_GOALS = [
    { goal: '<b>소수와 합성수를 구분</b>하고, 합성수를 소인수로 쪼갤 수 있다.',
      check: '12 = 2 × 2 × 3 으로 베어 완성하고, 7과 1은 베지 않고 통과시키기',
      fresh: '칼날 ×2·×3·×5·×7로 시작해요. 수정 아래 점 색이 소인수를 알려 주는 건 이 구간뿐이에요.' },
    { goal: '<b>2와 3으로 반복해서 나누어</b> 소인수분해를 끝까지 완성할 수 있다.',
      check: '24 → 12 → 6 → 3, 즉 24 = 2 × 2 × 2 × 3 을 스스로 말해 보기',
      fresh: '점 색 힌트가 사라져요. 짝수인지·자리합을 보고 칼날을 고르고, 점 <b>개수</b>로 남은 베기 횟수를 세세요.' },
    { goal: '<b>5·7·11도 소인수</b>임을 알고, 끝자리와 배수로 찾아낼 수 있다.',
      check: '77 = 7 × 11, 121 = 11 × 11 을 칼날 두 번으로 완성하기',
      fresh: '새 칼날 <b>×11</b>이 해금돼요. 끝자리 0·5면 ×5부터 확인하세요.' },
    { goal: '<b>지수를 곱한 횟수</b>로 읽고, 그 횟수만큼 같은 칼날로 벨 수 있다.',
      check: '2³ = 2 × 2 × 2 = 8 이라 ×2를 세 번 — 2³은 2 × 3이 아니에요',
      fresh: '수정 표기가 숫자가 아니라 <b>거듭제곱</b>으로 바뀌어요. 지수는 칼날 번호가 아니에요.' },
    { goal: '<b>최대공약수는 공통만·적은 쪽</b>, <b>최소공배수는 전부·많은 쪽</b>으로 구할 수 있다.',
      check: '12·18의 최대공약수 6 = 2 × 3, 4·6의 최소공배수 12 = 2² × 3',
      fresh: '두 수가 붙은 <b>관계 수정</b>이 나와요. ∩는 겹치는 것만, ∪는 합쳐서 전부예요.' }
  ];
  /* [B4] 스테이지 밖 모드의 목표·규칙 — 도움말이 엉뚱한 스테이지 가이드를 보여 주지 않게 */
  var MODE_GOALS = {
    timeattack: { goal: '60초 안에 <b>최대한 많은 수정을 완성</b>하기. 소수·1 통과도 점수예요.',
      rows: [['제한 시간', '60초 — 도움말을 여는 동안은 멈춰요'], ['틀린 칼날', '튕겨 나가고 시간은 계속 흘러요'],
             ['합성수를 놓쳐도', '하트는 없어요 — 점수만 아쉬워요'], ['추천 순서', '스테이지 ①~⑤를 먼저 돈 뒤 도전']] },
    endless: { goal: '하트 3개로 <b>최대한 오래 버티기</b>. 웨이브마다 수정이 빨라져요.',
      rows: [['하트', '3개 — 합성수를 놓치면 1개 감소'], ['웨이브', '갈수록 빠르고 동시 수정이 늘어요'],
             ['소수·1 수정', '베지 말고 통과 — 보너스'], ['추천 순서', '스테이지 ①②를 먼저 익히고 도전']] },
    challenge: { goal: '함정만 모은 5라운드를 <b>실수 없이</b> 통과하기.',
      rows: [['실수 1회', '바로 종료 — 소수·1을 베는 것도 실수'], ['라운드', '5라운드, 라운드마다 하트 회복'],
             ['핵심 함정', '1은 소수가 아니고, 소수는 더 안 쪼개져요'], ['추천 순서', '전 스테이지 클리어 뒤 도전']] }
  };
  /* [B4] 이 기기에서 아직 아무 기록도 없는 첫 플레이인가 */
  function isFirstPlay() {
    return !save.cleared && !(save.stage > 0) &&
      !(save.best && save.best.score > 0) && !(save.timeattack && save.timeattack.score > 0) &&
      !(save.endless && save.endless.score > 0) && !(save.challenge && save.challenge.score > 0);
  }
  /* [B4] 첫 플레이 코칭 두 줄 — 첫 베기 → 칼날 교체까지 단계별로, 그 뒤엔 사라진다.
     판정·속도는 건드리지 않는 표시 전용. 숙련자의 모드 플레이에는 띄우지 않는다. */
  function coachLines() {
    if (!S || S.done || S.phase !== 'fly') return null;
    var tut = (S.mode === 'campaign' && S.stageIdx === 0) || isFirstPlay();
    if (!tut) return null;
    if (!S.firstCut) {
      if (S.stat.attempts > S.stat.good)
        return ['칼이 튕겼어요 — 먼저 나누어떨어지는지 확인', '예: 12는 ×2·×3, 25는 ×5로 나뉘어요'];
      return ['① 아래 칼날 ×' + S.prime + ' — 합성수 수정을 쓱 베세요', '금빛 소수·1은 베지 말고 그대로 통과!'];
    }
    if (!S.coachSwitched) {
      if (S.coachCutAt >= 0 && S.elapsed - S.coachCutAt > 14) return null;
      return ['좋아요! 남은 수도 계속 베세요', '안 나뉘면 아래 칼날을 바꿔 보세요 (숫자키 1~5)'];
    }
    if (S.coachSwitchAt >= 0 && S.elapsed - S.coachSwitchAt < 4.5)
      return ['칼날 교체 완료!', '수정 아래 점 개수가 남은 소인수 개수예요'];
    return null;
  }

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
      blocks: [], queue: [], spawned: 0,
      stat: { total: 0, firstTry: 0, rows: [], misses: {}, row: null, attempts: 0, good: 0 },
      elapsed: 0, taLeft: 60, wave: 1, waveT: 0, gapT: 0, gap: 1.2, flight: 1.9,
      wavePend: 0, wavePlan: [],
      phase: 'fly', boss: null, done: false, finishedAll: false, ending: false, /* [C4] 종료 연출(pending) 중 추가 판정 차단 */
      /* [B] 칼날 초기화 — 다시 플레이/새 모드/다음 스테이지 모두 ×2부터.
         이전 판에서 쓰던 칼날(save.lastPrime)을 이어받지 않는다 */
      prime: 2,
      blades: [2, 3, 5, 7, 11],
      pending: null,
      freeze: 0, shake: 0, flash: 0, flashCol: '255,255,255', comboPulse: 0, trailFlash: 0,
      shards: [], parts: [], floats: [], rings: [], orbs: [], pops: [], slashes: [], trail: [],
      chainFx: null,   /* 소인수 사슬 연출 — 가장 최근에 벤 수정의 누적 */
      kbMode: false, firstCut: false,
      coachSwitched: false, coachCutAt: -1, coachSwitchAt: -1,   /* [B4] 첫 플레이 코칭 단계 */
      kbTargetId: 0, kbTargetX: 0, kbGuardFxAt: 0,   /* [C3] 조준은 인덱스가 아니라 수정 id로 추적 */
      kbGuardUntil: 0, kbSlashAt: 0, kbMoveAt: 0,   /* [B] 조준 자동 이동 완화용 입력 시각(ms) */
      lastHurtAt: 0,   /* [B] 하트 감소 간격 보호용 */
      ease: 0, easeT: 0,   /* [B2] 느린 학습자 완화 단계(0~2)와 남은 유지 시간(초) */
      challengeFailed: false, roundTotal: 0,
      completed: 0, passedTraps: 0,   /* [A4] 모드 HUD·리포트용 완성/통과 수 */
      modeGen: 0, recentKeys: [], sinceTrap: 3, trapFlip: false, taMark: 60,
      wrongCardAt: {}   /* 영역 D: 오개념 코드 → 카드를 연 시점의 정답 베기 수(S.stat.good) */
    };
  }

  function startCampaign(idx, fresh) {
    stroke = null;   /* [C4] 이전 판 스와이프가 새 판으로 넘어가지 않게 */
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
      S.completed = prev.completed || 0;   /* [B5] 완성·함정 통과는 누적 리포트 수치 — 스테이지마다 리셋되면 최종 리포트가 마지막 구간만 센다 */
      S.passedTraps = prev.passedTraps || 0;
      S.stat = prev.stat;
      S._missAccrued = prev._missAccrued || {};   /* [C4] 이미 저장에 합산한 오개념은 다음 스테이지에서 다시 세지 않는다 */
    }
    enterStage(idx);
    beginStageIntro(idx);
    show('intro');
  }
  function enterStage(idx) {
    S.stageIdx = clamp(Math.floor(fin(idx, 0)), 0, D.STAGES.length - 1);   /* [C4] 소수 인덱스 방어 */
    S.stage = D.STAGES[S.stageIdx];
    S.blades = S.stage.blades.slice();
    if (S.blades.indexOf(S.prime) < 0) S.prime = S.blades[0];
    resetStageStat(S.stageIdx);
    S.queue = S.stage.list.slice();
    S.phase = 'fly';
    /* [B] 초보자 완화 — ①단계만 하트 6개(규칙·판정은 그대로, 실수 여유만 +1) */
    S.maxHearts = S.stageIdx === 0 ? 6 : 5;
    S.hearts = S.maxHearts;
    S.gap = S.stage.gap;
    S.flight = S.stage.flight;
    S.blocks = [];
    S.boss = null;
    S.spawned = 0;
    S.combo = 0; S.comboT = 0; S.comboMax = 2.6; S.fever = 0;
    S.wavePend = 0; S.wavePlan = []; S.gapT = 0.3;
    S.ease = 0; S.easeT = 0; S.lastHurtAt = 0;   /* [B2] 완화는 스테이지 안에서만 — 다음 스테이지는 원래 곡선부터 */
    S.freeze = 0; S.shake = 0;
    syncFever();
  }
  function beginStageIntro(idx) {
    S.stageIdx = clamp(Math.floor(fin(idx, 0)), 0, D.STAGES.length - 1);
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
    /* [A] 사슬·거듭제곱 읽는 법은 인트로에서 한 번 짚어 준다(data.js 문항·문구는 유지) */
    el.introTip.innerHTML = st.tip +
      (S.stageIdx === 0 ? ' 베면 위쪽 <b>소인수 사슬</b>에 베어 낸 소인수가 쌓이고, <b>?</b>는 남은 개수예요.'
        : (st.showExpo ? ' 수정 아래 <b>펼친 곱</b>(2×2×2=8)을 보고 지수만큼 같은 칼날로 베세요. 지수는 칼날 번호가 아니에요.'
          : (st.relation ? ' <b>∩ 최대공약수</b>는 겹치는 <b>공통만·적은 쪽</b>, <b>∪ 최소공배수</b>는 합쳐서 <b>전부·많은 쪽</b>이에요.' : '')));
    /* [B4] 학습 목표 카드 — 목표·스스로 확인·달라진 점을 출격 전에 보여 준다 */
    if (el.introGoal) {
      var g = STAGE_GOALS[S.stageIdx] || STAGE_GOALS[0];
      el.introGoal.innerHTML = '<span class="ig-k">🎯 이 스테이지 학습 목표</span>' +
        '<p class="ig-goal">' + g.goal + '</p>' +
        '<p class="ig-check"><b>스스로 확인</b> · ' + g.check + '</p>' +
        '<p class="ig-fresh"><b>' + (S.stageIdx === 0 ? '시작 안내' : '이전 구간과 달라진 점') + '</b> · ' + g.fresh + '</p>';
    }
    /* [B4] 벨 수정과 통과 수정(소수·1)을 나눠 세야 전체 개수가 맞아 보인다 */
    var cutN = countComposites(S.queue), passN = S.queue.length - cutN;
    el.introRounds.innerHTML = '벨 수정 ' + cutN + (passN > 0 ? ' · 통과 수정 ' + passN : '') +
      ' · 보스 ' + st.boss.layers.length + '층 · 하트 ' + S.maxHearts + '개 · ' + st.minutes;
    /* [C2] 보스 예고 — 누구와 몇 층을 싸우는지 출격 전에 보여준다 */
    if (el.introBoss) el.introBoss.innerHTML = '<span class="ib-ico">⚔</span><span>구간 끝에서 <b>' + st.boss.name + '</b> 대기 중 · 방패 ' + st.boss.layers.length + '층 · 층마다 ' + st.boss.time + '초 안에 베기</span>';
    if (el.introGo) el.introGo.textContent = S.stageIdx >= D.STAGES.length - 1 ? '최종 결전 출격' : '출격';
  }

  function startMode(mode) {
    stroke = null;   /* [C4] 모드 전환 시 이전 스와이프 잔존 제거 */
    S = newRun(mode);
    if (mode === 'timeattack') {
      S.taLeft = 60; S.gap = 0.85; S.flight = 1.95; S.hearts = 0; S.maxHearts = 0;
      resetStageStat(0);
      S.queue = [];
    } else if (mode === 'endless') {
      S.gap = 1.25; S.flight = 2.05; S.hearts = 3; S.maxHearts = 3;
      resetStageStat(0);
      S.queue = [];
    } else if (mode === 'challenge') {
      S.roundIdx = 0; S.gap = 1.3; S.flight = 2.15; /* [B2] 실수 1회 종료 모드라 판단 시간만 소폭 확보(규칙 유지) */
      /* [A4] 하트 3개 표시는 '세 번 틀려도 된다'로 읽힌다 — 규칙대로 1개만 보여준다 */
      S.hearts = 1; S.maxHearts = 1;
      resetStageStat(0);
      S.queue = challengeQueue(D.CHALLENGE[0].list);
      S.roundTotal = S.queue.length;
    }
    S.blocks = []; S.phase = 'fly';
    syncFever();
    show('play');
    sizeCabinet();
    setPrompt();
    syncHUD();   /* 하트 개수를 첫 프레임부터 이 모드 값으로 — 이전 판(캠페인 5개 등) 잔상 방지 */
    toast(mode === 'timeattack' ? '60초! 합성수만 베고 소수·1은 통과시키세요'
      : (mode === 'endless' ? '하트 3개 — 놓치면 하트 −1, 16초마다 빨라져요'
        : '실수 1회면 끝 — ' + CHALLENGE_TIPS[0]), 2800);
  }

  /* [A4] 타임어택·무한 전용 출제기.
     예전 출제기는 소수 함정이 풀에 섞여 있고 1은 무한에 아예 없었으며,
     같은 수가 한 웨이브에 겹치거나 함정이 몰릴 수 있었다. 또 생성 24개째에
     GCD·LCM이 갑자기 섞였다. 이제는 (1) 함정을 간격을 두고 1·소수 번갈아,
     (2) 최근 8개·대기 큐와 같은 수는 제외, (3) 관계 수정은 큐에 1개까지,
     (4) 난이도 티어는 모드 길이에 맞춰 천천히 연다. */
  function entryKey(e) {
    return (e && typeof e === 'object') ? e.kind + e.a + ',' + e.b : 'n' + e;
  }
  function modeTier() {
    var g = S.modeGen || 0;
    if (S.mode === 'timeattack') return g < 6 ? 0 : (g < 16 ? 1 : (g < 30 ? 2 : 3));
    return g < 6 ? 0 : (g < 18 ? 1 : (g < 36 ? 2 : 3));   /* 무한은 더 천천히 */
  }
  function nextModeEntry() {
    var gen = S.modeGen || 0;
    S.modeGen = gen + 1;
    var queueHasTrap = S.queue.some(entryIsTrap);
    var queueHasRel = S.queue.some(function (e) { return e && typeof e === 'object'; });
    /* 함정: 처음 3개는 합성수로 조작을 익히게 하고, 이후 최소 2개 간격·큐에 1개까지
       (큐에 머무는 시간까지 감안하면 전체의 약 12%가 함정이 된다) */
    if (gen >= 3 && !queueHasTrap && (S.sinceTrap || 0) >= 2 &&
        Math.random() < (S.mode === 'timeattack' ? 0.50 : 0.42)) {
      S.sinceTrap = 0;
      S.trapFlip = !S.trapFlip;
      var trap = S.trapFlip ? 1 : pick(D.PRIMES);
      S.recentKeys.push(entryKey(trap));
      if (S.recentKeys.length > 8) S.recentKeys.shift();
      return trap;
    }
    S.sinceTrap = (S.sinceTrap || 0) + 1;
    var tier = modeTier();
    var recent = S.recentKeys || [];
    var queued = S.queue.map(entryKey);
    function usable(r, relax) {
      if (r.tier > tier || entryIsTrap(r.entry)) return false;
      if (r.entry && typeof r.entry === 'object' && queueHasRel) return false;
      if (!relax && (recent.indexOf(entryKey(r.entry)) >= 0 || queued.indexOf(entryKey(r.entry)) >= 0)) return false;
      return true;
    }
    var cands = D.POOL.filter(function (r) { return usable(r, false); });
    if (!cands.length) cands = D.POOL.filter(function (r) { return usable(r, true); });
    if (!cands.length) cands = D.POOL.filter(function (r) { return !entryIsTrap(r.entry); });
    var entry = pick(cands).entry;
    S.recentKeys.push(entryKey(entry));
    if (S.recentKeys.length > 8) S.recentKeys.shift();
    return entry;
  }
  /* [A4] 함정 라운드 순서 — 무작위 셔플이면 첫 웨이브가 함정만으로 비거나
     관계 수정 2개+105가 한 웨이브에 몰릴 수 있었다. 합성수와 함정을 번갈아
     놓고, 관계 수정은 라운드 양끝에 나눠 판단 부담을 분산한다(구성은 그대로). */
  function challengeQueue(list) {
    var comps = shuffle(list.filter(function (e) { return !entryIsTrap(e); }));
    var traps = shuffle(list.filter(entryIsTrap));
    var rel = comps.filter(function (e) { return e && typeof e === 'object'; });
    var plain = comps.filter(function (e) { return !(e && typeof e === 'object'); });
    if (rel.length >= 2 && plain.length) comps = [rel[0]].concat(plain, rel.slice(1));
    var out = [], ci = 0, ti = 0;
    while (ci < comps.length || ti < traps.length) {
      if (ci < comps.length) out.push(comps[ci++]);
      if (ti < traps.length) out.push(traps[ti++]);
    }
    return out;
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
    /* [D5] ④ 지수 표기는 프레임마다 Object.keys·정렬을 반복하지 않게 수 기준 캐시 */
    var expo = !!(S && S.stage && S.stage.showExpo && b.kind === 'plain');
    if (b._faceN !== b.n || b._faceExpo !== expo) {
      b._faceN = b.n; b._faceExpo = expo;
      b._face = expo ? D.expo(b.f) : disp(b.n);
    }
    return b._face;
  }

  /* [C] 동시 수정 웨이브 — 큐 순서·함정 비율은 그대로, 등장 묶음과 자리만 바꾼다 */
  function waveTarget() {
    if (!S) return 3;
    if (S.mode === 'timeattack') return S.elapsed < 20 ? 4 : 5; /* [B2] 5개 전환을 늦춰 초반 적응 구간 확보 */
    if (S.mode === 'endless') {
      var baseE = S.wave <= 2 ? 3 : (S.wave <= 4 ? 4 : 5); /* [B2] 동시 수 증가를 웨이브 2개마다로 완화 */
      return Math.max(2, baseE - (S.ease || 0));   /* [A4] 하트를 잃은 직후엔 한 웨이브 숨 고르기 */
    }
    if (S.mode === 'challenge') return S.roundIdx < 2 ? 2 : 3;
    var total = S.spawned + S.queue.length;
    var prog = total > 0 ? S.spawned / total : 0;
    /* [B2] 동시 수 증가 시점은 스테이지별 베기 부담에 맞춘다.
       ②는 평균 베기 2.6회로 가장 무거워 4개 전환을 45%로, ③의 5개는 후반 65%로 늦추고,
       ④ 거듭제곱 읽기·⑤ 관계 판단은 4개 상한을 유지하되 전환을 더 늦춘다 */
    var base;
    if (S.stageIdx === 0) base = prog < 0.60 ? 2 : 3;
    else if (S.stageIdx === 1) base = prog < 0.45 ? 3 : 4;
    else if (S.stageIdx === 2) base = prog < 0.30 ? 3 : (prog < 0.65 ? 4 : 5);
    else if (S.stageIdx === 3) base = prog < 0.45 ? 3 : 4;
    else base = prog < 0.50 ? 3 : 4;
    /* [B2] 최근에 놓친 학습자는 다음 웨이브부터 동시 수를 단계적으로 줄인다(최소 2개) */
    return Math.max(2, base - (S.ease || 0));
  }
  /* [B2] 이 수정을 완성하는 데 필요한 베기 횟수 — 함정(소수·1)은 0회 */
  function entryCuts(entry) {
    if (entry === undefined || entry === null) return 1;
    if (typeof entry === 'object') return needCount(D.needOf(entry.kind, entry.a, entry.b));
    if (entry === 1 || D.isPrime(entry)) return 0;
    return Math.max(1, D.factorsOf(entry).length - 1); /* 마지막 소수는 베지 않고 확정 */
  }
  function entryIsTrap(entry) {
    return typeof entry === 'number' && (entry === 1 || D.isPrime(entry));
  }
  /* 웨이브 비행 시간 — 동시 개수가 늘수록 길게, 뒤 순서일수록 조금 더 길게(마감 분산) */
  function waveFlight(target, idx, entry) {
    var scale = target <= 2 ? 1.12 : (target === 3 ? 1.30 : (target === 4 ? 1.45 : 1.58));
    if (S.mode === 'campaign' && S.stageIdx === 3) scale *= 1.08; /* 거듭제곱 읽기 시간 */
    if (S.mode === 'campaign' && S.stageIdx === 4) scale *= 1.15; /* GCD·LCM 판단 시간 */
    /* [B2] 베기 횟수가 많은 수정일수록 오래 떠 있게 — 큐 순서·판정은 그대로, 마감만 분산한다.
       함정은 인식할 시간은 남기되 살짝 빨리 지나가 화면을 비운다 */
    var cuts = entryCuts(entry);
    scale *= cuts === 0 ? 0.97 : 1 + Math.min(0.20, Math.max(0, cuts - 1) * 0.05);
    /* [A4] 모드별 비행 곡선 — 타임어택은 초반 적응·막판 가속, 함정은 판단 시간 확보 */
    if (S.mode === 'timeattack') scale *= S.elapsed < 15 ? 1.06 : (S.elapsed > 45 ? 0.93 : 1);
    if (S.mode === 'challenge') scale *= S.roundIdx >= 4 ? 1.14 : 1.05;
    if (S.mode === 'endless') scale *= 1 + (S.ease || 0) * 0.10;
    if (S.mode === 'campaign') {
      if (S.spawned === 0) scale *= 1.10; /* 첫 웨이브는 조작·개념 적응 시간 */
      else if (S.queue.length <= target) scale *= 1.08; /* 마지막 웨이브(가장 무거운 수) 마감 완화 */
      scale *= 1 + (S.ease || 0) * 0.12; /* 놓친 뒤에는 단계마다 12% 느리게 */
    }
    return clamp(clamp(fin(S.flight, 1.9), 0.6, 4) * scale * (1 + idx * 0.07), 0.6, 4.9);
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
        flightT: waveFlight(target || n, i, entries[i])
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
    if (!S || S.phase !== 'fly' || S.done || S.ending) return;   /* [C4] 챌린지 실패 연출 중 새 수정 스폰 금지 */
    /* [B2] 완화는 12초 유지 후 한 단계씩 원래 곡선으로 복귀 — 계속 놓치면 hurt()에서 다시 오른다 */
    if (S.ease > 0) {
      S.easeT = fin(S.easeT, 0) - dt;
      if (S.easeT <= 0) { S.ease--; S.easeT = S.ease > 0 ? 10 : 0; }
    }
    var target = waveTarget();
    if (S.mode === 'timeattack' || S.mode === 'endless') {
      while (S.queue.length < target + 2) S.queue.push(nextModeEntry());   /* [A4] 함정 간격·중복·관계 수 제어 */
    }
    var alive = aliveCount();   /* [D5] 스폰 판단 동안 블록 수는 변하지 않는다 */
    if (!S.queue.length) {
      if (alive === 0 && S.wavePend === 0) {
        if (S.mode === 'campaign') startBoss();
        else if (S.mode === 'challenge') nextChallengeRound();
      }
      return;
    }
    S.gapT -= dt;
    if (alive === 0 && S.gapT > 0.25) S.gapT = 0.25; /* 빈 화면 방지 */
    if (S.wavePend === 0) {
      /* 새 웨이브 시작 조건 — 판단이 무거운 ④⑤·함정은 1개 이하로 비었을 때만,
         그 외에는 target-2 이하에서 보충해 동시 개수를 유지한다(겹쳐 쌓지는 않음) */
      var careful = S.mode === 'challenge' || (S.mode === 'campaign' && S.stageIdx >= 3);
      var threshold = target <= 2 ? 0 : (careful ? 1 : target - 2);
      if (S.gapT > 0 || alive > threshold) return;
      var size = Math.min(S.queue.length, target - alive);
      if (size <= 0) return;
      S.wavePlan = planWave(size, target);
      S.wavePend = size;
      S.gapT = 0;
    }
    if (S.gapT <= 0 && alive < 6) {
      spawnBlock(S.queue.shift(), S.wavePlan.shift());
      S.wavePend--;
      /* 웨이브 안에서는 0.24~0.36초 간격으로 잇달아, 웨이브 사이에는 숨 고르기.
         [B2] 완화 중에는 등장 간격과 웨이브 사이 휴식을 함께 넓힌다 */
      var ease = (S.mode === 'campaign' || S.mode === 'endless') ? (S.ease || 0) : 0;
      S.gapT = S.wavePend > 0 ? rnd(0.24 + ease * 0.06, 0.36 + ease * 0.06)
        : clamp(S.gap * 0.5, 0.55, 0.85) + ease * 0.12;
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
    /* [B5] 스냅샷 순회 — finishBlock이 S.blocks를 filter로 줄이면 인덱스가 밀려
       다음 수정이 keep에서 누락돼 조용히 사라졌다(완성 카운트·함정 통과 누락,
       살아 있는 합성수도 소실). settleRemnants가 먼저 정산한 remnant는
       state='dead' 가드로 이중 완성하지 않는다. */
    var list = S.blocks.slice();
    for (var i = 0; i < list.length; i++) {
      /* [C4] 같은 프레임에 하트가 다해 endRun이 됐으면 나머지 블록의 이탈·완성이
         저장 뒤에 점수·오개념을 더하지 않게 즉시 멈춘다 */
      if (S.done) return;
      var b = list[i];
      if (b.state === 'dead') continue;
      if (!isFinite(b.x + b.y + b.vx + b.vy + b.g + b.r)) continue; /* NaN 블록은 버린다 */
      b.flash = Math.max(0, b.flash - dt * 4);
      b.hitT = Math.max(0, b.hitT - dt);
      b.scale = lerp(b.scale, 1, Math.min(1, dt * 12));
      if (b.state === 'remnant') {
        b.remT = fin(b.remT, 0) - dt;
        if (b.x < b.r) b.x = b.r;
        if (b.x > W - b.r) b.x = W - b.r;
        if (b.remT <= 0) { if (!S.ending) finishBlock(b); continue; }   /* [C4] 실패 확정 뒤 완성 점수 금지 */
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
    /* [B5] finishBlock이 filter한 완성 수정을 keep 대입으로 되살리지 않는다 */
    S.blocks = keep.filter(function (x) { return x.state !== 'dead'; });
  }

  function exitBlock(b) {
    /* [A4+C4] 종료·실패 확정 뒤 통과 보너스·추가 하트 감소·추가 실수 금지 */
    if (b.state !== 'alive' || S.done || S.ending || S.challengeFailed) return;
    if (b.isOne) {
      S.passedTraps = (S.passedTraps || 0) + 1;
      bladeGain(1);
      addScore(30 * bladeBonus());
      floatText(b.x, b.y - b.r * 0.8, '1은 소수가 아니에요 +30', '#bfe9ff', 13);
      SFX.play('primePass');
      return;
    }
    if (b.isPrime) {
      if (!b.primeTouched) S.passedTraps = (S.passedTraps || 0) + 1;
      if (!b.primeTouched) {
        bladeGain(1);
        addScore(45 * bladeBonus());
        floatText(b.x, b.y - b.r * 0.8, '소수 그대로! +45', '#ffd873', 13);
        SFX.play('primePass');
      }
      return;
    }
    var code = b.kind === 'lcm' ? 'lcm-missing' : (b.kind === 'gcd' ? 'left-composite' : 'missed');
    if (b.kind === 'gcd' || b.kind === 'lcm') {
      floatText(b.x, Math.min(b.y, H - 30), relMeta(b.kind).mark + ' ' + relMeta(b.kind).rule + ' — 놓쳤어요', relMeta(b.kind).col, 13);
    }
    noteMiss(code);
    S.combo = 0; S.comboT = 0;
    bladeDrop();
    shake(9);
    SFX.play('leak');
    showFeed(code, b);   /* [A] 놓친 수정도 남은 수·남은 소인수 개수를 피드에 남긴다 */
    hurt();
  }

  function hurt() {
    if (S.mode === 'timeattack') return;
    if (S.mode === 'challenge') { failChallenge('missed'); return; }
    /* [B2] 하트 보호를 전 스테이지로 확장 — 한 웨이브를 연달아 놓쳐도 짧은 구간 안에는
       하트 1개만 준다(① 1.2초, 그 외 0.9초). 놓침 피드백(오개념 카드·콤보 초기화·
       칼날 하락)은 exitBlock에서 그대로 일어나고, 간격을 둔 누락은 각각 하트를 준다.
       동시에 다음 웨이브부터 완화 단계(ease)를 올려 동시 수·속도를 늦춘다 */
    if (S.mode === 'campaign') {
      S.ease = Math.min(2, (S.ease || 0) + 1);
      S.easeT = 12;
      var now = Date.now();
      if (now - (S.lastHurtAt || 0) < (S.stageIdx === 0 ? 1200 : 900)) {
        toast('한 웨이브를 연달아 놓쳐도 하트는 한 번만 줄어요 — 다음 웨이브는 조금 느려져요', 1600);
        return;
      }
      S.lastHurtAt = now;
    }
    /* [A4] 무한: 한 웨이브가 동시에 떨어져 하트 3개가 한 번에 사라지지 않게
       0.8초 보호 + 다음 웨이브 완화(ease). 간격을 둔 놓침은 각각 하트를 준다 */
    if (S.mode === 'endless') {
      var nowE = Date.now();
      if (nowE - (S.lastHurtAt || 0) < 800) return;
      S.lastHurtAt = nowE;
      S.ease = Math.min(1, (S.ease || 0) + 1);
      S.easeT = 10;
    }
    S.hearts--;
    popHearts();
    if (S.hearts <= 0) {
      S.hearts = 0;
      settleRemnants();   /* [A4] 이미 완성한 수정의 보너스는 죽음과 함께 사라지지 않는다 */
      endRun(S.mode);
    }
  }

  /* --------------------------------------------------------------- slicing */
  /* 구간이 원에 닿으면 가장 가까운 지점의 진행도 t(0~1), 아니면 -1.
     [C3] t를 돌려줘야 한 구간에 걸린 수정들을 지나온 순서대로 처리할 수 있다 */
  function segCircleT(x1, y1, x2, y2, cx, cy, r) {
    var dx = x2 - x1, dy = y2 - y1;
    var l2 = dx * dx + dy * dy;
    var t = l2 > 0 ? ((cx - x1) * dx + (cy - y1) * dy) / l2 : 0;
    t = clamp(t, 0, 1);
    var px = x1 + dx * t, py = y1 + dy * t;
    var ddx = px - cx, ddy = py - cy;
    return (ddx * ddx + ddy * ddy) <= r * r ? t : -1;
  }
  /* [C3] 수정 그림은 가로 반폭 0.78r·세로 1.12r인 세로 타원인데 원(0.95r)으로
     판정하면 양옆 빈 공간을 스쳐도 맞은 게 된다 — 특히 소수·1 함정을 옆으로
     비켜 갔는데 베어지는 억울함. 그림에 맞춘 타원으로 판정한다.
     합성수는 손가락 오차를 감안해 그림보다 조금 넓게(칼날 성장분 포함),
     함정은 그림 크기에 가깝게 좁힌다. 톡은 손가락 굵기만큼 더 넓게 본다. */
  function blockAxes(b, tap) {
    var trap = b.isPrime || b.isOne;
    var sc = clamp(fin(b.scale, 1), 0.8, 1);   /* 등장 직후 작게 그려지는 동안은 판정도 그만큼만 */
    if (tap) return [b.r * sc * (trap ? 0.88 : 1.0 + bladeReach()),
                     b.r * sc * (trap ? 1.06 : 1.18 + bladeReach())];
    return [b.r * sc * (trap ? 0.82 : 0.90 + bladeReach()),
            b.r * sc * (trap ? 1.02 : 1.10 + bladeReach() * 0.5)];
  }
  function blockLocal(x, y, b, tap) {
    var ax = blockAxes(b, tap);
    var rot = (b.rot || 0) * 0.35;   /* drawBlock의 기울기와 같은 값 */
    var cos = Math.cos(-rot), sin = Math.sin(-rot);
    var dx = x - b.x, dy = y - b.y;
    return [(dx * cos - dy * sin) / ax[0], (dx * sin + dy * cos) / ax[1]];
  }
  /* 타원 기준 정규화 거리 — 1 이하면 닿은 것 */
  function blockNormDist(x, y, b, tap) {
    var l = blockLocal(x, y, b, tap);
    return Math.hypot(l[0], l[1]);
  }
  function blockHitT(x1, y1, x2, y2, b) {
    var a = blockLocal(x1, y1, b, false), c = blockLocal(x2, y2, b, false);
    return segCircleT(a[0], a[1], c[0], c[1], 0, 0, 1);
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
  /* [D2] 벤 위치를 -1~1 팬 값으로 — 소리가 수정이 있는 쪽에서 들린다 */
  function panX(x) { return W > 0 ? clamp((x / W) * 2 - 1, -1, 1) : 0; }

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
  /* [A] 사슬 보조 표기 — 펼친 곱(벤 순서) · 같은 소수 묶기 · 나눗셈 사슬.
     이미 베어 낸 소인수만 쓰므로 남은 정답은 드러나지 않는다(? 칸은 개수만). */
  function expandFactors(list) { return list.length ? list.join('×') : '1'; }
  function groupNote(list) {
    var map = {}, parts = [];
    list.forEach(function (p) { map[p] = (map[p] || 0) + 1; });
    Object.keys(map).map(Number).sort(function (a, b) { return a - b; }).forEach(function (p) {
      if (map[p] > 1) parts.push(p + '가 ' + map[p] + '번 → ' + p + D.sup(map[p]));
    });
    return parts.join(' · ');
  }
  function ladderText(orig, factors) {
    if (!(orig > 1)) return '';
    var v = orig, parts = [String(v)];
    for (var i = 0; i < factors.length; i++) {
      if (v % factors[i] !== 0) break;
      v /= factors[i]; parts.push(String(v));
    }
    return parts.join(' → ');
  }
  function chainShow(label, factors, total, done, finalPrime, result, meta) {
    if (!S) return;
    var list = factors.slice();
    var finalIdx = -1;
    /* 마지막에 남은 소수는 베지 않고 확정된다 — 사슬 마지막 칸으로 채운다 */
    if (done && finalPrime && list.length < total) { list.push(finalPrime); finalIdx = list.length - 1; }
    var doneText = '', subText = '', noteText = '';
    var left = Math.max(0, total - list.length);
    if (done && list.length) {
      var expo = expoOfFactors(list), expanded = expandFactors(list);
      /* 펼친 곱 → 거듭제곱 순서로 읽히게: 24 = 2×2×2×3 = 2³×3 */
      doneText = label + ' = ';
      if (result && String(result) !== label && String(result) !== expo) doneText += result + ' = ';
      if (expanded !== expo) doneText += expanded + ' = ';
      doneText += expo;
      subText = doneText;
      noteText = groupNote(list);
      if (finalIdx >= 0) {
        noteText += (noteText ? ' · ' : '') + '마지막 소수 ' + finalPrime + josaEun(finalPrime) + ' 베지 않고 확정';
      }
    } else if (meta && (meta.kind === 'gcd' || meta.kind === 'lcm') && meta.a && meta.b) {
      /* [A3] 관계 수정은 '필요한 곱이 줄어드는' 사슬이 아니라 개수 선택 과정으로 읽힌다:
         규칙 한 줄 + 두 수의 분해 + 방금 벤 소수의 개수 비교(적은 쪽/많은 쪽). */
      subText = relMeta(meta.kind).rule + ' · 남은 소인수 ' + left + '개';
      noteText = relFactorText(meta.a, meta.b) +
        (meta.prime ? ' · ' + relCountText(meta.kind, meta.a, meta.b, meta.prime) : '');
    } else {
      var ladder = meta ? ladderText(meta.orig, list) : '';
      subText = (ladder ? ladder + ' · ' : '') + '남은 소인수 ' + left + '개';
      var soFar = groupNote(list);
      noteText = soFar ? '지금까지 ' + soFar : '';
    }
    if (done && meta && (meta.kind === 'gcd' || meta.kind === 'lcm') && meta.a && meta.b) {
      /* 완성 순간에도 왜 그 곱인지 남긴다 — 분해 나란히 + 선택 규칙 */
      noteText = relFactorText(meta.a, meta.b) + ' → ' + relMeta(meta.kind).rule;
    }
    S.chainFx = {
      label: label, factors: list, total: Math.max(total, list.length),
      done: !!done, finalIdx: finalIdx, doneText: doneText,
      subText: subText, noteText: noteText,
      t: 0, life: done ? 2.6 : 3.0
    };
  }

  /* 수정을 벤다 — 결과 판정 전체 */
  function cutBlock(b, p, ang) {
    /* [C4] S.done·S.ending 가드 — 톡 베기(strokeEnd)는 checkSlices를 거치지 않아
       종료·저장 뒤에도 베기가 들어갈 수 있었다. [A4] 챌린지 실패 확정 뒤도 차단 */
    if (!S || S.done || S.ending || b.state !== 'alive' || wrongState || S.challengeFailed) return;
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
      /* [A4] 예전엔 첫 베기만 틀려야 종료돼, 한 번 맞힌 뒤 틀리면 계속할 수 있었다.
         안내대로 어떤 실수든 1회면 끝이다 */
      if (S.mode === 'challenge') { mistakeFx(b, p, ang, code); failChallenge(code); return; }
      mistakeFx(b, p, ang, code);
      maybeWrongCard(code, b, p);
      return;
    }
    /* 정답 */
    S.stat.good++;
    if (!S.firstCut) S.coachCutAt = S.elapsed;   /* [B4] 코칭 2단계 시작 시각 */
    S.firstCut = true;
    if (first) { statRow().firstTry++; S.stat.firstTry++; }
    doSplit(b, p, ang);
  }

  /* [A] 나누어떨어지지 않을 때의 오개념 세분화 — data.js의 기존 코드만 쓴다.
     · ④ 거듭제곱 수정에서 지수와 같은 칼날로 벴으면 exp-confuse (2³을 ×3으로)
     · 2의 거듭제곱을 홀수 칼날로 벴으면 two-even-prime (8은 ×2로만) */
  function plainWrongCode(n, p, fmap) {
    if (n % p === 0) return null;
    if (S && S.stage && S.stage.showExpo && fmap) {
      var hit = Object.keys(fmap).some(function (q) { return fmap[q] > 1 && fmap[q] === p; });
      if (hit) return 'exp-confuse';
    }
    if (n > 2 && (n & (n - 1)) === 0 && p !== 2) return 'two-even-prime';
    return 'not-divisor';
  }
  /* 지금 이 수정에 쓸 수 있는 소수인가 — 아니면 오개념 코드 */
  function validPrime(b, p) {
    if (b.kind === 'plain') {
      return plainWrongCode(b.n, p, b.f);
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
    /* [C] 이번 베기로 완성되는가 — 히트스톱 길이를 가르는 기준(판정 자체는 아래 기존 흐름 그대로) */
    var willFinish = b.kind === 'plain'
      ? (b.n / p === 1 || D.isPrime(b.n / p))
      : needCount(b.need) <= 1;
    var parts = splitShards(b, ang, blade(p).rgb);
    S.shards.push(parts[0], parts[1]);
    capFx(S.shards, 24);
    bladeGain(1);
    scatter(b.x, b.y, p, 10 + S.bladeTier * 3, ang);
    ring(b.x, b.y, blade(p).rgb, b.r * 0.7, b.r * (1.9 + S.bladeTier * 0.22));
    /* [C] 베인 방향 그대로 절단선이 번쩍인다 — 스와이프 궤적과 겹쳐 '잘렸다'는 신호를 만든다 */
    slashLine(b.x - Math.cos(ang) * b.r * 1.3, b.y - Math.sin(ang) * b.r * 1.3,
      b.x + Math.cos(ang) * b.r * 1.3, b.y + Math.sin(ang) * b.r * 1.3, p);
    /* [C] 히트스톱 — 완성 베기는 길게, 연속 베기는 콤보·티어만큼 조금씩 무겁게(상한 고정) */
    hitstop(willFinish ? 0.085 : 0.045 + Math.min(12, S.combo) * 0.0016 + S.bladeTier * 0.004);
    S.trailFlash = 1;
    shake(4 + (S.fever || 0));
    SFX.play('cut', { p: p, n: S.combo, finish: willFinish, x: panX(b.x) });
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
        nn === 1 || D.isPrime(nn), D.isPrime(nn) ? nn : 0, b.orig,
        { orig: b.orig, remaining: nn, kind: 'plain' });
      if (nn === 1 || D.isPrime(nn)) {
        b.state = 'remnant';
        b.remT = 0.42;
        finishBanner(b);   /* 배너는 마지막 베기 즉시 — remnant 연출(0.42초) 뒤로 미루지 않는다 */
        b.flash = 1;
        b.r = blockRadius(b);
        floatText(b.x, b.y - b.r * 0.9,
          (S.stage && S.stage.showExpo)
            ? D.expo(D.factorize(before).f) + ' ÷' + p + ' → ' + (nn === 1 ? '1 완성!' : D.expo(D.factorize(nn).f) + ' 소수!')
            : (nn === 1 ? '1 — 완성!' : (disp(nn) + ' 소수!')), '#ffe08a', 14);
      } else {
        b.f = D.factorize(nn).f;
        b.r = blockRadius(b);
        b.flash = 1;
        b.vy = -Math.abs(b.g) * 0.46;     /* 한 번 베면 다시 떠올라 연쇄 베기 시간을 준다 */
        b.vx *= 0.92;
        b.rotV *= 1.2;
        /* [A] ④에서는 거듭제곱이 한 칸씩 줄어드는 모습으로: 2³×3 ÷2 → 2²×3 */
        floatText(b.x, b.y - b.r * 0.9,
          (S.stage && S.stage.showExpo)
            ? D.expo(D.factorize(before).f) + ' ÷' + p + ' → ' + D.expo(D.factorize(nn).f)
            : disp(before) + ' ÷' + p + ' = ' + disp(nn), '#bfeaff', 12);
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
      chainShow(relLabel(b.kind, b.a, b.b),
        b.chain, b.chainTotal, needCount(b.need) === 0, 0, b.orig,
        { orig: b.orig, remaining: b.n, kind: b.kind, a: b.a, b: b.b, prime: p });
      b.flash = 1;
      b.vy = -Math.abs(b.g) * 0.4;
      /* [A3] 정답 베기마다 규칙을 되짚는다 — ∩ 공통을 골랐는지 ∪ 전부를 모았는지 */
      floatText(b.x, b.y - b.r * 0.9,
        relMeta(b.kind).mark + ' ' + relMeta(b.kind).verb + ' ×' + p + ' ✓' +
          (needCount(b.need) === 0 ? ' 완성!' : ' · 남은 곱 ' + disp(b.n)),
        relMeta(b.kind).col, 12);
      if (needCount(b.need) === 0) {
        b.state = 'remnant'; b.remT = 0.4;
        finishBanner(b);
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

  /* 완전 분해 배너 — 마지막 베기 순간(doSplit)에 띄우고, finishBlock에서는 중복 표시하지 않는다 */
  function finishBanner(b) {
    if (b.finishPopped) return;
    b.finishPopped = true;
    var label = b.orig, exp;
    if (b.kind === 'plain') {
      /* [A] 펼친 곱 → 거듭제곱을 한 줄로: 24 = 2×2×2×3 = 2³×3 */
      var ex1 = D.expand(D.factorize(label).f).replace(/ /g, ''), ep1 = D.expo(D.factorize(label).f);
      exp = label + ' = ' + (ex1 !== ep1 ? ex1 + ' = ' : '') + ep1;
    } else {
      var ex2 = D.expand(D.factorize(label).f).replace(/ /g, ''), ep2 = D.expo(D.factorize(label).f);
      exp = relLabel(b.kind, b.a, b.b) + ' = ' + label +
        (label > 1 && ep2 !== String(label) ? ' = ' + (ex2 !== ep2 ? ex2 + ' = ' : '') + ep2 : '') +
        ' · ' + relMeta(b.kind).rule;
    }
    pop(isPrimeOnlyText(b), exp, '#ffe6a6', 0.9, 2);
    /* [D2] 완성음은 배너와 같은 순간에 — remnant 연출이 끝나는 finishBlock까지
       기다리면 마지막 베기와 소리가 어긋난다. finishPopped 가드가 중복 재생을 막는다. */
    SFX.play('complete', { n: S.combo, factors: D.factorsOf(label).length });
  }
  function finishBlock(b) {
    /* 사슬 완성 — 남은 소수까지 확정되어 1이 됨 */
    S.completed = (S.completed || 0) + 1;
    var label = b.orig;
    bladeGain(1);
    addScore((160 + 40 * D.factorsOf(label).length) * bladeBonus());
    burst(b.x, b.y, 26 + S.bladeTier * 6);
    ring(b.x, b.y, '255,232,160', b.r * 0.6, b.r * 2.6);
    flash('255,236,180', 0.22);
    shake(7);
    finishBanner(b);   /* [D2] 완성음도 여기서(배너와 함께) — 보통 doSplit에서 이미 울렸다 */
    b.state = 'dead';
    S.blocks = S.blocks.filter(function (x) { return x !== b; });
  }
  /* [A4] 완성 연출(remnant 0.42초) 중에 판이 끝나도 완성 보너스를 먼저 정산한다 */
  function settleRemnants() {
    if (!S) return;
    S.blocks.slice().forEach(function (b) { if (b.state === 'remnant') finishBlock(b); });
  }
  function isPrimeOnlyText(b) {
    if (b.kind !== 'plain') return relMeta(b.kind).mark + ' ' + relMeta(b.kind).ko + ' 완성!';
    var fac = D.factorsOf(b.orig);
    return fac.length <= 1 ? '수정 완성!' : '완전 분해!';
  }

  function removeBlock(b) { b.state = 'dead'; S.blocks = S.blocks.filter(function (x) { return x !== b; }); }

  function mistakeFx(b, p, ang, code) {
    var col = blade(p).rgb;
    if (stroke) { stroke.bad = true; stroke.mistakeAt = Date.now(); } /* [C3] 실수 직후 짧은 튕김 구간 표시 */
    S.combo = 0; S.comboT = 0;
    bladeDrop();
    b.flash = 0;
    b.hitT = 0.25;
    deflectSparks(b.x, b.y, col, ang);
    ring(b.x, b.y, '255,120,140', b.r * 0.8, b.r * 1.6);
    /* [A3] 튕긴 순간 규칙만 짧게 — 자세한 개수 비교는 피드/오답 카드가 맡는다 */
    if (b.kind === 'gcd' || b.kind === 'lcm') {
      floatText(b.x, b.y - b.r * 1.25, relMeta(b.kind).mark + ' ' + relMeta(b.kind).rule + '!', relMeta(b.kind).col, 13);
    }
    shake(6);
    /* [D2] 오답 전용음 — 소수·1 베기(hard)와 나누어떨어지지 않는 칼날을 소리로 구분 */
    SFX.play('wrong', { p: p, hard: code === 'prime-whole' || code === 'one-not-prime', x: panX(b.x) });
    showFeed(code, b, p);
    hitstop(0.03);   /* [C] 오답은 짧게 끊어 정답 베기와 손맛을 구분한다 */
  }

  /* --------------------------------------------------------------- input */
  function strokeBegin(x, y, id) {
    if (!isFinite(x + y)) return;
    strokeSeq++;
    stroke = { id: id, sx: x, sy: y, lx: x, ly: y, moved: 0, maxDisp: 0, cuts: 0, t: 0, blocks: {},
      bad: false, mistakeAt: 0, ang: 0, startAt: Date.now(), cutIds: {}, lastX: x, lastY: y };
  }
  function strokeMove(x, y) {
    if (!stroke || !isFinite(x + y)) return;
    var dx = x - stroke.lx, dy = y - stroke.ly;
    /* [C3] 이동 거리는 실제 거리로 — 맨해튼 합은 대각선 톡을 스와이프로 오인한다 */
    stroke.moved += Math.hypot(dx, dy);
    stroke.maxDisp = Math.max(stroke.maxDisp || 0, Math.hypot(x - stroke.sx, y - stroke.sy));
    /* [D2] 긴 스와이프는 지나온 거리마다 휘익 소리가 따라붙는다(속도=밝기).
       실제 재생 간격은 audio 쪽 스로틀(85ms)이 제한한다. */
    if (stroke.moved - (stroke.sndMoved || 0) > 130) {
      stroke.sndMoved = stroke.moved;
      SFX.play('slash', { p: S.prime, v: clamp(Math.hypot(dx, dy) / 55, 0.25, 1), x: panX(x) });
    }
    /* [C3] 절단 방향은 시작점이 아니라 지금 구간의 방향 — 곡선 스와이프에서도
       실제로 지나온 방향으로 갈라진다. 짧은 구간은 직전 방향을 유지한다 */
    if (Math.hypot(dx, dy) > 3) stroke.ang = Math.atan2(dy, dx);
    checkSlices(stroke.lx, stroke.ly, x, y, stroke.ang);
    if (!stroke) return;   /* 오답 카드가 열리며 스와이프가 끊긴 경우 */
    stroke.lx = x; stroke.ly = y;
  }
  /* cancelled=true면 시스템 취소(pointercancel·캡처 상실·일시정지) — 톡 베기는
     하지 않되, 이미 베어 둔 다중 보너스는 그대로 준다 */
  function strokeEnd(cancelled) {
    if (!stroke) return;
    var st = stroke;
    /* [C3] 이미 구간 판정으로 벤(또는 틀린) 스와이프는 톡으로 다시 베지 않는다 —
       살짝 움직이며 벤 수정이 뗄 때 한 번 더 베어지는 이중 판정 방지 */
    if (!cancelled && S && !S.done && !S.ending && (st.maxDisp || 0) < 10 && !st.cuts && !st.bad) {
      /* 톡 베기 — 짧게 찍은 경우만. 오래 누르고 있으면 그 사이 수정이 손가락
         아래로 들어와도 베어지지 않는다(의도 없는 베기 방지).
         판정점은 누른 곳과 뗀 곳의 중간 — 손가락이 살짝 미끄러져도 찍은 수정을 본다 */
      var tx = (st.sx + st.lx) / 2, ty = (st.sy + st.ly) / 2;
      if (Date.now() - (st.startAt || 0) < 450) {
        var b = blockAt(tx, ty);
        if (b) { hitAt(b, rnd(-0.6, 0.6)); }
        else if (S.boss && S.boss.state === 'live' &&
                 Math.hypot(tx - S.boss.x, ty - S.boss.y) < S.boss.r * 1.05) {
          bossSlice(S.prime, rnd(-0.6, 0.6));
        }
      } else {
        var held = blockAt(tx, ty);
        if (held) floatText(held.x, held.y - held.r * 1.25, '톡! 짧게 치면 베어져요', '#bfeaff', 12);
      }
    } else if (st.cuts >= 2 && S && !S.done && !S.ending) {   /* [C4] 종료 확정 뒤 다중 보너스 금지 */
      /* [C] 다중 베기 — 서로 다른 수정 개수 기준, 개수가 늘수록 가파르게, 피버 배율 적용.
         [E] 충전(bladeGain)과 칼날 보너스(bladeBonus)도 함께 유지한다.
         [C3] 중간에 함정을 벴어도 이미 베어 둔 몫까지 전부 취소하지는 않는다 —
         콤보 초기화·칼날 하락으로 이미 벌을 받았으므로 보너스는 절반만 줄인다 */
      var n = st.cuts;
      /* [D4] 다중 보너스는 4중까지만 이차로 키운다 — 5·6중은 이미 개별 베기·완성
         점수를 따로 받으므로, 상한이 없으면 한 번의 스와이프가 스테이지 점수를 지배한다 */
      var bn = Math.min(n, 4);
      var bonus = Math.round((30 * bn * (bn - 1) + 20 * (bn - 1)) * comboMult() * bladeBonus());
      if (st.bad) bonus = Math.round(bonus * 0.5);
      else bladeGain(1);
      addScore(bonus);
      pop(n + '중 슬라이스!',
        '+' + bonus + (st.bad ? ' 함정을 베어 보너스 절반' : (S.fever ? ' 피버 보너스' : ' 연속 베기 보너스')),
        st.bad ? '#ffb3c2' : (S.fever ? '#ffe08a' : '#a8f0ff'), 0.95);
      if (n >= 3) burst(st.lastX, st.lastY, 10 + n * 4);
      if (n >= 4 && !st.bad) { flash('168,240,255', 0.22); shake(5); }
      SFX.play('multi', { n: n });
    }
    if (stroke === st) stroke = null;
  }

  /* 한 스와이프에서 서로 다른 수정을 몇 개 벴는지 — 같은 수정 재베기는 세지 않는다.
     cuts 증가는 여기 한 곳뿐이다(doSplit·bossSlice 모두 이 함수 경유 — 이중 카운트 방지). */
  function registerStrokeCut(id, x, y, r) {
    if (!stroke || stroke.cutIds[id]) return;
    stroke.cutIds[id] = true;
    stroke.cuts++;
    stroke.lastX = x; stroke.lastY = y;
    if (stroke.cuts >= 2) {   /* [C3] 함정을 벤 뒤에도 다중 카운트는 이어진다(보너스만 절반) */
      floatText(x, y + (r || 30) * 1.15, stroke.cuts + '중!', stroke.bad ? '#ffb3c2' : (S.fever ? '#ffe08a' : '#a8f0ff'), 15);
      ring(x, y, S.fever ? '255,224,138' : '168,240,255', (r || 30) * 0.8, (r || 30) * 2.1);
    }
  }

  function checkSlices(x1, y1, x2, y2, ang) {
    if (!S || S.done || S.ending || wrongState) return;
    /* [C3] 실수 직후 0.28초는 칼날이 튕긴 구간 — 겹쳐 있는 수정 무리를 한 번의
       제스처로 연달아 틀리거나, 함정 뒤의 정답까지 한꺼번에 베지 않는다.
       구간은 소비되므로(다음 구간부터 다시 판정) 손을 떼지 않아도 회복된다 */
    if (stroke && stroke.mistakeAt && Date.now() - stroke.mistakeAt < 280) return;
    /* [C3] 한 구간에 걸린 수정은 배열 순서가 아니라 칼날이 지나온 순서(t)대로
       처리한다 — 먼저 벤 합성수가 뒤쪽 함정보다 먼저 확정돼야 억울하지 않다 */
    var hits = [], i, b, t;
    if (S.phase === 'boss' && S.boss && S.boss.state === 'live' &&
        !(S.boss.stroke === strokeSeq && S.boss.strokeP === S.prime)) {
      t = segCircleT(x1, y1, x2, y2, S.boss.x, S.boss.y, S.boss.r * (0.98 + bladeReach()));
      if (t >= 0) hits.push({ t: t, boss: true });
    }
    for (i = 0; i < S.blocks.length; i++) {
      b = S.blocks[i];
      if (b.state !== 'alive') continue;
      /* 같은 스와이프·같은 칼날로는 한 번만. [C3] 스와이프 중에 칼날을 바꿨으면
         (다른 손가락 버튼·숫자키) 같은 수정을 새 칼날로 다시 벨 수 있다 */
      if (b.stroke === strokeSeq && b.strokeP === S.prime) continue;
      t = blockHitT(x1, y1, x2, y2, b);
      if (t >= 0) hits.push({ t: t, b: b });
    }
    hits.sort(function (a, c) { return a.t - c.t; });
    for (i = 0; i < hits.length; i++) {
      if (wrongState) return;   /* 오답 카드가 열렸으면 같은 스와이프의 나머지는 베지 않는다 */
      var badBefore = !!(stroke && stroke.bad);
      if (hits[i].boss) {
        if (!S.boss || S.boss.state !== 'live') continue;
        S.boss.stroke = strokeSeq; S.boss.strokeP = S.prime;
        bossSlice(S.prime, ang);
      } else {
        b = hits[i].b;
        if (b.state !== 'alive') continue;
        b.stroke = strokeSeq; b.strokeP = S.prime;
        hitAt(b, ang);
      }
      if (wrongState) return;
      /* [C3] 이 구간에서 실수가 나왔으면 구간 나머지는 베지 않는다(연쇄 처벌 방지) */
      if (stroke && stroke.bad && !badBefore) return;
    }
  }
  function hitAt(b, ang) {
    b.hitT = 0.18;
    cutBlock(b, S.prime, ang);
  }
  function blockAt(x, y) {
    var best = null, bs = 1e9;
    for (var i = 0; i < S.blocks.length; i++) {
      var b = S.blocks[i];
      if (b.state !== 'alive') continue;
      var nd = blockNormDist(x, y, b, true);
      if (nd > 1) continue;
      /* [C3] 합성수와 함정이 겹쳐 있으면 합성수를 우선한다 — 찍은 자리에 둘 다
         있을 때 함정 쪽이 중심에 조금 더 가깝다는 이유로 벌받지 않게.
         함정만 있을 때, 또는 함정을 확실히 더 정확히 찍었을 때는 그대로 함정이다 */
      var score = nd + ((b.isPrime || b.isOne) ? 0.35 : 0);
      if (score < bs) { bs = score; best = b; }
    }
    return best;
  }

  function selectPrime(p) {
    if (!S || S.done || S.ending || wrongState) return;
    if (S.blades.indexOf(p) < 0) { SFX.play('locked'); toast('이 스테이지에서는 ×' + p + ' 칼날이 아직 잠겨 있어요', 1700); return; }
    if (S.prime === p) return;
    S.prime = p;
    S.coachSwitched = true; S.coachSwitchAt = S.elapsed;   /* [B4] 코칭 마지막 단계 */
    /* [C] 칼날 교체 하이라이트 잔상 제거 — 옛 칼날 색 궤적·절단선을 즉시 비워
       새 칼날 움직임부터 새 색으로만 그어진다(버튼 하이라이트도 CSS transition 없이 즉시 전환) */
    S.trail.length = 0;
    S.slashes.length = 0;
    S.trailFlash = 0;
    /* [B] 칼날을 실제로 바꾼 경우에만 자동 이동 보호를 푼다(의도한 베기).
       다음 판으로 칼날을 저장하지 않는다 — 시작 칼날은 항상 ×2 */
    S.kbGuardUntil = 0;
    SFX.play('blade', { p: p });   /* [D2] 칼날마다 다른 음정 */
    syncBlades();
    setPrompt(); /* 프롬프트의 '칼날 ×N'도 교체 즉시 갱신 */
  }

  /* keyboard target */
  function targetList() {
    var list = S.blocks.filter(function (b) { return b.state === 'alive'; });
    list.sort(function (a, b) { return (a.x - b.x) || (a.y - b.y) || (a.id - b.id); });
    return list;
  }
  function setKbTarget(b) { S.kbTargetId = b.id; S.kbTargetX = b.x; }
  /* [C3] 조준은 인덱스가 아니라 수정 id로 붙든다 — 수정이 움직이거나 새 수정이
     끼어들어도 조준이 다른 수정으로 건너뛰지 않는다. 조준하던 수정이 사라지면
     가장 가까운 수정으로 옮기되, 자동 이동 보호(0.6초)를 걸어 연타 오답을 막는다 */
  function kbTarget(list) {
    list = list || targetList();
    if (!list.length) { S.kbTargetId = 0; return null; }
    var i, b = null;
    for (i = 0; i < list.length; i++) if (list[i].id === S.kbTargetId) { b = list[i]; break; }
    if (!b) {
      var had = !!S.kbTargetId, lx = fin(S.kbTargetX, list[0].x), bd = 1e9;
      b = list[0];
      for (i = 0; i < list.length; i++) {
        var d = Math.abs(list[i].x - lx);
        if (d < bd) { bd = d; b = list[i]; }
      }
      if (had && S.kbMode) S.kbGuardUntil = Math.max(S.kbGuardUntil || 0, Date.now() + 600);
    }
    setKbTarget(b);
    return b;
  }
  function moveTarget(dir) {
    var list = targetList();
    if (!list.length) return;
    S.kbMode = true;
    var cur = kbTarget(list);
    /* [B] 조준 이동 속도 완화 — 키를 누르고 있어도 0.1초에 한 칸씩만 이동.
       [C3] 스로틀에 걸린 입력은 자동 이동 보호를 풀지 않는다(실제로 옮겼을 때만) */
    var now = Date.now();
    if (now - (S.kbMoveAt || 0) < 100) return;
    S.kbMoveAt = now;
    /* [C3] 끝에서는 반대쪽 끝으로 감긴다 — 막다른 곳에서 키가 죽지 않는다 */
    var idx = (list.indexOf(cur) + dir + list.length) % list.length;
    setKbTarget(list[idx]);
    S.kbGuardUntil = 0;   /* [B] 방향키로 직접 조준을 옮긴 경우에만 자동 이동 보호 해제 */
    SFX.play('tick');
  }
  function moveTargetEdge(last) {
    var list = targetList();
    if (!list.length) return;
    S.kbMode = true;
    S.kbMoveAt = Date.now();
    setKbTarget(last ? list[list.length - 1] : list[0]);
    S.kbGuardUntil = 0;
    SFX.play('tick');
  }
  /* [C3] Q/E — 잠긴 칼날은 건너뛰고 쓸 수 있는 칼날만 순환한다 */
  function cycleBlade(dir) {
    if (!S || wrongState || !S.blades.length) return;
    var i = S.blades.indexOf(S.prime);
    selectPrime(S.blades[(i + dir + S.blades.length) % S.blades.length]);
  }
  /* [C3] 보호 시간에 Enter를 눌러도 조용히 무시하지 않는다 — 왜 안 베어지는지 알린다 */
  function kbGuardFeedback(now, b) {
    if (now - (S.kbGuardFxAt || 0) < 350) return;
    S.kbGuardFxAt = now;
    SFX.play('tick');
    floatText(b ? b.x : W / 2, b ? b.y - b.r * 1.35 : H * 0.42,
      '조준이 바뀌었어요 · 잠깐만요', '#bfeaff', 12);
  }
  function slashTarget() {
    if (wrongState || !S || S.done || S.ending) return;
    S.kbMode = true;
    var now = Date.now();
    /* [B] 조준 자동 이동 완화 — 베어 낸 수정이 사라지면 조준이 다음 수정으로
       넘어간다. 그 상태에서 칼날도 안 바꾸고 Enter를 연타하면 의도치 않은
       오답이 되므로:
       · 키보드 베기 사이 최소 0.3초(바뀐 남은 수를 읽을 시간)
       · 대상이 다음 수정으로 자동 이동한 뒤 0.6초는 Enter를 받지 않음
         (칼날 교체나 방향키 이동으로 의도를 보이면 즉시 해제)
       [C3] 보스전에도 같은 간격을 적용한다 — 예전에는 보스만 연타가 그대로
       들어가 틀린 칼날 연타로 시간만 깎였다 */
    if (S.phase === 'boss' && S.boss && S.boss.state === 'live') {
      if (now < (S.kbGuardUntil || 0)) { kbGuardFeedback(now, null); return; }
      if (now - (S.kbSlashAt || 0) < 300) return;
      var boss = S.boss, idx = boss.idx;
      slashLine(boss.x - boss.r * 1.15, boss.y + boss.r * 0.8,
        boss.x + boss.r * 1.15, boss.y - boss.r * 0.8);
      SFX.play('slash', { p: S.prime, v: 0.6, x: panX(boss.x) });
      bossSlice(S.prime, rnd(-0.7, 0.7));
      S.kbSlashAt = now;
      if (!S.boss || S.boss.idx !== idx || S.boss.state !== 'live') S.kbGuardUntil = now + 500;
      return;
    }
    var b = kbTarget();
    if (!b) return;
    if (now < (S.kbGuardUntil || 0)) { kbGuardFeedback(now, b); return; }
    if (now - (S.kbSlashAt || 0) < 300) return;
    slashLine(b.x - b.r * 1.3, b.y + b.r * 0.9, b.x + b.r * 1.3, b.y - b.r * 0.9);
    SFX.play('slash', { p: S.prime, v: 0.6, x: panX(b.x) });   /* [D2] 키보드 베기도 같은 휘익 */
    hitAt(b, rnd(-0.8, 0.8));
    S.kbSlashAt = now;
    if (b.state !== 'alive') S.kbGuardUntil = now + 600;
    else S.kbTargetX = b.x;
  }
  function slashLine(x1, y1, x2, y2, p) {
    if (!S || !isFinite(x1 + y1 + x2 + y2)) return;
    S.slashes.push({ x1: x1, y1: y1, x2: x2, y2: y2, life: 0.2, max: 0.2, p: p || S.prime });
    capFx(S.slashes, 12);
  }

  /* ------------------------------------------------------------------ fx */
  function shake(m) { if (S) S.shake = Math.max(S.shake, REDUCED ? m * 0.25 : m); }
  /* [C] 히트스톱 — 이미 걸린 더 긴 정지를 덮어쓰지 않고, 모션 축소 설정에서는 짧게 */
  function hitstop(sec) { if (S) S.freeze = Math.max(S.freeze || 0, REDUCED ? sec * 0.35 : sec); }
  function flash(col, a) { if (S) { S.flashCol = col; S.flash = Math.max(S.flash, REDUCED ? a * 0.4 : a); } }
  /* 파티클 상한 — 어떤 연출이 겹쳐도 배열이 무한히 자라지 않게 가장 오래된 것부터 버린다 */
  function capFx(arr, max) { if (arr.length > max) arr.splice(0, arr.length - max); }
  function capParts() { if (S) capFx(S.parts, 260); }

  function addScore(v) { if (S) S.score = fin(S.score, 0) + Math.round(fin(v, 0)); }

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
    S.comboPulse = 1;   /* [C] 콤보 숫자가 한 번 튀는 펀치 — drawOverlay에서 감쇠와 함께 쓴다 */
    var tier = feverTier();
    S.comboMax = tier >= 2 ? 3.8 : (tier ? 3.4 : 2.6); /* [D4] 피버·슈퍼 피버는 유지 시간도 단계 보상 */
    S.comboT = S.comboMax;
    if (S.combo > S.maxCombo) S.maxCombo = S.combo;
    if (tier > prevTier) {
      pop(tier >= 2 ? '슈퍼 피버!' : '피버!', S.combo + ' 콤보 · 베기 점수 ×' + comboMult().toFixed(1), '#ffe08a', 1.1); /* [D4] 완성·통과 고정 보너스에는 배율이 붙지 않음을 문구로 구분 */
      flash('255,214,110', tier >= 2 ? 0.38 : 0.28);
      shake(tier >= 2 ? 8 : 6);
      burst(W / 2, H * 0.34, tier >= 2 ? 30 : 20);
      SFX.play('fever');
    } else if (S.combo > 1 && S.combo % 5 === 0) {
      /* [C] 5콤보마다 마일스톤 — 팝업 슬롯을 쓰지 않고 콤보 숫자 아래에 띄운다 */
      floatText(W - 74, H * 0.17 + 56 /* [C5] 콤보 글자+게이지 바 아래 */, S.combo + ' 콤보!', '#ffe08a', 16);
      ring(W - 74, H * 0.17, '255,214,110', 10, 44);
      SFX.play('combo', { n: S.combo });   /* [D2] 실제 콤보 수 → audio가 5음계 음정으로 변환 */
    }
    syncFever();
  }

  /* ------------------------------------------------------------ 칼날 성장
     콤보(2.6초 타이머)와 분리된 누적 축. 정답 행동마다 충전이 쌓여 Lv.0~4로
     각성하고, 실패하면 1단계만 하락한다(전부 잃지 않음). 콤보 타이머가
     꺼져도 칼날은 그대로 — '잘한 만큼 남는다'가 이 시스템의 약속이다.
     효과는 연출·보너스·합성수 판정 폭뿐, 정답 판정(validPrime)은 불변. */
  var BLADE_TIERS = ['일반 칼날', '빛나는 칼날', '예리한 칼날', '수정 칼날', '전설 칼날'];
  var BLADE_AT = [0, 5, 12, 20, 30];   /* [D4] 각 티어 도달 충전량 — 예전 곡선은 ① 중반(12번째 수정)에 Lv.4가 끝나 성장이 사라졌다 */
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
    S.bladeCharge = Math.min(34, (S.bladeCharge || 0) + n); /* [D4] Lv.4 위 4칸은 하락 때 일부 보존되는 완충 */
    S.bladeTier = bladeTierOf(S.bladeCharge);
    if (S.bladeTier > (S.bladeMax || 0)) S.bladeMax = S.bladeTier;
    if (S.bladeTier > before) {
      pop('⚔ 칼날 각성 Lv.' + S.bladeTier,
        BLADE_TIERS[S.bladeTier] + ' — 궤적이 넓어지고 보너스 +' + (S.bladeTier * 8) + '%',
        '#ffe6a6', 1.1);
      SFX.play('item'); /* [D4] 각성은 피버와 다른 소리 — 두 보상이 같은 신호로 뭉개지지 않게 */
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
    /* 1단계 하락하되 그 단계 중간에서 시작 — 3~5번 정답이면 복구된다.
       [D4] 티어 위로 쌓아 둔 초과 충전은 최대 2칸까지 보존해, 오래 유지한 만큼 덜 억울하게 */
    var lo = BLADE_AT[tier - 1], hi = BLADE_AT[tier];
    S.bladeCharge = lo + Math.floor((hi - lo) / 2) +
      Math.min(2, Math.max(0, (S.bladeCharge || 0) - hi));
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
    if (!S || !isFinite(x + y)) return;
    /* [C5] 가장자리 수정 위 문구가 캔버스 밖으로 잘리지 않게 중심을 안으로 당긴다.
       한글 한 글자 폭 ≈ 글자 크기라 절반 폭을 넉넉히 잡는다. */
    var fs = size || 13;
    var half = Math.min(W / 2, String(text).length * fs * 0.52 + 4);
    x = clamp(x, half, Math.max(half, W - half));
    y = clamp(y, 16, Math.max(16, H - 14));
    S.floats.push({ x: x, y: y, vy: -46, life: 1.1, max: 1.1, text: text, col: col, size: fs });
    if (S.floats.length > 26) S.floats.shift();
  }
  /* 배너(pops) — 같은 자리에 겹쳐 뭉개지지 않게 우선순위로 자리를 나눈다(drawOverlay).
     prio 2=주 배너(완전 분해·보스·실수) 중앙, 1=보조(칼날 각성·피버·다중) 위/아래 작게.
     같은 제목이 연달아 뜨면 새 배너를 쌓지 않고 ×N으로 병합해 최신 내용으로 갱신한다. */
  function pop(title, sub, col, life, prio) {
    if (!S) return;
    prio = prio || 1;
    for (var i = 0; i < S.pops.length; i++) {
      if (S.pops[i].title === title) {
        var o = S.pops[i];
        o.t = 0; o.life = life || 0.9; o.sub = sub || ''; o.col = col || '#ffe6a6';
        o.prio = Math.max(o.prio || 1, prio); o.count = (o.count || 1) + 1;
        return;
      }
    }
    if (S.pops.length >= 3) {
      var vi = 0;
      for (var j = 1; j < S.pops.length; j++) if ((S.pops[j].prio || 1) < (S.pops[vi].prio || 1)) vi = j;
      if (prio < (S.pops[vi].prio || 1)) return;   /* 주 배너만 가득하면 보조 배너는 띄우지 않는다 */
      S.pops.splice(vi, 1);
    }
    S.pops.push({ t: 0, life: life || 0.9, title: title, sub: sub || '', col: col || '#ffe6a6', prio: prio, count: 1 });
  }

  var POLY = [[0, -1.12], [0.6, -0.56], [0.78, 0.14], [0.36, 1.02], [-0.36, 1.02], [-0.78, 0.14], [-0.6, -0.56]];
  function deflectSparks(x, y, rgb, ang) {
    for (var i = 0; i < 14; i++) {
      var a = ang + rnd(-1.4, 1.4), sp = rnd(120, 380);
      S.parts.push({
        kind: i % 2 ? 'streak' : 'spark', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        g: 700, life: rnd(0.2, 0.5), max: 0.5, r: rnd(1, 2.4), rgb: '255,196,120'
      });
    }
    capParts();
  }

  /* [C] 베기 파편 — 개수는 그대로, 절반은 절단면 법선 방향으로 길게 튀는 streak로 바꿔
     '베어 갈라졌다'는 방향감을 준다(ang 없으면 기존처럼 사방으로) */
  function scatter(x, y, p, n, ang) {
    var col = blade(p).rgb;
    var hasAng = isFinite(ang);
    for (var i = 0; i < n; i++) {
      var streak = hasAng && i % 2 === 0;
      var a, sp;
      if (streak) {
        /* 법선 양쪽(±) + 베기 방향 성분을 섞어 절단면을 따라 흩어지게 */
        a = ang + (i % 4 === 0 ? 1.57 : -1.57) + rnd(-0.55, 0.55);
        sp = rnd(170, 420);
      } else {
        a = rnd(0, 6.28); sp = rnd(60, 300);
      }
      S.parts.push({
        kind: streak ? 'streak' : 'spark', x: x, y: y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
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
        vx: nx * rnd(150, 260) + b.vx * 0.3, vy: ny * rnd(150, 260) + b.vy * 0.25 - 55,
        /* [C] 반쪽마다 바깥쪽으로 굴러 나가게 회전 방향을 갈라 준다 */
        g: 900, rot: b.rot, rotV: side * rnd(2.2, 4.4), r: b.r, cut: ang, side: side,
        life: 0.7, max: 0.7, rgb: rgb, alpha: 1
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
        kind: i % 2 ? 'streak' : 'spark', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
        g: 680, life: rnd(0.35, 0.85), max: 0.85, r: rnd(1.4, 3.6), rgb: pick(['255,236,170', '168,240,255', '255,255,255'])
      });
    }
    capParts();
  }
  function ring(x, y, rgb, r0, r1) {
    if (!S || !isFinite(x + y + r0 + r1)) return;
    S.rings.push({ x: x, y: y, rgb: rgb, r0: r0, r1: r1, life: 0.42, max: 0.42 });
    capFx(S.rings, 24);
  }
  function addOrb(x, y, p) {
    if (!S || !isFinite(x + y)) return;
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
    /* [D5] 죽은 이펙트는 splice(뒤 원소 전체 이동) 대신 제자리 압축으로 걷어낸다.
       순회 순서·남는 순서는 기존과 같다. */
    var i, o, w;
    w = 0;
    for (i = 0; i < S.parts.length; i++) {
      o = S.parts[i];
      o.life -= dt;
      if (!(o.life > 0) || !isFinite(o.x + o.y)) continue;
      o.vy += o.g * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.vx *= Math.pow(0.55, dt); /* [C] 프레임률·슬로모와 무관한 감쇠 */
      S.parts[w++] = o;
    }
    S.parts.length = w;
    w = 0;
    for (i = 0; i < S.shards.length; i++) {
      o = S.shards[i];
      o.life -= dt;
      if (!(o.life > 0) || !isFinite(o.x + o.y)) continue;
      o.vy += (o.g || 900) * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.rotV * dt;
      o.alpha = clamp(o.life / o.max / 0.35, 0, 1);   /* [C] 반쪽은 또렷하게 날다 마지막 35%에서만 사라진다 */
      S.shards[w++] = o;
    }
    S.shards.length = w;
    w = 0;
    for (i = 0; i < S.rings.length; i++) {
      o = S.rings[i]; o.life -= dt;
      if (o.life > 0) S.rings[w++] = o;
    }
    S.rings.length = w;
    w = 0;
    for (i = 0; i < S.floats.length; i++) {
      o = S.floats[i]; o.life -= dt;
      if (!(o.life > 0) || !isFinite(o.x + o.y)) continue;
      o.y += o.vy * dt; o.vy *= Math.pow(0.013, dt);
      S.floats[w++] = o;
    }
    S.floats.length = w;
    w = 0;
    for (i = 0; i < S.orbs.length; i++) {
      o = S.orbs[i]; o.t += dt;
      if (o.t < o.life) S.orbs[w++] = o;
    }
    S.orbs.length = w;
    w = 0;
    for (i = 0; i < S.pops.length; i++) {
      o = S.pops[i]; o.t += dt;
      if (o.t < o.life) S.pops[w++] = o;
    }
    S.pops.length = w;
    w = 0;
    for (i = 0; i < S.slashes.length; i++) {
      o = S.slashes[i]; o.life -= dt;
      if (o.life > 0) S.slashes[w++] = o;
    }
    S.slashes.length = w;
    if (S.chainFx) {
      S.chainFx.t += dt;
      if (!(S.chainFx.t < S.chainFx.life)) S.chainFx = null;
    }
    /* 궤적 노화는 updateTrailOnly 한 곳에서만 — 여기서 또 늙히면 실효 수명이 절반이 된다 [C] */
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
    var firstFloor = floors[0];
    pop(S.stage.boss.name,
      S.stage.boss.intro + (firstFloor && firstFloor.kind !== 'factor'
        ? ' 첫 방패는 ' + relLabel(firstFloor.kind, firstFloor.a, firstFloor.b) + ' — ' + relMeta(firstFloor.kind).rule + '이에요.'
        : ''),
      '#ffd0a6', 2.4, 2);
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
    /* [C2] 최종 층 — 결전 구간 표시. 판정·시간은 그대로, 연출만 달라진다 */
    b.final = i >= b.floors.length - 1;
    /* [A3] 층이 바뀔 때마다 프롬프트를 새 요청으로 교체한다(이전 층 GCD 문구가 남지 않게).
       관계 층 전환은 배너로도 알린다 — GCD↔LCM이 번갈아 나오는 최종 보스에서
       '규칙이 바뀌었다'는 신호가 없으면 직전 규칙으로 계속 베게 된다. */
    setPrompt();
    if (b.final && i > 0) {
      pop('최종 층!' + (f.kind !== 'factor' ? ' ' + relMeta(f.kind).mark + ' ' + relMeta(f.kind).ko : ''),
        f.kind !== 'factor'
          ? relFactorText(f.a, f.b) + ' — ' + relMeta(f.kind).rule
          : b.name + ' — 마지막 방패를 깨세요',
        f.kind !== 'factor' ? relMeta(f.kind).col : '#ffb37a', 1.5, 2);
      flash('255,140,80', 0.24); shake(10);
      ring(b.x, b.y, f.kind !== 'factor' ? relMeta(f.kind).rgb : '255,150,90', b.r * 0.5, b.r * 2.8);
      SFX.play('bossWarn');
    } else if (i > 0 && f.kind !== 'factor') {
      var prevKind = b.floors[i - 1] && b.floors[i - 1].kind;
      pop(relMeta(f.kind).mark + ' ' + relMeta(f.kind).ko + ' 방패!',
        (prevKind && prevKind !== f.kind && prevKind !== 'factor' ? '규칙 전환! ' : '') +
          relFactorText(f.a, f.b) + ' — ' + relMeta(f.kind).rule,
        relMeta(f.kind).col, 1.35, 2);
      ring(b.x, b.y, relMeta(f.kind).rgb, b.r * 0.45, b.r * 2.5);
    }
    b._needKey = '';
  }
  function bossSlice(p, ang) {
    var b = S.boss;
    if (!b || b.state !== 'live' || S.done || S.ending || wrongState) return;
    var f = b.cur;
    S.stat.attempts++;   /* [C4] 보스 베기도 시도·정답 통계에 포함 — 리포트 '벤 수정/틀린 베기' 과소집계 수정 */
    if ((b.need[p] || 0) > 0) {
      S.stat.good++;
      b.need[p]--;
      if (b.need[p] <= 0) delete b.need[p];
      b.remaining = productOf(b.need);
      b.life = b.remaining;
      b.hitT = 0.2; b.flash = 1; b.crack = clamp(1 - b.remaining / b.maxLife, 0, 1);
      b.recoil = 1; b.recoilAng = fin(ang, 0);
      registerStrokeCut('boss' + b.idx, b.x, b.y, b.r);
      bladeGain(1);
      addCombo(1);
      /* [D4] 예전 220+40×콤보는 상한이 없어 콤보 40이면 한 대가 2,400점(일반 베기 상한의
         8배)까지 부풀고 보스 구간이 스테이지 점수의 절반 이상을 차지했다.
         콤보 항을 16에서 캡하고 일반 베기와 같은 피버 배율을 적용해 최대 약 870점으로 묶는다 */
      addScore((170 + 10 * Math.min(16, S.combo)) * comboMult() * bladeBonus());
      shake(6);
      hitstop(0.05);
      S.trailFlash = 1;
      SFX.play('bossHit');
      slashLine(b.x - Math.cos(ang) * b.r * 1.15, b.y - Math.sin(ang) * b.r * 1.15,
        b.x + Math.cos(ang) * b.r * 1.15, b.y + Math.sin(ang) * b.r * 1.15, p);
      scatter(b.x + rnd(-b.r * 0.5, b.r * 0.5), b.y + rnd(-b.r * 0.5, b.r * 0.5), p, 12, ang);
      ring(b.x, b.y, blade(p).rgb, b.r * 0.6, b.r * 1.7);
      floatText(b.x, b.y - b.r * 0.9,
        f.kind !== 'factor'
          ? relMeta(f.kind).mark + ' ' + relMeta(f.kind).verb + ' ×' + p + ' ✓' +
              (needCount(b.need) === 0 ? ' 방패 파괴!' : ' · 남은 곱 ' + disp(b.remaining))
          : ((S.stage && S.stage.showExpo && b.remaining > 1)
              ? D.expo(D.factorize(b.remaining).f) + ' 남음'
              : (b.remaining > 1 ? disp(b.remaining) : '1')),
        f.kind !== 'factor' ? relMeta(f.kind).col : '#ffe9b8', 15);
      b.chain.push(p);
      chainShow(f.kind === 'factor' ? String(f.target) : relLabel(f.kind, f.a, f.b),
        b.chain, b.chainTotal, needCount(b.need) === 0, 0, f.target,
        { orig: f.target, remaining: b.remaining, kind: f.kind, a: f.a, b: f.b, prime: p });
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
        pop('약점 노출!', '마지막 소인수 하나 — 지금 베세요', '#ffb37a', 1.0, 2);
        ring(b.x, b.y, '255,150,90', b.r * 0.7, b.r * 2.4);
        flash('255,160,90', 0.2);
        shake(10);
        hitstop(0.08);
        SFX.play('fever');
      }
      if (left === 0) bossLayerBreak();
    } else {
      var code = plainWrongCode(b.remaining, p, b.need) || 'not-divisor';
      if (f.kind === 'gcd') {
        var fa = D.factorize(f.a).f, fb = D.factorize(f.b).f;
        /* [A] 공통인데 개수 초과면 gcd-duplicate, 한쪽에만 있으면 gcd-extra로 구분 */
        code = ((fa[p] || 0) > 0 && (fb[p] || 0) > 0) ? 'gcd-duplicate'
          : (((fa[p] || 0) > 0 || (fb[p] || 0) > 0) ? 'gcd-extra' : 'not-divisor');
      } else if (f.kind === 'lcm') {
        var fa2 = D.factorize(f.a).f, fb2 = D.factorize(f.b).f;
        code = ((fa2[p] || 0) > 0 || (fb2[p] || 0) > 0) ? 'lcm-extra' : 'not-divisor';
      }
      noteMiss(code);
      if (stroke) { stroke.bad = true; stroke.mistakeAt = Date.now(); }
      S.combo = 0; S.comboT = 0;
      bladeDrop();
      b.shieldFlash = 0.5;
      b.rage = Math.min(1, fin(b.rage, 0) + 0.34);
      b.recoil = Math.max(fin(b.recoil, 0), 0.6); b.recoilAng = fin(ang, 0);
      b.t = Math.max(0.1, b.t - 1.6);
      deflectSparks(b.x, b.y + b.r * 0.6, '255,140,150', ang);
      if (f.kind === 'gcd' || f.kind === 'lcm') {
        floatText(b.x, b.y - b.r * 1.25, relMeta(f.kind).mark + ' ' + relMeta(f.kind).rule + '!', relMeta(f.kind).col, 14);
      }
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
    /* [C2] 방패가 수정 반쪽으로 쪼개져 날아간다 — 일반 수정의 절단 연출 재사용 */
    var pseudo = { isPrime: !b.cur || b.cur.kind === 'factor', kind: b.cur && b.cur.kind,
      x: b.x, y: b.y, vx: 0, vy: 0, rot: 0, r: b.r * 0.92 };
    splitShards(pseudo, rnd(-0.7, 0.7), '255,214,130').forEach(function (sh) {
      sh.life = sh.max = 1.0; S.shards.push(sh);
    });
    capFx(S.shards, 24);
    ring(b.x, b.y, '255,232,170', b.r * 0.5, b.r * 3.2);
    ring(b.x, b.y, '255,160,90', b.r * 0.3, b.r * 2.1);
    flash('255,240,200', last ? 0.42 : 0.3);
    shake(last ? 18 : 14);
    hitstop(last ? 0.1 : 0.07);
    SFX.play('bossFloor');
    if (last) {
      pop('코어 붕괴!',
        b.cur && b.cur.kind !== 'factor'
          ? relLabel(b.cur.kind, b.cur.a, b.cur.b) + ' = ' + b.cur.target + ' · ' + relMeta(b.cur.kind).rule
          : '마지막 층까지 무너졌다',
        '#ffe9b8', 1.25, 2);
    } else {
      var nf = b.floors[b.idx + 1];
      var nxt = nf.kind === 'factor' ? String(nf.n) : relLabel(nf.kind, nf.a, nf.b);
      /* [A3] 다음 방패 예고에 규칙까지 — 전환 배너가 뜨기 전에 마음의 준비를 한다 */
      pop('방패 파괴!',
        (b.idx + 1) + ' / ' + b.floors.length + ' 층 · 다음 ' + nxt +
          (nf.kind !== 'factor' ? ' — ' + relMeta(nf.kind).rule : ''),
        '#ffe9b8', 1.1, 2);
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
    b.t = fin(b.t, b.maxT) - dt;
    var sec = Math.ceil(b.t);
    if (sec <= 5 && sec > 0 && sec !== b.beepSec) { b.beepSec = sec; SFX.play('countdown', { n: 6 - sec }); }
    if (b.t <= 0) {
      b.t = b.maxT;
      b.beepSec = 0;
      noteMiss('missed');
      S.combo = 0; S.comboT = 0;   /* [C4] 콤보 타이머도 함께 초기화 */
      bladeDrop();   /* [E15] 시간 초과 시 칼날 1단계 하락 */
      shake(10);
      flash('255,90,120', 0.18);
      SFX.play('warn');
      /* [C4] 실제로는 타이머만 다시 차고 베어 둔 방패는 유지된다 — 문구를 실제 동작과 맞춘다 */
      toast('시간이 다시 찼어요 — 남은 방패를 마저 베세요', 2200);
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
    hitstop(0.12);
    SFX.play('bossBreak');
    pop('격파!', b.name + ' — 코어가 1이 되었다', '#ffe9b8', 1.2, 2);
    /* [C2] 승리 불티 — 코어에서 금빛 입자가 거꾸로 솟아오른다 (상한 있는 파티클) */
    if (!REDUCED) {
      for (var vi = 0; vi < 34; vi++) {
        S.parts.push({
          kind: 'spark', x: b.x + rnd(-1, 1) * b.r, y: b.y + rnd(-0.4, 0.8) * b.r,
          vx: rnd(-36, 36), vy: rnd(-260, -120), g: -140,
          life: rnd(0.7, 1.25), max: 1.25, r: rnd(1.6, 3.4),
          rgb: pick(['255,232,170', '255,200,96', '168,240,255'])
        });
      }
      capParts();
    }
    ring(b.x, b.y, '255,255,255', b.r * 0.2, b.r * 2.4);
    S.phase = 'done';
    S.ending = true;   /* [C4] 격파 연출 중 추가 판정 차단 */
    S.pending = { t: 1.25, fn: function () { S.boss = null; stageClear(); } };
  }

  /* ---------------------------------------------------------------- update */
  function update(dt) {
    if (!S || S.done) return;
    dt = Math.max(0, fin(dt, 0));
    /* [D] NaN이 한 번 섞이면 타이머·점수가 영원히 멈추므로 핵심 수치를 매 프레임 되돌린다 */
    S.elapsed = fin(S.elapsed, 0); S.freeze = fin(S.freeze, 0);
    S.shake = fin(S.shake, 0); S.flash = fin(S.flash, 0);
    S.comboT = fin(S.comboT, 0); S.taLeft = fin(S.taLeft, 0);
    S.waveT = fin(S.waveT, 0); S.gapT = fin(S.gapT, 0);
    if (S.pending) S.pending.t = fin(S.pending.t, 0);
    if (S.freeze > 0) {
      /* [C] 히트스톱 — 세계는 멈추되 파편·궤적·흔들림은 슬로모로 흘러 '맞았다'는 여운을 남긴다.
         콤보 타이머·스폰·블록 이동은 기존처럼 정지한다 */
      S.freeze -= dt;
      updateFx(dt * 0.22);
      S.shake *= Math.pow(0.0025, dt / 0.35);
      if (S.shake < 0.2) S.shake = 0;
      S.flash *= Math.pow(0.02, dt / 0.2);
      updateTrailOnly(dt * 0.55);
      return;
    }
    S.elapsed += dt;
    if (S.mode === 'timeattack') {
      S.taLeft -= dt;
      /* 타임어택 막판 5초 카운트 — 초가 줄수록 높은 틱 */
      var taSec = Math.ceil(S.taLeft);
      if (taSec <= 5 && taSec > 0 && taSec !== S.taBeep) { S.taBeep = taSec; SFX.play('countdown', { n: 6 - taSec }); }
      /* [A4] 중간 안내 — 절반·막판에 목표를 다시 짚어 준다 */
      if (taSec === 30 && S.taMark > 30) { S.taMark = 30; toast('30초 남았어요 — 콤보를 끊지 마세요', 1600); }
      if (taSec === 10 && S.taMark > 10) { S.taMark = 10; toast('10초! 완성 보너스까지 노리세요', 1600); }
      if (S.taLeft <= 0) {
        S.taLeft = 0;
        if (stroke) strokeEnd(true);   /* [A4] 진행 중이던 연속 베기 보너스 정산 */
        settleRemnants();
        endRun('timeattack'); return;
      }
    }
    if (S.mode === 'endless') {
      S.waveT += dt;
      if (S.waveT > 16) {
        S.waveT = 0; S.wave++;
        S.gap = Math.max(0.75, 1.25 - S.wave * 0.04);
        /* [B2] 동시 수·수정 난이도·속도가 겹쳐 오르지 않게 속도 하락을 완만하게.
           동시 5개 웨이브에서도 비행 하한을 지켜 판단 시간을 보장한다(실효 약 2.8초) */
        S.flight = Math.max(1.75, 2.05 - (S.wave - 1) * 0.04);
        /* [A4] 무엇이 어려워지는지 웨이브마다 구체적으로 알린다 */
        toast('웨이브 ' + S.wave + (S.wave === 3 ? ' — 동시 수정 4개'
          : (S.wave === 5 ? ' — 동시 수정 5개' : ' — 조금 빨라집니다')), 1500);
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
      if (S.comboT <= 0) {
        /* [D4] 피버(8콤보+)가 시간 만료로 꺼지면 한 번만 알린다 — 실수로 끊긴 경우와 구분 */
        if (S.combo >= 8) floatText(W - 74, H * 0.17 + 56 /* [C5] 콤보 글자+게이지 바 아래 */, '피버 종료', '#ffd0a6', 14);
        S.combo = 0; S.comboMax = 2.6;
      }
    }
    /* 칼날 글로우는 티어를 향해 천천히 따라간다(배경 점등 연출용) */
    S.bladeGlow = (S.bladeGlow || 0) + ((S.bladeTier || 0) - (S.bladeGlow || 0)) * Math.min(1, dt * 2.2);
    S.shake *= Math.pow(0.0025, dt / 0.35);
    if (S.shake < 0.2) S.shake = 0;
    S.flash *= Math.pow(0.02, dt / 0.2);
    if (S.phase === 'fly') { updateSpawn(dt); updateBlocks(dt); }
    else if (S.phase === 'boss' || (S.boss && S.boss.state === 'down')) { updateBoss(dt); }
    updateFx(dt);
    updateTrailOnly(dt);
  }
  function updateTrailOnly(dt) {
    var w = 0;   /* [D5] splice 대신 제자리 압축 */
    for (var i = 0; i < S.trail.length; i++) {
      S.trail[i].age += dt;
      if (S.trail[i].age <= TRAIL_LIFE) S.trail[w++] = S.trail[i];
    }
    S.trail.length = w;
    /* [C] 베기 직후 펄스 감쇠 — 히트스톱 중에도 흘러야 해서 이 경로에 둔다 */
    if (S.trailFlash > 0) S.trailFlash = Math.max(0, S.trailFlash - dt * 5.5);
    if (S.comboPulse > 0) S.comboPulse = Math.max(0, S.comboPulse - dt * 4.2);
  }

  function nextChallengeRound() {
    if (S.mode !== 'challenge') return;
    if (S.roundIdx + 1 >= D.CHALLENGE.length) { stageClear(); return; }
    S.roundIdx++;
    S.spawned = 0;   /* [C4] 라운드별 HUD 분모가 누적되지 않게 */
    resetStageStat(S.roundIdx);
    S.queue = challengeQueue(D.CHALLENGE[S.roundIdx].list);
    S.roundTotal = S.queue.length;
    S.wavePend = 0; S.wavePlan = []; S.gapT = 0.7;
    S.hearts = 1;   /* [A4] 실수 1회 규칙과 하트 표시 일치 */
    S.maxHearts = 1;
    pop('함정 ' + (S.roundIdx + 1) + ' 라운드', CHALLENGE_TIPS[S.roundIdx] + ' · 실수하면 끝!', '#ffd0a6', 1.6, 2);
    SFX.play('start');
  }
  function failChallenge(code) {
    /* [A4+C4] ending·challengeFailed 가드 — 실패 연출 0.5초 동안 다른 수정 이탈이
       pending을 계속 리셋해 종료가 미뤄지고 실패가 중복 처리되던 문제 방지.
       ending을 함께 세워야 스폰·베기·통과 등 C4 종료 가드가 챌린지 실패에도 걸린다 */
    if (S.mode !== 'challenge' || S.done || S.ending || S.challengeFailed) return;
    S.ending = true;
    S.challengeFailed = true;
    S.hearts = 0;
    pop('실수!', (MISS[code] || {}).label || '', '#ff9db5', 1.2, 2);
    flash('255,90,120', 0.4);
    shake(16);
    SFX.play('warn');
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
      if (bgRect._src !== im || bgRect._cw !== W || bgRect._ch !== H) layoutBg();
      var k = 1 + Math.sin(t * 0.25) * 0.008;
      c.save();
      c.translate(W / 2, H / 2);
      c.scale(k, k);
      c.translate(-W / 2, -H / 2);
      c.drawImage(im, bgRect.x, bgRect.y, bgRect.w, bgRect.h);
      c.restore();
    } else {
      if (!bgGrad || !bgGrad.fb || bgGradKey !== W + 'x' + H) {
        var g = c.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#081428'); g.addColorStop(0.55, '#0d2340'); g.addColorStop(1, '#050b18');
        bgGrad = bgGrad || {}; bgGrad.fb = g; bgGradKey = W + 'x' + H;
      }
      c.fillStyle = bgGrad.fb; c.fillRect(0, 0, W, H);
    }
    /* 어두운 결 — 수정과 칼날이 떠 보이게 (그라디언트는 크기 바뀔 때만 다시 만든다) */
    var gk = W + 'x' + H;
    if (!bgGrad || !bgGrad.vg || bgGradKey !== gk) {
      bgGradKey = gk;
      var vg0 = c.createLinearGradient(0, 0, 0, H);
      vg0.addColorStop(0, 'rgba(4,10,24,.55)');
      vg0.addColorStop(0.42, 'rgba(4,10,24,.18)');
      vg0.addColorStop(1, 'rgba(3,8,20,.62)');
      var rv0 = c.createRadialGradient(W / 2, H * 0.52, Math.min(W, H) * 0.16, W / 2, H * 0.52, Math.max(W, H) * 0.78);
      rv0.addColorStop(0, 'rgba(90,180,255,.10)');
      rv0.addColorStop(1, 'rgba(0,0,0,.42)');
      bgGrad = { vg: vg0, rv: rv0, fb: bgGrad && bgGrad.fb };
    }
    c.fillStyle = bgGrad.vg; c.fillRect(0, 0, W, H);
    c.fillStyle = bgGrad.rv; c.fillRect(0, 0, W, H);
    drawCaveFrame(t);   /* [D3] 종유석·바위 테두리·빛줄기 — 중앙 플레이 영역은 비운다 */
    if (S && S.fever) {
      /* [D3] 피버 — 평면 금빛 위에 가장자리 비네트(캐시 그라디언트)와
         솟는 불씨 16개를 얹는다. 불씨는 결정적 위치라 배열·할당이 없고,
         모션 축소에서는 비네트만 정적으로 남는다. */
      c.fillStyle = 'rgba(255,190,60,' + (0.03 + S.fever * 0.018 + (REDUCED ? 0 : 0.013 * Math.sin(t * 6))).toFixed(3) + ')';
      c.fillRect(0, 0, W, H);
      var fk = 'fever|' + W + 'x' + H;
      var fg = gradCache[fk];
      if (!fg) {
        if (gradCacheN > 96) { gradCache = {}; gradCacheN = 0; }
        fg = c.createRadialGradient(W / 2, H * 0.5, Math.min(W, H) * 0.34, W / 2, H * 0.5, Math.max(W, H) * 0.74);
        fg.addColorStop(0, 'rgba(255,150,40,0)');
        fg.addColorStop(0.72, 'rgba(255,150,40,.10)');
        fg.addColorStop(1, 'rgba(255,120,30,.34)');
        gradCache[fk] = fg; gradCacheN++;
      }
      c.save();
      c.globalAlpha = (S.fever >= 2 ? 1 : 0.6) * (REDUCED ? 0.85 : 0.78 + 0.22 * Math.sin(t * 5));
      c.fillStyle = fg; c.fillRect(0, 0, W, H);
      c.restore();
      if (!REDUCED) {
        c.save(); c.lineCap = 'round';
        for (var ei = 0; ei < 16; ei++) {
          var eph = (ei * 0.61803) % 1;
          var ey = H - (((t * (0.14 + (ei % 5) * 0.022) + eph) % 1) * H);
          var ex = ((ei * 0.38197 + 0.04) % 1) * W + Math.sin(t * 2.4 + ei * 1.7) * 9;
          var ea = 0.16 + 0.3 * Math.abs(Math.sin(t * 3.1 + ei * 2.3));
          c.strokeStyle = 'rgba(255,' + (S.fever >= 2 ? '170,70' : '205,110') + ',' + ea.toFixed(3) + ')';
          c.lineWidth = 1.6 + (ei % 3) * 0.5;
          c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex - 2, ey + 7 + S.fever * 3); c.stroke();
        }
        c.restore();
      }
    }
    /* 떠다니는 먼지 */
    var mSpd = (S && S.fever && !REDUCED) ? 1 + S.fever * 0.9 : 1; /* [D3] 피버 중 먼지가 불씨처럼 빨리 솟는다 */
    var moteGlow = 1 + (S ? (S.bladeGlow || 0) : 0) * 0.22;
    var moteCol = (S && S.fever) ? 'rgba(255,224,150,' : 'rgba(190,235,255,';
    var moteBoost = (S && S.fever) ? 1.25 : 1;
    for (var i = 0; i < motes.length; i++) {
      var m = motes[i];
      m.x += m.vx * 0.016; m.y += m.vy * 0.016 * mSpd;
      if (m.y < -10) { m.y = H + 10; m.x = rnd(0, W); }
      if (m.x < -10) m.x = W + 10; if (m.x > W + 10) m.x = -10;
      var a = m.a * (0.55 + 0.45 * Math.sin(t * 1.6 + m.ph)) * moteGlow;
      c.fillStyle = moteCol + Math.min(1, a * moteBoost).toFixed(3) + ')';
      c.beginPath(); c.arc(m.x, m.y, m.r, 0, 6.2832); c.fill();
    }
    drawBladeCave(t);
  }

  /* [D3] 동굴 테두리 — 고정 시드 종유석 14개·좌우 바위·바닥 능선을
     한 붓(path 1개)으로 그어 배경 일러스트 위에 깊이를 만든다.
     플레이 중앙(가로 8~92%·세로 12~88%)은 건드리지 않고, 그림자는 쓰지 않는다.
     칼날 글로우·피버가 오르면 바위 가장자리 림 라이트만 밝아진다. */
  var CAVE_ROCKS = [];
  (function () {
    var seed = 31;
    function rndR() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < 14; i++) CAVE_ROCKS.push({ fx: (i + 0.15 + rndR() * 0.7) / 14, len: 0.035 + rndR() * 0.075, wid: 0.028 + rndR() * 0.03, lean: (rndR() - 0.5) * 0.02 });
    for (var j = 0; j < 12; j++) CAVE_ROCKS.push({ fx: j / 11, len: 0.02 + rndR() * 0.045, wid: 0, lean: 0 }); /* 바닥 능선 높이 */
  })();
  function drawCaveFrame(t) {
    var c = ctx;
    var glow = S ? (S.bladeGlow || 0) : 0;
    var fever = S ? (S.fever || 0) : 0;
    /* 빛줄기 3개 — 천장 틈에서 비스듬히. 그라디언트는 크기별 캐시 1개 재사용 */
    var sk = 'shaft|' + H;
    var sg = gradCache[sk];
    if (!sg) {
      if (gradCacheN > 96) { gradCache = {}; gradCacheN = 0; }
      sg = c.createLinearGradient(0, 0, 0, H * 0.78);
      sg.addColorStop(0, 'rgba(165,232,255,.13)');
      sg.addColorStop(1, 'rgba(165,232,255,0)');
      gradCache[sk] = sg; gradCacheN++;
    }
    c.save();
    c.globalAlpha = clamp(0.55 + glow * 0.14 + fever * 0.22 + (REDUCED ? 0 : 0.1 * Math.sin(t * 0.7)), 0, 1.25);
    c.fillStyle = sg;
    for (var si = 0; si < 3; si++) {
      var sx0 = W * (0.24 + si * 0.26);
      var sw = W * (0.05 + si * 0.012);
      c.beginPath();
      c.moveTo(sx0, 0); c.lineTo(sx0 + sw, 0);
      c.lineTo(sx0 + sw + W * 0.13, H * 0.78); c.lineTo(sx0 + W * 0.13 - sw * 0.4, H * 0.78);
      c.closePath(); c.fill();
    }
    c.restore();
    /* 바위 실루엣 — 종유석+바닥+좌우 기둥을 한 path로 */
    c.beginPath();
    for (var i = 0; i < 14; i++) {
      var rk = CAVE_ROCKS[i];
      var x = rk.fx * W, hw = rk.wid * W, tipY = rk.len * H;
      c.moveTo(x - hw, -2); c.lineTo(x + rk.lean * W, tipY); c.lineTo(x + hw, -2); c.closePath();
    }
    c.moveTo(0, H);
    for (var j = 0; j < 12; j++) c.lineTo(CAVE_ROCKS[14 + j].fx * W, H - CAVE_ROCKS[14 + j].len * H);
    c.lineTo(W, H); c.closePath();
    c.moveTo(0, 0); c.lineTo(W * 0.045, H * 0.3); c.lineTo(W * 0.02, H * 0.62); c.lineTo(W * 0.05, H); c.lineTo(0, H); c.closePath();
    c.moveTo(W, 0); c.lineTo(W * 0.955, H * 0.34); c.lineTo(W * 0.98, H * 0.66); c.lineTo(W * 0.95, H); c.lineTo(W, H); c.closePath();
    c.fillStyle = 'rgba(3,10,22,.52)';
    c.fill();
    c.strokeStyle = fever ? 'rgba(255,205,120,' + (0.1 + fever * 0.05).toFixed(3) + ')'
      : 'rgba(130,210,240,' + (0.07 + glow * 0.028).toFixed(3) + ')';
    c.lineWidth = 1;
    c.stroke();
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
    if (glow < 0.03 && !(S && S.bladeCharge > 0)) return;
    var c = ctx;
    var ck = 'cave|' + W + 'x' + H;
    var rg = gradCache[ck];
    if (!rg) {
      if (gradCacheN > 96) { gradCache = {}; gradCacheN = 0; }
      rg = c.createRadialGradient(W / 2, H * 0.5, Math.min(W, H) * 0.1, W / 2, H * 0.5, Math.max(W, H) * 0.72);
      rg.addColorStop(0, 'rgba(255,214,120,0.18)');
      rg.addColorStop(1, 'rgba(255,214,120,0)');
      gradCache[ck] = rg; gradCacheN++;
    }
    c.save(); c.globalAlpha = clamp(glow, 0, 4) / 4;
    c.fillStyle = rg; c.fillRect(0, 0, W, H);
    /* [D3] 바닥 빛 웅덩이 — 글로우만큼 넓어지는 타원(같은 그라디언트 재사용) */
    c.translate(W / 2, H * 0.985); c.scale(1, 0.16);
    c.beginPath(); c.arc(0, 0, W * (0.18 + glow * 0.055), 0, 6.2832); c.fill();
    c.restore();
    /* [D3] 수호 수정 — Lv.2를 넘으면 양쪽 바닥에서 큰 수정이 자라나
       티어가 오를수록 높아진다(최대 6개, 그림자 없이 면+테두리만).
       칼날이 무뎌지면 glow를 따라 함께 낮아져 축적이 눈에 보인다. */
    if (glow > 1.55) {
      var grow = clamp(glow - 1.55, 0, 2.45);
      for (var gi = 0; gi < 6; gi++) {
        var side = gi < 3 ? -1 : 1, rank = gi % 3;
        var gx = side < 0 ? W * (0.035 + rank * 0.038) : W * (0.965 - rank * 0.038);
        var gh = H * (0.045 + grow * 0.032) * (1 - rank * 0.24);
        var gw = gh * 0.34;
        var gcol = glow >= 3.5 ? '255,214,120' : CAVE_COLS[gi % CAVE_COLS.length];
        c.beginPath();
        c.moveTo(gx, H - gh); c.lineTo(gx + gw, H - gh * 0.32);
        c.lineTo(gx + gw * 0.55, H + 2); c.lineTo(gx - gw * 0.55, H + 2); c.lineTo(gx - gw, H - gh * 0.32);
        c.closePath();
        c.fillStyle = 'rgba(' + gcol + ',' + (0.16 + grow * 0.07).toFixed(3) + ')';
        c.fill();
        c.strokeStyle = 'rgba(' + gcol + ',' + (0.4 + grow * 0.14).toFixed(3) + ')';
        c.lineWidth = 1.2; c.stroke();
        c.beginPath(); c.moveTo(gx, H - gh); c.lineTo(gx, H); /* 능선 */
        c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1; c.stroke();
      }
    }
    /* 점등 개수: 티어당 6개 + 다음 티어 진행률만큼 최대 3개를 미리 은은하게
       밝혀, 각성 전에도 충전이 쌓이는 게 보인다. 마지막 1개는 부분 점등. */
    var lit = clamp(glow * 6 + (S && (S.bladeTier || 0) < 4 ? bladeProgress() * 3 : 0), 0, CAVE_GEMS.length);
    var n = Math.ceil(lit);
    for (var i = 0; i < n && i < CAVE_GEMS.length; i++) {
      var g = CAVE_GEMS[i];
      var x = g.fx * W, y = g.fy * H;
      var partial = clamp(lit - i, 0, 1);   /* 1=완전 점등, 그 미만=충전 중 */
      var s = g.s * (0.7 + glow * 0.13) * (REDUCED ? 1 : 1 + 0.18 * Math.sin(t * 2.2 + g.ph));
      var a = (0.3 + 0.45 * Math.abs(Math.sin(t * 1.4 + g.ph))) * (0.25 + 0.75 * partial);
      var col = CAVE_COLS[i % CAVE_COLS.length];
      /* [D3] 후광은 shadowBlur(보석마다 비싼 그림자) 대신 큰 다이아몬드
         반투명 면으로 — 더 크게 빛나면서 프레임 비용은 오히려 준다 */
      c.fillStyle = 'rgba(' + col + ',' + (a * 0.16).toFixed(3) + ')';
      c.beginPath();
      c.moveTo(x, y - s * 3.4); c.lineTo(x + s * 1.7, y); c.lineTo(x, y + s * 3.4); c.lineTo(x - s * 1.7, y);
      c.closePath(); c.fill();
      c.fillStyle = 'rgba(' + col + ',' + a.toFixed(3) + ')';
      c.beginPath();
      c.moveTo(x, y - s * 1.5); c.lineTo(x + s * 0.7, y); c.lineTo(x, y + s * 1.5); c.lineTo(x - s * 0.7, y);
      c.closePath(); c.fill();
      /* 흰 심 — 완전 점등된 보석만 반짝인다 */
      if (partial >= 1) {
        c.fillStyle = 'rgba(255,255,255,' + (a * 0.75).toFixed(3) + ')';
        c.beginPath();
        c.moveTo(x, y - s * 0.62); c.lineTo(x + s * 0.28, y); c.lineTo(x, y + s * 0.62); c.lineTo(x - s * 0.28, y);
        c.closePath(); c.fill();
      }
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

  /* [D5] 수정 색은 상수 공유 — 블록·프레임마다 객체를 새로 만들지 않는다 */
  var COL_ONE = { top: '#a8bdd2', bot: '#2d3d52', rim: '186,212,238', glow: '140,175,215' };
  var COL_PRIME = { top: '#ffdd8a', bot: '#7a4a05', rim: '255,222,140', glow: '255,196,70' };
  var COL_GCD = { top: '#8fd8ff', bot: '#0d3d5e', rim: '150,232,255', glow: '80,200,255' };
  var COL_LCM = { top: '#c3b0ff', bot: '#2b1c5c', rim: '200,178,255', glow: '170,140,255' };
  var COL_PLAIN = { top: '#7fe4e0', bot: '#083044', rim: '140,240,235', glow: '90,220,235' };
  function blockColors(b) {
    if (b.isOne) return COL_ONE;
    if (b.isPrime) return COL_PRIME;
    if (b.kind === 'gcd') return COL_GCD;
    if (b.kind === 'lcm') return COL_LCM;
    return COL_PLAIN;
  }

  var gradCache = {}, gradCacheN = 0;
  function drawCrystalShape(c, r, col, flashv, alpha, polyScale) {
    var s = polyScale === undefined ? 1 : polyScale;
    c.save();
    c.scale(s, s);
    /* [D] 그라디언트 캐시 — 수정마다 매 프레임 새로 만들지 않는다(반경 1px 단위) */
    var gk2 = col.top + '|' + col.bot + '|' + Math.round(r);
    var g = gradCache[gk2];
    if (!g) {
      if (gradCacheN > 96) { gradCache = {}; gradCacheN = 0; }
      g = c.createLinearGradient(0, -r * 1.1, 0, r * 1.1);
      g.addColorStop(0, col.top);
      g.addColorStop(0.45, mixHex(col.top, col.bot, 0.45));
      g.addColorStop(1, col.bot);
      gradCache[gk2] = g; gradCacheN++;
    }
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
    /* [D3] 면 분할선·안쪽 코어·스펙큘러 — 선 몇 개로 입체감을 더한다.
       그림자·그라디언트 추가 없음. 숫자 가독성을 해치지 않게 중앙 코어는 옅게. */
    c.lineWidth = Math.max(1, r * 0.022);
    c.strokeStyle = 'rgba(255,255,255,.20)';
    c.beginPath();
    c.moveTo(0, -r * 1.12); c.lineTo(-r * 0.36, r * 1.02);
    c.moveTo(0, -r * 1.12); c.lineTo(r * 0.36, r * 1.02);
    c.moveTo(-r * 0.6, -r * 0.56); c.lineTo(r * 0.6, -r * 0.56);
    c.stroke();
    c.strokeStyle = 'rgba(2,18,36,.20)';
    c.beginPath(); c.moveTo(0, -r * 1.12); c.lineTo(0, r * 1.02); c.stroke();
    c.beginPath();
    c.moveTo(0, -r * 0.52); c.lineTo(r * 0.3, r * 0.05); c.lineTo(0, r * 0.62); c.lineTo(-r * 0.3, r * 0.05);
    c.closePath();
    c.fillStyle = 'rgba(255,255,255,.13)'; c.fill();
    c.strokeStyle = 'rgba(' + col.rim + ',.38)'; c.stroke();
    /* 왼쪽 위 반사광 — 빛 방향을 고정해 모든 수정이 같은 광원을 공유한다 */
    c.beginPath();
    c.moveTo(-r * 0.42, -r * 0.78); c.lineTo(-r * 0.2, -r * 0.9); c.lineTo(-r * 0.28, -r * 0.42); c.lineTo(-r * 0.48, -r * 0.34);
    c.closePath();
    c.fillStyle = 'rgba(255,255,255,.42)'; c.fill();
    c.beginPath(); c.arc(-r * 0.34, -r * 0.86, Math.max(1.1, r * 0.045), 0, 6.2832);
    c.fillStyle = 'rgba(255,255,255,.8)'; c.fill();
    /* 아래쪽 굴절 띠 */
    c.beginPath();
    c.moveTo(-r * 0.36, r * 1.02); c.lineTo(r * 0.36, r * 1.02); c.lineTo(r * 0.2, r * 0.66); c.lineTo(-r * 0.2, r * 0.66);
    c.closePath();
    c.fillStyle = 'rgba(255,255,255,.10)'; c.fill();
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
      /* [C] 절단면 — 베인 단면이 칼날 색으로 빛나며 식는다(선 1개, 그림자는 적응형 품질 따름) */
      var cutK = clamp(s.life / s.max, 0, 1);
      c.save();
      c.rotate(s.cut);
      c.strokeStyle = 'rgba(' + (s.rgb || '168,240,255') + ',' + (0.25 + 0.75 * cutK).toFixed(3) + ')';
      c.lineWidth = 1.5 + 2.2 * cutK;
      c.lineCap = 'round';
      c.shadowColor = 'rgba(' + (s.rgb || '168,240,255') + ',.9)';
      c.shadowBlur = 12 * cutK * shadowK;
      c.beginPath(); c.moveTo(-s.r * 0.82, 0); c.lineTo(s.r * 0.82, 0); c.stroke();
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
    var hk = 'h|' + col.glow + '|' + Math.round(r);
    var hg = gradCache[hk];
    if (!hg) {
      if (gradCacheN > 96) { gradCache = {}; gradCacheN = 0; }
      hg = c.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.1);
      hg.addColorStop(0, 'rgba(' + col.glow + ',0.30)');
      hg.addColorStop(1, 'rgba(' + col.glow + ',0)');
      gradCache[hk] = hg; gradCacheN++;
    }
    c.fillStyle = hg;
    c.beginPath(); c.arc(0, 0, r * 2.1, 0, 6.2832); c.fill();
    /* [D3] 피버 중 합성수에 금빛 맥동 링 — '지금 베면 보너스'가 수정 자체에서 읽힌다.
       함정(소수·1)에는 붙이지 않아 베지 말아야 할 것과 시각적으로 갈린다. */
    if (S.fever && !b.isPrime && !b.isOne) {
      var fa2 = REDUCED ? 0.3 : 0.2 + 0.14 * Math.sin(t * 8 + (b.id || 0) * 1.3);
      c.strokeStyle = 'rgba(255,214,110,' + fa2.toFixed(3) + ')';
      c.lineWidth = 2 + S.fever * 0.7;
      c.beginPath(); c.arc(0, 0, r * (1.3 + (REDUCED ? 0 : 0.03 * Math.sin(t * 8 + (b.id || 0)))), 0, 6.2832); c.stroke();
    }
    /* [D3] 금빛 소수 수정 주위를 도는 반짝이 3개 — 함정을 더 또렷하게(그림자 없음) */
    if (b.isPrime) {
      var pt = REDUCED ? 0.6 : t * 1.7;
      c.fillStyle = 'rgba(255,232,160,.9)';
      for (var pi = 0; pi < 3; pi++) {
        var pa = pt + pi * 2.094, px = Math.cos(pa) * r * 1.28, py = Math.sin(pa) * r * 1.28, ps = r * 0.085;
        c.beginPath();
        c.moveTo(px, py - ps * 1.7); c.lineTo(px + ps * 0.7, py); c.lineTo(px, py + ps * 1.7); c.lineTo(px - ps * 0.7, py);
        c.closePath(); c.fill();
      }
    }
    c.rotate(b.rot * 0.35);
    if (b.kind !== 'plain') {
      /* [A3] 관계 수정 모양으로 규칙을 구분한다 — 색을 못 봐도 읽힌다.
         ∩ 최대공약수: 두 조각이 깊이 겹치고 가운데 겹침 렌즈가 빛난다(공통만 남김).
         ∪ 최소공배수: 두 조각이 벌어져 서고 바깥을 점선 합집합 링이 감싼다(전부 모음). */
      var relOff = b.kind === 'gcd' ? 0.10 : 0.25;
      c.save(); c.translate(-r * relOff, 0); drawCrystalShape(c, r * 0.92, col, b.flash, 0.96); c.restore();
      c.save(); c.translate(r * relOff, 0); drawCrystalShape(c, r * 0.92, col, b.flash * 0.6, 0.8); c.restore();
      if (b.kind === 'gcd') {
        c.save();
        c.beginPath(); c.ellipse(0, 0, r * 0.30, r * 0.72, 0, 0, 6.2832);
        c.fillStyle = 'rgba(190,240,255,' + (0.20 + 0.10 * Math.sin(t * 3.2)).toFixed(3) + ')';
        c.fill();
        c.lineWidth = Math.max(1.4, r * 0.035);
        c.strokeStyle = 'rgba(210,248,255,.85)'; c.stroke();
        c.restore();
      } else {
        c.save();
        c.rotate(t * 0.55);
        c.setLineDash([r * 0.20, r * 0.13]);
        c.lineWidth = Math.max(1.6, r * 0.045);
        c.strokeStyle = 'rgba(216,201,255,.80)';
        c.beginPath(); c.arc(0, 0, r * 1.24, 0, 6.2832); c.stroke();
        c.setLineDash([]);
        c.restore();
      }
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
    /* [A] ④ 거듭제곱 수정은 길이와 상관없이 펼친 곱을 함께: 2³ 아래 2×2×2=8 */
    var expoSub = '';
    if (S.stage && S.stage.showExpo && b.kind === 'plain' && b.n > 1 && !b.isPrime) {
      if (b._expoSubN !== b.n) {   /* [D5] 펼친 곱 문자열은 수가 바뀔 때만 다시 만든다 */
        b._expoSubN = b.n;
        var expandedFace = D.expand(b.f).replace(/ /g, '');
        b._expoSub = expandedFace !== face ? expandedFace + '=' + disp(b.n) : '';
      }
      expoSub = b._expoSub;
    }
    var faceY = expoSub ? -r * 0.14 : (face.length > 3 ? -r * 0.06 : 0);
    c.lineWidth = Math.max(2.5, fs * 0.22);
    c.strokeStyle = 'rgba(3,14,26,.88)';
    c.strokeText(face, 0, faceY);
    c.fillStyle = b.isPrime ? '#3a2200' : '#03202c';
    c.fillText(face, 0, faceY);
    c.fillStyle = b.isPrime ? '#fff6d8' : '#f2ffff';
    c.fillText(face, 0, faceY);
    if (expoSub) {
      c.font = '800 ' + Math.max(9, Math.min(r * 0.3, r * 1.7 / Math.max(4, expoSub.length))).toFixed(1) + 'px ' + FONT;
      c.fillStyle = 'rgba(210,245,255,.92)';
      c.fillText(expoSub, 0, r * 0.38);
    }
    /* 남은 소인수 점 — 개수만. 색 힌트는 ①에서만, 그 외에는 중립색
       (관계 수정은 아래에 두 수의 소인수분해를 보여 준다) */
    if (b._pipN !== b.n) { b._pipN = b.n; b._pips = (b.kind === 'plain' && !b.isPrime && !b.isOne) ? D.factorsOf(b.n) : []; }
    var pips = b._pips;
    if (pips.length) {
      var pr = r * 0.085, gap = r * 0.24;
      var startX = -((pips.length - 1) * gap) / 2;
      var py = r * ((face.length > 3 || expoSub) ? 0.68 : 0.62);
      var hint = pipHint();
      for (var i = 0; i < pips.length; i++) {
        var rgb = hint ? blade(pips[i]).rgb : PIP_NEUTRAL;
        c.beginPath();
        c.arc(startX + i * gap, py, pr, 0, 6.2832);
        c.fillStyle = 'rgba(' + rgb + ',0.95)';
        c.shadowColor = 'rgba(' + rgb + ',1)';
        c.shadowBlur = hint ? pr * 2.4 * shadowK : 0;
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
      /* [A3] 위쪽 이름표 알약: ∩/∪ + 한국어 이름 + 두 수. 아래: 두 수의 분해와
         규칙·남은 베기 수 — 수정 하나만 봐도 '무엇을 몇 개 골라야 하는지'가 읽힌다. */
      var rm = relMeta(b.kind);
      var tagTxt = rm.mark + ' ' + rm.ko + ' ' + b.a + '·' + b.b;
      var tagFs = Math.max(10, r * 0.27);
      c.font = '900 ' + tagFs.toFixed(1) + 'px ' + FONT;
      /* [D5] 이름표 폭은 글자 크기·폰트 로딩 상태가 같으면 재측정하지 않는다 */
      var tagKey = tagFs.toFixed(1) + '|' + (document.fonts ? document.fonts.status : '');
      if (b._tagKey !== tagKey) { b._tagKey = tagKey; b._tagW = c.measureText(tagTxt).width; }
      var tagW = b._tagW + tagFs * 1.1;
      rr(c, -tagW / 2, -r * 1.30 - tagFs * 0.72, tagW, tagFs * 1.44, 999);
      c.fillStyle = 'rgba(6,16,30,.72)'; c.fill();
      c.lineWidth = 1.6; c.strokeStyle = 'rgba(' + rm.rgb + ',.95)'; c.stroke();
      c.fillStyle = rm.col;
      c.fillText(tagTxt, 0, -r * 1.30);
      c.font = '800 ' + Math.max(9, r * 0.22).toFixed(1) + 'px ' + FONT;
      c.lineWidth = 3; c.strokeStyle = 'rgba(3,14,26,.75)';
      if (!b._relTxt) b._relTxt = relFactorText(b.a, b.b);
      c.strokeText(b._relTxt, 0, r * 0.70);
      c.fillStyle = 'rgba(220,242,255,.96)';
      c.fillText(b._relTxt, 0, r * 0.70);
      var leftCuts = needCount(b.need);
      var ruleTxt = rm.rule + (leftCuts > 0 ? ' · 남은 베기 ' + leftCuts + '개' : ' · 완성');
      c.font = '900 ' + Math.max(9, r * 0.21).toFixed(1) + 'px ' + FONT;
      c.strokeText(ruleTxt, 0, r * 1.02);
      c.fillStyle = rm.col;
      c.fillText(ruleTxt, 0, r * 1.02);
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
    c.shadowBlur = r * 0.5 * shadowK;
    c.beginPath();
    c.moveTo(-r * 0.34, 0); c.lineTo(-r * 0.22, -r * 0.2); c.lineTo(-r * 0.08, 0);
    c.lineTo(r * 0.06, -r * 0.24); c.lineTo(r * 0.2, 0); c.lineTo(r * 0.34, -r * 0.16);
    c.lineTo(r * 0.28, r * 0.08); c.lineTo(-r * 0.28, r * 0.08);
    c.closePath(); c.fill();
    c.restore();
  }

  function drawReticle(t) {
    if (!S.kbMode) return;
    var c = ctx;
    var col = blade(S.prime).rgb;
    /* [C3] 보스전에도 조준 표시 — 키보드 플레이 중임을 눈으로 확인할 수 있게 */
    if (S.phase === 'boss' && S.boss && S.boss.state === 'live') {
      S.reticleT = (S.reticleT || 0) + 0.016;
      c.save();
      if (Date.now() < (S.kbGuardUntil || 0)) c.globalAlpha = 0.35;
      c.translate(S.boss.x, S.boss.y);
      c.rotate(S.reticleT * 1.4);
      c.strokeStyle = 'rgba(' + col + ',.85)';
      c.lineWidth = 2;
      c.setLineDash([7, 6]);
      c.beginPath(); c.arc(0, 0, S.boss.r * 1.2, 0, 6.2832); c.stroke();
      c.restore();
      return;
    }
    var list = targetList();
    if (!list.length) { S.kbTargetId = 0; return; }
    var b = kbTarget(list);
    if (S.lastReticle !== b.id) S.reticleT = 0;
    S.lastReticle = b.id;
    S.reticleT = (S.reticleT || 0) + 0.016;
    c.save();
    /* [B] 자동 이동 직후 보호 시간에는 조준을 흐리게 — 아직 Enter가 안 먹는 상태 표시 */
    if (Date.now() < (S.kbGuardUntil || 0)) c.globalAlpha = 0.35;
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
    var life = TRAIL_LIFE;
    var tier = S.bladeTier || 0;              /* [E19] 칼날 티어 강화 */
    var wf = 1 + tier * 0.3;                  /* 티어당 궤적 폭 +30% */
    var fw = S.fever ? 1 + S.fever * 0.18 : 1; /* [C] 피버 중 잔상 굵기 +18%/단계 */
    fw *= 1 + (S.trailFlash || 0) * 0.35;      /* [C] 벤 직후 궤적이 한 번 부풀어 오른다 */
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
    /* [C] 칼끝 머리 글로우 — 가장 최근 점에 원 2개(그림자 없음)로 현재 위치를 또렷하게 */
    var headPt = pts[pts.length - 1];
    var headK = clamp(1 - headPt.age / life, 0, 1);
    if (headK > 0.05) {
      var headCol = blade(headPt.p || S.prime).rgb;
      var headR = (9 + tier * 2.2) * fw * headK;
      c.shadowBlur = 0;
      c.fillStyle = 'rgba(' + headCol + ',' + (0.32 * headK).toFixed(3) + ')';
      c.beginPath(); c.arc(headPt.x, headPt.y, headR, 0, 6.2832); c.fill();
      c.fillStyle = 'rgba(255,255,255,' + (0.85 * headK).toFixed(3) + ')';
      c.beginPath(); c.arc(headPt.x, headPt.y, Math.max(1.6, headR * 0.32), 0, 6.2832); c.fill();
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
    c.strokeStyle = 'rgba(' + col + ',' + Math.min(1, (0.22 + tier * 0.035 + (S.trailFlash || 0) * 0.16) * kNew).toFixed(3) + ')';
    c.lineWidth = 46 * wf * fw * kNew;
    c.shadowColor = 'rgba(' + col + ',.95)';
    c.shadowBlur = 26 * wf * kNew * shadowK;   /* [F-21] 적응형 그림자 품질 */
    c.stroke();
    /* 중간 광 */
    c.beginPath();
    c.moveTo(pts[from].x, pts[from].y);
    for (i = from + 1; i <= to; i++) c.lineTo(pts[i].x, pts[i].y);
    c.strokeStyle = 'rgba(' + col + ',' + Math.min(1, (0.52 + tier * 0.05 + (S.trailFlash || 0) * 0.22) * kNew).toFixed(3) + ')';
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
      /* [C] 빠른 스와이프 구간일수록 심이 굵고 밝다 — pushTrail이 기록한 구간 속도(v) 사용 */
      c.lineWidth = Math.max(1.2, 7.5 * (1 + tier * 0.18) * k * (0.35 + head * 0.7) * (0.72 + 0.6 * (a.v || 0)));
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
      c.shadowBlur = 24 * shadowK;
      c.beginPath(); c.moveTo(o.x1, o.y1); c.lineTo(o.x2, o.y2); c.stroke();
      /* [C] 흰 심 — 절단선이 칼날 색 광채 안에서 번쩍인다 */
      c.shadowBlur = 0;
      c.strokeStyle = 'rgba(255,255,255,' + (0.9 * kk2).toFixed(3) + ')';
      c.lineWidth = Math.max(1, (1.2 + 2.6 * kk2) * (1 + (S.bladeTier || 0) * 0.2));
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
      c.shadowBlur = 18 * shadowK;
      c.beginPath(); c.arc(o.x, o.y, r, 0, 6.2832); c.stroke();
      c.restore();
    }
    c.lineCap = 'round';
    for (i = 0; i < S.parts.length; i++) {
      o = S.parts[i];
      var a = clamp(o.life / o.max, 0, 1);
      c.globalAlpha = a;
      if (o.kind === 'streak') {
        /* [C] 속도 방향으로 늘어진 파편 — 꼬리는 속도 벡터 반대쪽 */
        c.strokeStyle = 'rgba(' + o.rgb + ',1)';
        c.lineWidth = Math.max(1, o.r * 1.5 * a);
        c.beginPath();
        c.moveTo(o.x - o.vx * 0.038 * a, o.y - o.vy * 0.038 * a);
        c.lineTo(o.x, o.y);
        c.stroke();
      } else {
        c.fillStyle = 'rgba(' + o.rgb + ',1)';
        c.beginPath(); c.arc(o.x, o.y, o.r * a, 0, 6.2832); c.fill();
      }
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
      c.shadowBlur = 16 * shadowK;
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
    /* 배너 자리 나누기 — 우선순위 높은 배너가 중앙, 나머지는 위/아래에 작게 쌓인다.
       예전에는 전부 같은 좌표(H*0.36)에 그려져 완전 분해·칼날 각성이 겹쳐 뭉개졌다. */
    var banners = S.pops.length > 1 ? S.pops.slice().sort(function (x, y) {
      return ((y.prio || 1) - (x.prio || 1)) || (x.t - y.t);
    }) : S.pops;   /* [D5] 배너 0~1개면 복사·정렬 생략 */
    var fs2 = clamp(W * 0.052, 20, 40);
    var subStep = clamp(W * 0.05, 26, 42);
    function bannerH(bn, idx) {
      var sc0 = idx === 0 ? 1 : (idx === 1 ? 0.74 : 0.66);
      return (fs2 * 1.44 + (bn.sub ? subStep : 0)) * sc0;
    }
    var baseY = S.boss ? H * 0.70 : H * 0.36;
    for (i = 0; i < banners.length; i++) {
      o = banners[i];
      var k = o.t / o.life;
      /* 등장 페이드/확대를 짧게 — 배너가 늦게 뜨는 느낌 제거 */
      var a = o.t < 0.08 ? o.t / 0.08 : (k > 0.75 ? (1 - k) / 0.25 : 1);
      var scIn = o.t < 0.12 ? 0.84 + (o.t / 0.12) * 0.16 : 1 + Math.min(0.04, (o.t - 0.12) * 0.05);
      var slot = i === 0 ? 1 : (i === 1 ? 0.74 : 0.66);
      var sc = scIn * slot;
      var yOff = 0;
      if (i === 1) yOff = -(bannerH(banners[0], 0) + bannerH(o, 1)) / 2 - 10;
      else if (i >= 2) yOff = (bannerH(banners[0], 0) + bannerH(o, 2)) / 2 + 10;
      var title = o.title + (o.count > 1 ? ' ×' + o.count : '');
      c.save();
      c.globalAlpha = clamp(a, 0, 1) * (i === 0 ? 1 : 0.94);
      c.translate(W / 2, baseY + yOff);
      c.scale(sc, sc);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      /* [D5] 배너 폭 캐시 — 매 프레임 measureText 방지. fs2 기준 폭만 재 두고,
         [C5] 긴 제목 축소(bfs)는 글자 폭이 크기에 비례함을 이용해 산술로 판단한다 */
      var twKey = title + '|' + (o.sub || '') + '|' + fs2 + '|' + (document.fonts ? document.fonts.status : '');
      if (o._twKey !== twKey) {
        o._twKey = twKey;
        c.font = '900 ' + fs2 + 'px ' + FONT;
        o._titleW = c.measureText(title).width;
        o._subW = o.sub ? c.measureText(o.sub).width * 0.62 : 0;
      }
      /* [C5] 긴 배너 제목(스테이지명·함정 라운드)이 좁은 캔버스 양끝에서 잘리지 않게 줄인다 */
      var bfs = fs2;
      while (bfs > 15 && o._titleW * (bfs / fs2) * sc > W - 44) bfs -= 1;
      c.font = '900 ' + bfs + 'px ' + FONT;
      var tw = Math.max(o._titleW, o._subW) * (bfs / fs2);
      var subH = o.sub ? subStep : 0;
      c.fillStyle = 'rgba(6,16,30,.55)';
      rr(c, -tw / 2 - 18, -bfs * 0.72, tw + 36, bfs * 1.44 + subH, 14);
      c.fill();
      c.lineWidth = 6; c.strokeStyle = 'rgba(4,12,26,.7)';
      c.strokeText(title, 0, 0);
      c.shadowColor = 'rgba(120,220,255,.8)'; c.shadowBlur = (i === 0 ? 26 : 14) * shadowK;
      c.fillStyle = o.col;
      c.fillText(title, 0, 0);
      c.shadowBlur = 0;
      if (o.sub) {
        c.font = '800 ' + clamp(W * 0.026, 12, 18) + 'px ' + FONT;
        c.lineWidth = 4;
        c.strokeText(o.sub, 0, subStep);
        c.fillStyle = 'rgba(230,248,255,.95)';
        c.fillText(o.sub, 0, subStep);
      }
      c.restore();
    }
    /* 콤보 */
    if (S.combo >= 3) {
      c.save();
      /* [C] 벤 직후 펀치(comboPulse) + 피버 호흡 + 만료 임박 시 깜빡임 */
      var punch = (S.comboPulse || 0) * (REDUCED ? 0.08 : 0.3);
      var pulse = 1 + punch + (S.fever ? 0.05 * Math.sin(S.elapsed * 12) : 0);
      var urgent = S.comboT > 0 && S.comboT < 0.6;
      c.globalAlpha = urgent ? 0.55 + 0.45 * Math.abs(Math.sin(S.elapsed * 16)) : 1;
      c.translate(W - 20, H * 0.17);
      c.scale(pulse, pulse);
      c.textAlign = 'right'; c.textBaseline = 'middle';
      var comboFs = clamp(W * 0.05, 20, 34);
      c.font = '900 ' + comboFs + 'px ' + MONO;
      var comboTxt = S.combo + ' COMBO' + (S.fever ? ' FEVER' : '');
      /* [D5] 콤보 폭 캐시 — 매 프레임 measureText 방지 ([C5] 알약 배경도 이 폭을 쓴다) */
      var comboKey = comboTxt + '|' + comboFs + '|' + (document.fonts ? document.fonts.status : '');
      if (drawOverlay._comboKey !== comboKey) {
        drawOverlay._comboKey = comboKey;
        drawOverlay._comboTw = c.measureText(comboTxt).width;
      }
      var comboTw = drawOverlay._comboTw;
      /* [C5] 밝은 수정·사슬 패널 위에서도 읽히게 어두운 알약을 깐다 */
      c.fillStyle = 'rgba(6,16,30,.62)';
      rr(c, -comboTw - 12, -comboFs * 0.72, comboTw + 22, comboFs * 1.62, 12);
      c.fill();
      c.fillStyle = S.fever >= 2 ? 'rgba(255,170,80,.98)' : 'rgba(255,220,140,.95)';
      c.shadowColor = 'rgba(255,190,80,.9)'; c.shadowBlur = (14 + 16 * (S.comboPulse || 0)) * shadowK;
      c.lineWidth = 4; c.strokeStyle = 'rgba(4,12,26,.75)';
      c.strokeText(comboTxt, 0, 0);
      c.fillText(comboTxt, 0, 0);
      /* [C] 남은 콤보 시간 바 — 글자 폭만큼 오른쪽 정렬로 줄어든다 */
      c.shadowBlur = 0;
      var comboK = clamp(S.comboT / (S.comboMax || 2.6), 0, 1);
      c.fillStyle = 'rgba(255,220,140,.28)';
      c.fillRect(-comboTw, comboFs * 0.62, comboTw, 3);
      c.fillStyle = urgent ? 'rgba(255,120,120,.95)' : 'rgba(255,214,110,.95)';
      c.fillRect(-comboTw, comboFs * 0.62, comboTw * comboK, 3);
      c.restore();
    }
    /* [B4] 첫 플레이 코칭 — 단계별 두 줄을 알약 배경 위에. 좁은 화면에서는 글자를 줄여 맞춘다 */
    var coach = coachLines();
    if (coach) {
      c.save();
      c.textAlign = 'center'; c.textBaseline = 'middle';
      /* [D5] 코칭 문구·폭이 같으면 글자 크기를 매 프레임 다시 재지 않는다 */
      var coachKey = coach[0] + '|' + coach[1] + '|' + W + '|' + (document.fonts ? document.fonts.status : '');
      if (drawOverlay._coachKey !== coachKey) {
        drawOverlay._coachKey = coachKey;
        var cfs0 = clamp(W * 0.032, 13, 19);
        c.font = '800 ' + cfs0 + 'px ' + FONT;
        while (cfs0 > 11 && c.measureText(coach[0]).width > W - 44) {
          cfs0 -= 1; c.font = '800 ' + cfs0 + 'px ' + FONT;
        }
        drawOverlay._coachFs = cfs0;
        drawOverlay._coachW = Math.min(W - 16, Math.max(c.measureText(coach[0]).width, c.measureText(coach[1]).width * 0.92) + 34);
      }
      var cfs = drawOverlay._coachFs;
      c.font = '800 ' + cfs + 'px ' + FONT;
      var cw = drawOverlay._coachW;
      var cy = H * 0.62, chh = clamp(W * 0.042, 18, 26);
      c.globalAlpha = 0.88;
      c.fillStyle = 'rgba(7,24,44,.72)';
      rr(c, W / 2 - cw / 2, cy - chh * 0.95, cw, chh * 2.15, 14); c.fill();
      c.strokeStyle = 'rgba(255,197,61,.45)'; c.lineWidth = 1.2; c.stroke();
      c.globalAlpha = 0.92 + 0.08 * Math.sin(S.elapsed * 2.6);
      c.fillStyle = '#e8f8ff';
      c.fillText(coach[0], W / 2, cy);
      c.font = '800 ' + clamp(W * 0.024, 11, 14) + 'px ' + FONT;
      c.fillStyle = 'rgba(255,233,184,.95)';
      c.fillText(coach[1], W / 2, cy + chh);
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
    /* [C2] 최종 층 결전 비네트 — 화면 가장자리가 붉게 맥동한다 (판정 무관) */
    if (b.final && b.state === 'live' && !REDUCED) {
      c.save();
      var vp = 0.16 + 0.09 * Math.sin(t * 4.2) + heat * 0.1;
      var vg2 = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.34, W / 2, H / 2, Math.max(W, H) * 0.72);
      vg2.addColorStop(0, 'rgba(120,20,10,0)');
      vg2.addColorStop(1, 'rgba(140,26,12,' + vp.toFixed(3) + ')');
      c.fillStyle = vg2; c.fillRect(0, 0, W, H);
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
    /* [C2] 최종 층 이중 링 — 안쪽 링이 반대 방향으로 돌아 결전감을 준다 */
    if (b.final && b.state === 'live') {
      c.save();
      c.rotate(-t * (0.9 + heat * 1.4));
      c.strokeStyle = 'rgba(255,120,90,.8)';
      c.lineWidth = 3.5;
      c.setLineDash([r * 0.34, r * 0.2]);
      c.beginPath(); c.arc(0, 0, r * 1.34, 0, 6.2832); c.stroke();
      c.setLineDash([]);
      c.restore();
    }
    c.strokeStyle = 'rgba(' + mainRgb + ',.32)';
    c.lineWidth = 2;
    c.beginPath(); c.arc(0, 0, r * 1.22, 0, 6.2832); c.stroke();
    /* [A3] 보스 관계 층 구분 — ∩는 안쪽으로 파고드는 삼각 표시(겹침만 남김),
       ∪는 바깥으로 뻗는 삼각 표시 + 점선 링(전부 모음). 색·이름표와 삼중으로 구분한다. */
    if (b.cur && b.cur.kind !== 'factor' && b.state === 'live') {
      var isGcd = b.cur.kind === 'gcd';
      c.save();
      if (!isGcd) {
        c.rotate(-t * 0.4);
        c.setLineDash([r * 0.22, r * 0.14]);
        c.lineWidth = 2.4;
        c.strokeStyle = 'rgba(' + mainRgb + ',.65)';
        c.beginPath(); c.arc(0, 0, r * 1.66, 0, 6.2832); c.stroke();
        c.setLineDash([]);
        c.rotate(t * 0.4);
      }
      c.fillStyle = 'rgba(' + mainRgb + ',.95)';
      for (var mi = 0; mi < 4; mi++) {
        var ma = mi * 1.5708 + (isGcd ? 0.7854 : 0) + Math.sin(t * 2) * 0.05;
        var mr = r * (isGcd ? 1.38 : 1.62);
        var mx = Math.cos(ma) * mr, my = Math.sin(ma) * mr;
        var dir = isGcd ? -1 : 1; /* ∩는 코어 쪽, ∪는 바깥쪽을 가리킨다 */
        var tx2 = Math.cos(ma) * dir, ty2 = Math.sin(ma) * dir;
        var px2 = -Math.sin(ma), py2 = Math.cos(ma), ms = r * 0.11;
        c.beginPath();
        c.moveTo(mx + tx2 * ms, my + ty2 * ms);
        c.lineTo(mx - tx2 * ms * 0.7 + px2 * ms * 0.75, my - ty2 * ms * 0.7 + py2 * ms * 0.75);
        c.lineTo(mx - tx2 * ms * 0.7 - px2 * ms * 0.75, my - ty2 * ms * 0.7 - py2 * ms * 0.75);
        c.closePath(); c.fill();
      }
      c.restore();
    }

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

    /* 위쪽 요청 칩 — [A3] 관계 층은 기호·이름·두 수·규칙을 한 줄로 */
    if (b.cur) {
      var txt = b.cur.kind === 'factor'
        ? '1로 만들기 · ' + b.cur.target
        : relLabel(b.cur.kind, b.cur.a, b.cur.b) + ' — ' + relMeta(b.cur.kind).rule;
      c.save();
      var tagFs2 = clamp(r * 0.24, 11, 16);
      c.font = '900 ' + tagFs2 + 'px ' + FONT;
      while (tagFs2 > 10 && c.measureText(txt).width > W * 0.88) {
        tagFs2 -= 0.5; c.font = '900 ' + tagFs2 + 'px ' + FONT;
      }
      var tw = c.measureText(txt).width;
      c.fillStyle = 'rgba(6,16,30,.68)';
      rr(c, -tw / 2 - 10, -r * 1.82, tw + 20, tagFs2 * 1.9, 999);
      c.fill();
      if (b.cur.kind !== 'factor') {
        c.lineWidth = 1.8; c.strokeStyle = 'rgba(' + mainRgb + ',.95)'; c.stroke();
      }
      c.fillStyle = b.cur.kind === 'factor' ? 'rgba(255,244,214,.98)' : relMeta(b.cur.kind).col;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(txt, 0, -r * 1.82 + tagFs2 * 0.95);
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
        c.shadowBlur = hint ? pr * 2.2 * shadowK : 0;
        c.fill();
        c.shadowBlur = 0;
        if (!hint) {
          c.lineWidth = Math.max(1, pr * 0.4);
          c.strokeStyle = 'rgba(8,30,48,.55)';
          c.stroke();
        }
      }
    }
    /* [A3] 관계 층은 두 수의 소인수분해를 보스 아래에 상시 표시 — 일반 수정과 같은 재료로
       개수 비교를 할 수 있게 한다(답인 곱 자체는 코어 숫자가 이미 보여 주는 값). */
    if (b.cur && b.cur.kind !== 'factor' && b.state === 'live') {
      var facTxt = relFactorText(b.cur.a, b.cur.b);
      c.save();
      var facFs = clamp(r * 0.20, 10, 15);
      c.font = '800 ' + facFs + 'px ' + FONT;
      while (facFs > 9 && c.measureText(facTxt).width > W * 0.84) {
        facFs -= 0.5; c.font = '800 ' + facFs + 'px ' + FONT;
      }
      var facW = c.measureText(facTxt).width;
      c.fillStyle = 'rgba(6,16,30,.62)';
      rr(c, -facW / 2 - 9, r * 1.48, facW + 18, facFs * 1.8, 999);
      c.fill();
      c.lineWidth = 1.2; c.strokeStyle = 'rgba(' + mainRgb + ',.55)'; c.stroke();
      c.fillStyle = 'rgba(232,248,255,.97)';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(facTxt, 0, r * 1.48 + facFs * 0.9);
      c.restore();
    }
    c.restore();
    /* [C2] 시네마틱 레터박스 — 보스 등장(첫 층)과 격파 붕괴 때만 위아래 바가 조여든다.
       오버레이(보스 바·배너·사슬)는 이 뒤에 그려져 가려지지 않는다. */
    if (!REDUCED) {
      var lbK = 0;
      if (b.idx === 0 && enter > 0.02) lbK = Math.sin(clamp(1 - enter, 0, 1) * Math.PI);
      else if (b.state === 'down') lbK = Math.sin(clamp(downK, 0, 1) * Math.PI);
      if (lbK > 0.02) {
        c.save();
        c.fillStyle = 'rgba(3,6,14,' + (0.88 * lbK).toFixed(3) + ')';
        var lbH = H * 0.075 * lbK;
        c.fillRect(0, 0, W, lbH);
        c.fillRect(0, H - lbH, W, lbH);
        c.restore();
      }
    }
  }

  /* 소인수 사슬 칩 — 빈 칸(?) = 아직 남은 소인수 개수, 채워진 칩 = 베어 낸 소인수.
     일반 구간은 화면 위쪽, 보스 구간은 아래쪽(보스 태그·코어와 겹치지 않게). */
  /* [C5] DOM 피드 카드(캔버스 상단 중앙)가 떠 있는 동안 캔버스 상단 패널이
     그 뒤에 완전히 가려지지 않게 피드 높이만큼 아래로 비킨다. */
  function feedShift() {
    /* 높이는 showFeed가 뜰 때 한 번만 재어 둔다 — 프레임마다 offsetHeight를 읽으면
       HUD 갱신과 겹쳐 강제 리플로가 된다 */
    return (el.feed && el.feed.classList.contains('on')) ? (el.feed._shiftH || 0) : 0;
  }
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
    var sepW = W < 420 ? 8 : 13, chipH = 24;   /* [C5] 좁은 화면은 × 간격부터 줄인다 */
    var chipW = Math.max(12, Math.min(27, (W - 44 - labelW) / fx.total - sepW));
    var rowW = labelW + 8 + fx.total * chipW + (fx.total - 1) * sepW;
    var pillW = Math.min(W - 16, rowW + 24);
    /* [A] 칩 아래 보조 줄(나눗셈 사슬/펼친 곱→거듭제곱) + 묶기 안내 줄 */
    var pillH = fx.noteText ? 88 : 64;
    var px = (W - pillW) / 2;
    var py = S.phase === 'boss' ? H - pillH - 12 : 10 + feedShift();   /* [C5] 피드와 겹침 방지 */
    rr(c, px, py, pillW, pillH, 14);
    c.fillStyle = 'rgba(6,16,30,.74)';
    c.fill();
    c.lineWidth = fx.done ? 2 : 1.2;
    c.strokeStyle = fx.done ? 'rgba(255,210,110,.95)' : 'rgba(140,210,245,.38)';
    if (fx.done) { c.shadowColor = 'rgba(255,196,80,.85)'; c.shadowBlur = 18 * shadowK; }
    c.stroke();
    c.shadowBlur = 0;
    var rowY = py + 20;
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
    if (fx.subText) {
      var subSize = clamp(W * 0.045, 14, 19);
      c.font = '900 ' + subSize + 'px ' + FONT;
      while (subSize > 10.5 && c.measureText(fx.subText).width > pillW - 20) {
        subSize -= 0.5; c.font = '900 ' + subSize + 'px ' + FONT;
      }
      c.textAlign = 'center';
      c.fillStyle = fx.done ? '#ffe08a' : 'rgba(205,238,255,.95)';
      if (fx.done) { c.shadowColor = 'rgba(255,196,80,.8)'; c.shadowBlur = 12 * shadowK; }
      c.fillText(fx.subText, W / 2, py + 47);
      c.shadowBlur = 0;
    }
    if (fx.noteText) {
      var noteSize = 12;
      c.font = '800 ' + noteSize + 'px ' + FONT;
      while (noteSize > 9.5 && c.measureText(fx.noteText).width > pillW - 20) {
        noteSize -= 0.5; c.font = '800 ' + noteSize + 'px ' + FONT;
      }
      c.textAlign = 'center';
      c.fillStyle = 'rgba(255,230,170,.92)';
      c.fillText(fx.noteText, W / 2, py + 70);
    }
    c.restore();
  }

  function drawBossBar(c) {
    var b = S.boss;
    var w = W - 36, x = 18, y = 12 + feedShift(), h = 9;   /* [C5] 보스 피드가 타이머 바를 덮지 않게 */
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
    var bossFs = clamp(W * 0.026, 11, 15);
    c.font = '900 ' + bossFs + 'px ' + FONT;
    c.fillStyle = 'rgba(232,248,255,.95)';
    c.textAlign = 'left'; c.textBaseline = 'middle';
    var label = b.name + '  ' + (b.idx + 1) + '/' + b.floors.length +
      (b.cur && b.cur.kind !== 'factor' ? '  · ' + relMeta(b.cur.kind).mark + ' ' + relMeta(b.cur.kind).ko : '') +
      (b.final ? '  · 최종 층' : '') + (b.weak ? '  · 약점!' : (heat > 0.55 ? '  · 과열!' : ''));
    /* [C5] 긴 라벨이 오른쪽 남은 시간·층 핍과 겹치지 않게 먼저 글자를 줄인다 */
    while (bossFs > 10 && c.measureText(label).width > w - 118) {
      bossFs -= 0.5; c.font = '900 ' + bossFs + 'px ' + FONT;
    }
    c.lineWidth = 3.5; c.strokeStyle = 'rgba(4,12,26,.8)';
    c.strokeText(label, x, y + h + 12);
    c.fillText(label, x, y + h + 12);
    /* 층 핍 — 부순 층은 채워지고 남은 층은 비어 있다 */
    var pipR = 4, pipGap = 13;
    var pipX = x + c.measureText(label).width + 14;
    /* [C5] 남은 시간 글자와 겹칠 자리면 핍은 생략한다(층 수는 라벨에 이미 있다) */
    var pipN = (pipX + b.floors.length * pipGap < x + w - 46) ? b.floors.length : 0;
    for (var i = 0; i < pipN; i++) {
      /* [A3] 층 핍 색 = 그 층의 규칙(∩ 파랑·∪ 보라·factor 금빛) — 다음 층 규칙을 미리 본다 */
      var fk = b.floors[i] && b.floors[i].kind;
      var pipRgb = fk === 'gcd' ? '96,208,255' : (fk === 'lcm' ? '178,150,255' : '255,200,96');
      c.beginPath();
      c.arc(pipX + i * pipGap, y + h + 12, pipR, 0, 6.2832);
      if (i < b.idx) { c.fillStyle = 'rgba(' + pipRgb + ',.45)'; c.fill(); }
      else if (i === b.idx) { c.fillStyle = 'rgba(' + pipRgb + ',1)'; c.fill(); }
      else { c.strokeStyle = 'rgba(' + pipRgb + ',.85)'; c.lineWidth = 1.6; c.stroke(); }
    }
    c.textAlign = 'right';
    c.fillStyle = b.t < b.maxT * 0.3 ? 'rgba(255,150,170,.95)' : 'rgba(232,248,255,.95)';
    c.lineWidth = 3.5; c.strokeStyle = 'rgba(4,12,26,.8)';
    c.strokeText(Math.ceil(Math.max(0, b.t)) + '초', x + w, y + h + 12);
    c.fillText(Math.ceil(Math.max(0, b.t)) + '초', x + w, y + h + 12);
    c.restore();
  }

  /* ------------------------------------------------------------- title art */
  function resizeTitle() {
    if (!el.cvTitle) return;
    var r = el.cvTitle.getBoundingClientRect();
    if (!(r.width > 10)) return;
    var ndpr = Math.min(2, global.devicePixelRatio || 1);
    /* [D5] 같은 크기면 캔버스 재할당(화면 지움)을 건너뛴다 — resizePlay와 같은 규칙 */
    if (TC && Math.round(r.width) === TW && Math.round(r.height) === TH && ndpr === TDPR) return;
    TDPR = ndpr;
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

  var titleStaticKey = '';
  var TITLE_PASSES = [
    { w: 26, a: 0.16, col: '90,215,255' },
    { w: 11, a: 0.9, col: '150,240,255' },
    { w: 4, a: 1, col: '255,255,255' }
  ];
  function drawTitle(t) {
    if (!TC) return;
    if (REDUCED) t = 0.9;   /* [C2] 모션 축소 — 베기 직전 정지 화면으로 고정 */
    var c = TC, w = TW, h = TH;
    if (!w) return;
    /* 배경 — 게임과 같은 수정 동굴 */
    var im = (Art && Art.bg) ? (Art.bg.tallOK ? Art.bg.tall : (Art.bg.wideOK ? Art.bg.wide : null)) : null;
    /* [D5] 모션 축소에서는 정지 화면이라 크기·배경·폰트가 같으면 다시 그리지 않는다 */
    if (REDUCED) {
      var staticKey = w + 'x' + h + '@' + TDPR + '|' + (im && im.naturalWidth ? im.naturalWidth : 0) +
        '|' + (document.fonts ? document.fonts.status : '');
      if (staticKey === titleStaticKey) return;
      titleStaticKey = staticKey;
    }
    c.setTransform(TDPR, 0, 0, TDPR, 0, 0);
    c.clearRect(0, 0, w, h);
    if (im && im.naturalWidth) {
      var sc = Math.max(w / im.naturalWidth, h / im.naturalHeight);
      var iw = im.naturalWidth * sc, ih = im.naturalHeight * sc;
      c.drawImage(im, (w - iw) / 2, (h - ih) / 2 - h * 0.04, iw, ih);
    } else {
      var gk = 'titleBg|' + w + 'x' + h;
      var g = gradCache[gk];
      if (!g) {
        if (gradCacheN > 96) { gradCache = {}; gradCacheN = 0; }
        g = c.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, '#0a1a33'); g.addColorStop(0.55, '#10294a'); g.addColorStop(1, '#050c1a');
        gradCache[gk] = g; gradCacheN++;
      }
      c.fillStyle = g; c.fillRect(0, 0, w, h);
    }
    var vk = 'titleVg|' + h;
    var vg = gradCache[vk];
    if (!vg) {
      if (gradCacheN > 96) { gradCache = {}; gradCacheN = 0; }
      vg = c.createLinearGradient(0, 0, 0, h);
      vg.addColorStop(0, 'rgba(4,10,24,.62)');
      vg.addColorStop(0.5, 'rgba(4,10,24,.20)');
      vg.addColorStop(1, 'rgba(3,8,20,.72)');
      gradCache[vk] = vg; gradCacheN++;
    }
    c.fillStyle = vg; c.fillRect(0, 0, w, h);

    /* 떠 있는 수정 */
    var cycle = (t % 3.2) / 3.2;
    var cutT = clamp((cycle - 0.52) / 0.22, 0, 1);      /* 0.52 지점에서 베고 0.74 에 되돌아온다 */
    titleBlocks.forEach(function (b, idx) {
      var bob = Math.sin(t * 1.05 + b.n) * h * 0.012;
      var x = w * b.x, y = h * b.y + bob, r = Math.min(w, h) * b.r;
      var col = b.n === 7 ? COL_PRIME : COL_PLAIN;   /* [D5] 타이틀 수정 중 소수는 7뿐 */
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
      c.fillStyle = b.n === 7 ? '#fff6d8' : '#f2ffff';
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
      for (var j = 0; j < TITLE_PASSES.length; j++) {
        var pass = TITLE_PASSES[j];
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

    /* [C2] 소인수분해 자막 알약 — 베기 전 질문, 벤 뒤 답(24 = 2³ × 3)으로 학습 고리를 닫는다 */
    var pillTxt = cycle < 0.52 ? '24를 ×2 칼날로 베면?' : '24 = 2 × 2 × 2 × 3 = 2³ × 3';
    var pillA = cycle < 0.52 ? clamp(cycle / 0.08, 0, 1) : clamp((cycle - 0.56) / 0.1, 0, 1) * clamp((1 - cycle) / 0.06, 0, 1);
    if (pillA > 0.02 && h > 120) {
      c.save();
      c.globalAlpha = pillA;
      c.font = '900 ' + clamp(w * 0.038, 12, 17) + 'px ' + FONT;
      var pillW = c.measureText(pillTxt).width + 30, pillH = clamp(h * 0.085, 26, 36);
      var pillX = (w - pillW) / 2, pillY = h - pillH - h * 0.045;
      rr(c, pillX, pillY, pillW, pillH, 999);
      c.fillStyle = 'rgba(6,16,30,.72)'; c.fill();
      c.lineWidth = 1.5;
      c.strokeStyle = cycle < 0.52 ? 'rgba(140,220,255,.55)' : 'rgba(255,214,110,.85)';
      c.stroke();
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = cycle < 0.52 ? '#dff4ff' : '#ffe9b8';
      c.fillText(pillTxt, w / 2, pillY + pillH / 2 + 0.5);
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
    if (el.score.textContent !== scTxt) {
      var scPrev = el.score._v || 0;
      el.score.textContent = scTxt;
      el.score._v = S.score;
      el.score.setAttribute('aria-label', '점수 ' + scTxt + '점');
      /* [D2] 완성·다중 베기 같은 큰 획득(≥150)만 점수가 한 번 튄다 — 매 베기마다 튀면 산만하다 */
      if (S.score - scPrev >= 150 && scPrev > 0) {
        el.score.classList.remove('bump');
        void el.score.offsetWidth;
        el.score.classList.add('bump');
      }
    }
    if (el.hearts && S.heartsDrawn !== S.maxHearts) {
      var hh = '';
      for (var hi = 0; hi < S.maxHearts; hi++) hh += '<span class="h">♥</span>';
      el.hearts.innerHTML = hh;
      S.heartsDrawn = S.maxHearts;
      S._heartEls = $$('.h', el.hearts);
    }
    var hs = S._heartEls || $$('.h', el.hearts);
    hs.forEach(function (h, i) { h.classList.toggle('off', i >= Math.max(0, S.hearts)); });
    /* [D2] 하트 1개 — 색만이 아니라 맥동으로 알린다(모션 축소 시 CSS가 끈다) */
    if (el.hearts) el.hearts.classList.toggle('low', S.hearts === 1 && S.maxHearts > 1);
    if (el.hearts && S._heartsLabel !== S.hearts) {
      S._heartsLabel = S.hearts;
      el.hearts.setAttribute('role', 'img');
      el.hearts.setAttribute('aria-label', '하트 ' + Math.max(0, S.hearts) + '개');
    }
    if (el.comboChip) {
      var on = S.combo >= 2;
      el.comboChip.classList.toggle('on', on);
      if (on) {
        /* [D4] 배율이 ×1.0인 구간(2~7콤보)에는 숫자만 보여 주면 보상이 없어 보인다 —
           피버·슈퍼 피버까지 남은 베기를 보여 목표를 만든다 */
        var comboTxt = (S.combo >= 6 && S.combo < 8) ? '피버까지 ' + (8 - S.combo)
          : (S.combo >= 14 && S.combo < 16) ? '슈퍼까지 ' + (16 - S.combo)
          : (S.fever ? 'FEVER ' : '') + '×' + comboMult().toFixed(1);
        if (el.comboChipN.textContent !== comboTxt) el.comboChipN.textContent = comboTxt;
        if (el.comboChipBar) el.comboChipBar.style.transform = 'scaleX(' + clamp(S.comboT / (S.comboMax || 2.6), 0, 1).toFixed(3) + ')';
        /* [D2] 콤보 만료 임박(0.6초) — 칩이 붉어져 캔버스 콤보 숫자와 같은 신호를 준다 */
        el.comboChip.classList.toggle('urgent', S.comboT > 0 && S.comboT < 0.6);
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
        /* [D4] 다음 각성까지 남은 충전 — 바만으로는 몇 번 더 맞혀야 하는지 알 수 없다 */
        var bladeLeft = bt >= BLADE_AT.length - 1 ? 0 : BLADE_AT[bt + 1] - (S.bladeCharge || 0);
        el.bladeChip.title = bladeLeft > 0
          ? '다음 각성(Lv.' + (bt + 1) + ')까지 정답 ' + bladeLeft + '번 · 틀리면 1단계 하락'
          : '전설 칼날 MAX · 틀리면 1단계 하락';
        el.bladeChip.classList.toggle('near', bladeLeft === 1);
        document.body.classList.toggle('blade-t3', bt === 3);
        document.body.classList.toggle('blade-t4', bt >= 4);
      }
      if (el.bladeChipBar) el.bladeChipBar.style.transform = 'scaleX(' + bladeProgress().toFixed(3) + ')';
    }
    if (el.hudTime) {
      var showTime = S.mode === 'timeattack';
      el.hudTime.classList.toggle('on', showTime || S.mode === 'endless' || S.mode === 'challenge');
      if (showTime) {
        var taTxt = '⏱ ' + Math.ceil(S.taLeft) + '초';
        if (el.hudTime.textContent !== taTxt) el.hudTime.textContent = taTxt;
        el.hudTime.classList.toggle('hot', S.taLeft <= 10);
      } else if (S.mode === 'endless') {
        var waveTxt = '웨이브 ' + S.wave;
        if (el.hudTime.textContent !== waveTxt) el.hudTime.textContent = waveTxt;
        if (el.hudTime.title !== '16초마다 웨이브 상승') el.hudTime.title = '16초마다 웨이브 상승';
        el.hudTime.classList.remove('hot');
      } else if (S.mode === 'challenge') {
        var roundTxt = (S.roundIdx + 1) + '/5';
        if (el.hudTime.textContent !== roundTxt) el.hudTime.textContent = roundTxt;
        if (el.hudTime.title !== '함정 라운드') el.hudTime.title = '함정 라운드';
        el.hudTime.classList.remove('hot');
      } else if (el.hudTime.textContent !== '') {
        el.hudTime.textContent = '';
      }
      if (showTime && el.hudTime.title !== '남은 시간') el.hudTime.title = '남은 시간';
    }
    if (el.hudLeft) {
      var left = S.queue.length + aliveCount();
      var isFly = S.phase === 'fly';
      el.hudLeft.classList.toggle('on', isFly);
      if (isFly) {
        /* [A4+C4] 타임어택·무한은 큐가 계속 보충돼 '남은 수정' 개념이 없다 —
           대기 큐 길이를 남은 수처럼 보여주지 않고 완성 수를, 함정은 이번 라운드
           남은 수를 보여준다. 캠페인 분모는 큐+스폰 누적(살아 있는 수정은 spawned에
           이미 포함 — left+spawned는 이중 계산) */
        var emTxt, leftTxt, leftTTxt;
        if (S.mode === 'timeattack' || S.mode === 'endless') {
          emTxt = '완성'; leftTxt = String(S.completed || 0); leftTTxt = '개';
          if (el.hudLeft.title !== '완성한 수정 수') el.hudLeft.title = '완성한 수정 수';
        } else if (S.mode === 'challenge') {
          emTxt = '남은 수정'; leftTxt = String(left); leftTTxt = '/' + (S.roundTotal || left);
          if (el.hudLeft.title !== '이번 라운드 남은 수정 수') el.hudLeft.title = '이번 라운드 남은 수정 수';
        } else {
          emTxt = '수정'; leftTxt = String(left); leftTTxt = '/' + (S.queue.length + S.spawned);
          if (el.hudLeft.title !== '남은 수정 수') el.hudLeft.title = '남은 수정 수';
        }
        if (el.hudLeftN.textContent !== leftTxt) el.hudLeftN.textContent = leftTxt;
        if (el.hudLeftT.textContent !== leftTTxt) el.hudLeftT.textContent = leftTTxt;
        if (el.hudLeftEm.textContent !== emTxt) el.hudLeftEm.textContent = emTxt;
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
        (c.kind === 'factor'
          ? c.target + josaEul(c.target) + ' 1로 — ' + (S.stage && S.stage.showExpo ? '지수만큼 같은 칼날을 반복하세요' : '남은 소인수만큼 베세요')
          : relLabel(c.kind, c.a, c.b) + ' — ' + relMeta(c.kind).rule + ' (' + relFactorText(c.a, c.b) + ')') +
        '</span>';
    } else {
      var st = S.stage;
      html = '<span class="pl">' + (S.mode === 'campaign' && st ? st.badge : '◆') + '</span><span class="pm">' +
        (S.mode === 'campaign' && st ? st.name : modeLabel(S.mode)) + '</span>' +
        '<span class="sep">·</span><span class="pm">칼날 ×' + S.prime +
        (S.mode === 'campaign' && st && st.showExpo
          ? ' · 지수=곱한 횟수 (2³=2×2×2)</span>'
          : (S.mode === 'campaign' && st && st.relation
              ? ' · ∩ 공통만·적은 쪽 / ∪ 전부·많은 쪽</span>'
              : ' — ' + (MODE_GUIDE[S.mode] ? MODE_GUIDE[S.mode].prompt : '수정을 쓱 베세요') + '</span>'));
    }
    if (el.prompt._html !== html) { el.prompt._html = html; el.prompt.innerHTML = html; }
  }
  function syncBlades() {
    if (!S) return;
    el.bblades.forEach(function (b) {
      var p = +b.getAttribute('data-prime');
      var locked = S.blades.indexOf(p) < 0;
      b.classList.toggle('on', p === S.prime);
      b.classList.toggle('locked', locked);
      var pressed = p === S.prime ? 'true' : 'false';
      if (b.getAttribute('aria-pressed') !== pressed) b.setAttribute('aria-pressed', pressed);
      var disabled = locked ? 'true' : 'false';
      if (b.getAttribute('aria-disabled') !== disabled) b.setAttribute('aria-disabled', disabled);
    });
    if (el.bladeHint) {
      var tip = D.BLADES[S.prime] ? D.BLADES[S.prime].tip : '';
      /* [A] ④에서는 지금 칼날 기준으로 지수 읽기를 붙인다 */
      if (S.mode === 'campaign' && S.stage && S.stage.showExpo) {
        tip += ' · ' + S.prime + '²는 ×' + S.prime + ' 두 번, ' + S.prime + '³은 세 번';
      }
      if (el.bladeHint.textContent !== tip) el.bladeHint.textContent = tip;
    }
  }

  /* ------------------------------------------------------------ side panels */
  var panelSig = {};
  function syncPanels() {
    if (!el.sideGuide || !S) return;
    if ((global.innerWidth || 0) < 1024) return; /* [D] 사이드 패널은 PC 전용 — 모바일에서 문자열 조립 낭비 방지 */
    var st = S.stage || D.STAGES[clamp(S.stageIdx, 0, 4)];
    var label = S.mode === 'campaign' ? st.badge + ' ' + st.name : modeLabel(S.mode);
    if (el.sideGuideStage.textContent !== label) el.sideGuideStage.textContent = label;
    /* [D5] 가이드 행은 모드·스테이지가 바뀔 때만 다시 조립한다 */
    var guideKey = S.mode + '|' + S.stageIdx;
    if (panelSig.guideKey !== guideKey) {
      panelSig.guideKey = guideKey;
      el.sideGuide.innerHTML = (S.mode === 'campaign' ? st.guide : MODE_GUIDE[S.mode].rows).map(function (r) {   /* [A4] 모드 규칙 표시 */
        return '<div class="pk-f"><b>' + r[0] + '</b><span>' + r[1] + '</span></div>';
      }).join('');
    }

    /* [D5] 진행 패널은 저장 기록이 바뀔 때만 다시 조립한다 */
    var progKey = [save.cleared, save.stage, save.best.score, save.timeattack.score,
      save.endless.score, save.challenge.score].join('|');
    if (panelSig.progKey !== progKey) {
    panelSig.progKey = progKey;
    var stars = save.cleared ? 3 : (save.stage >= 2 ? 2 : (save.best.score > 0 ? 1 : 0));
    var prog = save.cleared ? '클리어' : (save.stage > 0 ? (save.stage + 1) + '/' + D.STAGES.length : '시작 전');
    var pHtml = '<div class="pk-prog-top"><b>★ ' + stars + '</b><span>' + prog + '</span></div>' +
      '<div class="pk-dots">' + D.STAGES.map(function (s, i) {
        return '<i class="' + (i < save.stage ? 'done' : i === save.stage && save.best.score ? 'on' : '') + '"></i>';
      }).join('') + '</div>' +
      '<div class="pk-stat"><span>스테이지 최고</span><b>' + comma(save.best.score || 0) + '<small>점</small></b></div>' +
      '<div class="pk-stat"><span>타임어택</span><b>' + comma(save.timeattack.score || 0) + '<small>점</small></b></div>' +
      '<div class="pk-stat"><span>무한</span><b>' + comma(save.endless.score || 0) + '<small>점</small></b></div>' +
      '<div class="pk-stat"><span>함정 챌린지</span><b>' + comma(save.challenge.score || 0) + '<small>점</small></b></div>';
    el.sideProgress.innerHTML = pHtml;
    }

    var rHtml =
      '<div class="pk-stat"><span>정답 베기</span><b>' + S.stat.good + '<small>번</small></b></div>' +
      '<div class="pk-stat"><span>완성 · 함정 통과</span><b>' + (S.completed || 0) + '<small>개 · ' + (S.passedTraps || 0) + '개</small></b></div>' +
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
  /* [A] 판정법 한 줄 — 왜 안 나뉘는지 학생이 스스로 확인할 수 있게 */
  function divisibilityHint(n, p) {
    if (p === 2) return n + josaEun(n) + ' 홀수라 2로 나뉘지 않아요';
    if (p === 3) {
      var s = String(n).split('').reduce(function (a, c) { return a + (+c); }, 0);
      return '자리합 ' + s + josaEun(s) + ' 3의 배수가 아니에요';
    }
    if (p === 5) return '끝자리 ' + (n % 10) + ' — 0도 5도 아니에요';
    return n + '÷' + p + '=' + Math.floor(n / p) + ' 나머지 ' + (n % p);
  }
  function countIn(fmap, p) { return (fmap && fmap[p]) || 0; }
  /* 무엇이 틀렸는지 한 줄 — 한 줄 피드(feed)와 오답 카드가 같은 재료를 쓴다 */
  function feedContext(code, b, prime, kind) {
    var q = '';
    if (b && b.isOne) q = '1 → 소수도 합성수도 아니에요';
    else if (b && b.isPrime) q = b.n + josaEun(b.n) + ' 소수 — 더 쪼갤 수 없어요';
    else if (b && prime) {
      if (b.kind === 'plain') {
        /* 전체 소인수분해를 알려 주면 고의로 틀려 답을 얻는 우회로가 된다 — 남은 수와
           시도한 나눗셈의 나머지만 보여 준다 (영역 B B-14와 같은 정책) */
        if (code === 'exp-confuse') {
          q = D.expo(b.f) + ' = ' + D.expand(b.f).replace(/ /g, '') + ' = ' + b.n +
            ' · 지수 ' + prime + josaEun(prime) + ' 칼날이 아니에요';
        } else if (code === 'two-even-prime') {
          q = b.n + ' = ' + D.expo(b.f) + ' · ×2로만 나뉘어요 (×' + prime + ' 나머지 ' + (b.n % prime) + ')';
        } else {
          q = '남은 수 ' + b.n + ' · ' + b.n + '÷' + prime + '=' + Math.floor(b.n / prime) +
            ' 나머지 ' + (b.n % prime);
        }
      } else {
        q = relLabel(b.kind, b.a, b.b) + ' — ' + relCountText(b.kind, b.a, b.b, prime) +
          '까지만 써요 (이미 ' + (b.chain || []).filter(function (x) { return x === prime; }).length + '개 벴어요)';
      }
    } else if (kind === 'boss' && prime && S && S.boss && S.boss.cur) {
      var f = S.boss.cur;
      if (f.kind === 'factor') {
        var rem = S.boss.remaining;
        q = code === 'exp-confuse'
          ? D.expo(S.boss.need) + ' = ' + D.expand(S.boss.need).replace(/ /g, '') + ' = ' + rem + ' · 지수는 칼날이 아니에요'
          : '보스 방패 남은 수 ' + rem + ' · ' + rem + '÷' + prime + '=' + Math.floor(rem / prime) + ' 나머지 ' + (rem % prime);
      } else {
        q = relLabel(f.kind, f.a, f.b) + ' — ' + relCountText(f.kind, f.a, f.b, prime) +
          '까지만 써요 (이미 ' + (S.boss.chain || []).filter(function (x) { return x === prime; }).length + '개 벴어요)';
      }
    } else if (b) {
      /* [A] 놓친 수정 — 남은 사슬 상태만 (남은 소인수 자체는 알려 주지 않는다) */
      if (b.kind === 'plain') {
        var leftN = D.factorsOf(b.n).length;
        q = b.orig + ' 수정 · 남은 수 ' + b.n + ', 소인수 ' + leftN + '개가 남았어요 — 1이 될 때까지 베세요';
      } else {
        q = relLabel(b.kind, b.a, b.b) + ' (' + relFactorText(b.a, b.b) + ') · ' +
          relMeta(b.kind).rule + ' — 남은 소인수 ' + needCount(b.need) + '개를 베지 못했어요';
      }
    }
    return q;
  }
  /* [A] 오답 카드 계산 과정 — 세로 나눗셈 사슬 / 개수 비교 / 거듭제곱 펼치기.
     이미 벤 소인수와 시도한 칼날만 쓰며, 남은 소인수는 ?로 둔다(답 누설 방지). */
  function wwRow(k, v) { return '<div class="ww-row"><span>' + k + '</span><b>' + v + '</b></div>'; }
  function ladderHtml(orig, chain, remaining, badPrime) {
    var rows = [], v = orig, i;
    for (i = 0; i < (chain || []).length; i++) {
      rows.push('<div class="ww-step"><i>' + chain[i] + '</i><span>' + v + '</span></div>');
      v = v / chain[i];
    }
    rows.push('<div class="ww-step ww-now"><i>?</i><span>' + remaining + '</span><em>지금 남은 수</em></div>');
    if (badPrime && remaining % badPrime !== 0) {
      rows.push('<div class="ww-step ww-bad"><i>×' + badPrime + '</i><span>' + remaining + '÷' + badPrime +
        ' 나머지 ' + (remaining % badPrime) + '</span></div>');
    }
    return '<div class="ww-ladder" aria-label="나눗셈 사슬">' + rows.join('') + '</div>';
  }
  function wrongWork(code, b, prime, kind) {
    var boss = (kind === 'boss' && S && S.boss && S.boss.cur) ? S.boss : null;
    var f = boss ? boss.cur : null;
    if (code === 'one-not-prime') {
      return '<div class="ww-line"><i class="on">1<br><small>약수 1개</small></i>' +
        '<i>소수 2·3·5·7·11<br><small>약수 2개</small></i>' +
        '<i>합성수 4·6·8·9<br><small>약수 3개 이상</small></i></div>' +
        wwRow('1의 약수', '1 하나뿐') + wwRow('그래서', '소수도 합성수도 아님');
    }
    if (code === 'prime-whole' && b) {
      return wwRow(b.n + '의 곱셈 쌍', '1×' + b.n + ' 뿐') +
        wwRow(b.n + '의 약수', '1과 ' + b.n + ' (2개)') +
        (b.n === 2 ? wwRow('2는', '유일한 짝수 소수') : wwRow('그래서', '더 쪼갤 수 없어요'));
    }
    /* 관계 수정(GCD·LCM) — 두 수의 소인수분해는 수정 표면에도 이미 보이는 재료 */
    var rel = null;
    if (b && b.kind !== 'plain') rel = { kind: b.kind, a: b.a, b: b.b, fa: b.fa, fb: b.fb, chain: b.chain };
    else if (boss && f.kind !== 'factor') {
      rel = { kind: f.kind, a: f.a, b: f.b, fa: D.factorize(f.a).f, fb: D.factorize(f.b).f, chain: boss.chain };
    }
    if (rel && prime) {
      var ca = countIn(rel.fa, prime), cb = countIn(rel.fb, prime);
      var cut = (rel.chain || []).filter(function (p) { return p === prime; }).length;
      var rm2 = relMeta(rel.kind), opp = relMeta(rel.kind === 'gcd' ? 'lcm' : 'gcd');
      var pickN = rel.kind === 'gcd' ? Math.min(ca, cb) : Math.max(ca, cb);
      var oppN = rel.kind === 'gcd' ? Math.max(ca, cb) : Math.min(ca, cb);
      /* [A3] 개수를 점으로 나란히 놓고, 반대 규칙이었다면 몇 개였는지까지 대비한다 —
         GCD/LCM 혼동은 '어느 쪽 개수를 고르는가'에서 갈리므로 그 선택을 직접 보여 준다. */
      function dots(n) { var d = ''; for (var di = 0; di < n; di++) d += '●'; return d || '○'; }
      return wwRow(rel.a + ' =', D.expo(rel.fa)) + wwRow(rel.b + ' =', D.expo(rel.fb)) +
        wwRow('×' + prime + ' 개수', rel.a + ' ' + dots(ca) + ' ' + ca + '개 · ' + rel.b + ' ' + dots(cb) + ' ' + cb + '개') +
        wwRow(rm2.mark + ' ' + rm2.ko + ' 규칙', rm2.rule + ' → ×' + prime + josaEun(prime) + ' ' + pickN + '개까지') +
        wwRow('반대인 ' + opp.mark + ' ' + opp.ko + '라면', opp.rule + ' → ' + oppN + '개 (지금은 아님)') +
        wwRow('이미 벤 ×' + prime, cut + '개' + (cut >= pickN ? ' — 이미 다 골랐어요' : ''));
    }
    /* 일반·보스 factor — 남은 수 기준 */
    var n = b ? b.n : (boss ? boss.remaining : 0);
    var orig = b ? b.orig : (boss ? f.target : n);
    var chain = b ? b.chain : (boss ? boss.chain : []);
    var fmap = b ? b.f : (boss ? boss.need : D.factorize(n).f);
    if (!n || !prime) return '';
    if (code === 'exp-confuse') {
      var base = Object.keys(fmap).map(Number).filter(function (q) { return fmap[q] === prime; })[0];
      var html = wwRow(D.expo(fmap) + ' 펼치면', D.expand(fmap).replace(/ /g, '') + ' = ' + n);
      if (base) {
        html += wwRow(base + D.sup(prime) + ' 뜻', base + '를 ' + prime + '번 곱하기') +
          wwRow(base + '×' + prime + '와 비교', (base * prime) + ' ≠ ' + n) +
          wwRow('베는 법', '×' + base + ' 칼날로 ' + prime + '번');
      }
      return html + ladderHtml(orig, chain, n, 0);
    }
    if (code === 'two-even-prime') {
      return wwRow(n + ' =', D.expand(fmap).replace(/ /g, '') + ' = ' + D.expo(fmap)) +
        wwRow('×' + prime + '로 시도', n + '÷' + prime + ' 나머지 ' + (n % prime)) +
        wwRow('2는', '유일한 짝수 소수') + ladderHtml(orig, chain, n, prime);
    }
    return ladderHtml(orig, chain, n, prime) +
      wwRow('판정법', divisibilityHint(n, prime)) +
      wwRow('소인수 조건', '나누어떨어지는 소수만');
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
    el.feed._shiftH = (el.feed.offsetHeight || 0) + 10;   /* [C5] 사슬·보스 바가 비킬 거리 */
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
    if (el.wrongWork) el.wrongWork.innerHTML = wrongWork(code, b, prime, kind);
    el.wrongNext.textContent = WRONG_NEXT[code] || '';
    el.wrong.classList.remove('counting');
    el.wrong.classList.add('on');
    wrongState = 'card';
    /* [D2] 오답음은 mistakeFx·shieldHit에서 이미 울렸다 — 카드가 열리며 warn을 겹치지 않는다 */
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
    /* [B4] 여는 화면 기준으로 맥락을 정한다 — 타이틀에서 지난 판의 모드·오개념이
       그대로 보이거나, 타임어택 도움말에 스테이지 가이드가 섞이지 않게 */
    var inRun = screen === 'play' && !!S;
    var inIntro = screen === 'intro' && !!S && S.mode === 'campaign';
    var mode = inRun ? S.mode : 'campaign';
    var stIdx = (inRun || inIntro) && S.stage ? S.stageIdx : clamp(save.stage || 0, 0, 4);
    var st = (inRun || inIntro) && S.stage ? S.stage : D.STAGES[stIdx];
    if (el.helpSub) {
      el.helpSub.textContent = inRun
        ? (paused ? '일시정지 중이에요 — 도움말을 닫으면 일시정지 화면으로 돌아갑니다.'
                  : '게임이 멈춰 있어요 — 천천히 읽어도 수정이 떨어지지 않습니다.')
        : (inIntro ? '출격 전이에요 — 학습 목표와 조작을 확인하고 닫으면 인트로로 돌아갑니다.'
                   : '처음이라면 맨 위 30초 순서부터 보세요. 마우스·터치·키보드 모두 가능합니다.');
    }
    if (el.helpStageH) el.helpStageH.textContent =
      mode !== 'campaign' ? '지금 모드' : (inIntro ? '출격할 스테이지' : (inRun ? '지금 스테이지' : (stIdx > 0 ? '다음 스테이지' : '첫 스테이지')));
    el.helpStageName.textContent = mode !== 'campaign' ? modeLabel(mode) : st.badge + ' ' + st.name;
    if (mode !== 'campaign') {
      /* [A4+B4] 목표는 MODE_GOALS(B4), 규칙·등급 기준은 MODE_GUIDE(A4) 단일 출처로
         보여준다. B4 행 중 A4 개념·행과 겹치는 규칙(놓침·웨이브·실수 등)은 빼고,
         A4에 없는 행(제한 시간·틀린 칼날·라운드·추천 순서)만 덧붙여 중복을 피한다 */
      var mg = MODE_GUIDE[mode], bg = MODE_GOALS[mode];
      var extra = bg.rows.filter(function (r) {
        return ['제한 시간', '틀린 칼날', '라운드', '추천 순서'].indexOf(r[0]) >= 0;
      });
      el.helpStageRows.innerHTML = '<div class="help-goal"><b>목표</b> · ' + bg.goal + '</div>' +
        '<div class="help-concept">' + mg.concept + '</div>' +
        mg.rows.concat(extra).map(function (r) { return helpRow(r[0], r[1]); }).join('');
    } else {
      /* [B4] 캠페인만 학습 목표·스스로 확인 + 스테이지 가이드를 보여준다 */
      var g = STAGE_GOALS[stIdx] || STAGE_GOALS[0];
      el.helpStageRows.innerHTML =
        '<div class="help-goal"><b>🎯 학습 목표</b> · ' + g.goal +
        '<span><b>스스로 확인</b> · ' + g.check + '</span></div>' +
        '<div class="help-concept">' + st.concept + '</div>' +
        st.guide.map(function (r) { return helpRow(r[0], r[1]); }).join('');
    }

    if (el.helpBlades) {
      var allowed = inRun ? S.blades : st.blades;
      el.helpBlades.innerHTML = D.PRIMES.map(function (p) {
        var b = D.BLADES[p];
        var lock = allowed.indexOf(p) < 0
          ? ' <small class="locked">' + (p === 11 ? '③에서 해금' : '아직 잠김') + '</small>' : '';
        return helpRow('<i class="bl-dot" style="background:' + b.col + '"></i>×' + p + lock, b.tip);
      }).join('');
    }
    var missMap = inRun ? S.stat.misses : (save.misses || {});
    if (el.helpMissH) el.helpMissH.textContent = inRun
      ? '이번 판 오개념 — 놓쳤으면 여기서 다시' : '지금까지 놓친 개념 — 다시 짚어 보기';
    var misses = Object.keys(missMap).sort(function (a, b) { return missMap[b] - missMap[a]; });
    if (!el.helpMiss) return;
    if (!misses.length) {
      el.helpMiss.innerHTML = '<div class="help-row"><span>' +
        (inRun ? '아직 없어요 — 여기에 놓친 개념이 쌓입니다' : '아직 기록이 없어요 — 플레이하면 여기에 쌓입니다') +
        '</span></div>';
    } else {
      el.helpMiss.innerHTML = misses.slice(0, 4).map(function (code) {
        var m = MISS[code] || { label: code, note: '' };
        return '<div class="help-row"><span>' + m.label + '<br><small>' + m.note + '</small></span><kbd>' + missMap[code] + '회</kbd></div>';
      }).join('');
    }
  }
  function openHelp() {
    if (wrongState || helpOpen) return;
    helpOpen = true;
    helpReturnFocus = document.activeElement;
    fillHelp();
    el.help.classList.add('on');
    focusEl(el.helpClose);
    if (el.helpScroll) el.helpScroll.scrollTop = 0;
    stroke = null;
    if (el.cv) el.cv.classList.remove('grabbing');
    SFX.play('click');
    if (SFX.bgm && screen === 'play') SFX.bgm('pause');
  }
  function closeHelp() {
    var wasOpen = helpOpen;
    helpOpen = false;
    if (el.help) el.help.classList.remove('on');
    if (wasOpen) { restoreFocus(helpReturnFocus); helpReturnFocus = null; }
    if (SFX.bgm && screen === 'play' && !paused && !wrongState) SFX.bgm('resume');
  }

  /* -------------------------------------------------------------- progress */
  /* [C2] 클리어 콘페티 — 칼날 색 조각이 떨어진다. 모션 축소 시 생략, 조각 수 고정 상한. */
  function spawnClearConfetti() {
    if (!el.clearConfetti) return;
    el.clearConfetti.innerHTML = '';
    if (REDUCED) return;
    var cols = ['#4fd7ff', '#7dffb0', '#c79bff', '#ffc04d', '#ff7ba8', '#ffe681'];
    var html = '';
    for (var i = 0; i < 30; i++) {
      html += '<i style="left:' + rnd(1, 98).toFixed(1) + '%;background:' + cols[i % cols.length] +
        ';animation-delay:' + rnd(0, 0.55).toFixed(2) + 's;animation-duration:' + rnd(2.1, 3.1).toFixed(2) +
        's;transform:rotate(' + Math.round(rnd(0, 360)) + 'deg)"></i>';
    }
    el.clearConfetti.innerHTML = html;
  }
  function stageClear() {
    if (!S || S.done) return;
    addScore(600);
    SFX.play('clear');
    hideFeed();
    if (S.mode === 'campaign') {
      accrueNewMisses();   /* [C4] 클리어 화면에서 나가도 오개념 기록이 남게 */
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
      /* [C2] 다음 스테이지 예고 — 새 칼날 해금이 있으면 그걸 먼저 알린다 */
      var nxtSt = D.STAGES[S.stageIdx + 1];
      if (el.clearNextInfo && nxtSt) {
        var newBlades = nxtSt.blades.filter(function (p) { return st.blades.indexOf(p) < 0; });
        el.clearNextInfo.innerHTML = '다음 ' + nxtSt.badge + ' <b>' + nxtSt.name + '</b> · ' + nxtSt.boss.name +
          (newBlades.length ? ' · <b>새 칼날 ×' + newBlades.join('·×') + ' 해금!</b>' : ' · 방패 ' + nxtSt.boss.layers.length + '층');
      }
      spawnClearConfetti();
      S.phase = 'done';
      show('clear');
      focusEl(el.clearNext);   /* [C2] 키보드 사용자가 바로 Enter로 이어갈 수 있게 */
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
  /* [C4] 아직 저장에 합산하지 않은 오개념만 합산한다. 기존에는 클리어 화면에서
     홈으로 나가면 그 스테이지 오개념이 영영 저장되지 않았고, 반대로 중간에
     합산한 뒤 같은 판을 이어가면 endRun에서 이중 합산될 수 있었다. */
  function accrueNewMisses() {
    if (!S || !S.stat) return;
    var doneMap = S._missAccrued || (S._missAccrued = {});
    var diff = {};
    Object.keys(S.stat.misses).forEach(function (k) {
      var d = S.stat.misses[k] - (doneMap[k] || 0);
      if (d > 0) { diff[k] = d; doneMap[k] = S.stat.misses[k]; }
    });
    if (Object.keys(diff).length) accrueMisses(diff);
  }

  /* [B3] 점수·등급·기록 리포트 — 등급 기준을 한곳(GRADE_RULE)에서만 정의해
     gradeFor 판정과 리포트 안내(다음 등급까지)가 어긋나지 않게 한다. */
  function bestOf(mode) {
    return mode === 'timeattack' ? save.timeattack
      : (mode === 'endless' ? save.endless
      : (mode === 'challenge' ? save.challenge : save.best));
  }
  /* steps: [등급, 기준값] 내림차순. kind 'acc'=첫 베기 정답률, 'score'=최종 점수 */
  function gradeRule(mode, full, challengeDone) {
    if (mode === 'campaign') {
      return full
        ? { kind: 'acc', steps: [['S', 0.92], ['A', 0.82], ['B', 0.68]] }
        : { kind: 'acc', steps: [['A', 0.8], ['B', 0.65]], lockedS: true };
    }
    if (mode === 'timeattack') return { kind: 'score', steps: [['S', 9000], ['A', 6500], ['B', 4000]] };
    if (mode === 'endless') return { kind: 'score', steps: [['S', 12000], ['A', 8000], ['B', 5000]] };
    return challengeDone
      ? { kind: 'acc', steps: [['S', 0.9], ['A', 0.75], ['B', 0]] }
      : { kind: 'acc', steps: [], lockedAll: true };
  }

  function endRun(mode) {
    if (!S || S.done) return;
    S.done = true;
    stroke = null;   /* [C4] 종료 뒤 손 떼기가 점수를 바꾸지 않게 */
    S.phase = 'done';
    hideFeed();
    if (el.toast) { el.toast.classList.remove('show'); el.toast.textContent = ''; }
    var acc = S.stat.total ? S.stat.firstTry / S.stat.total : 0;
    var grade = gradeFor(mode, acc, S.score, mode === 'campaign' && S.finishedAll, mode === 'challenge' && S.finishedAll);
    var prevBest = bestOf(mode).score || 0;   /* [B3] 갱신 전 최고를 잡아 둬야 "이전 최고보다 +N점"을 말할 수 있다 */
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
    accrueNewMisses();   /* [C4] 이미 합산한 몫은 빼고 합산 */
    saveNow();
    renderReport(mode, acc, grade, isNew, { prevBest: prevBest, accrued: true, interim: false });
    if (mode === 'timeattack') SFX.play('timeup');
    show('report');
    focusEl(el.reportAgain);   /* [A5] 리포트에서도 Enter로 바로 이어가기 */
  }

  function gradeFor(mode, acc, score, full, challengeDone) {
    var rule = gradeRule(mode, full, challengeDone);
    var v = rule.kind === 'score' ? score : acc;
    for (var i = 0; i < rule.steps.length; i++) {
      if (v >= rule.steps[i][1]) return rule.steps[i][0];
    }
    return 'C';
  }

  /* [B3] 등급 근거 + 다음 등급까지 + 기준 사다리. 판정과 같은 gradeRule을 읽는다. */
  function gradeGuide(mode, acc, score, grade) {
    var full = mode === 'campaign' && !!(S && S.finishedAll);
    var done = mode === 'challenge' && !!(S && S.finishedAll);
    var rule = gradeRule(mode, full, done);
    var accPct = Math.round(acc * 100);
    var basis = rule.kind === 'score'
      ? '최종 점수 ' + comma(score) + '점 기준'
      : '첫 베기 정답률 ' + accPct + '% 기준';
    var next = '';
    if (grade === 'S') {
      next = '최고 등급이에요 — 이 정확도를 유지해 보세요';
    } else if (rule.lockedAll) {
      basis = '함정 5라운드를 끝까지 통과해야 등급이 열려요';
      next = '완주하면 B등급부터, 정답률 75%면 A · 90%면 S예요';
    } else if (rule.lockedS && grade === 'A') {
      next = 'S등급은 ⑤ 최종 보스까지 완주하고 정답률 92%부터 열려요';
    } else {
      var idx = -1;
      for (var i = 0; i < rule.steps.length; i++) if (rule.steps[i][0] === grade) idx = i;
      var target = idx > 0 ? rule.steps[idx - 1] : (idx === -1 ? rule.steps[rule.steps.length - 1] : null);
      if (target) {
        next = rule.kind === 'score'
          ? target[0] + '등급까지 ' + comma(Math.max(0, target[1] - score)) + '점 더'
          : target[0] + '등급까지 정답률 ' + Math.max(1, Math.ceil((target[1] - acc) * 100)) + '%p 더 (' + Math.round(target[1] * 100) + '%부터)';
      }
    }
    /* 기준 사다리 칩 — 잠긴 등급도 조건을 보여줘 목표가 보이게 한다 */
    /* 미완주 캠페인은 지금 기준(A 80%·B 65%)을 보여주고 S만 잠금 조건으로 앞에 붙인다 */
    var ladderRule = rule.lockedAll ? gradeRule(mode, full, true) : rule;
    var ladder = ladderRule.steps.map(function (st) {
      var cond = (mode === 'challenge' && st[0] === 'B') ? '완주'
        : (ladderRule.kind === 'score' ? comma(st[1]) + '점↑' : Math.round(st[1] * 100) + '%↑');
      return { g: st[0], cond: cond, on: st[0] === grade };
    });
    if (rule.lockedS) ladder.unshift({ g: 'S', cond: '완주+92%↑', on: false });
    ladder.push({ g: 'C', cond: rule.lockedAll ? '미완주' : '그 외', on: grade === 'C' });
    return { basis: basis, next: next, ladder: ladder };
  }

  /* [B3] 최고 기록 대비 — 신기록/동점/부족분을 한 문구로. interim은 클리어 화면에서 여는 중간 리포트. */
  function recordDelta(mode, isNew, info) {
    var prev = info && typeof info.prevBest === 'number' ? info.prevBest : (bestOf(mode).score || 0);
    var diff = S.score - prev;
    if (info && info.interim) {
      if (prev <= 0) return { label: '기록', value: '첫 도전 중', short: '아직 저장된 최고 기록이 없어요' };
      if (diff > 0) return { label: '이전 최고보다', value: '+' + comma(diff) + '점', short: '이전 최고 ' + comma(prev) + '점을 이미 넘었어요 (끝나면 저장돼요)' };
      if (diff === 0) return { label: '최고 기록', value: '동점', short: '개인 최고 ' + comma(prev) + '점과 동점이에요' };
      return { label: '최고 기록까지', value: comma(-diff) + '점', short: '개인 최고 ' + comma(prev) + '점까지 ' + comma(-diff) + '점 남았어요' };
    }
    if (isNew && prev > 0) return { label: '이전 최고보다', value: '+' + comma(diff) + '점', short: '이전 최고 ' + comma(prev) + '점을 ' + comma(diff) + '점 경신했어요' };
    if (isNew) return { label: '기록', value: '첫 기록', short: '이 모드의 첫 기록이 저장됐어요' };
    if (diff === 0 && prev > 0) return { label: '최고 기록', value: '동점', short: '개인 최고 ' + comma(prev) + '점과 동점이에요' };
    return { label: '최고 기록까지', value: comma(Math.max(0, -diff)) + '점', short: '개인 최고 ' + comma(prev) + '점까지 ' + comma(Math.max(0, -diff)) + '점 남았어요' };
  }

  function escHtml(s) {
    return String(s === undefined || s === null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* accrued=true면 save.misses에 이번 판이 이미 합산된 상태(endRun), false면 중간 리포트라 이번 판을 더한다 */
  function missList(accrued) {
    var order = Object.keys(MISS);
    return Object.keys(S.stat.misses).map(function (code) {
      var m = MISS[code] || { label: code, note: '' };
      var count = S.stat.misses[code];
      return {
        code: code, label: m.label,
        /* [B3] 공통 렌더러가 note를 이스케이프하므로 <b> 태그가 글자 그대로 보였다 — 태그만 벗겨 전달 */
        note: String(m.note || '').replace(/<[^>]+>/g, ''),
        count: count,
        total: Math.max(count, (save.misses[code] || 0) + (accrued ? 0 : count)),
        line: m.line
      };
    }).sort(function (a, b) {
      return (b.count - a.count) || (b.total - a.total) || (order.indexOf(a.code) - order.indexOf(b.code));
    });
  }

  function renderReport(mode, acc, grade, isNew, info) {
    info = info || {};
    var misses = missList(!!info.accrued);
    var top = misses[0];
    var delta = recordDelta(mode, isNew, info);
    var clearedLabel;
    if (mode === 'campaign') {
      clearedLabel = S.finishedAll
        ? '⑤ 최종 보스까지 · ' + String(S.stage && S.stage.recap || '').replace(/<[^>]+>/g, '')   /* [A5] 최종 구간은 클리어 화면을 거치지 않으므로 recap을 리포트에 남긴다 */
        : (S.stage ? S.stage.badge + ' ' + S.stage.name + (info.interim ? ' 클리어' : ' 도전') : '1단계');
    } else if (mode === 'timeattack') {
      clearedLabel = '60초 · 완성 ' + (S.completed || 0) + '개 · 함정 통과 ' + (S.passedTraps || 0) + '개';
    } else if (mode === 'endless') {
      clearedLabel = '웨이브 ' + S.wave + ' · 완성 ' + (S.completed || 0) + '개';
    } else {
      clearedLabel = S.finishedAll ? '함정 5라운드 완주' : '함정 ' + (S.roundIdx + 1) + '라운드에서 종료';
    }
    var d = {
      title: mode === 'campaign'
        ? (info.interim ? '중간 리포트' : (S.finishedAll ? '수업 마무리 리포트' : '스테이지 도전 리포트'))
        : (mode === 'timeattack' ? '타임어택 리포트' : (mode === 'endless' ? '무한 슬라이스 리포트' : '함정 챌린지 리포트')),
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
        { label: '최종 점수', value: comma(S.score) + '<em>점</em>' },
        { label: delta.label, value: delta.value },
        { label: '최대 콤보', value: String(S.maxCombo) },
        { label: '정답 베기', value: S.stat.good + '<em>번</em>' },
        { label: '완성 · 함정 통과', value: (S.completed || 0) + '<em>개 · ' + (S.passedTraps || 0) + '개</em>' },
        { label: '틀린 베기', value: Math.max(0, S.stat.attempts - S.stat.good) + '<em>번</em>' }
      ],
      misses: misses,
      teacherLine: top ? top.line
        : (S.stat.total > 0
          ? '오늘은 오개념 오답이 없었어요. <b>소수·1 수정 통과</b>를 칭찬하고, 다음엔 콤보 유지에 도전해 보게 해 주세요.'
          : '오늘은 <b>소수로만 나누기</b>를 한 번 더 확인해 주세요.')
    };
    if (global.ArcadeReport && global.ArcadeReport.mount) global.ArcadeReport.mount(el.reportMount, d);
    el.ribbon.classList.toggle('on', !!isNew);
    el.ribbon.textContent = isNew && info.prevBest > 0
      ? '★ 신기록! 이전 최고보다 +' + comma(S.score - info.prevBest) + '점'
      : '★ 신기록!';
    var headEl = el.reportMount.querySelector('.rep-head');
    if (headEl) headEl.appendChild(el.ribbon);
    decorateReport(mode, acc, grade, misses, d.stages);
    el.reportCert.innerHTML = certHtml(mode, grade, acc, isNew, info, delta);
    renderBestChips(mode);
    /* [A5] 중간 리포트에서는 진행이 끊기지 않게 다음 스테이지/클리어 복귀를 주 동선으로 둔다.
       예전에는 다시 플레이가 방금 깬 스테이지를 처음부터 열어 누적 점수·진행이 사라졌다. */
    S._interimReport = !!info.interim;
    el.reportAgain.textContent = info.interim ? '다음 스테이지 →' : '다시 플레이';
    el.reportStage.textContent = info.interim ? '클리어로 돌아가기' : '타이틀로';
    if (el.teacher) el.teacher.style.display = '';
  }

  /* [B3] 모드별 최고 기록 칩 — 한 줄 텍스트 대신 현재 모드를 강조해 한눈에 비교 */
  function renderBestChips(mode) {
    if (!el.reportBest) return;
    var rows = [
      ['campaign', '스테이지', save.best],
      ['timeattack', '타임어택', save.timeattack],
      ['endless', '무한', save.endless],
      ['challenge', '챌린지', save.challenge]
    ];
    el.reportBest.innerHTML = '<span class="best-chips-label">이 기기 최고 기록</span>' + rows.map(function (r) {
      var rec = r[2] || {};
      var cls = 'best-chip' + (r[0] === mode ? ' on' : '') + (rec.score ? '' : ' empty');
      var body = rec.score
        ? '<b>' + comma(rec.score) + '점</b>' + (rec.grade ? '<em>' + escHtml(rec.grade) + '</em>' : '')
        : '<b>아직 없음</b>';
      return '<span class="' + cls + '"><span>' + r[1] + '</span>' + body + '</span>';
    }).join('');
  }

  /* [B3] 공통 렌더러 결과 위에 unit1 전용 안내를 얹는다 (공통 report.js는 건드리지 않음) */
  function decorateReport(mode, acc, grade, misses, stageRows) {
    var mount = el.reportMount;
    if (!mount) return;
    var guide = gradeGuide(mode, acc, S.score, grade);

    var badge = mount.querySelector('.grade-badge');
    if (badge) {
      badge.setAttribute('aria-label', '등급 ' + grade);
      badge.setAttribute('title', guide.basis + (guide.next ? ' · ' + guide.next : ''));
    }
    var head = mount.querySelector('.rep-head');
    if (head && !head.querySelector('.grade-guide')) {
      var g = document.createElement('p');
      g.className = 'grade-guide';
      g.innerHTML = '<b>' + escHtml(guide.basis) + '</b>' +
        (guide.next ? '<span>' + escHtml(guide.next) + '</span>' : '');
      head.appendChild(g);
      var ladder = document.createElement('div');
      ladder.className = 'grade-ladder';
      ladder.setAttribute('aria-label', '등급 기준');
      ladder.innerHTML = guide.ladder.map(function (st) {
        return '<span class="gl-chip' + (st.on ? ' on' : '') + '" data-grade="' + st.g + '">' +
          '<b>' + st.g + '</b><span>' + escHtml(st.cond) + '</span></span>';
      }).join('');
      head.appendChild(ladder);
    }

    /* 최종 점수·기록 대비 카드를 맨 앞으로 — 점수가 extra 뒤쪽에 묻히지 않게 */
    var grid = mount.querySelector('.rep-grid');
    if (grid) {
      var cards = Array.prototype.slice.call(grid.querySelectorAll('.rep-stat'));
      var scoreCard = null, deltaCard = null;
      cards.forEach(function (c) {
        var lab = c.querySelector('span');
        var t = lab ? lab.textContent : '';
        if (t === '최종 점수') scoreCard = c;
        else if (t === '이전 최고보다' || t === '최고 기록까지' || t === '최고 기록' || t === '기록') deltaCard = c;
      });
      if (scoreCard) { scoreCard.classList.add('is-score'); grid.insertBefore(scoreCard, grid.firstChild); }
      if (deltaCard) {
        deltaCard.classList.add('is-delta');
        if (scoreCard && scoreCard.nextSibling) grid.insertBefore(deltaCard, scoreCard.nextSibling);
        else grid.appendChild(deltaCard);
      }
    }

    var secs = mount.querySelectorAll('.rep-sec');

    /* 스테이지 바: % 병기 + 가장 약한 구간 한 줄 코멘트 */
    if (secs[0] && stageRows.length) {
      var bars = secs[0].querySelectorAll('.rep-bar');
      var weakIdx = -1, weakRate = 2;
      stageRows.forEach(function (r, i) {
        var rate = r.total > 0 ? r.firstTry / r.total : 0;
        if (rate < weakRate) { weakRate = rate; weakIdx = i; }
        var bar = bars[i];
        if (!bar) return;
        var v = bar.querySelector('.v');
        if (v) v.textContent = r.firstTry + '/' + r.total + ' · ' + Math.round(rate * 100) + '%';
        bar.setAttribute('aria-label', (r.badge + ' ' + r.name).trim() +
          ' 첫 베기 정답 ' + r.firstTry + '/' + r.total + ' (' + Math.round(rate * 100) + '%)');
      });
      if (stageRows.length >= 2 && weakIdx >= 0) {
        if (bars[weakIdx]) bars[weakIdx].classList.add('is-weak');
        var wr = stageRows[weakIdx];
        var note = document.createElement('p');
        note.className = 'rep-weak-note';
        note.innerHTML = weakRate >= 1
          ? '전 구간 첫 베기 정답 — 약한 구간이 없어요.'
          : '가장 약한 구간은 <b>' + escHtml((wr.badge + ' ' + wr.name).trim()) + ' (' + Math.round(weakRate * 100) + '%)</b> — 다음 판엔 이 구간 개념부터 다시 보세요.';
        secs[0].appendChild(note);
      }
    }

    /* 오개념 요약: 순위·비중 막대·누적 횟수·나머지 종류까지 */
    if (secs[1]) {
      var totalMiss = misses.reduce(function (a, m) { return a + m.count; }, 0);
      var h3 = secs[1].querySelector('h3');
      if (h3) {
        h3.textContent = misses.length
          ? '자주 틀린 오개념 · 상위 ' + Math.min(3, misses.length) + '개 (총 ' + misses.length + '종 · ' + totalMiss + '회)'
          : '자주 틀린 오개념';
      }
      if (!misses.length) {
        secs[1].classList.add('is-clean');
        var none = secs[1].querySelector('.rep-none');
        if (none) {
          none.textContent = S.stat.total > 0
            ? '이번 판 오개념 오답이 없어요. 소수·1 수정을 잘 통과시켰어요 — 다음엔 콤보 유지에 도전해 보세요.'
            : '아직 베어 본 수정이 없어요. 한 판을 마치면 여기에 오개념이 쌓입니다.';
        }
      } else {
        var topCount = misses[0].count || 1;
        var cards2 = secs[1].querySelectorAll('.miss-card');
        Array.prototype.forEach.call(cards2, function (card, i) {
          var m = misses[i];
          if (!m) return;
          if (i === 0) card.classList.add('is-top');
          var cnt = card.querySelector('.cnt');
          if (cnt) cnt.textContent = (i + 1) + '위 · ' + m.count + '회';
          var share = totalMiss > 0 ? Math.round(m.count / totalMiss * 100) : 0;
          var meta = document.createElement('div');
          meta.className = 'miss-meta';
          meta.innerHTML =
            '<span class="miss-share" aria-hidden="true"><i style="width:' + Math.round(m.count / topCount * 100) + '%"></i></span>' +
            '<span>전체 오답의 ' + share + '%' +
            (m.total > m.count ? ' · 누적 ' + m.total + '회' : '') + '</span>';
          card.appendChild(meta);
        });
        var rest = misses.slice(3);
        if (rest.length) {
          var restCount = rest.reduce(function (a, m) { return a + m.count; }, 0);
          var restEl = document.createElement('p');
          restEl.className = 'miss-rest';
          restEl.innerHTML = '그 밖에 <b>' + rest.length + '종 ' + restCount + '회</b> — ' +
            rest.map(function (m) { return escHtml(m.label) + ' ' + m.count + '회'; }).join(' · ') +
            '<span>1위부터 하나씩 잡으면 나머지도 줄어요.</span>';
          secs[1].appendChild(restEl);
        }
      }
    }
  }

  function certHtml(mode, grade, acc, isNew, info, delta) {
    var best = bestOf(mode);
    var tag = MODES[mode].tag;
    var guide = gradeGuide(mode, acc, S.score, grade);
    delta = delta || recordDelta(mode, isNew, info || {});
    return '' +
      '<div class="cert"' + (isNew ? ' data-new="1"' : '') + '>' + (isNew ? '<span class="cert-new">NEW</span>' : '') +
      '<div class="cert-top"><span>Pickle Arcade · Unit 01</span><span>' + tag + '</span></div>' +
      '<div class="cert-grade" data-grade="' + grade + '" aria-label="등급 ' + grade + '">' + grade + '</div>' +
      '<div class="cert-score">' + comma(S.score) + '<span>점</span></div>' +
      '<p class="cert-grade-note">' + escHtml(guide.basis) +
      (guide.next ? ' · ' + escHtml(guide.next) : '') + '</p>' +
      '<div class="cert-rows">' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '%</b></div>' +
      '<div><span>최대 콤보</span><b>' + S.maxCombo + '</b></div>' +
      '<div><span>완성 수정</span><b>' + (S.completed || 0) + '</b></div>' +
      '<div><span>최고 점수</span><b>' + comma(best.score || 0) + '</b></div>' +
      '</div>' +
      '<div class="cert-best">' + escHtml(delta.short) +
      (best.grade ? ' · 최고 등급 ' + escHtml(best.grade) : '') + '</div>' +
      '<div class="cert-foot">소인수분해 · 소수 칼날 슬라이스 · ' + new Date().toLocaleDateString('ko-KR') + '</div>' +
      '</div>';
  }

  /* ---------------------------------------------------------------- input */
  function bindInput() {
    el.cv.addEventListener('pointerdown', function (e) {
      if (!S || S.done || paused || helpOpen || wrongState) return;
      /* [C3] 두 번째 손가락·우클릭·펜 배럴 버튼은 진행 중인 스와이프를 빼앗지 않는다
         (다른 손으로 칼날 버튼을 누르는 동안 궤적이 끊기던 문제) */
      if (stroke || e.isPrimary === false || e.button) return;
      e.preventDefault();
      SFX.unlock();
      var r = el.cv.getBoundingClientRect();
      cvRect = r; cvRectAt = Date.now();
      var x = (e.clientX - r.left) * (W / Math.max(1, r.width));
      var y = (e.clientY - r.top) * (H / Math.max(1, r.height));
      strokeBegin(x, y, e.pointerId);
      S.kbMode = false;
      try { el.cv.setPointerCapture(e.pointerId); } catch (err) {}
      el.cv.classList.add('grabbing');
      SFX.play('slash', { p: S.prime, v: 0.35, x: panX(x) });   /* [D2] 누르는 순간은 작게, 속도는 스와이프가 만든다 */
    }, { passive: false });

    el.cv.addEventListener('pointermove', function (e) {
      if (!stroke || e.pointerId !== stroke.id || !S || paused || wrongState) return;
      e.preventDefault();
      /* [C3] 캐시한 위치가 오래됐으면 다시 잰다 — 스크롤·주소창 접힘으로 캔버스가
         움직인 뒤에도 손가락과 궤적이 어긋나지 않게 */
      if (!cvRect || Date.now() - cvRectAt > 200) {
        cvRect = el.cv.getBoundingClientRect(); cvRectAt = Date.now();
      }
      var r = cvRect;
      var x = (e.clientX - r.left) * (W / Math.max(1, r.width));
      var y = (e.clientY - r.top) * (H / Math.max(1, r.height));
      var evts = [];
      if (e.getCoalescedEvents) {
        try { evts = e.getCoalescedEvents() || []; } catch (err) { evts = []; }
      }
      if (evts.length > 1) {
        /* [C3] 합쳐진 중간 지점을 최대 16개까지 모두 잇는다 — 빠른 곡선 스와이프가
           직선으로 잘려 옆 수정(함정)을 긁거나 목표를 비껴가지 않게.
           마지막 합쳐진 지점이 현재 지점과 같으면 중복 구간을 만들지 않는다 */
        for (var i = Math.max(0, evts.length - 16); i < evts.length; i++) {
          var ex = (evts[i].clientX - r.left) * (W / Math.max(1, r.width));
          var ey = (evts[i].clientY - r.top) * (H / Math.max(1, r.height));
          strokeMove(ex, ey);
          pushTrail(ex, ey);
          if (!stroke) return;   /* 오답 카드가 열리며 끊긴 경우 */
        }
        var lastEv = evts[evts.length - 1];
        if (lastEv.clientX === e.clientX && lastEv.clientY === e.clientY) return;
      }
      strokeMove(x, y);
      pushTrail(x, y);
    }, { passive: false });

    function endPtr(e, cancelled) {
      if (!stroke) return;
      if (e && e.pointerId !== undefined && e.pointerId !== stroke.id) return;
      /* [C3] 일시정지·도움말·오답 카드가 열린 채 손을 떼면 베지 않는다 */
      if (paused || helpOpen || wrongState) cancelled = true;
      if (!cancelled && e && isFinite(e.clientX + e.clientY)) {
        /* [C3] 뗀 지점까지의 마지막 구간도 판정한다 — 빠른 플릭은 마지막
           pointermove와 뗀 지점 사이가 길어, 그 구간에 있던 수정을 놓쳤다 */
        var r = el.cv.getBoundingClientRect();
        cvRect = r; cvRectAt = Date.now();
        var x = (e.clientX - r.left) * (W / Math.max(1, r.width));
        var y = (e.clientY - r.top) * (H / Math.max(1, r.height));
        if (Math.hypot(x - stroke.lx, y - stroke.ly) > 2) {
          strokeMove(x, y);
          pushTrail(x, y);
        } else {
          stroke.lx = x; stroke.ly = y;
          stroke.maxDisp = Math.max(stroke.maxDisp || 0,
            Math.hypot(x - stroke.sx, y - stroke.sy));
        }
      }
      strokeEnd(!!cancelled);
      el.cv.classList.remove('grabbing');
    }
    el.cv.addEventListener('pointerup', function (e) { endPtr(e, false); });
    /* [C3] 시스템 취소(알림·제스처)는 톡 베기로 치지 않는다 */
    el.cv.addEventListener('pointercancel', function (e) { endPtr(e, true); });
    el.cv.addEventListener('lostpointercapture', function () { if (stroke) endPtr({}, true); });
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
      if (e.isComposing || e.keyCode === 229) return;   /* [C3] 한글 입력 조합 중 Enter는 베기가 아니다 */
      if (wrongState) {
        if (e.key === 'Tab') { trapTab(e, el.wrong); return; }
        if (e.key === 'm' || e.key === 'M') { toggleSound(); return; }
        e.preventDefault();   /* 카드·카운트다운 중에는 베기/칼날/일시정지 키를 모두 막는다 */
        if (wrongState === 'card' && e.key === 'Enter') confirmWrongCard();
        return;
      }
      if (el.help.classList.contains('on')) {
        if (e.key === 'Tab') { trapTab(e, el.help); return; }
        if (e.key === 'Escape') { e.preventDefault(); closeHelp(); }
        else if (e.key === 'Enter' && document.activeElement !== el.helpClose) { e.preventDefault(); closeHelp(); }
        return;
      }
      var k = e.key;
      var code = e.code || '';
      if (paused) {
        if (k === 'Tab') { trapTab(e, el.pause); return; }
        if (k === 'm' || k === 'M' || code === 'KeyM') { toggleSound(); return; }
        /* [D] 포커스된 버튼(처음부터·나가기 등)은 Enter/Space 기본 동작으로 실행되게 둔다 */
        var onPauseBtn = document.activeElement && el.pause && el.pause.contains(document.activeElement);
        if (k === 'Escape' || code === 'KeyP' || ((k === 'Enter' || k === ' ') && !onPauseBtn)) { e.preventDefault(); setPaused(false); }
        return;
      }
      if (screen === 'play' && S && !S.done) {
        /* [C3] 물리 키 위치(code)로도 받는다 — 한글 자판·다른 배열에서도 1~5/Q/E/A/D가 동작 */
        var digit = /^[1-5]$/.test(k) ? +k - 1
          : (/^(Digit|Numpad)[1-5]$/.test(code) ? +code.slice(-1) - 1 : -1);
        if (digit >= 0) {
          e.preventDefault();
          if (!e.repeat) selectPrime([2, 3, 5, 7, 11][digit]);
          return;
        }
        if (code === 'KeyQ' || code === 'KeyE' || k === 'q' || k === 'Q' || k === 'e' || k === 'E') {
          e.preventDefault();
          if (!e.repeat) cycleBlade((code === 'KeyQ' || k === 'q' || k === 'Q') ? -1 : 1);
          return;
        }
        if (k === 'Home' || k === 'End') {
          e.preventDefault();
          if (!e.repeat) moveTargetEdge(k === 'End');
          return;
        }
        if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown' ||
            k === 'Tab' || code === 'KeyA' || code === 'KeyD') {
          e.preventDefault();
          moveTarget((k === 'ArrowLeft' || k === 'ArrowUp' || code === 'KeyA' ||
            (k === 'Tab' && e.shiftKey)) ? -1 : 1);
          return;
        }
        /* [B] Enter/Space를 누르고 있어도 연쇄 베기가 되지 않게 키 반복은 무시 */
        if (k === 'Enter' || k === ' ') { e.preventDefault(); if (!e.repeat) slashTarget(); return; }
        if (code === 'KeyP') { e.preventDefault(); setPaused(true); return; }
      }
      if (k === 'm' || k === 'M' || code === 'KeyM') toggleSound();
      if (k === 'Escape') {
        if (screen === 'play') setPaused(true);
        else if (screen === 'report' && S && S._interimReport) { show('clear'); focusEl(el.clearNext); }
        else if (screen === 'intro' || screen === 'clear' || screen === 'report') show('title');
      }
      if (k === 'Enter') {
        /* [C4] 버튼에 포커스가 있으면 기본 click(그 버튼의 동작)이 정답이다 —
           여기서 또 시작하면 이어하기/모드 버튼을 눌렀는데 스테이지 1이 먼저 열린다 */
        var ae = document.activeElement;
        if (ae && (ae.tagName === 'BUTTON' || ae.tagName === 'A')) return;
        if (screen === 'title') { SFX.unlock(); startCampaign(0, true); }
        else if (screen === 'intro') startFromIntro();
        else if (screen === 'clear') nextStage();
        else if (screen === 'report') el.reportAgain.click();   /* [A5] 다른 화면과 같은 Enter 동선 */
      }
    });

    /* [C3] 플레이 중 Space를 떼는 동작이 포커스된 칼날 버튼을 눌러 버리지 않게 */
    document.addEventListener('keyup', function (e) {
      if (screen === 'play' && S && !S.done && !paused && !wrongState && e.key === ' ') e.preventDefault();
    });

    /* [D] resize·visualViewport·ResizeObserver가 한 번에 울려도 프레임당 한 번만 재배치 */
    var resizeQueued = false;
    function onResize() {
      if (resizeQueued) return;
      resizeQueued = true;
      requestAnimationFrame(function () {
        resizeQueued = false;
        setAppHeight();
        if (screen === 'play') sizeCabinet();
        if (screen === 'title') resizeTitle();
      });
    }
    global.addEventListener('resize', onResize);
    global.addEventListener('orientationchange', function () { setTimeout(onResize, 220); });
    if (global.visualViewport) global.visualViewport.addEventListener('resize', onResize);
    if (global.ResizeObserver && el.cabinet) {
      new ResizeObserver(function () { if (screen === 'play') onResize(); }).observe(el.cabinet);
    }

    el.btnSound.addEventListener('click', toggleSound);
    el.btnSound2.addEventListener('click', toggleSound);
    el.btnHow.addEventListener('click', openHelp);
    if (el.introHow) el.introHow.addEventListener('click', openHelp);   /* [B4] 인트로에서 바로 도움말 */
    if (el.firstHelp) el.firstHelp.addEventListener('click', openHelp); /* [B4] 타이틀 첫 플레이 띠 */
    if (el.btnGuide) el.btnGuide.addEventListener('click', openHelp);
    if (el.pauseGuide) el.pauseGuide.addEventListener('click', openHelp);
    el.helpClose.addEventListener('click', closeHelp);
    el.help.addEventListener('click', function (e) { if (e.target === el.help) closeHelp(); });

    el.pauseResume.addEventListener('click', function () { setPaused(false); });
    el.pauseRestart.addEventListener('click', function () {
      setPaused(false);
      if (!S) return show('title');
      accrueNewMisses(); saveNow();   /* [C4] 다시 시작해도 지금까지의 오개념 기록은 남긴다(나가기와 동일) */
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
      sanitizeSave();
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
        renderReport('campaign', acc, gradeFor('campaign', acc, S.score, false), false,
          { prevBest: save.best.score || 0, accrued: true, interim: true });   /* [C4] stageClear에서 이미 합산됨 — 표시에서 다시 더하지 않는다 */
        show('report');
        focusEl(el.reportAgain);
      }
    });
    el.clearHome.addEventListener('click', function () { show('title'); });
    el.reportAgain.addEventListener('click', function () {
      if (!S) return show('title');
      /* [A5] 중간 리포트에서는 누적 점수·통계를 이어서 다음 스테이지 인트로로 */
      if (S._interimReport && S.mode === 'campaign' && !S.done && !S.finishedAll) {
        startCampaign(S.stageIdx + 1, false);
      } else if (S.mode === 'campaign') startCampaign(S.finishedAll ? 0 : S.stageIdx, true);
      else startMode(S.mode);
    });
    el.reportStage.addEventListener('click', function () {
      if (S && S._interimReport) { show('clear'); focusEl(el.clearNext); }
      else show('title');
    });
    el.reportHome.addEventListener('click', function () { global.location.href = '../'; });
    if (el.teacher) el.teacher.addEventListener('click', function () {
      document.body.classList.toggle('teacher');
      el.teacher.textContent = document.body.classList.contains('teacher') ? '교사용 끄기' : '교사용 크게 보기';
    });
  }

  function pushTrail(x, y) {
    if (!S || !isFinite(x + y)) return;
    var lastPt = S.trail[S.trail.length - 1];
    var v = 0;
    if (lastPt) {
      var dx = x - lastPt.x, dy = y - lastPt.y;
      var d2 = dx * dx + dy * dy;
      /* [C] 제자리 떨림·과밀 점 제거 — 점 수가 줄어 궤적 그리기가 가벼워진다 */
      if (d2 < 9) return;
      v = clamp(Math.sqrt(d2) / 30, 0, 1);   /* 구간 속도 0~1 — 심 굵기에 쓴다 */
    }
    S.trail.push({ x: x, y: y, age: 0, p: S.prime, v: v });
    if (S.trail.length > 26) S.trail.shift();
  }

  function syncSoundBtns() {
    var on = SFX.enabled();
    [el.btnSound, el.btnSound2].forEach(function (b) {
      if (!b) return;
      b.textContent = on ? '🔊' : '🔇';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', on ? '소리 끄기' : '소리 켜기');
    });
  }
  function toggleSound() {
    var on = SFX.toggle();
    syncSoundBtns();
    if (on) toast('소리 켜짐');
  }

  function startFromIntro() {
    /* [C4] 인트로 화면에서만 — Enter 키다운 핸들러와 포커스된 출격 버튼의
       기본 click이 겹치면 큐가 리셋돼 같은 수정이 중복 등장하던 문제 */
    if (screen !== 'intro' || !S || !S.stage) return;
    stroke = null;
    SFX.unlock(); SFX.play('start');
    S.queue = S.stage.list.slice();
    show('play');
    sizeCabinet();
    syncBlades(); syncHUD(); setPrompt();
    /* [C2] 출격 배너 — 인트로에서 플레이로 넘어온 맥락을 한 번 더 찍어준다 (조작 차단 없음) */
    pop(S.stage.badge + ' ' + S.stage.name,
      '수정 ' + countComposites(S.queue) + '개 · 구간 끝에서 ' + S.stage.boss.name,
      '#ffe9b8', 1.5, 2);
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
    /* [C4] 보스 격파·챌린지 실패 연출(pending) 중 나가면 pending이 영영 실행되지 않아
       클리어 진행도가 저장되지 않았다 — 나가기 전에 확정부터 실행한다 */
    if (S.pending && S.pending.fn) { var fn = S.pending.fn; S.pending = null; fn(); }
    if (S.mode === 'campaign') {
      accrueNewMisses(); saveNow();
      show('title');
    } else {
      if (!S.done) endRun(S.mode); else show('title');
    }
  }

  function refreshTitleBest() {
    var parts = [];
    if (save.best.score > 0) parts.push('스테이지 ' + comma(save.best.score) + '점' + (save.best.grade ? ' (' + save.best.grade + ')' : ''));
    if (save.timeattack.score > 0) parts.push('타임어택 ' + comma(save.timeattack.score) + '점' + (save.timeattack.grade ? ' (' + save.timeattack.grade + ')' : ''));
    if (save.endless.score > 0) parts.push('무한 ' + comma(save.endless.score) + '점' + (save.endless.grade ? ' (' + save.endless.grade + ')' : ''));
    if (save.challenge && save.challenge.score > 0) parts.push('챌린지 ' + comma(save.challenge.score) + '점' + (save.challenge.grade ? ' (' + save.challenge.grade + ')' : ''));
    el.titleBest.innerHTML = parts.length ? '최고 기록 — ' + parts.join(' · ') : '아직 기록이 없어요 · 첫 판을 열어 보세요';
    if (el.titleFirst) el.titleFirst.hidden = !isFirstPlay();   /* [B4] 기록이 생기면 첫 플레이 띠는 접는다 */
    /* [A5] 기록만 있고 진행 스테이지가 없으면 시작하기와 같은 곳이라 숨기고,
       완주 뒤에는 ⑤ 재도전임을 라벨로 밝힌다(예전 '이어하기'는 ⑤로 갔다) */
    el.cont.style.display = (save.stage > 0 || save.cleared) ? '' : 'none';
    el.cont.textContent = save.cleared ? '⑤ 최종 결전 다시' : '이어하기 · ' + (save.stage + 1) + '단계';
    /* [C2] 타이틀 로드맵 — 완료 ✓ / 지금 도전 / 잠김을 보스 이름과 함께 표시 */
    if (el.titleRoad) {
      var cur = save.cleared ? D.STAGES.length : clamp(save.stage || 0, 0, D.STAGES.length - 1);
      var shortNames = ['소수·합성수', '2·3 분해', '5·7·11 확장', '거듭제곱', 'GCD·LCM'];
      el.titleRoad.innerHTML = D.STAGES.map(function (st, i) {
        var cls = (save.cleared || i < cur) ? 'done' : (i === cur ? 'now' : '');
        var bossShort = st.boss.name.replace('최종 보스 · ', '').replace('보스 · ', '');
        return '<div class="road ' + cls + '"><b>' + st.badge + '</b><span>' + (shortNames[i] || st.name) + '</span><em>' + bossShort + '</em></div>';
      }).join('');
      el.titleRoad.setAttribute('aria-label', save.cleared
        ? '스테이지 진행도: 전 스테이지 클리어'
        : '스테이지 진행도: ' + (cur + 1) + '단계 ' + D.STAGES[cur].name + ' 도전 중');
    }
    if (el.start) el.start.innerHTML = (save.cleared ? '처음부터 다시 도전' : '시작하기') + ' <span class="k">Enter</span>';
  }

  /* ------------------------------------------------------------------ loop */
  var last = 0;
  var hudT = 0;
  var frameErr = 0, slowFrames = 0, fastFrames = 0, overlayDrawAt = 0;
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
        /* [D] 오버레이(일시정지·도움말·오답) 뒤에서는 장면이 멈춰 있으므로
           블러 배경 위 전체 캔버스를 매 프레임 다시 그리지 않는다(약 10fps) */
        if (paused || helpOpen || wrongState) {
          if (t - overlayDrawAt >= 100) { overlayDrawAt = t; drawPlay(t / 1000); }
        } else { overlayDrawAt = 0; drawPlay(t / 1000); }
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
      /* [D] 그리다 예외가 나면 변환·투명도가 어긋난 채 남을 수 있어 다음 프레임 전에 되돌린다.
         다음 프레임 예약은 함수 맨 앞에서 이미 했으므로 루프는 계속 돈다. */
      try { if (ctx) { ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.globalAlpha = 1; ctx.shadowBlur = 0; } } catch (e2) {}
      try { if (TX) { TX.setTransform(TDPR, 0, 0, TDPR, 0, 0); TX.globalAlpha = 1; TX.shadowBlur = 0; } } catch (e3) {}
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
    syncSoundBtns();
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
      stroke.moved = 40; stroke.maxDisp = 40;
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
