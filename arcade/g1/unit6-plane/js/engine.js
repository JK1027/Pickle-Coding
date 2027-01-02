/* ==========================================================================
   arcade/unit6-plane/js/engine.js — 「평면도형 쉘터 · 타일 공방」 엔진
   중1 수학 6단원 · 평면도형의 성질
   · 실시간 조작(끌어서 걷기) + 빈 터에서 건설 게이지 → 개념 미션
   · 방을 지을 때마다 쉘터 바닥이 정다각형으로 한 변씩 자란다
   · 부채꼴 감시탑이 중심각만큼 탐조등을 열어 슬라임을 막는다
   ========================================================================== */
(function () {
  'use strict';

  var D = window.ARC6, A = window.Art6, SFX = window.SFX6;
  var KEY = window.ArcadeSave.key(D.unit, D.gameId);
  /* 세이브 v2 — 1단계(쉬움)·2단계(도전)의 진행(stageLv)·완주(clearedLv)·
     수업 최고(bestLv)를 단계별로 나눠 저장한다. 1단계에서 깬 스테이지가
     2단계 '이어하기'로 넘어오거나 한 단계의 기록이 다른 단계를 가리지 않게.
     타임어택·무한 기록과 오개념 누적은 두 단계가 함께 쓴다.
     v1(평면 stage·cleared·best)은 골라 둔 단계 자리로 옮겨 온다.
     허브(arcade/g1)가 읽는 평면 stage·cleared·best는 두 단계를 합친 요약이다. */
  var SAVE_VERSION = 2;
  var STAGE_MAX = 5;
  /* 타임어택 시작 유예 — 시작하자마자 60초가 깎이면 화면 전환·첫 문제를 읽는 동안
     1.5초 이상을 그냥 잃는다. 형제 단원(중1 1·3·4단원)과 같은 1.55초,
     모션 줄이기 설정이면 0.95초만 준다. taEnd에 유예를 더해 두었으므로
     일시정지하면 유예와 시계가 함께 멈춘다. */
  var TA_GRACE = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 0.95 : 1.55;
  /* [R9] 손상 저장값 상한 — '9e99'·1e15 같은 점수·오개념 횟수·걸린 시간이 그대로 화면에 찍히던 것.
     정상 플레이(최고 ~수만 점·오개념 수십 회)는 닿지 않는 선에서 자른다 */
  var SCORE_CAP = 9999999, MISS_CAP = 9999, ELAPSED_CAP = 21600000; /* ELAPSED_CAP = 6시간(ms) */

  /* ------------------------------------------------------------------ DOM */
  function $(id) { return document.getElementById(id); }
  var el = {};
  ['cv-title', 'btn-start', 'btn-continue', 'btn-timeattack', 'btn-endless', 'title-best', 'btn-reset',
    'diff-pick', 'diff-note', 'hud-lv', 'help-level', 'fact-time', 'fact-missions',
    'btn-sound', 'btn-how', 'btn-intro-back', 'intro-step', 'intro-dots', 'intro-badge', 'intro-name',
    'intro-concept', 'intro-text', 'intro-tip', 'intro-rounds', 'btn-intro-go', 'cv', 'wrap', 'cabinet',
    'prompt', 'timerbar', 'timerfill', 'hud-badge', 'hud-name', 'hud-dots', 'hud-time', 'res-star',
    'res-wood', 'res-gem', 'pill-star', 'pill-wood', 'pill-gem', 'goal-room', 'hud-hearts',
    'hud-score', 'mission', 'm-tag', 'm-code', 'm-q', 'm-opts', 'm-fb', 'm-skip', 'boss-tag',
    'boss-hp', 'side-guide-stage', 'side-guide', 'side-progress', 'side-run', 'side-facil',
    'pause', 'pause-meta', 'btn-pause-resume', 'btn-pause-help', 'btn-pause-restart', 'btn-pause-quit',
    'btn-pause-sound', 'help-guide', 'help-guide-name',
    'clear-badge', 'clear-title', 'clear-conc', 'clear-rows', 'btn-clear-next', 'btn-clear-report',
    'btn-clear-home', 'combo-pop', 'toast', 'help', 'btn-help-close', 'btn-home',
    'report-mount', 'report-cert', 'report-best', 'record-ribbon', 'btn-report-again', 'btn-report-stage',
    'btn-report-home'].forEach(function (k) { el[k.replace(/-/g, '_')] = $(k); });
  var appEl = document.querySelector('.app'); /* 모달 inert 대상 — #help·#pause는 .app 밖 */
  el.hud = document.querySelector('.screen[data-screen="play"] .hud'); /* HUD 줄 수 감지(syncHud) */

  var ctx = el.cv.getContext('2d');
  var tctx = el.cv_title ? el.cv_title.getContext('2d') : null;

  /* ------------------------------------------------------------------ view */
  var view = { w: 360, h: 640, dpr: 1, cx: 180, cy: 300, rx: 165, ry: 290, u: 165, sq: 0.58, tall: true, shake: 0 };

  var PLOT_POS = {
    wide: {
      r0: [-0.60, -0.46], r1: [0.60, -0.46], r2: [-0.60, 0.46], r3: [0.60, 0.46],
      t0: [-0.73, 0.0], t1: [0.73, 0.0]
    },
    tall: {
      r0: [-0.70, -0.44], r1: [0.70, -0.44], r2: [-0.70, 0.44], r3: [0.70, 0.44],
      t0: [-0.74, 0.0], t1: [0.74, 0.0]
    }
  };

  /* ----------------------------------------------------------------- state */
  var screen = 'title';     // title | intro | play | clear | report
  var mode = 'campaign';    // campaign | timeattack | endless
  var paused = false;
  var pausedDirty = true;   /* 멈춘 동안에는 마지막 한 프레임만 그리고 캔버스를 쉬게 한다 */
  var carryScore = 0, pendingCarry = 0, pendingNext = false;
  var lastIsNew = false;
  var S = null;
  var run = null;           // 세션 누적 기록
  function freshSave() {
    return { version: SAVE_VERSION, level: 1, levelPicked: false,
      stageLv: { '1': 0, '2': 0 }, clearedLv: { '1': false, '2': false }, bestLv: { '1': {}, '2': {} },
      stage: 0, cleared: false, best: {},
      timeattack: {}, endless: {}, misses: {},
      /* [R9] 단계별 누적 플레이 시간(ms) — 이어하기로 돌아와도 앞서 깬 스테이지의 걸린 시간까지 합친다 */
      elapsedLv: { '1': 0, '2': 0 }, updatedAt: '' };
  }
  var save = freshSave();
  var level = 1;             /* 지금 판의 난이도 — 1단계(쉬움, 기본) / 2단계(도전, 기존) */
  var lastTs = 0;

  /* [R9] 저장값은 자기 키(hasOwnProperty)만 읽는다 — '__proto__'·'constructor'·'hasOwnProperty'
     같은 열쇠가 섞여도 진행·기록·오개념으로 새지 않게 */
  function own(o, k) { return !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k); }
  /* 키 순서와 무관한 비교용 문자열 — 정제 결과가 저장된 원본과 같은지(즉시 재저장 필요 여부) 판단 */
  function stableStr(v) {
    if (v === undefined) return 'null';
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(stableStr).join(',') + ']';
    return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + stableStr(v[k]); }).join(',') + '}';
  }
  /* 숫자로 읽히는 값(숫자·숫자 문자열)만 수로 본다 — true/배열/객체/빈 문자열은 버린다 */
  function numOf(v) {
    if (typeof v === 'number') return isFinite(v) ? v : NaN;
    if (typeof v === 'string' && v.replace(/\s+/g, '') !== '') { var n = Number(v); return isFinite(n) ? n : NaN; }
    return NaN;
  }
  function capInt(v, cap) {
    var n = numOf(v);
    if (n !== n || n <= 0) return 0;
    return Math.min(cap, Math.floor(n));
  }
  function plainObj(v) { return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {}; }
  function cleanSlot(v) {
    v = plainObj(v);
    var o = {}, sc = own(v, 'score') ? numOf(v.score) : NaN, ac = own(v, 'accuracy') ? numOf(v.accuracy) : NaN;
    /* 상한이 없으면 손상된 거대 점수(1e15·'9e99')가 표시와 재저장을 계속 부풀린다.
       음수는 손상값으로 보고 버린다(0점 완주 기록은 score:0으로 정상 저장된다) */
    if (sc === sc && sc >= 0) o.score = Math.min(SCORE_CAP, Math.max(0, Math.round(sc)));
    /* 점수 없는 등급은 버린다 — 등급은 S/A/B/C만 인정(손상된 '<i' 같은 값 차단) */
    if (o.score > 0 && own(v, 'grade') && /^[SABC]$/.test(v.grade)) o.grade = v.grade;
    if (o.score !== undefined && ac === ac) o.accuracy = Math.max(0, Math.min(1, ac));
    return o;
  }
  function cleanMisses(v) {
    var o = plainObj(v), out = {};
    Object.keys(o).forEach(function (k) {
      /* 오개념 사전의 자기 키만 — 'constructor'·'hasOwnProperty'·'__proto__'는 D.codes[k]가
         상속 함수라 truthy로 통과하던 것 */
      if (!D.codes || !Object.prototype.hasOwnProperty.call(D.codes, k) || !own(o, k)) return;
      var n = capInt(o[k], MISS_CAP);
      if (n > 0) out[k] = n;
    });
    return out;
  }
  function syncSaveSummary() {
    save.stageLv = save.stageLv || { '1': 0, '2': 0 };
    save.clearedLv = save.clearedLv || { '1': false, '2': false };
    save.bestLv = save.bestLv || { '1': {}, '2': {} };
    save.stage = Math.max(save.stageLv['1'] || 0, save.stageLv['2'] || 0);
    save.cleared = !!(save.clearedLv['1'] || save.clearedLv['2']);
    var b1 = save.bestLv['1'] || {}, b2 = save.bestLv['2'] || {};
    save.best = ((b2.score || 0) > (b1.score || 0)) ? b2 : b1;
  }

  function loadSave() {
    save = freshSave();                       /* 기록을 지운 뒤에는 메모리에 있던 값도 비운다 */
    var raw = null, rawStr = '';
    try { rawStr = window.localStorage.getItem(KEY) || ''; } catch (e0) { rawStr = ''; }
    try { raw = window.ArcadeSave.read(KEY, null); } catch (e1) { raw = null; } /* 저장소가 깨져도 부트는 계속 */
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      save.levelPicked = own(raw, 'levelPicked') && raw.levelPicked === true;   /* 문자열 'yes' 같은 값은 선택으로 치지 않는다 */
      save.level = (save.levelPicked && own(raw, 'level') && raw.level === 2) ? 2 : 1;
      if (own(raw, 'stageLv') && raw.stageLv && typeof raw.stageLv === 'object' && !Array.isArray(raw.stageLv)) {
        /* v2 — 단계별 진행·기록 */
        ['1', '2'].forEach(function (k) {
          save.stageLv[k] = Math.min(STAGE_MAX, capInt(own(raw.stageLv, k) ? raw.stageLv[k] : 0, STAGE_MAX));
          save.clearedLv[k] = !!(own(raw, 'clearedLv') && raw.clearedLv && typeof raw.clearedLv === 'object' && !Array.isArray(raw.clearedLv) && own(raw.clearedLv, k) && raw.clearedLv[k] === true);   /* == true만 인정 — 'yes' 같은 값이 완주로 읽히지 않게 */
          save.bestLv[k] = cleanSlot(own(raw, 'bestLv') && raw.bestLv && typeof raw.bestLv === 'object' && !Array.isArray(raw.bestLv) && own(raw.bestLv, k) ? raw.bestLv[k] : null);
        });
      } else {
        /* v1 이전 — 평면 stage·cleared·best를 골라 둔 단계 자리로 옮긴다 */
        var k0 = (save.levelPicked && save.level === 2) ? '2' : '1';
        save.stageLv[k0] = Math.min(STAGE_MAX, capInt(own(raw, 'stage') ? raw.stage : 0, STAGE_MAX));
        save.clearedLv[k0] = own(raw, 'cleared') && raw.cleared === true;
        save.bestLv[k0] = cleanSlot(own(raw, 'best') ? raw.best : null);
      }
      save.timeattack = cleanSlot(own(raw, 'timeattack') ? raw.timeattack : null);
      save.endless = cleanSlot(own(raw, 'endless') ? raw.endless : null);
      save.misses = cleanMisses(own(raw, 'misses') ? raw.misses : null);
      /* [R9] 단계별 누적 걸린 시간 — 0..6시간 정수만 */
      var elRaw = own(raw, 'elapsedLv') && raw.elapsedLv && typeof raw.elapsedLv === 'object' && !Array.isArray(raw.elapsedLv) ? raw.elapsedLv : null;
      ['1', '2'].forEach(function (k) { save.elapsedLv[k] = elRaw ? capInt(own(elRaw, k) ? elRaw[k] : 0, ELAPSED_CAP) : 0; });
      /* ISO 날짜만 보관 — 숫자·태그가 섞인 손상 문자열은 버린다 */
      save.updatedAt = (own(raw, 'updatedAt') && typeof raw.updatedAt === 'string' && raw.updatedAt.length <= 40 &&
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/.test(raw.updatedAt)) ? raw.updatedAt : '';
    }
    /* 저장값이 비어 있거나 요약이 어긋나 있어도 최상위 stage·cleared·best는 항상 맞춰 둔다(허브 호환) */
    syncSaveSummary();
    level = levelFromSave(save);
    /* [R9] 정제 결과가 저장된 원본과 다르면(상한 넘은 점수·프로토타입 열쇠·낡은 형식·깨진 JSON)
       바로 다시 써 둔다 — 화면만 정리되고 저장·허브 요약에는 손상값이 남던 것.
       정상 저장은 키 순서와 무관하게 같으므로 다시 쓰지 않는다(updatedAt 유지) */
    if (rawStr && (raw === null || typeof raw !== 'object' || stableStr(raw) !== stableStr(save))) writeSave();
  }
  function writeSave() {
    save.version = SAVE_VERSION;
    try {
      syncSaveSummary(); /* 최상위 stage·cleared·best는 항상 두 단계 통합 요약값으로(허브 호환) */
      save.updatedAt = window.ArcadeSave.nowIso();
      window.ArcadeSave.write(KEY, save);
    } catch (e) { /* 저장 실패(용량·프라이빗 모드)가 클리어 전환을 막지 않게 */ }
  }

  /* ------------------------------------------------------------------ util */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  /* 게임 시간으로 흐르는 예약 — 일시정지 중에는 멈추고, 판이 바뀌면 함께 버려진다 */
  function later(sec, fn) {
    if (!S) return;
    S.timers.push({ t: sec, fn: fn });
  }
  function runTimers(dtReal) {
    var arr = S.timers;
    for (var i = arr.length - 1; i >= 0; i--) {
      var tm = arr[i];
      if (!tm) continue;
      tm.t -= dtReal;
      if (tm.t <= 0) {
        var k = arr.indexOf(tm);
        if (k >= 0) arr.splice(k, 1);
        tm.fn();
      }
    }
  }

  /* --------------------------------------------------------------- 화면 전환 */
  function show(name) {
    screen = name;
    /* 이전 화면이 스크롤된 상태였다면 새 화면도 그만큼 내려간 자리에서 열려 제목이 잘렸다 */
    try { window.scrollTo(0, 0); } catch (e0) {}
    var list = document.querySelectorAll('.screen');
    for (var i = 0; i < list.length; i++) list[i].classList.toggle('on', list[i].getAttribute('data-screen') === name);
    document.body.classList.toggle('playing', name === 'play');
    if (el.toast) el.toast.classList.remove('show');
    if (el.combo_pop) el.combo_pop.classList.remove('show');
    if (name !== 'play') setPaused(false);
    if (name === 'play') { layout(); }
    else document.body.classList.remove('fever');
    syncModalInert();
    /* 화면에 맞춰 배경음악 전환 — 제목·인트로는 잔잔하게, 플레이는 경쾌하게 */
    if (SFX.music) SFX.music(name);
  }

  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.toast.classList.remove('show'); }, 2400);
  }
  function comboPop(txt) {
    el.combo_pop.textContent = txt;
    el.combo_pop.classList.remove('show');
    void el.combo_pop.offsetWidth;
    el.combo_pop.classList.add('show');
  }

  /* ---------------------------------------------------------------- 일시정지
     ✕·Esc는 바로 나가지 않고 멈춤 카드를 연다. 교실에서 잘못 눌러 판을 날리지 않게. */
  function canPause() { return screen === 'play' && !!S && S.phase !== 'clear'; }
  /* 모달(도움말·일시정지)이 하나라도 열려 있으면 뒤 화면(.app)에 inert를 걸어
     포인터·Tab·스크린리더 가상 커서가 뒤로 새지 않게 한다(모달은 .app 밖).
     inert를 모르는 브라우저는 bindInput의 focusin 가드가 대신 막는다. */
  function modalOpen() {
    return !!((el.help && el.help.classList.contains('on')) || (el.pause && el.pause.classList.contains('on')));
  }
  function syncModalInert() {
    if (appEl && 'inert' in appEl) appEl.inert = modalOpen();
  }
  function focusGame() {
    try { if (el.cv && screen === 'play') el.cv.focus({ preventScroll: true }); } catch (e) {}
  }
  /* 리포트 '플레이 시간'은 run.startAt→Date.now() 벽시계로 재는데, 일시정지·탭 전환으로
     멈춘 동안까지 들어가 게임 시간(S.t·타임어택 시계)과 어긋났다. 멈춘 구간을
     pauseMs로 따로 모아 끝에서 빼 준다. */
  function pauseClockOn() { if (run && !run.pauseStart) run.pauseStart = Date.now(); }
  function pauseClockOff() {
    if (run && run.pauseStart) {
      run.pauseMs = (run.pauseMs || 0) + Math.max(0, Date.now() - run.pauseStart);
      run.pauseStart = 0;
    }
  }
  /* [R10] 타임어택 경과는 벽시계 — update의 dt가 0.05에서 잘려 저프레임 기기(20fps 미만)에서는
     activeMs가 실제보다 적게 쌓였다(실측 10fps: 실제 45초 → 23초, 13fps: 30초).
     60초 시계(taEnd)와 같은 벽시계 기준(taStart·taPauseMs)으로 잰다. 최대 60초 */
  function taElapsedMs() {
    if (!S || !S.taStart) return 0;
    var nowMs = performance.now();
    var pz = S.taPauseMs || 0;
    if (paused && S.taPauseAt) pz += Math.max(0, nowMs - Math.max(S.taPauseAt, S.taStart));
    return clamp(Math.round(nowMs - S.taStart - pz), 0, 60000);
  }
  function runElapsedMs() {
    if (!run) return 0;
    /* [R10] 타임어택은 벽시계 경과(일시정지·시작 유예 제외)로 — 저사양 기기에서도 실제 걸린 시간 */
    if (run.mode === 'timeattack' && S && S.taStart) return taElapsedMs();
    /* [R9] 이어하기로 돌아온 판의 priorMs(앞서 깬 스테이지 누적)와 이번 판 activeMs를 더한다 */
    var ms = Math.round((run.priorMs || 0) + (run.activeMs || 0) * 1000);
    if (ms > 0) return Math.min(ELAPSED_CAP, ms);
    return Math.min(ELAPSED_CAP, Math.max(0, Date.now() - run.startAt - (run.pauseMs || 0) -
      (run.pauseStart ? Math.max(0, Date.now() - run.pauseStart) : 0)));
  }
  /* 판 전체 최고 콤보 — 스테이지마다 S.maxCombo가 0에서 다시 시작하므로, 클리어 화면·
     사이드 '이번 판 기록'도 리포트 인증 카드(run.maxCombo)와 같은 판 기준 최고를 보여 준다.
     (R8 실플레이: ①~④ 3연속 뒤 ⑤에서 매 미션 한 번씩 틀리면 클리어 1 vs 리포트 3) */
  function runMaxCombo() {
    return Math.max(S ? (S.maxCombo || 0) : 0, (run && run.maxCombo) || 0);
  }
  function pauseMeta() {
    if (!el.pause_meta) return;
    if (!S) { el.pause_meta.textContent = ''; return; }
    var bits = [];
    if (mode === 'campaign') {
      var st0 = curStage(), g0 = st0.goal || {};
      bits.push(levelInfo().name + ' · ' + st0.badge + ' ' + st0.name);
      bits.push('목표 방 ' + Math.min(builtRooms(), g0.rooms || 0) + '/' + (g0.rooms || 0) + (g0.towers ? ' · 탑 ' + Math.min(builtTowers(), g0.towers) + '/' + g0.towers : ''));
    } else {
      bits.push(mode === 'timeattack' ? '⏱ 60초 타임어택' : '∞ 무한 확장');
      bits.push('방 ' + builtRooms() + '채');
    }
    bits.push('점수 ' + S.score);
    el.pause_meta.textContent = bits.join(' · ');
  }
  function syncPauseSound() {
    if (!el.btn_pause_sound) return;
    var on = SFX.enabled();
    el.btn_pause_sound.textContent = on ? '🔊 켜짐' : '🔇 꺼짐';
    el.btn_pause_sound.classList.toggle('ghost', !on);
  }
  function setPaused(v) {
    var was = paused;
    paused = !!v;
    if (paused !== was) pausedDirty = true;   /* 멈춤·재개 순간 한 프레임은 다시 그린다 */
    /* 타임어택은 벽시계로 재므로 멈춘 동안의 시간만큼 마감 시각을 미룬다 */
    if (S && mode === 'timeattack' && S.taEnd) {
      if (paused && !was) S.taPauseAt = performance.now();
      else if (!paused && was && S.taPauseAt) {
        var taNow = performance.now();
        S.taEnd += taNow - S.taPauseAt;
        /* [R10] '걸린 시간'은 벽시계 경과 − 멈춘 시간. 시작 유예(taStart 전)에 걸쳐 멈춘 몫은 빼지 않는다 */
        S.taPauseMs = (S.taPauseMs || 0) + Math.max(0, taNow - Math.max(S.taPauseAt, S.taStart || 0));
        S.taPauseAt = 0;
      }
    }
    if (paused && !was) pauseClockOn();
    else if (!paused && was) pauseClockOff();
    if (el.pause) el.pause.classList.toggle('on', paused);
    syncModalInert();
    if (SFX.pauseMusic) SFX.pauseMusic(paused);
    if (!paused) { if (was) focusGame(); return; }
    if (S) { S.joy.on = false; S.joy.dx = 0; S.joy.dy = 0; S.keys = {}; }
    pauseMeta();
    syncPauseSound();
    /* 멈춤 버튼 이름은 모드에 맞게 — 타임어택·무한은 '스테이지'가 없다 */
    if (el.btn_pause_restart) el.btn_pause_restart.textContent = mode === 'campaign' ? '이 스테이지 처음부터' : '처음부터 다시';
    /* 키보드 사용자가 Enter로 바로 계속하기 — 포커스를 멈춤 카드로 옮긴다 */
    if (el.btn_pause_resume) { try { el.btn_pause_resume.focus(); } catch (eF) {} }
    SFX.play('click');
  }
  function restartStage() {
    if (!S) return;
    var keep = run && run.snap;
    var idx = S.stageIdx;
    setPaused(false);
    SFX.play('click');
    if (mode === 'campaign') {
      /* 버린 판의 응답은 집계에서 빼고, 그 판을 시작했을 때로 되돌린다 */
      if (keep) {
        run.attempts = keep.attempts; run.correct = keep.correct;
        run.firstTry = keep.firstTry; run.total = keep.total;
        run.activeMs = keep.activeMs; run.maxCombo = keep.maxCombo || 0;
        run.misses = JSON.parse(JSON.stringify(keep.misses));
        run.missMark = JSON.parse(JSON.stringify(keep.missMark || {}));
      }
      startStage(idx);
    } else {
      /* 타임어택·무한 '처음부터 다시' — 버린 판에서 틀린 오개념은 기록실에 남긴다 */
      flushMisses();
      newRun(mode, 0);
    }
    toast(mode === 'campaign' ? '이 스테이지를 처음부터 시작해요' : '처음부터 다시 시작해요');
  }

  /* ---------------------------------------------------------------- 레이아웃 */
  function layout() {
    var oldCx = view.cx, oldCy = view.cy, oldRx = view.rx, oldRy = view.ry, oldU = view.u;
    var vw = window.innerWidth, vh = window.innerHeight;
    /* 모바일 풀블리드: 600px 이하 세로 화면에서는 캔버스가 좌우 여백·흰 액자
       없이 화면 폭을 그대로 꽉 채우고, 높이는 cabinet의 남은 세로 공간을 모두
       쓴다. 종전 9:16 고정은 360×640에서 폭 297px(82.5%)로 줄고 390×844에서도
       좌우 6px+흰 테두리 7px이 남았다. HUD·프롬프트·하단 안내만 좌우 6px씩
       안쪽으로 들여 가장자리 버튼이 화면 끝에 붙지 않게 한다.
       768 태블릿·PC 와이드 레이아웃은 그대로다(park.css 풀블리드 규칙과 같은 기준). */
    var fullBleed = vw <= 600 && vh >= vw;
    var maxW = Math.max(280, document.documentElement.clientWidth - 12);
    var cw = Math.min(el.cabinet.clientWidth || 360, maxW);
    /* 캔버스 높이 상한은 실제로 남은 가용 높이 — 음수·0이 되지 않게만 막는다 */
    var ch = Math.max(fullBleed ? 240 : 140, (el.cabinet.clientHeight || 520) - 8);
    /* 가로로 눕힌 작은 화면(740×420·844×390 등)은 0.5625 세로 틀에 가두지 않고
       캔버스를 넓게 쓴다 — 1280×720 같은 짧은 가로 PC와 같은 wide 배치.
       R7: 폭 하한 640→480 — 568×320(아이폰 SE 1세대 가로)에서 9:16 세로 틀이
       95×169로 쪼그라들고 미션 카드가 79px 폭으로 무너지던 것을 와이드로 */
    var wideLand = !fullBleed && vw >= 480 && vw > vh * 1.3;
    var asp, w, h;
    if (fullBleed) {
      /* CSS(park.css @media ≤600px 세로)에서 cabinet 패딩·화면 좌우 패딩이 0이므로
         cabinet의 client 크기가 곧 화면에 꽉 찬 캔버스 크기다 */
      w = Math.floor(el.cabinet.clientWidth || vw);
      h = Math.floor(el.cabinet.clientHeight || 520);
      asp = w / h;
    } else {
      if (vw >= 1024) {
        asp = clamp(cw / ch, 1.30, 1.70);
      } else if (wideLand) {
        /* 휴대폰 가로 — 9:16 세로 띠가 140px로 쪼그라들지 않게 와이드로 */
        asp = clamp(cw / ch, 1.30, 1.90);
      } else if (vw >= 768) {
        asp = cw / ch > 1.15 ? 1.45 : 0.80;
      } else {
        asp = 0.5625;
      }
      w = cw; h = w / asp;
      if (h > ch) { h = ch; w = h * asp; }
      w = Math.round(w); h = Math.round(h);
      if (w > vw - 8) w = vw - 8;
      if (h > ch) h = Math.floor(ch);
    }
    el.wrap.style.width = w + 'px';
    el.wrap.style.height = h + 'px';
    el.wrap.style.maxWidth = '100%';
    /* 풀블리드일 때만 HUD·프롬프트·하단 안내를 캔버스 폭에서 좌우 6px씩 들인다.
       그 밖의 화면(태블릿·PC·가로 휴대폰)에서는 종전처럼 100% 폭을 쓴다. */
    var chromeW = fullBleed ? Math.max(0, w - 12) : '';
    var hudBox = document.querySelector('.screen[data-screen="play"] .hud');
    var headBox = document.querySelector('.screen[data-screen="play"] .play-head');
    var ctrlBox = el.cabinet ? document.getElementById('controls') : null;
    if (hudBox) hudBox.style.width = chromeW === '' ? '' : chromeW + 'px';
    if (headBox) headBox.style.width = chromeW === '' ? '' : chromeW + 'px';
    if (ctrlBox) ctrlBox.style.width = chromeW === '' ? '' : chromeW + 'px';

    var dpr = Math.min(2, window.devicePixelRatio || 1);
    el.cv.width = Math.round(w * dpr);
    el.cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    view.w = w; view.h = h; view.dpr = dpr;
    view.full = fullBleed;
    view.tall = asp < 0.9;
    view.cx = w / 2;
    view.cy = view.tall ? h * 0.435 : h * 0.525;
    view.rx = w * 0.455;
    view.ry = h * (view.tall ? 0.40 : 0.435);
    view.u = Math.min(view.rx, view.ry);
    view.sq = 0.58;

    /* R8: 리사이즈 전에 어느 터의 활성 반경(0.30u) 밖이었는지 기억해 둔다 —
       화면 비율이 바뀌며 플레이어가 터 안으로 밀려들어 가만히 있어도 미션이 열리던 것 방지 */
    var nearBefore = null;
    var viewChanged = S && (oldRx !== view.rx || oldRy !== view.ry);
    if (viewChanged) nearBefore = S.plots.map(function (p) { return Math.hypot(p.x - S.player.x, p.y - S.player.y) < oldU * 0.30; });
    if (viewChanged) scaleWorld(oldCx, oldCy, oldRx, oldRy);
    if (S) placePlots();
    if (viewChanged) rearmAfterResize(nearBefore);
    if (tctx && el.cv_title) sizeTitle();
    if (screen === 'play') pausedDirty = true;   /* 멈춘 화면이라도 크기가 바뀌면 한 번은 다시 그린다 */
  }

  /* 회전·창 크기 변경으로 rx/ry 비율이 달라지면 방을 짓고 한 걸음 물러난 자리(0.36u)가
     새 비율에서는 활성 반경(0.30u) 안으로 들어온다(R8: 390×844에서 방을 짓고 320×568로
     줄이면 r0 거리 0.36u→0.27u). 그대로 두면 서 있기만 해도 업그레이드 미션이 저절로
     열렸다. 리사이즈 전에 반경 밖이던 터는 다시 비활성(armed=false)으로 돌려, 한 발
     물러났다 돌아와야 열리게 한다. 리사이즈 전에 이미 안에 있던 터(게이지 채우는 중·
     미션 중)는 그대로 둔다. */
  function rearmAfterResize(nearBefore) {
    if (!S || !nearBefore) return;
    S.plots.forEach(function (p, i) {
      if (nearBefore[i]) return;
      if (Math.hypot(p.x - S.player.x, p.y - S.player.y) < view.u * 0.30) p.armed = false;
    });
  }

  function scaleWorld(ocx, ocy, orx, ory) {
    var sx = view.rx / orx, sy = view.ry / ory;
    function sc(o) {
      if (!o) return;
      o.x = view.cx + (o.x - ocx) * sx;
      o.y = view.cy + (o.y - ocy) * sy;
    }
    sc(S.player);
    S.nodes.forEach(sc); S.slimes.forEach(sc); S.parts.forEach(sc);
      S.texts.forEach(sc); S.beams.forEach(function (b) { sc(b.a); sc(b.b); });
    if (S.boss) sc(S.boss);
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

  /* 난이도 — 예전 세이브(level 키 없음)는 1단계로 열리고 기존 진행(stage)은 그대로 쓴다.
     사용자가 타이틀에서 2단계를 직접 고른 기록(levelPicked)이 있을 때만 2단계로 기억한다. */
  function levelFromSave(sv) { return (sv && sv.levelPicked && sv.level === 2) ? 2 : 1; }
  function levelInfo() { return D.levelInfo(level); }
  function stageList() { return D.stagesFor(level); }
  /* 지금 고른 단계의 진행·기록 — 1단계와 2단계는 따로 쌓인다 */
  function lvKey() { return level === 2 ? '2' : '1'; }
  function progStage() { return Math.max(0, Math.min(STAGE_MAX, save.stageLv[lvKey()] || 0)); }
  function progCleared() { return !!save.clearedLv[lvKey()]; }
  function curBest() { return save.bestLv[lvKey()] || {}; }
  var navAt = 0;             /* 화면 전환 직후 Enter 연타로 다음 화면까지 건너뛰지 않게 */
  function navGo(ms) {
    var t = performance.now();
    if (t - navAt < (ms || 420)) return false;
    navAt = t; return true;
  }

  /* ------------------------------------------------------------------ 스테이지 */
  function curStage() { var arr = stageList(); return arr[S ? S.stageIdx : 0] || arr[0]; }
  function stageCount() { return stageList().length; }
  function questPool() {
    if (S.mode === 'campaign') return curStage().quests;
    var all = [];
    stageList().forEach(function (st) { all = all.concat(st.quests); });
    return all;
  }

  function shuffledIdx(n) {
    var a = [];
    for (var i = 0; i < n; i++) a.push(i);
    for (var k = n - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)); var t = a[k]; a[k] = a[j]; a[j] = t; }
    return a;
  }
  /* 출제: 풀 전체를 섞은 가방에서 중복 없이 뽑아 50문항이 골고루 나오게 하고,
     틀린 오개념은 몇 문항 뒤 변형 문항으로 다시 묻는다(재출제 큐). */
  function pickQuest(preferDeg) {
    var pool = questPool();
    S.questCount = (S.questCount || 0) + 1;
    if (S.retryQueue && S.retryQueue.length && S.retryQueue[0].at <= S.questCount) {
      var rq = S.retryQueue.shift();
      var cands = pool.filter(function (q) { return q.code === rq.code && q.q !== rq.q; });
      if (cands.length) { var picked = pick(cands); S.lastCode = picked.code; return picked; }
    }
    if (!S.questBag || !S.questBag.length || S.questBagPool !== pool.length) {
      S.questBag = shuffledIdx(pool.length);
      S.questBagPool = pool.length;
    }
    var q = null;
    if (preferDeg) {
      for (var i = 0; i < S.questBag.length; i++) {
        var cand = pool[S.questBag[i]];
        if (/중심각/.test(cand.q) && /\d+\s*°/.test(cand.q) && cand.code !== S.lastCode) {
          q = cand; S.questBag.splice(i, 1); break;
        }
      }
    }
    if (!q) {
      /* 직전과 같은 오개념이 연속되지 않게 가방 안에서 자리를 바꾼다 */
      if (S.questBag.length > 1 && pool[S.questBag[0]].code === S.lastCode) {
        for (var k2 = 1; k2 < S.questBag.length; k2++) {
          if (pool[S.questBag[k2]].code !== S.lastCode) {
            var tmp = S.questBag[0]; S.questBag[0] = S.questBag[k2]; S.questBag[k2] = tmp; break;
          }
        }
      }
      q = pool[S.questBag.shift()];
    }
    S.lastCode = q.code;
    return q;
  }
  function queueRetry(quest) {
    if (!S || !quest || !quest.code) return;
    S.retryQueue = S.retryQueue || [];
    if (S.retryQueue.some(function (r) { return r.code === quest.code; })) return;
    S.retryQueue.push({ code: quest.code, q: quest.q, at: (S.questCount || 0) + 3 });
  }
  /* 감시탑의 중심각 — 문제에 나온 중심각을 그대로 쓴다(문제와 탑이 같은 각도) */
  function degreeFromQuest(q) {
    if (!/중심각/.test(q.q)) return 90;
    var m = /중심각[^0-9]{0,8}(\d+)\s*°/.exec(q.q) || /(\d+)\s*°/.exec(q.q);
    if (m) {
      var v = parseInt(m[1], 10);
      /* 36°처럼 40° 미만의 문제 각도도 그대로 쓴다 — 전에는 36° 문항에서 탑이 90°로 열려
         문제·그림(36°)과 탐조등 각도가 어긋났다 */
      if (v >= 20 && v <= 340) return v;
    }
    return 90;
  }

  /* ------------------------------------------------------------------- 시작 */
  function newRun(m, stageIdx, carry) {
    mode = m;
    pendingNext = false; pendingCarry = 0;
    /* [R9] 이어하기 걸린 시간 누적 — ①을 깬 뒤 타이틀·새로고침을 거쳐 이어 가면 이미 깬
       구간들의 누적(elapsedLv)을 물려받는다. ①부터 새 판·전 구간 완주 뒤는 0에서 새로 센다 */
    var priorMs = 0, si0 = Math.max(0, stageIdx || 0);
    if (m === 'campaign') {
      var lk0 = lvKey();
      if (si0 > 0 && !progCleared()) priorMs = capInt(save.elapsedLv && save.elapsedLv[lk0], ELAPSED_CAP);
      else save.elapsedLv[lk0] = 0;
    }
    run = {
      mode: m, startAt: Date.now(), elapsedMs: 0, activeMs: 0, pauseMs: 0, pauseStart: 0, priorMs: priorMs,
      stages: [], misses: {}, missMark: {}, hints: 0, attempts: 0, correct: 0, firstTry: 0, total: 0,
      maxCombo: 0, cleared: false, carry: Math.max(0, carry || 0), snap: null
    };
    startStage(stageIdx || 0);
  }

  function startStage(idx) {
    var st = stageList()[idx] || stageList()[0];
    var cfgHp = mode === 'endless' ? 3 : (mode === 'timeattack' ? 3 : 6);
    var ta0 = mode === 'timeattack' ? performance.now() + Math.round(TA_GRACE * 1000) : 0;
    S = {
      mode: mode,
      stageIdx: mode === 'campaign' ? idx : 0,
      phase: 'run',
      t: 0, timeScale: 1,
      timeLeft: mode === 'timeattack' ? 60 : 0, lastSec: 99,
      /* [R10] taStart — 60초 시계가 시작되는 벽시계 시각(유예 뒤). 리포트 '걸린 시간'을
         프레임 dt 합이 아니라 이 벽시계로 잰다(taPauseMs에 멈춘 구간을 모은다) */
      taEnd: ta0 + 60000, taStart: ta0, taPauseAt: 0, taPauseMs: 0,
      hp: cfgHp, maxHp: cfgHp,
      score: (mode === 'campaign' && run && run.carry) ? run.carry : 0, combo: 0, maxCombo: 0, feverT: 0,
      res: { star: 0, wood: 0, gem: 0 },
      plots: D.plots.map(function (p, pi0) {
        return { id: p.id, kind: p.kind, poly: p.poly, name: p.name, angle: p.angle,
          x: 0, y: 0, built: false, level: 0, gauge: 0, pop: 0, cd: 0, flash: 0, towerDeg: 0, armed: true,
          towerAim: null, beamPhase: pi0 * 1.7 };
      }),
      platform: { sides: 4, morph: 0, rot: 0 },
      player: { x: 0, y: 0, vx: 0, vy: 0, face: 1, walkT: 0, swing: 0, target: null },
      joy: { on: false, ox: 0, oy: 0, dx: 0, dy: 0, id: null, moved: 0 },
      keys: {},
      nodes: [], slimes: [], parts: [], texts: [], beams: [], rings: [],
      mission: null,
      timers: [],
      boss: null,
      spawnT: 1.8, prodT: 0, nodeT: 0, surge: 0,
      questIdx: 0, lastCode: '', questBag: null, questBagPool: 0, questCount: 0, retryQueue: [], repairs: 0, hintUsed: 0, collapsing: false,
      stageStats: { attempts: 0, correct: 0, firstTry: 0, total: 0 },
      flash: 0, flashColor: '#ffd166',
      hpFx: 0
    };
    if (mode === 'campaign') S.platform.sides = 4 + 0;
    /* 앞 판의 피버 테두리·긴장 레이어가 새 판까지 남지 않게 (판 도중 나가기·다시 시작 포함) */
    document.body.classList.remove('fever');
    if (SFX.tension) SFX.tension(false);
    el.boss_tag.classList.remove('on');
    el.timerbar.classList.remove('on');
    el.mission.classList.remove('on');
    el.m_fb.className = 'm-fb'; el.m_fb.innerHTML = '';
    var sf = document.getElementById('side-formula'); if (sf) sf.removeAttribute('open');
    // 재료 지급: 시작 시 살짝
    navAt = performance.now();
    if (mode === 'campaign') {
      S.res.star = idx === 0 ? 1 : 2;
      S.res.wood = 1;
    } else {
      S.res.star = 5; S.res.wood = 3; S.res.gem = 2;
    }
    if (run) {
      run.snap = {
        attempts: run.attempts, correct: run.correct, firstTry: run.firstTry, total: run.total,
        activeMs: run.activeMs, maxCombo: run.maxCombo || 0,
        misses: JSON.parse(JSON.stringify(run.misses)),
        missMark: JSON.parse(JSON.stringify(run.missMark || {}))
      };
    }
    placePlots();
    S.player.x = view.cx; S.player.y = view.cy + view.u * 0.18;
    for (var ni = 0; ni < 3; ni++) spawnNode(true);
    /* HUD를 먼저 채운 뒤 layout — HUD가 한 줄인지 두 줄인지 정해진 뒤에야 남은 높이로
       캔버스를 맞춘다(4·5단계에서 목표 알약이 길어지면 캔버스가 하단 안내를 덮던 것) */
    syncHud(); syncSide();
    setPrompt();
    layout();
    show('play');
    SFX.play('start');
    /* 타임어택 규칙 안내 — 시작 유예(1.55초) 동안 읽는다. 다시 시작할 때는 restartStage의 안내가 덮어쓴다 */
    if (mode === 'timeattack') toast('⏱ 60초 타임어택 — 슬라임이 닿으면 −3초');
  }

  function placePlots() {
    if (!S) return;
    var P = view.tall ? PLOT_POS.tall : PLOT_POS.wide;
    S.plots.forEach(function (p) {
      var v = P[p.id] || [0, 0];
      p.x = view.cx + v[0] * view.rx;
      p.y = view.cy + v[1] * view.ry;
    });
  }

  /* --------------------------------------------------------------- 미션 열기 */
  function plotCost(plot) {
    if (mode !== 'campaign') {
      var n = builtRooms();
      var c = D.cost[Math.min(D.cost.length - 1, n)];
      return { star: Math.max(2, c.star), wood: c.wood, gem: c.gem };
    }
    var idxN = builtRooms();
    return D.cost[Math.min(D.cost.length - 1, idxN)];
  }
  function builtRooms() { return S.plots.filter(function (p) { return p.kind === 'room' && p.built; }).length; }
  function builtTowers() { return S.plots.filter(function (p) { return p.kind === 'tower' && p.built; }).length; }
  function canPay(c) { return S.res.star >= (c.star || 0) && S.res.wood >= (c.wood || 0) && S.res.gem >= (c.gem || 0); }
  function pay(c) { S.res.star -= (c.star || 0); S.res.wood -= (c.wood || 0); S.res.gem -= (c.gem || 0); bumpPill('pill-star'); syncHud(); }

  function towersOpen() {
    return mode !== 'campaign' || S.stageIdx >= 3;
  }

  function openMission(plotIdx, kind) {
    var quest = pickQuest(kind === 'tower');
    var order = [0, 1, 2, 3];
    for (var i = 3; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = order[i]; order[i] = order[j]; order[j] = t; }
    S.mission = { plot: plotIdx, kind: kind, quest: quest, order: order, resolved: false, locked: false, wrongCount: 0, t: 0, counted: false, answeredAt: 0 };
    S.phase = 'mission';
    renderMission();
    SFX.play('click');
    syncSide();
    setPrompt();
  }


  /* 도형 직접 조작 — 미션 카드 안에서 변 수/중심각을 바꿔 보며 세어 보는 조작판.
     계산 결과(대각선 수·각도 값 등 정답)는 표시하지 않는다. 제출 판정과 무관한 탐색 도구. */
  function renderFigure(m) {
    var old = document.getElementById('m-fig');
    if (old) old.remove();
    var box = document.createElement('div');
    box.id = 'm-fig';
    box.style.cssText = 'display:flex;align-items:center;gap:8px;justify-content:center;margin:6px 0;';
    var isSector = m.kind === 'tower' || /부채꼴|중심각|호의/.test(m.quest.q);
    /* 시작 도형은 문제에 나온 다각형·중심각에서 — 문제는 십각형인데 조작판은 5각형,
       중심각 60°인데 그림은 90°로 시작하던 어긋남을 없앤다. 정답 값은 표시하지 않는다. */
    var state = { n: 5, deg: 90, diag: false };
    var qtxt = m.quest.q || '';
    var nm = /([일이삼사오육칠팔구십]{1,2})각형/.exec(qtxt);
    if (nm) {
      var nd = { '일': 1, '이': 2, '삼': 3, '사': 4, '오': 5, '육': 6, '칠': 7, '팔': 8, '구': 9 };
      var nv = nm[1].charAt(0) === '십' ? 10 + (nd[nm[1].charAt(1)] || 0) : (nd[nm[1].charAt(0)] || 0);
      if (nv >= 3) state.n = Math.min(12, nv);
    }
    if (isSector) {
      /* 시작 중심각은 감시탑이 실제로 열 각도(degreeFromQuest)와 같게 — 문제에 다른 각도
         (예: '육각형의 한 내각 120°')가 있어도 '중심각'을 묻지 않으면 그림만 120°로 어긋났고,
         미션 안내 '그 각도로 열립니다'와 탐조등 각도가 서로 달랐다 */
      state.deg = degreeFromQuest(m.quest);
    }
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '96'); svg.setAttribute('height', '96');
    svg.setAttribute('viewBox', '0 0 96 96');
    svg.style.cssText = 'background:rgba(255,255,255,.55);border-radius:10px;flex:none;';
    function draw() {
      var h = '';
      if (isSector) {
        var a0 = -90, a1 = a0 + state.deg;
        var x1 = 48 + 38 * Math.cos(a0 * Math.PI / 180), y1 = 48 + 38 * Math.sin(a0 * Math.PI / 180);
        var x2 = 48 + 38 * Math.cos(a1 * Math.PI / 180), y2 = 48 + 38 * Math.sin(a1 * Math.PI / 180);
        h = '<circle cx="48" cy="48" r="38" fill="none" stroke="#b9c6d8" stroke-width="1.5"/>' +
          '<path d="M48 48 L' + x1 + ' ' + y1 + ' A38 38 0 0 ' + (state.deg > 180 ? 1 : 0) + ' ' + x2 + ' ' + y2 + ' Z" fill="rgba(255,197,61,.45)" stroke="#c48d00" stroke-width="2"/>' +
          '<circle cx="48" cy="48" r="2.5" fill="#c48d00"/>';
      } else {
        var pts = [];
        for (var i = 0; i < state.n; i++) {
          var a = -Math.PI / 2 + i * 2 * Math.PI / state.n;
          pts.push([48 + 38 * Math.cos(a), 48 + 38 * Math.sin(a)]);
        }
        if (state.diag) {
          for (var i2 = 0; i2 < state.n; i2++) for (var j = i2 + 2; j < state.n; j++) {
            if (i2 === 0 && j === state.n - 1) continue;
            h += '<line x1="' + pts[i2][0] + '" y1="' + pts[i2][1] + '" x2="' + pts[j][0] + '" y2="' + pts[j][1] + '" stroke="#57c9f5" stroke-width="1.2"/>';
          }
        }
        h += '<polygon points="' + pts.map(function (pt) { return pt[0] + ',' + pt[1]; }).join(' ') + '" fill="rgba(143,224,176,.35)" stroke="#2f9e63" stroke-width="2"/>';
        pts.forEach(function (pt) { h += '<circle cx="' + pt[0] + '" cy="' + pt[1] + '" r="2.5" fill="#2f9e63"/>'; });
      }
      svg.innerHTML = h;
      label.textContent = isSector ? ('중심각 ' + state.deg + '°') : (state.n + '각형');
    }
    var label = document.createElement('span');
    label.style.cssText = 'font-size:12px;font-weight:700;min-width:64px;text-align:center;';
    function mkBtn(txt, fn, aria) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = txt;
      if (aria) b.setAttribute('aria-label', aria);
      b.style.cssText = 'min-width:44px;min-height:44px;border-radius:10px;border:1px solid #c9d4e4;background:#fff;font-size:15px;font-weight:800;cursor:pointer;';
      b.addEventListener('click', function (e) { e.stopPropagation(); fn(); draw(); });
      b.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      return b;
    }
    var minus = mkBtn('−', function () { if (isSector) state.deg = Math.max(30, state.deg - 15); else state.n = Math.max(3, state.n - 1); }, isSector ? '중심각 15도 줄이기' : '변 하나 줄이기');
    var plus = mkBtn('+', function () { if (isSector) state.deg = Math.min(330, state.deg + 15); else state.n = Math.min(12, state.n + 1); }, isSector ? '중심각 15도 늘리기' : '변 하나 늘리기');
    box.appendChild(minus); box.appendChild(svg); box.appendChild(plus);
    var side = document.createElement('div');
    side.style.cssText = 'display:flex;flex-direction:column;gap:4px;align-items:center;';
    side.appendChild(label);
    if (!isSector) {
      var db = mkBtn('대각선', function () { state.diag = !state.diag; db.setAttribute('aria-pressed', state.diag ? 'true' : 'false'); }, '대각선 보이기');
      db.setAttribute('aria-pressed', 'false');
      db.style.fontSize = '12px';
      side.appendChild(db);
    }
    box.appendChild(side);
    el.m_q.parentNode.insertBefore(box, el.m_opts);
    draw();
  }

  function renderMission() {
    var m = S.mission; if (!m) return;
    var plot = m.plot >= 0 ? S.plots[m.plot] : null;
    var tag = '건설';
    if (m.kind === 'upgrade') tag = (plot ? plot.name : '방') + ' 업그레이드';
    else if (m.kind === 'tower') tag = '부채꼴 감시탑';
    else if (m.kind === 'boss') tag = '슬라임 킹 최종전';
    else tag = (plot ? plot.name : '방') + ' 건설';
    el.m_tag.textContent = tag;
    el.m_code.textContent = '';
    el.m_q.textContent = m.quest.q;
    renderFigure(m);
    el.m_opts.innerHTML = '';
    el.m_opts.style.pointerEvents = '';
    m.order.forEach(function (orig, di) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'm-opt';
      b.style.minHeight = '44px';
      b.innerHTML = '<i>' + (di + 1) + '</i><span>' + esc(m.quest.o[orig]) + '</span>';
      /* 터지는 즉시 반응 — pointerdown에서 먼저 처리하고 click은 예비로 */
      b.addEventListener('pointerdown', function (e) {
        e.stopPropagation();
        if (paused) return;
        e.preventDefault();
        answer(di);
      });
      b.addEventListener('click', function (e) { e.stopPropagation(); answer(di); });
      el.m_opts.appendChild(b);
    });
    el.m_fb.className = 'm-fb';
    el.m_fb.innerHTML = '';
    el.mission.classList.add('on');
  }

  function showFb(good, quest) {
    var code = quest && quest.code ? D.codes[quest.code] : null;
    el.m_fb.className = 'm-fb on' + (good ? ' good' : '');
    if (good) {
      el.m_fb.innerHTML = '<b>정답!</b> ' + esc(shortGood(quest));
    } else {
      el.m_fb.innerHTML = '<b>다시 볼 것</b> ' + esc(code ? code.note : '한 번 더 확인해 보세요.');
    }
  }

  function shortGood(quest) {
    var c = quest.code && D.codes[quest.code];
    return (c && c.good) ? c.good : '정확합니다 — 다음 방으로 넘어가요.';
  }

  function lockOptions() {
    if (!el.m_opts) return;
    /* 보기 버튼을 disabled로 두면 그 위의 탭이 먹혀 버려 카드 탭으로 안 넘어간다 —
       보기 영역을 탭 통과시켜 '카드 탭 = 다음'으로 바로 넘어가게 */
    el.m_opts.style.pointerEvents = 'none';
    for (var i = 0; i < el.m_opts.children.length; i++) el.m_opts.children[i].disabled = true;
  }

  function answer(di) {
    var m = S && S.mission;
    if (!m || m.locked || m.resolved || paused || S.collapsing) return;
    /* 이미 오답으로 비활성화된 보기(키보드 1~4 포함)는 다시 채점하지 않는다 */
    var btn = el.m_opts && el.m_opts.children[di];
    if (!btn || btn.disabled) return;
    var orig = m.order[di];
    var correct = orig === m.quest.a;
    m.answeredAt = Date.now();
    /* 닫기(✕)로 건너뛴 미션은 문제 수에 넣지 않는다 — '첫 시도 정답 x/y'의 분모가 부풀지 않게 */
    if (!m.counted) { m.counted = true; S.stageStats.total++; run.total++; }
    S.stageStats.attempts++; run.attempts++;
    if (correct) {
      m.resolved = true; m.locked = true;
      if (btn) btn.classList.add('good');
      lockOptions();
      S.stageStats.correct++; run.correct++;
      if (m.wrongCount === 0) { S.stageStats.firstTry++; run.firstTry++; }
      S.combo++;
      S.maxCombo = Math.max(S.maxCombo, S.combo);
      /* 판 전체(캠페인은 5스테이지 합산) 최고 콤보 — 리포트 인증 카드가 마지막 스테이지
         콤보만 보여 주던 것을 고친다 */
      if (run && S.combo > (run.maxCombo || 0)) run.maxCombo = S.combo;
      if (S.combo > 0 && S.combo % 3 === 0) triggerFever();
      var mult = (1 + Math.min(S.combo, 6) * 0.2) * (S.feverT > 0 ? 2 : 1);
      addScore(Math.round((m.wrongCount > 0 ? 50 : 100) * mult), null);
      SFX.play('correct', { combo: S.combo });
      if (S.combo > 0 && S.combo % 5 === 0) SFX.play('milestone', { combo: S.combo });
      showFb(true, m.quest);
      syncHud(); syncSide();
      m.result = true;
      later(1.8, function () { if (S && S.mission === m) closeMission(true); });
    } else {
      m.wrongCount++;
      run.misses[m.quest.code] = (run.misses[m.quest.code] || 0) + 1;
      queueRetry(m.quest);
      S.combo = 0;
      if (btn) { btn.classList.add('bad'); btn.disabled = true; }
      SFX.play('wrong');
      S.flash = 0.25; S.flashColor = '#ff8fa3'; view.shake = 7;
      if (m.wrongCount < 2) {
        /* 1차 오답: 정답을 공개하지 않고 오개념 힌트만 주고 다시 고르게 한다 */
        var code1 = D.codes[m.quest.code];
        el.m_fb.className = 'm-fb on';
        el.m_fb.innerHTML = '<b>힌트</b> ' + esc(code1 ? code1.note : '한 번 더 생각해 보세요.') + ' <b>다시 골라 보세요.</b>';
        m.locked = false;
        syncHud(); syncSide();
        return;
      }
      /* 2차 오답: 정답·해설 공개 후 실패 처리 */
      m.locked = true;
      m.order.forEach(function (o, k) { if (o === m.quest.a && el.m_opts.children[k]) el.m_opts.children[k].classList.add('good'); });
      lockOptions();
      showFb(false, m.quest);
      syncHud(); syncSide();
      m.result = false;
      later(3.4, function () { if (S && S.mission === m) closeMission(false); });
    }
  }

  function closeMission(ok) {
    var m = S && S.mission;
    if (!m) return;
    var plot = m.plot, kind = m.kind;
    el.mission.classList.remove('on');
    S.mission = null;
    S.phase = 'run';
    if (ok === true) {
      if (kind === 'boss') bossHit();
      else if (kind === 'tower') buildTower(plot, degreeFromQuest(m.quest));
      else if (kind === 'upgrade') upgradeRoom(plot);
      else buildRoom(plot);
    } else if (ok === false) {
      if (plot >= 0) { S.plots[plot].gauge = 0; S.plots[plot].flash = 0.6; S.plots[plot].armed = false; }
      // 함정: 슬라임이 몰려온다 (1단계는 한 마리만, 더 짧게)
      S.surge = level === 1 ? 3.0 : 4.5;
      for (var i = 0; i < (level === 1 ? 1 : 2); i++) spawnSlime(true);
      toast('슬라임이 몰려옵니다 — 잠깐 피하세요!');
      // 보스전은 터가 없어 다시 열리지 않는다 — 틀려도 다시 도전할 수 있게 예약
      if (kind === 'boss') bossRetry(1600);
    }
    setPrompt();
    syncSide();
    if (paused) pauseMeta();
  }

  /* ------------------------------------------------------------------ 건설 */
  /* 건설·업그레이드 뒤 한 걸음 물러서기 — 방이 가려지지 않게 하되, 옆 터의
     게이지 반경(0.30u)·안내 반경(0.32u) 안으로 옮겨지지 않게 한다.
     (예전엔 늘 아래로 밀어서, 넓은 화면에서 윗쪽 방을 지으면 감시탑 터 안에
      서게 되어 가만히 있어도 감시탑 문제가 저절로 열렸다) */
  function stepBack(plot) {
    if (!S || !plot) return;
    var p = S.player;
    var backD = view.u * 0.36;
    var safeD = view.u * 0.33;
    var padX = view.u * 0.16, padTop = view.u * 0.36, padBot = view.u * 0.12;
    var ox = plot.x - view.cx, oy = plot.y - view.cy;
    var outA = Math.atan2(oy, ox);          /* 쉘터 바깥쪽 방향 */
    var cands = [outA];
    for (var a = 0; a < 72; a++) cands.push(-Math.PI / 2 + a * Math.PI / 36);   /* 5° 간격 */
    var best = null, bestScore = -9;
    for (var c = 0; c < cands.length; c++) {
      var nx = plot.x + Math.cos(cands[c]) * backD, ny = plot.y + Math.sin(cands[c]) * backD;
      var ex = (nx - view.cx) / view.rx, ey = (ny - view.cy) / view.ry;
      if (Math.hypot(ex, ey) > 1.02) continue;                       /* 필드 밖 */
      /* 캔버스 가장자리 — 좌우 감시탑 터(±0.74rx)를 지으면 바깥쪽 후보가 캔버스
         끝(x≈0)에 걸려 캐릭터가 반쯤 잘렸다. 캐릭터 폭·높이만큼 여유를 둔다. */
      if (nx < padX || nx > view.w - padX || ny < padTop || ny > view.h - padBot) continue;
      if (Math.hypot(nx - view.cx, ny - view.cy) < view.u * 0.62) continue;  /* 쉘터 바닥 위 */
      var minOther = 1e9;
      for (var k = 0; k < S.plots.length; k++) {
        var q = S.plots[k];
        if (q === plot) continue;
        var dq = Math.hypot(q.x - nx, q.y - ny);
        if (dq < minOther) minOther = dq;
      }
      if (minOther < safeD) continue;
      var score = Math.cos(cands[c] - outA);   /* 바깥쪽일수록 좋은 자리 */
      if (score > bestScore) { bestScore = score; best = { x: nx, y: ny }; }
    }
    if (best) {
      p.x = best.x; p.y = best.y;
    } else {
      var limitY = view.cy + view.ry * 0.98;
      p.y = Math.min(p.y + backD, limitY);
      if (p.y === limitY) p.x = Math.max(view.cx - view.rx * 0.96, Math.min(view.cx + view.rx * 0.96, p.x));
      p.x = clamp(p.x, padX, view.w - padX);
      p.y = clamp(p.y, padTop, view.h - padBot);
    }
    p.vx = 0; p.vy = 0; p.target = null;
  }

  function buildRoom(pi) {
    var p = S.plots[pi];
    if (!p) return;
    var n = builtRooms();
    var cost = D.cost[Math.min(D.cost.length - 1, n)];
    if (mode !== 'campaign') cost = { star: Math.max(2, cost.star), wood: cost.wood, gem: cost.gem };
    if (!canPay(cost)) { toast('재료가 부족합니다'); return; }
    pay(cost);
    p.built = true; p.level = 1; p.pop = 1; p.gauge = 0; p.armed = false;
    S.platform.sides = Math.min(10, S.platform.sides + 1);
    S.platform.morph = 1;
    burst(p.x, p.y, 26, ['#ffd166', '#ffe9a8', '#8fe0b0', '#fff'], 1.4);
    ringFx(p.x, p.y, view.u * 0.06, view.u * 0.34, '#ffd166');
    addText(p.x, p.y - view.u * 0.16, '정' + korNum(S.platform.sides) + '각형 완성!', '#c48d00', 13);
    addScore(120, null);
    SFX.play('build');
    view.shake = 6;
    stepBack(p);
    checkGoal();
    syncHud(); syncSide();
  }

  function upgradeRoom(pi) {
    var p = S.plots[pi];
    if (!p || !p.built || p.level >= 3) return;
    var cost = { star: 2 + p.level, wood: 1 + p.level, gem: p.level >= 2 ? 1 : 0 };
    if (!canPay(cost)) { toast('재료가 부족합니다'); return; }
    pay(cost);
    p.level++; p.pop = 1; p.gauge = 0; p.armed = false;
    burst(p.x, p.y, 18, ['#8fe0b0', '#fff', '#ffd166'], 1.1);
    addText(p.x, p.y - view.u * 0.14, '방 Lv.' + p.level, '#2f9fe0', 12);
    addScore(90, null);
    SFX.play('build');
    stepBack(p);
    syncHud(); syncSide();
  }

  function buildTower(pi, deg) {
    var p = S.plots[pi];
    if (!p) return;
    var cost = { star: 3, wood: 2, gem: 1 };
    if (!canPay(cost)) { toast('재료가 부족합니다'); return; }
    pay(cost);
    p.built = true; p.level = 1; p.pop = 1; p.gauge = 0; p.armed = false;
    p.towerDeg = deg || 120;
    burst(p.x, p.y, 22, ['#ffd166', '#8fd8ff', '#fff'], 1.3);
    ringFx(p.x, p.y, view.u * 0.05, view.u * 0.30, '#ffd166');
    addText(p.x, p.y - view.u * 0.20, '탐조등 ' + p.towerDeg + '°', '#c48d00', 13);
    addScore(110, null);
    SFX.play('build');
    stepBack(p);
    checkGoal();
    syncHud(); syncSide();
  }

  function bossHit() {
    if (!S.boss) return;
    S.boss.hp--;
    S.boss.flash = 0.5;
    view.shake = 12;
    S.flash = 0.3; S.flashColor = '#ffd166';
    var bx = S.boss.x, by = S.boss.y;
    burst(bx, by, 30, ['#ffd166', '#fff', '#c58bff'], 1.7);
    addText(bx, by - view.u * 0.2, '-1', '#b33049', 15);
    addScore(220, null);
    if (S.boss.hp > 0) spawnSlime(true); /* 맞을 때마다 호위 슬라임 소환 */
    if (S.boss.hp <= 0) {
      S.boss.dead = true;
      S.boss.dying = true;   /* 폭발을 잠깐 보여 준 뒤 클리어 — checkGoal의 즉시 클리어를 막는다 */
      SFX.play('bossDown');
      burst(bx, by, 60, ['#ffd166', '#fff', '#8fe0b0', '#c58bff'], 2.4);
      el.boss_tag.classList.remove('on');
      S.boss.on = false;
      later(0.9, function () { if (S && S.phase !== 'clear') stageClear(); });
    } else {
      SFX.play('bossHit');
      el.boss_hp.textContent = hearts(S.boss.hp, '♥');
      S.boss.askT = 1.3;   /* 다음 질문 예약 — 미션이 열려 있으면 닫힌 뒤 이어서 묻는다 */
    }
    syncHud();
  }

  function spawnBoss() {
    if (!S || S.boss) return;
    var g = curStage().goal;
    /* 넓은 화면(1280·1920·768)은 보스가 등장 자리에서 바로 공격 반경 안이라, 첫 질문을
       보기도 전에 하트가 깎였다. 첫 공격까지 한 박자(3.6·2.8초)를 두고, 질문은 askT로
       예약해 다른 미션이 열려 있으면 닫힌 뒤 반드시 이어서 묻는다. */
    S.boss = { on: true, hp: g.boss || 3, maxHp: g.boss || 3, x: view.cx, y: view.cy - view.ry * 0.62, flash: 0, atk: level === 1 ? 3.6 : 2.8, askT: 1.1, t: 0, dying: false, patternT: 6, dashT: 0, teleT: 0 };
    el.boss_tag.classList.add('on');
    el.boss_hp.textContent = hearts(S.boss.hp, '♥');
    /* 등장 문구는 킹이 멈출 자리 바로 아래에 — 스프라이트 얼굴을 가리지 않게 */
    var yEnd = view.cy - Math.min(view.ry * 0.62, view.u * 0.56 * 1.25);
    addText(view.cx, yEnd + view.u * 0.085, '슬라임 킹 등장!', '#b33049', 16);
    SFX.play('bossSpawn');
    view.shake = 14;
  }

  /* 보스전 재개 — 틀렸거나 건너뛰어도 몇 초 뒤 다시 물어본다 (update의 askT가 묻는다) */
  function bossRetry(delay) {
    if (!S || !S.boss || !S.boss.on) return;
    S.boss.askT = Math.max(0.05, (delay || 1500) / 1000);
  }

  function checkGoal() {
    if (mode !== 'campaign') return;
    var g = curStage().goal;
    if (!g) return;
    var rooms = builtRooms(), towers_ = builtTowers();
    var needRooms = g.rooms || 0, needTowers = g.towers || 0;
    if (rooms < needRooms || towers_ < needTowers) return;
    if (S.boss && S.boss.dying) return;    /* 쓰러지는 연출(0.9초)을 보여 준 뒤 stageClear가 클리어로 넘긴다 */
    if (g.boss && !(S.boss && S.boss.dead)) {
      if (!S.boss) spawnBoss();
      return;
    }
    if (S.phase === 'run') stageClear();
  }

  /* --------------------------------------------------------------- 점수·피버 */
  function addScore(n, at) {
    if (!n) return;
    S.score += n;
    if (at) addText(at.x, at.y, '+' + n, '#c48d00', 12);
    syncHud();
    syncSide();   /* 사이드 '이번 판 기록' 점수도 바로 갱신 — HUD 점수와 어긋나지 않게 */
  }
  function triggerFever() {
    if (S.feverT > 0) { S.feverT = Math.min(12, S.feverT + 4); return; }
    S.feverT = 8;
    document.body.classList.add('fever');
    comboPop('FEVER ×2!');
    SFX.play('fever');
    for (var i = 0; i < 3; i++) ringFx(view.cx, view.cy, view.u * 0.1, view.u * (0.5 + i * 0.2), '#ffd166');
  }

  /* ------------------------------------------------------------------ 자원 */
  function bumpPill(id) {
    var p = $(id);
    if (!p) return;
    p.classList.remove('bump');
    void p.offsetWidth;
    p.classList.add('bump');
  }
  function addRes(type, n) {
    S.res[type] = Math.min(99, (S.res[type] || 0) + n);
    bumpPill('pill-' + type);
    syncHud();
  }
  function spawnNode(force) {
    if (!force && S.nodes.length >= (view.tall ? 8 : 10)) return;
    for (var tryN = 0; tryN < 10; tryN++) {
      var a = rnd(0, Math.PI * 2);
      var rr = rnd(0.50, 0.95);
      var x = view.cx + Math.cos(a) * view.rx * rr;
      var y = view.cy + Math.sin(a) * view.ry * rr;
      var bad = false;
      for (var i = 0; i < S.plots.length; i++) {
        var p = S.plots[i];
        if (Math.hypot(p.x - x, p.y - y) < view.u * 0.26) { bad = true; break; }
      }
      if (bad) continue;
      if (Math.hypot(view.cx - x, view.cy - y) < view.u * 0.48) continue;
      var r = Math.random();
      var type = r < 0.48 ? 'star' : (r < 0.82 ? 'wood' : 'gem');
      S.nodes.push({ x: x, y: y, type: type, t: rnd(0, 6), pull: 0 });
      return;
    }
  }

  function collectNode(n, i) {
    S.nodes.splice(i, 1);
    addRes(n.type, 1);
    addScore(10, null);
    var col = n.type === 'star' ? '#ffd166' : (n.type === 'wood' ? '#c98b4b' : '#57c9f5');
    burst(n.x, n.y, 8, [col, '#fff'], 0.8);
    addText(n.x, n.y - view.u * 0.06, '+' + 1, col, 11);
    SFX.play('pick', { n: S.combo });
  }

  /* ------------------------------------------------------------------ 슬라임 */
  /* 습격 간격 — 1단계는 같은 시간에 오는 슬라임이 눈에 띄게 적다 */
  function spawnEvery() {
    if (mode === 'campaign') return curStage().spawn;
    if (mode === 'timeattack') return level === 1 ? 3.2 : 2.4;
    return Math.max(level === 1 ? 2.4 : 1.9, (level === 1 ? 4.0 : 3.2) - Math.min(S.t, 240) / 40);
  }
  function spawnSlime(forced) {
    var a = rnd(0, Math.PI * 2);
    var r = 1.06;
    var stageN = mode === 'campaign' ? S.stageIdx : 2;
    var hp = level === 1 ? 2 : 2 + (stageN >= 3 ? 1 : 0);
    if (mode === 'endless') hp += Math.min(2, Math.floor(S.t / 90)); /* 후반 HP 상한 +2 — 붕괴 방지 */
    S.slimes.push({
      x: view.cx + Math.cos(a) * view.rx * r,
      y: view.cy + Math.sin(a) * view.ry * r,
      hp: hp, maxHp: hp, t: rnd(0, 6),
      spd: view.u * rnd(0.085, 0.135) * (1 + stageN * 0.06) * (level === 1 ? 0.76 : 1) * (mode === 'endless' ? Math.min(1.35, 1 + S.t / 600) : 1),
      hurt: 0, scale: rnd(0.85, 1.15), wob: rnd(0, 6), big: forced ? 1.05 : 1
    });
    if (!forced) SFX.play('slime', { delay: rnd(0, 0.2) });
  }

  function killSlime(si, byTower) {
    var s = S.slimes[si];
    if (!s) return;
    S.slimes.splice(si, 1);
    burst(s.x, s.y, 12, ['#8fe0b0', '#b6f2c8', '#fff'], 1.0);
    addScore(byTower ? 30 : 20, null);
    SFX.play('squash');
  }

  function hurtBase() {
    if (S && S.collapsing) return;   /* 무너진 뒤 재시작을 기다리는 동안 같은 피해를 또 세지 않는다 */
    if (mode === 'timeattack') {
      /* 남은 시간은 taEnd에서 다시 계산된다 — 3초를 깎되 0 아래로는 내려가지 않게 클램프하고,
         실제로 깎인 만큼만 taEnd를 당겨 남은 시간 계산과 표시가 어긋나지 않게 한다 */
      var before = S.taEnd ? Math.max(0, (S.taEnd - performance.now()) / 1000) : Math.max(0, S.timeLeft);
      var cut = Math.round(Math.min(3, before) * 10) / 10;
      if (S.taEnd) S.taEnd -= cut * 1000;
      S.timeLeft = Math.min(60, Math.max(0, Math.round((before - cut) * 10) / 10));
      S.flash = 0.3; S.flashColor = '#ff8fa3'; view.shake = 8;
      if (cut > 0) addText(view.cx, view.cy - view.u * 0.1, '시간 −' + cut + '초', '#b33049', 14);
      SFX.play('hurt');
      if (S.timeLeft <= 0) endRun();
      return;
    }
    S.hp--;
    S.hpFx = 1;
    S.flash = 0.32; S.flashColor = '#ff8fa3'; view.shake = 10;
    SFX.play('hurt');
    addText(view.cx, view.cy - view.u * 0.1, '쉘터 −1', '#b33049', 14);
    if (S.hp <= 0) {
      if (mode === 'endless') { endRun(); return; }
      // 긴급 수리 — 무제한이 아니라 횟수마다 비싸지고, 3회를 넘기면 스테이지 재시작(실패)
      S.repairs = (S.repairs || 0) + 1;
      if (S.repairs > 3) {
        S.collapsing = true;
        S.hp = 0;   /* 하트를 비우고 여기서 멈춘다 — hp가 음수로 내려가 같은 판정이 겹치지 않게 */
        toast('쉘터가 무너졌어요 — 스테이지를 처음부터 다시 시작해요');
        S.slimes = [];
        later(1.2, function () { if (S) restartStage(); });
        syncHud();
        return;
      }
      var repairCost = 100 * S.repairs;
      S.hp = S.repairs >= 3 ? 2 : 3;
      S.score = Math.max(0, S.score - repairCost);
      S.combo = 0;
      S.slimes = [];
      toast('긴급 수리 ' + S.repairs + '/3! 쉘터가 다시 섰어요 (−' + repairCost + '점)');
      ringFx(view.cx, view.cy, view.u * 0.1, view.u * 0.6, '#8fd8ff');
    }
    syncHud();
    syncSide();   /* 긴급 수리로 깎인 점수를 사이드 기록에도 바로 반영 */
  }

  /* ------------------------------------------------------------------ 효과 */
  function burst(x, y, n, colors, power) {
    power = power || 1;
    for (var i = 0; i < n; i++) {
      var a = rnd(0, Math.PI * 2), sp = rnd(0.3, 1) * view.u * 0.7 * power;
      S.parts.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7 - view.u * 0.16 * power,
        life: rnd(0.4, 0.9), max: 0.9, r: rnd(1.4, 3.4) * (view.u / 200), color: pick(colors), g: 1
      });
    }
  }
  function addText(x, y, txt, color, size) {
    S.texts.push({ x: x, y: y, txt: txt, color: color, size: size || 12, life: 1.1, max: 1.1 });
  }
  function ringFx(x, y, r0, r1, color) {
    S.rings.push({ x: x, y: y, r0: r0, r1: r1, life: 0.6, max: 0.6, color: color });
  }

  /* ------------------------------------------------------------------ 업데이트 */
  function update(dtReal) {
    if (!S || S.phase === 'clear') { if (S) render(dtReal); return; }
    /* 일시정지 시간과 타임어택 시작 유예는 플레이 타임에 넣지 않는다 */
    if (run && !(mode === 'timeattack' && S.taEnd && S.taEnd - performance.now() > 60000)) run.activeMs += dtReal;
    runTimers(dtReal);
    /* 쉘터 붕괴 연출 — 재시작 타이머(later 1.2초)만 흐르고 세계·입력은 멈춘다 */
    if (S.collapsing) { render(dtReal); return; }
    /* 보스 질문 예약 — 다른 미션(방 업그레이드 등)이 열려 있으면 그동안 멈춰 있다가,
       미션이 닫히면 반드시 다시 묻는다. 예전엔 예약 타이머가 한 번만 돌아
       그 사이 다른 미션이 열리면 보스 질문이 영영 오지 않았다(스테이지 5 진행 불가). */
    if (S.boss && S.boss.on && !S.boss.dying && S.phase === 'run' && !S.mission && S.boss.askT > 0) {
      S.boss.askT -= dtReal;
      if (S.boss.askT <= 0) { S.boss.askT = 0; openMission(-1, 'boss'); }
    }
    var m = S.mission;
    var target = m ? (m.kind === 'boss' ? 0.45 : 0.18) : 1;
    S.timeScale += (target - S.timeScale) * Math.min(1, dtReal * 7);
    var dt = dtReal * S.timeScale;
    S.t += dt;

    if (S.feverT > 0) {
      S.feverT -= dtReal;
      if (S.feverT <= 0) { S.feverT = 0; document.body.classList.remove('fever'); SFX.play('feverOff'); }
    }
    if (S.flash > 0) S.flash -= dtReal * 2.6;
    if (view.shake > 0) view.shake = Math.max(0, view.shake - dtReal * 26);
    if (S.hpFx > 0) S.hpFx -= dtReal * 1.4;

    // 시간제한 모드
    if (mode === 'timeattack') {
      /* 60초 타임어택은 벽시계 — 게임 dt는 0.05에서 잘려 프레임이 느린 기기에서는
         60초가 그보다 길어졌다. 실제 경과(performance.now)로 마감 시각을 잰다.
         일시정지·탭 전환 동안에는 setPaused가 마감 시각을 그만큼 미룬다. */
      /* taEnd에는 시작 유예가 더해져 있어 첫 1.55초 동안은 61초대 → 60초로 잘라 보여 준다 */
      if (S.taEnd) S.timeLeft = clamp((S.taEnd - performance.now()) / 1000, 0, 60);
      /* 마지막 10초는 배경음에 긴장 레이어, 5초부터 초마다 틱, 3초부터는 더 쨍하게 */
      var ten = S.timeLeft <= 10;
      if (S._taTen !== ten) { S._taTen = ten; if (SFX.tension) SFX.tension(ten); }
      var sec = Math.ceil(S.timeLeft);
      if (sec !== S.lastSec) {
        S.lastSec = sec;
        if (sec <= 5 && sec > 0) SFX.play(sec <= 3 ? 'final' : 'tick');
      }
      if (S.timeLeft <= 0) { S.timeLeft = 0; endRun(); return; }
    }

    // 플레이어
    var p = S.player;
    var mx = 0, my = 0;
    if (!m) {
      if (S.joy.on) { mx = S.joy.dx; my = S.joy.dy; }
      if (S.keys.left) mx -= 1;
      if (S.keys.right) mx += 1;
      if (S.keys.up) my -= 1;
      if (S.keys.down) my += 1;
      if (!mx && !my && p.target) {
        var tdx = p.target.x - p.x, tdy = p.target.y - p.y;
        var td = Math.hypot(tdx, tdy);
        if (td < view.u * 0.035) { p.target = null; }
        else { mx = tdx / td; my = tdy / td; }
      }
    } else { p.target = null; }
    var mag = Math.hypot(mx, my);
    if (mag > 1) { mx /= mag; my /= mag; }
    var sp = view.u * 1.12;
    p.vx += (mx * sp - p.vx) * Math.min(1, dt * 13);
    p.vy += (my * sp - p.vy) * Math.min(1, dt * 13);
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.walkT += Math.hypot(p.vx, p.vy) * dt * 0.055;
    if (Math.abs(p.vx) > 12) p.face = p.vx > 0 ? 1 : -1;
    // 필드 안으로
    var nx = (p.x - view.cx) / view.rx, ny = (p.y - view.cy) / view.ry;
    var nd = Math.hypot(nx, ny);
    if (nd > 1.02) { p.x = view.cx + nx / nd * 1.02 * view.rx; p.y = view.cy + ny / nd * 1.02 * view.ry; }
    // 발먼지
    if (Math.hypot(p.vx, p.vy) > view.u * 0.25 && Math.random() < dt * 9) {
      S.parts.push({ x: p.x + rnd(-6, 6), y: p.y + rnd(-2, 3), vx: rnd(-20, 20), vy: rnd(-40, -10),
        life: 0.35, max: 0.35, r: 2.2 * (view.u / 200), color: 'rgba(255,255,255,.75)', g: 0.2 });
    }

    // 터 게이지
    var fillT = level === 1 ? 0.60 : 0.85;   /* 1단계는 건설 게이지가 빨리 차 슬라임에 덜 노출된다 */
    var nearPlot = -1, nearD = 1e9;
    for (var i = 0; i < S.plots.length; i++) {
      var pl = S.plots[i];
      var d = Math.hypot(pl.x - p.x, pl.y - p.y);
      if (d < view.u * 0.30) { if (d < nearD) { nearD = d; nearPlot = i; } }
    }
    for (var i2 = 0; i2 < S.plots.length; i2++) {
      var q = S.plots[i2];
      if (q.pop > 0) q.pop = Math.max(0, q.pop - dtReal * 1.6);
      if (q.flash > 0) q.flash = Math.max(0, q.flash - dtReal * 1.6);
      var dHere = Math.hypot(q.x - S.player.x, q.y - S.player.y);
      if (!q.armed && dHere > view.u * 0.34) q.armed = true;
      var active = (i2 === nearPlot && !m && q.armed);
      if (active) {
        var kind = q.kind === 'tower' ? (q.built ? null : 'tower') : (q.built ? (q.level < 3 ? 'upgrade' : null) : 'build');
        var okKind = kind && (q.kind !== 'tower' || towersOpen());
        var cost = kind === 'upgrade' ? { star: 2 + q.level, wood: 1 + q.level, gem: q.level >= 2 ? 1 : 0 }
          : (kind === 'tower' ? { star: 3, wood: 2, gem: 1 } : plotCost(q));
        if (okKind && canPay(cost)) {
          q.gauge += dt / fillT;
          if (Math.floor(q.gauge * 4) !== Math.floor((q.gauge - dt / fillT) * 4)) SFX.play('gauge');
          if (q.gauge >= 1) {
            q.gauge = 0;
            openMission(i2, kind);
          }
        } else {
          q.gauge = Math.max(0, q.gauge - dt * 1.5);
          if (okKind && S.t - (S.lastLowRes || 0) > 2.2) { S.lastLowRes = S.t; SFX.play('lowres'); toast(lackMsg(cost)); }
        }
      } else {
        q.gauge = Math.max(0, q.gauge - dt * 2.2);
      }
    }

    // 노드
    S.nodeT -= dt;
    if (S.nodeT <= 0) { S.nodeT = rnd(0.75, 1.25); spawnNode(false); }
    for (var n = S.nodes.length - 1; n >= 0; n--) {
      var nd2 = S.nodes[n];
      nd2.t += dt;
      var dx = p.x - nd2.x, dy = p.y - nd2.y;
      var dd = Math.hypot(dx, dy);
      if (dd < view.u * 0.30) {
        var pull = Math.min(1, (view.u * 0.30 - dd) / (view.u * 0.20));
        nd2.x += dx / dd * view.u * 2.2 * pull * dt;
        nd2.y += dy / dd * view.u * 2.2 * pull * dt;
      }
      if (Math.hypot(p.x - nd2.x, p.y - nd2.y) < view.u * 0.095) { collectNode(nd2, n); }
    }

    // 슬라임
    S.spawnT -= dt * (S.surge > 0 ? 1.7 : 1);
    if (S.surge > 0) S.surge -= dtReal;
    var every = spawnEvery();
    if (S.spawnT <= 0) {
      S.spawnT = every * rnd(0.85, 1.15);
      if (S.slimes.length < 16) spawnSlime(false);
      if (mode === 'endless' && S.t > 45 && S.t < 240 && S.slimes.length < 12 && Math.random() < 0.25) spawnSlime(false);
    }
    var platR = view.u * 0.56;
    /* 쉘터 바닥은 눌린 정다각형(가로 0.60u · 세로 0.60u×sq) — 판정도 같은 타원으로 맞춰
       위·아래에서 오는 슬라임이 바닥에 닿기 전에 사라지지 않게 */
    var platRX = view.u * 0.60 * 0.98, platRY = view.u * 0.60 * view.sq * 0.98;
    for (var s = S.slimes.length - 1; s >= 0; s--) {
      var sl = S.slimes[s];
      if (!sl) continue;   /* 긴급 수리로 슬라임이 한번에 비워질 수 있다 */
      sl.t += dt; sl.wob += dt * 6;
      if (sl.hurt > 0) sl.hurt -= dtReal * 3;
      var ddx = view.cx - sl.x, ddy = view.cy - sl.y;
      var dl = Math.hypot(ddx, ddy) || 1;
      sl.x += ddx / dl * sl.spd * dt;
      sl.y += ddy / dl * sl.spd * dt;
      var eX = (sl.x - view.cx) / platRX, eY = (sl.y - view.cy) / platRY;
      if (eX * eX + eY * eY < 1) {
        S.slimes.splice(s, 1);
        hurtBase();
        if (S.phase === 'clear') return;   /* 시간 초과·무한 모드 종료 — 같은 프레임에 두 번 판정하지 않는다 */
        continue;
      }
    }
    // 방 방어 사격 — 쿨다운은 방마다 프레임당 한 번만 줄인다.
    // (예전엔 슬라임 루프 안에서 줄여, 사거리 안 슬라임 수만큼 연사가 빨라졌다)
    for (var r = 0; r < S.plots.length; r++) {
      var rm = S.plots[r];
      if (!rm.built || rm.kind !== 'room') continue;
      rm.cd -= dt;
      if (rm.cd > 0) continue;
      var bestSi = -1, bestD = view.u * 0.62;
      for (var si2 = 0; si2 < S.slimes.length; si2++) {
        var dd2 = Math.hypot(rm.x - S.slimes[si2].x, rm.y - S.slimes[si2].y);
        if (dd2 < bestD) { bestD = dd2; bestSi = si2; }
      }
      if (bestSi < 0) { rm.cd = 0; continue; }
      rm.cd = Math.max(0.45, 1.25 - rm.level * 0.25);
      var tsl = S.slimes[bestSi];
      S.beams.push({ a: { x: rm.x, y: rm.y - view.u * 0.06 }, b: { x: tsl.x, y: tsl.y }, life: 0.16, max: 0.16, color: '#7fd8ff' });
      tsl.hp -= 1; tsl.hurt = 1;
      SFX.play('bolt');
      if (tsl.hp <= 0) killSlime(bestSi);
    }
    // 감시탑 탐조등
    for (var t = 0; t < S.plots.length; t++) {
      var tw = S.plots[t];
      if (!tw.built || tw.kind !== 'tower') continue;
      var aimBase = towerBaseAngle(tw);
      tw.towerAim = (tw.towerAim == null) ? aimBase
        : tw.towerAim + Math.atan2(Math.sin(aimBase - tw.towerAim), Math.cos(aimBase - tw.towerAim)) * Math.min(1, dtReal * 3.5);
      var beam = towerBeam(tw);
      var sweep = beam.sweep, half = beam.half, R = beam.R, sqB = beam.sq;
      for (var s2 = S.slimes.length - 1; s2 >= 0; s2--) {
        var sl2 = S.slimes[s2];
        if (!sl2) continue;
        var vx = sl2.x - tw.x, vy = (sl2.y - tw.y) / sqB;
        var dist = Math.hypot(vx, vy);
        if (dist > R) continue;
        var ang = Math.atan2(vy, vx);
        var diff = Math.atan2(Math.sin(ang - sweep), Math.cos(ang - sweep));
        if (Math.abs(diff) <= half) {
          sl2.hp -= dt * 3.4; sl2.hurt = 1;
          if (Math.random() < dt * 6) {
            S.parts.push({ x: sl2.x + rnd(-6, 6), y: sl2.y + rnd(-10, 0), vx: 0, vy: -view.u * 0.3,
              life: 0.3, max: 0.3, r: 2 * (view.u / 200), color: '#ffd166', g: 0.4 });
          }
          if (sl2.hp <= 0) { killSlime(s2, true); }
        }
      }
    }

    // 보스
    if (S.boss && S.boss.on) {
      var b = S.boss;
      b.t += dt;
      if (b.flash > 0) b.flash -= dtReal * 2;
      var bd = Math.hypot(b.x - view.cx, b.y - view.cy);
      var bs = view.u * 0.085;
      /* 보스 패턴: 예고(깜빡임) → 돌진 + 슬라임 소환. 질문 중에는 멈춘다 */
      if (!S.mission) {
        b.patternT -= dt;
        if (b.patternT <= 0.8 && b.patternT > 0) { b.teleT = 0.8; b.flash = Math.max(b.flash, 0.3); }
        if (b.patternT <= 0) {
          b.patternT = level === 1 ? 8 : 6.5;
          b.dashT = 1.1;
          for (var bi2 = 0; bi2 < 2; bi2++) spawnSlime(true);
          addText(b.x, b.y - view.u * 0.22, '킹의 돌진!', '#b33049', 14);
          SFX.play('bossSpawn');
        }
      }
      if (b.dashT > 0) { b.dashT -= dt; bs *= 2.6; }
      if (bd > platR * 1.25) {
        b.x += (view.cx - b.x) / bd * bs * dt;
        b.y += (view.cy - b.y) / bd * bs * dt;
      } else {
        b.atk -= dt;
        if (b.atk <= 0) { b.atk = level === 1 ? 4.4 : 3.2; hurtBase(); if (S.phase === 'clear') return; }
      }
      if (Math.random() < dt * 2) {
        S.parts.push({ x: b.x + rnd(-14, 14), y: b.y + rnd(-18, 6), vx: rnd(-8, 8), vy: -view.u * 0.12,
          life: 0.6, max: 0.6, r: 2.6 * (view.u / 200), color: '#c58bff', g: 0.3 });
      }
    }

    // 생산
    S.prodT += dt;
    if (S.prodT > 5) {
      S.prodT = 0;
      S.plots.forEach(function (rp) {
        if (rp.built && rp.kind === 'room') {
          var type = rp.poly === 4 ? 'wood' : (rp.poly === 6 ? 'gem' : 'star');
          addRes(type, rp.level >= 2 ? 2 : 1);
          addText(rp.x, rp.y - view.u * 0.12, '+' + (rp.level >= 2 ? 2 : 1) + (type === 'star' ? '★' : (type === 'wood' ? '🪵' : '💎')), '#7d8da6', 10);
        }
      });
    }

    // 파티클·텍스트·링·빔
    for (var pi2 = S.parts.length - 1; pi2 >= 0; pi2--) {
      var pt = S.parts[pi2];
      pt.life -= dtReal;
      pt.x += pt.vx * dtReal; pt.y += pt.vy * dtReal;
      pt.vy += view.u * 1.4 * dtReal * (pt.g || 1);
      if (pt.life <= 0) S.parts.splice(pi2, 1);
    }
    for (var ti = S.texts.length - 1; ti >= 0; ti--) {
      var tx = S.texts[ti];
      tx.life -= dtReal; tx.y -= view.u * 0.22 * dtReal;
      if (tx.life <= 0) S.texts.splice(ti, 1);
    }
    for (var ri = S.rings.length - 1; ri >= 0; ri--) {
      var rg = S.rings[ri];
      rg.life -= dtReal;
      if (rg.life <= 0) S.rings.splice(ri, 1);
    }
    for (var bi = S.beams.length - 1; bi >= 0; bi--) {
      var bm = S.beams[bi];
      bm.life -= dtReal;
      if (bm.life <= 0) S.beams.splice(bi, 1);
    }

    // 플랫폼 모프
    if (S.platform.morph > 0) S.platform.morph = Math.max(0, S.platform.morph - dtReal * 2.4);

    // 목표 확인 (폴백)
    if (S.phase === 'run' && mode === 'campaign') checkGoal();

    render(dtReal);
    syncPromptLive();
  }

  /* ------------------------------------------------------------------ 렌더 */
  function render(dtReal) {
    if (!S) return;
    var g = ctx, w = view.w, h = view.h;
    g.save();
    if (view.shake > 0) {
      g.translate(rnd(-view.shake, view.shake) * 0.5, rnd(-view.shake, view.shake) * 0.5);
    }

    var bgL = A.bgLayer(w, h, view.dpr, view.tall, view.cy);
    g.drawImage(bgL, 0, 0, w, h);

    // 필드 표시 (옅은 원)
    g.save();
    g.beginPath();
    g.ellipse(view.cx, view.cy, view.rx * 1.01, view.ry * 1.01, 0, 0, 7);
    g.strokeStyle = 'rgba(255,255,255,0.20)';
    g.lineWidth = 1.6;
    g.setLineDash([8, 10]);
    g.stroke();
    g.restore();

    drawPlatformLayer(g);
    drawPlots(g);
    drawTowers(g);

    // 깊이 정렬해 그리기
    var items = [];
    S.nodes.forEach(function (n) { items.push({ y: n.y, fn: function () { drawNode(g, n); } }); });
    S.slimes.forEach(function (s) { items.push({ y: s.y, fn: function () { drawSlime(g, s); } }); });
    if (S.boss && S.boss.on) items.push({ y: S.boss.y, fn: function () { drawBoss(g, S.boss); } });
    items.push({ y: S.player.y, fn: function () { drawPlayer(g); } });
    items.sort(function (a, b) { return a.y - b.y; });
    items.forEach(function (it) { it.fn(); });

    drawFx(g);
    drawJoystick(g);

    // 피버 오라 — 그라디언트는 한 번만 만들고 globalAlpha로 숨쉬게
    if (S.feverT > 0) {
      if (!S._feverG || S._feverG.w !== w || S._feverG.h !== h) {
        var fg = g.createRadialGradient(view.cx, view.cy, view.u * 0.2, view.cx, view.cy, view.u * 1.25);
        fg.addColorStop(0, 'rgba(255,214,102,0)');
        fg.addColorStop(1, 'rgba(255,196,61,1)');
        S._feverG = { w: w, h: h, g: fg };
      }
      g.save();
      g.globalAlpha = 0.10 + 0.05 * Math.sin(S.t * 8);
      g.fillStyle = S._feverG.g;
      g.fillRect(0, 0, w, h);
      g.restore();
    }
    // 미션 중 어둡게
    if (S.mission) {
      g.fillStyle = 'rgba(20,34,50,0.16)';
      g.fillRect(0, 0, w, h);
    }
    // 플래시
    if (S.flash > 0) {
      g.globalAlpha = Math.min(0.5, S.flash);
      g.fillStyle = S.flashColor;
      g.fillRect(0, 0, w, h);
      g.globalAlpha = 1;
    }
    // 체력 위험 테두리
    if (S.hpFx > 0) {
      g.globalAlpha = Math.min(0.6, S.hpFx);
      g.strokeStyle = '#ff8fa3';
      g.lineWidth = 8;
      g.strokeRect(0, 0, w, h);
      g.globalAlpha = 1;
    }
    g.restore();
  }

  /* 정적 바닥 레이어 — 변·화면 크기가 바뀔 때만 다시 그리고 평소엔 한 장으로.
     모프(방을 새로 지은 뒤 0.4초) 동안만 실시간으로 그린다. */
  var _platCv = { key: '', cv: null };
  function drawPlatformLayer(g) {
    if (S.platform.morph > 0) { drawPlatform(g); return; }
    var r0 = view.u * 0.60;
    var key = [S.platform.sides, view.w, view.h, view.dpr, Math.round(view.u), view.tall ? 1 : 0, A.spr.tent.ok ? 1 : 0].join('|');
    var x0 = view.cx - r0 * 1.12, y0 = view.cy - r0 * 1.02;
    var ww = r0 * 2.24, hh = r0 * 1.9;
    if (_platCv.key !== key || !_platCv.cv) {
      var dpr = view.dpr;
      var cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.ceil(ww * dpr)); cv.height = Math.max(1, Math.ceil(hh * dpr));
      var c2 = cv.getContext('2d');
      c2.setTransform(dpr, 0, 0, dpr, -x0 * dpr, -y0 * dpr);
      drawPlatform(c2);
      _platCv = { key: key, cv: cv };
    }
    g.drawImage(_platCv.cv, x0, y0, ww, hh);
  }

  function drawPlatform(g) {
    var sides = S.platform.sides;
    var k = 1 + S.platform.morph * 0.05;
    var r = view.u * 0.60 * k;
    var sq = view.sq;
    var rot = 0;
    var depth = r * 0.15;
    var pts = A.polyPoints(view.cx, view.cy, r, sides, sq, rot);

    // 바닥 그림자
    g.save();
    g.globalAlpha = 0.20;
    g.beginPath();
    g.ellipse(view.cx, view.cy + depth * 0.85, r * 1.05, r * sq * 1.02, 0, 0, 7);
    g.fillStyle = '#25421f';
    g.fill();
    g.restore();

    // 옆면(나무 단면)
    for (var i = 0; i < pts.length; i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length];
      g.beginPath();
      g.moveTo(a.x, a.y); g.lineTo(b.x, b.y);
      g.lineTo(b.x, b.y + depth); g.lineTo(a.x, a.y + depth);
      g.closePath();
      var lg = g.createLinearGradient(0, Math.min(a.y, b.y), 0, Math.max(a.y, b.y) + depth);
      lg.addColorStop(0, '#cbaa76');
      lg.addColorStop(1, '#9c7a4c');
      g.fillStyle = lg;
      g.fill();
      g.strokeStyle = 'rgba(120,88,46,0.45)';
      g.lineWidth = 1;
      g.stroke();
    }

    // 나무 테두리(윗면)
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y);
    for (var j = 1; j < pts.length; j++) g.lineTo(pts[j].x, pts[j].y);
    g.closePath();
    var rim = g.createLinearGradient(0, view.cy - r * sq, 0, view.cy + r * sq);
    rim.addColorStop(0, '#dfc79a');
    rim.addColorStop(1, '#c9a877');
    g.fillStyle = rim;
    g.fill();

    // 잔디 바닥
    var gp = A.polyPoints(view.cx, view.cy - r * 0.012, r * 0.955, sides, sq, rot);
    g.beginPath();
    g.moveTo(gp[0].x, gp[0].y);
    for (var m = 1; m < gp.length; m++) g.lineTo(gp[m].x, gp[m].y);
    g.closePath();
    var top = g.createLinearGradient(0, view.cy - r * sq, 0, view.cy + r * sq);
    top.addColorStop(0, 'rgba(178,224,116,0.94)');
    top.addColorStop(1, 'rgba(146,203,92,0.94)');
    g.fillStyle = top;
    g.fill();
    g.strokeStyle = 'rgba(110,160,70,0.35)';
    g.lineWidth = 2;
    g.stroke();

    // 안쪽 점선
    g.save();
    g.beginPath();
    var inner = A.polyPoints(view.cx, view.cy - r * 0.012, r * 0.70, sides, sq, rot);
    g.moveTo(inner[0].x, inner[0].y);
    for (var n2 = 1; n2 < inner.length; n2++) g.lineTo(inner[n2].x, inner[n2].y);
    g.closePath();
    g.strokeStyle = 'rgba(255,255,255,0.42)';
    g.lineWidth = 2;
    g.setLineDash([6, 8]);
    g.stroke();
    g.restore();

    // 중앙 텐트
    if (A.spr.tent.ok) {
      var th = r * 0.92, tw = th * A.spr.tent.w / A.spr.tent.h;
      A.shadow(g, view.cx, view.cy + r * 0.06, tw * 0.36, tw * 0.12, 0.22);
      g.drawImage(A.spr.tent.im, view.cx - tw / 2, view.cy + r * 0.06 - th, tw, th);
    } else {
      g.beginPath();
      g.moveTo(view.cx, view.cy - r * 0.4);
      g.lineTo(view.cx + r * 0.32, view.cy + r * 0.08);
      g.lineTo(view.cx - r * 0.32, view.cy + r * 0.08);
      g.closePath();
      g.fillStyle = '#ef8a52';
      g.fill();
    }

    // 쉘터 이름표
    g.save();
    g.font = '800 ' + Math.max(9, view.u * 0.046) + 'px Pretendard, "Noto Sans KR", system-ui, sans-serif';
    g.textAlign = 'center';
    var label = '정' + korNum(sides) + '각형 쉘터';
    var lw = g.measureText(label).width;
    var lx = view.cx, ly = view.cy + r * sq + depth * 0.5;
    g.fillStyle = 'rgba(255,255,255,0.95)';
    A.roundRect(g, lx - lw / 2 - 8, ly - view.u * 0.058, lw + 16, view.u * 0.082, 99);
    g.fill();
    g.strokeStyle = '#e8d3ae';
    g.lineWidth = 1.5;
    g.stroke();
    g.fillStyle = '#8a6100';
    g.textBaseline = 'middle';
    g.fillText(label, lx, ly - view.u * 0.016);
    g.restore();
  }

  function drawPlots(g) {
    var p = S.player;
    for (var i = 0; i < S.plots.length; i++) {
      var pl = S.plots[i];
      var near = Math.hypot(pl.x - p.x, pl.y - p.y) < view.u * 0.30;
      if (pl.kind === 'room' && pl.built) { drawRoom(g, pl, near); continue; }
      if (pl.kind === 'tower' && pl.built) continue;
      // 빈 터
      var locked = pl.kind === 'tower' && !towersOpen();
      var rr = view.u * 0.150 * (1 + (near ? 0.07 : 0));
      var sq = view.sq;
      g.save();
      // 바닥 원
      if (near || pl.kind !== 'tower') A.halo(g, pl.x, pl.y, rr * 1.7, rr * sq * 1.7, 0.85);
      g.beginPath();
      g.ellipse(pl.x, pl.y, rr, rr * sq, 0, 0, 7);
      g.fillStyle = pl.flash > 0 ? 'rgba(255,176,189,0.55)' : (near ? 'rgba(255,244,214,0.98)' : 'rgba(255,252,240,0.86)');
      g.fill();
      g.strokeStyle = pl.flash > 0 ? '#e2576f' : (near ? '#e0a300' : 'rgba(196,141,0,0.55)');
      g.lineWidth = near ? 3 : 2.2;
      g.setLineDash([7, 6]);
      g.stroke();
      g.setLineDash([]);
      // 고스트 도형
      var n = pl.kind === 'tower' ? 6 : pl.poly;
      g.beginPath();
      var gp = A.polyPoints(pl.x, pl.y, rr * 0.62, n, sq, Math.PI / n);
      g.moveTo(gp[0].x, gp[0].y);
      for (var k = 1; k < gp.length; k++) g.lineTo(gp[k].x, gp[k].y);
      g.closePath();
      g.fillStyle = pl.kind === 'tower' ? 'rgba(143,216,200,0.42)' : 'rgba(255,197,61,0.42)';
      g.fill();
      g.strokeStyle = pl.kind === 'tower' ? 'rgba(47,159,224,0.75)' : 'rgba(196,141,0,0.8)';
      g.lineWidth = 2;
      g.stroke();
      // ＋ 표시
      g.beginPath();
      var pr2 = rr * 0.20;
      g.moveTo(pl.x - pr2, pl.y); g.lineTo(pl.x + pr2, pl.y);
      g.moveTo(pl.x, pl.y - pr2 * sq * 1.6); g.lineTo(pl.x, pl.y + pr2 * sq * 1.6);
      g.strokeStyle = pl.kind === 'tower' ? 'rgba(22,120,160,0.8)' : 'rgba(150,105,0,0.85)';
      g.lineWidth = 2.6;
      g.lineCap = 'round';
      g.stroke();
      g.restore();

      // 게이지 링
      if (pl.gauge > 0.01 && !S.mission) {
        g.save();
        g.beginPath();
        g.ellipse(pl.x, pl.y, rr * 1.16, rr * sq * 1.16, 0, 0, 7);
        g.strokeStyle = 'rgba(255,255,255,0.5)';
        g.lineWidth = 5;
        g.stroke();
        g.beginPath();
        g.ellipse(pl.x, pl.y, rr * 1.16, rr * sq * 1.16, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, pl.gauge));
        g.strokeStyle = '#ffb302';
        g.lineWidth = 5;
        g.lineCap = 'round';
        g.stroke();
        g.restore();
      }

      // 라벨
      g.save();
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      var fs = Math.max(9, view.u * 0.045);
      g.font = '800 ' + fs + 'px Pretendard, "Noto Sans KR", system-ui, sans-serif';
      var txt = locked ? '4스테이지에서 열림' : (pl.kind === 'tower' ? '감시탑 터' : pl.name);
      var ty = pl.y + rr * sq + fs * 1.15;
      var tw2 = g.measureText(txt).width;
      g.fillStyle = 'rgba(255,255,255,0.94)';
      A.roundRect(g, pl.x - tw2 / 2 - 7, ty - fs * 0.72, tw2 + 14, fs * 1.5, 99);
      g.fill();
      g.strokeStyle = locked ? '#e3ecf5' : '#ffe6b0';
      g.lineWidth = 1.5;
      g.stroke();
      g.fillStyle = locked ? '#9db0c6' : '#8a6100';
      g.fillText(txt, pl.x, ty);

      // 비용
      if (!locked) {
        var cost = pl.kind === 'tower' ? { star: 3, wood: 2, gem: 1 } : plotCost(pl);
        var cs = '★' + cost.star + (cost.wood ? ' 🪵' + cost.wood : '') + (cost.gem ? ' 💎' + cost.gem : '');
        var cs2 = cost.star || cost.wood || cost.gem ? cs : '무료';
        g.font = '700 ' + (fs * 0.82) + 'px Pretendard, "Noto Sans KR", system-ui, sans-serif';
        var cw2 = g.measureText(cs2).width;
        g.fillStyle = canPay(cost) ? 'rgba(255,250,232,0.96)' : 'rgba(255,236,239,0.96)';
        A.roundRect(g, pl.x - cw2 / 2 - 6, ty + fs * 0.85, cw2 + 12, fs * 1.28, 99);
        g.fill();
        g.fillStyle = canPay(cost) ? '#a97500' : '#c23a55';
        g.fillText(cs2, pl.x, ty + fs * 1.52);
      }
      g.restore();
    }
  }

  function drawRoom(g, pl, near) {
    var k = 1 + pl.pop * 0.20;
    var s = view.u * 0.128 * k;
    var sq = 0.55;
    var n = pl.poly;
    var cx = pl.x, by = pl.y;
    var drumW = s * 1.72, drumH = s * 1.25;
    var rc = { 3: '#ef8a52', 4: '#45b3d4', 5: '#b28df0', 6: '#5fc78a' }[n] || '#ef8a52';

    A.shadow(g, cx, by + s * 0.10, drumW * 0.62, drumW * 0.24, 0.28);

    // 몸체
    /* 방 그라디언트 재사용 — 방 위치·크기가 그대로면 매 프레임 새로 만들지 않는다 */
    var grs = pl._grs;
    if (!grs || grs.u !== view.u || grs.cx !== cx || grs.by !== by || grs.n !== n) {
      var baseS = view.u * 0.128;
      var gbg = g.createLinearGradient(cx - baseS * 1.72 / 2, 0, cx + baseS * 1.72 / 2, 0);
      gbg.addColorStop(0, '#fffdf7'); gbg.addColorStop(0.45, '#fff3dd'); gbg.addColorStop(1, '#e8d3ae');
      var gTop = by - baseS * 1.25;
      var grg = g.createLinearGradient(0, gTop - baseS * 1.72 * 0.5, 0, gTop);
      grg.addColorStop(0, shade(rc, 0.22));
      grg.addColorStop(1, rc);
      grs = pl._grs = { u: view.u, cx: cx, by: by, n: n, bg: gbg, rg: grg };
    }
    var bg = grs.bg, rg = grs.rg;
    g.beginPath();
    A.roundRect(g, cx - drumW / 2, by - drumH, drumW, drumH, s * 0.30);
    g.fillStyle = bg;
    g.fill();
    g.strokeStyle = 'rgba(190,160,110,0.7)';
    g.lineWidth = Math.max(1.4, s * 0.055);
    g.stroke();

    // 문
    var dw = drumW * 0.34, dh = drumH * 0.66;
    g.beginPath();
    g.moveTo(cx - dw / 2, by - s * 0.05);
    g.lineTo(cx - dw / 2, by - dh);
    g.quadraticCurveTo(cx, by - dh - dw * 0.42, cx + dw / 2, by - dh);
    g.lineTo(cx + dw / 2, by - s * 0.05);
    g.closePath();
    g.fillStyle = '#c98b4b';
    g.fill();
    g.strokeStyle = '#a06c36';
    g.lineWidth = Math.max(1, s * 0.04);
    g.stroke();

    // 창
    g.beginPath();
    g.arc(cx + drumW * 0.33, by - drumH * 0.62, s * 0.16, 0, 7);
    g.fillStyle = '#ffe28a';
    g.fill();
    g.strokeStyle = 'rgba(190,160,110,0.8)';
    g.lineWidth = Math.max(1, s * 0.035);
    g.stroke();

    // 다각형 지붕 판
    var topY = by - drumH;
    var plate = A.polyPoints(cx, topY, drumW * 0.56, n, sq, Math.PI / n);
    g.beginPath();
    g.moveTo(plate[0].x, plate[0].y);
    for (var i2 = 1; i2 < plate.length; i2++) g.lineTo(plate[i2].x, plate[i2].y);
    g.closePath();
    // 지붕 두께
    g.fillStyle = shade(rc, -0.30);
    g.fill();
    g.save();
    g.translate(0, -s * 0.14);
    g.beginPath();
    g.moveTo(plate[0].x, plate[0].y);
    for (var i3 = 1; i3 < plate.length; i3++) g.lineTo(plate[i3].x, plate[i3].y);
    g.closePath();
    g.fillStyle = rg;
    g.fill();
    g.strokeStyle = shade(rc, -0.22);
    g.lineWidth = Math.max(1.2, s * 0.05);
    g.stroke();
    // 안쪽 판
    var inner = A.polyPoints(cx, topY - s * 0.14, drumW * 0.34, n, sq, Math.PI / n);
    g.beginPath();
    g.moveTo(inner[0].x, inner[0].y);
    for (var i4 = 1; i4 < inner.length; i4++) g.lineTo(inner[i4].x, inner[i4].y);
    g.closePath();
    g.fillStyle = 'rgba(255,255,255,0.32)';
    g.fill();
    g.restore();

    // 깃발
    var poleH = s * 0.62;
    g.beginPath();
    g.moveTo(cx, topY - s * 0.16);
    g.lineTo(cx, topY - s * 0.16 - poleH);
    g.strokeStyle = '#b07a3e';
    g.lineWidth = Math.max(1.2, s * 0.05);
    g.stroke();
    g.beginPath();
    g.moveTo(cx, topY - s * 0.16 - poleH);
    g.lineTo(cx + s * 0.40, topY - s * 0.16 - poleH * 0.78);
    g.lineTo(cx, topY - s * 0.16 - poleH * 0.56);
    g.closePath();
    g.fillStyle = shade(rc, -0.1);
    g.fill();

    // 레벨 별
    if (pl.level > 0) {
      g.font = '900 ' + Math.max(8, s * 0.54) + 'px Pretendard, system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'alphabetic';
      g.strokeStyle = 'rgba(255,255,255,0.92)';
      g.lineWidth = 3;
      g.fillStyle = '#ffb302';
      var stars = new Array(pl.level + 1).join('★');
      var sy = topY - s * 0.16 - poleH - s * 0.22;
      g.strokeText(stars, cx, sy);
      g.fillText(stars, cx, sy);
    }

    if (near) {
      g.beginPath();
      g.ellipse(cx, by + s * 0.14, drumW * 0.72, drumW * 0.30, 0, 0, 7);
      g.strokeStyle = 'rgba(47,159,224,0.7)';
      g.lineWidth = 2.5;
      g.setLineDash([6, 5]);
      g.stroke();
      g.setLineDash([]);
    }
  }

  /* 탐조등이 향할 방향 — 사거리 안 가장 가까운 슬라임, 없으면 쉘터 쪽(안쪽) */
  function towerBaseAngle(pl) {
    var sqB = 0.62;
    var inward = Math.atan2((view.cy - pl.y) / sqB, view.cx - pl.x);
    var R = view.u * 0.78;
    var best = null, bd = 1e9;
    for (var i = 0; i < S.slimes.length; i++) {
      var s = S.slimes[i];
      var d = Math.hypot(s.x - pl.x, (s.y - pl.y) / sqB);
      if (d <= R * 1.05 && d < bd) { bd = d; best = s; }
    }
    if (best) return Math.atan2((best.y - pl.y) / sqB, best.x - pl.x);
    return inward;
  }
  function towerBeam(pl) {
    var base = (pl.towerAim == null) ? towerBaseAngle(pl) : pl.towerAim;
    return {
      sweep: base + Math.sin(S.t * 0.9 + (pl.beamPhase || 0)) * 0.14,
      half: (pl.towerDeg || 120) * Math.PI / 360,
      R: view.u * 0.78,
      sq: 0.62
    };
  }

  function drawTowers(g) {
    for (var i = 0; i < S.plots.length; i++) {
      var pl = S.plots[i];
      if (pl.kind !== 'tower' || !pl.built) continue;
      var beam = towerBeam(pl);
      var sweep = beam.sweep, half = beam.half, R = beam.R, sqB = beam.sq;
      var steps = Math.max(8, Math.round(half * 42));
      /* 탐조등·탑 그라디언트도 탑 위치·화면 크기가 바뀔 때만 다시 만든다 */
      var tgc = pl._tgc;
      if (!tgc || tgc.u !== view.u || tgc.x !== pl.x || tgc.y !== pl.y) {
        var ssg = g.createRadialGradient(pl.x, pl.y, 0, pl.x, pl.y, R);
        ssg.addColorStop(0, 'rgba(255,238,176,0.62)');
        ssg.addColorStop(0.45, 'rgba(255,214,102,0.30)');
        ssg.addColorStop(0.85, 'rgba(255,197,61,0.12)');
        ssg.addColorStop(1, 'rgba(255,197,61,0.02)');
        var hgt0 = view.u * 0.30;
        var ttg = g.createLinearGradient(0, pl.y - hgt0, 0, pl.y);
        ttg.addColorStop(0, '#ffe9a8'); ttg.addColorStop(1, '#e6b352');
        var llg = g.createRadialGradient(pl.x, pl.y - hgt0, 0, pl.x, pl.y - hgt0, view.u * 0.06);
        llg.addColorStop(0, '#fffbe0'); llg.addColorStop(1, 'rgba(255,197,61,0.2)');
        tgc = pl._tgc = { u: view.u, x: pl.x, y: pl.y, sg: ssg, tg: ttg, lg: llg };
      }
      var sg = tgc.sg;
      g.save();
      g.beginPath();
      g.moveTo(pl.x, pl.y);
      for (var k = 0; k <= steps; k++) {
        var aa = sweep - half + (2 * half) * k / steps;
        g.lineTo(pl.x + Math.cos(aa) * R, pl.y + Math.sin(aa) * R * sqB);
      }
      g.closePath();
      g.fillStyle = sg;
      g.fill();
      // 가장자리 아치
      g.beginPath();
      for (var k2 = 0; k2 <= steps; k2++) {
        var a2 = sweep - half + (2 * half) * k2 / steps;
        var px2 = pl.x + Math.cos(a2) * R * 0.98, py2 = pl.y + Math.sin(a2) * R * sqB * 0.98;
        if (k2 === 0) g.moveTo(px2, py2); else g.lineTo(px2, py2);
      }
      g.strokeStyle = 'rgba(255,196,40,0.55)';
      g.lineWidth = 2.6;
      g.stroke();
      // 스캔 라인
      g.beginPath();
      g.moveTo(pl.x, pl.y);
      g.lineTo(pl.x + Math.cos(sweep) * R, pl.y + Math.sin(sweep) * R * sqB);
      g.strokeStyle = 'rgba(255,246,200,0.85)';
      g.lineWidth = 3;
      g.stroke();
      g.restore();

      // 탑 몸체
      var bx = pl.x, by = pl.y;
      var hgt = view.u * 0.30;
      A.shadow(g, bx, by + 2, view.u * 0.09, view.u * 0.035, 0.24);
      g.save();
      g.beginPath();
      g.moveTo(bx, by - hgt);
      g.lineTo(bx + view.u * 0.085, by);
      g.lineTo(bx - view.u * 0.085, by);
      g.closePath();
      g.fillStyle = tgc.tg;
      g.fill();
      g.strokeStyle = '#c48d00';
      g.lineWidth = 2;
      g.stroke();
      // 랜턴
      g.beginPath();
      g.arc(bx, by - hgt - view.u * 0.015, view.u * 0.045, 0, 7);
      g.fillStyle = tgc.lg;
      g.fill();
      g.strokeStyle = '#e0a300';
      g.lineWidth = 1.6;
      g.stroke();
      g.restore();

      // 중심각 라벨 — 풀밭·플레이어 위에서도 읽히게 흰 테두리를 두른다
      g.save();
      g.font = '800 ' + Math.max(9, view.u * 0.045) + 'px Pretendard, system-ui, sans-serif';
      g.textAlign = 'center';
      g.lineJoin = 'round';
      g.lineWidth = Math.max(3, view.u * 0.017);
      g.strokeStyle = 'rgba(255,255,255,0.92)';
      var degLbl = '중심각 ' + (pl.towerDeg || 120) + '°';
      g.strokeText(degLbl, bx, by + view.u * 0.075);
      g.fillStyle = '#8a6100';
      g.fillText(degLbl, bx, by + view.u * 0.075);
      g.restore();
    }
  }

  function drawNode(g, n) {
    var bob = Math.sin(n.t * 2.4) * view.u * 0.018;
    var r = view.u * 0.052;
    var x = n.x, y = n.y + bob;
    A.shadow(g, x, n.y + r * 0.5, r * 0.8, r * 0.3, 0.22);
    var spr = A.nodeSprite(n.type);
    g.save();
    g.translate(x, y);
    if (n.type === 'wood') g.rotate(Math.sin(n.t) * 0.08);
    g.drawImage(spr, -r * 4, -r * 4, r * 8, r * 8);   /* 128px 스프라이트의 r=16px 기준 */
    g.restore();
  }

  function drawSlime(g, s) {
    var sq = 1 + Math.sin(s.wob) * 0.08;
    var hgt = view.u * 0.16 * s.scale * s.big;
    var wid = hgt * (A.spr.slime.ok ? A.spr.slime.w / A.spr.slime.h : 1.05);
    A.shadow(g, s.x, s.y, wid * 0.36, wid * 0.13, 0.24);
    g.save();
    g.translate(s.x, s.y);
    g.scale(1 / Math.sqrt(sq), sq);
    if (A.spr.slime.ok) {
      g.drawImage(A.spr.slime.im, -wid / 2, -hgt, wid, hgt);
    } else {
      g.beginPath();
      g.ellipse(0, -hgt / 2, wid / 2, hgt / 2, 0, 0, 7);
      g.fillStyle = '#8fe0b0';
      g.fill();
    }
    g.restore();
    if (s.hurt > 0) {
      g.save();
      g.globalAlpha = Math.min(0.7, s.hurt);
      g.beginPath();
      g.ellipse(s.x, s.y - hgt * 0.5, wid * 0.5, hgt * 0.55, 0, 0, 7);
      g.fillStyle = '#fff';
      g.fill();
      g.restore();
    }
    // 체력 점
    if (s.maxHp > 1) {
      var dw = wid * 0.16;
      for (var i = 0; i < s.maxHp; i++) {
        g.beginPath();
        g.arc(s.x - (s.maxHp - 1) * dw / 2 + i * dw, s.y - hgt - view.u * 0.02, Math.max(1.4, view.u * 0.008), 0, 7);
        g.fillStyle = i < s.hp ? '#e2576f' : 'rgba(255,255,255,0.75)';
        g.fill();
      }
    }
  }

  function drawBoss(g, b) {
    var hgt = view.u * 0.44 * (1 + Math.sin(b.t * 2) * 0.02);
    var wid = hgt * (A.spr.king.ok ? A.spr.king.w / A.spr.king.h : 1.08);
    A.shadow(g, b.x, b.y, wid * 0.38, wid * 0.15, 0.3);
    g.save();
    if (b.flash > 0) g.globalAlpha = 0.7 + 0.3 * Math.sin(b.t * 40);
    if (A.spr.king.ok) g.drawImage(A.spr.king.im, b.x - wid / 2, b.y - hgt, wid, hgt);
    else {
      g.beginPath(); g.ellipse(b.x, b.y - hgt / 2, wid / 2, hgt / 2, 0, 0, 7);
      g.fillStyle = '#9a6ad8'; g.fill();
    }
    g.restore();
  }

  function drawPlayer(g) {
    var p = S.player;
    var hgt = view.u * 0.30;
    var wid = hgt * (A.spr.builder.ok ? A.spr.builder.w / A.spr.builder.h : 0.55);
    var bob = Math.sin(p.walkT * 2) * view.u * 0.012;
    A.shadow(g, p.x, p.y, wid * 0.42, wid * 0.16, 0.26);
    g.save();
    g.translate(p.x, p.y - bob);
    var tilt = clamp(p.vx / (view.u * 1.4), -1, 1) * 0.06;
    g.rotate(tilt);
    if (p.face < 0) g.scale(-1, 1);
    if (A.spr.builder.ok) {
      g.drawImage(A.spr.builder.im, -wid / 2, -hgt, wid, hgt);
    } else {
      g.fillStyle = '#4bb8d8';
      A.roundRect(g, -wid * 0.3, -hgt, wid * 0.6, hgt, wid * 0.18);
      g.fill();
      g.beginPath();
      g.arc(0, -hgt - wid * 0.1, wid * 0.22, 0, 7);
      g.fillStyle = '#ffd9a8';
      g.fill();
    }
    g.restore();
    // 건설 중 망치 표시
    if (S.mission) {
      g.save();
      g.globalAlpha = 0.9;
      g.font = '900 ' + Math.max(9, view.u * 0.05) + 'px Pretendard, system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillStyle = '#8a6100';
      g.fillText('🔨', p.x, p.y - hgt - view.u * 0.02);
      g.restore();
    }
  }

  function drawJoystick(g) {
    var j = S.joy;
    if (!j.on || (!j.dx && !j.dy)) return;
    var maxR = Math.min(view.w, view.h) * 0.14;
    g.save();
    g.globalAlpha = 0.42;
    g.beginPath();
    g.arc(j.ox, j.oy, maxR, 0, 7);
    g.fillStyle = 'rgba(255,255,255,0.28)';
    g.fill();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 2;
    g.setLineDash([5, 5]);
    g.stroke();
    g.setLineDash([]);
    g.globalAlpha = 0.85;
    g.beginPath();
    g.arc(j.ox + j.dx * maxR, j.oy + j.dy * maxR, maxR * 0.40, 0, 7);
    var kg = g.createRadialGradient(j.ox + j.dx * maxR, j.oy + j.dy * maxR - maxR * 0.1, 0,
      j.ox + j.dx * maxR, j.oy + j.dy * maxR, maxR * 0.4);
    kg.addColorStop(0, '#fffdf2');
    kg.addColorStop(1, '#ffd166');
    g.fillStyle = kg;
    g.fill();
    g.strokeStyle = 'rgba(196,141,0,0.65)';
    g.lineWidth = 2;
    g.stroke();
    g.restore();
  }

  function drawFx(g) {
    // 빔
    S.beams.forEach(function (b) {
      var a = b.life / b.max;
      g.save();
      g.globalAlpha = a;
      g.strokeStyle = b.color || '#7fd8ff';
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(b.a.x, b.a.y - view.u * 0.1);
      g.lineTo(b.b.x, b.b.y - view.u * 0.03);
      g.stroke();
      g.beginPath();
      g.arc(b.b.x, b.b.y - view.u * 0.03, view.u * 0.03 * (1.4 - a), 0, 7);
      g.fillStyle = b.color || '#7fd8ff';
      g.fill();
      g.restore();
    });
    // 링
    S.rings.forEach(function (r) {
      var k = 1 - r.life / r.max;
      var rad = r.r0 + (r.r1 - r.r0) * k;
      g.save();
      g.globalAlpha = (1 - k) * 0.8;
      g.beginPath();
      g.ellipse(r.x, r.y, rad, rad * view.sq, 0, 0, 7);
      g.strokeStyle = r.color;
      g.lineWidth = 3;
      g.stroke();
      g.restore();
    });
    // 파티클
    S.parts.forEach(function (p) {
      var a = Math.max(0, p.life / p.max);
      g.globalAlpha = a;
      g.fillStyle = p.color;
      g.beginPath();
      g.arc(p.x, p.y, p.r, 0, 7);
      g.fill();
    });
    g.globalAlpha = 1;
    // 텍스트
    S.texts.forEach(function (t) {
      var a = Math.max(0, Math.min(1, t.life / t.max * 1.6));
      g.globalAlpha = a;
      g.font = '900 ' + t.size * (view.u / 190) + 'px Pretendard, "Noto Sans KR", system-ui, sans-serif';
      g.textAlign = 'center';
      g.lineWidth = 3;
      g.strokeStyle = 'rgba(255,255,255,0.9)';
      g.strokeText(t.txt, t.x, t.y);
      g.fillStyle = t.color;
      g.fillText(t.txt, t.x, t.y);
    });
    g.globalAlpha = 1;
  }

  /* ------------------------------------------------------------------ 유틸 */
  function korNum(n) {
    return ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구', '십'][n] || String(n);
  }
  function shade(hex, amt) {
    var c = hex.replace('#', '');
    var r = parseInt(c.substr(0, 2), 16), g = parseInt(c.substr(2, 2), 16), b = parseInt(c.substr(4, 2), 16);
    function f(v) { return Math.max(0, Math.min(255, Math.round(v + 255 * amt))); }
    return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
  }
  function hearts(n, ch) {
    var out = '';
    for (var i = 0; i < n; i++) out += ch;
    return out;
  }
  function lackMsg(c) {
    var s = '재료가 부족합니다 — ';
    if (c.star) s += '★' + c.star + ' ';
    if (c.wood) s += '🪵' + c.wood + ' ';
    if (c.gem) s += '💎' + c.gem;
    return s + ' 필요';
  }

  /* --------------------------------------------------------------- HUD 동기화 */
  function syncHud() {
    if (!S) return;
    el.res_star.textContent = S.res.star;
    el.res_wood.textContent = S.res.wood;
    el.res_gem.textContent = S.res.gem;
    var g = curStage().goal || {};
    var gr = builtRooms(), gt = builtTowers();
    var txt;
    if (mode === 'campaign') {
      /* 목표를 넘겨 지은 방(예: 3/2)이 분수처럼 보이지 않게 목표까지만 센다 */
      txt = Math.min(gr, g.rooms || 0) + '/' + (g.rooms || 0);
      if (g.towers) txt += ' · 탑' + Math.min(gt, g.towers) + '/' + g.towers;
      if (S.boss && S.boss.on) txt = '보스';
    } else {
      txt = gr + '채';
    }
    el.goal_room.textContent = txt;
    // 하트 — 타임어택은 하트 대신 시간이 깎이므로 표시하지 않는다
    if (mode === 'timeattack') {
      el.hud_hearts.innerHTML = '';
    } else {
      var hs = '';
      for (var i = 0; i < S.maxHp; i++) {
        hs += '<span class="h' + (i < S.hp ? '' : ' off') + '">♥</span>';
      }
      el.hud_hearts.innerHTML = hs;
    }
    el.hud_score.innerHTML = S.score + '<i>점</i>';
    if (mode === 'timeattack') {
      el.hud_time.classList.add('on');
      el.hud_time.textContent = Math.ceil(S.timeLeft) + '초';
      el.hud_time.classList.toggle('hot', S.timeLeft <= 10);
    } else {
      el.hud_time.classList.remove('on', 'hot');
      el.hud_time.textContent = '';
      el.timerbar.classList.remove('on');
    }
    /* HUD 줄 수가 바뀌면(점수·자원이 길어져 줄바꿈) 남은 높이로 캔버스를 다시 맞춘다 —
       그대로 두면 캔버스가 하단 조작 안내를 덮는다 */
    var hh = el.hud ? el.hud.offsetHeight : 0;
    if (hh) {
      if (S._hudH && hh !== S._hudH && screen === 'play') layout();
      S._hudH = hh;
    }
  }

  function syncSide() {
    if (!S) return;
    var st = curStage();
    if (mode === 'campaign') {
      el.side_guide_stage.textContent = st.badge + ' ' + st.name;
      el.side_guide.innerHTML = (st.guide || []).map(function (g) {
        return '<div class="pk-f"><span>' + esc(g[0]) + '</span><b>' + esc(g[1]) + '</b></div>';
      }).join('');
    } else {
      el.side_guide_stage.textContent = mode === 'timeattack' ? '⏱ 60초 타임어택' : '∞ 무한 확장';
      el.side_guide.innerHTML = [
        ['부채꼴 비율', '중심각 ÷ 360'],
        ['호의 길이', '2πr × 비율'],
        ['넓이', 'πr² × 비율'],
        ['대각선', 'n(n−3) ÷ 2']
      ].map(function (g) {
        return '<div class="pk-f"><span>' + esc(g[0]) + '</span><b>' + esc(g[1]) + '</b></div>';
      }).join('');
    }
    var sides = S.platform.sides;
    el.side_progress.innerHTML =
      '<div class="pk-prog-top"><b>' + sides + '</b><span>각형 쉘터</span></div>' +
      /* 스테이지 점은 캠페인에만 — 타임어택·무한에는 단계가 없다 */
      (mode === 'campaign' ? '<div class="pk-dots">' +
      stageList().map(function (s, i) {
        var cls = i < S.stageIdx ? 'done' : (i === S.stageIdx ? 'on' : '');
        return '<i class="' + cls + '"></i>';
      }).join('') + '</div>' : '') +
      '<div class="pk-stat"><span>지은 방</span><b>' + builtRooms() + '<small>채</small></b></div>' +
      '<div class="pk-stat"><span>감시탑</span><b>' + builtTowers() + '<small>기</small></b></div>' +
      '<div class="pk-stat"><span>한 내각</span><b>' + Math.round((sides - 2) * 180 / sides) + '<small>°</small></b></div>';
    /* '이번 판 기록'은 판(run) 전체 기준 — 리포트의 정답률·최고 콤보와 같은 값이어야 한다.
       R8: 전에는 이 스테이지 통계(S.stageStats·S.maxCombo)를 읽어, 다음 스테이지에
       들어가면 ①에서 세운 정답률·최고 콤보가 사이드 카드에서 0으로 사라졌다 */
    var rAcc = (run && run.attempts) ? Math.round(run.correct / run.attempts * 100) : 0;
    el.side_run.innerHTML =
      '<div class="pk-kv"><span>정답률</span><b>' + rAcc + '<small>%</small></b></div>' +
      '<div class="pk-kv"><span>연속 정답</span><b>' + S.combo + '</b></div>' +
      '<div class="pk-kv"><span>최고 콤보</span><b>' + runMaxCombo() + '</b></div>' +
      '<div class="pk-kv"><span>점수</span><b>' + S.score + '</b></div>';
    // 시설 도감
    el.side_facil.innerHTML = S.plots.map(function (p) {
      var state = p.built ? ('Lv.' + p.level) : '빈 터';
      /* 감시탑 두 기가 같은 '감시탑'으로만 보여 어느 쪽을 지었는지 알 수 없었다 — 자리 이름으로 구분 */
      var nm = p.kind === 'tower' ? (p.id === 't1' ? '오른쪽 감시탑' : '왼쪽 감시탑') : p.name;
      return '<div class="pk-f' + (p.built ? ' cur' : '') + '"><span>' + esc(nm) + '</span><b>' + state + '</b></div>';
    }).join('');
    var dots = '';
    for (var i = 0; i < stageCount(); i++) {
      dots += '<span class="pdot' + (i < S.stageIdx ? ' done' : (i === S.stageIdx ? ' on' : '')) + '"></span>';
    }
    el.hud_dots.innerHTML = dots;
    el.hud_badge.textContent = mode === 'campaign' ? st.badge : (mode === 'timeattack' ? '⏱' : '∞');
    el.hud_name.textContent = mode === 'campaign' ? st.name : (mode === 'timeattack' ? '60초 타임어택' : '무한 확장');
    if (el.hud_lv) {
      el.hud_lv.textContent = levelInfo().name;
      el.hud_lv.title = levelInfo().name + '(' + levelInfo().tag + ') — ' + diffNoteText();
      el.hud_lv.className = 'hud-lv lv' + level;
    }
    if (mode !== 'campaign') el.hud_dots.innerHTML = '';
  }

  function setPrompt() {
    if (!S) return;
    var txt;
    if (S.mission) {
      txt = S.mission.kind === 'boss' ? '슬라임 킹 — 정답을 골라 방어막을 발사하세요' : '정답을 고르면 방이 완성됩니다';
    } else if (mode === 'campaign') {
      var g = curStage().goal;
      txt = '<span class="pl">목표</span><span class="pm">방 ' + g.rooms + '곳' + (g.towers ? ' · 감시탑 ' + g.towers + '기' : '') + (g.boss ? ' · 보스 격퇴' : '') + ' — 빈 터에 서서 짓기</span>';
    } else if (mode === 'timeattack') {
      txt = '<span class="pl">남은 시간</span><span class="pm">' + Math.ceil(S.timeLeft) + '초 · 미션을 최대한 많이!</span>';
    } else {
      txt = '<span class="pl">무한 확장</span><span class="pm">슬라임을 막으며 쉘터를 키우세요</span>';
    }
    el.prompt.innerHTML = txt;
    lastPrompt = '';   /* 화면 전환·다시 시작 뒤 첫 프레임에 살아 있는 진행 문구로 반드시 덮어쓰게 */
  }

  var lastPrompt = '';
  function syncPromptLive() {
    if (!S) return;
    var t;
    if (S.mission) t = S.mission.kind === 'boss' ? '슬라임 킹 — 정답을 고르면 타격!'
      : (S.mission.kind === 'tower' ? '정답을 고르면 감시탑 탐조등이 그 각도로 열립니다'
        : (S.mission.kind === 'upgrade' ? '정답을 고르면 방이 업그레이드됩니다' : '정답을 고르면 방이 완성됩니다'));
    /* 보스전 — 질문 사이에 잠깐 비는 순간에도 '빈 터에 서기' 대신 보스 안내를 보여 준다 */
    else if (mode === 'campaign' && S.boss && S.boss.on && !S.boss.dying) t = '슬라임 킹 — 정답을 고르면 방어막을 발사!';
    else if (mode === 'campaign') {
      var g = curStage().goal;
      var near = nearestPlot();
      if (near && near.gauge > 0.02) t = '건설 중… 손을 떼지 말고 서 있으세요';
      else if (near && !near.armed) {
        /* 방금 지었거나 틀려서 잠긴 터 — 한 발 물러났다가 다시 서야 게이지가 찬다 */
        if (near.kind === 'tower') t = near.built ? '감시탑 가동 중 — 탐조등이 슬라임을 막아요' : '한 발 물러났다가 다시 서면 재도전!';
        else if (near.built) t = near.level >= 3 ? '방 Lv.3 — 최고 등급이에요' : '한 발 물러났다가 다시 서면 업그레이드!';
        else t = '한 발 물러났다가 다시 서면 재도전!';
      }
      else if (near && near.built) t = near.kind === 'tower' ? '감시탑 가동 중 — 탐조등이 슬라임을 막아요'
        : (near.level >= 3 ? '방 Lv.3 — 최고 등급이에요' : '한 번 더 서면 업그레이드');
      else if (near && near.kind === 'tower' && !towersOpen()) t = '감시탑은 4스테이지에서 열려요';
      /* 목표를 넘겨 지은 방·탑(예: 4스테이지에서 탑보다 방을 먼저 하나 더 지은 3/2)이
         분수처럼 보이지 않게 목표까지만 센다 — HUD 목표 알약·일시정지 요약과 같은 기준 */
      else t = '<span class="pl">목표</span> 방 ' + Math.min(builtRooms(), g.rooms || 0) + '/' + (g.rooms || 0) + (g.towers ? ' · 감시탑 ' + Math.min(builtTowers(), g.towers) + '/' + g.towers : '') + (g.boss ? ' · 보스' : '') + ' — 빈 터에 서기';
    } else if (mode === 'timeattack') {
      t = '<span class="pl">남은 시간</span> ' + Math.ceil(S.timeLeft) + '초';
    } else {
      t = '<span class="pl">무한 확장</span> · 방 ' + builtRooms() + '채';
    }
    if (t !== lastPrompt) { lastPrompt = t; el.prompt.innerHTML = t; }
    if (mode === 'timeattack') {
      el.hud_time.textContent = Math.ceil(S.timeLeft) + '초';
      el.hud_time.classList.toggle('hot', S.timeLeft <= 10);
      el.timerbar.classList.add('on');
      el.timerfill.style.transform = 'scaleX(' + clamp(S.timeLeft / 60, 0, 1) + ')';
      el.timerfill.classList.toggle('low', S.timeLeft <= 10);
    }
  }
  function nearestPlot() {
    var best = null, bd = 1e9;
    S.plots.forEach(function (p) {
      var d = Math.hypot(p.x - S.player.x, p.y - S.player.y);
      if (d < view.u * 0.32 && d < bd) { bd = d; best = p; }
    });
    return best;
  }

  /* ------------------------------------------------------------------ 종료 */
  function stageClear() {
    if (!S || S.phase === 'clear') return;
    S.phase = 'clear';
    S.timers = [];
    S.mission = null;
    el.mission.classList.remove('on');
    SFX.play('clear');
    S.score += 300 + S.hp * 40;
    carryScore = S.score;
    run.stages.push({
      badge: mode === 'campaign' ? curStage().badge : (mode === 'timeattack' ? '⏱' : '∞'),
      name: mode === 'campaign' ? curStage().name : (mode === 'timeattack' ? '60초 타임어택' : '무한 확장'),
      firstTry: S.stageStats.firstTry,
      total: S.stageStats.total,
      attempts: S.stageStats.attempts,
      correct: S.stageStats.correct
    });
    if (mode === 'campaign') {
      var lk = lvKey();
      save.stageLv[lk] = Math.max(save.stageLv[lk] || 0, Math.min(STAGE_MAX, S.stageIdx + 1));
      if (S.stageIdx + 1 >= stageCount()) { save.clearedLv[lk] = true; run.cleared = true; }
      flushMisses();
      if (run) run.carry = S.score;
      /* [R9] 클리어 시점의 누적 걸린 시간을 단계별로 남긴다 — 클리어 화면·인트로 체류는 activeMs에
         들어가지 않으므로 제외되고, '이 스테이지 다시'로 버린 시도는 snap의 activeMs로 되돌아간다 */
      run.elapsedMs = runElapsedMs();
      save.elapsedLv[lk] = Math.min(ELAPSED_CAP, run.elapsedMs);
      writeSave();
    }
    var last = mode === 'campaign' && S.stageIdx + 1 >= stageCount();
    /* [R9] 클리어 카드 정답률도 리포트·사이드와 같은 판(run) 전체 기준 — ②에서 한 번 틀리고
       깨면 클리어 100% vs 사이드·리포트 80%로 어긋났다 */
    var acc = (run && run.attempts) ? run.correct / run.attempts : (S.stageStats.attempts ? S.stageStats.correct / S.stageStats.attempts : 0);
    el.clear_badge.textContent = last ? '🏕️' : (mode === 'campaign' ? curStage().badge : '★');
    el.clear_title.textContent = last ? '쉘터 완성!' : '스테이지 클리어';
    el.clear_conc.innerHTML = last
      ? '정' + korNum(S.platform.sides) + '각형 쉘터가 완성됐어요. <b>다각형의 내각·외각·대각선</b>과 <b>부채꼴의 중심각</b>을 모두 손으로 확인했습니다.'
      : '방 ' + builtRooms() + '곳을 세우고 <b>정' + korNum(S.platform.sides) + '각형</b>까지 키웠어요.';
    el.clear_rows.innerHTML =
      '<div><span>점수</span><b>' + S.score + '</b></div>' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '<em>%</em></b></div>' +
      '<div><span>최고 콤보</span><b>' + runMaxCombo() + '</b></div>' +
      '<div><span>쉘터</span><b>정' + korNum(S.platform.sides) + '각형</b></div>';
    el.btn_clear_next.textContent = last ? '수업 리포트 →' : '다음 스테이지 →';
    el.btn_clear_next.dataset.last = last ? '1' : '0';
    el.btn_clear_report.style.display = last ? 'none' : '';
    show('clear');
    syncSide();
  }

  function endRun() {
    if (!S || S.phase === 'clear') return;   /* 시간 초과·피격이 겹쳐도 판정은 한 번만 */
    S.phase = 'clear';
    S.timers = [];
    S.mission = null;
    el.mission.classList.remove('on');
    SFX.play('clear');
    run.stages.push({
      badge: mode === 'timeattack' ? '⏱' : '∞',
      name: mode === 'timeattack' ? '60초 타임어택' : '무한 확장',
      firstTry: S.stageStats.firstTry,
      total: S.stageStats.total,
      attempts: S.stageStats.attempts,
      correct: S.stageStats.correct
    });
    run.elapsedMs = runElapsedMs();   /* activeMs는 초 단위 — 리포트는 ms 입력 */
    var isNew = writeFinalBest();
    renderReport();
    show('report');
    if (isNew) setTimeout(function () { SFX.play('record'); }, 420);
  }

  function gradeOf(acc, score) {
    if (mode === 'campaign') {
      if (acc >= 0.93) return 'S';
      if (acc >= 0.8) return 'A';
      if (acc >= 0.62) return 'B';
      return 'C';
    }
    if (score >= 2400) return 'S';
    if (score >= 1600) return 'A';
    if (score >= 900) return 'B';
    return 'C';
  }

  function bestOf(kind) {
    /* [R9] 0점으로 끝난 타임어택·무한도 첫 기록으로 저장되므로 숫자 점수(0 포함)가 있으면 기록이다 */
    if (kind === 'timeattack') return (save.timeattack && own(save.timeattack, 'score')) ? save.timeattack : null;
    if (kind === 'endless') return (save.endless && own(save.endless, 'score')) ? save.endless : null;
    var cb = curBest();
    return cb.score ? cb : null;
  }

  /* 오개념 집계 — 아직 세이브에 저장하지 않은 몫(run.missMark 기준)만 더한다.
     스테이지 클리어·최종 리포트 때만 저장하면, 판 도중 일시정지→나가기나
     타임어택·무한의 '처음부터 다시'로 판을 버릴 때 그때까지 틀린 오개념이 통째로 사라졌다.
     나갈 때·다시 시작할 때도 불러 주고, 바뀐 것이 있을 때만 저장한다(이중 집계 없음). */
  function flushMisses() {
    if (!run) return false;
    run.missMark = run.missMark || {};
    var changed = false;
    Object.keys(run.misses || {}).forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(D.codes, k)) return;
      var d = run.misses[k] - (run.missMark[k] || 0);
      if (d > 0) { save.misses[k] = (save.misses[k] || 0) + d; changed = true; }
      run.missMark[k] = run.misses[k];
    });
    if (changed) writeSave();
    return changed;
  }

  /* 모드별 최고 기록을 각자의 칸에만 기록 — 타임어택 점수가 캠페인 최고를 덮지 않게 */
  function writeFinalBest() {
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var score = S ? S.score : 0;
    var grade = gradeOf(acc, score);
    var isNew = false;
    if (run.mode === 'timeattack') {
      var hasTa = own(save.timeattack, 'score');
      if (!hasTa || score > (save.timeattack.score || 0)) {
        /* [R9] 0점 완주도 첫 기록으로 남긴다 — 타이틀·리포트가 '아직 기록 없음' 대신 0점 기록을 보여 주게(0점에는 등급 없음) */
        save.timeattack = (score > 0) ? { score: score, grade: grade, accuracy: acc } : { score: 0, accuracy: acc };
        isNew = score > 0;
      }
    } else if (run.mode === 'endless') {
      var hasEn = own(save.endless, 'score');
      if (!hasEn || score > (save.endless.score || 0)) {
        save.endless = { score: score };
        isNew = score > 0;
      }
    } else if (run.mode === 'campaign') {
      var cb = curBest();
      if (score > (cb.score || 0)) { save.bestLv[lvKey()] = { score: score, grade: grade, accuracy: acc }; isNew = score > 0; }
    }
    flushMisses();
    lastIsNew = isNew;
    writeSave();
    return isNew;
  }

  /* --------------------------------------------------------------- 리포트 */
  function renderReport() {
    if (!run) return;
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S ? S.score : 0);
    var misses = Object.keys(run.misses).map(function (k) {
      var c = D.codes[k] || { label: k, note: '' };
      return { code: k, count: run.misses[k], label: c.label, note: c.note };
    }).sort(function (a, b) { return b.count - a.count; }).slice(0, 3);
    var lastRow = run.stages.length ? run.stages[run.stages.length - 1] : null;
    var clearedLabel = run.cleared ? '⑤ 최종 방어까지'
      : (run.mode !== 'campaign' ? (run.mode === 'timeattack' ? '⏱ 60초 타임어택' : '∞ 무한 확장')
        : (lastRow ? lastRow.badge + ' ' + lastRow.name + '까지' : '기록 없음'));
    /* 5스테이지 완주 전 캠페인 리포트는 '수업 중간 리포트' — 클리어 화면의 '수업 리포트'로
       연 중간 리포트까지 '수업 마무리 리포트'라고 적어 완주한 것처럼 보였다 */
    var midReport = (run.mode === 'campaign' && !run.cleared);
    var teacher;
    if (!run.attempts) {
      teacher = '이번 판에는 미션을 풀지 않았어요. 빈 터에 서서 <b>방을 지어</b> 개념을 확인해 보세요.';
    } else if (misses.length) {
      var first = D.codes[misses[0].code];
      /* 여기는 글자를 미리 esc하지 않는다 — 공용 리포트 모듈(ArcadeReport의 rich 정제)이
         본문 전체를 한 번 이스케이프한 뒤 <b>·<em>·<small>만 되살린다. 여기서 esc까지 하면
         오개념 노트의 따옴표가 &quot; → &amp;quot;로 두 번 이스케이프돼 리포트에 '&quot;'가
         글자 그대로 보인다(c37b9b5 rich 정제 회귀). */
      teacher = '오늘은 <b>' + misses[0].label + '</b> 하나만 다시 짚어 주세요. ' + (first ? first.note : '');
    } else {
      teacher = midReport
        ? '지금까지 모든 미션을 한 번에 맞혔어요. 다음 스테이지에서도 <b>개념을 확인</b>하며 방을 이어 지어 보세요.'
        : '모든 미션을 한 번에 맞혔어요. <b>정다각형의 한 내각</b>을 학생에게 설명해 보게 하면 좋습니다.';
    }
    /* [R10] 0점으로 끝난 타임어택·무한은 등급이 없다 — 점수가 없는데 인증 카드·리포트 배지에
       'C' 등급이 찍혔다(저장 기록에는 R9부터 등급을 넣지 않았는데 화면만 남아 있었음) */
    var score = S ? S.score : 0;
    var noGrade = (run.mode !== 'campaign' && score <= 0);
    window.ArcadeReport.mount(el.report_mount, {
      title: run.mode === 'campaign' ? (midReport ? '수업 중간 리포트' : '수업 마무리 리포트') : (run.mode === 'timeattack' ? '60초 타임어택 리포트' : '무한 확장 리포트'),
      unitLabel: '6단원 · 평면도형의 성질',
      modeLabel: run.mode === 'campaign' ? ('쉘터 건설 모드 · ' + levelInfo().name + '(' + levelInfo().tag + ')') : (run.mode === 'timeattack' ? '타임어택 · ' + levelInfo().name : '무한 확장 · ' + levelInfo().name),
      grade: grade,
      accuracy: acc,
      clearedLabel: clearedLabel,
      firstTry: run.firstTry,
      totalRounds: run.total,
      elapsedMs: run.elapsedMs || runElapsedMs(),
      stages: run.stages,
      misses: misses,
      teacherLine: teacher,
      extra: [
        { label: '쉘터 바닥', value: '정' + korNum(S ? S.platform.sides : 4) + '각형' },
        { label: '지은 방', value: builtRooms() + '채' },
        { label: '감시탑', value: builtTowers() + '기' }
      ].concat(run.hints ? [{ label: '공식 힌트', value: run.hints + '회' }] : [])
    });
    if (noGrade) {
      /* 공용 report.js는 빈 등급을 'C'로 채우므로, 마운트 뒤 배지를 치운다(공용 파일은 그대로) */
      var gb = el.report_mount.querySelector('.grade-badge');
      if (gb) { gb.style.display = 'none'; gb.setAttribute('aria-hidden', 'true'); gb.textContent = ''; }
    }
    // 인증 카드
    var isNew = lastIsNew;
    var bb = bestOf(run.mode);
    /* [R9] 0점으로 끝난 타임어택·무한도 첫 기록으로 저장되므로(bestOf가 0점 기록을 돌려준다)
       '개인 최고 0점'·'타임어택 최고 0점'이 그대로 보이고, 등급만 noGrade로 감춘다 */
    var bestShown = bb ? Math.max(bb.score || 0, score) : score;
    el.report_cert.innerHTML =
      '<div class="cert' + (isNew ? ' has-new' : '') + '">' +
        (isNew ? '<span class="cert-new">NEW BEST</span>' : '') +
        '<div class="cert-top"><span>PICKLE ARCADE · UNIT 6</span><span>평면도형 쉘터</span></div>' +
        (noGrade
          ? '<div class="cert-grade" data-grade="-" aria-label="등급 없음">–</div>'
          : '<div class="cert-grade" data-grade="' + grade + '">' + grade + '</div>') +
        '<div class="cert-score">' + score + '<span>점</span></div>' +
        '<div class="cert-rows">' +
          '<div><span>정답률</span><b>' + Math.round(acc * 100) + '%</b></div>' +
          '<div><span>첫 시도 정답</span><b>' + run.firstTry + '/' + run.total + '</b></div>' +
          '<div><span>최고 콤보</span><b>' + runMaxCombo() + '</b></div>' +
        '</div>' +
        '<div class="cert-foot">' + new Date().toLocaleDateString('ko-KR') + ' · 이 기기에만 저장됨</div>' +
        '<div class="cert-best">' + ((bb || score > 0) ? '개인 최고 ' + bestShown + '점' : '아직 기록 없음') + '</div>' +
      '</div>';
    el.record_ribbon.classList.toggle('on', !!isNew);
    el.report_best.textContent = bb
      ? (run.mode === 'campaign'
        ? '최고 기록 ' + bb.score + '점 · ' + (bb.grade || '-') + '등급 · ' + levelInfo().name + ' 진행 ' + progStage() + '/' + stageCount()
        : (run.mode === 'timeattack' ? '타임어택 최고 ' : '무한 확장 최고 ') + bb.score + '점')
      : (score > 0
        ? '이 모드 첫 기록이에요 — 다음 판에서 최고 점수에 도전해 보세요.'
        : '아직 저장된 기록이 없어요 — 미션을 맞히거나 방을 지으면 점수가 기록돼요.');
    if (el.btn_report_stage) el.btn_report_stage.textContent = run.mode === 'campaign' ? (run.cleared ? '처음부터 다시 도전' : '이어서 짓기') : '모드 선택';
  }

  /* ---------------------------------------------------------------- 난이도 선택
     타이틀 칩에서만 바꿔요. 직접 고른 단계는 세이브(level·levelPicked)에 남고,
     기본 진입은 언제나 1단계(쉬움). */
  function diffNoteText() { return levelInfo().note; }
  function refreshDiffUI() {
    if (el.diff_pick) el.diff_pick.setAttribute('data-level', String(level));
    if (el.diff_btns) {
      el.diff_btns.forEach(function (b) {
        var on = +b.getAttribute('data-level') === level;
        b.classList.toggle('on', on);
        b.setAttribute('aria-checked', on ? 'true' : 'false');
        b.setAttribute('tabindex', on ? '0' : '-1');
      });
    }
    if (el.diff_note) el.diff_note.textContent = diffNoteText();
    if (el.hud_lv) {
      el.hud_lv.textContent = levelInfo().name;
      el.hud_lv.title = levelInfo().name + '(' + levelInfo().tag + ') — ' + diffNoteText();
      el.hud_lv.className = 'hud-lv lv' + level;
    }
  }
  function setLevel(next, quiet) {
    next = next === 2 ? 2 : 1;
    if (!quiet) { save.level = next; save.levelPicked = true; writeSave(); }
    if (next === level) { refreshDiffUI(); return; }
    level = next;
    refreshDiffUI();
    paintTitle();
    if (!quiet) toast(levelInfo().name + ' · ' + levelInfo().tag + ' — ' + diffNoteText());
  }

  /* --------------------------------------------------------------- 타이틀 */
  function paintTitle() {
    /* 팩트 줄 — 미션 수·예상 소요 시간은 지금 고른 난이도의 실제 문항 수·목표로 맞춘다 */
    if (el.fact_missions) {
      var qn = 0;
      stageList().forEach(function (st) { qn += st.quests.length; });
      el.fact_missions.textContent = stageCount() + '스테이지 · 미션 ' + qn;
    }
    if (el.fact_time) el.fact_time.textContent = level === 1 ? '약 10~15분' : '약 15~20분';
    var best = curBest().score ? curBest() : null;
    /* [R9] 0점으로 끝난 판도 기록으로 남으므로 숫자 점수(0 포함)가 있으면 표시한다 */
    var ta = (save.timeattack && own(save.timeattack, 'score')) ? save.timeattack : null;
    var en = (save.endless && own(save.endless, 'score')) ? save.endless : null;
    var parts = [];
    if (best) parts.push('최고 <b>' + best.score + '점</b> · ' + esc(best.grade || '-') + '등급');
    if (progStage() > 0) parts.push('진행 <b>' + progStage() + '/' + stageCount() + '</b>' + (progCleared() ? ' (완주)' : ''));
    if (ta) parts.push('타임어택 <b>' + ta.score + '점</b>');
    if (en) parts.push('무한 <b>' + en.score + '점</b>');
    el.title_best.innerHTML = parts.length ? levelInfo().name + ' 기록 · ' + parts.join(' · ') : '아직 기록이 없어요 — 첫 쉘터를 지어 보세요.';
    /* 두 버튼이 같은 일을 하지 않게: 큰 버튼=이어서(진행 단계), 보조=처음부터.
       난이도가 '1단계/2단계'라 진행 표시는 'N/5'로 써서 단계 이름과 섞이지 않게 한다. */
    var hasProgress = !progCleared() && progStage() > 0;
    var contIdx = Math.min(progStage(), stageCount() - 1);
    el.btn_start.innerHTML = (progCleared() ? '처음부터 다시 도전'
      : (hasProgress ? '이어서 짓기 · ' + (contIdx + 1) + '/' + stageCount() : '쉘터 짓기')) + ' <span class="k">Enter</span>';
    el.btn_continue.textContent = '처음부터 짓기';
    el.btn_continue.style.display = hasProgress ? '' : 'none';
  }
  function titleStartIdx() {
    if (progCleared()) return 0;
    return progStage() > 0 ? Math.min(progStage(), stageCount() - 1) : 0;
  }

  /* ------------------------------------------------------------------ 인트로 */
  function openIntro(idx, carry) {
    navAt = performance.now();
    idx = Math.max(0, Math.min(stageCount() - 1, idx || 0));
    var st = stageList()[idx];
    pendingCarry = Math.max(0, carry || 0);
    el.intro_step.textContent = (idx + 1) + ' / ' + stageCount();
    el.intro_dots.innerHTML = stageList().map(function (s, i) {
      return '<span class="idot' + (i < idx ? ' done' : (i === idx ? ' on' : '')) + '"></span>';
    }).join('');
    el.intro_badge.textContent = st.badge;
    el.intro_name.textContent = st.name;
    el.intro_concept.innerHTML = esc(st.concept);
    el.intro_text.innerHTML = st.text;
    el.intro_tip.innerHTML = st.tip;
    el.intro_rounds.textContent = levelInfo().name + '(' + levelInfo().tag + ') · 방 ' + st.goal.rooms + '곳' + (st.goal.towers ? ' · 감시탑 ' + st.goal.towers + '기' : '') + (st.goal.boss ? ' · 보스' : '') + ' · 3분';
    el.btn_intro_go.dataset.idx = String(idx);
    show('intro');
  }

  /* ---------------------------------------------------- 도움말·공식 (일시정지에서도) */
  var helpReturnFocus = null;
  function openHelp() {
    helpReturnFocus = document.activeElement;
    /* 도움말은 타이틀의 ? 버튼이나 플레이 중 일시정지에서 열린다. 타이틀에서 
       지난 판의 S·mode를 그대로 읽으면(리포트 → 모드 선택 → 타이틀, 스테이지 인트로 →
       나가기 등) 전 단원 공식 대신 지난 스테이지 공식이나 '60초 타임어택 · 전 단원 공식'이
       뜨므로, 지금 플레이 중일 때만 그 판의 스테이지·모드 문구를 쓴다. */
    var inPlay = (screen === 'play' && !!S);
    var st = (inPlay && mode === 'campaign') ? curStage() : null;
    var rows = st ? (st.guide || []) : [
      ['부채꼴의 비율', '중심각 ÷ 360'],
      ['호의 길이', '2πr × (중심각/360)'],
      ['부채꼴의 넓이', 'πr² × (중심각/360)'],
      ['대각선 총 개수', 'n(n−3) ÷ 2'],
      ['정n각형 한 외각', '360° ÷ n']
    ];
    if (el.help_guide_name) {
      el.help_guide_name.textContent = st ? (st.badge + ' ' + st.name + ' — ' + st.concept)
        : (!inPlay ? '전 단원 공식 모음'
          : (mode === 'timeattack' ? '60초 타임어택 · 전 단원 공식' : (mode === 'endless' ? '무한 확장 · 전 단원 공식' : '전 단원 공식 모음')));
    }
    if (el.help_level) el.help_level.textContent = levelInfo().name + '(' + levelInfo().tag + ')';
    if (el.help_guide) {
      el.help_guide.innerHTML = rows.map(function (g) {
        return '<div class="help-row"><span>' + esc(g[0]) + '</span><b>' + esc(g[1]) + '</b></div>';
      }).join('');
    }
    el.help.classList.add('on');
    syncModalInert();
    if (el.btn_help_close) { try { el.btn_help_close.focus(); } catch (eF) {} }
    SFX.play('click');
  }
  function closeHelp() {
    el.help.classList.remove('on');
    syncModalInert();
    /* 일시정지에서 열었으면 일시정지 카드로, 아니면 열기 전 버튼으로 포커스를 돌려준다 */
    if (el.pause && el.pause.classList.contains('on')) {
      try { if (el.btn_pause_help) el.btn_pause_help.focus(); } catch (eF) {}
    } else {
      var back = helpReturnFocus;
      try {
        if (back && back.focus && document.contains(back) && back.getClientRects().length) back.focus({ preventScroll: true });
        else if (el.btn_help_close) el.btn_help_close.blur();
      } catch (eF) {}
    }
    helpReturnFocus = null;
  }
  /* 모달(도움말·일시정지)이 떠 있을 때 Tab 포커스가 그 안에서만 돌게 한다.
     예전에는 Tab이 뒤 화면의 HUD·미션 카드 버튼으로 빠져나가,
     · 일시정지 중 포커스가 '건너뛰기'에 간 채 Enter를 누르면 멈춘 판인데도
       미션이 닫히고 점수·재출제 예약이 바뀌었고,
     · 일시정지에서 연 도움말 뒤로 포커스가 나가 '계속하기'·'나가기'가 눌려
       도움말을 보는 동안 게임이 다시 흐르거나 타이틀로 튕겼다. */
  function trapTab(container, e) {
    if (!container) return;
    var all = container.querySelectorAll('button, a[href], input, select, textarea, [tabindex]');
    var list = [];
    for (var i = 0; i < all.length; i++) {
      var n = all[i];
      if (n.disabled || n.getAttribute('tabindex') === '-1') continue;
      if (!n.getClientRects().length) continue;
      list.push(n);
    }
    if (!list.length) return;
    var cur = list.indexOf(document.activeElement);
    e.preventDefault();
    var next = e.shiftKey ? (cur <= 0 ? list.length - 1 : cur - 1) : (cur < 0 || cur === list.length - 1 ? 0 : cur + 1);
    try { list[next].focus(); } catch (ef) {}
  }

  /* ------------------------------------------------------------------ 입력 */
  function bindInput() {
    var wrap = el.wrap;
    wrap.addEventListener('pointerdown', function (e) {
      if (!S || S.phase !== 'run' || S.mission || S.collapsing) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;   /* 우클릭·중클릭 무시 */
      if (S.joy.on) return;   /* 멀티터치 — 이미 끌고 있는 손가락만 */
      if (e.target.closest && e.target.closest('.mission')) return;
      SFX.unlock();
      var r = wrap.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      S.joy.on = true; S.joy.id = e.pointerId;
      S.joy.ox = x; S.joy.oy = y; S.joy.dx = 0; S.joy.dy = 0; S.joy.moved = 0;
      S.player.target = null;
      try { wrap.setPointerCapture(e.pointerId); } catch (err) {}
    });
    wrap.addEventListener('pointermove', function (e) {
      if (!S || !S.joy.on || e.pointerId !== S.joy.id) return;
      var r = wrap.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      var dx = x - S.joy.ox, dy = y - S.joy.oy;
      var d = Math.hypot(dx, dy);
      S.joy.moved = Math.max(S.joy.moved, d);
      var maxR = Math.min(view.w, view.h) * 0.14;
      if (d > maxR) { dx = dx / d * maxR; dy = dy / d * maxR; d = maxR; }
      var dead = Math.min(view.w, view.h) * 0.02;
      if (d < dead) { S.joy.dx = 0; S.joy.dy = 0; }
      else { S.joy.dx = dx / maxR; S.joy.dy = dy / maxR; }
    });
    /* 포인터를 놓거나 취소됐을 때 조이스틱을 반드시 정리한다 — pointercancel·
       lostpointercapture 경로에서도 캡처가 남지 않게 직접 해제한다 */
    function resetPointer(e) {
      if (!S || !S.joy.on) return false;
      if (e.pointerId !== undefined && e.pointerId !== S.joy.id) return false;
      try { if (wrap.hasPointerCapture && wrap.hasPointerCapture(e.pointerId)) wrap.releasePointerCapture(e.pointerId); } catch (err) {}
      S.joy.on = false; S.joy.dx = 0; S.joy.dy = 0; S.joy.id = null;
      return true;
    }
    wrap.addEventListener('pointerup', function (e) {
      if (!S || !S.joy.on || e.pointerId !== S.joy.id) return;
      var wasTap = S.joy.moved < Math.min(view.w, view.h) * 0.025;
      resetPointer(e);
      if (wasTap && S.phase === 'run' && !S.mission && !S.collapsing) {
        var r = wrap.getBoundingClientRect();
        var x = (e.clientX || 0) - r.left, y = (e.clientY || 0) - r.top;
        if (x > 0 && y > 0) S.player.target = { x: clamp(x, 0, view.w), y: clamp(y, 0, view.h) };
      }
    });
    wrap.addEventListener('pointercancel', function (e) {
      /* 브라우저 제스처·창 전환으로 끊긴 포인터 — 탭 이동으로 취급하지 않는다 */
      resetPointer(e);
    });
    wrap.addEventListener('lostpointercapture', function (e) {
      if (S && S.joy.on && e.pointerId === S.joy.id) resetPointer(e);
    });

    document.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;   /* Ctrl+R 새로고침 등 브라우저 단축키를 가로채지 않는다 */
      var k = e.key.toLowerCase();
      if (e.repeat) return;   /* 키를 누르고 있을 때 Esc 일시정지가 오가거나 Enter가 화면을 건너뛰지 않게 */
      if (k === 'm') { toggleSound(); return; }
      if (el.help && el.help.classList.contains('on')) {
        if (k === 'tab') { trapTab(el.help, e); return; }
        if (k === 'escape') { e.preventDefault(); closeHelp(); }
        return;
      }
      /* 일시정지 창이 떠 있으면 Tab도 그 안의 버튼 사이에서만 돈다 */
      if (screen === 'play' && paused && el.pause && el.pause.classList.contains('on')) {
        if (k === 'tab') { trapTab(el.pause, e); return; }
      }
      /* 탭·클릭으로 보이는 버튼·링크에 포커스가 있으면 Enter를 그 버튼에 양보한다 —
         타이틀(난이도 칩·모드 카드)뿐 아니라 인트로('← 나가기')와 클리어 화면
         ('수업 리포트'·'아케이드 홈')에서도 Enter가 기본 동작(다음 단계)으로
         가로채지 않게. 화면이 바뀌며 숨은(display:none) 버튼에 남은 포커스는
         offsetParent가 null이라 걸러진다. */
      function focusedControl() {
        var a = document.activeElement;
        return !!(a && a !== document.body && a.offsetParent !== null && (a.tagName === 'BUTTON' || a.tagName === 'A'));
      }
      if (k === 'escape') {
        if (screen === 'play') {
          e.preventDefault();
          if (paused) setPaused(false);
          else if (canPause()) setPaused(true);
        } else if (screen === 'intro') { pendingNext = false; paintTitle(); show('title'); }
        return;
      }
      if (screen === 'title' && k === 'enter') {
        /* 탭·클릭으로 포커스된 버튼(난이도 칩·모드 카드 등)이 있으면 Enter를 그 버튼에 양보 */
        if (focusedControl()) return;
        e.preventDefault();
        if (!navGo()) return;
        openIntro(titleStartIdx(), 0); return;
      }
      if (screen === 'intro' && k === 'enter') {
        if (focusedControl()) return;   /* 포커스된 '← 나가기' 등은 그 버튼이 눌리게 */
        e.preventDefault();
        if (!navGo()) return;   /* 타이틀 Enter의 반동·연타로 인트로를 건너뛰지 않게 */
        var i = parseInt(el.btn_intro_go.dataset.idx, 10) || 0;
        if (pendingNext && run && run.mode === 'campaign') { pendingNext = false; run.carry = pendingCarry; startStage(i); }
        else newRun('campaign', i, pendingCarry);
        return;
      }
      /* 조작 안내의 'Enter 시작 · 다음' — 클리어 화면에서도 Enter로 다음 스테이지·리포트로 */
      if (screen === 'clear' && k === 'enter') {
        if (focusedControl()) return;   /* 포커스된 '수업 리포트'·'아케이드 홈'은 그 버튼이 눌리게 */
        e.preventDefault();
        if (!navGo()) return;
        if (el.btn_clear_next) el.btn_clear_next.click();
        return;
      }
      if (screen !== 'play' || !S || paused) return;
      if (S.collapsing) return;   /* 쉘터 붕괴 연출 뒤 재시작을 기다리는 동안 입력을 막는다 */
      if (S.mission) {
        var n = parseInt(k, 10);
        if (n >= 1 && n <= 4) { e.preventDefault(); answer(n - 1); }
        return;
      }
      if (k === 'arrowleft' || k === 'a') { S.keys.left = true; S.player.target = null; e.preventDefault(); }
      if (k === 'arrowright' || k === 'd') { S.keys.right = true; S.player.target = null; e.preventDefault(); }
      if (k === 'arrowup' || k === 'w') { S.keys.up = true; S.player.target = null; e.preventDefault(); }
      if (k === 'arrowdown' || k === 's') { S.keys.down = true; S.player.target = null; e.preventDefault(); }
    });
    document.addEventListener('keyup', function (e) {
      var k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') S && (S.keys.left = false);
      if (k === 'arrowright' || k === 'd') S && (S.keys.right = false);
      if (k === 'arrowup' || k === 'w') S && (S.keys.up = false);
      if (k === 'arrowdown' || k === 's') S && (S.keys.down = false);
    });
    /* 모달 inert 미지원 환경의 대체 가드 — 모달이 열려 있으면 포커스가 뒤 화면으로
       새지 않게 모달 안 첫 버튼으로 돌려보낸다 */
    document.addEventListener('focusin', function (e) {
      if (!modalOpen()) return;
      var ov = el.help.classList.contains('on') ? el.help
        : (el.pause && el.pause.classList.contains('on') ? el.pause : null);
      if (!ov || ov.contains(e.target)) return;
      var f = ov.querySelector('button:not([disabled])');
      if (f && f.focus && f.getClientRects().length) { try { f.focus({ preventScroll: true }); } catch (e2) {} }
    }, true);
  }

  function toggleSound() {
    var on = SFX.toggle();
    el.btn_sound.textContent = on ? '🔊' : '🔇';
    syncPauseSound();   /* 멈춤 카드의 효과음 버튼 문구도 M 키와 맞춘다 */
  }

  function exitToTitle() {
    /* 일시정지→나가기·인트로→나가기로 판을 버려도 그때까지 틀린 오개념은 기록실에 남긴다 */
    if (run) flushMisses();
    setPaused(false);
    S = null;
    pendingNext = false;
    el.mission.classList.remove('on');
    el.boss_tag.classList.remove('on');
    el.timerbar.classList.remove('on');
    document.body.classList.remove('fever');
    /* 피버·보스·타임어택 막판의 긴장 레이어를 끄고 나간다 — 타이틀 음악에 남지 않게 */
    if (SFX.tension) SFX.tension(false);
    paintTitle();
    show('title');
    try { if (el.btn_start) el.btn_start.focus({ preventScroll: true }); } catch (eF) {}
  }

  /* ------------------------------------------------------------------ 루프 */
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    if (screen === 'play' && S) {
      if (!paused) { update(dt); pausedDirty = true; }
      else if (pausedDirty) {
        /* 멈춘 화면은 한 번만 그린다 — 일시정지 중 매 프레임 렌더를 줄인다 */
        pausedDirty = false;
        render(0);
      }
    } else if (screen === 'title' && tctx && el.cv_title) {
      var w = el.cv_title._w || 320, h = el.cv_title._h || 320;
      A.drawTitle(tctx, w, h, ts / 1000);
    }
  }

  /* ------------------------------------------------------------------ 부트 */
  function boot() {
    loadSave();
    paintTitle();
    bindInput();

    el.btn_start.addEventListener('click', function () {
      SFX.unlock();
      pendingNext = false;
      openIntro(titleStartIdx(), 0);
    });
    el.btn_continue.addEventListener('click', function () { SFX.unlock(); pendingNext = false; openIntro(0, 0); });
    el.btn_timeattack.addEventListener('click', function () { SFX.unlock(); pendingNext = false; newRun('timeattack', 0); });
    el.btn_endless.addEventListener('click', function () { SFX.unlock(); pendingNext = false; newRun('endless', 0); });
    el.btn_reset.addEventListener('click', function () {
      if (!window.confirm('이 기기의 기록(최고 점수·진행 단계·오개념)을 모두 지울까요? 되돌릴 수 없어요.')) return;
      window.ArcadeSave.reset(KEY);
      loadSave(); paintTitle(); refreshDiffUI();
      toast('이 기기의 기록을 지웠어요');
    });
    /* 난이도 칩 — 클릭·키보드(←→ / Home / End) 둘 다 지원 */
    el.diff_btns = [].slice.call(document.querySelectorAll('#diff-pick .dp-chip'));
    el.diff_btns.forEach(function (b, i) {
      b.addEventListener('click', function (e) {
        SFX.unlock(); SFX.play('click'); setLevel(+b.getAttribute('data-level'));
        /* 마우스로 고른 뒤에는 포커스를 풀어 Enter가 바로 출발하도록 (키보드 선택은 포커스 유지) */
        if (e.detail > 0) b.blur();
      });
      b.addEventListener('keydown', function (e) {
        var j = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % el.diff_btns.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i + el.diff_btns.length - 1) % el.diff_btns.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = el.diff_btns.length - 1;
        if (j >= 0) {
          e.preventDefault();
          setLevel(+el.diff_btns[j].getAttribute('data-level'));
          el.diff_btns[j].focus();
        }
      });
    });
    refreshDiffUI();
    el.btn_intro_back.addEventListener('click', function () { pendingCarry = 0; exitToTitle(); });
    el.btn_intro_go.addEventListener('click', function () {
      var i = parseInt(el.btn_intro_go.dataset.idx, 10) || 0;
      /* 클리어 뒤 '다음 스테이지'는 같은 판(run)을 이어 간다 — 리포트가 전 단계를 합산한다 */
      if (pendingNext && run && run.mode === 'campaign') { pendingNext = false; run.carry = pendingCarry; startStage(i); return; }
      newRun('campaign', i, pendingCarry);
    });
    /* ✕ 는 바로 나가지 않고 일시정지 카드를 연다 */
    el.btn_home.addEventListener('click', function () { if (canPause()) setPaused(true); });
    if (el.btn_pause_resume) el.btn_pause_resume.addEventListener('click', function () { setPaused(false); });
    if (el.btn_pause_help) el.btn_pause_help.addEventListener('click', function () { openHelp(); });
    if (el.btn_pause_restart) el.btn_pause_restart.addEventListener('click', restartStage);
    if (el.btn_pause_quit) el.btn_pause_quit.addEventListener('click', function () { setPaused(false); exitToTitle(); });
    if (el.btn_pause_sound) el.btn_pause_sound.addEventListener('click', function () { toggleSound(); syncPauseSound(); if (SFX.enabled()) SFX.play('click'); });
    if (el.pause) el.pause.addEventListener('click', function (e) { if (e.target === el.pause) setPaused(false); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && canPause() && !paused) setPaused(true);
    });
    var sideFormula = document.getElementById('side-formula');
    if (sideFormula) sideFormula.addEventListener('toggle', function () {
      if (sideFormula.open && S) {
        S.hintUsed = (S.hintUsed || 0) + 1;
        if (run) run.hints = (run.hints || 0) + 1;   /* 리포트 '공식 힌트' 칸에 실제로 남긴다 */
        toast('공식 힌트 사용으로 기록됐어요');
      }
    });
    el.m_skip.addEventListener('click', function (e) {
      e.stopPropagation();
      var m = S && S.mission;
      if (!m || m.locked || paused || S.collapsing) return;   /* 일시정지 중·이미 답을 골랐으면 무시 — 멈춘 판의 판정을 바꾸지 않는다 */
      /* 스킵 벌점: 점수 차감 + 콤보 초기화 + 오개념 재출제 예약 (무벌점 회피 방지) */
      S.score = Math.max(0, S.score - 50);
      S.combo = 0;
      queueRetry(m.quest);
      toast('건너뛰기 −50점 · 비슷한 문제가 다시 나와요');
      el.mission.classList.remove('on');
      S.mission = null; S.phase = 'run';
      /* 닫은 터는 잠깐 잠그고, 보스전은 몇 초 뒤 다시 물어본다 */
      if (m.plot >= 0) { S.plots[m.plot].gauge = 0; S.plots[m.plot].armed = false; }
      if (m.kind === 'boss') bossRetry(900);
      setPrompt();
      syncHud();   /* 건너뛰기 −50점을 HUD 점수에도 바로 반영 */
      syncSide();
    });
    /* 채점 뒤에는 카드를 탭해 바로 넘어간다 (읽고 나서 기다리지 않게).
       다만 답을 고른 손가락을 떼는 순간의 클릭은 무시 — 피드백이 보이기도 전에 닫히지 않게 */
    el.mission.addEventListener('click', function (e) {
      var m = S && S.mission;
      if (!m || !m.locked || S.collapsing) return;
      if (Date.now() - (m.answeredAt || 0) < 350) return;
      e.stopPropagation();
      closeMission(m.result === true);
    });
    el.btn_clear_next.addEventListener('click', function () {
      /* 클리어 화면에서만 동작 — '다음' 연타로 스테이지를 건너뛰지 않게 */
      var on = document.querySelector('.screen.on');
      if (on && on.dataset.screen !== 'clear') return;
      if (el.btn_clear_next.dataset.last === '1') {
        run.elapsedMs = runElapsedMs();
        writeFinalBest();
        renderReport();
        show('report');
      } else {
        /* 다음 스테이지도 개념 카드를 보고 시작한다 (점수·기록은 이어짐) */
        pendingNext = true;
        openIntro(S.stageIdx + 1, carryScore);
      }
    });
    el.btn_clear_report.addEventListener('click', function () {
      run.elapsedMs = runElapsedMs();
      writeFinalBest(); renderReport(); show('report');
    });
    el.btn_clear_home.addEventListener('click', function () { window.location.href = '../'; });
    el.btn_report_again.addEventListener('click', function () {
      var m = run ? run.mode : 'campaign';
      newRun(m, 0);
    });
    el.btn_report_stage.addEventListener('click', function () {
      /* R8: 중간 리포트의 '이어서 짓기'는 같은 판(run)을 그대로 이어 간다.
         전에는 새 run을 열어, 이어하기 뒤 리포트의 점수·첫 시도 정답·걸린 시간이
         앞 구간을 버리고 이어서 한 구간만으로 다시 세어졌다(① 완주 뒤 ②~⑤를 이으면
         걸린 시간 8초+39초가 39초로, 16/16이 14/14로 표시). */
      if (mode === 'campaign' && run && run.mode === 'campaign' && !run.cleared && S) {
        pendingNext = true;
        openIntro(Math.min(progStage(), stageCount() - 1), carryScore || S.score || 0);
        return;
      }
      pendingNext = false;
      if (mode === 'campaign') openIntro((run && run.cleared) ? 0 : Math.min(progStage(), stageCount() - 1), 0);
      else exitToTitle();   /* 모드 선택 — 끝난 판의 S를 남기지 않고 타이틀로 */
    });
    el.btn_report_home.addEventListener('click', function () { window.location.href = '../'; });
    el.btn_sound.addEventListener('click', toggleSound);
    el.btn_how.addEventListener('click', function () { openHelp(); });
    el.btn_help_close.addEventListener('click', function () { closeHelp(); });
    /* HTML 버튼 클릭 효과음 — 캔버스 밖 버튼도 누른 느낌이 나게 */
    ['btn_start', 'btn_continue', 'btn_timeattack', 'btn_endless', 'btn_intro_go', 'btn_intro_back',
      'btn_clear_next', 'btn_clear_report', 'btn_report_again', 'btn_report_stage', 'btn_reset',
      'btn_help_close', 'btn_pause_quit', 'm_skip'].forEach(function (k) {
      var b = el[k];
      if (b) b.addEventListener('click', function () { SFX.unlock(); SFX.play('click'); });
    });
    el.help.addEventListener('click', function (e) { if (e.target === el.help) closeHelp(); });

    el.btn_sound.textContent = SFX.enabled() ? '🔊' : '🔇';
    /* 첫 로드 타이틀 화면도 배경음을 준비 — 제스처 전이라 소리는 첫 터치·키 입력에서 깨어난다 */
    if (SFX.music) SFX.music('title');

    /* 창이 비활성화되면(Alt+Tab) keyup을 놓칠 수 있어 눌린 이동 키를 비운다 */
    window.addEventListener('blur', function () { if (S) S.keys = {}; });

    /* 화면 회전·창 크기 변경 직후에는 미디어쿼리·flex 높이가 몇 프레임에 걸쳐
       정해져 캔버스가 몇 px 작게 잡힐 수 있다 — 다음 프레임과 잠시 뒤에 한 번 더
       맞춰 캔버스 높이가 남은 공간을 정확히 채우게 한다. */
    function relayoutSoon() {
      if (screen !== 'play') return;
      layout();
      requestAnimationFrame(function () { if (screen === 'play') layout(); });
      [120, 360].forEach(function (ms) {
        setTimeout(function () { if (screen === 'play') layout(); }, ms);
      });
    }
    window.addEventListener('resize', function () {
      if (screen === 'play') relayoutSoon();
      else if (screen === 'title') {
        sizeTitle();
        requestAnimationFrame(sizeTitle);
      }
    });
    window.addEventListener('orientationchange', function () {
      setTimeout(function () {
        if (screen === 'play') relayoutSoon();
      }, 260);
    });

    sizeTitle();
    requestAnimationFrame(frame);

    /* 테스트·검수용 디버그 API — 로컬(localhost·file:)에서 ?dev=1 일 때만 노출(정답 반환 치트 차단) */
    var isLocal = false;
    try { isLocal = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) || window.location.protocol === 'file:'; } catch (e) {}
    if (isLocal && /[?&]dev=1(?:&|$)/.test(window.location.search)) window.PickleUnit6 = {
      start: function (m, idx) { SFX.unlock(); newRun(m || 'campaign', idx || 0); },
      intro: openIntro,
      state: function () {
        if (!S) return null;
        return {
          mode: mode, phase: S.phase, t: S.t, score: S.score, combo: S.combo, hp: S.hp,
          timeLeft: S.timeLeft, res: JSON.parse(JSON.stringify(S.res)),
          sides: S.platform.sides, rooms: builtRooms(), towers: builtTowers(),
          slimes: S.slimes.length, nodes: S.nodes.length,
          nodeList: S.nodes.map(function (n) { return { x: Math.round(n.x), y: Math.round(n.y), t: n.type }; }),
          mission: S.mission ? { q: S.mission.quest.q, kind: S.mission.kind, a: S.mission.order.indexOf(S.mission.quest.a) } : null,
          boss: S.boss ? { hp: S.boss.hp, on: !!S.boss.on } : null,
          player: { x: Math.round(S.player.x), y: Math.round(S.player.y) },
          joy: { on: !!S.joy.on, id: S.joy.id == null ? null : S.joy.id, moved: Math.round(S.joy.moved || 0) },
          target: S.player.target ? { x: Math.round(S.player.target.x), y: Math.round(S.player.target.y) } : null,
          plots: S.plots.map(function (p) { return { id: p.id, x: Math.round(p.x), y: Math.round(p.y), built: p.built, lv: p.level, g: p.gauge }; }),
          towerAim: S.plots.map(function (p) { return p.kind === 'tower' ? { deg: p.towerDeg || 0, aim: (p.towerAim == null ? null : Math.round(p.towerAim * 180 / Math.PI)) } : null; }),
          stats: { a: S.stageStats.attempts, c: S.stageStats.correct, ft: S.stageStats.firstTry, tt: S.stageStats.total }
        };
      },
      answerAt: function (i) { answer(i); },
      answerCorrect: function () { var m = S && S.mission; if (!m) return false; answer(m.order.indexOf(m.quest.a)); return true; },
      answerWrong: function () {
        var m = S && S.mission; if (!m) return false;
        for (var i = 0; i < 4; i++) if (m.order[i] !== m.quest.a) { answer(i); return true; }
        return false;
      },
      grant: function (t, n) { if (!S) return; S.res[t] = (S.res[t] || 0) + (n || 5); syncHud(); },
      teleport: function (i) { if (!S) return; var p = S.plots[i]; S.player.x = p.x; S.player.y = p.y; },
      plotAt: function (i) { return S && S.plots[i]; },
      hurt: function (n) { if (!S) return; for (var i = 0; i < (n || 1); i++) hurtBase(); },
      layout: layout,
      pause: setPaused,
      paused: function () { return paused; },
      level: function () { return level; },
      levelInfo: function () { return levelInfo(); },
      setLevel: setLevel,
      stages: function () { return stageList(); },
      view: view
    };
  }

  /* 허브의 '바로 도전' 카드: ?mode=ta / ?mode=endless 로 들어오면 그 모드로 바로 시작 */
  function startFromQuery() {
    var m = '', lvq = 0, idx = 0;
    try {
      var q = new URLSearchParams(window.location.search);
      m = (q.get('mode') || '').toLowerCase();
      lvq = parseInt(q.get('level') || '0', 10) || 0;
      idx = parseInt(q.get('stage') || '0', 10) || 0;
    } catch (e) { m = ''; }
    if (lvq === 1 || lvq === 2) setLevel(lvq, true);
    if (m === 'ta' || m === 'timeattack') { newRun('timeattack', 0); }
    else if (m === 'endless') { newRun('endless', 0); }
    else if (idx > 0) { openIntro(clamp(idx - 1, 0, stageCount() - 1), 0); }
  }
  function bootAll() { boot(); startFromQuery(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAll);
  else bootAll();
})();
