/* ==========================================================================
   arcade/unit7-solid/js/engine.js — 「입체 공방 러시」 (컨베이어 벨트 액션 아케이드)
   --------------------------------------------------------------------------
   · 공방 컨베이어 벨트로 주문 카드가 올라오고, 주문마다 작업 시간 게이지가 흐른다.
   · 세 가지 손맛 조작: ① 평면도형을 문질러 돌려 회전체를 깎는다(스핀)
                        ② 완성된 입체를 쓸어 베어 단면을 낸다(슬라이스)
                        ③ 원뿔 컵으로 물을 붓거나 전개도를 접어 납품한다
   · 정확·신속하게 처리하면 콤보 배수 · 피버 ×2 · 도장 쿵(출고) 연출이 터진다.
   · 6스테이지 30주문 · 60초 러시(?mode=ta) · 무한 벨트(?mode=endless) · 함정 러시
   localStorage 키(arcade.7.solid-slice.save / .sound)는 예전 그대로 호환.
   ========================================================================== */
(function (global) {
  'use strict';

  var D = global.UNIT6_DATA;
  var R = global.U7R;
  var GAME = D.GAME, SHAPES = D.SHAPES, PLANES = D.PLANES, SOLID_NAME = D.SOLID_NAME, MISS = D.MISS;
  /* 현재 난이도의 스테이지 목록 — setLevel()이 통째로 갈아 끼운다(1단계는 쉬운 주문 사본) */
  var STAGES = D.STAGES;
  var A = global.Unit6Audio;

  var SAVE_KEY = 'arcade.' + GAME.unit + '.' + GAME.id + '.save';
  var SOUND_KEY = 'arcade.' + GAME.unit + '.' + GAME.id + '.sound';
  var LEGACY_KEY = 'arcade.6.solid-slice.save';
  /* 세이브 v2 — 1단계(쉬움)·2단계(도전)의 진행(stageLv: 다음 스테이지 1~7, 7=완주)·
     완주(clearedLv)·수업 최고(bestLv)를 단계별로 나눠 저장한다. 1단계에서 깬 스테이지가
     2단계 '이어하기'로 넘어오거나 한 단계의 기록이 다른 단계를 가리지 않게.
     타임어택·무한 기록(best.ta·best.endless)과 오개념 누적은 두 단계가 함께 쓴다.
     v1(평면 stage·best)은 골라 둔 단계 자리로 옮겨 온다.
     허브(arcade/g1)가 읽는 평면 stage·best 는 두 단계를 합친 요약이다. */
  var SAVE_VERSION = 2;
  var STAGE_MAX = 6;
  var SAVE_DEF = {
    version: 2, stage: 1, cleared: false,
    /* R9: taPlayed·endlessPlayed — 0점으로 끝난 판도 '한 판 했다'는 사실은 남긴다(타이틀·리포트 '아직 기록 없음' 오표시 방지) */
    best: { score: 0, grade: '-', accuracy: 0, ta: 0, endless: 0, taPlayed: false, endlessPlayed: false },
    misses: {}, updatedAt: '',
    level: 1, levelPicked: false,   /* 기본 난이도는 1단계(쉬움) — 직접 고른 값만 levelPicked로 기억 */
    stageLv: { '1': 1, '2': 1 }, clearedLv: { '1': false, '2': false },
    bestLv: { '1': { score: 0, grade: '-', accuracy: 0 }, '2': { score: 0, grade: '-', accuracy: 0 } },
    /* R8: 이어하기로 나눠 완주해도 '걸린 시간'이 누적되게 — 그 단계에서 지금까지 깬 스테이지들의 누적 ms */
    elapsedLv: { '1': 0, '2': 0 }
  };

  /* ------------------------------------------------------- 난이도 1단계 / 2단계
     기본은 1단계(쉬움). 타이틀 칩으로 2단계를 직접 고른 기기만 2단계로 열린다
     (중1 1·4·5단원과 같은 규칙). 1단계는 data.js의 쉬운 주문에 작업 시간 1.5배,
     붓기 허용 폭 ±16%(2단계 ±10%), 오답 시 작업 시간 감소 14%(2단계 28%)로 진행한다.
     돌리기 판정은 단계와 무관하게 한 바퀴(98%)를 채워야 한다. */
  var level = 1;
  function stagesForLevel(lv) { return D.stagesFor ? D.stagesFor(lv) : D.STAGES; }
  function levelInfo() {
    return D.levelInfo ? D.levelInfo(level)
      : (level === 1 ? { name: '1단계', tag: '쉬움', note: '' } : { name: '2단계', tag: '도전', note: '' });
  }
  function timeK() { return level === 1 ? 1.5 : 1; }
  function spinK() { return 1; } /* 난이도와 무관하게 거의 한 바퀴를 돌려야 완성 */
  function totalRounds() { var n = 0; STAGES.forEach(function (s) { n += s.rounds.length; }); return n; }
  function diffNoteText() { return levelInfo().note; }
  /* 도움말 한 줄에는 지금 단계와 반대 단계를 같이 적어 차이를 바로 보이게 한다 */
  function helpLevelText() {
    var cur = levelInfo();
    var note = level === 1 ? '개념 확인 주문·작업 1.5배·붓기 허용 ±16%·오답 시 작업 −14%' : '기존 주문·원래 작업 시간·붓기 허용 ±10%·오답 시 작업 −28%';
    var other = level === 1 ? '2단계: 기존 주문·원래 속도' : '1단계: 개념 확인·작업 1.5배';
    return cur.name + '(' + cur.tag + ') — ' + note + ' / ' + other + ' · 1·2단계 진행·수업 기록은 따로 쌓입니다';
  }

  /* ---------------------------------------------------------------- util */
  function $(id) { return document.getElementById(id); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  var clamp = R.clamp, lerp = R.lerp, easeOut = R.easeOut, easeInOut = R.easeInOut, easeOutBack = R.easeOutBack;
  var rnd = R.rnd, esc = R.esc;
  function now() { return performance.now(); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  /* R10: 기록·점수 숫자 표기 통일 — 리포트 인증서(toLocaleString)와 같은 천 단위 쉼표 */
  function fmtN(n) { var v = Math.round(+n); return (isFinite(v) ? v : 0).toLocaleString(); }
  /* 그라데이션 객체 캐시 — 좌표·색이 같은 그라데이션을 매 프레임 새로 만들지 않는다
     (다른 단원과 같은 프레임 비용 다이어트). 좌표는 호출쪽에서 정수로 양자화해 키를 만든다. */
  var _gcache = (typeof WeakMap !== 'undefined') ? new WeakMap() : null;
  function gradCache(ctx, key, make) {
    if (!_gcache) return make();
    var m = _gcache.get(ctx);
    if (!m) { m = new Map(); _gcache.set(ctx, m); }
    var g = m.get(key);
    if (!g) { if (m.size > 700) m.clear(); g = make(); m.set(key, g); }
    return g;
  }

  /* -------------------------------------------------------------- 상수 */
  /* 60초 러시 시작 유예 — 화면 전환·첫 주문을 읽는 동안 벽시계가 깎이지 않게(형제 단원과 같은 값).
     모션 줄이기 설정이면 0.95초만 준다. taEnd에 유예를 더해 두었으므로 일시정지 중에는 유예와 시계가 함께 멈춘다. */
  var TA_GRACE = (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 0.95 : 1.55;
  var BASE_PTS = { spin: 100, slice: 110, pour: 120, net: 130 };
  var BELT_Y0 = 0.735, BELT_Y1 = 1.012;
  var MODE_COL = { spin: '#2f9fe0', slice: '#e0961a', pour: '#2f7fd8', net: '#0b9d7a' };
  var MODE_TAG = { spin: '돌리기', slice: '단면', pour: '붓기', net: '전개도' };
  var MODE_ICON = { spin: '🌀', slice: '✂️', pour: '💧', net: '📐' };

  /* ----------------------------------------------------------- 게임 상태 */
  var ST = {
    screen: 'title', mode: 'lesson', stageIdx: 0,
    rounds: [], roundIdx: 0, round: null, queue: [], gen: {},
    phase: 'idle', paused: false, pauseT0: 0, pauseMs: 0, priorMs: 0, skipMs: 0, ending: false,
    g: 0, gMax: 0, tl: 0, tlMax: 0, taDone: false, taEnd: 0, taPauseAt: 0, lastSec: 99, lastAdvAt: 0,
    sel: 0, tries: 0,
    score: 0, combo: 0, bestCombo: 0, lives: 3,
    fever: false, shipped: 0,
    pieces: {}, coeff: 0, areaOpts: null,
    timer: null,
    stats: { orders: 0, shipped: 0, firstTry: 0, attempts: 0, correct: 0, misses: {}, perStage: [], startedAt: 0, endedAt: 0 },
    save: null, lastReport: 'lesson', lastQuickKey: '',
    bestDone: false, bestNew: false
  };

  /* ---------------------------------------------------------------- 장면 */
  var sc = {
    W: 0, H: 0, dpr: 1, ctx: null, ready: false,
    kind: 'cylinder', mesh: null, baseY: 0, ctr: { x: 0, y: 0 }, rpx: 100,
    bg: null, bgW: 0, bgH: 0, motes: [],
    cands: [], drag: null, trail: [], hintDone: false,
    split: null, splitAt: 0, splitK: 0, flashAt: 0,
    parts: [], ripples: [],
    level: 0, levelShown: 0, pourTarget: 0, pouring: false, pourIv: 0,
    cupTilt: 0, cupTiltT: 0, slosh: 0, spilled: false,
    pieces: {}, folded: false, foldAt: 0, foldK: 0, netScale: 1, netPieces: [], netBox: null, netCenter: { x: 0, y: 0 },
    shake: 0, lw: 1,
    spinA: 0, spinNeed: 1, spinVel: 0, auto: null,
    arriveAt: 0, shipAt: 0, rejectAt: 0, stamp: null, floats: [],
    beltSlide: 0, beltTick: 0
  };

  function inkK() { return sc.lw || 1; }

  /* ================================================================== 저장 */
  function plainObj(v) { return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; }
  /* 자기 열쇠만 — hasOwnProperty·toString·valueOf 같은 프로토타입 이름을 저장값의 열쇠로 읽지 않는다 */
  function own(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }
  /* 손상 저장값 방어 — 점수·시간은 0~999만(점), 등급은 S/A/B/C만 남긴다 */
  var SCORE_CAP = 9999999, ELAPSED_CAP = 21600000;   /* 6시간 */
  function cleanInt(v, max) {
    var n = +v;
    return isFinite(n) ? Math.max(0, Math.min(max == null ? SCORE_CAP : max, Math.round(n))) : 0;
  }
  function cleanGrade(v) {
    var g = String(v == null ? '' : v).trim().toUpperCase();
    return /^[SABC]$/.test(g) ? g : '-';
  }
  function cleanBest(v) {
    var o = plainObj(v), out = { score: 0, grade: '-', accuracy: 0 };
    out.score = cleanInt(o.score);
    out.grade = cleanGrade(o.grade);
    if (o.accuracy !== undefined && isFinite(+o.accuracy)) out.accuracy = Math.max(0, Math.min(1, +o.accuracy));
    /* R10: 점수 0인데 등급만 남은 손상값(예: {score:-3, grade:'s'} → 0점 S등급)과
       등급 없이 정확도만 남은 값은 기록으로 치지 않는다 — 0점 S등급이 수업 최고로 보이거나
       accuracy:1이 다음 판의 신기록 판정(정확도 개선)을 영영 막았다 */
    if (out.score <= 0 || out.grade === '-') { out.score = 0; out.grade = '-'; out.accuracy = 0; }
    return out;
  }
  /* 누적 경과 시간 — 이번 세션 경과(일시정지 제외) + 이어하기 전까지 깬 스테이지들의 누적 */
  function runElapsed(at) {
    var t = (at == null) ? now() : at;
    /* R9: [이 스테이지 처음부터]로 버린 판의 시간(skipMs)은 빼고 잰다 — 점수·통계를 되돌리듯 걸린 시간도 되돌린다 */
    return Math.max(0, t - (ST.stats.startedAt || t) - (ST.pauseMs || 0) - (ST.skipMs || 0) + (ST.priorMs || 0));
  }
  function lvKey() { return level === 2 ? '2' : '1'; }
  function progStage() { return Math.max(1, Math.min(STAGE_MAX + 1, ST.save.stageLv[lvKey()] || 1)); }
  function progCleared() { return !!ST.save.clearedLv[lvKey()]; }
  function curBest() { return ST.save.bestLv[lvKey()]; }
  function syncSaveSummary() {
    var s1 = ST.save.stageLv['1'] || 1, s2 = ST.save.stageLv['2'] || 1;
    ST.save.stage = Math.max(s1, s2);
    ST.save.cleared = !!(ST.save.clearedLv['1'] || ST.save.clearedLv['2']);
    var a = ST.save.bestLv['1'], b = ST.save.bestLv['2'];
    var aOff = a.grade === '-' || !a.grade, bOff = b.grade === '-' || !b.grade;
    var pick = ((b.score || 0) > (a.score || 0) || (aOff && !bOff)) ? b : a;
    ST.save.best.score = pick.score || 0;
    ST.save.best.grade = pick.grade || '-';
    ST.save.best.accuracy = pick.accuracy || 0;
  }
  function loadSave() {
    try {
      if (!global.localStorage.getItem(SAVE_KEY)) {
        var old = global.localStorage.getItem(LEGACY_KEY);
        if (old) {
          global.localStorage.setItem(SAVE_KEY, old);
          global.localStorage.removeItem(LEGACY_KEY);
        }
      }
    } catch (e) { }
    var raw = global.ArcadeSave.read(SAVE_KEY, null);
    ST.save = global.ArcadeSave.read(SAVE_KEY, SAVE_DEF);
    if (!ST.save.best) ST.save.best = { score: 0, grade: '-', accuracy: 0, ta: 0, endless: 0, taPlayed: false, endlessPlayed: false };
    if (!ST.save.misses) ST.save.misses = {};
    /* level 키가 없던 예전 세이브는 1단계로 열리고 기존 진행(stage·best·misses)은 그대로 산다 */
    ST.save.level = ST.save.level === 2 ? 2 : 1;
    ST.save.levelPicked = !!ST.save.levelPicked;
    ST.save.stageLv = { '1': 1, '2': 1 }; ST.save.clearedLv = { '1': false, '2': false };
    ST.save.bestLv = { '1': { score: 0, grade: '-', accuracy: 0 }, '2': { score: 0, grade: '-', accuracy: 0 } };
    if (raw && plainObj(raw) && raw.stageLv && typeof raw.stageLv === 'object' && ('1' in raw.stageLv || '2' in raw.stageLv)) {
      /* v2 — 단계별 진행·기록 */
      ['1', '2'].forEach(function (k) {
        ST.save.stageLv[k] = Math.max(1, Math.min(STAGE_MAX + 1, parseInt(raw.stageLv[k], 10) || 1));
        /* 완주는 ⑥ 클리어와 함께만 생기고 그때 stageLv가 7이 된다 —
           손상 저장값(clearedLv:'yes'·stageLv:1 짝)이 '전 구간 클리어'로 보이지 않게 진행에서 끌어낸다 */
        ST.save.clearedLv[k] = ST.save.stageLv[k] > STAGE_MAX;
        ST.save.bestLv[k] = cleanBest(raw.bestLv && raw.bestLv[k]);
      });
    } else if (raw && plainObj(raw)) {
      /* v1 평면 저장 → 골라 둔 단계 자리로 옮긴다 */
      var k0 = (ST.save.levelPicked && ST.save.level === 2) ? '2' : '1';
      var st0 = Math.max(1, Math.min(STAGE_MAX + 1, parseInt(raw.stage, 10) || 1));
      ST.save.stageLv[k0] = st0;
      ST.save.clearedLv[k0] = st0 > STAGE_MAX;
      ST.save.bestLv[k0] = cleanBest(raw.best);
    }
    /* 손상된 점수·시간·등급·오개념 횟수는 읽는 자리에서 정리한다 */
    ST.save.best.ta = cleanInt(ST.save.best.ta);
    ST.save.best.endless = cleanInt(ST.save.best.endless);
    ST.save.best.taPlayed = !!ST.save.best.taPlayed || ST.save.best.ta > 0;
    ST.save.best.endlessPlayed = !!ST.save.best.endlessPlayed || ST.save.best.endless > 0;
    var cm = {};
    Object.keys(plainObj(ST.save.misses)).slice(0, 24).forEach(function (k) {
      /* R9: own() — MISS['hasOwnProperty']·MISS['toString']은 프로토타입에서 truthy로 튀어나와
         저장값의 프로토타입 이름이 그대로 오개념 코드로 남았다(실측: hasOwnProperty·toString·valueOf) */
      if (!own(MISS, k)) return;
      var n = cleanInt(ST.save.misses[k], 99999);
      if (n > 0) cm[k] = n;
    });
    ST.save.misses = cm;
    var el = plainObj(ST.save.elapsedLv), ce = {};
    ['1', '2'].forEach(function (k) { ce[k] = cleanInt(el[k], ELAPSED_CAP); });
    ST.save.elapsedLv = ce;
    syncSaveSummary();
    /* 허브가 읽는 최상위 요약(stage·cleared·best)이 빠졌거나 낡은 저장값은 바로 다시 쓴다 */
    if (raw && plainObj(raw) && (raw.version !== SAVE_VERSION || raw.stage !== ST.save.stage
      || !!raw.cleared !== ST.save.cleared || !raw.best
      || raw.best.score !== ST.save.best.score || raw.best.grade !== ST.save.best.grade
      || raw.best.accuracy !== ST.save.best.accuracy
      || raw.best.ta !== ST.save.best.ta || raw.best.endless !== ST.save.best.endless
      || raw.best.taPlayed !== ST.save.best.taPlayed || raw.best.endlessPlayed !== ST.save.best.endlessPlayed
      || JSON.stringify(raw.misses || {}) !== JSON.stringify(ST.save.misses)
      || JSON.stringify((raw && raw.elapsedLv) || {}) !== JSON.stringify(ST.save.elapsedLv)
      /* R9: 단계별 진행·기록(bestLv·stageLv·clearedLv)과 난이도 선택도 정제 결과와 다르면 바로 다시 쓴다 —
         예전에는 bestLv['1'].score=1e15 같은 손상값이 저장소에 그대로 남아 있었다 */
      || JSON.stringify(raw.stageLv || {}) !== JSON.stringify(ST.save.stageLv)
      || JSON.stringify(raw.clearedLv || {}) !== JSON.stringify(ST.save.clearedLv)
      || JSON.stringify(raw.bestLv || {}) !== JSON.stringify(ST.save.bestLv)
      || raw.level !== ST.save.level || raw.levelPicked !== ST.save.levelPicked)) writeSave();
  }
  function applySaveLevel(quiet) {
    var lv = (ST.save.levelPicked && ST.save.level === 2) ? 2 : 1;
    setLevel(lv, quiet);
  }
  function writeSave() { ST.save.version = SAVE_VERSION; syncSaveSummary(); ST.save.updatedAt = global.ArcadeSave.nowIso(); global.ArcadeSave.write(SAVE_KEY, ST.save); }

  /* ================================================================== 화면 */
  var navAt = 0;
  var appEl = document.querySelector('.app'); /* 모달 inert 대상 — #help·#pause-ov는 .app 밖 */
  var pauseReturnFocus = null, helpReturnFocus = null;
  /* 모달(도움말·일시정지)이 열려 있는 동안 배경 .app을 inert로 잠그고(포인터·Tab·스크린리더가
     뒤 화면으로 새지 않게), inert 미지원 환경은 focusin 가드가 창 밖으로 나간 포커스를 돌려놓는다.
     창을 닫으면 열기 전 포커스로 복귀한다. 단, 플레이 화면 버튼으로 되돌아가면 다음 Enter가
     그 버튼을 다시 누르므로 게임으로 돌아올 때는 포커스를 비워 Enter=게임 입력으로 돌린다. */
  function setInert(node, on) {
    if (node && 'inert' in node) { try { node.inert = !!on; } catch (e) { } }
  }
  function modalOpen() {
    var h = $('help'), p = $('pause-ov');
    return !!((h && h.classList.contains('on')) || (p && p.classList.contains('on')));
  }
  function syncModalInert() {
    setInert(appEl, modalOpen());
  }
  function restoreFocus(elm) {
    if (elm && elm !== document.body && document.contains(elm) && elm.getClientRects && elm.getClientRects().length) {
      try { elm.focus({ preventScroll: true }); } catch (e) { }
    }
  }
  function restoreFocusToGame(elm) {
    if (elm && elm.closest && elm.closest('.screen[data-screen="play"]')) {
      var ae = document.activeElement;
      if (ae && ae !== document.body && ae.blur) { try { ae.blur(); } catch (e) { } }
      return;
    }
    restoreFocus(elm);
  }
  /* 모달 안에서 Tab이 창 밖으로 나가지 않게 */
  function trapTab(scope, e) {
    if (!scope) return;
    var raw = scope.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    var list = [];
    for (var i = 0; i < raw.length; i++) {
      var n = raw[i];
      if (n.disabled) continue;
      if (n.getClientRects && !n.getClientRects().length) continue;
      list.push(n);
    }
    if (!list.length) { e.preventDefault(); return; }
    var first = list[0], last = list[list.length - 1];
    var ae = document.activeElement;
    if (e.shiftKey) {
      if (ae === first || !scope.contains(ae)) { e.preventDefault(); try { last.focus(); } catch (er) { } }
    } else if (ae === last || !scope.contains(ae)) {
      e.preventDefault(); try { first.focus(); } catch (er) { }
    }
  }
  function navGo(ms) {
    var t = now();
    if (t - navAt < (ms || 420)) return false;
    navAt = t; return true;
  }
  function show(name) {
    if (ST.screen !== name) navAt = now();
    ST.screen = name;
    $$('.screen').forEach(function (s) { s.classList.toggle('on', s.getAttribute('data-screen') === name); });
    document.body.setAttribute('data-screen', name);
    document.body.classList.toggle('playing', name === 'play');
    document.documentElement.classList.toggle('playing', name === 'play');
    if (name !== 'play') {
      document.body.classList.remove('fever');
      var cp = $('combo-pop'), ts = $('toast');
      if (cp) cp.classList.remove('show');
      if (ts) ts.classList.remove('show');
    }
    if (name === 'play') nudgeSize();
    /* 화면에 맞춰 배경음악 전환 — 제목·인트로는 잔잔하게, 플레이는 또각이게 */
    if (A.music) A.music(name);
    if (name !== 'play' && A.tension) A.tension(false);
    syncModalInert();
    try { window.scrollTo(0, 0); } catch (e) { }
  }
  var nudgeT = [];
  function nudgeSize() {
    nudgeT.forEach(function (t) { global.clearTimeout(t); });
    nudgeT = [];
    [0, 120, 420].forEach(function (ms) {
      nudgeT.push(global.setTimeout(function () { if (ST.screen === 'play') sizeCabinet(); }, ms));
    });
  }

  /* --------------------------------------------------------- 캐비닛 크기 */
  var WIDE_MIN_AR = 4 / 3, WIDE_MAX_AR = 16 / 10, WIDE_CAP = 1120, BAR_CAP = 880;
  function sizeCabinet() {
    if (ST.screen !== 'play') return;
    var cab = $('cabinet');
    if (!cab) return;
    var r = cab.getBoundingClientRect();
    var maxW = r.width, maxH = r.height, w, h;
    /* 가로로 눕힌 휴대폰(높이 ≤ 560)도 넓은 캔버스 규칙을 쓴다 — 667×375처럼 폭이 768 미만이어도 */
    var landPhone = (global.innerWidth || 0) >= 640 && (global.innerHeight || 0) <= 560;
    if ((global.innerWidth || 0) >= 768 || landPhone) {
      maxW = Math.min(maxW, WIDE_CAP);
      maxH = maxH - 24;
      if (!(maxW > 120) || !(maxH > 90)) return;
      var portrait = (global.innerHeight || 0) > (global.innerWidth || 0) * 1.05;
      /* 가로로 짧은 화면(740×420·844×390 등)은 16:10 상한을 조금 풀어 남은 폭을 더 쓴다 */
      var arHi = landPhone ? 1.9 : WIDE_MAX_AR;
      var ar = clamp(maxW / maxH, portrait ? 0.84 : WIDE_MIN_AR, arHi);
      w = Math.min(maxW, maxH * ar);
      h = w / ar;
    } else {
      /* [모바일 세로 풀블리드] 예전에는 maxH*9/16에 묶여 360×640에서 폭 65.6%,
         390×844에서 90.5%만 차고 좌우에 빈 여백·흰 액자가 생겼다. 이제 세로 화면에서는
         캔버스가 캐비닛 폭(화면 폭 100%)과 캐비닛 높이를 모두 채운다 — 비율은
         가용 공간에서 나오는 AR(0.44~1.35)을 그대로 쓴다(768 이상·가로 폰은 기존 규칙). */
      maxW = Math.min(maxW, 560);
      if (!(maxW > 40) || !(maxH > 40)) return;
      var mar = clamp(maxW / maxH, 0.44, 1.35);
      w = Math.min(maxW, maxH * mar);
      h = w / mar;
      if (!(w > 40)) return;
    }
    var wr = $('wrap');
    wr.style.width = w.toFixed(1) + 'px';
    wr.style.height = h.toFixed(1) + 'px';
    var barW = Math.min(w, BAR_CAP).toFixed(1) + 'px';
    $('hud').style.width = barW;
    $('play-head').style.width = barW;
    $('controls').style.width = barW;
    $('hud').classList.toggle('narrow', w < 392);
    var prevW = sc.W, prevH = sc.H;
    setCanvasSize(w, h);
    if (ST.round && (Math.abs(prevW - sc.W) > 1 || Math.abs(prevH - sc.H) > 1)) layoutCurrentScene();
  }

  function setCanvasSize(w, h) {
    if (!w || !h) return;
    sc.W = Math.round(w); sc.H = Math.round(h);
    sc.dpr = Math.min(2, global.devicePixelRatio || 1);
    var cvs = $('cv');
    cvs.width = Math.round(sc.W * sc.dpr);
    cvs.height = Math.round(sc.H * sc.dpr);
    sc.ctx = cvs.getContext('2d');
    sc.ctx.setTransform(sc.dpr, 0, 0, sc.dpr, 0, 0);
  }

  function layoutCurrentScene() {
    if (!ST.round || !sc.mesh) return;
    var sel = ST.sel;
    layoutScene(sceneRegion(ST.round.mode));
    buildCandidates(ST.round);
    ST.sel = clamp(sel, 0, Math.max(0, sc.cands.length - 1));
    renderTarget();
  }

  /* ================================================================ 장면 */
  function sceneTier() {
    var ar = sc.W / Math.max(1, sc.H);
    return ar > 1.15 ? 'wide' : (ar > 0.84 ? 'square' : 'tall');
  }
  function sceneRegion(mode) {
    var t = sceneTier();
    if (mode === 'net') {
      if (t === 'wide') return { rx: 0.12, ry: 0.04, rw: 0.76, rh: 0.62 };
      if (t === 'square') return { rx: 0.08, ry: 0.04, rw: 0.84, rh: 0.62 };
      return { rx: 0.06, ry: 0.09, rw: 0.88, rh: 0.50 };
    }
    if (mode === 'pour') {
      if (t === 'wide') return { rx: 0.17, ry: 0.15, rw: 0.60, rh: 0.45 };
      if (t === 'square') return { rx: 0.18, ry: 0.22, rw: 0.62, rh: 0.44 };
      return { rx: 0.15, ry: 0.23, rw: 0.70, rh: 0.40 };
    }
    if (t === 'wide') return { rx: 0.18, ry: 0.09, rw: 0.58, rh: 0.48 };
    if (t === 'square') return { rx: 0.12, ry: 0.07, rw: 0.70, rh: 0.48 };
    return { rx: 0.09, ry: 0.08, rw: 0.78, rh: 0.46 };
  }
  function layoutScene(region) {
    region = region || { rx: 0.09, ry: 0.07, rw: 0.80, rh: 0.50 };
    sc.lw = clamp(Math.min(sc.W, sc.H) / 560, 1, 2.1);
    R.fitView(sc.mesh, sc.W, sc.H, region.rx, region.ry, region.rw, region.rh);
    var c = R.proj(R.v3(0, 0, 0));
    sc.ctr = { x: c.x, y: c.y };
    var rx = R.proj(R.v3(1, 0, 0));
    sc.rpx = Math.max(12, Math.hypot(rx.x - c.x, rx.y - c.y));
    var b = R.SOLID[sc.kind] || R.SOLID.cylinder;
    sc.baseY = R.proj(R.v3(0, b.bottom, 0)).y;
    applyNetFit();
    sc.bg = R.makeBackdrop(sc.W, sc.H, sc.baseY);
    sc.bgW = sc.W; sc.bgH = sc.H;
    sc.motes = R.buildMotes(sc.W, sc.H);
  }
  function applyNetFit() {
    if (!sc.netBox || !sc.netPieces.length) return;
    var t = sceneTier();
    var kw = t === 'wide' ? 0.70 : (t === 'square' ? 0.78 : 0.80);
    var kh = t === 'wide' ? 0.52 : (t === 'square' ? 0.52 : 0.40);
    sc.netScale = Math.min(kw * sc.W / sc.netBox.bw, kh * sc.H / sc.netBox.bh) / Math.max(1, R.CAM.s);
  }

  function spinPlaneId() { return (ST.round && ST.round.planes) ? ST.round.planes[ST.sel] : 'rect'; }
  function spinSolidKind() { var p = PLANES[spinPlaneId()]; return p ? p.solid : 'cylinder'; }
  /* 한 바퀴(2π)의 98% 이상 문질러야 회전체 완성으로 판정한다 */
  function spinNeedOf(round) { return Math.max(0.98, round.spinNeed || 0.98) * Math.PI * 2 * spinK(); }

  function buildScene(round) {
    sc.kind = round.mode === 'pour' ? round.vessel
      : (round.mode === 'spin' ? spinSolidKind() : round.solid);
    sc.mesh = R.meshOf(sc.kind);
    sc.split = null; sc.splitK = 0; sc.parts.length = 0; sc.trail.length = 0; sc.floats.length = 0;
    pourAnimStop();
    sc.level = 0; sc.levelShown = 0; sc.pourTarget = 0; sc.pouring = false; sc.cupTilt = 0; sc.cupTiltT = 0;
    sc.spilled = false; sc.slosh = 0; sc.ripples.length = 0; sc.shake = 0; sc.stamp = null;
    sc.folded = false; sc.foldK = 0; sc.drag = null;
    sc.spinA = 0; sc.spinVel = 0;
    sc.spinNeed = spinNeedOf(round);
    sc.shipAt = 0; sc.rejectAt = 0;
    sc.netPieces = [];
    if (round.mode === 'net') buildNetPieces(round);
    layoutScene(sceneRegion(round.mode));
    buildCandidates(round);
    sc.ready = true;
  }

  /* ============================================================ 회전체 장면 */
  function drawAxis(ctx) {
    if (sc.kind !== 'cylinder' && sc.kind !== 'cone' && sc.kind !== 'frustum' && sc.kind !== 'sphere') return;
    var b = R.SOLID[sc.kind];
    var a = R.proj(R.v3(0, b.bottom - 0.12, 0)), c = R.proj(R.v3(0, b.top + 0.30, 0));
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(122,88,42,.40)';
    ctx.lineWidth = 1.1 * inkK();
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(122,88,42,.68)';
    ctx.font = '800 ' + (9 * inkK()).toFixed(1) + 'px ui-monospace,monospace';
    ctx.fillText('축', c.x + 4 * inkK(), c.y + 9 * inkK());
    ctx.restore();
  }

  function drawShadowEllipse(ctx, r, bottom) {
    var pts = [], n = 36, i;
    for (i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2;
      var q = R.proj(R.v3(Math.cos(a) * r * 1.04, bottom + 0.01, Math.sin(a) * r * 1.04));
      pts.push(q);
    }
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    var g = gradCache(ctx, 'sh|' + (sc.ctr.x | 0) + '|' + (sc.baseY | 0) + '|' + (sc.rpx | 0), function () {
      var gg = ctx.createRadialGradient(sc.ctr.x, sc.baseY, 1, sc.ctr.x, sc.baseY, sc.rpx * 1.3);
      gg.addColorStop(0, 'rgba(110,72,36,.30)');
      gg.addColorStop(0.62, 'rgba(110,72,36,.13)');
      gg.addColorStop(1, 'rgba(110,72,36,0)');
      return gg;
    });
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }

  function pushMeshFaces(list, faces, tr, color, alpha) {
    for (var i = 0; i < faces.length; i++) {
      var f = faces[i];
      if (f.pts.length < 3) continue;
      R.collectFace(list, f.pts, tr, {
        mat: f.mat,
        color: f.mat === 'cut' ? R.mix([255, 252, 240], color, 0.14) : color,
        alpha: f.mat === 'cut' ? Math.min(0.94, alpha + 0.28) : alpha,
        flat: color === R.PAL.water
      });
    }
  }

  function sceneBase(t) {
    var ctx = sc.ctx, W = sc.W, H = sc.H;
    ctx.clearRect(0, 0, W, H);
    if (sc.bg && sc.bgW === W && sc.bgH === H) ctx.drawImage(sc.bg, 0, 0, W, H);
    else {
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#fff6e2'); g.addColorStop(1, '#eed3b0');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    R.drawMotes(ctx, sc.motes, W, H, t);
    drawBelt(ctx, t);
  }

  /* ---------------------------------------------------- 아이템 등장·출고 연출 */
  function itemXF() {
    var t = now(), k = 1, dx = 0, dy = 0, a = 1;
    if (sc.arriveAt && t - sc.arriveAt < 430) {
      var p = clamp((t - sc.arriveAt) / 430, 0, 1);
      k = lerp(0.60, 1, easeOutBack(p));
      dx = lerp(0.52, 0, easeOut(p));
    }
    if (sc.shipAt && t >= sc.shipAt) {
      var q = clamp((t - sc.shipAt) / 520, 0, 1);
      dx -= 1.55 * easeInOut(q);
      k *= (1 - 0.45 * q);
      a *= (1 - q * q);
    }
    if (sc.rejectAt && t >= sc.rejectAt) {
      var w = clamp((t - sc.rejectAt) / 520, 0, 1);
      dy += 0.42 * easeInOut(w);
      k *= (1 - 0.30 * w);
      a *= (1 - 0.7 * w);
    }
    return { k: k, dx: dx * sc.rpx * 0.9, dy: dy * sc.rpx, a: a };
  }
  function itemWrap(ctx, fn) {
    var x = itemXF();
    if (Math.abs(x.k - 1) < 0.001 && Math.abs(x.dx) < 0.5 && Math.abs(x.dy) < 0.5 && x.a > 0.999) { fn(); return; }
    ctx.save();
    ctx.translate(sc.ctr.x + x.dx, sc.ctr.y + x.dy);
    ctx.scale(x.k, x.k);
    ctx.translate(-sc.ctr.x, -sc.ctr.y);
    ctx.globalAlpha *= clamp(x.a, 0, 1);
    fn();
    ctx.restore();
  }

  /* --------------------------------------------------------------- 스핀 장면 */
  function drawSpinGauge(ctx, t) {
    var g = clamp(sc.spinA / Math.max(0.001, sc.spinNeed), 0, 1);
    var w = Math.min(sc.W * 0.68, 340), h = 13 * inkK();
    var x = (sc.W - w) / 2, y = sc.H * 0.658;
    var pad = 9 * inkK();
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.93)';
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x - pad, y - pad, w + pad * 2, h + pad * 2, 99); ctx.fill(); }
    else ctx.fillRect(x - pad, y - pad, w + pad * 2, h + pad * 2);
    ctx.strokeStyle = 'rgba(120,190,230,.65)';
    ctx.lineWidth = 1.4 * inkK();
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x - pad, y - pad, w + pad * 2, h + pad * 2, 99); ctx.stroke(); }
    ctx.fillStyle = '#dfeaf5';
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, w, h, 99); ctx.fill(); }
    else ctx.fillRect(x, y, w, h);
    var gg = gradCache(ctx, 'sg|' + (x | 0) + '|' + (y | 0) + '|' + (w | 0) + '|' + (h | 0), function () {
      var g0 = ctx.createLinearGradient(x, y, x + w, y);
      g0.addColorStop(0, '#4fd0b0');
      g0.addColorStop(0.5, '#4bb8ee');
      g0.addColorStop(1, '#ffc53d');
      return g0;
    });
    ctx.fillStyle = gg;
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, Math.max(3, w * g), h, 99); ctx.fill(); }
    else ctx.fillRect(x, y, Math.max(3, w * g), h);
    var sh = (t * 0.0011) % 1;
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = '#fff';
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x + w * sh, y, 16 * inkK(), h, 99); ctx.fill(); }
    ctx.globalAlpha = 1;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.font = '900 ' + (10 * inkK()).toFixed(1) + 'px Pretendard,"Noto Sans KR",sans-serif';
    ctx.fillStyle = g >= 1 ? '#0b9d7a' : '#2b6f96';
    ctx.fillText('돌려!', x + 5 * inkK(), y + h / 2 + 0.5);
    ctx.textAlign = 'right';
    ctx.font = '900 ' + (10 * inkK()).toFixed(1) + 'px ui-monospace,monospace';
    ctx.fillStyle = g >= 1 ? '#0b9d7a' : '#7d8da6';
    ctx.fillText(Math.round(g * 100) + '%', x + w - 3 * inkK(), y + h / 2 + 0.5);
    ctx.restore();
  }

  function drawSpinScene(t) {
    var ctx = sc.ctx;
    sceneBase(t);
    var kind = sc.kind, col = R.PAL[kind] || R.PAL.cylinder;
    var b = R.SOLID[kind] || R.SOLID.cylinder;
    var g = clamp(sc.spinA / Math.max(0.001, sc.spinNeed), 0, 1);
    var full = g >= 1;
    itemWrap(ctx, function () {
      drawShadowEllipse(ctx, b.r, b.bottom);
      drawAxis(ctx);
      var dn = 'rgba(' + Math.max(0, col[0] - 70) + ',' + Math.max(0, col[1] - 70) + ',' + Math.max(0, col[2] - 70) + ',.75)';
      if (full) {
        /* 완성 — 실루엣 한 장으로 매끈한 아크릴 */
        var mesh = R.meshOf(kind);
        if (glassFill(ctx, mesh.points, col)) {
          ctx.lineJoin = 'round';
          ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineWidth = 2.8 * inkK(); ctx.stroke();
          ctx.strokeStyle = dn; ctx.lineWidth = 1.3 * inkK(); ctx.stroke();
        }
      } else {
        /* 회전 중 — 휩쓸린 부피의 실루엣 + 지금 각도의 평면도형 */
        var part = R.revMeshPart(kind, sc.spinA);
        if (glassFill(ctx, part.points, col)) {
          ctx.lineJoin = 'round';
          ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineWidth = 2.6 * inkK(); ctx.stroke();
          ctx.strokeStyle = 'rgba(' + Math.max(0, col[0] - 70) + ',' + Math.max(0, col[1] - 70) + ',' + Math.max(0, col[2] - 70) + ',.5)';
          ctx.lineWidth = 1.1 * inkK(); ctx.stroke();
        }
        /* 평면도형(아크릴 판) — 지금 각도 */
        var poly = R.profilePoly(kind, sc.spinA).map(R.proj);
        ctx.beginPath();
        ctx.moveTo(poly[0].x, poly[0].y);
        for (var i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
        ctx.closePath();
        var pg = ctx.createLinearGradient(0, Math.min.apply(null, poly.map(function (q) { return q.y; })),
          0, Math.max.apply(null, poly.map(function (q) { return q.y; })));
        pg.addColorStop(0, 'rgba(255,255,255,.98)');
        pg.addColorStop(0.5, 'rgba(255,255,255,.80)');
        pg.addColorStop(1, 'rgba(' + (col[0] | 0) + ',' + (col[1] | 0) + ',' + (col[2] | 0) + ',.62)');
        ctx.fillStyle = pg;
        ctx.fill();
        ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(255,255,255,.96)';
        ctx.lineWidth = 3.2 * inkK();
        ctx.stroke();
        ctx.strokeStyle = dn;
        ctx.lineWidth = 1.5 * inkK();
        ctx.stroke();
      }
    });
    if (!full) drawSpinGauge(ctx, t);
    drawParts(ctx);
    drawStamp(ctx, t);
    drawFloats(ctx, t);
  }

  /* -------------------------------------------------------------- 베기 장면 */
  function drawSectionGlow(ctx, sec, t, strong) {
    if (!sec || sec.length < 3) return;
    var pts = sec.map(R.proj), i;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    var pul = 0.6 + 0.4 * Math.sin(t * 0.006);
    ctx.fillStyle = 'rgba(255,255,255,' + (0.10 + 0.12 * pul) + ')';
    ctx.fill();
    /* shadowBlur 대신 겹쳐 긋는 반투명 선으로 빛무리 — 모바일도 프레임 비용이 작다 */
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(126,240,255,' + (0.13 + 0.08 * pul) + ')';
    ctx.lineWidth = (strong ? 12 : 8) * inkK();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(150,245,255,' + (0.22 + 0.12 * pul) + ')';
    ctx.lineWidth = (strong ? 7 : 4.6) * inkK();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(226,255,255,' + (0.82 + 0.18 * pul) + ')';
    ctx.lineWidth = (strong ? 3 : 2.2) * inkK();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,232,160,.92)';
    ctx.lineWidth = 1.05 * inkK();
    ctx.stroke();
    ctx.restore();
  }

  function drawChip(ctx, txt, x, y, color) {
    ctx.save();
    var k = inkK();
    ctx.font = '800 ' + (10 * k).toFixed(1) + 'px Pretendard,"Noto Sans KR",sans-serif';
    var w = ctx.measureText(txt).width + 16 * k, h = 20 * k;
    x = clamp(x - w / 2, 4, sc.W - w - 4);
    y = clamp(y - h / 2, 4, sc.H - h - 4);
    ctx.fillStyle = 'rgba(255,255,255,.94)';
    ctx.strokeStyle = color || 'rgba(120,200,235,.7)';
    ctx.lineWidth = 1.2 * k;
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, w, h, 9 * k); ctx.fill(); ctx.stroke(); }
    else { ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); }
    ctx.fillStyle = '#1d5f80';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, x + w / 2, y + h / 2 + 0.5);
    ctx.restore();
  }

  function sectionNow(cand) {
    return cand.spec.drag ? R.sectionPolygon(sc.mesh.faces, { n: cand.spec.n, d: cand.d }) : cand.section;
  }

  function drawPreview(t) {
    var cand = sc.cands[ST.sel];
    if (!cand) return;
    var ctx = sc.ctx;
    var sec = sectionNow(cand);
    if (!sec || sec.length < 3) return;
    var c3 = R.v3(0, 0, 0);
    sec.forEach(function (p) { c3 = R.add(c3, p); });
    c3 = R.mul(c3, 1 / sec.length);
    var cp = R.proj(c3);
    var g = cand.spec.gest * Math.PI / 180;
    var dx = Math.cos(g), dy = Math.sin(g);
    var L = Math.max(sc.W, sc.H) * 0.9;
    ctx.save();
    ctx.setLineDash([5, 6]);
    ctx.strokeStyle = 'rgba(90,160,190,.42)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(cp.x - dx * L, cp.y - dy * L);
    ctx.lineTo(cp.x + dx * L, cp.y + dy * L);
    ctx.stroke();
    ctx.restore();
    drawSectionGlow(ctx, sec, t, !!sc.drag);
    var shape = (SHAPES[cand.shape] || {}).name || '';
    drawChip(ctx, cand.name + ' · ' + shape, cp.x, cp.y - 24 * inkK());
  }

  function drawTrail(ctx) {
    if (!sc.trail.length) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (var i = 1; i < sc.trail.length; i++) {
      var a = sc.trail[i - 1], b = sc.trail[i];
      var age = (now() - b.t) / 320;
      if (age > 1) continue;
      var k = 1 - age;
      ctx.strokeStyle = 'rgba(210,250,255,' + (0.55 * k) + ')';
      ctx.lineWidth = 1 + 7 * k;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.9 * k) + ')';
      ctx.lineWidth = 0.8 + 2 * k;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    var last = sc.trail[sc.trail.length - 1];
    var age2 = (now() - last.t) / 320;
    if (age2 < 1) {
      var g = gradCache(ctx, 'tr|' + (last.x | 0) + '|' + (last.y | 0), function () {
        var g0 = ctx.createRadialGradient(last.x, last.y, 0, last.x, last.y, 16);
        g0.addColorStop(0, 'rgba(255,255,255,1)');
        g0.addColorStop(1, 'rgba(180,245,255,0)');
        return g0;
      });
      ctx.save();
      ctx.globalAlpha = 0.9 * (1 - age2);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(last.x, last.y, 16, 0, 6.3); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  function splitTransform(which, k) {
    var sp = sc.split;
    if (!sp) return null;
    var n = sp.plane.n, pivot = sp.pivot;
    var axis = Math.abs(n.y) > 0.92 ? R.v3(1, 0, 0) : R.unit(R.cross(n, R.v3(0, 1, 0)));
    var sep = (which === 'top' ? 1 : -0.5) * 0.46 * k;
    var ang = (which === 'top' ? 0.075 : -0.045) * k;
    return function (p) {
      var q = R.rotAxis(R.sub(p, pivot), axis, ang);
      return R.add(R.add(q, pivot), R.mul(n, sep));
    };
  }

  function drawSliceScene(t) {
    var ctx = sc.ctx;
    sceneBase(t);
    var b = R.SOLID[sc.kind] || R.SOLID.cylinder;
    var col = R.PAL[sc.kind] || R.PAL.cylinder;
    var roundSolid = (sc.kind === 'cylinder' || sc.kind === 'cone' || sc.kind === 'frustum' || sc.kind === 'sphere');
    var k = sc.split ? sc.splitK : 0;
    itemWrap(ctx, function () {
      drawShadowEllipse(ctx, b.r, b.bottom);
      drawAxis(ctx);
      if (sc.split && k > 0.002) {
        var list = [];
        var tT = splitTransform('top', k), tB = splitTransform('bottom', k);
        pushMeshFaces(list, sc.split.top.faces, tT, col, roundSolid ? 0.58 : 0.74);
        pushMeshFaces(list, sc.split.bottom.faces, tB, R.mix(col, [190, 120, 60], 0.16), roundSolid ? 0.58 : 0.74);
        R.drawFaces(ctx, list, { tiny: roundSolid });
        if (roundSolid) {
          var tp = [], bp = [];
          sc.split.top.faces.forEach(function (f) { for (var i = 0; i < f.pts.length; i++) tp.push(f.pts[i]); });
          sc.split.bottom.faces.forEach(function (f) { for (var i = 0; i < f.pts.length; i++) bp.push(f.pts[i]); });
          R.hullOutline(ctx, tp.map(tT), 'rgba(64,104,138,.5)', 1.3 * inkK());
          R.hullOutline(ctx, bp.map(tB), 'rgba(120,84,52,.45)', 1.3 * inkK());
        }
        if (now() - sc.flashAt < 260) drawSectionGlow(ctx, sc.split.section, t, true);
      } else {
        var list2 = [];
        pushMeshFaces(list2, sc.mesh.faces, null, col, roundSolid ? 0.56 : 0.74);
        R.drawFaces(ctx, list2, { tiny: roundSolid });
        if (roundSolid) R.hullOutline(ctx, sc.mesh.points, 'rgba(52,96,132,.55)', 1.6 * inkK(), true);
      }
      if (ST.phase === 'work') drawPreview(t);
      drawTrail(ctx);
    });
    drawParts(ctx);
    drawStamp(ctx, t);
    drawFloats(ctx, t);
  }

  /* -------------------------------------------------------------- 물 붓기 */
  var POUR = R.PAL;
  function drawPourScene(t) {
    var ctx = sc.ctx, kind = sc.kind;
    sceneBase(t);
    var b = R.SOLID[kind] || R.SOLID.cylinder;
    itemWrap(ctx, function () {
      drawShadowEllipse(ctx, 1.0, b.bottom);
      var frac = sc.levelShown;
      R.waterBody(ctx, kind, frac);
      R.glassShell(ctx, sc.mesh, kind, 'rgba(56,116,152,.55)');
      if (frac > 0.02) {
        var y = R.waterLevelY(frac, kind), rad = R.levelRadius(frac, kind) * 0.985;
        ctx.save();
        R.surfaceRing(ctx, y, rad, t, 'rgba(255,255,255,.9)', 1.6);
        R.surfaceRing(ctx, y, rad * 0.985, t, 'rgba(150,225,255,.7)', 0.9);
        for (var r = 0; r < sc.ripples.length; r++) {
          var rp = sc.ripples[r], kk = rp.life / 900;
          if (kk > 1) continue;
          R.surfaceRing(ctx, y + 0.002, rad * (0.25 + kk * 0.9), t, 'rgba(255,255,255,' + (0.55 * (1 - kk)) + ')', 1.2);
        }
        ctx.restore();
      }
      /* 컵 */
      var tilt = sc.cupTilt;
      var cupPos = R.v3(-0.86, 1.34 + Math.sin(t * 0.0012) * 0.03, 0.28);
      var tr = function (p) {
        var q = R.rotAxis(p, R.v3(0, 0, 1), -tilt * 1.02);
        q = R.rotAxis(q, R.v3(1, 0, 0), 0.10);
        return R.add(q, cupPos);
      };
      R.glassShell(ctx, { points: R.cupMesh().points.map(tr) }, 'cylinder', 'rgba(120,160,186,.55)', true);
      ctx.save();
      var lip = [], i;
      for (i = 0; i < 26; i++) {
        var a = i / 26 * Math.PI * 2;
        lip.push(R.proj(tr(R.v3(Math.cos(a) * 0.44, 0.36, Math.sin(a) * 0.44))));
      }
      ctx.beginPath();
      ctx.moveTo(lip[0].x, lip[0].y);
      for (i = 1; i < lip.length; i++) ctx.lineTo(lip[i].x, lip[i].y);
      ctx.closePath();
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.restore();
      /* 물줄기 */
      if (sc.pouring && sc.level < 1.03) {
        var spout = R.proj(tr(R.v3(0.44, 0.30, 0)));
        var top = R.proj(R.v3(0, R.waterLevelY(Math.max(frac, 0.02), kind), 0));
        var midx = (spout.x + top.x) / 2 - 6, midy = (spout.y + top.y) / 2;
        ctx.save();
        ctx.lineCap = 'round';
        var layers = [
          ['rgba(96,182,236,.55)', 13],
          ['rgba(140,212,248,.75)', 9],
          ['rgba(196,236,255,.9)', 5],
          ['rgba(255,255,255,.95)', 2]
        ];
        for (var s = 0; s < layers.length; s++) {
          ctx.strokeStyle = layers[s][0];
          ctx.lineWidth = layers[s][1];
          ctx.beginPath();
          ctx.moveTo(spout.x, spout.y);
          ctx.quadraticCurveTo(midx + Math.sin(t * 0.02 + s) * 2, midy, top.x, top.y);
          ctx.stroke();
        }
        ctx.restore();
        if (Math.random() < 0.7) {
          var kk2 = rnd(0.2, 0.85);
          var px2 = (1 - kk2) * (1 - kk2) * spout.x + 2 * (1 - kk2) * kk2 * midx + kk2 * kk2 * top.x;
          var py2 = (1 - kk2) * (1 - kk2) * spout.y + 2 * (1 - kk2) * kk2 * midy + kk2 * kk2 * top.y;
          spawnParts(1, px2 + rnd(-3, 3), py2, 'drop', 40);
        }
        if (Math.random() < 0.35) spawnParts(1, top.x + rnd(-8, 8), top.y, 'drop', 90);
        if (Math.random() < 0.12) sc.ripples.push({ life: 0 });
      }
    });
    drawParts(ctx);
    drawStamp(ctx, t);
    drawFloats(ctx, t);
  }

  /* -------------------------------------------------------------- 전개도 */
  var NET_PLANE_Y = 0.44;
  function netWorld(p) {
    var a = R.CAM.yaw, s = sc.netScale;
    return R.v3(p.x * s * Math.cos(a), p.y * s + NET_PLANE_Y, p.x * s * Math.sin(a));
  }
  function gridRect(cx, cy, w, h, nu, nv) {
    var g = [];
    for (var j = 0; j <= nv; j++) {
      var row = [];
      for (var i = 0; i <= nu; i++) row.push({ x: cx - w / 2 + w * i / nu, y: cy - h / 2 + h * j / nv });
      g.push(row);
    }
    return g;
  }
  function polyDisc(cx, cy, r, n) {
    var out = [];
    for (var i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2;
      out.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }
    return out;
  }
  function gridSector(cx, cy, L, ang, nu, nv) {
    var g = [];
    for (var j = 0; j <= nv; j++) {
      var row = [];
      for (var i = 0; i <= nu; i++) {
        var a = ang * (i / nu);
        var r = L * (j / nv);
        row.push({ x: cx + Math.sin(a) * r, y: cy + Math.cos(a) * r });
      }
      g.push(row);
    }
    return g;
  }

  function buildNetPieces(round) {
    var solid = round.solid, pieces = [], i;
    var N = 32;
    if (solid === 'cylinder') {
      var W = Math.PI * 2, H = 2;
      var g = gridRect(0, 0.75, W, H, 30, 3);
      var dg = [];
      for (var j = 0; j <= 3; j++) {
        var row = [];
        for (i = 0; i <= 30; i++) {
          var a = i / 30 * Math.PI * 2;
          row.push(R.v3(Math.cos(a), 1 - 2 * j / 3, Math.sin(a)));
        }
        dg.push(row);
      }
      pieces.push({ type: 'rect', label: '옆면', mode: 'grid', grid: g, dst: dg, color: [255, 243, 214], edge: 'rgba(90,140,180,.55)' });
      [-1.9, 1.9].forEach(function (cx, k) {
        var p = polyDisc(cx, -1.5, 1, N);
        var cap = R.ring(1, k === 0 ? 1 : -1, N);
        pieces.push({ type: 'circle', label: '밑면', mode: 'poly', poly: p, dst: cap, color: [214, 240, 250], edge: 'rgba(70,130,170,.6)' });
      });
    } else if (solid === 'cone') {
      var L = 3, ang = Math.PI * 2 / 3;
      var sg = gridSector(0, 1.62, L, ang, 26, 4);
      var dg2 = [];
      for (var j2 = 0; j2 <= 4; j2++) {
        var row2 = [];
        for (i = 0; i <= 26; i++) {
          var a2 = i / 26 * Math.PI * 2;
          var rr = 1 - j2 / 4;
          row2.push(R.v3(Math.cos(a2) * rr, 1 - 2 * (j2 / 4), Math.sin(a2) * rr));
        }
        dg2.push(row2);
      }
      pieces.push({ type: 'sector', label: '옆면', mode: 'grid', grid: sg, dst: dg2, color: [255, 238, 214], edge: 'rgba(190,120,70,.6)' });
      var pc = polyDisc(0, -2.35, 1, N);
      pieces.push({ type: 'circle', label: '밑면', mode: 'poly', poly: pc, dst: R.ring(1, -1, N), color: [214, 240, 250], edge: 'rgba(70,130,170,.6)' });
    } else if (solid === 'tetra') {
      var a3 = 0.78;
      var V = [R.v3(a3, a3, a3), R.v3(a3, -a3, -a3), R.v3(-a3, a3, -a3), R.v3(-a3, -a3, a3)];
      var faces = [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]];
      var side = 1.72, Rt = side / Math.sqrt(3);
      var c2 = { x: 0, y: 0.25 };
      var tri = [0, 1, 2].map(function (k) {
        var a4 = -Math.PI / 2 + k * Math.PI * 2 / 3;
        return { x: c2.x + Math.cos(a4) * Rt, y: c2.y + Math.sin(a4) * Rt };
      });
      var allTri = [tri];
      for (var e = 0; e < 3; e++) {
        var a5 = tri[(e + 1) % 3], b5 = tri[(e + 2) % 3], o = tri[e];
        var mx = (a5.x + b5.x) / 2, my = (a5.y + b5.y) / 2;
        allTri.push([a5, b5, { x: 2 * mx - o.x, y: 2 * my - o.y }]);
      }
      for (var f = 0; f < 4; f++) {
        var fv = faces[f].map(function (ix) { return V[ix]; });
        pieces.push({ type: 'triangle', label: '정삼각형', mode: 'poly', poly: allTri[f], dst: [fv[0], fv[1], fv[2]], color: [228, 246, 236], edge: 'rgba(60,140,110,.55)' });
      }
    } else if (solid === 'prism') {
      var rp = R.PRISM_R, pts2 = [];
      for (i = 0; i < 3; i++) {
        var ap = -Math.PI / 2 + i * Math.PI * 2 / 3;
        pts2.push({ x: Math.cos(ap) * rp, y: Math.sin(ap) * rp });
      }
      var pw = 1.36;
      for (var r3 = 0; r3 < 3; r3++) {
        var cx3 = (r3 - 1) * pw;
        var rectPts = [{ x: cx3 - pw / 2, y: -1 }, { x: cx3 + pw / 2, y: -1 }, { x: cx3 + pw / 2, y: 1 }, { x: cx3 - pw / 2, y: 1 }];
        var am = -Math.PI / 2 + (r3 + 1) * Math.PI * 2 / 3;
        var bm = -Math.PI / 2 + (r3 + 2) * Math.PI * 2 / 3;
        var dst2 = [
          R.v3(Math.cos(am) * rp, -1, Math.sin(am) * rp),
          R.v3(Math.cos(bm) * rp, -1, Math.sin(bm) * rp),
          R.v3(Math.cos(bm) * rp, 1, Math.sin(bm) * rp),
          R.v3(Math.cos(am) * rp, 1, Math.sin(am) * rp)
        ];
        pieces.push({ type: 'rect', label: '옆면', mode: 'poly', poly: rectPts, dst: dst2, color: [255, 243, 214], edge: 'rgba(90,140,180,.55)' });
      }
      [-2.95, 2.95].forEach(function (cx4, k2) {
        var triPts = pts2.map(function (p) { return { x: cx4 + p.x * 0.86, y: p.y * 0.86 }; });
        var yb = k2 === 0 ? 1 : -1;
        var dt = pts2.map(function (p) { return R.v3(p.x, yb, p.y); });
        if (k2 === 0) dt = dt.reverse();
        pieces.push({ type: 'triangle', label: '삼각형 밑면', mode: 'poly', poly: triPts, dst: dt, color: [214, 240, 250], edge: 'rgba(70,130,170,.6)' });
      });
    }
    var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
    pieces.forEach(function (pc2) {
      var pts = pc2.mode === 'grid' ? pc2.grid.reduce(function (a, r) { return a.concat(r); }, []) : pc2.poly;
      pts.forEach(function (p) {
        if (p.x < minX) minX = p.x; if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y; if (p.y > maxY) maxY = p.y;
      });
    });
    var bw = Math.max(0.1, maxX - minX), bh = Math.max(0.1, maxY - minY);
    sc.netBox = { bw: bw, bh: bh };
    sc.netCenter = { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
    pieces.forEach(function (pc3) {
      var shift = function (p) { return { x: p.x - sc.netCenter.x, y: p.y - sc.netCenter.y }; };
      if (pc3.mode === 'grid') pc3.grid = pc3.grid.map(function (row) { return row.map(shift); });
      else pc3.poly = pc3.poly.map(shift);
    });
    sc.netPieces = pieces;
  }

  function pieceWorld(p2, p3, e) {
    var a = netWorld(p2);
    if (!p3) return a;
    var q = R.lerp3(a, p3, e);
    q.y += Math.sin(Math.PI * e) * 0.16;
    return q;
  }

  function drawNetScene(t) {
    var ctx = sc.ctx;
    sceneBase(t);
    var k = sc.foldK;
    var seen = {}, idx = 0;
    itemWrap(ctx, function () {
      var list = [];
      sc.netPieces.forEach(function (pc) {
        seen[pc.type] = (seen[pc.type] || 0) + 1;
        if ((ST.pieces[pc.type] || 0) < seen[pc.type]) {
          var ghost = [];
          if (pc.mode === 'grid') {
            var gg = pc.grid, nu0 = gg[0].length - 1, nv0 = gg.length - 1, i0;
            for (i0 = 0; i0 <= nu0; i0++) ghost.push(netWorld(gg[0][i0]));
            for (i0 = 1; i0 <= nv0; i0++) ghost.push(netWorld(gg[i0][nu0]));
            for (i0 = nu0 - 1; i0 >= 0; i0--) ghost.push(netWorld(gg[nv0][i0]));
            for (i0 = nv0 - 1; i0 >= 0; i0--) ghost.push(netWorld(gg[i0][0]));
          } else {
            pc.poly.forEach(function (p) { ghost.push(netWorld(p)); });
          }
          var gl2 = ghost.map(R.proj);
          ctx.save();
          ctx.setLineDash([4, 4]);
          ctx.strokeStyle = 'rgba(150,140,120,0)'; /* 전개도 고스트 점선 제거 — 답 미리보기 방지 */
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(gl2[0].x, gl2[0].y);
          for (var q2 = 1; q2 < gl2.length; q2++) ctx.lineTo(gl2[q2].x, gl2[q2].y);
          ctx.closePath(); ctx.stroke();
          ctx.restore();
          return;
        }
        idx++;
        /* 접힘이 끝나면(전개도 k=1) 모든 종이 조각이 회전체 표면 위로 들어가 덮개 메시 아래에 완전히 가려진다.
           종이 면 150여 개를 매 프레임 더 그리지 않고 덮개·윤곽만 그린다(모바일 프레임 부하 절반). */
        if (k >= 1) return;
        var delay = 0.10 * (idx - 1);
        var e = k <= 0 ? 0 : easeInOut(clamp((k - delay) / (1 - delay || 1), 0, 1));
        if (pc.mode === 'grid') {
          var g = pc.grid, dg = pc.dst;
          var nu = g[0].length - 1, nv = g.length - 1;
          var wpts = [];
          for (var j = 0; j <= nv; j++) {
            var row = [];
            for (var i = 0; i <= nu; i++) row.push(pieceWorld(g[j][i], dg[j][i], e));
            wpts.push(row);
          }
          for (j = 0; j < nv; j++) {
            for (i = 0; i < nu; i++) {
              R.collectFace(list, [wpts[j][i], wpts[j][i + 1], wpts[j + 1][i + 1], wpts[j + 1][i]], null, {
                mat: 'paper', color: pc.color, alpha: 0.94
              });
            }
          }
        } else {
          var p2 = pc.poly, d2 = pc.dst, n2 = p2.length;
          var wp = [];
          for (var q = 0; q < n2; q++) wp.push(pieceWorld(p2[q], d2[q], e));
          var c3 = R.v3(0, 0, 0);
          wp.forEach(function (p) { c3 = R.add(c3, p); });
          c3 = R.mul(c3, 1 / n2);
          for (var s = 0; s < n2; s++) {
            R.collectFace(list, [c3, wp[s], wp[(s + 1) % n2]], null, { mat: 'paper', color: pc.color, alpha: 0.94 });
          }
        }
      });
      R.drawFaces(ctx, list, {});
      if (sc.foldK > 0.86) {
        var cover = clamp((sc.foldK - 0.86) / 0.14, 0, 1);
        var mv = [];
        pushMeshFaces(mv, sc.mesh.faces, null, [246, 232, 200], 0.95 * cover);
        R.drawFaces(ctx, mv, { tiny: false, noStroke: k >= 1 });
        R.hullOutline(ctx, sc.mesh.points, 'rgba(150,120,70,' + (0.5 * cover) + ')', 1.4 * inkK(), true);
      }
      /* 접힘 완료 섬광 — 그라데이션은 캐시하고, 접힘이 끝나고 0.6초 뒤에는 끈다.
         (예전에는 겉넓이를 고르는 내내 매 프레임 전체 화면 'lighter' 그라데이션을 새로 만들어
          모바일에서 44fps까지 떨어졌다.) */
      var fAge = now() - (sc.foldAt || 0);
      if (sc.folded && k > 0.7 && fAge < 1500) {
        var gl = Math.min(1, (k - 0.7) / 0.3);
        var fade = fAge <= 900 ? 1 : Math.max(0, 1 - (fAge - 900) / 600);
        var gAlpha = 0.35 * gl * (1 - gl * 0.4) * fade;
        if (gAlpha > 0.004) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha *= gAlpha;
          var g2 = gradCache(ctx, 'foldglow|' + (sc.ctr.x | 0) + '|' + (sc.ctr.y | 0) + '|' + (sc.rpx | 0), function () {
            var g0 = ctx.createRadialGradient(sc.ctr.x, sc.ctr.y, 2, sc.ctr.x, sc.ctr.y, sc.rpx * 1.4);
            g0.addColorStop(0, 'rgba(255,250,220,1)');
            g0.addColorStop(1, 'rgba(255,250,220,0)');
            return g0;
          });
          ctx.fillStyle = g2;
          ctx.fillRect(0, 0, sc.W, sc.H);
          ctx.restore();
        }
      }
    });
    if (!sc.folded) {
      ctx.save();
      var k0 = inkK();
      ctx.font = '800 ' + (9.5 * k0).toFixed(1) + 'px ui-monospace,monospace';
      var txt = '전개도 · 조각을 골라 붙이세요';
      var tw = ctx.measureText(txt).width + 18 * k0;
      var thh = 18 * k0;
      var cx0 = sc.W / 2 - tw / 2, cy0 = sc.H * 0.665 - thh / 2;
      ctx.fillStyle = 'rgba(255,255,255,.88)';
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(cx0, cy0, tw, thh, 9 * k0); ctx.fill(); }
      else ctx.fillRect(cx0, cy0, tw, thh);
      ctx.fillStyle = 'rgba(122,88,42,.82)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, sc.W / 2, cy0 + thh / 2 + 0.5);
      ctx.restore();
    }
    drawParts(ctx);
    drawStamp(ctx, t);
    drawFloats(ctx, t);
  }

  /* ================================================================== 벨트 */
  function orderLabel(r) {
    if (!r) return '';
    if (r.label) return r.label;
    if (r.mode === 'spin') return SOLID_NAME[r.solid] || '회전체';
    if (r.mode === 'slice') return (SHAPES[r.target] || {}).name || '단면';
    if (r.mode === 'pour') return pourGoalName(r);
    return goalSolidName(r.solid) + ' 전개도';
  }

  function drawTicket(ctx, r, x, y, w, h, front, t) {
    if (!r) return;
    var col = MODE_COL[r.mode] || '#2f9fe0';
    var bob = front ? Math.sin(t * 0.0035) * 1.2 : 0;
    y += bob;
    ctx.save();
    /* 그림자 */
    ctx.fillStyle = 'rgba(20,30,45,.20)';
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x - w / 2 + 2, y - h / 2 + 4, w, h, 9 * inkK()); ctx.fill(); }
    else ctx.fillRect(x - w / 2 + 2, y - h / 2 + 4, w, h);
    /* 종이 — 카드마다 같은 그라데이션을 재사용한다(앞뒤·크기별 캐시, 보빙 ±1px은 무시) */
    var g = gradCache(ctx, 'tk|' + (w | 0) + '|' + (h | 0) + '|' + (front ? 1 : 0), function () {
      var g0 = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
      if (front) { g0.addColorStop(0, '#fffdf3'); g0.addColorStop(1, '#fff2cf'); }
      else { g0.addColorStop(0, 'rgba(255,253,243,.86)'); g0.addColorStop(1, 'rgba(246,238,220,.86)'); }
      return g0;
    });
    ctx.fillStyle = g;
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, 9 * inkK()); ctx.fill(); }
    else ctx.fillRect(x - w / 2, y - h / 2, w, h);
    /* 상단 띠 */
    ctx.fillStyle = col;
    ctx.globalAlpha = front ? 0.95 : 0.6;
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, 12 * inkK(), [9 * inkK(), 9 * inkK(), 0, 0]); ctx.fill(); }
    else ctx.fillRect(x - w / 2, y - h / 2, w, 12 * inkK());
    ctx.globalAlpha = 1;
    /* 테두리 */
    ctx.strokeStyle = front ? '#e8b93c' : 'rgba(190,180,160,.55)';
    ctx.lineWidth = (front ? 2 : 1.2) * inkK();
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, 9 * inkK()); ctx.stroke(); }
    /* 띠 글자 */
    ctx.font = '900 ' + (7.6 * inkK()).toFixed(1) + 'px Pretendard,"Noto Sans KR",sans-serif';
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(MODE_TAG[r.mode] || '주문', x, y - h / 2 + 6.4 * inkK());
    /* 주문 이름 */
    ctx.font = '900 ' + (front ? 12 : 10) * inkK() / 1 + 'px Pretendard,"Noto Sans KR",sans-serif';
    ctx.fillStyle = front ? '#22314a' : 'rgba(34,49,74,.66)';
    var nm = orderLabel(r);
    if (ctx.measureText(nm).width > w - 12 * inkK()) {
      ctx.font = '900 ' + (front ? 9.5 : 8.2) * inkK() + 'px Pretendard,"Noto Sans KR",sans-serif';
    }
    ctx.fillText(nm, x, y + 4 * inkK());
    /* 아이콘 */
    ctx.font = '700 ' + (9 * inkK()).toFixed(1) + 'px sans-serif';
    ctx.globalAlpha = front ? 1 : 0.6;
    ctx.fillText(MODE_ICON[r.mode] || '', x, y + h / 2 - 7 * inkK());
    ctx.globalAlpha = 1;
    /* 지금 주문 표시 */
    if (front) {
      ctx.fillStyle = '#e0961a';
      ctx.font = '900 ' + (7.4 * inkK()).toFixed(1) + 'px ui-monospace,monospace';
      ctx.fillText('NOW', x, y - h / 2 - 8 * inkK());
    }
    ctx.restore();
  }

  function drawBelt(ctx, t) {
    var W = sc.W, H = sc.H;
    var y0 = H * BELT_Y0, y1 = H * BELT_Y1;
    var pad = W * 0.02;
    ctx.save();
    /* 벨트 상판 */
    var g = gradCache(ctx, 'bt|' + (y0 | 0) + '|' + (y1 | 0), function () {
      var g0 = ctx.createLinearGradient(0, y0, 0, y1);
      g0.addColorStop(0, '#5b6a80');
      g0.addColorStop(0.16, '#46536a');
      g0.addColorStop(1, '#2f394c');
      return g0;
    });
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-pad, y0);
    ctx.lineTo(W + pad, y0);
    ctx.lineTo(W + pad * 2.4, y1);
    ctx.lineTo(-pad * 2.4, y1);
    ctx.closePath();
    ctx.fill();
    /* 상단 레일 */
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    ctx.fillRect(-pad, y0 - 1, W + pad * 2, 2.4);
    ctx.fillStyle = 'rgba(224,163,0,.55)';
    ctx.fillRect(-pad, y0 + 2, W + pad * 2, 1.4);
    /* 트레드(움직이는 홈) — 피버면 빨라진다 */
    var speed = (ST.fever ? 0.19 : 0.11) * (ST.phase === 'judge' ? 2.1 : 1);
    var step = W / 13;
    var off = (t * 0.001 * speed * W) % step;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-pad, y0);
    ctx.lineTo(W + pad, y0);
    ctx.lineTo(W + pad * 2.4, y1);
    ctx.lineTo(-pad * 2.4, y1);
    ctx.closePath();
    ctx.clip();
    for (var x = -step + off; x < W + step; x += step) {
      var kx = (x - W / 2) / (W / 2);
      var topY = y0 + 6, botY = y1 - 2;
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.06 + 0.05 * Math.abs(kx)) + ')';
      ctx.lineWidth = Math.max(3, W * 0.012);
      ctx.beginPath();
      ctx.moveTo(x + kx * W * 0.05, topY);
      ctx.lineTo(x + kx * W * 0.14, botY);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(126,208,246,' + (ST.fever ? 0.28 : 0.14) + ')';
    ctx.lineWidth = 1.6;
    for (var x2 = -step + off * 1.35; x2 < W + step; x2 += step) {
      var kx2 = (x2 - W / 2) / (W / 2);
      ctx.beginPath();
      ctx.moveTo(x2 + kx2 * W * 0.05, y0 + 8);
      ctx.lineTo(x2 + kx2 * W * 0.14, y1 - 2);
      ctx.stroke();
    }
    ctx.restore();
    /* 앞쪽 그림자 */
    var sg = gradCache(ctx, 'bs|' + (H | 0), function () {
      var s0 = ctx.createLinearGradient(0, y0 - H * 0.05, 0, y0 + 2);
      s0.addColorStop(0, 'rgba(60,40,20,0)');
      s0.addColorStop(1, 'rgba(60,40,20,.30)');
      return s0;
    });
    ctx.fillStyle = sg;
    ctx.fillRect(-pad, y0 - H * 0.05, W + pad * 2, H * 0.05 + 2);
    ctx.restore();

    /* 주문 카드 3장 */
    var tw = Math.min(W * 0.215, 104 * inkK()), th = Math.min(H * 0.125, 62 * inkK());
    var slide = sc.beltSlide;
    for (var i = 2; i >= 0; i--) {
      var r = ST.queue[i];
      if (!r) continue;
      var cx = W * (0.235 + i * 0.245) + slide * W * 0.245;
      var cy = y0 + (y1 - y0) * 0.46 - i * H * 0.012;
      var sc2 = 1 - i * 0.09;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(sc2, sc2);
      drawTicket(ctx, r, 0, 0, tw, th, i === 0, t);
      ctx.restore();
    }
    /* 왼쪽 출고구 */
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.font = '900 ' + (7.4 * inkK()).toFixed(1) + 'px ui-monospace,monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('OUT', W * 0.02, y0 + (y1 - y0) * 0.2);
    ctx.restore();
  }

  /* ============================================================ 도장·점수 */
  function drawStamp(ctx, t) {
    var s = sc.stamp;
    if (!s) return;
    var age = t - s.t0;
    if (age > 840) { sc.stamp = null; return; }
    var kIn = age < 120 ? lerp(2.7, 1, easeOut(age / 120)) : 1;
    var a = age < 120 ? 1 : 1 - (age - 120) / 720;
    var cx = sc.ctr.x, cy = sc.ctr.y - sc.rpx * 0.05;
    var ok = s.ok;
    var col = ok ? '11,143,120' : '194,58,85';
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.15);
    ctx.scale(kIn, kIn);
    ctx.globalAlpha = clamp(a, 0, 1);
    /* 충격 링 */
    if (age < 300) {
      var rk = age / 300;
      ctx.strokeStyle = 'rgba(' + col + ',' + (0.55 * (1 - rk)) + ')';
      ctx.lineWidth = 3 * inkK() * (1 - rk);
      ctx.beginPath();
      ctx.arc(0, 0, sc.rpx * (0.4 + rk * 1.1), 0, 6.3);
      ctx.stroke();
    }
    var w = Math.min(sc.W * 0.56, 168 * inkK()), h = w * 0.40;
    ctx.fillStyle = 'rgba(255,255,255,.90)';
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 10 * inkK()); ctx.fill(); }
    else ctx.fillRect(-w / 2, -h / 2, w, h);
    ctx.strokeStyle = 'rgba(' + col + ',1)';
    ctx.lineWidth = 3.4 * inkK();
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 10 * inkK()); ctx.stroke(); }
    else ctx.strokeRect(-w / 2, -h / 2, w, h);
    ctx.lineWidth = 1 * inkK();
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(-w / 2 + 5 * inkK(), -h / 2 + 5 * inkK(), w - 10 * inkK(), h - 10 * inkK(), 6 * inkK()); ctx.stroke(); }
    ctx.fillStyle = 'rgba(' + col + ',1)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 ' + (20 * inkK()).toFixed(1) + 'px Pretendard,"Noto Sans KR",sans-serif';
    ctx.fillText(s.text, 0, -2 * inkK());
    ctx.font = '800 ' + (7.4 * inkK()).toFixed(1) + 'px ui-monospace,monospace';
    ctx.fillText(ok ? (s.note || 'SHIPPED') : 'RETURN', 0, h * 0.28);
    ctx.restore();
    /* 점수 */
    if (ok && s.gain) {
      var p = clamp(age / 620, 0, 1);
      ctx.save();
      ctx.globalAlpha = 1 - p * 0.9;
      ctx.font = '900 ' + (26 * inkK()).toFixed(1) + 'px ui-monospace,monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e08c00';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 4 * inkK();
      ctx.textBaseline = 'middle';
      var ty = cy - h * 0.62 - p * 34 * inkK();
      var txt = '+' + s.gain + (s.mult > 1 ? '  ×' + s.mult : '');
      ctx.strokeText(txt, cx, ty);
      ctx.fillText(txt, cx, ty);
      ctx.restore();
    }
  }

  function spawnParts(n, x, y, kind, spread) {
    for (var i = 0; i < n; i++) {
      var a = rnd(0, Math.PI * 2), sp = rnd(0.35, 1) * (spread || 130);
      sc.parts.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70,
        life: 0, max: rnd(360, 900), kind: kind || 'spark', r: rnd(1, 2.6),
        col: kind === 'drop' ? '116,196,240' : (kind === 'star' ? '255,232,150' : '255,255,255')
      });
    }
  }
  function updateParts(dt) {
    for (var i = sc.parts.length - 1; i >= 0; i--) {
      var p = sc.parts[i];
      p.life += dt;
      if (p.life > p.max) { sc.parts.splice(i, 1); continue; }
      p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000;
      p.vy += (p.kind === 'drop' ? 980 : 520) * dt / 1000;
      p.vx *= 0.985;
    }
    for (var r = sc.ripples.length - 1; r >= 0; r--) {
      sc.ripples[r].life += dt;
      if (sc.ripples[r].life > 900) sc.ripples.splice(r, 1);
    }
  }
  function drawParts(ctx) {
    for (var i = 0; i < sc.parts.length; i++) {
      var p = sc.parts[i], k = 1 - p.life / p.max;
      ctx.fillStyle = 'rgba(' + p.col + ',' + (0.85 * k) + ')';
      if (p.kind === 'drop') {
        ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * 0.75, p.r * 1.35, 0, 0, 6.3); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(0.4, p.r * k), 0, 6.3); ctx.fill();
      }
    }
  }
  function drawFloats(ctx, t) {
    for (var i = sc.floats.length - 1; i >= 0; i--) {
      var f = sc.floats[i], p = (t - f.t0) / 900;
      if (p > 1) { sc.floats.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = 1 - p;
      ctx.font = '900 ' + (13 * inkK()).toFixed(1) + 'px Pretendard,"Noto Sans KR",sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = f.col || '#0b9d7a';
      ctx.textBaseline = 'middle';
      ctx.fillText(f.txt, f.x, f.y - p * 40 * inkK());
      ctx.restore();
    }
  }

  /* ============================================================ 타이틀 아트 */
  var TCV = null, TX = null, TW = 0, TH = 0, TSHELF = null;

  /* 타이틀 뒤쪽 선반(흐린 병·공구) — blur 필터가 매 프레임 비싸므로 크기별로 한 번만 그려 둔다 */
  function buildTitleShelf(dpr) {
    var cv = document.createElement('canvas');
    cv.width = Math.round(TW * dpr); cv.height = Math.round(TH * dpr);
    var c = cv.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.save();
    c.filter = 'blur(2.5px)';
    var sy = TH * 0.13;
    c.fillStyle = 'rgba(206,164,112,.28)';
    c.fillRect(TW * 0.02, sy, TW * 0.96, TH * 0.008);
    [[0.12, 0.05, 0.07], [0.22, 0.04, 0.05], [0.80, 0.045, 0.062], [0.90, 0.055, 0.072]].forEach(function (j, i) {
      var x = TW * j[0], w = TW * j[1], hh = TH * j[2];
      c.fillStyle = ['rgba(126,196,214,.45)', 'rgba(240,180,150,.45)', 'rgba(186,176,232,.42)', 'rgba(255,206,120,.45)'][i % 4];
      c.beginPath();
      if (c.roundRect) c.roundRect(x - w / 2, sy - hh, w, hh, w * 0.3); else c.rect(x - w / 2, sy - hh, w, hh);
      c.fill();
    });
    c.restore();
    cv._w = TW; cv._h = TH;
    return cv;
  }

  /* 실루엣 한 장 + 그라데이션 + 광택 — 면을 겹쳐 칠하지 않아 밴딩이 없다 */
  function glassFill(ctx, points, col) {
    var h = R.hullPoints(points);
    if (!R.pathPoly(ctx, h)) return null;
    var minY = 1e9, maxY = -1e9, minX = 1e9, maxX = -1e9;
    h.forEach(function (p) {
      if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1];
      if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0];
    });
    var c0 = 'rgba(' + (col[0] | 0) + ',' + (col[1] | 0) + ',' + (col[2] | 0) + ',';
    var kq = (col[0] | 0) + ',' + (col[1] | 0) + ',' + (col[2] | 0) + '|' + Math.round(minY / 4) + '|' + Math.round(maxY / 4);
    var g = gradCache(ctx, 'gf|' + kq, function () {
      var gg = ctx.createLinearGradient(0, minY, 0, maxY);
      gg.addColorStop(0, 'rgba(255,255,255,.95)');
      gg.addColorStop(0.18, c0 + '.86)');
      gg.addColorStop(0.58, c0 + '.74)');
      gg.addColorStop(1, 'rgba(' + (col[0] * 0.58 | 0) + ',' + (col[1] * 0.58 | 0) + ',' + (col[2] * 0.58 | 0) + ',.9)');
      return gg;
    });
    ctx.fillStyle = g;
    ctx.fill();
    ctx.save();
    ctx.clip();
    var w = Math.max(2, maxX - minX), hh = Math.max(2, maxY - minY);
    var rq = kq + '|' + Math.round(minX / 4) + '|' + Math.round(maxX / 4);
    var rg = gradCache(ctx, 'gr|' + rq, function () {
      var r0 = ctx.createRadialGradient(minX + w * 0.30, minY + hh * 0.22, 1, minX + w * 0.30, minY + hh * 0.22, Math.max(w, hh) * 0.6);
      r0.addColorStop(0, 'rgba(255,255,255,.78)');
      r0.addColorStop(0.45, 'rgba(255,255,255,.18)');
      r0.addColorStop(1, 'rgba(255,255,255,0)');
      return r0;
    });
    ctx.fillStyle = rg;
    ctx.fillRect(minX, minY, w, hh);
    ctx.restore();
    return { h: h, w: w, hh: hh, minX: minX, minY: minY };
  }

  function stillShadow(ctx, cx, by, rpx) {
    ctx.save();
    ctx.beginPath();
    var pts = [], n = 30;
    for (var i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2;
      var q = R.proj(R.v3(Math.cos(a) * 1.02, 0, Math.sin(a) * 1.02));
      pts.push(q);
    }
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    var g = gradCache(ctx, 'ssh|' + (cx | 0) + '|' + (by | 0) + '|' + (rpx | 0), function () {
      var g0 = ctx.createRadialGradient(cx, by, 1, cx, by, rpx * 1.35);
      g0.addColorStop(0, 'rgba(110,72,36,.30)');
      g0.addColorStop(0.6, 'rgba(110,72,36,.12)');
      g0.addColorStop(1, 'rgba(110,72,36,0)');
      return g0;
    });
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }

  function drawTitleArt(t) {
    if (!TCV) { TCV = $('cv-title'); if (!TCV) return; TX = TCV.getContext('2d'); }
    var r = TCV.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var dpr = Math.min(2, global.devicePixelRatio || 1);
    if (Math.round(r.width) !== TW || Math.round(r.height) !== TH) {
      TW = Math.round(r.width); TH = Math.round(r.height);
      TCV.width = Math.round(TW * dpr); TCV.height = Math.round(TH * dpr);
      TX.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    var ctx = TX;
    ctx.clearRect(0, 0, TW, TH);

    /* 1) 공방 배경 */
    var g = gradCache(ctx, 'tbg|' + TW + '|' + TH, function () {
      var g0 = ctx.createLinearGradient(0, 0, 0, TH);
      g0.addColorStop(0, '#fff9ec'); g0.addColorStop(0.5, '#ffeed6'); g0.addColorStop(1, '#f4dcb9');
      return g0;
    });
    ctx.fillStyle = g; ctx.fillRect(0, 0, TW, TH);
    var lamp = gradCache(ctx, 'tlamp|' + TW + '|' + TH, function () {
      var l0 = ctx.createRadialGradient(TW * 0.5, -TH * 0.12, 2, TW * 0.5, -TH * 0.12, TH * 0.9);
      l0.addColorStop(0, 'rgba(255,247,214,.95)'); l0.addColorStop(1, 'rgba(255,247,214,0)');
      return l0;
    });
    ctx.fillStyle = lamp; ctx.fillRect(0, 0, TW, TH);
    /* 뒤쪽 선반 — 크기별 사전 렌더 층 */
    if (!TSHELF || TSHELF._w !== TW || TSHELF._h !== TH) TSHELF = buildTitleShelf(dpr);
    ctx.drawImage(TSHELF, 0, 0, TW, TH);

    /* 2) 작업대 + 벨트 */
    var deck = TH * 0.60;
    var dg = gradCache(ctx, 'tdeck|' + TW + '|' + TH, function () {
      var d0 = ctx.createLinearGradient(0, deck, 0, TH);
      d0.addColorStop(0, '#e9bd8c'); d0.addColorStop(0.35, '#d9a774'); d0.addColorStop(1, '#b8834f');
      return d0;
    });
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.moveTo(-TW * 0.06, deck); ctx.lineTo(TW * 1.06, deck);
    ctx.lineTo(TW * 1.12, TH * 1.02); ctx.lineTo(-TW * 0.12, TH * 1.02);
    ctx.closePath(); ctx.fill();

    var by = TH * 0.755;
    var bg2 = gradCache(ctx, 'tbel|' + TW + '|' + TH, function () {
      var b0 = ctx.createLinearGradient(0, by, 0, TH);
      b0.addColorStop(0, '#5b6a80'); b0.addColorStop(0.18, '#46536a'); b0.addColorStop(1, '#2f394c');
      return b0;
    });
    ctx.fillStyle = bg2;
    ctx.beginPath();
    ctx.moveTo(-TW * 0.05, by); ctx.lineTo(TW * 1.05, by);
    ctx.lineTo(TW * 1.10, TH * 1.02); ctx.lineTo(-TW * 0.10, TH * 1.02);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(224,163,0,.55)';
    ctx.fillRect(-TW * 0.05, by + 1, TW * 1.1, 1.6);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-TW * 0.05, by); ctx.lineTo(TW * 1.05, by);
    ctx.lineTo(TW * 1.10, TH * 1.02); ctx.lineTo(-TW * 0.10, TH * 1.02);
    ctx.closePath(); ctx.clip();
    var step = TW / 9, off = (t * 0.001 * TW * 0.02) % step;
    for (var k = -step + off; k < TW + step; k += step) {
      ctx.strokeStyle = 'rgba(255,255,255,.07)';
      ctx.lineWidth = TW * 0.014;
      ctx.beginPath();
      ctx.moveTo(k, by + 5); ctx.lineTo(k + TW * 0.035, TH);
      ctx.stroke();
    }
    ctx.restore();
    /* 벨트 위 주문 카드 두 장 */
    [[0.24, '돌리기', '#2f9fe0', '원뿔'], [0.62, '단면', '#e0961a', '육각형']].forEach(function (tk, i) {
      var cx = TW * tk[0], cy = by + TH * 0.10, w = TW * 0.24, h = TH * 0.115;
      ctx.save();
      ctx.fillStyle = 'rgba(20,30,45,.22)';
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(cx - w / 2 + 2, cy - h / 2 + 3, w, h, 8); ctx.fill(); }
      ctx.fillStyle = '#fffcf2';
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 8); ctx.fill(); }
      ctx.fillStyle = tk[2];
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(cx - w / 2, cy - h / 2, w, h * 0.26, [8, 8, 0, 0]); ctx.fill(); }
      ctx.strokeStyle = '#e8b93c'; ctx.lineWidth = 1.6;
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 8); ctx.stroke(); }
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '900 ' + (TW * 0.021).toFixed(1) + 'px Pretendard,"Noto Sans KR",sans-serif';
      ctx.fillText(tk[1], cx, cy - h / 2 + h * 0.13);
      ctx.fillStyle = '#22314a';
      ctx.font = '900 ' + (TW * 0.030).toFixed(1) + 'px Pretendard,"Noto Sans KR",sans-serif';
      ctx.fillText(tk[3], cx, cy + h * 0.14);
      ctx.restore();
    });

    var save = { s: R.CAM.s, cx: R.CAM.cx, cy: R.CAM.cy, yaw: R.CAM.yaw, pitch: R.CAM.pitch };
    R.CAM.yaw = -0.44; R.CAM.pitch = 0.34;

    /* 3) 회전 중인 원뿔 — 주인공 */
    var coneMesh = R.revMeshOf('cone');
    R.fitView(coneMesh, TW, TH, 0.26, 0.03, 0.44, 0.50);
    var cc = R.proj(R.v3(0, 0, 0));
    var crx = R.proj(R.v3(1, 0, 0));
    var crpx = Math.max(10, Math.hypot(crx.x - cc.x, crx.y - cc.y));
    stillShadow(ctx, cc.x, R.proj(R.v3(0, -1, 0)).y, crpx);
    var ang = 0.55 * Math.PI + Math.sin(t * 0.0008) * 0.5;
    var part = R.meshRev('cone', 0, ang, 34, true);
    if (glassFill(ctx, part.points, R.PAL.cone)) {
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = 'rgba(196,110,60,.85)'; ctx.lineWidth = 1.5; ctx.stroke();
    }
    /* 현재 각도의 평면도형 — 아크릴 판 */
    var poly = R.profilePoly('cone', ang).map(R.proj);
    ctx.beginPath();
    ctx.moveTo(poly[0].x, poly[0].y);
    for (var q = 1; q < poly.length; q++) ctx.lineTo(poly[q].x, poly[q].y);
    ctx.closePath();
    var pg = gradCache(ctx, 'tpg|' + Math.round(poly[0].y / 4) + '|' + Math.round((poly[2] ? poly[2].y : poly[0].y) / 4), function () {
      var p0 = ctx.createLinearGradient(0, poly[0].y, 0, poly[2] ? poly[2].y : poly[0].y);
      p0.addColorStop(0, 'rgba(255,255,255,.92)');
      p0.addColorStop(1, 'rgba(255,170,120,.72)');
      return p0;
    });
    ctx.fillStyle = pg; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.strokeStyle = 'rgba(196,110,60,.9)'; ctx.lineWidth = 1.2; ctx.stroke();

    /* 4) 원기둥 + 물 (왼쪽 아래) */
    var cyl = R.meshOf('cylinder');
    R.fitView(cyl, TW, TH, -0.03, 0.40, 0.30, 0.24);
    var cc2 = R.proj(R.v3(0, 0, 0));
    var c2r = R.proj(R.v3(1, 0, 0));
    var c2px = Math.max(8, Math.hypot(c2r.x - cc2.x, c2r.y - cc2.y));
    stillShadow(ctx, cc2.x, R.proj(R.v3(0, -1, 0)).y, c2px);
    var wm = R.waterMesh('cylinder', 0.64);
    if (wm) {
      var wh = R.hullPoints(wm.points);
      if (R.pathPoly(ctx, wh)) {
        var wy0 = R.proj(R.v3(0, 1, 0)).y, wy1 = R.proj(R.v3(0, -1, 0)).y;
        var wg = gradCache(ctx, 'twg|' + TW + '|' + TH, function () {
          var w0 = ctx.createLinearGradient(0, wy0, 0, wy1);
          w0.addColorStop(0, 'rgba(150,220,250,.92)');
          w0.addColorStop(1, 'rgba(46,140,205,.95)');
          return w0;
        });
        ctx.fillStyle = wg; ctx.fill();
      }
    }
    if (glassFill(ctx, cyl.points, R.PAL.cylinder)) {
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.strokeStyle = 'rgba(56,116,152,.55)'; ctx.lineWidth = 1.3; ctx.stroke();
    }
    R.surfaceRing(ctx, R.waterLevelY(0.64, 'cylinder'), 0.99, t, 'rgba(255,255,255,.9)', 1.4);

    /* 5) 구 (오른쪽) */
    var sph = R.meshOf('sphere');
    R.fitView(sph, TW, TH, 0.68, 0.24, 0.32, 0.26);
    var cc3 = R.proj(R.v3(0, 0, 0));
    var c3r = R.proj(R.v3(1, 0, 0));
    var c3px = Math.max(8, Math.hypot(c3r.x - cc3.x, c3r.y - cc3.y));
    stillShadow(ctx, cc3.x, R.proj(R.v3(0, -1.06, 0)).y, c3px);
    if (glassFill(ctx, sph.points, R.PAL.sphere)) {
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2.6; ctx.stroke();
      ctx.strokeStyle = 'rgba(34,112,88,.55)'; ctx.lineWidth = 1.3; ctx.stroke();
    }

    /* 6) 반짝이 + 비네트 */
    for (var i = 0; i < 18; i++) {
      var ph = i * 1.7, al = 0.22 + 0.5 * Math.abs(Math.sin(t * 0.0022 + ph));
      var sx = TW * (0.08 + ((i * 37) % 100) / 100 * 0.84);
      var sy2 = TH * (0.06 + ((i * 53) % 100) / 100 * 0.6);
      ctx.fillStyle = 'rgba(255,238,170,' + al + ')';
      ctx.beginPath(); ctx.arc(sx, sy2, 1.1 + (i % 3) * 0.6, 0, 6.3); ctx.fill();
    }
    var vg = gradCache(ctx, 'tvg|' + TW + '|' + TH, function () {
      var v0 = ctx.createRadialGradient(TW / 2, TH * 0.44, TW * 0.34, TW / 2, TH * 0.44, TW * 0.84);
      v0.addColorStop(0, 'rgba(120,80,40,0)'); v0.addColorStop(1, 'rgba(96,62,28,.20)');
      return v0;
    });
    ctx.fillStyle = vg; ctx.fillRect(0, 0, TW, TH);

    R.CAM.s = save.s; R.CAM.cx = save.cx; R.CAM.cy = save.cy; R.CAM.yaw = save.yaw; R.CAM.pitch = save.pitch;
  }

  /* ==================================================== 오개념 다이어그램 */
  function drawDiag(cvs, d) {
    if (!cvs) return;
    var w = cvs.clientWidth || 74, h = cvs.clientHeight || 56;
    var dpr = Math.min(2, global.devicePixelRatio || 1);
    cvs.width = Math.round(w * dpr); cvs.height = Math.round(h * dpr);
    var ctx = cvs.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    if (d.kind === 'cut') {
      var s = Math.min(w * 0.19, h * 0.3);
      ctx.strokeStyle = '#e2576f'; ctx.fillStyle = 'rgba(255,190,200,.35)'; ctx.lineWidth = 1.3;
      R.shapePath(ctx, d.got, w * 0.26, h * 0.46, s); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#b33049'; ctx.font = '700 7px Pretendard,sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('낸 단면', w * 0.26, h * 0.88);
      ctx.strokeStyle = '#0b9d7a'; ctx.fillStyle = 'rgba(150,235,205,.35)'; ctx.lineWidth = 1.3;
      R.shapePath(ctx, d.target, w * 0.70, h * 0.46, s); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0b7d63';
      ctx.fillText('주문', w * 0.70, h * 0.88);
      ctx.font = '800 9px Pretendard,sans-serif'; ctx.fillStyle = '#c8d4e0'; ctx.fillText('→', w * 0.48, h * 0.5);
    } else if (d.kind === 'spin') {
      var s2 = Math.min(w * 0.2, h * 0.32), narrow = w < 86;
      ctx.strokeStyle = '#e2576f'; ctx.fillStyle = 'rgba(255,190,200,.35)'; ctx.lineWidth = 1.3;
      R.shapePath(ctx, d.got, w * 0.24, h * 0.44, s2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#b33049'; ctx.font = '700 ' + (narrow ? 6.2 : 7) + 'px Pretendard,sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('돌린 도형', w * (narrow ? 0.22 : 0.24), h * 0.9);
      ctx.strokeStyle = '#0b9d7a'; ctx.fillStyle = 'rgba(150,235,205,.35)'; ctx.lineWidth = 1.3;
      R.shapePath(ctx, d.want, w * 0.72, h * 0.44, s2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#0b7d63';
      ctx.fillText(narrow ? '필요 도형' : '필요한 도형', w * (narrow ? 0.76 : 0.72), h * 0.9);
      ctx.font = '800 9px Pretendard,sans-serif'; ctx.fillStyle = '#c8d4e0'; ctx.fillText('→', w * 0.48, h * 0.48);
    } else if (d.kind === 'ratio') {
      /* 좁은 다이어그램(60~74px)에서도 '뿔 1 구 2 기둥 3'이 겹치지 않게 이름은 위, 숫자는 아래로 나눠 적는다 */
      var vals = [1, 2, 3], names = ['뿔', '구', '기둥'];
      var fszR = w < 66 ? 6.4 : 7;
      ctx.font = '700 ' + fszR + 'px Pretendard,sans-serif'; ctx.textAlign = 'center';
      var topR = fszR + 2, botR = fszR + 3;
      for (var i = 0; i < 3; i++) {
        var bh = Math.max(3, (h - topR - botR) * vals[i] / 3);
        var bx = w * (0.07 + i * 0.31), bw = w * 0.18;
        ctx.fillStyle = ['#ffb080', '#6edcba', '#8cd0f0'][i];
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(bx, h - botR - bh, bw, bh, 3); else ctx.rect(bx, h - botR - bh, bw, bh);
        ctx.fill();
        ctx.fillStyle = '#6b7d92';
        ctx.fillText(names[i], bx + bw / 2, fszR + 1);
        ctx.fillText(String(vals[i]), bx + bw / 2, h - 1);
      }
    } else if (d.kind === 'base') {
      /* 이름(위·아래)과 '밑면 N개'를 위아래 두 줄로 나눠 겹침을 없앤다 */
      var narrowB = w < 66;
      var fszB = narrowB ? 6.6 : 7.2;
      var s3 = Math.min(w * 0.15, h * 0.24);
      var lxb = w * (narrowB ? 0.25 : 0.26), rxb = w * (narrowB ? 0.75 : 0.72);
      ctx.font = '700 ' + fszB + 'px Pretendard,sans-serif'; ctx.textAlign = 'center';
      ctx.strokeStyle = '#59b6e8'; ctx.fillStyle = 'rgba(150,215,245,.4)'; ctx.lineWidth = 1.2;
      R.shapePath(ctx, 'circle', lxb, h * 0.38, s3); ctx.fill(); ctx.stroke();
      R.shapePath(ctx, 'circle', lxb, h * 0.68, s3 * 0.7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#e0a300'; ctx.fillStyle = 'rgba(255,225,150,.45)';
      R.shapePath(ctx, 'circle', rxb, h * 0.53, s3 * 0.9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2b6f96';
      ctx.fillText('원기둥', lxb, fszB + 1); ctx.fillText('밑면 2개', lxb, h - 1);
      ctx.fillStyle = '#a06f00';
      ctx.fillText('원뿔', rxb, fszB + 1); ctx.fillText('밑면 1개', rxb, h - 1);
    } else if (d.kind === 'diam') {
      ctx.strokeStyle = '#8f7be8'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(w * 0.34, h * 0.46, Math.min(w * 0.2, h * 0.32), 0, 6.3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(w * 0.34 - w * 0.2, h * 0.46); ctx.lineTo(w * 0.34 + w * 0.2, h * 0.46); ctx.stroke();
      ctx.fillStyle = '#6b5bb8'; ctx.font = '700 7.5px Pretendard,sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('지름 4', w * 0.34, h * 0.9);
      ctx.fillStyle = '#e0a300';
      ctx.fillText('반지름 2', w * 0.74, h * 0.5);
      ctx.strokeStyle = '#e0a300';
      ctx.beginPath(); ctx.moveTo(w * 0.6, h * 0.46); ctx.lineTo(w * 0.9, h * 0.46); ctx.stroke();
    }
  }

  /* ================================================================ 흐름 */
  /* ---------------------------------------------------------------- 난이도 칩
     타이틀에서만 바꿉니다. 직접 고른 단계는 세이브(level·levelPicked)에 남고,
     기본 진입은 항상 1단계(쉬움)다.
     왜 applySaveLevel을 쓰는가: level 값과 STAGES 목록이 따로 놀면
     HUD 배지와 실제 주문이 어긋나므로 한 곳에서 둘을 같이 바꿔다. */
  function refreshDiffUI() {
    var note = diffNoteText();
    $$('#diff-pick .dp-chip').forEach(function (b) {
      var on = (+b.getAttribute('data-level')) === level;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      b.setAttribute('tabindex', on ? '0' : '-1');
    });
    var dp = $('diff-pick');
    if (dp) dp.setAttribute('data-level', String(level));
    var dn = $('diff-note');
    if (dn) dn.textContent = note;
    var hl = $('help-level');
    if (hl) hl.textContent = helpLevelText();
    var hv = $('hud-lv');
    if (hv) {
      hv.textContent = levelInfo().name;
      hv.title = levelInfo().name + '(' + levelInfo().tag + ') — ' + note;
      hv.className = 'hud-lv lv' + level;
    }
  }
  function setLevel(next, quiet) {
    next = next === 2 ? 2 : 1;
    if (!quiet) { ST.save.level = next; ST.save.levelPicked = true; writeSave(); }
    level = next;
    STAGES = stagesForLevel(level);
    refreshDiffUI();
    /* 타이틀에서 단계를 바꾸면 기록 줄·이어하기도 그 단계 기준으로 다시 그린다 */
    if (!quiet && ST.screen === 'title') goTitle();
    if (!quiet) toast(levelInfo().name + ' · ' + levelInfo().tag + ' — ' + diffNoteText());
  }

  function goTitle() {
    if (ST.paused) closePause();
    ST.timer = null;
    ST.round = null;
    ST.phase = 'idle';
    ST.ending = false;
    /* 피버 상태로 나가기를 해도 다음 판 첫 주문에 FEVER 배지·노란 비네트가 남지 않게 */
    resetFever();
    var st = progStage();
    var cb0 = curBest();
    /* 전 구간을 완주한 단계에서는 '이어하기'가 갈 곳이 없다 — 예전에는 stageLv=7을
       마지막 스테이지(⑥)로 잘라 boss만 다시 열었다. 완주한 단계는 이어하기를 숨기고
       [공방 가동]으로 처음부터 다시 도전한다(형제 단원 규칙). */
    var clearedAll = progCleared();
    /* '이어하기'는 수업 진행(다음 스테이지 또는 수업 등급 기록)이 있을 때만 —
       무한 벨트 기록만 있는 기기에서도 버튼이 뜨곤 눌러도 1스테이지(튜토리얼)로 갔다 */
    var started = !clearedAll && (st > 1 || (cb0.grade && cb0.grade !== '-'));
    $('btn-continue').style.display = started ? '' : 'none';
    var bits = [];
    if (cb0.grade && cb0.grade !== '-') bits.push('수업 ' + esc(String(cb0.grade)) + '등급');
    /* R9: 0점으로 끝난 판도 기록이다(taPlayed·endlessPlayed) — 60초를 채웠는데 '아직 기록이 없어요'로 보이지 않게 */
    if ((ST.save.best.ta || 0) > 0 || ST.save.best.taPlayed) bits.push('60초 ' + fmtN(ST.save.best.ta) + '점');
    if ((ST.save.best.endless || 0) > 0 || ST.save.best.endlessPlayed) bits.push('무한 ' + fmtN(ST.save.best.endless) + '점');
    /* ①만 깨고 멈춘 기기에도 진행도(이어하기)가 있는데 "아직 기록이 없어요"라고
       보이던 것 — 점수 기록이 없어도 진행 중인 스테이지를 알려 준다 */
    var lvNow = levelInfo().name;
    var bestLine;
    if (bits.length) bestLine = lvNow + ' 기록 · <b>' + bits.join(' · ') + '</b>';
    else if (progCleared()) bestLine = lvNow + ' 전 구간 클리어 — <b>다시 플레이로 기록에 도전</b>';
    else if (st > 1) {
      var ns = STAGES[Math.min(st - 1, STAGES.length - 1)];
      bestLine = lvNow + ' 진행 중 — <b>' + ns.badge + ' ' + esc(ns.name.replace(/^[^·]*·\s*/, '')) + '</b>부터 이어서';
    } else bestLine = '아직 기록이 없어요 — 한 판 돌려 볼까요?';
    $('title-best').innerHTML = bestLine;
    $('record-ribbon').classList.remove('on');
    refreshDiffUI();
    show('title');
    drawTitleArt(now());
  }

  function startLesson(resume) {
    ST.mode = 'lesson';
    ST.ending = false;
    ST.bestDone = false; ST.bestNew = false;   /* 새 판 — 최종 기록 확정을 다시 한다 */
    ST.timer = null;   /* 피버·판정 대기 중 나갔다 새로 시작할 때 이전 예약 타이머가 다음 판에 끼어들지 않게 */
    resetFever();
    ST.pauseMs = 0; ST.skipMs = 0;
    ST.stats = { orders: 0, shipped: 0, firstTry: 0, attempts: 0, correct: 0, misses: {}, perStage: [], startedAt: now(), endedAt: 0 };
    ST.stageIdx = resume ? clamp(progStage() - 1, 0, STAGES.length - 1) : 0;
    /* R8: 이어하기로 ②부터 시작해도 앞서 깬 스테이지들의 걸린 시간이 이어지게 */
    ST.priorMs = (resume && ST.stageIdx > 0) ? Math.max(0, Math.min(ELAPSED_CAP, +ST.save.elapsedLv[lvKey()] || 0)) : 0;
    ST.score = 0; ST.combo = 0; ST.bestCombo = 0; ST.shipped = 0;
    openIntro();
  }

  function openIntro() {
    var st = STAGES[ST.stageIdx];
    $('intro-badge').textContent = st.badge;
    $('intro-name').textContent = st.name;
    $('intro-concept').innerHTML = st.concept;
    $('intro-text').innerHTML = st.intro;
    $('intro-tip').innerHTML = st.tip;
    $('intro-rounds').textContent = levelInfo().name + '(' + levelInfo().tag + ') · ' + st.rounds.length + '주문 · ' + (st.minutes || '3분');
    $('intro-step').textContent = (ST.stageIdx + 1) + ' / ' + STAGES.length;
    var dots = '';
    STAGES.forEach(function (s, i) {
      dots += '<span class="idot' + (i < ST.stageIdx ? ' done' : (i === ST.stageIdx ? ' on' : '')) + '"></span>';
    });
    $('intro-dots').innerHTML = dots;
    $('btn-intro-go').textContent = ST.stageIdx === 0 ? '튜토리얼 가동' : '스테이지 가동';
    show('intro');
  }

  function beginStage() {
    var st = STAGES[ST.stageIdx];
    ST.ending = false;
    /* 일시정지 [이 스테이지 처음부터] — 판정 대기(nextOrder)·절단 대기(revealSlice) 중에
       다시 시작하면 예약된 타이머가 새 스테이지의 1번 주문에 그대로 실행돼
       주문을 건너뛰거나 엉뚱한 오답으로 판정했다. 다시 시작할 때 예약 타이머를 비운다. */
    ST.timer = null;
    ST.rounds = st.rounds.slice();
    ST.roundIdx = 0; ST.gen = {};
    ST.stageStart = { score: ST.score, bestCombo: ST.bestCombo, stats: clone(ST.stats), shipped: ST.shipped, t0: now(), pause0: ST.pauseMs || 0 };
    var ps = ST.stats.perStage.filter(function (p) { return p.idx === ST.stageIdx; })[0];
    if (!ps) {
      ps = { idx: ST.stageIdx, badge: st.badge, name: st.name.replace(/^[^·]*·\s*/, ''), total: ST.rounds.length, firstTry: 0, shipped: 0 };
      ST.stats.perStage.push(ps);
    }
    ST.queue = []; ST.gen = {};
    fillQueue();
    show('play');
    global.requestAnimationFrame(function () { sizeCabinet(); arriveOrder(); });
  }

  /* --------------------------------------------------------- 주문 큐 관리 */
  function orderAt(k) {
    if (ST.mode === 'lesson' || ST.mode === 'challenge') return ST.rounds[k] || null;
    if (!ST.gen[k]) ST.gen[k] = makeQuickRound();
    return ST.gen[k];
  }
  function fillQueue() {
    var q = [];
    for (var i = 0; i < 3; i++) {
      var r = orderAt(ST.roundIdx + i);
      if (r) q.push(r);
    }
    ST.queue = q;
  }

  function arriveOrder() {
    if (ST.screen !== 'play') return;
    if (!ST.queue.length) { fillQueue(); }
    var r = ST.round = ST.queue[0];
    if (!r) { stageClear(); return; }
    ST.phase = 'work';
    ST.ending = false;
    ST.lastAdvAt = now();
    ST.tries = 0; ST.sel = 0; ST.cupCount = 0;
    if (r.cuts) r.cuts = shuffle(r.cuts);
    if (r.planes) r.planes = shuffle(r.planes);
    sc.auto = null;
    ST.pieces = {};
    (r.pieces || []).forEach(function (p) { ST.pieces[p.type] = 0; });
    ST.coeff = 0; ST.areaOpts = null;
    ST.gMax = gaugeMax(); ST.g = ST.gMax;
    sc.arriveAt = now(); sc.beltSlide = 1;
    A.arrive();
    sc.hintDone = sc.hintDone && ST.stats.orders > 2;
    $('prompt').innerHTML = '<span class="ordno">#' + pad2(ST.stats.orders + 1) + '</span>' + (r.prompt || '');
    var badge = ST.mode === 'lesson' ? STAGES[ST.stageIdx].badge
      : (ST.mode === 'endless' ? '∞' : (ST.mode === 'timeattack' ? '⏱' : '★'));
    var nm = ST.mode === 'lesson' ? STAGES[ST.stageIdx].name
      : (ST.mode === 'endless' ? '무한 벨트' : (ST.mode === 'timeattack' ? '60초 러시' : '함정 러시'));
    $('hud-badge').textContent = badge;
    $('hud-name').textContent = nm;
    refreshDiffUI();
    renderControls();
    setFeedback('');
    $('cup-meter').classList.toggle('on', r.mode === 'pour');
    /* 스핀은 게이지(돌려!), 전개도는 캔버스 안 안내판이 같은 말을 이미 띄우므로
       겹치지 않게 DOM 힌트는 단면·붓기에서만 띄운다. */
    var hint = $('swipe-hint');
    var hintTxt = hint.querySelector('em');
    var hintMode = (r.mode === 'slice' || r.mode === 'pour');
    hint.classList.toggle('hide', !!sc.hintDone || !hintMode);
    if (hintTxt) hintTxt.textContent = r.mode === 'spin' ? '도형을 좌우로 문질러 돌려라'
      : (r.mode === 'slice' ? '도형 위를 쓸어 베세요' : (r.mode === 'pour' ? '꾹 누르면 물이 나와요' : '조각을 맞춰 접으세요'));
    $('timerbar').classList.toggle('on', ST.gMax > 0 || ST.mode === 'timeattack');
    var wbl = document.querySelector('.workbar .wb-lb');
    if (wbl) wbl.textContent = ST.gMax > 0 ? '작업' : '러시';
    ST.stats.orders++;
    sizeCabinet();
    buildScene(r);
    renderDots();
    updateHud(); renderTarget(); updateMeter(); renderSide();
    document.body.classList.remove('is-result');
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function gaugeMax() {
    if (ST.mode === 'timeattack') return 0;
    var st = STAGES[ST.stageIdx] || STAGES[0];
    var base;
    if (ST.mode === 'lesson') base = st.tutorial ? 26000 : (st.boss ? 15000 : 20000);
    else if (ST.mode === 'challenge') base = 13000;
    else base = Math.max(8000, 16000 - ST.roundIdx * 700);
    /* 1단계(쉬움)는 주문마다 작업 시간을 1.5배로 준다 */
    return Math.round(base * timeK());
  }

  function nextOrder() {
    if (ST.screen !== 'play') return;
    if (ST.ending) return;   /* 함정 러시 오답·목숨 0 — 결과로 가는 중에는 Enter로 건너뛰지 않는다 */
    ST.timer = null;
    ST.lastAdvAt = now();   /* 이 직후의 Enter·Space 연타로 다음 주문이 바로 제출되지 않게 */
    if (ST.mode === 'timeattack' && ST.taDone) return;
    if ((ST.mode === 'endless' || ST.mode === 'challenge') && ST.lives <= 0) {
      if (ST.mode === 'endless') endlessEnd(); else challengeEnd(false);
      return;
    }
    if (ST.mode === 'lesson') {
      if (ST.roundIdx >= ST.rounds.length - 1) { stageClear(); return; }
    }
    if (ST.mode === 'challenge' && ST.roundIdx >= ST.rounds.length - 1) { challengeEnd(true); return; }
    ST.roundIdx++;
    fillQueue();
    if (!ST.queue.length) { stageClear(); return; }
    arriveOrder();
  }

  /* ------------------------------------------------------------ 모드 시작 */
  function resetFever() {
    ST.fever = false;
    var fb = $('fever-badge'); if (fb) fb.classList.remove('on');
    document.body.classList.remove('fever');
  }
  function startTimeAttack() {
    ST.mode = 'timeattack';
    ST.stageIdx = 0;
    ST.ending = false; resetFever();
    ST.timer = null;   /* 일시정지 [이 모드 처음부터] 직전에 남은 예약 타이머가 새 판에 실행되지 않게 */
    ST.pauseMs = 0; ST.priorMs = 0; ST.skipMs = 0;
    ST.stats = { orders: 0, shipped: 0, firstTry: 0, attempts: 0, correct: 0, misses: {}, perStage: [], startedAt: now(), endedAt: 0 };
    ST.score = 0; ST.combo = 0; ST.bestCombo = 0; ST.lives = 0; ST.shipped = 0;
    ST.roundIdx = 0; ST.gen = {}; ST.taDone = false;
    ST.tl = 60000; ST.tlMax = 60000;
    /* 60초는 벽시계(performance.now 기준 마감 시각)로 잰다 — 프레임이 느린 기기에서도 실제 60초.
       시작 유예(TA_GRACE)를 taEnd에 더해 두어 화면 전환·첫 주문을 읽는 동안은 시계가 줄지 않고,
       표시는 60초로 잘라 보여 준다 */
    ST.taEnd = now() + Math.round(TA_GRACE * 1000) + 60000; ST.taPauseAt = 0; ST.lastSec = 99;
    ST.lastReport = 'ta';
    fillQueue();
    show('play');
    global.requestAnimationFrame(function () { sizeCabinet(); arriveOrder(); toast('60초! 빠르게 출고하라'); });
  }
  function startEndless() {
    ST.mode = 'endless';
    ST.stageIdx = 0;
    ST.ending = false; resetFever();
    ST.timer = null;
    ST.pauseMs = 0; ST.priorMs = 0; ST.skipMs = 0;
    ST.stats = { orders: 0, shipped: 0, firstTry: 0, attempts: 0, correct: 0, misses: {}, perStage: [], startedAt: now(), endedAt: 0 };
    ST.score = 0; ST.combo = 0; ST.bestCombo = 0; ST.lives = 3; ST.shipped = 0;
    ST.roundIdx = 0; ST.gen = {};
    ST.lastReport = 'endless';
    fillQueue();
    show('play');
    global.requestAnimationFrame(function () { sizeCabinet(); arriveOrder(); toast('콤보를 이어라 · 목숨 3개'); });
  }
  function startChallenge() {
    ST.mode = 'challenge';
    ST.stageIdx = STAGES.length - 1;
    ST.ending = false; resetFever();
    ST.timer = null;
    ST.pauseMs = 0; ST.priorMs = 0; ST.skipMs = 0;
    ST.stats = { orders: 0, shipped: 0, firstTry: 0, attempts: 0, correct: 0, misses: {}, perStage: [], startedAt: now(), endedAt: 0 };
    ST.score = 0; ST.combo = 0; ST.bestCombo = 0; ST.lives = 1; ST.shipped = 0;
    var boss = STAGES[STAGES.length - 1].rounds;
    ST.rounds = shuffle(boss).slice(0, 5).map(clone);
    ST.roundIdx = 0; ST.gen = {};
    ST.lastReport = 'challenge';
    fillQueue();
    show('play');
    global.requestAnimationFrame(function () { sizeCabinet(); arriveOrder(); toast('함정 5개 · 실수 1회면 종료'); });
  }

  /* ---------------------------------------------------- 무한·타임어택 주문 */
  function quickPool() {
    /* 1단계(쉬움)의 무한·타임어택은 원뿔대·육각형 같은 어려운 주문을 빼고 돌린다 */
    if (level !== 1) return D.ENDLESS_POOL;
    var easy = D.ENDLESS_POOL.filter(function (r) { return !r.hard; });
    return easy.length ? easy : D.ENDLESS_POOL;
  }
  function makeQuickRound() {
    var pool = quickPool();
    var t = pool[Math.floor(Math.random() * pool.length)];
    for (var i = 0; i < 7; i++) {
      var key = t.mode + ':' + (t.solid || t.vessel) + ':' + (t.target || t.answer || '');
      if (key !== ST.lastQuickKey) break;
      t = pool[Math.floor(Math.random() * pool.length)];
    }
    var r = clone(t);
    r.notes = r.notes || {};
    ST.lastQuickKey = r.mode + ':' + (r.solid || r.vessel) + ':' + (r.target || r.answer || '');
    if (r.mode === 'spin') {
      r.prompt = '<b>' + (SOLID_NAME[r.solid] || '') + '</b> 주문 — 평면도형을 돌려 납품하라';
      r.label = SOLID_NAME[r.solid];
      r.spinNeed = 0.98;
    } else if (r.mode === 'slice') {
      r.prompt = '단면 <b>' + (SHAPES[r.target] || {}).name + '</b> 주문 — 베어 납품하라';
      r.label = (SHAPES[r.target] || {}).name + ' 단면';
    } else {
      r.prompt = '원뿔 컵으로 <b>' + pourGoalName(r) + '</b> 채워 납품하라';
      r.label = pourGoalName(r);
    }
    return r;
  }

  /* ============================================================ HUD·조작부 */
  function renderDots() {
    var n = ST.mode === 'lesson' ? ST.rounds.length : 0;
    var out = '';
    for (var i = 0; i < n; i++) out += '<span class="pdot' + (i < ST.roundIdx ? ' done' : (i === ST.roundIdx ? ' on' : '')) + '"></span>';
    var el = $('hud-dots');
    if (el) el.innerHTML = out;
  }

  function updateHud() {
    $('hud-score').textContent = fmtN(ST.score);
    var chip = $('combo-chip');
    chip.setAttribute('data-lv', String(Math.min(3, Math.floor(ST.combo / 2))));
    chip.innerHTML = '콤보 <b>×' + ST.combo + '</b>';
    $('fever-badge').classList.toggle('on', ST.fever);
    document.body.classList.toggle('fever', ST.fever);
    var x = $('hud-extra');
    /* hud-extra는 CSS 기본값이 display:none이라 style.display=''로는 드러나지 않았다 —
       무한 벨트·함정 러시의 목숨(♥)과 60초 러시의 남은 시간이 HUD에 전혀 보이지 않던 것 수정 */
    if (ST.mode === 'timeattack') {
      x.style.display = 'inline-flex';
      x.innerHTML = '<span class="hl">⏱ ' + (Math.max(0, ST.tl) / 1000).toFixed(1) + 's</span>';
      x.classList.toggle('hot', ST.tl < 12000);
    } else if (ST.mode === 'endless' || ST.mode === 'challenge') {
      x.style.display = 'inline-flex';
      x.innerHTML = '♥'.repeat(Math.max(0, ST.lives));
      x.classList.remove('hot');
    } else {
      x.style.display = 'none';
    }
    if (ST.mode === 'lesson') {
      var done = 0;
      for (var s = 0; s < ST.stageIdx; s++) done += STAGES[s].rounds.length;
      $('hud-prog').textContent = '출고 ' + ST.shipped + '/' + totalRounds();
    } else if (ST.mode === 'timeattack') {
      $('hud-prog').textContent = '출고 ' + ST.shipped;
    } else {
      $('hud-prog').textContent = 'R' + (ST.roundIdx + 1);
    }
  }

  function setFever(on) {
    if (on === ST.fever) { $('fever-badge').classList.toggle('on', on); document.body.classList.toggle('fever', on); return; }
    ST.fever = on;
    $('fever-badge').classList.toggle('on', on);
    document.body.classList.toggle('fever', on);
    if (on) { A.fever(); popCombo(ST.combo); }
    else A.feverOff();
  }

  function pourGoalName(r) {
    if (!r) return '';
    if (r.vessel === 'sphere') {
      var fs = r.answer / 2;
      if (fs >= 0.999) return '구 그릇';
      if (Math.abs(fs - 0.5) < 0.02) return '구 절반';
      return '구 ' + Math.round(fs * 100) + '%';
    }
    if (r.ghost) return '구 하나만큼';
    var fc = r.answer / 3;
    if (fc >= 0.999) return '원기둥';
    if (Math.abs(fc - 1 / 3) < 0.02) return '원기둥 1/3';
    if (Math.abs(fc - 2 / 3) < 0.02) return '원기둥 2/3';
    return '원기둥 ' + Math.round(fc * 100) + '%';
  }
  function goalSolidName(solid) {
    return solid === 'cylinder' ? '원기둥' : solid === 'cone' ? '원뿔'
      : solid === 'prism' ? '삼각기둥' : solid === 'tetra' ? '정사면체' : solid === 'sphere' ? '구' : '입체';
  }

  /* ------------------------------------------------------------ 주문 카드 */
  function renderTarget() {
    var r = ST.round, card = $('target-card');
    if (!r) return;
    card.style.display = '';
    var cvs = $('cv-target'), dpr = Math.min(2, global.devicePixelRatio || 1);
    var w = 44, h = 44;
    cvs.width = Math.round(w * dpr); cvs.height = Math.round(h * dpr);
    var ctx = cvs.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (r.mode === 'spin') {
      $('tc-cap').textContent = '납품할 회전체';
      $('tc-name').textContent = SOLID_NAME[r.solid] || '';
      ctx.strokeStyle = '#2f9fe0'; ctx.fillStyle = 'rgba(120,200,240,.22)'; ctx.lineWidth = 1.6;
      R.solidPath(ctx, r.solid, w / 2, h / 2, Math.min(w, h) * 0.34);
      ctx.fill(); ctx.stroke();
      ctx.setLineDash([2, 2]);
      ctx.strokeStyle = 'rgba(47,159,224,.6)';
      ctx.beginPath(); ctx.moveTo(w / 2, h * 0.14); ctx.lineTo(w / 2, h * 0.86); ctx.stroke();
      ctx.setLineDash([]);
    } else if (r.mode === 'slice') {
      $('tc-cap').textContent = '납품할 단면';
      $('tc-name').textContent = sliceShapeName(r, r.target);
      ctx.strokeStyle = '#e0a300'; ctx.fillStyle = 'rgba(255,214,120,.28)'; ctx.lineWidth = 1.6;
      R.shapePath(ctx, r.target, w / 2, h / 2, Math.min(w, h) * 0.40);
      ctx.fill(); ctx.stroke();
    } else if (r.mode === 'pour') {
      $('tc-cap').textContent = '채울 양';
      $('tc-name').textContent = pourGoalName(r);
      ctx.strokeStyle = '#2f9fe0'; ctx.fillStyle = 'rgba(120,200,240,.22)'; ctx.lineWidth = 1.5;
      if (r.vessel === 'sphere') { ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.36, 0, 6.3); ctx.fill(); ctx.stroke(); }
      else { ctx.beginPath(); ctx.rect(w * 0.24, h * 0.2, w * 0.52, h * 0.6); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = 'rgba(120,200,240,.55)';
      if (r.vessel === 'sphere') { ctx.beginPath(); ctx.arc(w / 2, h / 2, w * 0.36, 0.2, Math.PI - 0.2); ctx.fill(); }
      else { ctx.fillRect(w * 0.24, h * 0.52, w * 0.52, h * 0.28); }
    } else {
      $('tc-cap').textContent = '납품할 전개도';
      /* 겉넓이 정답(계수)은 접은 뒤 골라야 하므로 주문 카드에 미리 적지 않는다 */
      $('tc-name').textContent = goalSolidName(r.solid);
      ctx.strokeStyle = '#0b9d7a'; ctx.lineWidth = 1.3; ctx.fillStyle = 'rgba(150,235,205,.3)';
      if (r.solid === 'cylinder') {
        ctx.fillRect(w * 0.24, h * 0.3, w * 0.52, h * 0.2); ctx.strokeRect(w * 0.24, h * 0.3, w * 0.52, h * 0.2);
        ctx.beginPath(); ctx.arc(w * 0.2, h * 0.68, w * 0.13, 0, 6.3); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(w * 0.8, h * 0.68, w * 0.13, 0, 6.3); ctx.fill(); ctx.stroke();
      } else if (r.solid === 'cone') {
        ctx.beginPath(); ctx.moveTo(w * 0.5, h * 0.2); ctx.lineTo(w * 0.86, h * 0.62); ctx.lineTo(w * 0.14, h * 0.62); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(w * 0.5, h * 0.78, w * 0.12, 0, 6.3); ctx.fill(); ctx.stroke();
      } else if (r.solid === 'prism') {
        ctx.beginPath(); ctx.moveTo(w * 0.24, h * 0.62); ctx.lineTo(w * 0.76, h * 0.62); ctx.lineTo(w * 0.5, h * 0.26); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeRect(w * 0.24, h * 0.62, w * 0.52, h * 0.14);
      } else {
        R.shapePath(ctx, 'triangle', w / 2, h / 2, Math.min(w, h) * 0.42); ctx.fill(); ctx.stroke();
      }
    }
  }

  var CUT_SHORT = {
    flat: '윗면 평행', edge: '모서리 세로', corner: '꼭짓점 비스듬', mid6: '중점 여섯',
    perp: '축에 수직', axis: '축 포함', tilt: '비스듬', center: '중심 지나게', off: '비껴가게',
    vert: '세로로', base: '밑면 평행'
  };
  var PLANE_ICON = { rect: '▭', rTriangle: '◺', halfCircle: '◗', rTrapezoid: '⏢' };

  function renderControls() {
    var r = ST.round, c = $('controls');
    if (!r) return;
    if (r.mode === 'spin') {
      var cards = r.planes.map(function (pid, i) {
        var pl = PLANES[pid] || {};
        return '<button class="spin-card' + (i === ST.sel ? ' on' : '') + '" data-act="plane" data-i="' + i + '" type="button">' +
          '<span class="sc-ic">' + (PLANE_ICON[pid] || '◆') + '</span>' +
          '<span class="sc-nm">' + esc(pl.name || pid) + '</span></button>';
      }).join('');
      c.innerHTML = '<div class="spin-row">' + cards + '</div>' +
        '<button class="btn lime big" data-act="spin" type="button">돌리기 <span class="k">Enter</span></button>' +
        '<div class="spin-tip"><i>↔</i> 도형을 좌우로 문질러도 돌아갑니다</div>';
      return;
    }
    if (r.mode === 'slice') {
      var btns = r.cuts.map(function (cut, i) {
        return '<button class="cut-btn' + (i === ST.sel ? ' on' : '') + '" data-act="cut" data-i="' + i + '" type="button">' +
          '<span class="num">' + (i + 1) + '</span><span class="nm">' + esc(CUT_SHORT[cut.id] || cut.name) + '</span></button>';
      }).join('');
      c.innerHTML = '<div class="cut-row">' + btns + '</div>' +
        '<button class="btn lime big" data-act="commit" type="button">이 방향으로 베기 <span class="k">Enter</span></button>';
      return;
    }
    if (r.mode === 'pour') {
      c.innerHTML = '<div class="pour-row">' +
        '<button class="btn hold" data-pour="hold" type="button">붓기<small>꾹</small></button>' +
        '<button class="btn" data-act="pour" type="button">+1컵</button>' +
        '<button class="btn" data-act="undo" type="button">−1컵</button>' +
        '<button class="btn" data-act="commit" type="button">확인</button></div>';
      var hb = c.querySelector('[data-pour="hold"]');
      if (hb) {
        hb.addEventListener('pointerdown', function (e) { e.preventDefault(); startPour(); });
        hb.addEventListener('pointerup', function (e) { e.preventDefault(); stopPour(); });
        hb.addEventListener('pointercancel', function () { stopPour(); });
        hb.addEventListener('pointerleave', function () { stopPour(); });
      }
      return;
    }
    var cards2 = (r.pieces || []).map(function (p) {
      var ic = p.type === 'circle' ? '●' : p.type === 'rect' ? '▭' : p.type === 'sector' ? '◔' : p.type === 'triangle' ? '△' : '■';
      var n = ST.pieces[p.type] || 0;
      return '<div class="piece' + (n > 0 ? ' live' : '') + '">' +
        '<span class="pc-ic">' + ic + '</span>' +
        '<span class="pc-lb">' + esc(p.label) + '</span>' +
        '<span class="pc-ctl">' +
          '<button data-act="minus" data-type="' + p.type + '" type="button" aria-label="' + esc(p.label) + ' 빼기">−</button>' +
          '<b>' + n + '</b>' +
          '<button data-act="plus" data-type="' + p.type + '" type="button" aria-label="' + esc(p.label) + ' 더하기">+</button>' +
        '</span></div>';
    }).join('');
    var areaRow = '';
    if (r.area && ST.phase === 'folded' && ST.areaOpts && ST.areaOpts.length) {
      areaRow = '<div class="area-row"><span class="ar-lb">겉넓이</span>' +
        ST.areaOpts.map(function (v, i) {
          return '<button class="area-chip" data-act="area" data-v="' + v + '" type="button">' + v + 'π</button>';
        }).join('') + '</div>';
    }
    var foldBtn = (ST.phase === 'folded' && r.area) ? '' :
      '<button class="btn lime big" data-act="fold" type="button">전개도 접기 <span class="k">Enter</span></button>';
    c.innerHTML = '<div class="piece-row">' + cards2 + '</div>' + areaRow + foldBtn;
  }

  function areaCandidates(r) {
    var a = r.area.answer, set = [a];
    [a + 2, Math.max(1, a - 2), a * 2, a + 1, a + 4, Math.max(1, a - 1)].forEach(function (v) {
      if (set.length < 4 && set.indexOf(v) < 0 && v > 0) set.push(v);
    });
    return shuffle(set);
  }

  function updateMeter() {
    if (!ST.round || ST.round.mode !== 'pour') return;
    var cap = capOf(), cups = sc.level * cap;
    $('cup-val').textContent = (Math.round(cups * 10) / 10) + '컵 / ' + cap;
    $('cup-fill').style.width = clamp(sc.level, 0, 1) * 100 + '%';
  }
  function capOf() { var r = ST.round; return (r && r.vessel === 'sphere') ? 2 : 3; }

  /* ------------------------------------------------- PC 3단 콘솔 사이드 */
  var MODE_INFO = {
    spin: {
      tag: '🌀 회전체 스핀',
      desc: '평면도형 카드를 고르고 <b>좌우로 문질러</b> 한 바퀴 돌리면 회전체가 깎여 나옵니다.',
      tip: '축에 붙은 변이 회전축이 됩니다. 도형의 윤곽이 만드는 입체를 떠올려 보세요.'
    },
    slice: {
      tag: '✂️ 단면 슬라이스',
      desc: '완성된 입체를 <b>쓸어 베거나</b> 칼날 방향을 고른 뒤 [이 방향으로 베기]를 누릅니다.',
      tip: '칼날이 축과 이루는 각도를 먼저 정하고, 단면 모양을 예측해 보세요.'
    },
    pour: {
      tag: '💧 부피 붓기',
      desc: '화면을 <b>꾹 눌러</b> 물을 붓고, 목표 수위에서 [확인]을 누릅니다.',
      tip: '같은 밑면·높이에서 뿔과 기둥의 부피 관계를 떠올려 보세요.'
    },
    net: {
      tag: '📐 전개도 조립',
      desc: '조각 카드의 <b>− / +</b>로 전개도를 완성하고 [전개도 접기]를 누릅니다.',
      tip: '밑면이 몇 개인지부터 세어 보세요.'
    }
  };
  function renderSide() {
    var stEl = $('side-stage');
    if (!stEl) return;
    var st = STAGES[ST.stageIdx] || STAGES[0];
    var lesson = ST.mode === 'lesson';
    var nm = lesson
      ? st.name.replace(/^[^·]*·\s*/, '')
      : (ST.mode === 'endless' ? '무한 벨트' : (ST.mode === 'timeattack' ? '60초 러시' : '함정 러시'));
    var badge = lesson ? st.badge : (ST.mode === 'endless' ? '∞' : (ST.mode === 'timeattack' ? '⏱' : '★'));
    var totalR = (ST.rounds && ST.rounds.length) || 0;
    var dots = '';
    if (lesson) {
      STAGES.forEach(function (s, i) {
        dots += '<i class="sdot' + (i < ST.stageIdx ? ' done' : (i === ST.stageIdx ? ' on' : '')) + '"></i>';
      });
    }
    stEl.innerHTML =
      '<div class="srow"><b>' + badge + '</b><span>' + esc(nm) + '</span></div>' +
      '<p class="ssub">' + (lesson
        ? (ST.stageIdx + 1) + ' / ' + STAGES.length + ' 스테이지 · ' + ST.roundIdx + ' / ' + (totalR || 1) + ' 주문 처리'
        : '주문 ' + (ST.roundIdx + 1)) + '</p>' +
      (dots ? '<div class="sdots">' + dots + '</div>' : '');

    var best = ST.save.best || {};
    var cb = curBest() || {};
    var grade = (cb.grade && cb.grade !== '-') ? cb.grade : '–';
    $('side-best').innerHTML =
      '<div class="sbestrow" data-hl="' + (grade !== '–') + '"><span>수업 최고</span><b>' + esc(String(grade)) + '</b></div>' +
      '<div class="sbestrow" data-hl="' + (((best.ta || 0) > 0) || !!best.taPlayed) + '"><span>60초</span><b>' + fmtN(best.ta || 0) + '</b></div>' +
      '<div class="sbestrow" data-hl="' + (((best.endless || 0) > 0) || !!best.endlessPlayed) + '"><span>무한</span><b>' + fmtN(best.endless || 0) + '</b></div>' +
      '<p class="snote">' + esc(levelInfo().name) + ' 최고 점수 ' + fmtN(cb.score || 0) + '점</p>';

    var r = ST.round;
    var info = (r && MODE_INFO[r.mode]) || MODE_INFO.spin;
    $('side-mode-tag').textContent = info.tag;
    var goal = '';
    if (r && r.mode === 'spin') goal = '주문은 <b>' + esc(SOLID_NAME[r.solid] || '') + '</b> — 맞는 평면도형을 돌리세요.';
    else if (r && r.mode === 'slice') goal = '목표 단면 <b>' + esc(sliceShapeName(r, r.target)) + '</b>을 베어 내세요.';
    else if (r && r.mode === 'pour') goal = '목표는 <b>' + esc(pourGoalName(r)) + '</b>.';
    else if (r && r.mode === 'net') goal = '이번엔 <b>' + esc(goalSolidName(r.solid)) + ' 전개도</b>를 접습니다.';
    $('side-mode').innerHTML = info.desc + (goal ? '<br>' + goal : '');
    var tip = (ST.tries > 0 && r && (r.hint || r.fillNote)) ? (r.hint || r.fillNote) : info.tip; /* 구체 힌트는 첫 오답 뒤에만 공개 */
    $('side-tip').innerHTML = '💡 ' + esc(tip);
  }

  /* ---------------------------------------------------------------- 피드백 */
  function setFeedback(html, cls, diag) {
    var f = $('feedback');
    $('fb-body').innerHTML = html || '';
    f.className = 'feed' + (cls ? ' ' + cls : '');
    f.style.visibility = html ? 'visible' : 'hidden';
    var d = $('cv-diag');
    if (diag) {
      d.classList.remove('off');
      global.requestAnimationFrame(function () { drawDiag(d, diag); });
    } else {
      d.classList.add('off');
    }
  }
  function toast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('show'); }, 1900);
  }
  function popCombo(n) {
    var el = $('combo-pop');
    el.textContent = (n >= 5 ? 'FEVER ×2 · 콤보 ×' + n : '콤보 ×' + n + '!');
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    setTimeout(function () { el.classList.remove('show'); }, 900);
  }
  function bumpCombo() {
    var chip = $('combo-chip');
    chip.classList.remove('pop');
    void chip.offsetWidth;
    chip.classList.add('pop');
  }

  /* ================================================================ 판정 */
  /* 첫 오답에 보여 주는 유형별 개념 힌트(구체 해설은 두 번째 오답부터) */
  var FIRST_HINT = {
    spin: '평면도형과 회전체의 짝을 다시 떠올려 보세요.',
    slice: '칼날의 방향과 그때 생기는 단면을 다시 떠올려 보세요.',
    pour: '원뿔 1 : 구 2 : 원기둥 3의 부피 비를 다시 떠올려 보세요.',
    net: '밑면과 옆면이 각각 몇 장인지 다시 세어 보세요.'
  };
  function registerMiss(code) {
    if (!code) return;
    ST.stats.misses[code] = (ST.stats.misses[code] || 0) + 1;
    /* 손상 저장값이 문자열·객체여도 숫자로 이어 센다 */
    var cur = +ST.save.misses[code];
    if (!isFinite(cur) || cur < 0) cur = 0;
    ST.save.misses[code] = Math.min(99999, Math.floor(cur) + 1);
    writeSave();
  }

  function later(fn, ms) { ST.timer = { fn: fn, at: now() + ms }; }

  function onSuccess(extra) {
    var r = ST.round;
    ST.phase = 'judge';
    ST.lastAdvAt = now();   /* 결과가 뜬 직후의 Enter 연타로 배너를 건너뛰지 않게 */
    var feverOn = ST.combo >= 5;
    var mult = (1 + Math.min(3, Math.floor(ST.combo / 3))) * (feverOn ? 2 : 1);
    var base = BASE_PTS[r.mode] || 100;
    var speed = (ST.tries === 0 && ST.gMax > 0) ? Math.round(80 * clamp(ST.g / ST.gMax, 0, 1)) : 0;
    var gain = Math.round((base + speed) * mult);
    ST.score += gain;
    ST.combo++;
    ST.bestCombo = Math.max(ST.bestCombo, ST.combo);
    ST.stats.correct++;
    ST.stats.shipped++;
    ST.shipped++;
    if (ST.tries === 0) ST.stats.firstTry++;
    var ps = ST.stats.perStage[ST.stats.perStage.length - 1];
    if (ps) { if (ST.tries === 0) ps.firstTry++; ps.shipped = (ps.shipped || 0) + 1; }
    A.stamp(ST.combo);
    if (ST.combo > 0 && ST.combo % 5 === 0) A.milestone(ST.combo);
    sc.stamp = { t0: now(), ok: true, text: '출고!', gain: gain, mult: mult, note: 'SHIPPED' };
    sc.shipAt = now() + 250;
    sc.shake = 1.1;
    spawnParts(20, sc.ctr.x, sc.ctr.y, 'star', 230);
    bumpCombo();
    setFever(ST.combo >= 5);
    updateHud();
    var nx = ST.mode === 'lesson'
      ? '<button class="btn lime nx" data-act="next" type="button">다음 주문 → <span class="k">Enter</span></button>' : '';
    var body = '<b>출고 완료 — ' + (extra && extra.ok ? extra.ok : '정확합니다') + (speed ? ' · <span style="color:#a06f00">스피드 +' + speed + '</span>' : '') + '</b>' +
      '<p>' + ((r && r.win) || '') + '</p>' +
      (r && r.credit ? '<p class="cr">' + r.credit + '</p>' : '') + nx;
    if (ST.mode === 'lesson') {
      setFeedback(body, 'good');
      later(nextOrder, level === 1 ? 2600 : 2100);
    } else {
      setFeedback('');
      later(nextOrder, 780);
    }
    renderSide();
  }

  function onWrong(opt) {
    var r = ST.round;
    ST.phase = 'miss';
    ST.lastAdvAt = now();   /* 오답 배너의 [다시 처리]가 연타로 바로 지워지지 않게 */
    ST.tries++;
    registerMiss(opt.miss || (r && r.miss) || 'cut-direction');
    ST.score = Math.max(0, ST.score - 30); /* 오답 비용 — 찍기 방지 */
    ST.combo = 0;
    setFever(false);
    A.wrong();
    sc.shake = 0.9;
    sc.rejectAt = now();
    if (ST.gMax > 0) ST.g = Math.max(0, ST.g - ST.gMax * (level === 1 ? 0.14 : 0.28));
    updateHud();
    var retryBtn = '<button class="btn nx" data-act="retry" type="button">다시 처리 <span class="k">R</span></button>';
    /* 함정 러시는 '실수 1회면 종료' — 오답이면 다시 시도하지 않고 바로 결과로 간다.
       ending 중에는 Enter·R로 retryOrder/nextOrder를 불러도 되살아나지 않는다. */
    if (ST.mode === 'challenge') {
      ST.ending = true;
      setFeedback('<b>' + (opt.title || '다시 확인해요') + '</b><p>' + (opt.note || '') + '</p><p class="cr">실수 1회 — 함정 러시를 마칩니다.</p>',
        'bad', opt.diag || null);
      later(function () { challengeEnd(false); }, 1900);
      return;
    }
    /* 첫 오답은 개념 힌트만, 두 번째 오답부터 구체 해설 공개 — 힌트는 주문 유형에 맞춰 준다 */
    var firstHint = (r && FIRST_HINT[r.mode]) || '방향과 짝을 다시 떠올려 보세요.';
    var shownNote = ST.tries >= 2 ? (opt.note || '')
      : firstHint + ' 한 번 더 틀리면 자세한 해설이 열립니다. (−30점)';
    setFeedback('<b>' + (opt.title || '다시 확인해요') + '</b><p>' + shownNote + '</p>' + retryBtn,
      'bad', ST.tries >= 2 ? (opt.diag || null) : null);
    if (ST.mode !== 'lesson') later(retryOrder, 1900);
  }

  function retryOrder() {
    if (ST.screen !== 'play' || !ST.round) return;
    if (ST.ending || ST.phase === 'fail') return;   /* 시간 초과 반송은 다시 처리 대상이 아니다 — 게이지 0인 채 되살아나 곧바로 또 반송되던 것 방지 */
    ST.phase = 'work';
    ST.timer = null;
    ST.lastAdvAt = now();
    sc.rejectAt = 0;
    sc.auto = null;
    ST.areaOpts = null;
    setFeedback('');
    /* 스핀은 고른 평면 카드를 0번으로 되돌린 '뒤에' 장면을 만든다 — 예전에는 장면을 먼저 만든 뒤
       ST.sel만 0으로 바꿔, 직전에 고른 오답 평면의 회전체가 화면에 남은 채 카드·판정은
       0번 평면을 가리키는 어긋남이 있었다 */
    if (ST.round.mode === 'spin') ST.sel = 0;
    buildScene(ST.round);
    renderControls();
    renderTarget(); updateMeter(); updateHud();
  }

  function timeOut() {
    var r = ST.round;
    /* 전개도 접은 뒤 겉넓이를 고르는 'folded' 중에도 작업 게이지는 흐르므로
       시간 초과를 허용한다 — 예전에는 work일 때만 반송돼, folded에서 게이지가 0이 되면
       시간 초과가 영영 걸리지 않고 0.0초에 멈춘 채 주문이 끝나지 않았다 */
    if (!r || (ST.phase !== 'work' && ST.phase !== 'folded') || ST.ending) return;
    ST.phase = 'fail';
    /* 꾹 붓기·+1컵 애니메이션이 남은 채 반송되면 실패 화면에서도 물·컵 기울기가 계속 움직였다 */
    stopPour();
    pourAnimStop();
    ST.areaOpts = null;
    ST.lastAdvAt = now();
    /* 시간 초과는 개념 오해가 아니라 속도 문제 — MISS의 'slow'(작업 시간 초과)로 남긴다.
       예전에는 r.miss가 늘 있어서 시간 초과도 '뿔 부피 1/3 누락' 같은 오개념으로 집계됐다. */
    registerMiss('slow');
    ST.combo = 0; setFever(false);
    A.reject();
    sc.shake = 1.2;
    sc.stamp = { t0: now(), ok: false, text: '반송', note: 'TIME OUT' };
    sc.rejectAt = now();
    if (ST.mode === 'endless' || ST.mode === 'challenge') ST.lives--;
    if ((ST.mode === 'endless' || ST.mode === 'challenge') && ST.lives <= 0) ST.ending = true;
    updateHud();
    setFeedback('<b>시간 초과 — 반송</b><p>방향을 먼저 정하고 한 번에 움직이면 훨씬 빨라집니다.</p>', 'bad');
    later(function () {
      ST.ending = false;
      if ((ST.mode === 'endless' || ST.mode === 'challenge') && ST.lives <= 0) {
        if (ST.mode === 'endless') endlessEnd(); else challengeEnd(false);
        return;
      }
      nextOrder();
    }, 1250);
  }

  /* ------------------------------------------------------------ 스핀 판정 */
  function addSpin(d) {
    if (!ST.round || ST.round.mode !== 'spin' || ST.phase !== 'work') return;
    if (sc.auto || sc.spinA >= sc.spinNeed) return;
    sc.spinA = clamp(sc.spinA + d, 0, sc.spinNeed);
    sc.spinVel = Math.min(1, sc.spinVel + Math.abs(d) * 1.6);
    sc.hintDone = true;
    $('swipe-hint').classList.add('hide');
    if (Math.random() < 0.5) A.spin(clamp(sc.spinA / sc.spinNeed, 0, 1));
    if (sc.spinA >= sc.spinNeed) finishSpin();
  }

  /* [돌리기] 버튼·Enter — 문지르지 않아도 한 번에 돌려 준다(접근성·PC 보조) */
  function autoSpin() {
    if (!ST.round || ST.round.mode !== 'spin' || ST.phase !== 'work') return;
    if (sc.auto) return;
    sc.hintDone = true;
    $('swipe-hint').classList.add('hide');
    sc.auto = { from: sc.spinA, to: sc.spinNeed, at: now(), dur: 760 };
    A.spin(0.4);
  }

  function finishSpin() {
    ST.phase = 'spinup';
    ST.stats.attempts++;
    A.spinDone();
    sc.shake = 0.7;
    spawnParts(24, sc.ctr.x, sc.ctr.y, 'star', 240);
    later(judgeSpin, 260);
  }

  /* 받침 유무로 조사를 고른다 — '구'는 구가, '원뿔대'는 원뿔대가, '원기둥'은 원기둥이 */
  function hasBatchim(word) {
    var w = String(word || ''); if (!w) return false;
    var c = w.charCodeAt(w.length - 1);
    return (c >= 0xAC00 && c <= 0xD7A3) ? ((c - 0xAC00) % 28) !== 0 : false;
  }
  function josa(word, withB, withoutB) { return String(word || '') + (hasBatchim(word) ? withB : withoutB); }
  /* 삼각기둥의 밑면과 합동인 단면은 정삼각형이라 단정하지 않고 '삼각형'으로 부른다 */
  function sliceShapeName(r, shape) {
    if (r && r.solid === 'prism' && shape === 'triangle') return '삼각형';
    return (SHAPES[shape] || {}).name || '';
  }

  function judgeSpin() {
    if (!ST.round || ST.round.mode !== 'spin') return;
    var used = spinPlaneId();
    var produced = PLANES[used] ? PLANES[used].solid : 'cylinder';
    if (produced === ST.round.solid) {
      onSuccess({ ok: (PLANES[used].name || '') + ' 돌려 ' + (SOLID_NAME[produced] || '') + ' 완성' });
    } else {
      var wantPlane = null;
      Object.keys(PLANES).forEach(function (k) { if (PLANES[k].solid === ST.round.solid) wantPlane = k; });
      var note = (ST.round.notes && ST.round.notes[produced]) ||
        ((PLANES[used].name || '') + '을 돌리면 ' + josa(SOLID_NAME[produced] || '', '이', '가') + ' 나옵니다. ' +
          josa(SOLID_NAME[ST.round.solid] || '', '은', '는') + ' ' + (wantPlane ? PLANES[wantPlane].name : '다른 도형') + '을 돌려야 합니다.');
      onWrong({
        title: (PLANES[used].name || '') + ' → ' + josa(SOLID_NAME[produced] || '', '이', '가') + ' 나왔어요',
        note: note,
        miss: ST.round.miss || 'spin-plane',
        diag: { kind: 'spin', got: PLANES[used] ? PLANES[used].icon : 'rect', want: wantPlane ? PLANES[wantPlane].icon : 'rect' }
      });
    }
  }

  /* ------------------------------------------------------------ 베기 판정 */
  function commitSlice() {
    if (ST.phase !== 'work' || !ST.round || ST.round.mode !== 'slice') return;
    var cand = sc.cands[ST.sel];
    if (!cand) return;
    var plane = { n: cand.spec.n, d: cand.spec.drag ? cand.d : cand.spec.d };
    var split = R.splitMesh(sc.mesh, plane);
    if (split.section.length < 3) { toast('칼날이 도형을 스치지 않았어요'); return; }
    ST.stats.attempts++;
    var shape = cand.shape;
    var c3 = R.v3(0, 0, 0);
    split.section.forEach(function (p) { c3 = R.add(c3, p); });
    split.pivot = R.mul(c3, 1 / split.section.length);
    sc.split = split;
    sc.splitAt = now(); sc.splitK = 0; sc.flashAt = now(); sc.shake = 1;
    ST.phase = 'cutting';
    sc.hintDone = true;
    $('swipe-hint').classList.add('hide');
    A.slice();
    spawnParts(16, sc.ctr.x, sc.ctr.y, 'star', 200);
    later(function () { revealSlice(shape); }, 620);
  }

  function revealSlice(shape) {
    if (!ST.round || ST.screen !== 'play') return;
    ST.phase = 'work';
    var r = ST.round;
    if (shape === r.target) {
      onSuccess({ ok: sliceShapeName(r, shape) + ' 단면' });
    } else {
      var note = (r.notes && r.notes[shape]) || '칼날 방향을 바꿔 다시 세워 보세요.';
      onWrong({
        title: '단면이 ' + josa(sliceShapeName(r, shape), '이', '가') + ' 나왔어요',
        note: note,
        miss: r.miss,
        diag: { kind: 'cut', solid: r.solid, target: r.target, got: shape }
      });
    }
  }

  /* ------------------------------------------------------------ 물 붓기 */
  function spill() {
    if (sc.spilled) return;
    sc.spilled = true;
    A.overflow();
    var p = R.proj(R.v3(0, R.waterLevelY(1, sc.kind), 0));
    spawnParts(14, p.x, p.y, 'drop', 160);
  }

  function commitPour() {
    if (ST.phase !== 'work' || !ST.round || ST.round.mode !== 'pour') return;
    var r = ST.round;
    ST.stats.attempts++;
    stopPour();
    /* [+1컵] 연타 직후 확인을 눌러도 예약된 양까지 부은 것으로 판정한다 —
       예전에는 애니메이션 도중의 중간 높이로 판정돼 2컵을 눌렀는데 '1.5컵' 오답이 났다 */
    pourAnimStop();
    sc.level = pourLogical(); sc.levelShown = Math.min(1, sc.level); sc.pourTarget = sc.level; updateMeter();
    var cap = capOf(), targetFrac = r.answer / cap;
    /* 주의: 바깥의 level(난이도 1/2)과 이름이 겹치지 않게 lvl로 둔다.
       예전에는 이 지역 변수가 난이도를 가려서 1단계 ±16% 허용이 늘 ±10%로 동작했다. */
    var lvl = clamp(sc.level, 0, 1.2);
    var diff = lvl - targetFrac;
    /* 1단계는 물 높이 허용 폭을 넓게 본다(±16%) */
    var tol = level === 1 ? 0.16 : 0.10;
    var ok = lvl <= 1.004 && Math.abs(diff) <= tol;
    var shownCups = Math.round(lvl * cap * 10) / 10;
    if (ok) {
      var pp = R.proj(R.v3(0, R.waterLevelY(Math.min(1, lvl), sc.kind), 0));
      spawnParts(24, pp.x, pp.y, 'star', 200);
      onSuccess({ ok: shownCups + '컵 정확' });
    } else {
      var over = lvl > targetFrac + tol || lvl > 1.004;
      if (over) spill();   /* A.wrong()은 onWrong이 한 번만 낸다 */
      onWrong({
        title: (over ? '넘쳤어요' : '아직 덜 찼어요') + ' — ' + shownCups + '컵',
        note: over ? (r.over || '넘쳤어요!') : (r.under || '조금 더 부어야 해요.'),
        miss: r.miss,
        diag: { kind: 'ratio', vessel: r.vessel }
      });
    }
  }

  /* -------------------------------------------------------------- 전개도 */
  function commitFold() {
    if (ST.phase !== 'work' || !ST.round || ST.round.mode !== 'net') return;
    var r = ST.round;
    var ok = true;
    (r.pieces || []).forEach(function (p) { if ((ST.pieces[p.type] || 0) !== p.need) ok = false; });
    if (!ok) {
      ST.stats.attempts++;
      var cNeed = 0, cGot = ST.pieces.circle || 0;
      (r.pieces || []).forEach(function (p) { if (p.type === 'circle') cNeed = p.need; });
      var msg;
      if (r.solid === 'cone' && cNeed === 1 && cGot >= 2) msg = '원뿔의 밑면은 <b>1개</b>예요. 밑면 2개는 원기둥입니다.';
      else if (r.solid === 'cylinder' && cNeed === 2 && cGot === 1) msg = '원기둥은 위아래 <b>밑면이 2개</b>. 원 하나가 모자랍니다.';
      else if (r.solid === 'cylinder' && cGot > cNeed) msg = '원기둥의 밑면은 <b>2개</b>예요. 원이 너무 많습니다.';
      else if (r.solid === 'cylinder') msg = '원기둥은 밑면 원 2개 + 옆면 직사각형 <b>1장</b>입니다.';
      else if (r.solid === 'cone') msg = '원뿔은 밑면 원 1개 + 옆면 부채꼴 <b>1장</b>입니다.';
      else if (r.solid === 'prism') msg = '삼각기둥은 삼각형 2장(밑면) + 직사각형 3장(옆면)입니다.';
      else if (r.solid === 'tetra') msg = '정사면체는 정삼각형 <b>4장</b>입니다.';
      else msg = '조각의 모양과 개수를 다시 세어 보세요.';
      onWrong({
        title: '전개도가 맞지 않아요',
        note: msg,
        miss: (cGot !== cNeed) ? 'base-count' : r.miss,
        diag: (r.solid === 'cylinder' || r.solid === 'cone') ? { kind: 'base' } : null
      });
      return;
    }
    if (!r.area) ST.stats.attempts++;
    A.fold();
    sc.folded = true;
    sc.foldAt = now();
    if (r.area) {
      ST.phase = 'folded';
      ST.lastAdvAt = now();   /* [접기] 버튼 자리에 바로 나타난 겉넓이 칩을 더블탭·Enter 연타로 눌러 버리지 않게 */
      ST.areaOpts = areaCandidates(r);
      setFeedback('<b>전개도 완성</b><p>' + (r.area.given || '') + ' — 겉넓이를 π 단위로 고르세요.</p>', 'good');
      renderControls();
    } else {
      onSuccess({ ok: goalSolidName(r.solid) + ' 전개도' });
    }
  }

  function commitArea(val) {
    var r = ST.round;
    if (ST.phase !== 'folded') return;
    /* 접기가 끝나고 칩이 뜬 직후 420ms 안의 입력은 무시 — [접기] 더블탭·Enter 연타가
       같은 자리에 새로 생긴 엉뚱한 계수(예: 0π·4π)를 골라 오답 처리되던 것 */
    if (now() - (ST.lastAdvAt || -1e9) < 420) return;
    /* Enter는 이 화면에서 고르는 값이 없다(ST.coeff는 항상 0) — 그대로 제출하면
       '0π는 아니에요' 오답이 되므로, 보기 번호 1~4(칩 탭)를 누르게 안내만 한다 */
    if (val == null && !ST.coeff) {
      toast('보기 번호 1~' + ((ST.areaOpts && ST.areaOpts.length) || 4) + '를 눌러 고르세요');
      return;
    }
    ST.stats.attempts++;
    var pick = (val == null) ? ST.coeff : val;
    if (pick === r.area.answer) {
      onSuccess({ ok: r.area.answer + 'π' });
    } else {
      var msg = r.miss === 'radius-diameter'
        ? (r.diameter ? '지름 ' + r.diameter + '의 반지름은 <b>' + (r.diameter / 2) + '</b>. πr²에는 반지름을 넣어요.' : '반지름을 다시 확인하세요.')
        : '밑면의 개수를 다시 세어 보고, 밑면 + 옆면을 더해 보세요.';
      onWrong({
        title: pick + 'π는 아니에요',
        note: msg,
        miss: r.miss,
        diag: { kind: r.miss === 'radius-diameter' ? 'diam' : 'base' }
      });
    }
  }
  function updateArea() { }

  /* ---------------------------------------------------------------- 일시정지 */
  function pauseGame() {
    if (ST.screen !== 'play' || !ST.round || ST.paused) return;
    pauseReturnFocus = document.activeElement;
    ST.paused = true;
    ST.pauseT0 = now();
    /* 타임어택은 벽시계로 재므로 멈춘 시점을 기억해 두고, 계속할 때 그만큼 마감 시각을 미룬다 */
    if (ST.mode === 'timeattack' && !ST.taDone) {
      ST.taPauseAt = now();
      if (ST.taEnd) ST.tl = clamp(ST.taEnd - now(), 0, 60000);
    }
    if (A.pauseMusic) A.pauseMusic(true);
    if (ST.timer) ST.timer.at += 0;      /* 타이머는 frame에서 paused를 보고 멈춘다 */
    stopPour();
    try { $('cv').classList.remove('slicing'); } catch (e0) { }
    var hb = document.querySelector('[data-pour="hold"]');
    if (hb) hb.classList.remove('on');
    var stg = STAGES[ST.stageIdx] || STAGES[0];
    var nm = stg.name.replace(/^[^·]*·\s*/, '');
    $('pause-title').textContent = ST.mode === 'lesson' ? stg.badge + ' ' + nm
      : (ST.mode === 'endless' ? '∞ 무한 벨트' : (ST.mode === 'timeattack' ? '⏱ 60초 러시' : '★ 함정 러시'));
    $('pause-goal').innerHTML = ST.round.prompt || '';
    var bits = [];
    bits.push(levelInfo().name + '(' + levelInfo().tag + ')');
    if (ST.mode === 'lesson') {
      var done = 0;
      for (var s = 0; s < ST.stageIdx; s++) done += STAGES[s].rounds.length;
      bits.push('전체 주문 ' + (done + ST.roundIdx + 1) + ' / ' + totalRounds());
      bits.push('이 스테이지 ' + (ST.roundIdx + 1) + ' / ' + ST.rounds.length);
    } else if (ST.mode === 'timeattack') {
      bits.push('남은 시간 ' + (Math.max(0, ST.tl) / 1000).toFixed(1) + '초');
    } else {
      bits.push('주문 ' + (ST.roundIdx + 1));
      bits.push('목숨 ' + Math.max(0, ST.lives));
    }
    bits.push('콤보 ×' + ST.combo);
    bits.push('점수 ' + fmtN(ST.score));
    $('pause-stats').innerHTML = bits.map(function (b) { return '<span>' + esc(b) + '</span>'; }).join('');
    $('btn-restart').textContent = ST.mode === 'lesson' ? '이 스테이지 처음부터' : '이 모드 처음부터';
    $('pause-ov').classList.add('on');
    $('pause-ov').setAttribute('aria-hidden', 'false');
    document.body.classList.add('paused');
    syncModalInert();
    /* 키보드 사용자가 Enter로 바로 계속하기 */
    try { $('btn-resume').focus(); } catch (e) { }
  }
  function closePause() {
    if (!ST.paused && !$('pause-ov').classList.contains('on')) return;
    ST.paused = false;
    /* 일시정지한 동안에는 예약된 흐름(피드백 대기·다음 주문)의 시계도 멈춰 둔 만큼 미룬다.
       벽시계 시각으로 재는 리포트 플레이 시간에서도 멈춘 구간을 빼도록 pauseMs에 쌓는다 */
    var held = ST.pauseT0 ? Math.max(0, now() - ST.pauseT0) : 0;
    if (ST.timer && held) ST.timer.at += held;
    if (ST.taPauseAt) {
      if (ST.mode === 'timeattack' && ST.taEnd && !ST.taDone) ST.taEnd += held;
      ST.taPauseAt = 0;
    }
    if (held) ST.pauseMs = (ST.pauseMs || 0) + held;
    ST.pauseT0 = 0;
    if (A.pauseMusic) A.pauseMusic(false);
    var ov = $('pause-ov');
    if (ov) { ov.classList.remove('on'); ov.setAttribute('aria-hidden', 'true'); }
    document.body.classList.remove('paused');
    syncModalInert();
    try {
      var ae = document.activeElement;
      if (ae && ae.closest && ae.closest('#pause-ov') && ae.blur) ae.blur();
    } catch (e) { }
    var back = pauseReturnFocus; pauseReturnFocus = null;
    restoreFocusToGame(back);
  }
  function resumeGame() {
    if (!ST.paused) return;
    closePause();
  }
  function restartHere() {
    closePause();
    ST.ending = false;
    if (ST.mode === 'lesson') {
      var snap = ST.stageStart;
      if (snap) {
        /* R9: [이 스테이지 처음부터] — 점수·통계를 스테이지 시작으로 되돌리면서, 버린 판에서 흐른 시간도
           skipMs에 담아 '걸린 시간'에서 뺀다(일시정지로 멈춰 있던 구간은 pauseMs가 이미 빼므로 빼고 센다) */
        if (ST.screen === 'play' && ST.stageStart && ST.stageStart.t0) {
          var wall = Math.max(0, now() - ST.stageStart.t0);
          var pausedInStage = Math.max(0, (ST.pauseMs || 0) - (ST.stageStart.pause0 || 0));
          ST.skipMs = (ST.skipMs || 0) + Math.max(0, wall - pausedInStage);
        }
        ST.score = snap.score; ST.bestCombo = snap.bestCombo; ST.shipped = snap.shipped;
        ST.stats = clone(snap.stats);
        ST.combo = 0;
      }
      resetFever();
      beginStage();
      return;
    }
    if (ST.mode === 'timeattack') startTimeAttack();
    else if (ST.mode === 'endless') startEndless();
    else startChallenge();
  }

  /* ------------------------------------------------------------- 스테이지 끝 */
  function stageClear() {
    ST.timer = null;
    var st = STAGES[ST.stageIdx];
    var ps = ST.stats.perStage[ST.stats.perStage.length - 1];
    var lk = lvKey();
    ST.save.stageLv[lk] = Math.max(ST.save.stageLv[lk] || 1, Math.min(STAGES.length + 1, ST.stageIdx + 2));
    if (ST.stageIdx >= STAGES.length - 1) ST.save.clearedLv[lk] = true;
    /* R8: 지금까지의 누적 걸린 시간을 단계별로 남긴다 — 타이틀에서 이어하기로 돌아와도
       마지막 구간만 재지 않고 앞서 깬 스테이지들의 시간까지 합쳐 보여 준다.
       ① 클리어는 새 판을 시작한 것이므로 그 시점의 시간으로 누적을 새로 시작한다. */
    var elapsedNow = runElapsed();
    ST.save.elapsedLv[lk] = Math.round(Math.min(ELAPSED_CAP, elapsedNow));
    writeSave();
    /* 마지막 스테이지 완주 순간 최고 기록을 확정한다 — '수업 마무리 리포트'를 열지 않고
       홈으로 나가거나 탭을 닫아도 bestLv·요약 best가 남게(4·8단원과 동일 패턴) */
    if (ST.mode === 'lesson' && ST.stageIdx >= STAGES.length - 1) writeFinalBest();
    A.clear();
    $('clear-badge').textContent = st.badge;
    $('clear-title').textContent = st.name.replace(/^[^·]*·\s*/, '') + ' 클리어';
    $('clear-conc').innerHTML = st.concept;
    $('clear-rows').innerHTML =
      '<div class="cr"><span>첫 시도 출고</span><b>' + (ps ? ps.firstTry : 0) + ' / ' + (ps ? ps.total : 0) + '</b></div>' +
      '<div class="cr"><span>누적 점수</span><b>' + fmtN(ST.score) + '</b></div>' +
      '<div class="cr"><span>최고 콤보</span><b>×' + Math.max(1, ST.bestCombo) + '</b></div>' +
      '<div class="cr"><span>걸린 시간</span><b>' + global.ArcadeReport.fmtTime(elapsedNow) + '</b></div>' +
      (st.credit ? '<div class="cr cr-wide"><span>기억할 것</span><b>' + st.credit + '</b></div>' : '');
    var last = ST.stageIdx >= STAGES.length - 1;
    $('btn-clear-next').textContent = last ? '수업 마무리 리포트' : '다음 스테이지 →';
    show('clear');
  }

  /* ---------------------------------------------------------------- 리포트 */
  function gradeFor(firstTry, total, misses) {
    var p = total ? firstTry / total : 0, m = 0;
    Object.keys(misses).forEach(function (k) { m += misses[k]; });
    if (p >= 0.9 && m <= 1) return 'S';
    if (p >= 0.75) return 'A';
    if (p >= 0.55) return 'B';
    return 'C';
  }
  function missArr() {
    return Object.keys(ST.stats.misses).map(function (code) {
      return { code: code, count: ST.stats.misses[code], label: (MISS[code] || {}).label || code, note: (MISS[code] || {}).note || '' };
    }).sort(function (a, b) { return b.count - a.count; });
  }
  function dateStr() {
    var d = new Date();
    return d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + '.';
  }
  function mountCert(d) {
    $('report-cert').innerHTML =
      '<div class="cert">' +
        (d.isNew ? '<div class="cert-new">NEW</div>' : '') +
        '<div class="cert-top">' + (d.tag || '60초 러시') + '</div>' +
        (d.grade ? '<div class="cert-grade" data-grade="' + d.grade + '">' + d.grade + '</div>' : '') +
        '<div class="cert-score">' + d.score.toLocaleString() + '<span>점</span></div>' +
        '<div class="cert-rows">' +
          '<div><span>최대 콤보</span><b>×' + d.combo + '</b></div>' +
          '<div><span>출고</span><b>' + d.correct + '</b></div>' +
          '<div><span>정확도</span><b>' + Math.round(d.acc * 100) + '%</b></div>' +
        '</div>' +
        '<div class="cert-foot">' + dateStr() + ' · 중1 수학 7단원 · 입체도형</div>' +
        /* 0점으로 끝난 판은 '개인 최고 0점'처럼 기록이 있는 척하지 않는다 —
           단, 타임어택·무한에서 실제로 한 판을 끝냈으면(played) '개인 최고 0점'으로 남긴다 */
        '<div class="cert-best">' + ((d.best || 0) > 0
          ? ('개인 최고 ' + d.best.toLocaleString() + '점' + (d.isNew ? ' · 방금 갱신!' : ''))
          : (d.played ? '개인 최고 0점' : '아직 개인 최고 기록이 없어요')) + '</div>' +
      '</div>';
  }
  /* R10: 0점으로 끝난 타임어택·무한은 등급 배지를 달지 않는다(중1 1·4단원과 같은 모양) —
     공용 리포트 머리 .grade-badge를 지우고, 시도가 0건이면 '첫 시도 정답 0/0'을 '—'로 바꾼다 */
  function maskZeroReport(attempts) {
    var m = $('report-mount'); if (!m) return;
    var gb = m.querySelector('.grade-badge');
    if (gb) { gb.style.display = 'none'; gb.setAttribute('aria-hidden', 'true'); gb.setAttribute('data-grade', '-'); gb.textContent = ''; }
    if (attempts > 0) return;
    var cards = m.querySelectorAll('.rep-stat');
    for (var i = 0; i < cards.length; i++) {
      var lab = cards[i].querySelector('span');
      if (lab && lab.textContent === '첫 시도 정답') { var bEl = cards[i].querySelector('b'); if (bEl) bEl.textContent = '—'; break; }
    }
    var vs = m.querySelectorAll('.rep-bar .v');
    for (var j = 0; j < vs.length; j++) vs[j].textContent = '—';
  }
  function mountCertOf(grade, isNew, tag, bestScore, accOverride, played) {
    mountCert({
      tag: tag, grade: grade, score: ST.score, played: !!played,
      combo: Math.max(0, ST.bestCombo || 0), correct: ST.stats.correct || 0,
      /* 타임어택·무한은 판이 끝나는 순간 판정 전인 시도 1건을 분모에서 뺀 정확도를 넘겨준다 —
         예전에는 리포트는 100%(1/1)인데 바로 아래 인증서는 50%(1/2)로 어긋났다 */
      acc: accOverride != null ? accOverride : (ST.stats.attempts ? (ST.stats.correct || 0) / ST.stats.attempts : 0),
      best: bestScore == null ? (ST.score || 0) : bestScore, isNew: !!isNew
    });
  }

  /* 수업 모드 판 전체 집계 — 튜토리얼(0번)을 뺀 스테이지에서 첫 시도 정답/문항 수와 등급·정답률 */
  function lessonTally() {
    var st = ST.stats;
    var nonTut = st.perStage.filter(function (p) { return p.idx > 0; });
    var pool = nonTut.length ? nonTut : st.perStage;
    var ntFirst = pool.reduce(function (a, p) { return a + p.firstTry; }, 0);
    var ntTotal = pool.reduce(function (a, p) { return a + p.total; }, 0);
    return { firstTry: ntFirst, total: ntTotal, accuracy: ntTotal ? ntFirst / ntTotal : 0,
      grade: gradeFor(ntFirst, ntTotal, st.misses) };
  }
  /* 수업 최고 기록 확정 — 마지막 스테이지 클리어(stageClear)와 리포트(showReport)가 같은 계산을 쓴다.
     한 번 확정한 판은 다시 계산하지 않고 그 결과(신기록 여부)를 그대로 돌려준다 — 기록을 이미
     갱신한 뒤 리포트에서 다시 계산하면 같은 정답률이라 '신기록' 표시가 꺼지고, 반대로 점수가
     더 높은 판이 뒤늦게 덮어써지는 역전도 막는다. */
  function writeFinalBest() {
    if (ST.bestDone) return ST.bestNew;
    ST.bestDone = true;
    var t = lessonTally();
    var cb = curBest();
    var prevAcc = cb.accuracy || 0;
    var hasRec = !!cb.grade && cb.grade !== '-';
    /* 첫 판이라도 0점(모든 주문 시간 초과)·0%면 신기록으로 표시하지 않는다 —
       예전에는 'NEW · 개인 최고 0점 · 방금 갱신!'이 뜨고 C등급이 기록으로 저장됐다 */
    var isNew = (t.accuracy > prevAcc || !hasRec) && (t.accuracy > 0 || ST.score > 0);
    /* 정답률·등급이 그대로여도 점수가 더 높으면 최고 점수는 갱신한다 —
       예전에는 isNew일 때만 score를 저장해, 같은 정답률로 더 빠르게 완주한 판의 점수가 버려졌다 */
    var bestScoreNow = Math.max(cb.score || 0, ST.score);
    if (isNew || bestScoreNow > (cb.score || 0)) {
      if (isNew) { cb.accuracy = t.accuracy; cb.grade = t.grade; }
      cb.score = bestScoreNow;
      ST.save.bestLv[lvKey()] = cb;
      writeSave();
    }
    ST.bestNew = isNew;
    return isNew;
  }
  function showReport() {
    var st = ST.stats;
    st.endedAt = now();
    var tally = lessonTally();
    var grade = tally.grade, ntFirst = tally.firstTry, ntTotal = tally.total;
    var misses = missArr();
    var cleared = STAGES[Math.min(ST.stageIdx, STAGES.length - 1)];
    /* 리포트는 이번 판에 실제로 진행한 스테이지만 보여 준다 — 이어하기로 ②부터 시작하면
       5스테이지·23주문인데 머리말은 '6스테이지 · 27주문'으로 적히던 것을 맞춘다 */
    var playedN = st.perStage.length;
    var playedTotal = st.perStage.reduce(function (a, p) { return a + (p.total || 0); }, 0);
    var data = {
      grade: grade,
      accuracy: tally.accuracy,
      firstTry: ntFirst, totalRounds: ntTotal,
      clearedLabel: cleared.badge + ' ' + cleared.name,
      elapsedMs: runElapsed(st.endedAt),
      stages: st.perStage.map(function (p) { return { badge: STAGES[p.idx].badge, name: p.name, total: p.total, firstTry: p.firstTry }; }),
      misses: misses,
      teacherLine: misses.length ? ((MISS[misses[0].code] || {}).line || '') : '오늘은 회전체·단면·부피 비를 모두 정확히 짚었습니다. 다음 단원으로 넘어가도 좋아요.',
      modeLabel: '수업 모드 · ' + levelInfo().name + '(' + levelInfo().tag + ') · ' + (playedN || STAGES.length) + '스테이지 · ' + (playedTotal || totalRounds()) + '주문',
      unitLabel: '7단원 · 입체도형의 성질',
      title: '수업 마무리 리포트'
    };
    var best = ST.save.best;
    var cb = curBest();
    var isNew = writeFinalBest();
    global.ArcadeReport.mount($('report-mount'), data);
    mountCertOf(grade, isNew, '수업 모드', cb.score || 0);
    $('btn-teacher').style.display = '';
    ST.lastReport = 'lesson';
    var recTxt = (cb.grade && cb.grade !== '-') ? (levelInfo().name + ' ' + cb.grade + '등급') : (levelInfo().name + ' 아직 기록 없음');
    var endTxt = (best.endless || 0) > 0 ? ('무한 벨트 ' + fmtN(best.endless) + '점')
      : (best.endlessPlayed ? '무한 벨트 최고 0점' : '무한 벨트 아직 기록 없음');
    $('report-best').textContent = '이 기기 최고 기록 · ' + recTxt + ' / ' + endTxt;
    $('record-ribbon').classList.toggle('on', isNew);
    show('report');
  }

  function endlessEnd() {
    if (ST.screen === 'report') return;
    ST.timer = null;
    var best = ST.save.best;
    var isNew = ST.score > (best.endless || 0);
    var firstPlay = !best.endlessPlayed;
    best.endlessPlayed = true;
    if (isNew) { best.endless = ST.score; A.record(); } else A.clear();
    if (isNew || firstPlay) writeSave();
    /* 출고한 주문 수로 센다 — roundIdx는 시간 초과로 반송된 주문까지 올라가므로 쓰지 않는다 */
    var attempts = ST.stats.attempts || 0;
    /* 판이 끝나는 순간 아직 판정 전인 시도(돌리기 완성 260ms·절단 620ms 대기)는 분모에서 뺀다 */
    if ((ST.phase === 'spinup' || ST.phase === 'cutting') && attempts > 0) attempts--;
    var correct = ST.stats.correct || 0;
    var totalR = Math.max(1, attempts);
    var data = {
      grade: gradeFor(correct, totalR, ST.stats.misses),
      accuracy: attempts ? correct / attempts : 0,
      firstTry: correct, totalRounds: totalR,
      clearedLabel: '무한 벨트 ' + correct + '주문 출고',
      elapsedMs: runElapsed(),
      stages: [], misses: missArr(),
      teacherLine: '무한 벨트 ' + fmtN(ST.score) + '점' + (isNew ? ' — 개인 최고 기록 갱신!' : '.') + ' ' + correct + '주문 출고 · 최고 콤보 ×' + ST.bestCombo + '. 같은 개념을 더 빠르게 다시 쓰는 연습입니다.',
      modeLabel: '무한 벨트 · 콤보 ×' + ST.bestCombo,
      unitLabel: '7단원 · 입체도형의 성질',
      title: '무한 벨트 결과'
    };
    global.ArcadeReport.mount($('report-mount'), data);
    /* R10: 0점 무한은 등급 없음 — 리포트 배지·인증서 등급 자리 제거, 시도 0건이면 '0/1' 대신 '—' */
    var zeroRun = !(ST.score > 0);
    if (zeroRun) maskZeroReport(attempts);
    mountCertOf(zeroRun ? '' : data.grade, isNew, '무한 벨트', best.endless || 0, data.accuracy, true);
    ST.lastReport = 'endless';
    $('btn-teacher').style.display = '';
    $('report-best').textContent = (best.endless || 0) > 0 ? ('무한 벨트 최고 ' + fmtN(best.endless) + '점') : '무한 벨트 최고 0점';
    $('record-ribbon').classList.toggle('on', isNew);
    show('report');
  }

  function challengeEnd(win) {
    if (ST.screen === 'report') return;
    ST.timer = null;
    var cleared = win ? 5 : ST.roundIdx;
    var grade = win ? 'S' : (ST.roundIdx >= 3 ? 'A' : (ST.roundIdx >= 2 ? 'B' : 'C'));
    A.clear();
    var data = {
      grade: grade, accuracy: cleared / 5, firstTry: cleared, totalRounds: 5,
      clearedLabel: '함정 러시 ' + cleared + ' / 5',
      elapsedMs: runElapsed(),
      stages: [], misses: missArr(),
      teacherLine: win ? '함정 5개를 실수 없이 통과했습니다 — S등급.' : '함정 러시는 실수 1회에 끝납니다. 같은 함정을 한 번 더 확인하고 다시 도전해 보세요.',
      modeLabel: '함정 러시 · 실수 1회 종료',
      unitLabel: '7단원 · 입체도형의 성질',
      title: '함정 러시 결과'
    };
    global.ArcadeReport.mount($('report-mount'), data);
    mountCertOf(grade, false, '함정 러시', ST.score || 0);
    ST.lastReport = 'challenge';
    $('btn-teacher').style.display = '';
    $('report-best').textContent = '함정 러시 · ' + (win ? 'S등급 달성' : (cleared > 0 ? cleared + '라운드 통과' : '첫 함정에서 종료'));
    $('record-ribbon').classList.remove('on');
    show('report');
  }

  function timeAttackEnd() {
    if (ST.taDone) return;
    ST.taDone = true;
    ST.timer = null;
    sc.pouring = false;
    if (A.tension) A.tension(false);
    var best = ST.save.best;
    var isNew = ST.score > (best.ta || 0);
    var firstPlay = !best.taPlayed;
    best.taPlayed = true;
    if (isNew) { best.ta = ST.score; A.record(); } else A.clear();
    if (isNew || firstPlay) writeSave();
    var attempts = ST.stats.attempts || 0;
    /* 60초가 끝나는 순간 아직 판정 전인 시도(돌리기 완성 260ms·절단 620ms 대기)는
       분모에서 뺀다 — 판정하지 못한 주문이 분모에만 들어가면 '정답률 0% · 첫 시도 정답 0/1'과
       '60초 동안 한 번도 틀리지 않았습니다' 같은 한 줄이 실제와 어긋난다 */
    if ((ST.phase === 'spinup' || ST.phase === 'cutting') && attempts > 0) attempts--;
    var correct = ST.stats.correct || 0;
    var acc = attempts ? correct / attempts : 0;
    var grade = gradeFor(correct, Math.max(1, attempts), ST.stats.misses);
    var misses = missArr();
    global.ArcadeReport.mount($('report-mount'), {
      grade: grade,
      accuracy: acc,
      firstTry: correct, totalRounds: attempts,
      clearedLabel: '⏱ 60초 러시 · ' + correct + '건 출고',
      elapsedMs: 60000,
      stages: [{ badge: '⏱', name: '60초 러시', total: attempts, firstTry: correct }],
      misses: misses,
      teacherLine: misses.length ? ((MISS[misses[0].code] || {}).line || '') : (attempts ? '60초 동안 한 번도 틀리지 않았습니다 — 무한 벨트로 넘어가 보세요.' : '이번 판에는 주문을 처리하지 않았어요. 도형을 좌우로 문질러 돌리는 조작부터 다시 연습해 보세요.'),
      modeLabel: '60초 러시 · 콤보 ×' + ST.bestCombo,
      unitLabel: '7단원 · 입체도형의 성질',
      title: '60초 러시 리포트'
    });
    /* R10: 0점 60초 러시는 등급 없음 — 리포트 배지·인증서 등급 자리 제거, 시도 0건이면 '0/0' 대신 '—' */
    var zeroRun = !(ST.score > 0);
    if (zeroRun) maskZeroReport(attempts);
    mountCertOf(zeroRun ? '' : grade, isNew, '60초 러시', best.ta || 0, acc, true);
    $('btn-teacher').style.display = '';
    $('report-best').textContent = (best.ta || 0) > 0 ? ('60초 러시 최고 ' + fmtN(best.ta) + '점') : '60초 러시 최고 0점';
    $('record-ribbon').classList.toggle('on', isNew);
    ST.lastReport = 'ta';
    show('report');
  }

  /* ================================================================ 액션 */
  /* [+1컵] 물 높이 애니메이션 — 진행 중에 −1컵·확인·다음 장면이 겹치지 않게 한 곳에서 멈춘다 */
  function pourAnimStop() {
    if (sc.pourIv) { try { clearInterval(sc.pourIv); } catch (e) { } sc.pourIv = 0; }
  }
  /* 애니메이션 도중이면 예약된 양(pourTarget)을 이미 부은 것으로 본다 */
  function pourLogical() {
    return Math.min(1.12, Math.max(sc.level, sc.pourTarget || 0));
  }
  function actPour() {
    if (ST.phase !== 'work' || !ST.round || ST.round.mode !== 'pour') return;
    var cap = capOf();
    if (sc.level >= 1.02) return;
    var base = pourLogical();
    if (base >= 1.12) return;
    pourAnimStop();
    sc.cupTiltT = 0.9;
    A.pour();
    var target = Math.min(1.12, base + 1 / cap);
    sc.pourTarget = target;
    var from = sc.level, t0 = now();
    sc.slosh = 1;
    sc.pourIv = setInterval(function () {
      var k = clamp((now() - t0) / 420, 0, 1);
      sc.level = lerp(from, target, easeOut(k));
      sc.levelShown = Math.min(1, sc.level);
      updateMeter();
      if (k >= 1) { pourAnimStop(); sc.level = target; sc.cupTiltT = 0; updateMeter(); }
    }, 16);
    sc.ripples.push({ life: 0 });
  }
  function actUndo() {
    if (ST.phase !== 'work') return;
    var cur = pourLogical();
    if (cur <= 0) return;
    /* 애니메이션 도중에 눌러도 예약된 양에서 한 컵을 뺀다 — 예전에는 덜 오른 level에서 빼고
       setInterval이 곧바로 다시 끌어올려 −1컵이 먹히지 않았다 */
    pourAnimStop();
    sc.level = Math.max(0, cur - 1 / capOf());
    sc.pourTarget = sc.level;
    sc.levelShown = Math.min(1, sc.level);
    sc.cupTiltT = 0;
    if (sc.level <= 1) sc.spilled = false;
    A.tick();
    updateMeter();
  }
  function startPour() {
    if (ST.phase !== 'work' || !ST.round || ST.round.mode !== 'pour' || sc.pouring) return;
    if (sc.level >= 1.02) return;
    pourAnimStop();
    sc.level = pourLogical(); sc.levelShown = Math.min(1, sc.level);
    sc.pouring = true;
    sc.cupTiltT = 0.95;
    sc.slosh = 1;
    sc.hintDone = true;
    $('swipe-hint').classList.add('hide');
    var hb = document.querySelector('[data-pour="hold"]');
    if (hb) hb.classList.add('on');
    A.pourStart();
  }
  function stopPour() {
    if (!sc.pouring) return;
    sc.pouring = false;
    sc.cupTiltT = 0;
    var hb = document.querySelector('[data-pour="hold"]');
    if (hb) hb.classList.remove('on');
    A.pourStop();
  }

  /* ================================================================ 렌더링 */
  var lastT = 0;
  function draw(ts) {
    if (ST.screen !== 'play' || !ST.round || !sc.ready) return;
    var ctx = sc.ctx;
    ctx.save();
    if (sc.shake > 0) {
      var s = sc.shake * 3;
      ctx.translate(rnd(-s, s), rnd(-s, s));
      sc.shake = Math.max(0, sc.shake - 0.06);
    }
    var m = ST.round.mode;
    if (m === 'spin') drawSpinScene(ts);
    else if (m === 'slice') drawSliceScene(ts);
    else if (m === 'pour') drawPourScene(ts);
    else drawNetScene(ts);
    /* 피버 비네트 — 그라데이션은 한 번만 만들고 투명도만 바꾼다 */
    if (ST.fever) {
      var g = gradCache(ctx, 'fev|' + sc.W + '|' + sc.H, function () {
        var g0 = ctx.createRadialGradient(sc.W / 2, sc.H * 0.45, Math.min(sc.W, sc.H) * 0.34, sc.W / 2, sc.H * 0.45, Math.max(sc.W, sc.H) * 0.72);
        g0.addColorStop(0, 'rgba(255,197,61,0)');
        g0.addColorStop(1, 'rgba(255,150,40,1)');
        return g0;
      });
      ctx.save();
      ctx.globalAlpha = 0.10 + 0.05 * Math.sin(ts * 0.006);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, sc.W, sc.H);
      ctx.restore();
    }
    ctx.restore();
  }

  var lowTickAt = 0;
  function frame(ts) {
    var dt = Math.min(64, ts - lastT || 16);
    lastT = ts;
    if (ST.paused) { global.requestAnimationFrame(frame); return; }
    if (ST.screen === 'play' && ST.round) {
      var m = ST.round.mode;
      /* 벨트 슬라이드 */
      if (sc.beltSlide > 0) sc.beltSlide = Math.max(0, sc.beltSlide - dt / 320);
      /* 작업 게이지 — 전개도를 접은 뒤 겉넓이를 고르는 동안에도 흐른다 */
      if (ST.phase === 'work' || ST.phase === 'folded') {
        if (ST.gMax > 0) {
          ST.g -= dt;
          if (ST.g < 3000 && now() - lowTickAt > 420) { lowTickAt = now(); A.tickLow(); }
          if (ST.g <= 0) { ST.g = 0; timeOut(); }
        }
        /* 스핀: 키보드 회전 */
        if (m === 'spin') {
          var dir = (KEYS.ArrowRight ? 1 : 0) - (KEYS.ArrowLeft ? 1 : 0);
          if (dir) addSpin(dir * dt / 1000 * 2.0 * Math.PI);
        }
        /* 물 붓기 */
        if (m === 'pour' && sc.pouring) {
          sc.level = Math.min(1.12, sc.level + dt / 1000 * 0.52);
          sc.pourTarget = sc.level;
          var cn = Math.floor(sc.level * capOf() + 1e-4);
          if (cn > ST.cupCount) { ST.cupCount = cn; A.tick(); sc.ripples.push({ life: 0 }); }
          if (sc.level > 1) spill();
          updateMeter();
        }
      }
      if (m === 'spin') sc.spinVel = Math.max(0, sc.spinVel - dt / 420);
      if (m === 'spin' && sc.auto && ST.phase === 'work') {
        var ap = clamp((now() - sc.auto.at) / sc.auto.dur, 0, 1);
        sc.spinA = lerp(sc.auto.from, sc.auto.to, easeInOut(ap));
        sc.spinVel = 1;
        if (ap >= 1) { sc.auto = null; finishSpin(); }
        else if (Math.random() < 0.3) A.spin(ap);
      }
      if (m === 'pour') {
        sc.levelShown = lerp(sc.levelShown, Math.min(1, sc.level), Math.min(1, dt / 90));
        sc.cupTilt = lerp(sc.cupTilt, sc.cupTiltT, Math.min(1, dt / 110));
      }
      if (sc.split) sc.splitK = easeOut(clamp((now() - sc.splitAt) / 720, 0, 1));
      if (sc.folded) sc.foldK = easeInOut(clamp((now() - sc.foldAt) / 900, 0, 1));
      /* 타임어택 전역 시계 — 벽시계(마감 시각)로 잰다. 게임 dt는 64ms에서 잘려
         프레임이 느린 기기에서는 60초가 그보다 길어졌다. 일시정지 동안에는 마감 시각을 미룬다. */
      if (ST.mode === 'timeattack' && !ST.taDone) {
        /* taEnd에는 시작 유예가 더해져 있어 첫 1.55초 동안은 61초대 — 60초로 잘라 보여 준다 */
        ST.tl = clamp(ST.taEnd - now(), 0, 60000);
        /* taEnd가 지난 프레임에서는 timeAttackEnd가 리포트로 전환하며 tension(false)를 이미 걸었다 —
           같은 프레임에서 다시 tension(true)를 걸면 종료 직후 긴장 레이어가 재점등된다 */
        if (ST.taEnd - now() <= 0) { ST.tl = 0; timeAttackEnd(); }
        else {
          /* 막판 12초는 배경음에 긴장 레이어, 5초부터 초읽기, 3초부터는 더 쨍하게 */
          if (A.tension) A.tension(ST.tl < 12000);
          var tsec = Math.ceil(ST.tl / 1000);
          if (tsec !== ST.lastSec) {
            ST.lastSec = tsec;
            if (tsec <= 5 && tsec > 0) { if (tsec <= 3) A.finalTick(); else A.tickLow(); }
          }
        }
      }
      /* 게이지 UI */
      updateGaugeUI();
      /* 예약된 흐름 */
      if (ST.timer && now() >= ST.timer.at) {
        var f = ST.timer.fn;
        ST.timer = null;
        try { f(); } catch (err) { if (global.console) console.error(err); }
      }
      if (((ts | 0) % 6) === 0 && ST.mode === 'timeattack') updateHud();
      updateParts(dt);
      try { draw(ts); }
      catch (err) { if (!frame._warned) { frame._warned = true; if (global.console) console.error('draw error', err); } }
    } else if (ST.screen === 'title') {
      try { drawTitleArt(ts); } catch (err) { if (!frame._warned) { frame._warned = true; if (global.console) console.error('title error', err); } }
    } else {
      updateParts(dt);
    }
    global.requestAnimationFrame(frame);
  }

  function updateGaugeUI() {
    var bar = $('timerbar');
    if (!bar) return;
    var num = $('timer-num'), fill = $('timerfill');
    if (ST.gMax > 0) {
      var f = clamp(ST.g / ST.gMax, 0, 1);
      fill.style.transform = 'scaleX(' + f + ')';
      fill.classList.toggle('low', f < 0.3);
      num.textContent = (ST.g / 1000).toFixed(1) + 's';
      num.classList.toggle('low', f < 0.3);
    } else {
      var lf = ST.tl / Math.max(1, ST.tlMax);
      fill.style.transform = 'scaleX(' + clamp(lf, 0, 1) + ')';
      fill.classList.toggle('low', lf < 0.2);
      num.textContent = (Math.max(0, ST.tl) / 1000).toFixed(1) + 's';
      num.classList.toggle('low', lf < 0.2);
    }
  }

  /* ================================================================ 입력 */
  function canvasPos(e) {
    var r = $('cv').getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  function angDiff(a, b) {
    var d = Math.abs(((a - b) % 180 + 180) % 180);
    return Math.min(d, 180 - d);
  }
  function pickCandidate(p0, p1) {
    var dx = p1.x - p0.x, dy = p1.y - p0.y;
    var L = Math.hypot(dx, dy);
    if (L < 8) return null;
    var ang = Math.atan2(dy, dx) * 180 / Math.PI;
    var nx = -dy / L, ny = dx / L;
    var off = (sc.ctr.x - p0.x) * nx + (sc.ctr.y - p0.y) * ny;
    var best = 0, bestScore = 1e9;
    for (var i = 0; i < sc.cands.length; i++) {
      var c = sc.cands[i];
      var da = angDiff(ang, c.spec.gest);
      var pen = 0;
      if (!c.spec.drag) {
        var g = c.spec.gest * Math.PI / 180;
        var cnx = -Math.sin(g), cny = Math.cos(g);
        var oi = (c.px - sc.ctr.x) * cnx + (c.py - sc.ctr.y) * cny;
        pen = Math.abs(oi - off) / sc.rpx * 62;
      }
      var score = da + pen;
      if (score < bestScore) { bestScore = score; best = i; }
    }
    var sel = sc.cands[best];
    if (sel && sel.spec.drag) {
      sel.d = clamp(off / Math.max(20, sc.rpx * 0.95), -1, 1) * sel.spec.range;
    }
    return best;
  }

  function buildCandidates(round) {
    var out = [];
    if (round.mode !== 'slice') { sc.cands = out; return; }
    (round.cuts || []).forEach(function (cut) {
      var spec = cutSpec(sc.kind, cut.id);
      var plane = { n: spec.n, d: spec.drag ? 0 : spec.d };
      var sec = R.sectionPolygon(sc.mesh.faces, plane);
      var c3 = R.v3(0, 0, 0);
      sec.forEach(function (p) { c3 = R.add(c3, p); });
      c3 = R.mul(c3, 1 / Math.max(1, sec.length));
      var p = R.proj(c3);
      out.push({
        id: cut.id, name: cut.name, spec: spec, plane: plane,
        section: sec, shape: SEC[sc.kind] ? SEC[sc.kind][cut.id] : null, px: p.x, py: p.y, d: plane.d
      });
    });
    sc.cands = out;
    ST.sel = 0;
  }

  var SEC = {
    cylinder: { perp: 'circle', axis: 'rect', tilt: 'ellipse' },
    cone: { perp: 'circle', axis: 'isoTriangle', tilt: 'ellipse' },
    frustum: { perp: 'circle', axis: 'trapezoid', tilt: 'ellipse' },
    sphere: { center: 'bigCircle', off: 'circle' },
    cube: { flat: 'square', edge: 'rect', corner: 'triangle', mid6: 'hexagon' },
    prism: { base: 'triangle', vert: 'rect' }
  };
  var NY = R.v3(0, 1, 0), NZ = R.v3(0, 0, 1);
  var N_TILT = R.unit(R.v3(0, 0.76, 0.65));
  var N_DIAG = R.unit(R.v3(1, 1, 1));
  var N_EDGE = R.unit(R.v3(1, -1, 0));

  function cutSpec(solid, id) {
    var round = (solid === 'cylinder' || solid === 'cone' || solid === 'frustum');
    if (round) {
      if (id === 'perp') return { n: NY, drag: true, range: 0.72, gest: 0 };
      if (id === 'axis') return { n: NZ, d: 0, gest: 90 };
      if (id === 'tilt') return { n: N_TILT, d: 0, gest: 45 };
    }
    if (solid === 'sphere') {
      if (id === 'center') return { n: NY, d: 0, gest: 0 };
      if (id === 'off') return { n: NY, d: 0.55, gest: 0 };
    }
    if (solid === 'cube') {
      if (id === 'flat') return { n: NY, drag: true, range: 0.66, gest: 0 };
      if (id === 'edge') return { n: N_EDGE, d: 0, gest: 90 };
      if (id === 'corner') return { n: N_DIAG, d: 0.58, gest: 45 };
      if (id === 'mid6') return { n: N_DIAG, d: 0, gest: 45 };
    }
    if (solid === 'prism') {
      if (id === 'vert') return { n: NZ, d: 0, gest: 90 };
      if (id === 'base') return { n: NY, drag: true, range: 0.58, gest: 0 };
    }
    return { n: NY, d: 0, gest: 0 };
  }

  function bindCanvas() {
    var cv = $('cv');
    var drag = null;

    /* 우클릭·모바일 길게 누르기 메뉴가 드래그(문지르기·쓸어 베기)와 꾹 붓기를 끊지 않게 */
    var wrapEl = $('wrap');
    if (wrapEl) wrapEl.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    var ctlEl = $('controls');
    if (ctlEl) ctlEl.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    function releaseCap(pid) {
      try { if (pid !== undefined && cv.hasPointerCapture && cv.hasPointerCapture(pid)) cv.releasePointerCapture(pid); } catch (err) { }
    }

    cv.addEventListener('pointerdown', function (e) {
      if (!ST.round || ST.paused) return;
      A.unlock();
      if (e.button !== undefined && e.button > 0) return;   /* 우클릭·중간 버튼 무시 */
      if (ST.phase !== 'work') return;
      if (drag) return;   /* 멀티터치 — 이미 다른 손가락이 조작 중 */
      if (ST.round.mode === 'pour') { startPour(); return; }
      var p = canvasPos(e);
      drag = { p0: p, p1: p, len: 0, id: e.pointerId, spin: 0 };
      sc.trail.length = 0;
      sc.trail.push({ x: p.x, y: p.y, t: now() });
      cv.classList.add('slicing');
      try { cv.setPointerCapture(e.pointerId); } catch (err) { }
      if (ST.round.mode === 'slice') pickCandidate(p, { x: p.x + 1, y: p.y });
      e.preventDefault();
    });

    cv.addEventListener('pointermove', function (e) {
      if (!drag || ST.paused) return;
      if (e.pointerId !== undefined && drag.id !== undefined && e.pointerId !== drag.id) return;
      var p = canvasPos(e);
      var dx = p.x - drag.p1.x;
      drag.len += Math.hypot(p.x - drag.p1.x, p.y - drag.p1.y);
      drag.p1 = p;
      if (ST.round && ST.round.mode === 'spin') {
        if (Math.abs(dx) > 0.5) {
          drag.spin += Math.abs(dx);
          addSpin(Math.abs(dx) / (sc.W * 0.42) * Math.PI * 2);
        }
        e.preventDefault();
        return;
      }
      sc.trail.push({ x: p.x, y: p.y, t: now() });
      if (sc.trail.length > 40) sc.trail.shift();
      if (ST.round && ST.round.mode === 'slice') {
        var idx = pickCandidate(drag.p0, p);
        if (idx != null && idx !== ST.sel) {
          ST.sel = idx;
          markCutButtons();
          A.select(idx);
        }
      }
      e.preventDefault();
    });

    function endDrag(e) {
      if (!drag) return;
      if (e && e.pointerId !== undefined && drag.id !== undefined && e.pointerId !== drag.id) return;
      var p = e && e.clientX !== undefined ? canvasPos(e) : drag.p1;
      var dist = Math.hypot(p.x - drag.p0.x, p.y - drag.p0.y);
      cv.classList.remove('slicing');
      var wasSpin = drag.spin;
      drag = null;
      if (ST.phase !== 'work' || !ST.round) return;
      if (ST.round.mode === 'spin') {
        if (wasSpin < 8) addSpin(Math.PI * 2 * 0.10);   /* 톡톡 두드려도 돌아간다 */
        return;
      }
      if (ST.round.mode === 'slice' && dist > 16) {
        var c = sc.cands[ST.sel];
        if (c && dist > sc.rpx * 0.9) commitSlice();
      }
    }
    cv.addEventListener('pointerup', function (e) {
      if (ST.round && ST.round.mode === 'pour') { stopPour(); return; }
      if (!drag) return;
      if (e.pointerId !== undefined && drag.id !== undefined && e.pointerId !== drag.id) return;
      releaseCap(e.pointerId);
      endDrag(e);
    });
    /* pointercancel은 베기 완료로 치지 않는다 — 캡처만 풀고 조작을 취소한다 */
    cv.addEventListener('pointercancel', function (e) {
      if (ST.round && ST.round.mode === 'pour') stopPour();
      if (drag && (e.pointerId === undefined || drag.id === undefined || e.pointerId === drag.id)) {
        releaseCap(e.pointerId);
        drag = null; cv.classList.remove('slicing');
      }
    });
    cv.addEventListener('lostpointercapture', function (e) {
      if (drag && (e.pointerId === undefined || drag.id === undefined || e.pointerId === drag.id)) {
        drag = null; cv.classList.remove('slicing');
      }
    });
    cv.addEventListener('pointerleave', function () { if (ST.round && ST.round.mode === 'pour') stopPour(); });
    global.addEventListener('blur', function () { stopPour(); KEYS = {}; });
  }

  function markCutButtons() {
    $$('.cut-btn').forEach(function (b, i) { b.classList.toggle('on', i === ST.sel); });
    $$('.spin-card').forEach(function (b, i) { b.classList.toggle('on', i === ST.sel); });
  }

  /* 회전체 평면 카드 전환 — 클릭·숫자 키가 같은 초기화를 쓴다.
     자동 회전(sc.auto) 도중 카드를 바꾸면 이전 평면 기준 회전이 이어지며 새 평면이 완성되던 것과,
     숫자 키로 바꿀 때 spinVel·spinNeed가 남던 것을 함께 정리한다 */
  function selectSpinPlane(i) {
    ST.sel = i;
    sc.auto = null;
    sc.spinA = 0; sc.spinVel = 0;
    sc.kind = spinSolidKind();
    sc.mesh = R.meshOf(sc.kind);
    layoutScene(sceneRegion('spin'));
    sc.spinNeed = spinNeedOf(ST.round);
    markCutButtons(); A.select(i); renderTarget();
  }

  /* ================================================================ 키 입력 */
  var KEYS = {};

  function bind() {
    bindCanvas();

    /* 버튼을 누른 뒤 포커스가 남아 Enter가 그 버튼을 다시 누르는 일을 막는다 */
    document.addEventListener('click', function (e) {
      var bt = e.target && e.target.closest ? e.target.closest('button') : null;
      if (bt) global.setTimeout(function () { try { bt.blur(); } catch (err) { } }, 0);
    });

    /* HTML 버튼 클릭 효과음 — 게임 조작 바(#controls)는 각 동작이 자기 소리를 내므로 뺀다 */
    document.addEventListener('click', function (e) {
      var bt = e.target && e.target.closest ? e.target.closest('button, a.back') : null;
      if (!bt || bt.disabled) return;
      if (bt.closest('#controls') || bt.hasAttribute('data-pour')) return;
      if (A.unlock) A.unlock();
      if (A.tick) A.tick();
    });

    document.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!b) return;
      if (ST.paused) return;
      var act = b.getAttribute('data-act');
      if (act === 'plane') {
        if (ST.phase !== 'work' || !ST.round || ST.round.mode !== 'spin') return;
        selectSpinPlane(parseInt(b.getAttribute('data-i'), 10) || 0);
        return;
      }
      if (act === 'cut') {
        if (ST.phase !== 'work') return;
        ST.sel = parseInt(b.getAttribute('data-i'), 10) || 0;
        var cd = sc.cands[ST.sel];
        if (cd && cd.spec.drag) cd.d = 0;
        markCutButtons();
        A.select(ST.sel);
        return;
      }
      if (act === 'plus' || act === 'minus') {
        if (ST.phase !== 'work' && ST.phase !== 'folded') return;
        var tp = b.getAttribute('data-type');
        if (act === 'plus' && (ST.pieces[tp] || 0) < 8) ST.pieces[tp] = (ST.pieces[tp] || 0) + 1;
        if (act === 'minus' && (ST.pieces[tp] || 0) > 0) ST.pieces[tp] = (ST.pieces[tp] || 0) - 1;
        A.tick();
        setFeedback('');
        if (ST.phase === 'folded') {
          sc.folded = false; sc.foldK = 0; ST.phase = 'work'; ST.coeff = 0; ST.areaOpts = null;
          var ar0 = document.querySelector('.area-row');
          if (ar0) ar0.style.display = 'none';
          var fb0 = document.querySelector('[data-act="fold"]');
          if (fb0) fb0.style.display = '';
        }
        renderControls();
        return;
      }
      if (act === 'area') {
        if (ST.phase !== 'folded') return;
        commitArea(parseInt(b.getAttribute('data-v'), 10));
        return;
      }
      if (act === 'next') { nextOrder(); return; }
      if (act === 'retry') { retryOrder(); return; }
      if (act === 'commit-area') { commitArea(); return; }
      if (ST.phase !== 'work') return;
      if (act === 'commit') {
        if (!ST.round) return;
        if (ST.round.mode === 'slice') commitSlice();
        else if (ST.round.mode === 'pour') commitPour();
        else if (ST.round.mode === 'spin') autoSpin();
        return;
      }
      if (act === 'spin') { autoSpin(); return; }
      if (act === 'pour') { actPour(); return; }
      if (act === 'undo') { actUndo(); return; }
      if (act === 'fold') { commitFold(); return; }
    });

    document.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;   /* Ctrl+R 새로고침 등 브라우저 단축키를 가로채지 않는다 */
      /* 포커스된 버튼·링크는 Enter/Space 기본 클릭에 맡긴다 —
         예전에는 난이도 칩에서 Enter를 누르면 칩 선택과 함께 입장까지 돼 버렸다. */
      var te = e.target;
      var onCtl = te && te.closest ? te.closest('button, a, input, select, textarea') : null;
      if ($('help').classList.contains('on')) {
        if (e.key === 'Tab') { trapTab($('help'), e); return; }
        if (e.key === 'Escape') { if (!e.repeat) { e.preventDefault(); closeHelp(); } return; }
        if (e.key === 'Enter' && !e.repeat) {
          var ah = document.activeElement;
          var onHelpBtn = !!(ah && (ah.tagName === 'BUTTON' || ah.tagName === 'A') && $('help').contains(ah));
          if (!onHelpBtn) { e.preventDefault(); closeHelp(); }
        }
        return;   /* 도움말이 열려 있는 동안 Enter·Space·숫자가 게임으로 새지 않는다 */
      }
      if (e.repeat) return;   /* 키를 누르고 있었을 때 Esc 일시정지가 오가거나 Enter가 다음 주문을 제출하지 않게 */
      if (e.key === 'Enter' && ST.screen === 'title') {
        if (onCtl) return;
        e.preventDefault();
        if (!navGo()) return;
        A.unlock(); startLesson(false); return;
      }
      if (e.key === 'Enter' && ST.screen === 'intro') {
        if (onCtl) return;
        e.preventDefault();
        if (!navGo()) return;   /* 타이틀 Enter의 반동·연타로 인트로를 건너뛰지 않게 */
        A.unlock(); beginStage(); return;
      }
      if (e.key === 'Escape' && ST.screen === 'intro') { e.preventDefault(); goTitle(); return; }
      if (ST.screen !== 'play' || !ST.round) return;
      if (onCtl && (e.key === 'Enter' || e.key === ' ')) return;
      var k = e.key;
      if (k === 'Escape') {
        e.preventDefault();
        if (ST.paused) resumeGame(); else pauseGame();
        return;
      }
      if (ST.paused) {
        if (k === 'Tab') { trapTab($('pause-ov'), e); return; }
        if (k === 'Enter' || k === ' ') { e.preventDefault(); resumeGame(); }
        return;
      }
      if (k === 'ArrowLeft' || k === 'ArrowRight' || k === ' ') KEYS[k] = true;
      if (k >= '1' && k <= '6') {
        var i = parseInt(k, 10) - 1;
        if (ST.phase === 'folded' && ST.round.mode === 'net' && ST.areaOpts && ST.areaOpts[i] != null) {
          commitArea(ST.areaOpts[i]);
          e.preventDefault(); return;
        }
        if (ST.round.mode === 'net' && ST.phase === 'work' && ST.round.pieces && ST.round.pieces[i]) {
          var tpz = ST.round.pieces[i].type;
          if ((ST.pieces[tpz] || 0) < 8) ST.pieces[tpz] = (ST.pieces[tpz] || 0) + 1;
          A.tick(); setFeedback(''); renderControls();
          e.preventDefault(); return;
        }
        if (ST.round.mode === 'spin' && ST.phase === 'work' && i < ST.round.planes.length) {
          selectSpinPlane(i);
          e.preventDefault(); return;
        }
        if (ST.round.mode === 'slice' && ST.phase === 'work' && i < sc.cands.length) {
          ST.sel = i;
          var cd = sc.cands[i];
          if (cd && cd.spec.drag) cd.d = 0;
          markCutButtons(); A.select(i);
          e.preventDefault(); return;
        }
      }
      if (k === 'ArrowLeft' || k === 'ArrowRight') {
        if (ST.round.mode === 'slice' && ST.phase === 'work' && sc.cands.length) {
          var d2 = k === 'ArrowRight' ? 1 : -1;
          ST.sel = (ST.sel + d2 + sc.cands.length) % sc.cands.length;
          var cd2 = sc.cands[ST.sel];
          if (cd2 && cd2.spec.drag) cd2.d = 0;
          markCutButtons(); A.select(ST.sel);
          e.preventDefault();
        } else if (ST.round.mode === 'spin' && ST.phase === 'work') {
          e.preventDefault();
        }
        return;
      }
      if (k === ' ' && ST.round.mode === 'pour' && ST.phase === 'work') { e.preventDefault(); actPour(); return; }
      if (k === 'Enter' || k === ' ') {
        e.preventDefault();
        /* 결과가 난 직후·다음 주문으로 넘어온 직후의 Enter 연타는 무시 —
           성공/실패 배너를 읽기 전에 넘어가거나 [다시 처리]가 바로 지워지지 않게 */
        if (ST.phase === 'judge' || ST.phase === 'fail') { if (now() - (ST.lastAdvAt || -1e9) < 400) return; nextOrder(); return; }
        if (ST.phase === 'miss') { if (now() - (ST.lastAdvAt || -1e9) < 400) return; retryOrder(); return; }
        if (ST.phase === 'work') {
          if (now() - (ST.lastAdvAt || -1e9) < 400) return;
          if (ST.round.mode === 'slice') commitSlice();
          else if (ST.round.mode === 'pour') commitPour();
          else if (ST.round.mode === 'net') commitFold();
          else if (ST.round.mode === 'spin') autoSpin();
        } else if (ST.phase === 'folded') commitArea();
        return;
      }
      /* R은 오답('miss')의 다시 처리만 — 시간 초과 반송('fail')에서 누르면 게이지 0인 채 되살아나
         곧바로 또 반송되며 'slow'가 두 번 쌓였다 */
      if ((k === 'r' || k === 'R') && ST.phase === 'miss') { retryOrder(); return; }
    });
    document.addEventListener('keyup', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === ' ') KEYS[e.key] = false;
    });

    var fh = $('btn-formula-hint');
    if (fh) fh.addEventListener('click', function () {
      var st = $('stage'); if (!st) return;
      var on = st.classList.toggle('formula-on');
      fh.setAttribute('aria-expanded', on ? 'true' : 'false');
      fh.textContent = on ? '💡 힌트·공식 숨기기' : '💡 힌트·공식 보기';
      sizeCabinet();
    });
    $('btn-start').addEventListener('click', function () { A.unlock(); startLesson(false); });
    $('btn-continue').addEventListener('click', function () { A.unlock(); startLesson(true); });
    $('btn-intro-go').addEventListener('click', beginStage);
    $('btn-intro-back').addEventListener('click', goTitle);
    $('btn-clear-next').addEventListener('click', function () {
      if (ST.screen !== 'clear') return;
      if (ST.stageIdx >= STAGES.length - 1) { showReport(); return; }
      ST.stageIdx++; openIntro();
    });
    $('btn-clear-ta').addEventListener('click', function () { A.unlock(); startTimeAttack(); });
    $('btn-clear-home').addEventListener('click', function () { window.location.href = '../'; });
    $('btn-home').addEventListener('click', pauseGame);
    $('btn-guide').addEventListener('click', function () {
      if (ST.screen === 'play') pauseGame();
      openHelp();
    });
    $('btn-resume').addEventListener('click', resumeGame);
    $('btn-pause-guide').addEventListener('click', openHelp);
    $('btn-restart').addEventListener('click', restartHere);
    $('btn-quit').addEventListener('click', goTitle);
    $('btn-report-again').addEventListener('click', function () {
      if (ST.lastReport === 'ta') { startTimeAttack(); return; }
      if (ST.lastReport === 'endless') { startEndless(); return; }
      if (ST.lastReport === 'challenge') { startChallenge(); return; }
      startLesson(false);
    });
    $('btn-report-home').addEventListener('click', function () { window.location.href = '../'; });
    $('btn-endless').addEventListener('click', function () { A.unlock(); startEndless(); });
    $('btn-challenge').addEventListener('click', function () { A.unlock(); startChallenge(); });
    $('btn-timeattack').addEventListener('click', function () { A.unlock(); startTimeAttack(); });
    $('btn-how').addEventListener('click', openHelp);
    $('btn-help-close').addEventListener('click', closeHelp);
    $('btn-teacher').addEventListener('click', function () {
      var m = $('report-mount');
      m.parentNode.classList.toggle('teacher');
      this.textContent = m.parentNode.classList.contains('teacher') ? '학생 화면으로' : '교사용 크게 보기';
    });
    /* 난이도 칩 — 클릭·키보드(←→/Home/End) 둘 다 지원 */
    var chips = $$('#diff-pick .dp-chip');
    chips.forEach(function (b, i) {
      b.addEventListener('click', function () { A.unlock(); setLevel(+b.getAttribute('data-level')); });
      b.addEventListener('keydown', function (e) {
        var j = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % chips.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i + chips.length - 1) % chips.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = chips.length - 1;
        if (j >= 0) {
          e.preventDefault();
          setLevel(+chips[j].getAttribute('data-level'));
          chips[j].focus();
        }
      });
    });
    refreshDiffUI();
    $('btn-reset').addEventListener('click', function () {
      if (!global.confirm('이 기기의 아케이드 기록을 지울까요? 되돌릴 수 없어요.')) return;
      global.ArcadeSave.reset(SAVE_KEY);
      loadSave();
      applySaveLevel(true);   /* 기록을 지우면 난이도도 기본 1단계로 돌아간다 */
      goTitle();
    });
    $('btn-sound').addEventListener('click', toggleSound);
    $('btn-sound2').addEventListener('click', toggleSound);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'm' && e.key !== 'M') return;
      if (e.repeat) return;
      var t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      toggleSound();
    });
    /* 탭을 벗어나면 일시정지 — 벽시계 타임어택이 자리를 비운 동안 피하지 않게 */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && ST.screen === 'play' && ST.round && !ST.paused) pauseGame();
    });
    /* 모달 inert 미지원 환경의 대체 가드 — 모달이 열려 있으면 포커스가 뒤 화면으로
       새지 않게 모달 안 첫 버튼으로 돌려보낸다 */
    document.addEventListener('focusin', function (e) {
      if (!modalOpen()) return;
      var ov = $('help').classList.contains('on') ? $('help')
        : ($('pause-ov').classList.contains('on') ? $('pause-ov') : null);
      if (!ov || ov.contains(e.target)) return;
      var f = ov.querySelector('button:not([disabled])');
      if (f && f.focus && f.getClientRects().length) { try { f.focus(); } catch (e2) { } }
    }, true);

    var rt = null;
    function onResize() {
      if (rt) clearTimeout(rt);
      rt = setTimeout(function () {
        if (ST.screen === 'play') sizeCabinet();
        else if (ST.screen === 'title') drawTitleArt(now());
      }, 80);
    }
    global.addEventListener('resize', onResize);
    if (global.visualViewport) global.visualViewport.addEventListener('resize', onResize);
    global.addEventListener('orientationchange', function () { setTimeout(onResize, 220); });
  }

  /* ================================================================ 도움말 */
  function openHelp() {
    var h = $('help');
    helpReturnFocus = document.activeElement;
    h.classList.add('on');
    syncModalInert();
    /* 짧은 화면(360×640 등)에서는 도움말이 스크롤되는데, 닫기 버튼에 포커스를 주면
       브라우저가 맨 아래로 스크롤해 제목("조작 한눈에")이 잘려 보인다 — 맨 위부터 보이게 */
    try { h.scrollTop = 0; } catch (e) { }
    try { $('btn-help-close').focus({ preventScroll: true }); }
    catch (e) { try { $('btn-help-close').focus(); } catch (e2) { } }
  }
  function closeHelp() {
    var h = $('help');
    if (!h.classList.contains('on')) return;
    h.classList.remove('on');
    try {
      var a = document.activeElement;
      if (a && h.contains(a) && a.blur) a.blur();
    } catch (e) { }
    if ($('pause-ov').classList.contains('on')) {
      /* 일시정지 위에서 연 도움말이면 일시정지 메뉴로 돌아간다 */
      helpReturnFocus = null;
      syncModalInert();
      restoreFocus($('btn-pause-guide'));
      return;
    }
    syncModalInert();
    var back = helpReturnFocus; helpReturnFocus = null;
    restoreFocus(back);
  }

  var soundOn = true;
  function toggleSound() {
    soundOn = A.toggle ? !!A.toggle() : ((A.setEnabled(!soundOn)), !soundOn);
    [$('btn-sound'), $('btn-sound2')].forEach(function (b) { if (b) b.textContent = soundOn ? '🔊' : '🔇'; });
    try { global.localStorage.setItem(SOUND_KEY, soundOn ? '1' : '0'); } catch (e) { }
    try { global.localStorage.setItem('arcade.sound', soundOn ? '1' : '0'); } catch (e) { }
  }

  /* ================================================================ boot */
  function boot() {
    loadSave();
    try {
      var sv = global.localStorage.getItem(SOUND_KEY);
      if (sv === null) sv = global.localStorage.getItem('arcade.sound');
      if (sv === '0') { soundOn = false; A.setEnabled(false); }
    } catch (e) { }
    [$('btn-sound'), $('btn-sound2')].forEach(function (b) { if (b) b.textContent = soundOn ? '🔊' : '🔇'; });
    bind();
    applySaveLevel(true);
    goTitle();
    global.requestAnimationFrame(frame);
  }

  function startFromQuery() {
    var q = null;
    try { q = new URLSearchParams(window.location.search); } catch (e) { q = null; }
    var m = q ? (q.get('mode') || '').toLowerCase() : '';
    var st = q ? parseInt(q.get('st'), 10) : 0;
    var lv = q ? parseInt(q.get('lv'), 10) : 0;
    /* ?lv=2 는 이 기기 세이브를 건드리지 않고 2단계를 바로 열어 본다(수업·검수용).
       quiet setLevel은 타이틀을 다시 그리지 않으므로, 타이틀에 머무는 경우(모드 인자 없음)
       저장된 1단계 기록·이어하기가 그대로 남지 않게 goTitle()로 다시 그린다 */
    if (lv === 1 || lv === 2) {
      setLevel(lv, true);
      if (ST.screen === 'title') goTitle();
    }
    if (m === 'ta' || m === 'timeattack') { startTimeAttack(); }
    else if (m === 'endless') { startEndless(); }
    else if (m === 'challenge') { startChallenge(); }
    else if (st > 0) {
      /* 수업에서 특정 스테이지부터 바로 시작 (예: ?st=4) */
      startLesson(false);
      ST.stageIdx = clamp(st - 1, 0, STAGES.length - 1);
      openIntro();
    }
  }
  function bootAll() { boot(); startFromQuery(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAll);
  else bootAll();

  /* 개발·검증용 최소 핸들 (로컬·file: 환경 + ?dev=1 한정) */
  var isLocal = false;
  try { isLocal = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) || window.location.protocol === 'file:'; } catch (e) { }
  if (isLocal && /[?&]dev=1(?:&|$)/.test(window.location.search)) global.UNIT6 = {
    state: ST, scene: sc,
    startLesson: startLesson, beginStage: beginStage, nextOrder: nextOrder,
    commitSlice: commitSlice, commitPour: commitPour, commitFold: commitFold, commitArea: commitArea,
    addSpin: addSpin, retryOrder: retryOrder,
    startEndless: startEndless, startChallenge: startChallenge, startTimeAttack: startTimeAttack,
    showReport: showReport, goTitle: goTitle, sizeCabinet: sizeCabinet,
    _dbg: { arriveOrder: arriveOrder, buildScene: buildScene, renderControls: renderControls, judgeSpin: judgeSpin, onSuccess: onSuccess }
  };
})(window);
