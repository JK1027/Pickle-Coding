/* ==========================================================================
   arcade/g2/unit3-ineq/js/engine.js — 「부등호 게이트 러너 · 수직선 착지」 엔진
   중2 수학 Ⅲ단원 · 일차부등식
   · 게이트 선택: 두 게이트 중 이 부등식의 해가 적힌 쪽으로 달려 들어간다
   · 부등호 레버: 음수가 보이면 레버를 아래로 스와이프해 방향을 뒤집는다
   · 수직선 착지: 경계에 착지해 ●(포함) / ○(제외) 못을 박는다
   · 모드: 수업(캠페인 5스테이지 16문항) · 60초 타임어택 · 무한 · 챌린지 · 기록실
   ========================================================================== */
(function () {
  'use strict';

  var D = window.INEQ, A = window.Art3, SFX = window.SFX3;
  var KEY = 'arcade.g2.3.ineq-gate.save';
  var SAVE_VERSION = 2;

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
    'btn-records-clear', 'diff-pick', 'diff-note', 'hud-lv', 'help-level', 'fact-count'].forEach(function (k) { el[k.replace(/-/g, '_')] = $(k); });

  var ctx = el.cv.getContext('2d');
  var tctx = el.cv_title ? el.cv_title.getContext('2d') : null;

  /* 60초 타임어택 시작 유예 — 스테이지 배너(약 1.9초)와 첫 문제를 읽는 동안
     시계가 흐르지 않게 한다. 모션 줄이기 설정에서는 짧게. */
  var TA_GRACE = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 0.95 : 1.55;
  /* 캠페인·무한·챌린지도 스테이지가 열릴 때 같은 배너가 1.9초 떠 있다 — 그동안
     첫 스텝 제한 시간이 흘러가던 것을 막는다(타임어택은 60초 시계와 맞물려 TA_GRACE). */
  var BANNER_GRACE = 1.9;

  var screen = 'title';
  var mode = 'campaign';
  var S = null, run = null;
  /* 판 세대 번호 — 스테이지가 새로 열릴 때마다 +1. 늦게 터지는 setTimeout(판정 피드백,
     다음 스텝, 트랙 소진 종료)이 '이 스테이지 다시'/새 판의 상태를 건드리지 않게 가른다. */
  var S_GEN = 0;
  function alive(g) { return !!S && S.gen === g && S.phase === 'run'; }
  var save = null;
  var view = { w: 360, h: 620, dpr: 1, tall: true };
  var B = { x: 0, y: 0, w: 360, h: 620 };
  var lastTs = 0;

  /* 난이도 — 1단계(쉬움) / 2단계(도전). 기본값은 1단계. */
  var level = 1;
  /* 예전 세이브(level 키 없음)는 1단계로 열리고, 사용자가 타이틀에서 2단계를
     직접 고른 기록(levelPicked)이 있을 때만 2단계로 기억한다. */
  function levelFromSave(sv) { return (sv && sv.levelPicked && sv.level === 2) ? 2 : 1; }
  function levelInfo() { return D.levelInfo(level); }
  function stages() { return D.stagesFor(level); }
  function diffNoteText() { return levelInfo().note; }

  /* ------------------------------------------------------------------ save
     1단계(쉬움)와 2단계(도전)는 진행·최고 기록을 따로 쌓는다 — 1단계에서
     진행한 스테이지가 2단계 이어하기에 넘어오지 않게. 오개념·타임어택 등은 공통. */
  function defaultSave() {
    return {
      version: SAVE_VERSION, level: 1, levelPicked: false,
      stageLv: { 1: 0, 2: 0 }, clearedLv: { 1: false, 2: false },
      bestLv: { 1: {}, 2: {} }, stageBestLv: { 1: {}, 2: {} },
      plays: 0, ta: {}, endless: {}, challenge: {}, misses: {},
      /* R8: 단계별 누적 걸린 시간(ms) — 이어하기로 돌아와도 앞서 깬 스테이지의 시간까지 합친다 */
      elapsedLv: { 1: 0, 2: 0 }, updatedAt: ''
    };
  }
  function lvKey() { return level === 2 ? '2' : '1'; }
  function progStage() { return Math.max(0, Math.min(D.STAGES.length, parseInt(save.stageLv[lvKey()], 10) || 0)); }
  function progCleared() { return !!save.clearedLv[lvKey()]; }
  function curBest() { return save.bestLv[lvKey()] || {}; }
  function otherBest() { return save.bestLv[lvKey() === '1' ? '2' : '1'] || {}; }
  function curStageBest() { return save.stageBestLv[lvKey()] || {}; }
  /* 이어서 시작할 스테이지 — 다 돌았으면 첫 스테이지 */
  function startIdx() { var p = progStage(); return p >= stages().length ? 0 : p; }

  function isPlain(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  /* R8: 저장값은 자기 키(hasOwnProperty)만 읽는다 — 프로토타입 이름(__proto__·constructor·
     toString…)이 섞여도 진행·기록으로 새지 않게 */
  function own(o, k) { return !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k); }
  /* R8: 손상 저장값 상한 — 1e15·9e99 같은 점수·문항 수·판 수·시간이 그대로 화면에
     '1000000000000000점'으로 찍히던 것. 정상 플레이(최고 ~7000점·60초 타임어택 ~40문항)는
     닿지 않는 선에서 자른다 */
  var SCORE_CAP = 9999999, SOLVED_CAP = 9999, PLAYS_CAP = 99999, ELAPSED_CAP = 21600000;
  function capScore(n) { return Math.max(0, Math.min(SCORE_CAP, Math.round(n))); }
  /* [R9] 숫자로 읽히는 값(유한한 숫자·숫자 문자열)만 수로 본다 — true/배열/객체/'12abc'·
     '1e30'을 parseInt가 1로 읽는 오독을 막는다 */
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
  /* [R9] 키 순서와 무관한 비교용 문자열 — 정제 결과가 저장된 원본과 같은지(즉시 재저장 필요 여부) 판단 */
  function stableStr(v) {
    if (v === undefined) return 'null';
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(stableStr).join(',') + ']';
    return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + stableStr(v[k]); }).join(',') + '}';
  }
  function acc01(v) { var n = numOf(v); return (n === n && n > 0) ? Math.min(1, n) : 0; }
  /* 등급은 S·A·B·C 넷만 인정한다 — 손상된 저장값에 HTML(<img …>)이나 다른 글자가
     들어 있으면 기록실·타이틀 innerHTML에 그대로 박혔다 */
  function gradeVal(v) { return (typeof v === 'string' && /^[SABC]$/.test(v)) ? v : ''; }
  function cleanBest(b) {
    if (!isPlain(b)) return {};
    var sc = numOf(own(b, 'score') ? b.score : NaN);
    if (!(sc > 0)) return {};
    return { score: capScore(sc), grade: gradeVal(own(b, 'grade') ? b.grade : ''), accuracy: acc01(own(b, 'accuracy') ? b.accuracy : 0) };
  }
  function cleanStageBest(o) {
    if (!isPlain(o)) return {};
    var out = {};
    Object.keys(o).forEach(function (i) {
      if (!/^\d+$/.test(i) || +i >= D.STAGES.length || !isPlain(o[i])) return;
      var sc = numOf(own(o[i], 'score') ? o[i].score : NaN);
      if (!(sc > 0)) return;
      out[i] = { score: capScore(sc), grade: gradeVal(own(o[i], 'grade') ? o[i].grade : '') };
    });
    return out;
  }
  /* 타임어택 기록 — [R9] 0점 완주도 첫 기록으로 남으므로 score:0(자기 키 존재)을 버리지 않는다.
     음수·문자 점수는 손상값으로 보고 기록 자체를 버린다 */
  function cleanTa(v) {
    if (!isPlain(v)) return {};
    var sc = numOf(own(v, 'score') ? v.score : NaN);
    if (!(sc >= 0)) return {};
    sc = Math.min(SCORE_CAP, Math.floor(sc));
    return {
      score: sc,
      grade: sc > 0 ? gradeVal(own(v, 'grade') ? v.grade : '') : '',
      accuracy: acc01(own(v, 'accuracy') ? v.accuracy : 0),
      solved: capInt(own(v, 'solved') ? v.solved : 0, SOLVED_CAP)
    };
  }
  /* 무한·챌린지 기록 — 0점도 첫 기록으로 남는 모드라 score:0을 살린다(음수·문자는 버림) */
  function cleanModeScore(v) {
    if (!isPlain(v)) return {};
    var sc = numOf(own(v, 'score') ? v.score : NaN);
    if (!(sc >= 0)) return {};
    return { score: Math.min(SCORE_CAP, Math.floor(sc)), solved: capInt(own(v, 'solved') ? v.solved : 0, SOLVED_CAP) };
  }
  /* 누적 오개념 — 아는 코드만, 양의 정수만 남긴다. 손상 저장값의 '__proto__'·'constructor'
     열쇠는 D.CODES의 프로토타입 값이 잡혀 빈 이름 줄로 보였고, 문자열 값은 기록실에
     HTML로 박혔으며, 음수는 '-2회'로 찍혔다. */
  function cleanMisses(o) {
    var out = {};
    if (!isPlain(o)) return out;
    Object.keys(o).forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(D.CODES, k)) return;
      var n = capInt(o[k], 9999);
      if (n) out[k] = n;
    });
    return out;
  }
  function loadSave() {
    /* 저장된 원문을 그대로 읽어 파싱한다 — 깨진 JSON·빈 문자열·배열도 '손상'으로 알아채 즉시 다시 쓴다.
       위험한 열쇠(__proto__·constructor·prototype)는 clone으로 한 번 씻어 내고, 정제 결과는
       아래에서 자기 키만 읽어(own) 새 객체로 만든다. */
    var rawStr = null;
    try { rawStr = window.localStorage.getItem(KEY); } catch (e0) { rawStr = null; }
    var rawOrig = null;
    if (rawStr) { try { rawOrig = JSON.parse(rawStr); } catch (e1) { rawOrig = null; } }
    var raw = window.ArcadeSave.clone(rawOrig);
    save = defaultSave();
    if (isPlain(raw)) {
      save.version = SAVE_VERSION;
      save.plays = capInt(own(raw, 'plays') ? raw.plays : 0, PLAYS_CAP);
      save.level = (own(raw, 'level') && raw.level === 2) ? 2 : 1;
      save.levelPicked = own(raw, 'levelPicked') && raw.levelPicked === true;
      var rawTa = (own(raw, 'ta') && isPlain(raw.ta)) ? raw.ta : ((own(raw, 'timeattack') && isPlain(raw.timeattack)) ? raw.timeattack : null);
      save.ta = cleanTa(rawTa);
      save.endless = cleanModeScore(own(raw, 'endless') ? raw.endless : null);
      save.challenge = cleanModeScore(own(raw, 'challenge') ? raw.challenge : null);
      save.misses = cleanMisses(own(raw, 'misses') ? raw.misses : null);
      /* 마지막 저장 시각은 전체 ISO 형식만 보관 — 숫자·태그 문자열이 기록실에 남지 않게 */
      save.updatedAt = (own(raw, 'updatedAt') && typeof raw.updatedAt === 'string' && raw.updatedAt.length <= 40 &&
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/.test(raw.updatedAt)) ? raw.updatedAt : '';
      var elRaw = (own(raw, 'elapsedLv') && isPlain(raw.elapsedLv)) ? raw.elapsedLv : null;
      ['1', '2'].forEach(function (k) { save.elapsedLv[k] = (elRaw && own(elRaw, k)) ? capInt(elRaw[k], ELAPSED_CAP) : 0; });
      if (own(raw, 'stageLv') && isPlain(raw.stageLv)) {
        ['1', '2'].forEach(function (k) {
          save.stageLv[k] = own(raw.stageLv, k) ? capInt(raw.stageLv[k], D.STAGES.length) : 0;
          save.clearedLv[k] = !!(own(raw, 'clearedLv') && isPlain(raw.clearedLv) && own(raw.clearedLv, k) && raw.clearedLv[k] === true);
          save.bestLv[k] = cleanBest((own(raw, 'bestLv') && isPlain(raw.bestLv) && own(raw.bestLv, k)) ? raw.bestLv[k] : null);
          save.stageBestLv[k] = cleanStageBest((own(raw, 'stageBestLv') && isPlain(raw.stageBestLv) && own(raw.stageBestLv, k)) ? raw.stageBestLv[k] : null);
        });
      } else {
        /* 예전 세이브(난이도 구분 없는 stage·cleared·best·stageBest)는
           그때 골라 둔 단계의 기록으로 옮긴다. */
        var k0 = (save.levelPicked && save.level === 2) ? '2' : '1';
        save.stageLv[k0] = capInt(own(raw, 'stage') ? raw.stage : 0, D.STAGES.length);
        save.clearedLv[k0] = own(raw, 'cleared') && raw.cleared === true;
        save.bestLv[k0] = cleanBest(own(raw, 'best') ? raw.best : null);
        save.stageBestLv[k0] = cleanStageBest(own(raw, 'stageBest') ? raw.stageBest : null);
      }
      /* 완주 표시와 진행도를 양방향으로 맞춘다 — 진행 2/5 (완주)처럼 어긋나 보이거나,
         진행도만 5/5라 완주 표시가 빠지는 일을 막는다 */
      ['1', '2'].forEach(function (k) {
        if (save.clearedLv[k] && save.stageLv[k] < D.STAGES.length) save.stageLv[k] = D.STAGES.length;
        if (save.stageLv[k] >= D.STAGES.length) save.clearedLv[k] = true;
      });
    }
    syncCompat();
    /* [R9] 정제 결과가 저장된 원문과 다르면(상한 넘은 점수·프로토타입 열쇠·낡은 형식·깨진 JSON·
       배열·문자열·빈 문자열) 로드 즉시 다시 써 둔다 — 화면만 정리되고 저장소에는 손상값이 남던 것.
       정상 저장은 키 순서와 무관하게 같으므로 다시 쓰지 않는다(updatedAt 유지) */
    if (rawStr !== null && (rawOrig === null || typeof rawOrig !== 'object' || Array.isArray(rawOrig) || stableStr(rawOrig) !== stableStr(save))) writeSave();
  }
  /* 옛 기록·허브 호환용 최상위 요약(stage·cleared·best) — 허브와 구버전은 난이도별
     값이 아니라 이 세 칸만 읽는다. 두 난이도(stageLv·clearedLv·bestLv)를 합쳐
     (진행 Math.max · 클리어 OR · 최고 점수 객체) 항상 다시 써서, 1단계 기록이
     2단계 값으로 덮이거나 낮은 값으로 되돌아가지 않게 한다. */
  function syncCompat() {
    if (!save) return;
    var s1 = Math.max(0, parseInt(save.stageLv['1'], 10) || 0);
    var s2 = Math.max(0, parseInt(save.stageLv['2'], 10) || 0);
    save.stage = Math.max(s1, s2);
    save.cleared = !!(save.clearedLv['1'] || save.clearedLv['2']);
    var b1 = isPlain(save.bestLv['1']) ? save.bestLv['1'] : {};
    var b2 = isPlain(save.bestLv['2']) ? save.bestLv['2'] : {};
    var top = (b2.score || 0) > (b1.score || 0) ? b2 : b1;
    save.best = (top && top.score > 0)
      ? { score: top.score, grade: top.grade || '', accuracy: (typeof top.accuracy === 'number' ? top.accuracy : 0) }
      : {};
  }
  function writeSave() {
    save.version = SAVE_VERSION;
    syncCompat();
    save.updatedAt = window.ArcadeSave.nowIso();
    window.ArcadeSave.write(KEY, save);
  }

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
    /* R8: 이어하기로 돌아온 판은 앞서 깬 스테이지들의 누적 시간(priorMs)을 더한다 */
    return Math.max(0, now() - run.startAt - run.pauseMs - p + (run.priorMs || 0));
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
    /* [R9] 타이틀로 돌아올 때 미리보기 캔버스를 다시 잰다 — 숨은 동안의 sizeTitle은
       건너뛰므로(320×320 덮어쓰기 방지) 화면이 보이기 시작한 이 순간이 재계산 자리다 */
    if (name === 'title') sizeTitle();
    window.scrollTo(0, 0);
  }
  function toast(msg, ms) {
    if (!el.toast) return;
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.toast.classList.remove('show'); }, ms || 2400);
  }
  function comboPop(txt) {
    el.combo_pop.textContent = txt;
    el.combo_pop.classList.remove('show');
    void el.combo_pop.offsetWidth;
    el.combo_pop.classList.add('show');
  }

  /* 지연 콜백(판정 확인 뒤 다음 스텝·오답 되돌리기·트랙 소진 종료) — 일시정지 중에는
     실행하지 않고 풀릴 때까지 기다렸다가 잇는다(unit4-system의 later와 같은 방식).
     스테이지가 바뀌거나 판이 끝나면(gen 불일치·phase 변경) 버린다. */
  function later(fn, ms) {
    if (!S) return;
    var g = S.gen;
    function fire() {
      if (!alive(g)) return;
      if (S.sub && S.sub.phase !== 'run') return;
      if (S.paused) { setTimeout(fire, 140); return; }
      fn();
    }
    setTimeout(fire, ms);
  }

  /* ---------------------------------------------------------------- 레이아웃 */
  function sizeTitle() {
    if (!el.cv_title) return;
    /* [R9] 타이틀이 아닌 화면(플레이·기록실)에 있거나 상자가 숨은(0) 상태에서는 미리보기
       캔버스를 다시 잡지 않는다 — 전에는 숨은 상자를 320×320으로 읽어 플레이 중 레이아웃
       변경마다 타이틀 캔버스가 320×320으로 덮어씌워졌고, 타이틀로 돌아오면 찌그러졌다 */
    if (screen !== 'title') return;
    var box = el.cv_title.parentNode.getBoundingClientRect();
    var w = Math.round(box.width), h = Math.round(box.height);
    if (w <= 0 || h <= 0) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    el.cv_title.width = Math.round(w * dpr);
    el.cv_title.height = Math.round(h * dpr);
    tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    el.cv_title._w = w; el.cv_title._h = h; el.cv_title._dpr = dpr;
  }

  function boardRect(w, h) {
    if (w / h > 1.12) return { x: w * 0.10, y: h * 0.045, w: w * 0.80, h: h * 0.912 };
    return { x: w * 0.030, y: h * 0.014, w: w * 0.94, h: h * 0.972 };
  }

  function layout() {
    var shell = document.querySelector('.play-shell');
    var hudEl = document.querySelector('.hud');
    var headEl = document.querySelector('.play-head');
    var ctlEl = document.querySelector('.controls');
    var vw = window.innerWidth, vh = window.innerHeight;
    /* v16 모바일 풀블리드: 600px 이하 세로 화면에서는 캔버스가 좌우 여백·흰 액자
       없이 화면 폭을 그대로 꽉 채우고, 높이는 cabinet의 남은 세로 공간을 모두 쓴다.
       종전 0.575 고정 비율은 360×640에서 폭 268px(74.4%)·좌우 46px 여백으로 줄었다.
       HUD·프롬프트·하단 안내만 좌우 6px씩 안쪽으로 들인다(park.css 풀블리드 규칙).
       768 태블릿·PC 와이드·가로 휴대폰 레이아웃은 그대로다. */
    var fullBleed = vw <= 600 && vh >= vw;
    var cabW = el.cabinet ? el.cabinet.clientWidth : 0;
    var cabH = el.cabinet ? el.cabinet.clientHeight : 0;
    var cw = Math.max(300, cabW || 360);
    var shellH = shell ? shell.clientHeight : 0;
    if (shellH < 200) shellH = window.innerHeight - 20;
    var used = (hudEl ? hudEl.offsetHeight : 44) + (headEl ? headEl.offsetHeight : 46) +
      (ctlEl ? ctlEl.offsetHeight : 18) + 26;
    /* 가로로 눕힌 작은 화면(740×420·844×390·667×375)은 세로 0.575 틀과 300px 최소
       높이 때문에 캔버스가 cabinet 밖으로 삐져나와 프롬프트·칩을 덮었다 — 비율을
       화면에 맞추고 최소 높이는 들어갈 수 있는 높이(ch)를 넘지 않는 선에서만 지킨다 */
    var land = vw > vh && vh <= 520;
    /* R7: 568×320처럼 폭 640 미만·높이 360 이하인 아주 낮은 가로 폰도 와이드
       캔버스(1.90 비율)로 본다 — 1.80 상한에 걸려 355×197로 줄어 있던 캔버스가
       568×320에서도 가로를 더 쓴다 */
    var wideLand = (vw >= 640 || (vw >= 480 && vh <= 360)) && vw > vh * 1.3;
    /* cabinet은 flex:1로 남은 높이를 그대로 갖는다 — hud·prompt·칩 사이 여유를
       26px로 짐작해 빼던 종전 계산은 가로 화면에서 캔버스를 실제 남은 공간보다
       18px 작게 잡았다(568×320 197→209, 740×420 297→311). */
    var avail = cabH > 60 ? cabH - 4 : (shellH - used);
    var ch = Math.max(land ? 110 : 220, avail);
    var asp, w, h;
    if (fullBleed) {
      w = Math.max(200, Math.floor(Math.min(cabW || vw, vw)));
      h = Math.max(180, Math.floor(cabH || ch));
      if (h > ch + 40) h = Math.floor(ch + 40);
      asp = w / h;
    } else {
      if (vw >= 1024) asp = clamp(cw / ch, 1.26, 1.72);
      else if (wideLand) asp = clamp(cw / ch, 1.26, 1.90);
      else if (vw >= 768) asp = (cw / ch > 1.15) ? 1.40 : 0.82;
      else asp = land ? clamp(cw / ch, 1.10, 1.80) : 0.575;
      w = Math.min(cw, vw - 8); h = w / asp;
      if (h > ch) { h = ch; w = h * asp; }
      w = Math.round(w); h = Math.round(h);
      if (land) {
        if (h > ch) h = Math.max(100, Math.floor(ch));
        if (w > cw) w = Math.max(160, Math.floor(cw));
        w = Math.max(160, w); h = Math.max(110, h);
        if (h > ch) h = Math.max(100, Math.floor(ch));
      } else {
        w = Math.max(240, w); h = Math.max(300, h);
      }
    }
    el.wrap.style.width = w + 'px';
    el.wrap.style.height = h + 'px';
    el.wrap.style.maxWidth = '100%';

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
    /* R8: 이어하기(진행 중인 다음 스테이지부터)는 앞서 깬 스테이지들의 누적 시간을 물려받는다.
       1스테이지부터 새로 시작하는 판('출발'·'다시 플레이')은 누적을 0에서 새로 센다. */
    var prior = 0, si = stageIdx || 0;
    if (m === 'campaign') {
      if (si > 0) prior = capInt(save.elapsedLv[lvKey()], ELAPSED_CAP);
      else save.elapsedLv[lvKey()] = 0;
    }
    run = {
      mode: m, startAt: now(), pauseMs: 0, pauseStart: 0, priorMs: prior, stages: [], misses: {},
      attempts: 0, correct: 0, firstTry: 0, total: 0, cleared: false, carry: 0, elapsedMs: 0, maxCombo: 0,
      newRecord: false, missMark: {}
    };
    save.plays = Math.min(PLAYS_CAP, (save.plays || 0) + 1);
    writeSave();
    startStage(si);
  }

  /* 게이트 선택지 두 개를 문제마다 무작위로 바꾼다 — 정답이 늘 왼쪽(1번)에
     있으면 위치만 보고 고를 수 있으므로, 실행 중에만 사본을 뒤집는다.
     원본 STAGES·EASY 데이터는 그대로 둔다. */
  function mixStep(st) {
    if (!st || st.type !== 'gate' || !st.opts || st.opts.length < 2) return st;
    var ok = st.opts[0].ok ? st.opts[0] : st.opts[1];
    var bad = st.opts[0].ok ? st.opts[1] : st.opts[0];
    var o = Math.random() < 0.5 ? [ok, bad] : [bad, ok];
    return { type: st.type, ask: st.ask, opts: o, note: st.note, steps: st.steps };
  }
  function mixRound(r) {
    return { q: r.q, steps: r.steps.map(mixStep) };
  }

  function startStage(idx) {
    var list = stages();
    var st = list[clamp(idx, 0, list.length - 1)];
    var energy = 4;
    if (mode === 'endless') energy = 3;
    else if (mode === 'challenge') energy = 1;
    else if (mode === 'timeattack') energy = 0;
    if (mode === 'campaign' && st.boss) energy = 4;
    /* 1단계(쉬움)는 트랙을 한 칸 더 준다 */
    if (level === 1 && (mode === 'campaign' || mode === 'endless')) energy += 1;

    S = {
      mode: mode,
      gen: ++S_GEN,
      level: level,
      stageIdx: mode === 'campaign' ? clamp(idx, 0, list.length - 1) : 0,
      phase: 'run',
      paused: false,
      t: 0,
      roundIdx: 0,
      rounds: mode === 'campaign' ? st.rounds.map(mixRound) : [],
      round: null, step: null, stepIdx: 0,
      energy: energy, maxEnergy: Math.max(energy, 1),
      score: (mode === 'campaign' && run && run.carry) ? run.carry : 0,
      scoreBase: (mode === 'campaign' && run && run.carry) ? run.carry : 0,
      /* 연속 정답(콤보)은 스테이지가 열릴 때 이어진다 — 한 스테이지가 3~5스텝뿐이라
         끊기면 콤보·피버가 제값을 못 한다. */
      combo: (mode === 'campaign' && run && run.carryCombo) ? run.carryCombo : 0,
      maxCombo: (mode === 'campaign' && run && run.carryCombo) ? run.carryCombo : 0,
      /* 이 스테이지에 들어올 때의 판 전체 최고 콤보 — '이 스테이지 다시'로 버린 시도의
         콤보가 판 최고 콤보로 남지 않게 되돌릴 기준값 */
      runMaxBase: (mode === 'campaign' && run) ? (run.maxCombo || 0) : 0,
      feverT: 0,
      solved: 0, totalRounds: mode === 'campaign' ? st.rounds.length : 0,
      shake: 0, flash: 0, flashColor: '#ffd166',
      sub: { phase: 'run', wrongs: 0, doneT: 0 },
      roundWrong: false, roundCounted: false,
      stageStats: { attempts: 0, correct: 0, firstTry: 0, total: 0, misses: {} },
      timeLeft: 0, clock: 0, limitT: mode === 'timeattack' ? -TA_GRACE : 0, readyT: 0,
      /* 첫 스텝은 스테이지 배너가 걷히기 전까지 준비 시간을 준다(모든 모드) */
      graceStep: true,
      hit: [], flies: [], texts: [],
      gate: null, lever: null, land: null,
      boss: mode === 'campaign' && st.boss ? { hp: Math.max(1, st.rounds.length), max: Math.max(1, st.rounds.length), hit: 0, line: energy, maxLine: Math.max(energy, 1) } : null,
      chipsSig: ''
    };
    layout();
    /* 새 스테이지·새 판은 피버 0부터 — 피버 중에 '이 스테이지 다시'를 누르면 새 S의
       feverT는 0인데 body.fever 금빛 테두리가 지워지지 않고 남았다 */
    document.body.classList.remove('fever');
    if (el.wrap) el.wrap.classList.toggle('boss', !!S.boss);
    show('play');
    syncHud(); syncSide(); syncChips(); syncPadHint(null);
    if (mode === 'campaign') startRound(0);
    else nextGenerated();
    showBanner();
    SFX.play(S.boss ? 'bossSpawn' : 'start');
    if (mode === 'timeattack') toast('⏱ 60초 타임어택 — 오답 1회 −30점', 1700);
  }

  function curStage() { var list = stages(); return list[S ? S.stageIdx : 0] || list[0]; }
  function stageName() {
    if (mode === 'campaign') return curStage().name;
    if (mode === 'timeattack') return '60초 타임어택';
    if (mode === 'endless') return '무한 러너';
    return '챌린지 러너';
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

  function startRound(i) {
    S.roundIdx = i;
    S.round = S.rounds[i];
    if (!S.round) return;
    S.stepIdx = 0;
    S.sub = { phase: 'run', wrongs: 0, doneT: 0 };
    S.roundWrong = false; S.roundCounted = false;
    S.flies = []; S.texts = [];
    beginStep();
  }

  function stepKind() { return S.step ? S.step.type : 'gate'; }
  /* 레버 게이트가 음수 나눗셈(뒤집어야 함)인지 — op 에 음수 부호가 있으면 참 */
  function stepNeg(step) { return !!(step && String(step.op || '').indexOf('−') >= 0); }
  function hideFeed() {
    if (!el.feed) return;
    clearTimeout(renderFeed._t);
    el.feed.className = 'feed';
  }

  function clockFor(step) {
    var cl = mode === 'campaign' ? curStage().clocks : null;
    if (cl && level === 1) {
      if (step.type === 'gate') return cl.gate;
      if (step.type === 'lever') return step.slow ? cl.lever + 4 : cl.lever;
      return cl.land;
    }
    var base;
    if (mode === 'timeattack') {
      base = step.type === 'gate' ? 7.6 : step.type === 'lever' ? 7.0 : 13;
    } else if (mode === 'challenge') {
      base = step.type === 'gate' ? 7.2 : step.type === 'lever' ? 6.8 : 13;
    } else if (mode === 'endless') {
      var d = Math.floor(S.solved / 4) * (level === 1 ? 0.30 : 0.45);
      base = Math.max(4.6, (step.type === 'gate' ? 8.8 : step.type === 'lever' ? 8.0 : 15) - d);
    } else if (step.type === 'gate') {
      base = S.stageIdx >= 3 ? 9.6 : (S.stageIdx >= 1 ? 9.2 : 10.0);
    } else if (step.type === 'lever') {
      base = step.slow ? 16.0 : 10.0;
    } else {
      base = 16;
    }
    /* 1단계(쉬움)는 타임어택·챌린지에서도 제한 시간을 1.35배로 */
    return level === 1 ? base * 1.35 : base;
  }

  /* 레버 구간 — 러너가 게이트로 걸어가는 시간(초) */
  function leverTravel(step) {
    var base;
    if (mode === 'timeattack') base = 2.6;
    else if (mode === 'challenge') base = 2.4;
    else if (mode === 'endless') base = Math.max(2.0, 2.8 - Math.floor(S.solved / 4) * 0.15);
    else base = step.slow ? 5.2 : 3.4;
    /* 이동이 느려지면 레버를 뒤집을 시간이 그만큼 늘어난다 */
    return level === 1 ? base * 1.4 : base;
  }

  function beginStep() {
    S.step = S.round.steps[S.stepIdx] || S.round.steps[0];
    /* 스텝마다 오답 횟수를 새로 센다 — 다중 스텝 라운드에서 앞 스텝의 wrongs가
       다음 스텝으로 넘어가 두 번 틀리지도 않은 채 정답 확인으로 넘어가던 것 정정.
       라운드 전체 첫 시도 여부는 S.roundWrong이 따로 추적한다. */
    if (S.sub) S.sub.wrongs = 0;
    /* 스텝이 바뀌면 착지 버튼에 누르고 있던 손은 끊는다 — 시간 초과로 넘어간 뒤 손을 뗄 때
       새 스텝에 못이 박히지 않게 */
    holding = false; holdT = 0; holdId = null;
    press = null;   /* 스텝이 바뀌면 누르고 있던 포인터도 끊는다 — 이전 스텝의 press가 남아
                       레버 탭이 새 스텝에서 뒤집히지 않게 */
    S.clock = clockFor(S.step);
    S.timeLeft = S.clock;
    /* 첫 스텝은 시작 유예 동안 준비 — 스테이지 배너에 가리는 동안 스텝
       제한 시간이 줄지 않게(타임어택은 60초 시계와 맞물려 TA_GRACE, 나머지는 배너 길이).
       이후 스텝은 짧은 준비(0.45초). */
    S.readyT = S.graceStep ? (S.mode === 'timeattack' ? TA_GRACE : BANNER_GRACE) : 0.45;
    S.graceStep = false;
    S.stepAt = now();
    S.sub.phase = 'run';
    S.hit = [];
    hideFeed();

    if (S.step.type === 'gate') {
      /* focus -1 = 아직 ← → 로 강조하지 않은 상태. 처음부터 한쪽 게이트를 금색 램프로
         켜 두면 터치 학생이 '저쪽이 답'이라는 신호로 읽을 수 있어 강조는 ← → 를 누른
         뒤에만 보여 준다(Enter 기본값은 아래 keydown에서 왼쪽·오답 처리된 쪽은 피한다). */
      S.gate = { side: -1, phase: 'idle', t: 0, badSide: -1, okSide: -1, p: 0, focus: -1 };
      S.lever = null; S.land = null;
      setPrompt(S.step.ask || '해가 맞는 게이트로 달려 들어가세요');
    } else if (S.step.type === 'lever') {
      S.gate = { side: 0, phase: 'run', t: 0, pt: 0, badSide: -1, okSide: -1, p: 0 };
      S.lever = { sign: S.step.sign0, flipped: false, k: 0, anim: 0, swipe: 0 };
      S.land = null;
      S.travel = leverTravel(S.step);
      /* 표시 제한 시간과 게이트 도착 시간을 일치 — 예전에는 시계가 10초를 걸고 있는데
         러너가 travel(3.4초) 만에 게이트에 닿아 타이머가 남은 채 판정이 나는 괴리가 있었다 */
      S.clock = S.travel;
      S.timeLeft = S.travel;
      if (stepNeg(S.step)) setPrompt('음수 게이트 — 레버를 <b>아래로</b> 뒤집어 방향을 바꾸세요');
      else setPrompt('양수 게이트 — 방향은 그대로! 레버를 뒤집지 말고 통과하세요');
    } else {
      S.gate = null; S.lever = null;
      var rng = S.step.range || [-5, 5];
      /* 시작 위치가 늘 경계+2라 '← ← 착지'가 통하는 고정 패턴이었다 — 경계에서
         2칸 이상 떨어진 칸 중 무작위로 출발한다(경계 힌트는 1단계이거나 1회 오답 후에만
         금색 눈금·점선으로 안내한다 — 2단계 첫 시도에는 답 위치를 스포일하지 않는다). */
      var cands = [];
      for (var v0 = rng[0] + 1; v0 <= rng[1] - 1; v0++) {
        if (Math.abs(v0 - S.step.boundary) >= 2) cands.push(v0);
      }
      if (!cands.length) {
        for (var v1 = rng[0]; v1 <= rng[1]; v1++) if (Math.abs(v1 - S.step.boundary) >= 2) cands.push(v1);
      }
      var st = cands.length ? cands[Math.floor(Math.random() * cands.length)] : clamp(S.step.boundary + 2, rng[0], rng[1]);
      S.land = { pos: st, state: 'idle', hold: 0, include: null, hinted: false };
      setPrompt('수직선에 맞게 착지하고 <b>●</b>(포함) 또는 <b>○</b>(제외) 못을 박으세요');
    }
    syncHud(); syncSide(); syncChips(); syncPadHint(S.step);
    if (screen === 'play') requestAnimationFrame(layout);
  }

  function nextGenerated() {
    var lv = Math.min(2, Math.floor(S.solved / 3));
    if (mode === 'campaign') lv = Math.min(2, S.stageIdx);
    /* 1단계(쉬움)는 타임어택·무한·챌린지에서도 개념 확인용 작은 수 생성기만 쓴다 */
    var r = D.genRound(lv, level === 1);
    if (!r || !r.steps || !r.steps.length) {
      /* 생성 실패 시에도 판이 끊기지 않게 */
      r = { q: 'x + 3 > 7', steps: [{ type: 'gate', ask: '이 부등식의 해는?',
        opts: [{ label: 'x > 4', plain: 'x > 4', ok: true }, { label: 'x < 4', plain: 'x < 4', code: 'ineq-flip-miss' }],
        note: '3을 빼면 x > 4예요. 방향은 그대로입니다.', steps: 'x + 3 > 7  →  x > 7 − 3  →  x > 4' }] };
    }
    r = mixRound(r);
    S.rounds.push(r);
    S.roundIdx = S.rounds.length - 1;
    S.round = r;
    S.stepIdx = 0;
    S.sub = { phase: 'run', wrongs: 0, doneT: 0 };
    S.roundWrong = false; S.roundCounted = false;
    S.flies = []; S.texts = [];
    beginStep();
  }

  function nextStep() {
    if (!S || S.phase !== 'run') return;
    if (S.stepIdx + 1 < S.round.steps.length) {
      S.stepIdx++;
      beginStep();
      return;
    }
    roundSolved();
  }

  function roundSolved() {
    if (!S || S.sub.phase === 'done' || S.roundCounted) return;
    S.sub.phase = 'done';
    S.sub.doneT = 0.95;
    S.roundCounted = true;
    S.solved++;
    var st = S.stageStats;
    st.total++;
    st.correct++;
    /* 오답은 addMiss에서 시도마다 이미 attempts를 +1 했다 — 여기서는
       맞힌 시도 1회만 더한다(이중 집계로 1번 틀린 판이 15/17=88%·A로 잡히던 것 정정). */
    st.attempts += 1;
    if (!S.roundWrong) st.firstTry++;
    if (run) {
      run.total++; run.correct++; run.attempts += 1;
      if (!S.roundWrong) run.firstTry++;
    }
    if (S.boss) {
      S.boss.hp = Math.max(0, S.boss.hp - 1);
      S.boss.hit = 0.35;
      SFX.play('bossHit');
      if (S.boss.hp === 0) { var gB = S.gen; setTimeout(function () { if (alive(gB) && S.boss) SFX.play('bossDown'); }, 200); }
    }
    syncHud(); syncSide();
  }

  function nextRound() {
    if (!S || S.phase !== 'run') return;
    if (mode !== 'campaign') {
      if (mode === 'endless' || mode === 'challenge') S.stageIdx = Math.min(4, Math.floor(S.solved / 3));
      if (mode === 'challenge' && S.solved >= 15) { endRun(); return; }
      nextGenerated();
      return;
    }
    var nxt = S.roundIdx + 1;
    if (nxt >= S.rounds.length) { if (mode === 'campaign') stageClear(); return; }
    startRound(nxt);
  }

  /* ------------------------------------------------------------------ 판정 */
  function addMiss(code, title, note, sfx) {
    if (!S) return;
    S.sub.wrongs++;
    S.roundWrong = true;
    S.stageStats.attempts++;
    if (run) { run.attempts++; run.misses[code] = (run.misses[code] || 0) + 1; }
    S.stageStats.misses[code] = (S.stageStats.misses[code] || 0) + 1;
    loseEnergy();
    S.combo = 0;
    S.shake = 0.42;
    S.flash = 0.5; S.flashColor = '#ff8fa3';
    renderFeed('bad', title, note, code);
    SFX.play(sfx || 'wrong');
    syncHud(); syncSide();
  }
  /* 통과 순간 캔버스 위로 잠깐 떠오르는 점수 글자 (+109 등) */
  function addFloat(text, x, y, color) {
    if (!S) return;
    S.texts.push({ s: text, x: x, y: y, t: 0, size: 18, color: color || '#1f8f78' });
    if (S.texts.length > 10) S.texts.shift();
  }
  function addScore(base) {
    var mult = S.feverT > 0 ? 2 : 1;
    S.score += Math.round(base * mult);
  }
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
    if (S.boss) S.boss.line = S.energy;
    renderHearts(true);
    if (S.energy <= 0) {
      if (mode === 'campaign') {
        S.energy = 2;
        S.score = Math.max(S.scoreBase, S.score - 60);
        if (S.boss) S.boss.line = S.energy;
        toast('트랙 재가동 — 칸 2');
        renderHearts();
      } else if (mode === 'endless' || mode === 'challenge') {
        later(function () { endRun('line'); }, 700);
      }
    }
  }
  function renderFeed(kind, title, note, code) {
    var f = el.feed;
    if (!f) return;
    /* 학생에게는 내부 코드 대신 오개념 이름을 보여 준다. 시간 초과·경계 위치는
       제목에 이미 담겨 있어 코드를 붙이지 않는다. 제목·안내에 '<' '>' 수식이 들어와도
       HTML 태그로 먹히지 않게 전부 esc()로 넣는다. */
    var tag = '';
    if (code && code !== 'time-out' && code !== 'boundary-pos' && D.CODES[code]) tag = ' · ' + D.CODES[code].label;
    f.className = 'feed on' + (kind === 'good' ? ' good' : '');
    f.innerHTML = '<span class="ft">' + esc(title + tag) + '</span><span class="fb">' + esc(note) + '</span>';
    clearTimeout(renderFeed._t);
    renderFeed._t = setTimeout(function () { f.className = 'feed'; }, 3400);
  }
  function bumpCombo() {
    S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
    if (run) run.maxCombo = Math.max(run.maxCombo || 0, S.maxCombo);
  }

  /* ------------------------------------------------------------ 게이트 판정 */
  /* ← → 는 게이트를 바로 확정하지 않고 강조만 옮긴다 — Enter/Space가 강조된 게이트로 달린다 */
  function focusGate(i) {
    if (!S || !S.step || S.step.type !== 'gate' || !S.gate || S.gate.phase !== 'idle' || S.sub.phase !== 'run') return;
    i = i === 1 ? 1 : 0;
    if (S.gate.focus === i) return;
    S.gate.focus = i;
    SFX.play('move');
  }
  function commitGate(side) {
    if (!S || !S.step || S.step.type !== 'gate' || S.sub.phase !== 'run') return;
    if (S.gate.phase !== 'idle') return;
    if (side === S.gate.badSide) { toast('역류한 게이트예요 — 다른 쪽으로'); return; }
    S.gate.side = side;
    S.gate.phase = 'dash';
    S.gate.t = 0;
    SFX.play('dash');
  }

  function resolveGate() {
    var step = S.step;
    var side = S.gate.side;
    if (side < 0) {
      /* 시간 초과 — 게이트를 지나쳐 버렸다 */
      S.gate.phase = 'miss';
      addMiss('time-out', '시간 초과 — 게이트를 지나쳤어요', hintOf(step), 'timeout');
      later(function () { revealAndAdvance(step); }, 1000);
      return;
    }
    var opt = step.opts[side];
    if (opt && opt.ok) {
      S.gate.phase = 'pass';
      S.gate.okSide = side;
      var gotG = S.score;
      addScore(100 + comboBonus(9));
      S.gate.gain = S.score - gotG;
      bumpCombo();
      if (S.combo >= 3 && S.feverT <= 0) triggerFever();
      S.flash = 0.30; S.flashColor = '#c9f7ff';
      SFX.play('gate');
      bumpPill();
      renderFeed('good', '게이트 통과 — ' + stripTags(opt.label), (step.note || ''), '');
      /* 점수·콤보가 바뀐 즉시 HUD와 사이드 패널을 함께 맞춘다 — 전에는 다음 스텝(380ms 뒤)
         까지 사이드 패널 '이번 판 기록'의 점수·최고 콤보가 이전 값으로 남았다 */
      syncHud(); syncSide();
      later(function () { nextStep(); }, 380);
    } else {
      S.gate.phase = 'miss';
      S.gate.badSide = side;
      addMiss(opt.code || 'ineq-flip-miss', '게이트가 역류했어요',
        (step.note || '') + (step.steps ? '  ' + step.steps : ''));
      S.gate.side = -1;
      later(function () {
        if (S.sub.wrongs >= 2) revealAndAdvance(step);
        else { S.gate.phase = 'idle'; S.timeLeft = Math.max(3.2, S.clock * 0.6); }
      }, 900);
    }
  }

  function revealAndAdvance(step) {
    if (!S || S.sub.phase !== 'run') return;
    S.sub.phase = 'done';
    S.sub.doneT = 1.5;
    /* 라운드 총 문항·보스 실드는 라운드가 끝나는 마지막 스텝에서 한 번만 센다.
       다중 스텝(④·⑤) 라운드는 앞 스텝을 틀려도 라운드가 계속되므로 여기서 매번 세면
       다음 스텝의 roundSolved와 겹쳐 total·run.total·보스 체력이 두 번 빠졌다. */
    var lastStep = !S.round || (S.stepIdx + 1 >= S.round.steps.length);
    if (lastStep && !S.roundCounted) {
      S.roundCounted = true;
      /* 실패한 라운드의 시도(오답·시간 초과)는 addMiss가 이미 셌다 — 여기서 더하지 않는다 */
      S.stageStats.total++;
      if (run) run.total++;
      if (S.boss) {
        S.boss.hp = Math.max(0, S.boss.hp - 1);
        S.boss.hit = 0.35;
        SFX.play('bossHit');
        if (S.boss.hp === 0) { var gB2 = S.gen; setTimeout(function () { if (alive(gB2) && S.boss) SFX.play('bossDown'); }, 200); }
      }
    }
    renderFeed('good', '정답 확인', hintOf(step), '');
    syncHud(); syncSide();
  }

  /* ------------------------------------------------------------- 레버 판정 */
  function flipLever() {
    if (!S || !S.lever || S.sub.phase !== 'run') return;
    if (S.gate.phase !== 'run') return;
    S.lever.sign = D.OPP[S.lever.sign] || S.lever.sign;
    S.lever.flipped = !S.lever.flipped;
    S.lever.anim = 0.45;
    S.flash = 0.22; S.flashColor = '#ffe9a8';
    SFX.play('flip');
    S.worldFlip = 0.5;
    syncHud();
  }

  function resolveLever() {
    var st = S.step;
    if (S.lever.sign === st.sign1) {
      S.gate.phase = 'pass';
      var gotL = S.score;
      addScore(120 + comboBonus(10));
      S.lever.gain = S.score - gotL;
      bumpCombo();
      if (S.combo >= 3 && S.feverT <= 0) triggerFever();
      S.flash = 0.30; S.flashColor = '#c9f7ff';
      SFX.play('gate');
      bumpPill();
      renderFeed('good', '부등호 ' + st.sign1 + ' — 게이트 통과',
        S.lever.flipped ? '음수로 나눴으니 방향을 뒤집었어요.' : '양수로 나눴으니 방향은 그대로예요.', '');
      syncHud(); syncSide();
      later(function () { nextStep(); }, 380);
    } else {
      S.gate.phase = 'miss';
      /* 뒤집지 않아도 되는(양수) 레버 게이트는 sign0 = sign1이라 '— < → <'처럼
         보이던 것 — 플레이어가 실제로 뒤집어 버린 방향을 보여 준다. */
      var toSign = (st.sign0 === st.sign1) ? (S.lever.sign || D.OPP[st.sign0]) : st.sign1;
      addMiss(st.code, '게이트가 역류했어요 — ' + st.sign0 + ' → ' + toSign,
        (st.note || '') + (st.steps ? '  ' + st.steps : ''));
      later(function () {
        if (S.sub.wrongs >= 2) revealAndAdvance(st);
        else {
          S.lever.sign = st.sign0; S.lever.flipped = false; S.lever.k = 0;
          S.gate.phase = 'run'; S.gate.t = 0; S.gate.pt = 0;
          /* 처음부터 다시 걸어 들어가는 만큼 시계도 제한 시간 전체로 되돌린다 */
          S.timeLeft = S.clock;
        }
      }, 900);
    }
  }

  /* ------------------------------------------------------------ 착지 판정 */
  function moveMarker(d) {
    if (!S || !S.land || S.sub.phase !== 'run') return;
    /* 이미 못을 박은 뒤(정답·오답·시간 초과)에는 마커를 움직이지 않는다 */
    if (S.land.state !== 'idle') return;
    var rng = S.step.range || [-5, 5];
    S.land.pos = clamp(S.land.pos + d, rng[0], rng[1]);
    SFX.play('move');
    syncHud();
  }
  function setMarker(v) {
    if (!S || !S.land || S.sub.phase !== 'run') return;
    /* 이미 못을 박은 뒤에는 마커를 옮기지 않는다 — 판정 뒤 수직선을 탭해도 판이 안 바뀌게 */
    if (S.land.state !== 'idle') return;
    var rng = S.step.range || [-5, 5];
    S.land.pos = clamp(Math.round(v), rng[0], rng[1]);
    SFX.play('move');
    syncHud();
  }
  function dropNail(include) {
    if (!S || !S.land || S.sub.phase !== 'run' || S.land.state !== 'idle') return;
    var st = S.step;
    var g = S.gen;
    S.land.include = include;
    var okPos = S.land.pos === st.boundary;
    var okInc = include === st.include;
    if (okPos && okInc) {
      S.land.state = 'ok';
      S.gate = { side: 0, phase: 'pass', t: 0, p: 0, okSide: 0, badSide: -1 };
      var gotD = S.score;
      addScore(130 + comboBonus(10));
      S.land.gain = S.score - gotD;
      bumpCombo();
      if (S.combo >= 3 && S.feverT <= 0) triggerFever();
      S.flash = 0.30; S.flashColor = '#c9f7ff';
      SFX.play('nail');
      setTimeout(function () { if (alive(g) && !S.paused) SFX.play('land'); }, 120);
      bumpPill();
      renderFeed('good', '착지 성공 — ' + (include ? '●' : '○') + ' ' + D.neg(st.boundary),
        st.note || '', '');
      syncHud(); syncSide();
      later(function () { nextStep(); }, 520);
    } else {
      S.land.state = 'bad';
      /* 한 번 오답이 나면 경계 힌트(금색 눈금·점선)를 보여 준다 — 첫 시도 스포일러 방지 */
      S.land.hinted = true;
      var code = okPos ? 'boundary-include' : 'boundary-pos';
      addMiss(code, okPos ? '못의 모양이 틀렸어요' : '경계 위치가 틀렸어요',
        okPos ? (st.note || '') : ('이 부등식의 경계는 ' + D.neg(st.boundary) + D.josa(st.boundary, '이에요', '예요') + '. ' + (st.include ? '포함이니 ●' : '제외라 ○') + '.'));
      later(function () {
        if (S.sub.wrongs >= 2) revealAndAdvance(st);
        else { S.land.state = 'idle'; S.land.include = null; S.timeLeft = Math.max(5, S.clock * 0.6); }
      }, 800);
    }
  }

  function hintOf(step) {
    if (!step) return '';
    if (step.type === 'gate') {
      var ok = step.opts.filter(function (o) { return o.ok; })[0];
      return (ok ? '정답은 ' + stripTags(ok.label) + '. ' : '') + (step.steps || '');
    }
    if (step.type === 'lever') return 'x ' + step.sign1 + ' ' + step.rhs + '  —  ' + (step.steps || '');
    return '경계 ' + D.neg(step.boundary) + '에 ' + (step.include ? '●(포함)' : '○(제외)') + ', ' + (step.dir === 'left' ? '왼쪽' : '오른쪽') + '으로 칠해요';
  }

  /* ------------------------------------------------------------------ 업데이트 */
  function update(dt) {
    if (!S || S.paused) return;
    S.t += dt;
    /* 타임어택 60초는 실제 시계 그대로 — 피드백·준비 시간에도 멈추지 않는다 */
    if (mode === 'timeattack') {
      S.limitT += dt;
      if (S.limitT >= 60) { S.limitT = 60; endRun('time'); return; }
    }
    if (S.feverT > 0) { S.feverT -= dt; if (S.feverT <= 0) document.body.classList.remove('fever'); }
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 1.7);
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 1.9);
    if (S.worldFlip > 0) S.worldFlip = Math.max(0, S.worldFlip - dt * 1.4);
    if (S.boss && S.boss.hit > 0) S.boss.hit = Math.max(0, S.boss.hit - dt * 2);

    S.texts.forEach(function (x) { x.t += dt; x.y -= dt * 26; });
    S.texts = S.texts.filter(function (x) { return x.t < 1.0; });
    S.flies.forEach(function (f) { f.t += dt; });
    S.flies = S.flies.filter(function (f) { return f.t < f.dur; });

    if (S.lever) {
      S.lever.k += ((S.lever.flipped ? 1 : 0) - S.lever.k) * Math.min(1, dt * 12);
      if (S.lever.anim > 0) S.lever.anim = Math.max(0, S.lever.anim - dt);
    }

    if (S.sub.phase === 'done') {
      S.sub.doneT -= dt;
      if (S.sub.doneT <= 0) {
        if (S.round && S.stepIdx + 1 < S.round.steps.length) { S.stepIdx++; beginStep(); }
        else nextRound();
      }
      return;
    }
    if (!S.step) return;
    if (S.readyT > 0) { S.readyT -= dt; return; }

    if (S.step.type === 'gate') {
      if (S.gate.phase === 'idle') {
        S.timeLeft -= dt;
        if (S.timeLeft <= 0) { S.timeLeft = 0; resolveGate(); }
      } else if (S.gate.phase === 'dash') {
        S.gate.t += dt;
        if (S.gate.t >= 0.40) { S.gate.t = 0; resolveGate(); }
      }
    } else if (S.step.type === 'lever') {
      if (S.gate.phase === 'run') {
        S.timeLeft -= dt;
        S.gate.pt = Math.min(1, S.gate.pt + dt / (S.travel || 3));
        if (S.gate.pt >= 1 || S.timeLeft <= 0) { S.timeLeft = Math.max(0, S.timeLeft); resolveLever(); }
      } else if (S.gate.phase === 'pass' || S.gate.phase === 'miss') {
        S.gate.t += dt;
      }
    } else if (S.step.type === 'land') {
      if (S.land.state === 'idle') {
        S.timeLeft -= dt;
        if (S.timeLeft <= 0) {
          S.timeLeft = 0;
          addMiss('time-out', '시간 초과 — 착지하지 못했어요', hintOf(S.step), 'timeout');
          S.land.state = 'bad';
          /* 시간 초과로 착지가 끝났으면 누르고 있던 손은 놓아 준다 */
          holding = false; holdT = 0; holdId = null;
          var stpL = S.step;
          later(function () { revealAndAdvance(stpL); }, 900);
        }
      }
    }
  }

  /* ------------------------------------------------------------------ 렌더 */
  function render() {
    var w = view.w, h = view.h;
    A.drawBackdrop(ctx, w, h, view.tall, S ? S.t : 0, { dpr: view.dpr });
    if (!S) return;
    ctx.save();
    var shake = S.shake;
    if (shake > 0 && S.sub.phase !== 'done') {
      var m = shake * 7;
      ctx.translate(Math.sin(S.t * 70) * m, Math.cos(S.t * 63) * m * 0.6);
    }
    var bb = B;
    if (S.boss) {
      /* R7: 낮은 보드(568×320 보스전 B.h≈192)에서는 문지기 띠를 32px 고정으로 두면
         착지 수직선이 들어갈 자리가 사라졌다 — 보드 높이에 비례해 줄어든다 */
      var sh = clamp(B.h * 0.098, Math.min(32, B.h * 0.115), 52);
      bb = { x: B.x, y: B.y + sh + 5, w: B.w, h: B.h - sh - 5 };
    }
    A.drawBoard(ctx, bb, {});
    S.hit = [];

    /* 피드백 배너가 놓이는 아래 띄를 비워 둔다 — 레버·착지 버튼을 가리지 않게 */
    var feedH = clamp(bb.h * 0.072, Math.min(28, bb.h * 0.115), 52);
    var content = { x: bb.x, y: bb.y, w: bb.w, h: bb.h - feedH };

    var kind = stepKind();
    var L = A.layout(content, view.tall, kind);
    if (!S.boss) {
      A.deckHeader(ctx, content, 'GATE RUN · BRIDGE ' + stageBadge(), mode === 'timeattack' ? Math.ceil(Math.min(60, Math.max(0, 60 - S.limitT))) + 's' : Math.ceil(Math.max(0, S.timeLeft)) + 's');
    }

    if (S.boss) {
      var strip = { x: B.x + B.w * 0.015, y: B.y + B.h * 0.012, w: B.w * 0.97, h: clamp(B.h * 0.098, Math.min(32, B.h * 0.115), 52) };
      A.drawBossStrip(ctx, strip, S.boss, S.t);
    }
    if (!S.step) { ctx.restore(); return; }

    A.drawProblemCard(ctx, L.card, S.round.q, { tag: S.step.type === 'land' ? 'LANDING ZONE' : 'GATE RUN' });

    if (S.step.type === 'gate') renderGateStep(L);
    else if (S.step.type === 'lever') renderLeverStep(L);
    else renderLandStep(L);

    drawFX();
    ctx.restore();

    if (S.flash > 0) {
      ctx.save();
      ctx.globalAlpha = S.flash * 0.32;
      ctx.fillStyle = S.flashColor;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
    /* 부등호가 뒤집히면 세상이 잠깐 거꾸로 흐른다 */
    if (S.worldFlip > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.5, S.worldFlip * 0.9);
      var g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, 'rgba(255,197,61,0)');
      g.addColorStop(0.5, 'rgba(255,197,61,.55)');
      g.addColorStop(1, 'rgba(255,197,61,0)');
      ctx.fillStyle = g;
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

  function trackGlow(L, cx) {
    /* 러너에서 게이트까지 초록/금색 트랙 */
    ctx.save();
    var grd = ctx.createLinearGradient(0, L.field.y + L.field.h, 0, L.field.y);
    grd.addColorStop(0, 'rgba(47,191,160,.22)');
    grd.addColorStop(1, 'rgba(47,191,160,0)');
    ctx.fillStyle = grd;
    var w2 = Math.max(16, L.field.w * 0.05);
    ctx.beginPath();
    ctx.moveTo(cx - w2, L.field.y + L.field.h);
    ctx.lineTo(cx - w2 * 0.35, L.field.y + L.field.h * 0.35);
    ctx.lineTo(cx + w2 * 0.35, L.field.y + L.field.h * 0.35);
    ctx.lineTo(cx + w2, L.field.y + L.field.h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function renderGateStep(L) {
    var t = S.t, st = S.step;
    var gy = L.gates[0].y + L.gates[0].h;
    var cx0 = L.field.x + L.field.w / 2;
    A.drawTrack(ctx, L.field, { t: t });
    trackGlow(L, cx0);

    /* 두 게이트 */
    for (var i = 0; i < L.gates.length; i++) {
      var g = L.gates[i];
      var opt = st.opts[i] || { label: '—' };
      var state = 'idle';
      if (S.gate.side === i && S.gate.phase === 'dash') state = 'commit';
      if (S.gate.side === i && S.gate.phase === 'pass') state = 'ok';
      if (S.gate.side === i && S.gate.phase === 'miss') state = 'bad';
      if (S.gate.badSide === i) state = 'bad';
      /* ← → 로 강조한 게이트 — Enter/Space로 달려 들어갈 쪽을 눈으로 보여 준다 */
      if (state === 'idle' && S.gate.focus === i) state = 'hover';
      A.drawGate(ctx, g, { side: i, label: stripTags(opt.label), t: t, state: state, key: String(i + 1), progress: S.gate.p });
      S.hit.push({ id: 'gate', i: i, x: g.x, y: g.y, w: g.w, h: g.h });
    }
    if (S.gate.phase === 'pass' && S.gate.side >= 0 && !S.gate.fx) {
      S.gate.fx = true;
      var tg = L.gates[S.gate.side];
      addFloat('+' + (S.gate.gain || 0), tg.x + tg.w / 2, tg.y + tg.h * 0.42);
    }

    /* 러너 */
    var rh = Math.min(L.field.h * 0.34, L.field.w * 0.26, 190);
    var rxp = cx0, ryp = L.field.y + L.field.h * 0.95;
    var tilt = 0;
    if (S.gate.side >= 0) {
      var target = L.gates[S.gate.side];
      var k = 0;
      if (S.gate.phase === 'dash') k = clamp(S.gate.t / 0.40, 0, 1);
      else if (S.gate.phase === 'pass' || S.gate.phase === 'miss') k = 1;
      rxp = A.lerp(cx0, target.x + target.w / 2, k);
      ryp = A.lerp(ryp, target.y + target.h * 0.80, k);
      rh = A.lerp(rh, rh * 0.55, k);
      tilt = 0.10 * Math.sin(S.t * 22) * k;
    } else {
      ryp += Math.sin(t * 3.2) * L.field.h * 0.006;
    }
    A.drawRunner(ctx, rxp, ryp, rh, { t: t, glow: true, tilt: tilt });

    /* 시간이 얼마 없으면 남은 구간이 빨갛게 */
    if (S.timeLeft < S.clock * 0.32) {
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.25 * Math.sin(S.t * 8);
      ctx.strokeStyle = 'rgba(226,87,111,.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx0, gy + L.field.h * 0.13, rh * 0.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function renderLeverStep(L) {
    var t = S.t, st = S.step;
    var needFlip = stepNeg(st);
    var g = L.gates[0];
    var cx = g.x + g.w / 2;
    A.drawTrack(ctx, L.field, { t: t });
    trackGlow(L, cx);
    var state = 'idle';
    if (S.gate.phase === 'pass') state = 'ok';
    if (S.gate.phase === 'miss') state = 'bad';
    A.drawGate(ctx, g, { side: needFlip ? 1 : 0, label: st.op, t: t, state: state, key: '⌄', hint: '' });
    S.hit.push({ id: 'gate', i: 0, x: g.x, y: g.y, w: g.w, h: g.h });
    if (S.gate.phase === 'pass' && !S.gate.fx) {
      S.gate.fx = true;
      addFloat('+' + (S.lever.gain || 0), g.x + g.w / 2, g.y + g.h * 0.42);
    }

    var rh = Math.min(L.field.h * 0.34, L.field.w * 0.30, 140);
    var pt = clamp(S.gate.pt || 0, 0, 1);
    var ryp = A.lerp(L.field.y + L.field.h * 0.97, g.y + g.h * 0.86, pt * pt);
    var fx = Math.min(1, pt * 1.15);
    var rsz = rh * (1 - fx * 0.18);
    A.drawRunner(ctx, cx, ryp, rsz, { t: t, glow: true });

    /* 레버 */
    var hintTxt = S.lever.flipped
      ? (needFlip ? '뒤집힘 — 이대로 통과하세요' : '뒤집힘 — 다시 뒤집어 되돌리세요')
      : (needFlip ? '아래로 스와이프 · Space' : '양수 게이트 — 방향은 그대로');
    A.drawLever(ctx, L.lever, {
      sign: S.lever.sign, flipped: S.lever.flipped, k: 0.10 + S.lever.k * 0.80,
      op: st.op, rhs: st.rhs, t: t, neg: needFlip,
      state: S.lever.anim > 0 ? 'flipping' : (S.gate.phase === 'miss' ? 'bad' : 'idle'),
      hint: hintTxt
    });
    S.hit.push({ id: 'lever', x: L.lever.x, y: L.lever.y, w: L.lever.w, h: L.lever.h });
  }

  function renderLandStep(L) {
    var t = S.t, st = S.step;
    A.drawTrack(ctx, L.field, { t: t });
    A.drawNumberLine(ctx, L.line, {
      range: st.range || [-5, 5],
      boundary: st.boundary,
      marker: S.land.pos,
      include: S.land.include,
      dir: S.land.state === 'ok' ? st.dir : null,
      shade: S.land.state === 'ok',
      shadeBoundary: st.boundary,
      showBoundary: level === 1 || !!S.land.hinted,
      state: S.land.state === 'idle' ? '' : S.land.state,
      t: t
    });
    S.hit.push({ id: 'line', x: L.line.x, y: L.line.y, w: L.line.w, h: L.line.h });

    /* 착지 버튼 */
    A.drawDropButton(ctx, L.dropBtn, { hold: S.land.hold });
    S.hit.push({ id: 'drop', x: L.dropBtn.x, y: L.dropBtn.y, w: L.dropBtn.w, h: L.dropBtn.h });
    if (S.land.state === 'ok' && !S.land.fx) {
      S.land.fx = true;
      addFloat('+' + (S.land.gain || 0), L.dropBtn.x + L.dropBtn.w / 2, L.dropBtn.y - 2);
    }
  }

  function drawFX() {
    S.texts.forEach(function (x) {
      ctx.save();
      ctx.globalAlpha = clamp(1 - x.t, 0, 1);
      A.txt(ctx, x.s, x.x, x.y, x.size || 18, x.color || '#1f8f78', 900, 'center');
      ctx.restore();
    });
  }

  /* ------------------------------------------------------------------ HUD */
  function syncHud() {
    if (!el.hud_badge) return;
    el.hud_badge.textContent = stageBadge();
    el.hud_name.textContent = stageName();
    if (el.hud_time) {
      /* 첫 프레임부터 실제 남은 시간을 보여 준다 — HTML 기본값 "12"가
         최대 0.17초(10프레임) 보이던 것 정정 */
      var leftT = mode === 'timeattack' ? Math.min(60, Math.max(0, 60 - (S.limitT || 0))) : Math.max(0, S.timeLeft);
      el.hud_time.classList.add('on');
      el.hud_time.textContent = Math.ceil(leftT) + '초';
      el.hud_time.classList.toggle('hot', leftT < (mode === 'timeattack' ? 11 : 3.2));
    }
    if (el.boss_tag) el.boss_tag.classList.remove('on');
    el.hud_dots.innerHTML = stages().map(function (s, i) {
      var on = mode === 'campaign' && i <= S.stageIdx;
      return '<i class="' + (on ? 'on' : '') + '"></i>';
    }).join('');
    if (el.res_kills) {
      el.res_kills.textContent = S.solved + (mode === 'campaign' ? '/' + S.totalRounds : '');
    }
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
      : 'linear-gradient(90deg,#9bd8ff,#4dabf7)';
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

  function syncSide() {
    if (!el.side_guide_stage) return;
    var st = curStage();
    el.side_guide_stage.textContent = (mode === 'campaign' ? st.badge + ' ' + st.name : stageName());
    var round = S.round;
    el.side_guide.innerHTML =
      '<div class="pk-kv"><span>문항</span><b>' + (mode === 'campaign' ? (S.roundIdx + 1) + '/' + S.totalRounds : S.solved + 1) + '</b></div>' +
      '<div class="pk-kv"><span>스텝</span><b>' + (S.stepIdx + 1) + '/' + (round ? round.steps.length : 1) + '</b></div>';
    var acc0 = (run && run.attempts) ? Math.round(run.correct / run.attempts * 100) : 100;
    var prog = '';
    stages().forEach(function (s, i) {
      var cls = '';
      if (mode === 'campaign') cls = i < S.stageIdx ? 'done' : (i === S.stageIdx ? 'on' : '');
      prog += '<i class="' + cls + '"></i>';
    });
    el.side_progress.innerHTML = '<div class="pk-dots">' + prog + '</div>' +
      '<div class="pk-prog-top"><b>' + (mode === 'campaign' ? S.solved + '/' + S.totalRounds : S.solved) + '</b><span>통과한 게이트</span></div>';
    el.side_run.innerHTML =
      '<div class="pk-stat"><span>점수</span><b>' + S.score + '</b></div>' +
      '<div class="pk-stat"><span>정답률</span><b>' + acc0 + '%</b></div>' +
      '<div class="pk-stat"><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
      '<div class="pk-stat"><span>트랙</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
    el.side_concept.innerHTML =
      '<div class="pk-f pk-con"><b>' + (st.concept || '') + '</b></div>' +
      '<div class="pk-f pk-q"><b>이번 문제</b><em>' + esc(round ? round.q : '') + '</em></div>';
    var codes = Object.keys(S.stageStats.misses).map(function (k) { return { k: k, c: S.stageStats.misses[k] }; })
      .sort(function (a, b) { return b.c - a.c; }).slice(0, 3);
    el.side_codes.innerHTML = codes.length
      ? codes.map(function (x) {
        var c = D.CODES[x.k] || { label: x.k };
        return '<div class="pk-f"><b>' + esc(c.label) + '</b><em>' + x.c + '회</em></div>';
      }).join('')
      : '<div class="pk-f"><b>아직 없음</b><em>잘 달리고 있어요</em></div>';
  }

  /* ------------------------------------------------------------------ 칩 */
  function syncChips() {
    if (!el.chips || !S) return;
    var st = S.step;
    var html = '';
    var cls = 'chips';
    if (!st) html = '';
    else if (st.type === 'gate') {
      cls = 'chips on two';
      html = st.opts.map(function (o, i) {
        return '<button class="chip" data-act="gate' + i + '" type="button"><b>' + (i + 1) + '</b><span>' + esc(stripTags(o.label)) + '</span></button>';
      }).join('');
    } else if (st.type === 'lever') {
      cls = 'chips on two';
      html = '<button class="chip" data-act="flip" type="button"><b>⌄</b><span>부등호 뒤집기</span></button>' +
        '<button class="chip" data-act="sign" type="button"><b>=</b><span>x ' + S.lever.sign + ' ' + st.rhs + '</span></button>';
    } else {
      cls = 'chips on land';
      html = '<button class="chip" data-act="left" type="button"><b>◀</b><span>이동</span></button>' +
        '<button class="chip" data-act="right" type="button"><b>▶</b><span>이동</span></button>' +
        '<button class="chip" data-act="o" type="button"><b>○</b><span>제외</span></button>' +
        '<button class="chip" data-act="dot" type="button"><b>●</b><span>포함</span></button>';
    }
    /* 레버 스텝만 부등호 칩의 실시간 방향(x < 5 등)을 서명에서 빼고 따로 글자만 바꾼다 —
       제자리에서 뒤집을 때마다 칩을 다시 그리지 않게. 게이트 스텝까지 이 치환을 하면
       보기 라벨('x > 4'·'x < 4')이 모두 'x'로 줄어 서로 다른 연속 게이트 문항에서
       서명이 같아져 하단 칩이 이전 문제 보기로 고정됐다 */
    var sig = '';
    if (st) {
      sig = (st.type === 'lever')
        ? st.type + '|' + html.replace(/x [<>≤≥] [^<]*/g, 'x')
        : st.type + '|' + html;
    }
    if (sig !== S.chipsSig) {
      S.chipsSig = sig;
      el.chips.className = cls;
      el.chips.innerHTML = html;
    }
    if (st && st.type === 'lever' && el.chips.querySelector('[data-act=sign] span')) {
      el.chips.querySelector('[data-act=sign] span').textContent = 'x ' + S.lever.sign + ' ' + st.rhs;
    }
  }

  /* 조작 안내 한 줄 — 스텝마다(게이트·레버·착지) 그 스텝에 맞는 조작만 보여 준다.
     좁은 터치 화면(768px 미만)에서는 키보드 안내를 빼고 터치 동작만 적는다 */
  function syncPadHint(st) {
    if (!el.padhint) return;
    var touch = window.innerWidth < 768;
    var ph = '';
    if (!st) ph = '';
    else if (touch) {
      ph = st.type === 'gate' ? '<b>해가 맞는 게이트를 탭하세요</b>'
        : st.type === 'lever' ? '<b>레버를 아래로 스와이프해 방향을 뒤집어요</b>'
          : '<b>수직선을 탭해 이동 · 착지 버튼을 길게 눌러 못을 박아요</b>';
    } else {
      ph = st.type === 'gate' ? '<b>게이트를 탭</b><i>·</i><b>← → 강조 · Enter</b><i>·</i><kbd>1</kbd><kbd>2</kbd> 게이트 <i>·</i><kbd>Esc</kbd> 일시정지'
        : st.type === 'lever' ? '<b>레버를 아래로 스와이프</b><i>·</i><kbd>Space</kbd> 뒤집기 <i>·</i><kbd>Esc</kbd> 일시정지'
          : '<b>수직선 탭 ·</b> <kbd>← →</kbd> 이동 <i>·</i><b>길게 눌러 착지</b><i>·</i><kbd>Enter</kbd> ● <kbd>N</kbd> ○ <i>·</i><kbd>Esc</kbd> 일시정지';
    }
    if (el.padhint._sig !== ph) { el.padhint._sig = ph; el.padhint.innerHTML = ph; }
  }

  function chipAct(act) {
    if (!S || S.paused || S.sub.phase !== 'run' || S.readyT > 0) return;
    SFX.unlock();
    var st = S.step;
    if (!st) return;
    if (act.indexOf('gate') === 0) { commitGate(parseInt(act.slice(4), 10)); return; }
    if (act === 'flip') { flipLever(); syncChips(); return; }
    if (act === 'sign') { toast('레버로 부등호를 바꿔요'); return; }
    if (act === 'left') { moveMarker(-1); return; }
    if (act === 'right') { moveMarker(1); return; }
    if (act === 'o') { dropNail(false); return; }
    if (act === 'dot') { dropNail(true); return; }
  }

  /* ------------------------------------------------------------------ 클리어 */
  /* 정답률은 판 전체(이어하기로 물려받은 시도 포함) 기준 — R8: 클리어 화면·사이드 패널이
     스테이지 한 판만의 정답률을 보여, 마지막 스테이지 클리어 100% 와 리포트 94%가
     서로 다른 값으로 찍히던 것 통일 */
  function runAcc() { return (run && run.attempts) ? run.correct / run.attempts : 0; }
  /* 이번 판 전체의 최고 콤보 — 스테이지가 바뀌어도 이어진다 */
  function comboBest() { return Math.max((run && run.maxCombo) || 0, (S && S.maxCombo) || 0); }

  function stageClear() {
    if (!S || S.phase === 'clear') return;
    S.phase = 'clear';
    SFX.play('clear');
    S.score += 180 + Math.max(0, S.energy) * 25;
    run.stages.push({
      badge: curStage().badge, name: curStage().name,
      firstTry: S.stageStats.firstTry, total: S.stageStats.total,
      attempts: S.stageStats.attempts, correct: S.stageStats.correct
    });
    var lk = lvKey();
    save.stageLv[lk] = Math.max(save.stageLv[lk] || 0, S.stageIdx + 1);
    var acc = runAcc();
    /* R8: 지금까지의 누적 걸린 시간을 단계별로 남긴다 — 타이틀에서 이어하기로 돌아와도
       마지막 구간만 재지 않고 앞서 깬 스테이지들의 시간까지 합쳐 보여 준다
       R9: '걸린 시간'은 스테이지 클리어 순간의 값으로 고정한다 — 전에는 리포트를 열 때
       다시 elapsed()를 재서 클리어 화면을 읽는 동안의 시간까지 '걸린 시간'에 섞였다 */
    var clearedMs = Math.round(Math.min(ELAPSED_CAP, elapsed()));
    run.elapsedMs = clearedMs;
    save.elapsedLv[lk] = clearedMs;
    if (S.stageIdx + 1 >= stages().length) { save.clearedLv[lk] = true; run.cleared = true; writeFinalBest(); }
    var sb = save.stageBestLv[lk] || (save.stageBestLv[lk] = {});
    var prev = sb[S.stageIdx];
    if (!prev || S.score > prev.score) sb[S.stageIdx] = { score: S.score, grade: gradeOf(acc, S.score) };
    /* 스테이지 클리어 시점에도 오개념을 저장한다 — 전에는 마지막 스테이지 완주(report/clear)
       때만 저장해서, 중간 스테이지 클리어 화면의 '아케이드 홈'으로 나가거나 창을 닫으면
       그때까지 틀린 오개념이 통째로 사라졌다 */
    flushMisses();
    writeSave();
    var last = S.stageIdx + 1 >= stages().length;
    run.carry = S.score;
    run.carryCombo = S.combo;
    el.clear_badge.textContent = last ? '★' : curStage().badge;
    el.clear_title.textContent = last ? '3단원 클리어 — 게이트 러너 완주!' : '스테이지 클리어';
    el.clear_conc.innerHTML = last
      ? '다섯 스테이지를 모두 통과했어요. <b>게이트 선택</b>부터 <b>음수 게이트의 레버</b>, <b>수직선 착지</b>까지 손으로 확인했습니다.'
      : '게이트 <b>' + S.solved + '개</b>를 통과하고 다음 구간이 열렸어요.<br><span style="font-size:12.5px;color:#7d8da6">방금 확인한 개념 — ' + esc(stripTags(curStage().concept)) + '</span>';
    el.clear_rows.innerHTML =
      '<div><span>점수</span><b>' + S.score + '</b></div>' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '<em>%</em></b></div>' +
      '<div><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
      '<div><span>게이트</span><b>' + S.solved + '<em>개</em></b></div>';
    el.btn_clear_next.textContent = last ? '수업 리포트 →' : '다음 스테이지 →';
    el.btn_clear_next.dataset.last = last ? '1' : '0';
    el.btn_clear_report.style.display = last ? 'none' : '';
    show('clear');
  }

  function endRun(reason) {
    if (!S || S.phase === 'clear') return;
    /* 무한·챌린지의 트랙 소진 예약(700ms)이 일시정지 중에 닿으면, 멈춘 판 위로
       리포트가 뜨면서 일시정지 창이 남아 다음 판 위에 그대로 겹쳤다 — 먼저 닫는다 */
    if (S.paused) closePause();
    S.phase = 'clear';
    SFX.play(reason === 'line' ? 'hurt' : 'clear');
    /* 무한·챌린지에서 실수로 트랙이 소진돼 판이 끝날 때 그 라운드는 아직 정답 확인 전이라
       총 문항(total)에 들어가지 않았다 — 오답 시도(attempts)는 이미 셌는데 total이 빠지면
       「정답률 50%」인데 「첫 시도 정답 1/1」처럼 분모가 어긋난다. 오답이 난 진행 중 라운드를
       한 번만 총 문항에 넣는다(타임어택 종료 때 오답 없는 진행 중 라운드는 그대로 제외). */
    if (!S.roundCounted && S.roundWrong) {
      S.roundCounted = true;
      S.stageStats.total++;
      if (run) run.total++;
    }
    run.stages.push({
      badge: stageBadge(), name: stageName(),
      firstTry: S.stageStats.firstTry, total: Math.max(1, S.stageStats.total),
      attempts: S.stageStats.attempts, correct: S.stageStats.correct
    });
    /* 첫 문제를 곧바로 틀려 끝난 판(챌린지 등)은 아직 센 문항이 0이라
       리포트 「첫 시도 정답 0/0」이 스테이지 막대 「0/1」과 어긋났다 */
    if (run.total < 1) run.total = 1;
    run.elapsedMs = mode === 'timeattack' ? S.limitT * 1000 : elapsed();
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S.score);
    run.newRecord = false;
    if (mode === 'timeattack') {
      /* [R9] 0점으로 끝난 판도 첫 기록으로 남긴다 — 리포트·타이틀이 '아직 기록 없음' 대신
         0점 기록을 보여 주게(0점에는 등급 없음) */
      var prevTa = own(save.ta, 'score') ? save.ta.score : -1;
      if (prevTa < 0 || S.score > prevTa) {
        save.ta = (S.score > 0) ? { score: S.score, grade: grade, accuracy: acc, solved: S.solved }
          : { score: 0, grade: '', accuracy: acc, solved: S.solved };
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
    /* 모드별 최고 기록 분리 — 수업 모드 최고는 "완주한 판"에서만 갱신한다 */
    if (!run.bestSaved && (run.mode !== 'campaign' || run.cleared)) {
      var cb = curBest();
      if (run.mode === 'campaign' && score > (cb.score || 0)) {
        save.bestLv[lvKey()] = { score: score, grade: gradeOf(acc, score), accuracy: acc };
        run.newRecord = true;   /* 동점은 신기록이 아니다 */
      }
      run.bestSaved = true;
    }
    if (!run.missSaved) {
      flushMisses();
      run.missSaved = true;
    }
    writeSave();
  }

  /* 오개념 집계 — 아직 세이브에 넣지 않은 몫(run.missMark 기준)만 더한다.
     스테이지 클리어·리포트 때만 저장하면, 판 도중 일시정지→나가기나 무한·챌린지·
     타임어택의 '처음부터 다시'로 판을 버릴 때 그때까지 틀린 오개념이 사라졌다.
     나갈 때·다시 시작할 때도 불러 주고, 바뀐 것이 있을 때만 저장한다(이중 집계 없음). */
  function flushMisses() {
    if (!run) return false;
    run.missMark = run.missMark || {};
    var changed = false;
    Object.keys(run.misses || {}).forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(D.CODES, k)) return;
      var d = run.misses[k] - (run.missMark[k] || 0);
      if (d > 0) { save.misses[k] = Math.min(9999, (save.misses[k] || 0) + d); changed = true; }
      run.missMark[k] = run.misses[k];
    });
    if (changed) writeSave();
    return changed;
  }

  /* 모드별 최고 점수 */
  function bestOf(m) {
    m = m || (run ? run.mode : mode);
    if (m === 'timeattack') return save.ta.score || 0;
    if (m === 'endless') return save.endless.score || 0;
    if (m === 'challenge') return save.challenge.score || 0;
    return curBest().score || 0;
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
    var clearedLabel = run.cleared ? '⑤ 수직선 착지까지'
      : (run.mode !== 'campaign'
        ? (run.mode === 'timeattack' ? '⏱ 60초 타임어택' : (run.mode === 'endless' ? '∞ 무한 러너' : '★ 챌린지'))
        : (lastRow ? lastRow.badge + ' ' + lastRow.name + '까지' : '기록 없음'));
    /* 5스테이지 완주 전 캠페인 리포트(클리어 화면의 '수업 리포트')는 '수업 중간 리포트' —
       전에는 ①만 깨고 열어도 '수업 마무리 리포트'라고 적혀 완주한 것처럼 보였다 */
    var midReport = (run.mode === 'campaign' && !run.cleared);
    var teacher;
    /* 지도교사 한 줄은 미리 esc하지 않는다 — 공용 리포트 모듈(ArcadeReport의 rich 정제)이
       본문 전체를 한 번 이스케이프한 뒤 <b>·<em>·<small>만 되살린다. 여기서 esc까지 하면
       따옴표가 &quot; → &amp;quot;로 두 번 이스케이프돼 글자 그대로 보인다(c37b9b5 rich 정제 회귀). */
    if (!run.attempts) {
      teacher = '이번 판에는 게이트를 통과하지 못했어요. <b>양변에 같은 연산</b>부터 다시 짚어 주세요.';
    } else if (misses.length) {
      teacher = '오늘은 <b>' + misses[0].label + '</b> 하나만 다시 짚어 주세요. ' + ((D.CODES[misses[0].code] || {}).note || '');
    } else if (midReport) {
      teacher = '지금까지 모든 게이트를 한 번에 통과했어요. 다음 스테이지에서도 <b>음수로 나누면 방향이 뒤집힌다</b>를 스스로 말해 보게 하세요.';
    } else {
      teacher = '모든 게이트를 한 번에 통과했어요. <b>음수로 나누면 방향이 뒤집힌다</b>를 학생이 직접 설명하게 해 보세요.';
    }
    window.ArcadeReport.mount(el.report_mount, {
      title: run.mode === 'campaign' ? (midReport ? '수업 중간 리포트' : '수업 마무리 리포트')
        : (run.mode === 'timeattack' ? '60초 타임어택 리포트' : (run.mode === 'endless' ? '무한 러너 리포트' : '챌린지 리포트')),
      unitLabel: '중2 3단원 · 일차부등식',
      modeLabel: run.mode === 'campaign' ? ('수업 모드 · ' + levelInfo().name + '(' + levelInfo().tag + ')')
        : (run.mode === 'timeattack' ? '타임어택' : (run.mode === 'endless' ? '무한 러너' : '챌린지')),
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
        /* R8: '통과한 게이트'는 실제로 통과한 라운드(run.correct) — 문항 수(run.total)를 쓰면
           무한·챌린지에서 1개 통과인데 3개로 찍히고 정답률과 어긋났다 */
        { label: '통과한 게이트', value: run.correct + '개' },
        { label: '최고 콤보', value: comboBest() + '연속' },
        { label: '남은 트랙', value: (S && run.mode !== 'timeattack' ? S.energy + '/' + S.maxEnergy : '—') }
      ]
    });
    var score = S ? S.score : 0;
    var modeBest = bestOf(run.mode);
    var midCampaign = run.mode === 'campaign' && !run.cleared;
    var isNew = !midCampaign && !!run.newRecord && score > 0;   /* 동점은 신기록이 아니다 */
    /* [R9] 0점 완주도 타임어택·무한은 첫 기록으로 남으므로(score 키 존재) 기록 유무를 따로 본다.
       기록이 정말 없는 판(챌린지 첫 실수 등)만 '아직 기록 없음'으로 보여 준다 */
    var bestShown = Math.max(modeBest, score);
    var classBest = curBest().score || 0;
    var hasRec = run.mode === 'campaign' ? classBest > 0
      : run.mode === 'timeattack' ? own(save.ta, 'score')
        : run.mode === 'endless' ? own(save.endless, 'score')
          : ((save.challenge.solved || 0) > 0 || (save.challenge.score || 0) > 0);
    /* 중간 리포트의 부분 점수는 최고 기록으로 저장되지 않으므로 '이 모드 최고'라고 부르지 않는다 */
    var certBest;
    if (midCampaign) {
      certBest = modeBest > 0
        ? '이번 판 ' + score + '점 · 최고 기록 ' + modeBest + '점'
        : (score > 0 ? '이번 판 ' + score + '점 · 5스테이지를 모두 마치면 최고 기록으로 저장돼요' : '아직 기록 없음');
    } else {
      certBest = (hasRec || score > 0) ? '이 모드 최고 ' + bestShown + '점' : '아직 최고 기록이 없어요';
    }
    el.report_cert.innerHTML =
      '<div class="cert">' +
        (isNew ? '<span class="cert-new">NEW BEST</span>' : '') +
        '<div class="cert-top"><span>PICKLE ARCADE · G2 UNIT 3</span><span>부등호 게이트 러너 · ' + levelInfo().name + '</span></div>' +
        '<div class="cert-grade" data-grade="' + grade + '">' + grade + '</div>' +
        '<div class="cert-score">' + score + '<span>점</span></div>' +
        '<div class="cert-rows">' +
          '<div><span>정답률</span><b>' + Math.round(acc * 100) + '%</b></div>' +
          '<div><span>첫 시도 정답</span><b>' + run.firstTry + '/' + run.total + '</b></div>' +
          '<div><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
        '</div>' +
        '<div class="cert-foot">' + new Date().toLocaleDateString('ko-KR') + ' · ' + levelInfo().name + '(' + levelInfo().tag + ') · 이 기기에만 저장됨</div>' +
        '<div class="cert-best">' + certBest + '</div>' +
      '</div>';
    el.record_ribbon.classList.toggle('on', !!isNew);
    el.report_best.textContent = midCampaign
      ? ('진행 ' + progStage() + '/' + stages().length + ' · ' + levelInfo().name + '(' + levelInfo().tag + ')' +
        (modeBest > 0 ? ' · 최고 기록 ' + modeBest + '점' : ' · 5스테이지를 모두 마치면 최고 기록으로 저장돼요'))
      : (((hasRec || score > 0) ? '이 모드 최고 ' + bestShown + '점' : '아직 기록이 없어요') +
        ' · 진행 ' + progStage() + '/' + stages().length + ' · ' + levelInfo().name + ' 수업 최고 ' +
        (classBest > 0 ? classBest + '점' : '기록 없음'));
    /* 리포트 하단 버튼 문구 — 비캠페인 리포트(타임어택·무한·챌린지)에서도 '스테이지 선택'이라
       적혀 있었는데 실제로는 타이틀로 간다. 캠페인 리포트만 '스테이지 선택' 유지 */
    if (el.btn_report_stage) el.btn_report_stage.textContent = run.mode === 'campaign' ? '스테이지 선택' : '타이틀로';
  }

  /* ---------------------------------------------------------------- 타이틀 */
  /* 난이도 칩 — 타이틀에서만 바꿉니다. 직접 고른 단계는 세이브에 남습니다. */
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
    if (el.help_level) el.help_level.textContent = levelInfo().name + '(' + levelInfo().tag + ')';
    if (el.fact_count) {
      var n = stages().reduce(function (a, st) { return a + st.rounds.length; }, 0);
      el.fact_count.textContent = '5스테이지 · ' + n + '문항';
    }
  }
  function setLevel(next, quiet) {
    next = next === 2 ? 2 : 1;
    if (!quiet) { save.level = next; save.levelPicked = true; writeSave(); }
    if (next === level) { refreshDiffUI(); return; }
    level = next;
    refreshDiffUI();
    paintTitle();
    if (!quiet) toast(levelInfo().name + '(' + levelInfo().tag + ') 선택');
  }

  function paintTitle() {
    var parts = [];
    var cb = curBest();
    if (cb && cb.score) parts.push(levelInfo().name + ' 최고 <b>' + cb.score + '점</b> · ' + esc(cb.grade || '-') + '등급');
    if (progStage() > 0) parts.push('진행 <b>' + progStage() + '/' + stages().length + '</b>' + (progCleared() ? ' (완주)' : ''));
    if (save.ta && own(save.ta, 'score')) parts.push('타임어택 <b>' + save.ta.score + '점</b>');
    if (save.endless && own(save.endless, 'score')) parts.push('무한 <b>' + save.endless.score + '점</b>');
    if (save.challenge && save.challenge.solved) parts.push('챌린지 <b>' + save.challenge.solved + '문항</b>');
    el.title_best.innerHTML = parts.length ? parts.join(' · ') : '아직 기록이 없어요 — 첫 게이트로 달려 보세요.';
    /* 이어하기는 진행 중인 단계가 있을 때만 · 완주한 단계는 숨김(출발과 같은 곳으로 가게 됨).
       진행도가 마지막 스테이지(5/5)까지 찼는데 완주 표시만 빠진 저장값에서도 숨긴다 —
       전에는 '이어하기'가 떠서 눌러도 startIdx()가 0이라 1/5 처음부터 열렸다 */
    el.btn_continue.style.display = (progStage() > 0 && progStage() < stages().length && !progCleared()) ? '' : 'none';
    sizeTitle();
  }

  /* ------------------------------------------------------------------ 인트로 */
  function openIntro(idx) {
    var list = stages();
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
    el.intro_rounds.textContent = levelInfo().name + '(' + levelInfo().tag + ') · 문항 ' + st.rounds.length + ' · 약 ' + st.minutes;
    el.btn_intro_go.dataset.idx = String(idx);
    show('intro');
  }

  /* ---------------------------------------------------------------- 기록실 */
  function openRecords() {
    var m = save.misses || {};
    var top = Object.keys(m).sort(function (a, b) { return m[b] - m[a]; }).slice(0, 3);
    var sbNow = curStageBest();
    var stageBars = stages().map(function (st, i) {
      var b = sbNow[i];
      var r = b ? clamp((b.score || 0) / 2400, 0, 1) : 0;
      var cls = r >= 0.8 ? 'fill' : (r >= 0.55 ? 'fill mid' : 'fill low');
      return '<div class="rec-bar"><span class="nm">' + st.badge + ' ' + esc(st.short || st.name) + '</span>' +
        '<span class="track"><span class="' + cls + '" style="width:' + Math.round(r * 100) + '%"></span></span>' +
        '<span class="v">' + (b ? b.score + '점' : '—') + '</span></div>';
    }).join('');
    var cb = curBest(), ob = otherBest();
    var otherLv = levelInfo().id === 1 ? D.levelInfo(2) : D.levelInfo(1);
    var otherLine = ob && ob.score ? ('<p class="rec-other">' + otherLv.name + ' 최고 ' + ob.score + '점 · ' + esc(ob.grade || '-') + '등급</p>') : '';
    el.records_mount.innerHTML =
      '<div class="rec-grid">' +
        '<div class="rec-card"><h4>🎓 수업 모드 최고 · ' + levelInfo().name + '</h4><div class="big"><b>' + (cb.score || 0) + '</b><span>점</span>' +
          '<span class="grade">' + esc(cb.grade || '-') + '</span></div>' +
          '<p>정답률 ' + (cb.accuracy ? Math.round(cb.accuracy * 100) : 0) + '% · 진행 ' + progStage() + '/' + stages().length + (progCleared() ? ' (완주)' : '') + '</p>' + otherLine + '</div>' +
        '<div class="rec-card"><h4>⏱ 60초 타임어택</h4><div class="big"><b>' + (save.ta.score || 0) + '</b><span>점</span>' +
          '<span class="grade">' + esc(save.ta.grade || '-') + '</span></div>' +
          '<p>게이트 ' + (save.ta.solved || 0) + '개 통과</p></div>' +
        '<div class="rec-card"><h4>∞ 무한 러너</h4><div class="big"><b>' + (save.endless.score || 0) + '</b><span>점</span></div>' +
          '<p>게이트 ' + (save.endless.solved || 0) + '개 통과</p></div>' +
        '<div class="rec-card"><h4>★ 챌린지</h4><div class="big"><b>' + (save.challenge.solved || 0) + '</b><span>문항</span></div>' +
          '<p>최고 ' + (save.challenge.score || 0) + '점 · 실수 1회면 종료</p></div>' +
        '<div class="rec-card rec-wide"><h4>🚩 스테이지별 최고 · ' + levelInfo().name + '</h4><div class="rec-bars">' + stageBars + '</div></div>' +
        '<div class="rec-card rec-wide"><h4>🚨 누적 오개념</h4>' +
          (top.length ? '<div class="rec-miss">' + top.map(function (k) {
            var c = D.CODES[k] || { label: k };
            return '<div><b>' + esc(c.label) + '</b><em>' + m[k] + '회</em></div>';
          }).join('') + '</div>' : '<p>아직 쌓인 오개념이 없어요. 한 판 끝내면 여기에 기록됩니다.</p>') +
        '</div>' +
        '<div class="rec-card rec-wide"><h4>🎮 플레이</h4><p>이 기기에서 ' + (save.plays || 0) + '판 플레이 · ' +
          (save.updatedAt ? '마지막 ' + esc(save.updatedAt.slice(5, 16).replace('T', ' ')) : '기록 없음') + '</p></div>' +
      '</div>';
    show('records');
  }

  /* ------------------------------------------------------------------ 일시정지 */
  function openPause() {
    if (screen !== 'play' || !S || S.phase !== 'run' || S.paused) return;
    S.paused = true;
    /* 일시정지 중에는 착지 버튼을 누르고 있던 손을 거둔다 — holdT가 멈춘 동안에도 계속
       쌓여, 돌아와 손을 떼면 짧게 눌러도 ●로 찍히거나 누름 표시가 남았다 */
    holding = false; holdT = 0; holdId = null;
    if (S.land) S.land.hold = 0;
    run.pauseStart = now();
    el.pause.classList.add('on');
    el.pause_stage.textContent = stageBadge() + ' ' + stageName();
    el.pause_score.textContent = S.score + '점';
    /* [R9] 일시정지 카드도 클리어·사이드·리포트와 같은 판(run) 전체 기준 — 정답률·최고 콤보를
       판 전체 값으로 보여 준다(전에는 지금 콤보 S.combo만 있어 화면마다 달라 보였다) */
    var pauseAcc = Math.round((run && run.attempts ? run.correct / run.attempts : 1) * 100);
    el.pause_rows.innerHTML =
      '<div><span>정답률</span><b>' + pauseAcc + '%</b></div>' +
      '<div><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
      '<div><span>트랙</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
    el.btn_pause_sound.textContent = SFX.enabled() ? '소리 끄기' : '소리 켜기';
    /* 무한·챌린지·타임어택은 스테이지가 하나라 '이 스테이지 다시'가 어색하다 */
    if (el.btn_pause_restart) el.btn_pause_restart.textContent = mode === 'campaign' ? '이 스테이지 다시' : '처음부터 다시';
    /* 키보드 사용자가 일시정지 창 안에서 바로 조작하게 '계속하기'로 포커스를 옮긴다 */
    syncModalInert();
    try { if (el.btn_resume) el.btn_resume.focus(); } catch (e) {}
    SFX.play('pause');
  }

  function closePause() {
    if (!S || !S.paused) return;
    S.paused = false;
    if (run.pauseStart) { run.pauseMs += now() - run.pauseStart; run.pauseStart = 0; }
    el.pause.classList.remove('on');
    syncModalInert();
    /* 일시정지 창 안에 있던 포커스가 사라진 버튼에 남아 엉뚱한 곳이 눌리지 않게 내려놓는다.
       (플레이 중 Enter/Space는 게임 입력이라 HUD 버튼으로 포커스를 되돌리면 Space가 버튼을 누른다) */
    try { if (document.activeElement && el.pause.contains(document.activeElement)) document.activeElement.blur(); } catch (e) {}
    lastTs = 0;
  }

  /* 모달(도움말·일시정지)이 열려 있는 동안 배경을 inert로 잠근다 — 포인터·Tab·
     스크린리더 가상 커서가 뒤 화면으로 새지 않게. 도움말은 .app 밖(형제)이라 .app을
     잠그고, 일시정지는 .app 안(play 화면)에 있어 형제인 .play-shell만 잠근다.
     inert를 지원하지 않는 환경은 trapTab이 그대로 막는다. */
  function setInert(node, on) { if (node && 'inert' in node) { try { node.inert = !!on; } catch (e) {} } }
  function syncModalInert() {
    var app = document.querySelector('.app');
    var shell = document.querySelector('.play-shell');
    var helpOn = !!(el.help && el.help.classList.contains('on'));
    var pauseOn = !!(el.pause && el.pause.classList.contains('on'));
    setInert(app, helpOn);
    setInert(shell, !helpOn && pauseOn);
  }

  /* ------------------------------------------------------------------ 모달 포커스
     모달(도움말·일시정지)이 떠 있을 때 Tab 포커스가 그 안에서만 돌게 한다.
     예전에는 Tab이 뒤 화면의 버튼으로 빠져나가
     · 도움말이 열린 타이틀에서 Enter가 뒤의 '출발'을 눌러 인트로로 넘어갔고,
     · 일시정지에서 '나가기'·'이 스테이지 다시'에 포커스가 간 채 Enter를 누르면
       그 버튼이 아니라 '계속하기'가 눌렸다. */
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
     타이틀의 모드 카드, 인트로의 '← 나가기', 클리어의 '아케이드 홈'에서 Enter가
     기본 동작(출발·다음 스테이지)으로 가로채지지 않게. 화면이 바뀌며 숨은 버튼에
     남은 포커스는 offsetParent가 null이라 걸러진다. */
  function focusedControl() {
    var a = document.activeElement;
    return !!(a && a !== document.body && a.offsetParent !== null && (a.tagName === 'BUTTON' || a.tagName === 'A'));
  }
  var helpReturnFocus = null;
  function openHelp() {
    if (!el.help) return;
    helpReturnFocus = document.activeElement;
    el.help.classList.add('on');
    syncModalInert();
    try { if (el.btn_help_close) el.btn_help_close.focus(); } catch (e) {}
  }
  function closeHelp() {
    if (!el.help) return;
    var wasInHelp = !!(document.activeElement && el.help.contains(document.activeElement));
    el.help.classList.remove('on');
    syncModalInert();   /* inert를 먼저 풀어야 아래 포커스 복귀가 배경 버튼에 먹는다 */
    /* 도움말을 열었던 버튼으로 포커스를 되돌린다 — 없으면(터치 등) 포커스를 내려놓는다 */
    if (wasInHelp) {
      var back = helpReturnFocus;
      helpReturnFocus = null;
      if (back && back !== document.body && back.offsetParent !== null && back.focus) {
        try { back.focus(); } catch (e1) {}
      } else {
        try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e2) {}
      }
    }
  }

  function restartStage() {
    if (!S) return;
    /* 타임어택·무한·챌린지 '처음부터 다시' — 버린 판에서 틀린 오개념은 기록실에 남긴다.
       캠페인 '이 스테이지 다시'는 아래에서 이번 스테이지 몫을 되돌린다. */
    if (mode !== 'campaign') flushMisses();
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
         다음 오답이 이중·누락 없이 집계되게. 캠페인은 아직 저장하지 않은 오개념만 있으므로
         기준(missMark)을 건드리지 않는다 */
      if (mode !== 'campaign') run.missMark = JSON.parse(JSON.stringify(run.misses || {}));
    }
    var idx = S.stageIdx;
    var carry = S.scoreBase;
    closePause();
    el.feed.className = 'feed';
    if (mode === 'campaign') {
      run.carry = carry;
      run.maxCombo = S.runMaxBase || 0;   /* 버린 시도의 최고 콤보가 판 최고 콤보로 남지 않게 */
      /* 버린 시도의 시간은 세지 않는다 — 앞서 깬 스테이지들의 누적만 이어받는다 */
      run.priorMs = capInt(save.elapsedLv[lvKey()], ELAPSED_CAP);
      run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0;
      startStage(idx);
    } else {
      /* 무한·챌린지·타임어택은 '다시'가 판 전체를 새로 시작한다 —
         걸린 시간·최고 콤보가 버린 시도를 물려받지 않게 리셋. */
      run.startAt = now();
      run.pauseMs = 0;
      run.pauseStart = 0;
      run.maxCombo = 0;
      run.elapsedMs = 0;
      startStage(0);
    }
  }

  function exitToTitle() {
    /* 일시정지→나가기로 판을 버려도 그때까지 틀린 오개념은 기록실에 남긴다 */
    if (run) flushMisses();
    closePause();
    S = null;
    el.feed.className = 'feed';
    el.chips.innerHTML = '';
    if (el.wrap) el.wrap.classList.remove('boss');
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

  var press = null;     /* {x,y,moved,kind,id} */
  var holdT = 0, holding = false, holdId = null;

  function pointerDown(e) {
    if (screen !== 'play' || !S || S.paused || S.phase !== 'run' || S.sub.phase !== 'run' || S.readyT > 0) return;
    /* 우클릭·중클릭·펜 옆버튼은 무시한다 — 전에는 우클릭에도 게이트가 확정되고(정답이면 통과),
       레버가 뒤집혔다. button이 없는 합성 터치(__arcade3.tap)는 그대로 받는다 */
    if (e.button !== undefined && e.button !== null && e.button !== 0) return;
    SFX.unlock();
    var p = canvasPoint(e);
    var h = hitAt(p.x, p.y);
    press = { x: p.x, y: p.y, moved: false, h: h, id: e.pointerId };

    if (S.step.type === 'land') {
      /* 착지 버튼을 누르고 있는 동안 다른 손가락의 pointerdown(수직선 탭 이동·재누름)은
         무시한다 — 전에는 누른 채로 다른 손가락이 수직선을 탭하면 마커가 그 자리로 옮겨
         엉뚱한 위치에 못이 박혔다 */
      if (holding) return;
      if (h && h.id === 'drop') {
        holding = true; holdT = 0; holdId = (e.pointerId === undefined ? null : e.pointerId);
        /* 포인터 캡처 — 누른 채 버튼 밖으로 미끄러지거나 손가락이 가장자리로 나가도
           pointerup을 이 캔버스가 받아 착지가 풀리지 않게 한다 */
        try { el.wrap.setPointerCapture(e.pointerId); } catch (err) {}
        return;
      }
      if (h && h.id === 'line') {
        /* 선을 탭해서 이동 — art.js drawNumberLine의 축 범위(x0 = r.x + 20, x1 = r.x + r.w − 22)와
           같은 여백을 써야 눈금과 탭 위치가 어긋나지 않는다 */
        var stp = S.step;
        var rng2 = stp.range || [-5, 5];
        var x0 = h.x + 20, x1 = h.x + h.w - 22;
        var k = clamp((p.x - x0) / Math.max(1, x1 - x0), 0, 1);
        setMarker(rng2[0] + k * (rng2[1] - rng2[0]));
        return;
      }
      return;
    }
    if (S.step.type === 'lever') {
      if (h && (h.id === 'lever' || h.id === 'gate')) {
        press.kind = 'lever';
        if (e.pointerType !== 'mouse') { try { el.wrap.setPointerCapture(e.pointerId); } catch (err) {} }
        return;
      }
      return;
    }
    if (h && h.id === 'gate') commitGate(h.i);
  }

  function pointerMove(e) {
    if (screen !== 'play' || !S || S.paused) return;
    var p = canvasPoint(e);
    if (press && !press.moved) {
      var dx = p.x - press.x, dy = p.y - press.y;
      if (Math.abs(dx) > 26 || Math.abs(dy) > 26) {
        press.moved = true;
        if (S.step && S.step.type === 'lever' && S.sub.phase === 'run') {
          if (dy > 20) flipLever();
          else if (dy < -20) flipLever();
          syncChips();
        }
      }
      return;
    }
    if (e.pointerType === 'mouse' && S.step) {
      var h = hitAt(p.x, p.y);
      el.wrap.style.cursor = (h && (h.id === 'gate' || h.id === 'lever' || h.id === 'drop' || h.id === 'line')) ? 'pointer' : 'default';
    }
  }

  /* 터치가 취소(스크롤·시스템 제스처)됐을 때는 못을 박지 않는다 —
     pointercancel이 pointerUp과 같으면 길게 누르던 손이 끊긴 순간 오답이 찍혔다.
     끊긴 포인터가 누르고 있던 그 손가락일 때만 누름을 취소한다(다른 손가락 취소는 무시). */
  function pointerCancel(e) {
    var id = e && e.pointerId !== undefined ? e.pointerId : undefined;
    if (holding && (holdId === null || id === undefined || id === holdId)) {
      holding = false;
      holdT = 0;
      holdId = null;
      if (S && S.land) S.land.hold = 0;
    }
    if (!press || press.id === undefined || id === undefined || press.id === id) press = null;
  }

  function pointerUp(e) {
    if (!S) return;
    var id = e && e.pointerId !== undefined ? e.pointerId : undefined;
    /* 일시정지 중에 손을 떼도 착지·레버가 처리되지 않게(길게 누르던 손이 일시정지 뒤 풀리는 경우) */
    if (S.paused) {
      holding = false; holdT = 0; holdId = null;
      if (S.land) S.land.hold = 0;
      press = null;
      return;
    }
    /* 판이 이미 끝났으면(타임어택 60초 종료 등) 늦게 도착한 손 뗌으로 착지·레버를 처리하지 않는다 */
    if (S.phase !== 'run') {
      holding = false; holdT = 0; holdId = null;
      if (S.land) S.land.hold = 0;
      press = null;
      return;
    }
    if (holding) {
      if (holdId !== null && id !== undefined && id !== holdId) return;   /* 다른 손가락의 up은 무시 */
      holding = false;
      holdId = null;
      var long = holdT >= 0.34;
      holdT = 0;
      if (S.land) S.land.hold = 0;
      dropNail(long);
      press = null;
      return;
    }
    if (press && press.kind === 'lever' && !press.moved && S.readyT <= 0 && S.step && S.step.type === 'lever' && S.sub.phase === 'run') {
      if (press.id === undefined || id === undefined || press.id === id) {
        /* 레버는 짧은 탭으로도 뒤집을 수 있다 */
        flipLever();
        syncChips();
      }
    }
    press = null;
  }

  function bindInput() {
    var wrap = el.wrap;
    wrap.addEventListener('pointerdown', pointerDown);
    wrap.addEventListener('pointermove', pointerMove);
    wrap.addEventListener('pointerup', pointerUp);
    wrap.addEventListener('pointercancel', pointerCancel);
    /* 길게 눌러 착지할 때 브라우저 메뉴·선택이 끼어들지 않게 */
    wrap.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    if (el.chips) {
      el.chips.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-act]') : null;
        if (b) { SFX.unlock(); chipAct(b.getAttribute('data-act')); }
      });
    }
    document.addEventListener('keydown', function (e) {
      var k = e.key, lk = k.toLowerCase();
      if (lk === 'm') { toggleSound(); return; }
      /* 키를 누르고 있으면 생기는 반복 입력은 무시 — 인트로에서 누른 Enter가
         플레이 첫 게이트를 그대로 통과시키는 일을 막는다 */
      if (e.repeat) return;
      /* 도움말 모달이 열려 있으면 키보드는 모달만 다룬다 — 모달 뒤 화면(타이틀 Enter →
         인트로, 인트로 Esc → 타이틀)이 같이 움직이지 않게. Tab은 모달 안에서만 돌고,
         Esc·Enter·Space로 닫는다. */
      if (el.help && el.help.classList.contains('on')) {
        if (k === 'Tab') { trapTab(el.help, e); return; }
        if (k === 'Escape' || k === 'Enter' || k === ' ') { e.preventDefault(); closeHelp(); }
        return;
      }
      if (k === 'Escape') {
        if (screen === 'play') { if (S && S.paused) closePause(); else openPause(); return; }
        if (screen === 'intro') { show('title'); return; }
        if (screen === 'records') { show('title'); return; }
        return;
      }
      if (el.pause.classList.contains('on')) {
        if (k === 'Tab') { trapTab(el.pause, e); return; }
        if (k === 'Enter') {
          /* 포커스된 일시정지 버튼('이 스테이지 다시'·'소리 끄기'·'나가기')은 그 버튼이
             눌리게 양보하고, 포커스가 없을 때만 Enter=계속하기로 동작한다 */
          var aeP = document.activeElement;
          if (aeP && aeP !== document.body && aeP.offsetParent !== null && (aeP.tagName === 'BUTTON' || aeP.tagName === 'A')) return;
          e.preventDefault(); closePause();
        }
        return;
      }
      if (screen === 'title' && k === 'Enter') {
        if (focusedControl()) return;   /* 포커스된 모드 카드·난이도 칩·소리·도움말 버튼은 그 버튼이 눌리게 */
        e.preventDefault(); SFX.unlock();
        openIntro(0);   /* 출발 = 첫 스테이지부터 (이어하기는 startIdx) */
        return;
      }
      if (screen === 'intro' && k === 'Enter') {
        if (focusedControl()) return;   /* 포커스된 '← 나가기'·'출발' 버튼은 그 버튼이 눌리게 */
        e.preventDefault();
        newRun('campaign', parseInt(el.btn_intro_go.dataset.idx, 10) || 0);
        return;
      }
      /* 클리어 화면의 주 버튼(다음 스테이지 → / 수업 리포트 →)을 Enter로도 연다 —
         키보드만으로 플레이하면 클리어 화면에서 막히던 것. 포커스된 다른 버튼
         ('수업 리포트'·'아케이드 홈')은 그 버튼이 눌리게 양보한다. */
      if (screen === 'clear' && (k === 'Enter' || k === ' ')) {
        if (focusedControl()) return;
        e.preventDefault();
        el.btn_clear_next.click();
        return;
      }
      if (screen !== 'play' || !S || S.paused || !S.step || S.sub.phase !== 'run') return;
      /* 스테이지 배너·스텝 준비 시간(readyT)에는 입력을 받지 않는다 */
      if (S.readyT > 0) return;
      /* 단계가 막 바뀐 순간의 Enter·Space는 앞 화면에서 눌린 것일 수 있어 한 박자 쉰다 */
      if ((k === 'Enter' || k === ' ') && S.stepAt && now() - S.stepAt < 260) return;
      var st = S.step;

      if (st.type === 'gate') {
        if (k === '1') { e.preventDefault(); commitGate(0); return; }
        if (k === '2') { e.preventDefault(); commitGate(1); return; }
        /* ← → 는 강조만 옮기고, Enter/Space가 강조된 게이트로 달린다.
           강조 전(focus -1)에는 왼쪽(1번)으로 달리되, 왼쪽이 이미 오답으로 막혔으면 오른쪽으로. */
        if (k === 'ArrowLeft') { e.preventDefault(); focusGate(0); return; }
        if (k === 'ArrowRight') { e.preventDefault(); focusGate(1); return; }
        if (k === 'Enter' || k === ' ') {
          e.preventDefault();
          var gFocus = S.gate ? S.gate.focus : -1;
          if (gFocus !== 0 && gFocus !== 1) gFocus = (S.gate && S.gate.badSide === 0) ? 1 : 0;
          commitGate(gFocus);
          return;
        }
      } else if (st.type === 'lever') {
        if (k === ' ' || k === 'ArrowDown' || k === 'ArrowUp' || k === 'Enter') { e.preventDefault(); flipLever(); syncChips(); return; }
      } else {
        if (k === 'ArrowLeft') { e.preventDefault(); moveMarker(-1); return; }
        if (k === 'ArrowRight') { e.preventDefault(); moveMarker(1); return; }
        if (lk === 'n') { e.preventDefault(); dropNail(false); return; }
        if (lk === 'b' || k === 'Enter') { e.preventDefault(); dropNail(true); return; }
        if (lk === 'o') { e.preventDefault(); dropNail(false); return; }
      }
    });
    el.btn_help_close && el.btn_help_close.addEventListener('click', closeHelp);
    el.btn_how && el.btn_how.addEventListener('click', openHelp);
    el.help && el.help.addEventListener('click', function (e) { if (e.target === el.help) closeHelp(); });
    el.btn_sound && el.btn_sound.addEventListener('click', toggleSound);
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
    /* 한 프레임의 오류가 화면을 멈추지 않게 감싼다 */
    try {
      if (screen === 'play' && S) {
        if (holding && !S.paused) {
          holdT += dt;
          if (S.land) S.land.hold = clamp(holdT / 0.34, 0, 1);
        }
        if (S.phase === 'run' && !S.paused) update(dt);
        render();
        syncTimer();
        syncHudLight();
      } else if (screen === 'title' && tctx && el.cv_title) {
        if (!el.cv_title._w) sizeTitle();
        var w = el.cv_title._w || 320, h = el.cv_title._h || 320;
        A.drawTitle(tctx, w, h, ts / 1000, el.cv_title._dpr || 1);
      }
    } catch (err) {
      window.__frameErr = (err && err.stack) || String(err);
    }
  }

  var hudTick = 0;
  function syncHudLight() {
    hudTick++;
    if (hudTick % 10 !== 0 || !S) return;
    syncHud();
  }

  /* ------------------------------------------------------------------ 부트 */
  function boot() {
    loadSave();
    level = levelFromSave(save);
    el.diff_btns = [].slice.call(document.querySelectorAll('#diff-pick .dp-chip'));
    el.diff_btns.forEach(function (b) {
      b.addEventListener('click', function () { SFX.unlock(); setLevel(+b.getAttribute('data-level')); });
    });
    if (el.diff_pick) {
      el.diff_pick.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        for (var j = 0; j < el.diff_btns.length; j++) {
          if (el.diff_btns[j].classList.contains('on')) {
            var n = el.diff_btns[(j + (e.key === 'ArrowRight' ? 1 : el.diff_btns.length - 1)) % el.diff_btns.length];
            n.focus(); SFX.unlock(); setLevel(+n.getAttribute('data-level'));
            return;
          }
        }
      });
    }
    refreshDiffUI();
    paintTitle();
    bindInput();
    A.load(function () {});

    el.btn_start.addEventListener('click', function () {
      SFX.unlock();
      openIntro(0);   /* 출발 — 언제나 첫 스테이지부터 */
    });
    el.btn_continue.addEventListener('click', function () {
      SFX.unlock();
      openIntro(startIdx());   /* 이어하기 — 진행 중인 다음 스테이지부터 */
    });
    el.btn_timeattack.addEventListener('click', function () { SFX.unlock(); newRun('timeattack', 0); });
    el.btn_endless.addEventListener('click', function () { SFX.unlock(); newRun('endless', 0); });
    el.btn_challenge.addEventListener('click', function () { SFX.unlock(); newRun('challenge', 0); });
    el.btn_records.addEventListener('click', function () { SFX.unlock(); openRecords(); });
    el.btn_records_back.addEventListener('click', function () { show('title'); });
    el.btn_records_campaign.addEventListener('click', function () { SFX.unlock(); openIntro(startIdx()); });
    el.btn_records_ta.addEventListener('click', function () { SFX.unlock(); newRun('timeattack', 0); });
    el.btn_records_clear.addEventListener('click', function () {
      if (!window.confirm('이 기기의 기록(최고 점수·오개념)을 지울까요?')) return;
      window.ArcadeSave.reset(KEY);
      loadSave(); level = levelFromSave(save); refreshDiffUI(); paintTitle(); openRecords();
      toast('이 기기의 기록을 지웠어요');
    });
    el.btn_reset.addEventListener('click', function () {
      if (!window.confirm('이 기기의 기록(최고 점수·오개념)을 지울까요?')) return;
      window.ArcadeSave.reset(KEY);
      loadSave(); level = levelFromSave(save); refreshDiffUI(); paintTitle();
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
      var on = document.querySelector('.screen.on');
      if (on && on.dataset.screen !== 'clear') return;
      if (el.btn_clear_next.dataset.last === '1') {
        run.elapsedMs = run.elapsedMs || elapsed();   /* 클리어 순간에 잰 값(R9) — 없을 때만 지금 잰다 */
        writeFinalBest(); renderReport(); show('report');
      } else {
        mode = 'campaign';
        /* R8: 스테이지가 바뀌는 순간부터 다음 구간의 시간을 재고, 앞 구간 누적은 priorMs로
           이어받는다 — 클리어 화면을 읽는 동안의 시간이 '걸린 시간'에 섞이지 않게 */
        run.priorMs = capInt(save.elapsedLv[lvKey()], ELAPSED_CAP);
        run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0;
        startStage(S.stageIdx + 1);
      }
    });
    el.btn_clear_report.addEventListener('click', function () {
      run.elapsedMs = run.elapsedMs || elapsed();   /* 클리어 순간에 잰 값(R9) */
      writeFinalBest(); renderReport(); show('report');
    });
    el.btn_clear_home.addEventListener('click', function () { window.location.href = '../'; });
    el.btn_report_again.addEventListener('click', function () {
      SFX.unlock();
      newRun(run && run.mode ? run.mode : 'campaign', 0);
    });
    el.btn_report_stage.addEventListener('click', function () { paintTitle(); show('title'); });
    el.btn_report_home.addEventListener('click', function () { window.location.href = '../'; });
    if (el.btn_sound) el.btn_sound.textContent = SFX.enabled() ? '🔊' : '🔇';

    window.addEventListener('resize', function () {
      if (screen === 'play') relayoutSoon();
      else {
        sizeTitle();
        requestAnimationFrame(sizeTitle);
      }
    });
    window.addEventListener('orientationchange', function () {
      setTimeout(function () { if (screen === 'play') relayoutSoon(); }, 220);
    });
    document.addEventListener('visibilitychange', function () {
      lastTs = 0;
      if (document.hidden && screen === 'play' && S && S.phase === 'run' && !S.paused) openPause();
    });
    /* 창을 닫거나 다른 곳으로 떠날 때도 아직 저장하지 않은 오개념은 남긴다 */
    window.addEventListener('pagehide', function () {
      if (run) flushMisses();
    });

    requestAnimationFrame(frame);
  }

  /* 화면 회전·창 크기 변경 직후에는 미디어쿼리·flex 높이가 몇 프레임에 걸쳐
     정해져 캔버스가 몇 px 작게 잡힐 수 있다 — 다음 프레임과 잠시 뒤에 한 번 더 맞춰
     캔버스가 남은 공간을 정확히 채우게 한다. */
  function relayoutSoon() {
    if (screen !== 'play') return;
    layout();
    requestAnimationFrame(function () { if (screen === 'play') layout(); });
    [120, 360].forEach(function (ms) {
      setTimeout(function () { if (screen === 'play') layout(); }, ms);
    });
  }

  /* 테스트·검수용 최소 상태 훅 (게임 진행에 영향 없음) */
  window.__arcade3 = {
    snap: function () {
      if (!S) return { screen: screen, save: save };
      return {
        screen: screen, mode: mode, level: level, stage: S.stageIdx, round: S.roundIdx, stepIdx: S.stepIdx,
        kind: S.step ? S.step.type : '', q: S.round ? S.round.q : '',
        solved: S.solved, total: S.totalRounds, energy: S.energy, maxEnergy: S.maxEnergy,
        score: S.score, combo: S.combo, maxCombo: S.maxCombo, runMaxCombo: run ? (run.maxCombo || 0) : 0, timeLeft: +S.timeLeft.toFixed(2), clock: S.clock, readyT: +(S.readyT || 0).toFixed(2), ready: !(S.readyT > 0),
        phase: S.sub ? S.sub.phase : '', paused: S.paused, wrongs: S.sub ? S.sub.wrongs : 0,
        roundWrong: !!S.roundWrong, roundCounted: !!S.roundCounted,
        gatePhase: S.gate ? S.gate.phase : '', gateSide: S.gate ? S.gate.side : -1, focus: S.gate ? S.gate.focus : -1, sign: S.lever ? S.lever.sign : null,
        travel: S.travel || 0, hinted: S.land ? !!S.land.hinted : false,
        pos: S.land ? S.land.pos : null, landState: S.land ? S.land.state : null,
        stats: { attempts: S.stageStats.attempts, correct: S.stageStats.correct, firstTry: S.stageStats.firstTry, total: S.stageStats.total },
        runStats: run ? { total: run.total, correct: run.correct, firstTry: run.firstTry, attempts: run.attempts } : null,
        boss: S.boss ? { hp: S.boss.hp, line: S.boss.line } : null,
        hit: (S.hit || []).map(function (h) { return { id: h.id, i: h.i, x: Math.round(h.x), y: Math.round(h.y), w: Math.round(h.w), h: Math.round(h.h) }; }),
        view: { w: view.w, h: view.h }, board: B,
        step: S.step || null
      };
    },
    tap: function (x, y) {
      pointerDown({ clientX: x, clientY: y, pointerType: 'mouse', pointerId: 1 });
      pointerUp({ clientX: x, clientY: y, pointerType: 'mouse', pointerId: 1 });
    },
    tapEl: function (sel) {
      var b = document.querySelector(sel);
      if (b) b.click();
    },
    flip: function () { flipLever(); syncChips(); },
    move: function (d) { moveMarker(d); },
    drop: function (inc) { dropNail(inc); },
    /* 정답을 자동으로 수행 (검수용) */
    answer: function () {
      if (!S || !S.step || S.sub.phase !== 'run') return 'no-step';
      var st = S.step;
      if (st.type === 'gate') {
        var idx = st.opts[0] && st.opts[0].ok ? 0 : 1;
        commitGate(idx);
        return 'gate-' + idx;
      }
      if (st.type === 'lever') {
        if (S.lever.sign !== st.sign1) flipLever();
        syncChips();
        return 'lever-' + S.lever.sign;
      }
      if (S.land.pos !== st.boundary) setMarker(st.boundary);
      dropNail(st.include);
      return 'land-' + st.boundary + (st.include ? '●' : '○');
    },
    finishDash: function () { if (S && S.gate) { S.gate.t = 0.45; } },
    elapsed: function () { return elapsed(); },
    level: function () { return level; },
    levelInfo: function () { return levelInfo(); },
    setLevel: function (n) { setLevel(n, true); },
    stageList: function () { return stages().map(function (st) { return { id: st.id, rounds: st.rounds.length, boss: !!st.boss, clocks: st.clocks || null, q: st.rounds.map(function (r) { return r.q; }) }; }); }
  };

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
