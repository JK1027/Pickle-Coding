/* ==========================================================================
   arcade/g2/unit2-exponent/js/engine.js — 「지수 합체 · 다항식 레시피 공방」 엔진
   중2 수학 2단원 · 식의 계산
   · fuse  : 같은 밑 카드를 끌어 겹쳐 지수 합체 / 거듭제곱 틀 / 나눗셈 접시 → 지수 탁자
   · lane  : 계수 줄 · 문자 줄 두 줄 조리대 (단항식 곱·나눗셈)
   · plate : 동류항 접시 + 부호 스탬프 (다항식 덧·뺄셈)
   · laser : 괄호 앞 계수 레이저 — 안쪽 모든 항을 통과 (분배법칙 · 보스)
   조작(카드를 묶는다)은 학생이 하고, 계산은 학생이 답 카드로 낸다.
   ========================================================================== */
(function () {
  'use strict';

  var D = window.ARC2, A = window.Art2, SFX = window.SFX2;
  var KEY = window.ArcadeSave.key(D.unit, D.gameId);
  var VER = 1;
  var SCORE_CAP = 9999999, ELAPSED_CAP = 21600000;   /* 점수 999만·걸린 시간 6시간 상한 */

  /* ------------------------------------------------------------------ DOM */
  function $(id) { return document.getElementById(id); }
  var el = {};
  ['cv-title', 'btn-start', 'btn-continue', 'btn-timeattack', 'btn-endless', 'btn-challenge', 'btn-records',
    'diff-pick', 'diff-note',
    'title-best', 'btn-reset', 'btn-sound', 'btn-how', 'btn-intro-back', 'intro-step', 'intro-dots',
    'intro-badge', 'intro-name', 'intro-concept', 'intro-text', 'intro-tip', 'intro-rounds', 'btn-intro-go',
    'cv', 'wrap', 'cabinet', 'prompt', 'timerbar', 'timerfill', 'hud-badge', 'hud-name', 'hud-dots', 'hud-lv',
    'hud-time', 'hud-hearts', 'hud-score', 'hud-fever', 'feed', 'order', 'o-tag', 'o-ask2', 'o-ex', 'o-aim',
    'side-guide-stage', 'side-guide', 'side-progress', 'side-run', 'side-facil',
    'clear-badge', 'clear-title', 'clear-conc', 'clear-rows', 'btn-clear-next', 'btn-clear-report',
    'btn-clear-home', 'combo-pop', 'toast', 'help', 'btn-help-close', 'btn-home', 'help-formula', 'help-level',
    'pause', 'pause-meta', 'pause-note', 'btn-pause-resume', 'btn-pause-help', 'btn-pause-restart', 'btn-pause-quit',
    'btn-pause-sound', 'report-mount', 'report-cert', 'report-best', 'record-ribbon', 'btn-report-again',
    'btn-report-stage', 'btn-report-home', 'records-mount', 'btn-records-close'].forEach(function (k) {
    el[k.replace(/-/g, '_')] = $(k);
  });

  var ctx = el.cv.getContext('2d');
  var tctx = el.cv_title ? el.cv_title.getContext('2d') : null;
  var diffBtns = Array.prototype.slice.call(document.querySelectorAll('#diff-pick .dp-chip'));

  /* ---------------------------------------------------------------- 저장 */
  var DEFAULT_SAVE = {
    version: VER, stage: 0, cleared: false, stageBy: {}, clearedBy: {},
    level: 1, levelPicked: false,
    best: {}, timeattack: {}, endless: {}, challenge: {},
    misses: {}, elapsedLv: { '1': 0, '2': 0 }, updatedAt: ''
  };
  var save = JSON.parse(JSON.stringify(DEFAULT_SAVE));
  function hasOwn(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }
  /* R9: 숫자로 읽히는 값(숫자·숫자 문자열)만 수로 본다 — true·배열·객체·'12abc'는 버린다 */
  function numOf(v) {
    if (typeof v === 'number') return isFinite(v) ? v : NaN;
    if (typeof v === 'string' && v.replace(/\s+/g, '') !== '') { var n = Number(v); return isFinite(n) ? n : NaN; }
    return NaN;
  }
  /* 양의 정수로 자르기 — 0 이하·숫자 아님은 0 */
  function capInt(v, cap) {
    var n = numOf(v);
    if (n !== n || n <= 0) return 0;
    return Math.min(cap, Math.floor(n));
  }
  /* 스테이지 진행 수 — 0..스테이지 수 (1e30도 상한으로 자른다) */
  function stageNum(v, len) {
    var n = numOf(v);
    if (n !== n || n < 0) return 0;
    return Math.min(len, Math.floor(n));
  }
  /* 키 순서와 무관한 비교용 문자열 — 정제 결과가 저장된 원본과 같은지(즉시 재저장 필요 여부) 판단 */
  function stableStr(v) {
    if (v === undefined) return 'null';
    if (v === null || typeof v !== 'object') return JSON.stringify(v);
    if (Array.isArray(v)) return '[' + v.map(stableStr).join(',') + ']';
    return '{' + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ':' + stableStr(v[k]); }).join(',') + '}';
  }
  function stageLen(lv) { return (D.stagesFor ? D.stagesFor(lv) : D.stages).length; }
  /* 단계별 진행 — 1단계에서 3스테이지까지 깼어도 2단계는 1스테이지부터 이어하기 */
  function savedStageFor(lv) {
    var n = hasOwn(save.stageBy, lv) ? save.stageBy[lv] : 0;
    if (typeof n !== 'number' || !isFinite(n) || n < 0) n = 0;
    return Math.max(0, Math.min(stageLen(lv), Math.floor(n)));
  }
  function savedClearedFor(lv) { return !!(hasOwn(save.clearedBy, lv) && save.clearedBy[lv]); }
  function savedElapsedFor(lv) {
    var n = hasOwn(save.elapsedLv, lv) ? save.elapsedLv[lv] : 0;
    if (typeof n !== 'number' || !isFinite(n) || n < 0) return 0;
    return Math.min(ELAPSED_CAP, n);
  }
  /* 하위 호환 요약값 — 중2 허브(hub.js)는 최상위 stage·cleared·best만 읽는다.
     난이도별 값(stageBy·clearedBy)에서 항상 다시 계산해, 낮은 단계로 바꿨다가
     높은 진행·클리어를 낮은 값으로 덮어쓰지 않게 한다(진행은 두 단계 중 최대,
     클리어는 둘 중 하나라도 true, best는 두 단계 공용 최고 기록 한 개).
     R8: 손상 저장값의 stageBy(99·-5·'9e99')·clearedBy('yes'·1)가 허브 별·완주 표시로
     새지 않게 여기서도 0..스테이지 수로 자르고, 클리어는 진행과 짝이 맞을 때만 참이다. */
  function syncSummary() {
    var sb = plainObj(save.stageBy) || {}, outS = {}, outC = {};
    ['1', '2'].forEach(function (k) {
      var len = stageLen(+k);
      outS[k] = stageNum(hasOwn(sb, k) ? sb[k] : 0, len);
      outC[k] = outS[k] >= len;
    });
    save.stageBy = outS;
    save.clearedBy = outC;
    save.stage = Math.max(outS['1'], outS['2']);
    save.cleared = !!(outC['1'] || outC['2']);
    if (!plainObj(save.best)) save.best = {};
  }
  /* 저장값의 객체 자리 검사 — 배열·문자열·숫자가 들어와도 버티게(손상된 저장값은 빈 객체로) */
  function plainObj(v) { return (v && typeof v === 'object' && !Array.isArray(v)) ? v : null; }
  /* 오개념 횟수는 양의 정수만 남긴다 — 문자열 'abc'가 그대로 들어오면 writeBest의
     save.misses[코드] += 가 TypeError로 멈춰 그 판의 기록·진행이 통째로 저장되지 않았다.
     아는 오개념 코드만 남긴다 — 손상된 'constructor'·'__proto__'·모르는 열쇠가 기록실
     오개념 줄에 원시 코드 그대로 보이지 않게(형제 단원 R7과 같은 기준, 상한 9999). */
  function cleanMisses(v) {
    var out = {};
    if (!plainObj(v)) return out;
    Object.keys(v).forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(D.codes, k)) return;
      var n = capInt(v[k], 9999);
      if (n) out[k] = n;
    });
    return out;
  }
  /* 모드별 최고 기록 정제 — 손상된 저장값의 문자열 점수('abc'·'12abc')·이상한 등급·범위 밖
     정답률이 타이틀·기록실·인증서에 그대로 나오지 않게 수·등급·비율만 남긴다.
     R9: 점수는 숫자/숫자 문자열만 인정해 9,999,999로 자르고(1e30을 parseInt가 1로 읽던 것),
     음수·문자 점수는 기록 자체를 버린다. 타임어택·무한의 0점 완주 첫 기록은 score:0으로 남긴다 */
  function cleanMode(v, allowZero) {
    var o = plainObj(v);
    if (!o) return {};
    var score = numOf(hasOwn(o, 'score') ? o.score : NaN);
    if (!(score >= 0)) return {};
    score = Math.min(SCORE_CAP, Math.floor(score));
    if (score === 0 && !allowZero) return {};
    var out = { score: score };
    /* 0점 완주에는 등급이 없다 — 점수가 있을 때만 S/A/B/C */
    if (score > 0 && hasOwn(o, 'grade') && typeof o.grade === 'string' && /^[SABC]$/.test(o.grade)) out.grade = o.grade;
    var ac = numOf(hasOwn(o, 'accuracy') ? o.accuracy : 0);
    out.accuracy = (ac === ac) ? Math.max(0, Math.min(1, ac)) : 0;
    return out;
  }
  /* 단계별 누적 걸린 시간(ms) — 이어하기로 나눠 완주해도 리포트 '걸린 시간'이 이어진다.
     손상된 값은 0..6시간으로 정리한다 */
  function cleanElapsed(v) {
    var out = { '1': 0, '2': 0 }, o = plainObj(v);
    if (!o) return out;
    ['1', '2'].forEach(function (k) {
      out[k] = capInt(hasOwn(o, k) ? o[k] : 0, ELAPSED_CAP);
    });
    return out;
  }
  function loadSave() {
    /* R10: 저장값이 아예 없던 첫 방문(rawStr === null)과 빈 문자열('')·깨진 JSON처럼
       읽지 못한 손상값을 구분한다 — 종전에는 ''도 rawStr이 빈 값이라 아래 재저장 조건에
       걸리지 않아 손상값이 저장소에 그대로 남았다 */
    var rawStr = null;
    try { rawStr = window.localStorage.getItem(KEY); } catch (e0) { rawStr = null; }
    var raw = null;
    try { raw = window.ArcadeSave.read(KEY, null); } catch (e1) { raw = null; }
    save = JSON.parse(JSON.stringify(DEFAULT_SAVE));
    if (plainObj(raw)) {
      var lvN = numOf(hasOwn(raw, 'level') ? raw.level : 1);
      var lvRaw = (lvN === 2 ? 2 : 1);
      var rawStageBy = (hasOwn(raw, 'stageBy') && plainObj(raw.stageBy)) ? raw.stageBy : {};
      var stageBy = {};
      /* 손상 저장값 방어: 자기 키(1·2)만, 스테이지 수만큼(0..5) 잘라 담는다.
         '9e99'·99·-5·1e30·배열 같은 값이 허브 요약(stage)·이어하기 버튼에 새지 않게. */
      ['1', '2'].forEach(function (k) {
        stageBy[k] = stageNum(hasOwn(rawStageBy, k) ? rawStageBy[k] : 0, stageLen(+k));
      });
      /* 옛 저장(단계 구분 없음)은 마지막으로 고른 단계의 진행으로 옮긴다 */
      var legacyN = numOf(hasOwn(raw, 'stage') ? raw.stage : 0);
      var legacyStage = (legacyN === legacyN && legacyN > 0) ? Math.min(stageLen(lvRaw), Math.floor(legacyN)) : 0;
      var byMax = Math.max(stageBy['1'], stageBy['2']);
      if (legacyStage > byMax) stageBy[lvRaw] = Math.min(stageLen(lvRaw), legacyStage);
      var rawClearedBy = (hasOwn(raw, 'clearedBy') && plainObj(raw.clearedBy)) ? raw.clearedBy : null;
      var hadCleared = !!(rawClearedBy && ((hasOwn(rawClearedBy, '1') && rawClearedBy['1'] === true) || (hasOwn(rawClearedBy, '2') && rawClearedBy['2'] === true)));
      if (hasOwn(raw, 'cleared') && raw.cleared === true && !hadCleared) stageBy[lvRaw] = Math.max(stageBy[lvRaw], stageLen(lvRaw));
      /* 클리어는 진행과 짝 — clearedBy:'yes'·1만으로 '완주'가 되지 않게 진행에서 도출 */
      var clearedBy = { '1': stageBy['1'] >= stageLen(1), '2': stageBy['2'] >= stageLen(2) };
      save = {
        version: VER,
        stage: Math.max(stageBy['1'], stageBy['2']),
        cleared: !!(clearedBy['1'] || clearedBy['2']),
        stageBy: stageBy,
        clearedBy: clearedBy,
        level: lvRaw,
        levelPicked: hasOwn(raw, 'levelPicked') && raw.levelPicked === true,
        best: cleanMode(hasOwn(raw, 'best') ? raw.best : null, false),
        timeattack: cleanMode(hasOwn(raw, 'timeattack') ? raw.timeattack : null, true),
        endless: cleanMode(hasOwn(raw, 'endless') ? raw.endless : null, true),
        challenge: cleanMode(hasOwn(raw, 'challenge') ? raw.challenge : null, false),
        misses: cleanMisses(hasOwn(raw, 'misses') ? raw.misses : null),
        elapsedLv: cleanElapsed(hasOwn(raw, 'elapsedLv') ? raw.elapsedLv : null),
        updatedAt: (hasOwn(raw, 'updatedAt') && typeof raw.updatedAt === 'string' && raw.updatedAt.length <= 40 &&
          /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/.test(raw.updatedAt)) ? raw.updatedAt : ''
      };
      syncSummary();
    }
    /* R9: 정제 결과가 저장된 원본과 다르면(상한 넘은 점수·프로토타입 열쇠·모르는 열쇠·낡은 형식·
       깨진 JSON/배열/문자열/null) 바로 다시 써 둔다. 정상 저장은 키 순서와 무관하게 같으므로
       다시 쓰지 않는다(updatedAt 유지). 저장값이 아예 없던 첫 방문은 건드리지 않는다 */
    if (rawStr !== null && (raw === null || typeof raw !== 'object' || stableStr(raw) !== stableStr(save))) writeSave();
  }
  function writeSave() {
    save.version = VER;
    syncSummary();
    save.updatedAt = window.ArcadeSave.nowIso();
    window.ArcadeSave.write(KEY, save);
  }

  /* ------------------------------------------------------------------ util */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  /* '^' 표기를 DOM 위첨자로 — 문제 카드·정답 표시가 위첨자로 보이게 */
  function htmlExpr(s) {
    return esc(s).replace(/\^([0-9]+)/g, '<sup>$1</sup>');
  }
  /* 식 끝의 받침에 맞춰 '이에요/예요' — '정답은 5 이에요'처럼 어색하지 않게.
     숫자 2·4·5·9(이·사·오·구)와 문자(a·x…)는 받침이 없어 '예요', 나머지 숫자는 '이에요'.
     단, 위첨자 지수로 끝나면(a^5·x^4) 읽을 때 '제곱'으로 끝나 받침이 있으므로 늘 '이에요'
     (종전에는 끝 숫자만 보고 'a^5예요'·'x^4예요'로 잘못 적었다). */
  function withCopula(s) {
    var t = String(s);
    if (/\^[0-9]+$/.test(t)) return t + '이에요';
    var last = t.charAt(t.length - 1);
    if (/[0-9]/.test(last)) return t + (/[2459]/.test(last) ? '예요' : '이에요');
    if (/[a-z]/i.test(last)) return t + '예요';
    return t + '이에요';
  }
  function shuffle(a) {
    var b = a.slice();
    for (var i = b.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = b[i]; b[i] = b[j]; b[j] = t; }
    return b;
  }
  /* 모르는 코드는 원시 열쇠를 화면에 내보내지 않는다 */
  function codeInfo(c) { return (c && Object.prototype.hasOwnProperty.call(D.codes, c)) ? D.codes[c] : { label: '오답', note: '' }; }
  /* 라운드 정답 표기 — lane·fuse·laser 는 out/card, plate(동류항)는 ok 에만 있다 */
  function ansLabel(rd) { return (rd && (rd.out || rd.card || rd.ok)) || ''; }

  /* ------------------------------------------------------------ 식 문자열 */
  /* 항의 문자 부분 — '5x'→'x', '−7a'→'a', '−2'→'' */
  function letterOf(lab) {
    return String(lab).replace(/^[−-]?[0-9]*/, '').replace(/\s+/g, '');
  }
  function isNum(lab) { return /^[−-]?[0-9]+$/.test(String(lab)); }
  function negOf(lab) { return /^[−-]/.test(String(lab)); }
  /* 항 두 개를 한 덩어리로 보여 줄 때: '5x + 3x', '4a − 7a' */
  function joinTerms(a, b) {
    return String(a) + (negOf(b) ? ' − ' + String(b).replace(/^[−-]/, '') : ' + ' + String(b));
  }
  /* 계수 레이저가 항을 지나간 결과 — 기호와 수를 실제로 계산해 적는다.
     '−'×'−2' → '+2', '−3'×'−1' → '+3'(부호는 붙이지 않는다), '2'×'3' → '6',
     '−3'×'a' → '−3a'. 나눗셈은 '6x^2 ÷ 2x'처럼 나누는 식을 그대로 둔다. */
  function resLabel(coef, term, op) {
    if (op === 'div') return String(term) + ' ÷ ' + String(coef);
    var t = String(term);
    var neg = negOf(coef) !== negOf(t);
    var cm = String(coef).replace(/^[−-]/, ''), tm = t.replace(/^[−-]/, '');
    if (/[a-z]/i.test(t)) return (neg ? '−' : '') + cm + letterOf(t);
    var cv = cm === '' ? 1 : parseFloat(cm), tv = parseFloat(tm);
    var val = (neg ? -1 : 1) * cv * tv;
    if (!isFinite(val)) return cm + tm;
    return String(Math.round(val * 1e6) / 1e6).replace(/-/g, '−');
  }

  /* ----------------------------------------------------------------- state */
  var screen = 'title';
  var mode = 'campaign';
  var S = null, RTex = null, R = null, run = null;
  var lastTs = 0, paused = false, helpPaused = false;

  /* ------------------------------------------------------- 난이도 1단계 / 2단계
     기본은 1단계(쉬움) — P2님 기준 "쉽게 개념 확인하는 정도"의 문항과 넉넉한 제한 시간.
     2단계(도전)는 기존 문항·제한 시간·보스 잠금을 그대로 둔다. 잠금 없이 타이틀에서 고른다. */
  var level = 1;
  function stagesNow() { return (D.stagesFor ? D.stagesFor(level) : D.stages); }
  function levelInfo() { return (D.levelInfo ? D.levelInfo(level) : { id: level, name: level === 1 ? '1단계' : '2단계', tag: level === 1 ? '쉬움' : '도전', note: '' }); }
  function levelTag() { var li = levelInfo(); return li.name + '(' + li.tag + ')'; }
  function diffNoteText() { return levelInfo().note; }
  /* 1단계는 문제당 제한 시간을 넉넉히(+55%), 보스 잠금은 2단에서 재점화, 챌린지는 26초 */
  var EASY_LIMIT_MUL = 1.55;
  /* 60초 타임어택 시작 유예 — 타임어택을 맨 처음부터 시작하면 화면이 자리를 잡고
     첫 주문을 읽는 동안 시계가 벌써 깎엤다(실측 약 1초 손해). 형제 단원과 같은
     1.55초를 준다. 모션 줄이기 설정이면 0.95초만. */
  var TA_GRACE = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 0.95 : 1.55;

  var view = { w: 360, h: 640, dpr: 1, tall: true };
  /* 검수용 URL 플래그(?qa=freeze·?qaAuto=1&stage=N)는 교실 수업 기능이 아니라 검수 전용이다 —
     1단원 unit3-expr와 같이 로컬(localhost·127.0.0.1·file:)에서만 듣는다. */
  var QA_OK = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) || location.protocol === 'file:';
  var QA_FREEZE = QA_OK && /[?&]qa=freeze/.test(location.search);
  var QA_STAGE = (function () {
    var m = /[?&]stage=(\d+)/.exec(location.search);
    return (QA_OK && m) ? Math.max(0, Math.min(stagesNow().length - 1, parseInt(m[1], 10) - 1)) : 0;
  })();

  /* --------------------------------------------------------------- 화면 전환 */
  function show(name) {
    screen = name;
    var list = document.querySelectorAll('.screen');
    for (var i = 0; i < list.length; i++) list[i].classList.toggle('on', list[i].getAttribute('data-screen') === name);
    document.body.classList.toggle('playing', name === 'play');
    if (name !== 'play') {
      document.body.classList.remove('fever');
      if (el.toast) { clearTimeout(toast._t); el.toast.classList.remove('show'); el.toast.textContent = ''; }
      if (el.combo_pop) { el.combo_pop.className = 'combo-pop'; el.combo_pop.textContent = ''; }
      clearTimeout(fbTimer);
      if (el.feed) { el.feed.className = 'feed'; el.feed.innerHTML = ''; }
      if (el.pause) el.pause.classList.remove('on');
      if (el.help) el.help.classList.remove('on');
      syncModalInert();   /* 화면을 옮기며 모달이 함께 닫히면 배경 잠금도 푼다 */
      if (el.hud_fever) el.hud_fever.classList.remove('on');
      /* 떠 있던 모달 안에 남은 포커스는 화면을 옮길 때 놓아 준다 */
      try {
        var ae = document.activeElement;
        if (ae && ae !== document.body && ((el.pause && el.pause.contains(ae)) || (el.help && el.help.contains(ae)))) ae.blur();
      } catch (e) {}
      pauseReturn = null; helpReturn = null;
      paused = false; helpPaused = false;
    }
    if (name === 'play') layout();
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

  /* ---------------------------------------------------------------- 일시정지 */
  function pauseText() {
    if (!el.pause_meta) return;
    var st = stagesNow()[S && S.stageIdx >= 0 ? S.stageIdx : 0];
    var bits = [];
    bits.push(levelTag());
    if (S && mode === 'campaign') bits.push((st.badge || '') + ' ' + st.name);
    else bits.push(modeLabel());
    if (S && S.rounds.length) bits.push('주문 ' + Math.min(S.roundIdx + 1, S.rounds.length) + (mode === 'campaign' ? ' / ' + S.rounds.length : '번째'));
    if (S) bits.push('점수 ' + S.score);
    if (S && mode === 'timeattack') bits.push(S.taGrace > 0 ? '곧 시작 60초' : '남은 시간 ' + Math.ceil(S.timeLeft) + '초');
    else if (S && (mode === 'endless' || mode === 'challenge')) bits.push('하트 ' + Math.max(0, S.hp));
    el.pause_meta.textContent = bits.join(' · ');
    /* 나가기의 실제 결과를 모드별로 알려 준다 — 수업 모드는 깬 스테이지 진행·최고 기록이
       남고 이번 판 점수만 사라지며, 타임어택·무한·챌린지는 판을 끝내야 기록이 남는다. */
    if (el.pause_note) {
      el.pause_note.textContent = mode === 'campaign'
        ? '멈춘 동안에는 게임 시간이 흐르지 않아요. 나가면 이번 판 점수는 사라지고, 깬 스테이지 진행과 최고 기록·오개념 기록은 남아요.'
        : '멈춘 동안에는 게임 시간이 흐르지 않아요. 지금 나가면 이번 판 점수는 기록되지 않고, 최고 기록은 그대로 남으며 틀린 오개념은 기록실에 남아요.';
    }
  }
  /* ---------------------------------------------------------------- 모달 포커스
     도움말·일시정지 창이 떠 있는 동안 Tab 포커스가 그 안에서만 돌게 한다.
     예전에는 Tab이 뒤 화면 버튼으로 빠져나가, 일시정지에서 연 도움말 뒤의
     '이 스테이지 처음부터'·'나가기'·'계속하기'가 Enter로 눌렸다. 열 때는 창 안으로
     포커스를 옮기고, 닫을 때는 열기 전 자리로 되돌린다. */
  var pauseReturn = null, helpReturn = null;
  /* 모달(일시정지·도움말)이 열려 있는 동안 배경 .app을 inert로 잠근다 — 포인터·Tab·
     스크린리더가 뒤 화면으로 새지 않게(모달은 .app 밖에 있다). inert를 지원하지 않는
     환경은 focusin 가드가 밖으로 나간 포커스를 모달 안으로 돌려놓는다. 모달을 닫을 때는
     inert를 먼저 풀고 포커스를 되돌려야 배경 버튼에 포커스가 먹는다. */
  var appRoot = document.querySelector('.app');
  function topModal() {
    if (el.help && el.help.classList.contains('on')) return el.help;
    if (el.pause && el.pause.classList.contains('on')) return el.pause;
    return null;
  }
  function syncModalInert() {
    if (!appRoot) return;
    var on = !!topModal();
    if ('inert' in appRoot) { try { appRoot.inert = on; } catch (e) {} }
  }
  function firstFocusable(container) {
    if (!container) return null;
    var all = container.querySelectorAll('button, a[href], input, select, textarea, [tabindex]');
    for (var i = 0; i < all.length; i++) {
      var n = all[i];
      if (n.disabled || n.getAttribute('tabindex') === '-1') continue;
      if (!n.getClientRects().length) continue;
      return n;
    }
    return null;
  }
  function focusInto(container) {
    var f = firstFocusable(container);
    if (!f) return;
    try { f.focus({ preventScroll: true }); } catch (e) { try { f.focus(); } catch (e2) {} }
  }
  function restoreFocus(target) {
    try {
      if (target && target !== document.body && target.focus && target.getClientRects().length) {
        target.focus({ preventScroll: true });
        return;
      }
      if (document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur();
    } catch (e) {}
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
    try { list[next].focus({ preventScroll: true }); } catch (ef) { try { list[next].focus(); } catch (ef2) {} }
  }
  function setPaused(on) {
    if (on) {
      if (!S || !R || screen !== 'play' || !el.pause) return;
      pauseText();
      syncPauseSound();
      /* 다시 시작 버튼은 모드에 맞게 — 타임어택·무한·챌린지는 판 전체를 새로 시작한다 */
      if (el.btn_pause_restart) el.btn_pause_restart.textContent = (mode === 'campaign') ? '이 스테이지 처음부터' : '이 판 처음부터';
      el.pause.classList.add('on');
      paused = true;
      syncModalInert();
      /* 끌고 있던 카드는 제자리로 — 종전에는 드래그·레이저 중에 일시정지·화면 숨김이 걸리면
         카드가 state 'drag'인 채 남아 다시 집을 수 없었다(터치로는 그 주문을 끝낼 수 없음).
         레이저도 지금까지 밝힌 항을 지워 다음에 처음부터 그리게 한다. */
      if (R.pieces) R.pieces.forEach(function (q) {
        if (q.state === 'drag') { q.state = (R.seatIdx >= 0 && q === R.pieces[R.seatIdx]) ? 'seated' : 'bench'; q.x = q.hx; q.y = q.hy; }
      });
      if (R.laser && R.groups && R.groups[R.laser.gi]) {
        var lg = R.groups[R.laser.gi];
        if (!lg.done) lg.terms.forEach(function (t) { t.lit = 0; });
      }
      R.drag = null; R.sel = null; R.laser = null;
      pauseReturn = document.activeElement;
      focusInto(el.pause);
      SFX.play('click');
    } else {
      if (!paused) return;
      paused = false;
      if (el.pause) el.pause.classList.remove('on');
      syncModalInert();   /* inert를 먼저 풀어야 아래 포커스 복귀가 배경 버튼에 먹는다 */
      lastTs = 0;
      restoreFocus(pauseReturn); pauseReturn = null;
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
    return Math.min(Math.max(0, savedStageFor(level)), stagesNow().length - 1);
  }
  function fillHelp() {
    if (!el.help_formula) return;
    /* 타임어택·무한·챌린지는 다섯 스테이지 주문이 섞여 나온다 — 종전에는 저장된 진행
       단계의 개념 하나만 '지금 스테이지'로 보여 줘서, ②로 적혀 있어도 ①·⑤ 주문이
       나오는 판의 안내가 어긋났다. 플레이 중 비캠페인 모드면 혼합 안내를 보여 준다. */
    if (screen === 'play' && S && S.stageIdx < 0) {
      el.help_formula.innerHTML =
        '<span class="hf-k">' + esc(modeLabel() + ' · ' + levelTag()) + '</span>' +
        '<b>다섯 스테이지의 주문이 섞여 나와요.</b> 같은 밑은 곱하면 지수를 더하고(a<sup>2</sup>×a<sup>3</sup>=a<sup>5</sup>), ' +
        '나누면 빼고(a<sup>6</sup>÷a<sup>2</sup>=a<sup>4</sup>), 틀에 넣으면 곱해요((a<sup>2</sup>)<sup>3</sup>=a<sup>6</sup>). ' +
        '계수는 계수끼리, 문자는 문자끼리! 괄호 앞 계수는 안쪽 모든 항에 곱해요.';
      return;
    }
    var st = stagesNow()[helpStageIdx()];
    el.help_formula.innerHTML =
      '<span class="hf-k">' + esc('지금 스테이지 · ' + (st.badge || '') + ' ' + st.short + ' · ' + levelTag()) + '</span>' +
      '<b>' + st.concept + '</b><br>' + st.tip;
  }
  function openHelp() {
    fillHelp();
    var fromPause = screen === 'play' && paused && el.pause && el.pause.classList.contains('on');
    if (screen === 'play' && S && R && !paused) { helpPaused = true; setPaused(true); }
    helpReturn = fromPause ? el.btn_pause_help : document.activeElement;
    el.help.classList.add('on');
    syncModalInert();
    focusInto(el.help);
    SFX.play('click');
  }
  function closeHelp() {
    el.help.classList.remove('on');
    var wasHelpPaused = helpPaused;
    if (helpPaused) helpPaused = false;
    syncModalInert();   /* 일시정지 위에서 연 도움말이면 일시정지가 아직 열려 있어 inert 유지 */
    restoreFocus(helpReturn); helpReturn = null;
    if (wasHelpPaused) setPaused(false);
  }
  function restartStage() {
    setPaused(false);
    el.help.classList.remove('on');
    helpPaused = false;
    if (!S) { show('title'); paintTitleBest(); return; }
    SFX.play('click');
    if (mode === 'campaign' && run && run.mode === 'campaign') {
      /* 다시 시작한 판은 새로 센다 — 버린 판의 주문 수·시도 횟수는 리포트 분모에서 뺀다 */
      rollbackStageRun();
      startStage(S.stageIdx);
    } else {
      /* 타임어택·무한·챌린지 '이 판 처음부터' — 버린 판에서 틀린 오개념은 기록실에 남긴다 */
      flushMisses();
      newRun(mode, 0);
    }
  }

  /* ---------------------------------------------------------------- 레이아웃 */
  function layout() {
    var vw = window.innerWidth, vh = window.innerHeight;
    /* 모바일 풀블리드: 600px 이하 세로 화면에서는 캔버스가 좌우 여백·흰 액자
       없이 화면 폭을 그대로 꽉 채우고, 높이는 cabinet의 남은 세로 공간을 모두
       쓴다. 종전 9:16 고정은 360×640에서 폭 282px(78%)로 줄고 390×844·412×915
       에서도 좌우 여백+흰 테두리 7px이 남았다. park.css 풀블리드 규칙과 같은 기준.
       768 태블릿·PC 와이드(1280×720·1920×945) 레이아웃은 그대로 두고, 가로로
       눕힌 휴대폰은 9:16 세로 띠 대신 와이드 틀로 그린다(다른 단원과 같은 기준). */
    var fullBleed = vw <= 600 && vh >= vw;
    var maxW = Math.max(280, document.documentElement.clientWidth - 12);
    var cw = Math.min(el.cabinet.clientWidth || 360, maxW);
    /* R7: 비-풀블리드에서 캔버스 높이 하한 240은 실제 남은 높이보다 클 때(568×320
       cabinet 178px·640×360 217px) 캔버스가 접시·주문 칸 위로 31px 넘쳐 주문 식을
       덮고 화면 밖으로 잘렸다 → 하한 140으로 낮춰 남은 높이 안에 들어오게 한다 */
    var ch = Math.max(fullBleed ? 240 : 140, (el.cabinet.clientHeight || 520) - 6);
    var asp, w, h;
    if (fullBleed) {
      /* CSS(@media ≤600px 세로)에서 cabinet 패딩·화면 좌우 패딩이 0이므로
         cabinet의 client 크기가 곧 화면에 꽉 찬 캔버스 크기다 */
      w = Math.floor(el.cabinet.clientWidth || vw);
      h = Math.floor(el.cabinet.clientHeight || 520);
      asp = w / h;
    } else {
      if (vw >= 1024) asp = clamp(cw / ch, 1.28, 1.72);
      /* R7: 폭 하한 640→480 — 568×320(구형 가로폰)도 9:16·1.42 틀 대신 넓은 캔버스로 */
      /* R8: 가로로 눕힌 휴대폰의 aspect 상한 1.90→2.20 — 844×390·915×412에서 캔버스가
         화면 폭의 52%뿐이라 좌우 여백이 컸다(443×233→513×233·485×255→561×255) */
      else if (vw >= 480 && vw > vh * 1.3) asp = clamp(cw / ch, 1.30, 2.20);   /* 가로로 눕힌 휴대폰 — 캔버스를 넓게 */
      else if (vw >= 768) asp = (cw / ch > 1.15) ? 1.42 : 0.78;
      else if (vw > vh && vh < 500) asp = (cw / ch > 1.15) ? 1.42 : 0.78;
      else asp = 0.5625;
      w = cw; h = w / asp;
      if (h > ch) { h = ch; w = h * asp; }
      w = Math.round(w); h = Math.round(h);
    }
    el.wrap.style.width = w + 'px';
    el.wrap.style.height = h + 'px';
    el.wrap.style.maxWidth = fullBleed ? '100%' : '';

    var dpr = Math.min(2, window.devicePixelRatio || 1);
    el.cv.width = Math.round(w * dpr);
    el.cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view.w = w; view.h = h; view.dpr = dpr;
    view.full = fullBleed;
    view.tall = asp < 0.95;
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
    var boss = A.iu(an.boss[0], an.boss[1]);
    var cardH = Math.min(clamp(H * (view.tall ? 0.086 : 0.108), 38, 80), W * 0.17);
    var g = {
      W: W, H: H, an: an, cx: W / 2,
      counterY: counter.y,
      beltY: belt.y,
      oven: oven,
      chef: chef,
      boss: boss,
      benchY: counter.y - cardH * 0.62,
      cardH: cardH
    };
    g.answerH = clamp(g.cardH * 0.86, 34, 62);
    /* 답 카드 벨트가 캔버스 밖으로 잘리지 않게 — 768×1024처럼 4:5에 가까운 틀 보정 */
    g.beltY = Math.max(counter.y + g.answerH, Math.min(g.beltY, H - g.answerH * 1.14));
    return g;
  }

  /* =====================================================================
     세션 · 라운드
     ===================================================================== */
  function stageStat() {
    var idx = S ? S.stageIdx : -1;
    var key = idx >= 0 ? 's' + idx : 'all';
    if (!run.stageStats[key]) {
      var st = idx >= 0 ? stagesNow()[idx] : null;
      run.stageStats[key] = {
        badge: st ? st.badge : '', name: st ? st.short : '혼합',
        firstTry: 0, total: 0, correct: 0, order: idx >= 0 ? idx : 99
      };
    }
    return run.stageStats[key];
  }

  function newRun(m, stageIdx, priorMs) {
    mode = m;
    /* R8: 이어하기로 시작하면 앞서 깬 스테이지들의 걸린 시간을 이어받는다(신규 판은 0) */
    var prior = (isFinite(priorMs) && priorMs > 0) ? Math.min(ELAPSED_CAP, priorMs) : 0;
    if (m === 'campaign' && !(stageIdx > 0)) {
      save.elapsedLv = cleanElapsed(save.elapsedLv);
      save.elapsedLv[level] = 0;
    }
    run = {
      mode: m, startAt: Date.now(), elapsedMs: prior, stageBaseMs: 0,
      stageStats: {}, misses: {}, savedMisses: {}, attempts: 0, correct: 0,
      firstTry: 0, total: 0, cleared: false,
      newRecord: false, recordDelta: 0, bestBase: {},
      /* 판 전체의 최대 콤보 — 스테이지마다 S.maxCombo가 0으로 새로 시작하므로
         리포트·인증서의 '최대 콤보'는 이 판 전체 값을 따로 쌓아야 마지막 스테이지 값만
         남지 않는다 */
      maxCombo: 0, stageEntryMaxCombo: 0
    };
    if (m === 'campaign') {
      startStage(stageIdx || 0);
    } else {
      var all = [];
      stagesNow().forEach(function (st) { all = all.concat(st.rounds); });
      S = {
        mode: m, stageIdx: -1,
        rounds: m === 'challenge' ? all.slice() : shuffle(all), roundIdx: 0,
        hp: m === 'endless' ? 3 : (m === 'challenge' ? (level === 1 ? 2 : 1) : 3),
        maxHp: m === 'endless' ? 3 : (m === 'challenge' ? (level === 1 ? 2 : 1) : 3),
        t: 0, score: 0, combo: 0, maxCombo: 0, fever: 0,
        parts: [], texts: [], rings: [], shake: 0, flash: 0,
        timeLeft: m === 'timeattack' ? 60 : 0, taGrace: m === 'timeattack' ? TA_GRACE : 0,
        boss: null, ovenHot: 0, roundLimit: 0, mult: m === 'challenge' ? 1.5 : 1
      };
      run.newRecord = false; run.recordDelta = 0; run.bestBase = {};
      show('play');
      layout();
      startRound(0);
      syncHud();
      SFX.play('start');
    }
  }

  /* R10: 스테이지를 버리고 다시 시작할 때(또는 0정답 재도전) 그 스테이지에서 쌓인 판 집계·오개념을
     진입 시점으로 되돌린다 — 첫 시도 정답·주문 수·조리 수·시도 횟수(attempts)·콤보·걸린 시간.
     전에는 attempts를 되돌리지 않아 재시작 뒤에도 버린 판의 오답 시도가 남았다 */
  function rollbackStageRun() {
    if (!S || !run) return;
    var ss = run.stageStats['s' + S.stageIdx];
    if (ss) {
      run.firstTry = Math.max(0, run.firstTry - ss.firstTry);
      run.total = Math.max(0, run.total - ss.total);
      run.correct = Math.max(0, run.correct - (ss.correct || 0));
      delete run.stageStats['s' + S.stageIdx];
    }
    run.attempts = Math.max(0, run.stageEntryAttempts || 0);
    /* 버린 판에서 쌓인 오개념도 되돌린다 — 이어서 하는 판의 리포트에 남지 않게 */
    if (S.missBase) run.misses = JSON.parse(JSON.stringify(S.missBase));
    /* 버린 판의 콤보도 되돌린다 — 재시작 전의 연속 정답이 리포트 최고 콤보를 부풀리지 않게 */
    run.maxCombo = run.stageEntryMaxCombo || 0;
    /* R9: 버린 시도에서 보낸 플레이 시간도 되돌린다 — 이 스테이지 시작 시점(stageBaseMs)으로 */
    run.elapsedMs = run.stageBaseMs || 0;
  }

  function startStage(idx) {
    var st = stagesNow()[idx];
    if (run) run.stageEntryMaxCombo = run.maxCombo || 0;   /* 이 스테이지를 시작할 때의 판 콤보 — 재시작 롤백 기준 */
    /* R10: '이 스테이지 처음부터'로 버릴 때 되돌릴 이 스테이지 진입 시점의 시도 횟수 */
    if (run) run.stageEntryAttempts = run.attempts || 0;
    /* R9: '이 스테이지 처음부터'로 버릴 때 되돌릴 이 스테이지 시작 시점의 플레이 시간 */
    if (run) run.stageBaseMs = run.elapsedMs || 0;
    S = {
      mode: 'campaign', stageIdx: idx,
      rounds: st.rounds, roundIdx: 0,
      hp: 5, maxHp: 5,
      t: 0, score: (run && run.carry) ? run.carry : 0, combo: 0, maxCombo: 0, fever: 0,
      parts: [], texts: [], rings: [], shake: 0, flash: 0,
      timeLeft: 0,
      boss: st.boss ? { lock: 0, max: (level === 1 ? 2 : 3), dead: 0, hit: 0 } : null,
      ovenHot: 0, roundLimit: 0, mult: 1
    };
    S.missBase = run ? JSON.parse(JSON.stringify(run.misses)) : {};
    show('play');
    layout();
    startRound(0);
    syncHud();
    if (st.boss) SFX.play('bossSpawn'); else SFX.play('start');
  }

  var LIMIT = { fuse: 34, lane: 40, plate: 34, laser: 48 };

  function startRound(idx) {
    S.roundIdx = idx;
    var rd = S.rounds[idx];
    R = {
      d: rd, t: 0, done: false, mistakes: 0, tries: 0, phase: 'manip',
      pieces: [], answers: [], labels: [], anscool: {},
      drag: null, sel: null, laser: null, beamA: 0,
      fused: null, lanes: null, plate: null, groups: null, paren: null, parenOpen: false
    };
    S.roundLimit = QA_FREEZE ? 0
      : Math.round(((LIMIT[rd.k] || 36) + (rd.groups && rd.groups.length > 1 ? 12 : 0)) * (level === 1 ? EASY_LIMIT_MUL : 1));
    if (mode === 'challenge') S.roundLimit = (level === 1) ? 26 : 20;
    if (mode === 'timeattack') S.roundLimit = 0;      /* 타임어택은 전체 60초 하나 — 문제별 숨은 제한 시간 없음 */
    if (mode === 'endless') {
      /* 30초마다 16%씩 빨라진다 — 다음 주문의 제한 시간이 그만큼 짧아진다 */
      S.speed = 1 + Math.floor(S.t / 30) * 0.16;
      S.roundLimit = Math.max(8, Math.round(S.roundLimit / S.speed));
    }
    if (rd.k === 'fuse') setupFuse();
    else if (rd.k === 'lane') setupLane();
    else if (rd.k === 'plate') setupPlate();
    else setupLaser();

    clearTimeout(fbTimer);
    if (el.feed) { el.feed.className = 'feed'; el.feed.innerHTML = ''; }
    if (el.toast) { clearTimeout(toast._t); el.toast.classList.remove('show'); }
    if (el.combo_pop) el.combo_pop.className = 'combo-pop';
    tickLast = -1;

    layoutRound();
    syncOrder();
    syncHud();
    layout();
    document.body.classList.remove('fever');
    if (S.fever > 0) document.body.classList.add('fever');
  }

  function mkPiece(id, label) {
    var m = { id: id, label: label, x: 0, y: 0, hx: 0, hy: 0, w: 80, h: 44, size: 22, state: 'bench', pop: 0, shake: 0, alpha: 1 };
    return m;
  }

  /* ------------------------------------------------------------------ fuse */
  function setupFuse() {
    var rd = R.d;
    R.pieces = rd.pieces.map(function (lab, i) { return mkPiece('p' + i, lab); });
    R.seatIdx = (rd.tool === 'div') ? (rd.seat || 0) : -1;
    R.frameOn = (rd.frame !== undefined && rd.frame !== null);
    R.frameN = rd.frame;
    R.tool = rd.tool;
  }

  /* ------------------------------------------------------------------ lane */
  function setupLane() {
    var rd = R.d;
    R.pieces = rd.pieces.map(function (lab, i) { return mkPiece('p' + i, lab); });
    R.lanes = {
      coef: { items: [], solved: null, boxes: [] },
      letter: { items: [], solved: null, boxes: [] }
    };
    R.need = { coef: 0, letter: 0 };
    R.pieces.forEach(function (p) { R.need[isNum(p.label) ? 'coef' : 'letter']++; });
  }

  /* ----------------------------------------------------------------- plate */
  function setupPlate() {
    var rd = R.d;
    R.pieces = rd.pieces.map(function (lab, i) { return mkPiece('p' + i, lab); });
    if (rd.paren) {
      R.paren = { sign: rd.paren.sign, terms: rd.paren.terms.slice(), open: false, x: 0, y: 0, w: 0, h: 0 };
    }
    R.groups = [];
  }

  /* ----------------------------------------------------------------- laser */
  function setupLaser() {
    var rd = R.d;
    R.groups = rd.groups.map(function (g, i) {
      return {
        coef: g.coef, op: g.op, done: false, x: 0, y: 0, w: 0, h: 0, gx: 0, gw: 0,
        terms: g.terms.map(function (t) { return { label: t, lit: 0, x: 0, w: 0 }; })
      };
    });
    R.head = rd.head || '';
  }

  /* ------------------------------------------------------------- 배치/크기 */
  function layoutRound() {
    if (!R) return;
    var G = geom(), i;
    R.G = G;

    if (R.d.k === 'fuse') {
      var ch = G.cardH, base = ch * 0.5;
      /* 세로 화면에서 두 카드 자리 간격보다 카드 폭이 커져 두 카드가 서로 붙어
         보였다 → 간격과 카드 폭을 자리 안으로 맞춘다.
         세로 폰에서는 오른쪽 거듭제곱 틀(지수 배지 포함)이 오른쪽 끝에 서 있는 셰프
         자리와 겹쳐, 셰프가 틀·배지 뒤로 반쯤 비쳤다(390×844·412×915 실측).
         → 틀을 셰프 왼쪽까지 당기고(배지가 셰프와 6px 떨어지게), 합체 접시와
            두 카드 자리도 틀 왼쪽 안에 맞춰 줄인다. 카드 폭은 여유가 있으면 종전 크기. */
      var fw = G.W * (view.tall ? 0.24 : 0.185), fh = ch * (view.tall ? 1.5 : 1.34);
      var frameX, pbX, pbW, seatA, seatB;
      if (view.tall) {
        var chefW = G.H * 0.105 * ((A.spr.chef && A.spr.chef.ok) ? (A.spr.chef.w / A.spr.chef.h) : 0.7365);
        /* drawChef와 같은 식으로 그려질 셰프의 왼쪽 끝 — 태블릿처럼 한계에 안 닿고 설 수도 있다 */
        var chefX = Math.min(G.W - chefW / 2 - 2, Math.max(chefW / 2 + 2, G.chef.x));
        var chefLeft = chefX - chefW / 2;
        var badgeOut = fw * 0.19 * 1.35;         /* 틀 오른쪽으로 튀어나오는 지수 배지 폭 */
        frameX = Math.max(G.W * 0.5, Math.min(G.W * 0.665, chefLeft - 6 - fw - badgeOut));
        pbX = G.W * 0.055;
        pbW = Math.max(G.W * 0.36, frameX - 8 - pbX);
        seatA = pbX + pbW * 0.26;
        seatB = pbX + pbW * 0.74;
      } else {
        frameX = G.W * 0.565;
        pbX = G.W * 0.055; pbW = G.W * 0.435;
        seatA = G.W * 0.20; seatB = G.W * 0.36;
      }
      var seatGap = Math.abs(seatB - seatA);
      R.pieces.forEach(function (p) {
        var m = A.measure(ctx, p.label, base);
        p.size = Math.min(base, base * ((ch * 1.6 - 14) / Math.max(1, m.w)));
        p.w = Math.max(ch * 1.5, Math.min(G.W * 0.34, m.w + ch * 0.75));
        if (R.tool !== 'pow' && R.pieces.length > 1) p.w = Math.min(p.w, seatGap - Math.max(8, seatGap * 0.10));
        p.h = ch;
      });
      if (R.tool === 'pow') {
        R.pieces[0].hx = G.W * 0.30; R.pieces[0].hy = G.benchY;
      } else {
        R.pieces[0].hx = seatA; R.pieces[0].hy = G.benchY;
        if (R.pieces[1]) { R.pieces[1].hx = seatB; R.pieces[1].hy = G.benchY; }
      }
      R.pieces.forEach(function (p) { if (p.state === 'bench' || p.state === 'seated') { p.x = p.hx; p.y = p.hy; } });
      /* R8: 나눗셈 판정 뒤(resize) 접시에 앉은 카드가 되살아나 결과 위에 겹치던 것 방지 — 조작 중에만 앉힌다 */
      if (R.seatIdx >= 0 && R.phase === 'manip' && !R.done) R.pieces[R.seatIdx].state = 'seated';
      R.plateBox = { x: pbX, y: G.benchY - ch * (view.tall ? 0.80 : 0.82), w: pbW, h: ch * (view.tall ? 1.60 : 1.64) };
      if (R.frameOn) {
        R.frameBox = { x: frameX, y: G.benchY - fh * 0.5, w: fw, h: fh };
        var xr = R.frameBox.x;
        R.pieces.forEach(function (p) {
          /* 틀이 카드를 덮지 않게 — 두 번째 카드는 조금 왼쪽으로 */
          if (p.hx + p.w / 2 > xr - 6) p.hx = xr - 6 - p.w / 2;
        });
        R.pieces.forEach(function (p) { if (p.state === 'bench') { p.x = p.hx; p.y = p.hy; } });
      }
      if (R.fused) {
        if (R.fused.inFrame && R.frameBox) {
          R.fused.x = R.frameBox.x + R.frameBox.w / 2; R.fused.y = G.benchY;
        } else {
          R.fused.x = view.tall ? (R.plateBox.x + R.plateBox.w / 2) : G.W * 0.40;
          R.fused.y = G.benchY - ch * 0.06;
        }
      }
    }

    if (R.d.k === 'lane') {
      var chh = G.cardH;
      R.laneBox = {
        coef: { x: G.W * 0.045, y: G.benchY - chh * 1.78, w: G.W * 0.385, h: chh * 0.95 },
        letter: { x: G.W * 0.485, y: G.benchY - chh * 1.78, w: G.W * 0.335, h: chh * 0.95 }
      };
      R.ticketY = G.benchY - chh * 0.34;
      R.exprY = G.benchY - chh * 0.86;
      var pw = G.W * 0.185, ph = chh * 0.86;
      R.pieces.forEach(function (p, ix) {
        p.w = Math.min(G.W * 0.22, Math.max(G.W * 0.15, pw));
        p.h = ph;
        p.size = Math.min(ph * 0.46, ph * 0.46);
        p.hx = G.W * (0.135 + ix * 0.195);
        p.hy = G.benchY + chh * 0.84;
        if (p.state === 'bench') { p.x = p.hx; p.y = p.hy; }
      });
      /* R8: 회전·창 크기 변경 때 줄에 이미 놓인 카드도 새 줄 칸 위치로 — 전에는 이전
         캔버스 좌표(tx·ty)에 그대로 남아 줄 밖으로 어긋났다 */
      if (R.lanes) ['coef', 'letter'].forEach(function (k) {
        if (R.lanes[k] && R.lanes[k].items && R.lanes[k].items.length) layoutLaneItems(k);
      });
    }

    if (R.d.k === 'plate') {
      var cp = G.cardH;
      R.plateBox = { x: G.W * 0.13, y: G.benchY - cp * 0.16, w: G.W * 0.62, h: cp * 1.18 };
      var n = R.pieces.length + (R.paren ? 1 : 0);
      var pw2 = Math.min(G.W * (view.tall ? 0.26 : 0.30), cp * 2.2), ph2 = cp * 0.92;
      var span = G.W * (view.tall ? 0.44 : 0.62);
      var step = n > 1 ? span / (n - 1) : 0;
      var x0 = G.W * 0.5 - (n > 1 ? span / 2 : 0);
      R.pieces.forEach(function (p, ix) {
        var m = A.measure(ctx, p.label, cp * 0.46);
        p.size = cp * 0.44 * Math.min(1, (pw2 - 12) / Math.max(1, m.w));
        p.w = pw2; p.h = ph2;
        p.hx = x0 + step * ix;
        p.hy = G.benchY - cp * 0.92;
        if (p.state === 'bench') { p.x = p.hx; p.y = p.hy; }
      });
      if (R.paren) {
        R.paren.w = Math.min(G.W * 0.40, cp * 2.6);
        R.paren.h = ph2;
        R.paren.x = x0 + step * R.pieces.length;
        R.paren.y = G.benchY - cp * 0.86;
      }
      layoutGroups();
    }

    if (R.d.k === 'laser') {
      var cl = Math.min(G.cardH * 0.96, G.W * 0.15);
      var gapU = cl * 0.62, gapT = cl * 0.30;
      R.headW = R.head ? Math.max(cl * 1.6, A.measure(ctx, R.head, cl * 0.46).w + cl * 0.8) : 0;
      var total = (R.headW ? R.headW + gapU : 0);
      R.groups.forEach(function (g) {
        var done = !!g.done, div = g.op === 'div';
        /* 통과한 괄호는 계수 칩·괄호를 걷어내고 조사한 결과 항만 남긴다 */
        g.labels = g.terms.map(function (t) {
          return done ? resLabel(g.coef, t.label, g.op) : t.label;
        });
        if (!done) g.coefW = Math.max(cl * 1.18, A.measure(ctx, g.coef, cl * 0.46).w + cl * 0.7);
        g.termW = g.labels.map(function (lab) {
          return Math.max(cl * 1.8, A.measure(ctx, lab, cl * 0.42).w + cl * 1.0);
        });
        g.innerW = g.termW.reduce(function (a, b) { return a + b; }, 0) + gapT * (g.terms.length - 1) + cl * 0.55;
        if (done) g.wU = g.innerW + cl * 0.3;
        else if (div) g.wU = g.innerW + cl * 0.62 + g.coefW;   /* 나눗셈은 나누는 수를 괄호 오른쪽에 */
        else g.wU = g.coefW + g.innerW + cl * 0.2;
        total += g.wU + gapU;
      });
      total -= gapU;
      var sc = Math.min(1, (G.W * 0.78) / Math.max(1, total));
      R.laserScale = sc;
      R.laserY = G.benchY;
      R.laserCl = cl * sc;
      var x = G.W * 0.44 - (total * sc) / 2;
      if (R.head) {
        R.headBox = { x: x + (R.headW * sc) / 2, w: R.headW * sc, h: cl * 0.90 * sc, size: cl * 0.46 * sc };
        x += (R.headW + gapU) * sc;
      } else R.headBox = null;
      R.groups.forEach(function (g) {
        var done = !!g.done, div = g.op === 'div';
        g.h = cl * sc;
        g.y = G.benchY;
        g.divX = 0;
        g.bbox = { x: x, y: G.benchY - cl * 0.66 * sc, w: (g.innerW + cl * 0.16) * sc, h: cl * 1.34 * sc };
        var cx0;
        if (done) {
          /* 통과 결과만 남기므로 괄호·계수 칩이 없다 — 결과 칩을 가운데에 편다 */
          g.coefBox = null;
          g.bbox.x = x;
          g.bbox.w = g.innerW * sc;
          cx0 = x + cl * 0.20 * sc;
        } else if (div) {
          cx0 = x + cl * 0.30 * sc;
        } else {
          g.coefBox = { x: x + (g.coefW * sc) / 2, w: g.coefW * sc, h: cl * 0.86 * sc, size: cl * 0.46 * sc };
          g.bbox.x = x + (g.coefW + cl * 0.14) * sc;
          cx0 = g.bbox.x + cl * 0.30 * sc;
        }
        g.terms.forEach(function (t, i) {
          t.w = g.termW[i] * sc;
          t.x = cx0 + t.w / 2;
          cx0 += t.w + gapT * sc;
        });
        g.bbox.w = (cx0 - gapT * sc - g.bbox.x) + cl * 0.30 * sc;
        if (div && !done) {
          /* 괄호 오른쪽에 ÷ 기호와 나누는 식 — "(6x² + 4x) ÷ 2x"로 읽히게 */
          g.divX = g.bbox.x + g.bbox.w * 1.08 + cl * 0.14 * sc;
          g.coefBox = {
            x: g.divX + cl * 0.30 * sc + (g.coefW * sc) / 2,
            w: g.coefW * sc, h: cl * 0.86 * sc, size: cl * 0.46 * sc
          };
        }
        g.x = g.bbox.x + g.bbox.w / 2;
        x += (g.wU + gapU) * sc;
      });
    }

    /* 답 카드/탁자 — 벨트 위에 고정 슬롯으로 (움직이지 않아 아이가 놓치지 않는다) */
    layoutAnswers();
  }

  function layoutAnswers() {
    if (!R || !R.answers.length) return;
    var G = R.G;
    var n = R.answers.length;
    var base = G.cardH * 0.46, maxW = 0;
    R.answers.forEach(function (a) {
      var m = A.measure(ctx, a.label, base);
      maxW = Math.max(maxW, m.w);
      a.size = base;
    });
    var slotW = (G.W * 0.94) / n;
    R.answers.forEach(function (a, i) {
      a.w = Math.min(slotW - 10, Math.max(maxW + G.cardH * 1.5, G.cardH * 1.5));
      a.h = G.answerH;
      a.size = Math.min(base, a.h * 0.44 * ((a.w - 12) / Math.max(1, maxW)));
      a.x = G.W * 0.03 + slotW * (i + 0.5);
      a.y = G.beltY;
    });
  }

  function layoutGroups() {
    if (!R || R.d.k !== 'plate') return;
    var G = R.G, cp = G.cardH;
    var total = R.groups.length;
    var soloLeft = R.pieces.filter(function (p) { return p.state === 'bench'; });
    var cells = [];
    R.groups.forEach(function (g) { cells.push({ g: g }); });
    soloLeft.forEach(function (p) { cells.push({ p: p }); });
    var n = Math.max(1, cells.length);
    /* 괄호를 열면 3장(3x, x, −2)이 한 줄에 서는데, 0.86W로 펼치면 양 끝 카드가
       화면 밖으로 ~24px 잘렸다(390·412·430 폰). 가장 넓은 카드가 양옆 6px 안에
       들어오도록 펼침 폭을 제한한다. */
    var cardW = Math.min(G.W * (view.tall ? 0.26 : 0.30), cp * 2.2);
    var groupW = Math.min(G.W * 0.42, cp * 2.4);
    var wmax = 0;
    cells.forEach(function (c) { wmax = Math.max(wmax, c.g ? groupW : cardW); });
    var fitSpan = Math.max(0, G.W - wmax - 12);
    var span = Math.min(G.W * 0.86, n * cp * 2.0, fitSpan);
    var step = n > 1 ? span / (n - 1) : 0;
    var x0 = G.W * 0.5 - (n > 1 ? span / 2 : 0);
    cells.forEach(function (c, i) {
      var x = x0 + step * i;
      var y = G.benchY + cp * 0.16;
      if (c.g) {
        c.g.x = x; c.g.y = y;
        c.g.w = groupW; c.g.h = cp * 1.0;
      } else {
        c.p.hx = x; c.p.hy = y;
        if (c.p.state === 'bench') { c.p.x = x; c.p.y = y; }
      }
    });
  }

  /* --------------------------------------------------------------- 문제 카드 */
  function syncOrder() {
    if (!R) return;
    var rd = R.d;
    var st = stagesNow()[S.stageIdx >= 0 ? S.stageIdx : 0];
    el.o_tag.textContent = R.done ? (R.timeout ? '시간 초과' : '조리 완료')
      : (mode === 'campaign' ? ('주문 ' + (st.badge || '')) : modeLabel());
    el.o_ask2.textContent = rd.ask || '';
    /* 결과는 식 옆에 같은 줄로 붙인다. 별도 줄(o-aim)로 붙이면 주문 카드가 27px
       높아지면서 그만큼 캔버스가 줄지 않아 아래로 넘쳐, 정답 카드 벨트와 하단
       안내문이 잘리고 주문 카드·피드백과 겹쳤다(0.88초 동안). */
    var doneLen = R.done ? String(ansLabel(rd)).length + 3 : 0;
    el.o_ex.className = 'o-ex' + (R.done ? ' done' : '') + ((String(rd.ex || '').length + doneLen) > 15 ? ' small' : '');
    el.o_ex.innerHTML = R.done
      ? htmlExpr(rd.ex || '') + '<span class="o-arr">→</span><span class="o-ans">' + htmlExpr(ansLabel(rd)) + '</span>'
      : htmlExpr(rd.ex || '');
    el.o_aim.classList.remove('on');
    el.o_aim.innerHTML = '';
    el.prompt.textContent = setPrompt();
  }
  function promptFor(rd) {
    if (R && R.phase === 'answer' && !R.done) {
      return rd.k === 'lane' ? '줄마다 답을 골라요 (1·2·3 키)' : '답 카드를 골라요 (1·2·3 키)';
    }
    if (rd.k === 'fuse') {
      if (rd.tool === 'mul') return '두 카드를 끌어 겹쳐 합체해요';
      if (rd.tool === 'div') return '나누는 카드를 왼쪽 카드 위로 끌어 놓아요';
      return '카드를 오른쪽 거듭제곱 틀에 넣어요';
    }
    if (rd.k === 'lane') return '카드를 계수 줄·문자 줄로 나눠 넣어요';
    if (rd.k === 'plate') return '같은 항끼리 끌어 겹쳐 한 접시에 담아요';
    return (rd.groups && rd.groups[0] && rd.groups[0].op === 'div')
      ? '나누는 카드를 잡고 괄호 안 모든 항을 지나가요'
      : '계수 카드를 잡고 괄호 안 모든 항을 지나가요';
  }
  /* 하단 안내문 — 조작 단계에 따라 바뀐다 (끌기 → 답 고르기 → 완료) */
  function setPrompt() {
    if (!el.prompt || !R) return '';
    var msg = R.done
      ? (R.timeout ? '시간 초과 — 정답을 확인하고 다음 주문으로' : '조리 완료! 다음 주문으로 넘어가요')
      : promptFor(R.d);
    el.prompt.textContent = msg;
    return msg;
  }

  /* =====================================================================
     입력
     ===================================================================== */
  function canvasPoint(e) {
    var r = el.cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (view.w / r.width), y: (e.clientY - r.top) * (view.h / r.height) };
  }
  function inBox(p, b) { return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h; }

  function hitPiece(px, py) {
    if (!R) return null;
    var list = R.pieces.filter(function (p) { return p.state === 'bench' || p.state === 'seated'; });
    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      if (Math.abs(px - t.x) <= t.w / 2 + 4 && Math.abs(py - t.y) <= t.h / 2 + 4) return t;
    }
    return null;
  }
  function hitAnswer(px, py) {
    if (!R) return null;
    for (var i = 0; i < R.answers.length; i++) {
      var a = R.answers[i];
      if (Math.abs(px - a.x) <= a.w / 2 + 3 && Math.abs(py - a.y) <= a.h / 2 + 3) return a;
    }
    return null;
  }

  function hitLaneTicket(px, py) {
    if (!R || R.d.k !== 'lane' || !R.lanes) return null;
    var keys = ['coef', 'letter'];
    for (var i = 0; i < keys.length; i++) {
      var lane = R.lanes[keys[i]];
      if (!lane.tickets || lane.solved) continue;
      for (var j = 0; j < lane.tickets.length; j++) {
        var tk = lane.tickets[j];
        if (tk._x === undefined) continue;
        if (Math.abs(px - tk._x) <= tk._w / 2 + 3 && Math.abs(py - tk._y) <= tk._h / 2 + 3) return tk;
      }
    }
    return null;
  }

  function onDown(e) {
    if (screen !== 'play' || !R || R.done || paused) return;
    /* 우클릭·가운데 버튼은 조작이 아니다 — 전에는 우클릭 pointerdown이 카드를 잡아
       탭 폴백으로 합체/틀 넣기가 발동했다(실측: 우클릭 → 카드 선택·'한 장 더 탭하면 합체돼요') */
    if (e.button !== undefined && e.button !== 0) return;
    /* 멀티터치 — 한 손가락이 카드를 끌거나 레이저를 쏘는 중에 다른 손가락이 다시 누르면
       종전에는 R.drag를 덮어써 먼저 잡은 카드가 state 'drag'인 채 남아 다시 집을 수 없었다.
       먼저 잡은 포인터의 동작이 끝날 때까지 두 번째 포인터는 받지 않는다. */
    if (R.drag || R.laser) return;
    SFX.unlock();
    /* 포인터가 캔버스 밖으로 나가도 놓기·취소를 받도록 캡처 — pointercancel은 판정 없이 취소만 한다 */
    if (e.pointerId !== undefined) { try { el.cv.setPointerCapture(e.pointerId); } catch (err) {} }
    var p = canvasPoint(e), t;

    /* 답 카드 */
    t = hitAnswer(p.x, p.y);
    if (t && R.phase === 'answer') { actAnswer(t); e.preventDefault(); return; }

    if (R.d.k === 'lane') {
      if (R.phase === 'answer') {
        var hitTk = hitLaneTicket(p.x, p.y);
        if (hitTk) actLaneTicket(hitTk);
        e.preventDefault();
        return;
      }
      if (R.phase !== 'manip') return;
      t = hitPiece(p.x, p.y);
      if (t && !t.locked) { R.drag = { t: t, pid: e.pointerId, x: p.x, y: p.y, moved: 0, ox: t.x, oy: t.y }; R.sel = t; t.state = 'drag'; SFX.play('grab'); }
      e.preventDefault();
      return;
    }

    if (R.d.k === 'laser') {
      if (R.phase !== 'manip') return;
      for (var i = 0; i < R.groups.length; i++) {
        var g = R.groups[i];
        if (g.done) continue;
        if (inBox(p, { x: g.coefBox.x - g.coefBox.w / 2, y: g.y - g.coefBox.h / 2, w: g.coefBox.w, h: g.coefBox.h })) {
          R.laser = { gi: i, pid: e.pointerId, x: p.x, y: p.y, x0: g.coefBox.x, lit: 0 };
          g.terms.forEach(function (t) { t.lit = 0; });
          R.beamA = 1;
          SFX.play('laser');
          e.preventDefault();
          return;
        }
      }
      return;
    }

    if (R.d.k === 'plate') {
      if (R.phase !== 'manip') return;
      /* 괄호 카드 열기 */
      if (R.paren && !R.paren.open) {
        var pb = { x: R.paren.x - R.paren.w / 2, y: R.paren.y - R.paren.h / 2, w: R.paren.w, h: R.paren.h };
        if (inBox(p, pb)) { openParen(); e.preventDefault(); return; }
      }
      t = hitPiece(p.x, p.y);
      /* R10: 탭 폴백에서 먼저 고른 카드(R.sel)를 살리려고 누른 카드로 R.sel을 덮지 않는다 */
      if (t) { R.drag = { t: t, pid: e.pointerId, x: p.x, y: p.y, moved: 0, ox: t.x, oy: t.y }; t.state = 'drag'; SFX.play('grab'); }
      else R.sel = null;
      e.preventDefault();
      return;
    }

    /* fuse */
    if (R.phase !== 'manip' || R.trapHold) return;   /* 틀 함정의 700ms 복구 중에는 집지 않는다 */
    t = hitPiece(p.x, p.y);
    if (!t) { R.sel = null; return; }
    /* 나눗셈 접시에 앉은 카드는 나뉘는 카드 — 끌지 않는다.
       앉은 카드를 두드리면 나누는 카드를 기다리고, 나누는 카드를 먼저 골라 두었으면 바로 나눈다 */
    if (t.state === 'seated') {
      if (R.sel && R.sel !== t && R.sel.state === 'bench' && R.seatIdx >= 0) {
        var pick = R.sel; R.sel = null;
        doDiv(pick, t);
      } else {
        R.sel = t;
        SFX.play('grab');
        toast('접시에 앉은 카드예요 — 나누는 카드를 이 위로 끌어 놓아요');
      }
      e.preventDefault();
      return;
    }
    R.drag = { t: t, pid: e.pointerId, x: p.x, y: p.y, moved: 0, ox: t.x, oy: t.y };
    t.state = 'drag';
    SFX.play('grab');
    e.preventDefault();
  }

  function onMove(e) {
    if (!R) return;
    var p = canvasPoint(e);
    if (R.drag) {
      if (e.pointerId !== undefined && R.drag.pid !== undefined && e.pointerId !== R.drag.pid) return;
      var d = R.drag;
      d.moved = Math.max(d.moved, Math.abs(p.x - d.x) + Math.abs(p.y - d.y));
      d.t.x = p.x; d.t.y = p.y;
      R.hoverLane = null;
      if (R.d.k === 'lane' && R.laneBox) {
        if (inBox(p, R.laneBox.coef)) R.hoverLane = 'coef';
        else if (inBox(p, R.laneBox.letter)) R.hoverLane = 'letter';
      }
      e.preventDefault();
      return;
    }
    if (R.laser) {
      if (e.pointerId !== undefined && R.laser.pid !== undefined && e.pointerId !== R.laser.pid) return;
      R.laser.x = p.x; R.laser.y = p.y;
      var g = R.groups[R.laser.gi];
      /* 나눗셈은 나누는 식이 괄호 오른쪽에 있어서 오른쪽→왼쪽으로 쓸어 당긴다 */
      var divOp = g.op === 'div';
      g.terms.forEach(function (t) {
        if (!t.lit && (divOp ? p.x <= t.x + t.w / 2 : p.x >= t.x - t.w / 2)) {
          t.lit = 1;
          SFX.play('laserHit');
          burst(t.x, g.y, 6, ['#bfe9ff', '#ffffff', '#7ad8ff'], 0.7);
        }
      });
      e.preventDefault();
    }
  }

  function onUp(e) {
    if (!R) return;
    if (e && e.pointerId !== undefined) { try { el.cv.releasePointerCapture(e.pointerId); } catch (err) {} }
    /* 다른 포인터(두 번째 손가락)의 놓기·취소는 지금 잡고 있는 동작을 건드리지 않는다 */
    if (e && e.pointerId !== undefined) {
      if (R.drag && R.drag.pid !== undefined && e.pointerId !== R.drag.pid) return;
      if (R.laser && R.laser.pid !== undefined && e.pointerId !== R.laser.pid) return;
    }
    /* 시간 초과 등으로 라운드가 이미 닫혔으면 놓는 동작을 무시한다 */
    if (R.done) { R.drag = null; R.laser = null; R.beamA = 0; return; }
    var p = canvasPoint(e);

    if (R.laser) {
      var gi = R.laser.gi, g = R.groups[gi];
      R.laser = null; R.beamA = 0;
      var litCount = g.terms.filter(function (t) { return t.lit; }).length;
      if (!litCount) return;
      if (litCount < g.terms.length) {
        /* 통과하지 못한 항이 남았다 — 그게 바로 이 단원의 함정 */
        g.terms.forEach(function (t) { t.lit = 0; });
        S.beamMiss = 1;
        badHit(R.d.code, null, '안쪽 모든 항을 지나가야 해요. 회색으로 남은 항이 있어요.');
        return;
      }
      g.done = true;
      layoutRound();   /* 통과한 괄호는 계수·괄호를 걷어낸 결과 칩으로 다시 배치 */
      SFX.play('laserHit');
      ringFx(g.x, g.y, 8, 60, 'rgba(140,220,255,0.9)');
      burst(g.x, g.y, 10, ['#bfe9ff', '#ffffff'], 0.9);
      checkLaserDone();
      e.preventDefault();
      return;
    }

    if (!R.drag) return;
    var d = R.drag;
    R.drag = null;
    var t = d.t;
    t.state = (R.seatIdx >= 0 && R.pieces[R.seatIdx] === t) ? 'seated' : 'bench';
    t.x = t.hx; t.y = t.hy;

    if (R.d.k === 'fuse') return fuseDrop(t, p, d);
    if (R.d.k === 'lane') return laneDrop(t, p, d);
    if (R.d.k === 'plate') return plateDrop(t, p, d);
  }

  /* pointercancel — 손가락이 끊기거나 창 전환·스크롤로 포인터가 취소되면
     합체·틀·답 판정을 하지 않고 잡고 있던 것만 제자리로 돌린다 */
  function onCancel(e) {
    if (e && e.pointerId !== undefined) { try { el.cv.releasePointerCapture(e.pointerId); } catch (err) {} }
    if (!R) return;
    if (e && e.pointerId !== undefined) {
      if (R.drag && R.drag.pid !== undefined && e.pointerId !== R.drag.pid) return;
      if (R.laser && R.laser.pid !== undefined && e.pointerId !== R.laser.pid) return;
    }
    if (R.drag) {
      var t = R.drag.t;
      R.drag = null;
      if (t) {
        t.state = (R.seatIdx >= 0 && R.pieces[R.seatIdx] === t) ? 'seated' : 'bench';
        t.x = t.hx; t.y = t.hy;
      }
    }
    if (R.laser) {
      var g = R.groups && R.groups[R.laser.gi];
      if (g && !g.done) g.terms.forEach(function (x) { x.lit = 0; });
      R.laser = null; R.beamA = 0;
    }
    R.hoverLane = null;
  }

  /* ------------------------------------------------------------------ fuse 판정 */
  function fuseDrop(t, p, d) {
    var rd = R.d;
    var seated = (R.seatIdx >= 0) ? R.pieces[R.seatIdx] : null;
    /* 틀에 넣기 — 접시에 앉은 카드(R.seatIdx)는 틀에 넣지 않는다 */
    if (R.frameOn && inBox(p, R.frameBox) && R.pieces.indexOf(t) !== R.seatIdx) {
      if (rd.tool === 'pow') return doFrame(t);
      /* 곱셈 문제를 틀에 넣었다 — 지수가 곱해지는 함정 */
      t.state = 'bench';
      frameTrap(t);
      return;
    }
    /* 합체 접시(다른 카드 위) */
    var other = null;
    for (var i = 0; i < R.pieces.length; i++) {
      var o = R.pieces[i];
      if (o === t || o.state === 'gone' || o.state === 'drag') continue;
      if (Math.abs(o.x - p.x) < (o.w + t.w) * 0.42 && Math.abs(o.y - p.y) < (o.h + t.h) * 0.6) { other = o; break; }
    }
    if (other) {
      if (rd.tool === 'div') {
        /* 나뉘는 카드는 접시에 앉은 카드 — 끌고 온 카드를 나누는 카드로 나눠야 한다 */
        if (other === seated) return doDiv(t, other);
        if (t === seated) return doDiv(other, t);
        SFX.play('bounce');
        toast('나뉘는 카드는 접시에 앉아 있어요');
        return;
      }
      if (rd.tool === 'mul') return doMerge(t, other);
      /* 거듭제곱 문제에서 겹치면 아무 일도 아니다 — 틀로 안내 */
      SFX.play('bounce');
      toast('거듭제곱은 오른쪽 틀에 카드를 넣어요');
      return;
    }
    if (d.moved <= 8) {
      /* 탭 폴백 — 두 번 탭으로도 겹치기/나누기가 된다 (터치·키보드) */
      if (rd.tool === 'pow') { doFrame(t); return; }
      if (R.sel && R.sel !== t) {
        var a = R.sel; R.sel = null;
        if (rd.tool === 'mul') { doMerge(a, t); return; }
        if (rd.tool === 'div') {
          if (t === seated) { doDiv(a, t); return; }   /* 앉은 카드를 두드림 → 들고 있던 카드로 나눔 */
          if (a === seated) { doDiv(t, a); return; }
          doDiv(a, t); return;
        }
        return;
      }
      R.sel = t;
      SFX.play('grab');
      toast(rd.tool === 'div' ? '나뉘는 카드는 접시에 있어요 — 나누는 카드를 한 번 더 탭' : '한 장 더 탭하면 합체돼요');
    }
  }


  function doMerge(a, b) {
    var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    a.state = 'gone'; b.state = 'gone';
    a.goneT = 0; b.goneT = 0;
    var base = String(a.label).replace(/[^a-zA-Z]/g, '').charAt(0) || 'a';
    R.fused = { x: mx, y: my, base: base, coef: null, slot: true, alpha: 0, pop: 0 };
    ringFx(mx, my, 8, 54, 'rgba(255,214,120,0.9)');
    burst(mx, my, 14, ['#ffd166', '#ffe9a8', '#8fd8c9'], 1.1);
    SFX.play('fuse');
    addText(mx, my - 26, '합체!', '#c48d00', 16);
    S.shake = Math.max(S.shake, 0.4);
    openAnswer();
  }

  /* 거듭제곱 틀에 실제로 올린 카드의 밑·지수에 틀의 지수(R.frameN)를 곱한 결과 식.
     'a^2'을 ^3 틀에 넣으면 a^6, 'x^4'를 ^1 틀에 넣으면 x^4, 'x'를 ^2 틀에 넣으면 x^2.
     전에는 문항마다 박아 둔 rd.frameRes를 그대로 보여, 다른 카드를 넣으면 틀린 식을 알려 줬다. */
  function frameResult(t) {
    var s = String((t && t.label) || '').replace(/\s+/g, '');
    var n = parseInt(R.frameN, 10);
    if (!isFinite(n) || n < 1) n = 1;
    var m = /^([−-]?[0-9]*)([a-zA-Z])?(?:\^([0-9]+))?$/.exec(s);
    if (!m || !m[2]) return s;
    var coef = m[1] || '', base = m[2], ex = m[3] ? parseInt(m[3], 10) : 1;
    var out = '';
    if (coef && coef !== '1' && /[0-9]/.test(coef)) {
      var cv = parseFloat(coef.replace('−', '-'));
      if (isFinite(cv)) out += String(Math.round(Math.pow(cv, n) * 1e6) / 1e6).replace(/-/g, '−');
    }
    var e2 = ex * n;
    return out + base + (e2 > 1 ? '^' + e2 : '');
  }

  function frameTrap(t) {
    var rd = R.d;
    t.state = 'gone'; t.goneT = 0;
    var base = String(t.label).replace(/[^a-zA-Z]/g, '').charAt(0) || 'a';
    var res = frameResult(t);
    R.fused = { x: R.frameBox.x + R.frameBox.w / 2, y: R.G.benchY, base: base, coef: null, slot: true, alpha: 1, pop: 0, inFrame: true };
    SFX.play('frame');
    fbCard(false, '거듭제곱 틀에 들어갔어요', '계산하면 ' + res + ' — 곱할 때는 접시에서 지수를 더해요.');
    R.mistakes++;
    run.attempts++;
    run.misses[rd.frameCode] = (run.misses[rd.frameCode] || 0) + 1;
    S.combo = 0;
    if (S.fever > 0) { S.fever = 0; document.body.classList.remove('fever'); }
    S.shake = 1;
    /* 결과 식은 틀 아래에 띄운다 — 전에는 틀 위(벤치 높이)에 떠서 '거듭제곱 틀' 이름표 글자를 덮었다 */
    addText(R.frameBox.x + R.frameBox.w / 2, R.frameBox.y + R.frameBox.h + R.G.cardH * 0.5, res, '#a3344a', 20);
    taPenalty();
    /* 700ms 복구 동안에는 다른 카드를 집지 못하게 잠근다. 그 사이 답 단계로 넘어갔으면
       (다른 카드를 합체해 openAnswer) 뒤늦은 복구가 그 화면을 건드리지 않게 phase를 확인한다 */
    R.trapHold = true;
    hurt();
    later(700, function () {
      if (!R) return;
      R.trapHold = false;
      if (R.done || R.phase !== 'manip') return;
      R.fused = null;
      R.pieces.forEach(function (q) { q.state = (R.seatIdx >= 0 && q === R.pieces[R.seatIdx]) ? 'seated' : 'bench'; q.alpha = 1; q.x = q.hx; q.y = q.hy; });
    });
  }

  function doFrame(t) {
    var rd = R.d;
    t.state = 'gone'; t.goneT = 0;
    var base = String(t.label).replace(/[^a-zA-Z]/g, '').charAt(0) || 'a';
    var coefM = /^([0-9]+)?/.exec(String(t.label));
    var coef = coefM && coefM[1] ? coefM[1] : null;
    R.fused = { x: R.frameBox.x + R.frameBox.w / 2, y: R.G.benchY, base: base, coef: coef, slot: true, alpha: 1, pop: 0, inFrame: true };
    SFX.play('frame');
    burst(R.frameBox.x + R.frameBox.w / 2, R.G.benchY, 12, ['#ffd166', '#fff3c4'], 1.0);
    openAnswer();
  }

  function doDiv(a, b) {
    /* a = 끌고 온 카드, b = 접시에 앉아 있던 카드 */
    var mx = b.x, my = b.y;
    a.state = 'gone'; a.goneT = 0; b.state = 'gone'; b.goneT = 0;
    var base = String(b.label).replace(/[^a-zA-Z]/g, '').charAt(0) || 'a';
    R.fused = { x: mx, y: my, base: base, coef: null, slot: true, alpha: 0, pop: 0 };
    ringFx(mx, my, 8, 44, 'rgba(150,220,255,0.9)');
    burst(mx, my, 10, ['#bfe9ff', '#e9f7ff'], 0.9);
    SFX.play('divider');
    addText(mx, my - 26, '나눗셈', '#2f7fa8', 14);
    openAnswer();
  }

  function openAnswer() {
    var rd = R.d;
    R.phase = 'answer';
    var list = rd.cards || rd.tickets || [];
    R.ansKind = rd.cards ? 'card' : 'exp';
    R.answers = shuffle(list).map(function (lab, i) {
      return { id: 'a' + i, label: lab, x: 0, y: 0, w: 80, h: 44, size: 20, cool: 0, bob: Math.random() * 6 };
    });
    layoutAnswers();
    syncSide();
    setPrompt();
  }

  /* ------------------------------------------------------------------ lane 판정 */
  function laneDrop(t, p, d) {
    if (t.state === 'gone') return;
    var box = null, key = null;
    if (inBox(p, R.laneBox.coef)) { box = R.laneBox.coef; key = 'coef'; }
    else if (inBox(p, R.laneBox.letter)) { box = R.laneBox.letter; key = 'letter'; }
    if (!box) {
      if (d.moved <= 8) { /* 탭 폴백: 자기 줄로 보낸다 */ key = isNum(t.label) ? 'coef' : 'letter'; }
      else { t.state = 'bench'; t.x = t.hx; t.y = t.hy; return; }
    }
    var natural = isNum(t.label) ? 'coef' : 'letter';
    if (key !== natural) {
      SFX.play('bounce');
      t.state = 'bench'; t.x = t.hx; t.y = t.hy;
      toast(isNum(t.label) ? '수 카드는 계수 줄(왼쪽)로 가요' : '문자 카드는 문자 줄(오른쪽)으로 가요');
      return;
    }
    /* 줄에 넣기 */
    var lane = R.lanes[key];
    if (lane.items.indexOf(t) >= 0) return;
    lane.items.push(t);
    t.state = 'inlane';
    SFX.play('lane');
    layoutLaneItems(key);
    if (R.lanes.coef.items.length >= R.need.coef && R.lanes.letter.items.length >= R.need.letter) openLaneTickets();
  }

  function layoutLaneItems(key) {
    var box = R.laneBox[key], lane = R.lanes[key];
    var n = lane.items.length;
    if (!n) return;
    var iw = Math.min(box.w * 0.34, R.G.cardH * 1.7);
    /* 두 카드가 겹치지 않고 사이에 × · ÷ 연산 기호가 들어갈 간격 */
    var gap = n > 1 ? Math.min((1 - iw / box.w) / (n - 1), Math.max(0.26, ((iw + 14) / box.w) * 1.15)) : 0;
    var ih = R.G.cardH * 0.68;
    lane.items.forEach(function (it, i) {
      it.w = iw;
      it.h = ih;
      it.size = ih * 0.52;
      it.tx = box.x + box.w * (0.5 + (i - (n - 1) / 2) * gap);
      it.ty = box.y + box.h * 0.56;
      it.state = 'inlane';
    });
  }

  function openLaneTickets() {
    R.phase = 'answer';
    var rd = R.d;
    ['coef', 'letter'].forEach(function (key) {
      var spec = rd[key], lane = R.lanes[key];
      lane.tickets = shuffle(spec.tickets).map(function (tk, i) {
        /* 답 카드는 글자만 쓰거나 {label, code}로 그 오답만의 오개념을 따로 적는다 */
        var lab = (tk && typeof tk === 'object') ? tk.label : tk;
        var code = (tk && typeof tk === 'object' && tk.code) ? tk.code : spec.code;
        return { id: key + i, label: lab, ok: lab === spec.ok, code: code, lane: key, cool: 0 };
      });
    });
    SFX.play('correct');
    toast('두 줄 다 채웠어요 — 줄마다 답을 골라요');
    syncSide();
    setPrompt();
  }

  /* ----------------------------------------------------------------- plate 판정 */
  function openParen() {
    var pa = R.paren;
    pa.open = true;
    SFX.play('stamp');
    burst(pa.x, pa.y, 12, ['#ffd166', '#fff3c4'], 0.8);
    var n = pa.terms.length;
    pa.terms.forEach(function (lab, i) {
      var q = mkPiece('q' + i, lab);
      q.y = pa.y; q.x = pa.x; q.hx = pa.x + (i - (n - 1) / 2) * R.G.cardH * 1.2; q.hy = pa.y;
      q.w = Math.min(R.G.W * 0.3, R.G.cardH * 2.0); q.h = R.G.cardH * 0.9; q.size = R.G.cardH * 0.42;
      q.pop = 0; q.state = 'bench';
      R.pieces.push(q);
    });
    R.paren = null;
    layoutRound();
    toast(pa.sign === '+' ? '괄호 앞이 + — 안쪽 부호는 그대로예요' : '괄호 앞이 − — 안쪽 부호가 모두 바뀌어요');
  }

  function plateDrop(t, p, d) {
    var other = null;
    for (var i = 0; i < R.pieces.length; i++) {
      var o = R.pieces[i];
      if (o === t || o.state !== 'bench') continue;
      if (Math.abs(o.x - p.x) < (o.w + t.w) * 0.46 && Math.abs(o.y - p.y) < (o.h + t.h) * 0.62) { other = o; break; }
    }
    if (other) {
      if (letterOf(t.label) !== letterOf(other.label)) {
        SFX.play('bounce');
        t.shake = 1; other.shake = 1;
        toast('문자 부분이 달라서 한 접시에 담기지 않아요');
        return;
      }
      doPlateGroup(t, other);
      return;
    }
    if (d.moved <= 8) {
      /* R10: ①②와 같은 두 번 탭 폴백 — 같은 문자(동류항) 카드를 골라 둔 채 다른 같은 항을
         탭하면 한 접시에 담긴다(터치·키보드). 전에는 탭으로 R.sel을 쓰지 않아 아무 일도
         일어나지 않았다 */
      if (R.sel && R.sel !== t && R.sel.state === 'bench' && letterOf(R.sel.label) === letterOf(t.label)) {
        var pick = R.sel; R.sel = null;
        doPlateGroup(pick, t);
        return;
      }
      R.sel = t;
      SFX.play('grab');
      toast('같은 항끼리 끌어 겹쳐 보세요');
    }
  }

  function doPlateGroup(a, b) {
    if (R.sel === a || R.sel === b) R.sel = null;
    var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    a.state = 'gone'; b.state = 'gone';
    R.groups.push({ label: joinTerms(a.label, b.label), x: mx, y: my, w: R.G.cardH * 2.2, h: R.G.cardH, pop: 0 });
    ringFx(mx, my, 6, 36, 'rgba(255,214,120,0.85)');
    SFX.play('plate');
    burst(mx, my, 8, ['#ffd166', '#ffe9a8'], 0.8);
    layoutGroups();
    syncSide();   /* 사이드 '합친 항 N묶음' 이 묶은 뒤에도 0묶음으로 남아 있었다 */
    checkPlateDone();
  }

  function checkPlateDone() {
    if (!R || R.done) return;
    var live = R.pieces.filter(function (p) { return p.state === 'bench'; });
    /* 아직 합칠 수 있는 같은 문자 짝이 남아 있으면 기다린다 */
    for (var i = 0; i < live.length; i++) {
      for (var j = i + 1; j < live.length; j++) {
        if (letterOf(live[i].label) === letterOf(live[j].label)) return;
      }
    }
    if (R.groups.length >= 1) {
      var rd = R.d;
      R.phase = 'answer';
      R.answers = shuffle(rd.cards).map(function (lab, i) {
        return { id: 'a' + i, label: lab, x: 0, y: 0, w: 80, h: 44, size: 20, cool: 0, bob: Math.random() * 6 };
      });
      R.ansKind = 'card';
      layoutAnswers();
      SFX.play('correct');
      setPrompt();
    }
  }

  /* ---------------------------------------------------------------- laser */
  /* 괄호 하나를 끝까지 통과시킨다 — onUp 완주와 같은 처리(키보드 폴백·QA 공용) */
  function passLaserGroup(gi) {
    if (!R || R.d.k !== 'laser') return false;
    var g = null;
    if (gi === undefined) {
      for (var i = 0; i < R.groups.length; i++) if (!R.groups[i].done) { g = R.groups[i]; break; }
    } else g = R.groups[gi];
    if (!g || g.done) return false;
    g.terms.forEach(function (t) { t.lit = 1; });
    g.done = true;
    layoutRound();
    SFX.play('laserHit');
    ringFx(g.x, g.y, 8, 60, 'rgba(140,220,255,0.9)');
    burst(g.x, g.y, 10, ['#bfe9ff', '#ffffff'], 0.9);
    checkLaserDone();
    return true;
  }
  function checkLaserDone() {
    /* 통과한 괄호 수를 사이드에 바로 반영 — 전에는 다음 이벤트까지 '0 / 1'로 남았다 */
    syncSide();
    var all = R.groups.every(function (g) { return g.done; });
    if (!all) return;
    var rd = R.d;
    R.phase = 'answer';
    R.answers = shuffle(rd.cards).map(function (lab, i) {
      return { id: 'a' + i, label: lab, x: 0, y: 0, w: 80, h: 44, size: 20, cool: 0, bob: Math.random() * 6 };
    });
    R.ansKind = 'card';
    layoutAnswers();
    SFX.play('correct');
    setPrompt();
  }

  /* =====================================================================
     판정 · 점수
     ===================================================================== */
  function actAnswer(a) {
    if (R.done || a.cool > 0) return;   /* 오답 직후 식는 시간의 연타는 다시 세지 않는다 */
    run.attempts++;
    R.tries++;
    var rd = R.d;
    if (a.label === rd.ok) {
      /* 정답 — 지수 탁자/카드가 완성되어 오븐으로 */
      R.done = true;
      if (R.fused) {
        R.fused.slot = false;
        R.fused.label = ansLabel(rd);
        R.fused.pop = 0;
      }
      a.state = 'fly';
      a.flyT = 0;
      a.sx = a.x; a.sy = a.y;
      SFX.play('ticket');
      serve(rd.k);
      return;
    }
    a.cool = 1.4;
    badHit(rd.code, a.label);
  }

  /* 타임어택 오답 감점 — 한 번에 30점, 점수는 0점 아래로 내려가지 않는다 */
  function taPenalty() {
    if (!S || S.mode !== 'timeattack' || S.score <= 0) return;
    var d = Math.min(30, S.score);
    S.score -= d;
    if (R && R.G) addText(R.G.cx, R.G.benchY - R.G.cardH * 1.9, '−' + d, '#a3344a', 17);
    syncHud();
  }

  function badHit(code, label, customNote) {
    var ci = codeInfo(code);
    if (!run) return;
    S.combo = 0;
    if (S.fever > 0) { S.fever = 0; document.body.classList.remove('fever'); }
    run.misses[code] = (run.misses[code] || 0) + 1;
    R.mistakes++;
    S.shake = 1;
    S.flash = 0.5; S.flashColor = 'rgba(255,120,140,0.20)';
    SFX.play('wrong');
    fbCard(false, ci.label, customNote || ci.note);
    if (label) addText(R.G.cx, R.G.benchY - R.G.cardH * 1.4, String(label), '#a3344a', 18);
    taPenalty();
    hurt();
    syncHud();
  }

  function hurt() {
    if (S.mode === 'timeattack') { syncHud(); SFX.play('hurt'); return; }
    S.hp--;
    /* 보스: 실수 1회당 오븐 한 단이 잠긴다 */
    if (S.boss && !S.boss.dead) {
      var lockMax = S.boss.max || 3;
      S.boss.lock = Math.min(lockMax, S.boss.lock + 1);
      SFX.play('lock');
      if (S.boss.lock >= lockMax) {
        laterSession(420, function () {
          if (!S || !S.boss || S.boss.dead) return;
          S.boss.lock = lockMax - 1;
          SFX.play('relight');
          toast('오븐 재점화 — 아래 한 단을 다시 열었어요');
        });
      }
    }
    syncHud();
    SFX.play('hurt');
    if (S.hp <= 0) {
      if (S.mode === 'campaign' || S.mode === 'challenge') {
        if (S.mode === 'campaign') {
          S.hp = 3; syncHud();
          toast('긴급 수리! 하트를 3개 채웠어요');
        } else {
          endRun();
        }
      } else {
        endRun();
      }
    }
  }

  function goodHit(silent) {
    S.combo++; S.maxCombo = Math.max(S.maxCombo, S.combo);
    if (run) run.maxCombo = Math.max(run.maxCombo || 0, S.combo);
    if (S.combo >= 3 && S.fever <= 0) {
      S.fever = 5.5;
      document.body.classList.add('fever');
      if (el.hud_fever) el.hud_fever.classList.add('on');
      SFX.play('fever');
      comboPop('FEVER ×2', 'fever');
    }
    if (S.combo > 1) comboPop(S.combo + ' 연속!');
    if (!silent) SFX.play('correct');
  }

  function bonus(base) {
    var mult = (1 + Math.min(10, S.combo) * 0.1) * (S.fever > 0 ? 2 : 1) * (S.mult || 1);
    var gain = Math.round(base * mult);
    S.score += gain;
    return gain;
  }

  function serve(kind) {
    if (!R || R.done !== true) return;
    var rd = R.d;
    run.correct++;
    run.total++;
    if (R.mistakes === 0) run.firstTry++;
    var st = stageStat();
    st.total++;
    st.correct++;
    if (R.mistakes === 0) st.firstTry++;
    goodHit(true);

    var G = R.G, target = G.oven;
    S.ovenHot = 1;
    burst(target.x, target.y - G.H * 0.10, 16, ['#ffd166', '#fff3c4', '#8fd8c9', '#ff9f43'], 1.3);
    ringFx(target.x, target.y - G.H * 0.10, 10, 70, 'rgba(255,214,120,0.9)');
    addText(target.x, target.y - G.H * 0.14, '+' + bonus(120), '#c48d00', 22);
    SFX.play('serve');

    if (S.boss && !S.boss.dead) {
      S.boss.hit = 1;
      SFX.play('bossHit');
      var left = S.rounds.length - (S.roundIdx + 1);
      if (left <= 0) {
        S.boss.dead = 1;
        SFX.play('bossDown');
        comboPop('오븐 격파!');
      }
      syncHud();
    }

    syncOrder();
    syncHud();
    fbCard(true, '조리 완료!', ansLabel(rd) + ' — 정답이에요.');
    later(880, function () { nextRound(); });
  }

  function nextRound() {
    if (mode === 'campaign') {
      if (S.roundIdx + 1 >= S.rounds.length) { stageClear(); return; }
      startRound(S.roundIdx + 1);
    } else if (mode === 'challenge') {
      /* 챌린지는 17문항을 한 번만 — 다 풀면 리포트 */
      if (S.roundIdx + 1 >= S.rounds.length) { endRun(); return; }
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
    el.feed.innerHTML = '<b>' + htmlExpr(title) + '</b>' + (note ? '<span>' + htmlExpr(note) + '</span>' : '');
    clearTimeout(fbTimer);
    fbTimer = setTimeout(function () { el.feed.className = 'feed' + (good ? ' good' : ''); }, good ? 1500 : 2800);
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
    S.t = (isFinite(S.t) ? S.t : 0) + (isFinite(dt) ? dt : 0);
    /* 멈춘 시간은 플레이 타임에서 빠진다(update는 일시정지·인트로·클리어 화면에서 돌지 않는다).
       타임어택 시작 유예도 플레이 타임에 넣지 않는다. R9: 6시간 상한 */
    if (run && !(mode === 'timeattack' && S.taGrace > 0)) run.elapsedMs = Math.min(ELAPSED_CAP, run.elapsedMs + dt * 1000);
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
    if (R && R.beamA > 0 && !R.laser) R.beamA = Math.max(0, R.beamA - dt * 4);

    if (mode === 'timeattack') {
      /* 시작 유예가 끝난 뒤부터 60초가 흘러간다(일시정지 중에는 유예도 멈춘다) */
      if (S.taGrace > 0) S.taGrace = Math.max(0, S.taGrace - dt);
      else {
        S.timeLeft -= dt;
        if (S.timeLeft <= 0) { S.timeLeft = 0; endRun(); return; }
      }
    }
    if (mode === 'endless') {
      var sp = 1 + Math.floor(S.t / 30) * 0.16;
      if (S.speed && sp > S.speed + 1e-6) {
        toast('주문이 빨라졌어요! 제한 시간 −' + Math.round((1 - 1 / sp) * 100) + '%');
        comboPop('SPEED UP!');
      }
      S.speed = sp;
    }

    if (!R) return;
    R.t += dt;

    if (S.roundLimit > 0 && !R.done && !QA_FREEZE) {
      if (S.roundLimit - R.t <= 0 && !R.timeout) {
        R.timeout = true;
        timeoutRound();
      }
    }

    /* 카드 애니메이션 */
    R.pieces.forEach(function (t) {
      if (t.shake > 0) t.shake = Math.max(0, t.shake - dt * 3);
      if (t.state === 'bench') {
        t.x += (t.hx - t.x) * Math.min(1, dt * 14);
        t.y += (t.hy - t.y) * Math.min(1, dt * 14);
      }
      if (t.state === 'inlane') {
        t.x += ((t.tx === undefined ? t.x : t.tx) - t.x) * Math.min(1, dt * 14);
        t.y += ((t.ty === undefined ? t.y : t.ty) - t.y) * Math.min(1, dt * 14);
      }
      if (t.state === 'gone') { t.goneT = (t.goneT || 0) + dt; t.alpha = Math.max(0, 1 - t.goneT * 3); }
    });
    if (R.fused) { R.fused.pop += dt * 3.4; R.fused.alpha = Math.min(1, R.fused.alpha + dt * 3); }
    /* 두 줄 모드 답 카드의 '식는 시간' — 답 카드(R.answers)만 줄여서, 줄 탁자의 답 카드는
       한 번 틀리면 cool 1.2가 영영 남아 흐려진 채 다시 눌리지 않고 무한·챌린지에서
       오답을 다시 누를 수 없었다(실측: 줄 주문에서 오답 1회 → 그 카드 영구 비활성) */
    if (R.lanes) {
      ['coef', 'letter'].forEach(function (key) {
        var L = R.lanes[key];
        if (!L || !L.tickets) return;
        L.tickets.forEach(function (tk) { if (tk.cool > 0) tk.cool = Math.max(0, tk.cool - dt); });
      });
    }
    R.answers.forEach(function (a) {
      if (a.cool > 0) a.cool = Math.max(0, a.cool - dt);
      a.bob += dt;
      if (a.state === 'fly') {
        a.flyT = (a.flyT || 0) + dt;
        var k = Math.min(1, a.flyT / 0.42);
        var tg = R.G.oven;
        a.x = a.sx + (tg.x - a.sx) * k;
        a.y = a.sy + (tg.y - R.G.H * 0.10 - a.sy) * k - Math.sin(k * Math.PI) * R.G.H * 0.10;
        a.scale = 1 - k * 0.4;
      }
    });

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
    for (var k2 = S.rings.length - 1; k2 >= 0; k2--) {
      var rg = S.rings[k2];
      rg.life += dt;
      if (rg.life > rg.max) S.rings.splice(k2, 1);
    }
  }

  /* 라운드 넘김 예약 — 멈춘 동안에는 넘기지 않는다 */
  function later(ms, fn) {
    var rid = R;
    function step() {
      if (screen !== 'play' || R !== rid) return;
      if (paused) { setTimeout(step, 120); return; }
      fn();
    }
    return setTimeout(step, ms);
  }
  /* 판 단위 예약 — 같은 판이면 라운드가 넘어가도 취소하지 않는다 (보스 재점화 등) */
  function laterSession(ms, fn) {
    var sess = S;
    function step() {
      if (screen !== 'play' || S !== sess) return;
      if (paused) { setTimeout(step, 120); return; }
      fn();
    }
    return setTimeout(step, ms);
  }

  function timeoutRound() {
    if (!R || R.done) return;
    S.combo = 0;
    if (S.fever > 0) { S.fever = 0; document.body.classList.remove('fever'); }
    run.misses[R.d.code] = (run.misses[R.d.code] || 0) + 1;
    run.total++;
    var st = stageStat();
    st.total++;
    fbCard(false, '시간 초과', '정답은 ' + withCopula(ansLabel(R.d)) + '.');
    R.done = true;   /* 먼저 닫는다 — hurt()가 판을 끝내며 endRun을 부를 때 이 주문을 두 번 세지 않게 */
    hurt();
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

    /* 오븐 — 실패할 때마다 문이 한 단씩 잠긴다 */
    var lock = (S && S.boss) ? S.boss.lock : 0;
    var ovH = clamp(H * (view.tall ? 0.215 : 0.315), 84, 300);
    var ovW = ovH * 0.7045;
    A.oven(ctx, { x: G.oven.x, y: G.oven.y, w: ovW, lock: lock, t: S ? S.t : 0 });
    A.ovenGlow(ctx, G.oven.x, G.oven.y - ovH * 0.55, Math.min(W, H) * (view.tall ? 0.18 : 0.22),
      0.30 + (S ? S.ovenHot : 0) * 0.9, S ? S.t : 0);

    /* 보스 */
    if (S && S.boss && !S.boss.dead) drawBoss(G);
    /* 셰프 */
    drawChef(G);

    if (R) {
      if (R.d.k === 'fuse') drawFuse(G);
      else if (R.d.k === 'lane') drawLane(G);
      else if (R.d.k === 'plate') drawPlate(G);
      else drawLaser(G);
      drawAnswers(G);
    }

    drawFx();
    if (S && S.flash > 0) {
      ctx.fillStyle = S.flashColor || 'rgba(255,255,255,0.2)';
      ctx.fillRect(-20, -20, W + 40, H + 40);
    }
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
    var ch = G.H * (view.tall ? 0.105 : 0.215);
    var cw = ch * A.spr.chef.w / A.spr.chef.h;
    var bob = Math.sin((S ? S.t : 0) * 2.2) * ch * 0.012;
    var px = G.chef.x, py = G.chef.y;
    /* 풀블리드로 캔버스가 넓어지면 오른쪽 끝 셰프가 화면 밖으로 잘린다 — 스프라이트가
       캔버스 안에 들어오도록 살짝 안쪽으로 당긴다 */
    px = Math.min(G.W - cw / 2 - 2, Math.max(cw / 2 + 2, px));
    ctx.save();
    A.softShadow(ctx, px, py, cw * 0.32, ch * 0.05, 0.20);
    ctx.drawImage(A.spr.chef.im, px - cw / 2, py - ch + bob, cw, ch);
    ctx.restore();
  }

  function drawBoss(G) {
    if (!A.spr.boss.ok) return;
    var bh = G.H * (view.tall ? 0.235 : 0.355);
    var bw = bh * A.spr.boss.w / A.spr.boss.h;
    var p = G.boss;
    var hit = S.boss.hit || 0;
    var dx = (Math.random() - 0.5) * hit * 6;
    ctx.save();
    A.softShadow(ctx, p.x, p.y + bh * 0.02, bw * 0.3, bh * 0.04, 0.22);
    ctx.drawImage(A.spr.boss.im, p.x - bw / 2 + dx, p.y - bh, bw, bh);
    /* 보스 표찰 — 캔버스 왼쪽 위에 붙인다 */
    var lampN = S.boss.max || 3;
    var tagTxt = '오븐 ' + lampN + '단 · 남은 주문 ' + Math.max(0, S.rounds.length - S.roundIdx);
    ctx.save();
    ctx.font = A.fontStr(Math.max(10, G.H * 0.021), 900);
    var tw2 = ctx.measureText(tagTxt).width + 26;
    A.roundRect(ctx, 12, 12, tw2, Math.max(22, G.H * 0.045), 12);
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,168,80,0.85)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#a3542a';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(tagTxt, 24, 12 + Math.max(22, G.H * 0.045) / 2);
    /* 잠긴 단 표시 */
    for (var li = 0; li < lampN; li++) {
      var lx = 12 + tw2 + 12 + li * 15;
      ctx.beginPath();
      ctx.arc(lx, 12 + Math.max(22, G.H * 0.045) / 2, 5, 0, Math.PI * 2);
      ctx.fillStyle = (li < (S.boss.lock || 0)) ? '#8d9aa8' : 'rgba(255,197,61,0.95)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  }

  /* ---------------------------------------------------------------- fuse */
  function drawFuse(G) {
    var ch = G.cardH;
    if (R.plateBox) drawBoard(R.plateBox, R.d.tool === 'div' ? '나눗셈 접시' : (R.d.tool === 'pow' ? '재료 접시' : '합체 접시'));
    if (R.frameBox) drawFrameBox(G);

    R.pieces.forEach(function (t) {
      if (t.state === 'gone' && t.alpha <= 0) return;
      var sel = (R.drag && R.drag.t === t) || R.sel === t;
      var shakeX = t.shake > 0 ? Math.sin(t.shake * 40) * 6 * t.shake : 0;
      A.softShadow(ctx, t.x, t.y + t.h * 0.54, t.w * 0.36, t.h * 0.15, 0.2);
      A.chip(ctx, {
        x: t.x + shakeX, y: t.y, w: t.w, h: t.h, label: t.label, size: t.size,
        alpha: t.alpha === undefined ? 1 : t.alpha,
        glow: sel ? 1.5 : 0.55, pressed: !!sel
      });
    });

    /* 합체된 카드 — 지수 자리가 비어 있다 */
    if (R.fused) {
      var f = R.fused;
      var w = ch * 2.0, h = ch * 1.02, fsz = ch * 0.5;
      /* 틀에 넣은 카드 — 세로 폰의 틀 폭(0.24W)은 카드 두 장 폭(2.0×cardH)이 안 된다.
         전에는 합체 카드가 틀을 넘어 지수 배지까지 덮었다 → 틀 안(안쪽 여백 5px)에
         들어가게 비율을 유지하며 줄인다(가로·태블릿은 종전 크기 그대로). */
      if (f.inFrame && R.frameBox) {
        var fitK = Math.min(1, (R.frameBox.w - 10) / w, (R.frameBox.h - 12) / h);
        w *= fitK; h *= fitK; fsz *= fitK;
      }
      A.softShadow(ctx, f.x, f.y + h * 0.55, w * 0.36, h * 0.16, 0.24);
      A.chip(ctx, {
        x: f.x, y: f.y, w: w, h: h,
        label: f.label || ((f.coef ? f.coef : '') + f.base),
        size: fsz, tone: A.TONE.hot, glow: 1.4, alpha: f.alpha
      });
      if (f.slot) {
        var sx = f.x + w * 0.20, sy = f.y - h * 0.24;
        ctx.save();
        var pw = w * 0.20, phh = h * 0.34;
        A.roundRect(ctx, sx - pw / 2, sy - phh / 2, pw, phh, phh * 0.28);
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.fill();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = 'rgba(210,130,0,0.95)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = A.fontStr(phh * 0.72, 900);
        ctx.fillStyle = 'rgba(200,120,0,0.95)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', sx, sy + 1);
        ctx.restore();
      }
    }
  }

  /* 이름표 알약 — 보드·틀 위에 작은 흰 라벨을 띄운다 */
  function labelPill(cx, cy, txt, color, fsz) {
    ctx.save();
    ctx.font = A.fontStr(fsz, 900);
    var tw = ctx.measureText(txt).width + 16;
    var h = fsz * 1.5;
    A.roundRect(ctx, cx - tw / 2, cy - h / 2, tw, h, h / 2);
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(224,163,0,0.5)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, cx, cy + fsz * 0.05);
    ctx.restore();
  }

  /* 나무 조리 보드 — 합체/나눗셈 접시 */
  function drawBoard(b, label) {
    ctx.save();
    A.softShadow(ctx, b.x + b.w / 2, b.y + b.h * 0.94, b.w * 0.46, b.h * 0.18, 0.22);
    A.roundRect(ctx, b.x, b.y, b.w, b.h, b.h * 0.20);
    var pg = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    pg.addColorStop(0, '#f7e3bd');
    pg.addColorStop(0.55, '#eccd97');
    pg.addColorStop(1, '#d8ac6d');
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.lineWidth = Math.max(1.6, b.h * 0.035);
    ctx.strokeStyle = 'rgba(160,116,54,0.55)';
    ctx.stroke();
    /* 나무 결 */
    ctx.save();
    A.roundRect(ctx, b.x + 3, b.y + 3, b.w - 6, b.h - 6, b.h * 0.17);
    ctx.clip();
    ctx.strokeStyle = 'rgba(150,104,44,0.16)';
    ctx.lineWidth = 1.4;
    for (var wl = 1; wl < 4; wl++) {
      var wy = b.y + (b.h * wl) / 4;
      ctx.beginPath();
      ctx.moveTo(b.x, wy);
      ctx.bezierCurveTo(b.x + b.w * 0.3, wy - 3, b.x + b.w * 0.7, wy + 3, b.x + b.w, wy);
      ctx.stroke();
    }
    ctx.restore();
    /* 이름표 */
    var fsz = Math.max(9, b.h * 0.016 * 10);
    ctx.font = A.fontStr(fsz * 0.9, 900);
    var tw = ctx.measureText(label).width + 16;
    A.roundRect(ctx, b.x + b.w / 2 - tw / 2, b.y + b.h - fsz * 0.9, tw, fsz * 1.5, fsz * 0.75);
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(224,163,0,0.5)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#a97500';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, b.x + b.w / 2, b.y + b.h - fsz * 0.9 + fsz * 0.78);
    ctx.restore();
  }

  function drawFrameBox(G) {
    var b = R.frameBox, ch = G.cardH;
    ctx.save();
    /* 이름표 */
    ctx.font = A.fontStr(Math.max(9, ch * 0.2), 900);
    var tlab = '거듭제곱 틀';
    var tw = ctx.measureText(tlab).width + 14;
    A.roundRect(ctx, b.x + b.w / 2 - tw / 2, b.y - ch * 0.52, tw, ch * 0.28, ch * 0.14);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fill();
    ctx.fillStyle = '#6a4fb0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tlab, b.x + b.w / 2, b.y - ch * 0.38);

    A.softShadow(ctx, b.x + b.w / 2, b.y + b.h * 0.55, b.w * 0.4, b.h * 0.12, 0.16);
    A.roundRect(ctx, b.x, b.y, b.w, b.h, b.w * 0.18);
    var g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
    g.addColorStop(0, '#f8f4ff');
    g.addColorStop(1, '#e6dbff');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = Math.max(3, b.w * 0.035);
    ctx.strokeStyle = '#b397f0';
    ctx.stroke();
    /* 안쪽 빈 자리 */
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = 'rgba(150,120,220,0.55)';
    ctx.lineWidth = 2;
    A.roundRect(ctx, b.x + b.w * 0.16, b.y + b.h * 0.16, b.w * 0.68, b.h * 0.68, b.w * 0.10);
    ctx.stroke();
    ctx.restore();
    /* 바깥 지수 배지 */
    if (R.frameN !== undefined && R.frameN !== null) {
      var br = b.w * 0.19;
      ctx.beginPath();
      ctx.arc(b.x + b.w + br * 0.35, b.y + b.h * 0.16, br, 0, Math.PI * 2);
      ctx.fillStyle = '#7a5bd0';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = A.fontStr(br * 1.15, 900);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(R.frameN), b.x + b.w + br * 0.35, b.y + b.h * 0.16 + 1);
    }
    ctx.restore();
  }

  /* ---------------------------------------------------------------- lane */
  function drawLane(G) {
    var ch = G.cardH;
    ['coef', 'letter'].forEach(function (key) {
      var b = R.laneBox[key], lane = R.lanes[key];
      var solved = !!lane.solved;
      var hover = (R.hoverLane === key);
      var accent = key === 'coef' ? '#4bbf8a' : '#58a6e8';
      ctx.save();
      A.softShadow(ctx, b.x + b.w / 2, b.y + b.h * 0.96, b.w * 0.44, b.h * 0.22, 0.16);
      A.roundRect(ctx, b.x, b.y, b.w, b.h, b.h * 0.22);
      var g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
      if (solved) { g.addColorStop(0, '#f4fff9'); g.addColorStop(1, '#d9f6e8'); }
      else if (hover) { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#eaf6ff'); }
      else { g.addColorStop(0, '#fffdf8'); g.addColorStop(1, '#f2f7fc'); }
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = hover ? 3 : 2.2;
      ctx.strokeStyle = solved ? '#7fd3b4' : (hover ? accent : 'rgba(150,175,200,0.6)');
      ctx.stroke();
      /* 안쪽 점선 */
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = 'rgba(150,175,200,0.35)';
      ctx.lineWidth = 1.4;
      A.roundRect(ctx, b.x + b.w * 0.05, b.y + b.h * 0.20, b.w * 0.90, b.h * 0.68, b.h * 0.16);
      ctx.stroke();
      ctx.restore();
      /* 머리표 */
      var lab = key === 'coef' ? '계수 줄' : '문자 줄';
      ctx.font = A.fontStr(Math.max(10, ch * 0.22), 900);
      var tw = ctx.measureText(lab).width + 26;
      A.roundRect(ctx, b.x + b.w * 0.5 - tw / 2, b.y - ch * 0.16, tw, ch * 0.32, ch * 0.16);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lab, b.x + b.w * 0.5, b.y - ch * 0.16 + ch * 0.17);
      ctx.restore();
    });

    /* 줄에 놓인 카드 + 사이 연산 기호 */
    ['coef', 'letter'].forEach(function (key) {
      var b = R.laneBox[key], lane = R.lanes[key];
      if (lane.items.length > 1) {
        ctx.save();
        A.text(ctx, R.d.op === 'div' ? '÷' : '×', b.x + b.w / 2, b.y + b.h * 0.56, ch * 0.40, 'rgba(70,95,130,0.78)', 900);
        ctx.restore();
      }
    });
    R.pieces.forEach(function (t) {
      if (t.state !== 'inlane') return;
      A.softShadow(ctx, t.x, t.y + t.h * 0.5, t.w * 0.34, t.h * 0.14, 0.16);
      A.chip(ctx, { x: t.x, y: t.y, w: t.w, h: t.h, label: t.label, size: t.size, glow: 0.4 });
    });

    /* 줄별 계산식 + 답 탁자 */
    if (R.phase === 'answer') {
      ['coef', 'letter'].forEach(function (key) {
        var b = R.laneBox[key], lane = R.lanes[key];

        var n = lane.tickets.length;
        var tw2 = Math.min(b.w / n - 8, ch * 1.6), th = ch * 0.66;
        lane.tickets.forEach(function (tk, i) {
          if (lane.solved && tk.label !== lane.solved) return;
          var x = lane.solved ? (b.x + b.w * 0.5) : (b.x + b.w * (0.5 + (i - (n - 1) / 2) * (n > 2 ? 0.32 : 0.36)));
          var y = R.ticketY;
          A.chip(ctx, {
            x: x, y: y, w: tw2, h: th, label: tk.label, size: th * 0.52,
            alpha: tk.cool > 0 ? 0.35 : 1, glow: lane.solved ? 1.2 : 0.55,
            tone: lane.solved ? A.TONE.hot : undefined
          });
          tk._x = x; tk._y = y; tk._w = tw2; tk._h = th;
        });
      });
    }

    /* 아래 재료 트레이 (재료를 나누는 동안에만) */
    if (R.phase === 'manip') {
      var tray = { x: G.W * 0.022, y: G.benchY + G.cardH * 0.20, w: G.W * 0.81, h: G.cardH * 1.12 };
      drawBoard(tray, '');
      labelPill(tray.x + tray.w / 2, tray.y - G.cardH * 0.16, '재료 트레이', '#a97500', Math.max(9, G.cardH * 0.20));
    }

    /* 아래 조리대 위 카드 */
    R.pieces.forEach(function (t) {
      if (t.state !== 'bench' && t.state !== 'drag') return;
      var sel = (R.drag && R.drag.t === t) || R.sel === t;
      A.softShadow(ctx, t.x, t.y + t.h * 0.54, t.w * 0.36, t.h * 0.15, 0.18);
      A.chip(ctx, { x: t.x, y: t.y, w: t.w, h: t.h, label: t.label, size: t.size, glow: sel ? 1.5 : 0.5, pressed: !!sel });
    });
  }

  /* ---------------------------------------------------------------- plate */
  function drawPlate(G) {
    var ch = G.cardH, b = R.plateBox;
    var cx = b.x + b.w / 2, cy = b.y + b.h * 0.62, rx = b.w * 0.47, ry = b.h * 0.40;
    ctx.save();
    A.softShadow(ctx, cx, cy + ry * 0.92, rx * 0.9, ry * 0.30, 0.20);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    var pg = ctx.createLinearGradient(0, cy - ry, 0, cy + ry);
    pg.addColorStop(0, '#ffffff');
    pg.addColorStop(0.58, '#fdf8ee');
    pg.addColorStop(1, '#e7d6b6');
    ctx.fillStyle = pg;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(216,163,70,0.65)';
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, cy - ry * 0.04, rx * 0.88, ry * 0.82, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(180,150,90,0.28)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    /* 이름표 */
    var lab = '동류항 접시';
    ctx.font = A.fontStr(Math.max(9, ch * 0.20), 900);
    var tw = ctx.measureText(lab).width + 18;
    A.roundRect(ctx, cx - tw / 2, b.y - ch * 0.34, tw, ch * 0.30, ch * 0.15);
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(224,163,0,0.5)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#a97500';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lab, cx, b.y - ch * 0.34 + ch * 0.16);
    ctx.restore();

    /* 묶인 덩어리 */
    R.groups.forEach(function (g) {
      A.softShadow(ctx, g.x, g.y + g.h * 0.52, g.w * 0.32, g.h * 0.16, 0.2);
      A.chip(ctx, { x: g.x, y: g.y, w: g.w, h: g.h, label: g.label, size: g.h * 0.40, tone: A.TONE.hot, glow: 1.1 });
    });

    /* 괄호 카드 */
    if (R.paren) {
      var pa = R.paren;
      A.softShadow(ctx, pa.x, pa.y + pa.h * 0.52, pa.w * 0.34, pa.h * 0.16, 0.2);
      A.chip(ctx, {
        x: pa.x, y: pa.y, w: pa.w, h: pa.h,
        label: pa.sign + '(' + pa.terms.join(' ') + ')', size: pa.h * 0.36,
        tone: A.TONE.p, glow: 1.1
      });
      ctx.save();
      ctx.font = A.fontStr(Math.max(9, ch * 0.18), 900);
      var tl = '눌러서 부호 스탬프';
      var tw2 = ctx.measureText(tl).width + 14;
      A.roundRect(ctx, pa.x - tw2 / 2, pa.y + pa.h * 0.56, tw2, ch * 0.24, ch * 0.12);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fill();
      ctx.fillStyle = '#6a4fb0';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tl, pa.x, pa.y + pa.h * 0.56 + ch * 0.13);
      ctx.restore();
    }

    /* 남은 카드 */
    R.pieces.forEach(function (t) {
      if (t.state === 'gone' || t.state === 'inlane') return;
      var sel = (R.drag && R.drag.t === t) || R.sel === t;
      var shakeX = t.shake > 0 ? Math.sin(t.shake * 40) * 6 * t.shake : 0;
      A.softShadow(ctx, t.x, t.y + t.h * 0.54, t.w * 0.36, t.h * 0.15, 0.2);
      A.chip(ctx, {
        x: t.x + shakeX, y: t.y, w: t.w, h: t.h, label: t.label, size: t.size,
        alpha: t.alpha === undefined ? 1 : t.alpha, glow: sel ? 1.5 : 0.5, pressed: !!sel
      });
    });
  }

  /* ---------------------------------------------------------------- laser */
  function drawLaser(G) {
    var ch = R.laserCl || G.cardH;
    /* 표현식 아래 받침 매트 — 항이 허공에 뜨지 않게 */
    var x0 = 1e9, x1 = -1e9;
    if (R.headBox) { x0 = Math.min(x0, R.headBox.x - R.headBox.w / 2); x1 = Math.max(x1, R.headBox.x + R.headBox.w / 2); }
    R.groups.forEach(function (g) {
      if (g.coefBox) {
        x0 = Math.min(x0, g.coefBox.x - g.coefBox.w / 2);
        x1 = Math.max(x1, g.coefBox.x + g.coefBox.w / 2);   /* 나눗셈은 나누는 수가 괄호 오른쪽 */
      }
      x1 = Math.max(x1, g.bbox.x + g.bbox.w);
    });
    if (x1 > x0) {
      var pad = ch * 0.55, mh = ch * 1.5;
      ctx.save();
      A.softShadow(ctx, (x0 + x1) / 2, R.laserY + mh * 0.46, (x1 - x0) * 0.52, mh * 0.16, 0.20);
      A.roundRect(ctx, x0 - pad, R.laserY - mh * 0.5, (x1 - x0) + pad * 2, mh, mh * 0.22);
      var mg = ctx.createLinearGradient(0, R.laserY - mh * 0.5, 0, R.laserY + mh * 0.5);
      mg.addColorStop(0, 'rgba(255,253,246,0.95)');
      mg.addColorStop(0.55, 'rgba(252,244,226,0.95)');
      mg.addColorStop(1, 'rgba(238,222,192,0.95)');
      ctx.fillStyle = mg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(190,150,90,0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
    if (R.headBox) {
      A.chip(ctx, {
        x: R.headBox.x, y: R.laserY, w: R.headBox.w, h: R.headBox.h,
        label: R.head, size: R.headBox.size, glow: 0.5
      });
    }
    var DIM = { a: '#ffffff', b: '#eef3f9', line: '#b9c8da', ink: '#5c6b80', glow: '#dbe6f2' };
    R.groups.forEach(function (g) {
      /* 통과한 괄호는 계수 칩·괄호를 걷어내고 결과 항만 보여 준다 —
         '3x − (x − 2)' → '3x  −x  +2' 로 읽혀야 2x + 2 가 나온다.
         통과 전에는 괄호를 그대로 두고 나눗셈은 나누는 식을 괄호 오른쪽에 놓는다. */
      if (!g.done) {
        var cb = g.coefBox;
        A.chip(ctx, {
          x: cb.x, y: R.laserY, w: cb.w, h: cb.h, label: g.coef, size: cb.size,
          tone: A.TONE.p, glow: 1.3
        });
        if (g.op === 'div') A.text(ctx, '÷', g.divX, R.laserY, ch * 0.44, '#6a4fb0', 900);
        /* 괄호 */
        ctx.save();
        var bb = g.bbox, mid = bb.y + bb.h / 2;
        ctx.strokeStyle = 'rgba(96,96,190,0.9)';
        ctx.lineWidth = Math.max(2.4, ch * 0.10);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(bb.x + bb.w * 0.03, bb.y);
        ctx.quadraticCurveTo(bb.x - bb.w * 0.06, mid, bb.x + bb.w * 0.03, bb.y + bb.h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(bb.x + bb.w * 0.97, bb.y);
        ctx.quadraticCurveTo(bb.x + bb.w * 1.06, mid, bb.x + bb.w * 0.97, bb.y + bb.h);
        ctx.stroke();
        ctx.restore();
      }
      /* 항 — 첫 항 뒤의 양수 항에는 '+'를 붙여 'x +3'처럼 읽히게 */
      g.terms.forEach(function (t, ti) {
        var lit = t.lit || g.done;
        var body = g.done ? g.labels[ti] : (t.lit ? resLabel(g.coef, t.label, g.op) : t.label);
        var disp = (ti > 0 && !negOf(body) && !/^[+]/.test(body)) ? '+' + body : body;
        A.chip(ctx, {
          x: t.x, y: R.laserY, w: t.w, h: g.h * 0.84,
          label: disp,
          size: g.h * 0.46, alpha: lit ? 1 : 0.82,
          tone: lit ? A.TONE.hot : DIM, glow: lit ? 1.0 : 0
        });
      });
      if (g.done) {
        /* 통과 표시 — 보스 몸통 위에서도 읽히게 흰 알약 배경 */
        ctx.save();
        var okFs = Math.max(10, ch * 0.26);
        ctx.font = A.fontStr(okFs, 900);
        var okT = '통과 ✓';
        var okW = ctx.measureText(okT).width + 16, okH = okFs * 1.55;
        var okCx = g.x, okCy = g.bbox.y - okH * 0.55;
        A.roundRect(ctx, okCx - okW / 2, okCy - okH / 2, okW, okH, okH / 2);
        ctx.fillStyle = 'rgba(255,255,255,0.94)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(110,190,160,0.9)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#1f8a72';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(okT, okCx, okCy + 1);
        ctx.restore();
      }
    });
    /* 조사 중인 빔 */
    if (R.laser) {
      var g2 = R.groups[R.laser.gi];
      A.beam(ctx, g2.coefBox.x + (g2.op === 'div' ? -1 : 1) * g2.coefBox.w * 0.35, R.laserY, R.laser.x, R.laserY + Math.sin((S.t || 0) * 20) * 2, 1);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      var rg = ctx.createRadialGradient(R.laser.x, R.laserY, 0, R.laser.x, R.laserY, ch * 0.75);
      rg.addColorStop(0, 'rgba(200,240,255,0.9)');
      rg.addColorStop(1, 'rgba(120,200,255,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(R.laser.x, R.laserY, ch * 0.75, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /* --------------------------------------------------------------- 답 카드 */

  function drawAnswers(G) {
    if (!R || R.phase !== 'answer') return;
    if (R.d.k === 'lane') return; /* 두 줄 모드는 줄 밑 탁자에 그린다 */
    var y0 = G.beltY;
    A.belt(ctx, { x0: -G.W * 0.02, x1: G.W * 1.02, y: y0, h: G.answerH * 1.5, t: S ? S.t : 0, speed: 26 });
    R.answers.forEach(function (a) {
      if (a.state === 'fly') {
        A.chip(ctx, {
          x: a.x, y: a.y, w: a.w * (a.scale || 1), h: a.h * (a.scale || 1),
          label: a.label, size: a.size, tone: A.TONE.hot, glow: 1.3
        });
        return;
      }
      var bob = Math.sin(a.bob * 1.6) * 1.6;
      A.softShadow(ctx, a.x, a.y + a.h * 0.62, a.w * 0.36, a.h * 0.14, 0.20);
      A.chip(ctx, {
        x: a.x, y: a.y + bob, w: a.w, h: a.h, label: a.label, size: a.size,
        alpha: a.cool > 0 ? 0.4 : 1, glow: 0.6
      });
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
      A.text(ctx, t.txt, t.x, t.y, t.size * (1 + k * 0.12), t.color, 900);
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
  function modeLabel() {
    return mode === 'timeattack' ? '60초 타임어택'
      : mode === 'endless' ? '무한 모드'
        : mode === 'challenge' ? '챌린지 모드' : '수업 모드';
  }

  function syncHud() {
    if (!S) return;
    var st = stagesNow()[S.stageIdx >= 0 ? S.stageIdx : 0];
    el.hud_badge.textContent = mode === 'campaign' ? (st.badge || '')
      : (mode === 'timeattack' ? '⏱' : (mode === 'endless' ? '∞' : '★'));
    el.hud_name.textContent = mode === 'campaign' ? st.name : modeLabel();
    el.hud_dots.style.display = (mode === 'campaign') ? '' : 'none';
    if (el.hud_lv) {
      el.hud_lv.textContent = levelInfo().name;
      el.hud_lv.title = levelTag() + ' — ' + diffNoteText();
      el.hud_lv.className = 'hud-lv lv' + level;
    }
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
    var hideHearts = mode === 'timeattack';
    if (el.hud_hearts.style.display !== (hideHearts ? 'none' : '')) el.hud_hearts.style.display = hideHearts ? 'none' : '';
    el.hud_score.textContent = S.score;
    el.hud_fever.classList.toggle('on', S.fever > 0);

    if (mode === 'timeattack') {
      el.hud_time.textContent = (S.taGrace > 0) ? '준비' : Math.ceil(S.timeLeft) + '초';
      el.hud_time.classList.add('on');
      el.hud_time.classList.toggle('hot', S.timeLeft <= 10 && !(S.taGrace > 0));
      el.timerbar.classList.add('on');
      el.timerfill.style.width = Math.max(0, (S.timeLeft / 60) * 100) + '%';
    } else if (S.roundLimit > 0 && R && !R.done) {
      var frac = clamp((S.roundLimit - R.t) / S.roundLimit, 0, 1);
      el.timerbar.classList.remove('on');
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
    var st = stagesNow()[S.stageIdx >= 0 ? S.stageIdx : 0];
    if (el.side_guide_stage) {
      el.side_guide_stage.textContent = S.stageIdx >= 0
        ? ((st.badge || '') + ' ' + st.name) : ('전 단원 · ' + modeLabel());
    }
    if (el.side_guide) {
      var rows = '';
      if (R) {
        rows += '<div class="pk-f cur"><b>' + htmlExpr(R.d.ex) + '</b></div>';
        if (R.d.k === 'fuse') rows += '<div class="pk-f"><b>' + (R.phase === 'answer' ? '지수 자리' : '합체 전') + '</b><em>' + (R.d.tool === 'mul' ? '겹치기' : (R.d.tool === 'div' ? '나눗셈' : '틀')) + '</em></div>';
        if (R.d.k === 'lane' && R.phase === 'answer') rows += '<div class="pk-f"><b>계수 ' + htmlExpr(R.lanes.coef.solved || '?') + '</b><b>문자 ' + htmlExpr(R.lanes.letter.solved || '?') + '</b></div>';
        if (R.d.k === 'laser') rows += '<div class="pk-f"><b>' + R.groups.filter(function (g) { return g.done; }).length + ' / ' + R.groups.length + '</b><em>괄호 통과</em></div>';
        if (R.d.k === 'plate') rows += '<div class="pk-f"><b>' + R.groups.length + '묶음</b><em>합친 항</em></div>';
      }
      el.side_guide.innerHTML = rows || '<div class="pk-f">주문을 기다려요</div>';
    }
    if (el.side_progress) {
      var done = S.roundIdx;
      var progBadge = mode === 'campaign' ? (st.badge || '')
        : (mode === 'timeattack' ? '⏱' : (mode === 'endless' ? '∞' : '★'));
      el.side_progress.innerHTML =
        '<div class="pk-prog-top"><b>' + progBadge + '</b><span>' + done + ' / ' + S.rounds.length + ' 주문</span></div>' +
        '<div class="pk-dots">' + S.rounds.map(function (_, i) {
          return '<i class="' + (i < done ? 'done' : (i === done ? 'on' : '')) + '"></i>';
        }).join('') + '</div>' +
        '<div class="pk-stat"><span>점수</span><b>' + S.score + '</b></div>' +
        '<div class="pk-stat"><span>콤보</span><b>' + S.combo + '<small>연속</small></b></div>';
    }
    if (el.side_run) {
      var acc = run && run.total ? Math.round((run.firstTry / run.total) * 100) : 0;
      el.side_run.innerHTML =
        '<div class="pk-stat"><span>조리</span><b>' + (run ? run.correct : 0) + '</b></div>' +
        '<div class="pk-stat"><span>첫 시도 정답</span><b>' + acc + '<small>%</small></b></div>' +
        '<div class="pk-stat"><span>최대 콤보</span><b>' + Math.max((run && run.maxCombo) || 0, S.maxCombo || 0) + '</b></div>';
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
  function openIntro(idx, cont, resume) {
    var st = stagesNow()[idx];
    el.intro_step.textContent = (idx + 1) + ' / ' + stagesNow().length;
    el.intro_dots.innerHTML = stagesNow().map(function (_, i) {
      return '<i class="idot' + (i < idx ? ' done' : (i === idx ? ' on' : '')) + '"></i>';
    }).join('');
    el.intro_badge.textContent = st.badge;
    el.intro_name.textContent = st.name;
    el.intro_concept.innerHTML = st.concept;
    el.intro_text.innerHTML = st.text;
    el.intro_tip.innerHTML = st.tip;
    el.intro_rounds.textContent = levelTag() + ' · 주문 ' + st.rounds.length + '개 · 약 ' + Math.max(2, Math.round(st.rounds.length * 0.9)) + '분';
    el.btn_intro_go.onclick = function () {
      SFX.play('click');
      if (cont && run && run.mode === 'campaign') { show('play'); startStage(idx); }
      else newRun('campaign', idx, (resume && idx > 0) ? savedElapsedFor(level) : 0);
    };
    show('intro');
  }

  function gradeOf(acc, score) {
    if (mode === 'campaign') {
      if (acc >= 0.92) return 'S';
      if (acc >= 0.78) return 'A';
      if (acc >= 0.6) return 'B';
      return 'C';
    }
    /* R10: 비캠페인(타임어택·무한·챌린지)은 안내 문구 '점수 등급'과 다른 단원처럼 점수 기준 —
       전에는 정답률(firstTry/total)로만 매겨 60초 타임어택이 오답 0인데도 S를 받지 못했다 */
    if (score >= 2600) return 'S';
    if (score >= 1700) return 'A';
    if (score >= 900) return 'B';
    return 'C';
  }

  function stageClear() {
    var st = stagesNow()[S.stageIdx];
    var ss = stageStat();
    /* R10: 캠페인에서 이 스테이지에 한 문제도 맞히지 못했으면(무입력 방치 등) 강제 클리어 대신
       이 스테이지를 처음부터 다시 연다 — 전에는 0정답으로도 '스테이지 클리어'·진행도가 저장됐다 */
    if (mode === 'campaign' && !ss.correct) {
      rollbackStageRun();
      SFX.play('wrong');
      toast('한 문제도 맞히지 못했어요 — 이 스테이지를 다시 시작해요');
      startStage(S.stageIdx);
      return;
    }
    run.cleared = S.stageIdx >= stagesNow().length - 1;
    var acc = ss.total ? ss.firstTry / ss.total : 0;
    /* 기록실에 남기는 '수업 모드 최고'는 이 판 전체 기준 — 스테이지 하나의 정답률·등급을
       그대로 쓰면 완주 직후 클리어 화면에서 '아케이드 홈'으로 나간 학생의 기록실이
       리포트(판 전체 등급)와 다른 등급을 보여 준다. */
    var runAcc = (run && run.total) ? run.firstTry / run.total : acc;
    /* R8: 클리어 화면의 '첫 시도 정답'·'최대 콤보'도 판 전체 기준 — 사이드 '이번 판 기록'·
       리포트·인증서와 같은 값이어야 한다. 전에는 이 스테이지 값(S.maxCombo·ss)만 보여,
       ②에서 한 번 틀린 뒤 클리어 화면 67%·2연속 vs 바로 이어지는 리포트 83%·3연속으로
       어긋났다 */
    var runCombo = Math.max((run && run.maxCombo) || 0, S.maxCombo || 0);
    /* 이어하기로 나눠 완주해도 리포트 '걸린 시간'이 이어지게 단계별 누적 ms를 남긴다 */
    save.elapsedLv = cleanElapsed(save.elapsedLv);
    save.elapsedLv[level] = Math.round(Math.min(ELAPSED_CAP, run ? run.elapsedMs : 0));
    S.fever = 0;
    SFX.play('clear');
    writeBest('best', S.score, gradeOf(runAcc, S.score), runAcc);

    el.clear_badge.textContent = st.badge;
    el.clear_title.textContent = (S.stageIdx >= stagesNow().length - 1 ? '모든 주문 완료!' : '스테이지 클리어');
    el.clear_conc.innerHTML = '<b>' + st.concept + '</b><br>' + String(st.tip);
    el.clear_rows.innerHTML =
      '<div><span>난이도</span><b style="font-size:14px">' + esc(levelTag()) + '</b></div>' +
      '<div><span>점수</span><b>' + S.score + '</b></div>' +
      '<div><span>첫 시도 정답</span><b>' + Math.round(runAcc * 100) + '<em>%</em></b></div>' +
      '<div><span>최대 콤보</span><b>' + runCombo + '</b></div>';
    el.btn_clear_next.textContent = S.stageIdx >= stagesNow().length - 1 ? '수업 리포트 보기' : '다음 스테이지 →';
    if (el.btn_clear_report) el.btn_clear_report.style.display = (S.stageIdx >= stagesNow().length - 1) ? 'none' : '';
    show('clear');
  }

  /* 오개념 집계 — 아직 save.misses에 반영하지 않은 몫(run.savedMisses 기준)만 더한다.
     스테이지 클리어·최종 리포트 때만 저장하면, 판 도중 일시정지→나가기나
     타임어택·무한·챌린지의 '이 판 처음부터'로 판을 버릴 때 그때까지 틀린 오개념이
     통째로 사라졌다(일시정지 안내문은 '오개념 기록은 남아요'라고 안내했다).
     나갈 때·다시 시작할 때 불러 주고, 바뀐 것이 있을 때만 저장한다(이중 집계 없음). */
  function flushMisses() {
    if (!run || !run.misses) return false;
    run.savedMisses = run.savedMisses || {};
    save.misses = plainObj(save.misses) || {};
    var changed = false;
    Object.keys(run.misses).forEach(function (c) {
      var v = parseInt(run.misses[c], 10);
      if (!isFinite(v) || v <= 0) return;
      var delta = v - (run.savedMisses[c] || 0);
      if (delta > 0) { save.misses[c] = (save.misses[c] || 0) + delta; changed = true; }
      run.savedMisses[c] = v;
    });
    if (changed) writeSave();
    return changed;
  }

  function writeBest(slot, score, grade, acc, force) {
    var b = plainObj(save[slot]) || {};
    var hasRec = hasOwn(b, 'score');
    /* 신기록 판정 기준 — 이번 판을 시작할 때의 최고 점수(같은 판에서 스테이지마다
       먼저 써 버려도 기준이 올라가지 않게 판마다 한 번만 붙잡는다). 동점은 신기록이 아니다 */
    var prevBest = hasRec ? b.score : 0;
    if (run) {
      run.bestBase = run.bestBase || {};
      if (run.bestBase[slot] === undefined) run.bestBase[slot] = prevBest;
      prevBest = run.bestBase[slot];
    }
    var zeroSlot = (slot === 'timeattack' || slot === 'endless');
    /* R9: 0점으로 끝난 판도 타임어택·무한은 첫 기록으로 남긴다 — 리포트·기록실·타이틀이
       '아직 기록 없음' 대신 0점 기록을 보여 주게(0점에는 등급 없음) */
    if (zeroSlot) {
      if (!hasRec || score > b.score) {
        save[slot] = (score > 0) ? { score: score, grade: grade, accuracy: acc } : { score: 0, accuracy: acc };
        if (run && score > prevBest) { run.newRecord = true; run.recordDelta = score - prevBest; }
      }
    } else if (score > 0 && (!b.score || score > b.score || (force && score >= b.score))) {
      /* force — 판을 마친 순간에는 같은 점수라도 판 전체 정답률·등급으로 덮어쓴다 */
      save[slot] = { score: score, grade: grade, accuracy: acc };
      if (run && score > prevBest) { run.newRecord = true; run.recordDelta = score - prevBest; }
    }
    if (run) run.savedMisses = run.savedMisses || {};
    if (S && S.stageIdx >= 0) {
      save.stageBy = plainObj(save.stageBy) || {}; save.clearedBy = plainObj(save.clearedBy) || {};
      var nextSt = Math.max(savedStageFor(level), Math.min(stagesNow().length, S.stageIdx + 1));
      save.stageBy[level] = Math.min(stagesNow().length, nextSt);
      if (S.stageIdx === stagesNow().length - 1) save.clearedBy[level] = true;
      /* 최상위 stage·cleared 요약값은 writeSave의 syncSummary가 단계별 값의
         최대·OR로 다시 계산한다 — 여기서 현재 단계 값으로 덮어쓰지 않는다 */
    }
    if (run) run.carry = S.score;
    save.misses = plainObj(save.misses) || {};
    if (run) Object.keys(run.misses).forEach(function (c) {
      var delta = run.misses[c] - (run.savedMisses[c] || 0);
      if (delta > 0) save.misses[c] = (save.misses[c] || 0) + delta;
      run.savedMisses[c] = run.misses[c];
    });
    writeSave();
  }

  function endRun() {
    if (!run) return;
    /* 판이 끝난 순간 진행 중이던 주문은 실패로 센다 — 종전에는 마친 주문만 run.total에 들어가,
       무한·챌린지에서 하트를 다 잃고 끝난 판(완료 1, 오답 3)도 '정답률 100% · S'로 나왔다.
       타임어택 시간 초과 때 0/0으로 비던 것도 진행 중 주문을 1개로 세어 0/1이 된다. */
    if (R && !R.done && S && S.roundIdx >= 0) {
      R.done = true;
      /* R10: 60초 타임어택이 시간 만료로 끝날 때 화면에 떠 있던 미완료 주문은, 오답 시도가
         없으면 실패 분모(run.total)에 넣지 않는다 — 전에는 시간이 다 되어 끝난 판에서 남은
         주문 1개를 무조건 실패로 세어, 무실수로 잘 풀다 시간이 끝나도 정답률이 깎이고
         S등급을 받을 수 없었다. 오답을 낸 적 있는 주문은 그대로 실패로 센다 */
      var countPending = !(mode === 'timeattack' && !R.mistakes);
      if (countPending) {
        run.total++;
        var lastSt = stageStat();
        lastSt.total++;
      }
    }
    var denom = run.total || run.attempts || 0;
    var acc = denom ? run.firstTry / denom : 0;
    var grade = gradeOf(acc, S.score);
    if (mode === 'timeattack') writeBest('timeattack', S.score, grade, acc);
    else if (mode === 'endless') writeBest('endless', S.score, grade, acc);
    else if (mode === 'challenge') writeBest('challenge', S.score, grade, acc);
    /* 수업 모드 기록은 판 전체 기준 정답률·등급으로 다시 잡는다 —
       스테이지 클리어 때마다 쓰면 기록실에 마지막 스테이지 등급만 남아
       리포트(94% A)와 기록실(100% S)이 서로 다른 값을 보여 줬다. */
    else writeBest('best', S.score, grade, acc, true);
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
    var top = missArr[0];
    /* 5스테이지 완주 전 클리어 화면의 '수업 리포트'로 연 리포트 — 완주 리포트처럼
       '수업 마무리'라고 적혀 있었다(형제 단원 R5와 같은 기준으로 '수업 중간 리포트') */
    var midReport = (mode === 'campaign' && !(run && run.cleared));
    var teacher;
    if (!run.correct) {
      teacher = '이번 판에는 주문을 마무리하지 못했어요. 카드를 <b>끌어 겹치는 것</b>부터 다시 연습해 보세요.';
    } else if (top) {
      /* 여기는 글자를 미리 esc하지 않는다 — 공용 report.js의 rich()가 본문을 이스케이프한 뒤
         <b>·<em>·<small>만 되살린다. 여기서 esc까지 하면 &amp;·따옴표가 두 번 이스케이프된다.
         라벨 끝의 '…에만'에 '만'을 붙이면 '첫 항에만만'처럼 겹쳐 읽혀 '오개념이 …'로 쓴다. */
      teacher = '오늘은 <b>' + top.label + '</b> 오개념이 가장 많이 나왔어요. ' + top.note;
    } else {
      teacher = midReport
        ? '지금까지 조리가 모두 정확했어요. 다음 스테이지에서도 <b>개념을 확인</b>하며 이어서 조리해 보세요.'
        : '오늘은 조리가 모두 정확했어요. <b>한 단계 위 스테이지</b>로 넘어가면 됩니다.';
    }
    var clearedLabel = mode === 'campaign'
      ? (stagesNow()[S.stageIdx].badge + ' ' + stagesNow()[S.stageIdx].short)
      : modeLabel();
    /* 최대 콤보는 이 판 전체의 기록 — 마지막 스테이지의 S.maxCombo만 보면
       앞 스테이지에서 세운 연속 정답이 리포트에서 더 작게 보인다 */
    var runCombo = Math.max((run && run.maxCombo) || 0, S ? S.maxCombo : 0);

    window.ArcadeReport.mount(el.report_mount, {
      title: mode === 'campaign' ? (midReport ? '수업 중간 리포트' : '수업 마무리 리포트')
        : (mode === 'timeattack' ? '60초 타임어택 리포트' : (mode === 'endless' ? '무한 모드 리포트' : '챌린지 모드 리포트')),
      unitLabel: D.unitLabel,
      modeLabel: levelInfo().name + '(' + levelInfo().tag + ') · ' + modeLabel(),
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
      teacherLine: teacher,
      extra: [
        { label: '최고 콤보', value: runCombo + '연속' },
        { label: '난이도', value: levelTag() }
      ]
    });

    var slot = mode === 'timeattack' ? 'timeattack' : (mode === 'endless' ? 'endless' : (mode === 'challenge' ? 'challenge' : 'best'));
    var best = save[slot] || {};
    el.report_cert.innerHTML =
      '<div class="cert">' +
        '<div class="cert-top"><span>MATH ARCADE · GRADE 2 · UNIT 2</span><span>' + esc('식의 계산 · ' + levelInfo().name) + '</span></div>' +
        '<div class="cert-grade" data-grade="' + esc(grade) + '">' + esc(grade) + '</div>' +
        '<div class="cert-score">' + S.score + '<span>점</span></div>' +
        '<div class="cert-rows">' +
          '<div><span>첫 시도 정답</span><b>' + Math.round(acc * 100) + '%</b></div>' +
          '<div><span>조리</span><b>' + run.correct + '</b></div>' +
          '<div><span>최대 콤보</span><b>' + runCombo + '</b></div>' +
        '</div>' +
        '<div class="cert-foot">지수 합체 · 다항식 레시피 공방</div>' +
        (best && hasOwn(best, 'score') ? '<div class="cert-best">개인 최고 ' + esc(best.score) + '점</div>' : '') +
      '</div>';
    /* 신기록 리본 — 이번 판이 이전 최고를 넘었을 때만 켠다(동점·첫 판 아님) */
    if (el.record_ribbon) {
      el.record_ribbon.classList.toggle('on', !!run.newRecord);
      el.record_ribbon.textContent = (run.newRecord && run.recordDelta > 0)
        ? '★ 신기록! 이전 최고보다 +' + run.recordDelta + '점' : '★ 신기록!';
    }
    el.report_best.textContent = '기록은 이 기기에만 저장돼요. 점수는 나 자신의 최고 기록과만 비교해요.';
  }

  /* --------------------------------------------------------------- 기록실 */
  function openRecords() {
    var rows = [
      { k: 'best', n: '수업 모드' },
      { k: 'timeattack', n: '60초 타임어택' },
      { k: 'endless', n: '무한 모드' },
      { k: 'challenge', n: '챌린지 모드' }
    ];
    var top = Object.keys(save.misses).map(function (c) {
      return { c: c, n: save.misses[c] };
    }).sort(function (a, b) { return b.n - a.n; }).slice(0, 3);
    var html = '<div class="rec-head">모드별 개인 최고</div><div class="rec-grid">';
    rows.forEach(function (r) {
      var b = save[r.k] || {};
      var has = hasOwn(b, 'score');
      var sub = has
        ? (b.grade ? esc(b.grade) + ' · ' + Math.round((b.accuracy || 0) * 100) + '%' : (b.score > 0 ? '등급 정보 없음' : '아직 등급 없음'))
        : '아직 기록 없음';
      html += '<div class="rec-cell"><span>' + esc(r.n) + '</span><b>' + (has ? esc(b.score) + '점' : '—') + '</b><em>' + sub + '</em></div>';
    });
    html += '</div><div class="rec-head">자주 걸린 함정</div>';
    if (top.length) {
      html += '<div class="rec-miss">';
      top.forEach(function (t) {
        var ci = codeInfo(t.c);
        html += '<div><b>' + esc(ci.label) + '</b><em>' + t.n + '회</em><p>' + esc(ci.note) + '</p></div>';
      });
      html += '</div>';
    } else {
      html += '<p class="rec-none">아직 기록이 없어요. 한 판 끝내면 여기에 쌓입니다.</p>';
    }
    html += '<p class="rec-note">기록은 이 기기의 브라우저에만 저장돼요. 이름·학번은 저장하지 않아요.</p>';
    el.records_mount.innerHTML = html;
    show('records');
  }

  /* =====================================================================
     타이틀
     ===================================================================== */
  function paintTitle() {
    if (!tctx || !el.cv_title) return;
    if (!el.cv_title._w || !el.cv_title._h) sizeTitle();
    if (!el.cv_title._w || !el.cv_title._h) return;
    A.drawTitle(tctx, el.cv_title._w, el.cv_title._h, performance.now() / 1000);
  }

  function paintTitleBest() {
    var b = save.best || {};
    var parts = [];
    if (b.score) parts.push('수업 최고 <b>' + esc(b.score) + '점</b>' + (b.grade ? ' · ' + esc(b.grade) : ''));
    /* R9: 0점 완주도 타임어택·무한은 첫 기록으로 남는다(score 키 존재) — 타이틀에 그대로 표시 */
    if (save.timeattack && hasOwn(save.timeattack, 'score')) parts.push('타임어택 <b>' + esc(save.timeattack.score) + '점</b>');
    if (save.endless && hasOwn(save.endless, 'score')) parts.push('무한 <b>' + esc(save.endless.score) + '점</b>');
    if (save.challenge && save.challenge.score) parts.push('챌린지 <b>' + esc(save.challenge.score) + '점</b>');
    el.title_best.innerHTML = parts.length ? parts.join(' · ') : '아직 기록이 없어요';
    /* 이어하기는 '중간까지 깬 진행'이 있을 때만 — 종전에는 기록이 전혀 없는 첫 방문과
       완주 뒤에도 버튼이 떠서, 누르면 1스테이지 인트로가 열렸다(형제 단원 R6과 같은 기준). */
    var cs = savedStageFor(level), cc = savedClearedFor(level);
    var inProgress = cs > 0 && cs < stagesNow().length && !cc;
    el.btn_continue.style.display = inProgress ? '' : 'none';
    el.btn_continue.textContent = inProgress ? (cs + 1) + '스테이지 이어하기' : '이어하기';
  }

  /* =====================================================================
     난이도 칩 — 1단계(쉬운) / 2단계(도전), 잠금 없이 바로 고른다
     ===================================================================== */
  function syncDiffUI() {
    if (el.diff_note) el.diff_note.textContent = diffNoteText();
    if (el.diff_pick) el.diff_pick.setAttribute('data-level', String(level));
    diffBtns.forEach(function (b) {
      var on = +b.getAttribute('data-level') === level;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    if (el.hud_lv) {
      el.hud_lv.textContent = levelInfo().name;
      el.hud_lv.title = levelTag() + ' — ' + diffNoteText();
      el.hud_lv.className = 'hud-lv lv' + level;
    }
    if (el.help_level) el.help_level.textContent = levelTag();
    /* 바로 도전 카드의 챌린지 조건도 단계에 맞춘다 */
    var cm = document.getElementById('challenge-meta');
    if (cm) {
      cm.textContent = (level === 1 ? '하트 2 · 문제당 26초' : '하트 1 · 문제당 20초') + ' · 점수 ×1.5';
      var cb = document.getElementById('btn-challenge');
      if (cb) cb.setAttribute('aria-label', (level === 1 ? '1단계 챌린지 — 하트 2개, 문제당 26초, 17문항을 한 번에. 점수 ×1.5' : '2단계 챌린지 — 하트 1개, 문제당 20초, 17문항을 한 번에. 점수 ×1.5'));
    }
  }
  function setLevel(next, quiet) {
    next = (next === 2) ? 2 : 1;
    if (next === level) { syncDiffUI(); return; }
    level = next;
    save.level = level;
    if (!quiet) { save.levelPicked = true; writeSave(); }
    syncDiffUI();
    paintTitleBest();
    if (!quiet) toast(levelTag() + ' — ' + diffNoteText());
  }

  /* =====================================================================
     부트
     ===================================================================== */
  function bind() {
    el.btn_start.onclick = function () { SFX.play('click'); openIntro(0); };
    el.btn_continue.onclick = function () {
      SFX.play('click');
      var cs = savedStageFor(level);
      openIntro(savedClearedFor(level) ? 0 : Math.min(cs, stagesNow().length - 1), false, true);
    };
    el.btn_timeattack.onclick = function () { SFX.play('click'); newRun('timeattack', 0); };
    el.btn_endless.onclick = function () { SFX.play('click'); newRun('endless', 0); };
    if (el.btn_challenge) el.btn_challenge.onclick = function () { SFX.play('click'); newRun('challenge', 0); };
    if (el.btn_records) el.btn_records.onclick = function () { SFX.play('click'); openRecords(); };
    if (el.btn_records_close) el.btn_records_close.onclick = function () { SFX.play('click'); show('title'); paintTitleBest(); };
    el.btn_reset.onclick = function () {
      if (!window.confirm('이 기기의 기록(최고 점수·오개념)을 지울까요?')) return;
      window.ArcadeSave.reset(KEY);
      save = JSON.parse(JSON.stringify(DEFAULT_SAVE));
      level = 1;
      syncDiffUI();
      paintTitleBest();
      toast('이 기기 기록을 지웠어요');
    };
    el.btn_sound.onclick = function () { toggleSound(); };
    diffBtns.forEach(function (b) {
      b.addEventListener('click', function () { SFX.play('click'); setLevel(+b.getAttribute('data-level')); });
    });
    el.btn_how.onclick = function () { openHelp(); };
    el.btn_help_close.onclick = function () { closeHelp(); };
    el.help.onclick = function (e) { if (e.target === el.help) closeHelp(); };
    el.btn_intro_back.onclick = function () { show('title'); paintTitleBest(); };
    el.btn_home.onclick = function () { setPaused(true); };
    if (el.btn_pause_resume) el.btn_pause_resume.onclick = function () { SFX.play('click'); setPaused(false); };
    if (el.btn_pause_help) el.btn_pause_help.onclick = function () { openHelp(); };
    if (el.btn_pause_restart) el.btn_pause_restart.onclick = function () { restartStage(); };
    if (el.btn_pause_quit) el.btn_pause_quit.onclick = function () {
      SFX.play('click'); flushMisses(); setPaused(false); show('title'); paintTitleBest();
    };
    if (el.btn_pause_sound) el.btn_pause_sound.onclick = function () { toggleSound(); syncPauseSound(); if (SFX.enabled()) SFX.play('click'); };
    if (el.pause) el.pause.onclick = function (e) { if (e.target === el.pause) setPaused(false); };
    document.addEventListener('visibilitychange', function () {
      if (document.hidden && screen === 'play' && S && R && !paused) setPaused(true);
    });
    el.btn_clear_next.onclick = function () {
      var on = document.querySelector('.screen.on');
      if (on && on.dataset.screen !== 'clear') return;
      SFX.play('click');
      if (S.stageIdx >= stagesNow().length - 1) endRun();
      else openIntro(S.stageIdx + 1, true);
    };
    el.btn_clear_report.onclick = function () { endRun(); };
    el.btn_clear_home.onclick = function () { location.href = '../'; };
    el.btn_report_again.onclick = function () { newRun(mode, 0); };
    el.btn_report_stage.onclick = function () { show('title'); paintTitleBest(); };
    el.btn_report_home.onclick = function () { location.href = '../'; };

    el.cv.addEventListener('pointerdown', onDown);
    el.cv.addEventListener('pointermove', onMove);
    el.cv.addEventListener('pointerup', onUp);
    el.cv.addEventListener('pointercancel', onCancel);
    /* 캡처를 지원하지 않는 환경에서도 놓기·취소를 놓치지 않게 창에서 한 번 더 받는다(onUp·onCancel은 여러 번 불려도 안전) */
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    /* 우클릭·모바일 길게 누르기 메뉴가 카드 끌기·레이저를 끊지 않게(형제 단원 R5와 같은 가드) */
    if (el.wrap) el.wrap.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    /* inert 미지원 환경용 가드 — 모달 밖으로 나간 포커스를 모달 안으로 돌려놓는다 */
    document.addEventListener('focusin', function (e) {
      if (!e || !e.target) return;
      var box = topModal();
      if (!box || box.contains(e.target)) return;
      focusInto(box);
    });

    document.addEventListener('keydown', function (e) {
      /* 모달(도움말·일시정지)이 떠 있으면 Tab은 그 창 안에서만 돈다 */
      if (e.key === 'Tab') {
        if (el.help && el.help.classList.contains('on')) { trapTab(el.help, e); return; }
        if (screen === 'play' && paused && el.pause && el.pause.classList.contains('on')) { trapTab(el.pause, e); return; }
      }
      if (screen === 'title' && el.diff_pick && document.activeElement && el.diff_pick.contains(document.activeElement)) {
        var k = e.key;
        if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'ArrowRight' || k === 'ArrowDown' || k === 'Home' || k === 'End') {
          e.preventDefault();
          var ci = diffBtns.indexOf(document.activeElement);
          if (ci < 0) ci = level === 2 ? 1 : 0;
          var ni = (k === 'ArrowLeft' || k === 'ArrowUp') ? (ci + diffBtns.length - 1) % diffBtns.length
            : (k === 'Home' ? 0 : (k === 'End' ? diffBtns.length - 1 : (ci + 1) % diffBtns.length));
          setLevel(+diffBtns[ni].getAttribute('data-level'));
          diffBtns[ni].focus();
          return;
        }
      }
      /* 타이틀 Enter/Space — 버튼·난이도 칩·도움말에 포커스가 있으면 그쪽이 먼저 받는다 */
      if (screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        if (el.help.classList.contains('on')) { e.preventDefault(); closeHelp(); return; }
        if (e.repeat) return;
        var tae = document.activeElement;
        var tCtrl = tae && tae !== document.body && tae.closest && tae.closest('.screen.on') &&
          (tae.tagName === 'BUTTON' || tae.tagName === 'A' || tae.tagName === 'INPUT');
        if (tCtrl) return;
        e.preventDefault(); openIntro(0); return;
      }
      /* 인트로 Enter — 버튼에 포커스가 없을 때 출격과 같은 동작 */
      if (screen === 'intro' && e.key === 'Enter' && !e.repeat) {
        var iae = document.activeElement;
        var iCtrl = iae && iae !== document.body && iae.closest && iae.closest('.screen.on') &&
          (iae.tagName === 'BUTTON' || iae.tagName === 'A');
        if (!iCtrl) { e.preventDefault(); el.btn_intro_go.click(); return; }
      }
      if (e.key === 'Escape') {
        if (el.help.classList.contains('on')) { closeHelp(); return; }
        if (screen === 'play') { if (paused) { SFX.play('click'); setPaused(false); } else setPaused(true); }
        return;
      }
      if (e.key === 'm' || e.key === 'M') { toggleSound(); syncPauseSound(); return; }
      /* 클리어 화면 Enter/Space — 포커스가 버튼에 없으면 다음으로 이어 간다 */
      if (screen === 'clear' && (e.key === 'Enter' || e.key === ' ') && !e.repeat) {
        var cae = document.activeElement;
        var cCtrl = cae && cae !== document.body && cae.closest && cae.closest('.screen.on') &&
          (cae.tagName === 'BUTTON' || cae.tagName === 'A');
        if (!cCtrl) { e.preventDefault(); el.btn_clear_next.click(); return; }
      }
      if (screen !== 'play' || paused || !R || R.done) return;
      if (R.trapHold) return;   /* 틀 함정 700ms 복구 중에는 조작을 받지 않는다 */
      var n = parseInt(e.key, 10);
      if (n >= 1 && n <= 3 && R.phase === 'answer') {
        var idx = n - 1;
        if (R.d.k === 'lane') {
          /* 두 줄 탁자 — 계수 줄부터 차례로: 계수 줄을 풀면 1·2·3 이 문자 줄로 간다 */
          var laneSel = R.lanes.coef.solved ? R.lanes.letter : R.lanes.coef;
          var tk = (laneSel.tickets || [])[idx];
          if (tk) actLaneTicket(tk);
        } else if (R.answers[idx]) actAnswer(R.answers[idx]);
        e.preventDefault();
      }
      if (e.key === 'Enter' && R.phase === 'manip') {
        /* 키 폴백 — Enter 로 지금 할 수 있는 동작 (키보드만으로도 5스테이지 끝까지) */
        if (R.d.k === 'fuse') {
          if (R.d.tool === 'pow') doFrame(R.pieces[0]);
          else if (R.d.tool === 'mul') doMerge(R.pieces[0], R.pieces[1]);
          else if (R.d.tool === 'div') {
            var si = R.seatIdx >= 0 ? R.seatIdx : 0;
            var ai = si === 0 ? 1 : 0;
            doDiv(R.pieces[ai], R.pieces[si]);
          }
        } else if (R.d.k === 'lane') {
          /* 고른 카드(없으면 첫 카드)를 제 줄에 넣는다 — 화살표로 고르고 Enter */
          var lp = (R.sel && (R.sel.state === 'bench' || R.sel.state === 'seated')) ? R.sel
            : R.pieces.filter(function (x) { return x.state === 'bench' || x.state === 'seated'; })[0];
          if (lp) {
            var lk = isNum(lp.label) ? 'coef' : 'letter';
            var lb = R.laneBox[lk];
            laneDrop(lp, { x: lb.x + lb.w / 2, y: lb.y + lb.h / 2 }, { moved: 24 });
          }
        } else if (R.d.k === 'plate') {
          if (R.paren && !R.paren.open) openParen();
          else {
            /* 고른 카드와 같은 문자의 카드를 한 접시로 — 화살표로 고르고 Enter */
            var live = R.pieces.filter(function (x) { return x.state === 'bench'; });
            var sel = (R.sel && R.sel.state === 'bench' && live.indexOf(R.sel) >= 0) ? R.sel : live[0];
            var mate = null;
            if (sel) for (var pi = 0; pi < live.length; pi++) {
              if (live[pi] !== sel && letterOf(live[pi].label) === letterOf(sel.label)) { mate = live[pi]; break; }
            }
            if (sel && mate) plateDrop(sel, { x: mate.x, y: mate.y }, { moved: 30 });
            else if (sel) toast('같은 항끼리 끌어 겹쳐 보세요');
          }
        } else if (R.d.k === 'laser') {
          passLaserGroup();
        }
        e.preventDefault();
      }
      if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && R.phase === 'manip') {
        var list = R.pieces.filter(function (x) { return x.state === 'bench' || x.state === 'seated'; })
          .sort(function (a, b) { return a.x - b.x; });
        if (!list.length) return;
        var cur = list.indexOf(R.sel);
        cur = (e.key === 'ArrowRight') ? Math.min(list.length - 1, cur + 1) : Math.max(0, cur - 1);
        R.sel = list[cur];
        if (R.d.k === 'fuse') SFX.play('grab');
        e.preventDefault();
      }
      if ((e.key === 't' || e.key === 'T') && R.d.k === 'fuse' && R.frameOn && R.phase === 'manip') {
        var pk = (R.sel && R.sel.state === 'bench') ? R.sel : R.pieces.filter(function (x) { return x.state === 'bench'; })[0];
        if (pk) { if (R.d.tool === 'pow') doFrame(pk); else frameTrap(pk); }
        e.preventDefault();
      }
    });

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
    });
    window.addEventListener('orientationchange', function () {
      setTimeout(function () {
        if (screen === 'play') relayoutSoon();
        else if (screen === 'title') sizeTitle();
      }, 160);
    });
  }

  /* merge/div 판정에서 쓰는 보조 — lane 답 탁자 */
  function actLaneTicket(tk) {
    if (!R || R.done || tk.cool > 0) return;
    var lane = R.lanes[tk.lane];
    if (lane.solved) return;
    run.attempts++;
    if (tk.label === R.d[tk.lane].ok) {
      lane.solved = tk.label;
      SFX.play('ticket');
      addText(R.laneBox[tk.lane].x + R.laneBox[tk.lane].w / 2, R.ticketY - 20, tk.label + ' ✓', '#1f8a72', 15);
      syncSide();   /* 사이드 '계수 ?·문자 ?' 이 첫 줄 정답 뒤에도 갱신되지 않았다 */
      if (R.lanes.coef.solved && R.lanes.letter.solved) finishLane();
      return;
    }
    tk.cool = 1.2;
    badHit(tk.code, tk.label);
  }

  function finishLane() {
    R.done = true;
    serve('lane');
  }

  var tickLast = -1;
  function tick() {
    if (!S || !R || !el.hud_time || paused) return;
    if (mode === 'timeattack') {
      el.hud_time.textContent = (S.taGrace > 0) ? '준비' : Math.ceil(S.timeLeft) + '초';
      el.hud_time.classList.toggle('hot', S.timeLeft <= 10 && !(S.taGrace > 0));
      el.timerfill.style.width = Math.max(0, (S.timeLeft / 60) * 100) + '%';
      return;
    }
    if (S.roundLimit > 0 && !R.done) {
      var sec = Math.ceil(S.roundLimit - R.t);
      if (sec !== tickLast) {
        tickLast = sec;
        el.hud_time.textContent = sec + '초';
        el.hud_time.classList.toggle('hot', sec <= 8);
      }
    }
  }

  function loop(ts) {
    /* 한 프레임에서 예외가 나도 루프가 영원히 멈추지 않게 다음 프레임을 먼저 예약한다 */
    requestAnimationFrame(loop);
    try {
      if (!lastTs) lastTs = ts;
      var dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      if (screen === 'play') {
        if (!paused) { update(dt); tick(); }
        render();
      } else if (screen === 'title') {
        paintTitle();
      }
    } catch (err) {
      window.__arcLoopErr = String(err && err.message || err);
    }
  }

  function boot() {
    loadSave();
    level = (save.levelPicked && save.level === 2) ? 2 : 1;
    bind();
    syncDiffUI();
    try { el.btn_sound.textContent = SFX.enabled() ? '🔊' : '🔇'; } catch (e) {}
    paintTitleBest();
    sizeTitle();
    show('title');
    requestAnimationFrame(loop);
  }

  /* ---------------------------------------------------------------- QA 훅
     검수용 — 화면을 읽거나 바깥에서 조작 순서를 흉내 낼 때만 쓴다. */
  window.__arc = function () {
    return { screen: screen, mode: mode, level: level, levelTag: levelTag(), view: view, S: S, R: R, save: save, run: run };
  };
  window.__arcLevel = function (lv) { setLevel(lv === 2 ? 2 : 1, true); return level; };
  window.__arcJump = function (stageIdx) { newRun('campaign', stageIdx || 0); };
  window.__arcRound = function (i) { if (S && S.rounds[i]) { S.roundIdx = i; startRound(i); } };
  window.__arcStep = function () {
    if (!R || R.done) return 'busy';
    var rd = R.d;
    if (R.phase === 'answer') {
      if (rd.k === 'lane') {
        if (!R.lanes.coef.solved) { var c = R.lanes.coef.tickets.filter(function (t) { return t.label === rd.coef.ok; })[0]; actLaneTicket(c); return 'lane-coef'; }
        if (!R.lanes.letter.solved) { var l = R.lanes.letter.tickets.filter(function (t) { return t.label === rd.letter.ok; })[0]; actLaneTicket(l); return 'lane-letter'; }
        return 'lane-wait';
      }
      var a = R.answers.filter(function (x) { return x.label === rd.ok; })[0];
      if (a) { actAnswer(a); return 'answer'; }
      return 'no-answer';
    }
    if (rd.k === 'fuse') {
      if (rd.tool === 'mul') { doMerge(R.pieces[0], R.pieces[1]); return 'merge'; }
      if (rd.tool === 'pow') { doFrame(R.pieces[0]); return 'frame'; }
      doDiv(R.pieces[1], R.pieces[0]); return 'div';
    }
    if (rd.k === 'lane') {
      R.pieces.forEach(function (p) {
        var key = isNum(p.label) ? 'coef' : 'letter';
        if (p.state !== 'inlane') laneDrop(p, { x: R.laneBox[key].x + 10, y: R.laneBox[key].y + 10 }, { moved: 20 });
      });
      return 'lanes';
    }
    if (rd.k === 'plate') {
      if (R.paren && !R.paren.open) { openParen(); return 'paren'; }
      var live = R.pieces.filter(function (p) { return p.state === 'bench'; });
      for (var i = 0; i < live.length; i++) {
        for (var j = i + 1; j < live.length; j++) {
          if (letterOf(live[i].label) === letterOf(live[j].label)) {
            R.drag = null; plateDrop(live[i], { x: live[j].x, y: live[j].y }, { moved: 30 });
            return 'group';
          }
        }
      }
      checkPlateDone();
      return 'plate-wait';
    }
    /* laser */
    R.groups.forEach(function (g) {
      if (g.done) return;
      g.terms.forEach(function (t) { t.lit = 1; });
      var last = g.terms[g.terms.length - 1];
      R.laser = { gi: R.groups.indexOf(g), x: last.x + last.w, y: g.y };
      R.groups[R.groups.indexOf(g)]._qa = 1;
      g.done = true;
      layoutRound();
      checkLaserDone();
    });
    R.laser = null;
    return 'laser';
  };

  function startFromQuery() {
    var q = null;
    try { q = new URLSearchParams(window.location.search); } catch (e) { q = null; }
    if (q) {
      var lv = q.get('level');
      if (lv === '1' || lv === '2') {
        level = +lv; syncDiffUI();
        /* 딥링크로 단계를 바꾸면 타이틀의 이어하기·기록 줄도 그 단계 기준으로 다시 그린다
           (종전에는 1단계 진행이 '2스테이지 이어하기'로 남아 2단계 칩과 어긋났다) */
        paintTitleBest();
      }
    }
    var m = '';
    try { m = (new URLSearchParams(window.location.search).get('mode') || '').toLowerCase(); } catch (e) { m = ''; }
    if (m === 'ta' || m === 'timeattack') newRun('timeattack', 0);
    else if (m === 'endless') newRun('endless', 0);
    else if (m === 'challenge') newRun('challenge', 0);
  }
  function bootAll() {
    boot();
    startFromQuery();
    /* 검수용 — ?qaAuto=1&stage=N 으로 그 스테이지를 바로 연다 */
    if (QA_OK && /[?&]qaAuto=1/.test(location.search)) {
      setTimeout(function () { newRun('campaign', QA_STAGE); }, 60);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAll);
  else bootAll();
})();
