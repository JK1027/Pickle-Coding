/* ==========================================================================
   arcade/g2/unit1-decimal/js/engine.js — 「소수 검수 컨베이어」 엔진
   중2 수학 Ⅰ단원 · 유리수와 순환소수
   · 벨트 위 분수 카드를 스캔해 유한/순환 칸에 던진다 (판정)
   · 소수 표기의 되풀이 자리에 점을 찍는다 (순환마디)
   · 9·90·99 카드로 순환소수를 분수로 조립한다 (분수)
   · 보스: 섞인 판정 · 실수 1회당 라인 1칸 손실
   ========================================================================== */
(function () {
  'use strict';

  var D = window.ARC1, A = window.Art1, SFX = window.SFX1;
  var KEY = window.ArcadeSave.key(D.unit, D.gameId);
  var SAVE_VERSION = 1;
  /* 60초 타임어택 시작 유예 — 시작하자마자 60초가 깎이면 화면 전환·스테이지 배너·
     첫 문제를 읽는 동안 1초 이상을 그냥 잃는다. 형제 단원과 같은 1.55초,
     모션 줄이기 설정이면 0.95초. 유예 동안에는 60초로 보이고 시계는 멈춰 있다. */
  var TA_GRACE = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 0.95 : 1.55;
  var REDUCED_MOTION = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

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
    'report-mount', 'report-cert', 'report-best', 'record-ribbon', 'btn-report-again', 'btn-report-stage',
    'btn-report-home', 'records-mount', 'btn-records-back', 'btn-records-campaign', 'btn-records-ta',
    'btn-records-clear', 'diff-pick', 'diff-note', 'hud-lv', 'help-level'].forEach(function (k) { el[k.replace(/-/g, '_')] = $(k); });

  var ctx = el.cv.getContext('2d');
  var tctx = el.cv_title ? el.cv_title.getContext('2d') : null;

  var screen = 'title';
  var mode = 'campaign';
  var S = null, run = null, B = null;
  var level = 1;   /* 지금 고른 난이도 — 1단계(쉬움, 기본) / 2단계(도전, 기존) */
  function defaultSave() {
    return {
      version: SAVE_VERSION, level: 1, levelPicked: false, stage: 0, cleared: false,
      stageBy: {}, clearedBy: {}, plays: 0,
      bestLv: { 1: {}, 2: {} }, stageBestLv: { 1: {}, 2: {} },
      ta: {}, endless: {}, challenge: {}, misses: {},
      /* [R9] 단계별 누적 플레이 시간(ms) — 이어하기로 돌아와도 앞서 깬 스테이지의 걸린 시간까지 합친다 */
      elapsedLv: { 1: 0, 2: 0 }, updatedAt: ''
    };
  }
  /* 단계별 최고 기록 — 수업 모드 최고(bestLv)와 스테이지별 최고(stageBestLv)를 1·2단계로 나눠 쌓는다.
     1단계(쉬움) 기록이 2단계(도전) 최고를 덮지 않게. */
  function lvKey() { return level === 2 ? '2' : '1'; }
  function curBest() { return (save.bestLv && save.bestLv[lvKey()]) || {}; }
  function otherBest() { return (save.bestLv && save.bestLv[lvKey() === '1' ? '2' : '1']) || {}; }
  function curStageBest() {
    if (!save.stageBestLv) save.stageBestLv = { 1: {}, 2: {} };
    return save.stageBestLv[lvKey()] || (save.stageBestLv[lvKey()] = {});
  }
  /* 단계별 진행 — 1단계에서 3스테이지까지 깼어도 2단계는 자기 위치부터 이어서 시작한다 */
  function savedStageFor(lv) {
    var n = parseInt(save.stageBy && save.stageBy[lv], 10) || 0;
    return Math.max(0, Math.min(D.stages.length, n));
  }
  function savedClearedFor(lv) { return !!(save.clearedBy && save.clearedBy[lv]); }
  function resumeIdx() {
    var n = savedStageFor(level);
    return n >= D.stages.length ? 0 : n;
  }
  var save = defaultSave();
  var view = { w: 360, h: 620, dpr: 1, tall: true };
  var lastTs = 0;

  /* ------------------------------------------------------------------ save */
  function isPlain(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  /* 손상·옛 저장값 정제 — 저장값 안의 문자열이 제목·기록실 innerHTML로 들어가 태그·이벤트로
     해석되거나(저장값 XSS) 'undefined점'·'<img>등급' 같은 글자가 찍히지 않게
     숫자는 숫자로, 등급은 S/A/B/C만, 시각은 ISO만 남기고 나머지는 버린다. */
  /* 손상 저장값 상한 — 20자리 점수('99999999999999999999')가 제목·기록실에 그대로 찍혀
     한 줄을 넘치게 하지 않게 숫자 필드를 7자리(형제 단원과 같은 9999999)로 자른다 */
  var NUM_CAP = 9999999, SOLVED_CAP = 9999, MISS_CAP = 9999, ELAPSED_CAP = 21600000; /* ELAPSED_CAP = 6시간(ms) */
  /* [R9] 저장값은 자기 키(hasOwnProperty)만 읽는다 — '__proto__'·'constructor'·'hasOwnProperty'·
     'toString'·'valueOf' 같은 열쇠가 섞여도 진행·기록·오개념으로 새지 않게 */
  function own(o, k) { return !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k); }
  /* 숫자로 읽히는 값(숫자·숫자 문자열)만 수로 본다 — true/배열/객체/'12abc'는 버린다 */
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
  /* 키 순서와 무관한 비교용 문자열 — 정제 결과가 저장된 원본과 같은지(즉시 재저장 필요 여부) 판단 */
  function stableStr(v) {
    if (v === undefined) return 'null';
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(stableStr).join(',') + ']';
    return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + stableStr(v[k]); }).join(',') + '}';
  }
  function toNum(v) {
    var n = numOf(v);
    return (n === n && n > 0) ? Math.min(Math.floor(n), NUM_CAP) : 0;
  }
  function toRate(v) {
    var n = numOf(v);
    if (n !== n || n <= 0) return 0;
    if (n <= 1) return n;
    return n <= 100 ? n / 100 : 1;
  }
  function toGrade(v) { return (typeof v === 'string' && /^[SABC]$/.test(v)) ? v : ''; }
  function cleanBest(o) {
    if (!isPlain(o)) return {};
    var sc = toNum(own(o, 'score') ? o.score : NaN);
    if (!sc) return {};
    return { score: sc, grade: toGrade(own(o, 'grade') ? o.grade : ''), accuracy: toRate(own(o, 'accuracy') ? o.accuracy : 0) };
  }
  function cleanStageBest(o) {
    var out = {};
    if (!isPlain(o)) return out;
    Object.keys(o).forEach(function (k) {
      /* R10: '1abc'·' 1'처럼 parseInt가 숫자로 읽어 버리는 열쇠가 다른 칸을 덮어쓰지 않게 숫자 열쇠만 */
      if (!/^\d+$/.test(k)) return;
      var i = parseInt(k, 10);
      if (!(i >= 0 && i < D.stages.length)) return;
      var b = o[k];
      if (!isPlain(b)) return;
      var sc = toNum(own(b, 'score') ? b.score : NaN);
      if (sc) out[i] = { score: sc, grade: toGrade(own(b, 'grade') ? b.grade : '') };
    });
    return out;
  }
  function cleanStageBy(o) {
    var out = {};
    if (!isPlain(o)) return out;
    ['1', '2'].forEach(function (k) {
      var n = numOf(own(o, k) ? o[k] : NaN);
      if (n === n && n > 0) out[k] = Math.min(D.stages.length, Math.floor(n));
    });
    return out;
  }
  function cleanMisses(o) {
    var out = {};
    if (!isPlain(o)) return out;
    Object.keys(o).forEach(function (k) {
      /* 아는 오개념 코드만 남긴다 — 손상된 'constructor'·'__proto__'·'hasOwnProperty'·'toString'·
         'valueOf' 열쇠가 기록실에서 빈 이름의 오개념 줄로 보이거나 프로토타입을 건드리지 않게 */
      if (!Object.prototype.hasOwnProperty.call(D.codes, k)) return;
      var n = capInt(o[k], MISS_CAP);
      if (n) out[k] = n;
    });
    return out;
  }
  function cleanMode(o, kind) {
    if (!isPlain(o)) return {};
    var sc = numOf(own(o, 'score') ? o.score : NaN);
    /* 음수·문자('abc') 점수는 손상값으로 보고 기록 자체를 버린다 — 0점 완주 기록은 score:0으로 남는다 */
    if (!(sc >= 0)) return {};
    var out = { score: Math.min(NUM_CAP, Math.floor(sc)) };
    if (kind === 'ta') {
      /* 0점 완주에는 등급이 없다 — 점수가 있을 때만 S/A/B/C */
      var g = toGrade(own(o, 'grade') ? o.grade : '');
      if (out.score > 0 && g) out.grade = g;
      var ac = numOf(own(o, 'accuracy') ? o.accuracy : NaN);
      if (ac === ac) out.accuracy = Math.max(0, Math.min(1, ac));
      out.solved = capInt(own(o, 'solved') ? o.solved : 0, SOLVED_CAP);
    } else {
      out.solved = capInt(own(o, 'solved') ? o.solved : 0, SOLVED_CAP);
    }
    return out;
  }
  function loadSave() {
    /* R10: 저장값이 아예 없던 첫 방문(rawStr === null)과 빈 문자열('')·깨진 JSON처럼
       읽지 못한 손상값을 구분한다 — 종전에는 ''도 rawStr이 빈 값이라 아래 재저장 조건에
       걸리지 않아 손상값이 저장소에 그대로 남았다 */
    var raw = null, rawStr = null;
    try { rawStr = window.localStorage.getItem(KEY); } catch (e0) { rawStr = null; }
    try { raw = window.ArcadeSave.read(KEY, null); } catch (e1) { raw = null; } /* 저장소가 깨져도 부트는 계속 */
    save = defaultSave();
    /* 이 단원은 공용 merge를 쓰지 않고 원본 JSON을 직접 읽는다(기본값에 null 체크포인트가 없다).
       그래도 저장값이 배열·문자열 등 모양이 어긋나면 기본값으로 되돌리고, 객체여야 할 칸은
       빈 객체로 대체해 예전·손상 저장에서도 기록실·리포트가 깨지지 않게 한다. */
    if (isPlain(raw)) {
      var lvRaw = (own(raw, 'level') && raw.level === 2) ? 2 : 1;
      var rawStageBy = (own(raw, 'stageBy') && isPlain(raw.stageBy)) ? raw.stageBy : null;
      var rawClearedBy = (own(raw, 'clearedBy') && isPlain(raw.clearedBy)) ? raw.clearedBy : null;
      var stageBy = cleanStageBy(rawStageBy);
      var clearedBy = {};
      if (rawClearedBy) ['1', '2'].forEach(function (k) { if (own(rawClearedBy, k) && rawClearedBy[k] === true) clearedBy[k] = true; });
      /* 옛 저장(단계 구분 없음)은 그 단계의 진행으로 옮긴다 */
      var rawStage = Math.min(D.stages.length, capInt(own(raw, 'stage') ? raw.stage : 0, D.stages.length));
      if (!rawStageBy && rawStage > 0) stageBy[lvRaw] = rawStage;
      if (!rawClearedBy && own(raw, 'cleared') && raw.cleared === true) clearedBy[lvRaw] = true;
      /* 완주 기록(clearedBy)이 있는 단계는 진행도도 5/5로 맞춰 둔다 — 옛 저장의 요약값이
         서로 어긋나 '진행 4/5 (완주)'처럼 보이던 것을 막는다 */
      ['1', '2'].forEach(function (k) { if (clearedBy[k] && (stageBy[k] || 0) < D.stages.length) stageBy[k] = D.stages.length; });
      /* 1·2단계 최고 기록 분리(bestLv·stageBestLv) — 예전 저장(단계 구분 없는 best·stageBest)은
         그때 골라 둔 단계의 기록으로 옮긴다. */
      var hadBestLv = own(raw, 'bestLv') && isPlain(raw.bestLv);
      var hadStageBestLv = own(raw, 'stageBestLv') && isPlain(raw.stageBestLv);
      var bestLv = hadBestLv ? raw.bestLv : null;
      var stageBestLv = hadStageBestLv ? raw.stageBestLv : null;
      var bestClean = { 1: cleanBest(bestLv && own(bestLv, '1') ? bestLv['1'] : null), 2: cleanBest(bestLv && own(bestLv, '2') ? bestLv['2'] : null) };
      var sbClean = { 1: cleanStageBest(stageBestLv && own(stageBestLv, '1') ? stageBestLv['1'] : null), 2: cleanStageBest(stageBestLv && own(stageBestLv, '2') ? stageBestLv['2'] : null) };
      if (!hadBestLv) bestClean[lvRaw] = cleanBest(own(raw, 'best') ? raw.best : null);
      if (!hadStageBestLv) sbClean[lvRaw] = cleanStageBest(own(raw, 'stageBest') ? raw.stageBest : null);
      var taRaw = (own(raw, 'ta') && isPlain(raw.ta)) ? raw.ta : ((own(raw, 'timeattack') && isPlain(raw.timeattack)) ? raw.timeattack : {});
      var elRaw = (own(raw, 'elapsedLv') && isPlain(raw.elapsedLv)) ? raw.elapsedLv : null;
      save = {
        version: SAVE_VERSION,
        level: lvRaw,
        levelPicked: own(raw, 'levelPicked') && raw.levelPicked === true,   /* 문자열 'yes' 같은 값은 선택으로 치지 않는다 */
        stage: rawStage,
        cleared: own(raw, 'cleared') && raw.cleared === true,
        stageBy: stageBy,
        clearedBy: clearedBy,
        plays: toNum(own(raw, 'plays') ? raw.plays : 0),
        bestLv: bestClean,
        stageBestLv: sbClean,
        ta: cleanMode(taRaw, 'ta'),
        endless: cleanMode(own(raw, 'endless') ? raw.endless : null, 'endless'),
        challenge: cleanMode(own(raw, 'challenge') ? raw.challenge : null, 'challenge'),
        misses: cleanMisses(own(raw, 'misses') ? raw.misses : null),
        elapsedLv: { 1: elRaw ? capInt(own(elRaw, '1') ? elRaw['1'] : 0, ELAPSED_CAP) : 0,
                     2: elRaw ? capInt(own(elRaw, '2') ? elRaw['2'] : 0, ELAPSED_CAP) : 0 },
        updatedAt: (own(raw, 'updatedAt') && typeof raw.updatedAt === 'string' && raw.updatedAt.length <= 40 &&
          /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/.test(raw.updatedAt)) ? raw.updatedAt : ''
      };
    }
    /* 기본은 1단계(쉬움) — 타이틀에서 2단계를 직접 고른 기록(levelPicked)이 있을 때만 2단계로 기억한다. */
    level = (save.levelPicked && save.level === 2) ? 2 : 1;
    syncSummary();
    /* [R9] 정제 결과가 저장된 원본과 다르면(상한 넘은 점수·프로토타입 열쇠·낡은 형식·깨진 JSON)
       바로 다시 써 둔다 — 화면만 정리되고 저장·허브 요약에는 손상값이 남던 것.
       정상 저장은 키 순서와 무관하게 같으므로 다시 쓰지 않는다(updatedAt 유지) */
    if (rawStr !== null && (raw === null || typeof raw !== 'object' || stableStr(raw) !== stableStr(save))) writeSave();
  }
  /* 하위 호환 요약값 — 최상위 stage·cleared·best만 읽는 예전 허브·버전을 위해
     난이도별 저장(stageBy·clearedBy·bestLv)에서 항상 다시 합쳐 쓴다:
     진행도는 양 난이도 최대, 클리어는 OR, 최고 기록은 score가 더 높은 객체. */
  function bestSummary() {
    var b1 = (save.bestLv && save.bestLv['1']) || {}, b2 = (save.bestLv && save.bestLv['2']) || {};
    var s1 = parseInt(b1.score, 10) || 0, s2 = parseInt(b2.score, 10) || 0;
    if (s1 <= 0 && s2 <= 0) return {};
    return s1 >= s2 ? b1 : b2;
  }
  function syncSummary() {
    save.stage = Math.max(savedStageFor(1), savedStageFor(2));
    save.cleared = savedClearedFor(1) || savedClearedFor(2);
    save.best = bestSummary();
  }
  function writeSave() {
    save.version = SAVE_VERSION;
    save.updatedAt = window.ArcadeSave.nowIso();
    syncSummary();
    window.ArcadeSave.write(KEY, save);
  }

  /* --------------------------------------------------- 난이도 1단계 / 2단계
     1단계(쉬움)는 data.js의 사본(STAGES_EASY)과 작은 수 생성 풀을 쓰고,
     카드 이동·제한 시간이 넉넉하며 보스 실드는 2겹이다.
     2단계(도전)는 원본 STAGES·생성 풀·속도 그대로(기존 문항·제한·실드 3겹). */
  function easyK() { return level === 1 ? 1 : 0; }
  function levelInfo() { return D.levelInfo(level); }
  function stageList() { return D.stagesFor ? D.stagesFor(level) : D.stages; }

  /* ------------------------------------------------------------------ util */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function stripTags(s) {
    return String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  }
  /* 점 표기 문자열(0.12̇) — 피드백 문장에도 순환점이 그대로 보이게 */
  function dottedText(digits, dots) {
    return '0.' + (digits || []).map(function (d, i) {
      return d + ((dots || []).indexOf(i) >= 0 ? '\u0307' : '');
    }).join('');
  }
  function now() { return Date.now(); }
  /* [R10] 타임어택 '걸린 시간'은 벽시계 — update의 dt가 0.05에서 잘려 저프레임 기기(10fps)에서는
     limitT·activeMs가 실제의 절반만 흘렀다(실측 10fps: 14초 동안 6초). 60초 마감(taEnd)과 같은
     벽시계 기준(S.taStart, 일시정지 동안 미룬 몫 포함)으로 잰다. 시작 유예·일시정지는 taStart·taEnd
     가 이미 반영하므로 60초를 넘기지 않는다 */
  function taElapsedMs() {
    if (!S || !S.taStart) return 0;
    return Math.max(0, Math.min(60000, Math.round(performance.now() - S.taStart)));
  }
  /* [R9] 판에 실제로 플레이한 시간만 센다 — 일시정지·클리어 화면·인트로 체류는 update()가
     돌지 않아 activeMs에 들어가지 않는다. 이어하기로 돌아온 판은 앞서 깬 구간의 누적
     (priorMs = save.elapsedLv)을 물려받는다 */
  function elapsed() {
    if (!run) return 0;
    if (run.mode === 'timeattack') return taElapsedMs();
    return Math.min(ELAPSED_CAP, Math.round((run.priorMs || 0) + (run.activeMs || 0) * 1000));
  }

  /* --------------------------------------------------------------- 화면 전환 */
  function show(name) {
    screen = name;
    /* 다른 화면으로 넘어가면 남아 있던 일시정지 창도 함께 거둔다 — 예전에는 멈춘 판에서
       화면이 넘어간 뒤 다시 플레이 화면에 오면 일시정지 창이 그대로 덮여 있었다 */
    if (name !== 'play' && el.pause && el.pause.classList.contains('on')) {
      if (S && S.paused) closePause();
      else el.pause.classList.remove('on');
    }
    var list = document.querySelectorAll('.screen');
    for (var i = 0; i < list.length; i++) list[i].classList.toggle('on', list[i].getAttribute('data-screen') === name);
    document.body.classList.toggle('playing', name === 'play');
    /* 타이틀에서 띄운 안내 토스트(난이도 설명 등)는 다른 화면으로 넘어가면 치운다 —
       인트로·클리어 화면의 버튼을 2초 넘게 가리지 않게 */
    if (name !== 'title' && el.toast) { el.toast.classList.remove('show'); clearTimeout(toast._t); }
    if (name === 'play') {
      layout();
    } else document.body.classList.remove('fever');
    syncModalInert();
    window.scrollTo(0, 0);
  }
  function toast(msg) {
    if (!el.toast) return;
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
    if (w / h > 1.12) return { x: w * 0.10, y: h * 0.055, w: w * 0.80, h: h * 0.895 };
    return { x: w * 0.035, y: h * 0.02, w: w * 0.93, h: h * 0.962 };
  }

  function layout() {
    var shell = document.querySelector('.play-shell');
    var hudEl = document.querySelector('.hud');
    var headEl = document.querySelector('.play-head');
    var ctlEl = document.querySelector('.controls');
    var vw = window.innerWidth, vh = window.innerHeight;
    /* 모바일 풀블리드: 600px 이하 세로 화면에서는 캔버스가 좌우 여백·흰 액자
       없이 화면 폭을 그대로 꽉 채우고, 높이는 cabinet의 남은 세로 공간을 모두
       쓴다. 종전 0.575 고정 비율은 360×640에서 폭 275px(76.4%)로 줄고
       390×844에서도 좌우 4px+흰 테두리 8px이 남았다. HUD·프롬프트·하단 버튼만
       좌우 6px씩 안쪽으로 들여 가장자리 버튼이 화면 끝에 붙지 않게 한다.
       768 태블릿·PC 와이드 레이아웃은 그대로다(park.css 풀블리드 규칙과 같은 기준). */
    var fullBleed = vw <= 600 && vh >= vw;
    var asp, w, h;
    if (fullBleed) {
      /* CSS(park.css @media ≤600px 세로)에서 cabinet 패딩·화면 좌우 패딩이 0이므로
         cabinet의 client 크기가 곧 화면에 꽉 찬 캔버스 크기다 */
      w = Math.floor(el.cabinet.clientWidth || vw);
      h = Math.floor(el.cabinet.clientHeight || 520);
      asp = w / h;
    } else {
      var cw = Math.max(300, el.cabinet.clientWidth || 360);
      var shellH = shell ? shell.clientHeight : 0;
      if (shellH < 200) shellH = window.innerHeight - 20;
      var used = (hudEl ? hudEl.offsetHeight : 44) + (headEl ? headEl.offsetHeight : 46) +
        (ctlEl ? ctlEl.offsetHeight : 18) + 26;
      var ch = Math.max(110, shellH - used);
      /* 가로로 눕힌 작은 화면(740×420·844×390·667×375)은 세로 0.575 틀과 300px 최소
         높이 때문에 캔버스가 cabinet 밖으로 삐져나와 칸·프롬프트를 덮었다 — 비율을
         화면에 맞추고 최소 높이는 들어갈 수 있는 높이(ch)를 넘지 않는 선에서만 지킨다 */
      var land = vw > vh && vh <= 520;
      var wideLand = vw >= 640 && vw > vh * 1.3;
      if (vw >= 1024) asp = clamp(cw / ch, 1.26, 1.72);
      else if (wideLand) asp = clamp(cw / ch, 1.26, 1.90);
      else if (vw >= 768) asp = (cw / ch > 1.15) ? 1.40 : 0.82;
      else asp = land ? clamp(cw / ch, 1.10, 1.80) : 0.575;
      w = Math.min(cw, vw - 8); h = w / asp;
      if (h > ch) { h = ch; w = h * asp; }
      w = Math.round(w); h = Math.round(h);
      if (h > ch) h = Math.max(100, Math.floor(ch));
      if (w > cw) w = Math.max(160, Math.floor(cw));
      w = Math.max(160, w);
      h = Math.max(land ? 110 : 300, h);
      if (h > ch) h = Math.max(100, Math.floor(ch));
    }
    el.wrap.style.width = w + 'px';
    el.wrap.style.height = h + 'px';
    el.wrap.style.maxWidth = '100%';
    /* 풀블리드일 때만 HUD·프롬프트·하단 버튼을 캔버스 폭에서 좌우 6px씩 들인다.
       그 밖의 화면(태블릿·PC·가로 휴대폰)에서는 종전처럼 100% 폭을 쓴다. */
    var chromeW = fullBleed ? Math.max(0, w - 12) : '';
    if (hudEl) hudEl.style.width = chromeW === '' ? '' : chromeW + 'px';
    if (headEl) headEl.style.width = chromeW === '' ? '' : chromeW + 'px';
    if (ctlEl) ctlEl.style.width = chromeW === '' ? '' : chromeW + 'px';

    var dpr = Math.min(2, window.devicePixelRatio || 1);
    el.cv.width = Math.round(w * dpr);
    el.cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view.w = w; view.h = h; view.dpr = dpr; view.tall = h > w * 1.08; view.full = fullBleed;
    B = boardRect(w, h);
    if (tctx) sizeTitle();
  }

  /* ------------------------------------------------------------------ 시작 */
  function newRun(m, stageIdx) {
    mode = m;
    /* [R9] 이어하기 걸린 시간 누적 — ①을 깬 뒤 타이틀·새로고침을 거쳐 이어 가면 이미 깬
       구간의 누적(elapsedLv)을 물려받는다. ①부터 새 판·전 구간 완주 뒤는 0에서 새로 센다 */
    var si0 = Math.max(0, stageIdx || 0);
    var priorMs = 0;
    if (m === 'campaign') {
      var lk0 = lvKey();
      if (!save.elapsedLv) save.elapsedLv = { 1: 0, 2: 0 };
      if (si0 > 0 && !savedClearedFor(lk0)) priorMs = capInt(save.elapsedLv[lk0], ELAPSED_CAP);
      else save.elapsedLv[lk0] = 0;
    }
    run = {
      mode: m, startAt: now(), pauseMs: 0, pauseStart: 0, priorMs: priorMs, activeMs: 0, stageBaseMs: 0,
      stages: [], misses: {}, missMark: {},
      attempts: 0, correct: 0, firstTry: 0, total: 0, cleared: false, carry: 0, carryCombo: 0, maxCombo: 0
    };
    save.plays = (save.plays || 0) + 1;
    writeSave();
    startStage(stageIdx || 0);
  }

  function stageRounds(idx) {
    if (mode === 'campaign') return stageList()[idx].rounds.slice();
    return [];
  }

  function startStage(idx) {
    var st = stageList()[Math.min(idx, D.stages.length - 1)];
    /* 이 스테이지를 시작할 때의 판 전체 최고 콤보 — '이 스테이지 다시'로 버릴 때 되돌릴 기준 */
    if (mode === 'campaign' && run) run.maxComboBase = run.maxCombo || 0;
    /* '이 스테이지 다시'로 버릴 때 되돌릴 이 스테이지 시작 시점의 플레이 시간 */
    if (run) run.stageBaseMs = run.activeMs || 0;
    var energy = 5;
    if (mode === 'endless') energy = 3;
    else if (mode === 'challenge') energy = 1;
    else if (mode === 'timeattack') energy = 0;
    if (mode === 'campaign' && st.boss) energy = level === 1 ? 5 : 4;
    var bossHp = (level === 1 && st.bossHp) ? st.bossHp : 3;
    /* [R10] 타임어택 60초 시계의 벽시계 기준점 — 시작 유예(TA_GRACE) 뒤부터 60초 */
    var taBase = mode === 'timeattack' ? performance.now() + TA_GRACE * 1000 : 0;

    S = {
      mode: mode,
      stageIdx: mode === 'campaign' ? idx : 0,
      phase: 'run',
      paused: false,
      t: 0,
      roundIdx: 0,
      rounds: stageRounds(idx),
      task: null,
      energy: energy, maxEnergy: Math.max(energy, 1),
      score: (mode === 'campaign' && run && run.carry) ? run.carry : 0,
      scoreBase: (mode === 'campaign' && run && run.carry) ? run.carry : 0,
      combo: (mode === 'campaign' && run && run.carryCombo) ? run.carryCombo : 0,
      maxCombo: (mode === 'campaign' && run && run.carryCombo) ? run.carryCombo : 0, feverT: 0,
      solved: 0, totalRounds: mode === 'campaign' ? st.rounds.length : 0,
      shake: 0, flash: 0, flashColor: '#ffd166',
      sub: { phase: 'run', wrongs: 0, doneT: 0 },
      stageStats: { attempts: 0, correct: 0, firstTry: 0, total: 0, misses: {} },
      timeLeft: 0, clock: 0, limitT: mode === 'timeattack' ? -TA_GRACE : 0, _qTick: -1, _taTick: -1, _qTickOff: false,
      taStart: taBase, taEnd: taBase ? taBase + 60000 : 0, taPauseAt: 0,
      hit: [], flies: [], texts: [], sparks: [], binBounce: [0, 0], shots: [], stampT: 0,
      card: null, bins: [0, 0], scan: null, hl: -1, drag: null,
      waveQueue: [], genSeq: 0, nextPreview: null,
      digitPts: [], turretOrigin: null,
      dots: {}, pop: {}, nudge: 0,
      num: '', den: 0, hint: '',
      sel: -1, ok: -1, bad: -1,
      boss: null,
      chipsSig: ''
    };
    if (mode === 'campaign' && st.boss) {
      S.boss = { hp: bossHp, max: bossHp, hit: 0, line: S.energy, maxLine: S.maxEnergy };
    }
    if (mode !== 'campaign') S.rounds = [];
    layout();
    clearFeed();
    /* 새 스테이지·새 판은 피버 0부터 — 다시 시작하면 새 S의 feverT가 0이라 지난 판의
       body.fever 테두리가 지워지지 않고 금빛 액자가 계속 덮여 있었다 */
    document.body.classList.remove('fever');
    show('play');
    syncHud(); syncSide(); syncChips();
    if (mode === 'campaign') startRound(0);
    else { S.rounds = []; nextGenerated(); }
    showBanner();
    SFX.play(mode === 'campaign' && st.boss ? 'bossSpawn' : 'start');
    if (mode === 'timeattack') {
      /* 시작 유예(1.55초)는 플레이 시간에도 넣지 않는다 — 리포트 '걸린 시간'이 60초 안팎으로 남게 */
      if (run) run.startAt = now() + Math.round(TA_GRACE * 1000);
      toast('⏱ 60초 타임어택 — 오답 1회 −30점');
    }
  }

  function curStage() { var list = stageList(); return list[S ? S.stageIdx : 0] || list[0]; }

  function stageName() {
    if (mode === 'campaign') return curStage().name;
    if (mode === 'timeattack') return '60초 타임어택';
    if (mode === 'endless') return '무한 검수';
    return '챌린지 검수';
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

  /* ------------------------------------------------------------------ 라운드 */
  /* DOM 글자는 글꼴에 따라 조합 문자(U+0307)를 합성하지 못해 순환점이 사라진다
     (0.2̇7̇ → '0.27'). 캔버스는 점을 직접 찍지만 DOM 글자는 숫자 위에 점을 얹은
     span(.cd)으로 바꿔 어느 기기·글꼴에서도 점이 보이게 한다. */
  function markDots(html) {
    /* 점 표기(0.3̇ · 0.2̇7̇)는 통째로 줄바꿈 없는 한 덩어리(.cdn)로 감싼다 —
       점 숫자와 바로 뒤 조사·쉼표 사이에서 줄이 갈라져 다음 줄이 '은'·'쉼표'로
       시작하던 줄바꿈을 막는다. */
    return String(html === null || html === undefined ? '' : html).replace(
      /([0-9](?:[0-9.]|\u0307)*\u0307)([,.]|이에요|이에|은|는|이|가|을|를|으로|처럼|만)?/g,
      function (m, tok, tail) {
        return '<span class="cdn">' + tok.replace(/(\d)\u0307/g, '<span class="cd">$1</span>') + (tail || '') + '</span>';
      });
  }
  function setPrompt(html) { el.prompt.innerHTML = markDots(html); }

  /* 선택지 순서 섞기 — 정답이 늘 1번 자리에 오지 않게 매 라운드 새로 섞는다.
     원본 문제(STAGES)를 건드리지 않도록 선택지 배열만 복사한다. */
  function shuffleChoices(t) {
    var idx = t.choices.map(function (_, i) { return i; });
    for (var i = idx.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = idx[i]; idx[i] = idx[j]; idx[j] = tmp;
    }
    var out = {};
    Object.keys(t).forEach(function (k) { out[k] = t[k]; });
    out.choices = idx.map(function (k) { return t.choices[k]; });
    out.answer = idx.indexOf(t.answer);
    return out;
  }

  function clearFeed() {
    if (el.feed) el.feed.className = 'feed';
    clearTimeout(renderFeed._t);
  }

  function startRound(i) {
    var prevKind = (S && S.task) ? S.task.kind : '';
    S.roundIdx = i;
    S.roundT = 0;
    S.sub = { phase: 'run', wrongs: 0, doneT: 0 };
    S.flies = []; S.texts = []; S.sparks = []; S.shots = []; S.stampT = 0;
    S.hl = -1; S.drag = null; S.scan = null; S.nudge = 0;
    S.dots = {}; S.pop = {}; S.num = ''; S.den = 0; S.hint = ''; S.sel = -1; S.ok = -1; S.bad = -1;
    clearFeed();
    var task = S.rounds[i];
    if (!task) return;
    if (task.kind === 'choice') {
      task = shuffleChoices(task);
      S.rounds[i] = task;
    }
    S.task = task;
    task.plain = stripTags(task.prompt);
    /* 예고 카드 계산 — 다음 라운드가 classify 일 때만 표시 */
    var nextT = null;
    if (mode === 'campaign') nextT = S.rounds[i + 1] || null;
    else nextT = (S.waveQueue && S.waveQueue[0]) || null;
    S.nextPreview = (nextT && nextT.kind === 'classify') ? nextT : null;
    /* 1단계(쉬움)는 제한 시간을 넉넉하게(판정 ×1.5, 표기·분수·보기 ×1.4). 2단계는 기존 그대로. */
    var tierMult = level === 1 ? 1.4 : 1;
    if (task.kind === 'classify') {
      S.clock = classifyClock(task);
      var g = D.util.gcd(task.n, task.d);
      S.card = {
        p: 0, scan: 0, scanned: false, state: 'run', auto: false, hold: false, tx: 0, ty: 0,
        sealed: !!(task.seal && g > 1), gcd: g, shownN: task.n, shownD: task.d, unsealed: false
      };
      S.cardRect = null;
    } else if (task.kind === 'cycle') {
      S.clock = (mode === 'timeattack' ? 16 : (mode === 'challenge' ? 18 : 24)) * tierMult;
    } else if (task.kind === 'frac') {
      S.clock = (mode === 'timeattack' ? 20 : (mode === 'challenge' ? 22 : 30)) * tierMult;
    } else {
      S.clock = (mode === 'timeattack' ? 16 : (mode === 'challenge' ? 18 : 26)) * tierMult;
    }
    S.timeLeft = S.clock;
    S._qTick = -1; S._qTickOff = false;
    S.readyT = task.kind === 'classify' ? (prevKind === 'classify' ? 0.25 : 0.75) : 0.45;
    setPrompt(task.prompt);
    syncHud(); syncSide(); syncChips();
    if (task.kind === 'cycle' || task.kind === 'frac') SFX.play('paper');
  }

  function classifyClock(task) {
    var base = 9.5;
    if (mode === 'timeattack') base = 7.5;
    else if (mode === 'challenge') base = 7.0;
    else if (mode === 'endless') base = Math.max(5.6, 9.0 - Math.floor(S.solved / 4) * 0.55);
    else if (S.stageIdx >= 2) base = 10.5;
    if (level === 1) base *= 1.5;
    return base;
  }

  function pullWaveTask() {
    var prog = Math.min(2, Math.floor(S.solved / 4));
    S.waveQueue = S.waveQueue || [];
    while (S.waveQueue.length < 2) {
      var seq = S.genSeq || 0;
      S.genSeq = seq + 1;
      var gen = D.gen.forMode ? D.gen.forMode(mode, seq, prog, level === 1) : D.gen.forStage(Math.min(4, Math.floor(S.solved / 3)), prog, level === 1);
      S.waveQueue.push(gen);
    }
    return S.waveQueue.shift();
  }

  function nextGenerated() {
    var task = pullWaveTask();
    S.rounds.push(task);
    startRound(S.rounds.length - 1);
  }

  function nextRound() {
    if (mode !== 'campaign') {
      /* 무한·타임어택·챌린지: 스테이지 표시만 진행 */
      if (mode === 'endless' || mode === 'challenge') {
        S.stageIdx = Math.min(4, Math.floor(S.solved / 4));
      }
      if (mode === 'challenge' && S.solved >= 15) { endRun(); return; }
      nextGenerated();
      return;
    }
    var nxt = S.roundIdx + 1;
    if (nxt >= S.rounds.length) { stageClear(); return; }
    startRound(nxt);
  }

  /* ------------------------------------------------------------------ 판정 */
  function spawnText(x, y, s, color, size) {
    if (!S) return;
    S.texts.push({ x: x, y: y, s: s, color: color || '#1f8f78', size: size || 15, t: 0 });
  }
  function spawnSparks(x, y, color, count) {
    if (!S || REDUCED_MOTION) return;
    var n = count || 12;
    for (var i = 0; i < n; i++) {
      var a = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.45;
      var sp = 55 + Math.random() * 110;
      S.sparks.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20,
        r: 2.5 + Math.random() * 2.5, color: color || '#ffc53d', t: 0, dur: 0.36 + Math.random() * 0.22
      });
    }
  }
  function unsealCard(fromScan) {
    if (!S || !S.task || S.task.kind !== 'classify' || !S.card || !S.card.sealed) return false;
    var info = D.util.scanInfo(S.task.n, S.task.d);
    if (!info.reduced) return false;
    var g = S.card.gcd || D.util.gcd(S.task.n, S.task.d);
    S.card.sealed = false;
    S.card.unsealed = true;
    S.card.shownN = info.rn;
    S.card.shownD = info.rd;
    var cx = S.cardRect ? S.cardRect.x + S.cardRect.w / 2 : view.w * 0.5;
    var cy = S.cardRect ? S.cardRect.y + S.cardRect.h / 2 : view.h * 0.45;
    spawnSparks(cx, cy, '#ffc53d', 12);
    if (!fromScan) {
      addScore(20);
      var gained = S.feverT > 0 ? 40 : 20;
      spawnText(cx, cy - 26, '약분 ÷' + g + ' (+' + gained + ')', '#c48d00', 15);
      SFX.play('unseal');
      syncHud(); syncSide(); syncChips();
    }
    return true;
  }

  function roundSolved(delay) {
    if (!S || S.sub.phase === 'done') return;
    S.sub.phase = 'done';
    S.sub.doneT = delay !== undefined ? delay : 0.72;
    S.solved++;
    var st = S.stageStats;
    st.total++;
    st.correct++;
    /* 정답을 맞힌 이번 시도 1회만 더한다 — 오답으로 난 시도는 addMiss에서 이미 셌다(이중 집계 금지) */
    st.attempts += 1;
    if (S.sub.wrongs === 0) st.firstTry++;
    if (run) {
      run.total++; run.correct++; run.attempts += 1;
      if (S.sub.wrongs === 0) run.firstTry++;
    }
    if (S.boss) {
      S.boss.hp = Math.max(0, S.boss.hp - 1);
      S.boss.hit = 0.35;
      SFX.play('bossHit');
      spawnSparks(view.w * 0.5, B ? B.y + 34 : 60, '#8b7cf0', 16);
      spawnText(view.w * 0.5, B ? B.y + 54 : 80, S.boss.hp === 0 ? '보스 격파!' : '실드 파괴!', '#6b4fc4', 17);
      var sBoss = S;
      if (S.boss.hp === 0) setTimeout(function () { if (S === sBoss && S.boss) SFX.play('bossDown'); }, 220);
    }
    syncHud(); syncSide();
  }

  function addMiss(code, title, note) {
    if (!S) return;
    S.sub.wrongs++;
    S.stageStats.attempts++;
    if (run) { run.attempts++; run.misses[code] = (run.misses[code] || 0) + 1; }
    S.stageStats.misses[code] = (S.stageStats.misses[code] || 0) + 1;
    loseEnergy();
    S.combo = 0;
    S.shake = 0.42;
    S.flash = 0.5; S.flashColor = '#ff8fa3';
    renderFeed('bad', title, note, code);
    SFX.play(code === 'timeout' ? 'timeout' : 'wrong');
    syncHud(); syncSide();
  }

  function addScore(base) {
    var mult = S.feverT > 0 ? 2 : 1;
    var pts = Math.round(base * mult);
    S.score += pts;
    return pts;
  }
  function comboBonus(per) { return Math.min(S.combo, 12) * per; }
  function triggerFever() {
    S.feverT = 6.0;
    document.body.classList.add('fever');
    comboPop('FEVER ×2');
    SFX.play('fever');
  }
  function loseEnergy() {
    if (!S) return;
    if (mode === 'timeattack') { S.score = Math.max(0, S.score - 30); return; }
    S.energy = Math.max(0, S.energy - 1);
    if (S.boss) S.boss.line = S.energy;
    renderHearts(true);
    if (S.energy <= 0) {
      if (mode === 'campaign') {
        S.energy = 2;
        S.score = Math.max(S.scoreBase, S.score - 60);
        if (S.boss) S.boss.line = S.energy;
        toast('라인 재가동 — 칸 2');
        renderHearts();
      } else if (mode === 'endless') {
        var sEnd = S;
        /* 650ms 대기 동안에도 입력을 잠근다 — 그 사이 답을 더 내거나 시간 초과 집계가 겹치지 않게 */
        if (S.sub.phase === 'run') S.sub.phase = 'ending';
        setTimeout(function () { if (S === sEnd && S.phase === 'run') endRun('line'); }, 650);
      } else if (mode === 'challenge') {
        var sEnd2 = S;
        if (S.sub.phase === 'run') S.sub.phase = 'ending';
        setTimeout(function () { if (S === sEnd2 && S.phase === 'run') endRun('line'); }, 650);
      }
    }
  }

  function renderFeed(kind, title, note, code) {
    var f = el.feed;
    f.className = 'feed on' + (kind === 'good' ? ' good' : '');
    /* 학생에게는 코드 문자열 대신 오개념 이름을 보여 준다 (시간 초과는 제목에 이미 뜻이 있음) */
    var tag = (code && code !== 'timeout' && D.codes[code]) ? ' · ' + D.codes[code].label : '';
    f.innerHTML = markDots('<span class="ft">' + esc(title + tag) + '</span><span class="fb">' + esc(note) + '</span>');
    clearTimeout(renderFeed._t);
    renderFeed._t = setTimeout(function () { f.className = 'feed'; }, 3200);
  }

  function bumpPill() {
    var p = el.pill_combo;
    if (!p) return;
    p.classList.remove('bump');
    void p.offsetWidth;
    p.classList.add('bump');
  }

  /* ------------------------------------------------------- 판정 · 유한/순환 */
  function answerClassify(side) {
    if (!S || S.phase !== 'run' || S.sub.phase !== 'run' || !S.task || S.task.kind !== 'classify') return;
    if (!S.card) return;
    var t = S.task;
    var info = D.util.scanInfo(t.n, t.d);
    var ok = (side === 0) === (t.answer === 'finite');
    if (ok) {
      var noScan = !S.card.scanned;
      S.card.state = 'ok';
      var binRects = classifyHitBins();
      var br = binRects[side] || { x: view.w * 0.3, y: view.h * 0.7, w: 10, h: 10 };
      var from = S.cardRect ? { x: S.cardRect.x + S.cardRect.w / 2, y: S.cardRect.y + S.cardRect.h / 2 }
        : { x: view.w * 0.6, y: view.h * 0.5 };
      S.flies.push({ x: from.x, y: from.y, t: 0, dur: 0.30, side: side, tx: br.x + br.w / 2, ty: br.y + br.h * 0.4, n: S.card.shownN, d: S.card.shownD });
      S.bins[side]++;
      S.binBounce[side] = 1.0;
      var earned = addScore(95 + comboBonus(9) + (noScan ? 45 : 0));
      S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
      if (run) run.maxCombo = Math.max(run.maxCombo || 0, S.maxCombo);
      if (S.combo >= 3 && S.feverT <= 0) triggerFever();
      spawnText(from.x, from.y - 18, '+' + earned + (noScan ? ' 직관!' : ''), noScan ? '#1f8f78' : '#2f7fb8', noScan ? 16 : 14);
      spawnSparks(br.x + br.w / 2, br.y + br.h * 0.22, side === 0 ? '#2fbfa0' : '#f0a83a', 14);
      SFX.play(noScan ? 'quick' : (side === 0 ? 'good' : 'cycle'));
      bumpPill();
      var nextIsClassify = !!(S.nextPreview && S.nextPreview.kind === 'classify');
      S.card = null;
      roundSolved(nextIsClassify ? 0.42 : 0.70);
    } else {
      var code = t.code || (t.answer === 'finite' ? 'denom-2-5-miss' : 'denom-extra-prime');
      var title = side === 0 ? '유한 칸에 넣었지만 — 아니에요' : '순환 칸에 넣었지만 — 아니에요';
      var note = D.codes[code] ? D.codes[code].note : '';
      var extra = info.reduced
        ? ('약분하면 ' + info.rn + '/' + info.rd + ', 분모의 소인수는 ' + (info.factors.join('·') || '—') + '.')
        : ('분모 ' + info.rd + '의 소인수는 ' + (info.factors.join('·') || '—') + '.');
      addMiss(code, title, note + ' ' + extra);
      if (S.card) {
        S.card.state = 'bad';
        S.card.p = Math.max(0, S.card.p - 0.012);
        var sBad = S;
        setTimeout(function () { if (S === sBad && S.card) S.card.state = 'run'; }, 260);
      }
    }
    syncHud(); syncSide();
  }

  function classifyHitBins() {
    if (!S || !S.hit) return [];
    var out = [];
    for (var i = 0; i < S.hit.length; i++) if (S.hit[i].id === 'bin') out.push(S.hit[i]);
    return out;
  }

  /* --------------------------------------------------- 점 찍기 (순환마디) */
  function toggleDot(i) {
    if (!S || S.task.kind !== 'cycle' || S.sub.phase !== 'run') return;
    SFX.unlock();
    if (S.dots[i]) {
      delete S.dots[i];
      SFX.play('dotOff');
    } else {
      var keys = Object.keys(S.dots);
      if (keys.length >= 2) delete S.dots[keys[0]];
      S.dots[i] = 1;
      S.pop[i] = 0.35;
      SFX.play('dot');
    }
    syncChips();
  }

  function finishCycleSolved() {
    if (!S || !S.task || S.task.kind !== 'cycle' || S.sub.phase === 'done') return;
    S.ok = 1;
    var earned = addScore(120 + comboBonus(10));
    S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
    if (run) run.maxCombo = Math.max(run.maxCombo || 0, S.maxCombo);
    if (S.combo >= 3 && S.feverT <= 0) triggerFever();
    S.flash = 0.36; S.flashColor = '#ffe9a8';
    S.stampT = 0.85;
    spawnText(view.w / 2, view.h * 0.30, '+' + earned + ' 명중!', '#c23a55', 16);
    SFX.play('impact');
    bumpPill();
    renderFeed('good', '순환마디 완성 — ' + S.task.notation, '되풀이되는 자리에만 점을 찍었어요.', '');
    roundSolved(0.76);
  }

  function submitCycle(instant) {
    if (!S || S.task.kind !== 'cycle' || S.sub.phase !== 'run') return;
    var pick = Object.keys(S.dots).map(Number).sort(function (a, b) { return a - b; });
    if (!pick.length) { S.nudge = 0.5; toast('점을 찍을 자리를 먼저 탭하세요'); return; }
    var want = S.task.dots.slice().sort(function (a, b) { return a - b; });
    var same = pick.length === want.length && pick.every(function (v, i) { return v === want[i]; });
    if (same) {
      if (REDUCED_MOTION || instant || !S.digitPts || !S.digitPts.length) {
        finishCycleSolved();
      } else {
        var orig = S.turretOrigin || { x: view.w / 2, y: view.h * 0.72 };
        S.shots = pick.map(function (idx) {
          var tp = S.digitPts[idx] || { x: view.w / 2, y: view.h * 0.36 };
          return { sx: orig.x, sy: orig.y, tx: tp.x, ty: tp.y, t: 0, dur: 0.26 };
        });
        S.sub.phase = 'firing';
        SFX.play('fire');
      }
    } else {
      var code = 'cycle-digit';
      var nn = pick.length, ww = want.length;
      var offSpan = pick.some(function (i) { return want.indexOf(i) < 0; });
      if (offSpan && nn === ww) code = 'cycle-dot-span';
      else if (nn !== ww) code = nn < ww ? 'cycle-dot-count' : 'cycle-digit';
      addMiss(code, '점의 자리가 달라요', D.codes[code].note + ' 되풀이되는 부분: ' + S.task.digits.map(function (d, i) {
        return want.indexOf(i) >= 0 ? d : '_';
      }).join(' '));
      S.bad = 1;
      S.dots = {};
      syncChips();
    }
    syncHud(); syncSide();
  }

  /* ----------------------------------------------------- 분수 조립 (9·90·99) */
  function fracType(digit) {
    if (!S || S.task.kind !== 'frac' || S.sub.phase !== 'run') return;
    if (digit === 'del') { S.num = S.num.slice(0, -1); SFX.play('key'); syncChips(); return; }
    /* 분자는 두 자리(최대 99)까지만 — 예전에는 세 번째 숫자가 둘째 숫자를 밀어내
       입력이 제멋대로 바뀌었고, 잘라 두는 폭(3)도 저장 폭(2)과 어긋나 있었다. */
    if (S.num.length >= 2) return;
    if (S.num === '0') S.num = '';
    S.num = S.num + digit;
    SFX.play('key');
    syncChips();
  }
  function fracDen(v) {
    if (!S || S.task.kind !== 'frac' || S.sub.phase !== 'run') return;
    S.den = v;
    SFX.play('key');
    syncChips();
  }
  function submitFrac() {
    if (!S || S.task.kind !== 'frac' || S.sub.phase !== 'run') return;
    var n = parseInt(S.num, 10);
    if (!n || !S.den) {
      S.nudge = 0.5;
      toast(!n ? '분자를 입력하세요' : '분모 카드 9·90·99 중 하나를 고르세요');
      return;
    }
    var tv = S.task.value;
    if (n * tv[1] === tv[0] * S.den) {
      var rr = D.util.reduce(n, S.den);
      S.ok = 1;
      var earned = addScore(145 + comboBonus(11));
      S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
      if (run) run.maxCombo = Math.max(run.maxCombo || 0, S.maxCombo);
      if (S.combo >= 3 && S.feverT <= 0) triggerFever();
      S.flash = 0.36; S.flashColor = '#c9ffe9';
      S.stampT = 0.9;
      spawnText(view.w / 2, view.h * 0.34, '+' + earned + ' 조립!', '#1f8f78', 16);
      spawnSparks(view.w / 2, view.h * 0.40, '#2fbfa0', 14);
      SFX.play('assemble');
      bumpPill();
      renderFeed('good', '분수 완성 — ' + rr[0] + '/' + rr[1],
        (n !== rr[0] || S.den !== rr[1]) ? '약분하면 ' + rr[0] + '/' + rr[1] + '. 같은 값이에요.' : '바로 맞았어요.', '');
      roundSolved();
    } else {
      /* 어떤 오개념인지 먼저 고르고, 그 코드의 설명을 붙인다 */
      var dots = S.task.dots || [];
      var expDen = dots.length >= 2 ? 99 : (dots[0] === 0 ? 9 : 90);
      var code = S.task.code || 'cycle-to-frac-denom';
      if (S.den === expDen) {
        if (expDen === 90) code = 'cycle-sub-miss';
      } else if (S.den === 99 && expDen === 9) code = 'nines-count';
      else if (S.den === 9 && expDen === 99) code = 'nines-count';
      else if (S.den === 90 && expDen === 99) code = 'cycle-sub-miss';
      else if (S.den === 99 && expDen === 90) code = 'cycle-sub-miss';
      else if (S.den === 90 && expDen === 9) code = 'cycle-to-frac-denom';
      var note = (D.codes[code] || D.codes['cycle-to-frac-denom']).note;
      /* 목표 표시 — 0.12̇처럼 점을 살리고, 합 문항(0.5̇ + 0.3̇)은 식을 그대로 보여 준다 */
      var tgtNote = S.task.expr
        ? (' 목표: ' + S.task.expr)
        : (' 목표: ' + dottedText(S.task.digits, dots) +
          (dots.length ? ' (순환마디 ' + dots.map(function (i) { return S.task.digits[i]; }).join('') + ')' : ''));
      addMiss(code, '조립이 맞지 않아요', note + tgtNote);
      S.bad = 1;
      S.hint = '분모 카드는 9 · 90 · 99 중 하나';
      var sFrac = S;
      setTimeout(function () { if (S === sFrac) S.bad = -1; }, 500);
    }
    syncHud(); syncSide();
  }

  /* ----------------------------------------------------------- 보기 고르기 */
  function pickChoice(i) {
    if (!S || S.task.kind !== 'choice' || S.sub.phase !== 'run') return;
    var t = S.task;
    S.sel = i;
    if (i === t.answer) {
      S.ok = i;
      addScore(130 + comboBonus(10));
      S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
      if (run) run.maxCombo = Math.max(run.maxCombo || 0, S.maxCombo);
      if (S.combo >= 3 && S.feverT <= 0) triggerFever();
      S.flash = 0.36; S.flashColor = '#ffe9a8';
      SFX.play('fire');
      bumpPill();
      renderFeed('good', '정답', t.explain || '', '');
      roundSolved();
    } else {
      S.bad = i;
      addMiss(t.code || 'cycle-add-decimal', '다시 보세요', t.explain || (D.codes[t.code] ? D.codes[t.code].note : ''));
      var sPick = S;
      setTimeout(function () { if (S === sPick) S.bad = -1; }, 600);
    }
    syncHud(); syncSide();
  }

  /* ------------------------------------------------------------------ 스캔 */
  function startScanHold() {
    if (!S || S.task.kind !== 'classify' || S.sub.phase !== 'run' || !S.card) return false;
    if (S.card.scanned) return false;
    S.card.hold = true;
    SFX.unlock();
    SFX.play('scan');
    return true;
  }
  function startScanAuto() {
    if (!S || S.task.kind !== 'classify' || S.sub.phase !== 'run' || !S.card) return;
    if (S.card.scanned) return;
    S.card.auto = true;
    S.card.hold = true;
    SFX.unlock(); SFX.play('scan');
  }

  /* ------------------------------------------------------------------ 업데이트 */
  function update(dt) {
    if (!S || S.paused) return;
    S.t += dt;
    S.roundT = (S.roundT || 0) + dt;
    /* 60초 타임어택 — 준비 시간·전환·게이트 통과 대기까지 포함해 실제 60초로 흐른다 */
    var taGrace = false;
    if (mode === 'timeattack') {
      /* [R10] 60초 시계는 dt 누적이 아니라 벽시계(S.taStart) — dt가 0.05에서 잘려 10fps 기기에서는
         시계가 절반 속도로 흘러 60초가 실제로는 2분 가까이 이어졌다. 유예 동안은 음수(→ taGrace) */
      if (S.taStart) S.limitT = (performance.now() - S.taStart) / 1000;
      if (S.limitT >= 60) { endRun('time'); return; }
      var taSec = Math.min(60, Math.ceil(60 - S.limitT));
      if (taSec <= 10 && taSec > 0 && S._taTick !== taSec) { S._taTick = taSec; SFX.play('tick'); }
      taGrace = S.limitT < 0;
    }
    if (S.feverT > 0) { S.feverT -= dt; if (S.feverT <= 0) document.body.classList.remove('fever'); }
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 1.7);
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 1.9);
    if (S.stampT > 0) S.stampT = Math.max(0, S.stampT - dt);
    if (S.boss && S.boss.hit > 0) S.boss.hit = Math.max(0, S.boss.hit - dt * 2);
    if (S.nudge > 0) S.nudge = Math.max(0, S.nudge - dt);

    S.texts.forEach(function (x) { x.t += dt; x.y -= dt * 34; });
    S.texts = S.texts.filter(function (x) { return x.t < 1.05; });
    S.sparks.forEach(function (s) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 180 * dt; });
    S.sparks = S.sparks.filter(function (s) { return s.t < s.dur; });
    S.binBounce[0] = Math.max(0, S.binBounce[0] - dt * 3.4);
    S.binBounce[1] = Math.max(0, S.binBounce[1] - dt * 3.4);
    S.flies.forEach(function (f) { f.t += dt; });
    S.flies = S.flies.filter(function (f) { return f.t < f.dur; });
    Object.keys(S.pop).forEach(function (k) { S.pop[k] = Math.max(0, S.pop[k] - dt); });

    /* 타임어택 시작 유예(1.55초) — 60초 시계만이 아니라 첫 문제의 제한 시간과 카드 진행도
       함께 멈춘다. 예전에는 준비 시간(0.9초)이 끝나는 유예 0.65초 전부터 첫 문제 시계가
       흐르고 카드가 움직여, 첫 문제만 0.65초 불리했다. 유예 동안에는 준비 시간만 풀린다. */
    if (taGrace) {
      if (S.readyT > 0) S.readyT = Math.max(0, S.readyT - dt);
      return;
    }
    /* [R9] 실제 플레이 시간 누적 — 타임어택 시작 유예(1.55초)는 제외해 리포트 '걸린 시간'이
       60초 안팎으로 남는다(예전에는 startAt을 유예만큼 미뤄 같은 효과) */
    if (run) run.activeMs = (run.activeMs || 0) + dt;
    if (S.sub.phase === 'firing') {
      var allHit = true;
      S.shots.forEach(function (sh) {
        sh.t += dt;
        if (sh.t < sh.dur) allHit = false;
      });
      if (allHit) {
        S.shots.forEach(function (sh) { spawnSparks(sh.tx, sh.ty, '#e2576f', 12); });
        S.shots = [];
        finishCycleSolved();
      }
      return;
    }
    if (S.sub.phase === 'done') {
      S.sub.doneT -= dt;
      if (S.sub.doneT <= 0) nextRound();
      return;
    }
    if (S.sub.phase !== 'run') return;   /* 'ending' 등 — 라인 소진·종료 대기 동안 입력과 타이머를 얼린다 */

    if (!S.task) return;
    if (S.readyT > 0) { S.readyT -= dt; return; }

    if (S.task.kind === 'classify') {
      if (!S.card) return;
      var scanning = S.card.hold || S.card.auto;
      if (S.card.scan < 1 && scanning) {
        var scanDur = S.feverT > 0 ? 0.62 : 1.25;
        S.card.scan = Math.min(1, S.card.scan + dt / scanDur);
        if (S.card.scan >= 1) {
          S.card.scanned = true;
          S.card.hold = false; S.card.auto = false;
          if (S.card.sealed) unsealCard(true);
          SFX.play('scanDone');
          syncHud(); syncChips();
        }
      } else if (S.card.scan < 1 && !scanning && S.card.scan > 0) {
        /* 살짝만 남긴다 — 손을 떼도 진행은 유지 */
        S.card.scan = Math.max(0, S.card.scan - dt * 0.02);
      }
      /* 피버 중에는 벨트를 가속하지 않고 오히려 약간 여유롭게(0.92배) 유지 */
      var speed = scanning ? 0.22 : (S.feverT > 0 ? 0.92 : 1);
      S.card.p += (dt / S.clock) * speed;
      S.timeLeft = Math.max(0, (1 - S.card.p) * S.clock);
      if (S.card.p >= 1) {
        var t = S.task;
        var info = D.util.scanInfo(t.n, t.d);
        /* R10: 시간 초과로 끝난 문제도 '검수한 문제(run.total)'·스테이지 분모에 넣는다 —
           전에는 오답 시도(attempts)만 오르고 total은 그대로라 리포트 '첫 시도 정답 x/y'가
           시간 초과 문제를 빼고 작게 잡혔다 */
        S.stageStats.total++;
        if (run) run.total++;
        addMiss('timeout', '게이트를 통과했어요',
          '카드 ' + t.n + '/' + t.d + ' — ' + (info.reduced ? '약분하면 ' + info.rn + '/' + info.rd + ', ' : '') +
          '분모 ' + info.rd + '의 소인수는 ' + (info.factors.join('·') || '—') + '. ' + (D.codes.timeout ? D.codes.timeout.note : ''));
        S.card = null;
        S.timeLeft = 0;
        /* 0.9초 정답 안내 유예도 다른 종류와 같은 done 잠금으로 돌린다. 예전 setTimeout은
           일시정지·탭 숨김 중에도 그대로 돌아, 멈춘 판의 다음 라운드가 뒤에서 시작되거나
           마지막 라운드면 스테이지가 클리어된 채로 다음 스테이지가 일시정지 창과 함께 열렸다.
           라인을 다 잃어 'ending'이 된 무한·챌린지에서는 그대로 두어 endRun이 이어지게 한다. */
        if (S.sub.phase === 'run') { S.sub.phase = 'done'; S.sub.doneT = 0.9; }
      }
    } else {
      S.timeLeft -= dt;
      if (mode !== 'timeattack' && !S._qTickOff && S.timeLeft <= 3.0 && S.timeLeft > 0) {
        var qSec = Math.ceil(S.timeLeft);
        if (S._qTick !== qSec) { S._qTick = qSec; SFX.play('tick'); }
      }
      if (S.timeLeft <= 0) {
        /* R10: 시간 초과 문제도 total(검수한 문제)에 포함 — 게이트 통과와 같은 기준 */
        S.stageStats.total++;
        if (run) run.total++;
        addMiss('timeout', '시간 초과 — 정답을 확인하세요', revealHint());
        S._qTickOff = true;                 /* 정답을 보여 준 유예 시간에는 초읽기 소리를 끈다 */
        S.timeLeft = 0;
        S.ok = S.task.kind === 'choice' ? S.task.answer : 1;
        if (S.task.kind === 'cycle') { S.task.dots.forEach(function (i) { S.dots[i] = 1; }); }
        if (S.task.kind === 'frac') { var cf = fracCardForm(S.task.value); S.num = String(cf[0]); S.den = cf[1]; }
        /* 정답을 보여 주는 1.4초 동안은 입력을 잠그고(classify 타임아웃과 같은 done 유예)
           그 뒤 nextRound()로 넘어간다. 예전에는 잠금도 다음 라운드도 없어 정답이 보이는
           동안 또 제출되거나 시간 초과가 반복됐다. 라인이 이미 끊긴(challenge·endless) 'ending'
           중이면 그대로 두어 endRun이 이어지게 한다. */
        if (S.sub.phase === 'run') { S.sub.phase = 'done'; S.sub.doneT = 1.4; }
        return;
      }
    }
  }

  /* 순환소수 → 분수 조립의 분모 카드는 9·90·99뿐이다. 정답 분수를 약분한 모양 그대로
     보여 주면 0.2̇7̇(3/11)처럼 카드에 없는 분모(11)가 나와 정답을 낼 수 없어 보인다.
     카드로 만들 수 있는 같은 값 분수(27/99)로 바꿔 보여 준다. */
  function fracCardForm(v) {
    var dens = [9, 90, 99];
    for (var i = 0; i < dens.length; i++) {
      var den = dens[i];
      if ((v[0] * den) % v[1] === 0) {
        var n = (v[0] * den) / v[1];
        if (n >= 1 && n <= 99) return [n, den];
      }
    }
    return [v[0], v[1]];
  }

  function revealHint() {
    var t = S.task;
    if (t.kind === 'cycle') return '되풀이되는 자리: ' + t.digits.map(function (d, i) {
      return t.dots.indexOf(i) >= 0 ? d : '_';
    }).join(' ') + ' → ' + t.notation;
    if (t.kind === 'frac') {
      var cf = fracCardForm(t.value);
      var rr = D.util.reduce(cf[0], cf[1]);
      var eq = cf[0] + '/' + cf[1] + ((rr[0] === cf[0] && rr[1] === cf[1]) ? '' : ' = ' + rr[0] + '/' + rr[1]);
      return (t.expr ? (t.expr + ' = ') : '정답은 ') + eq + ' — 분모 카드 ' + cf[1];
    }
    if (t.kind === 'choice') return t.explain || '';
    return '';
  }

  /* ------------------------------------------------------------------ 렌더 */
  function workB() {
    if (!S || !S.boss) return B;
    var sh = view.tall ? clamp(B.h * 0.14, 64, 90) : clamp(B.h * 0.12, 46, 66);
    S._stripH = sh;
    return { x: B.x, y: B.y + sh + 4, w: B.w, h: B.h - sh - 4 };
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
    var bb = workB();
    A.drawBoard(ctx, bb, {});
    S.hit = [];

    if (S.boss) {
      var strip = { x: B.x + B.w * 0.015, y: B.y + B.h * 0.012, w: B.w * 0.97, h: (S._stripH || 60) - 6 };
      A.drawBossStrip(ctx, strip, S.boss, S.t, S.task && S.task.bossPhase);
    }

    if (S.task) {
      if (S.task.kind === 'classify') renderClassify(bb);
      else if (S.task.kind === 'cycle') renderCycle(bb);
      else if (S.task.kind === 'frac') renderFrac(bb);
      else renderChoice(bb);
    }
    drawFX();
    ctx.restore();
    if (S.flash > 0) {
      ctx.save();
      ctx.globalAlpha = S.flash * 0.34;
      ctx.fillStyle = S.flashColor;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
    if (S.paused) {
      ctx.save();
      ctx.fillStyle = 'rgba(24,42,66,.10)';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  function renderClassify(bb) {
    var L = A.classifyLayout(bb, view.tall);
    var t = S.task;
    var cs = L.cardS;
    var info = S.card && S.card.scanned ? D.util.scanInfo(t.n, t.d) : null;

    A.deckHeader(ctx, bb, 'LINE A-1', S.card ? Math.round(S.timeLeft) + 's' : '');
    /* 스캔 패널 */
    var panelW = Math.min(L.inner.w * 0.92, 430);
    var panel = {
      x: L.inner.x + (L.inner.w - panelW) / 2,
      y: L.inner.y + L.inner.h * 0.05,
      w: panelW, h: clamp(L.inner.h * 0.15, 28, 62)
    };
    A.drawScanPanel(ctx, panel, info, S.card ? S.card.scan : 0, {});

    /* 스캐너 아치 — 라인의 검문 게이트 (스캔 패널과 겹치지 않게) */
    var archX = L.gateX;
    var archW = Math.max(22, cs * 0.6);
    var archTop = Math.max(panel.y + panel.h + 14, L.cardY - cs * 0.42);
    var archBot = L.belt.y + L.belt.h * 0.62;
    var gateRoom = (archTop - (panel.y + panel.h)) > 34;
    var scanning = S.card && (S.card.hold || S.card.auto);
    ctx.save();
    /* 게이트 바닥 판 */
    ctx.fillStyle = 'rgba(255,197,61,.22)';
    A.rr(ctx, archX - archW * 1.25, archBot - 3, archW * 2.5, 8, 4);
    ctx.fill();
    /* 기둥 */
    ctx.lineCap = 'round';
    ctx.strokeStyle = scanning ? 'rgba(77,171,247,.9)' : 'rgba(77,171,247,.45)';
    ctx.lineWidth = Math.max(5, cs * 0.075);
    ctx.beginPath();
    ctx.moveTo(archX - archW, archBot);
    ctx.lineTo(archX - archW, archTop + cs * 0.12);
    ctx.moveTo(archX + archW, archBot);
    ctx.lineTo(archX + archW, archTop + cs * 0.12);
    ctx.stroke();
    /* 머리 */
    var hy = archTop + cs * 0.1;
    ctx.fillStyle = scanning ? 'rgba(120,220,255,.95)' : 'rgba(255,255,255,.95)';
    A.rr(ctx, archX - archW * 1.06, hy - cs * 0.16, archW * 2.12, cs * 0.22, cs * 0.09);
    ctx.fill();
    ctx.strokeStyle = scanning ? '#4dabf7' : '#bfe0ff';
    ctx.lineWidth = 2; ctx.stroke();
    /* 램프 */
    if (gateRoom && !(S.card && S.card.scanned)) A.mtx(ctx, 'SCAN GATE', archX, hy - cs * 0.24, Math.max(7, cs * 0.13), '#9fb6cd', 800, 'center', 'bottom');
    var lampCol = info ? '#4dabf7' : (scanning ? '#ffc53d' : '#cbd9e8');
    ctx.beginPath();
    ctx.fillStyle = lampCol;
    ctx.arc(archX + archW * 0.72, hy - cs * 0.05, Math.max(2.6, cs * 0.045), 0, Math.PI * 2);
    ctx.fill();
    if (scanning) {
      var beam = ctx.createLinearGradient(0, archTop, 0, archBot);
      beam.addColorStop(0, 'rgba(120,220,255,.55)');
      beam.addColorStop(1, 'rgba(120,220,255,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(archX - archW, archBot);
      ctx.lineTo(archX + archW, archBot);
      ctx.lineTo(archX + archW * 0.72, archTop);
      ctx.lineTo(archX - archW * 0.72, archTop);
      ctx.closePath();
      ctx.fill();
      /* 스캔 선 */
      var sy = A.lerp(archTop, archBot, (Math.sin(S.t * 6) + 1) / 2);
      ctx.strokeStyle = 'rgba(255,255,255,.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(archX - archW, sy); ctx.lineTo(archX + archW, sy);
      ctx.stroke();
    }
    ctx.restore();


    /* 벨트 */
    A.drawBelt(ctx, L.belt, S.t, { speed: S.card && (S.card.hold || S.card.auto) ? 12 : (S.feverT > 0 ? 58 : 48) });

    /* 다음 카드 예고 대기열 */
    if (S.nextPreview && S.nextPreview.kind === 'classify' && (!S.card || S.card.p > 0.08)) {
      A.drawPreviewCard(ctx, L, S.nextPreview, S.t);
    }

    /* 카드 */
    if (S.card) {
      var cx = A.lerp(L.entryX, L.gateX, clamp(S.card.p, 0, 1));
      var rect = { x: cx - cs / 2, y: L.cardY, w: cs, h: cs };
      S.cardRect = rect;
      var sc = S.card.scan > 0 && S.card.scan < 1 ? 1 + Math.sin(S.t * 18) * 0.012 : 1;
      A.drawCard(ctx, rect, S.card.shownN, S.card.shownD, { state: S.card.state, scale: sc });
      S.hit.push({ id: 'card', x: rect.x, y: rect.y, w: rect.w, h: rect.h });
      if (S.card.sealed && S.card.gcd > 1 && S.card.state === 'run') {
        var sealHit = A.drawSealBadge(ctx, rect, S.card.gcd, S.t);
        if (sealHit) S.hit.push(sealHit);
      }
      /* 스캔 결과 — 정답색(초록/빨강) 없이 중립 파랑 톤으로 분모 소인수만 표시 */
      if (S.card.scanned && info) {
        var txt1 = info.reduced
          ? (t.n + '/' + t.d + ' = ' + info.rn + '/' + info.rd + ' (분모 ' + (info.factors.join('·') || '1') + ')')
          : ('분모 ' + info.rd + ' = ' + (info.factors.join('·') || '1'));
        var fs2 = Math.max(10, Math.min(14, cs * 0.22));
        var chipAbove = rect.y - fs2 * 2.6;
        var chipBelow = chipAbove < panel.y + panel.h + 8;
        var tw = A.measure(ctx, txt1, fs2, 900) + fs2 * 1.8;
        var bx2 = clamp(cx - tw / 2, L.inner.x + 2, L.inner.x + L.inner.w - tw - 2);
        var by2 = chipBelow ? (rect.y + rect.h + 6) : chipAbove;
        ctx.save();
        A.shadow(ctx, 'rgba(31,71,110,.14)', 10, 4);
        ctx.fillStyle = '#eef7ff';
        A.rr(ctx, bx2, by2, tw, fs2 * 1.9, fs2 * 0.95); ctx.fill();
        A.noShadow(ctx);
        ctx.strokeStyle = '#9fd0f8';
        ctx.lineWidth = 1.6; ctx.stroke();
        ctx.restore();
        A.txt(ctx, txt1, bx2 + tw / 2, by2 + fs2 * 1.32, fs2, '#1e4e79', 900, 'center');
      } else if ((S.roundT || 0) < 6.5 && S.card.state === 'run') {
        var hintY3 = rect.y - 12, hintFs = Math.max(9, cs * 0.18);
        if (hintY3 - hintFs > panel.y + panel.h + 1) {
          var pulse = 0.6 + 0.4 * Math.sin(S.t * 4);
          ctx.save();
          ctx.globalAlpha = pulse;
          A.txt(ctx, S.card.sealed ? '÷' + S.card.gcd + ' 약분 · 길게 스캔' : '길게 눌러 스캔', cx, hintY3, hintFs, '#2f7fb8', 900, 'center');
          ctx.restore();
        }
      }
      if (S.card.state === 'ok') {
        ctx.save();
        ctx.globalAlpha = 0.9;
        A.txt(ctx, '검수 완료', cx, rect.y - 10, Math.max(9, cs * 0.16), '#1f8f78', 900, 'center');
        ctx.restore();
      }
    }

    /* 비행 연출 */
    S.flies.forEach(function (f) {
      var k = clamp(f.t / f.dur, 0, 1);
      var e = 1 - Math.pow(1 - k, 3);
      var fx = A.lerp(f.x, f.tx, e);
      var fy = A.lerp(f.y, f.ty, e);
      ctx.save();
      ctx.globalAlpha = 1 - k * 0.25;
      A.drawCard(ctx, { x: fx - cs * 0.35, y: fy - cs * 0.35, w: cs * 0.7, h: cs * 0.7 }, f.n, f.d, { state: 'ok', scale: 1 - k * 0.35 });
      ctx.restore();
    });

    /* 칸 */
    A.drawBins(ctx, L.bins, S.bins, { hl: S.hl, bad: -1, bounce: S.binBounce });
    S.hit.push({ id: 'bin', i: 0, bin: 0, x: L.bins[0].x, y: L.bins[0].y, w: L.bins[0].w, h: L.bins[0].h });
    S.hit.push({ id: 'bin', i: 1, bin: 1, x: L.bins[1].x, y: L.bins[1].y, w: L.bins[1].w, h: L.bins[1].h });

    /* 끌어서 던지는 카드 */
    if (S.drag && S.drag.active && S.card) {
      A.drawCard(ctx, { x: S.drag.x - cs * 0.45, y: S.drag.y - cs * 0.45, w: cs * 0.9, h: cs * 0.9 },
        S.card.shownN, S.card.shownD, { rot: 0.06, alpha: 0.92 });
    }
  }

  function renderCycle(bb) {
    var L = A.decimalLayout(bb, S.task.digits.length);
    A.deckHeader(ctx, bb, 'TURRET B-2', Math.round(S.timeLeft) + 's');
    var out = A.drawDecimalTray(ctx, L, S.task, {
      dots: S.dots, pop: S.pop, ok: S.ok, bad: S.bad, nudge: S.nudge
    }, S.t);
    S.digitPts = out.digitPts || [];
    S.turretOrigin = { x: L.tray.x + L.tray.w / 2, y: L.tray.y + L.tray.h + 18 };
    /* 포탑 조준선 */
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.strokeStyle = '#8b7cf0';
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(L.tray.x + L.tray.w / 2, L.tray.y + L.tray.h * 0.9);
    ctx.lineTo(L.tray.x + L.tray.w / 2, L.tray.y + L.tray.h * 0.2);
    ctx.stroke();
    ctx.restore();

    /* 아래쪽 포탑 데크 — 남는 공간을 채우는 장식 */
    var confirmY = L.tray.y + L.tray.h + Math.max(16, L.tray.h * 0.09);
    var btnH = Math.max(40, Math.min(50, L.tray.h * 0.22));
    var innerBottom = L.inner.y + L.inner.h;
    /* 낮은 가로 화면에서는 안내 문장이 보드·캔버스 밖으로 나가지 않게 안쪽 아래로 당긴다 */
    var hintY = Math.min(confirmY + btnH + 26, innerBottom - 3);
    A.txt(ctx, '되풀이되는 자리에만, 자릿수만큼 점을 찍어요', L.tray.x + L.tray.w / 2, hintY,
      Math.max(9, Math.min(12, L.tray.w * 0.032)), '#8fa2b8', 800, 'center');
    var room = innerBottom - (hintY + 16);
    if (room > 104) {
      var cx0 = L.tray.x + L.tray.w / 2;
      var th = Math.min(room - 40, 170);
      var ty = innerBottom - th - 26;
      var tb = A.drawTurret(ctx, cx0 - th * 0.34, ty, th, { t: S.t, bob: true });
      if (tb) S.turretOrigin = { x: tb.x + tb.w / 2, y: tb.y + tb.h * 0.20 };
      A.mtx(ctx, 'CYCLE TURRET', cx0, innerBottom - 8, Math.max(8, Math.min(11, L.tray.w * 0.028)), '#9aabc0', 800, 'center');
    }
    S.hit = out.hit;
  }

  function renderFrac(bb) {
    var L = A.fracLayout(bb, view.tall);
    A.deckHeader(ctx, bb, 'BENCH C-3', Math.round(S.timeLeft) + 's');
    var out = A.drawFracBench(ctx, L, S.task, {
      num: S.num, den: S.den, numFocus: true, nudge: S.nudge, hint: S.hint, ok: S.ok, bad: S.bad
    }, S.t);
    if (S.ok > 0) {
      var rr = D.util.reduce(parseInt(S.num, 10), S.den);
      ctx.save();
      ctx.globalAlpha = clamp(S.stampT * 1.2, 0, 1);
      A.txt(ctx, '= ' + rr[0] + '/' + rr[1] + ' ✓', L.num.x + L.num.w / 2, L.den.y + L.den.h + (L.wide ? 34 : 24),
        Math.max(12, Math.min(22, L.num.w * 0.34)), '#1f8f78', 900, 'center');
      ctx.restore();
    }
    S.hit = out.hit;
  }

  function renderChoice(bb) {
    var L = A.choiceLayout(bb, 4, view.tall);
    A.deckHeader(ctx, bb, 'FINAL D-4', Math.round(S.timeLeft) + 's');
    A.drawChoiceQuestion(ctx, L, S.task, S.t);
    var out = A.drawChoices(ctx, L, S.task, { ok: S.ok, bad: S.bad, sel: S.sel });
    S.hit = out.hit;
  }

  function drawFX() {
    A.drawShots(ctx, S.shots);
    A.drawSparks(ctx, S.sparks);
    S.texts.forEach(function (x) {
      var a = 1 - clamp(x.t / 1.05, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(255,255,255,.92)';
      ctx.font = '900 ' + x.size + 'px "Pretendard","Noto Sans KR",sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.strokeText(x.s, x.x, x.y);
      A.txt(ctx, x.s, x.x, x.y, x.size, x.color, 900, 'center');
      ctx.restore();
    });
    if (S.stampT > 0 && (S.ok > 0)) {
      var k = clamp(1 - S.stampT / 0.9, 0, 1);
      var alpha = S.stampT > 0.2 ? 1 : S.stampT / 0.2;
      ctx.save();
      ctx.globalAlpha = alpha * 0.95;
      ctx.translate(view.w / 2, view.h * 0.42);
      ctx.rotate(-0.12);
      var sc = 1.6 - 0.6 * (1 - Math.pow(1 - k, 3));
      ctx.scale(sc, sc);
      ctx.strokeStyle = 'rgba(31,143,120,.9)';
      ctx.lineWidth = 4;
      A.rr(ctx, -90, -26, 180, 52, 12); ctx.stroke();
      ctx.fillStyle = 'rgba(244,255,251,.92)';
      A.rr(ctx, -90, -26, 180, 52, 12); ctx.fill();
      ctx.strokeStyle = 'rgba(31,143,120,.9)'; ctx.lineWidth = 3;
      A.rr(ctx, -90, -26, 180, 52, 12); ctx.stroke();
      A.txt(ctx, '검수 통과', 0, 2, 22, '#1f8f78', 900, 'center', 'middle');
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------ HUD */
  function syncHud() {
    if (!S) return;
    el.hud_badge.textContent = stageBadge();
    el.hud_name.textContent = stageName();
    el.hud_score.textContent = String(S.score);
    el.res_combo.textContent = String(S.combo);
    el.res_kills.textContent = mode === 'campaign'
      ? (S.solved + '/' + S.totalRounds)
      : (mode === 'challenge' ? (S.solved + '/15') : String(S.solved));
    renderHearts();
    if (el.hud_dots) {
      var n = mode === 'campaign' ? S.totalRounds : 5;
      var done = mode === 'campaign' ? S.solved : Math.min(5, Math.floor(S.solved / 4) + 1);
      var html = '';
      for (var i = 0; i < n; i++) {
        var cls = i < done ? 'pdot done' : (i === done ? 'pdot on' : 'pdot');
        html += '<span class="' + cls + '"></span>';
      }
      el.hud_dots.innerHTML = html;
    }
    if (el.boss_tag) {
      if (S.boss) {
        el.boss_tag.classList.add('on');
        var pips = '';
        for (var b = 0; b < (S.boss.max || 3); b++) pips += (S.boss.hp > b) ? '◆' : '◇';
        el.boss_hp.textContent = pips;
      } else el.boss_tag.classList.remove('on');
    }
    if (el.hud_time) {
      if (mode === 'timeattack') {
        var left = Math.max(0, Math.min(60, 60 - S.limitT));
        el.hud_time.classList.add('on');
        el.hud_time.textContent = Math.ceil(left) + '초';
        el.hud_time.classList.toggle('hot', left < 11);
      } else {
        el.hud_time.classList.add('on');
        el.hud_time.textContent = Math.ceil(Math.max(0, S.timeLeft)) + '초';
        el.hud_time.classList.toggle('hot', S.timeLeft < 3.2);
      }
    }
    syncTimer();
  }

  function syncTimer() {
    if (!el.timerfill) return;
    var p = 1;
    if (mode === 'timeattack') p = clamp((60 - S.limitT) / 60, 0, 1);
    else if (S.card) p = clamp(1 - S.card.p, 0, 1);
    else p = clamp(S.timeLeft / (S.clock || 1), 0, 1);
    el.timerfill.style.transform = 'scaleX(' + p + ')';
    el.timerfill.classList.toggle('low', p < 0.3);
  }

  function renderHearts(lost) {
    if (!el.hud_energy || !S) return;
    if (mode === 'timeattack') { el.hud_energy.innerHTML = ''; return; }
    var html = '';
    for (var i = 0; i < S.maxEnergy; i++) {
      var on = i < S.energy;
      html += '<span class="h' + (on ? '' : ' off') + (lost && i === S.energy ? ' lost' : '') + '">♥</span>';
    }
    el.hud_energy.innerHTML = html;
  }

  function syncPadHint() {
    if (!el.padhint) return;
    var k = S && S.task ? S.task.kind : '';
    var small = (window.innerWidth || 400) < 430;
    var h = '';
    if (k === 'classify') {
      h = small ? '<b>카드를 길게 눌러 스캔</b><i>·</i><b>칸을 탭해 판정</b>'
        : '<b>카드를 길게 눌러 스캔</b><i>·</i><b>칸을 탭해 판정</b><i>·</i><kbd>←</kbd><kbd>→</kbd> 칸 <i>·</i><kbd>Esc</kbd> 일시정지';
    } else if (k === 'cycle') {
      h = small ? '<b>되풀이되는 자리를 탭</b><i>·</i><b>확인으로 제출</b>'
        : '<b>되풀이되는 자리를 탭</b><i>·</i><kbd>1</kbd>~<kbd>3</kbd> 자리 <i>·</i><kbd>Enter</kbd> 확인 <i>·</i><kbd>Esc</kbd> 일시정지';
    } else if (k === 'frac') {
      h = small ? '<b>숫자 키로 분자</b><i>·</i><b>9·90·99 분모</b><i>·</i><b>조립</b>'
        : '<b>숫자 키로 분자</b><i>·</i><b>9·90·99 분모</b><i>·</i><kbd>Enter</kbd> 조립 <i>·</i><kbd>Esc</kbd> 일시정지';
    } else if (k === 'choice') {
      h = small ? '<b>보기 카드를 탭</b>' : '<b>보기 카드를 탭</b><i>·</i><kbd>1</kbd>~<kbd>4</kbd> 보기 <i>·</i><kbd>Esc</kbd> 일시정지';
    } else h = '<b>카드를 길게 눌러 스캔</b>';
    el.padhint.innerHTML = h;
  }

  function syncSide() {
    if (!S) return;
    var st = curStage();
    syncPadHint();
    el.side_guide_stage.textContent = stageBadge() + ' ' + stageName();
    var guide = (mode === 'campaign' ? st.guide : (mode === 'timeattack'
      ? ['60초 동안 최대한 많이', '판정 → 표기 → 분수 순서', '정답마다 점수']
      : ['생성 문제가 계속', '단계가 오르면 빨라짐', '라인을 지켜라']));
    el.side_guide.innerHTML = (guide || []).map(function (g) { return '<div class="pk-f">' + g + '</div>'; }).join('');
    var total = mode === 'campaign' ? S.totalRounds : (mode === 'challenge' ? 15 : '∞');
    el.side_progress.innerHTML =
      '<div class="pk-prog-top"><b>' + S.solved + '</b><span>/ ' + total + '</span></div>' +
      '<div class="pk-dots">' + new Array(mode === 'campaign' ? S.totalRounds : 5).fill(0).map(function (_, i) {
        var done = mode === 'campaign' ? S.solved : Math.min(5, Math.floor(S.solved / 4) + 1);
        return '<i class="' + (i < done ? 'done' : (i === done ? 'on' : '')) + '"></i>';
      }).join('') + '</div>' +
      /* [R10] 아직 답하지 않은 판에 '정답률 100%'를 띄우지 않는다 — '—'로 */
      '<div class="pk-stat"><span>정답률</span><b>' + (run && run.attempts ? Math.round(run.correct / run.attempts * 100) + '<small>%</small>' : '—') + '</b></div>';
    el.side_run.innerHTML =
      '<div class="pk-stat"><span>최고 콤보</span><b>' + comboBest() + '<small>연속</small></b></div>' +
      '<div class="pk-stat"><span>점수</span><b>' + S.score + '<small>점</small></b></div>' +
      '<div class="pk-stat"><span>라인</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '<small>/' + S.maxEnergy + '</small>') + '</b></div>';
    el.side_concept.innerHTML =
      '<div class="pk-f cur"><b>' + (mode === 'campaign' ? curStage().rule : '약분 → 소인수 → 9·90·99') + '</b></div>' +
      '<div class="pk-f">2와 5뿐 → 유한 · 아니면 순환</div>';
    var ms = Object.keys(S.stageStats.misses).sort(function (a, b) { return S.stageStats.misses[b] - S.stageStats.misses[a]; }).slice(0, 3);
    el.side_codes.innerHTML = ms.length ? ms.map(function (k) {
      var c = D.codes[k] || { label: k };
      return '<div class="pk-f"><b>' + esc(c.label) + '</b><em>' + S.stageStats.misses[k] + '회</em></div>';
    }).join('') : '<div class="pk-f">아직 함정이 없어요</div>';
  }

  /* ------------------------------------------------------------------ 칩 */
  function syncChips() {
    if (!S || !el.chips) return;
    var kind = S.task ? S.task.kind : '';
    var sealed = !!(S.card && S.card.sealed);
    var sig = kind + '|' + (S.card ? (S.card.scanned ? 1 : 0) : -1) + '|' + (sealed ? 1 : 0) + '|' + S.den + '|' + S.num + '|' + Object.keys(S.dots).length;
    if (sig === S.chipsSig) { updateChipStates(); return; }
    S.chipsSig = sig;
    var html = '';
    if (kind === 'classify') {
      if (sealed) {
        el.chips.className = 'chips on';
        html =
          '<button class="chip unseal" data-act="unseal" type="button"><b>÷' + S.card.gcd + '</b><span>약분 (R)</span></button>' +
          '<button class="chip scan" data-act="scan" type="button"><b>⌕</b><span>' + (S.card && S.card.scanned ? '스캔 완료' : '스캔 (S)') + '</span></button>' +
          '<button class="chip" data-act="finite" type="button"><b>←</b><span>유한</span></button>' +
          '<button class="chip" data-act="cycle" type="button"><b>→</b><span>순환</span></button>';
      } else {
        el.chips.className = 'chips on three';
        html =
          '<button class="chip scan" data-act="scan" type="button"><b>⌕</b><span>' + (S.card && S.card.scanned ? '스캔 완료' : '스캔 (S)') + '</span></button>' +
          '<button class="chip" data-act="finite" type="button"><b>←</b><span>유한</span></button>' +
          '<button class="chip" data-act="cycle" type="button"><b>→</b><span>순환</span></button>';
      }
    } else if (kind === 'cycle') {
      el.chips.className = 'chips on';
      html =
        '<button class="chip" data-act="dot1" type="button"><b>1</b><span>1번째</span></button>' +
        '<button class="chip" data-act="dot2" type="button"><b>2</b><span>2번째</span></button>' +
        '<button class="chip" data-act="dot3" type="button"><b>3</b><span>3번째</span></button>' +
        '<button class="chip scan" data-act="confirm" type="button"><b>✓</b><span>확인</span></button>';
    } else if (kind === 'frac') {
      el.chips.className = 'chips on five';
      html =
        '<button class="chip" data-act="den9" type="button"><b>9</b><span>분모</span></button>' +
        '<button class="chip" data-act="den90" type="button"><b>90</b><span>분모</span></button>' +
        '<button class="chip" data-act="den99" type="button"><b>99</b><span>분모</span></button>' +
        '<button class="chip" data-act="del" type="button"><b>⌫</b><span>지우기</span></button>' +
        '<button class="chip scan" data-act="assemble" type="button"><b>＋</b><span>조립</span></button>';
    } else if (kind === 'choice') {
      el.chips.className = 'chips on';
      html = [1, 2, 3, 4].map(function (n) {
        return '<button class="chip" data-act="choice' + n + '" type="button"><b>' + n + '</b><span>보기</span></button>';
      }).join('');
    } else {
      el.chips.className = 'chips';
    }
    el.chips.innerHTML = html;
    updateChipStates();
    if (screen === 'play') requestAnimationFrame(layout);
  }

  function updateChipStates() {
    if (!el.chips || !S) return;
    var scanBtn = el.chips.querySelector('[data-act="scan"]');
    if (scanBtn) {
      var done = S.card && S.card.scanned;
      scanBtn.querySelector('span').textContent = done ? '스캔 완료' : '스캔 (S)';
      scanBtn.classList.toggle('ok', !!done);
      scanBtn.disabled = !!done;
    }
    var denBtns = el.chips.querySelectorAll('[data-act^="den"]');
    for (var i = 0; i < denBtns.length; i++) {
      var v = parseInt(denBtns[i].getAttribute('data-act').replace('den', ''), 10);
      denBtns[i].classList.toggle('ok', S.den === v);
    }
  }

  function chipAct(act) {
    /* 일시정지·판 종료 중에는 칩이 눌려도 아무 일도 하지 않는다(포커스가 빠져나가 Space·Enter로
       눌려도 멈춘 판의 답이 제출되지 않게). 문제 준비 유예(readyT) 동안도 캔버스·키보드처럼
       입력을 받지 않는다 — 전에는 칩만 유예를 건너뛰어 시작 0.5초 안에 눌러도 정답 처리됐다 */
    if (!S || S.paused || S.phase !== 'run' || (S.readyT || 0) > 0) return;
    SFX.unlock();
    if (act === 'scan') return startScanAuto();
    if (act === 'unseal') return unsealCard(false);
    if (act === 'finite') return answerClassify(0);
    if (act === 'cycle') return answerClassify(1);
    if (act === 'confirm') return submitCycle();
    if (act === 'dot1') return toggleDot(0);
    if (act === 'dot2') return toggleDot(1);
    if (act === 'dot3') return toggleDot(2);
    if (act === 'den9') return fracDen(9);
    if (act === 'den90') return fracDen(90);
    if (act === 'den99') return fracDen(99);
    if (act === 'del') return fracType('del');
    if (act === 'assemble') return submitFrac();
    if (act.indexOf('choice') === 0) return pickChoice(parseInt(act.replace('choice', ''), 10) - 1);
  }

  /* ------------------------------------------------------------------ 클리어 */
  function stageClear() {
    if (!S || S.phase === 'clear') return;
    /* R10: 캠페인에서 한 문제도 통과하지 못한 채 스테이지가 끝나면(전부 시간 초과 등)
       클리어 보너스·진행 저장 대신 이 스테이지를 처음부터 다시 연다 — 전에는 0문제로도
       +180점 보너스와 '스테이지 클리어'가 저장돼 진행도가 올라갔다 */
    if (mode === 'campaign' && S.solved === 0) { retryStageZero(); return; }
    S.phase = 'clear';
    SFX.play('clear');
    S.score += 180 + Math.max(0, S.energy) * 25;
    run.stages.push({
      badge: curStage().badge, name: curStage().name,
      firstTry: S.stageStats.firstTry, total: S.stageStats.total,
      attempts: S.stageStats.attempts, correct: S.stageStats.correct
    });
    save.stageBy = save.stageBy || {}; save.clearedBy = save.clearedBy || {};
    var nextSt = Math.max(savedStageFor(level), S.stageIdx + 1);
    save.stageBy[level] = nextSt;
    if (S.stageIdx + 1 >= D.stages.length) { save.clearedBy[level] = true; run.cleared = true; }
    /* [R9] 클리어 시점의 누적 걸린 시간을 단계별로 남긴다 — 클리어 화면·인트로 체류는
       activeMs에 들어가지 않아 제외되고, '이 스테이지 다시'로 버린 시도는 stageBaseMs로 되돌아간다 */
    if (!save.elapsedLv) save.elapsedLv = { 1: 0, 2: 0 };
    run.elapsedMs = elapsed();
    save.elapsedLv[lvKey()] = Math.min(ELAPSED_CAP, run.elapsedMs);
    var prev = curStageBest()[S.stageIdx];
    if (!prev || S.score > prev.score) curStageBest()[S.stageIdx] = { score: S.score, grade: gradeOf(accNow(), S.score) };
    /* R10: 클리어 시점에 그때까지 쌓인 오개념(run.misses)을 저장에 반영한다 — 전에는
       writeFinalBest(최종 리포트·나가기) 때까지 저장되지 않아, 다음 스테이지로 넘어간 뒤
       탭을 닫으면 앞 스테이지의 오개념이 통째로 사라졌다 */
    flushMisses();
    writeSave();
    var last = S.stageIdx + 1 >= D.stages.length;
    run.carry = S.score;
    run.carryCombo = S.combo;              /* 스테이지가 바뀌어도 연속 정답 콤보는 판 전체 기준으로 이어 간다 */
    /* 클리어 카드의 정답률도 바로 옆 사이드 패널·이어지는 리포트와 같은 판(run) 전체 기준 —
       예전에는 이번 스테이지 값(accNow)이라 ②에서 한 번 틀린 뒤 ③을 다 맞히면 클리어 100%
       vs 사이드·리포트 86%로 어긋났다. 최고 콤보·점수처럼 판 전체 기준으로 맞춘다. */
    var acc = (run.attempts ? run.correct / run.attempts : accNow());
    el.clear_badge.textContent = last ? '★' : curStage().badge;
    el.clear_title.textContent = last ? '최종 검수 완료 — Ⅰ단원 클리어!' : '스테이지 클리어';
    el.clear_conc.innerHTML = last
      ? '다섯 스테이지를 모두 통과했어요. <b>유한·순환 판정</b>부터 <b>순환마디</b>, <b>순환소수의 분수 변환</b>까지 손으로 확인했습니다.'
      : '문제 <b>' + S.solved + '개</b>를 통과하고 다음 구역이 열렸어요.<br><span style="font-size:12.5px;color:#7d8da6">방금 확인한 개념 — ' + esc(curStage().concept) + '</span>';
    el.clear_rows.innerHTML =
      '<div><span>점수</span><b>' + S.score + '</b></div>' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '<em>%</em></b></div>' +
      '<div><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
      '<div><span>통과</span><b>' + S.solved + '<em>문제</em></b></div>';
    el.btn_clear_next.textContent = last ? '수업 리포트 →' : '다음 스테이지 →';
    el.btn_clear_next.dataset.last = last ? '1' : '0';
    el.btn_clear_report.style.display = last ? 'none' : '';
    show('clear');
  }

  /* R10: 0문제로 끝난 스테이지 재도전 — 버린 판의 집계·오개념을 되돌리고 같은 스테이지를
     새 판처럼 다시 시작한다('이 스테이지 다시'와 같은 되돌림, 진행도·기록은 저장하지 않는다) */
  function retryStageZero() {
    var st = S.stageStats;
    if (run) {
      run.attempts = Math.max(0, run.attempts - st.attempts);
      run.correct = Math.max(0, run.correct - st.correct);
      run.firstTry = Math.max(0, run.firstTry - st.firstTry);
      run.total = Math.max(0, run.total - st.total);
      Object.keys(st.misses).forEach(function (k) {
        run.misses[k] = (run.misses[k] || 0) - st.misses[k];
        if (run.misses[k] <= 0) delete run.misses[k];
      });
    }
    var idx = S.stageIdx;
    S.phase = 'clear';
    if (run) {
      run.carry = S.scoreBase;
      run.maxCombo = run.maxComboBase || 0;
      run.activeMs = run.stageBaseMs || 0;
      run.elapsedMs = 0;
    }
    document.body.classList.remove('fever');
    el.feed.className = 'feed';
    SFX.play('timeout');
    toast('한 문제도 통과하지 못했어요 — 이 스테이지를 다시 시작합니다');
    startStage(idx);
  }

  function accNow() {
    return S && S.stageStats.attempts ? S.stageStats.correct / S.stageStats.attempts : 1;
  }
  /* 판 전체 기준 최고 콤보 — 스테이지가 바뀌어도 이어서 센다 */
  function comboBest() { return Math.max((run && run.maxCombo) || 0, (S && S.maxCombo) || 0); }

  function endRun(reason) {
    if (!S || S.phase === 'clear') return;
    /* 무한·챌린지의 라인 소진 예약(650ms)이 일시정지 중에 닿으면, 멈춘 판 위로 리포트가 뜨면서
       일시정지 창이 그대로 남는 일이 있었다 — 리포트로 넘어가기 전에 일시정지를 닫는다 */
    if (S.paused) closePause();
    S.phase = 'clear';
    SFX.play(reason === 'line' ? 'hurt' : 'clear');
    run.stages.push({
      badge: stageBadge(), name: stageName(),
      firstTry: S.stageStats.firstTry, total: Math.max(1, S.stageStats.total),
      attempts: S.stageStats.attempts, correct: S.stageStats.correct
    });
    run.elapsedMs = elapsed();
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S.score);
    run.newRecord = false;
    if (mode === 'timeattack') {
      /* [R9] 0점으로 끝난 판도 첫 기록으로 남긴다 — 리포트·타이틀이 '아직 기록 없음' 대신
         0점 기록을 보여 주게(0점에는 등급 없음) */
      var prevTa = own(save.ta, 'score') ? save.ta.score : -1;
      if (prevTa < 0 || S.score > prevTa) {
        save.ta = (S.score > 0) ? { score: S.score, grade: grade, accuracy: acc, solved: S.solved }
          : { score: 0, accuracy: acc, solved: S.solved };
        run.newRecord = S.score > 0;
      }
    } else if (mode === 'endless') {
      var prevEn = own(save.endless, 'score') ? save.endless.score : -1;
      if (prevEn < 0 || S.score > prevEn) {
        save.endless = { score: S.score, solved: S.solved };
        run.newRecord = S.score > 0;
      }
    } else if (mode === 'challenge') {
      if (S.solved > (save.challenge.solved || 0) || S.score > (save.challenge.score || 0)) {
        run.newRecord = S.solved > 0 || S.score > 0;
        save.challenge = { score: Math.max(S.score, save.challenge.score || 0), solved: Math.max(S.solved, save.challenge.solved || 0) };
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
    if (score >= 2400) return 'S';
    if (score >= 1600) return 'A';
    if (score >= 900) return 'B';
    return 'C';
  }

  function writeFinalBest() {
    if (run.finalized) return;
    run.finalized = true;
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S ? S.score : 0);
    var score = S ? S.score : 0;
    /* '수업 모드 최고'(단계별 save.bestLv)는 캠페인 판만 갱신한다 — 타임어택·무한·챌린지는 점수 기준이 달라 따로 저장한다 */
    if (run.mode === 'campaign' && score > (curBest().score || 0)) {
      save.bestLv[lvKey()] = { score: score, grade: grade, accuracy: acc };
      run.newRecord = true;               /* 동점은 신기록이 아니다 */
    }
    flushMisses();
    writeSave();
  }

  /* 오개념 집계 — 아직 세이브에 저장하지 않은 몫(run.missMark 기준)만 더한다.
     스테이지 클리어·최종 리포트 때만 저장하면, 판 도중 일시정지→나가기나
     타임어택·무한·챌린지의 '처음부터 다시'로 판을 버릴 때 그때까지 틀린 오개념이
     통째로 사라졌다. 나갈 때·다시 시작할 때도 불러 주고, 바뀐 것이 있을 때만 저장한다
     (이중 집계 없음 — 같은 오답 뒤 두 번 나가도 그대로 유지). */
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

  /* ------------------------------------------------------------------ 리포트 */
  function renderReport() {
    if (!run) return;
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S ? S.score : 0);
    var misses = Object.keys(run.misses).map(function (k) {
      var c = D.codes[k] || { label: k, note: '' };
      return { code: k, count: run.misses[k], label: c.label, note: c.note };
    }).sort(function (a, b) { return b.count - a.count; }).slice(0, 3);
    var lastRow = run.stages.length ? run.stages[run.stages.length - 1] : null;
    var clearedLabel = run.cleared ? '⑤ 최종 검수까지'
      : (run.mode !== 'campaign' ? (run.mode === 'timeattack' ? '⏱ 60초 타임어택' : (run.mode === 'endless' ? '∞ 무한 검수' : '★ 챌린지'))
        : (lastRow ? lastRow.badge + ' ' + lastRow.name + '까지' : '기록 없음'));
    /* 5스테이지 완주 전 캠페인 리포트(클리어 화면의 '수업 리포트')는 '수업 중간 리포트' —
       전에는 ①만 깨고 열어도 '수업 마무리 리포트'라고 적혀 완주한 것처럼 보였다 */
    var midReport = (run.mode === 'campaign' && !run.cleared);
    /* 지도교사 한 줄은 미리 esc하지 않는다 — 공용 리포트 모듈(ArcadeReport의 rich 정제)이
       본문 전체를 한 번 이스케이프한 뒤 <b>·<em>·<small>만 되살린다. 여기서 esc까지 하면
       오개념 노트의 따옴표가 &quot; → &amp;quot;로 두 번 이스케이프돼 글자 그대로 보인다
       (c37b9b5 rich 정제 회귀).
       또 한 문제도 맞히지 못한 판(타임어택 0점·한 줄뿐인 챌린지)은 '판정은 맞았지만 시간에
       쫓겼어요'가 아니라 통과하지 못한 판으로 먼저 짚는다 — 예전에는 run.attempts만 보고
       시간 초과 1회에도 시간에 쫓겼다는 문장이 나왔다. */
    var teacher;
    var conceptMiss = misses.filter(function (m) { return m.code !== 'timeout'; })[0];
    if (conceptMiss) {
      teacher = '오늘은 <b>' + conceptMiss.label + '</b> 하나만 다시 짚어 주세요. ' + ((D.codes[conceptMiss.code] || {}).note || '');
    } else if (!run.attempts || run.correct === 0) {
      teacher = '이번 판에는 검수를 통과하지 못했어요. <b>분모를 소인수로 쪼개는 것</b>부터 다시 해 보게 하세요.';
    } else if (misses.length) {
      teacher = '판정은 맞았지만 <b>시간에 쫓겼어요</b>. 카드를 스캔하는 손을 먼저 익히게 해 주세요.';
    } else {
      teacher = midReport
        ? '지금까지 모든 카드를 한 번에 통과했어요. 다음 스테이지에서도 <b>2와 5만 남으면 유한</b>이라는 기준을 확인해 보게 하세요.'
        : '모든 카드를 한 번에 통과했어요. <b>2와 5만 남으면 유한</b>이라는 기준을 학생이 직접 설명하게 해 보세요.';
    }
    window.ArcadeReport.mount(el.report_mount, {
      title: run.mode === 'campaign' ? (midReport ? '수업 중간 리포트' : '수업 마무리 리포트')
        : (run.mode === 'timeattack' ? '60초 타임어택 리포트' : (run.mode === 'endless' ? '무한 검수 리포트' : '챌린지 리포트')),
      unitLabel: D.unitLabel,
      modeLabel: (run.mode === 'campaign' ? '수업 모드' : (run.mode === 'timeattack' ? '타임어택' : (run.mode === 'endless' ? '무한 검수' : '챌린지')))
        + ' · ' + levelInfo().name + '(' + levelInfo().tag + ')',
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
        { label: '난이도', value: levelInfo().name + ' ' + levelInfo().tag },
        { label: '검수한 문제', value: run.total + '개' },
        { label: '최고 콤보', value: comboBest() + '연속' },
        { label: '남은 라인', value: (S && mode !== 'timeattack' ? S.energy + '/' + S.maxEnergy : '—') }
      ]
    });
    var score0 = S ? S.score : 0;
    /* [R10] 0점으로 끝난 타임어택·무한·챌린지는 등급이 없다 — 점수 없이 'C' 등급이 리포트 머리·
       인증 카드에 찍혔다(저장 기록에는 넣지 않았는데 화면만 남아 있었음) */
    var noGrade = run.mode !== 'campaign' && score0 <= 0;
    if (noGrade) {
      /* 공용 report.js는 등급을 못 받으면 'C'로 채우므로, 마운트 뒤 배지를 치운다(공용 파일은 그대로) */
      var gb = el.report_mount.querySelector('.grade-badge');
      if (gb) { gb.style.display = 'none'; gb.setAttribute('aria-hidden', 'true'); gb.setAttribute('data-grade', '-'); gb.textContent = ''; }
    }
    /* [R10] 한 번도 통과하지 못한 판(0점 타임어택·무한 등)의 '첫 시도 정답 0/0'은 '—'로 — 분모 0을 보여 주지 않는다 */
    if (!run.total) {
      var statCards = el.report_mount.querySelectorAll('.rep-stat');
      for (var cI = 0; cI < statCards.length; cI++) {
        var lab = statCards[cI].querySelector('span');
        if (lab && lab.textContent === '첫 시도 정답') {
          var bEl = statCards[cI].querySelector('b');
          if (bEl) bEl.textContent = '—';
          break;
        }
      }
      var barVs = el.report_mount.querySelectorAll('.rep-bar .v');
      for (var bI = 0; bI < barVs.length; bI++) barVs[bI].textContent = '—';
    }
    /* 리포트 하단 버튼 문구 — 비캠페인 리포트(타임어택·무한·챌린지)에서도 '스테이지 선택'이라고
       적혀 있었는데 실제로는 타이틀로 간다. 캠페인 리포트만 '스테이지 선택' 유지 */
    if (el.btn_report_stage) el.btn_report_stage.textContent = run.mode === 'campaign' ? '스테이지 선택' : '타이틀로';
    var score = S ? S.score : 0;
    var isNew = !!run.newRecord && score > 0;
    var modeBest = run.mode === 'campaign' ? (curBest().score || 0)
      : run.mode === 'timeattack' ? (save.ta.score || 0)
        : run.mode === 'endless' ? (save.endless.score || 0) : (save.challenge.score || 0);
    /* [R9] 0점 완주도 타임어택·무한은 첫 기록으로 남으므로(score:0 키 존재) 기록 유무를 따로 본다.
       기록이 정말 없는 판(챌린지 첫 실수 등)만 '아직 기록 없음'으로 보여 준다 */
    var hasRec = run.mode === 'campaign' ? (curBest().score || 0) > 0
      : run.mode === 'timeattack' ? own(save.ta, 'score')
        : run.mode === 'endless' ? own(save.endless, 'score')
          : ((save.challenge.solved || 0) > 0 || (save.challenge.score || 0) > 0);
    var bestShown = Math.max(modeBest, score);
    el.report_cert.innerHTML =
      '<div class="cert">' +
        (isNew ? '<span class="cert-new">NEW BEST</span>' : '') +
        '<div class="cert-top"><span>PICKLE ARCADE · G2 UNIT 1</span><span>소수 검수 컨베이어</span></div>' +
        (noGrade
          ? '<div class="cert-grade" data-grade="-" aria-label="등급 없음">–</div>'
          : '<div class="cert-grade" data-grade="' + grade + '">' + grade + '</div>') +
        '<div class="cert-score">' + score + '<span>점</span></div>' +
        '<div class="cert-rows">' +
          '<div><span>정답률</span><b>' + Math.round(acc * 100) + '%</b></div>' +
          '<div><span>첫 시도 정답</span><b>' + (run.total ? run.firstTry + '/' + run.total : '—') + '</b></div>' +
          '<div><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
        '</div>' +
        '<div class="cert-foot">' + new Date().toLocaleDateString('ko-KR') + ' · 이 기기에만 저장됨</div>' +
        '<div class="cert-best">' + ((hasRec || score > 0) ? '개인 최고 ' + bestShown + '점' : '아직 개인 최고 기록이 없어요') + '</div>' +
      '</div>';
    el.record_ribbon.classList.toggle('on', !!isNew);
    if (run.mode === 'campaign') {
      /* [R10] 등급이 비어 있으면(손상 저장값 정제 등) '-등급'을 찍지 않고 점수만 보여 준다 */
      el.report_best.textContent = '최고 기록 ' + (curBest().score || 0) + '점' + (curBest().grade ? ' · ' + curBest().grade + '등급' : '') + ' · 진행 ' + savedStageFor(level) + '/' + D.stages.length;
    } else if (!hasRec && modeBest <= 0) {
      /* 기록이 정말 없을 때만 — 0점 완주 기록(타임어택·무한)은 아래에서 '최고 0점'으로 보여 준다 */
      el.report_best.textContent = (run.mode === 'timeattack' ? '타임어택' : (run.mode === 'endless' ? '무한 검수' : '챌린지'))
        + ' 아직 기록이 없어요 — 한 문제라도 통과하면 기록돼요.';
    } else if (run.mode === 'timeattack') {
      el.report_best.textContent = '타임어택 최고 ' + modeBest + '점' + (save.ta.grade ? ' · ' + save.ta.grade + '등급' : '') + ' · 문제 ' + (save.ta.solved || 0) + '개 검수';
    } else if (run.mode === 'endless') {
      el.report_best.textContent = '무한 검수 최고 ' + modeBest + '점 · 문제 ' + (save.endless.solved || 0) + '개 검수';
    } else {
      el.report_best.textContent = '챌린지 최고 ' + (save.challenge.solved || 0) + '문제 · ' + modeBest + '점';
    }
  }

  /* ---------------------------------------------------------------- 난이도 선택
     타이틀의 1단계(쉬움)/2단계(도전) — 잠금 없이 둘 다 바로 고른다(중1 2단원과 같은 UX).
     기본값은 1단계이고, 사용자가 직접 고른 단계만 세이브(level·levelPicked)에 남는다. */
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
    if (el.diff_note) el.diff_note.textContent = levelInfo().note;
    if (el.hud_lv) {
      el.hud_lv.textContent = levelInfo().name;
      el.hud_lv.title = levelInfo().name + ' · ' + levelInfo().tag + ' — ' + levelInfo().note;
      el.hud_lv.className = 'hud-lv lv' + level;
    }
    if (el.help_level) el.help_level.textContent = levelInfo().name + '(' + levelInfo().tag + ')';
  }
  function setLevel(next, quiet) {
    next = next === 2 ? 2 : 1;
    if (!quiet) {
      save.level = next; save.levelPicked = true;
      writeSave();          /* 최상위 stage·cleared·best 요약은 writeSave가 양 난이도에서 합쳐 쓴다 */
    }
    if (next === level) { refreshDiffUI(); return; }
    level = next;
    refreshDiffUI();
    paintTitle();
    if (!quiet) toast(levelInfo().name + ' · ' + levelInfo().tag + ' — ' + levelInfo().note);
  }

  /* ---------------------------------------------------------------- 타이틀 */
  function paintTitle() {
    var parts = [];
    var cbT = curBest();
    /* [R10] 등급이 비어 있으면(손상 저장값 정제 등) '-등급'을 찍지 않고 점수만 보여 준다 */
    if (cbT && cbT.score) parts.push(levelInfo().name + ' 최고 <b>' + cbT.score + '점</b>' + (cbT.grade ? ' · ' + esc(cbT.grade) + '등급' : ''));
    var cst = savedStageFor(level);
    var lvCleared = savedClearedFor(level);
    if (cst > 0) parts.push('진행 <b>' + cst + '/' + D.stages.length + '</b>' + (lvCleared ? ' (완주)' : ''));
    /* [R9] 0점 완주도 타임어택·무한은 기록으로 남는다(own 'score' 키 존재) — 타이틀에 그대로 표시 */
    if (save.ta && own(save.ta, 'score')) parts.push('타임어택 <b>' + save.ta.score + '점</b>');
    if (save.endless && own(save.endless, 'score')) parts.push('무한 <b>' + save.endless.score + '점</b>');
    if (save.challenge && save.challenge.solved) parts.push('챌린지 <b>' + save.challenge.solved + '문항</b>');
    el.title_best.innerHTML = parts.length ? parts.join(' · ') : '아직 기록이 없어요 — 첫 카드를 검수해 보세요.';
    /* 완주한 단계에는 '이어하기'를 띄우지 않는다 — 예전에는 5/5 (완주)에서도 이어하기가 보여
       눌렀을 때 1/5 인트로가 열렸다. 완주 뒤 큰 버튼은 '처음부터 다시 도전'으로 바꾼다 */
    el.btn_continue.style.display = (cst > 0 && cst < D.stages.length && !lvCleared) ? '' : 'none';
    if (el.btn_start) el.btn_start.innerHTML = ((lvCleared || cst >= D.stages.length) ? '처음부터 다시 도전' : '검수 시작') + ' <span class="k">Enter</span>';
    sizeTitle();
  }

  /* ------------------------------------------------------------------ 인트로 */
  function openIntro(idx) {
    idx = clamp(idx || 0, 0, D.stages.length - 1);
    var st = stageList()[idx];
    el.intro_step.textContent = (idx + 1) + ' / ' + D.stages.length;
    el.intro_dots.innerHTML = D.stages.map(function (s, i) {
      return '<span class="idot' + (i < idx ? ' done' : (i === idx ? ' on' : '')) + '"></span>';
    }).join('');
    el.intro_badge.textContent = st.badge;
    el.intro_name.textContent = st.name;
    el.intro_concept.innerHTML = esc(st.concept);
    el.intro_text.innerHTML = markDots(st.text);
    el.intro_tip.innerHTML = markDots(st.tip);
    el.intro_rounds.textContent = levelInfo().name + '(' + levelInfo().tag + ') · 문제 ' + st.rounds.length + '개 · 약 3~4분';
    el.btn_intro_go.dataset.idx = String(idx);
    show('intro');
  }

  /* ---------------------------------------------------------------- 기록실 */
  /* 스테이지 막대의 분모 — 수업 모드 점수는 스테이지를 지날수록 쌓이므로(이월)
     스테이지마다 '그 스테이지까지의 최대 도달 점수'(완벽 플레이 기준)로 나눈다.
     5200 하나로 나누면 초반 스테이지 막대가 10% 안팎으로 납작했다. */
  var STAGE_BAR_MAX = [1150, 2600, 3950, 5600, 6900];
  function stageBarMax(i) {
    return STAGE_BAR_MAX[Math.max(0, Math.min(STAGE_BAR_MAX.length - 1, i))];
  }
  function openRecords() {
    var m = save.misses || {};
    var top = Object.keys(m).sort(function (a, b) { return m[b] - m[a]; }).slice(0, 3);
    var sbNow = curStageBest();
    var stageBars = D.stages.map(function (st, i) {
      var b = sbNow[i];
      var r = b ? clamp((b.score || 0) / stageBarMax(i), 0, 1) : 0;
      var cls = r >= 0.8 ? 'fill' : (r >= 0.55 ? 'fill mid' : 'fill low');
      return '<div class="rec-bar"><span class="nm">' + st.badge + ' ' + esc(st.short || st.name) + '</span>' +
        '<span class="track"><span class="' + cls + '" style="width:' + Math.round(r * 100) + '%"></span></span>' +
        '<span class="v">' + (b ? b.score + '점' : '—') + '</span></div>';
    }).join('');
    var cb = curBest(), ob = otherBest();
    var otherLv = D.levelInfo(level === 1 ? 2 : 1);
    var otherBits = [];
    if (ob && ob.score) otherBits.push(otherLv.name + ' 최고 ' + ob.score + '점' + (ob.grade ? ' · ' + esc(ob.grade) + '등급' : ''));
    var oStage = savedStageFor(otherLv.id);
    if (oStage > 0) otherBits.push('진행 ' + oStage + '/' + D.stages.length + (savedClearedFor(otherLv.id) ? ' (완주)' : ''));
    var otherLine = otherBits.length ? ('<p class="rec-other">' + otherBits.join(' · ') + '</p>') : '';
    el.records_mount.innerHTML =
      '<div class="rec-grid">' +
        '<div class="rec-card"><h4>🎓 수업 모드 최고 · ' + levelInfo().name + '</h4><div class="big"><b>' + (cb.score || 0) + '</b><span>점</span>' +
          '<span class="grade">' + esc(cb.grade || '-') + '</span></div>' +
          '<p>정답률 ' + (cb.accuracy ? Math.round(cb.accuracy * 100) : 0) + '% · 진행 ' + savedStageFor(level) + '/' + D.stages.length + (savedClearedFor(level) ? ' (완주)' : '') + '</p>' + otherLine + '</div>' +
        '<div class="rec-card"><h4>⏱ 60초 타임어택</h4><div class="big"><b>' + (save.ta.score || 0) + '</b><span>점</span>' +
          '<span class="grade">' + esc(save.ta.grade || '-') + '</span></div>' +
          '<p>문제 ' + (save.ta.solved || 0) + '개 검수</p></div>' +
        '<div class="rec-card"><h4>∞ 무한 검수</h4><div class="big"><b>' + (save.endless.score || 0) + '</b><span>점</span></div>' +
          '<p>문제 ' + (save.endless.solved || 0) + '개 검수</p></div>' +
        '<div class="rec-card"><h4>★ 챌린지</h4><div class="big"><b>' + (save.challenge.solved || 0) + '</b><span>문항</span></div>' +
          '<p>최고 ' + (save.challenge.score || 0) + '점 · 실수 1회면 종료</p></div>' +
        '<div class="rec-card rec-wide"><h4>📦 스테이지별 최고 · ' + levelInfo().name + '</h4><div class="rec-bars">' + stageBars + '</div></div>' +
        '<div class="rec-card rec-wide"><h4>🚨 누적 오개념</h4>' +
          (top.length ? '<div class="rec-miss">' + top.map(function (k) {
            var c = D.codes[k] || { label: k };
            /* 학생 화면에는 코드 문자열(reduce-skip 등) 대신 오개념 이름만 보여 준다 */
            return '<div><b>' + esc(c.label) + '</b><em>' + m[k] + '회</em></div>';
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
    /* [R10] 일시정지 동안 타임어택 벽시계는 멈춰 있어야 한다 — 멈춘 시각을 적어 두고 재개 때 마감을 미룬다 */
    if (mode === 'timeattack' && S.taEnd) S.taPauseAt = performance.now();
    el.pause.classList.add('on');
    syncModalInert();
    el.pause_stage.textContent = stageBadge() + ' ' + stageName();
    el.pause_score.textContent = S.score + '점';
    /* R9·R10: 일시정지 카드도 클리어·사이드·리포트와 같은 판(run) 전체 기준 — 정답률·최고 콤보를
       판 전체 값으로 보여 준다(전에는 지금 콤보 S.combo만 있어 화면마다 달라 보였다) */
    el.pause_rows.innerHTML =
      '<div><span>검수</span><b>' + S.solved + (mode === 'campaign' ? '/' + S.totalRounds : '') + '</b></div>' +
      '<div><span>정답률</span><b>' + (run && run.attempts ? Math.round(run.correct / run.attempts * 100) + '%' : '—') + '</b></div>' +
      '<div><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
      '<div><span>라인</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
    el.btn_pause_sound.textContent = SFX.enabled() ? '소리 끄기' : '소리 켜기';
    /* 타임어택·무한·챌린지는 스테이지가 아니라 판 전체를 새로 시작한다 */
    if (el.btn_pause_restart) el.btn_pause_restart.textContent = (mode === 'campaign') ? '이 스테이지 다시' : '처음부터 다시';
    /* 키보드 사용자가 일시정지 창 안에서 바로 조작하게 '계속하기'로 포커스를 옮긴다 */
    try { if (el.btn_resume) el.btn_resume.focus(); } catch (e) {}
    SFX.play('pause');
  }

  function closePause() {
    if (!S || !S.paused) return;
    S.paused = false;
    if (run.pauseStart) { run.pauseMs += now() - run.pauseStart; run.pauseStart = 0; }
    if (mode === 'timeattack' && S.taPauseAt) {
      var taHold = performance.now() - S.taPauseAt;
      S.taStart += taHold; S.taEnd += taHold; S.taPauseAt = 0;
    }
    el.pause.classList.remove('on');
    syncModalInert();
    /* 일시정지 창 안에 있던 포커스가 사라진 버튼에 남아 엉뚱한 곳이 눌리지 않게 내려놓는다 */
    try { if (document.activeElement && el.pause.contains(document.activeElement)) document.activeElement.blur(); } catch (e) {}
    lastTs = 0;
  }

  /* ------------------------------------------------------------------ 모달 포커스
     모달(도움말·일시정지)이 떠 있을 때 Tab 포커스가 그 안에서만 돌게 한다.
     예전에는 Tab이 뒤 화면의 HUD·보드 칩 버튼으로 빠져나가,
     · 일시정지 중 포커스된 '유한' 칩을 Space로 누르면 멈춘 판인데도 답이 제출되고,
     · 일시정지에서 '나가기'에 포커스가 간 채 Enter를 누르면 나가기가 아니라 계속하기가 됐으며,
     · 도움말이 열린 타이틀 화면에서 Enter가 뒤의 '검수 시작'을 눌러 인트로로 넘어갔다. */
  /* 모달이 열린 동안 배경을 inert로 잠근다 — 포인터·Tab·스크린리더가 뒤 화면으로 새지 않게.
     도움말(#help)은 .app 밖에 있어 .app을, 일시정지(#pause)는 .app 안(.play-shell 옆)에 있어
     .play-shell을 잠근다. inert 미지원 환경은 focusin 가드가 모달 안으로 포커스를 돌려놓는다. */
  function setInert(node, on) {
    if (node && 'inert' in node) { try { node.inert = !!on; } catch (e) {} }
  }
  function topModal() {
    if (el.help && el.help.classList.contains('on')) return el.help;
    if (el.pause && el.pause.classList.contains('on')) return el.pause;
    return null;
  }
  function syncModalInert() {
    var helpOn = !!(el.help && el.help.classList.contains('on'));
    var pauseOn = !!(el.pause && el.pause.classList.contains('on'));
    setInert(document.querySelector('.app'), helpOn);
    setInert(document.querySelector('.play-shell'), pauseOn);
  }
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
  /* 탭·클릭으로 보이는 버튼·링크에 포커스가 있으면 Enter를 그 버튼에 양보한다 —
     타이틀의 모드 카드·사운드·도움말 버튼과 인트로의 '← 나가기'에서 Enter가
     기본 동작(검수 시작)으로 가로채지지 않게. 화면이 바뀌며 숨은 버튼에 남은
     포커스는 offsetParent가 null이라 걸러진다. */
  function focusedControl() {
    var a = document.activeElement;
    return !!(a && a !== document.body && a.offsetParent !== null && (a.tagName === 'BUTTON' || a.tagName === 'A'));
  }
  var helpReturn = null;
  function openHelp() {
    if (!el.help) return;
    helpReturn = document.activeElement;
    el.help.classList.add('on');
    syncModalInert();
    try { if (el.btn_help_close) el.btn_help_close.focus(); } catch (e) {}
  }
  function closeHelp() {
    if (!el.help) return;
    var wasInHelp = el.help.contains(document.activeElement);
    el.help.classList.remove('on');
    syncModalInert();  /* inert를 먼저 풀어야 아래 포커스 복귀가 배경 버튼에 먹는다 */
    var back = helpReturn;
    helpReturn = null;
    /* 도움말을 열었던 버튼(#btn-how 등)으로 포커스를 되돌린다 — 예전에는 blur만 해서
       키보드 사용자가 탭 순서를 처음부터 다시 찾아야 했다 */
    if (wasInHelp && back && back !== document.body && document.contains(back) && back.offsetParent !== null && typeof back.focus === 'function') {
      try { back.focus(); } catch (e) {}
    } else {
      try { if (el.btn_help_close) el.btn_help_close.blur(); } catch (e) {}
    }
  }

  function restartStage() {
    if (!S) return;
    /* 타임어택·무한·챌린지 '처음부터 다시' — 버린 판에서 틀린 오개념은 기록실에 남긴다.
       캠페인 '이 스테이지 다시'는 아래에서 이번 스테이지 몫을 되돌려 저장하지 않는다. */
    if (mode !== 'campaign') flushMisses();
    /* 버린 판의 집계·오개념을 되돌린다 */
    var st = S.stageStats;
    if (run) {
      run.attempts = Math.max(0, run.attempts - st.attempts);
      run.correct = Math.max(0, run.correct - st.correct);
      run.firstTry = Math.max(0, run.firstTry - st.firstTry);
      run.total = Math.max(0, run.total - st.total);
      Object.keys(st.misses).forEach(function (k) {
        run.misses[k] = (run.misses[k] || 0) - st.misses[k];
        if (run.misses[k] <= 0) delete run.misses[k];
      });
      /* 비캠페인은 flushMisses로 이미 저장한 몫을 되돌린 판에서 뺐으므로 기준도 비운다 —
         다음 오답이 이중·누락 없이 집계되게. 캠페인은 앞 스테이지의 오개념(run.misses)을
         아직 저장하지 않았으므로 기준(missMark)을 건드리지 않는다 */
      if (mode !== 'campaign') run.missMark = JSON.parse(JSON.stringify(run.misses || {}));
    }
    var idx = S.stageIdx;
    var carry = S.scoreBase;
    closePause();
    /* 무한·타임어택을 '다시'로 새로 시작할 때 이전 판의 일시정지 시간·시작 시각·최고 콤보가
       남지 않게(리포트 '걸린 시간'이 짧아지고 지난 판 콤보가 이어 보이던 것을 초기화) */
    if (mode !== 'campaign' && run) {
      run.pauseMs = 0; run.pauseStart = 0;
      run.startAt = now();
      run.maxCombo = 0;
      run.carryCombo = 0;
      run.activeMs = 0; run.priorMs = 0; run.elapsedMs = 0;
    }
    el.feed.className = 'feed';
    if (mode === 'campaign') {
      run.carry = carry;
      /* 버린 이 스테이지에서 올린 최고 콤보는 되돌린다(이전 스테이지까지의 기록만 남긴다) */
      run.maxCombo = run.maxComboBase || 0;
      /* 버린 이 스테이지에서 보낸 플레이 시간도 되돌린다(이전 스테이지까지의 누적만 남긴다) */
      run.activeMs = run.stageBaseMs || 0;
      run.elapsedMs = 0;
      startStage(idx);
    } else {
      startStage(0);
    }
  }

  function exitToTitle() {
    /* 일시정지→나가기로 판을 버려도 그때까지 틀린 오개념은 기록실에 남긴다 */
    if (run) flushMisses();
    closePause();
    S = null; B = null;
    el.feed.className = 'feed';
    el.chips.className = 'chips';
    el.chips.innerHTML = '';
    document.body.classList.remove('fever');
    if (el.boss_tag) el.boss_tag.classList.remove('on');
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
    if (!S || !S.hit) return null;
    for (var i = S.hit.length - 1; i >= 0; i--) {
      var h = S.hit[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }

  function pointerDown(e) {
    if (screen !== 'play' || !S || S.paused || S.phase !== 'run' || S.sub.phase !== 'run') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;   /* 우클릭·중클릭 무시 */
    SFX.unlock();
    var p = canvasPoint(e);
    var h = hitAt(p.x, p.y);
    S.hl = -1;
    if (!S.task) return;

    if (S.readyT > 0) return;

    if (S.task.kind === 'classify') {
      if (h && h.id === 'seal') { unsealCard(false); return; }
      if (h && h.id === 'bin') { answerClassify(h.bin); return; }
      /* 스캔이 끝난 카드도 눌러서 칸으로 끌어 던질 수 있다 — 예전에는 !scanned 일 때만
         press를 시작해 '스캔 → 카드를 칸으로 밀기'가 먹히지 않았다. */
      if (h && h.id === 'card' && S.card) {
        /* 다른 손가락이 이미 카드를 누르고 있으면 두 번째 손가락은 무시 —
           두 손가락으로 눌러도 누름 주체(pointerId)가 바뀌지 않게 */
        if (S.press) return;
        S.press = { id: e.pointerId, x: p.x, y: p.y, moved: false };
        if (!S.card.scanned) startScanHold();
        /* 마우스도 포인터 캡처 — 캔버스 밖에서 손을 떠도 pointerup이 여기로 들어와 놓친다 */
        try { el.wrap.setPointerCapture(e.pointerId); } catch (err) {}
        return;
      }
      return;
    }
    if (S.task.kind === 'cycle') {
      if (h && h.id === 'digit') { toggleDot(h.i); return; }
      if (h && h.id === 'confirm') { submitCycle(); return; }
      return;
    }
    if (S.task.kind === 'frac') {
      if (h && h.id === 'key') { fracType(h.v); return; }
      if (h && h.id === 'del') { fracType('del'); return; }
      if (h && h.id === 'den') { fracDen(h.v); return; }
      if (h && h.id === 'submit') { submitFrac(); return; }
      return;
    }
    if (S.task.kind === 'choice') {
      if (h && h.id === 'choice') { pickChoice(h.i); return; }
    }
  }

  function pointerMove(e) {
    if (screen !== 'play' || !S || S.paused) return;
    var p = canvasPoint(e);
    if (S.press && S.card) {
      if (S.press.id !== undefined && e.pointerId !== undefined && e.pointerId !== S.press.id) return;
      var dx = p.x - S.press.x, dy = p.y - S.press.y;
      if (!S.press.moved && (Math.abs(dx) > 26 || Math.abs(dy) > 26)) {
        S.press.moved = true;
        if (S.card) { S.card.hold = false; S.card.auto = false; }
        S.drag = { active: true, id: e.pointerId, x: p.x, y: p.y };
      }
      if (S.drag && S.drag.active) {
        S.drag.x = p.x; S.drag.y = p.y;
        var hb = hitAt(p.x, p.y);
        if (hb && hb.id === 'bin') S.hl = hb.bin;
        else if (dx <= -45) S.hl = 0;
        else if (dx >= 45) S.hl = 1;
        else S.hl = -1;
      }
      return;
    }
    if (S.task && S.task.kind === 'classify') {
      var h = hitAt(p.x, p.y);
      S.hl = (h && h.id === 'bin') ? h.bin : -1;
      if (e.pointerType === 'mouse') el.wrap.style.cursor = (h && (h.id === 'bin' || h.id === 'card')) ? 'pointer' : 'default';
    } else if (S.task && S.task.kind === 'frac') {
      var h2 = hitAt(p.x, p.y);
      if (e.pointerType === 'mouse') el.wrap.style.cursor = h2 ? 'pointer' : 'default';
    }
  }

  /* 멀티터치 — 누름·끌기의 주체(pointerId)가 아닌 손가락이 떨어지거나 취소돼도
     진행 중인 스캔 홀드·드래그를 놓지 않는다. 예전에는 다른 손가락이 빈 곳을 탭하고
     떼기만 해도 누르고 있던 카드의 스캔이 끊겼다(S 키 자동 스캔도 취소됐다). */
  function pointerUp(e) {
    if (!S) return;
    var p = canvasPoint(e);
    if (S.press) {
      if (S.press.id !== undefined && e.pointerId !== undefined && e.pointerId !== S.press.id) return;
      if (S.drag && S.drag.active) {
        if (S.drag.id !== undefined && e.pointerId !== undefined && e.pointerId !== S.drag.id) return;
        var h = hitAt(p.x, p.y);
        var fdx = p.x - S.press.x, fdy = p.y - S.press.y;
        S.drag = null;
        S.hl = -1;
        if (h && h.id === 'bin') answerClassify(h.bin);
        else if (Math.abs(fdx) >= 45 && Math.abs(fdx) >= Math.abs(fdy) * 0.7) answerClassify(fdx < 0 ? 0 : 1);
        S.press = null;
        return;
      }
      if (S.card) S.card.hold = false;
      S.press = null;
    }
  }

  /* 누르다 만 동작 취소 — 판정·제출 없이 누름·끌기·스캔 홀드만 놓는다(자동 스캔은 유지) */
  function cancelPress() {
    if (!S) return;
    S.press = null;
    S.drag = null;
    if (S.card) S.card.hold = false;
  }

  function bindInput() {
    var wrap = el.wrap;
    wrap.addEventListener('pointerdown', pointerDown);
    wrap.addEventListener('pointermove', pointerMove);
    wrap.addEventListener('pointerup', pointerUp);
    wrap.addEventListener('pointercancel', function (e) {
      if (S && S.press && S.press.id !== undefined && e.pointerId !== undefined && e.pointerId !== S.press.id) return;
      cancelPress();
    });
    wrap.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') S && (S.hl = -1); });
    /* 길게 눌러 스캔할 때 브라우저 메뉴·선택이 끼어들지 않게 */
    wrap.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    /* 포인터 캡처가 안 되는 환경에서 캔버스 밖에서 손을 떼거나 취소된 경우 —
       판정하지 않고 누름·끌기만 거둔다(취소만 수행) */
    function outsideCancel(e) {
      if (screen !== 'play' || !S) return;
      if (e.target && e.target.nodeType === 1 && wrap.contains(e.target)) return;
      if (S.press && S.press.id !== undefined && e.pointerId !== undefined && e.pointerId !== S.press.id) return;
      cancelPress();
    }
    window.addEventListener('pointerup', outsideCancel);
    window.addEventListener('pointercancel', outsideCancel);

    if (el.chips) {
      el.chips.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-act]') : null;
        if (b) chipAct(b.getAttribute('data-act'));
      });
    }

    document.addEventListener('keydown', function (e) {
      var k = e.key;
      var lk = k.toLowerCase();
      if (e.repeat) return;               /* 키를 붙잡고 있어도 화면 전환·제출이 연타되지 않게 */
      if (lk === 'm') { toggleSound(); return; }
      /* 도움말 창이 떠 있으면 Tab은 그 안에서만 돌고, Enter가 뒤 화면의 '검수 시작'을 누르지 않는다 */
      if (el.help && el.help.classList.contains('on')) {
        if (k === 'Tab') { trapTab(el.help, e); return; }
        if (k === 'Escape') { e.preventDefault(); closeHelp(); }
        return;
      }
      if (k === 'Escape') {
        if (screen === 'play') { if (S && S.paused) closePause(); else openPause(); return; }
        if (screen === 'intro' || screen === 'records') { show('title'); return; }
        if (screen === 'clear') {
          /* 클리어 화면에서 바로 빠져나가더라도 이 판의 최고 기록·오개념은 남긴다 */
          if (run) { run.elapsedMs = elapsed(); writeFinalBest(); }
          paintTitle(); show('title'); return;
        }
        if (screen === 'report') { paintTitle(); show('title'); return; }
        return;
      }
      if (el.pause.classList.contains('on')) {
        if (k === 'Tab') { trapTab(el.pause, e); return; }
        if (k === 'Enter') {
          /* 포커스된 일시정지 버튼('이 스테이지 다시'·'나가기' 등)은 그 버튼이 눌리게 양보하고,
             포커스가 없을 때만 Enter=계속하기로 동작한다 */
          var aeP = document.activeElement;
          if (aeP && aeP !== document.body && aeP.offsetParent !== null && (aeP.tagName === 'BUTTON' || aeP.tagName === 'A')) return;
          e.preventDefault(); closePause();
        }
        return;
      }
      if (screen === 'title' && k === 'Enter') {
        var aeT = document.activeElement;
        if (aeT && aeT.closest && aeT.closest('#diff-pick')) {
          /* 아직 안 고른 칩이면 기본 클릭으로 단계를 고르게 두고, 이미 고른 칩이면 바로 시작 */
          var chip = aeT.closest('.dp-chip');
          if (!chip || !chip.classList.contains('on')) return;
        } else if (focusedControl()) return;   /* 포커스된 모드 카드·사운드·도움말 버튼은 그 버튼이 눌리게 */
        e.preventDefault();
        SFX.unlock();
        openIntro(0);   /* 타이틀 Enter(검수 시작·처음부터 다시 도전)는 1스테이지부터 — 이어하기만 resumeIdx() */
        return;
      }
      if (screen === 'intro' && k === 'Enter') {
        if (focusedControl()) return;   /* 포커스된 '← 나가기'·'검수 시작' 버튼은 그 버튼이 눌리게 */
        e.preventDefault();
        newRun('campaign', parseInt(el.btn_intro_go.dataset.idx, 10) || 0);
        return;
      }
      /* 클리어·리포트 화면 Enter — 포커스가 버튼에 없으면 주 행동을 누른다(형제 단원과 같은 키보드 길) */
      if (screen === 'clear' && (k === 'Enter' || k === ' ')) {
        if (focusedControl()) return;
        e.preventDefault();
        el.btn_clear_next.click();
        return;
      }
      if (screen === 'report' && k === 'Enter') {
        if (focusedControl()) return;
        e.preventDefault();
        el.btn_report_again.click();
        return;
      }
      if (screen !== 'play' || !S || S.paused || !S.task || S.sub.phase !== 'run') return;
      if (S.readyT > 0) return;           /* 문제가 준비되기 전 키 입력은 받지 않는다 */

      /* 하단 칩 버튼이나 HUD 버튼(✕ 일시정지·⏸ 등)에 포커스가 남아 있으면 Enter·Space는
         그 버튼의 클릭에 양보한다 — 칩을 누른 뒤 이어 친 키가 칩 클릭과 게임 동작으로 두 번
         처리되지 않게, HUD 버튼에서 Enter를 눌렀을 때 답이 제출되지 않게 */
      var aeC = document.activeElement;
      if ((k === 'Enter' || k === ' ') && aeC && aeC !== document.body && aeC.getClientRects().length &&
        ((el.chips && el.chips.contains(aeC)) || (aeC.closest && aeC.closest('.hud')))) return;

      if (S.task.kind === 'classify') {
        if (k === 'ArrowLeft' || k === 'Enter') { e.preventDefault(); answerClassify(0); return; }
        if (k === 'ArrowRight' || k === ' ') { e.preventDefault(); answerClassify(1); return; }
        if (lk === 's') { e.preventDefault(); startScanAuto(); return; }
        if (lk === 'r') { e.preventDefault(); unsealCard(false); return; }
      } else if (S.task.kind === 'cycle') {
        if (/^[1-3]$/.test(k)) { e.preventDefault(); toggleDot(parseInt(k, 10) - 1); return; }
        if (k === 'Enter' || k === ' ') { e.preventDefault(); submitCycle(); return; }
        if (k === 'Backspace') { e.preventDefault(); S.dots = {}; syncChips(); SFX.play('dotOff'); return; }
      } else if (S.task.kind === 'frac') {
        if (/^[0-9]$/.test(k)) { e.preventDefault(); fracType(k); return; }
        if (k === 'Backspace') { e.preventDefault(); fracType('del'); return; }
        if (k === 'Enter') { e.preventDefault(); submitFrac(); return; }
        if (lk === 'z') { e.preventDefault(); fracDen(9); return; }
        if (lk === 'x') { e.preventDefault(); fracDen(90); return; }
        if (lk === 'c') { e.preventDefault(); fracDen(99); return; }
      } else if (S.task.kind === 'choice') {
        if (/^[1-4]$/.test(k)) { e.preventDefault(); pickChoice(parseInt(k, 10) - 1); return; }
      }
    });

    el.btn_help_close && el.btn_help_close.addEventListener('click', closeHelp);
    el.btn_how && el.btn_how.addEventListener('click', openHelp);
    el.help && el.help.addEventListener('click', function (e) { if (e.target === el.help) closeHelp(); });
    el.btn_sound && el.btn_sound.addEventListener('click', toggleSound);
    /* inert 미지원 환경용 가드 — 모달 밖으로 포커스가 새면 모달 안으로 돌려놓는다 */
    document.addEventListener('focusin', function (e) {
      var box = topModal();
      if (!box || !e || !e.target || box.contains(e.target)) return;
      var first = box.querySelector('button:not([disabled]), a[href]');
      if (first) { try { first.focus(); } catch (err) {} }
    });
  }

  function toggleSound() {
    var on = SFX.toggle();
    if (el.btn_sound) el.btn_sound.textContent = on ? '🔊' : '🔇';
    if (el.btn_pause_sound) el.btn_pause_sound.textContent = on ? '소리 끄기' : '소리 켜기';
    toast(on ? '소리 켜짐' : '소리 꺼짐');
  }

  /* ------------------------------------------------------------------ 루프 */
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    if (screen === 'play' && S) {
      try {
        if (S.phase === 'run' && !S.paused) update(dt);
        render();
        syncTimer();
        if (!S.paused) syncHudLight();
      } catch (err) {
        window.__arcade1 && (window.__arcade1.lastError = String(err && err.message || err));
      }
    } else if (screen === 'title' && tctx && el.cv_title) {
      if (!el.cv_title._w) sizeTitle();
      var w = el.cv_title._w || 320, h = el.cv_title._h || 320;
      A.drawTitle(tctx, w, h, ts / 1000);
    }
  }

  var hudTick = 0;
  function syncHudLight() {
    hudTick++;
    if (hudTick % 12 !== 0) return;
    if (el.hud_time) {
      if (mode === 'timeattack') {
        var left = Math.max(0, Math.min(60, 60 - S.limitT));
        el.hud_time.textContent = Math.ceil(left) + '초';
        el.hud_time.classList.toggle('hot', left < 11);
      } else {
        el.hud_time.textContent = Math.ceil(Math.max(0, S.timeLeft)) + '초';
        el.hud_time.classList.toggle('hot', S.timeLeft < 3.2);
      }
    }
  }

  /* ------------------------------------------------------------------ 부트 */
  function boot() {
    loadSave();
    /* 난이도 칩 — 클릭·키보드(←→ / Home / End) 둘 다 지원 */
    el.diff_btns = [].slice.call(document.querySelectorAll('#diff-pick .dp-chip'));
    el.diff_btns.forEach(function (b, i) {
      b.addEventListener('click', function () { SFX.unlock(); setLevel(+b.getAttribute('data-level')); });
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
    paintTitle();
    bindInput();
    A.load(function () {});

    /* R10: 타이틀 '검수 시작'(출발)과 기록실 '수업 모드 시작'은 1스테이지부터 — 진행 중 이어서
       하려면 '이어하기'(btn_continue)만 resumeIdx()로 이어 간다. 전에는 셋 다 이어하기라
       '검수 시작'을 눌러도 중간 스테이지로 건너뛰었다 */
    el.btn_start.addEventListener('click', function () { SFX.unlock(); openIntro(0); });
    el.btn_continue.addEventListener('click', function () { SFX.unlock(); openIntro(resumeIdx()); });
    el.btn_timeattack.addEventListener('click', function () { SFX.unlock(); newRun('timeattack', 0); });
    el.btn_endless.addEventListener('click', function () { SFX.unlock(); newRun('endless', 0); });
    el.btn_challenge.addEventListener('click', function () { SFX.unlock(); newRun('challenge', 0); });
    el.btn_records.addEventListener('click', function () { SFX.unlock(); openRecords(); });
    el.btn_records_back.addEventListener('click', function () { show('title'); });
    el.btn_records_campaign.addEventListener('click', function () { SFX.unlock(); openIntro(0); });
    el.btn_records_ta.addEventListener('click', function () { SFX.unlock(); newRun('timeattack', 0); });
    el.btn_records_clear.addEventListener('click', function () {
      if (!window.confirm('이 기기의 기록(최고 점수·오개념)을 지울까요?')) return;
      window.ArcadeSave.reset(KEY);
      loadSave(); refreshDiffUI(); paintTitle(); openRecords();
      toast('이 기기의 기록을 지웠어요');
    });
    el.btn_reset.addEventListener('click', function () {
      if (!window.confirm('이 기기의 기록(최고 점수·오개념)을 지울까요?')) return;
      window.ArcadeSave.reset(KEY);
      loadSave(); refreshDiffUI(); paintTitle();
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
      /* 클리어 화면에서만 동작 — '다음' 연타로 스테이지를 건너뛰지 않게 */
      var on = document.querySelector('.screen.on');
      if (on && on.dataset.screen !== 'clear') return;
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
    el.btn_clear_home.addEventListener('click', function () {
      /* 클리어 화면에서 바로 아케이드 홈으로 나가도 최고 기록·오개념을 저장하고 떠난다 */
      if (run) { run.elapsedMs = elapsed(); writeFinalBest(); }
      window.location.href = '../';
    });
    /* 다시 플레이 — 방금 한 모드를 그대로 다시 시작한다(타임어택 뒤에 수업 모드가 열리지 않게) */
    el.btn_report_again.addEventListener('click', function () { newRun(run ? run.mode : 'campaign', 0); });
    el.btn_report_stage.addEventListener('click', function () { paintTitle(); show('title'); });
    el.btn_report_home.addEventListener('click', function () { window.location.href = '../'; });
    if (el.btn_sound) el.btn_sound.textContent = SFX.enabled() ? '🔊' : '🔇';

    /* 화면 회전·창 크기 변경 직후에는 미디어쿼리·flex 높이가 몇 프레임에 걸쳐
       정해져 캔버스가 몇 px 작게 잡힐 수 있다 — 다음 프레임과 잠시 뒤에 한 번 더
       맞춰 캔버스가 남은 공간을 정확히 채우게 한다. */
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
      else { sizeTitle(); requestAnimationFrame(sizeTitle); }
    });
    window.addEventListener('orientationchange', function () {
      setTimeout(function () { if (screen === 'play') relayoutSoon(); else sizeTitle(); }, 260);
    });
    document.addEventListener('visibilitychange', function () {
      lastTs = 0;
      if (document.hidden && screen === 'play' && S && S.phase === 'run' && !S.paused) openPause();
    });

    requestAnimationFrame(frame);
  }

  /* 테스트·검수용 최소 상태 훅 (게임 진행에 영향 없음) */
  window.__arcade1 = {
    snap: function () {
      if (!S) return { screen: screen };
      return {
        screen: screen, mode: mode, level: level, stage: S.stageIdx, round: S.roundIdx,
        kind: S.task ? S.task.kind : '', answer: S.task ? (S.task.answer !== undefined ? S.task.answer : S.task.value) : null,
        solved: S.solved, total: S.totalRounds, energy: S.energy, score: S.score, combo: S.combo,
        timeLeft: +S.timeLeft.toFixed(2), phase: S.sub ? S.sub.phase : '', paused: S.paused,
        card: S.card ? { p: +S.card.p.toFixed(3), scan: +S.card.scan.toFixed(2), scanned: S.card.scanned } : null,
        task: S.task ? { kind: S.task.kind, n: S.task.n, d: S.task.d, dots: S.task.dots, digits: S.task.digits, value: S.task.value, answer: S.task.answer } : null,
        num: S.num, den: S.den, dots: Object.keys(S.dots).map(Number),
        boss: S.boss ? { hp: S.boss.hp, line: S.boss.line } : null,
        elapsed: Math.round(elapsed() / 1000),
        attempts: run ? run.attempts : 0, correct: run ? run.correct : 0,
        misses: run ? JSON.parse(JSON.stringify(run.misses)) : {},
        stageStats: S.stageStats ? { attempts: S.stageStats.attempts, total: S.stageStats.total, misses: JSON.parse(JSON.stringify(S.stageStats.misses)) } : null,
        hit: (S.hit || []).map(function (h) { return { id: h.id, i: h.i, v: h.v, bin: h.bin, x: h.x, y: h.y, w: h.w, h: h.h }; }),
        view: { w: view.w, h: view.h }
      };
    },
    tap: function (x, y) { pointerDown({ clientX: x, clientY: y, pointerType: 'mouse', pointerId: 1 }); },
    scan: function () { startScanAuto(); },
    next: function () { if (S && S.sub && S.sub.phase === 'done') nextRound(); },
    setNum: function (v) { S.num = String(v); syncChips(); },
    setClock: function (v) { if (S) { S.clock = v; S.timeLeft = v; } },
    setDen: function (v) { S.den = v; syncChips(); },
    answer: function () {
      if (!S || !S.task) return;
      if (S.task.kind === 'classify') answerClassify(S.task.answer === 'finite' ? 0 : 1);
      else if (S.task.kind === 'cycle') { S.dots = {}; S.task.dots.forEach(function (i) { S.dots[i] = 1; }); submitCycle(true); }
      else if (S.task.kind === 'frac') { S.num = String(S.task.value[0]); S.den = S.task.value[1]; submitFrac(); }
      else if (S.task.kind === 'choice') pickChoice(S.task.answer);
    },
    unseal: function () { return unsealCard(false); },
    setDrag: function (active, x, y, hl) {
      if (!S) return;
      S.drag = active ? { active: true, id: 1, x: x, y: y } : null;
      if (hl !== undefined) S.hl = hl;
    },
    fever: function () { return S ? S.feverT : 0; },
    hasTexts: function () { return S ? S.texts.length : 0; },
    hl: function () { return S ? S.hl : -1; }
  };

  /* 허브의 '바로 도전' 카드: ?mode=ta / ?mode=endless / ?mode=challenge */
  function startFromQuery() {
    var m = '';
    try { m = (new URLSearchParams(window.location.search).get('mode') || '').toLowerCase(); } catch (e) { m = ''; }
    if (m === 'ta' || m === 'timeattack') newRun('timeattack', 0);
    else if (m === 'endless') newRun('endless', 0);
    else if (m === 'challenge') newRun('challenge', 0);
  }
  function bootAll() { boot(); startFromQuery(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAll);
  else bootAll();
})();
