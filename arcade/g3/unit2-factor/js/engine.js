/* ==========================================================================
   arcade/g3/unit2-factor/js/engine.js — 「전개 크러셔 · 인수분해 머지」 엔진
   중3 수학 Ⅱ단원 · 다항식의 곱셈과 인수분해
   · ①②③ 전개(퍼짐) — 빔 크러셔로 카드를 부수고, 같은 차수 조각을 겹쳐 가운데 항을 뭉쳐
     결과 접시에 올려 검산한다. 부스러기 조각은 부스러기 통에 버린다.
   · ④⑤ 인수분해(모임) — 크레인으로 공통인수를 먼저 들어 올리고, 맞는 괄호 조각을
     홈에 끼우면 타워가 한 층씩 선다. 실수하면 타워 한 층이 무너진다.
   · 모드: 수업(캠페인) · 60초 타임어택 · 무한 · 챌린지 · 기록실
   · 난이도: 타이틀에서 1단계(쉬움, 기본) / 2단계(도전, 기존) 잠금 없이 선택(.dp-chip)
   ========================================================================== */
(function () {
  'use strict';

  var D = window.ARC3U2, A = window.Art3U2, SFX = window.SFX3U2;
  var KEY = window.ArcadeSave.key(D.unit, D.gameId);
  var SAVE_VERSION = 2;

  function $(id) { return document.getElementById(id); }
  var el = {};
  ['cv-title', 'btn-start', 'btn-continue', 'btn-timeattack', 'btn-endless', 'btn-challenge', 'btn-records',
    'title-best', 'btn-reset', 'btn-sound', 'btn-how', 'btn-intro-back', 'intro-step', 'intro-dots',
    'intro-badge', 'intro-name', 'intro-concept', 'intro-text', 'intro-tip', 'intro-rounds', 'btn-intro-go',
    'cv', 'wrap', 'cabinet', 'prompt', 'timerfill', 'hud-badge', 'hud-name', 'hud-dots', 'hud-time',
    'res-solved', 'res-combo', 'pill-combo', 'hud-energy', 'hud-score', 'feed',
    'side-guide-stage', 'side-guide', 'side-progress', 'side-run', 'side-concept', 'side-codes',
    'side-keys', 'side-note',
    'clear-badge', 'clear-title', 'clear-conc', 'clear-rows', 'btn-clear-next', 'btn-clear-report',
    'btn-clear-home', 'combo-pop', 'toast', 'help', 'btn-help-close', 'btn-home', 'btn-pause',
    'chips', 'padhint', 'stage-banner', 'pause', 'play-head', 'pause-stage', 'pause-score', 'pause-rows',
    'btn-resume', 'btn-pause-restart', 'btn-pause-sound', 'btn-pause-exit',
    'report-mount', 'report-cert', 'report-best', 'report-carts', 'record-ribbon', 'btn-report-again',
    'btn-report-stage', 'btn-report-home', 'records-mount', 'btn-records-back', 'btn-records-campaign',
    'btn-records-ta', 'btn-records-clear', 'diff-pick', 'diff-note', 'hud-lv', 'help-level', 'fact-count'].forEach(function (k) { el[k.replace(/-/g, '_')] = $(k); });

  el.app = document.querySelector('.app');          /* 모달(도움말)이 열린 동안 배경을 inert로 잠그는 대상 */
  el.play_shell = document.querySelector('.play-shell');   /* 일시정지 창이 열린 동안 배경을 inert로 잠그는 대상(일시정지 창은 .play-shell 밖) */

  var ctx = el.cv.getContext('2d');
  var tctx = el.cv_title ? el.cv_title.getContext('2d') : null;

  var screen = 'title';
  var mode = 'campaign';
  var tier = 1;   /* 지금 고른 단계 — 1단계(쉬움, 기본) / 2단계(도전, 기존) */
  var S = null, run = null;
  var view = { w: 344, h: 574, dpr: 1, wide: false, u: 1 };
  var lastTs = 0, titleT = 0;
  var navAt = 0;    /* 화면 전환 시각 — 전환 직후 Enter 연타가 다음 화면으로 새지 않게 */
  var taskAt = 0;   /* 새 문항이 뜬 시각 — 문항이 뜨자마자 Enter·Space 연타로 제출되지 않게 */
  /* 60초 타임어택 시작 유예 — 배너와 첫 문제를 읽는 동안 60초를 깎지 않는다.
     형제 단원과 같은 1.55초, 모션 줄이기 설정에서는 0.95초. */
  var TA_GRACE = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 0.95 : 1.55;

  /* 오개념 코드 → 표시 이름·한 줄 설명. 모르는 코드/시간 초과가 원시 코드로 노출되지 않게 한다. */
  function codeInfo(k) {
    if (D.codes && Object.prototype.hasOwnProperty.call(D.codes, k)) return D.codes[k];
    if (k === 'timeout') return { label: '시간 초과', note: '시간 안에 마치지 못했어요.' };
    return { label: '기타 오답', note: '' };
  }
  /* 저장·집계에 받아들이는 오개념 열쇠 — 데이터의 오개념 코드와 'timeout'만.
     예전에는 손상 저장값의 'constructor'(Object 함수가 반환돼 이름이 빈칸)·'<img…>'·낯선 코드가
     그대로 남아 기록실과 오개념 경보에 이름 없는 줄로 찍혔다 */
  function knownCode(k) {
    return k === 'timeout' || !!(D.codes && Object.prototype.hasOwnProperty.call(D.codes, k));
  }

  var STAGE_GUIDE = [
    ['빔 크러셔로 식 카드 부수기', '같은 차수 조각 겹쳐 뭉치기', '결과 접시에 올려 검산'],
    ['빔이 뿌린 네 조각 확인하기', '같은 차수 두 조각 겹치기', '접시에 올려 검산'],
    ['부스러기 조각은 통에 버리기', '지워지는 조각은 0으로 사라뜨리기', '접시에 올려 검산'],
    ['크레인으로 공통인수 들어 올리기', '맞는 괄호 조각 홈에 끼우기', '타워 한 층 세우기'],
    ['곱이 c, 합이 b인 두 수 찾기', '공통인수 먼저 빼고 끝까지', '타워 네 층 세워 성문 열기']
  ];
  var STAGE_MIN = ['약 3분', '약 4분', '약 4분', '약 4분', '약 5분'];
  var STAGE_GUIDE_EASY = [
    ['식 카드 확인하고 빔으로 부수기', '같은 차수 조각 겹쳐 뭉치기', '결과 접시에 올려 검산'],
    ['빔이 뿌린 네 조각 확인하기', '같은 차수 두 조각 겹치기', '접시에 올려 검산'],
    ['합과 차의 곱 — 가운데 항 지우기', '계수도 제곱해 조각 겹치기', '접시에 올려 검산'],
    ['크레인으로 공통인수 들어 올리기', '맞는 괄호 조각 홈에 끼우기', '타워 한 층 세우기'],
    ['곱이 c, 합이 b인 두 수 찾기', '맞는 괄호 두 개 끼우기', '타워 두 층 세워 성문 열기']
  ];
  var STAGE_MIN_EASY = ['약 2분', '약 2분', '약 3분', '약 3분', '약 2분'];

  /* ------------------------------------------------------------------ save
     v2: 1단계(쉬움)·2단계(도전)의 진행·최고 기록을 단계별로 나눠 저장한다.
     v1(평면 stage·cleared·best·stageBest)은 저장돼 있던 단계 자리에 그대로 옮겨 온다. */
  function defaultSave() {
    return {
      version: SAVE_VERSION, tier: 1, tierPicked: false, plays: 0,
      stage: 0, cleared: false, best: {},   /* 하위 호환 요약 — 난이도별 값에서 syncCompat()이 다시 계산한다 */
      stageLv: { '1': 0, '2': 0 }, clearedLv: { '1': false, '2': false },
      bestLv: { '1': {}, '2': {} }, stageBestLv: { '1': {}, '2': {} },
      timeattack: {}, endless: {}, challenge: {}, misses: {},
      /* [R8] 단계별 누적 걸린 시간(ms) — 타이틀에서 이어하기로 돌아와도 앞서 깬 스테이지의 시간까지 합친다 */
      elapsedLv: { '1': 0, '2': 0 }, updatedAt: ''
    };
  }
  var save = defaultSave();
  /* [R8] 저장값은 자기 키(hasOwnProperty)만 읽는다 — 프로토타입 이름(__proto__·constructor·
     hasOwnProperty…)이 섞여도 진행·기록으로 새지 않게 */
  function own(o, k) { return !!o && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k); }

  function lvKey() { return tier === 2 ? '2' : '1'; }
  function progStage() { return Math.max(0, Math.min(stageList().length, parseInt(save.stageLv[lvKey()], 10) || 0)); }
  function progCleared() { return !!save.clearedLv[lvKey()]; }
  function curBest() { return save.bestLv[lvKey()] || {}; }
  function curStageBest() { return save.stageBestLv[lvKey()] || {}; }

  /* 손상된 저장값 방어 — 배열·문자열·숫자·null 이 들어오면 그 자리를 기본값으로 되돌린다.
     예전에는 stageLv: [1,2] · clearedLv: "yes" 같은 값이 그대로 통과해 '0/5(완주)'처럼
     기록이 있는 척하거나, grade 문자열이 innerHTML 로 들어갔다. */
  function isPlain(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  /* 숫자·숫자 문자열만 읽는다 — Number([5])=5 · Number(true)=1 처럼 배열·불리언이 숫자로 새던 것 차단 */
  function toNum(v) {
    if (typeof v === 'number') return isFinite(v) ? v : null;
    if (typeof v === 'string' && v.trim() !== '') { var n = Number(v); return isFinite(n) ? n : null; }
    return null;
  }
  function cleanNum(v, min, max) {
    var n = toNum(v);
    if (n === null) return null;
    if (!isFinite(n)) return null;
    if (min !== undefined && n < min) n = min;
    if (max !== undefined && n > max) n = max;
    return n;
  }
  var SCORE_CAP = 9999999, COUNT_CAP = 99999, MISS_CAP = 9999, SOLVED_CAP = 9999, ELAPSED_CAP = 21600000;
  /* [R8] 단계별 누적 걸린 시간 — 0..6시간 정수 ms만 남긴다 */
  function cleanElapsed(v) {
    var out = { '1': 0, '2': 0 };
    if (!isPlain(v)) return out;
    ['1', '2'].forEach(function (k) {
      var n = toNum(own(v, k) ? v[k] : null);
      out[k] = (n === null || n < 0) ? 0 : Math.min(ELAPSED_CAP, Math.round(n));
    });
    return out;
  }
  /* 저장값 비교용 정규 문자열 — 열쇠 순서가 달라도 같은 내용이면 같게 본다(정상 저장은 재기록 없음) */
  function canon(v) {
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}';
  }
  /* 등급은 실제로 나오는 S·A·B·C 한 글자만 — 손상 저장값의 'S+'·'SSS'·'<img…>'가
     기록실·타이틀·허브 요약으로 새어 나가지 않게 */
  function cleanGrade(v) {
    return (typeof v === 'string' && /^[SABC]$/.test(v)) ? v : '';
  }
  function cleanBest(o) {
    if (!isPlain(o)) return {};
    var out = {};
    var sc = cleanNum(own(o, 'score') ? o.score : null, 0, SCORE_CAP); if (sc !== null) out.score = Math.round(sc);
    /* 점수 없는 등급은 버린다 — 0점인데 등급 배지만 붙어 보이는 손상 저장 방지 */
    var gr = cleanGrade(own(o, 'grade') ? o.grade : null); if (gr && out.score > 0) out.grade = gr;
    var ac = cleanNum(own(o, 'accuracy') ? o.accuracy : null, 0, 1); if (ac !== null) out.accuracy = ac;
    /* 점수 0(음수·0 클램프 포함)짜리 빈 기록은 버린다 — '최고 0점'처럼 기록이 있는 척하지 않게 */
    if (!(out.score > 0)) return {};
    return out;
  }
  function cleanMode(o) {
    if (!isPlain(o)) return {};
    var out = {};
    var scRaw = toNum(own(o, 'score') ? o.score : null); if (scRaw !== null && scRaw >= 0) out.score = Math.min(SCORE_CAP, Math.round(scRaw));
    var svRaw = toNum(own(o, 'solved') ? o.solved : null); if (svRaw !== null && svRaw >= 0) out.solved = Math.min(SOLVED_CAP, Math.floor(svRaw));
    var ac = cleanNum(own(o, 'accuracy') ? o.accuracy : null, 0, 1); if (ac !== null) out.accuracy = ac;
    var gr = cleanGrade(own(o, 'grade') ? o.grade : null); if (gr && out.score > 0) out.grade = gr;
    if (own(o, 'cleared') && o.cleared === true) out.cleared = true;
    return out;
  }
  function cleanStageBest(o) {
    var out = {};
    if (!isPlain(o)) return out;
    Object.keys(o).forEach(function (si) {
      if (!/^\d+$/.test(si)) return;
      var idx = parseInt(si, 10);
      if (!(idx >= 0) || idx >= D.stages.length) return;   /* 스테이지 수 밖의 열쇠('9'·'constructor'·'__proto__')는 버린다 */
      var c = cleanBest(o[si]);
      if (c.score > 0) out[String(idx)] = c;
    });
    return out;
  }
  /* 오개념 집계 정제 — 아는 코드와 'timeout'만, 1~MISS_CAP 정수만 받는다 */
  function cleanMisses(o) {
    var out = {};
    if (!isPlain(o)) return out;
    Object.keys(o).forEach(function (k) {
      if (!knownCode(k)) return;
      var c = toNum(o[k]);
      if (c === null) return;
      c = Math.floor(c);
      if (isFinite(c) && c > 0) out[k] = Math.min(MISS_CAP, c);
    });
    return out;
  }

  function loadSave() {
    var rawHad = false, rawStr = '';
    try { var s0 = window.localStorage.getItem(KEY); rawHad = s0 !== null; rawStr = s0 || ''; } catch (e0) { rawHad = false; rawStr = ''; }
    var rawOrig = null;
    if (rawStr) { try { rawOrig = JSON.parse(rawStr); } catch (e1) { rawOrig = null; } }
    var raw = window.ArcadeSave.clone(rawOrig);
    save = defaultSave();
    if (isPlain(raw)) {
      save.tier = (own(raw, 'tier') && raw.tier === 2) ? 2 : 1;
      save.tierPicked = own(raw, 'tierPicked') && raw.tierPicked === true;
      var rawPlays = toNum(own(raw, 'plays') ? raw.plays : null);
      save.plays = rawPlays === null ? 0 : Math.min(COUNT_CAP, Math.max(0, Math.floor(rawPlays)));
      var stLen = D.stages.length;
      if (isPlain(raw.stageLv)) {
        ['1', '2'].forEach(function (k) {
          var sv = toNum(own(raw.stageLv, k) ? raw.stageLv[k] : null);
          save.stageLv[k] = sv === null ? 0 : Math.max(0, Math.min(stLen, Math.floor(sv)));
          save.clearedLv[k] = isPlain(raw.clearedLv) && own(raw.clearedLv, k) && raw.clearedLv[k] === true;
          /* 완주했는데 진행도가 덜 찬 손상 저장은 '진행 2/5 (완주)'처럼 어긋나 보이지 않게 5/5로 맞춘다 */
          if (save.clearedLv[k] && save.stageLv[k] < stLen) save.stageLv[k] = stLen;
          save.bestLv[k] = (isPlain(raw.bestLv) && own(raw.bestLv, k)) ? cleanBest(raw.bestLv[k]) : {};
          save.stageBestLv[k] = (isPlain(raw.stageBestLv) && own(raw.stageBestLv, k)) ? cleanStageBest(raw.stageBestLv[k]) : {};
        });
      } else {
        var k0 = save.tier === 2 ? '2' : '1';
        var sv0 = toNum(own(raw, 'stage') ? raw.stage : null);
        save.stageLv[k0] = sv0 === null ? 0 : Math.max(0, Math.min(stLen, Math.floor(sv0)));
        save.clearedLv[k0] = own(raw, 'cleared') && raw.cleared === true;
        if (save.clearedLv[k0] && save.stageLv[k0] < stLen) save.stageLv[k0] = stLen;
        save.bestLv[k0] = cleanBest(own(raw, 'best') ? raw.best : null);
        save.stageBestLv[k0] = cleanStageBest(own(raw, 'stageBest') ? raw.stageBest : null);
      }
      var taRaw = own(raw, 'timeattack') ? raw.timeattack : (own(raw, 'ta') ? raw.ta : null);
      save.timeattack = cleanMode(taRaw);
      save.endless = cleanMode(own(raw, 'endless') ? raw.endless : null);
      save.challenge = cleanMode(own(raw, 'challenge') ? raw.challenge : null);
      save.misses = cleanMisses(own(raw, 'misses') ? raw.misses : null);
      save.elapsedLv = cleanElapsed(own(raw, 'elapsedLv') ? raw.elapsedLv : null);
      /* updatedAt은 ISO 날짜·시각 형태만 — 숫자·문장·'2026-99-99' 같은 값은 버린다 */
      var ua = own(raw, 'updatedAt') ? raw.updatedAt : null;
      save.updatedAt = (typeof ua === 'string' && ua.length <= 40 &&
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?([+-]\d{2}:\d{2}|Z)?$/.test(ua) &&
        isFinite(Date.parse(ua))) ? ua : '';
    }
    /* 기본은 1단계(쉬움) — 타이틀에서 2단계를 직접 고른 기록(tierPicked)이 있을 때만 2단계로 기억한다. */
    tier = (save.tierPicked && save.tier === 2) ? 2 : 1;
    syncCompat();
    /* [R8] 정제한 결과가 저장된 원문과 다르면(상한 넘은 점수·거대 수·음수·배열/문자열·프로토타입 열쇠)
       곧바로 다시 저장한다 — 화면만 정리되고 저장소에는 손상값이 그대로 남던 것. 정상 저장은
       내용이 같아 재기록하지 않는다(updatedAt 유지).
       [R9] 빈 문자열('') 저장값도 손상값이다 — getItem이 null이 아닌데 내용이 비면 저장이
       있었다고 보고 기본값으로 다시 쓴다(종전에는 rawStr이 ''라 재기록을 빠져나갔다). */
    if (rawHad && (!rawStr || !isPlain(rawOrig) || canon(save) !== canon(rawOrig))) writeSave();
  }
  /* 하위 호환 요약값 — 중3 허브(hub.js)와 옛 기록이 읽는 최상위 stage·cleared·best를
     난이도별 값(stageLv·clearedLv·bestLv)에서 항상 다시 계산해 채운다.
     진행도는 두 단계 중 최대, 클리어는 둘 중 하나라도 true, best는 score가 더 높은 객체.
     예전에는 v2 저장값에 stage·cleared·best가 없어 허브가 이 단원을 '시작 전'으로 보여 줬다. */
  function syncCompat() {
    if (!save) return;
    var s1 = Math.max(0, Math.min(D.stages.length, parseInt(save.stageLv && save.stageLv['1'], 10) || 0));
    var s2 = Math.max(0, Math.min(D.stages.length, parseInt(save.stageLv && save.stageLv['2'], 10) || 0));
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
        grade: cleanGrade(top.grade),
        accuracy: Math.max(0, Math.min(1, (typeof top.accuracy === 'number' && isFinite(top.accuracy)) ? top.accuracy : 0))
      }
      : {};
  }
  function writeSave() {
    save.version = SAVE_VERSION;
    save.tier = tier;
    syncCompat();                       /* 최상위 stage·cleared·best는 항상 두 단계 통합 요약값으로 */
    save.updatedAt = window.ArcadeSave.nowIso();
    window.ArcadeSave.write(KEY, save);
  }

  /* --------------------------------------------------- 난이도 1단계 / 2단계
     1단계(쉬움)는 data.js의 사본(STAGES_EASY, 14문항)과 개념 확인 생성 풀을 쓰고,
     제한 시간 1.5배, 수정 6개(보스 5개), 오답 허용 4회, 보스 2문항, 조각 비행 1.3배 천천히.
     2단계(도전)는 원본 STAGES(16문항)·생성 풀·제한 시간·보스 4문항 그대로(기존 난이도). */
  function tierInfo() { return D.tierInfo(tier); }
  function stageList() { return D.stagesFor ? D.stagesFor(tier) : D.stages; }
  function tierTotal() {
    var list = stageList(), n = 0;
    for (var i = 0; i < list.length; i++) n += list[i].rounds.length;
    return n;
  }

  /* ------------------------------------------------------------------ util */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  var SUPMAP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', 'm': 'ᵐ', 'n': 'ⁿ', '+': '⁺', '−': '⁻', '-': '⁻' };
  function plain(s) {
    return String(s || '').replace(/<sup>(.*?)<\/sup>/g, function (_, t) {
      return t.split('').map(function (ch) { return SUPMAP[ch] || ch; }).join('');
    }).replace(/<[^>]*>/g, '');
  }
  function supHtml(s) { return esc(s).replace(/\^(-?[0-9])/g, '<sup>$1</sup>'); }
  function now() { return Date.now(); }
  function elapsed() {
    if (!run) return 0;
    var p = run.pauseStart ? now() - run.pauseStart : 0;
    /* [R8] 이어하기로 돌아온 판은 앞서 깬 스테이지들의 누적 시간(priorMs)을 더한다 */
    return Math.max(0, now() - run.startAt - run.pauseMs - p + (run.priorMs || 0));
  }
  function savedElapsed() {
    return Math.min(ELAPSED_CAP, Math.max(0, parseInt(save && save.elapsedLv && save.elapsedLv[lvKey()], 10) || 0));
  }
  /* [R8] 정답률·최고 콤보는 판(run) 전체 기준 — 클리어 화면·사이드 패널·일시정지가 스테이지
     한 판만의 값을 보여, ①을 실수 없이 깨고 ②에서 한 번 틀리면 클리어 '75%' vs 바로 이어지는
     리포트 '86%', ②에서 틀린 직후 사이드 '0%' vs '86%', 마지막 클리어 '최고 콤보 2' vs 리포트 '3'로
     어긋났다. 리포트·인증서와 같은 값으로 통일한다. */
  function runAcc() { return (run && run.attempts) ? run.correct / run.attempts : 0; }
  function runMaxCombo() { return Math.max((run && run.maxCombo) || 0, (S && S.maxCombo) || 0); }
  function hitRect(r, x, y, pad) {
    var q = pad || 0;
    return x >= r.x - r.w / 2 - q && x <= r.x + r.w / 2 + q && y >= r.y - r.h / 2 - q && y <= r.y + r.h / 2 + q;
  }
  function copyObj(x) { var o = {}; Object.keys(x).forEach(function (k) { o[k] = x[k]; }); return o; }
  /* 문항 사본 — 데이터 원본은 그대로 두고, 이번 판에 쓸 사본의 선택지·조각 순서를 섞는다.
     고정 문항은 정답이 늘 첫 번째 선택지에 있어서 그대로 두면 '1번 누르기'로 풀린다. */
  function cloneTask(r) {
    var o = {};
    Object.keys(r).forEach(function (k) { o[k] = r[k]; });
    if (r.cards) o.cards = shuffle(r.cards.slice());
    if (r.chips) o.chips = shuffle(r.chips.map(copyObj));
    if (r.crane) {
      o.crane = copyObj(r.crane);
      o.crane.opts = shuffle(r.crane.opts.map(copyObj));
    }
    if (r.pieces) {
      var list = r.pieces.map(copyObj);
      (r.slag || []).forEach(function (p) { var c = copyObj(p); c.slag = true; list.push(c); });
      o.pieces = shuffle(list);
      o.slag = [];
    }
    return o;
  }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ------------------------------------------------------------- 수식 도구 */
  function fmtNum(n) { return String(n).replace('-', '−'); }
  var ORDER = ['x2', 'x', 'r6', 'c'];
  function kindLabel(k, c) {
    if (k === 'c') return fmtNum(c);
    if (k === 'x2') {
      if (c === 1) return 'x^2';
      if (c === -1) return '−x^2';
      return fmtNum(c) + 'x^2';
    }
    if (k === 'x') {
      if (c === 1) return 'x';
      if (c === -1) return '−x';
      return fmtNum(c) + 'x';
    }
    if (k === 'r6') {
      if (c === 1) return '√6';
      if (c === -1) return '−√6';
      return fmtNum(c) + '√6';
    }
    return fmtNum(c);
  }
  function polyLabel(map) {
    var out = '';
    ORDER.forEach(function (k) {
      var c = map[k] || 0;
      if (!c) return;
      var lab = kindLabel(k, c);
      if (!out) out = lab;
      else if (lab.charAt(0) === '−') out += ' − ' + lab.slice(1);
      else out += ' + ' + lab;
    });
    return out || '0';
  }
  /* (a x + b) 로 정확히 나누어떨어지면 몫 {x2:0, x:q1, c:q0}, 아니면 null */
  function divideByLinear(P, a, b) {
    if (!a) return null;
    var p2 = P.x2 || 0, p1 = P.x || 0, p0 = P.c || 0;
    var q1 = 0;
    if (p2) {
      if (p2 % a !== 0) return null;
      q1 = p2 / a;
    }
    var num = p1 - b * q1;
    if (num % a !== 0) return null;
    var q0 = num / a;
    if (b * q0 !== p0) return null;
    return { x2: 0, x: q1, c: q0 };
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
    if (name === 'play') { layout(); SFX.bgmStart(); }
    else {
      SFX.bgmStop(); document.body.classList.remove('fever');
      /* [R6] 타이틀 미리보기 캔버스는 화면이 보일 때만 상자를 잴 수 있다 — 플레이·기록실에서
         창을 회전·확대한 뒤 타이틀로 돌아오면 숨은 상태에서 잡힌 320×320 기본 크기로 그대로
         남아 그림이 찌그러졌다. 타이틀을 보여 준 직후 실제 상자 크기로 다시 맞춘다. */
      if (name === 'title') sizeTitle();
    }
    syncModalInert();
    window.scrollTo(0, 0);
  }

  /* 모달이 열린 동안 배경을 inert로 잠근다 — 포인터·Tab·스크린리더가 뒤 화면으로 새지 않게.
     도움말(#help)은 .app 밖에 있어 .app 전체를, 일시정지(#pause)는 .screen[data-screen=play]
     안에 있어 배경인 .play-shell만 잠근다(일시정지 창 자체는 inert가 되지 않는다). */
  function syncModalInert() {
    var helpOn = !!(el.help && el.help.classList.contains('on'));
    var pauseOn = !!(S && S.paused);
    try {
      if (el.app && 'inert' in el.app) el.app.inert = helpOn;
      if (el.play_shell && 'inert' in el.play_shell) el.play_shell.inert = pauseOn;
    } catch (e) {}
  }
  function toast(msg) {
    if (!el.toast) return;
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.toast.classList.remove('show'); }, 2300);
  }
  function comboPop(txt) {
    if (!el.combo_pop) return;
    el.combo_pop.textContent = txt;
    el.combo_pop.classList.remove('show');
    void el.combo_pop.offsetWidth;
    el.combo_pop.classList.add('show');
  }

  /* ---------------------------------------------------------------- 레이아웃 */
  function layout() {
    var shell = document.querySelector('.play-shell');
    var hudEl = document.querySelector('.hud');
    var headEl = document.querySelector('.play-head');
    var ctlEl = document.querySelector('.controls');
    var cw = Math.max(300, el.cabinet ? el.cabinet.clientWidth : 360);
    var shellH = shell ? shell.clientHeight : 0;
    if (shellH < 200) shellH = window.innerHeight - 20;
    var used = (hudEl ? hudEl.offsetHeight : 44) + (headEl ? headEl.offsetHeight : 46) +
      (ctlEl ? ctlEl.offsetHeight : 18) + 26;
    /* 종횡비 계산용 ch는 230 밑값을 두고, 실제 높이 상한은 가용 높이 availH —
       가로로 짧은 화면(740×420 등)에서 밑값이 실제 자리보다 커서 캔버스가 cabinet 밖으로 넘쳐
       조작 안내·버튼을 가렸다(형제 단원 unit6-geom의 layout과 같은 상한 클램프). */
    var availH = Math.max(140, shellH - used);
    var vw = window.innerWidth, vh = window.innerHeight;
    /* [R6] 가로로 눕힌 작은 화면(740×420·844×390·667×375·915×412·568×320)은 0.60 세로 틀과
       238×300 하한 때문에 캔버스가 238px 기둥으로 줄거나 cabinet 밖으로 넘쳐 프롬프트·칩을
       덮었다 — 가로 비율을 화면에 맞추고 하한은 들어갈 수 있는 높이(ch) 안에서만 지킨다 */
    var land = vw > vh && vh <= 520;
    var wideLand = vw >= 640 && vw > vh * 1.3;
    var ch = Math.max(land ? 110 : 230, availH);
    /* 모바일 풀블리드: 600px 이하 세로 화면에서는 캔버스가 좌우 여백·흰 액자
       없이 화면 폭을 그대로 꽉 채우고, 높이는 cabinet의 남은 세로 공간을 모두
       쓴다. 종전 0.60 고정 비율은 360×640에서 폭 278px(77.2%)로 줄고
       390×844·412×915에서도 좌우 4px+흰 테두리가 남았다. park.css 풀블리드
       규칙과 같은 기준. 768 태블릿·PC 와이드(1280×720·1920×945)와 가로로 눕힌
       휴대폰 레이아웃은 기존 그대로 둔다. */
    var fullBleed = vw <= 600 && vh >= vw;
    var asp, w, h;
    if (fullBleed) {
      /* CSS(@media ≤600px 세로)에서 cabinet 패딩·화면 좌우 패딩이 0이고
         cabinet이 flex:1 1 0이므로, cabinet의 client 크기가 곧 화면에 꽉 찬
         캔버스 크기다 */
      w = Math.floor(el.cabinet.clientWidth || vw);
      h = Math.floor(el.cabinet.clientHeight || 400);
      asp = w / Math.max(1, h);
    } else {
      if (vw >= 1024) asp = clamp(cw / ch, 1.45, 1.90);
      else if (wideLand) asp = clamp(cw / ch, 1.26, 1.90);
      else if (vw >= 768) asp = (cw / ch > 1.12) ? 1.42 : 0.84;
      else asp = land ? clamp(cw / ch, 1.10, 1.80) : 0.60;
      w = Math.min(cw, vw - 6); h = w / asp;
      if (h > ch) { h = ch; w = h * asp; }
      w = Math.round(w); h = Math.round(h);
      if (land) {
        w = Math.max(160, w); h = Math.max(110, h);
        if (h > availH) h = Math.max(100, Math.floor(availH));
        if (w > cw) w = Math.max(160, Math.floor(cw));
      } else {
        w = Math.max(238, w);
        /* 하한 300px을 고정으로 두면 가로로 짧은 화면에서 캔버스가 cabinet 밖으로 넘친다 —
           h를 가용 높이 availH 안쪽으로 묶는다 */
        h = Math.min(Math.max(300, h), Math.round(availH));
      }
    }

    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var changed = (w !== view.w || h !== view.h || dpr !== view.dpr);
    el.wrap.style.width = w + 'px';
    el.wrap.style.height = h + 'px';
    el.wrap.style.maxWidth = '100%';

    el.cv.width = Math.round(w * dpr);
    el.cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    view.w = w; view.h = h; view.dpr = dpr;
    view.wide = w / h > 1.12;
    view.full = fullBleed;
    var u = Math.min(w / 360, h / 560);
    if (view.wide) u *= 1.16;
    view.u = clamp(u, 0.72, 2.2);

    if (S && S.task) { if (changed) rebuildGeo(); syncChips(); syncPadHint(); syncSideKeys(); }
    if (screen === 'title') sizeTitle();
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

  function sizeTitle() {
    if (!el.cv_title) return;
    var box = el.cv_title.parentNode.getBoundingClientRect();
    /* [R6] 숨은 화면에서는 상자가 0×0이다 — 320×320 기본값으로 굳지 않고 그대로 둔다 */
    var w = Math.round(box.width), h = Math.round(box.height);
    if (!w || !h) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    el.cv_title.width = Math.round(w * dpr);
    el.cv_title.height = Math.round(h * dpr);
    tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    el.cv_title._w = w; el.cv_title._h = h;
  }

  /* ------------------------------------------------------------------ 모드 풀
     1단계(쉬움)는 STAGES_EASY 14문항 + EASY_POOL 16문항(작은 수·한 개념씩)을 섞는다. */
  function makePool() {
    var p = [];
    var list = stageList();
    list.forEach(function (st, si) {
      st.rounds.forEach(function (r, ri) {
        var t = cloneTask(r);
        t._si = si; t._ri = ri;
        p.push(t);
      });
    });
    if (tier === 1 && D.easyPool) {
      D.easyPool.forEach(function (r, i) {
        var t = cloneTask(r);
        t._si = r._si || 0; t._ri = 100 + i;
        p.push(t);
      });
    }
    return shuffle(p);
  }
  function challengePool() {
    var keys = (D.challengeKeys && D.challengeKeys[tier]) || ['(x + 3)^2', '(2x + 1)^2', '(√3 + √2)(√3 − √2)', 'x^2 + 6x + 9', 'x^2 − x − 6'];
    var all = [];
    stageList().forEach(function (st, si) {
      st.rounds.forEach(function (r, ri) {
        var t = cloneTask(r); t._si = si; t._ri = ri; all.push(t);
      });
    });
    if (tier === 1 && D.easyPool) {
      D.easyPool.forEach(function (r, i) {
        var t = cloneTask(r); t._si = r._si || 0; t._ri = 100 + i; all.push(t);
      });
    }
    return keys.map(function (k) {
      for (var i = 0; i < all.length; i++) if (all[i].ex === k) return all[i];
      return null;
    }).filter(Boolean);
  }

  /* ------------------------------------------------------------------ 시작 */
  function newRun(m, stageIdx) {
    mode = m || 'campaign';
    /* [R8] 이어하기(진행 중인 다음 스테이지부터)는 앞서 깬 스테이지들의 누적 시간을 물려받는다.
       1스테이지부터 새로 시작하는 판('공방 시작'·다시 플레이·다른 모드)은 0에서 새로 센다. */
    var prior = 0, si = stageIdx || 0;
    if (mode === 'campaign') {
      save.elapsedLv = cleanElapsed(save.elapsedLv);
      if (si > 0) prior = savedElapsed();
      else save.elapsedLv[lvKey()] = 0;
    }
    run = {
      mode: mode, startAt: now(), pauseMs: 0, pauseStart: 0, priorMs: prior, clearedAtMs: null, stages: [], misses: {}, missMark: {},
      attempts: 0, correct: 0, firstTry: 0, total: 0, cleared: false, carry: 0, maxCombo: 0,
      answers: [], finalized: false, ended: false, elapsedMs: 0, newBest: false,
      stageSnap: null   /* 스테이지 시작 시점의 누적 기록 — '이 스테이지 다시' 때 버린 시도를 되돌린다 */
    };
    save.plays = Math.min(COUNT_CAP, (save.plays || 0) + 1);
    writeSave();
    startStage(si);
  }

  function startStage(idx) {
    var list = stageList();
    var st = list[Math.min(idx, list.length - 1)] || list[0];
    var energy = tier === 1 ? 6 : 5;
    if (mode === 'endless') energy = tier === 1 ? 4 : 3;
    else if (mode === 'challenge') energy = 1;
    else if (mode === 'timeattack') energy = 0;
    if (mode === 'campaign' && st.boss) energy = tier === 1 ? 5 : 4;

    var rounds = [];
    var towerMax = 4;
    if (mode === 'campaign') { rounds = st.rounds.map(cloneTask); towerMax = rounds.length; }
    else if (mode === 'challenge') { rounds = challengePool().map(cloneTask); towerMax = rounds.length; }
    else { rounds = []; towerMax = 5; }

    S = {
      mode: mode,
      stageIdx: mode === 'campaign' ? Math.min(idx, list.length - 1) : 0,
      phase: 'run',
      paused: false,
      t: 0,
      roundIdx: 0,
      rounds: rounds,
      pool: null,
      task: null,
      energy: energy, maxEnergy: Math.max(energy, 1),
      score: (mode === 'campaign' && run && run.carry) ? run.carry : 0,
      combo: 0, maxCombo: 0, feverT: 0,
      solved: 0,
      floors: 0, towerMax: towerMax, towerPop: 0, towerWobble: 0,
      leftMs: 0, limitMs: 1,
      clock: mode === 'timeattack' ? 60000 : 0,
      graceT: mode === 'timeattack' ? TA_GRACE : 0,
      cardIn: 0, shipT: 0, revealT: 0,
      shake: 0, flash: 0, flashCol: '#ffd166',
      sub: { wrongs: 0 },
      stageStats: { attempts: 0, correct: 0, firstTry: 0, total: 0 },
      particles: [], texts: [],
      st: null,
      chipsSig: 'init'
    };
    /* 수업 모드: 이 스테이지에 들어올 때의 누적 기록(시도·정답·오개념·세운 식)을 찍어 둔다.
       일시정지 → '이 스테이지 다시'로 버린 도중 시도가 리포트 정답률·등급·오개념에 남지 않게. */
    if (mode === 'campaign' && run) {
      run.stageSnap = {
        attempts: run.attempts, correct: run.correct, firstTry: run.firstTry, total: run.total,
        misses: JSON.parse(JSON.stringify(run.misses || {})), answers: (run.answers || []).length,
        maxCombo: run.maxCombo || 0
      };
    }
    if (el.chips) { el.chips.className = 'chips'; el.chips.innerHTML = ''; }
    document.body.classList.remove('fever');
    layout();
    show('play');
    if (mode === 'campaign' || mode === 'challenge') startRound(0);
    else nextTask();
    syncHud(); syncSide(); syncChips(); syncPadHint(); syncPrompt();
    showBanner();
    SFX.play(mode === 'campaign' && st.boss ? 'bossSpawn' : 'start');
    /* 타임어택은 시작 유예 1.55초 동안 60초를 고정하고, HUD 시계를 처음부터 '60초'로 보여 준다 */
    if (mode === 'timeattack') {
      if (run) run.startAt = now() + Math.round(TA_GRACE * 1000);
    }
    if (el.hud_time) {
      if (mode === 'timeattack') {
        el.hud_time.classList.add('on');
        el.hud_time.textContent = '60초';
        el.hud_time.classList.remove('hot');
      } else {
        el.hud_time.classList.remove('on');
        el.hud_time.classList.remove('hot');
      }
    }
  }

  function curStage() { var list = stageList(); return list[S ? S.stageIdx : 0] || list[0]; }
  function stageForSide() {
    if (mode === 'campaign') return curStage();
    if (S && S.task && S.task._si !== undefined) return stageList()[S.task._si] || stageList()[0];
    return stageList()[0];
  }

  function stageName() {
    if (mode === 'campaign') return curStage().name;
    if (mode === 'timeattack') return '60초 타임어택';
    if (mode === 'endless') return '무한 성형';
    return '챌린지';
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
    if (el.play_head) el.play_head.classList.add('banner-on');
    clearTimeout(showBanner._t);
    showBanner._t = setTimeout(function () {
      if (el.play_head) el.play_head.classList.remove('banner-on');
      if (el.stage_banner) el.stage_banner.classList.remove('on');
    }, 1900);
  }

  /* --------------------------------------------------------------- 라운드 */
  function limitFor(task) {
    var base = { card: 18, crush: 30, pull: 30 };
    var t = base[task.k] || 24;
    if (task.crane) t += 4;
    if (mode === 'campaign' && S.stageIdx === 0) t += 6;
    if (mode === 'timeattack') return 1e9;
    if (tier === 1) t = Math.round(t * 1.5 * 10) / 10;   /* 1단계(쉬움)는 제한 시간 1.5배 — 2단계는 기존 그대로 */
    if (mode === 'challenge') return t * 0.9;
    if (mode === 'endless') {
      var k = 1 - Math.min(0.45, S.t / 150);
      return Math.max(9, t * k);
    }
    return t;
  }

  function startRound(i) {
    S.roundIdx = i;
    var task = S.rounds[i];
    if (!task) { stageClear(); return; }
    beginTask(task);
  }

  function nextTask() {
    if (mode === 'challenge') {
      if (S.roundIdx + 1 < S.rounds.length) { startRound(S.roundIdx + 1); return; }
      endRun('challenge'); return;
    }
    if (!S.pool || !S.pool.length) S.pool = makePool();
    var t = S.pool.pop();
    beginTask(t);
  }

  function beginTask(task) {
    cancelDrag();          /* 지난 문항에서 잡고 있던 조각(pointercancel 없이 문항이 넘어간 경우)을 제자리로 돌린다 */
    S.task = task;
    taskAt = now();
    S.phase = 'run';
    S.sub = { wrongs: 0 };
    S.shipT = 0; S.revealT = 0;
    S.cardIn = 0;
    S.particles = []; S.texts = [];
    S.leftMs = limitFor(task) * 1000;
    S.limitMs = S.leftMs;
    buildTask(task);
    syncHud(); syncSide(); syncChips(); syncPadHint(); syncPrompt();
    if (el.feed) {
      clearTimeout(feed._t);   /* 지난 문항의 피드백 타이머가 새 문항 피드백을 일찍 끄지 않게 */
      el.feed.className = 'feed'; el.feed.innerHTML = '';
    }
    SFX.play('click');
  }

  /* ------------------------------------------------------------ 무대 만들기 */
  function buildTask(task) {
    var st = {
      kind: task.k, card: null, options: [], pieces: [], tray: null, chute: null, crusher: null,
      cells: [], slots: [], chips: [], crane: null, fired: false, beamT: 0, cracked: false, rayT: 0,
      sel: null, rem: null, picked: [], revealLabel: '', pieceDefs: [], crushGeo: null
    };
    S.st = st;
    if (task.k === 'crush') buildCrush(task, st);
    else if (task.k === 'pull') buildPull(task, st);
    else buildCard(task, st);
  }

  function buildCard(task, st) {
    var w = view.w, h = view.h, u = view.u, W = view.wide;
    var cw = W ? Math.min(340 * u, w * 0.36) : Math.min(240 * u, w * 0.68);
    var ch = W ? Math.min(116 * u, h * 0.19) : Math.min(100 * u, h * 0.17);
    var cx = W ? w * 0.44 : w * 0.47;
    var cy = W ? h * 0.24 : h * 0.22;
    st.card = { x: cx, y: cy, w: cw, h: ch, expr: task.ex, glow: 1, shake: 0 };
    var n = task.cards.length;
    /* 풀블리드(360×740·390×844 등)에서 세 선택지가 좌우 끝까지 닿아 맨 앞 카드의
       금색 테두리가 화면 가장자리에서 잘리지 않도록 좌우 8px 안전 여백을 남긴다. */
    var ow = W ? Math.min(210 * u, w * 0.20) : Math.min(100 * u, w * 0.252);
    var oh = W ? Math.min(84 * u, h * 0.135) : Math.min(68 * u, h * 0.105);
    var oy = W ? h * 0.54 : h * 0.515;
    var gap = 8 * u;
    var ox = W ? w * 0.44 : w * 0.42;
    st.optCX = ox; st.optY = oy;
    for (var i = 0; i < n; i++) {
      var x = ox + (i - (n - 1) / 2) * (ow + gap);
      st.options.push({
        i: i, x: x, y: oy, w: ow, h: oh, label: task.cards[i], ok: task.cards[i] === task.ok,
        state: 'idle', shake: 0, t: 0, pop: i * 0.06
      });
    }
  }

  function layoutCells(st) {
    var g = st.crushGeo, n = st.pieceDefs.length;
    st.cells = [];
    for (var i = 0; i < n; i++) {
      var r = Math.floor(i / g.cols), c = i % g.cols;
      var cnt = (r === g.rows - 1 && n % g.cols) ? (n % g.cols) : g.cols;
      var x = g.gx + (c - (cnt - 1) / 2) * (g.cellW + g.gap);
      var y = g.gy + (r - (g.rows - 1) / 2) * (g.cellH + g.gap);
      st.cells.push({ x: x, y: y, w: g.cellW, h: g.cellH });
    }
  }

  function buildCrush(task, st) {
    var w = view.w, h = view.h, u = view.u, W = view.wide;
    var cw = W ? Math.min(300 * u, w * 0.33) : Math.min(214 * u, w * 0.56);
    var ch = W ? Math.min(110 * u, h * 0.185) : Math.min(92 * u, h * 0.155);
    var cx = W ? w * 0.46 : w * 0.52;
    var cy = W ? h * 0.19 : h * 0.16;
    st.card = { x: cx, y: cy, w: cw, h: ch, expr: task.ex, glow: 1, shake: 0, crack: 0 };
    var s = W ? Math.min(64 * u, w * 0.08) : Math.min(52 * u, w * 0.135);
    st.crusher = { x: W ? w * 0.09 : w * 0.08, y: cy + ch * 0.12, s: s, dir: 1 };

    var list = [];
    task.pieces.forEach(function (p) { list.push({ k: p.k, c: p.c, slag: !!p.slag, code: p.code || null }); });
    (task.slag || []).forEach(function (p) { list.push({ k: p.k, c: p.c, slag: true, code: p.code }); });
    st.pieceDefs = list;

    var n = list.length;
    var cols = n > 4 ? 3 : 2;
    var rows = Math.ceil(n / cols);
    var gap = 9 * u;
    var cellW = cols === 3 ? Math.min(100 * u, w * 0.235) : Math.min(148 * u, w * 0.35);
    var cellH = Math.min(56 * u, h * 0.092);
    var gx = W ? w * 0.43 : w * 0.40;
    var gy = W ? h * 0.44 : h * 0.455;
    st.crushGeo = { cols: cols, rows: rows, cellW: cellW, cellH: cellH, gap: gap, gx: gx, gy: gy };
    layoutCells(st);

    var tw = W ? Math.min(480 * u, w * 0.42) : w * 0.72;
    var th = W ? Math.min(62 * u, h * 0.10) : Math.min(62 * u, h * 0.10);
    st.tray = { x: W ? w * 0.43 : w * 0.46, y: W ? h * 0.70 : h * 0.675, w: tw, h: th, active: false };

    st.chute = {
      /* 풀블리드에서도 오른쪽 끝 부스러기 통이 화면 가장자리에 붙지 않게 3% 여백을 둔다 */
      x: W ? w * 0.80 : w * 0.82, y: W ? h * 0.80 : h * 0.83,
      w: W ? Math.min(150 * u, w * 0.17) : w * 0.295,
      h: W ? Math.min(46 * u, h * 0.07) : Math.min(42 * u, h * 0.066),
      label: '부스러기'
    };
    initCrushPieces(st, false);
  }

  function initCrushPieces(st, immediate) {
    st.pieces = st.pieceDefs.map(function (def, i) {
      var cell = st.cells[i];
      return {
        id: i, k: def.k, c: def.c, slag: def.slag, code: def.code,
        x: cell.x, y: cell.y, home: { x: cell.x, y: cell.y },
        w: st.crushGeo.cellW, h: st.crushGeo.cellH,
        state: immediate ? 'grid' : 'hidden', flyT: immediate ? 1 : 0,
        label: kindLabel(def.k, def.c), tone: def.slag ? 'slag' : def.k,
        shake: 0, pop: 0, badge: def.slag ? '✕' : null
      };
    });
    st.sel = null;
    if (immediate) {
      st.fired = true; st.cracked = true; st.beamT = 0;
      if (st.card) st.card.crack = 1;
    } else {
      st.fired = false; st.cracked = false; st.beamT = 0; st.rayT = 0;
      if (st.card) st.card.crack = 0;
    }
  }

  function buildPull(task, st) {
    var w = view.w, h = view.h, u = view.u, W = view.wide;
    var cw = W ? Math.min(340 * u, w * 0.36) : Math.min(240 * u, w * 0.66);
    var ch = W ? Math.min(112 * u, h * 0.185) : Math.min(100 * u, h * 0.165);
    var cx = W ? w * 0.45 : w * 0.47;
    var cy = W ? h * 0.235 : h * 0.21;
    st.card = { x: cx, y: cy, w: cw, h: ch, expr: task.ex, show: task.ex, glow: 1, shake: 0 };

    st.crane = null;
    if (task.crane) {
      var s = W ? Math.min(86 * u, w * 0.10) : Math.min(62 * u, w * 0.16);
      var crx = W ? w * 0.80 : w * 0.86;
      var yTop = h * 0.025;
      var hookY = h * 0.125;
      var ow = W ? Math.min(160 * u, w * 0.15) : Math.min(82 * u, w * 0.205);
      var oh = W ? Math.min(42 * u, h * 0.064) : Math.min(40 * u, h * 0.058);
      var oy = W ? h * 0.072 : h * 0.062;
      var ox = W ? w * 0.42 : w * 0.35;
      var gap = 6 * u;
      var n = task.crane.opts.length;
      var opts = task.crane.opts.map(function (o, i) {
        return {
          i: i, label: o.lab, ok: !!o.ok,
          x: ox + (i - (n - 1) / 2) * (ow + gap), y: oy, w: ow, h: oh, shake: 0, pop: 0,
          state: 'idle', t: 0
        };
      });
      st.crane = {
        x: crx, s: s, yTop: yTop, hookY: hookY, hookX: crx + s * 0.58,
        opts: opts, hi: 0, lifted: false, lift: task.crane.lift || '',
        after: task.crane.after || task.ex, liftT: 0
      };
    }

    var slots = task.slots || 2;
    var sw = W ? Math.min(200 * u, w * 0.19) : Math.min(128 * u, w * 0.34);
    var sh = W ? Math.min(56 * u, h * 0.09) : Math.min(54 * u, h * 0.088);
    var sy = W ? h * 0.54 : h * 0.545;
    var sgap = 8 * u;
    st.slots = [];
    for (var i = 0; i < slots; i++) {
      st.slots.push({
        i: i, x: cx + (i - (slots - 1) / 2) * (sw + sgap), y: sy, w: sw, h: sh,
        filled: false, label: '', ok: false, shake: 0, pop: 0
      });
    }

    var cn = task.chips.length;
    /* 풀블리드에서 세 조각 줄이 화면 폭을 다 채워 놓으면(390×844·360×740 등) 양 끝 조각의
       금색 테두리가 잘리므로 폭 상한을 조금 낮춰 좌우 여백을 둔다. 768 태블릿 이상은 106u가 먼저 걸려 그대로다. */
    var chw = W ? Math.min(170 * u, w * 0.16) : Math.min(106 * u, w * 0.272);
    var chh = W ? Math.min(54 * u, h * 0.085) : Math.min(50 * u, h * 0.08);
    var rowDef;
    if (cn <= 3) rowDef = [cn];
    else if (cn === 4) rowDef = [2, 2];
    else rowDef = [3, 2];
    /* 괄호 조각 줄은 캔버스 아래쪽에 두되, 피드백 카드가 내려앉을 자리(아래 70px 안팎)를 비워 둔다 —
       피드백 카드가 조각을 가리지 않게. */
    var reserve = Math.min(h * 0.13, 70);
    var row2Y = h - reserve - chh * 0.5 - 4;
    var row1Y = row2Y - chh - 14 * u;
    var ys = rowDef.length === 1 ? [row2Y] : [row1Y, row2Y];
    var ccx = W ? w * 0.43 : w * 0.45;
    var cgap = 7 * u;
    st.chips = [];
    var idx = 0;
    rowDef.forEach(function (cnt, r) {
      for (var c = 0; c < cnt; c++) {
        var chip = task.chips[idx];
        if (!chip) break;
        st.chips.push({
          i: idx, a: chip.a, b: chip.b, lab: chip.lab,
          x: ccx + (c - (cnt - 1) / 2) * (chw + cgap), y: ys[r], w: chw, h: chh,
          state: 'idle', shake: 0, pop: 0, t: 0
        });
        idx++;
      }
    });
    st.rem = { x2: task.target.x2 || 0, x: task.target.x || 0, c: task.target.c || 0 };
    st.picked = [];
  }

  function rebuildGeo() {
    if (!S || !S.task) return;
    cancelDrag();          /* 리사이즈로 조각을 새로 만들기 전에 잡고 있던 드래그를 놓는다 — 옛 조각 참조가 새 판을 건드리지 않게 */
    var old = S.st;
    var keep = {
      wrongs: S.sub ? S.sub.wrongs : 0, phase: S.phase, left: S.leftMs, lim: S.limitMs,
      kind: old ? old.kind : '', fired: !!(old && old.fired), cardCrack: old && old.card ? old.card.crack : 0,
      selIdx: old && old.sel ? old.sel.id : -1,
      pieces: old && old.pieces ? old.pieces.map(function (p) {
        return { state: p.state, c: p.c, label: p.label, pop: p.pop, shake: p.shake };
      }) : null,
      opts: old && old.options ? old.options.map(function (o) { return { state: o.state, pop: o.pop, shake: o.shake, t: o.t }; }) : null,
      chips: old && old.chips ? old.chips.map(function (c) { return { state: c.state, pop: c.pop, shake: c.shake, t: c.t }; }) : null,
      slots: old && old.slots ? old.slots.map(function (s) { return { filled: s.filled, label: s.label, ok: s.ok }; }) : null,
      picked: old && old.picked ? old.picked.map(function (c) { return c.i; }) : [],
      rem: old && old.rem ? { x2: old.rem.x2 || 0, x: old.rem.x || 0, c: old.rem.c || 0 } : null,
      craneLifted: !!(old && old.crane && old.crane.lifted), craneHi: old && old.crane ? old.crane.hi : 0,
      cardShow: old && old.card ? old.card.show : undefined,
      revealLabel: old ? old.revealLabel : ''
    };
    buildTask(S.task);
    var st = S.st;
    S.phase = keep.phase; S.leftMs = keep.left; S.limitMs = keep.lim;
    if (S.sub) S.sub.wrongs = keep.wrongs;
    if (old && keep.kind === st.kind) {
      if (st.kind === 'crush' && keep.fired) {
        st.fired = true; st.beamT = 0; st.rayT = 0; st.cracked = true; st.card.crack = 1;
        st.pieces.forEach(function (p, i) {
          var kp = keep.pieces ? keep.pieces[i] : null;
          if (!kp) return;
          p.state = (kp.state === 'fly' || kp.state === 'drag') ? 'grid' : kp.state;
          p.c = kp.c; p.label = kp.label; p.pop = kp.pop || 0; p.shake = kp.shake || 0;
          if (p.state === 'tray') { p.x = st.tray.x; p.y = st.tray.y; }
        });
        if (keep.selIdx >= 0 && st.pieces[keep.selIdx] && st.pieces[keep.selIdx].state === 'grid') st.sel = st.pieces[keep.selIdx];
      } else if (st.kind === 'pull') {
        if (keep.craneLifted && st.crane) { st.crane.lifted = true; st.crane.liftT = 1; st.card.show = st.crane.after; }
        if (st.crane && keep.craneHi) st.crane.hi = Math.min(keep.craneHi, st.crane.opts.length - 1);
        if (keep.rem) st.rem = { x2: keep.rem.x2, x: keep.rem.x, c: keep.rem.c };
        st.chips.forEach(function (c, i) {
          var kc = keep.chips ? keep.chips[i] : null; if (!kc) return;
          c.state = kc.state; c.pop = kc.pop || 0; c.shake = kc.shake || 0; c.t = kc.t || 0;
        });
        st.slots.forEach(function (s, j) {
          var ks = keep.slots ? keep.slots[j] : null; if (!ks) return;
          s.filled = ks.filled; s.label = ks.label; s.ok = ks.ok;
        });
        st.picked = keep.picked.map(function (ci) { return st.chips[ci]; }).filter(function (c) { return c && c.state === 'used'; });
      } else if (st.kind === 'card') {
        st.options.forEach(function (o, i) {
          var ko = keep.opts ? keep.opts[i] : null; if (!ko) return;
          o.state = ko.state; o.pop = ko.pop || 0; o.shake = ko.shake || 0; o.t = ko.t || 0;
        });
      }
      st.revealLabel = keep.revealLabel;
    }
    syncHud(); syncSide(); syncChips(); syncPadHint(); syncSideKeys();
  }

  /* --------------------------------------------------------------- 진행 */
  function promptText() {
    var t = S && S.task;
    if (!t) return '';
    /* 크레인으로 공통인수를 들어 올린 뒤에는 안내 문장도 괄호 조각 끼우기로 바꾼다 */
    if (t.k === 'pull' && S.st && S.st.crane && S.st.crane.lifted) return '맞는 괄호 조각을 골라 홈에 끼워 타워를 세워요';
    return t.ask || '';
  }

  function syncPrompt() {
    if (!el.prompt) return;
    if (!S || !S.task) { el.prompt.innerHTML = ''; return; }
    el.prompt.innerHTML = '<span class="pm">' + esc(promptText()) + '</span>';
  }

  function addScore(base) {
    var gain = Math.round(base);
    S.score += gain;
    S.texts.push({ x: view.w * 0.5, y: view.h * 0.30, txt: '+' + gain, life: 0.9, col: '#e09a00', size: 16 * view.u });
    return gain;
  }
  function comboBonus(per) { return Math.min(S.combo, 12) * per; }

  function bumpFever() {
    if (S.combo >= 3 && S.feverT <= 0) {
      S.feverT = 5.0;
      document.body.classList.add('fever');
      SFX.play('fever');
      comboPop('피버 ×2');
    }
  }

  function feed(kind, title, body) {
    if (!el.feed) return;
    el.feed.className = 'feed on' + (kind === 'good' ? ' good' : '');
    el.feed.innerHTML = '<span class="ft">' + esc(title).replace(/\^(-?[0-9])/g, '<sup>$1</sup>') + '</span><span class="fb">' + body + '</span>';
    clearTimeout(feed._t);
    feed._t = setTimeout(function () { el.feed.classList.remove('on'); }, 3200);
  }
  function floatText(txt, x, y, col, size) {
    if (!S) return;
    S.texts.push({ x: x, y: y, txt: txt, life: 1.1, col: col || '#a97500', size: size || 13 * view.u });
  }
  function burstParticles(x, y, n, col) {
    if (!S) return;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 140;
      S.particles.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
        life: 0.5 + Math.random() * 0.4, r: 2 + Math.random() * 2.5,
        col: col || 'rgba(255,205,90,.95)'
      });
    }
  }

  function wrongOutcome(code) {
    if (!S || S.phase !== 'run') return;
    run.attempts++; S.stageStats.attempts++;
    var c = code || 'timeout';
    run.misses[c] = (run.misses[c] || 0) + 1;
    S.sub.wrongs++;
    S.combo = 0;
    S.shake = 1; S.flash = 0.8; S.flashCol = '#ef6f86';
    SFX.play('wrong');
    var info = codeInfo(c);
    var body = (S.task && S.task.fb) ? S.task.fb : info.note;
    feed('bad', info.label, esc(body));
    S.energy = Math.max(0, S.energy - 1);
    if (mode === 'campaign' && curStage().boss) {
      S.floors = Math.max(0, S.floors - 1);
      S.towerWobble = 1;
    }
    syncHud(); syncSide();
    /* 수정이 0이 되면 오답 횟수와 무관하게 먼저 처리한다 — 무한·챌린지는 즉시 종료,
       수업 모드는 긴급 수리. (같은 문항에서 4번째 오답이면 예전에는 정답 공개가 먼저 가로채
       수정 0개인 채로 다음 문항이 시작됐다.) */
    if (mode === 'campaign' && S.energy <= 0) repair();
    else if (mode !== 'campaign' && mode !== 'timeattack' && S.energy <= 0) { endRun('energy'); return; }
    if (S.sub.wrongs >= (tier === 1 ? 4 : 3)) { revealAnswer(); return; }   /* 1단계(쉬움)는 오답 4회까지 — 2단계는 기존 3회 */
  }

  function repair() {
    S.energy = tier === 1 ? 3 : 2;
    S.score = Math.max(0, S.score - 60);
    toast('긴급 수리 — 수정을 다시 세웠어요');
    SFX.play('lift');
    syncHud();
  }

  function timeout() {
    if (!S || S.phase !== 'run') return;
    run.attempts++; S.stageStats.attempts++;
    var c = 'timeout';
    run.misses[c] = (run.misses[c] || 0) + 1;
    S.sub.wrongs++;
    S.combo = 0;
    S.energy = Math.max(0, S.energy - 1);
    S.shake = 0.8; S.flash = 0.7; S.flashCol = '#ef6f86';
    SFX.play('wrong');
    feed('bad', '시간 초과', '시간 안에 마치지 못했어요. 정답을 확인하고 다음으로 넘어가요.');
    /* 보스전에서는 시간 초과도 실수 — 오답(wrongOutcome)과 같이 타워 한 층이 무너진다 */
    if (mode === 'campaign' && curStage().boss) {
      S.floors = Math.max(0, S.floors - 1);
      S.towerWobble = 1;
    }
    syncHud(); syncSide();
    if (mode !== 'campaign' && mode !== 'timeattack' && S.energy <= 0) { endRun('energy'); return; }
    if (mode === 'campaign' && S.energy <= 0) repair();
    revealAnswer();
  }

  function revealAnswer() {
    if (!S || S.phase !== 'run') return;
    S.phase = 'reveal';
    S.revealT = 0;
    run.total++; S.stageStats.total++;
    var t = S.task, st = S.st;
    st.revealLabel = t.out || '';
    if (t.k === 'card') st.options.forEach(function (o) { if (o.ok) o.state = 'good'; });
    if (t.k === 'pull') st.chips.forEach(function (c) { if (c.state === 'bad') c.state = 'idle'; });
    feed('bad', '정답은 ' + t.out, esc(t.fb || ''));
    syncHud(); syncSide();
  }

  function roundWon() {
    if (!S || S.phase !== 'run') return;
    var task = S.task;
    S.phase = 'ship'; S.shipT = 0;
    run.attempts++; S.stageStats.attempts++;
    run.correct++; S.stageStats.correct++;
    run.total++; S.stageStats.total++;
    if (S.sub.wrongs === 0) { run.firstTry++; S.stageStats.firstTry++; }
    S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
    if (run) run.maxCombo = Math.max(run.maxCombo || 0, S.maxCombo);   /* 캠페인 리포트는 마지막 스테이지가 아니라 판 전체 최고 콤보 */
    var ratio = (mode === 'timeattack') ? 1 : clamp(S.leftMs / Math.max(1, S.limitMs), 0, 1);
    var base = 120 + Math.round(70 * ratio) + comboBonus(10);
    if (S.feverT > 0) base *= 2;
    addScore(base);
    S.solved++;
    S.floors = Math.min(S.towerMax, S.floors + 1);
    S.towerPop = 1;
    S.flash = 0.5; S.flashCol = '#ffd166';
    SFX.play('correct');
    if (mode === 'campaign' && curStage().boss) SFX.play('bossHit');
    setTimeout(function () { if (screen === 'play' && S && !S.paused) SFX.play('tower'); }, 120);
    bumpFever();
    if (S.combo >= 3) comboPop('COMBO ' + S.combo);
    feed('good', '정답', '<b>' + supHtml(task.out) + '</b> — ' + esc(task.fb || ''));
    run.answers.push(task.out || '');
    syncHud(); syncSide();
  }

  function advance() {
    if (!S) return;
    if (mode === 'campaign' || mode === 'challenge') {
      var next = S.roundIdx + 1;
      if (next < S.rounds.length) startRound(next);
      else if (mode === 'campaign') stageClear();
      else endRun('challenge');
    } else {
      nextTask();
    }
  }

  function stageClear() {
    if (!S || S.phase === 'cleared') return;
    if (mode === 'campaign' && (!S.stageStats || S.stageStats.correct <= 0)) {
      SFX.play('wrong');
      restartStage();
      toast('한 문제도 맞히지 못했어요 — 이 스테이지를 다시 시작해요');
      return;
    }
    S.phase = 'cleared';
    SFX.play('clear');
    S.score += 180 + Math.max(0, S.energy) * 25;
    run.stages.push({
      badge: curStage().badge, name: curStage().name,
      firstTry: S.stageStats.firstTry, total: S.stageStats.total,
      attempts: S.stageStats.attempts, correct: S.stageStats.correct
    });
    save.stageLv[lvKey()] = Math.max(save.stageLv[lvKey()] || 0, S.stageIdx + 1);
    /* [R8] 지금까지의 누적 걸린 시간을 단계별로 남긴다 — 타이틀에서 이어하기로 돌아와도
       마지막 구간만 재지 않고 앞서 깬 스테이지들의 시간까지 합쳐 보여 준다 */
    save.elapsedLv = cleanElapsed(save.elapsedLv);
    save.elapsedLv[lvKey()] = Math.round(Math.min(ELAPSED_CAP, elapsed()));
    run.clearedAtMs = savedElapsed();
    var last = S.stageIdx + 1 >= stageList().length;
    if (last) { save.clearedLv[lvKey()] = true; run.cleared = true; }
    var prev = curStageBest()[S.stageIdx];
    var acc = runAcc();
    var gr = gradeOf(acc, S.score);
    if (!prev || S.score > prev.score) save.stageBestLv[lvKey()][S.stageIdx] = { score: S.score, grade: gr, accuracy: acc };
    /* 스테이지 클리어 화면에서도 그때까지 틀린 오개념을 저장하고, 마지막 스테이지라면
       완주 최고 기록까지 이 자리에서 확정한다 — 종전에는 리포트로 가거나 '아케이드 홈'을
       눌러야만 writeFinalBest가 불려, 클리어 화면에서 새로고침·창 닫기·뒤로가기로 나가면
       완주 최고 기록과 오개념이 통째로 사라졌다. run.finalized로 1회만 확정한다. */
    flushMisses();
    writeSave();
    if (last) writeFinalBest();
    run.carry = S.score;
    el.clear_badge.textContent = last ? '★' : curStage().badge;
    el.clear_title.textContent = last ? 'Ⅱ단원 성형 완료!' : '스테이지 클리어';
    el.clear_conc.innerHTML = last
      ? '다섯 구역을 모두 지나왔어요. <b>지수법칙</b>부터 <b>곱셈공식</b>, <b>합과 차의 곱</b>, <b>공통인수</b>, <b>인수분해</b>까지 손으로 확인했습니다.'
      : '식 <b>' + S.solved + '개</b>를 검산하고 타워 <b>' + S.floors + '층</b>을 세웠어요.<br><span style="font-size:12.5px;color:#7d8da6">방금 확인한 개념 — ' + plain(curStage().concept) + '</span>';
    el.clear_rows.innerHTML =
      '<div><span>점수</span><b>' + S.score + '</b></div>' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '<em>%</em></b></div>' +
      '<div><span>최고 콤보</span><b>' + runMaxCombo() + '</b></div>' +
      '<div><span>세운 타워</span><b>' + S.floors + '<em>층</em></b></div>';
    el.btn_clear_next.textContent = last ? '수업 리포트 →' : '다음 스테이지 →';
    el.btn_clear_next.dataset.last = last ? '1' : '0';
    el.btn_clear_report.style.display = last ? 'none' : '';
    show('clear');
  }

  function endRun(reason) {
    if (!S || !run || run.ended) return;
    run.ended = true;
    /* [R8] 스테이지 클리어 화면에서 '수업 리포트'로 들어오면 그 화면을 읽은 시간은 빼고
       클리어한 순간까지의 누적 시간(elapsedLv)을 쓴다 */
    var atClear = (S.phase === 'cleared' && run.clearedAtMs !== null && run.clearedAtMs !== undefined);
    var wasRun = S.phase === 'run';
    S.phase = 'cleared';
    /* 진행 중(오답 1회 이상)인 문항에서 시간·에너지가 바닥나 끝났으면 분모(total)에 한 번만 포함한다 */
    if ((reason === 'time' || reason === 'energy') && wasRun && S.sub && S.sub.wrongs > 0) {
      run.total++;
      S.stageStats.total++;
    }
    SFX.play(reason === 'energy' ? 'hurt' : 'clear');
    if (mode !== 'campaign') {
      run.stages.push({
        badge: stageBadge(), name: stageName(),
        firstTry: S.stageStats.firstTry, total: S.stageStats.total,
        attempts: S.stageStats.attempts, correct: S.stageStats.correct
      });
    }
    run.elapsedMs = atClear ? run.clearedAtMs : elapsed();
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S.score);
    /* [R9] 0점으로 끝난 첫 판도 타임어택·무한은 기록으로 남긴다 — 종전에는 한 문제도 못 맞히고
       끝난 첫 판이 저장되지 않아 리포트·타이틀·기록실이 모두 '아직 기록 없음'이었다.
       첫 기록이 0점이면 등급 없이 {score:0, solved}만 남기고 신기록 리본은 띄우지 않는다. */
    var taHas = own(save.timeattack, 'score') || own(save.timeattack, 'solved');
    var enHas = own(save.endless, 'score') || own(save.endless, 'solved');
    if (mode === 'timeattack') {
      if (S.score > (save.timeattack.score || 0)) {
        save.timeattack = { score: S.score, grade: grade, accuracy: acc, solved: Math.max(S.solved, save.timeattack.solved || 0) };
        run.newBest = true;
      } else if (!taHas) {
        save.timeattack = { score: 0, solved: S.solved || 0 };
      } else if (S.solved > (save.timeattack.solved || 0)) {
        save.timeattack.solved = S.solved;
      }
    } else if (mode === 'endless') {
      if (S.score > (save.endless.score || 0)) {
        save.endless = { score: S.score, grade: grade, solved: Math.max(S.solved, save.endless.solved || 0), accuracy: acc };
        run.newBest = true;
      } else if (!enHas) {
        save.endless = { score: 0, solved: S.solved || 0 };
      } else if (S.solved > (save.endless.solved || 0)) {
        save.endless.solved = S.solved;
      }
    } else if (mode === 'challenge') {
      var cleared = reason !== 'energy' && S.solved >= S.rounds.length;
      var prevCh = save.challenge || {};
      var prevScore = prevCh.score || 0, prevSolved = prevCh.solved || 0;
      if (prevScore < S.score || prevSolved < S.solved || (cleared && !prevCh.cleared)) {
        if (prevScore < S.score || prevSolved < S.solved) run.newBest = true;
        /* 점수는 이전 판이 높은데 이번 판에서 문항만 더 풀었으면 등급도 이전 판 것을 남긴다 —
           점수와 등급이 다른 판에서 섞여 저장되지 않게 */
        save.challenge = {
          score: Math.max(S.score, prevScore),
          solved: Math.max(S.solved, prevSolved),
          cleared: !!(prevCh.cleared || cleared),
          grade: S.score >= prevScore ? grade : (cleanGrade(prevCh.grade) || grade)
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
    if (mode === 'challenge') {
      var solved = S ? S.solved : 0;
      if (solved >= 5 && acc >= 0.9) return 'S';
      if (solved >= 4) return 'A';
      if (solved >= 2) return 'B';
      return 'C';
    }
    if (score >= 2000) return 'S';
    if (score >= 1300) return 'A';
    if (score >= 700) return 'B';
    return 'C';
  }

  function writeFinalBest() {
    if (!run || run.finalized) return;
    run.finalized = true;
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S ? S.score : 0);
    var score = S ? S.score : 0;
    /* 수업 모드 최고 기록은 그 단계(1·2단계)를 완주했을 때만 갱신 — 타임어택·무한·챌린지 점수가 덮지 않는다 */
    if (mode === 'campaign' && run.cleared && score > (curBest().score || 0)) {
      save.bestLv[lvKey()] = { score: score, grade: grade, accuracy: acc };
      run.newBest = true;
    }
    flushMisses();
    writeSave();
  }

  /* 오개념 집계 — 아직 세이브에 넣지 않은 몫(run.missMark 기준)만 더한다.
     종전에는 writeFinalBest까지 가야만 저장돼, 판 도중 일시정지→나가기, 타임어택·무한·챌린지의
     '처음부터 다시', 스테이지 클리어 화면에서의 이탈, 창 닫기·새로고침(pagehide) 때
     그때까지 틀린 오개념이 사라졌다. 바뀐 것이 있을 때만 저장하므로 이중 집계가 없고,
     캠페인 '이 스테이지 다시'로 시도를 되돌리면 missMark도 함께 낮춰 다시 틀린 만큼만 센다. */
  function flushMisses() {
    if (!run) return false;
    run.missMark = run.missMark || {};
    var changed = false;
    Object.keys(run.misses || {}).forEach(function (k) {
      if (!knownCode(k)) return;
      var n = Math.floor(parseInt(run.misses[k], 10) || 0);
      var mark = run.missMark[k] || 0;
      if (n > mark) {
        save.misses[k] = Math.min(MISS_CAP, (save.misses[k] || 0) + (n - mark));
        run.missMark[k] = n;
        changed = true;
      }
    });
    if (changed) writeSave();
    return changed;
  }

  /* ---------------------------------------------------------------- 리포트 */
  function renderReport() {
    if (!run) return;
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S ? S.score : 0);
    var misses = Object.keys(run.misses).map(function (k) {
      var c = codeInfo(k);
      return { code: k, count: run.misses[k], label: c.label, note: c.note };
    }).sort(function (a, b) { return b.count - a.count; }).slice(0, 3);
    var lastRow = run.stages.length ? run.stages[run.stages.length - 1] : null;
    var clearedLabel = run.cleared ? '⑤ 보스 · 인수분해 2까지'
      : (run.mode !== 'campaign'
        ? (run.mode === 'timeattack' ? '⏱ 60초 타임어택' : (run.mode === 'endless' ? '∞ 무한 성형' : '★ 챌린지'))
        : (lastRow ? lastRow.badge + ' ' + lastRow.name + '까지' : '기록 없음'));
    var teacher;
    var conceptMiss = misses.filter(function (m) { return m.code !== 'timeout'; })[0];
    /* 지도교사 한 줄은 미리 esc하지 않는다 — 공용 report.js의 rich()가 본문을 한 번
       이스케이프한 뒤 <b>·<em>·<small>만 되살린다. 여기서 esc까지 하면 기호가
       &quot; → &amp;quot;처럼 두 번 이스케이프돼 글자 그대로 보인다. */
    if (!run.attempts) {
      teacher = '이번 판에는 식을 검산하지 못했어요. <b>같은 차수 조각을 겹쳐 가운데 항을 뭉치는 것</b>부터 다시 해 보게 하세요.';
    } else if (conceptMiss) {
      teacher = '오늘은 <b>' + conceptMiss.label + '</b> 하나만 다시 짚어 주세요. ' + codeInfo(conceptMiss.code).note;
    } else if (misses.length) {
      /* 남은 오개념이 시간 초과뿐인 판 — 답은 맞혔는데 느렸다는 문장은 이 판에 맞지 않는다 */
      teacher = '시간 초과가 가장 많았어요. <b>식 카드를 부수고 같은 차수 조각부터</b> 겹치는 순서를 짚어 주세요.';
    } else {
      teacher = '모든 식을 한 번에 검산했어요. <b>가운데 항이 어디서 오는지</b> 학생이 직접 설명하게 해 보세요.';
    }
    var midCampaign = run.mode === 'campaign' && !run.cleared;
    window.ArcadeReport.mount(el.report_mount, {
      title: run.mode === 'campaign' ? (run.cleared ? '수업 마무리 리포트' : '수업 중간 리포트')
        : (run.mode === 'timeattack' ? '60초 타임어택 리포트' : (run.mode === 'endless' ? '무한 성형 리포트' : '챌린지 리포트')),
      unitLabel: D.unitLabel,
      modeLabel: (run.mode === 'campaign' ? '수업 모드' : (run.mode === 'timeattack' ? '타임어택' : (run.mode === 'endless' ? '무한 성형' : '챌린지')))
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
        { label: '검산한 식', value: run.total + '문항' },
        { label: '최고 콤보', value: (run.maxCombo || 0) + '연속' },
        /* [R8] 타임어택·무한·챌린지의 타워는 5층에서 멈춰(성문 타워 5층) 9문항을 통과해도
           '세운 타워 5층'으로 찍혔다 — 비캠페인은 실제로 통과한 문항 수를 그대로 보여 준다 */
        (run.mode === 'campaign'
          ? { label: '세운 타워', value: (S ? S.floors : 0) + '층' }
          : { label: '통과한 문항', value: (run.correct || 0) + '개' })
      ]
    });

    if (!misses.length && run.total > 0) {
      var none = el.report_mount.querySelector('.rep-none');
      if (none) none.textContent = '이번 판에는 함정에 한 번도 걸리지 않았어요 — ' + run.total + '개의 식을 모두 검산했습니다.';
    }

    if (el.report_carts) {
      var list = (run.answers || []).slice(-12);
      el.report_carts.innerHTML = list.length
        ? '<div class="rep-carts"><h3>이번 판에 세운 식</h3><div class="rc-row">' +
          list.map(function (a) { return '<span class="rc">' + supHtml(a) + '</span>'; }).join('') +
          '</div></div>'
        : '';
    }

    var score = S ? S.score : 0;
    var isNew = !!run.newBest && !midCampaign;   /* 완주 전 중간 리포트는 신기록이 아니다 */
    var modeBest = run.mode === 'campaign' ? (curBest().score || 0)
      : (run.mode === 'timeattack' ? (save.timeattack.score || 0)
        : (run.mode === 'endless' ? (save.endless.score || 0) : (save.challenge.score || 0)));
    /* [R9] 타임어택·무한은 0점 첫 판도 기록이다(score 키가 있으면 기록 있음). 챌린지 0점과
       수업 모드 중간 리포트는 종전처럼 '개인 최고 0점'·'모드 최고 0점'처럼 기록이 있는 척하지 않는다. */
    var taRec = own(save.timeattack, 'score') || own(save.timeattack, 'solved');
    var enRec = own(save.endless, 'score') || own(save.endless, 'solved');
    var hasModeRec = run.mode === 'timeattack' ? taRec : (run.mode === 'endless' ? enRec : false);
    var bestShown = Math.max(modeBest || 0, score);
    var bestLine = midCampaign ? ('지금까지 ' + score + '점 · 완주하면 최고 기록에 저장')
      : ((bestShown > 0 || hasModeRec) ? ((run.mode === 'campaign' ? '개인 최고 ' : '모드 최고 ') + bestShown + '점') : '아직 기록 없음');
    el.report_cert.innerHTML =
      '<div class="cert">' +
        (isNew ? '<span class="cert-new">NEW BEST</span>' : '') +
        '<div class="cert-top"><span>중3 수학 아케이드 · Ⅱ단원</span><span>다항식의 곱셈과 인수분해 · ' + tierInfo().name + '</span></div>' +
        '<div class="cert-grade" data-grade="' + grade + '">' + grade + '</div>' +
        '<div class="cert-score">' + score + '<span>점</span></div>' +
        '<div class="cert-rows">' +
          '<div><span>정답률</span><b>' + Math.round(acc * 100) + '%</b></div>' +
          '<div><span>첫 시도 정답</span><b>' + run.firstTry + '/' + run.total + '</b></div>' +
          '<div><span>최고 콤보</span><b>' + (run.maxCombo || 0) + '</b></div>' +
        '</div>' +
        '<div class="cert-foot">' + new Date().toLocaleDateString('ko-KR') + ' · ' + tierInfo().name + '(' + tierInfo().tag + ') · 이 기기에만 저장됨</div>' +
        '<div class="cert-best">' + bestLine + '</div>' +
      '</div>';
    el.record_ribbon.classList.toggle('on', !!isNew);
    /* [R6] 타임어택·무한·챌린지 리포트에는 스테이지가 없다 — 버튼 문구를 실제 동작(타이틀로)에 맞춘다 */
    if (el.btn_report_stage) el.btn_report_stage.textContent = '타이틀로';
    if (run.mode === 'campaign') {
      var cb = curBest();
      var progLine = '진행 ' + progStage() + '/' + stageList().length + ' · ' + tierInfo().name + '(' + tierInfo().tag + ')';
      el.report_best.textContent = midCampaign
        ? '지금까지 ' + score + '점 · 완주하면 최고 기록에 저장 · ' + progLine
        : (cb.score ? '최고 기록 ' + cb.score + '점 · ' + (cb.grade || '-') + '등급 · ' + progLine
          : '아직 완주 기록이 없어요 · ' + progLine);
    } else if (run.mode === 'timeattack') {
      el.report_best.textContent = bestShown > 0
        ? '⏱ 타임어택 최고 ' + bestShown + '점 · ' + (save.timeattack.grade || '-') + '등급 · 이번 판 정답률 ' + Math.round(acc * 100) + '%'
        : (taRec ? '⏱ 타임어택 최고 0점 · 이번 판 정답률 ' + Math.round(acc * 100) + '%'
          : '아직 저장된 타임어택 기록이 없어요 — 문제를 맞히면 점수가 기록돼요.');
    } else if (run.mode === 'endless') {
      el.report_best.textContent = bestShown > 0
        ? '∞ 무한 성형 최고 ' + bestShown + '점 · 검산 ' + (save.endless.solved || 0) + '문항'
        : (enRec ? '∞ 무한 성형 최고 0점 · 검산 ' + (save.endless.solved || 0) + '문항'
          : '아직 저장된 무한 성형 기록이 없어요 — 문제를 맞히면 점수가 기록돼요.');
    } else {
      el.report_best.textContent = (save.challenge.solved || 0) > 0
        ? '★ 챌린지 최고 ' + save.challenge.solved + '문제' + (save.challenge.cleared ? ' · 5문제 완주' : ' · 함정 5문제 · 실수 1회면 종료')
        : '아직 저장된 챌린지 기록이 없어요 — 함정 5문제에 도전해 보세요.';
    }
  }

  /* ----------------------------------------------------------- 조각 조작 */
  function fireBeam() {
    if (!S || S.phase !== 'run' || !S.st || S.st.kind !== 'crush') return;
    var st = S.st;
    if (st.fired) return;
    st.fired = true;
    st.beamT = 0.001;
    SFX.play('beam');
    syncChips(); syncPadHint(); syncSideKeys();
  }

  function forceCrack() {
    if (!S || !S.st || S.st.kind !== 'crush') return;
    var st = S.st;
    st.cracked = true;
    st.card.crack = 1;
    st.beamT = 0;
    st.pieces.forEach(function (p) {
      p.state = 'grid'; p.flyT = 1; p.x = p.home.x; p.y = p.home.y; p.pop = 0.6;
    });
  }

  function pickOption(i) {
    if (!S || S.phase !== 'run' || !S.st || S.st.kind !== 'card') return;
    var o = S.st.options[i];
    if (!o || o.state !== 'idle') return;
    if (o.ok) {
      o.state = 'good'; o.pop = 1;
      SFX.play('correct');
      roundWon();
    } else {
      o.state = 'bad'; o.shake = 1; o.t = 0;
      SFX.play('slotFail');
      wrongOutcome(S.task.code);
    }
  }

  function pickCrane(i) {
    if (!S || S.phase !== 'run' || !S.st || S.st.kind !== 'pull') return;
    var cr = S.st.crane;
    if (!cr || cr.lifted) return;
    var o = cr.opts[i];
    if (!o || o.state === 'bad') return;   /* 틀려 흔들리는 동안 다시 눌러도 중복 감점·중복 집계 없음 */
    cr.hi = i;
    if (!o.ok) {
      o.state = 'bad'; o.t = 0; o.shake = 1;
      SFX.play('slotFail');
      wrongOutcome(S.task.code);
      return;
    }
    cr.lifted = true; cr.liftT = 0;
    S.st.card.show = cr.after;
    SFX.play('crane');
    setTimeout(function () { if (screen === 'play' && S && !S.paused) SFX.play('lift'); }, 230);
    if (el.feed) { clearTimeout(feed._t); el.feed.className = 'feed'; el.feed.innerHTML = ''; }
    floatText('공통인수 ' + cr.lift + ' 들어 올림', view.w * 0.46, view.h * 0.34, '#a97500');
    burstParticles(cr.hookX, cr.hookY + cr.s * 0.3, 8);
    syncPrompt(); syncSide(); syncChips(); syncPadHint(); syncSideKeys();
  }

  function pickChip(i) {
    if (!S || S.phase !== 'run' || !S.st || S.st.kind !== 'pull') return;
    var st = S.st, chip = st.chips[i];
    if (!chip || chip.state !== 'idle') return;
    if (st.crane && !st.crane.lifted) {
      toast('크레인으로 공통인수를 먼저 들어 올려요');
      SFX.play('bounce');
      return;
    }
    var q = divideByLinear(st.rem, chip.a, chip.b);
    if (!q) {
      chip.state = 'bad'; chip.shake = 1; chip.t = 0;
      SFX.play('slotFail');
      wrongOutcome(S.task.code);
      return;
    }
    var slot = st.slots[st.picked.length];
    chip.state = 'used';
    st.picked.push(chip);
    if (slot) {
      slot.filled = true; slot.label = chip.lab; slot.ok = true; slot.pop = 1;
    }
    st.rem = q;
    SFX.play('slot');
    setTimeout(function () { if (screen === 'play' && S && !S.paused) SFX.play('merge'); }, 90);
    if (slot) burstParticles(slot.x, slot.y, 8, '#ffd166');
    if (st.picked.length >= st.slots.length) {
      roundWon();
    } else {
      syncSide();
    }
    syncChips(); syncPadHint();
  }

  function bouncePiece(p, msg) {
    p.shake = 0.8;
    if (p.home) { p.x = p.home.x; p.y = p.home.y; }
    SFX.play('bounce');
    if (msg) toast(msg);
  }

  function tryMerge(a, b) {
    if (!a || !b || a === b || a.state !== 'grid' || b.state !== 'grid') return;
    if (a.slag || b.slag) {
      bouncePiece(a, '부스러기 조각은 합칠 수 없어요 — 통에 버려요');
      bouncePiece(b, null);
      return;
    }
    if (a.k !== b.k) {
      bouncePiece(a, '다른 차수의 조각은 합칠 수 없어요');
      bouncePiece(b, null);
      return;
    }
    var sum = a.c + b.c;
    S.st.sel = null;
    if (sum === 0) {
      /* 서로 지워지며 연기로 사라진다 */
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      a.state = 'gone'; b.state = 'gone';
      burstParticles(mx, my, 18, 'rgba(210,220,230,.95)');
      SFX.play('annihilate');
      floatText('0 — 사라짐', mx, my - 14 * view.u, '#4f6484');
    } else {
      b.state = 'gone';
      a.c = sum;
      a.label = kindLabel(a.k, sum);
      a.x = b.home.x; a.y = b.home.y;
      a.home = { x: b.home.x, y: b.home.y };
      a.pop = 1;
      burstParticles(a.x, a.y, 8, '#ffd166');
      SFX.play('merge');
      floatText('딸깍 ' + a.label, a.x, a.y - a.h * 0.75, '#a97500');
    }
    maybeJudgeCrush();
  }

  function trayMap() {
    var map = {};
    S.st.pieces.forEach(function (p) { if (p.state === 'tray') map[p.k] = (map[p.k] || 0) + p.c; });
    return map;
  }
  function trayHas() { return S.st.pieces.some(function (p) { return p.state === 'tray'; }); }
  function trayText() { return polyLabel(trayMap()); }
  function trayMatches() {
    var map = trayMap(), ans = S.task.ans || {}, ok = true, keys = {};
    Object.keys(ans).forEach(function (k) { keys[k] = 1; });
    Object.keys(map).forEach(function (k) { keys[k] = 1; });
    Object.keys(keys).forEach(function (k) { if ((map[k] || 0) !== (ans[k] || 0)) ok = false; });
    return ok;
  }
  function gridActive() {
    return S.st.pieces.some(function (p) { return p.state === 'grid' || p.state === 'fly' || p.state === 'drag'; });
  }
  function maybeJudgeCrush() {
    if (!S || S.phase !== 'run' || !S.st || S.st.kind !== 'crush') return;
    if (gridActive()) return;
    if (trayMatches()) { roundWon(); return; }
    wrongOutcome(S.task.code);
    if (S.phase === 'run') resetCrush();
  }
  function judgeTray() {
    if (!S || S.phase !== 'run' || !S.st || S.st.kind !== 'crush') return;
    if (!trayHas()) { toast('접시에 조각을 올려야 검산해요'); SFX.play('bounce'); return; }
    if (trayMatches()) { roundWon(); return; }
    wrongOutcome(S.task.code);
    if (S.phase === 'run') resetCrush();
  }
  function resetCrush() {
    if (!S || !S.st || S.st.kind !== 'crush') return;
    var st = S.st;
    initCrushPieces(st, true);
    st.revealLabel = '';
    syncHud(); syncSide(); syncChips(); syncPadHint(); syncSideKeys();
  }

  /* 접시 위에 떨어뜨림 — 같은 차수 조각이 이미 접시에 있으면 그 조각과 합친다 */
  function dropOnTray(piece, x, y) {
    if (!piece || piece.state !== 'grid') return;
    var st = S.st;
    var tp = null;
    for (var i = 0; i < st.pieces.length; i++) {
      var q = st.pieces[i];
      if (q.state === 'tray' && q.k === piece.k) {
        if (hitRect(q, x, y, 6) || !tp) tp = q;
        if (hitRect(q, x, y, 6)) break;
      }
    }
    if (tp) { trayMergeWith(piece, tp); return; }
    sendToTray(piece);
  }

  function sendToTray(p) {
    if (!p || p.state !== 'grid') return;
    var st = S.st;
    if (p.slag) {
      /* 부스러기 조각은 접시에 오르면 값이 틀린다 — 그래도 올려 보게 둔다 */
    }
    var dup = st.pieces.some(function (q) { return q !== p && q.state === 'tray' && q.k === p.k; });
    if (dup) {
      bouncePiece(p, '같은 차수 조각은 먼저 겹쳐서 하나로 뭉쳐요');
      return;
    }
    p.state = 'tray';
    p.x = st.tray.x; p.y = st.tray.y;
    p.pop = 0.6;
    st.sel = null;
    SFX.play('drop');
    maybeJudgeCrush();
  }

  function sendToChute(p) {
    if (!p || p.state !== 'grid') return;
    var st = S.st;
    if (!st.chute) { bouncePiece(p, null); return; }
    p.state = 'gone';
    st.sel = null;
    if (p.slag) {
      SFX.play('check');
      floatText('부스러기 처리!', st.chute.x, st.chute.y - st.chute.h * 0.8, '#1f8a72');
    } else {
      SFX.play('drop');
      floatText('통에 버림', st.chute.x, st.chute.y - st.chute.h * 0.8, '#4f6484');
    }
    maybeJudgeCrush();
  }

  function trayMergeWith(piece, tp) {
    if (piece.slag || tp.slag) { bouncePiece(piece, '부스러기 조각은 합칠 수 없어요'); return true; }
    if (piece.k !== tp.k) { bouncePiece(piece, '다른 차수의 조각은 합칠 수 없어요'); return true; }
    var sum = piece.c + tp.c;
    piece.state = 'gone';
    S.st.sel = null;
    if (sum === 0) {
      tp.state = 'gone';
      burstParticles(S.st.tray.x, S.st.tray.y, 18, 'rgba(210,220,230,.95)');
      SFX.play('annihilate');
      floatText('0 — 사라짐', S.st.tray.x, S.st.tray.y - S.st.tray.h * 0.7, '#4f6484');
    } else {
      tp.c = sum;
      tp.label = kindLabel(tp.k, sum);
      tp.pop = 1;
      burstParticles(S.st.tray.x, S.st.tray.y, 8, '#ffd166');
      SFX.play('merge');
      floatText('딸깍 ' + tp.label, S.st.tray.x, S.st.tray.y - S.st.tray.h * 0.7, '#a97500');
    }
    maybeJudgeCrush();
    return true;
  }

  /* ------------------------------------------------------------- 포인터 */
  function toView(e) {
    var r = el.cv.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (view.w / Math.max(1, r.width)),
      y: (e.clientY - r.top) * (view.h / Math.max(1, r.height))
    };
  }

  var P = { drag: null, downX: 0, downY: 0 };

  function pieceAt(x, y) {
    if (!S || !S.st || S.st.kind !== 'crush') return null;
    var list = S.st.pieces;
    for (var i = list.length - 1; i >= 0; i--) {
      var p = list[i];
      if (p.state === 'grid' && hitRect(p, x, y, 2)) return p;
    }
    return null;
  }

  /* 화면 전환·새 문항 직후 0.45초는 탭을 받지 않는다 — 클리어 화면의 '다음 스테이지 →'를
     두 번 찍으면 같은 자리가 다음 스테이지 첫 괄호 조각(오답)을 눌러 버리던 것 차단.
     문항 안에서 이어지는 조각 탭은 taskAt 기준이라 영향이 없다. */
  function inputLocked() { return now() - Math.max(taskAt, navAt) < 450; }

  function pointerDown(p) {
    if (screen !== 'play' || !S || S.paused || S.phase !== 'run' || !S.st) return;
    if (inputLocked()) return;
    /* 이미 다른 포인터가 조각을 끌고 있으면 새 pointerdown을 무시한다 —
       예전에는 두 번째 손가락이 첫 조각을 state 'drag'에 갇히게 해 판정이 영영 멈췄다 */
    if (P.drag) return;
    var st = S.st;
    if (st.kind === 'card') {
      for (var i = 0; i < st.options.length; i++) {
        if (st.options[i].state === 'idle' && hitRect(st.options[i], p.x, p.y, 2)) { pickOption(i); return; }
      }
      return;
    }
    if (st.kind === 'pull') {
      if (st.crane && !st.crane.lifted) {
        for (var j = 0; j < st.crane.opts.length; j++) {
          if (hitRect(st.crane.opts[j], p.x, p.y, 2)) { pickCrane(j); return; }
        }
        return;
      }
      for (var k = 0; k < st.chips.length; k++) {
        var c = st.chips[k];
        if (c.state === 'idle' && hitRect(c, p.x, p.y, 2)) { pickChip(k); return; }
      }
      return;
    }
    /* crush */
    if (!st.fired) {
      if (hitRect(st.card, p.x, p.y, st.card.h * 0.3) ||
        Math.abs(p.x - st.crusher.x) < st.crusher.s * 1.2 && Math.abs(p.y - st.crusher.y) < st.crusher.s * 0.9) {
        fireBeam();
      }
      return;
    }
    var hit = pieceAt(p.x, p.y);
    if (hit) {
      P.drag = hit; P.downX = p.x; P.downY = p.y;
      hit.state = 'drag';
      hit.dx = p.x - hit.x; hit.dy = p.y - hit.y;
      hit.moved = 0;
      SFX.play('grab');
      return;
    }
    if (st.sel && st.sel.state === 'grid') {
      if (hitRect(st.tray, p.x, p.y, 6)) { dropOnTray(st.sel, p.x, p.y); return; }
      if (st.chute && hitRect(st.chute, p.x, p.y, 4)) { sendToChute(st.sel); return; }
      st.sel = null;
    }
  }

  function pointerMove(p) {
    if (!P.drag || !S || !S.st || S.paused) return;
    if (S.phase !== 'run' || S.st.pieces.indexOf(P.drag) < 0) { cancelDrag(); return; }
    P.drag.x = p.x - P.drag.dx;
    P.drag.y = p.y - P.drag.dy;
    P.drag.moved += Math.abs(p.x - P.downX) + Math.abs(p.y - P.downY);
    P.downX = p.x; P.downY = p.y;
  }

  function pointerUp(p) {
    if (!P.drag || !S || !S.st || S.paused) { P.drag = null; return; }
    if (S.phase !== 'run' || S.st.pieces.indexOf(P.drag) < 0) { cancelDrag(); return; }
    var st = S.st, piece = P.drag;
    P.drag = null;
    piece.state = 'grid';
    /* 놓은 자리 찾기 */
    var other = null;
    for (var i = 0; i < st.pieces.length; i++) {
      var q = st.pieces[i];
      if (q !== piece && q.state === 'grid' && hitRect(q, p.x, p.y, 2)) { other = q; break; }
    }
    if (other) { tryMerge(piece, other); if (piece.state === 'drag') piece.state = 'grid'; return; }
    if (hitRect(st.tray, p.x, p.y, 4)) { dropOnTray(piece, p.x, p.y); return; }
    if (st.chute && hitRect(st.chute, p.x, p.y, 4)) { sendToChute(piece); return; }
    /* 탭: 선택 / 선택한 조각과 합치기 */
    if (piece.moved < 10 * view.u) {
      piece.x = piece.home.x; piece.y = piece.home.y;
      if (st.sel === piece) { st.sel = null; }
      else if (st.sel && st.sel.state === 'grid') { tryMerge(st.sel, piece); }
      else { st.sel = piece; SFX.play('grab'); }
      return;
    }
    piece.x = piece.home.x; piece.y = piece.home.y;
    piece.shake = 0.4;
  }

  /* ---------------------------------------------------------------- 키보드 */
  function gridList() {
    if (!S || !S.st || S.st.kind !== 'crush') return [];
    return S.st.pieces.filter(function (p) { return p.state === 'grid'; });
  }

  /* 드래그 도중 일시정지·화면 숨김·pointercancel이 오면 잡고 있던 조각을 제자리로 돌린다.
     예전에는 조각이 'drag' 상태로 남아 일시정지 중 손을 떼면 그대로 판정되거나
     다시 잡히지 않았다. */
  function cancelDrag() {
    if (!P.drag) return;
    var d = P.drag;
    P.drag = null;
    if (d.home) { d.x = d.home.x; d.y = d.home.y; }
    if (d.state === 'drag') d.state = 'grid';
    if (S && S.st) S.st.sel = null;
  }

  /* 모달(도움말·일시정지)이 떠 있을 때 Tab 포커스가 그 안에서만 돌게 한다.
     예전에는 Tab이 뒤 화면의 버튼·조작 칩으로 빠져나가, 일시정지 중 Enter가
     보이지 않는 '나가기'·'일시정지' 버튼을 누르거나 도움말을 닫은 직후 뒤 버튼이 눌렸다. */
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

  /* 탭·클릭으로 보이는 버튼·링크에 포커스가 있으면 Enter·Space를 그 버튼에 양보한다 —
     타이틀의 모드 카드·난이도 칩·소리·도움말, 인트로의 '← 나가기', 클리어의 '수업 리포트'·
     '아케이드 홈', 일시정지 창의 버튼에서 Enter가 기본 동작으로 가로채지 않게.
     화면이 바뀌며 숨은 버튼에 남은 포커스는 offsetParent가 null이라 걸러진다. */
  function focusedControl() {
    var a = document.activeElement;
    return !!(a && a !== document.body && a.offsetParent !== null && (a.tagName === 'BUTTON' || a.tagName === 'A' || a.tagName === 'INPUT'));
  }

  var helpPrevFocus = null;
  function openHelp() {
    if (!el.help) return;
    helpPrevFocus = document.activeElement;
    el.help.classList.add('on');
    syncModalInert();
    try { if (el.btn_help_close) el.btn_help_close.focus(); } catch (e) {}
  }
  function closeHelp() {
    if (!el.help || !el.help.classList.contains('on')) return;
    el.help.classList.remove('on');
    syncModalInert();
    try {
      if (helpPrevFocus && helpPrevFocus !== document.body && helpPrevFocus.offsetParent !== null) helpPrevFocus.focus();
      else if (document.activeElement && el.help.contains(document.activeElement)) document.activeElement.blur();
    } catch (e) {}
    helpPrevFocus = null;
  }

  function onKey(e) {
    var k = e.key;
    /* 도움말 모달이 열려 있으면 Tab은 모달 안에서만 돌고, Esc·Enter·Space는 닫기만 한다 —
       게임 키·뒤 버튼은 먹지 않는다 */
    if (el.help && el.help.classList.contains('on')) {
      if (k === 'Tab') { trapTab(el.help, e); return; }
      if (k === 'm' || k === 'M') { toggleSound(); return; }   /* 도움말을 보는 중에도 소리 토글은 먹는다 */
      if (k === 'Escape' || k === 'Enter' || k === ' ' || k === 'Spacebar') { e.preventDefault(); closeHelp(); }
      return;
    }
    /* Enter·Space를 누르고 있으면(e.repeat) 다음 화면·다음 문항에 반복 키가 답으로 들어가지 않게 */
    if (e.repeat && (k === 'Enter' || k === ' ' || k === 'Spacebar')) { e.preventDefault(); return; }
    if (k === 'Escape') {
      if (screen === 'play') togglePause();
      else if (screen === 'intro' || screen === 'records') { paintTitle(); show('title'); }
      e.preventDefault();
      return;
    }
    if (k === 'm' || k === 'M') { toggleSound(); return; }
    /* 일시정지 창이 열려 있으면 Tab은 창 안에서만 돌고, Enter·Space는 포커스된 버튼에
       양보하되 포커스가 없으면 Enter=계속하기. 다른 게임 키는 뒤 화면으로 새지 않는다. */
    if (screen === 'play' && S && S.paused) {
      if (k === 'Tab') { trapTab(el.pause, e); return; }
      if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
        if (focusedControl()) return;
        e.preventDefault();
        if (k === 'Enter') closePause();
      }
      return;
    }
    if (screen === 'title') {
      if (k === 'Enter') {
        var aeT = document.activeElement;
        if (aeT && aeT.closest && aeT.closest('#diff-pick')) {
          /* 난이도 칩에 포커스: 아직 안 고른 단계면 그 단계만 고르고, 이미 고른 단계면 출발 */
          var want = +(aeT.getAttribute('data-level') || el.diff_pick.getAttribute('data-level') || tier);
          if (want !== tier) { e.preventDefault(); setTier(want); return; }
          e.preventDefault(); el.btn_start.click(); return;
        }
        /* 다른 버튼·링크에 포커스가 있으면 그 요소의 기본 Enter 클릭을 살린다 */
        if (focusedControl()) return;
        e.preventDefault(); el.btn_start.click();
      }
      return;
    }
    if (screen === 'intro') {
      if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
        if (focusedControl()) return;   /* 나가기·성형 시작 버튼은 그 버튼이 눌리게 */
        e.preventDefault();
        if (now() - navAt >= 320) el.btn_intro_go.click();   /* 타이틀에서 이어지는 Enter 연타로 인트로를 건너뛰지 않게 */
      }
      return;
    }
    if (screen === 'clear') {
      /* 클리어 화면에서 키보드만으로 플레이하면 막혔다 — Enter·Space로 주 버튼(다음 스테이지/수업 리포트) */
      if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
        if (focusedControl()) return;   /* 수업 리포트·아케이드 홈 등 포커스된 버튼은 그 버튼이 눌리게 */
        e.preventDefault();
        if (now() - navAt >= 320) el.btn_clear_next.click();
      }
      return;
    }
    if (screen !== 'play' || !S) return;
    if (S.paused) return;
    /* 플레이 중 HUD 버튼(일시정지·홈 등)에 포커스가 있을 때 Enter/Space는 기본 클릭에 양보한다 */
    if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
      var hudF = document.activeElement;
      if (hudF && hudF.closest && hudF.closest('.hud')) return;
    }
    /* Enter·Space 연타 가드 — 화면 전환·새 문항 직후의 연타가 답을 대신 제출하지 않게 */
    if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
      if (now() - navAt < 420 || now() - taskAt < 260) { e.preventDefault(); return; }
    }
    var task = S.task, st = S.st;
    if (!task || !st || S.phase !== 'run') return;

    if (st.kind === 'card') {
      if (k >= '1' && k <= '9') {
        var i = parseInt(k, 10) - 1;
        if (st.options[i]) pickOption(i);
        e.preventDefault();
      }
      return;
    }
    if (st.kind === 'crush') {
      if (k === ' ' || k === 'Spacebar') {
        if (!st.fired) { fireBeam(); e.preventDefault(); }
        else { judgeTray(); e.preventDefault(); }
        return;
      }
      if (k === 'Enter') {
        if (st.sel && st.sel.state === 'grid') {
          var other = st.pieces.filter(function (p) {
            return p !== st.sel && p.state === 'grid' && p.k === st.sel.k && !p.slag && !st.sel.slag;
          })[0];
          if (other) tryMerge(st.sel, other);
          else toast(st.sel.slag ? '부스러기 조각은 통에 버려요' : '겹칠 같은 차수 조각이 없어요');
        } else if (st.fired) judgeTray();
        e.preventDefault();
        return;
      }
      if (k === 't' || k === 'T') {
        if (st.sel && st.sel.state === 'grid') sendToTray(st.sel);
        e.preventDefault(); return;
      }
      if (k === 'x' || k === 'X') {
        if (st.sel && st.sel.state === 'grid') sendToChute(st.sel);
        e.preventDefault(); return;
      }
      if (k >= '1' && k <= '9') {
        var gl = gridList();
        var gi = parseInt(k, 10) - 1;
        if (gl[gi]) {
          st.sel = (st.sel === gl[gi]) ? null : gl[gi];
          SFX.play('grab');
        }
        e.preventDefault(); return;
      }
      return;
    }
    if (st.kind === 'pull') {
      if (st.crane && !st.crane.lifted) {
        if (k >= '1' && k <= '9') {
          var ci = parseInt(k, 10) - 1;
          if (st.crane.opts[ci]) pickCrane(ci);
          e.preventDefault(); return;
        }
        if (k === 'ArrowLeft' || k === 'ArrowRight') {
          var n = st.crane.opts.length;
          st.crane.hi = (st.crane.hi + (k === 'ArrowRight' ? 1 : n - 1)) % n;
          SFX.play('tick');
          e.preventDefault(); return;
        }
        if (k === 'c' || k === 'C') { pickCrane(st.crane.hi); e.preventDefault(); return; }
        return;
      }
      if (k >= '1' && k <= '9') {
        var chi = parseInt(k, 10) - 1;
        if (st.chips[chi]) pickChip(chi);
        e.preventDefault(); return;
      }
      return;
    }
  }

  /* ---------------------------------------------------------------- 갱신 */
  function update(dt) {
    if (!S) return;
    if (S.paused) return;   /* 일시정지 중에는 S.t도 멈춘다 — 무한 성형의 속도 상승·깜빡임이 흐르지 않게 */
    S.t += dt;

    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 2.6);
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 3.2);
    if (S.towerPop > 0) S.towerPop = Math.max(0, S.towerPop - dt * 2.2);
    if (S.towerWobble > 0) S.towerWobble = Math.max(0, S.towerWobble - dt * 1.8);
    if (S.feverT > 0) {
      S.feverT -= dt;
      if (S.feverT <= 0) { document.body.classList.remove('fever'); S.feverT = 0; }
    }
    S.cardIn = Math.min(1, S.cardIn + dt * (tier === 1 ? 2.6 : 3.4));   /* 1단계(쉬움)는 카드 등장·조각 비행 1.3배 천천히 */

    for (var i = S.particles.length - 1; i >= 0; i--) {
      var p = S.particles[i];
      p.life -= dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += 200 * dt;
      if (p.life <= 0) S.particles.splice(i, 1);
    }
    for (var j = S.texts.length - 1; j >= 0; j--) {
      var tx = S.texts[j];
      tx.life -= dt; tx.y -= 26 * dt;
      if (tx.life <= 0) S.texts.splice(j, 1);
    }

    var st = S.st, task = S.task;
    if (!task || !st) return;

    if (st.card && st.card.shake > 0) st.card.shake = Math.max(0, st.card.shake - dt * 2.4);

    if (st.kind === 'crush') {
      if (st.fired && st.beamT > 0) {
        st.beamT += dt;
        if (!st.cracked && st.beamT > 0.15) {
          st.cracked = true;
          st.card.crack = 1; st.card.shake = 1;
          st.rayT = 0.001;
          SFX.play('crack');
          burstParticles(st.card.x, st.card.y, 16);
          st.pieces.forEach(function (pp, idx) { pp.state = 'fly'; pp.flyT = -idx * 0.05; });
        }
        if (st.beamT > 0.7) st.beamT = 0;
      }
      if (st.rayT > 0) { st.rayT += dt; if (st.rayT > 0.42) st.rayT = 0; }
      st.pieces.forEach(function (pc) {
        if (pc.state === 'fly') {
          pc.flyT += dt * (tier === 1 ? 2.15 : 2.8);
          var t = clamp(pc.flyT, 0, 1);
          var e = 1 - Math.pow(1 - t, 3);
          pc.x = lerp(st.card.x, pc.home.x, e);
          pc.y = lerp(st.card.y, pc.home.y, e) - Math.sin(t * Math.PI) * 20 * view.u;
          if (pc.flyT >= 1) { pc.flyT = 1; pc.state = 'grid'; pc.x = pc.home.x; pc.y = pc.home.y; pc.pop = 0.8; }
        }
        if (pc.shake > 0) pc.shake = Math.max(0, pc.shake - dt * 3);
        if (pc.pop > 0) pc.pop = Math.max(0, pc.pop - dt * 2.8);
      });
    } else if (st.kind === 'pull') {
      if (st.crane) {
        if (st.crane.lifted && st.crane.liftT < 1) st.crane.liftT = Math.min(1, st.crane.liftT + dt * 3.2);
        st.crane.opts.forEach(function (o) {
          if (o.shake > 0) o.shake = Math.max(0, o.shake - dt * 2.4);
          if (o.state === 'bad') {
            o.t += dt;
            if (o.t > 0.6) { o.state = 'idle'; o.shake = 0; o.t = 0; }
          }
          if (o.pop > 0) o.pop = Math.max(0, o.pop - dt * 2.6);
        });
      }
      st.chips.forEach(function (c) {
        if (c.shake > 0) c.shake = Math.max(0, c.shake - dt * 2.4);
        if (c.state === 'bad') {
          c.t += dt;
          if (c.t > 0.55) { c.state = 'idle'; c.shake = 0; c.t = 0; }
        }
        if (c.pop > 0) c.pop = Math.max(0, c.pop - dt * 2.6);
      });
      st.slots.forEach(function (s) {
        if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 2.4);
        if (s.pop > 0) s.pop = Math.max(0, s.pop - dt * 2.4);
      });
    } else {
      st.options.forEach(function (o) {
        if (o.shake > 0) o.shake = Math.max(0, o.shake - dt * 2.4);
        if (o.state === 'bad') {
          o.t += dt;
          if (o.t > 0.6) { o.state = 'idle'; o.shake = 0; o.t = 0; }
        }
        if (o.pop > 0) o.pop = Math.max(0, o.pop - dt * 2.6);
      });
    }

    if (mode === 'timeattack') {
      if (S.graceT > 0) {
        S.graceT = Math.max(0, S.graceT - dt);   /* 배너·첫 문제를 읽는 동안 60초 고정 */
      } else {
        var before = Math.ceil(S.clock / 1000);
        S.clock = Math.max(0, S.clock - dt * 1000);
        var afterc = Math.ceil(S.clock / 1000);
        if (afterc !== before && afterc <= 10 && afterc > 0) SFX.play('tick');
        if (S.clock <= 0) { endRun('time'); return; }
      }
    }
    if (S.phase === 'run') {
      if (mode !== 'timeattack') {
        S.leftMs -= dt * 1000;
        if (S.leftMs <= 0) { S.leftMs = 0; timeout(); }
      }
    } else if (S.phase === 'ship') {
      S.shipT += dt;
      if (S.shipT > (mode === 'timeattack' ? 0.62 : 1.05)) advance();
    } else if (S.phase === 'reveal') {
      S.revealT += dt;
      if (S.revealT > 1.9) advance();
    }
    syncTimerLight();
  }

  var hudTick = 0;
  function syncTimerLight() {
    if (!el.timerfill) return;
    var frac;
    if (mode === 'timeattack') frac = S.clock / 60000;
    else frac = S.limitMs ? S.leftMs / S.limitMs : 1;
    frac = clamp(frac, 0, 1);
    el.timerfill.style.transform = 'scaleX(' + frac.toFixed(3) + ')';
    if (S.phase !== 'run') el.timerfill.classList.remove('low');
    else el.timerfill.classList.toggle('low', frac < 0.28);
    hudTick++;
    if (hudTick % 6 === 0) {
      if (el.hud_time) {
        if (mode === 'timeattack') {
          el.hud_time.classList.add('on');
          el.hud_time.textContent = Math.ceil(S.clock / 1000) + '초';
          el.hud_time.classList.toggle('hot', S.clock < 11000);
        } else {
          el.hud_time.classList.remove('on');
        }
      }
      if (el.res_combo) el.res_combo.textContent = String(S.combo);
      if (el.hud_score) el.hud_score.textContent = String(S.score);
      syncSideRun();
    }
  }

  /* ---------------------------------------------------------------- 그리기 */
  function towerGeo() {
    var w = view.w, h = view.h, u = view.u, W = view.wide;
    var tx = W ? w * 0.92 : w * 0.915;
    var tw = W ? Math.min(74 * u, w * 0.075) : w * 0.105;
    var baseY = W ? h * 0.63 : h * 0.62;
    var max = Math.max(1, S.towerMax || 4);
    var fh = Math.min(27 * u, (baseY - h * 0.12) / max);
    return { x: tx, w: tw, baseY: baseY, max: max, fh: fh };
  }

  function drawPiece(pc, isDrag) {
    var tone = pc.tone === 'slag' ? A.TONE.slag : (A.TONE[pc.tone] || A.TONE.c);
    var glow = 0;
    if (S.st.sel === pc) glow = 0.75 + 0.25 * Math.abs(Math.sin(S.t * 4));
    if (isDrag) glow = 0.8;
    if (pc.pop > 0) glow = Math.max(glow, pc.pop * 0.8);
    var sc = 1 + 0.12 * pc.pop + (isDrag ? 0.06 : 0);
    A.chip(ctx, {
      x: pc.x, y: pc.y, w: pc.w, h: pc.h, label: pc.label, size: pc.h * 0.46,
      tone: tone, badge: pc.badge, glow: glow, shake: pc.shake, scale: sc, lift: isDrag
    });
  }

  function drawCrush() {
    var st = S.st, w = view.w, h = view.h, u = view.u;
    var cells = st.cells.map(function (c) { return { x: c.x, y: c.y, w: c.w, h: c.h }; });
    A.gridCells(ctx, cells, S.t);
    var pulse = 0.55 + 0.45 * Math.abs(Math.sin(S.t * 2.4));
    var drop = (1 - clamp(S.cardIn, 0, 1)) * -26 * u;
    A.card(ctx, {
      x: st.card.x, y: st.card.y + drop, w: st.card.w, h: st.card.h, label: st.card.expr,
      size: st.card.h * 0.42, glow: st.fired ? 0 : pulse, crack: st.card.crack, shake: st.card.shake
    });
    A.crusher(ctx, { x: st.crusher.x, y: st.crusher.y, s: st.crusher.s, dir: 1, t: S.t, charge: st.fired ? 0 : pulse });
    if (st.fired && st.beamT > 0 && st.beamT < 0.34) {
      var a = 1 - st.beamT / 0.34;
      var x0 = st.crusher.x + st.crusher.s * 0.78, y0 = st.crusher.y - st.crusher.s * 0.12;
      A.beam(ctx, x0, y0, st.card.x - st.card.w * 0.28, st.card.y + drop, a, 11 * u, 'rgba(255,206,110,' + (0.7 * a) + ')');
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var rg = ctx.createRadialGradient(st.card.x, st.card.y, 0, st.card.x, st.card.y, st.card.w * 0.55);
      rg.addColorStop(0, 'rgba(255,244,200,' + (0.7 * a) + ')');
      rg.addColorStop(1, 'rgba(255,190,80,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(st.card.x, st.card.y, st.card.w * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    /* 빔이 네 갈래로 퍼지며 조각 자리로 뻗는다 */
    if (st.rayT > 0 && st.rayT < 0.42) {
      var ra = 1 - st.rayT / 0.42;
      st.cells.forEach(function (c, ci) {
        A.beam(ctx, st.card.x, st.card.y, c.x, c.y, ra * 0.9, 7 * u, 'rgba(255,214,120,' + (0.6 * ra) + ')');
      });
    }
    var dragging = null;
    st.pieces.forEach(function (pc) {
      if (pc.state === 'hidden' || pc.state === 'gone') return;
      if (pc.state === 'drag') { dragging = pc; return; }
      drawPiece(pc, false);
    });
    if (dragging) drawPiece(dragging, true);

    var anyTray = trayHas();
    var tl = st.revealLabel ? st.revealLabel : (anyTray ? trayText() : '');
    A.tray(ctx, {
      x: st.tray.x, y: st.tray.y, w: st.tray.w, h: st.tray.h, label: tl,
      size: st.tray.h * 0.5, active: st.revealLabel ? true : anyTray
    });
    if (!tl) A.text(ctx, '결과 접시', st.tray.x, st.tray.y, st.tray.h * 0.32, 'rgba(120,100,70,0.55)', 800);

    if (st.chute) {
      A.slagChute(ctx, { x: st.chute.x, y: st.chute.y, w: st.chute.w, h: st.chute.h, label: st.chute.label });
    }
    if (st.revealLabel) {
      A.text(ctx, '정답', st.card.x, st.card.y + st.card.h * 0.72, 11 * u, 'rgba(160,90,0,0.8)', 800);
    }
  }

  function drawPull() {
    var st = S.st, w = view.w, h = view.h, u = view.u;
    var pulse = 0.55 + 0.45 * Math.abs(Math.sin(S.t * 2.4));
    var needCrane = st.crane && !st.crane.lifted;
    A.card(ctx, {
      x: st.card.x, y: st.card.y + (1 - clamp(S.cardIn, 0, 1)) * -22 * u, w: st.card.w, h: st.card.h,
      label: st.card.show, size: st.card.h * 0.40, glow: needCrane ? 0.35 : (S.phase === 'reveal' ? 0.2 : pulse * 0.7),
      shake: st.card.shake
    });
    if (st.crane) {
      var cr = st.crane;
      cr.opts.forEach(function (o) {
        var hi = cr.hi === o.i;
        A.chip(ctx, {
          x: o.x, y: o.y, w: o.w, h: o.h, label: o.label, size: o.h * 0.46,
          tone: A.TONE.hot, glow: cr.lifted ? 0 : (hi ? 0.6 + 0.4 * Math.abs(Math.sin(S.t * 3.2)) : 0.25),
          shake: o.shake, scale: 1 + 0.1 * o.pop, alpha: cr.lifted ? 0.42 : 1, pressed: hi && !cr.lifted
        });
      });
      A.crane(ctx, { x: cr.x, s: cr.s, yTop: cr.yTop, hookY: cr.hookY });
      if (cr.lifted) {
        var hx = view.wide ? cr.hookX : cr.x;
        A.chip(ctx, {
          x: hx, y: cr.hookY + 32 * u, w: 54 * u, h: 32 * u, label: cr.lift,
          size: 18 * u, tone: A.TONE.hot, glow: 0.55 + 0.25 * Math.sin(S.t * 3)
        });
      }
    }
    st.slots.forEach(function (s) {
      A.slotFrame(ctx, {
        x: s.x, y: s.y, w: s.w, h: s.h, filled: s.filled, ok: s.ok,
        label: s.filled ? s.label : '', size: s.h * 0.46, shake: s.shake
      });
    });
    var slide = 1 - clamp(S.cardIn, 0, 1);
    st.chips.forEach(function (c) {
      if (c.state === 'used') return;
      A.chip(ctx, {
        x: c.x, y: c.y + slide * 42 * u, w: c.w, h: c.h, label: c.lab, size: c.h * 0.46,
        tone: c.state === 'bad' ? A.TONE.slag : A.TONE.card,
        glow: 0.22 + 0.14 * Math.abs(Math.sin(S.t * 2 + c.i)),
        shake: c.shake, alpha: 1 - slide * 0.35, scale: 1 + 0.08 * c.pop
      });
    });
    if (st.revealLabel) {
      A.tray(ctx, {
        x: st.card.x, y: view.wide ? h * 0.635 : h * 0.638,
        w: Math.min(w * 0.66, 320 * u), h: Math.min(54 * u, h * 0.085),
        label: st.revealLabel, size: 21 * u, active: true
      });
    }
  }

  function drawCardRound() {
    var st = S.st, w = view.w, h = view.h, u = view.u;
    var pulse = 0.55 + 0.45 * Math.abs(Math.sin(S.t * 2.4));
    A.text(ctx, '결과 조각', st.optCX || w * 0.44, (st.optY || h * 0.5) - (view.wide ? h * 0.10 : h * 0.10),
      11 * u, 'rgba(120,100,70,0.6)', 800);
    A.card(ctx, {
      x: st.card.x, y: st.card.y + (1 - clamp(S.cardIn, 0, 1)) * -22 * u, w: st.card.w, h: st.card.h,
      label: st.card.expr, size: st.card.h * 0.40,
      glow: S.phase === 'run' ? pulse : 0.2, shake: st.card.shake
    });
    st.options.forEach(function (o) {
      var tone = o.state === 'good' ? A.TONE.hot : (o.state === 'bad' ? A.TONE.slag : A.TONE.card);
      var sl = 1 - clamp(S.cardIn * 1.5 - o.pop, 0, 1);
      A.chip(ctx, {
        x: o.x, y: o.y + sl * 32 * u, w: o.w, h: o.h, label: o.label, size: o.h * 0.46,
        tone: tone, glow: o.state === 'good' ? 1 : (S.phase === 'run' ? 0.25 + 0.2 * Math.abs(Math.sin(S.t * 2 + o.i)) : 0),
        shake: o.shake, alpha: 1 - sl * 0.4, scale: 1 + 0.12 * o.pop
      });
    });
  }

  function render() {
    if (!S) return;
    var w = view.w, h = view.h, u = view.u;
    ctx.save();
    if (S.shake > 0) {
      ctx.translate((Math.random() - 0.5) * 8 * S.shake, (Math.random() - 0.5) * 8 * S.shake);
    }
    ctx.clearRect(-20, -20, w + 40, h + 40);
    A.drawBg(ctx, w, h, !view.wide);

    /* 성문 타워 — 정답마다 한 층 */
    var tg = towerGeo();
    A.tower(ctx, {
      x: tg.x, baseY: tg.baseY, w: tg.w, floors: S.floors, max: tg.max,
      floorH: tg.fh, t: S.t, wobble: (S.towerWobble || 0) * 2.2
    });
    if (S.towerPop > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var ty = tg.baseY - tg.fh * (S.floors + 0.2);
      var rg = ctx.createRadialGradient(tg.x, ty, 0, tg.x, ty, tg.w * 1.6);
      rg.addColorStop(0, 'rgba(255,244,200,' + (0.6 * S.towerPop) + ')');
      rg.addColorStop(1, 'rgba(255,190,80,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(tg.x, ty, tg.w * 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (S.st) {
      if (S.st.kind === 'crush') drawCrush();
      else if (S.st.kind === 'pull') drawPull();
      else drawCardRound();
    }

    /* 파티클 */
    S.particles.forEach(function (p) {
      ctx.save();
      ctx.globalAlpha = clamp(p.life * 2.2, 0, 1);
      ctx.fillStyle = p.col;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    /* 떠오르는 글자 */
    S.texts.forEach(function (tx) {
      ctx.save();
      ctx.globalAlpha = clamp(tx.life * 1.6, 0, 1);
      A.text(ctx, tx.txt, tx.x, tx.y, tx.size, tx.col, 900);
      ctx.restore();
    });
    ctx.restore();

    if (S.flash > 0) {
      ctx.save();
      ctx.globalAlpha = S.flash * 0.32;
      ctx.fillStyle = S.flashCol;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  }

  /* --------------------------------------------------------------- HUD/사이드 */
  function syncHud() {
    if (!S) return;
    if (el.hud_badge) el.hud_badge.textContent = stageBadge();
    if (el.hud_name) el.hud_name.textContent = stageName();
    if (el.hud_lv) {
      el.hud_lv.textContent = tierInfo().name;
      el.hud_lv.title = tierInfo().name + ' · ' + tierInfo().tag + ' — ' + tierInfo().note;
      el.hud_lv.className = 'hud-lv lv' + tier;
    }
    if (el.res_solved) {
      el.res_solved.textContent = (mode === 'campaign' || mode === 'challenge')
        ? S.solved + '/' + (S.rounds ? S.rounds.length : 0)
        : String(S.solved);
    }
    if (el.res_combo) el.res_combo.textContent = String(S.combo);
    if (el.hud_score) el.hud_score.textContent = String(S.score);
    if (el.hud_dots) {
      el.hud_dots.innerHTML = (mode === 'campaign' || mode === 'challenge') && S.rounds
        ? S.rounds.map(function (r, i) {
          return '<span class="pdot' + (i < S.roundIdx ? ' done' : (i === S.roundIdx ? ' on' : '')) + '"></span>';
        }).join('')
        : '';
    }
    if (el.hud_energy) {
      if (mode === 'timeattack') el.hud_energy.innerHTML = '';
      else {
        var out = '';
        for (var i = 0; i < S.maxEnergy; i++) out += '<span class="h' + (i < S.energy ? '' : ' off') + '">◆</span>';
        el.hud_energy.innerHTML = out;
      }
    }
    if (el.pill_combo) el.pill_combo.classList.toggle('bump', S.combo > 0);
    syncChips();
  }

  function syncSide() {
    if (!S) return;
    var stg = stageForSide();
    if (el.side_guide_stage) el.side_guide_stage.textContent = stageBadge() + ' ' + stageName();
    if (el.side_guide) {
      var si = mode === 'campaign' ? S.stageIdx : (S.task && S.task._si !== undefined ? S.task._si : 0);
      var guides = tier === 1 ? STAGE_GUIDE_EASY : STAGE_GUIDE;
      var g = guides[si] || guides[0];
      el.side_guide.innerHTML = g.map(function (t, i) {
        return '<div class="pk-f' + (i === 0 ? ' cur' : '') + '"><b>' + esc(t) + '</b></div>';
      }).join('');
    }
    if (el.side_progress) {
      var total = mode === 'campaign' ? stageList().length : 1;
      var cur = mode === 'campaign' ? S.stageIdx : 0;
      el.side_progress.innerHTML =
        '<div class="pk-prog-top"><b>' + esc(stageBadge()) + '</b><span>' + esc(stageName()) + '</span></div>' +
        (mode === 'campaign'
          ? '<div class="pk-dots">' + stageList().map(function (s, i) {
            return '<i class="' + (i < cur ? 'done' : (i === cur ? 'on' : '')) + '"></i>';
          }).join('') + '</div>'
          : '') +
        '<div class="pk-stat"><span>세운 타워</span><b>' + S.floors + '<small>/' + S.towerMax + '층</small></b></div>' +
        '<div class="pk-stat"><span>검산한 식</span><b>' + S.solved + '</b></div>' +
        (mode === 'campaign'
          ? '<div class="pk-stat"><span>스테이지</span><b>' + (cur + 1) + '<small>/' + total + '</small></b></div>'
          : '');
    }
    if (el.side_concept) {
      var conceptHtml = (S.task && mode !== 'campaign' && S.task._si !== undefined)
        ? stageList()[S.task._si].concept : stg.concept;
      el.side_concept.innerHTML =
        '<div class="pk-f cur"><b>' + conceptHtml + '</b></div>' +
        '<div class="pk-f"><b>' + esc(S.task ? promptText() : stg.short) + '</b></div>';
    }
    if (el.side_codes) {
      var keys = Object.keys(run && run.misses ? run.misses : {})
        .sort(function (a, b) { return run.misses[b] - run.misses[a]; }).slice(0, 3);
      el.side_codes.innerHTML = keys.length
        ? keys.map(function (k) {
          var c = codeInfo(k);
          return '<div class="pk-f"><b>' + esc(c.label) + '</b><em>' + run.misses[k] + '회</em></div>';
        }).join('')
        : '<div class="pk-f"><b>아직 걸린 함정이 없어요</b></div>';
    }
    syncSideRun();
    syncSideKeys();
  }

  function syncSideRun() {
    if (!S || !el.side_run) return;
    /* [R8] 사이드 '이번 판 기록'의 정답률 — 스테이지 한 판만의 값이 아니라 리포트와 같은 판(run) 전체 기준
       [R9] R8 메모의 '최고 콤보 부재' — 클리어·리포트와 같은 runMaxCombo()로 최고 콤보 행을 더한다 */
    var acc = (run && run.attempts) ? Math.round(run.correct / run.attempts * 100) : null;
    el.side_run.innerHTML =
      '<div class="pk-stat"><span>점수</span><b>' + S.score + '</b></div>' +
      '<div class="pk-stat"><span>콤보</span><b>' + S.combo + '<small>연속</small></b></div>' +
      '<div class="pk-stat"><span>최고 콤보</span><b>' + runMaxCombo() + '<small>연속</small></b></div>' +
      '<div class="pk-stat"><span>정답률</span><b>' + (acc === null ? '—' : acc + '<small>%</small>') + '</b></div>' +
      '<div class="pk-stat"><span>남은 수정</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
  }

  function syncSideKeys() {
    if (!S || !el.side_keys) return;
    var st = S.st;
    if (!st) return;
    var rows, note;
    if (st.kind === 'card') {
      rows = [['1~3', '결과 조각 고르기'], ['Esc', '일시정지']];
      note = '곱하면 <b>지수는 더하고</b>, 계수는 계수끼리 곱해요.';
    } else if (st.kind === 'crush' && !st.fired) {
      rows = [['Space', '빔 발사'], ['Esc', '일시정지']];
      note = '식 카드를 부수면 <b>차수별 색</b>으로 조각이 흩어져요.';
    } else if (st.kind === 'crush') {
      rows = [['드래그', '같은 차수 겹치기'], ['1~5 후 Enter', '조각 합치기'], ['T', '접시에 올리기'], ['X', '부스러기 버리기']];
      note = '가운데 항은 <b>두 조각을 겹쳐</b> 하나로 뭉쳐요.';
    } else if (st.kind === 'pull' && st.crane && !st.crane.lifted) {
      rows = [['1~3', '공통인수 고르기'], ['← →', '보기 이동'], ['C', '크레인 들어 올리기']];
      note = '<b>공통인수를 먼저 빼야</b> 나머지가 보여요.';
    } else {
      rows = [['1~5', '괄호 조각 끼우기'], ['Esc', '일시정지']];
      note = '<b>곱이 끝 항, 합이 가운데 항</b>이 되는 두 수를 찾아요.';
    }
    el.side_keys.innerHTML = rows.map(function (r) {
      return '<div class="pk-key"><kbd>' + esc(r[0]) + '</kbd><span>' + esc(r[1]) + '</span></div>';
    }).join('');
    if (el.side_note) el.side_note.innerHTML = note;
  }

  function chipsDef() {
    if (!S || !S.st || S.phase !== 'run') return [];
    var st = S.st;
    if (st.kind === 'crush' && !st.fired) {
      return [{ key: 'Space', label: '✦ 빔 발사', act: fireBeam }];
    }
    if (st.kind === 'pull' && st.crane && !st.crane.lifted) {
      return st.crane.opts.map(function (o) {
        return {
          key: String(o.i + 1), label: '🏗 ' + o.label + ' 들기',
          act: function () { pickCrane(o.i); }
        };
      });
    }
    return [];
  }

  function syncChips() {
    if (!el.chips) return;
    var defs = chipsDef();
    var sig = defs.map(function (d) { return d.key + ':' + d.label; }).join('|');
    if (sig === S.chipsSig) return;
    S.chipsSig = sig;
    el.chips.className = 'chips' + (defs.length ? ' on' : '');
    el.chips.innerHTML = defs.map(function (d, i) {
      return '<button class="chip" data-i="' + i + '" type="button"' + (d.act ? '' : ' disabled') + '>' +
        '<b>' + esc(d.key) + '</b><span>' + esc(d.label) + '</span></button>';
    }).join('');
    Array.prototype.forEach.call(el.chips.querySelectorAll('.chip'), function (btn) {
      btn.addEventListener('click', function () {
        var d = defs[parseInt(btn.dataset.i, 10)];
        try { btn.blur(); } catch (e) {}
        if (d && d.act && !inputLocked()) { SFX.play('click'); d.act(); }
      });
    });
  }

  function syncPadHint() {
    if (!el.padhint || !S || !S.st) return;
    var st = S.st, html;
    if (st.kind === 'card') {
      html = '<b>맞는 결과 조각을 탭</b><i>·</i><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd>';
    } else if (st.kind === 'crush' && !st.fired) {
      html = '<b>식 카드를 탭하거나 빔을 발사</b><i>·</i><kbd>Space</kbd>';
    } else if (st.kind === 'crush') {
      html = '<b>같은 차수 조각을 끌어 겹치기</b><i>·</i><b>접시로 끌기</b><i>·</i><kbd>1~5</kbd><kbd>Enter</kbd><kbd>T</kbd>';
    } else if (st.kind === 'pull' && st.crane && !st.crane.lifted) {
      html = '<b>크레인으로 공통인수를 들어 올리기</b><i>·</i><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd><kbd>C</kbd>';
    } else {
      html = '<b>맞는 괄호 조각을 탭해 홈에 끼우기</b><i>·</i><kbd>1~5</kbd>';
    }
    el.padhint.innerHTML = html;
  }

  /* ---------------------------------------------------------------- 인트로 */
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
    el.intro_rounds.textContent = tierInfo().name + '(' + tierInfo().tag + ') · 문항 ' + st.rounds.length + ' · ' + (tier === 1 ? STAGE_MIN_EASY[idx] : STAGE_MIN[idx]);
    el.btn_intro_go.dataset.idx = String(idx);
    el.btn_intro_go.textContent = idx === 0 ? '성형 시작' : '이어서 성형';
    show('intro');
  }

  /* --------------------------------------------------------------- 기록실 */
  function openRecords() {
    var b = curBest(), ta = save.timeattack || {}, en = save.endless || {}, ch = save.challenge || {};
    var missKeys = Object.keys(save.misses || {})
      .sort(function (a, c) { return save.misses[c] - save.misses[a]; }).slice(0, 4);
    el.records_mount.innerHTML =
      '<div class="rec-grid">' +
        '<div class="rec-card"><h4>수업 모드 최고 · ' + tierInfo().name + '</h4><div class="big"><b>' + (b.score || 0) + '</b><span>점</span>' +
          (b.grade ? '<span class="grade">' + esc(b.grade) + '</span>' : '') + '</div>' +
          '<p>' + tierInfo().name + '(' + tierInfo().tag + ') · 진행 ' + progStage() + '/' + stageList().length + (progCleared() ? ' · 완주' : '') +
          '<br>1단계 ' + (save.stageLv['1'] || 0) + '/' + stageList().length + (save.clearedLv['1'] ? '(완주)' : '') +
          ' · 2단계 ' + (save.stageLv['2'] || 0) + '/' + stageList().length + (save.clearedLv['2'] ? '(완주)' : '') + '</p></div>' +
        '<div class="rec-card"><h4>60초 타임어택</h4><div class="big"><b>' + (ta.score || 0) + '</b><span>점</span>' +
          (ta.grade ? '<span class="grade">' + esc(ta.grade) + '</span>' : '') + '</div>' +
          '<p>정답률 ' + ((ta.accuracy && ta.solved) ? Math.round(ta.accuracy * 100) + '%' : '—') +
          (ta.solved ? ' · ' + ta.solved + '문항' : '') + '</p></div>' +
        '<div class="rec-card"><h4>무한 성형</h4><div class="big"><b>' + (en.score || 0) + '</b><span>점</span>' +
          (en.grade ? '<span class="grade">' + esc(en.grade) + '</span>' : '') + '</div>' +
          '<p>검산 ' + (en.solved || 0) + '문항</p></div>' +
        '<div class="rec-card"><h4>챌린지</h4><div class="big"><b>' + (ch.solved || 0) + '</b><span>문제</span></div>' +
          '<p>' + (ch.cleared ? '함정 5문제 완주' : '함정 5문제 · 실수 1회 종료') + '</p></div>' +
        '<div class="rec-card rec-wide"><h4>스테이지별 최고 · ' + tierInfo().name + '</h4><div class="rec-bars">' +
          stageList().map(function (s, i) {
            var sb = curStageBest()[i] || {};
            /* 점수는 스테이지를 지날수록 누적되므로 기대 최고(단계 수 × 1000점)에 비례시킨다 */
            var pctv = Math.min(100, Math.round((sb.score || 0) / ((i + 1) * 10)));
            return '<div class="rec-bar"><span class="nm">' + esc(s.badge) + '</span>' +
              '<span class="track"><span class="fill' + (pctv < 55 ? ' low' : (pctv < 80 ? ' mid' : '')) + '" style="width:' + pctv + '%"></span></span>' +
              '<span class="v">' + (sb.score || 0) + '점</span></div>';
          }).join('') + '</div></div>' +
        '<div class="rec-card rec-wide"><h4>자주 걸린 함정</h4><div class="rec-miss">' +
          (missKeys.length ? missKeys.map(function (k) {
            var c = codeInfo(k);
            return '<div><b>' + esc(c.label) + '</b><em>' + save.misses[k] + '회</em></div>';
          }).join('') : '<div>아직 기록이 없어요</div>') + '</div></div>' +
      '</div>';
    show('records');
  }

  /* ------------------------------------------------------------------ 일시정지 */
  function togglePause() {
    if (screen !== 'play' || !S) return;
    if (S.paused) closePause(); else openPause();
  }
  function openPause() {
    /* 스테이지 넘김·정답 공개 지연(phase 'ship'/'reveal')에는 멈출 수 없다 —
       지연이 끝나며 리포트로 넘어간 뒤 일시정지 창이 남거나 그 위에 겹치지 않게 */
    if (!S || S.paused || S.phase !== 'run') return;
    S.paused = true;
    cancelDrag();
    run.pauseStart = now();
    el.pause.classList.add('on');
    syncModalInert();
    el.pause_stage.textContent = tierInfo().name + ' · ' + stageBadge() + ' ' + stageName();
    el.pause_score.textContent = S.score + '점';
    /* [R8] 정답률은 리포트와 같은 판(run) 전체 기준
       [R9] 콤보도 지금 콤보(S.combo)만 보여 스테이지가 바뀌면 0처럼 어긋났다 — 클리어·사이드·
       리포트와 같은 판 전체 최고 콤보(runMaxCombo)로 맞춘다 */
    el.pause_rows.innerHTML =
      '<div><span>검산</span><b>' + S.solved + '</b></div>' +
      '<div><span>최고 콤보</span><b>' + runMaxCombo() + '</b></div>' +
      '<div><span>정답률</span><b>' + ((run && run.attempts) ? Math.round(run.correct / run.attempts * 100) + '%' : '—') + '</b></div>';
    el.btn_pause_sound.textContent = SFX.enabled() ? '소리 끄기' : '소리 켜기';
    /* 무한·챌린지·타임어택은 스테이지가 하나라 '이 스테이지 다시'가 어색하다 */
    if (el.btn_pause_restart) el.btn_pause_restart.textContent = mode === 'campaign' ? '이 스테이지 다시' : '처음부터 다시';
    /* 키보드 사용자가 일시정지 창 안에서 바로 조작하게 '계속하기'로 포커스를 옮긴다 */
    try { if (el.btn_resume) el.btn_resume.focus(); } catch (e) {}
    SFX.bgmStop();
    SFX.play('click');
  }
  function closePause() {
    if (!S || !S.paused) return;
    S.paused = false;
    if (run.pauseStart) { run.pauseMs += now() - run.pauseStart; run.pauseStart = 0; }
    el.pause.classList.remove('on');
    syncModalInert();
    /* 일시정지 창 안에 있던 포커스가 사라진 버튼에 남아 엉뚱한 곳이 눌리지 않게 내려놓는다 */
    try { if (document.activeElement && el.pause.contains(document.activeElement)) document.activeElement.blur(); } catch (e) {}
    if (screen === 'play' && SFX.bgmStart) SFX.bgmStart();
  }

  function restartStage() {
    closePause();
    if (!S) return;
    var si = S.stageIdx;
    if (mode === 'campaign') {
      run.stageStats = { attempts: 0, correct: 0, firstTry: 0, total: 0 };
      /* 버린 도중 시도·오개념·세운 식을 스테이지 시작 시점으로 되돌린다 */
      if (run.stageSnap) {
        run.attempts = run.stageSnap.attempts; run.correct = run.stageSnap.correct;
        run.firstTry = run.stageSnap.firstTry; run.total = run.stageSnap.total;
        run.misses = JSON.parse(JSON.stringify(run.stageSnap.misses || {}));
        /* 이미 세이브에 넣은 몫(missMark)이 되돌린 몫보다 크면 기준도 내린다 —
           다음에 다시 틀린 만큼이 이중·누락 없이 집계된다 */
        run.missMark = run.missMark || {};
        Object.keys(run.missMark).forEach(function (k) {
          if ((run.missMark[k] || 0) > (run.misses[k] || 0)) run.missMark[k] = run.misses[k] || 0;
        });
        run.maxCombo = run.stageSnap.maxCombo || 0;
        if (run.answers && run.answers.length > run.stageSnap.answers) run.answers.length = run.stageSnap.answers;
      }
      /* [R8] '이 스테이지 다시' — 이 스테이지에서 보낸 시간은 세지 않고, 앞서 깬 스테이지들의
         누적(elapsedLv)만 물려받는다 */
      run.priorMs = savedElapsed(); run.clearedAtMs = null;
      run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0;
      startStage(si);
    } else {
      /* '처음부터 다시' — 버린 판에서 틀린 오개념은 기록실에 남기고 새 판을 연다 */
      flushMisses();
      run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0; run.priorMs = 0;
      run.attempts = 0; run.correct = 0;
      run.firstTry = 0; run.total = 0; run.misses = {}; run.missMark = {}; run.stages = []; run.answers = [];
      run.maxCombo = 0; run.carry = 0; run.elapsedMs = 0; run.newBest = false; run.cleared = false;
      run.ended = false; run.finalized = false; run.clearedAtMs = null;
      startStage(0);
    }
  }

  function exitToTitle() {
    closePause();
    /* 일시정지→나가기로 판을 버려도 그때까지 틀린 오개념은 기록실에 남긴다(모든 모드) */
    if (run) flushMisses();
    S = null;
    paintTitle();
    show('title');
  }

  /* ---------------------------------------------------------------- 난이도 선택
     타이틀의 1단계(쉬움)/2단계(도전) — 잠금 없이 둘 다 바로 고른다(중1·중2·중3 1단원과 같은 UX).
     기본값은 1단계이고, 사용자가 직접 고른 단계만 세이브(tier·tierPicked)에 남는다. */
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

  /* ------------------------------------------------------------------ 타이틀 */
  function paintTitle() {
    var parts = [];
    var b = curBest();
    if (b.score) parts.push('최고 <b>' + esc(b.score) + '점</b> · ' + esc(b.grade || '-') + '등급');
    if (progStage() > 0) parts.push('진행 <b>' + progStage() + '/' + stageList().length + '</b>' + (progCleared() ? ' (완주)' : ''));
    /* [R9] 타임어택·무한은 0점 첫 판도 기록이다 — 점수 0을 기록 없음으로 보고 타이틀에서 빼지
       않는다. 무한 기록은 0점도 표시하고, 0점에 통과 문항이 있으면 기록실과 같은 'N문항'을 덧붙인다. */
    var taScore = save.timeattack ? (save.timeattack.score || 0) : 0;
    var taSolved = save.timeattack ? (save.timeattack.solved || 0) : 0;
    if (save.timeattack && (own(save.timeattack, 'score') || taScore > 0 || taSolved > 0)) {
      parts.push('타임어택 <b>' + esc(taScore) + '점</b>' + (taScore > 0 ? '' : (taSolved > 0 ? ' · ' + esc(taSolved) + '문항' : '')));
    }
    var enScore = save.endless ? (save.endless.score || 0) : 0;
    var enSolved = save.endless ? (save.endless.solved || 0) : 0;
    if (save.endless && (own(save.endless, 'score') || enScore > 0 || enSolved > 0)) {
      parts.push('무한 <b>' + esc(enScore) + '점</b>' + (enScore > 0 ? '' : (enSolved > 0 ? ' · ' + esc(enSolved) + '문항' : '')));
    }
    if (save.challenge && save.challenge.solved) parts.push('챌린지 <b>' + esc(save.challenge.solved) + '문제</b>');
    el.title_best.innerHTML = parts.length ? parts.join(' · ') : '아직 기록이 없어요 — 첫 식 카드를 부숴 보세요.';
    /* 완주한 뒤에는 이어할 스테이지가 없으므로 '이어하기'를 내린다(누르면 ⑤ 보스가 다시 열렸다).
       [R6] 진행이 5/5까지 찼는데 완주 표시만 빠진 손상·옛 저장값에서도 숨긴다(누르면 ①부터 새 판) */
    var pg = progStage();
    el.btn_continue.style.display = (pg > 0 && pg < stageList().length && !progCleared()) ? '' : 'none';
    sizeTitle();
  }

  /* ------------------------------------------------------------------ 사운드 */
  function toggleSound() {
    var on = SFX.toggle();
    /* 일시정지 중에는 소리를 켜도 BGM을 시작하지 않는다 — 계속하기(closePause)에서 다시 켜진다 */
    if (on && screen === 'play' && !(S && S.paused)) SFX.bgmStart();
    el.btn_sound.textContent = on ? '🔊' : '🔇';
    if (el.btn_pause_sound) el.btn_pause_sound.textContent = on ? '소리 끄기' : '소리 켜기';
    toast(on ? '소리 켜짐' : '소리 꺼짐');
  }

  /* ------------------------------------------------------------------ 루프 */
  function frame(ts) {
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    if (screen === 'title' && tctx) {
      titleT += dt;
      var w = el.cv_title._w || 320, h = el.cv_title._h || 320;
      A.drawTitle(tctx, w, h, titleT);
    }
    if (screen === 'play' && S) {
      update(dt);
      render();
    }
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------ 부팅 */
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
    show('title');
    el.btn_sound.textContent = SFX.enabled() ? '🔊' : '🔇';

    el.btn_start.addEventListener('click', function () {
      SFX.unlock(); SFX.play('click');
      openIntro(0);
    });
    el.btn_continue.addEventListener('click', function () {
      SFX.unlock(); SFX.play('click');
      openIntro(clamp(progStage() || 0, 0, stageList().length - 1));
    });
    el.btn_intro_back.addEventListener('click', function () { SFX.play('click'); paintTitle(); show('title'); });
    el.btn_intro_go.addEventListener('click', function () {
      /* 타이틀의 '공방 시작'을 두 번 찍으면 412×915에서 같은 자리가 '성형 시작' 버튼과 겹쳐
         인트로를 건너뛰던 것 — 화면이 막 바뀐 직후의 클릭은 받지 않는다(키보드 Enter와 같은 기준) */
      if (now() - navAt < 350) return;
      var idx = parseInt(el.btn_intro_go.dataset.idx, 10) || 0;
      SFX.unlock(); SFX.play('click');
      newRun('campaign', idx);
    });
    el.btn_timeattack.addEventListener('click', function () { SFX.unlock(); newRun('timeattack'); });
    el.btn_endless.addEventListener('click', function () { SFX.unlock(); newRun('endless'); });
    el.btn_challenge.addEventListener('click', function () { SFX.unlock(); newRun('challenge'); });
    el.btn_records.addEventListener('click', function () { SFX.play('click'); openRecords(); });
    el.btn_records_back.addEventListener('click', function () { SFX.play('click'); paintTitle(); show('title'); });
    el.btn_records_campaign.addEventListener('click', function () { openIntro(0); });
    el.btn_records_ta.addEventListener('click', function () { newRun('timeattack'); });
    el.btn_records_clear.addEventListener('click', function () {
      if (!window.confirm('이 기기의 성형 기록을 지울까요?')) return;
      window.ArcadeSave.reset(KEY);
      loadSave(); refreshTierUI(); paintTitle(); openRecords();
    });
    el.btn_reset.addEventListener('click', function () {
      if (!window.confirm('이 기기의 성형 기록을 지울까요?')) return;
      window.ArcadeSave.reset(KEY);
      loadSave(); refreshTierUI(); paintTitle(); toast('기록을 지웠어요');
    });
    el.btn_sound.addEventListener('click', toggleSound);
    el.btn_how.addEventListener('click', function () { SFX.play('click'); openHelp(); });
    el.btn_help_close.addEventListener('click', closeHelp);
    el.help.addEventListener('click', function (e) { if (e.target === el.help) closeHelp(); });

    el.btn_home.addEventListener('click', togglePause);
    el.btn_pause.addEventListener('click', togglePause);
    el.btn_resume.addEventListener('click', function () { SFX.play('click'); closePause(); });
    el.btn_pause_restart.addEventListener('click', function () { SFX.play('click'); restartStage(); });
    el.btn_pause_sound.addEventListener('click', toggleSound);
    el.btn_pause_exit.addEventListener('click', function () { SFX.play('click'); exitToTitle(); });

    el.btn_clear_next.addEventListener('click', function () {
      if (screen !== 'clear') return;
      SFX.play('click');
      if (el.btn_clear_next.dataset.last === '1') { endRun('clear'); return; }
      var next = (S ? S.stageIdx : 0) + 1;
      if (next >= stageList().length) { endRun('clear'); return; }
      run.stageStats = { attempts: 0, correct: 0, firstTry: 0, total: 0 };
      /* [R8] 스테이지가 바뀌는 순간부터 다음 구간의 시간을 재고, 앞 구간 누적은 priorMs로
         이어받는다 — 클리어 화면을 읽는 동안의 시간이 '걸린 시간'에 섞이지 않게 */
      run.priorMs = savedElapsed(); run.clearedAtMs = null;
      run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0;
      startStage(next);
    });
    el.btn_clear_report.addEventListener('click', function () { if (screen !== 'clear') return; SFX.play('click'); endRun('report'); });
    el.btn_clear_home.addEventListener('click', function () {
      if (screen !== 'clear') return;
      SFX.play('click');
      /* [R7] '아케이드 홈'은 타이틀이 아니라 중3 허브(../)로 간다 — 다른 단원과 같다.
         마지막 스테이지 클리어 뒤 '수업 리포트'를 거치지 않고 허브로 나가도 완주 최고 기록을 남긴다 */
      if (S && run && mode === 'campaign' && run.cleared) writeFinalBest();
      else if (run) flushMisses();
      window.location.href = '../';
    });

    el.btn_report_again.addEventListener('click', function () {
      var mm = (run && run.mode) || 'campaign';
      if (mm === 'campaign') openIntro(0); else newRun(mm);
    });
    el.btn_report_stage.addEventListener('click', function () { paintTitle(); show('title'); });
    el.btn_report_home.addEventListener('click', function () { SFX.play('click'); window.location.href = '../'; });

    /* 캔버스 입력 — 첫 번째 포인터만 판정에 쓴다(멀티터치에서 두 번째 손가락이
       끌고 있던 조각을 빼앗거나 좌표를 흔들지 않게 pointerId를 추적). */
    var down = false, downPid = null;
    el.cv.addEventListener('pointerdown', function (e) {
      /* 우클릭(button 2)·휠클릭(button 1)·펜 옆 버튼은 게임 입력이 아니다 — 오른쪽 버튼으로 카드·크레인 보기를
         눌러도 오답으로 판정되던 것 차단. 터치·펜·마우스 왼쪽(button 0)만 받는다. */
      if (e.button !== undefined && e.button !== null && e.button !== 0) return;
      e.preventDefault();
      if (down && downPid !== null && e.pointerId !== downPid) return;
      down = true; downPid = e.pointerId;
      if (el.cv.setPointerCapture) { try { el.cv.setPointerCapture(e.pointerId); } catch (err) { } }
      pointerDown(toView(e));
    });
    el.cv.addEventListener('pointermove', function (e) {
      if (downPid !== null && e.pointerId !== downPid) return;
      if (e.pointerType === 'mouse' || down) pointerMove(toView(e));
    });
    el.cv.addEventListener('pointerup', function (e) {
      if (downPid !== null && e.pointerId !== downPid) return;
      down = false; downPid = null;
      pointerUp(toView(e));
    });
    el.cv.addEventListener('pointercancel', function (e) {
      if (downPid !== null && e.pointerId !== downPid) return;
      down = false; downPid = null;
      cancelDrag();
    });
    /* 캡처를 뺏기거나 잃어도 끌기·누름 상태가 남지 않게 — pointercancel 없이 캡처만 풀리면
       down·downPid가 참으로 남아 다음 손가락의 pointerdown을 전부 무시해 판이 잠겼다 */
    el.cv.addEventListener('lostpointercapture', function (e) {
      if (downPid !== null && e.pointerId !== downPid) return;
      down = false; downPid = null;
      cancelDrag();
    });
    /* 우클릭·모바일 길게 누르기로 브라우저 메뉴·선택이 게임 조작에 끼어들지 않게 */
    el.cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    if (el.wrap) el.wrap.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    if (el.chips) el.chips.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    window.addEventListener('keydown', onKey);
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
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', function () {
        if (screen === 'play') relayoutSoon();
        else if (screen === 'title') sizeTitle();
      });
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && S && screen === 'play' && !S.paused && S.phase === 'run') openPause();
    });
    /* 창을 닫거나 새로고침·다른 곳으로 떠날 때도 아직 저장하지 않은 오개념은 남긴다 */
    window.addEventListener('pagehide', function () {
      if (run) flushMisses();
    });

    var _mode = markQuery();
    if (_mode) {
      el.help.classList.remove('on');
      newRun(_mode);
    }
    requestAnimationFrame(frame);
  }

  function markQuery() {
    var q = (location.search || '').toLowerCase();
    if (q.indexOf('mode=ta') >= 0) return 'timeattack';
    if (q.indexOf('mode=endless') >= 0) return 'endless';
    if (q.indexOf('mode=challenge') >= 0) return 'challenge';
    return null;
  }

  /* ------------------------------------------------------------ 디버그 API */
  var api = {
    state: function () {
      if (!S) return { screen: screen, tier: tier };
      var st = S.st;
      return {
        screen: screen, mode: mode, tier: tier, stageIdx: S.stageIdx, roundIdx: S.roundIdx,
        phase: S.phase, kind: S.task ? S.task.k : null, ex: S.task ? S.task.ex : null,
        out: S.task ? S.task.out : null, code: S.task ? S.task.code : null,
        score: S.score, combo: S.combo, energy: S.energy, maxEnergy: S.maxEnergy, solved: S.solved,
        floors: S.floors, towerMax: S.towerMax, leftMs: S.leftMs, limitMs: S.limitMs, rounds: S.rounds ? S.rounds.length : 0, clock: S.clock, grace: S.graceT || 0, paused: S.paused,
        fired: st ? !!st.fired : false,
        misses: run ? JSON.parse(JSON.stringify(run.misses)) : {}, answers: run ? run.answers.slice() : [],
        pieces: st && st.pieces ? st.pieces.map(function (p) {
          return { id: p.id, k: p.k, c: p.c, lab: p.label, slag: p.slag, state: p.state, x: p.x, y: p.y, w: p.w, h: p.h };
        }) : [],
        tray: st && st.tray ? { x: st.tray.x, y: st.tray.y, w: st.tray.w, h: st.tray.h } : null,
        chute: st && st.chute ? { x: st.chute.x, y: st.chute.y, w: st.chute.w, h: st.chute.h } : null,
        card: st && st.card ? { x: st.card.x, y: st.card.y, w: st.card.w, h: st.card.h } : null,
        options: st && st.options ? st.options.map(function (o) { return { label: o.label, x: o.x, y: o.y, w: o.w, h: o.h, ok: o.ok, state: o.state }; }) : [],
        slots: st && st.slots ? st.slots.map(function (s) { return { x: s.x, y: s.y, w: s.w, h: s.h, filled: s.filled, label: s.label }; }) : [],
        chips: st && st.chips ? st.chips.map(function (c) { return { lab: c.lab, x: c.x, y: c.y, w: c.w, h: c.h, state: c.state }; }) : [],
        crane: st && st.crane ? { opts: st.crane.opts.map(function (o) { return { label: o.label, x: o.x, y: o.y, w: o.w, h: o.h, ok: o.ok, state: o.state || 'idle' }; }), lifted: st.crane.lifted } : null,
        revealLabel: st ? st.revealLabel : ''
      };
    },
    view: function () { return { w: view.w, h: view.h, u: view.u, wide: view.wide, full: !!view.full }; },
    start: function (m, i) { newRun(m || 'campaign', i || 0); },
    answer: function () {
      if (!S || S.phase !== 'run' || !S.st) return false;
      var st = S.st;
      if (st.kind === 'card') {
        var i = st.options.map(function (o) { return o.ok; }).indexOf(true);
        if (i < 0) return false;
        pickOption(i);
        return true;
      }
      if (st.kind === 'pull') {
        if (st.crane && !st.crane.lifted) {
          var ci = st.crane.opts.map(function (o) { return o.ok; }).indexOf(true);
          if (ci < 0) return false;
          pickCrane(ci);
        }
        var guard = 0;
        while (S.phase === 'run' && S.st.picked.length < S.st.slots.length && guard++ < 8) {
          var found = -1;
          for (var k = 0; k < S.st.chips.length; k++) {
            var c = S.st.chips[k];
            if (c.state !== 'idle') continue;
            if (divideByLinear(S.st.rem, c.a, c.b)) { found = k; break; }
          }
          if (found < 0) return false;
          pickChip(found);
        }
        return true;
      }
      if (st.kind === 'crush') {
        if (!st.fired) { fireBeam(); forceCrack(); }
        var g2 = 0;
        while (g2++ < 40) {
          if (S.phase !== 'run' || !S.st) break;
          var grid = S.st.pieces.filter(function (p) { return p.state === 'grid'; });
          if (!grid.length) break;
          var a = grid[0];
          if (a.slag) { sendToChute(a); continue; }
          var b = null;
          for (var q = 0; q < grid.length; q++) {
            if (grid[q] !== a && grid[q].state === 'grid' && grid[q].k === a.k && !grid[q].slag) { b = grid[q]; break; }
          }
          if (b) { tryMerge(a, b); continue; }
          sendToTray(a);
        }
        return true;
      }
      return false;
    },
    wrong: function () {
      if (!S || S.phase !== 'run' || !S.st) return false;
      var st = S.st;
      if (st.kind === 'card') {
        for (var i = 0; i < st.options.length; i++) {
          if (!st.options[i].ok && st.options[i].state === 'idle') { pickOption(i); return true; }
        }
        return false;
      }
      if (st.kind === 'pull') {
        if (st.crane && !st.crane.lifted) {
          for (var k = 0; k < st.crane.opts.length; k++) {
            if (!st.crane.opts[k].ok) { pickCrane(k); return true; }
          }
        }
        for (var j = 0; j < st.chips.length; j++) {
          var c = st.chips[j];
          if (c.state === 'idle' && !divideByLinear(st.rem, c.a, c.b)) { pickChip(j); return true; }
        }
        return false;
      }
      if (st.kind === 'crush') {
        if (!st.fired) { fireBeam(); forceCrack(); }
        var grid = S.st.pieces.filter(function (p) { return p.state === 'grid'; });
        if (!grid.length) return false;
        sendToTray(grid[0]);
        if (S.phase === 'run') judgeTray();
        return true;
      }
      return false;
    },
    tap: function (x, y) { pointerDown({ x: x, y: y }); pointerUp({ x: x, y: y }); },
    setTier: function (n, quiet) { setTier(n, quiet !== false); return tier; },
    tierInfo: function () { return tierInfo(); },
    stageList: function () { return stageList().map(function (st) { return { name: st.name, rounds: st.rounds.length }; }); },
    frame: function (n) { for (var i = 0; i < (n || 1); i++) update(0.016); render(); }
  };
  window.PickleG3U2 = api;

  var booted = false;
  function bootOnce() { if (booted) return; booted = true; boot(); }
  window.addEventListener('load', bootOnce);
  if (document.readyState === 'complete' || document.readyState === 'interactive') bootOnce();
})();
