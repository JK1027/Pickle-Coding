/* ==========================================================================
   arcade/g2/unit7-sim/js/engine.js — 「닮음 스케일 슬라이스 · 피타고라스 직각 브리지」
   중2 수학 Ⅶ단원 · 도형의 닮음과 피타고라스 정리
   · scale   : 슬라이더로 도형을 m배 — 넓이 게이지 m², 부피 탱크 m³
   · judge   : 닮음 조건(SSS·SAS·AA) 판정
   · gauge   : 넓이비·부피비 게이지 맞추기
   · bridge  : 세 변 카드로 직각 브리지 조립 (a²+b²=c²)
   · fill    : 평행선 비의 빈칸 채우기
   · value   : 둘레·중점연결선 값 고르기
   · 한 문제 맞힐 때마다 계곡 다리 조각이 하나씩 놓인다
   · 모드: 수업(캠페인 5스테이지 18문항, 1단계 쉬움 16문항) · 60초 타임어택 · 무한 · 챌린지 · 기록실
   · 난이도: 타이틀에서 1단계(쉬움, 기본) / 2단계(도전, 기존) 잠금 없이 선택(중2 1~4단원과 같은 .dp-chip)
   ========================================================================== */
(function () {
  'use strict';

  var D = window.SIM, A = window.Art7, SFX = window.SFX7;
  var KEY = 'arcade.g2.7.sim-bridge.save';
  var SAVE_VERSION = 2;
  var seqCounter = 0;   /* 스텝이 바뀌면 이전 타이머가 새 스텝을 넘기지 못하게 */
  var navAt = 0;        /* 화면 전환 시각 — 전환 직후 Enter 연타로 답이 제출되지 않게 */
  /* 60초 타임어택 시작 유예 — 시작하자마자 60초가 깎이면 2초 배너와 첫 문제를 읽는
     동안 손해를 본다. 형제 단원과 같은 1.55초(모션 줄이기 0.95초) 동안 60초로
     고정해 두고, 그 뒤부터 시계가 줄어든다. */
  var TA_GRACE = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 0.95 : 1.55;
  /* 스테이지 시작 배너(1.9초 애니메이션)가 화면을 덮는 동안에는 첫 문제 판정을 받지
     않는다 — 예전에는 첫 스텝의 준비 시간이 0.7/0.45초뿐이라 배너가 가린 채로 칩·캔버스
     탭·키 입력이 그대로 제출돼, 문제를 읽기도 전에 오답·판재 −1이 됐다. */
  var BANNER_GRACE = 1.9;

  function $(id) { return document.getElementById(id); }
  var el = {};
  ['cv-title', 'btn-start', 'btn-continue', 'btn-timeattack', 'btn-endless', 'btn-challenge', 'btn-records',
    'title-best', 'btn-reset', 'btn-sound', 'btn-how', 'btn-intro-back', 'intro-step', 'intro-dots',
    'intro-badge', 'intro-name', 'intro-concept', 'intro-text', 'intro-tip', 'intro-rounds', 'btn-intro-go',
    'cv', 'wrap', 'cabinet', 'prompt', 'timerbar', 'timerfill', 'hud-badge', 'hud-name', 'hud-dots', 'hud-time',
    'res-kills', 'res-combo', 'pill-combo', 'hud-energy', 'hud-score', 'feed',
    'side-guide-stage', 'side-guide', 'side-progress', 'side-run', 'side-concept', 'side-codes',
    'clear-badge', 'clear-title', 'clear-conc', 'clear-rows', 'btn-clear-next', 'btn-clear-report',
    'btn-clear-home', 'combo-pop', 'toast', 'help', 'btn-help-close', 'btn-home', 'btn-pause',
    'chips', 'padhint', 'stage-banner', 'pause', 'pause-stage', 'pause-score', 'pause-rows',
    'btn-resume', 'btn-pause-restart', 'btn-pause-sound', 'btn-pause-exit',
    'report-mount', 'report-cert', 'report-best', 'record-ribbon', 'btn-report-again', 'btn-report-stage',
    'btn-report-home', 'records-mount', 'btn-records-back', 'btn-records-campaign', 'btn-records-ta',
    'btn-records-clear', 'diff-pick', 'diff-note', 'hud-lv', 'help-level', 'fact-count', 'fact-min'].forEach(function (k) { el[k.replace(/-/g, '_')] = $(k); });

  var ctx = el.cv.getContext('2d');
  var tctx = el.cv_title ? el.cv_title.getContext('2d') : null;

  var screen = 'title';
  var mode = 'campaign';
  var level = 1;   /* 지금 고른 난이도 — 1단계(쉬움, 기본) / 2단계(도전, 기존) */
  var S = null, run = null;
  var save = null;
  var view = { w: 360, h: 620, dpr: 1, tall: true };
  var B = { x: 0, y: 0, w: 360, h: 620 };
  var lastTs = 0;

  /* ------------------------------------------------------------------ save
     1단계(쉬움)와 2단계(도전)는 진행·최고 기록을 따로 쌓는다 — 1단계에서
     깬 스테이지가 2단계 이어하기로 넘어오지 않게. 오개념·타임어택 등 공통 기록은 하나.
     예전 세이브(v1: stage·cleared·best·stageBest)는 골라 둔 단계의 기록으로 옮긴다. */
  function defaultSave() {
    return {
      version: SAVE_VERSION, level: 1, levelPicked: false,
      stage: 0, cleared: false, best: {},
      stageLv: { 1: 0, 2: 0 }, clearedLv: { 1: false, 2: false },
      bestLv: { 1: {}, 2: {} }, stageBestLv: { 1: {}, 2: {} },
      plays: 0, ta: {}, endless: {}, challenge: {}, misses: {},
      /* R8: 단계별 누적 걸린 시간(ms) — 이어하기로 돌아와도 앞서 깬 스테이지의 시간까지 합친다 */
      elapsedLv: { 1: 0, 2: 0 }, updatedAt: ''
    };
  }
  /* R8: 저장값은 자기 키(hasOwnProperty)만 읽는다 — 프로토타입 이름(__proto__·constructor·
     hasOwnProperty…)이 섞여도 진행·기록으로 새지 않게 */
  function own(o, k) { return !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k); }
  function lvKey() { return level === 2 ? '2' : '1'; }
  function progStage() { return Math.max(0, Math.min(D.STAGES.length, parseInt(save.stageLv[lvKey()], 10) || 0)); }
  function progCleared() { return !!save.clearedLv[lvKey()]; }
  function curBest() { return save.bestLv[lvKey()] || {}; }
  function otherBest() { return save.bestLv[lvKey() === '1' ? '2' : '1'] || {}; }
  function curStageBest() { return save.stageBestLv[lvKey()] || {}; }
  /* 이어서 시작할 스테이지 — 다 돌았으면 첫 스테이지 */
  function startIdx() { var p = progStage(); return p >= stageList().length ? 0 : p; }
  function isPlain(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  /* 손상 저장값 방어 — 점수·정답률·문항 수 칸에 숫자가 아닌 값(문자열·객체·NaN·음수)이
     들어 있으면 화면에 '[object Object]점'·'NaN점'이 찍히고, HTML 문자열은 기록실
     innerHTML에 그대로 들어가 태그로 해석됐다. 숫자로 읽히는 값만 남기고 나머지는 버린다. */
  function numVal(v) {
    if (typeof v === 'number') return isFinite(v) ? v : null;
    if (typeof v === 'string' && v.trim() !== '') { var n = Number(v); return isFinite(n) ? n : null; }
    return null;
  }
  function intVal(v, max) {
    var n = numVal(v);
    if (n === null || n < 0) return null;
    n = Math.round(n);
    return Math.min(max || COUNT_CAP, n);
  }
  /* R8: 손상 저장값 상한 — 1e15·"9e99" 같은 점수·문항 수·판 수·시간이 그대로
     '1000000000000000점'처럼 화면에 찍히지 않게 정상 플레이가 닿지 않는 선에서 자른다 */
  var SCORE_CAP = 9999999, COUNT_CAP = 99999, SOLVED_CAP = 9999, PLAYS_CAP = 99999, ELAPSED_CAP = 21600000;
  /* 등급은 S·A·B·C 한 글자만 인정한다 — 손상된 '<img …>'·'SSS'·'Z' 같은 문자열이
     기록실·타이틀·허브 요약으로 새어 나가지 않게 */
  function gradeVal(v) { return (typeof v === 'string' && /^[SABC]$/.test(v)) ? v : ''; }
  function cleanBest(b) {
    if (!isPlain(b)) return {};
    var sc = intVal(own(b, 'score') ? b.score : null, SCORE_CAP);
    if (sc === null || sc <= 0) return {};
    var acc = numVal(own(b, 'accuracy') ? b.accuracy : null);
    return { score: sc, grade: gradeVal(own(b, 'grade') ? b.grade : null), accuracy: acc === null ? 0 : clamp(acc, 0, 1) };
  }
  function cleanStageBest(o) {
    if (!isPlain(o)) return {};
    var out = {};
    Object.keys(o).forEach(function (i) {
      if (!/^\d+$/.test(i) || !isPlain(o[i])) return;
      var n = parseInt(i, 10);
      if (!(n >= 0) || n >= D.STAGES.length) return;   /* 0..스테이지 수 밖의 키(9·constructor)는 버린다 */
      var sc = intVal(own(o[i], 'score') ? o[i].score : null, SCORE_CAP);
      if (sc === null || sc <= 0) return;
      out[String(n)] = { score: sc, grade: gradeVal(own(o[i], 'grade') ? o[i].grade : null) };
    });
    return out;
  }
  function cleanMode(o, fields) {
    if (!isPlain(o)) return {};
    var out = {};
    fields.forEach(function (f) {
      if (!own(o, f)) return;
      if (f === 'accuracy') {
        /* 정답률(0~1 소수)을 intVal로 반올림하면 0.87이 1(=100%)로 뭉개졌다 — 소수 그대로 클램프 */
        var a = numVal(o[f]);
        if (a !== null) out.accuracy = clamp(a, 0, 1);
        return;
      }
      var cap = f === 'score' ? SCORE_CAP : (f === 'solved' ? SOLVED_CAP : COUNT_CAP);
      var n = intVal(o[f], cap);
      if (n !== null) out[f] = n;
    });
    if (out.score > 0 && own(o, 'grade') && gradeVal(o.grade)) out.grade = gradeVal(o.grade);   /* 점수 없는 등급·SABC 아닌 등급은 버린다 */
    return out;
  }
  function cleanMisses(o) {
    if (!isPlain(o)) return {};
    var out = {};
    Object.keys(o).forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(D.CODES, k)) return;   /* 모르는 코드·__proto__ 같은 열쇠는 버린다 */
      var n = intVal(o[k], 9999);
      if (n !== null && n > 0) out[k] = n;
    });
    return out;
  }
  /* R8: 단계별 누적 걸린 시간 — 0..6시간 정수 ms만 남긴다 */
  function cleanElapsed(v) {
    var out = { 1: 0, 2: 0 };
    if (!isPlain(v)) return out;
    ['1', '2'].forEach(function (k) {
      var n = numVal(own(v, k) ? v[k] : null);
      out[k] = (n === null || n < 0) ? 0 : Math.min(ELAPSED_CAP, Math.round(n));
    });
    return out;
  }
  /* 저장값 비교용 정규 문자열 — 키 순서가 달라도 같은 내용이면 같게 본다(정상 저장은 재기록 없음) */
  function canon(v) {
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}';
  }
  function stageCap(v) { var n = intVal(v, D.STAGES.length); return n === null ? 0 : n; }
  function loadSave() {
    var raw = window.ArcadeSave.read(KEY, null);
    save = defaultSave();
    /* 이 단원은 기본값에 null 체크포인트가 없어 공용 merge를 쓰지 않고 원본 JSON을
       직접 읽는다. 그래도 저장값이 배열·문자열 등 모양이 어긋나거나(예: updatedAt이
       숫자면 기록실 `.slice`에서 죽었다) 객체여야 할 칸이 깨졌으면 기본값으로 되돌린다. */
    if (isPlain(raw)) {
      save.version = SAVE_VERSION;
      save.level = own(raw, 'level') && raw.level === 2 ? 2 : 1;
      save.levelPicked = own(raw, 'levelPicked') && raw.levelPicked === true;   /* 문자열 'yes'·숫자 1 같은 값은 선택으로 치지 않는다 */
      var pv = intVal(own(raw, 'plays') ? raw.plays : null, PLAYS_CAP);
      save.plays = pv === null ? 0 : pv;
      save.ta = cleanMode(own(raw, 'ta') ? raw.ta : null, ['score', 'solved', 'accuracy']);
      save.endless = cleanMode(own(raw, 'endless') ? raw.endless : null, ['score', 'solved']);
      save.challenge = cleanMode(own(raw, 'challenge') ? raw.challenge : null, ['score', 'solved']);
      save.misses = cleanMisses(own(raw, 'misses') ? raw.misses : null);
      save.elapsedLv = cleanElapsed(own(raw, 'elapsedLv') ? raw.elapsedLv : null);
      /* 기록실이 slice(5,16)로 '월-일 시:분'을 보여 준다 — nowIso()와 같은 전체 ISO 형식만 남긴다.
         '2026-12-27<script>…'처럼 날짜 뒤에 다른 글자가 붙은 값은 버린다 */
      save.updatedAt = (typeof raw.updatedAt === 'string' && raw.updatedAt.length <= 40 &&
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/.test(raw.updatedAt)) ? raw.updatedAt : '';
      if (isPlain(raw.stageLv)) {
        ['1', '2'].forEach(function (k) {
          save.stageLv[k] = own(raw.stageLv, k) ? stageCap(raw.stageLv[k]) : 0;
          save.clearedLv[k] = !!(isPlain(raw.clearedLv) && own(raw.clearedLv, k) && raw.clearedLv[k] === true);   /* 참 같은 값(1·'true')은 인정하지 않는다 */
          save.bestLv[k] = cleanBest(isPlain(raw.bestLv) && own(raw.bestLv, k) ? raw.bestLv[k] : null);
          save.stageBestLv[k] = cleanStageBest(isPlain(raw.stageBestLv) && own(raw.stageBestLv, k) ? raw.stageBestLv[k] : null);
        });
      } else {
        var k0 = (save.levelPicked && raw.level === 2) ? '2' : '1';
        save.stageLv[k0] = stageCap(own(raw, 'stage') ? raw.stage : null);
        save.clearedLv[k0] = own(raw, 'cleared') && raw.cleared === true;
        save.bestLv[k0] = cleanBest(own(raw, 'best') ? raw.best : null);
        save.stageBestLv[k0] = cleanStageBest(own(raw, 'stageBest') ? raw.stageBest : null);
      }
      /* 완주 표시와 진행도를 서로 맞춘다 — '진행 2/5 (완주)'처럼 어긋나 보이지 않게,
         또 단계 수만큼 진행(5/5)했는데 완주 표시가 없으면 '이어하기'가 타이틀에 떠서
         눌렀을 때 1/5 첫 스테이지로 가는 어긋남이 있었다 → 5/5는 완주로 본다 */
      ['1', '2'].forEach(function (k) {
        if (save.clearedLv[k] && save.stageLv[k] < D.STAGES.length) save.stageLv[k] = D.STAGES.length;
        if (save.stageLv[k] >= D.STAGES.length) save.clearedLv[k] = true;
      });
    }
    /* 기본은 1단계(쉬움) — 타이틀에서 2단계를 직접 고른 기록(levelPicked)이 있을 때만 2단계로 기억한다. */
    level = (save.levelPicked && save.level === 2) ? 2 : 1;
    syncCompat();
    /* R8: 정제한 결과가 저장된 원본과 다르면(범위 밖 진행도·상한 넘은 점수·프로토타입 열쇠·
       배열/문자열 같은 깨진 저장) 바로 다시 써 둔다 — 화면만 정리되고 저장·허브 요약에는
       손상값이 남던 것. 정상 저장은 내용이 같아 재기록하지 않는다(updatedAt 유지). */
    /* R9: 빈 문자열("") 저장값도 손상이다 — getItem 결과가 null(첫 방문)일 때만 건너뛴다 */
    var rawStr = null;
    try { rawStr = window.localStorage.getItem(KEY); } catch (e0) { rawStr = null; }
    if (rawStr !== null && (!isPlain(raw) || canon(save) !== canon(raw))) writeSave();
  }
  /* 하위 호환 요약값 — 중2 허브(hub.js)와 옛 기록이 읽는 최상위 stage·cleared·best를
     난이도별 값(stageLv·clearedLv·bestLv)에서 항상 다시 계산해 채운다.
     진행도는 두 단계 중 최대, 클리어는 둘 중 하나라도 true, best는 score가 더 높은 객체.
     1단계로 바꿔도 2단계의 높은 진행이 요약값에서 사라지지 않는다. */
  function syncCompat() {
    if (!save) return;
    var s1 = Math.max(0, Math.min(D.STAGES.length, parseInt(save.stageLv && save.stageLv['1'], 10) || 0));
    var s2 = Math.max(0, Math.min(D.STAGES.length, parseInt(save.stageLv && save.stageLv['2'], 10) || 0));
    save.stage = Math.max(s1, s2);
    save.cleared = !!(save.clearedLv && (save.clearedLv['1'] || save.clearedLv['2']));
    var b1 = (save.bestLv && isPlain(save.bestLv['1'])) ? save.bestLv['1'] : {};
    var b2 = (save.bestLv && isPlain(save.bestLv['2'])) ? save.bestLv['2'] : {};
    var n1 = (typeof b1.score === 'number' && isFinite(b1.score)) ? b1.score : 0;
    var n2 = (typeof b2.score === 'number' && isFinite(b2.score)) ? b2.score : 0;
    var top = n2 > n1 ? b2 : b1;
    save.best = (n1 || n2)
      ? {
        score: Math.min(SCORE_CAP, Math.max(n1, n2)),
        grade: gradeVal(top.grade),
        accuracy: Math.min(1, (typeof top.accuracy === 'number' && isFinite(top.accuracy)) ? top.accuracy : 0)
      }
      : {};
  }
  function writeSave() {
    save.version = SAVE_VERSION;
    syncCompat();                       /* 최상위 stage·cleared·best는 항상 두 단계 통합 요약값으로 */
    save.updatedAt = window.ArcadeSave.nowIso();
    window.ArcadeSave.write(KEY, save);
  }

  /* --------------------------------------------------- 난이도 1단계 / 2단계
     1단계(쉬움)는 data.js의 사본(STAGES_EASY, 16문항)과 개념 확인 생성 풀을 쓰고,
     제한 시간 1.5배, 판재 한 칸 더, 보스 3문항이다.
     2단계(도전)는 원본 STAGES(18문항)·생성 풀·제한 시간·보스 4문항 그대로(기존 난이도). */
  function levelInfo() { return D.levelInfo(level); }
  function stageList() { return D.stagesFor ? D.stagesFor(level) : D.STAGES; }
  function levelTotal() {
    var list = stageList(), n = 0;
    for (var i = 0; i < list.length; i++) n += list[i].rounds.length;
    return n;
  }

  /* ------------------------------------------------------------------ util */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function stripTags(s) { return String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); }
  function now() { return Date.now(); }
  /* R9: 걸린 시간은 '실제로 판을 플레이한 시간'만 센다 — update()가 도는 동안(일시정지·
     클리어 화면·인트로 체류가 아닐 때) run.activeMs에 적립한 몫과, 이어하기로 돌아온 판이
     물려받은 앞 구간 누적(priorMs)을 더한다. 전에는 벽시계(startAt)로 재서 클리어 화면을
     읽는 3초가 리포트 '걸린 시간'에 섞였다(클리어 9.2초 → 리포트 12초) */
  function elapsed() {
    if (!run) return 0;
    return Math.min(ELAPSED_CAP, Math.round((run.priorMs || 0) + (run.activeMs || 0) * 1000));
  }
  function savedElapsed() { return Math.min(ELAPSED_CAP, Math.max(0, parseInt(save && save.elapsedLv && save.elapsedLv[lvKey()], 10) || 0)); }
  function cardsOf(st) { return st ? (st.cards || st.opts || []) : []; }
  function okIdxOf(st) {
    var list = cardsOf(st);
    for (var i = 0; i < list.length; i++) if (list[i].ok) return i;
    return 0;
  }

  /* --------------------------------------------------------------- 화면 전환 */
  function show(name) {
    screen = name;
    navAt = now();
    var list = document.querySelectorAll('.screen');
    for (var i = 0; i < list.length; i++) {
      list[i].classList.toggle('on', list[i].getAttribute('data-screen') === name);
    }
    document.body.classList.toggle('playing', name === 'play');
    if (name === 'play') layout();
    else {
      document.body.classList.remove('fever');
      /* R9: 타이틀 미리보기 캔버스는 화면이 보일 때만 실제 상자를 잴 수 있다 — 플레이·기록실·리포트에서
         창을 회전·확대한 뒤 타이틀로 돌아오면 숨은 상태에서 잡힌 옛 크기로 그려져 그림이 찌그러졌다 */
      if (name === 'title') sizeTitle();
    }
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
  /* 지연 콜백 — 스텝이 바뀌었거나 판정 중이면 버리고, 일시정지 중이면 멈춰 기다린다 */
  function later(fn, ms) {
    var seq = S ? S.seq : -1;
    var S_REF = S;
    function fire() {
      if (!S || S !== S_REF || S.seq !== seq) return;
      if (S.phase !== 'run' || screen !== 'play') return;   /* 라운드가 끝난 뒤(타임어택 종료·챌린지 실패) 지연 콜백 차단 */
      if (S.sub && S.sub.phase !== 'run') return;
      if (S.paused) { setTimeout(fire, 140); return; }
      fn();
    }
    setTimeout(fire, ms);
  }
  /* 선택지 순서 섞기 — 정답이 늘 1번에 오지 않게 스텝마다 한 번 섞는다 */
  function shuffleCards(st) {
    if (!st) return;
    if (st._shuf) return;
    var list = st.cards || st.opts;
    if (!list || list.length < 2) { st._shuf = true; return; }
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = list[i]; list[i] = list[j]; list[j] = tmp;
    }
    st._shuf = true;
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

  function layout() {
    var shell = document.querySelector('.play-shell');
    var hudEl = document.querySelector('.hud');
    var headEl = document.querySelector('.play-head');
    var ctlEl = document.querySelector('.controls');
    var vw = window.innerWidth, vh = window.innerHeight;
    /* 모바일 풀블리드: 600px 이하 세로 화면에서는 캔버스가 좌우 여백·흰 액자
       없이 화면 폭을 그대로 꽉 채우고, 높이는 cabinet의 남은 세로 공간을 모두
       쓴다. 종전 0.575 고정 비율은 360×640에서 폭 268px(74.4%)·좌우 46px 여백으로
       줄었다. HUD·프롬프트·하단 칩만 좌우 6px씩 안쪽으로 들인다(park.css 풀블리드
       규칙). 768 태블릿·PC 와이드(1280×720·1920×945) 레이아웃은 그대로 두고,
       가로로 눕힌 휴대폰은 세로 띠 대신 와이드 틀로 그린다. */
    var fullBleed = vw <= 600 && vh >= vw;
    var cabW = el.cabinet ? el.cabinet.clientWidth : 0;
    var cabH = el.cabinet ? el.cabinet.clientHeight : 0;
    var cw = Math.max(300, cabW || 360);
    var shellH = shell ? shell.clientHeight : 0;
    if (shellH < 200) shellH = window.innerHeight - 20;
    var used = (hudEl ? hudEl.offsetHeight : 44) + (headEl ? headEl.offsetHeight : 46) +
      (ctlEl ? ctlEl.offsetHeight : 18) + 26;
    /* 하한 220px은 가로로 눕힌 휴대폰(640×360·568×320)에서 실제 cabinet(198·158px)보다
       커져 캔버스가 아래 조작 칩을 8~28px 가리던 것 → 140px로 둔다 */
    /* R7: 가로 화면의 cabinet은 flex:1로 남은 높이를 그대로 갖는데, 종전 shellH-used
       (+26 여유) 계산은 캔버스를 실제 남은 공간보다 18px 작게 잡았다 — 568×320
       197→211, 640×360 237→251, 740×420 297→311. 가로 화면은 cabinet client 높이에서
       4px(패딩 2px+여유 2px)만 남기고 캔버스를 채운다. 세로·풀블리드는 그대로. */
    var avail = (vw > vh && cabH > 60) ? cabH - 4 : (shellH - used);
    var ch = Math.max(140, avail);
    var asp, w, h;
    if (fullBleed) {
      /* CSS(@media ≤600px 세로)에서 cabinet 패딩·화면 좌우 패딩이 0이고
         cabinet이 flex:1 1 0이므로, cabinet의 client 크기가 곧 화면에 꽉 찬
         캔버스 크기다 */
      w = Math.max(200, Math.floor(Math.min(cabW || vw, vw)));
      h = Math.max(180, Math.floor(cabH || ch));
      if (h > ch + 40) h = Math.floor(ch + 40);
      asp = w / Math.max(1, h);
    } else {
      if (vw >= 1024) asp = clamp(cw / ch, 1.26, 1.72);
      /* 낮은 가로(740×420·844×390·667×375 등) — CSS에서 크롬을 압축해 남은 높이로
         캔버스를 키우고, 가로가 남으면 1.4~1.9 사이의 와이드 판으로 채운다(전에는
         1.40 고정 + 높이 197~242px이라 667×375에서 캔버스가 276×197밖에 안 됐다) */
      else if (vw > vh && vh <= 520) asp = (cw / ch > 1.15) ? clamp(cw / ch, 1.40, 1.90) : 0.86;   /* 568×320도 가로를 채워 401×211 */
      else if (vw >= 768) asp = (cw / ch > 1.15) ? 1.40 : 0.86;
      else if (vw > vh && vh < 500) asp = (cw / ch > 1.15) ? 1.40 : 0.86;
      else asp = 0.575;
      w = Math.min(cw, vw - 8); h = w / asp;
      if (h > ch) { h = ch; w = h * asp; }
      /* 하한을 고정 300px로 두면 높이가 짧은 가로 휴대폰(360~390 높이)에서
         캔버스가 cabinet 밖으로 넘쳐 조작 칩을 가린다 — ch 안쪽으로 둔다 */
      w = Math.max(200, Math.round(w));
      h = Math.min(Math.max(180, Math.round(h)), Math.max(140, Math.round(ch)));
    }
    el.wrap.style.width = w + 'px';
    el.wrap.style.height = h + 'px';
    el.wrap.style.maxWidth = fullBleed ? '' : '100%';

    var dpr = Math.min(2, window.devicePixelRatio || 1);
    /* 캔버스 크기가 그대로면 bitmap을 다시 잡지 않는다 — relayoutSoon이 문항 전환마다
       여러 번 불려 같은 크기로 canvas.width를 되돌리면 그때마다 4MB 안팎을 재할당했다 */
    var pxW = Math.round(w * dpr), pxH = Math.round(h * dpr);
    if (el.cv.width !== pxW || el.cv.height !== pxH) {
      el.cv.width = pxW;
      el.cv.height = pxH;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    view.w = w; view.h = h; view.dpr = dpr; view.tall = h > w * 1.08; view.full = fullBleed;
    B = A.boardRect(w, h);
    if (tctx) sizeTitle();
  }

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

  /* ------------------------------------------------------------------ 시작 */
  function newRun(m, stageIdx) {
    mode = m;
    /* R8: 이어하기(진행 중인 다음 스테이지부터)는 앞서 깬 스테이지들의 누적 시간을 물려받는다.
       1스테이지부터 새로 시작하는 판('출발'·'다시 플레이'·다른 모드)은 0에서 새로 센다. */
    var prior = 0, si = stageIdx || 0;
    if (m === 'campaign') {
      save.elapsedLv = cleanElapsed(save.elapsedLv);
      if (si > 0) prior = savedElapsed();
      else save.elapsedLv[lvKey()] = 0;
    }
    run = {
      mode: m, startAt: now(), pauseMs: 0, pauseStart: 0, priorMs: prior, activeMs: 0, stageBaseMs: 0,
      stages: [], misses: {},
      attempts: 0, correct: 0, firstTry: 0, total: 0, cleared: false, carry: 0, elapsedMs: 0,
      solvedBefore: 0, newRecord: false, maxCombo: 0
    };
    save.plays = Math.min(PLAYS_CAP, (save.plays || 0) + 1);
    writeSave();
    startStage(si);
  }

  function startStage(idx) {
    var list = stageList();
    var st = list[clamp(idx, 0, list.length - 1)];
    var energy = level === 1 ? 5 : 4;
    if (mode === 'endless') energy = 3;
    else if (mode === 'challenge') energy = 1;
    else if (mode === 'timeattack') energy = 0;
    if (mode === 'campaign' && st.boss) energy = level === 1 ? 6 : 5;
    /* R9: '이 스테이지 다시'로 버릴 때 되돌릴 이 스테이지 시작 시점의 플레이 시간 */
    if (run) run.stageBaseMs = run.activeMs || 0;

    S = {
      mode: mode,
      stageIdx: mode === 'campaign' ? clamp(idx, 0, list.length - 1) : 0,
      phase: 'run',
      paused: false,
      t: 0,
      roundIdx: 0,
      rounds: mode === 'campaign' ? st.rounds.slice() : [],
      round: null, step: null, stepIdx: 0,
      energy: energy, maxEnergy: Math.max(energy, 1),
      score: (mode === 'campaign' && run && run.carry) ? run.carry : 0,
      scoreBase: (mode === 'campaign' && run && run.carry) ? run.carry : 0,
      combo: 0, maxCombo: 0, feverT: 0,
      seq: 0,
      solved: 0, totalRounds: mode === 'campaign' ? st.rounds.length : 0,
      shake: 0, flash: 0, flashColor: '#ffd166',
      sub: { phase: 'run', wrongs: 0, doneT: 0, counted: false },
      stageStats: { attempts: 0, correct: 0, firstTry: 0, total: 0, misses: {} },
      timeLeft: 0, clock: 0, limitT: mode === 'timeattack' ? -TA_GRACE : 0, readyT: 0,
      graceStep: true,   /* 시작 배너 유예는 판의 첫 스텝에만 */
      runMaxBase: (mode === 'campaign' && run) ? (run.maxCombo || 0) : 0,
      dust: [], notes: [], hit: [], optBoxes: [],
      sel: { pick: -1, phase: 'idle', animT: 0, anim: 0 },
      curM: 1, drag: false, dragId: null, dragMoved: false, keyIdx: 0,
      planks: (mode === 'campaign' && run ? run.solvedBefore : 0),
      planksTotal: levelTotal(),
      nailT: 0, sag: 0,
      boss: mode === 'campaign' && st.boss ? { hp: st.rounds.length, max: st.rounds.length, hit: 0 } : null,
      chipsSig: ''
    };
    /* 피버 금빛 테두리는 body에 붙어 판이 바뀌어도 남는다 — 새 S의 feverT는 0이라
       '이 스테이지 다시'·'처음부터 다시' 뒤에도 계속 피버처럼 번쪘다. 시작할 때 내린다 */
    document.body.classList.remove('fever');
    layout();
    show('play');
    syncHud(); syncSide(); syncChips();
    /* 칩 줄이 켜지며 cabinet 높이가 바뀌므로 캔버스를 다시 맞춘다 */
    relayoutSoon();
    if (mode === 'campaign') startRound(0);
    else nextGenerated();
    showBanner();
    SFX.play(S.boss ? 'bossSpawn' : 'start');
    if (mode === 'timeattack') {
      /* 시작 유예(1.55초)는 플레이 시간에도 넣지 않는다 — 리포트 '걸린 시간'이 60초로 남게 */
      if (run) run.startAt = now() + Math.round(TA_GRACE * 1000);
      toast('⏱ 60초 타임어택 — 오답 1회 −30점');
    }
  }

  function curStage() { var list = stageList(); return list[S ? S.stageIdx : 0] || list[0]; }
  function stageName() {
    if (mode === 'campaign') return curStage().name;
    if (mode === 'timeattack') return '60초 타임어택';
    if (mode === 'endless') return '무한 스케일';
    return '챌린지 브리지';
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
    S.sub = { phase: 'run', wrongs: 0, doneT: 0, counted: false };
    /* 해설 띠(S.notes)는 새 문항이 뜨면 비운다 — 전에는 지난 문항의 풀이(예: Q3에
       '6 × 2 = 12 → 둘레 12')가 새 문항의 '해설' 띠에 그대로 남아 지금 문항의 풀이처럼
       보였다. 풀이는 정답 직후 피드백 카드가 보여 주고, 다음 문항으로 넘어가면
       해설 띠는 새 문항의 기본 안내로 리셋한다 */
    S.notes = [];
    S.dust = [];
    beginStep();
  }

  function clockFor(step) {
    var t = step.type;
    var CAMP = { scale: 20, judge: 16, gauge: 17, bridge: 19, fill: 17, value: 16, verdict: 14 };
    var base;
    if (mode === 'timeattack' || mode === 'challenge') {
      var TA = { scale: 13, judge: 10, gauge: 11, bridge: 12, fill: 11, value: 10, verdict: 9 };
      base = TA[t] || 11;
    } else if (mode === 'endless') {
      var d = Math.floor(S.solved / 3) * 0.4;
      base = Math.max(6, (CAMP[t] || 16) - 5 - d);
    } else {
      base = CAMP[t] || 16;
    }
    /* 1단계(쉬움)는 제한 시간을 1.5배로 넉넉하게 — 2단계는 기존 그대로 */
    if (level === 1) base = Math.round(base * 1.5 * 10) / 10;
    return base;
  }

  function beginStep() {
    S.step = S.round.steps[S.stepIdx] || S.round.steps[0];
    var st = S.step;
    S.seq = ++seqCounter;
    /* 앞 문제의 피드백 카드가 새 문제 위에 3.6초 동안 남아 지난 정답·해설이
       지금 문제의 피드백처럼 보이던 것 — 새 스텝이 시작되면 바로 내린다(해설은
       아래 해설 띠에 마지막 2줄이 그대로 남는다). */
    if (el.feed) { el.feed.className = 'feed'; clearTimeout(renderFeed._t); }
    shuffleCards(st);
    S.clock = clockFor(st);
    S.timeLeft = S.clock;
    /* 첫 스텝은 시작 배너가 사라질 때까지(타임어택은 60초 시계 유예와 같은 시간) 입력과
       문제 타이머를 멈춰 둔다. 이후 스텝은 1단계(쉬움) 0.7초 / 2단계 0.45초의 준비 시간. */
    S.readyT = S.graceStep ? (mode === 'timeattack' ? TA_GRACE : BANNER_GRACE) : (level === 1 ? 0.7 : 0.45);
    S.graceStep = false;
    S.drag = false; S.dragId = null; S.dragMoved = false;   /* 새 스텝에서 이전 손가락 드래그 상태를 끊는다 */
    S.sub.phase = 'run';
    S.sub.counted = false;
    S.sel = { pick: -1, phase: 'idle', animT: 0, anim: 0 };
    S.curM = 1;
    S.keyIdx = 0;
    S.hit = []; S.optBoxes = [];
    var PROMPT = {
      scale: '슬라이더를 밀어 <b>m배</b>를 맞추세요 — 넓이는 m²배로 함께 움직여요',
      judge: '표시를 읽고 <b>닮음 조건 카드</b>를 고르세요',
      gauge: '같은 모양 두 도형의 <b>비 카드</b>를 고르세요',
      bridge: st.type === 'bridge' && st.classify
        ? '가장 긴 변을 <b>빗변 자리</b>에 놓아 직각삼각형인지 확인하세요'
        : '<b>변 카드</b>를 빈 자리에 넣어 다리를 곧게 세우세요',
      fill: '평행선 비의 <b>빈칸</b>에 들어갈 수 카드를 고르세요',
      value: '그림의 표시를 보고 <b>값 카드</b>를 고르세요',
      verdict: '<b>판정 카드</b>를 고르세요'
    };
    setPrompt(PROMPT[st.type] || (st.ask || '카드를 골라 확인하세요'));
    syncHud(); syncSide(); syncChips();
    /* 칩 줄 높이가 바뀌면 캔버스 높이를 다시 맞춘다 */
    if (screen === 'play') relayoutSoon();
  }

  function nextGenerated() {
    var lv = Math.min(2, Math.floor(S.solved / 3));
    var r = D.genRound(lv, level === 1);
    S.rounds.push(r);
    S.roundIdx = S.rounds.length - 1;
    S.round = r;
    S.stepIdx = 0;
    S.sub = { phase: 'run', wrongs: 0, doneT: 0, counted: false };
    S.notes = [];   /* 새 문항 — 지난 문항 해설 띠를 비운다 */
    S.dust = [];
    beginStep();
  }

  function nextStep() {
    if (S.stepIdx + 1 < S.round.steps.length) {
      S.stepIdx++;
      beginStep();
      return;
    }
    roundSolved();
  }

  /* 정답 하나를 센다 — 맞힌 순간(pickOption·pickScale의 정답 분기)에 바로 부른다.
     예전에는 0.9초 뒤 nextStep→roundSolved에서야 셌는데, 그 사이 타임어택 60초가
     끝나면 맞힌 답의 점수·다리 조각은 남고 정답률·첫 시도 정답·통과 문항에서만 빠졌다. */
  function countSolve() {
    S.solved++;
    var stt = S.stageStats;
    stt.total++; stt.correct++; stt.attempts += 1;   /* 오답 시도는 addMiss에서 이미 셌다(이중 집계 금지) */
    if (S.sub.wrongs === 0) stt.firstTry++;
    if (run) {
      run.total++; run.correct++; run.attempts += 1;
      if (S.sub.wrongs === 0) run.firstTry++;
    }
    if (S.boss) {
      S.boss.hp = Math.max(0, S.boss.hp - 1);
      S.boss.hit = 0.35;
      SFX.play('bossHit');
      if (S.boss.hp === 0) setTimeout(function () { if (S && S.boss) SFX.play('bossDown'); }, 200);
    }
  }
  function roundSolved() {
    if (!S || S.sub.phase === 'done') return;
    S.sub.phase = 'done';
    S.sub.doneT = 0.85;
    if (!S.sub.counted) { S.sub.counted = true; countSolve(); }
    syncHud(); syncSide();
  }

  function nextRound() {
    if (mode !== 'campaign') {
      if (mode === 'challenge' && S.solved >= 15) { endRun('clear'); return; }
      nextGenerated();
      return;
    }
    var nxt = S.roundIdx + 1;
    if (nxt >= S.rounds.length) { stageClear(); return; }
    startRound(nxt);
  }

  /* ------------------------------------------------------------------ 판정 */
  function addMiss(code, title, note, sfx) {
    if (!S) return;
    S.sub.wrongs++;
    S.stageStats.attempts++;
    if (run) { run.attempts++; run.misses[code] = (run.misses[code] || 0) + 1; }
    S.stageStats.misses[code] = (S.stageStats.misses[code] || 0) + 1;
    loseEnergy();
    S.combo = 0;
    S.shake = 0.42;
    S.sag = 0.7;
    S.flash = 0.45; S.flashColor = '#ff8fa3';
    renderFeed('bad', title, note, D.CODES[code] ? D.CODES[code].label : '');
    SFX.play(sfx || 'wrong');
    syncHud(); syncSide();
  }
  function addScore(base) {
    var mult = S.feverT > 0 ? 2 : 1;
    S.score += Math.round(base * mult);
  }
  function comboBonus(per) { return Math.min(S.combo, 12) * per; }
  function triggerFever() {
    S.feverT = 6.0;
    document.body.classList.add('fever');
    comboPop('스케일 ×2');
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
        S.energy = 2;
        S.score = Math.max(S.scoreBase, S.score - 60);
        toast('판재 보충 — 2칸');
        renderHearts();
      } else if (mode === 'endless' || mode === 'challenge') {
        /* 챌린지·무한 판재 소진 — 0.7초 뒤 종료. 일시정지 중이면 기다렸다가,
           그 사이 새 판이 시작됐으면(S가 바뀌었으면) 이전 타이머가 끼어들지 않게 */
        var curS = S, dieAt = now() + 700;
        function finishDead() {
          if (!S || S !== curS || S.phase !== 'run') return;
          if (S.paused) { setTimeout(finishDead, 200); return; }
          var left = dieAt - now();
          if (left > 0) { setTimeout(finishDead, left); return; }
          endRun('line');
        }
        setTimeout(finishDead, 700);
      }
    }
  }
  function renderFeed(kind, title, note, code) {
    var f = el.feed;
    if (!f) return;
    f.className = 'feed on' + (kind === 'good' ? ' good' : '');
    f.innerHTML = '<span class="ft">' + esc(title) + (code ? ' · ' + esc(code) : '') + '</span><span class="fb">' + esc(note) + '</span>';
    clearTimeout(renderFeed._t);
    renderFeed._t = setTimeout(function () { f.className = 'feed'; }, 3600);
  }
  function goodScore(base, n) {
    addScore(base + comboBonus(n));
    S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
    if (run) run.maxCombo = Math.max(run.maxCombo || 0, S.combo);   /* 판 전체 최고 콤보 — 스테이지마다 S가 새로 시작한다 */
    if (S.combo >= 3 && S.feverT <= 0) triggerFever();
    S.flash = 0.26; S.flashColor = '#c9f7ff';
    bumpPill();
  }
  function nailIt() {
    if (!S) return;
    S.planks = Math.min(S.planksTotal, S.planks + 1);
    S.nailT = 1;
    SFX.play('brace');
    var r = A.boardRect(view.w, view.h);
    A.spark(S, r.x + r.w * (0.1 + 0.8 * S.planks / S.planksTotal), r.y + r.h * 0.12, 12, '#9ff0dd');
  }

  /* ------------------------------------------------- 카드 선택(공통) */
  function badTitle(st) {
    if (st.type === 'bridge') return '다리가 꺾였어요';
    if (st.type === 'judge') return '조건이 맞지 않아요';
    if (st.type === 'gauge') return '게이지가 어긋났어요';
    if (st.type === 'fill') return '비가 맞지 않아요';
    if (st.type === 'value') return '값이 달라요';
    return '판정이 반대예요';
  }

  function pickOption(i) {
    if (!S || !S.step || S.sub.phase !== 'run' || S.paused) return;
    var st = S.step;
    if (S.sel.phase !== 'idle') return;
    var list = cardsOf(st);
    if (i < 0 || i >= list.length) return;
    var o = list[i];
    S.sel.pick = i;
    S.sel.animT = 0;
    var good = !!o.ok;
    if (good) {
      S.sel.phase = 'ok';
      S.sel.anim = 0;
      if (st.type === 'bridge') {
        SFX.play('clack');
        setTimeout(function () { if (S && S.phase === 'run' && S.sub.phase === 'run' && !S.paused) SFX.play('brace'); }, 260);
      } else if (st.type === 'gauge') {
        SFX.play('gauge');
      } else if (st.type === 'judge') {
        SFX.play('seal');
      } else if (st.type === 'fill') {
        SFX.play('clack');
      } else {
        SFX.play('seal');
      }
      goodScore(st.type === 'bridge' ? 130 : (st.type === 'gauge' ? 120 : 110), 9);
      nailIt();
      if (!S.sub.counted) { S.sub.counted = true; countSolve(); }
      renderFeed('good', '정답 — ' + stripTags(o.label), (st.note || ''), '');
      S.notes.push(st.steps || st.note || '');
      later(function () { nextStep(); }, st.type === 'bridge' ? 1150 : 900);
    } else {
      S.sel.phase = 'bad';
      var code = o.code || st.code || 'time-out';
      addMiss(code, badTitle(st), (st.note || ''));
      if (st.type === 'bridge') SFX.play('bend');
      later(function () {
        if (S.sub.wrongs >= 2) revealAndAdvance(st);
        else { S.sel.phase = 'idle'; S.sel.pick = -1; S.timeLeft = Math.max(5, S.clock * 0.62); syncChips(); }
      }, 1150);
    }
    syncHud(); syncSide();
  }

  /* ------------------------------------------------------- 스케일 판정 */
  function pickScale(m) {
    if (!S || !S.step || S.step.type !== 'scale' || S.sub.phase !== 'run' || S.paused) return;
    if (S.sel.phase !== 'idle') return;
    var st = S.step;
    S.curM = m;
    S.sel.animT = 0;
    if (Math.abs(m - st.m) < 0.01) {
      S.sel.phase = 'ok';
      S.sel.anim = 0;
      SFX.play('stretch');
      setTimeout(function () { if (S && S.phase === 'run' && S.sub.phase === 'run' && !S.paused) SFX.play('gauge'); }, 320);
      goodScore(120, 9);
      nailIt();
      if (!S.sub.counted) { S.sub.counted = true; countSolve(); }
      var val = st.mode === 'length'
        ? (Math.round(st.from * st.m * 100) / 100) + (st.unit || '')
        : (Math.round((st.smallArea || 8) * st.m * st.m * 100) / 100);
      renderFeed('good', '정답 — ×' + st.m + '배 · ' + val, (st.note || ''), '');
      S.notes.push(st.steps || '');
      later(function () { nextStep(); }, 1000);
    } else {
      S.sel.phase = 'bad';
      S.sel.pick = -2;
      addMiss(st.code || 'ratio-scale', '스케일이 어긋났어요', (st.note || ''));
      later(function () {
        if (S.sub.wrongs >= 2) { revealAndAdvance(st); return; }
        S.sel.phase = 'idle'; S.sel.pick = -1;
        S.curM = 1;
        S.timeLeft = Math.max(6, S.clock * 0.64);
        syncChips();
      }, 1200);
    }
    syncHud(); syncSide();
  }

  function hintOf(step) {
    if (!step) return '';
    if (step.type === 'scale') {
      return '정답은 ×' + step.m + '배. ' + (step.steps || '');
    }
    var list = cardsOf(step);
    var ok = list[okIdxOf(step)];
    return (ok ? '정답은 ' + stripTags(ok.label) + '. ' : '') + (step.steps || '');
  }

  function revealAndAdvance(step) {
    if (!S || S.phase !== 'run' || S.sub.phase !== 'run') return;
    S.sub.phase = 'done';
    S.sub.doneT = 1.9;
    S.seq = ++seqCounter;
    var stt = S.stageStats;
    stt.total++;
    if (run) { run.total++; }
    if (S.boss) {
      S.boss.hp = Math.max(0, S.boss.hp - 1);
      S.boss.hit = 0.35;
      SFX.play('bossHit');
      if (S.boss.hp === 0) setTimeout(function () { if (S && S.boss) SFX.play('bossDown'); }, 200);
    }
    if (step.type === 'scale') {
      S.curM = step.m;
      S.sel.phase = 'ok';
      S.sel.pick = -1;
    } else {
      S.sel.pick = okIdxOf(step);
      S.sel.phase = 'ok';
    }
    S.notes.push(step.steps || '');
    renderFeed('good', '정답 확인', hintOf(step), '');
    syncHud(); syncSide();
  }

  /* ------------------------------------------------------------------ 업데이트 */
  function update(dt) {
    if (!S || S.paused) return;
    S.t += dt;
    if (mode === 'timeattack' && S.phase === 'run') {
      S.limitT += dt;
      if (S.limitT >= 60) { endRun('time'); return; }
    }
    if (S.feverT > 0) { S.feverT -= dt; if (S.feverT <= 0) document.body.classList.remove('fever'); }
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 1.7);
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 1.9);
    if (S.nailT > 0) S.nailT = Math.max(0, S.nailT - dt * 1.4);
    if (S.sag > 0) S.sag = Math.max(0, S.sag - dt * 1.5);
    if (S.boss && S.boss.hit > 0) S.boss.hit = Math.max(0, S.boss.hit - dt * 2);
    if (S.sel) S.sel.animT += dt;
    S.dust.forEach(function (p) { p.t += dt; });
    S.dust = S.dust.filter(function (p) { return p.t < p.dur; });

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
    /* R9: 실제 플레이 시간 누적 — 시작 배너·문항 준비 시간과 타임어택 시작 유예는 세지 않는다.
       일시정지·클리어 화면·인트로 체류 동안에는 update()가 돌지 않아 여기 쌓이지 않는다 */
    if (run && !(mode === 'timeattack' && S.limitT < 0)) run.activeMs = (run.activeMs || 0) + dt;
    if (S.sel.phase !== 'idle') return;
    if (S.drag) return;
    S.timeLeft -= dt;
    if (S.timeLeft <= 0) { S.timeLeft = 0; timeOut(); }
  }

  function timeOut() {
    var step = S.step;
    if (S.sub.phase !== 'run') return;
    addMiss('time-out', '시간 초과 — 판이 멈췄어요', hintOf(step), 'timeout');
    S.sel.phase = 'bad';
    later(function () { revealAndAdvance(step); }, 900);
  }

  /* ------------------------------------------------------------------ 렌더 */
  function qIndex() {
    if (!S) return 1;
    if (mode !== 'campaign') return S.solved + 1;
    var n = 0, list = stageList();
    for (var i = 0; i < S.stageIdx; i++) n += list[i].rounds.length;
    return n + S.roundIdx + 1;
  }

  function render() {
    var w = view.w, h = view.h, t = S ? S.t : 0;
    A.drawBackdropCached(ctx, w, h, view.tall, t, { fever: S && S.feverT > 0 });
    if (!S) return;
    ctx.save();
    if (S.shake > 0 && S.sub.phase !== 'done') {
      var m = S.shake * 6;
      ctx.translate(Math.sin(t * 70) * m, Math.cos(t * 63) * m * 0.6);
    }
    A.drawBoardCached(ctx, B);
    var L = A.layout(B, view.tall, S.step ? S.step.type : 'scale');
    A.deckHeader(ctx, B, 'SCALE WORKSHOP · UNIT 7', mode === 'timeattack'
      ? Math.ceil(Math.max(0, Math.min(60, 60 - S.limitT))) + 's' : Math.ceil(Math.max(0, S.timeLeft)) + 's');

    A.drawCanyon(ctx, L.shel, {
      planks: S.planks, total: S.planksTotal, t: t, hit: S.nailT, sag: S.sag,
      boss: S.boss ? { hp: S.boss.hp, max: S.boss.max, hit: S.boss.hit } : null
    });

    if (!S.round || !S.step) { ctx.restore(); return; }
    A.drawProblemCard(ctx, L.prob, S.round.q, { tag: 'Q' + qIndex() + (mode === 'campaign' ? '/' + levelTotal() : '') });
    A.drawBlueprint(ctx, L.fig, t);

    var st = S.step;
    var state = {
      t: t, phase: S.sel.phase, pick: S.sel.pick,
      anim: S.sel.anim, animT: S.sel.animT, m: S.curM, focus: S.keyIdx,
      /* 정답 카드 초록 표시는 두 번 틀려 정답을 공개(sub.phase done)했을 때만 —
         예전에는 첫 오답(1.15초) 동안에도 맞는 카드가 초록으로 보여 두 번째 기회가 무의미했다 */
      reveal: S.sub.phase === 'done'
    };
    S.optBoxes = [];
    if (st.type === 'scale') A.drawScale(ctx, L.fig, st, state);
    else if (st.type === 'judge') A.drawJudge(ctx, L.fig, st, state);
    else if (st.type === 'verdict') A.drawVerdict(ctx, L.fig, st, state);
    else if (st.type === 'gauge') A.drawGauge(ctx, L.fig, st, state);
    else if (st.type === 'bridge') A.drawBridge(ctx, L.fig, st, state);
    else if (st.type === 'fill') A.drawFill(ctx, L.fig, st, state);
    else if (st.type === 'value') A.drawValue(ctx, L.fig, st, state);

    var list = cardsOf(st);
    /* 피드백 카드(#feed)가 떠 있는 동안에는 캔버스 맨 아래 '해설' 띠를 그리지 않는다 —
       풀블리드·와이드 화면에서 피드백 카드가 해설 띠를 다 덮지 못해 지난 안내
       ('슬라이더를 끌거나…')가 카드 위로 비쳐 보이던 것 수정 */
    var feedUp = !!(el.feed && el.feed.classList.contains('on'));
    if (st.type === 'scale') {
      var sb = A.sliderBox(L.fig);
      S.optBoxes = [{ id: 'slider', x: sb.x - 18, y: sb.y - sb.h * 0.5, w: sb.w + 36, h: sb.h * 1.9 }];
      if (!feedUp) A.drawNotes(ctx, L.notes, S.notes.length ? S.notes.slice(-1) : ['슬라이더를 끌거나 1~6 키로 배수를 고르세요'], { t: t });
    } else if (list.length) {
      S.optBoxes = A.drawOptions(ctx, L.tool, list, state) || [];
      if (!feedUp) A.drawNotes(ctx, L.notes, S.notes.length ? S.notes.slice(-1) : ['카드를 탭하거나 키보드 1~' + list.length], { t: t });
    } else if (!feedUp) {
      A.drawNotes(ctx, L.notes, S.notes, { t: t });
    }

    S.hit = S.optBoxes;
    A.drawDust(ctx, S.dust, t);
    ctx.restore();

    if (S.flash > 0) {
      ctx.save();
      ctx.globalAlpha = S.flash * 0.28;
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

  /* ------------------------------------------------------------------ HUD */
  function syncHud() {
    if (!el.hud_badge || !S) return;
    el.hud_badge.textContent = stageBadge();
    el.hud_name.textContent = stageName();
    if (el.hud_time) {
      el.hud_time.classList.add('on');
      /* 문제가 바뀌는 순간에도 이전 문제의 숫자가 남지 않게 — 1단계(쉬움)는 첫 문제부터 1.5배 시간이 보인다 */
      if (mode === 'timeattack') {
        var leftT = Math.max(0, Math.min(60, 60 - S.limitT));
        el.hud_time.textContent = Math.ceil(leftT) + '초';
        el.hud_time.classList.toggle('hot', leftT < 11);
      } else {
        el.hud_time.textContent = Math.ceil(Math.max(0, S.timeLeft)) + '초';
        el.hud_time.classList.toggle('hot', S.timeLeft < 3.2);
      }
    }
    var dotsHtml = stageList().map(function (s, i) {
      var on = mode === 'campaign' && i <= S.stageIdx;
      return '<i class="' + (on ? 'on' : '') + '"></i>';
    }).join('');
    if (el.hud_dots._h !== dotsHtml) { el.hud_dots._h = dotsHtml; el.hud_dots.innerHTML = dotsHtml; }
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
    var low = pct < 0.3;
    if (S._timerLow !== low) { S._timerLow = low; el.timerfill.classList.toggle('low', low); }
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
    if (!lost && el.hud_energy._h === out) return;
    el.hud_energy._h = out;
    el.hud_energy.innerHTML = out;
  }

  function syncSide() {
    if (!el.side_guide_stage || !S) return;
    var st = curStage();
    el.side_guide_stage.textContent = (mode === 'campaign' ? st.badge + ' ' + st.name : stageName());
    var round = S.round;
    el.side_guide.innerHTML =
      '<div class="pk-kv"><span>문항</span><b>' + (mode === 'campaign' ? (S.roundIdx + 1) + '/' + S.totalRounds : S.solved + 1) + '</b></div>' +
      '<div class="pk-kv"><span>조작</span><b>' + (S.step ? stepName(S.step.type) : '-') + '</b></div>';
    var acc0 = (run && run.attempts) ? Math.round(run.correct / run.attempts * 100) : 100;
    var prog = '';
    stageList().forEach(function (s, i) {
      var cls = '';
      if (mode === 'campaign') cls = i < S.stageIdx ? 'done' : (i === S.stageIdx ? 'on' : '');
      else cls = (S.solved / 4 > i) ? 'done' : '';
      prog += '<i class="' + cls + '"></i>';
    });
    el.side_progress.innerHTML = '<div class="pk-dots">' + prog + '</div>' +
      '<div class="pk-prog-top"><b>' + (mode === 'campaign' ? S.solved + '/' + S.totalRounds : S.solved) + '</b><span>놓은 다리 조각</span></div>' +
      '<div class="pk-stat"><span>다리 진척</span><b>' + S.planks + '/' + S.planksTotal + '</b></div>';
    el.side_run.innerHTML =
      '<div class="pk-stat"><span>점수</span><b>' + S.score + '</b></div>' +
      '<div class="pk-stat"><span>정답률</span><b>' + ((run && run.attempts) ? acc0 + '%' : '—') + '</b></div>' +
      '<div class="pk-stat"><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
      '<div class="pk-stat"><span>판재</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
    el.side_concept.innerHTML =
      '<div class="pk-f"><b>' + (st.concept || '') + '</b></div>' +
      '<div class="pk-f"><b>이번 작업 · ' + esc(round ? round.q : '') + '</b></div>';
    var codes = Object.keys(S.stageStats.misses).map(function (k) { return { k: k, c: S.stageStats.misses[k] }; })
      .sort(function (a, b) { return b.c - a.c; }).slice(0, 3);
    el.side_codes.innerHTML = codes.length
      ? codes.map(function (x) {
        var c = D.CODES[x.k] || { label: x.k };
        return '<div class="pk-f"><b>' + esc(c.label) + '</b><em>' + x.c + '회</em></div>';
      }).join('')
      : '<div class="pk-f"><b>아직 없음</b><em>다리가 곧아요</em></div>';
  }

  function stepName(t) {
    if (t === 'scale') return '슬라이더';
    if (t === 'judge') return '닮음 조건';
    if (t === 'gauge') return '게이지';
    if (t === 'bridge') return '브리지 조립';
    if (t === 'fill') return '비 채우기';
    if (t === 'value') return '값 고르기';
    return '판정';
  }

  /* ------------------------------------------------------------------ 칩 */
  function syncChips() {
    if (!el.chips || !S) return;
    var st = S.step;
    var html = '', cls = 'chips';
    if (!st) html = '';
    else if (st.type === 'scale') {
      var M = D.M_LIST;
      cls = 'chips on five';
      html = M.map(function (m, i) {
        return '<button class="chip' + (Math.abs(m - S.curM) < 0.01 ? ' scan' : '') + '" data-act="m:' + m + '" type="button"><b>' + (i + 1) + '</b><span>×' + m + '배</span></button>';
      }).join('');
    } else {
      var list = cardsOf(st);
      cls = 'chips on' + (list.length >= 3 ? ' three' : '');
      html = list.map(function (o, i) {
        /* 칩은 괄호 부연만 덜어낸 짧은 이름 — 자세한 설명은 캔버스 카드가 보여 준다 */
        var short = stripTags(o.label).replace(/\s*\([^)]*\)\s*$/, '');
        return '<button class="chip" data-act="opt:' + i + '" type="button"><b>' + (i + 1) + '</b><span>' + esc(short) + '</span></button>';
      }).join('');
    }
    /* 같은 유형 문항이 이어져도 라벨이 바뀌면 칩을 다시 그린다 */
    var sig = st ? st.type + '|' + cardsOf(st).map(function (o) { return o.v + ':' + o.label; }).join(';') + (st.type === 'scale' ? '|' + S.clock : '') : '';
    if (sig !== S.chipsSig) {
      S.chipsSig = sig;
      el.chips.className = cls;
      el.chips.innerHTML = html;
    }
    var kids = el.chips.children;
    for (var i = 0; i < kids.length; i++) {
      kids[i].classList.remove('ok', 'bad', 'focus');
      if (i === S.keyIdx) kids[i].classList.add('focus');
    }
    if (S.sel.phase !== 'idle') {
      var idx = st.type === 'scale'
        ? D.M_LIST.map(function (m) { return Math.abs(m - S.curM) < 0.01 ? 1 : 0; }).indexOf(1)
        : S.sel.pick;
      if (kids[idx]) kids[idx].classList.add(S.sel.phase === 'ok' ? 'ok' : 'bad');
      el.chips.classList.add('done');
    } else {
      el.chips.classList.remove('done');
    }
  }

  function chipAct(act) {
    if (!S || S.paused || S.sub.phase !== 'run') return;
    /* 시작 배너·전환 유예 중 탭, 다른 손가락이 슬라이더를 끌고 있는 중의 탭은 받지 않는다 */
    if (S.readyT > 0 || now() - navAt < 320 || S.drag) return;
    SFX.unlock();
    if (!S.step) return;
    if (act.indexOf('opt:') === 0) { pickOption(parseInt(act.slice(4), 10)); return; }
    if (act.indexOf('m:') === 0) { pickScale(parseFloat(act.slice(2))); return; }
  }

  /* ------------------------------------------------------------------ 클리어 */
  /* R8: 정답률·최고 콤보는 판(run) 전체 기준 — 클리어 화면·사이드 '이번 판 기록'이
     스테이지 한 판만의 값을 보여, ①을 실수 없이 깨고 ②에서 한 번 틀리면 클리어
     '75%' vs 바로 이어지는 리포트 '86%', ② 시작 직후 사이드 최고 콤보 '0' vs 리포트 '3'처럼
     어긋났다. 리포트·인증서와 같은 값으로 통일한다. */
  function runAcc() { return (run && run.attempts) ? run.correct / run.attempts : 0; }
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
    run.solvedBefore = Math.min(levelTotal(), S.planks);
    var lastIdx = stageList().length - 1;
    save.stageLv = save.stageLv || {}; save.clearedLv = save.clearedLv || {};
    var lk = lvKey();
    save.stageLv[lk] = Math.max(save.stageLv[lk] || 0, S.stageIdx + 1);
    /* R8: 지금까지의 누적 걸린 시간을 단계별로 남긴다 — 타이틀에서 이어하기로 돌아와도
       마지막 구간만 재지 않고 앞서 깬 스테이지들의 시간까지 합쳐 보여 준다 */
    run.elapsedMs = elapsed();
    save.elapsedLv = cleanElapsed(save.elapsedLv);
    save.elapsedLv[lk] = Math.min(ELAPSED_CAP, run.elapsedMs);
    var acc = runAcc();
    if (S.stageIdx >= lastIdx) { save.clearedLv[lk] = true; run.cleared = true; writeFinalBest(); }
    var sb = save.stageBestLv[lk] || (save.stageBestLv[lk] = {});
    var prev = sb[S.stageIdx];
    if (!prev || S.score > prev.score) sb[S.stageIdx] = { score: S.score, grade: gradeOf(acc, S.score) };
    /* 스테이지 클리어 화면에서도 그때까지 틀린 오개념을 저장한다 — 전에는 마지막 스테이지
       완주 때만 저장해서, 중간 클리어 화면의 '아케이드 홈'으로 나가거나 창을 닫으면
       오개념이 통째로 사라졌다 */
    flushMisses();
    writeSave();
    var last = S.stageIdx >= lastIdx;
    run.carry = S.score;
    el.clear_badge.textContent = last ? '★' : curStage().badge;
    el.clear_title.textContent = last ? '7단원 클리어 — 브리지 완성!' : '스테이지 클리어';
    el.clear_conc.innerHTML = last
      ? '다섯 스테이지를 모두 통과했어요. <b>닮음비</b>부터 <b>닮음 조건</b>, <b>넓이비·부피비</b>, <b>피타고라스</b>까지 손으로 확인했습니다.'
      : '문항 <b>' + S.solved + '개</b>를 통과하고 다리 조각을 놓았어요.<br><span style="font-size:12.5px;color:#7d8da6">방금 확인한 개념 — ' + esc(stripTags(curStage().concept)) + '</span>';
    el.clear_rows.innerHTML =
      '<div><span>점수</span><b>' + S.score + '</b></div>' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '<em>%</em></b></div>' +
      '<div><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
      '<div><span>다리 조각</span><b>' + S.planks + '<em>/' + S.planksTotal + '</em></b></div>';
    el.btn_clear_next.textContent = last ? '수업 리포트 →' : '다음 스테이지 →';
    el.btn_clear_next.dataset.last = last ? '1' : '0';
    el.btn_clear_report.style.display = last ? 'none' : '';
    show('clear');
  }

  function endRun(reason) {
    if (!S || S.phase === 'clear') return;
    /* 판재 소진 예약(700ms)이 일시정지 중에 닿더라도 멈춘 판 위로 리포트가 뜨며 일시정지 창이
       남지 않도록 먼저 닫는다 */
    if (S.paused) closePause();
    /* 60초 종료 직전에 맞힌 답은 이미 판정됐으므로 지난 문제에 포함한다 —
       보통은 맞힌 즉시 countSolve()로 세지만, 아직 안 셈이면 여기서 보정(8단원 패턴) */
    if (reason === 'time' && S.sub && S.sub.phase === 'run' && S.step && !S.sub.counted) {
      if (S.sel && S.sel.phase === 'ok') {
        /* 60초 종료 직전에 맞힌 답은 이미 판정됐으므로 지난 문제에 포함한다 */
        S.sub.counted = true;
        countSolve();
      } else if (S.sub.wrongs > 0) {
        /* 오답·시간 초과로 시도(attempts·오개념)는 셌는데 아직 정답 확인 전인 문항(오답 피드백
           대기 중이거나 첫 오답 뒤 두 번째 기회를 기다리는 중)이 60초와 함께 끝나면 total에서
           빠졌다 — 「정답률 33%」인데 「첫 시도 정답 2/5」로 분모가 어긋났다. later()가 막혀
           revealAndAdvance가 못 부르므로 여기서 total을 한 번 포함한다. */
        S.sub.counted = true;
        S.stageStats.total++; run.total++;
      }
    }
    S.phase = 'clear';
    SFX.play(reason === 'line' ? 'hurt' : 'clear');
    /* 챌린지 15문항 돌파는 실패('line')와 리포트 문구를 구분한다 */
    if (mode === 'challenge' && reason === 'clear') run.win = true;
    /* 무한·챌린지에서 판재가 다해 끝난 판은, 판을 멈춘 마지막 오답이 아직 total에 들어가지 않았다 —
       정답률 시도(attempts)와 오개념에는 남는데 리포트 '첫 시도 정답'은 0/0, 지난 문제는 0개로 보였다. */
    if (reason === 'line' && S.sub && S.sub.phase === 'run' && S.step && !S.sub.counted) {
      S.sub.counted = true;
      S.stageStats.total++; run.total++;
    }
    run.stages.push({
      badge: stageBadge(), name: stageName(),
      firstTry: S.stageStats.firstTry, total: S.stageStats.total,   /* 0건 종료 판(챌린지 첫 실수 등)은 0/0 — 리포트 0/0과 막대 0/1이 어긋났다 */
      attempts: S.stageStats.attempts, correct: S.stageStats.correct
    });
    run.elapsedMs = mode === 'timeattack' ? S.limitT * 1000 : elapsed();
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S.score);
    /* 최고 점수를 '실제로 경신했을 때'만 run.newRecord — 같은 점수(동점)로 다시 하면
       신기록 배지가 뜨지 않는다. */
    if (mode === 'timeattack') {
      /* R9: 0점으로 끝난 판도 첫 기록으로 남긴다 — 리포트·타이틀이 '아직 기록 없음' 대신
         0점 기록을 보여 주게(0점에는 등급 없음 — 저장 레코드에 grade를 넣지 않는다) */
      var prevTa = own(save.ta, 'score') ? save.ta.score : -1;
      if (prevTa < 0 || S.score > prevTa) {
        save.ta = (S.score > 0)
          ? { score: S.score, grade: grade, accuracy: acc, solved: Math.max(S.solved, save.ta.solved || 0) }
          : { score: 0, accuracy: acc, solved: S.solved };
        run.newRecord = S.score > 0;
      } else if (S.solved > (save.ta.solved || 0)) {
        save.ta.solved = S.solved;   /* 점수는 예전 최고, 통과 문항만 늘었다 — 등급·정답률은 최고 점수 판 그대로 */
      }
    } else if (mode === 'endless') {
      /* R9: 무한도 0점 첫 판을 기록으로 남기고, 점수 최고가 그대로면 통과 문항만 갱신한다 */
      var prevEn = own(save.endless, 'score') ? save.endless.score : -1;
      if (prevEn < 0 || S.score > prevEn) {
        save.endless = { score: S.score, solved: S.solved };
        run.newRecord = S.score > 0;
      } else if (S.solved > (save.endless.solved || 0)) {
        save.endless.solved = S.solved;
      }
    } else if (mode === 'challenge') {
      var prevCh = save.challenge.score || 0, prevChS = save.challenge.solved || 0;
      if (S.solved > prevChS || S.score > prevCh) {
        save.challenge = {
          score: Math.max(S.score, prevCh),
          solved: Math.max(S.solved, prevChS)
        };
      }
      if (S.score > prevCh && S.score > 0) run.newRecord = true;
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
      if (run.mode === 'campaign' && score > (curBest().score || 0)) {
        save.bestLv[lvKey()] = { score: score, grade: gradeOf(acc, score), accuracy: acc };
        run.newRecord = true;
      }
      run.bestSaved = true;
    }
    flushMisses();
    writeSave();
  }

  /* 오개념 집계 — 아직 세이브에 넣지 않은 몫(run.missMark 기준)만 더한다.
     스테이지 클리어·리포트 때만 저장하면 판 도중 일시정지→나가기, 비캠페인 '처음부터 다시',
     중간 스테이지 클리어 뒤 이탈, 창 닫기·새로고침 때 그때까지 틀린 오개념이 사라졌다.
     나갈 때·다시 시작할 때·pagehide에서도 불러 주고, 바뀐 것이 있을 때만 저장한다(이중 집계 없음). */
  function flushMisses() {
    if (!run) return false;
    run.missMark = run.missMark || {};
    var changed = false;
    Object.keys(run.misses || {}).forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(D.CODES, k)) return;
      var d = (run.misses[k] || 0) - (run.missMark[k] || 0);
      if (d > 0) { save.misses[k] = Math.min(9999, (save.misses[k] || 0) + d); changed = true; }
      run.missMark[k] = run.misses[k];
    });
    if (changed) writeSave();
    return changed;
  }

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
    var clearedLabel = run.cleared ? '⑤ 보스 · 비와 직각 판별까지'
      : (run.mode !== 'campaign'
        ? (run.mode === 'timeattack' ? '⏱ 60초 타임어택' : (run.mode === 'endless' ? '∞ 무한 스케일' : (run.win ? '★ 챌린지 · 15문항 돌파' : '★ 챌린지 브리지')))
        : (lastRow ? lastRow.badge + ' ' + lastRow.name + '까지' : '기록 없음'));
    var teacher;
    /* 지도교사 한 줄은 미리 esc하지 않는다 — 공용 report.js의 rich()가 본문 전체를
       한 번 이스케이프한 뒤 <b>·<em>·<small>만 되살린다. 여기서 esc까지 하면 따옴표·
       기호가 &quot; → &amp;quot;처럼 두 번 이스케이프돼 글자 그대로 보인다. */
    if (!run.attempts) {
      teacher = '이번 판에는 판단을 남기지 못했어요. <b>대응하는 변의 비</b>부터 다시 짚어 주세요.';
    } else if (run.correct === 0) {
      /* 한 문제도 못 맞힌 판(타임어택 0점·챌린지 첫 실수·무한 판재 소진)은 오개념 하나를 지목하기 전에
         판을 통째로 못 풀었다고 먼저 짚는다 */
      teacher = '이번 판에는 한 문제도 맞히지 못했어요. <b>대응하는 변의 비</b>부터 하나씩 짚어 주세요.';
    } else if (misses.length && misses[0].code === 'time-out') {
      /* 시간 초과만 쌓인 판은 시간 초과를 오개념 이름으로 그대로 부르지 않고 따로 짚는다 */
      teacher = '시간 초과가 가장 많았어요. <b>슬라이더·카드를 먼저 움직여</b> 판단 기준을 한 줄로 알려 주세요.';
    } else if (misses.length) {
      teacher = '오늘은 <b>' + misses[0].label + '</b> 하나만 다시 짚어 주세요. ' + ((D.CODES[misses[0].code] || {}).note || '');
    } else {
      teacher = '모든 판단을 한 번에 통과했어요. <b>넓이는 제곱배</b>를 학생이 직접 말하게 해 보세요.';
    }
    window.ArcadeReport.mount(el.report_mount, {
      title: run.mode === 'campaign' ? (run.cleared ? '수업 마무리 리포트' : '수업 중간 리포트')
        : (run.mode === 'timeattack' ? '60초 타임어택 리포트' : (run.mode === 'endless' ? '무한 스케일 리포트' : '챌린지 리포트')),
      unitLabel: '중2 7단원 · 도형의 닮음과 피타고라스 정리',
      modeLabel: (run.mode === 'campaign' ? '수업 모드' : (run.mode === 'timeattack' ? '타임어택' : (run.mode === 'endless' ? '무한 스케일' : '챌린지')))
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
        /* R8: 비캠페인은 '놓은 다리 조각'이 planksTotal(16)에서 상한이 걸려 20문항을 통과해도
           '16개'로 찍혔다 — 통과한 문항(run.correct)을 그대로 보여 준다 */
        (run.mode === 'campaign'
          ? { label: '놓은 다리 조각', value: (S ? S.planks : 0) + '개' }
          : { label: '통과한 문항', value: (run.correct || 0) + '개' }),
        { label: '최고 콤보', value: (run.maxCombo || 0) + '연속' },
        { label: '남은 판재', value: (S && run.mode !== 'timeattack' ? S.energy + '/' + S.maxEnergy : '—') }
      ]
    });
    var score = S ? S.score : 0;
    var modeBest = bestOf(run.mode);
    var midCampaign = run.mode === 'campaign' && !run.cleared;
    var isNew = !!run.newRecord && score > 0 && !midCampaign;   /* 동점·완주 전 중간 리포트는 신기록이 아니다 */
    /* 저장된 최고가 없는 첫 0점 판(타임어택 시간 종료·챌린지 첫 실수)은 '이 모드 최고 0점'
       처럼 기록이 있는 척하지 않는다. 수업 모드 중간 리포트는 아직 최고 기록으로 저장되지
       않으므로 지금까지의 점수로 따로 적는다. */
    var bestShown = Math.max(modeBest, score);
    /* R9: 0점 완주도 타임어택·무한은 첫 기록으로 남으므로(score 키 존재) 기록 유무를 따로 본다.
       기록이 정말 없는 판(챌린지 첫 실수 등)만 '아직 기록 없음'으로 보여 준다 */
    var hasRec = run.mode === 'campaign' ? ((curBest().score || 0) > 0)
      : run.mode === 'timeattack' ? own(save.ta, 'score')
        : run.mode === 'endless' ? own(save.endless, 'score')
          : ((save.challenge.solved || 0) > 0 || (save.challenge.score || 0) > 0);
    var bestLine = midCampaign ? ('지금까지 ' + score + '점 · 완주하면 최고 기록에 저장')
      : ((hasRec || score > 0) ? ('이 모드 최고 ' + bestShown + '점') : '아직 이 모드 기록이 없어요');
    var progLine = '진행 ' + progStage() + '/' + stageList().length + ' · 수업 모드 최고 ' + (curBest().score ? curBest().score + '점' : '기록 없음');
    el.report_cert.innerHTML =
      '<div class="cert">' +
      (isNew ? '<span class="cert-new">NEW BEST</span>' : '') +
      '<div class="cert-top"><span>PICKLE ARCADE · G2 UNIT 7</span><span>스케일 슬라이스 · ' + levelInfo().name + '</span></div>' +
      '<div class="cert-grade" data-grade="' + grade + '">' + grade + '</div>' +
      '<div class="cert-score">' + score + '<span>점</span></div>' +
      '<div class="cert-rows">' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '%</b></div>' +
      '<div><span>첫 시도 정답</span><b>' + run.firstTry + '/' + run.total + '</b></div>' +
      '<div><span>최고 콤보</span><b>' + (run.maxCombo || 0) + '</b></div>' +
      '</div>' +
      '<div class="cert-foot">' + new Date().toLocaleDateString('ko-KR') + ' · ' + levelInfo().name + '(' + levelInfo().tag + ') · 이 기기에만 저장됨</div>' +
      '<div class="cert-best">' + bestLine + '</div>' +
      '</div>';
    /* 리포트 버튼은 실제 이동하는 화면과 이름을 맞춘다 — 타임어택·무한·챌린지에는
       스테이지 선택이 없으니 '타이틀로' */
    if (el.btn_report_stage) el.btn_report_stage.textContent = run.mode === 'campaign' ? '스테이지 선택' : '타이틀로';
    el.record_ribbon.classList.toggle('on', !!isNew);
    el.report_best.textContent = bestLine + ' · ' + progLine;
  }

  /* ---------------------------------------------------------------- 난이도 선택
     타이틀의 1단계(쉬움)/2단계(도전) — 잠금 없이 둘 다 바로 고른다(중1 단원·중2 1~4단원과 같은 UX).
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
    if (el.fact_count) el.fact_count.textContent = '5스테이지 · ' + levelTotal() + '문항';
    if (el.fact_min) el.fact_min.textContent = level === 1 ? '약 13~16분' : '약 17~21분';
  }
  function setLevel(next, quiet) {
    next = next === 2 ? 2 : 1;
    /* 단계를 바꿔도 level·levelPicked만 쓴다 — 진행(stageLv)·클리어(clearedLv)·최고(bestLv)는
       두 단계의 값이 그대로 남고, writeSave의 syncCompat이 최상위 요약값을 다시 합친다 */
    if (!quiet) { save.level = next; save.levelPicked = true; writeSave(); }
    if (next === level) { refreshDiffUI(); return; }
    level = next;
    refreshDiffUI();
    paintTitle();
    if (!quiet) toast(levelInfo().name + ' · ' + levelInfo().tag + ' — ' + levelInfo().note);
  }

  /* ---------------------------------------------------------------- 타이틀 */
  function paintTitle() {
    var parts = [];
    var cb = curBest(), ob = otherBest();
    var otherLv = level === 1 ? D.levelInfo(2) : D.levelInfo(1);
    if (cb && cb.score) parts.push(levelInfo().name + ' 최고 <b>' + esc(cb.score) + '점</b> · ' + esc(cb.grade || '-') + '등급');
    if (progStage() > 0) parts.push(levelInfo().name + ' 진행 <b>' + progStage() + '/' + stageList().length + '</b>' + (progCleared() ? ' (완주)' : ''));
    if (ob && ob.score) parts.push(otherLv.name + ' 최고 <b>' + esc(ob.score) + '점</b>' + (ob.grade ? ' · ' + esc(ob.grade) + '등급' : ''));
    /* R9: 0점 완주도 타임어택·무한은 기록으로 남는다(own 'score' 키 존재) — 타이틀에 그대로 표시 */
    if (save.ta && own(save.ta, 'score')) parts.push('타임어택 <b>' + esc(save.ta.score) + '점</b>');
    if (save.endless && own(save.endless, 'score')) parts.push('무한 <b>' + esc(save.endless.score) + '점</b>');
    if (save.challenge && save.challenge.solved) parts.push('챌린지 <b>' + esc(save.challenge.solved) + '문항</b>');
    el.title_best.innerHTML = parts.length ? parts.join(' · ') : '아직 기록이 없어요 — 첫 다리 조각을 놓아 보세요.';
    /* 이어하기는 진행 중인 스테이지가 있을 때만 · 완주한 단계는 숨김(출발과 같은 곳으로 가게 됨) */
    el.btn_continue.style.display = (progStage() > 0 && !progCleared()) ? '' : 'none';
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
    el.intro_rounds.textContent = levelInfo().name + '(' + levelInfo().tag + ') · 문항 ' + st.rounds.length + ' · 약 ' + st.minutes;
    el.btn_intro_go.dataset.idx = String(idx);
    show('intro');
  }

  /* ---------------------------------------------------------------- 기록실 */
  function openRecords() {
    var m = save.misses || {};
    var top = Object.keys(m).sort(function (a, b) { return m[b] - m[a]; }).slice(0, 3);
    var sbNow = curStageBest();
    var stageBars = stageList().map(function (st, i) {
      var b = sbNow[i];
      var r = b ? clamp((b.score || 0) / 2600, 0, 1) : 0;
      var cls = r >= 0.8 ? 'fill' : (r >= 0.55 ? 'fill mid' : 'fill low');
      return '<div class="rec-bar"><span class="nm">' + st.badge + ' ' + esc(st.short || st.name) + '</span>' +
        '<span class="track"><span class="' + cls + '" style="width:' + Math.round(r * 100) + '%"></span></span>' +
        '<span class="v">' + (b ? esc(b.score) + '점' : '—') + '</span></div>';
    }).join('');
    var cb = curBest(), ob = otherBest();
    var otherLv = level === 1 ? D.levelInfo(2) : D.levelInfo(1);
    var otherLine = ob && ob.score ? ('<p class="rec-other">' + otherLv.name + ' 최고 ' + esc(ob.score) + '점 · ' + esc(ob.grade || '-') + '등급</p>') : '';
    el.records_mount.innerHTML =
      '<div class="rec-grid">' +
      '<div class="rec-card"><h4>🎓 수업 모드 최고 · ' + levelInfo().name + '</h4><div class="big"><b>' + esc(cb.score || 0) + '</b><span>점</span>' +
      '<span class="grade">' + esc(cb.grade || '-') + '</span></div>' +
      '<p>정답률 ' + (cb.accuracy ? Math.round(clamp(cb.accuracy, 0, 1) * 100) : 0) + '% · 진행 ' + progStage() + '/' + stageList().length + (progCleared() ? ' (완주)' : '') + '</p>' + otherLine + '</div>' +
      '<div class="rec-card"><h4>⏱ 60초 타임어택</h4><div class="big"><b>' + esc(save.ta.score || 0) + '</b><span>점</span>' +
      '<span class="grade">' + esc(save.ta.grade || '-') + '</span></div>' +
      '<p>문항 ' + esc(save.ta.solved || 0) + '개 통과</p></div>' +
      '<div class="rec-card"><h4>∞ 무한 스케일</h4><div class="big"><b>' + esc(save.endless.score || 0) + '</b><span>점</span></div>' +
      '<p>문항 ' + esc(save.endless.solved || 0) + '개 통과</p></div>' +
      '<div class="rec-card"><h4>★ 챌린지</h4><div class="big"><b>' + esc(save.challenge.solved || 0) + '</b><span>문항</span></div>' +
      '<p>최고 ' + esc(save.challenge.score || 0) + '점 · 실수 1회면 종료</p></div>' +
      '<div class="rec-card rec-wide"><h4>🚩 스테이지별 최고 · ' + levelInfo().name + '</h4><div class="rec-bars">' + stageBars + '</div></div>' +
      '<div class="rec-card rec-wide"><h4>🚨 누적 오개념</h4>' +
      (top.length ? '<div class="rec-miss">' + top.map(function (k) {
        var c = D.CODES[k] || { label: '기타 오답' };
        /* 내부 코드(area-ratio-linear 등)는 학생 화면에 찍지 않고 한국어 라벨만 보인다 */
        return '<div><b>' + esc(c.label) + '</b><em>' + esc(m[k]) + '회</em></div>';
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
    S.drag = false; S.dragId = null;
    run.pauseStart = now();
    el.pause.classList.add('on');
    syncModalInert();   /* 일시정지 창 뒤 플레이 화면을 inert로 잠근다 */
    el.pause_stage.textContent = levelInfo().name + ' · ' + stageBadge() + ' ' + stageName();
    el.pause_score.textContent = S.score + '점';
    /* R9: 일시정지 카드도 클리어·사이드·리포트와 같은 판(run) 전체 기준 — 정답률·최고 콤보를
       판 전체 값으로 보여 준다(전에는 지금 콤보 S.combo만 있어 화면마다 달라 보였다) */
    el.pause_rows.innerHTML =
      '<div><span>다리 조각</span><b>' + S.solved + (mode === 'campaign' ? '/' + S.totalRounds : '') + '</b></div>' +
      '<div><span>정답률</span><b>' + ((run && run.attempts) ? Math.round(runAcc() * 100) + '%' : '—') + '</b></div>' +
      '<div><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
      '<div><span>판재</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
    el.btn_pause_sound.textContent = SFX.enabled() ? '소리 끄기' : '소리 켜기';
    /* 무한·챌린지·타임어택은 스테이지가 하나라 '이 스테이지 다시'가 어색하다 */
    if (el.btn_pause_restart) el.btn_pause_restart.textContent = mode === 'campaign' ? '이 스테이지 다시' : '처음부터 다시';
    /* 키보드 사용자가 일시정지 창 안에서 바로 조작하게 '계속하기'로 포커스를 옮긴다 */
    try { if (el.btn_resume) el.btn_resume.focus(); } catch (e) {}
    SFX.play('pause');
  }

  function closePause() {
    if (!S || !S.paused) return;
    S.paused = false;
    if (run.pauseStart) { run.pauseMs += now() - run.pauseStart; run.pauseStart = 0; }
    el.pause.classList.remove('on');
    syncModalInert();   /* inert를 먼저 풀어야 아래 blur·다음 입력이 정상 동작한다 */
    /* 일시정지 창 안에 있던 포커스가 사라진 버튼에 남아 엉뚱한 곳이 눌리지 않게 내려놓는다 */
    try { if (document.activeElement && el.pause.contains(document.activeElement)) document.activeElement.blur(); } catch (e) {}
    lastTs = 0;
  }

  /* ------------------------------------------------------------------ 모달 포커스
     모달(도움말·일시정지)이 떠 있을 때 Tab 포커스가 그 안에서만 돌게 한다.
     예전에는 Tab이 뒤 화면의 버튼·조작 칩으로 빠져나가
     · 도움말에서 Enter·Space가 뒤 버튼으로 가고,
     · 일시정지에서 '이 스테이지 다시'·'나가기'에 포커스가 간 채 Enter를 누르면
       그 버튼이 아니라 '계속하기'가 눌렸다. */
  /* 모달(도움말·일시정지)이 열린 동안 배경을 inert로 잠근다 — 포인터·Tab·보조기술 접근을
     막아 뒤 화면 버튼이 눌리지 않게. inert를 지원하지 않는 환경은 trapTab·focusin 가드가
     그대로 막는다. */
  function setInert(node, on) { if (node && 'inert' in node) { try { node.inert = !!on; } catch (e) {} } }
  function syncModalInert() {
    var helpOn = !!(el.help && el.help.classList.contains('on'));
    var pauseOn = !!(el.pause && el.pause.classList.contains('on'));
    /* 도움말은 .app 밖이라 .app을 잠근다. 일시정지는 .app 안의 .play-shell과 형제이므로
       .app을 잠그면 일시정지 카드까지 inert가 되니 .play-shell만 잠근다. */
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
  /* 탭·클릭으로 보이는 버튼·링킬에 포커스가 있으면 Enter·Space를 그 버튼에 양보한다 —
     타이틀의 모드 카드·난이도 칩·소리·도움말, 인트로의 '← 나가기', 클리어의 '수업 리포트'·
     '아케이드 홈'에서 Enter가 기본 동작(출발·다음 스테이지)으로 가로채지 않게.
     화면이 바뀌며 숨은 버튼에 남은 포커스는 offsetParent가 null이라 걸러진다. */
  function focusedControl() {
    var a = document.activeElement;
    return !!(a && a !== document.body && a.offsetParent !== null && (a.tagName === 'BUTTON' || a.tagName === 'A'));
  }
  function openHelp() {
    if (!el.help) return;
    helpPrevFocus = document.activeElement;
    el.help.classList.add('on');
    syncModalInert();
    try { if (el.btn_help_close) el.btn_help_close.focus(); } catch (e) {}
  }
  function closeHelp() {
    if (!el.help) return;
    el.help.classList.remove('on');
    syncModalInert();   /* inert를 먼저 풀어야 아래 포커스 복귀가 먹는다 */
    try {
      if (helpPrevFocus && helpPrevFocus !== document.body && helpPrevFocus.offsetParent !== null) helpPrevFocus.focus();
      else if (document.activeElement && el.help.contains(document.activeElement)) document.activeElement.blur();
    } catch (e) {}
    helpPrevFocus = null;
  }
  var helpPrevFocus = null;

  function restartStage() {
    if (!S) return;
    /* 타임어택·무한·챌린지 '처음부터 다시' — 버린 판에서 틀린 오개념은 기록실에 남긴다.
       캠페인 '이 스테이지 다시'는 아래에서 이번 스테이지 몫을 되돌린다. */
    if (mode !== 'campaign') flushMisses();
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
      run.solvedBefore = Math.max(0, S.planks - S.solved);
      /* 버린 시도의 최고 콤보가 판 최고 콤보로 남지 않게 스테이지 시작 시점 값으로 되돌린다 */
      run.maxCombo = Math.max(0, S.runMaxBase || 0);
      /* 비캠페인은 flushMisses로 이미 저장한 몫을 되돌린 판에서 뺐으므로 기준도 비운다 —
         다음 오답이 이중·누락 없이 집계되게. 캠페인은 아직 저장하지 않은 몫만 남아 기준을 건드리지 않는다 */
      if (mode !== 'campaign') run.missMark = JSON.parse(JSON.stringify(run.misses || {}));
    }
    var idx = S.stageIdx;
    var carry = S.scoreBase;
    closePause();
    el.feed.className = 'feed';
    if (mode === 'campaign') {
      run.carry = carry;
      /* R9: '이 스테이지 다시' — 이 스테이지에서 보낸 플레이 시간(activeMs)은 버리고, 앞서 깬
         스테이지들의 누적(elapsedLv)만 priorMs로 물려받는다 */
      run.priorMs = savedElapsed();
      run.activeMs = 0; run.elapsedMs = 0;
      run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0;
      startStage(idx);
    } else {
      /* '처음부터 다시' — 걸린 시간도 다시 시작 */
      if (run) { run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0; run.priorMs = 0; run.activeMs = 0; run.elapsedMs = 0; }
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
    if (!S || !S.hit) return null;
    for (var i = S.hit.length - 1; i >= 0; i--) {
      var h = S.hit[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }
  function inSlider(x, y) {
    if (!S || !S.step || S.step.type !== 'scale' || S.sub.phase !== 'run' || S.sel.phase !== 'idle') return false;
    var L = A.layout(B, view.tall, 'scale');
    var sb = A.sliderBox(L.fig);
    return x >= sb.x - 14 && x <= sb.x + sb.w + 14 && y >= sb.y - sb.h * 0.6 && y <= sb.y + sb.h * 2.0;
  }

  function pointerDown(e) {
    /* 우클릭·중클릭·펜 옆 버튼은 무시한다 — 전에는 우클릭에도 카드가 판정되고 슬라이더가 움직였다.
       button이 없는 합성 터치(__arcade7.tap)는 그대로 받는다 */
    if (e.button !== undefined && e.button !== null && e.button !== 0) return;
    if (screen !== 'play' || !S || S.paused || S.phase !== 'run' || S.sub.phase !== 'run') return;
    /* 배너·전환 유예 중 캔버스 탭은 받지 않는다(키보드와 같은 기준) */
    if (S.readyT > 0 || now() - navAt < 320) return;
    if (S.drag) return;   /* 슬라이더를 잡은 손이 있는 동안 다른 손가락의 탭은 무시 */
    SFX.unlock();
    var p = canvasPoint(e);
    if (inSlider(p.x, p.y)) {
      S.drag = true;
      S.dragId = (e.pointerId === undefined) ? null : e.pointerId;
      S.dragMoved = false;
      /* 손가락·마우스가 캔버스 밖으로 나가도 슬라이더 끌기가 끊기지 않게 포인터를 붙잡는다 */
      if (e.pointerId !== undefined) { try { el.wrap.setPointerCapture(e.pointerId); } catch (err) {} }
      setSliderM(p.x);
      return;
    }
    var h = hitAt(p.x, p.y);
    if (!h || !S.step) return;
    if (h.id === 'opt') pickOption(h.i);
  }
  function setSliderM(x) {
    if (!S || !S.step) return;
    var L = A.layout(B, view.tall, 'scale');
    var m = A.sliderM(L.fig, x);
    if (Math.abs(m - S.curM) > 0.01) { S.curM = m; S.dragMoved = true; SFX.play('drag'); }
  }
  function releaseCapture(e) {
    if (e && e.pointerId !== undefined) { try { el.wrap.releasePointerCapture(e.pointerId); } catch (err) {} }
  }
  /* 슬라이더를 잡은 손가락(pointerId)이 떼거나 취소됐을 때만 판정·취소한다 —
     두 번째 손가락이 화면을 건드렸다 떼면 드래그 중인 슬라이더가 그 자리에서 자동 판정되던 것.
     cancel=true(pointercancel·lostpointercapture)면 못을 박지 않고 1배로 되돌린다 —
     터치가 시스템 제스처·창 전환으로 끊긴 순간 그 배수로 판정되면 안 된다. */
  function endDrag(e, cancel) {
    if (!S || !S.drag) { releaseCapture(e); return; }
    if (e && e.pointerId !== undefined && S.dragId !== null && e.pointerId !== S.dragId) return;
    var moved = S.dragMoved, m = S.curM;
    S.drag = false; S.dragId = null; S.dragMoved = false;
    releaseCapture(e);
    if (cancel) { S.curM = 1; return; }
    if (moved) pickScale(m);
  }
  function pointerUp(e) { endDrag(e, false); }
  function pointerCancel(e) { endDrag(e, true); }
  function pointerMove(e) {
    if (screen !== 'play' || !S || S.paused) return;
    var p = canvasPoint(e);
    if (S.drag) {
      /* 끌고 있는 포인터의 움직임만 슬라이더에 반영 — 다른 손가락이 움직여도 슬라이더가 따라오지 않게 */
      if (S.dragId !== null && e.pointerId !== undefined && e.pointerId !== S.dragId) return;
      setSliderM(p.x);
      return;
    }
    var h = hitAt(p.x, p.y);
    if (el.wrap) el.wrap.style.cursor = h ? 'pointer' : 'default';
  }

  function moveFocus(d) {
    if (!S || !S.step) return;
    var n = S.step.type === 'scale' ? D.M_LIST.length : cardsOf(S.step).length;
    if (!n) return;
    S.keyIdx = (S.keyIdx + d + n) % n;
    syncChips();
    SFX.play('move');
  }
  function confirmFocus() {
    if (!S || !S.step) return;
    if (S.step.type === 'scale') pickScale(D.M_LIST[S.keyIdx] || 1);
    else pickOption(S.keyIdx);
  }

  function bindInput() {
    var wrap = el.wrap;
    wrap.addEventListener('pointerdown', pointerDown);
    wrap.addEventListener('pointermove', pointerMove);
    window.addEventListener('pointerup', pointerUp);
    window.addEventListener('pointercancel', pointerCancel);
    /* 캡처를 뺏기거나 잃어도 끌기 상태가 남지 않게 — 전에는 캡처만 풀리면 S.drag가 참으로 남아
       타이머가 멈추고 판을 끝낼 수 없었다 */
    wrap.addEventListener('lostpointercapture', function (e) { if (S && S.drag) endDrag(e, true); });
    /* 길게 눌러 슬라이더를 끌 때 브라우저 메뉴·글자 선택이 끼어들지 않게 */
    wrap.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    if (el.chips) {
      el.chips.addEventListener('contextmenu', function (e) { e.preventDefault(); });
      el.chips.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-act]') : null;
        if (b) { SFX.unlock(); chipAct(b.getAttribute('data-act')); }
      });
    }
    document.addEventListener('keydown', function (e) {
      var k = e.key, lk = k.toLowerCase();
      if (e.repeat && (k === 'Enter' || k === ' ')) { e.preventDefault(); return; }   /* Enter 연타로 답이 제출되지 않게 */
      if (lk === 'm') { toggleSound(); return; }
      /* 도움말 모달이 열려 있으면 다른 화면 키를 먹지 않는다 — Tab은 모달 안에서만 돌고,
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
        if (k === 'Enter' || k === ' ') {
          /* 포커스된 일시정지 버튼('이 스테이지 다시'·'소리 끄기'·'나가기')은 그 버튼이
             눌리게 양보하고, 포커스가 없을 때만 Enter=계속하기로 동작한다 */
          if (focusedControl()) return;
          e.preventDefault();
          if (k === 'Enter') closePause();
        }
        return;
      }
      if (screen === 'title' && k === 'Enter') {
        var aeT = document.activeElement;
        /* 난이도 칩에 포커스가 있으면: 아직 안 고른 단계면 그 단계만 고르고, 이미 고른 단계면 출발한다 */
        if (aeT && aeT.closest && aeT.closest('#diff-pick')) {
          var want = +(aeT.getAttribute('data-level') || el.diff_pick.getAttribute('data-level') || 1);
          e.preventDefault(); SFX.unlock();
          if (want !== level) { setLevel(want); return; }
          openIntro(0);   /* 출발 = 첫 스테이지부터 (이어하기는 startIdx) */
          return;
        }
        if (focusedControl()) return;   /* 포커스된 모드 카드·소리·도움말·기록 지우기 버튼은 그 버튼이 눌리게 */
        e.preventDefault(); SFX.unlock();
        openIntro(0);   /* 출발 = 첫 스테이지부터 (이어하기는 startIdx) */
        return;
      }
      if (screen === 'intro' && k === 'Enter') {
        if (focusedControl()) return;   /* 포커스된 '← 나가기'·'출발' 버튼은 그 버튼이 눌리게 */
        e.preventDefault();
        if (now() - navAt < 320) return;   /* 전환 직후 Enter 연타로 바로 시작하지 않게 */
        newRun('campaign', parseInt(el.btn_intro_go.dataset.idx, 10) || 0);
        return;
      }
      /* 클리어 화면에서 키보드만으로 플레이하면 막혔다 — Enter·Space로 주 버튼(다음 스테이지/수업 리포트)
         포커스된 다른 버튼('수업 리포트'·'아케이드 홈')은 그 버튼이 눌리게 양보한다. */
      if (screen === 'clear' && (k === 'Enter' || k === ' ') && now() - navAt >= 320) {
        if (focusedControl()) return;
        e.preventDefault();
        el.btn_clear_next.click();
        return;
      }
      if (screen !== 'play' || !S || S.paused || !S.step || S.sub.phase !== 'run') return;
      SFX.unlock();   /* 키보드만으로 플레이해도 첫 키 입력에서 오디오 잠금을 해제 */
      /* 화면 전환 직후의 Enter 연타·배너 유예 중 키 입력은 받지 않는다 */
      if (S.readyT > 0 || now() - navAt < 320) { if (k === 'Enter' || k === ' ') e.preventDefault(); return; }
      /* 플레이 중에도 포커스된 버튼(조작 칩·일시정지 버튼)은 Enter·Space를 그 버튼에 양보한다 —
         예전에는 일시정지 버튼에 포커스를 둔 채 Enter를 누르면 답이 제출됐다 */
      if ((k === 'Enter' || k === ' ') && focusedControl()) return;
      var isScale = S.step.type === 'scale';
      if (k === 'ArrowLeft' || k === 'ArrowUp') {
        e.preventDefault();
        if (isScale) {
          if (S.sel.phase !== 'idle') return;
          S.curM = Math.max(0.5, Math.round((S.curM - 0.5) * 10) / 10);
          SFX.play('drag'); syncChips();
        } else moveFocus(-1);
        return;
      }
      if (k === 'ArrowRight' || k === 'ArrowDown') {
        e.preventDefault();
        if (isScale) {
          if (S.sel.phase !== 'idle') return;
          S.curM = Math.min(3, Math.round((S.curM + 0.5) * 10) / 10);
          SFX.play('drag'); syncChips();
        } else moveFocus(1);
        return;
      }
      if (k === 'Enter' || k === ' ') {
        e.preventDefault();
        if (isScale) pickScale(S.curM);
        else confirmFocus();
        return;
      }
      if (k >= '1' && k <= '9') {
        e.preventDefault();
        var i = parseInt(k, 10) - 1;
        if (isScale) { if (D.M_LIST[i]) pickScale(D.M_LIST[i]); }
        else if (cardsOf(S.step)[i]) pickOption(i);
        return;
      }
    });
    el.btn_help_close && el.btn_help_close.addEventListener('click', closeHelp);
    el.btn_how && el.btn_how.addEventListener('click', openHelp);
    el.help && el.help.addEventListener('click', function (e) { if (e.target === el.help) closeHelp(); });
    /* inert 미지원 환경용 가드 — 모달 밖으로 나간 포커스를 모달 안으로 돌려놓는다 */
    document.addEventListener('focusin', function (e) {
      if (el.help && el.help.classList.contains('on') && !el.help.contains(e.target)) { try { el.btn_help_close.focus(); } catch (ef) {} return; }
      if (el.pause && el.pause.classList.contains('on') && !el.pause.contains(e.target)) { try { el.btn_resume.focus(); } catch (ef2) {} }
    });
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
        var left = Math.max(0, Math.min(60, 60 - S.limitT));
        el.hud_time.textContent = Math.ceil(left) + '초';
        el.hud_time.classList.toggle('hot', left < 11);
      } else {
        el.hud_time.textContent = Math.ceil(Math.max(0, S.timeLeft)) + '초';
        el.hud_time.classList.toggle('hot', S.timeLeft < 3.2);
      }
    }
    syncHud();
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
    A.load(function () { });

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
      var on = document.querySelector('.screen.on');
      if (on && on.dataset.screen !== 'clear') return;
      if (el.btn_clear_next.dataset.last === '1') {
        run.elapsedMs = elapsed();
        writeFinalBest(); renderReport(); show('report');
      } else {
        mode = 'campaign';
        /* R9: 스테이지가 바뀌면 앞 구간 누적(elapsedLv)만 priorMs로 이어받고 이번 구간의
           플레이 시간(activeMs)은 0에서 새로 센다 — 클리어 화면 체류는 activeMs에 없다 */
        run.priorMs = savedElapsed();
        run.activeMs = 0; run.elapsedMs = 0;
        run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0;
        startStage(S.stageIdx + 1);
      }
    });
    el.btn_clear_report.addEventListener('click', function () {
      run.elapsedMs = elapsed();
      writeFinalBest(); renderReport(); show('report');
    });
    el.btn_clear_home.addEventListener('click', function () { window.location.href = '../'; });
    el.btn_report_again.addEventListener('click', function () { SFX.unlock(); newRun(run && run.mode ? run.mode : 'campaign', 0); });
    el.btn_report_stage.addEventListener('click', function () { paintTitle(); show('title'); });
    el.btn_report_home.addEventListener('click', function () { window.location.href = '../'; });
    if (el.btn_sound) el.btn_sound.textContent = SFX.enabled() ? '🔊' : '🔇';

    /* 화면 회전·창 크기 변경 직후 캔버스 크기를 몇 프레임에 걸쳐 다시 맞춘다 */
    window.addEventListener('resize', function () {
      if (screen === 'play') relayoutSoon();
      else if (screen === 'title') { sizeTitle(); requestAnimationFrame(sizeTitle); }
    });
    window.addEventListener('orientationchange', function () {
      setTimeout(function () {
        if (screen === 'play') relayoutSoon();
        else if (screen === 'title') sizeTitle();
      }, 180);
    });
    document.addEventListener('visibilitychange', function () {
      lastTs = 0;
      if (document.hidden && screen === 'play' && S && S.phase === 'run' && !S.paused) openPause();
    });
    /* 창을 닫거나 다른 곳으로 떠날 때도 아직 저장하지 않은 오개념은 남긴다 */
    window.addEventListener('pagehide', function () { if (run) flushMisses(); });

    requestAnimationFrame(frame);
  }

  /* 테스트·검수용 최소 상태 훅 (게임 진행에 영향 없음) */
  window.__arcade7 = {
    snap: function () {
      if (!S) return { screen: screen, level: level, save: save };
      return {
        screen: screen, mode: mode, level: level, stage: S.stageIdx, round: S.roundIdx, stepIdx: S.stepIdx,
        kind: S.step ? S.step.type : '', q: S.round ? S.round.q : '',
        solved: S.solved, total: S.totalRounds, planks: S.planks, planksTotal: S.planksTotal,
        energy: S.energy, maxEnergy: S.maxEnergy, score: S.score, combo: S.combo,
        timeLeft: +S.timeLeft.toFixed(2), clock: S.clock, curM: S.curM,
        readyT: S.readyT === undefined ? 0 : +S.readyT.toFixed(2), limitT: +(S.limitT || 0).toFixed(2), drag: !!S.drag,
        dragId: S.dragId === undefined ? null : S.dragId, feverT: S.feverT ? +S.feverT.toFixed(2) : 0,
        phase: S.sub ? S.sub.phase : '', paused: S.paused, wrongs: S.sub ? S.sub.wrongs : 0,
        selPhase: S.sel ? S.sel.phase : '', keyIdx: S.keyIdx, notes: S.notes.slice(),
        boss: S.boss ? { hp: S.boss.hp } : null,
        view: { w: view.w, h: view.h }, board: B,
        step: S.step || null
      };
    },
    answer: function () {
      if (!S || !S.step || S.sub.phase !== 'run') return 'no-step';
      var st = S.step;
      if (st.type === 'scale') { pickScale(st.m); return 'scale-' + st.m; }
      pickOption(okIdxOf(st)); return 'opt-' + okIdxOf(st);
    },
    wrong: function () {
      if (!S || !S.step || S.sub.phase !== 'run') return 'no-step';
      var st = S.step;
      if (st.type === 'scale') {
        var bad = Math.abs(st.m - 1) < 0.01 ? 2 : 1;
        pickScale(bad); return 'scale-' + bad;
      }
      var ok = okIdxOf(st), n = cardsOf(st).length;
      pickOption(ok === 0 ? 1 : 0);
      return 'opt-' + (ok === 0 ? 1 : 0) + '/' + n;
    },
    scale: function (m) { pickScale(m); return m; },
    drag: function (m) { if (S) { S.curM = m; } return S ? S.curM : 0; },
    drop: function () { if (S) { S.dragMoved = true; pointerUp(); } return S ? S.curM : 0; },
    tap: function (x, y) { pointerDown({ clientX: x, clientY: y, pointerType: 'mouse', pointerId: 1 }); pointerUp(); },
    tapEl: function (sel) { var b = document.querySelector(sel); if (b) b.click(); },
    focus: function (d) { moveFocus(d); },
    confirm: function () { confirmFocus(); },
    jump: function (stage, round) { newRun('campaign', stage || 0); if (round) { S.roundIdx = round; startRound(round); } },
    setLevel: function (n, quiet) { setLevel(n, quiet !== false); return level; },
    levelInfo: function () { return levelInfo(); },
    elapsed: function () { return elapsed(); },
    run: function () { return run; },
    sliderPoint: function () {
      var L = A.layout(B, view.tall, 'scale');
      var sb = A.sliderBox(L.fig);
      return { x: sb.x, y: sb.y + sb.h * 0.55, w: sb.w, h: sb.h };
    }
  };

  function startFromQuery() {
    var m = '';
    try { m = (new URLSearchParams(window.location.search).get('mode') || '').toLowerCase(); } catch (e) { m = ''; }
    if (m === 'ta' || m === 'timeattack') newRun('timeattack', 0);
    else if (m === 'endless') newRun('endless', 0);
    else if (m === 'challenge') newRun('challenge', 0);
    var s = '';
    try { s = new URLSearchParams(window.location.search).get('stage') || ''; } catch (e2) { s = ''; }
    if (s && mode === 'campaign') { var n = parseInt(s, 10); if (n >= 1 && n <= stageList().length) openIntro(n - 1); }
  }
  function bootAll() { boot(); startFromQuery(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAll);
  else bootAll();
})();
