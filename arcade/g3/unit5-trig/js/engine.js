/* ==========================================================================
   arcade/g3/unit5-trig/js/engine.js — 「삼각비 사격 · 측량 드론」 엔진
   중3 수학 Ⅴ단원 · 삼각비
   · 비 레버 + 비 카드 : 직각삼각형의 두 변을 고르고 비를 값으로 쏜다 (①·⑤)
   · 각도 사격         : 각도 눈금(5° 스냅 · 30/45/60 철컥)과 비 레버로 표적을 꿰뚫는다 (②·③)
   · 측량 드론         : 고도 레일(↑↓)과 ×√3 으로 높이를 맞춘다 (④·⑤)
   · 표적 판정         : 식이 적힌 표적을 골라 사격한다 (⑤)
   · 모드: 수업(캠페인 5스테이지 14문항) · 60초 타임어택 · 무한 · 챌린지 · 기록실
   · 난이도: 타이틀에서 1단계(쉬움, 기본) / 2단계(도전, 기존) 잠금 없이 선택(.dp-chip)
   ========================================================================== */
(function () {
  'use strict';

  var D = window.TRIGDATA, A = window.ArtT, SFX = window.SFXT;
  var KEY = 'arcade.g3.5.trig-drone.save';
  var SAVE_VERSION = 2;
  var FN = ['sin', 'cos', 'tan'];
  var navAt = 0;   /* 화면 전환 직후 Enter 연타로 다음 화면까지 건너뛰지 않게 하는 시각 */

  function $(id) { return document.getElementById(id); }
  var el = {};
  ['cv-title', 'btn-start', 'btn-continue', 'btn-timeattack', 'btn-endless', 'btn-challenge', 'btn-records',
    'title-best', 'btn-reset', 'btn-sound', 'btn-how', 'btn-intro-back', 'intro-step', 'intro-dots',
    'intro-badge', 'intro-name', 'intro-concept', 'intro-text', 'intro-tip', 'intro-rounds', 'btn-intro-go',
    'cv', 'wrap', 'cabinet', 'prompt', 'timerfill', 'hud-badge', 'hud-name', 'hud-dots', 'hud-time',
    'res-kills', 'res-combo', 'pill-combo', 'hud-energy', 'hud-score', 'feed', 'boss-tag', 'boss-hp',
    'side-guide-stage', 'side-guide', 'side-progress', 'side-run', 'side-concept', 'side-codes',
    'clear-badge', 'clear-title', 'clear-conc', 'clear-rows', 'btn-clear-next', 'btn-clear-report',
    'btn-clear-home', 'combo-pop', 'toast', 'help', 'btn-help-close', 'btn-home', 'btn-pause',
    'confirm-bar', 'btn-confirm', 'play-head',
    'chips', 'padhint', 'stage-banner', 'pause', 'pause-stage', 'pause-score', 'pause-rows',
    'btn-resume', 'btn-pause-restart', 'btn-pause-sound', 'btn-pause-exit',
    'report-mount', 'report-cert', 'report-best', 'record-ribbon', 'btn-report-again', 'btn-report-stage',
    'btn-report-home', 'records-mount', 'btn-records-back', 'btn-records-campaign', 'btn-records-ta',
    'btn-records-clear', 'diff-pick', 'diff-note', 'hud-lv', 'help-level', 'fact-count', 'fact-time', 'records-sub'].forEach(function (k) { el[k.replace(/-/g, '_')] = $(k); });

  el.app = document.querySelector('.app');              /* 모달(도움말)이 열린 동안 배경을 inert로 잠그는 대상 */
  el.play_shell = document.querySelector('.play-shell');  /* 일시정지 창이 열린 동안 배경을 inert로 잠그는 대상(일시정지 창은 .play-shell 밖) */

  var cv = el.cv;
  var ctx = cv ? cv.getContext('2d') : null;
  var tctx = el.cv_title ? el.cv_title.getContext('2d') : null;

  var screen = 'title';
  var mode = 'campaign';
  var tier = 1;   /* 지금 고른 단계 — 1단계(쉬움, 기본) / 2단계(도전, 기존) */
  var S = null, run = null;
  var view = { w: 360, h: 620, dpr: 1, tall: true };
  var B = { x: 0, y: 0, w: 360, h: 620 };
  var lastTs = 0;
  var drag = null;

  /* ------------------------------------------------------------------ save
     세이브 v2 — 1단계(쉬움)와 2단계(도전)의 진행(stageLv)·완주(clearedLv)·
     최고 점수(bestLv)·스테이지별 최고(stageBestLv)를 단계별로 따로 저장한다.
     v1 평면 세이브(stage·cleared·best·stageBest)는 그 기록이 있던 단계 자리로 옮긴다. */
  function defaultSave() {
    return {
      version: SAVE_VERSION, tier: 1, tierPicked: false, plays: 0,
      stage: 0, cleared: false, best: {},   /* 하위 호환 요약 — 난이도별 값에서 syncSummary()가 다시 계산한다 */
      stageLv: { '1': 0, '2': 0 }, clearedLv: { '1': false, '2': false },
      bestLv: { '1': {}, '2': {} }, stageBestLv: { '1': {}, '2': {} },
      ta: {}, endless: {}, challenge: {}, misses: {},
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

  /* 저장값 방어 — 이 단원은 공용 merge를 쓰지 않고 원본 JSON을 직접 읽는다(기본값 안에 null인
     이어하기 체크포인트가 없어 Phase B(save.js merge) 회귀의 영향을 받지 않는다 — 진행·기록은 그대로 남는다).
     그래도 저장값이 배열·문자열·숫자처럼 모양이 어긋나거나 안쪽 칸이 깨져 있으면(updatedAt이 수,
     bestLv['1']이 문자열, stageBestLv['1']이 빈 문자열, misses가 배열 등) 타이틀·기록실·클리어 저장이
     깨지지 않도록 모양을 다진다. */
  var SCORE_CAP = 9999999, COUNT_CAP = 99999, MISS_CAP = 9999, SOLVED_CAP = 9999, ELAPSED_CAP = 21600000;
  function isPlain(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  function safeKey(k) { return k !== '__proto__' && k !== 'constructor' && k !== 'prototype'; }
  /* 숫자로 읽히는 값(숫자·숫자 문자열)만 남긴다 — true·배열·객체가 숫자로 둔갑하지 않게.
     문자열 '9e99'는 Number로 읽어 상한(max)까지 자른다(parseInt는 9로 읽어 거대 수가 작은 값으로 둔갑).
     max를 주면 거대 수(1e15 등)도 그 위로 넘지 않게 자른다 */
  function toNum(v) {
    if (typeof v === 'number') return isFinite(v) ? v : null;
    if (typeof v === 'string' && v.trim() !== '') { var n = Number(v); return isFinite(n) ? n : null; }
    return null;
  }
  function numOr0(v, max) {
    var n = toNum(v);
    n = (n !== null && n > 0) ? Math.floor(n) : 0;
    if (max !== undefined && n > max) n = max;
    return n;
  }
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
  /* 등급은 실제로 나오는 S/A/B/C만 — 손상 저장값의 HTML·문자가 등급 자리에 찍히지 않게 */
  function cleanGrade(g) { return (g === 'S' || g === 'A' || g === 'B' || g === 'C') ? g : ''; }
  function cleanAcc(v) {
    var n = toNum(v);
    return (n === null) ? null : Math.max(0, Math.min(1, n));
  }
  /* 통계 칸은 아는 열쇠(score·solved·grade·accuracy)만 — 이상한 열쇠·값을 저장값에서 걸러 낸다 */
  function cleanStat(v, solvedCap) {
    if (!isPlain(v)) return {};
    var o = {};
    var scRaw = toNum(own(v, 'score') ? v.score : null);
    var sc = (scRaw !== null && scRaw >= 0) ? Math.min(SCORE_CAP, Math.floor(scRaw)) : 0;
    var so = numOr0(own(v, 'solved') ? v.solved : null, solvedCap || SOLVED_CAP);
    /* [R9] 유효한 0 이상 숫자 score 열쇠가 있으면 0점도 남긴다 — 음수·문자 손상값은 기록으로 치지 않는다 */
    if (scRaw !== null && scRaw >= 0) o.score = sc;
    if (so) o.solved = so;
    /* 점수 없는 등급은 버린다 — 0점인데 등급 배지만 붙어 보이는 손상 저장 방지 */
    var gr = cleanGrade(own(v, 'grade') ? v.grade : null); if (gr && sc) o.grade = gr;
    var ac = cleanAcc(own(v, 'accuracy') ? v.accuracy : null); if (ac !== null) o.accuracy = ac;
    return o;
  }
  function cleanBest(v) {
    if (!isPlain(v)) return {};
    var o = cleanStat(v), n = numOr0(o.score, SCORE_CAP);
    if (!n) return {};
    var out = { score: n };
    if (o.grade) out.grade = o.grade;
    if (o.accuracy !== undefined) out.accuracy = o.accuracy;
    return out;
  }
  function cleanStageBest(v) {
    if (!isPlain(v)) return {};
    var o = {};
    Object.keys(v).forEach(function (k) {
      if (!safeKey(k) || !/^\d+$/.test(k)) return;
      var idx = parseInt(k, 10);
      if (!(idx >= 0 && idx < D.STAGES.length)) return;   /* 스테이지 수 밖의 열쇠('9')는 버린다 */
      var b = cleanBest(v[k]);
      if (b.score) o[String(idx)] = b;
    });
    return o;
  }
  function cleanMisses(v) {
    if (!isPlain(v)) return {};
    var o = {};
    Object.keys(v).forEach(function (k) {
      var n = numOr0(own(v, k) ? v[k] : null, MISS_CAP);
      /* 모르는 코드·상속받은 이름(toString 등)은 기록실에 원시 코드가 새지 않게 버린다 */
      if (safeKey(k) && n > 0 && Object.prototype.hasOwnProperty.call(D.CODES, k)) o[k] = n;
    });
    return o;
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
      save.plays = numOr0(own(raw, 'plays') ? raw.plays : null, COUNT_CAP);
      if (isPlain(raw.stageLv)) {
        ['1', '2'].forEach(function (k) {
          save.stageLv[k] = Math.max(0, Math.min(D.STAGES.length, numOr0(own(raw.stageLv, k) ? raw.stageLv[k] : null)));
          save.clearedLv[k] = !!(isPlain(raw.clearedLv) && own(raw.clearedLv, k) && raw.clearedLv[k] === true);
          save.bestLv[k] = (isPlain(raw.bestLv) && own(raw.bestLv, k)) ? cleanBest(raw.bestLv[k]) : {};
          save.stageBestLv[k] = (isPlain(raw.stageBestLv) && own(raw.stageBestLv, k)) ? cleanStageBest(raw.stageBestLv[k]) : {};
        });
      } else {
        /* v1 → v2: 저장돼 있던 단계 자리로 옮긴다. v1 저장값에 2단계 선택(tier:2)이 남아 있으면
           그 선택을 이어받는다 — 안 그러면 기록이 2단계 칸에 남은 채 타이틀이 1단계로 열린다 */
        if (own(raw, 'tier') && raw.tier === 2 && !own(raw, 'tierPicked')) save.tierPicked = true;
        var k0 = save.tier === 2 ? '2' : '1';
        save.stageLv[k0] = Math.max(0, Math.min(D.STAGES.length, numOr0(own(raw, 'stage') ? raw.stage : null)));
        save.clearedLv[k0] = own(raw, 'cleared') && raw.cleared === true;
        save.bestLv[k0] = cleanBest(own(raw, 'best') ? raw.best : null);
        save.stageBestLv[k0] = cleanStageBest(own(raw, 'stageBest') ? raw.stageBest : null);
      }
      /* 클리어했는데 진행도가 덜 찬 저장은 '진행 2/5 (완주)'처럼 어긋나 보이지 않게 끝까지 맞춘다 */
      ['1', '2'].forEach(function (k) {
        if (save.clearedLv[k] && save.stageLv[k] < D.STAGES.length) save.stageLv[k] = D.STAGES.length;
      });
      var taRaw = own(raw, 'ta') ? raw.ta : (own(raw, 'timeattack') ? raw.timeattack : null);
      save.ta = cleanStat(taRaw);
      save.endless = cleanStat(own(raw, 'endless') ? raw.endless : null);
      save.challenge = cleanStat(own(raw, 'challenge') ? raw.challenge : null, 12);
      save.misses = cleanMisses(own(raw, 'misses') ? raw.misses : null);
      save.elapsedLv = cleanElapsed(own(raw, 'elapsedLv') ? raw.elapsedLv : null);
      /* updatedAt은 기록실에서 날짜·시각을 잘라 쓴다 — ISO 날짜·시각 모양이고 실제로 읽히는 값만 남긴다 */
      var ua = own(raw, 'updatedAt') ? raw.updatedAt : null;
      save.updatedAt = (typeof ua === 'string' && ua.length <= 40 &&
        /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?([+-]\d{2}:\d{2}|Z)?$/.test(ua) &&
        isFinite(Date.parse(ua))) ? ua : '';
    }
    /* 기본은 1단계(쉬움) — 타이틀에서 2단계를 직접 고른 기록(tierPicked)이 있을 때만 2단계로 기억한다. */
    tier = (save.tierPicked && save.tier === 2) ? 2 : 1;
    syncSummary();
    /* [R8] 정제한 결과가 저장된 원문과 다르면(상한 넘은 점수·거대 수·음수·배열/문자열·프로토타입 열쇠)
       곧바로 다시 저장한다 — 화면만 정리되고 저장소에는 손상값이 그대로 남던 것. 정상 저장은
       내용이 같아 재기록하지 않는다(updatedAt 유지). */
    /* [R9] 빈 문자열('') 저장값도 손상값이다 — getItem이 null이 아닌데 내용이 비면 저장이
       있었다고 보고 기본값으로 다시 쓴다(종전에는 rawStr이 ''라 재기록을 빠져나갔다). */
    if (rawHad && (!rawStr || !isPlain(rawOrig) || canon(save) !== canon(rawOrig))) writeSave();
  }
  /* 하위 호환 요약값 — 중3 허브(hub.js)와 옛 기록이 읽는 최상위 stage·cleared·best 를
     난이도별 값(stageLv·clearedLv·bestLv)에서 항상 다시 계산해 채운다. 예전에는 저장값에 이 세 값이 없어
     허브가 이 단원을 '시작 전'으로 봤다. 진행도는 두 단계 중 최대, 클리어는 둘 중 하나라도 true,
     best 는 score 가 더 높은 객체. 1단계로 바꿔도 2단계의 높은 진행·기록이 요약값에서 사라지지 않는다. */
  function syncSummary() {
    if (!save) return;
    var n = D.STAGES.length;
    var s1 = Math.max(0, Math.min(n, parseInt(save.stageLv && save.stageLv['1'], 10) || 0));
    var s2 = Math.max(0, Math.min(n, parseInt(save.stageLv && save.stageLv['2'], 10) || 0));
    save.stage = Math.max(s1, s2);
    save.cleared = !!(save.clearedLv && (save.clearedLv['1'] || save.clearedLv['2']));
    var b1 = isPlain(save.bestLv && save.bestLv['1']) ? save.bestLv['1'] : {};
    var b2 = isPlain(save.bestLv && save.bestLv['2']) ? save.bestLv['2'] : {};
    var n1 = numOr0(b1.score, SCORE_CAP), n2 = numOr0(b2.score, SCORE_CAP);
    var top = n2 > n1 ? b2 : b1;
    save.best = (n1 || n2)
      ? { score: Math.min(SCORE_CAP, Math.max(n1, n2)), grade: cleanGrade(top.grade), accuracy: cleanAcc(top.accuracy) === null ? 0 : cleanAcc(top.accuracy) }
      : {};
  }
  function writeSave() {
    save.version = SAVE_VERSION;
    save.tier = tier;
    syncSummary();                       /* 최상위 stage·cleared·best는 항상 두 단계 통합 요약값으로 */
    save.updatedAt = window.ArcadeSave.nowIso();
    window.ArcadeSave.write(KEY, save);
  }

  /* --------------------------------------------------- 난이도 1단계 / 2단계
     1단계(쉬움)는 data.js의 사본(STAGES_EASY, 13문항)과 개념 확인 생성 풀을 쓰고,
     제한 시간 1.5배, 에너지 한 칸 더(5/4), 실수 3번까지, 보스 2문항(HP 2)이다.
     2단계(도전)는 원본 STAGES(14문항)·생성 풀·제한 시간·보스 3문항 그대로(기존 난이도). */
  function tierInfo() { return D.tierInfo(tier); }
  function stageList() { return D.stagesFor ? D.stagesFor(tier) : D.STAGES; }
  function tierTotal() {
    var list = stageList(), n = 0;
    for (var i = 0; i < list.length; i++) n += list[i].rounds.length;
    return n;
  }
  function maxWrongs() { return tier === 1 ? 3 : 2; }   /* 이만큼 틀리면 정답을 공개하고 넘어간다 */

  /* ------------------------------------------------------------------ util */
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function stripTags(s) { return String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); }
  /* 피드백 문구용 — 전부 글자로 이스케이프하고 강조 <b></b>만 되살린다 */
  function escKeepB(s) { return esc(s).replace(/&lt;b&gt;/g, '<b>').replace(/&lt;\/b&gt;/g, '</b>'); }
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
  /* [R8] 정답률·최고 콤보는 판(run) 전체 기준 — 클리어 화면·사이드 패널·일시정지가 이번
     스테이지 한 판만의 값을 보여, ①을 만점으로 깨고 ②에서 한 번 틀리면 클리어 '75%' vs
     바로 이어지는 리포트 '86%', ②에서 틀린 직후 사이드 '—' vs '75%'·'86%'로 어긋났다.
     지금 걸린 오답(S.sub.wrongs)까지 넣어 라운드가 닫히는 순간의 리포트 값과 같아지게 한다. */
  function runAttemptsLive() {
    var a = (run && run.attempts) || 0;
    if (S && S.sub && !S.sub.closed && S.sub.phase === 'run' && S.sub.wrongs > 0) a += S.sub.wrongs;
    return a;
  }
  function runAcc() {
    var a = runAttemptsLive();
    return a ? (((run && run.correct) || 0) / a) : 1;
  }
  function shuffle(a) {
    var b = a.slice();
    for (var i = b.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = b[i]; b[i] = b[j]; b[j] = t;
    }
    return b;
  }
  function trigVal(angle, lever) {
    var T = D.TRIG[angle];
    if (!T) return null;
    var v = T[lever];
    return v ? v : null;
  }
  function sidesFor(angle) {
    if (angle === 30) return { hyp: '2', h: '1', b: '√3' };
    if (angle === 45) return { hyp: '2', h: '√2', b: '√2' };
    if (angle === 60) return { hyp: '2', h: '√3', b: '1' };
    if (angle === 90) return { hyp: '2', h: '2', b: '0' };
    return null;
  }
  function heightLabel(n, sq) { return String(n) + (sq ? '√3' : '') + ' m'; }

  /* --------------------------------------------------------------- 화면 전환 */
  function show(name) {
    screen = name;
    var list = document.querySelectorAll('.screen');
    for (var i = 0; i < list.length; i++) {
      list[i].classList.toggle('on', list[i].getAttribute('data-screen') === name);
    }
    document.body.classList.toggle('playing', name === 'play');
    if (name === 'play') { layout(); if (SFX.startBgm) SFX.startBgm(); }
    else {
      if (SFX.stopBgm) SFX.stopBgm();
      document.body.classList.remove('fever');
      if (el.toast) el.toast.classList.remove('show');
    }
    /* 타이틀 미리보기 캔버스는 화면이 보일 때만 상자를 잴 수 있다 — 플레이·기록실·인트로에서
       창을 회전·확대한 뒤 타이틀로 돌아오면 숨은 상태에서 잡힌 기본 크기로 남아 그림이 찌그러졌다.
       타이틀을 보여 준 직후 실제 상자 크기로 다시 맞춘다. */
    if (name === 'title') { sizeTitle(); requestAnimationFrame(sizeTitle); }
    syncModalInert();
    window.scrollTo(0, 0);
  }
  /* 화면을 막 넘긴 직후 Enter 연타로 다음 화면까지 건너뛰지 않게 잠깐 막는다 */
  function guardNav(ms) {
    var t = now();
    if (t - navAt < (ms || 320)) return false;
    navAt = t;
    return true;
  }
  function toast(msg) {
    if (!el.toast) return;
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.toast.classList.remove('show'); }, 2200);
  }
  function comboPop(txt) {
    if (!el.combo_pop) return;
    el.combo_pop.textContent = txt;
    el.combo_pop.classList.remove('show');
    void el.combo_pop.offsetWidth;
    el.combo_pop.classList.add('show');
  }

  /* ---------------------------------------------------------------- 레이아웃 */
  function sizeTitle() {
    if (!el.cv_title) return;
    var box = el.cv_title.parentNode.getBoundingClientRect();
    /* 숨은 화면에서는 상자가 0×0이다 — 320×320 기본값으로 굳지 않고 그대로 둔다 */
    var w = Math.round(box.width), h = Math.round(box.height);
    if (!w || !h) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    el.cv_title.width = Math.round(w * dpr);
    el.cv_title.height = Math.round(h * dpr);
    tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    el.cv_title._w = w; el.cv_title._h = h;
  }

  function boardRect(w, h) {
    if (w / h > 1.12) return { x: w * 0.045, y: h * 0.04, w: w * 0.91, h: h * 0.92 };
    return { x: w * 0.030, y: h * 0.014, w: w * 0.94, h: h * 0.972 };
  }

  function layout() {
    if (!cv) return;
    var shell = document.querySelector('.play-shell');
    var hudEl = document.querySelector('.hud');
    var headEl = document.querySelector('.play-head');
    var ctlEl = document.querySelector('.controls');
    var cw = Math.max(220, el.cabinet.clientWidth || 360);
    var shellH = shell ? shell.clientHeight : 0;
    if (shellH < 200) shellH = window.innerHeight - 20;
    var used = (hudEl ? hudEl.offsetHeight : 44) + (headEl ? headEl.offsetHeight : 46) +
      (ctlEl ? ctlEl.offsetHeight : 18) + 26;
    /* 실제 캔버스 높이 상한은 가용 높이 availH — 종전 ch 밑값 220·캔버스 하한 300이 겹쳐,
       가로로 짧은 화면(740×420 등)에서 캔버스가 cabinet 밖으로 넘쳐 조작 안내·버튼을 가렸다 */
    var vw = window.innerWidth, vh = window.innerHeight;
    /* 가로로 눕힌 작은 화면(740×420·844×390·667×375·915×412·568×320)은 0.575 세로 틀과 300px 하한
       때문에 캔버스가 86×150 기둥으로 줄었다 — 가로 비율을 화면에 맞추고 하한은 들어갈 수 있는
       높이(ch) 안에서만 지킨다. 넓은 가로 틀 기준을 vw>=480까지 낮춰 568×320도 포함한다. */
    var land = vw > vh && vh <= 520;
    var wideLand = vw >= 480 && vw > vh * 1.3;
    var availH = Math.max(land ? 100 : 140, shellH - used);
    var ch = Math.max(land ? 110 : 150, availH);
    /* 모바일 풀블리드: 600px 이하 세로 화면에서는 캔버스가 좌우 여백·흰 액자 없이
       화면 폭을 그대로 꽉 채우고, 높이는 cabinet의 남은 세로 공간을 모두 쓴다.
       종전 0.575 고정 비율은 360×640에서 폭 283px(78.6%), 390×844에서 좌우 4px+
       흰 테두리가 남았다. park.css 풀블리드 규칙과 같은 기준. 768 태블릿·PC
       와이드(1280×720·1920×945)와 가로로 눕힌 휴대폰 레이아웃은 기존 그대로 둔다. */
    var fullBleed = vw <= 600 && vh >= vw;
    var asp, w, h;
    if (fullBleed) {
      /* CSS(@media ≤600px 세로)에서 screen 좌우 패딩·cabinet 패딩이 0이고
         cabinet이 flex:1 1 0이므로, cabinet의 client 크기가 곧 화면에 꽉 찬
         캔버스 크기다 */
      w = Math.floor(el.cabinet.clientWidth || vw);
      h = Math.floor(el.cabinet.clientHeight || 400);
      asp = w / Math.max(1, h);
    } else {
      /* 가로로 눕힌 작은 화면(740×420·844×390 등)은 0.575 세로 틀에 가두지 않고 캔버스를 넓게 쓴다 */
      if (vw >= 1024) asp = clamp(cw / ch, 1.26, 1.72);
      else if (wideLand) asp = clamp(cw / ch, 1.26, 1.90);
      else if (land) asp = clamp(cw / ch, 1.10, 1.80);
      else if (vw >= 768) asp = (cw / ch > 1.15) ? 1.40 : 0.82;
      else asp = 0.575;
      w = Math.min(cw, vw - 8), h = w / asp;
      if (h > ch) { h = ch; w = h * asp; }
      if (land) {
        w = Math.max(Math.min(160, cw), Math.round(w));
        h = Math.max(Math.min(110, ch), Math.round(h));
        if (h > availH) h = Math.max(100, Math.floor(availH));
        if (w > cw) w = Math.floor(cw);
        if (w > vw - 8) w = vw - 8;
      } else {
        /* 최소 크기는 가용 공간을 넘지 않게 — 짧은 화면에서 300px 하한이 캔버스를 화면 밖으로 밀었다 */
        w = Math.max(Math.min(240, cw, vw - 8), Math.round(w));
        h = Math.max(Math.min(300, ch), Math.round(h));
        if (h > ch) h = Math.floor(ch);
        if (w > Math.round(h * asp)) w = Math.round(h * asp);
        if (w > vw - 8) w = vw - 8;
      }
    }
    el.wrap.style.width = w + 'px';
    el.wrap.style.height = h + 'px';
    el.wrap.style.maxWidth = '100%';

    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    view.w = w; view.h = h; view.dpr = dpr; view.tall = h > w * 1.08;
    view.full = fullBleed;
    B = boardRect(w, h);
    if (tctx) sizeTitle();
    if (S) refreshRects();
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

  function curLayout() {
    var bb = B;
    if (S && S.boss) {
      var sh = clamp(B.h * 0.085, 28, 44);
      bb = { x: B.x, y: B.y + sh + 5, w: B.w, h: B.h - sh - 5 };
    }
    var st = S && S.step ? S.step : null;
    var kind = st ? st.type : 'ratio';
    var def = { h: 3, b: 4, hyp: 5, hide: '', maxN: 10, angle: 30, dist: 20, ansN: 5, ansSqrt: false, lock: false };
    var use = st || def;
    var L = A.layout(bb, view.tall, kind, use);
    L.board = bb;
    return L;
  }

  function refreshRects() {
    var L = curLayout();
    S.L = L;
    if (S.step && S.step.type === 'ratio' && S.cards && S.cards.length) {
      var rects = A.cardRects(L.cards, S.cards.length);
      S.cards.forEach(function (c, i) { c.rect = rects[i] || { x: 0, y: 0, w: 1, h: 1 }; });
    }
  }

  /* ------------------------------------------------------------------ 시작 */
  function newRun(m, stageIdx) {
    mode = m;
    /* [R8] 이어하기(진행 중인 다음 스테이지부터)는 앞서 깬 스테이지들의 누적 시간을 물려받는다.
       1스테이지부터 새로 시작하는 판('출발'·다시 플레이·다른 모드)은 0에서 새로 센다. */
    var prior = 0, si = stageIdx || 0;
    if (mode === 'campaign') {
      save.elapsedLv = cleanElapsed(save.elapsedLv);
      if (si > 0) prior = savedElapsed();
      else save.elapsedLv[lvKey()] = 0;
    }
    run = {
      mode: m, startAt: now(), pauseMs: 0, pauseStart: 0, priorMs: prior, clearedAtMs: null, stages: [], misses: {}, missMark: {},
      attempts: 0, correct: 0, firstTry: 0, total: 0, cleared: false, carry: 0, elapsedMs: 0,
      maxCombo: 0   /* 판 전체 최고 콤보 — 캠페인은 스테이지마다 S.maxCombo가 0으로 시작해 리포트에 마지막 스테이지 값만 남던 것 */
    };
    save.plays = Math.min(COUNT_CAP, (save.plays || 0) + 1);
    writeSave();
    startStage(si);
  }

  function startStage(idx) {
    var list = stageList();
    var st = list[clamp(idx, 0, list.length - 1)];
    var energy = tier === 1 ? 5 : 4;
    if (mode === 'endless') energy = 3;
    else if (mode === 'challenge') energy = 1;
    else if (mode === 'timeattack') energy = 0;
    /* 새 스테이지·재시작은 피버 0에서 출발한다 — 직전 판의 피버 테두리(body.fever)가 남지 않게 */
    document.body.classList.remove('fever');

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
      /* 이 스테이지에 들어올 때의 판 전체 최고 콤보 — '이 스테이지 다시'로 버린 시도의
         콤보가 판 최고 콤보(run.maxCombo)로 남지 않게 되돌릴 기준값 */
      runMaxBase: (mode === 'campaign' && run) ? (run.maxCombo || 0) : 0,
      solved: 0, totalRounds: mode === 'campaign' ? st.rounds.length : 0,
      shake: 0, flash: 0, flashColor: '#ffd166',
      sub: { phase: 'run', wrongs: 0, doneT: 0, closed: false, ok: false },
      stageStats: { attempts: 0, correct: 0, firstTry: 0, total: 0, misses: {} },
      timeLeft: 0, clock: 0, limitT: 0, readyT: 0, bannerT: 1.9, pendingAdvance: 0, revealT: 0, endT: 0,
      hit: [], texts: [], sparks: [],
      boss: mode === 'campaign' && st.boss ? { hp: st.rounds.length, max: st.rounds.length, hit: 0, name: '측량 보스' } : null,
      targetHit: 0, targetShake: 0, fireAnim: null,
      lever: 0, leverShown: 0, cards: [], selectedCard: -1,
      angle: 45, angleShown: 45, recoil: 0,
      dn: 3, dsqrt: false, droneWobble: 0, droneLocked: false, droneFlash: 0,
      plates: [], plateShake: [0, 0, 0], pickTarget: -1, pickAim: 40, pickAimAngle: 40, revealed: false,
      L: null
    };
    syncHud(); syncSide(); syncConfirm();
    layout();
    show('play');
    if (mode === 'campaign') startRound(0);
    else nextGenerated();
    showBanner();
    SFX.play(S.boss ? 'bossSpawn' : 'start');
  }

  function curStage() { var list = stageList(); return list[S ? S.stageIdx : 0] || list[0]; }
  function stageName() {
    if (mode === 'campaign') return curStage().name;
    if (mode === 'timeattack') return '60초 타임어택';
    if (mode === 'endless') return '무한 사격';
    return '챌린지 사격';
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
    if (S) S.bannerT = 1.9;   /* 배너가 안내 문장 자리를 막는 동안에는 제한 시간·60초 시계를 흘리지 않는다 */
    if (el.play_head) el.play_head.classList.add('banner-on');
    clearTimeout(showBanner._t);
    showBanner._t = setTimeout(function () {
      if (el.stage_banner) el.stage_banner.classList.remove('on');
      if (el.play_head) el.play_head.classList.remove('banner-on');
    }, 1900);
  }

  /* -------------------------------------------------------------- 라운드/스텝 */
  function setPrompt(html) { if (el.prompt) el.prompt.innerHTML = html || ''; }

  function startRound(i) {
    S.roundIdx = i;
    S.round = S.rounds[i];
    if (!S.round) return;
    S.stepIdx = 0;
    S.sub = { phase: 'run', wrongs: 0, doneT: 0, closed: false, ok: false };
    S.texts = []; S.sparks = [];
    if (el.toast) el.toast.classList.remove('show');
    beginStep();
  }

  function clockFor(step) {
    var t = step.type, v;
    if (mode === 'timeattack') v = t === 'drone' ? 11.5 : (t === 'pick' ? 9.5 : 9.0);
    else if (mode === 'challenge') v = t === 'drone' ? 10.5 : (t === 'pick' ? 9.0 : 8.5);
    else if (mode === 'endless') {
      var d = Math.floor(S.solved / 4) * 0.5;
      var base = t === 'drone' ? 16 : (t === 'pick' ? 11 : (t === 'ratio' ? 11.5 : 11));
      v = Math.max(5.0, base - d);
    } else if (t === 'drone') v = 24.0;
    else if (t === 'pick') v = 16.0;
    else if (t === 'aim') v = step.lock ? 16.0 : 15.0;
    else if (S.stageIdx <= 0) v = 18.0;
    else if (S.stageIdx >= 4) v = 15.0;
    else v = 16.0;
    if (tier === 1) v = Math.round(v * 1.5 * 10) / 10;   /* 1단계(쉬움)는 제한 시간 1.5배 — 2단계는 기존 그대로 */
    return v;
  }

  function beginStep() {
    S.step = S.round.steps[S.stepIdx] || S.round.steps[0];
    S.clock = clockFor(S.step);
    S.timeLeft = S.clock;
    S.readyT = 0.35;
    S.pendingAdvance = 0;
    S.sub.phase = 'run';
    S.sub.closed = false;
    S.sub.ok = false;
    S.hit = [];
    S.texts = []; S.sparks = [];
    S.revealed = false;
    S.fireAnim = null;
    S.revealT = 0;
    S.targetHit = 0; S.targetShake = 0; S.recoil = 0;
    S.droneWobble = 0; S.droneLocked = false; S.droneFlash = 0;
    S.plateShake = [0, 0, 0];
    S.pickTarget = -1;
    if (el.feed) el.feed.className = 'feed';
    var st = S.step;

    if (st.type === 'ratio') {
      S.cards = shuffle(st.cards).map(function (c) { return { v: c.v, ok: !!c.ok, code: c.code || st.code, bad: false, rect: { x: 0, y: 0, w: 1, h: 1 } }; });
      S.selectedCard = -1;
      S.lever = Math.max(0, FN.indexOf(st.leverStart || 'sin'));
      S.leverShown = S.lever;
      setPrompt(S.round.ask || '비 카드를 골라 발사하세요');
    } else if (st.type === 'aim') {
      S.angle = st.startAngle;
      S.angleShown = st.startAngle;
      S.lever = Math.max(0, FN.indexOf(st.lock ? st.lever : (st.leverStart || 'sin')));
      S.leverShown = S.lever;
      setPrompt(S.round.ask || '각도를 맞추고 발사하세요');
    } else if (st.type === 'drone') {
      S.dn = st.startN;
      S.dsqrt = false;
      setPrompt(S.round.ask || '드론을 올려 높이를 맞추세요');
    } else {
      /* 표적 판 정답 위치도 매번 섞는다 — 정답이 늘 첫 번째 판에 있지 않게 */
      S.plates = shuffle(st.plates).map(function (p) { return { v: p.v, ok: !!p.ok, code: p.code || st.code, state: 'idle' }; });
      S.pickAim = 40; S.pickAimAngle = 40;
      setPrompt(S.round.ask || '표적을 골라 발사하세요');
    }
    refreshRects();
    syncHud(); syncSide(); syncConfirm();
    if (screen === 'play') requestAnimationFrame(function () { if (screen === 'play') { layout(); } });
  }

  function nextGenerated() {
    var lv = mode === 'campaign' ? Math.min(2, S.stageIdx) : Math.min(2, Math.floor(S.solved / 4));
    var r = D.genRound(lv, tier === 1);
    if (!r || !r.steps || !r.steps.length) {
      r = {
        q: 'sin A', ask: '빗변 5, 높이 3, 밑변 4인 직각삼각형에서 <b>sin A</b>의 값은?', answer: '3/5', code: 'sin-cos-swap',
        steps: [{ type: 'ratio', h: 3, b: 4, hyp: 5, hide: '', cards: [{ v: '3/5', ok: true }, { v: '4/5', code: 'sin-cos-swap' }, { v: '5/3', code: 'ratio-flip' }], answer: '3/5', leverStart: 'sin', code: 'sin-cos-swap', note: 'sin A = 높이 ÷ 빗변 = 3/5.', hint: 'sin의 두 변은 높이와 빗변.' }]
      };
    }
    S.rounds.push(r);
    S.roundIdx = S.rounds.length - 1;
    S.round = r;
    S.stepIdx = 0;
    S.sub = { phase: 'run', wrongs: 0, doneT: 0, closed: false, ok: false };
    S.texts = []; S.sparks = [];
    if (el.toast) el.toast.classList.remove('show');
    beginStep();
  }

  /* ------------------------------------------------------------------ 판정 */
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
    renderHearts(true);
    if (S.energy <= 0) {
      if (mode === 'campaign') {
        S.energy = tier === 1 ? 3 : 2;
        S.score = Math.max(S.scoreBase, S.score - 60);
        toast('드론 재충전 — 에너지 ' + S.energy);
        renderHearts();
      } else if (mode === 'endless' || mode === 'challenge') {
        if (!S.endT) S.endT = 0.7;   /* 0.7초 뒤 사격장 종료 — setTimeout 대신 상태 타이머(재시작·다음 판으로 새지 않는다) */
      }
    }
  }
  function renderFeed(kind, title, note, code) {
    var f = el.feed;
    if (!f) return;
    f.className = 'feed on' + (kind === 'good' ? ' good' : '');
    f.innerHTML = '<span class="ft">' + esc(title) + '</span><span class="fb">' + escKeepB(note) + '</span>';   /* 학생 화면에 원시 오개념 코드는 붙이지 않는다 */
    clearTimeout(renderFeed._t);
    renderFeed._t = setTimeout(function () { f.className = 'feed'; }, 3600);
  }
  function popText(s, color) {
    if (!S) return;
    var L = S.L || curLayout();
    S.texts.push({ s: s, x: L.board.x + L.board.w / 2, y: L.board.y + L.board.h * 0.42, t: 0, color: color || '#1f8f78', size: 18 });
  }

  function onStepWrong(code, title, note) {
    if (!S || S.sub.phase !== 'run' || S.revealed) return;
    S.sub.wrongs++;
    if (run) run.misses[code] = (run.misses[code] || 0) + 1;
    S.stageStats.misses[code] = (S.stageStats.misses[code] || 0) + 1;
    loseEnergy();
    S.combo = 0;
    S.shake = 0.42;
    S.flash = 0.5; S.flashColor = '#ff8fa3';
    renderFeed('bad', title, note, code);
    SFX.play('wrong');
    syncHud(); syncSide(); syncConfirm();
  }

  function onStepCorrect(v, note) {
    S.combo++;
    S.maxCombo = Math.max(S.maxCombo, S.combo);
    if (run && S.combo > (run.maxCombo || 0)) run.maxCombo = S.combo;
    var pts = 100 + comboBonus(8);
    var gained = Math.round(pts * (S.feverT > 0 ? 2 : 1));   /* 피버 중에는 실제로 오르는 점수(×2)를 띄운다 */
    addScore(pts);
    if (S.combo >= 3 && S.feverT <= 0) triggerFever();
    S.flash = 0.26; S.flashColor = '#c9f7d6';
    bumpPill();
    popText('+' + gained, '#1f8f78');
    renderFeed('good', '표적 명중 — ' + stripTags(v), note || '', '');
    syncHud(); syncSide();
    finishStep(true, 0.95);
  }

  /* 스텝을 입력할 수 있는 상태인가 (정답 공개 대기·종료 대기·발사 연출 중에는 잠근다) */
  function canAct() {
    return !!(S && !S.paused && screen === 'play' && S.phase === 'run' && S.sub.phase === 'run' && !S.revealed && !(S.revealT > 0) && !(S.endT > 0) && !(S.bannerT > 0) && !(S.readyT > 0));
  }
  /* 오답 한도에 닿으면 0.9초 뒤 정답을 공개한다 — 기다리는 동안에는 시계를 멈추고 추가 판정을 막는다 */
  function scheduleReveal() {
    if (S && S.sub.phase === 'run' && !S.revealed) { S.revealT = 0.9; syncConfirm(); }
  }

  /* ------------------------------------------------------------ 비 레버·카드 */
  function setLever(i) {
    if (!canAct()) return;
    if (!S.step) return;
    if (S.step.type === 'ratio') { /* ok */ }
    else if (S.step.type === 'aim') { if (S.step.lock || S.fireAnim) return; }
    else return;
    i = ((i % 3) + 3) % 3;
    if (i === S.lever) return;
    S.lever = i;
    SFX.play('lever');
    syncSide(); syncConfirm();
  }

  function selectCard(i) {
    if (!canAct()) return;
    if (!S.step || S.step.type !== 'ratio' || S.fireAnim) return;
    if (i === S.selectedCard) { fire(); return; }
    if (!S.cards[i] || S.cards[i].bad) return;
    S.selectedCard = i;
    SFX.play('select');
    syncConfirm();
  }

  function setAngle(a) {
    if (!canAct()) return;
    if (!S.step || S.step.type !== 'aim' || S.fireAnim) return;
    a = clamp(Math.round(a / 5) * 5, 5, 90);
    if (a === S.angle) return;
    S.angle = a;
    if (a === 30 || a === 45 || a === 60) SFX.play('dialSnap'); else SFX.play('dial');
    syncSide();
  }

  function targetPoint() {
    var L = S.L || curLayout();
    if (S.step && S.step.type === 'aim' && S.step.mode === 'angle') {
      var ar = S.step.angle * Math.PI / 180;
      return { x: L.O.x + Math.cos(ar) * L.R * 0.99, y: L.O.y - Math.sin(ar) * L.R * 0.99 };
    }
    return { x: L.target.cx, y: L.target.cy };
  }

  function fire() {
    if (!canAct()) return;
    if (!S.step || S.fireAnim) return;
    var st = S.step, L = S.L || curLayout();
    if (st.type === 'ratio') {
      var sel = S.selectedCard >= 0 ? S.cards[S.selectedCard] : null;
      /* 틀려서 불씨가 꺼진 카드(bad)는 다시 쏠 수 없다 — Enter·발사 버튼 연타로 같은 빗나간 카드를 재발사해
         에너지를 또 잃지 않게 막는다 */
      if (!sel || sel.bad) { toast('비 카드를 먼저 고르세요'); SFX.play('click'); return; }
      SFX.play('fire');
      S.recoil = 1;
      var rc = sel.rect;
      S.fireAnim = {
        t: 0, dur: 0.42, kind: 'card', v: S.cards[S.selectedCard].v, good: S.cards[S.selectedCard].ok,
        from: { x: rc.x + rc.w / 2, y: rc.y + rc.h / 2 },
        to: { x: L.target.cx, y: L.target.cy }, resolved: false
      };
      syncConfirm();
      return;
    }
    if (st.type === 'aim') {
      SFX.play('fire');
      S.recoil = 1;
      var produced = trigVal(S.angle, FN[S.lever]);
      var good;
      if (st.mode === 'angle') good = (S.angle === st.angle) && (FN[S.lever] === st.lever) && produced === st.answer;
      else good = produced !== null && produced === st.targetVal;
      var tp = targetPoint();
      var from = st.mode === 'angle' ? { x: L.O.x, y: L.O.y } : { x: L.readout.x + L.readout.w / 2, y: L.readout.y + L.readout.h / 2 };
      S.fireAnim = {
        t: 0, dur: 0.42, kind: st.mode === 'angle' ? 'ray' : 'orb',
        v: produced || '?', produced: produced, good: good, from: from, to: tp, resolved: false
      };
      syncConfirm();
    }
  }

  function fireAt(i) {
    if (!canAct() || S.fireAnim) return;
    if (!S.step || S.step.type !== 'pick') return;
    var p = S.plates[i];
    if (!p || p.state !== 'idle') return;
    var L = S.L || curLayout();
    var pr = L.plates[i];
    var tx = pr.x + pr.h * 0.42, ty = pr.y + pr.h / 2;
    SFX.play('fire');
    S.recoil = 1;
    S.pickTarget = i;
    S.pickAim = Math.max(8, Math.min(88, Math.atan2(L.O.y - ty, tx - L.O.x) * 180 / Math.PI));
    S.fireAnim = { t: 0, dur: 0.40, kind: 'ray', v: '', good: p.ok, from: { x: L.O.x, y: L.O.y }, to: { x: tx, y: ty }, resolved: false };
    syncSide(); syncConfirm();
  }

  function toggleSqrt(force) {
    if (!canAct()) return;
    if (!S.step || S.step.type !== 'drone') return;
    S.dsqrt = force === undefined ? !S.dsqrt : !!force;
    SFX.play('sqrt');
    syncSide();
  }

  function setDroneN(n) {
    if (!canAct()) return;
    if (!S.step || S.step.type !== 'drone') return;
    var v = clamp(Math.round(n), 0, S.step.maxN);
    if (v === S.dn) return;
    S.dn = v;
    SFX.play('droneMove');
  }

  function confirmDrone() {
    if (!canAct()) return;
    if (!S.step || S.step.type !== 'drone') return;
    var st = S.step;
    var good = (S.dn === st.ansN) && (!!S.dsqrt === !!st.ansSqrt);
    SFX.play('lock');
    if (good) {
      S.droneLocked = true; S.droneFlash = 1;
      var cur = S;
      setTimeout(function () { if (screen === 'play' && S === cur && S.step && S.step.type === 'drone' && S.sub.phase === 'done' && !S.paused) SFX.play('hit'); }, 150);
      S.targetHit = 1;
      onStepCorrect(heightLabel(S.dn, S.dsqrt), st.note);
    } else {
      S.droneWobble = 1;
      onStepWrong(st.code, '높이가 맞지 않아요 — ' + heightLabel(S.dn, S.dsqrt), S.round.fb || (D.CODES[st.code] || {}).note || '');
      if (S.sub.wrongs >= maxWrongs()) scheduleReveal();
    }
  }

  function resolveFire() {
    var st = S.step, fa = S.fireAnim;
    if (!st || !fa) return;
    if (st.type === 'ratio') {
      var c = S.cards[S.selectedCard];
      if (!c) return;
      if (c.ok) {
        S.targetHit = 1;
        onStepCorrect(c.v, st.note);
      } else {
        c.bad = true;
        S.selectedCard = -1;   /* 빗나간 카드는 선택 해제 — 남아 있으면 확정 버튼·Enter가 그 카드를 다시 발사한다 */
        S.targetShake = 0.55;
        onStepWrong(c.code, '표적을 맞히지 못했어요 — ' + stripTags(c.v), S.round.fb || (D.CODES[c.code] || {}).note || '');
        if (S.sub.wrongs >= maxWrongs()) scheduleReveal();
      }
    } else if (st.type === 'aim') {
      var produced = fa.produced !== undefined ? fa.produced : trigVal(S.angle, FN[S.lever]);
      if (fa.good) {
        S.targetHit = 1;
        onStepCorrect(produced || st.answer, st.note);
      } else {
        S.targetShake = 0.55;
        var code = st.code;
        var title;
        if (st.mode === 'angle') {
          if (S.angle !== st.angle) {
            var d = S.angle - st.angle;
            title = '표적을 빗나갔어요 — 각도가 ' + Math.abs(d) + '° ' + (d > 0 ? '커요' : '작아요');
            code = 'aim-off';   /* 각도 눈금을 잘못 조준한 것 — 특수각 값을 바꿔 쓴 것이 아니다 */
          } else {
            title = '각도는 맞았어요 — 고른 비가 달라요';
          }
        } else {
          if (S.angle === 90 && FN[S.lever] === 'tan') title = '90°에는 tan 값이 없어요';
          else title = '표적의 값과 달라요 — ' + FN[S.lever] + ' ' + S.angle + '° = ' + (produced || '?');
        }
        onStepWrong(code, title, S.round.fb || (D.CODES[code] || {}).note || '');
        if (S.sub.wrongs >= maxWrongs()) scheduleReveal();
      }
    } else if (st.type === 'pick') {
      var p = S.plates[S.pickTarget];
      if (!p) return;
      if (p.ok) {
        p.state = 'ok';
        S.targetHit = 1;
        onStepCorrect(p.v, st.note);
      } else {
        p.state = 'bad';
        S.plateShake[S.pickTarget] = 0.55;
        onStepWrong(p.code || st.code, '그 표적이 아니에요 — ' + stripTags(p.v), S.round.fb || (D.CODES[p.code] || {}).note || '');
        if (S.sub.wrongs >= maxWrongs()) scheduleReveal();
      }
    }
  }

  /* ------------------------------------------------------- 스텝·라운드 마감 */
  function finishStep(ok, delay) {
    if (!S || S.sub.phase !== 'run') return;
    var d = delay === undefined ? 0.9 : delay;
    if (ok && S.stepIdx + 1 < S.round.steps.length) {
      S.pendingAdvance = d;
      return;
    }
    roundSolved(!!ok, d);
  }

  function stepResolved() {
    if (!S) return;
    S.stepIdx++;
    beginStep();
  }

  function roundSolved(ok, delay) {
    if (!S || S.sub.closed) return;
    S.sub.closed = true;
    if (ok) S.solved++;
    var st = S.stageStats;
    var tries = Math.max(1, S.sub.wrongs + (ok ? 1 : 0));
    st.total++;
    st.attempts += tries;
    if (ok) st.correct++;
    if (ok && S.sub.wrongs === 0) st.firstTry++;
    if (run) {
      run.total++;
      run.attempts += tries;
      if (ok) run.correct++;
      if (ok && S.sub.wrongs === 0) run.firstTry++;
    }
    if (ok && S.boss) {
      S.boss.hp = Math.max(0, S.boss.hp - 1);
      S.boss.hit = 0.35;
      SFX.play('bossHit');
      if (S.boss.hp === 0) { var curB = S; setTimeout(function () { if (screen === 'play' && S === curB && S.boss && !S.paused) SFX.play('bossDown'); }, 200); }
    }
    S.sub.phase = 'done';
    S.sub.ok = !!ok;
    S.sub.doneT = delay === undefined ? (ok ? 0.9 : 1.6) : delay;
    syncHud(); syncSide(); syncConfirm();
  }

  function nextRound() {
    if (mode !== 'campaign') {
      if (mode === 'challenge' && S.solved >= 12) { endRun('done'); return; }
      nextGenerated();
      return;
    }
    var nxt = S.roundIdx + 1;
    if (nxt >= S.rounds.length) { stageClear(); return; }
    startRound(nxt);
  }

  function revealStep() {
    if (!S || S.sub.phase !== 'run' || S.revealed) return;
    var st = S.step;
    S.revealT = 0;
    S.revealed = true;
    S.fireAnim = null;
    if (st.type === 'ratio') {
      for (var i = 0; i < S.cards.length; i++) if (S.cards[i].ok) S.selectedCard = i;
    } else if (st.type === 'aim') {
      S.angle = st.angle;
      if (!st.lock) S.lever = Math.max(0, FN.indexOf(st.lever));
    } else if (st.type === 'drone') {
      S.dn = st.ansN; S.dsqrt = !!st.ansSqrt;
    } else if (st.type === 'pick') {
      S.plates.forEach(function (p) { if (p.ok) p.state = 'ok'; });
    }
    renderFeed('good', '정답 확인', (S.round.fb || st.note || '') + ' ' + (st.hint && st.hint !== (S.round.fb || '') ? st.hint : ''), '');
    SFX.play('confirm');
    syncHud(); syncSide(); syncConfirm();
    finishStep(false, 1.9);
  }

  /* ------------------------------------------------------------------ 업데이트 */
  function update(dt) {
    if (!S || S.paused) return;
    /* 60초 타임어택의 60초는 벽시계 그대로 — 라운드 전환·연출 중에도 흐른다(일시정지만 멈춤).
       단, 스테이지 배너가 안내 문장 자리를 막고 있는 1.9초는 시작 전 준비 시간이라 세지 않는다. */
    if (S.bannerT > 0) {
      S.bannerT = Math.max(0, S.bannerT - dt);
      if (S.bannerT === 0) {
        /* 배너 숨김을 시간제 setTimeout에만 맡기면 배너 중 일시정지했을 때 배너만 먼저 사라진다 —
           게임 시계(bannerT)가 0이 될 때도 같은 자리에서 거둔다 */
        if (el.stage_banner) el.stage_banner.classList.remove('on');
        if (el.play_head) el.play_head.classList.remove('banner-on');
        syncConfirm();   /* 배너가 걷히는 순간 확정 버튼을 바로 깨운다 */
      }
    } else if (mode === 'timeattack' && S.phase === 'run') {
      S.limitT += dt;
      if (S.limitT >= 60) { S.limitT = 60; endRun('time'); return; }
    }
    S.t += dt;
    if (S.feverT > 0) { S.feverT -= dt; if (S.feverT <= 0) document.body.classList.remove('fever'); }
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 1.7);
    if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 1.9);
    if (S.targetHit > 0) S.targetHit = Math.max(0, S.targetHit - dt * 1.6);
    if (S.targetShake > 0) S.targetShake = Math.max(0, S.targetShake - dt * 2.4);
    if (S.recoil > 0) S.recoil = Math.max(0, S.recoil - dt * 4.5);
    if (S.droneWobble > 0) S.droneWobble = Math.max(0, S.droneWobble - dt * 2.2);
    if (S.droneFlash > 0) S.droneFlash = Math.max(0, S.droneFlash - dt * 1.6);
    if (S.boss && S.boss.hit > 0) S.boss.hit = Math.max(0, S.boss.hit - dt * 2);
    for (var i = 0; i < 3; i++) if (S.plateShake[i] > 0) S.plateShake[i] = Math.max(0, S.plateShake[i] - dt * 2.4);
    S.leverShown += (S.lever - S.leverShown) * Math.min(1, dt * 14);
    S.angleShown += (S.angle - S.angleShown) * Math.min(1, dt * 16);
    S.pickAimAngle += (S.pickAim - S.pickAimAngle) * Math.min(1, dt * 12);

    if (S.fireAnim) {
      var fa = S.fireAnim;
      fa.t += dt;
      if (!fa.resolved && fa.t >= fa.dur * 0.82) { fa.resolved = true; resolveFire(); }
      if (fa.t >= fa.dur + 0.16) { S.fireAnim = null; syncConfirm(); }   /* 발사 연출이 끝나면 확정 버튼 상태를 바로 맞춘다 */
    }

    S.texts.forEach(function (x) { x.t += dt; x.y -= dt * 30; });
    S.texts = S.texts.filter(function (x) { return x.t < 1.0; });
    S.sparks.forEach(function (x) { x.t += dt; });
    S.sparks = S.sparks.filter(function (x) { return x.t < 0.7; });

    /* 무한·챌린지: 에너지가 다해 사격장을 닫는 0.7초 — 더 이상 판정하지 않는다 */
    if (S.endT > 0) {
      S.endT -= dt;
      if (S.endT <= 0) { S.endT = 0; endRun('line'); }
      return;
    }
    if (S.pendingAdvance > 0) {
      S.pendingAdvance -= dt;
      if (S.pendingAdvance <= 0) { S.pendingAdvance = 0; stepResolved(); }
      return;
    }
    if (S.sub.phase === 'done') {
      S.sub.doneT -= dt;
      if (S.sub.doneT <= 0) nextRound();
      return;
    }
    /* 오답 한도에 닿아 정답 공개를 기다리는 0.9초 — 판정·시계를 멈춤(시간 초과 중복 판정 방지) */
    if (S.revealT > 0) {
      S.revealT -= dt;
      if (S.revealT <= 0) { S.revealT = 0; revealStep(); }
      return;
    }
    if (S.readyT > 0) { S.readyT -= dt; return; }

    /* 배너·정답 공개 대기 동안에는 제한 시간을 흘리지 않는다 */
    if (S.bannerT > 0) return;

    S.timeLeft -= dt;
    if (S.timeLeft <= 0) {
      S.timeLeft = 0;
      if (S.sub.phase === 'run' && !S.revealed) {
        onStepWrong('time-out', '시간 초과 — 표적이 지나갔어요', S.step.hint || S.step.note || '');
        revealStep();
      }
    } else if (S.timeLeft < 3.2) {
      var tick = Math.floor(S.timeLeft * 2);
      if (tick !== S._lastTick) { S._lastTick = tick; SFX.play(S.timeLeft < 1.6 ? 'urgent' : 'tick'); }
    }
  }

  /* ------------------------------------------------------------------ 렌더 */
  function render() {
    var w = view.w, h = view.h;
    A.drawBackdrop(ctx, w, h, view.tall, S ? S.t : 0);
    if (!S) return;
    ctx.save();
    if (S.shake > 0 && S.sub.phase !== 'done') {
      var m = S.shake * 7;
      ctx.translate(Math.sin(S.t * 70) * m, Math.cos(S.t * 63) * m * 0.6);
    }
    var L = S.L || curLayout();
    S.L = L;
    var bb = L.board;
    A.drawBoard(ctx, bb);
    S.hit = [];

    var timeStr = mode === 'timeattack' ? Math.ceil(Math.max(0, 60 - S.limitT)) + 's' : Math.ceil(Math.max(0, S.timeLeft)) + 's';
    A.deckHeader(ctx, bb, 'SKY RANGE · ' + stageBadge(), timeStr);

    if (S.boss) {
      var strip = { x: B.x + B.w * 0.015, y: B.y + B.h * 0.008, w: B.w * 0.97, h: clamp(B.h * 0.085, 28, 44) };
      A.drawBossStrip(ctx, strip, { hp: S.boss.hp, max: S.boss.max, name: S.boss.name, hit: S.boss.hit });
    }

    if (!S.step) { ctx.restore(); return; }
    if (S.step.type === 'ratio') renderRatio(L);
    else if (S.step.type === 'aim') renderAim(L);
    else if (S.step.type === 'drone') renderDrone(L);
    else renderPick(L);

    drawFX();
    ctx.restore();

    if (S.flash > 0) {
      ctx.save();
      ctx.globalAlpha = S.flash * 0.32;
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

  /* ------------------------------------------------------------- ratio 렌더 */
  function renderRatio(L) {
    var st = S.step;
    var lv = Math.round(S.leverShown);
    var hl = lv === 0 ? { h: true, hyp: true } : (lv === 1 ? { b: true, hyp: true } : { h: true, b: true });
    var solvedOk = S.sub.phase === 'done' && S.sub.ok;

    A.plaque(ctx, L.plaque, {});
    /* 정답 값은 라운드(answer)에 있다 — 스텝 ratio()에는 answer가 없어 종전에는 정답 공개·명중 순간
       'sin A = undefined'가 찍혔다. 스텝에 값이 있으면 그것을, 없으면 라운드 정답을 쓴다. */
    var ratioAns = st.answer || S.round.answer || '';
    var pq = (solvedOk || S.revealed) ? S.round.q + ' = ' + ratioAns : S.round.q + ' = ?';
    A.drawMath(ctx, pq, L.plaque.x + L.plaque.w / 2, L.plaque.y + L.plaque.h / 2, Math.min(L.plaque.h * 0.52, 24), { maxW: L.plaque.w - 18, color: A.INK });

    A.drawTriangle(ctx, L.tri, {
      h: st.h, b: st.b, hyp: st.hyp, hide: S.revealed ? '' : st.hide,
      highlight: hl, t: S.t
    });

    var hitShown = solvedOk || S.revealed;
    A.drawTarget(ctx, L.target.cx, L.target.cy, L.target.r, {
      text: hitShown ? ratioAns : '?', sub: hitShown ? '' : '표적',
      hit: S.targetHit, shake: S.targetShake, t: S.t
    });

    A.drawLever(ctx, L.lever, { labels: FN, pos: S.leverShown, alpha: S.revealed ? 0.55 : 1 });
    var rowH = L.lever.h / 3;
    if (!S.revealed) {
      for (var i = 0; i < 3; i++) {
        S.hit.push({ id: 'lever', i: i, x: L.lever.x, y: L.lever.y + rowH * i, w: L.lever.w, h: rowH });
      }
    }
    var fracs = ['높이/빗변', '밑변/빗변', '높이/밑변'];
    A.drawFormula(ctx, L.formula, { caption: FN[lv] + ' A =', frac: fracs[lv] });

    S.cards.forEach(function (c, i) {
      var sel = S.selectedCard === i && !(S.fireAnim && S.fireAnim.kind === 'card');
      A.drawCard(ctx, c.rect, { v: c.v, selected: sel, okShow: S.revealed && c.ok, badShow: !!c.bad, dim: S.revealed && !c.ok });
      if (!S.revealed) S.hit.push({ id: 'card', i: i, x: c.rect.x, y: c.rect.y, w: c.rect.w, h: c.rect.h });
      else S.hit.push({ id: 'card', i: i, x: c.rect.x, y: c.rect.y, w: c.rect.w, h: c.rect.h });
    });

    if (S.fireAnim) drawFireAnim(L, lv);
  }

  function drawFireAnim(L, lv) {
    var fa = S.fireAnim;
    if (!fa) return;
    var k = clamp(fa.t / fa.dur, 0, 1);
    var e = k * k * (3 - 2 * k);
    if (fa.kind === 'card') {
      var x = A.lerp(fa.from.x, fa.to.x, e), y = A.lerp(fa.from.y, fa.to.y, e) - Math.sin(k * Math.PI) * 22;
      var cw = Math.max(46, Math.min(70, L.cards.h * 0.95)), ch = Math.max(34, Math.min(52, L.cards.h * 0.8));
      ctx.save();
      ctx.globalAlpha = 0.96;
      ctx.shadowColor = fa.good ? 'rgba(255,197,61,.9)' : 'rgba(226,87,111,.8)';
      ctx.shadowBlur = 18;
      ctx.fillStyle = fa.good ? '#ffd166' : '#ffb3c0';
      A.rr(ctx, x - cw / 2, y - ch / 2, cw, ch, 11); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = fa.good ? '#c48d00' : '#e2576f'; ctx.lineWidth = 2;
      A.rr(ctx, x - cw / 2, y - ch / 2, cw, ch, 11); ctx.stroke();
      A.drawMath(ctx, fa.v, x, y, Math.min(ch * 0.5, 22), { maxW: cw - 8, color: '#22314a' });
      ctx.restore();
    } else if (fa.kind === 'ray') {
      if (S.step.type === 'pick') {
        var px = A.lerp(fa.from.x, fa.to.x, e), py = A.lerp(fa.from.y, fa.to.y, e);
        ctx.save();
        ctx.globalAlpha = 1 - Math.max(0, (k - 0.75) / 0.25) * 0.8;
        ctx.strokeStyle = fa.good ? 'rgba(255,197,61,.95)' : 'rgba(226,87,111,.85)';
        ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.moveTo(fa.from.x, fa.from.y); ctx.lineTo(px, py); ctx.stroke();
        ctx.beginPath(); ctx.fillStyle = '#fff7d6'; ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        return;
      }
      var rad = S.angleShown * Math.PI / 180;
      var len = (fa.good ? A.lerp(0.25, 1, e) : A.lerp(0.25, 0.92, e)) * L.R * 0.99;
      var hx = L.O.x + Math.cos(rad) * len, hy = L.O.y - Math.sin(rad) * len;
      ctx.save();
      ctx.globalAlpha = 1 - Math.max(0, (k - 0.72) / 0.28) * 0.7;
      ctx.strokeStyle = fa.good ? 'rgba(255,197,61,.98)' : 'rgba(226,87,111,.85)';
      ctx.lineWidth = fa.good ? 6 : 4.5; ctx.lineCap = 'round';
      ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(L.O.x + Math.cos(rad) * L.R * 0.12, L.O.y - Math.sin(rad) * L.R * 0.12);
      ctx.lineTo(hx, hy);
      ctx.stroke();
      ctx.beginPath(); ctx.fillStyle = '#fff8dc'; ctx.arc(hx, hy, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (fa.kind === 'orb') {
      /* x는 읽기 판(readout) 가운데에서 표적 가운데로 날아가야 한다 — 종전에는 종점 대신 from.y를 써서
         값 칩이 왼쪽으로 미끄러졌다 */
      var ox = A.lerp(fa.from.x, fa.to.x, e);
      var oy = A.lerp(fa.from.y, fa.to.y, e) - Math.sin(k * Math.PI) * 34;
      ctx.save();
      ctx.globalAlpha = 0.96;
      ctx.shadowColor = fa.good ? 'rgba(47,191,106,.8)' : 'rgba(226,87,111,.8)';
      ctx.shadowBlur = 16;
      ctx.fillStyle = fa.good ? '#e8fff2' : '#fff0f3';
      var bw = Math.max(56, A.mathWidth(ctx, fa.v, 20, 900) + 24), bh = 32;
      ctx.beginPath();
      ctx.arc(ox, oy, 0, 0, Math.PI * 2);
      A.rr(ctx, ox - bw / 2, oy - bh / 2, bw, bh, 14); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = fa.good ? 'rgba(47,191,106,.9)' : 'rgba(226,87,111,.9)'; ctx.lineWidth = 2;
      A.rr(ctx, ox - bw / 2, oy - bh / 2, bw, bh, 14); ctx.stroke();
      A.drawMath(ctx, fa.v, ox, oy, 20, { maxW: bw - 10, color: A.INK });
      ctx.restore();
    }
  }

  /* -------------------------------------------------------------- aim 렌더 */
  function renderAim(L) {
    var st = S.step, O = L.O, R = L.R;
    var shown = S.angleShown;
    var lv = Math.round(S.leverShown);
    var hl = lv === 0 ? { h: true, hyp: true } : (lv === 1 ? { b: true, hyp: true } : { h: true, b: true });

    A.drawDial(ctx, O, R, shown, { t: S.t });
    S.hit.push({ id: 'arc', x: O.x - R - 4, y: O.y - R - 4, w: 2 * R + 8, h: R + 12 });

    /* 삼각형 꼭짓점이 특수각 라벨(0.70R) 밑에 깔려 현재 각도를 가리지 않도록 0.56R로 줄인다 */
    A.drawAimTriangle(ctx, O, R * 0.56, shown, {
      highlight: hl, sides: sidesFor(S.angle), labelSize: clamp(R * 0.046, 9.5, 12.5)
    });
    A.drawCannon(ctx, O, shown, { recoil: S.recoil * 11, len: Math.max(28, R * 0.17) });

    var tpos;
    if (st.mode === 'angle') {
      var ar = st.angle * Math.PI / 180;
      tpos = { x: O.x + Math.cos(ar) * R * 0.99, y: O.y - Math.sin(ar) * R * 0.99 };
      var hitShown = S.sub.phase === 'done' && S.sub.ok;
      A.drawTarget(ctx, tpos.x, tpos.y, L.target.r, {
        text: hitShown || S.revealed ? st.answer : '?', sub: (hitShown || S.revealed) ? '' : '표적',
        hit: S.targetHit, shake: S.targetShake, t: S.t
      });
    } else {
      var doneOk = S.sub.phase === 'done' && S.sub.ok;
      A.drawTarget(ctx, L.target.cx, L.target.cy, L.target.r, {
        text: st.target, sub: doneOk ? '= ' + st.targetVal : '표적의 값',
        hit: S.targetHit, shake: S.targetShake, t: S.t, calm: true
      });
    }

    if (st.lock) {
      A.drawLever(ctx, L.lever, { locked: true, label: st.lever });
    } else {
      A.drawLever(ctx, L.lever, { labels: FN, pos: S.leverShown, alpha: S.revealed ? 0.55 : 1 });
      var rowH = L.lever.h / 3;
      if (!S.revealed) {
        for (var i = 0; i < 3; i++) S.hit.push({ id: 'lever', i: i, x: L.lever.x, y: L.lever.y + rowH * i, w: L.lever.w, h: rowH });
      }
    }

    A.plaque(ctx, L.readout, {});
    var val = trigVal(S.angle, FN[lv]);
    var rtxt = FN[lv] + ' ' + S.angle + '° = ' + (val || '?');
    /* [R8] 상단 미리보기 패널은 '지금 조준한 레버·각도의 값'이다 — 큰 금빛 패널이라 목표값
       (표적의 값)처럼 읽힐 여지가 있었다(R7 검토 메모: sin 30° = 1/2을 정답으로 오인).
       작은 머리말로 '지금 조준'임을 밝혀 현재 값과 표적을 구분한다. */
    var rh = L.readout.h;
    if (rh >= 30) {
      var cfs = clamp(rh * 0.24, 9, 11);
      A.txt(ctx, '지금 조준', L.readout.x + 11, L.readout.y + rh * 0.25, cfs, A.GOLD_D, 800, 'left');
      A.drawMath(ctx, rtxt, L.readout.x + L.readout.w / 2, L.readout.y + rh * 0.61, Math.min(rh * 0.40, 19), { maxW: L.readout.w - 18, color: A.INK });
    } else {
      var cfs2 = clamp(rh * 0.34, 8, 10);
      var cw = A.measure(ctx, '조준', cfs2, 800);
      A.txt(ctx, '조준', L.readout.x + 7, L.readout.y + rh / 2 + 0.5, cfs2, A.GOLD_D, 800, 'left');
      A.drawMath(ctx, rtxt, L.readout.x + (L.readout.w + cw + 10) / 2 - 2, L.readout.y + rh / 2, Math.min(rh * 0.44, 16), { maxW: L.readout.w - cw - 20, color: A.INK });
    }

    drawStepBtn(L.btnMinus, '− 5°');
    drawStepBtn(L.btnPlus, '+ 5°');
    if (!S.revealed) {
      S.hit.push({ id: 'angDown', x: L.btnMinus.x, y: L.btnMinus.y, w: L.btnMinus.w, h: L.btnMinus.h });
      S.hit.push({ id: 'angUp', x: L.btnPlus.x, y: L.btnPlus.y, w: L.btnPlus.w, h: L.btnPlus.h });
    }

    if (S.fireAnim) drawFireAnim(L, lv);
  }

  function drawStepBtn(r, label) {
    ctx.save();
    /* 그림자 — shadowBlur 대신 아래 반투명 실루엣 한 겹 */
    ctx.fillStyle = 'rgba(31,71,110,.12)';
    A.rr(ctx, r.x, r.y + 3, r.w, r.h, Math.min(12, r.h * 0.36)); ctx.fill();
    ctx.fillStyle = '#ffffff';
    A.rr(ctx, r.x, r.y, r.w, r.h, Math.min(12, r.h * 0.36)); ctx.fill();
    ctx.strokeStyle = 'rgba(190,212,236,.95)'; ctx.lineWidth = 1.6;
    A.rr(ctx, r.x, r.y, r.w, r.h, Math.min(12, r.h * 0.36)); ctx.stroke();
    A.txt(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + 0.5, Math.min(r.h * 0.44, 14), A.INK, 900, 'center');
    ctx.restore();
  }

  /* ------------------------------------------------------------ drone 렌더 */
  function renderDrone(L) {
    var st = S.step;
    var doneOk = S.sub.phase === 'done' && S.sub.ok;

    /* 공식 띠 */
    A.plaque(ctx, L.formula, {});
    var line1 = st.scene === 'ladder' ? '높이 = 빗변 × sin ' + st.angle + '°' : '높이 = 거리 × tan ' + st.angle + '°';
    var line2 = st.scene === 'ladder' ? '= ' + st.hyp + ' × sin ' + st.angle + '°' : '= ' + st.dist + ' × tan ' + st.angle + '°';
    A.drawMath(ctx, line1, L.formula.x + L.formula.w * 0.36, L.formula.y + L.formula.h * 0.38, Math.min(L.formula.h * 0.42, 17), { maxW: L.formula.w * 0.62, color: A.INK });
    A.txt(ctx, line2, L.formula.x + L.formula.w - 8, L.formula.y + L.formula.h * 0.68, Math.min(L.formula.h * 0.30, 12), A.GOLD_D, 800, 'right');

    var sceneO = {
      hyp: st.hyp, dist: st.dist, angle: st.angle, hypLabel: st.hyp + ' m', distLabel: st.dist + ' m',
      done: doneOk, answerLabel: S.round.answer || ''
    };
    if (st.scene === 'ladder') A.drawLadderScene(ctx, L, sceneO);
    else A.drawBuildingScene(ctx, L, sceneO);

    /* 드론 위치 */
    var unit = S.dsqrt ? Math.sqrt(3) : 1;
    var hM = S.dn * unit;
    var maxViewM = L.rail.h / L.pxPerM;
    var shownM = Math.min(hM, maxViewM);
    var droneY = L.groundY - shownM * L.pxPerM;
    var droneX = L.wall.x - (view.tall ? 24 : 30);
    var scale = view.tall ? 0.80 : 0.95;
    A.drawDrone(ctx, droneX, droneY, { t: S.t, scale: scale, glow: S.droneLocked, wobble: S.droneWobble });

    if (doneOk) {
      ctx.save();
      ctx.strokeStyle = 'rgba(47,191,106,.9)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(droneX, droneY, 26 * scale + 6, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(47,191,106,.14)'; ctx.fill();
      ctx.restore();
    }

    /* 높이 카드 */
    var hl = heightLabel(S.dn, S.dsqrt);
    var hsz = clamp(L.wall.w * 0.16 + 10, 12, 16);
    var hw = Math.max(52, A.mathWidth(ctx, hl, hsz, 900) + 20), hh = Math.max(24, hsz + 12);
    var cxh = clamp(L.wall.x + L.wall.w / 2, L.inner.x + hw / 2, L.inner.x + L.scene.w - hw / 2);
    var cyh = droneY - 30;
    if (cyh - hh / 2 < L.sceneTop + 2) cyh = droneY + 34;
    ctx.save();
    ctx.fillStyle = 'rgba(31,71,110,.13)';
    A.rr(ctx, cxh - hw / 2, cyh - hh / 2 + 3, hw, hh, 10); ctx.fill();
    ctx.fillStyle = '#ffffff';
    A.rr(ctx, cxh - hw / 2, cyh - hh / 2, hw, hh, 10); ctx.fill();
    ctx.strokeStyle = doneOk ? 'rgba(47,191,106,.9)' : 'rgba(255,197,61,.95)';
    ctx.lineWidth = 2;
    A.rr(ctx, cxh - hw / 2, cyh - hh / 2, hw, hh, 10); ctx.stroke();
    A.drawMath(ctx, hl, cxh, cyh, hsz, { maxW: hw - 12, color: A.INK });
    ctx.restore();

    /* 레일 */
    A.drawRail(ctx, L.rail, { pxPerM: L.pxPerM, maxN: st.maxN, stepM: 1 });
    var kx = L.rail.x + L.rail.w / 2;
    var knobY = L.groundY - shownM * L.pxPerM;
    ctx.save();
    ctx.fillStyle = 'rgba(224,163,0,.22)';
    A.rr(ctx, kx - L.rail.w * 0.24, knobY - 8, L.rail.w * 0.48, 22, 8); ctx.fill();
    var kg = ctx.createLinearGradient(0, knobY - 12, 0, knobY + 12);
    kg.addColorStop(0, '#ffe98f'); kg.addColorStop(1, '#ffc53d');
    ctx.fillStyle = kg;
    A.rr(ctx, kx - L.rail.w * 0.24, knobY - 11, L.rail.w * 0.48, 22, 8); ctx.fill();
    ctx.strokeStyle = '#d99a00'; ctx.lineWidth = 1.8;
    A.rr(ctx, kx - L.rail.w * 0.24, knobY - 11, L.rail.w * 0.48, 22, 8); ctx.stroke();
    ctx.restore();
    A.txt(ctx, '고도', kx, L.rail.y - 9, clamp(L.rail.w * 0.16, 8.5, 11), A.SOFT, 800, 'center');
    /* 레일 꼭대기(최대 고도)를 눌러도 최댓값에 닿도록 위로 12px을 함께 받는다 —
       1280×720처럼 세로가 빠듯한 화면에서 맨 위를 누르면 20m가 19m로 떨어지던 것 */
    if (!S.revealed) S.hit.push({ id: 'rail', x: L.rail.x - 2, y: L.rail.y - 12, w: L.rail.w + 4, h: L.rail.h + 18 });

    /* ×√3 버튼 */
    A.drawSqrtBtn(ctx, L.sqrtBtn, { on: S.dsqrt });
    if (!S.revealed) S.hit.push({ id: 'sqrt', x: L.sqrtBtn.x, y: L.sqrtBtn.y, w: L.sqrtBtn.w, h: L.sqrtBtn.h });
  }

  /* ------------------------------------------------------------- pick 렌더 */
  function renderPick(L) {
    var O = L.O, R = L.R;
    A.drawGround(ctx, L.inner.x, L.inner.x + L.inner.w, L.groundY);
    A.drawCannon(ctx, O, S.pickAimAngle, { recoil: S.recoil * 11, len: Math.max(28, R * 0.42) });

    S.plates.forEach(function (p, i) {
      var r = L.plates[i];
      A.drawPlate(ctx, r, { v: p.v, state: p.state, shake: S.plateShake[i], t: S.t });
      if (p.state === 'idle' && !S.revealed) {
        S.hit.push({ id: 'plate', i: i, x: r.x, y: r.y, w: r.w, h: r.h });
      }
    });

    if (S.fireAnim) drawFireAnim(L, 0);
  }

  function drawFX() {
    if (!S) return;
    S.texts.forEach(function (x) {
      ctx.save();
      ctx.globalAlpha = clamp(1 - x.t, 0, 1);
      A.txt(ctx, x.s, x.x, x.y, x.size || 18, x.color || '#1f8f78', 900, 'center');
      ctx.restore();
    });
  }

  /* ------------------------------------------------------------------ HUD */
  function syncConfirm() {
    if (!el.confirm_bar) return;
    var live = canAct() && !!S.step;
    var ready = false, label = '', disabled = true;
    if (!live) { label = '…'; disabled = true; }
    else if (S.step.type === 'ratio') {
      ready = S.selectedCard >= 0 && !S.fireAnim;
      label = S.selectedCard >= 0 ? '발사! <span class="k">Enter</span>' : '비 카드를 먼저 고르세요';
      disabled = S.selectedCard < 0 || !!S.fireAnim;
    } else if (S.step.type === 'aim') {
      ready = !S.fireAnim;
      label = '발사! <span class="k">Enter</span>';
      disabled = !!S.fireAnim;
    } else if (S.step.type === 'drone') {
      ready = true;
      label = '이 고도로 확정 <span class="k">Enter</span>';
      disabled = false;
    } else {
      ready = false;
      label = '표적을 골라 발사하세요';
      disabled = true;
    }
    el.confirm_bar.classList.add('on');
    el.confirm_bar.classList.toggle('ready', ready);
    el.confirm_bar.classList.toggle('dim', !live);
    if (el.btn_confirm) {
      el.btn_confirm.disabled = disabled;
      el.btn_confirm.innerHTML = label;
    }
  }

  function syncHud() {
    if (!el.hud_badge || !S) return;
    el.hud_badge.textContent = stageBadge();
    el.hud_name.textContent = stageName();
    if (el.hud_lv) {
      el.hud_lv.textContent = tierInfo().name;
      el.hud_lv.title = tierInfo().name + ' · ' + tierInfo().tag + ' — ' + tierInfo().note;
      el.hud_lv.className = 'hud-lv lv' + tier;
    }
    if (el.hud_time) el.hud_time.classList.add('on');
    el.hud_dots.innerHTML = stageList().map(function (s, i) {
      var on = mode === 'campaign' && i <= S.stageIdx;
      return '<i class="' + (on ? 'on' : '') + '"></i>';
    }).join('');
    if (el.res_kills) el.res_kills.textContent = S.solved + (mode === 'campaign' ? '/' + S.totalRounds : '');
    if (el.res_combo) el.res_combo.textContent = S.combo;
    if (el.hud_score) el.hud_score.textContent = S.score;
    if (el.boss_hp && S.boss) el.boss_hp.textContent = new Array(Math.max(0, S.boss.hp) + 1).join('◆');
    renderHearts();
    syncTimer();
    syncConfirm();
  }
  function syncTimer() {
    if (!S || !el.timerfill) return;
    var pct;
    if (mode === 'timeattack') pct = clamp(1 - S.limitT / 60, 0, 1);
    else pct = clamp(S.timeLeft / (S.clock || 1), 0, 1);
    el.timerfill.style.width = Math.round(pct * 100) + '%';
    el.timerfill.style.background = pct < 0.3
      ? 'linear-gradient(90deg,#e0704e,#ffb08a)'
      : 'linear-gradient(90deg,#8fe0ff,#2f9fe0)';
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

  function shapeLabel(step) {
    if (!step) return '';
    if (step.type === 'ratio') return '비 레버 · 비 카드';
    if (step.type === 'aim') return step.lock ? '각도 사격 · 레버 잠금' : '각도 사격';
    if (step.type === 'drone') return '측량 드론';
    return '표적 판정';
  }

  /* 사이드 패널 '이번 판 기록'의 최고 콤보는 판 전체 기준 — 스테이지가 바뀌어 S.maxCombo가 0으로
     리셋되어도 판 최고(run.maxCombo)를 함께 본다. 재시작 롤백은 restartStage가 run.maxCombo를 되돌린다. */
  function runMaxCombo() { return Math.max(S ? (S.maxCombo || 0) : 0, (run && run.maxCombo) || 0); }
  function syncSide() {
    if (!el.side_guide_stage || !S) return;
    var st = curStage();
    el.side_guide_stage.textContent = mode === 'campaign' ? st.badge + ' ' + st.name : stageName();
    var round = S.round;
    el.side_guide.innerHTML =
      '<div class="pk-kv"><span>문항</span><b>' + (mode === 'campaign' ? (S.roundIdx + 1) + '/' + S.totalRounds : ((run ? run.total : 0) + 1)) + '</b></div>' +
      '<div class="pk-kv"><span>미션</span><b>' + esc(shapeLabel(S.step)) + '</b></div>' +
      '<div class="pk-kv"><span>콤보</span><b>' + S.combo + '</b></div>';
    var prog = '';
    stageList().forEach(function (s, i) {
      var cls = '';
      if (mode === 'campaign') cls = i < S.stageIdx ? 'done' : (i === S.stageIdx ? 'on' : '');
      prog += '<i class="' + cls + '"></i>';
    });
    el.side_progress.innerHTML = '<div class="pk-dots">' + prog + '</div>' +
      '<div class="pk-prog-top"><b>' + (mode === 'campaign' ? S.solved + '/' + S.totalRounds : S.solved) + '</b><span>지난 표적</span></div>';
    var acc0 = runAttemptsLive() ? Math.round(((run && run.correct) || 0) / runAttemptsLive() * 100) : null;
    el.side_run.innerHTML =
      '<div class="pk-stat"><span>점수</span><b>' + S.score + '</b></div>' +
      '<div class="pk-stat"><span>정답률</span><b>' + (acc0 === null ? '—' : acc0 + '%') + '</b></div>' +
      '<div class="pk-stat"><span>최고 콤보</span><b>' + runMaxCombo() + '</b></div>' +
      '<div class="pk-stat"><span>에너지</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
    el.side_concept.innerHTML =
      '<div class="pk-f pk-concept">' + (st.concept || '') + '</div>' +
      '<div class="pk-f"><b>이번 표적</b><em>' + esc(round ? round.q : '') + '</em></div>';
    var codes = Object.keys(S.stageStats.misses).map(function (k) { return { k: k, c: S.stageStats.misses[k] }; })
      .sort(function (a, b) { return b.c - a.c; }).slice(0, 3);
    el.side_codes.innerHTML = codes.length
      ? codes.map(function (x) {
        var c = D.CODES[x.k] || { label: x.k };
        return '<div class="pk-f"><b>' + esc(c.label) + '</b><em>' + x.c + '회</em></div>';
      }).join('')
      : '<div class="pk-f"><b>아직 없음</b><em>잘 조준하고 있어요</em></div>';
  }

  /* ------------------------------------------------------------------ 클리어 */
  /* [R8] 정답률은 리포트·인증서와 같은 판(run) 전체 기준(runAcc) — 스테이지 한 판만의 값이
     아니므로 클리어 카드·스테이지 최고 등급이 바로 이어지는 리포트와 어긋나지 않는다. */
  function stageClear() {
    if (!S || S.phase === 'clear') return;
    if (mode === 'campaign' && (!S.stageStats || S.stageStats.correct <= 0)) {
      SFX.play('wrong');
      restartStage();
      toast('한 문제도 맞히지 못했어요 — 이 스테이지를 다시 시작해요');
      return;
    }
    S.phase = 'clear';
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
    var acc = runAcc();
    var prev = curStageBest()[S.stageIdx];
    if (!prev || S.score > prev.score) save.stageBestLv[lvKey()][S.stageIdx] = { score: S.score, grade: gradeOf(acc, S.score) };
    /* 스테이지 클리어 화면에서도 그때까지 틀린 오개념을 저장하고, 마지막 스테이지라면
       완주 최고 기록까지 이 자리에서 확정한다 — 클리어 화면에서 새로고침·창 닫기·뒤로가기로
       나가도 완주 최고 기록과 오개념이 남는다(run.bestSaved로 1회만 확정). */
    flushMisses();
    if (last) writeFinalBest();
    writeSave();
    run.carry = S.score;
    el.clear_badge.textContent = last ? '★' : curStage().badge;
    el.clear_title.textContent = last ? '5단원 클리어 — 측량 완료!' : '스테이지 클리어';
    el.clear_conc.innerHTML = last
      ? '다섯 스테이지를 모두 통과했어요. <b>비 레버</b>부터 <b>특수각 사격</b>, <b>측량 드론</b>까지 손으로 확인했습니다.'
      : '표적 <b>' + S.solved + '개</b>를 꿰뚫고 다음 구간이 열렸어요.<br><span style="font-size:12.5px;color:#7d8da6">방금 확인한 개념 — ' + esc(stripTags(curStage().concept)) + '</span>';
    el.clear_rows.innerHTML =
      '<div><span>난이도</span><b>' + tierInfo().name + '<em>' + tierInfo().tag + '</em></b></div>' +
      '<div><span>점수</span><b>' + S.score + '</b></div>' +
      '<div><span>정답률</span><b>' + Math.round(acc * 100) + '<em>%</em></b></div>' +
      '<div><span>최고 콤보</span><b>' + runMaxCombo() + '</b></div>' +
      '<div><span>표적</span><b>' + S.solved + '<em>개</em></b></div>';
    el.btn_clear_next.textContent = last ? '수업 리포트 →' : '다음 스테이지 →';
    el.btn_clear_next.dataset.last = last ? '1' : '0';
    el.btn_clear_report.style.display = last ? 'none' : '';
    show('clear');
  }

  function endRun(reason) {
    if (!S || S.phase === 'clear') return;
    S.phase = 'clear';
    SFX.play(reason === 'line' ? 'hurt' : 'clear');
    /* 시간 종료·도로 정지로 판이 끊길 때, 오답(시도)은 이미 쌓였는데 아직 라운드로 마감되지 않은
       문항을 total에 한 번만 넣는다 — '첫 시도 정답 0/0'·분모 어긋남 방지 */
    if (S.round && !S.sub.closed && S.sub.phase === 'run' && S.sub.wrongs > 0) {
      S.stageStats.total++;
      run.total++;
      /* [R8] 아직 라운드로 마감되지 않은 오답도 시도 수(분모)에 넣는다 — 빠지면
         리포트 정답률이 실제보다 높게 찍혔다(예: 한 번 틀리고 시간 종료 → 100%) */
      S.stageStats.attempts += S.sub.wrongs;
      run.attempts += S.sub.wrongs;
      S.sub.closed = true;
    }
    run.stages.push({
      badge: stageBadge(), name: stageName(),
      firstTry: S.stageStats.firstTry,
      total: S.stageStats.total,   /* 0건으로 끝난 판(타임어택 0점·무한 에너지 소진·챌린지 첫 실수)은 0/0 — 예전 Math.max(1,·)는 0/1로 보였다 */
      attempts: S.stageStats.attempts, correct: S.stageStats.correct
    });
    run.elapsedMs = mode === 'timeattack' ? S.limitT * 1000 : elapsed();
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S.score);
    if (mode === 'timeattack') {
      /* [R9] 기록이 아직 없으면 0점으로 끝난 판도 첫 기록으로 남긴다(0점에는 등급 없음 —
         리포트·타이틀이 '아직 기록 없음' 대신 0점 기록을 보여 주게) */
      var prevTa = own(save.ta, 'score') ? save.ta.score : -1;
      if (prevTa < 0 || S.score > prevTa) {
        if (S.score > 0) save.ta = { score: S.score, grade: grade, accuracy: acc, solved: S.solved };
        else { save.ta = { score: 0, accuracy: acc }; if (S.solved) save.ta.solved = S.solved; }
        run.newBest = S.score > 0;
      }
    } else if (mode === 'endless') {
      /* [R9] 무한도 0점 첫 기록을 남긴다 — 에너지를 다 잃고 0점으로 끝난 첫 판 */
      var prevEn = own(save.endless, 'score') ? save.endless.score : -1;
      if (prevEn < 0 || S.score > prevEn) {
        if (S.score > 0) save.endless = { score: S.score, solved: S.solved };
        else { save.endless = { score: 0 }; if (S.solved) save.endless.solved = S.solved; }
        run.newBest = S.score > 0;
      }
    } else if (mode === 'challenge') {
      if (S.solved > (save.challenge.solved || 0) || S.score > (save.challenge.score || 0)) {
        run.newBest = true;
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
    if (mode === 'timeattack') {
      if (score >= 850) return 'S';
      if (score >= 600) return 'A';
      if (score >= 320) return 'B';
      return 'C';
    }
    if (mode === 'endless') {
      if (score >= 1800) return 'S';
      if (score >= 1000) return 'A';
      if (score >= 450) return 'B';
      return 'C';
    }
    if (score >= 1300) return 'S';
    if (score >= 800) return 'A';
    if (score >= 400) return 'B';
    return 'C';
  }

  function writeFinalBest() {
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var score = S ? S.score : 0;
    if (!run.bestSaved && (run.mode !== 'campaign' || run.cleared)) {
      if (run.mode === 'campaign' && score > (curBest().score || 0)) {
        save.bestLv[lvKey()] = { score: score, grade: gradeOf(acc, score), accuracy: acc };
        run.newBest = true;
      }
      run.bestSaved = true;
    }
    flushMisses();
    writeSave();
  }

  function bestOf(m) {
    m = m || (run ? run.mode : mode);
    if (m === 'timeattack') return save.ta.score || 0;
    if (m === 'endless') return save.endless.score || 0;
    if (m === 'challenge') return save.challenge.score || 0;
    return curBest().score || 0;
  }

  /* ------------------------------------------------------------------ 리포트 */
  function repTitle() {
    if (run.mode === 'campaign') return run.cleared ? '수업 마무리 리포트' : '수업 중간 리포트';
    return run.mode === 'timeattack' ? '60초 타임어택 리포트' : (run.mode === 'endless' ? '무한 사격 리포트' : '챌린지 리포트');
  }
  function renderReport() {
    if (!run) return;
    var acc = run.attempts ? run.correct / run.attempts : 0;
    var grade = gradeOf(acc, S ? S.score : 0);
    var misses = Object.keys(run.misses).map(function (k) {
      var c = D.CODES[k] || { label: k, note: '' };
      return { code: k, count: run.misses[k], label: c.label, note: c.note };
    }).sort(function (a, b) { return b.count - a.count; }).slice(0, 3);
    var lastRow = run.stages.length ? run.stages[run.stages.length - 1] : null;
    var lastStg = stageList()[stageList().length - 1];
    var clearedLabel = run.cleared ? lastStg.badge + ' ' + lastStg.name + '까지'
      : (run.mode !== 'campaign'
        ? (run.mode === 'timeattack' ? '⏱ 60초 타임어택' : (run.mode === 'endless' ? '∞ 무한 사격' : '★ 챌린지 사격'))
        : (lastRow ? lastRow.badge + ' ' + lastRow.name + '까지' : '기록 없음'));
    /* 지도교사 한 줄은 미리 esc하지 않는다 — 공용 리포트 모듈(ArcadeReport의 rich)이 본문 전체를
       한 번 이스케이프한 뒤 <b>·<em>·<small>만 되살린다. 여기서 esc까지 하면 라벨·노트의 기호가
       &quot; → &amp;quot;처럼 두 번 이스케이프돼 글자 그대로 보인다(c37b9b5 rich 정제 회귀).
       한 문제도 맞히지 못한 판(타임어택 0점·무한 에너지 소진·챌린지 첫 실수)은 시간 초과가 많았을
       가능성이 크므로 바로 발사 연습을 짚어 준다. */
    var midCampaign = (run.mode === 'campaign' && !run.cleared);
    var onlyTimeout = !!(run.misses && run.misses['time-out'] > 0 && Object.keys(run.misses).length === 1);
    var teacher;
    if (!run.attempts || !run.correct) {
      /* 시간 초과로만 판이 끊긴 경우와 개념 오답만 있는 경우를 구분한다 */
      teacher = onlyTimeout
        ? '이번 판은 <b>시간 초과</b>로 표적을 놓쳤어요. 표적이 지나가기 전에 발사하는 연습부터 다시 해 보게 하세요.'
        : '이번 판에는 표적을 맞히지 못했어요. <b>표적이 지나가기 전에 발사</b>하는 연습부터 다시 해 보게 하세요.';
    } else if (onlyTimeout) {
      teacher = '맞힌 표적도 있지만 <b>시간 초과</b>가 가장 많았어요. 표적이 지나가기 전에 발사하는 연습을 시켜 주세요.';
    } else if (misses.length) {
      teacher = '오늘은 <b>' + misses[0].label + '</b> 하나만 다시 짚어 주세요. ' + ((D.CODES[misses[0].code] || {}).note || '');
    } else {
      teacher = '모든 표적을 한 번에 꿰뚫었어요. <b>같은 각이면 삼각형의 크기와 상관없이 비가 같다</b>는 것을 학생이 직접 설명하게 해 보세요.';
    }
    try {
      window.ArcadeReport.mount(el.report_mount, {
        title: repTitle(),
        unitLabel: '중3 Ⅴ단원 · 삼각비',
        modeLabel: (run.mode === 'campaign' ? '수업 모드' : (run.mode === 'timeattack' ? '타임어택' : (run.mode === 'endless' ? '무한 사격' : '챌린지')))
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
          { label: '꿰뚫은 표적', value: (run.correct || 0) + '개' },
          { label: '최고 콤보', value: runMaxCombo() + '연속' },
          { label: '남은 에너지', value: (S && mode !== 'timeattack' ? S.energy + '/' + S.maxEnergy : '—') }
        ]
      });
    } catch (e) {
      /* 리포트 모듈을 못 불러도 결과 화면은 남긴다 */
      el.report_mount.innerHTML = '<div class="report"><div class="rep-head"><h2>' + esc(repTitle()) + '</h2></div>' +
        '<p>등급 <b>' + grade + '</b> · 정답률 <b>' + Math.round(acc * 100) + '%</b> · 점수 <b>' + (S ? S.score : 0) + '점</b></p></div>';
    }
    var score = S ? S.score : 0;
    var modeBest = bestOf(run.mode);
    var bestShown = Math.max(modeBest, score);
    /* 저장된 최고가 없을 때: 이번 판 점수가 있으면 '이번 판 N점', 정말 0점이면 기록이 있는 척하지 않는다.
       캠페인은 5스테이지를 다 돌아야 최고 기록(bestLv)으로 저장되므로, 스테이지 중간 리포트의
       아직 저장되지 않은 부분 점수를 '이 모드 최고'라고 부르지 않는다 */
    /* [R9] 0점 완주도 타임어택·무한은 첫 기록으로 남는다(own 'score' 키 존재) — 기록 유무를 따로 본다.
       기록이 정말 없는 판(챌린지 첫 실수·캠페인 미완주 0점)만 '아직 기록 없음'으로 보여 준다 */
    var hasRec = run.mode === 'campaign' ? ((curBest().score || 0) > 0)
      : run.mode === 'timeattack' ? own(save.ta, 'score')
        : run.mode === 'endless' ? own(save.endless, 'score')
          : ((save.challenge.solved || 0) > 0 || (save.challenge.score || 0) > 0);
    var bestLabel = midCampaign
      ? (score > 0 ? '이번 판 ' + score + '점 · 5스테이지를 완주하면 최고 기록으로 저장돼요' : '아직 이 모드 기록이 없어요')
      : ((hasRec || score > 0) ? '이 모드 최고 ' + bestShown + '점' : '');
    var maxCombo = runMaxCombo();
    if (!misses.length) {
      var mm = el.report_mount.querySelector('.rep-misses');
      if (mm) {
        mm.innerHTML = '<p class="rep-none">' + (run.total
          ? '이번 판에는 함정에 걸리지 않았어요 — 표적 ' + run.total + '개 중 ' + run.firstTry + '개를 첫 시도에 꿰뚫었습니다.'
          : '이번 판에는 표적을 맞히지 못했어요. 표적이 지나가기 전에 발사하는 연습부터 다시 시작해요.') + '</p>';
      }
    }
    var isNew = !!run.newBest && !midCampaign && score > 0;   /* 0점 첫 기록에는 NEW BEST 배지를 달지 않는다 */
    el.report_cert.innerHTML =
      '<div class="cert">' +
        (isNew ? '<span class="cert-new">NEW BEST</span>' : '') +
        '<div class="cert-top"><span>PICKLE ARCADE · G3 UNIT 5</span><span>삼각비 사격 · 측량 드론 · ' + tierInfo().name + '</span></div>' +
        '<div class="cert-grade" data-grade="' + grade + '">' + grade + '</div>' +
        '<div class="cert-score">' + score + '<span>점</span></div>' +
        '<div class="cert-rows">' +
          '<div><span>정답률</span><b>' + Math.round(acc * 100) + '%</b></div>' +
          '<div><span>첫 시도 정답</span><b>' + run.firstTry + '/' + run.total + '</b></div>' +
          '<div><span>최고 콤보</span><b>' + maxCombo + '</b></div>' +
        '</div>' +
        '<div class="cert-foot">' + new Date().toLocaleDateString('ko-KR') + ' · ' + tierInfo().name + '(' + tierInfo().tag + ') · 이 기기에만 저장됨</div>' +
        '<div class="cert-best">' + (bestLabel || '아직 이 모드 기록이 없어요 — 한 문제라도 맞히면 기록돼요.') + '</div>' +
      '</div>';
    el.record_ribbon.classList.toggle('on', !!isNew);
    if (el.btn_report_stage) el.btn_report_stage.textContent = run.mode === 'campaign' ? '스테이지 선택' : '타이틀로';
    /* 저장된 최고가 없는 첫 0점 판(타임어택 시간 종료·무한 에너지 소진·챌린지 첫 실수)은
       '이 모드 최고 0점'·'수업 모드 최고 0점'처럼 기록이 있는 척하지 않는다 */
    var bestParts = [];
    if (midCampaign) {
      bestParts.push('진행 ' + progStage() + '/' + stageList().length);
      bestParts.push(curBest().score ? tierInfo().name + ' 수업 최고 ' + curBest().score + '점' : '5스테이지를 완주하면 수업 최고 기록이 저장돼요');
    } else {
      bestParts.push(bestLabel || '이 모드 아직 기록이 없어요');
      bestParts.push('진행 ' + progStage() + '/' + stageList().length);
      bestParts.push(curBest().score ? '수업 모드 최고 ' + curBest().score + '점' : '수업 모드 최고 기록 없음');
    }
    bestParts.push(tierInfo().name + '(' + tierInfo().tag + ')');
    el.report_best.textContent = bestParts.join(' · ');
  }

  /* ---------------------------------------------------------------- 타이틀 */
  /* ---------------------------------------------------------------- 난이도 선택
     타이틀의 1단계(쉬움)/2단계(도전) — 잠금 없이 둘 다 바로 고른다(중1·중2·중3 1단원과 같은 UX).
     기본값은 1단계이고, 사용자가 직접 고른 단계만 세이브(tier·tierPicked)에 남는다.
     모드 카드를 가리지 않도록 선택 토스트는 띄우지 않는다. */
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
    /* 예상 소요 시간 — 스테이지별 minutes 합(1단계 18분·2단계 20분) */
    if (el.fact_time) {
      var mins = 0;
      stageList().forEach(function (st) { mins += parseInt(st.minutes, 10) || 0; });
      el.fact_time.textContent = mins ? '약 ' + mins + '분' : '약 18~20분';
    }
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

  function paintTitle() {
    var parts = [];
    var cb = curBest(), ps = progStage(), pc = progCleared();
    if (cb && cb.score) parts.push('최고 <b>' + esc(cb.score) + '점</b> · ' + esc(cb.grade || '-') + '등급');
    if (ps > 0) parts.push('진행 <b>' + ps + '/' + stageList().length + '</b>' + (pc ? ' (완주)' : ''));
    /* [R9] 0점 완주도 타임어택·무한은 기록으로 남는다(own 'score' 키 존재) — 타이틀에 그대로 표시 */
    if (save.ta && own(save.ta, 'score')) parts.push('타임어택 <b>' + esc(save.ta.score) + '점</b>');
    if (save.endless && own(save.endless, 'score')) parts.push('무한 <b>' + esc(save.endless.score) + '점</b>');
    if (save.challenge && save.challenge.solved) parts.push('챌린지 <b>' + esc(save.challenge.solved) + '문항</b>');
    el.title_best.innerHTML = parts.length ? parts.join(' · ') : '아직 기록이 없어요 — 첫 표적을 노려 보세요.';
    /* 완주 뒤에는 이어할 스테이지가 없어 '이어하기'를 내린다. 진행이 5/5까지 찼는데 완주 표시만 빠진
       손상·옛 저장값에서도 숨긴다(누르면 ①부터 새 판이 열림) */
    el.btn_continue.style.display = (ps > 0 && ps < stageList().length && !pc) ? '' : 'none';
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
    el.intro_rounds.textContent = tierInfo().name + '(' + tierInfo().tag + ') · 문항 ' + st.rounds.length + ' · 약 ' + st.minutes;
    el.btn_intro_go.dataset.idx = String(idx);
    show('intro');
  }

  /* ---------------------------------------------------------------- 기록실 */
  function openRecords() {
    var m = save.misses || {};
    var top = Object.keys(m).sort(function (a, b) { return m[b] - m[a]; }).slice(0, 3);
    var stageBars = stageList().map(function (st, i) {
      var b = curStageBest()[i];
      var r = b ? clamp((b.score || 0) / 2000, 0, 1) : 0;
      var cls = r >= 0.8 ? 'fill' : (r >= 0.55 ? 'fill mid' : 'fill low');
      return '<div class="rec-bar"><span class="nm">' + st.badge + ' ' + esc(st.short || st.name) + '</span>' +
        '<span class="track"><span class="' + cls + '" style="width:' + Math.round(r * 100) + '%"></span></span>' +
        '<span class="v">' + (b ? esc(b.score) + '점' : '—') + '</span></div>';
    }).join('');
    var cbR = curBest(), lvSum = stageList().length;
    var bothProg = '1단계 ' + (save.stageLv['1'] || 0) + '/' + lvSum + (save.clearedLv['1'] ? '(완주)' : '') +
      ' · 2단계 ' + (save.stageLv['2'] || 0) + '/' + lvSum + (save.clearedLv['2'] ? '(완주)' : '');
    var playLine = '이 기기에만 저장됩니다';
    if (save.plays) playLine += ' · ' + save.plays + '판 플레이';
    if (save.updatedAt) playLine += ' · 마지막 ' + save.updatedAt.slice(5, 16).replace('T', ' ');
    el.records_sub.textContent = playLine;
    el.records_mount.innerHTML =
      '<div class="rec-grid">' +
        '<div class="rec-card"><h4>🎓 수업 모드 최고</h4><div class="big"><b>' + (cbR.score || 0) + '</b><span>점</span>' +
          '<span class="grade">' + esc(cbR.grade || '-') + '</span></div>' +
          '<p>정답률 ' + (cbR.accuracy ? Math.round(cbR.accuracy * 100) : 0) + '% · ' + bothProg + '</p></div>' +
        '<div class="rec-card"><h4>⏱ 60초 타임어택</h4><div class="big"><b>' + (save.ta.score || 0) + '</b><span>점</span>' +
          '<span class="grade">' + esc(save.ta.grade || '-') + '</span></div>' +
          '<p>표적 ' + (save.ta.solved || 0) + '개 명중</p></div>' +
        '<div class="rec-card"><h4>∞ 무한 사격</h4><div class="big"><b>' + (save.endless.score || 0) + '</b><span>점</span></div>' +
          '<p>표적 ' + (save.endless.solved || 0) + '개 명중</p></div>' +
        '<div class="rec-card"><h4>★ 챌린지 사격</h4><div class="big"><b>' + (save.challenge.solved || 0) + '</b><span>문항</span></div>' +
          '<p>최고 ' + (save.challenge.score || 0) + '점 · 실수 1회면 종료</p></div>' +
        '<div class="rec-card rec-wide"><h4>🚩 스테이지별 최고 · ' + tierInfo().name + '</h4><div class="rec-bars">' + stageBars + '</div></div>' +
        '<div class="rec-card rec-wide"><h4>🚨 누적 오개념</h4>' +
          (top.length ? '<div class="rec-miss">' + top.map(function (k) {
            var c = D.CODES[k] || { label: k };
            return '<div><b>' + esc(c.label) + '</b><em>' + m[k] + '회</em></div>';   /* 원시 코드 대신 쉬운 이름만 */
          }).join('') + '</div>' : '<p>아직 쌓인 오개념이 없어요. 한 판 끝내면 여기에 기록됩니다.</p>') +
        '</div>' +
      '</div>';
    show('records');
  }

  /* ------------------------------------------------------------------ 일시정지 */
  function openPause() {
    if (screen !== 'play' || !S || S.phase !== 'run' || S.paused) return;
    S.paused = true;
    pauseReturnFocus = document.activeElement;
    drag = null;   /* 끌던 각도 눈금·고도 레일이 손에 묶인 채 남지 않게 놓아 둔다 */
    run.pauseStart = now();
    el.pause.classList.add('on');
    syncModalInert();
    try { el.btn_resume.focus({ preventScroll: true }); } catch (e) {}
    el.pause_stage.textContent = tierInfo().name + ' · ' + stageBadge() + ' ' + stageName();
    el.pause_score.textContent = S.score + '점';
    /* [R8] 정답률·최고 콤보는 리포트와 같은 판(run) 전체 기준 */
    el.pause_rows.innerHTML =
      '<div><span>표적</span><b>' + S.solved + (mode === 'campaign' ? '/' + S.totalRounds : '') + '</b></div>' +
      '<div><span>정답률</span><b>' + (runAttemptsLive() ? Math.round(((run && run.correct) || 0) / runAttemptsLive() * 100) + '%' : '—') + '</b></div>' +
      '<div><span>최고 콤보</span><b>' + runMaxCombo() + '</b></div>' +
      '<div><span>에너지</span><b>' + (mode === 'timeattack' ? '—' : S.energy + '/' + S.maxEnergy) + '</b></div>';
    el.btn_pause_restart.textContent = (S.mode || mode) === 'campaign' ? '이 스테이지 다시' : '처음부터 다시';
    el.btn_pause_sound.textContent = SFX.enabled() ? '소리 끄기' : '소리 켜기';
    SFX.stopBgm();
    SFX.play('pause');
    syncConfirm();   /* 일시정지 중에는 발사 버튼을 잠근다 */
  }

  function closePause(noBgm) {
    if (!S || !S.paused) return;
    S.paused = false;
    if (run.pauseStart) { run.pauseMs += now() - run.pauseStart; run.pauseStart = 0; }
    el.pause.classList.remove('on');
    syncModalInert();
    try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) {}
    var back = pauseReturnFocus; pauseReturnFocus = null;
    restoreFocusToGame(back);   /* 플레이 화면 버튼으로 되돌리면 blur만 — Enter가 그 버튼을 다시 누르지 않게 */
    lastTs = 0;
    if (!noBgm && screen === 'play' && S && SFX.startBgm) SFX.startBgm();
    /* 일시정지 동안 '…'로 잠가 둔 발사 버튼을 재개하는 즉시 원래 라벨·상태로 되돌린다
       (종전에는 다음 HUD 갱신(≤0.65초)까지 발사 버튼이 죽어 있었다) */
    syncConfirm();
    /* 배너가 남아 있는데 일시정지 동안 배너의 시간제 숨김이 먼저 돌았다면 다시 보여 준다 */
    if (S.bannerT > 0 && el.stage_banner && !el.stage_banner.classList.contains('on')) {
      el.stage_banner.classList.add('on');
      if (el.play_head) el.play_head.classList.add('banner-on');
    }
  }

  function restartStage() {
    if (!S) return;
    var st = S.stageStats;
    var wasMode = mode;
    if (run && wasMode !== 'campaign') {
      /* '처음부터 다시' — 버린 판에서 틀린 오개념은 기록실에 남기고 새 판을 연다 */
      flushMisses();
      run.missMark = {};
    }
    if (run) {
      run.attempts = Math.max(0, run.attempts - st.attempts);
      run.correct = Math.max(0, run.correct - st.correct);
      run.firstTry = Math.max(0, run.firstTry - st.firstTry);
      run.total = Math.max(0, run.total - st.total);
      Object.keys(st.misses).forEach(function (k) {
        run.misses[k] = (run.misses[k] || 0) - st.misses[k];
        if (run.misses[k] <= 0) delete run.misses[k];
      });
      /* 버린 시도의 최고 콤보가 판 최고 콤보(run.maxCombo)로 남지 않게 */
      run.maxCombo = S.runMaxBase || 0;
      /* 이미 세이브에 넣은 몫(missMark)이 되돌린 몫보다 크면 기준도 내린다 —
         다음에 다시 틀린 만큼이 이중·누락 없이 집계된다 */
      run.missMark = run.missMark || {};
      Object.keys(run.missMark).forEach(function (k) {
        if ((run.missMark[k] || 0) > (run.misses[k] || 0)) run.missMark[k] = run.misses[k] || 0;
      });
    }
    var idx = S.stageIdx;
    var carry = S.scoreBase;
    closePause();
    if (el.feed) el.feed.className = 'feed';
    /* 무한·타임어택·챌린지를 "이 스테이지 다시"로 다시 시작하면 판 시간·판정 통계도 그 자리에서 다시 시작한다 */
    if (run && wasMode !== 'campaign') {
      run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0; run.elapsedMs = 0; run.priorMs = 0; run.clearedAtMs = null;
      S.stageStats = { attempts: 0, correct: 0, firstTry: 0, total: 0, misses: {} };
    }
    if (mode === 'campaign') {
      /* [R8] '이 스테이지 다시' — 이 스테이지에서 보낸 시간은 세지 않고, 앞서 깬 스테이지들의
         누적(elapsedLv)만 물려받는다 */
      run.priorMs = savedElapsed(); run.clearedAtMs = null;
      run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0;
      run.carry = carry; startStage(idx);
    }
    else startStage(0);
  }

  /* 판을 리포트 없이 중간에 그만둘 때(일시정지→나가기, 비캠페인 '처음부터 다시', 스테이지 클리어 화면
     이탈, pagehide=새로고침·창 닫기) 그동안 틀린 오개념을 누적 기록에 남긴다.
     run.missMark에 마지막으로 세이브에 넣은 몫을 기억해 차분만 더하므로 여러 번 불러도 이중 집계가 없다. */
  function flushMisses() {
    if (!run) return false;
    run.missMark = run.missMark || {};
    var changed = false;
    Object.keys(run.misses || {}).forEach(function (k) {
      if (!safeKey(k) || !Object.prototype.hasOwnProperty.call(D.CODES, k)) return;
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

  function exitToTitle() {
    flushMisses();
    closePause(true);
    S = null;
    if (el.feed) el.feed.className = 'feed';
    if (el.chips) el.chips.innerHTML = '';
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

  function arcFromPoint(p) {
    if (!S || S.step.type !== 'aim' || !canAct()) return;
    var L = S.L || curLayout();
    var deg = Math.atan2(L.O.y - p.y, p.x - L.O.x) * 180 / Math.PI;
    deg = clamp(deg, 0, 90);
    var snap = Math.round(deg / 5) * 5;
    var sp = [30, 45, 60];
    for (var i = 0; i < sp.length; i++) if (Math.abs(deg - sp[i]) < 3.4) snap = sp[i];
    setAngle(snap);
  }
  function railFromPoint(p) {
    if (!S || S.step.type !== 'drone' || !canAct()) return;
    var L = S.L || curLayout();
    var unit = S.dsqrt ? Math.sqrt(3) : 1;
    var meters = clamp((L.groundY - p.y) / L.pxPerM, 0, S.step.maxN * unit);
    var n = clamp(Math.round(meters / unit), 0, S.step.maxN);
    if (n !== S.dn) { S.dn = n; SFX.play('droneMove'); syncSide(); }
  }

  function pointerDown(e) {
    /* 보조 버튼(우클릭 등)은 선택하지 않는다 — 왼쪽 버튼·터치·펜(button 0)만 */
    if (e.button !== undefined && e.button !== 0) return;
    if (!canAct()) return;
    /* 이미 다른 손가락이 눈금·레일을 끌고 있으면 새 포인터는 무시한다(멀티터치에서 카드·레버가 끼어들지 않게) */
    if (drag && drag.id !== undefined && e.pointerId !== undefined && e.pointerId !== drag.id) return;
    SFX.unlock();
    var p = canvasPoint(e);
    var h = hitAt(p.x, p.y);
    if (!h) return;
    if (h.id === 'lever') { setLever(h.i); return; }
    if (h.id === 'card') { selectCard(h.i); return; }
    if (h.id === 'angDown') { setAngle(S.angle - 5); return; }
    if (h.id === 'angUp') { setAngle(S.angle + 5); return; }
    if (h.id === 'sqrt') { toggleSqrt(); return; }
    if (h.id === 'plate') { fireAt(h.i); return; }
    if (h.id === 'arc') { beginDrag(e, 'arc'); arcFromPoint(p); return; }
    if (h.id === 'rail') { beginDrag(e, 'rail'); railFromPoint(p); return; }
  }
  function beginDrag(e, kind) {
    drag = { kind: kind, id: e.pointerId };
    /* 캔버스 밖에서 손을 떼어도 pointerup을 받도록 포인터를 붙잡는다 — 종전에는 밖에서 떼면 drag가 남아
       버튼을 누르지 않은 채 마우스만 움직여도 각도·고도가 따라 움직였다 */
    try { if (e.pointerId !== undefined && el.wrap.setPointerCapture) el.wrap.setPointerCapture(e.pointerId); } catch (err) {}
  }
  function releaseDrag(e) {
    try {
      if (e && e.pointerId !== undefined && el.wrap.releasePointerCapture && el.wrap.hasPointerCapture && el.wrap.hasPointerCapture(e.pointerId)) el.wrap.releasePointerCapture(e.pointerId);
    } catch (err) {}
  }
  function pointerMove(e) {
    if (screen !== 'play' || !S || S.paused) return;
    if (drag && drag.id !== undefined && e.pointerId !== undefined && e.pointerId !== drag.id) return;   /* 끌던 손가락만 움직임을 따른다 */
    if (drag && e.pointerType === 'mouse' && e.buttons === 0) drag = null;   /* 버튼을 이미 뗀 채 들어온 move는 끌기가 아니다 */
    var p = canvasPoint(e);
    if (drag && S.sub.phase === 'run' && !S.revealed) {
      if (drag.kind === 'arc') arcFromPoint(p);
      else if (drag.kind === 'rail') railFromPoint(p);
      return;
    }
    if (e.pointerType === 'mouse') {
      var h = hitAt(p.x, p.y);
      el.wrap.style.cursor = h ? 'pointer' : 'default';
    }
  }
  function pointerUp(e) {
    if (drag && e && drag.id !== undefined && e.pointerId !== undefined && e.pointerId !== drag.id) return;
    releaseDrag(e);
    drag = null;
  }
  /* pointercancel은 따로 받는다 — 브라우저가 포인터를 가져가거나 스크롤 제스처로 취소하면
     클릭으로 오인하지 않고 끌기만 정리한다(값은 끌며 이미 반영됐다) */
  function pointerCancel(e) {
    if (drag && e && drag.id !== undefined && e.pointerId !== undefined && e.pointerId !== drag.id) return;
    releaseDrag(e);
    drag = null;
  }

  function primaryAction() {
    if (!S || !S.step) return;
    if (S.step.type === 'ratio' || S.step.type === 'aim') fire();
    else if (S.step.type === 'drone') confirmDrone();
  }

  /* 지금 포커스가 '보이는' 버튼·링크에 있으면 Enter는 그 버튼의 기본 클릭에 맡긴다 */
  function focusIsControl() {
    var ae = document.activeElement;
    if (!ae || ae === document.body) return false;
    var tag = ae.tagName;
    if (!(tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA')) return false;
    var r = ae.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && ae.offsetParent !== null;
  }

  /* ------------------------------------------------------------------ 모달 포커스
     모달(도움말·일시정지)이 떠 있을 때 Tab 포커스가 그 안에서만 돌게 한다.
     예전에는 Tab이 뒤 타이틀의 버튼·HUD 버튼으로 빠져나가, 도움말이 열린 채 다른 버튼이 포커스를 받았고
     일시정지 중에는 HUD ✕·⏸·도구 칩까지 빠져나갔다. */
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
  /* 모달이 떠 있으면 배경을 inert로 잠그고(포인터·Tab·스크린리더가 뒤 화면으로 새지 않게),
     inert 미지원 브라우저는 focusin 가드가 창 밖으로 나간 포커스를 되돌린다.
     창을 닫으면 열기 전 포커스로 되돌린다. 단, 플레이 화면 버튼으로 되돌리면 다음 Enter가
     그 버튼을 다시 누르므로 게임으로 돌아올 때는 포커스를 비워 Enter=게임 입력으로 돌린다. */
  var pauseReturnFocus = null, helpReturnFocus = null;
  function setInert(node, on) {
    if (node && 'inert' in node) { try { node.inert = !!on; } catch (e) {} }
  }
  function syncModalInert() {
    var helpOn = !!(el.help && el.help.classList.contains('on'));
    var pauseOn = !!(screen === 'play' && S && S.paused && el.pause && el.pause.classList.contains('on'));
    setInert(el.app, helpOn);        /* 도움말은 .app 밖(body)에 있다 — .app 전체를 잠근다 */
    setInert(el.play_shell, pauseOn);   /* 일시정지 창은 .screen[data-screen="play"] 안에서 .play-shell 밖에 있다 */
  }
  function focusInside(scope, target) {
    if (!scope || !target) return;
    var ae = document.activeElement;
    if (ae && scope.contains(ae)) return;
    try { target.focus({ preventScroll: true }); } catch (e) { try { target.focus(); } catch (e2) {} }
  }
  function restoreFocus(elm) {
    /* offsetParent는 position:fixed 요소에서 null이라 복원이 누락될 수 있다 — 실제로 그려지는지로 판단 */
    if (elm && elm !== document.body && document.contains(elm) && elm.getClientRects && elm.getClientRects().length) {
      try { elm.focus({ preventScroll: true }); } catch (e) {}
    }
  }
  function restoreFocusToGame(elm) {
    if (elm && elm.closest && elm.closest('.screen[data-screen="play"]')) {
      var ae = document.activeElement;
      if (ae && ae !== document.body && ae.blur) { try { ae.blur(); } catch (e) {} }
      return;
    }
    restoreFocus(elm);
  }
  function openHelp() {
    if (!el.help) return;
    helpReturnFocus = document.activeElement;
    el.help.classList.add('on');
    syncModalInert();
    /* 포커스를 '알겠어요'로 옮겨 Enter·Space로 바로 닫게 한다 */
    try { el.btn_help_close.focus({ preventScroll: true }); } catch (e) {}
  }
  function closeHelp() {
    if (!el.help || !el.help.classList.contains('on')) return;
    el.help.classList.remove('on');
    syncModalInert();
    var back = helpReturnFocus; helpReturnFocus = null;
    try { if (document.activeElement && el.help.contains(document.activeElement) && document.activeElement.blur) document.activeElement.blur(); } catch (e) {}
    restoreFocus(back);   /* 도움말은 타이틀에서만 열립니다 — 열기 전 버튼(?)으로 포커스 복귀 */
  }

  function bindInput() {
    var wrap = el.wrap;
    wrap.addEventListener('pointerdown', function (e) { e.preventDefault(); pointerDown(e); });
    wrap.addEventListener('contextmenu', function (e) { e.preventDefault(); });   /* 길게 눌러도 메뉴·우클릭 판정 없음 */
    if (el.chips) el.chips.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    wrap.addEventListener('pointerup', pointerUp);
    wrap.addEventListener('pointercancel', pointerCancel);
    wrap.addEventListener('pointermove', pointerMove);
    /* 캡처를 뺏기거나 잃어도 끌기 상태가 남지 않게 — pointercancel 없이 캡처만 풀리면
       drag가 남아 다른 손가락 포인터의 pointerdown을 전부 무시해 판이 잠겼다 */
    wrap.addEventListener('lostpointercapture', function (e) {
      if (drag && drag.id !== undefined && e.pointerId !== undefined && e.pointerId !== drag.id) return;
      drag = null;
    });
    if (el.chips) {
      el.chips.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-act]') : null;
        if (b) { SFX.unlock(); }
      });
    }
    /* HTML 버튼 클릭 효과음 — 게임 발사(btn-confirm)는 제 발사음을 내므로 제외 */
    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button.btn, .mode-card, .dp-chip, .icon-btn, .t-reset') : null;
      if (!b || b.disabled || b.id === 'btn-confirm') return;
      /* 일시정지 중에는 unlock(=BGM 재개)을 부르지 않는다 — 일시정지 창에서 소리를 켜도 BGM은 계속하기에서 돌아온다 */
      if (S && S.paused) { SFX.play('click'); return; }
      SFX.unlock();
      SFX.play('click');
    });
    document.addEventListener('keydown', function (e) {
      var k = e.key, lk = k.toLowerCase();
      /* Enter·Space 연타 가드 — 키를 누르고 있어서 생기는 반복(repeat)은 확정·발사로 세지 않는다 */
      if (e.repeat && (k === 'Enter' || k === ' ')) { e.preventDefault(); return; }
      if (lk === 'm') { toggleSound(); return; }
      if (k === 'Escape') {
        if (screen === 'play') { if (S && S.paused) closePause(); else openPause(); return; }
        if (screen === 'intro' || screen === 'records') { show('title'); return; }
        if (el.help.classList.contains('on')) { closeHelp(); return; }
        return;
      }
      /* 도움말이 열려 있으면 Tab은 도움말 안에서만 돌고, Esc·Enter·Space는 닫기만 한다. 게임 키·뒤 버튼은 먹지 않는다 */
      if (el.help.classList.contains('on')) {
        if (k === 'Tab') { trapTab(el.help, e); return; }
        var aeH = document.activeElement;
        var onHelpBtn = !!(aeH && (aeH.tagName === 'BUTTON' || aeH.tagName === 'A') && el.help.contains(aeH));
        if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
          if (onHelpBtn) return;   /* 포커스가 '알겠어요' 버튼에 있으면 기본 클릭이 닫는다 */
          e.preventDefault(); closeHelp();
        }
        else if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'PageDown' || k === 'PageUp') {
          /* 닫기 버튼에 포커스가 있어도 키보드로 도움말을 스크롤할 수 있게 */
          var hb = el.help.querySelector('.help-body');
          if (hb) {
            e.preventDefault();
            var step = Math.max(48, Math.round(hb.clientHeight * 0.82));
            var top = k === 'ArrowDown' ? 40 : (k === 'ArrowUp' ? -40 : (k === 'PageDown' ? step : -step));
            hb.scrollTop = Math.max(0, hb.scrollTop + top);
          }
        }
        return;
      }
      /* 일시정지 창이 열려 있으면 Tab은 창 안에서만 돈다. 포커스된 일시정지 버튼의 Enter·Space는 그 버튼에
         양보하고, 포커스가 버튼에 없을 때만 Enter·Space=계속하기. 예전에는 Tab이 HUD·도구 칩까지
         빠져나가 멈춘 판에서 다른 버튼이 포커스를 받았고, Enter가 엉뚱한 곳을 눌렀다. */
      if (el.pause.classList.contains('on')) {
        if (k === 'Tab') { trapTab(el.pause, e); return; }
        var aeP = document.activeElement;
        var onPauseBtn = !!(aeP && (aeP.tagName === 'BUTTON' || aeP.tagName === 'A') && el.pause.contains(aeP));
        if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
          /* 일시정지 창(position:fixed) 안 버튼에 포커스가 있으면 그 버튼의 기본 클릭에 양보 —
             종전 focusIsControl()은 offsetParent가 null인 fixed 버튼을 못 알아보고, '나가기' 등에 포커스를 둔 Enter가 계속하기를 눌렀다 */
          if (onPauseBtn) return;
          e.preventDefault(); if (guardNav(220)) closePause();
        }
        return;
      }
      if (screen === 'title' && k === 'Enter') {
        var aeT = document.activeElement;
        /* 난이도 칩에 포커스가 있으면(마우스로 칩을 누른 직후 포함): 아직 안 고른 단계면 그 단계를 고르고,
           이미 고른 단계면 출발한다 — 종전에는 Enter가 칩 기본 클릭에 먹혀 아무 일도 일어나지 않았다 */
        if (aeT && aeT.closest && aeT.closest('#diff-pick')) {
          var wantLv = +(aeT.getAttribute('data-level') || tier);
          e.preventDefault(); SFX.unlock();
          if (wantLv !== tier) { setTier(wantLv); return; }
          if (!guardNav(320)) return;
          el.btn_start.click();
          return;
        }
        if (focusIsControl()) return;   /* 모드 카드·도움말 버튼 등 다른 버튼에 포커스가 있으면 기본 클릭에 맡긴다 */
        e.preventDefault(); SFX.unlock();
        if (!guardNav(320)) return;
        openIntro(0);
        return;
      }
      if (screen === 'intro' && k === 'Enter') {
        if (focusIsControl()) return;
        e.preventDefault();
        if (!guardNav(320)) return;
        newRun('campaign', parseInt(el.btn_intro_go.dataset.idx, 10) || 0);
        return;
      }
      if (screen === 'clear') {
        /* 클리어 화면에서도 Enter·Space로 주 버튼(다음 스테이지 / 수업 리포트)을 누를 수 있게 한다 */
        if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
          var aeC = document.activeElement;
          /* 화면에 '보이는' 다른 버튼에 포커스가 있을 때만 기본 클릭에 맡긴다 — 플레이 화면에서 포커스가
             남아 있는 숨은 버튼(발사! 등) 때문에 Enter가 통째로 먹히던 것 방지 */
          if (focusIsControl() && aeC && aeC.id !== 'btn-clear-next') return;
          e.preventDefault();
          if (guardNav(320)) el.btn_clear_next.click();
        }
        return;
      }
      if (screen !== 'play' || !canAct()) return;
      /* 플레이 중 HUD 버튼(일시정지·홈 등)에 포커스가 있을 때 Enter/Space는 기본 클릭에 양보한다 */
      if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
        var hudF = document.activeElement;
        if (hudF && hudF.closest && hudF.closest('.hud')) return;
      }
      var st = S.step;
      if (st.type === 'ratio') {
        if (lk === 's') { e.preventDefault(); setLever(0); return; }
        if (lk === 'c') { e.preventDefault(); setLever(1); return; }
        if (lk === 't') { e.preventDefault(); setLever(2); return; }
        if (k >= '1' && k <= '3') { e.preventDefault(); selectCard(parseInt(k, 10) - 1); return; }
        if (k === 'Enter' || k === ' ') { e.preventDefault(); fire(); return; }
      } else if (st.type === 'aim') {
        if (k === 'ArrowLeft') { e.preventDefault(); setAngle(S.angle - 5); return; }
        if (k === 'ArrowRight') { e.preventDefault(); setAngle(S.angle + 5); return; }
        if (lk === 's' && !st.lock) { e.preventDefault(); setLever(0); return; }
        if (lk === 'c' && !st.lock) { e.preventDefault(); setLever(1); return; }
        if (lk === 't' && !st.lock) { e.preventDefault(); setLever(2); return; }
        if (k === 'Enter' || k === ' ') { e.preventDefault(); fire(); return; }
      } else if (st.type === 'drone') {
        if (k === 'ArrowUp') { e.preventDefault(); setDroneN(S.dn + 1); return; }
        if (k === 'ArrowDown') { e.preventDefault(); setDroneN(S.dn - 1); return; }
        if (lk === 'r') { e.preventDefault(); toggleSqrt(); return; }
        if (k === 'Enter' || k === ' ') { e.preventDefault(); confirmDrone(); return; }
      } else if (st.type === 'pick') {
        if (k >= '1' && k <= '3') { e.preventDefault(); fireAt(parseInt(k, 10) - 1); return; }
      }
    });
    el.btn_help_close && el.btn_help_close.addEventListener('click', closeHelp);
    el.btn_how && el.btn_how.addEventListener('click', openHelp);
    el.help && el.help.addEventListener('click', function (e) { if (e.target === el.help) closeHelp(); });
    el.btn_sound && el.btn_sound.addEventListener('click', toggleSound);
    /* inert 미지원 환경용 가드 — 모달 밖으로 나간 포커스를 안으로 되돌린다 */
    document.addEventListener('focusin', function (e) {
      if (!e || !e.target) return;
      if (el.help && el.help.classList.contains('on')) focusInside(el.help, el.btn_help_close);
      else if (screen === 'play' && S && S.paused && el.pause && el.pause.classList.contains('on')) focusInside(el.pause, el.btn_resume);
    });
  }

  function toggleSound() {
    var on = SFX.toggle();
    if (el.btn_sound) el.btn_sound.textContent = on ? '🔊' : '🔇';
    if (el.btn_pause_sound) el.btn_pause_sound.textContent = on ? '소리 끄기' : '소리 켜기';
    /* 일시정지 중에 소리를 켜도 BGM은 재개(계속하기)할 때 돌아온다 */
    if (on && S && S.paused) SFX.stopBgm();
    toast(on ? '소리 켜짐' : '소리 꺼짐');
  }

  /* ------------------------------------------------------------------ 루프 */
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    if (screen === 'play' && S && ctx) {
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
    if (!S) return;
    /* 시간 표시는 6프레임(≈0.1초)마다, HUD·사이드 패널 전체 갱신은 40프레임(≈0.65초)마다 —
       매번 innerHTML을 다시 그리면 와이드 화면에서 드문드문 프레임이 튄다 */
    if (el.hud_time && hudTick % 6 === 0) {
      if (mode === 'timeattack') {
        var left = Math.max(0, 60 - S.limitT);
        el.hud_time.textContent = Math.ceil(left) + '초';
        el.hud_time.classList.toggle('hot', left < 11);
      } else {
        el.hud_time.textContent = Math.ceil(Math.max(0, S.timeLeft)) + '초';
        el.hud_time.classList.toggle('hot', S.timeLeft < 3.2);
      }
    }
    if (hudTick % 40 === 0) { syncHud(); syncSide(); }
  }

  /* ------------------------------------------------------------------ 부트 */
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
    bindInput();
    A.load(function () {});

    el.btn_start.addEventListener('click', function () {
      SFX.unlock();
      openIntro(0);
    });
    el.btn_continue.addEventListener('click', function () {
      SFX.unlock();
      openIntro(progStage() >= stageList().length ? 0 : progStage());
    });
    el.btn_timeattack.addEventListener('click', function () { SFX.unlock(); newRun('timeattack', 0); });
    el.btn_endless.addEventListener('click', function () { SFX.unlock(); newRun('endless', 0); });
    el.btn_challenge.addEventListener('click', function () { SFX.unlock(); newRun('challenge', 0); });
    el.btn_records.addEventListener('click', function () { SFX.unlock(); openRecords(); });
    el.btn_records_back.addEventListener('click', function () { show('title'); });
    el.btn_records_campaign.addEventListener('click', function () { SFX.unlock(); openIntro(0); });
    el.btn_records_ta.addEventListener('click', function () { SFX.unlock(); newRun('timeattack', 0); });
    el.btn_records_clear.addEventListener('click', function () {
      if (!window.confirm('이 기기의 기록을 지울까요?')) return;
      if (!window.ArcadeSave.reset(KEY)) { toast('⚠ 기록을 지우지 못했어요 — 브라우저 저장 설정을 확인해 주세요'); return; }
      loadSave(); refreshTierUI(); paintTitle(); openRecords();
      toast('이 기기의 기록을 지웠어요');
    });
    el.btn_reset.addEventListener('click', function () {
      if (!window.confirm('이 기기의 기록을 지울까요?')) return;
      if (!window.ArcadeSave.reset(KEY)) { toast('⚠ 기록을 지우지 못했어요 — 브라우저 저장 설정을 확인해 주세요'); return; }
      loadSave(); refreshTierUI(); paintTitle();
      toast('이 기기의 기록을 지웠어요');
    });
    el.btn_intro_back.addEventListener('click', function () { show('title'); });
    el.btn_intro_go.addEventListener('click', function () {
      var i = parseInt(el.btn_intro_go.dataset.idx, 10) || 0;
      newRun('campaign', i);
    });
    el.btn_home.addEventListener('click', openPause);
    el.btn_pause.addEventListener('click', openPause);
    if (el.btn_confirm) el.btn_confirm.addEventListener('click', function () { SFX.unlock(); primaryAction(); });
    el.btn_resume.addEventListener('click', closePause);
    el.btn_pause_restart.addEventListener('click', restartStage);
    el.btn_pause_sound.addEventListener('click', toggleSound);
    el.btn_pause_exit.addEventListener('click', exitToTitle);
    el.pause.addEventListener('click', function (e) { if (e.target === el.pause) closePause(); });

    el.btn_clear_next.addEventListener('click', function () {
      var on = document.querySelector('.screen.on');
      if (on && on.dataset.screen !== 'clear') return;
      if (el.btn_clear_next.dataset.last === '1') {
        /* [R8] 클리어 화면에서 '수업 리포트'로 들어오면 그 화면을 읽은 시간은 빼고 클리어한 순간까지 */
        run.elapsedMs = (run.clearedAtMs !== null && run.clearedAtMs !== undefined) ? run.clearedAtMs : elapsed();
        writeFinalBest(); renderReport(); show('report');
      } else {
        mode = 'campaign';
        /* [R8] 스테이지가 바뀌는 순간부터 다음 구간의 시간을 재고, 앞 구간 누적은 priorMs로
           이어받는다 — 클리어 화면을 읽는 동안의 시간이 '걸린 시간'에 섞이지 않게 */
        run.priorMs = savedElapsed(); run.clearedAtMs = null;
        run.startAt = now(); run.pauseMs = 0; run.pauseStart = 0;
        startStage(S.stageIdx + 1);
      }
    });
    el.btn_clear_report.addEventListener('click', function () {
      run.elapsedMs = (run.clearedAtMs !== null && run.clearedAtMs !== undefined) ? run.clearedAtMs : elapsed();
      writeFinalBest(); renderReport(); show('report');
    });
    el.btn_clear_home.addEventListener('click', function () { flushMisses(); window.location.href = '../'; });
    el.btn_report_again.addEventListener('click', function () {
      SFX.unlock();
      var m = (run && run.mode) || 'campaign';
      newRun(m, 0);   /* 끝난 모드를 그대로 다시 시작한다 — 타임어택 리포트면 타임어택, 무한이면 무한, 챌린지면 챌린지 */
    });
    el.btn_report_stage.addEventListener('click', function () { paintTitle(); show('title'); });
    el.btn_report_home.addEventListener('click', function () { window.location.href = '../'; });
    if (el.btn_sound) el.btn_sound.textContent = SFX.enabled() ? '🔊' : '🔇';

    /* 화면 회전·창 크기 변경 직후 캔버스 크기를 몇 프레임에 걸쳐 다시 맞춘다 */
    window.addEventListener('resize', function () {
      if (screen === 'play') relayoutSoon();
      else if (screen === 'title') { sizeTitle(); requestAnimationFrame(sizeTitle); }
      else sizeTitle();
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
      lastTs = 0;
      if (document.hidden && screen === 'play' && S && S.phase === 'run' && !S.paused) openPause();
    });
    /* 창을 닫거나 새로고침·다른 곳으로 떠날 때도 아직 저장하지 않은 오개념은 남긴다 */
    window.addEventListener('pagehide', function () {
      if (run) flushMisses();
    });

    requestAnimationFrame(frame);
  }

  /* 테스트·검수용 최소 상태 훅 — 로컬·file: 환경 + ?dev=1 에서만 노출(라이브 페이지에는 남기지 않는다) */
  var isLocal = false;
  try { isLocal = /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) || window.location.protocol === 'file:'; } catch (e) {}
  if (isLocal && /[?&]dev=1(?:&|$)/.test(window.location.search)) window.__arcadeT = {
    snap: function () {
      if (!S) return { screen: screen, tier: tier, save: save };
      return {
        screen: screen, mode: mode, tier: tier, stage: S.stageIdx, round: S.roundIdx, stepIdx: S.stepIdx,
        kind: S.step ? S.step.type : '', q: S.round ? S.round.q : '', ask: S.round ? S.round.ask : '',
        answer: S.round ? S.round.answer : '', solved: S.solved, total: S.totalRounds,
        energy: S.energy, maxEnergy: S.maxEnergy, score: S.score, combo: S.combo,
        timeLeft: +S.timeLeft.toFixed(2), clock: S.clock, phase: S.sub ? S.sub.phase : '',
        limitT: +(S.limitT || 0).toFixed(2), bannerT: +(S.bannerT || 0).toFixed(2), revealT: +(S.revealT || 0).toFixed(2), endT: +(S.endT || 0).toFixed(2),
        paused: S.paused, wrongs: S.sub ? S.sub.wrongs : 0, revealed: !!S.revealed,
        lever: S.lever, angle: S.angle, dn: S.dn, dsqrt: S.dsqrt, selectedCard: S.selectedCard,
        cards: (S.cards || []).map(function (c) { return { v: c.v, ok: c.ok, code: c.code, bad: c.bad, rect: c.rect }; }),
        plates: (S.plates || []).map(function (p) { return { v: p.v, ok: p.ok, state: p.state }; }),
        fireAnim: S.fireAnim ? { t: +S.fireAnim.t.toFixed(2), good: S.fireAnim.good, resolved: S.fireAnim.resolved } : null,
        boss: S.boss ? { hp: S.boss.hp, max: S.boss.max } : null,
        hit: (S.hit || []).map(function (h) { return { id: h.id, i: h.i, x: Math.round(h.x), y: Math.round(h.y), w: Math.round(h.w), h: Math.round(h.h) }; }),
        view: { w: view.w, h: view.h, full: !!view.full }, board: B, L: S.L || null,
        step: S.step || null, roundObj: S.round
      };
    },
    tap: function (x, y) {
      var r = el.wrap.getBoundingClientRect();
      var cx = r.left + x * (r.width / view.w), cy = r.top + y * (r.height / view.h);
      pointerDown({ clientX: cx, clientY: cy, pointerType: 'mouse', pointerId: 1, preventDefault: function () {} });
      pointerUp({ clientX: cx, clientY: cy, pointerType: 'mouse', pointerId: 1 });
    },
    tapEl: function (sel) { var b = document.querySelector(sel); if (b) b.click(); },
    lever: function (i) { setLever(i); },
    card: function (i) { selectCard(i); },
    fire: function () { fire(); },
    angle: function (a) { setAngle(a); },
    dn: function (n) { setDroneN(n); },
    sqrt: function (on) { toggleSqrt(on); },
    confirm: function () { confirmDrone(); },
    pick: function (i) { fireAt(i); },
    /* 정답 경로 자동 수행(검수용) */
    answer: function () {
      if (!S || !S.step || S.sub.phase !== 'run' || S.revealed) return 'no-step';
      var st = S.step;
      if (st.type === 'ratio') {
        for (var i = 0; i < S.cards.length; i++) if (S.cards[i].ok) { S.selectedCard = i; }
        fire(); return 'card';
      }
      if (st.type === 'aim') {
        S.angle = st.angle;
        if (!st.lock) S.lever = Math.max(0, FN.indexOf(st.lever));
        fire(); return 'aim-' + st.angle;
      }
      if (st.type === 'drone') {
        S.dn = st.ansN; S.dsqrt = !!st.ansSqrt; confirmDrone(); return 'drone';
      }
      for (var j = 0; j < S.plates.length; j++) if (S.plates[j].ok) { fireAt(j); return 'plate-' + j; }
      return 'none';
    },
    /* 대표 오답 경로(검수용) */
    wrong: function () {
      if (!S || !S.step || S.sub.phase !== 'run' || S.revealed || S.fireAnim) return 'no-step';
      var st = S.step;
      if (st.type === 'ratio') {
        for (var i = 0; i < S.cards.length; i++) if (!S.cards[i].ok && !S.cards[i].bad) { S.selectedCard = i; fire(); return 'wrong-card-' + S.cards[i].v; }
        return 'no-wrong-card';
      }
      if (st.type === 'aim') {
        if (st.mode === 'angle') {
          S.angle = st.angle === 30 ? 60 : 30;
          S.lever = Math.max(0, FN.indexOf(st.lever));
        } else {
          if (FN[S.lever] === 'tan') S.angle = 90;
          else S.angle = st.angle === 30 ? 60 : 30;
        }
        fire(); return 'wrong-aim-' + S.angle;
      }
      if (st.type === 'drone') {
        if (st.ansN === 9) { S.dn = 3; S.dsqrt = true; } else { S.dn = 9; S.dsqrt = false; }
        confirmDrone(); return 'wrong-drone';
      }
      if (st.type === 'pick') {
        for (var j = 0; j < S.plates.length; j++) if (!S.plates[j].ok && S.plates[j].state === 'idle') { fireAt(j); return 'wrong-plate-' + j; }
        return 'no-wrong-plate';
      }
      return 'none';
    },
    state: function () { return S; },
    runState: function () { return run; },
    saveState: function () { return save; },
    start: function (m, stage) { newRun(m || 'campaign', stage || 0); return mode; },
    setTier: function (n, quiet) { setTier(n, quiet !== false); return tier; },
    tierInfo: function () { return tierInfo(); },
    stageList: function () { return stageList().map(function (st) { return { name: st.name, rounds: st.rounds.length }; }); },
    elapsed: function () { return elapsed(); }
  };

  /* 허브의 '바로 도전' 카드(?mode=ta·?mode=endless)·스테이지 딥링크(?stage=1~5)·난이도(?level=1|2) */
  function readQuery() {
    var o = { mode: '', level: 0, stage: 0 };
    try {
      var q = new URLSearchParams(window.location.search);
      o.mode = (q.get('mode') || '').toLowerCase();
      o.level = parseInt(q.get('level') || '0', 10) || 0;
      o.stage = parseInt(q.get('stage') || '0', 10) || 0;
    } catch (e) {}
    return o;
  }
  function startFromQuery() {
    var q = readQuery();
    if (q.level === 1 || q.level === 2) setTier(q.level, true);
    if (q.mode === 'ta' || q.mode === 'timeattack') newRun('timeattack', 0);
    else if (q.mode === 'endless') newRun('endless', 0);
    else if (q.mode === 'challenge') newRun('challenge', 0);
    else if (q.stage >= 1 && q.stage <= D.STAGES.length) newRun('campaign', q.stage - 1);
  }
  function bootAll() { boot(); startFromQuery(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAll);
  else bootAll();
})();
