/* ==========================================================================
   arcade/g2/unit4-system/js/engine.js — 「가감법 해독 관제소 · 교점 봉인」 엔진
   중2 수학 Ⅳ단원 · 연립일차방정식
   · 스케일: 레일의 식 카드를 ×2·×3으로 복제해 계수를 맞춘다 (시그니처)
   · 소거: 두 레일 사이 + / − 마디를 눌러 겹치고 한 문자를 증발시킨다
   · 대입: y = 2x 카드를 다른 식의 y 슬롯에 밀어 넣는다
   · 봉인: 남은 해를 교점 그래프에 찍는다
   · 모드: 수업(캠페인 5스테이지 17문항, 1단계 쉬움 16문항) · 60초 타임어택 · 무한 · 챌린지 · 기록실
   · 난이도: 타이틀에서 1단계(쉬움, 기본) / 2단계(도전, 기존) 잠금 없이 선택(중2 1단원과 같은 .dp-chip)
   ========================================================================== */
(function () {
  'use strict';

  var D = window.SYS, A = window.Art4, SFX = window.SFX4;
  var C_INK = '#22314a', C_SOFT = '#4f6484', C_DIM = '#7d8da6';
  var KEY = 'arcade.g2.4.system-solver.save';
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
    'report-mount', 'report-cert', 'report-best', 'record-ribbon', 'btn-report-again', 'btn-report-stage',
    'btn-report-home', 'records-mount', 'btn-records-back', 'btn-records-campaign', 'btn-records-ta',
    'btn-records-clear', 'diff-pick', 'diff-note', 'hud-lv', 'help-level', 'fact-total'].forEach(function (k) { el[k.replace(/-/g, '_')] = $(k); });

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
  var seqCounter = 0;   /* 실행(run)을 넘어서도 겹치지 않는 스텝 일련번호 — 이전 판의 지연 콜백을 막는다 */
  var navAt = 0;        /* 화면이 바뀐 시각 — 전환 직후 Enter 연타로 답이 제출되지 않게 */
  /* 60초 타임어택 시작 유예 — 시작하자마자 60초가 깎이면 화면 전환·스테이지 배너·
     첫 문제를 읽는 동안 1초 넘게 손해를 본다. 형제 단원과 같은 1.55초(모션 줄이기 0.95초),
     유예 동안에는 60초로 보이고 시계는 멈춰 있다. */
  var TA_GRACE = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 0.95 : 1.55;
  /* 스테이지 배너가 떠 있는 동안(2초) 첫 스텝의 제한 시간과 입력을 멈춰 둔다 —
     배너에 가린 채 첫 문제의 시간이 흘러가거나 손이 먼저 가 답이 나가던 것을 막는다. */
  var BANNER_GRACE = 1.9;

  /* ------------------------------------------------------------------ save */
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
  /* 수업 모드 최고 기록도 1단계·2단계 따로 — 1단계(제한 시간 1.5배·레일 한 칸 더)에서
     만든 점수가 2단계 '수업 모드 최고'를 덮어쓰지 않게. */
  function lvKey() { return level === 2 ? '2' : '1'; }
  function curBest() { return (save.bestLv && save.bestLv[lvKey()]) || {}; }
  function otherBest() { return (save.bestLv && save.bestLv[lvKey() === '1' ? '2' : '1']) || {}; }
  function curStageBest() { return (save.stageBestLv && save.stageBestLv[lvKey()]) || {}; }
  /* 단계별 진행 — 1단계에서 3스테이지까지 깼어도 2단계는 자기 위치부터 이어서 시작한다 */
  function savedStageFor(lv) {
    var n = parseInt(save.stageBy && save.stageBy[lv], 10) || 0;
    return Math.max(0, Math.min(D.STAGES.length, n));
  }
  function savedClearedFor(lv) { return !!(save.clearedBy && save.clearedBy[lv]); }
  function resumeIdx() { var n = savedStageFor(level); return n >= D.STAGES.length ? 0 : n; }
  /* 손상된 저장값 방어 — 문자열·숫자·배열이 객체 자리에 들어와도 기록실·저장이 멈추지 않게.
     R4에서 확인한 것: stageBestLv[1]이 숫자이면 stageClear의 sbLv[idx]=에서 TypeError로
     클리어(다음 스테이지·저장)가 통째로 멈췄고, misses가 문자열이면 오답 뒤 writeFinalBest의
     save.misses[k]+=가 TypeError로 기록·진행 저장이 모두 멈췄다. */
  function plainObj(v) { return (v && typeof v === 'object' && !Array.isArray(v)) ? v : null; }
  /* [R9] 손상 저장값 상한 — 점수 9,999,999·문항/오개념 9,999·누적 시간 6시간(ms).
     예전 999,999 상한은 정상 기록 9,999,999까지 999,999로 깎아 버렸다. */
  var NUM_CAP = 9999999, COUNT_CAP = 9999, MISS_CAP = 9999, ELAPSED_CAP = 21600000;
  /* [R9] 저장값은 자기 키(hasOwnProperty)만 읽는다 — '__proto__'·'constructor'·'hasOwnProperty'·
     'toString'·'valueOf' 열쇠가 프로토타입에서 새거나 기록·오개념으로 들어오지 않게 */
  function own(o, k) { return !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k); }
  /* 숫자로 읽히는 값(유한한 숫자·숫자 문자열)만 수로 본다 — true/배열/객체/'12abc'/1e21의 parseInt=1 같은 오독을 막는다 */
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
  function num0(v) { return capInt(v, NUM_CAP); }
  function acc01(v) { var n = numOf(v); return (n === n && n > 0) ? Math.min(1, n) : 0; }
  /* 등급은 S/A/B/C 넷만 인정 — 손상된 저장값의 태그 문자열('<img')이나 다른 글자는 버린다 */
  function cleanGrade(v) { return (typeof v === 'string' && /^[SABC]$/.test(v)) ? v : ''; }
  function cleanBest(v) {
    var o = plainObj(v); if (!o) return {};
    var sc = capInt(own(o, 'score') ? o.score : NaN, NUM_CAP); if (!sc) return {};
    return { score: sc, grade: cleanGrade(own(o, 'grade') ? o.grade : ''), accuracy: acc01(own(o, 'accuracy') ? o.accuracy : 0) };
  }
  function cleanStageBest(v) {
    var o = plainObj(v), out = {}; if (!o) return out;
    Object.keys(o).forEach(function (k) {
      if (!/^\d+$/.test(k) || +k >= D.STAGES.length) return;
      var b = cleanBest(o[k]);
      if (b.score) out[k] = { score: b.score, grade: b.grade };
    });
    return out;
  }
  /* 타임어택 기록 — 0점 완주도 첫 기록으로 남으므로 score:0(자기 키 존재)을 버리지 않는다.
     음수·문자 점수는 손상값으로 보고 기록 자체를 버린다 */
  function cleanTa(v) {
    var o = plainObj(v); if (!o) return {};
    var sc = numOf(own(o, 'score') ? o.score : NaN);
    if (!(sc >= 0)) return {};
    sc = Math.min(NUM_CAP, Math.floor(sc));
    return {
      score: sc,
      grade: sc > 0 ? cleanGrade(own(o, 'grade') ? o.grade : '') : '',
      accuracy: acc01(own(o, 'accuracy') ? o.accuracy : 0),
      solved: capInt(own(o, 'solved') ? o.solved : 0, COUNT_CAP)
    };
  }
  /* 무한·챌린지 기록 — 0점도 첫 기록으로 남는 모드라 score:0을 살린다(음수·문자는 버림) */
  function cleanModeScore(v) {
    var o = plainObj(v); if (!o) return {};
    var sc = numOf(own(o, 'score') ? o.score : NaN);
    if (!(sc >= 0)) return {};
    return { score: Math.min(NUM_CAP, Math.floor(sc)), solved: capInt(own(o, 'solved') ? o.solved : 0, COUNT_CAP) };
  }
  function cleanMisses(v) {
    var o = plainObj(v), out = {}; if (!o) return out;
    Object.keys(o).forEach(function (k) {
      /* 아는 오개념 코드만, 양의 정수만 남긴다 — 모르는 코드·문자열·음수·__proto__·constructor·
         hasOwnProperty·toString·valueOf 차단 */
      if (!Object.prototype.hasOwnProperty.call(D.CODES, k)) return;
      var n = capInt(o[k], MISS_CAP);
      if (n) out[k] = n;
    });
    return out;
  }
  function loadSave() {
    /* 저장된 원문을 그대로 읽어 파싱한다 — 깨진 JSON·문자열·배열도 '손상'으로 알아채 즉시 다시 쓴다.
       위험한 열쇠(__proto__·constructor·prototype)는 clone으로 한 번 씻어 내고, 정제 결과는
       아래에서 자기 키만 읽어(own) 새 객체로 만든다. */
    var rawStr = null;
    try { rawStr = window.localStorage.getItem(KEY); } catch (e0) { rawStr = null; }
    var rawOrig = null;
    if (rawStr) { try { rawOrig = JSON.parse(rawStr); } catch (e1) { rawOrig = null; } }
    var raw = window.ArcadeSave.clone(rawOrig);
    save = defaultSave();
    if (plainObj(raw)) {
      save.version = SAVE_VERSION;
      save.level = (own(raw, 'level') && raw.level === 2) ? 2 : 1;
      save.levelPicked = own(raw, 'levelPicked') && raw.levelPicked === true;   /* 문자열 'yes' 같은 참 같은 값은 2단계 선택으로 치지 않는다 */
      var lvRaw = save.level;
      var stageByRaw = (own(raw, 'stageBy') && plainObj(raw.stageBy)) ? raw.stageBy : null;
      var clearedByRaw = (own(raw, 'clearedBy') && plainObj(raw.clearedBy)) ? raw.clearedBy : null;
      var stageBy = {}, clearedBy = {};
      /* 옛 저장(단계 구분 없음)은 그때 골라 둔 단계의 진행으로 옮긴다 */
      var rawStage = Math.min(D.STAGES.length, capInt(own(raw, 'stage') ? raw.stage : 0, D.STAGES.length));
      if (!stageByRaw && rawStage > 0) stageBy[lvRaw] = rawStage;
      if (!clearedByRaw && own(raw, 'cleared') && raw.cleared === true) clearedBy[lvRaw] = true;
      ['1', '2'].forEach(function (k) {
        stageBy[k] = Math.max(0, Math.min(D.STAGES.length, (stageByRaw && own(stageByRaw, k)) ? capInt(stageByRaw[k], D.STAGES.length) : (stageBy[k] || 0)));
        clearedBy[k] = (clearedBy[k] === true) || !!(clearedByRaw && own(clearedByRaw, k) && clearedByRaw[k] === true);
        /* 완주 표시가 있으면 진행도도 5/5로 맞춘다 — '진행 2/5 (완주)'처럼 어긋나 보이지 않게 */
        if (clearedBy[k]) stageBy[k] = D.STAGES.length;
        /* 반대로 진행도가 5/5면 완주로 본다 — 옛·손상 저장이 clearedBy 없이 stageBy만 5여도
           '진행 5/5 (완주)'·완주 표시와 리포트 문구가 어긋나지 않게 */
        if (stageBy[k] >= D.STAGES.length) clearedBy[k] = true;
      });
      save.stageBy = stageBy; save.clearedBy = clearedBy;
      save.plays = capInt(own(raw, 'plays') ? raw.plays : 0, 999999);
      var bestLvRaw = (own(raw, 'bestLv') && plainObj(raw.bestLv)) ? raw.bestLv : null;
      var sbLvRaw = (own(raw, 'stageBestLv') && plainObj(raw.stageBestLv)) ? raw.stageBestLv : null;
      if (bestLvRaw) {
        ['1', '2'].forEach(function (k) {
          save.bestLv[k] = cleanBest(own(bestLvRaw, k) ? bestLvRaw[k] : null);
          save.stageBestLv[k] = cleanStageBest((sbLvRaw && own(sbLvRaw, k)) ? sbLvRaw[k] : null);
        });
      } else {
        /* 예전 세이브(난이도 구분 없는 best·stageBest)는 그때 골라 둔 단계의 기록으로 옮긴다 */
        var k0 = (save.levelPicked && save.level === 2) ? '2' : '1';
        save.bestLv[k0] = cleanBest(own(raw, 'best') ? raw.best : null);
        save.stageBestLv[k0] = cleanStageBest(own(raw, 'stageBest') ? raw.stageBest : null);
      }
      var taRaw = (own(raw, 'ta') && plainObj(raw.ta)) ? raw.ta : ((own(raw, 'timeattack') && plainObj(raw.timeattack)) ? raw.timeattack : null);
      save.ta = cleanTa(taRaw);
      save.endless = cleanModeScore(own(raw, 'endless') ? raw.endless : null);
      save.challenge = cleanModeScore(own(raw, 'challenge') ? raw.challenge : null);
      save.misses = cleanMisses(own(raw, 'misses') ? raw.misses : null);
      var elRaw = (own(raw, 'elapsedLv') && plainObj(raw.elapsedLv)) ? raw.elapsedLv : null;
      save.elapsedLv = {
        1: elRaw ? capInt(own(elRaw, '1') ? elRaw['1'] : 0, ELAPSED_CAP) : 0,
        2: elRaw ? capInt(own(elRaw, '2') ? elRaw['2'] : 0, ELAPSED_CAP) : 0
      };
      /* 마지막 저장 시각은 전체 ISO 형식만 보관 — 숫자·태그 문자열이 기록실에 남지 않게 */
      save.updatedAt = (own(raw, 'updatedAt') && typeof raw.updatedAt === 'string' && raw.updatedAt.length <= 40 &&
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/.test(raw.updatedAt)) ? raw.updatedAt : '';
    }
    /* 기본은 1단계(쉬움) — 타이틀에서 2단계를 직접 고른 기록(levelPicked)이 있을 때만 2단계로 기억한다. */
    level = (save.levelPicked && save.level === 2) ? 2 : 1;
    syncSummary();
    /* [R9] 정제 결과가 저장된 원문과 다르면(상한 넘은 점수·프로토타입 열쇠·낡은 형식·깨진 JSON·
       배열·문자열) 로드 즉시 다시 써 둔다 — 화면만 정리되고 저장소에는 손상값이 남던 것.
       정상 저장은 키 순서와 무관하게 같으므로 다시 쓰지 않는다(updatedAt 유지) */
    if (rawStr !== null && (rawOrig === null || typeof rawOrig !== 'object' || Array.isArray(rawOrig) || stableStr(rawOrig) !== stableStr(save))) writeSave();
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
    /* [R9] 단계별 칸을 항상 '1'·'2' 두 키로 맞춰 둔다 — 저장된 값과 로드 뒤 정제 결과가
       같은 모양이어야 정상 저장을 다시 쓰지 않는다(재기록 없음) */
    save.stageBy = save.stageBy || {}; save.clearedBy = save.clearedBy || {};
    ['1', '2'].forEach(function (k) {
      if (!own(save.stageBy, k)) save.stageBy[k] = 0;
      if (!own(save.clearedBy, k)) save.clearedBy[k] = false;
    });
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
     제한 시간은 1.5배, 레일은 한 칸 더, 보스는 4문항이다.
     2단계(도전)는 원본 STAGES·생성 풀·제한 시간·보스 5문항 그대로(기존 난이도). */
  function levelInfo() { return D.levelInfo(level); }
  function stageList() { return D.stagesFor ? D.stagesFor(level) : D.STAGES; }

  /* ------------------------------------------------------------------ util */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function stripTags(s) { return String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); }
  function now() { return Date.now(); }
  /* [R9] 판에 실제로 플레이한 시간만 센다 — 일시정지·클리어 화면·인트로 체류는 update()가
     돌지 않아 activeMs에 들어가지 않는다. 이어하기로 돌아온 판은 앞서 깬 구간의 누적
     (priorMs = save.elapsedLv)을 물려받는다 */
  function elapsed() {
    if (!run) return 0;
    return Math.min(ELAPSED_CAP, Math.round((run.priorMs || 0) + (run.activeMs || 0) * 1000));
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
    syncModalInert();   /* 화면을 옮기며 모달이 함께 닫히면 배경 잠금도 푼다 */
    if (name === 'play') layout();
    else document.body.classList.remove('fever');
    /* [R9] 타이틀로 돌아올 때 미리보기 캔버스를 다시 잰다 — 숨은 동안의 sizeTitle은 건너뛰므로
       (320×320 덮어쓰기 방지) 화면이 보이기 시작한 이 순간이 재계산 자리다 */
    if (name === 'title') sizeTitle();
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

  /* 스텝·판이 바뀌면 이전 타이머가 새 스텝을 넘기지 못하게 한다 */
  function later(fn, ms) {
    var seq = S ? S.seq : -1;
    function fire() {
      if (!S || S.seq !== seq) return;
      if (S.phase !== 'run') return;          /* 판이 끝난 뒤(타임어택 종료 등)에는 다음 스텝을 넘기지 않는다 */
      if (S.sub && S.sub.phase !== 'run') return;
      if (S.paused) { setTimeout(fire, 140); return; }   /* 일시정지 중에는 판정·진행도 멈춘다 */
      fn();
    }
    setTimeout(fire, ms);
  }

  /* ---------------------------------------------------------------- 레이아웃 */
  function sizeTitle() {
    if (!el.cv_title) return;
    /* [R9] 타이틀이 아닌 화면에 있거나 상자가 숨은(0) 상태에서는 미리보기 캔버스를 다시 잡지
       않는다 — 전에는 숨은 상자를 320×320으로 읽어, 플레이 중 레이아웃이 바뀔 때마다
       타이틀 캔버스가 320×320으로 덮어씌워졌고 타이틀로 돌아오면 찌그러졌다 */
    if (screen !== 'title') return;
    var box = el.cv_title.parentNode.getBoundingClientRect();
    var w = Math.round(box.width), h = Math.round(box.height);
    if (w <= 0 || h <= 0) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    el.cv_title.width = Math.round(w * dpr);
    el.cv_title.height = Math.round(h * dpr);
    tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    el.cv_title._w = w; el.cv_title._h = h;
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
    /* 모바일 풀블리드: 600px 이하 세로 화면에서는 캔버스가 좌우 여백·흰 액자 없이
       화면 폭을 그대로 꽉 채우고, 높이는 cabinet의 남은 세로 공간을 모두 쓴다.
       종전 0.575 고정 비율은 360×640에서 폭 277px(76.9%)로 줄고 360×740·390×844
       에서도 좌우 여백과 5~6px 흰 테두리가 남았다. park.css 풀블리드 규칙과 같은 기준.
       768 태블릿·PC 와이드(1280×720·1920×945) 레이아웃은 그대로 두고, 가로로
       눕힌 휴대폰은 9:16 세로 띠 대신 와이드 틀로 그린다. */
    var fullBleed = vw <= 600 && vh >= vw;
    var cw = Math.max(300, el.cabinet.clientWidth || 360);
    var w, h, asp;
    if (fullBleed) {
      /* CSS(@media ≤600px 세로)에서 cabinet 패딩·화면 좌우 패딩이 0이므로
         cabinet의 client 크기가 곧 화면에 꽉 찬 캔버스 크기다 */
      w = Math.floor(el.cabinet.clientWidth || vw);
      var cabH = el.cabinet.clientHeight;
      if (!cabH || cabH < 120) {
        /* 아직 화면이 열리기 전(숨김 상태)이면 남은 높이로 어림한다 */
        var shFallback = shell ? shell.clientHeight : 0;
        if (shFallback < 200) shFallback = vh - 20;
        var usedFb = (hudEl ? hudEl.offsetHeight : 44) + (headEl ? headEl.offsetHeight : 46) +
          (ctlEl ? ctlEl.offsetHeight : 18) + 26;
        cabH = Math.max(220, shFallback - usedFb);
      }
      h = Math.floor(cabH);
      asp = w / h;
    } else {
      var shellH = shell ? shell.clientHeight : 0;
      if (shellH < 200) shellH = window.innerHeight - 20;
      var used = (hudEl ? hudEl.offsetHeight : 44) + (headEl ? headEl.offsetHeight : 46) +
        (ctlEl ? ctlEl.offsetHeight : 18) + 26;
      /* 실제로 남은 cabinet 높이를 우선 쓴다 — 화면이 열린 뒤에는 cabinet이 flex로
         남은 공간을 정확히 알고 있고, 어림값(shell - used)은 낮은 가로에서 실제보다
         4~40px 커서 캔버스가 칸 밖으로 삐져나왔다(844×390: 캔버스 300px vs cabinet 216px).
         흰 액자 테두리(8px)가 HUD·조작 줄을 침범하지 않게 8px만 덜어 둔다. */
      var ch = shellH - used;
      var cabReal = el.cabinet ? el.cabinet.clientHeight : 0;
      if (cabReal > 80) ch = cabReal - 8;
      ch = Math.max(60, ch);
      /* 가로로 눕힌 작은 화면(740×420·844×390·667×375)은 세로 0.575 틀과 300px 최소
         높이 때문에 캔버스가 cabinet 밖으로 삐져나와 프롬프트·칩을 덮었다 — 비율을
         화면에 맞추고 최소 높이는 들어갈 수 있는 높이(ch)를 넘지 않는 선에서만 지킨다 */
      var land = vw > vh && vh <= 520;
      var wideLand = vw >= 640 && vw > vh * 1.3;
      if (vw >= 1024) asp = clamp(cw / ch, 1.26, 1.72);
      else if (wideLand) asp = clamp(cw / ch, 1.26, 1.90);
      else if (vw >= 768) asp = (cw / ch > 1.15) ? 1.40 : 0.82;
      else if (vw > vh && vh < 500) asp = (cw / ch > 1.15) ? 1.40 : 0.82;
      else asp = land ? clamp(cw / ch, 1.10, 1.80) : 0.575;
      w = Math.min(cw, vw - 8); h = w / asp;
      if (h > ch) { h = ch; w = h * asp; }
      w = Math.round(w); h = Math.round(h);
      if (h > ch) h = Math.max(100, Math.floor(ch));
      if (w > cw) w = Math.max(160, Math.floor(cw));
      w = Math.max(160, w);
    }
    el.wrap.style.width = w + 'px';
    el.wrap.style.height = h + 'px';
    el.wrap.style.maxWidth = '100%';

    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var pxW = Math.round(w * dpr), pxH = Math.round(h * dpr);
    /* 크기가 그대로면 캔버스를 다시 잡지 않는다(다시 잡으면 캔버스가 지워져 한 프레임 깜빡임) */
    if (el.cv.width !== pxW) el.cv.width = pxW;
    if (el.cv.height !== pxH) el.cv.height = pxH;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view.w = w; view.h = h; view.dpr = dpr; view.tall = h > w * 1.08;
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
      mode: m, startAt: now(), pauseMs: 0, pauseStart: 0, priorMs: priorMs, activeMs: 0, stageBaseMs: 0, stages: [], misses: {},
      attempts: 0, correct: 0, firstTry: 0, total: 0, cleared: false, carry: 0, elapsedMs: 0, newRecord: false,
      maxCombo: 0,  /* 판 전체 최고 콤보 — 캠페인은 스테이지마다 S.maxCombo가 0으로 시작해 리포트에 마지막 스테이지 콤보만 남던 것 */
      missMark: {}  /* 이미 save.misses에 넣은 몫 — flushMisses()가 차이만 더한다 */
    };
    save.plays = (save.plays || 0) + 1;
    writeSave();
    startStage(stageIdx || 0);
  }

  function startStage(idx) {
    var list = stageList();
    var st = list[clamp(idx, 0, list.length - 1)];
    var energy = level === 1 ? 5 : 4;
    if (mode === 'endless') energy = 3;
    else if (mode === 'challenge') energy = 1;
    else if (mode === 'timeattack') energy = 0;
    if (mode === 'campaign' && st.boss) energy = level === 1 ? 6 : 5;
    /* 캠페인: 이 스테이지에 들어올 때의 판 최고 콤보를 기억해 둔다 —
       '이 스테이지 다시'로 되돌릴 때 이번에 실패한 판의 콤보가 섞이지 않게. */
    if (run && mode === 'campaign') run.stageEntryMaxCombo = run.maxCombo || 0;
    /* '이 스테이지 다시'로 버릴 때 되돌릴 이 스테이지 시작 시점의 플레이 시간 */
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
      solved: 0, totalRounds: mode === 'campaign' ? st.rounds.length : 0,
      shake: 0, flash: 0, flashColor: '#ffd166',
      sub: { phase: 'run', wrongs: 0, doneT: 0 },
      stageStats: { attempts: 0, correct: 0, firstTry: 0, total: 0, misses: {} },
      timeLeft: 0, clock: 0, limitT: mode === 'timeattack' ? -TA_GRACE : 0, readyT: 0,
      graceStep: true, roundWrong: false, roundRevealed: false, roundCounted: false,
      hit: [], dust: [], texts: [],
      e1: null, e2: null, notes: [],
      pair: null, dial: null, joint: null, slotPick: null, cursor: null, seal: null, plates: null,
      erase: 0, twist: 0, worldFlip: 0, seq: 0, scaled: null,
      boss: mode === 'campaign' && st.boss ? { hp: st.rounds.length, max: st.rounds.length, hit: 0, line: energy, maxLine: Math.max(energy, 1) } : null,
      chipsSig: ''
    };
    layout();
    /* 새 스테이지·새 판은 피버 0부터 — 피버 중에 '이 스테이지 다시'·'처음부터 다시'를 누르면
       새 S의 feverT는 0인데 body.fever 금빛 테두리가 지워지지 않고 남았다 */
    document.body.classList.remove('fever');
    show('play');
    if (el.feed) el.feed.className = 'feed';
    syncHud(); syncSide(); syncChips();
    if (mode === 'campaign') startRound(0);
    else nextGenerated();
    showBanner(mode === 'timeattack' ? Math.round(TA_GRACE * 1000) : 2000);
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
    if (mode === 'endless') return '무한 해독';
    return '챌린지 해독';
  }
  function stageBadge() {
    if (mode === 'campaign') return curStage().badge;
    if (mode === 'timeattack') return '⏱';
    if (mode === 'endless') return '∞';
    return '★';
  }
  function showBanner(ms) {
    if (!el.stage_banner) return;
    el.stage_banner.innerHTML = '<b>' + esc(stageBadge()) + '</b><span>' + esc(stageName()) + '</span>';
    el.stage_banner.classList.remove('on');
    void el.stage_banner.offsetWidth;
    el.stage_banner.classList.add('on');
    clearTimeout(showBanner._t);
    /* 타임어택은 준비 유예(TA_GRACE)가 끝나는 순간 배너도 함께 걷는다 —
       배너가 아직 떠 있는데 입력이 먼저 풀리던 0.45초 틈을 없앤다 */
    showBanner._t = setTimeout(function () { el.stage_banner.classList.remove('on'); }, ms || 2000);
  }

  /* -------------------------------------------------------------- 라운드/스텝 */
  function setPrompt(html) { el.prompt.innerHTML = html || ''; }

  /* 선택지·카드 순서를 섞는다 — 정답이 늘 1번 자리에 고정돼 있으면 위치만 외워 고를 수 있다.
     원본 문제(D.STAGES)는 그대로 두고, 이번 판에 쓰는 스텝 사본(배열)만 새로 섞는다. */
  function shuffledArr(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function prepRound(r) {
    if (!r || !r.steps) return r;
    var steps = r.steps.map(function (st) {
      var c = {};
      Object.keys(st).forEach(function (k) { c[k] = st[k]; });
      if (st.type === 'pair' && st.cards && st.cards.length > 1) {
        var okCard = st.cards[st.ok];
        c.cards = shuffledArr(st.cards.slice());
        c.ok = c.cards.indexOf(okCard);
      } else if ((st.type === 'card' || st.type === 'scale') && st.opts && st.opts.length > 1) {
        c.opts = shuffledArr(st.opts.slice());   /* ok 표시는 선택지 객체에 붙어 있어 순서와 무관 */
      }
      return c;
    });
    return { q: r.q, sys: r.sys, steps: steps };
  }

  function startRound(i) {
    S.roundIdx = i;
    S.round = prepRound(S.rounds[i]);
    if (!S.round) return;
    S.stepIdx = 0;
    S.sub = { phase: 'run', wrongs: 0, doneT: 0 };
    S.roundWrong = false; S.roundRevealed = false; S.roundCounted = false;
    S.dust = []; S.texts = []; S.notes = []; S.scaled = null;
    S.e1 = { a: S.round.sys.e1.a, b: S.round.sys.e1.b, c: S.round.sys.e1.c };
    S.e2 = { a: S.round.sys.e2.a, b: S.round.sys.e2.b, c: S.round.sys.e2.c };
    beginStep();
  }

  function clockFor(step) {
    var t = step.type;
    var base;
    if (mode === 'timeattack') {
      base = t === 'pair' ? 8 : t === 'card' ? 9 : t === 'scale' ? 8.4 : t === 'elim' ? 8 : t === 'sub' ? 8.4 : 11;
    } else if (mode === 'challenge') {
      base = t === 'pair' ? 8 : t === 'card' ? 9 : t === 'scale' ? 8.4 : t === 'elim' ? 8 : t === 'sub' ? 8.4 : 11;
    } else if (mode === 'endless') {
      var d = Math.floor(S.solved / 3) * 0.4;
      base = Math.max(4.8, (t === 'pair' ? 10 : t === 'card' ? 11 : t === 'scale' ? 10 : t === 'elim' ? 9.4 : t === 'sub' ? 10 : 13) - d);
    } else {
      base = t === 'pair' ? 12 : t === 'card' ? 14 : t === 'scale' ? 12 : t === 'elim' ? 11 : t === 'sub' ? 12 : 16;
    }
    /* 1단계(쉬움)는 제한 시간을 1.5배로 넉넉하게 — 2단계는 기존 그대로 */
    if (level === 1) base = Math.round(base * 1.5 * 10) / 10;
    return base;
  }

  function beginStep() {
    S.step = S.round.steps[S.stepIdx] || S.round.steps[0];
    S.seq = ++seqCounter;
    S.sub.timedOut = false;
    /* 스텝마다 오답 횟수를 새로 센다 — 예전에는 라운드 안 이전 스텝의 오답이 남아
       다음 스텝에서 한 번만 틀려도 정답이 공개됐다. 라운드 전체 첫 시도 여부는
       S.roundWrong이 따로 기억한다. */
    S.sub.wrongs = 0;
    var st = S.step;
    S.clock = clockFor(st);
    S.timeLeft = S.clock;
    /* 첫 스텝은 시작 유예 동안 준비 — 스테이지 배너에 가리는 동안 스텝
       제한 시간이 줄지 않게(타임어택은 60초 시계와 맞물려 TA_GRACE, 나머지는 배너 길이).
       이후 스텝은 짧은 준비(0.4초). */
    S.readyT = S.graceStep ? (S.mode === 'timeattack' ? TA_GRACE : BANNER_GRACE) : 0.4;
    S.graceStep = false;
    S.sub.phase = 'run';
    S.hit = []; S.erase = 0; S.twist = 0;
    S.pair = null; S.dial = null; S.joint = null; S.slotPick = null; S.cursor = null; S.seal = null; S.plates = null;

    if (st.type === 'pair') {
      S.pair = { pick: -1, phase: 'idle', lamps: [null, null], lampIdx: 0, t: 0, okIdx: st.ok };
      setPrompt(st.ask || '두 식을 동시에 만족하는 순서쌍을 고르세요');
    } else if (st.type === 'card') {
      S.plates = { pick: -1, phase: 'idle', okIdx: idxOfOk(st.opts), lamps: null };
      setPrompt(st.ask || '판정 카드를 고르세요');
    } else if (st.type === 'scale') {
      S.dial = { pick: -1, phase: 'idle', okIdx: idxOfOk(st.opts) };
      setPrompt('레일 ' + (st.target === 1 ? '①' : '②') + ' 카드를 복제해 <b>' + st.hi + '</b>의 계수를 맞추세요');
    } else if (st.type === 'elim') {
      S.joint = { pick: -1, phase: 'idle', okIdx: st.op === '+' ? 0 : 1 };
      setPrompt(st.ask || '두 레일을 겹칠 마디를 고르세요 — <b>+ 더하기</b> 또는 <b>− 빼기</b>');
    } else if (st.type === 'sub') {
      S.slotPick = { v: '', phase: 'idle' };
      setPrompt('<b>' + st.card + '</b> 카드를 ' + (st.slots ? '② ' : '') + '식의 어느 자리에 넣을까요?');
    } else if (st.type === 'point') {
      var rng = st.range || [0, 6];
      var mid = Math.round((rng[0] + rng[1]) / 2);
      var cx = mid, cy = mid;
      if (cx === st.x && cy === st.y) cx = clamp(cx + 1, rng[0], rng[1]);
      S.cursor = { x: cx, y: cy };
      S.seal = { phase: 'idle', t: 0 };
      setPrompt('남은 해를 <b>교점</b>에 찍어 봉인하세요');
    }
    syncHud(); syncSide(); syncChips();
    if (screen === 'play') {
      requestAnimationFrame(layout);
      /* 상태 칩·하트 수처럼 동기화 직후에 높이가 정해지는 DOM을 반영해 한 번 더 맞춘다 */
      setTimeout(function () { if (screen === 'play') layout(); }, 160);
    }
  }

  function idxOfOk(opts) {
    for (var i = 0; i < opts.length; i++) if (opts[i].ok) return i;
    return 0;
  }

  function nextGenerated() {
    var lv = Math.min(2, Math.floor(S.solved / 3));
    var r = D.genRound(lv, level === 1);
    S.rounds.push(r);
    S.roundIdx = S.rounds.length - 1;
    S.round = prepRound(r);
    S.stepIdx = 0;
    S.sub = { phase: 'run', wrongs: 0, doneT: 0 };
    S.roundWrong = false; S.roundRevealed = false; S.roundCounted = false;
    S.dust = []; S.texts = []; S.notes = []; S.scaled = null;
    S.e1 = { a: r.sys.e1.a, b: r.sys.e1.b, c: r.sys.e1.c };
    S.e2 = { a: r.sys.e2.a, b: r.sys.e2.b, c: r.sys.e2.c };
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

  /* 라운드 한 문항을 집계한다 — multi-step 라운드는 마지막 스텝이 끝날 때 딱 한 번.
     solved=true  이면 학생이 끝까지 맞힌 라운드, false 이면 정답이 공개된(틀린) 라운드.
     정답이 공개된 스텝이 하나라도 있는 라운드는 맞힌 라운드·첫 시도 정답으로 세지 않는다.
     오답 시도(attempts)는 addMiss에서 이미 셌다(이중 집계 금지). */
  function countRound(solved) {
    if (!S || S.roundCounted) return;
    S.roundCounted = true;
    S.stageStats.total++;
    if (run) run.total++;
    if (solved) {
      S.stageStats.correct++;
      S.stageStats.attempts += 1;
      if (!S.roundWrong) S.stageStats.firstTry++;
      if (run) {
        run.correct++; run.attempts += 1;
        if (!S.roundWrong) run.firstTry++;
      }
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
    S.sub.doneT = 0.9;
    /* 앞 스텝에서 정답이 공개된 라운드(revealAndAdvance)는 맞힌 라운드로 세지 않고
       문항 수만 한 번 더한다. 이미 집계한 라운드는 다시 세지 않는다. */
    if (!S.roundRevealed) S.solved++;
    countRound(!S.roundRevealed);
    syncHud(); syncSide();
  }

  function nextRound() {
    if (mode !== 'campaign') {
      if (mode === 'endless' || mode === 'challenge') S.stageIdx = Math.min(4, Math.floor(S.solved / 3));
      if (mode === 'challenge' && S.solved >= 15) { endRun(); return; }
      nextGenerated();
      return;
    }
    var nxt = S.roundIdx + 1;
    if (nxt >= S.rounds.length) { stageClear(); return; }
    startRound(nxt);
  }

  /* ------------------------------------------------------------------ 판정 */
  function addMiss(code, title, note) {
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
    renderFeed('bad', title, note, D.CODES[code] ? D.CODES[code].label : '');
    SFX.play('wrong');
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
        toast('레일 재가동 — 칸 2');
        renderHearts();
      } else if (mode === 'endless' || mode === 'challenge') {
        later(function () { endRun('line'); }, 700);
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
    if (run) run.maxCombo = Math.max(run.maxCombo || 0, S.combo);
    if (S.combo >= 3 && S.feverT <= 0) triggerFever();
    S.flash = 0.28; S.flashColor = '#c9f7ff';
    bumpPill();
    /* 사이드 패널('이번 판 기록' 점수·최고 콤보)도 점수가 바뀐 그 순간 맞춘다 —
       전에는 다음 스텝 beginStep까지 0.6초 넘게 HUD와 다른 옛 숫자가 남았다 */
    syncSide();
  }

  /* --------------------------------------------------------------- 순서쌍 판정 */
  function pairCheck(pair) {
    var a = S.round.sys.e1.a * pair.x + S.round.sys.e1.b * pair.y === S.round.sys.e1.c;
    var b = S.round.sys.e2.a * pair.x + S.round.sys.e2.b * pair.y === S.round.sys.e2.c;
    return [a, b];
  }
  function commitPair(i) {
    if (!S || !S.step || S.step.type !== 'pair' || S.sub.phase !== 'run') return;
    /* 카드 수 밖의 번호(2장뿐인데 키 '3' 등)는 무시 — 예전에는 undefined 카드로 판정하다
       pairCheck에서 TypeError가 나 판 전체가 멈췄다 */
    if (!S.step.cards || !S.step.cards[i]) return;
    if (S.pair.phase !== 'idle') return;
    S.pair.pick = i;
    S.pair.phase = 'run';
    S.pair.t = 0;
    S.pair.lampIdx = 0;
    S.pair.lamps = [null, null];
    SFX.play('slide');
  }
  function resolvePair() {
    var st = S.step, i = S.pair.pick;
    var card = st.cards[i];
    var chk = pairCheck(card);
    if (i === st.ok) {
      S.pair.phase = 'ok';
      S.pair.lamps = chk;
      goodScore(110, 9);
      SFX.play('seal');
      renderFeed('good', '두 램프 모두 통과 — ' + D.fmtPair(card.x, card.y), st.note || '', '');
      later(nextStep, 620);
    } else {
      S.pair.phase = 'bad';
      S.pair.lamps = chk;
      addMiss(st.code || 'pair-order', '한 램프가 막혔어요',
        (st.note || '') + (st.steps ? '  ' + st.steps : ''));
      later(function () {
        if (S.sub.wrongs >= 2) revealAndAdvance(st);
        else { S.pair.phase = 'idle'; S.pair.pick = -1; S.pair.lamps = [null, null]; S.timeLeft = Math.max(4, S.clock * 0.6); }
      }, 1000);
    }
  }

  /* --------------------------------------------------------------- 스케일 판정 */
  function pickMult(i) {
    if (!S || !S.step || S.step.type !== 'scale' || S.sub.phase !== 'run') return;
    if (S.dial.phase !== 'idle') return;
    var st = S.step;
    if (!st.opts || !st.opts[i]) return;
    var opt = st.opts[i];
    S.dial.pick = i;
    if (opt.ok) {
      S.dial.phase = 'ok';
      var tgt = st.target === 1 ? S.e1 : S.e2;
      tgt.a *= opt.m; tgt.b *= opt.m; tgt.c *= opt.m;
      S.scaled = { idx: st.target, mult: opt.m };
      addScore(20);
      syncSide();   /* 사이드 패널 점수도 바로 맞춘다 */
      S.erase = 0.5;
      SFX.play('clack');
      renderFeed('good', '딸깍 — ' + (st.target === 1 ? '①' : '②') + ' ×' + opt.m + ' 복제',
        st.note || '', '');
      later(nextStep, 620);
    } else {
      S.dial.phase = 'bad';
      S.twist = 0.7;
      addMiss(st.code || 'coefficient-not-matched', '계수가 어긋나 레일이 비틀렸어요',
        (opt.m === 1 ? '복제하지 않으면 계수가 맞지 않아요. ' : '') + (st.note || '') + (st.steps ? '  ' + st.steps : ''));
      later(function () {
        if (S.sub.wrongs >= 2) revealAndAdvance(st);
        else { S.dial.phase = 'idle'; S.dial.pick = -1; S.timeLeft = Math.max(5, S.clock * 0.62); }
      }, 1000);
    }
  }

  /* --------------------------------------------------------------- 소거 판정 */
  function pickJoint(i) {
    if (!S || !S.step || S.step.type !== 'elim' || S.sub.phase !== 'run') return;
    if (S.joint.phase !== 'idle') return;
    var st = S.step;
    S.joint.pick = i;
    if (i === S.joint.okIdx) {
      S.joint.phase = 'ok';
      addScore(30);
      syncSide();   /* 사이드 패널 점수도 바로 맞춘다 */
      S.erase = 0.9;
      spawnDust();
      SFX.play('erase');
      if (st.solved && st.solved.indexOf('÷') === 0) S.notes.push(st.result);
      else S.notes.push(st.result + (st.solved && st.solved !== st.result ? ' → ' + st.solved : ''));
      if (st.solved && st.solved.indexOf('÷') === 0) S.notes.push(st.solved);
      later(function () { SFX.play('clack'); }, 320);
      renderFeed('good', '소거 성공 — ' + st.result, (st.note || '') + (st.steps ? '  ' + st.steps : ''), '');
      later(nextStep, 920);
    } else {
      S.joint.phase = 'bad';
      S.twist = 0.7;
      var code = st.code || 'sign-add-sub';
      addMiss(code, '레일이 겹치지 않았어요',
        (st.code === 'coefficient-not-matched' ? '계수를 맞춰야 소거돼요. ' : '') + (st.note || '') + (st.steps ? '  ' + st.steps : ''));
      later(function () {
        if (S.sub.wrongs >= 2) revealAndAdvance(st);
        else { S.joint.phase = 'idle'; S.joint.pick = -1; S.timeLeft = Math.max(4.6, S.clock * 0.62); }
      }, 1000);
    }
  }
  function spawnDust() {
    if (!S) return;
    var b = B;
    var y = b.y + b.h * 0.5;
    for (var i = 0; i < 26; i++) {
      S.dust.push({
        x: b.x + b.w * (0.16 + Math.random() * 0.68),
        y: y + (Math.random() - 0.5) * b.h * 0.10,
        vx: (Math.random() - 0.5) * 60,
        vy: -20 - Math.random() * 60,
        r: 1.4 + Math.random() * 2.6,
        t: 0, dur: 0.55 + Math.random() * 0.4
      });
    }
  }

  /* ----------------------------------------------------------------- 대입 판정 */
  function pickSlot(v) {
    if (!S || !S.step || S.step.type !== 'sub' || S.sub.phase !== 'run') return;
    if (S.slotPick.phase !== 'idle') return;
    var st = S.step;
    S.slotPick.v = v;
    if (v === st.var) {
      S.slotPick.phase = 'ok';
      addScore(30);
      syncSide();   /* 사이드 패널 점수도 바로 맞춘다 */
      SFX.play('slide');
      later(function () { SFX.play('clack'); }, 260);
      S.notes.push(st.result);
      if (st.simplified) S.notes.push(st.simplified);
      renderFeed('good', st.card + ' 카드를 ' + st.var + ' 자리에 넣었어요', (st.note || '') + (st.steps ? '  ' + st.steps : ''), '');
      later(nextStep, 900);
    } else {
      S.slotPick.phase = 'bad';
      S.twist = 0.6;
      addMiss(st.code || 'substitute-miss', v + ' 자리에 넣으면 정리가 안 돼요',
        (st.card.indexOf('y =') === 0 ? '이 카드는 y를 x로 바꾸는 카드예요. y 자리에 넣어요. ' : '') + (st.note || ''));
      later(function () {
        if (S.sub.wrongs >= 2) revealAndAdvance(st);
        else { S.slotPick.phase = 'idle'; S.slotPick.v = ''; S.timeLeft = Math.max(5, S.clock * 0.62); }
      }, 1000);
    }
  }

  /* ----------------------------------------------------------------- 교점 판정 */
  function moveCursor(dx, dy) {
    if (!S || !S.step || S.step.type !== 'point' || S.sub.phase !== 'run' || S.seal.phase !== 'idle') return;
    var rng = S.step.range || [0, 6];
    S.cursor.x = clamp(S.cursor.x + dx, rng[0], rng[1]);
    S.cursor.y = clamp(S.cursor.y + dy, rng[0], rng[1]);
    SFX.play('move');
  }
  function setCursor(x, y) {
    if (!S || !S.cursor) return;
    var rng = S.step.range || [0, 6];
    var nx = clamp(Math.round(x), rng[0], rng[1]);
    var ny = clamp(Math.round(y), rng[0], rng[1]);
    var same = (nx === S.cursor.x && ny === S.cursor.y);
    S.cursor.x = nx; S.cursor.y = ny;
    SFX.play('move');
    if (same) sealPoint();
  }
  function sealPoint() {
    if (!S || !S.step || S.step.type !== 'point' || S.sub.phase !== 'run' || S.seal.phase !== 'idle') return;
    var st = S.step;
    var ok = (S.cursor.x === st.x && S.cursor.y === st.y);
    if (ok) {
      S.seal.phase = 'ok';
      S.seal.t = 0;
      addScore(140);
      S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
      if (run) run.maxCombo = Math.max(run.maxCombo || 0, S.combo);
      if (S.combo >= 3 && S.feverT <= 0) triggerFever();
      S.flash = 0.3; S.flashColor = '#ffe9a8';
      SFX.play('seal');
      bumpPill();
      syncSide();   /* 사이드 패널 점수·최고 콤보도 바로 맞춘다 */
      renderFeed('good', '교점 봉인 — ' + D.fmtPair(st.x, st.y), (st.note || '') + (st.steps ? '  ' + st.steps : ''), '');
      later(nextStep, 760);
    } else {
      S.seal.phase = 'bad';
      S.seal.t = 0;
      var swapped = (S.cursor.x === st.y && S.cursor.y === st.x);
      addMiss(swapped ? 'pair-order' : (st.code || 'pair-order'),
        swapped ? 'x와 y를 바꿔 찍었어요' : '교점이 아니에요',
        swapped ? '순서쌍은 (x, y) 순서예요. 가로가 x, 세로가 y.' : ('두 직선이 만나는 곳을 찍어야 해요. ' + (st.note || '')));
      later(function () {
        if (S.sub.wrongs >= 2) revealAndAdvance(st);
        else { S.seal.phase = 'idle'; S.timeLeft = Math.max(6, S.clock * 0.62); }
      }, 900);
    }
  }

  /* --------------------------------------------------------------- 판정 카드 */
  function pickPlate(i) {
    if (!S || !S.step || S.step.type !== 'card' || S.sub.phase !== 'run') return;
    var st = S.step;
    if (!st.opts || !st.opts[i]) return;   /* 선택지 수 밖의 번호는 무시 */
    if (S.plates.phase !== 'idle') return;
    S.plates.pick = i;
    if (i === S.plates.okIdx) {
      S.plates.phase = 'ok';
      goodScore(120, 9);
      SFX.play('seal');
      renderFeed('good', '판정 통과 — ' + stripTags(st.opts[i].label), (st.note || '') + (st.steps ? '  ' + st.steps : ''), '');
      later(nextStep, 620);
    } else {
      S.plates.phase = 'bad';
      addMiss(st.opts[i].code || 'one-eq-only', '판정이 반대예요',
        (st.note || '') + (st.steps ? '  ' + st.steps : ''));
      later(function () {
        if (S.sub.wrongs >= 2) revealAndAdvance(st);
        else { S.plates.phase = 'idle'; S.plates.pick = -1; S.timeLeft = Math.max(5, S.clock * 0.6); }
      }, 1000);
    }
  }

  function hintOf(step) {
    if (!step) return '';
    if (step.type === 'pair') {
      var c = step.cards[step.ok];
      return '정답은 ' + D.fmtPair(c.x, c.y) + '. ' + (step.steps || '');
    }
    if (step.type === 'card') {
      return '정답은 ' + stripTags(step.opts[idxOfOk(step.opts)].label) + '. ' + (step.steps || '');
    }
    if (step.type === 'scale') return (step.steps || '');
    if (step.type === 'elim') {
      /* '÷5 → x + y = 6' 처럼 solved 가 나눔 단계면 ' → ÷5 → …' 이중 화살표가 되지 않게
         pickJoint 의 해독 노트와 같은 모양으로 이어 적는다 */
      if (step.solved && step.solved.indexOf('÷') === 0) return (step.result || '') + '  ' + step.solved;
      return (step.result || '') + (step.solved && step.solved !== step.result ? ' → ' + step.solved : '');
    }
    if (step.type === 'sub') return (step.result || '') + (step.simplified ? ' → ' + step.simplified : '');
    return '교점은 ' + D.fmtPair(step.x, step.y) + '. ' + (step.steps || '');
  }

  function revealAndAdvance(step) {
    if (!S || S.sub.phase !== 'run') return;
    S.sub.phase = 'done';
    S.sub.doneT = 1.6;
    S.roundRevealed = true;
    /* 문항 수·보스 체력은 라운드의 마지막 스텝에서 한 번만 센다 —
       앞 스텝에서 정답이 공개돼도 라운드는 다음 스텝으로 이어지므로 거기서 세면
       마지막 스텝의 roundSolved와 두 번 세게 된다. 마지막 스텝이 공개로 끝나면
       roundSolved가 불리지 않으므로 여기서 라운드를 닫는다. */
    if (S.stepIdx + 1 >= S.round.steps.length) countRound(false);
    /* 정답을 화면에 남긴다 */
    if (step.type === 'point') { S.cursor.x = step.x; S.cursor.y = step.y; S.seal.phase = 'ok'; }
    if (step.type === 'pair') {
      /* 두 번 틀렸을 때도 맞는 카드를 초록 두 램프로 보여 준다(전에는 틀린 카드만 빨갛게 남았다) */
      S.pair.phase = 'ok'; S.pair.pick = step.ok; S.pair.lamps = pairCheck(step.cards[step.ok]);
    }
    if (step.type === 'sub') { S.slotPick.phase = 'ok'; S.slotPick.v = step.var; }
    if (step.type === 'scale') {
      var o = step.opts[idxOfOk(step.opts)];
      var tgt = step.target === 1 ? S.e1 : S.e2;
      if (tgt && o) { tgt.a *= o.m; tgt.b *= o.m; tgt.c *= o.m; S.scaled = { idx: step.target, mult: o.m }; }
    }
    if (step.type === 'elim') {
      if (step.solved && step.solved.indexOf('÷') === 0) { S.notes.push(step.result); S.notes.push(step.solved); }
      else S.notes.push(step.result + (step.solved && step.solved !== step.result ? ' → ' + step.solved : ''));
    }
    if (step.type === 'sub') { S.notes.push(step.result); if (step.simplified) S.notes.push(step.simplified); }
    renderFeed('good', '정답 확인', hintOf(step), '');
    syncHud(); syncSide();
  }

  /* ------------------------------------------------------------------ 업데이트 */
  function stepPhase() {
    if (!S) return '';
    if (!S.step) return '';
    if (S.step.type === 'pair') return S.pair ? S.pair.phase : '';
    if (S.step.type === 'card') return S.plates ? S.plates.phase : '';
    if (S.step.type === 'scale') return S.dial ? S.dial.phase : '';
    if (S.step.type === 'elim') return S.joint ? S.joint.phase : '';
    if (S.step.type === 'sub') return S.slotPick ? S.slotPick.phase : '';
    return S.seal ? S.seal.phase : '';
  }

  function update(dt) {
    if (!S || S.paused) return;
    /* 타임어택 60초는 판정 애니메이션·다음 스텝 준비 시간에도 흐른다(일시정지 제외).
       limitT는 -TA_GRACE에서 시작해 0이 될 때부터 60초가 실제로 줄어든다. */
    if (mode === 'timeattack' && S.phase === 'run') {
      S.limitT += dt;
      if (S.limitT >= 60) { endRun('time'); return; }
    }
    S.t += dt;
    if (S.feverT > 0) { S.feverT -= dt; if (S.feverT <= 0) document.body.classList.remove('fever'); }
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 1.7);
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 1.9);
    if (S.worldFlip > 0) S.worldFlip = Math.max(0, S.worldFlip - dt * 1.4);
    if (S.erase > 0) S.erase = Math.max(0, S.erase - dt * 1.6);
    if (S.twist > 0) S.twist = Math.max(0, S.twist - dt * 1.5);
    if (S.boss && S.boss.hit > 0) S.boss.hit = Math.max(0, S.boss.hit - dt * 2);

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
    /* [R9] 실제 플레이 시간 누적 — 타임어택 시작 유예(limitT<0)는 세지 않는다 */
    if (run && !(mode === 'timeattack' && S.limitT < 0)) run.activeMs = (run.activeMs || 0) + dt;

    var ph = stepPhase();
    if (ph === 'run' || ph === 'ok' || ph === 'bad') {
      /* 판정 애니메이션 진행 */
      if (S.step.type === 'pair' && S.pair.phase === 'run') {
        S.pair.t += dt;
        if (S.pair.t > 0.34 && S.pair.lamps[0] === null) {
          var chk = pairCheck(S.step.cards[S.pair.pick]);
          S.pair.lamps[0] = chk[0];
          SFX.play('tick');
        }
        if (S.pair.t > 0.72 && S.pair.lamps[1] === null) {
          var chk2 = pairCheck(S.step.cards[S.pair.pick]);
          S.pair.lamps[1] = chk2[1];
          SFX.play('tick');
        }
        if (S.pair.t > 0.95) resolvePair();
      }
      if (S.seal && S.seal.phase === 'bad') S.seal.t += dt;
      /* pass/bad 는 setTimeout 으로 다음으로 넘어간다 */
      return;
    }

    S.timeLeft -= dt;
    if (S.timeLeft <= 0) {
      S.timeLeft = 0;
      if (!S.sub.timedOut) { S.sub.timedOut = true; timeOut(); }   /* 한 스텝의 시간 초과는 한 번만 */
    }
  }

  function timeOut() {
    var step = S.step;
    if (S.sub.phase !== 'run') return;
    addMiss('time-out', '시간 초과 — 레일이 멈췄어요', hintOf(step));
    if (step.type === 'pair') { S.pair.phase = 'bad'; S.pair.lamps = pairCheck(step.cards[S.pair.pick >= 0 ? S.pair.pick : 0]); }
    if (step.type === 'point') S.seal.phase = 'bad';
    /* 시간 초과 뒤 0.9초 정답 공개 동안에도 카드·마디·슬롯이 idle로 남아 입력을 받던 문제 —
       pair·point처럼 'bad'로 잠가 정답이 뒤늦게 처리(정답 집계 + 오답 집계)되지 않게 한다. */
    if (step.type === 'card') S.plates.phase = 'bad';
    if (step.type === 'scale') S.dial.phase = 'bad';
    if (step.type === 'elim') S.joint.phase = 'bad';
    if (step.type === 'sub') S.slotPick.phase = 'bad';
    later(function () { revealAndAdvance(step); }, 900);
  }

  /* ------------------------------------------------------------------ 렌더
     배경(사진+베일)과 보드(+그림자)는 매 프레임 같은 그림이다. 큰 shadowBlur와
     배경 이미지 합성이 1920×945 캔버스에서 60fps를 44fps까지 떨어뜨려
     (실측: shadowBlur만 끄면 60fps) 오프스크린에 한 번 구워 두고 drawImage로 복사한다.
     크기·보드 위치·보스 유무·이미지 로드 상태가 바뀌면 다시 굽는다. */
  var layerCache = { bg: null, board: null };
  function layerCanvas(w, h, dpr) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * dpr)); c.height = Math.max(1, Math.round(h * dpr));
    return c;
  }
  function blitLayer(cv, ctx2) {
    var m = ctx2.getTransform ? ctx2.getTransform() : null;
    var dx = m ? Math.round(m.e) : 0, dy = m ? Math.round(m.f) : 0;
    ctx2.save();
    ctx2.setTransform(1, 0, 0, 1, 0, 0);
    ctx2.drawImage(cv, dx, dy);
    ctx2.restore();
  }
  function drawBackdropCached(t) {
    var imgReady = (A.IMG && A.IMG.loaded) || 0;
    var key = [view.w, view.h, view.dpr, view.tall ? 1 : 0, imgReady].join('|');
    if (!layerCache.bg || layerCache.bg.key !== key) {
      var cv = layerCanvas(view.w, view.h, view.dpr);
      var c2 = cv.getContext('2d');
      c2.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
      A.drawBackdrop(c2, view.w, view.h, view.tall, 0, { motes: false });
      layerCache.bg = { key: key, cv: cv };
    }
    blitLayer(layerCache.bg.cv, ctx);
    if (A.drawMotes) A.drawMotes(ctx, view.w, view.h, view.tall, t || 0);
  }
  function drawBoardCached(bb) {
    var key = [view.w, view.h, view.dpr, Math.round(bb.x), Math.round(bb.y), Math.round(bb.w), Math.round(bb.h)].join('|');
    if (!layerCache.board || layerCache.board.key !== key) {
      var cv = layerCanvas(view.w, view.h, view.dpr);
      var c2 = cv.getContext('2d');
      c2.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
      A.drawBoard(c2, bb, {});
      layerCache.board = { key: key, cv: cv };
    }
    blitLayer(layerCache.board.cv, ctx);
  }

  function render() {
    var w = view.w, h = view.h;
    drawBackdropCached(S ? S.t : 0);
    if (!S) return;
    ctx.save();
    if (S.shake > 0 && S.sub.phase !== 'done') {
      var m = S.shake * 7;
      ctx.translate(Math.sin(S.t * 70) * m, Math.cos(S.t * 63) * m * 0.6);
    }
    var bb = B;
    if (S.boss) {
      var sh = clamp(B.h * 0.098, 40, 62);
      bb = { x: B.x, y: B.y + sh + 4, w: B.w, h: B.h - sh - 4 };
    }
    drawBoardCached(bb);
    S.hit = [];

    var kind = S.step ? S.step.type : 'pair';
    var L = A.layout(bb, view.tall, kind);
    if (S.boss) {
      var strip = { x: B.x + B.w * 0.012, y: B.y + B.h * 0.006, w: B.w * 0.976, h: clamp(B.h * 0.096, 40, 60) };
      A.drawBossStrip(ctx, strip, S.boss, S.t);
    } else {
      A.deckHeader(ctx, bb, 'RAIL CONTROL · DECK ' + stageBadge(),
        mode === 'timeattack' ? Math.ceil(Math.max(0, Math.min(60, 60 - S.limitT))) + 's' : Math.ceil(Math.max(0, S.timeLeft)) + 's');
    }
    if (!S.step) { ctx.restore(); return; }

    /* 문제 카드 — 식이 그대로 있는 문항은 중괄호 시스템으로, 문장 문항은 글로.
       '두 수의 합이 10, 차가 4' 처럼 쉼표가 들어간 문장 문항을 식 문항으로 잘못 보고
       답인 연립방정식을 카드에 그대로 띄우던 것 정정 — 한글이 있거나 대입법(한 식이 이미
       풀린 꼴) 문항이면 원래 문장 그대로 보여 준다. */
    var qTxt = S.round.q || '';
    var qHasHangul = /[가-힣]/.test(qTxt);
    var qHasSub = false;
    for (var qi = 0; qi < S.round.steps.length; qi++) if (S.round.steps[qi].type === 'sub') { qHasSub = true; break; }
    var sysMode = L.sys && (kind === 'card' || kind === 'point') && qTxt.indexOf(',') >= 0 && !qHasHangul && !qHasSub;
    if (sysMode) {
      A.drawProblemCard(ctx, L.sys, '', { tag: 'SYSTEM' });
      A.drawSystem(ctx, { x: L.sys.x + 8, y: L.sys.y + 4, w: L.sys.w - 16, h: L.sys.h - 8 }, S.round.sys, { max: 26 });
    } else if (L.sys) {
      A.drawProblemCard(ctx, L.sys, S.round.q, { tag: kind === 'point' ? 'SEAL THE CROSSING' : 'SYSTEM' });
    }

    if (kind === 'pair') renderPairStep(L);
    else if (kind === 'card') renderCardStep(L);
    else if (kind === 'scale' || kind === 'elim' || kind === 'sub') renderRailStep(L);
    else renderPointStep(L);

    A.drawDust(ctx, S.dust, S.t);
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
      ctx.fillStyle = 'rgba(24,42,66,.10)';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  /* ① 순서쌍 검문 */
  function renderPairStep(L) {
    var st = S.step, t = S.t;
    /* 두 레일이 식을 들고 있다 */
    for (var i = 0; i < 2; i++) {
      var eq = i === 0 ? S.round.sys.e1 : S.round.sys.e2;
      A.drawRail(ctx, L.rails[i], eq, { state: 'idle', t: t });
    }
    var slH = L.rails[1].y - (L.rails[0].y + L.rails[0].h);
    A.drawSlotLine(ctx, { x: L.rails[0].x + L.rails[0].w * 0.05, y: L.rails[0].y + L.rails[0].h, w: L.rails[0].w * 0.9, h: slH }, { label: '검문 램프' });
    var eqs = [S.round.sys.e1, S.round.sys.e2];

    if (S.pair.phase === 'idle') {
      for (var j = 0; j < st.cards.length; j++) {
        var r = L.pairCards[j] || L.pairCards[0];
        A.drawPairCard(ctx, { x: r.x, y: r.y, w: r.w, h: r.h, idx: j }, st.cards[j], {
          state: 'idle', t: t, lamps: null, key: String(j + 1), eqs: eqs, hits: S.hit
        });
      }
      /* 안내 문구는 둘째 레일과 카드 사이에 들어갈 자리가 있을 때만 — 낮은 가로에서
         레일 밑선과 카드 윗선에 겹쳐 잘리던 것 */
      var capRoom = L.pairCards[0].y - (L.rails[1].y + L.rails[1].h);
      if (capRoom >= 15) A.mtx(ctx, '두 램프가 모두 ✓ 인 카드가 해예요', L.rest.x + L.rest.w / 2, L.pairCards[0].y - 6, Math.min(9.5, capRoom - 5), '#a8b6c8', 700, 'center');
    } else {
      var wide = {
        x: L.pairCards[0].x, y: L.pairCards[0].y,
        w: L.pairCards[1].x + L.pairCards[1].w - L.pairCards[0].x, h: L.pairCards[0].h, idx: 0
      };
      A.drawPairCard(ctx, wide, st.cards[S.pair.pick >= 0 ? S.pair.pick : 0], {
        state: S.pair.phase === 'ok' ? 'ok' : 'bad', t: t, lamps: S.pair.lamps, eqs: eqs
      });
    }
  }

  /* ② 판정 카드 */
  function renderCardStep(L) {
    var st = S.step;
    /* 순서쌍이 함께 제시된 문항은 레일 위에 카드를 올려 둔다.
       높은 화면은 84~112px, 낮은 가로는 46px까지 줄여 선택지 판(two plates)이 같이 읽힐 자리를
       남긴다(640×360·667×375). 캔버스가 아주 낮아(568×320) 판 카드를 올릴 자리가 없으면
       판 카드는 생략하고 선택지 판이 높이를 모두 쓰게 한다 — 문제 문장은 위 프롬프트에 있다. */
    var showPair = !!(st.pairShown && L.rest.h >= 108);
    var pairH = showPair ? Math.max(46, Math.min(112, L.rest.h * 0.34)) : 0;
    if (showPair) {
      var pc = { x: L.rest.x + L.rest.w * 0.18, y: L.rest.y + 2, w: L.rest.w * 0.64, h: pairH, idx: 0 };
      var evaluated = S.plates.phase !== 'idle';
      A.drawPairCard(ctx, pc, st.pairShown, {
        state: evaluated ? (S.plates.phase === 'ok' ? 'ok' : 'bad') : 'idle',
        lamps: evaluated ? pairCheck(st.pairShown) : [null, null],
        eqs: [S.round.sys.e1, S.round.sys.e2]
      });
    }
    var y0 = showPair ? L.rest.y + pairH + Math.min(8, Math.max(4, L.rest.h * 0.05)) : L.rest.y;
    var avail = L.rest.y + L.rest.h - y0;
    var n = st.opts.length;
    var gap = Math.min(9, avail * 0.05);
    var ph = Math.min((avail - gap * (n - 1)) / n, 78);
    var tot = n * ph + gap * (n - 1);
    var startY = y0 + Math.max(0, (avail - tot) / 2);
    for (var i = 0; i < n; i++) {
      var r = { x: L.rest.x + L.rest.w * 0.02, y: startY + i * (ph + gap), w: L.rest.w * 0.96, h: ph };
      var state = 'idle';
      if (S.plates.pick === i) state = S.plates.phase === 'ok' ? 'ok' : (S.plates.phase === 'bad' ? 'bad' : 'idle');
      if (S.plates.phase !== 'idle' && i === S.plates.okIdx) state = 'ok';
      A.drawPlate(ctx, r, stripTags(st.opts[i].label), { state: state, i: i, key: String(i + 1), hits: S.hit });
    }
  }

  /* ③ 이중 레일 — 스케일 · 소거 · 대입 */
  function renderRailStep(L) {
    var st = S.step, t = S.t;
    var twist = S.twist > 0 ? Math.sin(S.twist * 34) * S.twist * 6 : 0;
    var rails = L.rails;
    ctx.save();
    if (twist) ctx.translate(twist * 0.3, 0);

    var r1 = rails[0], r2 = rails[1];
    var hi1 = (st.type === 'scale' && st.target === 1) ? st.hi : '';
    var hi2 = (st.type === 'scale' && st.target === 2) ? st.hi : '';
    var state1 = st.type === 'scale' && st.target === 1 && S.dial.phase === 'ok' ? 'ok' : 'idle';
    var state2 = st.type === 'scale' && st.target === 2 && S.dial.phase === 'ok' ? 'ok' : 'idle';
    A.drawRail(ctx, r1, S.e1, {
      state: state1, t: t, hiVar: hi1 || (st.type === 'elim' ? st.hi : ''), hi: hi1,
      scaleBadge: badgeFor(0), label: st.type === 'sub' ? st.card : ''
    });
    ctx.save();
    if (twist) ctx.translate(-twist * 0.55, 0);
    if (st.type === 'sub') {
      A.drawSubRail(ctx, r2, S.e2, {
        state: S.slotPick.phase === 'ok' ? 'ok' : (S.slotPick.phase === 'bad' ? 'bad' : 'idle'),
        t: t, var: st.var, card: null, topLimit: 0, hits: S.hit
      });
    } else {
      A.drawRail(ctx, r2, S.e2, {
        state: state2, t: t, hiVar: hi2 || (st.type === 'elim' ? st.hi : ''), hi: hi2,
        scaleBadge: badgeFor(1)
      });
    }
    ctx.restore();
    ctx.restore();

    /* 소거 슬롯 */
    var result = null, good = false, zero = false;
    if (st.type === 'elim' && S.joint.phase !== 'idle') {
      result = S.joint.phase === 'ok' ? st.result : null;
      good = S.joint.phase === 'ok';
      zero = !!st.zero;
      if (result) {
        drawStrike(r1, r2, S.erase);
      }
    }
    A.drawSlotLine(ctx, L.slot, { result: result, good: good, zero: zero, label: st.type === 'sub' ? '대입 슬롯' : undefined });

    /* 안내 + 조작 — 두 번 틀려 정답을 보여 줄 때는 맞는 마디·다이얼도 초록으로 표시 */
    var revealed = S.sub.phase === 'done';
    if (st.type === 'scale') {
      A.drawDial(ctx, L.tool, { opts: st.opts, pick: S.dial.pick, okPick: S.dial.okIdx, reveal: revealed, hits: S.hit, t: t });
    } else if (st.type === 'elim') {
      A.drawJoint(ctx, L.tool, { pick: S.joint.pick, okPick: S.joint.okIdx, reveal: revealed, hits: S.hit });
    } else {
      /* 대입 — 슬롯 안내 */
      var box = L.tool;
      ctx.save();
      ctx.fillStyle = 'rgba(255,253,244,.96)';
      ctx.strokeStyle = 'rgba(255,214,120,.95)';
      ctx.lineWidth = 1.6;
      A.rr(ctx, box.x, box.y, box.w, box.h, 12);
      ctx.fill(); ctx.stroke();
      var fs = Math.min(box.h * 0.30, box.w * 0.06, 14);
      A.txt(ctx, '카드가 정의하는 문자 자리에 넣으세요', box.x + box.w / 2, box.y + box.h * 0.36, fs, C_SOFT, 800, 'center');
      A.mtx(ctx, st.card.length > 12 ? st.card : (st.card + '  →  ?'), box.x + box.w / 2, box.y + box.h * 0.70, Math.min(box.h * 0.34, 18), '#8a6100', 900, 'center');
      ctx.restore();
    }

    /* 해독 노트 */
    if (L.notes && L.notes.on) A.drawNotePanel(ctx, L.notes, S.notes.slice(-2), { t: t });
  }

  function badgeFor(railIdx) {
    var idx = railIdx === 0 ? 1 : 2;
    if (!S || !S.scaled || S.scaled.idx !== idx) return '';
    return '×' + S.scaled.mult;
  }

  function drawStrike(r1, r2, k) {
    if (!k) return;
    ctx.save();
    ctx.globalAlpha = Math.min(1, k * 1.6);
    ctx.strokeStyle = 'rgba(226,87,111,.75)';
    ctx.lineWidth = 2.4;
    var y1 = r1.y + r1.h * 0.5, y2 = r2.y + r2.h * 0.5;
    ctx.beginPath();
    ctx.moveTo(r1.x + r1.w * 0.16, y1 + 4);
    ctx.lineTo(r1.x + r1.w * 0.86, y1 - 4);
    ctx.moveTo(r2.x + r2.w * 0.16, y2 + 4);
    ctx.lineTo(r2.x + r2.w * 0.86, y2 - 4);
    ctx.stroke();
    ctx.restore();
  }

  /* ④ 교점 봉인 */
  function renderPointStep(L) {
    var st = S.step, t = S.t;
    if (S.notes.length) A.drawNotes(ctx, L.notes, S.notes.slice(-2), { t: t });
    var g = A.drawGraph(ctx, L.graph, {
      range: st.range || [0, 6], t: t, sys: S.round.sys,
      cursor: S.cursor, sealState: S.seal.phase,
      solved: S.seal.phase === 'ok' || (S.sub.phase === 'done'), answer: { x: st.x, y: st.y },
      lineGlow: S.seal.phase === 'ok',
      hits: S.hit
    });
    S._graph = g;
    /* 좌표 확인 판 — 그래프 아래 남는 띄에 */
    var below = L.rest.y + L.rest.h - (L.graph.y + L.graph.h);
    if (below > 52 && S.cursor) {
      var pr = {
        x: L.rest.x + L.rest.w * 0.10, y: L.graph.y + L.graph.h + 6,
        w: L.rest.w * 0.80, h: Math.min(46, below - 14)
      };
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,.94)';
      ctx.strokeStyle = S.seal.phase === 'bad' ? 'rgba(226,87,111,.75)' : 'rgba(255,214,120,.9)';
      ctx.lineWidth = 1.5;
      A.rr(ctx, pr.x, pr.y, pr.w, pr.h, 10);
      ctx.fill(); ctx.stroke();
      ctx.restore();
      var fs = Math.min(13, pr.h * 0.42);
      A.mtx(ctx, '가로 x = ' + S.cursor.x + '   ·   세로 y = ' + S.cursor.y,
        pr.x + pr.w / 2, pr.y + pr.h * 0.42, fs, C_INK, 900, 'center');
      A.txt(ctx, '같은 자리를 다시 탭하면 봉인  ·  봉인 버튼 · Enter',
        pr.x + pr.w / 2, pr.y + pr.h * 0.80, Math.min(9.5, pr.h * 0.26), '#8b9bb0', 700, 'center');
    } else {
      var hintY = L.rest.y + L.rest.h - 4;
      if (hintY > L.graph.y + L.graph.h + 8) {
        A.txt(ctx, '그래프를 탭해 옮기고, 같은 자리를 다시 탭하면 봉인  ·  방향키 + Enter', L.rest.x + L.rest.w / 2, hintY, 10, '#8b9bb0', 700, 'center');
      }
    }
  }

  /* ------------------------------------------------------------------ HUD */
  function syncHud() {
    if (!el.hud_badge || !S) return;
    el.hud_badge.textContent = stageBadge();
    el.hud_name.textContent = stageName();
    if (el.hud_time) el.hud_time.classList.add('on');
    syncClockText();
    if (el.boss_tag) el.boss_tag.classList.remove('on');
    el.hud_dots.innerHTML = D.STAGES.map(function (s, i) {
      var on = mode === 'campaign' && i <= S.stageIdx;
      return '<i class="' + (on ? 'on' : '') + '"></i>';
    }).join('');
    if (el.res_kills) el.res_kills.textContent = S.solved + (mode === 'campaign' ? '/' + S.totalRounds : '');
    if (el.res_combo) el.res_combo.textContent = S.combo;
    if (el.hud_score) el.hud_score.textContent = S.score;
    renderHearts();
    syncTimer();
  }
  /* HUD 시계 글자 — 스테이지가 시작될 때 바로 맞춘다(초기 HTML '12'가 잠깐 보이던 깜빡임 방지).
     타임어택은 시작 유예 동안 60초로 고정하고 60 아래로만 내려가게 한다. */
  function syncClockText() {
    if (!S || !el.hud_time) return;
    if (mode === 'timeattack') {
      var left = Math.max(0, Math.min(60, 60 - S.limitT));
      el.hud_time.textContent = Math.ceil(left) + '초';
      el.hud_time.classList.toggle('hot', left < 11);
    } else {
      el.hud_time.textContent = Math.ceil(Math.max(0, S.timeLeft)) + '초';
      el.hud_time.classList.toggle('hot', S.timeLeft < 3.2);
    }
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

  function syncSide() {
    if (!el.side_guide_stage || !S) return;
    var st = curStage();
    el.side_guide_stage.textContent = (mode === 'campaign' ? st.badge + ' ' + st.name : stageName());
    var round = S.round;
    el.side_guide.innerHTML =
      '<div class="pk-kv"><span>문항</span><b>' + (mode === 'campaign' ? (S.roundIdx + 1) + '/' + S.totalRounds : S.solved + 1) + '</b></div>' +
      '<div class="pk-kv"><span>스텝</span><b>' + (S.stepIdx + 1) + '/' + (round ? round.steps.length : 1) + '</b></div>';
    /* 사이드 패널도 리포트·클리어 카드와 같은 판(run) 전체 기준 — 이번 스테이지만의 값이면
       앞 스테이지에서 틀린 뒤 다음 스테이지에서 100%로 보이는 등 서로 어긋났다(정답률·최고 콤보 모두) */
    var acc0 = Math.round((run && run.attempts ? run.correct / run.attempts : 1) * 100);
    var prog = '';
    D.STAGES.forEach(function (s, i) {
      var cls = '';
      if (mode === 'campaign') cls = i < S.stageIdx ? 'done' : (i === S.stageIdx ? 'on' : '');
      prog += '<i class="' + cls + '"></i>';
    });
    el.side_progress.innerHTML = '<div class="pk-dots">' + prog + '</div>' +
      '<div class="pk-prog-top"><b>' + (mode === 'campaign' ? S.solved + '/' + S.totalRounds : S.solved) + '</b><span>봉인한 해</span></div>';
    el.side_run.innerHTML =
      '<div class="pk-stat"><span>점수</span><b>' + S.score + '</b></div>' +
      '<div class="pk-stat"><span>정답률</span><b>' + acc0 + '%</b></div>' +
      '<div class="pk-stat"><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
      '<div class="pk-stat"><span>레일</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
    el.side_concept.innerHTML =
      '<div class="pk-f pk-con"><b>' + (st.concept || '') + '</b></div>' +
      '<div class="pk-f sys pk-q"><b>이번 문제</b><em>' + esc(round ? round.q : '') + '</em></div>';
    var codes = Object.keys(S.stageStats.misses).map(function (k) { return { k: k, c: S.stageStats.misses[k] }; })
      .sort(function (a, b) { return b.c - a.c; }).slice(0, 3);
    el.side_codes.innerHTML = codes.length
      ? codes.map(function (x) {
        var c = D.CODES[x.k] || { label: x.k };
        return '<div class="pk-f"><b>' + esc(c.label) + '</b><em>' + x.c + '회</em></div>';
      }).join('')
      : '<div class="pk-f"><b>아직 없음</b><em>레일이 깨끗해요</em></div>';
  }

  /* ------------------------------------------------------------------ 칩 */
  function syncChips() {
    if (!el.chips || !S) return;
    var st = S.step;
    var html = '', cls = 'chips';
    if (!st) html = '';
    else if (st.type === 'pair') {
      cls = 'chips on two';
      html = st.cards.map(function (c, i) {
        return '<button class="chip" data-act="card' + i + '" type="button"><b>' + (i + 1) + '</b><span>' + esc(D.fmtPair(c.x, c.y)) + '</span></button>';
      }).join('');
    } else if (st.type === 'card') {
      cls = 'chips on two';
      html = st.opts.map(function (o, i) {
        return '<button class="chip" data-act="card' + i + '" type="button"><b>' + (i + 1) + '</b><span>' + esc(stripTags(o.label)) + '</span></button>';
      }).join('');
    } else if (st.type === 'scale') {
      cls = 'chips on three';
      html = st.opts.map(function (o, i) {
        return '<button class="chip" data-act="mult' + i + '" type="button"><b>' + (o.m === 1 ? '×1' : '×' + o.m) + '</b><span>' + (o.m === 1 ? '그대로' : '복제') + '</span></button>';
      }).join('');
    } else if (st.type === 'elim') {
      cls = 'chips on two';
      html = '<button class="chip" data-act="joint0" type="button"><b>+</b><span>더하기</span></button>' +
        '<button class="chip" data-act="joint1" type="button"><b>−</b><span>빼기</span></button>';
    } else if (st.type === 'sub') {
      cls = 'chips on two';
      html = '<button class="chip" data-act="slotx" type="button"><b>x</b><span>x 자리에 넣기</span></button>' +
        '<button class="chip" data-act="sloty" type="button"><b>y</b><span>y 자리에 넣기</span></button>';
    } else {
      cls = 'chips on five';
      html = '<button class="chip" data-act="left" type="button"><b>◀</b><span>x −1</span></button>' +
        '<button class="chip" data-act="right" type="button"><b>▶</b><span>x +1</span></button>' +
        '<button class="chip" data-act="down" type="button"><b>▼</b><span>y −1</span></button>' +
        '<button class="chip" data-act="up" type="button"><b>▲</b><span>y +1</span></button>' +
        '<button class="chip scan" data-act="seal" type="button"><b>◆</b><span>봉인</span></button>';
    }
    var sig = '';
    if (st) {
      if (st.type === 'pair') sig = 'pair|' + st.cards.map(function (c) { return c.x + ',' + c.y; }).join(';');
      else if (st.type === 'card') sig = 'card|' + st.opts.map(function (o) { return stripTags(o.label); }).join(';');
      else if (st.type === 'scale') sig = 'scale|' + st.opts.map(function (o) { return o.m; }).join(',');
      else sig = st.type;
    }
    if (sig !== S.chipsSig) {
      S.chipsSig = sig;
      el.chips.className = cls;
      el.chips.innerHTML = html;
    }
  }

  function chipAct(act) {
    if (!S || S.paused || S.phase !== 'run' || S.sub.phase !== 'run') return;
    /* 스테이지 배너·전환 직후의 유예 중에는 키보드만 막고 있었다 — 칩 탭으로도 답이
       바로 제출되면 배너에 가린 새 스텝을 보기도 전에 오답이 됐다. 키보드와 같은 기준으로 막는다. */
    if (S.readyT > 0 || now() - navAt < 320) return;
    SFX.unlock();
    if (!S.step) return;
    if (act.indexOf('card') === 0) { optionPick(parseInt(act.slice(4), 10)); return; }
    if (act.indexOf('mult') === 0) { pickMult(parseInt(act.slice(4), 10)); return; }
    if (act === 'joint0') { pickJoint(0); return; }
    if (act === 'joint1') { pickJoint(1); return; }
    if (act === 'slotx') { pickSlot('x'); return; }
    if (act === 'sloty') { pickSlot('y'); return; }
    if (act === 'left') { moveCursor(-1, 0); return; }
    if (act === 'right') { moveCursor(1, 0); return; }
    if (act === 'up') { moveCursor(0, 1); return; }
    if (act === 'down') { moveCursor(0, -1); return; }
    if (act === 'seal') { sealPoint(); return; }
  }
  function optionPick(i) {
    if (!S.step) return;
    if (S.step.type === 'pair') commitPair(i);
    else if (S.step.type === 'card') pickPlate(i);
  }

  /* ------------------------------------------------------------------ 클리어 */
  function accNow() {
    return S && S.stageStats.attempts ? S.stageStats.correct / S.stageStats.attempts : 1;
  }
  /* 판 전체 기준 최고 콤보 — 스테이지가 바뀌어도 이어 세고, 클리어 카드·사이드 패널·리포트가
     모두 같은 값을 쓴다(예전에는 클리어 카드·사이드가 이번 스테이지 S.maxCombo만 보여
     "최고 콤보 0" vs 리포트 4연속처럼 어긋났다) */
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
    save.stageBy = save.stageBy || {}; save.clearedBy = save.clearedBy || {};
    var nextSt = Math.max(savedStageFor(level), S.stageIdx + 1);
    save.stageBy[level] = nextSt;
    if (S.stageIdx + 1 >= D.STAGES.length) { save.clearedBy[level] = true; run.cleared = true; writeFinalBest(); }
    /* [R9] 클리어 시점의 누적 걸린 시간을 단계별로 남긴다 — 클리어 화면·인트로 체류는
       activeMs에 들어가지 않아 제외되고, '이 스테이지 다시'로 버린 시도는 stageBaseMs로 되돌아간다 */
    if (!save.elapsedLv) save.elapsedLv = { 1: 0, 2: 0 };
    run.elapsedMs = elapsed();
    save.elapsedLv[lvKey()] = Math.min(ELAPSED_CAP, run.elapsedMs);
    var sbLv = save.stageBestLv[lvKey()] || (save.stageBestLv[lvKey()] = {});
    var prev = sbLv[S.stageIdx];
    if (!prev || S.score > prev.score) sbLv[S.stageIdx] = { score: S.score, grade: gradeOf(accNow(), S.score) };
    /* 스테이지 클리어 시점에도 틀린 오개념을 기록실에 남긴다 — 전에는 마무리 리포트까지
       가야 저장돼, 중간 스테이지 클리어 화면의 '아케이드 홈'으로 나가면 사라졌다 */
    flushMisses();
    writeSave();
    var last = S.stageIdx + 1 >= D.STAGES.length;
    run.carry = S.score;
    /* 클리어 카드의 정답률도 사이드 패널·이어지는 리포트와 같은 판(run) 전체 기준 —
       예전에는 이번 스테이지 값(accNow)이라 ②에서 한 번 틀린 뒤 ③을 다 맞히면 클리어 100%
       vs 사이드·리포트 93%로 어긋났다. 최고 콤보·점수처럼 판 전체 기준으로 맞춘다. */
    var acc = run.attempts ? run.correct / run.attempts : accNow();
    el.clear_badge.textContent = last ? '★' : curStage().badge;
    el.clear_title.textContent = last ? '4단원 클리어 — 관제소 완전 해독!' : '스테이지 클리어';
    el.clear_conc.innerHTML = last
      ? '다섯 스테이지를 모두 통과했어요. <b>순서쌍 확인</b>부터 <b>스케일·소거</b>, <b>대입</b>, <b>교점 봉인</b>까지 손으로 확인했습니다.'
      : '해 <b>' + S.solved + '개</b>를 봉인하고 다음 레일이 열렸어요.<br><span style="font-size:12.5px;color:#7d8da6">방금 확인한 개념 — ' + esc(stripTags(curStage().concept)) + '</span>';
    el.clear_rows.innerHTML =
      '<div><span>점수</span><b>' + S.score + '</b></div>' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '<em>%</em></b></div>' +
      '<div><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
      '<div><span>봉인</span><b>' + S.solved + '<em>개</em></b></div>';
    el.btn_clear_next.textContent = last ? '수업 리포트 →' : '다음 스테이지 →';
    el.btn_clear_next.dataset.last = last ? '1' : '0';
    el.btn_clear_report.style.display = last ? 'none' : '';
    show('clear');
  }

  function endRun(reason) {
    if (!S || S.phase === 'clear') return;
    S.phase = 'clear';
    SFX.play(reason === 'line' ? 'hurt' : 'clear');
    /* 무한·챌린지에서 트랙이 소진돼 그 라운드가 정답 확인 전에 끝나면, 오답 시도(attempts)는
       addMiss가 이미 셌는데 문항 수(total)에는 그 라운드가 빠져 있었다 — 챌린지 첫 오답이
       '0/0'·분모 누락으로 보이던 것. 오답이 난 진행 중 라운드를 한 번만 총 문항에 넣는다 */
    if (!S.roundCounted && S.roundWrong) {
      S.roundCounted = true;
      S.stageStats.total++;
      if (run) run.total++;
    }
    run.stages.push({
      badge: stageBadge(), name: stageName(),
      firstTry: S.stageStats.firstTry,
      total: S.stageStats.total,   /* 0건으로 끝난 판(챌린지 첫 실수 등)은 0/0 — 예전 Math.max(1,·)는 해결 0건인데 0/1로 보였다 */
      attempts: S.stageStats.attempts, correct: S.stageStats.correct
    });
    run.elapsedMs = mode === 'timeattack' ? S.limitT * 1000 : elapsed();
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S.score);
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
        save.challenge = {
          score: Math.max(S.score, save.challenge.score || 0),
          solved: Math.max(S.solved, save.challenge.solved || 0)
        };
        run.newRecord = (S.solved > 0 || S.score > 0);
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
      if (run.mode === 'campaign' && score > (curBest().score || 0)) {
        save.bestLv[lvKey()] = { score: score, grade: gradeOf(acc, score), accuracy: acc };
        run.newRecord = true;   /* 동점은 신기록이 아니다 */
      }
      run.bestSaved = true;
    }
    /* 오개념은 아직 save.misses에 넣지 않은 몫만 더한다(flushMisses) — 스테이지 클리어마다
       이미 누적한 몫을 또 더하지 않는다. 캠페인 중간 리포트(완주 전)의 부분 점수는
       bestSaved 조건(run.cleared)에 걸려 최고 기록으로 저장되지 않는다. */
    flushMisses();
    writeSave();
  }

  /* 오개념 집계 저장 — 아직 세이브에 넣지 않은 몫(run.missMark 기준)만 더한다.
     리포트·스테이지 클리어 때만 저장하면, 판 도중 일시정지→나가기·무한·챌린지·타임어택의
     '처음부터 다시'·탭 닫기로 판을 버릴 때 그때까지 틀린 오개념이 통째로 사라졌다.
     나갈 때·다시 시작할 때·pagehide에서도 불러 주고, 바뀐 것이 있을 때만 저장한다(이중 집계 없음). */
  function flushMisses() {
    if (!run) return false;
    run.missMark = run.missMark || {};
    var changed = false;
    Object.keys(run.misses || {}).forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(D.CODES, k)) return;
      var n = Math.max(0, parseInt(run.misses[k], 10) || 0);
      var d = n - (run.missMark[k] || 0);
      if (d > 0) { save.misses[k] = Math.min(9999, (save.misses[k] || 0) + d); changed = true; }
      run.missMark[k] = n;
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
    var clearedLabel = run.cleared ? '⑤ 보스 · 해독까지'
      : (run.mode !== 'campaign'
        ? (run.mode === 'timeattack' ? '⏱ 60초 타임어택' : (run.mode === 'endless' ? '∞ 무한 해독' : '★ 챌린지'))
        : (lastRow ? lastRow.badge + ' ' + lastRow.name + '까지' : '기록 없음'));
    /* 캠페인을 완주하기 전에 클리어 화면의 '수업 리포트'로 들어온 중간 리포트인가 —
       전에는 ①만 깨고 열어도 '수업 마무리 리포트'·'이 모드 최고 N점'으로 보였다 */
    var midCampaign = run.mode === 'campaign' && !run.cleared;
    var toCnt = run.misses['time-out'] || 0;
    var teacher;
    if (!run.attempts) {
      teacher = '이번 판에는 해를 봉인하지 못했어요. <b>두 식을 동시에</b> 확인하는 것부터 다시 짚어 주세요.';
    } else if (misses.length && misses[0].code === 'time-out') {
      /* 시간 초과만 있는 판(챌린지 방치·타임어택 방치 등) — 함정 코드가 아니라 시간 초과가
         가장 큰 원인이면 그에 맞는 한 줄을 준다 */
      teacher = '시간 초과로 판단하지 못한 레일이 <b>' + toCnt + '번</b> 있었어요. 제한 시간 안에 계수를 맞춰 소거하는 연습을 해 보게 하세요.';
    } else if (misses.length) {
      /* 여기는 글자를 미리 esc하지 않는다 — 공용 report.js의 rich()가 본문을 이스케이프한 뒤
         <b>만 되살리므로, 미리 esc하면 따옴표·괄호가 &amp;quot;처럼 이중 이스케이프된다 */
      teacher = '오늘은 <b>' + misses[0].label + '</b> 하나만 다시 짚어 주세요. ' + ((D.CODES[misses[0].code] || {}).note || '');
    } else if (midCampaign) {
      teacher = '지금까지 모든 레일을 한 번에 해독했어요. 다음 스테이지에서도 <b>계수를 맞춘 뒤 소거</b>를 학생이 직접 설명하게 해 보세요.';
    } else {
      teacher = '모든 레일을 한 번에 해독했어요. <b>계수를 맞춘 뒤 소거</b>를 학생이 직접 설명하게 해 보세요.';
    }
    window.ArcadeReport.mount(el.report_mount, {
      title: run.mode === 'campaign' ? (midCampaign ? '수업 중간 리포트' : '수업 마무리 리포트')
        : (run.mode === 'timeattack' ? '60초 타임어택 리포트' : (run.mode === 'endless' ? '무한 해독 리포트' : '챌린지 리포트')),
      unitLabel: '중2 4단원 · 연립일차방정식',
      modeLabel: (run.mode === 'campaign' ? '수업 모드' : (run.mode === 'timeattack' ? '타임어택' : (run.mode === 'endless' ? '무한 해독' : '챌린지')))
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
        { label: '봉인한 해', value: run.correct + '개' },
        { label: '최고 콤보', value: comboBest() + '연속' },
        { label: '남은 레일', value: (S && mode !== 'timeattack' ? S.energy + '/' + S.maxEnergy : '—') }
      ]
    });
    var score = S ? S.score : 0;
    var modeBest = bestOf(run.mode);
    var isNew = !midCampaign && !!run.newRecord && score > 0;   /* 동점은 신기록이 아니다 */
    /* 저장된 최고가 없는 첫 0점 판(타임어택 0점 종료·챌린지 첫 실수 등)은
       '이 모드 최고 0점'·'수업 최고 0점'처럼 기록이 있는 척하지 않는다 */
    var showBest = Math.max(modeBest, score);
    var classBest = curBest().score || 0;
    /* [R9] 0점 완주도 타임어택·무한은 첫 기록으로 남으므로(score 키 존재) 기록 유무를 따로 본다.
       기록이 정말 없는 판(챌린지 첫 실수 등)만 '아직 기록 없음'으로 보여 준다 */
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
      certBest = (hasRec || score > 0) ? '이 모드 최고 ' + showBest + '점' : '아직 최고 기록이 없어요';
    }
    el.report_cert.innerHTML =
      '<div class="cert">' +
        (isNew ? '<span class="cert-new">NEW BEST</span>' : '') +
        '<div class="cert-top"><span>PICKLE ARCADE · G2 UNIT 4</span><span>가감법 해독 관제소</span></div>' +
        '<div class="cert-grade" data-grade="' + grade + '">' + grade + '</div>' +
        '<div class="cert-score">' + score + '<span>점</span></div>' +
        '<div class="cert-rows">' +
          '<div><span>정답률</span><b>' + Math.round(acc * 100) + '%</b></div>' +
          '<div><span>첫 시도 정답</span><b>' + run.firstTry + '/' + run.total + '</b></div>' +
          '<div><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
        '</div>' +
        '<div class="cert-foot">' + new Date().toLocaleDateString('ko-KR') + ' · 이 기기에만 저장됨</div>' +
        '<div class="cert-best">' + certBest + '</div>' +
      '</div>';
    el.record_ribbon.classList.toggle('on', !!isNew);
    el.report_best.textContent = midCampaign
      ? ('진행 ' + savedStageFor(level) + '/' + D.STAGES.length + ' · ' + levelInfo().name + '(' + levelInfo().tag + ')' +
        (modeBest > 0 ? ' · 최고 기록 ' + modeBest + '점' : ' · 5스테이지를 모두 마치면 최고 기록으로 저장돼요'))
      : (((hasRec || score > 0) ? '이 모드 최고 ' + showBest + '점' : '아직 기록이 없어요') +
        ' · 진행 ' + savedStageFor(level) + '/' + D.STAGES.length + ' · ' + levelInfo().name + ' 수업 최고 ' +
        (classBest > 0 ? classBest + '점' : '기록 없음'));
    /* '스테이지 선택' 버튼은 실제로 타이틀로 돌아간다 — 캠페인 리포트만 '스테이지 선택',
       타임어택·무한·챌린지 리포트는 '타이틀로'로 맞춘다 */
    if (el.btn_report_stage) el.btn_report_stage.textContent = run.mode === 'campaign' ? '스테이지 선택' : '타이틀로';
  }

  /* ---------------------------------------------------------------- 난이도 선택
     타이틀의 1단계(쉬움)/2단계(도전) — 잠금 없이 둘 다 바로 고른다(중1 2단원·중2 1단원과 같은 UX).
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
    if (el.fact_total) {
      var list0 = stageList(), n0 = 0;
      list0.forEach(function (s0) { n0 += s0.rounds.length; });
      el.fact_total.textContent = '5스테이지 · ' + n0 + '문항';
    }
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
    if (!quiet) toast(levelInfo().name + ' · ' + levelInfo().tag + ' 선택');
  }

  /* ---------------------------------------------------------------- 타이틀 */
  function paintTitle() {
    var parts = [];
    var cb = curBest(), ob = otherBest();
    if (cb && cb.score) parts.push(levelInfo().name + ' 최고 <b>' + cb.score + '점</b> · ' + esc(cb.grade || '-') + '등급');
    if (ob && ob.score) parts.push((level === 1 ? '2단계' : '1단계') + ' 최고 <b>' + ob.score + '점</b>');
    var pgNow = savedStageFor(level), pcNow = savedClearedFor(level);
    if (pgNow > 0) parts.push(levelInfo().name + ' 진행 <b>' + pgNow + '/' + D.STAGES.length + '</b>' + (pcNow ? ' (완주)' : ''));
    /* [R9] 0점 완주도 타임어택·무한은 기록으로 남는다(own 'score' 키 존재) — 타이틀에 그대로 표시하고,
       빠져 있던 무한 기록도 함께 보여 준다 */
    if (save.ta && own(save.ta, 'score')) parts.push('타임어택 <b>' + save.ta.score + '점</b>');
    if (save.endless && own(save.endless, 'score')) parts.push('무한 <b>' + save.endless.score + '점</b>');
    if (save.challenge && save.challenge.solved) parts.push('챌린지 <b>' + save.challenge.solved + '문항</b>');
    el.title_best.innerHTML = parts.length ? parts.join(' · ') : '아직 기록이 없어요 — 첫 레일을 해독해 보세요.';
    /* '출발'은 ①부터, '이어하기'는 저장된 다음 스테이지부터. 완주한 단계는 이어할 곳이 없어
       '이어하기'를 숨긴다(출발은 언제나 ①부터). */
    var canCont = pgNow > 0 && pgNow < D.STAGES.length && !pcNow;
    el.btn_continue.style.display = canCont ? '' : 'none';
    el.btn_continue.textContent = canCont ? (pgNow + 1) + '스테이지 이어하기' : '이어하기';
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
    var maxStage = 1;
    D.STAGES.forEach(function (st, i) { var bb = sbNow[i]; if (bb && bb.score > maxStage) maxStage = bb.score; });
    var stageBars = D.STAGES.map(function (st, i) {
      var b = sbNow[i];
      var r = b ? clamp((b.score || 0) / maxStage, 0, 1) : 0;
      var cls = r >= 0.8 ? 'fill' : (r >= 0.55 ? 'fill mid' : 'fill low');
      return '<div class="rec-bar"><span class="nm">' + st.badge + ' ' + esc(st.short || st.name) + '</span>' +
        '<span class="track"><span class="' + cls + '" style="width:' + Math.round(r * 100) + '%"></span></span>' +
        '<span class="v">' + (b ? b.score + '점' : '—') + '</span></div>';
    }).join('');
    el.records_mount.innerHTML =
      '<div class="rec-grid">' +
        '<div class="rec-card"><h4>🎓 수업 모드 최고 · ' + levelInfo().name + '</h4><div class="big"><b>' + (curBest().score || 0) + '</b><span>점</span>' +
          '<span class="grade">' + esc(curBest().grade || '-') + '</span></div>' +
          '<p>정답률 ' + (curBest().accuracy ? Math.round(curBest().accuracy * 100) : 0) + '% · ' + levelInfo().name + ' 진행 ' + savedStageFor(level) + '/' + D.STAGES.length + (savedClearedFor(level) ? ' (완주)' : '') + '</p>' +
          (otherBest().score ? '<p class="rec-other">' + (level === 1 ? '2단계' : '1단계') + ' 최고 ' + otherBest().score + '점 · ' + esc(otherBest().grade || '-') + '등급</p>' : '') + '</div>' +
        '<div class="rec-card"><h4>⏱ 60초 타임어택</h4><div class="big"><b>' + (save.ta.score || 0) + '</b><span>점</span>' +
          '<span class="grade">' + esc(save.ta.grade || '-') + '</span></div>' +
          '<p>해 ' + (save.ta.solved || 0) + '개 봉인</p></div>' +
        '<div class="rec-card"><h4>∞ 무한 해독</h4><div class="big"><b>' + (save.endless.score || 0) + '</b><span>점</span></div>' +
          '<p>해 ' + (save.endless.solved || 0) + '개 봉인</p></div>' +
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
    run.pauseStart = now();
    pauseReturn = document.activeElement;   /* 닫을 때 되돌릴 열었던 버튼 */
    el.pause.classList.add('on');
    syncModalInert();
    /* 캠페인은 이 스테이지 다시, 시간제 모드는 처음부터 다시 */
    if (el.btn_pause_restart) el.btn_pause_restart.textContent = mode === 'campaign' ? '이 스테이지 다시' : '처음부터 다시';
    el.pause_stage.textContent = stageBadge() + ' ' + stageName();
    el.pause_score.textContent = S.score + '점';
    /* [R9] 일시정지 카드도 클리어·사이드·리포트와 같은 판(run) 전체 기준 — 정답률·최고 콤보를
       판 전체 값으로 보여 준다(전에는 지금 콤보 S.combo만 있어 화면마다 달라 보였다) */
    var pauseAcc = Math.round((run && run.attempts ? run.correct / run.attempts : 1) * 100);
    el.pause_rows.innerHTML =
      '<div><span>정답률</span><b>' + pauseAcc + '%</b></div>' +
      '<div><span>최고 콤보</span><b>' + comboBest() + '</b></div>' +
      '<div><span>레일</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
    el.btn_pause_sound.textContent = SFX.enabled() ? '소리 끄기' : '소리 켜기';
    /* 열리면 포커스를 '계속하기'로 옮긴다 — Tab이 뒤 화면 버튼으로 빠지지 않게 */
    focusSoon(el.btn_resume);
    SFX.play('pause');
  }

  function closePause(restore) {
    if (!S || !S.paused) return;
    S.paused = false;
    if (run.pauseStart) { run.pauseMs += now() - run.pauseStart; run.pauseStart = 0; }
    var inPause = !!(document.activeElement && el.pause.contains(document.activeElement));
    el.pause.classList.remove('on');
    syncModalInert();   /* inert를 먼저 풀어야 아래 포커스 복귀가 배경 버튼에 먹는다 */
    /* 계속하기(Esc·계속하기 버튼·바깥 탭·Enter)로 닫을 때는 열었던 버튼(⏸·✕)으로 포커스를 되돌리고,
       '이 스테이지 다시'·'나가기'처럼 화면이 바뀌는 닫기에서는 포커스만 내려놓는다.
       답안 칩(#chips)으로 열었을 때는 되돌리지 않는다 — 다음 Enter·Space가 그 칩을 눌러 답이 제출될 수 있다. */
    if (inPause || restore) {
      var back = pauseReturn;
      if (!restore || !back || (back.closest && back.closest('#chips'))) back = null;
      restoreFocus(back);
    }
    pauseReturn = null;
    lastTs = 0;
  }

  /* 모달(도움말·일시정지)이 열려 있는 동안 배경을 inert로 잠근다 —
     포인터·Tab·스크린리더가 뒤 화면으로 새지 않게. 도움말은 .app 밖이라 .app을,
     일시정지는 play 화면 안(play-shell의 형제)이라 play-shell만 잠근다(.app을 잠그면
     일시정지 창까지 잠긴다). inert 미지원 환경은 focusin 가드가 밖으로 나간 포커스를
     모달 안으로 돌려놓는다. */
  var appRoot = document.querySelector('.app');
  var playShell = document.querySelector('.play-shell');
  var pauseReturn = null, helpReturn = null;
  function topModal() {
    if (el.help && el.help.classList.contains('on')) return el.help;
    if (el.pause && el.pause.classList.contains('on')) return el.pause;
    return null;
  }
  function setInert(node, on) {
    if (node && 'inert' in node) { try { node.inert = !!on; } catch (e) {} }
  }
  function syncModalInert() {
    var helpOn = !!(el.help && el.help.classList.contains('on'));
    var pauseOn = !!(el.pause && el.pause.classList.contains('on'));
    setInert(appRoot, helpOn);
    setInert(playShell, pauseOn && !helpOn);
  }
  function focusSoon(node) {
    if (!node || !node.focus) return;
    try { node.focus({ preventScroll: true }); }
    catch (e) { try { node.focus(); } catch (e2) {} }
  }
  /* 닫을 때 포커스를 열었던 버튼으로 되돌린다 — inert를 먼저 풀고 불러야 배경 버튼에 포커스가 먹는다.
     되돌릴 자리가 없으면(신체 포커스 등) 모달 안에 남은 포커스만 내려놓는다. */
  function restoreFocus(target) {
    try {
      if (target && target !== document.body && target.focus && target.getClientRects().length) {
        target.focus({ preventScroll: true });
        return;
      }
      if (document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur();
    } catch (e) {}
  }
  /* 모달(도움말·일시정지)이 떠 있을 때 Tab 포커스가 그 안에서만 돌게 한다.
     예전에는 Tab이 뒤 화면의 타이틀 버튼·HUD·보드 칩으로 빠져나가
     · 일시정지 중 뒤 칩을 Space/Enter로 누르거나,
     · 일시정지에서 '나가기'에 포커스가 간 채 Enter를 누르면 나가기가 아니라 계속하기가 되고,
     · 도움말이 열린 타이틀에서 Tab으로 뒤 '출발'에 간 Enter가 인트로로 넘어갔다. */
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
    try { list[next].focus(); } catch (eF) {}
  }
  /* 탭·클릭으로 보이는 버튼·링크에 포커스가 있으면 Enter를 그 버튼에 양보한다 —
     타이틀의 난이도 칩·모드 카드·소리·도움말, 인트로의 '← 나가기'·'출발',
     클리어의 '다음 스테이지'·'수업 리포트'·'아케이드 홈'이 각자 기본 동작을 하게.
     화면이 바뀌며 숨은 버튼에 남은 포커스는 offsetParent가 null이라 걸러진다. */
  function focusedControl() {
    var a = document.activeElement;
    return !!(a && a !== document.body && a.offsetParent !== null && (a.tagName === 'BUTTON' || a.tagName === 'A'));
  }
  function openHelp() {
    if (!el.help) return;
    helpReturn = document.activeElement;
    el.help.classList.add('on');
    syncModalInert();
    focusSoon(el.btn_help_close);
  }
  function closeHelp() {
    if (!el.help) return;
    var wasIn = !!(document.activeElement && el.help.contains(document.activeElement));
    el.help.classList.remove('on');
    syncModalInert();
    if (wasIn) restoreFocus(helpReturn);
    helpReturn = null;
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
      /* 되돌린 뒤 기준(missMark)를 남은 run.misses로 맞춘다 — 이미 flushMisses로 저장한 몫은
         save.misses에 남아 있고, 다음 오답이 이중·누락 없이 그만큼 더해진다.
         (비캠페인 '처음부터 다시'는 남은 wrong이 0이라 기준도 빈 값이 된다) */
      run.missMark = JSON.parse(JSON.stringify(run.misses || {}));
    }
    var idx = S.stageIdx;
    var carry = S.scoreBase;
    closePause(false);
    el.feed.className = 'feed';
    if (mode === 'campaign') {
      run.carry = carry;
      /* 캠페인은 이 스테이지에 들어올 때의 판 최고 콤보로 되돌린다 —
         다시 시작한 판의 콤보가 지난 판 기록으로 남지 않게 */
      run.maxCombo = run.stageEntryMaxCombo || 0;
      /* 버린 이 스테이지에서 보낸 플레이 시간도 되돌린다(이전 스테이지까지의 누적만 남긴다) */
      run.activeMs = run.stageBaseMs || 0;
      run.elapsedMs = 0;
      startStage(idx);
    } else {
      /* 무한·타임어택·챌린지 '처음부터 다시' — 이전 판의 시작 시각·일시정지 시간·
         최고 콤보를 초기화해 리포트 '걸린 시간'과 최고 콤보가 지난 판과 섞이지 않게 */
      if (run) {
        run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0;
        run.maxCombo = 0;
        run.activeMs = 0; run.priorMs = 0; run.elapsedMs = 0;
      }
      startStage(0);
    }
  }

  function exitToTitle() {
    /* 일시정지→나가기로 판을 버려도 그때까지 틀린 오개념은 기록실에 남긴다 */
    if (run) flushMisses();
    closePause(false);
    S = null;
    el.feed.className = 'feed';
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
    /* 우클릭·중클릭·펜 옆버튼은 무시한다 — 전에는 우클릭에도 카드·교점이 확정돼
       정답이면 통과했다. button이 없는 합성 탭(__arcade4.tap)은 그대로 받는다 */
    if (e.button !== undefined && e.button !== null && e.button !== 0) return;
    /* 키보드와 같은 기준 — 배너 유예·화면 전환 직후의 캔버스 탭은 받지 않는다 */
    if (S.readyT > 0 || now() - navAt < 320) return;
    SFX.unlock();
    var p = canvasPoint(e);
    var h = hitAt(p.x, p.y);
    if (!h || !S.step) return;
    if (h.id === 'pair') commitPair(h.i);
    else if (h.id === 'plate') pickPlate(h.i);
    else if (h.id === 'mult') pickMult(h.i);
    else if (h.id === 'joint') pickJoint(h.i);
    else if (h.id === 'slot') pickSlot(h.v);
    else if (h.id === 'graph') {
      var g = S._graph;
      if (!g) return;
      var gx = (p.x - g.px(g.lo)) / g.cell + g.lo;
      var gy = (g.py(g.lo) - p.y) / g.cell + g.lo;   /* y축은 위로 갈수록 커진다 */
      setCursor(gx, gy);
    }
  }
  function pointerMove(e) {
    if (screen !== 'play' || !S || S.paused) return;
    var p = canvasPoint(e);
    var h = hitAt(p.x, p.y);
    if (el.wrap) el.wrap.style.cursor = h ? 'pointer' : 'default';
  }

  function bindInput() {
    var wrap = el.wrap;
    wrap.addEventListener('pointerdown', pointerDown);
    wrap.addEventListener('pointermove', pointerMove);
    /* 우클릭·모바일 길게 누르기 메뉴가 캔버스·칩 탭을 가리거나 가로채지 않게 */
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
      /* 도움말 모달이 열려 있으면 Tab은 그 안에서만 돌고, 다른 화면 키는 먹지 않는다 —
         모달을 닫는 Esc·Enter·Space만 받는다. 예전에는 Tab이 뒤 타이틀 버튼으로 빠져
         Enter가 뒤 '출발'·모드 카드를 눌렀다. */
      if (el.help && el.help.classList.contains('on')) {
        if (k === 'Tab') { trapTab(el.help, e); return; }
        if (k === 'Escape') { e.preventDefault(); closeHelp(); return; }
        if ((k === 'Enter' || k === ' ') && !focusedControl()) { e.preventDefault(); closeHelp(); }
        return;
      }
      if (k === 'Escape') {
        if (screen === 'play') { if (S && S.paused) closePause(true); else openPause(); return; }
        if (screen === 'intro') { show('title'); return; }
        if (screen === 'records') { show('title'); return; }
        return;
      }
      if (el.pause.classList.contains('on')) {
        if (k === 'Tab') { trapTab(el.pause, e); return; }
        if (k === 'Enter') {
          /* 포커스된 일시정지 버튼('이 스테이지 다시'·'소리 끄기'·'나가기'·'계속하기')은
             그 버튼이 눌리게 양보하고, 포커스가 없을 때만 Enter=계속하기로 동작한다 */
          var aeP = document.activeElement;
          if (aeP && el.pause.contains(aeP) && (aeP.tagName === 'BUTTON' || aeP.tagName === 'A')) return;
          e.preventDefault(); closePause(true);
        }
        return;
      }
      if (screen === 'title' && k === 'Enter') {
        var aeT = document.activeElement;
        if (aeT && aeT.closest && aeT.closest('#diff-pick')) {
          /* 아직 안 고른 칩이면 기본 클릭으로 단계를 고르게 두고, 이미 고른 칩이면 바로 시작 */
          var chipT = aeT.closest('.dp-chip');
          if (!chipT || !chipT.classList.contains('on')) return;
        } else if (focusedControl()) return;   /* 포커스된 모드 카드·사운드·도움말 버튼은 그 버튼이 눌리게 */
        e.preventDefault(); SFX.unlock();
        openIntro(0);   /* Enter는 '출발' — ①부터. 이어하기는 버튼으로 */
        return;
      }
      if (screen === 'intro' && k === 'Enter') {
        if (focusedControl()) return;   /* 포커스된 '← 나가기'·'출발' 버튼은 그 버튼이 눌리게 */
        e.preventDefault();
        newRun('campaign', parseInt(el.btn_intro_go.dataset.idx, 10) || 0);
        return;
      }
      if (screen === 'clear' && (k === 'Enter' || k === ' ') && now() - navAt >= 320) {
        if (focusedControl()) return;   /* 포커스된 '다음 스테이지'·'수업 리포트'·'아케이드 홈' 버튼은 그 버튼이 눌리게 */
        e.preventDefault();
        el.btn_clear_next.click();
        return;
      }
      if (screen !== 'play' || !S || S.paused || !S.step || S.sub.phase !== 'run') return;
      if (now() - navAt < 320) { if (k === 'Enter' || k === ' ') e.preventDefault(); return; }   /* 화면 전환 직후의 Enter 연타 무시 */
      if (S.readyT > 0) return;   /* 문제가 준비되기 전 키 입력은 받지 않는다 */
      var st = S.step;
      /* Enter·Space로 1번 선택지를 바로 제출하지 않는다 — 선택지 순서를 섞으면
         습관적인 Enter가 임의의 오답을 고르게 된다. 숫자·방향키로 고르고 Enter는 교점 봉인에만 쓴다. */
      if (st.type === 'pair' || st.type === 'card') {
        if (k === '1') { e.preventDefault(); optionPick(0); return; }
        if (k === '2') { e.preventDefault(); optionPick(1); return; }
        if (k === '3') { e.preventDefault(); optionPick(2); return; }
        if (k === 'ArrowLeft') { e.preventDefault(); optionPick(0); return; }
        if (k === 'ArrowRight') { e.preventDefault(); optionPick(1); return; }
      } else if (st.type === 'scale') {
        if (k === '1') { e.preventDefault(); pickMult(0); return; }
        if (k === '2') { e.preventDefault(); pickMult(1); return; }
        if (k === '3') { e.preventDefault(); pickMult(2); return; }
      } else if (st.type === 'elim') {
        if (k === '+' || k === '=' || k === '1') { e.preventDefault(); pickJoint(0); return; }
        if (k === '-' || k === '2' || k === 'ArrowDown') { e.preventDefault(); pickJoint(1); return; }
      } else if (st.type === 'sub') {
        if (k === '1' || lk === 'x') { e.preventDefault(); pickSlot('x'); return; }
        if (k === '2' || lk === 'y') { e.preventDefault(); pickSlot('y'); return; }
      } else {
        if (k === 'ArrowLeft') { e.preventDefault(); moveCursor(-1, 0); return; }
        if (k === 'ArrowRight') { e.preventDefault(); moveCursor(1, 0); return; }
        if (k === 'ArrowUp') { e.preventDefault(); moveCursor(0, 1); return; }
        if (k === 'ArrowDown') { e.preventDefault(); moveCursor(0, -1); return; }
        if (k === 'Enter' || k === ' ') { e.preventDefault(); sealPoint(); return; }
      }
    });
    el.btn_help_close && el.btn_help_close.addEventListener('click', closeHelp);
    el.btn_how && el.btn_how.addEventListener('click', openHelp);
    el.help && el.help.addEventListener('click', function (e) { if (e.target === el.help) closeHelp(); });
    /* inert 미지원 환경용 가드 — 모달 밖으로 나간 포커스를 모달 안으로 돌려놓는다 */
    document.addEventListener('focusin', function (e) {
      if (!e || !e.target) return;
      var box = topModal();
      if (!box || box.contains(e.target)) return;
      var first = box.querySelector('button:not([disabled]), a[href]');
      if (first) focusSoon(first);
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
    /* 한 프레임의 오류가 화면을 멈추지 않게 감싼다 */
    try {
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

    el.btn_start.addEventListener('click', function () {
      SFX.unlock();
      openIntro(0);            /* 출발 — 언제나 ① 해 확인부터 */
    });
    el.btn_continue.addEventListener('click', function () {
      SFX.unlock();
      openIntro(resumeIdx());
    });
    el.btn_timeattack.addEventListener('click', function () { SFX.unlock(); newRun('timeattack', 0); });
    el.btn_endless.addEventListener('click', function () { SFX.unlock(); newRun('endless', 0); });
    el.btn_challenge.addEventListener('click', function () { SFX.unlock(); newRun('challenge', 0); });
    el.btn_records.addEventListener('click', function () { SFX.unlock(); openRecords(); });
    el.btn_records_back.addEventListener('click', function () { show('title'); });
    el.btn_records_campaign.addEventListener('click', function () { SFX.unlock(); openIntro(resumeIdx()); });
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
    el.btn_resume.addEventListener('click', function () { closePause(true); });
    el.btn_pause_restart.addEventListener('click', restartStage);
    el.btn_pause_sound.addEventListener('click', toggleSound);
    el.btn_pause_exit.addEventListener('click', exitToTitle);
    el.pause.addEventListener('click', function (e) { if (e.target === el.pause) closePause(true); });

    el.btn_clear_next.addEventListener('click', function () {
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
    el.btn_clear_home.addEventListener('click', function () { window.location.href = '../'; });
    el.btn_report_again.addEventListener('click', function () { SFX.unlock(); newRun(run && run.mode ? run.mode : 'campaign', 0); });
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
      else if (screen === 'title') { sizeTitle(); paintTitle(); requestAnimationFrame(sizeTitle); }
      else sizeTitle();
    });
    window.addEventListener('orientationchange', function () {
      setTimeout(function () {
        if (screen === 'play') relayoutSoon();
        else if (screen === 'title') sizeTitle();
      }, 160);
    });
    /* 전체 화면 캔버스는 cabinet의 남은 높이를 그대로 쓰므로, HUD·프롬프트·하단 조작
       줄의 높이가 바뀌면(하트 수, 프롬프트 줄 수, 칩 구성) 그 즉시 캔버스를 다시 맞춘다. */
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () {
        if (screen !== 'play') return;
        if (ro._q) return;
        ro._q = requestAnimationFrame(function () {
          ro._q = 0;
          if (screen === 'play') layout();
        });
      });
      [document.querySelector('.hud'), document.querySelector('.play-head'),
        document.querySelector('.controls'), el.cabinet].forEach(function (n) { if (n) ro.observe(n); });
    }
    document.addEventListener('visibilitychange', function () {
      lastTs = 0;
      if (document.hidden && screen === 'play' && S && S.phase === 'run' && !S.paused) openPause();
    });
    /* 탭을 닫거나 다른 곳으로 떠날 때도 아직 저장하지 않은 오개념은 남긴다 */
    window.addEventListener('pagehide', function () {
      if (run) flushMisses();
    });

    requestAnimationFrame(frame);
  }

  /* 테스트·검수용 최소 상태 훅 (게임 진행에 영향 없음) */
  window.__arcade4 = {
    snap: function () {
      if (!S) return { screen: screen, save: save };
      return {
        screen: screen, mode: mode, level: level, stage: S.stageIdx, round: S.roundIdx, stepIdx: S.stepIdx,
        kind: S.step ? S.step.type : '', q: S.round ? S.round.q : '',
        solved: S.solved, total: S.totalRounds, energy: S.energy, maxEnergy: S.maxEnergy,
        score: S.score, combo: S.combo, maxCombo: S.maxCombo, timeLeft: +S.timeLeft.toFixed(2), clock: S.clock,
        phase: S.sub ? S.sub.phase : '', paused: S.paused, wrongs: S.sub ? S.sub.wrongs : 0,
        readyT: +S.readyT.toFixed(3), limitT: +S.limitT.toFixed(3),
        roundFlags: { wrong: !!S.roundWrong, revealed: !!S.roundRevealed, counted: !!S.roundCounted },
        stats: { total: S.stageStats.total, correct: S.stageStats.correct, attempts: S.stageStats.attempts, firstTry: S.stageStats.firstTry },
        runStat: run ? { total: run.total, correct: run.correct, attempts: run.attempts, firstTry: run.firstTry, maxCombo: run.maxCombo, stageEntryMaxCombo: run.stageEntryMaxCombo, pauseMs: run.pauseMs, startAt: run.startAt, priorMs: run.priorMs, activeMs: run.activeMs, stageBaseMs: run.stageBaseMs, elapsedMs: run.elapsedMs } : null,
        elapsed: elapsed(),
        stepPhase: stepPhase(), notes: S.notes.slice(),
        e1: S.e1, e2: S.e2, cursor: S.cursor ? { x: S.cursor.x, y: S.cursor.y } : null,
        boss: S.boss ? { hp: S.boss.hp, line: S.boss.line } : null,
        hit: (S.hit || []).map(function (h) { return { id: h.id, i: h.i, v: h.v, x: Math.round(h.x), y: Math.round(h.y), w: Math.round(h.w), h: Math.round(h.h) }; }),
        view: { w: view.w, h: view.h }, board: B,
        step: S.step || null
      };
    },
    /* 미리 정해 둔 정답을 수행 */
    answer: function () {
      if (!S || !S.step || S.sub.phase !== 'run') return 'no-step';
      var st = S.step;
      if (st.type === 'pair') { commitPair(st.ok); return 'pair-' + st.ok; }
      if (st.type === 'card') { pickPlate(idxOfOk(st.opts)); return 'card'; }
      if (st.type === 'scale') { pickMult(idxOfOk(st.opts)); return 'mult'; }
      if (st.type === 'elim') { pickJoint(st.op === '+' ? 0 : 1); return 'joint-' + st.op; }
      if (st.type === 'sub') { pickSlot(st.var); return 'slot-' + st.var; }
      S.cursor.x = st.x; S.cursor.y = st.y; sealPoint(); return 'seal';
    },
    /* 틀린 동작 (검수용) */
    wrong: function () {
      if (!S || !S.step || S.sub.phase !== 'run') return 'no-step';
      var st = S.step;
      if (st.type === 'pair') { commitPair(st.ok === 0 ? 1 : 0); return 'pair-wrong'; }
      if (st.type === 'card') { pickPlate(idxOfOk(st.opts) === 0 ? 1 : 0); return 'card-wrong'; }
      if (st.type === 'scale') { pickMult(idxOfOk(st.opts) === 0 ? 1 : 0); return 'mult-wrong'; }
      if (st.type === 'elim') { pickJoint(st.op === '+' ? 1 : 0); return 'joint-wrong'; }
      if (st.type === 'sub') { pickSlot(st.var === 'y' ? 'x' : 'y'); return 'slot-wrong'; }
      var rng = st.range || [0, 6];
      S.cursor.x = clamp(st.x + 1, rng[0], rng[1]);
      S.cursor.y = st.y;
      sealPoint(); return 'seal-wrong';
    },
    tap: function (x, y) {
      /* 캔버스 좌표 → 화면 좌표로 바꿔 실제 탭과 같은 경로를 탄다 */
      var r = el.wrap.getBoundingClientRect();
      pointerDown({
        clientX: r.left + x * r.width / view.w,
        clientY: r.top + y * r.height / view.h,
        pointerType: 'mouse', pointerId: 1
      });
    },
    tapEl: function (sel) { var b = document.querySelector(sel); if (b) b.click(); },
    move: function (dx, dy) { moveCursor(dx, dy); },
    seal: function () { sealPoint(); },
    jump: function (stage, round) { newRun('campaign', stage || 0); if (round) { S.roundIdx = round; startRound(round); } },
    elapsed: function () { return elapsed(); },
    run: function () { return run; },
    err: function () { return window.__frameErr || ''; }
  };

  function startFromQuery() {
    var m = '';
    try { m = (new URLSearchParams(window.location.search).get('mode') || '').toLowerCase(); } catch (e) { m = ''; }
    if (m === 'ta' || m === 'timeattack') newRun('timeattack', 0);
    else if (m === 'endless') newRun('endless', 0);
    else if (m === 'challenge') newRun('challenge', 0);
    var s = '';
    try { s = new URLSearchParams(window.location.search).get('stage') || ''; } catch (e2) { s = ''; }
    if (s && mode === 'campaign') { var n = parseInt(s, 10); if (n >= 1 && n <= D.STAGES.length) openIntro(n - 1); }
  }
  function bootAll() { boot(); startFromQuery(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAll);
  else bootAll();
})();
